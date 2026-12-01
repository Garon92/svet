// Dalekohled: skutečné snímky noční oblohy (Aladin Lite z CDS Strasbourg – barevná mozaika Mléčné dráhy
// Axela Mellingera, po přiblížení přehled DSS2), souhvězdí s českými názvy, jasné hvězdy a galaxie, mlhoviny
// a hvězdokupy s povídáním pro děti. Díváme se ze Země ven, jako na planetáriu: zobrazení „rybí oko“ (STG)
// a nejvýš 130° najednou – celá obloha jako koule by děti mátla; další oddálení dalekohled odloží (zpátky,
// odkud se otevřel). Knihovna (2,6 MB) se načte až při prvním otevření, snímky jdou z internetu.
import { h, hlavaSbalovaci, nastavSbaleni, tlacitkoSbalit } from './dom.js?v=21c395f4';
import { ctiSam, tlacitkoCti } from './hlas.js?v=21c395f4';

const PRUZKUM_SIROKY = 'P/Mellinger/color';
const PRUZKUM_DETAIL = 'P/DSS2/color';
const ZNAKY = { galaxie: '🌌', mlhovina: '☁️', hvězdokupa: '✨', 'černá díra': '🕳️', hvezda: '⭐' };
const ZACATEK = { ra: 83.8, dec: 2, fov: 95 }; // Orion a okolí – poznají ho i malí hvězdáři
const FOV_MAX = 130;

export class Obloha {
  /** @param {object} api – data(soubor), zpet(), zpetText(), naZemi(), onOtevreno(zap), zobrazStav(text, ms) */
  constructor(api) {
    this.api = api;
    this.el = document.getElementById('obloha');
    this.panel = document.getElementById('obloha-panel');
    this.otevreno = false;
    this.aladin = null;
    this.vybrany = null;
    this.souhvezdi = true;
    this.pruzkum = PRUZKUM_SIROKY;
  }

  async otevri(cil = null) {
    this.otevreno = true;
    this.el.hidden = false;
    this.panel.hidden = false;
    this.oddaleni = 0;
    this.api.onOtevreno?.(true);
    this.vykresliPanel('nacitam');
    try {
      await this.priprav();
    } catch (e) {
      console.warn('obloha', e);
      this.vykresliPanel('chyba');
      return;
    }
    if (!this.otevreno) return;
    this.vybrany = null;
    if (cil) this.ukaz(cil);
    else {
      this.aladin.gotoRaDec(ZACATEK.ra, ZACATEK.dec);
      this.aladin.setFoV(ZACATEK.fov);
    }
    this.vykresliPanel();
    ctiSam(() => this.panel.querySelector('.obloha-uvod'), { zpozdeni: 700 });
  }

  zavri() {
    if (!this.otevreno) return;
    this.otevreno = false;
    this.el.hidden = true;
    this.panel.hidden = true;
    nastavSbaleni(this.panel, false);
    this.api.onOtevreno?.(false);
  }

  // Aladin potřebuje WebGL 2 na grafické kartě – se softwarovou grafikou (bez karty) by prohlížeč spadl.
  static umiGrafiku() {
    try {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return false;
      const info = gl.getExtension('WEBGL_debug_renderer_info');
      const karta = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return !/swiftshader|llvmpipe|software/i.test(karta);
    } catch {
      return false;
    }
  }

  async priprav() {
    if (this.aladin) return;
    if (navigator.onLine === false) throw new Error('bez internetu');
    if (!Obloha.umiGrafiku()) throw new Error('bez grafické karty');
    const [modul, data] = await Promise.all([import('./vendor/aladin-lite/aladin.js'), this.api.data('obloha.json')]);
    const A = modul.default;
    await A.init;
    this.A = A;
    this.data = data;
    this.aladin = A.aladin('#obloha-mapa', {
      survey: PRUZKUM_SIROKY, fov: ZACATEK.fov, target: `${ZACATEK.ra} ${ZACATEK.dec}`, cooFrame: 'ICRSd', projection: 'STG',
      showReticle: false, showZoomControl: false, showFullscreenControl: false, showLayersControl: false, showGotoControl: false,
      showShareControl: false, showSimbadPointerControl: false, showCooGridControl: false, showProjectionControl: false,
      showSettingsControl: false, showFrame: false, showCooLocation: false, showFov: false, showContextMenu: false, showStatusBar: false,
      backgroundColor: 'rgb(2, 4, 11)',
    });
    // Souhvězdí: čáry a české názvy.
    this.cary = A.graphicOverlay({ color: 'rgba(130, 175, 255, 0.55)', lineWidth: 1.3, name: 'Souhvězdí' });
    this.aladin.addOverlay(this.cary);
    for (const s of data.souhvezdi) for (const c of s.cary) this.cary.add(A.polyline(c));
    this.nazvy = A.catalog({
      name: 'Názvy souhvězdí', sourceSize: 1, color: 'rgba(0, 0, 0, 0)', displayLabel: true, labelColumn: 'n',
      labelColor: '#a9c8ff', labelFont: '600 13px system-ui, sans-serif',
    });
    this.aladin.addCatalog(this.nazvy);
    this.nazvy.addSources(data.souhvezdi.map((s) => A.source(s.bod[0], s.bod[1], { n: s.n })));
    // Hvězdy (žluté kroužky) a galaxie, mlhoviny, hvězdokupy (zelené) – klepnutím se ukáže povídání.
    this.hvezdy = A.catalog({
      name: 'Hvězdy', shape: 'circle', sourceSize: 16, color: '#ffd76a', displayLabel: true, labelColumn: 'n',
      labelColor: '#ffe7a8', labelFont: '600 12.5px system-ui, sans-serif',
    });
    this.objekty = A.catalog({
      name: 'Galaxie a mlhoviny', shape: 'square', sourceSize: 18, color: '#6ff0b8', displayLabel: true, labelColumn: 'n',
      labelColor: '#b6ffe0', labelFont: '600 12.5px system-ui, sans-serif',
    });
    this.aladin.addCatalog(this.hvezdy);
    this.aladin.addCatalog(this.objekty);
    this.hvezdy.addSources(data.hvezdy.map((x, i) => A.source(x.bod[0], x.bod[1], { n: x.n, typ: 'hvezda', i })));
    this.objekty.addSources(data.objekty.map((x, i) => A.source(x.bod[0], x.bod[1], { n: x.n, typ: 'objekt', i })));
    this.aladin.on('objectClicked', (o) => {
      const d = o?.data;
      if (d?.typ === 'hvezda') this.vyber(this.data.hvezdy[d.i], 'hvezda');
      else if (d?.typ === 'objekt') this.vyber(this.data.objekty[d.i], 'objekt');
    });
    this.aladin.on('zoomChanged', (fov) => this.priZoomu(fov));
    this.aladin.setFoVRange?.(0.02, FOV_MAX);
    // Kam se díváš: souhvězdí nejblíž středu pohledu (v hlavičce panelu).
    let cekani = null;
    this.aladin.on('positionChanged', () => {
      clearTimeout(cekani);
      cekani = setTimeout(() => this.ukazSmer(), 150);
    });
    this.hlidejOddaleni();
  }

  // Souhvězdí, ke kterému se díváš (nejbližší střed souhvězdí ke středu pohledu).
  smer() {
    const [ra, dec] = this.aladin.getRaDec();
    const r = Math.PI / 180;
    let nej = null;
    for (const s of this.data.souhvezdi) {
      const c = Math.sin(dec * r) * Math.sin(s.bod[1] * r) + Math.cos(dec * r) * Math.cos(s.bod[1] * r) * Math.cos((ra - s.bod[0]) * r);
      if (!nej || c > nej.c) nej = { c, n: s.n };
    }
    return nej?.n || null;
  }

  ukazSmer() {
    if (!this.otevreno || this.vybrany || !this.aladin) return;
    const span = this.panel.querySelector('.cas-hlava span');
    const n = this.smer();
    if (span && n) span.textContent = `díváš se k souhvězdí ${n}`;
  }

  // Oddalování na nejširším pohledu: poprvé nápověda, pak dalekohled odložit (zpátky, odkud se otevřel).
  hlidejOddaleni() {
    const el = document.getElementById('obloha-mapa');
    const naKraji = () => {
      const f = this.aladin.getFoV();
      return (Array.isArray(f) ? f[0] : f) >= FOV_MAX - 2;
    };
    const oddal = () => {
      if (!this.otevreno || !naKraji()) {
        this.oddaleni = 0;
        return;
      }
      const ted = performance.now();
      if (ted - (this.posledniOddaleni || 0) > 2500) this.oddaleni = 0;
      this.posledniOddaleni = ted;
      this.oddaleni += 1;
      if (this.oddaleni === 1) this.zacatekNaKraji = ted;
      if (this.oddaleni === 2) this.api.zobrazStav?.('🔭 Víc najednou dalekohled neukáže – hvězdy jsou kolem Země na všech stranách. Oddal ještě a dalekohled odložíš.', 4000);
      // Odložit až po chvíli oddalování na kraji (touchpad pošle desítky událostí najednou).
      if (this.oddaleni >= 6 && ted - this.zacatekNaKraji > 900) {
        this.oddaleni = 0;
        this.api.zpet();
      }
    };
    el.addEventListener('wheel', (e) => { if (e.deltaY > 0) oddal(); }, { passive: true, capture: true });
    this.oddalTlacitkem = () => {
      if (naKraji()) {
        // Tlačítko je jedno klepnutí: nápověda hned, odložení na druhé klepnutí.
        this.oddaleni = Math.max(this.oddaleni, 4);
        this.zacatekNaKraji = performance.now() - 1000;
        oddal();
        oddal();
      } else this.aladin.decreaseZoom?.();
    };
    document.getElementById('obloha').append(h('div', { class: 'vesmir-zoom', role: 'group', 'aria-label': 'Přiblížení' },
      h('button', { type: 'button', class: 'vesmir-zoom-tlacitko', 'aria-label': 'Přiblížit', title: 'Přiblížit', onclick: () => this.aladin.increaseZoom?.() }, '+'),
      h('button', { type: 'button', class: 'vesmir-zoom-tlacitko', 'aria-label': 'Oddálit', title: 'Oddálit', onclick: () => this.oddalTlacitkem() }, '−')));
    let stisk = null;
    el.addEventListener('touchmove', (e) => {
      if (e.touches.length !== 2) { stisk = null; return; }
      const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      stisk ??= d;
      if (d / stisk < 0.8) {
        stisk = d;
        oddal();
        oddal();
        oddal();
      }
    }, { passive: true, capture: true });
    el.addEventListener('touchend', () => { stisk = null; }, { passive: true });
  }

  // Zblízka ostřejší snímky (DSS2), zdálky barevná Mléčná dráha; názvy souhvězdí jen zdálky.
  priZoomu(fov) {
    const f = Array.isArray(fov) ? fov[0] : fov;
    const pruzkum = f < 14 ? PRUZKUM_DETAIL : f > 22 ? PRUZKUM_SIROKY : this.pruzkum;
    if (pruzkum !== this.pruzkum) {
      this.pruzkum = pruzkum;
      this.aladin.setBaseImageLayer(pruzkum);
    }
    const nazvy = this.souhvezdi && f > 12;
    if (nazvy !== this.nazvyVidet) {
      this.nazvyVidet = nazvy;
      if (nazvy) this.nazvy.show(); else this.nazvy.hide();
    }
  }

  nastavSouhvezdi(zap) {
    this.souhvezdi = zap;
    if (zap) this.cary.show(); else this.cary.hide();
    this.nazvyVidet = null;
    this.priZoomu(this.aladin.getFoV());
    this.vykresliPanel();
  }

  // Přeletět k objektu (s přiblížením na jeho velikost).
  ukaz(objekt, druh = objekt.druh ? 'objekt' : 'hvezda') {
    this.vybrany = { objekt, druh };
    const [ra, dec] = objekt.bod;
    const fov = objekt.fov || (druh === 'hvezda' ? 8 : 4);
    if (this.aladin.animateToRaDec) {
      this.aladin.animateToRaDec(ra, dec, 1.6);
      setTimeout(() => this.aladin.zoomToFoV ? this.aladin.zoomToFoV(fov, 1.6) : this.aladin.setFoV(fov), 300);
    } else {
      this.aladin.gotoRaDec(ra, dec);
      this.aladin.setFoV(fov);
    }
    this.vykresliPanel();
  }

  vyber(objekt, druh) {
    this.vybrany = { objekt, druh };
    this.vykresliPanel();
    ctiSam(() => this.panel.querySelector('.obloha-uvod'), { uvod: objekt.n, zpozdeni: 300 });
  }

  celaObloha() {
    this.vybrany = null;
    this.aladin.zoomToFoV ? this.aladin.zoomToFoV(ZACATEK.fov, 1.6) : this.aladin.setFoV(ZACATEK.fov);
    this.vykresliPanel();
  }

  vykresliPanel(stav = null) {
    const zpet = this.api.zpetText?.() || '← Zpět';
    const hlava = hlavaSbalovaci(this.panel,
      h('strong', {}, '🔭 Dalekohled'), h('span', {}, this.vybrany ? this.vybrany.objekt.n : (this.aladin && this.data && this.smer() ? `díváš se k souhvězdí ${this.smer()}` : 'noční obloha ze Země')),
      tlacitkoSbalit(this.panel),
      /vesmír/.test(zpet) ? h('button', { type: 'button', class: 'tlacitko-sekundarni', 'aria-label': 'Zavřít dalekohled a vrátit se na Zemi', onclick: () => this.api.naZemi() }, '🌍') : null,
      h('button', { type: 'button', class: 'zavrit rezim-zpet', 'aria-label': `Odložit dalekohled: ${zpet.replace('← ', '')}`, onclick: () => this.api.zpet() }, zpet));
    if (stav === 'nacitam' || stav === 'chyba') {
      this.panel.replaceChildren(hlava, h('p', { class: 'dejiny-text obloha-uvod' }, stav === 'nacitam'
        ? '🔭 Načítám snímky oblohy z dalekohledů…'
        : 'Noční obloha se nenačetla – potřebuje internet a zařízení s grafickou kartou (WebGL 2). Zkus to za chvíli znovu.'));
      return;
    }
    const v = this.vybrany;
    let telo;
    if (v) {
      const o = v.objekt;
      const uvod = h('p', { class: 'dejiny-text obloha-uvod' }, o.popis, ' ', tlacitkoCti(() => uvod, 'Přečíst'));
      telo = [
        h('p', { class: 'obloha-druh' }, `${ZNAKY[v.druh === 'hvezda' ? 'hvezda' : o.druh] || ''} ${v.druh === 'hvezda' ? 'hvězda' : o.druh}${o.vzdalenost ? ` · ${o.vzdalenost} od nás` : ''}`),
        uvod,
        h('div', { class: 'dejiny-ovladani' },
          h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.ukaz(o, v.druh) }, '🔭 Přiblížit'),
          h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.celaObloha() }, '↩ Celá obloha')),
      ];
    } else {
      telo = [
        h('p', { class: 'dejiny-text obloha-uvod' }, 'Díváš se dalekohledem ze Země na opravdovou noční oblohu – tohle jsou fotky z velkých dalekohledů. '
          + 'Hvězdy jsou kolem Země na všech stranách: táhnutím prstu se rozhlížíš, roztažením přibližuješ. Modré čáry spojují hvězdy do souhvězdí. '
          + 'Pás plný hvězd je Mléčná dráha – naše Galaxie zevnitř. Žluté kroužky jsou jasné hvězdy, zelené čtverečky galaxie a mlhoviny – klepni na ně.'),
      ];
    }
    const zajimavosti = this.data ? this.data.objekty : [];
    const souhvezdi = h('button', { type: 'button', class: 'tlacitko-sekundarni', 'aria-pressed': String(this.souhvezdi), onclick: () => this.nastavSouhvezdi(!this.souhvezdi) },
      this.souhvezdi ? '✳️ Bez souhvězdí' : '✳️ Souhvězdí');
    if (v) telo.at(-1).append(souhvezdi);
    this.panel.replaceChildren(hlava, ...telo,
      h('div', { class: 'obloha-zajimavosti', role: 'group', 'aria-label': 'Zajímavosti na obloze' },
        ...(v ? [] : [souhvezdi]),
        ...zajimavosti.map((o) => h('button', { type: 'button', class: 'stitek', onclick: () => this.ukaz(o, 'objekt') }, `${ZNAKY[o.druh] || ''} ${o.n}`))),
      h('p', { class: 'dejiny-zdroj' }, 'Snímky oblohy: Aladin Lite (CDS, Štrasburk) – Mléčná dráha A. Mellinger, přehled DSS2; souhvězdí d3-celestial.'));
  }
}
