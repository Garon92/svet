// Nástroje pro rodiče (načtou se až při použití): profily dětí, rodičovský zámek, připomenutí přestávky,
// skrytá témata, režim pro projektor, týdenní přehled, stránka Soukromí, technické údaje k nahlášení chyby,
// výsledek úkolu od učitele a tisk pexesa a kvarteta.
import { smazVsechnyFotky } from './denik.js?v=3a8ecf44';
import { h, sTvarem } from './dom.js?v=3a8ecf44';
import { TEMATA } from './kviz.js?v=3a8ecf44';
import { mluv } from './hlas.js?v=3a8ecf44';
import {
  IKONY_PROFILU, KLICE_DITETE, TEMATA_SKRYTI, aktivita, dnesKlic, hashPinu, jmenoNaList, limitPrestavky, nastavLimitPrestavky, overPin, prepniProfil, profily,
  skrytaTemata, smazProfil, ulozProfily, ulozSkryta, ulozZamek, vynulujPrestavku, zamek,
} from './rodice-zaklad.js?v=3a8ecf44';

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// ------------------------------------------------------------------ profily dětí
export function sekceProfily({ onPrepnuto }) {
  const d = profily();
  const seznam = h('div', { class: 'profily' }, ...d.seznam.map((p) => h('div', { class: `profil${p.id === d.aktivni ? ' aktivni' : ''}` },
    h('span', { class: 'profil-ikona', 'aria-hidden': 'true' }, p.ikona), h('strong', {}, p.jmeno),
    p.id === d.aktivni ? h('small', {}, ' – teď hraje') : h('button', {
      type: 'button', class: 'tlacitko-sekundarni', onclick: () => { if (prepniProfil(p.id)) onPrepnuto?.(); },
    }, 'Přepnout'),
    p.id !== d.aktivni ? h('button', {
      type: 'button', class: 'odkaz-tlacitko', onclick: (e) => {
        const b = e.currentTarget;
        if (b.dataset.potvrd) { smazProfil(p.id); b.closest('.profil').remove(); return; }
        b.dataset.potvrd = '1';
        b.textContent = 'Opravdu smazat? (i pas a deník)';
      },
    }, 'Smazat') : null)));
  const jmeno = h('input', { type: 'text', class: 'denik-poznamka', maxlength: 16, placeholder: 'Jméno dítěte', 'aria-label': 'Jméno nového dítěte' });
  let ikona = IKONY_PROFILU[d.seznam.length % IKONY_PROFILU.length];
  const ikony = h('div', { class: 'stitky' }, ...IKONY_PROFILU.map((i) => h('button', {
    type: 'button', class: `stitek${i === ikona ? ' aktivni' : ''}`, 'aria-label': `Ikonka ${i}`, onclick: (e) => {
      ikona = i;
      for (const b of e.currentTarget.parentElement.children) b.classList.toggle('aktivni', b === e.currentTarget);
    },
  }, i)));
  return h('section', { class: 'rodice-sekce' },
    h('h3', {}, '👧👦 Děti na tomhle zařízení'),
    h('p', { class: 'poznamka' }, 'Každé dítě má svůj pas, deník, sérii otázek dne, kvízy a hry. Jména zůstanou jen v tomhle zařízení.'),
    seznam,
    h('div', { class: 'rodice-radek' }, jmeno, h('button', {
      type: 'button', class: 'tlacitko-sekundarni', onclick: () => {
        const n = jmeno.value.trim();
        if (!n) return jmeno.focus();
        const dd = profily();
        const id = `p${Date.now().toString(36)}`;
        dd.seznam.push({ id, jmeno: n.slice(0, 16), ikona });
        ulozProfily(dd);
        seznam.append(h('div', { class: 'profil' }, h('span', { class: 'profil-ikona' }, ikona), h('strong', {}, n),
          h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => { if (prepniProfil(id)) onPrepnuto?.(); } }, 'Přepnout')));
        jmeno.value = '';
      },
    }, '➕ Přidat dítě')), ikony);
}

// ------------------------------------------------------------------ zámek, přestávka, skrytá témata, projektor
export function sekceZamek({ onZmena }) {
  const z = zamek();
  const pin = h('input', { type: 'password', inputmode: 'numeric', maxlength: 4, pattern: '[0-9]*', class: 'denik-poznamka rodice-pin', placeholder: 'PIN (4 číslice)', 'aria-label': 'PIN pro rodiče' });
  const zprava = h('p', { class: 'poznamka', 'aria-live': 'polite' }, z.pin ? '🔒 PIN je nastavený.' : 'PIN zatím není – nastavení může měnit kdokoli.');
  const prepinac = (popis, klic) => h('label', { class: 'napoveda-prepinac' },
    h('input', { type: 'checkbox', checked: !!z[klic], onchange: (e) => { const zz = zamek(); zz[klic] = e.target.checked; ulozZamek(zz); onZmena?.(); } }), h('span', {}, popis));
  return h('section', { class: 'rodice-sekce' },
    h('h3', {}, '🔒 Rodičovský zámek'),
    prepinac('Vypnout věci z internetu: rádia, fotky, články z Wikipedie, starty raket a hru na dvou zařízeních', 'bezInternetu'),
    prepinac('Nepouštět odkazy ven (Wikipedie, Mapy.cz, weby rádií…) – glóbus zůstane jediná otevřená stránka', 'bezOdkazu'),
    prepinac('Nastavení a „Pro rodiče“ chránit PINem', 'nastaveni'),
    // Sourozenci (J008): přepnout na jiné dítě jde jen s PINem – nikdo si „nepůjčí“ cizí pas.
    prepinac('Přepnutí na jiné dítě chránit PINem', 'profily'),
    h('div', { class: 'rodice-radek' }, pin, h('button', {
      type: 'button', class: 'tlacitko-sekundarni', onclick: async () => {
        if (!/^\d{4}$/.test(pin.value)) { zprava.textContent = 'PIN musí mít 4 číslice.'; return; }
        const zz = zamek();
        zz.pin = await hashPinu(pin.value);
        ulozZamek(zz);
        pin.value = '';
        zprava.textContent = '🔒 PIN je nastavený. Zapamatujte si ho – zapomenutý PIN jde zrušit jen smazáním dat glóbu.';
      },
    }, 'Nastavit PIN'), z.pin ? h('button', {
      type: 'button', class: 'odkaz-tlacitko', onclick: () => { const zz = zamek(); delete zz.pin; ulozZamek(zz); zprava.textContent = 'PIN je zrušený.'; },
    }, 'Zrušit PIN') : null),
    zprava);
}

export function sekcePrestavka() {
  const volby = { 0: 'Vypnuto', 20: '20 minut', 30: '30 minut', 45: '45 minut', 60: '1 hodina' };
  const ted = String(limitPrestavky());
  return h('section', { class: 'rodice-sekce' },
    h('h3', {}, '⏸️ Připomenout přestávku'),
    h('p', { class: 'poznamka' }, 'Po nastavené době (počítá se jen čas, kdy je glóbus otevřený) se ukáže „Čas na přestávku“ s nápadem na protažení.'),
    h('div', { class: 'kviz-volby', role: 'radiogroup', 'aria-label': 'Přestávka po' }, ...Object.entries(volby).map(([k, v]) => h('button', {
      type: 'button', class: 'kviz-volba', role: 'radio', 'aria-checked': String(ted === k), onclick: (e) => {
        nastavLimitPrestavky(Number(k));
        vynulujPrestavku();
        for (const b of e.currentTarget.parentElement.children) b.setAttribute('aria-checked', String(b === e.currentTarget));
      },
    }, v))));
}

export function sekceSkryt({ onZmena }) {
  const d = skrytaTemata();
  return h('section', { class: 'rodice-sekce' },
    h('h3', {}, '🙈 Skrýt témata'),
    h('p', { class: 'poznamka' }, 'Co dítě zatím nemá vidět – zmizí z Objevuj, hledání i vrstev.'),
    ...Object.entries(TEMATA_SKRYTI).map(([id, t]) => h('label', { class: 'napoveda-prepinac' },
      h('input', { type: 'checkbox', checked: !!d[id], onchange: (e) => { const dd = skrytaTemata(); dd[id] = e.target.checked; ulozSkryta(dd); onZmena?.(); } }),
      h('span', {}, t.nazev))));
}

export function sekceProjektor() {
  const zap = (() => { try { return localStorage.getItem('globus-projektor') === '1'; } catch { return false; } })();
  return h('section', { class: 'rodice-sekce' },
    h('h3', {}, '📽️ Školní projektor'),
    h('label', { class: 'napoveda-prepinac' }, h('input', {
      type: 'checkbox', checked: zap, onchange: (e) => {
        try { localStorage.setItem('globus-projektor', e.target.checked ? '1' : '0'); } catch { /* soukromé okno */ }
        document.body.classList.toggle('projektor', e.target.checked);
      },
    }), h('span', {}, 'Velké písmo a bez nastavení – pro výuku na projektoru nebo interaktivní tabuli')),
    h('p', { class: 'poznamka' }, 'Jde i odkazem: přidejte k adrese ?projektor (třeba …/svet/?projektor).'));
}

// ------------------------------------------------------------------ týdenní přehled
// Které státy za týden přibyly v pasu (jména, nejvýš 12) – „co se dítě naučilo“.
function noveStaty(dny, info) {
  const id = [...new Set(dny.flatMap((d) => d.noveStaty || []))].filter((x) => info[x]);
  if (!id.length) return null;
  const jmena = id.slice(0, 12).map((x) => info[x].name);
  return h('small', { class: 'tyden-nove' }, ` – ${jmena.join(', ')}${id.length > 12 ? ` a ${id.length - 12} dalších` : ''}`);
}
// Nová zvířata, rostliny a přečtené historie států za týden (K221) – jména, nejvýš 10.
function noveZaTyden(dny, klic) {
  const jmena = [...new Set(dny.flatMap((d) => d[klic] || []))];
  if (!jmena.length) return null;
  return h('small', { class: 'tyden-nove' }, ` – ${jmena.slice(0, 10).join(', ')}${jmena.length > 10 ? ` a ${jmena.length - 10} dalších` : ''}`);
}
// Přehled posledních 30 dní jako tabulka CSV (D078) – středníky a čárka v desetinných číslech, ať ji Excel
// v češtině rovnou otevře. Jen čísla z tohohle zařízení, nic jiného (žádná jména).
export function csvAktivity(a = aktivita(), dni = 30, od = new Date()) {
  const radky = [['Datum', 'Minuty', 'Otázek v kvízech', 'Správně', 'Úspěšnost %', 'Nové státy', 'Lekce'].join(';')];
  for (let i = dni - 1; i >= 0; i -= 1) {
    const d = new Date(od.getFullYear(), od.getMonth(), od.getDate() - i);
    const x = a[dnesKlic(d)] || {};
    const otazky = x.otazky || 0;
    const uspesnost = otazky ? String(Math.round(((x.spravne || 0) / otazky) * 1000) / 10).replace('.', ',') : '';
    radky.push([d.toLocaleDateString('cs-CZ'), x.minuty || 0, otazky, x.spravne || 0, uspesnost, x.staty || 0, x.lekce || 0].join(';'));
  }
  return `\ufeff${radky.join('\r\n')}\r\n`;
}
// Kvízy po tématech do tabulky (J079): nejlepší výsledek, hvězdy, kolik variant (oblast, režim) dítě hrálo a kolik
// otázek čeká v „Procvič chyby“. Jen čísla z tohohle zařízení.
const ctiJson = (k) => { try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch { return {}; } };
export function csvKvizu(rekordy = ctiJson('globus-kviz-rekordy'), chyby = ctiJson('globus-kviz-chyby')) {
  const souhrn = new Map();
  for (const [klic, r] of Object.entries(rekordy)) {
    if (!(r?.z > 0)) continue;
    // Starší rekordy (z doby, kdy kvíz měl jen státy) mají klíč bez tématu.
    const tema = TEMATA[klic.split('|')[0]] ? klic.split('|')[0] : 'staty';
    const x = souhrn.get(tema) || { variant: 0, nej: -1, body: 0, z: 0 };
    x.variant += 1;
    if (r.body / r.z > x.nej) Object.assign(x, { nej: r.body / r.z, body: r.body, z: r.z });
    souhrn.set(tema, x);
  }
  for (const [t, c] of Object.entries(chyby)) if (TEMATA[t] && !souhrn.has(t) && Object.keys(c || {}).length) souhrn.set(t, { variant: 0, nej: -1, body: 0, z: 0 });
  const nazev = (t) => (TEMATA[t]?.nazev || t).replace(/;/g, ',');
  const radky = [['Téma', 'Nejlepší výsledek', 'Úspěšnost %', 'Hvězdy', 'Odehrané varianty', 'Otázky k procvičení'].join(';')];
  for (const [t, x] of [...souhrn].sort((a, b) => nazev(a[0]).localeCompare(nazev(b[0]), 'cs'))) {
    const hv = x.nej >= 0.9 ? 3 : x.nej >= 0.6 ? 2 : x.nej >= 0.3 ? 1 : 0;
    radky.push([nazev(t), x.z ? `${x.body} z ${x.z}` : '', x.z ? String(Math.round(x.nej * 1000) / 10).replace('.', ',') : '', x.z ? hv : '', x.variant,
      Object.keys(chyby[t] || {}).length].join(';'));
  }
  return `\ufeff${radky.join('\r\n')}\r\n`;
}
// Diplom za posledních 30 dní (J100): souhrn z aktivity – dny s glóbem, minuty, otázky, úspěšnost, nové státy, lekce.
export function htmlDiplomuMesice(a = aktivita(), jmeno = '', od = new Date(), dni = 30) {
  const s = { minuty: 0, otazky: 0, spravne: 0, staty: 0, lekce: 0, aktivni: 0 };
  for (let i = 0; i < dni; i += 1) {
    const x = a[dnesKlic(new Date(od.getFullYear(), od.getMonth(), od.getDate() - i))] || {};
    for (const k of ['minuty', 'otazky', 'spravne', 'staty', 'lekce']) s[k] += x[k] || 0;
    if (x.minuty || x.otazky) s.aktivni += 1;
  }
  const zacatek = new Date(od.getFullYear(), od.getMonth(), od.getDate() - dni + 1).toLocaleDateString('cs-CZ');
  const uspesnost = s.otazky ? `${Math.round((100 * s.spravne) / s.otazky)} %` : '–';
  const pochvala = s.aktivni >= 15 ? 'Skvělá pravidelnost – objevuješ svět skoro každý den!'
    : s.aktivni >= 6 ? 'Pěkná práce – svět je zase o kus bližší!' : 'Dobrý začátek – svět čeká na další objevy!';
  const pole = (ikona, cislo, popis) => `<div class="pol"><span>${ikona}</span><b>${esc(String(cislo))}</b><small>${esc(popis)}</small></div>`;
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Diplom za 30 dní</title><style>
@page{size:A4;margin:14mm}body{font-family:system-ui,-apple-system,"Segoe UI",sans-serif;margin:0;color:#1a1a1a}
.ram{border:7px double #4a8ac8;border-radius:8mm;padding:14mm 12mm;text-align:center;min-height:230mm;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center;gap:4mm}
h1{font-size:44px;margin:0;color:#1c5d99}.mala{font-size:17px;margin:0;color:#555}.jmeno{font-size:30px;font-weight:700;margin:0;min-height:12mm;border-bottom:1.5px solid #999;width:70%;align-self:center}
.mrizka{display:grid;grid-template-columns:repeat(3,1fr);gap:4mm;margin:4mm 0}.pol{border:1.5px solid #c9d8ea;border-radius:4mm;padding:3mm;display:flex;flex-direction:column;align-items:center;gap:1mm}
.pol span{font-size:26px}.pol b{font-size:26px}.pol small{font-size:13px;color:#555}.pochvala{font-size:19px;font-weight:600;margin:2mm 0 0}.pata{font-size:13px;color:#777;margin-top:6mm}
</style></head><body><div class="ram"><p style="font-size:60px;margin:0">🏅</p><h1>Diplom</h1><p class="mala">získává</p><p class="jmeno">${esc(jmeno)}</p>
<p class="mala">za objevování světa od ${esc(zacatek)} do ${esc(od.toLocaleDateString('cs-CZ'))}</p>
<div class="mrizka">${pole('📅', s.aktivni, 'dní s glóbem')}${pole('⏱️', s.minuty, 'minut objevování')}${pole('❓', s.otazky, 'otázek v kvízech')}${pole('✅', uspesnost, 'odpovědí správně')}${pole('🌍', s.staty, 'nových států')}${pole('🎓', s.lekce, 'lekcí ve Škole')}</div>
<p class="pochvala">${esc(pochvala)}</p><p class="pata">Glóbus – atlas světa česky</p></div></body></html>`;
}

// Připomenutí do kalendáře (J086): týdně se opakující událost „Glóbus“ ve zvolené dny a čas – soubor .ics
// si rodič otevře v kalendáři telefonu nebo počítače (prohlížeč sám bez aplikace připomínat neumí). Čas je místní.
export const DNY_ICS = [['MO', 'Po'], ['TU', 'Út'], ['WE', 'St'], ['TH', 'Čt'], ['FR', 'Pá'], ['SA', 'So'], ['SU', 'Ne']];
export function icsPripominky({ dny = ['MO', 'WE', 'FR'], cas = '17:00', minut = 15, od = new Date(), adresa = 'https://garon92.github.io/svet/' } = {}) {
  const [hod, min] = cas.split(':').map(Number);
  const dva = (n) => String(n).padStart(2, '0');
  const den = (d) => `${d.getFullYear()}${dva(d.getMonth() + 1)}${dva(d.getDate())}`;
  // První výskyt: nejbližší zvolený den od zítřka (aby událost nezačínala v minulosti).
  const kody = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  const zacatek = new Date(od);
  zacatek.setDate(zacatek.getDate() + 1);
  for (let i = 0; i < 7 && !dny.includes(kody[zacatek.getDay()]); i += 1) zacatek.setDate(zacatek.getDate() + 1);
  const konec = new Date(zacatek);
  konec.setHours(hod, min + minut);
  const casIcs = (h0, m0) => `${dva(h0)}${dva(m0)}00`;
  const razitko = `${od.getUTCFullYear()}${dva(od.getUTCMonth() + 1)}${dva(od.getUTCDate())}T${dva(od.getUTCHours())}${dva(od.getUTCMinutes())}${dva(od.getUTCSeconds())}Z`;
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Globus//Pripominka//CS', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
    `UID:globus-${razitko}-${dny.join('')}@garon92.github.io`, `DTSTAMP:${razitko}`,
    `DTSTART:${den(zacatek)}T${casIcs(hod, min)}`, `DTEND:${den(konec)}T${casIcs(konec.getHours(), konec.getMinutes())}`,
    `RRULE:FREQ=WEEKLY;BYDAY=${dny.join(',')}`, 'SUMMARY:🌍 Glóbus – cesta po světě', `DESCRIPTION:Kvíz\\, výprava nebo lekce na Glóbusu (${minut} minut).`,
    `URL:${adresa}`, 'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', 'DESCRIPTION:Glóbus', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}
export function sekcePripominka() {
  const zvolene = new Set(['MO', 'WE', 'FR']);
  const cas = h('input', { type: 'time', value: '17:00', 'aria-label': 'Čas připomenutí', class: 'pripominka-cas' });
  const dny = h('div', { class: 'kviz-volby pripominka-dny', role: 'group', 'aria-label': 'Dny v týdnu' }, ...DNY_ICS.map(([k, n]) => h('button', {
    type: 'button', class: 'kviz-volba', 'aria-pressed': String(zvolene.has(k)), 'data-den': k, onclick: (e) => {
      if (zvolene.has(k) && zvolene.size > 1) zvolene.delete(k); else zvolene.add(k);
      e.currentTarget.setAttribute('aria-pressed', String(zvolene.has(k)));
    },
  }, n)));
  const stahni = () => {
    const vybrane = DNY_ICS.map(([k]) => k).filter((k) => zvolene.has(k));
    const url = URL.createObjectURL(new Blob([icsPripominky({ dny: vybrane, cas: cas.value || '17:00' })], { type: 'text/calendar;charset=utf-8' }));
    const a = h('a', { href: url, download: 'globus-pripominka.ics' });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };
  return h('section', { class: 'rodice-sekce' },
    h('h3', {}, '📅 Připomenutí do kalendáře'),
    h('p', { class: 'poznamka' }, 'Vyber dny a čas – stáhne se soubor .ics. Otevři ho a kalendář v telefonu nebo počítači bude každý týden připomínat chvilku na Glóbusu.'),
    dny, h('div', { class: 'rodice-radek' }, h('span', {}, 'v'), cas),
    h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-sekundarni rodice-ics', onclick: stahni }, '📅 Stáhnout připomenutí (.ics)')));
}

function stahniCsv(kvizy = false) {
  const url = URL.createObjectURL(new Blob([kvizy ? csvKvizu() : csvAktivity()], { type: 'text/csv;charset=utf-8' }));
  const a = h('a', { href: url, download: `globus-${kvizy ? 'kvizy' : 'prehled'}-${dnesKlic(new Date())}.csv` });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function sekceTyden(info = {}) {
  const a = aktivita();
  const dny = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return d; });
  const hodnoty = dny.map((d) => a[dnesKlic(d)] || {});
  const max = Math.max(1, ...hodnoty.map((x) => x.minuty || 0));
  const soucet = (k) => hodnoty.reduce((s, x) => s + (x[k] || 0), 0);
  const otazky = soucet('otazky');
  const spravne = soucet('spravne');
  // Srovnání s předchozím týdnem (J002): dny 8–14 zpátky.
  const minuly = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (13 - i)); return a[dnesKlic(d)] || {}; });
  const minuleMinuty = minuly.reduce((x, y) => x + (y.minuty || 0), 0);
  const rozdil = soucet('minuty') - minuleMinuty;
  const srovnani = minuleMinuty || soucet('minuty') ? ` (minulý týden ${minuleMinuty} min, ${rozdil === 0 ? 'stejně' : rozdil > 0 ? `o ${rozdil} víc` : `o ${-rozdil} míň`})` : '';
  return h('section', { class: 'rodice-sekce' },
    h('h3', {}, '📅 Tento týden'),
    h('div', { class: 'tyden-graf', role: 'img', 'aria-label': `Minuty na glóbu za posledních 7 dní: ${hodnoty.map((x) => x.minuty || 0).join(', ')}` },
      ...dny.map((d, i) => h('div', { class: 'tyden-sloupec' },
        h('span', { class: 'tyden-pruh', style: `height:${Math.round(((hodnoty[i].minuty || 0) / max) * 100)}%` }),
        h('small', {}, d.toLocaleDateString('cs-CZ', { weekday: 'short' }))))),
    h('ul', { class: 'tyden-cisla' },
      h('li', {}, `⏱️ Na glóbu: ${sTvarem(soucet('minuty'), 'minuta', 'minuty', 'minut')}${srovnani}`),
      h('li', {}, `🎯 Otázek v kvízech: ${otazky}${otazky ? `, správně ${Math.round((spravne / otazky) * 100)} %` : ''}`),
      h('li', {}, `🛂 Nově objevených států: ${soucet('staty')}`, noveStaty(hodnoty, info)),
      h('li', {}, `🦁 Nová zvířata: ${soucet('zvirata')}`, noveZaTyden(hodnoty, 'noveZvirata')),
      h('li', {}, `🌿 Nové rostliny: ${soucet('rostliny')}`, noveZaTyden(hodnoty, 'noveRostliny')),
      h('li', {}, `📜 Přečtené historie států: ${soucet('historie')}`, noveZaTyden(hodnoty, 'noveHistorie')),
      h('li', {}, `🏫 Dokončených lekcí: ${soucet('lekce')}`)),
    h('p', { class: 'poznamka' }, 'Co se plete nejvíc, je výš v „Přehledu“ – a kvíz „Procvič chyby“ to procvičí.'),
    h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-sekundarni rodice-csv', onclick: () => stahniCsv() }, '⬇️ Stáhnout přehled 30 dní (tabulka CSV)'),
      h('button', { type: 'button', class: 'tlacitko-sekundarni rodice-csv-kvizy', onclick: () => stahniCsv(true) }, '⬇️ Kvízy po tématech (CSV)'),
      h('button', { type: 'button', class: 'tlacitko-sekundarni rodice-diplom', onclick: () => import('./tisk-kraje.js?v=3a8ecf44').then((t) => t.tiskniHtml(htmlDiplomuMesice(aktivita(), jmenoNaList()))) }, '🏅 Diplom za 30 dní (tisk)')));
}

// ------------------------------------------------------------------ přestávka (okno)
const NAPADY = ['Postav se a protáhni se – natáhni ruce ke stropu jako žirafa 🦒.', 'Napij se vody 💧 a podívej se z okna na něco hodně daleko.',
  'Zkus 10 dřepů jako žába 🐸.', 'Zavři oči a napočítej do dvaceti 🙈.', 'Zatancuj si na oblíbenou písničku 💃.',
  // Zeměpisné nápady na pohyb (J005).
  'Skoč pětkrát jako klokan z Austrálie 🦘.', 'Projdi se po pokoji jako tučňák – ruce u těla, malé krůčky 🐧.',
  'Ukaž rukou, kde je sever. Pak se otoč na jih, na východ a na západ 🧭.', 'Najdi v pokoji něco modrého jako moře a něco zeleného jako les 🌊🌳.',
  'Dělej, že lezeš na Sněžku – zvedej kolena vysoko a počítej do patnácti ⛰️.', 'Rozpaž ruce jako letadlo a „přeleť“ dvakrát pokoj ✈️.',
  'Podívej se z okna: jaké je venku počasí? Svítí sluníčko, nebo prší? ⛅', 'Zamávej jako lev hřívou a pak se protáhni jako kočka 🦁.',
  'Mrkni desetkrát rychle za sebou a pak se podívej na něco daleko – oči si odpočinou 👀.', 'Udělej z rukou dalekohled a najdi v pokoji tři kulaté věci 🔭.',
  'Stoupni si na jednu nohu jako plameňák a vydrž do deseti 🦩.'];
const tvarMinut = (n) => (n === 1 ? 'minutu' : n >= 2 && n <= 4 ? 'minuty' : 'minut');
export function ukazPrestavku() {
  let d = document.getElementById('prestavka');
  if (!d) {
    d = h('dialog', { id: 'prestavka', class: 'dialog prestavka', 'aria-labelledby': 'prestavka-nadpis' });
    document.body.append(d);
  }
  const napad = NAPADY[Math.floor(Math.random() * NAPADY.length)];
  const limit = limitPrestavky();
  let zbyva = 60;
  const tl = h('button', { type: 'button', class: 'tlacitko-start', disabled: true, onclick: () => d.close() }, `Za chvíli… (${zbyva} s)`);
  const pruh = h('progress', { class: 'prestavka-pruh', max: 60, value: 0, 'aria-label': 'Jak dlouho ještě přestávka potrvá' });
  d.replaceChildren(h('p', { class: 'prestavka-ikona', 'aria-hidden': 'true' }, '🧘'), h('h2', { id: 'prestavka-nadpis' }, 'Čas na přestávku!'),
    limit ? h('p', { class: 'prestavka-cas' }, `Jsi u glóbu už ${limit} ${tvarMinut(limit)}. Oči i tělo si zaslouží chvilku odpočinku.`) : '',
    h('p', { class: 'prestavka-napad' }, napad), pruh, tl);
  if (!d.open) d.showModal();
  mluv(`Čas na přestávku! ${napad}`);
  const casovac = setInterval(() => {
    zbyva -= 1;
    pruh.value = 60 - zbyva;
    tl.textContent = zbyva > 0 ? `Za chvíli… (${zbyva} s)` : 'Hotovo, jdu zpátky 🌍';
    if (zbyva <= 0) {
      clearInterval(casovac);
      tl.disabled = false;
    }
  }, 1000);
  d.addEventListener('close', () => clearInterval(casovac), { once: true });
}

// ------------------------------------------------------------------ zámek PINem
// Špatné pokusy: po každém třetím chvíle čekání (30 s, pak 60 s… nejvýš 5 minut), ať se PIN nedá
// „uklikat“. Pamatuje se v zařízení, takže nepomůže ani zavřít a otevřít aplikaci.
const KLIC_POKUSY = 'globus-zamek-pokusy';
const ctiPokusy = () => { try { return JSON.parse(localStorage.getItem(KLIC_POKUSY) || '{}') || {}; } catch { return {}; } };
const zapisPokusy = (p) => { try { if (p) localStorage.setItem(KLIC_POKUSY, JSON.stringify(p)); else localStorage.removeItem(KLIC_POKUSY); } catch { /* soukromé okno */ } };

/** Zeptá se na PIN; vrací Promise<boolean>. */
export function zeptejSeNaPin() {
  return new Promise((ok) => {
    const d = h('dialog', { class: 'dialog pin-dialog', 'aria-labelledby': 'pin-nadpis' });
    const pole = h('input', { type: 'password', inputmode: 'numeric', maxlength: 4, class: 'dva-kod-pole', 'aria-label': 'PIN', autocomplete: 'off' });
    const zprava = h('p', { class: 'poznamka', 'aria-live': 'polite' }, 'Tohle je jen pro rodiče.');
    const tlacitko = h('button', { type: 'button', class: 'tlacitko-start', onclick: () => over() }, 'Odemknout');
    let odpocet = null;
    const cekani = () => Math.ceil(((ctiPokusy().do || 0) - Date.now()) / 1000);
    // Během čekání je pole i tlačítko vypnuté a běží odpočet.
    const hlidej = () => {
      clearInterval(odpocet);
      const tik = () => {
        const s = cekani();
        pole.disabled = tlacitko.disabled = s > 0;
        if (s > 0) zprava.textContent = `⏳ Moc špatných pokusů. Další pokus za ${s} s.`;
        else {
          clearInterval(odpocet);
          if (/⏳/.test(zprava.textContent)) { zprava.textContent = 'Můžeš to zkusit znovu.'; pole.focus(); }
        }
      };
      tik();
      if (cekani() > 0) odpocet = setInterval(tik, 1000);
    };
    const over = async () => {
      if (cekani() > 0) return hlidej();
      if (await overPin(pole.value)) {
        zapisPokusy(null);
        d.close();
        ok(true);
        return undefined;
      }
      const spatne = (ctiPokusy().spatne || 0) + 1;
      const pauza = spatne % 3 === 0 ? Math.min(300, 30 * 2 ** (spatne / 3 - 1)) : 0;
      zapisPokusy({ spatne, do: pauza ? Date.now() + pauza * 1000 : 0 });
      zprava.textContent = `❌ Špatný PIN.${pauza ? '' : ` ${3 - (spatne % 3) === 1 ? 'Zbývá 1 pokus' : `Zbývají ${3 - (spatne % 3)} pokusy`}, pak se chvíli čeká.`}`;
      pole.value = '';
      if (pauza) hlidej();
      return undefined;
    };
    pole.addEventListener('keydown', (e) => { if (e.key === 'Enter') over(); });
    d.append(h('h2', { id: 'pin-nadpis' }, '🔒 Zadej PIN rodiče'), pole, zprava,
      h('div', { class: 'kviz-tlacitka' }, tlacitko,
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => { d.close(); ok(false); } }, 'Zpět')));
    d.addEventListener('close', () => { clearInterval(odpocet); setTimeout(() => d.remove(), 0); });
    hlidej();
    document.body.append(d);
    d.showModal();
    pole.focus();
  });
}

// ------------------------------------------------------------------ soukromí
const KATEGORIE = [
  ['🛂 Cestovatelský pas a odznaky', ['globus-pas', 'globus-pas-zaloha']], ['📔 Deník (místa, poznámky)', ['globus-denik']],
  ['🎯 Kvízy, rekordy a chyby', ['globus-kviz', 'globus-kviz-rekordy', 'globus-kviz-chyby', 'globus-rychle-vysledky', 'globus-kviz-nedavne', 'globus-znalosti', 'globus-turnaj', 'globus-kviz-pauza']], ['📻 Oblíbená rádia', ['globus-radia-oblibena']], ['☀️ Otázka dne a série', ['globus-den']],
  ['🎲 Hry a Souboj o mapu', ['globus-hry', 'globus-souboj', 'globus-souboj-hra', 'globus-souboj-pokrok', 'globus-souboj-chyby', 'globus-raketa', 'globus-radiohra', 'globus-kdojsem', 'globus-nepatri', 'globus-osmismerka', 'globus-balonky']],
  ['🏫 Škola', ['globus-lekce']], ['✏️ Kresby na glóbu', ['globus-kresby']], ['🔭 Deník pozorování oblohy', ['globus-pozorovani']],
  ['📅 Týdenní přehled', ['globus-aktivita']], ['👧👦 Profily dětí', ['globus-profily']],
  ['🗂️ Kartičky na opakování (města, vlajky, hory, měny, zvířata, státy, SPZ, místa)', ['globus-karticky', 'globus-karticky-vlajky', 'globus-karticky-hory', 'globus-karticky-meny', 'globus-karticky-zvirata', 'globus-karticky-vznik', 'globus-karticky-spz', 'globus-karticky-mista']], ['🎯 Cíle, odměna a vlastní otázky', ['globus-cile', 'globus-odmena', 'globus-vlastni-otazky']],
  ['⚙️ Nastavení rodičů (hodiny, start, přístupnost)', ['globus-hodiny', 'globus-start', 'globus-pristupnost']], ['🌍 Poslední pohled a rozehrané pexeso', ['globus-pohled', 'globus-pexeso']], ['🧳 Cestovatel na glóbu a poklad', ['globus-avatar', 'globus-poklad']], ['⭐ Oblíbené státy, plán a vzkaz', ['globus-oblibene', 'globus-plan', 'globus-vzkaz', 'globus-lekce-chyby']], ['🐾 Sbírka zvířat a narozeniny', ['globus-zvirata-videl', 'globus-narozeniny']],
];
export function otevriSoukromi() {
  let d = document.getElementById('soukromi');
  if (!d) {
    d = h('dialog', { id: 'soukromi', class: 'dialog dialog-nastroj', 'aria-labelledby': 'soukromi-nadpis' });
    document.body.append(d);
  }
  const velikost = (klice) => klice.reduce((s, k) => { try { return s + (localStorage.getItem(k)?.length || 0); } catch { return s; } }, 0);
  const vse = () => { try { return Object.keys(localStorage).filter((k) => k.startsWith('globus-')); } catch { return []; } };
  const kategorie = velikost(['globus-hledano'])
    ? [...KATEGORIE, ['🔎 Historie vyhledávání', ['globus-hledano']]]
    : KATEGORIE;
  const smazat = (klice, text) => h('button', {
    type: 'button', class: 'odkaz-tlacitko', onclick: (e) => {
      const b = e.currentTarget;
      if (!b.dataset.potvrd) { b.dataset.potvrd = '1'; b.textContent = `Opravdu smazat ${text}? Nejde to vrátit.`; return; }
      for (const k of klice) try { localStorage.removeItem(k); } catch { /* nic */ }
      b.replaceWith(h('span', { class: 'poznamka' }, '✓ Smazáno'));
    },
  }, 'Smazat');
  d.replaceChildren(
    h('div', { class: 'dialog-hlava' },
      h('h2', { id: 'soukromi-nadpis' }, '🔒 Soukromí'),
      h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))),
    h('div', { class: 'nastroj-obsah' },
      h('p', {}, 'Glóbus nemá účty: všechno, co si pamatuje, je jen v tomhle prohlížeči na tomhle zařízení a nikam se to neposílá. Pomocná služba Glóbusu jen zjišťuje, co hraje rádio, a ukazuje letadla a webkamery – nic z toho, co si Glóbus pamatuje, se jí neposílá.'),
      h('table', { class: 'soukromi-tabulka' }, h('tbody', {}, ...kategorie.map(([nazev, klice]) => {
        const v = velikost(klice);
        return h('tr', {}, h('td', {}, nazev), h('td', {}, v ? `${Math.max(1, Math.round(v / 1024))} kB` : '–'), h('td', {}, v ? smazat(klice, nazev.replace(/^\S+ /, '').toLowerCase()) : null));
      }))),
      // Fotky a kresby z deníku a uložené články z Wikipedie nejsou v localStorage, ale v úložišti prohlížeče (IndexedDB).
      h('table', { class: 'soukromi-tabulka soukromi-db' }, h('tbody', {}, h('tr', {},
        h('td', {}, '📷 Fotky a kresby v deníku, fotky u vlastních otázek, hlasové vzkazy, uložené články z Wikipedie'), h('td', {}, 'v zařízení'),
        h('td', {}, h('button', {
          type: 'button', class: 'odkaz-tlacitko', onclick: async (e) => {
            const b = e.currentTarget;
            if (!b.dataset.potvrd) { b.dataset.potvrd = '1'; b.textContent = 'Opravdu smazat fotky, hlasové vzkazy a uložené články? Nejde to vrátit.'; return; }
            b.disabled = true;
            await Promise.all([smazVsechnyFotky(), window.globus?.smazUlozeneClanky?.(), import('./rodice3.js?v=3a8ecf44').then((r3) => r3.smazHlasoveVzkazy()).catch(() => {}), import('./rodice2.js?v=3a8ecf44').then((r2) => r2.smazFotkyOtazek()).catch(() => {})]);
            b.replaceWith(h('span', { class: 'poznamka soukromi-db-smazano' }, '✓ Smazáno'));
          },
        }, 'Smazat'))))),
      h('p', {}, h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: async (e) => {
        const b = e.currentTarget;
        if (!b.dataset.potvrd) { b.dataset.potvrd = '1'; b.textContent = '⚠️ Opravdu smazat úplně všechno (i nastavení, fotky v deníku a uložené články)?'; return; }
        b.disabled = true;
        for (const k of vse()) try { localStorage.removeItem(k); } catch { /* nic */ }
        await Promise.all([smazVsechnyFotky(), window.globus?.smazUlozeneClanky?.(), import('./rodice3.js?v=3a8ecf44').then((r3) => r3.smazHlasoveVzkazy()).catch(() => {}), import('./rodice2.js?v=3a8ecf44').then((r2) => r2.smazFotkyOtazek()).catch(() => {})]);
        location.reload();
      } }, '🗑️ Smazat všechno')),
      h('h3', {}, 'Kam se glóbus připojuje'),
      h('ul', { class: 'soukromi-sluzby' },
        h('li', {}, 'Mapy a satelitní snímky: Esri, NASA GIBS, OpenFreeMap, AWS (výšky terénu).'),
        h('li', {}, 'Články a fotky: Wikipedie, Wikimedia Commons, iNaturalist.'),
        h('li', {}, 'Počasí a vítr: Open-Meteo · radar: RainViewer · zemětřesení: USGS · ISS: wheretheiss.at · starty raket: The Space Devs.'),
        h('li', {}, 'Rádia: servery jednotlivých rádií (Radio Browser) · hra na dvou zařízeních: veřejný MQTT server (jen odpovědi, žádná jména).'),
        h('li', {}, 'Noční obloha: snímky a polohy hvězd z CDS (Štrasburk) · polární záře: NOAA · hledání míst, která glóbus nezná: OpenStreetMap (Nominatim).'),
        h('li', {}, 'Kvůli připojení vidí tyto služby adresu (IP) zařízení – jako každá webová stránka. Poloha z „Kde jsem?“ se nikam neposílá.')),
      h('p', { class: 'poznamka' }, 'Žádné reklamy, měření návštěvnosti ani cookies třetích stran.')));
  if (!d.open) d.showModal();
}

// ------------------------------------------------------------------ technické údaje k nahlášení chyby
const chybyStranky = [];
addEventListener('error', (e) => { chybyStranky.push(String(e.message || e.error || '').slice(0, 200)); if (chybyStranky.length > 8) chybyStranky.shift(); });
addEventListener('unhandledrejection', (e) => { chybyStranky.push(`Promise: ${String(e.reason?.message || e.reason || '').slice(0, 200)}`); if (chybyStranky.length > 8) chybyStranky.shift(); });
export async function technickeUdaje() {
  const verze = [...document.querySelectorAll('script[type=module]')].map((s) => s.src).find((s) => /app\.js/.test(s))?.split('v=')[1] || '?';
  let uloziste = '';
  try { const o = await navigator.storage?.estimate?.(); if (o) uloziste = `${Math.round((o.usage || 0) / 1e6)} MB z ${Math.round((o.quota || 0) / 1e6)} MB`; } catch { /* nic */ }
  // Plynulost: kolik snímků za sekundu prohlížeč stihne vykreslit – a nejdelší snímek (zasekávání, A015).
  let nejdelsi = 0;
  const fps = await new Promise((ok) => {
    let n = 0;
    const start = performance.now();
    let posledni = start;
    const krok = (t) => {
      n += 1;
      nejdelsi = Math.max(nejdelsi, t - posledni);
      posledni = t;
      if (t - start < 1000) requestAnimationFrame(krok); else ok(Math.round((n * 1000) / (t - start)));
    };
    requestAnimationFrame(krok);
    setTimeout(() => ok(n), 1500);
  });
  return [
    `Glóbus – verze ${verze}`, `Datum: ${new Date().toISOString()}`, `Prohlížeč: ${navigator.userAgent}`, `Plynulost: ${fps} snímků za sekundu (nejdelší snímek ${Math.round(nejdelsi)} ms)`,
    `Obrazovka: ${innerWidth}×${innerHeight} (×${devicePixelRatio || 1}), dotyk: ${navigator.maxTouchPoints || 0}`,
    `Online: ${navigator.onLine ? 'ano' : 'ne'}, offline kopie: ${navigator.serviceWorker?.controller ? 'ano' : 'ne'}, úložiště: ${uloziste || '?'}`,
    `WebGL: ${(() => { try { return document.createElement('canvas').getContext('webgl2') ? '2' : 'ne'; } catch { return '?'; } })()}`,
    `Poslední chyby: ${chybyStranky.length ? chybyStranky.join(' | ') : 'žádné'}`,
  ].join('\n');
}
export async function otevriNahlaseniChyby() {
  const text = await technickeUdaje();
  let d = document.getElementById('nahlasit-chybu');
  if (!d) {
    d = h('dialog', { id: 'nahlasit-chybu', class: 'dialog dialog-nastroj', 'aria-labelledby': 'chyba-nadpis' });
    document.body.append(d);
  }
  const pole = h('textarea', { class: 'chyba-udaje', readonly: true, rows: 8 }, text);
  const stav = h('p', { class: 'poznamka', 'aria-live': 'polite' });
  d.replaceChildren(
    h('div', { class: 'dialog-hlava' }, h('div', {}, h('h2', { id: 'chyba-nadpis' }, '🐞 Nahlásit chybu'), h('p', {}, 'Technické údaje bez osobních věcí – žádná jména, pas ani deník.')),
      h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))),
    h('div', { class: 'nastroj-obsah' }, h('p', {}, 'Zkopírujte údaje a pošlete je spolu s popisem, co se stalo, tomu, kdo glóbus spravuje.'), pole,
      h('div', { class: 'kviz-tlacitka' }, h('button', {
        type: 'button', class: 'tlacitko-start', onclick: async () => {
          try { await navigator.clipboard.writeText(text); stav.textContent = '✓ Zkopírováno.'; } catch { pole.select(); stav.textContent = 'Označeno – zkopírujte (Cmd/Ctrl + C).'; }
        },
      }, '📋 Zkopírovat')), stav));
  if (!d.open) d.showModal();
}

// ------------------------------------------------------------------ výsledek úkolu pro učitele
export function odkazVysledku({ nazev, body, z, chyby, jmeno }) {
  const data = { n: String(nazev).slice(0, 60), b: body, z, c: chyby.slice(0, 20).map((x) => String(x).slice(0, 40)), j: String(jmeno || '').slice(0, 24), d: dnesKlic() };
  const token = btoa(unescape(encodeURIComponent(JSON.stringify(data)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${location.origin}${location.pathname}?vysledek=${token}`;
}
export function prectiVysledek(token) {
  try { return JSON.parse(decodeURIComponent(escape(atob(token.replace(/-/g, '+').replace(/_/g, '/'))))); } catch { return null; }
}
export function kartaVysledku(v) {
  return [h('p', { class: 'nadtitul' }, 'Výsledek úkolu'), h('h2', {}, `📋 ${esc(v.n)}`),
    h('dl', { class: 'fakta' },
      h('div', {}, h('dt', {}, 'Kdo'), h('dd', {}, v.j || 'bez jména')), h('div', {}, h('dt', {}, 'Kdy'), h('dd', {}, v.d || '?')),
      h('div', {}, h('dt', {}, 'Správně'), h('dd', {}, `${v.b} z ${v.z}`))),
    v.c?.length ? h('p', {}, '❌ Nepovedlo se: ', v.c.join(', ')) : h('p', {}, '🎉 Všechno správně!')];
}

// ------------------------------------------------------------------ pexeso a kvarteto k tisku
export function tiskniKarty(nadpis, karty) {
  const html = `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>${esc(nadpis)}</title><style>
body{font-family:system-ui,sans-serif;margin:12mm}h1{font-size:18px;margin:0 0 8px}.mrizka{display:grid;grid-template-columns:repeat(4,1fr);gap:4mm}
.karta{border:1.5px solid #333;border-radius:4mm;height:52mm;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:3mm;page-break-inside:avoid;font-size:14px}
.karta img{max-width:90%;max-height:28mm}.karta small{color:#555;font-size:11px}.karta table{font-size:11px;border-collapse:collapse;width:100%}.karta td{padding:1px 2px;text-align:left}
.karta strong{font-size:15px}p.pozn{font-size:11px;color:#555}</style></head><body><h1>${esc(nadpis)}</h1><p class="pozn">Vystřihni kartičky podél okrajů. Glóbus – atlas světa česky.</p>
<div class="mrizka">${karty.join('')}</div></body></html>`;
  const ram = document.createElement('iframe');
  ram.className = 'tisk-ramec';
  ram.setAttribute('aria-hidden', 'true');
  ram.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0';
  document.body.append(ram);
  ram.contentDocument.open();
  ram.contentDocument.write(html);
  ram.contentDocument.close();
  setTimeout(() => {
    try { ram.contentWindow.print(); } catch { /* tisk nejde */ }
    setTimeout(() => ram.remove(), 60_000);
  }, 600);
  return ram;
}
export const kartaHtml = ({ obrazek, text, maly }) => `<div class="karta">${obrazek ? `<img src="${esc(obrazek)}" alt="">` : ''}${text ? `<strong>${esc(text)}</strong>` : ''}${maly ? `<small>${esc(maly)}</small>` : ''}</div>`;
export const kartaKvartetaHtml = (nazev, obrazek, radky) => `<div class="karta">${obrazek ? `<img src="${esc(obrazek)}" alt="" style="max-height:14mm">` : ''}<strong>${esc(nazev)}</strong><table>${radky.map(([a, b]) => `<tr><td>${esc(a)}</td><td><b>${esc(b)}</b></td></tr>`).join('')}</table></div>`;
export { KLICE_DITETE };
