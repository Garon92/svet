// Vesmír: když se glóbus oddálí ještě víc, je vidět Země s Měsícem, pak celá Sluneční soustava (planety stojí
// tam, kde opravdu jsou, a obíhají zrychleně) a za ní noční obloha. Na Slunce, planety i Měsíc jde klepnout,
// přiblížit se a „přistát“ – těleso se pak ukáže jako glóbus. Kreslí se do plátna; vzdálenosti i velikosti jsou
// upravené, ať je všechno vidět najednou (skutečné poměry řekne karta tělesa).
import { h, hlavaSbalovaci, nastavSbaleni, tlacitkoSbalit } from './dom.js?v=2fd2e55a';
import { ctiSam, tlacitkoCti } from './hlas.js?v=2fd2e55a';
import { PLANETY } from './planety.js?v=2fd2e55a';

const J2000 = Date.UTC(2000, 0, 1, 12);
const DEN = 86_400_000;
// a = velká poloosa (AU), L0 = střední délka v J2000 (°), n = posun za den (°), r = poloměr (km), R = poloměr v kresbě.
const TELESA = [
  { id: 'slunce', nazev: 'Slunce', r: 696_340, R: 0.2, barva: '#ffcc4d' },
  { id: 'merkur', nazev: 'Merkur', a: 0.387, L0: 252.25, n: 4.09233, r: 2440, R: 0.019, barva: '#a9a29a' },
  { id: 'venuse', nazev: 'Venuše', a: 0.723, L0: 181.98, n: 1.60213, r: 6052, R: 0.027, barva: '#e8cf9a' },
  { id: 'zeme', nazev: 'Země', a: 1.0, L0: 100.46, n: 0.98561, r: 6371, R: 0.028, barva: '#4f86d8' },
  { id: 'mars', nazev: 'Mars', a: 1.524, L0: 355.43, n: 0.52403, r: 3390, R: 0.022, barva: '#c96a3c' },
  { id: 'jupiter', nazev: 'Jupiter', a: 5.203, L0: 34.4, n: 0.08309, r: 69_911, R: 0.075, barva: '#d8b48c' },
  { id: 'saturn', nazev: 'Saturn', a: 9.537, L0: 49.94, n: 0.03346, r: 58_232, R: 0.064, barva: '#e3cf98', prstence: true },
  { id: 'uran', nazev: 'Uran', a: 19.19, L0: 313.23, n: 0.01173, r: 25_362, R: 0.045, barva: '#9fd8e0' },
  { id: 'neptun', nazev: 'Neptun', a: 30.07, L0: 304.88, n: 0.00598, r: 24_622, R: 0.044, barva: '#4b70dd' },
];
const MESIC = { id: 'mesic', nazev: 'Měsíc', L0: 218.316, n: 13.176396, r: 1737, R: 0.0075, barva: '#c8c8c8', vzdalenost: 0.058 };
// Vzdálenost v kresbě: odmocnina skutečné (jinak by vnitřní planety splynuly se Sluncem a Neptun byl za obrazovkou).
const draha = (a) => Math.sqrt(a);
const OKRAJ_SOUSTAVY = draha(30.07) + 0.35;

// Krátké představení těles, která nejsou v režimu planet (Země a Slunce mají vlastní).
const UVOD = {
  zeme: 'Země je naše planeta – jediná, o které víme, že na ní je život. Kolem Slunce oběhne za rok a kolem ní obíhá Měsíc.',
  slunce: 'Slunce je hvězda – obrovská koule horkého plynu. Svítí a hřeje celou Sluneční soustavu. Vešel by se do něj víc než milion Zemí.',
};
const FAKTA = {
  zeme: [['Průměr', '12 742 km'], ['Od Slunce', '150 milionů km – světlo letí 8 minut'], ['Rok', '365 dní'], ['Měsíce', '1 – Měsíc']],
  slunce: [['Průměr', '1,39 milionu km – 109× víc než Země'], ['Povrch', 'asi 5 500 °C'], ['Od Země', '150 milionů km'], ['Stáří', 'asi 4,6 miliardy let']],
};

function datumText(den) {
  const d = new Date(J2000 + den * DEN);
  return `${d.getUTCDate()}. ${d.getUTCMonth() + 1}. ${d.getUTCFullYear()}`;
}

// Koule z mapy povrchu (rovnoběžkové zobrazení): pravoúhlý průmět, bez stínu (stín se kreslí podle Slunce).
function vykresliKouli(textura, velikost, natoceni = 0) {
  const { data: t, width: tw, height: th } = textura;
  const out = new ImageData(velikost, velikost);
  const o = out.data;
  const pul = velikost / 2;
  for (let y = 0; y < velikost; y += 1) {
    const ny = (y + 0.5 - pul) / pul;
    for (let x = 0; x < velikost; x += 1) {
      const nx = (x + 0.5 - pul) / pul;
      const r2 = nx * nx + ny * ny;
      if (r2 > 1) continue;
      const nz = Math.sqrt(1 - r2);
      const sirka = Math.asin(-ny);
      const delka = Math.atan2(nx, nz) + natoceni;
      const u = Math.floor((((delka / (2 * Math.PI) + 0.5) % 1) + 1) % 1 * tw) % tw;
      const v = Math.min(th - 1, Math.floor((0.5 - sirka / Math.PI) * th));
      const i = (v * tw + u) * 4;
      const j = (y * velikost + x) * 4;
      o[j] = t[i];
      o[j + 1] = t[i + 1];
      o[j + 2] = t[i + 2];
      // Vyhlazený okraj koule.
      o[j + 3] = Math.min(255, (1 - Math.sqrt(r2)) * pul * 2 * 255);
    }
  }
  return out;
}

function platno(w, hgt) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = hgt;
  return c;
}

export class Vesmir {
  /** @param {object} api – pristat(id), naZemi(), obloha(), onOtevreno(zap) */
  constructor(api) {
    this.api = api;
    this.el = document.getElementById('vesmir');
    this.canvas = this.el.querySelector('canvas');
    this.panel = document.getElementById('vesmir-panel');
    this.g = this.canvas.getContext('2d');
    this.otevreno = false;
    this.den = (Date.now() - J2000) / DEN;
    this.rychlost = 6; // dní za sekundu (rok asi za minutu); 0 = stojí
    this.vybrane = null;
    this.sleduj = null;
    this.kam = { x: 0, y: 0, s: 100 };
    this.cil = null; // plynulý přelet kamery
    this.sprity = new Map();
    this.textury = new Map();
    this.hvezdy = null;
    this.ukazatele = new Map();
    this.ovladani();
  }

  // ------------------------------------------------------------------ otevření a zavření
  // od = těleso, odkud se letí; polomer = jak velká byla Země na glóbu (px) – naváže se na ni; celek = celá soustava.
  async otevri({ od = 'zeme', polomer = null, celek = false } = {}) {
    this.otevreno = true;
    this.el.hidden = false;
    this.panel.hidden = false;
    this.velikost();
    this.nactiTextury();
    this.cil = null;
    this.preslapnuti = 0;
    if (celek) {
      // Z noční oblohy zpátky: celá soustava (a kousek dál, pak se přiblíží).
      this.kam = { x: 0, y: 0, s: this.sMin() * 0.7 };
      this.vybrane = null;
      this.letNaCelou();
    } else {
      const t = this.poloha(od);
      const zeme = TELESA.find((x) => x.id === 'zeme');
      // Z glóbu: Země stejně velká jako glóbus před chvílí, pak se kamera trochu oddálí, ať je vidět i Měsíc.
      this.kam = { x: t.x, y: t.y, s: polomer ? polomer / zeme.R : this.priblizeniPro(od) * 1.6 };
      this.vybrane = od === 'zeme' ? null : od;
      this.letNa(od, od === 'zeme' ? Math.min(this.kam.s, this.sMax() * 0.82) : this.priblizeniPro(od), 1400);
    }
    this.posledni = performance.now();
    requestAnimationFrame((t2) => this.snimek(t2));
    this.api.onOtevreno?.(true);
    this.vykresliPanel();
    ctiSam('Vesmír. Klepni na Slunce, planetu nebo Měsíc.', { zpozdeni: 600 });
  }

  zavri() {
    if (!this.otevreno) return;
    this.otevreno = false;
    this.el.hidden = true;
    this.panel.hidden = true;
    nastavSbaleni(this.panel, false);
    this.api.onOtevreno?.(false);
  }

  velikost() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = this.el.clientWidth;
    const hgt = this.el.clientHeight;
    this.w = w;
    this.h = hgt;
    this.dpr = dpr;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(hgt * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${hgt}px`;
  }

  // Měřítko (pixelů na jednotku kresby): celá soustava se vejde / Země s dráhou Měsíce přes většinu obrazovky.
  sMin() { return Math.min(this.w, this.h) / (2 * OKRAJ_SOUSTAVY); }
  sMax() { return (0.42 * Math.min(this.w, this.h)) / MESIC.vzdalenost; }

  // ------------------------------------------------------------------ textury a sprity
  nactiTextury() {
    if (this.texturyNacitani) return;
    this.texturyNacitani = true;
    const soubory = {
      slunce: 'assets/planety/slunce.webp', zeme: 'assets/planety/zeme.webp', mesic: 'assets/planety/mesic.webp',
      merkur: 'assets/planety/merkur.webp', mars: 'assets/planety/mars.webp', jupiter: 'assets/planety/jupiter.webp',
      saturn: 'assets/planety/saturn.webp', uran: 'assets/planety/uran.webp', neptun: 'assets/planety/neptun.webp',
    };
    for (const [id, url] of Object.entries(soubory)) {
      const obr = new Image();
      obr.onload = () => {
        // Zmenšená mapa povrchu stačí (koule má jen pár set pixelů).
        const c = platno(512, 256);
        const g = c.getContext('2d', { willReadFrequently: true });
        g.drawImage(obr, 0, 0, 512, 256);
        this.textury.set(id, g.getImageData(0, 0, 512, 256));
        this.sprity.delete(id);
      };
      obr.src = url;
    }
  }

  // Koule tělesa (s pomalým otáčením). Venuše je zahalená mraky – kreslí se jako nažloutlá koule.
  sprite(teleso, px) {
    const velikost = px > 300 ? 384 : px > 70 ? 256 : px > 26 ? 128 : 48;
    const natoceni = teleso.id === 'slunce' ? performance.now() / 40_000 : teleso.id === 'mesic' ? 0 : performance.now() / 9000;
    const klic = `${teleso.id}-${velikost}`;
    const ulozeny = this.sprity.get(klic);
    // Otáčení: nová koule nejvýš 8× za sekundu (a jen u větších), jinak stačí uložená.
    if (ulozeny && (velikost < 128 || performance.now() - ulozeny.cas < (velikost > 256 ? 250 : 125))) return ulozeny.c;
    const textura = this.textury.get(teleso.id);
    const c = ulozeny?.c || platno(velikost, velikost);
    const g = c.getContext('2d');
    if (textura) g.putImageData(vykresliKouli(textura, velikost, natoceni), 0, 0);
    else {
      // Bez textury (Venuše, nebo se ještě načítá): barevná koule.
      g.clearRect(0, 0, velikost, velikost);
      const grad = g.createRadialGradient(velikost * 0.4, velikost * 0.4, velikost * 0.05, velikost / 2, velikost / 2, velikost / 2);
      grad.addColorStop(0, '#fff6dc');
      grad.addColorStop(0.5, teleso.barva);
      grad.addColorStop(1, teleso.barva);
      g.fillStyle = grad;
      g.beginPath();
      g.arc(velikost / 2, velikost / 2, velikost / 2, 0, Math.PI * 2);
      g.fill();
    }
    this.sprity.set(klic, { c, cas: performance.now() });
    return c;
  }

  // Hvězdy v pozadí (jednou nakreslené) se slabou Mléčnou dráhou.
  pozadi() {
    if (this.hvezdy) return this.hvezdy;
    const vel = 1024;
    const c = platno(vel, vel);
    const g = c.getContext('2d');
    let seme = 42;
    const nahoda = () => {
      seme = (seme * 16807) % 2147483647;
      return seme / 2147483647;
    };
    for (let i = 0; i < 900; i += 1) {
      const x = nahoda() * vel;
      const y = nahoda() * vel;
      // Víc hvězd v pásu Mléčné dráhy (úhlopříčka).
      if (Math.abs(x - y) > 260 && nahoda() < 0.45) continue;
      const jas = nahoda() ** 2.5;
      g.fillStyle = `rgba(${220 + nahoda() * 35}, ${225 + nahoda() * 30}, 255, ${0.25 + jas * 0.75})`;
      g.beginPath();
      g.arc(x, y, 0.4 + jas * 1.3, 0, Math.PI * 2);
      g.fill();
    }
    this.hvezdy = c;
    return c;
  }

  // ------------------------------------------------------------------ polohy
  uhel(t) { return ((t.L0 + t.n * this.den) * Math.PI) / 180; }

  poloha(id) {
    if (id === 'slunce') return { x: 0, y: 0 };
    if (id === 'mesic') {
      const z = this.poloha('zeme');
      const u = this.uhel(MESIC);
      return { x: z.x + Math.cos(u) * MESIC.vzdalenost, y: z.y - Math.sin(u) * MESIC.vzdalenost };
    }
    const t = TELESA.find((x) => x.id === id);
    const u = this.uhel(t);
    return { x: Math.cos(u) * draha(t.a), y: -Math.sin(u) * draha(t.a) };
  }

  // Střed pohledu: uprostřed volné plochy nad panelem (panel zakrývá spodek obrazovky).
  stred() {
    const horni = this.panel.hidden ? this.h : this.panel.getBoundingClientRect().top;
    return { x: this.w / 2, y: Math.max(this.h * 0.3, Math.min(this.h / 2, horni / 2 + 30)) };
  }

  naObrazovku(p) {
    return { x: this.c.x + (p.x - this.kam.x) * this.kam.s, y: this.c.y + (p.y - this.kam.y) * this.kam.s };
  }

  // ------------------------------------------------------------------ kreslení
  snimek(cas) {
    if (!this.otevreno) return;
    const dt = Math.min(0.1, (cas - this.posledni) / 1000);
    this.posledni = cas;
    this.den += this.rychlost * dt;
    // Přelet kamery (plynule), nebo sledování vybraného tělesa.
    if (this.cil) {
      const k = Math.min(1, (cas - this.cil.od) / this.cil.trvani);
      const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      const p = this.poloha(this.cil.id);
      this.kam.x = this.cil.x0 + (p.x - this.cil.x0) * e;
      this.kam.y = this.cil.y0 + (p.y - this.cil.y0) * e;
      this.kam.s = Math.exp(Math.log(this.cil.s0) + (Math.log(this.cil.s1) - Math.log(this.cil.s0)) * e);
      if (k >= 1) this.cil = null;
    } else if (this.sleduj) {
      const p = this.poloha(this.sleduj);
      this.kam.x = p.x;
      this.kam.y = p.y;
    }
    // Chyba v jednom snímku nesmí zastavit celý vesmír (další snímek to zkusí znovu).
    try {
      this.kresli();
    } catch (e) {
      if (!this.chybaHlasena) console.error('vesmír', e);
      this.chybaHlasena = true;
    }
    if (cas - (this.posledniPanel || 0) > 500) {
      this.posledniPanel = cas;
      const d = this.panel.querySelector('.vesmir-datum');
      if (d) d.textContent = datumText(this.den);
    }
    requestAnimationFrame((t) => this.snimek(t));
  }

  kresli() {
    const g = this.g;
    const { s } = this.kam;
    this.c = this.stred();
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.fillStyle = '#02040b';
    g.fillRect(0, 0, this.w, this.h);
    // Hvězdy: dlaždice pozadí se jen trochu posouvají (jsou nekonečně daleko).
    const hv = this.pozadi();
    const ox = (((-this.kam.x * 18) % 1024) + 1024) % 1024;
    const oy = (((-this.kam.y * 18) % 1024) + 1024) % 1024;
    for (let x = ox - 1024; x < this.w; x += 1024) for (let y = oy - 1024; y < this.h; y += 1024) g.drawImage(hv, x, y);
    // Dráhy planet. Zblízka jsou kružnice obří (desítky tisíc pixelů) – kreslí se jen kus, který je na obrazovce.
    const slunce = this.naObrazovku({ x: 0, y: 0 });
    const uhlopricka = Math.hypot(this.w, this.h);
    const kSlunci = Math.hypot(this.c.x - slunce.x, this.c.y - slunce.y);
    const smer = Math.atan2(this.c.y - slunce.y, this.c.x - slunce.x);
    g.lineWidth = 1;
    for (const t of TELESA) {
      if (!t.a) continue;
      const r = draha(t.a) * s;
      if (Math.abs(kSlunci - r) > uhlopricka) continue; // dráha vůbec nevede přes obrazovku
      const rozpeti = r > uhlopricka ? Math.min(Math.PI, (uhlopricka / r) * 1.6) : Math.PI;
      g.strokeStyle = this.vybrane === t.id ? 'rgba(255, 213, 74, 0.55)' : 'rgba(170, 200, 255, 0.16)';
      g.beginPath();
      g.arc(slunce.x, slunce.y, r, smer - rozpeti, smer + rozpeti);
      g.stroke();
    }
    this.ukazatele.clear();
    // Slunce se září (jen když je záře na obrazovce).
    const rSlunce = Math.max(7, TELESA[0].R * s);
    if (kSlunci - rSlunce * 3.2 < uhlopricka) {
      const zare = g.createRadialGradient(slunce.x, slunce.y, rSlunce * 0.6, slunce.x, slunce.y, rSlunce * 3.2);
      zare.addColorStop(0, 'rgba(255, 200, 80, 0.55)');
      zare.addColorStop(1, 'rgba(255, 140, 30, 0)');
      g.fillStyle = zare;
      g.beginPath();
      g.arc(slunce.x, slunce.y, rSlunce * 3.2, 0, Math.PI * 2);
      g.fill();
    }
    this.teleso(TELESA[0], { x: 0, y: 0 }, rSlunce, null);
    // Planety (a Měsíc u Země).
    for (const t of TELESA.slice(1)) {
      const p = this.poloha(t.id);
      const r = Math.max(3.5, t.R * s);
      this.teleso(t, p, r, Math.atan2(p.y, p.x));
      if (t.id === 'zeme') {
        const rDrahy = MESIC.vzdalenost * s;
        if (rDrahy > r * 1.8 + 6) {
          const z = this.naObrazovku(p);
          g.strokeStyle = this.vybrane === 'mesic' ? 'rgba(255, 213, 74, 0.5)' : 'rgba(220, 220, 220, 0.18)';
          g.beginPath();
          g.arc(z.x, z.y, rDrahy, 0, Math.PI * 2);
          g.stroke();
          const m = this.poloha('mesic');
          this.teleso(MESIC, m, Math.max(2, MESIC.R * s), Math.atan2(m.y, m.x));
        }
      }
    }
  }

  // Jedno těleso: koule, stín na straně od Slunce, prstence Saturnu a jméno.
  teleso(t, p, r, uhelOdSlunce) {
    const g = this.g;
    const o = this.naObrazovku(p);
    if (o.x < -r * 3 || o.y < -r * 3 || o.x > this.w + r * 3 || o.y > this.h + r * 3) return;
    this.ukazatele.set(t.id, { x: o.x, y: o.y, r });
    const prstence = (predni) => {
      g.save();
      g.translate(o.x, o.y);
      g.rotate(-0.42);
      g.scale(1, 0.32);
      g.strokeStyle = 'rgba(226, 206, 160, 0.75)';
      g.lineWidth = Math.max(1, r * 0.32);
      g.beginPath();
      g.arc(0, 0, r * 1.85, predni ? 0 : Math.PI, predni ? Math.PI : Math.PI * 2);
      g.stroke();
      g.restore();
    };
    if (t.prstence) prstence(false);
    if (r < 3.5) {
      g.fillStyle = t.barva;
      g.beginPath();
      g.arc(o.x, o.y, r, 0, Math.PI * 2);
      g.fill();
    } else {
      g.drawImage(this.sprite(t, r * 2 * this.dpr), o.x - r, o.y - r, r * 2, r * 2);
    }
    if (uhelOdSlunce != null && r >= 2.5) {
      // Noc: tmavá polovina odvrácená od Slunce (plynulý přechod = soumrak).
      const dx = Math.cos(uhelOdSlunce);
      const dy = Math.sin(uhelOdSlunce);
      const stin = g.createLinearGradient(o.x - dx * r, o.y - dy * r, o.x + dx * r, o.y + dy * r);
      stin.addColorStop(0, 'rgba(0, 0, 8, 0)');
      stin.addColorStop(0.42, 'rgba(0, 0, 8, 0.05)');
      stin.addColorStop(0.62, 'rgba(0, 0, 8, 0.8)');
      stin.addColorStop(1, 'rgba(0, 0, 8, 0.9)');
      g.fillStyle = stin;
      g.beginPath();
      g.arc(o.x, o.y, r + 0.5, 0, Math.PI * 2);
      g.fill();
    } else if (t.id === 'slunce' && r > 10) {
      // Okraj Slunce je tmavší (díváme se šikmo do chladnějších vrstev).
      const okraj = g.createRadialGradient(o.x, o.y, r * 0.55, o.x, o.y, r);
      okraj.addColorStop(0, 'rgba(120, 40, 0, 0)');
      okraj.addColorStop(1, 'rgba(120, 40, 0, 0.45)');
      g.fillStyle = okraj;
      g.beginPath();
      g.arc(o.x, o.y, r, 0, Math.PI * 2);
      g.fill();
    }
    if (t.prstence) prstence(true);
    if (this.vybrane === t.id) {
      g.strokeStyle = '#ffd54a';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(o.x, o.y, r + 5, 0, Math.PI * 2);
      g.stroke();
    }
    // Jméno pod tělesem (Měsíc jen zblízka).
    if (t.id !== 'mesic' || r > 3) {
      g.font = `600 ${t.id === 'slunce' ? 14 : 12.5}px system-ui, -apple-system, "Segoe UI", sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'top';
      g.lineWidth = 3;
      g.strokeStyle = 'rgba(0, 0, 0, 0.8)';
      g.strokeText(t.nazev, o.x, o.y + r * (t.prstence ? 1.1 : 1) + 5);
      g.fillStyle = this.vybrane === t.id ? '#ffd54a' : '#e8eef8';
      g.fillText(t.nazev, o.x, o.y + r * (t.prstence ? 1.1 : 1) + 5);
    }
  }

  // ------------------------------------------------------------------ ovládání
  letNa(id, s1 = null, trvani = 1200) {
    this.cil = { id, x0: this.kam.x, y0: this.kam.y, s0: this.kam.s, s1: s1 ?? this.kam.s, od: performance.now(), trvani };
    this.sleduj = id;
  }

  // Přiblížení vhodné pro těleso: Země s dráhou Měsíce, Měsíc zblízka, planeta s okolím, Slunce s vnitřními planetami.
  priblizeniPro(id) {
    if (id === 'zeme') return this.sMax() * 0.82;
    if (id === 'mesic') return this.sMax() * 1.6;
    if (id === 'slunce') return Math.min(this.w, this.h) / (2 * 1.5);
    const t = TELESA.find((x) => x.id === id);
    return Math.min(this.sMax() * 2, (0.18 * Math.min(this.w, this.h)) / t.R);
  }

  vyber(id, { kamera = true } = {}) {
    this.vybrane = id;
    if (id && kamera) this.letNa(id, this.priblizeniPro(id));
    this.vykresliPanel();
    if (id) {
      const p = this.popis(id);
      ctiSam(null, { prvek: () => this.panel.querySelector('.vesmir-uvod'), uvod: p.nazev, zpozdeni: 500 });
    }
  }

  popis(id) {
    const t = id === 'mesic' ? MESIC : TELESA.find((x) => x.id === id);
    const pl = PLANETY[id];
    return { nazev: t.nazev, uvod: UVOD[id] || pl?.uvod || '', fakta: FAKTA[id] || pl?.fakta || [] };
  }

  zoom(faktor, kolem = null) {
    const s0 = this.kam.s;
    const s1 = Math.max(this.sMin() * 0.6, Math.min(this.sMax() * 3, s0 * faktor));
    if (kolem && !this.sleduj) {
      // Přibližovat k prstu / myši: bod pod ním zůstane na místě.
      const c = this.c || this.stred();
      const wx = this.kam.x + (kolem.x - c.x) / s0;
      const wy = this.kam.y + (kolem.y - c.y) / s0;
      this.kam.x = wx - (kolem.x - c.x) / s1;
      this.kam.y = wy - (kolem.y - c.y) / s1;
    }
    this.kam.s = s1;
    this.cil = null;
    // Ještě dál než celá soustava → noční obloha; ještě blíž k Zemi → zpátky na glóbus.
    if (faktor < 1 && s1 <= this.sMin() * 0.62) {
      this.preslapnuti = (this.preslapnuti || 0) + 1;
      if (this.preslapnuti > 3) {
        this.preslapnuti = 0;
        this.api.obloha();
      }
    } else if (faktor > 1 && this.sleduj === 'zeme' && TELESA[3].R * s1 >= 0.3 * Math.min(this.w, this.h)) {
      // Země už je velká skoro jako glóbus → přistát (glóbus naváže na stejnou velikost).
      this.api.naZemi(TELESA[3].R * s1);
    } else this.preslapnuti = 0;
  }

  zasah(x, y) {
    let nej = null;
    for (const [id, u] of this.ukazatele) {
      const d = Math.hypot(u.x - x, u.y - y);
      if (d <= Math.max(u.r + 4, 18) && (!nej || d < nej.d)) nej = { id, d };
    }
    return nej?.id || null;
  }

  ovladani() {
    const c = this.canvas;
    const prsty = new Map();
    let tah = null;
    let stipnuti = null;
    c.addEventListener('pointerdown', (e) => {
      c.setPointerCapture(e.pointerId);
      prsty.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
      if (prsty.size === 1) tah = { x: e.offsetX, y: e.offsetY, kx: this.kam.x, ky: this.kam.y, pohyb: 0 };
      if (prsty.size === 2) {
        const [a, b] = [...prsty.values()];
        stipnuti = { d: Math.hypot(a.x - b.x, a.y - b.y), s: this.kam.s };
        tah = null;
      }
    });
    c.addEventListener('pointermove', (e) => {
      if (!prsty.has(e.pointerId)) return;
      prsty.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
      if (stipnuti && prsty.size === 2) {
        const [a, b] = [...prsty.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        this.zoom((stipnuti.s * (d / stipnuti.d)) / this.kam.s, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
      } else if (tah) {
        const dx = e.offsetX - tah.x;
        const dy = e.offsetY - tah.y;
        tah.pohyb = Math.max(tah.pohyb, Math.hypot(dx, dy));
        if (tah.pohyb > 6) {
          this.sleduj = null;
          this.cil = null;
          this.kam.x = tah.kx - dx / this.kam.s;
          this.kam.y = tah.ky - dy / this.kam.s;
        }
      }
    });
    const konec = (e) => {
      if (tah && tah.pohyb <= 6 && prsty.size === 1) {
        const id = this.zasah(e.offsetX, e.offsetY);
        if (id) this.vyber(id);
      }
      prsty.delete(e.pointerId);
      if (prsty.size < 2) stipnuti = null;
      if (!prsty.size) tah = null;
    };
    c.addEventListener('pointerup', konec);
    c.addEventListener('pointercancel', (e) => { prsty.delete(e.pointerId); tah = null; stipnuti = null; });
    c.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.zoom(Math.exp(-e.deltaY * 0.0016), { x: e.offsetX, y: e.offsetY });
    }, { passive: false });
    c.addEventListener('dblclick', (e) => this.zoom(2, { x: e.offsetX, y: e.offsetY }));
    window.addEventListener('resize', () => { if (this.otevreno) this.velikost(); });
  }

  // ------------------------------------------------------------------ panel
  vykresliPanel() {
    const id = this.vybrane;
    const casovani = h('div', { class: 'vesmir-cas' },
      h('button', { type: 'button', class: 'tlacitko-sekundarni', 'aria-label': this.rychlost ? 'Zastavit planety' : 'Pustit planety', onclick: () => { this.rychlost = this.rychlost ? 0 : 6; this.vykresliPanel(); } },
        this.rychlost ? '⏸ Zastavit' : '▶ Obíhat'),
      h('button', { type: 'button', class: 'tlacitko-sekundarni', 'aria-label': 'Rychleji', onclick: () => { this.rychlost = this.rychlost >= 60 ? 6 : 60; this.vykresliPanel(); } },
        this.rychlost >= 60 ? '🐢 Pomaleji' : '🐇 Rychleji'),
      h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => { this.den = (Date.now() - J2000) / DEN; this.rychlost = 0; this.vykresliPanel(); } }, '📅 Dnes'),
      h('span', { class: 'vesmir-datum', 'aria-live': 'off' }, datumText(this.den)));
    let obsah;
    if (!id) {
      obsah = [
        h('p', { class: 'dejiny-text vesmir-uvod' }, 'Sluneční soustava: Slunce a osm planet. Planety stojí tam, kde opravdu jsou, a obíhají zrychleně. '
          + 'Klepni na Slunce, planetu nebo Měsíc u Země. Oddal se ještě víc a uvidíš noční oblohu s hvězdami a galaxiemi.'),
        h('div', { class: 'stitky vesmir-telesa' }, ...[...TELESA, MESIC].map((t) => h('button', { type: 'button', class: 'stitek', onclick: () => this.vyber(t.id) }, t.nazev))),
      ];
    } else {
      const p = this.popis(id);
      const uvod = h('p', { class: 'dejiny-text vesmir-uvod' }, p.uvod, ' ', tlacitkoCti(() => uvod, 'Přečíst'));
      obsah = [
        uvod,
        p.fakta.length ? h('dl', { class: 'fakta planeta-fakta' }, ...p.fakta.slice(0, 4).map(([a, b]) => h('div', {}, h('dt', {}, a), h('dd', {}, b)))) : null,
        h('div', { class: 'info-tlacitka' },
          h('button', { type: 'button', class: 'tlacitko-hlavni', onclick: () => this.api.pristat(id) },
            id === 'zeme' ? '🌍 Zpátky na Zemi' : id === 'slunce' ? '🔭 Prohlédnout Slunce zblízka' : `🚀 Přistát: ${p.nazev}`),
          h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => { this.vybrane = null; this.sleduj = null; this.cil = null; this.letNaCelou(); this.vykresliPanel(); } }, '🔭 Celá soustava')),
      ];
    }
    this.panel.replaceChildren(
      hlavaSbalovaci(this.panel,
        h('strong', {}, '🚀 Vesmír'), h('span', {}, id ? this.popis(id).nazev : 'Sluneční soustava'),
        tlacitkoSbalit(this.panel),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.api.obloha() }, '🌌 Noční obloha'),
        h('button', { type: 'button', class: 'zavrit rezim-zpet', 'aria-label': 'Zavřít vesmír a vrátit se na Zemi', onclick: () => this.api.naZemi() }, '🌍 Zpět na Zemi')),
      ...obsah.filter(Boolean),
      casovani);
  }

  letNaCelou() {
    this.cil = { id: 'slunce', x0: this.kam.x, y0: this.kam.y, s0: this.kam.s, s1: this.sMin(), od: performance.now(), trvani: 1400 };
    this.sleduj = 'slunce';
  }
}
