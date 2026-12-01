// Vesmír: když se glóbus oddálí ještě víc, je vidět Země s Měsícem, pak celá Sluneční soustava (planety stojí
// tam, kde opravdu jsou, a obíhají zrychleně) a dál nejbližší hvězdy, hvězdy noční oblohy, Mléčná dráha a další
// galaxie (vesmir-dal.js). Jedno pravidlo pro všechno: oddalování = dál od Země, přibližování = blíž k tomu,
// na co ukazuje prst nebo myš – přiblížením k Slunci, planetě nebo Měsíci se na nich přistane (ukážou se jako
// glóbus). Řada „kde jsem“ v panelu přenese na kterýkoli stupeň. Opravdové fotky oblohy ukáže dalekohled (obloha.js).
// Kreslí se do plátna; vzdálenosti a velikosti ve Sluneční soustavě jsou upravené, ať je všechno vidět najednou.
import { h, hlavaSbalovaci, nastavSbaleni, tlacitkoSbalit } from './dom.js?v=7998e99f';
import { ctiSam, tlacitkoCti } from './hlas.js?v=7998e99f';
import { PLANETY } from './planety.js?v=7998e99f';
import { DRUHY, OBJEKTY, R_MAX, R_MIN, STUPNE, kresliDal, stupenPodleR, textLet, textRoku } from './vesmir-dal.js?v=7998e99f';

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
const udaje = (id) => (id === 'mesic' ? MESIC : TELESA.find((t) => t.id === id));
// Vzdálenost v kresbě: odmocnina skutečné (jinak by vnitřní planety splynuly se Sluncem a Neptun byl za obrazovkou).
const draha = (a) => Math.sqrt(a);
const OKRAJ_SOUSTAVY = draha(30.07) + 0.35;
// Těleso je na obrazovce tak velké (poloměr / kratší strana), že se na něm přistane.
const PRISTANI = 0.3;
const R_ZACATEK = 11; // první pohled za Sluneční soustavou: Slunce a nejbližší hvězdy kolem

// Krátké představení těles, která nejsou v režimu planet (Země a Slunce mají vlastní).
const UVOD = {
  zeme: 'Země je naše planeta – jediná, o které víme, že na ní je život. Kolem Slunce oběhne za rok a kolem ní obíhá Měsíc.',
  slunce: 'Slunce je hvězda – obrovská koule horkého plynu. Svítí a hřeje celou Sluneční soustavu. Vešel by se do něj víc než milion Zemí.',
};
const FAKTA = {
  zeme: [['Průměr', '12 742 km'], ['Od Slunce', '150 milionů km – světlo letí 8 minut'], ['Rok', '365 dní'], ['Měsíce', '1 – Měsíc']],
  slunce: [['Průměr', '1,39 milionu km – 109× víc než Země'], ['Povrch', 'asi 5 500 °C'], ['Od Země', '150 milionů km'], ['Stáří', 'asi 4,6 miliardy let']],
};
const hladce = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const plynule = (k) => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);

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
  /** @param {object} api – pristat(id, polomer), naZemi(polomer), dalekohled(cil), data(soubor), zobrazStav(text, ms), onOtevreno(zap) */
  constructor(api) {
    this.api = api;
    this.el = document.getElementById('vesmir');
    this.canvas = this.el.querySelector('canvas');
    this.panel = document.getElementById('vesmir-panel');
    this.g = this.canvas.getContext('2d');
    this.otevreno = false;
    this.den = (Date.now() - J2000) / DEN;
    this.rychlost = 6; // dní za sekundu (rok asi za minutu); 0 = stojí
    this.rezim = 'soustava'; // 'soustava' = Slunce a planety, 'dal' = hvězdy a galaxie
    this.vybrane = null; // těleso Sluneční soustavy
    this.vybraneDal = null; // hvězda, mlhovina nebo galaxie
    this.sleduj = null; // těleso, za kterým jede kamera
    this.posun = { x: 0, y: 0 }; // kde je sledované těleso vůči středu obrazovky (px) – plynule se sune doprostřed
    this.kam = { x: 0, y: 0, s: 100 }; // Sluneční soustava: střed pohledu a pixely na jednotku kresby
    this.kd = { x: 0, y: 0, s: 10 }; // hvězdy a galaxie: střed pohledu (světelné roky) a pixely na světelný rok
    this.cil = null; // plynulý přelet kamery ve Sluneční soustavě
    this.letD = null; // plynulý přelet mezi hvězdami a galaxiemi
    this.prechod = null; // Sluneční soustava ↔ hvězdy
    this.sprity = new Map();
    this.textury = new Map();
    this.hvezdy = null;
    this.ukazatele = new Map();
    this.ukazateleDal = new Map();
    this.detaily = new Map(); // ostřejší mapa povrchu tělesa, ke kterému se letí
    // ＋/− pro ty, kdo neumí sevření prstů (malé děti) nebo nemají kolečko.
    this.el.append(h('div', { class: 'vesmir-zoom', role: 'group', 'aria-label': 'Přiblížení' },
      h('button', { type: 'button', class: 'vesmir-zoom-tlacitko', 'aria-label': 'Přiblížit', title: 'Přiblížit', onclick: () => this.plynulyZoom(2) }, '+'),
      h('button', { type: 'button', class: 'vesmir-zoom-tlacitko', 'aria-label': 'Oddálit', title: 'Oddálit', onclick: () => this.plynulyZoom(0.5) }, '−')));
    this.ovladani();
  }

  // Plynulé přiblížení tlačítkem: za čtvrt vteřiny podle času (i na pomalém tabletu), po krocích – přistání
  // i přechody fungují jako u kolečka. Přelet nebo tah prstem ho ukončí (this.zoomTlacitko = null).
  plynulyZoom(faktor) {
    const trvani = 250;
    const token = {};
    this.zoomTlacitko = token;
    const zacatek = performance.now();
    let hotovo = 0;
    const krok = (ted) => {
      if (!this.otevreno || this.zoomTlacitko !== token) return;
      const k = Math.min(1, (ted - zacatek) / trvani);
      if (k > hotovo) {
        this.zoom(faktor ** (k - hotovo), null, hotovo === 0, true);
        hotovo = k;
      }
      if (k < 1 && this.zoomTlacitko === token) requestAnimationFrame(krok);
      else if (this.zoomTlacitko === token) this.zoomTlacitko = null;
    };
    // Oddalování na kraji Sluneční soustavy chce dvě „otočení“ – tlačítko je jedno klepnutí.
    if (faktor < 1 && this.rezim === 'soustava' && this.kam.s <= this.sMin() * 0.62) this.preslapnuti = 1;
    requestAnimationFrame(krok);
  }

  // ------------------------------------------------------------------ otevření a zavření
  // od = těleso, odkud se letí; polomer = jak velké bylo těleso na glóbu (px) – naváže se na ně; celek = celá soustava;
  // dal = id hvězdy nebo galaxie, která se má ukázat; obnov = vrátit se tam, kde vesmír byl (z dalekohledu).
  otevri({ od = 'zeme', polomer = null, celek = false, dal = null, obnov = false } = {}) {
    const byloOtevreno = this.otevreno;
    this.otevreno = true;
    this.el.hidden = false;
    this.panel.hidden = false;
    this.velikost();
    this.nactiTextury();
    this.prechod = null;
    this.preslapnuti = 0;
    if (obnov && this.zobrazeno) {
      // Vesmír zůstal, jak byl – jen se znovu ukáže.
    } else if (dal) {
      this.ukazDal(dal, { hned: true });
    } else if (celek) {
      this.rezim = 'soustava';
      this.kam = { x: 0, y: 0, s: this.sMin() * 0.7 };
      this.vybrane = null;
      this.letNaCelou();
    } else {
      this.rezim = 'soustava';
      const t = this.poloha(od);
      const telo = udaje(od);
      this.cil = null;
      // Z glóbu: těleso stejně velké jako glóbus před chvílí, pak se kamera trochu oddálí, ať je vidět i okolí.
      this.kam = { x: t.x, y: t.y, s: polomer ? polomer / telo.R : this.priblizeniPro(od) * 1.6 };
      this.vybrane = od === 'zeme' ? null : od;
      const kam = od === 'zeme' ? Math.min(this.kam.s, this.sMax() * 0.82) : od === 'mesic' ? this.sMax() * 0.9
        : od === 'slunce' ? this.priblizeniPro(od) : this.priblizeniPro(od) * 0.55;
      this.letNa(od, Math.min(this.kam.s, kam), 1400);
    }
    this.zobrazeno = true;
    this.posledni = performance.now();
    if (!byloOtevreno) requestAnimationFrame((t2) => this.snimek(t2));
    this.api.onOtevreno?.(true);
    this.stupen = this.stupenTed();
    this.vykresliPanel();
    if (!byloOtevreno && !obnov && Math.min(innerWidth, innerHeight) < 560) nastavSbaleni(this.panel, true);
    if (!obnov && !dal) ctiSam('Vesmír. Klepni na Slunce, planetu nebo Měsíc, nebo se přibliž.', { zpozdeni: 600 });
  }

  zavri() {
    if (!this.otevreno) return;
    this.otevreno = false;
    this.el.hidden = true;
    this.panel.hidden = true;
    nastavSbaleni(this.panel, false);
    // Nakreslené koule a podrobné mapy povrchu zabírají v tabletu desítky MB – při dalším otevření se udělají znovu.
    this.sprity.clear();
    this.detaily.clear();
    this.api.onOtevreno?.(false);
  }

  velikost() {
    const R = this.w ? this.R() : null;
    // Úsporný režim (starší tablet): plátno v základním rozlišení.
    const dpr = document.documentElement.classList.contains('uspora') ? 1 : Math.min(2, window.devicePixelRatio || 1);
    const w = this.el.clientWidth;
    const hgt = this.el.clientHeight;
    this.w = w;
    this.h = hgt;
    this.dpr = dpr;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(hgt * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${hgt}px`;
    // Hvězdy a galaxie: stejný kus vesmíru i po otočení iPadu.
    if (R) this.kd.s = Math.min(w, hgt) / 2 / R;
  }

  // Zblízka čas plyne pomaleji: na celé soustavě 6 dní za sekundu, u Země a Měsíce asi půl dne (Měsíc oběhne
  // za necelou minutu, ne za 4 sekundy), jinak by se na Měsíc ani na planetu nedalo trefit.
  zpomaleni() {
    if (this.rezim !== 'soustava' || !this.w) return 1;
    return Math.max(0.03, Math.min(1, (this.sMin() * 6) / this.kam.s));
  }

  // Měřítko (pixelů na jednotku kresby): celá soustava se vejde / Země s dráhou Měsíce přes většinu obrazovky.
  sMin() { return Math.min(this.w, this.h) / (2 * OKRAJ_SOUSTAVY); }
  sMax() { return (0.42 * Math.min(this.w, this.h)) / MESIC.vzdalenost; }
  // Hvězdy a galaxie: kolik světelných let je od středu obrazovky ke kratšímu okraji.
  R() { return Math.min(this.w, this.h) / 2 / this.kd.s; }

  // ------------------------------------------------------------------ textury a sprity
  nactiTextury() {
    if (this.texturyNacitani) return;
    this.texturyNacitani = true;
    // Zmenšené rovnoběžkové mapy povrchů (tools/planety_male.py) – velké čtvercové jsou pro glóbus planety.
    const soubory = Object.fromEntries(['slunce', 'zeme', 'mesic', 'merkur', 'mars', 'jupiter', 'saturn', 'uran', 'neptun']
      .map((id) => [id, `assets/planety/male/${id}.webp`]));
    this.obrazkyPovrchu = new Map();
    for (const [id, url] of Object.entries(soubory)) {
      const obr = new Image();
      this.obrazkyPovrchu.set(id, obr);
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

  // Podrobná mapa povrchu (1024 × 512) pro těleso zblízka – načte se jednou, než se přistane.
  detail(id) {
    if (this.detaily.has(id)) return this.detaily.get(id);
    const obr = this.obrazkyPovrchu?.get(id);
    if (!obr?.complete || !obr.naturalWidth) return null;
    const c = platno(1024, 512);
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(obr, 0, 0, 1024, 512);
    const d = g.getImageData(0, 0, 1024, 512);
    this.detaily.set(id, d);
    return d;
  }

  // Obrázek Mléčné dráhy a povídání o hvězdách (z noční oblohy) – až když jsou potřeba.
  nactiDal() {
    if (!this.galaxieNacitani) {
      this.galaxieNacitani = true;
      const obr = new Image();
      obr.onload = () => { this.galaxie = obr; };
      obr.src = 'assets/planety/galaxie.webp';
    }
    if (!this.oblohaNacitani && this.api.data) {
      this.oblohaNacitani = this.api.data('obloha.json').then((d) => {
        this.oblohaData = d;
        if (this.otevreno && this.vybraneDal) this.vykresliPanel();
      }).catch(() => { this.oblohaNacitani = null; });
    }
  }

  // Koule tělesa (s pomalým otáčením). Venuše je zahalená mraky – kreslí se jako nažloutlá koule.
  sprite(teleso, px) {
    const detail = px > 420 && !document.documentElement.classList.contains('uspora') ? this.detail(teleso.id) : null;
    const velikost = detail && px > 700 ? 768 : detail ? 576 : px > 300 ? 384 : px > 70 ? 256 : px > 26 ? 128 : 48;
    // Zblízka se koule neotáčí (velký obrázek by se překresloval trhaně a zbytečně by zatěžoval tablet).
    const natoceni = velikost > 384 ? 0 : teleso.id === 'slunce' ? performance.now() / 40_000 : teleso.id === 'mesic' ? 0 : performance.now() / 9000;
    const klic = `${teleso.id}-${velikost}`;
    const ulozeny = this.sprity.get(klic);
    // Otáčení: nová koule nejvýš 8× za sekundu (a jen u větších), jinak stačí uložená.
    if (ulozeny && (velikost < 128 || velikost > 384 || performance.now() - ulozeny.cas < (velikost > 256 ? 250 : 125))) return ulozeny.c;
    const textura = detail || this.textury.get(teleso.id);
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

  naObrazovkuDal(p) {
    return { x: this.c.x + (p.x - this.kd.x) * this.kd.s, y: this.c.y + (p.y - this.kd.y) * this.kd.s };
  }

  // ------------------------------------------------------------------ snímek
  snimek(cas) {
    if (!this.otevreno) return;
    const dt = Math.min(0.1, (cas - this.posledni) / 1000);
    this.posledni = cas;
    this.den += this.rychlost * dt * this.zpomaleni();
    // Střed pohledu se posouvá plynule (když panel změní výšku, obraz neposkočí).
    const stred = this.stred();
    if (!this.c) this.c = stred;
    else {
      const k = 1 - Math.exp(-dt / 0.18);
      this.c = { x: this.c.x + (stred.x - this.c.x) * k, y: this.c.y + (stred.y - this.c.y) * k };
    }
    if (this.prechod) this.krokPrechodu(cas);
    else if (this.rezim === 'dal') this.krokDal(cas);
    else this.krokSoustavy(cas, dt);
    // Chyba v jednom snímku nesmí zastavit celý vesmír (další snímek to zkusí znovu).
    try {
      this.kresli(cas);
    } catch (e) {
      if (!this.chybaHlasena) console.error('vesmír', e);
      this.chybaHlasena = true;
    }
    this.hlidejStupen(cas);
    if (cas - (this.posledniPanel || 0) > 500) {
      this.posledniPanel = cas;
      const d = this.panel.querySelector('.vesmir-datum');
      if (d) d.textContent = datumText(this.den);
    }
    requestAnimationFrame((t) => this.snimek(t));
  }

  // Přelet kamery (plynule), nebo jízda za sledovaným tělesem, které se pomalu sune doprostřed.
  krokSoustavy(cas, dt) {
    if (this.cil) {
      const k = Math.min(1, (cas - this.cil.od) / this.cil.trvani);
      const e = plynule(k);
      const p = this.poloha(this.cil.id);
      this.kam.x = this.cil.x0 + (p.x - this.cil.x0) * e;
      this.kam.y = this.cil.y0 + (p.y - this.cil.y0) * e;
      this.kam.s = Math.exp(Math.log(this.cil.s0) + (Math.log(this.cil.s1) - Math.log(this.cil.s0)) * e);
      if (k >= 1) {
        const pak = this.cil.pak;
        this.cil = null;
        this.posun = { x: 0, y: 0 };
        pak?.();
      }
    } else if (this.sleduj) {
      const p = this.poloha(this.sleduj);
      const k = Math.exp(-dt / 0.35);
      this.posun.x *= k;
      this.posun.y *= k;
      this.kam.x = p.x - this.posun.x / this.kam.s;
      this.kam.y = p.y - this.posun.y / this.kam.s;
    }
  }

  // Přelet mezi hvězdami a galaxiemi: cíl (při přibližování) nebo výchozí místo (při oddalování) se po obrazovce
  // posouvá rovnoměrně – nic neuteče z obrazovky a není chvíli vidět jen prázdno.
  krokDal(cas) {
    const l = this.letD;
    if (!l) return;
    const k = Math.min(1, (cas - l.od) / l.trvani);
    const e = plynule(k);
    const s = Math.exp(Math.log(l.s0) + (Math.log(l.s1) - Math.log(l.s0)) * e);
    if (l.s1 >= l.s0) {
      this.kd.x = l.x1 - (1 - e) * (l.x1 - l.x0) * (l.s0 / s);
      this.kd.y = l.y1 - (1 - e) * (l.y1 - l.y0) * (l.s0 / s);
    } else {
      this.kd.x = l.x0 - e * (l.x0 - l.x1) * (l.s1 / s);
      this.kd.y = l.y0 - e * (l.y0 - l.y1) * (l.s1 / s);
    }
    this.kd.s = s;
    if (k >= 1) {
      this.letD = null;
      l.pak?.();
    }
  }

  // Sluneční soustava se zmenší do hvězdy Slunce a kolem se objeví další hvězdy (nebo naopak).
  krokPrechodu(cas) {
    const p = this.prechod;
    const k = Math.min(1, (cas - p.od) / p.trvani);
    const e = plynule(k);
    p.k = k;
    if (p.smer > 0) {
      this.kam.x = p.x0 * (1 - e);
      this.kam.y = p.y0 * (1 - e);
      this.kam.s = Math.exp(Math.log(p.s0) + (Math.log(p.sKonec) - Math.log(p.s0)) * e);
      this.kd = { x: 0, y: 0, s: Math.exp(Math.log(p.d0) + (Math.log(p.d1) - Math.log(p.d0)) * e) };
    } else {
      this.kd.x = p.x0 * (1 - e);
      this.kd.y = p.y0 * (1 - e);
      this.kd.s = Math.exp(Math.log(p.d0) + (Math.log(p.d1) - Math.log(p.d0)) * e);
      this.kam = { x: 0, y: 0, s: p.s1 * 0.012 ** (1 - e) };
    }
    if (k < 1) return;
    this.prechod = null;
    if (p.smer > 0) {
      this.rezim = 'dal';
      this.kd = { x: 0, y: 0, s: p.d1 };
    } else {
      this.rezim = 'soustava';
      this.kam = { x: 0, y: 0, s: p.s1 };
      this.sleduj = 'slunce';
      this.posun = { x: 0, y: 0 };
    }
    this.vybrane = null;
    this.vybraneDal = null;
    this.stupen = this.stupenTed();
    this.vykresliPanel();
    // Poprvé za Sluneční soustavou: kde to jsem a jak zpátky.
    if (p.smer > 0 && !this.napovedaVen) {
      this.napovedaVen = true;
      this.api.zobrazStav?.('✨ Jsi za Sluneční soustavou: žlutá hvězda uprostřed je Slunce. Oddaluj dál ke galaxiím, nebo se ke Slunci přibliž a vrátíš se k planetám.', 7000);
    }
    if (p.pak) p.pak();
    else this.ctiStupen();
  }

  // Průhlednost Sluneční soustavy a hvězd (při přechodu se prolínají).
  pruhlednosti() {
    const p = this.prechod;
    if (!p) return this.rezim === 'dal' ? [0, 1] : [1, 0];
    const k = p.k || 0;
    return p.smer > 0 ? [1 - hladce(0.45, 0.9, k), hladce(0.2, 0.75, k)] : [hladce(0.05, 0.5, k), 1 - hladce(0.35, 0.85, k)];
  }

  // ------------------------------------------------------------------ kreslení
  kresli(cas) {
    const g = this.g;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.globalAlpha = 1;
    g.fillStyle = '#02040b';
    g.fillRect(0, 0, this.w, this.h);
    const [aSoustava, aDal] = this.pruhlednosti();
    // Hvězdy v pozadí: dlaždice se jen trochu posouvají (jsou nekonečně daleko); za Galaxií slábnou.
    const hv = this.pozadi();
    const posun = aDal > aSoustava ? { x: -this.kd.x * this.kd.s * 0.02, y: -this.kd.y * this.kd.s * 0.02 } : { x: -this.kam.x * 18, y: -this.kam.y * 18 };
    const ox = ((posun.x % 1024) + 1024) % 1024;
    const oy = ((posun.y % 1024) + 1024) % 1024;
    g.globalAlpha = aSoustava + aDal * (1 - 0.65 * hladce(3000, 60_000, this.R()));
    for (let x = ox - 1024; x < this.w; x += 1024) for (let y = oy - 1024; y < this.h; y += 1024) g.drawImage(hv, x, y);
    if (aDal > 0.01) {
      g.globalAlpha = aDal;
      this.ukazateleDal = kresliDal(g, {
        w: this.w, h: this.h, c: this.c, x: this.kd.x, y: this.kd.y, s: this.kd.s, cas,
        dolni: this.panel.hidden ? this.h : this.panel.getBoundingClientRect().top,
        vybrane: this.vybraneDal, stupen: this.stupen, galaxie: this.galaxie,
      });
    } else this.ukazateleDal = new Map();
    this.ukazatele.clear();
    if (aSoustava > 0.01) {
      g.globalAlpha = aSoustava;
      this.kresliSoustavu();
    }
    g.globalAlpha = 1;
  }

  kresliSoustavu() {
    const g = this.g;
    const A = g.globalAlpha;
    const { s } = this.kam;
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
    g.globalAlpha = A;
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

  // ------------------------------------------------------------------ kamera ve Sluneční soustavě
  letNa(id, s1 = null, trvani = 1200, pak = null) {
    this.zoomTlacitko = null;
    this.cil = { id, x0: this.kam.x, y0: this.kam.y, s0: this.kam.s, s1: s1 ?? this.kam.s, od: performance.now(), trvani, pak };
    this.sleduj = id;
  }

  // Kamera jede za tělesem: to zůstane, kde na obrazovce je, a pak se plynule sune doprostřed.
  chyt(id) {
    if (!this.c) this.c = this.stred();
    const o = this.naObrazovku(this.poloha(id));
    this.sleduj = id;
    this.posun = { x: o.x - this.c.x, y: o.y - this.c.y };
    this.cil = null;
  }

  // Přiblížení vhodné pro těleso: Země s dráhou Měsíce, Měsíc zblízka, planeta s okolím, Slunce s vnitřními planetami.
  priblizeniPro(id) {
    if (id === 'zeme') return this.sMax() * 0.82;
    if (id === 'mesic') return this.sMax() * 1.6;
    if (id === 'slunce') return Math.min(this.w, this.h) / (2 * 1.5);
    const t = TELESA.find((x) => x.id === id);
    return Math.min(this.sMax() * 2, (0.18 * Math.min(this.w, this.h)) / t.R);
  }

  vyber(id, { kamera = true, cti = true } = {}) {
    this.vybrane = id;
    if (id && kamera) this.letNa(id, this.priblizeniPro(id));
    this.vykresliPanel();
    if (id && cti) {
      const p = this.popis(id);
      ctiSam(null, { prvek: () => this.panel.querySelector('.vesmir-uvod'), uvod: p.nazev, zpozdeni: 500 });
    }
  }

  popis(id) {
    const t = udaje(id);
    const pl = PLANETY[id];
    return { nazev: t.nazev, uvod: UVOD[id] || pl?.uvod || '', fakta: FAKTA[id] || pl?.fakta || [] };
  }

  // Těleso pod prstem nebo myší (i kousek vedle – malé planety se trefují špatně).
  blizko(x, y) {
    let nej = null;
    for (const [id, u] of this.ukazatele) {
      const d = Math.hypot(u.x - x, u.y - y) - u.r;
      if (d <= 26 && (!nej || d < nej.d)) nej = { id, d };
    }
    return nej?.id || null;
  }

  // novy = začátek přibližování (první otočení kolečkem po chvíli, nebo začátek sevření prstů);
  // kolecko = kolečko myši nebo touchpad (prsty na iPadu jdou přesně za prsty, bez zrychlení).
  zoom(faktor, kolem = null, novy = false, kolecko = false) {
    if (this.prechod) return;
    if (this.rezim === 'dal') {
      this.zoomDal(faktor, kolem, novy);
      return;
    }
    if (!this.c) this.c = this.stred();
    // Rozpracovaný přelet: kamera zůstane na tělese, kam letěla, a pokračuje od místa, kde zrovna je.
    if (this.cil) this.chyt(this.cil.id);
    if (faktor > 1 && kolem && novy) {
      // Přibližování k tělesu pod prstem nebo myší: kamera si ho vezme za cíl a jede za ním (planety obíhají).
      const id = this.blizko(kolem.x, kolem.y);
      if (id) {
        if (id !== this.sleduj) this.chyt(id);
        if (id !== this.vybrane) this.vyber(id, { kamera: false, cti: false });
      } else if (!this.sleduj || this.sleduj === 'slunce') this.sleduj = null; // prázdné místo: přibližovat k němu
    }
    const s0 = this.kam.s;
    // Zdálky se střed vrací ke Slunci (celá soustava kolem něj).
    if (faktor < 1 && this.sleduj !== 'slunce' && s0 * faktor < this.sMin() * 2.2) this.chyt('slunce');
    const t = this.sleduj ? udaje(this.sleduj) : null;
    const min = Math.min(this.w, this.h);
    // Kolečkem k tělesu rychleji: z celé soustavy je to k přistání přes stonásobné přiblížení.
    if (kolecko && faktor > 1 && t) faktor **= 1.5;
    const s1 = Math.max(this.sMin() * 0.6, Math.min(Math.max(this.sMax() * 3, t ? (0.5 * min) / t.R : 0), s0 * faktor));
    if (t) {
      const p = this.poloha(this.sleduj);
      this.kam.x = p.x - this.posun.x / s1;
      this.kam.y = p.y - this.posun.y / s1;
    } else if (kolem) {
      // Přibližovat k prstu / myši: bod pod ním zůstane na místě.
      const wx = this.kam.x + (kolem.x - this.c.x) / s0;
      const wy = this.kam.y + (kolem.y - this.c.y) / s0;
      this.kam.x = wx - (kolem.x - this.c.x) / s1;
      this.kam.y = wy - (kolem.y - this.c.y) / s1;
    }
    this.kam.s = s1;
    // Těleso je už velké skoro jako glóbus → přistát (glóbus naváže na stejnou velikost).
    if (faktor > 1 && t && t.R * s1 >= PRISTANI * min) {
      this.api.pristat(this.sleduj, t.R * s1);
      return;
    }
    // Dál než celá soustava → hvězdy kolem Slunce.
    if (faktor < 1 && s1 <= this.sMin() * 0.62) {
      this.preslapnuti = (this.preslapnuti || 0) + 1;
      if (this.preslapnuti >= 2) {
        this.preslapnuti = 0;
        this.prechodVen();
      }
    } else this.preslapnuti = 0;
  }

  letNaCelou() {
    this.zoomTlacitko = null;
    this.cil = { id: 'slunce', x0: this.kam.x, y0: this.kam.y, s0: this.kam.s, s1: this.sMin(), od: performance.now(), trvani: 1400 };
    this.sleduj = 'slunce';
  }

  // ------------------------------------------------------------------ hvězdy a galaxie
  prechodVen(pak = null) {
    if (this.prechod || this.rezim !== 'soustava') return;
    const pul = Math.min(this.w, this.h) / 2;
    this.cil = null;
    this.sleduj = null;
    // Soustava se scvrkne až do tečky (i když se letí rovnou od Země), hvězdy přiletí z okrajů.
    this.prechod = { smer: 1, od: performance.now(), trvani: 1500, x0: this.kam.x, y0: this.kam.y, s0: this.kam.s, sKonec: this.sMin() * 0.012, d0: pul / 0.3, d1: pul / R_ZACATEK, pak };
    this.kd = { x: 0, y: 0, s: this.prechod.d0 };
    this.letD = null;
    this.nactiDal();
  }

  prechodDovnitr(pak = null) {
    if (this.prechod || this.rezim !== 'dal') return;
    const pul = Math.min(this.w, this.h) / 2;
    this.letD = null;
    this.prechod = { smer: -1, od: performance.now(), trvani: 1500, x0: this.kd.x, y0: this.kd.y, d0: this.kd.s, d1: pul / 0.3, s1: this.sMin() * 0.9, pak };
  }

  letDal(x, y, R, trvani = 1400, pak = null) {
    this.zoomTlacitko = null;
    const pul = Math.min(this.w, this.h) / 2;
    const s1 = pul / Math.max(R_MIN, Math.min(R_MAX, R));
    this.letD = { x0: this.kd.x, y0: this.kd.y, s0: this.kd.s, x1: x, y1: y, s1, od: performance.now(), trvani, pak };
  }

  zoomDal(faktor, kolem, novy) {
    this.letD = null;
    const pul = Math.min(this.w, this.h) / 2;
    const s0 = this.kd.s;
    const sNejvic = pul / R_MIN;
    const s1 = Math.max(pul / R_MAX, Math.min(sNejvic, s0 * faktor));
    if (kolem) {
      const wx = this.kd.x + (kolem.x - this.c.x) / s0;
      const wy = this.kd.y + (kolem.y - this.c.y) / s0;
      this.kd.x = wx - (kolem.x - this.c.x) / s1;
      this.kd.y = wy - (kolem.y - this.c.y) / s1;
    }
    this.kd.s = s1;
    if (novy) this.napovedaDal = false;
    // Na nejbližším pohledu a ještě blíž: ke Slunci zpátky do Sluneční soustavy; k jiné hvězdě se doletět nedá.
    if (faktor > 1 && s1 >= sNejvic * 0.999) {
      this.preslapnuti = (this.preslapnuti || 0) + 1;
      if (this.preslapnuti < 2) return;
      this.preslapnuti = 0;
      const sl = this.naObrazovkuDal({ x: 0, y: 0 });
      const naObrazovce = sl.x > 0 && sl.x < this.w && sl.y > 0 && sl.y < this.h;
      const pod = kolem ? this.zasahDal(kolem.x, kolem.y) : null;
      if (pod && pod !== 'slunce' && pod !== 'domu') {
        if (!this.napovedaDal) this.api.zobrazStav?.('🔭 Blíž k hvězdám nedoletíme – jsou moc daleko. Klepni na hvězdu a podívej se na ni dalekohledem.', 5000);
        this.napovedaDal = true;
      } else if (naObrazovce) {
        this.letDal(0, 0, R_MIN, 500, () => this.prechodDovnitr());
      } else if (!this.napovedaDal) {
        this.api.zobrazStav?.('☀️ Slunce je tam, kam ukazuje žlutá šipka – klepni na ni a poletíš domů.', 5000);
        this.napovedaDal = true;
      }
    } else this.preslapnuti = 0;
  }

  zasahDal(x, y) {
    let nej = null;
    for (const [id, u] of this.ukazateleDal) {
      const d = Math.hypot(u.x - x, u.y - y);
      if (d <= Math.max(u.r + 6, 20) && (!nej || d < nej.d)) nej = { id, d };
    }
    return nej?.id || null;
  }

  // Ukázat hvězdu nebo galaxii (z klepnutí, tipu v panelu nebo z hledání).
  ukazDal(id, { hned = false } = {}) {
    const o = OBJEKTY.find((x) => x.id === id);
    if (!o) return;
    this.nactiDal();
    const st = STUPNE.find((s) => s.id === o.stupen);
    const R = o.druh === 'galaxie' ? o.prumer * 1.25 : Math.min(st.R * 1.4, Math.max(st.R * 0.5, this.rezim === 'dal' ? this.R() : st.R));
    if (hned || this.rezim !== 'dal') {
      this.rezim = 'dal';
      this.prechod = null;
      this.cil = null;
      this.letD = null;
      this.kd = { x: o.x, y: o.y, s: Math.min(this.w, this.h) / 2 / R };
    } else this.letDal(o.x, o.y, R, 1500);
    this.vyberDal(id);
  }

  vyberDal(id) {
    this.vybraneDal = id;
    this.stupen = this.stupenTed();
    this.vykresliPanel();
    if (id) ctiSam(null, { prvek: () => this.panel.querySelector('.vesmir-uvod'), uvod: id === 'slunce' ? 'Slunce' : OBJEKTY.find((o) => o.id === id)?.n, zpozdeni: 500 });
  }

  // Hledání: hvězda nebo galaxie podle jména z noční oblohy (vrátí false, když na mapě není).
  ukazObjekt(nazev) {
    const o = OBJEKTY.find((x) => x.o === nazev || x.n === nazev);
    if (!o) return false;
    if (!this.otevreno) this.otevri({ dal: o.id });
    else if (this.rezim === 'soustava') this.prechodVen(() => this.ukazDal(o.id));
    else this.ukazDal(o.id);
    return true;
  }

  // Co ukáže dalekohled: záznam z noční oblohy, nebo poloha hvězdy, kterou noční obloha nemá.
  cilDalekohledu(o) {
    const z = o.o && this.oblohaData ? [...this.oblohaData.hvezdy, ...this.oblohaData.objekty].find((x) => x.n === o.o) : null;
    if (z) return z;
    if (o.dalekohled) return { n: o.n, bod: o.dalekohled.bod, fov: o.dalekohled.fov, druh: 'galaxie', popis: o.popis, vzdalenost: '' };
    return { n: o.n, bod: [o.ra, o.dec], fov: o.druh === 'hvezda' ? 5 : 2, popis: o.popis || '', vzdalenost: textLet(o.ly), ...(o.druh === 'hvezda' ? {} : { druh: o.druh }) };
  }

  // ------------------------------------------------------------------ stupně „kde jsem“
  stupenTed() {
    if (this.rezim === 'dal') return stupenPodleR(this.R(), Math.hypot(this.kd.x, this.kd.y));
    const uZeme = this.sleduj === 'zeme' || this.sleduj === 'mesic' || this.cil?.id === 'zeme' || this.cil?.id === 'mesic';
    return uZeme && this.kam.s >= this.sMax() * 0.3 ? 'mesic' : 'soustava';
  }

  // Když se stupeň změní (přibližováním nebo oddalováním), řada v panelu se hned přepne a popis se ukáže,
  // až se pohled chvíli nemění (ať panel při plynulém zoomu neskáče).
  hlidejStupen(cas) {
    if (this.prechod) return;
    const ted = this.stupenTed();
    if (ted !== this.stupen) {
      this.stupen = ted;
      this.zmenaStupne = cas;
      for (const b of this.panel.querySelectorAll('.vesmir-stupen')) b.setAttribute('aria-current', b.dataset.stupen === ted ? 'step' : 'false');
      const span = this.panel.querySelector('.cas-hlava span');
      if (span && !this.vybraneDal && !this.vybrane) span.textContent = STUPNE.find((s) => s.id === ted)?.nazev || '';
    }
    if (this.zmenaStupne && cas - this.zmenaStupne > 450) {
      this.zmenaStupne = 0;
      if (!this.vybraneDal && !this.vybrane) {
        this.vykresliPanel();
        this.ctiStupen();
      }
    }
  }

  ctiStupen() {
    const st = STUPNE.find((s) => s.id === this.stupen);
    if (st) ctiSam(null, { prvek: () => this.panel.querySelector('.vesmir-uvod'), uvod: st.nazev, zpozdeni: 400 });
  }

  // Přelet na stupeň: mezi hvězdami plynule, do Sluneční soustavy a zpátky přes přechod.
  naStupen(id) {
    if (this.prechod) return;
    const min = Math.min(this.w, this.h);
    this.vybraneDal = null;
    if (id === 'zeme' || id === 'mesic' || id === 'soustava') {
      const tam = () => {
        this.vybrane = null;
        // Na Zemi: přiletět k ní a přiblížit se, až je velká jako glóbus – pak glóbus naváže.
        if (id === 'zeme') this.letNa('zeme', (PRISTANI * 1.05 * min) / TELESA[3].R, 1700, () => this.api.naZemi(PRISTANI * 1.05 * min));
        else if (id === 'mesic') this.letNa('zeme', this.sMax() * 0.82, 1400);
        else this.letNaCelou();
        this.vykresliPanel();
      };
      if (this.rezim === 'dal') this.letDal(0, 0, R_MIN, 1300, () => this.prechodDovnitr(tam));
      else tam();
      return;
    }
    const st = STUPNE.find((s) => s.id === id);
    if (this.rezim === 'soustava') this.prechodVen(() => this.letDal(st.x, st.y, st.R, 1700));
    else this.letDal(st.x, st.y, st.R, 1700);
    this.vykresliPanel();
  }

  // ------------------------------------------------------------------ ovládání
  ovladani() {
    const c = this.canvas;
    const prsty = new Map();
    let tah = null;
    let stipnuti = null;
    c.addEventListener('pointerdown', (e) => {
      try { c.setPointerCapture(e.pointerId); } catch { /* prst už není (nebo umělá událost) */ }
      prsty.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
      if (prsty.size === 1) {
        const k = this.rezim === 'dal' ? this.kd : this.kam;
        tah = { x: e.offsetX, y: e.offsetY, kx: k.x, ky: k.y, pohyb: 0 };
      }
      if (prsty.size === 2) {
        const [a, b] = [...prsty.values()];
        this.zoomTlacitko = null;
        stipnuti = { d: Math.hypot(a.x - b.x, a.y - b.y), novy: true };
        tah = null;
      }
    });
    c.addEventListener('pointermove', (e) => {
      if (!prsty.has(e.pointerId)) return;
      prsty.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
      if (stipnuti && prsty.size === 2) {
        const [a, b] = [...prsty.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d > 0 && stipnuti.d > 0 && Math.abs(d / stipnuti.d - 1) > 0.002) {
          this.zoom(d / stipnuti.d, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, stipnuti.novy);
          stipnuti.novy = false;
          stipnuti.d = d;
        }
      } else if (tah && !this.prechod) {
        const dx = e.offsetX - tah.x;
        const dy = e.offsetY - tah.y;
        tah.pohyb = Math.max(tah.pohyb, Math.hypot(dx, dy));
        if (tah.pohyb > 6) {
          this.zoomTlacitko = null;
          if (this.rezim === 'dal') {
            this.letD = null;
            this.kd.x = tah.kx - dx / this.kd.s;
            this.kd.y = tah.ky - dy / this.kd.s;
          } else {
            this.sleduj = null;
            this.cil = null;
            this.kam.x = tah.kx - dx / this.kam.s;
            this.kam.y = tah.ky - dy / this.kam.s;
          }
        }
      }
    });
    let posledniTuk = null;
    const konec = (e) => {
      if (tah && tah.pohyb <= 6 && prsty.size === 1 && !this.prechod && e.pointerType === 'touch') {
        const ted = performance.now();
        if (posledniTuk && ted - posledniTuk.t < 320 && Math.hypot(e.offsetX - posledniTuk.x, e.offsetY - posledniTuk.y) < 30) {
          posledniTuk = null;
          prsty.delete(e.pointerId);
          tah = null;
          this.zoom(2, { x: e.offsetX, y: e.offsetY }, true, true);
          return;
        }
        posledniTuk = { t: ted, x: e.offsetX, y: e.offsetY };
      }
      if (tah && tah.pohyb <= 6 && prsty.size === 1 && !this.prechod) {
        if (this.rezim === 'dal') {
          const id = this.zasahDal(e.offsetX, e.offsetY);
          if (id === 'domu') this.letDal(0, 0, Math.min(this.R(), 40), 1500, () => this.vyberDal('slunce'));
          else if (id) this.vyberDal(id);
        } else {
          const id = this.blizko(e.offsetX, e.offsetY);
          if (id) this.vyber(id);
        }
      }
      prsty.delete(e.pointerId);
      if (prsty.size < 2) stipnuti = null;
      if (!prsty.size) tah = null;
    };
    c.addEventListener('pointerup', konec);
    c.addEventListener('pointercancel', (e) => { prsty.delete(e.pointerId); tah = null; stipnuti = null; });
    let posledniKolecko = 0;
    let kde = null;
    c.addEventListener('wheel', (e) => {
      e.preventDefault();
      const ted = performance.now();
      const novy = ted - posledniKolecko > 350 || !kde || Math.hypot(e.offsetX - kde.x, e.offsetY - kde.y) > 24;
      posledniKolecko = ted;
      kde = { x: e.offsetX, y: e.offsetY };
      // Řádky (Firefox) na pixely; sevření prstů na touchpadu (ctrlKey) dává malá čísla.
      const dy = (e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY) * (e.ctrlKey ? 4 : 1);
      this.zoom(Math.exp(-Math.max(-600, Math.min(600, dy)) * 0.0016), kde, novy, true);
    }, { passive: false });
    c.addEventListener('dblclick', (e) => this.zoom(2, { x: e.offsetX, y: e.offsetY }, true));
    window.addEventListener('resize', () => { if (this.otevreno) this.velikost(); });
  }

  // ------------------------------------------------------------------ panel
  radekStupnu() {
    return h('div', { class: 'vesmir-stupne', role: 'group', 'aria-label': 'Kde ve vesmíru jsem – klepni a poletíš tam' },
      ...STUPNE.map((s) => h('button', {
        type: 'button', class: 'vesmir-stupen', 'data-stupen': s.id, title: s.nazev, 'aria-label': s.nazev,
        'aria-current': s.id === this.stupen ? 'step' : 'false', onclick: () => this.naStupen(s.id),
      }, h('span', { class: 'vesmir-stupen-ikona', 'aria-hidden': 'true' }, s.ikona), h('span', { class: 'vesmir-stupen-nazev', 'aria-hidden': 'true' }, s.kratce))));
  }

  vykresliPanel() {
    this.stupen = this.stupenTed();
    const st = STUPNE.find((s) => s.id === this.stupen);
    let nadpis = st?.nazev || 'Vesmír';
    let obsah;
    if (this.rezim === 'dal') {
      if (this.vybraneDal) {
        obsah = this.kartaDal(this.vybraneDal);
        nadpis = this.vybraneDal === 'slunce' ? 'Slunce' : OBJEKTY.find((o) => o.id === this.vybraneDal)?.n || nadpis;
      } else obsah = this.uvodDal(st);
    } else if (this.vybrane) {
      const id = this.vybrane;
      const p = this.popis(id);
      nadpis = p.nazev;
      const uvod = h('p', { class: 'dejiny-text vesmir-uvod' }, p.uvod, ' ', tlacitkoCti(() => uvod, 'Přečíst'));
      obsah = [
        uvod,
        p.fakta.length ? h('dl', { class: 'fakta planeta-fakta' }, ...p.fakta.slice(0, 4).map(([a, b]) => h('div', {}, h('dt', {}, a), h('dd', {}, b)))) : null,
        h('div', { class: 'info-tlacitka' },
          h('button', { type: 'button', class: 'tlacitko-hlavni', onclick: () => this.api.pristat(id) },
            id === 'zeme' ? '🌍 Zpátky na Zemi' : id === 'slunce' ? '🔭 Prohlédnout Slunce zblízka' : `🚀 Přistát: ${p.nazev}`),
          h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => { this.vybrane = null; this.sleduj = null; this.cil = null; this.letNaCelou(); this.vykresliPanel(); } }, '🔭 Celá soustava')),
        h('p', { class: 'vesmir-tip' }, 'Tip: přibliž se k tělesu kolečkem nebo prsty a přistaneš na něm samo.'),
      ];
    } else {
      const uvod = h('p', { class: 'dejiny-text vesmir-uvod' }, st?.text || '', ' ', tlacitkoCti(() => uvod, 'Přečíst'));
      obsah = [uvod, h('div', { class: 'stitky vesmir-telesa' }, ...[...TELESA, MESIC].map((t) => h('button', { type: 'button', class: 'stitek', onclick: () => this.vyber(t.id) }, t.nazev)))];
    }
    const casovani = this.rezim === 'soustava' ? h('div', { class: 'vesmir-cas' },
      h('button', { type: 'button', class: 'tlacitko-sekundarni', 'aria-label': this.rychlost ? 'Zastavit planety' : 'Pustit planety', onclick: () => { this.rychlost = this.rychlost ? 0 : 6; this.vykresliPanel(); } },
        this.rychlost ? '⏸ Zastavit' : '▶ Obíhat'),
      h('button', { type: 'button', class: 'tlacitko-sekundarni', 'aria-label': 'Rychleji', onclick: () => { this.rychlost = this.rychlost >= 60 ? 6 : 60; this.vykresliPanel(); } },
        this.rychlost >= 60 ? '🐢 Pomaleji' : '🐇 Rychleji'),
      h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => { this.den = (Date.now() - J2000) / DEN; this.rychlost = 0; this.vykresliPanel(); } }, '📅 Dnes'),
      h('span', { class: 'vesmir-datum', 'aria-live': 'off' }, datumText(this.den))) : null;
    this.panel.replaceChildren(
      hlavaSbalovaci(this.panel,
        h('strong', {}, '🚀 Vesmír'), h('span', {}, nadpis),
        tlacitkoSbalit(this.panel),
        h('button', { type: 'button', class: 'zavrit rezim-zpet', 'aria-label': 'Zavřít vesmír a vrátit se na Zemi', onclick: () => this.api.naZemi() }, '🌍 Zpět na Zemi')),
      this.radekStupnu(),
      ...obsah.filter(Boolean),
      casovani || '');
  }

  uvodDal(st) {
    const uvod = h('p', { class: 'dejiny-text vesmir-uvod' }, st?.text || '', ' ', tlacitkoCti(() => uvod, 'Přečíst'));
    const tipy = OBJEKTY.filter((o) => o.stupen === st?.id);
    return [
      uvod,
      h('div', { class: 'obloha-zajimavosti vesmir-tipy', role: 'group', 'aria-label': 'Co tu je' },
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.api.dalekohled(null) }, '🔭 Dalekohled'),
        ...tipy.map((o) => h('button', { type: 'button', class: 'stitek', onclick: () => this.ukazDal(o.id) }, `${DRUHY[o.druh].split(' ')[0]} ${o.n}`))),
    ];
  }

  kartaDal(id) {
    const zpet = h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => { this.vybraneDal = null; this.vykresliPanel(); } }, '✕ Zavřít');
    if (id === 'slunce') {
      const uvod = h('p', { class: 'dejiny-text vesmir-uvod' }, 'Slunce je naše hvězda – úplně obyčejná, jen je nám ze všech nejblíž. Jeho světlo k nám letí 8 minut, z další nejbližší hvězdy přes 4 roky. Kolem něj obíhá osm planet.',
        ' ', tlacitkoCti(() => uvod, 'Přečíst'));
      return [uvod, h('div', { class: 'info-tlacitka' },
        h('button', { type: 'button', class: 'tlacitko-hlavni', onclick: () => this.naStupen('soustava') }, '🪐 Do Sluneční soustavy'), zpet)];
    }
    const o = OBJEKTY.find((x) => x.id === id);
    const z = o.o && this.oblohaData ? [...this.oblohaData.hvezdy, ...this.oblohaData.objekty].find((x) => x.n === o.o) : null;
    const popis = o.popis || z?.popis || '';
    const mlecna = o.id === 'mlecna';
    const uvod = h('p', { class: 'dejiny-text vesmir-uvod' }, popis,
      mlecna ? ' Jsme uvnitř – Slunce je asi v polovině cesty od středu ke kraji.' : ` Světlo odtud k nám letí ${textRoku(o.ly)}.`,
      ' ', tlacitkoCti(() => uvod, 'Přečíst'));
    return [
      h('p', { class: 'obloha-druh' }, mlecna ? '🌌 naše Galaxie · tady jsme' : `${DRUHY[o.druh]} · ${textLet(o.ly)} od nás`),
      uvod,
      h('div', { class: 'info-tlacitka' },
        h('button', { type: 'button', class: 'tlacitko-hlavni', onclick: () => this.api.dalekohled(this.cilDalekohledu(o)) }, '🔭 Podívej se dalekohledem'),
        zpet),
    ];
  }
}
