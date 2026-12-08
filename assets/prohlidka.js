// Prohlídka za minutu (dávka 562): na přání (dlaždice v Moje → Nastavení a pomoc, 🧭 Stezky na Mapě Glóbusu,
// nápověda, hledání a hlas „prohlídka“) a na novém zařízení jako nabídka po startu (dávka 563, app.js – „Ukaž mi to“,
// nebo Přeskočit). Čtyři kroky ukážou to hlavní přímo na obrazovce: glóbus, hledání, troje dveře dole a 🗺️ Mapu
// Glóbusu. Každý krok jde hned zkusit (pak sám pokračuje), přeskočit tlačítkem Dál, nebo celou prohlídku ukončit
// – Přeskočit vše, ✕ či Esc. Zbytek obrazovky zůstává ovladatelný – rámeček jen ukazuje,
// kam se dívat, nic nezakrývá. Na telefonu mluví o prstech, na počítači o myši; 🔊 přečte krok nahlas (v režimu
// Čti mi nahlas sám).
import { h } from './dom.js?v=8d0538d8';
import { ctiSam, tlacitkoHlas } from './hlas.js?v=8d0538d8';

const dotyk = () => matchMedia('(pointer: coarse)').matches;
const viditelny = (el) => !!el && el.getClientRects().length > 0 && !el.closest('[hidden]');

// cil: prvek, kolem kterého je rámeček (null = celý glóbus, místo rámečku ukazuje ruka); splneno: dítě to právě
// zkusilo (krok se odškrtne a prohlídka sama pokračuje); priprav: co otevřít, aby byl cíl vidět.
export const KROKY = [
  {
    id: 'globus', ikona: '🌍', nadpis: 'Glóbus',
    text: () => (dotyk() ? 'Táhni glóbus prstem a dvěma prsty ho přibliž. Klepni na stát a dozvíš se o něm.'
      : 'Táhni glóbus myší a kolečkem ho přibliž. Klepni na stát a dozvíš se o něm.'),
    cil: () => null,
  },
  {
    id: 'hledani', ikona: '🔎', nadpis: 'Hledání',
    text: () => `Sem napiš, co hledáš: stát, město, zvíře nebo hru.${document.getElementById('hledat-hlasem')?.hidden === false ? ' Nebo klepni na 🎤 a řekni to.' : ''}`,
    cil: () => document.querySelector('.hledani'),
  },
  {
    id: 'dvere', ikona: '🚪', nadpis: 'Troje dveře',
    text: () => '🚀 Objevuj ukáže věci na glóbu, 🎯 Hraj kvízy a hry, 🛂 Moje tvoje sbírky a nastavení. Otevři jedny.',
    cil: () => document.querySelector('.dok'),
  },
  {
    id: 'mapa', ikona: '🗺️', nadpis: 'Mapa Glóbusu',
    text: () => 'Tohle tlačítko ukáže všechno, co glóbus umí, na jedné mapě – i stezky, kudy začít. Klepni na něj.',
    cil: () => document.getElementById('list-mapa'),
  },
];

let aktivni = null;
export const aktivniProhlidka = () => aktivni;

/**
 * api: mapa() → MapLibre mapa, listOtevreny(), otevriList(domov), mapaGlobusu() → ovladač otevřené Mapy Glóbusu | null,
 *   otevriMapu() → otevře Mapu Glóbusu
 */
export function spustProhlidku(api, { od = 0 } = {}) {
  aktivni?.zavri();
  let i = -1;
  let splneno = false;
  let dalsiCasovac = 0;
  const uklid = [];
  const ramecek = h('div', { class: 'prohlidka-ramecek', hidden: true });
  const ruka = h('div', { class: 'prohlidka-ruka', 'aria-hidden': 'true', hidden: true }, '👆');
  const ikona = h('span', { class: 'prohlidka-ikona', 'aria-hidden': 'true' });
  const nadpis = h('h2', { id: 'prohlidka-nadpis', class: 'prohlidka-nadpis' });
  const text = h('p', { id: 'prohlidka-text', class: 'prohlidka-text' });
  const pochvala = h('p', { class: 'prohlidka-pochvala', hidden: true }, '👍 Výborně!');
  const tecky = h('span', { class: 'prohlidka-tecky', 'aria-hidden': 'true' }, ...KROKY.map(() => h('span')));
  const krokText = h('span', { class: 'jen-ctecka' });
  const zpetTl = h('button', { type: 'button', class: 'tlacitko-sekundarni prohlidka-zpet', onclick: () => ukaz(i - 1) }, '‹ Zpět');
  const dalTl = h('button', { type: 'button', class: 'tlacitko-start prohlidka-dal', onclick: () => dal() });
  const zavritTl = h('button', { type: 'button', class: 'zavrit', 'aria-label': 'Ukončit prohlídku', title: 'Ukončit prohlídku', onclick: () => zavri() }, '×');
  const preskocitTl = h('button', { type: 'button', class: 'prohlidka-preskocit', onclick: () => zavri() }, 'Přeskočit vše');
  const bublina = h('div', { class: 'prohlidka-bublina', role: 'dialog', 'aria-modal': 'false', 'aria-labelledby': 'prohlidka-nadpis', 'aria-describedby': 'prohlidka-text' },
    h('div', { class: 'prohlidka-hlava' }, ikona, nadpis, tlacitkoHlas(h, () => `${KROKY[i].nadpis}. ${KROKY[i].text()}`, 'Přečíst krok'), zavritTl),
    h('div', { 'aria-live': 'polite' }, text, pochvala),
    h('div', { class: 'prohlidka-dole' }, tecky, krokText, preskocitTl, zpetTl, dalTl));
  const koren = h('div', { class: 'prohlidka', 'data-krok': '' }, ramecek, ruka, bublina);
  document.body.append(koren);

  // Co krok hlídá: tah nebo přiblížení glóbu rukou, psaní do hledání, otevřená nabídka, otevřená Mapa Glóbusu.
  const map = api.mapa?.();
  const pohybRukou = (e) => { if (e?.originalEvent && KROKY[i]?.id === 'globus') hotovo(); };
  if (map) {
    for (const u of ['dragstart', 'zoomstart', 'rotatestart']) map.on(u, pohybRukou);
    uklid.push(() => { for (const u of ['dragstart', 'zoomstart', 'rotatestart']) map.off(u, pohybRukou); });
  }
  const hledat = document.getElementById('hledat');
  const psani = () => { if (KROKY[i]?.id === 'hledani' && hledat.value.trim().length >= 2) hotovo(); };
  hledat?.addEventListener('input', psani);
  uklid.push(() => hledat?.removeEventListener('input', psani));
  const naKlavesu = (e) => {
    if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    zavri();
  };
  document.addEventListener('keydown', naKlavesu, true);
  uklid.push(() => document.removeEventListener('keydown', naKlavesu, true));

  // Rámeček a bublina sledují cíl (otevřená nabídka, otočený telefon, posunutá stránka) – stačí 4× za vteřinu.
  const hlidac = setInterval(() => {
    const k = KROKY[i];
    if (!k) return;
    if (k.id === 'dvere' && api.listOtevreny?.()) hotovo();
    if (k.id === 'mapa' && api.mapaGlobusu?.()) return dokonci();
    umisti();
  }, 250);
  uklid.push(() => clearInterval(hlidac));
  addEventListener('resize', umisti);
  uklid.push(() => removeEventListener('resize', umisti));

  function umisti() {
    const k = KROKY[i];
    if (!k) return;
    const el = k.cil();
    const r = viditelny(el) ? el.getBoundingClientRect() : null;
    ramecek.hidden = !r;
    ruka.hidden = !!r || k.id !== 'globus';
    if (r) Object.assign(ramecek.style, { left: `${r.left - 6}px`, top: `${r.top - 6}px`, width: `${r.width + 12}px`, height: `${r.height + 12}px` });
    const bw = bublina.offsetWidth;
    const bh = bublina.offsetHeight;
    let x;
    let y;
    if (!r) {
      // Glóbus: bublina dole (nad dokem), ať je glóbus nad ní vidět celý.
      x = (innerWidth - bw) / 2;
      y = innerHeight - bh - (document.querySelector('.dok')?.getBoundingClientRect().height || 60) - 36;
    } else {
      x = r.left + r.width / 2 - bw / 2;
      y = r.top + r.height / 2 < innerHeight / 2 ? r.bottom + 18 : r.top - bh - 18;
    }
    x = Math.min(innerWidth - bw - 10, Math.max(10, x));
    y = Math.min(innerHeight - bh - 10, Math.max(10, y));
    bublina.style.left = `${Math.round(x)}px`;
    bublina.style.top = `${Math.round(y)}px`;
  }

  function ukaz(n) {
    if (n < 0 || n >= KROKY.length) return;
    clearTimeout(dalsiCasovac);
    i = n;
    splneno = false;
    const k = KROKY[i];
    koren.dataset.krok = k.id;
    ikona.textContent = k.ikona;
    nadpis.textContent = k.nadpis;
    text.textContent = k.text();
    pochvala.hidden = true;
    tecky.querySelectorAll('span').forEach((t, j) => { t.className = j < i ? 'hotova' : j === i ? 'ted' : ''; });
    krokText.textContent = `Krok ${i + 1} ze ${KROKY.length}.`;
    zpetTl.hidden = i === 0;
    dalTl.textContent = k.id === 'mapa' ? '🗺️ Otevřít mapu' : 'Dál ›';
    // Poslední krok ukazuje tlačítko v hlavičce nabídky – nabídka se otevře, když zavřená je.
    if (k.id === 'mapa' && !api.listOtevreny?.()) api.otevriList?.('objevuj');
    umisti();
    requestAnimationFrame(umisti);
    // V režimu „Čti mi nahlas“ (malí, nečtenáři) se krok přečte sám.
    ctiSam(`${k.nadpis}. ${k.text()}`);
  }
  // Dítě krok samo zkusilo: pochvala a za chvilku další krok (kdo chce, klepne na Dál hned).
  function hotovo() {
    if (splneno) return;
    splneno = true;
    pochvala.hidden = false;
    tecky.querySelectorAll('span')[i]?.classList.add('hotova');
    umisti();
    const n = i;
    dalsiCasovac = setTimeout(() => { if (i === n && aktivni === ovladac) ukaz(n + 1); }, 1400);
  }
  function dal() {
    if (KROKY[i].id === 'mapa') { api.otevriMapu?.(); return; }
    ukaz(i + 1);
  }
  // Mapa Glóbusu je cíl prohlídky: prohlídka skončí a mapa dole napíše, co dál.
  function dokonci() {
    api.mapaGlobusu?.()?.napoveda?.('🎉 Hotovo! Klepni na kategorii – ukáže, co v ní je.');
    zavri();
  }
  function zavri() {
    if (aktivni !== ovladac) return;
    aktivni = null;
    clearTimeout(dalsiCasovac);
    for (const f of uklid) f();
    koren.remove();
  }
  const ovladac = { zavri, get krok() { return KROKY[i]?.id || null; }, get splneno() { return splneno; }, dal, ukaz };
  aktivni = ovladac;
  ukaz(Math.min(Math.max(0, od), KROKY.length - 1));
  dalTl.focus({ preventScroll: true });
  return ovladac;
}
