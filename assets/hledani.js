// Vyhledávání na glóbu: státy, města, všechny obce a části obcí Česka, řeky, hory, památky, výpravy…
// Najde i nadiktovaný text („Najdi Čelákovice.“, „v Čelákovicích“), slova bez háčků a čárek, překlepy,
// i/y a podobné záměny, rozdělená nebo slepená slova, zkratky („Ústí n. L.“), čísla slovy („Praha šest“)
// a souřadnice („50,16 14,75“). Když nic nenajde, nabídne podobné názvy a hledání na internetu (OpenStreetMap).
import { tlacitkoHlas } from './hlas.js?v=b526d5a5';
import { dataUrl } from './styl.js?v=b526d5a5';

export const bezDiakritiky = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
// Text k porovnání: bez háčků a čárek, malými písmeny, interpunkce a pomlčky jako mezera, jedna mezera mezi slovy.
export const normalizuj = (s) => bezDiakritiky(String(s ?? '')).replace(/['’`´]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
// Jak se to vysloví: y = i, w = v, x = ks, q = kv, ph = f, th = t, zdvojená písmena jednou (děti i diktování se tu pletou).
const fonetika = (n) => n.replace(/ph/g, 'f').replace(/th/g, 't').replace(/ck/g, 'k').replace(/w/g, 'v').replace(/y/g, 'i')
  .replace(/x/g, 'ks').replace(/q/g, 'kv').replace(/(\p{L})\1+/gu, '$1');

const DRUH = {
  stat: ['stát', 0], hl: ['hlavní město', 1], hl2: ['hlavní město', 2], reg: ['město', 3], mesto: ['velkoměsto', 3],
  ocean: ['oceán', 1], more: ['moře / záliv', 4], pohori: ['pohoří', 4], vrchol: ['hora', 5], jezero: ['jezero', 5],
  reka: ['řeka', 5], poust: ['poušť', 5], krajina: ['krajina', 6], ostrov: ['ostrov', 6], poloostrov: ['poloostrov', 6],
  mys: ['mys', 7], vodopad: ['vodopád', 5], pol: ['pól', 6], proluka: ['proláklina', 7], svetadil: ['světadíl', 0],
  kraj: ['kraj', 1], cz_mesto: ['město v Česku', 2], cz_kraj_mesto: ['krajské město', 1], np: ['národní park', 3], chko: ['CHKO', 4],
  nadrz: ['nádrž / jezero', 5], nizina: ['nížina / pánev', 5], unesco: ['památka UNESCO', 4], zvire: ['zvíře', 3], hrad: ['hrad / zámek', 3],
  jidlo: ['typické jídlo', 3], svatek: ['svátek', 3], vyprava: ['výprava s průvodcem', 4], lekce: ['lekce ve Škole', 4], prostredi: ['zvířata a rostliny podle prostředí', 3],
  planeta: ['planeta', 2], 'planeta-misto': ['místo na planetě', 5], era: ['mapa minulosti', 4], pravek: ['pravěká Země', 4],
  dinosaurus: ['dinosaurus', 3], rezim: ['přepne glóbus', 4], alias: ['stát', 0], anglicky: ['anglicky', 1], obloha: ['na noční obloze', 4],
  cz_obec: ['obec', 4], cz_cast: ['část obce', 5], okres: ['okres', 4], osm: ['místo', 6], souradnice: ['souřadnice', 0],
};
// Obce podle druhu (z dat cesko_obce.json): popis a pořadí ve výsledcích.
const TYP_OBCE = [['obec', 4], ['městys', 4], ['město', 3], ['statutární město', 3]];

// Jak se státům běžně říká (a jak je děti často hledají) – ukáže se stát, kterému to patří.
// Dětská věta při hledání hlasem → jen to, co hledá (C019): „ehm, kde je Francie?“ → „Francie“, „najdi Nil, prosím“ → „Nil“.
export function ocistitDiktat(t) {
  let s = String(t || '').replace(/[.?!…,]+/g, ' ').replace(/\s+/g, ' ').trim();
  const vycpavky = /^(ehm+|hm+|e+|no|tak|aha|jo|a)\s+/i;
  const uvody = /^(ukaž(te)? mi|ukaž|najdi(te)?( mi)?|hledám|hledej|kde (je|leží|jsou|bydlí)|chci vidět|chci najít|kde se nachází|já chci)\s+/i;
  for (let i = 0; i < 5; i += 1) {
    const pred = s;
    s = s.replace(vycpavky, '').replace(uvody, '');
    if (s === pred) break;
  }
  return s.replace(/\s+(prosím|prosim)$/i, '').trim();
}

export const ALIASY = {
  GBR: ['Anglie', 'Británie', 'Velká Británie', 'Skotsko', 'Wales', 'Severní Irsko', 'UK'], USA: ['Amerika', 'USA', 'Spojené státy', 'US'],
  NLD: ['Holandsko'], CZE: ['Česká republika', 'ČR', 'Čechy', 'Morava', 'CZ'], SVK: ['Slovenská republika', 'SR'], DEU: ['SRN'],
  RUS: ['Ruská federace'], MDA: ['Moldávie'], MKD: ['Makedonie'], SWZ: ['Svazijsko'], MMR: ['Barma'], LKA: ['Cejlon'],
  IRN: ['Persie'], ARE: ['Emiráty', 'SAE'], KOR: ['Korea'], COD: ['Zair'], CIV: ["Côte d'Ivoire"], BIH: ['Bosna', 'Hercegovina'],
  TWN: ['Taiwan', 'Formosa'], CPV: ['Kapverdské ostrovy'], TLS: ['Timor'], CHE: ['Helvetie'], CHN: ['Čínská lidová republika'],
  PNG: ['Papua'], ZAF: ['JAR'], SAU: ['Arábie'], NZL: ['Zéland'], VAT: ['Svatý stolec'], TUR: ['Turkiye'],
};

// Diktování a dětské dotazy: co na začátku vynechat („najdi mi…“, „kde je…“, „do…“) a druhová slova („město…“).
const UVOD = ['najdi mi', 'najdi', 'najit', 'hledej mi', 'hledej', 'hledam', 'vyhledej', 'ukaz mi', 'ukaz', 'zobraz', 'chci videt', 'chci jet do',
  'chci', 'kde je', 'kde jsou', 'kde lezi', 'kde se nachazi', 'kde', 'jedeme do', 'jedu do', 'jak daleko je', 'mapa', 'mapu', 'prosim'];
const PREDLOZKY = ['v', 've', 'do', 'z', 'ze', 'u', 'na', 'k', 'ke', 'od', 'po', 'pres', 'za', 'pri', 'kolem', 'okolo'];
const DRUHOVA = ['mesto', 'mestecko', 'mestys', 'obec', 'vesnice', 'vesnicka', 'vesnici', 'ves', 'stat', 'zeme', 'reka', 'rece', 'hora', 'horu',
  'kopec', 'ostrov', 'jezero', 'more', 'pohori', 'hrad', 'zamek', 'cast', 'ctvrt', 'mestska cast', 'kraj', 'okres', 'misto'];
const CISLA = {
  jedna: 1, jeden: 1, dva: 2, dve: 2, tri: 3, ctyri: 4, pet: 5, sest: 6, sedm: 7, osm: 8, devet: 9, deset: 10, jedenact: 11, dvanact: 12,
  trinact: 13, ctrnact: 14, patnact: 15, sestnact: 16, sedmnact: 17, osmnact: 18, devatenact: 19, dvacet: 20, dvacetjedna: 21, dvacetdva: 22,
};

// Překlepy: Damerauova–Levenštejnova vzdálenost (prohozená písmena počítá jako jednu chybu), nejvýš `max`.
// Počítá se přes tři znovu použité řádky – rejstřík má přes 20 000 názvů a hledá se při každém písmenu.
let radky = [new Int32Array(64), new Int32Array(64), new Int32Array(64)];
function vzdalenost(a, b, max) {
  const n = a.length;
  const m = b.length;
  if (Math.abs(n - m) > max) return max + 1;
  if (m + 1 > radky[0].length) radky = [0, 1, 2].map(() => new Int32Array(m + 33));
  let [pred2, pred, ted] = radky;
  for (let j = 0; j <= m; j++) pred[j] = j;
  for (let i = 1; i <= n; i++) {
    ted[0] = i;
    let nejmensi = i;
    const ai = a.charCodeAt(i - 1);
    for (let j = 1; j <= m; j++) {
      const bj = b.charCodeAt(j - 1);
      let v = Math.min(pred[j] + 1, ted[j - 1] + 1, pred[j - 1] + (ai === bj ? 0 : 1));
      if (i > 1 && j > 1 && ai === b.charCodeAt(j - 2) && a.charCodeAt(i - 2) === bj) v = Math.min(v, pred2[j - 2] + 1);
      ted[j] = v;
      if (v < nejmensi) nejmensi = v;
    }
    if (nejmensi > max) return max + 1;
    [pred2, pred, ted] = [pred, ted, pred2];
  }
  return pred[m];
}

// Dotaz → varianty k porovnání: celý text, bez úvodních slov a předložek, bez druhového slova, s čísly místo slov.
function varianty(text) {
  const out = [];
  const pridej = (norm, pokuta, predlozka = false) => {
    norm = norm.trim();
    if (norm.length < 2 || out.some((v) => v.norm === norm)) return;
    const tokeny = norm.split(' ');
    const fon = fonetika(norm);
    out.push({ norm, tokeny, kompakt: norm.replace(/ /g, ''), fon, fonTokeny: fon.split(' '), fonKompakt: fon.replace(/ /g, ''), pokuta, predlozka });
  };
  const zaklad = normalizuj(text);
  pridej(zaklad, 0);
  let t = zaklad;
  let predlozka = false;
  for (let zmena = true; zmena;) {
    zmena = false;
    for (const u of UVOD) {
      if (t.startsWith(`${u} `)) { t = t.slice(u.length + 1); zmena = true; }
    }
    const slova = t.split(' ');
    if (slova.length > 1 && PREDLOZKY.includes(slova[0])) { t = slova.slice(1).join(' '); zmena = true; predlozka = true; }
  }
  pridej(t, 0, predlozka);
  pridej(t.replace(/^(slepou|obrysovou|malovanou|vlajkovou) mapu\b/, (_, adj) => adj.slice(0, -2) + 'a mapa'), 0, predlozka);
  // „Lhota u Kladna“, „Záryby nedaleko Čelákovic“, „Nová Ves okres Kolín“: hledá se první část, druhá je okolí.
  const okoli = /^(.+?) (?:u|blizko|nedaleko|vedle|kolem|okolo|v okrese|okres|v kraji|kraj) (.+)$/.exec(t);
  if (okoli) {
    pridej(okoli[1], 0.2, predlozka);
    out.okoli = okoli[2];
  }
  for (const d of DRUHOVA) if (t.startsWith(`${d} `)) pridej(t.slice(d.length + 1), 0.3, predlozka);
  const cisla = t.split(' ').map((w) => CISLA[w] ?? w).join(' ');
  if (cisla !== t) pridej(cisla, 0, predlozka);
  return out;
}

// Každé slovo dotazu je začátkem některého slova názvu (ve stejném pořadí) – „usti n l“ najde Ústí nad Labem.
// `kmen`: slovo může mít jinou koncovku (skloňování: „v Čelákovicích“, „do Prahy“, „z Hradce Králové“).
// `odZacatku`: první slovo dotazu musí sedět s prvním slovem názvu.
function slovaSedi(dotaz, nazev, kmen = false, odZacatku = false) {
  let j = 0;
  for (let i = 0; i < dotaz.length; i++) {
    const t = dotaz[i];
    let nasel = false;
    while (j < nazev.length) {
      const w = nazev[j++];
      if (w.startsWith(t) || (kmen && t.length >= 4 && [1, 2, 3].some((k) => t.length - k >= 3 && w.startsWith(t.slice(0, -k))))) {
        nasel = true;
        break;
      }
      if (odZacatku && i === 0) return false;
    }
    if (!nasel) return false;
  }
  return true;
}

// Jak dobře položka sedí na variantu dotazu (menší = lepší, null = nesedí).
function shoda(e, v) {
  if (e.kratkeNazvy?.includes(v.norm)) return 0;
  if (v.predlozka) {
    // Po předložce bývá slovo skloňované („do Prahy“, „z Brna“, „na Sněžku“, „ve Vídni“): názvy, které tak začínají,
    // jdou napřed – čím míň písmen se muselo ubrat a čím významnější místo, tím dřív (Praha před Jílovým u Prahy).
    const k = e.norm.startsWith(v.norm) ? 0 : kmenZacatku(v.tokeny, e.tokeny);
    if (k != null) return 1.5 + 0.1 * k - 0.06 * slava(e);
    const s = shodaPresna(e, v);
    return s == null ? null : s + 1;
  }
  return shodaPresna(e, v);
}
// Jak je místo známé (pro skloňované dotazy): státy a velká města víc než vesnice a osady.
const SLAVA = {
  stat: 10, alias: 9, hl: 9, hl2: 8, svetadil: 9, ocean: 8, kraj: 8, cz_kraj_mesto: 8, cz_mesto: 7, mesto: 7, reg: 6, more: 6, pohori: 6,
  reka: 6, vrchol: 6, poust: 6, np: 6, jezero: 5, nadrz: 5, ostrov: 5, poloostrov: 5, chko: 5, hrad: 5, unesco: 5, okres: 5,
};
function slava(e) {
  if (e.druh === 'cz_obec') return Math.log10((e.pop || 0) + 10);
  if (e.druh === 'cz_cast') return 1.5;
  return SLAVA[e.druh] ?? 4;
}
// Malé obce a části obcí dostanou přirážku podle velikosti (obce, ke které patří): „Hradec“ ukáže napřed Hradec Králové,
// „Brandýs“ Brandýs nad Labem (ne osadu Brandýs), ale pražský Žižkov je před vesnicí Žižkovo Pole a Ostrov (město) zůstane první.
function prirazkaMista(e) {
  const male = (pop) => Math.min(1, Math.max(0, 1 - 0.45 * Math.log10(Math.max(pop || 1, 1) / 1000)));
  if (e.druh === 'cz_obec') return male(e.pop);
  if (e.druh === 'cz_cast') return male(e.obecPop) + 0.8;
  // Hradů a zámků je v rejstříku přes 500 – méně známé (málo odkazů na Wikipedii) až za stejnojmenným městem.
  if (e.druh === 'hrad') return Math.min(0.8, Math.max(0.1, 0.8 - 0.25 * (e.vaha || 0)));
  return 0;
}
// Kolik písmen z konce slov dotazu se muselo ubrat, aby názvy začínaly stejně (null = nesedí).
function kmenZacatku(dotaz, nazev) {
  let nejvic = 0;
  let j = 0;
  for (let i = 0; i < dotaz.length; i++) {
    const t = dotaz[i];
    let k = null;
    while (j < nazev.length && k == null) {
      const w = nazev[j++];
      if (w.startsWith(t)) k = 0;
      else if (t.length >= 4) k = [1, 2, 3].find((x) => t.length - x >= 3 && w.startsWith(t.slice(0, -x))) ?? null;
      if (k == null && i === 0) return null;
    }
    if (k == null) return null;
    nejvic = Math.max(nejvic, k);
  }
  return nejvic;
}
function shodaPresna(e, v) {
  if (e.norm === v.norm) return 0;
  if (e.norm.startsWith(v.norm)) return 1;
  if (slovaSedi(v.tokeny, e.tokeny)) return 2;
  if (v.kompakt.length >= 4 && e.kompakt.startsWith(v.kompakt)) return 3;
  if (v.norm.length >= 3 && e.norm.includes(v.norm)) return 4;
  if (v.fon.length >= 3 && (e.fon.startsWith(v.fon) || e.fonKompakt.startsWith(v.fonKompakt) || slovaSedi(v.fonTokeny, e.fonTokeny))) return 5;
  if (v.norm.length >= 4 && slovaSedi(v.tokeny, e.tokeny, true)) return 6;
  return null;
}

// Souřadnice: „50.16, 14.75“, „50,16 14,75“, „50°10′ s. š., 14°45′ v. d.“, „33.9 S 18.4 E“.
const CAST = /(-?\d{1,3}(?:[.,]\d+)?)\s*°?\s*(?:(\d{1,2}(?:[.,]\d+)?)\s*['′’]\s*)?(?:(\d{1,2}(?:[.,]\d+)?)\s*(?:["″”]|'')\s*)?(s\.?\s*š\.?|j\.?\s*š\.?|v\.?\s*d\.?|z\.?\s*d\.?|[nsewjzv](?![a-zá-ž]))?/giu;
export function souradnice(text) {
  const t = String(text ?? '').trim();
  if (!/\d/.test(t)) return null;
  const casti = [...t.matchAll(CAST)].filter((m) => m[0].trim());
  if (casti.length !== 2) return null;
  if (t.replace(CAST, '').replace(/[\s,;]+/g, '').length) return null;
  const hodnota = (m) => {
    const c = (x) => (x ? Number(x.replace(',', '.')) : 0);
    const stupne = c(m[1]);
    return Math.sign(stupne || 1) * (Math.abs(stupne) + c(m[2]) / 60 + c(m[3]) / 3600);
  };
  const svet = (m) => bezDiakritiky(m[4] || '').replace(/[.\s]/g, '');
  let [a, b] = casti;
  // „14 v. d. 50 s. š.“ – nejdřív délka, pak šířka.
  if (['vd', 'zd', 'e', 'w', 'v', 'z'].includes(svet(a)) || ['ss', 'js', 'n', 's', 'j'].includes(svet(b))) [a, b] = [b, a];
  let lat = hodnota(a);
  let lng = hodnota(b);
  // „S“ je česky sever, anglicky jih (South) – anglicky, když je délka E/W nebo šířka N („33.9 S 18.4 E“ = Kapské Město).
  const anglicky = ['e', 'w'].includes(svet(b)) || svet(a) === 'n';
  if (['js', 'j'].includes(svet(a)) || (anglicky && svet(a) === 's')) lat = -Math.abs(lat);
  if (['zd', 'w', 'z'].includes(svet(b))) lng = -Math.abs(lng);
  if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180)) return null;
  const f = (x) => new Intl.NumberFormat('cs-CZ', { maximumFractionDigits: 4 }).format(Math.abs(x));
  return { lat, lng, name: `${f(lat)}° ${lat >= 0 ? 's' : 'j'}. š., ${f(lng)}° ${lng >= 0 ? 'v' : 'z'}. d.` };
}

// Ikonka u výsledku – ať se v seznamu dá rychle poznat, co je stát, město, řeka…
const IKONA = {
  hl: '🏛️', hl2: '🏛️', reg: '🏙️', mesto: '🏙️', cz_mesto: '🏘️', cz_kraj_mesto: '🏙️', kraj: '🗺️', ocean: '🌊', more: '🌊',
  pohori: '⛰️', vrchol: '🏔️', jezero: '💧', nadrz: '💧', reka: '〰️', poust: '🏜️', krajina: '🌄', ostrov: '🏝️', poloostrov: '🏝️',
  mys: '📍', vodopad: '💦', pol: '🧊', proluka: '⬇️', svetadil: '🌍', np: '🌲', chko: '🌳', nizina: '🌾', unesco: '🏛️', hrad: '🏰',
  anglicky: '🔤', nahoda: '🎲', vyprava: '🧭', lekce: '🏫', planeta: '🪐', 'planeta-misto': '🚀', era: '📜', pravek: '🦕', dinosaurus: '🦖', rezim: '✨', obloha: '🌌',
  cz_obec: '🏡', cz_cast: '🏠', okres: '🗺️', osm: '🌐', souradnice: '🧭',
};

// Hledání na internetu: OpenStreetMap (Nominatim) – jen po klepnutí nebo Enteru, ne při psaní (pravidla služby).
const NOMINATIM = 'https://nominatim.openstreetmap.org/search';
// Výsledky z internetu v téhle návštěvě (A042) – stejný dotaz podruhé službu nezatíží (nejvýš 50 dotazů, nejstarší ven).
const MEZIPAMET_ONLINE = new Map();
const OSM_DRUH = {
  city: 'město', town: 'město', village: 'vesnice', hamlet: 'osada', suburb: 'čtvrť', quarter: 'čtvrť', neighbourhood: 'čtvrť',
  isolated_dwelling: 'samota', farm: 'statek', locality: 'místo', island: 'ostrov', islet: 'ostrůvek', peak: 'hora', hill: 'kopec',
  volcano: 'sopka', river: 'řeka', stream: 'potok', lake: 'jezero', reservoir: 'nádrž', pond: 'rybník', water: 'vodní plocha',
  castle: 'hrad / zámek', ruins: 'zřícenina', museum: 'muzeum', zoo: 'zoo', attraction: 'zajímavost', viewpoint: 'vyhlídka',
  monument: 'památník', memorial: 'památník', church: 'kostel', place_of_worship: 'místo modliteb', park: 'park', forest: 'les', wood: 'les',
  mountain_range: 'pohoří', ridge: 'hřbet', bay: 'záliv', beach: 'pláž', cave_entrance: 'jeskyně', waterfall: 'vodopád',
  station: 'nádraží', aerodrome: 'letiště', school: 'škola', stadium: 'stadion', administrative: 'území', country: 'stát',
  state: 'kraj / země', region: 'oblast', county: 'okres', municipality: 'obec', road: 'ulice', residential: 'ulice', street: 'ulice',
};

let spzOkresu = null; // kódy starých SPZ okresů (assets/okresy-spz.js) – načtou se, až je někdo hledá
const NAHODA = { name: 'Náhodný stát', druh: 'nahoda' };
const NA_STRANU = 10;
const pockej = (ms) => new Promise((r) => setTimeout(r, ms));

// Barva ikony a krátký štítek místo přeskupení výsledků. Nejlepší shoda tak zůstane první i pro Enter.
function stitekVysledku(e) {
  // Položka bez popisu (třeba nová položka nabídky) dostane obecný štítek – chyba by jinak rozbila celý seznam výsledků.
  const popis = e.popis || '';
  if (e.druh === 'vyprava' || e.oddil === 'vypravy') return ['poznavani', 'Výprava'];
  if (e.druh === 'lekce') return ['poznavani', 'Škola'];
  if (e.druh === 'era' || e.druh === 'pravek' || e.akce?.startsWith('tema')) return ['mapa', 'Mapa'];
  if (e.druh !== 'rezim') {
    const druh = ['bod', 'zvire', 'jidlo', 'svatek', 'prostredi', 'dinosaurus', 'obloha', 'planeta'].includes(e.druh)
      ? ['poznavani', 'Objevuj'] : ['misto', 'Místo'];
    return [...druh, e.popis, e.druh !== 'stat' && e.stat];
  }
  if (e.souborMapy) return ['mapa', 'Mapa k tisku', popis.split(' · ').at(-1)];
  if (e.akce === 'stahovani') return ['mapa', 'Mapa k tisku'];
  if (e.jeVrstva) return ['mapa', 'Vrstva mapy', popis.split(' → ').at(-1)];
  if (e.kvizTema || e.oddil === 'kvizy' || e.oddil === 'hry' || e.akce?.startsWith('kviz')) return ['hra', 'Hra', e.kvizTema && popis.split(' · ')[1]];
  if (e.oddil === 'tisk' || e.akce?.startsWith('tisk')) return ['nabidka', 'Tisk'];
  // Další položky mají v popisu cestu z nabídky, např. „🚀 Objevuj → Vesmír“.
  const [domov, oddil] = popis.split(' → ');
  return ['nabidka', oddil ? domov.replace(/^\S+\s/, '') : 'Nabídka', oddil];
}

export class Hledani {
  /** `doplnky` – volitelná funkce vracející Promise s dalšími položkami (Česko, památky…) */
  constructor({ input, seznam, info, onVyber, doplnky, onNahoda, skryte }) {
    this.input = input;
    this.onNahoda = onNahoda;
    this.rezimNabidky = false;
    this.seznam = seznam;
    this.info = info;
    this.onVyber = onVyber;
    this.doplnky = doplnky;
    this.skryte = skryte; // (položka) → true, když ji rodiče schovali
    this.index = null;
    this.hotovo = null; // rejstřík načtený (pole položek)
    this.radky = [];
    this.vysledky = [];
    this.aktivni = -1;
    this.poradi = 0; // pořadí dotazu – výsledky staršího dotazu (pomalé načítání, diktování po kouscích) se zahodí
    this.vic = false;
    // Při návratu jde přepsat celý původní dotaz.
    input.addEventListener('focus', () => {
      this.pripravit().catch(() => {});
      const predchozi = input.value;
      if (predchozi) setTimeout(() => { if (document.activeElement === input && input.value === predchozi) input.select(); }, 0);
      if (normalizuj(predchozi).length >= 2) this.hledej();
      else this.nabidka(true);
    });
    // Diktování vkládá text po kouscích – hledá se chvilku po poslední změně.
    input.addEventListener('input', () => {
      this.poradi += 1;
      this.vic = false;
      this.online = null;
      clearTimeout(this.cekani);
      if (normalizuj(input.value).length < 2) return this.nabidka();
      if (!this.hotovo) this.ukazStav('⏳ Načítám rejstřík míst…');
      this.cekani = setTimeout(() => this.hledej(), 70);
    });
    input.addEventListener('compositionend', () => input.dispatchEvent(new Event('input')));
    // ✕ v poli: smaže text a vrátí nabídku pro prázdné pole (na iPadu Safari vlastní křížek nemá).
    const smazat = document.getElementById('hledat-smazat');
    if (smazat) {
      const ukaz = () => { smazat.hidden = !input.value || input.disabled; };
      input.addEventListener('input', ukaz);
      input.addEventListener('focus', ukaz);
      input.addEventListener('blur', () => setTimeout(ukaz, 160));
      // Myš ponechá fokus v poli. Safari potřebuje výchozí dotyk, aby doručilo kliknutí.
      smazat.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') e.preventDefault(); });
      smazat.addEventListener('click', () => {
        input.value = '';
        input.focus();
        input.dispatchEvent(new Event('input'));
      });
    }
    input.addEventListener('search', () => { if (!input.value) this.nabidka(true); });
    input.addEventListener('keydown', (e) => this.klavesy(e));
    // Zavřít až po kliknutí do nabídky – a ne, když se mezitím do pole znovu kliklo (nové hledání).
    const pole = input.closest('.hledani') || input;
    const poOdchodu = () => setTimeout(() => {
      if (!pole.contains(document.activeElement) && !this.seznam.contains(document.activeElement)) this.zavri();
    }, 150);
    pole.addEventListener('focusout', poOdchodu);
    this.seznam.addEventListener('focusout', poOdchodu);
    document.getElementById('hledat-zpet')?.addEventListener('click', () => this.zpet());
    // Esc i z mikrofonu, mazání a tlampačů má zavřít jen hledání, ne kartu pod ním.
    const zavriNaEsc = (e) => {
      if (e.key !== 'Escape' || this.seznam.hidden || e.isComposing) return;
      e.preventDefault();
      e.stopPropagation();
      this.zpet();
    };
    pole.addEventListener('keydown', zavriNaEsc);
    this.seznam.addEventListener('keydown', zavriNaEsc);
  }

  // ------------------------------------------------------------ rejstřík
  async pripravit() {
    if (this.index) return this.index;
    this.index = (async () => {
      const [labels, mesta, priroda, reky, obce] = await Promise.all(
        ['staty_popisky.json', 'mesta.json', 'priroda_popisky.json', 'reky_rejstrik.json', 'cesko_obce.json'].map((f) => fetch(dataUrl(f)).then((r) => {
          if (!r.ok) throw new Error(`${f}: ${r.status}`);
          return r.json();
        })),
      );
      const out = [];
      const add = (name, druh, lng, lat, extra = {}) => {
        if (!name) return;
        const [popis, priorita] = DRUH[druh] || [druh, 8];
        out.push({ name, norm: normalizuj(name), druh, popis, priorita, lng, lat, ...extra });
      };
      for (const f of labels.features) {
        const [lng, lat] = f.geometry.coordinates;
        add(f.properties.name, 'stat', lng, lat, { id: f.properties.id, vaha: -f.properties.rank });
      }
      for (const f of mesta.features) {
        const [lng, lat] = f.geometry.coordinates;
        const st = this.info[f.properties.id];
        add(f.properties.name, f.properties.typ, lng, lat, { vaha: Math.log10(f.properties.pop + 10), stat: st?.name, idStatu: f.properties.id, pop: f.properties.pop, wiki: f.properties.wiki });
      }
      for (const f of priroda.features) {
        const [lng, lat] = f.geometry.coordinates;
        add(f.properties.name, f.properties.vrstva, lng, lat, { vaha: -(f.properties.sr ?? 9), wiki: f.properties.wiki, vyska: f.properties.vyska, pv: f.properties.pv });
      }
      for (const r of reky) add(r.name, 'reka', r.bod[0], r.bod[1], { vaha: -r.sr, wiki: r.wiki, bbox: r.bbox });
      if (this.doplnky) {
        try {
          for (const e of await this.doplnky()) add(e.name, e.druh, e.lng, e.lat, e);
        } catch (err) {
          console.warn('hledání – doplňky', err);
        }
      }
      this.pridejObce(obce, out, add);
      for (const e of out) this.doplnTvary(e);
      this.hotovo = out;
      // Části obcí (vesnice, čtvrti) jsou ve zvláštním souboru – načtou se hned potom.
      this.nactiCasti().catch((err) => console.warn('hledání – části obcí', err));
      return out;
    })();
    this.index.catch(() => { this.index = null; });
    return this.index;
  }

  doplnTvary(e) {
    if (e.kratkeNazvy) e.kratkeNazvy = e.kratkeNazvy.map(normalizuj);
    e.tokeny = e.norm.split(' ');
    e.kompakt = e.norm.replace(/ /g, '');
    e.fon = fonetika(e.norm);
    e.fonTokeny = e.fon.split(' ');
    e.fonKompakt = e.fon.replace(/ /g, '');
  }

  // Všechny obce Česka a okresy (z dat cesko_obce.json). Velká města, která už v rejstříku jsou, se jen doplní o okres.
  pridejObce(data, out, add) {
    if (!data?.obce) return;
    const kraje = data.kraje.map(([, n]) => n);
    const okresy = data.okresy.map(([n, k]) => ({ n, kraj: kraje[k], obce: [] }));
    const mestaCz = new Map();
    for (const e of out) {
      if (['cz_mesto', 'cz_kraj_mesto', 'hl'].includes(e.druh)) (mestaCz.get(e.norm) || mestaCz.set(e.norm, []).get(e.norm)).push(e);
    }
    this.obce = [];
    for (const [name, lng, lat, pop, k, o, typ, wiki] of data.obce) {
      const okres = okresy[o];
      const zaznam = { name, lng, lat, pop, kraj: kraje[k], okres: okres?.n, typ: TYP_OBCE[typ]?.[0] || 'obec', wiki: wiki || name };
      this.obce.push(zaznam);
      okres?.obce.push(zaznam);
      const stejne = (mestaCz.get(normalizuj(name)) || []).find((e) => Math.abs(e.lng - lng) < 0.08 && Math.abs(e.lat - lat) < 0.05);
      if (stejne) {
        stejne.okres ||= okres?.n;
        stejne.typObce ||= zaznam.typ;
        continue;
      }
      const [popis, priorita] = TYP_OBCE[typ] || TYP_OBCE[0];
      add(name, 'cz_obec', lng, lat, {
        popis, priorita, stat: okres ? `okres ${okres.n}` : kraje[k], kraj: kraje[k], okres: okres?.n, typObce: popis, pop,
        wiki: zaznam.wiki, vaha: Math.log10(pop + 10), cesko: true,
      });
    }
    for (const ok of okresy) {
      if (!ok.obce.length) continue;
      let [w, s, e, n] = [180, 90, -180, -90];
      for (const x of ok.obce) {
        w = Math.min(w, x.lng); e = Math.max(e, x.lng); s = Math.min(s, x.lat); n = Math.max(n, x.lat);
      }
      const obyvatel = ok.obce.reduce((a, x) => a + x.pop, 0);
      const mesta = [...ok.obce].sort((a, b) => b.pop - a.pop).slice(0, 6);
      add(`okres ${ok.n}`, 'okres', mesta[0].lng, mesta[0].lat, {
        stat: ok.kraj, kraj: ok.kraj, bbox: [w - 0.03, s - 0.02, e + 0.03, n + 0.02], pocet: ok.obce.length, obyvatel,
        mesta: mesta.map((x) => ({ name: x.name, lng: x.lng, lat: x.lat, pop: x.pop, typ: x.typ })), vaha: Math.log10(obyvatel + 10), cesko: true,
      });
    }
  }

  // Části obcí a městské části (Smíchov, Líšeň, Praha 6, vesnice patřící k větší obci).
  async nactiCasti() {
    if (this.casti) return this.casti;
    this.casti = (async () => {
      const [index, data] = await Promise.all([this.pripravit(), fetch(dataUrl('cesko_casti.json')).then((r) => {
        if (!r.ok) throw new Error(`cesko_casti.json: ${r.status}`);
        return r.json();
      })]);
      const velka = new Set(['statutární město']);
      for (const [name, lng, lat, o, mc] of data.casti) {
        const obec = this.obce?.[o];
        if (!obec) continue;
        const ctvrt = velka.has(obec.typ) || obec.name === 'Praha';
        const mestska = data.mestske_casti[mc];
        const e = {
          name, norm: normalizuj(name), druh: 'cz_cast', popis: ctvrt ? 'čtvrť' : 'část obce', priorita: 5, lng, lat,
          stat: mestska ? `${obec.name}, ${mestska}` : obec.name, obec: obec.name, obecBod: [obec.lng, obec.lat], obecPop: obec.pop, mestskaCast: mestska,
          kraj: obec.kraj, okres: obec.okres, vaha: Math.log10(obec.pop + 10) - 1, cesko: true,
        };
        this.doplnTvary(e);
        index.push(e);
      }
      this.castiHotovo = true;
      // Kdo mezitím hledal, uvidí i vesnice a čtvrti.
      // Výsledky se obnoví jen v otevřeném seznamu – po Esc zůstane zavřený, i když fokus zůstal v poli.
      if (document.activeElement === this.input && !this.seznam.hidden && !this.rezimNabidky && normalizuj(this.input.value).length >= 2) this.hledej();
      return index;
    })();
    this.casti.catch(() => { this.casti = null; });
    return this.casti;
  }

  // ------------------------------------------------------------ hledání
  // Najde položky pro varianty dotazu (bez překlepů), seřazené od nejlepší.
  najdi(index, vars) {
    const nalezene = [];
    for (const e of index) {
      let nej = null;
      const prirazka = prirazkaMista(e);
      for (const v of vars) {
        const s = shoda(e, v);
        if (s != null && (nej == null || s + v.pokuta + prirazka < nej.s)) nej = { s: s + v.pokuta + prirazka, v };
      }
      if (nej) nalezene.push({ e, s: nej.s, v: nej.v });
    }
    return this.serad(nalezene);
  }

  // Překlepy („francje“, „celakovyce“, „londin“): u kratších slov 1 chyba, od 9 písmen 2 (`navic` pro „možná jsi myslel“).
  preklepy(index, vars, uz, navic = 0) {
    const nalezene = [];
    for (const e of index) {
      if (uz.has(e) || e.priorita > 6) continue;
      let nej = null;
      for (const v of vars) {
        if (v.kompakt.length < 4) continue;
        const max = (v.kompakt.length >= 9 ? 2 : 1) + navic;
        let d = Math.min(vzdalenost(v.kompakt, e.kompakt, max), vzdalenost(v.fonKompakt, e.fonKompakt, max));
        if (e.tokeny.length > 1 && v.tokeny.length === 1) for (const w of e.tokeny) d = Math.min(d, vzdalenost(v.norm, w, max));
        if (d <= max && (!nej || 7 + d + v.pokuta < nej.s)) nej = { s: 7 + d + v.pokuta, v };
      }
      if (nej) nalezene.push({ e, s: nej.s, v: nej.v });
    }
    return this.serad(nalezene);
  }

  serad(nalezene) {
    const videne = new Set();
    const vypravy = new Set();
    const mista = new Map(); // název|druh|stát → už ukázané polohy
    if (this.skryte) nalezene = nalezene.filter(({ e }) => !this.skryte(e));
    return nalezene
      // U stejné přesné shody (Austrálie) má přednost karta státu před popiskem světadílu.
      .sort((a, b) => a.s - b.s || a.e.priorita - b.e.priorita
        || Number(b.s === 0 && b.e.druh === 'stat') - Number(a.s === 0 && a.e.druh === 'stat')
        || (b.e.vaha ?? 0) - (a.e.vaha ?? 0) || a.e.name.length - b.e.name.length)
      .filter(({ e }) => {
        // Stejná výprava z nabídky i přímo z katalogu, např. „Česko UNESCO – výprava“ a „Česko UNESCO“.
        if (e.druh === 'vyprava' || e.oddil === 'vypravy') {
          const nazev = e.norm.replace(/ vyprava$/, '');
          if (vypravy.has(nazev)) return false;
          vypravy.add(nazev);
        }
        // Stejné místo z obou datových sad (např. Vltava ze světa i z Česka) jen jednou; stejnojmenné obce v různých okresech zvlášť.
        if (e.druh === 'reka') {
          if (videne.has(e.norm)) return false;
          videne.add(e.norm);
          return true;
        }
        // Stejný název, druh i stát (okres) do ~5 km = totéž místo – Sněžka je v datech světa i Česka o kousek jinde.
        // Popisek z mapy a z tematické vrstvy se může lišit jen velikostí písmen (jezero / Jezero).
        const k = `${e.norm}|${e.popis?.toLowerCase()}|${e.stat || ''}`;
        const uz = mista.get(k) || [];
        if (uz.some(([x, y]) => Math.abs(x - e.lng) < 0.07 && Math.abs(y - e.lat) < 0.05)) return false;
        mista.set(k, [...uz, [e.lng, e.lat]]);
        return true;
      });
  }

  async hledej() {
    clearTimeout(this.cekani);
    const poradi = ++this.poradi;
    const text = this.input.value.trim().replace(/[.?!…]+$/, '');
    const vars = varianty(text);
    if (!vars.length) return this.nabidka();
    this.rezimNabidky = false;
    this.text = text;
    let index;
    try {
      index = await this.pripravit();
    } catch (err) {
      console.warn('hledání', err);
      if (poradi === this.poradi) this.ukazStav('Rejstřík míst se nepodařilo načíst – zkontroluj připojení k internetu.');
      return;
    }
    if (poradi !== this.poradi) return;
    this.dotazy = vars;
    let nalezene = this.najdi(index, vars);
    // Překlepy jen jako doplněk: když nic dobrého nesedí, nebo pár navíc, když dobrých výsledků je málo.
    const dobre = nalezene.filter((x) => x.s <= 2).length;
    if (nalezene.length < 5) nalezene = [...nalezene, ...this.preklepy(index, vars, new Set(nalezene.map((x) => x.e))).slice(0, dobre ? 2 : 8)];
    // Okolí („Lhota u Kladna“): místa do 30 km od Kladna napřed.
    if (vars.okoli) {
      const stred = this.najdi(index, varianty(vars.okoli)).find((x) => x.e.lng != null)?.e;
      if (stred) {
        const km = (e) => Math.hypot((e.lng - stred.lng) * 111 * Math.cos((stred.lat * Math.PI) / 180), (e.lat - stred.lat) * 111);
        for (const x of nalezene) if (x.e !== stred && x.e.lng != null && km(x.e) < 30) x.s -= 0.6;
        nalezene = this.serad(nalezene);
      }
    }
    // Stará SPZ (K130): „BN“, „spz BN“ nebo „značka BN“ najde okres Benešov. Velkými písmeny nebo se slovem SPZ jde okres
    // napřed, jinak („bn“) až za místy, jejichž název tak začíná.
    const spz = /^(?:(?:star[áa]\s+)?(?:spz|zna[čc]ka|poznávací značka)\s+)?([a-zA-Z]{2})$/i.exec(text);
    if (spz) {
      const SPZ = await (spzOkresu ||= import('./okresy-spz.js?v=b526d5a5').then((m) => m.SPZ_OKRESU).catch(() => ({})));
      if (poradi !== this.poradi) return;
      const kod = spz[1].toUpperCase();
      const okres = Object.keys(SPZ).find((o) => SPZ[o][0].includes(kod));
      const e = okres && index.find((x) => x.druh === 'okres' && x.name === `okres ${okres}`);
      if (e) nalezene = this.serad([{ e: { ...e, popis: `okres se starou SPZ ${kod}` }, s: spz[1] === kod || text.length > 2 ? -0.5 : 2.5, v: vars[0] },
        ...nalezene.filter((x) => x.e !== e)]);
    }
    const sour = souradnice(text);
    if (sour) nalezene.unshift({ e: { ...sour, druh: 'souradnice', popis: 'souřadnice', priorita: 0, norm: '' }, s: -1 });
    this.nalezene = nalezene;
    const radky = nalezene.slice(0, this.vic ? 40 : NA_STRANU).map((x) => ({ typ: 'polozka', e: x.e, v: x.v }));
    if (!this.vic && nalezene.length > NA_STRANU) radky.push({ typ: 'akce', akce: 'vice', text: `Ukázat další (${Math.min(nalezene.length, 40) - NA_STRANU})` });
    if (!nalezene.length) {
      radky.push({ typ: 'info', text: `Nic jsem nenašel pro „${text}“.` });
      // Možná jsi myslel: podobné názvy s jednou chybou navíc.
      const podobne = this.preklepy(index, vars, new Set(), 1).slice(0, 3);
      if (podobne.length) {
        radky.push({ typ: 'nadpis', text: 'Možná jsi myslel' });
        for (const x of podobne) radky.push({ typ: 'polozka', e: x.e, v: x.v, navrh: true });
      }
    }
    const presnaFunkce = nalezene[0]?.e.druh === 'rezim' && nalezene[0].s === 0;
    if (!presnaFunkce && (nalezene.length < 3 || !nalezene.some((x) => x.s <= 2)) && normalizuj(text).length >= 3 && !sour) radky.push({ typ: 'akce', akce: 'online', text: `Hledat „${text}“ na internetu`, popis: 'OpenStreetMap' });
    if (!nalezene.length && !this.castiHotovo) radky.push({ typ: 'info', text: '⏳ Ještě načítám vesnice a čtvrti…' });
    else if (!nalezene.length) radky.push({ typ: 'info', text: 'Tip: stačí napsat začátek názvu, třeba „Čelák“.' });
    if (this.online?.text === text) radky.push(...this.online.radky);
    this.nastavRadky(radky);
    return true;
  }

  // Nadiktovaný text: rozpoznávání řeči vrátí víc možností – vezme se ta, pro kterou se nejlíp něco najde.
  async hledejHlasem(prepisy) {
    // Ke každému přepisu i očištěná varianta („kde je Francie“ → „Francie“) – vybere se ta, pro kterou se najde nejvíc.
    const moznosti = [...new Set(prepisy.flatMap((p) => {
      const t = String(p || '').trim().replace(/[.?!…]+$/, '');
      const c = ocistitDiktat(t);
      return c && c !== t ? [c, t] : [t];
    }).filter(Boolean))];
    if (!moznosti.length) return;
    let nej = { text: moznosti[0], s: Infinity };
    try {
      const index = await this.pripravit();
      for (const [i, text] of moznosti.entries()) {
        const vars = varianty(text);
        const prvni = this.najdi(index, vars)[0] || this.preklepy(index, vars, new Set())[0];
        const s = (prvni ? prvni.s : 50) + i * 0.1;
        if (s < nej.s) nej = { text, s };
      }
    } catch { /* bez rejstříku vezme první přepis */ }
    this.input.value = nej.text;
    this.input.focus({ preventScroll: true });
    this.vic = false;
    this.online = null;
    return this.hledej();
  }

  // Hledání na internetu (OpenStreetMap / Nominatim) – vesnice, ulice a místa po celém světě, i ta, co rejstřík nemá.
  async hledejOnline() {
    const text = this.text || this.input.value.trim();
    if (!text || this.online?.text === text && this.online.hotovo) return;
    const poradi = this.poradi;
    this.online = { text, radky: [{ typ: 'info', text: '🌐 Hledám na internetu…' }] };
    this.nastavRadky([...this.radky.filter((r) => r.akce !== 'online'), ...this.online.radky]);
    const radky = [{ typ: 'nadpis', text: 'Na internetu (OpenStreetMap)' }];
    try {
      let data = MEZIPAMET_ONLINE.get(text);
      if (!data) {
        // Nejvýš jeden dotaz za sekundu (pravidla služby).
        const od = Date.now() - (Hledani.posledniOnline || 0);
        if (od < 1100) await pockej(1100 - od);
        Hledani.posledniOnline = Date.now();
        const url = `${NOMINATIM}?${new URLSearchParams({ q: text, format: 'jsonv2', 'accept-language': 'cs', addressdetails: '1', limit: '8' })}`;
        const odpoved = await fetch(url, { headers: { Accept: 'application/json' } });
        if (!odpoved.ok) throw new Error(`Nominatim ${odpoved.status}`);
        data = await odpoved.json();
        MEZIPAMET_ONLINE.set(text, data);
        if (MEZIPAMET_ONLINE.size > 50) MEZIPAMET_ONLINE.delete(MEZIPAMET_ONLINE.keys().next().value);
      }
      const videne = new Set();
      for (const r of data) {
        const a = r.address || {};
        const name = r.name || r.display_name.split(',')[0];
        const popis = OSM_DRUH[r.type] || OSM_DRUH[r.addresstype] || 'místo';
        const kde = a.country_code === 'cz' ? [a.county || a.municipality, a.state].filter(Boolean)[0] : a.country;
        const k = `${name}|${popis}|${kde}`;
        if (videne.has(k)) continue;
        videne.add(k);
        const bb = (r.boundingbox || []).map(Number);
        radky.push({
          typ: 'polozka',
          e: {
            name, norm: normalizuj(name), druh: 'osm', popis, priorita: 6, stat: kde, lng: Number(r.lon), lat: Number(r.lat),
            bbox: bb.length === 4 ? [bb[2], bb[0], bb[3], bb[1]] : null, adresa: r.display_name, osmTyp: r.type, cesko: a.country_code === 'cz',
          },
        });
      }
      if (radky.length === 1) radky.push({ typ: 'info', text: 'Ani na internetu jsem nic nenašel – zkus jiný zápis.' });
    } catch (err) {
      console.warn('hledání na internetu', err);
      radky.push({ typ: 'info', text: 'Na internetu se teď hledat nepodařilo – zkontroluj připojení.' });
    }
    if (poradi !== this.poradi && this.text !== text) return;
    this.online = { text, radky, hotovo: true };
    // Seznam zavřený mezitím (Esc, odchod z pole) se sám znovu neotevře – výsledky počkají v paměti.
    if (this.seznam.hidden) return;
    this.nastavRadky([...this.radky.filter((r) => r.akce !== 'online' && !(r.typ === 'info' && r.text.startsWith('🌐'))), ...radky]);
  }

  nabidka(vynutit = false) {
    if (!vynutit && normalizuj(this.input.value).length >= 2) return;
    this.poradi += 1;
    if (document.activeElement !== this.input || !this.onNahoda) return this.zavri();
    this.rezimNabidky = true;
    this.hodnotaNabidky = this.input.value;
    this.nastavRadky([{ typ: 'polozka', e: NAHODA }], -1);
  }

  // ------------------------------------------------------------ seznam výsledků
  ukazStav(text) {
    this.rezimNabidky = false;
    this.nastavRadky([{ typ: 'info', text }], -1);
  }

  nastavRadky(radky, aktivni = null) {
    this.radky = radky;
    this.vysledky = radky.filter((r) => r.typ === 'polozka').map((r) => r.e);
    const vybratelne = radky.map((r, i) => (r.typ === 'polozka' || r.typ === 'akce' ? i : -1)).filter((i) => i >= 0);
    this.aktivni = aktivni ?? (this.rezimNabidky ? -1 : vybratelne.find((i) => radky[i].typ === 'polozka' && !radky[i].navrh) ?? -1);
    this.vykresli();
  }

  // Zvýraznit, co z názvu sedí s dotazem (každé slovo dotazu; bez ohledu na háčky a čárky).
  zvyrazni(el, e, v) {
    const nz = bezDiakritiky(e.name);
    if (!v || nz.length !== e.name.length) return void (el.textContent = e.name);
    const znacky = new Array(nz.length).fill(false);
    for (const t of v.tokeny) {
      for (let delka = t.length; delka >= Math.min(3, t.length); delka--) {
        const kus = t.slice(0, delka);
        const m = new RegExp(`(^|[^\\p{L}\\p{N}])(${kus.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'u').exec(nz);
        const od = m ? m.index + m[1].length : -1;
        if (od >= 0) {
          for (let i = od; i < od + delka; i++) znacky[i] = true;
          break;
        }
      }
    }
    let i = 0;
    while (i < nz.length) {
      let j = i;
      while (j < nz.length && znacky[j] === znacky[i]) j++;
      const kus = e.name.slice(i, j);
      if (znacky[i]) {
        const mark = document.createElement('mark');
        mark.textContent = kus;
        el.append(mark);
      } else el.append(kus);
      i = j;
    }
  }

  vykresli() {
    this.seznam.innerHTML = '';
    this.radky.forEach((r, i) => {
      const li = document.createElement('li');
      if (r.typ === 'nadpis' || r.typ === 'info') {
        li.className = r.typ === 'nadpis' ? 'nadpis' : 'prazdne';
        li.setAttribute('role', 'presentation');
        li.textContent = r.text;
        this.seznam.append(li);
        return;
      }
      li.className = 'vysledek-radek';
      li.setAttribute('role', 'presentation');
      const volba = document.createElement('div');
      volba.setAttribute('role', 'option');
      volba.id = `vysledek-${i}`;
      volba.setAttribute('aria-selected', 'false');
      const ikona = document.createElement('span');
      ikona.className = 'ikona';
      ikona.setAttribute('aria-hidden', 'true');
      const n = document.createElement('span');
      n.className = 'nazev';
      const d = document.createElement('span');
      d.className = 'druh';
      if (r.typ === 'akce') {
        li.classList.add('vysledek-akce');
        ikona.textContent = r.akce === 'online' ? '🌐' : '⌄';
        n.textContent = r.text;
        d.textContent = r.popis || '';
      } else {
        const e = r.e;
        const iso2 = (e.druh === 'stat' || e.druh === 'alias') && this.info[e.id]?.iso2;
        if (iso2) {
          const img = document.createElement('img');
          img.src = `data/vlajky/${iso2}.png`;
          img.alt = '';
          img.onerror = () => img.remove();
          ikona.append(img);
        } else if (e.druh === 'dinosaurus' && e.dino && e.dino.ikona !== '☄️') {
          // Silueta dinosaura (data/dino) – ať jde poznat, který to je.
          const img = document.createElement('img');
          img.src = `data/dino/${e.dino.did}.png`;
          img.alt = '';
          img.className = 'dino-ikonka';
          img.onerror = () => img.replaceWith(e.dino.ikona || '🦖');
          ikona.append(img);
        } else ikona.textContent = e.ikona || e.p?.ikona || e.x?.s?.ikona || (e.druh === 'cz_obec' && e.priorita === 3 ? '🏙️' : IKONA[e.druh]) || '📍';
        if (this.rezimNabidky || e.druh === 'souradnice') n.textContent = e.name;
        else this.zvyrazni(n, e, r.v || this.dotazy?.[0]);
        if (e.druh === 'anglicky') n.lang = 'en';
        if (e.druh !== 'nahoda') {
          const [typ, stitek, ...detaily] = stitekVysledku(e);
          volba.dataset.typ = typ;
          const kategorie = document.createElement('span');
          kategorie.className = 'vysledek-druh';
          kategorie.textContent = stitek;
          d.append(kategorie);
          for (const detail of detaily) if (detail) d.append(' · ', detail);
        }
      }
      volba.append(ikona, n);
      if (d.textContent) volba.append(d);
      const hlas = tlacitkoHlas(null, () => ({ text: n.textContent, jazyk: n.lang || undefined }), `Přečíst: ${n.textContent}`);
      hlas.classList.add('hlas-v-rohu');
      hlas.addEventListener('mousedown', (ev) => ev.preventDefault());
      li.append(volba, hlas);
      volba.addEventListener('mousedown', (ev) => ev.preventDefault());
      volba.addEventListener('click', () => this.vyber(i));
      this.seznam.append(li);
    });
    this.seznam.hidden = !this.radky.length;
    this.seznam.scrollTop = 0;
    this.input.setAttribute('aria-expanded', String(!!this.radky.length));
    this.ohlasPocet();
    this.oznacAktivni();
  }

  // Šipka posune jen výběr. Obnova celého seznamu ztrácela pozici a znovu spouštěla čtení od začátku.
  oznacAktivni() {
    this.seznam.querySelector('[aria-selected="true"]')?.setAttribute('aria-selected', 'false');
    const volba = this.seznam.querySelector(`#vysledek-${this.aktivni}`);
    if (!volba) return this.input.removeAttribute('aria-activedescendant');
    volba.setAttribute('aria-selected', 'true');
    this.input.setAttribute('aria-activedescendant', volba.id);
    volba.scrollIntoView({ block: 'nearest' });
  }

  // Čtečka obrazovky (C072): počet výsledků se oznámí, až se přestane psát (ne po každém písmenu).
  ohlasPocet() {
    clearTimeout(this.casovacOhlasu);
    this.casovacOhlasu = setTimeout(() => {
      const el = document.getElementById('ohlas');
      if (!el || document.activeElement !== this.input || !this.input.value.trim()) return;
      const n = this.radky.filter((r) => r.typ === 'polozka').length;
      el.textContent = n === 0 ? 'Nic jsem nenašel.' : n === 1 ? 'Nalezen 1 výsledek.' : n <= 4 ? `Nalezeny ${n} výsledky.` : `Nalezeno ${n} výsledků.`;
      window.globus && (window.globus.posledniOhlasHledani = el.textContent);
    }, 700);
  }

  klavesy(e) {
    if (e.isComposing) return;
    if (e.key === 'Enter') {
      // Enter: vybraný řádek, jinak první výsledek; když nic není, hledat na internetu.
      // Výsledky staršího dotazu (psaní nebo diktování ještě běží) se nevyberou – nejdřív se dohledá.
      const ted = this.input.value.trim().replace(/[.?!…]+$/, '');
      const nabidkaPlati = this.rezimNabidky && this.input.value === this.hodnotaNabidky;
      if (!this.seznam.hidden && this.aktivni >= 0 && (nabidkaPlati || (!this.rezimNabidky && this.text === ted))) {
        e.preventDefault();
        return this.vyber(this.aktivni, true);
      }
      if (normalizuj(ted).length < 2) return;
      e.preventDefault();
      clearTimeout(this.cekani);
      return this.hledej().then((platne) => {
        if (!platne || this.seznam.hidden) return;
        const prvni = this.radky.findIndex((r) => r.typ === 'polozka' && !r.navrh);
        if (prvni >= 0 && !this.radky[prvni].e?.druh?.startsWith('nahoda')) this.vyber(prvni, true);
        else if (this.radky.some((r) => r.akce === 'online')) this.hledejOnline();
      });
    }
    if (this.seznam.hidden) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const vybratelne = this.radky.map((r, i) => (r.typ === 'polozka' || r.typ === 'akce' ? i : -1)).filter((i) => i >= 0);
      if (!vybratelne.length) return;
      const ted = vybratelne.indexOf(this.aktivni);
      const dalsi = e.key === 'ArrowDown' ? (ted + 1) % vybratelne.length : (ted <= 0 ? vybratelne.length - 1 : ted - 1);
      this.aktivni = vybratelne[dalsi];
      this.oznacAktivni();
    }
  }

  vyber(i, klavesnici = false) {
    const r = this.radky[i];
    if (!r) return;
    if (r.typ === 'akce') {
      if (r.akce === 'vice') {
        this.vic = true;
        return this.hledej();
      }
      if (r.akce === 'online') return this.hledejOnline();
      return;
    }
    const e = r.e;
    if (e.druh === 'nahoda') {
      this.input.value = '';
      this.zavri();
      this.input.blur();
      this.onNahoda?.();
      return;
    }
    this.input.value = e.name;
    this.zavri();
    // Po zavření tiskové mapy se klávesnice vrátí do pole, ze kterého se dialog otevřel.
    if (!klavesnici || e.akce !== 'stahovani') this.input.blur();
    this.onVyber(e);
  }

  zpet() {
    this.zavri();
    this.input.blur();
  }

  zavri() {
    // Rozběhnuté hledání (rejstřík se teprve načítá, diktování po kouscích) po zavření seznam znovu neotevře.
    clearTimeout(this.cekani);
    this.poradi += 1;
    this.seznam.hidden = true;
    this.input.setAttribute('aria-expanded', 'false');
    this.input.removeAttribute('aria-activedescendant');
  }
}
