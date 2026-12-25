// Kdo z glóbu trefí střechu, stál by na ní a stavbu by neviděl. Postavíme ho na
// volnou zem opodál, čelem k ní a tak daleko, aby se mu vešla do obrazu. Místo
// hledá worker ještě před výsadbou a parkováním, které ho pak nechají volné.
import { meze, uvnitr, omez } from './prostor.js?v=12371438';

const OCI = 1.6, KROK = 3, DOSAH = 420, SMERU = 48, NEJVETSI = 60000;
const stupne = u => u * 180 / Math.PI;
const plynule = (a, b, x) => { const t = omez((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// Rybník ani řeka výš než moře v typu povrchu nejsou, hráč by začal ve vzduchu nad nimi.
const naSuchu = ({ typ, voda }) => (x, z) => typ(x, z) !== 80 && !(voda?.(x, z) > 0);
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

// Hrad má v mapě spoustu dílů kolem nádvoří. Kdo do něj trefí, stál by na dvoře
// čelem ke zdi. Obrys celého sídla ho postaví ven, odkud je vidět i s věžemi.
function castiSidla(domy, [px, pz], dosah) {
  const od = d => Math.hypot(Math.max(d.x0 - px, 0, px - d.x1), Math.max(d.z0 - pz, 0, pz - d.z1));
  const [prvni, ...dalsi] = domy.filter(d => d.sidlo).sort((a, b) => od(a) - od(b));
  if (!prvni || od(prvni) > dosah) return [];
  const casti = [prvni], zbyva = new Set(dalsi);
  for (const k of casti) for (const d of zbyva) {
    if (d.sidlo !== k.sidlo && (d.x0 > k.x1 + 18 || d.x1 < k.x0 - 18 || d.z0 > k.z1 + 18 || d.z1 < k.z0 - 18)) continue;
    zbyva.delete(d); casti.push(d);
  }
  return casti;
}

// Nejmenší vypuklý obrys kolem všech dílů
export function obrysSidla(casti) {
  const body = casti.flatMap(d => d.p).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const pul = rada => {
    const o = [];
    for (const p of rada) {
      while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (p[1] - o.at(-2)[1]) <= (o.at(-1)[1] - o.at(-2)[1]) * (p[0] - o.at(-2)[0])) o.pop();
      o.push(p);
    }
    return o.slice(0, -1);
  };
  const obrys = [...pul(body), ...pul([...body].reverse())];
  if (obrys.length > 2 && plocha(obrys) < NEJVETSI) return obrys;
}

// Jaká část sídla je vidět v obraze. Počítají se díly, jejichž vršek není nad
// horním okrajem ani schovaný za zdí nebo svahem a z dálky nejsou moc malé. Zeď
// přímo před hráčem tak nepřeváží celý hrad opodál. Jednou korunou hrad ještě
// prosvítá, každé čtyři metry listí z výhledu uberou a přes les vidět není.
const LISTI = .62;
// Kde výšku korun neznáme, počítáme v lese se vzrostlými stromy. Když data na
// pomalé síti nedorazí, začal by hráč jinak mezi kmeny a hrad by neviděl.
const vyskaStromu = ({ koruna, typ }) => (x, z) => koruna?.(x, z) ?? ([10, 95].includes(typ(x, z)) ? 16 : 0);
function zaber(m, dily, svet) {
  const { teren, strecha } = svet, stromy = vyskaStromu(svet);
  const oci = teren(m.x, m.z) + OCI, sx = Math.sin(m.u), sz = -Math.cos(m.u);
  let celkem = 0;
  for (const d of dily) {
    const dx = d.sx - m.x, dz = d.sz - m.z, r = Math.hypot(dx, dz), vrsek = (d.vrch - .5 - oci) / r;
    if (r < 4 || dx * sx + dz * sz < .8 * r || vrsek > .75 || vrsek < -.3) continue;
    // Vršek a střed zdi. Nad střechami vsi vyčnívá hrad celý, za domem jen špička.
    let horni = 1, stred = 1;
    const polovina = vrsek - .5 * d.vyska / r;
    for (let q = 4; q < r && horni; q += 4) {
      const x = m.x + dx * q / r, z = m.z + dz * q / r;
      if (x >= d.x0 && x <= d.x1 && z >= d.z0 && z <= d.z1) break;
      const h = teren(x, z), zed = Math.max(h, strecha(x, z)), strom = stromy(x, z);
      const v = oci + vrsek * q, w = oci + polovina * q, listi = y => strom > 3 && y > h + .2 * strom && y < h + strom;
      if (zed > v) horni = 0; else if (listi(v)) horni *= LISTI;
      if (zed > w) stred = 0; else if (listi(w)) stred *= LISTI;
    }
    // Hrad na skále vypadá zdola větší, než kolik sám měří.
    const tycici = Math.max(d.vyska, Math.min(2 * d.vyska, d.vrch - oci));
    // Věž, která sahá až k hornímu okraji obrazu, zakrývají tlačítka.
    celkem += horni * (.4 + .6 * stred) * d.vaha * Math.min(1, tycici / r / .25) * (1 - .6 * plynule(.64, .74, vrsek));
  }
  return celkem;
}

export function vychozisteSidla(zadani, svet) {
  // Bod hradu v atlasu leží často desítky metrů vedle, na volné zemi ho hledáme dál.
  const zblizka = vychoziste(zadani, svet), casti = castiSidla(zadani.domy, zadani.dopad, zblizka ? 25 : 90);
  const obrys = casti.length && !zblizka?.nazev && obrysSidla(casti);
  if (!obrys) return zblizka;
  const dily = casti.map(d => ({ ...d, sx: (d.x0 + d.x1) / 2, sz: (d.z0 + d.z1) / 2, vrch: vrchDomu(d), sirka: Math.sqrt(plocha(d.p)) }))
    .map(d => ({ ...d, vyska: d.vrch - svet.teren(d.sx, d.sz) }))
    // Podle věží se hrad pozná, proto váží víc než dlouhé nízké křídlo.
    .map(d => ({ ...d, vaha: d.sirka * d.vyska * (d.hrad === 'vez' ? 2 : 1) })).filter(d => d.vyska > 4).sort((a, b) => b.vaha - a.vaha).slice(0, 26);
  const celek = dily.reduce((s, d) => s + d.vaha, 0);
  for (const d of dily) d.vaha /= celek;
  const kolik = m => m?.smer == null ? 0 : zaber({ ...m, u: m.smer }, dily, svet);
  const zvenku = vychoziste({ ...zadani, pamatky: [], sidlo: obrys }, { ...svet, zaber: m => zaber(m, dily, svet) });
  // Pohled z nádvoří necháme jen tam, kde je zvenku vidět mnohem méně.
  const start = kolik(zvenku) > .5 * kolik(zblizka) ? zvenku : zblizka || zvenku;
  // Hrad utopený v lese odnikud vidět není. Hráč pak zůstane tam, kam přistál.
  if (start === zvenku && !zblizka && kolik(zvenku) < .05) return;
  return start && { ...start, sidlo: true };
}

// Kdo z glóbu trefí kolejiště, začne vedle něj. Nejbližší rovné místo, kde
// nejezdí vlaky ani auta, bývá nástupiště, chodník nebo ulice nad zářezem.
export function mimoKoleje([px, pz], { teren, strecha, typ, voda, trasa, plot = () => false }) {
  const sucho = naSuchu({ typ, voda });
  const vlak = (x, z) => { const t = trasa(x, z); return t?.koleje && t.podtrida !== 'tram'; };
  if (!vlak(px, pz)) return;
  let nej, cena = Infinity;
  for (let r = 5; r <= 180 && r < cena; r += 2.5) for (let i = 0; i < 32; i++) {
    const x = px + r * Math.sin(i * Math.PI / 16), z = pz - r * Math.cos(i * Math.PI / 16), h = teren(x, z);
    if (!(h > 0) || !sucho(x, z) || strecha(x, z) > h || plot(x, z, 1.2)) continue;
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

// Kdo z glóbu trefí kout u zdi, měl by ji hned za zády nebo před očima. Pár
// kroků stranou se kamera za hráče vejde a je vidět do ulice nebo na dvůr.
export function odZdi([px, pz], { teren, strecha, typ, voda, trasa, plot = () => false, plno }) {
  const sucho = naSuchu({ typ, voda }), zed = (x, z) => strecha(x, z) > teren(x, z) + 1;
  const misto = (x, z) => {
    for (let r = .4; r < 3; r += .4) for (let i = 0; i < 16; i++) {
      const a = x + r * Math.sin(i * Math.PI / 8), c = z - r * Math.cos(i * Math.PI / 8);
      if (zed(a, c) || r < 1.3 && plot(a, c, .3)) return r;
    }
    return 3;
  };
  const doma = zed(px, pz) || !(teren(px, pz) > 0) ? 3 : misto(px, pz);
  if (doma > 1.3) return;
  let nej, cena = 7 * (3 - doma);
  for (let r = 1; r <= 12 && r < cena; r++) for (let i = 0; i < 24; i++) {
    const dx = Math.sin(i * Math.PI / 12), dz = -Math.cos(i * Math.PI / 12), x = px + r * dx, z = pz + r * dz, h = teren(x, z);
    if (!(h > 0) || !sucho(x, z) || plno?.(x, z) || Math.abs(h - teren(px, pz)) > .5 * r) continue;
    const cesta = trasa(x, z);
    if (cesta?.most || cesta?.koleje) continue;
    // Do vedlejšího dvora přes zeď ani plot hráče nepřesuneme.
    let volno = true;
    for (let q = .4; q <= r && volno; q += .4) volno = !zed(px + q * dx, pz + q * dz) && !(q > 1 && plot(px + q * dx, pz + q * dz, .3));
    if (!volno) continue;
    const c = r + 7 * (3 - misto(x, z)) + (cesta?.w >= 4.5 ? 2.5 : 0);
    if (c < cena) { cena = c; nej = { x, z }; }
  }
  return nej;
}

// Kdo z glóbu trefí horu pár metrů pod vrcholem, postaví se rovnou na něj.
// Z prudkého svahu ho přesuneme na nejbližší římsu, jinak by kamera uvázla ve
// skále a místo výhledu by byla vidět jen stěna.
export function naHore([px, pz], { teren, strecha, typ, voda, trasa, plot = () => false }) {
  const sucho = naSuchu({ typ, voda });
  const sklon = (x, z, d = 4) => Math.hypot(teren(x + d, z) - teren(x - d, z), teren(x, z + d) - teren(x, z - d)) / (2 * d);
  const kolem = (x, z, r, i, n) => [x + r * Math.sin(i * 2 * Math.PI / n), z - r * Math.cos(i * 2 * Math.PI / n)];
  const volno = (x, z) => {
    const h = teren(x, z), cesta = trasa(x, z);
    return h > 0 && sucho(x, z) && strecha(x, z) <= h && !cesta?.koleje && !cesta?.most && !plot(x, z, 1.2);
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
export function vychoziste({ domy, celky = [], pamatky = [], dopad, smer = 0, sirka = 0, sidlo },
  { teren, strecha, typ, voda, trasa, plno, koruna, plot = () => false, zaber }) {
  const sucho = naSuchu({ typ, voda }), vysokyStrom = vyskaStromu({ koruna, typ });
  const [px, pz] = dopad, zeme = teren(px, pz);
  if (!(zeme > 0)) return;
  const pamatka = pamatky.find(m => uvnitr(m.dosah || m.obrys, px, pz));
  const naStrese = strecha(px, pz, zeme) > zeme + .8;
  if (!sidlo && !pamatka && !naStrese && !celky.some(p => uvnitr(p, px, pz))) return;
  const obrys = sidlo || pamatka?.obrys || obrysStavby(domy, celky, dopad);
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
  // Mrakodrap se zblízka do obrazu nevejde, stojí za to od něj poodejít.
  const blizko = .5 - .38 * plynule(340, 480, vrch - zeme) - .4 * plynule(500, 700, vrch - zeme);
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
      const strom = vysokyStrom(x, z);
      if (vlastni(x, z)) { okraj = r; pata = h; pred = []; stromy = []; vLese = 0; continue; }
      if (les) vLese++;
      const od = r - okraj, oci = h + OCI;
      if (od > 3.5 && h > 0 && s <= h && sucho(x, z)) {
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
          (.25 + .75 * videt) * (.6 + .4 * plynule(4, 11, od)) * (1 - blizko * plynule(30, DOSAH, od)) + .05 * Math.cos(u - smer) + osvit * Math.cos(u - slunce) + celem * Math.cos(u - lic) -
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
        const y = oci + (zeme + (meri - zeme) * .6 - oci) * i / n, h = teren(a, c), strom = vysokyStrom(a, c);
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
    // Mírný svah kamera přeleze, na stěnu ani sráz za zády nestačí.
    return strecha(x, z) <= teren(x, z) && !(b === 0 && (plot(x, z, .9) || d < 4 && teren(x, z) > teren(m.x, m.z) + 1.9));
  }));
  // Plot těsně před hráčem by zakryl výhled, za zády by k němu přitiskl kameru.
  const vpredu = m => [2, 3.5, 5, 7].every(d => [-.3 * d, 0, .3 * d].every(b =>
    !plot(m.x + Math.sin(m.u) * d + Math.cos(m.u) * b, m.z - Math.cos(m.u) * d + Math.sin(m.u) * b, 1)));
  // Ze sídla s nádvořím má být vidět co nejvíc, ne jen nejbližší zeď. Hrad stojí
  // často na prudkém kopci, proto vybíráme z použitelných míst ve všech směrech.
  if (zaber) {
    const smery = new Map(), nejlepsi = Math.max(.01, dost[0]?.skore || 0);
    for (const m of mista) {
      const s = smery.get(m.u) || [];
      if (m.od < 7 || s.length > 4 || s.some(q => Math.abs(q.r - m.r) < 13) || !volno(m.x, m.z, 1.5) || !zady(m)) continue;
      smery.set(m.u, [...s, m]);
      // Lépe vynikne ze široké strany, s odstupem a se sluncem v zádech.
      m.zaber = zaber(m) * (.6 + .4 * omez(m.skore / nejlepsi, 0, 1)) * (.7 + .3 * m.bok / nejsirsi) *
        (.5 + .5 * plynule(6, 42, m.od)) * (1 - .5 * plynule(70, 300, m.od)) * (.85 + .15 * Math.min(1, Math.abs(sirka) / 25) * Math.cos(m.u - slunce));
    }
    dost.splice(0, dost.length, ...[...smery.values()].flat().sort((a, c) => c.zaber - a.zaber));
  }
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
