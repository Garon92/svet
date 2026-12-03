// Zeměpisné minihry (druhá stovka): Výš nebo níž?, Co je dál na sever?, Šibenice s balónky, Slovní fotbal,
// Osmisměrka (státy, města, řeky, hory, Česko), Seřaď státy podle velikosti, Odhadni vzdálenost, Kolik lidí tam žije?, Kdo jsem?, Balónky s vlajkami a Stavitel mostů. Hrají se v okně, data jsou ze státních údajů.
import { h } from './dom.js?v=c7aa6bba';
import { ctiNahlas, mluv, tlacitkoHlas } from './hlas.js?v=c7aa6bba';
import { oslava, zvuk } from './efekty.js?v=c7aa6bba';

const cislo = new Intl.NumberFormat('cs-CZ');
const nahodne = (pole) => pole[Math.floor(Math.random() * pole.length)];
function zamichej(pole) {
  const a = [...pole];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const bezDiakritiky = (t) => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
const RAD = Math.PI / 180;
const km = ([lo1, la1], [lo2, la2]) => 2 * 6371 * Math.asin(Math.sqrt(Math.sin(((la2 - la1) * RAD) / 2) ** 2 + Math.cos(la1 * RAD) * Math.cos(la2 * RAD) * Math.sin(((lo2 - lo1) * RAD) / 2) ** 2));

let okno = null;
// Každá nová minihra dostane číslo – zpožděné „další kolo“ staré hry pak nic nepřekreslí
// a zavřené okno se samo znovu neotevře.
let generace = 0;
const dalsiKolo = (g, fn, ms) => setTimeout(() => { if (okno?.open && g === generace) fn(); }, ms);
function obrazovka(nadpis, popis, ...obsah) {
  if (!okno) {
    okno = h('dialog', { id: 'minihry', class: 'dialog dialog-nastroj', 'aria-labelledby': 'minihry-nadpis' });
    okno.addEventListener('click', (e) => { if (e.target === okno) okno.close(); });
    document.body.append(okno);
  }
  okno.replaceChildren(
    h('div', { class: 'dialog-hlava' }, h('div', {}, h('h2', { id: 'minihry-nadpis' }, nadpis), popis ? h('p', {}, popis) : null),
      h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))),
    h('div', { class: 'nastroj-obsah' }, ...obsah));
  if (!okno.open) okno.showModal();
  return okno;
}
const staty = (info, min = 1e6) => Object.entries(info).filter(([, s]) => s.stat && s.iso2 && (s.obyvatel || 0) >= min).map(([id, s]) => ({ id, ...s }));
const vlajka = (s) => (s.iso2 ? h('img', { class: 'vlajka', src: `data/vlajky/${s.iso2}.png`, alt: '' }) : null);

// ------------------------------------------------------------------ Balónky s vlajkami
// Balónky s vlajkami stoupají vzhůru – klepni na ten se zadanou vlajkou, než uletí. 10 kol, každé o kousek rychlejší;
// mladší děti mají méně balónků a jen velké státy. Bez animací (omezený pohyb) balónky stojí a čeká se na klepnutí.
const KLIC_BALONKY = 'globus-balonky';
export function balonky({ info, vek }) {
  const g = ++generace;
  const pool = staty(info, vek === '5-7' ? 15e6 : 3e6);
  const KOL = 10;
  const klid = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || document.body.classList.contains('p-bezAnimaci');
  let kolo = 0;
  let body = 0;
  const nejlepsi = Number((() => { try { return localStorage.getItem(KLIC_BALONKY); } catch { return 0; } })()) || 0;
  const otazka = h('p', { class: 'minihra-otazka' });
  const plocha = h('div', { class: `balonky-plocha${klid ? ' bez-pohybu' : ''}` });
  const zprava = h('p', { class: 'kviz-zprava', 'aria-live': 'polite' });
  obrazovka('🎈 Balónky s vlajkami', `Klepni na balónek se správnou vlajkou, než uletí! Rekord: ${nejlepsi} z ${KOL}.`, otazka, plocha, zprava);
  const konec = () => {
    const novy = body > nejlepsi;
    if (novy) { try { localStorage.setItem(KLIC_BALONKY, String(body)); } catch { /* soukromé okno */ } }
    if (body >= 8) oslava();
    otazka.textContent = `Hotovo – ${body} z ${KOL} balónků!${novy && body ? ' Nový rekord! 🎉' : ''}`;
    plocha.replaceChildren();
    zprava.replaceChildren(h('button', { type: 'button', class: 'tlacitko-start', onclick: () => balonky({ info, vek }) }, '↺ Hrát znovu'));
  };
  const dalsi = () => {
    if (g !== generace || !okno?.open) return;
    if (kolo >= KOL) return konec();
    kolo += 1;
    const cil = nahodne(pool);
    const ostatni = zamichej(pool.filter((s) => s.id !== cil.id)).slice(0, vek === '5-7' ? 2 : 4);
    const vse = zamichej([cil, ...ostatni]);
    let hotovo = false;
    okno.dataset.cil = cil.id;
    otazka.textContent = `🎈 ${kolo}/${KOL}: Kde je vlajka – ${cil.name}?`;
    zprava.textContent = '';
    if (ctiNahlas()) mluv(`Kde je vlajka ${cil.name}?`);
    const ukonci = (text, ok) => {
      if (hotovo) return;
      hotovo = true;
      for (const b of plocha.querySelectorAll('.balonek')) {
        b.disabled = true;
        if (b.dataset.id === cil.id) b.classList.add(ok ? 'praskl' : 'spravny');
      }
      zprava.textContent = text;
      dalsiKolo(g, dalsi, ok ? 900 : 1700);
    };
    // Rychlost: první kolo asi 8 s přes plochu, poslední asi 4,5 s.
    const doba = Math.max(4.5, 8 - (kolo - 1) * 0.4);
    plocha.replaceChildren(...vse.map((s, i) => {
      const b = h('button', {
        type: 'button', class: 'balonek', 'data-id': s.id, 'aria-label': `Balónek ${i + 1}`,
        style: `left:${4 + (i * 92) / vse.length}%;animation-duration:${doba}s;animation-delay:${(Math.random() * 0.6).toFixed(2)}s`,
        onclick: (e) => {
          if (hotovo) return;
          if (s.id === cil.id) {
            body += 1;
            zvuk('ok');
            ukonci(`✅ Správně – ${cil.name}! (${body} b.)`, true);
          } else {
            zvuk('chyba');
            e.currentTarget.disabled = true;
            e.currentTarget.classList.add('spatne');
          }
        },
      }, vlajka(s), h('span', { class: 'balonek-provazek', 'aria-hidden': 'true' }));
      // Správný balónek uletěl – kolo končí (bez pohybu se čeká na klepnutí).
      if (s.id === cil.id && !klid) b.addEventListener('animationend', () => ukonci(`🎈 Uletěl! Vlajka ${cil.name} byla tahle.`, false));
      return b;
    }));
    return undefined;
  };
  dalsi();
  return { kola: KOL };
}

// ------------------------------------------------------------------ Výš nebo níž?
const VLASTNOSTI = [
  ['rozloha', 'je větší', (s) => s.rozloha, (v) => `${cislo.format(Math.round(v))} km²`],
  ['obyvatel', 'má víc obyvatel', (s) => s.obyvatel, (v) => `${cislo.format(Math.round(v / 1e5) / 10)} mil.`],
  ['hora', 'má vyšší nejvyšší horu', (s) => s.vrchol?.vyska, (v) => `${cislo.format(v)} m`],
];
// Kde je tepleji (E040): průměrná teplota měsíce v hlavním městě (podnebí 2001–2025) a proč – polokoule, rovník.
const MESICE_V = ['v lednu', 'v únoru', 'v březnu', 'v dubnu', 'v květnu', 'v červnu', 'v červenci', 'v srpnu', 'v září', 'v říjnu', 'v listopadu', 'v prosinci'];
const stupne = (v) => `${String(Math.round(v * 10) / 10).replace('.', ',').replace('-', '−')} °C`;
export function procTepleji(tepleji, chladneji, mesic) {
  const leto = [10, 11, 0, 1].includes(mesic); // listopad až únor: na jihu léto
  const zima = [4, 5, 6, 7].includes(mesic); // květen až srpen: na jihu zima
  if (tepleji.lat < 0 && chladneji.lat > 0 && leto) return `${tepleji.name} leží na jižní polokouli – tam je teď léto.`;
  if (tepleji.lat > 0 && chladneji.lat < 0 && zima) return `${chladneji.name} leží na jižní polokouli – tam je teď zima.`;
  if (Math.abs(tepleji.lat) < 15) return `${tepleji.name} leží blízko rovníku – tam je teplo celý rok.`;
  if (Math.abs(chladneji.lat) > Math.abs(tepleji.lat) + 8) return `${chladneji.name} leží dál od rovníku, blíž k pólu.`;
  return 'Rozhoduje i moře a hory – vysoko v horách bývá chladněji.';
}

export async function vysNiz({ info, data }) {
  const g = ++generace;
  const pool = staty(info, 2e6).filter((s) => s.rozloha && s.vrchol?.vyska);
  // Velká města (s okolím, přes milion lidí) – asi třetina kol porovná dvě města.
  let mesta = [];
  try {
    mesta = ((await data?.('mesta.json'))?.features || []).map((f) => f.properties).filter((p) => p.pop >= 1e6 && info[p.id]);
  } catch { /* bez měst jen státy */ }
  let podnebi = [];
  try {
    podnebi = ((await data?.('podnebi.json'))?.mesta || []).filter((m) => info[m.s] && Array.isArray(m.t) && Array.isArray(m.b));
  } catch { /* bez podnebí bez kola o teplotě */ }
  const mesic = new Date().getMonth();
  if (g !== generace) return;
  let serie = 0;
  let nejlepsi = Number((() => { try { return localStorage.getItem('globus-vysniz'); } catch { return 0; } })()) || 0;
  const kolo = () => {
    let vl;
    let otazka;
    let polozky;
    let text;
    const los = Math.random();
    if (mesta.length > 10 && los < 0.35) {
      // Dvě města, která se liší aspoň o desetinu – ať je odpověď jasná.
      let a;
      let b;
      do { [a, b] = zamichej(mesta).slice(0, 2); } while (Math.max(a.pop, b.pop) < Math.min(a.pop, b.pop) * 1.1);
      vl = 'mesto';
      otazka = 'má víc obyvatel (i s okolím)';
      text = (v) => `${cislo.format(Math.round(v / 1e5) / 10)} mil.`;
      polozky = [a, b].map((m) => ({ id: `m${m.mid}`, name: m.name, maly: info[m.id].name, iso2: info[m.id].iso2, hodnota: m.pop }));
    } else if (podnebi.length > 10 && los < 0.6) {
      // Dvě hlavní města, jejichž průměrná teplota v tomto měsíci se liší aspoň o 4 °C.
      let a;
      let b;
      do { [a, b] = zamichej(podnebi).slice(0, 2); } while (Math.abs(a.t[mesic] - b.t[mesic]) < 4);
      vl = 'teplo';
      otazka = `je ${MESICE_V[mesic]} průměrně tepleji`;
      text = stupne;
      polozky = [a, b].map((m) => ({ id: `t${m.s}`, name: m.n, maly: info[m.s].name, iso2: info[m.s].iso2, hodnota: m.t[mesic], lat: m.b[1] }));
    } else {
      const [vlastnost, ot, hodnota, txt] = nahodne(VLASTNOSTI);
      let [a, b] = zamichej(pool).slice(0, 2);
      if (hodnota(a) === hodnota(b)) [a, b] = zamichej(pool).slice(0, 2);
      vl = vlastnost;
      otazka = ot;
      text = txt;
      polozky = [a, b].map((s) => ({ id: s.id, name: s.name, iso2: s.iso2, hodnota: hodnota(s) }));
    }
    const [a, b] = polozky;
    const zprava = h('p', { class: 'kviz-zprava', 'aria-live': 'polite' });
    const karta = (x) => h('button', {
      type: 'button', class: 'minihra-karta', 'data-id': x.id, 'data-hodnota': String(x.hodnota), onclick: () => {
        const ok = x.hodnota >= (x === a ? b : a).hodnota;
        for (const el of okno.querySelectorAll('.minihra-karta')) {
          el.disabled = true;
          const y = el.dataset.id === a.id ? a : b;
          el.append(h('small', {}, text(y.hodnota)));
          el.classList.add(y.hodnota >= (y === a ? b : a).hodnota ? 'spravne' : 'spatne');
        }
        // U teploty i proč (polokoule, rovník) – a o chvilku déle na přečtení.
        const proc = vl === 'teplo' ? ` ${procTepleji(a.hodnota >= b.hodnota ? a : b, a.hodnota >= b.hodnota ? b : a, mesic)}` : '';
        if (ok) {
          serie += 1;
          zvuk('ok');
          if (serie > nejlepsi) { nejlepsi = serie; try { localStorage.setItem('globus-vysniz', String(nejlepsi)); } catch { /* nic */ } }
          zprava.textContent = `✅ Správně! Série: ${serie}.${proc}`;
          dalsiKolo(g, kolo, proc ? 3600 : 1600);
        } else {
          zvuk('chyba');
          zprava.replaceChildren(`❌ Série skončila na ${serie}. Rekord: ${nejlepsi}.${proc} `, h('button', { type: 'button', class: 'tlacitko-start', onclick: () => { serie = 0; kolo(); } }, '↺ Hrát znovu'));
          if (serie >= 5) oslava();
          serie = 0;
        }
      },
    }, vlajka(x), h('strong', {}, x.name), x.maly ? h('small', { class: 'minihra-maly' }, x.maly) : null);
    const ktery = vl === 'mesto' ? 'Které město' : vl === 'teplo' ? 'Ve kterém městě' : 'Který stát';
    obrazovka('⬆️ Výš nebo níž?', `Který stát je větší, lidnatější, má vyšší horu – které město má víc lidí a kde je tepleji? Kolik správně za sebou dáš? (rekord ${nejlepsi})`,
      h('p', { class: 'minihra-otazka' }, `${ktery} ${otazka}?`), h('div', { class: 'minihra-dve' }, karta(a), h('span', { class: 'minihra-vs' }, 'nebo'), karta(b)), zprava);
    okno.dataset.vlastnost = vl;
  };
  kolo();
}

// ------------------------------------------------------------------ Kdo jsem? (stát podle nápověd)
// Pět kol; v každém přibývají nápovědy od nejtěžší (světadíl a počet lidí) po vlajku. Čím dřív dítě stát
// pozná, tím víc bodů (5 → 1). Špatná odpověď odkryje další nápovědu.
const SVETADIL = {
  evropa: 'v Evropě', asie: 'v Asii', afrika: 'v Africe', severni_amerika: 'v Severní Americe', jizni_amerika: 'v Jižní Americe', oceanie: 'v Austrálii a Oceánii',
};
const lidi = (n) => (n >= 1e6 ? `asi ${cislo.format(Math.round(n / 1e5) / 10)} milionu lidí` : `asi ${cislo.format(Math.round(n / 1e3) * 1000)} lidí`);
function napovedyStatu(s, info) {
  const n = [`🌍 Ležím ${SVETADIL[s.kont] || 'na Zemi'} a žije tu ${lidi(s.obyvatel)}.`];
  if (s.vrchol?.nazev) n.push(`⛰️ Moje nejvyšší hora je ${s.vrchol.nazev}${s.vrchol.vyska ? ` (${cislo.format(s.vrchol.vyska)} m)` : ''}.`);
  else n.push(`📏 Mám rozlohu ${cislo.format(Math.round(s.rozloha || 0))} km².`);
  const sousede = (s.sousede || []).map((id) => info[id]?.name).filter(Boolean);
  n.push(sousede.length ? `🤝 Sousedím se ${sousede.length > 3 ? `státy ${zamichej(sousede).slice(0, 3).join(', ')} a dalšími` : `státy ${sousede.join(', ')}`}.`
    : '🌊 Po souši nesousedím s nikým – všude kolem je moře.');
  n.push(`💬 Mluví se tu ${s.jazyky?.[0] ? s.jazyky.slice(0, 2).join(' a ') : 'mnoha jazyky'} a platí se ${s.meny?.[0] || 'vlastní měnou'}.`);
  n.push(`🏙️ Moje hlavní město začíná na ${s.mesta[0][0]}…`);
  return n;
}
export function kdoJsem({ info }) {
  const g = ++generace;
  const pool = staty(info, 2e6).filter((s) => s.mesta?.[0] && SVETADIL[s.kont] && s.jazyky?.length);
  const KOL = 5;
  let kolo = 0;
  let body = 0;
  let nejlepsi = Number((() => { try { return localStorage.getItem('globus-kdojsem'); } catch { return 0; } })()) || 0;
  const hraj = () => {
    if (g !== generace) return;
    kolo += 1;
    const cil = nahodne(pool);
    const napovedy = napovedyStatu(cil, info);
    // Možnosti ze stejného světadílu – první nápověda pak nic nevyřadí a hádá se podle dalších.
    const jine = zamichej(pool.filter((s) => s.kont === cil.kont && s.id !== cil.id)).slice(0, 3);
    const moznosti = zamichej([cil, ...(jine.length === 3 ? jine : zamichej(pool.filter((s) => s.id !== cil.id)).slice(0, 3))]);
    let odkryto = 1;
    let konec = false;
    const seznam = h('ol', { class: 'kdojsem-napovedy' });
    const zprava = h('p', { class: 'kviz-zprava', 'aria-live': 'polite' });
    const dalsi = h('button', { type: 'button', class: 'tlacitko-sekundarni kdojsem-dalsi', onclick: () => odkryj() }, '💡 Další nápověda');
    const vlajkaCile = h('p', { class: 'kdojsem-vlajka', hidden: true }, vlajka(cil));
    const ukaz = () => {
      seznam.replaceChildren(...napovedy.slice(0, odkryto).map((t) => h('li', {}, t, tlacitkoHlas(h, t))));
      // Poslední nápověda je vlajka (za 1 bod).
      vlajkaCile.hidden = odkryto <= napovedy.length;
      dalsi.hidden = konec || odkryto > napovedy.length;
      dalsi.textContent = odkryto === napovedy.length ? '🏳️ Ukaž vlajku' : '💡 Další nápověda';
      if (ctiNahlas() && odkryto <= napovedy.length) mluv(napovedy[odkryto - 1]);
    };
    const odkryj = () => {
      if (konec) return;
      odkryto += 1;
      if (odkryto > napovedy.length + 1) return vyhodnot(null);
      ukaz();
      return undefined;
    };
    const vyhodnot = (tl) => {
      if (tl && tl.dataset.id !== cil.id) {
        zvuk('chyba');
        tl.disabled = true;
        tl.classList.add('spatne');
        zprava.textContent = '❌ To nejsem já – tady je další nápověda.';
        if (odkryto <= napovedy.length) { odkryto += 1; ukaz(); return; }
      }
      konec = true;
      const ok = !!tl && tl.dataset.id === cil.id;
      const ziskano = ok ? Math.max(1, napovedy.length + 2 - odkryto) : 0;
      body += ziskano;
      for (const b of okno.querySelectorAll('.kdojsem-moznost')) {
        b.disabled = true;
        if (b.dataset.id === cil.id) b.classList.add('ok');
      }
      vlajkaCile.hidden = false;
      dalsi.hidden = true;
      if (ok) zvuk('ok');
      const posledni = kolo >= KOL;
      zprava.replaceChildren(ok ? `✅ Ano, jsem ${cil.name}! +${ziskano} ${ziskano === 1 ? 'bod' : ziskano < 5 ? 'body' : 'bodů'}.` : `Byl jsem ${cil.name}.`, ' ',
        h('button', { type: 'button', class: 'tlacitko-start', onclick: () => (posledni ? vysledek() : hraj()) }, posledni ? 'Ukázat výsledek' : 'Další stát →'));
    };
    obrazovka('🕵️ Kdo jsem?', `Hádej stát podle nápověd – čím dřív, tím víc bodů. Kolo ${kolo} z ${KOL} · ${body} b.`,
      seznam, vlajkaCile, dalsi,
      h('div', { class: 'kviz-moznosti kdojsem-moznosti' }, ...moznosti.map((s) => h('button', {
        type: 'button', class: 'kviz-moznost kdojsem-moznost', 'data-id': s.id, onclick: (e) => vyhodnot(e.currentTarget),
      }, s.name))),
      zprava);
    okno.dataset.cil = cil.id;
    ukaz();
  };
  const vysledek = () => {
    const max = KOL * 6;
    const novy = body > nejlepsi;
    if (novy) { nejlepsi = body; try { localStorage.setItem('globus-kdojsem', String(body)); } catch { /* nic */ } }
    if (body >= KOL * 4) oslava();
    obrazovka('🕵️ Kdo jsem?', `Hotovo – ${body} z ${max} bodů.`,
      h('p', { class: 'minihra-otazka' }, `${body >= KOL * 4 ? '🏆 Jsi detektiv zeměpisu!' : body >= KOL * 2 ? '👍 Pěkné pátrání!' : 'Příště to půjde líp!'}${novy && body ? ' Nový rekord! 🎉' : ` Rekord: ${nejlepsi}.`}`),
      h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-start', onclick: () => kdoJsem({ info }) }, '↺ Hrát znovu')));
  };
  hraj();
}

// ------------------------------------------------------------------ Kdo sem nepatří? (tři státy mají něco společného)
// Světadíl, euro nebo dolar, úřední jazyk (jen jazyky aspoň čtyř států) – „vetřelec“ je u jazyka a měny ze stejného
// světadílu, ať se nedá hádat jen podle mapy.
const SKUPINY_NEPATRI = [
  { druh: 'kont', hodnoty: (s) => (SVETADIL[s.kont] ? [s.kont] : []), popis: (x) => `všechny tři leží ${SVETADIL[x]}` },
  { druh: 'mena', hodnoty: (s) => (s.meny || []).filter((m) => m === 'euro' || m === 'americký dolar'), popis: (x) => `ve všech třech se platí měnou ${x}` },
  { druh: 'jazyk', hodnoty: (s) => s.jazyky || [], popis: (x) => `ve všech třech je úředním jazykem ${x}` },
];
export function kdoNepatri({ info }) {
  const g = ++generace;
  const pool = staty(info, 1e6).filter((s) => SVETADIL[s.kont]);
  const skupiny = SKUPINY_NEPATRI.map((vl) => {
    const m = new Map();
    for (const s of pool) for (const x of vl.hodnoty(s)) { if (!m.has(x)) m.set(x, []); m.get(x).push(s); }
    return [vl, [...m.entries()].filter(([, st]) => st.length >= (vl.druh === 'jazyk' ? 4 : 3))];
  }).filter(([, k]) => k.length);
  const KOL = 6;
  let kolo = 0;
  let body = 0;
  let nejlepsi = Number((() => { try { return localStorage.getItem('globus-nepatri'); } catch { return 0; } })()) || 0;
  const vyber = () => {
    for (let pokus = 0; pokus < 60; pokus += 1) {
      const [vl, kandidati] = nahodne(skupiny);
      const [hodnota, clenove] = nahodne(kandidati);
      const tri = zamichej(clenove).slice(0, 3);
      const mimo = pool.filter((s) => !vl.hodnoty(s).includes(hodnota) && (vl.druh === 'kont' || s.kont === tri[0].kont));
      if (mimo.length) return { vl, hodnota, tri, vetrelec: nahodne(mimo) };
    }
    return null;
  };
  const hraj = () => {
    if (g !== generace) return;
    const k = vyber();
    if (!k) return;
    kolo += 1;
    const zprava = h('p', { class: 'kviz-zprava', 'aria-live': 'polite' });
    const karty = zamichej([...k.tri, k.vetrelec]);
    const tlacitka = karty.map((s) => h('button', {
      type: 'button', class: 'kviz-moznost nepatri-karta', 'data-id': s.id, onclick: (e) => {
        const ok = s.id === k.vetrelec.id;
        for (const b of okno.querySelectorAll('.nepatri-karta')) {
          b.disabled = true;
          if (b.dataset.id === k.vetrelec.id) b.classList.add('ok');
        }
        if (ok) { body += 1; zvuk('ok'); } else { zvuk('chyba'); e.currentTarget.classList.add('spatne'); }
        const vysvetleni = `${k.tri.map((x) => x.name).join(', ')} – ${k.vl.popis(k.hodnota)}. ${k.vetrelec.name} sem nepatří.`;
        const posledni = kolo >= KOL;
        zprava.replaceChildren(`${ok ? '✅ Správně!' : '❌ Kdepak.'} ${vysvetleni} `,
          h('button', { type: 'button', class: 'tlacitko-start', onclick: () => (posledni ? vysledek() : hraj()) }, posledni ? 'Ukázat výsledek' : 'Další kolo →'));
        if (ctiNahlas()) mluv(vysvetleni);
      },
    }, vlajka(s), h('span', {}, s.name)));
    obrazovka('🔍 Kdo sem nepatří?', `Tři státy mají něco společného – jeden ne. Který to je? Kolo ${kolo} z ${KOL} · ${body} b.`,
      h('div', { class: 'kviz-moznosti nepatri-mrizka' }, ...tlacitka), zprava);
    okno.dataset.vetrelec = k.vetrelec.id;
  };
  const vysledek = () => {
    const novy = body > nejlepsi;
    if (novy) { nejlepsi = body; try { localStorage.setItem('globus-nepatri', String(body)); } catch { /* nic */ } }
    if (body === KOL) oslava();
    obrazovka('🔍 Kdo sem nepatří?', `Hotovo – ${body} z ${KOL}.`,
      h('p', { class: 'minihra-otazka' }, `${body === KOL ? '🏆 Všechno správně!' : body >= KOL / 2 ? '👍 Bystré oko!' : 'Příště to půjde líp!'}${novy && body ? ' Nový rekord! 🎉' : ` Rekord: ${nejlepsi}.`}`),
      h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-start', onclick: () => kdoNepatri({ info }) }, '↺ Hrát znovu')));
  };
  hraj();
}

// ------------------------------------------------------------------ Co je dál na sever?
export async function naSever({ info, data }) {
  const g = ++generace;
  const m = await data('mesta.json');
  const hlavni = m.features.filter((f) => f.properties.typ === 'hl' && info[f.properties.id]?.stat);
  let body = 0;
  let otazka = 0;
  const SMERY = [['na sever', (p) => p[1]], ['na jih', (p) => -p[1]], ['na východ', (p) => p[0]], ['na západ', (p) => -p[0]]];
  const kolo = () => {
    if (otazka >= 8) {
      if (body >= 7) oslava();
      obrazovka('🧭 Co je dál…?', null, h('h3', {}, `${body} z 8 správně`), h('button', { type: 'button', class: 'tlacitko-start', onclick: () => { body = 0; otazka = 0; kolo(); } }, '↺ Hrát znovu'));
      return;
    }
    otazka += 1;
    const [smer, hodnota] = SMERY[otazka % 4];
    let [a, b] = zamichej(hlavni).slice(0, 2);
    while (Math.abs(hodnota(a.geometry.coordinates) - hodnota(b.geometry.coordinates)) < 2) [a, b] = zamichej(hlavni).slice(0, 2);
    const zprava = h('p', { class: 'kviz-zprava', 'aria-live': 'polite' });
    const karta = (f) => h('button', {
      type: 'button', class: 'minihra-karta', onclick: () => {
        const ok = hodnota(f.geometry.coordinates) > hodnota((f === a ? b : a).geometry.coordinates);
        if (ok) body += 1;
        zvuk(ok ? 'ok' : 'chyba');
        for (const el of okno.querySelectorAll('.minihra-karta')) el.disabled = true;
        const [x, y] = [a, b].sort((p, q) => hodnota(q.geometry.coordinates) - hodnota(p.geometry.coordinates));
        zprava.textContent = `${ok ? '✅' : '❌'} ${x.properties.name} (${info[x.properties.id].name}) je dál ${smer} než ${y.properties.name}.`;
        dalsiKolo(g, kolo, 2200);
      },
    }, vlajka(info[f.properties.id]), h('strong', {}, f.properties.name), h('small', {}, info[f.properties.id].name));
    obrazovka('🧭 Co je dál…?', `Otázka ${otazka} z 8 · ★ ${body}`, h('p', { class: 'minihra-otazka' }, `Které město je dál ${smer}?`),
      h('div', { class: 'minihra-dve' }, karta(a), h('span', { class: 'minihra-vs' }, 'nebo'), karta(b)), zprava);
  };
  kolo();
}

// ------------------------------------------------------------------ Šibenice s balónky
export function sibenice({ info }) {
  ++generace;
  const slovo = nahodne(staty(info, 5e6).map((s) => s.name).filter((n) => n.length >= 4 && n.length <= 14 && !/[-–]/.test(n)));
  const hledane = bezDiakritiky(slovo);
  const hadane = new Set();
  let chyby = 0;
  const MAX = 7;
  const vykresli = () => {
    const odhaleno = [...slovo].map((p, i) => (/[\p{L}]/u.test(p) && !hadane.has(hledane[i]) ? '_' : p)).join(' ');
    const vyhra = !odhaleno.includes('_');
    const prohra = chyby >= MAX;
    const balonky = h('p', { class: 'sibenice-balonky', 'aria-label': `Zbývá ${MAX - chyby} balónků` }, '🎈'.repeat(MAX - chyby) + '💥'.repeat(chyby));
    const klavesy = h('div', { class: 'sibenice-klavesy' }, ...'AÁBCČDĎEÉĚFGHIÍJKLMNŇOÓPQRŘSŠTŤUÚŮVWXYÝZŽ'.split('').filter((p) => p === bezDiakritiky(p) || false)
      .concat([]).map((p) => h('button', {
        type: 'button', class: 'stitek', disabled: hadane.has(p) || vyhra || prohra, onclick: () => {
          hadane.add(p);
          if (!hledane.includes(p)) { chyby += 1; zvuk('chyba'); } else zvuk('ok');
          vykresli();
        },
      }, p)));
    if (vyhra) { oslava(); mluv(`Správně, je to ${slovo}!`); }
    obrazovka('🎈 Hádej stát', 'Hádej písmena. Za každé špatné praskne balónek.', balonky,
      h('p', { class: 'sibenice-slovo', 'aria-live': 'polite' }, vyhra || prohra ? slovo : odhaleno),
      vyhra ? h('p', {}, '🎉 Uhodl(a) jsi to!') : prohra ? h('p', {}, `Byl to stát ${slovo}.`) : klavesy,
      vyhra || prohra ? h('button', { type: 'button', class: 'tlacitko-start', onclick: () => sibenice({ info }) }, 'Další stát') : null);
  };
  vykresli();
}

// ------------------------------------------------------------------ Slovní fotbal
export function slovniFotbal({ info }) {
  ++generace;
  const nazvy = new Map();
  for (const s of Object.values(info)) {
    if (!s.stat) continue;
    nazvy.set(bezDiakritiky(s.name), s.name);
    for (const m of s.mesta || []) nazvy.set(bezDiakritiky(m), m);
  }
  const pouzite = new Set();
  const historie = [];
  const posledni = (slovo) => { const p = bezDiakritiky(slovo).replace(/[^A-Z]/g, ''); return p.slice(-1); };
  const pocitac = (pismeno) => [...nazvy.entries()].find(([k]) => k.startsWith(pismeno) && !pouzite.has(k));
  let pismeno = nahodne('ABCDEFGHIJKLMNOPRSTUVZ'.split(''));
  const vykresli = (zprava = '') => {
    const pole = h('input', { type: 'text', class: 'denik-poznamka', placeholder: `Stát nebo hlavní město na „${pismeno}“`, 'aria-label': 'Tvoje slovo' });
    const tah = () => {
      const k = bezDiakritiky(pole.value.trim());
      if (!k) return;
      if (!nazvy.has(k)) return vykresli(`❓ „${pole.value.trim()}“ neznám – zkus stát nebo hlavní město.`);
      if (!k.startsWith(pismeno)) return vykresli(`Musí začínat na „${pismeno}“.`);
      if (pouzite.has(k)) return vykresli('To už tu bylo!');
      pouzite.add(k);
      historie.push(['🧒', nazvy.get(k)]);
      zvuk('ok');
      const odpoved = pocitac(posledni(k));
      if (!odpoved) {
        oslava();
        historie.push(['🤖', '…nic mě nenapadá! Vyhráváš!']);
        return vykresli('🎉 Počítač se vzdal!');
      }
      pouzite.add(odpoved[0]);
      historie.push(['🤖', odpoved[1]]);
      pismeno = posledni(odpoved[0]);
      return vykresli();
    };
    pole.addEventListener('keydown', (e) => { if (e.key === 'Enter') tah(); });
    obrazovka('⚽ Slovní fotbal', 'Napiš stát nebo hlavní město na poslední písmeno předchozího. Hraješ proti počítači.',
      h('ol', { class: 'fotbal-historie' }, ...historie.map(([kdo, t]) => h('li', {}, `${kdo} ${t}`))),
      h('div', { class: 'rodice-radek' }, pole, h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: tah }, 'Kopnout ⚽'),
        h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: () => {
          const n = pocitac(pismeno);
          historie.push(['💡', n ? `Nápověda: třeba ${n[1]}` : 'Na tohle písmeno už nic není.']);
          vykresli();
        } }, 'Nevím')),
      h('p', { class: 'kviz-zprava', 'aria-live': 'polite' }, zprava));
    pole.focus();
  };
  vykresli();
}

// ------------------------------------------------------------------ Osmisměrka
// Témata osmisměrky: [název, co hledat, slova]. Velikost podle věku (8, 10 nebo 12 políček) – dítě ji může změnit.
const SVETADIL_STATY = (kont) => (info) => staty(info, 1e6).filter((s) => kont.includes(s.kont)).map((s) => s.name);
export const TEMATA_OSMISMERKY = {
  evropa: ['🏰 Evropa', 'státy Evropy', SVETADIL_STATY(['evropa'])],
  afrika: ['🦁 Afrika', 'státy Afriky', SVETADIL_STATY(['afrika'])],
  asie: ['🐼 Asie', 'státy Asie', SVETADIL_STATY(['asie'])],
  amerika: ['🦅 Amerika', 'státy Ameriky', SVETADIL_STATY(['severni_amerika', 'jizni_amerika'])],
  mesta: ['🏙️ Hlavní města', 'hlavní města Evropy', (info) => staty(info, 1e6).filter((s) => s.kont === 'evropa' && s.mesta?.[0]).map((s) => s.mesta[0])],
  reky: ['🌊 Řeky', 'řeky světa a Česka', () => ['Nil', 'Amazonka', 'Dunaj', 'Vltava', 'Labe', 'Morava', 'Odra', 'Rýn', 'Volha', 'Kongo', 'Niger', 'Ganga',
    'Temže', 'Seina', 'Dněpr', 'Visla', 'Mekong', 'Indus', 'Eufrat', 'Tigris', 'Zambezi', 'Ohře', 'Jizera', 'Sázava', 'Dyje', 'Otava', 'Jenisej', 'Lena']],
  hory: ['⛰️ Hory', 'hory a pohoří', () => ['Everest', 'Sněžka', 'Praděd', 'Alpy', 'Andy', 'Himálaj', 'Karpaty', 'Pyreneje', 'Ural', 'Atlas', 'Elbrus', 'Etna',
    'Vesuv', 'Fudži', 'Olymp', 'Tatry', 'Šumava', 'Krkonoše', 'Jeseníky', 'Beskydy', 'Brdy', 'Klínovec', 'Ještěd', 'Říp', 'Kavkaz']],
  cesko: ['🇨🇿 Česko', 'města Česka', () => ['Praha', 'Brno', 'Ostrava', 'Plzeň', 'Liberec', 'Olomouc', 'Jihlava', 'Zlín', 'Pardubice', 'Kladno', 'Most', 'Opava',
    'Tábor', 'Písek', 'Cheb', 'Kolín', 'Děčín', 'Třebíč', 'Znojmo', 'Teplice', 'Karviná', 'Přerov', 'Trutnov', 'Prostějov']],
};
const VELIKOSTI_OSMISMERKY = { 8: ['Malá', 5], 10: ['Střední', 7], 12: ['Velká', 9] };
const escHtml = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// Osmisměrka na papír: A4 s mřížkou a slovy, na druhé stránce řešení (pro rodiče).
function tiskOsmismerky(mrizka, umistena, coHledat) {
  const N = mrizka.length;
  const vSlove = new Set();
  for (const u of umistena) for (let i = 0; i < u.w.length; i += 1) vSlove.add(`${u.r + u.dr * i},${u.c + u.dc * i}`);
  const tabulka = (reseni) => `<table class="mrizka">${mrizka.map((radek, r) => `<tr>${radek.map((p, c) => `<td${reseni && vSlove.has(`${r},${c}`) ? ' class="r"' : ''}>${escHtml(p)}</td>`).join('')}</tr>`).join('')}</table>`;
  const slova = `<ul class="slova">${umistena.map((u) => `<li>${escHtml(u.w)}</li>`).join('')}</ul>`;
  const bunka = Math.floor(150 / N);
  const html = `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Osmisměrka</title><style>
@page{size:A4;margin:14mm}body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;margin:0}h1{font-size:24px;margin:0 0 2mm}
.uvod{margin:0 0 6mm;color:#444}.mrizka{border-collapse:collapse;margin:0 auto}.mrizka td{width:${bunka}mm;height:${bunka}mm;border:1px solid #888;text-align:center;
vertical-align:middle;font-size:${Math.round(bunka * 2.1)}px;font-weight:700}.mrizka td.r{background:#ffe08a}.slova{columns:3;font-size:17px;font-weight:700;margin:8mm 0 0;padding-left:5mm}
.reseni{page-break-before:always}.pata{margin-top:8mm;font-size:11px;color:#777}</style></head><body>
<h1>🔤 Osmisměrka</h1><p class="uvod">Najdi ${escHtml(coHledat)} – slova vedou vodorovně, svisle i šikmo, dopředu i pozpátku. Nalezené slovo zakroužkuj.</p>
${tabulka(false)}${slova}<p class="pata">Glóbus – atlas světa česky</p>
<div class="reseni"><h1>Řešení</h1>${tabulka(true)}</div></body></html>`;
  const ram = document.createElement('iframe');
  ram.className = 'tisk-ramec';
  ram.setAttribute('aria-hidden', 'true');
  ram.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0';
  document.body.append(ram);
  ram.contentDocument.open();
  ram.contentDocument.write(html);
  ram.contentDocument.close();
  setTimeout(() => { try { ram.contentWindow.print(); } catch { /* nic */ } setTimeout(() => ram.remove(), 60_000); }, 600);
  if (window.globus) window.globus.posledniTiskOsmismerky = ram;
  return ram;
}
const KLIC_OSMISMERKA = 'globus-osmismerka';
export function osmismerka({ info, tema, n, vek }) {
  ++generace;
  let ulozene = {};
  try { ulozene = JSON.parse(localStorage.getItem(KLIC_OSMISMERKA) || '{}') || {}; } catch { /* nic */ }
  const T = TEMATA_OSMISMERKY[tema] ? tema : TEMATA_OSMISMERKY[ulozene.tema] ? ulozene.tema : 'evropa';
  const N = VELIKOSTI_OSMISMERKY[n] ? Number(n) : VELIKOSTI_OSMISMERKY[ulozene.n] ? Number(ulozene.n) : vek === '5-7' ? 8 : vek === '11+' ? 12 : 10;
  try { localStorage.setItem(KLIC_OSMISMERKA, JSON.stringify({ tema: T, n: N })); } catch { /* soukromé okno */ }
  const [, coHledat, zdroj] = TEMATA_OSMISMERKY[T];
  // Slova napřeskáčku; když se některé do mřížky nevejde, vezme se další (ať jich je pořád dost).
  const slova = zamichej([...new Set(zdroj(info).map((x) => bezDiakritiky(x).replace(/[^A-Z]/g, '')))].filter((w) => w.length >= 3 && w.length <= N));
  const cil = VELIKOSTI_OSMISMERKY[N][1];
  const mrizka = Array.from({ length: N }, () => Array(N).fill(''));
  const SMERY = [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]];
  const umistena = [];
  for (const w of slova) {
    if (umistena.length >= cil) break;
    for (let pokus = 0; pokus < 200; pokus += 1) {
      const [dr, dc] = nahodne(SMERY);
      const r = Math.floor(Math.random() * N);
      const c = Math.floor(Math.random() * N);
      const er = r + dr * (w.length - 1);
      const ec = c + dc * (w.length - 1);
      if (er < 0 || er >= N || ec < 0 || ec >= N) continue;
      if ([...w].every((p, i) => !mrizka[r + dr * i][c + dc * i] || mrizka[r + dr * i][c + dc * i] === p)) {
        [...w].forEach((p, i) => { mrizka[r + dr * i][c + dc * i] = p; });
        umistena.push({ w, r, c, dr, dc });
        break;
      }
    }
  }
  const ABC = 'ABCDEFGHIJKLMNOPRSTUVYZ';
  for (const radek of mrizka) for (let c = 0; c < N; c += 1) if (!radek[c]) radek[c] = nahodne(ABC.split(''));
  const nalezena = new Set();
  let prvni = null;
  const tabulka = h('div', { class: 'osmismerka', style: `grid-template-columns: repeat(${N}, 1fr)` });
  const bunky = [];
  mrizka.forEach((radek, r) => radek.forEach((p, c) => {
    const b = h('button', { type: 'button', class: 'osmismerka-pismeno', 'data-r': r, 'data-c': c, onclick: () => klik(r, c) }, p);
    bunky.push(b);
    tabulka.append(b);
  }));
  const seznam = h('ul', { class: 'osmismerka-slova' });
  const zprava = h('p', { class: 'kviz-zprava', 'aria-live': 'polite' }, 'Klepni na první a pak na poslední písmeno slova.');
  const obnovSeznam = () => seznam.replaceChildren(...umistena.map((u) => h('li', { class: nalezena.has(u.w) ? 'nalezeno' : '' }, u.w)));
  const klik = (r, c) => {
    const b = bunky[r * N + c];
    if (!prvni) {
      prvni = [r, c];
      b.classList.add('vybrane');
      return;
    }
    const [r0, c0] = prvni;
    bunky[r0 * N + c0].classList.remove('vybrane');
    prvni = null;
    const u = umistena.find((x) => !nalezena.has(x.w) && ((x.r === r0 && x.c === c0 && x.r + x.dr * (x.w.length - 1) === r && x.c + x.dc * (x.w.length - 1) === c)
      || (x.r === r && x.c === c && x.r + x.dr * (x.w.length - 1) === r0 && x.c + x.dc * (x.w.length - 1) === c0)));
    if (!u) { zvuk('chyba'); zprava.textContent = 'Tam žádné slovo není – zkus to jinde.'; return; }
    nalezena.add(u.w);
    zvuk('ok');
    for (let i = 0; i < u.w.length; i += 1) bunky[(u.r + u.dr * i) * N + (u.c + u.dc * i)].classList.add('nalezeno');
    obnovSeznam();
    zprava.textContent = nalezena.size === umistena.length ? '🎉 Hotovo – všechna slova jsou nalezená!' : `✅ ${u.w}! Zbývá ${umistena.length - nalezena.size}.`;
    if (nalezena.size === umistena.length) oslava();
  };
  obnovSeznam();
  // Volba tématu a velikosti – nová osmisměrka hned.
  const volby = h('div', { class: 'osmismerka-volby' },
    h('div', { class: 'stitky', role: 'group', 'aria-label': 'Téma' }, ...Object.entries(TEMATA_OSMISMERKY).map(([k, [nazev]]) => h('button', {
      type: 'button', class: 'stitek', 'aria-pressed': String(k === T), onclick: () => osmismerka({ info, tema: k, n: N, vek }),
    }, nazev))),
    h('div', { class: 'stitky', role: 'group', 'aria-label': 'Velikost' }, ...Object.entries(VELIKOSTI_OSMISMERKY).map(([k, [nazev]]) => h('button', {
      type: 'button', class: 'stitek', 'aria-pressed': String(Number(k) === N), onclick: () => osmismerka({ info, tema: T, n: Number(k), vek }),
    }, `${nazev} ${k}×${k}`))));
  const tiskni = h('div', { class: 'kviz-tlacitka' },
    h('button', { type: 'button', class: 'tlacitko-sekundarni osmismerka-tisk', onclick: () => tiskOsmismerky(mrizka, umistena, coHledat) }, '🖨️ Vytisknout (i s řešením)'));
  obrazovka('🔤 Osmisměrka', `Najdi ${coHledat} – slova mohou vést i pozpátku a šikmo.`, volby, tabulka, seznam, zprava, tiskni);
  okno.dataset.tema = T;
  return umistena;
}

// ------------------------------------------------------------------ Seřaď státy podle velikosti
export function seradStaty({ info }) {
  ++generace;
  const vyber = zamichej(staty(info, 3e6).filter((s) => s.rozloha)).slice(0, 5);
  const spravne = [...vyber].sort((a, b) => b.rozloha - a.rozloha);
  const poradi = [];
  const rada = h('ol', { class: 'poradi-planet' });
  const zprava = h('p', { class: 'kviz-zprava', 'aria-live': 'polite' }, 'Klepej od největšího státu po nejmenší.');
  const tlacitka = h('div', { class: 'stitky' }, ...zamichej(vyber).map((s) => h('button', {
    type: 'button', class: 'stitek', onclick: (e) => {
      poradi.push(s);
      e.currentTarget.disabled = true;
      rada.append(h('li', {}, vlajka(s), ` ${s.name}`));
      if (poradi.length === spravne.length) {
        const dobre = poradi.filter((x, i) => x === spravne[i]).length;
        if (dobre === spravne.length) { oslava(); zvuk('ok'); } else zvuk('chyba');
        zprava.replaceChildren(dobre === spravne.length ? '🎉 Přesně tak!' : `Správně je: ${spravne.map((x) => `${x.name} (${cislo.format(Math.round(x.rozloha))} km²)`).join(' > ')}.`,
          ' ', h('button', { type: 'button', class: 'tlacitko-start', onclick: () => seradStaty({ info }) }, 'Další'));
      }
    },
  }, vlajka(s), ` ${s.name}`)));
  obrazovka('📏 Seřaď podle velikosti', 'Který stát je největší? A který nejmenší?', tlacitka, rada, zprava);
  return spravne.map((s) => s.id);
}

// ------------------------------------------------------------------ Kolik lidí tam žije? (D032)
// Odhad počtu obyvatel posuvníkem (logaritmicky od 10 tisíc po 1,5 miliardy) – pro srovnání je vidět Česko.
// Body podle přesnosti: do ±25 % tři hvězdy, do ×1,6 dvě, do ×2,5 jedna.
const popisLidi = (n) => (n >= 1e9 ? `${cislo.format(Math.round(n / 1e8) / 10)} miliardy`
  : n >= 1e6 ? `${cislo.format(n >= 1e8 ? Math.round(n / 1e6) : Math.round(n / 1e5) / 10)} milionu` : `${cislo.format(Math.round(n / 1000))} tisíc`);
export function odhadniObyvatele({ info }) {
  ++generace;
  const pool = staty(info, 1e5);
  const cesko = info.CZE?.obyvatel || 10.9e6;
  const KOL = 5;
  let celkem = 0;
  let kolo = 0;
  const zPolohy = (p) => 10 ** (4 + (Number(p) / 1000) * 5.18);
  const dalsi = () => {
    if (kolo >= KOL) {
      obrazovka('👥 Kolik lidí tam žije?', null, h('h3', {}, `Celkem ★ ${celkem} z ${KOL * 3}`),
        h('button', { type: 'button', class: 'tlacitko-start', onclick: () => { celkem = 0; kolo = 0; dalsi(); } }, '↺ Hrát znovu'));
      if (celkem >= 12) oslava();
      return;
    }
    kolo += 1;
    const s = nahodne(pool.filter((x) => x.id !== 'CZE'));
    const posuvnik = h('input', { type: 'range', min: 0, max: 1000, step: 1, value: 500, 'aria-label': 'Odhad počtu obyvatel' });
    const hodnota = h('strong', {}, popisLidi(zPolohy(500)));
    posuvnik.addEventListener('input', () => { hodnota.textContent = popisLidi(zPolohy(posuvnik.value)); });
    const zprava = h('p', { class: 'kviz-zprava', 'aria-live': 'polite' });
    const tl = h('button', {
      type: 'button', class: 'tlacitko-start odhad-tipnout', onclick: () => {
        const pomer = zPolohy(posuvnik.value) / s.obyvatel;
        const odchylka = Math.max(pomer, 1 / pomer);
        const body = odchylka <= 1.25 ? 3 : odchylka <= 1.6 ? 2 : odchylka <= 2.5 ? 1 : 0;
        celkem += body;
        zvuk(body ? 'ok' : 'chyba');
        posuvnik.disabled = true;
        zprava.textContent = `Ve skutečnosti tam žije asi ${popisLidi(s.obyvatel)} lidí. ${['Vedle 🙈', 'Docela blízko!', 'Výborně!', 'Skoro přesně! 🎯'][body]} (+${body})`;
        tl.textContent = kolo >= KOL ? 'Výsledek' : 'Další →';
        tl.onclick = dalsi;
      },
    }, 'Hádám');
    obrazovka('👥 Kolik lidí tam žije?', `Kolo ${kolo} z ${KOL} · ★ ${celkem}`,
      h('p', { class: 'minihra-otazka' }, vlajka(s), ' Kolik lidí žije ve státě ', h('strong', {}, s.name), '?'),
      h('p', { class: 'poznamka' }, `Pro srovnání: v Česku žije asi ${popisLidi(cesko)} lidí.`),
      h('div', { class: 'rocni-ovladani' }, h('span', {}, '10 tisíc'), posuvnik, h('span', {}, '1,5 miliardy')), h('p', {}, 'Tvůj odhad: ', hodnota), tl, zprava);
    okno.dataset.cil = s.id;
  };
  dalsi();
}

// ------------------------------------------------------------------ Odhadni vzdálenost
export async function odhadniVzdalenost({ info, data }) {
  ++generace;
  const m = await data('mesta.json');
  const hlavni = m.features.filter((f) => f.properties.typ === 'hl' && info[f.properties.id]?.stat);
  const PRAHA = [14.42, 50.09];
  let celkem = 0;
  let kolo = 0;
  const dalsi = () => {
    if (kolo >= 5) {
      obrazovka('📐 Odhadni vzdálenost', null, h('h3', {}, `Celkem ★ ${celkem} z 15`), h('button', { type: 'button', class: 'tlacitko-start', onclick: () => { celkem = 0; kolo = 0; dalsi(); } }, '↺ Hrát znovu'));
      if (celkem >= 12) oslava();
      return;
    }
    kolo += 1;
    const f = nahodne(hlavni);
    const skutecne = Math.round(km(PRAHA, f.geometry.coordinates));
    const posuvnik = h('input', { type: 'range', min: 0, max: 20000, step: 100, value: 5000, 'aria-label': 'Odhad v kilometrech' });
    const hodnota = h('strong', {}, '5 000 km');
    posuvnik.addEventListener('input', () => { hodnota.textContent = `${cislo.format(Number(posuvnik.value))} km`; });
    const zprava = h('p', { class: 'kviz-zprava', 'aria-live': 'polite' });
    const tl = h('button', {
      type: 'button', class: 'tlacitko-start', onclick: () => {
        const chyba = Math.abs(Number(posuvnik.value) - skutecne) / skutecne;
        const body = chyba < 0.1 ? 3 : chyba < 0.25 ? 2 : chyba < 0.5 ? 1 : 0;
        celkem += body;
        zvuk(body ? 'ok' : 'chyba');
        zprava.textContent = `Ve skutečnosti je to ${cislo.format(skutecne)} km. ${['Vedle 🙈', 'Docela blízko!', 'Výborně!', 'Skoro přesně! 🎯'][body]} (+${body})`;
        tl.textContent = kolo >= 5 ? 'Výsledek' : 'Další →';
        tl.onclick = dalsi;
      },
    }, 'Hádám');
    obrazovka('📐 Odhadni vzdálenost', `Kolo ${kolo} z 5 · ★ ${celkem}`,
      h('p', { class: 'minihra-otazka' }, 'Jak daleko je to vzdušnou čarou z Prahy do města ', h('strong', {}, f.properties.name), ` (${info[f.properties.id].name})?`),
      h('div', { class: 'rocni-ovladani' }, h('span', {}, '0'), posuvnik, h('span', {}, '20 000 km')), h('p', {}, 'Tvůj odhad: ', hodnota), tl, zprava);
  };
  dalsi();
}

// ------------------------------------------------------------------ Stavitel mostů (E028)
// Logická hra: spoj ostrovy mosty. Číslo na ostrově říká, kolik mostů z něj vede. Mosty vedou jen rovně (vodorovně
// nebo svisle), mezi dvěma ostrovy jsou nejvýš dva a nesmí se křížit; nakonec musí být všechny ostrovy propojené.
// Hádanka vznikne z náhodné sítě mostů, takže má vždy řešení (platí i jiné správné řešení).
const KLIC_MOSTY = 'globus-mosty';

export function vytvorMosty(n, pocet, nahoda = Math.random) {
  const nah = (k) => Math.floor(nahoda() * k);
  const ostrovy = [{ x: nah(n), y: nah(n) }];
  const mosty = [];
  const naPoli = (x, y) => ostrovy.findIndex((o) => o.x === x && o.y === y);
  // Políčka pod mosty – nový most ani ostrov na ně nesmí.
  const pod = new Set();
  const krizi = (a, b) => {
    const [x1, x2] = [Math.min(a.x, b.x), Math.max(a.x, b.x)];
    const [y1, y2] = [Math.min(a.y, b.y), Math.max(a.y, b.y)];
    for (let x = x1; x <= x2; x += 1) {
      for (let y = y1; y <= y2; y += 1) {
        if ((x === a.x && y === a.y) || (x === b.x && y === b.y)) continue;
        if (pod.has(`${x},${y}`) || naPoli(x, y) >= 0) return true;
      }
    }
    return false;
  };
  const postav = (i, j, k) => {
    const a = ostrovy[i];
    const b = ostrovy[j];
    for (let x = Math.min(a.x, b.x); x <= Math.max(a.x, b.x); x += 1) {
      for (let y = Math.min(a.y, b.y); y <= Math.max(a.y, b.y); y += 1) if (!(x === a.x && y === a.y) && !(x === b.x && y === b.y)) pod.add(`${x},${y}`);
    }
    mosty.push({ a: Math.min(i, j), b: Math.max(i, j), k });
  };
  const SMERY = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let pokus = 0; ostrovy.length < pocet && pokus < 4000; pokus += 1) {
    const i = nah(ostrovy.length);
    const [dx, dy] = SMERY[nah(4)];
    const d = 2 + nah(Math.max(1, n - 2));
    const x = ostrovy[i].x + dx * d;
    const y = ostrovy[i].y + dy * d;
    if (x < 0 || y < 0 || x >= n || y >= n || pod.has(`${x},${y}`)) continue;
    // Ostrovy nesmí stát těsně vedle sebe (most by neměl kudy vést).
    if (naPoli(x, y) >= 0 || SMERY.some(([sx, sy]) => naPoli(x + sx, y + sy) >= 0)) continue;
    if (krizi(ostrovy[i], { x, y })) continue;
    ostrovy.push({ x, y });
    postav(i, ostrovy.length - 1, nahoda() < 0.35 ? 2 : 1);
  }
  // Pár mostů navíc mezi ostrovy, které na sebe vidí (síť pak není jen strom – hádanka je zajímavější).
  for (let pokus = 0; pokus < 30; pokus += 1) {
    const i = nah(ostrovy.length);
    const j = nah(ostrovy.length);
    const [a, b] = [ostrovy[i], ostrovy[j]];
    if (i === j || (a.x !== b.x && a.y !== b.y) || Math.abs(a.x - b.x) + Math.abs(a.y - b.y) < 2) continue;
    if (mosty.some((m) => m.a === Math.min(i, j) && m.b === Math.max(i, j)) || krizi(a, b)) continue;
    postav(i, j, 1);
    if (mosty.length >= ostrovy.length + 2) break;
  }
  for (const [i, o] of ostrovy.entries()) o.n = mosty.filter((m) => m.a === i || m.b === i).reduce((s, m) => s + m.k, 0);
  return { n, ostrovy, mosty };
}

export function mosty({ vek } = {}) {
  const g = ++generace;
  const [n, pocet] = vek === '5-7' ? [5, 5] : vek === '8-10' ? [6, 8] : [7, 10];
  let hadanka = vytvorMosty(n, pocet);
  for (let i = 0; i < 20 && hadanka.ostrovy.length < pocet - 1; i += 1) hadanka = vytvorMosty(n, pocet);
  const { ostrovy } = hadanka;
  const stav = new Map(); // "a-b" → 0, 1 nebo 2 mosty
  let vybrany = null;
  let hotovo = false;
  const vyreseno = Number((() => { try { return localStorage.getItem(KLIC_MOSTY); } catch { return 0; } })()) || 0;
  const zprava = h('p', { class: 'kviz-zprava', 'aria-live': 'polite' }, 'Klepni na ostrov a pak na jiný ostrov ve stejné řadě nebo sloupci – postaví se most. Další klepnutí přidá druhý most, třetí mosty zbourá.');
  const plocha = h('div', { class: 'mosty-plocha' });
  const klic = (i, j) => `${Math.min(i, j)}-${Math.max(i, j)}`;
  const kolik = (i) => [...stav].reduce((s, [k, v]) => s + (k.split('-').map(Number).includes(i) ? v : 0), 0);
  const vidi = (i, j) => {
    const [a, b] = [ostrovy[i], ostrovy[j]];
    if (i === j || (a.x !== b.x && a.y !== b.y)) return false;
    return !ostrovy.some((o, k) => k !== i && k !== j && (a.x === b.x ? o.x === a.x && o.y > Math.min(a.y, b.y) && o.y < Math.max(a.y, b.y) : o.y === a.y && o.x > Math.min(a.x, b.x) && o.x < Math.max(a.x, b.x)));
  };
  // Křížení s jiným mostem (vodorovný přes svislý).
  const krizi = (i, j) => [...stav].some(([k, v]) => {
    if (!v || k === klic(i, j)) return false;
    const [p, q] = k.split('-').map(Number).map((x) => ostrovy[x]);
    const [a, b] = [ostrovy[i], ostrovy[j]];
    const vod = (u, w) => u.y === w.y;
    if (vod(a, b) === vod(p, q)) return false;
    const [h1, h2, v1, v2] = vod(a, b) ? [a, b, p, q] : [p, q, a, b];
    return v1.x > Math.min(h1.x, h2.x) && v1.x < Math.max(h1.x, h2.x) && h1.y > Math.min(v1.y, v2.y) && h1.y < Math.max(v1.y, v2.y);
  });
  const spojene = () => {
    const videno = new Set([0]);
    const fronta = [0];
    while (fronta.length) {
      const i = fronta.pop();
      for (const [k, v] of stav) {
        if (!v) continue;
        const [a, b] = k.split('-').map(Number);
        const j = a === i ? b : b === i ? a : null;
        if (j != null && !videno.has(j)) { videno.add(j); fronta.push(j); }
      }
    }
    return videno.size === ostrovy.length;
  };
  const K = 60;
  const vykresli = () => {
    const cary = [...stav].filter(([, v]) => v).map(([k, v]) => {
      const [a, b] = k.split('-').map(Number).map((x) => ostrovy[x]);
      const [x1, y1, x2, y2] = [a.x * K + K / 2, a.y * K + K / 2, b.x * K + K / 2, b.y * K + K / 2];
      const posun = v === 2 ? [-5, 5] : [0];
      return posun.map((o) => (a.y === b.y ? `<line x1="${x1}" y1="${y1 + o}" x2="${x2}" y2="${y2 + o}"/>` : `<line x1="${x1 + o}" y1="${y1}" x2="${x2 + o}" y2="${y2}"/>`)).join('');
    }).join('');
    const kruhy = ostrovy.map((o, i) => {
      const m = kolik(i);
      const tr = m === o.n ? 'plny' : m > o.n ? 'moc' : '';
      return `<g class="ostrov ${tr}${vybrany === i ? ' vybrany' : ''}" data-i="${i}" role="button" tabindex="0" aria-label="Ostrov ${o.n} – postaveno ${m}">`
        + `<circle cx="${o.x * K + K / 2}" cy="${o.y * K + K / 2}" r="${K * 0.36}"/><text x="${o.x * K + K / 2}" y="${o.y * K + K / 2}">${o.n}</text></g>`;
    }).join('');
    plocha.innerHTML = `<svg class="mosty-svg" viewBox="0 0 ${n * K} ${n * K}" role="group" aria-label="Ostrovy a mosty"><g class="mosty-cary">${cary}</g>${kruhy}</svg>`;
  };
  const zkontroluj = () => {
    if (!ostrovy.every((o, i) => kolik(i) === o.n) || !spojene()) return;
    hotovo = true;
    try { localStorage.setItem(KLIC_MOSTY, String(vyreseno + 1)); } catch { /* soukromé okno */ }
    oslava();
    zprava.textContent = `🎉 Hotovo! Všechny ostrovy jsou spojené mosty. Vyřešených hádanek: ${vyreseno + 1}.`;
    if (ctiNahlas()) mluv('Hotovo! Všechny ostrovy jsou spojené.');
  };
  const klepni = (i) => {
    if (hotovo || g !== generace) return;
    if (vybrany == null || vybrany === i) {
      vybrany = vybrany === i ? null : i;
      return vykresli();
    }
    const j = vybrany;
    vybrany = null;
    if (!vidi(i, j)) {
      vybrany = i;
      zprava.textContent = 'Tyhle dva ostrovy nejsou ve stejné řadě nebo sloupci (nebo je mezi nimi jiný ostrov).';
      return vykresli();
    }
    if (krizi(i, j)) {
      zprava.textContent = 'Tudy most nejde – křížil by jiný most.';
      zvuk('chyba');
      return vykresli();
    }
    const k = klic(i, j);
    stav.set(k, ((stav.get(k) || 0) + 1) % 3);
    zprava.textContent = '';
    vykresli();
    zkontroluj();
  };
  plocha.addEventListener('click', (e) => {
    const o = e.target.closest?.('[data-i]');
    if (o) klepni(Number(o.dataset.i));
  });
  plocha.addEventListener('keydown', (e) => {
    const o = e.target.closest?.('[data-i]');
    if (o && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); klepni(Number(o.dataset.i)); }
  });
  // Nápověda: postaví jeden most ze skrytého řešení (nebo opraví špatný).
  const napoveda = () => {
    if (hotovo) return;
    const spatny = [...stav].find(([k, v]) => v && !hadanka.mosty.some((m) => `${m.a}-${m.b}` === k));
    if (spatny) stav.set(spatny[0], 0);
    else {
      const m = hadanka.mosty.find((x) => (stav.get(`${x.a}-${x.b}`) || 0) !== x.k);
      if (m) stav.set(`${m.a}-${m.b}`, m.k);
    }
    vybrany = null;
    vykresli();
    zkontroluj();
  };
  const okno2 = obrazovka('🌉 Stavitel mostů', `Číslo říká, kolik mostů z ostrova vede. Mosty jen rovně, nejvýš dva mezi ostrovy a nesmí se křížit. Vyřešeno: ${vyreseno}.`,
    plocha, zprava,
    h('div', { class: 'kviz-tlacitka' },
      h('button', { type: 'button', class: 'tlacitko-sekundarni mosty-napoveda', onclick: napoveda }, '💡 Nápověda'),
      h('button', { type: 'button', class: 'tlacitko-start', onclick: () => mosty({ vek }) }, '↺ Hrát znovu')));
  okno2.hadankaMostu = hadanka; // pro test
  vykresli();
}
