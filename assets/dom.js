// Drobní pomocníci pro práci se stránkou.
export const $ = (s, el = document) => el.querySelector(s);

// Vytvoří prvek bez innerHTML – texty z Wikipedie apod. se nikdy nevkládají jako HTML.
export function h(tag, attrs = {}, ...deti) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') el.style.cssText = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const d of deti.flat()) if (d != null && d !== false) el.append(d.nodeType ? d : String(d));
  return el;
}

// Panely režimů (minulost, pravěk, planety, stroj času): „Schovat“ zmenší panel na jeden řádek – režim zůstane,
// jen je vidět mapa. Klepnutí na nadpis panelu udělá totéž.
const POPIS_SBALIT = { sbalit: ['▾ Schovat', 'Schovat panel a dívat se na mapu'], rozbalit: ['▴ Ukázat', 'Ukázat celý panel'] };
export function nastavSbaleni(panel, sbaleny) {
  panel.classList.toggle('sbaleny', sbaleny);
  for (const b of panel.querySelectorAll('.tlacitko-sbalit')) {
    const [text, popis] = sbaleny ? POPIS_SBALIT.rozbalit : POPIS_SBALIT.sbalit;
    b.textContent = text;
    b.setAttribute('aria-label', popis);
    b.title = popis;
    b.setAttribute('aria-expanded', String(!sbaleny));
  }
}
export function tlacitkoSbalit(panel) {
  const b = h('button', { type: 'button', class: 'tlacitko-sbalit', onclick: () => nastavSbaleni(panel, !panel.classList.contains('sbaleny')) });
  // Popisek podle stavu doplní nastavSbaleni (i po překreslení panelu).
  queueMicrotask(() => nastavSbaleni(panel, panel.classList.contains('sbaleny')));
  return b;
}
// Klepnutí na nadpis (ne na tlačítko) panel sbalí nebo rozbalí.
export function hlavaSbalovaci(panel, ...obsah) {
  return h('div', {
    class: 'cas-hlava',
    onclick: (e) => { if (!e.target.closest('button, a, input, label')) nastavSbaleni(panel, !panel.classList.contains('sbaleny')); },
  }, ...obsah);
}
