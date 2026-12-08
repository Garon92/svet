// Listy k tisku (dávka 540): pracovní listy, plakáty a kartičky ze zvířat, rostlin a vrstev mapy – každý na A4.
// Úkoly mají klíč pro rodiče a učitele (na druhé stránce, nebo vzhůru nohama dole). Všechno se skládá jen z dat glóbu,
// nic se nikam neposílá.
import { svgKraju } from './tisk-kraje.js?v=42603703';

const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function zamichej(pole) {
  const a = [...pole];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const prvniVeta = (t) => String(t || '').split(/(?<=[.!?])\s/)[0];
const BARVY = '-webkit-print-color-adjust:exact;print-color-adjust:exact';
const ZAKLAD = `@page{size:A4;margin:12mm}*{box-sizing:border-box}body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;margin:0;color:#111}
h1{font-size:24px;margin:0 0 2mm}.uvod{margin:0 0 4mm;font-size:14px}.jmeno{border-bottom:1px solid #999;width:60%;padding-bottom:3px;margin:0 0 4mm;font-size:14px}
.klic{break-before:page;font-size:13px}.klic h2{font-size:18px;margin:0 0 3mm}.reseni{transform:rotate(180deg);font-size:11px;color:#555;margin-top:6mm;border-top:1px dashed #999;padding-top:2mm}
.pata{margin-top:4mm;font-size:10px;color:#777}`;
function stranka(titulek, obsah, css = '', { jmeno = true } = {}) {
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>${esc(titulek)}</title><style>${ZAKLAD}${css}</style></head><body>`
    + `<h1>${esc(titulek)}</h1>${jmeno ? '<p class="jmeno">Jméno:</p>' : ''}${obsah}<p class="pata">Glóbus – atlas světa česky</p></body></html>`;
}
// ------------------------------------------------------------------ Test s klíčem pro učitele (K208, K233)
// Otázky z rychlých kvízů glóbu (každý vytištěný test je jiný): zaškrtávací možnosti, klíč pro učitele na další stránce.
export function htmlTestuSKlicem(titulek, uvod, otazky) {
  const radky = otazky.map((o) => `<li><p>${esc(o.q)}</p>${o.moznosti?.length ? `<p class="moznosti">${o.moznosti.map((m) => `<span>☐ ${esc(m)}</span>`).join('')}</p>`
    : '<p class="linka"></p>'}</li>`).join('');
  const klic = otazky.map((o) => `<li>${esc(o.a)}</li>`).join('');
  return stranka(titulek, `<p class="uvod">${esc(uvod)}</p><ol class="test">${radky}</ol><div class="klic"><h2>Klíč pro učitele</h2><ol>${klic}</ol></div>`,
    `.test{padding-left:6mm;font-size:13.5px}.test li{margin:0 0 3.5mm;break-inside:avoid}.test p{margin:0 0 1.2mm}.moznosti span{display:inline-block;margin:0 6mm 1mm 0}
.linka{border-bottom:1px solid #999;height:7mm}.klic ol{columns:2;font-size:12px}`);
}

// ------------------------------------------------------------------ Můj okres (K161)
// Obrys okresu, kde dítě bydlí (domov z deníku), se sousedními okresy, okresním městem (M) a domovem (D); dítě doplní,
// co o okrese ví – řešení je dole vzhůru nohama. Bez domova prázdný rámeček na nakreslení.
export function htmlMehoOkresu({ okres = null, sousede = [], mesto = null, mestoNazev = '', domov = null } = {}) {
  const css = `.mapa svg{width:100%;height:auto;max-height:135mm}.mapa text{font-size:16px}.seznam{list-style:none;padding:0;margin:3mm 0;columns:3;font-size:11px}
.doplnovacka p{margin:3.5mm 0;font-size:14px}.linka{display:inline-block;min-width:80mm;border-bottom:1px solid #999}.ramec{height:140mm;border:2px dashed #999;border-radius:4mm;margin:2mm 0 4mm}`;
  const doplnovacka = '<div class="doplnovacka"><p>Můj okres se jmenuje: <span class="linka"></span></p><p>Patří do kraje: <span class="linka"></span></p>'
    + '<p>Okresní město: <span class="linka"></span></p><p>Stará písmena na značkách aut (SPZ): <span class="linka"></span></p>'
    + '<p>Řeka nebo kopec, které v okrese znám: <span class="linka"></span></p></div>';
  if (!okres) {
    return stranka('🏡 Můj okres', '<p class="uvod">Nakresli obrys svého okresu a vyznač, kde bydlíš. (Na glóbu si v deníku označ domov – v kartě města „🏠 Tady bydlím“ – '
      + 'a list pak ukáže tvůj okres i se sousedy.)</p><div class="ramec"></div>' + doplnovacka, css);
  }
  const p = okres.properties;
  const body = [mesto ? [mesto, 'M'] : null, domov ? [domov, 'D'] : null].filter(Boolean);
  const seznam = [okres, ...sousede].map((f, i) => `<li><b>${i + 1}</b> ${esc(f.properties.n)}${i ? '' : ' – můj okres'}</li>`).join('');
  return stranka(`🏡 Můj okres: ${p.n}`, '<p class="uvod">Vybarvi svůj okres (číslo 1) a sousední okresy jinými barvami. M = okresní město, D = tady bydlíš.</p>'
    + `<div class="mapa">${svgKraju([okres, ...sousede], 700, body)}</div><ol class="seznam">${seznam}</ol>${doplnovacka}`
    + `<div class="reseni">Řešení: okres ${esc(p.n)} · ${esc(p.kraj || '')} · okresní město ${esc(mestoNazev || p.n)}${p.spz ? ` · SPZ ${esc(p.spz)}` : ''} · ${esc(String(p.km2 || ''))} km²</div>`, css);
}

// Zvířata z vrstvy Zvířata světa – každé jednou (některá žijí na víc místech).
function jedinecna(zvirataFc) {
  const m = new Map();
  for (const f of zvirataFc?.features || []) if (!m.has(f.properties.name)) m.set(f.properties.name, f.properties);
  return [...m.values()];
}

// ------------------------------------------------------------------ Zvířata a prostředí – spoj čarou (K201)
// Osm zvířat z osmi různých prostředí vlevo, prostředí zamíchaná vpravo; klíč na druhé stránce.
export function htmlZvirataProstredi(zvirataFc, prostredi) {
  const zvirata = jedinecna(zvirataFc).filter((z) => prostredi[z.biom] && !['🐾', '🐦'].includes(z.ikona));
  const biomy = zamichej([...new Set(zvirata.map((z) => z.biom))]).slice(0, 8);
  const vlevo = biomy.map((b) => zamichej(zvirata.filter((z) => z.biom === b))[0]);
  const vpravo = zamichej(biomy);
  const radky = vlevo.map((z, i) => `<div class="pole"><span class="ik">${esc(z.ikona)}</span>${esc(z.name)}<span class="tecka vpravo"></span></div><div></div>`
    + `<div class="pole"><span class="tecka"></span><span class="barva" style="background:${prostredi[vpravo[i]][0]}"></span>${esc(prostredi[vpravo[i]][1])}</div>`).join('');
  const klic = vlevo.map((z) => `<li>${esc(z.ikona)} ${esc(z.name)} – ${esc(prostredi[z.biom][1])}</li>`).join('');
  return stranka('🐾 Kde žijí zvířata? Spoj čarou', '<p class="uvod">Spoj čarou každé zvíře s prostředím, kde žije. Pomoct ti může glóbus – vrstva Zvířata světa.</p>'
    + `<div class="spoj">${radky}</div><div class="klic"><h2>Klíč</h2><ul>${klic}</ul></div>`,
  `.spoj{display:grid;grid-template-columns:1fr 40mm 1fr;row-gap:6mm;align-items:center;margin-top:5mm}
.pole{display:flex;align-items:center;gap:3mm;font-size:16px;min-height:17mm;border:1.5px solid #bbb;border-radius:3mm;padding:2mm 3mm}
.ik{font-size:30px}.tecka{width:4mm;height:4mm;border-radius:50%;background:#222;flex:none;${BARVY}}.tecka.vpravo{margin-left:auto}
.barva{width:6mm;height:6mm;border-radius:50%;flex:none;border:1px solid #888;${BARVY}}.klic ul{columns:2;font-size:14px}`);
}

// ------------------------------------------------------------------ Co jí zvíře? (K202)
const DRUHY_POTRAVY = [['býložravec', '🌿', 'rostliny'], ['masožravec', '🍖', 'maso'], ['hmyzožravec', '🐜', 'hmyz'], ['všežravec', '🍽️', 'skoro všechno']];
export function htmlCoJi(zvirataFc, druhPotravy) {
  const zvirata = jedinecna(zvirataFc).filter((z) => druhPotravy[z.name]);
  const vyber = zamichej(DRUHY_POTRAVY.flatMap(([d]) => zamichej(zvirata.filter((z) => druhPotravy[z.name] === d)).slice(0, 3)));
  const hlava = `<tr><th></th>${DRUHY_POTRAVY.map(([, ik, text]) => `<th>${ik}<br>${text}</th>`).join('')}</tr>`;
  const radky = vyber.map((z) => `<tr><td class="jm"><span class="ik">${esc(z.ikona)}</span> ${esc(z.name)}</td>${DRUHY_POTRAVY.map(() => '<td><span class="ctverec"></span></td>').join('')}</tr>`).join('');
  const klic = vyber.map((z) => `<li>${esc(z.ikona)} ${esc(z.name)} – ${esc(druhPotravy[z.name])}</li>`).join('');
  return stranka('🍽️ Co jí zvíře?', '<p class="uvod">Zaškrtni, co které zvíře jí. Býložravec jí rostliny, masožravec maso, hmyzožravec hmyz a všežravec skoro všechno.</p>'
    + `<table>${hlava}${radky}</table><div class="klic"><h2>Klíč</h2><ul>${klic}</ul></div>`,
  `table{width:100%;border-collapse:collapse;font-size:15px}th{font-size:13px;padding:2mm;border-bottom:2px solid #333}
td{border-bottom:1px solid #ccc;padding:1.6mm 2mm;text-align:center}td.jm{text-align:left}.ik{font-size:24px}
.ctverec{display:inline-block;width:7mm;height:7mm;border:1.5px solid #333;border-radius:1mm}.klic ul{columns:2;font-size:14px}`);
}

// ------------------------------------------------------------------ Kartičky zvířat k vystřižení (K203)
// vel – modul velikosti-zvirat.js (VELIKOSTI, HMOTNOST, POTRAVA, textHmotnosti).
export function htmlKarticekZvirat(zvirataFc, prostredi, vel) {
  const zvirata = zamichej(jedinecna(zvirataFc).filter((z) => vel.VELIKOSTI[z.name] && vel.HMOTNOST[z.name] && vel.POTRAVA[z.name] && prostredi[z.biom])).slice(0, 12);
  const karty = zvirata.map((z) => {
    const [jak, m] = vel.VELIKOSTI[z.name];
    return `<div class="karta"><div class="ik">${esc(z.ikona)}</div><b>${esc(z.name)}</b>`
      + `<p><span class="barva" style="background:${prostredi[z.biom][0]}"></span> ${esc(prostredi[z.biom][1])}</p>`
      + `<p>📏 ${esc(jak)}: ${String(m).replace('.', ',')} m</p><p>⚖️ ${esc(vel.textHmotnosti(vel.HMOTNOST[z.name]).split(' – ')[0])}</p>`
      + `<p>🍽️ ${esc(String(vel.POTRAVA[z.name]).split(' – ')[0])}</p></div>`;
  }).join('');
  return stranka('✂️ Kartičky zvířat', '<p class="uvod">Vystřihni kartičky. Řaď je podle velikosti nebo váhy, třiď podle prostředí, nebo s nimi hraj kvarteto.</p>'
    + `<div class="karty">${karty}</div>`,
  `.karty{display:grid;grid-template-columns:repeat(3,1fr)}.karta{border:1.5px dashed #777;padding:3mm;height:56mm;overflow:hidden;font-size:12px}
.karta b{font-size:15px;display:block;margin-bottom:1mm}.karta p{margin:0.6mm 0}.ik{font-size:32px;line-height:1}
.barva{display:inline-block;width:3mm;height:3mm;border-radius:50%;vertical-align:middle;${BARVY}}`, { jmeno: false });
}

// ------------------------------------------------------------------ Plakát Zvířata světa podle prostředí (K204)
export function htmlPlakatuZvirat(zvirataFc, prostredi) {
  const zvirata = jedinecna(zvirataFc);
  const bloky = Object.entries(prostredi).map(([k, [barva, text]]) => {
    const z = zvirata.filter((x) => x.biom === k).slice(0, 12);
    return z.length ? `<section style="border-color:${barva}"><h2 style="background:${barva}">${esc(text)}</h2><ul>${z.map((x) => `<li>${esc(x.ikona)} ${esc(x.name)}</li>`).join('')}</ul></section>` : '';
  }).join('');
  return stranka('🌍 Zvířata světa podle prostředí', `<div class="plakat">${bloky}</div>`,
    `.plakat{display:grid;grid-template-columns:repeat(3,1fr);gap:3mm}section{border:2px solid;border-radius:3mm;overflow:hidden;break-inside:avoid}
h2{margin:0;padding:1.5mm 2mm;font-size:13px;color:#fff;text-shadow:0 0 2px #000,0 0 2px #000;${BARVY}}ul{list-style:none;margin:0;padding:1.5mm 2mm;font-size:11.5px;line-height:1.45}`,
    { jmeno: false });
}

// ------------------------------------------------------------------ Slepá mapa okresů Česka (K205)
export function htmlSlepeMapyOkresu(okresyFc) {
  const okresy = (okresyFc?.features || []).filter((f) => /Polygon/.test(f.geometry?.type || ''));
  const seznam = okresy.map((f, i) => `<li><b>${i + 1}</b> ${esc(f.properties.n)}${f.properties.spz ? ` <small>(${esc(f.properties.spz)})</small>` : ''}</li>`).join('');
  return stranka('🗺️ Okresy Česka – slepá mapa k vybarvení', '<p class="uvod">Vybarvi okres, kde bydlíš, a okresy, kde jsi byl/a na výletě. V závorce jsou písmena okresu ze starých SPZ.</p>'
    + `<div class="mapa">${svgKraju(okresy, 760)}</div><ol class="seznam">${seznam}</ol>`,
  `.mapa svg{width:100%;height:auto;max-height:128mm}.mapa text{font-size:11px}.mapa path{stroke-width:1}
.seznam{list-style:none;padding:0;margin:3mm 0 0;columns:4;column-gap:4mm;font-size:9.5px;line-height:1.35}.seznam li{break-inside:avoid}`);
}

// ------------------------------------------------------------------ Trojmezí Česka (K210)
// Obrys Česka s čísly čtyř trojmezí a jmény sousedů; doplní se, které státy se kde potkávají. Řešení vzhůru nohama.
const SOUSEDE = [['NĚMECKO', [12.35, 50.95]], ['POLSKO', [16.6, 51.0]], ['SLOVENSKO', [18.45, 48.85]], ['RAKOUSKO', [15.4, 48.4]]];
function svgObrysuSBody(obrysFc, body, sirka = 700) {
  const ringy = (obrysFc?.features || []).flatMap((f) => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates[0]] : f.geometry.coordinates.map((p) => p[0])));
  const k = Math.cos((49.8 * Math.PI) / 180);
  const vse = [...ringy.flat(), ...SOUSEDE.map(([, b]) => b)];
  const [x0, x1] = [Math.min(...vse.map((b) => b[0] * k)) - 0.15, Math.max(...vse.map((b) => b[0] * k)) + 0.15];
  const [y0, y1] = [Math.min(...vse.map((b) => -b[1])) - 0.12, Math.max(...vse.map((b) => -b[1])) + 0.12];
  const m = sirka / (x1 - x0);
  const xy = ([lng, lat]) => [((lng * k - x0) * m).toFixed(1), ((-lat - y0) * m).toFixed(1)];
  const cesty = ringy.map((r) => `<path d="M${r.filter((_, i) => i % 3 === 0).map((b) => xy(b).join(',')).join('L')}Z" fill="#f4f4f4" stroke="#222" stroke-width="2"/>`).join('');
  const jmena = SOUSEDE.map(([n, b]) => { const [x, y] = xy(b); return `<text x="${x}" y="${y}" font-size="17" font-weight="700" fill="#777" text-anchor="middle">${n}</text>`; }).join('');
  const tecky = body.map((b, i) => {
    const [x, y] = xy(b);
    return `<circle cx="${x}" cy="${y}" r="13" fill="#d22" stroke="#fff" stroke-width="2.5" style="${BARVY}"/><text x="${x}" y="${y}" font-size="15" font-weight="800" fill="#fff" text-anchor="middle" dominant-baseline="central">${i + 1}</text>`;
  }).join('');
  return `<svg viewBox="0 0 ${sirka} ${((y1 - y0) * m).toFixed(0)}" width="100%" xmlns="http://www.w3.org/2000/svg">${cesty}${jmena}${tecky}</svg>`;
}
export function htmlTrojmeziCeska(obrysFc, trojmezi) {
  const cz = (trojmezi || []).filter((b) => /Česko/.test(String(b[5] || '')));
  const ukoly = cz.map((b, i) => `<li><b>${i + 1}</b> Tady se potkávají Česko, <span class="linka"></span> a <span class="linka"></span>.</li>`).join('');
  const reseni = cz.map((b, i) => `${i + 1} – ${esc(b[0])}: ${esc(String(b[5]).split(' · ')[0])}`).join(' · ');
  return stranka('🔺 Trojmezí Česka', '<p class="uvod">Trojmezí je místo, kde se potkávají hranice tří států. Česko má čtyři. Doplň, které státy se u každého čísla potkávají – jména sousedů najdeš na mapě.</p>'
    + `<div class="mapa">${svgObrysuSBody(obrysFc, cz.map((b) => b[1]))}</div><ol class="ukoly">${ukoly}</ol>`
    + '<p class="tip">💡 Česko sousedí se čtyřmi státy – Německem, Polskem, Slovenskem a Rakouskem. U každého trojmezí se potkávají hranice dvou z nich.</p>'
    + `<p class="reseni">Řešení: ${reseni}</p>`,
  `.mapa svg{width:100%;height:auto;max-height:120mm}.ukoly{list-style:none;padding:0;font-size:16px;line-height:2.4;margin:4mm 0}
.ukoly b{display:inline-block;width:8mm;height:8mm;line-height:8mm;text-align:center;border-radius:50%;background:#d22;color:#fff;margin-right:2mm;${BARVY}}
.linka{display:inline-block;width:42mm;border-bottom:1px solid #777}.tip{font-size:13px}`);
}

// ------------------------------------------------------------------ Odkud jsou sporty a hry (K211)
export function htmlOdkudSporty(sporty, hracky) {
  const vse = [...(sporty || []), ...(hracky || [])].map((b) => ({ nazev: b[0], ikona: b[2], zeme: String(b[5] || '').split(' · ')[0] })).filter((x) => x.zeme);
  const zeme = {};
  const vyber = zamichej(vse).filter((x) => { zeme[x.zeme] = (zeme[x.zeme] || 0) + 1; return zeme[x.zeme] <= 2; }).slice(0, 12);
  const banka = zamichej([...new Set(vyber.map((x) => x.zeme))]);
  const radky = vyber.map((x) => `<li><span class="ik">${esc(x.ikona)}</span><span class="jm">${esc(x.nazev)}</span><span class="linka"></span></li>`).join('');
  const reseni = vyber.map((x) => `${esc(x.nazev)} – ${esc(x.zeme)}`).join(' · ');
  return stranka('🏅 Odkud jsou sporty a hry?', '<p class="uvod">Ke každému sportu a hře napiš zemi, odkud pochází. Pomůže ti nabídka zemí dole – některá země patří ke dvěma.</p>'
    + `<ol class="seznam">${radky}</ol><p class="banka">${banka.map((z) => `<span>${esc(z)}</span>`).join('')}</p><p class="reseni">Řešení: ${reseni}</p>`,
  `.seznam{list-style:none;padding:0;font-size:16px}.seznam li{display:flex;align-items:center;gap:3mm;margin-bottom:4.5mm}.ik{font-size:26px}
.jm{width:52mm}.linka{width:80mm;border-bottom:1px solid #777;height:6mm}.banka{display:flex;flex-wrap:wrap;gap:2mm;font-size:14px}
.banka span{border:1.5px solid #888;border-radius:2mm;padding:1mm 3mm}`);
}

// ------------------------------------------------------------------ Moje sbírka zvířat (K213)
export function htmlSbirkyZvirat(zvirataFc, videna, prostredi) {
  const zvirata = jedinecna(zvirataFc).sort((a, b) => a.name.localeCompare(b.name, 'cs'));
  const mam = zvirata.filter((z) => videna.has(z.name)).length;
  const skupiny = Object.entries(prostredi).map(([k, [barva, text]]) => {
    const z = zvirata.filter((x) => x.biom === k);
    return z.length ? `<section><h2><span class="barva" style="background:${barva}"></span> ${esc(text)}</h2><ul>${z.map((x) => `<li>${videna.has(x.name) ? '☑' : '☐'} ${esc(x.ikona)} ${esc(x.name)}</li>`).join('')}</ul></section>` : '';
  }).join('');
  return stranka('🐾 Moje sbírka zvířat', `<p class="uvod">Mám už ${mam} z ${zvirata.length} zvířat. Zaškrtnutá jsem objevil/a na glóbu – další si zaškrtni, až je najdeš.</p><div class="sbirka">${skupiny}</div>`,
    `.sbirka{columns:3;column-gap:5mm}section{break-inside:avoid;margin-bottom:3mm}h2{font-size:13px;margin:0 0 1mm}
ul{list-style:none;margin:0;padding:0;font-size:11px;line-height:1.45}.barva{display:inline-block;width:3mm;height:3mm;border-radius:50%;${BARVY}}`);
}

// ------------------------------------------------------------------ Plakát Vzácné rostliny Česka (K214)
// Kalendář kvetení: barevná políčka ukazují měsíce, kdy rostlina kvete.
export function htmlPlakatuRostlin(sada) {
  const RIMSKE = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  const radky = (sada?.body || []).map((b) => {
    const k = sada.kvete?.[b[0]];
    return `<tr><td class="jm">${esc(b[2])} ${esc(b[0])}</td>${RIMSKE.map((_, i) => `<td class="${k && i + 1 >= k[0] && i + 1 <= k[1] ? 'kvete' : ''}"></td>`).join('')}</tr>`;
  }).join('');
  return stranka('🌷 Vzácné rostliny Česka – kdy kvetou', '<p class="uvod">Růžová políčka ukazují měsíce, kdy rostlina kvete (I = leden … XII = prosinec). Vzácné rostliny se nesmí trhat – stačí se podívat a vyfotit.</p>'
    + `<table><tr><th></th>${RIMSKE.map((r) => `<th>${r}</th>`).join('')}</tr>${radky}</table>`,
  `table{width:100%;border-collapse:collapse;font-size:12px}th{font-size:10px;padding:1mm;border-bottom:1.5px solid #333}
td{border:1px solid #ddd;height:6.3mm;padding:0 1.5mm}td.jm{border-left:none;white-space:nowrap}td.kvete{background:#e64980;${BARVY}}`, { jmeno: false });
}

// ------------------------------------------------------------------ Orloje a hodiny – nakresli ručičky (K227)
const HODINY = [
  ['🏰 Pražský orloj', 'Apoštolové se v okénkách poprvé za den ukážou v 9 hodin ráno.', 9, 0],
  ['🔮 Brněnský orloj', 'Skleněná kulička se z něj vykutálí v 11 hodin dopoledne.', 11, 0],
  ['👷 Olomoucký orloj', 'Figurky se rozpohybují každý den v poledne – ve 12 hodin.', 12, 0],
  ['🏫 Škola', 'První hodina začíná v 8 hodin.', 8, 0],
  ['🍲 Oběd', 'Obědvá se v půl jedné – ve 12:30.', 12, 30],
  ['🌙 Spaní', 'Do postele ve čtvrt na osm – v 19:15 (na ciferníku je to 7:15).', 7, 15],
];
function svgCiferniku(hodina = null, minuta = 0, sirka = 200) {
  const c = 100;
  const cisla = Array.from({ length: 12 }, (_, i) => {
    const a = ((i + 1) * 30 * Math.PI) / 180;
    return `<text x="${(c + 74 * Math.sin(a)).toFixed(1)}" y="${(c - 74 * Math.cos(a)).toFixed(1)}" font-size="19" font-weight="700" text-anchor="middle" dominant-baseline="central">${i + 1}</text>`;
  }).join('');
  const carky = Array.from({ length: 60 }, (_, i) => {
    const a = (i * 6 * Math.PI) / 180;
    const r0 = i % 5 ? 89 : 85;
    return `<line x1="${(c + r0 * Math.sin(a)).toFixed(1)}" y1="${(c - r0 * Math.cos(a)).toFixed(1)}" x2="${(c + 94 * Math.sin(a)).toFixed(1)}" y2="${(c - 94 * Math.cos(a)).toFixed(1)}" stroke="#333" stroke-width="${i % 5 ? 1 : 2.5}"/>`;
  }).join('');
  const rucicka = (uhel, delka, tloustka) => {
    const a = (uhel * Math.PI) / 180;
    return `<line x1="${c}" y1="${c}" x2="${(c + delka * Math.sin(a)).toFixed(1)}" y2="${(c - delka * Math.cos(a)).toFixed(1)}" stroke="#d22" stroke-width="${tloustka}" stroke-linecap="round"/>`;
  };
  const rucicky = hodina == null ? '' : rucicka(((hodina % 12) + minuta / 60) * 30, 48, 7) + rucicka(minuta * 6, 70, 4);
  return `<svg viewBox="0 0 200 200" width="${sirka}" xmlns="http://www.w3.org/2000/svg"><circle cx="${c}" cy="${c}" r="96" fill="#fff" stroke="#222" stroke-width="3"/>${carky}${cisla}${rucicky}<circle cx="${c}" cy="${c}" r="5" fill="#222"/></svg>`;
}
export function htmlHodin() {
  const ukoly = HODINY.map(([nazev, text]) => `<div class="hodiny">${svgCiferniku(null, 0, 190)}<b>${esc(nazev)}</b><p>${esc(text)}</p></div>`).join('');
  const klic = HODINY.map(([nazev, , hod, min]) => `<div class="hodiny">${svgCiferniku(hod, min, 120)}<b>${esc(nazev)}</b></div>`).join('');
  return stranka('🕰️ Orloje a hodiny – nakresli ručičky', '<p class="uvod">Nakresli do ciferníku ručičky: krátká ukazuje hodiny, dlouhá minuty. Orloje najdeš na glóbu ve vrstvě Orloje a slavné hodiny.</p>'
    + `<div class="mriz">${ukoly}</div><div class="klic"><h2>Klíč</h2><div class="mriz">${klic}</div></div>`,
  `.mriz{display:grid;grid-template-columns:repeat(3,1fr);gap:5mm 4mm}.hodiny{text-align:center;font-size:13px}.hodiny svg{display:block;margin:0 auto 1mm;max-width:100%;height:auto}
.hodiny p{margin:1mm 0 0}`);
}

// ------------------------------------------------------------------ Plakát Gejzíry a horké prameny (K228)
export function htmlPlakatuGejziru(sada) {
  const karty = (sada?.body || []).map((b) => `<div class="g"><div class="ik">${esc(b[2])}</div><div><b>${esc(b[0])}</b> <small>${esc(String(b[5] || '').split(' · ')[0])}</small><p>${esc(prvniVeta(b[3]))}</p></div></div>`).join('');
  return stranka('⛲ Gejzíry a horké prameny světa', '<p class="uvod">Gejzír je pramen, ze kterého čas od času vystříkne horká voda a pára. Voda se ohřeje hluboko pod zemí od žhavých hornin.</p>'
    + `<div class="plakat">${karty}</div>`,
  `.plakat{display:grid;grid-template-columns:1fr 1fr;gap:3mm}.g{display:flex;gap:3mm;border:1.5px solid #9cd;border-radius:3mm;padding:2.5mm;break-inside:avoid;font-size:12px}
.g b{font-size:14px}.g small{color:#666}.g p{margin:1mm 0 0}.ik{font-size:30px;line-height:1}`, { jmeno: false });
}

// ------------------------------------------------------------------ Vnitrozemské, ostrovní a přímořské státy (K229)
// info – údaje o státech, vnitrozemske – Set kódů, ostrovy – OSTROVY_STATU z historie-statu.js. Malajsie a Rovníková
// Guinea leží napůl na ostrově a napůl na pevnině a Austrálie je celý světadíl – vynechají se, ať je klíč jednoznačný.
export function htmlMoreStatu(info, vnitrozemske, ostrovy = {}) {
  const NAPUL = new Set(['MYS', 'GNQ', 'AUS']);
  const staty = Object.entries(info || {}).filter(([id, s]) => s.stat && s.iso2 && (s.obyvatel || 0) >= 1e6 && !NAPUL.has(id)).map(([id, s]) => ({ id, ...s }));
  const naOstrove = (id) => ['Ostrovní stát', 'Na ostrově'].includes(ostrovy[id]?.[0]);
  const druh = (s) => (vnitrozemske.has(s.id) ? 0 : naOstrove(s.id) ? 1 : 2);
  const vyber = zamichej([0, 1, 2].flatMap((d) => zamichej(staty.filter((s) => druh(s) === d)).slice(0, 6)));
  const SLOUPCE = ['🏔️ bez moře', '🏝️ na ostrově', '🌊 u moře'];
  const vlajka = (s) => `<img src="${esc(new URL(`data/vlajky/${s.iso2}.png`, location.href).href)}" alt="">`;
  const radky = vyber.map((s) => `<tr><td class="jm">${vlajka(s)} ${esc(s.name)}</td>${SLOUPCE.map(() => '<td><span class="ctverec"></span></td>').join('')}</tr>`).join('');
  const klic = vyber.map((s) => `<li>${esc(s.name)} – ${SLOUPCE[druh(s)]}</li>`).join('');
  return stranka('🌊 Bez moře, na ostrově, nebo u moře?', '<p class="uvod">Zaškrtni, jestli stát nemá moře (vnitrozemský stát), leží na ostrově (ostrovní stát), nebo leží na pevnině u moře. Pomoct ti může glóbus.</p>'
    + `<table><tr><th></th>${SLOUPCE.map((x) => `<th>${x}</th>`).join('')}</tr>${radky}</table><div class="klic"><h2>Klíč</h2><ul>${klic}</ul></div>`,
  `table{width:100%;border-collapse:collapse;font-size:14px}th{font-size:13px;padding:1.5mm;border-bottom:2px solid #333}
td{border-bottom:1px solid #ccc;padding:1.3mm 2mm;text-align:center}td.jm{text-align:left}img{width:26px;height:17px;object-fit:cover;border:1px solid #ccc;vertical-align:middle}
.ctverec{display:inline-block;width:6.5mm;height:6.5mm;border:1.5px solid #333;border-radius:1mm}.klic ul{columns:2;font-size:14px}`);
}

// ------------------------------------------------------------------ Vlajky kontinentu k vybarvení
// Černobílé obrysy vlajek všech států kontinentu (data/vlajky-obrys, tools/build_vlajky_obrys.py), šest na stránku.
// Barvy se nikde nepíšou – dítě si je musí pamatovat (nebo je najít na glóbu). Barevné vlajky jsou až v klíči pro rodiče.
export const VLAJKY_KONTINENTU = {
  evropa: 'Evropy', asie: 'Asie', afrika: 'Afriky', severni_amerika: 'Severní a Střední Ameriky', jizni_amerika: 'Jižní Ameriky', oceanie: 'Austrálie a Oceánie',
};
export function htmlVlajekKVybarveni(info, kont) {
  const staty = Object.values(info || {}).filter((s) => s.stat && s.iso2 && s.kont === kont).sort((a, b) => a.name.localeCompare(b.name, 'cs'));
  const titulek = `🖍️ Vlajky ${VLAJKY_KONTINENTU[kont] || ''} k vybarvení`;
  const adresa = (cesta) => esc(new URL(cesta, location.href).href);
  const strany = [];
  for (let i = 0; i < staty.length; i += 6) strany.push(staty.slice(i, i + 6));
  const vlajka = (s) => `<figure class="v"><div class="ram"><img src="${adresa(`data/vlajky-obrys/${s.iso2}.png`)}" alt="Vlajka – ${esc(s.name)}"></div>`
    + `<figcaption>${esc(s.name)}</figcaption></figure>`;
  const obsah = strany.map((st, i) => `<section class="strana">${i ? `<p class="hlavicka">${esc(titulek)} · ${i + 1}/${strany.length}</p>` : ''}`
    + `<div class="mriz">${st.map(vlajka).join('')}</div></section>`).join('');
  const klic = staty.map((s) => `<figure><img src="${adresa(`data/vlajky/${s.iso2}.png`)}" alt=""><figcaption>${esc(s.name)}</figcaption></figure>`).join('');
  return stranka(titulek, '<p class="uvod">Vybarvi vlajky tak, jak opravdu vypadají. Pamatuješ si jejich barvy? Když nevíš, najdi stát na glóbu – v kartě státu je jeho vlajka.</p>'
    + `${obsah}<section class="klic"><h2>Klíč pro rodiče – jak vlajky vypadají</h2><div class="barevne">${klic}</div></section>`,
  `.strana{break-after:page}.strana:last-of-type{break-after:auto}.hlavicka{font-size:11px;color:#777;margin:0 0 3mm}
.mriz{display:grid;grid-template-columns:1fr 1fr;gap:6mm 10mm}.v{margin:0;break-inside:avoid}
.ram{height:56mm;display:flex;align-items:center;justify-content:center}.ram img{max-width:100%;max-height:56mm}
.v figcaption{text-align:center;font-size:15px;font-weight:700;margin-top:2mm}
.barevne{display:grid;grid-template-columns:repeat(6,1fr);gap:2.5mm 3mm;${BARVY}}.barevne figure{margin:0;text-align:center;break-inside:avoid}
.barevne img{height:15mm;max-width:100%;object-fit:contain;border:0.3mm solid #ccc}.barevne figcaption{font-size:9.5px;line-height:1.15}`, { jmeno: true });
}
