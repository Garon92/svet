// Pozemky kolem domů. Volný katastr pro celý svět není, hranice jsou proto odhad. Blok mezi ulicemi
// se dělí rovnými řezy podél a napříč domů, nejširší mezerou napřed. Vyjdou z toho pravoúhlé parcely
// se společnou zadní hranicí a bočními ploty kolmo k ulici, jak se čtvrti dělí i doopravdy.
import { omez } from './prostor.js?v=0e2abc97';
import { plocha } from './zastavba.js?v=0e2abc97';

const KROK = 2, BUNKA = 32, PUL = Math.PI / 2, DILKU = 18;
// Do téhle vzdálenosti od domu sahá pozemek k ulici a k sousedovi. Dál už zahradu uzavře vlastní plot.
const K_ULICI = 22, K_SOUSEDOVI = 20, ZAHRADA = 9, NEJDAL = 26, ZA_CHODNIKEM = 17;
const klic = (i, j) => (i + 512) * 1024 + j + 512;

// Příjezd k domu ani ulička na parkovišti blok nedělí, most a tunel vedou jinou vrstvou.
const oddeluje = t => !t.most && !t.tunel && !t.niveleta && !['driveway', 'parking_aisle', 'platform'].includes(t.podtrida);
const pesina = t => t.trida === 'path';
export const bezAut = t => t.koleje || pesina(t) || t.trida === 'motorway' || t.trida === 'trunk' ||
  ['pedestrian', 'footway', 'cycleway', 'steps', 'corridor', 'platform'].includes(t.podtrida);

// Mezera mezi vozovkou a plotem. Kde hra kreslí chodník, stojí plot až za ním.
const jeSypka = t => t.povrch === 'unpaved' || t.trida === 'track' && t.povrch !== 'paved';
export const sirkaChodniku = (t, i, vlevo) => t.w >= 5 && !pesina(t) && !t.koleje && !jeSypka(t) ? (t.kraje?.[i] || [1.53, 1.53])[vlevo ? 0 : 1] : 0;
export function krajUlice(t, i, vlevo) {
  const sypka = jeSypka(t), chodnik = sirkaChodniku(t, i, vlevo);
  // U hliněné ulice zbývá mezi kolejemi a zdí pruh, na kterém stojí auta.
  return chodnik ? chodnik + .25 : t.w >= 5 ? sypka ? 2 : 1.1 : t.w >= 3 ? .9 : .5;
}

// Obdélník kolem bodů natočený podle daného směru: střed, směr a poloviny stran.
function obdelnik(body, a, b) {
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (const [x, z] of body) {
    const u = x * a + z * b, v = z * a - x * b;
    if (u < u0) u0 = u;
    if (u > u1) u1 = u;
    if (v < v0) v0 = v;
    if (v > v1) v1 = v;
  }
  const u = (u0 + u1) / 2, v = (v0 + v1) / 2;
  return { x:u * a - v * b, z:u * b + v * a, a, b, r:(u1 - u0) / 2, s:(v1 - v0) / 2 };
}
function podleStrany(p) {
  let nej = 0, a = 1, b = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const dx = p[i][0] - p[j][0], dz = p[i][1] - p[j][1], l = Math.hypot(dx, dz);
    if (l > nej) { nej = l; a = dx / l; b = dz / l; }
  }
  return obdelnik(p, a, b);
}

// Část úsečky, která leží v pásu kolem osy ulice. Pás má na každé straně vlastní šířku.
export function vPasu(ax, az, ux, uz, delka, s, vlevo, vpravo) {
  const ex = s.dx / s.len, ez = s.dz / s.len, X = ax - s.x, Z = az - s.z;
  let od = Infinity, po = -Infinity;
  const pridej = (a, b) => { if (b > a) { od = Math.min(od, a); po = Math.max(po, b); } };
  const meze = (h, k, dole, nahore) => Math.abs(k) < 1e-9 ? h > dole && h < nahore ? [-Infinity, Infinity] : [1, 0] :
    k > 0 ? [(dole - h) / k, (nahore - h) / k] : [(nahore - h) / k, (dole - h) / k];
  // Kladná strana je vlevo, tedy ve směru (dz, -dx).
  const [a0, a1] = meze(X * ez - Z * ex, ux * ez - uz * ex, -vpravo, vlevo), [b0, b1] = meze(X * ex + Z * ez, ux * ex + uz * ez, 0, s.len);
  pridej(Math.max(a0, b0), Math.min(a1, b1));
  const R = Math.min(vlevo, vpravo);
  for (const k of [0, 1]) {
    const x = X - k * s.dx, z = Z - k * s.dz, B = x * ux + z * uz, D = B * B - x * x - z * z + R * R;
    if (D > 0) pridej(-B - Math.sqrt(D), -B + Math.sqrt(D));
  }
  od = Math.max(0, od);
  po = Math.min(delka, po);
  return po > od ? [od, po] : null;
}

// Konvexní mnohoúhelník, jeho hrany nesou číslo řezu: 0 a víc řez společný se sousedem, -1 kraj, -2 vlastní konec zahrady.
function orizni(p, a, b, c, cislo) {
  const ven = [];
  for (let i = 0; i < p.length; i++) {
    const A = p[i], B = p[(i + 1) % p.length], s = A[0] * a + A[1] * b - c, t = B[0] * a + B[1] * b - c;
    if (s <= 0) ven.push(A);
    if (s <= 0 !== t <= 0) {
      const k = s / (s - t);
      ven.push([A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, s <= 0 ? cislo : A[2]]);
    }
  }
  return ven;
}
// Úsek přímky uvnitř mnohoúhelníku.
function uvnitrBunky(ax, az, ux, uz, delka, p) {
  let od = 0, po = delka;
  for (let i = 0; i < p.length; i++) {
    const A = p[i], B = p[(i + 1) % p.length], nx = A[1] - B[1], nz = B[0] - A[0];
    const h = (ax - A[0]) * nx + (az - A[1]) * nz, k = ux * nx + uz * nz;
    if (Math.abs(k) < 1e-9) { if (h < 0) return null; continue; }
    if (k > 0) od = Math.max(od, -h / k); else po = Math.min(po, -h / k);
    if (po <= od) return null;
  }
  return [od, po];
}

// Převažující natočení domů. Druhý směr přidáme, když se blok u šikmé ulice láme.
function smery(M) {
  const h = new Float64Array(DILKU);
  for (const m of M) h[m.uhel * DILKU | 0] += m.q.r;
  const w = k => h[(k + DILKU) % DILKU], g = k => w(k - 1) * .6 + w(k) + w(k + 1) * .6;
  const stred = k => {
    let s = 0, c = 0;
    for (const m of M) {
      let u = m.uhel * DILKU - k - .5;
      u -= Math.round(u / DILKU) * DILKU;
      if (Math.abs(u) < 1.6) { s += u * m.q.r; c += m.q.r; }
    }
    return (k + .5 + (c ? s / c : 0)) / DILKU * PUL;
  };
  let a = 0, b = -1;
  for (let k = 1; k < DILKU; k++) if (g(k) > g(a)) a = k;
  for (let k = 0; k < DILKU; k++) {
    const u = Math.min(Math.abs(k - a), DILKU - Math.abs(k - a));
    if (u >= 3 && (b < 0 || g(k) > g(b))) b = k;
  }
  const ven = [stred(a)];
  if (b >= 0 && g(b) > .3 * g(a)) ven.push(stred(b));
  if (M.length <= 5) for (const m of M) {
    const u = m.uhel * PUL;
    if (ven.every(t => { const e = Math.abs(t - u) % PUL; return Math.min(e, PUL - e) > .05; })) ven.push(u);
  }
  return ven;
}

// Přímka nejširší mezerou mezi domy. Když žádná není, vede tudy, kde do domů zasáhne nejmíň.
function najdiRez(M) {
  const n = M.length, od = new Float64Array(n), po = new Float64Array(n), stred = new Float64Array(n), poradi = new Float64Array(n);
  let nej = { g:-Infinity }, nouze = { cena:Infinity };
  // Řadíme čísla, která nesou polohu i pořadí domu. Porovnávací funkce by byla několikrát pomalejší.
  const serad = pole => {
    for (let i = 0; i < n; i++) poradi[i] = Math.round((pole[i] + 4096) * 256) * 32768 + i;
    return poradi.sort();
  };
  for (const t of smery(M)) for (const [a, b] of [[Math.cos(t), Math.sin(t)], [-Math.sin(t), Math.cos(t)]]) {
    for (let i = 0; i < n; i++) {
      const { q, obal } = M[i], s = q.x * a + q.z * b;
      stred[i] = s;
      if (obal) {
        let u = Infinity, v = -Infinity;
        for (const [x, z] of obal) { const k = x * a + z * b; if (k < u) u = k; if (k > v) v = k; }
        od[i] = u; po[i] = v;
      } else {
        const r = Math.abs(q.a * a + q.b * b) * q.r + Math.abs(q.a * b - q.b * a) * q.s;
        od[i] = s - r; po[i] = s + r;
      }
    }
    serad(od);
    let konec = po[poradi[0] % 32768];
    for (let k = 1; k < n; k++) {
      const i = poradi[k] % 32768, g = od[i] - konec;
      if (g > nej.g) nej = { g, a, b, c:konec + g / 2 };
      if (po[i] > konec) konec = po[i];
    }
    if (nej.g >= -.35 || n > 400) continue;
    serad(stred);
    for (let k = 1; k < n; k++) {
      const p = stred[poradi[k - 1] % 32768], q = stred[poradi[k] % 32768], c = (p + q) / 2;
      if (q - p < .01) continue;
      let cena = 0;
      for (let i = 0; i < n; i++) if (od[i] < c && po[i] > c) cena += Math.min(c - od[i], po[i] - c);
      cena *= 1 + Math.abs(k / n - .5);
      if (cena < nouze.cena) nouze = { cena, a, b, c };
    }
  }
  return nej.g >= -.35 || nouze.cena === Infinity ? nej : nouze;
}

// Několik stavení kolem jednoho dvora je jeden pozemek, dokud se vejdou do obvyklé velikosti.
function jedenDvur(M, [delka, sirka, nejvic]) {
  if (M.length > nejvic) return false;
  const q = obdelnik(M.flatMap(m => m.obal || m.d.p), M[0].q.a, M[0].q.b);
  return 2 * Math.max(q.r, q.s) <= delka && 2 * Math.min(q.r, q.s) <= sirka;
}

export function rozdelPozemky({ domy, cesty, vhodny = () => true, dvur, odstup = 0, dosah = 1280 }) {
  // Osy ulic po úsecích v hrubé síti, aby se pro každou čáru nehledalo ve všech.
  const osy = [], sit = new Map(), vlozDo = (sit, x0, z0, x1, z1, r, co) => {
    for (let i = Math.floor((Math.min(x0, x1) - r) / BUNKA); i <= Math.floor((Math.max(x0, x1) + r) / BUNKA); i++)
      for (let j = Math.floor((Math.min(z0, z1) - r) / BUNKA); j <= Math.floor((Math.max(z0, z1) + r) / BUNKA); j++) {
        const k = klic(i, j);
        (sit.get(k) || sit.set(k, []).get(k)).push(co);
      }
  };
  for (const t of cesty) {
    if (t.most || t.tunel || t.niveleta || !(t.p?.length > 1)) continue;
    const deli = oddeluje(t), strany = [{ mezery:[] }, { mezery:[] }];
    for (let i = 1; i < t.p.length; i++) {
      const [x, z] = t.p[i - 1], dx = t.p[i][0] - x, dz = t.p[i][1] - z, len = Math.hypot(dx, dz);
      if (len < .05 || Math.max(Math.abs(x), Math.abs(z)) > dosah + 60) continue;
      const s = { x, z, dx, dz, len, t, i, deli, strany, r:[1, 0].map(v => deli ? t.w / 2 + krajUlice(t, i, v) : t.w / 2 + .3) };
      osy.push(s);
      vlozDo(sit, x, z, x + dx, z + dz, 3 + t.w / 2, s);
    }
  }
  let hledani = 0;
  const pobliz = (x0, z0, x1, z1, r = 0) => {
    const ven = [], ted = ++hledani;
    for (let i = Math.floor((Math.min(x0, x1) - r) / BUNKA); i <= Math.floor((Math.max(x0, x1) + r) / BUNKA); i++)
      for (let j = Math.floor((Math.min(z0, z1) - r) / BUNKA); j <= Math.floor((Math.max(z0, z1) + r) / BUNKA); j++)
        for (const s of sit.get(klic(i, j)) || []) if (s.videno !== ted) { s.videno = ted; ven.push(s); }
    return ven;
  };

  // Mřížka po dvou metrech: 0 ulice, jinak číslo bloku.
  const n = 2 * dosah / KROK, mriz = new Int32Array(n * n).fill(-1);
  for (const s of osy) if (s.deli) {
    // Po řádcích, ať šikmá ulice neprochází celý svůj obdélník.
    const r = Math.max(Math.min(...s.r) - .3, KROK * .72), radek = v => omez(Math.floor((v + dosah) / KROK), 0, n - 1);
    for (let j = radek(Math.min(s.z, s.z + s.dz) - r); j <= radek(Math.max(s.z, s.z + s.dz) + r); j++) {
      const v = vPasu(-dosah, (j + .5) * KROK - dosah, 1, 0, 2 * dosah, s, r, r);
      if (v) mriz.fill(0, n * j + Math.ceil(v[0] / KROK - .5), n * j + Math.min(n, Math.floor(v[1] / KROK + .5)));
    }
  }
  let bloku = 0;
  const fronta = new Int32Array(n * n);
  for (let k = 0; k < n * n; k++) if (mriz[k] < 0) {
    let q = 0, e = 0;
    mriz[k] = ++bloku;
    fronta[e++] = k;
    while (q < e) {
      const h = fronta[q++], x = h % n;
      if (x > 0 && mriz[h - 1] < 0) { mriz[h - 1] = bloku; fronta[e++] = h - 1; }
      if (x < n - 1 && mriz[h + 1] < 0) { mriz[h + 1] = bloku; fronta[e++] = h + 1; }
      if (h >= n && mriz[h - n] < 0) { mriz[h - n] = bloku; fronta[e++] = h - n; }
      if (h < n * (n - 1) && mriz[h + n] < 0) { mriz[h + n] = bloku; fronta[e++] = h + n; }
    }
  }
  const blok = (x, z) => {
    const i = Math.floor((x + dosah) / KROK), j = Math.floor((z + dosah) / KROK);
    return i < 0 || j < 0 || i >= n || j >= n ? -1 : mriz[i + n * j];
  };

  const obrysy = new Map();
  for (const d of domy) if (d.p?.length > 2) vlozDo(obrysy, d.x0, d.z0, d.x1, d.z1, 0, d);
  const M = [], domyVSiti = new Map(), bunkaDomu = q => [Math.floor(q.x / BUNKA), Math.floor(q.z / BUNKA)];
  for (const d of domy) {
    if (d.podchod || !(d.p?.length > 2)) continue;
    const q = podleStrany(d.p);
    if (Math.max(Math.abs(q.x), Math.abs(q.z)) > dosah) continue;
    let b = blok(q.x, q.z);
    // Dům, pod kterým vede průjezd, patří tam, kde leží většina jeho rohů.
    if (b <= 0) {
      const hlasy = new Map();
      for (const [x, z] of d.p) { const k = blok(x + (q.x - x) * .15, z + (q.z - z) * .15); if (k > 0) hlasy.set(k, (hlasy.get(k) || 0) + 1); }
      b = [...hlasy].sort((a, b) => b[1] - a[1])[0]?.[0];
      if (!b) continue;
    }
    const u = Math.atan2(q.b, q.a) / PUL, m = { d, q, S:plocha(d.p), blok:b, uhel:Math.min(u - Math.floor(u), .999999), obal:d.p.length > 5 ? d.p : null, domy:[d] };
    M.push(m);
    const k = klic(...bunkaDomu(q));
    (domyVSiti.get(k) || domyVSiti.set(k, []).get(k)).push(m);
  }
  const okolni = function* (m) {
    const [i, j] = bunkaDomu(m.q);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const o of domyVSiti.get(klic(i + a, j + b)) || []) if (o !== m && o.blok === m.blok) yield o;
  };
  const rohy = ({ x, z, a, b, r, s }) => [[r, s], [-r, s], [-r, -s], [r, -s]].map(([u, v]) => [x + u * a - v * b, z + u * b + v * a]);
  const mezera = (m, { x, z, a, b, r, s }) => Math.min(...(m.obal || rohy(m.q)).map(([X, Z]) =>
    Math.hypot(Math.max(0, Math.abs((X - x) * a + (Z - z) * b) - r), Math.max(0, Math.abs((Z - z) * a - (X - x) * b) - s))));
  // Kůlna nebo garáž patří k nejbližšímu většímu domu.
  for (const m of M) if (m.S < 46) {
    let nej = 8, k;
    for (const o of okolni(m)) if (o.S > 1.7 * m.S && !o.patri && Math.hypot(o.q.x - m.q.x, o.q.z - m.q.z) < 8 + o.q.r + o.q.s + m.q.r + m.q.s) {
      const g = mezera(m, o.q);
      if (g < nej) { nej = g; k = o; }
    }
    if (k && !m.ma) {
      m.patri = k;
      k.ma = true;
      k.obal = (k.obal || rohy(k.q)).concat(rohy(m.q));
      k.domy.push(m.d);
    }
  }

  // Zeď stojí na hranici pozemku, ne na kraji vozovky. Kde ji ukazují nejbližší domy v řadě, odsuneme ji k nim.
  if (odstup > 0) {
    for (const m of M) if (!m.patri) for (const s of pobliz(m.q.x, m.q.z, m.q.x, m.q.z, m.q.r + 10)) {
      if (!s.deli || pesina(s.t)) continue;
      const bokem = ((m.q.x - s.x) * s.dz - (m.q.z - s.z) * s.dx) / s.len, strana = bokem > 0 ? 0 : 1;
      let d = Infinity;
      if (Math.abs(bokem) > 12 + s.r[strana] + m.q.r + m.q.s) continue;
      for (const [x, z] of m.rohy ??= rohy(m.q)) {
        const t = ((x - s.x) * s.dx + (z - s.z) * s.dz) / s.len ** 2;
        if (t >= 0 && t <= 1) d = Math.min(d, Math.abs((x - s.x) * s.dz - (z - s.z) * s.dx) / s.len - s.r[strana]);
      }
      if (d < 12) s.strany[strana].mezery.push(d);
    }
    for (const s of osy) for (const k of [0, 1]) {
      const o = s.strany[k];
      if (o.navic === undefined) {
        o.mezery.sort((a, b) => a - b);
        o.navic = o.mezery.length < 3 ? 0 : omez(o.mezery[Math.floor(o.mezery.length * .2)] - .2, 0, odstup);
      }
      if (s.deli) s.r[k] += o.navic;
    }
  }

  // Čáry po stranách ulic. V ohybu se sousední kusy protnou, takže zeď nemá mezeru ani výčnělek.
  const kraje = new Map(), podleCesty = new Map();
  for (const s of osy) if (s.deli && !s.t.koleje) (podleCesty.get(s.t) || podleCesty.set(s.t, []).get(s.t)).push(s);
  for (const useky of podleCesty.values()) for (const k of [0, 1]) {
    const smer = k ? -1 : 1, normala = s => [smer * s.dz / s.len, -smer * s.dx / s.len];
    const body = useky.map(s => { const [nx, nz] = normala(s), r = s.r[k]; return [[s.x + nx * r, s.z + nz * r], [s.x + s.dx + nx * r, s.z + s.dz + nz * r]]; });
    for (let i = 1; i < useky.length; i++) {
      const A = useky[i - 1], B = useky[i];
      if (B.i !== A.i + 1) continue;
      const [ax, az] = normala(A), [bx, bz] = normala(B), c = 1 + ax * bx + az * bz;
      if (c < .45) continue;
      const r = (A.r[k] + B.r[k]) / 2 / c, roh = [B.x + (ax + bx) * r, B.z + (az + bz) * r];
      body[i - 1][1] = roh;
      body[i][0] = roh;
    }
    useky.forEach((s, i) => {
      const [[x, z], [u, v]] = body[i], len = Math.hypot(u - x, v - z);
      if (len > .2 && (u - x) * s.dx + (v - z) * s.dz > 0) vlozDo(kraje, x, z, u, v, 0, { x, z, ux:(u - x) / len, uz:(v - z) / len, len, osa:s, strana:k });
    });
  }

  // Co z úsečky zbyde mimo ulice, pěšiny a příjezdy.
  function mimoUlice(ax, az, ux, uz, od, po, vlastni) {
    let zbytek = [[od, po]];
    for (const s of pobliz(ax + ux * od, az + uz * od, ax + ux * po, az + uz * po, 6)) {
      if (s === vlastni) continue;
      const v = vPasu(ax, az, ux, uz, po, s, s.r[0] - .03, s.r[1] - .03);
      if (!v) continue;
      zbytek = zbytek.flatMap(([a, b]) => v[1] <= a || v[0] >= b ? [[a, b]] : [[a, v[0]], [v[1], b]].filter(([a, b]) => b - a > .05));
    }
    return zbytek;
  }
  // Leží bod za ulicí, na které dům nestojí?
  const zaUlici = (m, x, z) => {
    for (const s of pobliz(m.q.x, m.q.z, x, z, 1)) if (s.deli) {
      const a = (m.q.x - s.x) * s.dz - (m.q.z - s.z) * s.dx, b = (x - s.x) * s.dz - (z - s.z) * s.dx;
      if (a > 0 === b > 0) continue;
      const t = a / (a - b), X = m.q.x + (x - m.q.x) * t - s.x, Z = m.q.z + (z - m.q.z) * t - s.z, k = X * s.dx + Z * s.dz;
      if (k >= 0 && k <= s.len ** 2) return true;
    }
    return false;
  };

  const skupiny = new Map(), hotove = new Map();
  for (const m of M) if (!m.patri) (skupiny.get(m.blok) || skupiny.set(m.blok, []).get(m.blok)).push(m);

  function pozemek(cleny, bunka, cislo) {
    const hlavni = cleny.reduce((a, b) => b.S > a.S ? b : a), { a, b } = hlavni.q;
    const q = obdelnik(cleny.flatMap(m => m.obal || rohy(m.q)), a, b), strany = [];
    let p = bunka;
    for (const [nx, nz, R, W] of [[a, b, q.r, q.s], [-a, -b, q.r, q.s], [-b, a, q.s, q.r], [b, -a, q.s, q.r]]) {
      let soused = 0, ulice = Infinity;
      for (const k of [-.5, 0, .5]) {
        const x = q.x + nx * R - nz * W * k, z = q.z + nz * R + nx * W * k;
        let t = Infinity;
        for (let i = 0; i < bunka.length; i++) if (bunka[i][2] >= 0) {
          const A = bunka[i], B = bunka[(i + 1) % bunka.length], dx = B[0] - A[0], dz = B[1] - A[1], D = nx * dz - nz * dx;
          if (Math.abs(D) < 1e-9) continue;
          const s = ((A[0] - x) * dz - (A[1] - z) * dx) / D, u = ((A[0] - x) * nz - (A[1] - z) * nx) / D;
          if (s > -.5 && u >= 0 && u <= 1) t = Math.min(t, Math.max(0, s));
        }
        soused = Math.max(soused, t);
        for (let s = 0; s <= K_ULICI && s < t + 1; s++) if (blok(x + nx * s, z + nz * s) !== cislo) { ulice = Math.min(ulice, s); break; }
      }
      const kam = q.x * nx + q.z * nz + R;
      strany.push({ nx, nz, kam, ulice, soused });
      p = orizni(p, nx, nz, kam + (ulice <= K_ULICI || soused <= K_SOUSEDOVI ? NEJDAL : ZAHRADA), -2);
    }
    const P = { d:hlavni.d, S:hlavni.S, q, p, strany, domy:cleny.flatMap(m => m.domy) };
    P.oploceny = p.length > 2 && vhodny(P);
    return P;
  }

  // První vozovka ve směru od pozemku. Chodník zakreslený v mapě zvlášť vede mezi ní a plotem.
  function ulicePred(x, z, nx, nz, nejdal = ZA_CHODNIKEM) {
    let nej;
    for (const s of pobliz(x, z, x + nx * nejdal, z + nz * nejdal, 1)) {
      const D = (nx * s.dz - nz * s.dx) / s.len;
      if (!s.deli || bezAut(s.t) || Math.abs(D) < .7) continue;
      const X = s.x - x, Z = s.z - z, t = (X * s.dz - Z * s.dx) / s.len / D, u = (X * nz - Z * nx) / s.len / D;
      if (t > 0 && t < nejdal && u >= 0 && u <= 1) { nejdal = t; nej = s; }
    }
    return nej;
  }

  // Průčelím je strana k nejbližší ulici. Pěšina za domem ulici nepřebije, chodník podél vozovky k ní patří.
  function najdiCelo(P, ulicni) {
    let nej = Infinity;
    for (const s of P.strany) {
      const L = ulicni.filter(l => Math.abs((l.bx - l.ax) * s.nx + (l.bz - l.az) * s.nz) < .5 * Math.hypot(l.bx - l.ax, l.bz - l.az) &&
        ((l.ax + l.bx) / 2 * s.nx + (l.az + l.bz) / 2 * s.nz) > s.kam - 1);
      if (!L.length) continue;
      const { ax, az, bx, bz, osa } = L[0], t = (pesina(osa.t) && ulicePred((ax + bx) / 2, (az + bz) / 2, s.nx, s.nz) || osa).t;
      const cena = Math.min(...L.map(l => (l.ax + l.bx) / 2 * s.nx + (l.az + l.bz) / 2 * s.nz - s.kam)) + (pesina(t) ? 6 : t.trida === 'service' || t.trida === 'track' ? 3 : 0);
      if (cena < nej) { nej = cena; P.celo = s; }
    }
  }

  function spocti(cislo) {
    const rezy = [], pozemky = [], linie = [];
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const { q } of skupiny.get(cislo)) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); z0 = Math.min(z0, q.z); z1 = Math.max(z1, q.z); }
    const prace = [[skupiny.get(cislo), [[x0 - 60, z0 - 60, -1], [x1 + 60, z0 - 60, -1], [x1 + 60, z1 + 60, -1], [x0 - 60, z1 + 60, -1]]]];
    while (prace.length) {
      const [cleny, bunka] = prace.pop();
      if (cleny.length === 1 || dvur && jedenDvur(cleny, dvur)) { pozemky.push(pozemek(cleny, bunka, cislo)); continue; }
      const r = najdiRez(cleny), L = [], P = [];
      if (Number.isFinite(r.c)) for (const m of cleny) (m.q.x * r.a + m.q.z * r.b < r.c ? L : P).push(m);
      // Domy přesně přes sebe rozdělit nejde.
      if (!L.length || !P.length) { pozemky.push(pozemek(cleny, bunka, cislo)); continue; }
      const id = rezy.push({ a:r.a, b:r.b, c:r.c, useky:[] }) - 1;
      prace.push([L, orizni(bunka, r.a, r.b, r.c, id)], [P, orizni(bunka, -r.a, -r.b, -r.c, id)]);
    }
    // Úsek hranice s pozemky po obou stranách. Před průčelím bývá jiný plot než vzadu, proto se tam dělí.
    function pridej(ax, az, bx, bz, A, B, osa) {
      const len = Math.hypot(bx - ax, bz - az);
      if (len < .3) return;
      const ux = (bx - ax) / len, uz = (bz - az) / len, zlomy = [0, len];
      const pred = [A, B].filter(P => P?.celo).map(({ celo:{ nx, nz, kam } }) => {
        const h = ax * nx + az * nz - kam + .6, k = ux * nx + uz * nz;
        if (Math.abs(k) > .05 && -h / k > .4 && -h / k < len - .4) zlomy.push(-h / k);
        return t => h + k * t > 0;
      });
      zlomy.sort((a, b) => a - b);
      let posledni;
      for (let i = 1; i < zlomy.length; i++) {
        const a = zlomy[i - 1], b = zlomy[i], predni = pred.some(f => f((a + b) / 2));
        if (posledni?.predni === predni) { posledni.bx = ax + ux * b; posledni.bz = az + uz * b; continue; }
        posledni = { ax:ax + ux * a, az:az + uz * a, bx:ax + ux * b, bz:az + uz * b, A, B, predni, osa };
        linie.push(posledni);
      }
    }
    for (const P of pozemky) if (P.oploceny) {
      const p = P.p, ulicni = [], videno = new Set();
      let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
      for (const [x, z] of p) { a0 = Math.min(a0, x); a1 = Math.max(a1, x); b0 = Math.min(b0, z); b1 = Math.max(b1, z); }
      for (let i = Math.floor(a0 / BUNKA); i <= Math.floor(a1 / BUNKA); i++) for (let j = Math.floor(b0 / BUNKA); j <= Math.floor(b1 / BUNKA); j++)
        for (const k of kraje.get(klic(i, j)) || []) {
          if (videno.has(k)) continue;
          videno.add(k);
          const v = uvnitrBunky(k.x, k.z, k.ux, k.uz, k.len, p);
          if (!v || v[1] - v[0] < .2) continue;
          const s = k.osa, vlevo = (P.q.x - s.x) * s.dz - (P.q.z - s.z) * s.dx > 0;
          if (vlevo === !!k.strana) continue;
          const t = (v[0] + v[1]) / 2, smer = k.strana ? -1 : 1, dal = 1.6;
          const uvnitr = blok(k.x + k.ux * t + smer * dal * s.dz / s.len, k.z + k.uz * t - smer * dal * s.dx / s.len);
          if (uvnitr !== cislo) continue;
          // Pěšina uprostřed bloku plot nemá, jen když odděluje dvě strany.
          if (pesina(s.t) && blok(k.x + k.ux * t - smer * (s.r[0] + s.r[1] + dal) * s.dz / s.len, k.z + k.uz * t + smer * (s.r[0] + s.r[1] + dal) * s.dx / s.len) === cislo) continue;
          for (const [a, b] of mimoUlice(k.x, k.z, k.ux, k.uz, v[0], v[1], s)) {
            if (b - a < .15 || zaUlici(P, k.x + k.ux * (a + b) / 2, k.z + k.uz * (a + b) / 2)) continue;
            ulicni.push({ ax:k.x + k.ux * a, az:k.z + k.uz * a, bx:k.x + k.ux * b, bz:k.z + k.uz * b, osa:s });
          }
        }
      najdiCelo(P, ulicni);
      P.ulicni = ulicni;
      p.forEach((A, i) => {
        const B = p[(i + 1) % p.length];
        if (A[2] < 0) return;
        const { a, b, useky } = rezy[A[2]], s = A[1] * a - A[0] * b, t = B[1] * a - B[0] * b;
        useky.push([Math.min(s, t), Math.max(s, t), P]);
      });
    }
    for (const P of pozemky) if (P.oploceny) {
      for (const l of P.ulicni) pridej(l.ax, l.az, l.bx, l.bz, P, undefined, l.osa);
      P.p.forEach(([x, z, druh], i) => { const [u, v] = P.p[(i + 1) % P.p.length]; if (druh === -2) vnitrni(x, z, u, v, P); });
      delete P.ulicni;
    }
    function vnitrni(ax, az, bx, bz, A, B) {
      const len = Math.hypot(bx - ax, bz - az);
      if (len < .3) return;
      const ux = (bx - ax) / len, uz = (bz - az) / len;
      for (const [a, b] of mimoUlice(ax, az, ux, uz, 0, len)) {
        const x = ax + ux * (a + b) / 2, z = az + uz * (a + b) / 2;
        if (blok(x, z) !== cislo && blok(ax + ux * (a + .7), az + uz * (a + .7)) !== cislo || zaUlici(A, x, z)) continue;
        pridej(ax + ux * a, az + uz * a, ax + ux * b, az + uz * b, A, B);
      }
    }
    // Společnou hranici kreslíme jednou, i když se pozemky po stranách nekryjí přesně.
    for (const { a, b, c, useky } of rezy) {
      if (!useky.length) continue;
      const body = [...new Set(useky.flatMap(u => [u[0], u[1]]))].sort((x, y) => x - y);
      let od, A, B;
      const zapis = po => { if (A) vnitrni(a * c - b * od, b * c + a * od, a * c - b * po, b * c + a * po, A, B); };
      for (let i = 1; i <= body.length; i++) {
        const t = (body[i - 1] + body[i]) / 2, kdo = i < body.length ? useky.filter(u => u[0] < t && u[1] > t).map(u => u[2]) : [];
        if (kdo[0] === A && kdo[1] === B) continue;
        zapis(body[i - 1]);
        [A, B] = kdo;
        od = body[i - 1];
      }
    }
    return { pozemky, linie };
  }
  return {
    blok, ulicePred, bloky:[...skupiny.keys()],
    // Všechny stavby, které zasahují do obdélníku.
    domyU(x0, z0, x1, z1) {
      const ven = new Set();
      for (let i = Math.floor(x0 / BUNKA); i <= Math.floor(x1 / BUNKA); i++) for (let j = Math.floor(z0 / BUNKA); j <= Math.floor(z1 / BUNKA); j++)
        for (const d of obrysy.get(klic(i, j)) || []) ven.add(d);
      return ven;
    },
    // Bloky, jejichž domy leží v daném obdélníku i s okrajem. Počítají se, až když jsou potřeba.
    kolem(x0, z0, x1, z1, okraj = NEJDAL + 20) {
      const ven = new Set();
      for (let i = Math.floor((x0 - okraj) / BUNKA); i <= Math.floor((x1 + okraj) / BUNKA); i++)
        for (let j = Math.floor((z0 - okraj) / BUNKA); j <= Math.floor((z1 + okraj) / BUNKA); j++)
          for (const m of domyVSiti.get(klic(i, j)) || []) ven.add(m.blok);
      return [...ven].sort((a, b) => a - b);
    },
    spocti(cislo) {
      if (!hotove.has(cislo)) hotove.set(cislo, skupiny.has(cislo) ? spocti(cislo) : { pozemky:[], linie:[] });
      return hotove.get(cislo);
    },
  };
}
