// ⚔️ Souboj o mapu – hra o území na glóbu: kdo správně odpoví, získá kraj nebo stát.
// Proti počítači nebo 2–4 hráči na jednom zařízení. Pravidla:
//   • každý začíná v hlavním městě (dva životy) – vybere si ho sám, nebo ho rozdělí glóbus,
//   • na tahu vybere území, které sousedí s jeho územím (nebo opraví poškozené hlavní město),
//   • volné území získá správnou odpovědí, cizí jen tehdy, když se obránce neubrání,
//   • kdo dobude cizí hlavní město, získá celou říši poraženého,
//   • body: území 1, vlastní hlavní město +2, celá oblast (Benelux, Pobaltí…) +2, hvězda ⭐ +1
//     (za tři správné odpovědi v řadě a za správné opakování).
// Učení podle výzkumu paměti: otázky o vybraném území se střídají (různé druhy, žádný dvakrát po sobě),
// co se nepovedlo, přijde za pár tahů znovu (i v další hře), po odpovědi vysvětlení s porovnáním s Českem
// a zajímavost, žolík „polovička“ pro začátečníky a na konci shrnutí s kartičkami k zopakování.
import * as maplibregl from './vendor/maplibre-gl/maplibre-gl.mjs';
import { h, nastavSbaleni } from './dom.js?v=879a59c1';
import { mluv, tlacitkoHlas } from './hlas.js?v=879a59c1';
import { oslava, zvuk } from './efekty.js?v=879a59c1';
import { pozdravStatu } from './pozdravy.js?v=879a59c1';
import { ZAJIMAVOSTI_VLAJEK } from './vlajky.js?v=879a59c1';

export const MAPY_SOUBOJE = {
  cesko: { nazev: 'Kraje Česka', ikona: '🇨🇿', oblast: '08_Cesko', cesko: true, ramecek: [12.09, 48.55, 18.86, 51.06], lekce: ['kraje', 'Kraje Česka'], kviz: ['cz_kraje'] },
  evropa: { nazev: 'Evropa', ikona: '🏰', oblast: '01_Evropa', ramecek: [-24, 34.5, 42, 70.5], lekce: ['evropa', 'Evropa'], kviz: ['staty', '01_Evropa'] },
  afrika: { nazev: 'Afrika', ikona: '🦁', oblast: '02_Afrika', ramecek: [-18, -35, 52, 37.5], lekce: ['afrika', 'Afrika'], kviz: ['staty', '02_Afrika'] },
  asie: { nazev: 'Asie', ikona: '🐼', oblast: '03_Asie', ramecek: [26, -11, 146, 55], lekce: ['asie', 'Asie'], kviz: ['staty', '03_Asie'] },
  amerika: { nazev: 'Amerika', ikona: '🦅', pohled: { center: [-78, 12], zoom: 1.45 }, ramecek: [-128, -56, -34, 60], lekce: ['amerika', 'Amerika'], kviz: ['staty', '05_Jizni_Amerika'] },
  oceanie: { nazev: 'Austrálie a Oceánie', ikona: '🦘', oblast: '06_Australie_a_Oceanie', ramecek: [112, -48, 180, -1], max: 2, lekce: ['australie', 'Austrálie a Oceánie'], kviz: ['staty', '06_Australie_a_Oceanie'] },
  svet: { nazev: 'Celý svět', ikona: '🌍', oblast: '07_Cely_svet', lekce: ['svetadily', 'Světadíly a oceány'], kviz: ['staty', '07_Cely_svet'] },
};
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
export const BARVY_SOUBOJE = ['#e5484d', '#3e8ef7', '#30a46c', '#f5a524'];
const AVATARY = ['🦁', '🐼', '🦊', '🐸', '🐯', '🐧', '🦉', '🐢', '🦄', '🐙'];
const DELKA = { kratka: ['Krátká', 8], stredni: ['Střední', 12], dlouha: ['Dlouhá', 18], mapa: ['Do rozdělení mapy', 40] };
const OBTIZNOST = { lehky: ['Lehký', 0.5], stredni: ['Střední', 0.68], chytry: ['Chytrý', 0.85], vyrovnany: ['Vyrovnaný – jako ty', null] };
const NAZVY_DRUHU = {
  mesto: 'Hlavní a krajská města', vlajka: 'Vlajky', soused: 'Sousedé', velikost: 'Rozloha', lidi: 'Kde žije víc lidí', jazyk: 'Jazyky',
  mena: 'Měny', hora: 'Hory', pocet: 'Počet obyvatel', jidlo: 'Jídla', pozdrav: 'Pozdravy', unesco: 'Památky UNESCO', anglicky: 'Anglicky',
  spolecne: 'Porovnávání', cesko: 'Srovnání s Českem', mapa: 'Na mapě', spz: 'Značky aut', obec: 'Města v kraji', hrad: 'Hrady a zámky', svetadil: 'Světadíly',
};
// Ve „lehčích otázkách“ se tyhle nepoužijí (a otázky mají tři možnosti místo čtyř).
const TEZKE = ['hora', 'mena', 'unesco', 'pozdrav', 'spolecne'];
const SPZ = {
  'CZ-10': 'A', 'CZ-20': 'S', 'CZ-31': 'C', 'CZ-32': 'P', 'CZ-41': 'K', 'CZ-42': 'U', 'CZ-51': 'L',
  'CZ-52': 'H', 'CZ-53': 'E', 'CZ-63': 'J', 'CZ-64': 'B', 'CZ-71': 'M', 'CZ-72': 'Z', 'CZ-80': 'T',
};
const LIDI = ['méně než 1 milion', '1 až 10 milionů', '10 až 50 milionů', 'víc než 50 milionů'];
const LIDI_KRAJ = ['méně než 400 tisíc', '400 až 700 tisíc', '700 tisíc až 1 milion', 'víc než 1 milion'];
const VELIKOST_CESKO = ['menší než Česko', 'asi jako Česko (do dvojnásobku)', '2× až 10× větší než Česko', 'víc než 10× větší než Česko'];
const CESKO = { rozloha: 78871, obyvatel: 10900000 };
const KLIC = 'globus-souboj';
const KLIC_HRA = 'globus-souboj-hra';
const KLIC_CHYBY = 'globus-souboj-chyby';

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
const cislo1 = new Intl.NumberFormat('cs-CZ', { maximumFractionDigits: 1 });
const bodu = (n) => `${n} ${n === 1 ? 'bod' : n >= 2 && n <= 4 ? 'body' : 'bodů'}`;
const kolikrat = (k) => (k >= 10 ? cislo.format(Math.round(k)) : cislo1.format(Math.round(k * 10) / 10));
function vzdalenost(a, b) {
  const r = Math.PI / 180;
  const x = Math.sin(((b[1] - a[1]) * r) / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(((b[0] - a[0]) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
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

// Tři (nebo dvě) jiné hodnoty – bez správné a bez duplicit – na špatné možnosti.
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
    this.nastaveni = {
      mapa: 'evropa', lidi: 1, pc: 1, obtiznost: 'stredni', delka: 'stredni', otazky: 'tezsi', hlavni: 'vyber', tempo: 'rychle', predcitat: false,
      jmena: [], avatary: [], ...cti(KLIC, {}),
    };
    if (!MAPY_SOUBOJE[this.nastaveni.mapa]) this.nastaveni.mapa = 'evropa';
    if (!OBTIZNOST[this.nastaveni.obtiznost]) this.nastaveni.obtiznost = 'stredni';
    if (!DELKA[this.nastaveni.delka]) this.nastaveni.delka = 'stredni';
    // Klávesy: 1–4 odpovědi, Enter = Dál.
    document.addEventListener('keydown', (e) => {
      if (!this.aktivni || !this.hra || e.target.closest?.('input, textarea') || document.querySelector('dialog[open]')) return;
      if (/^[1-4]$/.test(e.key)) {
        const b = [...this.panel.querySelectorAll('.kviz-moznost:not(:disabled)')][Number(e.key) - 1];
        if (b) { e.preventDefault(); b.click(); }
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
      this.aktivni = true;
      this.panel.hidden = false;
      document.body.classList.add('souboj-otevreny');
      this.api.zapni();
    }
    this.uklidHru();
    this.ukazNastaveni();
  }

  // ulozit = rozehraná hra zůstane uložená (jde v ní pokračovat), jinak se smaže.
  zavri({ ulozit = true } = {}) {
    if (!this.aktivni) return;
    if (this.hra && !this.hra.konec && ulozit) this.ulozHru();
    else if (this.hra && !ulozit) zapis(KLIC_HRA, null);
    this.uklidHru();
    this.aktivni = false;
    this.panel.hidden = true;
    nastavSbaleni(this.panel, false);
    document.body.classList.remove('souboj-otevreny');
    this.api.vypni();
  }

  ulozHru() {
    const hra = this.hra;
    if (!hra || hra.konec || hra.faze === 'hlavni') return;
    const { uzemi, sousede, body, regiony, ...stav } = hra;
    zapis(KLIC_HRA, { ...stav, ulozeno: Date.now() });
  }

  ulozena() {
    const u = cti(KLIC_HRA, null);
    return u && MAPY_SOUBOJE[u.mapa] && u.hraci?.length ? u : null;
  }

  obrazovka(...obsah) {
    this.panel.replaceChildren(
      h('button', { type: 'button', class: 'zavrit', 'aria-label': 'Ukončit souboj', onclick: () => this.chceUkoncit() }, '×'),
      ...obsah.filter(Boolean));
  }

  // Křížek během hry: uložit a odejít, nebo ukončit (rozehraná hra by se jinak ztratila jedním klepnutím).
  chceUkoncit() {
    if (!this.hra || this.hra.konec || this.hra.faze === 'hlavni') return this.zavri({ ulozit: false });
    nastavSbaleni(this.panel, false);
    const box = this.panel.querySelector('.souboj-ukoncit');
    if (box) return box.remove();
    this.panel.querySelector('.zavrit').after(h('div', { class: 'souboj-ukoncit' },
      h('p', {}, 'Odejít ze hry?'),
      h('div', { class: 'kviz-tlacitka' },
        h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.zavri() }, '💾 Odejít – dohraju příště'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.zavri({ ulozit: false }) }, 'Ukončit hru'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: (e) => e.currentTarget.closest('.souboj-ukoncit').remove() }, 'Hrát dál'))));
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
  ukazNastaveni() {
    const n = this.nastaveni;
    const max = MAPY_SOUBOJE[n.mapa].max || 4;
    n.lidi = Math.max(1, Math.min(max, n.lidi));
    n.pc = Math.max(n.lidi === 1 ? 1 : 0, Math.min(max - n.lidi, n.pc));
    const prekresli = () => { this.uloz(); this.ukazNastaveni(); };
    const volby = (nazev, moznosti, hodnota, zmena) => h('div', { class: 'souboj-volba' }, h('p', { class: 'nadtitul' }, nazev),
      h('div', { class: 'kviz-volby', role: 'radiogroup', 'aria-label': nazev }, ...moznosti.map(([k, text, zakazano]) => h('button', {
        type: 'button', class: 'kviz-volba', role: 'radio', 'aria-checked': String(String(k) === String(hodnota)), disabled: zakazano || null,
        onclick: () => { zmena(k); prekresli(); },
      }, text))));
    const prepinac = (popis, klic) => h('label', { class: 'napoveda-prepinac' },
      h('input', { type: 'checkbox', checked: !!n[klic], onchange: (e) => { n[klic] = e.target.checked; this.uloz(); } }), h('span', {}, popis));
    const hraci = Array.from({ length: n.lidi }, (_, i) => {
      const avatar = n.avatary[i] || AVATARY[i];
      return h('div', { class: 'souboj-jmeno' },
        h('button', {
          type: 'button', class: 'souboj-avatar', style: `--barva:${BARVY_SOUBOJE[i]}`, title: 'Změnit zvířátko', 'aria-label': `Zvířátko hráče ${i + 1}: ${avatar}`,
          onclick: () => { n.avatary[i] = AVATARY[(AVATARY.indexOf(avatar) + 1) % AVATARY.length]; prekresli(); },
        }, avatar),
        h('input', {
          type: 'text', maxlength: '16', placeholder: `Hráč ${i + 1}`, value: n.jmena[i] || '', 'aria-label': `Jméno hráče ${i + 1}`,
          oninput: (e) => { n.jmena[i] = e.target.value; this.uloz(); },
        }));
    });
    const ulozena = this.ulozena();
    const s = this.api.statistika?.();
    const m = MAPY_SOUBOJE[n.mapa];
    const pocty = { cesko: 14, evropa: 39, afrika: 49, asie: 45, amerika: 28, oceanie: 6, svet: 47 };
    this.obrazovka(
      h('p', { class: 'nadtitul' }, 'Hra o území'),
      h('h2', {}, '⚔️ Souboj o mapu'),
      ulozena ? h('div', { class: 'souboj-pokracovat' },
        h('p', {}, `💾 Rozehraná hra: ${MAPY_SOUBOJE[ulozena.mapa].nazev}, kolo ${ulozena.kolo} z ${ulozena.kol} (${ulozena.hraci.map((p) => p.jmeno).join(', ')}).`),
        h('div', { class: 'kviz-tlacitka' },
          h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.pokracuj(ulozena) }, '▶ Pokračovat ve hře'),
          h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => { zapis(KLIC_HRA, null); this.ukazNastaveni(); } }, 'Smazat'))) : null,
      h('details', { class: 'souboj-pravidla-det' }, h('summary', {}, '❓ Jak se hraje'), this.pravidla()),
      volby('Mapa', Object.entries(MAPY_SOUBOJE).map(([k, x]) => [k, `${x.ikona} ${x.nazev}`]), n.mapa, (k) => { n.mapa = k; this.priletNaMapu(); }),
      h('p', { class: 'poznamka' }, `${m.nazev}: ${pocty[n.mapa]} území. `,
        this.api.lekce ? h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: () => { this.zavri({ ulozit: false }); this.api.lekce(m.lekce[0]); } }, `📖 Nejdřív si projdi lekci ${m.lekce[1]}`) : null),
      volby('Hráči na tomhle zařízení', [1, 2, 3, 4].map((k) => [k, String(k), k > max]), n.lidi, (k) => { n.lidi = k; }),
      h('div', { class: 'souboj-jmena' }, ...hraci),
      volby('Počítač jako soupeř', [0, 1, 2, 3].map((k) => [k, k ? `${k}×` : 'bez počítače', (n.lidi === 1 && k === 0) || n.lidi + k > max]), n.pc, (k) => { n.pc = k; }),
      n.pc ? volby('Počítač hraje', Object.entries(OBTIZNOST).map(([k, [t]]) => [k, t]), n.obtiznost, (k) => { n.obtiznost = k; }) : null,
      n.pc ? volby('Tahy počítače', [['rychle', 'Pokračují samy'], ['rucne', 'Čekají na „Dál“']], n.tempo, (k) => { n.tempo = k; }) : null,
      volby('Délka hry', Object.entries(DELKA).map(([k, [t, kol]]) => [k, k === 'mapa' ? t : `${t} (${kol} kol)`]), n.delka, (k) => { n.delka = k; }),
      volby('Otázky', [['lehci', 'Lehčí (3 možnosti)'], ['tezsi', 'Těžší (4 možnosti, víc druhů)']], n.otazky, (k) => { n.otazky = k; }),
      volby('Hlavní města', [['vyber', 'Vybereme si sami'], ['nahodne', 'Rozdělí je glóbus']], n.hlavni, (k) => { n.hlavni = k; }),
      h('div', { class: 'souboj-volba' }, prepinac('🔊 Předčítat otázky nahlas', 'predcitat')),
      m.max ? h('p', { class: 'poznamka' }, `Mapa ${m.nazev} je malá – hrají na ní nejvýš ${m.max}.`) : null,
      s?.hry ? h('p', { class: 'poznamka souboj-statistika' }, `🏆 Odehráno her: ${s.hry} · výher nad počítačem: ${s.vyhry || 0}${s.celkem ? ` · správných odpovědí ${Math.round((100 * s.ok) / s.celkem)} %` : ''}`) : null,
      h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.start() }, 'Začít souboj')));
    this.priletNaMapu();
  }

  pravidla() {
    return h('ul', { class: 'souboj-pravidla' },
      h('li', {}, '🏰 Každý začíná v hlavním městě, které má dva životy.'),
      h('li', {}, '👆 Na tahu vyber území, které sousedí s tvým (má žlutý okraj) – klepnutím do mapy nebo ze seznamu.'),
      h('li', {}, '🏳️ Volné území získáš správnou odpovědí. ⚔️ Cizí dobudeš, když odpovíš správně ty a obránce ne.'),
      h('li', {}, '💥 Kdo dobude cizí hlavní město, získá celou říši. Poškozené hlavní město jde opravit správnou odpovědí.'),
      h('li', {}, '⭐ Body: území 1, vlastní hlavní město +2, celá oblast (třeba Benelux) +2, hvězda +1 za tři správné odpovědi v řadě.'),
      h('li', {}, '💡 Polovička odebere dvě špatné odpovědi. 🔁 Co se nepovede, přijde za pár tahů znovu jako bonusová otázka.'));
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
    zapis(KLIC_HRA, null);
    this.obrazovka(h('h2', {}, '⚔️ Souboj o mapu'), h('p', {}, 'Připravuju mapu…'));
    try {
      const mapa = await this.nactiMapu(n.mapa);
      if (!this.aktivni) return;
      const hraci = [
        ...Array.from({ length: n.lidi }, (_, i) => ({ jmeno: (n.jmena[i] || '').trim() || `Hráč ${i + 1}`, pc: false, avatar: n.avatary[i] || AVATARY[i] })),
        ...Array.from({ length: n.pc }, (_, i) => ({ jmeno: n.pc > 1 ? `Počítač ${i + 1}` : 'Počítač', pc: true, avatar: '🤖' })),
      ].map((x, i) => ({ ...x, barva: BARVY_SOUBOJE[i], zivoty: 2, ven: false, i, ok: 0, celkem: 0, serie: 0, hvezdy: 0, zoliky: n.otazky === 'lehci' ? 3 : 2, statistika: {} }));
      // Kdo začíná, se losuje (test může zvolit).
      const zacinal = volby.zacinal ?? Math.floor(Math.random() * hraci.length);
      this.hra = {
        mapa: n.mapa, ...mapa, hraci, vlastnik: Object.fromEntries(mapa.uzemi.map((id) => [id, null])),
        kolo: 1, kol: DELKA[n.delka][1], naTahu: zacinal, zacinal, tah: 0, konec: false, faze: 'hlavni', lehci: n.otazky === 'lehci',
        obtiznost: n.obtiznost, tempo: n.tempo, predcitat: n.predcitat, polozene: [], pocty: {}, opakovat: [], chyby: [], posledniDruh: null,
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
      this.hra = { ...u, ...mapa };
      for (const l of [this.vrstva, `${this.vrstva}-obrys`]) this.map.setLayoutProperty(l, 'visibility', 'visible');
      this.zobrazPopiskyKraju(true);
      this.priletNaMapu();
      this.obarvi();
      this.zacniTah();
    } catch (e) {
      console.warn('souboj', e);
      zapis(KLIC_HRA, null);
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
        h('p', {}, 'Klepni na mapě na území se žlutým okrajem. Hlavní město má dva životy a dává dva body navíc.')),
      tip ? h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.nastavHlavni(p, tip) }, '🇨🇿 Chci Česko')) : null,
      h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.nastavHlavni(p, nahodne(povolena)) }, '🎲 Vyber za mě')));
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
    const { uzemi: ids, vlastnik } = this.hra;
    for (const id of ids) this.map.setFeatureState({ source: this.zdroj, id }, { souboj: vlastnik[id] ?? -1 });
    for (const z of this.znacky) z.remove();
    // Vnější prvek polohuje MapLibre (transform) – vzhled je až na vnitřním, jinak by se značky posouvaly.
    this.znacky = this.hra.hraci.filter((p) => !p.ven && p.hlavni).map((p) => new maplibregl.Marker({
      element: h('div', { class: 'souboj-hrad-obal', title: `Hlavní město – ${p.jmeno}` },
        h('div', { class: 'souboj-hrad', style: `--barva:${p.barva}` }, h('span', { 'aria-hidden': 'true' }, p.avatar || '🏰'), h('small', {}, '❤️'.repeat(p.zivoty)))),
    }).setLngLat(this.hra.body[p.hlavni]).addTo(this.map));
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
    this.pozdeji(() => z.remove(), 1800, true);
  }

  // Když je cíl mimo obrazovku, glóbus se k němu posune.
  ukazNaMape(id) {
    const bod = this.hra?.body[id];
    if (!bod) return;
    const p = this.map.project(bod);
    const r = this.map.getCanvas().getBoundingClientRect();
    if (p.x < 40 || p.y < 40 || p.x > r.width - 40 || p.y > r.height - 40) this.map.easeTo({ center: bod, offset: this.api.posun(), duration: 900 });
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
    const tlacitko = h('button', { type: 'button', class: 'tlacitko-sbalit', onclick: (e) => { e.stopPropagation(); this.prepniSbaleni(); } });
    const el = h('div', { class: 'kviz-hlava souboj-hlava', onclick: (e) => { if (!e.target.closest('button')) this.prepniSbaleni(); } },
      h('span', {}, `⚔️ ${this.mapa.nazev}`),
      h('span', { class: 'kviz-body' }, hra.faze === 'hlavni' ? 'Hlavní města' : `Kolo ${hra.kolo} z ${hra.kol}`),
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

  tabulka() {
    const hra = this.hra;
    return h('ol', { class: 'souboj-tabulka' }, ...hra.hraci.map((p) => {
      const regiony = this.regionyHrace(p);
      const presnost = p.celkem ? Math.round((100 * p.ok) / p.celkem) : null;
      return h('li', {
        class: `${p.i === hra.naTahu && !hra.konec && hra.faze === 'tah' ? 'na-tahu' : ''}${p.ven ? ' ven' : ''}`,
        title: `${p.jmeno}: ${this.uzemiHrace(p)} území${regiony.length ? `, celé oblasti: ${regiony.join(', ')}` : ''}${presnost != null ? `, správně ${presnost} %` : ''}`,
      },
      h('span', { class: 'souboj-tecka', style: `background:${p.barva}` }),
      h('span', { class: 'souboj-jmeno-text' }, `${p.avatar} ${p.jmeno}`),
      h('span', { class: 'souboj-zivoty', title: 'Životy hlavního města, hvězdy a celé oblasti' },
        p.ven ? '💥' : '❤️'.repeat(p.zivoty), p.hvezdy ? ` ⭐${p.hvezdy > 1 ? p.hvezdy : ''}` : '', regiony.length ? ` 🏆${regiony.length > 1 ? regiony.length : ''}` : ''),
      h('strong', {}, bodu(this.body(p))));
    }));
  }

  // ------------------------------------------------------------ tah
  moznosti(p) {
    const { uzemi: ids, sousede, vlastnik } = this.hra;
    const moje = ids.filter((id) => vlastnik[id] === p.i);
    const okoli = new Set(moje.flatMap((id) => sousede[id] || []).filter((id) => vlastnik[id] !== p.i));
    return okoli.size ? [...okoli] : ids.filter((id) => vlastnik[id] !== p.i);
  }

  zacniTah({ bezOpakovani = false } = {}) {
    const hra = this.hra;
    const p = hra.hraci[hra.naTahu];
    this.cil = null;
    this.utok = null;
    this.mapovaOtazka = null;
    this.zrusAuto();
    this.map.getSource('souboj-cary')?.setData({ type: 'FeatureCollection', features: [] });
    this.map.getSource('kviz-pomoc')?.setData({ type: 'FeatureCollection', features: [] });
    this.ulozHru();
    const moznosti = this.moznosti(p);
    if (!moznosti.length) return this.dalsiTah();
    this.obarvi();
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
      this.obrazovka(this.hlava(), this.pruh(), this.tabulka(),
        h('div', { class: 'souboj-tah', style: `--barva:${p.barva}` }, h('strong', {}, `🤖 ${p.jmeno} je na tahu`), h('p', {}, 'Přemýšlí, kam vyrazí…')));
      this.pozdeji(() => {
        const [id, akce] = this.vyberPc(p, moznosti);
        this.vyber(id, akce);
      }, 1000);
      return;
    }
    this.zvyrazni(moznosti);
    const serazene = [...moznosti].sort((a, b) => this.jmeno(a).localeCompare(this.jmeno(b), 'cs'));
    const oprava = hra.vlastnik[p.hlavni] === p.i && p.zivoty < 2;
    this.obrazovka(this.hlava(), this.pruh(), this.tabulka(),
      h('div', { class: 'souboj-tah', style: `--barva:${p.barva}` },
        h('strong', {}, `${p.avatar} Na tahu: ${p.jmeno}`),
        h('p', {}, 'Klepni na mapě na území se žlutým okrajem – nebo ho vyber tady:')),
      oprava ? h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-sekundarni souboj-oprava', onclick: () => this.vyber(p.hlavni, 'oprava') },
        '🏰 Opravit hlavní město (+1 ❤️)')) : null,
      h('div', { class: 'stitky souboj-moznosti' }, ...serazene.map((id) => {
        const v = hra.vlastnik[id];
        const souper = v != null ? hra.hraci[v] : null;
        return h('button', { type: 'button', class: 'stitek', onclick: () => this.vyber(id) },
          souper ? h('span', { class: 'souboj-tecka', style: `background:${souper.barva}` }) : null,
          `${souper ? (souper.hlavni === id ? '🏰 ' : '⚔️ ') : ''}${this.jmeno(id)}`);
      })));
    if (hra.predcitat) mluv(`Na tahu: ${p.jmeno}`);
  }

  // Počítač: opraví poškozené hlavní město, bere volná území (raději ta, která dokončí oblast), pak útočí –
  // nejraději na hlavní město s posledním životem a na toho, kdo vede.
  vyberPc(p, moznosti) {
    const hra = this.hra;
    const { vlastnik, hraci, regiony } = hra;
    if (vlastnik[p.hlavni] === p.i && p.zivoty < 2 && Math.random() < 0.6) return [p.hlavni, 'oprava'];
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
      const { kdo, odpovez } = this.mapovaOtazka;
      if (!kdo.pc) odpovez([e.lngLat.lng, e.lngLat.lat]);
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
            : `${this.jmeno(id)} nesousedí s tvým územím. Vyber území se žlutým okrajem.`;
      }
      zvuk('chyba');
      return;
    }
    if (hra.faze === 'hlavni') return this.nastavHlavni(naTahu, id);
    this.vyber(id);
  }

  vyber(id, akce = null) {
    const hra = this.hra;
    const p = hra.hraci[hra.naTahu];
    this.cil = id;
    this.zvyrazni([], id);
    const obrance = akce !== 'oprava' && hra.vlastnik[id] != null ? hra.hraci[hra.vlastnik[id]] : null;
    this.utok = { utocnik: p, obrance, id };
    if (akce !== 'oprava') this.cara(p, id);
    if (p.pc) this.ukazNaMape(id);
    this.otazka(p, akce === 'oprava' ? 'oprava' : obrance ? 'utok' : 'volne');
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

  async otazka(kdo, druh) {
    const hra = this.hra;
    const id = this.utok.id;
    const vynuceny = druh === 'opakovani' ? this.utok.opakovani.druh : this.staraChyba(id);
    let o = null;
    for (let pokus = 0; !o && pokus < 10; pokus++) o = await this.sestavOtazku(id, pokus < 2 ? vynuceny : null, druh === 'opakovani').catch(() => null);
    if (!this.aktivni || this.hra !== hra || this.utok?.id !== id) return;
    o ||= this.zalozniOtazka(id);
    o.klic = `${o.druh}|${id}|${o.moznosti?.[o.spravne] ?? o.nazev ?? ''}`;
    hra.polozene.push(o.klic);
    hra.pocty[o.druh] = (hra.pocty[o.druh] || 0) + 1;
    hra.posledniDruh = o.druh;
    this.otazkaTed = o; // i pro test v prohlížeči
    nastavSbaleni(this.panel, false);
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
    const tlacitka = h('div', { class: 'kviz-tlacitka' });
    let hotovo = false;
    let zolik = null;
    let volby = null;
    const vyhodnot = (ok, vybrana = null) => {
      if (hotovo) return;
      hotovo = true;
      this.mapovaOtazka = null;
      if (o.mapa) this.ukazMapovouOdpoved(o, vybrana, ok);
      else {
        [...volby.children].forEach((b, j) => {
          b.disabled = true;
          if (j === o.spravne) b.classList.add('ok');
          else if (j === vybrana) b.classList.add('spatne');
          if (o.vlajky) b.append(h('small', {}, o.moznosti[j]));
        });
      }
      zolik?.remove();
      this.zapisOdpoved(kdo, o, ok, druh);
      if (!kdo.pc) zvuk(ok ? 'ok' : 'chyba');
      const zajimavost = this.zajimavost(id, o);
      zprava.replaceChildren(
        h('p', {}, h('strong', { class: ok ? 'kviz-ok' : '' }, ok ? 'Správně! ' : kdo.pc ? 'Vedle. ' : 'Kdepak – nevadí, příště to dáš. '), o.vysvetleni),
        zajimavost ? h('p', { class: 'souboj-zajimavost' }, '💡 ', zajimavost) : null);
      this.vysledekOtazky(kdo, druh, ok, tlacitka);
    };
    volby = o.mapa ? h('div', { class: 'souboj-mapa-ukol' }, '👆 Klepni do mapy. ',
      h('button', { type: 'button', class: 'odkaz-tlacitko', disabled: kdo.pc || null, onclick: () => vyhodnot(false, null) }, 'Nevím – ukaž mi to'))
      : h('div', { class: `kviz-moznosti${o.vlajky ? ' souboj-vlajky' : ''}${o.moznosti.length === 2 ? ' dve' : ''}` }, ...o.moznosti.map((m, i) => h('button', {
        type: 'button', class: 'kviz-moznost', disabled: kdo.pc || null, onclick: () => vyhodnot(i === o.spravne, i),
      }, o.vlajky ? h('img', { class: 'vlajka', src: `data/vlajky/${o.vlajky[i]}.png`, alt: `vlajka ${i + 1}` }) : m)));
    // 💡 Polovička: odebere dvě (u tří možností jednu) špatné odpovědi.
    zolik = !kdo.pc && !o.mapa && o.moznosti.length > 2 && kdo.zoliky > 0 ? h('button', {
      type: 'button', class: 'tlacitko-sekundarni souboj-zolik', onclick: (e) => {
        kdo.zoliky -= 1;
        const spatne = zamichej([...volby.children].map((_, j) => j).filter((j) => j !== o.spravne)).slice(0, o.moznosti.length - 2);
        for (const j of spatne) { volby.children[j].disabled = true; volby.children[j].classList.add('vyrazeno'); }
        e.currentTarget.remove();
      },
    }, `💡 Polovička (zbývá ${kdo.zoliky})`) : null;
    this.obrazovka(this.hlava(), this.pruh(), this.tabulka(),
      h('div', { class: `souboj-tah${druh === 'obrana' && !kdo.pc ? ' souboj-poplach' : ''}`, style: `--barva:${kdo.barva}` }, h('strong', {}, nadpis),
        druh === 'obrana' ? h('p', {}, kdo.pc ? `${p.jmeno} odpovídá správně – teď se brání ${kdo.jmeno}.` : `${p.jmeno} odpovídá správně – teď se musíš ubránit ty!`) : null),
      h('h3', { class: 'souboj-otazka' }, h('span', { class: 'souboj-druh' }, NAZVY_DRUHU[o.druh] || ''), o.text, tlacitkoHlas(h, o.text)),
      volby, zolik ? h('div', { class: 'kviz-tlacitka' }, zolik) : null, zprava, tlacitka);
    if (druh === 'obrana' && !kdo.pc) zvuk('dilek');
    if (hra.predcitat && !kdo.pc) mluv(o.text);
    if (o.mapa && !kdo.pc) this.mapovaOtazka = { kdo, odpovez: (bod) => vyhodnot(vzdalenost(bod, o.cil) <= o.tolerance, bod) };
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
      }, 1400);
    }
  }

  // Odpověď na mapě: čára od klepnutí ke správnému místu.
  ukazMapovouOdpoved(o, bod, ok) {
    const features = [{ type: 'Feature', properties: { druh: 'cil' }, geometry: { type: 'Point', coordinates: o.cil } }];
    if (bod) {
      features.push({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [bod, o.cil] } });
      features.push({ type: 'Feature', properties: { druh: ok ? 'klik-ok' : 'klik' }, geometry: { type: 'Point', coordinates: bod } });
      o.vysvetleni = `${ok ? 'Trefa' : 'Vedle'} o ${cislo.format(Math.round(vzdalenost(bod, o.cil)))} km. ${o.vysvetleni}`;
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
      hra.chyby.push({ text: o.text, odpoved: o.mapa ? o.nazev : o.moznosti[o.spravne], vysvetleni: o.vysvetleni, druh: o.druh, kdo: kdo.jmeno });
      const vse = cti(KLIC_CHYBY, {});
      const seznam = (vse[hra.mapa] || []).filter((x) => x.id !== zaznam.id || x.druh !== zaznam.druh);
      seznam.push(zaznam);
      vse[hra.mapa] = seznam.slice(-30);
      zapis(KLIC_CHYBY, vse);
    } else if (druh === 'opakovani' || this.utok.opakovani) {
      const vse = cti(KLIC_CHYBY, {});
      vse[hra.mapa] = (vse[hra.mapa] || []).filter((x) => x.id !== zaznam.id || x.druh !== zaznam.druh);
      zapis(KLIC_CHYBY, vse);
    }
  }

  // Druh otázky, který se u tohohle území minule nepovedl (aby se vrátil v jiném tahu).
  staraChyba(id) {
    return (cti(KLIC_CHYBY, {})[this.hra.mapa] || []).find((x) => x.id === id)?.druh || null;
  }

  vysledekOtazky(kdo, druh, ok, tlacitka) {
    const hra = this.hra;
    const { utocnik, obrance, id } = this.utok;
    const hvezda = this.hvezda;
    this.hvezda = null;
    // Pokračuje se tlačítkem „Dál“; tahy počítače (když nikdo z lidí nemusí nic dělat) jdou samy dál.
    const dal = (text, akce = () => this.dalsiTah(), auto = kdo.pc && hra.tempo !== 'rucne') => {
      const tlacitko = h('button', { type: 'button', class: 'tlacitko-start souboj-dal', onclick: () => { this.zrusAuto(); akce(); } }, 'Dál ▶');
      const pauza = auto ? h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: (e) => { this.zrusAuto(); e.currentTarget.remove(); } }, '⏸ Počkat') : null;
      tlacitka.replaceChildren(h('p', { class: 'souboj-vysledek' }, text, hvezda ? h('span', { class: 'souboj-hvezda' }, ` ${hvezda}`) : null), tlacitko, pauza);
      tlacitko.focus({ preventScroll: true });
      this.obnovPrehled();
      if (auto) this.auto = setTimeout(() => { if (this.aktivni && tlacitko.isConnected) tlacitko.click(); }, 3800);
    };
    if (druh === 'opakovani') {
      if (ok) {
        kdo.hvezdy += 1;
        return dal('⭐ Výborně, už to víš! Hvězda navíc (+1 bod). Teď tvůj tah.', () => this.zacniTah({ bezOpakovani: true }));
      }
      return dal('Tohle se ještě vrátí. Teď tvůj tah.', () => this.zacniTah({ bezOpakovani: true }));
    }
    if (druh === 'oprava') {
      if (ok) {
        kdo.zivoty = Math.min(2, kdo.zivoty + 1);
        this.obarvi();
        return dal(`🏰 Hlavní město ${this.jmeno(id)} je opravené – má zase ${kdo.zivoty} životy.`);
      }
      return dal(`Oprava se nepovedla – hlavní město ${this.jmeno(id)} má pořád jen ${kdo.zivoty} život.`);
    }
    if (druh === 'volne') {
      if (ok) {
        hra.vlastnik[id] = utocnik.i;
        this.obarvi();
        this.pulz(id);
        const nova = this.regionyHrace(utocnik).filter((r) => hra.regiony[r].includes(id));
        return dal(`🎉 ${utocnik.jmeno} získává území ${this.jmeno(id)}!${nova.length ? ` 🏆 Celá oblast ${nova.join(', ')} (+2 body)!` : ''}`);
      }
      return dal(`Území ${this.jmeno(id)} zatím nikomu nepatří.`);
    }
    if (druh === 'utok') {
      if (!ok) return dal(`🛡️ Útok se nepovedl – území ${this.jmeno(id)} si drží ${obrance.jmeno}.`);
      // Útočník odpověděl správně – brání se obránce (jinou otázkou). Když se brání člověk, nečeká se automaticky.
      return dal(`${obrance.jmeno} se teď musí ubránit.`, () => this.otazka(obrance, 'obrana'), kdo.pc && obrance.pc && hra.tempo !== 'rucne');
    }
    // obrana
    if (ok) return dal(`🛡️ Ubráněno! Území ${this.jmeno(id)} si drží ${obrance.jmeno}.`);
    if (obrance.hlavni === id) {
      obrance.zivoty -= 1;
      if (obrance.zivoty > 0) {
        this.obarvi();
        this.pulz(id);
        return dal(`🏰 Hlavní město ${this.jmeno(id)} odolalo, ale zbývá mu jen ${obrance.zivoty} život! Dá se opravit správnou odpovědí.`);
      }
      // Hlavní město padlo: útočník získá všechna území poraženého.
      for (const x of hra.uzemi) if (hra.vlastnik[x] === obrance.i) hra.vlastnik[x] = utocnik.i;
      obrance.ven = true;
      this.obarvi();
      this.pulz(id);
      zvuk('vyhra');
      if (!utocnik.pc) oslava();
      return dal(`💥 Hlavní město ${this.jmeno(id)} padlo! ${utocnik.jmeno} získává celou říši – ${obrance.jmeno} vypadává ze hry.`);
    }
    hra.vlastnik[id] = utocnik.i;
    this.obarvi();
    this.pulz(id);
    return dal(`⚔️ ${utocnik.jmeno} získává území ${this.jmeno(id)}!`);
  }

  // Po odpovědi obnovit pruh a tabulku (body, hvězdy, oblasti).
  obnovPrehled() {
    this.panel.querySelector('.souboj-pruh')?.replaceWith(this.pruh());
    this.panel.querySelector('.souboj-tabulka')?.replaceWith(this.tabulka());
  }

  zrusAuto() {
    clearTimeout(this.auto);
    this.auto = null;
  }

  dalsiTah() {
    const hra = this.hra;
    this.cil = null;
    this.utok = null;
    this.mapovaOtazka = null;
    this.zrusAuto();
    this.map.getSource('kviz-pomoc')?.setData({ type: 'FeatureCollection', features: [] });
    hra.tah += 1;
    const veHre = hra.hraci.filter((p) => !p.ven);
    const vse = hra.uzemi.every((id) => hra.vlastnik[id] === veHre[0]?.i);
    if (veHre.length <= 1 || vse) return this.konec();
    // „Do rozdělení mapy“: konec tři kola poté, co nezbude volné území.
    if (hra.kol === DELKA.mapa[1] && !hra.konecPoKole && hra.uzemi.every((id) => hra.vlastnik[id] != null)) hra.konecPoKole = hra.kolo + 3;
    let dalsi = hra.naTahu;
    do {
      dalsi = (dalsi + 1) % hra.hraci.length;
      if (dalsi === hra.zacinal) hra.kolo += 1;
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
    zapis(KLIC_HRA, null);
    this.zrusAuto();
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
    if (poprve) {
      if (clovekVyhral) { oslava(); zvuk('vyhra'); }
      const lide = hra.hraci.filter((p) => !p.pc);
      this.api.onKonec?.({
        clovekVyhral, protiPocitaci: hra.hraci.some((p) => p.pc), mapa: hra.mapa,
        ok: lide.reduce((s, p) => s + p.ok, 0), celkem: lide.reduce((s, p) => s + p.celkem, 0),
      });
    }
    const medaile = ['🥇', '🥈', '🥉', '🎖️'];
    this.obrazovka(
      h('div', { class: 'kviz-hlava souboj-hlava' }, h('span', {}, `⚔️ Souboj o mapu · ${this.mapa.nazev}`)),
      h('h2', {}, text),
      this.pruh(),
      h('ol', { class: 'kviz-tabulka souboj-vysledky' }, ...poradi.map((p, i) => {
        const regiony = this.regionyHrace(p);
        return h('li', {},
          h('span', {}, `${vitezove.includes(p) ? '🥇' : medaile[Math.min(i, 3)]} `, h('span', { class: 'souboj-tecka', style: `background:${p.barva}` }), ` ${p.avatar} ${p.jmeno}`,
            h('small', {}, ` · ${this.uzemiHrace(p)} území${regiony.length ? ` · 🏆 ${regiony.join(', ')}` : ''}${p.hvezdy ? ` · ⭐ ${p.hvezdy}` : ''}${p.celkem ? ` · správně ${Math.round(100 * presnost(p))} %` : ''}`)),
          h('strong', {}, bodu(this.body(p))));
      })),
      this.shrnutiUceni(),
      h('div', { class: 'kviz-tlacitka' },
        h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.start() }, 'Hrát znovu'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.ukazNastaveni() }, 'Jiná mapa'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.zavri({ ulozit: false }) }, 'Konec')),
      this.coDal());
  }

  // Co si odnést: přehled podle druhů otázek a to, co se nepovedlo (se správnou odpovědí) + kartičky k zopakování.
  shrnutiUceni() {
    const hra = this.hra;
    const lide = hra.hraci.filter((p) => !p.pc && p.celkem);
    if (!lide.length) return null;
    const radkyDruhu = (p) => Object.entries(p.statistika).sort((a, b) => b[1][1] - a[1][1]).map(([druh, [ok, celkem]]) => h('span', {
      class: `souboj-druh-stat${ok === celkem ? ' vse' : ok / celkem < 0.5 ? ' slabe' : ''}`,
    }, `${NAZVY_DRUHU[druh] || druh} ${ok}/${celkem}`));
    return h('section', { class: 'souboj-shrnuti' },
      h('h3', {}, '📚 Co se dnes povedlo'),
      ...lide.map((p) => h('div', { class: 'souboj-druhy' }, lide.length > 1 ? h('strong', {}, `${p.avatar} ${p.jmeno}: `) : null, ...radkyDruhu(p))),
      hra.chyby.length ? h('details', { class: 'souboj-chyby' }, h('summary', {}, `🔁 Na tohle se ještě podívej (${hra.chyby.length})`),
        h('ul', {}, ...hra.chyby.map((c) => h('li', {}, h('span', {}, c.text), ' ', h('strong', {}, `→ ${c.odpoved}`))))) : null,
      hra.chyby.length ? h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.karticky(0) }, '🃏 Zkusit si to vybavit (kartičky)')) : null);
  }

  // Kartičky: nejdřív si zkusit vzpomenout, pak otočit – vybavování posiluje paměť víc než znovu číst.
  karticky(i) {
    const hra = this.hra;
    const c = hra.chyby[i];
    if (!c) return this.konec();
    const odpoved = h('div', { class: 'souboj-karticka-odpoved', hidden: true }, h('strong', {}, c.odpoved), h('p', {}, c.vysvetleni));
    const tlacitka = h('div', { class: 'kviz-tlacitka' });
    const otoc = h('button', {
      type: 'button', class: 'tlacitko-start', onclick: () => {
        odpoved.hidden = false;
        otoc.remove();
        tlacitka.append(
          h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.karticky(i + 1) }, '✓ Vím'),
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
  }

  coDal() {
    const m = this.mapa;
    const polozky = [
      this.api.lekce ? ['🏫', `Lekce: ${m.lekce[1]}`, () => { this.zavri({ ulozit: false }); this.api.lekce(m.lekce[0]); }] : null,
      this.api.kviz ? ['🎯', `Kvíz: ${m.cesko ? 'kraje Česka' : `státy – ${m.nazev}`}`, () => { this.zavri({ ulozit: false }); this.api.kviz(...m.kviz); }] : null,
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
    for (const z of this.znacky) z.remove();
    this.znacky = [];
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
    this.hra = null;
    this.cil = null;
    this.utok = null;
    this.mapovaOtazka = null;
    this.otazkaTed = null;
  }

  // ------------------------------------------------------------ otázky
  // Zajímavost po odpovědi (zvědavost pomáhá zapamatovat si i to okolo): srovnání s Českem, vlajka, jídlo, pozdrav.
  zajimavost(id, o) {
    if (this.mapa.cesko) {
      const k = this.cz?.kraje[id];
      if (!k?.obyvatel || id === 'CZ-10') return null;
      const praha = this.cz.kraje['CZ-10'];
      return `${k.name} je ${kolikrat(k.rozloha / praha.rozloha)}× větší než Praha, ale žije v něm ${k.obyvatel > praha.obyvatel ? 'víc' : 'míň'} lidí (${cislo.format(Math.round(k.obyvatel / 1000) * 1000)}).`;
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
    if (pozdrav && o.druh !== 'pozdrav') moznosti.push(`Pozdraví tě tam: „${pozdrav.text}“${pozdrav.prepis ? ` (čti ${pozdrav.prepis})` : ''}.`);
    const jidlo = this.jidla?.get(id);
    if (jidlo && o.druh !== 'jidlo') moznosti.push(`Typické jídlo: ${jidlo.ikona} ${jidlo.n}.`);
    return moznosti.length ? nahodne(moznosti) : null;
  }

  // Druhy otázek se střídají: nejméně použitý (žádný dvakrát po sobě), náhodně mezi rovnými.
  vyberDruh(dostupne) {
    const hra = this.hra;
    const volne = dostupne.filter((d) => d !== hra.posledniDruh);
    const z = volne.length ? volne : dostupne;
    const min = Math.min(...z.map((d) => hra.pocty[d] || 0));
    return nahodne(z.filter((d) => (hra.pocty[d] || 0) <= min + 1));
  }

  async sestavOtazku(id, vynuceny = null, opakovani = false) {
    if (!this.jidla && !this.mapa.cesko) {
      const j = await this.api.data('jidla.json').catch(() => null);
      this.jidla = new Map((j?.features || []).map((f) => [f.properties.id, f.properties]));
    }
    const o = this.mapa.cesko ? await this.otazkaKraje(id, vynuceny) : await this.otazkaStatu(id, vynuceny);
    if (!o) return null;
    // Stejná otázka se v jedné hře neopakuje (kromě opakování toho, co nevyšlo).
    const klic = `${o.druh}|${id}|${o.moznosti?.[o.spravne] ?? o.nazev ?? ''}`;
    if (!opakovani && this.hra.polozene.includes(klic)) return null;
    // Lehčí otázky: tři možnosti místo čtyř.
    if (this.hra.lehci && o.moznosti?.length === 4 && !o.pevne) {
      const spatna = o.moznosti.map((_, i) => i).filter((i) => i !== o.spravne);
      const pryc = nahodne(spatna);
      const spravna = o.moznosti[o.spravne];
      o.moznosti = o.moznosti.filter((_, i) => i !== pryc);
      if (o.vlajky) o.vlajky = o.vlajky.filter((_, i) => i !== pryc);
      o.spravne = o.moznosti.indexOf(spravna);
    }
    return o;
  }

  async otazkaStatu(id, vynuceny) {
    const info = this.api.info();
    const s = info[id];
    const vMape = this.hra.uzemi.filter((x) => x !== id && info[x]?.stat);
    const svet = Object.keys(info).filter((x) => x !== id && info[x]?.stat && info[x].kont === s.kont);
    const kandidati = (fn) => {
      const z = vMape.map(fn).filter(Boolean);
      return z.length >= 6 ? z : [...z, ...svet.map(fn).filter(Boolean)];
    };
    const vse = ['mesto', 'vlajka', 'soused', 'velikost', 'lidi', 'jazyk', 'mena', 'hora', 'pocet', 'jidlo', 'pozdrav', 'unesco', 'anglicky', 'spolecne', 'cesko', 'mapa'];
    if (this.hra.mapa === 'svet') vse.push('svetadil');
    const dostupne = vse.filter((d) => !(this.hra.lehci && TEZKE.includes(d)) && !(d === 'cesko' && id === 'CZE'));
    const druh = vynuceny && dostupne.includes(vynuceny) ? vynuceny : this.vyberDruh(dostupne);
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
      const hodnota = (x) => (klic === 'rozloha' ? `${cislo.format(Math.round(x.rozloha))} km²` : `${cislo1.format(Math.round(x.obyvatel / 100000) / 10)} mil. lidí`);
      const moznosti = zamichej([jm, t.name]);
      return {
        druh, pevne: true, moznosti, spravne: moznosti.indexOf(vetsi),
        text: druh === 'velikost' ? `Který stát je větší – ${moznosti[0]}, nebo ${moznosti[1]}?` : `Kde žije víc lidí – ${moznosti[0]}, nebo ${moznosti[1]}?`,
        vysvetleni: `${jm}: ${hodnota(s)}, ${t.name}: ${hodnota(t)}. (Česko: ${klic === 'rozloha' ? '78 871 km²' : '10,9 mil. lidí'}.)`,
      };
    }
    if (druh === 'jazyk' && s.jazyky?.[0]) {
      return sestav(druh, `Kterým jazykem se hlavně mluví ve státě ${jm}?`, s.jazyky[0], jine(s.jazyky[0], kandidati((x) => info[x].jazyky?.[0]), s.jazyky),
        `Ve státě ${jm} se mluví hlavně jazykem ${s.jazyky[0]}.`);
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
        vysvetleni: `Ve státě ${jm} žije asi ${cislo1.format(Math.round(s.obyvatel / 100000) / 10)} milionu lidí – v Česku asi 10,9 milionu.`,
      };
    }
    if (druh === 'cesko' && s.rozloha) {
      const r = s.rozloha / CESKO.rozloha;
      const k = r < 0.8 ? 0 : r < 2 ? 1 : r < 10 ? 2 : 3;
      return {
        druh, pevne: true, text: `Jak velký je stát ${jm} proti Česku?`, moznosti: VELIKOST_CESKO, spravne: k,
        vysvetleni: `${jm} má ${cislo.format(Math.round(s.rozloha))} km², Česko 78 871 km² – to je ${r >= 1 ? `asi ${kolikrat(r)}× víc` : `asi ${kolikrat(1 / r)}× míň`}.`,
      };
    }
    if (druh === 'jidlo') {
      const j = this.jidla?.get(id);
      if (!j) return null;
      const spatne = jine(j.n, kandidati((x) => (j.jinde?.includes(x) ? null : this.jidla.get(x)?.n)));
      return sestav(druh, `Které jídlo je typické pro stát ${jm}?`, j.n, spatne, `${j.ikona} ${j.n} – ${j.popis}.`);
    }
    if (druh === 'pozdrav') {
      const p = pozdravStatu(s);
      if (!p) return null;
      const text = (x) => { const q = pozdravStatu(info[x]); return q && q.jazyk !== p.jazyk ? `${q.text}${q.prepis ? ` (${q.prepis})` : ''}` : null; };
      const spravny = `${p.text}${p.prepis ? ` (${p.prepis})` : ''}`;
      return sestav(druh, `Jak tě pozdraví ve státě ${jm}?`, spravny, jine(spravny, kandidati(text)), `Ve státě ${jm} se zdraví „${p.text}“${p.prepis ? ` – čti ${p.prepis}` : ''}.`);
    }
    if (druh === 'unesco') {
      const u = await this.api.data('unesco.json').catch(() => null);
      const pamatky = (u?.features || []).map((f) => f.properties).filter((x) => x.cesky && x.name.length <= 50);
      const tady = pamatky.filter((x) => x.stat === id);
      if (!tady.length) return null;
      const pam = nahodne(tady);
      const jinde = pamatky.filter((x) => x.stat !== id && vMape.includes(x.stat)).map((x) => x.name);
      return sestav(druh, `Která památka UNESCO je ve státě ${jm}?`, pam.name, jine(pam.name, jinde, tady.map((x) => x.name)),
        `${pam.name} – ${jm}. Památek UNESCO tu je ${tady.length}.`);
    }
    if (druh === 'anglicky' && s.en && s.en !== jm) {
      return sestav(druh, `Jak se řekne anglicky ${jm}?`, s.en, jine(s.en, kandidati((x) => info[x].en)), `${jm} se anglicky řekne ${s.en}.`);
    }
    if (druh === 'svetadil') {
      const spravne = SVETADILY[s.kont];
      if (!spravne) return null;
      return sestav(druh, `Na kterém světadílu leží ${jm}?`, spravne, jine(spravne, Object.values(SVETADILY)), `${jm} leží ${spravne}.`);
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
      const vlastnosti = [
        ['mluví se tam stejným jazykem', s.jazyky?.[0] && s.jazyky[0] === t.jazyky?.[0], `obě mají hlavní jazyk ${s.jazyky?.[0]}`],
        ['platí se tam stejnou měnou', s.meny?.[0] && s.meny[0] === t.meny?.[0], `obě platí měnou ${s.meny?.[0]}`],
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

  async otazkaKraje(id, vynuceny) {
    await this.pripravCesko();
    const { kraje, mesta, hrady } = this.cz;
    const k = kraje[id];
    const jm = k.name;
    const ostatni = Object.keys(kraje).filter((x) => x !== id);
    const vse = ['mesto', 'spz', 'obec', 'hrad', 'soused', 'velikost', 'lidi', 'pocet', 'mapa'].filter((d) => !(d === 'mesto' && id === 'CZ-10'));
    const druh = vynuceny && vse.includes(vynuceny) ? vynuceny : this.vyberDruh(vse);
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
      const m = mesta.find((x) => x.kraj === id && x.name === k.mesto);
      if (!m) return null;
      return {
        druh, mapa: true, text: `Klepni do mapy, kde leží krajské město ${k.mesto} (${jm}).`, cil: m.bod, tolerance: 22, nazev: k.mesto,
        vysvetleni: `${k.mesto} je krajské město: ${jm}.`,
      };
    }
    return null;
  }

  // Když by se žádná otázka nepovedla sestavit (chybějící data), hra se nesmí zaseknout.
  zalozniOtazka(id) {
    if (this.mapa.cesko) {
      const ostatni = Object.keys(SPZ).filter((x) => x !== id).map((x) => SPZ[x]);
      return sestav('spz', `Jaké písmeno má ${this.jmeno(id)} na poznávací značce aut?`, SPZ[id], jine(SPZ[id], ostatni), `${this.jmeno(id)}: auta tu mají na značce písmeno ${SPZ[id]}.`);
    }
    const s = this.api.info()[id];
    const spravne = SVETADILY[s?.kont] || 'v Evropě';
    return sestav('svetadil', `Na kterém světadílu leží ${this.jmeno(id)}?`, spravne, jine(spravne, Object.values(SVETADILY)), `${this.jmeno(id)} leží ${spravne}.`);
  }
}
