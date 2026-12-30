// Slepá mapa krajů Česka k vybarvení (na tisk): obrysy krajů s čísly, seznam krajů a úkoly k vybarvení.
import { h } from './dom.js?v=4c448ced';

// „1 milion“, „3 miliony“, „12 milionů“, „1,5 milionu“ (tisk se načítá bez dalších modulů).
const milionu = (m) => { const x = Math.round(m * 10) / 10; const t = String(x).replace('.', ','); return `${t} ${!Number.isInteger(x) ? 'milionu' : x === 1 ? 'milion' : x <= 4 ? 'miliony' : 'milionů'}`; };
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// Bod uvnitř kraje co nejdál od jeho hranic (jako polylabel): číslo nepadne mimo kraj ani do „díry“
// – Středočeský kraj obklopuje Prahu a jeho průměrný bod leží právě v Praze.
function bodUvnitr(rings) {
  // Na hledání stačí řidší obrys (rychlost na starších iPadech).
  const ridke = rings.map((r) => r.filter((_, i) => i % Math.max(1, Math.ceil(r.length / 300)) === 0));
  const vzdalenost = (px, py) => {
    let uvnitr = false;
    let min = Infinity;
    for (const r of ridke) {
      for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
        const [ax, ay] = r[i];
        const [bx, by] = r[j];
        if ((ay > py) !== (by > py) && px < ((bx - ax) * (py - ay)) / (by - ay) + ax) uvnitr = !uvnitr;
        const dx = bx - ax;
        const dy = by - ay;
        const t = dx || dy ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy))) : 0;
        min = Math.min(min, (ax + t * dx - px) ** 2 + (ay + t * dy - py) ** 2);
      }
    }
    return (uvnitr ? 1 : -1) * Math.sqrt(min);
  };
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of rings[0]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  let nej = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, d: -Infinity };
  let [rx, ry] = [(x1 - x0) / 2, (y1 - y0) / 2];
  for (let kolo = 0; kolo < 3; kolo++) {
    const [cx, cy] = [nej.x, nej.y];
    for (let i = 0; i <= 20; i++) {
      for (let j = 0; j <= 20; j++) {
        const x = cx - rx + (rx * i) / 10;
        const y = cy - ry + (ry * j) / 10;
        const d = vzdalenost(x, y);
        if (d > nej.d) nej = { x, y, d };
      }
    }
    rx /= 5;
    ry /= 5;
  }
  return [nej.x, nej.y];
}

export function svgKraju(features, sirka = 760, body = []) {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  const k = Math.cos((49.8 * Math.PI) / 180);
  const proj = ([lng, lat]) => [lng * k, -lat];
  const polygony = features.map((f) => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates));
  for (const p of polygony) for (const poly of p) for (const [lng, lat] of poly[0]) { const [x, y] = proj([lng, lat]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const m = sirka / (x1 - x0);
  const vyska = (y1 - y0) * m;
  const xy = (b) => { const [x, y] = proj(b); return [(x - x0) * m, (y - y0) * m]; };
  const cesty = polygony.map((p, i) => {
    const d = p.map((poly) => poly.map((ring) => `M${ring.map((b) => xy(b).map((v) => v.toFixed(1)).join(',')).join('L')}Z`).join('')).join('');
    // Číslo kraje do největšího kousku, tam kde je od hranic nejvíc místa.
    const poly = p.reduce((a, b) => (b[0].length > a[0].length ? b : a));
    const [cx, cy] = bodUvnitr(poly.map((ring) => ring.map(xy)));
    // evenodd: díra (Praha uvnitř Středočeského kraje) zůstane dírou a nezakryje Prahu.
    return `<path d="${d}" fill="#fff" fill-rule="evenodd" stroke="#222" stroke-width="1.6" stroke-linejoin="round"/>`
      + `<text x="${cx.toFixed(1)}" y="${cy.toFixed(1)}" font-size="18" font-weight="700" text-anchor="middle" dominant-baseline="central" `
      + `stroke="#fff" stroke-width="4" paint-order="stroke">${i + 1}</text>`;
  }).join('');
  // Krajská města (varianta k doplnění): červená tečka a písmeno vedle ní.
  const mesta = body.map(([b, znak]) => {
    const [x, y] = xy(b);
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" fill="#d22" stroke="#fff" stroke-width="1.5"/>`
      + `<text x="${(x + 8).toFixed(1)}" y="${(y - 6).toFixed(1)}" font-size="15" font-weight="800" fill="#b00" stroke="#fff" stroke-width="3.5" paint-order="stroke">${znak}</text>`;
  }).join('');
  return `<svg viewBox="0 0 ${sirka} ${vyska.toFixed(0)}" width="100%" xmlns="http://www.w3.org/2000/svg">${cesty}${mesta}</svg>`;
}

// Slepé mapy Česka k popisu: obrysy krajů šedě, vybrané čáry (řeky H077, hřbety pohoří H079) s čísly,
// řádky na jména, banka slov a řešení vzhůru nohama.
const REKY_K_POPISU = ['Labe', 'Vltava', 'Morava', 'Odra', 'Ohře', 'Dyje', 'Sázava', 'Berounka', 'Jizera', 'Svratka', 'Lužnice', 'Otava'];
const POHORI_K_POPISU = ['Krkonoše', 'Šumava', 'Krušné hory', 'Hrubý Jeseník', 'Moravskoslezské Beskydy', 'Českomoravská vrchovina', 'Jizerské hory',
  'Orlické hory', 'Bílé Karpaty', 'Brdy', 'Novohradské hory', 'České středohoří'];
function htmlKPopisu(kraje, prvky, { seznam, nadpis, titulek, barva, tloustka, cislo, pruhlednost = 1, kazdyUsek = false }) {
  const k = Math.cos((49.8 * Math.PI) / 180);
  const proj = ([lng, lat]) => [lng * k, -lat];
  const polygony = kraje.map((f) => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates));
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const p of polygony) for (const poly of p) for (const b of poly[0]) { const [x, y] = proj(b); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const sirka = 760;
  const m = sirka / (x1 - x0);
  const vyska = (y1 - y0) * m;
  const xy = (b) => { const [x, y] = proj(b); return [(x - x0) * m, (y - y0) * m]; };
  const kraj = polygony.map((p) => `<path d="${p.map((poly) => poly.map((ring) => `M${ring.map((b) => xy(b).map((v) => v.toFixed(1)).join(',')).join('L')}Z`).join('')).join('')}" fill="#fbfbf7" fill-rule="evenodd" stroke="#aaa" stroke-width="1"/>`).join('');
  const vybrane = seznam.map((n) => prvky.find((f) => f.properties.name === n)).filter(Boolean);
  const cary = (f) => (f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.coordinates);
  const uvnitr = ([x, y]) => x > 8 && x < sirka - 8 && y > 8 && y < vyska - 8;
  const kresba = vybrane.map((f) => `<path d="${cary(f).map((c) => `M${c.map((b) => xy(b).map((v) => v.toFixed(1)).join(',')).join('L')}`).join('')}" fill="none" stroke="${barva}" stroke-opacity="${pruhlednost}" stroke-width="${tloustka}" stroke-linejoin="round" stroke-linecap="round"/>`).join('');
  // Číslo doprostřed nejdelšího úseku v Česku; u pohoří s víc hřbety (Českomoravská vrchovina) na každý úsek.
  const znacka = ([x, y], i) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="10" fill="#fff" stroke="${barva}" stroke-width="2"/><text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="12.5" font-weight="800" text-anchor="middle" dominant-baseline="central" fill="${cislo}">${i + 1}</text>`;
  const cisla = vybrane.map((f, i) => {
    const useky = cary(f).map((c) => c.map(xy).filter(uvnitr)).filter((b) => b.length >= 2);
    if (!useky.length) return '';
    const vyber = kazdyUsek ? useky : [useky.reduce((a, b) => (b.length > a.length ? b : a))];
    return vyber.map((b) => znacka(b[Math.floor(b.length * 0.45)], i)).join('');
  }).join('');
  const radky = vybrane.map((f, i) => `<li><b>${i + 1}.</b> <span class="cara"></span></li>`).join('');
  const banka = [...vybrane.map((f) => f.properties.name)].sort((a, b) => a.localeCompare(b, 'cs')).join(' · ');
  const reseni = vybrane.map((f, i) => `${i + 1}. ${f.properties.name}`).join(', ');
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>${titulek}</title><style>
@page{size:A4 landscape;margin:0}*{box-sizing:border-box}html,body{margin:0}
body{font-family:system-ui,-apple-system,sans-serif;color:#111;padding:6mm;display:flex;flex-direction:column;gap:2.5mm}
.hlava{display:flex;align-items:flex-end;gap:10mm}h1{margin:0;font-size:21px;white-space:nowrap}.jmeno{flex:1;margin:0;border-bottom:1px solid #999;padding-bottom:2px;font-size:13px}
.mapa svg{display:block;width:100%;height:auto;max-height:140mm}
ol{columns:4 40mm;column-gap:6mm;margin:0;padding:0;list-style:none;font-size:13px}li{break-inside:avoid;display:flex;gap:2mm;align-items:flex-end;margin-bottom:2.5mm}
.cara{flex:1;border-bottom:1px solid #999;height:4mm}.banka{margin:0;font-size:12.5px}.reseni{margin:0;font-size:9.5px;color:#777;transform:rotate(180deg);text-align:right}
@media print and (orientation:landscape){body{height:208mm}.mapa{flex:1 1 0;min-height:0}.mapa svg{height:100%;max-height:none}}
</style></head><body>
<div class="hlava"><h1>${nadpis}</h1><p class="jmeno">Jméno:</p></div>
<div class="mapa"><svg viewBox="0 0 ${sirka} ${vyska.toFixed(0)}" width="100%" xmlns="http://www.w3.org/2000/svg">${kraj}${kresba}${cisla}</svg></div>
<ol>${radky}</ol>
<p class="banka"><strong>Nápověda – vyber ze slov:</strong> ${banka}</p>
<p class="reseni">Řešení: ${reseni}</p>
</body></html>`;
}
export const htmlRek = (kraje, reky) => htmlKPopisu(kraje, reky, {
  seznam: REKY_K_POPISU, nadpis: '🌊 Řeky Česka k popisu', titulek: 'Řeky Česka k popisu', barva: '#1c7ed6', tloustka: 2.4, cislo: '#0b4f9c',
});
export const htmlPohori = (kraje, pohori) => htmlKPopisu(kraje, pohori, {
  seznam: POHORI_K_POPISU, nadpis: '⛰️ Pohoří Česka k popisu', titulek: 'Pohoří Česka k popisu', barva: '#a0522d', tloustka: 7, cislo: '#6b3410', pruhlednost: 0.7, kazdyUsek: true,
});

// Stránka k tisku: A4 na šířku, mapa co největší (prohlížeč nepřidá vlastní okraj ani záhlaví, odsazení 6 mm
// je naše). Strop výšky mapy drží všechno na jedné stránce, i když prohlížeč vyhodnotí tisk jako na výšku
// (Chromium to dělá ještě před @page) – na výšku (starší Safari) je mapa přes celou šířku.
export function htmlKraju(features, { mesta = [] } = {}) {
  const nazvy = features.map((f, i) => `<li><b>${i + 1}.</b> ${esc(f.properties.nazev || f.properties.name || f.properties.n || '')}</li>`).join('');
  // Varianta s krajskými městy (H078): písmena u teček a řádky na doplnění jmen.
  const znaky = mesta.map((m, i) => [m.geometry.coordinates, String.fromCharCode(65 + i)]);
  const doplnit = znaky.length ? `<ol class="doplnit">${znaky.map(([, z]) => `<li><b>${z}</b> <span class="cara"></span></li>`).join('')}</ol>` : '';
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Kraje Česka k vybarvení</title><style>
@page{size:A4 landscape;margin:0}
*{box-sizing:border-box}html,body{margin:0}
body{font-family:system-ui,-apple-system,sans-serif;color:#111;padding:6mm;display:flex;flex-direction:column;gap:2.5mm}
.hlava{display:flex;align-items:flex-end;gap:10mm}h1{margin:0;font-size:21px;white-space:nowrap}
.jmeno{flex:1;margin:0;border-bottom:1px solid #999;padding-bottom:2px;font-size:13px}
.mapa svg{display:block;width:100%;height:auto;max-height:150mm}
.pata{display:grid;grid-template-columns:3fr 2fr;gap:8mm;font-size:12px;line-height:1.35}
.pata ol{columns:3 40mm;column-gap:5mm;margin:0;padding:0;list-style:none}.pata li{break-inside:avoid}.ukoly{margin:0}
.zdroj{margin:0;font-size:9px;color:#777}
.doplnit{columns:4 38mm;column-gap:5mm;margin:0;padding:0;list-style:none;font-size:12px}.doplnit li{break-inside:avoid;display:flex;gap:2mm;align-items:flex-end;margin-bottom:2mm}
.doplnit .cara{flex:1;border-bottom:1px solid #999;height:4mm}
@media print and (orientation:landscape){body{height:208mm}.mapa{flex:1 1 0;min-height:0}.mapa svg{height:100%;max-height:none}}
</style></head><body>
<div class="hlava"><h1>🗺️ ${znaky.length ? 'Kraje a krajská města' : 'Kraje Česka k vybarvení'}</h1><p class="jmeno">Jméno:</p></div>
<div class="mapa">${svgKraju(features, 760, znaky)}</div>
${doplnit}
<div class="pata"><ol>${nazvy}</ol><p class="ukoly"><strong>Úkoly:</strong><br>☐ Vybarvi modře kraj, kde bydlíš.<br>☐ Vybarvi červeně Prahu.<br>
☐ Vybarvi zeleně kraje, které sousedí s Polskem.<br>☐ Vybarvi žlutě kraj se Sněžkou.<br>☐ ${znaky.length ? 'Napiš ke každému písmenu jméno krajského města.' : 'Napiš ke každému kraji jeho krajské město.'}</p></div>
<p class="zdroj">Glóbus – atlas světa česky · hranice krajů © přispěvatelé OpenStreetMap</p></body></html>`;
}

export function tiskniKraje(features, volby = {}) {
  const ram = document.createElement('iframe');
  ram.className = 'tisk-ramec';
  ram.setAttribute('aria-hidden', 'true');
  ram.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0';
  document.body.append(ram);
  ram.contentDocument.open();
  ram.contentDocument.write(htmlKraju(features, volby));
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
// Referát o státě (J097): A4 s vlajkou a základními údaji z glóbu, k tomu místa na vlastní poznámky a obrázek.
const SVETADILY_REFERAT = { evropa: 'Evropa', asie: 'Asie', afrika: 'Afrika', severni_amerika: 'Severní Amerika', jizni_amerika: 'Jižní Amerika', oceanie: 'Austrálie a Oceánie' };
export function htmlReferatu(s, info = {}) {
  const e = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const cislo = new Intl.NumberFormat('cs-CZ');
  const naKm2 = (v) => (v < 10 ? Math.round(v * 10) / 10 : Math.round(v)); // malé státy s desetinou (Vatikán 0,4 km²)
  const radek = (popis, hodnota) => (hodnota ? `<tr><th>${popis}</th><td>${e(hodnota)}</td></tr>` : '');
  const sousede = (s.sousede || []).map((id) => info[id]?.name).filter(Boolean);
  const lidi = s.obyvatel ? (s.obyvatel >= 1e6 ? `asi ${milionu(s.obyvatel / 1e6)}` : `asi ${cislo.format(Math.round(s.obyvatel / 1000) * 1000)}`) : '';
  const misto = (popis, vyska) => `<div class="pole" style="min-height:${vyska}mm"><b>${popis}</b></div>`;
  // Kontrola před přednesem a hodnocení hvězdičkami – dítě samo i učitel/ka (J098).
  const KONTROLA = ['kde stát leží (ukážu ho na mapě)', 'hlavní město a vlajku', 'kolik tam žije lidí a jakou mluví řečí', 'aspoň jednu zajímavost', 'obrázek nebo mapu'];
  const hodnoceni = `<div class="hodnoceni"><b>✅ Před přednesem si zkontroluj – v referátu mám:</b><ul>${KONTROLA.map((t) => `<li>☐ ${t}</li>`).join('')}</ul>
<table class="hodnoceni-tabulka"><tr><th>Hodnocení</th><th>Já</th><th>Učitel/ka</th></tr>${['Obsah', 'Přednes', 'Obrázek'].map((t) => `<tr><th>${t}</th><td class="hvezdy">☆☆☆☆☆</td><td class="hvezdy">☆☆☆☆☆</td></tr>`).join('')}</table></div>`;
  const vlajka = s.iso2 ? `<img class="vlajka" src="${e(new URL(`data/vlajky/${s.iso2}.png`, location.href).href)}" alt="">` : '';
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Referát – ${e(s.name)}</title><style>
@page{size:A4;margin:12mm}body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;margin:0;color:#111}
.hlava{display:flex;align-items:center;gap:6mm;margin-bottom:4mm}h1{font-size:26px;margin:0}.vlajka{height:22mm;border:1px solid #999}
table{border-collapse:collapse;width:100%;font-size:14px;margin-bottom:4mm}th{text-align:left;width:38%;padding:1.5mm 2mm;background:#f0f0f0;border:1px solid #ccc}
td{padding:1.5mm 2mm;border:1px solid #ccc}.pole{border:1.5px dashed #777;border-radius:3mm;padding:2mm 3mm;margin-bottom:3mm;font-size:14px}
.pata{font-size:11px;color:#777}
.hodnoceni{display:grid;grid-template-columns:1.25fr 1fr;gap:2mm 5mm;align-items:start;border:1.5px solid #999;border-radius:3mm;padding:2mm 3mm;margin-bottom:3mm;font-size:13px}
.hodnoceni b{grid-column:1/-1}.hodnoceni ul{list-style:none;margin:0;padding:0;line-height:1.65}.hodnoceni-tabulka{margin:0;font-size:13px}.hodnoceni-tabulka th{width:auto}
.hvezdy{font-size:17px;letter-spacing:1px;white-space:nowrap;text-align:center}</style></head><body>
<div class="hlava">${vlajka}<h1>📝 Můj referát: ${e(s.name)}</h1></div>
<table>${radek('Hlavní město', s.mesta?.[0])}${radek('Světadíl', SVETADILY_REFERAT[s.kont])}${radek('Počet obyvatel', lidi)}${radek('Rozloha', s.rozloha ? `${cislo.format(naKm2(s.rozloha))} km²` : '')}${radek('Jazyky', (s.jazyky || []).slice(0, 3).join(', '))}${radek('Měna', (s.meny || [])[0])}${radek('Sousedé', sousede.slice(0, 8).join(', ') || (s.stat ? 'po souši nesousedí s nikým' : ''))}${radek('Nejvyšší hora', s.vrchol?.nazev ? `${s.vrchol.nazev}${s.vrchol.vyska ? ` (${cislo.format(s.vrchol.vyska)} m)` : ''}` : '')}</table>
${misto('Co mě na tomhle státě nejvíc zaujalo:', 28)}${misto('Typické jídlo, zvíře nebo slavné místo:', 22)}${misto('🖍️ Nakresli mapu státu nebo obrázek:', 52)}
${hodnoceni}
<p class="pata">Údaje z glóbu „Glóbus – atlas světa česky“ · doplň je z knížky nebo z internetu</p></body></html>`;
}
export function tiskniReferat(s, info) {
  const ram = document.createElement('iframe');
  ram.className = 'tisk-ramec';
  ram.setAttribute('aria-hidden', 'true');
  ram.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0';
  document.body.append(ram);
  ram.contentDocument.open();
  ram.contentDocument.write(htmlReferatu(s, info));
  ram.contentDocument.close();
  setTimeout(() => {
    try { ram.contentWindow.print(); } catch { /* tisk nejde */ }
    setTimeout(() => ram.remove(), 60_000);
  }, 800);
  return ram;
}

// Omalovánka státu (E092): velký obrys k vybarvení. Bere se hlavní pevnina a ostrovy poblíž – zámořská území
// (Francouzská Guyana, Réunion) se vynechají. Přes 180. poledník (Rusko, Fidži) se délky posunou, ať stát není rozpůlený.
// hlavni = { nazev, bod: [délka, šířka] } – tečka hlavního města.
export function svgObrysuStatu(geometry, { hlavni = null, sirka = 1000, hmatova = false } = {}) {
  const polygony = geometry?.type === 'Polygon' ? [geometry.coordinates] : geometry?.type === 'MultiPolygon' ? geometry.coordinates : [];
  if (!polygony.length) return '';
  // Bez Math.min(...pole) – obrys Ruska má desítky tisíc bodů a Safari tolik argumentů nevezme.
  const ramecek = (r) => r.reduce((a, [x, y]) => [Math.min(a[0], x), Math.min(a[1], y), Math.max(a[2], x), Math.max(a[3], y)], [Infinity, Infinity, -Infinity, -Infinity]);
  const vse = polygony.map((p) => ramecek(p[0])).reduce((a, b) => [Math.min(a[0], b[0]), 0, Math.max(a[2], b[2]), 0]);
  const pres = vse[2] - vse[0] > 180;
  const posun = (b) => [pres && b[0] < 0 ? b[0] + 360 : b[0], b[1]];
  const casti = polygony.map((p) => {
    const kruhy = p.map((r) => r.map(posun));
    const r0 = kruhy[0];
    let s = 0;
    for (let i = 0, j = r0.length - 1; i < r0.length; j = i, i += 1) s += (r0[j][0] + r0[i][0]) * (r0[j][1] - r0[i][1]);
    return { kruhy, plocha: Math.abs(s) / 2, box: ramecek(r0) };
  }).sort((a, b) => b.plocha - a.plocha);
  // Největší kus a k němu všechno, co leží blíž než polovina jeho velikosti (aspoň 3°) – i řetězem ostrovů (Indonésie).
  const prvni = casti[0];
  const dosah = Math.max(3, 0.5 * Math.max(prvni.box[2] - prvni.box[0], prvni.box[3] - prvni.box[1]));
  const vzdal = (a, b) => Math.hypot(Math.max(0, a[0] - b[2], b[0] - a[2]), Math.max(0, a[1] - b[3], b[1] - a[3]));
  const vybrane = new Set([prvni]);
  let box = [...prvni.box];
  for (let zmena = true; zmena;) {
    zmena = false;
    for (const c of casti) {
      if (vybrane.has(c) || vzdal(c.box, box) > dosah) continue;
      vybrane.add(c);
      box = [Math.min(box[0], c.box[0]), Math.min(box[1], c.box[1]), Math.max(box[2], c.box[2]), Math.max(box[3], c.box[3])];
      zmena = true;
    }
  }
  // Jednoduchá projekce: délky zkrácené kosinem střední šířky, ať stát není rozplácnutý.
  const kos = Math.cos(((box[1] + box[3]) / 2) * Math.PI / 180);
  const w = Math.max((box[2] - box[0]) * kos, 1e-6);
  const v = Math.max(box[3] - box[1], 1e-6);
  const okraj = 20;
  const meritko = (sirka - 2 * okraj) / Math.max(w, v);
  const W = Math.round(w * meritko + 2 * okraj);
  const H = Math.round(v * meritko + 2 * okraj);
  const bod = ([x, y]) => [okraj + (x - box[0]) * kos * meritko, okraj + (box[3] - y) * meritko];
  let d = '';
  for (const c of vybrane) {
    for (const r of c.kruhy) {
      let kus = '';
      let posledni = '';
      for (const b of r) {
        const [x, y] = bod(b);
        const t = `${x.toFixed(1)} ${y.toFixed(1)}`;
        if (t !== posledni) { kus += `${kus ? 'L' : 'M'}${t}`; posledni = t; }
      }
      if (kus) d += `${kus}Z`;
    }
  }
  let mesto = '';
  if (hlavni?.bod) {
    const [hx, hy] = posun(hlavni.bod);
    if (hx >= box[0] - 1 && hx <= box[2] + 1 && hy >= box[1] - 1 && hy <= box[3] + 1) {
      const [x, y] = bod([hx, hy]);
      const vlevo = x > W * 0.65;
      mesto = hmatova ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="22" fill="#000"/>` : `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9" fill="#111"/><text class="mesto" x="${(x + (vlevo ? -16 : 16)).toFixed(1)}" y="${(y + 10).toFixed(1)}" text-anchor="${vlevo ? 'end' : 'start'}">${esc(hlavni.nazev)}</text>`;
    }
  }
  return `<svg class="obrys" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" data-rozsah="${box.map((x) => x.toFixed(1)).join(' ')}">`
    + (hmatova ? `<path d="${d}" fill="none" fill-rule="evenodd" stroke="#000" stroke-width="12" stroke-linejoin="round"/>`
      : `<path d="${d}" fill="#fff" fill-rule="evenodd" stroke="#111" stroke-width="4" stroke-linejoin="round"/>`) + `${mesto}</svg>`;
}
export function htmlOmalovanky(s, geometry, hlavni = null) {
  const vlajka = s.iso2 ? `<img class="predloha" src="${esc(new URL(`data/vlajky/${s.iso2}.png`, location.href).href)}" alt="">` : '';
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Omalovánka – ${esc(s.name)}</title><style>
@page{size:A4;margin:12mm}body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;margin:0;color:#111}
h1{font-size:26px;margin:0 0 3mm}.obrys{display:block;width:100%;height:auto;max-height:165mm;margin:0 auto 5mm}
.obrys .mesto{font:600 30px system-ui,sans-serif;paint-order:stroke;stroke:#fff;stroke-width:8px}
.spodek{display:flex;gap:10mm;align-items:flex-start;font-size:15px}.vlajka-pole{width:60mm;height:40mm;border:2px solid #111;margin:2mm 0}
.predloha{height:12mm;border:1px solid #999;vertical-align:middle}ol{margin:1mm 0 0;padding-left:5mm;line-height:1.7}
.pata{font-size:11px;color:#777;margin-top:4mm}</style></head><body>
<h1>🖍️ Vybarvi: ${esc(s.name)}</h1>
${svgObrysuStatu(geometry, { hlavni })}
<div class="spodek"><div><b>Vlajka k vybarvení</b><div class="vlajka-pole"></div>${vlajka ? `<small>Předloha: ${vlajka}</small>` : ''}</div>
<div><b>Úkoly</b><ol><li>Vybarvi stát.</li>${hlavni ? `<li>Tečka je hlavní město ${esc(hlavni.nazev)} – obtáhni ji.</li>` : ''}<li>Nakresli do mapy zvíře nebo stavbu, která tam je.</li><li>Vybarvi vlajku podle předlohy.</li></ol></div></div>
<p class="pata">Glóbus – atlas světa česky · obrys státu podle Natural Earth</p></body></html>`;
}

// Hmatová mapa (C096): obrys státu jen silnou černou čarou bez výplně a velká tečka hlavního města – pro tisk
// na reliéfní (mikrokapslový) papír, ze kterého čáry vystoupí a dají se nahmatat. Nápisy jsou pro průvodce.
export function htmlHmatoveMapy(s, geometry, hlavni = null) {
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Hmatová mapa – ${esc(s.name)}</title><style>
@page{size:A4;margin:10mm}body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;margin:0;color:#8a8a8a}
h1{font-size:34px;margin:0 0 4mm}.obrys{display:block;width:100%;height:auto;max-height:215mm;margin:0 auto 4mm}
p{font-size:16px;margin:0 0 2mm}.pata{font-size:11px;margin-top:3mm}</style></head><body>
<h1>${esc(s.name)}</h1>
${svgObrysuStatu(geometry, { hlavni, hmatova: true })}
<p>Čára je hranice státu${hlavni ? `, velká tečka je hlavní město ${esc(hlavni.nazev)}` : ''}.</p>
<p class="pata">Tiskněte na reliéfní (mikrokapslový) papír a pak ho nahřejte – vystoupí jen černé čáry, šedý text zůstane rovný. Glóbus – atlas světa česky · obrys podle Natural Earth</p></body></html>`;
}

// Slepá mapa kraje (J056): obrys kraje s tečkou krajského města a úkoly k dokreslení (řeky, hory, města).
export function htmlSlepeMapyKraje(nazev, geometry, mesto = null) {
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Slepá mapa – ${esc(nazev)}</title><style>
@page{size:A4;margin:12mm}body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;margin:0;color:#111}
h1{font-size:24px;margin:0 0 3mm}.obrys{display:block;width:100%;height:auto;max-height:175mm;margin:0 auto 5mm}
.obrys .mesto{font:600 30px system-ui,sans-serif;paint-order:stroke;stroke:#fff;stroke-width:8px}
ol{margin:1mm 0 0;padding-left:5mm;line-height:1.8;font-size:15px}.pata{font-size:11px;color:#777;margin-top:4mm}</style></head><body>
<h1>🗺️ Slepá mapa: ${esc(nazev)}</h1>
${svgObrysuStatu(geometry, { hlavni: mesto })}
<b>Úkoly</b><ol><li>Zakresli modře největší řeku kraje.</li><li>Najdi a zakresli nejvyšší horu nebo pohoří.</li>
${mesto ? `<li>Tečka je krajské město ${esc(mesto.nazev)}. Dopiš další tři města, která v kraji znáš.</li>` : '<li>Dopiš tři města, která v kraji znáš.</li>'}
<li>Nakresli, čím je kraj známý – hrad, zvíře, výrobek nebo jídlo.</li></ol>
<p class="pata">Glóbus – atlas světa česky · obrys kraje z mapy glóbu</p></body></html>`;
}

// Kostka se světadíly (J044): síť krychle (kříž 3 × 4 stěny) s chlopněmi na lepení. Řezat po plných čarách,
// ohýbat po čárkovaných. Šest stěn = šest obydlených světadílů. Rozměry v milimetrech (stěna 48 mm).
// Závod po Evropě (J045): hrací plán k tisku – mapa Evropy a okruh 24 hlavních měst z Prahy kolem Evropy zpátky
// do Prahy. Hází se kostkou; na městě hráč řekne, ve kterém státě leží (řešení je dole pro rodiče).
const ZAVOD = ['CZE', 'AUT', 'HUN', 'SRB', 'BGR', 'GRC', 'ALB', 'ITA', 'CHE', 'FRA', 'ESP', 'PRT', 'GBR', 'IRL', 'NLD', 'DNK', 'NOR', 'SWE', 'FIN', 'EST', 'LVA', 'LTU', 'POL', 'DEU'];
const ZAVOD_POLE = {
  AUT: ['🎡', 'Vídeň: svezeš se na obřím kole v Prátru – házíš znovu.'],
  GRC: ['🏛️', 'Athény: prohlížíš si Akropoli – jedno kolo stojíš.'],
  ITA: ['🍕', 'Řím: pizza na posilněnou – házíš znovu.'],
  FRA: ['🚄', 'Paříž: rychlovlak – posuň se o 2 políčka dopředu.'],
  GBR: ['🚇', 'Londýn: metro – posuň se o 1 políčko dopředu.'],
  NOR: ['❄️', 'Oslo: zasněžená silnice – vrať se o 2 políčka.'],
  FIN: ['🧖', 'Helsinky: sauna – jedno kolo odpočíváš.'],
  POL: ['🥟', 'Varšava: pirohy k obědu – házíš znovu.'],
};
export function htmlZavoduEvropou(staty, mesta, info = {}) {
  const [W0, S0, E0, N0] = [-25, 34, 45, 71.5];
  const kos = Math.cos((52 * Math.PI) / 180);
  const sirka = 1000;
  const meritko = sirka / ((E0 - W0) * kos);
  const vyska = Math.round((N0 - S0) * meritko);
  const bod = ([x, y]) => [(x - W0) * kos * meritko, (N0 - y) * meritko];
  let d = '';
  for (const f of staty.features || []) {
    const g = f.geometry;
    const polygony = g?.type === 'Polygon' ? [g.coordinates] : g?.type === 'MultiPolygon' ? g.coordinates : [];
    for (const p of polygony) {
      for (const r of p) {
        if (!r.some(([x, y]) => x > W0 - 5 && x < E0 + 5 && y > S0 - 5 && y < N0 + 5)) continue;
        d += `${r.map((b, i) => `${i ? 'L' : 'M'}${bod(b).map((v) => v.toFixed(1)).join(' ')}`).join('')}Z`;
      }
    }
  }
  const hl = new Map((mesta.features || []).filter((f) => f.properties.typ === 'hl').map((f) => [f.properties.id, f]));
  // Blízká města (Helsinky–Tallinn, Vídeň–Budapešť) se na plánu trochu rozestoupí, ať se políčka nepřekrývají.
  const POSUN = { FIN: [8, -16], EST: [8, 14], AUT: [-10, -6], HUN: [10, 8] };
  const pole = ZAVOD.map((id) => ({ id, f: hl.get(id) })).filter((x) => x.f).map((x, i) => {
    const [px, py] = bod(x.f.geometry.coordinates);
    const [dx, dy] = POSUN[x.id] || [0, 0];
    return { ...x, i: i + 1, xy: [px + dx, py + dy] };
  });
  const okruh = [...pole, pole[0]].map((x) => x.xy.map((v) => v.toFixed(1)).join(',')).join(' ');
  const kruhy = pole.map((x) => {
    const [cx, cy] = x.xy;
    const zvlastni = ZAVOD_POLE[x.id];
    const vlevo = cx > sirka * 0.72 || ['PRT', 'IRL', 'NOR'].includes(x.id);
    return `<g class="pole${zvlastni ? ' zvlastni' : ''}"><circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="15"/>`
      + `<text class="cislo" x="${cx.toFixed(1)}" y="${(cy + 5).toFixed(1)}">${x.i === 1 ? '★' : x.i}</text>`
      + `<text class="mesto" x="${(cx + (vlevo ? -20 : 20)).toFixed(1)}" y="${(cy + 5).toFixed(1)}" text-anchor="${vlevo ? 'end' : 'start'}">${esc(x.f.properties.name)}${zvlastni ? ` ${zvlastni[0]}` : ''}</text></g>`;
  }).join('');
  const zvlastni = pole.filter((x) => ZAVOD_POLE[x.id]).map((x) => `<li>${ZAVOD_POLE[x.id][0]} <b>${x.i}.</b> ${esc(ZAVOD_POLE[x.id][1])}</li>`).join('');
  const reseni = pole.map((x) => `${x.i}. ${esc(x.f.properties.name)} – ${esc(info[x.id]?.name || x.id)}`).join(' · ');
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Závod po Evropě – desková hra</title><style>
@page{size:A4 landscape;margin:8mm}body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;margin:0;color:#1d2b36}
h1{font-size:22px;margin:0 0 2mm}.plan{display:block;width:100%;height:auto;max-height:150mm;border:2px solid #1d2b36;border-radius:4mm;background:#dbeefa}
.plan .zeme{fill:#f3ecd7;stroke:#b9a98a;stroke-width:1}.plan .okruh{fill:none;stroke:#d9480f;stroke-width:5;stroke-dasharray:2 9;stroke-linecap:round}
.plan circle{fill:#fff;stroke:#1d2b36;stroke-width:3}.plan .zvlastni circle{fill:#ffe066}.plan .cislo{font:700 15px system-ui,sans-serif;text-anchor:middle}
.plan .mesto{font:600 15px system-ui,sans-serif;paint-order:stroke;stroke:#fff;stroke-width:5px}
.spodek{display:flex;gap:8mm;font-size:12.5px;margin-top:2mm}.spodek ul{margin:1mm 0 0;padding-left:5mm}.spodek li{margin:0.6mm 0}
.reseni{font-size:9.5px;color:#666;margin-top:2mm}</style></head><body>
<h1>🎲 Závod po Evropě</h1>
<svg class="plan" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${sirka} ${vyska}"><path class="zeme" d="${d}" fill-rule="evenodd"/>
<polyline class="okruh" points="${okruh}"/>${kruhy}</svg>
<div class="spodek"><div><b>Pravidla (2–4 hráči, kostka, knoflíky jako figurky)</b><ul>
<li>Všichni začínají v Praze (★). Házíte kostkou a postupujete po městech podle čísel.</li>
<li>Když stoupneš na město, řekni, ve kterém státě leží. Když to víš, dostaneš bod.</li>
<li>Žlutá políčka jsou zvláštní – podívej se do seznamu vpravo.</li>
<li>Kdo se první vrátí do Prahy, vyhrává. Pak se sečtou body za státy.</li></ul></div>
<div><b>Zvláštní políčka</b><ul>${zvlastni}</ul></div></div>
<p class="reseni">Řešení pro rodiče: ${reseni}.</p>
<p class="reseni">Glóbus – atlas světa česky · mapa podle Natural Earth</p></body></html>`;
}

export function htmlKostkySvetadilu() {
  const a = 48;
  const t = 8;
  const STENY = [
    [1, 0, 'Evropa', '🏰', 'Česko · Francie · Itálie', '#ffe8a3'],
    [0, 1, 'Asie', '🐼', 'Čína · Japonsko · Indie', '#ffc9c9'],
    [1, 1, 'Afrika', '🦁', 'Egypt · Keňa · Maroko', '#ffd8a8'],
    [2, 1, 'Severní Amerika', '🗽', 'USA · Kanada · Mexiko', '#b2f2bb'],
    [1, 2, 'Jižní Amerika', '🦜', 'Brazílie · Peru · Chile', '#a5d8ff'],
    [1, 3, 'Austrálie a Oceánie', '🦘', 'Austrálie · Nový Zéland', '#d0bfff'],
  ];
  // Chlopně: stěna-strana (sedm hran, které se k sobě lepí).
  const CHLOPNE = new Set(['1-top', '1-bottom', '1-left', '3-top', '3-bottom', '3-right', '5-bottom']);
  const hrany = [];
  STENY.forEach(([c, r], i) => {
    const x = t + c * a;
    const y = r * a;
    hrany.push([i, 'top', x, y, x + a, y], [i, 'bottom', x, y + a, x + a, y + a], [i, 'left', x, y, x, y + a], [i, 'right', x + a, y, x + a, y + a]);
  });
  const klic = (hr) => hr.slice(2).join(',');
  const pocet = new Map();
  for (const hr of hrany) pocet.set(klic(hr), (pocet.get(klic(hr)) || 0) + 1);
  let chlopne = '';
  let cary = '';
  const hotove = new Set();
  for (const hr of hrany) {
    const k = klic(hr);
    if (hotove.has(k)) continue;
    hotove.add(k);
    const [i, strana, x1, y1, x2, y2] = hr;
    const chlopen = CHLOPNE.has(`${i}-${strana}`);
    cary += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${pocet.get(k) > 1 || chlopen ? 'ohyb' : 'rez'}"/>`;
    if (chlopen) {
      const [dx, dy] = { top: [0, -t], bottom: [0, t], left: [-t, 0], right: [t, 0] }[strana];
      const [px, py] = x1 === x2 ? [0, 3] : [3, 0];
      const body = [[x1, y1], [x1 + dx + px, y1 + dy + py], [x2 + dx - px, y2 + dy - py], [x2, y2]];
      chlopne += `<polygon points="${body.map((b) => b.join(',')).join(' ')}" class="chlopen"/>`;
    }
  }
  const steny = STENY.map(([c, r, nazev, ikona, priklady, barva]) => {
    const x = t + c * a;
    const y = r * a;
    const radky = nazev.length > 14 ? [nazev.slice(0, nazev.indexOf(' ')), nazev.slice(nazev.indexOf(' ') + 1)] : [nazev];
    return `<g class="stena"><rect x="${x}" y="${y}" width="${a}" height="${a}" fill="${barva}"/>`
      + `<text x="${x + a / 2}" y="${y + 22}" class="ikona">${ikona}</text>`
      + radky.map((rd, j) => `<text x="${x + a / 2}" y="${y + (radky.length > 1 ? 31 : 34) + j * 5}" class="nazev">${esc(rd)}</text>`).join('')
      + `<text x="${x + a / 2}" y="${y + 43}" class="priklady">${esc(priklady)}</text></g>`;
  }).join('');
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Kostka se světadíly</title><style>
@page{size:A4;margin:10mm}body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;margin:0;color:#111}
h1{font-size:22px;margin:0 0 2mm}.sit{display:block;margin:0 auto}.rez{stroke:#111;stroke-width:0.5}.ohyb{stroke:#555;stroke-width:0.35;stroke-dasharray:1.6 1.2}
.chlopen{fill:#e9ecef;stroke:#111;stroke-width:0.5}.ikona{font-size:17px;text-anchor:middle}.nazev{font-size:4.4px;font-weight:700;text-anchor:middle}
.priklady{font-size:2.9px;text-anchor:middle;fill:#333}p,li{font-size:13px;line-height:1.5;margin:1mm 0}ul{margin:2mm 0 0;padding-left:5mm}</style></head><body>
<h1>🎲 Kostka se světadíly</h1>
<svg class="sit" xmlns="http://www.w3.org/2000/svg" width="${3 * a + 2 * t}mm" height="${4 * a + t}mm" viewBox="0 0 ${3 * a + 2 * t} ${4 * a + t}">${chlopne}${steny}${cary}</svg>
<ul><li>✂️ Vystřihni po plných čarách, ohni po čárkovaných a šedé chlopně potři lepidlem.</li>
<li>🎲 Hra: hoď kostkou a do deseti vteřin řekni stát, město nebo zvíře ze světadílu, který padl. Kdo nic neví, předá kostku dál.</li>
<li>🌍 Antarktida na kostku nevyšla – tam žádný stát není, jen vědecké stanice a tučňáci.</li></ul>
<p style="font-size:11px;color:#777">Glóbus – atlas světa česky</p></body></html>`;
}

// Plakát Sluneční soustava (J039): osm planet od Slunce, velikost kroužku podle odmocniny skutečné velikosti
// (jinak by Merkur byl tečka a Jupiter se nevešel). Bez počtů měsíců – ty se s novými objevy mění.
const PLANETY_PLAKAT = [
  ['Merkur', 2440, '#b5a49a', 'Je nejblíž Slunci. Rok na něm trvá jen 88 dní.'],
  ['Venuše', 6052, '#e8c27a', 'Nejteplejší planeta – 464 °C. Den je na ní delší než rok.'],
  ['Země', 6371, '#4c8bf5', 'Náš domov. Jediná planeta, o které víme, že na ní je život.'],
  ['Mars', 3390, '#d0623d', 'Rudá planeta. Je na ní nejvyšší sopka – Olympus Mons.'],
  ['Jupiter', 69911, '#d9a36f', 'Největší planeta. Velká rudá skvrna je bouře větší než Země.'],
  ['Saturn', 58232, '#e3cf8f', 'Má nádherné prstence z ledu a kamení.'],
  ['Uran', 25362, '#8fd3e0', 'Obíhá Slunce vleže na boku.'],
  ['Neptun', 24622, '#4f6fd8', 'Nejdál od Slunce. Fouká na něm nejsilnější vítr – přes 2 000 km/h.'],
];
export function htmlPlakatuSoustavy() {
  const max = Math.sqrt(69911);
  let x = 70;
  const kruhy = [];
  for (const [nazev, r, barva, fakt] of PLANETY_PLAKAT) {
    const polomer = Math.max(7, (Math.sqrt(r) / max) * 58);
    // Místo pro popisek pod malou planetou (aspoň 32 px na každou stranu) a pro prstenec Saturnu.
    const sirka = nazev === 'Saturn' ? polomer * 1.8 : Math.max(polomer, 32);
    const cx = x + sirka;
    kruhy.push(`<g class="planeta"><circle cx="${cx.toFixed(1)}" cy="130" r="${polomer.toFixed(1)}" fill="${barva}" stroke="#333" stroke-width="0.8"/>`
      + (nazev === 'Saturn' ? `<ellipse cx="${cx.toFixed(1)}" cy="130" rx="${(polomer * 1.8).toFixed(1)}" ry="${(polomer * 0.45).toFixed(1)}" fill="none" stroke="#a98d4f" stroke-width="3"/>` : '')
      + `<text x="${cx.toFixed(1)}" y="${(130 + polomer + 18).toFixed(1)}" class="nazev">${esc(nazev)}</text></g>`);
    x = cx + sirka + 14;
  }
  const fakta = PLANETY_PLAKAT.map(([nazev, , barva, fakt]) => `<li><span class="tecka" style="background:${barva}"></span><b>${esc(nazev)}</b> – ${esc(fakt)}</li>`).join('');
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Sluneční soustava – plakát</title><style>
@page{size:A4 landscape;margin:10mm}body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;margin:0;color:#111}
h1{font-size:28px;margin:0 0 2mm}.uvod{margin:0 0 3mm;color:#444}.soustava{display:block;width:100%;height:auto}
.nazev{font-size:13px;font-weight:700;text-anchor:middle}ul{columns:2;column-gap:10mm;margin:3mm 0 0;padding:0;list-style:none;font-size:13px;line-height:1.5}
li{break-inside:avoid;margin-bottom:1.5mm}.tecka{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:5px;border:1px solid #555}
.pata{font-size:11px;color:#777;margin-top:3mm}</style></head><body>
<h1>☀️ Sluneční soustava</h1>
<p class="uvod">Osm planet obíhá kolem Slunce. Kroužky ukazují, která planeta je větší a která menší. Vzdálenosti jsou ale obrovské: kdyby byla Země kulička velká 1 cm, Slunce by měřilo přes metr a stálo by 117 metrů daleko – a Neptun by byl až 3,5 km od něj.</p>
<svg class="soustava" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.ceil(x + 10)} 230">
<circle cx="-150" cy="130" r="200" fill="#ffcc33" stroke="#e09b00" stroke-width="2"/><text x="20" y="40" class="nazev" style="text-anchor:start">Slunce</text>
${kruhy.join('')}</svg>
<ul>${fakta}</ul>
<p class="pata">Glóbus – atlas světa česky · velikosti planet jsou zmenšené, Slunce je ještě mnohem větší</p></body></html>`;
}

// Časová osa dějin Česka k tisku (J040): od Sámovy říše po Evropskou unii – svislá osa na jednu stranu A4,
// barva podle období. „asi“ = rok je přibližný.
const DEJINY_CESKA = [
  ['623', 'asi', '👑', 'Kupec Sámo založil první známý svaz slovanských kmenů – Sámovu říši.', 'stredovek'],
  ['833', 'asi', '🏰', 'Vznikla Velká Morava.', 'stredovek'],
  ['863', '', '📜', 'Na Velkou Moravu přišli Cyril a Metoděj a přinesli písmo hlaholici.', 'stredovek'],
  ['880', 'asi', '🏯', 'Kníže Bořivoj založil Pražský hrad.', 'stredovek'],
  ['935', '', '⚔️', 'Byl zavražděn kníže Václav – dnes svatý Václav, patron Česka.', 'stredovek'],
  ['1212', '', '📜', 'Zlatá bula sicilská potvrdila českým vládcům královský titul.', 'stredovek'],
  ['1278', '', '🛡️', 'Král Přemysl Otakar II. padl v bitvě na Moravském poli.', 'stredovek'],
  ['1306', '', '👑', 'Zavražděním Václava III. vymřeli Přemyslovci po meči.', 'stredovek'],
  ['1348', '', '🎓', 'Karel IV. založil v Praze univerzitu – nejstarší ve střední Evropě.', 'stredovek'],
  ['1357', '', '🌉', 'Začala stavba Karlova mostu.', 'stredovek'],
  ['1415', '', '🔥', 'V Kostnici upálili mistra Jana Husa.', 'stredovek'],
  ['1419', '', '⚔️', 'Začaly husitské války.', 'stredovek'],
  ['1526', '', '👑', 'Českým králem se stal Ferdinand I. Habsburský – Habsburkové pak u nás vládli skoro 400 let.', 'novovek'],
  ['1620', '', '⚔️', 'Bitva na Bílé hoře.', 'novovek'],
  ['1648', '', '🕊️', 'Skončila třicetiletá válka.', 'novovek'],
  ['1658', '', '📚', 'Jan Amos Komenský vydal obrázkovou učebnici Orbis pictus.', 'novovek'],
  ['1740', '', '👸', 'Vládnout začala Marie Terezie.', 'novovek'],
  ['1774', '', '🏫', 'Marie Terezie zavedla povinnou školní docházku.', 'novovek'],
  ['1781', '', '🔓', 'Josef II. zrušil nevolnictví.', 'novovek'],
  ['1848', '', '🌾', 'Zrušili robotu – sedláci už nemuseli zadarmo pracovat pro pány.', 'novovek'],
  ['1881', '', '🎭', 'Poprvé otevřeli Národní divadlo.', 'novovek'],
  ['1918', '', '🇨🇿', 'Vzniklo Československo – 28. října.', 'moderni'],
  ['1938', '', '✍️', 'Mnichovská dohoda – Československo přišlo o pohraničí.', 'moderni'],
  ['1939', '', '🪖', 'Německo obsadilo zbytek Čech a Moravy.', 'moderni'],
  ['1945', '', '🕊️', 'Skončila druhá světová válka.', 'moderni'],
  ['1948', '', '🚩', 'Moc převzali komunisté.', 'moderni'],
  ['1968', '', '🌸', 'Pražské jaro – a v srpnu ho ukončila vojska Varšavské smlouvy.', 'moderni'],
  ['1989', '', '🔔', 'Sametová revoluce – konec vlády komunistů.', 'moderni'],
  ['1993', '', '🇨🇿', 'Vznikla samostatná Česká republika.', 'moderni'],
  ['1999', '', '🛡️', 'Česko vstoupilo do NATO.', 'moderni'],
  ['2004', '', '🇪🇺', 'Česko vstoupilo do Evropské unie.', 'moderni'],
];
export function htmlCasoveOsyCeska() {
  const radky = DEJINY_CESKA.map(([rok, asi, ikona, text, obdobi]) => `<li class="${obdobi}"><span class="rok">${asi ? 'asi ' : ''}${esc(rok)}</span>`
    + `<span class="ikona">${ikona}</span><span class="text">${esc(text)}</span></li>`).join('');
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Časová osa dějin Česka</title><style>
@page{size:A4;margin:10mm}body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;margin:0;color:#111}
h1{font-size:24px;margin:0 0 1mm}.uvod{margin:0 0 3mm;color:#444;font-size:13px}
ol{list-style:none;margin:0;padding:0 0 0 4mm;border-left:3px solid #999}li{display:grid;grid-template-columns:22mm 8mm 1fr;align-items:baseline;gap:1mm;font-size:12.5px;line-height:1.3;margin:0 0 1.6mm;position:relative}
li::before{content:"";position:absolute;left:-6.3mm;top:1.3mm;width:3.2mm;height:3.2mm;border-radius:50%;background:var(--b)}
.rok{font-weight:800;color:var(--b)}.stredovek{--b:#b5651d}.novovek{--b:#2f6fb5}.moderni{--b:#c92a2a}
.legenda{display:flex;gap:6mm;font-size:12px;margin:0 0 3mm}.legenda span::before{content:"● ";color:var(--b)}
.pata{font-size:11px;color:#777;margin-top:3mm}</style></head><body>
<h1>🇨🇿 Časová osa dějin Česka</h1>
<p class="uvod">Nejdůležitější události od prvních Slovanů po dnešek. Vystřihni si osu a nalep ji do sešitu – a doplň, co tě v dějinách zaujalo.</p>
<p class="legenda"><span class="stredovek">středověk</span><span class="novovek">novověk</span><span class="moderni">moderní doba</span></p>
<ol>${radky}</ol>
<p class="pata">Glóbus – atlas světa česky</p></body></html>`;
}

// Deník cestovatele k vyplnění (A4): kam, kdy, s kým, vlajka k nakreslení, co jsem viděl/a, jídlo, pozdrav, obrázek, razítko.
export function htmlDeniku() {
  const radek = (popis, radku = 1) => `<div class="pole"><b>${popis}</b>${'<span class="cara"></span>'.repeat(radku)}</div>`;
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Můj cestovatelský deník</title><style>
@page{size:A4;margin:12mm}body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;margin:0;color:#111}
h1{font-size:26px;margin:0 0 4mm}.pole{margin:0 0 4mm;font-size:15px}.pole b{display:block;margin-bottom:1mm}
.cara{display:block;border-bottom:1px solid #777;height:8mm}.dva{display:grid;grid-template-columns:1fr 1fr;gap:6mm}
.ram{border:1.5px dashed #555;border-radius:3mm;padding:2mm 3mm;font-size:14px;font-weight:700}.vlajka{height:32mm}.obrazek{height:70mm}.razitko{height:32mm}
.pata{margin-top:4mm;font-size:11px;color:#777}</style></head><body>
<h1>🧳 Můj cestovatelský deník</h1>
${radek('Kam jsem cestoval/a (stát, město):')}
<div class="dva">${radek('Kdy:')}${radek('S kým:')}</div>
<div class="dva"><div class="ram vlajka">🏳️ Nakresli vlajku státu</div><div class="ram razitko">🛂 Sem nalep vstupenku nebo razítko</div></div>
${radek('Co jsem tam viděl/a:', 3)}
<div class="dva">${radek('Nejlepší jídlo:')}${radek('Jak se tam řekne „ahoj“:')}</div>
<div class="ram obrazek">🖍️ Nakresli, co se ti líbilo nejvíc</div>
<p class="pata">Glóbus – atlas světa česky · najdi to místo na glóbu a označ si ho v deníku 🧳</p></body></html>`;
}
export function tiskniDenik() {
  const ram = document.createElement('iframe');
  ram.className = 'tisk-ramec';
  ram.setAttribute('aria-hidden', 'true');
  ram.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0';
  document.body.append(ram);
  ram.contentDocument.open();
  ram.contentDocument.write(htmlDeniku());
  ram.contentDocument.close();
  setTimeout(() => {
    try { ram.contentWindow.print(); } catch { /* tisk nejde */ }
    setTimeout(() => ram.remove(), 60_000);
  }, 600);
  return ram;
}

// Mapa pokladu k tisku (J041): čtvercová síť se souřadnicemi (A–J, 1–12), kompasová růžice a řádky na nápovědy.
// Dítě nakreslí pokoj nebo zahradu, schová poklad, označí ho ✖ a napíše nápovědy se světovými stranami.
export function htmlMapyPokladu() {
  const sloupce = 'ABCDEFGHIJ'.split('');
  const radky = Array.from({ length: 12 }, (_, i) => i + 1);
  const sit = `<table class="sit"><tr><th></th>${sloupce.map((s) => `<th>${s}</th>`).join('')}</tr>`
    + radky.map((r) => `<tr><th>${r}</th>${sloupce.map(() => '<td></td>').join('')}</tr>`).join('') + '</table>';
  const ruzice = `<svg class="ruzice" viewBox="-50 -50 100 100" width="90" height="90" aria-hidden="true">
<polygon points="0,-44 7,-7 0,0 -7,-7" fill="#b03a2e"/><polygon points="0,44 7,7 0,0 -7,7" fill="#333"/>
<polygon points="44,0 7,7 0,0 7,-7" fill="#333"/><polygon points="-44,0 -7,7 0,0 -7,-7" fill="#333"/>
<circle r="4" fill="#fff" stroke="#333"/><text y="-36" x="12" font-size="13" font-weight="700">S</text><text y="47" x="-4" font-size="13" font-weight="700" dy="-2">J</text>
<text x="38" y="-6" font-size="13" font-weight="700">V</text><text x="-48" y="-6" font-size="13" font-weight="700">Z</text></svg>`;
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Mapa pokladu</title><style>
@page{size:A4;margin:10mm}body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#2b2112;margin:0}
.hlava{display:flex;align-items:center;gap:6mm}h1{margin:0;font-size:24px;white-space:nowrap}.ruzice{margin-left:auto;flex:none;width:26mm;height:26mm}
.navod{font-size:12.5px;margin:1mm 0 3mm;line-height:1.4}
.sit{border-collapse:collapse;width:100%;table-layout:fixed}.sit th{font-size:12px;color:#7a5a2a;height:5mm}.sit th:first-child{width:6mm}
.sit td{border:1px solid #c9b48a;height:13.5mm;background:#fffaf0}
.legenda{display:flex;gap:5mm;flex-wrap:wrap;font-size:12px;margin:3mm 0}.legenda span{border:1px solid #c9b48a;border-radius:2mm;padding:1mm 2mm}
.napovedy{font-size:13px;margin:0;padding:0;list-style:none}.napovedy li{display:flex;gap:2mm;align-items:flex-end;margin-bottom:3mm}
.napovedy .cara{flex:1;border-bottom:1px dotted #555;height:4mm}.pata{font-size:10px;color:#888;margin-top:2mm}
</style></head><body><div class="hlava"><h1>🏴‍☠️ Mapa pokladu</h1><p class="navod">Nakresli do sítě svůj pokoj, byt nebo zahradu.
Schovej poklad, na mapě ho označ ✖ a napiš nápovědy – třeba „3 kroky na sever od stolu“. Poklad je ve čtverečku…? (třeba C7)</p>${ruzice}</div>
${sit}
<div class="legenda"><span>✖ poklad</span><span>🚪 dveře</span><span>🪟 okno</span><span>🛋️ gauč</span><span>🌳 strom</span><span>⭐ start</span></div>
<ol class="napovedy"><li>1. <span class="cara"></span></li><li>2. <span class="cara"></span></li><li>3. <span class="cara"></span></li><li>Poklad je ve čtverečku: <span class="cara"></span></li></ol>
<p class="pata">Glóbus – atlas světa česky</p></body></html>`;
}

// Zeměpisná procházka (J099): úkoly na vycházku s rodiči – sever podle Slunce, krokování, kudy teče voda…
const UKOLY_PROCHAZKY = [
  ['🧭', 'Najdi sever podle Slunce', 'Kolem poledne (v létě kolem jedné hodiny) je u nás Slunce na jihu. Postav se k němu zády – před tebou je sever.', 'Co vidíš na severu:'],
  ['👣', 'Změř krokem 100 metrů', 'Odpočítej kroky mezi dvěma lampami nebo na hřišti. Kolik tvých kroků je 100 metrů?', 'Mých kroků na 100 m:'],
  ['🌞', 'Změř svůj stín', 'Změř krokem svůj stín ráno a v poledne. Kdy je kratší? (Když je Slunce nejvýš.)', 'Ráno ___ kroků, v poledne ___ kroků'],
  ['💧', 'Kudy teče voda?', 'Najdi potok nebo řeku. Kterým směrem teče? Z většiny Čech doteče voda Labem do Severního moře, z většiny Moravy Moravou a Dunajem do Černého moře.', 'Jméno potoka nebo řeky:'],
  ['🌳', 'Spočítej druhy stromů', 'Kolik různých stromů potkáš? Poznáš lípu, dub, břízu nebo smrk?', 'Počet druhů:'],
  ['🪧', 'Turistická značka', 'Najdi turistickou značku. Jakou má barvu – červenou, modrou, zelenou, nebo žlutou? Kam vede?', 'Barva a cíl:'],
  ['⛰️', 'Nejvyšší místo', 'Které místo v okolí je nejvyšší? Co je odtamtud vidět?', 'Odtud vidím:'],
  ['☁️', 'Mraky a počasí', 'Jaké jsou dnes mraky – beránky, kupy, nebo šedá vrstva? Myslíš, že bude pršet?', 'Moje předpověď:'],
  ['🏠', 'Moje adresa', 'Zjisti název své ulice, obce, okresu a kraje. Najdi je pak doma na glóbu.', 'Ulice, obec, kraj:'],
  ['🗺️', 'Nakresli mapku cesty', 'Nakresli cestu z domu na hřiště nebo do školy – ulice, obchody, stromy a další důležitá místa.', ''],
];
export function htmlProchazky() {
  const ukoly = UKOLY_PROCHAZKY.map(([ikona, nazev, text, radek]) => `<div class="ukol"><span class="ctverec"></span><div><h2>${ikona} ${nazev}</h2><p>${text}</p>`
    + `${radek ? `<p class="radek">${radek} <span></span></p>` : '<div class="kresba"></div>'}</div></div>`).join('');
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Zeměpisná procházka</title><style>
@page{size:A4;margin:10mm}body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#111;margin:0}
h1{font-size:22px;margin:0 0 1mm}.uvod{font-size:12.5px;color:#444;margin:0 0 3mm}
.ukol{display:flex;gap:3mm;padding:2mm 0;border-bottom:1px solid #ddd;break-inside:avoid;page-break-inside:avoid}
.ukol>div{flex:1}.ctverec{flex:0 0 6mm;height:6mm;border:1.5px solid #333;border-radius:1mm;margin-top:1mm}
.ukol h2{font-size:14.5px;margin:0 0 .5mm}.ukol p{font-size:12px;margin:0;line-height:1.35}.radek{margin-top:1.5mm!important;display:flex;gap:2mm;align-items:flex-end}
.radek span{flex:1;border-bottom:1px dotted #555;height:4mm}.kresba{height:38mm;border:1px dashed #999;border-radius:2mm;margin-top:1.5mm}
.pata{font-size:10px;color:#888;margin-top:2mm}</style></head><body><h1>🥾 Zeměpisná procházka</h1>
<p class="uvod">Úkoly na vycházku s rodiči. Za každý splněný úkol si udělej ✔ do čtverečku. Doma pak najdi svoje místa na glóbu.</p>
${ukoly}<p class="pata">Glóbus – atlas světa česky</p></body></html>`;
}

// List z odkazu (?akce=tisk…, třeba ze zastávky trasy na garon.cz). Okno tisku otevřené samo od sebe by po zavření
// nechalo jen glóbus a v mobilu se bez klepnutí otevřít nemusí. List se proto nejdřív ukáže a tiskne se až tlačítkem.
export function ukazList(html) {
  const nazev = /<title>([^<]*)/.exec(html)?.[1] || 'List k tisku';
  const strana = /@page ?\{[^}]*landscape/.test(html) ? 297 : 210;
  const okraj = Number(/@page ?\{[^}]*margin: ?(\d+)/.exec(html)?.[1] || 0);
  const sirka = ((strana - 2 * okraj) * 96) / 25.4; // z milimetrů na obrazovkové body
  const ram = h('iframe', { class: 'tisk-nahled', title: `Náhled: ${nazev}`, tabindex: '-1', srcdoc: html, style: `width:${sirka}px` });
  const papir = h('div', { class: 'tisk-papir', style: `padding:${(100 * okraj) / strana}%` }, ram);
  const zmensi = () => {
    const vyska = ram.contentDocument?.documentElement?.scrollHeight;
    if (!vyska || !papir.clientWidth) return;
    const k = (papir.clientWidth * (1 - (2 * okraj) / strana)) / sirka;
    ram.style.height = `${vyska}px`;
    ram.style.transform = `scale(${k})`;
    ram.style.marginBottom = `${vyska * (k - 1)}px`; // zmenšený rámec si jinak drží původní výšku
  };
  const d = h('dialog', { class: 'dialog dialog-nastroj tisk-list', 'aria-labelledby': 'tisk-list-nadpis' },
    h('div', { class: 'dialog-hlava' },
      h('div', {}, h('h2', { id: 'tisk-list-nadpis' }, `🖨️ ${nazev}`), h('p', {}, 'Vytiskni ho na papír A4, nebo ho ulož jako PDF.')),
      h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))),
    h('div', { class: 'nastroj-obsah' },
      h('button', { type: 'button', class: 'tlacitko-start', onclick: () => tiskniHtml(html) }, '🖨️ Vytisknout'), papir));
  ram.addEventListener('load', zmensi);
  window.addEventListener('resize', zmensi);
  d.addEventListener('close', () => { window.removeEventListener('resize', zmensi); d.remove(); });
  document.body.append(d);
  d.showModal();
  return ram;
}

// Obecný tisk hotového HTML (A4) přes skrytý rámec – použijí ho i jiné moduly (pracovní list výpravy).
export function tiskniHtml(html) {
  if (window.globus?.nahledTisku) return ukazList(html);
  const ram = document.createElement('iframe');
  ram.className = 'tisk-ramec';
  ram.setAttribute('aria-hidden', 'true');
  ram.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0';
  document.body.append(ram);
  ram.contentDocument.open();
  ram.contentDocument.write(html);
  ram.contentDocument.close();
  // Tisk až po načtení obrázků (vlajky v kartách binga), nejdéle po 5 s.
  const obrazky = [...ram.contentDocument.images].map((i) => (i.complete ? null : new Promise((ok) => { i.onload = ok; i.onerror = ok; })));
  Promise.race([Promise.all(obrazky), new Promise((ok) => setTimeout(ok, 5000))]).then(() => setTimeout(() => {
    try { ram.contentWindow.print(); } catch { /* tisk nejde */ }
    setTimeout(() => ram.remove(), 60_000);
  }, 400));
  return ram;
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
