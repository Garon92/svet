// Kdo z glóbu trefí střechu, stál by na ní a stavbu by neviděl. Postavíme ho na
// volnou zem opodál, čelem k ní a tak daleko, aby se mu vešla do obrazu. Místo
// hledá worker ještě před výsadbou a parkováním, které ho pak nechají volné.
import { meze, uvnitr, omez } from './prostor.js?v=b526d5a5';

const OCI = 1.6, KROK = 3, DOSAH = 420, SMERU = 48, NEJVETSI = 60000;
const stupne = u => u * 180 / Math.PI;
const plynule = (a, b, x) => { const t = omez((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const vrchDomu = d => d.dosah ?? d.y + (d.hreben ?? 1.4);
function plocha(p) {
  let s = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += p[j][0] * p[i][1] - p[i][0] * p[j][1];
  return Math.abs(s / 2);
}

// Největší obrys, ve kterém bod dopadu leží. Dvory nevyřazujeme, aréna patří
// ke Koloseu. Obrys celku složeného z dílů mapa vede zvlášť jako skrytý.
export function obrysStavby(domy, celky, [x, z]) {
  let nej, m2 = 0;
  for (const p of [...domy.map(d => d.p), ...celky]) {
    if (!uvnitr(p, x, z)) continue;
    const s = plocha(p);
    if (s > m2 && s < NEJVETSI) { nej = p; m2 = s; }
  }
  return nej;
}

// Kdo z glóbu trefí kolejiště, začne vedle něj. Nejbližší rovné místo, kde
// nejezdí vlaky ani auta, bývá nástupiště, chodník nebo ulice nad zářezem.
export function mimoKoleje([px, pz], { teren, strecha, typ, trasa, plot = () => false }) {
  const vlak = (x, z) => { const t = trasa(x, z); return t?.koleje && t.podtrida !== 'tram'; };
  if (!vlak(px, pz)) return;
  let nej, cena = Infinity;
  for (let r = 5; r <= 180 && r < cena; r += 2.5) for (let i = 0; i < 32; i++) {
    const x = px + r * Math.sin(i * Math.PI / 16), z = pz - r * Math.cos(i * Math.PI / 16), h = teren(x, z);
    if (!(h > 0) || typ(x, z) === 80 || strecha(x, z) > h || plot(x, z, 1.2)) continue;
    const okoli = [...Array(8).keys()].map(k => [x + 3.4 * Math.cos(k * Math.PI / 4), z + 3.4 * Math.sin(k * Math.PI / 4)]);
    if (okoli.some(([a, c]) => vlak(a, c) || Math.abs(teren(a, c) - h) > 1.3 || strecha(a, c) > teren(a, c))) continue;
    const cesta = trasa(x, z);
    // Mostu ani vozovce se vyhneme, dlažba a cesta mají přednost před trávou.
    if (cesta?.most) continue;
    const c = r + (cesta ? cesta.w >= 4.5 ? 14 : 0 : [50, 102].includes(typ(x, z)) ? 5 : 11);
    if (c < cena) { cena = c; nej = { x, z }; }
  }
  return nej;
}

// Kdo z glóbu trefí horu pár metrů pod vrcholem, postaví se rovnou na něj.
// Z prudkého svahu ho přesuneme na nejbližší římsu, jinak by kamera uvázla ve
// skále a místo výhledu by byla vidět jen stěna.
export function naHore([px, pz], { teren, strecha, typ, trasa, plot = () => false }) {
  const sklon = (x, z, d = 4) => Math.hypot(teren(x + d, z) - teren(x - d, z), teren(x, z + d) - teren(x, z - d)) / (2 * d);
  const kolem = (x, z, r, i, n) => [x + r * Math.sin(i * 2 * Math.PI / n), z - r * Math.cos(i * 2 * Math.PI / n)];
  const volno = (x, z) => {
    const h = teren(x, z), cesta = trasa(x, z);
    return h > 0 && typ(x, z) !== 80 && strecha(x, z) <= h && !cesta?.koleje && !cesta?.most && !plot(x, z, 1.2);
  };
  if (!(teren(px, pz) > 0)) return;
  const prudky = sklon(px, pz);
  if (prudky < .3) return;

  let vrch = [px, pz], v = teren(px, pz);
  for (let r = 4; r <= 60; r += 4) for (let i = 0; i < 24; i++) {
    const p = kolem(px, pz, r, i, 24), h = teren(...p);
    if (h > v) { v = h; vrch = p; }
  }
  const nejvys = [70, 110, 160].every(r => Array.from({ length: 16 }, (_, i) => i)
    .every(i => teren(...kolem(...vrch, r, i, 16)) < v - .12 * r));
  if (nejvys && volno(...vrch)) return { x: vrch[0], z: vrch[1], vrchol: true };

  if (prudky < .7) return;
  let nej, cena = 60 * prudky;
  for (let r = 4; r <= 90 && .4 * r < cena; r += 4) for (let i = 0; i < 32; i++) {
    const [x, z] = kolem(px, pz, r, i, 32), s = sklon(x, z);
    const c = .4 * r + 60 * s + 14 * sklon(x, z, 12);
    if (s < .5 && c < cena && volno(x, z)) { cena = c; nej = { x, z }; }
  }
  return nej;
}

// Vrací místo, směr pohledu a sklon. Bez směru je před stavbou jen úzká
// ulička a hráč se podívá tam, kde má nejvíc místa.
export function vychoziste({ domy, celky = [], pamatky = [], dopad, smer = 0, sirka = 0 },
  { teren, strecha, typ, trasa, plno, koruna, plot = () => false }) {
  const [px, pz] = dopad, zeme = teren(px, pz);
  if (!(zeme > 0)) return;
  const pamatka = pamatky.find(m => uvnitr(m.dosah || m.obrys, px, pz));
  const naStrese = strecha(px, pz, zeme) > zeme + .8;
  if (!pamatka && !naStrese && !celky.some(p => uvnitr(p, px, pz))) return;
  const obrys = pamatka?.obrys || obrysStavby(domy, celky, dopad);
  if (!obrys) return;

  const b = meze(obrys);
  const casti = domy.filter(d => d.x1 >= b.x0 && d.x0 <= b.x1 && d.z1 >= b.z0 && d.z0 <= b.z1 &&
    (uvnitr(obrys, (d.x0 + d.x1) / 2, (d.z0 + d.z1) / 2) || d.p.some(([x, z]) => uvnitr(obrys, x, z))));
  let vrch = pamatka ? pamatka.y + pamatka.h : zeme + 4, tx = (b.x0 + b.x1) / 2, tz = (b.z0 + b.z1) / 2;
  if (!pamatka) for (const d of casti) if (vrchDomu(d) > vrch) {
    vrch = vrchDomu(d); tx = (d.x0 + d.x1) / 2; tz = (d.z0 + d.z1) / 2;
  }
  const vlastni = (x, z) => uvnitr(obrys, x, z) ||
    casti.some(d => x >= d.x0 && x <= d.x1 && z >= d.z0 && z <= d.z1 && uvnitr(d.p, x, z));
  // U rozlehlé haly míříme jen kousek od dopadu, ne až do jejího středu.
  const sx = (b.x0 + b.x1) / 2 - px, sz = (b.z0 + b.z1) / 2 - pz;
  const k = pamatka ? 1 : Math.min(1, 45 / Math.max(1, Math.hypot(sx, sz)));
  const cx = px + sx * k, cz = pz + sz * k;
  // Slunce je na severu za zády při pohledu k severu, na jihu naopak.
  const slunce = sirka < 0 ? Math.PI : 0, osvit = .07 * Math.min(1, Math.abs(sirka) / 25);
  // Socha i průčelí mají líc, na památku se proto díváme z té správné strany.
  const celem = pamatka?.odkud == null ? 0 : .45, lic = ((pamatka?.odkud || 0) + 180) * Math.PI / 180;

  const mista = [];
  for (let i = 0; i < SMERU; i++) {
    const u = i * 2 * Math.PI / SMERU, dx = -Math.sin(u), dz = Math.cos(u);
    let bok = 0;
    for (const [x, z] of obrys) bok = Math.max(bok, Math.abs((x - cx) * dz - (z - cz) * dx));
    let okraj = 0, pata = zeme, vLese = 0, pred = [], stromy = [];
    for (let r = 0; r <= DOSAH; r += KROK) {
      const x = cx + dx * r, z = cz + dz * r;
      if (Math.max(Math.abs(x), Math.abs(z)) > 480) break;
      const h = teren(x, z), s = strecha(x, z), les = typ(x, z) === 10;
      const strom = koruna?.(x, z) || 0;
      if (vlastni(x, z)) { okraj = r; pata = h; pred = []; stromy = []; vLese = 0; continue; }
      if (les) vLese++;
      const od = r - okraj, oci = h + OCI;
      if (od > 3.5 && h > 0 && s <= h && typ(x, z) !== 80) {
        const dole = Math.atan((pata - oci) / od);
        const nahore = Math.atan((vrch - oci) / Math.max(1, Math.hypot(x - tx, z - tz)));
        let clona = dole;
        for (const [q, v] of pred) clona = Math.max(clona, Math.atan((v - oci) / (r - q)));
        // Korunami je stavba vidět aspoň zčásti, zeď ji zakryje celou.
        let listi = clona;
        for (const [q, v] of stromy) listi = Math.max(listi, Math.atan((v - oci) / (r - q)));
        const podil = v => omez((nahore - v) / Math.max(.01, nahore - dole), 0, 1);
        const videt = .4 * podil(clona) + .6 * podil(listi);
        const celek = stupne(nahore - dole), zabira = stupne(2 * Math.atan(bok / r));
        const cesta = trasa(x, z);
        if (!cesta?.most && videt > .12) mista.push({ x, z, u, r, od, bok, nahore, skore:
          plynule(3, 13, celek * videt) * (1 - .7 * plynule(38, 66, celek)) * (1 - .55 * plynule(62, 118, zabira)) *
          (.25 + .75 * videt) * (.6 + .4 * plynule(4, 11, od)) * (1 - .5 * plynule(30, DOSAH, od)) + .05 * Math.cos(u - smer) + osvit * Math.cos(u - slunce) + celem * Math.cos(u - lic) -
          (les || strom > 3 ? .25 : 0) - .35 * vLese * KROK / od -
          (cesta?.koleje ? .3 : cesta && cesta.w >= 9 ? .15 : cesta && cesta.w >= 4.5 ? .05 : 0) });
      }
      pred.push([r, Math.max(h, s)]);
      if (strom > 3) stromy.push([r, h + strom]);
    }
  }
  mista.sort((a, c) => c.skore - a.skore);
  const dost = mista.slice(0, 400);
  // Mezerou mezi domy je vidět jen kousek průčelí. U nejlepších míst proto
  // ověříme pohled i na oba konce stavby.
  for (const m of dost) {
    const oci = teren(m.x, m.z) + OCI, meri = Math.max(vrch - 2, zeme + (vrch - zeme) * .5);
    let vidi = 0;
    for (const s of [-.75, -.4, .4, .75]) {
      const x = cx + Math.cos(m.u) * m.bok * s, z = cz + Math.sin(m.u) * m.bok * s;
      const n = Math.max(2, Math.ceil(Math.hypot(x - m.x, z - m.z) / KROK));
      let volny = true;
      for (let i = 1; i < n && volny; i++) {
        const a = m.x + (x - m.x) * i / n, c = m.z + (z - m.z) * i / n;
        if (vlastni(a, c)) break;
        const y = oci + (zeme + (meri - zeme) * .6 - oci) * i / n, h = teren(a, c), strom = koruna?.(a, c) || 0;
        volny = Math.max(strecha(a, c), h) < y && !(strom > 3 && y > h + .2 * strom && y < h + strom);
      }
      if (volny) vidi++;
    }
    m.skore *= .3 + .7 * vidi / 4;
  }
  // Průčelí bývá na delší straně, z boku brána ani chrám nevyniknou.
  const nejsirsi = Math.max(...dost.map(m => m.bok), 1);
  for (const m of dost) m.skore *= .72 + .28 * m.bok / nejsirsi;
  dost.sort((a, c) => c.skore - a.skore);

  // Kolem hráče nesmí být zeď ani sráz, kamera potřebuje místo i za zády.
  const volno = (x, z, r) => {
    const h = teren(x, z);
    for (let i = 0; i < 8; i++) {
      const a = x + r * Math.cos(i * Math.PI / 4), c = z + r * Math.sin(i * Math.PI / 4), v = teren(a, c);
      if (!(v > 0) || Math.abs(v - h) > .55 * r || strecha(a, c) > v) return false;
    }
    return !plno?.(x, z) && !plot(x, z, 1.2);
  };
  const zady = m => [2, 3.5, 5].every(d => [-1.3, 0, 1.3].every(b => {
    const x = m.x - Math.sin(m.u) * d + Math.cos(m.u) * b, z = m.z + Math.cos(m.u) * d + Math.sin(m.u) * b;
    return strecha(x, z) <= teren(x, z) && !(b === 0 && plot(x, z, .9));
  }));
  // Plot těsně před hráčem by zakryl výhled, za zády by k němu přitiskl kameru.
  const vpredu = m => [2, 3.5, 5, 7].every(d => [-.3 * d, 0, .3 * d].every(b =>
    !plot(m.x + Math.sin(m.u) * d + Math.cos(m.u) * b, m.z - Math.cos(m.u) * d + Math.sin(m.u) * b, 1)));
  let m = dost.find(q => volno(q.x, q.z, 1.5) && zady(q) && vpredu(q)) || dost.find(q => volno(q.x, q.z, 1.5) && zady(q)) || dost.find(q => volno(q.x, q.z, 1));
  // V soutěsce je dost místa jen přímo před průčelím.
  if (pamatka?.misto) {
    const [x, z] = pamatka.misto, r = Math.hypot(x - tx, z - tz);
    m = { x, z, u: Math.atan2(Math.sin(lic), Math.cos(lic)), od: r, nahore: Math.atan((vrch - teren(x, z) - OCI) / r) };
  }
  if (!m) return;
  return { x: m.x, z: m.z, obrys, nazev: pamatka?.nazev, vzdalenost: m.od, vyska: vrch - zeme,
    ...(m.od >= 7 ? { smer: m.u, sklon: omez(m.nahore - .44, -.075, pamatka ? .34 : .24) } : {}) };
}
