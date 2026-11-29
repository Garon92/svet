// Kvíz „slepá mapa“ přímo na glóbu.
//   * Najdi stát – zobrazí se název (a vlajka), hráč klikne na stát na mapě.
//   * Poznej stát – stát se zvýrazní, hráč vybere správný název ze čtyř možností.
// Během kvízu jsou skryté názvy států a měst a podkladem je politická mapa.
import * as maplibregl from './vendor/maplibre-gl/maplibre-gl.mjs';
import { h } from './dom.js?v=4f248ef2';

const POCET_OTAZEK = 10;
const POKUSY = 3;
const MALY_STAT = 5000; // km² – úroveň „bez malých států“ vynechá Vatikán, Monako, ostrůvky…
const REZIMY = {
  najdi: { nazev: 'Najdi stát', popis: 'Ukážu název, ty klikneš na mapu.' },
  poznej: { nazev: 'Poznej stát', popis: 'Ukážu stát, ty vybereš název.' },
};
const UROVNE = { lehci: 'Bez malých států', vse: 'Všechny státy' };
const POCHVALY = ['Správně!', 'Výborně!', 'Paráda!', 'Přesně tak!', 'Skvělé!', 'Bezva!'];

const nahodne = (pole) => pole[Math.floor(Math.random() * pole.length)];
function zamichej(pole) {
  const a = [...pole];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function nacti(klic, vychozi) {
  try { return { ...vychozi, ...JSON.parse(localStorage.getItem(klic) || '{}') }; } catch { return { ...vychozi }; }
}
function uloz(klic, hodnota) {
  try { localStorage.setItem(klic, JSON.stringify(hodnota)); } catch { /* soukromé okno */ }
}
const zbyva = (n) => (n === 1 ? 'zbývá 1 pokus' : n >= 2 && n <= 4 ? `zbývají ${n} pokusy` : `zbývá ${n} pokusů`);

export class Kviz {
  /**
   * @param {object} api – napojení na zbytek stránky:
   *   map, info() → údaje o státech, oblasti, zoomCeleZeme(), zapni(), vypni(),
   *   priletNa(id, maxZoom, oddalit), posun() → odsazení středu kvůli panelu
   */
  constructor(api) {
    this.api = api;
    this.map = api.map;
    this.panel = document.getElementById('kviz');
    this.otevreny = false; // panel kvízu je vidět
    this.hraje = false; // probíhá kolo – kliknutí do mapy patří kvízu
    this.nastaveni = nacti('globus-kviz', { rezim: 'najdi', oblast: '01_Evropa', uroven: 'lehci' });
    this.rekordy = nacti('globus-kviz-rekordy', {});
    this.oznaceno = new Set();
    this.znacka = null;
    document.addEventListener('keydown', (e) => {
      if (!this.otevreny) return;
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) return this.zavri();
      // Enter na tlačítku „Další“ už tlačítko samo zmáčkne – tady jen když je fokus jinde (např. na mapě).
      if (e.key === 'Enter' && this.vyreseno && this.hraje && !e.target.closest?.('button, input, textarea, a')) {
        e.preventDefault();
        this.dalsi();
      }
    });
  }

  // ------------------------------------------------------------ obrazovky
  otevri() {
    if (!this.otevreny) this.api.zapni();
    this.otevreny = true;
    this.panel.hidden = false;
    document.body.classList.add('kviz-otevreny');
    this.ukazNastaveni();
  }

  zavri() {
    if (!this.otevreny) return;
    this.uklid();
    this.hraje = false;
    this.otevreny = false;
    this.panel.hidden = true;
    document.body.classList.remove('kviz-otevreny');
    this.api.vypni();
  }

  obrazovka(...obsah) {
    this.panel.replaceChildren(
      h('button', { type: 'button', class: 'zavrit', 'aria-label': 'Ukončit kvíz', onclick: () => this.zavri() }, '×'),
      ...obsah.filter(Boolean));
  }

  ukazNastaveni() {
    this.hraje = false;
    this.uklid();
    const n = this.nastaveni;
    const volba = (skupina, hodnoty, popisky) => h('div', { class: 'kviz-volby', role: 'radiogroup', 'aria-label': skupina },
      ...Object.entries(hodnoty).map(([k, v]) => h('button', {
        type: 'button', role: 'radio', class: 'kviz-volba', 'aria-checked': String(n[skupina] === k),
        onclick: () => { n[skupina] = k; uloz('globus-kviz', n); this.ukazNastaveni(); },
      }, typeof v === 'string' ? v : h('span', {}, h('strong', {}, v.nazev), popisky ? h('small', {}, v.popis) : null))));
    const oblasti = Object.fromEntries(Object.entries(this.api.oblasti).map(([k, o]) => [k, o.nazev]));
    const rekord = this.rekordy[this.klicRekordu()];
    const pocet = this.vyberStaty().length;
    this.obrazovka(
      h('p', { class: 'nadtitul' }, 'Kvíz · slepá mapa'),
      h('h2', {}, 'Znáš státy světa?'),
      volba('rezim', REZIMY, true),
      h('h3', {}, 'Oblast'),
      volba('oblast', oblasti),
      h('h3', {}, 'Obtížnost'),
      volba('uroven', UROVNE),
      h('p', { class: 'kviz-info' }, `${Math.min(POCET_OTAZEK, pocet)} otázek z ${pocet} států`,
        rekord ? ` · tvůj rekord ${rekord.body} z ${rekord.z}` : ''),
      h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.start() }, 'Začít kvíz'));
  }

  vyberStaty() {
    const { oblast, uroven } = this.nastaveni;
    return Object.entries(this.api.info())
      .filter(([, s]) => s.stat && (oblast === '07_Cely_svet' || s.atlas?.includes(oblast)))
      .filter(([, s]) => uroven === 'vse' || (s.rozloha ?? Infinity) >= MALY_STAT)
      .map(([id, s]) => ({ id, ...s }));
  }

  klicRekordu() {
    const { rezim, oblast, uroven } = this.nastaveni;
    return `${rezim}|${oblast}|${uroven}`;
  }

  // ------------------------------------------------------------ hra
  start() {
    this.vsechny = this.vyberStaty();
    if (!this.vsechny.length) return;
    this.otazky = zamichej(this.vsechny).slice(0, POCET_OTAZEK);
    this.poradi = 0;
    this.body = 0;
    this.chyby = [];
    this.hraje = true;
    if (this.nastaveni.rezim === 'najdi') {
      const o = this.api.oblasti[this.nastaveni.oblast];
      this.map.flyTo({
        center: o.center, zoom: this.api.zoomCeleZeme() + (o.zoom - 1.4), pitch: 0, bearing: 0,
        offset: this.api.posun(), duration: 1600,
      });
    }
    this.otazka();
  }

  otazka() {
    this.uklid();
    if (this.poradi >= this.otazky.length) return this.vysledek();
    this.cil = this.otazky[this.poradi];
    this.pokusy = 0;
    this.vyreseno = false;
    const hlava = h('div', { class: 'kviz-hlava' },
      h('span', {}, `Otázka ${this.poradi + 1} z ${this.otazky.length}`),
      this.pocitadlo = h('span', { class: 'kviz-body' }, `★ ${this.body}`));
    const prubeh = h('div', { class: 'kviz-prubeh', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': this.otazky.length, 'aria-valuenow': this.poradi },
      h('span', { style: `width:${(this.poradi / this.otazky.length) * 100}%` }));
    this.zprava = h('p', { class: 'kviz-zprava', 'aria-live': 'polite' });
    this.tlacitka = h('div', { class: 'kviz-tlacitka' });

    if (this.nastaveni.rezim === 'najdi') {
      this.tlacitka.append(h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.ukazCil() }, 'Nevím – ukaž mi ho'));
      this.zprava.textContent = 'Klikni na ten stát na mapě. Můžeš přibližovat a otáčet.';
      this.obrazovka(hlava, prubeh,
        h('div', { class: 'kviz-ukol' },
          this.cil.iso2 ? h('img', { class: 'vlajka', src: `data/vlajky/${this.cil.iso2}.png`, alt: '', onerror: (e) => e.target.remove() }) : null,
          h('div', {}, h('p', { class: 'nadtitul' }, 'Najdi na mapě'), h('h2', {}, this.cil.name))),
        this.zprava, this.tlacitka);
    } else {
      this.oznac(this.cil.id, 'cil');
      this.pulz(this.cil);
      this.api.priletNa(this.cil.id, 4.8, 1.6);
      const moznosti = zamichej([this.cil, ...zamichej(this.vsechny.length >= 4 ? this.vsechny : Object.entries(this.api.info())
        .filter(([, s]) => s.stat).map(([id, s]) => ({ id, ...s })))
        .filter((s) => s.id !== this.cil.id).slice(0, 3)]);
      this.volby = h('div', { class: 'kviz-moznosti' }, ...moznosti.map((s) => h('button', {
        type: 'button', class: 'kviz-moznost', 'data-id': s.id, onclick: (e) => this.odpoved(s.id, e.currentTarget),
      }, s.name)));
      this.zprava.textContent = 'Který stát je na mapě zvýrazněný žlutě?';
      this.obrazovka(hlava, prubeh,
        h('div', { class: 'kviz-ukol' }, h('div', {}, h('p', { class: 'nadtitul' }, 'Poznej stát'), h('h2', {}, 'Co je to za stát?'))),
        this.zprava, this.volby, this.tlacitka);
    }
  }

  // Kliknutí do mapy (jen v režimu „Najdi stát“).
  klik(e) {
    if (!this.hraje || this.vyreseno || this.nastaveni.rezim !== 'najdi') return;
    const b = 6;
    const okoli = this.map.queryRenderedFeatures([[e.point.x - b, e.point.y - b], [e.point.x + b, e.point.y + b]], { layers: ['stat-vyber-plocha'] });
    const presne = this.map.queryRenderedFeatures(e.point, { layers: ['stat-vyber-plocha'] });
    const id = (f) => f.id ?? f.properties.id;
    if (okoli.some((f) => id(f) === this.cil.id)) return this.spravne();
    const trefa = presne[0] || okoli[0];
    if (!trefa) {
      // Po prvním přiblížení se dočítají podrobnější hranice – chvíli pak mapa nic nevrací.
      this.zprava.textContent = this.map.isSourceLoaded('staty')
        ? 'Tady je moře 🌊 – klikni na pevninu.'
        : 'Chvilku, mapa se ještě dokresluje… klikni znovu.';
      return;
    }
    this.pokusy += 1;
    const jinyStat = this.api.info()[id(trefa)];
    this.oznac(id(trefa), 'spatne', 1100);
    const zbyvaPokusu = POKUSY - this.pokusy;
    if (zbyvaPokusu <= 0) {
      this.ukazCil(`Tohle je ${jinyStat?.name || 'jiné území'}. `);
    } else {
      this.zprava.textContent = `Tohle je ${jinyStat?.name || 'jiné území'}. Zkus to znovu – ${zbyva(zbyvaPokusu)}.`;
    }
  }

  spravne() {
    this.vyreseno = true;
    const napoprve = this.pokusy === 0;
    if (napoprve) this.body += 1;
    else this.chyby.push(this.cil.name);
    this.pocitadlo.textContent = `★ ${this.body}`;
    this.oznac(this.cil.id, 'spravne');
    const mesto = this.cil.mesta?.[0];
    this.zprava.replaceChildren(
      h('strong', { class: 'kviz-ok' }, napoprve ? nahodne(POCHVALY) : 'Správně, napodruhé to vyšlo!'),
      ` ${this.cil.name}${mesto ? ` – hlavní město ${mesto}.` : '.'}`);
    this.tlacitkoDalsi();
  }

  ukazCil(uvod = '') {
    if (this.vyreseno) return;
    this.vyreseno = true;
    this.chyby.push(this.cil.name);
    this.oznac(this.cil.id, 'cil');
    this.pulz(this.cil);
    this.api.priletNa(this.cil.id, 5.5, 0.8);
    this.zprava.replaceChildren(uvod, h('strong', {}, `${this.cil.name} je tady`), ' – svítí žlutě. Příště to dáš!');
    this.tlacitkoDalsi();
  }

  odpoved(id, tlacitko) {
    if (this.vyreseno) return;
    this.vyreseno = true;
    const ok = id === this.cil.id;
    for (const b of this.volby.querySelectorAll('button')) {
      b.disabled = true;
      if (b.dataset.id === this.cil.id) b.classList.add('ok');
    }
    if (ok) {
      this.body += 1;
      this.pocitadlo.textContent = `★ ${this.body}`;
      this.oznac(this.cil.id, 'spravne');
      const mesto = this.cil.mesta?.[0];
      this.zprava.replaceChildren(h('strong', { class: 'kviz-ok' }, nahodne(POCHVALY)), mesto ? ` Hlavní město je ${mesto}.` : '');
    } else {
      tlacitko.classList.add('spatne');
      this.chyby.push(this.cil.name);
      this.zprava.replaceChildren('Kdepak, tohle je ', h('strong', {}, this.cil.name), '.');
    }
    this.tlacitkoDalsi();
  }

  tlacitkoDalsi() {
    const posledni = this.poradi + 1 >= this.otazky.length;
    const b = h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.dalsi() }, posledni ? 'Ukázat výsledek' : 'Další otázka →');
    this.tlacitka.replaceChildren(b);
    b.focus({ preventScroll: true });
  }

  dalsi() {
    this.poradi += 1;
    this.otazka();
  }

  vysledek() {
    this.hraje = false;
    this.uklid();
    const z = this.otazky.length;
    const pomer = this.body / z;
    const hvezdy = pomer >= 0.9 ? 3 : pomer >= 0.6 ? 2 : pomer >= 0.3 ? 1 : 0;
    const klic = this.klicRekordu();
    const stary = this.rekordy[klic];
    const novyRekord = !stary || this.body / z > stary.body / stary.z;
    if (novyRekord) {
      this.rekordy[klic] = { body: this.body, z };
      uloz('globus-kviz-rekordy', this.rekordy);
    }
    const hodnoceni = ['Nevadí, zkus to znovu – půjde to líp!', 'Dobrý začátek!', 'Moc pěkné!', 'Jsi mistr zeměpisu!'][hvezdy];
    this.obrazovka(
      h('p', { class: 'nadtitul' }, `Kvíz · ${this.api.oblasti[this.nastaveni.oblast].nazev}`),
      h('h2', {}, `${this.body} z ${z} napoprvé správně`),
      h('p', { class: 'kviz-hvezdy', 'aria-label': `${hvezdy} ze 3 hvězd` }, '★'.repeat(hvezdy) + '☆'.repeat(3 - hvezdy)),
      h('p', {}, hodnoceni, novyRekord && stary ? ' Nový rekord! 🎉' : ''),
      this.chyby.length ? h('div', { class: 'kviz-chyby' }, h('p', {}, 'Na tyhle se ještě podívej:'),
        h('div', { class: 'stitky' }, ...this.chyby.map((n) => h('span', { class: 'stitek' }, n)))) : null,
      h('div', { class: 'kviz-tlacitka' },
        h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.start() }, 'Hrát znovu'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.ukazNastaveni() }, 'Změnit nastavení')));
  }

  // ------------------------------------------------------------ zvýraznění na mapě
  oznac(id, stav, ms = 0) {
    if (!id) return;
    this.map.setFeatureState({ source: 'staty', id }, { kviz: stav });
    this.oznaceno.add(id);
    if (ms) {
      setTimeout(() => {
        if (this.map.getFeatureState({ source: 'staty', id })?.kviz === stav) {
          this.map.removeFeatureState({ source: 'staty', id }, 'kviz');
        }
      }, ms);
    }
  }

  // Pulzující kroužek – i malý stát (Vatikán, Malta…) je na glóbu hned vidět.
  pulz(stat) {
    this.znacka?.remove();
    const [w, s, e, n] = stat.bbox || [0, 0, 0, 0];
    const bod = stat.bod || [(w + e) / 2, (s + n) / 2];
    // Animace musí být na vnitřním prvku – MapLibre polohuje značku přes `transform` vnějšího prvku.
    const obal = h('div', { class: 'kviz-pulz-obal', 'aria-hidden': 'true' }, h('div', { class: 'kviz-pulz' }));
    this.znacka = new maplibregl.Marker({ element: obal }).setLngLat(bod).addTo(this.map);
  }

  uklid() {
    for (const id of this.oznaceno) this.map.removeFeatureState({ source: 'staty', id }, 'kviz');
    this.oznaceno.clear();
    this.znacka?.remove();
    this.znacka = null;
  }
}
