// Kolo úkolů pro rodinu (E034): roztočí se kolo a padne zeměpisný úkol pro celou rodinu – hledání na glóbu,
// vyjmenovávání, pantomima. Bez animací (nebo s omezeným pohybem v systému) se úkol ukáže hned.
import { h } from './dom.js?v=f13ede86';
import { tlacitkoCti } from './hlas.js?v=f13ede86';
import { zvuk } from './efekty.js?v=f13ede86';

// [ikona, úkol]
export const UKOLY_KOLA = [
  ['🔤', 'Najdi na glóbu stát, který začíná stejným písmenem jako tvoje jméno.'],
  ['🧭', 'Ukaž rukou, kde je sever. Kdo si není jistý, ať se podívá, kde ráno vychází Slunce – to je východ.'],
  ['🇨🇿', 'Vyjmenuj všechny sousedy Česka. Jsou čtyři!'],
  ['🦘', 'Kdo z rodiny najde dřív na glóbu Austrálii?'],
  ['🦁', 'Řekni tři zvířata, která žijí v Africe.'],
  ['👋', 'Pozdrav ostatní ve třech jazycích – třeba Hello, Bonjour a Hola.'],
  ['🏔️', 'Najdi na glóbu nejvyšší horu světa.'],
  ['🧳', 'Ukaž na glóbu místo, kde jsi byl/a na výletě nebo na dovolené, a řekni o něm jednu věc.'],
  ['🐨', 'Předveď zvíře z Austrálie – ostatní hádají, co jsi.'],
  ['🏰', 'Vyjmenuj pět hlavních měst Evropy.'],
  ['🐊', 'Najdi na glóbu nejdelší řeku Afriky.'],
  ['🌐', 'Kdo dřív najde na glóbu rovník?'],
];
const BARVY_KOLA = ['#ff6b6b', '#fcc419', '#51cf66', '#4dabf7', '#9775fa', '#f783ac'];

function svgKola() {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '-110 -110 220 220');
  svg.setAttribute('class', 'kolo-svg');
  svg.setAttribute('aria-hidden', 'true');
  const n = UKOLY_KOLA.length;
  UKOLY_KOLA.forEach(([ikona], i) => {
    const a1 = ((i * 360) / n - 90) * (Math.PI / 180);
    const a2 = (((i + 1) * 360) / n - 90) * (Math.PI / 180);
    const dil = document.createElementNS(NS, 'path');
    dil.setAttribute('d', `M0 0 L${100 * Math.cos(a1)} ${100 * Math.sin(a1)} A100 100 0 0 1 ${100 * Math.cos(a2)} ${100 * Math.sin(a2)} Z`);
    dil.setAttribute('fill', BARVY_KOLA[i % BARVY_KOLA.length]);
    dil.setAttribute('stroke', '#ffffff');
    dil.setAttribute('stroke-width', '2');
    svg.append(dil);
    const am = ((i + 0.5) * 360) / n - 90;
    const t = document.createElementNS(NS, 'text');
    t.setAttribute('x', String(68 * Math.cos(am * (Math.PI / 180))));
    t.setAttribute('y', String(68 * Math.sin(am * (Math.PI / 180))));
    t.setAttribute('text-anchor', 'middle');
    t.setAttribute('dominant-baseline', 'central');
    t.setAttribute('font-size', '22');
    t.textContent = ikona;
    svg.append(t);
  });
  const stred = document.createElementNS(NS, 'circle');
  stred.setAttribute('r', '14');
  stred.setAttribute('fill', '#ffffff');
  svg.append(stred);
  return svg;
}

export function otevriKolo() {
  let d = document.getElementById('kolo-ukolu');
  if (!d) {
    d = h('dialog', { id: 'kolo-ukolu', class: 'dialog dialog-nastroj', 'aria-labelledby': 'kolo-nadpis' });
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    document.body.append(d);
  }
  const kolo = svgKola();
  const vysledek = h('div', { class: 'kolo-vysledek', 'aria-live': 'polite' }, h('p', { class: 'poznamka' }, 'Roztoč kolo – úkol je pro celou rodinu.'));
  let otoceni = 0;
  const ukaz = (i) => {
    const [ikona, text] = UKOLY_KOLA[i];
    const p = h('p', { class: 'kolo-ukol' }, `${ikona} ${text}`);
    vysledek.replaceChildren(p, tlacitkoCti(() => p, 'Přečíst úkol'));
    zvuk('odznak');
  };
  const zatoc = (i = Math.floor(Math.random() * UKOLY_KOLA.length)) => {
    const n = UKOLY_KOLA.length;
    // Úkol i skončí nahoře pod šipkou: pár celých otáček a pak natočit střed jeho dílku nahoru.
    otoceni += 5 * 360 + ((360 - ((i + 0.5) * 360) / n - (otoceni % 360)) % 360 + 360) % 360;
    const bezAnimace = document.body.classList.contains('p-bezAnimaci') || matchMedia('(prefers-reduced-motion: reduce)').matches;
    kolo.style.transition = bezAnimace ? 'none' : 'transform 3s cubic-bezier(0.15, 0.85, 0.2, 1)';
    kolo.style.transform = `rotate(${otoceni}deg)`;
    if (bezAnimace) ukaz(i);
    else {
      vysledek.replaceChildren(h('p', { class: 'poznamka' }, '🎡 Točí se…'));
      setTimeout(() => ukaz(i), 3100);
    }
    return i;
  };
  d.zatoc = zatoc;
  d.replaceChildren(
    h('div', { class: 'dialog-hlava' },
      h('div', {}, h('h2', { id: 'kolo-nadpis' }, '🎡 Kolo úkolů pro rodinu'), h('p', {}, 'Zeměpisná hra pro celou rodinu – roztočte kolo a splňte úkol.')),
      h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))),
    h('div', { class: 'nastroj-obsah kolo-obal' },
      h('div', { class: 'kolo-sipka', 'aria-hidden': 'true' }, '▼'), kolo,
      h('button', { type: 'button', class: 'tlacitko-start kolo-toc', onclick: () => zatoc() }, '🎡 Roztočit kolo'),
      vysledek));
  if (!d.open) d.showModal();
  return d;
}
