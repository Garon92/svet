// Vítr teď: proudění vzduchu po celé Zemi jako živá animace – tečky se nechávají unášet větrem a za sebou kreslí
// stopu (modrá = slabý vítr, bílá, žlutá a červená = silný). Data: Open-Meteo (vítr 10 m nad zemí v mřížce po 10°,
// obnoví se každou hodinu). Kreslí se do průhledného plátna přes glóbus, jen na straně Země, která je vidět.
const KROK = 10;
const RADKY = []; // šířky mřížky od jihu k severu
for (let lat = -80; lat <= 80; lat += KROK) RADKY.push(lat);
const SLOUPCE = []; // délky
for (let lon = -180; lon < 180; lon += KROK) SLOUPCE.push(lon);
const RAD = Math.PI / 180;
const KLIC = 'globus-vitr';

function barva(rychlost) {
  if (rychlost < 3) return 'rgba(120, 180, 255, 0.85)';
  if (rychlost < 7) return 'rgba(200, 230, 255, 0.9)';
  if (rychlost < 12) return 'rgba(255, 240, 160, 0.9)';
  if (rychlost < 18) return 'rgba(255, 190, 90, 0.95)';
  return 'rgba(255, 110, 80, 0.95)';
}

class Vitr {
  constructor({ map, zobrazStav, sluzbaNejde, onData }) {
    this.map = map;
    this.zobrazStav = zobrazStav;
    this.sluzbaNejde = sluzbaNejde;
    this.onData = onData;
    this.zapnuto = false;
    this.u = null;
    this.v = null;
    this.castice = [];
    this.platno = null;
    this.smycka = null;
    this.priPohybu = () => { this.posunuto = true; };
  }

  async nactiData() {
    if (this.u && Date.now() - this.nacteno < 60 * 60_000) return;
    // Hodinu stará data stačí – vezmou se z paměti prohlížeče (méně dotazů na Open-Meteo, rychlejší start).
    try {
      const ulozeno = JSON.parse(localStorage.getItem(KLIC) || 'null');
      if (ulozeno && Date.now() - ulozeno.cas < 60 * 60_000 && ulozeno.u?.length === RADKY.length * SLOUPCE.length) {
        this.u = Float32Array.from(ulozeno.u);
        this.v = Float32Array.from(ulozeno.v);
        this.nacteno = ulozeno.cas;
        return;
      }
    } catch { /* soukromé okno */ }
    const body = RADKY.flatMap((lat) => SLOUPCE.map((lon) => [lon, lat]));
    const u = new Float32Array(body.length);
    const v = new Float32Array(body.length);
    for (let i = 0; i < body.length; i += 100) {
      const cast = body.slice(i, i + 100);
      const url = 'https://api.open-meteo.com/v1/forecast?current=wind_speed_10m,wind_direction_10m&wind_speed_unit=ms'
        + `&latitude=${cast.map((b) => b[1]).join(',')}&longitude=${cast.map((b) => b[0]).join(',')}`;
      const r = await fetch(url);
      if (!r.ok) throw new Error(`Open-Meteo ${r.status}`);
      const d = await r.json();
      (Array.isArray(d) ? d : [d]).forEach((x, j) => {
        const rychlost = x.current?.wind_speed_10m || 0;
        const smer = (x.current?.wind_direction_10m || 0) * RAD; // odkud fouká
        u[i + j] = -rychlost * Math.sin(smer); // na východ
        v[i + j] = -rychlost * Math.cos(smer); // na sever
      });
    }
    this.u = u;
    this.v = v;
    this.nacteno = Date.now();
    const zaokrouhli = (pole) => Array.from(pole, (x) => Math.round(x * 10) / 10);
    try { localStorage.setItem(KLIC, JSON.stringify({ cas: this.nacteno, u: zaokrouhli(u), v: zaokrouhli(v) })); } catch { /* plné úložiště */ }
  }

  // Vítr v bodě (lineární interpolace mřížky).
  vitr(lon, lat) {
    const fy = Math.min(RADKY.length - 1.001, Math.max(0, (lat + 80) / KROK));
    const fx = ((((lon + 180) / KROK) % SLOUPCE.length) + SLOUPCE.length) % SLOUPCE.length;
    const y0 = Math.floor(fy);
    const x0 = Math.floor(fx);
    const x1 = (x0 + 1) % SLOUPCE.length;
    const ty = fy - y0;
    const tx = fx - x0;
    const i = (yy, xx) => yy * SLOUPCE.length + xx;
    const mix = (pole) => (pole[i(y0, x0)] * (1 - tx) + pole[i(y0, x1)] * tx) * (1 - ty) + (pole[i(y0 + 1, x0)] * (1 - tx) + pole[i(y0 + 1, x1)] * tx) * ty;
    return [mix(this.u), mix(this.v)];
  }

  // Je bod na straně Země, kterou vidíme?
  viditelny(lon, lat) {
    const c = this.map.getCenter();
    const cos = Math.sin(c.lat * RAD) * Math.sin(lat * RAD) + Math.cos(c.lat * RAD) * Math.cos(lat * RAD) * Math.cos((lon - c.lng) * RAD);
    return cos > 0.08;
  }

  novaCastice(c = {}) {
    // Náhodně na viditelné polokouli (kolem středu pohledu).
    const stred = this.map.getCenter();
    const dosah = Math.min(85, 400 / 2 ** Math.max(0, this.map.getZoom() - 1));
    for (let pokus = 0; pokus < 6; pokus += 1) {
      const lat = Math.max(-80, Math.min(80, stred.lat + (Math.random() * 2 - 1) * dosah));
      const lon = stred.lng + ((Math.random() * 2 - 1) * dosah) / Math.max(0.2, Math.cos(lat * RAD));
      if (this.viditelny(lon, lat)) return Object.assign(c, { lon, lat, vek: Math.floor(Math.random() * 60), bod: null });
    }
    return Object.assign(c, { lon: stred.lng, lat: stred.lat, vek: 70, bod: null });
  }

  async nastav(zap) {
    this.zapnuto = zap;
    if (!zap) {
      cancelAnimationFrame(this.smycka);
      this.map.off('move', this.priPohybu);
      this.platno?.remove();
      return;
    }
    try {
      await this.nactiData();
      this.onData?.('vitr', 'Open-Meteo');
    } catch (e) {
      console.warn('vítr', e);
      this.sluzbaNejde?.('vítr (Open-Meteo)');
      return;
    }
    if (!this.zapnuto) return;
    if (!this.platno) {
      this.platno = document.createElement('canvas');
      this.platno.className = 'prstence vitr-platno';
      this.platno.setAttribute('aria-hidden', 'true');
    }
    this.map.getContainer().append(this.platno);
    this.map.on('move', this.priPohybu);
    const pocet = document.documentElement.classList.contains('uspora') ? 500 : 1400;
    this.castice = Array.from({ length: pocet }, () => this.novaCastice());
    this.zobrazStav?.('🌬️ Vítr teď: tečky letí tam, kam fouká vítr. Modrá = slabý, žlutá a červená = silný.', 6000);
    cancelAnimationFrame(this.smycka);
    const krok = () => {
      if (!this.zapnuto) return;
      this.snimek();
      this.smycka = requestAnimationFrame(krok);
    };
    this.smycka = requestAnimationFrame(krok);
  }

  snimek() {
    const c = this.platno;
    const kont = this.map.getContainer();
    const w = kont.clientWidth;
    const hgt = kont.clientHeight;
    if (c.width !== w || c.height !== hgt) {
      c.width = w;
      c.height = hgt;
    }
    const g = c.getContext('2d');
    // Stopy pomalu blednou; při posunu glóbu se smažou (jinak by se rozmazaly).
    if (this.posunuto) {
      g.clearRect(0, 0, w, hgt);
      for (const p of this.castice) p.bod = null;
      this.posunuto = false;
    } else {
      g.globalCompositeOperation = 'destination-in';
      g.fillStyle = 'rgba(0, 0, 0, 0.9)';
      g.fillRect(0, 0, w, hgt);
      g.globalCompositeOperation = 'source-over';
    }
    const z = this.map.getZoom();
    const meritko = 0.012 * 2 ** Math.max(-1, 2 - z); // stupňů za snímek na 1 m/s
    g.lineWidth = 1.4;
    for (const p of this.castice) {
      const [u, v] = this.vitr(p.lon, p.lat);
      const rychlost = Math.hypot(u, v);
      p.lon += (u * meritko) / Math.max(0.15, Math.cos(p.lat * RAD));
      p.lat += v * meritko;
      p.vek += 1;
      if (p.vek > 90 || Math.abs(p.lat) > 80 || !this.viditelny(p.lon, p.lat)) {
        this.novaCastice(p);
        continue;
      }
      const bod = this.map.project([p.lon, p.lat]);
      if (p.bod && Math.hypot(bod.x - p.bod.x, bod.y - p.bod.y) < 30) {
        g.strokeStyle = barva(rychlost);
        g.beginPath();
        g.moveTo(p.bod.x, p.bod.y);
        g.lineTo(bod.x, bod.y);
        g.stroke();
      }
      p.bod = bod;
    }
  }
}

export function vytvor(api) {
  return new Vitr(api);
}
