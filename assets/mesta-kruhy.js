// Města Česka podle počtu obyvatel: kruh je tím větší, čím víc lidí ve městě žije (plocha kruhu odpovídá
// počtu obyvatel). Data: cesko_mesta.json (města nad 20 000 obyvatel). Pod nimi tečky všech menších obcí
// (cesko_obce.json, H087) – je vidět, kde v Česku bydlí hodně lidí (nížiny, okolí měst) a kde málo (hory, lesy).
class MestaKruhy {
  constructor({ map, data, prvniPopisek, zobrazStav }) {
    this.map = map;
    this.data = data;
    this.prvniPopisek = prvniPopisek;
    this.zobrazStav = zobrazStav;
  }

  async pridej() {
    if (this.map.getSource('mesta-kruhy')) return;
    const d = await this.data('cesko_mesta.json');
    const features = d.features.filter((f) => f.properties.pop).map((f) => ({ type: 'Feature', properties: { n: f.properties.name, pop: f.properties.pop }, geometry: f.geometry }))
      .sort((a, b) => b.properties.pop - a.properties.pop);
    this.map.addSource('mesta-kruhy', { type: 'geojson', data: { type: 'FeatureCollection', features } });
    const pred = this.map.getLayer(this.prvniPopisek) ? this.prvniPopisek : undefined;
    // Menší obce jako drobné tečky (velikost podle počtu obyvatel, nejméně 1 px).
    const o = await this.data('cesko_obce.json').catch(() => null);
    const obce = (o?.obce || []).filter(([, , , pop]) => pop && pop < 20000)
      .map(([n, lng, lat, pop]) => ({ type: 'Feature', properties: { n, pop }, geometry: { type: 'Point', coordinates: [lng, lat] } }));
    this.map.addSource('obce-tecky', { type: 'geojson', data: { type: 'FeatureCollection', features: obce } });
    this.map.addLayer({
      id: 'obce-tecky', type: 'circle', source: 'obce-tecky',
      paint: {
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, ['max', 1, ['*', 0.012, ['sqrt', ['get', 'pop']]]], 9, ['max', 1.5, ['*', 0.05, ['sqrt', ['get', 'pop']]]]],
        'circle-color': '#ffc2dc', 'circle-opacity': 0.55,
      },
    }, pred);
    // Poloměr ∝ odmocnina počtu obyvatel (Praha ~ 1,4 mil.), při přiblížení se zvětšuje.
    this.map.addLayer({
      id: 'mesta-kruhy', type: 'circle', source: 'mesta-kruhy',
      paint: {
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, ['*', 0.012, ['sqrt', ['get', 'pop']]], 9, ['*', 0.05, ['sqrt', ['get', 'pop']]]],
        'circle-color': '#ff7eb6', 'circle-opacity': 0.55, 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 1.2,
      },
    }, pred);
    this.map.addLayer({
      id: 'mesta-kruhy-popisky', type: 'symbol', source: 'mesta-kruhy', filter: ['>=', ['get', 'pop'], 60000],
      layout: { 'text-field': ['concat', ['get', 'n'], '\n', ['number-format', ['get', 'pop'], { locale: 'cs-CZ' }]], 'text-font': ['Noto Sans Bold'], 'text-size': 11 },
      paint: { 'text-color': '#ffffff', 'text-halo-color': 'rgba(0,0,0,0.85)', 'text-halo-width': 1.4 },
    }, pred);
  }

  async nastav(zap) {
    if (!zap) {
      for (const l of ['obce-tecky', 'mesta-kruhy', 'mesta-kruhy-popisky']) if (this.map.getLayer(l)) this.map.setLayoutProperty(l, 'visibility', 'none');
      return;
    }
    await this.pridej();
    for (const l of ['obce-tecky', 'mesta-kruhy', 'mesta-kruhy-popisky']) if (this.map.getLayer(l)) this.map.setLayoutProperty(l, 'visibility', 'visible');
    this.zobrazStav?.('🏙️ Čím větší kruh, tím víc lidí ve městě žije – a růžové tečky jsou menší obce. Praha má skoro 1,4 milionu obyvatel.', 6000);
  }
}

export function vytvor(api) {
  return new MestaKruhy(api);
}
