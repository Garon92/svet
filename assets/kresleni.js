// Kreslení po glóbu: prstem nebo myší (trasa výletu, zakroužkovat moře…). Čáry se drží místa na Zemi, glóbus se
// během kreslení nehýbe. Kresby si pamatuje prohlížeč (jen v tomhle zařízení); jdou smazat a vrátit o krok.
import { h } from './dom.js?v=182f588f';

const KLIC = 'globus-kresby';
const BARVY = [['#ff4d4d', 'červená'], ['#ffd54a', 'žlutá'], ['#4fb3ff', 'modrá'], ['#5be37d', 'zelená'], ['#ffffff', 'bílá'], ['#b06bff', 'fialová']];

function nacti() {
  try { return JSON.parse(localStorage.getItem(KLIC) || '[]'); } catch { return []; }
}

class Kresleni {
  constructor({ map, zobrazStav }) {
    this.map = map;
    this.zobrazStav = zobrazStav;
    this.cary = nacti();
    this.barva = BARVY[0][0];
    this.aktivni = false;
    this.panel = null;
    this.pridejVrstvy();
  }

  pridejVrstvy() {
    if (this.map.getSource('kresba')) return;
    this.map.addSource('kresba', { type: 'geojson', data: this.data() });
    this.map.addLayer({
      id: 'kresba', type: 'line', source: 'kresba', layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': ['get', 'barva'], 'line-width': ['interpolate', ['linear'], ['zoom'], 1, 3, 8, 5], 'line-opacity': 0.95 },
    });
  }

  data(rozkreslena = null) {
    const cary = rozkreslena ? [...this.cary, rozkreslena] : this.cary;
    return { type: 'FeatureCollection', features: cary.filter((c) => c.body.length > 1).map((c) => ({ type: 'Feature', properties: { barva: c.barva }, geometry: { type: 'LineString', coordinates: c.body } })) };
  }

  uloz() {
    try { localStorage.setItem(KLIC, JSON.stringify(this.cary.slice(-200))); } catch { /* soukromé okno nebo plné úložiště */ }
    this.map.getSource('kresba')?.setData(this.data());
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
    this.dolu = (e) => {
      if (e.button > 0) return;
      e.preventDefault();
      try { kontejner.setPointerCapture(e.pointerId); } catch { /* nic */ }
      const p = bod(e);
      posledni = p;
      cara = { barva: this.barva, body: [m.unproject(p).toArray()] };
    };
    this.pohyb = (e) => {
      if (!cara) return;
      const p = bod(e);
      if (Math.hypot(p[0] - posledni[0], p[1] - posledni[1]) < 3) return;
      posledni = p;
      cara.body.push(m.unproject(p).toArray());
      m.getSource('kresba')?.setData(this.data(cara));
    };
    this.nahoru = () => {
      if (cara && cara.body.length > 1) {
        this.cary.push(cara);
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
    const barvy = h('div', { class: 'kresleni-barvy', role: 'radiogroup', 'aria-label': 'Barva' }, ...BARVY.map(([b, nazev]) => h('button', {
      type: 'button', class: 'kresleni-barva', role: 'radio', 'aria-label': nazev, 'aria-checked': String(b === this.barva), style: `background:${b}`,
      onclick: (e) => {
        this.barva = b;
        for (const x of barvy.children) x.setAttribute('aria-checked', String(x === e.currentTarget));
      },
    })));
    this.panel = h('section', { class: 'panel kresleni-panel', 'aria-label': 'Kreslení' },
      h('strong', {}, '✏️ Kreslení'), barvy,
      h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => { this.cary.pop(); this.uloz(); } }, '↩ Zpět'),
      h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => { this.cary = []; this.uloz(); } }, '🗑 Smazat vše'),
      h('button', { type: 'button', class: 'tlacitko-hlavni', onclick: () => this.vypni() }, '✓ Hotovo'));
    document.body.append(this.panel);
  }
}

let instance = null;
export function kresleni(api) {
  instance ||= new Kresleni(api);
  return instance;
}
