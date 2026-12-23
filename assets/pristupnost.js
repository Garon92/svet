// Čitelnost a ovládání pro každého: vysoký kontrast, větší mezery mezi písmeny a řádky, bez animací, velká tlačítka
// na mapě, světlé panely, barvy pro barvoslepé, klávesové zkratky, zvětšení obrázků klepnutím, změna výšky
// panelů, předčítání výsledků hledání a upozornění, když vypadne internet.
import { h } from './dom.js?v=71e46fcf';

const KLIC = 'globus-pristupnost';
export const VOLBY = {
  kontrast: '◐ Vysoký kontrast (černobílé panely, výrazné okraje)',
  citelnost: '🔡 Lepší čitelnost (větší mezery mezi písmeny a řádky)',
  bezAnimaci: '⏸️ Bez animací (glóbus se netočí, přelety jsou okamžité)',
  velkaTlacitka: '👆 Velká tlačítka na mapě (pro malé prsty)',
  svetle: '☀️ Světlé panely',
  barvoslepost: '🎨 Barvy pro barvoslepé (politická a tematické mapy, mapa světadílů, Souboj o mapu)',
  dyslexie: '🔤 Písmo pro snazší čtení (dyslexie)',
  ramecek: '🟨 Výrazný rámeček u ovládání klávesnicí',
  klid: '🤫 Klidný režim (bez zvuků, vibrací a konfet)',
  podleSystemu: '🌓 Světlé panely podle nastavení zařízení',
  sipky: '⬆️ Tlačítka pro posun glóbu (bez tahání prstem)',
  bezGest: '✋ Bez náhodného otáčení a přibližování dvojím ťuknutím',
  slabiky: '✂️ Text v kartách po slabikách (pro začínající čtenáře)',
  pravitko: '📏 Pravítko pro čtení (světlý pruh jde za prstem a drží řádek)',
};
export function nastaveni() { try { return JSON.parse(localStorage.getItem(KLIC) || '{}'); } catch { return {}; } }
export function nastav(klic, zap) {
  const d = nastaveni();
  d[klic] = !!zap;
  try { localStorage.setItem(KLIC, JSON.stringify(d)); } catch { /* soukromé okno */ }
  pouzij(d);
  document.dispatchEvent(new CustomEvent('globus-pristupnost', { detail: d }));
}
const systemSvetle = () => !!window.matchMedia?.('(prefers-color-scheme: light)').matches;
// iPad „Zvýšit kontrast“ (prefers-contrast: more) zapne vysoký kontrast sám – dokud ho rodič v Nastavení nepřepne.
const systemKontrast = () => !!window.matchMedia?.('(prefers-contrast: more)').matches;
export const zapnuto = (k, d = nastaveni()) => (k in d ? !!d[k] : k === 'kontrast' && systemKontrast());
export function pouzij(d = nastaveni()) {
  for (const k of Object.keys(VOLBY)) document.body.classList.toggle(`p-${k}`, zapnuto(k, d));
  if (d.podleSystemu && !d.svetle) document.body.classList.toggle('p-svetle', systemSvetle());
  const v = velikostPisma();
  if (v) document.documentElement.style.setProperty('--pismo', String(v));
}
window.matchMedia?.('(prefers-color-scheme: light)').addEventListener?.('change', () => { if (nastaveni().podleSystemu) pouzij(); });

// Pravítko pro čtení (C029, dyslexie): světlý vodorovný pruh jde za prstem nebo myší a pomáhá udržet řádek.
{
  let pruh = null;
  const pohyb = (e) => {
    if (!document.body.classList.contains('p-pravitko')) return;
    if (!pruh) {
      pruh = h('div', { class: 'pravitko-cteni', 'aria-hidden': 'true' });
      document.body.append(pruh);
    }
    pruh.style.transform = `translateY(${Math.round(e.clientY - 22)}px)`;
  };
  document.addEventListener('pointermove', pohyb, { passive: true });
  document.addEventListener('pointerdown', pohyb, { passive: true });
  document.addEventListener('globus-pristupnost', () => {
    if (!document.body.classList.contains('p-pravitko')) { pruh?.remove(); pruh = null; }
  });
}
window.matchMedia?.('(prefers-contrast: more)').addEventListener?.('change', () => pouzij());

// ------------------------------------------------------------------ fokus po zavření okna (B067)
// Kdo ovládá glóbus klávesnicí, vrátí se po zavření okna na tlačítko, které ho otevřelo (ne na začátek stránky).
// Dotykem ne – na iPadu by se u pole hledání zbytečně vysunula klávesnice.
// Jen když okno zavřela právě stisknutá klávesa (ne kód o chvíli později) a nikdy ne do textového pole – jinak by
// Esc po zavření okna skončil v poli hledání místo v glóbu (a na iPadu by vyjela klávesnice).
{
  let posledniKlavesa = 0;
  let posledniMimoOkno = null;
  document.addEventListener('keydown', (e) => { if (['Tab', 'Enter', ' ', 'Escape'].includes(e.key)) posledniKlavesa = Date.now(); }, true);
  document.addEventListener('pointerdown', () => { posledniKlavesa = 0; }, true);
  document.addEventListener('focusin', (e) => { if (!e.target.closest?.('dialog[open]')) posledniMimoOkno = e.target; }, true);
  // „close“ nebublá, ale zachytávací posluchač na dokumentu ho dostane.
  document.addEventListener('close', (e) => {
    if (!(e.target instanceof HTMLDialogElement) || Date.now() - posledniKlavesa > 1500) return;
    const cil = posledniMimoOkno;
    if (!cil || cil.matches?.('input, textarea, select, [contenteditable="true"]')) return;
    setTimeout(() => {
      if (document.querySelector('dialog[open]') || !cil?.isConnected) return;
      if (document.activeElement && document.activeElement !== document.body) return; // prohlížeč už fokus vrátil sám
      cil.focus?.({ preventScroll: true });
    }, 0);
  }, true);
}

// ------------------------------------------------------------------ velikost písma (posuvník)
const KLIC_PISMO = 'globus-pismo-velikost';
export const velikostPisma = () => { try { return Number(localStorage.getItem(KLIC_PISMO)) || null; } catch { return null; } };
export function nastavVelikostPisma(v) {
  const x = Math.min(1.6, Math.max(0.85, Number(v) || 1));
  try { localStorage.setItem(KLIC_PISMO, String(x)); } catch { /* soukromé okno */ }
  document.documentElement.style.setProperty('--pismo', String(x));
  document.dispatchEvent(new CustomEvent('globus-pismo', { detail: x }));
}
/** Výsledná velikost písma: posuvník, jinak přepínač „Větší písmo“ (1.15), jinak 1. */
export const faktorPisma = () => velikostPisma() || (document.documentElement.classList.contains('velke-pismo') ? 1.15 : 1);

// ------------------------------------------------------------------ tisk pro každého (C031, C093, C094)
// Když je zapnuté VELKÉ PÍSMO, větší písmo nebo vysoký kontrast, upraví se i vytištěné listy: všechny tisky jdou
// přes skrytý rámec .tisk-ramec, do kterého se po zapsání stránky přidá styl (tisk startuje až o chvilku později).
new MutationObserver((zmeny) => {
  for (const z of zmeny) {
    for (const n of z.addedNodes) {
      if (!(n instanceof HTMLIFrameElement) || !n.classList.contains('tisk-ramec')) continue;
      queueMicrotask(() => {
        const doc = n.contentDocument;
        if (!doc?.head) return;
        const css = [];
        if (document.body.classList.contains('velka-pismena')) css.push('body{text-transform:uppercase}');
        const f = Math.min(1.3, faktorPisma());
        if (f > 1.05) css.push(`body{zoom:${f}}`);
        if (zapnuto('kontrast') || f >= 1.25) css.push('.cara,.jmeno,.adresa p,.pole .cara{border-bottom-width:2px!important;border-color:#000!important}svg path{stroke-width:2.6!important;stroke:#000!important}body{color:#000}');
        if (!css.length) return;
        const st = doc.createElement('style');
        st.className = 'tisk-pristupnost';
        st.textContent = css.join('\n');
        doc.head.append(st);
      });
    }
  }
}).observe(document.body, { childList: true });

// ------------------------------------------------------------------ po slabikách
const SAMOHLASKY = 'aáeéěiíoóuúůyý';
/** Rozdělí české slovo na slabiky (zjednodušená pravidla: V-CV, VC-CV, slabikotvorné r/l, ou/au/eu, ch). */
export function slabiky(slovo) {
  const m = slovo.toLowerCase();
  if (slovo.length < 4 || /[0-9]/.test(slovo)) return [slovo];
  const sam = (i) => SAMOHLASKY.includes(m[i]);
  const jadra = [];
  for (let i = 0; i < m.length; i += 1) {
    const slabikotvorne = (m[i] === 'r' || m[i] === 'l') && i > 0 && !sam(i - 1) && (i === m.length - 1 || !sam(i + 1)) && /\p{L}/u.test(m[i - 1]);
    if (!sam(i) && !slabikotvorne) continue;
    const posl = jadra.at(-1);
    if (posl && posl.konec === i - 1 && /^(ou|au|eu)$/.test(m.slice(i - 1, i + 1))) { posl.konec = i; continue; }
    jadra.push({ zac: i, konec: i });
  }
  if (jadra.length < 2) return [slovo];
  const casti = [];
  let od = 0;
  for (let j = 0; j < jadra.length - 1; j += 1) {
    const a = jadra[j].konec;
    const b = jadra[j + 1].zac;
    const shluk = m.slice(a + 1, b);
    const rez = shluk.length <= 1 || shluk === 'ch' ? a + 1 : a + 2 + (shluk.startsWith('ch') ? 1 : 0);
    casti.push(slovo.slice(od, rez));
    od = rez;
  }
  casti.push(slovo.slice(od));
  return casti.filter(Boolean);
}
export const naSlabiky = (text) => text.replace(/\p{L}+/gu, (w) => slabiky(w).join('·'));
const hotove = new WeakSet();
/** Text v odstavcích karty rozdělí na slabiky (tlačítka a nadpisy nechá být). */
export function slabikujPrvek(el) {
  if (!el) return;
  for (const p of el.querySelectorAll('p, dd, li')) {
    if (p.closest('button, .info-ovladani, .stitky')) continue;
    const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (hotove.has(n) || n.parentElement?.closest('button, a')) continue;
      hotove.add(n);
      n.nodeValue = naSlabiky(n.nodeValue);
    }
  }
}

// ------------------------------------------------------------------ tlačítka pro posun glóbu
export function sipkyNaMape(map, zap) {
  document.getElementById('posun-sipky')?.remove();
  if (!zap || !map) return null;
  const krok = 160;
  const tl = (popis, znak, dx, dy) => h('button', { type: 'button', class: 'posun-sipka', 'aria-label': popis, onclick: () => map.panBy([dx, dy], { duration: 350 }) }, znak);
  const el = h('div', { id: 'posun-sipky', class: 'posun-sipky', role: 'group', 'aria-label': 'Posun glóbu' },
    h('span'), tl('Posunout nahoru', '▲', 0, -krok), h('span'),
    tl('Posunout doleva', '◀', -krok, 0), h('button', { type: 'button', class: 'posun-sipka', 'aria-label': 'Přiblížit', onclick: () => map.zoomIn({ duration: 350 }) }, '+'), tl('Posunout doprava', '▶', krok, 0),
    h('span'), tl('Posunout dolů', '▼', 0, krok), h('button', { type: 'button', class: 'posun-sipka', 'aria-label': 'Oddálit', onclick: () => map.zoomOut({ duration: 350 }) }, '−'));
  document.body.append(el);
  return el;
}
/** Bez otáčení dvěma prsty a bez přiblížení dvojím ťuknutím (malé děti ťukají omylem). */
export function gestaNaMape(map, bezGest) {
  if (!map) return;
  if (bezGest) { map.doubleClickZoom.disable(); map.touchZoomRotate.disableRotation(); map.dragRotate.disable(); }
  else { map.doubleClickZoom.enable(); map.touchZoomRotate.enableRotation(); map.dragRotate.enable(); }
}

// ------------------------------------------------------------------ čtecí režim karty
export function cteciRezim(info) {
  let d = document.getElementById('cteci-rezim');
  if (!d) {
    d = h('dialog', { id: 'cteci-rezim', class: 'dialog cteci-rezim', 'aria-label': 'Čtecí režim' });
    document.body.append(d);
  }
  const kopie = info.cloneNode(true);
  for (const x of kopie.querySelectorAll('button, .info-ovladani, input, select, audio, .stitky, script')) x.remove();
  kopie.removeAttribute('id');
  kopie.hidden = false;
  d.replaceChildren(h('form', { method: 'dialog', class: 'cteci-zavrit' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×')), h('div', { class: 'cteci-text' }, ...kopie.childNodes));
  if (!d.open) d.showModal();
  return d;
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
  d.replaceChildren(h('div', { class: 'lupa-hlava' }, h('button', { type: 'button', class: 'zavrit', 'aria-label': 'Zavřít' }, '×')),
    h('div', { class: 'lupa-obsah' }, h('img', { src, alt: popis }), popis ? h('p', {}, popis) : null));
  if (!d.open) d.showModal();
}

// Spodní panel na telefonu. Na výšku má nabídka dvě polohy, kartu lze navíc sbalit na nadpis.
// Tažení patří jen úchytu, aby šlo dál normálně rolovat i ve stanicích a dlouhých článcích.
export function madloPanelu(panel, sbal) {
  const tl = h('button', { type: 'button', class: 'madlo-panelu', 'aria-controls': panel.id, 'aria-label': 'Změnit výšku panelu' });
  const obsah = panel.querySelector('.list-obsah') || panel;
  const vrstvy = () => panel.dataset.stranka?.startsWith('vrstvy:');
  const sbaleno = () => panel.classList.contains('sbaleny');
  const vysoko = () => panel.dataset.vyska === 'velka' || (!sbal && !vrstvy() && !panel.dataset.vyska);
  let tah = null, tazeno = false;

  function popis() {
    if (tah || panel.hidden) return;
    const styl = getComputedStyle(panel);
    if (!styl.getPropertyValue('--vyska-madla')) return;
    const px = (nazev) => parseFloat(styl.getPropertyValue(nazev)) || 0;
    const nad = px('--pod-hlavickou') + px('--misto-oznameni') + px('--rezerva-mapy');
    const lzePridat = obsah.scrollHeight > obsah.clientHeight + 8 && panel.getBoundingClientRect().top > nad + 8;
    if (!sbal) {
      // I po zalomení nadpisu potřebujeme pod ním místo aspoň na jednu volbu.
      const minimum = panel.querySelector('.list-hlava').offsetHeight + px('--vyska-madla') + 108;
      const mala = Math.round(Math.max(minimum, vrstvy() ? innerHeight * 0.46 : Math.min(360, Math.max(240, innerHeight * 0.36))));
      panel.style.setProperty('--mala-nabidka', mala + 'px');
      tl.hidden = !lzePridat && panel.offsetHeight <= mala + 8;
    }
    const smer = sbaleno() || (!vysoko() && lzePridat) ? 'nahoru' : 'dolu';
    if (tl.dataset.smer !== smer) {
      tl.dataset.smer = smer;
      tl.setAttribute('aria-label', smer === 'nahoru' ? 'Zvětšit panel' : 'Zmenšit panel');
    }
  }
  function zmen(nahoru) {
    if (!sbal) panel.dataset.vyska = nahoru ? 'velka' : 'mala';
    else if (nahoru) {
      if (sbaleno()) sbal(false);
      else if (tl.dataset.smer === 'nahoru') panel.dataset.vyska = 'velka';
    } else if (!sbaleno()) {
      if (vysoko() && panel.offsetHeight > innerHeight * 0.58 + 8) delete panel.dataset.vyska;
      else sbal(true);
    }
  }
  const velikost = new ResizeObserver(() => requestAnimationFrame(popis));
  velikost.observe(panel);
  if (!sbal) velikost.observe(panel.querySelector('.list-hlava'));
  const zmeny = new MutationObserver(popis);
  zmeny.observe(panel, { childList: true, attributes: true, attributeFilter: ['class', 'data-stranka', 'data-vyska', 'hidden'] });
  zmeny.observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });

  tl.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.isPrimary || tah) return;
    tazeno = false;
    tah = { id: e.pointerId, y: e.clientY, vyska: panel.offsetHeight, sbaleno: sbaleno(), posun: obsah.scrollTop };
    try { tl.setPointerCapture(e.pointerId); } catch { tah = null; }
  });
  tl.addEventListener('pointermove', (e) => {
    if (tah?.id !== e.pointerId) return;
    const dy = tah.y - e.clientY;
    if (!tazeno && Math.abs(dy) < 6) return;
    tazeno = true;
    if (tah.sbaleno && dy > 0 && sbaleno()) sbal(false);
    panel.style.setProperty('--vyska-pri-tahu', `${Math.round(tah.vyska + dy)}px`);
  });
  function pust(e) {
    if (tah?.id !== e.pointerId) return;
    const zacatek = tah;
    tah = null;
    panel.style.removeProperty('--vyska-pri-tahu');
    if (!tazeno) return;
    const dy = zacatek.y - e.clientY;
    const zmena = e.type === 'pointerup' && Math.abs(dy) >= 26;
    if (zacatek.sbaleno) sbal(!zmena || dy < 0);
    else {
      if (zmena) zmen(dy > 0);
      if (!sbaleno()) obsah.scrollTop = zacatek.posun;
    }
    popis();
  }
  for (const typ of ['pointerup', 'pointercancel', 'lostpointercapture']) tl.addEventListener(typ, pust);
  tl.addEventListener('click', (e) => {
    if (!tazeno || !e.detail) zmen(tl.dataset.smer === 'nahoru');
  });
  tl.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    e.stopPropagation();
    zmen(e.key === 'ArrowUp');
  });
  return tl;
}

// ------------------------------------------------------------------ klávesové zkratky
/** akce: { objevuj, kviz, vrstvy, hledat, mereni, pas, domu, zvirata, rostliny }; smi(): zkratky jen na glóbu (ne ve vesmíru, kvízu…) */
export function zkratky(akce, smi = () => true) {
  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || e.defaultPrevented || e.target.closest?.('input, textarea, select, [contenteditable]') || document.querySelector('dialog[open]') || !smi()) return;
    const mapa = { o: 'objevuj', k: 'kviz', v: 'vrstvy', h: 'hledat', m: 'mereni', p: 'pas', d: 'domu', z: 'zvirata', r: 'rostliny' };
    const a = mapa[e.key.toLowerCase()];
    if (a && akce[a]) {
      e.preventDefault();
      akce[a]();
    }
  });
}

// ------------------------------------------------------------------ upozornění na offline
export function hlidejPripojeni(zobrazStav) {
  // Ikona i krátký text (B082) – „📴 offline“ pozná i dítě, které ikonu nezná; klepnutí vysvětlí, co jde a co ne.
  const odznak = h('button', { type: 'button', class: 'offline-odznak', hidden: navigator.onLine, title: 'Bez internetu', 'aria-label': 'Bez internetu – co funguje?',
    onclick: () => zobrazStav('📴 Teď jsi bez internetu. Glóbus, kvízy, hry a uložené mapy fungují dál; fotky, články, rádia a počasí počkají, až se připojíš.', 8000) },
    '📴', h('span', { class: 'offline-text' }, ' offline'));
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
