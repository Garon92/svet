// Proč je kde teplo (G075): u rovníku svítí Slunce skoro kolmo, u pólů šikmo – stejné světlo se rozprostře na větší
// plochu. Posuvník zeměpisné šířky ukáže výšku Slunce, tepelný pás a průměrné teploty skutečných měst
// (data/podnebi.json – NASA POWER, průměry 2001–2025); graf všech měst ukáže, že čím dál od rovníku, tím chladněji.
import { h } from './dom.js?v=e12eadbb';
import { tlacitkoCti } from './hlas.js?v=e12eadbb';

export const TEPLO = [
  ['☀️', 'Slunce svítí šikmo', 'U rovníku svítí Slunce v poledne skoro kolmo a jeho paprsky ohřívají malý kousek země. Čím blíž k pólům, tím šikměji dopadají – stejné teplo se rozprostře na větší plochu, a proto je tam zima.'],
  ['🏔️', 'Čím výš, tím chladněji', 'Každých 100 metrů nahoru je asi o 0,6 °C chladněji. Proto je v Quitu u rovníku, které leží skoro 3 kilometry vysoko, celý rok jako na jaře.'],
  ['🌊', 'Moře hřeje i chladí', 'Moře se ohřívá i chladne pomalu. U moře bývají mírnější zimy i léta, uprostřed pevniny – třeba na Sibiři – jsou velké mrazy i horka. Teplý Golfský proud ohřívá západní Evropu.'],
  ['🌍', 'Proč máme roční období', 'Zemská osa je nakloněná. V létě je k Slunci přikloněná naše severní polokoule – Slunce je výš a den je delší. V zimě je to naopak a na jižní polokouli mají zrovna léto.'],
];

const cislo1 = new Intl.NumberFormat('cs-CZ', { maximumFractionDigits: 1 });
const NS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs, text) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text != null) e.textContent = text;
  return e;
};

// Tepelné pásy podle obratníků a polárních kruhů (jako vrstva Teplotní pásy).
export function pas(sirka) {
  const s = Math.abs(sirka);
  if (s < 23.5) return ['tropický pás', 'horko celý rok', '#ff7a45'];
  if (s < 66.5) return ['mírný pás', 'čtvero ročních období – jako u nás', '#58c26a'];
  return ['polární pás', 'dlouhé mrazivé zimy, v létě Slunce nezapadá', '#7cc3ff'];
}
const prumer = (t) => t.reduce((a, b) => a + b, 0) / t.length;

// Obrázek: Slunce zleva, dva stejně široké svazky paprsků – u rovníku dopadnou na malý kousek, u 60° s. š. na dvakrát delší.
function obrazekPaprsku() {
  const svg = svgEl('svg', { viewBox: '-150 -110 270 220', class: 'vetry-svg teplo-svg', role: 'img', 'aria-label': 'Země a sluneční paprsky: u rovníku dopadají kolmo na malý kousek, u pólu šikmo na velkou plochu' });
  svg.append(svgEl('circle', { r: '90', cx: '20', fill: '#2b6cb0', stroke: '#ffffff', 'stroke-width': '2' }));
  svg.append(svgEl('line', { x1: '-70', y1: '0', x2: '110', y2: '0', stroke: '#ffffff', 'stroke-opacity': '0.8', 'stroke-dasharray': '4 4' }));
  svg.append(svgEl('text', { x: '62', y: '-4', 'font-size': '9', fill: '#ffffff' }, 'rovník'));
  // svazek u rovníku: y −10…10 dopadne na oblouk délky ~20
  for (const y of [-10, 0, 10]) svg.append(svgEl('line', { x1: '-145', y1: String(y), x2: String(20 - Math.sqrt(90 * 90 - y * y)), y2: String(y), stroke: '#ffd43b', 'stroke-width': '2' }));
  // svazek u 60° s. š.: y −88…−68 (stejně široký), dopadne šikmo na delší kus povrchu
  for (const y of [-88, -78, -68]) svg.append(svgEl('line', { x1: '-145', y1: String(y), x2: String(20 - Math.sqrt(Math.max(0, 90 * 90 - y * y))), y2: String(y), stroke: '#ffd43b', 'stroke-width': '2' }));
  svg.append(svgEl('text', { x: '-140', y: '-96', 'font-size': '10', fill: '#ffe08a' }, '☀️ stejně světla'));
  svg.append(svgEl('text', { x: '-12', y: '24', 'font-size': '9', fill: '#ffe08a' }, 'malý kousek → horko'));
  svg.append(svgEl('text', { x: '-30', y: '-58', 'font-size': '9', fill: '#ffe08a' }, 'velká plocha → zima'));
  return svg;
}

// Graf: každé město jako tečka – vodorovně vzdálenost od rovníku, svisle průměrná roční teplota.
function graf(mesta) {
  const W = 300;
  const H = 160;
  const x = (s) => 28 + (Math.min(70, s) / 70) * (W - 36);
  const y = (t) => H - 18 - ((Math.max(-10, Math.min(32, t)) + 10) / 42) * (H - 28);
  const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, class: 'teplo-graf', role: 'img', 'aria-label': 'Graf: čím dál od rovníku, tím nižší průměrná teplota měst' });
  for (const t of [-10, 0, 10, 20, 30]) {
    svg.append(svgEl('line', { x1: '28', x2: String(W - 8), y1: String(y(t)), y2: String(y(t)), stroke: 'currentColor', 'stroke-opacity': '0.15' }));
    svg.append(svgEl('text', { x: '24', y: String(y(t) + 3), 'font-size': '8', 'text-anchor': 'end', fill: 'currentColor' }, `${t} °C`));
  }
  for (const s of [0, 23.5, 66.5]) svg.append(svgEl('line', { x1: String(x(s)), x2: String(x(s)), y1: '6', y2: String(H - 18), stroke: 'currentColor', 'stroke-opacity': '0.25', 'stroke-dasharray': '3 3' }));
  for (const [s, text] of [[0, 'rovník'], [23.5, 'obratník'], [66.5, 'polární kruh']]) svg.append(svgEl('text', { x: String(x(s) + 2), y: String(H - 6), 'font-size': '8', fill: 'currentColor' }, text));
  for (const m of mesta) svg.append(svgEl('circle', { cx: String(x(Math.abs(m.b[1]))), cy: String(y(prumer(m.t))), r: '2.2', fill: pas(m.b[1])[2], 'fill-opacity': '0.85' }));
  const cara = svgEl('line', { class: 'teplo-cara', y1: '6', y2: String(H - 18), stroke: '#ffd43b', 'stroke-width': '2' });
  svg.append(cara);
  svg.posun = (s) => { cara.setAttribute('x1', String(x(s))); cara.setAttribute('x2', String(x(s))); };
  return svg;
}

/** @param {object} api – podnebi() → seznam měst z data/podnebi.json, zapniPasy() */
export async function otevriTeplo(api = {}) {
  let d = document.getElementById('teplo');
  if (!d) {
    d = h('dialog', { id: 'teplo', class: 'dialog dialog-nastroj', 'aria-labelledby': 'teplo-nadpis' });
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    document.body.append(d);
  }
  const mesta = ((await api.podnebi?.().catch(() => null)) || []).filter((m) => Array.isArray(m.t) && m.t.length === 12 && m.b);
  const karty = TEPLO.map(([ikona, nazev, text]) => {
    const p = h('p', {}, text);
    return h('article', { class: 'vesmir3-karta vetry-karta' }, h('h3', {}, `${ikona} ${nazev}`, tlacitkoCti(() => p, 'Přečíst', { uvod: nazev })), p);
  });
  const vystup = h('div', { class: 'teplo-vystup', 'aria-live': 'polite' });
  const g = mesta.length ? graf(mesta) : null;
  const ukaz = (s) => {
    const [jmeno, popis] = pas(s);
    const vyska = 90 - s;
    const plocha = s >= 89 ? null : 1 / Math.cos((s * Math.PI) / 180);
    const blizko = mesta.map((m) => [m, Math.abs(Math.abs(m.b[1]) - s)]).filter(([, r]) => r <= 2.5).sort((a, b) => a[1] - b[1]).slice(0, 6).map(([m]) => m);
    g?.posun(s);
    vystup.replaceChildren(
      h('p', {}, h('strong', {}, `${s}° od rovníku – ${jmeno}`), ` (${popis}).`),
      h('p', {}, s >= 89 ? '☀️ Na jaře a na podzim je Slunce jen na obzoru – v zimě vůbec nevyjde.'
        : `☀️ Na jaře a na podzim je Slunce v poledne ${vyska}° nad obzorem. Stejné světlo jako na rovníku se tu rozprostře na ${cislo1.format(plocha)}× větší plochu.`),
      blizko.length
        ? h('p', {}, '🏙️ Města v téhle šířce: ', blizko.map((m) => `${m.n} – průměrně ${cislo1.format(Math.round(prumer(m.t) * 10) / 10)} °C`).join(', '), '.')
        : h('p', { class: 'poznamka' }, 'V téhle šířce glóbus žádné hlavní ani krajské město nemá.'));
  };
  const posuvnik = h('input', { type: 'range', min: 0, max: 90, step: 5, value: 50, 'aria-label': 'Zeměpisná šířka – jak daleko od rovníku', oninput: (e) => ukaz(Number(e.target.value)) });
  d.replaceChildren(
    h('div', { class: 'dialog-hlava' },
      h('div', {}, h('h2', { id: 'teplo-nadpis' }, '🌡️ Proč je kde teplo'), h('p', {}, 'U rovníku je horko a u pólů zima. Proč? Posuň jezdcem od rovníku k pólu.')),
      h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))),
    h('div', { class: 'nastroj-obsah' }, obrazekPaprsku(),
      h('label', { class: 'teplo-posuvnik' }, h('span', {}, 'Rovník'), posuvnik, h('span', {}, 'Pól')), vystup,
      g ? h('figure', { class: 'teplo-obr' }, g, h('figcaption', { class: 'poznamka' }, `Každá tečka je jedno z ${mesta.length} měst: čím dál od rovníku, tím chladněji. Tečky pod řadou jsou města vysoko v horách.`)) : null,
      h('div', { class: 'vesmir3-karty' }, ...karty),
      api.zapniPasy ? h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-start', onclick: () => { d.close(); api.zapniPasy(); } }, '🗺️ Ukázat tepelné pásy na glóbu')) : null));
  ukaz(50);
  if (!d.open) d.showModal();
  return d;
}
