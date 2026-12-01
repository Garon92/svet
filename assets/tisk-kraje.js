// Slepá mapa krajů Česka k vybarvení (na tisk): obrysy krajů s čísly, seznam krajů a úkoly k vybarvení.
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function svgKraju(features, sirka = 760) {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  const k = Math.cos((49.8 * Math.PI) / 180);
  const proj = ([lng, lat]) => [lng * k, -lat];
  const polygony = features.map((f) => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates));
  for (const p of polygony) for (const poly of p) for (const [lng, lat] of poly[0]) { const [x, y] = proj([lng, lat]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const m = sirka / (x1 - x0);
  const vyska = (y1 - y0) * m;
  const xy = (b) => { const [x, y] = proj(b); return [((x - x0) * m).toFixed(1), ((y - y0) * m).toFixed(1)]; };
  const cesty = polygony.map((p, i) => {
    const d = p.map((poly) => poly.map((ring) => `M${ring.map((b) => xy(b).join(',')).join('L')}Z`).join('')).join('');
    // Číslo kraje do středu největšího kousku.
    const ring = p.reduce((a, b) => (b[0].length > a[0].length ? b : a))[0];
    const sx = ring.reduce((s, b) => s + b[0], 0) / ring.length;
    const sy = ring.reduce((s, b) => s + b[1], 0) / ring.length;
    const [cx, cy] = xy([sx, sy]);
    return `<path d="${d}" fill="#fff" stroke="#222" stroke-width="1.6"/><text x="${cx}" y="${cy}" font-size="18" font-weight="700" text-anchor="middle" dominant-baseline="middle">${i + 1}</text>`;
  }).join('');
  return `<svg viewBox="0 0 ${sirka} ${vyska.toFixed(0)}" width="100%" xmlns="http://www.w3.org/2000/svg">${cesty}</svg>`;
}

export function htmlKraju(features) {
  const nazvy = features.map((f, i) => `<li>${i + 1}. ${esc(f.properties.nazev || f.properties.name || f.properties.n || '')}</li>`).join('');
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Kraje Česka k vybarvení</title><style>
body{font-family:system-ui,sans-serif;margin:14mm;color:#111}h1{margin:0 0 6px;font-size:22px}ol{columns:2;font-size:14px;padding-left:18px;list-style:none}
.ukoly{font-size:14px;line-height:1.7}.jmeno{border-bottom:1px solid #999;width:60%;padding-bottom:4px;margin:10px 0}</style></head><body>
<h1>🗺️ Kraje Česka k vybarvení</h1><p class="jmeno">Jméno:</p>${svgKraju(features)}<ul style="list-style:none;padding:0">${''}</ul><ol>${nazvy}</ol>
<div class="ukoly"><strong>Úkoly:</strong><br>☐ Vybarvi modře kraj, kde bydlíš.<br>☐ Vybarvi červeně Prahu.<br>☐ Vybarvi zeleně kraje, které sousedí s Polskem.<br>
☐ Vybarvi žlutě kraj se Sněžkou.<br>☐ Napiš ke každému kraji jeho krajské město.</div><p style="font-size:11px;color:#666">Glóbus – atlas světa česky</p></body></html>`;
}

export function tiskniKraje(features) {
  const ram = document.createElement('iframe');
  ram.className = 'tisk-ramec';
  ram.setAttribute('aria-hidden', 'true');
  ram.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0';
  document.body.append(ram);
  ram.contentDocument.open();
  ram.contentDocument.write(htmlKraju(features));
  ram.contentDocument.close();
  setTimeout(() => {
    try { ram.contentWindow.print(); } catch { /* tisk nejde */ }
    setTimeout(() => ram.remove(), 60_000);
  }, 400);
  return ram;
}

/** Pracovní list: doplň hlavní města evropských států (vlajka + název, linka na odpověď, klíč na druhé straně). */
export function htmlMestEvropy(info) {
  const staty = Object.values(info).filter((s) => s.stat && s.kont === 'evropa' && s.mesta?.[0]).sort((a, b) => a.name.localeCompare(b.name, 'cs'));
  const vlajka = (s) => (s.iso2 ? `<img src="${esc(new URL(`data/vlajky/${s.iso2}.png`, location.href).href)}" alt="">` : '');
  const radky = staty.map((s) => `<li>${vlajka(s)}<span>${esc(s.name)}</span><span class="linka"></span></li>`).join('');
  const klic = staty.map((s) => `<li>${esc(s.name)} – ${esc(s.mesta[0])}</li>`).join('');
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Hlavní města Evropy</title><style>
body{font-family:system-ui,sans-serif;margin:12mm;color:#111}h1{margin:0 0 6px;font-size:22px}.jmeno{border-bottom:1px solid #999;width:60%;padding-bottom:4px;margin:8px 0 12px}
ol{columns:2;column-gap:10mm;padding-left:0;list-style:none;font-size:13px}li{display:flex;align-items:center;gap:6px;margin-bottom:7px;break-inside:avoid}
img{width:24px;height:16px;object-fit:cover;border:1px solid #ccc}.linka{flex:1;border-bottom:1px solid #999;height:14px}.klic{page-break-before:always;font-size:12px}
.klic ol{columns:3}</style></head><body><h1>🏰 Hlavní města Evropy</h1><p class="jmeno">Jméno:</p><ol>${radky}</ol>
<div class="klic"><h2>Klíč</h2><ol>${klic}</ol></div><p style="font-size:11px;color:#666">Glóbus – atlas světa česky</p></body></html>`;
}
export function tiskniMestaEvropy(info) {
  const ram = document.createElement('iframe');
  ram.className = 'tisk-ramec';
  ram.setAttribute('aria-hidden', 'true');
  ram.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0';
  document.body.append(ram);
  ram.contentDocument.open();
  ram.contentDocument.write(htmlMestEvropy(info));
  ram.contentDocument.close();
  setTimeout(() => {
    try { ram.contentWindow.print(); } catch { /* tisk nejde */ }
    setTimeout(() => ram.remove(), 60_000);
  }, 600);
  return ram;
}
