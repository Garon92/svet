// Třetí stovka – kvízy a hry 3: rychlé kvízy z dat o státech (měny, hory, kolik je tam hodin, jízda vlevo,
// pravda/lež, světadíly, sousedé, víc lidí než Česko) a o Česku (kraj podle tvaru, ve kterém kraji to je, hory, řeky měst),
// zeměpisné Město–jméno–zvíře, bingo vlajek, cesta po sousedech,
// denní výzva a rodinná tabulka. Všechno běží v jednom okně (#kvizy3).
import { h, sTvarem } from './dom.js?v=1fe0d2b2';
import { POZDRAVY } from './pozdravy.js?v=1fe0d2b2';
import { jmenoBezPopisu, VZDALENE, ZIVOT_KRAJIN } from './krajiny.js?v=1fe0d2b2';
import { BYDLENI_SVETA, NAROZENINY_SVETA, OBLECENI_SVETA, TANCE_SVETA } from './hrysveta.js?v=1fe0d2b2';
import { ctiNahlas, ctiPrvek, ctiSam, mluv, sHlasem, tlacitkoCti, ztlum } from './hlas.js?v=1fe0d2b2';
import { otazkyHoryCeska, otazkyKdeVKraji, otazkyKrajTvar, otazkyRekyMest } from './cesko-kraje.js?v=1fe0d2b2';
import { DRUHY_SVETADIL, NEZAVISLOST, PISMA, REKY_STATY, SPORT_STATU, STARA_JMENA, SYMBOLY_STATU, VYZNAM_JMEN } from './jmena-statu.js?v=1fe0d2b2';
import { oslava, zvuk } from './efekty.js?v=1fe0d2b2';
import { najdiMoznost, tlacitkoDiktuj } from './rozpoznani.js?v=1fe0d2b2';
import { vek } from './vek.js?v=1fe0d2b2';
import {
  otazkyHistorieStatu, otazkyVznikStatu, otazkyProstrediZvirat, otazkyPotravaZvirat, otazkyVelikostZvirat, otazkyRychlostZvirat, otazkyOhrozeniZvirat, otazkyKdyKvete, otazkyKdeJe, otazkyPodlePopisu,
  otazkyVyroba, otazkyRozhledny, otazkyPanovnici, otazkySpzOkresu, otazkyStatBodu, otazkyKrajBodu, otazkySeverneji, otazkyRekyHlavnichMest, otazkyZemeMest,
  otazkyZvireStatu, otazkyPravdaLezZvirata, otazkyNepatriZvirata, otazkyCyklostezky,
} from './kvizy-vrstvy.js?v=1fe0d2b2';

const zamichej = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const bez = (t) => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const KONT = { evropa: 'Evropa', asie: 'Asie', afrika: 'Afrika', severni_amerika: 'Severní Amerika', jizni_amerika: 'Jižní Amerika', oceanie: 'Austrálie a Oceánie' };
const KONT_IKONA = { evropa: '🏰', asie: '🐼', afrika: '🦁', severni_amerika: '🦅', jizni_amerika: '🦜', oceanie: '🦘' };
const cislo = new Intl.NumberFormat('cs-CZ');
const vlajka = (s) => (s?.iso2 ? h('img', { class: 'vlajka kvizy3-vlajka', src: `data/vlajky/${s.iso2}.png`, alt: '' }) : null);

// ------------------------------------------------------------------ okno
let okno = null;
let generace = 0;
function obrazovka(nadpis, ...obsah) {
  if (!okno) {
    okno = h('dialog', { id: 'kvizy3', class: 'dialog dialog-nastroj', 'aria-labelledby': 'kvizy3-nadpis' });
    document.body.append(okno);
    okno.addEventListener('close', () => {
      if (!okno.open) generace += 1;
    });
  }
  if (okno.open) ztlum();
  okno.classList.remove('tabule');
  okno.replaceChildren(
    h('div', { class: 'dialog-hlava' }, h('div', {}, h('h2', { id: 'kvizy3-nadpis' }, nadpis)),
      h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))),
    h('div', { class: 'nastroj-obsah' }, ...obsah));
  if (!okno.open) okno.showModal();
  return okno;
}

/**
 * Obecný kvíz s možnostmi. otazky: [{ q, a, moznosti, stat?, obrazek? (prvek – třeba obrys), vysvetleni?, presne?, jazyk? (možnosti v cizím jazyce, třeba 'en-GB') }]
 * api: { onOdpoved?(ok), onKonec?(body, z) }
 */
// 🎤 Odpověď hlasem (C017) – porovnání s možnostmi je ve sdíleném modulu (používá ho i Souboj).
export { najdiMoznost };

// Výsledek kvízu jako obrázek (D069) – jen název kvízu, hvězdy, body a datum, žádné jméno ani jiné osobní údaje.
export function obrazekVysledku(nazev, hvezdy, body, z) {
  const c = document.createElement('canvas');
  c.width = 900;
  c.height = 500;
  const g = c.getContext('2d');
  const pozadi = g.createLinearGradient(0, 0, 0, 500);
  pozadi.addColorStop(0, '#13213a');
  pozadi.addColorStop(1, '#0b1322');
  g.fillStyle = pozadi;
  g.fillRect(0, 0, 900, 500);
  g.strokeStyle = '#ffcf5a';
  g.lineWidth = 8;
  g.strokeRect(16, 16, 868, 468);
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  const pismo = 'system-ui, -apple-system, "Segoe UI", sans-serif';
  let velikost = 46;
  do { g.font = `bold ${velikost}px ${pismo}`; velikost -= 2; } while (g.measureText(nazev).width > 820 && velikost > 22);
  g.fillStyle = '#ffffff';
  g.fillText(nazev, 450, 130);
  g.font = `96px ${pismo}`;
  g.fillStyle = '#ffcf5a';
  g.fillText(`${'★'.repeat(hvezdy)}${'☆'.repeat(3 - hvezdy)}`, 450, 265);
  g.font = `bold 42px ${pismo}`;
  g.fillStyle = '#ffffff';
  g.fillText(`${body} z ${z} správně`, 450, 345);
  g.font = `28px ${pismo}`;
  g.fillStyle = '#c9d6ea';
  g.fillText(`🌍 Glóbus – atlas světa česky · ${new Date().toLocaleDateString('cs-CZ')}`, 450, 430);
  return c;
}
// Poslat obrázek (sdílení v iPadu), jinak stáhnout. Vše synchronně v klepnutí – Safari jinak sdílení nepovolí.
function posliVysledek(nazev, hvezdy, body, z) {
  const url = obrazekVysledku(nazev, hvezdy, body, z).toDataURL('image/png');
  const bin = atob(url.split(',')[1]);
  const bajty = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bajty[i] = bin.charCodeAt(i);
  const soubor = new File([bajty], 'muj-vysledek-v-kvizu.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [soubor] })) {
    navigator.share({ files: [soubor], title: 'Můj výsledek v kvízu' }).catch(() => {});
    return 'sdileni';
  }
  const odkaz = h('a', { href: url, download: 'muj-vysledek-v-kvizu.png' });
  document.body.append(odkaz);
  odkaz.click();
  odkaz.remove();
  return 'stazeni';
}

// Nahlášené otázky (D087): dítě klepne „⚑ Tahle otázka je špatně“, rodiče je uvidí ve svém panelu (jen v zařízení).
const KLIC_NAHLASENE = 'globus-nahlasene';
export function nahlasOtazku(kviz, o) {
  try {
    const d = JSON.parse(localStorage.getItem(KLIC_NAHLASENE) || '[]');
    d.push({ kviz, q: o.q, a: String(o.a), d: new Date().toISOString().slice(0, 10) });
    localStorage.setItem(KLIC_NAHLASENE, JSON.stringify(d.slice(-50)));
  } catch { /* plné úložiště */ }
}

// Papoušek Kuba povzbudí po chybě (D093) – a po třech správných v řadě pochválí.
const POVZBUZENI = ['Nevadí, chyby nás učí!', 'To nic, příště to dáš!', 'Skoro! Zkus tu další.', 'I velcí cestovatelé bloudí.', 'Hlavu vzhůru, jedeme dál!'];
const POCHVALY_RADA = ['Tři správně za sebou – jsi jako kompas!', 'Ty to umíš! Série pokračuje.', 'Paráda, letíš jako já!'];
const nahodnaVeta = (pole) => pole[Math.floor(Math.random() * pole.length)];
// Obtížnost podle věku (D067) jako v hlavním kvízu: 5–7 let tři možnosti, předškoláci dvě. Správná zůstane vždy
// a pořadí možností se nemění (jen se vynechají poslední špatné).
export function moznostiProVek(o) {
  const max = document.body.classList.contains('predskolak') ? 2 : vek() === '5-7' ? 3 : 0;
  if (!max || o.moznosti.length <= max) return o.moznosti;
  const spatne = o.moznosti.filter((m) => m !== o.a).slice(0, max - 1);
  return o.moznosti.filter((m) => m === o.a || spatne.includes(m));
}

// Bez dívání (D083): hlas přečte otázku i možnosti (A, B, C…), mikrofon pak sám poslouchá – odpovědět jde slovem
// („Paříž“) i písmenem („bé“). Hlas řekne, jestli to bylo správně, a čte další otázku. Hodí se do auta nebo na
// procházku; klepnout jde pořád. Bez hlasu nebo rozpoznávání řeči v prohlížeči se režim nezapne.
const KLIC_POSLECH = 'globus-kviz-poslech';
const PISMENA_MOZNOSTI = ['A', 'B', 'C', 'D', 'E', 'F'];
const VYSLOVENA_PISMENA = { a: 0, aa: 0, b: 1, be: 1, bee: 1, c: 2, ce: 2, cee: 2, d: 3, de: 3, dee: 3, e: 4, ee: 4, f: 5, ef: 5 };
const poslechZapnuty = () => { try { return localStorage.getItem(KLIC_POSLECH) === '1'; } catch { return false; } };
// Písmeno odpovědi z přepisu: celý přepis nebo jeho poslední slovo („odpověď bé“).
export function pismenoZPrepisu(prepisy) {
  for (const p of prepisy) {
    const slova = String(p).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z ]+/g, ' ').trim().split(/\s+/);
    const posledni = slova[slova.length - 1];
    if (slova.length <= 3 && posledni in VYSLOVENA_PISMENA) return VYSLOVENA_PISMENA[posledni];
  }
  return -1;
}
const bezSymbolu = (t) => String(t).replace(/[✅❌🦜⚑]/gu, '').replace(/\s+/g, ' ').trim();

export function hrajSadu(nazev, otazky, api = {}) {
  const g = ++generace;
  const rekni = api.mluv || mluv;
  const Rozpoznani = api.Rozpoznani || window.SpeechRecognition || window.webkitSpeechRecognition;
  let poslech = (api.poslech ?? poslechZapnuty()) && !!Rozpoznani;
  let i = 0;
  let body = 0;
  let rada = 0;
  const dalsi = () => {
    if (g !== generace || !okno?.open && i > 0) return;
    if (i >= otazky.length) {
      const hvezdy = body >= otazky.length * 0.9 ? 3 : body >= otazky.length * 0.6 ? 2 : body > 0 ? 1 : 0;
      if (hvezdy === 3) oslava();
      const tip = api.doporuc?.();
      // Známka jako ve škole (J020) – jen když ji rodič nebo učitel zapnul ve Škole (modul se načte až tehdy).
      const znamkaEl = h('p', { class: 'skola-znamka' });
      znamkaEl.hidden = true;
      let znamky = false;
      try { znamky = localStorage.getItem('globus-skola-znamky') === '1'; } catch { /* soukromé okno */ }
      if (znamky) {
        import('./skola.js?v=1fe0d2b2').then((m) => {
          const zn = m.znamka(body, otazky.length);
          znamkaEl.replaceChildren(h('span', { class: 'skola-znamka-cislo', 'aria-hidden': 'true' }, String(zn)), ` ${m.NAZVY_ZNAMEK[zn]}`);
          znamkaEl.setAttribute('aria-label', `Známka ${zn} – ${m.NAZVY_ZNAMEK[zn]}`);
          znamkaEl.hidden = false;
        }).catch(() => {});
      }
      obrazovka(nazev, h('p', { class: 'kvizy3-vysledek' }, `${'★'.repeat(hvezdy)}${'☆'.repeat(3 - hvezdy)}`), h('p', {}, `${body} z ${otazky.length} správně.`), znamkaEl,
        h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-start', onclick: () => api.znovu?.() }, '↺ Hrát znovu'),
          tip ? h('button', { type: 'button', class: 'tlacitko-sekundarni kvizy3-doporuceni', onclick: () => api.zkus?.(tip[0]) }, `👉 Zkus i: ${tip[1]}`) : null),
        h('p', { class: 'kvizy3-poslat' }, h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: () => posliVysledek(nazev, hvezdy, body, otazky.length) }, '📤 Poslat výsledek jako obrázek')));
      api.onKonec?.(body, otazky.length);
      return;
    }
    const o = otazky[i];
    const zprava = h('p', { class: 'kviz-zprava', 'aria-live': 'polite' });
    // o.presne: na velikosti písmen záleží (pravopis) – ani režim VELKÁ PÍSMENA je nemění.
    // Obrázkové možnosti (C014): o.vlajky = { možnost: iso2 } – místo textu vlajka (kvíz pro nečtenáře, bez 🔊 – prozradilo by odpověď).
    const tlacitkoMoznosti = (m, obsah) => (o.vlajky ? obsah : sHlasem(obsah, o.jazyk ? { text: String(m), jazyk: o.jazyk } : String(m)));
    const nabidka = moznostiProVek(o);
    const moznosti = h('div', { class: `kviz-moznosti${o.presne ? ' presne-pismo' : ''}${o.vlajky ? ' kviz-moznosti-vlajky' : ''}` }, ...nabidka.map((m, mi) => tlacitkoMoznosti(m, h('button', {
      type: 'button', class: `kviz-moznost${o.vlajky ? ' kviz-moznost-vlajka' : ''}`, 'data-moznost': String(m), 'aria-label': o.vlajky ? `Vlajka číslo ${mi + 1}` : null,
      lang: o.jazyk ? o.jazyk.split('-')[0] : null, onclick: (e) => {
        const ok = m === o.a;
        if (ok) body += 1;
        zvuk(ok ? 'ok' : 'chyba');
        api.onOdpoved?.(ok);
        for (const b of moznosti.querySelectorAll('.kviz-moznost')) { b.disabled = true; if (b.dataset.moznost === String(o.a)) b.classList.add('ok'); }
        ztlum();
        if (!ok) e.currentTarget.classList.add('spatne');
        rada = ok ? rada + 1 : 0;
        // Nahlásit jde jen u otázek s vysvětlením – jinde kvíz za vteřinu pokračuje a tlačítko by nešlo trefit.
        if (o.vysvetleni) zprava.after(h('p', { class: 'kviz-nahlasit-radek' }, h('button', {
          type: 'button', class: 'odkaz-tlacitko kviz-nahlasit',
          onclick: (ev) => { nahlasOtazku(nazev, o); ev.currentTarget.textContent = '✓ Díky! Rodiče to uvidí.'; ev.currentTarget.disabled = true; },
        }, '⚑ Tahle otázka je špatně')));
        const kuba = !ok ? ` 🦜 ${nahodnaVeta(POVZBUZENI)}` : rada > 0 && rada % 3 === 0 ? ` 🦜 ${nahodnaVeta(POCHVALY_RADA)}` : '';
        zprava.textContent = `${ok ? '✅ Správně!' : `❌ Správně je: ${o.a}.`}${o.vysvetleni ? ` ${o.vysvetleni}` : ''}${kuba}`;
        i += 1;
        if (poslech && rekni(bezSymbolu(zprava.textContent), { onEnd: () => { if (g === generace && okno?.open) dalsi(); } })) return;
        if (o.vysvetleni) {
          // S vysvětlením se nepospíchá (D063): další otázka až po klepnutí, 🔊 vysvětlení přečte
          // (v režimu „Čti mi nahlas“ samo).
          const dal = h('button', { type: 'button', class: 'tlacitko-start kvizy3-dalsi', onclick: () => { ztlum(); dalsi(); } }, i >= otazky.length ? 'Výsledek ▶' : 'Další ▶');
          // Otázka o místě z vrstvy (K075): kvíz se zavře a glóbus ukáže to místo s jeho kartou.
          const naMape = o.bod && api.ukazBod ? h('button', {
            type: 'button', class: 'tlacitko-sekundarni kvizy3-mapa', onclick: () => { ztlum(); okno?.close(); api.ukazBod(o.bod); },
          }, '🌍 Ukázat na mapě') : null;
          const ctiVysvetleni = tlacitkoCti(zprava, 'Přečíst vysvětlení');
          zprava.after(h('div', { class: 'kviz-tlacitka' }, ctiVysvetleni, naMape, dal));
          ctiSam(null, { prvek: zprava, tlacitko: ctiVysvetleni });
          dal.focus({ preventScroll: true });
        } else setTimeout(() => { if (g === generace && okno?.open) dalsi(); }, ok ? 1300 : 2600);
      },
    }, o.vlajky ? h('img', { src: `data/vlajky/${o.vlajky[m]}.png`, alt: '' }) : m))));
    const lzeHlasem = !o.vlajky && Rozpoznani;
    const mikrofon = lzeHlasem ? h('button', { type: 'button', class: 'tlacitko-sekundarni kviz-hlasem', 'aria-label': 'Odpovědět hlasem' }, '🎤 Řeknu to') : null;
    // Poslouchání odpovědi – po klepnutí na 🎤, nebo samo po přečtení otázky v režimu Bez dívání.
    const poslouchej = (pokus = 1) => {
      if (!mikrofon || !okno?.open || g !== generace || moznosti.querySelector('.kviz-moznost:disabled')) return;
      const r = new Rozpoznani();
      r.lang = o.jazyk || 'cs-CZ';
      r.maxAlternatives = 5;
      let slysel = false;
      mikrofon.classList.add('posloucha');
      mikrofon.textContent = '🎤 Poslouchám…';
      r.onresult = (e) => {
        slysel = true;
        const prepisy = Array.from(e.results[e.results.length - 1] || [], (x) => x.transcript);
        const pismeno = poslech ? pismenoZPrepisu(prepisy) : -1;
        const shoda = pismeno >= 0 && pismeno < nabidka.length ? String(nabidka[pismeno]) : najdiMoznost(prepisy, nabidka.map(String));
        const b = shoda != null && [...moznosti.querySelectorAll('.kviz-moznost')].find((x) => x.dataset.moznost === shoda);
        if (b) b.click();
        else {
          zprava.textContent = `🎤 Slyšel jsem „${prepisy[0] || '…'}“ – to mezi možnostmi není. Zkus to znovu, nebo klepni.`;
          if (poslech && pokus < 3) rekni(`Slyšel jsem ${prepisy[0] || 'něco jiného'}. To mezi možnostmi není. Zkus to znovu.`, { onEnd: () => poslouchej(pokus + 1) });
        }
      };
      r.onend = () => {
        mikrofon.classList.remove('posloucha');
        mikrofon.textContent = '🎤 Řeknu to';
        if (poslech && !slysel && pokus < 3 && g === generace && okno?.open && !moznosti.querySelector('.kviz-moznost:disabled')) {
          rekni('Neslyšel jsem tě. Řekni odpověď.', { onEnd: () => poslouchej(pokus + 1) });
        }
      };
      r.onerror = r.onend;
      try { ztlum(); r.start(); } catch { r.onend(); }
    };
    mikrofon?.addEventListener('click', () => poslouchej(3));
    // Přepínač Bez dívání: zapne se hned u téhle otázky a pamatuje si ho (každé dítě své).
    const prepinacPoslechu = Rozpoznani ? h('button', {
      type: 'button', class: 'tlacitko-sekundarni kviz-poslech', 'aria-pressed': String(poslech),
      title: 'Hlas přečte otázku i možnosti a poslouchá odpověď', onclick: () => {
        poslech = !poslech;
        try { localStorage.setItem(KLIC_POSLECH, poslech ? '1' : '0'); } catch { /* soukromé okno */ }
        prepinacPoslechu.setAttribute('aria-pressed', String(poslech));
        if (poslech) ctiOtazku(); else ztlum();
      },
    }, '🎧 Bez dívání') : null;
    const ctiOtazku = () => {
      const text = lzeHlasem ? `${o.q} ${nabidka.map((m, k) => `${PISMENA_MOZNOSTI[k]}: ${m}.`).join(' ')}` : o.q;
      if (!rekni(text, { onEnd: () => { if (poslech) poslouchej(); } })) {
        // Zařízení neumí číst nahlas – poslechový režim by nefungoval.
        poslech = false;
        prepinacPoslechu?.setAttribute('aria-pressed', 'false');
        zprava.textContent = '🎧 Tady neumím číst nahlas – odpovídej klepnutím.';
      }
    };
    // Titulky (C015): čtená slova otázky se zvýrazňují – začínající čtenář může sledovat prstem.
    const otazkaEl = h('p', { class: 'kvizy3-otazka' }, o.q);
    const ctiOtazkuTl = tlacitkoCti(otazkaEl, 'Přečíst otázku');
    otazkaEl.append(' ', ctiOtazkuTl);
    obrazovka(nazev, h('p', { class: 'nadtitul' }, `Otázka ${i + 1} z ${otazky.length} · ★ ${body}`), o.stat ? vlajka(o.stat) : null,
      o.obrazek ? h('div', { class: 'kvizy3-obrazek' }, o.obrazek) : null,
      otazkaEl, moznosti, mikrofon || prepinacPoslechu ? h('div', { class: 'kviz-tlacitka kvizy3-hlasem' }, mikrofon, prepinacPoslechu) : null, zprava);
    if (poslech) ctiOtazku();
    else if (ctiNahlas()) ctiPrvek(otazkaEl, { tlacitko: ctiOtazkuTl });
  };
  dalsi();
}

// ------------------------------------------------------------------ generátory otázek
const staty = (info, min = 1e6) => Object.entries(info).filter(([, s]) => s.stat && (s.obyvatel || 0) >= min).map(([id, s]) => ({ id, ...s }));
const tri = (pole, spravne, n = 3) => zamichej([spravne, ...zamichej([...new Set(pole.filter((x) => x && x !== spravne))]).slice(0, n)]);

export function otazkyMeny(info, n = 10) {
  const vse = staty(info).filter((s) => s.meny?.[0] && /^[a-zěščřžýáíéúůďťň]/.test(s.meny[0]));
  const meny = vse.map((s) => s.meny[0]);
  return zamichej(vse).slice(0, n).map((s) => ({ q: `Jakou měnou se platí v zemi ${s.name}?`, a: s.meny[0], moznosti: tri(meny.filter((m) => !s.meny.includes(m)), s.meny[0]), stat: s }));
}
export function otazkyHory(info, n = 10) {
  const vse = staty(info, 2e6).filter((s) => s.vrchol?.nazev);
  return zamichej(vse).slice(0, n).map((s) => {
    const stejny = vse.filter((x) => x.kont === s.kont && x.id !== s.id).map((x) => x.vrchol.nazev);
    return { q: `Která hora je nejvyšší v zemi ${s.name}?`, a: s.vrchol.nazev, moznosti: tri([...stejny, ...vse.map((x) => x.vrchol.nazev)], s.vrchol.nazev), stat: s,
      vysvetleni: `${s.vrchol.nazev} má ${cislo.format(s.vrchol.vyska)} m.` };
  });
}
// Která hora je vyšší? (K082) – nejvyšší hory dvou států (každá hora jen jednou, rozdíl aspoň 300 m). Bez vlajky – prozradila by odpověď.
export function otazkyVyssiHora(info, n = 10) {
  const podleJmena = new Map();
  for (const s of staty(info, 2e6)) {
    if (!s.vrchol?.nazev || !(s.vrchol.vyska > 0)) continue;
    const x = podleJmena.get(s.vrchol.nazev) || { nazev: s.vrchol.nazev, v: s.vrchol.vyska, staty: [] };
    x.staty.push(s.name);
    podleJmena.set(x.nazev, x);
  }
  const hory = [...podleJmena.values()].map((x) => ({ ...x, stat: x.staty.join(' a ') }));
  const otazky = [];
  for (const a of zamichej(hory)) {
    if (otazky.length >= n) break;
    const b = zamichej(hory).find((x) => x.nazev !== a.nazev && Math.abs(x.v - a.v) >= 300);
    if (!b) continue;
    const [vyssi, nizsi] = a.v > b.v ? [a, b] : [b, a];
    otazky.push({ q: '⛰️ Která hora je vyšší?', a: vyssi.nazev, moznosti: zamichej([a.nazev, b.nazev]),
      vysvetleni: `${vyssi.nazev} (${vyssi.stat}) má ${cislo.format(vyssi.v)} m, ${nizsi.nazev} (${nizsi.stat}) ${cislo.format(nizsi.v)} m.` });
  }
  return otazky;
}
// ------------------------------------------------------------------ Kterou řekou vede hranice? (K067)
// [řeka, stát, stát, vysvětlení, jiné řeky na téže hranici] – řeka tvoří aspoň kus hranice mezi těmi dvěma státy.
// Jiné řeky na téže hranici (Dunaj u Pasova a u Devína, Odra u Bohumína, Sáva u ústí Driny) nesmí být mezi špatnými možnostmi.
const HRANICNI_REKY = [
  ['Odra', 'DEU', 'POL', 'Odra a její přítok Lužická Nisa tvoří skoro celou hranici Německa a Polska. Odra pramení u nás v Oderských vrších.'],
  ['Rýn', 'FRA', 'DEU', 'Rýn odděluje Francii a Německo u Štrasburku. Pak teče přes Německo a Nizozemsko do Severního moře.'],
  ['Dunaj', 'SVK', 'HUN', 'Dunaj tvoří velkou část hranice Slovenska a Maďarska. U Štúrova přes něj vede most Márie Valérie do maďarského Ostřihomu.'],
  ['Dunaj', 'ROU', 'BGR', 'Dunaj odděluje Rumunsko a Bulharsko na délce asi 470 km. Pak se rozlije do delty a vlévá se do Černého moře.'],
  ['Rio Grande', 'USA', 'MEX', 'Rio Grande (Mexičané jí říkají Río Bravo) tvoří hranici mezi americkým Texasem a Mexikem.'],
  ['Niagara', 'CAN', 'USA', 'Na řece Niagara mezi Kanadou a USA jsou slavné Niagarské vodopády – část z nich patří Kanadě a část USA.'],
  ['Zambezi', 'ZMB', 'ZWE', 'Na Zambezi mezi Zambií a Zimbabwe jsou Viktoriiny vodopády – místní jim říkají „Kouř, který hřmí“.'],
  ['Amur', 'CHN', 'RUS', 'Řeka Amur tvoří dlouhý kus hranice Ruska a Číny. V lesích kolem žije vzácný tygr ussurijský.'],
  ['Mekong', 'LAO', 'THA', 'Mekong odděluje Laos a Thajsko. Laoské hlavní město Vientiane leží přímo na jeho břehu.'],
  ['Iguaçu', 'ARG', 'BRA', 'Na řece Iguaçu mezi Argentinou a Brazílií jsou vodopády Iguaçu – víc než 200 vodopádů vedle sebe.'],
  ['Olše', 'CZE', 'POL', 'Olše tvoří kus hranice Česka a Polska. Rozděluje i Těšín – Český Těšín je u nás, Cieszyn v Polsku.', ['Odra']],
  ['Dyje', 'CZE', 'AUT', 'Dyje tvoří kus hranice Česka a Rakouska. Na našem břehu je Národní park Podyjí, na rakouském park Thayatal.'],
  ['Morava', 'SVK', 'AUT', 'Řeka Morava tvoří hranici Slovenska a Rakouska až k soutoku s Dunajem pod hradem Devín.', ['Dunaj']],
  ['Prut', 'ROU', 'MDA', 'Prut tvoří skoro celou hranici mezi Rumunskem a Moldavskem.'],
  ['Sáva', 'HRV', 'BIH', 'Sáva tvoří dlouhou část hranice Chorvatska a Bosny a Hercegoviny. Do Dunaje se vlévá v Bělehradě.'],
  ['Minho', 'ESP', 'PRT', 'Řeka Minho (Španělé jí říkají Miño) odděluje na severu Portugalsko od Španělska.'],
  ['Drina', 'SRB', 'BIH', 'Drina tvoří velkou část hranice Srbska a Bosny a Hercegoviny. Ve Višegradu přes ni vede slavný kamenný most.', ['Sáva']],
  ['Limpopo', 'ZAF', 'ZWE', 'Limpopo tvoří hranici Jihoafrické republiky s Botswanou a Zimbabwe. Na jejích březích žijí krokodýli a hroši.'],
  ['Narva', 'EST', 'RUS', 'Řeka Narva odděluje Estonsko a Rusko. Na jejích březích stojí proti sobě dva hrady – estonský a ruský.'],
  ['Jalu', 'CHN', 'PRK', 'Řeka Jalu odděluje Čínu a Severní Koreu.'],
  ['Inn', 'DEU', 'AUT', 'Řeka Inn tvoří kus hranice Německa a Rakouska. Na jejím soutoku s Dunajem leží německé město Pasov.', ['Dunaj']],
];
export function otazkyHranicniReky(info, n = 10) {
  const reky = [...new Set(HRANICNI_REKY.map((r) => r[0]))];
  return zamichej(HRANICNI_REKY.filter(([, a, b]) => info[a] && info[b])).slice(0, n).map(([reka, a, b, proc, jine = []]) => ({
    q: `🌊 Kterou řekou vede kus hranice mezi státy ${info[a].name} a ${info[b].name}?`, a: reka,
    moznosti: zamichej([reka, ...zamichej(reky.filter((x) => x !== reka && !jine.includes(x))).slice(0, 3)]), vysvetleni: proc,
  }));
}

// ------------------------------------------------------------------ Ostrovní státy (K084)
// Státy jen na ostrovech. Kdo se o ostrov dělí se sousedem (Spojené království a Irsko, Indonésie, Papua-Nová Guinea,
// Východní Timor, Haiti a Dominikánská republika, Malajsie, Brunej) nebo je zároveň světadílem (Austrálie), do otázek
// ani mezi rušivé možnosti nepatří.
const OSTROVNI_STATY = {
  ISL: 'Island leží na ostrově v severním Atlantiku – mezi sopkami, gejzíry a ledovci.',
  JPN: 'Japonsko leží na čtyřech velkých a tisících menších ostrovech.',
  MDG: 'Madagaskar je čtvrtý největší ostrov světa.',
  LKA: 'Srí Lanka je ostrov ve tvaru kapky kousek od jihu Indie.',
  CUB: 'Kuba je největší ostrov v Karibském moři.',
  JAM: 'Jamajka je hornatý ostrov v Karibském moři.',
  NZL: 'Nový Zéland leží hlavně na dvou velkých ostrovech – Severním a Jižním.',
  PHL: 'Filipíny mají přes 7 000 ostrovů.',
  MLT: 'Malta je malé souostroví uprostřed Středozemního moře.',
  CYP: 'Kypr je třetí největší ostrov ve Středozemním moři.',
  BHR: 'Bahrajn leží na ostrovech v Perském zálivu.',
  SGP: 'Singapur je město-stát na ostrově u jižního cípu Malajského poloostrova.',
  MDV: 'Maledivy tvoří přes tisíc korálových ostrůvků v Indickém oceánu.',
  MUS: 'Mauricius je sopečný ostrov v Indickém oceánu, kde kdysi žil pták dodo.',
  FJI: 'Fidži má přes 300 ostrovů v Tichém oceánu.',
  BHS: 'Bahamy jsou stovky ostrovů a ostrůvků v Atlantském oceánu.',
  TTO: 'Trinidad a Tobago jsou dva ostrovy kousek od pobřeží Venezuely.',
  SYC: 'Seychely jsou souostroví v Indickém oceánu, kde žijí obří želvy.',
  CPV: 'Kapverdy jsou sopečné ostrovy v Atlantiku u západní Afriky.',
  TWN: 'Tchaj-wan leží hlavně na velkém ostrově Tchaj-wan u pobřeží Číny.',
};
const SDILENE_OSTROVY = ['GBR', 'IRL', 'IDN', 'PNG', 'TLS', 'HTI', 'DOM', 'MYS', 'BRN', 'AUS'];
export function otazkyOstrovniStaty(info, n = 10) {
  const ostrovy = Object.keys(OSTROVNI_STATY).filter((id) => info[id]?.stat);
  const pevnina = staty(info, 2e6).filter((s) => !OSTROVNI_STATY[s.id] && !SDILENE_OSTROVY.includes(s.id)).map((s) => s.name);
  return zamichej(ostrovy).slice(0, n).map((id) => ({
    q: '🏝️ Který z těchto států leží celý na ostrovech?', a: info[id].name,
    moznosti: zamichej([info[id].name, ...zamichej(pevnina).slice(0, 3)]), vysvetleni: OSTROVNI_STATY[id],
  }));
}
// ------------------------------------------------------------------ Okresy a kraje (K089)
// Z dat starých SPZ (název okresu → [kódy, písmeno kraje na dnešních značkách]).
const KRAJE_PODLE_PISMENE = {
  S: 'Středočeský kraj', C: 'Jihočeský kraj', P: 'Plzeňský kraj', K: 'Karlovarský kraj', U: 'Ústecký kraj', L: 'Liberecký kraj',
  H: 'Královéhradecký kraj', E: 'Pardubický kraj', J: 'Kraj Vysočina', B: 'Jihomoravský kraj', M: 'Olomoucký kraj', T: 'Moravskoslezský kraj', Z: 'Zlínský kraj',
};
export function otazkyOkresyKraje(spz, n = 10) {
  const okresy = Object.entries(spz || {}).filter(([, x]) => KRAJE_PODLE_PISMENE[x[1]]);
  const kraje = Object.values(KRAJE_PODLE_PISMENE);
  return zamichej(okresy).slice(0, n).map(([okres, [kody, p]]) => ({
    q: `🗺️ Do kterého kraje patří okres ${okres}?`, a: KRAJE_PODLE_PISMENE[p],
    moznosti: zamichej([KRAJE_PODLE_PISMENE[p], ...zamichej(kraje.filter((k) => k !== KRAJE_PODLE_PISMENE[p])).slice(0, 3)]),
    vysvetleni: `Okres ${okres}: ${KRAJE_PODLE_PISMENE[p]}. Dnešní značky aut vydané v tomto kraji mají na druhém místě písmeno ${p}, staré značky okresu měly ${kody.join(', ')}.`,
  }));
}
export const casV = (tz, d = new Date()) => new Intl.DateTimeFormat('cs-CZ', { hour: '2-digit', minute: '2-digit', timeZone: tz }).format(d);
export function otazkyHodiny(info, n = 8, d = new Date()) {
  const vse = staty(info, 5e6).filter((s) => s.tz && !s.tz_vic && s.mesta?.[0]);
  const doma = casV('Europe/Prague', d);
  const posun = (t, hod) => { const [hh, mm] = t.split(':').map(Number); return `${String((hh + hod + 24) % 24).padStart(2, '0')}:${String(mm).padStart(2, '0')}`; };
  const vybrane = zamichej(vse).filter((s, i, a) => a.findIndex((x) => casV(x.tz, d) === casV(s.tz, d)) === i).slice(0, n);
  return vybrane.map((s) => {
    const t = casV(s.tz, d);
    const jine = zamichej([-9, -6, -4, -3, 3, 4, 6, 9]).map((x) => posun(t, x)).filter((x) => x !== t);
    return { q: `U nás je ${doma}. Kolik je teď hodin v ${s.mesta[0]} (${s.name})?`, a: t, moznosti: zamichej([t, ...jine.slice(0, 3)]), stat: s,
      vysvetleni: `Země se točí, a tak má každé místo jiný čas.` };
  });
}
export function otazkyJizda(info, jizda, n = 10) {
  const vse = staty(info, 2e6).filter((s) => jizda[s.id]);
  const vlevo = zamichej(vse.filter((s) => jizda[s.id] === 'L')).slice(0, Math.ceil(n / 2));
  const vpravo = zamichej(vse.filter((s) => jizda[s.id] === 'P')).slice(0, n - vlevo.length);
  return zamichej([...vlevo, ...vpravo]).map((s) => ({
    q: `Jezdí se v zemi ${s.name} vlevo, nebo vpravo?`, a: jizda[s.id] === 'L' ? '⬅️ vlevo' : 'vpravo ➡️', moznosti: ['⬅️ vlevo', 'vpravo ➡️'], stat: s,
  }));
}
// Leží stát u moře? Půl států u moře, půl vnitrozemských (bez států jen u Kaspického moře – to je jezero).
export function otazkyMore(info, vnitrozemske, kaspicke = new Set(), n = 10) {
  const vse = staty(info, 1e6).filter((s) => !kaspicke.has(s.id));
  const bez = zamichej(vse.filter((s) => vnitrozemske.has(s.id))).slice(0, Math.ceil(n / 2));
  const uMore = zamichej(vse.filter((s) => !vnitrozemske.has(s.id))).slice(0, n - bez.length);
  // „Leží“ sedí na jednotné i množné číslo (Švýcarsko leží, Spojené státy leží).
  const ANO = '🌊 Ano, u moře';
  const NE = '🏔️ Ne, bez moře';
  return zamichej([...bez, ...uMore]).map((s) => {
    const bezMore = vnitrozemske.has(s.id);
    return {
      q: `Leží ${s.name} u moře?`, a: bezMore ? NE : ANO, moznosti: [ANO, NE], stat: s,
      vysvetleni: bezMore ? `${s.name} leží ve vnitrozemí – k moři se musí přes jiný stát, stejně jako z Česka.` : `Ano, ${s.name} leží u moře.`,
    };
  });
}
export function otazkyPravdaLez(info, n = 10) {
  const vse = staty(info, 3e6).filter((s) => s.rozloha && s.obyvatel);
  const out = [];
  let pokus = 0;
  while (out.length < n && pokus < 200) {
    pokus += 1;
    const [a, b] = zamichej(vse);
    const druh = out.length % 5;
    let tvrzeni = null;
    let pravda = false;
    if (druh === 0) { pravda = a.rozloha > b.rozloha; tvrzeni = `${a.name} je větší než ${b.name}.`; }
    else if (druh === 1) { pravda = a.obyvatel > b.obyvatel; tvrzeni = `V zemi ${a.name} žije víc lidí než v zemi ${b.name}.`; }
    else if (druh === 2 && a.mesta?.[0] && b.mesta?.[0]) { pravda = Math.random() < 0.5; tvrzeni = `Hlavní město státu ${a.name} je ${pravda ? a.mesta[0] : b.mesta[0]}.`; }
    else if (druh === 3 && KONT[a.kont] && KONT[b.kont]) {
      pravda = Math.random() < 0.5 || a.kont === b.kont;
      // Rusko leží i v Asii – „Rusko leží ve světadílu Asie“ by nebyla lež.
      if (!pravda && DRUHY_SVETADIL[a.id] === b.kont) continue;
      tvrzeni = `${a.name} leží ve světadílu ${KONT[pravda ? a.kont : b.kont]}.`;
    }
    else if (druh === 4 && a.sousede) {
      const soused = a.sousede.find((x) => info[x]?.stat);
      pravda = !!soused && Math.random() < 0.5;
      const jiny = vse.find((x) => x.id !== a.id && !a.sousede.includes(x.id));
      tvrzeni = `${a.name} sousedí se zemí ${pravda ? info[soused].name : jiny.name}.`;
    }
    if (tvrzeni && !out.some((o) => o.q === tvrzeni)) out.push({ q: tvrzeni, a: pravda ? '✅ Pravda' : '❌ Lež', moznosti: ['✅ Pravda', '❌ Lež'], stat: a });
  }
  return out;
}
export function otazkySvetadily(info, n = 8) {
  const vse = staty(info, 5e6).filter((s) => KONT[s.kont]);
  const nazvy = Object.entries(KONT).map(([k, v]) => `${KONT_IKONA[k]} ${v}`);
  return zamichej(vse).slice(0, n).map((s) => {
    const druhy = DRUHY_SVETADIL[s.id];
    return { q: `Na kterém světadílu leží ${s.name}?`, a: `${KONT_IKONA[s.kont]} ${KONT[s.kont]}`, stat: s,
      moznosti: druhy ? nazvy.filter((x) => x !== `${KONT_IKONA[druhy]} ${KONT[druhy]}`) : nazvy,
      vysvetleni: druhy ? `${s.name} leží na dvou světadílech – ${V_KONT[s.kont]} i ${V_KONT[druhy]}.` : undefined };
  });
}
export function otazkySousede(info, n = 8) {
  const vse = staty(info, 3e6).filter((s) => Array.isArray(s.sousede));
  return zamichej(vse).slice(0, n).map((s) => {
    const k = s.sousede.filter((x) => info[x]?.stat).length;
    const moznosti = [...new Set([k, Math.max(0, k - 2), k + 1, k + 3, Math.max(0, k - 1)])].slice(0, 4).sort((a, b) => a - b).map(String);
    return { q: `Kolik sousedních států má ${s.name}?`, a: String(k), moznosti, stat: s,
      vysvetleni: k ? `Sousedé: ${s.sousede.filter((x) => info[x]?.stat).map((x) => info[x].name).join(', ')}.` : 'Je to ostrov – sousedy po souši nemá.' };
  });
}
export function otazkyVicNezCesko(info, n = 10) {
  const cz = info.CZE;
  const vse = staty(info, 2e5).filter((s) => s.obyvatel && s.id !== 'CZE');
  return zamichej(vse).slice(0, n).map((s) => {
    const vic = s.obyvatel > cz.obyvatel;
    return { q: `Žije v zemi ${s.name} víc lidí než v Česku?`, a: vic ? '👍 Víc' : '👎 Míň', moznosti: ['👍 Víc', '👎 Míň'], stat: s,
      vysvetleni: `${s.name}: ${cislo.format(Math.round(s.obyvatel / 1e5) / 10)} mil. lidí, Česko: ${cislo.format(Math.round(cz.obyvatel / 1e5) / 10)} mil.` };
  });
}

// ------------------------------------------------------------------ Město, jméno, zvíře (zeměpisně)
const ZVIRATA_NAVIC = ['bobr', 'čáp', 'delfín', 'datel', 'emu', 'gorila', 'havran', 'hroch', 'chobotnice', 'ježek', 'jelen', 'kočka', 'koza', 'kráva', 'liška', 'lev', 'medvěd',
  'myš', 'nosorožec', 'orel', 'opice', 'panda', 'pes', 'rys', 'sova', 'slon', 'srnka', 'tygr', 'tučňák', 'velbloud', 'veverka', 'vlk', 'zebra', 'žirafa', 'žába', 'krokodýl', 'klokan',
  'lama', 'mravenec', 'pštros', 'sokol', 'tuleň', 'užovka', 'ještěrka', 'husa', 'kachna', 'ovce', 'osel', 'papoušek', 'plameňák', 'rak', 'sumec', 'štika', 'jaguár', 'koala', 'leopard'];
export function mestoJmenoZvire({ info, zvirata }) {
  const g = ++generace;
  const statyN = Object.values(info).filter((s) => s.stat).map((s) => s.name);
  const mesta = Object.values(info).filter((s) => s.stat).flatMap((s) => s.mesta || []);
  const zvirataN = [...new Set([...zvirata, ...ZVIRATA_NAVIC])];
  const pismena = [...'ABCDEFGHIJKLMNOPRSTUVZ'].filter((p) => [statyN, mesta, zvirataN].every((sez) => sez.some((x) => bez(x).startsWith(bez(p)))));
  const pismeno = pismena[Math.floor(Math.random() * pismena.length)];
  const pole = ['Stát', 'Hlavní město', 'Zvíře'].map((n) => h('input', { type: 'text', class: 'denik-poznamka', placeholder: `${n} na ${pismeno}…`, 'aria-label': n, autocomplete: 'off' }));
  const zprava = h('div', { class: 'kviz-zprava', 'aria-live': 'polite' });
  const najdi = (sez, t) => sez.find((x) => bez(x) === bez(t)) || sez.find((x) => bez(t).length >= 4 && bez(x).startsWith(bez(t)));
  const zkontroluj = () => {
    if (g !== generace) return;
    const sezn = [statyN, mesta, zvirataN];
    let body = 0;
    const radky = pole.map((p, i) => {
      const t = p.value.trim();
      const nalez = t && bez(t).startsWith(bez(pismeno)) ? najdi(sezn[i], t) : null;
      if (nalez) body += 10;
      const priklad = sezn[i].filter((x) => bez(x).startsWith(bez(pismeno))).slice(0, 3).join(', ');
      return h('li', {}, `${nalez ? '✅' : '❌'} ${['Stát', 'Hlavní město', 'Zvíře'][i]}: ${t || '—'}${nalez && nalez !== t ? ` (${nalez})` : ''}`, h('small', {}, ` · třeba ${priklad}`));
    });
    zvuk(body >= 20 ? 'ok' : 'chyba');
    if (body === 30) oslava();
    zprava.replaceChildren(h('strong', {}, `${body} bodů`), h('ul', { class: 'mjz-vysledek' }, ...radky));
    window.globus && (window.globus.posledniMJZ = body);
  };
  obrazovka('✏️ Město, jméno, zvíře – zeměpisně',
    h('p', { class: 'mjz-pismeno', 'aria-live': 'polite' }, pismeno),
    h('p', {}, `Napiš stát, hlavní město a zvíře na písmeno ${pismeno}. Za každé správné 10 bodů.`),
    // 🎤 u každého políčka (E046) – kdo ještě nepíše rychle, může odpověď říct.
    h('div', { class: 'vlastni-formular' }, ...pole.map((p) => { const mik = tlacitkoDiktuj(p); return mik ? h('div', { class: 'mjz-radek' }, p, mik) : p; })),
    h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-start', onclick: zkontroluj }, '✔ Hotovo'),
      h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => mestoJmenoZvire({ info, zvirata }) }, '🔤 Jiné písmeno')),
    zprava);
  mluv(`Písmeno ${pismeno}.`);
  return pismeno;
}

// ------------------------------------------------------------------ bingo vlajek
// Karty k tisku (E047): `pocet` karet 4 × 4 (dvě na stránku A4) a list pro vyvolávače se jmény a vlajkami.
// Pro třídu (J047): až 30 karet (každá jinak zamíchaná), na kartě vlajky nebo hlavní města (vyvolávač čte stát,
// děti hledají jeho hlavní město) a státy z celého světa nebo jen z Evropy (pro menší děti).
export const BINGO_DRUHY = { vlajky: 'Vlajky', mesta: 'Hlavní města' };
export const BINGO_OBLASTI = { svet: 'Celý svět', evropa: 'Jen Evropa' };
// Sada karet (K248): stejná pro náhled i tisk – náhled ukáže první kartu a vytiskne se přesně to, co bylo v náhledu.
export function pripravBingo(info, pocet = 6, { druh = 'vlajky', oblast = 'svet' } = {}) {
  const vse = zamichej(Object.entries(info).filter(([id, s]) => s.stat && s.iso2 && (druh !== 'mesta' || info[id].mesta?.[0])
    && (oblast === 'evropa' ? s.kont === 'evropa' : (s.obyvatel || 0) >= 3e6)).map(([id]) => id)).slice(0, 30);
  return { vse, druh, oblast, karty: Array.from({ length: Math.min(30, Math.max(1, pocet)) }, () => zamichej(vse).slice(0, 16)) };
}
export function htmlBinga(info, pocet = 6, volby = {}, pripraveno = null) {
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const mesto = (id) => info[id].mesta?.[0];
  const sada = pripraveno || pripravBingo(info, pocet, volby);
  const { vse, druh } = sada;
  const vlajka = (id) => `<img src="data/vlajky/${info[id].iso2}.png" alt="">`;
  const pole = (id) => (druh === 'mesta' ? `<div class="pole text">${esc(mesto(id))}</div>` : `<div class="pole">${vlajka(id)}</div>`);
  const nazev = druh === 'mesta' ? 'Bingo hlavních měst' : 'Bingo vlajek';
  const karty = sada.karty.map((k, i) => `<section class="karta"><h2>🎯 ${nazev} <small>karta č. ${i + 1}</small></h2>
<div class="mrizka">${k.map(pole).join('')}</div></section>`).join('');
  const seznam = [...vse].sort((a, b) => info[a].name.localeCompare(info[b].name, 'cs'))
    .map((id) => `<li>${vlajka(id)} ${esc(info[id].name)}${druh === 'mesta' ? ` <small>– ${esc(mesto(id))}</small>` : ''}</li>`).join('');
  const navod = druh === 'mesta' ? 'Čti státy v libovolném pořadí a odškrtávej je – děti na kartě hledají jejich hlavní města. Kdo má na kartě celou řadu,'
    : 'Čti státy v libovolném pořadí a odškrtávej je. Kdo má na kartě celou řadu,';
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>${nazev} – karty k tisku</title><style>
@page{size:A4;margin:10mm}body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#111;margin:0}
.karta{height:136mm;break-inside:avoid;page-break-inside:avoid;border:1.5px dashed #999;border-radius:4mm;padding:3mm 5mm;margin-bottom:4mm;box-sizing:border-box}
.karta h2{margin:0 0 2mm;font-size:18px}.karta h2 small{font-weight:400;color:#777;font-size:13px}
.mrizka{display:grid;grid-template-columns:repeat(4,1fr);gap:2mm;height:116mm}.pole{border:1px solid #444;border-radius:2mm;display:grid;place-items:center;padding:2mm}
.pole img{max-width:100%;max-height:22mm;border:1px solid #ccc}.pole.text{font-weight:700;font-size:15px;text-align:center;line-height:1.2;overflow-wrap:anywhere}
.vyvolavac{break-before:page;page-break-before:always}h1{font-size:22px;margin:0 0 3mm}.vyvolavac small{color:#666}
.vyvolavac ul{columns:3;margin:0;padding:0;list-style:none;font-size:13px}.vyvolavac li{margin:0 0 2mm;break-inside:avoid;display:flex;align-items:center;gap:2mm}
.vyvolavac li img{height:5mm;border:1px solid #ccc}.vyvolavac p{font-size:13px;color:#444}</style></head><body>${karty}
<section class="vyvolavac"><h1>📣 ${nazev} – list pro vyvolávače</h1><p>${navod}
sloupec nebo úhlopříčku, volá BINGO!</p><ul>${seznam}</ul></section></body></html>`;
}

// Domino vlajek k vystřižení (J046): kostka = jméno státu | vlajka dalšího státu, kostky tvoří uzavřený kruh.
// Na papíře jsou zamíchané – ke jménu se přikládá kostka s jeho vlajkou.
export function htmlDomina(info, pocet = 14) {
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const staty = zamichej(Object.entries(info).filter(([, s]) => s.stat && s.iso2 && (s.obyvatel || 0) >= 5e6).map(([id]) => id)).slice(0, pocet);
  const kostky = zamichej(staty.map((id, i) => [id, staty[(i + 1) % staty.length]]));
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Domino vlajek – k vystřižení</title><style>
@page{size:A4;margin:10mm}body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#111;margin:0}
h1{font-size:20px;margin:0 0 1mm}.navod{font-size:12px;color:#444;margin:0 0 4mm}.mrizka{display:grid;grid-template-columns:1fr 1fr;gap:3mm 5mm}
.d{display:grid;grid-template-columns:1fr 1fr;height:32mm;border:2px solid #333;border-radius:3mm;break-inside:avoid;page-break-inside:avoid;overflow:hidden}
.n{display:flex;align-items:center;justify-content:center;text-align:center;font-weight:700;font-size:15px;padding:2mm;border-right:2px dashed #999}
.v{display:flex;align-items:center;justify-content:center;padding:2mm}.v img{max-height:22mm;max-width:100%;border:1px solid #ccc}
</style></head><body><h1>🎲 Domino vlajek</h1><p class="navod">✂️ Vystříhej kostky. Ke jménu státu přilož kostku s jeho vlajkou – až budou všechny,
vznikne kruh. Hrajte spolu, nebo kdo dřív postaví celý kruh.</p><div class="mrizka">${kostky.map(([a, b]) => `<div class="d"><div class="n" data-a="${a}">${esc(info[a].name)}</div>`
    + `<div class="v" data-b="${b}"><img src="data/vlajky/${info[b].iso2}.png" alt=""></div></div>`).join('')}</div></body></html>`;
}

export function bingo({ info }) {
  const g = ++generace;
  const vse = zamichej(Object.entries(info).filter(([, s]) => s.stat && s.iso2 && (s.obyvatel || 0) >= 3e6).map(([id]) => id));
  const karta = vse.slice(0, 16);
  const volane = zamichej([...karta, ...vse.slice(16, 30)]);
  const oznacene = new Set();
  let kolo = 0;
  const vyhra = () => {
    const ok = (idx) => idx.every((i) => oznacene.has(karta[i]));
    const radky = [0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => r * 4 + c));
    const sloupce = [0, 1, 2, 3].map((c) => [0, 1, 2, 3].map((r) => r * 4 + c));
    return [...radky, ...sloupce, [0, 5, 10, 15], [3, 6, 9, 12]].some(ok);
  };
  const vyvolavac = h('p', { class: 'bingo-vola', 'aria-live': 'assertive' });
  const zprava = h('p', { class: 'kviz-zprava', 'aria-live': 'polite' }, 'Klepni na vlajku, kterou glóbus vyvolá. Celá řada, sloupec nebo úhlopříčka = BINGO!');
  const policka = karta.map((id) => h('button', {
    type: 'button', class: 'bingo-policko', 'data-id': id, 'aria-label': info[id].name, onclick: (e) => {
      if (g !== generace) return;
      if (id !== volane[kolo - 1]) { zvuk('chyba'); zprava.textContent = `To je ${info[id].name} – ta teď nebyla vyvolaná.`; return; }
      oznacene.add(id);
      e.currentTarget.classList.add('oznaceno');
      zvuk('ok');
      if (vyhra()) {
        oslava();
        zprava.textContent = `🎉 BINGO! Po ${kolo} vyvolaných vlajkách.`;
        vyvolavac.textContent = '';
        window.globus && (window.globus.bingoVyhra = kolo);
        return;
      }
      dalsi();
    },
  }, h('img', { src: `data/vlajky/${info[id].iso2}.png`, alt: '' })));
  const dalsi = () => {
    if (g !== generace || kolo >= volane.length) return;
    const id = volane[kolo];
    kolo += 1;
    vyvolavac.textContent = `📣 ${info[id].name}`;
    mluv(info[id].name);
  };
  obrazovka('🎯 Bingo vlajek', vyvolavac, h('div', { class: 'bingo-karta' }, ...policka), zprava,
    h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => { if (!karta.includes(volane[kolo - 1])) dalsi(); else zprava.textContent = 'Tahle vlajka na kartě je – najdi ji!'; } }, '⏭️ Nemám ji'),
      h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => bingo({ info }) }, '↺ Nová karta'),
      tiskBinga(info)));
  dalsi();
  return { karta, volane, policka };
}

// Tisk karet pro třídu (J047): kolik karet, co je na kartě a odkud jsou státy.
function tiskBinga(info) {
  const vyber = (popis, hodnoty, vychozi) => h('select', { class: 'tema-vyber', 'aria-label': popis },
    ...Object.entries(hodnoty).map(([k, n]) => h('option', { value: k, selected: k === vychozi }, n)));
  const pocet = vyber('Kolik karet', { 6: '6 karet', 12: '12 karet', 24: '24 karet', 30: '30 karet (celá třída)' }, '6');
  const druh = vyber('Co je na kartě', BINGO_DRUHY, 'vlajky');
  const oblast = vyber('Odkud jsou státy', BINGO_OBLASTI, 'svet');
  // Náhled první karty (K248) – po změně nastavení nová sada; vytiskne se přesně ta z náhledu.
  const nahled = h('div', { class: 'bingo-nahled' });
  let sada = null;
  const obnov = () => {
    sada = pripravBingo(info, Number(pocet.value), { druh: druh.value, oblast: oblast.value });
    nahled.replaceChildren(h('p', { class: 'poznamka' }, `👀 Náhled karty č. 1 z ${sada.karty.length}:`),
      h('div', { class: 'bingo-nahled-mrizka' }, ...sada.karty[0].map((id) => h('span', { class: 'bingo-nahled-pole', title: info[id].name },
        sada.druh === 'mesta' ? info[id].mesta?.[0] : h('img', { src: `data/vlajky/${info[id].iso2}.png`, alt: info[id].name, loading: 'lazy' })))),
      h('button', { type: 'button', class: 'odkaz-tlacitko bingo-zamichat', onclick: obnov }, '🔀 Zamíchat jinak'));
  };
  for (const s of [pocet, druh, oblast]) s.addEventListener('change', obnov);
  const blok = h('details', { class: 'bingo-tisk-nastaveni' }, h('summary', {}, '🖨️ Karty pro třídu'),
    h('div', { class: 'rodice-radek' }, pocet, druh, oblast, h('button', {
      type: 'button', class: 'tlacitko-sekundarni bingo-tisk-tlacitko',
      onclick: () => import('./tisk-kraje.js?v=1fe0d2b2').then((m) => {
        if (!sada) obnov();
        window.globus && (window.globus.posledniBingoTisk = m.tiskniHtml(htmlBinga(info, sada.karty.length, { druh: sada.druh, oblast: sada.oblast }, sada)));
      }),
    }, '🖨️ Vytisknout')), nahled);
  blok.addEventListener('toggle', () => { if (blok.open && !sada) obnov(); });
  return blok;
}

// ------------------------------------------------------------------ cesta po sousedech
export function nejkratsiCesta(info, z, cil) {
  const pred = new Map([[z, null]]);
  const fronta = [z];
  while (fronta.length) {
    const x = fronta.shift();
    if (x === cil) break;
    for (const y of info[x]?.sousede || []) if (info[y]?.stat && !pred.has(y)) { pred.set(y, x); fronta.push(y); }
  }
  if (!pred.has(cil)) return null;
  const cesta = [];
  for (let x = cil; x; x = pred.get(x)) cesta.unshift(x);
  return cesta;
}
export function cestaPoSousedech({ info, ukazStat, start = null, cil = null }) {
  const g = ++generace;
  const evropa = Object.entries(info).filter(([, s]) => s.stat && s.kont === 'evropa' && s.sousede?.length).map(([id]) => id);
  let z = start;
  let k = cil;
  for (let pokus = 0; !z && pokus < 100; pokus += 1) {
    const [a, b] = zamichej(evropa);
    const c = nejkratsiCesta(info, a, b);
    if (c && c.length >= 4 && c.length <= 6) { z = a; k = b; }
  }
  const nejkratsi = nejkratsiCesta(info, z, k);
  const cesta = [z];
  const kresli = () => {
    if (g !== generace) return;
    const ted = cesta[cesta.length - 1];
    if (ted === k) {
      const kroku = cesta.length - 1;
      const nej = nejkratsi.length - 1;
      if (kroku === nej) oslava(); else zvuk('ok');
      obrazovka('🚶 Cesta po sousedech', h('p', { class: 'kvizy3-vysledek' }, kroku === nej ? '★★★' : kroku <= nej + 2 ? '★★☆' : '★☆☆'),
        h('p', {}, `Došel jsi do cíle za ${kroku} ${kroku === 1 ? 'krok' : kroku < 5 ? 'kroky' : 'kroků'}. Nejkratší cesta má ${nej}: ${nejkratsi.map((x) => info[x].name).join(' → ')}.`),
        h('p', { class: 'poznamka' }, `Tvoje cesta: ${cesta.map((x) => info[x].name).join(' → ')}`),
        h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-start', onclick: () => cestaPoSousedech({ info, ukazStat }) }, '↺ Nová cesta')));
      window.globus && (window.globus.cestaHotovo = kroku);
      return;
    }
    obrazovka('🚶 Cesta po sousedech',
      h('p', {}, 'Dojdi z ', h('strong', {}, info[z].name), ' do ', h('strong', {}, info[k].name), ' jen přes sousední státy. Co nejméně kroků!'),
      h('p', { class: 'cesta-ted' }, vlajka(info[ted]), ` Teď jsi v zemi ${info[ted].name}. Kam dál?`),
      h('div', { class: 'stitky' }, ...info[ted].sousede.filter((x) => info[x]?.stat).map((x) => h('button', {
        type: 'button', class: `stitek${x === k ? ' aktivni' : ''}`, 'data-id': x, onclick: () => { cesta.push(x); kresli(); },
      }, vlajka(info[x]), info[x].name))),
      h('p', { class: 'poznamka' }, `Kroků: ${cesta.length - 1}`),
      h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: () => ukazStat?.(ted) }, '🌍 Ukaž, kde jsem'));
  };
  kresli();
  return { z, k, nejkratsi };
}

// ------------------------------------------------------------------ denní výzva
const UKOLY = [
  ['staty', 2, '🛂 Objev 2 nové státy (otevři jejich kartu)'], ['spravne', 10, '🎯 Odpověz správně na 10 otázek'], ['lekce', 1, '🏫 Dokonči 1 lekci ve Škole'],
  ['minuty', 10, '⏱️ Buď na glóbu 10 minut'], ['otazky', 20, '❓ Zodpověz 20 otázek v kvízech'], ['akce', 3, '🚀 Vyzkoušej 3 věci v Objevuj'],
];
export function ukolyDne(d = new Date()) {
  const den = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  const poradi = [...UKOLY.keys()].sort((a, b) => ((a * 7 + den) % 11) - ((b * 7 + den) % 11));
  return poradi.slice(0, 3).map((i) => UKOLY[i]);
}
export function stavVyzvy(aktivitaDnes, d = new Date()) {
  return ukolyDne(d).map(([k, cil, text]) => {
    const n = k === 'akce' ? Object.keys(aktivitaDnes || {}).filter((x) => x.startsWith('akce:')).length : (aktivitaDnes?.[k] || 0);
    return { text, n: Math.min(n, cil), cil, hotovo: n >= cil };
  });
}
export function denniVyzva({ aktivitaDnes }) {
  ++generace;
  const s = stavVyzvy(aktivitaDnes);
  const vse = s.every((x) => x.hotovo);
  if (vse) oslava();
  obrazovka('🏅 Denní výzva',
    h('p', {}, vse ? '🎉 Dnešní výzva je splněná! Zítra budou nové úkoly.' : 'Tři úkoly na dnešek. Splníš všechny?'),
    h('ul', { class: 'vyzva-ukoly' }, ...s.map((x) => h('li', { class: x.hotovo ? 'hotovo' : '' }, `${x.hotovo ? '✅' : '⬜'} ${x.text}`,
      h('span', { class: 'cil-pokrok' }, h('span', { style: `width:${Math.round((x.n / x.cil) * 100)}%` })), h('small', {}, ` ${x.n}/${x.cil}`)))));
  return s;
}

// ------------------------------------------------------------------ rodinná tabulka
export function rodinnaTabulka({ profily, aktivni, ctiBalik }) {
  ++generace;
  const radky = profily.map((p) => {
    let pas = null;
    try { pas = JSON.parse((p.id === aktivni ? localStorage.getItem('globus-pas') : ctiBalik(p.id)?.['globus-pas']) || 'null'); } catch { pas = null; }
    return { p, staty: Object.keys(pas?.staty || {}).length, odznaky: Object.keys(pas?.odznaky || {}).length };
  }).sort((a, b) => b.odznaky - a.odznaky || b.staty - a.staty);
  obrazovka('🏆 Rodinná tabulka',
    h('p', { class: 'poznamka' }, 'Kdo z rodiny má nejvíc odznaků a objevených států (podle profilů na tomhle zařízení).'),
    h('ol', { class: 'rodinna-tabulka' }, ...radky.map((r, i) => h('li', {}, h('span', { class: 'rodina-poradi' }, ['🥇', '🥈', '🥉'][i] || `${i + 1}.`),
      h('strong', {}, `${r.p.ikona || '🙂'} ${r.p.jmeno || 'Profil'}`), h('span', {}, ` · ${sTvarem(r.odznaky, 'odznak', 'odznaky', 'odznaků')} · ${sTvarem(r.staty, 'stát', 'státy', 'států')}`)))));
  return radky;
}

// ------------------------------------------------------------------ výběr kvízu
export const RYCHLE_KVIZY = {
  meny: ['💰 Měny světa', (d) => otazkyMeny(d.info)],
  hory: ['⛰️ Nejvyšší hory států', (d) => otazkyHory(d.info)],
  vyssiHora: ['⛰️ Která hora je vyšší?', (d) => otazkyVyssiHora(d.info)],
  hodiny: ['🕐 Kolik je tam hodin?', (d) => otazkyHodiny(d.info)],
  jizda: ['🚗 Vlevo, nebo vpravo?', (d) => otazkyJizda(d.info, d.jizda)],
  pravdaLez: ['🤔 Pravda, nebo lež?', (d) => otazkyPravdaLez(d.info)],
  svetadily: ['🌍 Světadíly pro malé', (d) => otazkySvetadily(d.info)],
  sousede: ['🤝 Kolik má sousedů?', (d) => otazkySousede(d.info)],
  vicNezCesko: ['👨‍👩‍👧 Víc lidí než Česko?', (d) => otazkyVicNezCesko(d.info)],
  more: ['🌊 U moře, nebo bez moře?', (d) => otazkyMore(d.info, d.vnitrozemske || new Set(), d.kaspicke)],
  krajTvar: ['🗺️ Kraj podle tvaru', (d) => otazkyKrajTvar(d.cesko)],
  krajKde: ['🏞️ Ve kterém kraji to je?', (d) => otazkyKdeVKraji(d.cesko, d.krajeObsah, d.hrady)],
  horyCeska: ['⛰️ Hory Česka', (d) => otazkyHoryCeska(d.cesko)],
  rekyMest: ['🌊 Která řeka teče městem?', (d) => otazkyRekyMest(d.cesko)],
  pravopis: ['✍️ Velká písmena v názvech', () => otazkyPravopis()],
  pridavna: ['🧀 Francouzský, nebo italský?', () => otazkyPridavna()],
  anglicky: ['🇬🇧 Barvy a zvířata anglicky', () => otazkyAnglicky()],
  sousedeCeska: ['🇨🇿 Sousedé Česka pro nejmenší', (d) => otazkySousedeCeska(d.info)],
  spz: ['🚗 Značky aut v krajích', () => otazkySpz()],
  horyPohori: ['⛰️ Ve kterém pohoří je…?', () => otazkyHoryPohori()],
  podobneVlajky: ['🏳️ Rozlišuj podobné vlajky', (d) => otazkyPodobneVlajky(d.info)],
  teplo: ['🌡️ Kde je tepleji?', (d) => otazkyTeplo(d.info, d.podnebi)],
  denNoc: ['🌗 Den, nebo noc – právě teď?', (d) => otazkyDenNoc(d.info, d.mesta)],
  vanoce: ['🎄 Vánoce ve světě', (d) => otazkyVanoce(d.info)],
  pohadky: ['📖 Odkud je pohádka?', (d) => otazkyPohadky(d.info)],
  slavniCesi: ['🎓 Slavní Češi', (d) => otazkySlavniCesi(d.osobnosti)],
  jmena: ['🏷️ Jak se dřív jmenovaly?', (d) => otazkyStaraJmena(d.info)],
  vyznam: ['🔤 Co znamená jméno státu?', (d) => otazkyVyznamJmen(d.info)],
  ceskaMista: ['🥨 Čím je známé české město?', () => otazkyCeskaMista()],
  dalnice: ['🛣️ Kam vede dálnice?', () => otazkyDalnice()],
  tradice: ['🎎 České tradice', () => otazkyTradice()],
  lodniCesta: ['🚢 Doplul bys tam lodí?', () => otazkyLodniCesta()],
  mladeStaty: ['🎂 Nejmladší státy', (d) => otazkyMladeStaty(d.info)],
  obyvatele: ['🧑‍🤝‍🧑 Jak se jmenují obyvatelé?', (d) => otazkyObyvatele(d.info)],
  cteni: ['📖 Čtení s porozuměním', (d) => otazkyCteni(d.info)],
  matika: ['➗ Počítání se zeměpisem', (d) => otazkyMatika(d.info)],
  proc: ['❓ Proč?', () => otazkyProc()],
  pouste: ['🏜️ Pouště a pralesy', (d) => otazkyPouste(d.info)],
  objevitele: ['🧭 Objevitelé', () => otazkyObjevitele()],
  zajimavosti: ['🤔 Pravda, nebo lež? Zajímavosti', () => otazkyZajimavosti()],
  rekyStaty: ['🌊 Kudy teče řeka?', (d) => otazkyRekyStaty(d.info)],
  pisma: ['📝 Poznáš písmo?', (d) => otazkyPisma(d.info)],
  symboly: ['🦁 Zvířata a symboly států', (d) => otazkySymboly(d.info)],
  sport: ['🏅 Sportovní kvíz', (d) => otazkySport(d.info)],
  okoli: ['🏡 Obce kolem domova', (d) => otazkyOkoli(d.obce, d.domov)],
  drive: ['⏳ Co bylo dřív?', () => otazkyDrive()],
  najdiVlajku: ['🏳️ Najdi vlajku (pro nečtenáře)', (d) => otazkyNajdiVlajku(d.info)],
  zasuvky: ['🔌 Poznáš zásuvku?', (d) => otazkyZasuvky(d.info, d.obrazekZasuvky)],
  dinosauri: ['🦖 Dinosauři – kdy a kde žili', () => otazkyDinosauri()],
  rise: ['🕰️ Komu patřilo území?', (d) => otazkyRise(d.info, d.dejiny)],
  polokoule: ['🧭 Polokoule a rovník', (d) => otazkyPolokoule(d.info, d.mesta)],
  povrchy: ['🪐 Poznáš planetu podle povrchu?', () => otazkyPovrchPlanet()],
  pozdravy: ['👋 Jak se zdraví ve světě?', () => otazkyPozdravy()],
  letadlo: ['✈️ Kam letí letadlo?', (d) => otazkyLetadlo(d.info, d.mesta, d.domov)],
  krajinyZivot: ['🌳 Kdo žije v jaké krajině?', () => otazkyKrajiny()],
  zvykySveta: ['🌍 Odkud je to? Oblečení, domy, tance', (d) => otazkyZvykySveta(d.info)],
  // Kvízy z vrstev a nových dat (K036–K083) – generátor v kvizy-vrstvy.js.
  historieStatu: ['📜 Krátká historie – který stát?', (d) => otazkyHistorieStatu(d.info, d.historie)],
  vznikStatu: ['📅 Od kdy je stát samostatný?', (d) => otazkyVznikStatu(d.info, d.historie)],
  prostrediZvirat: ['🐾 Kde zvíře žije?', (d) => otazkyProstrediZvirat(d.zvirata)],
  zvireStatu: ['🐾 Které zvíře žije v tomhle státě?', (d) => otazkyZvireStatu(d.zvirata, d.info, d.statyGeo)],
  potravaZvirat: ['🍽️ Co jí zvíře?', (d) => otazkyPotravaZvirat(d.zvirata, d.velikosti?.POTRAVA)],
  velikostZvirat: ['📏 Které zvíře je větší?', (d) => otazkyVelikostZvirat(d.zvirata, d.velikosti?.VELIKOSTI)],
  rychlostZvirat: ['💨 Které zvíře je rychlejší?', (d) => otazkyRychlostZvirat(d.zvirata, d.velikosti?.RYCHLOST)],
  ohrozeniZvirat: ['🛡️ Ohrožené, nebo ne?', (d) => otazkyOhrozeniZvirat(d.zvirata, d.velikosti?.IUCN)],
  rostlinyCeska: ['🌷 Kde u nás roste vzácná rostlina?', (d) => otazkyKdeJe(d.sady2?.rostlinyCesko?.body, { otazka: (b) => `${b[2]} Kde u nás roste ${b[0].charAt(0).toLowerCase()}${b[0].slice(1)}?` })],
  kdyKvete: ['🌸 Kdy kvete vzácná rostlina?', (d) => otazkyKdyKvete(d.sady2?.rostlinyCesko)],
  pravdaLezZvirata: ['🦁 Pravda, nebo lež o zvířatech?', (d) => otazkyPravdaLezZvirata(d.zvirata, d.velikosti)],
  nepatriZvirata: ['🔍 Které zvíře sem nepatří?', (d) => otazkyNepatriZvirata(d.zvirata)],
  rostlinySveta: ['🌱 Kde roste ve světě?', (d) => otazkyKdeJe(d.sady2?.rostliny?.body, { otazka: (b) => `${b[2]} Kde roste ${b[0].charAt(0).toLowerCase()}${b[0].slice(1)}?` })],
  spzOkresu: ['🚗 Staré značky aut okresů', (d) => otazkySpzOkresu(d.spz)],
  okresyKraje: ['🗺️ Okresy a kraje', (d) => otazkyOkresyKraje(d.spz)],
  cyklostezky: ['🚴 Cyklostezky – kudy vede?', (d) => otazkyCyklostezky(d.cyklo, d.ceskoMesta)],
  povestiKraj: ['🐉 Ve kterém kraji je pověst?', (d) => otazkyKrajBodu(d.sady?.povesti?.body, d.cesko?.kraje, { otazka: (b) => `${b[2]} Ve kterém kraji se odehrává pověst „${b[0]}“?` })],
  vynalezyStat: ['💡 Kde vznikl vynález?', (d) => otazkyStatBodu(d.sady?.vynalezy?.body, d.info, d.statyGeo, { otazka: (b) => `${b[2]} Ve které dnešní zemi vznikl vynález: ${b[0]}?` })],
  ohrozenaStat: ['🐼 Kde žije ohrožené zvíře?', (d) => otazkyStatBodu(d.sady?.ohrozena?.body, d.info, d.statyGeo, { otazka: (b) => `${b[2]} Ve které zemi žije ${b[0]}?` })],
  nastrojeStat: ['🎵 Odkud je hudební nástroj?', (d) => otazkyStatBodu(d.sady?.nastroje?.body, d.info, d.statyGeo, { otazka: (b) => `${b[2]} Ze které země je hudební nástroj ${b[0]}?` })],
  lazneCeska: ['♨️ Které lázně to jsou?', (d) => otazkyPodlePopisu(d.sady2?.lazne?.body, { otazka: '♨️ Které lázně to jsou?' })],
  vyrobaCeska: ['🏭 Co se kde v Česku vyrábí?', (d) => otazkyVyroba(d.sady2?.vyroba?.body)],
  technikaCeska: ['⛏️ Kde je technická památka?', (d) => otazkyKdeJe(d.sady2?.technika?.body, { otazka: (b) => `${b[2]} Kde najdeš ${b[0]}?` })],
  rozhlednyVyssi: ['🗼 Která rozhledna je vyšší?', (d) => otazkyRozhledny(d.sady2?.rozhledny?.body)],
  prehradyCeska: ['💧 Která přehrada nebo rybník to je?', (d) => otazkyPodlePopisu(d.sady2?.prehradyCesko?.body, { otazka: '💧 Která přehrada nebo rybník to je?' })],
  panovniciDriv: ['👑 Kdo vládl dřív?', (d) => otazkyPanovnici(d.sady2?.panovnici?.body)],
  pamatkyMest: ['🏙️ Ve kterém městě je památka?', (d) => otazkyKdeJe(d.sady2?.velkamesta?.body, { otazka: (b) => `${b[2]} Ve kterém městě je ${b[0]}?` })],
  zvirataCeska: ['🦊 Kde u nás žije zvíře?', (d) => otazkyKdeJe(d.sady2?.zvirataCesko?.body, { otazka: (b) => `${b[2]} Kde u nás žije ${b[0].charAt(0).toLowerCase()}${b[0].slice(1)}?`, vynech: (b) => !/^\p{Lu}/u.test(String(b[5] || '')) })],
  // Kvízy z nových vrstev (K052, K066, K078–K081).
  divyPrirody: ['✨ Který div přírody to je?', (d) => otazkyPodlePopisu(d.sady2?.divyPrirody?.body, { otazka: '✨ Který div přírody to je?' })],
  gejziry: ['⛲ Kde je gejzír nebo horký pramen?', (d) => otazkyKdeJe(d.sady2?.gejziry?.body, { otazka: (b) => `${b[2]} Ve které zemi najdeš: ${b[0]}?` })],
  solnaJezera: ['🧂 Které solné jezero to je?', (d) => otazkyPodlePopisu(d.sady2?.solnaJezera?.body, { otazka: '🧂 Které solné jezero nebo pláň to je?' })],
  majaky: ['⚓ Ve které zemi svítí maják?', (d) => otazkyKdeJe(d.sady2?.majaky?.body, { otazka: (b) => `${b[2]} Ve které zemi stojí ${b[0]}?` })],
  orloje: ['🕰️ Které hodiny to jsou?', (d) => otazkyPodlePopisu(d.sady2?.orloje?.body, { otazka: '🕰️ Které hodiny to jsou?' })],
  severneji: ['🧭 Které hlavní město je severněji?', (d) => otazkySeverneji(d.info, d.mesta)],
  hranicniReky: ['🌊 Kterou řekou vede hranice?', (d) => otazkyHranicniReky(d.info)],
  ostrovniStaty: ['🏝️ Ostrovní státy', (d) => otazkyOstrovniStaty(d.info)],
  rekyHlavnichMest: ['🏞️ Na které řece leží hlavní město?', () => otazkyRekyHlavnichMest()],
  zemeMest: ['🗺️ Čechy, Morava, nebo Slezsko?', () => otazkyZemeMest()],
  trojmezi: ['🔺 Trojmezí – které tři státy?', (d) => otazkyKdeJe(d.sady2?.trojmezi?.body, { otazka: (b) => `${b[2]} ${b[0]} – které tři státy se tu potkávají?` })],
  sporty: ['🏅 Odkud je sport?', (d) => otazkyKdeJe(d.sady2?.sporty?.body, { otazka: (b) => `${b[2]} ${b[0]} – ve které zemi to vzniklo?` })],
  hracky: ['🧸 Odkud jsou hry a hračky?', (d) => otazkyKdeJe(d.sady2?.hracky?.body, { otazka: (b) => `${b[2]} ${b[0]} – ve které zemi to vymysleli?` })],
  starovek: ['🏛️ Dávné civilizace – kde byly?', (d) => otazkyKdeJe(d.sady2?.starovek?.body, { otazka: (b) => `${b[2]} ${b[0]} – ve které dnešní zemi to najdeš?` })],
  nejstarsiMesta: ['🏺 Nejstarší města světa', (d) => otazkyKdeJe(d.sady2?.nejstarsiMesta?.body, { otazka: (b) => `${b[2]} Ve které dnešní zemi leží starobylé město ${b[0]}?` })],
  mestaNaVode: ['🛶 Města na vodě', (d) => otazkyKdeJe(d.sady2?.mestaNaVode?.body, { otazka: (b) => `${b[2]} ${b[0]} – ve které zemi to je?` })],
  lode: ['🚢 Slavné lodě', (d) => otazkyPodlePopisu(d.sady2?.lode?.body, { otazka: '🚢 Která slavná loď to je?' })],
  rekordniZvirata: ['🏆 Rekordní zvířata', (d) => otazkyPodlePopisu(d.sady2?.rekordniZvirata?.body, { otazka: '🏆 Které zvíře drží tenhle rekord?' })],
  barevnaMista: ['🌈 Barevná místa Země', (d) => otazkyKdeJe(d.sady2?.barevnaMista?.body, { otazka: (b) => `${b[2]} ${b[0]} – ve které zemi to je?` })],
  pravekLide: ['🦴 Naleziště pravěkých lidí', (d) => otazkyKdeJe(d.sady2?.pravekLide?.body, { otazka: (b) => `${b[2]} ${b[0]} – ve které dnešní zemi je to naleziště?` })],
  // Borneo a Nová Guinea patří víc státům – v otázce „ke které zemi“ by odpověď nebyla jednoznačná.
  ostrovyZvirat: ['🏝️ Ostrovy zvláštních zvířat', (d) => otazkyKdeJe(d.sady2?.ostrovyZvirat?.body, { otazka: (b) => `${b[2]} ${b[0]} – ke které zemi to patří?`, vynech: (b) => /Borneo|Guinea/.test(b[0]) })],
  knihy: ['📚 Místa ze slavných knih', (d) => otazkyPodlePopisu(d.sady2?.knihy?.body, { otazka: '📚 Ze které knihy je tohle místo?' })],
};
// Kdo žije v jaké krajině? (F079): zvíře nebo rostlina → přírodní krajina. Do kvízu jdou jen jednoznačné položky
// a špatné možnosti jsou krajiny, kde to určitě nežije ani neroste (VZDALENE v krajiny.js).
export function otazkyKrajiny(n = 10) {
  const pary = Object.entries(ZIVOT_KRAJIN).flatMap(([bid, k]) => [...k.zvirata.map((x) => [bid, x, true]), ...k.rostliny.map((x) => [bid, x, false])])
    .filter(([, x]) => x[2]);
  return zamichej(pary).slice(0, n).map(([bid, [ikona, nazev], zvire]) => {
    const k = ZIVOT_KRAJIN[bid];
    const jmeno = jmenoBezPopisu(nazev);
    const spatne = VZDALENE[k.skupina].map((b) => ZIVOT_KRAJIN[b]).filter((o) => ![...o.zvirata, ...o.rostliny].some(([, y]) => jmenoBezPopisu(y) === jmeno));
    const dalsi = (zvire ? k.zvirata : k.rostliny).filter(([, y]) => y !== nazev).slice(0, 3).map(([i, y]) => `${i} ${jmenoBezPopisu(y)}`);
    return {
      q: `Ve které krajině to najdeš? ${ikona} ${jmeno}`, a: k.nazev,
      moznosti: zamichej([k.nazev, ...zamichej(spatne.map((o) => o.nazev)).slice(0, 3)]),
      vysvetleni: dalsi.length ? `${k.nazev}: ${zvire ? 'žije tu i' : 'roste tu i'} ${dalsi.join(', ')}.` : undefined,
    };
  });
}
// Odkud je to? (D025): oblečení, domy, tance a narozeninové zvyky z oken karet → stát. Špatné možnosti jsou jiné
// státy z téhož seznamu – ale ne ty, o kterých se mluví v popisu (dirndl je z Bavorska i z Rakouska).
export function otazkyZvykySveta(info, n = 10) {
  const sady = [[OBLECENI_SVETA, 'Oblečení'], [BYDLENI_SVETA, 'Bydlení'], [TANCE_SVETA, 'Tanec'], [NAROZENINY_SVETA, 'Narozeniny']];
  const kmen = (jmeno) => bez(jmeno).slice(0, 5);
  // Bez položek, které stát prozradí už názvem (Irský step, Japonský dům).
  const polozky = sady.flatMap(([sada, druh]) => sada.filter(([id, nazev]) => info[id] && !bez(nazev).includes(bez(info[id].name).slice(0, 4)))
    .map(([id, nazev, ikona, popis]) => ({ id, nazev, ikona, popis, druh, sada })));
  return zamichej(polozky).slice(0, n).map((p) => {
    const vPopisu = bez(p.popis);
    const jine = [...new Set(p.sada.map(([id]) => id))].filter((id) => id !== p.id && info[id] && !vPopisu.includes(kmen(info[id].name)));
    return {
      q: `${p.druh}: ze které země je ${p.ikona} ${p.nazev}?`, a: info[p.id].name,
      moznosti: zamichej([info[p.id].name, ...zamichej(jine).slice(0, 3).map((id) => info[id].name)]), vysvetleni: p.popis, // bez vlajky – prozradila by odpověď
    };
  });
}
// ------------------------------------------------------------------ čeština v zeměpise
// Velká písmena v zeměpisných názvech (F075): [správně, špatně, proč].
const PRAVOPIS = [
  ['Severní moře', 'Severní Moře', 'U moří a oceánů se velkým písmenem píše jen první slovo.'],
  ['Tichý oceán', 'Tichý Oceán', 'U oceánů se velkým písmenem píše jen první slovo.'],
  ['Severní ledový oceán', 'Severní Ledový oceán', 'Velkým písmenem jen první slovo – ostatní malým.'],
  ['Středozemní moře', 'Středozemní Moře', 'U moří se velkým písmenem píše jen první slovo.'],
  ['Mrtvé moře', 'Mrtvé Moře', 'U moří se velkým písmenem píše jen první slovo.'],
  ['Jižní Amerika', 'jižní Amerika', 'Jižní Amerika je jméno světadílu – obě slova velkým.'],
  ['jižní Čechy', 'Jižní Čechy', 'Jižní Čechy nejsou úřední název, jen část země – „jižní“ se píše malým.'],
  ['Česká republika', 'Česká Republika', 'U států se velkým píše první slovo a vlastní jména – „republika“ malým.'],
  ['Spojené státy americké', 'Spojené Státy Americké', 'Velkým písmenem jen první slovo.'],
  ['Velká Británie', 'Velká británie', 'Británie je vlastní jméno – píše se velkým.'],
  ['Nový Zéland', 'Nový zéland', 'Zéland je vlastní jméno – píše se velkým.'],
  ['Karlův most', 'Karlův Most', 'U staveb se velkým píše první slovo – „most“ malým.'],
  ['Pražský hrad', 'Pražský Hrad', 'Velkým jen první slovo – „hrad“ malým.'],
  ['Staroměstské náměstí', 'Staroměstské Náměstí', 'U náměstí a ulic se velkým píše první slovo.'],
  ['řeka Vltava', 'Řeka Vltava', 'Uprostřed věty se „řeka“ píše malým, Vltava velkým.'],
  ['pohoří Krkonoše', 'Pohoří Krkonoše', 'Uprostřed věty se „pohoří“ píše malým, Krkonoše velkým.'],
  ['Evropská unie', 'Evropská Unie', 'Velkým písmenem jen první slovo.'],
  ['poušť Sahara', 'Poušť Sahara', 'Uprostřed věty „poušť“ malým, Sahara velkým.'],
  ['Krkonošský národní park', 'Krkonošský Národní Park', 'Velkým písmenem jen první slovo.'],
  ['Česko', 'česko', 'Jméno státu se píše vždy velkým písmenem.'],
];
export function otazkyPravopis(n = 10) {
  return zamichej(PRAVOPIS).slice(0, n).map(([dobre, spatne, proc]) => ({ q: 'Jak se to píše správně?', a: dobre, moznosti: zamichej([dobre, spatne]), vysvetleni: proc, presne: true }));
}
// Přídavná jména od států (F076): odkud → přídavné jméno (sýr z Francie = francouzský sýr).
const PRIDAVNA = [
  ['z Francie', 'francouzský'], ['z Německa', 'německý'], ['z Itálie', 'italský'], ['ze Španělska', 'španělský'], ['z Polska', 'polský'],
  ['z Rakouska', 'rakouský'], ['ze Slovenska', 'slovenský'], ['z Maďarska', 'maďarský'], ['ze Švýcarska', 'švýcarský'], ['ze Švédska', 'švédský'],
  ['z Norska', 'norský'], ['z Finska', 'finský'], ['z Dánska', 'dánský'], ['z Nizozemska', 'nizozemský'], ['z Belgie', 'belgický'],
  ['z Portugalska', 'portugalský'], ['z Řecka', 'řecký'], ['z Turecka', 'turecký'], ['z Ruska', 'ruský'], ['z Ukrajiny', 'ukrajinský'],
  ['z Číny', 'čínský'], ['z Japonska', 'japonský'], ['z Indie', 'indický'], ['z Egypta', 'egyptský'], ['z Mexika', 'mexický'],
  ['z Brazílie', 'brazilský'], ['z Kanady', 'kanadský'], ['z Austrálie', 'australský'], ['z Islandu', 'islandský'], ['z Irska', 'irský'],
];
const VECI = ['sýr', 'vlak', 'hrad', 'dort', 'les', 'ostrov', 'pes', 'klobouk'];
export function otazkyPridavna(n = 10) {
  return zamichej(PRIDAVNA).slice(0, n).map(([stat, pridavne]) => {
    const vec = VECI[Math.floor(Math.random() * VECI.length)];
    const jine = zamichej(PRIDAVNA.filter(([s]) => s !== stat)).slice(0, 3).map(([, p]) => p);
    return { q: `${vec[0].toUpperCase()}${vec.slice(1)} ${stat} je…`, a: `${pridavne} ${vec}`, moznosti: zamichej([pridavne, ...jine]).map((p) => `${p} ${vec}`),
      vysvetleni: `Přídavná jména od států se píšou malým písmenem: ${pridavne}.` };
  });
}

// ------------------------------------------------------------------ angličtina: barvy a zvířata (F070, F071)
const ANGLICKY = [
  ['🟥', 'červená', 'red'], ['🟦', 'modrá', 'blue'], ['🟩', 'zelená', 'green'], ['🟨', 'žlutá', 'yellow'], ['⬜', 'bílá', 'white'],
  ['⬛', 'černá', 'black'], ['🟧', 'oranžová', 'orange'], ['🟪', 'fialová', 'purple'], ['🟫', 'hnědá', 'brown'],
  ['🐶', 'pes', 'dog'], ['🐱', 'kočka', 'cat'], ['🦁', 'lev', 'lion'], ['🐘', 'slon', 'elephant'], ['🦒', 'žirafa', 'giraffe'],
  ['🐵', 'opice', 'monkey'], ['🐻', 'medvěd', 'bear'], ['🐯', 'tygr', 'tiger'], ['🐍', 'had', 'snake'], ['🐟', 'ryba', 'fish'],
  ['🐦', 'pták', 'bird'], ['🐴', 'kůň', 'horse'], ['🐮', 'kráva', 'cow'], ['🐷', 'prase', 'pig'], ['🐑', 'ovce', 'sheep'],
  ['🐭', 'myš', 'mouse'], ['🐸', 'žába', 'frog'], ['🐳', 'velryba', 'whale'], ['🦈', 'žralok', 'shark'], ['🐧', 'tučňák', 'penguin'],
  ['🦘', 'klokan', 'kangaroo'], ['🐺', 'vlk', 'wolf'], ['🦊', 'liška', 'fox'], ['🦉', 'sova', 'owl'], ['🦅', 'orel', 'eagle'],
  ['🐊', 'krokodýl', 'crocodile'], ['🐫', 'velbloud', 'camel'], ['🐰', 'králík', 'rabbit'], ['🐢', 'želva', 'turtle'],
];
// Výslovnost česky (C060) – přibližně, jak to dítě uslyší.
const VYSLOVNOST = {
  red: 'red', blue: 'blú', green: 'grín', yellow: 'jelou', white: 'vajt', black: 'blek', orange: 'orindž', purple: 'pérpl', brown: 'braun',
  dog: 'dog', cat: 'ket', lion: 'lajen', elephant: 'elefant', giraffe: 'džiráf', monkey: 'manki', bear: 'bér', tiger: 'tajgr', snake: 'snejk',
  fish: 'fiš', bird: 'bérd', horse: 'hórs', cow: 'kau', pig: 'pig', sheep: 'šíp', mouse: 'maus', frog: 'frog', whale: 'vejl', shark: 'šárk',
  penguin: 'pengvin', kangaroo: 'kengurú', wolf: 'vulf', fox: 'foks', owl: 'aul', eagle: 'ígl', crocodile: 'krokodajl', camel: 'kemel',
  rabbit: 'rebit', turtle: 'tértl',
};
export function otazkyAnglicky(n = 10) {
  const barvy = ANGLICKY.filter(([, , en]) => ['red', 'blue', 'green', 'yellow', 'white', 'black', 'orange', 'purple', 'brown'].includes(en));
  const zvirata = ANGLICKY.filter((x) => !barvy.includes(x));
  // Asi třetina otázek na barvy (jako na vlajkách), zbytek zvířata; špatné možnosti ze stejné skupiny.
  const vyber = zamichej([...zamichej(barvy).slice(0, 3), ...zamichej(zvirata).slice(0, n - 3)]);
  return vyber.map(([ikona, cesky, en]) => {
    const skupina = barvy.some((x) => x[2] === en) ? barvy : zvirata;
    return {
      q: `${ikona} Jak se anglicky řekne „${cesky}“?`, a: en, jazyk: 'en-GB',
      vysvetleni: VYSLOVNOST[en] ? `${cesky} = ${en} – čte se „${VYSLOVNOST[en]}“.` : undefined,
      moznosti: zamichej([en, ...zamichej(skupina.filter((x) => x[2] !== en)).slice(0, 3).map((x) => x[2])]),
    };
  });
}

// ------------------------------------------------------------------ Sousedé Česka pro nejmenší (D037)
const SOUSEDE_CESKA = [['DEU', 'na západě', 'Berlín'], ['POL', 'na severu', 'Varšava'], ['SVK', 'na východě', 'Bratislava'], ['AUT', 'na jihu', 'Vídeň']];
const NESOUSEDE = ['FRA', 'ITA', 'HUN', 'NLD', 'BEL', 'CHE', 'DNK', 'SVN', 'HRV', 'ESP'];
export function otazkySousedeCeska(info, n = 8) {
  const jm = (id) => info[id]?.name || id;
  const otazky = [];
  for (const [id] of zamichej(SOUSEDE_CESKA).slice(0, 3)) {
    otazky.push({ q: 'Který z těchto států sousedí s Českem?', a: jm(id), moznosti: zamichej([jm(id), ...zamichej(NESOUSEDE).slice(0, 3).map(jm)]), stat: info[id] });
  }
  for (const [id, strana] of zamichej(SOUSEDE_CESKA).slice(0, 2)) {
    otazky.push({ q: `Na které straně Česka leží ${jm(id)}?`, a: strana, moznosti: ['na severu', 'na jihu', 'na východě', 'na západě'], stat: info[id] });
  }
  for (const [id, , mesto] of zamichej(SOUSEDE_CESKA).slice(0, 2)) {
    otazky.push({ q: `Jaké hlavní město má ${jm(id)}?`, a: mesto, moznosti: zamichej(['Berlín', 'Varšava', 'Bratislava', 'Vídeň']), stat: info[id] });
  }
  otazky.push({ q: 'Se kolika státy sousedí Česko?', a: '4', moznosti: ['3', '4', '5', '6'], vysvetleni: 'S Německem, Polskem, Slovenskem a Rakouskem.' });
  return zamichej(otazky).slice(0, n);
}
// ------------------------------------------------------------------ SPZ krajů (D039): písmeno na značce auta
const SPZ = [['A', 'Praha'], ['S', 'Středočeský kraj'], ['C', 'Jihočeský kraj'], ['P', 'Plzeňský kraj'], ['K', 'Karlovarský kraj'], ['U', 'Ústecký kraj'],
  ['L', 'Liberecký kraj'], ['H', 'Královéhradecký kraj'], ['E', 'Pardubický kraj'], ['J', 'Kraj Vysočina'], ['B', 'Jihomoravský kraj'],
  ['M', 'Olomoucký kraj'], ['Z', 'Zlínský kraj'], ['T', 'Moravskoslezský kraj']];
export function otazkySpz(n = 10) {
  return zamichej(SPZ).slice(0, n).map(([pismeno, kraj], i) => (i % 2
    ? { q: `🚗 Značka auta má na druhém místě písmeno ${pismeno} (třeba 1${pismeno}2 3456). Ve kterém kraji ji vydali?`, a: kraj, moznosti: zamichej([kraj, ...zamichej(SPZ.filter((x) => x[1] !== kraj)).slice(0, 3).map((x) => x[1])]) }
    : { q: `🚗 Jaké písmeno mají na druhém místě značky aut vydané v kraji ${kraj}?`, a: pismeno, moznosti: zamichej([pismeno, ...zamichej(SPZ.filter((x) => x[0] !== pismeno)).slice(0, 3).map((x) => x[0])]), presne: true }));
}
// ------------------------------------------------------------------ Ve kterém pohoří je…? (D018)
const HORY_POHORI = [['Mont Blanc', 'Alpy'], ['Matterhorn', 'Alpy'], ['Zugspitze', 'Alpy'], ['Everest', 'Himálaj'], ['K2', 'Karákóram'], ['Aconcagua', 'Andy'],
  ['Elbrus', 'Kavkaz'], ['Gerlachovský štít', 'Tatry'], ['Sněžka', 'Krkonoše'], ['Praděd', 'Jeseníky'], ['Lysá hora', 'Beskydy'], ['Aneto', 'Pyreneje'],
  ['Toubkal', 'Atlas'], ['Galdhøpiggen', 'Skandy'], ['Ben Nevis', 'Grampiany'], ['Musala', 'Rila'], ['Plechý', 'Šumava'], ['Klínovec', 'Krušné hory']];
export function otazkyHoryPohori(n = 10) {
  const pohori = [...new Set(HORY_POHORI.map((x) => x[1]))];
  return zamichej(HORY_POHORI).slice(0, n).map(([hora, p]) => ({
    q: `⛰️ Ve kterém pohoří je hora ${hora}?`, a: p, moznosti: zamichej([p, ...zamichej(pohori.filter((x) => x !== p)).slice(0, 3)]),
  }));
}

// ------------------------------------------------------------------ Rozlišuj podobné vlajky (D004)
const PODOBNE_VLAJKY = [
  ['ROU', 'TCD', 'Rumunsko a Čad mají skoro stejnou vlajku – modrá je u Čadu tmavší.'],
  ['IDN', 'MCO', 'Indonésie a Monako mají stejné barvy, vlajka Monaka je jen kratší.'],
  ['IRL', 'CIV', 'Irsko má u žerdi (vlevo) zelenou, Pobřeží slonoviny oranžovou.'],
  ['ITA', 'MEX', 'Mexiko má uprostřed znak – orla na kaktusu.'],
  ['NLD', 'LUX', 'Lucemburská vlajka má světlejší modrou než nizozemská.'],
  ['SVN', 'SVK', 'Obě mají bílou, modrou a červenou se znakem – slovenský znak má dvojkříž na třech vrších.'],
  ['AUS', 'NZL', 'Austrálie má na vlajce bílé hvězdy, Nový Zéland červené.'],
  ['NOR', 'ISL', 'Norsko má červenou vlajku s modrým křížem, Island modrou s červeným.'],
  ['SEN', 'MLI', 'Senegal má uprostřed zelenou hvězdu, Mali žádnou.'],
  ['LVA', 'AUT', 'Lotyšsko má tmavě červenou (vínovou) a úzký bílý pruh, Rakousko jasně červenou.'],
  ['POL', 'MCO', 'Polsko má bílou nahoře, Monako červenou.'],
  ['HND', 'NIC', 'Honduras má uprostřed pět modrých hvězd, Nikaragua znak.'],
  ['JPN', 'BGD', 'Japonsko má červený kruh na bílé, Bangladéš na zelené.'],
  ['IND', 'NER', 'Indie má uprostřed modré kolo, Niger oranžový kruh.'],
  ['USA', 'LBR', 'USA mají na vlajce 50 hvězd, Libérie jen jednu.'],
  ['DNK', 'CHE', 'Dánsko má kříž posunutý k žerdi, Švýcarsko čtvercovou vlajku s křížem uprostřed.'],
  ['FRA', 'NLD', 'Francie má pruhy svisle, Nizozemsko vodorovně.'],
  ['COL', 'ECU', 'Ekvádor má uprostřed znak s kondorem, Kolumbie ne.'],
];
export function otazkyPodobneVlajky(info, n = 10) {
  return zamichej(PODOBNE_VLAJKY.filter(([a, b]) => info[a]?.iso2 && info[b]?.iso2)).slice(0, n).map(([a, b, proc]) => {
    const [ano, ne] = Math.random() < 0.5 ? [a, b] : [b, a];
    return {
      q: 'Čí je tahle vlajka?', a: info[ano].name, moznosti: zamichej([info[ano].name, info[ne].name]), vysvetleni: proc,
      obrazek: h('img', { class: 'vlajka podobna-vlajka', src: `data/vlajky/${info[ano].iso2}.png`, alt: 'Vlajka' }),
    };
  });
}

// ------------------------------------------------------------------ Kde je tepleji? (D033) – podnebí hlavních měst
// Dvě hlavní města: kde je v lednu / v červenci tepleji (rozdíl aspoň 5 °C) a kde víc naprší za rok (aspoň o 40 %).
const stupne = (t) => `${String(Math.round(t)).replace('-', '−')} °C`;
export function otazkyTeplo(info, podnebi, n = 9) {
  const mesta = (podnebi || []).filter((m) => info[m.s]?.stat && info[m.s].mesta?.[0] === m.n && m.t?.length === 12 && m.p?.length === 12);
  if (mesta.length < 10) return [];
  const jm = (m) => (m.n === info[m.s].name ? m.n : `${m.n} (${info[m.s].name})`);
  const rok = (m) => m.p.reduce((x, y) => x + y, 0);
  const out = [];
  for (let pokus = 0; out.length < n && pokus < 300; pokus += 1) {
    const [a, b] = zamichej(mesta).slice(0, 2);
    const druh = out.length % 3;
    if (druh < 2) {
      const [i, kdy] = druh === 0 ? [0, 'v lednu'] : [6, 'v červenci'];
      if (Math.abs(a.t[i] - b.t[i]) < 5) continue;
      const tepleji = a.t[i] > b.t[i] ? a : b;
      out.push({ q: `🌡️ Kde je ${kdy} tepleji?`, a: jm(tepleji), moznosti: zamichej([jm(a), jm(b)]),
        vysvetleni: `${kdy === 'v lednu' ? 'V lednu' : 'V červenci'} je průměrně ${jm(a)} ${stupne(a.t[i])}, ${jm(b)} ${stupne(b.t[i])}.` });
    } else {
      const [sa, sb] = [rok(a), rok(b)];
      if (Math.max(sa, sb) < Math.min(sa, sb) * 1.4) continue;
      const vic = sa > sb ? a : b;
      out.push({ q: '🌧️ Kde za rok víc naprší?', a: jm(vic), moznosti: zamichej([jm(a), jm(b)]),
        vysvetleni: `Za rok naprší ${jm(a)} asi ${cislo.format(Math.round(sa / 10) * 10)} mm, ${jm(b)} asi ${cislo.format(Math.round(sb / 10) * 10)} mm.` });
    }
  }
  return out;
}

// ------------------------------------------------------------------ Den, nebo noc? (D034) – právě teď v hlavních městech
// Výška Slunce nad obzorem (ve stupních) – přibližně z deklinace a hodinového úhlu (na kvíz stačí; bez rovnice času).
export function vyskaSlunce([lon, lat], t = new Date()) {
  const RAD = Math.PI / 180;
  const den = (Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()) - Date.UTC(t.getUTCFullYear(), 0, 0)) / 864e5;
  const dekl = 23.44 * Math.sin((2 * Math.PI * (den - 81)) / 365) * RAD;
  const H = ((t.getUTCHours() + t.getUTCMinutes() / 60 - 12) * 15 + lon) * RAD;
  return Math.asin(Math.sin(lat * RAD) * Math.sin(dekl) + Math.cos(lat * RAD) * Math.cos(dekl) * Math.cos(H)) / RAD;
}
export function otazkyDenNoc(info, mesta, n = 8, t = new Date()) {
  // Jen města daleko od soumraku (Slunce aspoň 8° nad obzorem, nebo pod ním) – ať je odpověď jasná.
  const hl = (mesta?.features || []).filter((f) => f.properties.typ === 'hl' && info[f.properties.id]?.stat)
    .map((f) => ({ f, h: vyskaSlunce(f.geometry.coordinates, t) })).filter((x) => Math.abs(x.h) > 8);
  const den = zamichej(hl.filter((x) => x.h > 0)).slice(0, Math.ceil(n / 2));
  const noc = zamichej(hl.filter((x) => x.h < 0)).slice(0, n - den.length);
  return zamichej([...den, ...noc]).map(({ f, h: v }) => {
    const s = info[f.properties.id];
    let cas = '';
    try { cas = s.tz ? t.toLocaleTimeString('cs-CZ', { timeZone: s.tz, hour: '2-digit', minute: '2-digit' }) : ''; } catch { cas = ''; }
    return {
      q: `Je teď ve městě ${f.properties.name} (${s.name}) den, nebo noc?`, a: v > 0 ? '☀️ Den' : '🌙 Noc', moznosti: ['☀️ Den', '🌙 Noc'], stat: s,
      vysvetleni: `${v > 0 ? `Slunce je tam teď asi ${Math.round(v)}° nad obzorem` : 'Slunce je tam teď pod obzorem'}${cas ? ` – místní čas je ${cas}` : ''}.`,
    };
  });
}

// ------------------------------------------------------------------ Vánoce ve světě (D073 – sezónní sada)
// [otázka, správně, špatné…, vysvětlení, stát pro vlajku]
const VANOCE = [
  ['Kdo nosí dárky v Česku?', 'Ježíšek', 'Děda Mráz', 'Befana', 'Sinterklaas', 'U nás nosí dárky Ježíšek na Štědrý večer 24. prosince.', 'CZE'],
  ['Kdo nosí dárky v Rusku?', 'Děda Mráz', 'Ježíšek', 'Befana', 'tři králové', 'V Rusku nosí dárky Děda Mráz se Sněhurkou – a to na Nový rok.', 'RUS'],
  ['Kdo nosí dětem dárky v Itálii 6. ledna?', 'čarodějnice Befana', 'Děda Mráz', 'Ježíšek', 'sob Rudolf', 'Hodná čarodějnice Befana létá na koštěti a hodným dětem nosí sladkosti.', 'ITA'],
  ['Kdo nosí dárky ve Španělsku?', 'tři králové', 'Děda Mráz', 'Befana', 'Joulupukki', 'Ve Španělsku přinášejí dárky tři králové v noci na 6. ledna.', 'ESP'],
  ['Kdy dostávají děti dárky od Sinterklaase v Nizozemsku?', '5. prosince', '24. prosince', '1. ledna', '6. ledna', 'Sinterklaas připlouvá do Nizozemska lodí a dárky nosí večer 5. prosince.', 'NLD'],
  ['Kde žije Joulupukki, finský Santa?', 'v Laponsku', 'na Sahaře', 'v Austrálii', 'na Havaji', 'Joulupukki žije na severu Finska v Laponsku – v Rovaniemi má i svou vesnici.', 'FIN'],
  ['Kde se o Vánocích chodí na pláž?', 'v Austrálii', 've Finsku', 'v Kanadě', 'v Rusku', 'Na jižní polokouli je v prosinci léto – Australané slaví Vánoce často u moře.', 'AUS'],
  ['Co se v Česku tradičně jí na Štědrý večer?', 'kapr a bramborový salát', 'krocan', 'smažené kuře', 'pizza', 'Kapr s bramborovým salátem je česká štědrovečerní klasika.', 'CZE'],
  ['Co jí o Vánocích spousta rodin v Japonsku?', 'smažené kuře', 'kapra', 'vánočku', 'krocana s brusinkami', 'V Japonsku se Vánoce moc neslaví, ale smažené kuře k nim patří – objednává se dlouho dopředu.', 'JPN'],
  ['Ve kterém státě rozbíjejí děti o Vánocích piňatu plnou sladkostí?', 'v Mexiku', 'v Norsku', 'v Japonsku', 'v Česku', 'Piňata je papírová figurka plná sladkostí – děti ji rozbíjejí holí se zavázanýma očima.', 'MEX'],
  ['Kdo nosí dárky v USA?', 'Santa Claus', 'Ježíšek', 'Befana', 'tři králové', 'Santa Claus přiletí na saních se soby a dárky nechá ráno 25. prosince.', 'USA'],
  ['Kde slaví 13. prosince svátek svaté Lucie se svíčkami na hlavě?', 've Švédsku', 'v Brazílii', 'v Egyptě', 'v Japonsku', 'Ve Švédsku chodí Lucie v bílých šatech s věncem svíček na hlavě.', 'SWE'],
];
export function otazkyVanoce(info, n = 8) {
  return zamichej(VANOCE).slice(0, n).map(([q, a, ...zbytek]) => {
    const stat = zbytek.pop();
    const vysvetleni = zbytek.pop();
    return { q: `🎄 ${q}`, a, moznosti: zamichej([a, ...zbytek]), vysvetleni, stat: info?.[stat] };
  });
}

// ------------------------------------------------------------------ Odkud je pohádka? (G070)
const POHADKY = [
  ['Pinocchio', 'ITA', 'Dřevěného panáčka, kterému roste nos, když lže, vymyslel Ital Carlo Collodi.'],
  ['Malá mořská víla', 'DNK', 'Pohádku napsal Dán Hans Christian Andersen – v Kodani má mořská víla sochu.'],
  ['Sněhurka a sedm trpaslíků', 'DEU', 'Sněhurku zapsali v Německu bratři Grimmové.'],
  ['Mauglí (Kniha džunglí)', 'IND', 'Mauglí vyrůstá v indické džungli s vlky, medvědem Balúem a panterem Bagírou. Příběhy napsal Rudyard Kipling, Brit narozený v Indii.', ['GBR']],
  ['Petr Pan', 'GBR', 'Petr Pan, který nechtěl vyrůst, létá nad Londýnem – napsal ho J. M. Barrie.'],
  ['Alenka v říši divů', 'GBR', 'Alenka spadla do králičí nory v Anglii – napsal ji Lewis Carroll.'],
  ['Medvídek Pú', 'GBR', 'Medvídek Pú žije ve Stokorcovém lese v Anglii – napsal ho A. A. Milne.'],
  ['Nils Holgersson', 'SWE', 'Nils letí na hřbetě husy přes celé Švédsko – napsala ho Selma Lagerlöfová.'],
  ['Pipi Dlouhá punčocha', 'SWE', 'Pipi vymyslela švédská spisovatelka Astrid Lindgrenová.'],
  ['Heidi, děvčátko z hor', 'CHE', 'Heidi žije s dědečkem na horské pastvině ve švýcarských Alpách.'],
  ['Mumínci', 'FIN', 'Mumínky vymyslela finská spisovatelka a malířka Tove Janssonová.'],
  ['Krteček', 'CZE', 'Krtečka nakreslil český výtvarník Zdeněk Miler.'],
  ['Pat a Mat', 'CZE', 'Kutily Pata a Mata vymysleli čeští tvůrci – a celý svět se jim směje.'],
  ['Malý princ', 'FRA', 'Malého prince napsal francouzský pilot a spisovatel Antoine de Saint-Exupéry.'],
  ['Bambi', 'AUT', 'Příběh o koloušku Bambim napsal rakouský spisovatel Felix Salten.'],
  ['Baron Prášil', 'DEU', 'Baron Prášil, který vyprávěl neuvěřitelné příhody, byl německý šlechtic.'],
  ['Mulan', 'CHN', 'Mulan je hrdinka staré čínské písně – převlékla se za vojáka místo svého otce.'],
];
export function otazkyPohadky(info, n = 10) {
  const staty = [...new Set(POHADKY.map((p) => p[1]))].filter((id) => info[id]);
  return zamichej(POHADKY.filter((p) => info[p[1]])).slice(0, n).map(([nazev, stat, proc, bez = []]) => ({
    q: `📖 Odkud je pohádka „${nazev}“?`, a: info[stat].name,
    moznosti: zamichej([info[stat].name, ...zamichej(staty.filter((x) => x !== stat && !bez.includes(x))).slice(0, 3).map((x) => info[x].name)]), vysvetleni: proc,
  }));
}

// ------------------------------------------------------------------ Jak se dřív jmenovaly? (G096): Cejlon, Siam, Persie…
export function otazkyStaraJmena(info, n = 10) {
  const vse = Object.entries(STARA_JMENA).filter(([id, x]) => info[id] && !x[3]);
  const stara = vse.map(([, x]) => x[0]);
  return zamichej(vse).slice(0, n).map(([id, [stare, rok, proc]], i) => {
    const vysvetleni = `Do roku ${rok} ${stare}, dnes ${info[id].name}. ${proc}`;
    return i % 2
      ? {
        q: `🏷️ Který dnešní stát se dřív jmenoval ${stare}?`, a: info[id].name, vysvetleni,
        moznosti: zamichej([info[id].name, ...zamichej(vse.filter(([j]) => j !== id)).slice(0, 3).map(([j]) => info[j].name)]),
      }
      : {
        q: `🏷️ Jak se dřív jmenoval stát ${info[id].name}?`, a: stare, stat: info[id], vysvetleni,
        moznosti: zamichej([stare, ...zamichej(stara.filter((x) => x !== stare)).slice(0, 3)]),
      };
  });
}

// ------------------------------------------------------------------ Co znamená jméno státu? (G099): Island = ledová země…
export function otazkyVyznamJmen(info, n = 10) {
  const vse = Object.entries(VYZNAM_JMEN).filter(([id]) => info[id]);
  const kratce = vse.map(([, x]) => x[0]);
  return zamichej(vse).slice(0, n).map(([id, [kratke, proc]]) => ({
    q: `🔤 Co znamená jméno státu ${info[id].name}?`, a: kratke, stat: info[id], vysvetleni: proc,
    moznosti: zamichej([kratke, ...zamichej(kratce.filter((x) => x !== kratke)).slice(0, 3)]),
  }));
}

// ------------------------------------------------------------------ Čím je známé české město? (D044): jídla, výroba, tradice
// [místo, čím je známé (otázka), vysvětlení]
export const CESKA_MISTA = [
  ['Pardubice', 'perníkem', 'Pardubický perník se peče už přes 400 let – a kousek od Pardubic, v Rábech pod Kunětickou horou, je Perníková chaloupka s muzeem perníku.'],
  ['Olomouc', 'tvarůžky', 'Olomoucké tvarůžky jsou voňavý sýr – vyrábějí se v Lošticích nedaleko Olomouce.'],
  ['Karlovy Vary', 'lázeňskými oplatkami', 'Karlovarské oplatky se jedí k léčivé vodě z horkých pramenů.'],
  ['Hořice', 'trubičkami', 'Hořické trubičky jsou sladké trubičky plněné šlehačkou nebo krémem.'],
  ['Štramberk', 'sladkými „ušima“', 'Štramberské uši připomínají pověst o Tatarech, kteří prý svým zajatcům uřezávali uši.'],
  ['Znojmo', 'okurkami', 'Znojemské okurky se tu pěstují a nakládají už od 16. století.'],
  ['Třeboň', 'kapry a rybníky', 'Kolem Třeboně jsou stovky rybníků – největší z nich je Rožmberk.'],
  ['Žatec', 'chmelem', 'Žatecký chmel je slavný po celém světě. Ve městě je i chmelový maják.'],
  ['Domažlice', 'chodskými koláči', 'Domažlice jsou centrum Chodska – kraje chodských koláčů a dud.'],
  ['Vlčnov', 'Jízdou králů', 'Jízda králů ve Vlčnově je jarní slavnost na koních – je zapsaná v UNESCO.'],
  ['Luhačovice', 'Vincentkou', 'Vincentka je slaná minerální voda z luhačovických lázní.'],
  ['Mariánské Lázně', 'Zpívající fontánou', 'Zpívající fontána v lázeňské kolonádě „tančí“ podle hudby.'],
  ['Kutná Hora', 'stříbrem', 'V Kutné Hoře se kdysi těžilo stříbro a razily stříbrné groše.'],
  ['Jablonec nad Nisou', 'bižuterií z korálků', 'Jablonecké skleněné korálky a šperky se vozí do celého světa.'],
  ['Zlín', 'botami', 'Tomáš Baťa udělal ze Zlína město bot – boty odsud se prodávaly po celém světě.'],
  ['Mladá Boleslav', 'auty Škoda', 'V Mladé Boleslavi se vyrábějí auta Škoda – je tu i muzeum aut.'],
  ['Kopřivnice', 'auty Tatra', 'Tatra z Kopřivnice vyrábí nákladní auta, která vyhrávají i rallye Dakar.'],
  ['Pelhřimov', 'rekordy', 'Pelhřimov je město rekordů – je tu Muzeum rekordů a kuriozit.'],
  ['Strakonice', 'dudami', 'Ve Strakonicích se koná mezinárodní dudácký festival a vyrábějí se tu dudy.'],
  ['Ostrava', 'uhlím a hutěmi', 'V Ostravě se těžilo černé uhlí. Dolní Vítkovice jsou dnes muzeum a místo pro koncerty.'],
  ['Kroměříž', 'zámeckými zahradami', 'Kroměřížské zahrady a zámek jsou zapsané v UNESCO.'],
];
// Dvojice, kde by mohly být správně obě odpovědi (Štramberské uši jsou z perníku, dudy jsou i na Chodsku).
const MISTA_PODOBNA = [['Pardubice', 'Štramberk'], ['Strakonice', 'Domažlice']];
export function otazkyCeskaMista(n = 10) {
  const mista = CESKA_MISTA.map((x) => x[0]);
  const podobne = (a, b) => MISTA_PODOBNA.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
  return zamichej(CESKA_MISTA).slice(0, n).map(([misto, cim, proc]) => ({
    q: `🥨 Které české město je známé ${cim}?`, a: misto, vysvetleni: proc,
    moznosti: zamichej([misto, ...zamichej(mista.filter((x) => x !== misto && !podobne(x, misto))).slice(0, 3)]),
  }));
}

// ------------------------------------------------------------------ Kam vede dálnice? (H041): hlavní dálnice Česka
// [dálnice, kam vede (z Prahy, u D2 z Brna), zajímavost]
export const DALNICE = [
  ['D1', 'do Brna a Ostravy', 'D1 je nejdelší a nejstarší česká dálnice – spojuje Prahu, Brno a Ostravu.'],
  ['D2', 'z Brna do Břeclavi a k Bratislavě', 'D2 vede z Brna na jih k hranici se Slovenskem a dál do Bratislavy.'],
  ['D3', 'do Tábora a Českých Budějovic', 'D3 vede na jih Čech – jednou dovede až k hranici s Rakouskem.'],
  ['D4', 'do Příbrami a Písku', 'D4 vede z Prahy na jihozápad k Příbrami a Písku.'],
  ['D5', 'do Plzně a do Německa', 'D5 vede z Prahy přes Plzeň k hraničnímu přechodu Rozvadov a dál do Německa.'],
  ['D6', 'do Karlových Varů', 'D6 vede z Prahy na západ ke Karlovým Varům a Chebu.'],
  ['D7', 'do Loun a Chomutova', 'D7 vede z Prahy na severozápad přes Slaný a Louny k Chomutovu.'],
  ['D8', 'do Ústí nad Labem a Drážďan', 'D8 vede přes České středohoří do Ústí nad Labem a dál do Drážďan.'],
  ['D10', 'do Mladé Boleslavi a Turnova', 'D10 vede z Prahy k Mladé Boleslavi, kde se vyrábějí auta Škoda, a dál k Turnovu.'],
  ['D11', 'do Hradce Králové', 'D11 vede z Prahy na východ přes Poděbrady do Hradce Králové.'],
];
export function otazkyDalnice(n = 10) {
  const kam = DALNICE.map((x) => x[1]);
  return zamichej(DALNICE).slice(0, n).map(([d, cil, proc], i) => (i % 2
    ? { q: `🛣️ Která dálnice vede z Prahy ${cil}?`.replace('z Prahy z Brna', 'z Brna'), a: d, vysvetleni: proc,
      moznosti: zamichej([d, ...zamichej(DALNICE.map((x) => x[0]).filter((x) => x !== d)).slice(0, 3)]) }
    : { q: `🛣️ Kam vede dálnice ${d}?`, a: cil, vysvetleni: proc, moznosti: zamichej([cil, ...zamichej(kam.filter((x) => x !== cil)).slice(0, 3)]) }));
}

// ------------------------------------------------------------------ České tradice (H048): svátky a zvyky během roku
// [otázka, správně, [špatně ×3], vysvětlení]
const TRADICE = [
  ['🧹 Kdy se pálí čarodějnice?', '30. dubna', ['1. května', '24. června', '31. října'], 'Pálení čarodějnic je poslední dubnový večer – oheň má zahnat zimu a zlé síly.'],
  ['🌳 Co se staví 1. května?', 'máj – vysoký ozdobený strom', ['sněhulák', 'betlém', 'velikonoční strom s vajíčky'], 'Mladí lidé na vesnici staví máj a celou noc ho hlídají, aby jim ho sousedé nepokáceli.'],
  ['🥚 Co jsou kraslice?', 'malovaná vajíčka', ['pletené pomlázky', 'velikonoční koláče', 'jarní kytičky'], 'Kraslice se malují nebo zdobí voskem a slámou a dávají se koledníkům na Velikonoce.'],
  ['🌿 Co dělají chlapci na Velikonoční pondělí?', 'chodí s pomlázkou koledovat', ['zdobí stromeček', 'pálí ohně', 'pouštějí draky'], 'Pomlázka je spletená z vrbových proutků – podle zvyku dívky „omladí“ a dodá jim zdraví.'],
  ['❄️ Koho vynášejí děti na jaře z vesnice a hodí do vody?', 'Moranu – symbol zimy', ['Krakonoše', 'Mikuláše', 'vodníka'], 'Morana je slaměná panna oblečená jako zima. Když ji děti hodí do potoka, má odejít zima a přijít jaro.'],
  ['😈 Kdo chodí po domech 5. prosince večer?', 'Mikuláš, čert a anděl', ['tři králové', 'Ježíšek', 'svatý Martin'], 'Hodné děti dostanou od Mikuláše sladkosti, zlobivé uhlí nebo brambory – a čert straší.'],
  ['🐴 Kdo podle pořekadla přijíždí 11. listopadu?', 'svatý Martin na bílém koni', ['Mikuláš na saních', 'Ježíšek na oslíkovi', 'tři králové na velbloudech'], '„Martin přijíždí na bílém koni“ – když na svatého Martina sněží, přišla zima.'],
  ['👑 Kdy chodí koledníci jako tři králové?', 'kolem 6. ledna', ['na Štědrý den', 'na Silvestra', 'na Velikonoce'], 'Tři králové – Kašpar, Melichar a Baltazar – píšou křídou nad dveře K+M+B a rok.'],
  ['🍎 Co se na Štědrý večer dělá s jablkem?', 'rozkrojí se napříč – hvězdička znamená štěstí', ['peče se do cukroví', 'hází se přes rameno', 'zavěsí se do okna'], 'Když je uvnitř jádřinec ve tvaru hvězdičky, čeká rodinu podle zvyku zdraví a štěstí.'],
  ['🎭 Čím je známý masopust?', 'průvodem masek před postem', ['pouštěním lucerniček po vodě', 'stavěním sněhuláků', 'sbíráním hub'], 'Masopust se slaví před velikonočním postem – lidé se převlékají do masek, tancují a hodují.'],
  ['🐟 Které jídlo v Česku patří ke Štědrému večeru?', 'kapr a bramborový salát', ['pizza a hranolky', 'pečená husa s dýní', 'sushi'], 'Kapr s bramborovým salátem je tradiční štědrovečerní večeře. Kapři se chovají třeba v rybnících u Třeboně.'],
  ['🕯️ Kolik svíček je na adventním věnci?', 'čtyři – jedna na každou adventní neděli', ['tři', 'sedm', 'dvanáct'], 'Každou adventní neděli se zapálí další svíčka – když hoří všechny čtyři, jsou brzy Vánoce.'],
];
export function otazkyTradice(n = 10) {
  return zamichej(TRADICE).slice(0, n).map(([q, a, spatne, vysvetleni]) => ({ q, a, vysvetleni, moznosti: zamichej([a, ...spatne]) }));
}

// ------------------------------------------------------------------ Doplul bys tam lodí? (E027): moře, řeky, průplavy a průlivy
// [otázka, správně, [špatně], vysvětlení]
const LODNI_CESTA = [
  ['🚢 Může loď doplout z Prahy až do Severního moře?', 'ano – po Vltavě a Labi', ['ne – Česko nemá moře', 'jen po Dunaji'], 'Z Prahy se pluje po Vltavě do Mělníka a dál po Labi přes Německo do Hamburku a do Severního moře.'],
  ['🚢 Může loď doplout z Hamburku do Šanghaje?', 'ano – po moři', ['ne – je to moc daleko', 'jen po řekách'], 'Přes Severní moře, Atlantik a Středozemní moře, Suezským průplavem a přes Indický oceán až do Číny.'],
  ['🚢 Může zaoceánská loď doplout do Bolívie?', 'ne – Bolívie nemá moře', ['ano – po Amazonce', 'ano – Panamským průplavem'], 'Bolívie leží ve vnitrozemí Jižní Ameriky, k oceánu se zboží vozí přes sousední státy.'],
  ['🧭 Kudy je nejkratší cesta lodí z Atlantiku do Tichého oceánu?', 'Panamským průplavem', ['Suezským průplavem', 'Gibraltarským průlivem'], 'Panamský průplav přetíná úzkou pevninu Střední Ameriky – lodě nemusí obeplouvat celou Jižní Ameriku.'],
  ['🧭 Kudy pluje loď z Evropy do Indie nejkratší cestou?', 'Suezským průplavem', ['Panamským průplavem', 'kolem Ameriky'], 'Suezský průplav v Egyptě spojuje Středozemní a Rudé moře – loď nemusí kolem celé Afriky.'],
  ['🚢 Může loď z Chicaga doplout do Atlantského oceánu?', 'ano – přes Velká jezera', ['ne – Chicago je ve vnitrozemí', 'jen přes Mexický záliv'], 'Z Michiganského jezera se pluje přes další Velká jezera a řeku Svatého Vavřince až do Atlantiku.'],
  ['🧭 Kudy se pluje z Černého moře do Středozemního?', 'Bosporem a Dardanelami', ['Gibraltarem', 'Lamanšským průlivem'], 'Dva úzké průlivy v Turecku – Bosporem proplouvají lodě přímo Istanbulem.'],
  ['🧭 Kudy se pluje ze Středozemního moře do Atlantiku?', 'Gibraltarským průlivem', ['Suezským průplavem', 'Bosporem'], 'Gibraltarský průliv mezi Španělskem a Marokem je v nejužším místě široký jen asi 14 kilometrů.'],
  ['🚢 Může loď doplout z Vídně do Černého moře?', 'ano – po Dunaji', ['ne – Rakousko nemá moře', 'jen po Labi'], 'Dunaj teče z Vídně přes Bratislavu, Budapešť a Bělehrad až do Černého moře.'],
  ['🧊 Dá se doplout z Tichého oceánu do Severního ledového oceánu?', 'ano – Beringovým průlivem', ['ne – je tam pevnina', 'jen Panamským průplavem'], 'Beringův průliv mezi Aljaškou a Ruskem spojuje Tichý a Severní ledový oceán.'],
  ['⛵ Kolem čeho pluly lodě z Evropy do Indie, než postavili Suezský průplav?', 'kolem mysu Dobré naděje', ['kolem mysu Horn', 'kolem Nordkappu'], 'Mys Dobré naděje je na jihu Afriky – tudy plul už Vasco da Gama.'],
  ['⚓ Má Česko přístavy, kde kotví lodě?', 'ano – říční přístavy', ['ne – žádné', 'ano – mořský přístav'], 'Česko nemá moře, ale má říční přístavy – třeba v Děčíně nebo v Praze-Holešovicích.'],
];
export function otazkyLodniCesta(n = 10) {
  return zamichej(LODNI_CESTA).slice(0, n).map(([q, a, spatne, vysvetleni]) => ({ q, a, vysvetleni, moznosti: zamichej([a, ...spatne]) }));
}

// ------------------------------------------------------------------ Nejmladší státy (G097)
export function otazkyMladeStaty(info, n = 10) {
  const vse = Object.entries(NEZAVISLOST).filter(([id]) => info[id]);
  const otazky = [];
  for (let pokus = 0; otazky.length < n && pokus < 200; pokus += 1) {
    if (otazky.length % 2) {
      // Který je nejmladší? Čtyři státy, nejvyšší rok jen jednou (jinak by bylo víc správných odpovědí).
      const ctyri = zamichej(vse).slice(0, 4);
      const roky = ctyri.map(([, x]) => x[0]);
      const max = Math.max(...roky);
      if (roky.filter((r) => r === max).length > 1) continue;
      const [id, [rok, proc]] = ctyri.find(([, x]) => x[0] === max);
      if (otazky.some((o) => o.a === info[id].name)) continue;
      otazky.push({ q: '🎂 Který z těchto států vznikl nejpozději?', a: info[id].name, moznosti: ctyri.map(([j]) => info[j].name), vysvetleni: `Stát ${info[id].name} je samostatný od roku ${rok}. ${proc}` });
    } else {
      const [id, [rok, proc]] = zamichej(vse)[0];
      if (otazky.some((o) => o.stat === info[id])) continue;
      const jine = zamichej([...new Set(vse.map(([, x]) => x[0]).filter((r) => r !== rok))]).slice(0, 3);
      otazky.push({ q: `🎂 Od kterého roku je ${info[id].name} samostatný stát?`, a: String(rok), stat: info[id], moznosti: zamichej([rok, ...jine]).map(String), vysvetleni: proc });
    }
  }
  return otazky;
}

// ------------------------------------------------------------------ Jak se jmenují obyvatelé? (F077) – s velkým písmenem
const OBYVATELE = [
  ['CZE', 'Čech', 'Češka'], ['SVK', 'Slovák', 'Slovenka'], ['POL', 'Polák', 'Polka'], ['DEU', 'Němec', 'Němka'], ['AUT', 'Rakušan', 'Rakušanka'],
  ['HUN', 'Maďar', 'Maďarka'], ['FRA', 'Francouz', 'Francouzka'], ['ITA', 'Ital', 'Italka'], ['ESP', 'Španěl', 'Španělka'], ['PRT', 'Portugalec', 'Portugalka'],
  ['GBR', 'Brit', 'Britka'], ['IRL', 'Ir', 'Irka'], ['NLD', 'Nizozemec', 'Nizozemka'], ['BEL', 'Belgičan', 'Belgičanka'], ['CHE', 'Švýcar', 'Švýcarka'],
  ['DNK', 'Dán', 'Dánka'], ['SWE', 'Švéd', 'Švédka'], ['NOR', 'Nor', 'Norka'], ['FIN', 'Fin', 'Finka'], ['ISL', 'Islanďan', 'Islanďanka'],
  ['GRC', 'Řek', 'Řekyně'], ['TUR', 'Turek', 'Turkyně'], ['HRV', 'Chorvat', 'Chorvatka'], ['SVN', 'Slovinec', 'Slovinka'], ['ROU', 'Rumun', 'Rumunka'],
  ['BGR', 'Bulhar', 'Bulharka'], ['UKR', 'Ukrajinec', 'Ukrajinka'], ['USA', 'Američan', 'Američanka'], ['CAN', 'Kanaďan', 'Kanaďanka'], ['MEX', 'Mexičan', 'Mexičanka'],
  ['BRA', 'Brazilec', 'Brazilka'], ['ARG', 'Argentinec', 'Argentinka'], ['CHN', 'Číňan', 'Číňanka'], ['JPN', 'Japonec', 'Japonka'], ['IND', 'Ind', 'Indka'],
  ['EGY', 'Egypťan', 'Egypťanka'], ['AUS', 'Australan', 'Australanka'],
];
export function otazkyObyvatele(info, n = 10) {
  const vse = OBYVATELE.filter(([id]) => info[id]);
  return zamichej(vse).slice(0, n).map(([id, muz, zena], i) => {
    const jine = zamichej(vse.filter((x) => x[0] !== id)).slice(0, 3);
    const proc = `Obyvatel státu ${info[id].name} je ${muz}, obyvatelka ${zena}. Jména obyvatel se píšou s velkým písmenem.`;
    if (i % 3 === 0) return { q: `🧑 Jak se jmenuje obyvatel státu ${info[id].name}?`, a: muz, stat: info[id], vysvetleni: proc, moznosti: zamichej([muz, ...jine.map((x) => x[1])]) };
    if (i % 3 === 1) return { q: `👩 Jak se řekne obyvatelce státu ${info[id].name}?`, a: zena, stat: info[id], vysvetleni: proc, moznosti: zamichej([zena, ...jine.map((x) => x[2])]) };
    return { q: `🗺️ Odkud je ${muz}?`, a: info[id].name, vysvetleni: proc, moznosti: zamichej([info[id].name, ...jine.map((x) => info[x[0]].name)]) };
  });
}

// ------------------------------------------------------------------ Zopakuj si kartu (K074): tři otázky o jednom státě
// Hlavní město (špatné možnosti z měst téhož světadílu), světadíl a měna (nebo jazyk, když stát měnu v datech nemá).
export function otazkyOStatu(info, id) {
  const s = info[id];
  if (!s) return [];
  const staty = Object.entries(info).filter(([k, x]) => x.stat && k !== id);
  const blizke = staty.filter(([, x]) => x.kont === s.kont);
  const tri = (seznam, spravne) => zamichej([...new Set(seznam.filter((x) => x && x !== spravne))]).slice(0, 3);
  const otazky = [];
  if (s.mesta?.[0]) {
    const jina = tri((blizke.length >= 3 ? blizke : staty).map(([, x]) => x.mesta?.[0]), s.mesta[0]);
    otazky.push({ q: `🏙️ Jaké je hlavní město státu ${s.name}?`, a: s.mesta[0], moznosti: zamichej([s.mesta[0], ...jina]) });
  }
  if (KONT[s.kont]) otazky.push({ q: `🌍 Na kterém světadílu leží ${s.name}?`, a: KONT[s.kont], moznosti: zamichej([KONT[s.kont], ...tri(Object.values(KONT).filter((k) => k !== KONT[DRUHY_SVETADIL[id]]), KONT[s.kont])]) });
  if (s.meny?.[0]) {
    otazky.push({ q: `💰 Čím se platí ve státě ${s.name}?`, a: s.meny[0], moznosti: zamichej([s.meny[0], ...tri(staty.map(([, x]) => x.meny?.[0]).filter((m) => !s.meny.includes(m)), s.meny[0])]) });
  } else if (s.jazyky?.[0]) {
    otazky.push({ q: `🗣️ Jakým jazykem se mluví ve státě ${s.name}?`, a: s.jazyky[0], moznosti: zamichej([s.jazyky[0], ...tri(staty.map(([, x]) => x.jazyky?.[0]).filter((j) => !s.jazyky.includes(j)), s.jazyky[0])]) });
  }
  return otazky;
}

// ------------------------------------------------------------------ Čtení s porozuměním (F073): krátký text o státě + 3 otázky
const V_KONT = { evropa: 'v Evropě', asie: 'v Asii', afrika: 'v Africe', severni_amerika: 'v Severní Americe', jizni_amerika: 'v Jižní Americe', oceanie: 'v Austrálii a Oceánii' };
const lidiText = (n) => (n >= 1e6 ? `asi ${Math.round(n / 1e6)} milionů lidí` : `asi ${Math.round(n / 1e3)} tisíc lidí`);
export function otazkyCteni(info, pocetStatu = 3) {
  const vhodne = Object.entries(info).filter(([, s]) => s.stat && s.mesta?.[0] && s.jazyky?.[0] && s.meny?.[0] && V_KONT[s.kont] && (s.obyvatel || 0) >= 5e6);
  const jazyky = [...new Set(vhodne.map(([, s]) => s.jazyky[0]))];
  const otazky = [];
  for (const [idStatu, s] of zamichej(vhodne).slice(0, pocetStatu)) {
    const text = `${s.name} leží ${V_KONT[s.kont]}. Hlavní město je ${s.mesta[0]}. Žije tu ${lidiText(s.obyvatel)}. `
      + `Úředním jazykem je ${s.jazyky[0]} a platí se tu měnou ${s.meny[0]}.`;
    const clanek = () => {
      const odstavec = h('p', { class: 'cteni-text' }, `📄 ${text} `);
      odstavec.append(tlacitkoCti(odstavec, 'Přečíst text'));
      return odstavec;
    };
    const mesta = zamichej(vhodne.filter(([, x]) => x.mesta[0] !== s.mesta[0]).map(([, x]) => x.mesta[0])).slice(0, 3);
    otazky.push({ q: `Přečti si text. Jaké je hlavní město státu ${s.name}?`, a: s.mesta[0], obrazek: clanek(), moznosti: zamichej([s.mesta[0], ...mesta]) });
    otazky.push({ q: `Jakým jazykem se podle textu mluví v zemi ${s.name}?`, a: s.jazyky[0], obrazek: clanek(), moznosti: zamichej([s.jazyky[0], ...zamichej(jazyky.filter((j) => !s.jazyky.includes(j))).slice(0, 3)]) });
    otazky.push({ q: `Kde stát ${s.name} leží?`, a: V_KONT[s.kont], obrazek: clanek(), moznosti: zamichej([V_KONT[s.kont], ...zamichej(Object.values(V_KONT).filter((k) => k !== V_KONT[s.kont] && k !== V_KONT[DRUHY_SVETADIL[idStatu]])).slice(0, 3)]) });
  }
  return otazky;
}

// ------------------------------------------------------------------ Počítání se zeměpisem (F068): slovní úlohy z dat
const MERITKA = [['1 : 100 000', '1 km'], ['1 : 50 000', '500 m'], ['1 : 1 000 000', '10 km'], ['1 : 25 000', '250 m'], ['1 : 10 000', '100 m']];
const moznostiCisel = (spravne, kroky = [-2, -1, 1, 2, 3], min = 1) => zamichej([spravne, ...zamichej([...new Set(kroky.map((k) => spravne + k).filter((x) => x >= min && x !== spravne))]).slice(0, 3)]).map(String);
const tisice = new Intl.NumberFormat('cs-CZ');
export function otazkyMatika(info, n = 10) {
  const cz = info.CZE;
  const velke = Object.values(info).filter((s) => s.stat && s.obyvatel >= 2.5 * (cz?.obyvatel || 1e7) && s.rozloha >= 2.5 * (cz?.rozloha || 78871));
  const otazky = [];
  for (let i = 0; otazky.length < n && i < 50; i += 1) {
    const druh = i % 4;
    if (druh === 0 && cz && velke.length) {
      const s = zamichej(velke)[0];
      const k = Math.round(s.obyvatel / cz.obyvatel);
      if (k < 2 || otazky.some((o) => o.klic === `l${s.name}`)) continue;
      otazky.push({ klic: `l${s.name}`, q: `👥 V Česku žije asi ${Math.round(cz.obyvatel / 1e6)} milionů lidí, v zemi ${s.name} asi ${Math.round(s.obyvatel / 1e6)} milionů. Kolikrát víc lidí tam žije?`,
        a: `${k}×`, moznosti: moznostiCisel(k, [-3, -2, -1, 2, 4, 6], 2).map((x) => `${x}×`), vysvetleni: `${Math.round(s.obyvatel / 1e6)} : ${Math.round(cz.obyvatel / 1e6)} je asi ${k}.` });
    } else if (druh === 1 && cz && velke.length) {
      const s = zamichej(velke)[0];
      const k = Math.round(s.rozloha / cz.rozloha);
      if (k < 2 || otazky.some((o) => o.klic === `r${s.name}`)) continue;
      otazky.push({ klic: `r${s.name}`, q: `📐 Česko má asi 79 tisíc km², ${s.name} asi ${tisice.format(Math.round(s.rozloha / 1000))} tisíc km². Kolikrát je ${s.name} větší?`,
        a: `${k}×`, moznosti: moznostiCisel(k, [-3, -2, -1, 2, 4, 6], 2).map((x) => `${x}×`), vysvetleni: `${tisice.format(Math.round(s.rozloha / 1000))} : 79 je asi ${k}.` });
    } else if (druh === 2) {
      const [m, cm] = zamichej(MERITKA)[0];
      if (otazky.some((o) => o.klic === m)) continue;
      otazky.push({ klic: m, q: `🗺️ Mapa má měřítko ${m}. Kolik je ve skutečnosti 1 cm na mapě?`, a: cm,
        moznosti: zamichej([cm, ...zamichej(MERITKA.map((x) => x[1]).filter((x) => x !== cm)).slice(0, 3)]), vysvetleni: `Měřítko ${m}: 1 cm na mapě je ${m.split(': ')[1]} cm ve skutečnosti – to je ${cm}.` });
    } else {
      const rychlost = zamichej([50, 80, 100])[0];
      const hodin = zamichej([2, 3, 4, 5])[0];
      const km = rychlost * hodin;
      if (otazky.some((o) => o.klic === `c${km}${rychlost}`)) continue;
      otazky.push({ klic: `c${km}${rychlost}`, q: `🚗 Auto jede průměrně ${rychlost} km/h. Za kolik hodin ujede ${km} km?`, a: `${hodin} h`,
        moznosti: moznostiCisel(hodin, [-1, 1, 2, 3]).map((x) => `${x} h`), vysvetleni: `${km} : ${rychlost} = ${hodin}. Za hodinu ujede ${rychlost} km.` });
    }
  }
  return otazky.map(({ klic, ...o }) => o);
}

// ------------------------------------------------------------------ Proč? (D059): vysvětlující otázky o Zemi
const PROC = [
  ['🐧 Proč je v Antarktidě taková zima?', 'Slunce tam svítí šikmo a nízko', ['je daleko od Slunce', 'je tam pořád noc', 'fouká tam vítr z Česka'], 'U pólů dopadají sluneční paprsky šikmo a hřejí mnohem méně. Bílý led navíc světlo odráží pryč.'],
  ['🌗 Proč se střídá den a noc?', 'Země se otáčí kolem své osy', ['Slunce na noc zhasne', 'Měsíc zakryje Slunce', 'Země obíhá kolem Měsíce'], 'Země se otočí jednou za 24 hodin. Kde je natočená ke Slunci, je den, na druhé straně noc.'],
  ['🍂 Proč máme roční období?', 'zemská osa je nakloněná', ['v létě jsme blíž ke Slunci', 'Slunce v zimě méně svítí', 'Měsíc zakrývá Slunce'], 'Země je nakloněná. Půl roku je k Slunci víc natočená severní polokoule (u nás léto), půl roku jižní (u nás zima).'],
  ['🌊 Proč je moře slané?', 'řeky do něj odnášejí soli z hornin', ['lidé do něj sypou sůl', 'rybám je to příjemné', 'déšť je slaný'], 'Řeky rozpouštějí soli z kamenů a nesou je do moře. Voda se z moře vypařuje, ale sůl v něm zůstává.'],
  ['🌤️ Proč je obloha modrá?', 'vzduch rozptyluje modré světlo víc než červené', ['odráží se v ní moře', 'Slunce svítí modře', 'mraky jsou modré'], 'Sluneční světlo obsahuje všechny barvy. Vzduch rozhazuje modrou mnohem víc než červenou – a ta k nám pak přichází z celé oblohy.'],
  ['🌋 Proč sopky chrlí lávu?', 'pod zemí je žhavé roztavené kamení – magma', ['hoří v nich uhlí', 'zahřívá je Slunce', 'je v nich ropa'], 'Hluboko pod povrchem je tak horko, že se kameny taví na magma. Když se dostane ven, říká se mu láva.'],
  ['🏜️ Proč v poušti skoro neprší?', 'nad pouští klesá suchý vzduch a mraky nevznikají', ['písek odpuzuje vodu', 'velbloudi vypijí déšť', 'Slunce kapky spálí'], 'Nad velkými pouštěmi klesá suchý teplý vzduch. Aby pršelo, musí vzduch stoupat a ochlazovat se – tady se to skoro neděje.'],
  ['🏔️ Proč je na horách chladněji?', 'čím výš, tím je vzduch řidší a chladnější', ['hory jsou dál od Slunce', 'na hory nesvítí Slunce', 'sníh je tam pořád'], 'Každých 1 000 metrů výšky je asi o 6 °C chladněji. Proto je na Sněžce zima, i když je v nížině teplo.'],
  ['🌙 Proč je u moře příliv a odliv?', 'Měsíc přitahuje vodu v oceánech', ['fouká vítr', 'velryby vypouštějí vodu', 'Země se nafukuje'], 'Měsíc svou přitažlivostí trochu táhne oceány k sobě. Hladina proto dvakrát za den stoupá a klesá.'],
  ['🌘 Proč vidíme Měsíc pokaždé jinak?', 'vidíme jinou část, na kterou svítí Slunce', ['Měsíc se zmenšuje a roste', 'zakrývají ho mraky', 'Země mu dělá stín'], 'Měsíc sám nesvítí – svítí na něj Slunce. Jak obíhá kolem Země, vidíme z osvětlené půlky větší či menší kus.'],
  ['❄️ Proč někdy padá sníh místo deště?', 'v mracích je mráz a voda zmrzne na krystalky', ['sníh je zmrzlý mrak', 'sníh padá jen v noci', 'déšť se cestou zastaví'], 'Když je v mracích i pod nimi pod nulou, kapky zmrznou na šestiúhelníkové krystalky – sněhové vločky.'],
  ['🏞️ Proč tečou řeky do moře?', 'voda teče z kopce dolů a moře je nejníž', ['moře vodu nasává', 'řeky tlačí vítr', 'tak je to nakreslené na mapě'], 'Voda teče vždy z výšky dolů. Moře bývá nejníž, a tak tam většina řek nakonec doteče – některé ale skončí v jezeře nebo vyschnou v poušti.'],
  ['🎄 Proč se v Austrálii slaví Vánoce v létě?', 'leží na jižní polokouli, kde jsou roční období obráceně', ['v Austrálii nikdy není zima', 'Vánoce tam slaví v červenci', 'Santa tam jezdí na surfu'], 'Když je u nás zima, je na jižní polokouli léto. Australané proto slaví Vánoce často na pláži.'],
];
export function otazkyProc(n = 10) {
  return zamichej(PROC).slice(0, n).map(([q, a, spatne, vysvetleni]) => ({ q, a, vysvetleni, moznosti: zamichej([a, ...spatne]) }));
}

// ------------------------------------------------------------------ Pouště a pralesy (D022): kde leží
// [název, ikona, světadíl (klíč KONT), stát (ISO3) | null, zajímavost]
const POUSTE = [
  ['Sahara', '🏜️', 'afrika', null, 'Sahara je největší horká poušť na světě – je skoro tak velká jako celá Evropa.'],
  ['Gobi', '🏜️', 'asie', null, 'Gobi leží v Mongolsku a Číně. V zimě tu mrzne a našly se tu kosti i vejce dinosaurů.'],
  ['Atacama', '🏜️', 'jizni_amerika', 'CHL', 'Atacama v Chile je nejsušší poušť mimo Antarktidu – na některých místech nepršelo mnoho let.'],
  ['Namib', '🏜️', 'afrika', 'NAM', 'Namib je nejstarší poušť světa a má obrovské rudé duny. Podle ní se jmenuje Namibie.'],
  ['Kalahari', '🏜️', 'afrika', null, 'Kalahari pokrývá velkou část Botswany a kus Namibie a Jihoafrické republiky. Žijí tu surikaty i lvi.'],
  ['Velká Viktoriina poušť', '🏜️', 'oceanie', 'AUS', 'Velká Viktoriina poušť je největší poušť Austrálie.'],
  ['Mojave', '🏜️', 'severni_amerika', 'USA', 'V poušti Mojave v USA je Údolí smrti – jedno z nejteplejších míst na Zemi.'],
  ['Takla Makan', '🏜️', 'asie', 'CHN', 'Takla Makan v Číně je poušť plná pohyblivých písečných dun. Vedla kolem ní Hedvábná stezka.'],
  ['Arabská poušť', '🏜️', 'asie', 'SAU', 'Arabská poušť pokrývá skoro celý Arabský poloostrov, nejvíc Saúdskou Arábii.'],
  ['Amazonský prales', '🌳', 'jizni_amerika', 'BRA', 'Amazonský prales je největší deštný prales světa – většina leží v Brazílii.'],
  ['Prales v Kongu', '🌳', 'afrika', 'COD', 'Druhý největší deštný prales světa roste kolem řeky Kongo. Žijí tu gorily a okapi.'],
  ['Pralesy Bornea', '🌳', 'asie', null, 'Na ostrově Borneo (Indonésie, Malajsie a Brunej) žijí v pralese orangutani.'],
  ['Daintree', '🌳', 'oceanie', 'AUS', 'Prales Daintree v Austrálii patří k nejstarším deštným pralesům na světě.'],
  ['Mlžný prales Monteverde', '🌳', 'severni_amerika', 'CRI', 'V mlžném pralese Monteverde v Kostarice jsou stromy pořád zahalené v mracích.'],
];
export function otazkyPouste(info, n = 10) {
  const kont = Object.keys(KONT);
  const staty = [...new Set(POUSTE.map((x) => x[3]).filter((id) => id && info[id]))];
  return zamichej(POUSTE).slice(0, n).map(([nazev, ikona, k, stat, proc]) => (stat && info[stat]
    ? { q: `${ikona} Ve kterém státě leží ${nazev}?`, a: info[stat].name, vysvetleni: proc,
      moznosti: zamichej([info[stat].name, ...zamichej(staty.filter((x) => x !== stat)).slice(0, 3).map((x) => info[x].name)]) }
    : { q: `${ikona} Na kterém světadílu leží ${nazev}?`, a: KONT[k], vysvetleni: proc,
      moznosti: zamichej([KONT[k], ...zamichej(kont.filter((x) => x !== k)).slice(0, 3).map((x) => KONT[x])]) }));
}

// ------------------------------------------------------------------ Objevitelé (D048): kdo co dokázal
const OBJEVITELE = [
  ['Kryštof Kolumbus', 'v roce 1492 doplul přes Atlantik do Ameriky', 'V roce 1492 doplul Kolumbus na ostrovy v Karibiku. Myslel si, že je v Indii – proto se tamním lidem říkalo Indiáni.'],
  ['Vasco da Gama', 'doplul kolem Afriky do Indie', 'V roce 1498 obeplul Vasco da Gama jih Afriky a jako první Evropan tak doplul lodí z Evropy až do Indie.'],
  ['Fernão de Magalhães', 'vedl první plavbu kolem světa', 'Jeho výprava vyplula v roce 1519. Magalhães cestou zahynul, ale loď Victoria se po třech letech vrátila – obeplula celý svět.'],
  ['James Cook', 'zmapoval pobřeží Austrálie a Nového Zélandu', 'Kapitán Cook v roce 1770 připlul k východnímu pobřeží Austrálie a nakreslil mapy, které se dlouho používaly.'],
  ['Roald Amundsen', 'jako první stál na jižním pólu', 'Nor Amundsen dorazil na jižní pól v prosinci 1911 se psím spřežením – o pět týdnů dřív než Angličan Scott.'],
  ['Marco Polo', 'cestoval z Benátek až do Číny', 'Marco Polo strávil v Číně u vládce Kublajchána asi 17 let a pak o cestě napsal slavnou knihu.'],
  ['Leif Eriksson', 'doplul do Ameriky už kolem roku 1000', 'Viking Leif Eriksson doplul do Severní Ameriky skoro 500 let před Kolumbem.'],
  ['Neil Armstrong', 'jako první člověk vstoupil na Měsíc', 'V roce 1969 řekl: „Je to malý krok pro člověka, ale obrovský skok pro lidstvo.“'],
  ['Jurij Gagarin', 'jako první člověk letěl do vesmíru', 'Gagarin v roce 1961 obletěl v lodi Vostok celou Zemi – let trval asi 108 minut.'],
  ['Edmund Hillary a Tenzing Norgay', 'jako první vystoupili na Mount Everest', 'Novozélanďan Hillary a šerpa Tenzing stáli na nejvyšší hoře světa v roce 1953.'],
  ['Emil Holub', 'cestoval po jižní Africe a sbíral zvířata a rostliny', 'Český lékař Emil Holub cestoval po jižní Africe, nakreslil mapu Viktoriiných vodopádů a přivezl tisíce sbírek.'],
  ['Hanzelka a Zikmund', 'projeli Afriku a Ameriku v autě Tatra', 'Čeští cestovatelé Jiří Hanzelka a Miroslav Zikmund projeli v Tatře 87 Afriku i Jižní a Střední Ameriku – a natáčeli o tom filmy a psali knihy.'],
];
export function otazkyObjevitele(n = 10) {
  const co = OBJEVITELE.map((x) => x[1]);
  return zamichej(OBJEVITELE).slice(0, n).map(([kdo, dokazal, proc], i) => (i % 2
    ? { q: `🧭 Kdo ${dokazal}?`, a: kdo, vysvetleni: proc, moznosti: zamichej([kdo, ...zamichej(OBJEVITELE.map((x) => x[0]).filter((x) => x !== kdo)).slice(0, 3)]) }
    : { q: `🧭 Čím je slavný ${kdo}?`, a: dokazal, vysvetleni: proc, moznosti: zamichej([dokazal, ...zamichej(co.filter((x) => x !== dokazal)).slice(0, 3)]) }));
}

// ------------------------------------------------------------------ Pravda, nebo lež? Zajímavosti (D058) – s vysvětlením
// [tvrzení, pravda?, vysvětlení]
const ZAJIMAVA_TVRZENI = [
  ['Mount Everest je nejvyšší hora světa.', true, 'Mount Everest měří 8 849 metrů. Leží v Himálaji na hranici Nepálu a Číny.'],
  ['Grónsko je největší ostrov světa.', true, 'Grónsko je největší ostrov. Austrálie se za ostrov nepočítá – je to světadíl.'],
  ['Vatikán je nejmenší stát světa.', true, 'Vatikán leží uprostřed Říma a je menší než mnohá česká vesnice.'],
  ['V Antarktidě žijí lední medvědi.', false, 'Lední medvědi žijí na severu v Arktidě. V Antarktidě na jihu žijí tučňáci.'],
  ['Velká čínská zeď je vidět z Měsíce pouhým okem.', false, 'To je pověra. Zeď je dlouhá, ale úzká – z Měsíce ji pouhým okem neuvidíš.'],
  ['Největší poušť na světě je Antarktida.', true, 'Poušť je místo, kde skoro nic nenaprší ani nenasněží. Ledová Antarktida je taková poušť – a je větší než Sahara.'],
  ['Bajkal je nejhlubší jezero světa.', true, 'Bajkal v Rusku je hluboký přes 1 600 metrů a je v něm asi pětina sladké vody na povrchu Země.'],
  ['Praha leží na řece Labi.', false, 'Praha leží na Vltavě. Vltava se do Labe vlévá až u Mělníka.'],
  ['Sněžka je nejvyšší hora Česka.', true, 'Sněžka v Krkonoších měří 1 603 metrů.'],
  ['Česko leží u moře.', false, 'Česko je vnitrozemský stát – k moři se musí přes jiné státy.'],
  ['Austrálie je stát i světadíl zároveň.', true, 'Austrálie je jediný stát, který zabírá celý světadíl.'],
  ['Na rovníku je celý rok zima.', false, 'Na rovníku je celý rok teplo – Slunce tam svítí skoro kolmo.'],
  ['Amazonka teče Afrikou.', false, 'Amazonka teče Jižní Amerikou, hlavně Brazílií.'],
  ['Na Islandu jsou sopky i ledovce.', true, 'Island je země ohně a ledu – jsou tu činné sopky, gejzíry i velké ledovce.'],
  ['Klokani žijí v Africe.', false, 'Klokani žijí v Austrálii. V Africe žijí třeba žirafy, zebry a sloni.'],
  ['Na severním pólu je pevnina.', false, 'Na severním pólu je jen zamrzlé moře. Pevnina je na jižním pólu – Antarktida.'],
  ['Japonsko leží na ostrovech.', true, 'Japonsko tvoří čtyři velké a tisíce malých ostrovů.'],
  ['Tichý oceán je největší oceán.', true, 'Tichý oceán je větší než všechna pevnina na Zemi dohromady.'],
  ['Slunce vychází na západě.', false, 'Slunce vychází na východě a zapadá na západě – protože se Země otáčí od západu k východu.'],
  ['V Česku žije víc lidí než v Německu.', false, 'Německo má asi 84 milionů obyvatel, Česko asi 11 milionů.'],
  ['Eiffelova věž stojí v Římě.', false, 'Eiffelova věž stojí v Paříži ve Francii.'],
  ['Dunaj protéká Vídní, Bratislavou i Budapeští.', true, 'Dunaj protéká hned čtyřmi hlavními městy: Vídní, Bratislavou, Budapeští a Bělehradem.'],
  ['V Mrtvém moři tě voda nadnáší víc než v obyčejném moři.', true, 'Mrtvé moře je tak slané, že člověk leží na hladině skoro sám od sebe. Slaná voda ale v očích a v puse moc pálí.'],
  ['Měsíc svítí vlastním světlem.', false, 'Měsíc sám nesvítí – jen odráží světlo Slunce.'],
  ['Lední medvěd má pod bílou srstí černou kůži.', true, 'Černá kůže lépe chytá teplo ze Slunce a srst ho drží.'],
  ['Velbloud má ve hrbu vodu.', false, 'Ve hrbu má velbloud tuk – zásobu energie. Bez vody ale vydrží i mnoho dní.'],
  ['Země oběhne kolem Slunce za jeden rok.', true, 'Jeden oběh Země kolem Slunce trvá asi 365 a čtvrt dne – proto máme každý čtvrtý rok přestupný.'],
  ['Nejdelší řeka Česka je Vltava.', true, 'Vltava je dlouhá 430 kilometrů a je nejdelší řekou, která teče jen po českém území.'],
  ['V Austrálii mají Vánoce v zimě.', false, 'V Austrálii jsou Vánoce v létě – leží na jižní polokouli.'],
  ['Na Měsíci je vzduch, takže by se tam dalo dýchat.', false, 'Na Měsíci není vzduch. Astronauti musí mít skafandr s kyslíkem.'],
];
export function otazkyZajimavosti(n = 10) {
  return zamichej(ZAJIMAVA_TVRZENI).slice(0, n).map(([q, pravda, vysvetleni]) => ({ q: `🤔 ${q}`, a: pravda ? '✅ Pravda' : '❌ Lež', moznosti: ['✅ Pravda', '❌ Lež'], vysvetleni }));
}

// ------------------------------------------------------------------ Kudy teče řeka? (D017): státy, kterými řeka protéká
export function otazkyRekyStaty(info, n = 10) {
  const vse = [...new Set(REKY_STATY.flatMap(([, s]) => s))].filter((id) => info[id]);
  const otazky = [];
  for (const [reka, staty] of zamichej(REKY_STATY)) {
    if (otazky.length >= n) break;
    const platne = staty.filter((id) => info[id]);
    // Stát se stejným jménem jako řeka (Niger, Kongo) by odpověď prozradil.
    const kandidati = platne.filter((id) => info[id].name !== reka);
    if (!kandidati.length) continue;
    const spravne = zamichej(kandidati)[0];
    // Špatné možnosti ze stejného světadílu, kterými ta řeka neteče.
    const jine = zamichej(vse.filter((id) => !staty.includes(id) && info[id].kont === info[spravne].kont)).slice(0, 3);
    if (jine.length < 3) continue;
    otazky.push({
      q: `🌊 Kterým z těchto států protéká ${reka}?`, a: info[spravne].name, stat: info[spravne],
      moznosti: zamichej([spravne, ...jine]).map((id) => info[id].name),
      vysvetleni: platne.length > 1 ? `${reka} teče přes ${platne.length} ${platne.length >= 5 ? 'států' : 'státy'}: ${platne.map((id) => info[id].name).join(', ')}.` : `${reka} teče jen státem ${info[spravne].name}.`,
    });
  }
  return otazky;
}

// ------------------------------------------------------------------ Poznáš písmo? (D054): ukázka „ahoj“ → kde se tak píše
export function otazkyPisma(info, n = 10) {
  const platna = PISMA.map(([nazev, ukazka, staty, skupina]) => [nazev, ukazka, staty.filter((id) => info[id]), skupina]).filter(([, , staty]) => staty.length);
  return zamichej(platna).slice(0, n).map(([nazev, ukazka, staty, skupina]) => {
    const spravne = zamichej(staty)[0];
    const jine = zamichej(platna.filter((p) => p[0] !== nazev && p[3] !== skupina)).slice(0, 3).map(([, , x]) => zamichej(x)[0]);
    return {
      q: `📝 Ve kterém státě se takhle píše „ahoj“?`, a: info[spravne].name, obrazek: h('p', { class: 'ukazka-pisma velka' }, ukazka),
      moznosti: zamichej([spravne, ...jine]).map((id) => info[id].name),
      vysvetleni: `V zemi ${info[spravne].name} se píše ${nazev}.${staty.length === 2 ? ' Stejně se píše i v jednom dalším státě.' : staty.length > 2 ? ` Stejně se píše i v ${staty.length - 1} dalších státech.` : ''}`,
    };
  });
}

// ------------------------------------------------------------------ Zvířata a symboly států (D027) – ze SYMBOLY_STATU
const kratkySymbol = (t) => t.split(' – ')[0].replace(/\s*\([^)]*\)/g, '').trim();
const emojiSymbolu = (t) => new Set(t.match(/\p{Extended_Pictographic}/gu) || []);
const LVI = ['CZE', 'GBR', 'NLD'];
// Dvojice, kde by bylo víc správných odpovědí: velký znak Česka má i orlice, Rusko dvouhlavého orla, Finsko lva s růžemi,
// Indie lvy ve znaku a slona jako národní zvíře, medvěd je symbolem Berlína a kondor létá i nad Peru.
const SYMBOL_VYLOUCIT = { CZE: ['DEU', 'AUT', 'POL'], RUS: ['DEU', 'AUT', 'POL'], FIN: LVI, IND: [...LVI, 'THA'], DEU: ['RUS', 'FIN'], PER: ['CHL'] };
// Obecný „orel ve znaku“ má víc států – u nich se ptáme jen opačně (který symbol patří k Německu).
const SYMBOL_JEN_OPACNE = new Set(['DEU', 'AUT', 'EGY']);
const symbolKoliduje = (a, ta, b, tb) => (SYMBOL_VYLOUCIT[a] || []).includes(b) || (SYMBOL_VYLOUCIT[b] || []).includes(a)
  || [...emojiSymbolu(tb)].some((e) => emojiSymbolu(ta).has(e));

export function otazkySymboly(info, n = 10) {
  const vse = Object.entries(SYMBOLY_STATU).filter(([id]) => info[id]);
  const otazky = [];
  for (const [id, text] of zamichej(vse)) {
    if (otazky.length >= n) break;
    // Možnosti se nesmí krýt ani se správnou odpovědí, ani mezi sebou (Německo a Rakousko mají stejného orla).
    const jine = [];
    for (const [j, t] of zamichej(vse)) {
      if (jine.length === 3) break;
      if (j !== id && ![[id, text], ...jine].some(([x, tx]) => symbolKoliduje(x, tx, j, t))) jine.push([j, t]);
    }
    if (jine.length < 3) continue;
    const vysvetleni = `${info[id].name}: ${text}.`;
    otazky.push(otazky.length % 2 && !SYMBOL_JEN_OPACNE.has(id)
      ? { q: `Ke kterému státu patří ${kratkySymbol(text)}?`, a: info[id].name, moznosti: zamichej([id, ...jine.map(([j]) => j)]).map((j) => info[j].name), vysvetleni }
      : { q: `Které zvíře nebo kytka je symbolem země ${info[id].name}?`, a: kratkySymbol(text), stat: info[id], moznosti: zamichej([text, ...jine.map(([, t]) => t)]).map(kratkySymbol), vysvetleni });
  }
  return otazky;
}

// ------------------------------------------------------------------ Sportovní kvíz (D026) – kdo je kde slavný, kde co vzniklo
// [otázka, stát, vysvětlení, státy vyloučené z možností (aby nebyla víc než jedna správná)]
const SPORT_OTAZKY = [
  ['🏃 Odkud je nejrychlejší běžec všech dob Usain Bolt?', 'JAM', 'Usain Bolt z Jamajky zaběhl 100 metrů za 9,58 sekundy.'],
  ['⚽ Ve které zemi vznikl fotbal i ragby?', 'GBR', 'Fotbal i ragby vznikly v Anglii, která patří do Spojeného království.'],
  ['🏉 Který ragbyový tým tančí před zápasem válečný tanec haka?', 'NZL', 'Tým All Blacks z Nového Zélandu tančí haku – tanec původních obyvatel Maorů.'],
  ['🥋 Kde vzniklo judo?', 'JPN', 'Judo vymyslel v Japonsku Kanó Džigoró v roce 1882.'],
  ['🥋 Odkud pochází bojové umění taekwondo?', 'KOR', 'Taekwondo pochází z Koreje a je i olympijským sportem.'],
  ['⚽ Která země vyhrála úplně první mistrovství světa ve fotbale v roce 1930?', 'URY', 'Uruguay hrála doma a ve finále porazila Argentinu 4 : 2.'],
  ['⚽ Která země vyhrála mistrovství světa ve fotbale nejvíckrát?', 'BRA', 'Brazílie vyhrála pětkrát – v letech 1958, 1962, 1970, 1994 a 2002.'],
  ['⚽ Kdo vyhrál mistrovství světa ve fotbale v roce 2026?', 'ESP', 'Španělsko porazilo ve finále Argentinu 1 : 0 po prodloužení. Mistrem světa bylo už v roce 2010.'],
  ['🚴 Ve které zemi se jezdí slavný cyklistický závod Tour de France?', 'FRA', 'Tour de France se jede každé léto po Francii už od roku 1903.'],
  ['🎾 Odkud je tenista Roger Federer?', 'CHE', 'Roger Federer ze Švýcarska vyhrál 20 grandslamových turnajů.'],
  ['🎾 Odkud je tenista Novak Djoković?', 'SRB', 'Novak Djoković ze Srbska vyhrál nejvíc grandslamových turnajů ze všech mužů.'],
  ['⛷️ Která země má ze zimních olympiád nejvíc medailí?', 'NOR', 'Norsko – nejvíc medailí získalo v běhu na lyžích a v biatlonu.'],
  ['⛸️ Kde se v zimě bruslí po zamrzlých kanálech a rychlobruslaři patří k nejlepším na světě?', 'NLD', 'V Nizozemsku bruslí děti odmalička – rychlobruslení je tam oblíbené jako u nás hokej.', ['CAN']],
  ['🥊 Odkud pochází bojový sport muay thai?', 'THA', 'Muay thai je thajský box – bojuje se v něm pěstmi, lokty, koleny i nohama.'],
  ['🤸 Odkud je gymnastka Nadia Comăneci, která jako první na olympiádě dostala plnou desítku?', 'ROU', 'Nadia Comăneci z Rumunska dostala desítku na olympiádě v Montrealu v roce 1976 – bylo jí 14 let.'],
  ['🏑 Ve které zemi se hraje prastará hra hurling s hokejkou a míčkem?', 'IRL', 'Hurling je irská hra, prý stará přes 3 000 let.'],
  ['🏹 Kde se koná slavnost Naadam se zápasem, dostihy a lukostřelbou?', 'MNG', 'Naadam se v Mongolsku slaví každé léto v červenci.'],
  ['🏀 Ve které zemi je slavná basketbalová liga NBA?', 'USA', 'NBA je nejslavnější basketbalová liga světa. Skoro všechny týmy jsou z USA, jeden z Kanady.', ['CAN']],
  ['🏒 Která země vyhrála hokejový turnaj na olympiádě v Naganu 1998?', 'CZE', 'Říká se mu turnaj století – Česko porazilo ve finále Rusko 1 : 0.'],
  ['🤽 Která země má nejvíc olympijských zlatých medailí ve vodním pólu?', 'HUN', 'Maďarští vodní pólisté vyhráli olympiádu devětkrát.'],
  ['🏏 Ve které zemi je nejoblíbenějším sportem kriket?', 'IND', 'Kriket se v Indii hraje na ulicích i na obřích stadionech.', ['PAK', 'AUS', 'GBR', 'JAM']],
  ['🏃 Odkud je Eliud Kipchoge, první člověk, který uběhl maraton za méně než 2 hodiny?', 'KEN', 'Eliud Kipchoge z Keni to dokázal v roce 2019 ve Vídni – nebyl to ale oficiální závod.'],
  ['🏃 Odkud byl běžec Emil Zátopek, který na jedné olympiádě vyhrál běh na 5 km, 10 km i maraton?', 'CZE', 'Emil Zátopek – přezdívaný Česká lokomotiva – vyhrál tři zlaté na olympiádě v Helsinkách v roce 1952.', ['SVK']],
  ['🏛️ Ve které zemi vznikly olympijské hry?', 'GRC', 'První olympijské hry se konaly ve starověkém Řecku v Olympii – podle tradice v roce 776 před naším letopočtem.'],
  ['🏀 Kde vymyslel učitel James Naismith v roce 1891 basketbal?', 'USA', 'Basketbal vznikl v USA. Jako první koše posloužily košíky na broskve.', ['CAN']],
  ['🏒 Kde se hrál první zápas ledního hokeje v dnešní podobě?', 'CAN', 'V kanadském Montrealu v roce 1875.'],
  ['🏅 Kde byly letní olympijské hry v roce 2024?', 'FRA', 'V Paříži. Ta pořádala olympiádu už potřetí – poprvé v roce 1900.'],
  ['⛷️ Která země pořádala zimní olympijské hry v roce 2026?', 'ITA', 'Zimní olympiáda 2026 se konala v Itálii – v Miláně a v Cortině d’Ampezzo.'],
  ['🏅 Kde budou letní olympijské hry v roce 2028?', 'USA', 'V Los Angeles v USA.'],
  ['🏒 Kdo vyhrál mistrovství světa v ledním hokeji v roce 2026?', 'FIN', 'Finsko porazilo ve finále domácí Švýcarsko 1 : 0 po prodloužení.'],
  ['🏓 Čí hráči vyhrávají stolní tenis skoro na každé olympiádě?', 'CHN', 'Stolní tenis je v Číně jeden z nejoblíbenějších sportů.'],
];

export function otazkySport(info, n = 10) {
  const pool = Object.keys(SPORT_STATU).filter((id) => info[id]);
  return zamichej(SPORT_OTAZKY.filter(([, id]) => info[id])).slice(0, n).map(([q, id, vysvetleni, vyloucit = []]) => {
    const jine = zamichej(pool.filter((j) => j !== id && !vyloucit.includes(j))).slice(0, 3);
    return { q, a: info[id].name, moznosti: zamichej([id, ...jine]).map((j) => info[j].name), vysvetleni };
  });
}

// ------------------------------------------------------------------ Obce kolem domova (D040) – domov z deníku
// „Která obec je nejblíž domovu?“ (vzdálenosti se liší aspoň o 5 km) a „Kterým směrem od domova leží…?“
// (jen obce skoro přesně na sever, jih, východ nebo západ – ať nejde o šikmý směr).
const kmMezi = ([a, b], [c, d]) => {
  const r = Math.PI / 180;
  const x = Math.sin(((d - b) * r) / 2) ** 2 + Math.cos(b * r) * Math.cos(d * r) * Math.sin(((c - a) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
};
export function otazkyOkoli(obce, domov, n = 10) {
  if (!obce?.obce || !domov?.bod) return [];
  const kolem = obce.obce.map(([jmeno, lng, lat, pop]) => ({ jmeno, bod: [lng, lat], pop, km: kmMezi(domov.bod, [lng, lat]) }))
    .filter((o) => o.km >= 2 && o.km <= 45 && o.pop >= 300 && o.jmeno !== domov.n);
  // Jména, která jsou v okolí dvakrát (Lhota, Újezd…), vynechat – nešlo by poznat, která obec je myšlená.
  const pocet = new Map();
  for (const o of kolem) pocet.set(o.jmeno, (pocet.get(o.jmeno) || 0) + 1);
  // Raději větší obce, které dítě zná (od 2 000 obyvatel); kde je jich kolem málo, i menší.
  const vsechny = kolem.filter((o) => pocet.get(o.jmeno) === 1);
  const velke = vsechny.filter((o) => o.pop >= 2000);
  const jedinecne = velke.length >= 10 ? velke : vsechny;
  if (jedinecne.length < 8) return [];
  const smer = (o) => {
    const dx = (o.bod[0] - domov.bod[0]) * Math.cos((domov.bod[1] * Math.PI) / 180);
    const dy = o.bod[1] - domov.bod[1];
    const uhel = ((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360;
    return [[0, 'na sever'], [90, 'na východ'], [180, 'na jih'], [270, 'na západ'], [360, 'na sever']].find(([u]) => Math.abs(uhel - u) <= 22)?.[1] || null;
  };
  const otazky = [];
  for (let pokus = 0; otazky.length < n && pokus < 200; pokus += 1) {
    if (otazky.length % 2) {
      const o = zamichej(jedinecne.filter((x) => smer(x)))[0];
      if (!o || otazky.some((x) => x.a === smer(o) && x.q.includes(o.jmeno))) continue;
      otazky.push({ q: `🧭 Kterým směrem od domova (${domov.n}) leží ${o.jmeno}?`, a: smer(o), moznosti: ['na sever', 'na východ', 'na jih', 'na západ'],
        vysvetleni: `${o.jmeno} leží asi ${Math.round(o.km)} km ${smer(o)} od domova.` });
    } else {
      const ctyri = zamichej(jedinecne).slice(0, 4).sort((a, b) => a.km - b.km);
      if (ctyri.length < 4 || ctyri[1].km - ctyri[0].km < 5) continue;
      if (otazky.some((x) => x.a === ctyri[0].jmeno)) continue;
      otazky.push({ q: `🏡 Která obec je nejblíž tvému domovu (${domov.n})?`, a: ctyri[0].jmeno, moznosti: zamichej(ctyri.map((x) => x.jmeno)),
        vysvetleni: ctyri.map((x) => `${x.jmeno} ${Math.round(x.km)} km`).join(', ') + '.' });
    }
  }
  return otazky;
}

// ------------------------------------------------------------------ Najdi vlajku (C014) – pro nečtenáře: otázku přečte hlas,
// odpovídá se klepnutím na jednu ze čtyř vlajek. Známější státy (nad 5 milionů lidí), vlajky se navzájem liší.
export function otazkyNajdiVlajku(info, n = 10) {
  const staty = Object.entries(info).filter(([, s]) => s.stat && s.iso2 && (s.obyvatel || 0) >= 5e6);
  // Podobné vlajky (Rumunsko × Čad, Indonésie × Monako…) nedávat k sobě.
  const PODOBNE = [['TCD', 'ROU'], ['IDN', 'MCO'], ['IDN', 'POL'], ['MCO', 'POL'], ['NLD', 'LUX'], ['IRL', 'CIV'], ['IRL', 'ITA'], ['ITA', 'MEX'], ['AUS', 'NZL'], ['SEN', 'MLI'], ['GIN', 'MLI'], ['COL', 'ECU'], ['COL', 'VEN'], ['ECU', 'VEN'], ['RUS', 'SVN'], ['RUS', 'SVK'], ['SVN', 'SVK'], ['NOR', 'ISL'], ['YEM', 'EGY'], ['SYR', 'IRQ']];
  const podobne = (a, b) => PODOBNE.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
  return zamichej(staty).slice(0, n).map(([id, s]) => {
    const jine = [];
    for (const [j] of zamichej(staty)) {
      if (jine.length === 3) break;
      if (j !== id && ![id, ...jine].some((x) => podobne(x, j))) jine.push(j);
    }
    const vse = zamichej([id, ...jine]);
    return { q: `🏳️ Najdi vlajku: ${s.name}`, a: s.name, moznosti: vse.map((x) => info[x].name), vlajky: Object.fromEntries(vse.map((x) => [info[x].name, info[x].iso2])) };
  });
}

// ------------------------------------------------------------------ Poznáš zásuvku? (D057) – obrázek zásuvky → ve které zemi ji mají.
// Jen státy, kde je ta zásuvka hlavní. Kdo má vedle své i jinou (Itálie a Dánsko i „naši“, Čína i americkou),
// může být správnou odpovědí, ale ne návnadou k obrázku té druhé zásuvky.
const ZASUVKY_KVIZ = [
  ['C/E/F – jako u nás', 'FRA DEU AUT POL ESP NLD BEL SWE NOR FIN PRT GRC HUN ROU SVK HRV BGR UKR TUR'],
  ['G – britská', 'GBR IRL MLT CYP SGP MYS'],
  ['A/B – americká', 'USA CAN MEX JPN'],
  ['I – australská a čínská', 'AUS NZL CHN ARG'],
  ['J – švýcarská', 'CHE'], ['L – italská', 'ITA'], ['K – dánská', 'DNK'], ['H – izraelská', 'ISR'], ['N – brazilská', 'BRA'],
  ['D/M – indická a jihoafrická', 'IND ZAF'],
];
const MAJI_I_JINOU = { ITA: ['C/E/F'], DNK: ['C/E/F'], CHE: ['C/E/F'], ISR: ['C/E/F', 'D/M'], BRA: ['C/E/F'], IND: ['C/E/F'], ZAF: ['C/E/F', 'N'], CHN: ['C/E/F', 'A/B'], ARG: ['C/E/F'],
  // staré zásuvky typu D/M (z Británie) se v britských zemích ještě najdou
  GBR: ['D/M'], IRL: ['D/M'], MLT: ['D/M'], CYP: ['D/M'], SGP: ['D/M'], MYS: ['D/M'] };
// Zásuvky, které na obrázku vypadají skoro stejně, nedávat do jedné otázky (tři dírky do trojúhelníku, šikmé štěrbiny).
const PODOBNE_ZASUVKY = { J: 'trojuhelnik', N: 'trojuhelnik', 'D/M': 'trojuhelnik', I: 'sikme', H: 'sikme' };
const podobneZasuvky = (a, b) => a === b || (!!PODOBNE_ZASUVKY[a] && PODOBNE_ZASUVKY[a] === PODOBNE_ZASUVKY[b]);
const POPIS_ZASUVKY = { 'C/E/F': 'dvě kulaté dírky', G: 'tři hranaté dírky', 'A/B': 'dvě ploché štěrbiny a kulatá dírka', I: 'dvě šikmé štěrbiny a jedna svislá', H: 'tři štěrbiny do tvaru Y',
  J: 'tři kulaté dírky do trojúhelníku', N: 'tři kulaté dírky do trojúhelníku', L: 'tři kulaté dírky v řadě', K: 'dvě kulaté dírky a půlkulatá pod nimi', 'D/M': 'tři velké kulaté dírky' };
// Do britské, americké a australské zásuvky česká zástrčka nevleze. Do ostatních často jde aspoň plochá zástrčka od nabíječky.
const BEZ_REDUKCE_NE = ['G', 'A/B', 'I'];
export function otazkyZasuvky(info, obrazek, n = 8) {
  const kod = (typ) => typ.split(' – ')[0];
  const sady = ZASUVKY_KVIZ.map(([typ, ids]) => [typ, ids.split(' ').filter((id) => info[id]?.name)]).filter(([, ids]) => ids.length);
  const obr = (typ) => { const svg = obrazek?.(typ); return svg ? h('span', { role: 'img', 'aria-label': `Zásuvka: ${POPIS_ZASUVKY[kod(typ)] || typ}` }, svg) : null; };
  const pro = (typ) => { const k = kod(typ); return k === 'C/E/F' ? 'Tahle zásuvka je stejná jako u nás (typ C/E/F).' : `Tahle zásuvka je typ ${k} – ${typ.split(' – ')[1]}.`; };
  const redukce = (typ) => (kod(typ) === 'C/E/F' ? '' : BEZ_REDUKCE_NE.includes(kod(typ)) ? ' Česká zástrčka do ní nevleze – je potřeba redukce.'
    : ' Plochá zástrčka od nabíječky do ní často pasuje, velká zástrčka od spotřebičů ne – na cestu se hodí redukce.');
  const priklady = (ids, prvni) => [prvni, ...zamichej(ids.filter((x) => x !== prvni))].slice(0, 4).map((id) => info[id].name).join(', ');
  const otazky = [];
  // Hlavně obrázek → stát: jeden stát s touhle zásuvkou a tři s jinými (každý z jiného druhu).
  for (const [typ, ids] of zamichej(sady)) {
    if (otazky.length >= n - 2) break;
    const spravny = zamichej(ids)[0];
    const navnady = [];
    for (const [, jIds] of zamichej(sady.filter(([t]) => !podobneZasuvky(kod(t), kod(typ))))) {
      if (navnady.length === 3) break;
      const mozne = jIds.filter((id) => !(MAJI_I_JINOU[id] || []).includes(kod(typ)));
      if (mozne.length) navnady.push(zamichej(mozne)[0]);
    }
    const o = obr(typ);
    if (!o || navnady.length < 3) continue;
    otazky.push({ q: '🔌 Ve které zemi mají takovouhle zásuvku?', a: info[spravny].name, moznosti: zamichej([spravny, ...navnady].map((id) => info[id].name)), obrazek: o, typ,
      vysvetleni: `${pro(typ)} Mají ji třeba: ${priklady(ids, spravny)}.${redukce(typ)}` });
  }
  // A pro nejmenší: je to stejná zásuvka, jakou máme doma? Jednou ano, jednou ne.
  const nase = sady.find(([t]) => kod(t) === 'C/E/F');
  const cizi = zamichej(sady.filter(([t]) => kod(t) !== 'C/E/F'))[0];
  for (const [typ, ids] of zamichej([nase, cizi].filter(Boolean))) {
    const o = obr(typ);
    if (!o) continue;
    const stejna = kod(typ) === 'C/E/F';
    otazky.push({ q: '🔌 Je to stejná zásuvka, jakou máme doma v Česku?', a: stejna ? '✅ Ano, stejná' : '❌ Ne, jiná', moznosti: ['✅ Ano, stejná', '❌ Ne, jiná'], obrazek: o, typ,
      vysvetleni: `${stejna ? 'Ano!' : 'Ne.'} ${pro(typ)} Mají ji třeba: ${priklady(ids, zamichej(ids)[0])}.${redukce(typ)}` });
  }
  return zamichej(otazky);
}

// ------------------------------------------------------------------ Co bylo dřív? (E039) – dvojice událostí, dál od sebe aspoň 30 let
// [událost, rok (záporný = před naším letopočtem), „asi“ – rok je přibližný]
const UDALOSTI_DRIVE = [
  ['Egypťané postavili Velkou pyramidu v Gíze', -2560, true],
  ['Ve starověkém Řecku se konaly první olympijské hry', -776, true],
  ['Sopka Vesuv zasypala Pompeje', 79],
  ['Kníže Bořivoj založil Pražský hrad', 880, true],
  ['Karel IV. založil v Praze univerzitu', 1348],
  ['Začala stavba Karlova mostu', 1357],
  ['V Kostnici upálili mistra Jana Husa', 1415],
  ['Gutenberg vymyslel v Evropě knihtisk s pohyblivými písmeny', 1450, true],
  ['Kolumbus doplul do Ameriky', 1492],
  ['Bitva na Bílé hoře', 1620],
  ['Jan Amos Komenský vydal obrázkovou učebnici Orbis pictus', 1658],
  ['Napoleon vyhrál bitvu u Slavkova', 1805],
  ['Do Prahy přijel první parní vlak', 1845],
  ['Poprvé otevřeli Národní divadlo', 1881],
  ['V Paříži dostavěli Eiffelovu věž', 1889],
  ['Bratři Wrightové poprvé vzlétli letadlem', 1903],
  ['Potopil se Titanic', 1912],
  ['Vzniklo Československo', 1918],
  ['Skončila druhá světová válka', 1945],
  ['Jurij Gagarin letěl jako první člověk do vesmíru', 1961],
  ['Lidé poprvé přistáli na Měsíci', 1969],
  ['Vladimír Remek letěl do vesmíru', 1978],
  ['Sametová revoluce', 1989],
  ['Vzniklo samostatné Česko', 1993],
  ['Čeští hokejisté vyhráli olympiádu v Naganu', 1998],
  ['Česko vstoupilo do Evropské unie', 2004],
  ['Podle pověsti založili Řím', -753, true],
  ['Marco Polo vyrazil z Benátek do Číny', 1271],
  ['Magalhãesova výprava jako první obeplula svět', 1522],
  ['Bell vynalezl telefon', 1876],
  ['Edison předvedl žárovku', 1879],
  ['Karl Benz si nechal patentovat první automobil s benzinovým motorem', 1886],
  ['Amundsen jako první stanul na jižním pólu', 1911],
  ['Vypustili první družici Sputnik', 1957],
  ['Web (World Wide Web) se otevřel lidem po celém světě', 1991],
  ['Astronauti Artemis II po 53 letech zase obletěli Měsíc', 2026],
];
const rokText = ([, rok, asi]) => `${asi ? 'asi ' : ''}${rok < 0 ? `${-rok} před naším letopočtem` : `v roce ${rok}`}`;
export function otazkyDrive(n = 10) {
  const otazky = [];
  for (let pokus = 0; otazky.length < n && pokus < 300; pokus += 1) {
    const [a, b] = zamichej(UDALOSTI_DRIVE).slice(0, 2);
    if (Math.abs(a[1] - b[1]) < 30 || otazky.some((o) => o.moznosti.includes(a[0]) && o.moznosti.includes(b[0]))) continue;
    const drive = a[1] < b[1] ? a : b;
    const pozdeji = drive === a ? b : a;
    otazky.push({ q: '⏳ Co se stalo dřív?', a: drive[0], moznosti: [a[0], b[0]],
      vysvetleni: `${drive[0]} – ${rokText(drive)}. ${pozdeji[0]} – ${rokText(pozdeji)}.` });
  }
  return otazky;
}

// ------------------------------------------------------------------ Seřaď události (D046): čtyři události seřadit klepáním
// od nejstarší po nejnovější (bez tažení – jde to prstem i klávesnicí). Každé dvě události jsou aspoň 40 let od sebe.
export function seradUdalosti({ kol = 5, onKonec } = {}) {
  const g = ++generace;
  let kolo = 0;
  let body = 0;
  const hrajKolo = () => {
    if (g !== generace) return;
    if (kolo >= kol) {
      const max = kol * 4;
      const hvezdy = body >= max * 0.9 ? 3 : body >= max * 0.6 ? 2 : body > 0 ? 1 : 0;
      if (hvezdy === 3) oslava();
      obrazovka('📅 Seřaď události', h('p', { class: 'kvizy3-vysledek' }, `${'★'.repeat(hvezdy)}${'☆'.repeat(3 - hvezdy)}`),
        h('p', {}, `${body} z ${max} událostí na správném místě.`),
        h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-start', onclick: () => seradUdalosti({ kol, onKonec }) }, '↺ Hrát znovu')));
      onKonec?.(body, max);
      return;
    }
    let vyber = [];
    for (let pokus = 0; pokus < 200 && vyber.length < 4; pokus += 1) {
      vyber = [];
      for (const u of zamichej(UDALOSTI_DRIVE)) if (vyber.length < 4 && vyber.every((x) => Math.abs(x[1] - u[1]) >= 40)) vyber.push(u);
    }
    const spravne = [...vyber].sort((a, b) => a[1] - b[1]);
    if (window.globus) window.globus.posledniSerazeni = { udalosti: vyber.map((u) => ({ text: u[0], rok: u[1] })) };
    const poradi = [];
    const zprava = h('p', { class: 'kviz-zprava', 'aria-live': 'polite' }, 'Klepni na události od nejstarší po nejnovější.');
    const osa = h('ol', { class: 'serad-osa' });
    const dalsi = h('div', { class: 'kviz-tlacitka' });
    const znovu = h('button', { type: 'button', class: 'tlacitko-sekundarni' }, '↺ Vybrat znovu');
    const karty = vyber.map((u) => h('button', { type: 'button', class: 'kviz-moznost serad-karta', 'data-udalost': u[0] }, u[0]));
    const vyhodnot = () => {
      const ok = poradi.filter((u, i) => u === spravne[i]).length;
      body += ok;
      zvuk(ok === 4 ? 'ok' : 'chyba');
      if (ok === 4) oslava();
      znovu.hidden = true;
      osa.replaceChildren(...spravne.map((u, i) => h('li', { class: poradi[i] === u ? 'ok' : 'spatne' }, `${poradi[i] === u ? '✅' : '❌'} ${u[0]} – ${rokText(u)}`)));
      zprava.textContent = ok === 4 ? '🎉 Přesně tak! Všechny čtyři jsou na svém místě.' : `${ok} ze 4 na správném místě. Takhle jdou za sebou:`;
      ctiSam(zprava.textContent);
      kolo += 1;
      const tl = h('button', { type: 'button', class: 'tlacitko-start', onclick: hrajKolo }, kolo >= kol ? 'Výsledek ▶' : 'Další kolo ▶');
      dalsi.replaceChildren(tl);
      tl.focus({ preventScroll: true });
    };
    karty.forEach((k, i) => k.addEventListener('click', () => {
      if (poradi.length >= 4 || k.disabled) return;
      poradi.push(vyber[i]);
      k.disabled = true;
      k.dataset.poradi = String(poradi.length);
      osa.append(h('li', {}, vyber[i][0]));
      if (poradi.length === 4) vyhodnot();
    }));
    znovu.addEventListener('click', () => {
      if (poradi.length >= 4) return;
      poradi.length = 0;
      osa.replaceChildren();
      for (const k of karty) { k.disabled = false; delete k.dataset.poradi; }
    });
    obrazovka('📅 Seřaď události', h('p', { class: 'nadtitul' }, `Kolo ${kolo + 1} z ${kol} · ★ ${body}`),
      h('div', { class: 'kviz-moznosti serad-karty' }, ...karty), zprava, osa, h('div', { class: 'kviz-tlacitka' }, znovu), dalsi);
    ctiSam('Seřaď události od nejstarší po nejnovější.');
  };
  hrajKolo();
}

// ------------------------------------------------------------------ Dinosauři (D051): ve kterém období žil a kde ho našli.
// [jméno, období (trias/jura/křída), asi před kolika miliony let, stát nálezu, poznámka]
const DINOSAURI_KVIZ = [
  ['Tyrannosaurus rex', 'křída', 67, 'USA', 'Byl to jeden z největších masožravců všech dob.', 'Kanada'],
  ['Triceratops', 'křída', 67, 'USA', 'Měl tři rohy a velký kostěný límec.', 'Kanada'],
  ['Velociraptor', 'křída', 73, 'Mongolsko', 'Byl velký asi jako krocan a měl peří.'],
  ['Spinosaurus', 'křída', 96, 'Egypt', 'Měl na zádech plachtu a lovil ryby.'],
  ['Argentinosaurus', 'křída', 94, 'Argentina', 'Patří k největším zvířatům, která kdy chodila po souši.'],
  ['Iguanodon', 'křída', 125, 'Belgie', 'V belgickém uhelném dole našli kostry 38 iguanodonů najednou.', 'Německo'],
  ['Parasaurolophus', 'křída', 75, 'Kanada', 'Dutým hřebenem na hlavě prý troubil jako na trubku.', 'USA'],
  ['Ankylosaurus', 'křída', 67, 'USA', 'Měl pancíř a na konci ocasu kostěný palcát.', 'Kanada'],
  ['Burianosaurus', 'křída', 94, 'Česko', 'První pojmenovaný dinosaurus z Česka – našli ho u Kutné Hory.'],
  ['Stegosaurus', 'jura', 152, 'USA', 'Na zádech měl velké kostěné desky.'],
  ['Brachiosaurus', 'jura', 154, 'USA', 'Krk měl tak dlouhý, že by nahlédl do okna ve třetím patře.'],
  ['Diplodocus', 'jura', 153, 'USA', 'Byl dlouhý kolem 25 metrů – hlavně díky dlouhému krku a ocasu.'],
  ['Archaeopteryx', 'jura', 150, 'Německo', 'Napůl dinosaurus, napůl pták – měl peří i zuby.'],
  ['Plateosaurus', 'trias', 210, 'Německo', 'Jeden z prvních velkých býložravých dinosaurů.'],
  ['Coelophysis', 'trias', 210, 'USA', 'Malý a rychlý lovec – jeden z nejstarších známých dinosaurů.'],
];
const OBDOBI_DINO = { trias: 'trias (začátek doby dinosaurů)', jura: 'jura', 'křída': 'křída (konec doby dinosaurů)' };
export function otazkyDinosauri(n = 10) {
  const staty = [...new Set(DINOSAURI_KVIZ.map((d) => d[3]))];
  return zamichej(DINOSAURI_KVIZ).slice(0, n).map(([jmeno, obdobi, mil, stat, pozn, taky], i) => {
    const vysvetleni = `${jmeno} žil ${obdobi === 'křída' ? 've křídě' : obdobi === 'jura' ? 'v juře' : 'v triasu'}, asi před ${mil} miliony let. Našli ho: ${stat}${taky ? ` (a také ${taky})` : ''}. ${pozn}`;
    return i % 2 === 0
      ? { q: `🦖 Ve kterém období žil ${jmeno}?`, a: OBDOBI_DINO[obdobi], moznosti: Object.values(OBDOBI_DINO), vysvetleni }
      : { q: `🦴 Ve kterém dnešním státě našli dinosaura ${jmeno}?`, a: stat, moznosti: tri(staty.filter((x) => x !== taky), stat), vysvetleni };
  });
}

// ------------------------------------------------------------------ Komu patřilo území? (D047) – z map minulosti
// (data/dejiny_staty.json: pro každý dnešní stát a rok, které státy z minulosti tu ležely a jak velkou částí).
// Jen jednoznačné případy: aspoň 60 % území a jiný stát než ten dnešní. Možnosti jsou státy ze stejného roku.
const STATY_RISE = ['CZE', 'SVK', 'POL', 'DEU', 'AUT', 'HUN', 'FRA', 'ITA', 'ESP', 'PRT', 'GBR', 'GRC', 'TUR', 'EGY', 'RUS', 'CHN', 'JPN', 'IND', 'IRN', 'MEX', 'PER', 'USA', 'BRA', 'MNG'];
export function otazkyRise(info, dejiny, n = 8) {
  if (!dejiny?.staty || !dejiny?.roky) return [];
  const kandidati = [];
  for (const id of STATY_RISE) {
    const s = info[id];
    const radky = dejiny.staty[id];
    if (!s || !radky) continue;
    radky.forEach((r, i) => {
      const [nazev, podil] = r?.[0] || [];
      if (!nazev || podil < 60 || /^[a-zěščřžýáíéúůďťň]/.test(nazev) || /Dělení|dějiny/.test(nazev) || nazev === s.name) return;
      kandidati.push({ id, s, i, nazev, podil });
    });
  }
  const otazky = [];
  for (const k of zamichej(kandidati)) {
    if (otazky.length >= n) break;
    if (otazky.some((o) => o.id === k.id)) continue; // každý stát jen jednou
    const rok = dejiny.roky[k.i];
    // Návnady: nejdřív státy ze stejného roku u známých zemí, jinak jen české názvy říší a království (ne nepřeložené).
    const zRoku = (ids) => [...new Set(ids.map((x) => dejiny.staty[x]?.[k.i]?.[0]?.[0]).filter((x) => x && x !== k.nazev && !/Dělení|dějiny/.test(x) && /^[A-ZČŘŠŽÚÁÍÉ]/.test(x)))];
    let jine = zRoku(STATY_RISE.filter((x) => x !== k.id));
    if (jine.length < 3) {
      jine = [...new Set([...jine, ...zRoku(Object.keys(dejiny.staty)).filter((x) => /říše|království|císařství|sultanát|chalífát|republika|kaganát|monarchie|impérium|knížectví|ovci$|ové$/.test(x))])];
    }
    if (jine.length < 3) continue;
    otazky.push({ id: k.id, q: `🕰️ Komu patřila většina území dnešního státu ${k.s.name} v roce ${rok}?`, a: k.nazev, moznosti: tri(jine, k.nazev),
      vysvetleni: `V roce ${rok} ležel na území dnešního státu ${k.s.name} hlavně stát ${k.nazev} – asi na ${k.podil} % jeho území. Podívej se v Mapách minulosti!` });
  }
  return otazky;
}

// ------------------------------------------------------------------ Polokoule (D036 – lehčí kvíz o souřadnicích)
// Hlavní města daleko od rovníku / nultého poledníku, ať je odpověď jasná: severní, nebo jižní polokoule?
// Východní, nebo západní? A které ze dvou měst leží blíž rovníku?
const SEVER = '⬆️ Severní polokoule';
const JIH = '⬇️ Jižní polokoule';
const VYCHOD = '➡️ Východní polokoule';
const ZAPAD = '⬅️ Západní polokoule';
const odRovniku = (lat) => `asi ${Math.round(Math.abs(lat))}° ${lat > 0 ? 'severně' : 'jižně'} od rovníku`;
export function otazkyPolokoule(info, mesta, n = 10) {
  const hl = zamichej((mesta?.features || []).filter((f) => f.properties.typ === 'hl' && info[f.properties.id]?.stat))
    .map((f) => ({ f, s: info[f.properties.id], lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] }));
  const pouzite = new Set();
  const vezmi = (podminka) => { const x = hl.find((m) => !pouzite.has(m.f.properties.id) && podminka(m)); if (x) pouzite.add(x.f.properties.id); return x; };
  const otazky = [];
  for (let i = 0; i < Math.ceil(n * 0.4); i += 1) {
    const m = vezmi((x) => Math.abs(x.lat) >= 10 && (i % 2 ? x.lat < 0 : x.lat > 0));
    if (!m) continue;
    otazky.push({ q: `🧭 Na které polokouli leží ${m.f.properties.name} (${m.s.name})?`, a: m.lat > 0 ? SEVER : JIH, moznosti: [SEVER, JIH], stat: m.s,
      vysvetleni: `${m.f.properties.name} leží ${odRovniku(m.lat)} – na ${m.lat > 0 ? 'severní' : 'jižní'} polokouli. Rovník dělí Zemi na severní a jižní půlku.` });
  }
  for (let i = 0; i < Math.ceil(n * 0.3); i += 1) {
    const m = vezmi((x) => Math.abs(x.lon) >= 12 && Math.abs(x.lon) <= 168 && (i % 2 ? x.lon < 0 : x.lon > 0));
    if (!m) continue;
    otazky.push({ q: `🌐 Leží ${m.f.properties.name} (${m.s.name}) na východní, nebo západní polokouli?`, a: m.lon > 0 ? VYCHOD : ZAPAD, moznosti: [VYCHOD, ZAPAD], stat: m.s,
      vysvetleni: `${m.f.properties.name} leží asi ${Math.round(Math.abs(m.lon))}° ${m.lon > 0 ? 'východně' : 'západně'} od nultého poledníku, který vede přes Greenwich v Londýně.` });
  }
  while (otazky.length < n) {
    const a = vezmi(() => true);
    const b = a && vezmi((x) => Math.abs(Math.abs(x.lat) - Math.abs(a.lat)) >= 15);
    if (!a || !b) break;
    const blizsi = Math.abs(a.lat) < Math.abs(b.lat) ? a : b;
    const dal = blizsi === a ? b : a;
    otazky.push({ q: '☀️ Které město leží blíž rovníku?', a: blizsi.f.properties.name, moznosti: zamichej([a.f.properties.name, b.f.properties.name]),
      vysvetleni: `${blizsi.f.properties.name} (${blizsi.s.name}) leží ${odRovniku(blizsi.lat)}, ${dal.f.properties.name} (${dal.s.name}) ${odRovniku(dal.lat)}.` });
  }
  return zamichej(otazky).slice(0, n);
}

// ------------------------------------------------------------------ Poznáš planetu podle povrchu? (I076, D049)
// Mapy povrchu z režimu Planety (assets/planety/male, 1024 × 512) zabalené do otáčející se kuličky.
const POVRCHY = [
  ['merkur', 'Merkur', 'Šedý a plný kráterů skoro jako Měsíc – nejmenší planeta a nejblíž Slunci.'],
  ['mars', 'Mars', 'Rezavě červený kvůli prachu plnému rzi. Je na něm největší sopka Sluneční soustavy – Olympus Mons.'],
  ['zeme', 'Země', 'Modrá od oceánů, se zelenou a hnědou pevninou a bílými ledovci. Jediná planeta, kde víme o životě.'],
  ['mesic', 'Měsíc', 'Šedý, s tmavými skvrnami – to jsou „moře“ ze ztuhlé lávy. Není to planeta, ale měsíc naší Země.'],
  ['jupiter', 'Jupiter', 'Největší planeta – pruhy mraků a Velká rudá skvrna, obří bouře větší než Země.'],
  ['saturn', 'Saturn', 'Žlutohnědé pruhy mraků. Kolem Saturnu jsou nádherné prstence z ledu a kamení.'],
  ['uran', 'Uran', 'Světle modrozelený a skoro bez skvrn – ledový obr, který obíhá Slunce vleže na boku.'],
  ['neptun', 'Neptun', 'Modrozelený jako Uran, jen o kousek modřejší – nejvzdálenější planeta, kde foukají nejrychlejší větry ve Sluneční soustavě.'],
  ['slunce', 'Slunce', 'Žhavá koule plynu – naše hvězda, ne planeta. Všechny planety obíhají kolem ní.'],
];
export function otazkyPovrchPlanet(n = 8) {
  const nazvy = POVRCHY.map((p) => p[1]);
  return zamichej(POVRCHY).slice(0, n).map(([id, nazev, text]) => ({
    q: '🪐 Které vesmírné těleso to je?', a: nazev, moznosti: tri(nazvy, nazev),
    obrazek: h('span', { class: 'planeta-kulicka', role: 'img', 'aria-label': 'Povrch vesmírného tělesa', style: `background-image:url(assets/planety/male/${id}.webp)` }),
    vysvetleni: text,
  }));
}

// ------------------------------------------------------------------ Jak se zdraví ve světě? (D052) – pozdrav → jazyk
// Jen jazyky s vlastním pozdravem (Dobar dan mají chorvatština i bosenština, Hej švédština i dánština – ty se neptají).
export function otazkyPozdravy(n = 10) {
  const vsechny = Object.entries(POZDRAVY).filter(([jazyk]) => /^[a-zěščřžýáíéúůďťň]/.test(jazyk));
  const kolikrat = new Map();
  for (const [, [pozdrav]] of vsechny) kolikrat.set(pozdrav, (kolikrat.get(pozdrav) || 0) + 1);
  const jedinecne = vsechny.filter(([, [pozdrav]]) => kolikrat.get(pozdrav) === 1);
  const jazyky = jedinecne.map(([j]) => j);
  return zamichej(jedinecne).slice(0, n).map(([jazyk, [pozdrav, prepis, kod, mluvi]]) => ({
    q: '👋 Ve kterém jazyce se takhle zdraví?', a: jazyk, moznosti: tri(jazyky, jazyk),
    obrazek: h('p', { class: 'ukazka-pisma velka pozdrav-ukazka' }, h('span', { lang: kod }, pozdrav), prepis ? h('small', {}, ` (čti: ${prepis})`) : null),
    vysvetleni: `„${pozdrav}“${prepis ? ` (čti ${prepis})` : ''} – takhle se zdraví ${mluvi}.`,
  }));
}

// ------------------------------------------------------------------ Kam letí letadlo? (E023) – světové strany a vzdálenosti
// Od Prahy, nebo od domova z deníku. Směr „na mapě“ (loxodroma) – na vzdálenost do 3 500 km skoro stejný jako na glóbu
// a dětem srozumitelný. Ptá se jen na města, která leží jasně v jednom směru (nejvýš 12° od něj) a jasně v jednom pásmu.
const SMERY_LET = [['⬆️ sever', 0], ['↗️ severovýchod', 45], ['➡️ východ', 90], ['↘️ jihovýchod', 135], ['⬇️ jih', 180], ['↙️ jihozápad', 225], ['⬅️ západ', 270], ['↖️ severozápad', 315]];
const PASMA_LET = [[0, 500, 'do 500 km'], [500, 1000, '500 až 1 000 km'], [1000, 2000, '1 000 až 2 000 km'], [2000, Infinity, 'přes 2 000 km']];
const radLet = (x) => (x * Math.PI) / 180;
const odchylkaUhlu = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
function smerNaMape([l1, f1], [l2, f2]) {
  let dl = radLet(l2 - l1);
  if (Math.abs(dl) > Math.PI) dl -= Math.sign(dl) * 2 * Math.PI;
  const dpsi = Math.log(Math.tan(Math.PI / 4 + radLet(f2) / 2) / Math.tan(Math.PI / 4 + radLet(f1) / 2));
  return ((Math.atan2(dl, dpsi) * 180) / Math.PI + 360) % 360;
}
function kmLet([l1, f1], [l2, f2]) {
  const a = Math.sin(radLet(f2 - f1) / 2) ** 2 + Math.cos(radLet(f1)) * Math.cos(radLet(f2)) * Math.sin(radLet(l2 - l1) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(a));
}
export function otazkyLetadlo(info, mesta, domov = null, n = 10) {
  const odkud = domov?.bod ? domov.bod : [14.4214, 50.0875];
  const od = domov?.bod ? 'od tvého domova' : 'od Prahy';
  const z = domov?.bod ? 'z domova' : 'z Prahy';
  const cislo = new Intl.NumberFormat('cs-CZ');
  const kolem = (km) => cislo.format(Math.round(km / 100) * 100);
  const mesto = (f) => {
    const s = smerNaMape(odkud, f.geometry.coordinates);
    const smer = SMERY_LET.reduce((m, x) => (odchylkaUhlu(s, x[1]) < odchylkaUhlu(s, m[1]) ? x : m));
    return { jmeno: f.properties.name, stat: info[f.properties.id], km: kmLet(odkud, f.geometry.coordinates), s, smer };
  };
  const vse = (mesta?.features || []).filter((f) => f.properties.typ === 'hl' && info[f.properties.id]?.stat).map(mesto).filter((m) => m.km >= 300 && m.km <= 3500);
  const jasne = zamichej(vse.filter((m) => odchylkaUhlu(m.s, m.smer[1]) <= 12));
  const pouzite = new Set();
  const vezmi = (podminka = () => true) => { const m = jasne.find((x) => !pouzite.has(x.jmeno) && podminka(x)); if (m) pouzite.add(m.jmeno); return m; };
  const kde = (m) => `${m.jmeno} (${m.stat.name}) leží ${od} na ${m.smer[0].split(' ')[1]} – asi ${kolem(m.km)} km vzdušnou čarou.`;
  const otazky = [];
  // ✈️ Kam doletí? Návnady: jiný směr (aspoň o 90°), nebo stejný směr, ale aspoň dvakrát dál či blíž.
  for (let i = 0; i < 4; i += 1) {
    const m = vezmi();
    if (!m) break;
    const navnady = zamichej(vse.filter((x) => x.jmeno !== m.jmeno && (odchylkaUhlu(x.s, m.s) >= 90 || Math.max(x.km / m.km, m.km / x.km) >= 2))).slice(0, 3).map((x) => x.jmeno);
    if (navnady.length < 3) continue;
    otazky.push({ q: `✈️ Letadlo letí ${z} pořád na ${m.smer[0].split(' ')[1]} asi ${kolem(m.km)} km. Kam doletí?`, a: m.jmeno, moznosti: zamichej([m.jmeno, ...navnady]), stat: m.stat, vysvetleni: kde(m) });
  }
  // 🧭 Kterým směrem? Návnady jen ze směrů aspoň o 90° jinak – žádný „skoro správně“.
  for (let i = 0; i < 3; i += 1) {
    const m = vezmi();
    if (!m) break;
    const jine = zamichej(SMERY_LET.filter((x) => odchylkaUhlu(x[1], m.smer[1]) >= 90)).slice(0, 3).map((x) => x[0]);
    otazky.push({ q: `🧭 Kterým směrem ${od} leží ${m.jmeno} (${m.stat.name})?`, a: m.smer[0], moznosti: zamichej([m.smer[0], ...jine]), stat: m.stat, vysvetleni: kde(m) });
  }
  // 📏 Jak daleko? Jen města uvnitř pásma (aspoň o 15 % od jeho okrajů).
  for (let i = 0; otazky.length < n && i < 6; i += 1) {
    const m = vezmi((x) => PASMA_LET.some(([odKm, doKm]) => x.km >= odKm * 1.15 && x.km <= doKm * 0.85));
    if (!m) break;
    const pasmo = PASMA_LET.find(([odKm, doKm]) => m.km >= odKm && m.km < doKm)[2];
    otazky.push({ q: `📏 Jak daleko ${od} leží ${m.jmeno} (${m.stat.name}) vzdušnou čarou?`, a: pasmo, moznosti: PASMA_LET.map((x) => x[2]), stat: m.stat, vysvetleni: kde(m) });
  }
  return zamichej(otazky).slice(0, n);
}

// ------------------------------------------------------------------ Slavní Češi (D045): kde se narodili a čím jsou slavní
/** osobnosti: data/osobnosti.json (místa narození, u každého seznam lidí). Střídá „Kde se narodil…?“ a „O kom je řeč?“. */
export function otazkySlavniCesi(osobnosti, n = 10) {
  const lidi = (osobnosti?.features || []).flatMap((f) => {
    let seznam = f.properties.lidi;
    if (!Array.isArray(seznam)) { try { seznam = JSON.parse(seznam || '[]'); } catch { seznam = []; } }
    return seznam.map((c) => ({ ...c, misto: f.properties.misto }));
  });
  if (lidi.length < 4) return [];
  const mista = [...new Set(lidi.map((c) => c.misto))];
  const roky = (c) => (c.zem ? `${c.nar}–${c.zem}` : `nar. ${c.nar}`);
  return zamichej(lidi).slice(0, n).map((c, i) => (i % 2
    ? {
      q: `${c.ik || '⭐'} O kom je řeč? ${c.cim}`, a: c.n,
      moznosti: zamichej([c.n, ...zamichej(lidi.filter((x) => x.n !== c.n)).slice(0, 3).map((x) => x.n)]),
      vysvetleni: `${c.n} (${roky(c)}) – rodné místo: ${c.misto}.`,
    }
    : {
      q: `${c.ik || '⭐'} Kde se ${/á$/.test(c.n) ? 'narodila' : 'narodil'} ${c.n}?`, a: c.misto,
      moznosti: zamichej([c.misto, ...zamichej(mista.filter((x) => x !== c.misto)).slice(0, 3)]), vysvetleni: c.cim,
    }));
}

/** d: { info, jizda, cesko (data Česka – kvízy o krajích), krajeObsah, hrady, osobnosti } ; api: { onOdpoved, onKonec(klic, body, z) } */
// Které rychlé kvízy dítě hrálo a kdy (D100) – po kvízu se doporučí ten, který ještě nehrálo nebo nehrálo nejdéle.
const KLIC_HRANE = 'globus-rychle-kvizy';
const hraneKvizy = () => { try { return JSON.parse(localStorage.getItem(KLIC_HRANE) || '{}') || {}; } catch { return {}; } };
export function doporucKviz(krome) {
  const hrane = hraneKvizy();
  const jine = Object.keys(RYCHLE_KVIZY).filter((k) => k !== krome);
  const nehrane = jine.filter((k) => !hrane[k]);
  if (nehrane.length) return zamichej(nehrane)[0];
  return jine.sort((a, b) => String(hrane[a]).localeCompare(String(hrane[b])))[0] || null;
}

// api.tyden: kvíz týdne (D072) – otázky ze semínka týdne a výsledek do tabulky týdne; api.tabulka() ji znovu ukáže.
export function otevriRychlyKviz(klic, d, api = {}) {
  const [nazevKvizu, gen] = RYCHLE_KVIZY[klic];
  const t = api.tyden;
  const nazev = t ? `📅 Kvíz týdne: ${nazevKvizu}` : nazevKvizu;
  try { localStorage.setItem(KLIC_HRANE, JSON.stringify({ ...hraneKvizy(), [klic]: new Date().toISOString().slice(0, 10) })); } catch { /* plné úložiště – doporučení jen nebude přesné */ }
  const doporuc = () => { const k = api.spustJiny && doporucKviz(klic); return k ? [k, RYCHLE_KVIZY[k][0]] : null; };
  const konec = (b, z) => {
    if (t) {
      const v = zapisKvizTydne(t, b, z);
      okno?.querySelector('.nastroj-obsah')?.append(
        h('p', { class: 'kviz-tydne-vysledek' }, v.pokusy === 1 ? `📅 Zapsáno do kvízu týdne: ${v.body} z ${v.z}.`
          : v.rekord ? `🏆 Lepší než minule! Nejlepší výsledek týdne: ${v.body} z ${v.z}.` : `📅 Nejlepší výsledek týdne zůstává ${v.body} z ${v.z}.`),
        api.tabulka ? h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-sekundarni kviz-tydne-tabulka-tl', onclick: () => api.tabulka() }, '🏆 Tabulka týdne')) : '');
    }
    api.onKonec?.(klic, b, z, nazevKvizu);
  };
  const spust = () => {
    const otazky = t ? sadaSeSeminkem(gen, d, `kviz-tydne:${t.tyden}`) : gen(d);
    if (window.globus) window.globus.posledniRychlaSada = { klic, otazky };
    hrajSadu(nazev, otazky, { onOdpoved: api.onOdpoved, onKonec: konec, znovu: spust, doporuc, zkus: (k) => api.spustJiny?.(k), ukazBod: api.ukazBod && ((bod) => api.ukazBod(bod, klic)) });
  };
  spust();
}

// ------------------------------------------------------------------ otázka na tabuli (J095, J023, J094)
// Pro třídu u interaktivní tabule nebo projektoru: velká otázka s možnostmi A–D a odpočtem. Odpověď se ukáže až po
// odpočtu nebo na klepnutí, takže odpovídá třída nahlas – učitel vyvolává sám, žádná jména žáků se nikam nezapisují.
// Mezerník nebo Enter: ukázat odpověď → další otázka (tabule s klávesnicí nebo prezentérem).
const TEMATA_TABULE = ['svetadily', 'meny', 'hory', 'sousede', 'pravdaLez', 'vicNezCesko', 'more', 'symboly', 'pouste', 'rekyStaty',
  'objevitele', 'drive', 'pozdravy', 'polokoule', 'obyvatele', 'krajTvar', 'horyCeska', 'rekyMest', 'krajinyZivot', 'zvykySveta'];
const ODPOCTY = [[10, '10 s'], [20, '20 s'], [30, '30 s'], [0, 'Bez odpočtu']];
let odpocetTabule = 20;
let tymyTabule = 0; // soutěž týmů (J024): 0 = bez týmů, jinak 2–4
const TYMY = [['🔴', 'Červení', '#ff6b6b'], ['🔵', 'Modří', '#4dabf7'], ['🟢', 'Zelení', '#51cf66'], ['🟡', 'Žlutí', '#fcc419']];
let klavesyTabule = null;
/** Výběr tématu a odpočtu. api.hraj(klic, sekund) načte data kvízu a spustí hrajTabuli. */
export function otevriTabuli(api = {}) {
  ++generace;
  const odpocty = h('div', { class: 'stitky tabule-odpocty', role: 'radiogroup', 'aria-label': 'Odpočet' }, ...ODPOCTY.map(([s, text]) => h('button', {
    type: 'button', class: 'stitek tabule-odpocet', role: 'radio', 'aria-checked': String(s === odpocetTabule), 'data-sekund': String(s),
    onclick: (e) => { odpocetTabule = s; for (const b of odpocty.children) b.setAttribute('aria-checked', String(b === e.currentTarget)); },
  }, text)));
  const tymy = h('div', { class: 'stitky tabule-tymy', role: 'radiogroup', 'aria-label': 'Soutěž týmů' }, ...[[0, 'Bez týmů'], [2, '2 týmy'], [3, '3 týmy'], [4, '4 týmy']].map(([n, text]) => h('button', {
    type: 'button', class: 'stitek tabule-tymy-volba', role: 'radio', 'aria-checked': String(n === tymyTabule), 'data-tymu': String(n),
    onclick: (e) => { tymyTabule = n; for (const b of tymy.children) b.setAttribute('aria-checked', String(b === e.currentTarget)); },
  }, text)));
  obrazovka('📺 Otázka na tabuli',
    h('p', {}, 'Velká otázka pro celou třídu. Odpověď se ukáže po odpočtu nebo na klepnutí – na klávesnici mezerníkem.'),
    h('p', { class: 'tabule-popisek' }, '⏱️ Odpočet'), odpocty,
    h('p', { class: 'tabule-popisek' }, '🏁 Soutěž týmů – po odpovědi přidáte body týmům, které odpověděly správně'), tymy,
    h('p', { class: 'tabule-popisek' }, '📚 Téma'),
    h('div', { class: 'tabule-temata' }, ...TEMATA_TABULE.map((k) => h('button', {
      type: 'button', class: 'tlacitko-sekundarni tabule-tema', 'data-klic': k, onclick: () => api.hraj?.(k, odpocetTabule),
    }, RYCHLE_KVIZY[k][0]))));
}
/** Otázky na tabuli z generátoru rychlého kvízu; sekund = odpočet (0 = bez něj). api: { znovu(), vyber(), tymy? } */
export function hrajTabuli(klic, otazky, sekund, api = {}) {
  const g = ++generace;
  const nazev = `📺 ${RYCHLE_KVIZY[klic]?.[0] || 'Otázka na tabuli'}`;
  let i = 0;
  let akce = null; // co udělá tlačítko a mezerník: ukázat odpověď, nebo další otázku
  let casovac = null;
  // Soutěž týmů (J024): skóre nahoře, po odhalení odpovědi učitel klepne na týmy, které odpověděly správně.
  const pocetTymu = api.tymy ?? tymyTabule;
  const body = Array(pocetTymu).fill(0);
  const skore = h('div', { class: 'tabule-skore', 'aria-live': 'polite' });
  const kresliSkore = () => skore.replaceChildren(...body.map((b, t) => h('span', { class: 'tabule-tym', style: `--barva:${TYMY[t][2]}` }, `${TYMY[t][0]} ${TYMY[t][1]}: ${b}`)));
  const vitezove = () => {
    const max = Math.max(...body);
    const kdo = body.map((b, t) => (b === max ? `${TYMY[t][0]} ${TYMY[t][1]}` : null)).filter(Boolean);
    return kdo.length > 1 ? `🤝 Remíza: ${kdo.join(' a ')} (${max})!` : `🏆 Vyhrávají ${kdo[0]} – ${max} ${max === 1 ? 'bod' : max >= 2 && max <= 4 ? 'body' : 'bodů'}!`;
  };
  const konec = () => {
    akce = null;
    const znovu = h('button', { type: 'button', class: 'tlacitko-start tabule-znovu', onclick: () => api.znovu?.() }, '↺ Nové otázky');
    if (pocetTymu) kresliSkore();
    obrazovka(nazev, h('p', { class: 'kvizy3-vysledek' }, '🎉'), pocetTymu ? h('p', { class: 'tabule-vitez' }, vitezove()) : null, pocetTymu ? skore : null,
      h('p', {}, `${otazky.length === 1 ? 'To byla' : otazky.length >= 2 && otazky.length <= 4 ? 'To byly' : 'To bylo'} ${sTvarem(otazky.length, 'otázka', 'otázky', 'otázek')}. Jak to šlo třídě?`),
      h('div', { class: 'kviz-tlacitka' }, znovu, h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => api.vyber?.() }, '📚 Jiné téma')));
    znovu.focus({ preventScroll: true });
  };
  const ukaz = () => {
    clearInterval(casovac);
    if (g !== generace) return;
    if (i >= otazky.length) { konec(); return; }
    const o = otazky[i];
    const moznosti = h('ol', { class: 'tabule-moznosti' }, ...o.moznosti.map((m, mi) => h('li', { 'data-moznost': String(m) },
      h('span', { class: 'tabule-pismeno', 'aria-hidden': 'true' }, 'ABCDEF'[mi] || String(mi + 1)), String(m))));
    const cas = h('p', { class: 'tabule-cas' });
    const vysvetleni = h('p', { class: 'tabule-vysvetleni', 'aria-live': 'polite' });
    const tlacitko = h('button', { type: 'button', class: 'tlacitko-start tabule-dal', onclick: () => akce?.() }, '👀 Ukázat odpověď');
    const odhal = () => {
      clearInterval(casovac);
      for (const li of moznosti.children) li.classList.toggle('ok', li.dataset.moznost === String(o.a));
      moznosti.classList.add('odhaleno');
      cas.textContent = '';
      vysvetleni.textContent = `✅ ${o.a}${o.vysvetleni ? ` – ${o.vysvetleni}` : ''}`;
      tlacitko.textContent = i + 1 >= otazky.length ? 'Konec ▶' : 'Další otázka ▶';
      akce = () => { i += 1; ukaz(); };
      if (pocetTymu) {
        bodovani.replaceChildren(h('span', { class: 'tabule-popisek' }, 'Kdo odpověděl správně?'), ...body.map((_, t) => h('button', {
          type: 'button', class: 'stitek tabule-bod', 'aria-pressed': 'false', 'data-tym': String(t), style: `--barva:${TYMY[t][2]}`,
          onclick: (e) => {
            const b = e.currentTarget;
            const zap = b.getAttribute('aria-pressed') !== 'true';
            b.setAttribute('aria-pressed', String(zap));
            body[t] += zap ? 1 : -1;
            kresliSkore();
          },
        }, `${TYMY[t][0]} ${TYMY[t][1]} +1`)));
      }
    };
    const bodovani = h('div', { class: 'stitky tabule-bodovani' });
    akce = odhal;
    if (pocetTymu) kresliSkore();
    obrazovka(nazev, pocetTymu ? skore : null, h('p', { class: 'nadtitul' }, `Otázka ${i + 1} z ${otazky.length}`), o.stat ? vlajka(o.stat) : null,
      o.obrazek ? h('div', { class: 'kvizy3-obrazek' }, o.obrazek) : null, h('p', { class: 'tabule-otazka' }, o.q), moznosti, cas,
      h('div', { class: 'kviz-tlacitka' }, tlacitko), vysvetleni, bodovani);
    okno.classList.add('tabule');
    // Fokus na hlavní tlačítko – jinak by mezerník „zmáčkl“ zavírací křížek dialogu.
    tlacitko.focus({ preventScroll: true });
    if (sekund > 0) {
      let zbyva = sekund;
      cas.textContent = `⏱️ ${zbyva}`;
      casovac = setInterval(() => {
        if (g !== generace || !okno?.open) { clearInterval(casovac); return; }
        zbyva -= 1;
        cas.textContent = `⏱️ ${zbyva}`;
        if (zbyva <= 0) odhal();
      }, 1000);
    }
  };
  // Mezerník a Enter mimo tlačítka (třeba po klepnutí do otázky) dělají totéž co hlavní tlačítko.
  if (klavesyTabule) document.removeEventListener('keydown', klavesyTabule);
  klavesyTabule = (e) => {
    if (g !== generace || !okno?.open) { document.removeEventListener('keydown', klavesyTabule); klavesyTabule = null; return; }
    if ((e.key === ' ' || e.key === 'Enter') && !e.target.closest?.('button, input, select, textarea, a')) { e.preventDefault(); akce?.(); }
  };
  document.addEventListener('keydown', klavesyTabule);
  ukaz();
}

// ------------------------------------------------------------------ kvíz týdne (D072, D071)
// Každé pondělí nová sada: kvíz se vybírá podle pořadí týdne (40 týdnů se neopakuje) a otázky se míchají „náhodou
// ze semínka týdne“, takže jsou celý týden stejné pro celou rodinu. Nejlepší výsledek si pamatuje každý profil
// (globus-kviz-tydne) a tabulka týdne je porovná. Bez kvízů závislých na čase nebo na domově (hodiny, den a noc,
// obce kolem domova, letadlo) – ty by se během týdne nebo mezi dětmi lišily.
const KVIZY_TYDNE = ['meny', 'svetadily', 'hory', 'pravdaLez', 'sousede', 'vicNezCesko', 'more', 'krajTvar', 'symboly', 'pozdravy',
  'podobneVlajky', 'horyCeska', 'pohadky', 'obyvatele', 'pouste', 'rekyMest', 'jmena', 'ceskaMista', 'mladeStaty', 'sport',
  'objevitele', 'tradice', 'rekyStaty', 'vyznam', 'zajimavosti', 'dinosauri', 'pisma', 'polokoule', 'povrchy', 'horyPohori',
  'dalnice', 'drive', 'sousedeCeska', 'pridavna', 'proc', 'spz', 'krajKde', 'jizda', 'teplo', 'rise'];
const KLIC_TYDNE = 'globus-kviz-tydne';
const DEN_MS = 86400000;
const EPOCHA_TYDNU = Date.UTC(2024, 0, 1); // pondělí
export function kvizTydne(d = new Date()) {
  // Den jako UTC půlnoc místního data – přechod na letní čas posun nerozbije.
  const den = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const pondeli = den - ((new Date(den).getUTCDay() + 6) % 7) * DEN_MS;
  const poradi = Math.round((pondeli - EPOCHA_TYDNU) / (7 * DEN_MS));
  const klic = KVIZY_TYDNE[((poradi % KVIZY_TYDNE.length) + KVIZY_TYDNE.length) % KVIZY_TYDNE.length];
  const kratce = (ms) => { const x = new Date(ms); return `${x.getUTCDate()}. ${x.getUTCMonth() + 1}.`; };
  return { klic, nazev: RYCHLE_KVIZY[klic][0], tyden: new Date(pondeli).toISOString().slice(0, 10), rozsah: `${kratce(pondeli)} – ${kratce(pondeli + 6 * DEN_MS)}` };
}
// Náhoda ze semínka (FNV-1a + mulberry32, stejně jako denní tipy). Generátory otázek míchají přes Math.random –
// po dobu jednoho (synchronního) volání ho nahradí posloupnost ze semínka, takže stejné semínko = stejné otázky.
function nahodaZeSeminka(text) {
  let s = 2166136261;
  for (const z of text) s = Math.imul(s ^ z.charCodeAt(0), 16777619) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let x = s;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
export function sadaSeSeminkem(gen, d, seminko) {
  const puvodni = Math.random;
  Math.random = nahodaZeSeminka(seminko);
  try { return gen(d); } finally { Math.random = puvodni; }
}
const ctiTyden = (text) => { try { return JSON.parse(text || 'null'); } catch { return null; } };
const mujTyden = () => { try { return ctiTyden(localStorage.getItem(KLIC_TYDNE)); } catch { return null; } };
/** Zapíše výsledek kvízu týdne: platí nejlepší z pokusů. Vrátí { body (nejlepší), z, pokusy, rekord }. */
export function zapisKvizTydne(t, body, z) {
  const s = mujTyden();
  const stejny = s?.tyden === t.tyden;
  const novy = { tyden: t.tyden, klic: t.klic, body: stejny ? Math.max(s.body || 0, body) : body, z, pokusy: (stejny ? s.pokusy || 0 : 0) + 1 };
  try { localStorage.setItem(KLIC_TYDNE, JSON.stringify(novy)); } catch { /* plné úložiště */ }
  return { ...novy, rekord: !stejny || body > (s.body || 0) };
}
/** Tabulka týdne v rodině (D071): profily na tomhle zařízení seřazené podle nejlepšího výsledku tohoto týdne. */
export function tabulkaTydne(t, { profily, aktivni, ctiBalik }) {
  return profily.map((p) => {
    const s = p.id === aktivni ? mujTyden() : ctiTyden(ctiBalik(p.id)?.[KLIC_TYDNE]);
    const hral = s?.tyden === t.tyden;
    return { p, body: hral ? s.body : null, z: hral ? s.z : null, pokusy: hral ? s.pokusy || 1 : 0 };
  }).sort((a, b) => (b.body ?? -1) - (a.body ?? -1));
}
const pokusu = (n) => (n === 1 ? '1 pokus' : n >= 2 && n <= 4 ? `${n} pokusy` : `${n} pokusů`);
// Společný cíl rodiny (J083): správné odpovědi všech dětí (profilů na tomhle zařízení) od pondělí do neděle –
// 50 na každé dítě. Počítá se z denní aktivity (globus-aktivita), kterou si každý profil vede sám.
const denKlic = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function cilRodiny(t, { profily, aktivni, ctiBalik }) {
  const dny = Array.from({ length: 7 }, (_, i) => { const d = new Date(`${t.tyden}T12:00:00`); d.setDate(d.getDate() + i); return denKlic(d); });
  let spravne = 0;
  for (const p of profily) {
    let a = null;
    try { a = JSON.parse((p.id === aktivni ? localStorage.getItem('globus-aktivita') : ctiBalik(p.id)?.['globus-aktivita']) || 'null'); } catch { a = null; }
    for (const d of dny) spravne += Number(a?.[d]?.spravne) || 0;
  }
  const cil = 50 * Math.max(1, profily.length);
  return { spravne, cil, hotovo: spravne >= cil };
}
/** Úvod kvízu týdne: co se hraje, můj nejlepší výsledek, tabulka rodiny a tlačítko Hrát. api: { rodina?, hraj(t) } */
export function otevriKvizTydne(api = {}) {
  ++generace;
  const t = kvizTydne();
  const radky = api.rodina ? tabulkaTydne(t, api.rodina) : [];
  const cil = api.rodina ? cilRodiny(t, api.rodina) : null;
  const ulozeny = mujTyden();
  const muj = ulozeny?.tyden === t.tyden ? ulozeny : null;
  obrazovka('📅 Kvíz týdne',
    h('p', { class: 'kviz-tydne-nazev' }, h('strong', {}, t.nazev), h('small', {}, ` · týden ${t.rozsah}`)),
    h('p', {}, 'Každé pondělí nová sada. Celý týden jsou otázky stejné pro celou rodinu – kdo jich zodpoví nejvíc?'),
    muj ? h('p', { class: 'kviz-tydne-muj' }, `⭐ Tvůj nejlepší výsledek: ${muj.body} z ${muj.z} (${pokusu(muj.pokusy || 1)})`) : null,
    cil ? h('div', { class: 'kviz-tydne-cil' }, h('p', {}, `👨‍👩‍👧 ${radky.length > 1 ? 'Společný cíl rodiny' : 'Cíl týdne'}: ${cil.cil} správných odpovědí v kvízech – ${cil.hotovo ? 'splněno! 🎉' : `zatím ${cil.spravne}`}`),
      h('span', { class: 'cil-pokrok' }, h('span', { style: `width:${Math.min(100, Math.round((cil.spravne / cil.cil) * 100))}%` }))) : null,
    radky.length > 1 ? h('ol', { class: 'rodinna-tabulka kviz-tydne-tabulka' }, ...radky.map((r, i) => h('li', {},
      h('span', { class: 'rodina-poradi' }, r.body == null ? '·' : ['🥇', '🥈', '🥉'][i] || `${i + 1}.`),
      h('strong', {}, `${r.p.ikona || '🙂'} ${r.p.jmeno || 'Profil'}`), h('span', {}, r.body == null ? ' · tento týden ještě nehrál/a' : ` · ${r.body} z ${r.z}`)))) : null,
    h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-start kviz-tydne-hraj', onclick: () => api.hraj?.(t) }, muj ? '↺ Zkusit znovu' : '▶ Hrát kvíz týdne')));
  return t;
}
