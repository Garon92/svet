// Obrysy střech z leteckého snímku pro místa, kde je mapa nemá. Rozhoduje družicová
// mapa zástavby, barva a jas proti okolí, stín na odvrácené straně od slunce a rovné
// hrany. Výsledkem jsou obdélníky, tedy odhad, ne zaměřené půdorysy.
import { omez } from './prostor.js?v=5211a755';

// Hodnota mezi uzly sítě výřezu.
export function vSiti(s, n, step) {
  const c = (n - 1) / 2;
  return (x, z) => {
    const u = omez(x / step + c, 0, n - 1.001), v = omez(z / step + c, 0, n - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * n + i;
    return (s[k] * (1 - a) + s[k + 1] * a) * (1 - b) + (s[k + n] * (1 - a) + s[k + n + 1] * a) * b;
  };
}

// Průměr v okně (2r+1)² běžícími součty, u kraje jen z toho, co ve snímku je.
export function okno(a, n, r, cil = new Float32Array(n * n)) {
  const radek = new Float32Array(n * n);
  for (let j = 0; j < n; j++) {
    let s = 0, o = j * n;
    for (let i = 0; i < r; i++) s += a[o + i];
    for (let i = 0; i < n; i++) {
      if (i + r < n) s += a[o + i + r];
      if (i - r - 1 >= 0) s -= a[o + i - r - 1];
      radek[o + i] = s / (Math.min(n - 1, i + r) - Math.max(0, i - r) + 1);
    }
  }
  const soucet = new Float64Array(n);
  for (let j = 0; j < r; j++) for (let i = 0; i < n; i++) soucet[i] += radek[j * n + i];
  for (let j = 0; j < n; j++) {
    const pridat = j + r < n ? (j + r) * n : -1, ubrat = j - r - 1 >= 0 ? (j - r - 1) * n : -1;
    const m = 1 / (Math.min(n - 1, j + r) - Math.max(0, j - r) + 1);
    for (let i = 0; i < n; i++) {
      if (pridat >= 0) soucet[i] += radek[pridat + i];
      if (ubrat >= 0) soucet[i] -= radek[ubrat + i];
      cil[j * n + i] = soucet[i] * m;
    }
  }
  return cil;
}

// Příznaky pro rozhodnutí, co je střecha. Hrany zůstávají v rozlišení snímku, barvy a okolí
// stačí po dvou bodech. Jas je vztažený k okolí 200 m, aby nezáleželo na expozici.
export function priznaky({ rgba, n, krok, dx, dz }, podil, sever) {
  const N = n * n, m = n >> 1, M = m * m, pole = () => new Float32Array(M);
  const jas = pole(), jas2 = pole(), je = pole(), zel = pole(), cer = pole(), mod = pole(), s = pole();
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
    let r = 0, g = 0, b = 0, z = 0;
    for (let k = 0; k < 4; k++) {
      const o = 4 * ((2 * j + (k >> 1)) * n + 2 * i + (k & 1)), t = rgba[o] + rgba[o + 1] + rgba[o + 2];
      if (t > 30) { r += rgba[o]; g += rgba[o + 1]; b += rgba[o + 2]; z++; }
    }
    if (z < 4) continue;
    const k = j * m + i, t = r + g + b, l = (.3 * r + .55 * g + .15 * b) / 4;
    je[k] = 1; jas[k] = l; jas2[k] = l * l;
    zel[k] = omez(8 * (2 * g - r - b) / t, -1, 2); cer[k] = omez(8 * (r - (g + b) / 2) / t, -1, 2); mod[k] = omez(8 * (b - (r + g) / 2) / t, -1, 2);
    s[k] = podil((2 * i + 1 - n / 2) * krok - dx, (2 * j + 1 - n / 2) * krok - dz);
  }
  const v = okno(je, m, 32), stred = okno(jas, m, 32), rozptyl = okno(jas2, m, 32), l = jas, l2 = jas2, st = pole(), hrana = pole();
  for (let k = 0; k < M; k++) {
    if (!je[k]) continue;
    stred[k] /= v[k]; rozptyl[k] = 1 / Math.sqrt(Math.max(9, rozptyl[k] / v[k] - stred[k] ** 2));
    l[k] = (l[k] - stred[k]) * rozptyl[k]; l2[k] = l[k] * l[k]; st[k] = omez(-l[k] - .6, 0, 1.5);
  }
  const J = new Float32Array(N), gx = new Float32Array(N), gz = new Float32Array(N);
  for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) {
    const o = (j >> 1) * m + (i >> 1);
    if (je[o]) J[k] = (.3 * rgba[4 * k] + .55 * rgba[4 * k + 1] + .15 * rgba[4 * k + 2] - stred[o]) * rozptyl[o];
  }
  for (let j = 2; j < n - 2; j++) for (let i = 2, k = j * n + 2; i < n - 2; i++, k++) {
    if (!(je[(j - 1 >> 1) * m + (i - 1 >> 1)] && je[(j + 1 >> 1) * m + (i + 1 >> 1)])) continue;
    gx[k] = (J[k - n + 1] + 2 * J[k + 1] + J[k + n + 1] - J[k - n - 1] - 2 * J[k - 1] - J[k + n - 1]) / 8;
    gz[k] = (J[k + n - 1] + 2 * J[k + n] + J[k + n + 1] - J[k - n - 1] - 2 * J[k - n] - J[k - n + 1]) / 8;
    hrana[(j >> 1) * m + (i >> 1)] += Math.hypot(gx[k], gz[k]) / 4;
  }
  return { n, m, krok, dx, dz, je, gx, gz, zel, cer, mod, s, l, stin:st, s27:okno(s, m, 4), l1:okno(l, m, 1), l4:okno(l, m, 4), l7:okno(l, m, 7), l15:okno(l, m, 15),
    l21:okno(l2, m, 1), hrana:okno(hrana, m, 1), sever };
}
const POCET = 15, c = new Float32Array(POCET);
export function hodnoty(F, k) {
  const { m, sever } = F, q = (d, e) => F.stin[k - sever * d * m + e] || 0, l = omez(F.l[k], -2, 3);
  c[0] = F.s[k]; c[1] = F.s27[k]; c[2] = l; c[3] = l * l; c[4] = F.stin[k]; c[5] = F.zel[k]; c[6] = F.cer[k]; c[7] = F.mod[k];
  c[8] = Math.min(2, Math.sqrt(Math.max(0, F.l21[k] - F.l1[k] * F.l1[k])));
  c[9] = Math.max(q(2, 0), q(3, 0), q(5, 0), q(2, 1), q(3, 2), q(5, 2)); c[10] = Math.max(q(-2, 0), q(-3, 0));
  c[11] = F.l1[k] - F.l7[k]; c[12] = F.l4[k] - F.l15[k]; c[13] = Math.min(1.5, F.hrana[k]); c[14] = F.s[k] - F.s27[k];
  return c;
}

// Váhy logistické regrese z osmnácti měst tří světadílů, kde mapa domy má. Na městě, které při
// výpočtu chybělo, seřadí bod střechy před bod mimo ni v 76 % dvojic, samotná družice v 68 %.
// Výsledkem je logaritmus šance, že bod leží na střeše.
const VAHY = [1.62,2.49,.227,-.0469,-.115,-.465,.0673,.577,-.65,.686,-.398,.457,.242,-.391,-1.4], ABS = -1.29;
const DVOJICE = [[0,2,-.0211],[0,9,-.537],[2,9,.00271],[5,2,.163],[11,9,.236],[8,2,-.0813],[0,4,.369],[0,5,.816],[0,0,-.503],[5,5,-.106],[6,6,1.05],[7,7,-.189],[11,11,-.0926],[8,8,-.0483],[13,8,.618],[1,11,.192]];
export function sance(F, k) {
  hodnoty(F, k);
  let z = ABS;
  for (let i = 0; i < POCET; i++) z += VAHY[i] * c[i];
  for (const [a, b, w] of DVOJICE) z += w * c[a] * c[b];
  return z;
}

// Převládající směry hran v okolí bodu (rad, 0–90°), nejvýš dva. Domy v bloku mívají směr společný.
// Směr každého bodu se počítá jen jednou, okolí sousedních buněk se překrývají.
function smerHran({ n, gx, gz }) {
  const uhel = new Uint8Array(n * n).fill(255), sila = new Float32Array(n * n);
  for (let k = 0; k < n * n; k++) {
    const g = gx[k] * gx[k] + gz[k] * gz[k];
    if (g > .0144) { sila[k] = Math.min(.8, Math.sqrt(g)); uhel[k] = Math.floor((Math.atan2(gz[k], gx[k]) * 180 / Math.PI + 360) % 90); }
  }
  return { uhel, sila };
}
export function smeryHran(F, u, v, r) {
  const { n } = F, { uhel, sila } = F.hrany ??= smerHran(F), koe = new Float32Array(256), s = new Float32Array(90);
  for (let j = Math.max(1, Math.round(v - r)); j < Math.min(n - 1, v + r); j++) for (let i = Math.max(1, Math.round(u - r)), k = j * n + i; i < Math.min(n - 1, u + r); i++, k++) koe[uhel[k]] += sila[k];
  let nej = 0;
  for (let a = 0; a < 90; a++) {
    for (let d = -3; d <= 3; d++) s[a] += koe[(a + d + 90) % 90] * (4 - Math.abs(d));
    if (s[a] > s[nej]) nej = a;
  }
  let druhy = -1;
  for (let a = 0; a < 90; a++) {
    const d = Math.abs(a - nej);
    if (Math.min(d, 90 - d) >= 12 && s[a] > .62 * s[nej] && s[a] >= s[(a + 1) % 90] && s[a] >= s[(a + 89) % 90] && (druhy < 0 || s[a] > s[druhy])) druhy = a;
  }
  return [nej, druhy].filter(a => a >= 0).map(a => (a + .5) * Math.PI / 180);
}

// Domy se hledají po bodech snímku, haly nad 60 m po dvou bodech.
const ROZMERY = [
  { krok:1, okraj:24, delky:[10,15,23,35,53], hloubky:[10,15,23,35] },
  { krok:2, okraj:27, delky:[66,94,134], hloubky:[21,32,49,74] },
];
export const NASTAVENI = { prah:-.25, mistni:.85, strop:1.25, zapor:1.3, textura:1.35, bod:.08, hrana:1.2, e0:.285, cena:7.5, vnitrni:.45, zakaz:14 };
const SIT = 150, soucty = new Float64Array(SIT * SIT), radky = new Float32Array(SIT * SIT), sloupce = new Float32Array(SIT * SIT), zisky = new Float32Array(SIT * SIT);

// Nejlepší z obdélníků, které se kryjí o víc než daný podíl své plochy.
function vyber(seznam, nejvic, podil) {
  seznam.sort((a, b) => b[0] - a[0]);
  const ven = [];
  for (const q of seznam) {
    if (ven.some(o => { const a = Math.min(q[3], o[3]) - Math.max(q[1], o[1]), b = Math.min(q[4], o[4]) - Math.max(q[2], o[2]);
      return a > 0 && b > 0 && a * b > podil * (q[3] - q[1]) * (q[4] - q[2]); })) continue;
    ven.push(q);
    if (ven.length >= nejvic) break;
  }
  return ven;
}

// Obdélníky v jedné buňce a jednom natočení. Větší zisk má rozměr, který vysvětlí víc bodů
// střechy a víc rovných hran na obvodu, ale nepřejde přes stín, zeleň ani hranu uvnitř.
function vSmeru(F, u0, v0, uhel, polovina, volno, P, nast, { krok, okraj, delky, hloubky }) {
  const pul = Math.ceil(polovina / krok), m = pul + okraj, w = 2 * m + 1, W = w + 1, co = Math.cos(uhel) * krok, si = Math.sin(uhel) * krok, { n, m:pulka } = F;
  const A = soucty.fill(0, 0, W * W), H = radky.fill(0, 0, w * W), V = sloupce.fill(0, 0, W * w), { prah, strop, zapor, textura, zakaz } = nast;
  for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) {
    const u = Math.floor(u0 + (i - m) * co - (j - m) * si + .5), v = Math.floor(v0 + (i - m) * si + (j - m) * co + .5), o2 = (v >> 1) * pulka + (u >> 1);
    let p = -3 * zapor - zakaz, ga = 0, gb = 0;
    if (u > 0 && v > 0 && u < n - 1 && v < n - 1 && F.je[o2]) {
      const k = v * n + u, x = F.gx[k], z = F.gz[k], q = P[o2] - prah - textura * Math.min(1, Math.sqrt(x * x + z * z));
      p = (q < 0 ? q * zapor : Math.min(strop, q)) - (volno[k] ? 0 : zakaz);
      ga = Math.min(1, Math.abs(x * co + z * si) / krok); gb = Math.min(1, Math.abs(z * co - x * si) / krok);
    }
    const o = (j + 1) * W + i + 1;
    A[o] = A[o - 1] + A[o - W] - A[o - W - 1] + p;
    H[j * W + i + 1] = H[j * W + i] + gb;
    V[(j + 1) * w + i] = V[j * w + i] + ga;
  }
  const { e0, cena, vnitrni } = nast, bod = nast.bod * krok * krok, hrana = nast.hrana * krok, dost = (nast.dost || 1e9) / krok / krok;
  const hv = (j, i0, i1) => { const o = j * W, s = H[o + i1] - H[o + i0]; return j ? Math.max(s, H[o - W + i1] - H[o - W + i0]) : s; };
  const vv = (i, j0, j1) => { const o = j1 * w + i, q = j0 * w + i, s = V[o] - V[q]; return i ? Math.max(s, V[o - 1] - V[q - 1]) : s; };
  const zisk = (i0, j0, i1, j1) => {
    const s = A[j1 * W + i1] - A[j0 * W + i1] - A[j1 * W + i0] + A[j0 * W + i0];
    return s < 0 ? -1 : bod * s * Math.min(1, dost / ((i1 - i0) * (j1 - j0))) + hrana * (hv(j0, i0, i1) + hv(j1, i0, i1) + vv(i0, j0, j1) + vv(i1, j0, j1) - 2 * e0 * (i1 - i0 + j1 - j0)) - cena;
  };
  const uvnitr = (i0, j0, i1, j1) => {
    let nej = 0;
    for (let j = j0 + 4; j < j1 - 3; j++) nej = Math.max(nej, H[j * W + i1] - H[j * W + i0] - e0 * (i1 - i0));
    for (let i = i0 + 4; i < i1 - 3; i++) nej = Math.max(nej, V[j1 * w + i] - V[j0 * w + i] - e0 * (j1 - j0));
    return 2 * vnitrni * hrana * nej;
  };
  let kandidati = [];
  for (const la of delky) for (const lb of hloubky) {
    if (lb > la) break;
    if (nast.nejvic && (la > nast.nejvic[0] || lb > nast.nejvic[1])) break;
    for (let q = 0; q < (la === lb ? 1 : 2); q++) {
      const a = Math.round((q ? lb : la) / F.krok / krok), b = Math.round((q ? la : lb) / F.krok / krok), od = Math.max(0, Math.round(m - pul - b / 2)), oi = Math.max(0, Math.round(m - pul - a / 2));
      const jn = Math.floor((Math.min(od + 2 * pul, w - b) - od + 1) / 2), pn = Math.floor((Math.min(oi + 2 * pul, w - a) - oi + 1) / 2);
      for (let j = 0; j < jn; j++) for (let i = 0; i < pn; i++) {
        const x = oi + 2 * i, y = od + 2 * j, o = y * W + x, r = o + b * W;
        zisky[j * SIT + i] = A[r + a] - A[o + a] - A[r] + A[o] < 0 ? -1 : zisk(x, y, x + a, y + b);
      }
      for (let j = 0; j < jn; j++) for (let i = 0; i < pn; i++) {
        const o = j * SIT + i, z = zisky[o];
        if (z <= 0 || i && zisky[o - 1] > z || i < pn - 1 && zisky[o + 1] >= z || j && zisky[o - SIT] > z || j < jn - 1 && zisky[o + SIT] >= z) continue;
        kandidati.push([z, oi + 2 * i, od + 2 * j, oi + 2 * i + a, od + 2 * j + b]);
      }
    }
  }
  // Strany po bodu doladí jen nejlepší z těch, které se kryjí ze dvou třetin.
  kandidati = vyber(kandidati, 90, .66);
  for (const r of kandidati) {
    r[0] -= uvnitr(r[1], r[2], r[3], r[4]);
    for (let kolo = 0; kolo < 5; kolo++) {
      let lepsi = false;
      for (let q = 1; q < 5; q++) for (let d = -1; d < 2; d += 2) {
        r[q] += d;
        const z = nast.nejvic && Math.max(r[3] - r[1], r[4] - r[2]) * F.krok * krok > nast.nejvic[0] * 1.15 || r[3] - r[1] < 5 || r[4] - r[2] < 5 || r[1] < 0 || r[2] < 0 || r[3] >= w || r[4] >= w ? -1 : zisk(r[1], r[2], r[3], r[4]);
        const y = z > r[0] ? z - uvnitr(r[1], r[2], r[3], r[4]) : -1;
        if (y > r[0]) { r[0] = y; lepsi = true; } else r[q] -= d;
      }
      if (!lepsi) break;
    }
  }
  return vyber(kandidati.filter(r => r[0] > 0), 60, 0).map(([z, i0, j0, i1, j1]) => {
    const a = (i0 + i1) / 2 - m - .5, b = (j0 + j1) / 2 - m - .5;
    return { zisk:z, u:u0 + a * co - b * si, v:v0 + a * si + b * co, co:co / krok, si:si / krok, a:(i1 - i0) / 2 * krok, b:(j1 - j0) / 2 * krok };
  });
}

export function obdelniky(F, u0, v0, pul, volno, P, nast = NASTAVENI) {
  return smeryHran(F, u0, v0, pul * 1.35).flatMap(uhel => ROZMERY.flatMap(r => nast.nejvic && r.delky[0] > nast.nejvic[0] ? [] : vSmeru(F, u0, v0, uhel, pul, volno, P, nast, r)));
}

export function prekryv(p, q, vule = 0) {
  const du = q.u - p.u, dv = q.v - p.v;
  for (const [o, t] of [[p, q], [q, p]]) for (const [x, y, r] of [[o.co, o.si, o.a], [-o.si, o.co, o.b]]) {
    const d = Math.abs(du * x + dv * y), s = t.a * Math.abs(t.co * x + t.si * y) + t.b * Math.abs(-t.si * x + t.co * y);
    if (d >= r + s + vule) return false;
  }
  return true;
}

function vsechnySance(F) {
  if (F.sance) return F.sance;
  F.sance = new Float32Array(F.m ** 2);
  for (let k = 0; k < F.sance.length; k++) if (F.je[k]) F.sance[k] = omez(sance(F, k), -3, 3);
  F.sanceOkoli = okno(F.sance, F.m, 15);
  return F.sance;
}

// Jak moc vypadá volná plocha buňky jako střechy (0–1). V úplně zmapovaných městech
// vychází kolem 0,3, tam, kde mezi známými domy další opravdu stojí, 0,45 až 0,7.
export function vzhledVolna(F, volno, u, v, pul) {
  const P = vsechnySance(F), { n, m, je } = F;
  let N = 0, s = 0;
  for (let j = Math.max(0, Math.ceil((v - pul) / 2)); j < Math.min(m, (v + pul) / 2); j++) for (let i = Math.max(0, Math.ceil((u - pul) / 2)); i < Math.min(m, (u + pul) / 2); i++) {
    if (!je[j * m + i] || !volno[2 * j * n + 2 * i]) continue;
    N++; s += 1 / (1 + Math.exp(-P[j * m + i]));
  }
  return N < 200 ? 0 : s / N;
}

// Volno je mapa bodů snímku, kam se dům smí postavit. Buňka je střed čtverce v bodech
// snímku a pul polovina jeho strany. Každý obdélník patří buňce, ve které má střed.
function sanceVeSnimku(F, mistni) {
  vsechnySance(F);
  // V husté zástavbě je střecha skoro všude. Obrys domu tam prozradí jen to, čím se liší od okolí.
  return F.sance.map((p, k) => p - mistni * Math.max(0, F.sanceOkoli[k]));
}
// Hledá jen mezi sousedy, největší hala má uhlopříčku přes sto bodů.
const POLE = 64;
export function sousede(domy = []) {
  const m = new Map(), k = (a, b) => a * 4096 + b, pole = r => [Math.floor(r.u / POLE), Math.floor(r.v / POLE)];
  const s = {
    vloz(r) { const [a, b] = pole(r), q = m.get(k(a, b)); if (q) q.push(r); else m.set(k(a, b), [r]); },
    kryje(r) {
      const [a, b] = pole(r), d = Math.ceil((Math.hypot(r.a, r.b) + 54) / POLE);
      for (let i = a - d; i <= a + d; i++) for (let j = b - d; j <= b + d; j++) for (const o of m.get(k(i, j)) || []) if (prekryv(o, r, -.7)) return true;
      return false;
    },
  };
  for (const r of domy) s.vloz(r);
  return s;
}
export function bezPrekryvu(vse, hotove = []) {
  const s = sousede(hotove), ven = [];
  for (const r of vse.sort((a, b) => b.zisk - a.zisk)) if (!s.kryje(r)) { s.vloz(r); ven.push(r); }
  return ven;
}
export function najdiStrechy(F, volno, bunky, pul, nast) {
  const n2 = { ...NASTAVENI, ...nast }, P = sanceVeSnimku(F, n2.mistni);
  return bezPrekryvu(bunky.flatMap(([u, v]) => obdelniky(F, u, v, pul, volno, P, n2)), []);
}

// Kde po prvním průchodu střechy podle družice pořád chybí, stačí slabší důkaz. Dům má
// obvyklou velikost a stojí tam, kde na snímku není ulice, stín ani zeleň.
export const DOPLNEK = { prah:-.9, mistni:1, strop:1.2, zapor:1.6, textura:.5, bod:.1, hrana:.9, e0:.3, cena:3.5, vnitrni:.25, zakaz:14, dost:70, nejvic:[21,16] };
export function vypln(F, volno, bunky, pul, hotove, nast) {
  const n2 = { ...DOPLNEK, ...nast }, P = sanceVeSnimku(F, n2.mistni), { n } = F;
  volno = volno.slice();
  for (const r of hotove) {
    const e = Math.hypot(r.a, r.b);
    for (let v = Math.max(0, Math.floor(r.v - e)); v <= Math.min(n - 1, r.v + e); v++) for (let u = Math.max(0, Math.floor(r.u - e)); u <= Math.min(n - 1, r.u + e); u++) {
      const x = u + .5 - r.u, z = v + .5 - r.v;
      if (Math.abs(x * r.co + z * r.si) < r.a && Math.abs(z * r.co - x * r.si) < r.b) volno[v * n + u] = 0;
    }
  }
  // Víc střech, než kolik jich v buňce vidí družice, nepřidáváme.
  const ven = [], stopa = r => 4 * r.a * r.b, okoli = sousede(hotove);
  for (const [u, v, cil = 1e9] of bunky) {
    let zbyva = cil - hotove.reduce((s, r) => s + (Math.abs(r.u - u) <= pul && Math.abs(r.v - v) <= pul ? stopa(r) : 0), 0);
    if (zbyva < .06 * cil) continue;
    for (const r of obdelniky(F, u, v, pul, volno, P, n2).sort((a, b) => b.zisk - a.zisk)) {
      if (zbyva <= 0) break;
      if (okoli.kryje(r)) continue;
      okoli.vloz(r); ven.push(r); zbyva -= stopa(r);
    }
  }
  return ven;
}

// Co je uvnitř obrysu. Pestrost říká, jak se mění odstín: střecha mívá jeden, hromada kontejnerů
// několik. Hrubost je průměrná hrana: velká hala je hladká, blok malých domků ne.
export function povaha(F, rgba, { u, v, co, si, a, b }) {
  const { n, gx, gz } = F, e = Math.hypot(a, b), l = Math.max(1, a - 1.5), m = Math.max(1, b - 1.5);
  let N = 0, s = 0, t = 0, q = 0, h = 0;
  for (let j = Math.max(0, Math.floor(v - e)); j <= Math.min(n - 1, v + e); j++) for (let i = Math.max(0, Math.floor(u - e)); i <= Math.min(n - 1, u + e); i++) {
    const x = i + .5 - u, z = j + .5 - v;
    if (Math.abs(x * co + z * si) > l || Math.abs(z * co - x * si) > m) continue;
    const k = j * n + i, o = 4 * k, c = rgba[o] - rgba[o + 1], d = rgba[o + 1] - rgba[o + 2];
    N++; s += c; t += d; q += c * c + d * d; h += Math.sqrt(gx[k] * gx[k] + gz[k] * gz[k]);
  }
  return N ? { pestrost:Math.sqrt(Math.max(0, q / N - (s / N) ** 2 - (t / N) ** 2)), hrubost:h / N } : { pestrost:0, hrubost:0 };
}

// Obrys přes 450 m² je buď jedna velká střecha, nebo blok domků, které splynuly. Hladká plocha
// bez výrazného okraje a stínu bývá parkoviště nebo holá zem, ta se zahodí.
export function posudVelke(r, krok) {
  const m2 = 4 * r.a * r.b * krok * krok, hustota = 100 * r.zisk / (4 * r.a * r.b);
  if (m2 < 450) return true;
  if (r.hrubost >= .31) return r.blok = true;
  return hustota > (m2 > 1200 ? 4.4 : 2.6);
}

// Celý postup pro jeden díl výřezu. Buňky mají střed v bodech dílu a cíl v bodech plochy.
// Podezřelá buňka se dokreslí, jen když její volná plocha vypadá jako střechy.
export const STRECHY = .42;
export function obkresli({ rgba, n, krok, dx, dz, strechy, sit, step, sever, volno, bunky, pul }) {
  const F = priznaky({ rgba, n, krok, dx, dz }, vSiti(strechy, sit, step), sever);
  const platne = bunky.filter(b => !b.overit || vzhledVolna(F, volno, b.u, b.v, pul) >= STRECHY);
  const seznam = platne.map(b => [b.u, b.v, b.cil]), vidim = s => s.map(r => ({ ...r, ...povaha(F, rgba, r) }));
  const prvni = vidim(najdiStrechy(F, volno, seznam, pul)).filter(r => posudVelke(r, krok));
  return { prvni, dalsi:vidim(vypln(F, volno, seznam, pul, prvni)), platnych:platne.length };
}
