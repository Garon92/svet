// ⚔️ Souboj o mapu – hra o území na glóbu: kdo správně odpoví, získá kraj nebo stát.
// Proti počítači nebo 2–4 hráči na jednom zařízení. Pravidla:
//   • každý začíná v hlavním městě 🏰 (má dva životy),
//   • na tahu vybere území, které sousedí s jeho územím,
//   • volné území získá správnou odpovědí,
//   • cizí území dobude, když odpoví správně on a obránce ne (u hlavního města ubere život),
//   • kdo dobude cizí hlavní město, získá všechna území poraženého,
//   • po posledním kole vyhrává ten, kdo má nejvíc bodů (území 1 bod, vlastní hlavní město 3 body).
// Otázky jsou vždy o vybraném území (hlavní město, vlajka, sousedé, jazyk, měna, hory, krajské město, SPZ…).
import * as maplibregl from './vendor/maplibre-gl/maplibre-gl.mjs';
import { h } from './dom.js?v=221666aa';
import { tlacitkoHlas } from './hlas.js?v=221666aa';
import { oslava, zvuk } from './efekty.js?v=221666aa';

export const MAPY_SOUBOJE = {
  cesko: { nazev: 'Kraje Česka', ikona: '🇨🇿', oblast: '08_Cesko', cesko: true },
  evropa: { nazev: 'Evropa', ikona: '🏰', oblast: '01_Evropa' },
  afrika: { nazev: 'Afrika', ikona: '🦁', oblast: '02_Afrika' },
  asie: { nazev: 'Asie', ikona: '🐼', oblast: '03_Asie' },
  amerika: { nazev: 'Amerika', ikona: '🦅', pohled: { center: [-78, 12], zoom: 1.45 } },
  oceanie: { nazev: 'Austrálie a Oceánie', ikona: '🦘', oblast: '06_Australie_a_Oceanie', max: 2 },
  svet: { nazev: 'Celý svět', ikona: '🌍', oblast: '07_Cely_svet' },
};
export const BARVY_SOUBOJE = ['#e5484d', '#3e8ef7', '#30a46c', '#f5a524'];
const DELKA = { kratka: ['Krátká', 8], stredni: ['Střední', 12], dlouha: ['Dlouhá', 18] };
const OBTIZNOST = { lehky: ['Lehký', 0.55], chytry: ['Chytrý', 0.8] };
// Písmeno kraje na poznávací značce aut.
const SPZ = {
  'CZ-10': 'A', 'CZ-20': 'S', 'CZ-31': 'C', 'CZ-32': 'P', 'CZ-41': 'K', 'CZ-42': 'U', 'CZ-51': 'L',
  'CZ-52': 'H', 'CZ-53': 'E', 'CZ-63': 'J', 'CZ-64': 'B', 'CZ-71': 'M', 'CZ-72': 'Z', 'CZ-80': 'T',
};
const LIDI = ['méně než 1 milion', '1 až 10 milionů', '10 až 50 milionů', 'víc než 50 milionů'];
const SVETADILY = { evropa: 'v Evropě', asie: 'v Asii', afrika: 'v Africe', severni_amerika: 'v Severní Americe', jizni_amerika: 'v Jižní Americe', oceanie: 'v Austrálii a Oceánii' };
const KLIC = 'globus-souboj';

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
const bodu = (n) => `${n} ${n === 1 ? 'bod' : n >= 2 && n <= 4 ? 'body' : 'bodů'}`;
const uzemi = (n) => `${n} ${n === 1 ? 'území' : 'území'}`;
function vzdalenost(a, b) {
  const r = Math.PI / 180;
  const x = Math.sin(((b[1] - a[1]) * r) / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(((b[0] - a[0]) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
}
function nacti() {
  try { return JSON.parse(localStorage.getItem(KLIC) || '{}'); } catch { return {}; }
}

// Tři jiné hodnoty (bez správné a bez duplicit) – na špatné možnosti.
function tri(spravna, kandidati, zakazane = []) {
  const vyber = [];
  for (const k of zamichej(kandidati)) {
    if (k == null || k === spravna || zakazane.includes(k) || vyber.includes(k)) continue;
    vyber.push(k);
    if (vyber.length === 3) break;
  }
  return vyber.length === 3 ? vyber : null;
}
function sestav(text, spravna, spatne, vysvetleni, navic = {}) {
  if (!spatne) return null;
  const moznosti = zamichej([spravna, ...spatne]);
  return { text, moznosti, spravne: moznosti.indexOf(spravna), vysvetleni, ...navic };
}

export class Souboj {
  /**
   * @param {object} api – map, info() → údaje o státech, data(soubor), cesko() → data Česka, oblasti, zoomCeleZeme(),
   *   zoomProSirku(zoom, lat), posun(), zapni(cesko) / vypni() – mapa bez rušivých popisků, onKonec(vysledek)
   */
  constructor(api) {
    this.api = api;
    this.map = api.map;
    this.panel = document.getElementById('souboj');
    this.aktivni = false;
    this.casovace = [];
    this.znacky = [];
    this.nastaveni = { mapa: 'evropa', lidi: 1, pc: 1, obtiznost: 'lehky', delka: 'stredni', jmena: [], ...nacti() };
    if (!MAPY_SOUBOJE[this.nastaveni.mapa]) this.nastaveni.mapa = 'evropa';
  }

  uloz() {
    try { localStorage.setItem(KLIC, JSON.stringify(this.nastaveni)); } catch { /* soukromé okno */ }
  }

  get mapa() { return MAPY_SOUBOJE[this.nastaveni.mapa]; }
  get zdroj() { return this.mapa.cesko ? 'cz-kraje' : 'staty'; }
  get vrstva() { return this.mapa.cesko ? 'souboj-kraje' : 'souboj-staty'; }

  // ------------------------------------------------------------ otevření a nastavení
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

  zavri() {
    if (!this.aktivni) return;
    this.uklidHru();
    this.aktivni = false;
    this.panel.hidden = true;
    document.body.classList.remove('souboj-otevreny');
    for (const l of ['souboj-staty', 'souboj-staty-obrys', 'souboj-kraje', 'souboj-kraje-obrys']) {
      if (this.map.getLayer(l)) this.map.setLayoutProperty(l, 'visibility', 'none');
    }
    this.api.vypni();
  }

  obrazovka(...obsah) {
    this.panel.replaceChildren(
      h('button', { type: 'button', class: 'zavrit', 'aria-label': 'Ukončit souboj', onclick: () => this.chceUkoncit() }, '×'),
      ...obsah.filter(Boolean));
  }

  // Křížek během hry se nejdřív zeptá (rozehraná hra by se jinak ztratila jedním klepnutím).
  chceUkoncit() {
    if (!this.hra || this.hra.konec) return this.zavri();
    const box = this.panel.querySelector('.souboj-ukoncit');
    if (box) return box.remove();
    this.panel.querySelector('.zavrit').after(h('div', { class: 'souboj-ukoncit' },
      h('p', {}, 'Ukončit rozehranou hru?'),
      h('div', { class: 'kviz-tlacitka' },
        h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.zavri() }, 'Ano, ukončit'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: (e) => e.currentTarget.closest('.souboj-ukoncit').remove() }, 'Hrát dál'))));
  }

  priletNaMapu() {
    const m = this.mapa;
    // Česko podle rámečku (s ohledem na panel – na telefonu je dole), světadíly podle přehledu oblasti.
    if (m.cesko && this.api.priletNaRamecek) return this.api.priletNaRamecek([12.09, 48.55, 18.86, 51.06], 7.4);
    const o = m.pohled || this.api.oblasti[m.oblast];
    const zoom = m.pohled ? o.zoom : this.api.zoomCeleZeme() + (o.zoom - 1.4);
    this.map.flyTo({ center: o.center, zoom: this.api.zoomProSirku ? this.api.zoomProSirku(zoom, o.center[1]) : zoom, pitch: 0, bearing: 0, offset: this.api.posun(), duration: 1500 });
  }

  ukazNastaveni() {
    const n = this.nastaveni;
    const max = this.mapa.max || 4;
    // Lidí aspoň 1, celkem 2 až `max` účastníků.
    n.lidi = Math.max(1, Math.min(max, n.lidi));
    n.pc = Math.max(n.lidi === 1 ? 1 : 0, Math.min(max - n.lidi, n.pc));
    const volby = (nazev, moznosti, hodnota, zmena) => h('div', { class: 'souboj-volba' }, h('p', { class: 'nadtitul' }, nazev),
      h('div', { class: 'kviz-volby', role: 'radiogroup', 'aria-label': nazev }, ...moznosti.map(([k, text, zakazano]) => h('button', {
        type: 'button', class: 'kviz-volba', role: 'radio', 'aria-checked': String(String(k) === String(hodnota)), disabled: zakazano || null,
        onclick: () => { zmena(k); this.uloz(); this.ukazNastaveni(); },
      }, text))));
    const jmena = Array.from({ length: n.lidi }, (_, i) => h('label', { class: 'souboj-jmeno' },
      h('span', { class: 'souboj-tecka', style: `background:${BARVY_SOUBOJE[i]}` }),
      h('input', {
        type: 'text', maxlength: '16', placeholder: `Hráč ${i + 1}`, value: n.jmena[i] || '', 'aria-label': `Jméno hráče ${i + 1}`,
        oninput: (e) => { n.jmena[i] = e.target.value; this.uloz(); },
      })));
    this.obrazovka(
      h('p', { class: 'nadtitul' }, 'Hra o území'),
      h('h2', {}, '⚔️ Souboj o mapu'),
      h('p', { class: 'souboj-pravidla' }, 'Každý začíná v hlavním městě 🏰. Na tahu vyber území, které sousedí s tvým. Volné získáš správnou odpovědí, '
        + 'cizí dobudeš, když odpovíš správně ty a obránce ne. Kdo dobude cizí hlavní město, získá všechna jeho území.'),
      volby('Mapa', Object.entries(MAPY_SOUBOJE).map(([k, m]) => [k, `${m.ikona} ${m.nazev}`]), n.mapa, (k) => { n.mapa = k; this.priletNaMapu(); }),
      volby('Hráči na tomhle zařízení', [1, 2, 3, 4].map((k) => [k, String(k), k > max]), n.lidi, (k) => { n.lidi = k; }),
      volby('Počítač jako soupeř', [0, 1, 2, 3].map((k) => [k, k ? `${k}×` : 'bez počítače', (n.lidi === 1 && k === 0) || n.lidi + k > max]), n.pc, (k) => { n.pc = k; }),
      h('div', { class: 'souboj-jmena' }, ...jmena),
      n.pc ? volby('Počítač hraje', Object.entries(OBTIZNOST).map(([k, [t]]) => [k, t]), n.obtiznost, (k) => { n.obtiznost = k; }) : null,
      volby('Délka hry', Object.entries(DELKA).map(([k, [t, kol]]) => [k, `${t} (${kol} kol)`]), n.delka, (k) => { n.delka = k; }),
      this.mapa.max ? h('p', { class: 'poznamka' }, `Mapa ${this.mapa.nazev} je malá – hrají na ní nejvýš ${this.mapa.max}.`) : null,
      h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.start() }, 'Začít souboj')));
    this.priletNaMapu();
  }

  // ------------------------------------------------------------ hra
  async start() {
    const n = this.nastaveni;
    this.uklidHru();
    this.obrazovka(h('h2', {}, '⚔️ Souboj o mapu'), h('p', {}, 'Připravuju mapu…'));
    try {
      const [d] = await Promise.all([this.api.data('souboj.json'), this.mapa.cesko ? this.pripravCesko() : null]);
      const m = d.mapy[n.mapa];
      if (!this.aktivni) return;
      const hraci = [
        ...Array.from({ length: n.lidi }, (_, i) => ({ jmeno: (n.jmena[i] || '').trim() || `Hráč ${i + 1}`, pc: false })),
        ...Array.from({ length: n.pc }, (_, i) => ({ jmeno: n.pc > 1 ? `Počítač ${i + 1}` : 'Počítač', pc: true })),
      ].map((x, i) => ({ ...x, barva: BARVY_SOUBOJE[i], zivoty: 2, ven: false, i }));
      this.hra = {
        uzemi: m.uzemi, sousede: m.sousede, body: m.body, hraci, vlastnik: Object.fromEntries(m.uzemi.map((id) => [id, null])),
        kolo: 1, kol: DELKA[n.delka][1], naTahu: 0, konec: false, presnost: OBTIZNOST[n.obtiznost][1], posledni: [],
      };
      this.rozdelHlavniMesta();
      for (const l of [this.vrstva, `${this.vrstva}-obrys`]) this.map.setLayoutProperty(l, 'visibility', 'visible');
      this.obarvi();
      this.priletNaMapu();
      this.zacniTah();
    } catch (e) {
      console.warn('souboj', e);
      this.obrazovka(h('h2', {}, '⚔️ Souboj o mapu'), h('p', {}, 'Mapu se nepodařilo načíst – zkontroluj připojení k internetu.'),
        h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.ukazNastaveni() }, 'Zpět')));
    }
  }

  async pripravCesko() {
    const [cz, hrady] = await Promise.all([this.api.cesko(), this.api.data('hrady.json')]);
    this.cz = {
      kraje: Object.fromEntries(cz.kraje.features.map((f) => [f.properties.id, f.properties])),
      mesta: cz.mesta.features.map((f) => f.properties).filter((p) => p.kraj),
      // Známé hrady a zámky (seznam je seřazený podle toho, jak moc jsou známé).
      hrady: hrady.features.slice(0, 160).map((f) => f.properties).filter((p) => p.kraj),
    };
  }

  // Hlavní města co nejdál od sebe: první náhodně, každé další tam, kde je nejdál od ostatních.
  rozdelHlavniMesta() {
    const { hraci, uzemi: ids, body } = this.hra;
    const vybrana = [];
    for (const hrac of hraci) {
      let id;
      if (!vybrana.length) id = nahodne(ids);
      else {
        const zbyva = ids.filter((x) => !vybrana.includes(x));
        id = zbyva.map((x) => [x, Math.min(...vybrana.map((y) => vzdalenost(body[x], body[y])))])
          .sort((a, b) => b[1] - a[1]).slice(0, 3).map(([x]) => x)[Math.floor(Math.random() * 2)] || zbyva[0];
      }
      vybrana.push(id);
      hrac.hlavni = id;
      this.hra.vlastnik[id] = hrac.i;
    }
  }

  jmeno(id) {
    if (this.mapa.cesko) return this.cz?.kraje[id]?.name || id;
    return this.api.info()[id]?.name || id;
  }

  // Barvy území na mapě a značky hlavních měst.
  obarvi() {
    const { uzemi: ids, vlastnik } = this.hra;
    for (const id of ids) this.map.setFeatureState({ source: this.zdroj, id }, { souboj: vlastnik[id] ?? -1 });
    for (const z of this.znacky) z.remove();
    // Vnější prvek polohuje MapLibre (transform) – vzhled je až na vnitřním, jinak by se značky posouvaly.
    this.znacky = this.hra.hraci.filter((p) => !p.ven).map((p) => new maplibregl.Marker({
      element: h('div', { class: 'souboj-hrad-obal', title: `Hlavní město – ${p.jmeno}` },
        h('div', { class: 'souboj-hrad', style: `--barva:${p.barva}` }, h('span', { 'aria-hidden': 'true' }, '🏰'), h('small', {}, '❤️'.repeat(p.zivoty)))),
    }).setLngLat(this.hra.body[p.hlavni]).addTo(this.map));
  }

  zvyrazni(ids = [], cil = null) {
    for (const id of this.hra.uzemi) this.map.setFeatureState({ source: this.zdroj, id }, { moznost: ids.includes(id), cil: id === cil });
  }

  body(p) {
    if (p.ven) return 0;
    const pocet = this.hra.uzemi.filter((id) => this.hra.vlastnik[id] === p.i).length;
    return pocet + (this.hra.vlastnik[p.hlavni] === p.i ? 2 : 0);
  }

  // Kam může hráč táhnout: území sousedící s jeho územím, které ještě nemá (když žádné není, tak kamkoli).
  moznosti(p) {
    const { uzemi: ids, sousede, vlastnik } = this.hra;
    const moje = ids.filter((id) => vlastnik[id] === p.i);
    const okoli = new Set(moje.flatMap((id) => sousede[id] || []).filter((id) => vlastnik[id] !== p.i));
    return okoli.size ? [...okoli] : ids.filter((id) => vlastnik[id] !== p.i);
  }

  tabulka() {
    const hraci = this.hra.hraci;
    return h('ol', { class: 'souboj-tabulka' }, ...hraci.map((p) => h('li', {
      class: `${p.i === this.hra.naTahu && !this.hra.konec ? 'na-tahu' : ''}${p.ven ? ' ven' : ''}`,
    },
    h('span', { class: 'souboj-tecka', style: `background:${p.barva}` }),
    h('span', { class: 'souboj-jmeno-text' }, p.pc ? `🤖 ${p.jmeno}` : p.jmeno),
    h('span', { class: 'souboj-zivoty', title: 'Životy hlavního města' }, p.ven ? '💥' : '❤️'.repeat(p.zivoty)),
    h('strong', {}, bodu(this.body(p))))));
  }

  hlava() {
    return h('div', { class: 'kviz-hlava' }, h('span', {}, `⚔️ ${this.mapa.nazev}`), h('span', { class: 'kviz-body' }, `Kolo ${this.hra.kolo} z ${this.hra.kol}`));
  }

  zacniTah() {
    const hra = this.hra;
    const p = hra.hraci[hra.naTahu];
    this.cil = null;
    const moznosti = this.moznosti(p);
    if (!moznosti.length) return this.dalsiTah();
    this.obarvi();
    if (p.pc) {
      this.zvyrazni([]);
      this.obrazovka(this.hlava(), this.tabulka(),
        h('div', { class: 'souboj-tah', style: `--barva:${p.barva}` }, h('strong', {}, `🤖 ${p.jmeno} je na tahu`), h('p', {}, 'Přemýšlí, kam vyrazí…')));
      this.pozdeji(() => this.vyber(this.vyberPc(p, moznosti)), 1100);
      return;
    }
    this.zvyrazni(moznosti);
    const serazene = [...moznosti].sort((a, b) => this.jmeno(a).localeCompare(this.jmeno(b), 'cs'));
    this.obrazovka(this.hlava(), this.tabulka(),
      h('div', { class: 'souboj-tah', style: `--barva:${p.barva}` },
        h('strong', {}, `Na tahu: ${p.jmeno}`),
        h('p', {}, 'Klepni na mapě na území se žlutým okrajem – nebo vyber tady:')),
      h('div', { class: 'stitky souboj-moznosti' }, ...serazene.map((id) => {
        const v = hra.vlastnik[id];
        return h('button', { type: 'button', class: 'stitek', onclick: () => this.vyber(id) },
          v != null ? h('span', { class: 'souboj-tecka', style: `background:${hra.hraci[v].barva}` }) : null,
          `${v != null ? '⚔️ ' : ''}${this.jmeno(id)}`);
      })));
  }

  // Počítač: nejdřív volná území, pak útok – raději na slabšího soupeře a na hlavní město, když už má jen jeden život.
  vyberPc(p, moznosti) {
    const { vlastnik, hraci } = this.hra;
    const volna = moznosti.filter((id) => vlastnik[id] == null);
    if (volna.length) return nahodne(volna);
    const skore = (id) => {
      const souper = hraci[vlastnik[id]];
      const hlavni = souper.hlavni === id;
      return (hlavni ? (souper.zivoty === 1 ? 3 : -1) : 1) + Math.random() * 1.5 - this.body(souper) / 40;
    };
    return [...moznosti].sort((a, b) => skore(b) - skore(a))[0];
  }

  // Kliknutí do mapy (app.js) – vybere území, když je na tahu člověk.
  klik(e) {
    const hra = this.hra;
    if (!hra || hra.konec || this.cil || hra.hraci[hra.naTahu].pc) return;
    const b = matchMedia('(pointer: coarse)').matches ? 10 : 4;
    const presne = this.map.queryRenderedFeatures(e.point, { layers: [this.vrstva] });
    const okoli = presne.length ? presne : this.map.queryRenderedFeatures([[e.point.x - b, e.point.y - b], [e.point.x + b, e.point.y + b]], { layers: [this.vrstva] });
    const id = okoli.map((f) => f.id ?? f.properties.id).find((x) => x in hra.vlastnik);
    if (!id) return;
    const moznosti = this.moznosti(hra.hraci[hra.naTahu]);
    if (!moznosti.includes(id)) {
      const tah = this.panel.querySelector('.souboj-tah p');
      if (tah) tah.textContent = hra.vlastnik[id] === hra.naTahu ? `${this.jmeno(id)} už patří tobě. Vyber území se žlutým okrajem.` : `${this.jmeno(id)} nesousedí s tvým územím. Vyber území se žlutým okrajem.`;
      zvuk('chyba');
      return;
    }
    this.vyber(id);
  }

  vyber(id) {
    const hra = this.hra;
    const p = hra.hraci[hra.naTahu];
    this.cil = id;
    this.zvyrazni([], id);
    const obrance = hra.vlastnik[id] != null ? hra.hraci[hra.vlastnik[id]] : null;
    this.utok = { utocnik: p, obrance, id };
    this.otazka(p, obrance ? 'utok' : 'volne');
  }

  // ------------------------------------------------------------ otázky
  async otazka(kdo, druh) {
    const id = this.utok.id;
    let o = null;
    for (let pokus = 0; !o && pokus < 8; pokus++) o = await this.sestavOtazku(id).catch(() => null);
    if (!this.aktivni || this.utok?.id !== id) return;
    o ||= this.zalozniOtazka(id);
    this.otazkaTed = o; // pro test v prohlížeči
    const p = this.utok.utocnik;
    const obrance = this.utok.obrance;
    const nadpis = druh === 'volne' ? `🏳️ ${kdo.jmeno} chce získat volné území: ${this.jmeno(id)}`
      : druh === 'utok' ? `⚔️ ${kdo.jmeno} útočí na území ${this.jmeno(id)}${obrance.hlavni === id ? ' – hlavní město!' : ''}`
        : `🛡️ ${kdo.jmeno} brání území ${this.jmeno(id)}`;
    const zprava = h('p', { class: 'kviz-zprava', 'aria-live': 'polite' });
    const tlacitka = h('div', { class: 'kviz-tlacitka' });
    const volby = h('div', { class: `kviz-moznosti${o.vlajky ? ' souboj-vlajky' : ''}${o.moznosti.length === 2 ? ' dve' : ''}` }, ...o.moznosti.map((m, i) => h('button', {
      type: 'button', class: 'kviz-moznost', disabled: kdo.pc || null, onclick: () => vyhodnot(i),
    }, o.vlajky ? h('img', { class: 'vlajka', src: `data/vlajky/${o.vlajky[i]}.png`, alt: `vlajka ${i + 1}` }) : m)));
    const vyhodnot = (i) => {
      if (volby.dataset.hotovo) return;
      volby.dataset.hotovo = '1';
      const ok = i === o.spravne;
      [...volby.children].forEach((b, j) => {
        b.disabled = true;
        if (j === o.spravne) b.classList.add('ok');
        else if (j === i) b.classList.add('spatne');
        if (o.vlajky) b.append(h('small', {}, o.moznosti[j]));
      });
      if (!kdo.pc) zvuk(ok ? 'ok' : 'chyba');
      zprava.replaceChildren(h('strong', { class: ok ? 'kviz-ok' : '' }, ok ? 'Správně! ' : 'Kdepak. '), o.vysvetleni);
      this.vysledekOtazky(kdo, druh, ok, tlacitka);
    };
    this.obrazovka(this.hlava(), this.tabulka(),
      h('div', { class: 'souboj-tah', style: `--barva:${kdo.barva}` }, h('strong', {}, nadpis),
        druh === 'obrana' ? h('p', {}, `${p.jmeno} odpovídá správně – teď se musíš ubránit ty!`) : null),
      h('h3', { class: 'souboj-otazka' }, o.text, tlacitkoHlas(h, o.text)),
      volby, zprava, tlacitka);
    if (kdo.pc) {
      // Počítač „přemýšlí“ a odpoví správně s pravděpodobností podle obtížnosti.
      const spravne = Math.random() < this.hra.presnost;
      const spatne = o.moznosti.map((_, i) => i).filter((i) => i !== o.spravne);
      this.pozdeji(() => vyhodnot(spravne ? o.spravne : nahodne(spatne)), 1400);
    }
  }

  vysledekOtazky(kdo, druh, ok, tlacitka) {
    const hra = this.hra;
    const { utocnik, obrance, id } = this.utok;
    const dal = (text, akce = () => this.dalsiTah()) => {
      tlacitka.replaceChildren(
        h('p', { class: 'souboj-vysledek' }, text),
        h('button', { type: 'button', class: 'tlacitko-start', onclick: akce }, 'Dál ▶'));
      tlacitka.querySelector('button').focus({ preventScroll: true });
    };
    if (druh === 'volne') {
      if (ok) {
        hra.vlastnik[id] = utocnik.i;
        this.obarvi();
        return dal(`🎉 ${utocnik.jmeno} získává území ${this.jmeno(id)}!`);
      }
      return dal(`Území ${this.jmeno(id)} zatím nikomu nepatří.`);
    }
    if (druh === 'utok') {
      if (!ok) return dal(`🛡️ Útok se nepovedl – území ${this.jmeno(id)} si drží ${obrance.jmeno}.`);
      // Útočník odpověděl správně – brání se obránce (jinou otázkou).
      return dal(`${obrance.jmeno} se teď musí ubránit.`, () => this.otazka(obrance, 'obrana'));
    }
    // obrana
    if (ok) return dal(`🛡️ Ubráněno! Území ${this.jmeno(id)} si drží ${obrance.jmeno}.`);
    if (obrance.hlavni === id) {
      obrance.zivoty -= 1;
      if (obrance.zivoty > 0) {
        this.obarvi();
        return dal(`🏰 Hlavní město ${this.jmeno(id)} odolalo, ale zbývá mu jen ${obrance.zivoty} život!`);
      }
      // Hlavní město padlo: útočník získá všechna území poraženého.
      for (const x of hra.uzemi) if (hra.vlastnik[x] === obrance.i) hra.vlastnik[x] = utocnik.i;
      obrance.ven = true;
      this.obarvi();
      zvuk('ok');
      return dal(`💥 Hlavní město ${this.jmeno(id)} padlo! ${utocnik.jmeno} získává celou říši – ${obrance.jmeno} vypadává ze hry.`);
    }
    hra.vlastnik[id] = utocnik.i;
    this.obarvi();
    return dal(`⚔️ ${utocnik.jmeno} získává území ${this.jmeno(id)}!`);
  }

  dalsiTah() {
    const hra = this.hra;
    this.cil = null;
    this.utok = null;
    const ve_hre = hra.hraci.filter((p) => !p.ven);
    const vse = hra.uzemi.every((id) => hra.vlastnik[id] === ve_hre[0]?.i);
    if (ve_hre.length <= 1 || vse) return this.konec();
    let dalsi = hra.naTahu;
    do {
      dalsi = (dalsi + 1) % hra.hraci.length;
      if (dalsi === 0) hra.kolo += 1;
    } while (hra.hraci[dalsi].ven);
    if (hra.kolo > hra.kol) return this.konec();
    hra.naTahu = dalsi;
    this.zacniTah();
  }

  konec() {
    const hra = this.hra;
    hra.konec = true;
    this.zvyrazni([]);
    this.obarvi();
    const poradi = [...hra.hraci].sort((a, b) => this.body(b) - this.body(a));
    const nejvic = this.body(poradi[0]);
    const vitezove = poradi.filter((p) => this.body(p) === nejvic);
    const text = vitezove.length > 1 ? `Remíza! ${vitezove.map((p) => p.jmeno).join(' a ')} mají stejně bodů.` : `Vyhrává ${vitezove[0].jmeno}! 🎉`;
    const clovekVyhral = vitezove.some((p) => !p.pc);
    if (clovekVyhral) oslava();
    this.api.onKonec?.({ clovekVyhral, protiPocitaci: hra.hraci.some((p) => p.pc), mapa: this.nastaveni.mapa });
    const medaile = ['🥇', '🥈', '🥉', '🎖️'];
    this.obrazovka(
      h('p', { class: 'nadtitul' }, `Souboj o mapu · ${this.mapa.nazev}`),
      h('h2', {}, text),
      h('ol', { class: 'kviz-tabulka' }, ...poradi.map((p, i) => h('li', {},
        h('span', {}, `${this.body(p) === nejvic ? '🥇' : medaile[Math.min(i, 3)]} `, h('span', { class: 'souboj-tecka', style: `background:${p.barva}` }), ` ${p.jmeno}`),
        h('strong', {}, `${bodu(this.body(p))} · ${uzemi(hra.uzemi.filter((id) => hra.vlastnik[id] === p.i).length)}`)))),
      h('div', { class: 'kviz-tlacitka' },
        h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.start() }, 'Hrát znovu'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.ukazNastaveni() }, 'Jiná mapa'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.zavri() }, 'Konec')));
  }

  pozdeji(fn, ms) {
    this.casovace.push(setTimeout(() => { if (this.aktivni) fn(); }, ms));
  }

  uklidHru() {
    for (const t of this.casovace) clearTimeout(t);
    this.casovace = [];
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
    this.hra = null;
    this.cil = null;
    this.utok = null;
  }

  // Když by se žádná otázka nepovedla sestavit (chybějící data), hra se nesmí zaseknout.
  zalozniOtazka(id) {
    if (this.mapa.cesko) {
      const ostatni = Object.keys(SPZ).filter((x) => x !== id).map((x) => SPZ[x]);
      return sestav(`Jaké písmeno má ${this.jmeno(id)} na poznávací značce aut?`, SPZ[id], tri(SPZ[id], ostatni), `${this.jmeno(id)}: auta tu mají na značce písmeno ${SPZ[id]}.`);
    }
    const s = this.api.info()[id];
    const spravne = SVETADILY[s?.kont] || 'v Evropě';
    return sestav(`Na kterém světadílu leží ${this.jmeno(id)}?`, spravne, tri(spravne, Object.values(SVETADILY)), `${this.jmeno(id)} leží ${spravne}.`);
  }

  // Otázka o území – nikdy se neptá na jeho jméno (to je vidět), ale na to, co k němu patří.
  async sestavOtazku(id) {
    if (this.mapa.cesko) return this.otazkaKraje(id);
    const info = this.api.info();
    const s = info[id];
    const vMape = this.hra.uzemi.filter((x) => x !== id && info[x]?.stat);
    const svet = Object.keys(info).filter((x) => x !== id && info[x]?.stat && info[x].kont === s.kont);
    const kandidati = (fn) => {
      const z = vMape.map(fn).filter(Boolean);
      return z.length >= 6 ? z : [...z, ...svet.map(fn).filter(Boolean)];
    };
    const druhy = ['mesto', 'vlajka', 'soused', 'velikost', 'lidi', 'jazyk', 'mena', 'hora', 'pocet'];
    const druh = nahodne(druhy.filter((d) => d !== this.posledniDruh));
    this.posledniDruh = druh;
    const jm = s.name;
    if (druh === 'mesto' && s.mesta?.[0]) {
      return sestav(`Jaké je hlavní město státu ${jm}?`, s.mesta[0], tri(s.mesta[0], kandidati((x) => info[x].mesta?.[0]), s.mesta), `Hlavní město státu ${jm} je ${s.mesta[0]}.`);
    }
    if (druh === 'vlajka' && s.iso2) {
      const jine = tri(id, kandidati((x) => (info[x].iso2 ? x : null)));
      if (!jine) return null;
      const o = sestav(`Která vlajka patří státu ${jm}?`, id, jine, `Tohle je vlajka státu ${jm}.`);
      return { ...o, vlajky: o.moznosti.map((x) => info[x].iso2), moznosti: o.moznosti.map((x) => info[x].name) };
    }
    if (druh === 'soused') {
      const sousede = (s.sousede || []).filter((x) => info[x]?.stat);
      if (!sousede.length) return null;
      const spravny = nahodne(sousede.filter((x) => this.hra.uzemi.includes(x)).length ? sousede.filter((x) => this.hra.uzemi.includes(x)) : sousede);
      const jine = tri(info[spravny].name, kandidati((x) => (sousede.includes(x) ? null : info[x].name)));
      return sestav(`Se kterým státem sousedí ${jm}?`, info[spravny].name, jine,
        `${jm} sousedí se státy: ${sousede.map((x) => info[x].name).join(', ')}.`);
    }
    if (druh === 'velikost' || druh === 'lidi') {
      const klic = druh === 'velikost' ? 'rozloha' : 'obyvatel';
      if (!s[klic]) return null;
      const druhy2 = zamichej(vMape.length ? vMape : svet).filter((x) => info[x][klic] && Math.max(info[x][klic], s[klic]) / Math.min(info[x][klic], s[klic]) >= 1.4);
      const y = druhy2[0];
      if (!y) return null;
      const t = info[y];
      const vetsi = s[klic] > t[klic] ? jm : t.name;
      const hodnota = (x) => (klic === 'rozloha' ? `${cislo.format(Math.round(x.rozloha))} km²` : `${cislo.format(Math.round(x.obyvatel / 100000) / 10)} mil. lidí`);
      const moznosti = zamichej([jm, t.name]);
      return {
        text: druh === 'velikost' ? `Který stát je větší – ${moznosti[0]}, nebo ${moznosti[1]}?` : `Kde žije víc lidí – ${moznosti[0]}, nebo ${moznosti[1]}?`,
        moznosti, spravne: moznosti.indexOf(vetsi), vysvetleni: `${jm}: ${hodnota(s)}, ${t.name}: ${hodnota(t)}.`,
      };
    }
    if (druh === 'jazyk' && s.jazyky?.[0]) {
      return sestav(`Kterým jazykem se hlavně mluví ve státě ${jm}?`, s.jazyky[0], tri(s.jazyky[0], kandidati((x) => info[x].jazyky?.[0]), s.jazyky),
        `Ve státě ${jm} se mluví hlavně jazykem ${s.jazyky[0]}.`);
    }
    if (druh === 'mena' && s.meny?.[0]) {
      return sestav(`Jakou měnou se platí ve státě ${jm}?`, s.meny[0], tri(s.meny[0], kandidati((x) => info[x].meny?.[0]), s.meny),
        `Ve státě ${jm} se platí: ${s.meny.join(', ')}.`);
    }
    if (druh === 'hora' && s.vrchol?.nazev) {
      return sestav(`Která hora je nejvyšší ve státě ${jm}?`, s.vrchol.nazev, tri(s.vrchol.nazev, kandidati((x) => info[x].vrchol?.nazev)),
        `Nejvyšší hora státu ${jm} je ${s.vrchol.nazev}${s.vrchol.vyska ? ` (${cislo.format(s.vrchol.vyska)} m)` : ''}.`);
    }
    if (druh === 'pocet' && s.obyvatel) {
      const k = s.obyvatel < 1e6 ? 0 : s.obyvatel < 1e7 ? 1 : s.obyvatel < 5e7 ? 2 : 3;
      return { text: `Kolik lidí žije ve státě ${jm}?`, moznosti: LIDI, spravne: k, vysvetleni: `Ve státě ${jm} žije asi ${cislo.format(Math.round(s.obyvatel / 100000) / 10)} milionu lidí.` };
    }
    return null;
  }

  otazkaKraje(id) {
    const { kraje, mesta, hrady } = this.cz;
    const k = kraje[id];
    const jm = k.name;
    const ostatni = Object.keys(kraje).filter((x) => x !== id);
    const druhy = ['mesto', 'spz', 'obec', 'hrad', 'soused', 'velikost', 'lidi'].filter((d) => !(d === 'mesto' && id === 'CZ-10'));
    const druh = nahodne(druhy.filter((d) => d !== this.posledniDruh));
    this.posledniDruh = druh;
    if (druh === 'mesto') {
      return sestav(`${jm}: které město je krajské?`, k.mesto, tri(k.mesto, ostatni.map((x) => kraje[x].mesto)), `${jm}: krajské město je ${k.mesto}.`);
    }
    if (druh === 'spz') {
      return sestav(`Jaké písmeno má ${jm} na poznávací značce aut?`, SPZ[id], tri(SPZ[id], ostatni.map((x) => SPZ[x])),
        `${jm}: auta tu mají na značce písmeno ${SPZ[id]}.`);
    }
    if (druh === 'obec') {
      const tady = mesta.filter((m) => m.kraj === id);
      const jinde = mesta.filter((m) => m.kraj !== id).map((m) => m.name);
      const m = nahodne(tady.length > 1 ? tady.filter((x) => x.name !== k.mesto) : tady);
      if (!m) return null;
      return sestav(`Které z těchto měst leží v tomto kraji: ${jm}?`, m.name, tri(m.name, jinde, tady.map((x) => x.name)), `Město ${m.name} patří do kraje: ${jm}.`);
    }
    if (druh === 'hrad') {
      const tady = hrady.filter((x) => x.kraj === id);
      if (!tady.length) return null;
      const hr = nahodne(tady.slice(0, 6));
      const jmeno = (x) => x.n.charAt(0).toUpperCase() + x.n.slice(1);
      return sestav(`Který hrad nebo zámek je v tomto kraji: ${jm}?`, jmeno(hr), tri(jmeno(hr), hrady.filter((x) => x.kraj !== id).map(jmeno), tady.map(jmeno)),
        `${jmeno(hr)} (${hr.typ}) – ${jm}.`);
    }
    if (druh === 'soused') {
      const sousede = this.hra.sousede[id] || [];
      if (!sousede.length) return null;
      const spravny = kraje[nahodne(sousede)].name;
      return sestav(`Se kterým krajem sousedí ${jm}?`, spravny, tri(spravny, ostatni.filter((x) => !sousede.includes(x)).map((x) => kraje[x].name)),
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
        text: druh === 'velikost' ? `Který kraj je větší – ${moznosti[0]}, nebo ${moznosti[1]}?` : `Kde žije víc lidí – ${moznosti[0]}, nebo ${moznosti[1]}?`,
        moznosti, spravne: moznosti.indexOf(vetsi), vysvetleni: `${jm}: ${hodnota(k)}, ${t.name}: ${hodnota(t)}.`,
      };
    }
    return null;
  }
}
