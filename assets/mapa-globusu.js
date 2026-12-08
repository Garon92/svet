// Mapa Glóbusu: všechno, co glóbus umí, jako myšlenková mapa (dávka 563 – ostrovní svět z dávky 561 byl pro
// nového návštěvníka nepřehledný: stovky teček bez názvů a druhé třídění podle druhů). Uprostřed 🌍 Glóbus, z něj
// vedou větve k trojím dveřím (🚀 Objevuj, 🎯 Hraj, 🛂 Moje – barvy jako v doku) a od dveří ke kategoriím. Každý
// uzel má vždy ikonu a název, kategorie i počet věcí. Klepnutí kategorii rozbalí (podskupiny, nebo krabička
// s dlaždicemi a vrstvami) a mapa se k ní přiblíží; rozbalená je vždy jen jedna větev, takže mapa zůstane
// přehledná. Klepnutí na věc ukáže kartičku se Spustit. Široké okno: Objevuj vlevo, Hraj a Moje vpravo (pořadí
// jako v doku); úzké (telefon): kořen nahoře a strom pod ním jako osnova. Přibližuje se i prsty, kolečkem a + −.
// Načítá se až po otevření (ovladani.js); strom se staví při každém otevření z nabídky (objevuj.js), takže sedí
// i se skrytými tématy a režimem pro předškoláky.
import { h, vlna } from './dom.js?v=42603703';
import { tlacitkoHlas } from './hlas.js?v=42603703';
import { DOMOVY, NA_GLOBU, OBJEVUJ, PRO_PREDSKOLAKY, VZHLED } from './objevuj.js?v=42603703';

// Druh věci – jen štítek na kartičce (mapa sama třídí podle dveří a kategorií, ne podle druhů).
export const DRUHY = [
  { id: 'kviz', ikona: '🎯', nazev: 'Kvíz', barva: '#3bc9db' },
  { id: 'hra', ikona: '🎲', nazev: 'Hra', barva: '#ff922b' },
  { id: 'vrstva', ikona: '🗺️', nazev: 'Vrstva na glóbu', barva: '#74c0fc' },
  { id: 'poznani', ikona: '📖', nazev: 'Poznávání', barva: '#8ce99a' },
  { id: 'tisk', ikona: '🖨️', nazev: 'K tisku', barva: '#e599f7' },
  { id: 'nastroj', ikona: '🧭', nazev: 'Nástroj', barva: '#ffe066' },
  { id: 'moje', ikona: '🛂', nazev: 'Moje', barva: '#ffa8a8' },
];
const DRUH = Object.fromEntries(DRUHY.map((d) => [d.id, d]));
const DRUH_SKUPINY = { kvizy: 'kviz', hry: 'hra', spolu: 'hra', tisk: 'tisk', nastroje: 'nastroj', pas: 'moje', denik: 'moje', plan: 'moje', nastaveni: 'moje' };
export function druhPolozky(klic, skupina) {
  if (skupina === 'tisk' || /^tisk|^listyKTisku$|^stahovani$/.test(klic)) return 'tisk';
  if (skupina === 'kvizy' || /^(kviz|rychly_)|Kviz/.test(klic)) return 'kviz';
  return DRUH_SKUPINY[skupina] || 'poznani';
}
// Barvy větví = barvy dveří v doku; text je světlejší, ať je na tmavém pozadí dobře čitelný.
const BARVY = {
  objevuj: { vetev: '#2aa8f0', text: '#8fd8ff' },
  hraj: { vetev: '#f0a92a', text: '#ffd27a' },
  moje: { vetev: '#34b36b', text: '#9be7b0' },
};
// Co je za dveřmi – stejnými slovy jako Prohlídka za minutu.
const PODTITUL = { objevuj: 'věci na glóbu a ve vesmíru', hraj: 'kvízy a hry', moje: 'tvoje sbírky a nastavení' };
const bezIkony = (t) => String(t).replace(/^\p{Extended_Pictographic}(‍\p{Extended_Pictographic}|️)*\s*/u, '');
const slovoVeci = (n) => (n === 1 ? 'věc' : n >= 2 && n <= 4 ? 'věci' : 'věcí');

// Stezky (dávka 562): pět zastávek napříč mapou – něco na glóbu, poznávání, kvíz, hra, sbírka nebo list k tisku.
// Pro toho, kdo neví, kde začít. Zastávka má ✓, když už ji dítě zkusilo (stejné ✓ jako na mapě); po návratu ze
// spuštěné zastávky ukáže mapa rovnou další. Zastávky, které na mapě nejsou (skrytá témata, režim pro malé), se
// přeskočí; stezka s méně než třemi se nenabízí. Na myšlenkové mapě jsou zastávky vidět i ve sbalených
// kategoriích (krabička jen se zastávkami) a čára vede přes ně.
export const STEZKY = [
  { id: 'mali', ikona: '🧸', nazev: 'Pro malé', zastavky: ['pexeso', 'balonky', 'omalovanka', 'kvizZvuky', 'krmeniZvirat'] },
  { id: 'zvirata', ikona: '🐾', nazev: 'Zvířata', zastavky: ['vrstva:zvirata', 'kartickyZvirata', 'kvizZvirata', 'zavodZvirat', 'sbirkaZvirat'] },
  { id: 'svet', ikona: '🌍', nazev: 'Kolem světa', zastavky: ['nahodnyStat', 'hrySveta', 'rychly_najdiVlajku', 'cestovatel', 'pas'] },
  { id: 'cesko', ikona: '🇨🇿', nazev: 'Česko', zastavky: ['vrstva:kraje', 'vrstva:hrady', 'vypravaKraje', 'rychly_krajKde', 'tiskKraju'] },
  { id: 'vesmir', ikona: '🚀', nazev: 'Vesmír', zastavky: ['planety', 'mesic', 'issZivot', 'vesmirKviz', 'raketa'] },
  { id: 'pravek', ikona: '🦕', nazev: 'Dinosauři a dávné časy', zastavky: ['pravek', 'rychly_dinosauri', 'dinoExpedice', 'casovaOsa', 'seradUdalosti'] },
];
// Hladká čára přes body (Catmull–Rom jako kubické Bézierovy křivky).
function hladkaCara(body) {
  const f = (v) => v.toFixed(3);
  let d = `M${f(body[0][0])} ${f(body[0][1])}`;
  for (let i = 0; i < body.length - 1; i += 1) {
    const [p0, p1, p2, p3] = [body[i - 1] || body[i], body[i], body[i + 1], body[i + 2] || body[i + 1]];
    d += ` C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d;
}

// ------------------------------------------------------------------ data: kořen → dveře → kategorie (→ podskupiny) → věci
// Jména typů zůstala z ostrovní mapy: pevnina = dveře, provincie = kategorie s podskupinami, ostrov = kategorie nebo
// podskupina s věcmi (mesta).
function postavStrom(api) {
  const jenMale = !!api.jenMale?.();
  const polozky = (seznam, skupina) => seznam
    .filter((p) => p[3] !== 'mapaGlobusu' && api.maAkci(p[3]) && (!jenMale || PRO_PREDSKOLAKY.has(p[3])))
    .map(([ikona, nazev, popis, klic]) => ({ klic, ikona, nazev: bezIkony(nazev), popis, druh: druhPolozky(klic, skupina) }));
  const pevniny = DOMOVY.map((d) => {
    const deti = [];
    for (const s of OBJEVUJ.filter((x) => x.domov === d.id)) {
      const nazev = bezIkony(s.nazev);
      if (s.podskupiny) {
        const ostrovy = s.podskupiny.map((p, i) => ({ typ: 'ostrov', id: `${s.id}-${i}`, ikona: p.ikona || s.ikona, nazev: p.nazev, stranka: `skupina:${s.id}`, mesta: polozky(p.polozky, s.id) }))
          .filter((o) => o.mesta.length);
        if (ostrovy.length > 1) deti.push({ typ: 'provincie', id: s.id, ikona: s.ikona, nazev, stranka: `skupina:${s.id}`, deti: ostrovy });
        else if (ostrovy.length) deti.push({ ...ostrovy[0], id: s.id, ikona: s.ikona, nazev });
      } else {
        const mesta = polozky(s.polozky, s.id);
        if (mesta.length) deti.push({ typ: 'ostrov', id: s.id, ikona: s.ikona, nazev, stranka: `skupina:${s.id}`, mesta });
      }
    }
    if (d.id === 'objevuj' && !jenMale) {
      const skupiny = [...NA_GLOBU.map((g) => ({ id: g.id, ikona: g.ikona, nazev: g.nazev, vrstvy: g.vrstvy })), { id: 'vzhled', ikona: '⚙️', nazev: 'Vzhled mapy', vrstvy: VZHLED }];
      const ostrovy = skupiny.map((g) => ({
        typ: 'ostrov', id: `vrstvy-${g.id}`, ikona: g.ikona, nazev: g.nazev, stranka: `vrstvy:${g.id}`,
        mesta: g.vrstvy.map((id) => {
          const v = api.vrstva(id);
          return v && { klic: `vrstva:${id}`, vrstva: id, ikona: v.ikona, nazev: bezIkony(v.nazev), popis: '', druh: 'vrstva' };
        }).filter(Boolean),
      })).filter((o) => o.mesta.length);
      if (ostrovy.length) deti.push({ typ: 'provincie', id: 'vrstvy', ikona: '🗺️', nazev: 'Vrstvy mapy', stranka: 'objevuj', deti: ostrovy });
    }
    return { typ: 'pevnina', id: d.id, ikona: d.ikona, nazev: d.nazev, podtitul: PODTITUL[d.id] || '', stranka: d.id, barvy: BARVY[d.id] || BARVY.objevuj, deti };
  }).filter((p) => p.deti.length);
  const koren = { typ: 'koren', id: 'globus', ikona: '🌍', nazev: 'Glóbus', deti: pevniny };
  const projdi = (u, rodic, uroven, pevnina) => {
    Object.assign(u, { rodic, uroven, pevnina });
    for (const d of u.deti || []) projdi(d, u, uroven + 1, pevnina || d);
    for (const m of u.mesta || []) m.ostrov = u;
  };
  projdi(koren, null, 0, null);
  return koren;
}
const pocetVeci = (u) => (u.typ === 'ostrov' ? u.mesta.length : u.deti.reduce((s, d) => s + pocetVeci(d), 0));

// ------------------------------------------------------------------ rozložení
// Strom se kreslí v pixelech při přiblížení 1. Uzel má změřenou šířku a výšku; x, y = jeho střed.
// Dveře a kategorie stojí v zarovnaných sloupcích, hlubší úrovně hned za svým rodičem; rodič je svisle uprostřed
// svých dětí. MEZERY[i] = vodorovná mezera od uzlu úrovně i k jeho dětem.
const MEZERY = { siroky: [62, 42, 34, 30], uzky: [0, 24, 24, 20] };
const RADEK = 9;
const MEZI_DVERMI = 30;
const KMEN = 18; // úzké okno: kmen vede z kořene dolů v x = KMEN, dveře začínají kousek za ním
const sjednot = (...r) => [Math.min(...r.map((q) => q[0])), Math.min(...r.map((q) => q[1])), Math.max(...r.map((q) => q[2])), Math.max(...r.map((q) => q[3]))];
const ramecUzlu = (u) => [u.x - u.w / 2, u.y - u.h / 2, u.x + u.w / 2, u.y + u.h / 2];
// Rozšířená stuha větve: od rodiče (tlustší) k dítěti (tenčí), jako v ručně kreslené myšlenkové mapě.
function stuha(x0, y0, x1, y1, w0, w1) {
  const f = (v) => v.toFixed(1);
  const mx = (x0 + x1) / 2;
  return `M${f(x0)} ${f(y0 - w0 / 2)}C${f(mx)} ${f(y0 - w0 / 2)} ${f(mx)} ${f(y1 - w1 / 2)} ${f(x1)} ${f(y1 - w1 / 2)}`
    + `L${f(x1)} ${f(y1 + w1 / 2)}C${f(mx)} ${f(y1 + w1 / 2)} ${f(mx)} ${f(y0 + w0 / 2)} ${f(x0)} ${f(y0 + w0 / 2)}Z`;
}

// ------------------------------------------------------------------ mapa
const SVG = 'http://www.w3.org/2000/svg';
const s = (tag, attrs = {}) => {
  const el = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
};
let dialog = null;
let aktivni = null; // běžící mapa (jen jedna)
export const aktivniMapa = () => aktivni;

/**
 * Otevře Mapu Glóbusu.
 * api: maAkci(klic), vrstva(id) → { nazev, ikona } | null, zapnuta(id), prepniVrstvu(id, zap), spust(klic, zpet),
 *   oblibene() → [klic], prepniOblibenou(klic), vyzkousene() → Set, doNabidky(stranka), jenMale(), oznam(text, ms, klik)
 * volby: cil (stránka Listu, odkud se mapa otevřela – „📍 Tady jsi“), pohled (návrat po spuštění: { cx, cy, k, mesto,
 *   otevrene, stezka }), zavreno(jak) – zavolá se po zavření ('zavrit' = ✕ nebo Esc, 'spusteno' = spuštěná dlaždice)
 */
export function otevriMapuGlobusu(api, volby = {}) {
  aktivni?.zrus();
  if (!dialog) {
    dialog = h('dialog', { id: 'mapa-globusu', class: 'mapa-globusu', 'aria-labelledby': 'mg-nadpis' });
    document.body.append(dialog);
  }
  const koren = postavStrom(api);
  const pevniny = koren.deti;
  const uzly = []; // všechny uzly kromě kořene, ve stromovém pořadí
  const ostrovy = [];
  const projdi = (u) => {
    if (u !== koren) uzly.push(u);
    if (u.typ === 'ostrov') ostrovy.push(u);
    (u.deti || []).forEach(projdi);
  };
  projdi(koren);
  const mesta = ostrovy.flatMap((o) => o.mesta);
  const cestaUzlu = (u) => { const c = []; for (let x = u; x && x !== koren; x = x.rodic) c.unshift(x); return c; };
  // ✓ = co dítě samo spustilo nebo zaplo (vrstvy zapnuté od začátku se nepočítají – ty jen svítí jako zapnuté).
  const vyzkousene = new Set(api.vyzkousene?.() || []);
  const oblibene = new Set(api.oblibene?.() || []);
  const hotovo = (m) => vyzkousene.has(m.klic);
  const otevrene = new Set(); // rozbalené kategorie a podskupiny (vždy jedna větev)
  const pripnute = new Set(); // věci vidět i ve sbalené kategorii (zastávky stezky)
  let posledni = null; // naposledy rozbalený uzel – „📍 Hraj › Kvízy“ dole

  // ---------------------------------------------------------------- kostra okna
  const nadpis = h('h2', { id: 'mg-nadpis', tabindex: '-1' }, h('span', { 'aria-hidden': 'true' }, '🗺️ '), 'Mapa Glóbusu');
  const podtitul = h('span', { class: 'mg-podtitul' }, 'všechno, co Glóbus umí');
  const zavritTl = h('button', { type: 'button', class: 'zavrit', 'aria-label': 'Zavřít', title: 'Zavřít', onclick: () => zavri('zavrit') }, '×');
  const svg = s('svg', { class: 'mg-svg', 'aria-hidden': 'true' });
  const svet = s('g');
  const hranyG = s('g', { class: 'mg-hrany' });
  const stezkaG = s('g');
  svet.append(hranyG, stezkaG);
  svg.append(svet);
  const vrstva = h('div', { class: 'mg-vrstva' });
  const pohled = h('div', { class: 'mg-pohled', tabindex: '0', role: 'group', 'aria-roledescription': 'mapa', 'aria-label': 'Mapa: táhni, přibližuj, šipky a + −' }, svg, vrstva);
  const karta = h('div', { class: 'mg-karta', role: 'region', 'aria-label': 'Vybraná věc', hidden: true });
  const cestaTl = h('button', { type: 'button', class: 'mg-kde', hidden: true, title: 'Otevřít v nabídce' });
  const napoveda = h('p', { class: 'mg-napoveda', 'aria-hidden': 'true' }, vlna('👆 Klepni na kategorii – ukáže, co v ní je'));
  const ovladaniTl = h('div', { class: 'mg-zoom' },
    h('button', { type: 'button', 'aria-label': 'Přiblížit', title: 'Přiblížit', onclick: () => zoomStred(1.5) }, '+'),
    h('button', { type: 'button', 'aria-label': 'Oddálit', title: 'Oddálit', onclick: () => zoomStred(1 / 1.5) }, '−'),
    h('button', { type: 'button', 'aria-label': 'Celá mapa', title: 'Celá mapa', onclick: () => letNaVse() }, '⤢'));
  const hlas = tlacitkoHlas(h, () => ['Mapa Glóbusu – všechno, co Glóbus umí.', 'Uprostřed je Glóbus. Od něj vedou cesty k trojím dveřím:',
    pevniny.map((p) => `${p.nazev} – ${p.podtitul}`).join(', '), '. Klepni na kategorii a uvidíš, co v ní je.'].join(' '), 'Přečíst, co je na mapě');
  // 🧭 Stezky: nabídka stezek; během stezky „🐾 Zvířata ✕“ – klepnutím stezka skončí.
  const stezkyTl = h('button', { type: 'button', class: 'mg-stezky-tl', 'aria-expanded': 'false', onclick: () => (stezka ? ukonciStezku() : prepniNabidkuStezek()) });
  const nabidkaStezek = h('div', { class: 'mg-karta mg-stezky', role: 'region', 'aria-label': 'Stezky', hidden: true });
  dialog.replaceChildren(
    pohled,
    h('div', { class: 'mg-horni' },
      h('div', { class: 'mg-hlava dialog-hlava' }, h('div', { class: 'mg-hlava-text' }, nadpis, podtitul, hlas), stezkyTl, h('form', { method: 'dialog' }, zavritTl))),
    napoveda, cestaTl, ovladaniTl, karta, nabidkaStezek);

  // ---------------------------------------------------------------- uzly, krabičky s věcmi
  const TRIDA = { koren: 'mg-koren', pevnina: 'mg-dvere', provincie: 'mg-kategorie', ostrov: 'mg-kategorie' };
  const prvky = [];
  const vytvor = (u) => {
    const rozbali = u.typ === 'provincie' || u.typ === 'ostrov';
    const n = rozbali ? pocetVeci(u) : 0;
    const barvy = u.pevnina?.barvy;
    const obsah = u.typ === 'pevnina'
      ? [h('span', { class: 'mg-uzel-ikona', 'aria-hidden': 'true' }, u.ikona), h('span', { class: 'mg-dvere-text' }, h('strong', {}, u.nazev), h('small', {}, u.podtitul))]
      : [h('span', { class: 'mg-uzel-ikona', 'aria-hidden': 'true' }, u.ikona), h('span', { class: 'mg-uzel-nazev' }, u.nazev),
        rozbali ? h('span', { class: 'mg-pocet', 'aria-hidden': 'true' }, String(n)) : null];
    u.el = h('button', {
      type: 'button', class: `mg-uzel ${u.typ === 'ostrov' && u.uroven > 2 ? 'mg-podskupina' : TRIDA[u.typ]}`, 'data-uzel': u.id,
      style: barvy ? `--vetev:${barvy.vetev};--barva-text:${barvy.text}` : null,
      'aria-expanded': rozbali ? 'false' : null,
      'aria-label': rozbali ? `${u.nazev}, ${n} ${slovoVeci(n)}` : u.typ === 'pevnina' ? `${u.nazev} – ${u.podtitul}` : 'Glóbus – celá mapa',
      onclick: () => klepni(u),
    }, ...obsah);
    prvky.push(u.el);
    if (u.typ === 'ostrov') {
      u.krabice = { typ: 'krabice', ostrov: u, uroven: u.uroven + 1, w: 0, h: 0 };
      u.krabice.el = h('div', { class: 'mg-krabice', 'data-krabice': u.id, role: 'group', 'aria-label': u.nazev, style: `--vetev:${barvy.vetev}`, hidden: true },
        ...u.mesta.map((m) => {
          const druh = DRUH[m.druh];
          m.el = h('button', {
            type: 'button', class: 'mg-mesto', 'data-klic': m.klic, 'data-druh': m.druh, 'aria-label': `${m.nazev} – ${druh.nazev}`, onclick: () => ukazKartu(m),
          }, h('span', { class: 'mg-ikona', 'aria-hidden': 'true' }, m.ikona), h('span', { class: 'mg-nazev' }, m.nazev));
          m.el.classList.toggle('mg-hotovo', hotovo(m));
          m.el.classList.toggle('mg-oblibene', oblibene.has(m.klic));
          m.el.classList.toggle('mg-zapnuto', !!(m.vrstva && api.zapnuta?.(m.vrstva)));
          return m.el;
        }));
      prvky.push(u.krabice.el);
    }
    (u.deti || []).forEach(vytvor);
  };
  vytvor(koren);
  vrstva.replaceChildren(...prvky);
  // 📍 Tady jsi: stránka Listu, odkud se mapa otevřela (dveře, kategorie nebo skupina vrstev).
  const cil = volby.cil ? uzly.find((u) => u.stranka === volby.cil) : null;
  cil?.el.classList.add('mg-tady');

  // ---------------------------------------------------------------- rozložení a kreslení stromu
  let rezim = 'siroky';
  const zjistiRezim = () => ((pohled.clientWidth || innerWidth) < 700 ? 'uzky' : 'siroky');
  const zmer = () => {
    dialog.dataset.rezim = rezim;
    for (const u of [koren, ...uzly]) { u.w = u.el.offsetWidth; u.h = u.el.offsetHeight; }
  };
  // Viditelné děti: dveře a kategorie vždy, podskupiny a krabička jen v rozbalené větvi (nebo se zastávkou stezky).
  const vidimeDeti = (u) => {
    if (u.typ === 'koren' || u.typ === 'pevnina') return u.deti;
    if (u.typ === 'provincie') return otevrene.has(u) ? u.deti : u.deti.filter((o) => o.mesta.some((m) => pripnute.has(m)));
    if (u.typ === 'ostrov') return otevrene.has(u) || u.mesta.some((m) => pripnute.has(m)) ? [u.krabice] : [];
    return [];
  };
  // Sloupce věcí v krabičce: aby nebyla moc vysoká ani moc široká.
  const sloupcu = (n) => (rezim === 'uzky' ? (n <= 6 ? 1 : 2) : n <= 5 ? 1 : n <= 12 ? 2 : 3);
  function rozloz() {
    const mezery = MEZERY[rezim];
    const vyska = (u) => {
      const deti = vidimeDeti(u);
      const hd = deti.reduce((sum, d) => sum + vyska(d), 0) + RADEK * Math.max(0, deti.length - 1);
      u.hp = Math.max(u.h, hd);
      return u.hp;
    };
    const svisle = (u, nahore) => {
      const deti = vidimeDeti(u);
      const hd = deti.reduce((sum, d) => sum + d.hp, 0) + RADEK * Math.max(0, deti.length - 1);
      let y = nahore + (u.hp - hd) / 2;
      for (const d of deti) { svisle(d, y); y += d.hp + RADEK; }
      u.y = nahore + u.hp / 2;
    };
    const vodorovne = (u, smer, vnitrni) => {
      u.smer = smer;
      u.x = smer * (vnitrni + u.w / 2);
      if (u.typ === 'krabice') return;
      for (const d of vidimeDeti(u)) vodorovne(d, smer, vnitrni + u.w + mezery[Math.min(3, u.uroven)]);
    };
    const strany = rezim === 'uzky' || pevniny.length < 2 ? [[pevniny, 1]] : [[pevniny.slice(0, 1), -1], [pevniny.slice(1), 1]];
    for (const [dvere, smer] of strany) {
      for (const d of dvere) vyska(d);
      const celkem = dvere.reduce((sum, d) => sum + d.hp, 0) + MEZI_DVERMI * (dvere.length - 1);
      let y = rezim === 'uzky' ? 0 : -celkem / 2;
      for (const d of dvere) { svisle(d, y); y += d.hp + MEZI_DVERMI; }
      const x1 = rezim === 'uzky' ? KMEN + 16 : koren.w / 2 + mezery[0];
      const x2 = x1 + Math.max(...dvere.map((d) => d.w)) + mezery[1];
      for (const d of dvere) {
        d.smer = smer;
        d.x = smer * (x1 + d.w / 2);
        for (const kat of d.deti) vodorovne(kat, smer, x2);
      }
    }
    if (rezim === 'uzky') Object.assign(koren, { x: koren.w / 2, y: -26 - koren.h / 2, smer: 1 });
    else Object.assign(koren, { x: 0, y: 0, smer: 1 });
  }

  let vidim = []; // viditelné uzly a krabičky (bez kořene)
  const hrany = new Map(); // dítě → <path>
  const bezPohybu = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let animaceStromu = 0;
  function prekresli({ animovat = true } = {}) {
    const ukaz = new Set();
    const projdiV = (u) => { for (const d of vidimeDeti(u)) { ukaz.add(d); if (d.typ !== 'krabice') projdiV(d); } };
    projdiV(koren);
    // Krabičky: celé (rozbalená kategorie), nebo jen se zastávkami stezky; změří se až s novým obsahem.
    for (const o of ostrovy) {
      const kr = o.krabice;
      const jeVidet = ukaz.has(kr);
      const jenPripnute = jeVidet && !otevrene.has(o);
      kr.el.classList.toggle('mg-jen-pripnute', jenPripnute);
      kr.el.style.setProperty('--sloupcu', String(jenPripnute ? 1 : sloupcu(o.mesta.length)));
      if (jeVidet && kr.el.hidden) { kr.el.hidden = false; kr.novy = true; }
      if (!jeVidet) kr.el.hidden = true;
    }
    for (const u of uzly) {
      const jeVidet = ukaz.has(u);
      if (jeVidet && u.el.hidden) { u.el.hidden = false; u.novy = true; }
      if (!jeVidet) u.el.hidden = true;
      if (u.typ === 'provincie' || u.typ === 'ostrov') {
        u.el.setAttribute('aria-expanded', String(otevrene.has(u)));
        u.el.classList.toggle('mg-na-ceste', !!posledni && cestaUzlu(posledni).includes(u));
      }
    }
    for (const kr of ukaz) {
      if (kr.typ !== 'krabice') continue;
      kr.w = kr.el.offsetWidth;
      kr.h = kr.el.offsetHeight;
      // Středy věcí v krabičce (stezka, posun ke kartičce) – změří se jednou, ne v každém snímku.
      for (const m of kr.ostrov.mesta) { m.ox = m.el.offsetLeft + m.el.offsetWidth / 2; m.oy = m.el.offsetTop + m.el.offsetHeight / 2; }
    }
    rozloz();
    vidim = [...ukaz];
    // Nové uzly vyrostou z rodiče, ostatní se přesunou z místa, kde právě jsou.
    for (const u of [koren, ...vidim]) {
      const rodic = u.typ === 'krabice' ? u.ostrov : u.rodic;
      if (u.novy || u.ax == null) { u.ax = rodic?.ax ?? u.x; u.ay = rodic?.ay ?? u.y; }
      u.novy = false;
      u.zx = u.ax;
      u.zy = u.ay;
    }
    // Spoje: jedna cesta na každé viditelné dítě (nové režimy kreslí kmen jinak, proto se staví pokaždé znovu).
    hrany.clear();
    hranyG.replaceChildren();
    const poradi = rezim === 'uzky' ? [...vidim].reverse() : vidim; // telefon: kmen k dalším dveřím pod tím k předchozím
    for (const d of poradi) {
      const rodic = d.typ === 'krabice' ? d.ostrov : d.rodic;
      if (!rodic) continue;
      const barva = (d.pevnina || d.ostrov?.pevnina || d).barvy?.vetev || '#2aa8f0';
      const kmen = rezim === 'uzky' && rodic === koren;
      const el = s('path', kmen ? { class: 'mg-kmen', stroke: barva } : { class: 'mg-hrana', fill: barva });
      hrany.set(d, el);
      hranyG.append(el);
    }
    cancelAnimationFrame(animaceStromu);
    if (!animovat || bezPohybu) {
      for (const u of [koren, ...vidim]) { u.ax = u.x; u.ay = u.y; }
      kresli();
    } else {
      const t0 = performance.now();
      const krok = (t) => {
        const p = Math.min(1, (t - t0) / 340);
        const e = 1 - (1 - p) ** 3;
        for (const u of [koren, ...vidim]) { u.ax = u.zx + (u.x - u.zx) * e; u.ay = u.zy + (u.y - u.zy) * e; }
        kresli();
        if (p < 1) animaceStromu = requestAnimationFrame(krok);
      };
      animaceStromu = requestAnimationFrame(krok);
    }
    aktualizujKde();
  }
  // Tloušťka větve u rodiče a u dítěte podle úrovně.
  const TLOUSTKA = [[15, 6], [6, 3], [3.2, 2], [2.2, 2]];
  function cestaHrany(r, d) {
    if (rezim === 'uzky' && r === koren) {
      const y0 = r.ay + r.h / 2 - 2;
      const y1 = d.ay;
      const ohyb = Math.max(0, Math.min(14, y1 - y0 - 2));
      return `M${KMEN} ${y0.toFixed(1)}V${(y1 - ohyb).toFixed(1)}Q${KMEN} ${y1.toFixed(1)} ${KMEN + ohyb} ${y1.toFixed(1)}H${(d.ax - d.w / 2 + 6).toFixed(1)}`;
    }
    const smer = d.smer;
    const [w0, w1] = TLOUSTKA[Math.min(3, r.uroven)];
    const x0 = r.ax + smer * (r.w / 2 - (r === koren ? 12 : 5));
    const x1 = d.ax - smer * (d.w / 2 - 5);
    return stuha(x0, r.ay, x1, d.ay, w0, w1);
  }
  const polohaMesta = (m, ted = true) => {
    const kr = m.ostrov.krabice;
    return [(ted ? kr.ax : kr.x) - kr.w / 2 + m.ox, (ted ? kr.ay : kr.y) - kr.h / 2 + m.oy];
  };
  function kresli() {
    for (const u of [koren, ...vidim]) {
      u.el.style.left = `${u.ax.toFixed(1)}px`;
      u.el.style.top = `${u.ay.toFixed(1)}px`;
    }
    for (const [d, el] of hrany) el.setAttribute('d', cestaHrany(d.typ === 'krabice' ? d.ostrov : d.rodic, d));
    if (stezkaCara) stezkaCara.setAttribute('d', zastavky.length > 1 ? hladkaCara(zastavky.map((m) => polohaMesta(m))) : '');
  }
  const ramecPodstromu = (u) => {
    const r = [ramecUzlu(u)];
    const projdiR = (x) => { for (const d of vidimeDeti(x)) { r.push(ramecUzlu(d)); if (d.typ !== 'krabice') projdiR(d); } };
    projdiR(u);
    return sjednot(...r);
  };
  const ramecVsech = () => ramecPodstromu(koren);

  // ---------------------------------------------------------------- pohled: posun a přiblížení
  let k = 1;
  let tx = 0;
  let ty = 0;
  let kMin = 0.3;
  const K_MAX = 3;
  const rozmer = () => [pohled.clientWidth || innerWidth, pohled.clientHeight || innerHeight];
  const horniOkraj = () => (dialog.querySelector('.mg-horni')?.getBoundingClientRect().bottom || 60) - dialog.getBoundingClientRect().top;
  function vykresli() {
    svet.setAttribute('transform', `matrix(${k} 0 0 ${k} ${tx} ${ty})`);
    vrstva.style.transform = `translate(${tx}px, ${ty}px) scale(${k})`;
  }
  // Pohled se zadává středem (cx, cy) – ten je uprostřed mezi hlavičkou a spodním okrajem.
  function nastavPohled(cx, cy, nk) {
    const [w, hh] = rozmer();
    const horni = horniOkraj();
    k = Math.min(K_MAX, Math.max(kMin, nk));
    tx = w / 2 - cx * k;
    ty = horni + (hh - horni) / 2 - cy * k;
    vykresli();
  }
  const stred = () => {
    const [w, hh] = rozmer();
    const horni = horniOkraj();
    return [(w / 2 - tx) / k, (horni + (hh - horni) / 2 - ty) / k];
  };
  // Výřez, ve kterém je obdélník celý (nad kartičkou), nejvýš kMax. Když by se vešel jen s menším písmem než kMin,
  // zůstane kMin a ukáže se jeho začátek – vnitřní okraj u rodiče (smer) a horní okraj.
  function pohledNa([x0, y0, x1, y1], { kMax = 1.25, kMin: kCteni = 0, smer = 1 } = {}) {
    const [w, hh] = rozmer();
    const horni = horniOkraj();
    const dole = karta.hidden && nabidkaStezek.hidden ? 58 : Math.min(hh * 0.55, Math.max(karta.offsetHeight, nabidkaStezek.offsetHeight) + 22);
    const okraj = 14;
    const sirka = Math.max(80, w - 2 * okraj);
    const vyska = Math.max(80, hh - horni - dole - 2 * okraj);
    let nk = Math.min(kMax, sirka / Math.max(1, x1 - x0), vyska / Math.max(1, y1 - y0));
    let cx = (x0 + x1) / 2;
    let cy = (y0 + y1) / 2;
    if (nk < kCteni) {
      nk = kCteni;
      if ((x1 - x0) * nk > sirka) cx = smer < 0 ? x1 - sirka / 2 / nk : x0 + sirka / 2 / nk;
      if ((y1 - y0) * nk > vyska) cy = y0 + vyska / 2 / nk;
    }
    return [cx, cy + dole / 2 / nk, nk];
  }
  let animace = 0;
  let cilKamery = null; // kam právě letí kamera (aby posun ke kartičce počítal s cílem, ne s půlkou letu)
  function animuj(cx, cy, nk) {
    cancelAnimationFrame(animace);
    nk = Math.min(K_MAX, Math.max(kMin, nk));
    cilKamery = { cx, cy, k: nk };
    const [sx, sy] = stred();
    const sk = k;
    if (bezPohybu) { cilKamery = null; return nastavPohled(cx, cy, nk); }
    const t0 = performance.now();
    const krok = (t) => {
      const p = Math.min(1, (t - t0) / 420);
      const e = p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;
      nastavPohled(sx + (cx - sx) * e, sy + (cy - sy) * e, Math.exp(Math.log(sk) + (Math.log(nk) - Math.log(sk)) * e));
      if (p < 1) animace = requestAnimationFrame(krok);
      else cilKamery = null;
    };
    animace = requestAnimationFrame(krok);
  }
  const zastavKameru = () => { cancelAnimationFrame(animace); cilKamery = null; };
  const letNa = (r, o) => animuj(...pohledNa(r, o));
  const letNaVse = () => letNa(ramecVsech(), { kMax: 1.15 });
  // Kam s kamerou po rozbalení: 1) větev i s rodičem (víc souvislostí), 2) jen rozbalená větev, 3) jen to, co se
  // rozbalilo (krabička, podskupiny, s kouskem větve) – první, u kterého se dá ještě dobře číst.
  function cilUzlu(u) {
    if (u === koren) return pohledNa(ramecVsech(), { kMax: 1.15 });
    const cteni = rezim === 'uzky' ? 0.88 : 0.75;
    if (u.typ === 'pevnina') return pohledNa(ramecPodstromu(u), { kMax: 1.2, kMin: cteni - 0.1, smer: u.smer });
    const varianty = [sjednot(ramecPodstromu(u), ramecUzlu(u.rodic)), ramecPodstromu(u)];
    const deti = vidimeDeti(u);
    if (deti.length) {
      const [x0, y0, x1, y1] = sjednot(...deti.map((d) => ramecPodstromu(d)));
      varianty.push(u.smer < 0 ? [x0, y0, x1 + 40, y1] : [x0 - 40, y0, x1, y1]);
    }
    for (const r of varianty) {
      const c = pohledNa(r, { kMax: 1.25 });
      if (c[2] >= cteni) return c;
    }
    return pohledNa(varianty.at(-1), { kMax: 1.25, kMin: cteni, smer: u.smer });
  }
  function zoomKolem(px, py, faktor) {
    zastavKameru();
    const nk = Math.min(K_MAX, Math.max(kMin, k * faktor));
    const wx = (px - tx) / k;
    const wy = (py - ty) / k;
    k = nk;
    tx = px - wx * k;
    ty = py - wy * k;
    vykresli();
  }
  function zoomStred(faktor) {
    const [cx, cy] = stred();
    animuj(cx, cy, k * faktor);
  }

  // ---------------------------------------------------------------- rozbalování
  function otevri(u, { kamera = true, animovat = true } = {}) {
    // Rozbalená je jen jedna větev: co neleží na cestě k u, se sbalí.
    const cesta = cestaUzlu(u);
    for (const x of [...otevrene]) if (!cesta.includes(x)) otevrene.delete(x);
    for (const x of cesta) if (x.typ === 'provincie' || x.typ === 'ostrov') otevrene.add(x);
    posledni = u;
    prekresli({ animovat });
    if (kamera) animuj(...cilUzlu(u));
  }
  function sbal(u) {
    for (const x of [...otevrene]) if (cestaUzlu(x).includes(u)) otevrene.delete(x);
    posledni = u.rodic && otevrene.has(u.rodic) ? u.rodic : null;
    prekresli();
    animuj(...cilUzlu(posledni || u.pevnina));
  }
  function klepni(u) {
    schovejNapovedu();
    if (vybrane && !(u.typ === 'ostrov' && u === vybrane.ostrov)) zavriKartu({ fokus: false });
    if (!nabidkaStezek.hidden) prepniNabidkuStezek(false);
    if (u === koren) {
      otevrene.clear();
      posledni = null;
      prekresli();
      letNaVse();
    } else if (u.typ === 'pevnina') {
      animuj(...cilUzlu(u));
    } else if (otevrene.has(u)) sbal(u);
    else otevri(u);
  }
  // Z ovladače (test, návrat): otevře uzel, nesbaluje.
  function vyber(u) {
    if (u === koren || u.typ === 'pevnina') return klepni(u);
    schovejNapovedu();
    otevri(u);
  }

  // Kde jsem: rozbalená větev → „📍 Hraj › Kvízy › Česko ☰“, klepnutím do nabídky na tu stránku.
  let kde = null;
  function aktualizujKde() {
    const u = posledni;
    if (u === kde) return;
    kde = u;
    cestaTl.hidden = !u;
    if (u) {
      cestaTl.replaceChildren(h('span', { 'aria-hidden': 'true' }, '📍 '), cestaUzlu(u).map((x) => x.nazev).join(' › '), h('span', { class: 'mg-kde-nabidka', 'aria-hidden': 'true' }, ' ☰'));
      cestaTl.setAttribute('aria-label', `Otevřít v nabídce: ${cestaUzlu(u).map((x) => x.nazev).join(', ')}`);
      cestaTl.onclick = () => { zavri('nabidka'); api.doNabidky?.(u.stranka); };
    }
  }

  // ---------------------------------------------------------------- kartička věci
  let vybrane = null;
  // Věc musí být vidět nad kartičkou: když je pod ní nebo mimo obrazovku, mapa se posune (a nejvýš trochu přiblíží).
  function ukazMesto(m) {
    const [w, hh] = rozmer();
    const horni = horniOkraj();
    const dole = Math.min(hh * 0.55, karta.offsetHeight + 22);
    const c = cilKamery || { cx: stred()[0], cy: stred()[1], k };
    const [x, y] = polohaMesta(m, false);
    const sx = (x - c.cx) * c.k + w / 2;
    const sy = (y - c.cy) * c.k + horni + (hh - horni) / 2;
    if (sx > 70 && sx < w - 70 && sy > horni + 34 && sy < hh - dole - 34) return;
    const nk = Math.max(c.k, rezim === 'uzky' ? 0.85 : 0.75);
    animuj(x, y + dole / 2 / nk, nk);
  }
  function ukazKartu(m, { bezLetu = false } = {}) {
    schovejNapovedu();
    // Věc ve sbalené kategorii: kategorie se rozbalí (na stezce stačí krabička se zastávkami).
    const skryta = !otevrene.has(m.ostrov) && !pripnute.has(m);
    if (skryta) otevri(m.ostrov, { kamera: false, animovat: !bezLetu });
    vybrane?.el.classList.remove('mg-vybrane');
    vybrane = m;
    m.el.classList.add('mg-vybrane');
    const druh = DRUH[m.druh];
    const poradi = stezka ? zastavky.indexOf(m) : -1;
    const cestaText = poradi >= 0 ? `${stezka.ikona} ${stezka.nazev} · zastávka ${poradi + 1} z ${zastavky.length}`
      : cestaUzlu(m.ostrov).map((u) => `${u.ikona} ${u.nazev}`).join(' › ');
    const dalsi = poradi >= 0 ? zastavky[poradi + 1] : null;
    const zapnuta = m.vrstva && api.zapnuta?.(m.vrstva);
    const hvezda = h('button', {
      type: 'button', class: 'mg-hvezda', 'aria-pressed': String(oblibene.has(m.klic)), 'aria-label': 'Oblíbené', title: 'Oblíbené',
      onclick: () => {
        api.prepniOblibenou?.(m.klic);
        if (oblibene.has(m.klic)) oblibene.delete(m.klic); else oblibene.add(m.klic);
        hvezda.setAttribute('aria-pressed', String(oblibene.has(m.klic)));
        m.el.classList.toggle('mg-oblibene', oblibene.has(m.klic));
      },
    }, '⭐');
    const tlacitka = m.vrstva ? [
      h('button', { type: 'button', class: 'tlacitko-start', onclick: () => ukazNaGlobu(m) }, '▶ Ukázat na glóbu'),
      h('button', {
        type: 'button', class: 'tlacitko-sekundarni mg-prepinac', 'aria-pressed': String(!!zapnuta),
        onclick: (e) => {
          const zap = !api.zapnuta?.(m.vrstva);
          if (api.prepniVrstvu?.(m.vrstva, zap) === false) return;
          e.currentTarget.setAttribute('aria-pressed', String(zap));
          e.currentTarget.textContent = zap ? '✅ Zapnuto' : '➕ Zapnout';
          if (zap) vyzkousene.add(m.klic);
          m.el.classList.toggle('mg-zapnuto', zap);
          m.el.classList.toggle('mg-hotovo', hotovo(m));
        },
      }, zapnuta ? '✅ Zapnuto' : '➕ Zapnout'),
    ] : [h('button', { type: 'button', class: 'tlacitko-start', onclick: () => spust(m) }, '▶ Spustit')];
    karta.replaceChildren(...[
      h('div', { class: 'mg-karta-hlava' },
        h('span', { class: 'mg-karta-ikona', 'aria-hidden': 'true' }, m.ikona),
        h('div', { class: 'mg-karta-text' },
          h('p', { class: poradi >= 0 ? 'mg-karta-cesta mg-karta-stezka' : 'mg-karta-cesta' }, cestaText),
          h('h3', {}, m.nazev, ' ', h('span', { class: 'mg-karta-druh', style: `--barva-druhu:${druh.barva}` }, `${druh.ikona} ${druh.nazev}`))),
        tlacitkoHlas(h, () => [m.nazev, m.popis].filter(Boolean).join('. '), 'Přečíst'),
        h('button', { type: 'button', class: 'zavrit mg-karta-zavrit', 'aria-label': 'Zavřít kartičku', onclick: () => zavriKartu() }, '×')),
      m.popis ? h('p', { class: 'mg-karta-popis' }, vlna(m.popis)) : null,
      h('div', { class: 'mg-karta-tlacitka' }, ...[...tlacitka, m.vrstva ? null : hvezda,
        dalsi ? h('button', { type: 'button', class: 'tlacitko-sekundarni mg-dalsi', onclick: () => ukazKartu(dalsi) }, '⏭ Další zastávka') : null].filter(Boolean)),
    ].filter(Boolean)); // replaceChildren by z null udělal text „null“
    nabidkaStezek.hidden = true;
    stezkyTl.setAttribute('aria-expanded', 'false');
    karta.hidden = false;
    if (bezLetu) return;
    // Kategorie se právě rozbalila: kamera na ni (nad kartičkou) a pak případně ještě k věci.
    if (skryta) animuj(...cilUzlu(m.ostrov));
    ukazMesto(m);
  }
  function zavriKartu({ fokus = true } = {}) {
    if (karta.hidden) return;
    karta.hidden = true;
    vybrane?.el.classList.remove('mg-vybrane');
    const v = vybrane;
    vybrane = null;
    if (fokus) v?.el.focus({ preventScroll: true });
  }
  const ulozPohled = (m) => {
    const [cx, cy] = stred();
    return { cx, cy, k, rezim, mesto: m?.klic || null, otevrene: [...otevrene].map((u) => u.id), posledni: posledni?.id || null, stezka: stezka?.id || null };
  };

  // ---------------------------------------------------------------- stezky
  let stezka = null;
  let zastavky = [];
  let stezkaCara = null;
  const mistaStezky = (st) => st.zastavky.map((klic) => mesta.find((m) => m.klic === klic)).filter(Boolean);
  const nabizeneStezky = () => STEZKY.map((st) => ({ st, mista: mistaStezky(st) })).filter((x) => x.mista.length >= 3);
  function popisStezek() {
    stezkyTl.replaceChildren(...[h('span', { 'aria-hidden': 'true' }, stezka ? stezka.ikona : '🧭'), h('span', { class: 'mg-stezky-napis' }, ` ${stezka ? stezka.nazev : 'Stezky'}`),
      stezka ? h('span', { class: 'mg-stezky-konec', 'aria-hidden': 'true' }, ' ✕') : null].filter(Boolean)); // null by byl text „null“
    stezkyTl.setAttribute('aria-label', stezka ? `Ukončit stezku ${stezka.nazev}` : 'Stezky – kudy začít');
    stezkyTl.classList.toggle('mg-stezka-bezi', !!stezka);
  }
  function prepniNabidkuStezek(ukaz = nabidkaStezek.hidden) {
    stezkyTl.setAttribute('aria-expanded', String(ukaz));
    if (!ukaz) { nabidkaStezek.hidden = true; return; }
    zavriKartu({ fokus: false });
    schovejNapovedu();
    const radky = nabizeneStezky().map(({ st, mista }) => {
      const hotovych = mista.filter(hotovo).length;
      return h('button', {
        type: 'button', class: 'mg-stezka', 'data-stezka': st.id, onclick: () => zacniStezku(st),
        'aria-label': `${st.nazev}: ${mista.map((m) => m.nazev).join(', ')}. Hotovo ${hotovych} z ${mista.length}.`,
      }, h('span', { class: 'mg-stezka-ikona', 'aria-hidden': 'true' }, st.ikona),
      h('span', { class: 'mg-stezka-text' }, h('strong', {}, st.nazev),
        h('span', { class: 'mg-stezka-zastavky', 'aria-hidden': 'true' }, ...mista.map((m) => h('span', { class: hotovo(m) ? 'mg-hotova' : null }, m.ikona)))),
      h('span', { class: 'mg-stezka-stav', 'aria-hidden': 'true' }, hotovych === mista.length ? '🎉' : `${hotovych}/${mista.length}`));
    });
    nabidkaStezek.replaceChildren(...[
      h('div', { class: 'mg-karta-hlava' },
        h('span', { class: 'mg-karta-ikona', 'aria-hidden': 'true' }, '🧭'),
        h('div', { class: 'mg-karta-text' }, h('h3', {}, 'Stezky – kudy začít'), h('p', { class: 'mg-karta-cesta' }, 'Několik zastávek po celé mapě. ✓ = tam už jsi byl.')),
        tlacitkoHlas(h, () => ['Stezky – kudy začít', ...nabizeneStezky().map(({ st }) => st.nazev)].join('. '), 'Přečíst'),
        h('button', { type: 'button', class: 'zavrit mg-karta-zavrit', 'aria-label': 'Zavřít stezky', onclick: () => { prepniNabidkuStezek(false); stezkyTl.focus({ preventScroll: true }); } }, '×')),
      h('div', { class: 'mg-stezky-seznam' }, ...radky),
      api.maAkci?.('prohlidka') ? h('button', {
        type: 'button', class: 'tlacitko-sekundarni mg-prohlidka-tl',
        onclick: () => { zavri('spusteno'); api.spust?.('prohlidka', () => otevriMapuGlobusu(api, { ...volby, cil: null })); },
      }, '👋 Prohlídka za minutu – co je kde na glóbu') : null,
    ].filter(Boolean));
    nabidkaStezek.hidden = false;
    nabidkaStezek.querySelector('.mg-stezka')?.focus({ preventScroll: true });
  }
  // Začne stezku: zastávky jsou vidět i ve sbalených kategoriích, čára vede přes jejich čísla, ostatní věci jsou
  // ztlumené; kartička ukáže první nevyzkoušenou zastávku. po = klíč zastávky, ze které se dítě vrací (už
  // vyzkoušená → další v pořadí; všechny hotové → 🎉).
  function zacniStezku(st, { bezLetu = false, po = null } = {}) {
    ukonciStezku({ tise: true });
    nabidkaStezek.hidden = true;
    stezkyTl.setAttribute('aria-expanded', 'false');
    stezka = st;
    zastavky = mistaStezky(st);
    // Čistá mapa: sbalí se všechno, vidět jsou jen zastávky.
    otevrene.clear();
    posledni = null;
    zastavky.forEach((m, i) => {
      pripnute.add(m);
      m.el.dataset.zastavka = String(i + 1);
      m.el.classList.add('mg-pripnute');
      m.el.append(h('span', { class: 'mg-cislo', 'aria-hidden': 'true' }, String(i + 1)));
    });
    for (const m of mesta) m.el.classList.toggle('mg-tlumene', !pripnute.has(m));
    stezkaCara = s('path', { class: 'mg-stezka-cara' });
    stezkaG.append(stezkaCara);
    popisStezek();
    prekresli({ animovat: !bezLetu });
    const odkud = zastavky.findIndex((m) => m.klic === po);
    if (odkud >= 0 && !hotovo(zastavky[odkud])) ukazKartu(zastavky[odkud], { bezLetu: true });
    else {
      const dalsi = [...zastavky.slice(odkud + 1), ...zastavky.slice(0, Math.max(0, odkud + 1))].find((m) => !hotovo(m));
      if (dalsi) ukazKartu(dalsi, { bezLetu: true });
      else if (odkud >= 0) ukazKonecStezky();
      else ukazKartu(zastavky[0], { bezLetu: true });
    }
    if (!bezLetu) {
      const body = zastavky.map((m) => polohaMesta(m, false));
      letNa([Math.min(...body.map((b) => b[0])) - 120, Math.min(...body.map((b) => b[1])) - 50, Math.max(...body.map((b) => b[0])) + 120, Math.max(...body.map((b) => b[1])) + 50], { kMax: 1 });
    }
  }
  function ukonciStezku({ tise = false } = {}) {
    if (!stezka) return;
    stezkaCara?.remove();
    stezkaCara = null;
    for (const m of zastavky) { delete m.el.dataset.zastavka; m.el.querySelector('.mg-cislo')?.remove(); m.el.classList.remove('mg-pripnute'); }
    for (const m of mesta) m.el.classList.remove('mg-tlumene');
    pripnute.clear();
    stezka = null;
    zastavky = [];
    popisStezek();
    if (tise) return;
    zavriKartu({ fokus: false });
    prekresli();
    // Co si dítě za stezky samo rozbalilo, zůstane rozbalené a kamera najede tam; jinak celá mapa.
    if (posledni) animuj(...cilUzlu(posledni));
    else letNaVse();
    stezkyTl.focus({ preventScroll: true });
  }
  function ukazKonecStezky() {
    vybrane?.el.classList.remove('mg-vybrane');
    vybrane = null;
    karta.replaceChildren(
      h('div', { class: 'mg-karta-hlava' },
        h('span', { class: 'mg-karta-ikona', 'aria-hidden': 'true' }, '🎉'),
        h('div', { class: 'mg-karta-text' }, h('p', { class: 'mg-karta-cesta mg-karta-stezka' }, `${stezka.ikona} ${stezka.nazev}`), h('h3', {}, 'Stezka je hotová!')),
        tlacitkoHlas(h, () => `Stezka ${stezka?.nazev || ''} je hotová!`, 'Přečíst'),
        h('button', { type: 'button', class: 'zavrit mg-karta-zavrit', 'aria-label': 'Zavřít kartičku', onclick: () => zavriKartu() }, '×')),
      h('p', { class: 'mg-stezka-zastavky mg-stezka-hotova', 'aria-hidden': 'true' }, ...zastavky.map((m) => h('span', { class: 'mg-hotova' }, m.ikona))),
      h('div', { class: 'mg-karta-tlacitka' },
        h('button', { type: 'button', class: 'tlacitko-start', onclick: () => { ukonciStezku({ tise: true }); prekresli(); prepniNabidkuStezek(true); } }, '🧭 Další stezka'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => ukonciStezku() }, 'Konec stezky')));
    nabidkaStezek.hidden = true;
    karta.hidden = false;
    karta.querySelector('.tlacitko-start')?.focus({ preventScroll: true });
  }
  function spust(m) {
    const navrat = ulozPohled(m);
    zavri('spusteno');
    api.spust(m.klic, () => otevriMapuGlobusu(api, { ...volby, cil: null, pohled: navrat }));
  }
  function ukazNaGlobu(m) {
    const navrat = ulozPohled(m);
    if (!api.zapnuta?.(m.vrstva) && api.prepniVrstvu?.(m.vrstva, true) === false) return;
    zavri('spusteno');
    api.oznam?.(`✅ ${m.nazev} – klepni sem a vrátíš se na mapu Glóbusu.`, 6000, () => otevriMapuGlobusu(api, { ...volby, cil: null, pohled: navrat }));
  }

  // ---------------------------------------------------------------- gesta
  const prsty = new Map();
  let tah = null;
  let tazeno = false;
  let stiskPrstu = null;
  const pinchStav = () => {
    const [a, b] = [...prsty.values()];
    return { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, k, tx, ty };
  };
  pohled.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    prsty.set(e.pointerId, { x: e.clientX, y: e.clientY });
    tazeno = false;
    zastavKameru();
    if (prsty.size === 1) tah = { x: e.clientX, y: e.clientY, tx, ty, id: e.pointerId, chyceno: false };
    else { tah = null; stiskPrstu = pinchStav(); }
  });
  pohled.addEventListener('pointermove', (e) => {
    if (!prsty.has(e.pointerId)) return;
    prsty.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const r = pohled.getBoundingClientRect();
    if (prsty.size >= 2 && stiskPrstu) {
      const [a, b] = [...prsty.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const s0 = stiskPrstu;
      const nk = Math.min(K_MAX, Math.max(kMin, s0.k * (d / Math.max(1, s0.d))));
      const wx = (s0.mx - r.left - s0.tx) / s0.k;
      const wy = (s0.my - r.top - s0.ty) / s0.k;
      k = nk;
      tx = (a.x + b.x) / 2 - r.left - wx * k;
      ty = (a.y + b.y) / 2 - r.top - wy * k;
      tazeno = true;
      vykresli();
      return;
    }
    if (!tah || tah.id !== e.pointerId) return;
    const dx = e.clientX - tah.x;
    const dy = e.clientY - tah.y;
    if (!tah.chyceno && Math.hypot(dx, dy) < 7) return;
    if (!tah.chyceno) {
      tah.chyceno = true;
      tazeno = true;
      try { pohled.setPointerCapture(e.pointerId); } catch { /* prst už je pryč */ }
      pohled.classList.add('mg-taha');
    }
    tx = tah.tx + dx;
    ty = tah.ty + dy;
    vykresli();
  });
  const konecPrstu = (e) => {
    prsty.delete(e.pointerId);
    if (prsty.size < 2) stiskPrstu = null;
    if (prsty.size === 1) {
      const [[id, p]] = [...prsty.entries()];
      tah = { x: p.x, y: p.y, tx, ty, id, chyceno: true };
    } else if (!prsty.size) {
      tah = null;
      pohled.classList.remove('mg-taha');
    }
  };
  pohled.addEventListener('pointerup', konecPrstu);
  pohled.addEventListener('pointercancel', konecPrstu);
  // Klepnutí po tahu není klepnutí na uzel ani na věc.
  pohled.addEventListener('click', (e) => {
    if (tazeno) { e.stopPropagation(); e.preventDefault(); tazeno = false; }
  }, true);
  pohled.addEventListener('wheel', (e) => {
    e.preventDefault();
    const r = pohled.getBoundingClientRect();
    const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    zoomKolem(e.clientX - r.left, e.clientY - r.top, Math.exp(-dy * (e.ctrlKey ? 0.012 : 0.0022)));
  }, { passive: false });
  pohled.addEventListener('dblclick', (e) => {
    if (e.target.closest('.mg-uzel, .mg-krabice')) return;
    const r = pohled.getBoundingClientRect();
    animuj((e.clientX - r.left - tx) / k, (e.clientY - r.top - ty) / k + 0, k * 1.6);
  });
  pohled.addEventListener('keydown', (e) => {
    if (e.target !== pohled) return;
    const posun = 80;
    const akce = { ArrowLeft: () => { tx += posun; vykresli(); }, ArrowRight: () => { tx -= posun; vykresli(); },
      ArrowUp: () => { ty += posun; vykresli(); }, ArrowDown: () => { ty -= posun; vykresli(); },
      '+': () => zoomStred(1.4), '=': () => zoomStred(1.4), '-': () => zoomStred(1 / 1.4), 0: () => letNaVse() }[e.key];
    if (akce) { e.preventDefault(); akce(); }
  });
  // Fokus mimo výřez (Tab, čtečka) by pohled posunul jako stránku a mapa by ujela od kamery – posun se hned převede
  // na posun kamery (věc zůstane tam, kam ji prohlížeč posunul, tedy na očích).
  pohled.addEventListener('scroll', () => {
    const { scrollLeft: sx, scrollTop: sy } = pohled;
    if (!sx && !sy) return;
    pohled.scrollLeft = 0;
    pohled.scrollTop = 0;
    tx -= sx;
    ty -= sy;
    vykresli();
  });
  // Nápověda dole zůstane, dokud dítě poprvé něco nerozbalí (posouvání a přibližování ji neschová).
  let napovedaVidet = true;
  function schovejNapovedu() {
    if (!napovedaVidet) return;
    napovedaVidet = false;
    napoveda.classList.add('mg-pryc');
  }

  // ---------------------------------------------------------------- otevření a zavření
  const prepocitejKMin = () => { kMin = Math.min(0.5, pohledNa(ramecVsech(), { kMax: 1.15 })[2] * 0.6); };
  const naZmenuVelikosti = () => {
    const novy = zjistiRezim();
    if (novy !== rezim) {
      rezim = novy;
      zmer();
      prekresli({ animovat: false });
      nastavPohled(...cilUzlu(posledni || koren));
    } else vykresli();
    prepocitejKMin();
  };
  addEventListener('resize', naZmenuVelikosti);
  let zavrenoJak = 'zavrit';
  function zavri(jak) {
    zavrenoJak = jak;
    if (dialog.open) dialog.close();
  }
  const priZavreni = () => {
    dialog.removeEventListener('close', naZavreni);
    removeEventListener('resize', naZmenuVelikosti);
    cancelAnimationFrame(animace);
    cancelAnimationFrame(animaceStromu);
    if (aktivni === ovladac) aktivni = null;
    volby.zavreno?.(zavrenoJak);
  };
  // Událost „close“ chodí až po chvilce – když se mapa mezitím otevřela znovu (klepnutí na oznámení hned po
  // zavření), patří ještě tomu dřívějšímu zavření a nová mapa ji přejde.
  function naZavreni() { if (!dialog.open) priZavreni(); }
  dialog.addEventListener('close', naZavreni);
  // Esc nejdřív zavře kartičku, až pak mapu.
  dialog.onkeydown = (e) => {
    if (e.key !== 'Escape') return;
    if (!nabidkaStezek.hidden) { e.preventDefault(); prepniNabidkuStezek(false); stezkyTl.focus({ preventScroll: true }); } else if (!karta.hidden) { e.preventDefault(); zavriKartu(); }
  };
  dialog.oncancel = (e) => { if (!karta.hidden || !nabidkaStezek.hidden) e.preventDefault(); };
  const najdi = (id) => (id === koren.id ? koren : uzly.find((x) => x.id === id));
  const ovladac = {
    zrus: priZavreni,
    get pohled() { const [cx, cy] = stred(); return { cx, cy, k, rezim }; },
    mesta, ostrovy, pevniny, uzly,
    get otevrene() { return [...otevrene].map((u) => u.id); },
    vyber: (id) => { const u = najdi(id); if (u) vyber(u); },
    ukazKartu: (klic) => { const m = mesta.find((x) => x.klic === klic); if (m) ukazKartu(m); },
    get stezka() { return stezka ? { id: stezka.id, zastavky: zastavky.map((m) => m.klic) } : null; },
    zacniStezku: (id) => { const st = STEZKY.find((x) => x.id === id); if (st) zacniStezku(st); },
    ukazStezky: () => prepniNabidkuStezek(true),
    // Krátký text místo nápovědy dole (konec prohlídky) – zmizí s prvním rozbalením jako nápověda.
    napoveda: (text) => { napoveda.textContent = vlna(text); napoveda.classList.remove('mg-pryc'); napovedaVidet = true; },
  };
  aktivni = ovladac;
  if (!dialog.open) dialog.showModal();
  rezim = zjistiRezim();
  zmer();
  // Začátek: návrat po spuštění (stejné rozbalení, pohled i kartička), nebo „📍 Tady jsi“ (odkud se mapa otevřela,
  // kategorie je rozbalená), nebo celá mapa.
  const p = volby.pohled;
  for (const id of p?.otevrene || []) { const u = najdi(id); if (u) otevrene.add(u); }
  posledni = p ? najdi(p.posledni) || null : null;
  if (!p && cil && cil.typ !== 'pevnina') {
    for (const x of cestaUzlu(cil)) if (x.typ === 'provincie' || x.typ === 'ostrov') otevrene.add(x);
    posledni = cil;
  }
  const mestoZpet = p?.mesto ? mesta.find((x) => x.klic === p.mesto) : null;
  if (mestoZpet && !p.stezka && !otevrene.has(mestoZpet.ostrov)) {
    for (const x of cestaUzlu(mestoZpet.ostrov)) if (x.typ === 'provincie' || x.typ === 'ostrov') otevrene.add(x);
    posledni = mestoZpet.ostrov;
  }
  prekresli({ animovat: false });
  prepocitejKMin();
  if (p && p.rezim === rezim) nastavPohled(p.cx, p.cy, p.k);
  else nastavPohled(...cilUzlu(posledni || koren));
  popisStezek();
  const stezkaZpet = p?.stezka && STEZKY.find((x) => x.id === p.stezka);
  if (stezkaZpet) zacniStezku(stezkaZpet, { bezLetu: true, po: p.mesto });
  else if (mestoZpet) { ukazKartu(mestoZpet, { bezLetu: true }); mestoZpet.el.focus({ preventScroll: true }); } else nadpis.focus({ preventScroll: true });
  if (p || posledni) schovejNapovedu();
  return ovladac;
}
