// Živá Země: den a noc, časová pásma s aktuálním časem, zemětřesení (USGS) a Mezinárodní vesmírná stanice.
import { dataUrl } from './styl.js?v=d7fbebec';

const rad = (d) => (d * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;
const normLon = (l) => ((((l + 180) % 360) + 360) % 360) - 180;

// Další družice na vrstvě ISS (I037): Hubbleův dalekohled a čínská stanice Tchien-kung (Tiangong). Polohu spočítá
// satellite.js z dráhových údajů (TLE) z Celestraku – stáhnou se jednou za 6 hodin, poloha se počítá v prohlížeči.
export const DRUZICE = [['hubble', 20580], ['tiangong', 48274]];

// Poloha Slunce: bod, nad kterým je právě v nadhlavníku (přesnost zhruba 0,1°, pro mapu bohatě stačí).
export function slunce(datum = new Date()) {
  const d = datum.getTime() / 864e5 - 10957.5; // dny od J2000
  const g = rad(357.529 + 0.98560028 * d);
  const q = 280.459 + 0.98564736 * d;
  const L = rad(q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g));
  const e = rad(23.439 - 0.00000036 * d);
  const dekl = Math.asin(Math.sin(e) * Math.sin(L));
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
  const gmst = 280.46061837 + 360.98564736629 * d;
  return { lat: deg(dekl), lon: normLon(deg(ra) - gmst) };
}

// Oblasti, kde je Slunce níž než `vyska` stupňů – po sloupcích poledníků (v každém je noc jeden souvislý úsek).
function nocniPlochy(sl, vyska, krok = 1.5) {
  const sd = Math.sin(rad(sl.lat));
  const cd = Math.cos(rad(sl.lat));
  const sh = Math.sin(rad(vyska));
  const alt = (lat, lon) => Math.sin(rad(lat)) * sd + Math.cos(rad(lat)) * cd * Math.cos(rad(lon - sl.lon)) - sh;
  const sloupce = [];
  for (let lon = -180; lon < 180; lon += krok) {
    const stred = lon + krok / 2;
    let od = null;
    let po = null;
    let predLat = -90;
    let predA = alt(-90, stred);
    if (predA < 0) od = -90;
    for (let lat = -89.5; lat <= 90; lat += 0.5) {
      const a = alt(lat, stred);
      if ((a < 0) !== (predA < 0)) {
        const t = predA / (predA - a); // přesné místo přechodu mezi vzorky
        const x = predLat + (lat - predLat) * t;
        if (a < 0) od = x; else po = x;
      }
      predLat = lat;
      predA = a;
    }
    if (od !== null && po === null) po = 90;
    sloupce.push(od === null ? null : { lon, stred, lo: Math.max(-89.9, od), hi: Math.min(89.9, po) });
  }
  // Sousední sloupce s nocí spojit do jednoho mnohoúhelníku (okraj vede středy sloupců, ať není zubatý).
  const plochy = [];
  let skupina = [];
  const uzavri = () => {
    if (!skupina.length) return;
    const z = skupina[0];
    const k = skupina[skupina.length - 1];
    const vychod = Math.min(180, k.lon + krok);
    const horni = [[z.lon, z.hi], ...skupina.map((s) => [s.stred, s.hi]), [vychod, k.hi]];
    const dolni = [[vychod, k.lo], ...skupina.slice().reverse().map((s) => [s.stred, s.lo]), [z.lon, z.lo]];
    plochy.push([...horni, ...dolni, horni[0]]);
    skupina = [];
  };
  for (const s of sloupce) {
    if (s) skupina.push(s); else uzavri();
  }
  uzavri();
  return plochy;
}

export function noc(datum = new Date(), svetla = null) {
  const sl = slunce(datum);
  const features = [];
  // Stupně: 0 = Slunce pod obzorem, 1 = pod −6° (soumrak), 2 = pod −12° (tma).
  [0, -6, -12].forEach((vyska, stupen) => {
    for (const ring of nocniPlochy(sl, vyska)) features.push({ type: 'Feature', properties: { stupen }, geometry: { type: 'Polygon', coordinates: [ring] } });
  });
  // Světla měst (I043): velká města, kde už je tma (Slunce pod −6°), svítí – čím víc lidí, tím větší světlo.
  if (svetla) {
    const sd = Math.sin(rad(sl.lat));
    const cd = Math.cos(rad(sl.lat));
    for (const [lon, lat, velikost] of svetla) {
      const vyskaSlunce = deg(Math.asin(Math.sin(rad(lat)) * sd + Math.cos(rad(lat)) * cd * Math.cos(rad(lon - sl.lon))));
      if (vyskaSlunce < -6) features.push({ type: 'Feature', properties: { svetlo: velikost }, geometry: { type: 'Point', coordinates: [lon, lat] } });
    }
  }
  // Bod, nad kterým je Slunce právě v nadhlavníku.
  features.push({ type: 'Feature', properties: { slunce: 1 }, geometry: { type: 'Point', coordinates: [sl.lon, sl.lat] } });
  return { type: 'FeatureCollection', features, slunce: sl };
}

// Roční období na severní polokouli podle data (přibližně podle rovnodenností a slunovratů).
export function rocniObdobi(datum) {
  const m = datum.getUTCMonth() + 1;
  const d = datum.getUTCDate();
  const kod = m * 100 + d;
  if (kod >= 321 && kod < 621) return ['jaro', 'podzim'];
  if (kod >= 621 && kod < 923) return ['léto', 'zima'];
  if (kod >= 923 && kod < 1221) return ['podzim', 'jaro'];
  return ['zima', 'léto'];
}

const casFmt = new Intl.DateTimeFormat('cs-CZ', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });

export class ZivaZeme {
  constructor(map, { onIss, onChyba, onData } = {}) {
    this.map = map;
    this.onIss = onIss;
    this.onChyba = onChyba; // výpadek služby → jedna hláška pro celý web
    this.onData = onData; // kdy a odkud přišla živá data (legenda)
    this.zapnute = new Set();
    this.casovace = {};
    this.pasmaBody = null;
    this.iss = null;
    this.cas = null; // null = právě teď; jinak datum ze „stroje času“
    this.svetla = null; // [[délka, šířka, velikost 1–3], …] velkých měst pro noční stranu (I043)
  }

  // Města pro světla na noční straně – nastaví se, až se načtou data měst.
  nastavSvetla(svetla) {
    this.svetla = svetla;
    if (this.zapnute.has('noc')) this.map.getSource('noc')?.setData(noc(this.cas || new Date(), svetla));
  }

  // Stroj času: ukáže den a noc pro zvolené datum (null = živě teď).
  nastavCas(datum) {
    this.cas = datum;
    if (this.zapnute.has('noc')) this.map.getSource('noc')?.setData(noc(datum || new Date(), this.svetla));
  }

  nastav(co, zap) {
    if (zap) this.zapnute.add(co); else this.zapnute.delete(co);
    clearInterval(this.casovace[co]);
    delete this.casovace[co];
    if (!zap) return;
    const opakuj = (fn, ms) => { fn(); this.casovace[co] = setInterval(fn, ms); };
    if (co === 'noc') opakuj(() => { if (!this.cas) this.map.getSource('noc')?.setData(noc(new Date(), this.svetla)); }, 60_000);
    if (co === 'pasma') opakuj(() => this.pasma(), 30_000);
    if (co === 'zemetreseni') opakuj(() => this.zemetreseni(), 10 * 60_000);
    if (co === 'zare') opakuj(() => this.zare(), 15 * 60_000);
    if (co === 'iss') {
      this.issDraha = null;
      opakuj(() => this.stanice(), 5_000);
    }
  }

  async pasma() {
    if (!this.pasmaBody) {
      const [plochy, body] = await Promise.all(['casova_pasma.json', 'casova_pasma_popisky.json'].map((f) => fetch(dataUrl(f)).then((r) => r.json())));
      this.map.getSource('pasma')?.setData(plochy);
      this.pasmaBody = body;
    }
    const ted = Date.now();
    for (const f of this.pasmaBody.features) {
      const cas = casFmt.format(new Date(ted + f.properties.zone * 3600e3));
      f.properties.text = `${f.properties.nazev}\n${cas}`;
    }
    this.map.getSource('pasma-popisky')?.setData(this.pasmaBody);
  }

  async zemetreseni() {
    try {
      const r = await fetch('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_week.geojson');
      const d = await r.json();
      const ted = Date.now();
      for (const f of d.features) {
        const p = f.properties;
        f.properties = {
          mag: p.mag, misto: p.place, cas: p.time, url: p.url, tsunami: p.tsunami,
          hloubka: f.geometry.coordinates[2], stari: (ted - p.time) / 3600e3, druh: 'zemetreseni',
        };
        f.geometry.coordinates = f.geometry.coordinates.slice(0, 2);
      }
      d.features.sort((a, b) => a.properties.mag - b.properties.mag); // silná zemětřesení navrch
      this.map.getSource('zemetreseni')?.setData(d);
      this.onData?.('zemetreseni', 'USGS');
    } catch (e) {
      console.warn('USGS', e);
      this.onChyba?.('mapa zemětřesení (USGS)');
    }
  }

  // Polární záře (G079): předpověď modelu OVATION z NOAA SWPC – mřížka 1° × 1°, hodnota = šance na záři v %.
  // Délky jsou 0–359°, glóbus chce −180…180. Slabé hodnoty pod 3 % se vynechají (míň bodů).
  async zare() {
    try {
      const r = await fetch('https://services.swpc.noaa.gov/json/ovation_aurora_latest.json');
      const d = await r.json();
      const features = [];
      for (const [lon, lat, p] of d.coordinates || []) {
        if (!(p >= 3)) continue;
        features.push({ type: 'Feature', properties: { p }, geometry: { type: 'Point', coordinates: [lon > 180 ? lon - 360 : lon, lat] } });
      }
      this.map.getSource('zare')?.setData({ type: 'FeatureCollection', features });
      this.onData?.('zare', 'NOAA SWPC', Date.parse(d['Observation Time']) || Date.now());
    } catch (e) {
      console.warn('NOAA', e);
      this.onChyba?.('polární záře (NOAA)');
    }
  }

  // Hubble a Tchien-kung jako body pro zdroj „iss“ (při chybě prostě nejsou).
  async dalsiDruzice(ted) {
    try {
      if (!this.tle || ted - this.tle.cas > 6 * 3600) {
        const sat = await import('./vendor/satellite/satelit.js');
        const texty = await Promise.all(DRUZICE.map(([, c]) => fetch(`https://celestrak.org/NORAD/elements/gp.php?CATNR=${c}&FORMAT=TLE`).then((r) => (r.ok ? r.text() : ''))));
        const zaznamy = DRUZICE.map(([druh], i) => {
          const [, l1, l2] = texty[i].trim().split(/\r?\n/).map((x) => x.trim());
          return l1?.startsWith('1 ') && l2?.startsWith('2 ') ? { druh, satrec: sat.twoline2satrec(l1, l2) } : null;
        }).filter(Boolean);
        this.tle = { cas: ted, sat, zaznamy };
      }
      const { sat, zaznamy } = this.tle;
      const d = new Date(ted * 1000);
      return zaznamy.map(({ druh, satrec }) => {
        const pv = sat.propagate(satrec, d);
        if (!pv?.position) return null;
        const g = sat.eciToGeodetic(pv.position, sat.gstime(d));
        return { type: 'Feature', properties: { druh, vyska: Math.round(g.height) }, geometry: { type: 'Point', coordinates: [sat.degreesLong(g.longitude), sat.degreesLat(g.latitude)] } };
      }).filter(Boolean);
    } catch (e) {
      console.warn('družice', e);
      return [];
    }
  }

  async stanice() {
    try {
      const ted = Math.floor(Date.now() / 1000);
      const r = await fetch('https://api.wheretheiss.at/v1/satellites/25544');
      const p = await r.json();
      this.iss = { lat: p.latitude, lon: p.longitude, vyska: p.altitude, rychlost: p.velocity, viditelnost: p.visibility, cas: ted };
      this.onData?.('iss', 'Where the ISS at?');
      // Dráhu na 45 minut dozadu i dopředu stačí obnovit jednou za pár minut.
      if (!this.issDraha || ted - this.issDraha.cas > 240) {
        const casy = Array.from({ length: 20 }, (_, i) => ted - 45 * 60 + i * 5 * 60);
        const pole = await Promise.all([casy.slice(0, 10), casy.slice(10)].map((c) => fetch(`https://api.wheretheiss.at/v1/satellites/25544/positions?timestamps=${c.join(',')}`).then((x) => x.json())));
        this.issDraha = { cas: ted, body: pole.flat().map((b) => [b.longitude, b.latitude]) };
      }
      const draha = zhustiDrahu(this.issDraha.body);
      const dalsi = await this.dalsiDruzice(ted);
      this.map.getSource('iss')?.setData({
        type: 'FeatureCollection', features: [
          { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: draha } },
          ...dalsi,
          { type: 'Feature', properties: { druh: 'iss' }, geometry: { type: 'Point', coordinates: [p.longitude, p.latitude] } },
        ],
      });
      this.onIss?.(this.iss);
    } catch (e) {
      console.warn('ISS', e);
      this.onChyba?.('poloha ISS');
    }
  }
}

// Mezi body dráhy doplní mezikroky po hlavní kružnici a délky „rozbalí“, aby čára nepřeskakovala přes 180. poledník.
function zhustiDrahu(body) {
  const out = [];
  const v = ([lon, lat]) => [Math.cos(rad(lat)) * Math.cos(rad(lon)), Math.cos(rad(lat)) * Math.sin(rad(lon)), Math.sin(rad(lat))];
  for (let i = 0; i < body.length - 1; i++) {
    const a = v(body[i]);
    const b = v(body[i + 1]);
    const uhel = Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
    const n = Math.max(1, Math.ceil(deg(uhel) / 1.5));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const s = Math.sin(uhel) || 1;
      const ka = Math.sin((1 - t) * uhel) / s;
      const kb = Math.sin(t * uhel) / s;
      const x = ka * a[0] + kb * b[0];
      const y = ka * a[1] + kb * b[1];
      const z = ka * a[2] + kb * b[2];
      out.push([deg(Math.atan2(y, x)), deg(Math.atan2(z, Math.hypot(x, y)))]);
    }
  }
  out.push(body[body.length - 1]);
  for (let i = 1; i < out.length; i++) {
    while (out[i][0] - out[i - 1][0] > 180) out[i][0] -= 360;
    while (out[i][0] - out[i - 1][0] < -180) out[i][0] += 360;
  }
  return out;
}
