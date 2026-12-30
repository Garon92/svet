// ⚔️ Souboj o mapu – hra o území na glóbu: kdo správně odpoví, získá kraj nebo stát.
// Proti počítači nebo 2–4 hráči na jednom zařízení. Pravidla:
//   • každý začíná v hlavním městě (dva životy) – vybere si ho sám, nebo ho rozdělí glóbus,
//   • na tahu vybere území, které sousedí s jeho územím (nebo opraví poškozené hlavní město),
//   • volné území získá správnou odpovědí, cizí jen tehdy, když se obránce neubrání,
//   • v prvních dvou kolech jsou hlavní města chráněná, pak kdo dobude cizí hlavní město, získá celou říši,
//   • body: území 1, vlastní hlavní město +2, celá oblast (Benelux, Pobaltí…) +2, hvězda ⭐ +1
//     (za tři správné odpovědi v řadě a za správné opakování).
// Učení podle výzkumu paměti: otázky o vybraném území se střídají (víc i těch, které hráči nejdou),
// co se nepovedlo, přijde za pár tahů znovu (i v další hře), po odpovědi vysvětlení se srovnáním s Českem,
// u špatné odpovědi i co platí pro tu zvolenou, žolík pro začátečníky a na konci shrnutí s kartičkami.
import * as maplibregl from './vendor/maplibre-gl/maplibre-gl.mjs';
import { h, nastavSbaleni, vMilionech, vlna } from './dom.js?v=433f4177';
import { castiPrvku, ctiNahlas, ctiPrvek, mluv, sHlasem, textPrvku, tlacitkoHlas, ztlum } from './hlas.js?v=433f4177';
import { oslava, zvuk } from './efekty.js?v=433f4177';
import { pozdravStatu, jazykyPozdravuStatu } from './pozdravy.js?v=433f4177';
import { ZAJIMAVOSTI_VLAJEK } from './vlajky.js?v=433f4177';
import { tlacitkoRekniOdpoved } from './rozpoznani.js?v=433f4177';
import { zapnuto } from './pristupnost.js?v=433f4177';
import { DRUHY_SVETADIL } from './jmena-statu.js?v=433f4177';

export const MAPY_SOUBOJE = {
  cesko: { nazev: 'Kraje Česka', ikona: '🇨🇿', oblast: '08_Cesko', cesko: true, ramecek: [12.09, 48.55, 18.86, 51.06], lekce: ['kraje', 'Kraje Česka'], kviz: ['cz_kraje'] },
  evropa: { nazev: 'Evropa', ikona: '🏰', oblast: '01_Evropa', ramecek: [-24, 34.5, 42, 70.5], lekce: ['evropa', 'Evropa'], kviz: ['staty', '01_Evropa'] },
  afrika: { nazev: 'Afrika', ikona: '🦁', oblast: '02_Afrika', ramecek: [-18, -35, 52, 37.5], lekce: ['afrika', 'Afrika'], kviz: ['staty', '02_Afrika'] },
  asie: { nazev: 'Asie', ikona: '🐼', oblast: '03_Asie', ramecek: [26, -11, 146, 55], lekce: ['asie', 'Asie'], kviz: ['staty', '03_Asie'] },
  amerika: { nazev: 'Amerika', ikona: '🦅', pohled: { center: [-78, 12], zoom: 1.45 }, ramecek: [-128, -56, -34, 60], lekce: ['amerika', 'Amerika'], kviz: ['staty', '05_Jizni_Amerika'] },
  oceanie: { nazev: 'Austrálie a Oceánie', ikona: '🦘', oblast: '06_Australie_a_Oceanie', ramecek: [112, -48, 180, -1], max: 2, lekce: ['australie', 'Austrálie a Oceánie'], kviz: ['staty', '06_Australie_a_Oceanie'] },
  svet: { nazev: 'Celý svět', ikona: '🌍', oblast: '07_Cely_svet', lekce: ['svetadily', 'Světadíly a oceány'], kviz: ['staty', '07_Cely_svet'] },
};
const POCTY = { cesko: 14, evropa: 39, afrika: 49, asie: 45, amerika: 28, oceanie: 6, svet: 47 };
// Oblasti za bonus (celá oblast jednomu hráči = +2 body). Svět má světadíly (doplní se podle dat).
const REGIONY = {
  cesko: {
    'Střední Čechy s Prahou': ['CZ-10', 'CZ-20'], Jihozápad: ['CZ-31', 'CZ-32'], Severozápad: ['CZ-41', 'CZ-42'],
    Severovýchod: ['CZ-51', 'CZ-52', 'CZ-53'], Jihovýchod: ['CZ-63', 'CZ-64'], 'Střední Morava': ['CZ-71', 'CZ-72'],
  },
  evropa: {
    Skandinávie: ['NOR', 'SWE', 'FIN', 'DNK', 'ISL'], 'Britské ostrovy': ['GBR', 'IRL'], Benelux: ['BEL', 'NLD', 'LUX'],
    'Pyrenejský poloostrov': ['ESP', 'PRT'], Pobaltí: ['EST', 'LVA', 'LTU'], 'Visegrádská čtyřka': ['CZE', 'SVK', 'POL', 'HUN'],
    'Alpské země': ['AUT', 'CHE'], Balkán: ['SVN', 'HRV', 'BIH', 'SRB', 'MNE', 'KOS', 'MKD', 'ALB', 'GRC', 'BGR'],
    'Východní Evropa': ['UKR', 'BLR', 'MDA', 'ROU'],
  },
  afrika: {
    'Severní Afrika': ['MAR', 'DZA', 'TUN', 'LBY', 'EGY'],
    'Západní Afrika': ['MRT', 'SEN', 'GMB', 'GNB', 'GIN', 'SLE', 'LBR', 'CIV', 'MLI', 'BFA', 'GHA', 'TGO', 'BEN', 'NER', 'NGA'],
    'Střední Afrika': ['TCD', 'CAF', 'CMR', 'GNQ', 'GAB', 'COG', 'COD'],
    'Východní Afrika': ['SDN', 'SDS', 'ERI', 'DJI', 'ETH', 'SOM', 'KEN', 'UGA', 'RWA', 'BDI', 'TZA'],
    'Jižní Afrika': ['AGO', 'ZMB', 'MWI', 'MOZ', 'ZWE', 'BWA', 'NAM', 'ZAF', 'LSO', 'SWZ', 'MDG'],
  },
  asie: {
    'Blízký východ': ['TUR', 'SYR', 'LBN', 'ISR', 'JOR', 'IRQ', 'IRN', 'SAU', 'KWT', 'QAT', 'ARE', 'OMN', 'YEM', 'CYP'],
    Kavkaz: ['GEO', 'ARM', 'AZE'], 'Střední Asie': ['KAZ', 'UZB', 'TKM', 'KGZ', 'TJK', 'AFG'],
    'Jižní Asie': ['PAK', 'IND', 'NPL', 'BTN', 'BGD', 'LKA'], 'Východní Asie': ['CHN', 'MNG', 'PRK', 'KOR', 'JPN', 'TWN'],
    'Jihovýchodní Asie': ['MMR', 'THA', 'LAO', 'KHM', 'VNM', 'MYS', 'BRN', 'IDN', 'PHL', 'TLS'],
  },
  amerika: {
    'Severní Amerika': ['CAN', 'USA', 'MEX'], 'Střední Amerika': ['GTM', 'BLZ', 'HND', 'SLV', 'NIC', 'CRI', 'PAN'],
    Karibik: ['CUB', 'JAM', 'HTI', 'DOM', 'BHS', 'TTO'], 'Andské státy': ['COL', 'ECU', 'PER', 'BOL', 'CHL'],
    'Sever Jižní Ameriky': ['VEN', 'GUY', 'SUR', 'BRA'], 'Jih Jižní Ameriky': ['ARG', 'URY', 'PRY'],
  },
  oceanie: { Melanésie: ['PNG', 'SLB', 'VUT', 'FJI'], 'Austrálie a Nový Zéland': ['AUS', 'NZL'] },
};
const SVETADILY_NAZVY = { evropa: 'Evropa', asie: 'Asie', afrika: 'Afrika', severni_amerika: 'Severní Amerika', jizni_amerika: 'Jižní Amerika', oceanie: 'Austrálie a Oceánie' };
const SVETADILY = { evropa: 'v Evropě', asie: 'v Asii', afrika: 'v Africe', severni_amerika: 'v Severní Americe', jizni_amerika: 'v Jižní Americe', oceanie: 'v Austrálii a Oceánii' };
// Barvy hráčů rozlišitelné i při poruše barvocitu (bez dvojice červená–zelená); stejné jsou ve styl.js.
export const BARVY_SOUBOJE = ['#e5484d', '#3e8ef7', '#f5a524', '#8e4ec6'];
const NAZVY_BAREV = ['červená', 'modrá', 'oranžová', 'fialová'];
const AVATARY = ['🦁', '🐼', '🦊', '🐸', '🐯', '🐧', '🦉', '🐢', '🦄', '🐙'];
const DELKA = { kratka: ['Krátká', 8], stredni: ['Střední', 12], dlouha: ['Dlouhá', 18], mapa: ['Do rozdělení mapy', 40] };
const OBTIZNOST = { zacatecnik: ['Začátečník', 0.35], lehky: ['Lehký', 0.5], stredni: ['Střední', 0.68], chytry: ['Chytrý', 0.85], vyrovnany: ['Vyrovnaný – jako ty', null] };
// Rychlost počítače: násobek času na „přemýšlení“ a čtení (rucne = čeká na „Dál“).
const TEMPO = { normalni: ['Normální', 1], rychle: ['Rychlá', 0.55], rucne: ['Čeká na „Dál“', 1] };
const NAZVY_DRUHU = {
  mesto: 'Hlavní a krajská města', vlajka: 'Vlajky', soused: 'Sousedé', velikost: 'Rozloha', lidi: 'Kde žije víc lidí', jazyk: 'Jazyky',
  mena: 'Měny', hora: 'Hory', pocet: 'Počet obyvatel', jidlo: 'Jídla', pozdrav: 'Pozdravy', unesco: 'Památky UNESCO', anglicky: 'Anglicky',
  spolecne: 'Porovnávání', cesko: 'Srovnání s Českem', mapa: 'Na mapě', spz: 'Značky aut', obec: 'Města v kraji', hrad: 'Hrady a zámky', svetadil: 'Světadíly',
  zvire: 'Zvířata',
};
// Druhy otázek, které jde v nastavení vybrat (výchozí všechny) – zvlášť pro státy a pro kraje Česka.
const DRUHY_SVET = ['mesto', 'vlajka', 'soused', 'velikost', 'lidi', 'jazyk', 'mena', 'hora', 'pocet', 'jidlo', 'zvire', 'pozdrav', 'unesco', 'anglicky', 'spolecne', 'cesko', 'mapa', 'svetadil'];
const DRUHY_CESKO = ['mesto', 'spz', 'obec', 'hrad', 'soused', 'velikost', 'lidi', 'pocet', 'mapa'];
// Předvolby druhů otázek (E009): rychlý výběr podle toho, co se má hrát.
const PREDVOLBY_DRUHU = {
  svet: [['🧒 Pro malé', ['mesto', 'vlajka', 'svetadil', 'soused', 'zvire']], ['🗺️ Zeměpis', ['mapa', 'soused', 'velikost', 'hora', 'svetadil', 'mesto']],
    ['🎭 Lidé a kultura', ['jazyk', 'mena', 'jidlo', 'pozdrav', 'unesco', 'anglicky']]],
  // Pro nejmenší (E003): jen krajská města a „najdi kraj na mapě“ – bez čísel a značek aut.
  cesko: [['🧒 Pro malé', ['mesto', 'mapa']], ['🏰 Města a hrady', ['mesto', 'obec', 'hrad']], ['🗺️ Zeměpis', ['mapa', 'soused', 'velikost', 'lidi']]],
};
const IKONY_DRUHU = {
  mesto: '🏛️', vlajka: '🏳️', soused: '🤝', velikost: '📏', lidi: '👥', jazyk: '🗣️', mena: '💰', hora: '🏔️', pocet: '🔢', jidlo: '🍲', pozdrav: '👋',
  unesco: '🗿', anglicky: '🔤', spolecne: '⚖️', cesko: '🇨🇿', mapa: '📍', svetadil: '🌍', spz: '🚗', obec: '🏘️', hrad: '🏰', zvire: '🐾',
};
// Kvíz, který procvičí druh otázek, co hráčovi nešel (nabídka „Co dál?“).
const KVIZ_PRO_DRUH = { vlajka: ['vlajky'], mesto: ['mesta'], jazyk: ['jazyky'], soused: ['sousede'], jidlo: ['jidla'], anglicky: ['anglicky'], mapa: ['mesta'], zvire: ['zvirata'] };
const KVIZ_PRO_DRUH_CZ = { mesto: ['cz_mesta'], obec: ['cz_mesta'], mapa: ['cz_mesta'], hrad: ['cz_hrady'], soused: ['cz_kraje'], spz: ['cz_kraje'] };
// Pro hráče s „lehčími otázkami“ se tyhle nepoužijí (a otázky mají tři možnosti místo čtyř).
const TEZKE = ['hora', 'mena', 'unesco', 'pozdrav', 'spolecne'];
const SPZ = {
  'CZ-10': 'A', 'CZ-20': 'S', 'CZ-31': 'C', 'CZ-32': 'P', 'CZ-41': 'K', 'CZ-42': 'U', 'CZ-51': 'L',
  'CZ-52': 'H', 'CZ-53': 'E', 'CZ-63': 'J', 'CZ-64': 'B', 'CZ-71': 'M', 'CZ-72': 'Z', 'CZ-80': 'T',
};
const LIDI = ['méně než 1 milion', '1 až 10 milionů', '10 až 50 milionů', 'víc než 50 milionů'];
const LIDI_KRAJ = ['méně než 400 tisíc', '400 až 700 tisíc', '700 tisíc až 1 milion', 'víc než 1 milion'];
const VELIKOST_CESKO = ['menší než Česko', 'větší, ale nejvýš 2× větší', '2× až 10× větší než Česko', 'víc než 10× větší než Česko'];
const CESKO = { rozloha: 78871, obyvatel: 10900000 };
// Zmínky světadílu v popisu zvířete (zvirata.json, pole zije).
const ZMINKY_SVETADILU = {
  evropa: /Evrop|Arktid|dalekém severu/, asie: /Asi[eií]|Arktid|dalekém severu/, afrika: /Afri[kc]/, severni_amerika: /Severní Ameri|Arktid|dalekém severu/,
  jizni_amerika: /Jižní Ameri/, oceanie: /Austráli|Oceáni|Zéland/, antarktida: /Antarkt/,
};
const NEJAKY_SVETADIL = /Evrop|Asi[eií]|Afri[kc]|Ameri|Austráli|Oceáni|Antarkt|Arktid|Zéland/;
// Tipy pro první hru (každý se ukáže jednou).
const TIPY = {
  hlavni: '👋 Nejdřív si každý vybere hlavní město. Má dva životy a přidá dva body.',
  tah: '👆 Vyber území se žlutým okrajem. Volné získáš správnou odpovědí, cizí jen tehdy, když se soupeř neubrání.',
  otazka: '💡 Neboj se chyby – po odpovědi se dozvíš, jak to je, a co nevyjde, přijde za chvíli znovu.',
  obrana: '🛡️ Někdo útočí na tvoje území. Odpověz správně a ubráníš ho.',
};
const KLIC = 'globus-souboj';
const KLIC_HRA = 'globus-souboj-hra'; // seznam rozehraných her (dřív jedna hra – načte se jako první)
const MAX_ULOZENYCH = 3;
const KLIC_CHYBY = 'globus-souboj-chyby';
const KLIC_POKROK = 'globus-souboj-pokrok';
const KLIC_TIPY = 'globus-souboj-tipy';
const KLIC_NAVOD = 'globus-souboj-navod'; // ukázka pravidel už byla (E001)
const navodVidel = () => { try { return localStorage.getItem(KLIC_NAVOD) === '1'; } catch { return true; } };
const NAVOD = [
  ['⚔️', 'Souboj o mapu', 'Hrajete o území na mapě. Kdo jich na konci získá nejvíc, vyhrává.'],
  ['🏰', 'Hlavní město', 'Každý začíná ve svém hlavním městě. To má dva životy.'],
  ['👆', 'Vyber souseda', 'Na tahu klepni na území, které sousedí s tvým – má žlutý okraj.'],
  ['❓', 'Odpověz na otázku', 'Správná odpověď = území je tvoje. Cizí dobudeš, když odpovíš správně ty a obránce ne.'],
  ['⭐', 'Body', 'Body jsou za území, za celé oblasti a hvězda za tři správné odpovědi v řadě. Hodně štěstí!'],
];
const OCHRANA_KOL = 2; // tolik prvních kol jsou hlavní města chráněná

const nahodne = (pole) => pole[Math.floor(Math.random() * pole.length)];
const zamichej = (pole) => {
  const a = [...pole];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const cislo = new Intl.NumberFormat('cs-CZ');
const naKm2 = (v) => (v < 10 ? Math.round(v * 10) / 10 : Math.round(v)); // malé státy s desetinou (Vatikán 0,4 km²)
const cislo1 = new Intl.NumberFormat('cs-CZ', { maximumFractionDigits: 1 });
const bodu = (n) => `${n} ${n === 1 ? 'bod' : n >= 2 && n <= 4 ? 'body' : 'bodů'}`;
const kolikrat = (k) => (k >= 10 ? cislo.format(Math.round(k)) : cislo1.format(Math.round(k * 10) / 10));
function vzdalenost(a, b) {
  const r = Math.PI / 180;
  const x = Math.sin(((b[1] - a[1]) * r) / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(((b[0] - a[0]) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
}
// Kruh kolem bodu (polygon) – nápověda u otázky na mapě.
function kruh(stred, km, kroku = 48) {
  const lat = (stred[1] * Math.PI) / 180;
  const body = Array.from({ length: kroku + 1 }, (_, i) => {
    const u = (2 * Math.PI * i) / kroku;
    return [stred[0] + (Math.cos(u) * km) / (111.3 * Math.cos(lat)), stred[1] + (Math.sin(u) * km) / 111.3];
  });
  return { type: 'Polygon', coordinates: [body] };
}
function cti(klic, vychozi) {
  try { return JSON.parse(localStorage.getItem(klic) || 'null') ?? vychozi; } catch { return vychozi; }
}
function zapis(klic, hodnota) {
  try {
    if (hodnota == null) localStorage.removeItem(klic);
    else localStorage.setItem(klic, JSON.stringify(hodnota));
  } catch { /* soukromé okno */ }
}
// Čtyři místa u stolu: člověk / počítač / nikdo (z dřívějšího nastavení „lidi + počítače“).
function vychoziMista(n) {
  const lidi = Math.max(1, Math.min(4, n.lidi || 1));
  const pc = Math.max(lidi === 1 ? 1 : 0, Math.min(4 - lidi, n.pc ?? 1));
  return Array.from({ length: 4 }, (_, i) => (i < lidi
    ? { typ: 'clovek', jmeno: n.jmena?.[i] || '', avatar: n.avatary?.[i] || AVATARY[i], lehci: n.otazky === 'lehci' }
    : i < lidi + pc ? { typ: 'pc' } : { typ: 'nikdo' }));
}

// Tři (nebo dvě) jiné hodnoty – bez správné a bez duplicit – na špatné možnosti.
function bodVPolygonech(polygony, [x, y]) {
  return polygony.some((p) => {
    let uvnitr = false;
    for (const ring of p) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
        const [xi, yi] = ring[i];
        const [xj, yj] = ring[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) uvnitr = !uvnitr;
      }
    }
    return uvnitr;
  });
}
function jine(spravna, kandidati, zakazane = [], kolik = 3) {
  const vyber = [];
  for (const k of zamichej(kandidati)) {
    if (k == null || k === spravna || zakazane.includes(k) || vyber.includes(k)) continue;
    vyber.push(k);
    if (vyber.length === kolik) break;
  }
  return vyber.length === kolik ? vyber : null;
}
function sestav(druh, text, spravna, spatne, vysvetleni, navic = {}) {
  if (!spatne) return null;
  const moznosti = zamichej([spravna, ...spatne]);
  return { druh, text, moznosti, spravne: moznosti.indexOf(spravna), vysvetleni, ...navic };
}

export class Souboj {
  /**
   * @param {object} api – map, info(), data(soubor), cesko(), oblasti, zoomCeleZeme(), zoomProSirku(), posun(), priletNaRamecek(),
   *   zapni() / vypni() – mapa bez rušivých popisků, onKonec(vysledek), lekce(id), kviz(tema, oblast), statistika() → přehled her
   */
  constructor(api) {
    this.api = api;
    this.map = api.map;
    this.panel = document.getElementById('souboj');
    this.aktivni = false;
    this.casovace = [];
    this.znacky = [];
    this.pulzy = [];
    const n = { mapa: 'evropa', obtiznost: 'stredni', delka: 'stredni', hlavni: 'vyber', tempo: 'normalni', predcitat: false, ...cti(KLIC, {}) };
    // Nastavení z dřívější verze: „rychle“ tehdy znamenalo, že tahy počítače pokračují samy (dnes „normální“).
    if (!n.verze && n.tempo === 'rychle') n.tempo = 'normalni';
    n.verze = 3;
    if (!Array.isArray(n.mista) || n.mista.length !== 4) n.mista = vychoziMista(n);
    if (!MAPY_SOUBOJE[n.mapa]) n.mapa = 'evropa';
    if (!OBTIZNOST[n.obtiznost]) n.obtiznost = 'stredni';
    if (!DELKA[n.delka]) n.delka = 'stredni';
    if (!TEMPO[n.tempo]) n.tempo = 'normalni';
    this.nastaveni = n;
    this.opravMista();
    // Značky hlavních měst se při oddálení zmenší, ať nezakrývají malé státy.
    this.meritko = () => {
      const s = Math.max(0.6, Math.min(1.1, 0.55 + (this.map.getZoom() - this.api.zoomCeleZeme()) * 0.18));
      this.map.getContainer().style.setProperty('--souboj-meritko', s.toFixed(2));
    };
    // Zapnutí „Barvy pro barvoslepé“ během hry hned přidá (nebo ubere) znaky hráčů na územích.
    document.addEventListener('globus-pristupnost', () => { if (this.aktivni && this.hra) this.obarvi(); });
    // Klávesy: 1–4 odpovědi, Enter = Dál.
    document.addEventListener('keydown', (e) => {
      if (!this.aktivni || !this.hra || e.target.closest?.('input, textarea') || document.querySelector('dialog[open]')) return;
      if (/^[1-4]$/.test(e.key)) {
        const b = [...this.panel.querySelectorAll('.kviz-moznosti .kviz-moznost')][Number(e.key) - 1];
        if (b && !b.disabled) { e.preventDefault(); b.click(); }
      } else if (e.key === 'Enter') {
        const dal = this.panel.querySelector('.souboj-dal');
        if (dal && document.activeElement !== dal) { e.preventDefault(); dal.click(); }
      }
    });
  }

  uloz() { zapis(KLIC, this.nastaveni); }

  get mapa() { return MAPY_SOUBOJE[this.hra?.mapa || this.nastaveni.mapa]; }
  get zdroj() { return this.mapa.cesko ? 'cz-kraje' : 'staty'; }
  get vrstva() { return this.mapa.cesko ? 'souboj-kraje' : 'souboj-staty'; }

  // ------------------------------------------------------------ otevření, zavření, uložená hra
  otevri() {
    if (!this.aktivni) {
      this.letNaMapu = null;
      this.aktivni = true;
      this.panel.hidden = false;
      document.body.classList.add('souboj-otevreny');
      this.api.zapni();
      this.map.on('zoom', this.meritko);
      this.meritko();
    }
    this.uklidHru();
    this.ukazNastaveni();
  }

  // ulozit = rozehraná hra zůstane uložená (jde v ní pokračovat), jinak se smaže.
  zavri({ ulozit = true } = {}) {
    if (!this.aktivni) return;
    ztlum();
    if (this.hra && !this.hra.konec && ulozit) this.ulozHru();
    else if (this.hra && !ulozit) this.smazHru(this.hra.id);
    this.uklidHru();
    this.aktivni = false;
    this.panel.hidden = true;
    this.panel.classList.remove('mapa-ukol');
    nastavSbaleni(this.panel, false);
    document.body.classList.remove('souboj-otevreny');
    this.map.off('zoom', this.meritko);
    this.api.vypni();
  }

  // Rozehrané hry (E008): až tři najednou, nejnovější první; každá má své id (starší uložená hra ho dostane teď).
  ulozeneHry() {
    const u = cti(KLIC_HRA, null);
    return (Array.isArray(u) ? u : u ? [u] : []).filter((x) => x && MAPY_SOUBOJE[x.mapa] && x.hraci?.length)
      .map((x, i) => (x.id ? x : { ...x, id: `h${x.ulozeno || 0}-${i}` }));
  }

  smazHru(id) {
    const zbyle = this.ulozeneHry().filter((x) => x.id !== id);
    zapis(KLIC_HRA, zbyle.length ? zbyle : null);
  }

  ulozHru() {
    const hra = this.hra;
    if (!hra || hra.konec || hra.faze === 'hlavni') return;
    hra.id ||= `h${Date.now().toString(36)}`;
    const { uzemi, sousede, body, regiony, ...stav } = hra;
    const ostatni = this.ulozeneHry().filter((x) => x.id !== hra.id);
    zapis(KLIC_HRA, [{ ...stav, ulozeno: Date.now() }, ...ostatni].slice(0, MAX_ULOZENYCH));
  }

  ulozena() {
    return this.ulozeneHry()[0] || null;
  }

  // Ukázka pravidel (E001): pět obrázků s krátkým textem, samy se přepínají (asi půl minuty); jde listovat i přeskočit.
  ukazNavod(hotovo) {
    let i = 0;
    let casovac = null;
    const obsah = h('div', { class: 'souboj-navod', 'aria-live': 'polite' });
    const ukaz = () => {
      const [obr, nadpis, text] = NAVOD[i];
      obsah.replaceChildren(h('div', { class: 'souboj-navod-obr', 'aria-hidden': 'true' }, obr), h('h3', {}, nadpis), h('p', {}, text),
        h('p', { class: 'souboj-navod-tecky', 'aria-hidden': 'true' }, NAVOD.map((_, k) => (k === i ? '●' : '○')).join(' ')));
      if (ctiNahlas()) mluv(`${nadpis}. ${text}`);
    };
    const konec = () => {
      clearInterval(casovac);
      try { localStorage.setItem(KLIC_NAVOD, '1'); } catch { /* soukromé okno */ }
      ztlum();
      hotovo();
    };
    this.obrazovka(h('h2', {}, '⚔️ Jak se hraje'), obsah,
      h('div', { class: 'kviz-tlacitka' },
        h('button', { type: 'button', class: 'tlacitko-sekundarni', 'aria-label': 'Předchozí', onclick: () => { clearInterval(casovac); i = Math.max(0, i - 1); ukaz(); } }, '◀'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', 'aria-label': 'Další', onclick: () => { clearInterval(casovac); if (i < NAVOD.length - 1) { i += 1; ukaz(); } else konec(); } }, '▶'),
        h('button', { type: 'button', class: 'tlacitko-start souboj-navod-hrat', onclick: konec }, 'Hrát ▶')));
    ukaz();
    casovac = setInterval(() => {
      if (!obsah.isConnected || i >= NAVOD.length - 1) { clearInterval(casovac); return; }
      i += 1;
      ukaz();
    }, 6000);
  }

  obrazovka(...obsah) {
    this.panel.classList.remove('mapa-ukol', 'vysoky');
    this.panel.replaceChildren(
      h('button', { type: 'button', class: 'zavrit', 'aria-label': 'Ukončit souboj', onclick: () => this.chceUkoncit() }, '×'),
      ...obsah.filter(Boolean));
    this.panel.scrollTop = 0;
  }

  // Křížek během hry: uložit a odejít, nebo ukončit (rozehraná hra by se jinak ztratila jedním klepnutím).
  chceUkoncit() {
    if (!this.hra || this.hra.konec || this.hra.faze === 'hlavni') return this.zavri({ ulozit: false });
    nastavSbaleni(this.panel, false);
    this.panel.classList.remove('mapa-ukol');
    const box = this.panel.querySelector('.souboj-ukoncit');
    if (box) return box.remove();
    this.panel.querySelector('.zavrit').after(h('div', { class: 'souboj-ukoncit' },
      h('p', {}, 'Odejít ze hry?'),
      h('div', { class: 'kviz-tlacitka' },
        h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.zavri() }, '💾 Odejít – dohraju příště'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.zavri({ ulozit: false }) }, 'Ukončit hru'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: (e) => e.currentTarget.closest('.souboj-ukoncit').remove() }, 'Hrát dál'))));
    this.panel.scrollTop = 0;
  }

  priletNaMapu() {
    const m = this.mapa;
    // Podle rámečku mapy s ohledem na panel (na telefonu je dole, na počítači vlevo); svět jako celá Země.
    if (m.ramecek && this.api.priletNaRamecek) return this.api.priletNaRamecek(m.ramecek, m.cesko ? 7.4 : 5);
    const o = m.pohled || this.api.oblasti[m.oblast];
    const zoom = m.pohled ? o.zoom : this.api.zoomCeleZeme() + (o.zoom - 1.4);
    this.map.flyTo({ center: o.center, zoom: this.api.zoomProSirku ? this.api.zoomProSirku(zoom, o.center[1]) : zoom, pitch: 0, bearing: 0, offset: this.api.posun(), duration: 1500 });
  }

  // ------------------------------------------------------------ nastavení
  aktivniMista() { return this.nastaveni.mista.filter((m) => m.typ !== 'nikdo'); }

  // Aspoň jeden člověk a celkem 2 až max hráčů (na malé mapě Oceánie jsou jen dva). Vrátí true, když musela místa ubrat.
  opravMista() {
    const n = this.nastaveni;
    const max = MAPY_SOUBOJE[n.mapa]?.max || 4;
    const lide = () => n.mista.filter((m) => m.typ === 'clovek').length;
    const orez = this.aktivniMista().length > max;
    if (!lide()) n.mista[0] = { ...n.mista[0], typ: 'clovek', avatar: n.mista[0].avatar || AVATARY[0] };
    let navic = this.aktivniMista().length - max;
    for (const typ of ['pc', 'clovek']) {
      for (let i = 3; i >= 0 && navic > 0; i--) {
        if (n.mista[i].typ === typ && (typ === 'pc' || lide() > 1)) { n.mista[i] = { ...n.mista[i], typ: 'nikdo' }; navic -= 1; }
      }
    }
    if (this.aktivniMista().length < 2) n.mista[n.mista.findIndex((m) => m.typ === 'nikdo')].typ = 'pc';
    return orez;
  }

  // Rychlé starty: hotová hra na jedno klepnutí (jména a zvířátka hráčů zůstanou).
  rychleStarty() {
    const n = this.nastaveni;
    const clovek = (i) => ({ ...n.mista[i], typ: 'clovek', avatar: n.mista[i]?.avatar || AVATARY[i] });
    return [
      ['⚡', 'Rychlá hra', 'Kraje Česka, ty a počítač', { mapa: 'cesko', delka: 'kratka', obtiznost: 'lehky', mista: [clovek(0), { typ: 'pc' }, { typ: 'nikdo' }, { typ: 'nikdo' }] }],
      ['👨‍👩‍👧', 'Ve dvou', 'Evropa, dva hráči a počítač', { mapa: 'evropa', delka: 'stredni', obtiznost: 'stredni', mista: [clovek(0), clovek(1), { typ: 'pc' }, { typ: 'nikdo' }] }],
      ['🌍', 'Velký souboj', 'Celý svět, ty a dva počítače', { mapa: 'svet', delka: 'dlouha', obtiznost: 'stredni', mista: [clovek(0), { typ: 'pc' }, { typ: 'pc' }, { typ: 'nikdo' }] }],
    ];
  }

  // Nová hra podle nastavení, nebo podle rychlého startu.
  novaHra(preset = null) {
    if (preset) Object.assign(this.nastaveni, preset);
    this.uloz();
    // Před úplně první hrou krátká ukázka pravidel (E001) – pak už ne.
    if (!navodVidel()) return this.ukazNavod(() => this.start());
    return this.start();
  }

  // Odkaz rovnou do hry (?akce=souboj&hned=1): Rychlá hra bez nastavování. Kdo má rozehráno, dostane nejdřív
  // nabídku pokračovat – ta je v nastavení nahoře a rychlé starty hned pod ní.
  rychlaHra() {
    this.otevri();
    if (!this.ulozeneHry().length) this.novaHra(this.rychleStarty()[0][3]);
  }

  ukazNastaveni(zprava = null) {
    const n = this.nastaveni;
    const m = MAPY_SOUBOJE[n.mapa];
    const max = m.max || 4;
    if (this.opravMista() && !zprava) zprava = `Na mapě ${m.nazev} hrají nejvýš dva.`;
    // Překreslení po změně volby: otevřené „Další možnosti“ a posunutí panelu zůstanou.
    const prekresli = (text = null) => {
      this.uloz();
      const posun = this.panel.scrollTop;
      const otevrene = [...this.panel.querySelectorAll('details')].map((d) => d.open);
      this.ukazNastaveni(text);
      this.panel.querySelectorAll('details').forEach((d, i) => { d.open = !!otevrene[i]; });
      this.panel.scrollTop = posun;
    };
    const volby = (nazev, moznosti, hodnota, zmena) => h('div', { class: 'souboj-volba' }, h('p', { class: 'nadtitul' }, nazev),
      h('div', { class: 'kviz-volby', role: 'radiogroup', 'aria-label': nazev }, ...moznosti.map(([k, text]) => h('button', {
        type: 'button', class: 'kviz-volba', role: 'radio', 'aria-checked': String(String(k) === String(hodnota)),
        onclick: () => { zmena(k); prekresli(); },
      }, text))));
    const prepinac = (popis, klic) => h('label', { class: 'napoveda-prepinac' },
      h('input', { type: 'checkbox', checked: !!n[klic], onchange: (e) => { n[klic] = e.target.checked; this.uloz(); } }), h('span', {}, popis));
    // Kdo hraje: řádek za každého hráče (člověk / počítač), přidat a odebrat. Barva patří místu u stolu.
    const aktivni = this.aktivniMista().length;
    const lide = n.mista.filter((x) => x.typ === 'clovek').length;
    const nastavTyp = (i, typ) => {
      const misto = n.mista[i];
      if (misto.typ === 'clovek' && typ !== 'clovek' && lide <= 1) return prekresli('Hrát musí aspoň jeden člověk.');
      if (typ === 'nikdo' && aktivni <= 2) return prekresli('Hrají aspoň dva.');
      n.mista[i] = { ...misto, typ, avatar: misto.avatar || AVATARY[i] };
      prekresli();
    };
    const pridej = (typ) => {
      const i = n.mista.findIndex((x) => x.typ === 'nikdo');
      if (i < 0 || aktivni >= max) return prekresli(`Na téhle mapě hrají nejvýš ${max === 2 ? 'dva' : 'čtyři'}.`);
      nastavTyp(i, typ);
    };
    const mista = n.mista.map((x, i) => (x.typ === 'nikdo' ? null : h('div', { class: `souboj-misto ${x.typ}`, style: `--barva:${BARVY_SOUBOJE[i]}` },
      x.typ === 'clovek' ? h('button', {
        type: 'button', class: 'souboj-avatar', title: 'Klepni pro jiné zvířátko', 'aria-label': `Zvířátko ${x.avatar} – klepni pro jiné`,
        onclick: () => { x.avatar = AVATARY[(AVATARY.indexOf(x.avatar) + 1) % AVATARY.length]; prekresli(); },
      }, x.avatar || AVATARY[i]) : h('span', { class: 'souboj-avatar', 'aria-hidden': 'true' }, '🤖'),
      x.typ === 'clovek' ? h('input', {
        type: 'text', maxlength: '16', placeholder: `Hráč ${i + 1}`, value: x.jmeno || '', 'aria-label': `Jméno hráče ${i + 1}`,
        oninput: (e) => { x.jmeno = e.target.value; this.uloz(); },
      }) : h('span', { class: 'souboj-misto-text' }, 'Počítač'),
      h('div', { class: 'souboj-typ', role: 'group', 'aria-label': `Kdo hraje za barvu: ${NAZVY_BAREV[i]}` },
        h('button', { type: 'button', 'aria-pressed': String(x.typ === 'clovek'), title: 'Hraje člověk', 'aria-label': 'Člověk', onclick: () => x.typ !== 'clovek' && nastavTyp(i, 'clovek') }, '👤'),
        h('button', { type: 'button', 'aria-pressed': String(x.typ === 'pc'), title: 'Hraje počítač', 'aria-label': 'Počítač', onclick: () => x.typ !== 'pc' && nastavTyp(i, 'pc') }, '🤖')),
      aktivni > 2 ? h('button', { type: 'button', class: 'souboj-odebrat', title: 'Odebrat ze hry', 'aria-label': 'Odebrat ze hry', onclick: () => nastavTyp(i, 'nikdo') }, '✕') : null)));
    const ulozene = this.ulozeneHry();
    const ulozena = ulozene[0] || null;
    const s = this.api.statistika?.();
    const pokrok = cti(KLIC_POKROK, {});
    const hracu = aktivni;
    const kol = n.delka === 'mapa' ? Math.ceil(POCTY[n.mapa] / hracu) + 4 : DELKA[n.delka][1];
    const minut = Math.max(5, Math.round((kol * hracu * 24) / 60));
    const maPc = n.mista.some((x) => x.typ === 'pc');
    const rychle = this.rychleStarty();
    // Nová hra přes rozehranou: nejdřív se zeptat (rozehraná by se smazala).
    const nova = (preset = null) => {
      const spust = () => this.novaHra(preset);
      const box = this.panel.querySelector('.souboj-pokracovat');
      // Rozehrané hry zůstanou uložené – jen když už jsou tři, při uložení nové se smaže ta nejstarší.
      if (ulozene.length < MAX_ULOZENYCH || !box) return spust();
      box.replaceChildren(h('p', {}, h('strong', {}, `⚠️ Máš ${MAX_ULOZENYCH} rozehrané hry – až novou uložíš, ta nejstarší se smaže. Začít novou?`)),
        h('div', { class: 'kviz-tlacitka' },
          h('button', { type: 'button', class: 'tlacitko-start', onclick: spust }, 'Ano, nová hra'),
          h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.ukazNastaveni() }, 'Ne, zpátky')));
      this.panel.scrollTop = 0;
    };
    this.obrazovka(
      h('p', { class: 'nadtitul' }, 'Hra o území'),
      h('h2', {}, '⚔️ Souboj o mapu'),
      ulozene.length ? h('div', { class: 'souboj-pokracovat' },
        ...ulozene.map((u, i) => h('div', { class: 'souboj-ulozena' },
          h('p', {}, `💾 ${i ? '' : 'Rozehraná hra: '}${MAPY_SOUBOJE[u.mapa].nazev}, kolo ${u.kolo} (${u.hraci.map((p) => p.jmeno).join(', ')}).`),
          h('div', { class: 'kviz-tlacitka' },
            h('button', { type: 'button', class: i ? 'tlacitko-sekundarni' : 'tlacitko-start', onclick: () => this.pokracuj(u) }, '▶ Pokračovat ve hře'),
            h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => { this.smazHru(u.id); this.ukazNastaveni(); } }, 'Smazat'))))) : null,
      h('div', { class: 'souboj-rychle' }, ...rychle.map(([ikona, nazev, popis, preset]) => h('button', {
        type: 'button', class: 'souboj-rychla', onclick: () => nova(preset),
      }, h('span', { class: 'souboj-rychla-ikona', 'aria-hidden': 'true' }, ikona), h('strong', {}, nazev), h('small', {}, popis)))),
      h('p', { class: 'nadtitul souboj-nebo' }, 'nebo si nastav vlastní hru'),
      h('div', { class: 'souboj-mapy', role: 'radiogroup', 'aria-label': 'Mapa' }, ...Object.entries(MAPY_SOUBOJE).map(([k, x]) => {
        const [ok, celkem] = pokrok[k] || [0, 0];
        return h('button', {
          type: 'button', role: 'radio', class: 'souboj-mapa-dlazdice', 'aria-checked': String(k === n.mapa),
          onclick: () => { if (n.mapa !== k) { n.mapa = k; prekresli(); } },
        }, h('span', { class: 'souboj-mapa-ikona', 'aria-hidden': 'true' }, x.ikona), h('strong', {}, x.nazev),
        h('small', {}, `${POCTY[k]} ${k === 'cesko' ? 'krajů' : 'států'}${celkem >= 5 ? ` · umíš ${Math.round((100 * ok) / celkem)} %` : ''}`));
      })),
      h('div', { class: 'souboj-volba' }, h('p', { class: 'nadtitul' }, 'Kdo hraje'), h('div', { class: 'souboj-mista' }, ...mista),
        aktivni < max ? h('div', { class: 'kviz-tlacitka souboj-pridat' },
          h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => pridej('clovek') }, '➕ Hráč'),
          h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => pridej('pc') }, '➕ Počítač')) : null,
        zprava ? h('p', { class: 'souboj-varovani', role: 'alert' }, zprava) : null),
      this.vyberDruhu(prekresli),
      h('details', { class: 'souboj-dalsi' }, h('summary', {}, '⚙️ Další možnosti'),
        volby('Délka hry', Object.entries(DELKA).map(([k, [t, pocet]]) => [k, k === 'mapa' ? t : `${t} (${pocet} kol)`]), n.delka, (k) => { n.delka = k; }),
        maPc ? volby('Počítač hraje', Object.entries(OBTIZNOST).map(([k, [t]]) => [k, t]), n.obtiznost, (k) => { n.obtiznost = k; }) : null,
        maPc ? volby('Tahy počítače', Object.entries(TEMPO).map(([k, [t]]) => [k, t]), n.tempo, (k) => { n.tempo = k; }) : null,
        volby('Hlavní města', [['vyber', 'Vybereme si sami'], ['nahodne', 'Rozdělí je glóbus']], n.hlavni, (k) => { n.hlavni = k; }),
        h('div', { class: 'souboj-volba' }, h('p', { class: 'nadtitul' }, '🐣 Lehčí otázky'),
          h('p', { class: 'poznamka' }, 'Tři možnosti místo čtyř, bez nejtěžších otázek a s žolíkem navíc.'),
          h('div', { class: 'kviz-volby' }, ...n.mista.map((x, i) => (x.typ !== 'clovek' ? null : h('button', {
            type: 'button', class: 'kviz-volba', role: 'checkbox', 'aria-checked': String(!!x.lehci),
            onclick: () => { x.lehci = !x.lehci; prekresli(); },
          }, `${x.lehci ? '✓ ' : ''}${x.avatar || AVATARY[i]} ${x.jmeno?.trim() || `Hráč ${i + 1}`}`))))),
        h('div', { class: 'souboj-volba' }, prepinac('🔊 Předčítat otázky nahlas', 'predcitat')),
        h('div', { class: 'souboj-volba' }, prepinac('🎲 Náhodné události – občas štěstí (hvězda navíc), nebo bouře (tah se vynechá)', 'udalosti')),
        h('div', { class: 'souboj-volba' }, prepinac('👆 Před útokem ukázat, co získám (a zeptat se) – proti omylům na malých státech', 'nahled')),
        this.api.lekce ? h('p', {}, h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: () => { this.zavri({ ulozit: false }); this.api.lekce(m.lekce[0]); } }, `📖 Nejdřív si projdi lekci ${m.lekce[1]}`)) : null),
      h('details', { class: 'souboj-pravidla-det' }, h('summary', {}, '❓ Jak se hraje'), this.pravidla(n.mapa)),
      h('div', { class: 'souboj-start' },
        h('button', { type: 'button', class: 'tlacitko-start', onclick: () => nova() }, '⚔️ Začít souboj'),
        h('span', { class: 'poznamka' }, `${m.ikona} ${m.nazev} · ${hracu} hráči · asi ${minut} min`)),
      s?.hry ? h('p', { class: 'poznamka souboj-statistika' }, `🏆 Odehráno her: ${s.hry} · výher nad počítačem: ${s.vyhry || 0}${s.celkem ? ` · správných odpovědí ${Math.round((100 * s.ok) / s.celkem)} %` : ''}`) : null);
    this.panel.classList.add('vysoky');
    if (this.letNaMapu !== n.mapa) {
      this.letNaMapu = n.mapa;
      this.priletNaMapu();
    }
  }

  // Výběr druhů otázek: rozbalovací seznam se zaškrtávacími štítky (výchozí všechny, třeba jen vlajky).
  vyberDruhu(prekresli) {
    const n = this.nastaveni;
    const klic = MAPY_SOUBOJE[n.mapa].cesko ? 'cesko' : 'svet';
    const vse = (klic === 'cesko' ? DRUHY_CESKO : DRUHY_SVET).filter((d) => d !== 'svetadil' || n.mapa === 'svet');
    n.druhy ||= {};
    const vybrane = (n.druhy[klic] || vse).filter((d) => vse.includes(d));
    const souhrn = vybrane.length === vse.length ? 'všechny druhy'
      : vybrane.length === 1 ? `jen ${NAZVY_DRUHU[vybrane[0]].toLowerCase()}` : `${vybrane.length} z ${vse.length} druhů`;
    const nastav = (nove) => {
      n.druhy[klic] = nove.length === vse.length ? null : nove;
      prekresli();
    };
    return h('details', { class: 'souboj-druhy-vyber' }, h('summary', {}, `❓ Otázky: ${souhrn}`),
      h('p', { class: 'poznamka' }, 'Klepnutím zapni nebo vypni druh otázek. Aspoň jeden musí zůstat.'),
      h('div', { class: 'kviz-volby' }, ...vse.map((d) => h('button', {
        type: 'button', class: 'kviz-volba', role: 'checkbox', 'aria-checked': String(vybrane.includes(d)),
        onclick: () => {
          const nove = vybrane.includes(d) ? vybrane.filter((x) => x !== d) : [...vybrane, d];
          if (nove.length) nastav(vse.filter((x) => nove.includes(x)));
        },
      }, `${IKONY_DRUHU[d] || ''} ${NAZVY_DRUHU[d]}`))),
      h('div', { class: 'kviz-tlacitka' },
        h('button', { type: 'button', class: 'tlacitko-sekundarni', disabled: vybrane.length === vse.length || null, onclick: () => nastav(vse) }, '✓ Všechny'),
        vse.includes('vlajka') ? h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => nastav(['vlajka']) }, '🏳️ Jen vlajky') : null,
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => nastav(['mesto']) }, `🏛️ Jen ${klic === 'cesko' ? 'krajská města' : 'hlavní města'}`),
        ...PREDVOLBY_DRUHU[klic].map(([nazev, druhy]) => h('button', {
          type: 'button', class: 'tlacitko-sekundarni souboj-predvolba', onclick: () => { const nove = vse.filter((x) => druhy.includes(x)); if (nove.length) nastav(nove); },
        }, nazev))));
  }

  // Druhy otázek povolené v téhle hře (z nastavení; když by po vyřazení nezbylo nic, tak všechny).
  povoleneDruhy(seznam) {
    const vybrane = this.hra?.druhy;
    if (!vybrane?.length) return seznam;
    const zbyle = seznam.filter((d) => vybrane.includes(d));
    return zbyle.length ? zbyle : seznam;
  }

  pravidla(mapa = this.hra?.mapa) {
    const regiony = Object.entries(REGIONY[mapa] || {});
    const seznam = h('ul', { class: 'souboj-pravidla' },
        h('li', {}, '🏰 Každý začíná v hlavním městě, které má dva životy.'),
        h('li', {}, '👆 Na tahu vyber území, které sousedí s tvým (má žlutý okraj) – klepnutím do mapy nebo ze seznamu.'),
        h('li', {}, '🏳️ Volné území získáš správnou odpovědí. ⚔️ Cizí dobudeš, když odpovíš správně ty a obránce ne.'),
        h('li', {}, `🛡️ V prvních ${OCHRANA_KOL} kolech jsou hlavní města chráněná. Pak kdo dobude cizí hlavní město, získá celou říši.`),
        h('li', {}, '⭐ Body: území 1, vlastní hlavní město +2, celá oblast +2, hvězda +1 za tři správné odpovědi v řadě.'),
        h('li', {}, '💡 Žolík odebere dvě špatné odpovědi (u otázky na mapě ukáže kruh). 🔁 Co se nepovede, přijde znovu.'));
    return h('div', {},
      tlacitkoHlas(h, () => textPrvku(seznam), 'Přečíst pravidla', { napis: '🔊 Přečíst pravidla' }),
      seznam,
      mapa === 'svet' ? h('p', { class: 'poznamka' }, '🏆 Oblasti: celé světadíly.')
        : regiony.length ? h('p', { class: 'poznamka' }, '🏆 Oblasti: ', regiony.map(([nazev, ids]) => `${nazev} (${ids.length})`).join(', '), '.') : null);
  }

  // ------------------------------------------------------------ začátek hry
  async nactiMapu(klic) {
    const [d] = await Promise.all([this.api.data('souboj.json'), MAPY_SOUBOJE[klic].cesko ? this.pripravCesko() : null]);
    const m = d.mapy[klic];
    const regiony = {};
    if (klic === 'svet') {
      const info = this.api.info();
      for (const id of m.uzemi) (regiony[SVETADILY_NAZVY[info[id]?.kont] || 'Ostatní'] ||= []).push(id);
    } else {
      for (const [nazev, ids] of Object.entries(REGIONY[klic] || {})) {
        const vMape = ids.filter((id) => m.uzemi.includes(id));
        if (vMape.length >= 2) regiony[nazev] = vMape;
      }
    }
    return { uzemi: m.uzemi, sousede: m.sousede, body: m.body, regiony };
  }

  async start(volby = {}) {
    const n = this.nastaveni;
    this.uklidHru();
    this.obrazovka(h('h2', {}, '⚔️ Souboj o mapu'), h('p', {}, 'Připravuju mapu…'));
    try {
      const mapa = await this.nactiMapu(n.mapa);
      if (!this.aktivni) return;
      let pocitace = 0;
      const pocetPc = n.mista.filter((m) => m.typ === 'pc').length;
      const hraci = n.mista.map((m, slot) => ({ ...m, slot })).filter((m) => m.typ !== 'nikdo').map((m, i) => {
        const pc = m.typ === 'pc';
        if (pc) pocitace += 1;
        return {
          i, barva: BARVY_SOUBOJE[m.slot], pc, avatar: pc ? '🤖' : m.avatar || AVATARY[m.slot], lehci: !pc && !!m.lehci,
          jmeno: pc ? (pocetPc > 1 ? `Počítač ${pocitace}` : 'Počítač') : (m.jmeno || '').trim() || `Hráč ${m.slot + 1}`,
          zivoty: 2, ven: false, ok: 0, celkem: 0, serie: 0, serieTed: 0, nejdelsi: 0, hvezdy: 0, zoliky: m.lehci ? 3 : 2, statistika: {}, videl: -1,
        };
      });
      // Kdo začíná, se losuje (test nebo odveta může zvolit).
      const zacinal = Number.isInteger(volby.zacinal) && volby.zacinal < hraci.length ? volby.zacinal : Math.floor(Math.random() * hraci.length);
      this.hra = {
        verze: 3, mapa: n.mapa, ...mapa, hraci, vlastnik: Object.fromEntries(mapa.uzemi.map((id) => [id, null])),
        druhy: n.druhy?.[MAPY_SOUBOJE[n.mapa].cesko ? 'cesko' : 'svet'] || null,
        kolo: 1, kol: DELKA[n.delka][1], delka: n.delka, naTahu: zacinal, zacinal, tah: 0, konec: false, faze: 'hlavni',
        obtiznost: n.obtiznost, tempo: n.tempo, predcitat: n.predcitat, udalosti: !!n.udalosti, nahled: !!n.nahled, polozene: [], pocty: {}, opakovat: [], chyby: [], posledniDruh: null,
        log: [], posledniHrac: null, mista: JSON.parse(JSON.stringify(n.mista)),
      };
      // Co se nepovedlo v minulých hrách na téhle mapě, přijde znovu jako bonusová otázka (rozložené opakování).
      const stare = (cti(KLIC_CHYBY, {})[n.mapa] || []).slice(-3);
      stare.forEach((x, k) => this.hra.opakovat.push({ ...x, hrac: null, due: 1 + k * Math.max(2, hraci.length) * 2, pokusy: 0, stara: true }));
      for (const l of [this.vrstva, `${this.vrstva}-obrys`]) this.map.setLayoutProperty(l, 'visibility', 'visible');
      this.zobrazPopiskyKraju(true);
      this.priletNaMapu();
      this.hra.volba = 0;
      this.dalsiHlavniMesto();
    } catch (e) {
      console.warn('souboj', e);
      this.obrazovka(h('h2', {}, '⚔️ Souboj o mapu'), h('p', {}, 'Mapu se nepodařilo načíst – zkontroluj připojení k internetu.'),
        h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.ukazNastaveni() }, 'Zpět')));
    }
  }

  async pokracuj(u) {
    this.uklidHru();
    this.obrazovka(h('h2', {}, '⚔️ Souboj o mapu'), h('p', {}, 'Načítám rozehranou hru…'));
    try {
      const mapa = await this.nactiMapu(u.mapa);
      if (!this.aktivni) return;
      this.hra = { log: [], ...u, ...mapa };
      // Hra uložená dřívější verzí: jiné barvy hráčů a „rychle“ = tahy počítače pokračují samy.
      if (!u.verze) {
        if (u.tempo === 'rychle') this.hra.tempo = 'normalni';
        const pouzite = [];
        for (const p of this.hra.hraci) {
          if (!BARVY_SOUBOJE.includes(p.barva) || pouzite.includes(p.barva)) p.barva = BARVY_SOUBOJE.find((b) => !pouzite.includes(b));
          pouzite.push(p.barva);
        }
      }
      if (!TEMPO[this.hra.tempo]) this.hra.tempo = 'normalni';
      for (const l of [this.vrstva, `${this.vrstva}-obrys`]) this.map.setLayoutProperty(l, 'visibility', 'visible');
      this.zobrazPopiskyKraju(true);
      this.priletNaMapu();
      this.obarvi();
      this.zacniTah();
    } catch (e) {
      console.warn('souboj', e);
      this.smazHru(u.id);
      this.ukazNastaveni();
    }
  }

  async pripravCesko() {
    if (this.cz) return;
    const [cz, hrady] = await Promise.all([this.api.cesko(), this.api.data('hrady.json')]);
    this.cz = {
      kraje: Object.fromEntries(cz.kraje.features.map((f) => [f.properties.id, f.properties])),
      mesta: cz.mesta.features.filter((f) => f.properties.kraj).map((f) => ({ ...f.properties, bod: f.geometry.coordinates })),
      // Známé hrady a zámky (seznam je seřazený podle toho, jak moc jsou známé).
      hrady: hrady.features.slice(0, 160).map((f) => f.properties).filter((p) => p.kraj),
    };
  }

  // Na telefonu jsou názvy krajů skryté (malý zoom) – ve hře je ukázat vždycky.
  zobrazPopiskyKraju(zap) {
    if (!this.map.getLayer('cz-kraje-popisky')) return;
    if (zap && this.mapa.cesko) {
      this.map.setLayerZoomRange('cz-kraje-popisky', 4, 9.5);
      this.popiskyKraju = true;
    } else if (!zap && this.popiskyKraju) {
      this.map.setLayerZoomRange('cz-kraje-popisky', 6, 9.5);
      this.popiskyKraju = false;
    }
  }

  // Tip pro první hry – každý se ukáže jednou (pamatuje si to i pro další hry).
  tip(klic) {
    const tipy = cti(KLIC_TIPY, {});
    if (tipy === true || tipy[klic]) return null;
    tipy[klic] = true;
    zapis(KLIC_TIPY, tipy);
    return h('p', { class: 'souboj-tip' }, TIPY[klic]);
  }

  // Hlavní města: lidé si vybírají klepnutím (počítač si vybere sám co nejdál od ostatních).
  // Aspoň dvě území od cizího hlavního města (když to mapa dovolí), ať se hned nesrazí.
  povolenaHlavni() {
    const { uzemi, vlastnik, sousede, hraci } = this.hra;
    const hlavni = hraci.map((p) => p.hlavni).filter(Boolean);
    const volna = uzemi.filter((id) => vlastnik[id] == null);
    const blizko1 = new Set(hlavni.flatMap((x) => sousede[x] || []));
    const blizko2 = new Set([...blizko1, ...[...blizko1].flatMap((x) => sousede[x] || [])]);
    const daleko2 = volna.filter((id) => !blizko2.has(id));
    if (daleko2.length >= Math.max(1, hraci.length - hlavni.length)) return daleko2;
    const daleko1 = volna.filter((id) => !blizko1.has(id));
    return daleko1.length ? daleko1 : volna;
  }

  dalsiHlavniMesto() {
    const hra = this.hra;
    if (hra.volba >= hra.hraci.length) {
      hra.faze = 'tah';
      hra.naTahu = hra.zacinal;
      this.obarvi();
      return this.zacniTah();
    }
    const p = hra.hraci[(hra.zacinal + hra.volba) % hra.hraci.length];
    const povolena = this.povolenaHlavni();
    if (p.pc || this.nastaveni.hlavni === 'nahodne') {
      const vybrana = hra.hraci.map((x) => x.hlavni).filter(Boolean);
      const id = vybrana.length
        ? povolena.map((x) => [x, Math.min(...vybrana.map((y) => vzdalenost(hra.body[x], hra.body[y])))]).sort((a, b) => b[1] - a[1]).slice(0, 3)
          .map(([x]) => x)[Math.floor(Math.random() * Math.min(2, povolena.length))] || povolena[0]
        : nahodne(povolena);
      return this.nastavHlavni(p, id);
    }
    this.obarvi();
    this.zvyrazni(povolena);
    // Tip: na mapách s Českem ať si ho může vzít první hráč.
    const tip = !this.mapa.cesko && povolena.includes('CZE') ? 'CZE' : null;
    this.obrazovka(this.hlava(),
      h('div', { class: 'souboj-tah', style: `--barva:${p.barva}` },
        h('strong', {}, `${p.avatar} ${p.jmeno}: vyber si hlavní město`),
        h('p', {}, 'Klepni na mapě na území se žlutým okrajem.')),
      h('div', { class: 'kviz-tlacitka' },
        tip ? h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.nastavHlavni(p, tip) }, '🇨🇿 Chci Česko') : null,
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.nastavHlavni(p, nahodne(povolena)) }, '🎲 Vyber za mě')),
      this.tip('hlavni'));
  }

  nastavHlavni(p, id) {
    const hra = this.hra;
    p.hlavni = id;
    hra.vlastnik[id] = p.i;
    hra.volba += 1;
    this.obarvi();
    this.pulz(id);
    this.dalsiHlavniMesto();
  }

  jmeno(id) {
    if (this.mapa.cesko) return this.cz?.kraje[id]?.name || id;
    return this.api.info()[id]?.name || id;
  }

  // ------------------------------------------------------------ mapa
  obarvi() {
    const { uzemi: ids, vlastnik, hraci } = this.hra;
    // Hodnota stavu = číslo barvy (barva patří místu u stolu, styl.js má stejné pořadí barev).
    for (const id of ids) this.map.setFeatureState({ source: this.zdroj, id }, { souboj: vlastnik[id] == null ? -1 : Math.max(0, BARVY_SOUBOJE.indexOf(hraci[vlastnik[id]].barva)) });
    for (const z of this.znacky) z.remove();
    // Vnější prvek polohuje MapLibre (transform) – vzhled je až na vnitřním, jinak by se značky posouvaly.
    this.znacky = this.hra.hraci.filter((p) => !p.ven && p.hlavni).map((p) => new maplibregl.Marker({
      element: h('div', { class: 'souboj-hrad-obal', title: `Hlavní město – ${p.jmeno}` },
        h('div', { class: 'souboj-hrad', style: `--barva:${p.barva}` }, h('span', { 'aria-hidden': 'true' }, p.avatar || '🏰'), h('small', {}, '❤️'.repeat(p.zivoty)))),
    }).setLngLat(this.hra.body[p.hlavni]).addTo(this.map));
    // Barvy pro barvoslepé (C027): na každém obsazeném území je i postavička hráče, nejen barva.
    if (zapnuto('barvoslepost')) {
      const { body } = this.hra;
      for (const id of ids) {
        const p = vlastnik[id] == null ? null : hraci[vlastnik[id]];
        if (!p || p.hlavni === id || !body[id]) continue;
        this.znacky.push(new maplibregl.Marker({
          element: h('div', { class: 'souboj-znak-obal', 'aria-hidden': 'true' }, h('div', { class: 'souboj-znak', style: `--barva:${p.barva}` }, p.avatar || String(p.i + 1))),
        }).setLngLat(body[id]).addTo(this.map));
      }
    }
  }

  zvyrazni(ids = [], cil = null) {
    for (const id of this.hra.uzemi) this.map.setFeatureState({ source: this.zdroj, id }, { moznost: ids.includes(id), cil: id === cil });
  }

  // Čára tahu: od nejbližšího vlastního území k cíli (ukáže, odkud se útočí).
  cara(p, id) {
    const hra = this.hra;
    const odkud = (hra.sousede[id] || []).filter((x) => hra.vlastnik[x] === p.i)
      .sort((a, b) => vzdalenost(hra.body[a], hra.body[id]) - vzdalenost(hra.body[b], hra.body[id]))[0];
    const data = odkud && odkud !== id ? [{ type: 'Feature', properties: { barva: p.barva }, geometry: { type: 'LineString', coordinates: [hra.body[odkud], hra.body[id]] } }] : [];
    this.map.getSource('souboj-cary')?.setData({ type: 'FeatureCollection', features: data });
  }

  pulz(id) {
    const bod = this.hra?.body[id];
    if (!bod) return;
    const z = new maplibregl.Marker({ element: h('div', { class: 'kviz-pulz-obal', 'aria-hidden': 'true' }, h('div', { class: 'kviz-pulz' })) }).setLngLat(bod).addTo(this.map);
    this.pulzy.push(z);
    this.pozdeji(() => { z.remove(); this.pulzy = this.pulzy.filter((x) => x !== z); }, 1800, true);
  }

  // Bod musí být na odkryté části mapy. Jeho souřadnice mohou spadat i pod panel s otázkou.
  ukazNaMape(id) {
    const bod = this.hra?.body[id];
    if (!bod) return;
    const p = this.map.project(bod);
    const r = this.map.getCanvas().getBoundingClientRect();
    const naMape = document.elementFromPoint(r.left + p.x, r.top + p.y)?.closest('.maplibregl-canvas-container');
    if (!naMape || p.x < 40 || p.y < 40 || p.x > r.width - 40 || p.y > r.height - 40) {
      this.map.easeTo({ center: bod, offset: this.api.posun(), duration: 900 });
    }
  }

  // Přiblížit všechna území hráče (B050) – i s hlavním městem. Bez území se ukáže celá mapa hry.
  ukazMojeUzemi(p) {
    const hra = this.hra;
    const body = hra.uzemi.filter((id) => hra.vlastnik[id] === p.i).map((id) => hra.body[id]).filter(Boolean);
    if (!body.length) return this.priletNaMapu();
    const lon = body.map((b) => b[0]);
    const lat = body.map((b) => b[1]);
    const okraj = 0.6;
    this.map.fitBounds([[Math.min(...lon) - okraj, Math.min(...lat) - okraj], [Math.max(...lon) + okraj, Math.max(...lat) + okraj]],
      { padding: 60, maxZoom: 7, offset: this.api.posun?.() || [0, 0], pitch: 0, bearing: 0, duration: 1200 });
  }

  // Kolik území měl kdo po každém kole (E006) – pro graf na konci hry. Ukládá se s rozehranou hrou.
  zapisHistorii(jenZmena = false) {
    const hra = this.hra;
    hra.historie ||= [];
    const ted = hra.hraci.map((p) => this.uzemiHrace(p));
    if (jenZmena && hra.historie.at(-1)?.join() === ted.join()) return;
    hra.historie.push(ted);
  }

  grafHistorie() {
    const hra = this.hra;
    const hist = hra.historie || [];
    if (hist.length < 2) return null;
    const max = Math.max(1, ...hist.flat());
    const W = 300;
    const H = 110;
    const o = 8;
    const x = (i) => o + (i / (hist.length - 1)) * (W - 2 * o);
    const y = (v) => H - o - (v / max) * (H - 2 * o);
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('class', 'souboj-graf');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', `Počet území po kolech – ${hra.hraci.map((p, j) => `${p.jmeno || p.avatar}: ${hist.map((r) => r[j]).join(', ')}`).join('; ')}`);
    const osa = document.createElementNS(NS, 'line');
    for (const [k, v] of Object.entries({ x1: o, y1: H - o, x2: W - o, y2: H - o, class: 'souboj-graf-osa' })) osa.setAttribute(k, v);
    svg.append(osa);
    hra.hraci.forEach((p, j) => {
      const cara = document.createElementNS(NS, 'polyline');
      cara.setAttribute('points', hist.map((r, i) => `${x(i).toFixed(1)},${y(r[j] || 0).toFixed(1)}`).join(' '));
      cara.setAttribute('fill', 'none');
      cara.setAttribute('stroke', p.barva);
      cara.setAttribute('stroke-width', '3');
      cara.setAttribute('stroke-linejoin', 'round');
      svg.append(cara);
    });
    return h('figure', { class: 'souboj-graf-obal' }, h('figcaption', {}, '📈 Kolik území kdo měl po každém kole'), svg);
  }

  // ------------------------------------------------------------ přehled
  regionyHrace(p) {
    const { regiony, vlastnik } = this.hra;
    return Object.entries(regiony).filter(([, ids]) => ids.every((id) => vlastnik[id] === p.i)).map(([nazev]) => nazev);
  }

  uzemiHrace(p) { return this.hra.uzemi.filter((id) => this.hra.vlastnik[id] === p.i).length; }

  body(p) {
    if (p.ven) return p.hvezdy;
    return this.uzemiHrace(p) + (this.hra.vlastnik[p.hlavni] === p.i ? 2 : 0) + 2 * this.regionyHrace(p).length + p.hvezdy;
  }

  hlava() {
    const hra = this.hra;
    const p = hra.hraci[hra.naTahu];
    const doMapy = hra.kol === DELKA.mapa[1];
    const tlacitko = h('button', { type: 'button', class: 'tlacitko-sbalit', onclick: (e) => { e.stopPropagation(); this.prepniSbaleni(); } });
    const el = h('div', { class: 'kviz-hlava souboj-hlava', onclick: (e) => { if (!e.target.closest('button')) this.prepniSbaleni(); } },
      h('span', { class: 'souboj-hlava-mapa' }, `⚔️ ${this.mapa.nazev}`),
      // Ve schovaném panelu je vidět, kdo je na tahu.
      hra.faze === 'tah' && p ? h('span', { class: 'souboj-hlava-tah', style: `--barva:${p.barva}` }, `${p.avatar} ${p.jmeno}`) : null,
      h('span', { class: 'kviz-body' }, hra.faze === 'hlavni' ? 'Hlavní města' : doMapy ? `Kolo ${hra.kolo}` : `Kolo ${hra.kolo} z ${hra.kol}`,
        hra.faze === 'tah' && !doMapy && hra.kolo === hra.kol ? h('span', { class: 'souboj-posledni' }, ' · poslední!') : null),
      tlacitko);
    queueMicrotask(() => nastavSbaleni(this.panel, this.panel.classList.contains('sbaleny')));
    return el;
  }

  prepniSbaleni() { nastavSbaleni(this.panel, !this.panel.classList.contains('sbaleny')); }

  // Pruh, kolik mapy kdo ovládá.
  pruh() {
    const hra = this.hra;
    const celkem = hra.uzemi.length;
    const volna = hra.uzemi.filter((id) => hra.vlastnik[id] == null).length;
    return h('div', { class: 'souboj-pruh', role: 'img', 'aria-label': `Volných území: ${volna} z ${celkem}` },
      ...hra.hraci.map((p) => h('span', { style: `width:${(100 * this.uzemiHrace(p)) / celkem}%;background:${p.barva}`, title: `${p.jmeno}: ${this.uzemiHrace(p)} území` })),
      h('span', { class: 'souboj-pruh-volne', style: `width:${(100 * volna) / celkem}%`, title: `Volná území: ${volna}` }));
  }

  // Tabulka hráčů – při otázce jen jeden řádek (víc místa pro otázku).
  tabulka({ kompaktni = false } = {}) {
    const hra = this.hra;
    if (kompaktni) {
      // Jeden řádek: zvířátko, body, 💔 poškozené hlavní město, 💥 vypadl.
      return h('div', { class: 'souboj-tabulka-mini', role: 'list', 'aria-label': 'Body hráčů' }, ...hra.hraci.map((p) => h('span', {
        role: 'listitem', class: `${p.i === hra.naTahu && hra.faze === 'tah' && !hra.konec ? 'na-tahu' : ''}${p.ven ? ' ven' : ''}`,
        style: `--barva:${p.barva}`, title: `${p.jmeno}: ${bodu(this.body(p))}`,
      }, `${p.avatar}${p.ven ? ' 💥' : p.zivoty < 2 ? ' 💔' : ''} ${this.body(p)}`)));
    }
    return h('div', { class: 'souboj-tabulka-obal' },
      h('ol', { class: 'souboj-tabulka' }, ...hra.hraci.map((p) => {
        const regiony = this.regionyHrace(p);
        const presnost = p.celkem ? Math.round((100 * p.ok) / p.celkem) : null;
        return h('li', {
          class: `${p.i === hra.naTahu && !hra.konec && hra.faze === 'tah' ? 'na-tahu' : ''}${p.ven ? ' ven' : ''}`,
          title: `${p.jmeno}: ${this.uzemiHrace(p)} území${regiony.length ? `, celé oblasti: ${regiony.join(', ')}` : ''}${presnost != null ? `, správně ${presnost} %` : ''}`,
        },
        h('span', { class: 'souboj-tecka', style: `background:${p.barva}` }),
        h('span', { class: 'souboj-jmeno-text' }, `${p.avatar} ${p.jmeno}`),
        h('span', { class: 'souboj-zivoty' },
          p.ven ? '💥' : '❤️'.repeat(p.zivoty), p.hvezdy ? ` ⭐${p.hvezdy > 1 ? p.hvezdy : ''}` : '', regiony.length ? ` 🏆${regiony.length > 1 ? regiony.length : ''}` : ''),
        h('strong', {}, bodu(this.body(p))));
      })),
      // Legenda značek v prvních kolech.
      hra.kolo <= 2 && hra.faze === 'tah' ? h('p', { class: 'souboj-legenda' }, '❤️ životy hlavního města · ⭐ hvězdy · 🏆 celé oblasti') : null);
  }

  // ------------------------------------------------------------ tah
  chranene(id) {
    const hra = this.hra;
    const v = hra.vlastnik[id];
    return hra.kolo <= OCHRANA_KOL && v != null && hra.hraci[v].hlavni === id;
  }

  moznosti(p) {
    const { uzemi: ids, sousede, vlastnik } = this.hra;
    const moje = ids.filter((id) => vlastnik[id] === p.i);
    const okoli = new Set(moje.flatMap((id) => sousede[id] || []).filter((id) => vlastnik[id] !== p.i && !this.chranene(id)));
    return okoli.size ? [...okoli] : ids.filter((id) => vlastnik[id] !== p.i && !this.chranene(id));
  }

  // Co se stalo od posledního tahu hráče (tahy počítače a ostatních).
  coSeStalo(p) {
    const udalosti = this.hra.log.filter((e) => e.tah > p.videl && e.kdo !== p.i).slice(-3);
    if (!udalosti.length) return null;
    return h('ul', { class: 'souboj-log', 'aria-label': 'Co se mezitím stalo' }, ...udalosti.map((e) => h('li', {}, e.text)));
  }

  // Nápověda k oblastem: chybí jen jedno území, a dá se na něj táhnout.
  napovedaOblasti(p, moznosti) {
    const { regiony, vlastnik } = this.hra;
    for (const [nazev, ids] of Object.entries(regiony)) {
      const chybi = ids.filter((id) => vlastnik[id] !== p.i);
      if (chybi.length === 1 && ids.length > 1 && moznosti.includes(chybi[0])) {
        return h('p', { class: 'souboj-oblast-tip' }, `🏆 Chybí ti jen ${this.jmeno(chybi[0])} k celé oblasti ${nazev} (+2 body)!`);
      }
    }
    return null;
  }

  zacniTah({ bezOpakovani = false } = {}) {
    const hra = this.hra;
    const p = hra.hraci[hra.naTahu];
    this.cil = null;
    this.utok = null;
    this.mapovaOtazka = null;
    this.zrusAuto();
    this.odstranSpendlik();
    this.map.getSource('souboj-cary')?.setData({ type: 'FeatureCollection', features: [] });
    this.map.getSource('kviz-pomoc')?.setData({ type: 'FeatureCollection', features: [] });
    if (!hra.historie) this.zapisHistorii(); // výchozí stav pro graf (po rozdání hlavních měst)
    this.ulozHru();
    const moznosti = this.moznosti(p);
    if (!moznosti.length) return this.dalsiTah();
    this.obarvi();
    // 🎲 Náhodné události (E011, volitelné): asi v každém osmém tahu štěstí (hvězda navíc), nebo bouře (hráč tah vynechá).
    // Zapíšou se do „Co se mezitím stalo“, takže je uvidí všichni hráči.
    if (hra.udalosti && !bezOpakovani && this.udalostVTahu !== hra.tah && (this.nahoda || Math.random)() < 0.12) {
      this.udalostVTahu = hra.tah;
      if ((this.nahoda || Math.random)() < 0.55) {
        p.hvezdy += 1;
        hra.log.push({ tah: hra.tah, kdo: -1, text: `🍀 Štěstí! ${p.avatar} ${p.jmeno} našel/našla čtyřlístek – hvězda navíc (+1 bod).` });
        if (!p.pc) zvuk('odznak');
      } else {
        const text = `🌪️ Bouře! ${p.avatar} ${p.jmeno} musí tenhle tah počkat v přístavu.`;
        hra.log.push({ tah: hra.tah, kdo: -1, text });
        this.obrazovka(this.hlava(), this.pruh(), h('div', { class: 'souboj-tah souboj-udalost', style: `--barva:${p.barva}` }, h('strong', {}, text)), this.tabulka({ kompaktni: true }));
        if (hra.predcitat || ctiNahlas()) mluv(text);
        this.pozdeji(() => this.dalsiTah(), 2600);
        return;
      }
    }
    // 🔁 Bonusová otázka z opakování (co se nepovedlo před pár tahy nebo v minulé hře).
    if (!p.pc && !bezOpakovani) {
      const k = hra.opakovat.findIndex((x) => x.due <= hra.tah && (x.hrac == null || x.hrac === p.i) && x.id in hra.vlastnik);
      if (k >= 0) {
        const polozka = hra.opakovat.splice(k, 1)[0];
        this.utok = { utocnik: p, obrance: null, id: polozka.id, opakovani: polozka };
        this.zvyrazni([], polozka.id);
        return this.otazka(p, 'opakovani');
      }
    }
    if (p.pc) {
      this.zvyrazni([]);
      this.obrazovka(this.hlava(), this.pruh(), this.tabulka({ kompaktni: true }),
        h('div', { class: 'souboj-tah', style: `--barva:${p.barva}` }, h('strong', {}, `🤖 ${p.jmeno} je na tahu`), h('p', {}, 'Přemýšlí, kam vyrazí…')),
        this.tabulka());
      this.pozdeji(() => {
        const [id, akce] = this.vyberPc(p, moznosti);
        this.vyber(id, akce);
      }, 1000 * TEMPO[hra.tempo][1]);
      return;
    }
    // Člověk: po tahu někoho jiného krátký zvuk „jsi na tahu“.
    if (hra.posledniHrac != null && hra.posledniHrac !== p.i) zvuk('dilek');
    const log = this.coSeStalo(p);
    p.videl = hra.tah;
    this.zvyrazni(moznosti);
    const serazene = [...moznosti].sort((a, b) => this.jmeno(a).localeCompare(this.jmeno(b), 'cs'));
    const volna = serazene.filter((id) => hra.vlastnik[id] == null);
    const utok = serazene.filter((id) => hra.vlastnik[id] != null);
    const oprava = hra.vlastnik[p.hlavni] === p.i && p.zivoty < 2;
    // Skupina tlačítek: dlouhý seznam se zkrátí („+ další“).
    const skupina = (nadpis, ids) => {
      if (!ids.length) return null;
      const tlacitko = (id) => {
        const souper = hra.vlastnik[id] != null ? hra.hraci[hra.vlastnik[id]] : null;
        return h('button', { type: 'button', class: 'stitek', onclick: () => this.vyber(id) },
          souper ? h('span', { class: 'souboj-tecka', style: `background:${souper.barva}` }) : null,
          `${souper?.hlavni === id ? '🏰 ' : ''}${this.jmeno(id)}`);
      };
      const obal = h('div', { class: 'stitky souboj-moznosti' }, ...ids.slice(0, 8).map(tlacitko));
      if (ids.length > 8) {
        obal.append(h('button', {
          type: 'button', class: 'stitek souboj-vice', onclick: (e) => { e.currentTarget.replaceWith(...ids.slice(8).map(tlacitko)); },
        }, `+ další (${ids.length - 8})`));
      }
      return h('div', { class: 'souboj-skupina' }, h('p', { class: 'nadtitul' }, `${nadpis} (${ids.length})`), obal);
    };
    // Nahoře jen to podstatné (kdo je na tahu a co má udělat), celá tabulka je dole.
    this.obrazovka(this.hlava(), this.pruh(), this.tabulka({ kompaktni: true }),
      h('div', { class: 'souboj-tah', style: `--barva:${p.barva}` },
        h('strong', {}, `${p.avatar} ${p.jmeno}, jsi na tahu!`),
        h('p', {}, 'Klepni na mapě na území se žlutým okrajem – nebo ho vyber tady.')),
      h('div', { class: 'kviz-tlacitka souboj-pohled' },
        this.uzemiHrace(p) ? h('button', { type: 'button', class: 'tlacitko-sekundarni souboj-moje', onclick: () => this.ukazMojeUzemi(p) }, '🔍 Moje území') : null,
        h('button', { type: 'button', class: 'tlacitko-sekundarni souboj-cela', onclick: () => this.priletNaMapu() }, '🗺️ Celá mapa')),
      log,
      this.tip('tah'),
      this.napovedaOblasti(p, moznosti),
      hra.kolo <= OCHRANA_KOL ? h('p', { class: 'poznamka' }, `🛡️ Hlavní města jsou do ${OCHRANA_KOL}. kola chráněná.`) : null,
      oprava ? h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-sekundarni souboj-oprava', onclick: () => this.vyber(p.hlavni, 'oprava') },
        '🏰 Opravit hlavní město (+1 ❤️)')) : null,
      skupina('🏳️ Volná území', volna),
      skupina('⚔️ Útok na soupeře', utok),
      this.tabulka(),
      h('details', { class: 'souboj-pravidla-det' }, h('summary', {}, '❓ Pravidla a oblasti'), this.pravidla()));
    if (hra.predcitat || ctiNahlas()) mluv(`${p.jmeno}, jsi na tahu. Vyber území se žlutým okrajem.`);
  }

  // Počítač: opraví poškozené hlavní město, bere volná území (raději ta, která dokončí oblast), pak útočí –
  // nejraději na hlavní město s posledním životem a na toho, kdo vede.
  vyberPc(p, moznosti) {
    const hra = this.hra;
    const { vlastnik, hraci, regiony } = hra;
    if (vlastnik[p.hlavni] === p.i && p.zivoty < 2 && !p.opravoval && Math.random() < 0.6) {
      p.opravoval = true;
      return [p.hlavni, 'oprava'];
    }
    p.opravoval = false;
    const dokonci = (id) => Object.values(regiony).filter((ids) => ids.includes(id) && ids.every((x) => x === id || vlastnik[x] === p.i)).length;
    const volna = moznosti.filter((id) => vlastnik[id] == null);
    if (volna.length) return [[...volna].sort((a, b) => dokonci(b) - dokonci(a) + (Math.random() - 0.5))[0]];
    const vedouci = [...hraci].filter((x) => !x.ven && x.i !== p.i).sort((a, b) => this.body(b) - this.body(a))[0];
    const skore = (id) => {
      const souper = hraci[vlastnik[id]];
      const hlavni = souper.hlavni === id;
      return (hlavni ? (souper.zivoty === 1 ? 3 : -0.5) : 1) + 1.5 * dokonci(id) + (souper === vedouci ? 0.8 : 0) + Math.random() * 1.2;
    };
    return [[...moznosti].sort((a, b) => skore(b) - skore(a))[0]];
  }

  // Kliknutí do mapy (app.js): výběr hlavního města, území na tahu, nebo odpověď na otázku „na mapě“.
  klik(e) {
    const hra = this.hra;
    if (!hra || hra.konec) return;
    if (this.mapovaOtazka) {
      const { kdo, oznac } = this.mapovaOtazka;
      if (!kdo.pc) oznac([e.lngLat.lng, e.lngLat.lat]);
      return;
    }
    const naTahu = hra.faze === 'hlavni' ? hra.hraci[(hra.zacinal + hra.volba) % hra.hraci.length] : hra.hraci[hra.naTahu];
    if (this.cil || naTahu.pc) return;
    const povolene = hra.faze === 'hlavni' ? this.povolenaHlavni() : this.moznosti(naTahu);
    // Prst je méně přesný: v okolí klepnutí dát přednost území, kam se dá táhnout (malé státy jdou trefit).
    const b = matchMedia('(pointer: coarse)').matches ? 14 : 6;
    const presne = this.map.queryRenderedFeatures(e.point, { layers: [this.vrstva] }).map((f) => f.id ?? f.properties.id);
    const okoli = this.map.queryRenderedFeatures([[e.point.x - b, e.point.y - b], [e.point.x + b, e.point.y + b]], { layers: [this.vrstva] }).map((f) => f.id ?? f.properties.id);
    const id = presne.find((x) => povolene.includes(x)) || okoli.find((x) => povolene.includes(x)) || presne.find((x) => x in hra.vlastnik);
    if (!id) return;
    if (!povolene.includes(id)) {
      const tah = this.panel.querySelector('.souboj-tah p');
      if (tah) {
        tah.textContent = hra.faze === 'hlavni' ? `${this.jmeno(id)} je moc blízko jiného hlavního města. Vyber území se žlutým okrajem.`
          : hra.vlastnik[id] === naTahu.i ? `${this.jmeno(id)} už patří tobě. Vyber území se žlutým okrajem.`
            : this.chranene(id) ? `${this.jmeno(id)} je hlavní město – do ${OCHRANA_KOL + 1}. kola je chráněné.`
              : `${this.jmeno(id)} nesousedí s tvým územím. Vyber území se žlutým okrajem.`;
      }
      zvuk('chyba');
      return;
    }
    if (hra.faze === 'hlavni') return this.nastavHlavni(naTahu, id);
    if (hra.nahled) return this.nahled(naTahu, id);
    this.vyber(id);
  }

  // Náhled „Co získáš“ (B049, volitelné): po klepnutí na území nejdřív komu patří a co přinese – útok až po potvrzení.
  nahled(p, id) {
    const hra = this.hra;
    const obrance = hra.vlastnik[id] != null ? hra.hraci[hra.vlastnik[id]] : null;
    const hlavni = obrance?.hlavni === id;
    const oblasti = Object.entries(REGIONY[hra.mapa] || {}).filter(([, ids]) => ids.includes(id) && ids.every((x) => x === id || hra.vlastnik[x] === p.i)).map(([n]) => n);
    const zisk = [hlavni ? `celou říši hráče ${obrance.jmeno}` : '+1 bod za území', ...oblasti.map((n) => `+2 body za celou oblast ${n}`)].join(', ');
    this.zvyrazni([], id);
    this.obrazovka(this.hlava(), this.pruh(),
      h('div', { class: 'souboj-tah souboj-nahled', style: `--barva:${p.barva}` },
        h('strong', {}, `${obrance ? '⚔️ Zaútočit na' : '🏳️ Obsadit'} ${this.jmeno(id)}?`),
        h('p', {}, obrance
          ? `${hlavni ? '🏰 Je to hlavní město' : 'Území patří'} hráče ${obrance.avatar} ${obrance.jmeno}. Dobudeš ho, když odpovíš správně ty a obránce ne${hlavni ? ` (hlavní město má ${obrance.zivoty ?? 2} ${(obrance.zivoty ?? 2) === 1 ? 'život' : 'životy'})` : ''}.`
          : 'Území je volné – stačí odpovědět správně.'),
        h('p', {}, `Získáš: ${zisk}.`)),
      h('div', { class: 'kviz-tlacitka' },
        h('button', { type: 'button', class: 'tlacitko-start souboj-nahled-ano', onclick: () => this.vyber(id) }, obrance ? '⚔️ Zaútočit' : '🏳️ Obsadit'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni souboj-nahled-ne', onclick: () => this.zacniTah() }, '↩️ Vybrat jiné')),
      this.tabulka({ kompaktni: true }));
  }

  vyber(id, akce = null) {
    const hra = this.hra;
    const p = hra.hraci[hra.naTahu];
    this.cil = id;
    this.zvyrazni([], id);
    const obrance = akce !== 'oprava' && hra.vlastnik[id] != null ? hra.hraci[hra.vlastnik[id]] : null;
    this.utok = { utocnik: p, obrance, id };
    if (akce !== 'oprava') this.cara(p, id);
    this.otazka(p, akce === 'oprava' ? 'oprava' : obrance ? 'utok' : 'volne');
    if (p.pc) this.ukazNaMape(id);
  }

  // Hot-seat: obránce je jiný člověk – nejdřív předat zařízení (ať nevidí odpověď útočníka napřed).
  predej(p, dalsi) {
    nastavSbaleni(this.panel, false);
    this.obrazovka(this.hlava(), this.tabulka({ kompaktni: true }),
      h('div', { class: 'souboj-tah souboj-poplach', style: `--barva:${p.barva}` },
        h('strong', {}, `🔄 Předej zařízení: ${p.avatar} ${p.jmeno}`),
        h('p', {}, `Někdo útočí na území ${this.jmeno(this.utok.id)} – ${p.jmeno} se teď brání.`)),
      h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-start souboj-dal', onclick: dalsi }, `Jsem tady – ukaž otázku`)));
  }

  // ------------------------------------------------------------ otázka a odpověď
  presnostPc() {
    const hra = this.hra;
    const pevna = OBTIZNOST[hra.obtiznost]?.[1];
    if (pevna != null) return pevna;
    // „Vyrovnaný“: počítač odpovídá zhruba tak úspěšně jako lidé ve hře.
    const lide = hra.hraci.filter((p) => !p.pc);
    const ok = lide.reduce((s, p) => s + p.ok, 0);
    const celkem = lide.reduce((s, p) => s + p.celkem, 0);
    return celkem >= 3 ? Math.max(0.4, Math.min(0.9, ok / celkem)) : 0.65;
  }

  odstranSpendlik() {
    this.spendlik?.remove();
    this.spendlik = null;
  }

  async otazka(kdo, druh) {
    const hra = this.hra;
    const id = this.utok.id;
    const vynuceny = druh === 'opakovani' ? this.utok.opakovani.druh : this.staraChyba(id);
    let o = null;
    for (let pokus = 0; !o && pokus < 10; pokus++) o = await this.sestavOtazku(id, pokus < 2 ? vynuceny : null, druh === 'opakovani', kdo).catch(() => null);
    // Všechny povolené otázky k tomuhle území už v téhle hře padly (třeba „jen vlajky“ a obrana území, které hráč
    // získal vlajkou) – radši stejný druh znovu (s jinými možnostmi) než otázka, kterou si hráč nevybral.
    for (let pokus = 0; !o && pokus < 5; pokus++) o = await this.sestavOtazku(id, null, true, kdo).catch(() => null);
    if (!o) o = await this.zalozniOtazka(id, kdo);
    if (!this.aktivni || this.hra !== hra || this.utok?.id !== id) return;
    o.klic = `${o.druh}|${id}|${o.moznosti?.[o.spravne] ?? o.nazev ?? ''}`;
    hra.polozene.push(o.klic);
    hra.pocty[o.druh] = (hra.pocty[o.druh] || 0) + 1;
    hra.posledniDruh = o.druh;
    this.otazkaTed = o; // i pro test v prohlížeči
    // Otázka pro člověka panel vždy ukáže (u tahů počítače zůstane schovaný, když si ho někdo schoval).
    if (!kdo.pc) nastavSbaleni(this.panel, false);
    const p = this.utok.utocnik;
    const obrance = this.utok.obrance;
    const nadpis = {
      volne: `🏳️ ${kdo.jmeno} chce získat volné území: ${this.jmeno(id)}`,
      utok: `⚔️ ${kdo.jmeno} útočí na území ${this.jmeno(id)}${obrance?.hlavni === id ? ' – hlavní město!' : ''}`,
      obrana: `🛡️ ${kdo.jmeno}, braň se! Útok na území ${this.jmeno(id)}`,
      oprava: `🏰 ${kdo.jmeno} opravuje hlavní město ${this.jmeno(id)}`,
      opakovani: `🔁 Opakování pro ${kdo.jmeno}: tohle minule nevyšlo`,
    }[druh];
    const zprava = h('div', { class: 'kviz-zprava', 'aria-live': 'polite' });
    const tlacitka = h('div', { class: 'kviz-tlacitka souboj-pata' });
    let hotovo = false;
    let zolik = null;
    let mikrofon = null;
    let volby = null;
    const vyhodnot = (ok, vybrana = null) => {
      if (hotovo) return;
      hotovo = true;
      this.mapovaOtazka = null;
      this.odstranSpendlik();
      this.panel.classList.remove('mapa-ukol');
      if (o.mapa) {
        this.ukazMapovouOdpoved(o, vybrana, ok);
        // Tlačítka úkolu (Potvrdit, Kde hledat, Nevím) po odpovědi pryč – jen popis, co je na mapě.
        volby.replaceChildren(h('span', {}, vybrana ? '🟢 Zelená tečka je správné místo, druhá tečka je odpověď.' : '🟢 Správné místo ukazuje zelená tečka.'));
      } else {
        [...volby.querySelectorAll('.kviz-moznost')].forEach((b, j) => {
          b.disabled = true;
          if (j === o.spravne) b.classList.add('ok');
          else if (j === vybrana) b.classList.add('spatne');
          if (o.vlajky) b.append(h('small', {}, o.moznosti[j]));
        });
      }
      zolik?.remove();
      mikrofon?.remove();
      this.zapisOdpoved(kdo, o, ok, druh);
      if (!kdo.pc) zvuk(ok ? 'ok' : 'chyba');
      requestAnimationFrame(() => {
        if (!volby.isConnected) return;
        const pata = this.panel.querySelector('.souboj-pata');
        const vidim = this.panel.clientHeight - (pata?.offsetHeight || 0);
        const konecZpravy = zprava.offsetTop + zprava.offsetHeight + 8;
        this.panel.scrollTop = Math.max(0, Math.min(konecZpravy - vidim, volby.offsetTop - 12));
      });
      const zajimavost = this.zajimavost(id, o);
      // U špatné odpovědi i to, co platí pro zvolenou možnost (porovnání pomáhá zapamatovat si obojí).
      const protiklad = !ok && !o.mapa && vybrana != null ? this.vysvetliVolbu(id, o, o.moznosti[vybrana]) : null;
      zprava.replaceChildren(...[
        h('p', {}, h('strong', { class: ok ? 'kviz-ok' : '' }, ok ? '✅ Správně! ' : kdo.pc ? '❌ Vedle. ' : '❌ Kdepak – nevadí, příště to dáš. '), vlna(o.vysvetleni)),
        protiklad ? h('p', { class: 'souboj-protiklad' }, '↔ ', protiklad) : null,
        zajimavost ? h('p', { class: 'souboj-zajimavost' }, '💡 ', zajimavost) : null,
        tlacitkoHlas(h, () => castiPrvku(zprava), 'Přečíst vysvětlení'),
      ].filter(Boolean));
      this.vysledekOtazky(kdo, druh, ok, tlacitka);
    };
    if (o.mapa) {
      // Otázka na mapě: klepnutí ukáže špendlík, odpověď se odešle až „Potvrdit“ (žádná omylem).
      const stav = h('span', {}, '👆 Klepni do mapy.');
      const potvrdit = h('button', { type: 'button', class: 'tlacitko-start', hidden: true, disabled: kdo.pc || null, onclick: () => this.mapovaOtazka?.odpovez(this.mapovaOtazka.bod) }, '✓ Potvrdit');
      const kruhTl = !kdo.pc && kdo.zoliky > 0 ? h('button', {
        type: 'button', class: 'tlacitko-sekundarni souboj-zolik', onclick: (e) => {
          kdo.zoliky -= 1;
          const stred = [o.cil[0] + ((Math.random() - 0.5) * o.tolerance * 2) / (111 * Math.cos((o.cil[1] * Math.PI) / 180)), o.cil[1] + ((Math.random() - 0.5) * o.tolerance * 2) / 111];
          this.map.getSource('kviz-pomoc')?.setData({ type: 'FeatureCollection', features: [{ type: 'Feature', properties: { druh: 'tvar' }, geometry: kruh(stred, o.tolerance * 3) }] });
          e.currentTarget.remove();
        },
      }, `💡 Kde hledat? (zbývá ${kdo.zoliky})`) : null;
      volby = h('div', { class: 'souboj-mapa-ukol' }, stav,
        h('div', { class: 'kviz-tlacitka' }, potvrdit, kruhTl,
          h('button', { type: 'button', class: 'odkaz-tlacitko', disabled: kdo.pc || null, onclick: () => vyhodnot(false, null) }, 'Nevím – ukaž mi to')));
      if (!kdo.pc) {
        this.mapovaOtazka = {
          kdo, bod: null,
          odpovez: (bod) => vyhodnot(vzdalenost(bod, o.cil) <= o.tolerance, bod),
          oznac: (bod) => {
            this.mapovaOtazka.bod = bod;
            if (!this.spendlik) this.spendlik = new maplibregl.Marker({ element: h('div', { class: 'souboj-spendlik', 'aria-hidden': 'true' }, '📍'), anchor: 'bottom' }).setLngLat(bod).addTo(this.map);
            else this.spendlik.setLngLat(bod);
            stav.textContent = '📍 Tady? Potvrď – nebo klepni jinam.';
            potvrdit.hidden = false;
          },
        };
      }
    } else {
      const dlouhe = !o.vlajky && o.moznosti.some((m) => String(m).length > 24);
      // 🔊 u každé možnosti (kromě vlajek) – kdo ještě nečte, si ji nechá přečíst; pozdravy a anglické názvy cizím hlasem.
      volby = h('div', { class: `kviz-moznosti${o.vlajky ? ' souboj-vlajky' : ''}${o.moznosti.length === 2 ? ' dve' : ''}${dlouhe ? ' jeden-sloupec' : ''}` }, ...o.moznosti.map((m, i) => {
        const b = h('button', {
          type: 'button', class: 'kviz-moznost', disabled: kdo.pc || null, onclick: () => vyhodnot(i === o.spravne, i),
        }, o.vlajky ? h('img', { class: 'vlajka', src: `data/vlajky/${o.vlajky[i]}.png`, alt: `vlajka ${i + 1}` }) : m);
        return o.vlajky ? b : sHlasem(b, o.cteni?.[i] || (o.druh === 'anglicky' ? { text: m, jazyk: 'en-GB' } : String(m)));
      }));
      // 🎤 Odpověď hlasem (D084) – kdo ještě dobře nečte, může odpověď říct (ne u vlajek a za počítač).
      mikrofon = !kdo.pc && !o.vlajky ? tlacitkoRekniOdpoved({
        moznosti: o.moznosti.map(String), zprava, jazyk: o.druh === 'anglicky' ? 'en-GB' : 'cs-CZ',
        klikni: (m) => [...volby.querySelectorAll('.kviz-moznost')][o.moznosti.map(String).indexOf(m)]?.click(),
      }) : null;
      // 💡 Polovička: odebere dvě (u tří možností jednu) špatné odpovědi.
      zolik = !kdo.pc && o.moznosti.length > 2 && kdo.zoliky > 0 ? h('button', {
        type: 'button', class: 'tlacitko-sekundarni souboj-zolik', onclick: (e) => {
          kdo.zoliky -= 1;
          const moznosti = [...volby.querySelectorAll('.kviz-moznost')];
          const spatne = zamichej(moznosti.map((_, j) => j).filter((j) => j !== o.spravne)).slice(0, o.moznosti.length - 2);
          for (const j of spatne) { moznosti[j].disabled = true; moznosti[j].classList.add('vyrazeno'); }
          e.currentTarget.remove();
        },
      }, `💡 Polovička (zbývá ${kdo.zoliky})`) : null;
    }
    // Text otázky zvlášť – při čtení se v něm zvýrazňují slova (C015).
    const textOtazky = h('span', { class: 'souboj-otazka-text' }, o.text);
    this.obrazovka(this.hlava(), this.tabulka({ kompaktni: true }),
      h('div', { class: `souboj-tah${druh === 'obrana' && !kdo.pc ? ' souboj-poplach' : ''}`, style: `--barva:${kdo.barva}` }, h('strong', {}, nadpis),
        druh === 'obrana' ? h('p', {}, kdo.pc ? `${p.jmeno} odpovídá správně – teď se brání ${kdo.jmeno}.` : `${p.jmeno} odpovídá správně – teď se musíš ubránit ty!`) : null),
      h('h3', { class: 'souboj-otazka' }, h('span', { class: 'souboj-druh' }, NAZVY_DRUHU[o.druh] || ''), textOtazky, tlacitkoHlas(h, o.text)),
      volby, zolik || mikrofon ? h('div', { class: 'kviz-tlacitka' }, zolik, mikrofon) : null,
      // Tip jen u otázky s možnostmi (u otázky na mapě je panel zmenšený a tip by se neukázal).
      !kdo.pc && !o.mapa ? this.tip(druh === 'obrana' ? 'obrana' : 'otazka') : null,
      zprava, tlacitka);
    // Otázka na mapě: panel jen s úkolem, ať je vidět celá mapa.
    if (o.mapa && !kdo.pc) this.panel.classList.add('mapa-ukol');
    if (druh === 'obrana' && !kdo.pc) zvuk('dilek');
    if ((hra.predcitat || ctiNahlas()) && !kdo.pc && !ctiPrvek(textOtazky)) mluv(o.text);
    if (kdo.pc) {
      // Počítač „přemýšlí“ a odpoví správně s pravděpodobností podle obtížnosti.
      const spravne = Math.random() < this.presnostPc();
      this.pozdeji(() => {
        if (o.mapa) {
          const smer = Math.random() * 2 * Math.PI;
          const km = spravne ? Math.random() * o.tolerance * 0.8 : o.tolerance * (1.6 + Math.random() * 2);
          const bod = [o.cil[0] + (Math.cos(smer) * km) / (111 * Math.cos((o.cil[1] * Math.PI) / 180)), o.cil[1] + (Math.sin(smer) * km) / 111];
          vyhodnot(spravne, bod);
        } else {
          const spatne = o.moznosti.map((_, i) => i).filter((i) => i !== o.spravne);
          const i = spravne ? o.spravne : nahodne(spatne);
          vyhodnot(i === o.spravne, i);
        }
      }, 1400 * TEMPO[hra.tempo][1]);
    }
  }

  // Odpověď na mapě: čára od klepnutí ke správnému místu.
  ukazMapovouOdpoved(o, bod, ok) {
    const features = [{ type: 'Feature', properties: { druh: 'cil' }, geometry: { type: 'Point', coordinates: o.cil } }];
    if (bod) {
      features.push({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [bod, o.cil] } });
      features.push({ type: 'Feature', properties: { druh: ok ? 'klik-ok' : 'klik' }, geometry: { type: 'Point', coordinates: bod } });
      const km = cislo.format(Math.round(vzdalenost(bod, o.cil)));
      o.fakt ||= o.vysvetleni;
      o.vysvetleni = `${ok ? `Jen ${km} km od cíle.` : `Vedle o ${km} km.`} ${o.vysvetleni}`;
    }
    this.map.getSource('kviz-pomoc')?.setData({ type: 'FeatureCollection', features });
  }

  zapisOdpoved(kdo, o, ok, druh) {
    const hra = this.hra;
    kdo.celkem += 1;
    if (ok) kdo.ok += 1;
    const st = (kdo.statistika[o.druh] ||= [0, 0]);
    st[1] += 1;
    if (ok) st[0] += 1;
    kdo.serieTed = ok ? (kdo.serieTed || 0) + 1 : 0;
    kdo.nejdelsi = Math.max(kdo.nejdelsi || 0, kdo.serieTed);
    // ⭐ Série tří správných odpovědí v řadě.
    kdo.serie = ok ? kdo.serie + 1 : 0;
    if (kdo.serie === 3) {
      kdo.serie = 0;
      kdo.hvezdy += 1;
      this.hvezda = `⭐ ${kdo.jmeno}: tři správně v řadě – hvězda navíc (+1 bod)!`;
      if (!kdo.pc) zvuk('odznak');
    }
    if (kdo.pc) return;
    const zaznam = { id: this.utok.id, druh: o.druh };
    if (!ok) {
      // Rozložené opakování: přijde znovu za dvě kola (nejvýš dvakrát) a uloží se i do příští hry.
      const pokusy = (this.utok.opakovani?.pokusy || 0) + 1;
      if (pokusy <= 2) hra.opakovat.push({ ...zaznam, hrac: kdo.i, due: hra.tah + 2 * hra.hraci.filter((p) => !p.ven).length, pokusy });
      hra.chyby.push({ ...zaznam, text: o.text, odpoved: o.mapa ? o.nazev : o.moznosti[o.spravne], vysvetleni: o.vysvetleni, kdo: kdo.jmeno });
      const vse = cti(KLIC_CHYBY, {});
      const seznam = (vse[hra.mapa] || []).filter((x) => x.id !== zaznam.id || x.druh !== zaznam.druh);
      seznam.push(zaznam);
      vse[hra.mapa] = seznam.slice(-30);
      zapis(KLIC_CHYBY, vse);
    } else {
      // Co se dřív nepovedlo a teď ano, se už opakovat nemusí.
      const zeChyby = this.zapomenChybu(zaznam) || !!this.utok.opakovani;
      // Co ses dnes dozvěděl/a (E007): fakta ze správných odpovědí – u otázek na mapě bez vzdálenosti od cíle.
      const fakt = (o.fakt || o.vysvetleni || '').trim();
      hra.nauceno ||= [];
      if (fakt && hra.nauceno.length < 40 && !hra.nauceno.some((n) => n.fakt === fakt)) hra.nauceno.push({ fakt, kdo: kdo.jmeno, zeChyby });
    }
  }

  zapomenChybu(zaznam) {
    const vse = cti(KLIC_CHYBY, {});
    const seznam = vse[this.hra.mapa] || [];
    const zbyva = seznam.filter((x) => x.id !== zaznam.id || x.druh !== zaznam.druh);
    if (zbyva.length === seznam.length) return false;
    vse[this.hra.mapa] = zbyva;
    zapis(KLIC_CHYBY, vse);
    return true;
  }

  // Druh otázky, který se u tohohle území minule nepovedl (aby se vrátil v jiném tahu).
  staraChyba(id) {
    return (cti(KLIC_CHYBY, {})[this.hra.mapa] || []).find((x) => x.id === id)?.druh || null;
  }

  // Deník tahů (co se stalo, když hráč nebyl na tahu) – ukáže se mu na začátku jeho tahu.
  zapisDoDeniku(text, kdo) {
    const hra = this.hra;
    hra.log.push({ tah: hra.tah, kdo: kdo.i, text });
    if (hra.log.length > 40) hra.log.splice(0, hra.log.length - 40);
  }

  vysledekOtazky(kdo, druh, ok, tlacitka) {
    const hra = this.hra;
    const { utocnik, obrance, id } = this.utok;
    const jm = this.jmeno(id);
    const hvezda = this.hvezda;
    this.hvezda = null;
    // Pokračuje se tlačítkem „Dál“. Tahy počítače (když nikdo z lidí nemusí nic dělat) jdou samy dál –
    // tak dlouho, aby se dalo přečíst vysvětlení. Dotyk panelu nebo „Počkat“ odpočet zastaví, „Rychleji“ hned pokračuje.
    const dal = (text, { akce = () => this.dalsiTah(), auto = kdo.pc && hra.tempo !== 'rucne', denik = null } = {}) => {
      if (denik) this.zapisDoDeniku(denik, utocnik);
      const tlacitko = h('button', { type: 'button', class: 'tlacitko-start souboj-dal', onclick: () => { this.zrusAuto(); akce(); } }, 'Dál ▶');
      const pauza = auto ? h('button', {
        type: 'button', class: 'tlacitko-sekundarni', onclick: () => { this.zrusAuto(); pauza.remove(); rychleji?.remove(); },
      }, '⏸ Počkat') : null;
      const rychleji = auto && hra.tempo === 'normalni' ? h('button', {
        type: 'button', class: 'tlacitko-sekundarni', title: 'Tahy počítače budou rychlejší', onclick: () => { hra.tempo = 'rychle'; tlacitko.click(); },
      }, '⏩ Rychleji') : null;
      // replaceChildren by null vypsal jako text „null“ – proto filter(Boolean).
      tlacitka.replaceChildren(...[h('p', { class: 'souboj-vysledek' }, text, hvezda ? h('span', { class: 'souboj-hvezda' }, ` ${hvezda}`) : null), tlacitko, pauza, rychleji].filter(Boolean));
      tlacitko.focus({ preventScroll: true });
      this.obnovPrehled();
      if (hra.predcitat || ctiNahlas()) {
        const vysvetleni = kdo.pc ? [] : castiPrvku(this.panel.querySelector('.kviz-zprava'));
        mluv([...vysvetleni, ' ', text, hvezda ? ` ${hvezda}` : '']);
      }
      if (auto) {
        const delka = text.length + (this.panel.querySelector('.kviz-zprava')?.textContent.length || 0);
        const ms = Math.min(9000, Math.max(3200, 1800 + 32 * delka)) * TEMPO[hra.tempo][1];
        this.auto = setTimeout(() => { if (this.aktivni && tlacitko.isConnected) tlacitko.click(); }, ms);
        this.autoStop = new AbortController();
        this.panel.addEventListener('pointerdown', (e) => {
          if (e.target.closest('.souboj-pata button')) return;
          this.zrusAuto();
          pauza?.remove();
          rychleji?.remove();
        }, { signal: this.autoStop.signal });
      }
    };
    const oslavOblast = (p) => {
      const nova = this.regionyHrace(p).filter((r) => hra.regiony[r].includes(id));
      if (nova.length && !p.pc) { zvuk('vyhra'); oslava(); }
      return nova.length ? ` 🏆 Celá oblast ${nova.join(', ')} (+2 body)!` : '';
    };
    const kdoJe = `${utocnik.avatar} ${utocnik.jmeno}`;
    if (druh === 'opakovani') {
      if (ok) {
        kdo.hvezdy += 1;
        return dal('⭐ Výborně, už to víš! Hvězda navíc (+1 bod). Teď tvůj tah.', { akce: () => this.zacniTah({ bezOpakovani: true }) });
      }
      return dal('Tohle se ještě vrátí. Teď tvůj tah.', { akce: () => this.zacniTah({ bezOpakovani: true }) });
    }
    if (druh === 'oprava') {
      if (ok) {
        kdo.zivoty = Math.min(2, kdo.zivoty + 1);
        this.obarvi();
        const text = `🏰 ${kdo.jmeno} opravuje hlavní město ${jm} – má zase ${kdo.zivoty} životy.`;
        return dal(text, { denik: text });
      }
      return dal(`Oprava se nepovedla – hlavní město ${jm} má pořád jen ${kdo.zivoty} život.`, { denik: `${kdoJe}: oprava hlavního města se nepovedla.` });
    }
    if (druh === 'volne') {
      if (ok) {
        hra.vlastnik[id] = utocnik.i;
        this.obarvi();
        this.pulz(id);
        const text = `🎉 ${utocnik.jmeno} získává území ${jm}!${oslavOblast(utocnik)}`;
        return dal(text, { denik: `${kdoJe} získává území ${jm}.${text.includes('🏆') ? ' 🏆 Celá oblast!' : ''}` });
      }
      return dal(`${utocnik.jmeno}: území ${jm} zatím nikomu nepatří.`, { denik: `${kdoJe}: ${jm} se nepovedlo získat.` });
    }
    if (druh === 'utok') {
      if (!ok) return dal(`🛡️ Útok se nepovedl – území ${jm} si drží ${obrance.jmeno}.`, { denik: `${kdoJe} útočí na území ${jm} – nepovedlo se.` });
      // Útočník odpověděl správně – brání se obránce (jinou otázkou). Jiný člověk = nejdřív předat zařízení.
      const predat = !obrance.pc && !kdo.pc && hra.hraci.filter((x) => !x.pc).length > 1;
      const obrana = () => this.otazka(obrance, 'obrana');
      return dal(`${obrance.jmeno} se teď musí ubránit.`, {
        akce: () => (predat ? this.predej(obrance, obrana) : obrana()), auto: kdo.pc && obrance.pc && hra.tempo !== 'rucne',
      });
    }
    // obrana
    if (ok) return dal(`🛡️ Ubráněno! Území ${jm} si drží ${obrance.jmeno}.`, { denik: `${kdoJe} útočí na území ${jm} – ${obrance.jmeno}: ubráněno 🛡️.` });
    if (obrance.hlavni === id) {
      obrance.zivoty -= 1;
      if (obrance.zivoty > 0) {
        this.obarvi();
        this.pulz(id);
        return dal(`🏰 Hlavní město ${jm} odolalo, ale zbývá mu jen ${obrance.zivoty} život! Dá se opravit správnou odpovědí.`,
          { denik: `${kdoJe} útočí na hlavní město ${jm} – zbývá mu ${obrance.zivoty} život ❤️.` });
      }
      // Hlavní město padlo: útočník získá všechna území poraženého.
      for (const x of hra.uzemi) if (hra.vlastnik[x] === obrance.i) hra.vlastnik[x] = utocnik.i;
      obrance.ven = true;
      this.obarvi();
      this.pulz(id);
      zvuk('vyhra');
      if (!utocnik.pc) oslava();
      const text = `💥 Hlavní město ${jm} padlo! ${utocnik.jmeno} získává celou říši – ${obrance.jmeno} vypadává ze hry.`;
      return dal(text, { denik: text });
    }
    hra.vlastnik[id] = utocnik.i;
    this.obarvi();
    this.pulz(id);
    const text = `⚔️ ${utocnik.jmeno} získává území ${jm}!${oslavOblast(utocnik)}`;
    return dal(text, { denik: `${kdoJe} dobývá území ${jm} (patřilo: ${obrance.jmeno}).` });
  }

  // Po odpovědi obnovit pruh a tabulku (body, hvězdy, oblasti).
  obnovPrehled() {
    this.panel.querySelector('.souboj-pruh')?.replaceWith(this.pruh());
    this.panel.querySelector('.souboj-tabulka-obal')?.replaceWith(this.tabulka());
    this.panel.querySelector('.souboj-tabulka-mini')?.replaceWith(this.tabulka({ kompaktni: true }));
  }

  zrusAuto() {
    clearTimeout(this.auto);
    this.auto = null;
    this.autoStop?.abort();
    this.autoStop = null;
  }

  dalsiTah() {
    const hra = this.hra;
    hra.posledniHrac = hra.naTahu;
    this.cil = null;
    this.utok = null;
    this.mapovaOtazka = null;
    this.zrusAuto();
    this.odstranSpendlik();
    this.map.getSource('kviz-pomoc')?.setData({ type: 'FeatureCollection', features: [] });
    hra.tah += 1;
    const veHre = hra.hraci.filter((p) => !p.ven);
    const vse = hra.uzemi.every((id) => hra.vlastnik[id] === veHre[0]?.i);
    // Konec: jeden zbyl, má všechno, nebo už nehraje žádný člověk (počítače by hrály samy).
    if (veHre.length <= 1 || vse || !veHre.some((p) => !p.pc)) return this.konec();
    // „Do rozdělení mapy“: konec tři kola poté, co nezbude volné území.
    if (hra.kol === DELKA.mapa[1] && !hra.konecPoKole && hra.uzemi.every((id) => hra.vlastnik[id] != null)) hra.konecPoKole = hra.kolo + 3;
    let dalsi = hra.naTahu;
    do {
      dalsi = (dalsi + 1) % hra.hraci.length;
      if (dalsi === hra.zacinal) { hra.kolo += 1; this.zapisHistorii(); }
    } while (hra.hraci[dalsi].ven);
    if (hra.kolo > hra.kol || (hra.konecPoKole && hra.kolo > hra.konecPoKole)) return this.konec();
    hra.naTahu = dalsi;
    this.zacniTah();
  }

  // ------------------------------------------------------------ konec a shrnutí
  konec() {
    const hra = this.hra;
    const poprve = !hra.konec;
    hra.konec = true;
    if (hra.id) this.smazHru(hra.id);
    this.zrusAuto();
    this.odstranSpendlik();
    this.zvyrazni([]);
    this.obarvi();
    this.map.getSource('souboj-cary')?.setData({ type: 'FeatureCollection', features: [] });
    this.map.getSource('kviz-pomoc')?.setData({ type: 'FeatureCollection', features: [] });
    // Pořadí: body, při shodě víc území, pak úspěšnost odpovědí.
    const presnost = (p) => (p.celkem ? p.ok / p.celkem : 0);
    const poradi = [...hra.hraci].sort((a, b) => this.body(b) - this.body(a) || this.uzemiHrace(b) - this.uzemiHrace(a) || presnost(b) - presnost(a));
    const prvni = poradi[0];
    const vitezove = poradi.filter((p) => this.body(p) === this.body(prvni) && this.uzemiHrace(p) === this.uzemiHrace(prvni) && presnost(p) === presnost(prvni));
    const text = vitezove.length > 1 ? `Remíza! ${vitezove.map((p) => p.jmeno).join(' a ')} mají stejně bodů.` : `Vyhrává ${prvni.avatar} ${prvni.jmeno}! 🎉`;
    const clovekVyhral = vitezove.some((p) => !p.pc);
    const lide = hra.hraci.filter((p) => !p.pc);
    if (poprve) {
      this.zapisHistorii(true);
      if (clovekVyhral) { oslava(); zvuk('vyhra'); }
      const ok = lide.reduce((s, p) => s + p.ok, 0);
      const celkem = lide.reduce((s, p) => s + p.celkem, 0);
      // Pokrok na mapě (kolik odpovědí je správně) – ukazuje se v nastavení u dlaždice mapy.
      const pokrok = cti(KLIC_POKROK, {});
      const [ok0, c0] = pokrok[hra.mapa] || [0, 0];
      pokrok[hra.mapa] = [ok0 + ok, c0 + celkem];
      zapis(KLIC_POKROK, pokrok);
      this.api.onKonec?.({ clovekVyhral, protiPocitaci: hra.hraci.some((p) => p.pc), mapa: hra.mapa, ok, celkem });
    }
    const medaile = ['🥇', '🥈', '🥉', '🎖️'];
    // Odveta: začíná ten, kdo skončil poslední.
    const posledni = poradi[poradi.length - 1];
    nastavSbaleni(this.panel, false);
    queueMicrotask(() => nastavSbaleni(this.panel, this.panel.classList.contains('sbaleny')));
    this.obrazovka(
      // Po „Prohlédnout mapu“ jde výsledky zase ukázat tlačítkem v nadpisu.
      h('div', { class: 'kviz-hlava souboj-hlava', onclick: (e) => { if (!e.target.closest('button')) this.prepniSbaleni(); } },
        h('span', { class: 'souboj-hlava-mapa' }, `⚔️ Souboj o mapu · ${this.mapa.nazev}`),
        h('button', { type: 'button', class: 'tlacitko-sbalit', onclick: (e) => { e.stopPropagation(); this.prepniSbaleni(); } })),
      h('h2', {}, text),
      this.pruh(),
      this.grafHistorie(),
      h('ol', { class: 'kviz-tabulka souboj-vysledky' }, ...poradi.map((p, i) => {
        const regiony = this.regionyHrace(p);
        return h('li', { title: regiony.length ? `Celé oblasti: ${regiony.join(', ')}` : '' },
          h('span', {}, `${vitezove.includes(p) ? '🥇' : medaile[Math.min(i, 3)]} `, h('span', { class: 'souboj-tecka', style: `background:${p.barva}` }), ` ${p.avatar} ${p.jmeno}`,
            h('small', { class: 'souboj-vysledky-detail' }, `${this.uzemiHrace(p)} území${regiony.length ? ` · 🏆 ${regiony.length}` : ''}${p.hvezdy ? ` · ⭐ ${p.hvezdy}` : ''}`
              + `${p.celkem ? ` · ${Math.round(100 * presnost(p))} % správně` : ''}${p.nejdelsi >= 4 ? ` · 🔥 ${p.nejdelsi} v řadě` : ''}`)),
          h('strong', {}, bodu(this.body(p))));
      })),
      h('div', { class: 'kviz-tlacitka' },
        h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.odveta(posledni.i) }, '🔁 Odveta'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => nastavSbaleni(this.panel, true) }, '🗺️ Prohlédnout mapu'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.otevri() }, 'Jiná hra'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.zavri({ ulozit: false }) }, 'Konec')),
      this.shrnutiUceni(),
      this.coDal());
    this.panel.classList.add('vysoky');
  }

  // Odveta: stejná mapa a stejní hráči (i když se mezitím změnilo nastavení), začíná ten, kdo skončil poslední.
  odveta(zacinal) {
    const hra = this.hra;
    if (hra.mista) {
      Object.assign(this.nastaveni, { mapa: hra.mapa, mista: JSON.parse(JSON.stringify(hra.mista)), obtiznost: hra.obtiznost });
      if (DELKA[hra.delka]) this.nastaveni.delka = hra.delka;
      this.uloz();
    }
    this.start({ zacinal });
  }

  // Co si odnést: přehled podle druhů otázek a to, co se nepovedlo (se správnou odpovědí) + kartičky k zopakování.
  shrnutiUceni() {
    const hra = this.hra;
    const lide = hra.hraci.filter((p) => !p.pc && p.celkem);
    if (!lide.length) return null;
    const radkyDruhu = (p) => Object.entries(p.statistika).sort((a, b) => b[1][1] - a[1][1]).map(([druh, [ok, celkem]]) => h('span', {
      class: `souboj-druh-stat${ok === celkem ? ' vse' : ok / celkem < 0.5 ? ' slabe' : ''}`,
    }, `${NAZVY_DRUHU[druh] || druh} ${ok}/${celkem}`));
    const nauceno = hra.nauceno || [];
    const zlepseni = nauceno.filter((n) => n.zeChyby).slice(0, 5);
    const nove = nauceno.filter((n) => !n.zeChyby).slice(-8);
    const kdo = (n) => (lide.length > 1 ? `${n.kdo}: ` : '');
    return h('section', { class: 'souboj-shrnuti' },
      h('h3', {}, '📚 Co se dnes povedlo'),
      ...lide.map((p) => h('div', { class: 'souboj-druhy' }, lide.length > 1 ? h('strong', {}, `${p.avatar} ${p.jmeno}: `) : null, ...radkyDruhu(p))),
      zlepseni.length ? h('div', { class: 'souboj-zlepseni' }, h('strong', {}, '🎉 Dřív to nešlo, dnes už ano:'),
        h('ul', {}, ...zlepseni.map((n) => h('li', {}, kdo(n), n.fakt)))) : null,
      nove.length ? h('details', { class: 'souboj-chyby souboj-nauceno' }, h('summary', {}, `🌟 Co ses dnes dozvěděl/a (${nove.length})`),
        h('ul', {}, ...nove.map((n) => h('li', {}, kdo(n), n.fakt)))) : null,
      hra.chyby.length ? h('details', { class: 'souboj-chyby' }, h('summary', {}, `🔁 Na tohle se ještě podívej (${hra.chyby.length})`),
        h('ul', {}, ...hra.chyby.map((c) => h('li', {}, h('span', {}, c.text), ' ', h('strong', {}, `→ ${c.odpoved}`))))) : null,
      hra.chyby.length ? h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.karticky(0) }, '🃏 Zkusit si to vybavit (kartičky)')) : null);
  }

  // Kartičky: nejdřív si zkusit vzpomenout, pak otočit – vybavování posiluje paměť víc než znovu číst.
  // „Vím“ chybu z opakování vyřadí, „Ještě nevím“ ji nechá na příště.
  karticky(i) {
    const hra = this.hra;
    const c = hra.chyby[i];
    if (!c) return this.konec();
    const odpoved = h('div', { class: 'souboj-karticka-odpoved', hidden: true }, h('strong', {}, c.odpoved), h('p', {}, vlna(c.vysvetleni)));
    const tlacitka = h('div', { class: 'kviz-tlacitka' });
    const otoc = h('button', {
      type: 'button', class: 'tlacitko-start', onclick: () => {
        odpoved.hidden = false;
        otoc.remove();
        tlacitka.append(
          h('button', { type: 'button', class: 'tlacitko-start', onclick: () => { if (c.id) this.zapomenChybu(c); this.karticky(i + 1); } }, '✓ Vím'),
          h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.karticky(i + 1) }, '✗ Ještě nevím'));
      },
    }, 'Otočit kartičku');
    tlacitka.append(otoc);
    this.obrazovka(
      h('div', { class: 'kviz-hlava souboj-hlava' }, h('span', {}, '🃏 Kartičky k zopakování'), h('span', { class: 'kviz-body' }, `${i + 1} / ${hra.chyby.length}`)),
      h('div', { class: 'souboj-karticka' }, h('p', { class: 'nadtitul' }, NAZVY_DRUHU[c.druh] || ''), h('h3', { class: 'souboj-otazka' }, c.text), odpoved),
      h('p', { class: 'poznamka' }, 'Zkus si odpověď nejdřív vybavit v hlavě, teprve pak kartičku otoč.'),
      tlacitka,
      h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: () => this.konec() }, '← Zpět na výsledky'));
    this.panel.classList.add('vysoky');
  }

  // Co dál: lekce, kvíz k mapě a kvíz na druh otázek, který šel nejhůř.
  coDal() {
    const m = this.mapa;
    const hra = this.hra;
    const statistika = {};
    for (const p of hra.hraci.filter((x) => !x.pc)) {
      for (const [d, [ok, c]] of Object.entries(p.statistika)) {
        statistika[d] = [(statistika[d]?.[0] || 0) + ok, (statistika[d]?.[1] || 0) + c];
      }
    }
    const tabulka = m.cesko ? KVIZ_PRO_DRUH_CZ : KVIZ_PRO_DRUH;
    const slaby = Object.entries(statistika).filter(([d, [ok, c]]) => c >= 2 && ok / c < 0.7 && tabulka[d]).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1])[0]?.[0];
    const polozky = [
      this.api.lekce ? ['🏫', `Lekce: ${m.lekce[1]}`, () => { this.zavri({ ulozit: false }); this.api.lekce(m.lekce[0]); }] : null,
      this.api.kviz ? ['🎯', `Kvíz: ${m.cesko ? 'kraje Česka' : `státy – ${m.nazev}`}`, () => { this.zavri({ ulozit: false }); this.api.kviz(...m.kviz); }] : null,
      this.api.kviz && slaby ? ['💪', `Procvič: ${NAZVY_DRUHU[slaby].toLowerCase()}`, () => { this.zavri({ ulozit: false }); this.api.kviz(tabulka[slaby][0], m.kviz[1]); }] : null,
    ].filter(Boolean);
    if (!polozky.length) return null;
    return h('div', { class: 'co-dal' }, h('p', { class: 'nadtitul' }, 'Co dál?'),
      h('div', { class: 'co-dal-tlacitka' }, ...polozky.map(([ikona, text, akce]) => h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: akce }, `${ikona} ${text}`))));
  }

  // ------------------------------------------------------------ úklid
  pozdeji(fn, ms, vzdy = false) {
    this.casovace.push(setTimeout(() => { if (this.aktivni || vzdy) fn(); }, ms));
  }

  uklidHru() {
    for (const t of this.casovace) clearTimeout(t);
    this.casovace = [];
    this.zrusAuto();
    this.odstranSpendlik();
    for (const z of [...this.znacky, ...this.pulzy]) z.remove();
    this.znacky = [];
    this.pulzy = [];
    if (this.hra) {
      for (const id of this.hra.uzemi) {
        for (const klic of ['souboj', 'moznost', 'cil']) this.map.removeFeatureState({ source: this.zdroj, id }, klic);
      }
    }
    for (const l of ['souboj-staty', 'souboj-staty-obrys', 'souboj-kraje', 'souboj-kraje-obrys']) {
      if (this.map.getLayer(l)) this.map.setLayoutProperty(l, 'visibility', 'none');
    }
    this.map.getSource('souboj-cary')?.setData({ type: 'FeatureCollection', features: [] });
    this.map.getSource('kviz-pomoc')?.setData({ type: 'FeatureCollection', features: [] });
    this.zobrazPopiskyKraju(false);
    this.panel.classList.remove('mapa-ukol');
    this.hra = null;
    this.cil = null;
    this.utok = null;
    this.mapovaOtazka = null;
    this.otazkaTed = null;
  }

  // ------------------------------------------------------------ otázky
  // Zajímavost po odpovědi (zvědavost pomáhá zapamatovat si i to okolo): srovnání s Českem, vlajka, jídlo, pozdrav, hrady.
  zajimavost(id, o) {
    if (this.mapa.cesko) {
      const k = this.cz?.kraje[id];
      if (!k) return null;
      const moznosti = [];
      const praha = this.cz.kraje['CZ-10'];
      if (k.obyvatel && id !== 'CZ-10') moznosti.push(`${k.name} je ${kolikrat(k.rozloha / praha.rozloha)}× větší než Praha, ale žije v něm ${k.obyvatel > praha.obyvatel ? 'víc' : 'míň'} lidí (${cislo.format(Math.round(k.obyvatel / 1000) * 1000)}).`);
      const hrad = this.cz.hrady.find((x) => x.kraj === id);
      if (hrad && o.druh !== 'hrad') moznosti.push(`Najdeš tu třeba ${hrad.n} (${hrad.typ}).`);
      if (o.druh !== 'spz') moznosti.push(`Auta odsud mají na značce písmeno ${SPZ[id]}.`);
      return moznosti.length ? nahodne(moznosti) : null;
    }
    const s = this.api.info()[id];
    if (!s) return null;
    const moznosti = [];
    if (id !== 'CZE' && s.rozloha && !['velikost', 'cesko'].includes(o.druh)) {
      const k = s.rozloha / CESKO.rozloha;
      moznosti.push(k >= 1.2 ? `${s.name} je asi ${kolikrat(k)}× větší než Česko.` : k <= 0.8 ? `${s.name} je asi ${kolikrat(1 / k)}× menší než Česko.` : `${s.name} je velké skoro jako Česko.`);
    }
    if (ZAJIMAVOSTI_VLAJEK[id] && o.druh !== 'vlajka') moznosti.push(`O vlajce: ${ZAJIMAVOSTI_VLAJEK[id]}`);
    const pozdrav = pozdravStatu(s);
    // Pozdrav s označeným jazykem – předčítání ho přečte hlasem toho jazyka.
    if (pozdrav && o.druh !== 'pozdrav') moznosti.push(['Pozdraví tě tam: „', h('span', { lang: pozdrav.jazyk }, pozdrav.text), `“${pozdrav.prepis ? ` (čti ${pozdrav.prepis})` : ''}.`]);
    const jidlo = this.jidla?.get(id);
    if (jidlo && o.druh !== 'jidlo') moznosti.push(`Typické jídlo: ${jidlo.ikona} ${jidlo.n}.`);
    return moznosti.length ? nahodne(moznosti) : null;
  }

  // Co platí pro špatně zvolenou možnost (např. „Madrid je hlavní město státu Španělsko“).
  vysvetliVolbu(id, o, text) {
    if (this.mapa.cesko) {
      const { kraje, mesta, hrady } = this.cz;
      const kraj = (fn) => Object.values(kraje).find(fn);
      if (o.druh === 'mesto') { const k = kraj((x) => x.mesto === text); return k ? `${text} je krajské město – ${k.name}.` : null; }
      if (o.druh === 'spz') { const kid = Object.keys(SPZ).find((x) => SPZ[x] === text); return kid ? `Písmeno ${text} mají auta z kraje: ${kraje[kid].name}.` : null; }
      if (o.druh === 'obec') { const m = mesta.find((x) => x.name === text); return m ? `${text} leží v kraji: ${kraje[m.kraj]?.name}.` : null; }
      if (o.druh === 'hrad') { const x = hrady.find((y) => y.n.toLowerCase() === String(text).toLowerCase()); return x ? `${text} je v kraji: ${kraje[x.kraj]?.name}.` : null; }
      if (o.druh === 'soused') return `${text} s krajem ${kraje[id]?.name} nesousedí.`;
      return null;
    }
    const info = this.api.info();
    const ids = [...this.hra.uzemi, ...Object.keys(info)];
    const stat = (fn) => { const x = ids.find((y) => info[y]?.stat && fn(info[y])); return x ? info[x] : null; };
    if (o.druh === 'mesto') { const s = stat((x) => x.mesta?.[0] === text); return s ? `${text} je hlavní město státu ${s.name}.` : null; }
    if (o.druh === 'jazyk') { const s = stat((x) => x.jazyky?.[0] === text); return s ? `Jazykem ${text} se mluví třeba ve státě ${s.name}.` : null; }
    if (o.druh === 'mena') { const s = stat((x) => x.meny?.[0] === text); return s ? `Měnou ${text} se platí třeba ve státě ${s.name}.` : null; }
    if (o.druh === 'hora') { const s = stat((x) => x.vrchol?.nazev === text); return s ? `${text} je nejvyšší hora státu ${s.name}.` : null; }
    if (o.druh === 'anglicky') { const s = stat((x) => x.en === text); return s ? `${text} je anglicky ${s.name}.` : null; }
    if (o.druh === 'vlajka') return `Zvolená vlajka patří státu ${text}.`;
    if (o.druh === 'soused') return `${text} se státem ${info[id]?.name} nesousedí.`;
    if (o.druh === 'jidlo') { const j = [...(this.jidla?.values() || [])].find((x) => x.n === text); return j ? `${j.ikona} ${text} je typické jídlo státu ${info[j.id]?.name}.` : null; }
    if (o.druh === 'pozdrav') { const s = stat((x) => { const p = pozdravStatu(x); return p && String(text).startsWith(p.text); }); return s ? `Takhle tě pozdraví třeba ve státě ${s.name}.` : null; }
    if (o.druh === 'unesco') { const u = this.unesco?.find((x) => x.name === text); return u ? `${text} je ve státě ${info[u.stat]?.name}.` : null; }
    return null;
  }

  // Druhy otázek se střídají: nejméně použitý (žádný dvakrát po sobě), náhodně mezi rovnými.
  // Druh, který hráči nejde (pod 50 %), přijde častěji – procvičí se slabé místo.
  vyberDruh(dostupne, kdo = null, id = null) {
    const hra = this.hra;
    // U stejného území v jedné hře jiný druh otázky, než už padl (když ještě nějaký zbývá).
    const novePro = id ? dostupne.filter((d) => !hra.polozene.some((k) => k.startsWith(`${d}|${id}|`))) : [];
    if (novePro.length >= 2) dostupne = novePro;
    const volne = dostupne.filter((d) => d !== hra.posledniDruh);
    const z = volne.length ? volne : dostupne;
    const slabe = kdo && !kdo.pc ? Object.entries(kdo.statistika).filter(([d, [ok, c]]) => c >= 2 && ok / c < 0.5 && z.includes(d)).map(([d]) => d) : [];
    if (slabe.length && Math.random() < 0.35) return nahodne(slabe);
    const min = Math.min(...z.map((d) => hra.pocty[d] || 0));
    return nahodne(z.filter((d) => (hra.pocty[d] || 0) <= min + 1));
  }

  // Zvířata států (K118): stát → zvířata z vrstvy Zvířata světa, jejichž bod leží v jeho hrubých hranicích (spočítá se jednou).
  zvirataStatu() {
    this.zvirataVeStatech ||= Promise.all([this.api.data('zvirata.json'), this.api.data('staty_hruby.json')]).then(([z, g]) => {
      const mapa = new Map();
      for (const f of g.features) {
        if (!f.geometry) continue;
        const p = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
        const tady = [];
        for (const zv of z.features) {
          if (bodVPolygonech(p, zv.geometry.coordinates) && !tady.some((x) => x.name === zv.properties.name)) tady.push(zv.properties);
        }
        if (tady.length) mapa.set(f.properties.id, tady);
      }
      return mapa;
    }).catch(() => new Map());
    return this.zvirataVeStatech;
  }

  async sestavOtazku(id, vynuceny = null, opakovani = false, kdo = null, vynutit = false) {
    if (!this.jidla && !this.mapa.cesko) {
      const j = await this.api.data('jidla.json').catch(() => null);
      this.jidla = new Map((j?.features || []).map((f) => [f.properties.id, f.properties]));
    }
    const lehci = !!kdo?.lehci;
    const o = this.mapa.cesko ? await this.otazkaKraje(id, vynuceny, kdo, vynutit) : await this.otazkaStatu(id, vynuceny, kdo, vynutit);
    if (!o) return null;
    // Stejná otázka se v jedné hře neopakuje (kromě opakování toho, co nevyšlo).
    const klic = `${o.druh}|${id}|${o.moznosti?.[o.spravne] ?? o.nazev ?? ''}`;
    if (!opakovani && this.hra.polozene.includes(klic)) return null;
    // Lehčí otázky: tři možnosti místo čtyř, u mapy větší tolerance.
    if (lehci && o.mapa) o.tolerance *= 1.5;
    if (lehci && o.moznosti?.length === 4 && !o.pevne) {
      const spatna = o.moznosti.map((_, i) => i).filter((i) => i !== o.spravne);
      const pryc = nahodne(spatna);
      const spravna = o.moznosti[o.spravne];
      o.moznosti = o.moznosti.filter((_, i) => i !== pryc);
      if (o.vlajky) o.vlajky = o.vlajky.filter((_, i) => i !== pryc);
      o.spravne = o.moznosti.indexOf(spravna);
    }
    return o;
  }

  async otazkaStatu(id, vynuceny, kdo, vynutit = false) {
    const info = this.api.info();
    const s = info[id];
    const vMape = this.hra.uzemi.filter((x) => x !== id && info[x]?.stat);
    const svet = Object.keys(info).filter((x) => x !== id && info[x]?.stat && info[x].kont === s.kont);
    const kandidati = (fn) => {
      const z = vMape.map(fn).filter(Boolean);
      return z.length >= 6 ? z : [...z, ...svet.map(fn).filter(Boolean)];
    };
    const vse = ['mesto', 'vlajka', 'soused', 'velikost', 'lidi', 'jazyk', 'mena', 'hora', 'pocet', 'jidlo', 'zvire', 'pozdrav', 'unesco', 'anglicky', 'spolecne', 'cesko', 'mapa'];
    if (this.hra.mapa === 'svet') vse.push('svetadil');
    const povolene = this.povoleneDruhy(vse.filter((d) => !(d === 'cesko' && id === 'CZE')));
    const lehke = povolene.filter((d) => !(kdo?.lehci && TEZKE.includes(d)));
    const dostupne = lehke.length ? lehke : povolene;
    const druh = vynuceny && (vynutit || dostupne.includes(vynuceny)) ? vynuceny : this.vyberDruh(dostupne, kdo, id);
    const jm = s.name;
    if (druh === 'mesto' && s.mesta?.[0]) {
      return sestav(druh, `Jaké je hlavní město státu ${jm}?`, s.mesta[0], jine(s.mesta[0], kandidati((x) => info[x].mesta?.[0]), s.mesta), `Hlavní město státu ${jm} je ${s.mesta[0]}.`);
    }
    if (druh === 'vlajka' && s.iso2) {
      const spatne = jine(id, kandidati((x) => (info[x].iso2 ? x : null)));
      if (!spatne) return null;
      const o = sestav(druh, `Která vlajka patří státu ${jm}?`, id, spatne, `Tohle je vlajka státu ${jm}.`);
      return { ...o, vlajky: o.moznosti.map((x) => info[x].iso2), moznosti: o.moznosti.map((x) => info[x].name) };
    }
    if (druh === 'soused') {
      const sousede = (s.sousede || []).filter((x) => info[x]?.stat);
      if (!sousede.length) return null;
      const vMapeSousede = sousede.filter((x) => this.hra.uzemi.includes(x));
      const spravny = nahodne(vMapeSousede.length ? vMapeSousede : sousede);
      return sestav(druh, `Se kterým státem sousedí ${jm}?`, info[spravny].name, jine(info[spravny].name, kandidati((x) => (sousede.includes(x) ? null : info[x].name))),
        `${jm} sousedí se státy: ${sousede.map((x) => info[x].name).join(', ')}.`);
    }
    if (druh === 'velikost' || druh === 'lidi') {
      const klic = druh === 'velikost' ? 'rozloha' : 'obyvatel';
      if (!s[klic]) return null;
      const y = zamichej(vMape.length ? vMape : svet).find((x) => info[x][klic] && Math.max(info[x][klic], s[klic]) / Math.min(info[x][klic], s[klic]) >= 1.4);
      if (!y) return null;
      const t = info[y];
      const vetsi = s[klic] > t[klic] ? jm : t.name;
      const hodnota = (x) => (klic === 'rozloha' ? `${cislo.format(naKm2(x.rozloha))} km²` : `${cislo1.format(Math.round(x.obyvatel / 100000) / 10)} mil. lidí`);
      const moznosti = zamichej([jm, t.name]);
      return {
        druh, pevne: true, moznosti, spravne: moznosti.indexOf(vetsi),
        text: druh === 'velikost' ? `Který stát je větší – ${moznosti[0]}, nebo ${moznosti[1]}?` : `Kde žije víc lidí – ${moznosti[0]}, nebo ${moznosti[1]}?`,
        vysvetleni: `${jm}: ${hodnota(s)}, ${t.name}: ${hodnota(t)}. (Česko: ${klic === 'rozloha' ? '78 871 km²' : '10,9 mil. lidí'}.)`,
      };
    }
    if (druh === 'jazyk' && s.jazyky?.[0]) {
      return sestav(druh, `Kterým jazykem se hlavně mluví ve státě ${jm}?`, s.jazyky[0], jine(s.jazyky[0], kandidati((x) => info[x].jazyky?.[0]), s.jazyky),
        `Ve státě ${jm} se mluví hlavně jazykem ${s.jazyky[0]}.${s.jazyky.length > 1 ? ` Úředních jazyků je tu víc: ${s.jazyky.join(', ')}.` : ''}`);
    }
    if (druh === 'mena' && s.meny?.[0]) {
      return sestav(druh, `Jakou měnou se platí ve státě ${jm}?`, s.meny[0], jine(s.meny[0], kandidati((x) => info[x].meny?.[0]), s.meny),
        `Ve státě ${jm} se platí: ${s.meny.join(', ')}.`);
    }
    if (druh === 'hora' && s.vrchol?.nazev) {
      return sestav(druh, `Která hora je nejvyšší ve státě ${jm}?`, s.vrchol.nazev, jine(s.vrchol.nazev, kandidati((x) => info[x].vrchol?.nazev)),
        `Nejvyšší hora státu ${jm} je ${s.vrchol.nazev}${s.vrchol.vyska ? ` (${cislo.format(s.vrchol.vyska)} m – Sněžka má 1 603 m)` : ''}.`);
    }
    if (druh === 'pocet' && s.obyvatel) {
      const k = s.obyvatel < 1e6 ? 0 : s.obyvatel < 1e7 ? 1 : s.obyvatel < 5e7 ? 2 : 3;
      return {
        druh, pevne: true, text: `Kolik lidí žije ve státě ${jm}?`, moznosti: LIDI, spravne: k,
        vysvetleni: `Ve státě ${jm} žije asi ${vMilionech(s.obyvatel / 1e6)} lidí – v Česku asi 10,9 milionu.`,
      };
    }
    if (druh === 'cesko' && s.rozloha) {
      const r = s.rozloha / CESKO.rozloha;
      const k = r < 1 ? 0 : r < 2 ? 1 : r < 10 ? 2 : 3;
      return {
        druh, pevne: true, text: `Jak velký je stát ${jm} proti Česku?`, moznosti: VELIKOST_CESKO, spravne: k,
        vysvetleni: `${jm} má ${cislo.format(naKm2(s.rozloha))} km², Česko 78 871 km² – to je ${r >= 1 ? `asi ${kolikrat(r)}× víc` : `asi ${kolikrat(1 / r)}× míň`}.`,
      };
    }
    // Zvířata států (K118): zvíře z vrstvy Zvířata světa, které ve státě žije; špatné možnosti jsou zvířata jiných států.
    if (druh === 'zvire') {
      const vsechna = await this.zvirataStatu();
      const tady = vsechna.get(id);
      if (!tady?.length) return null;
      const z = nahodne(tady);
      const popis = (x) => `${x.ikona} ${x.name}`;
      // Špatná možnost nesmí ve státě taky žít: nesmí zmiňovat jeho světadíl (lev „Savany Afriky“ u Keni) a bez zmínky
      // světadílu musí být z jiného světadílu. Kandidáti z celého světa – mapa souboje bývá jen z jednoho světadílu.
      const nas = ZMINKY_SVETADILU[s.kont];
      const muze = (a, x) => !tady.some((b) => b.name === a.name) && !nas?.test(a.zije || '')
        && (info[x]?.kont !== s.kont || NEJAKY_SVETADIL.test(a.zije || ''));
      const spatne = jine(popis(z), [...vsechna.keys()].filter((x) => x !== id).map((x) => {
        const t = vsechna.get(x).filter((a) => muze(a, x));
        return t.length ? popis(nahodne(t)) : null;
      }));
      if (!spatne) return null;
      return sestav(druh, `Které zvíře žije ve státě ${jm}?`, popis(z), spatne, `${popis(z)} – ${z.zije}.`);
    }
    if (druh === 'jidlo') {
      const j = this.jidla?.get(id);
      if (!j) return null;
      // Ani jídlo jiného státu, které je typické i tady (guláš z Maďarska u Česka).
      const spatne = jine(j.n, kandidati((x) => (j.jinde?.includes(x) || this.jidla.get(x)?.jinde?.includes(id) ? null : this.jidla.get(x)?.n)));
      if (!spatne) return null;
      return sestav(druh, `Které jídlo je typické pro stát ${jm}?`, j.n, spatne, `${j.ikona} ${j.n} – ${j.popis}.`);
    }
    if (druh === 'pozdrav') {
      const p = pozdravStatu(s);
      if (!p) return null;
      // Pro 🔊 u možností: který pozdrav je v jakém jazyce (a jak se čte).
      const cteni = new Map();
      const popis = (q) => { const t = `${q.text}${q.prepis ? ` (${q.prepis})` : ''}`; cteni.set(t, { text: q.text, jazyk: q.jazyk, prepis: q.prepis }); return t; };
      const nase = jazykyPozdravuStatu(s);
      const text = (x) => { const q = pozdravStatu(info[x]); return q && q.jazyk !== p.jazyk && !nase.has(q.jazyk) ? popis(q) : null; };
      const spravny = popis(p);
      const o = sestav(druh, `Jak tě pozdraví ve státě ${jm}?`, spravny, jine(spravny, kandidati(text)), `Ve státě ${jm} se zdraví „${p.text}“${p.prepis ? ` – čti ${p.prepis}` : ''}.`);
      if (!o) return null;
      return { ...o, cteni: o.moznosti.map((m) => cteni.get(m) || m) };
    }
    if (druh === 'unesco') {
      if (!this.unesco) {
        const u = await this.api.data('unesco.json').catch(() => null);
        this.unesco = (u?.features || []).map((f) => f.properties).filter((x) => x.cesky && x.name.length <= 50);
      }
      const tady = this.unesco.filter((x) => x.stat === id);
      if (!tady.length) return null;
      const pam = nahodne(tady);
      const jinde = this.unesco.filter((x) => x.stat !== id && vMape.includes(x.stat)).map((x) => x.name);
      return sestav(druh, `Která památka UNESCO je ve státě ${jm}?`, pam.name, jine(pam.name, jinde, tady.map((x) => x.name)),
        `${pam.name} – ${jm}. Patří na seznam světového dědictví UNESCO.`);
    }
    if (druh === 'anglicky' && s.en && s.en !== jm) {
      return sestav(druh, `Jak se řekne anglicky ${jm}?`, s.en, jine(s.en, kandidati((x) => info[x].en)), `${jm} se anglicky řekne ${s.en}.`);
    }
    if (druh === 'svetadil') {
      const spravne = SVETADILY[s.kont];
      if (!spravne) return null;
      const druhy = SVETADILY[DRUHY_SVETADIL[id]];
      return sestav(druh, `Na kterém světadílu leží ${jm}?`, spravne, jine(spravne, Object.values(SVETADILY), druhy ? [druhy] : []), `${jm} leží ${spravne}${druhy ? ` i ${druhy}` : ''}.`);
    }
    if (druh === 'spolecne') return this.otazkaSpolecne(s, vMape.length ? vMape : svet);
    if (druh === 'mapa') {
      const m = await this.api.data('mesta.json').catch(() => null);
      const f = m?.features.find((x) => x.properties.id === id && x.properties.typ === 'hl' && x.properties.name === s.mesta?.[0])
        || m?.features.find((x) => x.properties.id === id && x.properties.typ === 'hl');
      if (!f) return null;
      const tolerance = Math.max(80, Math.min(450, Math.sqrt(s.rozloha || 10000) * 0.45));
      return {
        druh, mapa: true, text: `Klepni do mapy, kde leží hlavní město ${f.properties.name} (${jm}).`, cil: f.geometry.coordinates, tolerance, nazev: f.properties.name,
        vysvetleni: `${f.properties.name} je hlavní město státu ${jm}.`,
      };
    }
    return null;
  }

  // Porovnávání: co mají dva státy společného (právě jedna z možností platí).
  otazkaSpolecne(s, kandidati) {
    const info = this.api.info();
    for (const y of zamichej(kandidati).slice(0, 12)) {
      const t = info[y];
      // Společný může být kterýkoli úřední jazyk a měna (Švýcarsko a Rakousko mají obě němčinu).
      const jazyk = s.jazyky?.find((j) => t.jazyky?.includes(j));
      const mena = s.meny?.find((m) => t.meny?.includes(m));
      const vlastnosti = [
        ['mluví se tam stejným jazykem', !!jazyk, `obě mají úřední jazyk ${jazyk}`],
        ['platí se tam stejnou měnou', !!mena, `obě platí měnou ${mena}`],
        ['sousedí spolu', (s.sousede || []).includes(y), 'mají společnou hranici'],
        ['obě jsou větší než Česko', s.rozloha > CESKO.rozloha && t.rozloha > CESKO.rozloha, 'obě jsou větší než Česko'],
        ['v obou žije přes 50 milionů lidí', s.obyvatel > 5e7 && t.obyvatel > 5e7, 'v obou žije přes 50 milionů lidí'],
      ];
      const pravdive = vlastnosti.filter((v) => v[1]);
      const nepravdive = vlastnosti.filter((v) => !v[1]);
      if (pravdive.length !== 1 || nepravdive.length < 3) continue;
      const [spravna, , proc] = pravdive[0];
      return sestav('spolecne', `Co mají společného ${s.name} a ${t.name}?`, spravna, zamichej(nepravdive).slice(0, 3).map((v) => v[0]),
        `${s.name} a ${t.name}: ${proc}.`);
    }
    return null;
  }

  async otazkaKraje(id, vynuceny, kdo, vynutit = false) {
    await this.pripravCesko();
    const { kraje, mesta, hrady } = this.cz;
    const k = kraje[id];
    const jm = k.name;
    const ostatni = Object.keys(kraje).filter((x) => x !== id);
    const vse = this.povoleneDruhy(['mesto', 'spz', 'obec', 'hrad', 'soused', 'velikost', 'lidi', 'pocet', 'mapa'].filter((d) => !(d === 'mesto' && id === 'CZ-10')));
    const druh = vynuceny && (vynutit || vse.includes(vynuceny)) ? vynuceny : this.vyberDruh(vse, kdo, id);
    if (druh === 'mesto') {
      return sestav(druh, `${jm}: které město je krajské?`, k.mesto, jine(k.mesto, ostatni.map((x) => kraje[x].mesto)), `${jm}: krajské město je ${k.mesto}.`);
    }
    if (druh === 'spz') {
      return sestav(druh, `Jaké písmeno má ${jm} na poznávací značce aut?`, SPZ[id], jine(SPZ[id], ostatni.map((x) => SPZ[x])),
        `${jm}: auta tu mají na značce písmeno ${SPZ[id]}.`);
    }
    if (druh === 'obec') {
      const tady = mesta.filter((m) => m.kraj === id);
      const jinde = mesta.filter((m) => m.kraj !== id).map((m) => m.name);
      const m = nahodne(tady.length > 1 ? tady.filter((x) => x.name !== k.mesto) : tady);
      if (!m) return null;
      return sestav(druh, `Které z těchto měst leží v tomto kraji: ${jm}?`, m.name, jine(m.name, jinde, tady.map((x) => x.name)), `Město ${m.name} patří do kraje: ${jm}.`);
    }
    if (druh === 'hrad') {
      const tady = hrady.filter((x) => x.kraj === id);
      if (!tady.length) return null;
      const hr = nahodne(tady.slice(0, 6));
      const jmeno = (x) => x.n.charAt(0).toUpperCase() + x.n.slice(1);
      return sestav(druh, `Který hrad nebo zámek je v tomto kraji: ${jm}?`, jmeno(hr), jine(jmeno(hr), hrady.filter((x) => x.kraj !== id).map(jmeno), tady.map(jmeno)),
        `${jmeno(hr)} (${hr.typ}) – ${jm}.`);
    }
    if (druh === 'soused') {
      const sousede = this.hra.sousede[id] || [];
      if (!sousede.length) return null;
      const spravny = kraje[nahodne(sousede)].name;
      return sestav(druh, `Se kterým krajem sousedí ${jm}?`, spravny, jine(spravny, ostatni.filter((x) => !sousede.includes(x)).map((x) => kraje[x].name)),
        `${jm} sousedí s kraji: ${sousede.map((x) => kraje[x].name).join(', ')}.`);
    }
    if (druh === 'velikost' || druh === 'lidi') {
      const klic = druh === 'velikost' ? 'rozloha' : 'obyvatel';
      const y = zamichej(ostatni).find((x) => kraje[x][klic] && Math.max(kraje[x][klic], k[klic]) / Math.min(kraje[x][klic], k[klic]) >= 1.25);
      if (!y || !k[klic]) return null;
      const t = kraje[y];
      const vetsi = k[klic] > t[klic] ? jm : t.name;
      const hodnota = (x) => (klic === 'rozloha' ? `${cislo.format(x.rozloha)} km²` : `${cislo.format(Math.round(x.obyvatel / 1000) * 1000)} lidí`);
      const moznosti = zamichej([jm, t.name]);
      return {
        druh, pevne: true, moznosti, spravne: moznosti.indexOf(vetsi),
        text: druh === 'velikost' ? `Který kraj je větší – ${moznosti[0]}, nebo ${moznosti[1]}?` : `Kde žije víc lidí – ${moznosti[0]}, nebo ${moznosti[1]}?`,
        vysvetleni: `${jm}: ${hodnota(k)}, ${t.name}: ${hodnota(t)}.`,
      };
    }
    if (druh === 'pocet' && k.obyvatel) {
      const i = k.obyvatel < 4e5 ? 0 : k.obyvatel < 7e5 ? 1 : k.obyvatel < 1e6 ? 2 : 3;
      return {
        druh, pevne: true, text: `Kolik lidí žije v tomto kraji: ${jm}?`, moznosti: LIDI_KRAJ, spravne: i,
        vysvetleni: `${jm}: asi ${cislo.format(Math.round(k.obyvatel / 1000) * 1000)} obyvatel. V celém Česku je jich asi 10,9 milionu.`,
      };
    }
    if (druh === 'mapa') {
      // Krajské město (Středočeský kraj má úřad v Praze – ta patří do kraje Praha, proto hledat i bez kraje).
      const m = mesta.find((x) => x.kraj === id && x.name === k.mesto) || mesta.find((x) => x.name === k.mesto);
      if (!m) return null;
      return {
        druh, mapa: true, text: `Klepni do mapy, kde leží krajské město ${k.mesto} (${jm}).`, cil: m.bod, tolerance: 22, nazev: k.mesto,
        vysvetleni: `${k.mesto} je krajské město: ${jm}.`,
      };
    }
    return null;
  }

  // Když se z povolených druhů žádná otázka sestavit nedá (k území chybí data), hra se nesmí zaseknout: zkusí se
  // obvyklé druhy i mimo vybrané. Otázka „Na kterém světadílu leží…“ jen na mapě světa – na mapě světadílu by byla
  // nesmyslná (Rakousko na mapě Evropy).
  async zalozniOtazka(id, kdo = null) {
    const nahradni = this.mapa.cesko ? ['mesto', 'spz', 'soused'].filter((d) => !(d === 'mesto' && id === 'CZ-10')) : ['vlajka', 'mesto', 'soused'];
    for (const druh of nahradni) {
      const o = await this.sestavOtazku(id, druh, true, kdo, true).catch(() => null);
      if (o) return o;
    }
    if (this.mapa.cesko) {
      const ostatni = Object.keys(SPZ).filter((x) => x !== id).map((x) => SPZ[x]);
      return sestav('spz', `Jaké písmeno má ${this.jmeno(id)} na poznávací značce aut?`, SPZ[id], jine(SPZ[id], ostatni), `${this.jmeno(id)}: auta tu mají na značce písmeno ${SPZ[id]}.`);
    }
    const s = this.api.info()[id];
    const spravne = SVETADILY[s?.kont] || 'v Evropě';
    const druhy = SVETADILY[DRUHY_SVETADIL[id]];
    return sestav('svetadil', `Na kterém světadílu leží ${this.jmeno(id)}?`, spravne, jine(spravne, Object.values(SVETADILY), druhy ? [druhy] : []), `${this.jmeno(id)} leží ${spravne}${druhy ? ` i ${druhy}` : ''}.`);
  }
}
