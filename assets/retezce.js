// Kdo koho jí? (F080): potravní řetězce z různých krajin – dítě seřadí karty od rostliny (nebo drobného tvora)
// po lovce. Pět řetězců za hru, správně napoprvé = hvězda.
import { h } from './dom.js?v=9e7543a5';
import { oslava, zvuk } from './efekty.js?v=9e7543a5';

// { kde, clanky: [[ikona, kdo], …] } – od toho, koho jedí, po toho, kdo jí.
export const RETEZCE = [
  { kde: 'savana', clanky: [['🌾', 'tráva'], ['🦓', 'zebra'], ['🦁', 'lev']] },
  { kde: 'savana', clanky: [['🌳', 'listí akácie'], ['🦒', 'žirafa'], ['🦁', 'lev']] },
  { kde: 'savana', clanky: [['🌾', 'tráva'], ['🦌', 'gazela'], ['🐆', 'gepard']] },
  { kde: 'řeka v Africe', clanky: [['🌾', 'tráva'], ['🐃', 'pakůň'], ['🐊', 'krokodýl']] },
  { kde: 'oceán', clanky: [['🦠', 'drobné řasy'], ['🦐', 'krill'], ['🐋', 'keporkak']] },
  { kde: 'Antarktida', clanky: [['🦐', 'krill'], ['🐧', 'tučňák'], ['🦭', 'tuleň leopardí']] },
  { kde: 'Arktida', clanky: [['🐟', 'ryba'], ['🦭', 'tuleň'], ['🐻‍❄️', 'lední medvěd']] },
  { kde: 'moře', clanky: [['🦠', 'plankton'], ['🐟', 'sardinka'], ['🐬', 'delfín']] },
  { kde: 'tundra', clanky: [['🌿', 'lišejník'], ['🦌', 'sob'], ['🐺', 'vlk']] },
  { kde: 'les', clanky: [['🌰', 'žalud'], ['🐭', 'myš'], ['🦉', 'sova']] },
  { kde: 'les', clanky: [['🍃', 'listí'], ['🐛', 'housenka'], ['🐦', 'sýkorka'], ['🦅', 'jestřáb']] },
  { kde: 'louka', clanky: [['🌾', 'tráva'], ['🦗', 'kobylka'], ['🐸', 'žába'], ['🦢', 'čáp']] },
  { kde: 'pole u nás', clanky: [['🌾', 'tráva'], ['🐰', 'zajíc'], ['🦊', 'liška']] },
  { kde: 'rybník', clanky: [['🐛', 'larvy hmyzu'], ['🐟', 'kapr'], ['🦦', 'vydra']] },
  { kde: 'bambusový les', clanky: [['🎋', 'bambus'], ['🐼', 'panda']] },
];
const KOL = 5;
const zamichej = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

let dialog = null;
/** Otevře hru; vrátí stav (pro test). */
export function otevriRetezce() {
  if (!dialog) {
    dialog = h('dialog', { id: 'retezce', class: 'dialog dialog-nastroj', 'aria-labelledby': 'retezce-nadpis' });
    dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
    document.body.append(dialog);
  }
  const hra = { kola: zamichej(RETEZCE.filter((r) => r.clanky.length >= 3)).slice(0, KOL), kolo: 0, hvezdy: 0 };
  const obsah = h('div', { class: 'nastroj-obsah' });
  dialog.replaceChildren(h('div', { class: 'dialog-hlava' },
    h('div', {}, h('h2', { id: 'retezce-nadpis' }, '🦁 Kdo koho jí?'), h('p', {}, 'Seřaď je od rostliny (nebo drobného tvora) až po lovce.')),
    h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))), obsah);
  const kolo = () => {
    if (hra.kolo >= hra.kola.length) {
      if (hra.hvezdy === hra.kola.length) oslava();
      obsah.replaceChildren(h('p', { class: 'kvizy3-vysledek' }, '★'.repeat(hra.hvezdy) + '☆'.repeat(hra.kola.length - hra.hvezdy)),
        h('p', {}, `${hra.hvezdy} z ${hra.kola.length} řetězců napoprvé.`),
        h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-start retezce-znovu', onclick: () => otevriRetezce() }, '↺ Hrát znovu')));
      return;
    }
    const r = hra.kola[hra.kolo];
    let dalsi = 0;
    let chyba = false;
    const rada = h('div', { class: 'retezce-rada', 'aria-live': 'polite' });
    const zprava = h('p', { class: 'kviz-zprava' });
    const karty = h('div', { class: 'retezce-karty' }, ...zamichej(r.clanky.map((c, i) => [c, i])).map(([[ikona, kdo], i]) => h('button', {
      type: 'button', class: 'retezce-karta', 'data-poradi': String(i), onclick: (e) => {
        const b = e.currentTarget;
        if (i !== dalsi) {
          chyba = true;
          zvuk('chyba');
          zprava.textContent = dalsi === 0 ? 'Začni tím, co nikoho nejí – rostlinou nebo drobným tvorem.' : `Další je ten, kdo jí tohle: ${r.clanky[dalsi - 1][0]} ${r.clanky[dalsi - 1][1]}.`;
          return;
        }
        zvuk('ok');
        b.disabled = true;
        b.classList.add('ok');
        rada.append(...(dalsi ? [h('span', { class: 'retezce-sipka', 'aria-hidden': 'true' }, '→')] : []), h('span', { class: 'retezce-clanek' }, `${ikona} ${kdo}`));
        dalsi += 1;
        zprava.textContent = '';
        if (dalsi === r.clanky.length) {
          if (!chyba) hra.hvezdy += 1;
          zprava.textContent = `✅ ${chyba ? 'Hotovo!' : 'Správně napoprvé!'} ${r.clanky.map(([i, k]) => `${i} ${k}`).join(' → ')} – každý jí toho, kdo je před ním.`;
          hra.kolo += 1;
          zprava.after(h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-start retezce-dalsi', onclick: kolo }, hra.kolo >= hra.kola.length ? 'Výsledek ▶' : 'Další řetězec ▶')));
        }
      },
    }, h('span', { class: 'retezce-ikona', 'aria-hidden': 'true' }, ikona), kdo)));
    obsah.replaceChildren(h('p', { class: 'nadtitul' }, `Řetězec ${hra.kolo + 1} z ${hra.kola.length} · ${r.kde} · ★ ${hra.hvezdy}`), karty, rada, zprava);
  };
  kolo();
  if (!dialog.open) dialog.showModal();
  return hra;
}
