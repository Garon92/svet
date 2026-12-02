// Drobní pomocníci pro práci se stránkou.
export const $ = (s, el = document) => el.querySelector(s);

// Vytvoří prvek bez innerHTML – texty z Wikipedie apod. se nikdy nevkládají jako HTML.
export function h(tag, attrs = {}, ...deti) {
  const el = document.createElement(tag);
  // Obrázky (vlajky, fotky) se dekódují mimo hlavní vlákno – seznamy plných vlajek se na iPadu posouvají plynuleji (A007).
  if (tag === 'img' && !('decoding' in attrs)) el.decoding = 'async';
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

// Ostřejší fotka z Wikipedie (F045): souhrn článku dává náhled 330 px – na iPadu je rozmazaný. Wikimedia ale
// povoluje jen standardní šířky (jiné odmítne chybou 400), proto 500 px, na velké jemné obrazovce 960 px –
// a nikdy víc, než má originál.
export function ostrejsiNahled(s, { dpr = window.devicePixelRatio || 1, sirka = window.innerWidth } = {}) {
  const src = s?.thumbnail?.source;
  if (!src) return null;
  const ted = Number(src.match(/\/(\d+)px-[^/?]+(\?.*)?$/)?.[1]) || 0;
  const orig = s.originalimage?.width || 0;
  const chci = [dpr >= 2 && sirka >= 700 ? 960 : 500, 500].find((w) => w <= orig && w > ted);
  return chci ? src.replace(/\/(\d+)px-([^/?]+)/, `/${chci}px-$2`) : src;
}

// Přejetí prstem po panelu výpravy nebo lekce: doleva = Další, doprava = Zpět (klepne na tlačítko v panelu).
// Svislé rolování, krátké pohyby a tahy v polích, štítcích a možnostech kvízu se nepočítají.
export function listovaniPrstem(panel) {
  let start = null;
  panel.addEventListener('touchstart', (e) => {
    const t = e.touches?.[0];
    start = e.touches?.length === 1 && t && !e.target.closest?.('input, textarea, select, .stitky, .kviz-moznosti')
      ? { x: t.clientX, y: t.clientY, cas: Date.now() } : null;
  }, { passive: true });
  panel.addEventListener('touchend', (e) => {
    const s = start;
    start = null;
    const t = e.changedTouches?.[0];
    if (!s || !t || Date.now() - s.cas > 700) return;
    const dx = t.clientX - s.x;
    const dy = t.clientY - s.y;
    if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * 0.6) return;
    const vzor = dx < 0 ? /Další/ : /Zpět/;
    [...panel.querySelectorAll('.vyprava-ovladani button')].find((b) => !b.disabled && vzor.test(b.textContent))?.click();
  });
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
