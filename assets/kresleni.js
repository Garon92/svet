// Kreslení po glóbu: prstem nebo myší (trasa výletu, zakroužkovat moře…). Čáry se drží místa na Zemi, glóbus se
// během kreslení nehýbe. Kresby si pamatuje prohlížeč (jen v tomhle zařízení); jdou smazat a vrátit o krok.
import { h } from './dom.js?v=7c8ba87d';

const KLIC = 'globus-kresby';
const BARVY = [['#ff4d4d', 'červená'], ['#ffd54a', 'žlutá'], ['#4fb3ff', 'modrá'], ['#5be37d', 'zelená'], ['#ffffff', 'bílá'], ['#b06bff', 'fialová']];
// Razítka (E093): klepnutí na glóbus položí obrázek. Emoji se kreslí do obrázku mapy – písmo mapy emoji neumí.
const RAZITKA = [['🦁', 'lev'], ['🐘', 'slon'], ['🐧', 'tučňák'], ['🐳', 'velryba'], ['🦒', 'žirafa'], ['🏰', 'hrad'], ['🏠', 'domov'],
  ['⭐', 'hvězda'], ['❤️', 'srdce'], ['✈️', 'letadlo'], ['⛵', 'loďka'], ['🌋', 'sopka']];
const idRazitka = (e) => `razitko-${[...e].map((c) => c.codePointAt(0).toString(16)).join('-')}`;

function nacti() {
  try { return JSON.parse(localStorage.getItem(KLIC) || '[]'); } catch { return []; }
}

class Kresleni {
  constructor({ map, zobrazStav }) {
    this.map = map;
    this.zobrazStav = zobrazStav;
    this.cary = nacti();
    this.barva = BARVY[0][0];
    this.razitko = null;
    this.aktivni = false;
    this.panel = null;
    this.pridejVrstvy();
  }

  pridejVrstvy() {
    if (this.map.getSource('kresba')) return;
    this.map.addSource('kresba', { type: 'geojson', data: this.data() });
    this.map.addLayer({
      id: 'kresba', type: 'line', source: 'kresba', layout: { 'line-cap': 'round', 'line-join': 'round' },
      // Tloušťka čáry (B036): u pera (Apple Pencil) podle přítlaku – vlastnost tl, jinak 1.
      paint: {
        'line-color': ['get', 'barva'], 'line-opacity': 0.95,
        'line-width': ['interpolate', ['linear'], ['zoom'], 1, ['*', 3, ['coalesce', ['get', 'tl'], 1]], 8, ['*', 5, ['coalesce', ['get', 'tl'], 1]]],
      },
    });
    for (const [e] of RAZITKA) this.obrazek(e);
    this.map.addSource('kresba-razitka', { type: 'geojson', data: this.dataRazitek() });
    this.map.addLayer({
      id: 'kresba-razitka', type: 'symbol', source: 'kresba-razitka',
      layout: { 'icon-image': ['get', 'ikona'], 'icon-size': ['interpolate', ['linear'], ['zoom'], 1, 0.8, 8, 1.25], 'icon-allow-overlap': true, 'icon-ignore-placement': true },
    });
  }

  obrazek(e) {
    const id = idRazitka(e);
    if (this.map.hasImage(id)) return;
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.font = '48px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(e, 32, 36);
    this.map.addImage(id, g.getImageData(0, 0, 64, 64), { pixelRatio: 2 });
  }

  dataRazitek() {
    return {
      type: 'FeatureCollection',
      features: this.cary.filter((c) => c.razitko && c.bod).map((c) => ({ type: 'Feature', properties: { ikona: idRazitka(c.razitko) }, geometry: { type: 'Point', coordinates: c.bod } })),
    };
  }

  data(rozkreslena = null) {
    const cary = rozkreslena ? [...this.cary, rozkreslena] : this.cary;
    return { type: 'FeatureCollection', features: cary.filter((c) => c.body?.length > 1).map((c) => ({ type: 'Feature', properties: { barva: c.barva, tl: c.tl || 1 }, geometry: { type: 'LineString', coordinates: c.body } })) };
  }

  uloz() {
    try { localStorage.setItem(KLIC, JSON.stringify(this.cary.slice(-200))); } catch { /* soukromé okno nebo plné úložiště */ }
    this.map.getSource('kresba')?.setData(this.data());
    this.map.getSource('kresba-razitka')?.setData(this.dataRazitek());
  }

  zapni() {
    if (this.aktivni) return;
    this.aktivni = true;
    const m = this.map;
    for (const k of ['dragPan', 'dragRotate', 'touchZoomRotate', 'doubleClickZoom', 'touchPitch']) m[k]?.disable();
    document.body.classList.add('kresli');
    const kontejner = m.getCanvasContainer();
    let cara = null;
    let posledni = null;
    const bod = (e) => {
      const r = kontejner.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    // Guma (B037): smaže čáru nebo razítko, přes které prst přejede (na obrazovce do pár bodů).
    const odUsecky = ([px, py], [ax, ay], [bx, by]) => {
      const dx = bx - ax;
      const dy = by - ay;
      const t = dx || dy ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy))) : 0;
      return Math.hypot(ax + t * dx - px, ay + t * dy - py);
    };
    const gumuj = (p) => {
      const blizko = (c) => {
        if (c.razitko) { const q = m.project(c.bod); return Math.hypot(q.x - p[0], q.y - p[1]) < 26; }
        const body = (c.body || []).map((b) => { const q = m.project(b); return [q.x, q.y]; });
        return body.some((q, i) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 14 || (i > 0 && odUsecky(p, body[i - 1], q) < 12));
      };
      const pred = this.cary.length;
      this.cary = this.cary.filter((c) => !blizko(c));
      if (this.cary.length !== pred) this.uloz();
    };
    this.dolu = (e) => {
      if (e.button > 0) return;
      e.preventDefault();
      try { kontejner.setPointerCapture(e.pointerId); } catch { /* nic */ }
      const p = bod(e);
      if (this.guma) {
        this.gumuje = true;
        gumuj(p);
        return;
      }
      if (this.razitko) {
        this.cary.push({ razitko: this.razitko, bod: m.unproject(p).toArray().map((x) => Math.round(x * 1e4) / 1e4) });
        this.uloz();
        return;
      }
      posledni = p;
      cara = { barva: this.barva, body: [m.unproject(p).toArray()] };
      // Pero: průměrný přítlak během tahu → tloušťka 0,5× (lehce) až 2× (silně). Prst a myš kreslí jako dřív.
      if (e.pointerType === 'pen' && e.pressure > 0) { cara.tlak = [e.pressure, 1]; cara.tl = sila(e.pressure); }
    };
    this.pohyb = (e) => {
      if (this.gumuje) { gumuj(bod(e)); return; }
      if (!cara) return;
      const p = bod(e);
      if (Math.hypot(p[0] - posledni[0], p[1] - posledni[1]) < 3) return;
      posledni = p;
      cara.body.push(m.unproject(p).toArray());
      if (cara.tlak && e.pressure > 0) {
        cara.tlak = [cara.tlak[0] + e.pressure, cara.tlak[1] + 1];
        cara.tl = sila(cara.tlak[0] / cara.tlak[1]);
      }
      m.getSource('kresba')?.setData(this.data(cara));
    };
    this.nahoru = () => {
      this.gumuje = false;
      if (cara && cara.body.length > 1) {
        const { tlak, ...hotova } = cara; // průběžný součet přítlaku se neukládá
        this.cary.push(hotova);
        this.uloz();
      }
      cara = null;
    };
    kontejner.addEventListener('pointerdown', this.dolu);
    kontejner.addEventListener('pointermove', this.pohyb);
    kontejner.addEventListener('pointerup', this.nahoru);
    kontejner.addEventListener('pointercancel', this.nahoru);
    this.ukazPanel();
    this.zobrazStav?.('✏️ Kresli prstem po glóbu. Glóbus se teď nehýbe – až budeš hotový, klepni na „✓ Hotovo“.', 6000);
  }

  vypni() {
    if (!this.aktivni) return;
    this.aktivni = false;
    const m = this.map;
    for (const k of ['dragPan', 'dragRotate', 'touchZoomRotate', 'doubleClickZoom', 'touchPitch']) m[k]?.enable();
    document.body.classList.remove('kresli');
    const kontejner = m.getCanvasContainer();
    kontejner.removeEventListener('pointerdown', this.dolu);
    kontejner.removeEventListener('pointermove', this.pohyb);
    kontejner.removeEventListener('pointerup', this.nahoru);
    kontejner.removeEventListener('pointercancel', this.nahoru);
    this.panel?.remove();
    this.panel = null;
  }

  ukazPanel() {
    this.panel?.remove();
    // Barvy a razítka jsou jedna skupina – vybrané je vždy jen jedno (barva = kreslí se čára, razítko = klepnutí ho položí).
    const oznac = (tl) => { for (const x of this.panel.querySelectorAll('.kresleni-barva, .kresleni-razitko')) x.setAttribute('aria-checked', String(x === tl)); };
    const barvy = h('div', { class: 'kresleni-barvy', role: 'radiogroup', 'aria-label': 'Barva' }, ...BARVY.map(([b, nazev]) => h('button', {
      type: 'button', class: 'kresleni-barva', role: 'radio', 'aria-label': nazev, 'aria-checked': String(!this.razitko && b === this.barva), style: `background:${b}`,
      onclick: (e) => {
        this.barva = b;
        this.razitko = null;
        this.guma = false;
        oznac(e.currentTarget);
      },
    })));
    const razitka = h('div', { class: 'kresleni-razitka', role: 'radiogroup', 'aria-label': 'Razítka' }, ...RAZITKA.map(([r, nazev]) => h('button', {
      type: 'button', class: 'kresleni-razitko', role: 'radio', 'aria-label': `razítko ${nazev}`, 'aria-checked': String(this.razitko === r),
      onclick: (e) => {
        this.razitko = r;
        this.guma = false;
        oznac(e.currentTarget);
        this.zobrazStav?.(`${r} Klepni na glóbus a razítko se tam otiskne.`, 3500);
      },
    }, r)), h('button', {
      type: 'button', class: 'kresleni-razitko kresleni-guma', role: 'radio', 'aria-label': 'guma', 'aria-checked': String(!!this.guma), title: 'Guma – smaže čáru nebo razítko',
      onclick: (e) => {
        this.guma = true;
        this.razitko = null;
        oznac(e.currentTarget);
        this.zobrazStav?.('🧽 Přejeď prstem přes čáru nebo razítko, které chceš smazat.', 3500);
      },
    }, '🧽'));
    this.panel = h('section', { class: 'panel kresleni-panel', 'aria-label': 'Kreslení' },
      h('strong', {}, '✏️ Kreslení'), barvy, razitka,
      h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => { this.cary.pop(); this.uloz(); } }, '↩ Zpět'),
      h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => { this.cary = []; this.uloz(); } }, '🗑 Smazat vše'),
      // Kresbu uložit jako obrázek s mapou (I059) – snímek glóbu s rámečkem.
      h('button', {
        type: 'button', class: 'tlacitko-sekundarni kresleni-ulozit', onclick: () => {
          this.zobrazStav?.('📸 Ukládám obrázek s kresbou…');
          import('./zabava3.js?v=7c8ba87d').then((m) => m.snimekGlobu(this.map, 'Moje kresba na glóbu'))
            .then((url) => this.zobrazStav?.(url ? '📸 Obrázek s kresbou je uložený.' : '📸 Obrázek se nepodařilo uložit.', 5000));
        },
      }, '📸 Uložit obrázek'),
      h('button', { type: 'button', class: 'tlacitko-hlavni', onclick: () => this.vypni() }, '✓ Hotovo'));
    document.body.append(this.panel);
  }
}

// Přítlak pera 0–1 → násobek tloušťky čáry (zaokrouhlený, ať je uložená kresba malá).
const sila = (tlak) => Math.round((0.5 + 1.5 * Math.min(1, Math.max(0, tlak))) * 100) / 100;

let instance = null;
export function kresleni(api) {
  instance ||= new Kresleni(api);
  return instance;
}
