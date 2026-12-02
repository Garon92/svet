// Glóbus k vystřižení (J043): 12 dílků mapy světa (každý 30° zeměpisné délky) na A4 na šířku. Dílky se dotýkají
// na rovníku – vystřihne se celý pás a nalepí na míček o průměru asi 8,5 cm. Každý dílek je příčná Mercatorova
// projekce kolem svého středního poledníku: na úzkém pruhu skoro nezkresluje.
import { dataUrl } from './styl.js?v=1957dd42';
import { nactiD3, otoc } from './tisk.js?v=1957dd42';

// Pastelové barvy států (Natural Earth MAPCOLOR7 – sousedé mají různé číslo), stejné jako na glóbu.
const BARVY = { 1: '#f6d7a7', 2: '#cfe6b8', 3: '#f3c2c2', 4: '#c9d9f2', 5: '#efe3a6', 6: '#d9c7ec', 7: '#bfe3df' };
const DILKU = 12;
const SIRKA = 22.3; // mm na rovníku (30° délky)
const MERITKO = (SIRKA * DILKU) / (2 * Math.PI); // mm na radián – obvod 268 mm, průměr míčku asi 8,5 cm

// Pojistka k otoc(): část státu, která by vyšla větší než polokoule, má obrácené pořadí bodů (Antarktida kolem
// jižního pólu) – d3 by ji vyplnil jako „celý svět kromě ní“ a přebarvil celý dílek. Taková část se otočí zpátky.
export function pripravSvet(fc, d3) {
  otoc(fc);
  for (const f of fc.features) {
    const g = f.geometry;
    const casti = g?.type === 'Polygon' ? [g.coordinates] : g?.type === 'MultiPolygon' ? g.coordinates : [];
    for (const p of casti) if (d3.geoArea({ type: 'Polygon', coordinates: p }) > 2 * Math.PI) for (const r of p) r.reverse();
  }
  return fc;
}

/** HTML stránky k tisku (A4 na šířku, SVG v milimetrech). */
export async function htmlVystrihovanky() {
  const d3 = await nactiD3();
  const svet = pripravSvet(await fetch(dataUrl('staty_hruby.json')).then((r) => r.json()), d3);
  const meze = svet.features.map((f) => d3.geoBounds(f));
  // Patří stát (podle rozsahu délek) do dílku od a do b? Rozsah přes 180. poledník má západ > východ.
  const zasahuje = ([[w], [e]], a, b) => (w <= e ? e >= a && w <= b : b >= w || a <= e);
  const vyska = Math.PI * MERITKO; // od pólu k pólu, asi 134 mm
  const x0 = (297 - SIRKA * DILKU) / 2;
  const cy = 118;
  const kratce = (d) => (d || '').replace(/(\.\d)\d+/g, '$1');
  const dily = [];
  for (let i = 0; i < DILKU; i += 1) {
    const l0 = -165 + 30 * i;
    const cx = x0 + SIRKA * (i + 0.5);
    const proj = d3.geoTransverseMercator().rotate([-l0, 0]).scale(MERITKO).translate([cx, cy]).precision(0.1)
      .clipExtent([[cx - SIRKA, cy - vyska / 2 - 1], [cx + SIRKA, cy + vyska / 2 + 1]]);
    const cesta = d3.geoPath(proj);
    // Obrys dílku: poledník l0 − 15° od jižního pólu k severnímu, pak l0 + 15° zpátky dolů.
    const body = [...Array.from({ length: 37 }, (_, k) => [l0 - 15, -90 + 5 * k]), ...Array.from({ length: 37 }, (_, k) => [l0 + 15, 90 - 5 * k])];
    const obrys = `M${body.map((b) => proj(b).map((x) => x.toFixed(2)).join(',')).join('L')}Z`;
    const staty = svet.features.map((f, k) => {
      if (!zasahuje(meze[k], l0 - 16, l0 + 16)) return '';
      const d = kratce(cesta(f));
      return d ? `<path data-id="${f.properties.id}" d="${d}" fill="${BARVY[f.properties.barva] || '#e8e2d6'}"/>` : '';
    }).join('');
    const sit = kratce(cesta(d3.geoGraticule().step([15, 15])()));
    dily.push(`<clipPath id="dil${i}"><path d="${obrys}"/></clipPath><g clip-path="url(#dil${i})"><path d="${obrys}" fill="#cfe8f7"/>`
      + `<g class="staty" stroke="#6b6b6b" stroke-width="0.08">${staty}</g><path d="${sit}" fill="none" stroke="#7fb3d5" stroke-width="0.12"/></g>`
      + `<path class="obrys" d="${obrys}" fill="none" stroke="#222" stroke-width="0.25"/>`);
  }
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Glóbus k vystřižení</title><style>
@page{size:A4 landscape;margin:0}html,body{margin:0}svg{display:block;width:297mm;height:210mm}
text{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;fill:#111}</style></head><body>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 297 210">
<text x="${x0}" y="16" font-size="7" font-weight="700">🌐 Glóbus k vystřižení</text>
<text x="${x0}" y="24" font-size="3.6">1. Vystřihni celý pás dílků po černém obrysu – na rovníku se dílky dotýkají, tam je nerozstřihni.</text>
<text x="${x0}" y="29" font-size="3.6">2. Nalep pás kolem míčku o průměru asi 8,5 cm (obvod 27 cm). Špičky dílků se sejdou na severním a jižním pólu.</text>
<text x="${x0}" y="34" font-size="3.6">Tip: dílky nejdřív nalep na rovníku a teprve potom uhlaď špičky k pólům.</text>
${dily.join('\n')}
<text x="${x0}" y="203" font-size="3" fill="#555">Mapa: Natural Earth (volné dílo) · Glóbus – atlas světa česky</text>
</svg></body></html>`;
}
