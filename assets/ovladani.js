// Hlavní ovládání (dávka 549): dok 🚀 Objevuj · 🎯 Hraj · 🛂 Moje dole a jeden List – panel vlevo pod hlavičkou,
// na telefonu dole nad dokem. Stránky Listu: domov → skupina dlaždic, nebo skupina přepínačů „Na glóbu“ (to je
// dřívější panel Vrstvy, #vrstvy, přenesený do Listu). Hlavička je všude stejná: ← Zpět · název · ✕.
// Esc a Zpět v prohlížeči jdou o stránku zpět a z domova List zavřou. Klepnutí na dlaždici List zavře a spustí ji;
// dok ho otevře zase tam, kde dítě skončilo. Dialog z dlaždice má stejnou hlavičku: ← zpátky na stránku Listu,
// název, 🔊 a ✕ (dávka 553); panel kvízu, výpravy, školy a skládačky z dlaždice má ← vlevo nahoře (dávka 554).
import { h, ikonaSvg } from './dom.js?v=dab74465';
import { sCtenimDialogu } from './dialog-cteni.js?v=dab74465';
import { akceSCtenim, tlacitkoHlas, tlacitkoNazvu, ztlum } from './hlas.js?v=dab74465';
import { DOMOVY, JEN_ONLINE, NA_GLOBU, OBJEVUJ, PRO_PREDSKOLAKY, STARE_POLOZKY, oblibeneDlazdice, prepniOblibenou, uzZacal, vyzkousene, zaznamenejZacatek } from './objevuj.js?v=dab74465';

// Tři dostupné činnosti pro první návštěvu.
const ZACNI = { objevuj: ['nahodnyStat', 'planety', 'dejiny'], hraj: ['kviz', 'den', 'pexeso'], moje: ['pas', 'avatar', 'nastaveni'] };
// Stránky Na glóbu bez skupiny v NA_GLOBU: vzhled mapy (podklad, názvy, hranice, 3D) a uložení do zařízení.
const DALSI_STRANKY = { vzhled: { ikona: '⚙️', nazev: 'Vzhled mapy' }, offline: { ikona: '📥', nazev: 'Bez internetu' }, mapy: { ikona: '⭐', nazev: 'Moje mapy' } };
const bezIkony = (t) => String(t).replace(/^\p{Extended_Pictographic}(‍\p{Extended_Pictographic}|️)*\s*/u, '');
function sHlasem(prvek, nazev) {
  const obal = akceSCtenim(prvek, nazev, 'list-par', { znacka: 'div', tridaHlasu: 'list-hlas-akce' });
  if (prvek.matches('#list-zpet, .list-karta, .list-stitek, .list-volba, .prepinac, .podklad, .offline-cast, details, .tlacitko-sekundarni')) {
    obal.lastElementChild.classList.add('hlas-v-rohu');
  }
  return obal;
}

/**
 * @param {object} api
 *   spust(klic) – spustí dlaždici (akce z app.js), maAkci(klic), aktivni(klic) → zapnutý režim (✓),
 *   vypni(klic, jenZjistit) → druhé klepnutí na zapnutý režim ho vypne,
 *   vrstva(id) → { nazev, ikona } nebo null (skrytá vrstva), zapnute() → id zapnutých vrstev z Na glóbu,
 *   vypniVrstvu(id), zavriKartu(), skryta(id) → vrstva ze skrytého tématu (Pro rodiče),
 *   Moje mapy (dávka 560): mapy() → { vestavene, ulozene, aktivni, lzeUlozit }, pouzijMapu(id), ulozMapu(),
 *   prejmenujMapu(id, nazev), smazMapu(id), qrMapy(id) → Promise<{ url, nazev, svg }>
 *   Mapa Glóbusu (dávka 561): zapnuta(id), prepniVrstvu(id, zap) → false = teď nejde, oznam(text, ms, klik)
 *   odAutora() → řádek „Od stejného autora“ na konec stránky Nastavení a pomoc, nebo null
 */
export function vytvorOvladani(api) {
  const list = document.getElementById('list');
  const obsah = list.querySelector('.list-obsah');
  const telo = document.getElementById('list-telo');
  const nadpis = document.getElementById('list-nadpis');
  const zpetTl = document.getElementById('list-zpet');
  const vrstvyEl = document.getElementById('vrstvy');
  const hlasTl = tlacitkoHlas(h, () => nadpis.lastElementChild?.textContent, 'Přečíst nadpis');
  hlasTl.classList.add('list-hlas');
  nadpis.after(hlasTl);
  // Jiná stránka nebo zavřený List rozečtené čtení zastaví – nečte se dál, co už není vidět.
  const ztisList = () => { if (list.querySelector('.tlacitko-hlas[aria-pressed="true"]')) ztlum(); };
  let vykreslena = null;
  const dok = [...document.querySelectorAll('.dok-tlacitko')];
  const SKUPINY = new Map(OBJEVUJ.map((s) => [s.id, s]));
  const zasobniky = Object.fromEntries(DOMOVY.map((d) => [d.id, [d.id]]));
  const posunuti = new Map(); // stránka → kam byla odrolovaná (po návratu ← zpět stejné místo)
  const odkazyZDlazdic = new Map(); // některé dlaždice otevřou další stránku Listu, např. Bez internetu
  const temata = new Map();
  const rozbalenaTemata = new Set(); // „Ukázat všech 26“ – zůstane rozbalené, dokud se stránka nezavře
  const rozbaleneOblibene = new Set();
  let ukazVrstvy = false;
  let domov = 'objevuj';
  let otevreno = false;
  let vseProMale = false;
  // Domov, ve kterém dítě právě klepnulo na dlaždici – jen po dobu jejího spuštění (stránka, kterou dlaždice otevře,
  // patří do stejného domova; cokoli odjinud se otevře ve svém).
  let zDlazdice = null;
  // Dlaždice, kterou dítě právě spustilo – dialog, který se po ní otevře, dostane ← zpátky na tuhle stránku Listu.
  // Z Mapy Glóbusu má navíc zpet() – ← pak vrátí mapu.
  let spustenaDlazdice = null;
  const puvod = new WeakMap(); // otevřený dialog nebo panel → spuštěná dlaždice (kam vede jeho ←)
  // Platí 8 s po spuštění – nebo dokud se akce načítá (rychlý kvíz na pomalém internetu).
  const platnyPuvod = () => (spustenaDlazdice && (spustenaDlazdice.ceka || performance.now() - spustenaDlazdice.cas < 8000) ? spustenaDlazdice : null);
  // Klávesnice: dlaždice spuštěná Enterem se schová i se Listem – fokus přejde na nadpis panelu, který se otevřel
  // (okno si fokus řídí samo), jinak na tlačítko domova v doku. Když pak ✕ nebo Esc panel zavře a fokus zůstane
  // „nikde“, vrátí se taky do doku.
  const PANELY = '.panel.info, .panel.cas-panel, .kresleni-panel, .trasa-panel, .cesta-svetlem';
  const viditelnePanely = () => [...document.querySelectorAll(PANELY)].filter((p) => !p.hidden && p.getClientRects().length);
  const fokusNikde = () => {
    const a = document.activeElement;
    return !a || a === document.body || !a.getClientRects().length;
  };
  const doDoku = () => dok.find((b) => b.dataset.domov === domov)?.focus({ preventScroll: true });
  function fokusDoPanelu(predtim) {
    let pokusu = 0;
    const zkus = () => {
      if (otevreno || document.querySelector('dialog[open]') || !fokusNikde()) return;
      const novy = viditelnePanely().find((p) => !predtim.includes(p));
      if (novy) {
        const cil = novy.querySelector('h2') || novy;
        if (!cil.matches('[tabindex], button, a[href], input, select, textarea')) cil.setAttribute('tabindex', '-1');
        cil.focus({ preventScroll: true });
      } else if (pokusu++ < 20) setTimeout(zkus, 100);
      else doDoku();
    };
    setTimeout(zkus, 0);
  }
  const poZavreni = (e) => {
    if (!e.isTrusted || otevreno || !e.target.closest?.(`${PANELY}, dialog`)) return;
    const zavira = e.type === 'keydown' ? e.key === 'Escape' || (e.key === 'Enter' && e.target.closest('.zavrit')) : e.key === ' ' && e.target.closest('.zavrit');
    if (zavira) setTimeout(() => { if (!otevreno && !document.querySelector('dialog[open]') && fokusNikde()) doDoku(); }, 0);
  };
  document.addEventListener('keydown', poZavreni, true);
  document.addEventListener('keyup', poZavreni, true);

  const stranka = () => zasobniky[domov].at(-1);
  const zavritTl = document.getElementById('list-zavrit');
  const sHlasemZpet = sHlasem(zpetTl);
  sHlasem(zavritTl);
  const domovStranky = (s) => {
    if (DOMOVY.some((d) => d.id === s)) return s;
    if (s.startsWith('skupina:')) return SKUPINY.get(s.slice(8))?.domov || null;
    if (s === 'vrstvy:offline') return 'moje';
    return s.startsWith('vrstvy:') ? 'objevuj' : null;
  };
  const jenMale = () => document.body.classList.contains('predskolak') && !vseProMale;

  function oznacDok() {
    for (const b of dok) {
      const zap = otevreno && b.dataset.domov === domov;
      b.setAttribute('aria-expanded', String(zap));
      b.classList.toggle('aktivni', zap);
    }
  }

  // ------------------------------------------------------------------ dlaždice a karty
  // Shodná činnost v různých nabídkách má stejný obrázek. Textová ikona z katalogu
  // zůstává pro tisk, režim vynucených barev a akce bez vlastní ilustrace.
  const obrazkyAkci = {
    planety: 'skupina-vesmir', nahodnyStat: 'skupina-hry', rychly_svetadily: 'skupina-svet',
    rocniObdobi: 'globus', den: 'skupina-dnes', fotkaDne: 'vrstvy-fotky', kviz: 'skupina-kvizy',
    rychly_sousedeCeska: 'vrstvy-cesko', kterymSmerem: 'skupina-nastroje', raketa: 'objevuj',
    pas: 'skupina-pas', mojeNaMape: 'vrstvy-moje', mapaGlobusu: 'mapa', stezky: 'skupina-vypravy',
    nastaveni: 'skupina-nastaveni', sbirkaZvirat: 'akce-zvireDne', domecky: 'akce-bydleniSveta',
    albumVlajek: 'akce-rychly_najdiVlajku',
  };
  function obrazekNabidky(trida, ikona, jmeno, velikost) {
    const svg = jmeno && document.getElementById('i-' + jmeno) ? ikonaSvg(jmeno, velikost) : null;
    return h('span', { class: trida, 'aria-hidden': 'true' }, svg,
      svg && ikona ? h('span', { class: 'list-emoji' }, ikona) : ikona);
  }
  function obnovDlazdici(tl) {
    const klic = tl.dataset.klic;
    const zapnuto = !!api.aktivni?.(klic);
    const bezSite = !navigator.onLine && JEN_ONLINE.has(klic);
    if (tl.classList.contains('zapnuto') === zapnuto && tl.classList.contains('bez-internetu') === bezSite) return;
    tl.classList.toggle('zapnuto', zapnuto);
    tl.classList.toggle('bez-internetu', bezSite);
    if (bezSite) tl.setAttribute('aria-description', 'Potřebuje internet.');
    else tl.removeAttribute('aria-description');
    if (zapnuto) tl.setAttribute('aria-pressed', 'true');
    else tl.removeAttribute('aria-pressed');
  }
  function dlazdice([ikona, nazev, , klic], barva) {
    const oblibena = oblibeneDlazdice().includes(klic);
    const polozka = h('div', { class: 'list-polozka' },
      h('button', {
        type: 'button', class: 'list-dlazdice', 'data-klic': klic,
        style: barva ? `--barva-skupiny:${barva}` : null,
        onclick: (e) => {
          zaznamenejZacatek(klic);
          const spustena = spustenaDlazdice = { domov, klic, nazev: bezIkony(nadpis.textContent.trim()), cas: performance.now() };
          const predtim = e.isTrusted && e.detail === 0 ? viditelnePanely() : null; // Enter na dlaždici
          zavri(false);
          zDlazdice = domov;
          let vysledek;
          try {
            const vypnout = api.aktivni?.(klic) && api.vypni?.(klic, true);
            vysledek = vypnout ? api.vypni(klic) : api.spust(klic);
          } finally { zDlazdice = null; }
          // Akce se načítá (modul, data): ← dostane okno nebo panel, i když se otevře až za dlouho.
          if (typeof vysledek?.then === 'function') {
            spustena.ceka = true;
            const hotovo = () => { spustena.ceka = false; spustena.cas = performance.now(); };
            vysledek.then(hotovo, hotovo);
          }
          if (predtim) fokusDoPanelu(predtim);
        },
      }, obrazekNabidky('list-ikona', ikona, obrazkyAkci[klic] || 'akce-' + klic, 28),
      h('span', { class: 'list-text' }, h('strong', {}, nazev))),
      h('button', {
        type: 'button', class: 'list-hvezda', 'data-klic': klic, 'aria-pressed': String(oblibena),
        'aria-label': `${oblibena ? 'Odebrat z oblíbených' : 'Přidat do oblíbených'}: ${nazev}`,
        onclick: () => {
          prepniOblibenou(klic);
          prekresli();
          // Překreslení tlačítko nahradí – fokus (klávesnice) zůstane na hvězdičce té dlaždice, jinak na nadpisu Listu.
          const hvezda = [...telo.querySelectorAll(`.list-hvezda[data-klic="${klic}"]`)].find((tl) => tl.getClientRects().length);
          (hvezda || telo.querySelector('.list-oblibene > summary') || nadpis).focus({ preventScroll: true });
        },
      }, '⭐'));
    const tl = polozka.firstElementChild;
    const hlas = tlacitkoNazvu(tl, () => tl.querySelector('strong').textContent);
    hlas.classList.add('list-hlas-akce', 'hlas-v-rohu');
    tl.after(hlas);
    obnovDlazdici(tl);
    return polozka;
  }
  const barvaKlice = new Map(OBJEVUJ.flatMap((s) => s.polozky.map((p) => [p[3], s.barva])));
  const mrizka = (polozky) => h('div', { class: 'list-seznam' }, ...polozky.map((p) => dlazdice(p, barvaKlice.get(p[3]))));
  const sekce = (nazev, obsahSekce, data = {}) => h('section', { class: 'list-sekce', ...data }, nazev ? h('h3', {}, nazev) : null, obsahSekce);
  function karta(cil, ikona, nazev, { barva = null, pocet = 0 } = {}) {
    const tl = h('button', {
      type: 'button', class: 'list-karta', 'data-stranka': cil, style: barva ? `--barva-skupiny:${barva}` : null,
      onclick: () => jdi(cil),
    }, obrazekNabidky('list-karta-ikona', ikona, cil.replace(':', '-'), 40),
    h('span', { class: 'list-karta-text' }, h('strong', {}, nazev)));
    if (pocet) pocetNaKarte(tl, pocet);
    return sHlasem(tl, () => tl.querySelector('strong').textContent);
  }
  function pocetNaKarte(tl, pocet) {
    const stary = tl.querySelector('.list-karta-pocet');
    if (Number(stary?.textContent || 0) === pocet) return;
    tl.classList.toggle('ma-zapnute', pocet > 0);
    stary?.remove();
    if (pocet) tl.append(h('span', { class: 'list-karta-pocet', 'aria-label': `zapnuto ${pocet}` }, String(pocet)));
  }

  // ------------------------------------------------------------------ stránky
  function polozkySkupiny(s) {
    const vse = s.polozky.filter((p) => api.maAkci(p[3]));
    return jenMale() ? vse.filter((p) => PRO_PREDSKOLAKY.has(p[3])) : vse;
  }

  function domovska(id) {
    const skupiny = OBJEVUJ.filter((s) => s.domov === id && polozkySkupiny(s).length);
    const podle = new Map(skupiny.flatMap(polozkySkupiny).map((p) => [p[3], p]));
    // Oblíbené z doby před dávkou 549: dlaždice, ze kterých je dnes přepínač Na glóbu (sopky, hrady…),
    // zůstanou v Objevuj jako dlaždice – dítěti nezmizí.
    const stare = id === 'objevuj' && !jenMale() ? STARE_POLOZKY.filter((p) => api.maAkci(p[3])).map((p) => [p[3], p]) : [];
    const sDrivejsimi = new Map([...stare, ...podle]);
    const casti = [];
    const oblibene = oblibeneDlazdice();
    const vybrane = oblibene.map((k) => sDrivejsimi.get(k)).filter(Boolean).slice(0, 12);
    if (vybrane.length) {
      const seznam = mrizka(vybrane);
      const nazev = '⭐ Moje oblíbené';
      if (vybrane.length <= 3) casti.push(sekce(nazev, seznam, { 'data-rychle': 'oblibene' }));
      else {
        const souhrn = h('summary', {}, h('span', {}, nazev), ' (' + vybrane.length + ')');
        casti.push(sHlasem(h('details', {
          class: 'list-oblibene', 'data-rychle': 'oblibene', open: rozbaleneOblibene.has(id),
          ontoggle: ({ currentTarget: d }) => {
            if (!d.isConnected) return;
            if (d.open) rozbaleneOblibene.add(id);
            else rozbaleneOblibene.delete(id);
          },
        }, souhrn, seznam), () => souhrn.textContent));
      }
    }
    const karty = skupiny.map((s) => karta(`skupina:${s.id}`, s.ikona, bezIkony(s.nazev), { barva: s.barva }));
    casti.push(sekce(null, h('div', { class: 'list-karty' }, ...karty), { 'data-karty': id }));
    // Moje: uložené mapy (jen když nějaké jsou) – stejná lišta jako v Objevuj → Vrstvy mapy.
    if (id === 'moje' && api.mapy?.().ulozene.length) casti.push(sekce('⭐ Moje mapy', listaMap({ popisek: false }), { 'data-moje-mapy': '1' }));
    if (!oblibene.length && !uzZacal()) {
      const zacni = ZACNI[id].map((k) => podle.get(k)).filter(Boolean);
      // Nahoře – nováček má tři tipy hned po otevření, ne až pod všemi skupinami.
      if (zacni.length) casti.unshift(sekce('👋 Začni třeba tady', mrizka(zacni), { 'data-rychle': 'zacni' }));
    }
    if (document.body.classList.contains('predskolak')) casti.push(tlacitkoProMale());
    if (id !== 'objevuj') return casti;

    // Mezi tématy a vrstvami lze přepnout bez rolování přes zbytek nabídky.
    const temata = h('div', { id: 'list-poznavani' }, ...casti);
    const vrstvy = naGlobuSekce();
    vrstvy.id = 'list-vrstvy';
    const volba = (panel, nazev) => sHlasem(h('button', {
      type: 'button', class: 'list-volba', 'aria-controls': panel.id,
      onclick: () => {
        ztisList();
        ukazVrstvy = panel === vrstvy;
        zvol();
        obsah.scrollTop = 0;
      },
    }, nazev));
    const prepinac = h('div', { class: 'list-prepinac', role: 'group', 'aria-labelledby': 'list-nadpis' },
      volba(temata, 'Poznávej'), volba(vrstvy, 'Vrstvy mapy'));
    function zvol() {
      temata.hidden = ukazVrstvy;
      vrstvy.hidden = !ukazVrstvy;
      for (const tl of prepinac.querySelectorAll('.list-volba')) {
        tl.setAttribute('aria-pressed', String(tl.getAttribute('aria-controls') === (ukazVrstvy ? vrstvy : temata).id));
      }
    }
    zvol();
    return [prepinac, temata, vrstvy];
  }

  function naGlobuSekce() {
    const zapnute = api.zapnute?.() || [];
    const karty = NA_GLOBU.map((g) => {
      if (!g.vrstvy.some((id) => api.vrstva(id))) return null;
      const pocet = g.vrstvy.filter((id) => zapnute.includes(id)).length;
      return karta(`vrstvy:${g.id}`, g.ikona, g.nazev, { pocet });
    }).filter(Boolean);
    karty.push(karta('vrstvy:vzhled', DALSI_STRANKY.vzhled.ikona, DALSI_STRANKY.vzhled.nazev));
    return sekce(null, [stitkyVrstev(zapnute), listaMap(), h('div', { class: 'list-karty' }, ...karty)], { 'data-na-globu': '1' });
  }

  // Moje mapy (dávka 560): jedna lišta – ↺ Výchozí, 🧹 Čistý glóbus, uložené mapy, 💾 Uložit mapu (jen když je
  // na glóbu něco, co ještě uložené není) a ✏️ na stránku, kde jde mapu přejmenovat, smazat nebo poslat do mobilu.
  function listaMap({ popisek = true } = {}) {
    const m = api.mapy?.();
    if (!m) return null;
    const mapa = (x) => sHlasem(h('button', {
      type: 'button', class: 'list-stitek list-mapa', 'data-mapa': x.id, 'aria-pressed': String(m.aktivni === x.id), title: x.popis,
      onclick: () => api.pouzijMapu(x.id),
    }, h('span', { class: 'list-mapa-ikony', 'aria-hidden': 'true' }, x.ikony), ' ', h('span', { class: 'list-mapa-nazev' }, x.nazev)), () => x.nazev);
    return h('div', { class: 'list-mapy', 'data-stav': stavRadyMap(m) },
      popisek ? h('span', {}, 'Moje mapy:') : null,
      ...m.vestavene.map(mapa), ...m.ulozene.map(mapa),
      m.lzeUlozit ? sHlasem(h('button', { type: 'button', class: 'list-stitek list-mapa-uloz', onclick: () => api.ulozMapu() },
        h('span', { 'aria-hidden': 'true' }, '💾'), ' Uložit mapu')) : null,
      m.ulozene.length ? h('button', {
        type: 'button', class: 'list-stitek list-mapa-uprav', 'aria-label': 'Upravit moje mapy', title: 'Přejmenovat, smazat, poslat do mobilu',
        onclick: () => jdi('vrstvy:mapy'),
      }, '✏️') : null);
  }
  const stavRadyMap = (m) => `${m.aktivni}|${m.lzeUlozit}|${m.ulozene.map((x) => `${x.id}:${x.nazev}`).join(',')}`;

  // Stránka ⭐ Moje mapy: přejmenovat (rovnou v políčku), zapnout, poslat do mobilu (QR kód a odkaz), smazat.
  function strankaMap() {
    const m = api.mapy?.() || { ulozene: [], lzeUlozit: false };
    const radky = m.ulozene.map((x) => {
      const qr = h('div', { class: 'list-mapa-qr', hidden: true });
      const doMobilu = h('button', {
        type: 'button', class: 'tlacitko-sekundarni', 'aria-expanded': 'false',
        onclick: () => {
          const otevrit = qr.hidden;
          qr.hidden = !otevrit;
          doMobilu.setAttribute('aria-expanded', String(otevrit));
          if (otevrit && !qr.childElementCount) ukazQrMapy(qr, x.id);
        },
      }, '📲 Do mobilu');
      return h('div', { class: 'list-mapa-radek', 'data-mapa': x.id },
        h('div', { class: 'list-mapa-hlava' },
          h('span', { class: 'list-mapa-ikony', 'aria-hidden': 'true' }, x.ikony),
          h('input', {
            class: 'list-mapa-pole', value: x.nazev, maxlength: '40', 'aria-label': 'Název mapy', enterkeyhint: 'done',
            onchange: (e) => api.prejmenujMapu(x.id, e.target.value),
            onkeydown: (e) => { if (e.key === 'Enter') e.target.blur(); },
          })),
        h('div', { class: 'list-mapa-tlacitka' },
          h('button', { type: 'button', class: 'tlacitko-sekundarni', 'aria-pressed': String(m.aktivni === x.id), onclick: () => api.pouzijMapu(x.id) }, '▶ Zapnout'),
          doMobilu,
          h('button', { type: 'button', class: 'tlacitko-sekundarni', 'aria-label': `Smazat: ${x.nazev}`, title: 'Smazat', onclick: () => api.smazMapu(x.id) }, '🗑️')),
        qr);
    });
    return [
      h('p', { class: 'poznamka' }, 'Pamatují se v tomhle prohlížeči. Do mobilu nebo jiného počítače je přeneseš QR kódem nebo odkazem.'),
      ...(radky.length ? radky : [h('p', { class: 'poznamka' }, 'Zatím tu žádná není. Zapni si vrstvy, jak se ti líbí, a klepni na 💾 Uložit mapu.')]),
      h('p', { class: 'list-mapa-ulozit', hidden: !m.lzeUlozit }, h('button', { type: 'button', class: 'tlacitko-start', onclick: () => api.ulozMapu() }, '💾 Uložit, co je teď na glóbu')),
    ];
  }
  async function ukazQrMapy(el, id) {
    el.replaceChildren(h('p', { class: 'poznamka' }, 'Chystám QR kód…'));
    const d = await api.qrMapy?.(id).catch(() => null);
    if (!d) return el.replaceChildren(h('p', { class: 'poznamka' }, 'Odkaz se nepodařilo připravit.'));
    const obraz = h('div', { class: 'list-mapa-qr-obraz' });
    // SVG z knihovny QR kódů (vendor/qrcode) z našeho vlastního odkazu – stejně jako přenos pasu.
    if (d.svg) obraz.innerHTML = d.svg;
    const stavEl = h('p', { class: 'poznamka', role: 'status' });
    const pole = h('input', { class: 'kviz-odkaz', value: d.url, readonly: true, 'aria-label': 'Odkaz na mapu', onfocus: (e) => e.target.select() });
    el.replaceChildren(
      h('p', { class: 'poznamka' }, d.svg ? 'Naskenuj QR kód fotoaparátem mobilu, nebo si pošli odkaz.' : 'Pošli si odkaz do druhého zařízení.'),
      d.svg ? obraz : '', pole,
      h('button', {
        type: 'button', class: 'tlacitko-sekundarni', onclick: async () => {
          try {
            if (navigator.share) await navigator.share({ title: `Glóbus – ${d.nazev}`, url: d.url });
            else { await navigator.clipboard.writeText(d.url); stavEl.textContent = 'Odkaz je zkopírovaný.'; }
          } catch (err) { if (err?.name !== 'AbortError') { pole.focus(); stavEl.textContent = 'Zkopíruj si odkaz z políčka.'; } }
        },
      }, navigator.share ? 'Poslat odkaz' : 'Kopírovat odkaz'),
      stavEl);
  }

  function stitkyVrstev(zapnute, zakladni = api.zapnute(true), otevrit = zapnute.length > 0) {
    // Přidané vrstvy jsou první. Základní popisky a hranice až za nimi.
    const vse = [...zapnute, ...zakladni];
    if (!vse.length) return null;
    const stitky = vse.map((id) => {
      const v = api.vrstva(id);
      if (!v) return null;
      const nazev = h('span', {}, bezIkony(v.nazev));
      return sHlasem(h('button', {
        type: 'button', class: 'list-stitek', 'data-vrstva': id, 'aria-label': `Vypnout: ${bezIkony(v.nazev)}`,
        onclick: () => api.vypniVrstvu(id),
      }, h('span', { 'aria-hidden': 'true' }, v.ikona), ' ', nazev, '\u00a0', h('span', { 'aria-hidden': 'true' }, '✕')), () => nazev.textContent);
    }).filter(Boolean);
    const nazev = h('span', {}, 'Zapnuté vrstvy');
    const seznam = h('details', { open: otevrit },
      h('summary', {}, nazev, ' ', h('span', { class: 'list-pocet' }, String(stitky.length))),
      h('div', { class: 'list-vypinace' }, ...stitky));
    const obal = sHlasem(seznam, () => nazev.textContent);
    obal.classList.add('list-zapnuto');
    obal.dataset.stav = klicZapnutych(vse);
    return obal;
  }
  const klicZapnutych = (ids) => ids.map((id) => id === 'tema' ? api.vrstva(id)?.nazev : id).join('|');

  function tlacitkoProMale() {
    const napis = vseProMale ? '🧸 Zpátky jen pro malé' : '👀 Ukázat všechno (pro starší děti)';
    return h('div', { class: 'list-predskolak' }, sHlasem(h('button', {
      type: 'button', class: 'tlacitko-sekundarni objevuj-vse', onclick: () => { vseProMale = !vseProMale; prekresli(); },
    }, napis)));
  }

  function skupinova(s) {
    const casti = [];
    if (s.podskupiny) {
      const podskupiny = s.podskupiny.map((p) => ({ ...p, polozky: polozkySkupiny(p) })).filter((p) => p.polozky.length);
      const zvolene = podskupiny.find((p) => p.nazev === temata.get(s.id))?.nazev || '';
      // Dítě si může vybrat jen jedno téma. Filtr zůstane vybraný i po návratu z rozehrané hry.
      if (podskupiny.length > 1) {
        const vyber = h('select', {
          onchange: (e) => {
            temata.set(s.id, e.target.value);
            ztisList();
            prekresli();
            telo.querySelector('.list-tema select')?.focus({ preventScroll: true });
          },
        }, h('option', { value: '' }, 'Všechna témata'),
        ...podskupiny.map((p) => h('option', { value: p.nazev, selected: p.nazev === zvolene }, p.nazev)));
        casti.push(sHlasem(h('label', { class: 'list-tema' }, h('span', {}, 'Téma'), vyber),
          () => vyber.selectedOptions[0]?.textContent));
      }
      // Dlouhá témata (Kvízy mají přes 100 dlaždic) ukážou v přehledu „Všechna témata“ jen prvních osm a tlačítko na zbytek.
      const VIDET = 8;
      for (const p of podskupiny) if (!zvolene || p.nazev === zvolene) {
        const klic = `${s.id}|${p.nazev}`;
        const dlouhe = !zvolene && podskupiny.length > 1 && p.polozky.length > VIDET + 2;
        const rozbaleno = rozbalenaTemata.has(klic);
        const viditelne = dlouhe && !rozbaleno ? p.polozky.slice(0, VIDET) : p.polozky;
        const tema = sekce(zvolene ? null : p.nazev, mrizka(viditelne), { 'data-podskupina': p.nazev });
        if (dlouhe) {
          const nadpisId = `list-tema-${casti.length}`;
          tema.querySelector('h3').id = nadpisId;
          const tl = h('button', {
            type: 'button', class: `tlacitko-sekundarni ${rozbaleno ? 'list-mene' : 'list-vsechny'}`,
            'aria-expanded': String(rozbaleno), 'aria-describedby': nadpisId,
            onclick: () => {
              const y = tl.getBoundingClientRect().top;
              if (rozbaleno) rozbalenaTemata.delete(klic);
              else rozbalenaTemata.add(klic);
              ztisList();
              prekresli();
              // První přidaná dlaždice nebo obnovené tlačítko zůstane na místě klepnutí.
              const nove = document.getElementById(nadpisId).parentElement;
              const cil = rozbaleno ? nove.querySelector('.list-vsechny') : nove.querySelectorAll('.list-dlazdice')[VIDET];
              cil.focus({ preventScroll: true });
              obsah.scrollTop += cil.getBoundingClientRect().top - y;
            },
          }, rozbaleno ? 'Ukázat méně' : `Ukázat všech ${p.polozky.length} ›`);
          tema.append(sHlasem(tl, () => tl.textContent.replace(/ ›$/, '')));
        }
        casti.push(tema);
      }
    } else if (s.oddily && !jenMale()) {
      // Krátké oddíly jsou jen orientační předěly. Položka, kterou skryl rodič,
      // nesmí schovat název celého oddílu nebo nechat viset prázdný nadpis.
      const oddily = [];
      for (const p of s.polozky) {
        const nadpis = s.oddily[p[3]];
        if (nadpis || !oddily.length) oddily.push({ nadpis, polozky: [] });
        if (api.maAkci(p[3])) oddily.at(-1).polozky.push(p);
      }
      const viditelne = oddily.filter((o) => o.polozky.length);
      for (const o of viditelne) casti.push(sekce(viditelne.length > 1 ? o.nadpis : null, mrizka(o.polozky)));
    } else casti.push(mrizka(polozkySkupiny(s)));
    // Nastavení a pomoc končí řádkem s dalšími weby stejného autora (app.js ho nevrátí, když rodič vypnul odkazy ven).
    const odAutora = s.id === 'nastaveni' ? api.odAutora?.() : null;
    if (odAutora) casti.push(odAutora);
    if (document.body.classList.contains('predskolak')) casti.push(tlacitkoProMale());
    return casti;
  }

  function popisStranky(s) {
    if (DOMOVY.some((d) => d.id === s)) {
      const d = DOMOVY.find((x) => x.id === s);
      return { ikona: d.ikona, nazev: d.nazev };
    }
    if (s.startsWith('skupina:')) {
      const sk = SKUPINY.get(s.slice(8));
      return { ikona: sk?.ikona || '', nazev: bezIkony(sk?.nazev || '') };
    }
    const id = s.slice(7);
    const g = NA_GLOBU.find((x) => x.id === id) || DALSI_STRANKY[id];
    return { ikona: g?.ikona || '', nazev: g?.nazev || '' };
  }

  // Přepínače staví mapa, volby uložení a filtry přibývají až po otevření nebo zapnutí vrstvy.
  // Hlas je vlastní tlačítko vedle prvku; klepnutí na něj nemění stav přepínače ani výběr.
  const cteniVrstev = 'label.prepinac, label.podklad, label.offline-cast, label.tema-rok-obal, select, details, button:not(.tlacitko-hlas)';
  function doplnHlasVrstvy(el) {
    if (el.parentElement?.classList.contains('list-par') || el.closest('section[hidden]')) return;
    const prectiNazev = () => {
      if (el.matches('select')) return el.selectedOptions[0]?.textContent;
      const nadpisVolby = el.querySelector('.prepinac-text, .podklad-text, summary');
      return nadpisVolby?.textContent || el.textContent.trim() || el.getAttribute('aria-label');
    };
    sHlasem(el, prectiNazev);
  }
  function ozvucVrstvy(uzel) {
    if (uzel.nodeType !== 1 || !vrstvyEl.contains(uzel)) return;
    if (uzel.matches(cteniVrstev)) doplnHlasVrstvy(uzel);
    uzel.querySelectorAll(cteniVrstev).forEach(doplnHlasVrstvy);
  }
  new MutationObserver((zmeny) => {
    if (otevreno && !vrstvyEl.hidden) for (const zmena of zmeny) zmena.addedNodes.forEach(ozvucVrstvy);
  }).observe(vrstvyEl, { childList: true, subtree: true });

  // ------------------------------------------------------------------ vykreslení
  function vykresli({ fokus = false } = {}) {
    const s = stranka();
    if (s !== vykreslena) {
      ztisList();
      delete list.dataset.vyska;
    }
    vykreslena = s;
    list.dataset.stranka = s;
    list.dataset.domov = domov;
    list.classList.toggle('list-pro-male', jenMale());
    const { ikona, nazev } = popisStranky(s);
    const jeDomov = DOMOVY.some((d) => d.id === s);
    nadpis.replaceChildren(obrazekNabidky('list-nadpis-ikona', jeDomov ? '' : ikona, s.replace(':', '-'), 27), h('span', {}, nazev));
    zpetTl.hidden = zasobniky[domov].length < 2;
    sHlasemZpet.hidden = zpetTl.hidden;
    const vrstvy = s.startsWith('vrstvy:') && s !== 'vrstvy:mapy' ? s.slice(7) : null;
    if (jeDomov) telo.replaceChildren(...domovska(s));
    else if (s === 'vrstvy:mapy') telo.replaceChildren(...strankaMap());
    else if (s.startsWith('skupina:') && SKUPINY.get(s.slice(8))) telo.replaceChildren(...skupinova(SKUPINY.get(s.slice(8))));
    else telo.replaceChildren();
    // Na glóbu: jen sekce dané skupiny z panelu vrstev (podklad a „výchozí“ jen ve Vzhledu, uložení jen v Bez internetu).
    vrstvyEl.hidden = !vrstvy;
    if (vrstvy) {
      for (const sek of vrstvyEl.querySelectorAll('#skupiny > section')) sek.hidden = sek.dataset.skupina !== vrstvy;
      for (const sek of vrstvyEl.querySelectorAll(':scope > section')) {
        sek.hidden = !(sek.dataset.stranka || '').split(' ').includes(vrstvy);
      }
      // Skrytá témata (Pro rodiče) zmizí z přepínačů hned, ne až po novém načtení stránky.
      for (const cb of vrstvyEl.querySelectorAll(`#skupiny > section[data-skupina="${vrstvy}"] input[id^="vrstva-"]`)) {
        const radek = cb.closest('.prepinac');
        if (radek) radek.hidden = !!api.skryta?.(cb.id.slice(7));
      }
      ozvucVrstvy(vrstvyEl);
    }
    oznacDok();
    obsah.scrollTop = posunuti.get(s) || 0;
    if (fokus) nadpis.focus({ preventScroll: true });
  }
  // Překreslit a zůstat na stejném místě (⭐, předškolák, změna vrstev).
  function prekresli() {
    if (!otevreno) return;
    const y = obsah.scrollTop;
    vykresli();
    obsah.scrollTop = y;
  }

  // ------------------------------------------------------------------ navigace
  function ukaz(fokus) {
    if (!otevreno) {
      otevreno = true;
      api.zavriKartu?.();
      list.hidden = false;
      document.body.classList.add('list-otevreny');
    }
    vykresli({ fokus });
  }
  function zapamatujPosun() { if (otevreno) posunuti.set(stranka(), obsah.scrollTop); }

  /**
   * Otevře domov (objevuj/hraj/moje) tam, kde dítě skončilo, nebo rovnou stránku (skupina:…, vrstvy:…).
   * naGlobu: domov od začátku, v Objevuj přímo na Vrstvách mapy (klávesa V).
   */
  function otevri(cil = domov, { fokus = true, naGlobu = false, aktivni = false } = {}) {
    zapamatujPosun();
    if (DOMOVY.some((d) => d.id === cil)) {
      domov = cil;
      if (naGlobu) {
        if (cil === 'objevuj') ukazVrstvy = true;
        zasobniky[cil] = [cil];
        posunuti.delete(cil);
      }
    } else {
      const d = domovStranky(cil);
      if (!d) return;
      // Stránka z dlaždice (Moje → Můj deník → Moje na mapě) zůstane v domově, kde dlaždice byla – ← vede zpátky tam.
      // Odjinud (hledání, zpráva, legenda, zkratka) se otevře ve svém domově hned pod jeho úvodní stránkou; je-li List
      // otevřený právě v tom domově, přidá se na jeho konec.
      if (zDlazdice) domov = zDlazdice;
      else if (!(otevreno && domov === d)) {
        domov = d;
        zasobniky[d] = [d];
      }
      const z = zasobniky[domov];
      if (z.at(-1) !== cil) {
        if (zDlazdice && spustenaDlazdice) {
          odkazyZDlazdic.set(z.at(-1), { cil, klic: spustenaDlazdice.klic });
          spustenaDlazdice = null;
        } else odkazyZDlazdic.delete(z.at(-1));
        const i = z.indexOf(cil);
        if (i > 0) z.length = i + 1; else z.push(cil);
      }
    }
    ukaz(fokus);
    if (aktivni) {
      const prehled = telo.querySelector('.list-zapnuto details');
      if (prehled) {
        prehled.open = true;
        const prvni = prehled.querySelector('[data-vrstva]');
        if (fokus) prehled.querySelector('summary').focus({ preventScroll: true });
        if (prvni && prvni.getBoundingClientRect().bottom > obsah.getBoundingClientRect().bottom) {
          prehled.scrollIntoView({ block: 'start' });
        }
      }
    }
  }
  function jdi(cil) {
    zapamatujPosun();
    odkazyZDlazdic.delete(stranka());
    zasobniky[domov].push(cil);
    vykresli({ fokus: true });
  }
  function zpet() {
    const z = zasobniky[domov];
    if (z.length < 2) return zavri();
    const odkud = z.pop();
    // I po vstupu z hledání musí být cílové tlačítko po návratu viditelné.
    if (stranka() === 'objevuj' && !odkazyZDlazdic.has('objevuj')) {
      ukazVrstvy = odkud.startsWith('vrstvy:');
    }
    posunuti.delete(odkud);
    if (odkud.startsWith('skupina:')) {
      temata.delete(odkud.slice(8));
      for (const k of [...rozbalenaTemata]) if (k.startsWith(`${odkud.slice(8)}|`)) rozbalenaTemata.delete(k);
    }
    vykresli({ fokus: true });
    const dlazdice = odkazyZDlazdic.get(stranka());
    odkazyZDlazdic.delete(stranka());
    const selektor = dlazdice?.cil === odkud ? `.list-dlazdice[data-klic="${dlazdice.klic}"]` : `.list-karta[data-stranka="${odkud}"]`;
    telo.querySelector(selektor)?.focus({ preventScroll: true });
  }
  function vratZDlazdice(odkud) {
    if (odkud.zpet) return odkud.zpet();
    otevri(odkud.domov);
    const tl = telo.querySelector(`.list-dlazdice[data-klic="${odkud.klic}"]`);
    if (tl?.getClientRects().length) tl.focus();
  }
  function zavri(vratitFokus = true) {
    if (!otevreno) return;
    zapamatujPosun();
    otevreno = false;
    ztisList();
    vykreslena = null;
    list.hidden = true;
    document.body.classList.remove('list-otevreny');
    oznacDok();
    if (vratitFokus) doDoku();
  }

  for (const b of dok) {
    b.addEventListener('click', () => {
      if (otevreno && domov === b.dataset.domov) zavri();
      else otevri(b.dataset.domov);
    });
  }
  zpetTl.addEventListener('click', zpet);
  document.getElementById('list-zavrit').addEventListener('click', () => zavri());
  // Esc (a Zpět v prohlížeči, které Esc posílá): o stránku zpět, z domova zavřít. Zachytí se dřív než Esc karty,
  // kvízu nebo výpravy, které jsou pod Listem.
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !otevreno || document.querySelector('dialog[open]')) return;
    // Esc v hledání s otevřeným našeptávačem ho zavře (to obstará hledání samo); další Esc už jde v Listu zpět.
    if (e.target.closest?.('.hledani, #vysledky') && !document.getElementById('vysledky')?.hidden) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    zpet();
  }, true);
  // Kvíz, souboj nebo výprava pod otevřeným Listem jsou schované – klávesy 1–4, Enter, mezerník a šipky jim nepatří
  // (jinak by dítě v neviditelném kvízu odpovídalo). Psaní do polí a tlačítka v Listu fungují dál.
  window.addEventListener('keydown', (e) => {
    if (!otevreno || document.querySelector('dialog[open]') || e.target.closest?.('input, textarea, select, [contenteditable]')) return;
    const vyprava = document.getElementById('vyprava')?.hidden === false;
    if (/^[1-4]$/.test(e.key) || e.key === 'Enter' || e.key === ' ' || (vyprava && (e.key === 'ArrowLeft' || e.key === 'ArrowRight'))) e.stopPropagation();
  }, true);
  // Na telefonu jde List zavřít tahem dolů za hlavičku (nebo za obsah, když je odrolovaný nahoru).
  {
    let start = null;
    list.addEventListener('touchstart', (e) => {
      start = e.touches.length === 1 && innerWidth < 900 && !e.target.closest('.madlo-panelu') && (e.target.closest('.list-hlava') || obsah.scrollTop <= 0)
        ? { y: e.touches[0].clientY, t: Date.now() } : null;
    }, { passive: true });
    list.addEventListener('touchmove', (e) => {
      if (!start) return;
      const dy = e.touches[0].clientY - start.y;
      list.style.transform = dy > 0 ? `translateY(${Math.min(dy, 220)}px)` : '';
    }, { passive: true });
    list.addEventListener('touchend', (e) => {
      if (!start) return;
      const dy = (e.changedTouches[0]?.clientY ?? start.y) - start.y;
      list.style.transform = '';
      if (dy > 90 && Date.now() - start.t < 800) zavri();
      start = null;
    });
    list.addEventListener('touchcancel', () => { start = null; list.style.transform = ''; }, { passive: true });
  }
  // ------------------------------------------------------------------ dialogy (dávka 553)
  // Hlavičky skládají jednotlivá okna znovu i při změně obrazovky. Zpět, nadpis a zavření se čtou odděleně.
  {
    const hlidani = new WeakMap(); // otevřený dialog → MutationObserver jeho obsahu
    const doplnHlavicku = (d) => {
      const hlava = d.querySelector('.dialog-hlava');
      const zavrit = hlava?.querySelector('.zavrit') || d.querySelector(':scope > form > .zavrit, :scope > .lupa-hlava > .zavrit');
      if (zavrit && !zavrit.parentElement.querySelector(':scope > .dialog-hlas-zavrit')) {
        const hlas = tlacitkoNazvu(zavrit);
        hlas.classList.add('dialog-hlas-zavrit');
        zavrit.after(hlas);
      }
      if (!hlava) return;
      const text = hlava.querySelector('h2')?.closest('.dialog-hlava > *') || null;
      if (text && !text.classList.contains('dialog-hlava-text')) text.classList.add('dialog-hlava-text');
      const odkud = puvod.get(d);
      if (odkud && !hlava.querySelector('.dialog-zpet')) {
        hlava.prepend(sCtenimDialogu(h('button', {
          type: 'button', class: 'list-zpet dialog-zpet', 'aria-label': 'Zpět',
          onclick: () => {
            puvod.delete(d);
            d.close();
            vratZDlazdice(odkud);
          },
        }, '←')));
      }
      if (text && !hlava.querySelector('.dialog-hlas') && !text.querySelector('.tlacitko-hlas')) {
        const cti = tlacitkoHlas(h, () => hlava.querySelector('h2')?.textContent, 'Přečíst nadpis');
        cti.classList.add('dialog-hlas');
        const misto = zavrit ? [...hlava.children].find((c) => c.contains(zavrit)) : null;
        if (misto) misto.before(cti); else hlava.append(cti);
      }
    };
    new MutationObserver((zaznamy) => {
      for (const { target: d } of zaznamy) {
        if (!(d instanceof HTMLDialogElement)) continue;
        if (d.open) {
          if (platnyPuvod() && !puvod.has(d)) {
            puvod.set(d, spustenaDlazdice);
            spustenaDlazdice = null;
          }
          doplnHlavicku(d);
          if (!hlidani.has(d)) {
            const mo = new MutationObserver(() => doplnHlavicku(d));
            mo.observe(d, { childList: true, subtree: true });
            hlidani.set(d, mo);
          }
        } else {
          // Okno, které spustí hru (Skládačka: „Začít skládat“), předá ← panelu nebo oknu, které se hned otevře
          // (← v okně původ maže ještě před zavřením – pak se nepředává).
          const odkud = puvod.get(d);
          if (odkud) spustenaDlazdice = { ...odkud, cas: performance.now(), ceka: false };
          puvod.delete(d);
          hlidani.get(d)?.disconnect();
          hlidani.delete(d);
          d.querySelector('.dialog-zpet')?.closest('.dialog-volba-s-hlasem')?.remove();
        }
      }
    }).observe(document.body, { attributes: true, attributeFilter: ['open'], subtree: true });
    // Spuštěná dlaždice platí jen do další akce dítěte (jinak by ← dostal dialog, který dítě pak otevřelo odjinud).
    for (const typ of ['pointerdown', 'keydown']) {
      document.addEventListener(typ, (e) => {
        if (e.isTrusted && spustenaDlazdice && performance.now() - spustenaDlazdice.cas > 400) spustenaDlazdice = null;
      }, { capture: true, passive: true });
    }

    // Panely kvízu, výpravy, školy a skládačky (dávka 554) a her, které panel skládají za běhu (dávka 558): z dlaždice
    // ← vlevo nahoře – zavře panel jeho vlastním ✕ (kvíz si uloží rozehranou hru, výprava vrátí vrstvy…) a otevře List
    // na stránce, odkud dítě přišlo. Panel skládá obsah při každé obrazovce znovu, proto se ← doplní i po ní.
    // Souboj ne – jeho ✕ se nejdřív ptá, jestli skončit.
    const doplnPanel = (p) => {
      const odkud = puvod.get(p);
      if (p.hidden) return;
      if (odkud && !p.querySelector(':scope > .panel-zpet')) {
        p.classList.add('s-zpet');
        p.prepend(h('button', {
          type: 'button', class: 'list-zpet panel-zpet', 'aria-label': 'Zpět',
          onclick: () => {
            puvod.delete(p);
            const zavrit = p.querySelector(':scope > .zavrit');
            if (zavrit) zavrit.click(); else p.hidden = true;
            vratZDlazdice(odkud);
          },
        }, '←'));
      }
      for (const akce of p.querySelectorAll(':scope > .panel-zpet, :scope > .zavrit')) {
        if (akce.nextElementSibling?.classList.contains('panel-hlas-akce')) continue;
        const hlas = tlacitkoNazvu(akce);
        hlas.classList.add('panel-hlas-akce');
        akce.after(hlas);
      }
    };
    for (const p of ['kviz', 'vyprava', 'skola', 'hry-panel', 'souboj'].map((id) => document.getElementById(id)).filter(Boolean)) {
      new MutationObserver(() => doplnPanel(p)).observe(p, { childList: true });
      new MutationObserver(() => {
        if (!p.hidden) {
          if (p.id !== 'souboj' && platnyPuvod() && !puvod.has(p)) {
            puvod.set(p, spustenaDlazdice);
            spustenaDlazdice = null;
          }
          doplnPanel(p);
        } else {
          puvod.delete(p);
          p.classList.remove('s-zpet');
          p.querySelector(':scope > .panel-zpet + .panel-hlas-akce')?.remove();
          p.querySelector(':scope > .panel-zpet')?.remove();
        }
      }).observe(p, { attributes: true, attributeFilter: ['hidden'] });
    }
    // Hledačka, Hra na cestovatele a Souboj na dvou zařízeních při každé obrazovce starý panel odeberou a nový přidají
    // do stránky – původ se proto pamatuje podle druhu panelu. Nový panel téhož druhu ve stejné chvíli, kdy starý
    // zmizel, je jen další obrazovka téže hry: ← zůstane, List se kvůli ní nezavře.
    const ZA_BEHU = ['hledacka-panel', 'cestovatel-panel', 'dva-panel'];
    const puvodDruhu = new Map();
    const druhPanelu = (n) => (n.nodeType === 1 && n.classList.contains('panel') ? ZA_BEHU.find((c) => n.classList.contains(c)) : null);
    new MutationObserver((zaznamy) => {
      const odebrane = new Set();
      const pridane = [];
      for (const z of zaznamy) {
        for (const n of z.removedNodes) { const druh = druhPanelu(n); if (druh) odebrane.add(druh); }
        for (const n of z.addedNodes) { const druh = druhPanelu(n); if (druh) pridane.push([n, druh]); }
      }
      for (const [p, druh] of pridane) {
        if (!p.isConnected) continue;
        if (!odebrane.has(druh)) {
          if (platnyPuvod()) {
            puvodDruhu.set(druh, spustenaDlazdice);
            spustenaDlazdice = null;
          } else puvodDruhu.delete(druh);
          if (otevreno) zavri(false); // hra spuštěná odjinud (hlasem, zkratkou) – List jí uvolní místo
        }
        const odkud = puvodDruhu.get(druh);
        if (odkud) puvod.set(p, odkud);
        doplnPanel(p);
      }
      for (const druh of [...puvodDruhu.keys()]) if (!document.querySelector(`body > .panel.${druh}`)) puvodDruhu.delete(druh);
    }).observe(document.body, { childList: true });
  }

  // Když se otevře karta, kvíz, výprava, škola nebo hra (klepnutím do mapy, z hledání, zkratkou), List jim uvolní místo.
  {
    const panely = ['info', 'kviz', 'vyprava', 'skola', 'hry-panel', 'souboj'].map((id) => document.getElementById(id)).filter(Boolean);
    const mo = new MutationObserver((zaznamy) => {
      if (otevreno && zaznamy.some((z) => !z.target.hidden)) zavri(false);
    });
    for (const p of panely) mo.observe(p, { attributes: true, attributeFilter: ['hidden'] });
  }
  // Bez internetu / zase online: dlaždice, které potřebují internet, se ztlumí nebo zase rozsvítí.
  addEventListener('online', obnov);
  addEventListener('offline', obnov);

  // Vrstvy se změnily (přepínač, legenda, klávesa): na domově Objevuj obnovit počty a „Zapnuto“.
  let ceka = 0;
  function obnov() {
    if (!otevreno || ceka) return;
    ceka = requestAnimationFrame(() => {
      ceka = 0;
      if (!otevreno) return;
      telo.querySelectorAll('.list-dlazdice').forEach(obnovDlazdici);
      obnovRadyMap();
      const sek = telo.querySelector('[data-na-globu]');
      if (!sek) return;
      const zapnute = api.zapnute?.() || [];
      const zakladni = api.zapnute(true);
      const stare = sek.querySelector('.list-zapnuto');
      if ((stare?.dataset.stav || '') === klicZapnutych([...zapnute, ...zakladni])) return;
      // Načtení podkladů smí změnit štítky a počty, ale dítěti pod prstem musí zůstat stejná karta.
      for (const g of NA_GLOBU) {
        const tl = sek.querySelector(`.list-karta[data-stranka="vrstvy:${g.id}"]`);
        if (tl) pocetNaKarte(tl, g.vrstvy.filter((id) => zapnute.includes(id)).length);
      }
      const fokus = document.activeElement;
      const vratit = stare?.contains(fokus);
      const poradi = vratit ? [...stare.querySelectorAll('[data-vrstva]')].indexOf(fokus) : -1;
      const posun = obsah.scrollTop;
      const nove = stitkyVrstev(zapnute, zakladni, stare?.querySelector('details').open);
      if (nove && stare) stare.replaceWith(nove);
      else if (nove) sek.prepend(nove);
      else stare?.remove();
      if (vratit) {
        const nahrady = nove?.querySelectorAll('[data-vrstva]');
        const tl = nove?.querySelector(`[data-vrstva="${fokus.dataset.vrstva}"]`) || nahrady?.[poradi]
          || nahrady?.[poradi - 1] || nove?.querySelector('summary') || sek.querySelector('.list-karta');
        tl?.focus({ preventScroll: true });
      }
      obsah.scrollTop = posun;
    });
  }

  // Lišta Moje mapy: zvýraznit mapu, která je právě na glóbu (a ukázat/schovat 💾), fokus zůstane na stejném štítku.
  function obnovRadyMap() {
    const rady = telo.querySelectorAll('.list-mapy');
    const radky = telo.querySelectorAll('.list-mapa-radek');
    if (!rady.length && !radky.length) return;
    const m = api.mapy?.();
    // Stránka ⭐ Moje mapy: jen zvýraznění a 💾 – překreslení by vzalo fokus z políčka s názvem.
    for (const r of radky) r.querySelector('[aria-pressed]')?.setAttribute('aria-pressed', String(m?.aktivni === r.dataset.mapa));
    const ulozit = telo.querySelector('.list-mapa-ulozit');
    if (ulozit) ulozit.hidden = !m?.lzeUlozit;
    for (const stara of rady) {
      if (!m || stara.dataset.stav === stavRadyMap(m)) continue;
      const fokus = stara.contains(document.activeElement) ? document.activeElement.dataset.mapa || (document.activeElement.classList.contains('list-mapa-uloz') ? 'uloz' : '') : null;
      const nova = listaMap({ popisek: !!stara.closest('[data-na-globu]') });
      stara.replaceWith(nova);
      if (fokus != null) (nova.querySelector(fokus === 'uloz' ? '.list-mapa-uloz' : `[data-mapa="${fokus}"]`) || nova.querySelector('button'))?.focus({ preventScroll: true });
    }
  }

  // ------------------------------------------------------------------ Mapa Glóbusu (dávka 561)
  // Všechno, co glóbus umí, jako ostrovní svět (assets/mapa-globusu.js – načte se až při prvním otevření).
  // Otevře se nad Listem (🗺️ v hlavičce) a ukáže „📍 Tady jsi“ u stránky, odkud se otevřela. Dlaždice spuštěná
  // z mapy dostane ← zpátky na mapu – na stejné místo i se stejnou kartičkou – a mapa pak ← zpátky do Listu.
  let mapaModul = null;
  let mapaMod = null;
  let mapaZListu = null; // domov Listu, odkud se mapa otevřela (pro ← vrácené mapy)
  const dialogMapy = () => document.getElementById('mapa-globusu');
  function spustZMapy(klic, zpet) {
    puvod.delete(dialogMapy()); // ← mapy (z dlaždice) se nepředá hře, ta vede zpátky na mapu
    zaznamenejZacatek(klic);
    const zList = mapaZListu;
    const naMapu = () => {
      // Vrácená mapa dostane ← do Listu, odkud se původně otevřela.
      if (zList) spustenaDlazdice = { domov: zList, klic: 'mapaGlobusu', nazev: 'Mapa Glóbusu', cas: performance.now() };
      return zpet();
    };
    const spustena = spustenaDlazdice = { domov, klic, nazev: 'Mapa Glóbusu', cas: performance.now(), zpet: naMapu };
    zavri(false);
    const vysledek = api.spust(klic);
    if (typeof vysledek?.then === 'function') {
      spustena.ceka = true;
      const hotovo = () => { spustena.ceka = false; spustena.cas = performance.now(); };
      vysledek.then(hotovo, hotovo);
    }
    return vysledek;
  }
  const apiMapy = () => ({
    maAkci: (k) => api.maAkci(k),
    vrstva: (id) => api.vrstva?.(id) || null,
    zapnuta: (id) => !!api.zapnuta?.(id),
    prepniVrstvu: (id, zap) => api.prepniVrstvu?.(id, zap),
    spust: spustZMapy,
    oblibene: oblibeneDlazdice,
    prepniOblibenou: (k) => { prepniOblibenou(k); if (otevreno) prekresli(); },
    vyzkousene,
    doNabidky: (s) => { puvod.delete(dialogMapy()); otevri(s); },
    jenMale,
    oznam: (text, ms, klik) => api.oznam?.(text, ms, klik),
  });
  async function otevriMapu() {
    // Odkud: otevřená stránka Listu, nebo stránka s dlaždicí „Mapa Glóbusu“, ze které se právě spustila.
    const p = platnyPuvod();
    const odkud = otevreno ? stranka() : p ? zasobniky[p.domov]?.at(-1) || p.domov : null;
    mapaZListu = otevreno ? domov : p?.domov || null;
    mapaModul ||= import('./mapa-globusu.js?v=dab74465');
    mapaMod = await mapaModul;
    return mapaMod.otevriMapuGlobusu(apiMapy(), { cil: odkud });
  }
  const mapaTl = document.getElementById('list-mapa');
  if (mapaTl) {
    sHlasem(mapaTl);
    mapaTl.addEventListener('click', () => { otevriMapu(); });
  }

  return {
    otevri, zavri, zpet, obnov, prekresli, vratZDlazdice,
    // Mapa Glóbusu: otevře ji (nad Listem, je-li otevřený) – vrátí ovladač mapy; mapaGlobusu = ovladač otevřené mapy (test).
    mapa: otevriMapu,
    get mapaGlobusu() { return mapaMod?.aktivniMapa() || null; },
    // Karta otevřená z dlaždice (Náhodný stát…) si vezme původ pro své „← Zpět“ do Listu (app.js).
    prevezmiPuvod() {
      const p = platnyPuvod();
      spustenaDlazdice = null;
      return p;
    },
    get otevreny() { return otevreno; },
    get stranka() { return otevreno ? stranka() : null; },
    get domov() { return domov; },
  };
}
