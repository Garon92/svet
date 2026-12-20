// Rádia světa: živé vysílání internetových rádií jako na radio.garden – zelené tečky na glóbu, karta místa
// se seznamem stanic a přehrávač dole (hraje dál, i když se karta zavře a glóbus se otáčí jinam).
// Seznam stanic: Radio Browser (komunitní databáze, tools/build_radia.py). Zvuk jde přímo ze serveru rádia,
// a to až po klepnutí. Když stará adresa nehraje, zeptá se glóbus Radio Browser na novou (jen podle čísla stanice).
import { h } from './dom.js?v=dab74465';
import { bezOdkazu } from './rodice-zaklad.js?v=dab74465';

const API = 'https://all.api.radio-browser.info';
const LIMIT_NACITANI = 15_000; // když rádio do té doby nezačne hrát, nevysílá
// Oblíbená rádia dítěte: [{ id: uuid nebo adresa streamu, n: název }] – nejvýš 30, nejnovější první.
const KLIC_OBLIBENA = 'globus-radia-oblibena';
const ctiOblibena = () => {
  try {
    const x = JSON.parse(localStorage.getItem(KLIC_OBLIBENA) || '[]');
    return Array.isArray(x) ? x.filter((o) => o?.id) : [];
  } catch { return []; }
};
const ulozOblibena = (x) => { try { localStorage.setItem(KLIC_OBLIBENA, JSON.stringify(x.slice(0, 30))); } catch { /* plné úložiště */ } };

// Rádia, která nevysílala (A044): pamatují se týden (podle id stanice) – v seznamu jsou přeškrtnutá, náhodné rádio je
// vynechá; když stanice zase začne hrát, ze seznamu zmizí. Je to jen paměť tohoto zařízení, ne údaj dítěte.
const KLIC_NEFUNKCNI = 'globus-radia-nefunkcni';
const TYDEN = 7 * 24 * 3600 * 1000;
const nefunkcni = () => { try { return JSON.parse(localStorage.getItem(KLIC_NEFUNKCNI) || '{}'); } catch { return {}; } };
function zapisNefunkcni(id, ano) {
  const d = nefunkcni();
  for (const [k, t] of Object.entries(d)) if (Date.now() - t > TYDEN) delete d[k];
  if (ano) d[id] = Date.now(); else delete d[id];
  try { localStorage.setItem(KLIC_NEFUNKCNI, JSON.stringify(d)); } catch { /* plné úložiště */ }
}

const pocetRadii = (n) => `${n} ${n === 1 ? 'rádio' : n < 5 ? 'rádia' : 'rádií'}`;

// Náhodné rádio jen z vybraného světadílu nebo stylu hudby – volba se pamatuje v zařízení.
// Styl se pozná podle štítků stanice (Radio Browser) a jejího názvu; stanice bez štítků padnou jen na „jakoukoli hudbu“.
const KLIC_NAHODNE = 'globus-radia-nahodne';

// Kudy k jinému místu: „5 km na jih“ (vzdálenost po povrchu Země a jeden z osmi směrů).
const SMERY = ['na sever', 'na severovýchod', 'na východ', 'na jihovýchod', 'na jih', 'na jihozápad', 'na západ', 'na severozápad'];
function kudyKam([lo1, la1], [lo2, la2]) {
  const r = Math.PI / 180;
  const km = 2 * 6371 * Math.asin(Math.sqrt(Math.sin(((la2 - la1) * r) / 2) ** 2 + Math.cos(la1 * r) * Math.cos(la2 * r) * Math.sin(((lo2 - lo1) * r) / 2) ** 2));
  const y = Math.sin((lo2 - lo1) * r) * Math.cos(la2 * r);
  const x = Math.cos(la1 * r) * Math.sin(la2 * r) - Math.sin(la1 * r) * Math.cos(la2 * r) * Math.cos((lo2 - lo1) * r);
  const smer = SMERY[Math.round(((Math.atan2(y, x) / r + 360) % 360) / 45) % 8];
  return `${km < 100 ? Math.max(1, Math.round(km)) : Math.round(km / 10) * 10} km ${smer}`;
}
export const SVETADILY = [['', '🌍 Celý svět'], ['evropa', '🏰 Evropa'], ['asie', '🐼 Asie'], ['afrika', '🦁 Afrika'],
  ['severni_amerika', '🗽 Severní Amerika'], ['jizni_amerika', '🦜 Jižní Amerika'], ['oceanie', '🦘 Austrálie a Oceánie']];
export const STYLY = [
  ['', '🎶 Jakákoli hudba', null],
  ['pop', '🎤 Pop a hity', /\b(pop|hits?|top ?40|charts?|mainstream|adult contemporary|chr)\b/],
  ['rock', '🎸 Rock a metal', /rock|metal|punk|grunge|indie|alternative/],
  ['tanec', '💃 Tanec a disco', /dance|disco|club|eurodance|party|\bedm\b/],
  ['elektro', '🎛️ Elektro, techno a house', /electro|techno|house|trance|\bedm\b|drum.?(and|n|&).?bass|\bdnb\b|dubstep|minimal|psytrance|darkpsy|\bgoa\b|hardstyle|breakbeat|synth|\bidm\b/],
  ['retro', '📼 Staré hity', /oldies|\b[5-9]0'?s\b|classic hits|retro|golden|evergreen|nostalg/],
  ['klasika', '🎻 Vážná hudba', /classical|klassik|klasick|opera|baroque|barok|symphon|orchest|clásica|clasica|classique|classica/],
  ['jazz', '🎷 Jazz, blues a soul', /jazz|blues|swing|soul|funk/],
  ['hiphop', '🎧 Hip hop a R&B', /hip.?hop|\brap\b|r ?& ?b|\brnb\b|urban|\btrap\b/],
  ['pohoda', '😌 Pohoda a relax', /chill|lounge|ambient|easy listening|relax|smooth|lo.?fi|meditat|sleep|lullab/],
  ['country', '🤠 Country a folk', /country|folk|bluegrass|americana|celtic|traditional|lidov|dechov/],
  ['latino', '🌴 Latinskoamerická', /latin|salsa|merengue|bachata|reggaeton|cumbia|tropical|baladas|vallenato|ranchera|banda|mariachi|bossa|samba|tango|español|espanol/],
  ['svet', '🥁 Hudba světa', /african|afro|highlife|bollywood|indian|hindi|punjabi|desi|arab|k-?pop|j-?pop|\bworld\b|ethnic|reggae|soca|calypso|zouk|kizomba|bongo|turk|greek|balkan|chanson/],
  ['duchovni', '⛪ Duchovní hudba', /christian|gospel|religi|cathol|church|bible|biblia|islam|quran|koran|worship|praise|spiritual|cristian|evangel|kirche|křesť|krest|hindu|bhajan|devotional|sufi|católica|catolica|adventist|nasheed/],
  ['film', '🎬 Filmová a herní hudba', /soundtrack|film|movie|cinema|\bscore\b|musical|broadway|anime|video ?game/],
  ['deti', '🧸 Pro děti', /\bkids?\b|child|kinder|enfant|niños|ninos|dětsk|detsk|pohádk|pohadk/],
  ['zpravy', '📰 Zprávy a povídání', /news|talk|noticias|nachrichten|zpravodaj|information|sports?\b|public radio|speech/],
];
const ctiNahodne = () => {
  try {
    const x = JSON.parse(localStorage.getItem(KLIC_NAHODNE) || '{}');
    return { k: SVETADILY.some(([id]) => id && id === x.k) ? x.k : '', s: STYLY.some(([id]) => id && id === x.s) ? x.s : '' };
  } catch { return { k: '', s: '' }; }
};
const ulozNahodne = (x) => {
  try {
    if (x.k || x.s) localStorage.setItem(KLIC_NAHODNE, JSON.stringify({ k: x.k, s: x.s }));
    else localStorage.removeItem(KLIC_NAHODNE);
  } catch { /* plné úložiště */ }
};
const bezIkony = (t) => t.replace(/^\S+\s/, '');

export class Radia {
  /** @param {object} api – data(soubor), info() (údaje o státech), zobrazStav(text, ms), priletNa(bod, zoom), ukazMisto(m), onMisto(m | null) */
  constructor(api) {
    this.api = api;
    this.data = null;
    this.podleMista = new Map();
    this.audio = null;
    this.ted = null; // stanice, která hraje nebo se načítá (index)
    this.stav = 'stop'; // nacita | hraje | pauza | stop
    this.nefunguje = new Set();
    this.obnoveno = new Set();
    this.prehravac = document.getElementById('radio-prehravac');
    this.pisen = null; // Teď hraje: písnička, kterou rádio právě hraje (radio-pisen.js)
    this.tedHraje = null;
    // Hymna nebo hlas zvířete v kartě rádio ztlumí (zastaví) – nehrají přes sebe.
    document.addEventListener('play', (e) => {
      if (e.target !== this.audio && this.stav === 'hraje') this.pauza();
    }, true);
  }

  async nacti() {
    if (!this.data) this.nastavData(await this.api.data('radia.json'));
    return this.data;
  }

  nastavData(d) {
    if (this.data) return;
    this.data = d;
    this.podleId = new Map();
    d.stanice.forEach((s, i) => {
      if (!this.podleMista.has(s[0])) this.podleMista.set(s[0], []);
      this.podleMista.get(s[0]).push(i);
      this.podleId.set(s[5] || s[2], i);
    });
    // Stanice, které v posledním týdnu nevysílaly (A044).
    const nevysilaly = nefunkcni();
    d.stanice.forEach((s, i) => { const t = nevysilaly[s[5] || s[2]]; if (t && Date.now() - t < TYDEN) this.nefunguje.add(i); });
  }

  // ------------------------------------------------------------ oblíbená rádia (♥)
  idStanice(i) {
    const s = this.data.stanice[i];
    return s[5] || s[2];
  }

  jeOblibene(i) {
    const id = this.idStanice(i);
    return ctiOblibena().some((o) => o.id === id);
  }

  /** Oblíbená rádia, která v datech pořád jsou: [index stanice]. */
  oblibena() {
    return ctiOblibena().map((o) => this.podleId.get(o.id)).filter((i) => i != null);
  }

  prepniOblibene(i) {
    const id = this.idStanice(i);
    const vse = ctiOblibena();
    const bylo = vse.some((o) => o.id === id);
    ulozOblibena(bylo ? vse.filter((o) => o.id !== id) : [{ id, n: this.stanice(i).nazev }, ...vse]);
    this.api.zobrazStav?.(bylo ? `🤍 ${this.stanice(i).nazev} už není v oblíbených.` : `❤️ ${this.stanice(i).nazev} je v oblíbených – najdeš ho v kartě každého rádia nahoře.`, 3500);
    for (const tl of document.querySelectorAll('.radio-srdce[data-stanice]')) this.oznacSrdce(tl);
    this.vykresliPrehravac();
  }

  srdce(i) {
    const tl = h('button', { type: 'button', class: 'radio-srdce', 'data-stanice': String(i), onclick: () => this.prepniOblibene(i) });
    this.oznacSrdce(tl);
    return tl;
  }

  oznacSrdce(tl) {
    const i = Number(tl.dataset.stanice);
    const ano = this.jeOblibene(i);
    tl.textContent = ano ? '❤️' : '🤍';
    tl.setAttribute('aria-pressed', String(ano));
    tl.setAttribute('aria-label', `${ano ? 'Odebrat z oblíbených' : 'Přidat do oblíbených'}: ${this.stanice(i).nazev}`);
    tl.title = ano ? 'Odebrat z oblíbených' : 'Přidat do oblíbených';
  }

  // Pustit oblíbené rádio: glóbus přeletí k jeho místu a ukáže kartu (na telefonu z přehrávače bez karty).
  hrajOblibene(i) {
    this.api.ukazMisto(this.stanice(i).misto, { prelet: true });
    this.hraj(i);
  }

  stanice(i) {
    const s = this.data.stanice[i];
    const web = s[3] ? (/^https?:\/\//.test(s[3]) ? s[3] : `https://${s[3]}`) : '';
    return { i, misto: s[0], nazev: s[1], url: s[2], web, stitky: s[4], uuid: s[5] };
  }

  misto(m) {
    const f = this.data.mista.features[m];
    return { ...f.properties, bod: f.geometry.coordinates, stat: this.api.info()[f.properties.s] };
  }

  // Karta místa: seznam rádií s tlačítkem ▶, rádia v okolí a náhodné rádio.
  karta(m, { hlavicka }) {
    const misto = this.misto(m);
    const seznam = this.podleMista.get(m) || [];
    const statNazev = misto.stat?.name || '';
    const vlajka = misto.stat?.iso2 ? h('img', { class: 'vlajka', src: `data/vlajky/${misto.stat.iso2}.png`, alt: '', onerror: (e) => e.target.remove() }) : null;
    const okoli = this.okoli(misto.bod, m, 4);
    const jmenaOkoli = [misto.n, ...okoli.map((x) => x.n)];
    const oblibena = this.oblibena();
    const stylu = h('div', { class: 'radia-stylu-obal' });
    const prekresliStyl = () => stylu.replaceChildren(...[this.radiaStylu(misto.bod)].filter(Boolean));
    // Na nízké kartě jsou filtry za seznamem. Přeskočit k nim jde i z města se stovkami stanic.
    const presun = (text, cil) => h('button', { type: 'button', class: 'stitek', onclick: (e) => {
      const prvek = e.currentTarget.closest('#info').querySelector(cil);
      prvek.focus({ preventScroll: true });
      prvek.scrollIntoView({ block: 'start' });
    } }, text);
    prekresliStyl();
    return [
      hlavicka(statNazev && statNazev !== misto.n ? `Rádia · ${statNazev}` : 'Rádia', `📻 ${misto.n}`, `Rádia: ${misto.n}`, vlajka),
      h('div', { class: 'radia-uvod' }, h('span', { class: 'poznamka' }, pocetRadii(seznam.length)),
        okoli.length ? presun('V okolí ↓', '.radia-okoli button') : null,
        presun('🎲 Náhodné rádio ↓', '.radia-filtr-vyber')),
      h('ul', { class: 'radia-seznam' }, ...seznam.map((i) => this.radek(i))),
      oblibena.length ? h('div', { class: 'radia-oblibena' }, h('p', { class: 'nadtitul' }, '❤️ Moje rádia'),
        h('div', { class: 'stitky' }, ...oblibena.map((i) => h('button', { type: 'button', class: 'stitek', onclick: () => this.hrajOblibene(i) },
          `📻 ${this.stanice(i).nazev}`, h('small', {}, ` ${this.misto(this.stanice(i).misto).n}`))))) : null,
      okoli.length ? h('div', { class: 'radia-okoli' }, h('p', { class: 'nadtitul' }, 'Rádia v okolí'),
        h('div', { class: 'stitky' }, ...okoli.map((x) => h('button', { type: 'button', class: 'stitek', onclick: () => this.api.ukazMisto(x.i, { prelet: true }) },
          `📻 ${x.n}`, h('small', {}, ` ${x.p}`),
          // Víc bodů v jednom městě nebo „Thajsko“ bez blízkého města – stejná jména rozliší směr a vzdálenost.
          jmenaOkoli.filter((n) => n === x.n).length > 1 ? h('small', { class: 'radia-smer' }, ` · ${kudyKam(misto.bod, x.bod)}`) : null)))) : null,
      stylu,
      h('p', { class: 'poznamka radia-zdroj' }, 'Seznam rádií: ', h('a', { href: 'https://www.radio-browser.info/', target: '_blank', rel: 'noopener', class: 'odkaz' }, 'Radio Browser'),
        '. Zvuk jde přímo z internetu od rádia – co vysílají, glóbus neovlivní.'),
      // Na vyšší kartě zůstává 🎲 u spodního okraje, i když je seznam rádií dlouhý.
      // Nad ním volba, odkud a jaké rádio padne (světadíl a styl hudby).
      h('div', { class: 'radia-pata' }, this.filtrNahodnych(prekresliStyl),
        h('button', { type: 'button', class: 'tlacitko-start radia-kostka', onclick: () => this.nahodne() }, `🎲 ${this.textKostky()}`)),
    ];
  }

  // Rádia zvoleného stylu (a světadílu) nejblíž místu – štítky ▶ rovnou hrají. Bez zvoleného stylu nic.
  radiaStylu(bod) {
    const f = ctiNahodne();
    const styl = f.s && STYLY.find(([id]) => id === f.s);
    if (!styl || !this.data) return null;
    const cos = Math.cos((bod[1] * Math.PI) / 180);
    const vzdal = (i) => {
      const [x, y] = this.data.mista.features[this.data.stanice[i][0]].geometry.coordinates;
      return ((x - bod[0]) * cos) ** 2 + (y - bod[1]) ** 2;
    };
    const vyber = this.data.stanice.map((_, i) => i).filter((i) => !this.nefunguje.has(i) && this.odpovida(i, f))
      .map((i) => [i, vzdal(i)]).sort((a, b) => a[1] - b[1]).slice(0, 8).map(([i]) => i);
    return h('div', { class: 'radia-stylu' }, h('p', { class: 'nadtitul' }, `${styl[1]} – nejbližší rádia`),
      vyber.length ? h('div', { class: 'stitky' }, ...vyber.map((i) => h('button', {
        type: 'button', class: 'stitek', 'data-stanice': String(i), onclick: () => { this.api.ukazMisto(this.data.stanice[i][0], { prelet: true }); this.hraj(i); },
      }, `▶ ${this.stanice(i).nazev}`, h('small', {}, ` ${this.misto(this.data.stanice[i][0]).n}`))))
        : h('p', { class: 'poznamka' }, 'Takové rádio na glóbu nemám – zkus jiný světadíl.'));
  }

  // Volba náhodného rádia: světadíl a styl hudby (platí i pro 🎲 v přehrávači). poZmene – překreslí rádia zvoleného stylu v kartě.
  filtrNahodnych(poZmene = null) {
    const f = ctiNahodne();
    const vyber = (popis, moznosti, klic) => h('select', {
      class: 'radia-filtr-vyber', 'aria-label': popis, title: popis,
      onchange: (e) => {
        ulozNahodne({ ...ctiNahodne(), [klic]: e.target.value });
        for (const b of document.querySelectorAll('.radia-kostka')) b.textContent = `🎲 ${this.textKostky()}`;
        this.vykresliPrehravac();
        poZmene?.();
      },
    }, ...moznosti.map(([id, nazev]) => h('option', { value: id, selected: id === f[klic] }, nazev)));
    return h('div', { class: 'radia-filtr' }, vyber('Odkud bude náhodné rádio', SVETADILY, 'k'), vyber('Jakou hudbu bude hrát', STYLY, 's'));
  }

  textKostky() {
    const f = ctiNahodne();
    const casti = [f.k && SVETADILY.find(([id]) => id === f.k)?.[1], f.s && STYLY.find(([id]) => id === f.s)?.[1]].filter(Boolean).map(bezIkony);
    return casti.length ? `Náhodné rádio: ${casti.join(' · ')}` : 'Náhodné rádio ze světa';
  }

  // Hodí se stanice k volbě náhodného rádia (světadíl, styl)?
  odpovida(i, { k, s }) {
    const st = this.data.stanice[i];
    if (k && this.api.info()?.[this.data.mista.features[st[0]]?.properties.s]?.kont !== k) return false;
    const styl = s && STYLY.find(([id]) => id === s)?.[2];
    return !styl || styl.test(`${st[4] || ''} ${st[1]}`.toLowerCase());
  }

  radek(i) {
    const s = this.stanice(i);
    const tl = h('button', {
      type: 'button', class: 'radio-stanice', 'data-stanice': String(i), onclick: () => {
        if (this.ted === i && this.stav !== 'pauza') return this.pauza();
        this.hraj(i);
        this.api.ukazMisto(s.misto, { prelet: true, bezKarty: true });
      },
    }, h('span', { class: 'radio-ikona', 'aria-hidden': 'true' }), h('span', { class: 'radio-text' }, h('strong', {}, s.nazev), s.stitky ? h('small', {}, s.stitky) : null));
    this.oznacRadek(tl);
    return h('li', {}, tl, this.srdce(i), s.web ? h('a', { class: 'radio-web', href: s.web, target: '_blank', rel: 'noopener', title: 'Web rádia', 'aria-label': `Web rádia ${s.nazev}` }, '↗') : null);
  }

  oznacRadek(tl) {
    const i = Number(tl.dataset.stanice);
    const moje = this.ted === i;
    tl.classList.toggle('hraje', moje && this.stav === 'hraje');
    tl.classList.toggle('nacita', moje && this.stav === 'nacita');
    tl.classList.toggle('nefunguje', this.nefunguje.has(i));
    tl.setAttribute('aria-label', `${moje && this.stav === 'hraje' ? 'Zastavit' : 'Poslouchat'} ${this.stanice(i).nazev}`);
  }

  okoli(bod, bez, kolik) {
    const cos = Math.cos((bod[1] * Math.PI) / 180);
    return this.data.mista.features.filter((f) => f.properties.i !== bez)
      .map((f) => ({ ...f.properties, bod: f.geometry.coordinates, d: ((f.geometry.coordinates[0] - bod[0]) * cos) ** 2 + (f.geometry.coordinates[1] - bod[1]) ** 2 }))
      .sort((a, b) => a.d - b.d).slice(0, kolik);
  }

  hraj(i) {
    const s = this.stanice(i);
    if (!this.audio) {
      this.audio = new Audio();
      this.audio.preload = 'none';
      this.audio.addEventListener('playing', () => { this.nastavStav('hraje'); if (this.ted != null) zapisNefunkcni(this.idStanice(this.ted), false); });
      this.audio.addEventListener('waiting', () => { if (this.stav === 'hraje') this.nastavStav('nacita'); });
      this.audio.addEventListener('error', () => { if (this.audio.getAttribute('src')) this.chyba(); });
    }
    this.ted = i;
    this.nefunguje.delete(i);
    this.audio.src = s.url;
    this.nastavStav('nacita');
    const p = this.audio.play();
    p?.catch?.((e) => {
      if (e?.name === 'AbortError') return; // přepnuto na jiné rádio
      if (e?.name === 'NotAllowedError') {
        this.nastavStav('pauza');
        this.api.zobrazStav('📻 Klepni na ▶ – prohlížeč chce, aby rádio pustil člověk.', 4000);
      } else this.chyba();
    });
    clearTimeout(this.casovac);
    this.casovac = setTimeout(() => { if (this.ted === i && this.stav === 'nacita') this.chyba(); }, LIMIT_NACITANI);
    this.mediaSession(s);
  }

  // Živé vysílání se při pauze nebufferuje – pauza = odpojit, ▶ = znovu naladit (hraje se, co vysílají teď).
  pauza() {
    if (!this.audio || this.ted == null) return;
    clearTimeout(this.casovac);
    this.odpoj();
    this.nastavStav('pauza');
  }

  zastav() {
    clearTimeout(this.casovac);
    this.odpoj();
    this.ted = null;
    this.nastavStav('stop');
  }

  odpoj() {
    if (!this.audio) return;
    this.audio.pause();
    this.audio.removeAttribute('src');
    this.audio.load();
  }

  async chyba() {
    clearTimeout(this.casovac);
    const i = this.ted;
    if (i == null) return;
    const s = this.stanice(i);
    // Rádio mohlo změnit adresu streamu – zeptat se Radio Browser na aktuální (u každé stanice jen jednou).
    if (!this.obnoveno.has(i) && navigator.onLine !== false) {
      this.obnoveno.add(i);
      try {
        const r = await fetch(`${API}/json/stations/byuuid/${encodeURIComponent(s.uuid)}`);
        const nova = (await r.json())?.[0];
        const url = (nova?.url_resolved || nova?.url || '').trim();
        if (this.ted === i && url.startsWith('https://') && url !== s.url) {
          this.data.stanice[i][2] = url;
          this.hraj(i);
          return;
        }
      } catch { /* bez odpovědi – rádio nehraje */ }
    }
    if (this.ted !== i) return;
    this.nefunguje.add(i);
    if (navigator.onLine !== false) zapisNefunkcni(this.idStanice(i), true);
    this.odpoj();
    this.nastavStav('pauza');
    this.api.zobrazStav(navigator.onLine === false ? '📴 Rádia potřebují internet.' : `📻 ${s.nazev} teď nevysílá – zkus jiné rádio.`, 4500);
  }

  // Další / předchozí rádio ze stejného místa (a za posledním další místo v okolí).
  // Na telefonu by velká karta zakryla přehrávač (i s 🎲) – ovládání z přehrávače jen přeletí a hraje,
  // kam se padlo, ukáže glóbus a přehrávač; seznam stanic otevře klepnutí na přehrávač.
  bezKarty(zPrehravace) {
    return zPrehravace && matchMedia('(max-width: 899px)').matches;
  }

  dalsi(smer, { zPrehravace = false } = {}) {
    if (this.ted == null) return;
    const s = this.stanice(this.ted);
    const seznam = this.podleMista.get(s.misto);
    const k = seznam.indexOf(this.ted) + smer;
    if (k >= 0 && k < seznam.length) return this.hraj(seznam[k]);
    const dalsiMisto = this.okoli(this.misto(s.misto).bod, s.misto, 1)[0];
    if (!dalsiMisto) return;
    const nove = this.podleMista.get(dalsiMisto.i);
    this.api.ukazMisto(dalsiMisto.i, { prelet: true, bezKarty: this.bezKarty(zPrehravace) });
    this.hraj(smer > 0 ? nove[0] : nove[nove.length - 1]);
  }

  async nahodne({ zPrehravace = false } = {}) {
    await this.nacti();
    const volne = this.data.stanice.map((_, i) => i).filter((i) => !this.nefunguje.has(i) && i !== this.ted);
    const f = ctiNahodne();
    let kandidati = volne.filter((i) => this.odpovida(i, f));
    if (!kandidati.length) {
      // Takové rádio na glóbu není (třeba vážná hudba v Oceánii) – zkusí se stejný styl odjinud, pak cokoli.
      kandidati = f.s ? volne.filter((i) => this.odpovida(i, { k: '', s: f.s })) : [];
      this.api.zobrazStav(kandidati.length ? '📻 Tady takové rádio není – hraje stejná hudba odjinud.' : '📻 Takové rádio na glóbu není – hraje náhodné rádio.', 4500);
      if (!kandidati.length) kandidati = volne;
    }
    const i = kandidati[Math.floor(Math.random() * kandidati.length)];
    const s = this.stanice(i);
    this.api.ukazMisto(s.misto, { prelet: true, bezKarty: this.bezKarty(zPrehravace) });
    this.hraj(i);
  }

  nastavStav(stav) {
    this.stav = stav;
    this.sledujPisne();
    for (const tl of document.querySelectorAll('.radio-stanice[data-stanice]')) this.oznacRadek(tl);
    this.api.onMisto?.(this.ted == null ? null : this.stanice(this.ted).misto);
    this.vykresliPrehravac();
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = stav === 'hraje' ? 'playing' : stav === 'pauza' ? 'paused' : 'none';
  }

  // Přehrávač dole: co hraje, odkud, ⏮ ⏯ ⏭, ukázat místo a vypnout.
  vykresliPrehravac() {
    const p = this.prehravac;
    if (!p) return;
    if (this.ted == null) {
      p.hidden = true;
      document.body.classList.remove('radio-hraje', 'radio-s-pisni');
      return;
    }
    const s = this.stanice(this.ted);
    const misto = this.misto(s.misto);
    const popis = this.stav === 'nacita' ? 'Ladím…' : this.stav === 'pauza' ? (this.nefunguje.has(this.ted) ? 'Teď nevysílá' : 'Pauza') : `${misto.n}${misto.stat ? ` · ${misto.stat.name}` : ''}`;
    const tlacitko = (text, popisek, onclick, trida = '') => h('button', { type: 'button', class: `radio-tlacitko ${trida}`, title: popisek, 'aria-label': popisek, onclick }, text);
    p.replaceChildren(
      h('button', { type: 'button', class: 'radio-info', title: 'Ukázat místo a seznam rádií', onclick: () => this.api.ukazMisto(s.misto, { prelet: true }) },
        h('span', { class: `radio-ekvalizer${this.stav === 'hraje' ? ' hraje' : ''}`, 'aria-hidden': 'true' }, h('i'), h('i'), h('i')),
        h('span', { class: 'radio-text' }, h('strong', {}, s.nazev), h('small', {}, popis))),
      tlacitko('⏮', 'Předchozí rádio', () => this.dalsi(-1, { zPrehravace: true })),
      tlacitko(this.stav === 'pauza' ? '▶' : '⏸', this.stav === 'pauza' ? 'Poslouchat' : 'Pauza', () => (this.stav === 'pauza' ? this.hraj(this.ted) : this.pauza()), 'radio-hlavni'),
      tlacitko('⏭', 'Další rádio', () => this.dalsi(1, { zPrehravace: true })),
      tlacitko(this.jeOblibene(this.ted) ? '❤️' : '🤍', this.jeOblibene(this.ted) ? 'Odebrat z oblíbených' : 'Přidat do oblíbených', () => this.prepniOblibene(this.ted), 'radio-oblibene'),
      tlacitko('🎲', this.textKostky(), () => this.nahodne({ zPrehravace: true })),
      tlacitko('✕', 'Vypnout rádio', () => this.zastav()));
    const bublina = this.bublinaPisne();
    if (bublina) p.append(bublina);
    p.hidden = false;
    document.body.classList.add('radio-hraje');
    document.body.classList.toggle('radio-s-pisni', !!bublina);
  }

  // Teď hraje: při poslechu se glóbus ptá, jaká písnička hraje (radio-pisen.js se načte až při prvním poslechu).
  sledujPisne() {
    const s = this.ted == null ? null : this.stanice(this.ted);
    if (!s || this.stav === 'pauza' || this.stav === 'stop') {
      this.tedHraje?.zastav();
      return;
    }
    const id = this.idStanice(this.ted);
    if (this.tedHraje?.stanice && this.tedHraje.stanice.id !== id) this.tedHraje.zastav(); // přepnuto na jiné rádio
    if (this.stav !== 'hraje') return;
    if (this.tedHraje) {
      this.tedHraje.sleduj({ id, url: s.url, nazev: s.nazev });
      return;
    }
    if (this.nacitaPisne) return;
    this.nacitaPisne = import('./radio-pisen.js?v=dab74465').then(({ TedHraje }) => {
      this.tedHraje = new TedHraje((pisen) => {
        this.pisen = pisen;
        this.vykresliPrehravac();
        this.mediaSession();
      });
      this.sledujPisne();
    }).catch(() => { this.nacitaPisne = null; }); // bez internetu se modul nenačte – rádio hraje dál
  }

  // Bublina nad přehrávačem: obal alba, písnička a odkazy do Spotify a YouTube (v novém okně).
  // Když rodiče vypnuli odkazy ven, ukáže se jen písnička.
  bublinaPisne() {
    const p = this.pisen;
    if (this.ted == null || this.stav === 'pauza' || this.stav === 'stop') return null;
    const nota = () => h('span', { class: 'radio-obal', 'aria-hidden': 'true' }, '🎵');
    if (!p) {
      // Rádio název písně neposílá (třeba Český rozhlas mezi zprávami) – řekne se to na 15 s, ať je jasné, proč tu nic není.
      const t = this.tedHraje;
      const zbyva = t?.bezNazvu ? 15_000 - (Date.now() - t.bezNazvuOd) : 0;
      if (zbyva <= 0 || this.stav !== 'hraje') return null;
      clearTimeout(this.skryjBezNazvu);
      this.skryjBezNazvu = setTimeout(() => this.vykresliPrehravac(), zbyva + 50);
      return h('div', { class: 'radio-pisen radio-bez-nazvu panel', role: 'status' }, nota(),
        h('span', { class: 'radio-pisen-text' }, h('small', {}, 'Teď hraje'), h('span', {}, 'Tohle rádio neposílá, jaká písnička hraje.')));
    }
    const odkaz = (trida, href, text, kde) => h('a', {
      class: `radio-odkaz ${trida}`, href, target: '_blank', rel: 'noopener noreferrer', title: `Najít písničku ${kde} (otevře se v novém okně)`,
    }, text);
    return h('div', { class: 'radio-pisen panel', role: 'group', 'aria-label': 'Teď hraje' },
      p.obal ? h('img', { class: 'radio-obal', src: p.obal, alt: '', width: 48, height: 48, referrerpolicy: 'no-referrer', onerror: (e) => e.target.replaceWith(nota()) }) : nota(),
      h('span', { class: 'radio-pisen-text' }, h('small', {}, p.overeno === false ? 'Teď hraje (podle rádia)' : 'Teď hraje'), h('strong', {}, p.titul), h('span', {}, p.umelec)),
      bezOdkazu() ? null : h('span', { class: 'radio-odkazy' },
        odkaz('radio-spotify', p.spotify, 'Spotify', 've Spotify'), odkaz('radio-youtube', p.youtube, 'YouTube', 'na YouTube')));
  }

  // Ovládání ze zamčené obrazovky iPadu a z klávesnice (média). Když se ví písnička, ukáže ji i zamčená obrazovka.
  mediaSession(s = this.ted == null ? null : this.stanice(this.ted)) {
    if (!s || !('mediaSession' in navigator) || typeof MediaMetadata === 'undefined') return;
    const misto = this.misto(s.misto);
    const odkud = `${misto.n}${misto.stat ? `, ${misto.stat.name}` : ''}`;
    const p = this.pisen;
    navigator.mediaSession.metadata = new MediaMetadata(p
      ? { title: p.titul, artist: p.umelec, album: `${s.nazev} · ${odkud}`, ...(p.obal ? { artwork: [{ src: p.obal, sizes: '200x200', type: 'image/jpeg' }] } : {}) }
      : { title: s.nazev, artist: odkud, album: 'Rádia světa – Glóbus' });
    const akce = { play: () => this.hraj(this.ted), pause: () => this.pauza(), stop: () => this.zastav(), nexttrack: () => this.dalsi(1), previoustrack: () => this.dalsi(-1) };
    for (const [k, f] of Object.entries(akce)) {
      try { navigator.mediaSession.setActionHandler(k, f); } catch { /* prohlížeč akci nezná */ }
    }
  }
}

export { pocetRadii };
