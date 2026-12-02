// Pro rodiče a učitele 3 (třetí stovka): plán na týden, vzkaz od rodičů, výsledky žáků z odkazů, statistiky kvízů,
// kalendář aktivity, export do CSV, oslava a diplom za splněný týdenní cíl, přehled jen pro čtení, návod pro rodiče
// a zdroje s licencemi.
import { h } from './dom.js?v=3121700f';
import { aktivita, dnesKlic } from './rodice-zaklad.js?v=3121700f';

const cti = (k, v = null) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? v; } catch { return v; } };
const zapis = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* soukromé okno */ } };
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const DNY = ['Neděle', 'Pondělí', 'Úterý', 'Středa', 'Čtvrtek', 'Pátek', 'Sobota'];
function okno(id, nadpis, popis, ...obsah) {
  let d = document.getElementById(id);
  if (!d) {
    d = h('dialog', { id, class: 'dialog dialog-nastroj', 'aria-labelledby': `${id}-nadpis` });
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    document.body.append(d);
  }
  d.replaceChildren(h('div', { class: 'dialog-hlava' }, h('div', {}, h('h2', { id: `${id}-nadpis` }, nadpis), popis ? h('p', {}, popis) : null),
    h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))), h('div', { class: 'nastroj-obsah' }, ...obsah));
  if (!d.open) d.showModal();
  return d;
}

// ------------------------------------------------------------------ plán na týden
const KLIC_PLAN = 'globus-plan';
export const plan = () => cti(KLIC_PLAN, {});
/** Co je na plánu dnes: klíč tématu kvízu, nebo null. */
export const planDnes = (d = new Date()) => plan()[d.getDay()] || null;
export function sekcePlan({ temata }) {
  const p = plan();
  const volby = [['', '– nic –'], ...Object.entries(temata).filter(([, t]) => t.nazev).map(([k, t]) => [k, t.nazev])];
  return h('section', { class: 'rodice-sekce' }, h('h3', {}, '📅 Plán na týden'),
    h('p', { class: 'poznamka' }, 'Co má dítě který den procvičit. Glóbus mu to ten den připomene a nabídne kvíz.'),
    h('div', { class: 'plan-tydne' }, ...[1, 2, 3, 4, 5, 6, 0].map((den) => {
      const sel = h('select', { class: 'tema-vyber', 'aria-label': `Plán – ${DNY[den]}`, 'data-den': den }, ...volby.map(([k, n]) => h('option', { value: k, selected: p[den] === k }, n)));
      sel.addEventListener('change', () => { const pp = plan(); if (sel.value) pp[den] = sel.value; else delete pp[den]; zapis(KLIC_PLAN, pp); });
      return h('label', {}, h('span', {}, DNY[den]), sel);
    })));
}

// ------------------------------------------------------------------ vzkaz od rodičů
const KLIC_VZKAZ = 'globus-vzkaz';
export function sekceVzkaz() {
  const v = cti(KLIC_VZKAZ, {});
  const pole = h('input', { type: 'text', maxlength: 140, class: 'denik-poznamka', value: v.text || '', placeholder: 'Třeba: Najdi, kam pojedeme v létě na dovolenou! 🏖️', 'aria-label': 'Vzkaz pro dítě' });
  const stav = h('p', { class: 'poznamka', 'aria-live': 'polite' }, v.text && v.precteno ? '✓ Dítě už vzkaz vidělo.' : v.text ? '⏳ Vzkaz čeká na dítě.' : '');
  return h('section', { class: 'rodice-sekce' }, h('h3', {}, '💌 Vzkaz pro dítě'),
    h('p', { class: 'poznamka' }, 'Ukáže se při příštím spuštění glóbu (jednou).'),
    h('div', { class: 'rodice-radek' }, pole, h('button', {
      type: 'button', class: 'tlacitko-sekundarni', onclick: () => { zapis(KLIC_VZKAZ, pole.value.trim() ? { text: pole.value.trim(), precteno: false } : {}); stav.textContent = pole.value.trim() ? '⏳ Vzkaz čeká na dítě.' : 'Vzkaz smazán.'; },
    }, '💾 Uložit')), stav);
}
/** Vzkaz k zobrazení (jednou) – vrátí text a označí ho za přečtený. */
export function vzkazKZobrazeni() {
  const v = cti(KLIC_VZKAZ, {});
  if (!v.text || v.precteno) return null;
  zapis(KLIC_VZKAZ, { ...v, precteno: true });
  return v.text;
}

// ------------------------------------------------------------------ výsledky žáků (učitel)
export function sekceVysledkyZaku({ prectiVysledek }) {
  const pole = h('textarea', { class: 'denik-poznamka vysledky-zaku-pole', rows: 4, placeholder: 'Sem vložte odkazy s výsledky od žáků (každý na nový řádek).', 'aria-label': 'Odkazy s výsledky' });
  const tabulka = h('div', { class: 'vysledky-zaku' });
  const vyhodnot = () => {
    // Odkaz nese zkrácená pole: n = úkol, b = body, z = z kolika, c = chyby, j = jméno, d = den.
    const radky = pole.value.split(/\s+/).map((u) => { try { return new URL(u).searchParams.get('vysledek'); } catch { return null; } }).filter(Boolean).map(prectiVysledek)
      .filter((v) => v && Number.isFinite(v.b) && v.z > 0);
    window.globus && (window.globus.vysledkyZaku = radky.length);
    tabulka.replaceChildren(radky.length ? h('table', { class: 'den-rok' },
      h('thead', {}, h('tr', {}, h('th', {}, 'Žák'), h('th', {}, 'Úkol'), h('th', {}, 'Body'), h('th', {}, 'Chyby'), h('th', {}, 'Den'))),
      h('tbody', {}, ...radky.sort((a, b) => b.b / b.z - a.b / a.z).map((r) => h('tr', {}, h('td', {}, r.j || '?'), h('td', {}, r.n || ''), h('td', {}, `${r.b} z ${r.z}`),
        h('td', {}, (r.c || []).join(', ') || '—'), h('td', {}, r.d || ''))))) : h('p', { class: 'poznamka' }, 'Žádný platný odkaz s výsledkem.'));
  };
  return h('section', { class: 'rodice-sekce' }, h('h3', {}, '🧑‍🏫 Výsledky žáků'),
    h('p', { class: 'poznamka' }, 'Žáci po úkolu pošlou odkaz s výsledkem. Vložte je sem a uvidíte tabulku třídy (nic se nikam neposílá).'),
    pole, h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: vyhodnot }, '📋 Ukázat tabulku'), tabulka);
}

// ------------------------------------------------------------------ statistiky kvízů a kalendář aktivity
export function sekceStatistiky({ temata }) {
  const chyby = cti('globus-kviz-chyby', {});
  const rekordy = cti('globus-kviz-rekordy', {});
  const radky = Object.entries(temata).filter(([, t]) => t.nazev).map(([k, t]) => {
    const n = Object.values(chyby[k] || {}).reduce((s, x) => s + x, 0);
    const nej = Object.entries(rekordy).filter(([kk]) => kk.startsWith(`${k}:`) || kk === k).reduce((m, [, r]) => Math.max(m, r?.body || 0), 0);
    return { k, nazev: t.nazev, chyby: n, nej };
  }).filter((r) => r.chyby || r.nej);
  const max = Math.max(1, ...radky.map((r) => r.chyby));
  return h('section', { class: 'rodice-sekce' }, h('h3', {}, '📈 Kvízy podle témat'),
    radky.length ? h('div', { class: 'statistiky' }, ...radky.sort((a, b) => b.chyby - a.chyby).map((r) => h('div', { class: 'statistika' },
      h('span', {}, r.nazev), h('span', { class: 'statistika-pruh', title: `${r.chyby} chyb` }, h('span', { style: `width:${(r.chyby / max) * 100}%` })),
      h('small', {}, `${r.chyby}× chyba${r.nej ? ` · nejlepší ${r.nej} b.` : ''}`)))) : h('p', { class: 'poznamka' }, 'Zatím žádné kvízy.'));
}
export function kalendarAktivity(dni = 35) {
  const a = aktivita();
  const bunky = [];
  for (let i = dni - 1; i >= 0; i -= 1) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const x = a[dnesKlic(d)] || {};
    const min = x.minuty || 0;
    const uroven = min === 0 ? 0 : min < 10 ? 1 : min < 20 ? 2 : min < 40 ? 3 : 4;
    bunky.push(h('span', { class: `kalendar-den uroven-${uroven}`, title: `${d.getDate()}. ${d.getMonth() + 1}.: ${min} min, ${x.otazky || 0} otázek` }, String(d.getDate())));
  }
  return h('div', { class: 'kalendar-aktivity', role: 'img', 'aria-label': `Aktivita za posledních ${dni} dní` }, ...bunky);
}
export function sekceKalendar() {
  return h('section', { class: 'rodice-sekce' }, h('h3', {}, '🗓️ Aktivita za posledních 5 týdnů'), kalendarAktivity(),
    h('p', { class: 'poznamka' }, 'Čím tmavší políčko, tím déle bylo dítě ten den na glóbu.'),
    h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => stahniCsv() }, '⬇️ Stáhnout jako tabulku (CSV)'));
}
export function csvAktivity() {
  const a = aktivita();
  const sloupce = ['minuty', 'otazky', 'spravne', 'staty', 'lekce'];
  const radky = Object.keys(a).sort().map((den) => [den, ...sloupce.map((k) => a[den][k] || 0)].join(';'));
  return `﻿datum;${sloupce.join(';')}\n${radky.join('\n')}\n`;
}
export function stahniCsv() {
  const url = URL.createObjectURL(new Blob([csvAktivity()], { type: 'text/csv;charset=utf-8' }));
  const a = h('a', { href: url, download: `globus-aktivita-${dnesKlic()}.csv` });
  document.body.append(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1000);
}

// ------------------------------------------------------------------ splněný týdenní cíl: oslava a diplom
/** Vrátí true jednou za týden, když dítě splnilo všechny nastavené cíle. */
export function cilSplnenPoprve(pokrok, cile) {
  const nastavene = Object.entries(cile || {}).filter(([, v]) => v > 0);
  if (!nastavene.length || !nastavene.every(([k, v]) => (pokrok[k] || 0) >= v)) return false;
  const tyden = `${new Date().getFullYear()}-${Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 1)) / 6048e5)}`;
  if (cti('globus-cile-splneno', '') === tyden) return false;
  zapis('globus-cile-splneno', tyden);
  return true;
}
export function tiskniDiplomCile({ jmeno, ikona, cile, pokrok }) {
  const NAZVY = { staty: 'nových států', otazky: 'otázek v kvízech', lekce: 'lekcí', minuty: 'minut na glóbu' };
  const radky = Object.entries(cile).filter(([, v]) => v > 0).map(([k, v]) => `<li>${esc(pokrok[k] || 0)} ${NAZVY[k] || k} (cíl ${esc(v)})</li>`).join('');
  const ram = document.createElement('iframe');
  ram.className = 'tisk-ramec';
  ram.setAttribute('aria-hidden', 'true');
  ram.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0';
  document.body.append(ram);
  ram.contentDocument.open();
  ram.contentDocument.write(`<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Diplom</title><style>body{font-family:Georgia,serif;text-align:center;margin:20mm;
border:6px double #c9a227;padding:16mm}h1{font-size:40px;margin:0}p{font-size:20px}ul{list-style:none;padding:0;font-size:18px}</style></head><body>
<p style="font-size:60px;margin:0">${esc(ikona || '🏅')}</p><h1>Diplom</h1><p>pro <strong>${esc(jmeno || 'cestovatele')}</strong></p><p>za splněný týdenní cíl na Glóbu</p>
<ul>${radky}</ul><p style="font-size:14px;color:#666">${new Date().toLocaleDateString('cs-CZ')}</p></body></html>`);
  ram.contentDocument.close();
  setTimeout(() => { try { ram.contentWindow.print(); } catch { /* nic */ } setTimeout(() => ram.remove(), 60_000); }, 400);
  return ram;
}

// ------------------------------------------------------------------ přehled jen pro čtení (dítě i rodič bez PINu)
export function otevriPrehled({ souhrn, pokrok, cile }) {
  const NAZVY = { staty: '🛂 nové státy', otazky: '🎯 otázky v kvízech', lekce: '🏫 lekce', minuty: '⏱️ minuty' };
  return okno('prehled-cteni', '📊 Můj přehled', 'Jen pro čtení – nic se tu nemění.',
    h('dl', { class: 'fakta' }, h('div', {}, h('dt', {}, 'Objevené státy'), h('dd', {}, String(souhrn.staty))), h('div', {}, h('dt', {}, 'Odznaky'), h('dd', {}, String(souhrn.odznaky))),
      h('div', {}, h('dt', {}, 'Hotové lekce'), h('dd', {}, String(souhrn.lekce)))),
    h('h3', {}, 'Tento týden'),
    h('ul', { class: 'tyden-cisla' }, ...Object.entries(NAZVY).map(([k, n]) => h('li', {}, `${n}: ${pokrok[k] || 0}${cile?.[k] ? ` z ${cile[k]}` : ''}`))),
    h('h3', {}, 'Posledních 5 týdnů'), kalendarAktivity());
}

// ------------------------------------------------------------------ návod pro rodiče a zdroje
export function otevriNavod() {
  const body = [
    ['👧👦', 'Profily dětí', 'Každé dítě má vlastní pas, deník a výsledky. Přepíná se v Pro rodiče (nebo ikonkou v liště, když je dětí víc).'],
    ['🔒', 'PIN rodiče', 'Zamkne nastavení, stránku Pro rodiče a umí vypnout věci z internetu. Bez PINu jde všechno měnit.'],
    ['⏱️', 'Přestávky a hodiny', 'Glóbus umí po nastavené době říct „dej si přestávku“ a mimo povolené hodiny odpočívá.'],
    ['🎯', 'Cíle, plán a odměny', 'Nastavte týdenní cíle, plán na každý den a odměnu za odznaky – dítě je uvidí v pasu.'],
    ['🏫', 'Škola a tisk', 'Lekce podle učiva od 1. třídy, pracovní listy, slepé mapy a testy s klíčem na tisk.'],
    ['📴', 'Bez internetu', 'Přes „Uložit do zařízení“ funguje glóbus i v letadle. Fotky, rádia a počasí potřebují internet.'],
    ['🔐', 'Soukromí', 'Všechno se ukládá jen v tomto prohlížeči. Žádné účty, žádné reklamy, nic se neposílá na náš server.'],
    // iPad krok za krokem (nejčastější otázky rodičů).
    ['📱', 'Glóbus jako aplikace na iPadu', 'V Safari klepněte na Sdílet (čtvereček se šipkou) → „Přidat na plochu“. Glóbus se pak otevírá přes celou obrazovku jako aplikace.'],
    ['🗣️', 'Český hlas na iPadu', 'Nastavení → Přístupnost → Mluvený obsah → Hlasy → Čeština. Stáhněte hlas (třeba Zuzana nebo Iveta, nejlépe „Vylepšený“) – glóbus pak čte hezčí češtinou.'],
    ['🧷', 'Aby dítě neodběhlo z glóbu', 'Nastavení → Přístupnost → Řízený přístup → zapnout a nastavit kód. V glóbu pak třikrát stiskněte horní (boční) tlačítko → Start. Ukončí se zase třemi stisky a kódem.'],
    ['🖨️', 'Tisk z iPadu', 'Slepé mapy a pracovní listy jsou PDF na A4. Otevřete PDF → Sdílet → Tisk (AirPrint). Mapa jde až ke krajům papíru – tiskárna si sama nechá malý okraj.'],
  ];
  // Tipy, jak se s dítětem učit zeměpis (krátce, prakticky, s tím, co glóbus umí).
  const tipy = [
    ['⏱️', 'Krátce a často', 'Deset minut denně udělá víc než hodina jednou za týden. Otázka dne a kvíz na 5 otázek jsou přesně na to.'],
    ['🏠', 'Začněte od domova', 'Najděte spolu váš dům, obec, kraj a řeku, která tudy teče. Domov si uložte do deníku – karty pak ukazují, jak daleko je to od vás.'],
    ['📰', 'Svět ve zprávách', 'Když se v rádiu nebo ve zprávách mluví o nějaké zemi, najděte ji hned spolu na glóbu.'],
    ['🍲', 'Přes jídlo a hudbu', 'Uvařte jídlo z karty státu nebo pusťte rádio ze země, o které si povídáte. Zážitek si dítě zapamatuje líp než seznam.'],
    ['🧳', 'Plánujte výlety', 'Před výletem nebo dovolenou se podívejte na cíl na glóbu: kudy pojedete, jak je to daleko a jaké tam bude počasí.'],
    ['🎲', 'Hrajte spolu', 'Rodinný kvíz, Souboj o mapu nebo pexeso – soutěžit s rodičem děti baví nejvíc. Klidně občas prohrajte.'],
    ['🙋', 'Nechte dítě učit vás', 'Ať vám ukáže, co už umí – zeptejte se, kde leží Peru nebo jakou vlajku má Japonsko. Vysvětlováním se učí nejvíc.'],
    ['🔁', 'Vracejte se k chybám', 'Kvíz si pamatuje, co se nepovedlo. „Procvič chyby“ a vrstva „Co už umím“ ukážou, na co se zaměřit.'],
    ['🛂', 'Sbírejte razítka', 'Pas, odznaky a deník jsou velká motivace. Pochvalte nové razítko a podívejte se spolu, kolik už je objeveno.'],
    ['🖨️', 'Papír a tužka', 'Slepá mapa nebo pracovní list na lednici funguje dlouho. Doplňujte s dítětem jednu oblast týdně.'],
  ];
  const karta = ([i, n, t]) => h('article', { class: 'deti-karta' }, h('h3', {}, `${i} ${n}`), h('p', {}, t));
  okno('navod-rodice', '👪 Jak glóbus používat – pro rodiče', 'Krátký průvodce – co umí a jak ho nastavit na iPadu.',
    ...body.map(karta),
    h('h3', { class: 'navod-tipy-nadpis' }, '💡 Jak se učit zeměpis s dítětem'),
    ...tipy.map((t) => h('article', { class: 'deti-karta navod-tip' }, h('h3', {}, `${t[0]} ${t[1]}`), h('p', {}, t[2]))));
}
export const ZDROJE = [
  ['Mapy a hranice', 'Natural Earth (volné dílo), Česko z OpenStreetMap (© přispěvatelé OSM, ODbL)'],
  ['Satelitní snímky', 'Esri World Imagery (© Esri, Maxar, Earthstar Geographics), NASA GIBS (Blue Marble, VIIRS, MODIS)'],
  ['Údaje o státech', 'Wikidata (CC0), Wikipedie (CC BY-SA) – texty a fotky v kartách s odkazem na článek'],
  ['Zvuky a hymny', 'Wikimedia Commons (volné licence – odkaz na soubor je u každé nahrávky)'],
  ['Počasí a vítr', 'Open-Meteo (CC BY 4.0), srážkový radar RainViewer'],
  ['Vesmír', 'astronomy-engine (MIT), satellite.js (MIT), Aladin Lite (CDS, LGPL-3.0), d3-celestial (BSD), NASA'],
  ['Zemětřesení a ISS', 'USGS (volné dílo), wheretheiss.at; starty raket Launch Library 2 (The Space Devs)'],
  ['Polární záře', 'NOAA SWPC – model OVATION (volné dílo)'],
  ['Tektonické desky', 'P. Bird (2003), PB2002 – data fraxen/tectonicplates (Open Data Commons Attribution 1.0)'],
  ['Mapová knihovna', 'MapLibre GL JS (BSD-3-Clause)'],
  ['Rádia', 'Radio Browser (komunitní databáze); vysílání patří jednotlivým rádiím'],
];
export function otevriZdroje() {
  okno('zdroje-licence', '📚 Zdroje a licence', 'Odkud glóbus bere data a pod jakými licencemi.',
    h('dl', { class: 'zdroje' }, ...ZDROJE.flatMap(([co, odkud]) => [h('dt', {}, co), h('dd', {}, odkud)])),
    h('p', { class: 'zdroje-dik' }, '💚 Děkujeme všem, kdo svá data a fotky sdílejí zdarma – Wikipedii a Wikidatům, OpenStreetMap, NASA, '
      + 'Natural Earth, Wikimedia Commons, Open-Meteo a dalším. Bez nich by glóbus nebyl. Projekt nic neprodává a o podporu nežádá.'),
    h('p', { class: 'poznamka' }, 'Úplný seznam je v souboru README na GitHubu (Garon92/svet).'));
}

// ------------------------------------------------------------------ kontrola služeb (pro rodiče)
export const SLUZBY = [
  ['Wikipedie (články a fotky)', 'https://cs.wikipedia.org/api/rest_v1/page/summary/Praha'],
  ['Satelitní snímky (Esri)', 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/0/0/0'],
  ['Počasí a vítr (Open-Meteo)', 'https://api.open-meteo.com/v1/forecast?latitude=50.08&longitude=14.42&current=temperature_2m'],
  ['Srážkový radar (RainViewer)', 'https://api.rainviewer.com/public/weather-maps.json'],
  ['Fotky a nahrávky (Wikimedia Commons)', 'https://commons.wikimedia.org/w/api.php?action=query&meta=siteinfo&format=json&origin=*'],
  ['Zemětřesení (USGS)', 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/significant_week.geojson'],
  ['Polární záře (NOAA SWPC)', 'https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json'],
];
export async function zkontrolujSluzby(sluzby = SLUZBY) {
  return Promise.all(sluzby.map(async ([nazev, url]) => {
    const start = performance.now();
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 8000);
    try {
      await fetch(url, { mode: 'no-cors', cache: 'no-store', signal: ctl.signal });
      return { nazev, ok: true, ms: Math.round(performance.now() - start) };
    } catch {
      return { nazev, ok: false, ms: null };
    } finally { clearTimeout(t); }
  }));
}
export function sekceSluzby() {
  const vysledek = h('ul', { class: 'tyden-cisla sluzby' });
  return h('section', { class: 'rodice-sekce' }, h('h3', {}, '🩺 Fungují služby z internetu?'),
    h('p', { class: 'poznamka' }, 'Když něco nejde (fotky, počasí, radar), tady zjistíte, která služba neodpovídá.'),
    h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: async (e) => {
      e.currentTarget.disabled = true;
      vysledek.replaceChildren(h('li', {}, '⏳ Zkouším…'));
      const r = await zkontrolujSluzby();
      vysledek.replaceChildren(...r.map((x) => h('li', {}, `${x.ok ? '✅' : '❌'} ${x.nazev}${x.ok ? ` (${x.ms} ms)` : ' – neodpovídá'}`)));
      e.target.disabled = false;
    } }, '🩺 Zkontrolovat'), vysledek);
}
