// Letový provoz (ukázka): letadla na skutečných nejrušnějších trasách světa a z Prahy, letí rychlostí dopravních
// letadel po nejkratší cestě (oblouk na glóbu) a odlétají podle toho, jak často se na trase létá. Nejsou to skutečná
// letadla – živá data letadel z webu bez vlastního serveru použít nejde (služby to nepovolují).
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

class Letadla {
  constructor({ map, zobrazStav }) {
    this.map = map;
    this.zobrazStav = zobrazStav;
    this.zapnuto = false;
    this.trasy = TRASY.flatMap(([a, b, denne], i) => [[a, b, denne, i], [b, a, denne, i + 1000]])
      .map(([a, b, denne, seme]) => ({ a, b, denne, seme, ...oblouk(LETISTE[a].slice(1), LETISTE[b].slice(1)) }));
  }

  // Letadla, která jsou teď ve vzduchu: na každé trase odlétají pravidelně (posunuto podle trasy).
  ted() {
    const t = Date.now() / 3_600_000; // hodiny
    const out = [];
    for (const tr of this.trasy) {
      const doba = tr.km / RYCHLOST + 0.4;
      const interval = 24 / tr.denne;
      const posun = ((tr.seme * 7.31) % interval);
      for (let k = Math.floor((t - doba - posun) / interval); k * interval + posun <= t; k += 1) {
        const odlet = k * interval + posun;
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
      this.map.addImage('letadlo', g.getImageData(0, 0, 48, 48), { pixelRatio: 2 });
    }
    this.map.addSource('letadla', { type: 'geojson', data: this.ted() });
    this.map.addLayer({
      id: 'letadla', type: 'symbol', source: 'letadla',
      layout: {
        'icon-image': 'letadlo', 'icon-rotate': ['get', 'kurz'], 'icon-rotation-alignment': 'map', 'icon-allow-overlap': true, 'icon-ignore-placement': true,
        'icon-size': ['interpolate', ['linear'], ['zoom'], 1, 0.55, 5, 0.9, 8, 1.2],
      },
    });
  }

  nastav(zap) {
    this.zapnuto = zap;
    clearInterval(this.casovac);
    if (!zap) {
      if (this.map.getLayer('letadla')) this.map.setLayoutProperty('letadla', 'visibility', 'none');
      return;
    }
    this.pridejVrstvy();
    this.map.setLayoutProperty('letadla', 'visibility', 'visible');
    const obnov = () => this.map.getSource('letadla')?.setData(this.ted());
    obnov();
    this.casovac = setInterval(obnov, 2000);
    this.zobrazStav?.('✈️ Letový provoz – ukázka: letadla letí po skutečných rušných trasách, ale nejsou to skutečná letadla. Klepni na letadlo.', 7000);
  }

  // Karta letadla po klepnutí.
  popis(f) {
    const p = f.properties;
    return `✈️ ${p.z} → ${p.do} (ukázka): letí asi ${VYSKA} km vysoko rychlostí ${RYCHLOST} km/h, celá cesta ${p.km.toLocaleString('cs-CZ')} km. Přistane asi za ${p.zbyva >= 60 ? `${Math.floor(p.zbyva / 60)} h ${p.zbyva % 60} min` : `${p.zbyva} min`}.`;
  }
}

export function vytvor(api) {
  return new Letadla(api);
}
