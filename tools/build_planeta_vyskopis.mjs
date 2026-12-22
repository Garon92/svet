// node tools/build_planeta_vyskopis.mjs – kde má Mapterhorn národní měření výšek.
// Zdroj: veřejná mapa pokrytí https://mapterhorn.com/coverage/ (64 malých dlaždic).
// Výsledek assets/planeta/vyskopis-uzemi.js má pro každý čtverec úrovně 10 třídu:
// 0 jen družicový model GLO-30, 1 měření pokrývá část čtverce, 2 celý čtverec.
import { writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { VectorTile, PbfReader } from '../assets/vendor/vektor/vektor.js';

const ADRESA = 'https://single-archive-tiles.mapterhorn.com/coverage/3/';
const Z = 10, VZORKU = 8, n = 2 ** Z, S = 2 ** (Z - 3) * VZORKU;
// ASTER v Izraeli je šumivější než GEM-15, který hra použije místo něj.
const VYNECH = new Set(['glo30', 'isr10']);

async function dlazdice(x, y) {
  for (let pokus = 0; ; pokus++) {
    const r = await fetch(`${ADRESA}${x}/${y}.mvt`, { headers: { 'user-agent': 'AtlasSvetaGlobus/1.0 (static educational website)' } });
    if (r.status === 404 || r.status === 204) return;
    if (r.ok) return new VectorTile(new PbfReader(new Uint8Array(await r.arrayBuffer()))).layers.coverage;
    if (pokus > 2) throw new Error(`Dlaždice ${x}/${y}: ${r.status}`);
    await new Promise(ok => setTimeout(ok, 1000));
  }
}

function vybarvi(plocha, prstence, meritko) {
  const radky = new Map();
  for (const p of prstence) for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [a, b, c, d] = [p[j].x, p[j].y, p[i].x, p[i].y].map(v => v * meritko);
    for (let y = Math.max(0, Math.ceil(Math.min(b, d) - .5)); y < Math.min(S, Math.max(b, d) - .5); y++) {
      if (!radky.has(y)) radky.set(y, []);
      radky.get(y).push(a + (y + .5 - b) * (c - a) / (d - b));
    }
  }
  for (const [y, xs] of radky) {
    xs.sort((a, b) => a - b);
    for (let i = 1; i < xs.length; i += 2)
      for (let x = Math.max(0, Math.ceil(xs[i - 1] - .5)); x < Math.min(S, xs[i] - .5); x++) plocha[y * S + x] = 1;
  }
}

const bity = new Uint8Array(n * n / 4), pocty = [0, 0, 0], zdroje = new Set();
for (let Y = 0; Y < 8; Y++) await Promise.all([...Array(8).keys()].map(async X => {
  const vrstva = await dlazdice(X, Y), plocha = new Uint8Array(S * S), ctvercu = S / VZORKU;
  for (let k = 0; k < (vrstva?.length || 0); k++) {
    const f = vrstva.feature(k);
    if (VYNECH.has(f.properties.source)) continue;
    zdroje.add(f.properties.source);
    vybarvi(plocha, f.loadGeometry(), S / vrstva.extent);
  }
  for (let j = 0; j < ctvercu; j++) for (let i = 0; i < ctvercu; i++) {
    let s = 0;
    for (let b = 0; b < VZORKU; b++) for (let a = 0; a < VZORKU; a++) s += plocha[(j * VZORKU + b) * S + i * VZORKU + a];
    const trida = s > .98 * VZORKU ** 2 ? 2 : s > 1 ? 1 : 0, k = (Y * ctvercu + j) * n + X * ctvercu + i;
    pocty[trida]++;
    bity[k >> 2] |= trida << (k & 3) * 2;
  }
}));
const text = gzipSync(bity, { level: 9 }).toString('base64');
await writeFile(new URL('../assets/planeta/vyskopis-uzemi.js', import.meta.url), `// Vytváří tools/build_planeta_vyskopis.mjs z mapy pokrytí služby Mapterhorn.
// Čtverce úrovně 10 po dvou bitech, gzip a base64. Význam tříd je v tamním popisu.
export const TRIDY = '${text}';
`);
console.log(`${zdroje.size} zdrojů, částečně ${pocty[1]}, celé ${pocty[2]} čtverců, ${text.length} znaků`);
