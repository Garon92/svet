// Srážky – radar: kde teď prší a sněží, a animace posledních dvou hodin (po 10 minutách). Data: RainViewer
// (zdarma s uvedením zdroje; dlaždice do přiblížení 7, dál se jen zvětšují).
const API = 'https://api.rainviewer.com/public/weather-maps.json';
const ATRIBUCE = 'Radar: <a href="https://www.rainviewer.com/" target="_blank" rel="noopener">RainViewer</a>';

class Radar {
  constructor({ map, zobrazStav, sluzbaNejde, prvniPopisek, onData }) {
    this.map = map;
    this.zobrazStav = zobrazStav;
    this.sluzbaNejde = sluzbaNejde;
    this.onData = onData;
    this.prvniPopisek = prvniPopisek; // id vrstvy, pod kterou radar patří (názvy zůstanou nahoře)
    this.snimky = [];
    this.zapnuto = false;
    this.casovac = null;
  }

  id(i) { return `radar-${i}`; }

  async nastav(zap) {
    this.zapnuto = zap;
    clearInterval(this.casovac);
    if (!zap) {
      this.odeber();
      return;
    }
    let d;
    try {
      const r = await fetch(API);
      if (!r.ok) throw new Error(`RainViewer ${r.status}`);
      d = await r.json();
    } catch (e) {
      console.warn('radar', e);
      this.sluzbaNejde?.('srážkový radar (RainViewer)');
      return;
    }
    if (!this.zapnuto) return;
    this.odeber();
    this.snimky = (d.radar?.past || []).slice(-12).map((s) => ({ cas: new Date(s.time * 1000), url: `${d.host}${s.path}/256/{z}/{x}/{y}/2/1_1.png` }));
    if (!this.snimky.length) return;
    // Čas posledního snímku radaru – ne čas stažení (I097).
    this.onData?.('radar', 'RainViewer', this.snimky[this.snimky.length - 1].cas);
    // Všechny snímky jako vrstvy (průhledné), vidět je jen poslední – animace jen přepíná průhlednost.
    this.snimky.forEach((s, i) => {
      this.map.addSource(this.id(i), { type: 'raster', tiles: [s.url], tileSize: 256, maxzoom: 7, attribution: ATRIBUCE });
      this.map.addLayer({ id: this.id(i), type: 'raster', source: this.id(i), paint: { 'raster-opacity': i === this.snimky.length - 1 ? 0.75 : 0, 'raster-fade-duration': 0 } },
        this.map.getLayer(this.prvniPopisek) ? this.prvniPopisek : undefined);
    });
    this.ukazany = this.snimky.length - 1;
    const posledni = this.snimky.at(-1).cas;
    this.zobrazStav?.(`🌧️ Radar: modrá a zelená = prší, žlutá a červená = hodně. Poslední snímek v ${posledni.toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' })}.`, 6000);
    // Obnova každých 10 minut.
    this.casovac = setInterval(() => { if (this.zapnuto) this.nastav(true); }, 10 * 60_000);
  }

  ukaz(i) {
    for (let j = 0; j < this.snimky.length; j += 1) {
      if (this.map.getLayer(this.id(j))) this.map.setPaintProperty(this.id(j), 'raster-opacity', j === i ? 0.75 : 0);
    }
    this.ukazany = i;
  }

  // Animace: posledních 12 snímků dokola (2 hodiny), pak zůstane nejnovější.
  prehraj(onSnimek) {
    if (!this.snimky.length) return;
    clearInterval(this.animace);
    let i = 0;
    this.animace = setInterval(() => {
      if (!this.zapnuto || i >= this.snimky.length) {
        clearInterval(this.animace);
        this.ukaz(this.snimky.length - 1);
        onSnimek?.(null);
        return;
      }
      this.ukaz(i);
      onSnimek?.(this.snimky[i].cas);
      i += 1;
    }, 650);
  }

  odeber() {
    clearInterval(this.animace);
    for (let i = 0; i < 16; i += 1) {
      if (this.map.getLayer(this.id(i))) this.map.removeLayer(this.id(i));
      if (this.map.getSource(this.id(i))) this.map.removeSource(this.id(i));
    }
  }
}

export function vytvor(api) {
  return new Radar(api);
}
