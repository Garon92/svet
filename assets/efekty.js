// Drobné efekty a nastavení zobrazení: zvuky (tóny z Web Audio – žádné soubory ke stažení), konfety při výhře
// a větší písmo. Zvuky i písmo jdou přepnout v nápovědě (⚙️ Nastavení); pamatuje si to prohlížeč.

const KLIC_ZVUKY = 'globus-zvuky';
const KLIC_PISMO = 'globus-pismo';

function cti(klic) {
  try { return localStorage.getItem(klic); } catch { return null; } // soukromé okno
}
function zapis(klic, hodnota) {
  try { localStorage.setItem(klic, hodnota); } catch { /* soukromé okno */ }
}
// Hlasitost zvukových efektů zvlášť od hlasu (C045): 0–1, výchozí plná.
const KLIC_HLASITOST = 'globus-hlasitost-efektu';
export const hlasitostEfektu = () => { const x = cti(KLIC_HLASITOST); const n = Number(x); return x === null || !Number.isFinite(n) ? 1 : Math.min(1, Math.max(0, n)); };
export function nastavHlasitostEfektu(v) { zapis(KLIC_HLASITOST, String(Math.min(1, Math.max(0, Number(v) || 0)))); }

// ------------------------------------------------------------ zvuky
export const zvukyZapnute = () => cti(KLIC_ZVUKY) !== '0';
export const nastavZvuky = (zapnout) => zapis(KLIC_ZVUKY, zapnout ? '1' : '0');
// Zvuk správné a špatné odpovědi zvlášť (C075) – citlivější dítě si může vypnout jen „chybový“ tón a ostatní zvuky nechat.
const KLIC_ZVUKY_ODPOVEDI = 'globus-zvuky-odpovedi';
export const zvukyOdpovedi = () => cti(KLIC_ZVUKY_ODPOVEDI) !== '0';
export const nastavZvukyOdpovedi = (zapnout) => zapis(KLIC_ZVUKY_ODPOVEDI, zapnout ? '1' : '0');

// [kmitočet Hz, začátek s, délka s]
const MELODIE = {
  ok: [[660, 0, 0.1], [880, 0.08, 0.16]],
  chyba: [[247, 0, 0.12], [196, 0.1, 0.2]],
  vyhra: [[523, 0, 0.13], [659, 0.12, 0.13], [784, 0.24, 0.13], [1047, 0.36, 0.34]],
  odznak: [[784, 0, 0.11], [988, 0.1, 0.11], [1319, 0.2, 0.26]],
  dilek: [[587, 0, 0.08], [784, 0.07, 0.12]],
};
let zvukovy = null;
let usnout = null; // po minutě ticha se zvukový kontext uspí (šetří baterii, A077)

const klid = () => document.body?.classList.contains('p-klid');
export function zvuk(druh) {
  const tony = MELODIE[druh];
  if (klid()) return;
  // Krátké zavibrování u odpovědi (umí to hlavně telefony s Androidem; iPad vibrace nemá).
  if ((druh === 'ok' || druh === 'chyba') && zvukyZapnute()) try { navigator.vibrate?.(druh === 'ok' ? 25 : [40, 50, 40]); } catch { /* nic */ }
  if (!tony || !zvukyZapnute()) return;
  if ((druh === 'ok' || druh === 'chyba') && !zvukyOdpovedi()) return;
  try {
    zvukovy ||= new (window.AudioContext || window.webkitAudioContext)();
    if (zvukovy.state === 'suspended') zvukovy.resume();
    const t0 = zvukovy.currentTime + 0.02;
    // Když zrovna mluví hlas, je efekt tišší – ať nepřehluší čtení.
    const hlasitost = (window.speechSynthesis?.speaking ? 0.06 : 0.16) * hlasitostEfektu();
    if (hlasitost < 0.001) return;
    for (const [f, od, delka] of tony) {
      const o = zvukovy.createOscillator();
      const g = zvukovy.createGain();
      o.type = druh === 'chyba' ? 'triangle' : 'sine';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0 + od);
      g.gain.exponentialRampToValueAtTime(hlasitost, t0 + od + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + od + delka);
      o.connect(g).connect(zvukovy.destination);
      o.start(t0 + od);
      o.stop(t0 + od + delka + 0.05);
    }
    clearTimeout(usnout);
    usnout = setTimeout(() => { try { if (zvukovy?.state === 'running') zvukovy.suspend(); } catch { /* nic */ } }, 60_000);
  } catch { /* prohlížeč bez Web Audio – hraje se potichu */ }
}

// ------------------------------------------------------------ konfety
const BARVY = ['#ffcf5a', '#58c4ff', '#ff5b5b', '#5fd48a', '#c58cff', '#ffa94d'];

export function konfety(pocet = 110) {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || document.body.classList.contains('p-bezAnimaci') || klid()) return;
  const platno = document.createElement('canvas');
  platno.className = 'konfety';
  platno.setAttribute('aria-hidden', 'true');
  const w = window.innerWidth;
  const v = window.innerHeight;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  platno.width = w * dpr;
  platno.height = v * dpr;
  document.body.append(platno);
  const g = platno.getContext('2d');
  g.scale(dpr, dpr);
  const kusy = Array.from({ length: pocet }, () => ({
    x: w * (0.25 + Math.random() * 0.5), y: v * 0.4,
    vx: (Math.random() - 0.5) * 12, vy: -7 - Math.random() * 9,
    uhel: Math.random() * Math.PI, toceni: (Math.random() - 0.5) * 0.35,
    sirka: 6 + Math.random() * 7, vyska: 4 + Math.random() * 5, barva: BARVY[Math.floor(Math.random() * BARVY.length)],
  }));
  const start = performance.now();
  const krok = (t) => {
    g.clearRect(0, 0, w, v);
    for (const k of kusy) {
      k.vy += 0.28;
      k.vx *= 0.985;
      k.x += k.vx;
      k.y += k.vy;
      k.uhel += k.toceni;
      g.save();
      g.translate(k.x, k.y);
      g.rotate(k.uhel);
      g.fillStyle = k.barva;
      g.fillRect(-k.sirka / 2, -k.vyska / 2, k.sirka, k.vyska * Math.abs(Math.cos(k.uhel * 1.7)));
      g.restore();
    }
    if (t - start < 2800) requestAnimationFrame(krok);
    else platno.remove();
  };
  requestAnimationFrame(krok);
}

// Výhra: konfety a fanfára najednou.
export function oslava() {
  konfety();
  zvuk('vyhra');
}

// ------------------------------------------------------------ výrazné panely (neprůhledné pozadí – lépe se čte nad pestrou mapou)
const KLIC_PANELY = 'globus-panely';
// Bez vlastní volby podle zařízení: „Omezit průhlednost“ (prefers-reduced-transparency) = plné panely.
const systemBezPruhlednosti = () => !!window.matchMedia?.('(prefers-reduced-transparency: reduce)').matches;
export const vyraznePanely = () => { const v = cti(KLIC_PANELY); return v === null ? systemBezPruhlednosti() : v === '1'; };
export function nastavPanely(zapnout) {
  zapis(KLIC_PANELY, zapnout ? '1' : '0');
  document.documentElement.classList.toggle('vyrazne-panely', zapnout);
}
document.documentElement.classList.toggle('vyrazne-panely', vyraznePanely());
window.matchMedia?.('(prefers-reduced-transparency: reduce)').addEventListener?.('change', () => document.documentElement.classList.toggle('vyrazne-panely', vyraznePanely()));

// ------------------------------------------------------------ větší písmo
export const vetsiPismo = () => cti(KLIC_PISMO) === '1';
export function nastavPismo(zapnout) {
  zapis(KLIC_PISMO, zapnout ? '1' : '0');
  document.documentElement.classList.toggle('velke-pismo', zapnout);
  document.dispatchEvent(new CustomEvent('globus-pismo'));
}
document.documentElement.classList.toggle('velke-pismo', vetsiPismo());

// ------------------------------------------------------------ úsporný režim (starší tablety: méně animací a výpočtů)
const KLIC_USPORA = 'globus-uspora';
export const usporny = () => cti(KLIC_USPORA) === '1';
export const uspornyNastaven = () => cti(KLIC_USPORA) !== null;
export function nastavUsporu(zapnout) {
  zapis(KLIC_USPORA, zapnout ? '1' : '0');
  document.documentElement.classList.toggle('uspora', zapnout);
  dispatchEvent(new CustomEvent('globus-uspora', { detail: zapnout }));
}
document.documentElement.classList.toggle('uspora', usporny());
// Slabší zařízení (málo paměti nebo jader procesoru) – úsporný režim se mu jednou nabídne.
export const slabeZarizeni = () => (navigator.deviceMemory > 0 && navigator.deviceMemory <= 2) || (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 2);
