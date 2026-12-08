// Pravítko (vzdálenost po povrchu Země) a porovnání skutečné velikosti státu přetažením po glóbu.
const R = 6371.0088; // poloměr Země v km
const rad = (d) => (d * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;
const PRAZDNE = { type: 'FeatureCollection', features: [] };
const CESKO = [15.47, 49.82]; // střed Česka
const cislo = new Intl.NumberFormat('cs-CZ');

export function vzdalenost([lon1, lat1], [lon2, lat2]) {
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}

const vektor = ([lon, lat]) => [Math.cos(rad(lat)) * Math.cos(rad(lon)), Math.cos(rad(lat)) * Math.sin(rad(lon)), Math.sin(rad(lat))];
const zVektoru = ([x, y, z]) => [deg(Math.atan2(y, x)), deg(Math.atan2(z, Math.hypot(x, y)))];

// Délky v čáře „rozbalí“, aby nepřeskakovaly přes 180. poledník (MapLibre si je pak sám zalomí).
function rozbal(body) {
  for (let i = 1; i < body.length; i++) {
    while (body[i][0] - body[i - 1][0] > 180) body[i][0] -= 360;
    while (body[i][0] - body[i - 1][0] < -180) body[i][0] += 360;
  }
  return body;
}

// Hlavní kružnice mezi dvěma body (nejkratší cesta po povrchu Země).
export function oblouk(a, b, krok = 1) {
  const va = vektor(a);
  const vb = vektor(b);
  const uhel = Math.acos(Math.min(1, Math.max(-1, va[0] * vb[0] + va[1] * vb[1] + va[2] * vb[2])));
  const n = Math.max(2, Math.ceil(deg(uhel) / krok));
  const s = Math.sin(uhel) || 1;
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const ka = Math.sin((1 - t) * uhel) / s;
    const kb = Math.sin(t * uhel) / s;
    out.push(zVektoru([ka * va[0] + kb * vb[0], ka * va[1] + kb * vb[1], ka * va[2] + kb * vb[2]]));
  }
  return rozbal(out);
}

// Plocha mnohoúhelníku na kouli (hrany po hlavních kružnicích, I052): součet sférických přebytků trojúhelníků
// vějířem z prvního rohu (vzorec Van Oosterom–Strackee). Příspěvky mají znaménko, takže to sedí i pro nekonvexní tvar.
export function plocha(body) {
  if (body.length < 3) return 0;
  const v = body.map(vektor);
  const tecka = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  let soucet = 0;
  for (let i = 1; i < v.length - 1; i++) {
    const [a, b, c] = [v[0], v[i], v[i + 1]];
    const bxc = [b[1] * c[2] - b[2] * c[1], b[2] * c[0] - b[0] * c[2], b[0] * c[1] - b[1] * c[0]];
    soucet += 2 * Math.atan2(tecka(a, bxc), 1 + tecka(a, b) + tecka(b, c) + tecka(c, a));
  }
  return Math.abs(soucet) * R * R;
}
export function obvod(body) {
  let km = 0;
  for (let i = 0; i < body.length; i++) km += vzdalenost(body[i], body[(i + 1) % body.length]);
  return km;
}
export function textPlochy(km2) {
  if (km2 < 1) return `${cislo.format(Math.max(100, Math.round((km2 * 1e6) / 100) * 100))} m²`;
  return `${cislo.format(km2 < 10 ? Math.round(km2 * 10) / 10 : km2 < 10_000 ? Math.round(km2) : Math.round(km2 / 100) * 100)} km²`;
}
// Porovnání s něčím známým: fotbalové hřiště (105 × 68 m), Praha (496 km²), Česko (78 871 km²).
export function srovnaniPlochy(km2) {
  const kolikrat = (x) => cislo.format(x >= 10 ? Math.round(x) : Math.round(x * 10) / 10);
  if (km2 < 5) {
    // Menší plocha než tři čtvrtě hřiště: kolik procent hřiště (dřív tu bylo „asi 1 hřiště“ i pro 100 m²).
    if (km2 / 0.00714 < 0.75) return `Je to asi ${Math.max(1, Math.round((km2 / 0.00714) * 100))} % rozlohy fotbalového hřiště.`;
    const n = Math.max(1, Math.round(km2 / 0.00714));
    return `Vešlo by se sem asi ${cislo.format(n)} ${n === 1 ? 'fotbalové hřiště' : n < 5 ? 'fotbalová hřiště' : 'fotbalových hřišť'}.`;
  }
  if (km2 < 20_000) {
    const x = km2 / 496;
    return x >= 1.5 ? `Je to asi ${kolikrat(x)}× větší než celá Praha.` : x >= 0.75 ? 'Je to asi tak velké jako Praha.' : `Je to asi ${Math.round(x * 100)} % rozlohy Prahy.`;
  }
  const x = km2 / 78_871;
  return x >= 1.5 ? `Je to asi ${kolikrat(x)}× větší než Česko.` : x >= 0.75 ? 'Je to asi tak velké jako Česko.' : `Je to asi ${Math.round(x * 100)} % rozlohy Česka.`;
}

const dni = (n) => `${cislo.format(n)} ${n === 1 ? 'den' : n < 5 ? 'dny' : 'dní'}`;

export function dobaCesty(km) {
  const hodiny = (h) => {
    if (h < 1) return `${Math.max(5, Math.round((h * 60) / 5) * 5)} minut`;
    if (h < 48) return `${cislo.format(Math.round(h * 2) / 2)} h`;
    return dni(Math.round(h / 24));
  };
  // Letadlo ~800 km/h (+ start a přistání), auto ~90 km/h a pěšky 5 km/h po silnicích – ty bývají asi o pětinu delší než vzdušná čára.
  return {
    // Po silnici (I053): odhad – vzdušná čára + pětina (přes oceán se po silnici nejezdí).
    silnice: km > 4000 ? null : Math.round((km * 1.2) / (km > 100 ? 10 : 1)) * (km > 100 ? 10 : 1),
    letadlo: hodiny(km / 800 + 0.5),
    auto: km > 4000 ? null : hodiny((km * 1.2) / 90),
    pesky: `${dni(Math.max(1, Math.round((km * 1.2) / 5 / 8)))} (8 h chůze denně)`,
    kolo: km > 15_000 ? null : `${dni(Math.max(1, Math.round((km * 1.2) / 15 / 6)))} (6 h na kole denně)`,
  };
}

export class Pravitko {
  /** @param map MapLibre, onVysledek({km, doba}) – volá se po změření, onPlocha({km2, obvod, rohu} | null), onStav(text) */
  constructor(map, { onVysledek, onPlocha, onStav } = {}) {
    this.map = map;
    this.onVysledek = onVysledek;
    this.onPlocha = onPlocha;
    this.onStav = onStav;
    this.aktivni = false;
    this.rezim = 'delka';
    this.body = [];
  }

  // rezim 'delka' = vzdálenost dvou míst, 'plocha' = tvar z rohů (I052).
  zapni(rezim = 'delka') {
    this.aktivni = true;
    this.rezim = rezim;
    this.body = [];
    this.map.getCanvas().style.cursor = 'crosshair';
    this.map.getSource('mereni')?.setData(PRAZDNE);
    this.onStav?.(rezim === 'plocha' ? 'Měření plochy: klikej postupně na rohy tvaru – aspoň na tři.' : 'Měření: klikni na místo, odkud měříš, a pak na cíl.');
  }

  vypni() {
    this.aktivni = false;
    this.body = [];
    this.map.getCanvas().style.cursor = '';
    this.map.getSource('mereni')?.setData(PRAZDNE);
  }

  klik(e) {
    if (this.rezim === 'plocha') {
      this.body.push([e.lngLat.lng, e.lngLat.lat]);
      this.kresliPlochu();
      return;
    }
    if (this.body.length >= 2) this.body = [];
    this.body.push([e.lngLat.lng, e.lngLat.lat]);
    const features = this.body.map((b) => ({ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: b } }));
    if (this.body.length === 2) {
      const [a, b] = this.body;
      const km = vzdalenost(a, b);
      const cara = oblouk(a, b);
      const stred = cara[Math.floor(cara.length / 2)];
      features.unshift({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: cara } });
      features.push({ type: 'Feature', properties: { text: `${cislo.format(Math.round(km))} km` }, geometry: { type: 'Point', coordinates: stred } });
      this.onVysledek?.({ km, doba: dobaCesty(km) });
    } else {
      this.onStav?.('A teď klikni na cíl.');
    }
    this.map.getSource('mereni')?.setData({ type: 'FeatureCollection', features });
  }

  // Měření plochy: o roh zpět.
  zpet() {
    this.body.pop();
    this.kresliPlochu();
  }

  kresliPlochu() {
    const b = this.body;
    const features = b.map((p) => ({ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: p } }));
    if (b.length >= 2) {
      // Hrany po hlavních kružnicích; od tří rohů se tvar uzavře a vybarví.
      const rohy = b.length >= 3 ? [...b, b[0]] : b;
      const cara = [];
      for (let i = 1; i < rohy.length; i++) cara.push(...oblouk(rohy[i - 1], rohy[i]).slice(i > 1 ? 1 : 0));
      rozbal(cara);
      features.unshift({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: cara } });
      if (b.length >= 3) features.unshift({ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [cara] } });
    }
    if (b.length >= 3) {
      const km2 = plocha(b);
      features.push({ type: 'Feature', properties: { text: textPlochy(km2) }, geometry: { type: 'Point', coordinates: stredRingu(b) } });
      this.onPlocha?.({ km2, obvod: obvod(b), rohu: b.length });
    } else {
      this.onPlocha?.(null);
      this.onStav?.(b.length ? 'Klikni na další roh tvaru (aspoň tři rohy).' : 'Měření plochy: klikej postupně na rohy tvaru – aspoň na tři.');
    }
    this.map.getSource('mereni')?.setData({ type: 'FeatureCollection', features });
  }
}

// Otočení koule, které přenese bod `z` do bodu `na` (Rodriguesův vzorec) – tvar i velikost zůstanou stejné.
function rotace(z, na) {
  const a = vektor(z);
  const b = vektor(na);
  let k = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const sinU = Math.hypot(...k);
  const cosU = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  if (sinU < 1e-12) return (v) => v;
  k = k.map((x) => x / sinU);
  return (v) => {
    const kxv = [k[1] * v[2] - k[2] * v[1], k[2] * v[0] - k[0] * v[2], k[0] * v[1] - k[1] * v[0]];
    const kv = k[0] * v[0] + k[1] * v[1] + k[2] * v[2];
    return [0, 1, 2].map((i) => v[i] * cosU + kxv[i] * sinU + k[i] * kv * (1 - cosU));
  };
}

const stredRingu = (ring) => {
  const soucet = [0, 0, 0];
  for (const p of ring) vektor(p).forEach((x, i) => { soucet[i] += x; });
  return zVektoru(soucet);
};

// Hlavní části státu bez dalekých zámořských území (Francouzská Guyana, Réunion, Bouvetův ostrov…).
// Vrací i střed největší části a její „poloměr“ v km.
export function hlavniCasti(polygony) {
  const nejvetsi = polygony.reduce((a, b) => (b[0].length > a[0].length ? b : a));
  const stred = stredRingu(nejvetsi[0]);
  let polomer = 0;
  for (const p of nejvetsi[0]) polomer = Math.max(polomer, vzdalenost(stred, p));
  const dosah = Math.max(1500, 2 * polomer);
  return { stred, polomer, casti: polygony.filter((p) => p === nejvetsi || vzdalenost(stred, stredRingu(p[0])) <= dosah) };
}

export class Porovnani {
  constructor(map, { onStav } = {}) {
    this.map = map;
    this.onStav = onStav;
    this.geometrie = null;
    this.tahne = false;
    const zacni = (e) => {
      if (!this.geometrie) return;
      e.preventDefault();
      this.tahne = true;
      this.map.getCanvas().style.cursor = 'grabbing';
    };
    const tahni = (e) => {
      if (!this.tahne) return;
      this.posun([e.lngLat.lng, e.lngLat.lat]);
    };
    const pust = () => {
      if (!this.tahne) return;
      this.tahne = false;
      this.map.getCanvas().style.cursor = '';
    };
    map.on('mousedown', 'porovnani-plocha', zacni);
    map.on('touchstart', 'porovnani-plocha', (e) => { if (e.points?.length === 1) zacni(e); });
    map.on('mousemove', tahni);
    map.on('touchmove', tahni);
    map.on('mouseup', pust);
    map.on('touchend', pust);
    map.on('mouseenter', 'porovnani-plocha', () => { if (!this.tahne) this.map.getCanvas().style.cursor = 'grab'; });
    map.on('mouseleave', 'porovnani-plocha', () => { if (!this.tahne) this.map.getCanvas().style.cursor = ''; });
  }

  get aktivni() { return !!this.geometrie; }

  // Ukáže obrys státu ve skutečné velikosti nad Českem (ať je hned vidět, jak je velký proti nám), Česko a jeho
  // sousedy kousek vedle. Obrys jde pak přetáhnout kamkoli. Vrací true, když je obrys nad Českem.
  ukaz(feature, nazev) {
    const g = feature.geometry;
    // Střed = průměr bodů největší části (na kouli, přes vektory); daleká zámořská území by při porovnání jen mátla.
    const { stred, casti } = hlavniCasti(g.type === 'Polygon' ? [g.coordinates] : g.coordinates);
    this.stred = stred;
    this.geometrie = casti;
    this.nazev = nazev;
    const nadCeskem = vzdalenost(this.stred, CESKO) > 700;
    this.posun(nadCeskem ? CESKO : [this.stred[0] + 25, this.stred[1] - 5]);
    this.onStav?.(`${nazev} ve skutečné velikosti – chyť obrys a přetáhni ho kamkoli na glóbu.`);
    return nadCeskem;
  }

  // Ohraničení přesunutého obrysu [západ, jih, východ, sever] – aby šlo mapu přiblížit tak, aby byl vidět celý.
  ramecek() {
    let w = Infinity, s = Infinity, e = -Infinity, n = -Infinity;
    for (const polygon of this.kopie || []) {
      for (const [x, y] of polygon[0]) {
        w = Math.min(w, x); e = Math.max(e, x); s = Math.min(s, y); n = Math.max(n, y);
      }
    }
    return [w, s, e, n];
  }

  posun(cil) {
    if (!this.geometrie) return;
    const otoc = rotace(this.stred, cil);
    const coordinates = this.geometrie.map((polygon) => polygon.map((ring) => rozbal(ring.map((p) => zVektoru(otoc(vektor(p)))))));
    this.kopie = coordinates;
    this.map.getSource('porovnani')?.setData({
      type: 'FeatureCollection', features: [
        { type: 'Feature', properties: {}, geometry: { type: 'MultiPolygon', coordinates } },
        { type: 'Feature', properties: { popisek: `${this.nazev} (skutečná velikost)` }, geometry: { type: 'Point', coordinates: cil } },
      ],
    });
  }

  zrus() {
    this.geometrie = null;
    this.tahne = false;
    this.map.getSource('porovnani')?.setData(PRAZDNE);
  }
}

// Skládačka: dílek (obrys státu nebo kraje ve skutečné velikosti) jde chytit a táhnout po glóbu – drží se místo,
// kde se chytil. Po puštění se zavolá onPust(střed dílku). Hotové dílky zůstávají na svém místě.
export class Skladacka {
  constructor(map, { onPust } = {}) {
    this.map = map;
    this.onPust = onPust;
    this.dilek = null;
    this.hotove = [];
    this.tahne = false;
    const zacni = (e) => {
      if (!this.dilek) return;
      e.preventDefault();
      this.tahne = true;
      this.chyceno = [e.lngLat.lng, e.lngLat.lat];
      this.stredPriChyceni = this.stred;
      this.map.getCanvas().style.cursor = 'grabbing';
    };
    const tahni = (e) => {
      if (!this.tahne) return;
      const otoc = rotace(this.chyceno, [e.lngLat.lng, e.lngLat.lat]);
      this.posun(zVektoru(otoc(vektor(this.stredPriChyceni))));
    };
    const pust = () => {
      if (!this.tahne) return;
      this.tahne = false;
      this.map.getCanvas().style.cursor = '';
      this.onPust?.(this.stred);
    };
    map.on('mousedown', 'skladacka-plocha', zacni);
    map.on('touchstart', 'skladacka-plocha', (e) => { if (e.points?.length === 1) zacni(e); });
    map.on('mousemove', tahni);
    map.on('touchmove', tahni);
    map.on('mouseup', pust);
    map.on('touchend', pust);
    map.on('mouseenter', 'skladacka-plocha', () => { if (!this.tahne) this.map.getCanvas().style.cursor = 'grab'; });
    map.on('mouseleave', 'skladacka-plocha', () => { if (!this.tahne) this.map.getCanvas().style.cursor = ''; });
  }

  // Nový dílek (bez geometrie = žádný). Zámořská území daleko od hlavní části se vynechají (Aljaška, Kanárské ostrovy…).
  ukaz(geometrie, start, nazev) {
    this.tahne = false;
    if (!geometrie) {
      this.dilek = null;
      this.map.getSource('skladacka')?.setData(PRAZDNE);
      return null;
    }
    const polygony = geometrie.type === 'Polygon' ? [geometrie.coordinates] : geometrie.coordinates;
    const { stred, polomer } = hlavniCasti(polygony);
    const casti = polygony.filter((p) => vzdalenost(stred, stredRingu(p[0])) <= Math.max(300, 1.5 * polomer));
    this.dilek = { stred, casti, nazev };
    if (start) this.posun(start);
    return { stred, polomer };
  }

  posun(cil) {
    if (!this.dilek) return;
    this.stred = cil;
    const otoc = rotace(this.dilek.stred, cil);
    const coordinates = this.dilek.casti.map((polygon) => polygon.map((ring) => rozbal(ring.map((p) => zVektoru(otoc(vektor(p)))))));
    this.map.getSource('skladacka')?.setData({
      type: 'FeatureCollection', features: [
        { type: 'Feature', properties: { druh: 'dilek' }, geometry: { type: 'MultiPolygon', coordinates } },
        { type: 'Feature', properties: { druh: 'popisek', nazev: this.dilek.nazev }, geometry: { type: 'Point', coordinates: cil } },
      ],
    });
  }

  // Dílek zapadne na své místo a přidá se k hotovým.
  zapadni() {
    if (!this.dilek) return;
    const { casti, stred, nazev } = this.dilek;
    this.hotove.push(
      { type: 'Feature', properties: { druh: 'dilek' }, geometry: { type: 'MultiPolygon', coordinates: casti } },
      { type: 'Feature', properties: { druh: 'popisek', nazev }, geometry: { type: 'Point', coordinates: stred } },
    );
    this.map.getSource('skladacka-hotove')?.setData({ type: 'FeatureCollection', features: this.hotove });
    this.ukaz(null);
  }

  zrus() {
    this.tahne = false;
    this.dilek = null;
    this.hotove = [];
    this.map.getSource('skladacka')?.setData(PRAZDNE);
    this.map.getSource('skladacka-hotove')?.setData(PRAZDNE);
    this.map.getCanvas().style.cursor = '';
  }
}
