// Proč fouká vítr (I022, F081): pásy větrů na Zemi – pasáty, západní větry (i u nás), polární větry, monzun
// a proč se vítr stáčí. Obrázek je jednoduchý řez Zemí; tlačítkem se zapne živá vrstva Vítr teď.
import { h } from './dom.js?v=e9b13afb';
import { tlacitkoCti } from './hlas.js?v=e9b13afb';

export const VETRY = [
  ['☀️', 'Proč vůbec fouká?', 'Slunce ohřívá Zemi nestejně: u rovníku hodně, u pólů málo. Teplý vzduch stoupá vzhůru a na jeho místo se hrne chladnější vzduch odjinud – to je vítr.'],
  ['🌴', 'Pasáty – mezi rovníkem a obratníky', 'Vanou skoro pořád stejným směrem k rovníku. Plachetnice s nimi odjakživa jezdily přes oceán – pasáty pomohly i Kolumbovi doplout do Ameriky.'],
  ['🇨🇿', 'Západní větry – v mírném pásu, i u nás', 'V našich krajích fouká nejčastěji od západu. Proto k nám počasí často přichází od Atlantského oceánu – z Anglie a Německa.'],
  ['🧊', 'Polární větry – kolem pólů', 'Kolem severního i jižního pólu vane ledový vzduch, většinou od východu.'],
  ['🌧️', 'Monzun – vítr, který se otáčí', 'V Indii v létě vane vlhký vítr z moře a přináší obrovské deště. V zimě fouká z pevniny a je sucho.'],
  ['🌀', 'Proč se vítr stáčí?', 'Země se otáčí, a tak se vítr na severní polokouli stáčí doprava a na jižní doleva. Proto se bouře a hurikány točí do kruhu.'],
];

function rezZemi() {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs, text) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); if (text) e.textContent = text; return e; };
  const svg = el('svg', { viewBox: '-120 -110 240 220', class: 'vetry-svg', role: 'img', 'aria-label': 'Země s pásy větrů: u rovníku pasáty, v mírném pásu západní větry, u pólů polární větry' });
  svg.append(el('circle', { r: '100', fill: '#2b6cb0', stroke: '#ffffff', 'stroke-width': '2' }));
  // rovnoběžky 30° a 60° (výška y = 100·sin φ)
  for (const [y, popis] of [[0, 'rovník'], [-50, '30° s. š.'], [-86.6, '60°'], [50, '30° j. š.'], [86.6, '60°']]) {
    const x = Math.sqrt(Math.max(0, 100 * 100 - y * y));
    svg.append(el('line', { x1: -x, y1: y, x2: x, y2: y, stroke: '#ffffff', 'stroke-opacity': y === 0 ? '0.9' : '0.45', 'stroke-dasharray': y === 0 ? '' : '4 4' }));
    if (y === 0) svg.append(el('text', { x: '0', y: '-4', 'text-anchor': 'middle', 'font-size': '9', fill: '#ffffff' }, popis));
  }
  // šipky směru větru v pásech (severní polokoule): pasáty ↙, západní větry ↗, polární ↙
  for (const [y, text] of [[-25, '↙ pasáty ↙'], [-68, '↗ západní větry ↗'], [-94, '↙ polární']]) {
    svg.append(el('text', { x: '0', y, 'text-anchor': 'middle', 'font-size': '11', fill: '#ffe08a' }, text));
    svg.append(el('text', { x: '0', y: -y + 6, 'text-anchor': 'middle', 'font-size': '11', fill: '#ffe08a' }, text.replace(/↙/g, '↖').replace(/↗/g, '↘')));
  }
  return svg;
}

/** @param {object} api – zapniVitr() */
export function otevriVetry(api = {}) {
  let d = document.getElementById('vetry');
  if (!d) {
    d = h('dialog', { id: 'vetry', class: 'dialog dialog-nastroj', 'aria-labelledby': 'vetry-nadpis' });
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    document.body.append(d);
  }
  const karty = VETRY.map(([ikona, nazev, text]) => {
    const p = h('p', {}, text);
    return h('article', { class: 'vesmir3-karta vetry-karta' }, h('h3', {}, `${ikona} ${nazev}`, tlacitkoCti(() => p, 'Přečíst', { uvod: nazev })), p);
  });
  d.replaceChildren(
    h('div', { class: 'dialog-hlava' },
      h('div', {}, h('h2', { id: 'vetry-nadpis' }, '🌬️ Proč fouká vítr'), h('p', {}, 'Na Zemi vanou větry v pásech – podle toho, jak daleko jsou od rovníku.')),
      h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))),
    h('div', { class: 'nastroj-obsah' }, rezZemi(), h('div', { class: 'vesmir3-karty' }, ...karty),
      api.zapniVitr ? h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-start', onclick: () => { d.close(); api.zapniVitr(); } }, '🌬️ Ukázat, jak fouká teď')) : null));
  if (!d.open) d.showModal();
  return d;
}
