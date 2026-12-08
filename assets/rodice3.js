// Pro rodiče a učitele 3 (třetí stovka): plán na týden, vzkaz od rodičů, výsledky žáků z odkazů, statistiky kvízů,
// kalendář aktivity, export do CSV, oslava a diplom za splněný týdenní cíl, přehled jen pro čtení, návod pro rodiče
// a zdroje s licencemi.
import { h, sTvarem } from './dom.js?v=42603703';
import { aktivita, dnesKlic, profily } from './rodice-zaklad.js?v=42603703';

const cti = (k, v = null) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? v; } catch { return v; } };
const zapis = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* soukromé okno */ } };
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const DNY = ['Neděle', 'Pondělí', 'Úterý', 'Středa', 'Čtvrtek', 'Pátek', 'Sobota'];
function okno(id, nadpis, popis, ...obsah) {
  let d = document.getElementById(id);
  if (!d) {
    d = h('dialog', { id, class: 'dialog dialog-nastroj', 'aria-labelledby': `${id}-nadpis` });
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
// Vzkaz hlasem (J017): nahrávka je jen v tomhle zařízení (IndexedDB) a nikam se neposílá – každé dítě (profil) má svou.
const MAX_NAHRAVKA = 30; // sekund
let hlasDb = null;
function otevriHlas() {
  hlasDb ||= new Promise((ok) => {
    try {
      const r = indexedDB.open('globus-vzkaz-hlas', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('hlas');
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ok(null);
      r.onblocked = () => ok(null);
    } catch { ok(null); }
  });
  return hlasDb;
}
const hlasy = (mod, fn) => otevriHlas().then((db) => new Promise((ok) => {
  if (!db) { ok(null); return; }
  try {
    const q = fn(db.transaction('hlas', mod).objectStore('hlas'));
    q.onsuccess = () => ok(q.result ?? null);
    q.onerror = () => ok(null);
  } catch { ok(null); }
}));
const klicHlasu = () => `vzkaz-${profily().aktivni}`;
export const nactiHlas = () => hlasy('readonly', (st) => st.get(klicHlasu()));
export const ulozHlas = (blob) => hlasy('readwrite', (st) => st.put(blob, klicHlasu()));
const smazHlas = () => hlasy('readwrite', (st) => st.delete(klicHlasu()));
/** Smazat hlasové vzkazy všech dětí (Soukromí): databázi zavřít a smazat. */
export async function smazHlasoveVzkazy() {
  const db = await hlasDb;
  db?.close();
  hlasDb = null;
  await new Promise((ok) => {
    try {
      const r = indexedDB.deleteDatabase('globus-vzkaz-hlas');
      r.onsuccess = () => ok();
      r.onerror = () => ok();
      r.onblocked = () => ok();
    } catch { ok(); }
  });
}
// Nahrávání hlasu (J017, K222): klepnutí spustí mikrofon, druhé klepnutí (nebo po 30 s) nahrávku ukončí a předá ji
// onHotovo (prázdnou jako null). Ukazatel hlasitosti (K247) ukáže, že mikrofon opravdu slyší – jde jen do analyzátoru,
// do reproduktorů nic.
export const umiNahravat = () => !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined';
function merHlasitost(proud, zmena) {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  let ctx = null;
  try {
    ctx = new AC();
    const an = ctx.createAnalyser();
    an.fftSize = 512;
    ctx.createMediaStreamSource(proud).connect(an);
    Promise.resolve(ctx.resume?.()).catch(() => {});
    const data = new Uint8Array(an.fftSize);
    const id = setInterval(() => {
      an.getByteTimeDomainData(data);
      let s = 0;
      for (const x of data) s += ((x - 128) / 128) ** 2;
      zmena(Math.min(100, Math.round(Math.sqrt(s / data.length) * 400)));
    }, 100);
    return () => { clearInterval(id); Promise.resolve(ctx.close?.()).catch(() => {}); };
  } catch {
    try { Promise.resolve(ctx?.close?.()).catch(() => {}); } catch { /* nic */ }
    return null;
  }
}
function nahravac({ tlacitko, stav, onHotovo }) {
  const pruh = h('span', { class: 'nahravani-pruh' });
  const hlasitost = h('span', { class: 'nahravani-hlasitost', role: 'meter', 'aria-label': 'Hlasitost mikrofonu', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': '0', hidden: true }, pruh);
  let rec = null;
  let casovac = null;
  tlacitko.addEventListener('click', async () => {
    if (rec?.state === 'recording') { rec.stop(); return; }
    if (!umiNahravat()) { stav.textContent = 'Tenhle prohlížeč neumí nahrávat zvuk.'; return; }
    let proud;
    try { proud = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { stav.textContent = 'Bez povolení mikrofonu nejde nahrávat.'; return; }
    const kousky = [];
    const typ = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find((t) => MediaRecorder.isTypeSupported?.(t));
    try { rec = new MediaRecorder(proud, typ ? { mimeType: typ } : undefined); } catch { proud.getTracks().forEach((t) => t.stop()); stav.textContent = 'Nahrávání se nepodařilo spustit.'; return; }
    const napis = tlacitko.textContent;
    const konecMereni = merHlasitost(proud, (x) => { pruh.style.width = `${x}%`; hlasitost.setAttribute('aria-valuenow', String(x)); });
    hlasitost.hidden = !konecMereni;
    rec.ondataavailable = (e) => { if (e.data?.size) kousky.push(e.data); };
    rec.onstop = async () => {
      clearInterval(casovac);
      konecMereni?.();
      hlasitost.hidden = true;
      pruh.style.width = '0%';
      proud.getTracks().forEach((t) => t.stop());
      tlacitko.textContent = napis;
      const blob = new Blob(kousky, { type: rec.mimeType || typ || 'audio/mp4' });
      if (!blob.size) { stav.textContent = 'Nahrávka je prázdná – zkuste to znovu.'; await onHotovo(null); return; }
      await onHotovo(blob);
    };
    rec.start();
    let zbyva = MAX_NAHRAVKA;
    tlacitko.textContent = `⏹️ Hotovo (${zbyva} s)`;
    stav.textContent = '🔴 Nahrávám…';
    casovac = setInterval(() => {
      zbyva -= 1;
      tlacitko.textContent = `⏹️ Hotovo (${zbyva} s)`;
      if (zbyva <= 0 && rec?.state === 'recording') rec.stop();
    }, 1000);
  });
  return { hlasitost, zastav: () => { if (rec?.state === 'recording') rec.stop(); } };
}
// Odpověď dítěte hlasem (K222): po vzkazu od rodičů může dítě odpovědět – nahrávka zůstane v zařízení (každé dítě má
// svou) a rodiče si ji pustí v Pro rodiče u vzkazu.
const klicOdpovedi = () => `odpoved-${profily().aktivni}`;
export const nactiOdpoved = () => hlasy('readonly', (st) => st.get(klicOdpovedi()));
const ulozOdpoved = (blob) => hlasy('readwrite', (st) => st.put(blob, klicOdpovedi()));
const smazOdpoved = () => hlasy('readwrite', (st) => st.delete(klicOdpovedi()));
export function oknoVzkazu({ text = '', prehraj = null } = {}) {
  let d = document.getElementById('vzkaz-od-rodicu');
  if (!d) {
    d = h('dialog', { id: 'vzkaz-od-rodicu', class: 'dialog dialog-nastroj', 'aria-labelledby': 'vzkaz-od-rodicu-nadpis' });
    document.body.append(d);
  }
  const stav = h('p', { class: 'poznamka vzkaz-odpoved-stav', 'aria-live': 'polite' }, 'Chceš rodičům odpovědět? Klepni na 🎙️, řekni jim to a pak klepni na ⏹️.');
  const nahrat = h('button', { type: 'button', class: 'tlacitko-start vzkaz-odpovedet' }, '🎙️ Odpovědět hlasem');
  const nahr = nahravac({ tlacitko: nahrat, stav, onHotovo: async (blob) => {
    if (!blob) return;
    await ulozOdpoved(blob);
    zapis(KLIC_VZKAZ, { ...cti(KLIC_VZKAZ, {}), odpoved: true, odpovedNova: true });
    nahrat.textContent = '🎙️ Nahrát znovu';
    stav.textContent = '✓ Odpověď je uložená – rodiče si ji poslechnou v Pro rodiče.';
  } });
  d.onclose = () => nahr.zastav();
  d.replaceChildren(
    h('div', { class: 'dialog-hlava' }, h('div', {}, h('h2', { id: 'vzkaz-od-rodicu-nadpis' }, '💌 Vzkaz od rodičů')),
      h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))),
    h('div', { class: 'nastroj-obsah' },
      text ? h('p', { class: 'vzkaz-text' }, text) : null,
      prehraj ? h('p', {}, h('button', { type: 'button', class: 'tlacitko-sekundarni vzkaz-znovu', onclick: () => prehraj() }, '▶️ Pustit vzkaz znovu')) : null,
      umiNahravat() ? h('div', { class: 'vzkaz-odpoved-dite' }, h('div', { class: 'rodice-radek vzkaz-hlas' }, nahrat), nahr.hlasitost, stav) : null));
  if (!d.open) d.showModal();
  return d;
}
export function sekceVzkaz() {
  const v = cti(KLIC_VZKAZ, {});
  const pole = h('input', { type: 'text', maxlength: 140, class: 'denik-poznamka', value: v.text || '', placeholder: 'Třeba: Najdi, kam pojedeme v létě na dovolenou! 🏖️', 'aria-label': 'Vzkaz pro dítě' });
  const stav = h('p', { class: 'poznamka', 'aria-live': 'polite' }, (v.text || v.hlas) && v.precteno ? '✓ Dítě už vzkaz vidělo.' : v.text || v.hlas ? '⏳ Vzkaz čeká na dítě.' : '');
  // Nahrávání hlasem: tlačítko spustí mikrofon, druhým klepnutím (nebo po 30 s) se nahrávka uloží.
  const prehravac = h('audio', { controls: true, class: 'vzkaz-prehravac', hidden: true, 'aria-label': 'Nahraný vzkaz' });
  const nahrat = h('button', { type: 'button', class: 'tlacitko-sekundarni vzkaz-nahrat' }, '🎙️ Nahrát hlasem');
  const smazat = h('button', { type: 'button', class: 'tlacitko-sekundarni vzkaz-smazat', hidden: true }, '🗑️ Smazat nahrávku');
  const ukazNahravku = (blob) => {
    if (prehravac.src) URL.revokeObjectURL(prehravac.src);
    if (blob) prehravac.src = URL.createObjectURL(blob); else prehravac.removeAttribute('src');
    prehravac.hidden = !blob;
    smazat.hidden = !blob;
    nahrat.textContent = blob ? '🎙️ Nahrát znovu' : '🎙️ Nahrát hlasem';
  };
  if (v.hlas) nactiHlas().then((b) => { if (b) ukazNahravku(b); });
  const nahr = nahravac({ tlacitko: nahrat, stav, onHotovo: async (blob) => {
    if (!blob) { ukazNahravku(null); return; }
    await ulozHlas(blob);
    zapis(KLIC_VZKAZ, { ...cti(KLIC_VZKAZ, {}), hlas: true, precteno: false });
    ukazNahravku(blob);
    stav.textContent = '⏳ Hlasový vzkaz čeká na dítě.';
  } });
  smazat.onclick = async () => {
    await smazHlas();
    const vv = cti(KLIC_VZKAZ, {});
    delete vv.hlas;
    zapis(KLIC_VZKAZ, vv.text || vv.odpoved ? vv : {});
    ukazNahravku(null);
    stav.textContent = 'Nahrávka smazána.';
  };
  // Odpověď dítěte hlasem (K222) – dítě ji nahraje v okně vzkazu.
  const odpovedPrehravac = h('audio', { controls: true, class: 'vzkaz-odpoved-prehravac', 'aria-label': 'Odpověď dítěte' });
  const odpoved = h('div', { class: 'vzkaz-odpoved', hidden: true }, h('p', {}, h('strong', {}, '💬 Odpověď dítěte')), odpovedPrehravac,
    h('button', { type: 'button', class: 'tlacitko-sekundarni vzkaz-odpoved-smazat', onclick: async () => {
      await smazOdpoved();
      const vv = cti(KLIC_VZKAZ, {});
      delete vv.odpoved;
      delete vv.odpovedNova;
      zapis(KLIC_VZKAZ, vv.text || vv.hlas ? vv : {});
      if (odpovedPrehravac.src) URL.revokeObjectURL(odpovedPrehravac.src);
      odpovedPrehravac.removeAttribute('src');
      odpoved.hidden = true;
    } }, '🗑️ Smazat odpověď'));
  if (v.odpoved) {
    nactiOdpoved().then((b) => {
      if (!b) return;
      odpovedPrehravac.src = URL.createObjectURL(b);
      odpoved.hidden = false;
      if (v.odpovedNova) zapis(KLIC_VZKAZ, { ...cti(KLIC_VZKAZ, {}), odpovedNova: false });
    });
  }
  return h('section', { class: 'rodice-sekce' }, h('h3', {}, v.odpovedNova ? '💌 Vzkaz pro dítě · 💬 nová odpověď!' : '💌 Vzkaz pro dítě'),
    h('p', { class: 'poznamka' }, 'Ukáže se při příštím spuštění glóbu (jednou). Vzkaz můžete i namluvit – nahrávka zůstane jen v tomhle zařízení. Dítě vám může odpovědět hlasem.'),
    h('div', { class: 'rodice-radek' }, pole, h('button', {
      type: 'button', class: 'tlacitko-sekundarni', onclick: () => {
        const cur = cti(KLIC_VZKAZ, {});
        const hlas = !!cur.hlas;
        const text = pole.value.trim();
        // Odpověď dítěte zůstane i po novém vzkazu.
        const odp = cur.odpoved ? { odpoved: true, ...(cur.odpovedNova ? { odpovedNova: true } : {}) } : {};
        zapis(KLIC_VZKAZ, text || hlas ? { ...(text ? { text } : {}), ...(hlas ? { hlas } : {}), precteno: false, ...odp } : odp);
        stav.textContent = text || hlas ? '⏳ Vzkaz čeká na dítě.' : 'Vzkaz smazán.';
      },
    }, '💾 Uložit')),
    h('div', { class: 'rodice-radek vzkaz-hlas' }, nahrat, smazat), nahr.hlasitost, prehravac, stav, odpoved);
}
/** Vzkaz k zobrazení (jednou) – vrátí text a označí ho za přečtený. Vzkaz s nahrávkou ukazuje hlasovyVzkaz(). */
export function vzkazKZobrazeni() {
  const v = cti(KLIC_VZKAZ, {});
  if (!v.text || v.precteno || v.hlas) return null;
  zapis(KLIC_VZKAZ, { ...v, precteno: true });
  return v.text;
}
/** Hlasový vzkaz připravený k přehrání: { text, prehraj } – prehraj() ho po klepnutí dítěte hned pustí (iPad pouští
 * zvuk jen přímo po klepnutí, proto je nahrávka načtená předem) a označí za přečtený. Dokud si ho dítě nepustí, ukáže se znovu. */
export async function hlasovyVzkaz() {
  const v = cti(KLIC_VZKAZ, {});
  if (!v.hlas || v.precteno) return null;
  const blob = await nactiHlas();
  if (!blob) return null;
  const a = new Audio(URL.createObjectURL(blob));
  a.preload = 'auto';
  return {
    text: v.text || '',
    prehraj: () => {
      try { a.currentTime = 0; } catch { /* ještě nenačteno */ }
      a.play()?.catch?.(() => {});
      zapis(KLIC_VZKAZ, { ...cti(KLIC_VZKAZ, {}), precteno: true });
    },
  };
}

// ------------------------------------------------------------------ výsledky žáků (učitel)
// Tabulka třídy (J018): bez serveru – žáci pošlou odkazy s výsledkem, učitel je vloží a dostane tabulku, průměr třídy,
// nejčastější chyby a soubor CSV pro Excel nebo školní systém.
export function souhrnTridy(radky) {
  if (!radky.length) return null;
  const prumer = Math.round((100 * radky.reduce((s, r) => s + r.b / r.z, 0)) / radky.length);
  const chyby = new Map();
  for (const r of radky) for (const c of r.c || []) chyby.set(c, (chyby.get(c) || 0) + 1);
  return { prumer, chyby: [...chyby].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'cs')).slice(0, 5) };
}
export function csvVysledku(radky) {
  const bunka = (x) => { const t = String(x ?? ''); return /[;"\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
  const rady = radky.map((r) => [r.j || '', r.n || '', r.b, r.z, `${Math.round((100 * r.b) / r.z)} %`, (r.c || []).join(', '), r.d || ''].map(bunka).join(';'));
  return `\ufeffžák;úkol;body;z kolika;úspěšnost;chyby;den\n${rady.join('\n')}\n`;
}
// Tabulka třídy (K216): filtr podle úkolu a řazení (podle výsledku, jména, dne); tisk na A4 na šířku (K217);
// na telefonu jsou z řádků karty (K251, app.css).
const RAZENI_ZAKU = { vysledek: 'podle výsledku', jmeno: 'podle jména', den: 'podle dne' };
export function seradZaky(radky, { ukol = '', razeni = 'vysledek' } = {}) {
  const podil = (r) => r.b / r.z;
  const jmeno = (a, b) => (a.j || '').localeCompare(b.j || '', 'cs');
  return radky.filter((r) => !ukol || r.n === ukol).sort(razeni === 'jmeno' ? (a, b) => jmeno(a, b) || podil(b) - podil(a)
    : razeni === 'den' ? (a, b) => (b.d || '').localeCompare(a.d || '') || jmeno(a, b)
      : (a, b) => podil(b) - podil(a) || jmeno(a, b));
}
export function htmlTabulkyTridy(radky, nadpis = 'Výsledky třídy') {
  const souhrn = souhrnTridy(radky);
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>${esc(nadpis)}</title><style>
@page{size:A4 landscape;margin:12mm}body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#111;margin:0;font-size:13px}
h1{font-size:20px;margin:0 0 3mm}table{width:100%;border-collapse:collapse}th,td{border:1px solid #999;padding:1.5mm 2mm;text-align:left;vertical-align:top}
th{background:#eee}tr{break-inside:avoid;page-break-inside:avoid}.souhrn{margin:3mm 0 0}</style></head><body>
<h1>🧑‍🏫 ${esc(nadpis)}</h1><table><thead><tr><th>Žák</th><th>Úkol</th><th>Body</th><th>Úspěšnost</th><th>Chyby</th><th>Den</th></tr></thead><tbody>
${radky.map((r) => `<tr><td>${esc(r.j || '?')}</td><td>${esc(r.n || '')}</td><td>${esc(r.b)} z ${esc(r.z)}</td><td>${Math.round((100 * r.b) / r.z)} %</td><td>${esc((r.c || []).join(', ') || '—')}</td><td>${esc(r.d || '')}</td></tr>`).join('')}
</tbody></table>${souhrn ? `<p class="souhrn"><strong>Průměr: ${souhrn.prumer} %</strong>${souhrn.chyby.length ? ` · nejčastější chyby: ${esc(souhrn.chyby.map(([c, n]) => `${c} (${n}×)`).join(', '))}` : ''}</p>` : ''}</body></html>`;
}
export function sekceVysledkyZaku({ prectiVysledek }) {
  const pole = h('textarea', { class: 'denik-poznamka vysledky-zaku-pole', rows: 4, placeholder: 'Sem vložte odkazy s výsledky od žáků (každý na nový řádek).', 'aria-label': 'Odkazy s výsledky' });
  const tabulka = h('div', { class: 'vysledky-zaku' });
  const ukol = h('select', { class: 'tema-vyber vysledky-ukol', 'aria-label': 'Který úkol' });
  const razeni = h('select', { class: 'tema-vyber vysledky-razeni', 'aria-label': 'Seřadit' },
    ...Object.entries(RAZENI_ZAKU).map(([k, n]) => h('option', { value: k }, `Seřadit ${n}`)));
  const ovladani = h('div', { class: 'rodice-radek vysledky-ovladani', hidden: true }, ukol, razeni);
  let vsechny = [];
  const vykresli = () => {
    const radky = seradZaky(vsechny, { ukol: ukol.value, razeni: razeni.value });
    window.globus && (window.globus.vysledkyZaku = radky.length);
    const souhrn = souhrnTridy(radky);
    const nadpis = ukol.value ? `Výsledky třídy – ${ukol.value}` : 'Výsledky třídy';
    tabulka.replaceChildren(...(radky.length ? [h('table', { class: 'den-rok vysledky-tabulka' },
      h('thead', {}, h('tr', {}, h('th', {}, 'Žák'), h('th', {}, 'Úkol'), h('th', {}, 'Body'), h('th', {}, 'Chyby'), h('th', {}, 'Den'))),
      h('tbody', {}, ...radky.map((r) => h('tr', {}, h('td', { 'data-popis': 'Žák' }, r.j || '?'), h('td', { 'data-popis': 'Úkol' }, r.n || ''),
        h('td', { 'data-popis': 'Body' }, `${r.b} z ${r.z}`), h('td', { 'data-popis': 'Chyby' }, (r.c || []).join(', ') || '—'), h('td', { 'data-popis': 'Den' }, r.d || ''))))),
    h('p', { class: 'vysledky-souhrn' }, h('strong', {}, `Průměr třídy: ${souhrn.prumer} %`),
      souhrn.chyby.length ? ` · nejčastější chyby: ${souhrn.chyby.map(([c, n]) => `${c} (${n}×)`).join(', ')}` : ' · nikdo nechyboval 🎉'),
    h('div', { class: 'kviz-tlacitka' },
      h('button', { type: 'button', class: 'tlacitko-sekundarni vysledky-csv', onclick: () => {
        const url = URL.createObjectURL(new Blob([csvVysledku(radky)], { type: 'text/csv;charset=utf-8' }));
        const a = h('a', { href: url, download: `vysledky-zaku-${dnesKlic()}.csv` });
        document.body.append(a);
        a.click();
        setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1000);
      } }, '⬇️ Stáhnout tabulku (CSV)'),
      h('button', { type: 'button', class: 'tlacitko-sekundarni vysledky-tisk', onclick: () => import('./tisk-kraje.js?v=42603703').then((m) => {
        window.globus && (window.globus.posledniTiskTridy = m.tiskniHtml(htmlTabulkyTridy(radky, nadpis)));
      }) }, '🖨️ Vytisknout tabulku'))] : [h('p', { class: 'poznamka' }, 'Žádný platný odkaz s výsledkem.')]));
  };
  const vyhodnot = () => {
    // Odkaz nese zkrácená pole: n = úkol, b = body, z = z kolika, c = chyby, j = jméno, d = den.
    vsechny = pole.value.split(/\s+/).map((u) => { try { return new URL(u).searchParams.get('vysledek'); } catch { return null; } }).filter(Boolean).map(prectiVysledek)
      .filter((v) => v && Number.isFinite(v.b) && v.z > 0);
    const ukoly = [...new Set(vsechny.map((r) => r.n).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'cs'));
    const byl = ukol.value;
    ukol.replaceChildren(h('option', { value: '' }, 'Všechny úkoly'), ...ukoly.map((n) => h('option', { value: n }, n)));
    ukol.value = ukoly.includes(byl) ? byl : '';
    ovladani.hidden = vsechny.length < 2;
    vykresli();
  };
  ukol.addEventListener('change', vykresli);
  razeni.addEventListener('change', vykresli);
  return h('section', { class: 'rodice-sekce' }, h('h3', {}, '🧑‍🏫 Výsledky žáků'),
    h('p', { class: 'poznamka' }, 'Žáci po úkolu pošlou odkaz s výsledkem. Vložte je sem a uvidíte tabulku třídy (nic se nikam neposílá).'),
    pole, h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: vyhodnot }, '📋 Ukázat tabulku'), ovladani, tabulka);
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
      h('span', {}, r.nazev), h('span', { class: 'statistika-pruh', title: sTvarem(r.chyby, 'chyba', 'chyby', 'chyb') }, h('span', { style: `width:${(r.chyby / max) * 100}%` })),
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
    bunky.push(h('span', { class: `kalendar-den uroven-${uroven}`, title: `${d.getDate()}. ${d.getMonth() + 1}.: ${min} min, ${sTvarem(x.otazky || 0, 'otázka', 'otázky', 'otázek')}` }, String(d.getDate())));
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
  const NAZVY = { staty: 'nových států', otazky: 'otázek v kvízech', lekce: 'lekcí', minuty: 'minut na glóbu', zvirata: 'nových zvířat', historie: 'přečtených historií států' };
  const radky = Object.entries(cile).filter(([, v]) => v > 0).map(([k, v]) => `<li>${esc(pokrok[k] || 0)} ${NAZVY[k] || k} (cíl ${esc(v)})</li>`).join('');
  const ram = document.createElement('iframe');
  ram.className = 'tisk-ramec';
  ram.setAttribute('aria-hidden', 'true');
  ram.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0';
  document.body.append(ram);
  ram.contentDocument.open();
  ram.contentDocument.write(`<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Diplom</title><style>body{font-family:Georgia,serif;text-align:center;margin:20mm;
border:6px double #c9a227;padding:16mm}h1{font-size:40px;margin:0}p{font-size:20px}ul{list-style:none;padding:0;font-size:18px}</style></head><body>
<p style="font-size:60px;margin:0">${esc(ikona || '🏅')}</p><h1>Diplom</h1><p>pro <strong>${esc(jmeno || 'cestovatele')}</strong></p><p>za splněný týdenní cíl na Glóbusu</p>
<ul>${radky}</ul><p style="font-size:14px;color:#666">${new Date().toLocaleDateString('cs-CZ')}</p></body></html>`);
  ram.contentDocument.close();
  setTimeout(() => { try { ram.contentWindow.print(); } catch { /* nic */ } setTimeout(() => ram.remove(), 60_000); }, 400);
  return ram;
}

// ------------------------------------------------------------------ přehled jen pro čtení (dítě i rodič bez PINu)
export function otevriPrehled({ souhrn, pokrok, cile }) {
  const NAZVY = { staty: '🛂 nové státy', otazky: '🎯 otázky v kvízech', lekce: '🏫 lekce', minuty: '⏱️ minuty', zvirata: '🦁 nová zvířata', historie: '📜 přečtené historie států' };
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
    // Nastavení zařízení krok za krokem (nejčastější otázky rodičů) – počítač i iPad a iPhone.
    ['📱', 'Glóbus jako aplikace', 'V Chrome na počítači: ikonka instalace v adresním řádku (nebo v menu ⋮ „Nainstalovat…“). Na iPadu a iPhonu v Safari: Sdílet (čtvereček se šipkou) → „Přidat na plochu“. Glóbus se pak otevírá ve vlastním okně jako aplikace.'],
    ['🗣️', 'Český hlas', 'Na Macu: Nastavení systému → Zpřístupnění → Mluvený obsah → Systémový hlas → Spravovat hlasy → Čeština. Na iPadu a iPhonu: Nastavení → Přístupnost → Mluvený obsah → Hlasy → Čeština. Stáhněte hlas (třeba Zuzana, nejlépe „Vylepšený“) – glóbus pak čte hezčí češtinou.'],
    ['🧷', 'Aby dítě neodběhlo z glóbu', 'Na iPadu: Nastavení → Přístupnost → Řízený přístup → zapnout a nastavit kód. V glóbu pak třikrát stiskněte horní (boční) tlačítko → Start. Ukončí se zase třemi stisky a kódem. Na počítači aspoň režim celé obrazovky (F11, na Macu ⌃⌘F) – nic jiného pak není vidět.'],
    ['🖨️', 'Tisk', 'Slepé mapy a pracovní listy jsou PDF na A4. Na počítači je vytisknete z prohlížeče (⌘P, ve Windows Ctrl+P), na iPadu Sdílet → Tisk (AirPrint). Mapa jde až ke krajům papíru – tiskárna si sama nechá malý okraj.'],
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
  okno('navod-rodice', '👪 Jak glóbus používat – pro rodiče', 'Krátký průvodce – co umí a jak ho nastavit na počítači, tabletu i telefonu.',
    ...body.map(karta),
    h('h3', { class: 'navod-tipy-nadpis' }, '💡 Jak se učit zeměpis s dítětem'),
    ...tipy.map((t) => h('article', { class: 'deti-karta navod-tip' }, h('h3', {}, `${t[0]} ${t[1]}`), h('p', {}, t[2]))));
}
export const ZDROJE = [
  ['Mapy a hranice', 'Natural Earth (volné dílo), Česko z OpenStreetMap (© přispěvatelé OSM, ODbL)'],
  ['Satelitní snímky', 'Esri World Imagery (© Esri, Maxar, Earthstar Geographics), NASA GIBS (Blue Marble, VIIRS, MODIS)'],
  ['Údaje o státech', 'Wikidata (CC0), Wikipedie (CC BY-SA) – texty a fotky v kartách s odkazem na článek'],
  ['Obyvatelé měst', 'OSN – World Urbanization Prospects 2025 (CC BY 3.0 IGO), odhady na rok 2025'],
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
