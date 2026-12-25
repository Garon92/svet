// Skutečnou hladinu tvoří stovky vln různých délek a směrů naráz. Pár pravidelných vln by se
// z výšky křížilo do mřížky. Tady se vlny sečtou předem do dlaždice, která na sebe navazuje.
// Nese sklon hladiny ve dvou směrech a její výšku, shader ji čte ve dvou velikostech.
import { generator } from './prostor.js?v=ee586d93';

export const N = 256;
// Nejsilnější vlny se do dlaždice vejdou pětkrát, nejkratší šedesátkrát.
const HLAVNI = 5, NEJKRATSI = 60;

// Zpětná Fourierova transformace jednoho řádku nebo sloupce na místě.
const cosinus = Float64Array.from({ length:N / 2 }, (_, k) => Math.cos(2 * Math.PI * k / N)), sinus = Float64Array.from({ length:N / 2 }, (_, k) => Math.sin(2 * Math.PI * k / N));
const x = new Float64Array(N), y = new Float64Array(N);
function secti(re, im, od, krok) {
  for (let i = 0, j = 0; i < N; i++) {
    x[j] = re[od + i * krok]; y[j] = im[od + i * krok];
    let bit = N >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
  }
  for (let pul = 1; pul < N; pul <<= 1) for (let k = 0; k < pul; k++) {
    const c = cosinus[k * (N / 2 / pul)], s = sinus[k * (N / 2 / pul)];
    for (let a = k; a < N; a += 2 * pul) {
      const b = a + pul, u = x[b] * c - y[b] * s, v = x[b] * s + y[b] * c;
      x[b] = x[a] - u; y[b] = y[a] - v;
      x[a] += u; y[a] += v;
    }
  }
  for (let i = 0; i < N; i++) { re[od + i * krok] = x[i]; im[od + i * krok] = y[i]; }
}

// Výška hladiny v dlaždici o straně 1. Vlny běží hlavně podél osy x, do stran jich ubývá,
// kratší jsou nižší tak, že na každé délce má hladina zhruba stejný sklon.
export function vyskyVln(seminko = 'vlnobití') {
  const nahoda = generator([seminko]), re = new Float64Array(N * N), im = new Float64Array(N * N);
  for (let j = -NEJKRATSI; j <= NEJKRATSI; j++) for (let i = -NEJKRATSI; i <= NEJKRATSI; i++) {
    const k = Math.hypot(i, j), a = nahoda(), b = nahoda();
    if (!k || k > NEJKRATSI) continue;
    const smer = i / k, sila = k ** -2 * Math.exp(-.5 * (HLAVNI / k) ** 2) * Math.sqrt(.1 + .9 * smer ** 4) * Math.sqrt(-Math.log(1 - a));
    const m = ((j + N) % N) * N + (i + N) % N;
    re[m] = sila * Math.cos(2 * Math.PI * b); im[m] = sila * Math.sin(2 * Math.PI * b);
  }
  for (let j = 0; j < N; j++) secti(re, im, j * N, 1);
  for (let i = 0; i < N; i++) secti(re, im, i, N);
  return re;
}

// Kolikanásobek běžné odchylky se vejde do bajtu a kolik metrů měří vlna v dlaždici se stranou
// metr, má-li hladina běžný sklon jedna.
export const ROZSAH = 4, POMER = .01595;
let hotove;
export function vlnobiti() {
  if (hotove) return hotove;
  const h = vyskyVln(), sx = new Float32Array(N * N), sz = new Float32Array(N * N);
  let hh = 0, ss = 0;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i;
    sx[k] = (h[j * N + (i + 1) % N] - h[j * N + (i + N - 1) % N]) * N / 2;
    sz[k] = (h[(j + 1) % N * N + i] - h[(j + N - 1) % N * N + i]) * N / 2;
    hh += h[k] ** 2; ss += sx[k] ** 2 + sz[k] ** 2;
  }
  const vyska = Math.sqrt(hh) / N, sklon = Math.sqrt(ss) / N, data = new Uint8Array(4 * N * N);
  const bajt = (v, mez) => Math.round(128 + 127 * Math.max(-1, Math.min(1, v / mez / ROZSAH)));
  for (let k = 0; k < N * N; k++) {
    data[4 * k] = bajt(sx[k], sklon); data[4 * k + 1] = bajt(sz[k], sklon);
    data[4 * k + 2] = bajt(h[k], vyska); data[4 * k + 3] = 255;
  }
  return hotove = data;
}

// Vlny potřebují rozběh. Pro každé místo na vodě spočítá, jak daleko je v šestnácti směrech
// pevnina. V kanálu a za molem vyjde skoro nula, na rovném pobřeží polovina, na širém moři
// jedna. Za okrajem světa voda pokračuje. Vrátí dvojice [hloubka, rozběh] pro texturu.
const DOHLED = 1000, SMERY = [[1, 0], [0, 1], [1, 1], [-1, 1], [2, 1], [1, 2], [-2, 1], [-1, 2]];
export function rozbehVody(hloubka, n, krok) {
  const out = new Uint8Array(2 * n * n);
  let nejaka = false;
  for (let k = 0; k < n * n; k++) nejaka = (out[2 * k] = hloubka[k]) > 128 || nejaka;
  if (!nejaka) return out;
  // Stačí síť dvakrát hrubší. Dva řádky kolem ní zastupují vodu za okrajem.
  const m = (n >> 1) + 5, voda = new Uint8Array(m * m), soucet = new Float32Array(m * m), cesta = new Float32Array(m * m);
  for (let z = 2; z < m - 2; z++) for (let x = 2; x < m - 2; x++) {
    const k = 2 * (z - 2) * n + 2 * (x - 2), a = x < m - 3, b = z < m - 3;
    voda[z * m + x] = (hloubka[k] > 128) + (a && hloubka[k + 1] > 128) + (b && hloubka[k + n] > 128) + (a && b && hloubka[k + n + 1] > 128) > 1;
  }
  for (const [dx, dz] of SMERY) for (const s of [1, -1]) {
    const zpet = s * (dz * m + dx), delka = 2 * krok * Math.hypot(dx, dz);
    cesta.fill(DOHLED);
    for (let j = 2; j < m - 2; j++) {
      const z = s > 0 ? j : m - 1 - j;
      for (let i = 2, k = s > 0 ? z * m + 2 : z * m + m - 3; i < m - 2; i++, k += s) {
        const c = voda[k] ? Math.min(DOHLED, cesta[k - zpet] + delka) : 0;
        cesta[k] = c; soucet[k] += c;
      }
    }
  }
  // Paprsky v pár směrech by na hladině nechaly hvězdice, okolí je rozmaže. Břeh převezme hodnotu vody vedle.
  const hladke = new Uint8Array(m * m);
  for (let z = 2; z < m - 2; z++) for (let x = 2; x < m - 2; x++) {
    let c = 0, w = 0;
    for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const k = (z + v) * m + x + u; if (voda[k]) { c += soucet[k]; w++; } }
    if (w) hladke[z * m + x] = 255 * c / w / DOHLED / 2 / SMERY.length;
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) out[2 * (j * n + i) + 1] = hladke[((j >> 1) + 2) * m + (i >> 1) + 2];
  return out;
}
