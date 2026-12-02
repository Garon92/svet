// Hra „Odkud hraje tohle rádio?“: zazní živé vysílání náhodného rádia ze světa a hádá se, ze kterého je státu.
// Po odpovědi glóbus přiletí k místu, odkud rádio vysílá. Pět kol; rádio, které nehraje, se tiše vymění za jiné.
// Zvuk jde přímo ze serveru rádia a pustí se až po klepnutí na „Začít“ (prohlížeč jinak zvuk nedovolí).
import { h } from './dom.js?v=db7fc20d';
import { mluv } from './hlas.js?v=db7fc20d';
import { titulek } from './titulky.js?v=db7fc20d';
import { oslava, zvuk } from './efekty.js?v=db7fc20d';

const KOL = 5;
const LIMIT = 9000; // ms – když rádio do té doby nezačne hrát, zkusí se jiné
const KLIC = 'globus-radiohra';
const nahodne = (pole) => pole[Math.floor(Math.random() * pole.length)];
function zamichej(pole) {
  const a = [...pole];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

class RadioHra {
  /** api: { radia, info(), otevriInfo(...obsah), hlavicka(nadtitul, nazev, cteni), priletNa(bod, zoom), naDnesniZemi(), vek() → '5-7'|'8-10'|'11+', onKonec(body) } */
  constructor(api) {
    this.api = api;
    this.audio = null;
    this.koren = null;
  }

  async start() {
    const { radia } = this.api;
    await radia.nacti();
    radia.zastav();
    this.api.naDnesniZemi?.();
    const info = this.api.info();
    // Státy, ze kterých je aspoň pár rádií (jinak by hra pořád pouštěla stejné).
    const podleStatu = new Map();
    radia.data.stanice.forEach((s, i) => {
      const m = radia.misto(s[0]);
      if (!m.stat?.name || !m.stat.iso2) return;
      if (!podleStatu.has(m.s)) podleStatu.set(m.s, []);
      podleStatu.get(m.s).push(i);
    });
    this.staty = [...podleStatu.entries()].filter(([, st]) => st.length >= 3).map(([id, st]) => ({ id, stanice: st, s: info[id] }));
    this.body = 0;
    this.kolo = 0;
    this.pouzite = new Set();
    this.dalsiKolo();
  }

  // Možnosti k výběru: lehčí = státy z jiných světadílů, těžší = ze stejného.
  moznosti(cil) {
    const vek = this.api.vek?.() || '8-10';
    const ostatni = this.staty.filter((x) => x.id !== cil.id);
    const jinde = ostatni.filter((x) => x.s.kont !== cil.s.kont);
    const blizko = ostatni.filter((x) => x.s.kont === cil.s.kont);
    const zdroj = vek === '5-7' ? jinde : vek === '11+' && blizko.length >= 3 ? blizko : ostatni;
    return zamichej([cil, ...zamichej(zdroj).slice(0, vek === '5-7' ? 2 : 3)]);
  }

  dalsiKolo() {
    if (this.kolo >= KOL) return this.konec();
    this.kolo += 1;
    const volne = this.staty.filter((x) => !this.pouzite.has(x.id));
    this.cil = nahodne(volne.length ? volne : this.staty);
    this.pouzite.add(this.cil.id);
    this.zkousene = new Set();
    this.vyreseno = false;
    const stav = h('p', { class: 'radiohra-stav', 'aria-live': 'polite' }, '📻 Ladím rádio…');
    const tlacitka = h('div', { class: 'radiohra-moznosti' }, ...this.moznosti(this.cil).map((x) => h('button', {
      type: 'button', class: 'radiohra-moznost', 'data-stat': x.id, onclick: (e) => this.odpoved(x, e.currentTarget),
    }, h('img', { class: 'vlajka', src: `data/vlajky/${x.s.iso2}.png`, alt: '', onerror: (e) => e.target.remove() }), x.s.name)));
    this.zprava = h('div', { class: 'radiohra-zprava', 'aria-live': 'polite' });
    this.stavEl = stav;
    this.koren = h('div', { class: 'radiohra' },
      h('p', { class: 'radiohra-kolo' }, `Kolo ${this.kolo} z ${KOL} · ⭐ ${this.body}`),
      h('div', { class: 'radiohra-poslech' }, h('span', { class: 'radiohra-vlny', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'), h('i')), stav),
      h('p', {}, 'Poslouchej – jakou řečí mluví, jakou hrají hudbu? Ze kterého státu to rádio vysílá?'),
      tlacitka,
      this.zprava,
      h('div', { class: 'info-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.pustRadio(true) }, '⏭ Jiné rádio z téhož státu')));
    this.api.otevriInfo(this.api.hlavicka('Hra s rádii', '📻 Odkud hraje tohle rádio?', 'Odkud hraje tohle rádio?'), this.koren);
    this.hlidejZavreni();
    this.pustRadio();
  }

  // Pustí náhodné rádio cílového státu; nehraje-li, zkusí další (nanejvýš 4).
  pustRadio(jine = false) {
    const { radia } = this.api;
    if (jine) this.zkousene.add(this.ted);
    const volne = this.cil.stanice.filter((i) => !this.zkousene.has(i) && !radia.nefunguje.has(i));
    if (!volne.length || this.zkousene.size >= 4) {
      this.stavEl.textContent = '📴 Rádia z tohohle státu teď nehrají – zkus hádat podle možností, nebo pokračuj dál.';
      this.zastavZvuk();
      return;
    }
    const i = nahodne(volne);
    this.ted = i;
    const s = radia.stanice(i);
    if (!this.audio) {
      this.audio = new Audio();
      this.audio.preload = 'none';
    }
    clearTimeout(this.limit);
    this.audio.onplaying = () => {
      if (this.ted !== i) return;
      clearTimeout(this.limit);
      this.stavEl.textContent = '🔊 Hraje živě!';
      titulek('📻 Hraje rádio – poslouchej, jakou řečí mluví a jakou hrají hudbu', this.audio);
      this.koren?.classList.add('hraje');
    };
    this.audio.onerror = () => { if (this.ted === i) this.nehraje(i); };
    this.audio.src = s.url;
    this.stavEl.textContent = '📻 Ladím rádio…';
    this.koren?.classList.remove('hraje');
    this.audio.play()?.catch?.((e) => {
      if (e?.name === 'AbortError') return;
      if (e?.name === 'NotAllowedError') this.stavEl.replaceChildren(h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.pustRadio() }, '▶ Pustit rádio'));
      else this.nehraje(i);
    });
    this.limit = setTimeout(() => { if (this.ted === i && !this.koren?.classList.contains('hraje')) this.nehraje(i); }, LIMIT);
  }

  nehraje(i) {
    this.zkousene.add(i);
    this.pustRadio();
  }

  odpoved(volba, tlacitko) {
    if (this.vyreseno) return;
    this.vyreseno = true;
    const ok = volba.id === this.cil.id;
    for (const b of this.koren.querySelectorAll('.radiohra-moznost')) {
      b.disabled = true;
      if (b.dataset.stat === this.cil.id) b.classList.add('spravne');
    }
    if (!ok) tlacitko.classList.add('spatne');
    if (ok) this.body += 1;
    zvuk(ok ? 'ok' : 'chyba');
    const s = this.ted != null ? this.api.radia.stanice(this.ted) : null;
    const m = s ? this.api.radia.misto(s.misto) : null;
    const text = `${ok ? 'Správně!' : `Bylo to ${this.cil.s.name}.`}${s ? ` Hrálo rádio ${s.nazev}${m?.n ? ` z místa ${m.n}` : ''}.` : ''}`;
    mluv(text);
    this.zprava.replaceChildren(h('p', { class: ok ? 'radiohra-ok' : 'radiohra-spatne' }, `${ok ? '✅' : '❌'} ${text}`),
      h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.dalsiKolo() }, this.kolo >= KOL ? 'Ukázat výsledek' : 'Další rádio →'));
    if (m?.bod) this.api.priletNa?.(m.bod, 5);
  }

  konec() {
    this.zastavZvuk();
    let rekord = 0;
    try { rekord = Number(localStorage.getItem(KLIC)) || 0; } catch { /* soukromé okno */ }
    const novy = this.body > rekord;
    if (novy) try { localStorage.setItem(KLIC, String(this.body)); } catch { /* soukromé okno */ }
    const text = this.body === KOL ? 'Všechno správně! Máš ucho jako cestovatel! 🎉' : this.body >= 3 ? 'Výborně, poznáš svět i po sluchu!' : 'Rádia z ciziny jsou těžká – zkus to znovu!';
    if (this.body === KOL) oslava();
    mluv(`${this.body} z ${KOL}. ${text}`);
    this.api.onKonec?.(this.body);
    this.koren = h('div', { class: 'radiohra' },
      h('h3', {}, `⭐ ${this.body} z ${KOL}`), h('p', {}, text, novy && rekord ? ' Nový rekord!' : ''),
      h('div', { class: 'info-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.start() }, '↺ Hrát znovu')));
    this.api.otevriInfo(this.api.hlavicka('Hra s rádii', '📻 Odkud hraje tohle rádio?', 'Odkud hraje tohle rádio?'), this.koren);
  }

  // Zavře-li se karta (křížkem, jiným místem), rádio přestane hrát.
  hlidejZavreni() {
    clearInterval(this.hlidac);
    const koren = this.koren;
    this.hlidac = setInterval(() => {
      if (koren.isConnected && !koren.closest('[hidden]')) return;
      clearInterval(this.hlidac);
      if (this.koren === koren) this.zastavZvuk();
    }, 700);
  }

  zastavZvuk() {
    clearTimeout(this.limit);
    this.ted = null;
    if (this.audio) {
      this.audio.onplaying = null;
      this.audio.onerror = null;
      this.audio.pause();
      this.audio.removeAttribute('src');
      this.audio.load();
    }
  }
}

let instance = null;
export function spustRadioHru(api) {
  instance?.zastavZvuk();
  instance = new RadioHra(api);
  return instance.start();
}
