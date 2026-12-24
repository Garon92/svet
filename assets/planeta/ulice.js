// Název pro výřez je jen orientační. Pro jednotlivé domy z něj neodvozujeme adresu.
const latinka = s => /\p{Script=Latin}/u.test(s) && !/[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u.test(s);

// České jméno má přednost, jinak místní. Arabské nebo japonské písmo dítě
// nepřečte, tam poslouží anglické jméno nebo přepis do latinky.
export function jmenoMista(t) {
  for (const n of [t['name:cs'], t.name, t['name:en'], t.name_en, t['name:latin']]) {
    if (n && latinka(String(n))) return String(n).slice(0, 80).replace(/^\p{Ll}/u, z => z.toLocaleUpperCase('cs'));
  }
}

const vyznamne = new Set(['attraction', 'castle', 'monument', 'museum', 'place_of_worship', 'stadium', 'theatre',
  'town_hall', 'zoo', 'park', 'garden', 'aquarium', 'art_gallery', 'amphitheatre']);
const budovyMesta = new Set(['school', 'college', 'hospital', 'library', 'railway']);
const drobnosti = new Set(['information', 'bus', 'parking', 'toilets', 'fast_food', 'restaurant', 'cafe', 'bar', 'beer',
  'shop', 'grocery', 'clothing_store', 'alcohol_shop', 'bakery', 'bank', 'atm', 'fuel', 'car', 'bicycle', 'bicycle_rental',
  'lodging', 'pharmacy', 'doctors', 'dentist', 'post', 'hairdresser', 'laundry', 'recycling', 'waste_basket', 'pitch']);

// Pojmenované stavby kolem dopadu. Když hráč trefí budovu, rozhodne až její
// obrys, která z nich to je. Prodejny a zastávky stavbu nepojmenují.
export function jmenaStaveb(poi, bod) {
  const jmena = [];
  for (let k = 0; k < (poi?.length || 0); k++) {
    const f = poi.feature(k), t = f.properties;
    if (f.type !== 1 || t.indoor && t.indoor !== 'no' || t.level && t.level !== '0' || t.layer < 0) continue;
    const cesky = !!t['name:cs'], dilo = t.subclass === 'artwork' || t.subclass === 'viewpoint';
    const trida = drobnosti.has(t.class) ? 0 : vyznamne.has(t.class) && !dilo ? 2 : budovyMesta.has(t.class) || cesky || dilo ? 1 : 0;
    const nazev = trida && jmenoMista(t);
    if (!nazev) continue;
    const [x, z] = bod(f.loadGeometry()[0][0], poi.extent);
    // Hrad řekne víc než socha na jeho nádvoří.
    if (Math.hypot(x, z) < 260) jmena.push({ nazev, x, z, vaha: trida + (cesky ? t.class === 'castle' ? 3 : 2 : 0) });
  }
  return jmena;
}

export function jmenoStavby(jmena, uvnitr) {
  let nej;
  for (const j of jmena || []) {
    const cena = Math.hypot(j.x, j.z) - 1000 * j.vaha;
    if ((!nej || cena < nej.cena) && uvnitr(j.x, j.z)) nej = { nazev: j.nazev, vzdalenost: Math.round(Math.hypot(j.x, j.z)), cena };
  }
  return nej;
}

// Leží přistání v ploše? Díry a ostrůvky rozliší sudý a lichý průsečík.
function vPlose(f, bod, n) {
  let uvnitr = false;
  for (const r of f.loadGeometry()) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ax, az] = bod(r[i], n), [bx, bz] = bod(r[j], n);
    if (az > 0 !== bz > 0 && ax - az * (bx - ax) / (bz - az) > 0) uvnitr = !uvnitr;
  }
  return uvnitr;
}

// Plocha parku má v mapě jen místní jméno, běžné tvary ale umíme přeložit.
// Cizí rezervace dítěti nic neřekne, tam radši poslouží název státu.
const PARK = 'National ?park|Nationaal Park|Nasjonalpark|Parque Nacional|Parc National|Parco Nazionale';
const parkPred = new RegExp(`^(?:The )?(?:${PARK}) (?:de l[ao]s |de la |de l['’]|del |dell[aeo] |dell['’]|dei |degli |des |de |du |d[ao]s |d[aoi] |d['’])?(.+)$`, 'i');
const parkPo = new RegExp(`^(?:The )?(.+?)[ -](?:${PARK})$`, 'i');
export function jmenoParku(t) {
  const nazev = jmenoMista(t);
  if (!nazev || t['name:cs']) return nazev;
  if (t.class !== 'national_park') return /rezervace|národní|chráněn|CHKO|přírodní/i.test(nazev) ? nazev : undefined;
  if (/[\d/]/.test(nazev)) return;
  const holy = (nazev.match(parkPred) || nazev.match(parkPo))?.[1];
  return holy ? 'Národní park ' + holy : nazev;
}

const obce = { city: 'města', town: 'města', village: 'obce', hamlet: 'osady' };

// Jméno místa, kde hráč stojí. Památka nebo vrchol vyhrají jen zblízka, pak
// přijde ulice, voda pod nohama a nakonec čtvrť nebo obec. V divočině pomůže
// národní park nebo vzdálenější obec. Tunely, podchody a chodby uvnitř budov
// přeskočíme, na povrchu nic neznamenají.
export function nejblizsiPopis(vrstvy, bod) {
  let nej;
  const zkus = (nazev, d, cena) => {
    if (nazev && (!nej || cena < nej.cena)) nej = { nazev, vzdalenost: Math.round(d), cena };
  };
  for (const { nazev, x, z, vaha } of jmenaStaveb(vrstvy.poi, bod)) {
    const d = Math.hypot(x, z);
    if (vaha > 1 && d < (vaha > 2 ? 45 : 18)) zkus(nazev, d, d - 1000 - 30 * vaha);
  }
  for (const typ of ['mountain_peak', 'transportation_name', 'aerodrome_label', 'place']) {
    const vrstva = vrstvy[typ], ulice = typ === 'transportation_name';
    for (let k = 0; k < (vrstva?.length || 0); k++) {
      const f = vrstva.feature(k), t = f.properties;
      if (f.type !== (ulice ? 2 : 1)) continue;
      if (ulice && (t.layer < 0 || t.level < 0 || t.indoor || t.brunnel === 'tunnel' || t.subclass === 'corridor')) continue;
      const nazev = jmenoMista(t) || (typ === 'place' && t.name ? String(t.name).slice(0, 80) : '');
      if (!nazev) continue;
      for (const cast of f.loadGeometry()) {
        let pred, d = Infinity;
        for (const p of cast) {
          const [x, z] = bod(p, vrstva.extent);
          // Nejbližší bod na úseku může ležet i daleko od obou konců.
          const dx = (pred?.[0] ?? x) - x, dz = (pred?.[1] ?? z) - z;
          const u = Math.min(1, Math.max(0, -(x * dx + z * dz) / (dx * dx + dz * dz || 1)));
          d = Math.min(d, Math.hypot(x + dx * u, z + dz * u));
          pred = [x, z];
        }
        if (typ === 'mountain_peak') { if (d < 160) zkus(nazev, d, d - 900); }
        else if (ulice) { if (d < 45) zkus(nazev, d, d + (t.class === 'path' ? 10 : 0)); }
        else if (typ === 'aerodrome_label') { if (d < 900) zkus(nazev, d, 200 + d * .3); }
        else if (d < 600) zkus(nazev, d, 300 + d + (t['name:cs'] ? 0 : 100) +
          (['quarter', 'neighbourhood', 'isolated_dwelling'].includes(t.class) ? 120 : t.class === 'suburb' || t.class === 'hamlet' ? 30 : 0));
        else if (t.class === 'island') { if (d < 1200) zkus(nazev, d, 1200 + d * .05); }
        else if (obce[t.class] && d < 2500) zkus(`Okolí ${obce[t.class]} ${nazev}`, d, 1300 + d * .04);
      }
    }
  }
  const plochy = v => Array.from({ length: v?.length || 0 }, (_, k) => v.feature(k)).filter(f => f.type === 3 && vPlose(f, bod, v.extent));
  const [voda] = plochy(vrstvy.water);
  if (voda) {
    const more = voda.properties.class === 'ocean';
    if (more) zkus('Moře', 0, 1250);
    for (const typ of ['water_name', 'waterway']) for (let k = 0; k < (vrstvy[typ]?.length || 0); k++) {
      const f = vrstvy[typ].feature(k), t = f.properties, nazev = jmenoMista(t);
      if (!nazev || t.brunnel === 'tunnel' || f.type === 3) continue;
      const d = Math.min(...f.loadGeometry().flat().map(p => Math.hypot(...bod(p, vrstvy[typ].extent))));
      if (d < (typ === 'waterway' ? 700 : 4000)) zkus(nazev, d, 240 + d * .01);
    }
  }
  for (const f of plochy(vrstvy.park)) zkus(jmenoParku(f.properties), 0, f.properties.class === 'national_park' ? 1150 : 1290);
  return nej;
}

// Moře kolem pólů má jediné jméno. Dva kilometry od osy je to pořád pól.
export function polarniNazev({ origin: [, lat], meta }) {
  if (Math.abs(lat) > 89.98) return lat > 0 ? 'Severní pól' : 'Jižní pól';
  if (meta?.naMori) return lat > 80.5 ? 'Severní ledový oceán' : lat < -60 ? 'Jižní oceán' : undefined;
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
  if (body.length > 3000) {
    body.sort((a, b) => cena(a) - cena(b));
    body.length = 3000;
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
