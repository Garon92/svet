// Hlavní ovládání (dávka 549): dok 🚀 Objevuj · 🎯 Hraj · 🛂 Moje dole a jeden List – panel vlevo pod hlavičkou,
// na telefonu dole nad dokem. Stránky Listu: domov → skupina dlaždic, nebo skupina přepínačů „Na glóbu“ (to je
// dřívější panel Vrstvy, #vrstvy, přenesený do Listu). Hlavička je všude stejná: ← Zpět · název · ✕.
// Esc a Zpět v prohlížeči jdou o stránku zpět a z domova List zavřou. Klepnutí na dlaždici List zavře a spustí ji;
// dok ho otevře zase tam, kde dítě skončilo. Dialog z dlaždice má stejnou hlavičku: ← zpátky na stránku Listu,
// název, 🔊 a ✕ (dávka 553); panel kvízu, výpravy, školy a skládačky z dlaždice má ← vlevo nahoře (dávka 554).
import { h } from './dom.js?v=5ebfca0b';
import { sCtenimDialogu } from './dialog-cteni.js?v=5ebfca0b';
import { akceSCtenim, tlacitkoHlas, ztlum } from './hlas.js?v=5ebfca0b';
import { DOMOVY, JEN_ONLINE, NA_GLOBU, OBJEVUJ, PRO_PREDSKOLAKY, STARE_POLOZKY, oblibeneDlazdice, posledni, prepniOblibenou, vyzkousene, zapisPosledni } from './objevuj.js?v=5ebfca0b';

// Pro úplně nové návštěvníky (nic oblíbeného ani spuštěného) – tři věci, kterými se dá začít. 🆕 Nové se ukáže až potom
// (nováčkovi je nové všechno) a jen s tím, co dítě ještě nezkusilo.
const ZACNI = { objevuj: ['nahodnyStat', 'planety', 'dejiny'], hraj: ['kviz', 'den', 'pexeso'], moje: ['pas', 'avatar', 'nastaveni'] };
// Stránky Na glóbu bez skupiny v NA_GLOBU: vzhled mapy (podklad, názvy, hranice, 3D) a uložení do zařízení.
const DALSI_STRANKY = { vzhled: { ikona: '⚙️', nazev: 'Vzhled mapy' }, offline: { ikona: '📥', nazev: 'Bez internetu' } };
const bezIkony = (t) => String(t).replace(/^\p{Extended_Pictographic}(‍\p{Extended_Pictographic}|️)*\s*/u, '');
const bezEmoji = (t) => String(t || '').replace(/\p{Extended_Pictographic}(‍\p{Extended_Pictographic}|️)*/gu, '').replace(/ ✓$/, '').replace(/\s+/g, ' ').trim();
const veta = (jmeno, popis) => (popis ? `${jmeno}: ${popis}.` : `${jmeno}.`).replace(/([.!?…])\.$/, '$1');
function hlasAkce(nazev, text) {
  const tl = tlacitkoHlas(h, text, `Přečíst: ${bezEmoji(nazev)}`);
  tl.classList.add('list-hlas-akce');
  return tl;
}
function sHlasem(prvek, nazev, text) {
  return akceSCtenim(prvek, bezEmoji(nazev), text, 'list-par', { znacka: 'div', tridaHlasu: 'list-hlas-akce' });
}

/**
 * @param {object} api
 *   spust(klic) – spustí dlaždici (akce z app.js), maAkci(klic), aktivni(klic) → zapnutý režim (✓),
 *   vypni(klic, jenZjistit) → druhé klepnutí na zapnutý režim ho vypne, nove() → klíče z „Co je nového“,
 *   vrstva(id) → { nazev, ikona } nebo null (skrytá vrstva), zapnute() → id zapnutých vrstev z Na glóbu,
 *   vypniVrstvu(id), vychozi() → vypne, co je navíc, zavriKartu(), skryta(id) → vrstva ze skrytého tématu (Pro rodiče)
 */
export function vytvorOvladani(api) {
  const list = document.getElementById('list');
  const obsah = list.querySelector('.list-obsah');
  const telo = document.getElementById('list-telo');
  const nadpis = document.getElementById('list-nadpis');
  const zpetTl = document.getElementById('list-zpet');
  const vrstvyEl = document.getElementById('vrstvy');
  // 🔊 v hlavičce přečte celou stránku (pro děti, které ještě nečtou samy) – je vidět jen s českým hlasem.
  const hlasTl = tlacitkoHlas(h, () => textStranky(), 'Přečíst, co tu je');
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
  const rozbaleneOblibene = new Set();
  let domov = 'objevuj';
  let otevreno = false;
  let vseProMale = false;
  // Domov, ve kterém dítě právě klepnulo na dlaždici – jen po dobu jejího spuštění (stránka, kterou dlaždice otevře,
  // patří do stejného domova; cokoli odjinud se otevře ve svém).
  let zDlazdice = null;
  // Dlaždice, kterou dítě právě spustilo – dialog, který se po ní otevře, dostane ← zpátky na tuhle stránku Listu.
  let spustenaDlazdice = null;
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
  const sHlasemZpet = sHlasem(zpetTl, 'Zpět', () => `Zpět. Vrátíš se do nabídky ${popisStranky(zasobniky[domov].at(-2) || domov).nazev}.`);
  sHlasem(zavritTl, 'Zavřít nabídku', 'Zavřít nabídku. Vrátíš se na mapu.');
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
  const textyDlazdic = new WeakMap();
  function obnovDlazdici(tl) {
    const klic = tl.dataset.klic;
    const zapnuto = !!api.aktivni?.(klic);
    const bezSite = !navigator.onLine && JEN_ONLINE.has(klic);
    if (tl.classList.contains('zapnuto') === zapnuto && tl.classList.contains('bez-internetu') === bezSite) return;
    const [nazev, popis] = textyDlazdic.get(tl);
    tl.classList.toggle('zapnuto', zapnuto);
    tl.classList.toggle('bez-internetu', bezSite);
    tl.querySelector('strong').textContent = zapnuto ? nazev + ' ✓' : nazev;
    tl.querySelector('small').textContent = zapnuto && api.vypni?.(klic, true) ? 'Zapnuto – klepnutím vypneš.'
      : bezSite ? '📶 Potřebuje internet – teď nefunguje.' : popis;
  }
  function dlazdice([ikona, nazev, popis, klic], barva) {
    const oblibena = oblibeneDlazdice().includes(klic);
    const polozka = h('div', { class: 'list-polozka' },
      h('button', {
        type: 'button', class: 'list-dlazdice', 'data-klic': klic,
        style: barva ? `--barva-skupiny:${barva}` : null,
        onclick: (e) => {
          zapisPosledni(klic);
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
      }, h('span', { class: 'list-ikona', 'aria-hidden': 'true' }, ikona),
      h('span', { class: 'list-text' }, h('strong', {}, nazev), h('small', {}, popis))),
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
    tl.after(hlasAkce(nazev, () => {
      const stav = bezEmoji(tl.querySelector('small').textContent);
      const akce = tl.classList.contains('bez-internetu') || (api.aktivni?.(klic) && api.vypni?.(klic, true)) ? '' : ' Klepnutím tuto činnost otevřeš.';
      return veta(bezEmoji(nazev), stav) + akce + (oblibena ? ' Hvězdičkou ji odebereš z oblíbených.' : ' Hvězdičkou ji přidáš do oblíbených.');
    }));
    textyDlazdic.set(tl, [nazev, popis]);
    obnovDlazdici(tl);
    return polozka;
  }
  const barvaKlice = new Map(OBJEVUJ.flatMap((s) => s.polozky.map((p) => [p[3], s.barva])));
  const mrizka = (polozky) => h('div', { class: 'list-seznam' }, ...polozky.map((p) => dlazdice(p, barvaKlice.get(p[3]))));
  const sekce = (nazev, obsahSekce, data = {}) => h('section', { class: 'list-sekce', ...data }, nazev ? h('h3', {}, nazev) : null, obsahSekce);
  function karta(cil, ikona, nazev, podtitul, { barva = null, pocet = 0 } = {}) {
    const tl = h('button', {
      type: 'button', class: 'list-karta', 'data-stranka': cil, style: barva ? `--barva-skupiny:${barva}` : null,
      onclick: () => jdi(cil),
    }, h('span', { class: 'list-karta-ikona', 'aria-hidden': 'true' }, ikona),
    h('span', { class: 'list-karta-text' }, h('strong', {}, nazev), podtitul ? h('small', {}, podtitul) : null));
    if (pocet) pocetNaKarte(tl, pocet);
    return sHlasem(tl, nazev, () => {
      const popis = bezEmoji(tl.querySelector('small')?.textContent).replace(/ · /g, ', ');
      const zapnute = tl.querySelector('.list-karta-pocet')?.textContent;
      return veta(bezEmoji(nazev), popis) + ` Otevřeš ${cil.startsWith('vrstvy:') ? 'nastavení mapy' : 'nabídku činností'}.` + (zapnute ? ` Počet zapnutých vrstev: ${zapnute}.` : '');
    });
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
    const podle = new Map(OBJEVUJ.filter((s) => s.domov === id).flatMap((s) => polozkySkupiny(s)).map((p) => [p[3], p]));
    // Oblíbené a naposledy z doby před dávkou 549: dlaždice, ze kterých je dnes přepínač Na glóbu (sopky, hrady…),
    // zůstanou v Objevuj jako dlaždice – dítěti nezmizí.
    const stare = id === 'objevuj' && !jenMale() ? STARE_POLOZKY.filter((p) => api.maAkci(p[3])).map((p) => [p[3], p]) : [];
    const sDrivejsimi = new Map([...stare, ...podle]);
    const vyber = (klice, uz, kolik, mapa = podle) => klice.filter((k) => mapa.has(k) && !uz.has(k)).slice(0, kolik);
    const rychle = [];
    const casti = [];
    const zkusene = vyzkousene();
    if (!oblibeneDlazdice().length && !zkusene.length) {
      const zacni = vyber(ZACNI[id] || [], new Set(), 3);
      if (zacni.length) rychle.push(sekce('👋 Začni třeba tady', mrizka(zacni.map((k) => podle.get(k))), { 'data-rychle': 'zacni' }));
    } else {
      const uz = new Set();
      const oblibene = vyber(oblibeneDlazdice(), uz, 12, sDrivejsimi);
      oblibene.forEach((k) => uz.add(k));
      const nedavne = vyber(posledni(), uz, 3, sDrivejsimi);
      nedavne.forEach((k) => uz.add(k));
      const nove = vyber([...new Set(api.nove?.() || [])].filter((k) => !zkusene.includes(k)), uz, 2);
      if (oblibene.length) {
        const seznam = mrizka(oblibene.map((k) => sDrivejsimi.get(k)));
        const nazev = '⭐ Moje oblíbené';
        casti.push(oblibene.length <= 3 ? sekce(nazev, seznam, { 'data-rychle': 'oblibene' })
          : sHlasem(h('details', {
            class: 'list-oblibene', 'data-rychle': 'oblibene', open: rozbaleneOblibene.has(id),
            ontoggle: ({ currentTarget: d }) => {
              if (!d.isConnected) return;
              if (d.open) rozbaleneOblibene.add(id);
              else rozbaleneOblibene.delete(id);
            },
          }, h('summary', {}, h('span', {}, nazev), ' (' + oblibene.length + ')'), seznam), 'Moje oblíbené',
          () => `Moje oblíbené. ${seznam.closest('details').open ? 'Sbalíš' : 'Rozbalíš'} seznam svých oblíbených činností.`));
      }
      if (nedavne.length) rychle.push(sekce('🕘 Naposledy', mrizka(nedavne.map((k) => sDrivejsimi.get(k))), { 'data-rychle': 'naposledy' }));
      if (nove.length) rychle.push(sekce('🆕 Nové', mrizka(nove.map((k) => podle.get(k))), { 'data-rychle': 'nove' }));
    }
    const karty = skupiny.map((s) => karta(`skupina:${s.id}`, s.ikona, bezIkony(s.nazev), s.popis, { barva: s.barva }));
    casti.push(sekce(id === 'objevuj' ? '🔭 Poznávej' : null, h('div', { class: 'list-karty' }, ...karty), { 'data-karty': id }));
    if (id === 'objevuj') casti.push(naGlobuSekce());
    casti.push(...rychle);
    if (document.body.classList.contains('predskolak')) casti.push(tlacitkoProMale());
    return casti;
  }

  function naGlobuSekce() {
    const zapnute = api.zapnute?.() || [];
    const karty = NA_GLOBU.map((g) => {
      const vrstvy = g.vrstvy.filter((id) => api.vrstva(id));
      if (!vrstvy.length) return null;
      const pocet = g.vrstvy.filter((id) => zapnute.includes(id)).length;
      const ukazky = g.ukazky.filter(([id]) => vrstvy.includes(id)).map(([, nazev]) => h('span', {}, nazev));
      const popis = ukazky.length ? ukazky.flatMap((vzorek, i) => i ? [' · ', vzorek] : [vzorek]) : bezIkony(api.vrstva(vrstvy[0]).nazev);
      return karta(`vrstvy:${g.id}`, g.ikona, g.nazev, popis, { pocet });
    }).filter(Boolean);
    karty.push(karta('vrstvy:vzhled', DALSI_STRANKY.vzhled.ikona, DALSI_STRANKY.vzhled.nazev, 'Podklad a názvy'));
    return sekce('🗺️ Vrstvy mapy', [stitkyVrstev(zapnute), h('div', { class: 'list-karty' }, ...karty)], { 'data-na-globu': '1' });
  }

  function stitkyVrstev(zapnute) {
    // Co je zapnuté navíc: štítek = vypnout jednu vrstvu, ↺ = vypnout všechny navíc (stejně jako ✕ v legendě mapy).
    const stitky = zapnute.slice(0, 6).map((id) => {
      const v = api.vrstva(id);
      return v ? sHlasem(h('button', {
        type: 'button', class: 'list-stitek', 'data-vrstva': id, 'aria-label': `Vypnout: ${bezIkony(v.nazev)}`,
        onclick: () => api.vypniVrstvu(id),
      }, `${v.ikona} ${bezIkony(v.nazev)} ✕`), v.nazev, `${bezEmoji(v.nazev)}. Klepnutím vypneš tuto vrstvu na mapě.`) : null;
    }).filter(Boolean);
    return zapnute.length ? h('div', { class: 'list-zapnuto', 'data-stav': klicZapnutych(zapnute) },
      h('span', {}, `Zapnuto (${zapnute.length}):`), ...stitky, zapnute.length > stitky.length ? h('span', {}, '…') : null,
      zapnute.length > 1 ? sHlasem(h('button', { type: 'button', class: 'list-stitek list-vychozi', onclick: () => api.vychozi() }, '↺ Vypnout vše navíc'),
        'Vypnout vše navíc', 'Vypnout vše navíc. Z mapy odstraníš všechny přidané vrstvy.') : null) : null;
  }
  const klicZapnutych = (ids) => ids.map((id) => id === 'tema' ? api.vrstva(id)?.nazev : id).join('|');

  function tlacitkoProMale() {
    const napis = vseProMale ? '🧸 Zpátky jen pro malé' : '👀 Ukázat všechno (pro starší děti)';
    return h('div', { class: 'list-predskolak' }, sHlasem(h('button', {
      type: 'button', class: 'tlacitko-sekundarni objevuj-vse', onclick: () => { vseProMale = !vseProMale; prekresli(); },
    }, napis), napis, vseProMale ? 'V nabídce zůstanou jen činnosti pro malé děti.' : 'Ukážeš v nabídce i činnosti pro starší děti.'));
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
        casti.push(sHlasem(h('label', { class: 'list-tema' }, h('span', {}, 'Téma'), vyber), 'Téma',
          () => `Téma. Teď je vybráno ${bezEmoji(vyber.selectedOptions[0].textContent)}. Výběrem tématu zúžíš nabídku činností.`));
      }
      for (const p of podskupiny) if (!zvolene || p.nazev === zvolene) {
        casti.push(sekce(zvolene ? null : p.nazev, mrizka(p.polozky), { 'data-podskupina': p.nazev }));
      }
    } else casti.push(mrizka(polozkySkupiny(s)));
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

  // Co přečte 🔊: název stránky, pak dlaždice a karty (název: popis), na stránkách Na glóbu po pořádku poznámky,
  // tlačítka (Uložit do zařízení), podklady mapy (i který je vybraný), přepínače (i co je zapnuté) a tematickou mapu.
  function textStranky() {
    const vety = [`${popisStranky(stranka()).nazev}.`];
    const vidi = (el) => !el.closest('[hidden], details:not([open])');
    for (const el of telo.querySelectorAll('.list-dlazdice, .list-karta')) {
      const jmeno = vidi(el) && bezEmoji(el.querySelector('strong')?.textContent);
      if (jmeno) vety.push(veta(jmeno, bezEmoji(el.querySelector('small')?.textContent)));
    }
    for (const el of vrstvyEl.querySelectorAll('h3.vrstvy-podnadpis, p.poznamka, button:not(.tlacitko-hlas), .prepinac input[type="checkbox"], .podklad input[type="radio"], select')) {
      if (!vidi(el)) continue;
      if (el.matches('.podklad input')) {
        const p = el.closest('.podklad');
        const jmeno = bezEmoji(p.querySelector('strong')?.textContent);
        if (jmeno) vety.push(veta(el.checked ? `${jmeno} – vybráno` : jmeno, bezEmoji(p.querySelector('small')?.textContent)));
      } else if (el.matches('select')) {
        const vybrano = bezEmoji(el.selectedOptions[0]?.textContent);
        if (vybrano) vety.push(`${el.getAttribute('aria-label') || 'Vybráno'}: ${vybrano}.`);
      } else if (el.matches('input')) {
        const jmeno = bezEmoji(el.closest('.prepinac').querySelector('.prepinac-text')?.firstChild?.textContent);
        if (jmeno) vety.push(`${jmeno}${el.checked ? ' – zapnuto' : ''}.`);
      } else {
        const strong = el.querySelector('strong');
        const jmeno = bezEmoji(strong ? strong.textContent : el.textContent);
        if (jmeno) vety.push(veta(jmeno, strong ? bezEmoji(el.querySelector('small')?.textContent) : ''));
      }
    }
    return vety.join(' ');
  }

  // Přepínače staví mapa, volby uložení a filtry přibývají až po otevření nebo zapnutí vrstvy.
  // Hlas je vlastní tlačítko vedle prvku; klepnutí na něj nemění stav přepínače ani výběr.
  const cteniVrstev = 'label.prepinac, label.podklad, label.offline-cast, label.tema-rok-obal, select, details, button:not(.tlacitko-hlas)';
  function doplnHlasVrstvy(el) {
    if (el.parentElement?.classList.contains('list-par') || el.closest('section[hidden]')) return;
    const pole = el.querySelector('input');
    const nazev = bezEmoji(el.getAttribute('aria-label') || pole?.getAttribute('aria-label') || el.querySelector('.prepinac-text, strong, summary')?.textContent || el.textContent);
    if (!nazev) return;
    const text = () => {
      if (el.matches('select')) {
        const ucinek = el.id === 'tema-vyber' ? 'Vybereš, podle čeho se státy obarví.' : 'Vybereš, která místa se na mapě ukážou.';
        return `${nazev}. Vybráno: ${bezEmoji(el.selectedOptions[0]?.textContent)}. ${ucinek}`;
      }
      if (el.matches('details')) return `${nazev}. Klepnutím ${el.open ? 'sbalíš' : 'rozbalíš'} podrobnosti.`;
      if (pole?.type === 'range') return `Rok ${el.querySelector('strong')?.textContent}. Posunutím změníš rok zobrazený na mapě.`;
      if (pole?.type === 'radio') return veta(nazev, bezEmoji(el.querySelector('small')?.textContent)) + (pole.checked ? ' Tento podklad právě vidíš.' : ' Zvolíš tento podklad mapy.');
      if (pole?.type === 'checkbox') {
        if (el.matches('.offline-cast')) return `${nazev}. ${pole.checked ? 'Vybráno. Klepnutím vynecháš' : 'Klepnutím přidáš'} tuto část při ukládání do zařízení.`;
        if (pole.id === 'otaceni-prepinac') return `${nazev}. Klepnutím ${pole.checked ? 'zastavíš' : 'spustíš'} otáčení glóbu.`;
        return `${nazev}. ${pole.checked ? 'Zapnuto. Klepnutím vrstvu skryješ.' : 'Vypnuto. Klepnutím vrstvu zobrazíš na mapě.'}`;
      }
      if (el.id === 'offline-ulozit') return `${bezEmoji(el.textContent)}. Uložíš vybrané části glóbu pro použití bez internetu.`;
      if (el.matches('.legenda-staty .stitek')) return `${nazev}. Otevřeš kartu tohoto státu.`;
      if (el.matches('.legenda-polozka')) return `${nazev}. Otevřeš kartu této krajiny.`;
      return veta(nazev, el.title || 'Přepneš zobrazení glóbu');
    };
    sHlasem(el, nazev, text);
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
    if (s !== vykreslena) ztisList();
    vykreslena = s;
    list.dataset.stranka = s;
    list.dataset.domov = domov;
    const { ikona, nazev } = popisStranky(s);
    nadpis.replaceChildren(h('span', { class: 'list-nadpis-ikona', 'aria-hidden': 'true' }, ikona), h('span', {}, nazev));
    zpetTl.hidden = zasobniky[domov].length < 2;
    sHlasemZpet.hidden = zpetTl.hidden;
    if (!zpetTl.hidden) {
      const predchozi = zasobniky[domov].at(-2);
      const rodic = DOMOVY.find((d) => d.id === predchozi);
      zpetTl.replaceChildren(h('span', { 'aria-hidden': 'true' }, '←'), h('span', { class: rodic ? 'jen-ctecka' : null }, 'Zpět'));
      if (rodic) zpetTl.append(h('span', {}, rodic.nazev));
      zpetTl.removeAttribute('aria-label');
      zpetTl.removeAttribute('title');
    }
    const vrstvy = s.startsWith('vrstvy:') ? s.slice(7) : null;
    if (DOMOVY.some((d) => d.id === s)) telo.replaceChildren(...domovska(s));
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
   * naGlobu: domov Objevuj od začátku a odrolovaný na Na glóbu (klávesa V, dřívější tlačítko Vrstvy).
   */
  function otevri(cil = domov, { fokus = true, naGlobu = false } = {}) {
    zapamatujPosun();
    if (DOMOVY.some((d) => d.id === cil)) {
      domov = cil;
      if (naGlobu) {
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
    if (naGlobu) telo.querySelector('[data-na-globu]')?.scrollIntoView({ block: 'start' });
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
    posunuti.delete(odkud);
    if (odkud.startsWith('skupina:')) temata.delete(odkud.slice(8));
    vykresli({ fokus: true });
    const dlazdice = odkazyZDlazdic.get(stranka());
    odkazyZDlazdic.delete(stranka());
    const selektor = dlazdice?.cil === odkud ? `.list-dlazdice[data-klic="${dlazdice.klic}"]` : `.list-karta[data-stranka="${odkud}"]`;
    telo.querySelector(selektor)?.focus({ preventScroll: true });
  }
  function vratZDlazdice(odkud) {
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
    if (e.target.closest?.('.hledani') && !document.getElementById('vysledky')?.hidden) return;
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
      start = e.touches.length === 1 && innerWidth < 900 && (e.target.closest('.list-hlava') || obsah.scrollTop <= 0)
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
  }
  // ------------------------------------------------------------------ dialogy (dávka 553)
  // Hlavičky skládají jednotlivá okna znovu i při změně obrazovky. Zpět, nadpis a zavření se čtou odděleně.
  {
    const puvod = new WeakMap(); // otevřený dialog → { domov, nazev } (stránka Listu, odkud se otevřel)
    const hlidani = new WeakMap(); // otevřený dialog → MutationObserver jeho obsahu
    const doplnHlavicku = (d) => {
      const hlava = d.querySelector('.dialog-hlava');
      const zavrit = hlava?.querySelector('.zavrit') || d.querySelector(':scope > form > .zavrit, :scope > .lupa-hlava > .zavrit');
      if (zavrit && !zavrit.parentElement.querySelector(':scope > .dialog-hlas-zavrit')) {
        const popis = zavrit.getAttribute('aria-label') || 'Zavřít';
        const hlas = tlacitkoHlas(h, popis, `Přečíst: ${popis}`);
        hlas.classList.add('dialog-hlas-zavrit');
        zavrit.after(hlas);
      }
      if (!hlava) return;
      const text = hlava.querySelector('h2')?.closest('.dialog-hlava > *') || null;
      if (text && !text.classList.contains('dialog-hlava-text')) text.classList.add('dialog-hlava-text');
      const odkud = puvod.get(d);
      if (odkud && !hlava.querySelector('.dialog-zpet')) {
        const popis = `Zpět: ${odkud.nazev}`;
        hlava.prepend(sCtenimDialogu(h('button', {
          type: 'button', class: 'list-zpet dialog-zpet', 'aria-label': popis,
          onclick: () => {
            puvod.delete(d);
            d.close();
            vratZDlazdice(odkud);
          },
        }, '←'), popis));
      }
      if (text && !hlava.querySelector('.dialog-hlas') && !text.querySelector('.tlacitko-hlas')) {
        // Některá okna mají delší popis v rolovatelném obsahu pod hlavičkou.
        const cti = tlacitkoHlas(h, () => {
          const casti = new Set(hlava.querySelectorAll('h2, p'));
          for (const id of (d.getAttribute('aria-describedby') || '').split(/\s+/)) {
            const popis = document.getElementById(id);
            if (popis) casti.add(popis);
          }
          return [...casti].filter((x) => !x.closest('button, form') && x.querySelector('button')?.textContent.trim() !== x.textContent.trim())
            .map((x) => bezIkony(x.textContent.trim())).filter(Boolean).join('. ');
        }, 'Přečíst nadpis');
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
          type: 'button', class: 'list-zpet panel-zpet', 'aria-label': `Zpět: ${odkud.nazev}`,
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
        const popis = akce.getAttribute('aria-label') || 'Zavřít';
        const hlas = tlacitkoHlas(null, popis, `Přečíst: ${popis}`);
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
      const sek = telo.querySelector('[data-na-globu]');
      if (!sek) return;
      const zapnute = api.zapnute?.() || [];
      const stare = sek.querySelector('.list-zapnuto');
      if ((stare?.dataset.stav || '') === klicZapnutych(zapnute)) return;
      // Načtení podkladů smí změnit štítky a počty, ale dítěti pod prstem musí zůstat stejná karta.
      for (const g of NA_GLOBU) {
        const tl = sek.querySelector(`.list-karta[data-stranka="vrstvy:${g.id}"]`);
        if (tl) pocetNaKarte(tl, g.vrstvy.filter((id) => zapnute.includes(id)).length);
      }
      const fokus = document.activeElement;
      const vratit = stare?.contains(fokus);
      const nove = stitkyVrstev(zapnute);
      if (nove) sek.querySelector('.list-karty').before(nove);
      stare?.remove();
      if (vratit) {
        const tl = nove?.querySelector(`[data-vrstva="${fokus.dataset.vrstva}"]`) || nove?.querySelector('button') || sek.querySelector('.list-karta');
        tl?.focus({ preventScroll: true });
      }
    });
  }

  return {
    otevri, zavri, zpet, obnov, prekresli, vratZDlazdice,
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
