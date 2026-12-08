// Dalekohled: skutečné snímky noční oblohy (Aladin Lite z CDS Strasbourg – barevná mozaika Mléčné dráhy
// Axela Mellingera, po přiblížení přehled DSS2), souhvězdí s českými názvy, jasné hvězdy a galaxie, mlhoviny
// a hvězdokupy s povídáním pro děti. Díváme se ze Země ven, jako na planetáriu: zobrazení „rybí oko“ (STG)
// a nejvýš 130° najednou – celá obloha jako koule by děti mátla; další oddálení dalekohled odloží (zpátky,
// odkud se otevřel). Knihovna (2,6 MB) se načte až při prvním otevření, snímky jdou z internetu.
import { h, hlavaSbalovaci, nastavSbaleni, tlacitkoSbalit } from './dom.js?v=c326f405';
import { nactiAstronomy } from './nebe.js?v=c326f405';
import { ctiSam, tlacitkoCti } from './hlas.js?v=c326f405';

const PRUZKUM_SIROKY = 'P/Mellinger/color';
const PRUZKUM_DETAIL = 'P/DSS2/color';
const ZNAKY = { galaxie: '🌌', mlhovina: '☁️', hvězdokupa: '✨', 'černá díra': '🕳️', hvezda: '⭐', souhvězdí: '✳️' };
// Postavy souhvězdí (ikonka u názvu) a krátké pověsti – klepnutím na název souhvězdí.
const POSTAVY = {
  Ori: '🏹', UMa: '🐻', UMi: '🐻', Sco: '🦂', Leo: '🦁', Tau: '🐂', Gem: '👬', Cnc: '🦀', Vir: '👧', Lib: '⚖️', Sgr: '🏹', Cap: '🐐', Aqr: '🏺',
  Psc: '🐟', Ari: '🐏', Cyg: '🦢', Aql: '🦅', Lyr: '🎵', Peg: '🐎', Cas: '👑', Cep: '👑', And: '👸', Per: '⚔️', Dra: '🐉', CMa: '🐕', CMi: '🐕',
  Del: '🐬', Mon: '🦄', Hya: '🐍', Her: '💪', Cru: '✝️', Aur: '🐐', Cet: '🐋', Col: '🕊️', Lup: '🐺', Lep: '🐇', Lyn: '🐈', Cam: '🦒', Vul: '🦊',
  Car: '⛵', Pup: '⛵', Vel: '⛵', Phe: '🔥', Tuc: '🐦', Pav: '🦚', Gru: '🐦', Crv: '🐦', Equ: '🐴', Sge: '➹', Oph: '🐍', Ser: '🐍', Cen: '🐎', Boo: '🐄',
};
const ZVERETNIK = 'Je to jedno z 12 souhvězdí zvířetníku – Slunce jimi během roku postupně prochází (a navíc i souhvězdím Hadonoše).';
const POVESTI = {
  Ori: 'Orion byl obří lovec. Na obloze má pás ze tří hvězd a vztyčený kyj. Pronásleduje ho Štír – proto spolu nikdy nejsou na obloze zároveň.',
  UMa: 'Sedm jasných hvězd tvoří Velký vůz. Podle řecké báje se v medvědici proměnila nymfa Kallistó.',
  UMi: 'Na konci jejího ocasu je Polárka – hvězda, která celou noc ukazuje k severu.',
  Sco: 'Štír, který podle báje uštkl lovce Oriona. Jeho rudé srdce je hvězda Antares. ' + ZVERETNIK,
  Leo: 'Lev, kterého podle báje přemohl Herkules. Jeho srdce je hvězda Regulus. ' + ZVERETNIK,
  Tau: 'Býk, ve kterého se proměnil bůh Zeus. Oko Býka je oranžový Aldebaran a na hřbetě nese Plejády. ' + ZVERETNIK,
  Gem: 'Dvojčata Kastor a Pollux – ve skutečnosti jsou ty dvě hvězdy od sebe daleko. ' + ZVERETNIK,
  Cyg: 'Labuť, která letí podél Mléčné dráhy. Říká se jí i Severní kříž.',
  Lyr: 'Lyra pěvce Orfea, který hrál tak krásně, že ho poslouchala i zvířata a stromy. Nejjasnější je modrobílá Vega.',
  Cas: 'Královna Kasiopeja na trůnu – na obloze tvoří písmeno W.',
  And: 'Princezna Andromeda, kterou zachránil hrdina Perseus. Je v ní nejbližší velká galaxie.',
  Per: 'Hrdina Perseus, který porazil Medúzu. Jeho hvězda Algol pravidelně slábne – jako by mrkala.',
  Her: 'Silák Herkules, který vykonal dvanáct těžkých úkolů. Je v něm slavná kulová hvězdokupa.',
  CMa: 'Lovecký pes Oriona. Jeho hvězda Sirius je nejjasnější na celé noční obloze.',
  CMi: 'Malý pes – druhý lovecký pes Oriona. Jeho hvězda Procyon svítí nedaleko Siria.',
  Peg: 'Okřídlený kůň Pegas. Tři jeho hvězdy spolu s jednou hvězdou Andromedy tvoří na podzimní obloze velký čtverec.',
  Dra: 'Drak, který podle báje hlídal zlatá jablka. Vine se mezi Velkou a Malou medvědicí.',
  Cru: 'Malé souhvězdí jižní oblohy – podle něj námořníci hledali jih. Z Česka ho neuvidíš.',
  Aql: 'Orel, který nosil bohu Diovi blesky. Jeho hvězda Altair je vrcholem Letního trojúhelníku.',
  Cnc: 'Rak, kterého podle báje rozšlápl Herkules. Je v něm hvězdokupa Jesličky. ' + ZVERETNIK,
  Vir: 'Panna s klasem obilí – nejjasnější hvězda Spika znamená klas. ' + ZVERETNIK,
  Lib: 'Váhy – jediné souhvězdí zvířetníku, které není zvíře ani člověk. ' + ZVERETNIK,
  Sgr: 'Střelec – kentaur s lukem. Směrem k němu je střed naší Galaxie. ' + ZVERETNIK,
  Cap: 'Kozoroh – napůl koza, napůl ryba. ' + ZVERETNIK,
  Aqr: 'Vodnář, který lije vodu ze džbánu. ' + ZVERETNIK,
  Psc: 'Dvě ryby svázané provázkem. ' + ZVERETNIK,
  Ari: 'Beran se zlatým rounem z báje o Argonautech. ' + ZVERETNIK,
  Aur: 'Vozka, který v náručí nese kozu – to je jasná žlutá hvězda Kapella.',
  Mon: 'Jednorožec – slabé souhvězdí uprostřed zimní Mléčné dráhy.',
};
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
    // Souhvězdí z hledání: s postavou a pověstí.
    if (cil?.souhvezdi) cil = this.kartaSouhvezdi(this.data.souhvezdi.find((x) => x.id === cil.souhvezdi) || { ...cil, id: cil.souhvezdi, la: cil.n });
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
    this.nazvy.addSources(data.souhvezdi.map((s, i) => A.source(s.bod[0], s.bod[1], { n: POSTAVY[s.id] ? `${POSTAVY[s.id]} ${s.n}` : s.n, typ: 'souhvezdi', i })));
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
    // Planety a Měsíc tam, kde jsou na obloze právě teď (astronomy-engine v zařízení).
    this.planety = A.catalog({
      name: 'Planety', shape: 'circle', sourceSize: 20, color: '#ff9f6a', displayLabel: true, labelColumn: 'n',
      labelColor: '#ffc6a6', labelFont: '700 13px system-ui, sans-serif',
    });
    this.aladin.addCatalog(this.planety);
    this.obnovPlanety();
    this.aladin.on('objectClicked', (o) => {
      const d = o?.data;
      if (d?.typ === 'planeta') return this.vyber({ n: d.n, bod: [d.ra, d.dec], fov: d.id === 'Moon' ? 3 : 1.5, druh: 'planeta', popis: d.popis }, 'objekt');
      if (d?.typ === 'hvezda') this.vyber(this.data.hvezdy[d.i], 'hvezda');
      else if (d?.typ === 'objekt') this.vyber(this.data.objekty[d.i], 'objekt');
      else if (d?.typ === 'souhvezdi') this.vyber(this.kartaSouhvezdi(this.data.souhvezdi[d.i]), 'objekt');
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

  // Souhvězdí jako objekt pro kartu: postava, pověst, přiblížení na celé souhvězdí.
  async obnovPlanety() {
    try {
      const Ast = await nactiAstronomy();
      const t = new Date();
      const pozor = new Ast.Observer(50.08, 14.42, 250);
      const PL = [['Moon', '🌙 Měsíc', 'Měsíc – náš nejbližší soused. Teď je přesně tady na obloze.'], ['Mercury', '🪨 Merkur', 'Merkur je blízko Slunce, uvidíš ho jen nízko za soumraku.'],
        ['Venus', '🌕 Venuše', 'Venuše – po Měsíci nejjasnější věc na noční obloze. Říká se jí Večernice nebo Jitřenka.'],
        ['Mars', '🔴 Mars', 'Mars svítí načervenale – podle barvy ho na obloze poznáš.'], ['Jupiter', '🟠 Jupiter', 'Jupiter – jasný a klidně svítí. Dalekohledem uvidíš i jeho měsíce.'],
        ['Saturn', '🪐 Saturn', 'Saturn – nažloutlý. Už malým dalekohledem jsou vidět prstence.'], ['Uranus', '🔵 Uran', 'Uran je tak slabý, že ho skoro neuvidíš.'],
        ['Neptune', '🔷 Neptun', 'Neptun je pouhým okem neviditelný – jen dalekohledem.']];
      this.planety.removeAll?.();
      this.planety.addSources(PL.map(([id, n, popis]) => {
        const eq = Ast.Equator(Ast.Body[id], t, pozor, true, true);
        return this.A.source(eq.ra * 15, eq.dec, { n, typ: 'planeta', id, ra: eq.ra * 15, dec: eq.dec, popis });
      }));
    } catch (e) {
      console.warn('planety na obloze', e);
    }
  }

  kartaSouhvezdi(s) {
    if (POVESTI[s.id]) this.api.onPovest?.(s.id);
    return { n: `${POSTAVY[s.id] || '✳️'} ${s.n.replace(/\u2005/g, ' ')}`, bod: s.bod, fov: 40, druh: 'souhvězdí', popis: POVESTI[s.id] || `Souhvězdí ${s.n.replace(/\u2005/g, ' ')} (latinsky ${s.la}).` };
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
    this.api.onCil?.(objekt);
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
