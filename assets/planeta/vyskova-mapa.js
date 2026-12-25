// Výšková mapa města po metru: terén a na něm střechy i se sklonem. Podle ní hra počítá
// dlouhé stíny (dlouhe-stiny.js) a zastínění ulic (horizont.js).
import { bodySedla, svahySedla, vyskaStitu } from './prostor.js?v=423d6fd3';
import { svahyKrovu } from './strechy.js?v=423d6fd3';

// Půl strany mapy v metrech, stejně daleko sahá i samotná krajina.
export const PUL = 1280;
// Koruny stromů se přičítají k výšce pod nimi po čtvrt metru.
export const METRU_KORUN = 63.75;

const vysek = (h, i, j) => Math.max(0, Math.min(h - 1, i)) + h * Math.max(0, Math.min(h - 1, j));

// Terén tvoří trojúhelníky ve čtvercích po osmi metrech, úhlopříčka vede od SV k JZ. Uvnitř
// trojúhelníku je výška lineární, stačí tedy přičítat stálý přírůstek.
function terenDoMapy(H, n, krok, { size, step, heights, nabrezi }) {
  const stred = (size - 1) / 2, vyska = k => heights[k] + (nabrezi && heights[k] > 0 ? nabrezi[k] : 0);
  for (let j = 0; j < n; j++) {
    const b = stred + ((j + .5) * krok - PUL) / step, r = Math.max(0, Math.min(size - 2, Math.floor(b))), v = b - r;
    for (let i = 0; i < n;) {
      const a = stred + ((i + .5) * krok - PUL) / step, s = Math.max(0, Math.min(size - 2, Math.floor(a)));
      const k = s + r * size, h00 = vyska(k), h10 = vyska(k + 1), h01 = vyska(k + size), h11 = vyska(k + size + 1);
      for (let u = a - s; i < n && (u < 1 || s === size - 2); i++, u += krok / step)
        H[i + j * n] = u + v <= 1 ? h00 + (h10 - h00) * u + (h01 - h00) * v : h11 + (h01 - h11) * (1 - u) + (h10 - h11) * (1 - v);
    }
  }
}

// Vyplní řádky, jejichž středy leží uvnitř prstenců. Počítá se jako sudá a lichá, díry proto zůstanou.
function vypln(prstence, n, krok, zapis) {
  let z0 = Infinity, z1 = -Infinity;
  for (const p of prstence) for (const [, z] of p) { z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const od = Math.max(0, Math.ceil((z0 + PUL) / krok - .5)), po = Math.min(n - 1, Math.floor((z1 + PUL) / krok - .5)), pruseciky = [];
  for (let j = od; j <= po; j++) {
    const z = (j + .5) * krok - PUL;
    pruseciky.length = 0;
    for (const p of prstence) for (let i = 0, k = p.length - 1; i < p.length; k = i++) {
      const [a, b] = p[i], [c, d] = p[k];
      if ((b > z) !== (d > z)) pruseciky.push((c - a) * (z - b) / (d - b) + a);
    }
    pruseciky.sort((a, b) => a - b);
    for (let q = 1; q < pruseciky.length; q += 2) {
      const i0 = Math.max(0, Math.ceil((pruseciky[q - 1] + PUL) / krok - .5)), i1 = Math.min(n - 1, Math.floor((pruseciky[q] + PUL) / krok - .5));
      if (i0 <= i1) zapis(j, z, i0, i1);
    }
  }
}

export function vyskovaMapa(domy, data, krok = 1) {
  const n = 2 * PUL / krok, H = new Float32Array(n * n);
  terenDoMapy(H, n, krok, data);
  const zem = H.slice();
  const rovne = (prstence, y) => vypln(prstence, n, krok, (j, z, i0, i1) => { for (let k = i0 + j * n; k <= i1 + j * n; k++) if (H[k] < y) H[k] = y; });
  // Rovina střechy je daná třemi body [x, z, výška].
  const svah = (a, b, c) => {
    const d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (Math.abs(d) < 1e-6) return;
    const hx = ((b[2] - a[2]) * (c[1] - a[1]) - (c[2] - a[2]) * (b[1] - a[1])) / d, hz = ((b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2])) / d;
    vypln([[a, b, c]], n, krok, (j, z, i0, i1) => {
      let y = a[2] + hx * ((i0 + .5) * krok - PUL - a[0]) + hz * (z - a[1]);
      for (let k = i0 + j * n; k <= i1 + j * n; k++, y += hx * krok) if (H[k] < y) H[k] = y;
    });
  };
  for (const d of domy) {
    if (d.x1 < -PUL || d.x0 > PUL || d.z1 < -PUL || d.z0 > PUL) continue;
    const prstence = d.diry?.length ? [d.p, ...d.diry] : [d.p];
    // Základ je rovina okapu, sklon střechy ji převýší. Úzký dům by jinak mezi středy buněk mohl vypadnout.
    rovne(prstence, d.y);
    if (d.stit && d.krov) for (let a = svahyKrovu(d), i = 0; i < a.length; i += 4 + 2 * a[i]) {
      const h = d.y + a[i + 1], hx = a[i + 2], hz = a[i + 3], obrys = [];
      for (let k = i + 4; k < i + 4 + 2 * a[i]; k += 2) obrys.push([a[k], a[k + 1]]);
      vypln([obrys], n, krok, (j, z, i0, i1) => {
        let y = h + hx * ((i0 + .5) * krok - PUL) + hz * z;
        for (let k = i0 + j * n; k <= i1 + j * n; k++, y += hx * krok) if (H[k] < y) H[k] = y;
      });
    }
    else if (d.stit && d.modelStrechy) vypln(prstence, n, krok, (j, z, i0, i1) => {
      for (let i = i0; i <= i1; i++) { const y = d.y + vyskaStitu(d, (i + .5) * krok - PUL, z), k = i + j * n; if (H[k] < y) H[k] = y; }
    });
    else if (d.stit && d.sedlo != null) {
      const p = bodySedla(d), bod = i => [...p[i], d.y + (i >= 4 ? d.hreben : 0)];
      for (const t of svahySedla) svah(...t.map(bod));
    } else if (d.stit) {
      const vrchol = [(d.x0 + d.x1) / 2, (d.z0 + d.z1) / 2, d.y + (d.hreben ?? 1.4)];
      for (let i = 0; i < d.p.length; i++) svah([...d.p[i], d.y], [...d.p[(i + 1) % d.p.length], d.y], vrchol);
    }
    for (const o of d.nastavby || []) {
      const roh = (a, b) => [o.x + a * o.r * o.dx - b * o.s * o.dz, o.z + a * o.r * o.dz + b * o.s * o.dx];
      if (o.vrch > d.y) rovne([[roh(-1, -1), roh(1, -1), roh(1, 1), roh(-1, 1)]], o.vrch);
    }
  }
  return { H, zem, n, krok };
}

// Výška v nejbližší buňce, za okrajem mapy v krajní.
export const vyskaVMape = ({ H, n, krok }) => (x, z) => H[vysek(n, Math.floor((x + PUL) / krok), Math.floor((z + PUL) / krok))];

// Do textury jde výška ve dvou bajtech přes celý rozsah místa. Zbylé dva kanály čekají na koruny.
export function zabal({ H, n, krok }) {
  let dno = Infinity, vrch = -Infinity;
  for (let i = 0; i < H.length; i++) { const h = H[i]; if (h < dno) dno = h; if (h > vrch) vrch = h; }
  const rozsah = Math.max(1, vrch - dno + METRU_KORUN), slova = new Uint32Array(n * n), k = 65535 / rozsah;
  // Bod se zapisuje najednou. Nejnižší bajt slova je v paměti první, patří mu vyšší půlka výšky.
  for (let i = 0; i < H.length; i++) { const v = (H[i] - dno) * k + .5 | 0; slova[i] = v >> 8 | (v & 255) << 8; }
  return { body: new Uint8Array(slova.buffer), n, krok, dno, rozsah };
}
// Výška ze zabalené mapy bez korun, za okrajem v krajní buňce.
// Vrchol koruny nad povrchem v metrech, stálezelené zvlášť. Koruny se do mapy dopisují s díly krajiny.
export const korunaZabalene = ({ body, n, krok }) => (x, z, stalezelena) =>
  body[4 * vysek(n, Math.floor((x + PUL) / krok), Math.floor((z + PUL) / krok)) + (stalezelena ? 2 : 3)] * METRU_KORUN / 255;
export const vyskaZabalene = ({ body, n, krok, dno, rozsah }) => (x, z) => {
  const k = 4 * vysek(n, Math.floor((x + PUL) / krok), Math.floor((z + PUL) / krok));
  return dno + (body[k] * 256 + body[k + 1]) * rozsah / 65535;
};
