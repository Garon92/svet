// Kresba letiště v dlaždicích světa: povrch drah, barva na nich, červené cedule,
// větrné rukávy a návěstidla. Co kde leží, připraví letiste.js.
import { rozdelPruh } from './domy.js?v=ee586d93';
import { ShapeUtils, Vector2 } from '../vendor/three-187/three.core.js';
import { znackyDrah, tahy, druhPlochy, jeZpevnena, DRAHA, POJEZD, STOJANKA } from './letiste.js?v=ee586d93';
import { TYPY, naLetadle, dotykaSe, jeSoukrome } from './letadlo-tvar.js?v=ee586d93';
import { uvnitr } from './prostor.js?v=ee586d93';
import { kresliMost, kresliChodbu } from './nastupni-mosty.js?v=ee586d93';
import { rozmistiTechniku, kresliVuz, VOZY } from './letistni-technika.js?v=ee586d93';

const vzd = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const ZLUTA = 0xe0ae2c, CERVENA = 0xb3241d, BILA = 0xf1f1ec;
export const POVRCH_DRAHY = -65, BARVA = -69, ZARE = -10.4;

// Průměrná barva dráhy na snímku. Asfalt a beton se tak liší stejně jako ve skutečnosti.
export function odstinDrahy({ a, b, w }, obraz, stopy = [-.36, -.3, .3, .36]) {
  if (!obraz) return null;
  const L = vzd(a, b), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], c = [0, 0, 0];
  let n = 0;
  for (let t = 200; t < L - 200; t += 6) for (const o of stopy) {
    const x = a[0] + u[0] * t - u[1] * o * w, z = a[1] + u[1] * t + u[0] * o * w;
    const i = Math.floor(obraz.n / 2 + (x + obraz.dx) / obraz.krok), j = Math.floor(obraz.n / 2 + (z + obraz.dz) / obraz.krok), k = 4 * (i + obraz.n * j);
    if (i < 0 || j < 0 || i >= obraz.n || j >= obraz.n || !obraz.rgba[k + 3]) continue;
    for (let s = 0; s < 3; s++) c[s] += obraz.rgba[k + s];
    n++;
  }
  if (n < 60) return null;
  const prumer = c.map(v => v / n), jas = Math.max(...prumer), k = Math.min(1, 176 / jas) * Math.max(1, 62 / jas);
  return prumer.reduce((h, v) => h << 8 | Math.min(255, Math.round(v * k)), 0);
}

// Místa, kde pojezdová dráha vjíždí k dráze a letadlo čeká na povolení.
export function cekaciMista(l) {
  const ven = [];
  for (const d of l.drahy) {
    if (d.povrch !== 'zpevneny') continue;
    const L = vzd(d.a, d.b), u = [(d.b[0] - d.a[0]) / L, (d.b[1] - d.a[1]) / L], mez = d.w >= 45 ? 90 : d.w >= 30 ? 60 : 38;
    const od = ([x, z]) => (x - d.a[0]) * u[1] - (z - d.a[1]) * u[0], podel = ([x, z]) => (x - d.a[0]) * u[0] + (z - d.a[1]) * u[1];
    for (const { p } of l.pojezdy) for (let i = 1; i < p.length; i++) {
      const [q, r] = [od(p[i - 1]), od(p[i])];
      for (const s of [-1, 1]) {
        if ((q * s - mez) * (r * s - mez) >= 0) continue;
        const f = (s * mez - q) / (r - q), x = p[i - 1][0] + (p[i][0] - p[i - 1][0]) * f, z = p[i - 1][1] + (p[i][1] - p[i - 1][1]) * f, t = podel([x, z]);
        if (t < -60 || t > L + 60 || ven.some(v => Math.hypot(v.x - x, v.z - z) < 24)) continue;
        const M = vzd(p[i - 1], p[i]), smer = r * s > q * s ? -1 : 1;
        // Směr míří k dráze. Čára téměř souběžná s dráhou čekací místo není.
        const dx = (p[i][0] - p[i - 1][0]) / M * smer, dz = (p[i][1] - p[i - 1][1]) / M * smer;
        if (Math.abs(dx * u[1] - dz * u[0]) < .42) continue;
        ven.push({ x, z, dx, dz, text: [d.A?.cislo, d.B?.cislo].filter(Boolean).join('-') || d.ref.replace('/', '-') });
      }
    }
  }
  return ven;
}

// Vše, co se maluje a staví, rozdělené podle středu do dlaždic po 256 m.
export function rozlozLetiste(l, dil, { usa, obraz, teren, strecha, letadla = [] }) {
  const kam = (x, z) => dil(x, z).letiste ??= { povrch: [], znacky: [], blizke: [], cedule: [], rukavy: [], heliporty: [], svetla: [], mosty: [], chodby: [], vozy: [], stozary: [] };
  const vlozit = (druh, p, c) => kam((p[0][0] + p[2][0]) / 2, (p[0][1] + p[2][1]) / 2)[druh].push({ p, c });
  const svetla = [];
  for (const d of l.drahy) {
    const L = vzd(d.a, d.b), u = [(d.b[0] - d.a[0]) / L, (d.b[1] - d.a[1]) / L];
    const bod = (t, o) => [d.a[0] + u[0] * t - u[1] * o, d.a[1] + u[1] * t + u[0] * o];
    if (d.povrch !== 'zpevneny') continue;
    const c = odstinDrahy(d, obraz) ?? 0x67686a, kraje = .5 + 4 / d.w, cOkraj = d.okraj > 2 ? odstinDrahy(d, obraz, [-kraje, kraje]) ?? 0x5d5e5f : 0;
    // Ke každému bodu patří metry od osy a od bližšího prahu, podle nich leží stopy pneumatik.
    // Konec za okrajem výřezu neznáme, tam se nekreslí.
    const odPrahu = t => Math.min(d.A ? t - d.A.prah : 1e4, d.B ? L - t - d.B.prah : 1e4);
    const naDraze = ([x, z]) => {
      const t = (x - d.a[0]) * u[0] + (z - d.a[1]) * u[1], o = (z - d.a[1]) * u[0] - (x - d.a[0]) * u[1];
      return [x, z, o, odPrahu(t)];
    };
    for (let t = 0; t < L; t += 40) {
      const k = Math.min(L, t + 40);
      vlozit('povrch', [bod(t, -d.w / 2), bod(t, d.w / 2), bod(k, d.w / 2), bod(k, -d.w / 2)].map(naDraze), c);
      if (d.okraj > 2) for (const s of [-1, 1]) vlozit('povrch', [bod(t, s * d.w / 2), bod(t, s * (d.w / 2 + d.okraj)), bod(k, s * (d.w / 2 + d.okraj)), bod(k, s * d.w / 2)].map(naDraze), cOkraj);
    }
    for (const { p, c } of znackyDrah({ drahy: [d] }, usa)) vlozit('znacky', p.map(naDraze), c);
    // Návěstidla po šedesáti metrech: bílá podél dráhy, zelený práh a červený konec.
    if (!l.velke && !(d.w >= 30)) continue;
    const kraj = d.w / 2 + 1.6;
    for (let t = 0; t <= L; t += 60) for (const s of [-1, 1]) svetla.push([...bod(t, s * kraj), 0]);
    for (const [k, t, ven] of [[d.A, 0, -1], [d.B, L, 1]]) if (k) for (let o = -d.w / 2 + 1.5; o <= d.w / 2; o += 3) {
      svetla.push([...bod(t + ven * 1.5, o), 1]);
      if (Math.abs(o) > 3) svetla.push([...bod(t + ven * 2.6, o), 2]);
    }
  }
  // Žlutá osa pojezdové dráhy. Po ní pilot vede příďové kolo.
  for (const { p } of l.pojezdy) for (let i = 1; i < p.length; i++) {
    const [a, b] = [p[i - 1], p[i]], L = vzd(a, b);
    if (L < .4) continue;
    const x = (b[1] - a[1]) / L, z = (a[0] - b[0]) / L, n = Math.ceil(L / 12);
    for (let j = 0; j < n; j++) {
      const [q, r] = [j / n, (j + 1) / n].map(f => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
      // Přes dráhu se čára nemaluje, končí na jejím kraji.
      const pod = druhPlochy(l, (q[0] + r[0]) / 2, (q[1] + r[1]) / 2);
      if (!jeZpevnena(pod) || pod === DRAHA) continue;
      vlozit('blizke', [[q[0] - x * .14, q[1] - z * .14], [q[0] + x * .14, q[1] + z * .14], [r[0] + x * .14, r[1] + z * .14], [r[0] - x * .14, r[1] - z * .14]], ZLUTA);
      // Modrá světla na krajích pojezdu.
      if (l.velke && j % 4 === 1) for (const s of [-1, 1]) {
        const mx = (q[0] + r[0]) / 2 + s * x * 13, mz = (q[1] + r[1]) / 2 + s * z * 13;
        if (druhPlochy(l, mx, mz) > POJEZD) svetla.push([mx, mz, 3]);
      }
    }
  }
  // Na heliportu je kruh s písmenem H, na zemi i na střeše mrakodrapu.
  const heliporty = l.heliporty.map(h => ({ ...h, r: 6.5 }));
  for (const { druh, p } of l.plochy) if (druh === 'helipad') {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const [x, z] of p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    const x = (x0 + x1) / 2, z = (z0 + z1) / 2, r = Math.min(x1 - x0, z1 - z0) * .36;
    if (r > 2 && !heliporty.some(h => Math.hypot(h.x - x, h.z - z) < 14)) heliporty.push({ x, z, r: Math.min(r, 8) });
  }
  for (const h of heliporty) kam(h.x, h.z).heliporty.push(h);
  const cekani = cekaciMista(l);
  for (const { x, z, dx, dz, text } of cekani) {
    const bod = (t, o) => [x + dx * t - dz * o, z + dz * t + dx * o], ctyr = (t0, t1, o0, o1) => [bod(t0, o0), bod(t0, o1), bod(t1, o1), bod(t1, o0)];
    for (const t of [0, .6]) vlozit('blizke', ctyr(t, t + .3, -11, 11), ZLUTA);
    for (const t of [1.2, 1.8]) for (let o = -10.5; o < 10.6; o += 1.8) vlozit('blizke', ctyr(t, t + .3, o, o + .9), ZLUTA);
    if (text) for (const s of [-1, 1]) {
      const p = bod(-.5, s * 17);
      if (strecha(...p) <= teren(...p)) kam(...p).cedule.push({ x: p[0], z: p[1], dx, dz, text });
    }
  }
  // Větrný rukáv u obou prahů, stranou od dráhy.
  for (const d of l.drahy) if (d.A || d.B) {
    const L = vzd(d.a, d.b), u = [(d.b[0] - d.a[0]) / L, (d.b[1] - d.a[1]) / L];
    for (const [k, t] of [[d.A, 300], [d.B, L - 300]]) if (k && L > 650 || k && t === 300) for (const s of [-1, 1]) {
      const tt = Math.min(t, L * .8), o = s * (d.w / 2 + 55), x = d.a[0] + u[0] * tt - u[1] * o, z = d.a[1] + u[1] * tt + u[0] * o;
      if (jeZpevnena(druhPlochy(l, x, z)) || strecha(x, z) > teren(x, z) || teren(x, z) <= .2) continue;
      kam(x, z).rukavy.push({ x, z });
      break;
    }
  }
  const stoji = letadla.filter(a => !jede(l, a));
  stani(l, stoji, vlozit);
  const pevne = [], reflektory = [];
  for (const m of l.mosty || []) { kam(...m.osa.at(-1)).mosty.push(m); kresliMost(m, false, { bod() {}, barva: () => 0, teren, pevny: pevne }); }
  for (const p of l.chodby || []) kam(...p[0]).chodby.push(p);
  for (const v of rozmistiTechniku(stoji, letadla, l.mosty || [], (x, z) => druhPlochy(l, x, z) === STOJANKA && strecha(x, z) <= teren(x, z))) {
    kam(v.x, v.z).vozy.push(v);
    const h = VOZY[v.druh][2];
    if (h) for (const [x, z] of v.body) pevne.push({ x, z, r: v.r, y: teren(x, z), h });
  }
  for (const s of svetla) if (strecha(s[0], s[1]) <= teren(s[0], s[1])) kam(s[0], s[1]).svetla.push(s);
  for (const [x, z] of stozary(l, letadla, (x, z) => strecha(x, z) <= teren(x, z))) {
    kam(x, z).stozary.push([x, z]);
    pevne.push({ x, z, r: .45, y: teren(x, z), h: STOZAR });
    reflektory.push([x, z, 62, 175]);
    svetla.push([x, z, 4, STOZAR - .5]);
  }
  return { cekani: cekani.length, svetla, pevne, reflektory };
}

const STOZAR = 25;
// Vysoké stožáry s reflektory stojí na velkém letišti podél haly mezi letadly.
export function stozary(l, letadla, volno) {
  const ven = [], uMostu = (x, z) => (l.mosty || []).some(({ osa }) => osa.some((b, i) => {
    if (!i) return false;
    const a = osa[i - 1], u = [b[0] - a[0], b[1] - a[1]], f = Math.max(0, Math.min(1, ((x - a[0]) * u[0] + (z - a[1]) * u[1]) / (u[0] ** 2 + u[1] ** 2 || 1)));
    return Math.hypot(x - a[0] - u[0] * f, z - a[1] - u[1] * f) < 4.6;
  }));
  if (l.velke) for (const p of l.haly || []) for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], D = vzd(a, b), n = [(b[1] - a[1]) / D, (a[0] - b[0]) / D];
    if (!(D > 6)) continue;
    const s = uvnitr(p, (a[0] + b[0]) / 2 + n[0], (a[1] + b[1]) / 2 + n[1]) ? -7 : 7;
    for (let t = 3; t < D; t += 6) {
      const x = a[0] + (b[0] - a[0]) * t / D + n[0] * s, z = a[1] + (b[1] - a[1]) * t / D + n[1] * s;
      if (druhPlochy(l, x, z) === STOJANKA && volno(x, z) && !ven.some(q => Math.hypot(q[0] - x, q[1] - z) < 64) && !uMostu(x, z) && !letadla.some(q => dotykaSe(q, x, z, 3))) ven.push([x, z]);
    }
  }
  return ven;
}
// Letadlo, před kterým i za kterým vede pojezdová dráha, právě jede. Nikdo u něj nestojí.
export function jede(l, a) {
  const t = TYPY[a.typ], uCary = ([x, z]) => l.pojezdy.some(({ p }) => p.some((b, i) => {
    if (!i) return false;
    const c = p[i - 1], u = [b[0] - c[0], b[1] - c[1]], f = Math.max(0, Math.min(1, ((x - c[0]) * u[0] + (z - c[1]) * u[1]) / (u[0] ** 2 + u[1] ** 2 || 1)));
    return Math.hypot(x - c[0] - u[0] * f, z - c[1] - u[1] * f) < 8;
  }));
  return [-26, -9, t.L + 9].every(o => uCary(naLetadle(a, 0, o / a.meritko)));
}
// Žlutá čára, po které letadlo zajede na své místo, příčka pro příďové kolo a číslo stání z mapy.
function stani(l, letadla, vlozit) {
  for (const a of letadla) {
    const t = TYPY[a.typ], m = a.meritko;
    // Soukromá letadla parkují, kde je místo, vlastní čáru nemívají.
    if (t.male || jeSoukrome(a.typ) || druhPlochy(l, a.x, a.z) !== STOJANKA) continue;
    const kolo = t.predni * t.L, konec = t.L + a.pred + a.zad + 34 / m, ctyr = (o0, o1, x0, x1) => [[o0, x0], [o0, x1], [o1, x1], [o1, x0]].map(([o, x]) => naLetadle(a, x / m, o));
    for (let o = kolo - 1; o < konec; o += 8) {
      const k = Math.min(konec, o + 8), [x, z] = naLetadle(a, 0, k);
      if (druhPlochy(l, x, z) !== STOJANKA) break;
      vlozit('blizke', ctyr(o, k, -.15, .15), ZLUTA);
    }
    vlozit('blizke', ctyr(kolo - .2, kolo + .2, -1.6, 1.6), ZLUTA);
    const brana = l.brany.filter(g => g.ref && g.ref.length < 5).map(g => [Math.hypot(g.x - a.x, g.z - a.z), g]).sort((p, q) => p[0] - q[0])[0];
    if (!brana || brana[0] > 48 || letadla.some(b => b !== a && Math.hypot(b.x - brana[1].x, b.z - brana[1].z) < brana[0])) continue;
    const u = t.L + a.pred + a.zad + 7 / m, [x, z] = naLetadle(a, 0, u);
    // Číslo čte pilot, který přijíždí od ocasu.
    if (druhPlochy(l, x, z) === STOJANKA) for (const q of tahy(brana[1].ref, 2.4)) vlozit('blizke', q.map(([s, v]) => naLetadle(a, (s - 2.6 - .55 * brana[1].ref.length) / m, u - v / m)), ZLUTA);
  }
}

export const BARVY_SVETEL = [0xfff2d2, 0x35e07a, 0xff3a2c, 0x3c78ff, 0xffe9bd];

export function kresliLetiste(l, detail, { bod, pocet: pozice, barva, teren, strecha, krok, vrstvy, predmety }) {
  const naZemi = (seznam, h, kod, vrstva) => {
    const od = pozice();
    for (const { p, c } of seznam) {
      const odstin = barva(c);
      // Obraz dráhy se láme po trojúhelnících terénu, jinak by jím prosvítala tráva.
      rozdelPruh(p, krok, v => {
        for (let i = 2; i < v.length; i++) {
          const [q, r, s] = [v[0], v[i - 1], v[i]], nahoru = (r[0] - q[0]) * (s[1] - q[1]) - (r[1] - q[1]) * (s[0] - q[0]) < 0;
          for (const [x, z, o = 0, t = 0] of nahoru ? [q, r, s] : [q, s, r]) bod(x, teren(x, z) + h, z, odstin, kod + o / 100, t);
        }
      });
    }
    if (pozice() > od) vrstvy.push([od, pozice(), vrstva]);
  };
  naZemi(l.povrch, .035, POVRCH_DRAHY, 6);
  naZemi(l.znacky, .055, BARVA, 19);
  for (const { x, z, r } of l.heliporty) {
    const y = Math.max(teren(x, z), strecha(x, z)), od = pozice(), c = barva(0xeeeeea), kraj = [], naStrese = y > teren(x, z) + .5;
    // Střecha musí být rovná a celý kruh se na ni musí vejít.
    if ([0, 1, 2, 3].some(i => Math.abs(Math.max(teren(x + r * Math.cos(i * 1.571), z + r * Math.sin(i * 1.571)), strecha(x + r * Math.cos(i * 1.571), z + r * Math.sin(i * 1.571))) - y) > (naStrese ? .4 : 1.2))) continue;
    const kus = q => { const v = q.map(([a, b]) => [x + a, naStrese ? y + .09 : teren(x + a, z + b) + .07, z + b]); for (const i of [0, 1, 2, 0, 2, 3]) bod(...v[i], c, BARVA, 0); };
    for (let i = 0; i < 28; i++) {
      const [a, b] = [i, i + 1].map(j => [Math.cos(j * Math.PI / 14), Math.sin(j * Math.PI / 14)]);
      kus([[b[0] * r, b[1] * r], [a[0] * r, a[1] * r], [a[0] * (r - .4), a[1] * (r - .4)], [b[0] * (r - .4), b[1] * (r - .4)]].reverse());
    }
    const s = r / 6.5;
    for (const [a, b, u, v] of [[-1.5, -.9, -2, 2], [.9, 1.5, -2, 2], [-.9, .9, -.3, .3]]) kus([[a, u], [a, v], [b, v], [b, u]].map(q => q.map(w => w * s)));
    vrstvy.push([od, pozice(), 20]);
    predmety.push({ druh: 'letiste', typ: 'heliport', od: od / 3, do: pozice() / 3 });
  }
  const kresli = { bod, barva, teren, trojuhelniky: p => ShapeUtils.triangulateShape(p.map(([x, z]) => new Vector2(x, z)), []).map(t => t.map(i => p[i])) };
  for (const [seznam, kresba] of [[l.mosty, kresliMost], [l.chodby, kresliChodbu]]) for (const m of seznam) {
    const od = pozice() / 3;
    kresba(m, detail, kresli);
    predmety.push({ druh: 'letiste', typ: 'most', odhad: m.odhad, od, do: pozice() / 3 });
  }
  for (const v of l.vozy) {
    const od = pozice() / 3;
    kresliVuz(v, detail, kresli);
    if (pozice() / 3 > od) predmety.push({ druh: 'letiste', typ: 'vuz', vuz: v.druh, od, do: pozice() / 3 });
  }
  for (const [x, z] of l.stozary) {
    const od = pozice() / 3, y = teren(x, z), n = detail ? 8 : 4, kov = barva(0x9a9fa3), tmava = barva(0x54595d), sklo = barva(BARVY_SVETEL[4]);
    const k = (i, r, v) => [x + Math.cos(i * 2 * Math.PI / n) * r, y + v, z + Math.sin(i * 2 * Math.PI / n) * r];
    const pas = (r0, v0, r1, v1, c, kod = -1) => { for (let i = 0; i < n; i++) for (const [q, w, e] of [[k(i + 1, r0, v0), k(i, r0, v0), k(i, r1, v1)], [k(i + 1, r0, v0), k(i, r1, v1), k(i + 1, r1, v1)]]) for (const p of [q, w, e]) bod(...p, c, kod, 0); };
    pas(.42, -.4, .16, STOZAR - 1.5, kov);
    // Koruna: prstenec svítidel skloněných k zemi, nahoře plášť.
    pas(.16, STOZAR - 1.5, 1.05, STOZAR - 1.3, tmava); pas(1.05, STOZAR - 1.3, 1.5, STOZAR - .55, sklo, ZARE); pas(1.5, STOZAR - .55, 1.2, STOZAR - .3, tmava); pas(1.2, STOZAR - .3, .02, STOZAR - .1, tmava);
    predmety.push({ druh: 'letiste', typ: 'stozar', od, do: pozice() / 3 });
  }
  if (!detail) return;
  naZemi(l.blizke, .05, BARVA, 18);
  const troj = (a, b, c, odstin, kod = -1) => { for (const p of [a, b, c]) bod(...p, odstin, kod, 0); };
  const ctyr = (a, b, c, d, odstin, kod) => { troj(a, b, c, odstin, kod); troj(a, c, d, odstin, kod); };
  for (const [x, z, druh] of l.svetla) {
    const y = teren(x, z), telo = barva(druh === 3 ? 0x3a4a6a : 0xc79a2a), zar = barva(BARVY_SVETEL[druh]);
    for (let i = 0; i < 4; i++) {
      const [a, b] = [i, i + 1].map(j => [Math.cos(j * Math.PI / 2 + .78), Math.sin(j * Math.PI / 2 + .78)]);
      const kruh = ([p, q], r, v) => [x + p * r, y + v, z + q * r];
      ctyr(kruh(b, .16, -.05), kruh(a, .16, -.05), kruh(a, .13, .2), kruh(b, .13, .2), telo);
      ctyr(kruh(b, .11, .2), kruh(a, .11, .2), kruh(a, .08, .37), kruh(b, .08, .37), zar, ZARE);
      troj(kruh(b, .08, .37), kruh(a, .08, .37), [x, y + .41, z], zar, ZARE);
    }
  }
  for (const { x, z, dx, dz, text } of l.cedule) {
    // Pilot přijíždí proti ceduli, písmo proto hledí proti směru jízdy.
    const od = pozice() / 3, y = teren(x, z), px = dz, pz = -dx, h = 1.02, sirka = text.length * .42 + .7;
    const m = (o, v, t) => [x - px * o + dx * t, y + v, z - pz * o + dz * t], r = barva(CERVENA), s = barva(0x3b3e40), w = barva(BILA);
    for (const [t, c, k] of [[-.11, r, 1], [.11, s, -1]]) k > 0 ? ctyr(m(-sirka / 2, .35, t), m(sirka / 2, .35, t), m(sirka / 2, .35 + h, t), m(-sirka / 2, .35 + h, t), c)
      : ctyr(m(sirka / 2, .35, t), m(-sirka / 2, .35, t), m(-sirka / 2, .35 + h, t), m(sirka / 2, .35 + h, t), c);
    ctyr(m(-sirka / 2, .35 + h, -.11), m(sirka / 2, .35 + h, -.11), m(sirka / 2, .35 + h, .11), m(-sirka / 2, .35 + h, .11), s);
    for (const q of [-1, 1]) {
      const o = q * sirka / 2;
      const strana = [m(o, .35, -.11), m(o, .35, .11), m(o, .35 + h, .11), m(o, .35 + h, -.11)];
      ctyr(...(q > 0 ? strana : strana.reverse()), s);
      const n = q * sirka * .32;
      ctyr(m(n - .05, -.1, -.03), m(n + .05, -.1, -.03), m(n + .05, .36, -.03), m(n - .05, .36, -.03), s);
      ctyr(m(n + .05, -.1, .03), m(n - .05, -.1, .03), m(n - .05, .36, .03), m(n + .05, .36, .03), s);
    }
    for (const q of tahy(text, .62)) ctyr(...q.map(([a, v]) => m(a, .55 + v, -.125)), w);
    predmety.push({ druh: 'letiste', typ: 'cedule', text, od, do: pozice() / 3 });
  }
  for (const { x, z } of l.rukavy) {
    const od = pozice() / 3, y = teren(x, z), kov = barva(0xb9bdbf);
    const kruh = (i, r, v, sx = 0) => [x + sx + (sx ? 0 : Math.cos(i * Math.PI / 3) * r), y + v + (sx ? Math.cos(i * Math.PI / 3) * r : 0), z + Math.sin(i * Math.PI / 3) * r];
    for (let i = 0; i < 6; i++) {
      ctyr(kruh(i + 1, .11, -.2), kruh(i, .11, -.2), kruh(i, .06, 6.1), kruh(i + 1, .06, 6.1), kov);
      // Pět pruhů, střídavě červený a bílý. Rukáv se ke konci zužuje a trochu klesá.
      for (let j = 0; j < 5; j++) {
        const c = barva(j % 2 ? 0xf3f1ea : 0xd8482b), r = k => .46 - .055 * k, v = k => 5.75 - .035 * k * k, t = k => .12 + .74 * k;
        const [a, b, d, e] = [kruh(i, r(j), v(j), t(j)), kruh(i + 1, r(j), v(j), t(j)), kruh(i + 1, r(j + 1), v(j + 1), t(j + 1)), kruh(i, r(j + 1), v(j + 1), t(j + 1))];
        ctyr(a, b, d, e, c); ctyr(e, d, b, a, c);
      }
    }
    predmety.push({ druh: 'letiste', typ: 'rukav', od, do: pozice() / 3 });
  }
}
