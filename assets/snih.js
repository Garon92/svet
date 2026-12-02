// Kde leží sníh (I092): souhrn za 8 dní z družice Terra (NASA MODIS přes GIBS). Osmidenní souhrn skoro nemá díry
// po mracích, je ale hotový až asi týden po konci – mapa proto ukazuje nejnovější souhrn, který začal aspoň před
// 14 dny. Dlaždice kreslí sníh červeně – v mapě se barva otočí do světle modré.
const ATRIBUCE = 'Sníh: <a href="https://earthdata.nasa.gov/gibs" target="_blank" rel="noopener">NASA GIBS</a> – MODIS Terra, souhrn za 8 dní';
const DEN = 864e5;

// Začátek osmidenního souhrnu: souhrny začínají 1. ledna a pak každých 8 dní (poslední v roce je kratší).
export function zacatekSouhrnu(dnes = new Date()) {
  const d = Date.UTC(dnes.getUTCFullYear(), dnes.getUTCMonth(), dnes.getUTCDate()) - 14 * DEN;
  const rok = new Date(d).getUTCFullYear();
  const den = Math.round((d - Date.UTC(rok, 0, 1)) / DEN); // 0 = 1. ledna
  return new Date(Date.UTC(rok, 0, 1) + Math.floor(den / 8) * 8 * DEN);
}

const kratce = (d) => `${d.getUTCDate()}. ${d.getUTCMonth() + 1}.`;

class Snih {
  constructor({ map, zobrazStav, prvniPopisek, onData }) {
    this.map = map;
    this.zobrazStav = zobrazStav;
    this.prvniPopisek = prvniPopisek;
    this.onData = onData;
  }

  nastav(zap) {
    this.odeber();
    if (!zap) return;
    const od = zacatekSouhrnu();
    const doKdy = new Date(od.getTime() + 7 * DEN);
    const datum = od.toISOString().slice(0, 10);
    this.map.addSource('snih', {
      type: 'raster', tileSize: 256, maxzoom: 8, attribution: ATRIBUCE,
      tiles: [`https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_L3_Snow_Extent_8Day/default/${datum}/GoogleMapsCompatible_Level8/{z}/{y}/{x}.png`],
    });
    this.map.addLayer({
      id: 'snih', type: 'raster', source: 'snih',
      paint: { 'raster-opacity': 0.9, 'raster-hue-rotate': 195, 'raster-saturation': -0.35, 'raster-brightness-min': 0.45, 'raster-fade-duration': 0 },
    }, this.map.getLayer(this.prvniPopisek) ? this.prvniPopisek : undefined);
    this.onData?.('snih', `NASA MODIS, ${kratce(od)}–${kratce(doKdy)}`);
    this.zobrazStav?.(`❄️ Světle modře je sníh – jak ho družice viděla ${kratce(od)}–${kratce(doKdy)}.`, 6000);
  }

  odeber() {
    if (this.map.getLayer('snih')) this.map.removeLayer('snih');
    if (this.map.getSource('snih')) this.map.removeSource('snih');
  }
}

export function vytvor(api) {
  return new Snih(api);
}
