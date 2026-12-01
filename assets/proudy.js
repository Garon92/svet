// Mořské proudy: velké „řeky v oceánu“ – teplé (červené) a studené (modré), čárky plují po směru proudu.
// Trasy jsou zjednodušené podle školních map.
export const PROUDY = [
  ['Golfský proud', 'tepla', 'Nese teplou vodu z Mexického zálivu přes Atlantik k Evropě – proto je v Norsku tepleji než na Sibiři ve stejné šířce.',
    [[-87, 24], [-80, 25.5], [-79.5, 30], [-75, 35.5], [-65, 39], [-50, 42], [-35, 47], [-20, 52], [-8, 57], [5, 62], [15, 68], [25, 71]]],
  ['Kuro-šio', 'tepla', 'Teplý proud podél Japonska – „černý proud“ podle tmavě modré vody.',
    [[122, 18], [124, 24], [129, 30], [135, 33.5], [141, 36], [150, 38], [165, 40], [180, 41]]],
  ['Brazilský proud', 'tepla', 'Teplá voda podél pobřeží Brazílie na jih.', [[-35, -8], [-38, -15], [-41, -23], [-47, -30], [-52, -37]]],
  ['Východoaustralský proud', 'tepla', 'Teplý proud podél Austrálie (ten, po kterém plula želva ve filmu Hledá se Nemo).', [[155, -12], [154, -20], [153.5, -28], [152, -35], [153, -40]]],
  ['Agulhaský proud', 'tepla', 'Rychlý teplý proud podél jižní Afriky – jeden z nejrychlejších na světě.', [[40, -12], [36, -22], [32, -30], [27, -34], [22, -37]]],
  ['Humboldtův proud', 'studeny', 'Studený proud podél Chile a Peru – voda je plná ryb a díky němu žijí tučňáci až u rovníku na Galapágách.',
    [[-74, -45], [-74, -35], [-72, -25], [-77, -15], [-81, -6], [-88, -1]]],
  ['Kalifornský proud', 'studeny', 'Studená voda podél Kalifornie – proto je tam moře i v létě chladné.', [[-130, 48], [-126, 42], [-122, 36], [-118, 30], [-114, 24]]],
  ['Benguelský proud', 'studeny', 'Studený proud podél jihozápadní Afriky – kvůli němu u pobřeží vznikla poušť Namib.', [[18, -34], [15, -28], [12, -21], [10, -14], [8, -8]]],
  ['Labradorský proud', 'studeny', 'Studený proud ze severu, nese ledovce – jeden z nich potopil Titanic.', [[-60, 66], [-58, 58], [-54, 52], [-50, 46], [-52, 43]]],
  ['Antarktický cirkumpolární proud', 'studeny', 'Největší proud na světě – obtéká celou Antarktidu dokola.', Array.from({ length: 37 }, (_, i) => [-180 + i * 10, -58 + 4 * Math.sin(i / 3)])],
  ['Kanárský proud', 'studeny', 'Studený proud podél severozápadní Afriky ke Kanárským ostrovům.', [[-12, 42], [-14, 35], [-16, 28], [-18, 21], [-21, 14]]],
  ['Severní rovníkový proud', 'tepla', 'Pasáty ženou teplou vodu podél rovníku od Afriky k Americe – tudy plul i Kolumbus.', [[-20, 15], [-35, 14], [-50, 13], [-62, 14], [-75, 16]]],
];

class Proudy {
  constructor({ map, prvniPopisek }) {
    this.map = map;
    this.prvniPopisek = prvniPopisek;
    this.zapnuto = false;
  }

  pridej() {
    if (this.map.getSource('proudy')) return;
    this.map.addSource('proudy', {
      type: 'geojson', data: {
        type: 'FeatureCollection',
        features: PROUDY.map(([n, druh, text, body], i) => ({ type: 'Feature', properties: { i, n, druh }, geometry: { type: 'LineString', coordinates: body } })),
      },
    });
    const pred = this.map.getLayer(this.prvniPopisek) ? this.prvniPopisek : undefined;
    this.map.addLayer({
      id: 'proudy-cary', type: 'line', source: 'proudy', layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': ['match', ['get', 'druh'], 'tepla', '#ff6b4a', '#4fb3ff'], 'line-width': ['interpolate', ['linear'], ['zoom'], 1, 3, 5, 6], 'line-opacity': 0.75, 'line-dasharray': [2, 2] },
    }, pred);
    this.map.addLayer({
      id: 'proudy-popisky', type: 'symbol', source: 'proudy',
      layout: { 'symbol-placement': 'line', 'text-field': ['get', 'n'], 'text-font': ['Noto Sans Bold'], 'text-size': 11, 'text-offset': [0, -0.9], 'symbol-spacing': 400 },
      paint: { 'text-color': ['match', ['get', 'druh'], 'tepla', '#ffb3a3', '#a9dcff'], 'text-halo-color': 'rgba(0,0,0,0.85)', 'text-halo-width': 1.4 },
    }, pred);
  }

  // Čárky „plují“: posouvá se vzor přerušované čáry.
  animuj() {
    const kroky = [[0, 4, 3], [0.5, 4, 2.5], [1, 4, 2], [1.5, 4, 1.5], [2, 4, 1], [2.5, 4, 0.5], [3, 4, 0], [0, 0.5, 3, 3.5], [0, 1, 3, 3], [0, 1.5, 3, 2.5], [0, 2, 3, 2], [0, 2.5, 3, 1.5], [0, 3, 3, 1], [0, 3.5, 3, 0.5]];
    let i = 0;
    let posledni = 0;
    const krok = (t) => {
      if (!this.zapnuto) return;
      if (t - posledni > 90 && !document.documentElement.classList.contains('uspora') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        posledni = t;
        i = (i + 1) % kroky.length;
        if (this.map.getLayer('proudy-cary')) this.map.setPaintProperty('proudy-cary', 'line-dasharray', kroky[i]);
      }
      this.smycka = requestAnimationFrame(krok);
    };
    this.smycka = requestAnimationFrame(krok);
  }

  nastav(zap) {
    this.zapnuto = zap;
    cancelAnimationFrame(this.smycka);
    if (!zap) {
      for (const l of ['proudy-cary', 'proudy-popisky']) if (this.map.getLayer(l)) this.map.setLayoutProperty(l, 'visibility', 'none');
      return;
    }
    this.pridej();
    for (const l of ['proudy-cary', 'proudy-popisky']) this.map.setLayoutProperty(l, 'visibility', 'visible');
    this.animuj();
  }

  popis(i) { return PROUDY[i]; }
}

export function vytvor(api) {
  return new Proudy(api);
}
