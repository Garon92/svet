// Prstence Saturnu na glóbu Saturnu. MapLibre kreslí jen kouli – prstence se kreslí přes mapu do průhledného plátna.
// Rovina prstenců je rovník: z rovníku je vidíme z boku (čára), z vyšších šířek jako elipsu, a zadní polovinu
// prstenců za planetou zakryje koule. Zblízka (planeta přes celou obrazovku) nebo při naklonění se nekreslí.
const PASY = [ // vnitřní a vnější poloměr (v poloměrech Saturnu) a barva: prstenec C, B a A (mezi B a A je Cassiniho dělení)
  [1.24, 1.53, 'rgba(150, 132, 104, 0.4)'],
  [1.53, 1.95, 'rgba(226, 206, 160, 0.88)'],
  [2.03, 2.27, 'rgba(208, 188, 148, 0.72)'],
];

export class Prstence {
  constructor(map) {
    this.map = map;
    this.zapnuto = false;
    this.platno = null;
    this.prekresli = () => this.vykresli();
  }

  zapni(zap) {
    if (zap === this.zapnuto) return;
    this.zapnuto = zap;
    if (zap) {
      this.platno ||= Object.assign(document.createElement('canvas'), { className: 'prstence' });
      this.platno.setAttribute('aria-hidden', 'true');
      this.map.getContainer().append(this.platno);
      this.map.on('move', this.prekresli);
      this.map.on('resize', this.prekresli);
      this.vykresli();
    } else {
      this.map.off('move', this.prekresli);
      this.map.off('resize', this.prekresli);
      this.platno?.remove();
    }
  }

  vykresli() {
    const c = this.platno;
    if (!c || !this.zapnuto) return;
    const kontejner = this.map.getContainer();
    const w = kontejner.clientWidth;
    const hgt = kontejner.clientHeight;
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(hgt * dpr)) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(hgt * dpr);
    }
    const g = c.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, hgt);
    const R = 81.49 * 2 ** this.map.getZoom(); // poloměr koule na obrazovce (px)
    if (this.map.getPitch() > 4 || R > Math.max(w, hgt) * 0.9) return;
    const stred = this.map.project(this.map.getCenter());
    const sirka = (this.map.getCenter().lat * Math.PI) / 180;
    const otoceni = (-this.map.getBearing() * Math.PI) / 180;
    g.save();
    g.translate(stred.x, stred.y);
    g.rotate(otoceni);
    g.scale(1, Math.max(0.025, Math.abs(Math.sin(sirka))));
    for (const [vnitrni, vnejsi, barva] of PASY) {
      g.beginPath();
      g.arc(0, 0, R * vnejsi, 0, Math.PI * 2);
      g.arc(0, 0, R * vnitrni, 0, Math.PI * 2, true);
      g.fillStyle = barva;
      g.fill('evenodd');
    }
    g.restore();
    // Zadní polovina prstenců je za planetou: kde je koule, smazat ji (ze severu je zadní polovina nahoře).
    g.save();
    g.globalCompositeOperation = 'destination-out';
    g.beginPath();
    g.arc(stred.x, stred.y, R, 0, Math.PI * 2);
    g.clip();
    g.translate(stred.x, stred.y);
    g.rotate(otoceni);
    g.fillRect(-R * 3, sirka >= 0 ? -R * 3 : 0, R * 6, R * 3);
    g.restore();
  }
}
