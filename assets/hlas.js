// Předčítání česky přes Web Speech API – funguje bez serveru, pokud má zařízení český hlas
// (iPad, iPhone, Mac a Android ho mají; na Windows záleží na prohlížeči a nainstalovaných hlasech).
const podpora = typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
let hlasy = [];

function nactiHlasy() {
  hlasy = speechSynthesis.getVoices().filter((v) => v.lang?.toLowerCase().replace('_', '-').startsWith('cs'));
  // Tlačítka 🔊 se ukážou jen tam, kde je opravdu český hlas – jinak by česká slova četl anglický.
  document.body.classList.toggle('hlas-ok', hlasy.length > 0);
}

if (podpora) {
  nactiHlasy();
  speechSynthesis.addEventListener?.('voiceschanged', nactiHlasy);
}

export const umiCesky = () => hlasy.length > 0;

// Přečte text; `onEnd` se zavolá po dočtení (i když čtení selže), vrací false, když číst nejde.
const bezEmoji = (t) => t.replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}\uFE0F\u200D\u20E3]/gu, ' ').replace(/\s+/g, ' ').trim();

export function mluv(text, { onEnd } = {}) {
  if (!podpora || !text || !hlasy.length) return false;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(bezEmoji(text));
  u.lang = 'cs-CZ';
  u.voice = hlasy.find((v) => v.localService) || hlasy[0];
  u.rate = 0.9;
  if (onEnd) {
    let hotovo = false;
    const konec = () => { if (!hotovo) { hotovo = true; onEnd(); } };
    u.onend = konec;
    u.onerror = konec;
  }
  speechSynthesis.speak(u);
  return true;
}

export function ztlum() {
  if (podpora) speechSynthesis.cancel();
}

// Tlačítko „přečti“: `text` může být funkce (text se zjistí až při kliknutí).
export function tlacitkoHlas(h, text, popis = 'Přečíst nahlas') {
  return h('button', {
    type: 'button', class: 'tlacitko-hlas', title: popis, 'aria-label': popis,
    onclick: (e) => { e.stopPropagation(); mluv(typeof text === 'function' ? text() : text); },
  }, '🔊');
}

// Přečte text v cizím jazyce, když na to má zařízení hlas (jinak vrací false).
function hlasPro(jazyk) {
  if (!podpora) return null;
  const kod = jazyk.toLowerCase();
  const zaklad = kod.split('-')[0];
  const vsechny = speechSynthesis.getVoices();
  const norm = (v) => v.lang?.toLowerCase().replace('_', '-') || '';
  return vsechny.find((v) => norm(v) === kod) || vsechny.find((v) => norm(v).split('-')[0] === zaklad) || null;
}
export const umiJazyk = (jazyk) => !!hlasPro(jazyk);
export function mluvJazykem(text, jazyk) {
  const hlas = hlasPro(jazyk);
  if (!hlas || !text) return false;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = hlas.lang;
  u.voice = hlas;
  u.rate = 0.85;
  speechSynthesis.speak(u);
  return true;
}
