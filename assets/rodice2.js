// Další nástroje pro rodiče a učitele (druhá stovka): záloha všech dat do souboru a obnovení, časový zámek,
// cíle na týden, odměny za odznaky, doporučení podle chyb, test k tisku, kvíz s vlastními otázkami,
// sdílení pokroku odkazem a nejoblíbenější činnosti.
import { h } from './dom.js?v=f3016380';
import { mluv } from './hlas.js?v=f3016380';
import { oslava, zvuk } from './efekty.js?v=f3016380';
import { aktivita, dnesKlic } from './rodice-zaklad.js?v=f3016380';
import { DRUHY_SVETADIL } from './jmena-statu.js?v=f3016380';
import { zmensiFotku } from './denik.js?v=f3016380';

const cti = (k, v = null) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? v; } catch { return v; } };
const zapis = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* soukromé okno */ } };
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const b64 = (o) => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const zB64 = (t) => { try { return JSON.parse(decodeURIComponent(escape(atob(t.replace(/-/g, '+').replace(/_/g, '/'))))); } catch { return null; } };

// ------------------------------------------------------------------ záloha do souboru
// Kontrolní součet zálohy (A037): FNV-1a přes data se seřazenými klíči – poškozený nebo upravený soubor se pozná.
function soucet(data) {
  const text = JSON.stringify(Object.keys(data).sort().map((k) => [k, data[k]]));
  let hsh = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) { hsh ^= text.charCodeAt(i); hsh = Math.imul(hsh, 0x01000193) >>> 0; }
  return hsh.toString(16).padStart(8, '0');
}
export function zalohaJson() {
  const data = {};
  try { for (const k of Object.keys(localStorage)) if (k.startsWith('globus-') && k !== 'globus-vitr') data[k] = localStorage.getItem(k); } catch { /* nic */ }
  return { aplikace: 'atlas-svet-globus', verze: 2, datum: new Date().toISOString(), kontrola: soucet(data), data };
}
// Fotky vlastních otázek a hlasové vzkazy (K225) jsou v IndexedDB – do zálohy jdou jako data URL (mimo kontrolní součet),
// aby šly obnovit i na jiném tabletu.
const DB_ZALOHY = [['globus-otazky-fotky', 'fotky'], ['globus-vzkaz-hlas', 'hlas']];
const otevriDb = (jmeno, sklad) => new Promise((ok) => {
  try {
    const r = indexedDB.open(jmeno, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(sklad);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ok(null);
    r.onblocked = () => ok(null);
  } catch { ok(null); }
});
const naDataUrl = (blob) => new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => ok(null); r.readAsDataURL(blob); });
function zDataUrl(u) {
  const [hlava, data] = u.split(',');
  const bin = atob(data);
  const b = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) b[i] = bin.charCodeAt(i);
  return new Blob([b], { type: hlava.slice(5).split(';')[0] });
}
export async function souboryZalohy() {
  const out = {};
  for (const [jmeno, sklad] of DB_ZALOHY) {
    const db = await otevriDb(jmeno, sklad);
    if (!db) continue;
    const zaznamy = await new Promise((ok) => {
      try {
        const st = db.transaction(sklad, 'readonly').objectStore(sklad);
        const klice = st.getAllKeys();
        const hodnoty = st.getAll();
        hodnoty.onsuccess = () => ok(klice.result.map((k, i) => [k, hodnoty.result[i]]));
        hodnoty.onerror = () => ok([]);
      } catch { ok([]); }
    });
    db.close();
    for (const [k, b] of zaznamy) {
      if (!(b instanceof Blob) || b.size > 5e6) continue;
      const u = await naDataUrl(b);
      if (u) (out[jmeno] ||= {})[String(k)] = u;
    }
  }
  return out;
}
export async function obnovSouboryZalohy(obsah) {
  let z;
  try { z = typeof obsah === 'string' ? JSON.parse(obsah) : obsah; } catch { return 0; }
  let n = 0;
  for (const [jmeno, sklad] of DB_ZALOHY) {
    const soubory = z?.soubory?.[jmeno];
    if (!soubory || typeof soubory !== 'object') continue;
    const db = await otevriDb(jmeno, sklad);
    if (!db) continue;
    for (const [k, u] of Object.entries(soubory)) {
      if (typeof u !== 'string' || !/^data:(image|audio)\/[\w.+-]+(;[\w=.+-]+)*;base64,/.test(u)) continue;
      try {
        const blob = zDataUrl(u);
        await new Promise((ok) => { const t = db.transaction(sklad, 'readwrite'); t.objectStore(sklad).put(blob, k); t.oncomplete = ok; t.onerror = ok; t.onabort = ok; });
        n += 1;
      } catch { /* poškozený soubor v záloze – přeskočit */ }
    }
    db.close();
  }
  return n;
}
export async function stahniZalohu() {
  const z = zalohaJson();
  try { const s = await souboryZalohy(); if (Object.keys(s).length) z.soubory = s; } catch { /* záloha bez fotek a nahrávek */ }
  const blob = new Blob([JSON.stringify(z, null, 1)], { type: 'application/json' });
  const a = h('a', { href: URL.createObjectURL(blob), download: `globus-zaloha-${dnesKlic()}.json` });
  document.body.append(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
export function obnovZalohu(obsah) {
  let z;
  try { z = typeof obsah === 'string' ? JSON.parse(obsah) : obsah; } catch { throw new Error('Soubor nejde přečíst – asi to není záloha glóbu, nebo se při kopírování poškodil.'); }
  if (z?.aplikace !== 'atlas-svet-globus' || !z.data) throw new Error('Tohle není záloha glóbu.');
  // Starší zálohy (verze 1) kontrolní součet nemají – ty se načtou jako dřív.
  if (z.kontrola && z.kontrola !== soucet(z.data)) throw new Error('Záloha je poškozená (nesedí kontrolní součet) – nic jsem nezměnil. Zkus jinou zálohu.');
  for (const [k, v] of Object.entries(z.data)) if (k.startsWith('globus-') && typeof v === 'string') localStorage.setItem(k, v);
  return Object.keys(z.data).length;
}
// Náhled zálohy před obnovením (A038): z jakého je data a co obsahuje (razítka, deník, kresby, lekce).
export function nahledZalohy(obsah) {
  let z;
  try { z = typeof obsah === 'string' ? JSON.parse(obsah) : obsah; } catch { return null; }
  if (z?.aplikace !== 'atlas-svet-globus' || !z.data) return null;
  const cist = (k) => { try { return JSON.parse(z.data[k] || 'null'); } catch { return null; } };
  const pocet = (x) => (Array.isArray(x) ? x.length : x && typeof x === 'object' ? Object.keys(x).length : 0);
  const datum = z.datum ? new Date(z.datum).toLocaleDateString('cs-CZ') : '?';
  const tvar = (k, jedna, dve, pet) => `${k} ${k === 1 ? jedna : k >= 2 && k <= 4 ? dve : pet}`;
  const souboru = Object.values(z.soubory || {}).reduce((s, x) => s + (x && typeof x === 'object' ? Object.keys(x).length : 0), 0);
  return `Záloha z ${datum}: ${tvar(pocet(cist('globus-pas')?.staty), 'razítko', 'razítka', 'razítek')} v pasu, ${tvar(pocet(cist('globus-denik')), 'místo', 'místa', 'míst')} v deníku, `
    + `${tvar(pocet(cist('globus-kresby')), 'kresba', 'kresby', 'kreseb')}, ${tvar(pocet(cist('globus-lekce')), 'lekce', 'lekce', 'lekcí')} (celkem ${tvar(Object.keys(z.data).length, 'položka', 'položky', 'položek')}`
    + `${souboru ? ` a ${tvar(souboru, 'fotka nebo nahrávka', 'fotky nebo nahrávky', 'fotek a nahrávek')}` : ''}).`;
}
export function sekceZaloha() {
  const stav = h('p', { class: 'poznamka', 'aria-live': 'polite' });
  const soubor = h('input', { type: 'file', accept: 'application/json,.json', 'aria-label': 'Soubor se zálohou', class: 'zaloha-soubor' });
  soubor.addEventListener('change', async () => {
    const f = soubor.files?.[0];
    if (!f) return;
    const text = await f.text();
    const nahled = nahledZalohy(text);
    if (!nahled) { stav.textContent = '😕 Tohle není záloha glóbu.'; return; }
    // Nejdřív ukázat, co se obnoví – data se přepíšou až po potvrzení.
    stav.replaceChildren(`📦 ${nahled} Obnovením se přepíše, co je teď v tomhle zařízení. `,
      h('button', {
        type: 'button', class: 'tlacitko-start zaloha-potvrdit', onclick: async () => {
          try {
            const n = obnovZalohu(text);
            const s = await obnovSouboryZalohy(text);
            stav.textContent = `✓ Obnoveno ${n} položek${s ? ` a ${s} fotek a nahrávek` : ''} – glóbus se teď znovu načte.`;
            setTimeout(() => location.reload(), 1200);
          } catch (e) {
            stav.textContent = `😕 ${e.message || 'Soubor nejde načíst.'}`;
          }
        },
      }, '✓ Obnovit'),
      ' ', h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => { stav.textContent = 'Obnovení zrušeno – nic se nezměnilo.'; soubor.value = ''; } }, 'Zrušit'));
  });
  return h('section', { class: 'rodice-sekce' }, h('h3', {}, '💾 Záloha do souboru'),
    h('p', { class: 'poznamka' }, 'Pas, deník, kvízy, profily dětí i nastavení – všechno do jednoho souboru, i s fotkami vlastních otázek a hlasovými vzkazy. Hodí se při výměně zařízení.'),
    h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => { stahniZalohu(); stav.textContent = '✓ Soubor se stahuje.'; } }, '⬇️ Stáhnout zálohu'),
      h('label', { class: 'tlacitko-sekundarni zaloha-nahrat' }, '⬆️ Obnovit ze souboru', soubor)), stav);
}

// ------------------------------------------------------------------ časový zámek
const KLIC_HODINY = 'globus-hodiny';
export const povoleneHodiny = () => cti(KLIC_HODINY, null); // { od: 7, do: 20 }
export function jeMimoHodiny(d = new Date()) {
  const h2 = povoleneHodiny();
  if (!h2) return false;
  const hod = d.getHours() + d.getMinutes() / 60;
  return h2.od <= h2.do ? hod < h2.od || hod >= h2.do : hod < h2.od && hod >= h2.do;
}
export function sekceHodiny() {
  const h2 = povoleneHodiny();
  const od = h('input', { type: 'number', min: 0, max: 23, value: h2?.od ?? 7, class: 'tema-vyber', 'aria-label': 'Od hodiny' });
  const doo = h('input', { type: 'number', min: 1, max: 24, value: h2?.do ?? 20, class: 'tema-vyber', 'aria-label': 'Do hodiny' });
  const zap = h('input', { type: 'checkbox', checked: !!h2 });
  const uloz = () => zapis(KLIC_HODINY, zap.checked ? { od: Number(od.value), do: Number(doo.value) } : null);
  for (const el of [od, doo, zap]) el.addEventListener('change', uloz);
  return h('section', { class: 'rodice-sekce' }, h('h3', {}, '🌙 Kdy se dá glóbus používat'),
    h('label', { class: 'napoveda-prepinac' }, zap, h('span', {}, 'Jen v těchto hodinách:')),
    h('div', { class: 'letovy-formular' }, h('label', {}, 'od ', od, ' h'), h('label', {}, 'do ', doo, ' h')),
    h('p', { class: 'poznamka' }, 'Mimo tuto dobu se ukáže „Glóbus teď odpočívá“. S PINem rodiče jde odemknout.'));
}
export function ukazOdpocinek(zeptejSeNaPin) {
  let d = document.getElementById('odpocinek');
  if (!d) {
    d = h('dialog', { id: 'odpocinek', class: 'dialog prestavka', 'aria-labelledby': 'odpocinek-nadpis' });
    d.addEventListener('cancel', (e) => e.preventDefault());
    document.body.append(d);
  }
  const h2 = povoleneHodiny();
  d.replaceChildren(h('p', { class: 'prestavka-ikona', 'aria-hidden': 'true' }, '🌙'), h('h2', { id: 'odpocinek-nadpis' }, 'Glóbus teď odpočívá'),
    h('p', {}, `Zase se uvidíme od ${h2?.od ?? 7} hodin. Co si teď zkusit najít opravdovou mapu nebo atlas? 📚`),
    h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: async () => { if (await zeptejSeNaPin()) d.close(); } }, '🔒 Odemknout (rodič)'));
  if (!d.open) d.showModal();
}

// ------------------------------------------------------------------ cíle na týden a odměny
const KLIC_CILE = 'globus-cile';
// Nová zvířata a přečtené krátké historie států (K231, K232) se počítají od prvního objevu (rodice-zaklad.js zapisObjevDne).
const CILE = { staty: ['🛂', 'nových států'], otazky: ['🎯', 'otázek v kvízech'], lekce: ['🏫', 'lekcí'], minuty: ['⏱️', 'minut na glóbu'],
  zvirata: ['🦁', 'nových zvířat'], historie: ['📜', 'přečtených historií států'] };
export function pokrokTydne() {
  const a = aktivita();
  const out = {};
  for (let i = 0; i < 7; i += 1) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const den = a[dnesKlic(d)] || {};
    for (const k of Object.keys(CILE)) out[k] = (out[k] || 0) + (den[k] || 0);
  }
  return out;
}
// Předvolby cílů (J015) – jedním klepnutím, pak jde každé číslo ještě upravit.
const PREDVOLBY_CILU = [['🐣 Lehký týden', { staty: 3, otazky: 30, lekce: 1, minuty: 60 }], ['🚀 Pilný týden', { staty: 10, otazky: 100, lekce: 3, minuty: 150 }],
  // Týdenní výzvy pro celou rodinu (K231, K232).
  ['🦁 Objev 5 zvířat', { zvirata: 5 }], ['📜 Historie 10 států', { historie: 10 }],
  ['✖ Bez cílů', {}]];
export function sekceCile() {
  const c = cti(KLIC_CILE, {});
  const pokrok = pokrokTydne();
  const sekce = h('section', { class: 'rodice-sekce' }, h('h3', {}, '🎯 Cíle na týden'),
    h('div', { class: 'stitky cile-predvolby' }, ...PREDVOLBY_CILU.map(([nazev, cile]) => h('button', {
      type: 'button', class: 'stitek', onclick: () => {
        zapis(KLIC_CILE, cile);
        sekce.replaceWith(sekceCile());
      },
    }, nazev))),
    ...Object.entries(CILE).map(([k, [ik, text]]) => {
      const pole = h('input', { type: 'number', min: 0, max: 500, value: c[k] || '', placeholder: '–', class: 'tema-vyber cil-pole', 'aria-label': `Cíl: ${text}` });
      pole.addEventListener('change', () => { const cc = cti(KLIC_CILE, {}); cc[k] = Number(pole.value) || 0; zapis(KLIC_CILE, cc); });
      const hotovo = c[k] ? Math.min(100, Math.round(((pokrok[k] || 0) / c[k]) * 100)) : null;
      return h('div', { class: 'cil-radek' }, h('span', {}, `${ik} `), pole, h('span', {}, ` ${text}`),
        hotovo != null ? h('span', { class: 'cil-pokrok' }, h('span', { style: `width:${hotovo}%` })) : null,
        hotovo != null ? h('small', {}, ` ${pokrok[k] || 0}/${c[k]}${hotovo >= 100 ? ' ✅' : ''}`) : null);
    }));
  return sekce;
}
const KLIC_ODMENA = 'globus-odmena';
// Obrázek odměny (J016) – dítě v pasu vidí, na co šetří.
const IKONY_ODMENY = ['🎁', '🍦', '🧸', '🎡', '🍕', '🚲', '🎬', '📚', '🏊', '🎮', '🐴', '🎨', '⚽', '🦁'];
export function sekceOdmena(pocetOdznaku) {
  const o = cti(KLIC_ODMENA, {});
  let ikona = IKONY_ODMENY.includes(o.ikona) ? o.ikona : '🎁';
  const text = h('input', { type: 'text', maxlength: 60, value: o.text || '', class: 'denik-poznamka', placeholder: 'Třeba: výlet do ZOO', 'aria-label': 'Odměna' });
  const pocet = h('input', { type: 'number', min: 1, max: 99, value: o.pocet || 10, class: 'tema-vyber', 'aria-label': 'Za kolik odznaků' });
  const uloz = () => zapis(KLIC_ODMENA, text.value.trim() ? { text: text.value.trim(), pocet: Number(pocet.value) || 10, ikona } : {});
  text.addEventListener('change', uloz);
  pocet.addEventListener('change', uloz);
  const ikony = h('div', { class: 'odmena-ikony', role: 'radiogroup', 'aria-label': 'Obrázek odměny' }, ...IKONY_ODMENY.map((x) => h('button', {
    type: 'button', class: 'odmena-ikona', role: 'radio', 'aria-checked': String(x === ikona), 'aria-label': `Obrázek ${x}`,
    onclick: (e) => {
      ikona = x;
      for (const b of ikony.children) b.setAttribute('aria-checked', String(b === e.currentTarget));
      uloz();
    },
  }, x)));
  return h('section', { class: 'rodice-sekce' }, h('h3', {}, '🎁 Odměna za odznaky'),
    h('div', { class: 'rodice-radek' }, text, h('span', {}, 'za'), pocet, h('span', {}, 'odznaků')), ikony,
    o.text ? h('p', { class: 'poznamka' }, `Teď má dítě ${pocetOdznaku} odznaků – ${pocetOdznaku >= o.pocet ? '🎉 odměna je splněná!' : `chybí ${o.pocet - pocetOdznaku}.`}`) : null);
}
/** Řádek do pasu: „🎁 Ještě 3 odznaky a bude: výlet do ZOO“. */
export function radekOdmeny(pocetOdznaku) {
  const o = cti(KLIC_ODMENA, {});
  if (!o.text) return null;
  const ik = IKONY_ODMENY.includes(o.ikona) ? o.ikona : '🎁';
  const radek = h('p', { class: 'odmena-radek' }, pocetOdznaku >= o.pocet ? `${ik} Hurá! Máš ${pocetOdznaku} odznaků – odměna: ${o.text}!` : `${ik} Ještě ${o.pocet - pocetOdznaku} ${o.pocet - pocetOdznaku === 1 ? 'odznak' : o.pocet - pocetOdznaku < 5 ? 'odznaky' : 'odznaků'} a bude: ${o.text}`);
  radek.append(h('progress', { class: 'odmena-pruh', max: o.pocet, value: Math.min(pocetOdznaku, o.pocet), 'aria-label': `Odznaky: ${Math.min(pocetOdznaku, o.pocet)} z ${o.pocet}` }));
  return radek;
}

// ------------------------------------------------------------------ doporučení podle chyb a oblíbené činnosti
// dlazdice: [klíč, název, ikona, pro předškoláky] z Objevuj; spust(klíč) otevře dlaždici (J004).
// Název položky kvízu z klíče chyby (J064): „FRA“ nebo „mf:FRA“ → stát, „zv:Lev“ → Lev; čísla (id památek) se vynechají.
export function nazevChyby(klic, info = {}) {
  const posledni = String(klic).split(':').pop();
  if (/^[A-Z]{3}$/.test(posledni)) return info[posledni]?.name || null;
  return /\d/.test(posledni) || !posledni ? null : posledni;
}
export function sekceDoporuceni({ temata, hraj, nazvy = {}, dlazdice = [], spust = null, pro5az7 = false, info = {}, rychly = null }) {
  const chyby = cti('globus-kviz-chyby', {});
  // U tématu i to, v čem se dítě plete nejčastěji (nejvýš 4 položky).
  const nejcasteji = (t) => Object.entries(chyby[t] || {}).sort((a, b) => b[1] - a[1]).map(([k, n]) => [nazevChyby(k, info), n]).filter(([x]) => x).slice(0, 4);
  const souhrn = Object.entries(chyby).map(([t, d]) => [t, Object.values(d).reduce((s, x) => s + x, 0)]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const a = aktivita();
  const akce = {};
  for (const den of Object.values(a)) for (const [k, v] of Object.entries(den)) if (k.startsWith('akce:')) akce[k.slice(5)] = (akce[k.slice(5)] || 0) + v;
  const oblibene = Object.entries(akce).sort((x, y) => y[1] - x[1]).slice(0, 5);
  return h('section', { class: 'rodice-sekce' }, h('h3', {}, '💡 Co dál procvičit'),
    souhrn.length ? h('ul', { class: 'tyden-cisla' }, ...souhrn.map(([t, n]) => {
      const co = nejcasteji(t);
      return h('li', {}, `${temata[t]?.nazev || t}: ${n}× chyba `,
        co.length ? h('small', { class: 'rodice-chyby-co' }, `(${co.map(([x, m]) => `${x}${m > 1 ? ` ${m}×` : ''}`).join(', ')}) `) : null,
        h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: () => hraj(t) }, '▶ Procvičit'));
    })) : h('p', { class: 'poznamka' }, 'Zatím žádné chyby – výborně! 🎉'),
    rychleKNaprave(rychly),
    oblibene.length ? h('p', { class: 'poznamka' }, `Nejoblíbenější: ${oblibene.map(([k, n]) => `${nazvy[k] || k} (${n}×)`).join(', ')}.`) : null,
    tipyNevyzkousene(dlazdice, akce, spust, pro5az7));
}
// Rychlé kvízy, které dítěti nešly (K076): poslední výsledek pod 70 %, nejhorší napřed, nejvýš tři – klepnutím znovu.
function rychleKNaprave(rychly) {
  if (!rychly) return null;
  const v = cti('globus-rychle-vysledky', {});
  const slabe = Object.entries(v || {}).filter(([, x]) => Array.isArray(x) && x[1] > 0 && x[0] / x[1] < 0.7)
    .sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]).slice(0, 3);
  if (!slabe.length) return null;
  return h('p', { class: 'poznamka rodice-rychle' }, '⚡ Rychlé kvízy, které ještě nejdou: ',
    ...slabe.flatMap(([k, [b, z, , nazev]], i) => [i ? ', ' : null,
      h('button', { type: 'button', class: 'odkaz-tlacitko rodice-rychly', 'data-klic': k, onclick: () => rychly(k) }, `${nazev || k} (${b} z ${z}) ▶`)]));
}
// Ještě nevyzkoušené (J004): tři náhodné dlaždice Objevuj, které dítě ještě neotevřelo – nejmenším jen ty pro malé.
function tipyNevyzkousene(dlazdice, akce, spust, pro5az7) {
  if (!spust) return null;
  const vhodne = dlazdice.filter(([k, , , proMale]) => !akce[k] && (!pro5az7 || proMale));
  for (let i = vhodne.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [vhodne[i], vhodne[j]] = [vhodne[j], vhodne[i]];
  }
  const tipy = vhodne.slice(0, 3);
  if (!tipy.length) return null;
  return h('p', { class: 'poznamka rodice-tipy' }, '🆕 Ještě nevyzkoušené – zkuste spolu: ',
    ...tipy.flatMap(([k, nazev, ikona], i) => [i ? ', ' : null, h('button', { type: 'button', class: 'odkaz-tlacitko rodice-tip', 'data-klic': k, onclick: () => spust(k) }, `${ikona} ${nazev}`)]));
}

// ------------------------------------------------------------------ začínat na Česku
const KLIC_START = 'globus-start';
export const startNaCesku = () => { try { return localStorage.getItem(KLIC_START) === 'cesko'; } catch { return false; } };
export function sekceStart() {
  const zap = h('input', { type: 'checkbox', checked: startNaCesku() });
  zap.addEventListener('change', () => { try { if (zap.checked) localStorage.setItem(KLIC_START, 'cesko'); else localStorage.removeItem(KLIC_START); } catch { /* nic */ } });
  return h('section', { class: 'rodice-sekce' }, h('h3', {}, '🏁 Po spuštění'),
    h('label', { class: 'napoveda-prepinac' }, zap, h('span', {}, '🇨🇿 Začínat na Česku (jinak tam, kde dítě minule skončilo)')));
}

/** Sdílení pokroku odkazem (bez jména) a test k tisku. */
export function sekceSdileni({ souhrn, info }) {
  const stav = h('p', { class: 'poznamka', 'aria-live': 'polite' });
  return h('section', { class: 'rodice-sekce' }, h('h3', {}, '📤 Sdílet a tisknout'),
    h('p', { class: 'poznamka' }, 'Odkaz ukáže babičce nebo paní učitelce, kolik dítě objevilo – jen čísla, bez jména.'),
    h('div', { class: 'kviz-tlacitka' },
      h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: async () => {
        const url = odkazPokroku(souhrn());
        window.globus.posledniOdkazPokroku = url;
        try { await navigator.clipboard.writeText(url); stav.textContent = '✓ Odkaz je zkopírovaný.'; } catch { stav.replaceChildren(h('input', { class: 'kviz-odkaz', value: url, readonly: true })); }
      } }, '📊 Odkaz s pokrokem'),
      h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => { window.globus.posledniTest = tiskniTest(info()); } }, '🖨️ Test k tisku (s klíčem)'),
      h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => { window.globus.posledniTest = tiskniTest(info(), true); } }, '🖨️ Test pro třídu – varianty A a B')),
    stav);
}

// ------------------------------------------------------------------ sdílení pokroku odkazem
export function odkazPokroku(souhrn) {
  return `${location.origin}${location.pathname}?prehled=${b64({ ...souhrn, d: dnesKlic() })}`;
}
export const prectiPokrok = (t) => zB64(t);
export function kartaPokroku(p) {
  return [h('p', { class: 'nadtitul' }, 'Pokrok dítěte'), h('h2', {}, `📊 ${esc(p.j || 'Přehled')}`),
    h('dl', { class: 'fakta' },
      h('div', {}, h('dt', {}, 'Objevené státy'), h('dd', {}, String(p.staty ?? 0))), h('div', {}, h('dt', {}, 'Odznaky'), h('dd', {}, String(p.odznaky ?? 0))),
      h('div', {}, h('dt', {}, 'Lekce'), h('dd', {}, String(p.lekce ?? 0))), h('div', {}, h('dt', {}, 'Série otázek dne'), h('dd', {}, String(p.serie ?? 0)))),
    h('p', { class: 'poznamka' }, `Stav k ${p.d || '?'}. Jen pro čtení – nic se tím nemění.`)];
}

// ------------------------------------------------------------------ test k tisku (více témat)
// otazkyB (J081): druhá varianta testu – stejné druhy otázek, jiné státy (aby se nedalo opisovat od souseda).
export function htmlTestu(nazev, otazky, otazkyB = null) {
  const foto = (o) => (typeof o.foto === 'string' && /^data:image\//.test(o.foto) ? `<img class="foto" src="${o.foto}" alt="">` : '');
  const radky = (ot) => ot.map((o) => `<li><p>${esc(o.q)}</p>${foto(o)}${o.moznosti ? `<p class="m">${o.moznosti.map((m) => `<span>☐ ${esc(m)}</span>`).join('')}</p>` : '<p class="linka"></p>'}</li>`).join('');
  const klic = (ot) => `<ol style="list-style:none;padding:0">${ot.map((o, i) => `<li>${i + 1}. ${esc(o.a)}</li>`).join('')}</ol>`;
  const hlava = `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>${esc(nazev)}</title><style>body{font-family:system-ui,sans-serif;margin:14mm}
li{margin-bottom:12px;break-inside:avoid;page-break-inside:avoid}.foto{display:block;max-width:70mm;max-height:50mm;margin:2mm 0;border-radius:2mm}.m span{display:inline-block;margin-right:18px}.linka{border-bottom:1px solid #999;height:18px;width:70%}.klic{page-break-before:always;font-size:13px;columns:2}
.jmeno{border-bottom:1px solid #999;width:60%;padding-bottom:4px}.varianta+.varianta{page-break-before:always}</style></head><body>`;
  if (!otazkyB) {
    return `${hlava}<h1>${esc(nazev)}</h1><p class="jmeno">Jméno:</p><ol>${radky(otazky)}</ol>
<div class="klic"><h2>Klíč správných odpovědí</h2>${klic(otazky)}</div></body></html>`;
  }
  const varianta = (pismeno, ot) => `<section class="varianta"><h1>${esc(nazev)} – varianta ${pismeno}</h1><p class="jmeno">Jméno:</p><ol>${radky(ot)}</ol></section>`;
  return `${hlava}${varianta('A', otazky)}${varianta('B', otazkyB)}
<div class="klic"><h2>Klíč – varianta A</h2>${klic(otazky)}<h2>Klíč – varianta B</h2>${klic(otazkyB)}</div></body></html>`;
}
export function testZInfo(info, pocet = 12, bez = new Set()) {
  const staty = Object.entries(info).filter(([id, s]) => s.stat && s.iso2 && (s.obyvatel || 0) >= 3e6 && s.mesta?.[0] && !bez.has(id)).map(([id, s]) => ({ ...s, id }));
  const zam = (a) => [...a].sort(() => Math.random() - 0.5);
  const NAZVY = { evropa: 'Evropa', asie: 'Asie', afrika: 'Afrika', severni_amerika: 'Severní Amerika', jizni_amerika: 'Jižní Amerika', oceanie: 'Austrálie a Oceánie' };
  const out = [];
  for (const s of zam(staty).slice(0, pocet)) {
    const typ = out.length % 3;
    if (typ === 0) out.push({ q: `Jak se jmenuje hlavní město státu ${s.name}?`, a: s.mesta[0], id: s.id });
    else if (typ === 1) out.push({ q: `Na kterém světadíle leží ${s.name}?`, a: { evropa: 'Evropa', asie: 'Asie', afrika: 'Afrika', severni_amerika: 'Severní Amerika', jizni_amerika: 'Jižní Amerika', oceanie: 'Austrálie a Oceánie' }[s.kont] || '?',
      moznosti: Object.values(NAZVY).filter((x) => x !== NAZVY[DRUHY_SVETADIL[s.id]]), id: s.id });
    else {
      const jine = zam(staty.filter((x) => x !== s)).slice(0, 3).map((x) => x.mesta[0]);
      out.push({ q: `Které město je hlavním městem státu ${s.name}?`, a: s.mesta[0], moznosti: zam([s.mesta[0], ...jine]), id: s.id });
    }
  }
  return out;
}
export function tiskniTest(info, ab = false) {
  const ram = document.createElement('iframe');
  ram.className = 'tisk-ramec';
  ram.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0';
  ram.setAttribute('aria-hidden', 'true');
  document.body.append(ram);
  ram.contentDocument.open();
  const a = testZInfo(info);
  ram.contentDocument.write(htmlTestu('Zeměpisný test – hlavní města a světadíly', a, ab ? testZInfo(info, a.length, new Set(a.map((o) => o.id))) : null));
  ram.contentDocument.close();
  setTimeout(() => { try { ram.contentWindow.print(); } catch { /* nic */ } setTimeout(() => ram.remove(), 60_000); }, 400);
  return ram;
}

// ------------------------------------------------------------------ kvíz s vlastními otázkami
const KLIC_OTAZKY = 'globus-vlastni-otazky';
export const vlastniOtazky = () => cti(KLIC_OTAZKY, []);
// Fotka k otázce (D079): zmenšená (nejvýš 800 px) jen v tomhle zařízení (IndexedDB) – nikam se neposílá ani odkazem.
let fotkyDb = null;
function otevriFotky() {
  fotkyDb ||= new Promise((ok) => {
    try {
      const r = indexedDB.open('globus-otazky-fotky', 1);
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
    const q = fn(db.transaction('fotky', mod).objectStore('fotky'));
    q.onsuccess = () => ok(q.result ?? null);
    q.onerror = () => ok(null);
  } catch { ok(null); }
}));
export const fotkaOtazky = (id) => fotky('readonly', (st) => st.get(id));
const ulozFotkuOtazky = (id, blob) => fotky('readwrite', (st) => st.put(blob, id));
const smazFotkuOtazky = (id) => (id ? fotky('readwrite', (st) => st.delete(id)) : Promise.resolve());
/** Smazat fotky všech vlastních otázek (Soukromí). */
export async function smazFotkyOtazek() {
  const db = await fotkyDb;
  db?.close();
  fotkyDb = null;
  await new Promise((ok) => {
    try {
      const r = indexedDB.deleteDatabase('globus-otazky-fotky');
      r.onsuccess = () => ok();
      r.onerror = () => ok();
      r.onblocked = () => ok();
    } catch { ok(); }
  });
}
// Uložit seznam (nejvýš 30 otázek) – fotky otázek, které z něj vypadly, smazat.
function ulozOtazky(v) {
  for (const o of v.slice(0, -30)) smazFotkuOtazky(o.f);
  zapis(KLIC_OTAZKY, v.slice(-30));
}
// Víc otázek najednou (D081): jeden řádek = „otázka; správná odpověď; špatná; špatná“ – oddělovač ; nebo | nebo
// tabulátor (zkopírované řádky z tabulky). Špatné odpovědi jdou i za sebou s čárkou.
export function prectiRadkyOtazek(text) {
  return String(text || '').split(/\r?\n/).map((r) => r.split(/[;|\t]/).map((x) => x.trim()).filter(Boolean))
    .filter((c) => c.length >= 3)
    .map(([q, a, ...sp]) => ({ q: q.slice(0, 120), a: a.slice(0, 40), s: sp.flatMap((x) => x.split(',')).map((x) => x.trim().slice(0, 40)).filter((x) => x && x !== a).slice(0, 3) }))
    .filter((o) => o.q && o.a && o.s.length);
}
// Soubor s otázkami (J080): učitel uloží sadu do souboru a pošle ji kolegům (e-mailem, přes školní disk);
// ti ji načtou do svého glóbu. Fotky v souboru nejsou – zůstávají v zařízení.
const MAX_OTAZKA = 400;
export function prectiSouborOtazek(d) {
  if (!d || d.typ !== 'globus-otazky' || !Array.isArray(d.otazky)) return [];
  const text = (x, n) => (typeof x === 'string' ? x.trim().slice(0, n) : '');
  return d.otazky.map((o) => ({ q: text(o?.q, MAX_OTAZKA), a: text(o?.a, 40), s: (Array.isArray(o?.s) ? o.s : []).map((x) => text(x, 40)).filter((x) => x && x !== text(o?.a, 40)).slice(0, 3) }))
    .filter((o) => o.q && o.a && o.s.length).slice(0, 30);
}
export const souborOtazek = (otazky) => ({ typ: 'globus-otazky', verze: 1, otazky: otazky.map(({ f, ...o }) => o) });
// Kolik otázek: „1 otázka“, „3 otázky“, „12 otázek“.
const pocetOtazek = (n) => `${n} ${n === 1 ? 'otázka' : n >= 2 && n <= 4 ? 'otázky' : 'otázek'}`;
function stahniJson(data, jmeno) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }));
  const a = h('a', { href: url, download: jmeno, hidden: true });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
// Hotové sady otázek do souboru (K220, K230): z rychlých kvízů glóbu – střídavě ze všech kvízů sady, bez opakování,
// nejvýš 30 (víc vlastních otázek glóbus nepodrží). Učitel je načte do svých otázek, nebo je pošle kolegům.
export const HOTOVE_SADY = [
  ['🦁 Zvířata světa', 'zvirata-sveta', ['prostrediZvirat', 'potravaZvirat', 'zvireStatu']],
  ['📜 Krátká historie států', 'historie-statu', ['historieStatu']],
];
export async function hotovaSada(klice, sadaKvizu, n = 30) {
  // Generátor dá 10 otázek – víc kol, ať je z čeho vybrat 30 různých.
  const kol = Math.ceil((n * 1.5) / (10 * klice.length)) + 1;
  const sady = await Promise.all(klice.flatMap((k) => Array.from({ length: kol }, () => Promise.resolve().then(() => sadaKvizu(k)).catch(() => []))));
  const out = [];
  const videne = new Set();
  const delka = Math.max(0, ...sady.map((s) => (Array.isArray(s) ? s.length : 0)));
  for (let i = 0; i < delka && out.length < n; i += 1) {
    for (const s of sady) {
      const o = Array.isArray(s) ? s[i] : null;
      if (!o || out.length >= n) continue;
      const q = String(o.q || '').trim();
      const a = String(o.a ?? '').trim();
      const spatne = [...new Set((o.moznosti || []).map((x) => String(x).trim()))].filter((x) => x && x !== a).slice(0, 3);
      if (!q || q.length > MAX_OTAZKA || !a || a.length > 40 || !spatne.length || spatne.some((x) => x.length > 40) || videne.has(q)) continue;
      videne.add(q);
      out.push({ q, a, s: spatne });
    }
  }
  return out;
}
function sdileniSouborem(vykresli, sadaKvizu) {
  const hlaska = h('p', { class: 'poznamka', 'aria-live': 'polite' });
  const nahled = h('div', { class: 'vlastni-soubor-nahled', hidden: true });
  const vyber = h('input', { type: 'file', accept: '.json,application/json', class: 'vlastni-soubor', hidden: true, 'aria-label': 'Soubor s otázkami' });
  vyber.addEventListener('change', async () => {
    const f = vyber.files?.[0];
    if (!f) return;
    nahled.hidden = true;
    try {
      const nove = prectiSouborOtazek(JSON.parse(await f.text()));
      if (!nove.length) hlaska.textContent = 'V souboru nejsou žádné otázky z glóbu.';
      else {
        // Náhled před načtením (K219): co v souboru je – otázky se přidají až po potvrzení.
        hlaska.textContent = '';
        const navic = vlastniOtazky().length + nove.length - 30;
        nahled.replaceChildren(
          h('p', {}, h('strong', {}, `📂 ${f.name}: ${pocetOtazek(nove.length)}`)),
          h('ol', { class: 'vlastni-nahled-seznam' }, ...nove.slice(0, 5).map((o) => h('li', {}, `${o.q} – `, h('strong', {}, o.a)))),
          nove.length > 5 ? h('p', { class: 'poznamka' }, `… a ještě ${pocetOtazek(nove.length - 5)}.`) : null,
          navic > 0 ? h('p', { class: 'poznamka' }, `Glóbus podrží nejvýš 30 otázek – ${pocetOtazek(navic)} z těch nejstarších vypadne.`) : null,
          h('div', { class: 'rodice-radek' },
            h('button', { type: 'button', class: 'tlacitko-start vlastni-soubor-nacist', onclick: () => {
              ulozOtazky([...vlastniOtazky(), ...nove]);
              vykresli();
              nahled.hidden = true;
              hlaska.textContent = `Načteno: ${pocetOtazek(nove.length)}.`;
            } }, '✓ Načíst otázky'),
            h('button', { type: 'button', class: 'tlacitko-sekundarni vlastni-soubor-zrusit', onclick: () => {
              nahled.hidden = true;
              hlaska.textContent = 'Načtení zrušeno – nic se nezměnilo.';
            } }, 'Zrušit')));
        nahled.hidden = false;
      }
    } catch {
      hlaska.textContent = 'Soubor se nepodařilo přečíst – je to soubor s otázkami z glóbu?';
    }
    vyber.value = '';
  });
  return h('details', { class: 'vlastni-hromadne-blok' }, h('summary', {}, '🗂️ Sdílet sadu otázek souborem (třeba s kolegy ve škole)'),
    h('p', { class: 'poznamka' }, 'Uložte otázky do souboru a pošlete ho e-mailem nebo přes školní disk – kolega ho tady načte. Fotky se do souboru nedávají.'),
    h('div', { class: 'rodice-radek' },
      h('button', { type: 'button', class: 'tlacitko-sekundarni vlastni-ulozit', onclick: () => {
        const data = souborOtazek(vlastniOtazky());
        if (!data.otazky.length) { hlaska.textContent = 'Zatím tu nejsou žádné otázky k uložení.'; return; }
        stahniJson(data, 'otazky-globus.json');
        hlaska.textContent = `Uloženo: ${pocetOtazek(data.otazky.length)} do souboru otazky-globus.json.`;
      } }, '💾 Uložit do souboru'),
      h('button', { type: 'button', class: 'tlacitko-sekundarni vlastni-nacist', onclick: () => vyber.click() }, '📂 Načíst ze souboru'),
      vyber),
    sadaKvizu ? h('div', { class: 'rodice-radek vlastni-hotove-sady' }, h('span', {}, '⬇️ Hotové sady do souboru:'),
      ...HOTOVE_SADY.map(([nazev, soubor, klice]) => h('button', { type: 'button', class: 'tlacitko-sekundarni vlastni-hotova-sada', 'data-sada': soubor, onclick: async (e) => {
        const b = e.currentTarget;
        b.disabled = true;
        hlaska.textContent = '⏳ Připravuji otázky…';
        try {
          const otazky = await hotovaSada(klice, sadaKvizu);
          if (!otazky.length) throw new Error('prázdná sada');
          const data = souborOtazek(otazky);
          const jmeno = `otazky-${soubor}.json`;
          window.globus && (window.globus.posledniSadaOtazek = { jmeno, data });
          stahniJson(data, jmeno);
          hlaska.textContent = `Uloženo: ${pocetOtazek(otazky.length)} do souboru ${jmeno} – načtěte ho tady (📂) nebo ho pošlete kolegům.`;
        } catch {
          hlaska.textContent = 'Sadu se nepodařilo připravit – zkuste to znovu.';
        }
        b.disabled = false;
      } }, nazev))) : null,
    nahled, hlaska);
}
// Test z vlastních otázek k tisku (K218): možnosti zamíchané, u otázky s fotkou i fotka (ze zařízení, rovnou v testu),
// na konci klíč pro učitele.
export async function htmlTestuVlastnich(otazky) {
  const zam = (x) => [...x].sort(() => Math.random() - 0.5);
  const sFotkami = await Promise.all(otazky.map(async (o) => {
    const blob = o.f ? await fotkaOtazky(o.f) : null;
    return { q: o.q, a: o.a, moznosti: zam([o.a, ...(o.s || [])]), foto: blob ? await naDataUrl(blob) : null };
  }));
  return htmlTestu('Kvíz s vlastními otázkami', sFotkami);
}
export function sekceVlastniOtazky({ hraj, sadaKvizu }) {
  const seznam = h('ol', { class: 'vlastni-otazky' });
  const q = h('input', { type: 'text', maxlength: 120, class: 'denik-poznamka', placeholder: 'Otázka (třeba: Jak se jmenuje naše řeka?)', 'aria-label': 'Otázka' });
  const a = h('input', { type: 'text', maxlength: 40, class: 'denik-poznamka', placeholder: 'Správná odpověď', 'aria-label': 'Správná odpověď' });
  const spatne = h('input', { type: 'text', maxlength: 120, class: 'denik-poznamka', placeholder: 'Špatné odpovědi oddělené čárkou', 'aria-label': 'Špatné odpovědi' });
  const foto = h('input', { type: 'file', accept: 'image/*', class: 'vlastni-foto-soubor', 'aria-label': 'Fotka k otázce (nepovinné)' });
  // Kopírovat a upravit (K224): otázka se zkopíruje do formuláře – po úpravě se přidá jako nová (původní zůstane).
  const vykresli = () => seznam.replaceChildren(...vlastniOtazky().map((o, i) => h('li', {}, o.f ? '📷 ' : null, `${o.q} – `, h('strong', {}, o.a), ' ',
    h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: () => { const v = vlastniOtazky(); const [pryc] = v.splice(i, 1); smazFotkuOtazky(pryc?.f); zapis(KLIC_OTAZKY, v); vykresli(); } }, 'smazat'), ' ',
    h('button', { type: 'button', class: 'odkaz-tlacitko vlastni-kopirovat', onclick: () => {
      q.value = o.q;
      a.value = o.a;
      spatne.value = (o.s || []).join(', ');
      q.focus();
      q.scrollIntoView?.({ block: 'center' });
    } }, 'kopírovat a upravit'))));
  vykresli();
  const tiskHlaska = h('p', { class: 'poznamka', 'aria-live': 'polite' });
  return h('section', { class: 'rodice-sekce' }, h('h3', {}, '✍️ Vlastní otázky'),
    h('p', { class: 'poznamka' }, 'Napište dítěti vlastní otázky – třeba o vašem městě nebo o dovolené. K otázce můžete přidat i fotku (třeba „Kde jsme byli na téhle fotce?“) – zůstane jen v tomhle zařízení.'), seznam,
    h('div', { class: 'vlastni-formular' }, q, a, spatne, h('label', { class: 'vlastni-foto' }, '📷 Fotka (nepovinné) ', foto), h('button', {
      type: 'button', class: 'tlacitko-sekundarni', onclick: async (e) => {
        const sp = spatne.value.split(',').map((x) => x.trim()).filter(Boolean).slice(0, 3);
        if (!q.value.trim() || !a.value.trim() || !sp.length) return;
        const o = { q: q.value.trim(), a: a.value.trim(), s: sp };
        const soubor = foto.files?.[0];
        q.value = ''; a.value = ''; spatne.value = '';
        if (soubor) {
          const b = e.currentTarget;
          b.disabled = true;
          try {
            const blob = await zmensiFotku(soubor, 800);
            const id = `f${Date.now().toString(36)}`;
            if (blob && await ulozFotkuOtazky(id, blob) !== null) o.f = id;
          } catch { /* fotku se nepodařilo načíst – otázka bez ní */ }
          b.disabled = false;
          foto.value = '';
        }
        ulozOtazky([...vlastniOtazky(), o]);
        vykresli();
      },
    }, '➕ Přidat')),
    hromadneOtazky(vykresli),
    sdileniSouborem(vykresli, sadaKvizu),
    h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-start', onclick: () => hraj(vlastniOtazky()) }, '▶ Hrát'),
      h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: async (e) => {
        // Fotky zůstávají v zařízení – odkazem jdou jen otázky.
        const url = `${location.origin}${location.pathname}?otazky=${b64(vlastniOtazky().map(({ f, ...o }) => o))}`;
        try { await navigator.clipboard.writeText(url); e.currentTarget.textContent = '✓ Odkaz zkopírován'; } catch { e.currentTarget.replaceWith(h('input', { class: 'kviz-odkaz', value: url, readonly: true })); }
      } }, '🔗 Poslat odkazem'),
      h('button', { type: 'button', class: 'tlacitko-sekundarni vlastni-tisk', onclick: async () => {
        const otazky = vlastniOtazky();
        if (!otazky.length) { tiskHlaska.textContent = 'Zatím tu nejsou žádné otázky k tisku.'; return; }
        const [html, m] = await Promise.all([htmlTestuVlastnich(otazky), import('./tisk-kraje.js?v=f3016380')]);
        window.globus && (window.globus.posledniTestVlastni = m.tiskniHtml(html));
      } }, '🖨️ Vytisknout test')),
    tiskHlaska);
}
function hromadneOtazky(vykresli) {
  const pole = h('textarea', { class: 'vlastni-hromadne', rows: 4, 'aria-label': 'Víc otázek najednou',
    placeholder: 'Jedna otázka na řádek: otázka; správná odpověď; špatná; špatná\nTřeba: Jak se jmenuje naše řeka?; Labe; Vltava; Morava' });
  const hlaska = h('p', { class: 'poznamka', 'aria-live': 'polite' });
  const vlozit = h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => {
    const nove = prectiRadkyOtazek(pole.value);
    if (!nove.length) { hlaska.textContent = 'Nenašel jsem žádnou celou otázku – každý řádek potřebuje otázku, správnou a aspoň jednu špatnou odpověď.'; return; }
    ulozOtazky([...vlastniOtazky(), ...nove]);
    pole.value = '';
    hlaska.textContent = `Přidáno ${nove.length} ${nove.length === 1 ? 'otázka' : nove.length < 5 ? 'otázky' : 'otázek'}.`;
    vykresli();
  } }, '📋 Vložit otázky');
  return h('details', { class: 'vlastni-hromadne-blok' }, h('summary', {}, '📋 Vložit víc otázek najednou (třeba z tabulky)'), pole, vlozit, hlaska);
}
export const prectiOtazky = (t) => zB64(t);
export function hrajOtazky(otazky) {
  let d = document.getElementById('vlastni-kviz');
  if (!d) {
    d = h('dialog', { id: 'vlastni-kviz', class: 'dialog dialog-nastroj', 'aria-labelledby': 'vlastni-kviz-nadpis' });
    document.body.append(d);
  }
  let i = 0;
  let body = 0;
  const hlava = (nadtitul, nadpis) => h('div', { class: 'dialog-hlava' },
    h('div', {}, nadtitul ? h('p', { class: 'nadtitul' }, nadtitul) : null, h('h2', { id: 'vlastni-kviz-nadpis' }, nadpis)),
    h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×')));
  const dalsi = () => {
    if (i >= otazky.length) {
      if (body === otazky.length && body) oslava();
      d.replaceChildren(hlava(null, '✍️ Hotovo!'), h('div', { class: 'nastroj-obsah' }, h('p', {}, `${body} z ${otazky.length} správně.`),
        h('form', { method: 'dialog' }, h('button', { class: 'tlacitko-start' }, 'Zavřít'))));
      return;
    }
    const o = otazky[i];
    const moznosti = [o.a, ...o.s].sort(() => Math.random() - 0.5);
    const zprava = h('p', { class: 'kviz-zprava', 'aria-live': 'polite' });
    // Fotka k otázce (D079) – načte se ze zařízení; když tu není (otázky z odkazu), nic se neukáže.
    const obrazek = o.f ? h('img', { class: 'vlastni-kviz-foto', alt: 'Fotka k otázce', hidden: true }) : null;
    if (obrazek) {
      fotkaOtazky(o.f).then((blob) => {
        if (!blob) return;
        obrazek.src = URL.createObjectURL(blob);
        obrazek.hidden = false;
      }).catch(() => {});
    }
    d.replaceChildren(hlava(`Otázka ${i + 1} z ${otazky.length}`, o.q), h('div', { class: 'nastroj-obsah' }, ...(obrazek ? [obrazek] : []),
      h('div', { class: 'kviz-moznosti' }, ...moznosti.map((m) => h('button', {
        type: 'button', class: 'kviz-moznost', onclick: (e) => {
          const ok = m === o.a;
          if (ok) body += 1;
          zvuk(ok ? 'ok' : 'chyba');
          for (const b of d.querySelectorAll('.kviz-moznost')) { b.disabled = true; if (b.textContent === o.a) b.classList.add('ok'); }
          if (!ok) e.currentTarget.classList.add('spatne');
          zprava.textContent = ok ? '✅ Správně!' : `❌ Správně je: ${o.a}`;
          i += 1;
          setTimeout(dalsi, 1400);
        },
      }, m))), zprava));
    mluv(o.q);
  };
  dalsi();
  if (!d.open) d.showModal();
}

// ------------------------------------------------------------------ nahlášené otázky (D087)
export function sekceNahlasene() {
  let d = [];
  try { d = JSON.parse(localStorage.getItem('globus-nahlasene') || '[]'); } catch { /* nic */ }
  if (!d.length) return null;
  const sekce = h('section', { class: 'rodice-sekce rodice-nahlasene' }, h('h3', {}, `⚑ Otázky, které dítě nahlásilo jako špatné (${d.length})`),
    h('p', { class: 'poznamka' }, 'Pomozte nám glóbus vylepšit – když je otázka opravdu špatně, pošlete ji autorovi (zkopírujte text).'),
    h('ul', {}, ...d.slice().reverse().map((x) => h('li', {}, h('small', {}, `${x.d} · ${x.kviz}: `), x.q, h('small', {}, ` (glóbus říká: ${x.a})`)))),
    h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => { try { localStorage.removeItem('globus-nahlasene'); } catch { /* nic */ } sekce.remove(); } }, '🗑 Smazat seznam'));
  return sekce;
}
