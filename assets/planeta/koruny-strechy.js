// Mapa výšek korun občas považuje hustou zástavbu s plechovými střechami za les, třeba v Lagosu,
// Akkře, Dháce nebo Kalkatě. Skutečné koruny se střechám vyhýbají, nebo pod nimi družicová mapa
// pokryvu vidí zeleň (vilové čtvrti v Atlantě). Kde neplatí ani jedno, zůstanou jen stromy,
// které jsou na leteckém snímku zelenější než okolí.
import { meze, vBudove } from './prostor.js?v=5211a755';

const KROK = 4, DILEK = 12, zelene = new Set([10, 20, 30, 40, 41, 90, 95]);
const ZEM = 1, KORUNA = 2;

// Které buňky jsou na snímku zelenější než místa bez korun. Závoj a zelenavé stíny odečte
// nejtmavší odstín každé barvy, jinak by v zamlžených městech byl každý stín strom.
function zelenSnimku({ rgba, n:bodu, krok, dx, dz }, bunky, n, R) {
  const barvy = new Uint8Array(3 * n * n), znam = new Uint8Array(n * n), cetnost = new Uint32Array(768);
  const pozice = posun => Int32Array.from({ length:n }, (_, i) => Math.floor(bodu / 2 + ((i + .5) * KROK - R + posun) / krok));
  const sloupce = pozice(dx), radky = pozice(dz);
  let celkem = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const a = sloupce[i], b = radky[j], k = j * n + i;
    if (a < 1 || b < 1 || a >= bodu - 1 || b >= bodu - 1) continue;
    let s0 = 0, s1 = 0, s2 = 0;
    for (let v = -1; v <= 1; v++) for (let p = 4 * (a - 1 + bodu * (b + v)), q = p + 12; p < q; p += 4) { s0 += rgba[p]; s1 += rgba[p + 1]; s2 += rgba[p + 2]; }
    znam[k] = 1; celkem++;
    cetnost[barvy[3 * k] = s0 / 9 | 0]++; cetnost[256 + (barvy[3 * k + 1] = s1 / 9 | 0)]++; cetnost[512 + (barvy[3 * k + 2] = s2 / 9 | 0)]++;
  }
  if (celkem < 400) return;
  const [c0, c1, c2] = [0, 256, 512].map(od => { let s = 0, i = 0; while (i < 255 && (s += cetnost[od + i]) < .01 * celkem) i++; return i; });
  const podil = new Float32Array(n * n), hladke = new Float32Array(n * n), okoli = new Float32Array(n * n);
  let pocet = 0;
  for (let k = 0; k < n * n; k++) if (znam[k]) {
    const r = Math.max(0, barvy[3 * k] - c0), g = Math.max(0, barvy[3 * k + 1] - c1), b = Math.max(0, barvy[3 * k + 2] - c2);
    podil[k] = 3 * (g - (r + b) / 2) / (r + g + b + 48);
  }
  for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) {
    const k = j * n + i;
    if (!znam[k] || !bunky[k]) continue;
    let s = 0, m = 0;
    for (let v = -n; v <= n; v += n) for (let u = -1; u <= 1; u++) if (znam[k + v + u]) { s += podil[k + v + u]; m++; }
    hladke[k] = s / m;
    if (bunky[k] === ZEM) okoli[pocet++] = hladke[k];
  }
  if (pocet < 200) return;
  const vzorek = okoli.subarray(0, pocet), stred = () => vzorek.sort()[pocet >> 1], obvykla = stred();
  for (let i = 0; i < pocet; i++) vzorek[i] = Math.abs(vzorek[i] - obvykla);
  const mez = obvykla + Math.max(.06, 1.48 * stred());
  return k => znam[k] === 1 && bunky[k] === KORUNA && hladke[k] > mez;
}

// Buňky 4 × 4 metry: 1 = koruna je tu nejspíš střecha. Bez podezření nevrátí nic.
export function falesneKoruny({ buildings, koruna, cover, size, step, orto }) {
  const R = (size - 1) * step / 2, n = Math.floor(2 * R / KROK), m = Math.ceil(n / DILEK), stred = (size * size - 1) / 2;
  const domy = new Uint8Array(n * n), bunky = new Uint8Array(n * n), mriz = v => Math.min(n - 1, Math.max(0, Math.floor((v + R) / KROK)));
  const jeZelen = (x, z) => zelene.has(cover[stred + Math.round(x / step) + size * Math.round(z / step)]);
  for (const b of buildings) {
    if (b.spodek > 2 || !b.p?.length) continue;
    const o = b.x0 === undefined ? meze(b.p) : b;
    if (o.x1 < -R || o.x0 > R || o.z1 < -R || o.z0 > R) continue;
    for (let j = mriz(o.z0); j <= mriz(o.z1); j++) for (let i = mriz(o.x0); i <= mriz(o.x1); i++)
      if (!domy[j * n + i] && vBudove(b, (i + .5) * KROK - R, (j + .5) * KROK - R)) domy[j * n + i] = 1;
  }
  const kazda = (a, b, f) => {
    const i1 = Math.min(n, (a + 1) * DILEK), j1 = Math.min(n, (b + 1) * DILEK);
    for (let j = b * DILEK; j < j1; j++) for (let i = a * DILEK; i < i1; i++) f(j * n + i, (i + .5) * KROK - R, (j + .5) * KROK - R);
  };
  // Na čtverec 48 × 48 metrů: střechy, střechy pod korunou, volná zem, volná zem pod korunou, koruny nad zelení.
  const soucty = new Array(m * m);
  const secti = (a, b, nejmene) => {
    let strech = 0, bodu = 0;
    kazda(a, b, k => { strech += domy[k]; bodu++; });
    if (strech < nejmene * bodu) return;
    const s = [strech, 0, bodu - strech, 0, 0];
    kazda(a, b, (k, x, z) => {
      bunky[k] = ZEM;
      if (!(koruna(x, z) >= 3)) return;
      bunky[k] = KORUNA;
      s[domy[k] ? 1 : 3]++;
      if (jeZelen(x, z)) s[4]++;
    });
    return s;
  };
  for (let b = 0; b < m; b++) for (let a = 0; a < m; a++) soucty[b * m + a] = secti(a, b, .2);
  const cisla = new Uint8Array(m * m);
  const okoli = (a, b, f) => { for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) if (a + u >= 0 && a + u < m && b + v >= 0 && b + v < m) f((b + v) * m + a + u, u || v); };
  let nalez = false;
  for (let b = 0; b < m; b++) for (let a = 0; a < m; a++) {
    if (!soucty[b * m + a]) continue;
    // Sousední čtverce rozhodnutí uklidní, samy ale váží méně.
    const c = [0, 0, 0, 0, 0];
    okoli(a, b, (i, vedle) => { const s = soucty[i]; if (s) for (let k = 0; k < 5; k++) c[k] += s[k] * (vedle ? .35 : 1); });
    const [strech, nad, volno, vedle, zelen] = c, korun = nad + vedle;
    if (korun < .06 * (strech + volno) || zelen > .2 * korun) continue;
    if (nad * Math.max(volno, 1) > .65 * vedle * strech) { cisla[b * m + a] = 1; nalez = true; }
  }
  if (!nalez) return;
  // Uvnitř falešného lesa bývají i místa, kde mapě domy chybí. Bez zeleně v pokryvu patří k okolí.
  for (let kolo = 0; kolo < 3; kolo++) {
    const dalsi = [];
    for (let b = 0; b < m; b++) for (let a = 0; a < m; a++) {
      if (cisla[b * m + a]) continue;
      let vedle = 0;
      okoli(a, b, i => { vedle += cisla[i]; });
      if (vedle < 4) continue;
      const s = soucty[b * m + a] ||= secti(a, b, 0), korun = s[1] + s[3];
      if (korun && s[4] <= .2 * korun && !(s[0] > .3 * (s[0] + s[2]) && s[1] * Math.max(s[2], 1) < .35 * s[3] * s[0])) dalsi.push(b * m + a);
    }
    if (!dalsi.length) break;
    for (const i of dalsi) cisla[i] = 1;
  }
  const zelena = orto?.obraz && zelenSnimku(orto.obraz, bunky, n, R), strechy = new Uint8Array(n * n);
  let pocet = 0;
  for (let b = 0; b < m; b++) for (let a = 0; a < m; a++) if (cisla[b * m + a]) kazda(a, b, (k, x, z) => {
    if (jeZelen(x, z)) return;
    if (zelena) {
      // Strom zachrání i svůj okraj: stačí, když je zelená třetina korun kolem.
      let korun = 0, zelenych = 0;
      for (let v = -n; v <= n; v += n) for (let u = -1; u <= 1; u++) if (bunky[k + v + u] === KORUNA) { korun++; if (zelena(k + v + u)) zelenych++; }
      if (zelenych > .34 * korun) return;
    }
    strechy[k] = 1;
    if (bunky[k] === KORUNA) pocet++;
  });
  return { strechy, n, R, pocet };
}

// Vrátí počet zrušených buněk s korunou.
export function opravKoruny(data) {
  if (!data.koruna || !data.cover || !data.buildings?.length) return 0;
  const f = falesneKoruny(data);
  if (!f) return 0;
  const { strechy, n, R } = f, strecha = (x, z) => {
    const i = Math.floor((x + R) / KROK), j = Math.floor((z + R) / KROK);
    return i >= 0 && j >= 0 && i < n && j < n && strechy[j * n + i] === 1;
  };
  for (const k of ['koruna', 'nizkaKoruna', 'nizkaZelen']) {
    const puvodni = data[k];
    if (puvodni) data[k] = (x, z, ...dalsi) => { const h = puvodni(x, z, ...dalsi); return h > 0 && strecha(x, z) ? 0 : h; };
  }
  return f.pocet;
}
