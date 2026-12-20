// Deník cestovatele: místa, kde dítě bylo (✓) nebo kam se chce podívat (⭐), s krátkou poznámkou.
// A přenos pasu i deníku na jiné zařízení odkazem nebo QR kódem (bez serveru – data jsou přímo v odkazu).
import { h } from './dom.js?v=0ecac1f9';

const KLIC = 'globus-denik';
// Snímky ze hry mají vlastní druh a nepočítají se mezi skutečné návštěvy.
const IKONA_DRUHU = { byl: '✓', chci: '⭐', domov: '🏠', rodina: '👵', oblibene: '❤️', planeta: '🚀' };
export const POPIS_DRUHU = { byl: 'tady jsi byl/a ✓', chci: 'sem se chceš podívat ⭐', domov: 'tady bydlíš 🏠', rodina: 'tady bydlí rodina 👵', oblibene: 'oblíbené místo ❤️', planeta: 'výprava v Živé planetě 🚀' };
// Druhy, které znamenají „tady jsme opravdu byli“ (vrstva Kde jsme byli).
export const BYLI_JSME = new Set(['byl', 'domov', 'rodina', 'oblibene']);
const cislo = new Intl.NumberFormat('cs-CZ', { maximumFractionDigits: 1 });

function nacti() {
  try { return JSON.parse(localStorage.getItem(KLIC) || '[]'); } catch { return []; }
}

// Fotky a kresby k místům (E090): jen v tomhle zařízení (IndexedDB), zmenšené na 1024 px – nikam se neposílají.
let fotkyDb = null;
function otevriFotky() {
  fotkyDb ||= new Promise((ok) => {
    try {
      const r = indexedDB.open('globus-denik-fotky', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('fotky');
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ok(null);
      r.onblocked = () => ok(null);
    } catch { ok(null); }
  });
  return fotkyDb;
}
const fotky = (mod, fn) => otevriFotky().then((db) => new Promise((ok) => {
  if (!db) { ok(null); return; }
  try {
    // I po úspěšném put může zápis selhat kvůli plnému úložišti.
    const tx = db.transaction('fotky', mod);
    const q = fn(tx.objectStore('fotky'));
    tx.oncomplete = () => ok(q.result ?? null);
    tx.onabort = () => ok(null);
  } catch { ok(null); }
}));
const fotkaMista = async (id) => {
  const obsah = await fotky('readonly', (st) => st.get(id));
  return obsah instanceof ArrayBuffer ? new Blob([obsah], { type: 'image/jpeg' }) : obsah;
};
// Smazat všechny fotky a kresby z deníku (Soukromí, J011): databázi zavřít a smazat; otevřený deník pak zruší značky 📷.
export async function smazVsechnyFotky() {
  const db = await fotkyDb;
  db?.close();
  fotkyDb = null;
  await new Promise((ok) => {
    try {
      const r = indexedDB.deleteDatabase('globus-denik-fotky');
      r.onsuccess = () => ok();
      r.onerror = () => ok();
      r.onblocked = () => ok();
    } catch { ok(); }
  });
  document.dispatchEvent(new CustomEvent('globus-denik-bez-fotek'));
}
const ulozFotku = (id, blob) => fotky('readwrite', (st) => st.put(blob, id));
const smazFotku = (id) => fotky('readwrite', (st) => st.delete(id));
// Obrázek ze souboru (starší Safari neumí createImageBitmap ze souboru – pak přes <img>).
async function obrazek(soubor) {
  if (window.createImageBitmap) {
    try { return await createImageBitmap(soubor); } catch { /* zkusit přes <img> */ }
  }
  const url = URL.createObjectURL(soubor);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
// Zmenšení na delší stranu nejvýš 1024 px (JPEG) – i fotka z iPadu má pak jen pár set kB.
export const zmensiFotku = (soubor, max) => zmensi(soubor, max);
async function zmensi(soubor, max = 1024) {
  const o = await obrazek(soubor);
  const w = o.width || o.naturalWidth;
  const v = o.height || o.naturalHeight;
  const k = Math.min(1, max / Math.max(w, v));
  const c = document.createElement('canvas');
  c.width = Math.round(w * k);
  c.height = Math.round(v * k);
  c.getContext('2d').drawImage(o, 0, 0, c.width, c.height);
  o.close?.();
  return new Promise((ok) => c.toBlob((b) => ok(b), 'image/jpeg', 0.82));
}
const jakoDataUrl = (blob) => new Promise((ok) => {
  const fr = new FileReader();
  fr.onload = () => ok(fr.result);
  fr.onerror = () => ok(null);
  fr.readAsDataURL(blob);
});

export class Denik {
  /** @param {object} api – map, onZmena() */
  constructor(api) {
    this.api = api;
    this.map = api.map;
    this.mista = nacti();
    document.addEventListener('globus-denik-bez-fotek', () => {
      if (!this.mista.some((m) => m.foto)) return;
      for (const m of this.mista) delete m.foto;
      this.uloz();
    });
  }

  uloz() {
    try { localStorage.setItem(KLIC, JSON.stringify(this.mista)); } catch { /* soukromé okno */ }
    this.nakresli();
    this.api.onZmena?.();
  }

  nakresli() {
    this.map?.getSource('denik')?.setData({
      type: 'FeatureCollection',
      features: this.mista.map((m) => ({ type: 'Feature', properties: { id: m.id, n: m.n, druh: m.druh, foto: !!m.foto }, geometry: { type: 'Point', coordinates: m.bod } })),
    });
  }

  bezneMisto(n, bod) {
    return this.mista.find((m) => m.druh !== 'planeta' && m.n === n && Math.abs(m.bod[0] - bod[0]) < 0.01 && Math.abs(m.bod[1] - bod[1]) < 0.01);
  }

  pridej({ n, bod, druh, pozn = '' }) {
    const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    const blizko = this.bezneMisto(n, bod);
    if (blizko) Object.assign(blizko, { druh, pozn: pozn || blizko.pozn });
    else this.mista.push({ id, n: n.slice(0, 60), bod: bod.map((x) => Math.round(x * 1e4) / 1e4), druh, pozn: pozn.slice(0, 140), datum: new Date().toISOString().slice(0, 10) });
    this.uloz();
  }

  smaz(id) {
    if (this.najdi(id)?.foto) smazFotku(id);
    this.mista = this.mista.filter((m) => m.id !== id);
    this.uloz();
  }

  najdi(id) { return this.mista.find((m) => m.id === id); }

  fotka(id) { return fotkaMista(id); }

  // Každý snímek je samostatná výprava. Nemění skutečné návštěvy ani fotku místa ze stejné ulice.
  async snimekPlanety(n, bod, blob) {
    const id = 'let-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    // V soukromém okně WebKit odmítá uložit Blob. Ulož přímo bajty JPEG.
    if (!blob || await ulozFotku(id, await blob.arrayBuffer()) == null) return false;
    const misto = { id, n, bod: bod.map((x) => +x.toFixed(5)), druh: 'planeta', foto: true,
      pozn: 'Živá planeta · 3D model', datum: new Date().toISOString().slice(0, 10) };
    try { localStorage.setItem(KLIC, JSON.stringify([...this.mista, misto])); }
    catch { await smazFotku(id); return false; }
    this.mista.push(misto);
    this.nakresli();
    this.api.onZmena?.();
    return true;
  }

  // Ze stejného místa může být několik záběrů. Vždy načíst a smazat jen ten vybraný.
  zapisPlanety(m, poSmazani) {
    const poznamka = h('small', { class: 'poznamka' }, 'Snímek zůstává v zařízení, kde vznikl.');
    const el = h('div', { class: 'denik-foto' }, poznamka,
      h('button', { type: 'button', class: 'stitek', onclick: () => { this.smaz(m.id); poSmazani(); } }, '× Smazat z deníku'));
    if (m.foto) fotkaMista(m.id).then(async (blob) => {
      if (!blob) return;
      const src = await jakoDataUrl(blob);
      if (src) el.prepend(h('img', { class: 'info-foto denik-foto-nahled', src, alt: `Živá planeta – ${m.n}` }));
    });
    return el;
  }

  // Fotka nebo kresba k zapsanému místu (I058: na mapě má místo s fotkou zlatý kroužek).
  blokFotky(zapsano, n, ukaz) {
    const el = h('div', { class: 'denik-foto' });
    const vstup = h('input', {
      type: 'file', accept: 'image/*', hidden: true, 'aria-label': 'Fotka nebo kresba k místu',
      onchange: async (e) => {
        const soubor = e.target.files?.[0];
        if (!soubor) return;
        const blob = await zmensi(soubor).catch(() => null);
        // Bez místa v zařízení (soukromé okno, plné úložiště) se fotka neuloží – místo zůstane bez ní.
        if (!blob || (await ulozFotku(zapsano.id, blob)) == null) return;
        zapsano.foto = true;
        this.uloz();
        ukaz();
      },
    });
    el.append(vstup, h('button', { type: 'button', class: 'stitek denik-foto-pridat', onclick: () => vstup.click() }, zapsano.foto ? '📷 Jiná fotka' : '📷 Přidat fotku nebo kresbu'));
    if (zapsano.foto) {
      fotkaMista(zapsano.id).then(async (b) => {
        if (!b || !el.isConnected) return;
        const src = await jakoDataUrl(b);
        if (!src) return;
        el.prepend(h('img', { class: 'info-foto denik-foto-nahled', src, alt: `Fotka: ${n}` }));
        el.append(h('button', {
          type: 'button', class: 'stitek', onclick: async () => { await smazFotku(zapsano.id); zapsano.foto = false; this.uloz(); ukaz(); },
        }, '× Smazat fotku'));
      });
    }
    el.append(h('small', { class: 'poznamka' }, ' Fotka zůstane jen v tomhle zařízení.'));
    return el;
  }

  // Tlačítka „Byl jsem tu / Chci se tam podívat“ do karty místa. `bod` může být i funkce, která polohu teprve zjistí.
  tlacitka(n, bodNeboFunkce) {
    const el = h('div', { class: 'denik-pridat' });
    let bod = null;
    const ukaz = () => {
      const zapsano = this.bezneMisto(n, bod);
      const pozn = h('input', { type: 'text', class: 'denik-poznamka', maxlength: 140, placeholder: 'Poznámka (nepovinné): s kým, kdy, co se líbilo…', 'aria-label': 'Poznámka do deníku', value: zapsano?.pozn || '' });
      const zapis = (druh) => { this.pridej({ n, bod, druh, pozn: pozn.value.trim() }); ukaz(); };
      el.replaceChildren(
        h('p', { class: 'denik-nadpis' }, '📔 Můj deník', zapsano ? h('small', {}, ` – ${POPIS_DRUHU[zapsano.druh] || POPIS_DRUHU.chci}`) : null),
        pozn,
        h('div', { class: 'stitky' },
          h('button', { type: 'button', class: `stitek${zapsano?.druh === 'byl' ? ' aktivni' : ''}`, onclick: () => zapis('byl') }, '✓ Byl/a jsem tu'),
          h('button', { type: 'button', class: `stitek${zapsano?.druh === 'chci' ? ' aktivni' : ''}`, onclick: () => zapis('chci') }, '⭐ Chci se tam podívat'),
          h('button', { type: 'button', class: `stitek${zapsano?.druh === 'domov' ? ' aktivni' : ''}`, onclick: () => zapis('domov') }, '🏠 Tady bydlím'),
          h('button', { type: 'button', class: `stitek${zapsano?.druh === 'rodina' ? ' aktivni' : ''}`, onclick: () => zapis('rodina') }, '👵 Tady bydlí rodina'),
          h('button', { type: 'button', class: `stitek${zapsano?.druh === 'oblibene' ? ' aktivni' : ''}`, onclick: () => zapis('oblibene') }, '❤️ Oblíbené místo'),
          zapsano ? h('button', { type: 'button', class: 'stitek', onclick: () => { this.smaz(zapsano.id); ukaz(); } }, '× Smazat z deníku') : null),
        zapsano ? this.blokFotky(zapsano, n, ukaz) : '');
    };
    const nastavBod = (b) => {
      bod = b;
      if (bod) ukaz();
    };
    if (typeof bodNeboFunkce === 'function') Promise.resolve().then(bodNeboFunkce).then(nastavBod).catch(() => {});
    else nastavBod(bodNeboFunkce);
    return el;
  }

  // Tisk deníku (E091): zapsaná místa podle druhu, s poznámkou a datem – na papír A4 (nic se nikam neposílá).
  htmlTisku() {
    const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const datum = (d) => (d ? new Date(d).toLocaleDateString('cs-CZ') : '');
    const SKUPINY = [['byl', '✓ Tady jsem byl/a'], ['domov', '🏠 Domov'], ['rodina', '👵 Rodina a kamarádi'], ['oblibene', '❤️ Oblíbená místa'], ['chci', '⭐ Sem se chci podívat'], ['planeta', '🚀 Živá planeta']];
    const telo = SKUPINY.map(([druh, nadpis]) => {
      const m = this.mista.filter((x) => (IKONA_DRUHU[x.druh] ? x.druh : 'chci') === druh).sort((a, b) => (a.datum || '').localeCompare(b.datum || ''));
      return m.length ? `<h2>${nadpis} <small>(${m.length})</small></h2><ul>${m.map((x) => `<li><b>${esc(x.n)}</b>${x.pozn ? ` – ${esc(x.pozn)}` : ''} <span class="d">${datum(x.datum)}</span></li>`).join('')}</ul>` : '';
    }).join('');
    return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Můj deník cestovatele</title><style>
@page{size:A4;margin:14mm}body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#111;margin:0}h1{font-size:26px;margin:0 0 5mm}
h2{font-size:18px;margin:6mm 0 2mm}h2 small{color:#777;font-weight:400}ul{margin:0;padding-left:6mm}li{margin:1.5mm 0;font-size:14px;break-inside:avoid}
.d{color:#777;font-size:12px}.pata{margin-top:8mm;font-size:11px;color:#777}</style></head><body><h1>📔 Můj deník cestovatele</h1>${telo || '<p>Deník je zatím prázdný.</p>'}
<p class="pata">Glóbus – atlas světa česky · vytištěno ${datum(new Date().toISOString())}</p></body></html>`;
  }

  tiskni() {
    const ram = document.createElement('iframe');
    ram.className = 'tisk-ramec';
    ram.setAttribute('aria-hidden', 'true');
    ram.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0';
    document.body.append(ram);
    ram.contentDocument.open();
    ram.contentDocument.write(this.htmlTisku());
    ram.contentDocument.close();
    setTimeout(() => {
      try { ram.contentWindow.print(); } catch { /* tisk nejde */ }
      setTimeout(() => ram.remove(), 60_000);
    }, 600);
  }

  // Seznam do pasu. onVylet: plán výletu z míst „⭐ Chci se tam podívat“ v Česku (J084).
  seznam({ onMisto, onPridat, onVylet, sNadpisem = true }) {
    const vCesku = (m) => m.bod?.[0] > 12 && m.bod[0] < 18.9 && m.bod[1] > 48.5 && m.bod[1] < 51.1;
    const naVylet = this.mista.filter((m) => m.druh === 'chci' && vCesku(m)).length;
    const byl = this.mista.filter((m) => BYLI_JSME.has(m.druh)).length;
    const vypravy = this.mista.filter((m) => m.druh === 'planeta').length;
    const pocty = `${byl} ✓ · ${this.mista.length - byl - vypravy} ⭐` + (vypravy ? ` · ${vypravy} 🚀` : '');
    return h('section', { class: 'pas-denik' },
      sNadpisem ? h('h3', {}, '📔 Můj deník cestovatele', h('span', { class: 'pas-pocet' }, pocty)) : null,
      this.mista.length
        ? h('ul', { class: 'denik-seznam' }, ...[...this.mista].sort((a, b) => (b.datum || '').localeCompare(a.datum || '')).map((m) => h('li', {},
          h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: () => onMisto(m) }, `${IKONA_DRUHU[m.druh] || '⭐'} ${m.n}${m.foto ? ' 📷' : ''}`),
          m.pozn ? h('small', {}, ` – ${m.pozn}`) : null,
          h('small', { class: 'denik-datum' }, ` ${new Date(m.datum).toLocaleDateString('cs-CZ')}`))))
        : h('p', { class: 'poznamka' }, 'Zatím prázdný. V kartě státu nebo místa klikni na „✓ Byl/a jsem tu“ nebo „⭐ Chci se tam podívat“.'),
      h('div', { class: 'stitky' },
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: onPridat }, '📍 Přidat místo kliknutím do mapy'),
        this.mista.length ? h('button', { type: 'button', class: 'tlacitko-sekundarni denik-tisk', onclick: () => this.tiskni() }, '🖨️ Vytisknout deník') : null,
        onVylet && naVylet ? h('button', { type: 'button', class: 'tlacitko-sekundarni denik-vylet', onclick: () => onVylet() }, `🧭 Naplánovat výlet (${naVylet})`) : null));
  }
}

// ---------------------------------------------------------------- přenos pasu (odkaz / QR kód)
const b64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const zB64url = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function proud(bytes, Trida, format) {
  const s = new Blob([bytes]).stream().pipeThrough(new Trida(format));
  return new Uint8Array(await new Response(s).arrayBuffer());
}

// Data → krátký text do odkazu (zkomprimovaný, když to prohlížeč umí).
export async function zabal(data) {
  const bytes = new TextEncoder().encode(JSON.stringify(data));
  if (typeof CompressionStream === 'function') return `z${b64url(await proud(bytes, CompressionStream, 'deflate-raw'))}`;
  return `j${b64url(bytes)}`;
}
export async function rozbal(text) {
  const bytes = zB64url(text.slice(1));
  const json = text[0] === 'z' ? await proud(bytes, DecompressionStream, 'deflate-raw') : bytes;
  return JSON.parse(new TextDecoder().decode(json));
}

let qrP = null;
export function qrKod(text) {
  qrP ||= new Promise((ok, chyba) => {
    if (window.qrcode) return ok(window.qrcode);
    const s = document.createElement('script');
    s.src = 'assets/vendor/qrcode/qrcode.min.js';
    s.onload = () => ok(window.qrcode);
    s.onerror = chyba;
    document.head.append(s);
  });
  return qrP.then((qrcode) => {
    const q = qrcode(0, 'L');
    q.addData(text);
    q.make();
    return q.createSvgTag({ cellSize: 3, margin: 3, scalable: true });
  });
}

// QR kód s odkazem do glóbu (J052) – na pracovních listech: ?lekce=…, ?vyprava=… Když se knihovna nenačte, vrátí ''.
export function qrOdkazu(dotaz) {
  return qrKod(new URL(dotaz, location.href.split(/[?#]/)[0]).href).catch(() => '');
}

export const velikostOdkazu = (url) => `${cislo.format(url.length / 1000)} tisíc znaků`;
