// Název pro výřez je jen orientační. Pro jednotlivé domy z něj neodvozujeme adresu.
export function nejblizsiPopis(vrstvy, bod) {
  let nej;
  for (const typ of ['transportation_name', 'place']) {
    const vrstva = vrstvy[typ];
    if (!vrstva) continue;
    const obec = typ === 'place';
    for (let k = 0; k < vrstva.length; k++) {
      const f = vrstva.feature(k);
      const popis = f.properties['name:cs'] || f.properties.name;
      if (!popis || (obec ? f.type !== 1 : f.type !== 2)) continue;
      for (const cast of f.loadGeometry()) {
        let pred;
        for (const p of cast) {
          const [x, z] = bod(p, vrstva.extent);
          // Nejbližší bod na úseku může ležet i daleko od obou konců.
          const dx = (pred?.[0] ?? x) - x, dz = (pred?.[1] ?? z) - z;
          const t = Math.min(1, Math.max(0, -(x * dx + z * dz) / (dx * dx + dz * dz || 1)));
          const d = (x + dx * t) ** 2 + (z + dz * t) ** 2;
          const cena = d + (obec ? 2500 : 0);
          if (d < (obec ? 600 ** 2 : 45 ** 2) && (!nej || cena < nej.cena)) {
            nej = { nazev: String(popis).slice(0, 80), vzdalenost: Math.round(Math.sqrt(d)), cena };
          }
          pred = [x, z];
        }
      }
    }
  }
  return nej;
}

const prvky = new Set(['waste_basket', 'bollard', 'bus', 'bicycle_parking',
  'bench', 'drinking_water', 'fountain', 'post_box', 'telephone', 'recycling', 'bicycle_rental', 'taxi']);

// V jedné dlaždici centra města mohou být tisíce podniků. Z jejich značek
// nevytváříme objekty a neukládáme jejich jména. Okraj vlastní jen jedna dlaždice.
export function vybaveniUlic(poi, bod, box) {
  const vysledek = [];
  if (!poi) return vysledek;
  const [x0, z0, x1, z1] = box;
  for (let k = 0; k < poi.length; k++) {
    const f = poi.feature(k);
    if (f.type !== 1 || f.properties.indoor) continue;
    const druh = prvky.has(f.properties.class) ? f.properties.class : f.properties.subclass;
    if (!prvky.has(druh)) continue;
    if (druh === 'bus' && f.properties.subclass !== 'bus_stop') continue;
    for (const cast of f.loadGeometry()) for (const p of cast) {
      const [x, z] = bod(p, poi.extent);
      if (x >= x0 && x < x1 && z >= z0 && z < z1) vysledek.push({ x, z, druh });
    }
  }
  return vysledek;
}

export function omezVybaveni(body) {
  const cena = (p) => (p.x ** 2 + p.z ** 2) / (p.druh === 'bus' ? 3 : 1);
  if (body.length > 1200) {
    body.sort((a, b) => cena(a) - cena(b));
    body.length = 1200;
  }
}

// Šířky jsou v metrech. Údaj o pruzích či jednosměrném provozu má u silnic
// přednost před obecnou hodnotou. Stejná šířka určuje i umístění provozu.
const sirky = { motorway: 11, trunk: 10, primary: 8.5, secondary: 7.5, tertiary: 6.5,
  minor: 5.5, service: 3.5, track: 3, path: 1.65, busway: 6.2 };
export function cestaZMapy(t) {
  const trida = t.class, podtrida = t.subclass;
  // Koleje na samostatném tělese. Tramvaje sdílející vozovku,
  // opuštěné tratě a rozestavěné větve nemají druhý povrch.
  if (trida === 'rail' && (podtrida === 'rail' || podtrida === 'narrow_gauge') &&
      t.brunnel !== 'tunnel' && (!t.service || t.brunnel === 'bridge')) {
    return { trida, podtrida, koleje:true, w:3.72, jednosmerka:0,
      most:t.brunnel === 'bridge', zakaz:true, bezPesich:true };
  }
  let w = sirky[trida];
  if (!Number.isFinite(w)) return null;
  const jednosmerka = Number(t.oneway) === -1 ? -1 : Number(t.oneway) === 1 || t.oneway === 'yes' ? 1 : 0;
  if (trida === 'path') {
    w = podtrida === 'pedestrian' ? 2.8 : podtrida === 'cycleway' ? 2.25 : podtrida === 'steps' ? 1.9 : 1.65;
  } else if (t.lanes >= 1 && t.lanes <= 8) w = Math.round(t.lanes*31)/10;
  else if (t.ramp) w = 3.8;
  else if (jednosmerka && (trida === 'minor' || trida === 'tertiary')) w = 4.3;
  else if (t.service === 'driveway' || t.service === 'alley') w = 3;
  if (t.width > .5 && t.width <= 30) w = Number(t.width);
  const pruhy=Number.isInteger(+t.lanes) && +t.lanes>0 && +t.lanes<=8 ? +t.lanes : undefined;
  return { w, trida, podtrida, jednosmerka, pruhy, most:t.brunnel === 'bridge', zakaz:t.access === 'no' || t.access === 'private', bezPesich:t.foot === 'no' };
}
