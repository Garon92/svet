// 🎤 Odpověď hlasem (C017, D084): která z možností zazněla? Sdílí ho rychlé kvízy a Souboj o mapu.
// Nejdřív celé znění (delší má přednost – „Jižní Súdán“ před „Súdán“), pak klíčové slovo („panda“ → „🐼 panda velká“),
// nakonec skoro stejné slovo (překlep rozpoznávání).
import { h } from './dom.js?v=0908fd92';
import { ztlum } from './hlas.js?v=0908fd92';

const normalizuj = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
function rozdilSlov(a, b) {
  if (!a || !b) return 99;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j += 1) d[0][j] = j;
  for (let i = 1; i <= a.length; i += 1) for (let j = 1; j <= b.length; j += 1) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
export function najdiMoznost(prepisy, moznosti) {
  const m = moznosti.map((x) => [x, normalizuj(x)]).filter(([, n]) => n).sort((a, b) => b[1].length - a[1].length);
  const t = prepisy.map(normalizuj).filter(Boolean);
  for (const p of t) {
    const presne = m.find(([, n]) => ` ${p} `.includes(` ${n} `));
    if (presne) return presne[0];
  }
  for (const p of t) {
    const slova = new Set(p.split(' '));
    const shody = m.map(([x, n]) => [x, n.split(' ').filter((s) => s.length >= 4 && slova.has(s)).length]).filter(([, k]) => k > 0).sort((a, b) => b[1] - a[1]);
    if (shody.length && (shody.length === 1 || shody[0][1] > shody[1][1])) return shody[0][0];
  }
  let nej = null;
  for (const p of t) {
    for (const [x, n] of m) {
      const d = Math.min(rozdilSlov(p, n), ...p.split(' ').map((s) => rozdilSlov(s, n)));
      if (d <= Math.max(1, Math.floor(n.length / 4)) && (!nej || d < nej.d)) nej = { x, d };
    }
  }
  return nej?.x ?? null;
}

/**
 * Tlačítko „🎤 Řeknu to“ – jen kde prohlížeč umí rozpoznávat řeč (jinak null).
 * moznosti: texty možností, klikni(m): co udělat se zvolenou možností, zprava: prvek pro „to mezi možnostmi není“.
 */
export function tlacitkoRekniOdpoved({ moznosti, klikni, zprava, jazyk = 'cs-CZ' }) {
  const Rozpoznani = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Rozpoznani) return null;
  const tl = h('button', { type: 'button', class: 'tlacitko-sekundarni kviz-hlasem', 'aria-label': 'Odpovědět hlasem' }, '🎤 Řeknu to');
  tl.addEventListener('click', () => {
    const r = new Rozpoznani();
    r.lang = jazyk;
    r.maxAlternatives = 5;
    tl.classList.add('posloucha');
    tl.textContent = '🎤 Poslouchám…';
    r.onresult = (e) => {
      const prepisy = Array.from(e.results[e.results.length - 1] || [], (x) => x.transcript);
      const shoda = najdiMoznost(prepisy, moznosti.map(String));
      if (shoda != null) klikni(shoda);
      else if (zprava) zprava.textContent = `🎤 Slyšel jsem „${prepisy[0] || '…'}“ – to mezi možnostmi není. Zkus to znovu, nebo klepni.`;
    };
    r.onend = () => { tl.classList.remove('posloucha'); tl.textContent = '🎤 Řeknu to'; };
    r.onerror = r.onend;
    try { ztlum(); r.start(); } catch { r.onend(); }
  });
  return tl;
}

/** 🎤 u textového políčka (E046): co dítě řekne, se napíše do políčka (bez tečky na konci, první písmeno velké). */
export function tlacitkoDiktuj(vstup, { jazyk = 'cs-CZ', popis = 'Říct hlasem' } = {}) {
  const Rozpoznani = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Rozpoznani) return null;
  const tl = h('button', { type: 'button', class: 'tlacitko-sekundarni diktuj-hlasem', 'aria-label': `${popis}: ${vstup.getAttribute('aria-label') || ''}`.trim() }, '🎤');
  tl.addEventListener('click', () => {
    const r = new Rozpoznani();
    r.lang = jazyk;
    tl.classList.add('posloucha');
    r.onresult = (e) => {
      const t = String(e.results[e.results.length - 1]?.[0]?.transcript || '').trim().replace(/[.!?,]+$/, '');
      if (!t) return;
      vstup.value = t[0].toLocaleUpperCase('cs') + t.slice(1);
      vstup.dispatchEvent(new Event('input', { bubbles: true }));
    };
    r.onend = () => tl.classList.remove('posloucha');
    r.onerror = r.onend;
    try { ztlum(); r.start(); } catch { r.onend(); }
  });
  return tl;
}
