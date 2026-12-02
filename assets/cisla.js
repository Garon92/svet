// Počítání do deseti v jazycích světa (F072): čísla 1–10 s výslovností pro české děti a 🔊 hlasem zařízení
// (když tablet jazyk umí). Jazyk se vybírá štítkem s vlajkou; „🔊 Od 1 do 10“ přečte celou řadu.
import { h } from './dom.js?v=f2c56031';
import { mluvJazykem, umiJazyk } from './hlas.js?v=f2c56031';

// [jazyk, vlajka (iso2), kód hlasu, [[slovo, výslovnost (u stejné jako slovo null)] × 10]]
export const CISLA = [
  ['angličtina', 'gb', 'en-GB', [['one', 'uan'], ['two', 'tú'], ['three', 'srí'], ['four', 'fór'], ['five', 'fajv'], ['six', 'siks'], ['seven', 'sevn'], ['eight', 'ejt'], ['nine', 'najn'], ['ten', null]]],
  ['němčina', 'de', 'de-DE', [['eins', 'ajns'], ['zwei', 'cvaj'], ['drei', 'draj'], ['vier', 'fír'], ['fünf', 'fynf'], ['sechs', 'zeks'], ['sieben', 'zíbn'], ['acht', null], ['neun', 'nojn'], ['zehn', 'cén']]],
  ['slovenština', 'sk', 'sk-SK', [['jeden', null], ['dva', null], ['tri', null], ['štyri', null], ['päť', 'peť'], ['šesť', null], ['sedem', null], ['osem', null], ['deväť', 'ďeveť'], ['desať', 'ďesať']]],
  ['polština', 'pl', 'pl-PL', [['jeden', null], ['dwa', 'dva'], ['trzy', 'tšy'], ['cztery', 'čtery'], ['pięć', 'pjeňč'], ['sześć', 'šešč'], ['siedem', 'šedem'], ['osiem', 'ošem'], ['dziewięć', 'dževjeňč'], ['dziesięć', 'džešeňč']]],
  ['španělština', 'es', 'es-ES', [['uno', null], ['dos', null], ['tres', null], ['cuatro', 'kuatro'], ['cinco', 'sinko'], ['seis', 'sejs'], ['siete', 'sjete'], ['ocho', 'očo'], ['nueve', null], ['diez', 'djes']]],
  ['francouzština', 'fr', 'fr-FR', [['un', 'en'], ['deux', 'dé'], ['trois', 'troa'], ['quatre', 'katr'], ['cinq', 'senk'], ['six', 'sis'], ['sept', 'set'], ['huit', 'uit'], ['neuf', 'nef'], ['dix', 'dis']]],
  ['italština', 'it', 'it-IT', [['uno', null], ['due', null], ['tre', null], ['quattro', 'kvatro'], ['cinque', 'čiňkve'], ['sei', 'sej'], ['sette', 'sete'], ['otto', null], ['nove', null], ['dieci', 'dječi']]],
  ['maďarština', 'hu', 'hu-HU', [['egy', 'eď'], ['kettő', null], ['három', null], ['négy', 'néď'], ['öt', null], ['hat', 'hot'], ['hét', null], ['nyolc', 'ňolc'], ['kilenc', null], ['tíz', null]]],
  ['ruština', 'ru', 'ru-RU', [['один', 'adin'], ['два', 'dva'], ['три', 'tri'], ['четыре', 'čtyrje'], ['пять', 'pjať'], ['шесть', 'šesť'], ['семь', 'sem'], ['восемь', 'vosem'], ['девять', 'děvjať'], ['десять', 'děsjať']]],
  ['japonština', 'jp', 'ja-JP', [['一', 'iči'], ['二', 'ni'], ['三', 'san'], ['四', 'jon'], ['五', 'go'], ['六', 'roku'], ['七', 'nana'], ['八', 'hači'], ['九', 'kjú'], ['十', 'džú']]],
  ['čínština', 'cn', 'zh-CN', [['一', 'i'], ['二', 'er'], ['三', 'san'], ['四', 'sy'], ['五', 'wu'], ['六', 'liou'], ['七', 'čchi'], ['八', 'pa'], ['九', 'ťiou'], ['十', 'šy']]],
  ['svahilština', 'ke', 'sw-KE', [['moja', null], ['mbili', null], ['tatu', null], ['nne', null], ['tano', null], ['sita', null], ['saba', null], ['nane', null], ['tisa', null], ['kumi', null]]],
];

let vybrany = 0;
/** Okno Počítání do deseti; vrátí dialog. */
export function otevriCisla() {
  let d = document.getElementById('cisla-sveta');
  if (!d) {
    d = h('dialog', { id: 'cisla-sveta', class: 'dialog dialog-nastroj', 'aria-labelledby': 'cisla-sveta-nadpis' });
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    document.body.append(d);
  }
  const mriz = h('div', { class: 'cisla-mriz' });
  const poznamka = h('p', { class: 'poznamka cisla-poznamka', 'aria-live': 'polite' });
  const jazyky = h('div', { class: 'stitky cisla-jazyky', role: 'radiogroup', 'aria-label': 'Jazyk' });
  const precti = (text, kod) => { if (!mluvJazykem(text, kod)) poznamka.textContent = '🔇 Tenhle tablet jazyk neumí přečíst – zkus výslovnost pod slovem.'; };
  const ukaz = () => {
    const [jazyk, , kod, cisla] = CISLA[vybrany];
    for (const [i, b] of [...jazyky.children].entries()) b.setAttribute('aria-checked', String(i === vybrany));
    poznamka.textContent = umiJazyk(kod) ? '' : '🔇 Tenhle tablet jazyk neumí přečíst – zkus výslovnost pod slovem.';
    mriz.replaceChildren(...cisla.map(([slovo, vyslovnost], i) => h('button', {
      type: 'button', class: 'cisla-karta', 'aria-label': `${i + 1} – ${jazyk}: ${slovo}${vyslovnost ? `, čti ${vyslovnost}` : ''}`, onclick: () => precti(slovo, kod),
    }, h('span', { class: 'cisla-cislo', 'aria-hidden': 'true' }, String(i + 1)), h('strong', { lang: kod.split('-')[0] }, slovo),
    h('small', { 'aria-hidden': 'true' }, vyslovnost ? `čti: ${vyslovnost}` : ' '))));
  };
  jazyky.replaceChildren(...CISLA.map(([jazyk, vlajka], i) => h('button', {
    type: 'button', class: 'stitek cisla-jazyk', role: 'radio', 'aria-checked': String(i === vybrany), 'data-jazyk': jazyk,
    onclick: () => { vybrany = i; ukaz(); },
  }, h('img', { class: 'vlajka', src: `data/vlajky/${vlajka}.png`, alt: '' }), ` ${jazyk}`)));
  d.replaceChildren(
    h('div', { class: 'dialog-hlava' }, h('div', {}, h('h2', { id: 'cisla-sveta-nadpis' }, '🔢 Počítání do deseti'),
      h('p', {}, 'Jak se počítá v jiných jazycích? Klepni na číslo a poslechni si ho.')),
      h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))),
    h('div', { class: 'nastroj-obsah' }, jazyky, mriz, poznamka,
      h('div', { class: 'kviz-tlacitka' }, h('button', {
        type: 'button', class: 'tlacitko-start cisla-vse',
        onclick: () => { const [, , kod, cisla] = CISLA[vybrany]; precti(cisla.map(([s]) => s).join(', '), kod); },
      }, '🔊 Od 1 do 10'))));
  ukaz();
  if (!d.open) d.showModal();
  return d;
}
