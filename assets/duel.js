// Souboj dvou hráčů na jedné obrazovce: obrazovka je rozdělená napůl, horní polovina je otočená pro hráče
// naproti. Oba vidí stejnou otázku (vlajka, hlavní město, světadíl, kdo je větší) a kdo první klepne správně,
// získá bod. Kdo klepne špatně, musí v tomhle kole počkat – odpovídat může už jen druhý.
import { h } from './dom.js?v=6cacadbb';
import { mluv } from './hlas.js?v=6cacadbb';
import { oslava, zvuk } from './efekty.js?v=6cacadbb';
import { DRUHY_SVETADIL } from './jmena-statu.js?v=6cacadbb';

const OTAZEK = 10;
const KONTINENT = { evropa: 'Evropa', asie: 'Asie', afrika: 'Afrika', severni_amerika: 'Severní Amerika', jizni_amerika: 'Jižní Amerika', oceanie: 'Austrálie a Oceánie' };
const HRACI = [{ nazev: 'Modrý', ikona: '🔵', barva: '#4fb3ff' }, { nazev: 'Červený', ikona: '🔴', barva: '#ff5d5d' }];
const nahodne = (pole) => pole[Math.floor(Math.random() * pole.length)];
function zamichej(pole) {
  const a = [...pole];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const cislo = new Intl.NumberFormat('cs-CZ');
const naKm2 = (v) => (v < 10 ? Math.round(v * 10) / 10 : Math.round(v)); // malé státy s desetinou (Vatikán 0,4 km²)

/** Otázky pro souboj ze státních údajů. vek: '5-7' | '8-10' | '11+' */
export function otazkyDuelu(info, vek = '8-10', pocet = OTAZEK) {
  const min = vek === '5-7' ? 15e6 : vek === '8-10' ? 3e6 : 0;
  const staty = Object.entries(info).filter(([, s]) => s.stat && s.iso2 && (s.obyvatel || 0) >= min).map(([id, s]) => ({ id, ...s }));
  const moznosti = vek === '5-7' ? 3 : 4;
  const druhy = vek === '5-7' ? ['vlajka', 'vlajka', 'svetadil', 'vetsi'] : ['vlajka', 'mesto', 'svetadil', 'vetsi', 'mesto'];
  const out = [];
  const pouzite = new Set();
  for (let pokus = 0; out.length < pocet && pokus < pocet * 20; pokus += 1) {
    const druh = druhy[out.length % druhy.length];
    const s = nahodne(staty);
    if (pouzite.has(`${druh}${s.id}`)) continue;
    const ostatni = zamichej(staty.filter((x) => x.id !== s.id));
    if (druh === 'vlajka') {
      out.push({ druh, otazka: 'Čí je to vlajka?', vlajka: s.iso2, odpovedi: zamichej([s.name, ...ostatni.slice(0, moznosti - 1).map((x) => x.name)]), spravne: s.name });
    } else if (druh === 'mesto') {
      const m = s.mesta?.[0];
      if (!m || m === s.name) continue;
      const jina = ostatni.map((x) => x.mesta?.[0]).filter((x) => x && x !== m).slice(0, moznosti - 1);
      out.push({ druh, otazka: `Hlavní město státu ${s.name}?`, vlajka: s.iso2, odpovedi: zamichej([m, ...jina]), spravne: m });
    } else if (druh === 'svetadil') {
      const k = KONTINENT[s.kont];
      if (!k) continue;
      // Rusko leží i v Asii – druhý světadíl se jako špatná odpověď nenabízí.
      const jine = zamichej(Object.values(KONTINENT).filter((x) => x !== k && x !== KONTINENT[DRUHY_SVETADIL[s.id]])).slice(0, moznosti - 1);
      out.push({ druh, otazka: `Na kterém světadíle je ${s.name}?`, vlajka: s.iso2, odpovedi: zamichej([k, ...jine]), spravne: k });
    } else {
      const b = ostatni.find((x) => x.rozloha && s.rozloha && Math.abs(Math.log(x.rozloha / s.rozloha)) > 0.4);
      if (!b) continue;
      const vetsi = s.rozloha > b.rozloha ? s : b;
      out.push({ druh, otazka: 'Který stát je větší?', odpovedi: zamichej([s.name, b.name]), spravne: vetsi.name,
        vysvetleni: `${vetsi.name} má ${cislo.format(naKm2(vetsi.rozloha))} km², ${(vetsi === s ? b : s).name} ${cislo.format(naKm2((vetsi === s ? b : s).rozloha))} km².` });
    }
    pouzite.add(`${druh}${s.id}`);
  }
  return out;
}

class Duel {
  constructor(api) {
    this.api = api;
    this.dialog = null;
  }

  otevri() {
    if (!this.dialog) {
      this.dialog = h('dialog', { id: 'duel', class: 'duel', 'aria-label': 'Souboj dvou hráčů' });
      this.dialog.addEventListener('close', () => clearTimeout(this.casovac));
      document.body.append(this.dialog);
    }
    this.uvod();
    if (!this.dialog.open) this.dialog.showModal();
  }

  zavri() {
    clearTimeout(this.casovac);
    this.dialog?.close();
  }

  // Obě poloviny: horní (otočená) pro hráče 2, dolní pro hráče 1.
  // Mezi polovinami ✕ po celou hru (dřív se během hry nedalo odejít jinak než klávesou Esc).
  poloviny(obsah) {
    const [nahore, dole] = [1, 0].map((i) => h('section', { class: `duel-pul duel-hrac-${i}${i === 1 ? ' otocena' : ''}`, style: `--barva:${HRACI[i].barva}`, 'aria-label': `${HRACI[i].nazev} hráč` }, ...obsah(i)));
    return [nahore, h('button', { type: 'button', class: 'zavrit duel-zavrit', 'aria-label': 'Ukončit souboj', title: 'Ukončit souboj', onclick: () => this.zavri() }, '×'), dole];
  }

  uvod() {
    clearTimeout(this.casovac);
    this.dialog.replaceChildren(...this.poloviny((i) => [
      h('p', { class: 'duel-nazev' }, `${HRACI[i].ikona} ${HRACI[i].nazev} hráč`),
      h('p', {}, 'Sedněte si naproti sobě. Kdo první klepne na správnou odpověď, získá bod.'),
      i === 0 ? h('div', { class: 'duel-tlacitka' },
        h('button', { type: 'button', class: 'tlacitko-start', autofocus: true, onclick: () => this.start() }, '▶ Začít souboj'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.zavri() }, 'Zavřít')) : null,
    ]));
  }

  start() {
    this.otazky = otazkyDuelu(this.api.info(), this.api.vek?.() || '8-10');
    this.body = [0, 0];
    this.index = -1;
    this.dalsi();
  }

  dalsi() {
    this.index += 1;
    if (this.index >= this.otazky.length) return this.konec();
    this.o = this.otazky[this.index];
    this.zamceno = [false, false];
    this.hotovo = false;
    const o = this.o;
    this.dialog.replaceChildren(...this.poloviny((i) => [
      h('div', { class: 'duel-hlava' }, h('span', {}, `${HRACI[i].ikona} ${this.body[i]} : ${this.body[1 - i]} ${HRACI[1 - i].ikona}`),
        h('span', {}, `${this.index + 1}/${this.otazky.length}`)),
      h('div', { class: 'duel-otazka' }, o.vlajka && o.druh === 'vlajka' ? h('img', { class: 'vlajka vlajka-velka', src: `data/vlajky/${o.vlajka}.png`, alt: 'Vlajka' }) : null,
        h('p', {}, o.otazka)),
      h('div', { class: `duel-odpovedi duel-odpovedi-${o.odpovedi.length}` }, ...o.odpovedi.map((t) => h('button', {
        type: 'button', class: 'duel-odpoved', 'data-hrac': i, 'data-text': t, onclick: (e) => this.odpoved(i, t, e.currentTarget),
      }, t))),
      h('p', { class: 'duel-zprava', 'aria-live': 'polite' }),
    ]));
  }

  odpoved(i, text, tlacitko) {
    if (this.hotovo || this.zamceno[i]) return;
    const ok = text === this.o.spravne;
    if (!ok) {
      this.zamceno[i] = true;
      tlacitko.classList.add('spatne');
      zvuk('chyba');
      for (const b of this.dialog.querySelectorAll(`.duel-odpoved[data-hrac="${i}"]`)) b.disabled = true;
      this.zprava(i, '❌ Vedle – teď může odpovídat jen soupeř.');
      if (this.zamceno[1 - i]) this.vyhodnot(null);
      return;
    }
    this.vyhodnot(i);
  }

  zprava(i, text) {
    const el = this.dialog.querySelector(`.duel-hrac-${i} .duel-zprava`);
    if (el) el.textContent = text;
  }

  vyhodnot(vitez) {
    this.hotovo = true;
    if (vitez != null) {
      this.body[vitez] += 1;
      zvuk('ok');
    }
    for (const b of this.dialog.querySelectorAll('.duel-odpoved')) {
      b.disabled = true;
      if (b.dataset.text === this.o.spravne) b.classList.add('spravne');
    }
    for (const i of [0, 1]) {
      const text = vitez == null ? `Nikdo – správně je ${this.o.spravne}.` : vitez === i ? '✅ Bod pro tebe!' : `⏱ Soupeř byl rychlejší – ${this.o.spravne}.`;
      this.zprava(i, `${text}${this.o.vysvetleni ? ` ${this.o.vysvetleni}` : ''}`);
      const hlava = this.dialog.querySelector(`.duel-hrac-${i} .duel-hlava span`);
      if (hlava) hlava.textContent = `${HRACI[i].ikona} ${this.body[i]} : ${this.body[1 - i]} ${HRACI[1 - i].ikona}`;
    }
    this.casovac = setTimeout(() => this.dalsi(), this.o.vysvetleni ? 3200 : 2000);
  }

  konec() {
    const [a, b] = this.body;
    const remiza = a === b;
    const vitez = a > b ? 0 : 1;
    if (!remiza) oslava();
    mluv(remiza ? `Remíza ${a} : ${b}!` : `Vyhrává ${HRACI[vitez].nazev.toLowerCase()} hráč, ${Math.max(a, b)} : ${Math.min(a, b)}!`);
    this.api.onKonec?.(this.body);
    this.dialog.replaceChildren(...this.poloviny((i) => [
      h('p', { class: 'duel-nazev' }, remiza ? '🤝 Remíza!' : vitez === i ? '🏆 Vyhrál jsi!' : '💪 Tentokrát vyhrál soupeř'),
      h('p', { class: 'duel-skore' }, `${HRACI[i].ikona} ${this.body[i]} : ${this.body[1 - i]} ${HRACI[1 - i].ikona}`),
      i === 0 ? h('div', { class: 'duel-tlacitka' },
        h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.start() }, '↺ Odveta'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.zavri() }, 'Konec')) : null,
    ]));
  }
}

let instance = null;
/** api: { info(), vek(), onKonec(body) } */
export function otevriDuel(api) {
  instance ||= new Duel(api);
  instance.api = api;
  instance.otevri();
  return instance;
}
