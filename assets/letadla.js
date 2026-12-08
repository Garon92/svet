// Letový provoz. Zblízka skutečná letadla, která právě letí (živě): polohu vysílá každé letadlo samo (ADS-B)
// a zachytávají ji dobrovolníci s přijímači po celém světě – data adsb.fi přes službu Glóbusu (tools/sluzba,
// prohlížeč si je napřímo vzít nesmí). Mezi dvěma dotazy (po 10 s) se letadla posouvají sama podle rychlosti a směru.
// Z dálky (celý glóbus) nebo bez služby ukázka: letadla na skutečných nejrušnějších trasách světa a z Prahy, letí
// rychlostí dopravních letadel po nejkratší cestě (oblouk na glóbu) a odlétají podle toho, jak často se na trase létá.
import { h } from './dom.js?v=f18f7234';
import { SLUZBA } from './sluzba.js?v=f18f7234';
import { bezOdkazu } from './rodice-zaklad.js?v=f18f7234';

const LETISTE = {
  PRG: ['Praha', 14.26, 50.1], LHR: ['Londýn', -0.46, 51.47], CDG: ['Paříž', 2.55, 49.01], FRA: ['Frankfurt', 8.57, 50.04], AMS: ['Amsterdam', 4.76, 52.31],
  MAD: ['Madrid', -3.57, 40.47], IST: ['Istanbul', 28.75, 41.26], DXB: ['Dubaj', 55.36, 25.25], JFK: ['New York', -73.78, 40.64], LAX: ['Los Angeles', -118.41, 33.94],
  ATL: ['Atlanta', -84.43, 33.64], ORD: ['Chicago', -87.9, 41.98], HND: ['Tokio', 139.78, 35.55], PEK: ['Peking', 116.6, 40.08], PVG: ['Šanghaj', 121.8, 31.14],
  SIN: ['Singapur', 103.99, 1.36], HKG: ['Hongkong', 113.92, 22.31], SYD: ['Sydney', 151.18, -33.95], GRU: ['São Paulo', -46.47, -23.43], JNB: ['Johannesburg', 28.24, -26.13],
  DEL: ['Dillí', 77.1, 28.56], BOM: ['Bombaj', 72.87, 19.09], CAI: ['Káhira', 31.4, 30.12], MEX: ['Mexiko', -99.07, 19.44], YYZ: ['Toronto', -79.63, 43.68],
  ICN: ['Soul', 126.45, 37.46], BKK: ['Bangkok', 100.75, 13.69], DOH: ['Dauhá', 51.61, 25.27], MUC: ['Mnichov', 11.79, 48.35], VIE: ['Vídeň', 16.57, 48.11],
  WAW: ['Varšava', 20.97, 52.17], FCO: ['Řím', 12.25, 41.8], BCN: ['Barcelona', 2.08, 41.3], ATH: ['Atény', 23.95, 37.94], CPH: ['Kodaň', 12.65, 55.62],
  MIA: ['Miami', -80.29, 25.8], SFO: ['San Francisko', -122.38, 37.62], EZE: ['Buenos Aires', -58.54, -34.82], NBO: ['Nairobi', 36.93, -1.32], AKL: ['Auckland', 174.79, -37.01],
  KEF: ['Reykjavík', -22.6, 63.99], DME: ['Moskva', 37.9, 55.41], TLV: ['Tel Aviv', 34.89, 32.01], CUN: ['Cancún', -86.88, 21.04], HRG: ['Hurghada', 33.8, 27.18],
};
// [odkud, kam, kolik letů denně každým směrem (zhruba)]
const TRASY = [
  ['PRG', 'LHR', 10], ['PRG', 'CDG', 6], ['PRG', 'FRA', 6], ['PRG', 'AMS', 6], ['PRG', 'DXB', 2], ['PRG', 'IST', 4], ['PRG', 'MUC', 4], ['PRG', 'FCO', 3],
  ['PRG', 'BCN', 3], ['PRG', 'WAW', 3], ['PRG', 'CPH', 3], ['PRG', 'HRG', 2], ['PRG', 'TLV', 2], ['PRG', 'ATH', 2],
  ['LHR', 'JFK', 30], ['CDG', 'JFK', 12], ['FRA', 'JFK', 8], ['LHR', 'DXB', 14], ['DXB', 'BOM', 14], ['DXB', 'DEL', 12], ['DXB', 'SIN', 6], ['SIN', 'SYD', 8],
  ['HND', 'ICN', 14], ['PEK', 'PVG', 30], ['HKG', 'SIN', 14], ['HKG', 'BKK', 12], ['JFK', 'LAX', 30], ['ATL', 'ORD', 24], ['LAX', 'HND', 8], ['LHR', 'SIN', 6],
  ['MAD', 'GRU', 4], ['JNB', 'LHR', 4], ['CAI', 'IST', 6], ['DEL', 'LHR', 8], ['PVG', 'LAX', 6], ['SYD', 'LAX', 6], ['YYZ', 'LHR', 10], ['MEX', 'LAX', 12],
  ['DOH', 'LHR', 10], ['DOH', 'SYD', 3], ['AMS', 'JFK', 8], ['IST', 'JFK', 4], ['MUC', 'ORD', 3], ['VIE', 'FRA', 10], ['ATH', 'LHR', 8], ['BCN', 'LHR', 12],
  ['FCO', 'CDG', 12], ['MIA', 'GRU', 6], ['SFO', 'HND', 5], ['EZE', 'GRU', 10], ['NBO', 'DXB', 6], ['AKL', 'SYD', 14], ['KEF', 'JFK', 4], ['DME', 'IST', 6],
  ['TLV', 'LHR', 6], ['CUN', 'JFK', 10], ['ICN', 'SFO', 4], ['BKK', 'SIN', 14], ['JNB', 'DXB', 6], ['CDG', 'MEX', 3],
];
const RAD = Math.PI / 180;
const RYCHLOST = 850; // km/h
const VYSKA = 11; // km
export const ZOOM_ZIVE = 4.8; // od tohoto přiblížení skutečná letadla (okruh nejvýš 250 námořních mil ≈ 460 km kolem středu mapy – víc data nedají)
const OBNOVA_ZIVE = 20_000; // nová poloha letadel jednou za 20 s – mezitím letí samy podle rychlosti a směru
const OBNOVA_NECINNE = 60_000; // když na mapu dlouho nikdo nesáhl, stačí jednou za minutu (šetří se denní limit služby)
const NECINNOST = 3 * 60_000;
const STARE_ZIVE = 90_000; // starší data se nepoužijí (letadla by „ujela“)

// Nejkratší cesta po kouli: bod v části t (0–1) a kurz.
function oblouk(a, b) {
  const [l1, f1] = [a[0] * RAD, a[1] * RAD];
  const [l2, f2] = [b[0] * RAD, b[1] * RAD];
  const d = 2 * Math.asin(Math.sqrt(Math.sin((f2 - f1) / 2) ** 2 + Math.cos(f1) * Math.cos(f2) * Math.sin((l2 - l1) / 2) ** 2));
  const bod = (t) => {
    const A = Math.sin((1 - t) * d) / Math.sin(d);
    const B = Math.sin(t * d) / Math.sin(d);
    const x = A * Math.cos(f1) * Math.cos(l1) + B * Math.cos(f2) * Math.cos(l2);
    const y = A * Math.cos(f1) * Math.sin(l1) + B * Math.cos(f2) * Math.sin(l2);
    const z = A * Math.sin(f1) + B * Math.sin(f2);
    return [Math.atan2(y, x) / RAD, Math.atan2(z, Math.hypot(x, y)) / RAD];
  };
  return { km: d * 6371, bod };
}

function kurz(a, b) {
  const [l1, f1, l2, f2] = [a[0] * RAD, a[1] * RAD, b[0] * RAD, b[1] * RAD];
  return (Math.atan2(Math.sin(l2 - l1) * Math.cos(f2), Math.cos(f1) * Math.sin(f2) - Math.sin(f1) * Math.cos(f2) * Math.cos(l2 - l1)) / RAD + 360) % 360;
}

// Kam se letadlo dostane za `km` kilometrů letu směrem `smer` (stupně od severu).
export function posun([lon, lat], smer, km) {
  const d = km / 6371;
  const f1 = lat * RAD;
  const l1 = lon * RAD;
  const t = smer * RAD;
  const f2 = Math.asin(Math.sin(f1) * Math.cos(d) + Math.cos(f1) * Math.sin(d) * Math.cos(t));
  const l2 = l1 + Math.atan2(Math.sin(t) * Math.sin(d) * Math.cos(f1), Math.cos(d) - Math.sin(f1) * Math.sin(f2));
  return [((l2 / RAD + 540) % 360) - 180, f2 / RAD];
}

const vzdalenostKm = (a, b) => oblouk(a, b).km;
const SMERY = ['sever', 'severovýchod', 'východ', 'jihovýchod', 'jih', 'jihozápad', 'západ', 'severozápad'];
// „AIRBUS A-330-300“ → „Airbus A-330-300“ (zkratky jako ATR nebo BD-700 zůstanou).
const hezkyTyp = (t) => String(t || '').replace(/\b([A-Z])([A-Z]{3,})\b/g, (_, a, b) => a + b.toLowerCase());
export const smerSlovy = (stupne) => SMERY[Math.round((((stupne % 360) + 360) % 360) / 45) % 8];

class Letadla {
  constructor(api) {
    this.api = api;
    this.map = api.map;
    this.zobrazStav = api.zobrazStav;
    this.zapnuto = false;
    this.sluzba = SLUZBA; // bez služby jen ukázka
    this.zive = []; // skutečná letadla z posledního dotazu
    this.casZive = 0;
    this.trasy = TRASY.flatMap(([a, b, denne], i) => [[a, b, denne, i], [b, a, denne, i + 1000]])
      .map(([a, b, denne, seme]) => ({ a, b, denne, seme, ...oblouk(LETISTE[a].slice(1), LETISTE[b].slice(1)) }));
    this.dotek = Date.now(); // kdy naposledy někdo pohnul mapou nebo na ni klepnul
    this.okruh = null; // kde a kdy se naposledy ptalo na skutečná letadla: { c: [lon, lat], km, cas }
    this.casDotazu = 0;
    this.priPohybu = () => {
      this.dotek = Date.now();
      clearTimeout(this.cekani);
      if (this.pokryto()) return; // posun v okruhu čerstvého dotazu – letadla tu už jsou, obnoví se v pravidelném čase
      this.cekani = setTimeout(() => this.obnovZive(), 700);
    };
    // Klepnutí na mapu nebo návrat na stránku: když jsou letadla starší, hned čerstvá (jinak by se čekalo až minutu).
    this.priDotyku = () => {
      this.dotek = Date.now();
      if (this.zapnuto && !document.hidden && Date.now() - this.casDotazu > OBNOVA_ZIVE) this.obnovZive();
    };
  }

  // Je celé zobrazené místo v okruhu posledního (čerstvého) dotazu? Pak se po posunu mapy nemusí ptát hned znovu.
  pokryto() {
    const o = this.okruh;
    if (!o || Date.now() - o.cas > OBNOVA_ZIVE || !this.rezimZive()) return false;
    const c = this.map.getCenter();
    const b = this.map.getBounds();
    return vzdalenostKm(o.c, [c.lng, c.lat]) + vzdalenostKm([c.lng, c.lat], [b.getEast(), b.getNorth()]) <= o.km;
  }

  // Letadla, která jsou teď ve vzduchu: na každé trase odlétají pravidelně (posunuto podle trasy).
  ted() {
    const t = Date.now() / 3_600_000; // hodiny
    const out = [];
    for (const tr of this.trasy) {
      const doba = tr.km / RYCHLOST + 0.4;
      const interval = 24 / tr.denne;
      const posunTrasy = ((tr.seme * 7.31) % interval);
      for (let k = Math.floor((t - doba - posunTrasy) / interval); k * interval + posunTrasy <= t; k += 1) {
        const odlet = k * interval + posunTrasy;
        const cast = (t - odlet) / doba;
        if (cast < 0 || cast > 1) continue;
        const bod = tr.bod(cast);
        const dalsi = tr.bod(Math.min(1, cast + 0.01));
        out.push({
          type: 'Feature',
          properties: { z: LETISTE[tr.a][0], do: LETISTE[tr.b][0], kurz: kurz(bod, dalsi), zbyva: Math.round((1 - cast) * doba * 60), km: Math.round(tr.km) },
          geometry: { type: 'Point', coordinates: bod },
        });
      }
    }
    return { type: 'FeatureCollection', features: out };
  }

  // Skutečná letadla posunutá o kus cesty od posledních dat (rychlost a směr) – letí plynule i mezi dotazy.
  zivaTed() {
    const hodin = (Date.now() - this.casZive) / 3_600_000;
    return {
      type: 'FeatureCollection',
      features: this.zive.map((a) => {
        const leti = a.vyska !== 0 && a.rychlost > 0 && a.smer != null;
        return {
          type: 'Feature',
          properties: { zive: 1, hex: a.hex, volaci: a.volaci, vyska: a.vyska ?? -1, rychlost: a.rychlost ?? -1, kurz: a.smer ?? 0, typ: a.typ, popis: a.popis, reg: a.reg, kat: a.kat, zeme: a.vyska === 0 ? 1 : 0 },
          geometry: { type: 'Point', coordinates: leti ? posun([a.lon, a.lat], a.smer, a.rychlost * hodin) : [a.lon, a.lat] },
        };
      }),
    };
  }

  rezimZive() {
    return !!this.sluzba && this.map.getZoom() >= ZOOM_ZIVE;
  }

  krok() {
    const zdroj = this.map.getSource('letadla');
    if (!this.zapnuto || !zdroj) return;
    const zive = this.rezimZive() && this.casZive && Date.now() - this.casZive < STARE_ZIVE;
    zdroj.setData(zive ? this.zivaTed() : this.ted());
    if (zive !== this.byloZive) {
      this.byloZive = zive;
      this.api.onRezim?.(zive);
    }
  }

  // Nová data skutečných letadel pro okruh kolem středu mapy (jen zblízka – na celém glóbu by jich bylo moc).
  async obnovZive() {
    clearTimeout(this.casovacZive);
    if (!this.zapnuto || !this.sluzba || this.api.bezInternetu?.()) return;
    if (this.rezimZive() && !document.hidden) {
      const c = this.map.getCenter();
      const b = this.map.getBounds();
      const r = Math.max(20, Math.min(250, Math.round(vzdalenostKm([c.lng, c.lat], [b.getEast(), b.getNorth()]) / 1.852)));
      this.ovladac?.abort();
      const ovladac = new AbortController();
      this.ovladac = ovladac;
      const limit = setTimeout(() => ovladac.abort(), 15_000);
      this.casDotazu = Date.now();
      try {
        const r2 = await fetch(`${this.sluzba}letadla?lat=${c.lat.toFixed(2)}&lon=${c.lng.toFixed(2)}&r=${r}`, { signal: ovladac.signal });
        const j = await r2.json();
        this.zive = (j.letadla || []).map(([hex, volaci, lat, lon, vyska, rychlost, smer, typ, popis, reg, kat]) => ({ hex, volaci, lat, lon, vyska, rychlost, smer, typ, popis, reg, kat }));
        this.casZive = Date.now();
        this.okruh = { c: [c.lng, c.lat], km: r * 1.852, cas: this.casZive };
        this.chyb = 0;
      } catch (e) {
        if (ovladac.signal.aborted && this.ovladac !== ovladac) return; // nahrazeno novějším dotazem
        this.chyb = (this.chyb || 0) + 1;
        if (this.chyb === 2) this.api.sluzbaNejde?.('Letadla živě');
      } finally {
        clearTimeout(limit);
      }
      this.krok();
    }
    const za = Date.now() - this.dotek > NECINNOST ? OBNOVA_NECINNE : OBNOVA_ZIVE;
    if (this.zapnuto) this.casovacZive = setTimeout(() => this.obnovZive(), za);
  }

  pridejVrstvy() {
    if (this.map.getSource('letadla')) return;
    if (!this.map.hasImage('letadlo')) {
      const c = document.createElement('canvas');
      c.width = c.height = 48;
      const g = c.getContext('2d');
      g.translate(24, 24);
      g.fillStyle = '#ffffff';
      g.strokeStyle = 'rgba(0, 0, 0, 0.55)';
      g.lineWidth = 2;
      g.beginPath();
      // Letadlo nosem nahoru (sever) – natáčí se podle kurzu.
      g.moveTo(0, -20); g.lineTo(3, -12); g.lineTo(3, -4); g.lineTo(18, 4); g.lineTo(18, 8); g.lineTo(3, 4); g.lineTo(3, 13);
      g.lineTo(8, 17); g.lineTo(8, 20); g.lineTo(0, 17); g.lineTo(-8, 20); g.lineTo(-8, 17); g.lineTo(-3, 13); g.lineTo(-3, 4);
      g.lineTo(-18, 8); g.lineTo(-18, 4); g.lineTo(-3, -4); g.lineTo(-3, -12); g.closePath();
      g.stroke();
      g.fill();
      // Ikona jako SDF (jednobarevná) – skutečná letadla se barví podle výšky.
      this.map.addImage('letadlo', g.getImageData(0, 0, 48, 48), { pixelRatio: 2, sdf: true });
    }
    this.map.addSource('letadla', { type: 'geojson', data: this.ted() });
    this.map.addLayer({
      id: 'letadla', type: 'symbol', source: 'letadla',
      layout: {
        'icon-image': 'letadlo', 'icon-rotate': ['get', 'kurz'], 'icon-rotation-alignment': 'map', 'icon-allow-overlap': true, 'icon-ignore-placement': true,
        'icon-size': ['interpolate', ['linear'], ['zoom'], 1, 0.55, 5, 0.9, 8, 1.2],
      },
      paint: {
        // Skutečná letadla: čím výš, tím teplejší barva (na zemi šedá); ukázka bílá.
        'icon-color': ['case', ['!=', ['get', 'zive'], 1], '#ffffff', ['==', ['get', 'zeme'], 1], '#b0b7c3',
          ['interpolate', ['linear'], ['get', 'vyska'], 0, '#7cf3c6', 3000, '#ffe066', 8000, '#ffa94d', 12000, '#ff6b6b']],
        'icon-halo-color': 'rgba(0, 0, 0, 0.6)', 'icon-halo-width': 1,
      },
    });
  }

  nastav(zap) {
    this.zapnuto = zap;
    clearInterval(this.casovac);
    clearTimeout(this.casovacZive);
    clearTimeout(this.cekani);
    this.ovladac?.abort();
    this.map.off('moveend', this.priPohybu);
    this.map.off('click', this.priDotyku);
    document.removeEventListener('visibilitychange', this.priDotyku);
    if (!zap) {
      if (this.map.getLayer('letadla')) this.map.setLayoutProperty('letadla', 'visibility', 'none');
      return;
    }
    this.pridejVrstvy();
    this.map.setLayoutProperty('letadla', 'visibility', 'visible');
    this.map.on('moveend', this.priPohybu);
    this.map.on('click', this.priDotyku);
    document.addEventListener('visibilitychange', this.priDotyku);
    this.dotek = Date.now();
    this.byloZive = null;
    this.krok();
    this.casovac = setInterval(() => this.krok(), 2000);
    this.obnovZive();
    this.zobrazStav?.(this.sluzba
      ? '✈️ Letadla: z dálky ukázka rušných tras – přibliž se nad nějaké místo a uvidíš skutečná letadla, která tam právě letí. Klepni na letadlo.'
      : '✈️ Letový provoz – ukázka: letadla letí po skutečných rušných trasách, ale nejsou to skutečná letadla. Klepni na letadlo.', 7000);
  }

  // Karta ukázkového letadla po klepnutí.
  popis(f) {
    const p = f.properties;
    return `✈️ ${p.z} → ${p.do} (ukázka): letí asi ${VYSKA} km vysoko rychlostí ${RYCHLOST} km/h, celá cesta ${p.km.toLocaleString('cs-CZ')} km. Přistane asi za ${p.zbyva >= 60 ? `${Math.floor(p.zbyva / 60)} h ` : ''}${p.zbyva % 60} min.`;
  }

  // Karta skutečného letadla: co je to za letadlo, jak vysoko a rychle letí, odkud a kam (adsbdb.com) a jeho fotka
  // (planespotters.net – s autorem a odkazem, jak chtějí jejich podmínky).
  kartaZive(p) {
    const { otevriInfo, hlavicka, fakt, info } = this.api;
    const nazev = p.volaci || p.reg || String(p.hex).toUpperCase();
    const cislo = (n) => Math.round(n).toLocaleString('cs-CZ');
    const trasa = h('p', { class: 'letadlo-trasa popis-mista' }, p.volaci ? '⏳ Zjišťuju, odkud a kam letí…' : 'Odkud a kam letí, letadlo nevysílá.');
    const foto = h('figure', { class: 'letadlo-foto', hidden: true });
    otevriInfo(hlavicka('Letadlo – živě', `✈️ ${nazev}`, `Letadlo ${nazev}`),
      trasa,
      h('dl', { class: 'fakta' },
        fakt('Letadlo', hezkyTyp(p.popis) || p.typ || 'neznámé'),
        fakt('Výška', p.zeme ? 'na zemi' : p.vyska >= 0 ? `${cislo(p.vyska)} m` : '—'),
        fakt('Rychlost', p.rychlost >= 0 ? `${cislo(p.rychlost)} km/h` : '—'),
        fakt('Letí na', p.zeme ? '—' : smerSlovy(p.kurz)),
        fakt('Registrace', p.reg || '—')),
      foto,
      h('p', { class: 'poznamka' }, 'Skutečné letadlo právě teď: svou polohu vysílá samo a zachytávají ji dobrovolníci s přijímači po celém světě (adsb.fi). Trasa letu: adsbdb.com.'));
    const stat = (iso2) => {
      const k = String(iso2 || '').toLowerCase();
      const v = Object.values(info() || {}).filter((s) => s.iso2 === k);
      return (v.find((s) => !s.sov) || v[0])?.name; // stát, ne jeho zámořské území se stejným kódem
    };
    const misto = (x) => (x ? `${x.municipality || x.name}${stat(x.country_iso_name) ? ` (${stat(x.country_iso_name)})` : ''}` : '');
    if (p.volaci) {
      fetch(`https://api.adsbdb.com/v0/callsign/${encodeURIComponent(p.volaci)}`).then((r) => (r.ok ? r.json() : null)).then((j) => {
        const t = j?.response?.flightroute;
        if (!trasa.isConnected) return;
        if (!t?.origin || !t?.destination) {
          trasa.textContent = 'Odkud a kam letí, se nepodařilo zjistit (soukromé nebo malé letadlo, vrtulník…).';
          return;
        }
        trasa.replaceChildren(h('strong', {}, `${misto(t.origin)} → ${misto(t.destination)}`), t.airline?.name ? ` · ${t.airline.name}` : '');
      }).catch(() => { if (trasa.isConnected) trasa.textContent = 'Odkud a kam letí, se teď nepodařilo zjistit.'; });
    }
    fetch(`https://api.planespotters.net/pub/photos/hex/${encodeURIComponent(p.hex)}`).then((r) => (r.ok ? r.json() : null)).then((j) => {
      const f = j?.photos?.[0];
      const src = f?.thumbnail_large?.src || f?.thumbnail?.src;
      if (!src || !foto.isConnected || !/^https:\/\//.test(src)) return;
      const obr = h('img', { src, alt: `Fotka letadla ${nazev}`, loading: 'lazy', referrerpolicy: 'no-referrer' });
      // Odkaz na celou fotku (nové okno) jen když rodiče nezamkli odkazy ven.
      const odkaz = !bezOdkazu() && /^https:\/\//.test(f.link || '');
      foto.replaceChildren(odkaz ? h('a', { href: f.link, target: '_blank', rel: 'noopener' }, obr) : obr,
        h('figcaption', {}, `Foto: ${f.photographer || 'neznámý autor'} / Planespotters.net`));
      foto.hidden = false;
    }).catch(() => {});
  }
}

export function vytvor(api) {
  return new Letadla(api);
}
