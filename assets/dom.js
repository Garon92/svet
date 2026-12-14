// Drobní pomocníci pro práci se stránkou.
export const $ = (s, el = document) => el.querySelector(s);

// Stejné symboly jako ve statické hlavičce a spodní liště v index.html.
export function ikonaSvg(jmeno, velikost) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const use = document.createElementNS(svg.namespaceURI, 'use');
  use.setAttribute('href', '#i-' + jmeno);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('width', velikost);
  svg.setAttribute('height', velikost);
  svg.append(use);
  return svg;
}

// Vytvoří prvek bez innerHTML – texty z Wikipedie apod. se nikdy nevkládají jako HTML.
// Autor a licence fotky z Wikimedia Commons (G087) – licence CC vyžadují uvést autora. Dotaz se pošle až u zobrazené
// fotky a výsledek se pamatuje; bez internetu zůstane jen odkaz na stránku souboru (tam autor i licence jsou).
// HTML z metadat se čte přes DOMParser – nic se z něj nespustí ani nenačte.
const zdrojeFotek = new Map();
export function souborCommons(url) {
  const s = String(url || '');
  const m = /\/wikipedia\/commons\/(?:thumb\/)?[0-9a-f]\/[0-9a-f]{2}\/([^/?#]+)/.exec(s) || /\/wiki\/Special:FilePath\/([^?#]+)/.exec(s);
  if (!m) return null;
  try { return decodeURIComponent(m[1]); } catch { return null; }
}
export function popisekFotky(soubor) {
  if (!soubor) return null;
  const odkaz = h('a', { href: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(soubor.replace(/ /g, '_'))}`, target: '_blank', rel: 'noopener' }, '📷 Wikimedia Commons');
  const el = h('p', { class: 'foto-zdroj' }, odkaz);
  if (!zdrojeFotek.has(soubor)) {
    const u = new URL('https://commons.wikimedia.org/w/api.php');
    const parametry = { action: 'query', format: 'json', formatversion: '2', origin: '*', prop: 'imageinfo', iiprop: 'extmetadata', iiextmetadatafilter: 'Artist|LicenseShortName', titles: `File:${soubor}` };
    for (const [k, v] of Object.entries(parametry)) u.searchParams.set(k, v);
    zdrojeFotek.set(soubor, fetch(u).then((r) => r.json()).then((d) => {
      const m = d.query?.pages?.[0]?.imageinfo?.[0]?.extmetadata || {};
      const autor = (new DOMParser().parseFromString(m.Artist?.value || '', 'text/html').body.textContent || '').replace(/\s+/g, ' ').trim();
      return { autor: autor.length > 70 ? `${autor.slice(0, 68)}…` : autor, licence: m.LicenseShortName?.value || '' };
    }).catch(() => null));
  }
  zdrojeFotek.get(soubor).then((z) => {
    if (z && (z.autor || z.licence)) odkaz.textContent = `📷 ${[z.autor, z.licence].filter(Boolean).join(' · ')} · Wikimedia Commons`;
  });
  return el;
}

// Česká typografie (vlna): jednopísmenná předložka nebo spojka (v, k, s, z, o, u, a, i) nezůstane na konci řádku
// a číslo se nerozdělí („40 000 km“, „12 let“) – pevná mezera místo obyčejné. Pro odstavce textu, ne pro tlačítka.
const VLNA = [
  [/(?<=^|[\s(„“"'–—])([KkSsVvZzOoUuAaIi]) (?=[\p{L}\p{N}„“"'(])/gu, '$1\u00a0'],
  [/(\d) (?=\d{3}(?!\d))/gu, '$1\u00a0'],
  [/(\d) (?=(?:km²|km\/h|km|m²|m|cm|mm|°C|%|kg|t|mil\.|tis\.|mld\.|let|lidí|obyvatel)(?!\p{L}))/gu, '$1\u00a0'],
];
export const vlna = (t) => (typeof t === 'string' ? VLNA.reduce((x, [re, za]) => x.replace(re, za), t) : t);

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
  // Odstavce mají českou typografii (vlna): předložka „v“, „s“, „a“ nezůstane na konci řádku, číslo se neoddělí od jednotky.
  for (const d of deti.flat()) if (d != null && d !== false) el.append(d.nodeType ? d : tag === 'p' ? vlna(String(d)) : String(d));
  return el;
}

// Ostřejší fotka z Wikipedie (F045): souhrn článku dává náhled 330 px – na iPadu je rozmazaný. Wikimedia ale
// povoluje jen standardní šířky (60, 120, 250, 330, 500, 960, 1280, 1920 px; jiné jako 480 nebo 640 odmítne
// chybou 400), proto 500 px, na velké jemné obrazovce 960 px – a nikdy víc, než má originál.
// Všechny fotky ze souhrnu článku (karty vrstev, fotokvízy, fotka po odpovědi) jdou přes tuhle funkci.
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
// Poslední položka je vždy návrat z režimu. V nízkém okně zůstane při rolování na místě.
// Klepnutí na nadpis panel sbalí nebo rozbalí.
export function hlavaSbalovaci(panel, ...obsah) {
  const zavrit = obsah.pop();
  return h('div', {
    class: 'cas-hlava',
    onclick: (e) => { if (!e.target.closest('button, a, input, label')) nastavSbaleni(panel, !panel.classList.contains('sbaleny')); },
  }, h('div', { class: 'cas-udaje' }, ...obsah), zavrit);
}

// Český tvar podle počtu: sTvarem(3, 'stát', 'státy', 'států') → „3 státy“ (1 stát, 2–4 státy, 0 a 5+ států).
export const sTvarem = (n, jeden, dva, pet) => `${n} ${n === 1 ? jeden : n >= 2 && n <= 4 ? dva : pet}`;
// Počet v milionech zaokrouhlený na desetiny: „1 milion“, „3 miliony“, „12 milionů“, s desetinnou čárkou „1,5 milionu“.
const desetiny = new Intl.NumberFormat('cs-CZ', { maximumFractionDigits: 1 });
export function vMilionech(m) {
  const x = Math.round(m * 10) / 10;
  if (!Number.isInteger(x)) return `${desetiny.format(x)} milionu`;
  return `${desetiny.format(x)} ${x === 1 ? 'milion' : x >= 2 && x <= 4 ? 'miliony' : 'milionů'}`;
}
