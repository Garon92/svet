// Čitelnost a ovládání pro každého: vysoký kontrast, větší mezery mezi písmeny a řádky, bez animací, velká tlačítka
// na mapě, světlé panely, barvy pro barvoslepé, klávesové zkratky, zvětšení obrázků klepnutím, zavření karty
// tahem dolů, předčítání výsledků hledání a upozornění, když vypadne internet.
import { h } from './dom.js?v=ae899ede';

const KLIC = 'globus-pristupnost';
export const VOLBY = {
  kontrast: '◐ Vysoký kontrast (černobílé panely, výrazné okraje)',
  citelnost: '🔡 Lepší čitelnost (větší mezery mezi písmeny a řádky)',
  bezAnimaci: '⏸️ Bez animací (glóbus se netočí, přelety jsou okamžité)',
  velkaTlacitka: '👆 Velká tlačítka na mapě (pro malé prsty)',
  svetle: '☀️ Světlé panely',
  barvoslepost: '🎨 Barvy pro barvoslepé (mapa světadílů)',
};
export function nastaveni() { try { return JSON.parse(localStorage.getItem(KLIC) || '{}'); } catch { return {}; } }
export function nastav(klic, zap) {
  const d = nastaveni();
  d[klic] = !!zap;
  try { localStorage.setItem(KLIC, JSON.stringify(d)); } catch { /* soukromé okno */ }
  pouzij(d);
  document.dispatchEvent(new CustomEvent('globus-pristupnost', { detail: d }));
}
export function pouzij(d = nastaveni()) {
  for (const k of Object.keys(VOLBY)) document.body.classList.toggle(`p-${k}`, !!d[k]);
}

// Barvy světadílů bezpečné pro barvoslepé (Okabe–Ito).
export const SVETADILY_BARVOSLEPE = {
  evropa: '#0072B2', asie: '#E69F00', afrika: '#D55E00', severni_amerika: '#009E73', jizni_amerika: '#F0E442', oceanie: '#CC79A7', antarktida: '#BBBBBB',
};

// ------------------------------------------------------------------ zvětšení obrázku klepnutím
export function zvetsiObrazek(src, popis = '') {
  let d = document.getElementById('lupa');
  if (!d) {
    d = h('dialog', { id: 'lupa', class: 'dialog lupa', 'aria-label': 'Zvětšený obrázek' });
    d.addEventListener('click', () => d.close());
    document.body.append(d);
  }
  d.replaceChildren(h('img', { src, alt: popis }), popis ? h('p', {}, popis) : null, h('p', { class: 'poznamka' }, 'Klepni kamkoli a zavře se.'));
  if (!d.open) d.showModal();
}

// ------------------------------------------------------------------ zavření karty tahem dolů (telefon)
export function tahemZavrit(el, zavri) {
  let start = null;
  el.addEventListener('touchstart', (e) => {
    if (el.scrollTop > 0 || e.touches.length !== 1) { start = null; return; }
    start = { y: e.touches[0].clientY, t: Date.now() };
  }, { passive: true });
  el.addEventListener('touchmove', (e) => {
    if (!start) return;
    const dy = e.touches[0].clientY - start.y;
    if (dy > 0) el.style.transform = `translateY(${Math.min(dy, 200)}px)`;
  }, { passive: true });
  el.addEventListener('touchend', (e) => {
    if (!start) return;
    const dy = (e.changedTouches[0]?.clientY ?? start.y) - start.y;
    el.style.transform = '';
    if (dy > 90 && Date.now() - start.t < 800 && innerWidth < 900) zavri();
    start = null;
  });
}

// ------------------------------------------------------------------ klávesové zkratky
/** akce: { objevuj, kviz, vrstvy, hledat, mereni, pas, domu }; smi(): zkratky jen na glóbu (ne ve vesmíru, kvízu…) */
export function zkratky(akce, smi = () => true) {
  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented || e.target.closest?.('input, textarea, select, [contenteditable]') || document.querySelector('dialog[open]') || !smi()) return;
    const mapa = { o: 'objevuj', k: 'kviz', v: 'vrstvy', h: 'hledat', m: 'mereni', p: 'pas', d: 'domu' };
    const a = mapa[e.key.toLowerCase()];
    if (a && akce[a]) {
      e.preventDefault();
      akce[a]();
    }
  });
}

// ------------------------------------------------------------------ upozornění na offline
export function hlidejPripojeni(zobrazStav) {
  const odznak = h('span', { class: 'offline-odznak', hidden: navigator.onLine, title: 'Bez internetu', 'aria-label': 'Bez internetu' }, '📴');
  document.querySelector('.logo div')?.append(odznak);
  addEventListener('offline', () => {
    odznak.hidden = false;
    zobrazStav('📴 Vypadl internet. Glóbus, kvízy, hry a uložené mapy fungují dál; fotky, články, rádia a počasí počkají, až se připojíš.', 8000);
  });
  addEventListener('online', () => {
    odznak.hidden = true;
    zobrazStav('📶 Internet je zpátky.', 3000);
  });
  return odznak;
}
