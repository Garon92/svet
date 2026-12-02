// Losování státu pro referát (J096): učitel na tabuli nebo dítě doma vylosuje stát – z celého světa, nebo jen
// z jednoho světadílu. Ukáže se velká vlajka a jméno; stát se v tomhle losování neopakuje, dokud se nevystřídají
// všechny. Z výsledku rovnou karta státu na glóbu, nebo referát k tisku (s kontrolou a hodnocením – J098).
import { h } from './dom.js?v=b0af884e';

const SVETADILY = [['', '🌍 Celý svět'], ['evropa', '🏰 Evropa'], ['asie', '🐼 Asie'], ['afrika', '🦁 Afrika'],
  ['severni_amerika', '🦅 Severní Amerika'], ['jizni_amerika', '🦜 Jižní Amerika'], ['oceanie', '🦘 Austrálie a Oceánie']];
const vylosovane = []; // v pořadí losování – jen v téhle návštěvě, po obnovení stránky se začíná znovu
let casovac = null;
const klidne = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || document.body.classList.contains('p-bezAnimaci');

/** info: data států; ukazStat(id) – karta na glóbu; referat(id) – referát k tisku. */
export function otevriLosovani({ info, ukazStat, referat }) {
  let d = document.getElementById('losovani');
  if (!d) {
    d = h('dialog', { id: 'losovani', class: 'dialog dialog-nastroj', 'aria-labelledby': 'losovani-nadpis' });
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    d.addEventListener('close', () => clearInterval(casovac));
    document.body.append(d);
  }
  let kont = '';
  const vysledek = h('div', { class: 'losovani-vysledek', 'aria-live': 'polite' }, h('p', { class: 'poznamka' }, 'Vyber, odkud losovat, a klepni na „Losovat“.'));
  const historie = h('p', { class: 'poznamka losovani-historie' });
  const ukazHistorii = () => { historie.textContent = vylosovane.length ? `Už vylosováno: ${vylosovane.map((id) => info[id]?.name).filter(Boolean).join(', ')}` : ''; };
  const volby = h('div', { class: 'stitky losovani-svetadily', role: 'radiogroup', 'aria-label': 'Odkud losovat' }, ...SVETADILY.map(([k, nazev]) => h('button', {
    type: 'button', class: 'stitek losovani-svetadil', role: 'radio', 'aria-checked': String(k === kont), 'data-kont': k,
    onclick: (e) => { kont = k; for (const b of volby.children) b.setAttribute('aria-checked', String(b === e.currentTarget)); },
  }, nazev)));
  const ukaz = (id, konec) => {
    const s = info[id];
    vysledek.replaceChildren(
      h('img', { class: 'losovani-vlajka', src: `data/vlajky/${s.iso2}.png`, alt: '' }),
      h('strong', { class: 'losovani-jmeno' }, s.name),
      konec && s.mesta?.[0] ? h('span', { class: 'losovani-mesto' }, `Hlavní město: ${s.mesta[0]}`) : null,
      konec ? h('div', { class: 'kviz-tlacitka' },
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => { d.close(); ukazStat(id); } }, '🌍 Ukázat na glóbu'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni losovani-referat', onclick: () => referat(id) }, '📝 Referát k tisku')) : null);
    if (konec) { vysledek.dataset.id = id; vysledek.dataset.kont = s.kont || ''; }
  };
  const losuj = () => {
    clearInterval(casovac);
    const vse = Object.keys(info).filter((id) => info[id].stat && info[id].iso2 && (!kont || info[id].kont === kont));
    if (!vse.length) return;
    let volne = vse.filter((id) => !vylosovane.includes(id));
    if (!volne.length) {
      // Všechny státy odsud už byly – začne se znovu (z historie zmizí jen tenhle světadíl).
      const odsud = new Set(vse);
      for (let i = vylosovane.length - 1; i >= 0; i -= 1) if (odsud.has(vylosovane[i])) vylosovane.splice(i, 1);
      volne = vse;
    }
    const id = volne[Math.floor(Math.random() * volne.length)];
    vylosovane.push(id);
    delete vysledek.dataset.id;
    const hotovo = () => { ukaz(id, true); ukazHistorii(); };
    if (klidne()) { hotovo(); return; }
    // Krátké „bubnování“: pár náhodných vlajek za sebou, pak výsledek.
    let n = 0;
    casovac = setInterval(() => {
      n += 1;
      if (n > 9 || !d.open) { clearInterval(casovac); hotovo(); return; }
      ukaz(vse[Math.floor(Math.random() * vse.length)], false);
    }, 80);
  };
  d.replaceChildren(
    h('div', { class: 'dialog-hlava' }, h('div', {}, h('h2', { id: 'losovani-nadpis' }, '🎲 Losování státu pro referát'),
      h('p', {}, 'Ve třídě i doma: vylosuj stát, o kterém bude referát. Stát se v tomhle losování neopakuje.')),
      h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))),
    h('div', { class: 'nastroj-obsah' }, volby,
      h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-start losovani-losuj', onclick: losuj }, '🎲 Losovat')),
      vysledek, historie));
  ukazHistorii();
  if (!d.open) d.showModal();
  return d;
}
