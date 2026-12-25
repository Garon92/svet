// Technika kolem letadel na stojánce: kdo tankuje, nakládá kufry, veze jídlo a tlačí letadlo
// od haly. Na snímku jsou vozíky příliš malé, místa i druhy jsou proto odhad podle toho,
// jak se letadla opravdu odbavují. Směr je stejný jako u letadel: a dopředu, s doprava.
import { TYPY, naLetadle, dotykaSe, jeSoukrome, pudorys } from './letadlo-tvar.js?v=e7a19b01';

const BILA = 0xe4e6e6, ZLUTA = 0xdba122, SEDA = 0x8b9195, TMAVA = 0x2b2e31, HLINIK = 0xb9bfc3, SKLO = 0x2d3b43, CERNA = 0x1a1b1d;
const nahoda = (los, k) => { const v = Math.sin(los * 713.31 + k * 51.173) * 43758.5453; return v - Math.floor(v); };

// Délka, šířka a výška v metrech, podle nich se hledá volné místo a do vozů se naráží.
export const VOZY = {
  tahac: [3, 1.6, 1.9], vozik: [3.3, 1.7, 2], kontejner: [3.4, 2.5, 2.1], pas: [7.6, 2.1, 1.7], nakladac: [8.6, 3.6, 2.9], catering: [8.2, 2.5, 5], cisterna: [9.4, 2.5, 2.7],
  zdroj: [2.7, 1.5, 1.4], schody: [7.4, 2.2, 2.4], vytlacovac: [5.4, 2.6, 1.9], autobus: [13.4, 2.9, 3], kuzel: [.5, .5, 0], klin: [.4, .9, 0],
};

// plocha(x, z) říká, zda je tam volný beton bez střechy; mosty připravil nastupni-mosty.js.
// `body` jsou středy kruhů o poloměru r, kterými se vůz dá obejít.
export function rozmistiTechniku(stoji, letadla, mosty, plocha) {
  const vozy = [], sloupy = mosty.flatMap(m => { const [h, k] = [m.osa.at(-2), m.osa.at(-1)], L = Math.hypot(k[0] - h[0], k[1] - h[1]), t = Math.max(.56 * L + 1, L - 5.2) / L; return [[...h, 1.2], [h[0] + (k[0] - h[0]) * t, h[1] + (k[1] - h[1]) * t, 2.6]]; });
  for (const a of stoji) {
    const t = TYPY[a.typ], m = a.meritko, h = k => nahoda(a.los, k);
    if (t.male) continue;
    const p = pudorys(t), R = t.R, [nabeh, sip, tetiva] = p.kridlo, pul = p.hrana[0], velke = R > 2.5, dopravni = !jeSoukrome(a.typ);
    // vpravo a odPridi v metrech předlohy, natočení proti přídi ve stupních. Vůz pod křídlem
    // smí stát, jinak se letadel, mostů, zdí ani jiných vozů nedotýká.
    const dej = (druh, vpravo, odPridi, uhel, vic = {}) => {
      const [x, z] = naLetadle(a, vpravo, odPridi), smer = a.smer + uhel * Math.PI / 180, [D, S] = VOZY[druh], c = Math.cos(smer), s = Math.sin(smer), r = S / 2, body = [];
      for (let u = -D / 2 + r; u <= D / 2 - r + .01; u += Math.max(.6, Math.min(1.6, D - S || 1))) body.push([x + c * u, z + s * u]);
      if (body.some(([u, v]) => !plocha(u, v) || sloupy.some(q => Math.hypot(q[0] - u, q[1] - v) < q[2] + r) || letadla.some(b => (b !== a || vic.mimo) && dotykaSe(b, u, v, r)) || vozy.some(b => b.body.some(q => Math.hypot(q[0] - u, q[1] - v) < r + b.r + .15)))) return null;
      const vuz = { druh, x, z, smer, body, r, c: Math.floor(h(vozy.length % 97 + 40) * 5), los: h(90 + vozy.length % 13), ...vic };
      vozy.push(vuz);
      return vuz;
    };
    // Vláček: tahač a za ním vozíky v řadě podél trupu.
    const vlacek = (vpravo, odPridi, kolik, druh) => {
      if (!dej('tahac', vpravo, odPridi, 0, { mimo: true })) return;
      for (let i = 0; i < kolik; i++) if (!dej(druh, vpravo, odPridi + (3.7 + i * 3.75) / m, 0, { mimo: true, plny: h(60 + i) < .7 })) break;
    };
    const kuzely = [[-pul, nabeh + sip * (pul - R) + 1.5], [pul, nabeh + sip * (pul - R) + 1.5], [0, t.L + 1.5]];
    if (t.motor.x && dopravni) for (const k of [-1, 1]) kuzely.push([k * p.motor[0], p.motor[1] - 1.4]);
    kuzely.forEach(([s, o]) => dej('kuzel', s, o, 0));
    for (const o of [-.75, .75]) dej('klin', 0, t.predni * t.L + o / m, 0);
    // Každé třetí letadlo jen stojí a čeká.
    if (h(1) < .3) continue;
    const prah = t.prah * m, uTrupu = (delka, mezera = .12) => R + (delka / 2 + mezera) / m;
    if (!a.most && dopravni && a.typ !== 'turbo' && a.typ !== 'region') {
      dej('schody', -uTrupu(7.4), t.dvere[0], 90, { prah });
      if (h(2) < .55) dej('schody', -uTrupu(7.4), t.dvere[1], 90, { prah });
      if (h(3) < .6) dej('autobus', -(R + 13 / m), t.dvere[0] + 3 / m, h(4) < .5 ? 0 : 180);
    }
    if (h(5) < .42 && dopravni) dej('vytlacovac', 0, -(3.9 / m), 180, { oj: 1.4 + t.predni * t.L * m });
    dej('zdroj', R + 1.3 / m, (velke ? 3 : .8) / m, 0, { kabel: [naLetadle(a, .15, t.predni * t.L), .5] });
    const palivo = h(6) < .5 && dopravni;
    if (palivo) { const s = (t.hornokridly ? .5 : .66) * pul; dej('cisterna', s, nabeh + sip * (s - R) - (t.hornokridly ? 6.5 : 5.6) / m, h(7) < .5 ? 0 : 180, { hadice: [naLetadle(a, s, nabeh + sip * (s - R) + .3 * tetiva), p.hrana[1] * m - .25] }); }
    if (velke) {
      const o = .205 * t.L;
      if (h(8) < .75 && dej('nakladac', uTrupu(8.6), o, -90, { prah: (t.osa - .32 * R) * m })) vlacek(R + 12.2 / m, o - 4 / m, 3, 'kontejner');
      const zad = .72 * t.L;
      if (h(9) < .7 && dej('pas', uTrupu(7.6, -.2), zad, -90, { prah: (t.osa - .45 * R) * m })) vlacek(R + 11 / m, zad - 4 / m, 3, 'vozik');
      if (h(10) < .6) dej('catering', uTrupu(8.2), t.dvere[2], -90, { prah });
    } else if (dopravni) {
      const zad = a.typ === 'uzky' ? .62 * t.L : a.typ === 'region' ? .71 * t.L : .74 * t.L;
      if (h(8) < .8 && dej('pas', uTrupu(7.6, -.2), zad, -90, { prah: (t.osa - .42 * R) * m })) vlacek(R + 10.6 / m, zad - 5 / m, 2 + Math.floor(h(11) * 3), 'vozik');
      if (!palivo && a.typ === 'uzky' && h(9) < .6 && dej('pas', uTrupu(7.6, -.2), .225 * t.L, -90, { prah: (t.osa - .42 * R) * m })) vlacek(R + 10.6 / m, .225 * t.L - 5 / m, 2, 'vozik');
      if (a.typ === 'uzky' && h(10) < .5) dej('catering', uTrupu(8.2), t.dvere[h(12) < .5 ? 1 : 0], -90, { prah });
    }
  }
  return vozy;
}

// Letištní vozy bývají bílé nebo žluté, výrazná barva je jen občas.
const LAKY = [BILA, 0xd3a02c, BILA, 0xc9cdcf, 0x35597f], KUFRY = [0x1e2125, 0x2a2e34, 0x23262b, 0x393e45, 0x552b31, 0x2a3b52, 0x4d483f];
// Zblízka mají vozy kola, okna a zábradlí, z dálky zůstanou jen velké tvary.
export function kresliVuz(v, detail, { bod, barva, teren }) {
  const c = Math.cos(v.smer), s = Math.sin(v.smer), y0 = teren(v.x, v.z), lak = LAKY[v.c];
  const P = (a, b, h) => [v.x + c * a - s * b, y0 + h, v.z + s * a + c * b];
  const ctyr = (q, w, e, r, o, kod = -1) => { const t = barva(o); for (const p of [q, w, e, q, e, r]) bod(...p, t, kod, 0); };
  // Šestistěn: spodek a vršek mohou mít vepředu jinou výšku než vzadu.
  const kvadr = (a0, a1, b0, b1, [d0, d1], [h0, h1], o, vrch = o, kod) => {
    ctyr(P(a0, b0, h0), P(a0, b1, h0), P(a1, b1, h1), P(a1, b0, h1), vrch, kod);
    ctyr(P(a0, b1, d0), P(a1, b1, d1), P(a1, b1, h1), P(a0, b1, h0), o, kod); ctyr(P(a1, b0, d1), P(a0, b0, d0), P(a0, b0, h0), P(a1, b0, h1), o, kod);
    ctyr(P(a1, b1, d1), P(a1, b0, d1), P(a1, b0, h1), P(a1, b1, h1), o, kod); ctyr(P(a0, b0, d0), P(a0, b1, d0), P(a0, b1, h0), P(a0, b0, h0), o, kod);
  };
  const k = (a0, a1, b0, b1, d, h, o, vrch, kod) => kvadr(a0, a1, b0, b1, [d, d], [h, h], o, vrch, kod);
  const kola = (mista, rozchod, r = .36, w = .24) => {
    if (detail) for (const a of mista) for (const q of [-1, 1]) {
      const n = 10, b = q * rozchod, K = (i, R, o) => P(a + Math.cos(i * 2 * Math.PI / n) * R, b + q * o, r + Math.sin(i * 2 * Math.PI / n) * R);
      for (let i = 0; i < n; i++) {
        const [e, f] = q > 0 ? [i, i + 1] : [i + 1, i];
        ctyr(K(e, r, 0), K(f, r, 0), K(f, r * .55, .01), K(e, r * .55, .01), CERNA); ctyr(K(e, r * .55, .01), K(f, r * .55, .01), P(a, b + q * .02, r), P(a, b + q * .02, r), 0x9a9fa3);
        ctyr(K(f, r, 0), K(e, r, 0), K(e, r, -w), K(f, r, -w), CERNA);
      }
    }
  };
  const tyc = (q, w, r, o) => { const d = [0, 1, 2].map(i => w[i] - q[i]), L = Math.hypot(...d), u = Math.abs(d[1]) > .8 * L ? [1, 0, 0] : [0, 1, 0], e = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], l = Math.hypot(...e), E = e.map(x => x / l * r), F = [d[1] * E[2] - d[2] * E[1], d[2] * E[0] - d[0] * E[2], d[0] * E[1] - d[1] * E[0]].map(x => x / L), R = [E, F, E.map(x => -x), F.map(x => -x)]; for (let i = 0; i < 4; i++) { const [m, n] = [R[i], R[(i + 1) % 4]]; ctyr(q.map((x, j) => x + m[j]), w.map((x, j) => x + m[j]), w.map((x, j) => x + n[j]), q.map((x, j) => x + n[j]), o); } };
  const kabina = (a0, a1, sirka, d, h, o) => { k(a0, a1, -sirka / 2, sirka / 2, d, h, o); if (!detail) return; const b = sirka / 2 + .012, v0 = d + .52 * (h - d), v1 = h - .14; ctyr(P(a1 + .012, b - .14, v0), P(a1 + .012, .14 - b, v0), P(a1 + .012, .14 - b, v1), P(a1 + .012, b - .14, v1), SKLO); for (const q of [-1, 1]) { const w = [P(a0 + .25, q * b, v0), P(a1 - .12, q * b, v0), P(a1 - .12, q * b, v1), P(a0 + .25, q * b, v1)]; ctyr(...(q > 0 ? w : w.reverse()), SKLO); } };
  const majak = (a, h) => { if (detail) k(a - .09, a + .09, -.09, .09, h, h + .16, 0xff9a1f, 0xff9a1f); };
  // Nůžkový zvedák pod plošinou.
  const nuzky = (a0, a1, d, h) => { for (const q of [-.8, .8]) { tyc(P(a0, q, d), P(a1, q, h), .06, SEDA); tyc(P(a1, q, d), P(a0, q, h), .06, SEDA); } };
  const zabradli = (a0, a1, b, h0, h1, o = ZLUTA) => { if (!detail) return; for (const e of [.55, 1.05]) tyc(P(a0, b, h0 + e), P(a1, b, h1 + e), .025, o); const n = Math.max(1, Math.round((a1 - a0) / 1.6)); for (let i = 0; i <= n; i++) { const f = i / n, a = a0 + (a1 - a0) * f, h = h0 + (h1 - h0) * f; tyc(P(a, b, h), P(a, b, h + 1.05), .025, o); } };
  const kresby = {
    tahac() { k(-1.5, 1.5, -.72, .72, .3, .78, lak, 0x3a3d40); k(.35, 1.45, -.66, .66, .78, 1.08, lak); k(-.55, -.35, -.55, .55, .78, 1.35, CERNA); if (detail) for (const a of [-1.2, .3]) for (const b of [-.62, .62]) tyc(P(a, b, .78), P(a, b, 1.92), .03, TMAVA); k(-1.35, .5, -.72, .72, 1.9, 1.98, lak); kola([-.95, .95], .74, .33); majak(-1.1, 1.98); },
    vozik() {
      k(-1.5, 1.5, -.78, .78, .42, .52, SEDA); if (detail) tyc(P(1.5, 0, .4), P(2, 0, .36), .035, TMAVA);
      for (const a of [-1.46, 1.46]) for (const b of [-.74, .74]) tyc(P(a, b, .5), P(a, b, 1.98), .03, HLINIK);
      k(-1.52, 1.52, -.8, .8, 1.96, 2.02, HLINIK); k(-1.5, -1.46, -.76, .76, .5, 1.96, HLINIK); k(1.46, 1.5, -.76, .76, .5, 1.96, HLINIK);
      if (v.plny) for (let i = 0; i < 5; i++) for (let j = 0; j < (detail ? 3 : 1); j++) { const f = nahoda(v.los, i * 3 + j), a = -1.4 + i * .57; k(a, a + .5, -.66 + .08 * f, .66 - .08 * f, .53 + (detail ? j * .4 : 0), detail ? .9 + j * .4 : 1.6, KUFRY[Math.floor(f * 6.99)]); }
      kola([-1, 1], .68, .2, .14);
    },
    kontejner() {
      k(-1.65, 1.65, -1.2, 1.2, .38, .5, SEDA); if (detail) tyc(P(1.65, 0, .4), P(2.1, 0, .36), .04, TMAVA); kola([-1.1, 1.1], 1, .2, .14);
      if (!v.plny) return;
      // Kontejner do břicha letadla má jednu spodní hranu zkosenou podle trupu.
      const o = [0xc7ccd0, 0xb6bcc1, 0xd6d9dc][v.c % 3], L = .78, pr = [[-1, .54], [.78, .54], [1.2, 1.02], [1.2, 2.14], [-1, 2.14]];
      pr.forEach(([b, h], i) => { const [e, f] = pr[(i + 1) % 5]; ctyr(P(L, b, h), P(-L, b, h), P(-L, e, f), P(L, e, f), i === 3 ? 0xd9dcde : o); });
      for (const q of [-1, 1]) { const w = pr.map(([b, h]) => P(q * L, b, h)), t = q > 0 ? w : w.reverse(); ctyr(t[0], t[2], t[1], t[1], o); ctyr(t[0], t[3], t[2], t[2], o); ctyr(t[0], t[4], t[3], t[3], o); }
      if (detail) for (const q of [-1, 1]) { const w = [P(q * (L + .01), -.8, .75), P(q * (L + .01), .7, .75), P(q * (L + .01), .7, 1.9), P(q * (L + .01), -.8, 1.9)]; ctyr(...(q < 0 ? w : w.reverse()), 0x8f979d); }
    },
    pas() {
      k(-2.9, 2.5, -.95, .95, .35, .72, lak); kabina(1.1, 2.4, .8, .72, 1.75, lak); kola([-2, 1.7], .97, .34);
      const h1 = v.prah + .05, h0 = .75; kvadr(-3.8, 3.8, -.42, .42, [h0, h1 - .22], [h0 + .22, h1], TMAVA, CERNA);
      for (const q of [-.5, .5]) kvadr(-3.8, 3.8, q - .05, q + .05, [h0 + .02, h1 - .2], [h0 + .34, h1 + .12], ZLUTA);
      tyc(P(1.2, -.3, .6), P(2.1, -.3, h0 + (h1 - h0) * .77), .06, SEDA); tyc(P(1.2, .3, .6), P(2.1, .3, h0 + (h1 - h0) * .77), .06, SEDA); if (v.los < .7) for (let i = 0; i < 4; i++) { const a = -3 + i * 1.7, h = h0 + .22 + (h1 - h0 - .22) * (a + 3.8) / 7.6; k(a, a + .62, -.27, .24, h, h + .42, KUFRY[i + 2]); }
    },
    nakladac() {
      k(-4.2, 4.2, -1.3, 1.3, .35, .75, lak); kola([-3.1, -2.2, 3], 1.34, .4); k(.4, 4.25, -1.6, 1.6, v.prah - .22, v.prah, SEDA, 0x6d7478); nuzky(1, 3.8, .75, v.prah - .22);
      const h = v.los < .5 ? .95 : v.prah - .1; k(-4.3, .3, -1.6, 1.6, h - .2, h, SEDA, 0x6d7478); if (h > 1) nuzky(-3.8, -.2, .75, h - .2); k(3.1, 3.6, .9, 1.45, v.prah, v.prah + 1.15, TMAVA); for (const b of [-1.55, 1.55]) zabradli(.5, b < 0 ? 4.2 : 2.7, b, v.prah, v.prah);
    },
    catering() {
      k(-4, 1.6, -.95, .95, .5, .8, TMAVA); kabina(1.7, 3.7, 2.2, .55, 2.35, BILA); kola([-2.6, 2.7], 1.02, .46);
      const d = Math.max(1, v.prah - .12); k(-4.05, 1.5, -1.22, 1.22, d, d + 2.25, BILA, 0xd3d6d7); k(1.5, 4.05, -1.1, 1.1, d - .1, d + .02, SEDA); if (d > 1.4) nuzky(-3.4, .9, .8, d);
      for (const q of [-1, 1]) { const w = [P(-4, q * 1.232, d + .25), P(1.45, q * 1.232, d + .25), P(1.45, q * 1.232, d + .75), P(-4, q * 1.232, d + .75)]; ctyr(...(q > 0 ? w : w.reverse()), lak === BILA ? 0x2c5f9e : lak); zabradli(1.55, 4, q * 1.08, d, d); }
    },
    cisterna() {
      k(-4.6, 2, -.8, .8, .55, .85, TMAVA); kabina(2.5, 4.6, 2.3, .55, 2.45, BILA); kola([-3.7, -2.5, 3.4], 1.02, .48); majak(3.4, 2.45);
      const n = detail ? 14 : 8, K = (i, a, r = 1) => P(a, Math.cos(i * 2 * Math.PI / n) * 1.18 * r, 1.75 + Math.sin(i * 2 * Math.PI / n) * .92 * r);
      for (let i = 0; i < n; i++) { ctyr(K(i + 1, -4.5), K(i + 1, 2.3), K(i, 2.3), K(i, -4.5), BILA); for (const [a, e, q] of [[2.3, 2.42, 1], [-4.5, -4.62, -1]]) { const w = [K(i, a), K(i + 1, a), P(e, 0, 1.75), P(e, 0, 1.75)]; ctyr(...(q > 0 ? [w[1], w[0], w[2], w[3]] : w), 0xd3d6d7); } }
      for (const q of [-1, 1]) { const w = [P(-4.4, q * 1.2, 1.6), P(2.2, q * 1.2, 1.6), P(2.2, q * 1.2, 1.85), P(-4.4, q * 1.2, 1.85)]; ctyr(...(q > 0 ? w : w.reverse()), lak === BILA ? 0xb43a2c : lak); }
      if (detail && v.hadice) { const [[x, z], h] = v.hadice, od = P(-4.4, 0, 1), dole = [x, teren(x, z) + .08, z]; tyc(od, dole, .045, CERNA); tyc(dole, [x, y0 + h, z], .045, CERNA); }
    },
    zdroj() { k(-1.2, 1.2, -.68, .68, .38, 1.42, lak === BILA ? ZLUTA : lak, 0x3a3d40); if (detail) { for (const q of [-1, 1]) { const w = [P(-.8, q * .69, .65), P(.3, q * .69, .65), P(.3, q * .69, 1.2), P(-.8, q * .69, 1.2)]; ctyr(...(q > 0 ? w : w.reverse()), TMAVA); } const [[x, z], h] = v.kabel, m = [(v.x + x) / 2, teren(v.x, v.z) + .05, (v.z + z) / 2]; tyc(P(-1.2, 0, .8), m, .035, CERNA); tyc(m, [x, y0 + h, z], .035, CERNA); } kola([-.75, .75], .7, .26, .16); },
    schody() {
      // Podvozek dodávky a na něm schodiště s plošinou u dveří.
      const h = v.prah, a0 = -3.7, a1 = 2.5, n = Math.max(8, Math.round(h / .2)); k(-3.2, 2.9, -.9, .9, .4, .75, lak); kabina(1.5, 3.1, 1.9, .5, Math.min(2.1, h - .35), lak); kola([-2, 2.2], .92, .36);
      if (detail) for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, y = h * (i + 1) / n; k(a, a + (a1 - a0) / n + .04, -.78, .78, y - .05, y, 0x5b6165); } else kvadr(a0, a1, -.78, .78, [0, h - .2], [.12, h], 0x5b6165);
      k(a1, 3.75, -1, 1, h - .12, h, SEDA); for (const b of [-.84, .84]) { kvadr(a0, a1, b - .04, b + .04, [0, h - .28], [.25, h + .05], BILA); zabradli(a0, a1, b, .1, h, BILA); zabradli(a1, 3.7, b, h, h, BILA); }
      tyc(P(2.7, -.7, .7), P(2.7, -.7, h), .07, SEDA); tyc(P(2.7, .7, .7), P(2.7, .7, h), .07, SEDA);
    },
    vytlacovac() { k(-2.5, 2.5, -1.25, 1.25, .35, 1.15, lak === BILA ? ZLUTA : lak); kabina(-.6, 1.1, 1.6, 1.15, 1.95, lak === BILA ? ZLUTA : lak); kola([-1.6, 1.6], 1.27, .5, .36); majak(-.2, 1.95); if (v.oj) tyc(P(2.5, 0, .55), P(2.5 + v.oj, 0, .42), .06, 0xb43a2c); },
    autobus() { k(-6.5, 6.5, -1.4, 1.4, .32, 3, lak); for (const q of [-1, 1]) { const w = [P(-6.2, q * 1.412, 1.1), P(6.1, q * 1.412, 1.1), P(6.1, q * 1.412, 2.55), P(-6.2, q * 1.412, 2.55)]; ctyr(...(q > 0 ? w : w.reverse()), SKLO); if (detail) for (const a of [-4.2, -.4, 3.4]) { const u = [P(a, q * 1.42, .4), P(a + 1.5, q * 1.42, .4), P(a + 1.5, q * 1.42, 2.6), P(a, q * 1.42, 2.6)]; ctyr(...(q > 0 ? u : u.reverse()), 0x3e525c); } } ctyr(P(6.512, 1.25, 1), P(6.512, -1.25, 1), P(6.512, -1.25, 2.6), P(6.512, 1.25, 2.6), SKLO); kola([-4.9, 4.9], 1.41, .45); },
    kuzel() { if (!detail) return; k(-.2, .2, -.2, .2, .01, .05, CERNA); const n = 6, K = (i, r, h) => P(Math.cos(i * 2 * Math.PI / n) * r, Math.sin(i * 2 * Math.PI / n) * r, h); for (const [r, q, d, h, o] of [[.15, .11, .05, .28, 0xf0641a], [.11, .075, .28, .48, 0xf4f4f0], [.075, .02, .48, .74, 0xf0641a]]) for (let i = 0; i < n; i++) ctyr(K(i, r, d), K(i + 1, r, d), K(i + 1, q, h), K(i, q, h), o); },
    klin() { if (detail) kvadr(-.16, .16, -.42, .42, [.01, .01], [.2, .2], ZLUTA); },
  };
  kresby[v.druh]?.();
}
