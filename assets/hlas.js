// Předčítání česky přes Web Speech API – funguje bez serveru, pokud má zařízení český hlas
// (iPad, iPhone, Mac a Android ho mají; na Windows záleží na prohlížeči a nainstalovaných hlasech).
// Delší text se čte po větách (Chrome by jinak dlouhé čtení po chvíli utnul) a čtená věta se dá zvýraznit.
// Tlačítko 🔊 při čtení ukazuje ⏹ – dalším klepnutím se čtení zastaví.
// Režim „Čti mi nahlas“ (horní lišta, nápověda → Nastavení): karty, otázky, vysvětlení, kroky výprav a oznámení se přečtou samy.
const podpora = typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
let hlasy = [];
const KLIC_CTENI = 'globus-cti-nahlas';
const KLIC_RYCHLOST = 'globus-hlas-rychlost';
export const RYCHLOSTI_CTENI = { pomalu: ['🐢 Pomalu', 0.72], normalne: ['Normálně', 0.9], rychle: ['🐇 Rychleji', 1.08] };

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

const cti = (klic) => { try { return localStorage.getItem(klic); } catch { return null; } };
const zapis = (klic, hodnota) => { try { localStorage.setItem(klic, hodnota); } catch { /* soukromé okno */ } };

// Režim „Čti mi nahlas“ – co se objeví, to se samo přečte.
export const ctiNahlas = () => cti(KLIC_CTENI) === '1';
export function nastavCteni(zapnout) {
  zapis(KLIC_CTENI, zapnout ? '1' : '0');
  if (typeof document !== 'undefined') {
    document.body.classList.toggle('cti-nahlas', !!zapnout);
    document.dispatchEvent(new CustomEvent('globus-cteni', { detail: !!zapnout }));
  }
  if (!zapnout) ztlum();
}
if (typeof document !== 'undefined') document.body.classList.toggle('cti-nahlas', ctiNahlas());

export const rychlostCteni = () => (RYCHLOSTI_CTENI[cti(KLIC_RYCHLOST)] ? cti(KLIC_RYCHLOST) : 'normalne');
export const nastavRychlost = (k) => zapis(KLIC_RYCHLOST, RYCHLOSTI_CTENI[k] ? k : 'normalne');

const bezEmoji = (t) => String(t ?? '').replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}️‍⃣]/gu, ' ').replace(/\s+/g, ' ').trim();

// Text → věty (krátké kousky jako „s. š.“ nebo „1. 12.“ se přilepí k další větě, ať se nečte po slovech).
export function rozdelNaVety(text) {
  const casti = String(text ?? '').match(/[^.!?…]+(?:[.!?…]+["“”»)]*|$)\s*/g) || [];
  const vety = [];
  for (const c of casti) {
    const t = c.replace(/\s+/g, ' ');
    if (!t.trim()) continue;
    // Pokračování věty (malé písmeno nebo číslo po tečce: „42. největší“, „1. 12.“) se přilepí k předchozí.
    const pokracuje = /^\s*[\p{Ll}\d]/u.test(t);
    if (vety.length && (pokracuje || vety[vety.length - 1].trim().length < 18 || t.trim().length < 6)) vety[vety.length - 1] += t;
    else vety.push(t);
  }
  return vety.map((v) => v.trim()).filter(Boolean);
}

// Co se právě čte: tlačítko (ukazuje ⏹) a zvýrazněné věty.
let aktivni = null;
let poradi = 0;
function uvolni() {
  if (aktivni?.tlacitko) {
    const b = aktivni.tlacitko;
    b.classList.remove('mluvi');
    b.textContent = b.dataset.text || '🔊';
    b.setAttribute('aria-label', b.dataset.popis || 'Přečíst nahlas');
    b.setAttribute('aria-pressed', 'false');
  }
  for (const el of document.querySelectorAll('.veta.cte-se')) el.classList.remove('cte-se');
  aktivni = null;
}

export const mluviSe = () => podpora && (speechSynthesis.speaking || speechSynthesis.pending);

// Přečte text (nebo `casti` – už rozdělené věty); `onEnd` se zavolá po dočtení (i když čtení selže nebo se přeruší),
// `onVeta(i)` při začátku každé věty. Vrací false, když číst nejde.
export function mluv(text, { onEnd, tlacitko, casti, onVeta } = {}) {
  const vety = (casti || rozdelNaVety(bezEmoji(text))).map(bezEmoji).filter(Boolean);
  if (!podpora || !vety.length || !hlasy.length) return false;
  ztlum();
  const id = ++poradi;
  if (tlacitko) {
    aktivni = { tlacitko };
    tlacitko.classList.add('mluvi');
    tlacitko.textContent = tlacitko.dataset.text ? '⏹ Zastavit' : '⏹';
    tlacitko.setAttribute('aria-label', 'Zastavit čtení');
    tlacitko.setAttribute('aria-pressed', 'true');
  } else aktivni = {};
  const hlas = hlasy.find((v) => v.localService) || hlasy[0];
  const rychlost = RYCHLOSTI_CTENI[rychlostCteni()][1];
  let hotovo = false;
  const konec = () => {
    if (hotovo) return;
    hotovo = true;
    if (id === poradi) uvolni();
    onEnd?.();
  };
  vety.forEach((veta, i) => {
    const u = new SpeechSynthesisUtterance(veta);
    u.lang = 'cs-CZ';
    u.voice = hlas;
    u.rate = rychlost;
    u.onstart = () => { if (id === poradi) onVeta?.(i); };
    if (i === vety.length - 1) u.onend = konec;
    u.onerror = konec;
    speechSynthesis.speak(u);
  });
  return true;
}

export function ztlum() {
  poradi += 1;
  if (podpora) speechSynthesis.cancel();
  if (typeof document !== 'undefined') uvolni();
  clearTimeout(cekaniSam);
}

// Text prvku bez tlačítek a skrytých částí (to, co je opravdu vidět a dává smysl přečíst).
export function textPrvku(el) {
  if (!el) return '';
  const kopie = el.cloneNode(true);
  for (const x of kopie.querySelectorAll('button, .tlacitko-hlas, [hidden], [aria-hidden="true"], script, style')) x.remove();
  // Mezi prvky mezera („643 801 km²“ + „42. největší“ by se jinak slilo do jednoho slova).
  for (const x of kopie.querySelectorAll('*')) { x.prepend(' '); x.append(' '); }
  return kopie.textContent.replace(/\s+([.,;:!?])/g, '$1').replace(/\s+/g, ' ').trim();
}

// Přečte prvek (odstavec) a zvýrazní větu, která se právě čte. `uvod` (třeba nadpis) se přečte před ním.
export function ctiPrvek(el, { tlacitko, onEnd, uvod } = {}) {
  if (!el) return false;
  let spany = [...el.querySelectorAll(':scope > .veta')];
  // Prostý text (bez odkazů a tučného písma uvnitř) jde rozdělit na věty a zvýrazňovat.
  if (!spany.length && [...el.childNodes].every((n) => n.nodeType === 3 || n.classList?.contains('tlacitko-hlas'))) {
    const tlacitka = [...el.querySelectorAll(':scope > .tlacitko-hlas')];
    const text = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('');
    if (text.trim()) {
      el.replaceChildren(...rozdelNaVety(text).map((v) => {
        const s = document.createElement('span');
        s.className = 'veta';
        s.textContent = `${v} `;
        return s;
      }), ...tlacitka);
      spany = [...el.querySelectorAll(':scope > .veta')];
    }
  }
  const odUvodu = uvod ? 1 : 0;
  if (spany.length) {
    return mluv(null, {
      casti: [...(uvod ? [uvod] : []), ...spany.map((s) => s.textContent)], tlacitko, onEnd,
      onVeta: (i) => spany.forEach((s, j) => s.classList.toggle('cte-se', j === i - odUvodu)),
    });
  }
  return mluv(`${uvod ? `${uvod}. ` : ''}${textPrvku(el)}`, { tlacitko, onEnd });
}

function tlacitko(popis, napis, akce) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `tlacitko-hlas${napis ? ' s-textem' : ''}`;
  b.title = popis;
  b.dataset.popis = popis;
  if (napis) b.dataset.text = napis;
  b.textContent = napis || '🔊';
  b.setAttribute('aria-label', popis);
  b.setAttribute('aria-pressed', 'false');
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    e.preventDefault();
    // Druhé klepnutí během čtení čtení zastaví.
    if (aktivni?.tlacitko === b) return ztlum();
    akce(b);
  });
  return b;
}

// Tlačítko „přečti“: `text` může být funkce (text se zjistí až při kliknutí). `h` zůstává kvůli dřívějšímu volání.
export function tlacitkoHlas(_h, text, popis = 'Přečíst nahlas', { napis } = {}) {
  return tlacitko(popis, napis, (b) => mluv(typeof text === 'function' ? text() : text, { tlacitko: b }));
}

// Tlačítko, které přečte prvek se zvýrazněním vět (`prvek` může být funkce – prvek se najde až při kliknutí).
export function tlacitkoCti(prvek, popis = 'Přečíst nahlas', { napis, uvod } = {}) {
  return tlacitko(popis, napis, (b) => {
    const el = typeof prvek === 'function' ? prvek() : prvek;
    if (el) ctiPrvek(el, { tlacitko: b, uvod: typeof uvod === 'function' ? uvod() : uvod });
  });
}

// V režimu „Čti mi nahlas“ přečíst samo (s malým zpožděním – víc věcí najednou = přečte se ta poslední).
// `neprerusovat`: nečíst, když se zrovna čte něco jiného (oznámení přes rozečtenou kartu).
let cekaniSam = null;
export function ctiSam(text, { zpozdeni = 350, neprerusovat = false, prvek, uvod } = {}) {
  if (!ctiNahlas() || !umiCesky()) return;
  clearTimeout(cekaniSam);
  cekaniSam = setTimeout(() => {
    if (neprerusovat && mluviSe()) return;
    const el = typeof prvek === 'function' ? prvek() : prvek;
    if (el?.isConnected) ctiPrvek(el, { uvod: typeof uvod === 'function' ? uvod() : uvod });
    else {
      const t = typeof text === 'function' ? text() : text;
      if (t) mluv(t);
    }
  }, zpozdeni);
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
  ztlum();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = hlas.lang;
  u.voice = hlas;
  u.rate = 0.85;
  speechSynthesis.speak(u);
  return true;
}
