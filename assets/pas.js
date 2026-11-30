// Cestovatelský pas: razítka za objevené státy a kraje, odznaky za úspěchy. Pamatuje si to prohlížeč.
import { h } from './dom.js?v=1b6ed888';

const KLIC = 'globus-pas';
const KONTINENTY = {
  evropa: ['Evropa', '🏰'], asie: ['Asie', '🐉'], afrika: ['Afrika', '🦁'], severni_amerika: ['Severní Amerika', '🦅'],
  jizni_amerika: ['Jižní Amerika', '🦜'], oceanie: ['Austrálie a Oceánie', '🦘'],
};

// Odznaky: `splneno(s)` dostane souhrn pasu (počty) a vrací true, když je odznak získaný.
const ODZNAKY = [
  { id: 'prvni', ikona: '🎫', nazev: 'První razítko', popis: 'Objev první stát – stačí otevřít jeho kartu.', splneno: (s) => s.staty >= 1 },
  { id: 'cestovatel', ikona: '🧳', nazev: 'Cestovatel', popis: 'Objev 10 států.', splneno: (s) => s.staty >= 10 },
  { id: 'pul-sveta', ikona: '🌍', nazev: 'Půl světa', popis: 'Objev polovinu všech států světa.', splneno: (s) => s.staty >= s.celkem / 2 },
  { id: 'cely-svet', ikona: '🏆', nazev: 'Celý svět', popis: 'Objev všechny státy světa.', splneno: (s) => s.celkem > 0 && s.staty >= s.celkem },
  ...Object.entries(KONTINENTY).map(([k, [nazev, ikona]]) => ({
    id: `kont-${k}`, ikona, nazev: `Znalec: ${nazev}`, popis: `Objev všechny státy – ${nazev}.`,
    splneno: (s) => s.kont[k] && s.kont[k].objeveno >= s.kont[k].celkem,
  })),
  { id: 'kraje', ikona: '🇨🇿', nazev: 'Znalec Česka', popis: 'Objev všech 14 krajů Česka.', splneno: (s) => s.kraje >= 14 },
  { id: 'kviz', ikona: '⭐', nazev: 'Hvězda kvízu', popis: 'Získej v kvízu 3 hvězdy.', splneno: (s) => s.kvizy3 >= 1 },
  { id: 'kviz-10', ikona: '🥇', nazev: 'Kvízový šampion', popis: 'Získej 3 hvězdy v 10 kvízech.', splneno: (s) => s.kvizy3 >= 10 },
  { id: 'vyprava', ikona: '🧭', nazev: 'Průzkumník', popis: 'Dokonči výpravu s průvodcem.', splneno: (s) => s.vypravy >= 1 },
  { id: 'vypravy', ikona: '🗺️', nazev: 'Velký průzkumník', popis: 'Dokonči všechny výpravy.', splneno: (s) => s.vypravyCelkem > 0 && s.vypravy >= s.vypravyCelkem },
  { id: 'foto', ikona: '📷', nazev: 'Bystré oko', popis: 'Ve fotokvízu se 10× trefi.', splneno: (s) => s.foto >= 10 },
  { id: 'rekordy', ikona: '🏅', nazev: 'Lovec rekordů', popis: 'Najdi v kvízu 10 rekordů Země.', splneno: (s) => s.rekordy >= 10 },
  { id: 'serie-3', ikona: '🔥', nazev: 'Tři dny v řadě', popis: 'Odpověz na otázku dne tři dny po sobě.', splneno: (s) => s.serie >= 3 },
  { id: 'serie-7', ikona: '📅', nazev: 'Celý týden', popis: 'Odpověz na otázku dne sedm dní po sobě.', splneno: (s) => s.serie >= 7 },
  { id: 'serie-30', ikona: '🌟', nazev: 'Měsíc v kuse', popis: 'Odpověz na otázku dne třicet dní po sobě.', splneno: (s) => s.serie >= 30 },
  { id: 'lekce-5', ikona: '🎒', nazev: 'Pilný žák', popis: 'Dokonči pět lekcí ve Škole.', splneno: (s) => s.lekce >= 5 },
  { id: 'lekce-vse', ikona: '🎓', nazev: 'Jednička', popis: 'Dokonči všechny lekce ve Škole na tři hvězdy.', splneno: (s) => s.lekceCelkem > 0 && s.lekceTri >= s.lekceCelkem },
];

function nacti() {
  try {
    return { staty: {}, kraje: {}, vypravy: {}, kvizy3: 0, foto: 0, rekordy: 0, odznaky: {}, ...JSON.parse(localStorage.getItem(KLIC) || '{}') };
  } catch {
    return { staty: {}, kraje: {}, vypravy: {}, kvizy3: 0, foto: 0, rekordy: 0, odznaky: {} };
  }
}

export class Pas {
  /** @param {object} api – info() → údaje o státech, vypravyCelkem, serie() → nejdelší série otázek dne, onOdznak(odznak) */
  constructor(api) {
    this.api = api;
    this.d = nacti();
  }

  uloz() {
    try { localStorage.setItem(KLIC, JSON.stringify(this.d)); } catch { /* soukromé okno */ }
  }

  souhrn() {
    const info = this.api.info();
    const staty = Object.entries(info).filter(([, s]) => s.stat);
    const kont = {};
    for (const [id, s] of staty) {
      const k = (kont[s.kont] ||= { celkem: 0, objeveno: 0 });
      k.celkem += 1;
      if (this.d.staty[id]) k.objeveno += 1;
    }
    return {
      staty: staty.filter(([id]) => this.d.staty[id]).length, celkem: staty.length, kont,
      kraje: Object.keys(this.d.kraje).length, kvizy3: this.d.kvizy3, foto: this.d.foto, rekordy: this.d.rekordy,
      vypravy: Object.keys(this.d.vypravy).length, vypravyCelkem: this.api.vypravyCelkem || 0, serie: this.api.serie?.() || 0,
      lekce: this.api.lekce?.()?.hotovo || 0, lekceTri: this.api.lekce?.()?.tri || 0, lekceCelkem: this.api.lekce?.()?.celkem || 0,
    };
  }

  // Zkontroluje odznaky a nové oznámí (jen když už jsou načtená data o státech).
  zkontroluj() {
    if (!Object.keys(this.api.info()).length) return;
    const s = this.souhrn();
    for (const o of ODZNAKY) {
      if (!this.d.odznaky[o.id] && o.splneno(s)) {
        this.d.odznaky[o.id] = new Date().toISOString().slice(0, 10);
        this.api.onOdznak?.(o);
      }
    }
    this.uloz();
  }

  stat(id, jak = 1) {
    if (!id || !this.api.info()[id]?.stat) return;
    if ((this.d.staty[id] || 0) >= jak) return;
    this.d.staty[id] = jak;
    this.zkontroluj();
  }

  kraj(id) {
    if (!id || this.d.kraje[id]) return;
    this.d.kraje[id] = 1;
    this.zkontroluj();
  }

  vyprava(id) {
    this.d.vypravy[id] = new Date().toISOString().slice(0, 10);
    this.zkontroluj();
  }

  kviz(hvezdy) {
    if (hvezdy >= 3) {
      this.d.kvizy3 += 1;
      this.zkontroluj();
    }
  }

  trefa(druh) {
    if (druh === 'foto') this.d.foto += 1;
    if (druh === 'rekordy') this.d.rekordy += 1;
    this.zkontroluj();
  }

  hotoveVypravy() {
    return this.d.vypravy;
  }

  // Sloučí pas z jiného zařízení: razítka a odznaky se sečtou (z data se vezme dřívější), počty se nezdvojí.
  slouc(jiny) {
    const d = this.d;
    for (const [id, jak] of Object.entries(jiny?.staty || {})) d.staty[id] = Math.max(d.staty[id] || 0, jak);
    for (const id of Object.keys(jiny?.kraje || {})) d.kraje[id] = 1;
    for (const [id, datum] of Object.entries(jiny?.vypravy || {})) if (!d.vypravy[id] || datum < d.vypravy[id]) d.vypravy[id] = datum;
    for (const k of ['kvizy3', 'foto', 'rekordy']) d[k] = Math.max(d[k] || 0, jiny?.[k] || 0);
    for (const [id, datum] of Object.entries(jiny?.odznaky || {})) if (!d.odznaky[id] || datum < d.odznaky[id]) d.odznaky[id] = datum;
    this.uloz();
    this.zkontroluj();
  }

  // Obsah dialogu s pasem.
  vykresli(el, { onStat, onZavri, denik = null, onPrenos = null, onRodice = null }) {
    const info = this.api.info();
    const s = this.souhrn();
    const pocetOdznaku = ODZNAKY.filter((o) => this.d.odznaky[o.id]).length;
    const radky = Object.entries(KONTINENTY).map(([k, [nazev, ikona]]) => {
      const c = s.kont[k] || { celkem: 0, objeveno: 0 };
      const razitka = Object.entries(info).filter(([, x]) => x.stat && x.kont === k)
        .sort(([, a], [, b]) => a.name.localeCompare(b.name, 'cs'));
      return h('section', { class: 'pas-kontinent' },
        h('h3', {}, `${ikona} ${nazev}`, h('span', { class: 'pas-pocet' }, `${c.objeveno} / ${c.celkem}`)),
        h('div', { class: 'pas-prubeh' }, h('span', { style: `width:${c.celkem ? (c.objeveno / c.celkem) * 100 : 0}%` })),
        h('div', { class: 'pas-razitka' }, ...razitka.map(([id, x]) => (this.d.staty[id]
          ? h('button', { type: 'button', class: 'pas-razitko', title: x.name, onclick: () => onStat(id) },
            x.iso2 ? h('img', { src: `data/vlajky/${x.iso2}.png`, alt: x.name, loading: 'lazy' }) : h('span', {}, x.name.slice(0, 2)))
          : h('span', { class: 'pas-razitko prazdne', title: 'Ještě neobjeveno' }, '?')))));
    });
    el.replaceChildren(
      h('div', { class: 'dialog-hlava' },
        h('div', {},
          h('h2', {}, '🛂 Můj cestovatelský pas'),
          h('p', {}, `Objeveno ${s.staty} ze ${s.celkem} států · ${s.kraje} ze 14 krajů Česka · ${pocetOdznaku} z ${ODZNAKY.length} odznaků`,
            s.serie ? ` · nejdelší série otázek dne: ${s.serie} 🔥. ` : '. ',
            'Stát objevíš, když otevřeš jeho kartu nebo ho správně najdeš v kvízu.')),
        h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít', onclick: onZavri }, '×'))),
      h('div', { class: 'pas-telo' },
        h('section', { class: 'pas-odznaky' },
          h('h3', {}, 'Odznaky'),
          h('div', { class: 'pas-odznaky-mrizka' }, ...ODZNAKY.map((o) => h('div', {
            class: `pas-odznak${this.d.odznaky[o.id] ? ' ziskany' : ''}`, title: o.popis,
          }, h('span', { class: 'pas-odznak-ikona', 'aria-hidden': 'true' }, this.d.odznaky[o.id] ? o.ikona : '🔒'),
          h('strong', {}, o.nazev), h('small', {}, this.d.odznaky[o.id] ? `Získáno ${new Date(this.d.odznaky[o.id]).toLocaleDateString('cs-CZ')}` : o.popis))))),
        denik,
        ...radky,
        h('p', { class: 'pas-prenos' },
          onPrenos ? h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: onPrenos }, '📲 Přenést pas a deník na jiné zařízení') : null,
          onRodice ? h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: onRodice }, '👪 Pro rodiče') : null),
        h('p', { class: 'pas-pata' },
          h('button', {
            type: 'button', class: 'odkaz-tlacitko', onclick: () => {
              if (window.confirm('Opravdu smazat celý pas? Razítka i odznaky zmizí.')) {
                this.d = { staty: {}, kraje: {}, vypravy: {}, kvizy3: 0, foto: 0, rekordy: 0, odznaky: {} };
                this.uloz();
                this.vykresli(el, { onStat, onZavri, denik, onPrenos, onRodice });
              }
            },
          }, 'Začít nový pas (smazat razítka)'))));
  }
}
