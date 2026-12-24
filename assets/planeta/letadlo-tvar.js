// Tvar letadla z řezů trupu a profilů křídel. Rozměry odpovídají běžným typům: úzkotrupé
// A320, širokotrupé A330, čtyřmotorové 747, regionální tryskáč, dopravní letadlo s vrtulemi
// ATR 72, malý i velký soukromý tryskáč a čtyřmístné letadlo s jednou vrtulí. Čumák míří k −Z,
// počátek je na zemi uprostřed délky.
import { omez } from './prostor.js?v=f868bafc';

// `rezy` jsou místa (m od přídě), kde se válec trupu smí natáhnout nebo zkrátit podle délky
// změřené na snímku. `stred` je vzdálenost osy křídla od přídě, podle ní se letadlo pokládá.
export const TYPY = {
  uzky: { L: 37.6, R: 1.98, osa: 3.95, rozpeti: 35.8, vyska: 11.8, sip: .52, tetiva: 6.3, zlom: .36, spicka: 1.5, nos: .305,
    motor: { x: .325, r: 1.17, l: 4.5 }, winglet: 2.3, ocasni: 6.2, predni: .135, hlavni: [3.8, .475, .585, 1], okna: [6.4, 28.6, .43, .533], dvere: [5.1, 29.7, 16.6, 17.5], prah: 3.42, rezy: [9.5, 21, -2.4, -2.1], stred: 16 },
  siroky: { L: 63.7, R: 2.82, osa: 5.5, rozpeti: 60.3, vyska: 16.8, sip: .6, tetiva: 10.9, zlom: .33, spicka: 2.3, nos: .312,
    motor: { x: .31, r: 1.62, l: 6.6 }, winglet: 1.9, ocasni: 9.7, predni: .105, hlavni: [5.3, .502, .69, 2], okna: [7.6, 53.2, .46, .53], dvere: [6.2, 54.4, 16.4, 39.8], prah: 4.62, rezy: [18, 36, -7, -6], stred: 28.2 },
  velky: { L: 70.7, R: 3.24, osa: 5.95, rozpeti: 64.4, vyska: 19.4, sip: .74, tetiva: 14.2, zlom: .37, spicka: 3.2, nos: .285,
    motor: { x: .36, r: 1.45, l: 5.6, dalsi: .65 }, winglet: 1.8, ocasni: 11, predni: .105, hlavni: [4.4, .485, .66, 3], okna: [8.2, 60.4, .4, .51], dvere: [6.7, 61.3, 17.2, 43.5], prah: 5.0, hrb: .34, kokpit: [7.7, .75, 1.03], stred: 31.7 },
  region: { L: 32.5, R: 1.36, osa: 2.75, rozpeti: 24.9, vyska: 7.6, sip: .5, tetiva: 4.9, zlom: .33, spicka: 1.25, nos: .4,
    motor: { vzadu: .7, r: .82, l: 4.1 }, winglet: 1.15, ocasni: 4.3, tvarT: true, predni: .11, hlavni: [2.05, .565, .45, 1], okna: [6.1, 22.4, .36, .79], dvere: [4.3, 0, 0, 0], prah: 1.95, rezy: [10, 20.5, -4, -2], stred: 16.7 },
  tryskac: { L: 20.3, R: 1.18, osa: 2.02, rozpeti: 19.6, vyska: 6.3, sip: .5, tetiva: 3.7, zlom: .3, spicka: 1.05, nos: .42,
    motor: { vzadu: .69, r: .62, l: 3.0 }, winglet: 1.05, ocasni: 3.4, tvarT: true, predni: .12, hlavni: [1.6, .575, .36, 1], okna: [5.6, 11.8, .27, 1.02], dvere: [4.3, 0, 0, 0], prah: 1.25, stred: 10 },
  soukromy: { L: 29.4, R: 1.24, osa: 2.35, rozpeti: 28.4, vyska: 7.9, sip: .53, tetiva: 5.3, zlom: .3, spicka: 1.25, nos: .425,
    motor: { vzadu: .715, r: .78, l: 4.1 }, winglet: 1.5, ocasni: 5.1, tvarT: true, predni: .115, hlavni: [2.1, .59, .42, 1], okna: [7.3, 18.6, .3, 1.55], dvere: [4.7, 0, 0, 0], prah: 1.5, stred: 15.4 },
  turbo: { L: 27.2, R: 1.43, osa: 2.42, rozpeti: 27.05, vyska: 7.65, sip: .02, tetiva: 2.6, zlom: .36, spicka: 1.5, nos: .41, hornokridly: true,
    motor: { vrtule: 1.96, x: .3, r: .6, l: 5.9 }, ocasni: 3.65, tvarT: true, predni: .085, hlavni: [2.02, .535, .43, 1], okna: [5.4, 21.2, .36, .762], dvere: [4.1, 22.4, 0, 0], prah: 1.38, rezy: [7.6, 17, -1.5, 0], stred: 12.5 },
  vrtule: { L: 8.3, R: .62, osa: 1.42, rozpeti: 11, vyska: 2.7, male: true, stred: 3.25 },
};
export const jeSoukrome = typ => typ === 'tryskac' || typ === 'soukromy';
// Díly pro materiál. Barva vrcholu u nich nese místo na dílu.
export const DIL = { barva: 0, trup: 1, kylovka: 2, gondola: 3, vetrak: 4, kridlo: 5, winglet: 6, kolo: 7, svetlo: 9, kabina: 10, vrtule: 11 };

const NOS = [[0, .012, -.3], [.012, .12, -.295], [.04, .235, -.285], [.09, .375, -.265], [.17, .53, -.23], [.28, .685, -.18], [.42, .82, -.12], [.58, .915, -.06], [.77, .975, -.018], [1, 1, 0]];
const OCAS = [[.12, .985, .012], [.25, .93, .06], [.4, .815, .155], [.55, .665, .285], [.7, .49, .44], [.83, .325, .58], [.93, .2, .68], [1, .09, .735]];
const PROFIL = [[1, 0], [.72, 1], [.45, 1], [.22, 1], [.08, 1], [.015, 1], [0, 0], [.015, -1], [.1, -1], [.32, -1], [.68, -1]];
const tloustka = t => 5 * (.2969 * Math.sqrt(t) - .126 * t - .3516 * t * t + .2843 * t ** 3 - .1036 * t ** 4);

function stavba() {
  const p = [], n = [], c = [], d = [], index = [];
  // Síť z řad bodů. Normály vrcholů jsou průměrem ploch kolem, ven je otočí střed řady.
  function plat(rady, dil, barva, dokola = true) {
    const m = rady[0].length, k0 = p.length / 3, normaly = new Float64Array(rady.length * m * 3), kolik = dokola ? m : m - 1;
    const bod = (i, j) => rady[i][j % m], ctverce = [];
    for (let i = 0; i + 1 < rady.length; i++) for (let j = 0; j < kolik; j++) ctverce.push([i, j]);
    const plocha = (a, b, e) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [e[0] - a[0], e[1] - a[1], e[2] - a[2]]; return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; };
    let ven = 0;
    const troj = [];
    for (const [i, j] of ctverce) {
      const q = [[i, j], [i + 1, j], [i + 1, (j + 1) % m], [i, (j + 1) % m]], b = q.map(([a, e]) => bod(a, e));
      for (const t of [[0, 1, 2], [0, 2, 3]]) {
        const f = plocha(...t.map(k => b[k]));
        if (Math.hypot(...f) < 1e-9) continue;
        troj.push(t.map(k => q[k][0] * m + q[k][1]));
        for (const k of t) for (let s = 0; s < 3; s++) normaly[(q[k][0] * m + q[k][1]) * 3 + s] += f[s];
        const stred = rady[i].reduce((s, v) => [s[0] + v[0] / m, s[1] + v[1] / m, s[2] + v[2] / m], [0, 0, 0]);
        ven += (b[0][0] - stred[0]) * f[0] + (b[0][1] - stred[1]) * f[1] + (b[0][2] - stred[2]) * f[2];
      }
    }
    const smer = ven < 0 ? -1 : 1;
    rady.forEach((r, i) => r.forEach((v, j) => {
      const k = (i * m + j) * 3, l = Math.hypot(normaly[k], normaly[k + 1], normaly[k + 2]) || 1;
      p.push(v[0], v[1], v[2]);
      n.push(smer * normaly[k] / l, smer * normaly[k + 1] / l, smer * normaly[k + 2] / l);
      c.push(...(typeof barva === 'function' ? barva(i / (rady.length - 1), j / (dokola ? m : m - 1), i, j) : barva));
      d.push(dil);
    }));
    for (const t of troj) index.push(...(smer > 0 ? t : [t[0], t[2], t[1]]).map(k => k + k0));
  }
  // Válec nebo kužel mezi dvěma body.
  function tyc(a, b, r, s, barva, dil = 0, m = 8, dna = false) {
    const u = b.map((v, i) => v - a[i]), L = Math.hypot(...u), o = u.map(v => v / L), q = Math.abs(o[1]) < .9 ? [0, 1, 0] : [1, 0, 0];
    const v = [o[1] * q[2] - o[2] * q[1], o[2] * q[0] - o[0] * q[2], o[0] * q[1] - o[1] * q[0]], lv = Math.hypot(...v);
    const e = v.map(w => w / lv), f = [o[1] * e[2] - o[2] * e[1], o[2] * e[0] - o[0] * e[2], o[0] * e[1] - o[1] * e[0]];
    const kruh = (stred, r) => Array.from({ length: m }, (_, i) => { const w = 2 * Math.PI * i / m; return stred.map((v, k) => v + r * (Math.cos(w) * e[k] + Math.sin(w) * f[k])); });
    plat([kruh(a, r), kruh(b, s)], dil, barva);
    if (dna) for (const [stred, polomer, k] of [[a, r, -1], [b, s, 1]]) kotouc(stred, o.map(v => v * k), e, f, polomer, m, barva, dil);
  }
  function kotouc(stred, smer, e, f, r, m, barva, dil) {
    const k0 = p.length / 3, body = [stred, ...Array.from({ length: m }, (_, i) => { const w = 2 * Math.PI * i / m; return stred.map((v, k) => v + r * (Math.cos(w) * e[k] + Math.sin(w) * f[k])); })];
    body.forEach((v, i) => { p.push(...v); n.push(...smer); c.push(...(typeof barva === 'function' ? barva(i ? 1 : 0, i / m) : barva)); d.push(dil); });
    const u = [body[1], body[2]].map(b => b.map((v, k) => v - stred[k])), kolmo = (u[0][1] * u[1][2] - u[0][2] * u[1][1]) * smer[0] + (u[0][2] * u[1][0] - u[0][0] * u[1][2]) * smer[1] + (u[0][0] * u[1][1] - u[0][1] * u[1][0]) * smer[2];
    for (let i = 0; i < m; i++) { const a = k0 + 1 + i, b = k0 + 1 + (i + 1) % m; index.push(k0, ...(kolmo > 0 ? [a, b] : [b, a])); }
  }
  return { plat, tyc, kotouc, hotovo: () => ({ position: new Float32Array(p), normal: new Float32Array(n), color: new Float32Array(c), dil: new Float32Array(d), index: new Uint32Array(index) }) };
}

const KOV = [.52, .54, .56], TMAVA = [.03, .032, .035], SEDA = [.62, .64, .66];

// Podrobnost tvaru je 2 zblízka, 1 ze stovek metrů a 0 z dálky, kde má celé letadlo pár desítek bodů.
const podle = (seznam, uroven, stredni, hrube) => uroven > 1 ? seznam : seznam.filter((_, i) => (uroven ? stredni : hrube).includes(i));

// Křídlo nebo ocasní plocha ze stanic [náběžný bod, tětiva, poměrná tloušťka, kolmice].
const profilu = uroven => podle(PROFIL, uroven, [0, 2, 4, 6, 8, 10], [0, 3, 6, 9]);
function plochaKridla(s, stanice, dil, uroven) {
  const profil = profilu(uroven);
  s.plat(stanice.map(([[x, y, z], tetiva, pomer, [kx, ky] = [0, 1]]) => profil.map(([t, strana]) => {
    const h = strana * tloustka(t) * pomer * tetiva * (strana < 0 ? .82 : 1.12);
    return [x + kx * h, y + ky * h, z + t * tetiva];
  })), dil, (podel, _, i, j) => [profil[j][0], podel, profil[j][1] > 0 ? 1 : 0]);
}

function motor(s, x, y, z, r, l, uroven) {
  const detail = uroven > 1, m = [6, 8, 20][uroven], rez = (t, k) => Array.from({ length: m }, (_, i) => { const w = 2 * Math.PI * i / m; return [x + r * k * Math.sin(w), y + r * k * Math.cos(w) * (Math.cos(w) < 0 && t < .6 ? .96 : 1), z + t * l]; });
  const plast = detail ? [[.02, .84], [.004, .885], [0, .93], [.012, .975], [.06, 1.02], [.18, 1.06], [.38, 1.06], [.6, .99], [.82, .87], [1, .75]] : uroven ? [[0, .92], [.12, 1.05], [.6, 1], [1, .75]] : [[0, 1], [1, .85]];
  s.plat(plast.map(([t, k]) => rez(t, k)), DIL.gondola, (_, u, i) => [plast[i][0], u, 0]);
  // Vnitřek vstupu, větrák s kuželem a výstup s jádrem.
  if (detail) s.plat([[.02, .84], [.1, .8], [.17, .8]].map(([t, k]) => rez(t, k).reverse()), 0, [.2, .21, .22]);
  s.kotouc([x, y, z + .17 * l], [0, 0, -1], [1, 0, 0], [0, 1, 0], r * .81, m, (k, u) => [k, u, 0], DIL.vetrak);
  if (detail) s.plat([[.17, .27], [.13, .2], [.085, .02]].map(([t, k]) => rez(t, k)), DIL.vetrak, (_, u, i) => [[.33, .22, .02][i], u, 1]);
  s.plat([[1, .75], [.985, .56], [1.1, .47], [1.24, .33], [1.36, .06]].filter((_, i) => detail || (uroven ? [0, 2, 4] : [0, 4]).includes(i)).map(([t, k]) => rez(t, k)), 0, [.33, .32, .31]);
  return m;
}

// Motor s vrtulí: gondola zasahuje přes křídlo dozadu, vrtule má šest listů.
function turbovrtule(s, x, y, z, { r, l, vrtule }, uroven, k) {
  const detail = uroven > 1, m = [6, 8, 14][uroven], rez = (t, w, h, dy) => Array.from({ length: m }, (_, i) => { const u = 2 * Math.PI * i / m; return [x + r * w * Math.sin(u), y + dy + r * h * Math.cos(u), z + t * l]; });
  s.plat([[0, .42, .42, 0], [.05, .72, .8, -.02], [.16, .92, 1.08, -.06], [.42, 1, 1.12, -.08], [.66, .9, .86, .04], [.86, .5, .5, .16], [1, .1, .12, .24]].filter((_, i) => detail || i % (uroven ? 2 : 3) === 0).map(q => rez(...q)), DIL.gondola, (_, u, i) => [.1 + .8 * i / 6, u, 0]);
  if (!uroven) return;
  s.plat(podle([[0, .4], [-.03, .34], [-.065, .2], [-.09, .02]], uroven, [0, 3]).map(([t, w]) => rez(t, w, w, 0)), 0, [.6, .61, .62]);
  for (let i = 0; i < 6; i++) {
    const u = (i + .3) * Math.PI / 3, c = Math.cos(u), q = Math.sin(u);
    s.plat([[.1, .09, .1], [.35, .15, .1], [.7, .17, .055], [.93, .13, .03], [1, .07, .02]].filter((_, j) => detail || j % 2 === 0).map(([f, sirka, hloubka]) => {
      const v = f * vrtule; return [[-sirka, -hloubka], [sirka, hloubka], [0, .02]].map(([a, d]) => [x + k * (v * q + a * c), y + v * c - a * q, z - .19 + d]);
    }), 0, f => f > .9 ? [.75, .75, .74] : [.035, .036, .04]);
  }
}

// Kolo leží na ose x. Barva nese podíl poloměru, v materiálu z ní vznikne pneumatika a ráfek.
function kolo(s, x, y, z, r, w, uroven) {
  const m = [5, 8, 16][uroven], kruh = (dx, k) => Array.from({ length: m }, (_, i) => { const u = 2 * Math.PI * i / m; return [x + dx, y + r * k * Math.cos(u), z + r * k * Math.sin(u)]; });
  s.plat((uroven > 1 ? [[-.5, .62], [-.5, .86], [-.32, 1], [.32, 1], [.5, .86], [.5, .62]] : [[-.42, 1], [.42, 1]]).map(([a, k]) => kruh(a * w, k)), DIL.kolo, [1, 0, 0]);
  if (uroven) for (const k of [-1, 1]) s.kotouc([x + k * w * (uroven > 1 ? .4 : .42), y, z], [k, 0, 0], [0, 1, 0], [0, 0, 1], r * (uroven > 1 ? .64 : 1), m, a => [a * (uroven > 1 ? .6 : 1), 0, 0], DIL.kolo);
}

export function tvarLetadla(typ, uroven = 2) {
  const t = TYPY[typ], s = stavba(), detail = uroven > 1;
  if (t.male) { male(s, t, uroven); return s.hotovo(); }
  const { L, R, osa } = t, b = t.rozpeti / 2, z0 = -L / 2, m = [8, 12, 24][uroven];
  const Ln = 2.85 * R, Lt = Math.min(6.9 * R, .42 * L);
  const prstenec = (z, r, yc) => Array.from({ length: m }, (_, i) => {
    const w = 2 * Math.PI * i / m, c = -Math.cos(w);
    // Boeing 747 má nad přídí druhou palubu.
    const hrb = t.hrb && c > 0 ? 1 + t.hrb * c * c * omez((z - .035 * L) / (.07 * L), 0, 1) * omez((.36 * L - z) / (.13 * L), 0, 1) : 1;
    return [R * r * Math.sin(w), osa + R * (yc + r * c * hrb), z0 + z];
  });
  // Poslední číslo řezu říká, od které podrobnosti se kreslí. Z dálky stačí obrys: špička, válec a zvednutý ocas, u 747 i hrb.
  const rezy = [...NOS.map(([f, r, y], i) => [f * Ln, r, y, [0, 2, 1, 2, 0, 2, 0, 2, 2, 0][i]]), ...(t.hrb ? [[.12, 2], [.16, 2], [.23, 0], [.29, 2], [.36, 0]] : [[.3, 2], [.5, 2]]).map(([f, od]) => [f * L, 1, 0, od]).filter(([z]) => z > Ln * 1.02 && z < L - Lt),
    [L - Lt, 1, 0, 0], ...OCAS.map(([g, r, y], i) => [L - Lt + g * Lt, r, y, [2, 1, 2, 0, 2, 1, 2, 0][i]])];
  const trup = rezy.filter(q => q[3] <= uroven);
  s.plat(trup.map(q => prstenec(...q)), DIL.trup, [1, 1, 1]);
  if (detail) s.kotouc([0, osa + R * .735, z0 + L], [0, 0, 1], [1, 0, 0], [0, 1, 0], R * .09, 8, TMAVA, 0);
  // Křídlo se zlomem odtokové hrany a zvednutou špičkou.
  const zr = t.nos * L, xk = t.zlom * b, spicka = t.winglet || 0, nabezna = x => zr + t.sip * (x - R), yKridla = x => t.hornokridly ? osa + .94 * R + .024 * Math.max(0, x - xk) : osa - .62 * R + .088 * (x - R) + .0016 * Math.max(0, x - R) ** 2 / Math.max(6, b / 5);
  const tetivaU = x => x < xk ? t.tetiva + (x < R ? t.sip * (R - x) : 0) - t.sip * Math.max(0, x - R) + .02 * x : t.tetiva - t.sip * (xk - R) + .02 * xk + (t.spicka - (t.tetiva - t.sip * (xk - R) + .02 * xk)) * (x - xk) / (b - spicka * .42 - xk);
  const konec = b - spicka * .42;
  for (const k of [-1, 1]) {
    const st = podle([t.hornokridly ? 0 : .55 * R, R, .55 * (R + xk), xk, xk + .35 * (konec - xk), xk + .7 * (konec - xk), konec], uroven, [0, 1, 3, 6], [0, 3, 6]);
    plochaKridla(s, st.map(x => [[k * x, yKridla(x), z0 + nabezna(x)], tetivaU(x), .135 - .035 * x / b]), DIL.kridlo, uroven);
    const y = yKridla(konec), z = z0 + nabezna(konec), w = spicka;
    if (w) plochaKridla(s, podle([[0, 0, 0, 1, 1], [.12, .05, .1, .93, .8], [.26, .3, .3, .78, .35], [.36, .68, .56, .58, .16], [.42, 1, .8, .36, .1]], uroven, [0, 2, 4], [0, 4]).map(([dx, dy, dz, c, ky]) => [[k * (konec + dx * w), y + dy * w, z + dz * w * .95], t.spicka * c, .1, [-k * Math.sqrt(1 - ky * ky), ky]]), DIL.winglet, uroven);
    // Výškovka, u některých typů až nahoře na směrovce.
    const ho = t.ocasni, ct = 1.05 * ho * .6, yo = t.tvarT ? t.vyska - .12 : osa + .55 * R, zo = t.tvarT ? L - .92 * ct - .1 : L - Lt * .33 - .28 * ct;
    plochaKridla(s, [[t.tvarT ? 0 : .3 * R, 1], [.55 * ho, .7], [ho, .38]].map(([x, c]) => [[k * x, yo + (t.tvarT ? -.03 : .1) * x, z0 + zo + .58 * x], ct * c, .1]).filter((_, i) => uroven || i !== 1), DIL.kridlo, uroven);
    const [xh, zh, rh, radu] = t.hlavni, yb = t.hornokridly ? osa - .55 * R : yKridla(Math.min(xh, b)) - .05, sh = 1.55 * rh * .5;
    for (let i = 0; i < radu; i++) for (const q of [-1, 1]) if (detail || q * k > 0) kolo(s, k * xh + q * sh * .55, rh, z0 + zh * L + (i - (radu - 1) / 2) * rh * 2.25, rh, rh * .66, uroven);
    if (uroven) s.tyc([k * xh, rh, z0 + zh * L], [k * xh * .96, yb + .1, z0 + zh * L - .1], rh * .24, rh * .28, KOV, 0, detail ? 8 : 4);
    if (detail) {
      s.tyc([k * xh, rh * 1.6, z0 + zh * L], [k * xh * .55, yb, z0 + zh * L], rh * .12, rh * .12, KOV, 0, 6);
      if (radu > 1) s.tyc([k * xh, rh, z0 + zh * L - radu * rh], [k * xh, rh, z0 + zh * L + radu * rh], rh * .2, rh * .2, KOV, 0, 6);
      if (!t.hornokridly) s.plat([[.2, 1.05], [.2, -.6]].map(([x, z]) => [[k * (xh + rh * 1.35), yb, z0 + zh * L + z * rh], [k * (xh + rh * 1.35), rh * 1.75, z0 + zh * L + z * rh], [k * (xh + rh * 1.42), rh * 1.75, z0 + zh * L + z * rh], [k * (xh + rh * 1.42), yb, z0 + zh * L + z * rh]]), 0, [.8, .81, .82]);
      // Červené světlo je vždycky na levém křídle, zelené na pravém.
      s.tyc([k * (konec + .02), y + .01, z + .03], [k * (konec + .02), y + .01, z + .25], .045, .06, k < 0 ? [1, .05, .03] : [.05, 1, .3], DIL.svetlo, 6, true);
    }
    const e = t.motor;
    if (e.vzadu) {
      const y = osa + .38 * R, x = k * (R * .97 + e.r * 1.22);
      motor(s, x, y, z0 + e.vzadu * L, e.r, e.l, uroven);
      if (uroven) s.plat([[0, .6], [1, 1]].map(([q]) => [[.2, .16], [.85, .16], [.85, -.16], [.2, -.16]].map(([f, h]) => [k * (.7 * R + q * (Math.abs(x) - .7 * R)), y + h * e.r, z0 + e.vzadu * L + f * e.l])), 0, SEDA);
    } else if (e.vrtule) turbovrtule(s, k * e.x * b, yKridla(e.x * b) - .34, z0 + nabezna(e.x * b) - 2.75, e, uroven, k);
    else for (const xe of [e.x, e.dalsi].filter(Boolean)) {
      const x = xe * b, spodek = yKridla(x) - .055 * tetivaU(x), y = Math.max(e.r * 1.06 + .42, spodek - e.r * 1.16), z = nabezna(x) - .66 * e.l;
      motor(s, k * x, y, z0 + z, e.r, e.l, uroven);
      if (uroven) s.plat([[y + e.r * .8, .22, .98], [spodek + .12, .5, 1.5]].map(([v, a, d]) => [[k * x - .17, v, z0 + z + a * e.l], [k * x + .17, v, z0 + z + a * e.l], [k * x + .17, v, z0 + z + d * e.l], [k * x - .17, v, z0 + z + d * e.l]]), 0, SEDA);
    }
  }
  // Přechod mezi křídlem a trupem, pod ním jsou šachty podvozku.
  const od = zr - .35 * R, po = zr + t.tetiva + 1.15 * R;
  if (uroven) s.plat(Array.from({ length: detail ? 9 : 5 }, (_, i) => {
    const f = i / (detail ? 8 : 4), k = Math.sqrt(Math.max(0, Math.sin(Math.PI * (.03 + .94 * f))));
    return Array.from({ length: detail ? 16 : 6 }, (_, j) => { const w = 2 * Math.PI * j / (detail ? 16 : 6); return t.hornokridly ? [Math.sin(w) * R * 1.34 * k, osa - .66 * R - Math.cos(w) * R * .36 * k, z0 + od + 1.2 + f * (po - od)] : [Math.sin(w) * R * 1.06 * k, osa - .64 * R - Math.cos(w) * R * .5 * k, z0 + od + f * (po - od)]; });
  }), 0, [.76, .78, .8]);
  // Směrovka s náběhem ze hřbetu trupu.
  const hf = t.vyska - osa - .86 * R, cf = t.tvarT ? 1.12 * hf : 1.05 * hf, zf = L - Lt * .1 - (t.tvarT ? 1.28 : 1.12) * cf, sipka = t.tvarT ? .62 : .95;
  const kyl = profilu(Math.max(1, uroven));
  s.plat(podle([[-.12, 1.42, -.42], [.06, 1.12, -.1], [.2, .93, .2], [.6, .66, .6], [.97, t.tvarT ? .62 : .37, .97], [1, t.tvarT ? .55 : .3, 1.03]], uroven, [0, 2, 3, 5], [0, 2, 5]).map(([y, c, f]) => {
    const tetiva = cf * c;
    return kyl.map(([q, strana]) => [strana * tloustka(q) * .1 * tetiva, osa + .86 * R + y * hf, z0 + zf + f * hf * sipka + q * tetiva]);
  }), DIL.kylovka, (podel, _, i, j) => [kyl[j][0], podel, 0]);
  // Příďový podvozek.
  const zp = z0 + t.predni * L, rp = t.hlavni[2] * .7;
  for (const q of detail ? [-1, 1] : [1]) kolo(s, q * rp * .62 * (detail ? 1 : 0), rp, zp, rp, rp * .55, uroven);
  if (uroven) s.tyc([0, rp, zp], [0, osa - .9 * R, zp + .25], rp * .2, rp * .24, KOV, 0, detail ? 8 : 4);
  // Dvířka příďového podvozku visí vedle nohy.
  if (detail) for (const q of [-1, 1]) s.plat([0, 1].map(f => [[0, 0], [.34, 0], [.34, .025], [0, .025]].map(([h, d]) => [q * (.3 * R + .16 * h * R + d), osa - .93 * R - h * R, zp + (.05 + f * .5) * R])), 0, [.8, .81, .82]);
  return s.hotovo();
}

// Malé hornokřídlé letadlo s vrtulí a pevným podvozkem.
function male(s, t, uroven) {
  const { L, osa } = t, b = t.rozpeti / 2, z0 = -L / 2, detail = uroven > 1, m = [6, 8, 16][uroven];
  // Trup je hranatější: řez je mezi kruhem a obdélníkem.
  const rez = (z, w, dole, nahore) => Array.from({ length: m }, (_, i) => {
    const u = 2 * Math.PI * (i + .5) / m, q = v => Math.sign(v) * Math.abs(v) ** .55;
    return [w * q(Math.sin(u)), (dole + nahore) / 2 - (nahore - dole) / 2 * q(Math.cos(u)), z0 + z];
  });
  s.plat(podle([[.18, .12, 1.1, 1.36], [.24, .34, .88, 1.52], [.5, .43, .78, 1.6], [1.55, .52, .72, 1.68], [1.95, .54, .7, 1.78], [2.55, .56, .7, 2.2], [3.9, .56, .74, 2.24], [4.9, .4, .92, 1.98], [6.6, .19, 1.18, 1.66], [7.9, .05, 1.36, 1.58]], uroven, [0, 2, 4, 5, 6, 7, 9], [1, 4, 5, 6, 9]).map(q => rez(...q)), DIL.kabina, [1, 1, 1]);
  for (const k of [-1, 1]) {
    plochaKridla(s, podle([[0, 1.62], [.45 * b, 1.62], [.97 * b, 1.16], [b, .8]], uroven, [0, 1, 3], [0, 2]).map(([x, c]) => [[k * x, 2.2 + .03 * x, z0 + 2.42 + (1.62 - c) * .3], c, .13]), DIL.kridlo, uroven);
    plochaKridla(s, [[0, .95], [1.72, .62]].map(([x, c]) => [[k * x, 1.48, z0 + 6.95 + (.95 - c) * .7], c, .09]), DIL.kridlo, uroven);
    if (uroven) s.tyc([k * .5, .86, z0 + 3.1], [k * .47 * b, 2.22, z0 + 3.0], .035, .035, [.8, .8, .8], 0, detail ? 5 : 3);
    if (uroven) s.tyc([k * .42, .82, z0 + 3.55], [k * 1.22, .3, z0 + 3.6], .06, .045, [.8, .8, .8], 0, detail ? 5 : 3);
    kolo(s, k * 1.27, .22, z0 + 3.6, .22, .16, uroven);
  }
  plochaKylovky(s, z0 + 6.35, 1.55, t.vyska, 1.55, .78, uroven);
  kolo(s, 0, .19, z0 + .95, .19, .13, uroven);
  if (!uroven) return;
  s.tyc([0, .2, z0 + .95], [0, .85, z0 + 1.05], .045, .05, KOV, 0, detail ? 5 : 3);
  // Vrtule stojí, u zaparkovaného letadla se netočí.
  s.tyc([0, 1.23, z0 + .2], [0, 1.23, z0 - .12], .14, .03, [.75, .76, .78], 0, detail ? 10 : 5);
  for (const k of [-1, 1]) s.plat(podle([[.08, .07, .05], [.5, .085, .03], [.94, .05, .012]], uroven, [0, 2]).map(([y, w, h]) => [[-w, 0, -h], [w, 0, 0], [0, 0, h]].map(([x, , z]) => [x + k * .12 * y, 1.23 + k * y, z0 + .06 + z])), 0, [.05, .05, .055]);
}
function plochaKylovky(s, z, y0, y1, c0, c1, uroven) {
  const kyl = profilu(Math.max(1, uroven));
  s.plat(podle([[-.05, 1.5, -.5], [.15, 1.05, 0], [.6, .8, .33], [1, .52, .72]], uroven, [0, 1, 3], [0, 3]).map(([y, c, f]) => kyl.map(([q, strana]) => [strana * tloustka(q) * .09 * c0 * c, y0 + y * (y1 - y0), z + f * .95 + q * c0 * c * (c1 / .78)])), DIL.kylovka, (podel, _, i, j) => [kyl[j][0], podel, 0]);
}

// Kudy se nastupuje: levé přední dveře v souřadnicích letadla.
export const dvereLetadla = typ => { const t = TYPY[typ]; return { x: -t.R * .97, y: t.prah, z: -t.L / 2 + t.dvere[0] }; };

export const smerLetadla = a => [Math.cos(a.smer), Math.sin(a.smer)];
// Místo na letadle ve světě: z je vzdálenost od přídě, x doprava. Trup může být delší než předloha.
export function naLetadle({ typ, x, z, smer, meritko: m, pred = 0, zad = 0 }, vpravo, odPridi) {
  const t = TYPY[typ], [dx, dz] = [Math.cos(smer), Math.sin(smer)], [r0, r1] = t.rezy || [0, t.L];
  const vpred = (t.L / 2 - odPridi + (odPridi < r0 ? pred : 0) - (odPridi > r1 ? zad : 0)) * m;
  return [x + dx * vpred - dz * vpravo * m, z + dz * vpred + dx * vpravo * m];
}
// Opačně: místo ve světě jako [doprava od osy, od přídě] v metrech předlohy.
export function vLetadle({ typ, x, z, smer, meritko: m, pred = 0, zad = 0 }, bx, bz) {
  const t = TYPY[typ], [dx, dz] = [Math.cos(smer), Math.sin(smer)], ex = (bx - x) / m, ez = (bz - z) / m, [r0, r1] = t.rezy || [0, t.L], o = t.L / 2 - ex * dx - ez * dz;
  return [ez * dx - ex * dz, o + pred < r0 ? o + pred : o < r0 ? r0 : o - zad > r1 ? o - zad : Math.min(o, r1)];
}
// Zasahuje kruh o poloměru r do letadla nebo pod ně?
export function dotykaSe(a, x, z, r) {
  if (Math.abs(x - a.x) > 60 + r || Math.abs(z - a.z) > 60 + r) return false;
  const t = TYPY[a.typ], { telo: [R, , L, nos], kridlo: [nabeh, sip, tetiva, spicka], hrana: [pul], vyskovka: [vn, vp, vt], motor: [mx, mo, mr, ml], kola: [kx, kz, , kr] } = pudorys(t), [s, o] = vLetadle(a, x, z), q = Math.abs(s), k = r / a.meritko;
  if (o < -k || o > L + k) return false;
  if (q < R * Math.sqrt(omez(o / nos, .06, 1)) + k) return true;
  const f = omez((q - R) / (pul - R), 0, 1), zacatek = nabeh + sip * (Math.min(q, pul) - R);
  if (q < pul + k && o > zacatek - k && o < zacatek + tetiva + (spicka - tetiva) * f + k || q < vp + k && o > vn - k && o < vn + 1.5 * vt + k) return true;
  // U trupu je křídlo hlubší, za ním vyčnívá podvozek a před ním motory.
  if (q < t.zlom * t.rozpeti / 2 + k && o > zacatek - k && o < nabeh + t.tetiva + k || Math.hypot(q - kx, o - kz) < kr + k) return true;
  const dal = t.motor?.dalsi ? t.motor.dalsi * t.rozpeti / 2 - mx : 0;
  return mr > 0 && [0, dal].some(d => Math.abs(q - mx - d) < mr + k && o > mo + sip * d - k && o < mo + sip * d + ml + k);
}
// Obrysy částí pro stín na zemi a pro hledání na snímku. Vzdálenosti v metrech od přídě:
// telo [poloměr, výška osy, délka, délka přídě], kridlo [náběh u trupu, šíp, tětiva u trupu, na konci],
// hrana [půl rozpětí, výška, vzepětí, začátek], vyskovka [náběh, půl rozpětí, tětiva, výška],
// kyl [náběh, tětiva, spodek, vršek], motor [stranou, od přídě, poloměr, délka], kola [stranou, hlavní, příďové, velikost]
const pudorysy = new Map();
export function pudorys(t) {
  if (!pudorysy.has(t)) pudorysy.set(t, spoctiPudorys(t));
  return pudorysy.get(t);
}
function spoctiPudorys(t) {
  const R = t.male ? .55 : t.R, osa = t.osa, b = t.rozpeti / 2;
  if (t.male) return { telo: [R, osa, t.L, 1.6], kridlo: [2.42, .03, 1.62, 1.2], hrana: [b, 2.2, .03, 0], vyskovka: [6.95, 1.72, .95, 1.48], kyl: [6.35, 1.4, 1.55, t.vyska], motor: [0, 0, 0, 0], kola: [1.27, 3.6, .95, .3] };
  const nabeh = t.nos * t.L, e = t.motor, ocas = Math.min(6.9 * R, .42 * t.L), c = .63 * t.ocasni, vyska = t.vyska - osa - .86 * R, tetiva = (t.tvarT ? 1.12 : 1.05) * vyska;
  const stranou = e.vzadu ? R * .97 + e.r * 1.22 : e.x * b;
  return {
    telo: [R, osa, t.L, 2.85 * R],
    kridlo: [nabeh, t.sip, Math.max(t.tetiva - t.sip * (t.zlom * b - R), t.tetiva * .72), t.spicka],
    hrana: [b - (t.winglet || 0) * .42, t.hornokridly ? osa + .94 * R : osa - .62 * R, t.hornokridly ? .01 : .1, R],
    vyskovka: [t.tvarT ? t.L - .92 * c - .1 : t.L - ocas * .33 - .28 * c, t.ocasni, c, t.tvarT ? t.vyska - .12 : osa + .55 * R],
    kyl: [t.L - ocas * .1 - (t.tvarT ? 1.28 : 1.12) * tetiva, tetiva, osa + .86 * R, t.vyska],
    motor: [stranou, e.vzadu ? e.vzadu * t.L : nabeh + t.sip * (stranou - R) - .66 * e.l, e.r, e.l],
    kola: [t.hlavni[0], t.hlavni[1] * t.L, t.predni * t.L, t.hlavni[2] * 1.5],
  };
}
// Do čeho se na letadle narazí: kola, motory a trup. Pod vysokým trupem se dá projít.
export function kolizeLetadla(a, teren) {
  const t = TYPY[a.typ], m = a.meritko, ven = [], y0 = teren(a.x, a.z), R = t.male ? .55 : t.R, osa = t.osa;
  const pridej = (vpravo, odPridi, r, dole, nahore) => { const [x, z] = naLetadle(a, vpravo, odPridi); ven.push({ x, z, r: r * m, y: y0 + dole * m, h: (nahore - dole) * m }); };
  for (let o = 1.4 * R; o < t.L - (t.male ? 1 : 3 * R); o += 1.3 * R) pridej(0, o, R * .92, osa - R, osa + R);
  if (t.male) for (const q of [-1, 1]) pridej(q * 1.27, 3.6, .2, 0, .5);
  else {
    const [x, z, r] = t.hlavni, e = t.motor, b = t.rozpeti / 2;
    pridej(0, t.predni * t.L, r * .9, 0, osa - R);
    for (const q of [-1, 1]) {
      pridej(q * x, z * t.L, r * 1.3, 0, osa - R);
      if (!e.vzadu && !e.vrtule) for (const k of [e.x, e.dalsi].filter(Boolean)) for (const f of [.2, .6]) pridej(q * k * b, t.nos * t.L + t.sip * (k * b - R) - .66 * e.l + f * e.l, e.r, .4, .4 + 2.1 * e.r);
    }
  }
  return ven;
}
