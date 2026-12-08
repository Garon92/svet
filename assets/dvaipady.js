// 📲 Souboj na dvou zařízeních: dva hráči, každý na svém zařízení, spojení čtyřmístným kódem.
// Oba dostanou stejnou otázku; kdo odpoví správně a rychleji, vybere si na svém glóbu jeden volný stát Evropy
// a obarví ho svou barvou (modrá = kdo hru založil, červená = kdo se připojil). Po posledním kole vyhrává,
// kdo má víc států. Hru řídí zařízení, které ji založilo; druhé posílá jen odpovědi a výběr státu.
import { posunNaMape } from './vyrez-mapy.js?v=8d0538d8';
import { h, sTvarem } from './dom.js?v=8d0538d8';
import { mluv, sHlasem } from './hlas.js?v=8d0538d8';
import { oslava, zvuk } from './efekty.js?v=8d0538d8';
import { otazkyDuelu } from './duel.js?v=8d0538d8';
import { Spojeni } from './spojeni.js?v=8d0538d8';

const KOL = 8;
const LIMIT_ODPOVEDI = 20_000;
const BARVY = ['#4fb3ff', '#ff5d5d'];
const JMENA = ['Modrý', 'Červený'];

function vPolygonu(geometrie, [x, y]) {
  const polygony = geometrie.type === 'Polygon' ? [geometrie.coordinates] : geometrie.type === 'MultiPolygon' ? geometrie.coordinates : [];
  let uvnitr = false;
  for (const poly of polygony) {
    for (const ring of poly) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i];
        const [xj, yj] = ring[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) uvnitr = !uvnitr;
      }
    }
  }
  return uvnitr;
}

// Smajlíci, které si zařízení smějí poslat (nic jiného se nezobrazí).
const SMAJLICI = ['👍', '😂', '😮', '🎉', '😅', '🙈'];

class DvaIpady {
  /** api: { map, info(), data(soubor), vek(), zastavOtaceni(), prvniPopisek(), zobrazStav(text, ms), kanal } */
  constructor(api) {
    this.api = api;
    this.map = api.map;
    this.panel = null;
    this.vybira = false;
    this.spojeni = null;
  }

  // ------------------------------------------------------------------ obrazovky
  vykresli(...obsah) {
    this.panel?.remove();
    this.panel = h('section', { class: 'panel info kviz dva-panel', 'aria-label': 'Souboj na dvou zařízeních' },
      h('button', { type: 'button', class: 'zavrit', 'aria-label': 'Ukončit hru', onclick: () => this.ukonci() }, '×'),
      h('p', { class: 'nadtitul' }, '📲 Souboj na dvou zařízeních'), ...obsah,
      this.otazky?.length && this.spojeni ? this.listaSmajliku() : null);
    document.body.append(this.panel);
  }

  // Smajlíci (E014): soupeři si během hry pošlou jen smajlíka z pevné sady – žádný volný text.
  listaSmajliku() {
    return h('div', { class: 'dva-smajliky', role: 'group', 'aria-label': 'Poslat soupeři smajlíka' },
      ...SMAJLICI.map((s) => h('button', { type: 'button', class: 'dva-smajlik', 'aria-label': `Poslat ${s}`, onclick: () => this.posliSmajlika(s) }, s)));
  }

  posliSmajlika(s) {
    if (!SMAJLICI.includes(s) || Date.now() - (this.smajlikCas || 0) < 1500) return; // nejvýš jednou za chvilku
    this.smajlikCas = Date.now();
    this.spojeni?.posli({ typ: 'smajlik', s });
    this.ukazSmajlika(s, true);
  }

  ukazSmajlika(s, odeMne = false) {
    const el = h('div', { class: `dva-smajlik-letici${odeMne ? ' muj' : ''}`, role: 'status', 'aria-label': odeMne ? `Poslal jsi ${s}` : `Soupeř posílá ${s}` }, s);
    document.body.append(el);
    setTimeout(() => el.remove(), 2600);
  }

  otevri() {
    this.ukonci(false);
    this.vykresli(
      h('p', {}, 'Hrajte každý na svém zařízení. Jeden hru založí a druhému řekne čtyřmístný kód.'),
      h('div', { class: 'kviz-tlacitka' },
        h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.zaloz() }, '➕ Založit hru'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.formularKodu() }, '🔗 Připojit se ke hře')),
      h('p', { class: 'poznamka' }, 'Zařízení si posílají zprávy přes veřejný server (MQTT) – jen odpovědi a zabrané státy, žádná jména ani nic osobního. Potřebuje internet.'));
  }

  // `kod` z odkazu nebo QR kódu (?pripojit=1234) – pole se vyplní a připojí se hned.
  formularKodu(kod = '') {
    const pole = h('input', { type: 'text', inputmode: 'numeric', pattern: '[0-9]*', maxlength: 4, class: 'dva-kod-pole', 'aria-label': 'Kód hry', placeholder: '1234', autocomplete: 'off', value: kod });
    const zprava = h('p', { class: 'kviz-zprava', 'aria-live': 'polite' });
    const pripoj = () => {
      const kod = pole.value.replace(/\D/g, '');
      if (kod.length !== 4) {
        zprava.textContent = 'Kód má 4 číslice – najdeš ho na druhém zařízení.';
        return;
      }
      this.pripoj(kod, zprava);
    };
    pole.addEventListener('keydown', (e) => { if (e.key === 'Enter') pripoj(); });
    this.vykresli(h('h2', {}, 'Napiš kód z druhého zařízení'), pole, zprava,
      h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-start', onclick: pripoj }, 'Připojit'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.otevri() }, 'Zpět')));
    if (/^\d{4}$/.test(kod)) pripoj(); else pole.focus();
  }

  novaSpojeni() {
    this.spojeni?.zavri();
    const s = new Spojeni({ kanal: !!this.api.kanal?.() });
    s.addEventListener('zprava', (e) => this.zprava(e.detail));
    s.addEventListener('odpojeno', () => this.odpojeno());
    this.spojeni = s;
    return s;
  }

  async zaloz() {
    this.ja = 0;
    const s = this.novaSpojeni();
    this.vykresli(h('p', {}, '⏳ Zakládám hru…'));
    let kod;
    for (let pokus = 0; pokus < 3 && !kod; pokus += 1) {
      try { kod = await s.zaloz(); } catch (e) { if (pokus === 2) return this.chyba(e); }
    }
    s.addEventListener('spojeno', () => this.zacni());
    // Odkaz a QR kód (E076): druhé zařízení ho naskenuje fotoaparátem (nebo otevře odkaz) a připojí se sám.
    const odkaz = `${location.origin}${location.pathname}?pripojit=${kod}`;
    // Klepnutím se QR kód zvětší (K249) – druhé zařízení ho naskenuje i z dálky; další klepnutí ho zmenší.
    const qr = h('button', { type: 'button', class: 'dva-qr', 'aria-label': 'QR kód s odkazem na hru – klepni pro zvětšení', 'aria-pressed': 'false', onclick: () => {
      qr.setAttribute('aria-pressed', String(qr.classList.toggle('dva-qr-velky')));
    } });
    import('./denik.js?v=8d0538d8').then((m) => m.qrKod(odkaz)).then((svg) => { if (svg) qr.innerHTML = svg; }).catch(() => qr.remove());
    this.odkaz = odkaz;
    this.vykresli(h('p', {}, 'Na druhém zařízení otevři Hraj → Spolu → Souboj na dvou zařízeních → Připojit se a napiš kód:'),
      h('p', { class: 'dva-kod', 'aria-label': `Kód ${kod.split('').join(' ')}` }, kod),
      h('p', { class: 'poznamka' }, 'Nebo na druhém zařízení naskenuj QR kód fotoaparátem – připojí se sám:'), qr,
      h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-sekundarni dva-odkaz', onclick: async (e) => {
        const b = e.currentTarget;
        try { await navigator.clipboard.writeText(odkaz); b.textContent = '✓ Odkaz zkopírován'; } catch { b.replaceWith(h('input', { class: 'kviz-odkaz', value: odkaz, readonly: true, 'aria-label': 'Odkaz na hru' })); }
      } }, '🔗 Kopírovat odkaz')),
      h('p', { class: 'kviz-zprava', 'aria-live': 'polite' }, '⏳ Čekám na druhého hráče…'));
    mluv(`Kód hry je ${kod.split('').join(' ')}.`);
  }

  async pripoj(kod, zprava) {
    this.ja = 1;
    const s = this.novaSpojeni();
    zprava.textContent = '⏳ Připojuji…';
    const limit = setTimeout(() => { if (!s.otevreno) zprava.textContent = '😕 Hra s tímhle kódem se nenašla. Zkontroluj kód a že je druhé zařízení na stejné obrazovce.'; }, 15_000);
    s.addEventListener('plno', () => { clearTimeout(limit); zprava.textContent = '🙅 Tahle hra už má dva hráče. Požádej o nový kód.'; });
    s.addEventListener('spojeno', () => {
      clearTimeout(limit);
      this.vykresli(h('p', {}, '✅ Spojeno! Čekám, až hra začne…'));
    });
    try {
      await s.pripoj(kod);
    } catch (e) {
      clearTimeout(limit);
      this.chyba(e);
    }
  }

  chyba(e) {
    console.warn('dva iPady', e);
    this.vykresli(h('p', {}, '😕 Spojení se nepodařilo navázat. Jsou obě zařízení připojená k internetu? (Školní nebo firemní síť někdy takové spojení blokuje.)'),
      h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.otevri() }, 'Zkusit znovu')));
  }

  odpojeno() {
    if (this.konecHry) return;
    this.vybira = false;
    this.vykresli(h('p', {}, '📴 Spojení s druhým zařízením se přerušilo.'),
      h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.otevri() }, 'Nová hra')));
  }

  // ------------------------------------------------------------------ hra (hostitel řídí)
  async zacni() {
    const info = this.api.info();
    const otazky = otazkyDuelu(info, this.api.vek?.() || '8-10', this.kol || KOL);
    const volne = Object.entries(info).filter(([, s]) => s.stat && s.kont === 'evropa').map(([id]) => id);
    const zprava = { typ: 'start', otazky, volne };
    this.spojeni.posli(zprava);
    this.zprava(zprava, true);
  }

  // Zpráva od soupeře (nebo vlastní, když jsem hostitel).
  zprava(z, odeMne = false) {
    if (!z || typeof z.typ !== 'string') return;
    const hostitel = this.ja === 0;
    if (z.typ === 'start' && (odeMne || !hostitel)) {
      if (!Array.isArray(z.otazky) || !Array.isArray(z.volne)) return;
      this.otazky = z.otazky.slice(0, 20);
      this.volne = new Set(z.volne.filter((id) => typeof id === 'string'));
      this.vlastnik = {};
      this.body = [0, 0];
      this.konecHry = false;
      this.pripravMapu();
      this.kolo(0);
      this.map.flyTo({ center: [15, 52], offset: posunNaMape(this.map), zoom: 2.9, pitch: 0, bearing: 0, duration: 1400 });
    } else if (z.typ === 'odpoved' && hostitel && !odeMne) {
      this.zapisOdpoved(1, z);
    } else if (z.typ === 'vysledek' && !hostitel) {
      this.ukazVysledek(z);
    } else if (z.typ === 'zabrat' && hostitel && !odeMne) {
      if (this.cekamNaVyber === 1) this.zaber(1, z.id);
    } else if (z.typ === 'mapa' && !hostitel) {
      this.vlastnik = z.vlastnik && typeof z.vlastnik === 'object' ? z.vlastnik : {};
      this.body = Array.isArray(z.body) ? z.body : this.body;
      this.obarvi();
      if (Number.isInteger(z.dalsi)) this.kolo(z.dalsi);
    } else if (z.typ === 'smajlik' && !odeMne) {
      if (SMAJLICI.includes(z.s)) this.ukazSmajlika(z.s);
    } else if (z.typ === 'konec' && !hostitel) {
      this.vlastnik = z.vlastnik || this.vlastnik;
      this.obarvi();
      this.konec();
    }
  }

  pripravMapu() {
    const m = this.map;
    this.api.zastavOtaceni?.();
    if (!m.getLayer('dva-plochy')) {
      m.addLayer({
        id: 'dva-plochy', type: 'fill', source: 'staty',
        paint: { 'fill-color': ['match', ['coalesce', ['feature-state', 'dva'], 0], 1, BARVY[0], 2, BARVY[1], 'rgba(0,0,0,0)'], 'fill-opacity': 0.62 },
      }, m.getLayer(this.api.prvniPopisek?.()) ? this.api.prvniPopisek() : undefined);
    }
    m.setLayoutProperty('dva-plochy', 'visibility', 'visible');
    this.obarvi(true);
  }

  obarvi(vse = false) {
    const ids = vse ? [...new Set([...this.volne, ...Object.keys(this.vlastnik)])] : Object.keys(this.vlastnik);
    for (const id of ids) this.map.setFeatureState({ source: 'staty', id }, { dva: this.vlastnik[id] != null ? this.vlastnik[id] + 1 : 0 });
  }

  skore() {
    const pocty = [0, 0];
    for (const v of Object.values(this.vlastnik)) if (v === 0 || v === 1) pocty[v] += 1;
    return pocty;
  }

  hlavicka() {
    const [a, b] = this.skore();
    return h('div', { class: 'kviz-hlava' }, h('span', { class: 'dva-ja', style: `color:${BARVY[this.ja]}` }, `Jsi ${JMENA[this.ja].toLowerCase()}`),
      h('span', {}, h('b', { style: `color:${BARVY[0]}` }, `🟦 ${a}`), ' : ', h('b', { style: `color:${BARVY[1]}` }, `${b} 🟥`)));
  }

  kolo(i) {
    this.index = i;
    this.vybira = false;
    if (i >= this.otazky.length) {
      if (this.ja === 0) {
        this.konecHry = true;
        this.spojeni.posli({ typ: 'konec', vlastnik: this.vlastnik });
        this.konec();
      }
      return;
    }
    const o = this.otazky[i];
    this.odpovedi = [null, null];
    this.mojeOdpoved = null;
    this.zacatek = performance.now();
    this.zpravaEl = h('p', { class: 'kviz-zprava', 'aria-live': 'polite' }, 'Kdo odpoví správně a rychleji, zabere si stát.');
    this.vykresli(this.hlavicka(),
      h('p', { class: 'nadtitul' }, `Otázka ${i + 1} z ${this.otazky.length}`),
      h('div', { class: 'kviz-ukol' }, o.vlajka && o.druh === 'vlajka' ? h('img', { class: 'vlajka vlajka-velka', src: `data/vlajky/${o.vlajka}.png`, alt: 'Vlajka' }) : null, h('h2', {}, o.otazka)),
      h('div', { class: 'kviz-moznosti' }, ...o.odpovedi.map((t) => sHlasem(h('button', { type: 'button', class: 'kviz-moznost', 'data-text': t, onclick: (e) => this.odpovez(t, e.currentTarget) }, t), String(t)))),
      this.zpravaEl);
    if (this.ja === 0) {
      clearTimeout(this.limit);
      // limitOdpovedi: test na pomalém stroji si čas na odpověď prodlouží (jinak platí 20 s).
      this.limit = setTimeout(() => this.vyhodnot(), this.limitOdpovedi || LIMIT_ODPOVEDI);
    }
  }

  odpovez(text, tlacitko) {
    if (this.mojeOdpoved) return;
    const cas = Math.round(performance.now() - this.zacatek);
    this.mojeOdpoved = { text, cas };
    for (const b of this.panel.querySelectorAll('.kviz-moznost')) b.disabled = true;
    tlacitko.classList.add('vybrana');
    this.zpravaEl.textContent = '⏳ Čekám na soupeře…';
    const z = { typ: 'odpoved', i: this.index, text, cas };
    if (this.ja === 0) this.zapisOdpoved(0, z);
    else this.spojeni.posli(z);
  }

  zapisOdpoved(kdo, z) {
    if (z.i !== this.index || this.odpovedi[kdo] || typeof z.text !== 'string') return;
    this.odpovedi[kdo] = { text: z.text, cas: Math.max(0, Number(z.cas) || LIMIT_ODPOVEDI) };
    if (this.odpovedi[0] && this.odpovedi[1]) this.vyhodnot();
  }

  vyhodnot() {
    if (this.ja !== 0 || this.vyhodnoceno === this.index) return;
    this.vyhodnoceno = this.index;
    clearTimeout(this.limit);
    const o = this.otazky[this.index];
    const spravne = [0, 1].filter((k) => this.odpovedi[k]?.text === o.spravne).sort((a, b) => this.odpovedi[a].cas - this.odpovedi[b].cas);
    const vitez = spravne.length ? spravne[0] : null;
    const zabratelne = [...this.volne].filter((id) => this.vlastnik[id] == null);
    const z = { typ: 'vysledek', i: this.index, vitez: zabratelne.length ? vitez : null, spravne: o.spravne, odpovedi: this.odpovedi };
    this.spojeni.posli(z);
    this.ukazVysledek(z);
  }

  ukazVysledek(z) {
    const o = this.otazky[this.index];
    for (const b of this.panel?.querySelectorAll('.kviz-moznost') || []) {
      b.disabled = true;
      if (b.dataset.text === o.spravne) b.classList.add('spravne');
      else if (b.classList.contains('vybrana')) b.classList.add('spatne');
    }
    const ja = this.ja;
    if (z.vitez === ja) {
      zvuk('ok');
      this.vybira = true;
      this.cekamNaVyber = ja;
      this.zpravaEl.textContent = '✅ Byl jsi rychlejší! Klepni na glóbu na volný stát Evropy, který chceš zabrat.';
      mluv('Byl jsi rychlejší! Vyber si stát.');
    } else if (z.vitez === 1 - ja) {
      zvuk('chyba');
      this.zpravaEl.textContent = `⏱ Soupeř byl rychlejší (správně: ${o.spravne}). Teď si vybírá stát…`;
    } else {
      this.zpravaEl.textContent = `Nikdo neodpověděl správně – správně je ${o.spravne}.`;
    }
    if (this.ja === 0) {
      if (z.vitez == null) this.pozdeji(() => this.dalsiKolo(), 2500);
      else this.cekamNaVyber = z.vitez;
    }
  }

  pozdeji(fn, ms) {
    clearTimeout(this.casovac);
    this.casovac = setTimeout(fn, ms);
  }

  // Klepnutí do mapy, když vybírám stát.
  async klik(e) {
    if (!this.vybira) return;
    const bod = [e.lngLat.lng, e.lngLat.lat];
    const geo = await this.api.data('staty_hruby.json');
    const f = geo.features.find((x) => this.volne.has(x.properties.id) && vPolygonu(x.geometry, bod));
    if (!f) {
      this.zpravaEl.textContent = '👉 Klepni na stát v Evropě.';
      return;
    }
    const id = f.properties.id;
    if (this.vlastnik[id] != null) {
      this.zpravaEl.textContent = `${this.api.info()[id]?.name || 'Tenhle stát'} už je zabraný – vyber jiný.`;
      return;
    }
    this.vybira = false;
    if (this.ja === 0) this.zaber(0, id);
    else {
      this.zpravaEl.textContent = `Zabírám: ${this.api.info()[id]?.name || id}…`;
      this.spojeni.posli({ typ: 'zabrat', id });
    }
  }

  // Hostitel zapíše zabraný stát a pošle novou mapu.
  zaber(kdo, id) {
    if (this.cekamNaVyber !== kdo || typeof id !== 'string' || !this.volne.has(id) || this.vlastnik[id] != null) {
      if (kdo === 0) this.vybira = true;
      return;
    }
    this.cekamNaVyber = null;
    this.vlastnik[id] = kdo;
    this.obarvi();
    this.api.zobrazStav?.(`${kdo === 0 ? '🟦' : '🟥'} ${JMENA[kdo]} zabral: ${this.api.info()[id]?.name || id}`, 2500);
    this.pozdeji(() => this.dalsiKolo(), 1500);
  }

  dalsiKolo() {
    const dalsi = this.index + 1;
    if (dalsi < this.otazky.length) this.spojeni.posli({ typ: 'mapa', vlastnik: this.vlastnik, dalsi });
    this.kolo(dalsi);
  }

  konec() {
    this.konecHry = true;
    this.vybira = false;
    const [a, b] = this.skore();
    const moje = this.ja === 0 ? a : b;
    const jeho = this.ja === 0 ? b : a;
    const text = moje === jeho ? `Remíza ${moje} : ${jeho}!` : moje > jeho ? `Vyhrál jsi! Máš ${sTvarem(moje, 'stát', 'státy', 'států')}, soupeř ${jeho}.` : `Tentokrát vyhrál soupeř – ${jeho} : ${moje}.`;
    if (moje > jeho) oslava();
    mluv(text);
    this.vykresli(this.hlavicka(), h('h2', {}, moje > jeho ? '🏆 Vítězství!' : moje === jeho ? '🤝 Remíza' : '💪 Příště to vyjde'), h('p', {}, text),
      h('div', { class: 'kviz-tlacitka' },
        this.ja === 0 ? h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.zacni() }, '↺ Odveta') : h('p', {}, 'Odvetu může spustit ten, kdo hru založil.'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.ukonci() }, 'Konec')));
  }

  ukonci(vse = true) {
    clearTimeout(this.limit);
    clearTimeout(this.casovac);
    this.vybira = false;
    this.konecHry = true;
    this.spojeni?.zavri();
    this.spojeni = null;
    if (this.map.getLayer('dva-plochy')) {
      this.map.setLayoutProperty('dva-plochy', 'visibility', 'none');
      for (const id of Object.keys(this.vlastnik || {})) this.map.setFeatureState({ source: 'staty', id }, { dva: 0 });
    }
    if (vse) {
      this.panel?.remove();
      this.panel = null;
    }
  }
}

let instance = null;
export function dvaIpady(api) {
  instance ||= new DvaIpady(api);
  instance.api = api;
  return instance;
}
