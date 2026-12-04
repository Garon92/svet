// Titulky ke zvukům: když hraje hymna, hlas zvířete, nástroj nebo rádio, dole se ukáže, co právě zní
// (pro neslyšící, při ztlumeném tabletu i pro malé čtenáře). Jdou vypnout v Nastavení.
const KLIC = 'globus-titulky';
let pruh = null;
let aktivni = null;

export const titulkyZapnute = () => { try { return localStorage.getItem(KLIC) !== '0'; } catch { return true; } };
export function nastavTitulky(zap) {
  try { localStorage.setItem(KLIC, zap ? '1' : '0'); } catch { /* soukromé okno */ }
  if (!zap) skryj();
}

function skryj(audio = null) {
  if (audio && audio !== aktivni) return;
  aktivni = null;
  if (pruh) pruh.hidden = true;
}

/** Ukáže titulek, dokud audio hraje (bez audia na `ms` milisekund). */
export function titulek(text, audio = null, ms = 6000) {
  if (!titulkyZapnute() || !text) return;
  if (!pruh) {
    pruh = document.createElement('p');
    pruh.className = 'titulky';
    pruh.setAttribute('role', 'status');
    pruh.setAttribute('aria-live', 'polite');
    document.querySelector('.mapove-pomucky').append(pruh);
  }
  pruh.textContent = text;
  pruh.hidden = false;
  aktivni = audio;
  clearTimeout(pruh.casovac);
  if (audio) {
    const konec = () => skryj(audio);
    audio.addEventListener('pause', konec, { once: true });
    audio.addEventListener('ended', konec, { once: true });
    audio.addEventListener('error', konec, { once: true });
  } else pruh.casovac = setTimeout(() => skryj(), ms);
}

// Přehrávače v kartách (hymna, hlas zvířete) mají titulek v atributu data-titulek na obalu.
document.addEventListener('play', (e) => {
  const el = e.target;
  if (!(el instanceof HTMLMediaElement)) return;
  const text = el.dataset.titulek || el.closest?.('[data-titulek]')?.dataset.titulek;
  if (text) titulek(text, el);
}, true);
