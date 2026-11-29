#!/usr/bin/env python3
"""Sestaví datové vrstvy glóbu do složky data/.

Zdroje
  * Natural Earth 1 : 10 mil. (public domain) – státy, města, řeky, jezera,
    pohoří, vrcholy, moře a oceány, ostrovy, pouště.
  * Wikidata (CC0) – české názvy, odkaz na českou Wikipedii, počet obyvatel
    a rozloha států.
  * tools/nazvy_opravy.json – ruční opravy a doplnění českých názvů.

Spuštění (z kořene repozitáře):
    python3 tools/build_data.py            # sestaví data
    python3 tools/build_data.py --prehled  # vypíše názvy ke kontrole

Potřebné balíčky: shapely>=2.1, pillow (viz tools/requirements.txt).
"""
import json
import math
import re
import sys
import urllib.request
from collections import defaultdict
from pathlib import Path

import shapely
from pyproj import Geod
from shapely.geometry import shape, mapping, Point, MultiLineString, Polygon, MultiPolygon
from shapely.ops import linemerge, polylabel, unary_union

sys.path.insert(0, str(Path(__file__).resolve().parent))
import wikidata  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
TOOLS = ROOT / 'tools'
SRC = TOOLS / 'zdroje'
OUT = ROOT / 'data'
NE_URL = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/'
SOURCES = [
    'ne_10m_admin_0_countries', 'ne_10m_admin_0_disputed_areas', 'ne_10m_populated_places',
    'ne_10m_rivers_lake_centerlines_scale_rank', 'ne_10m_rivers_europe', 'ne_10m_lakes',
    'ne_10m_lakes_europe', 'ne_10m_geography_regions_polys', 'ne_10m_geography_regions_points',
    'ne_10m_geography_regions_elevation_points', 'ne_10m_geography_marine_polys',
]
GEOD = Geod(ellps='WGS84')
OPRAVY = json.loads((TOOLS / 'nazvy_opravy.json').read_text()) if (TOOLS / 'nazvy_opravy.json').exists() else {}

KONTINENT = {
    'Europe': 'evropa', 'Africa': 'afrika', 'Asia': 'asie', 'North America': 'severni_amerika',
    'South America': 'jizni_amerika', 'Oceania': 'oceanie', 'Antarctica': 'antarktida',
}
# Území, která Natural Earth řadí do „Seven seas (open ocean)“.
KONTINENT_OSTROVY = {
    'MDV': 'asie', 'IOT': 'asie', 'SYC': 'afrika', 'MUS': 'afrika', 'SHN': 'afrika',
    'ATF': 'antarktida', 'HMD': 'antarktida', 'SGS': 'jizni_amerika', 'IOA': 'oceanie',
}
# Které tiskové mapy (složky v mapy/) k území patří, pokud to není jen jeho kontinent.
ATLAS = {
    'evropa': ['01_Evropa'], 'afrika': ['02_Afrika'], 'asie': ['03_Asie'],
    'severni_amerika': ['04_Severni_Amerika'], 'jizni_amerika': ['05_Jizni_Amerika'],
    'oceanie': ['06_Australie_a_Oceanie'], 'antarktida': [],
}
ATLAS_NAVIC = {'RUS': ['03_Asie'], 'TUR': ['01_Evropa'], 'KAZ': ['01_Evropa'], 'CYP': ['01_Evropa'],
               'CYN': ['01_Evropa'], 'GEO': ['01_Evropa'], 'ARM': ['01_Evropa'], 'AZE': ['01_Evropa']}
# Celky, které Natural Earth vede jako „stát“, ale do kvízu států nepatří.
NESTATY = {'SOL', 'CYN', 'ATA', 'SAH', 'PSX'}
# Drobné nebo technické celky z Natural Earth, které nemají mít vlastní popisek.
BEZ_POPISKU = {'BJN', 'SER', 'SCR', 'USG', 'BRI', 'CNM', 'KAB', 'KAS', 'SPI', 'BRT', 'ESB', 'WSB',
               'IOA', 'ATC', 'CSI', 'PGA', 'CLP', 'CYN', 'SOL'}


def zdroj(name):
    path = SRC / f'{name}.geojson'
    if not path.exists():
        SRC.mkdir(parents=True, exist_ok=True)
        print('Stahuji', name, flush=True)
        req = urllib.request.Request(NE_URL + name + '.geojson', headers={'User-Agent': wikidata.UA})
        with urllib.request.urlopen(req, timeout=300) as r:
            path.write_bytes(r.read())
    return json.loads(path.read_text())['features']


def P(f, key, default=None):
    """Vlastnost bez ohledu na velikost písmen (Natural Earth je nejednotný)."""
    p = f['properties']
    if key in p:
        return p[key]
    return p.get(key.upper(), p.get(key.lower(), default))


def rnd(obj, nd):
    if isinstance(obj, float):
        return round(obj, nd)
    if isinstance(obj, (list, tuple)):
        return [rnd(o, nd) for o in obj]
    return obj


def geojson_feature(geom, props, nd=3):
    g = mapping(geom)
    return {'type': 'Feature', 'properties': props,
            'geometry': {'type': g['type'], 'coordinates': rnd(g['coordinates'], nd)}}


def write(name, features):
    OUT.mkdir(exist_ok=True)
    path = OUT / name
    path.write_text(json.dumps({'type': 'FeatureCollection', 'features': features},
                               ensure_ascii=False, separators=(',', ':')))
    print(f'  {name}: {len(features)} prvků, {path.stat().st_size / 1e6:.2f} MB', flush=True)


def jmeno(qid, en, lab, druh):
    """Český název: ruční oprava > Wikidata (cs) > název článku české Wikipedie
    > vícejazyčný štítek (jen u měst a států). Anglické popisky nechceme."""
    o = OPRAVY.get(druh, {})
    if qid and qid in o:
        return o[qid]
    if en and en in o:
        return o[en]
    d = lab.get(qid, {}) if qid else {}
    if d.get('cs'):
        return d['cs']
    if d.get('wiki'):
        return re.sub(r'\s*\([^)]*\)$', '', d['wiki'])
    if druh in ('mesta', 'staty') and d.get('mul'):
        return d['mul']
    return None


def polygon_parts(geom):
    if isinstance(geom, Polygon):
        return [geom]
    if hasattr(geom, 'geoms'):
        return [q for g in geom.geoms for q in polygon_parts(g)]
    return []


def label_point(geom):
    """Bod uvnitř plochy co nejdál od okrajů (pro popisek)."""
    if isinstance(geom, MultiPolygon):
        geom = max(geom.geoms, key=lambda g: g.area)
    if not isinstance(geom, Polygon) or geom.is_empty:
        return geom.representative_point()
    try:
        return polylabel(geom, tolerance=max(0.01, math.sqrt(geom.area) / 200))
    except Exception:  # noqa: BLE001
        return geom.representative_point()


def axis_rotation(geom):
    """Natočení popisku podél delší osy protáhlého pohoří (stupně po směru hodinek)."""
    if isinstance(geom, MultiPolygon):
        geom = max(geom.geoms, key=lambda g: g.area)
    c = geom.centroid
    k = math.cos(math.radians(c.y))
    local = shapely.transform(geom, lambda xy: xy * [k, 1.0])
    rect = local.minimum_rotated_rectangle
    if rect.geom_type != 'Polygon':
        return 0
    xs, ys = rect.exterior.coords.xy
    e1 = (xs[1] - xs[0], ys[1] - ys[0])
    e2 = (xs[2] - xs[1], ys[2] - ys[1])
    l1, l2 = math.hypot(*e1), math.hypot(*e2)
    long_e, ratio = (e1, l1 / max(l2, 1e-9)) if l1 >= l2 else (e2, l2 / max(l1, 1e-9))
    if ratio < 2.2:
        return 0
    ang = math.degrees(math.atan2(long_e[1], long_e[0]))
    while ang > 90:
        ang -= 180
    while ang <= -90:
        ang += 180
    ang = max(-70, min(70, ang))
    return round(-ang)


# --------------------------------------------------------------------------- státy
def staty_geometrie():
    countries = zdroj('ne_10m_admin_0_countries')
    disputed = zdroj('ne_10m_admin_0_disputed_areas')
    # Stejně jako u tištěných map: Krym je součástí Ukrajiny.
    crimea = unary_union([shape(f['geometry']) for f in disputed if P(f, 'NAME') == 'Crimea'])
    for f in countries:
        if P(f, 'ADMIN') == 'Ukraine':
            f['geometry'] = mapping(shape(f['geometry']).union(crimea))
        if P(f, 'ADMIN') == 'Russia':
            f['geometry'] = mapping(shape(f['geometry']).difference(crimea))
    return countries


def kontinent(f):
    a3 = P(f, 'ADM0_A3')
    if a3 in KONTINENT_OSTROVY:
        return KONTINENT_OSTROVY[a3]
    c = P(f, 'CONTINENT')
    if c in KONTINENT:
        return KONTINENT[c]
    reg, sub = P(f, 'REGION_UN'), P(f, 'SUBREGION')
    if reg == 'Americas':
        return 'jizni_amerika' if sub == 'South America' else 'severni_amerika'
    return KONTINENT.get(reg, 'oceanie')


def build_staty(lab, fakta, prehled=False):
    print('Státy…', flush=True)
    countries = staty_geometrie()
    geoms = [shape(f['geometry']) for f in countries]
    geoms = [g if g.is_valid else shapely.make_valid(g) for g in geoms]
    # Dvě úrovně detailu: hrubá pro pohled na celou Zemi, jemnější po přiblížení.
    simple = shapely.coverage_simplify(geoms, tolerance=0.02, simplify_boundary=True)
    coarse = shapely.coverage_simplify(geoms, tolerance=0.1, simplify_boundary=True)

    by_admin = {P(f, 'ADMIN'): f for f in countries}
    polys, polys_lo, labels, info = [], [], [], {}
    for f, g, g_lo in zip(countries, simple, coarse):
        a3 = P(f, 'ADM0_A3')
        qid = P(f, 'WIKIDATAID')
        name = jmeno(qid, P(f, 'NAME'), lab, 'staty') or P(f, 'NAME')
        kont = kontinent(f)
        iso2 = (P(f, 'ISO_A2_EH') or '').lower()
        if a3 == 'KOS':
            iso2 = 'xk'
        if len(iso2) != 2 or not iso2.isalpha():
            iso2 = None
        props = {'id': a3, 'kont': kont, 'barva': P(f, 'MAPCOLOR7')}
        polys.append(geojson_feature(g, props, 3))
        polys_lo.append(geojson_feature(g_lo, props, 2))
        if a3 not in BEZ_POPISKU:
            lx, ly = P(f, 'LABEL_X'), P(f, 'LABEL_Y')
            pt = Point(lx, ly) if lx is not None else label_point(g)
            labels.append(geojson_feature(pt, {
                'id': a3, 'name': name, 'rank': P(f, 'LABELRANK'), 'minz': P(f, 'MIN_LABEL'),
            }, 3))
        sov = None
        if P(f, 'TYPE') not in ('Sovereign country', 'Country') and P(f, 'SOVEREIGNT') != P(f, 'ADMIN'):
            s = by_admin.get(P(f, 'SOVEREIGNT'))
            if s is not None:
                sov = jmeno(P(s, 'WIKIDATAID'), P(s, 'NAME'), lab, 'staty') or P(s, 'NAME')
        fa = dict(fakta.get(qid, {}))
        # Pojistka proti chybným údajům ve Wikidatech (např. Bosna a Hercegovina měla 10 km²).
        plocha = abs(GEOD.geometry_area_perimeter(shape(f['geometry']))[0]) / 1e6
        if plocha > 1000 and (not fa.get('rozloha') or fa['rozloha'] < plocha * 0.2):
            fa['rozloha'] = round(plocha, -2)
        info[a3] = {
            'name': name, 'en': P(f, 'NAME'), 'iso2': iso2, 'kont': kont,
            'wiki': OPRAVY.get('wiki_kod', {}).get(a3) or lab.get(qid, {}).get('wiki'),
            'qid': qid, 'typ': P(f, 'TYPE'), 'sov': sov,
            'atlas': ATLAS[kont] + ATLAS_NAVIC.get(a3, []) + ['07_Cely_svet'],
            'obyvatel': fa.get('obyvatel'), 'rok': fa.get('rok'), 'rozloha': fa.get('rozloha'),
            # Samostatný stát (pro kvíz): ne závislé území, ne sporné nebo neobydlené celky.
            'stat': (P(f, 'SOVEREIGNT') == P(f, 'ADMIN') and P(f, 'TYPE') != 'Indeterminate'
                     and a3 not in BEZ_POPISKU and a3 not in NESTATY),
            # Rámeček hlavní (největší) části státu – zámořská území by pohled zbytečně oddálila.
            'bbox': [round(v, 2) for v in max(polygon_parts(shape(f['geometry'])), key=lambda q: q.area).bounds],
            'mesta': [],
        }
        if prehled:
            print(f"  {a3:4} {P(f, 'TYPE')[:10]:10} {P(f, 'NAME')[:28]:28} -> {name:32} | {info[a3]['wiki']}")
    return polys, polys_lo, labels, info


# --------------------------------------------------------------------------- města
CAPITAL_CLASSES = {'Admin-0 capital': 'hl', 'Admin-0 capital alt': 'hl2', 'Admin-0 region capital': 'reg'}


def build_mesta(lab, info, prehled=False):
    print('Města…', flush=True)
    feats = []
    regional = defaultdict(list)
    for f in zdroj('ne_10m_populated_places'):
        cls = P(f, 'FEATURECLA')
        pop = P(f, 'POP_MAX') or 0
        typ = CAPITAL_CLASSES.get(cls)
        if typ is None:
            if pop < 3_000_000 and not (pop >= 1_200_000 and (P(f, 'SCALERANK') or 9) <= 3):
                continue
            typ = 'mesto'
        typ = OPRAVY.get('mesta_typ', {}).get(P(f, 'NAME'), typ)
        if typ == 'x':
            continue
        qid = P(f, 'WIKIDATAID')
        name = jmeno(qid, P(f, 'NAME'), lab, 'mesta')
        if not name:
            continue
        a3 = OPRAVY.get('mesta_kod', {}).get(P(f, 'ADM0_A3'), P(f, 'ADM0_A3'))
        feats.append(geojson_feature(Point(P(f, 'LONGITUDE'), P(f, 'LATITUDE')), {
            'name': name, 'typ': typ, 'pop': pop, 'rank': P(f, 'SCALERANK'), 'id': a3,
            'wiki': lab.get(qid, {}).get('wiki'),
        }, 4))
        if a3 in info:
            if typ == 'hl':
                info[a3]['mesta'].insert(0, name)
            elif typ == 'hl2':
                info[a3]['mesta'].append(name)
            elif typ == 'reg':
                regional[a3].append(name)
        if prehled and typ != 'mesto':
            print(f"  {typ:4} {a3:4} {P(f, 'NAME')[:26]:26} -> {name}")
    for a3, names in regional.items():
        if not info[a3]['mesta']:
            info[a3]['mesta'] = names
    # Hlavní město státu, které Natural Earth vede u jiného kódu (např. Jeruzalém).
    for a3, data in OPRAVY.get('hlavni_mesta', {}).items():
        if a3 in info:
            info[a3]['mesta'] = data
    feats.sort(key=lambda x: ({'hl': 0, 'hl2': 1, 'reg': 2, 'mesto': 3}[x['properties']['typ']],
                              -x['properties']['pop']))
    return feats


# --------------------------------------------------------------------------- vodstvo
def build_reky(lab):
    print('Řeky…', flush=True)
    groups = defaultdict(list)
    meta = {}

    def add(features, max_rank, source):
        for f in features:
            cls = P(f, 'FEATURECLA') or ''
            if 'Lake Centerline' in cls:
                continue
            sr = P(f, 'SCALERANK')
            if sr is None or sr > max_rank:
                continue
            qid = P(f, 'WIKIDATAID')
            name = jmeno(qid, P(f, 'NAME'), lab, 'reky')
            key = (source, qid or P(f, 'NAME') or f"anon{P(f, 'NE_ID')}", sr)
            g = shape(f['geometry'])
            groups[key].extend(g.geoms if hasattr(g, 'geoms') else [g])
            meta[key] = {'name': name, 'sr': sr, 'int': 1 if 'Intermittent' in cls else 0}
            if qid and lab.get(qid, {}).get('wiki'):
                meta[key]['wiki'] = lab[qid]['wiki']

    add(zdroj('ne_10m_rivers_lake_centerlines_scale_rank'), 9, 'w')
    add(zdroj('ne_10m_rivers_europe'), 11, 'e')
    feats = []
    for key, parts in groups.items():
        merged = linemerge(MultiLineString(parts)) if len(parts) > 1 else parts[0]
        simp = merged.simplify(0.006 if key[2] <= 6 else 0.004, preserve_topology=False)
        if simp.is_empty:
            continue
        feats.append(geojson_feature(simp, meta[key], 3))
    feats.sort(key=lambda x: x['properties']['sr'])
    return feats


def write_rivers_index(reky):
    """Malý rejstřík řek pro vyhledávání (název, střed, rámeček)."""
    groups = defaultdict(list)
    for f in reky:
        p = f['properties']
        if p.get('name'):
            groups[(p['name'], p.get('wiki'))].append(f)
    out = []
    for (name, wiki), fs in groups.items():
        geoms = [shape(f['geometry']) for f in fs]
        u = unary_union(geoms)
        w, s, e, n = u.bounds
        longest = max((g for gg in geoms for g in (gg.geoms if hasattr(gg, 'geoms') else [gg])), key=lambda g: g.length)
        mid = longest.interpolate(0.5, normalized=True)
        out.append({'name': name, 'wiki': wiki, 'sr': min(f['properties']['sr'] for f in fs),
                    'bod': [round(mid.x, 3), round(mid.y, 3)], 'bbox': [round(w, 2), round(s, 2), round(e, 2), round(n, 2)]})
    out.sort(key=lambda r: r['sr'])
    (OUT / 'reky_rejstrik.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')))
    print(f"  reky_rejstrik.json: {len(out)} řek, {(OUT / 'reky_rejstrik.json').stat().st_size / 1e3:.0f} kB")


def build_jezera(lab):
    print('Jezera…', flush=True)
    feats, points = [], []
    seen = set()
    for src, max_rank in (('ne_10m_lakes', 9), ('ne_10m_lakes_europe', 12)):
        for f in zdroj(src):
            sr = P(f, 'SCALERANK')
            if sr is None or sr > max_rank:
                continue
            g = shape(f['geometry'])
            if not g.is_valid:
                g = shapely.make_valid(g)
            if src == 'ne_10m_lakes_europe' and g.area < 0.004:
                continue
            qid = P(f, 'WIKIDATAID')
            name = jmeno(qid, P(f, 'NAME'), lab, 'jezera')
            simp = g.simplify(0.003, preserve_topology=True)
            if simp.is_empty:
                continue
            feats.append(geojson_feature(simp, {'sr': sr}, 3))
            if name and (qid or name) not in seen:
                seen.add(qid or name)
                points.append(geojson_feature(label_point(g), {
                    'vrstva': 'jezero', 'name': name, 'sr': sr,
                    'wiki': lab.get(qid, {}).get('wiki')}, 3))
    return feats, points


# --------------------------------------------------------------------------- příroda
OCEANY = {  # ruční umístění popisků oceánů (lon, lat)
    'Tichý oceán': [(-150, 22), (-125, -28), (165, 30)],
    'Atlantský oceán': [(-42, 32), (-18, -22)],
    'Indický oceán': [(78, -20)],
    'Severní ledový oceán': [(0, 84), (-150, 80)],
    'Jižní oceán': [(-60, -62), (90, -60), (175, -66)],
}
KRAJINY = {'Desert': 'poust', 'Plateau': 'krajina', 'Basin': 'krajina', 'Plain': 'krajina',
           'Lowland': 'krajina', 'Delta': 'krajina', 'Tundra': 'krajina', 'Wetlands': 'krajina',
           'Valley': 'krajina', 'Depression': 'krajina', 'Gorge': 'krajina', 'Foothills': 'krajina',
           'Geoarea': 'krajina', 'Island': 'ostrov', 'Island group': 'ostrov',
           'Peninsula': 'poloostrov', 'Pen/cape': 'poloostrov', 'Isthmus': 'poloostrov'}
SVETADILY = {  # (lon, lat) popisku
    'Evropa': (15, 52), 'Asie': (90, 48), 'Afrika': (18, 6), 'Severní Amerika': (-100, 46),
    'Jižní Amerika': (-60, -12), 'Austrálie': (134, -25), 'Antarktida': (40, -80),
}


def build_priroda(lab):
    print('Moře, pohoří, krajiny…', flush=True)
    points, ranges = [], []
    # Moře, zálivy, průlivy. Oceány se popisují ručně.
    for f in zdroj('ne_10m_geography_marine_polys'):
        cls = P(f, 'FEATURECLA')
        if cls == 'ocean':
            continue
        qid = P(f, 'WIKIDATAID')
        name = jmeno(qid, P(f, 'NAME'), lab, 'more')
        if not name:
            continue
        g = shape(f['geometry'])
        if not g.is_valid:
            g = shapely.make_valid(g)
        points.append(geojson_feature(label_point(g), {
            'vrstva': 'more', 'typ': cls, 'name': name, 'sr': P(f, 'SCALERANK'),
            'minz': P(f, 'MIN_LABEL'), 'wiki': lab.get(qid, {}).get('wiki')}, 2))
    for name, pts in OCEANY.items():
        for lon, lat in pts:
            points.append(geojson_feature(Point(lon, lat), {'vrstva': 'ocean', 'name': name, 'sr': 0, 'minz': 0}, 2))
    for name, (lon, lat) in SVETADILY.items():
        points.append(geojson_feature(Point(lon, lat), {'vrstva': 'svetadil', 'name': name, 'sr': 0, 'minz': 0}, 2))
    for name, lat in (('severní pól', 90), ('jižní pól', -90)):
        points.append(geojson_feature(Point(0, lat), {'vrstva': 'pol', 'name': name, 'sr': 1, 'minz': 0}, 2))

    # Pohoří (plochy + natočené popisky) a další krajinné celky.
    for f in zdroj('ne_10m_geography_regions_polys'):
        cls = P(f, 'FEATURECLA')
        qid = P(f, 'WIKIDATAID')
        g = shape(f['geometry'])
        if not g.is_valid:
            g = shapely.make_valid(g)
        if cls == 'Range/mtn':
            name = jmeno(qid, P(f, 'NAME'), lab, 'pohori')
            ranges.append(geojson_feature(g.simplify(0.02, preserve_topology=True), {'sr': P(f, 'SCALERANK')}, 2))
            if name:
                points.append(geojson_feature(label_point(g), {
                    'vrstva': 'pohori', 'name': name, 'sr': P(f, 'SCALERANK'), 'minz': P(f, 'MIN_LABEL'),
                    'rot': axis_rotation(g), 'wiki': lab.get(qid, {}).get('wiki')}, 2))
        elif cls in KRAJINY:
            name = jmeno(qid, P(f, 'NAME'), lab, 'krajiny')
            if not name:
                continue
            points.append(geojson_feature(label_point(g), {
                'vrstva': KRAJINY[cls], 'name': name, 'sr': P(f, 'SCALERANK'), 'minz': P(f, 'MIN_LABEL'),
                'wiki': lab.get(qid, {}).get('wiki')}, 2))

    for f in zdroj('ne_10m_geography_regions_points'):
        cls = P(f, 'FEATURECLA')
        if cls not in ('waterfall', 'pole', 'cape', 'island'):
            continue
        qid = P(f, 'WIKIDATAID')
        name = jmeno(qid, P(f, 'NAME'), lab, 'krajiny')
        if not name:
            continue
        vr = {'waterfall': 'vodopad', 'pole': 'pol', 'cape': 'mys', 'island': 'ostrov'}[cls]
        points.append(geojson_feature(shape(f['geometry']), {
            'vrstva': vr, 'name': name, 'sr': P(f, 'SCALERANK'), 'minz': P(f, 'MIN_ZOOM'),
            'wiki': lab.get(qid, {}).get('wiki')}, 3))

    for f in zdroj('ne_10m_geography_regions_elevation_points'):
        cls = P(f, 'FEATURECLA')
        if cls not in ('mountain', 'depression'):
            continue
        qid = P(f, 'WIKIDATAID')
        name = jmeno(qid, P(f, 'NAME'), lab, 'vrcholy')
        if not name:
            continue
        elev = P(f, 'ELEVATION')
        points.append(geojson_feature(shape(f['geometry']), {
            'vrstva': 'vrchol' if cls == 'mountain' else 'proluka', 'name': name,
            'vyska': int(elev) if elev is not None else None, 'sr': P(f, 'SCALERANK'),
            'minz': P(f, 'MIN_ZOOM'), 'wiki': lab.get(qid, {}).get('wiki')}, 3))
    return points, ranges


# --------------------------------------------------------------------------- vlajky
def build_vlajky(info):
    """Zmenšené vlajky ze složky s tiskovými podklady (pokud je k dispozici)."""
    from PIL import Image
    flags = Path(sys.argv[sys.argv.index('--vlajky') + 1]) if '--vlajky' in sys.argv else None
    if not flags or not flags.exists():
        print('Vlajky: přeskakuji (použij --vlajky <složka s PNG vlajkami>)')
        return
    out = OUT / 'vlajky'
    out.mkdir(parents=True, exist_ok=True)
    n = 0
    for code in sorted({v['iso2'] for v in info.values() if v['iso2']}):
        src = flags / f'{code}.png'
        if not src.exists():
            continue
        im = Image.open(src).convert('RGB')
        im.thumbnail((240, 160), Image.LANCZOS)
        im.save(out / f'{code}.png', optimize=True)
        n += 1
    print(f'Vlajky: {n} souborů')


def main():
    prehled = '--prehled' in sys.argv
    countries = staty_geometrie()
    qids = {P(f, 'WIKIDATAID') for f in countries}
    for name in ('ne_10m_populated_places', 'ne_10m_rivers_lake_centerlines_scale_rank', 'ne_10m_rivers_europe',
                 'ne_10m_lakes', 'ne_10m_lakes_europe', 'ne_10m_geography_regions_polys',
                 'ne_10m_geography_regions_points', 'ne_10m_geography_regions_elevation_points',
                 'ne_10m_geography_marine_polys'):
        for f in zdroj(name):
            if name == 'ne_10m_populated_places':
                cls = P(f, 'FEATURECLA')
                if cls not in CAPITAL_CLASSES and (P(f, 'POP_MAX') or 0) < 1_200_000:
                    continue
            qids.add(P(f, 'WIKIDATAID'))
    qids.discard(None)
    qids.discard('')
    print(f'Wikidata: {len(qids)} položek', flush=True)
    wikidata.labels(qids, TOOLS / 'wikidata_cs.json')
    lab = wikidata.fill_mul(TOOLS / 'wikidata_cs.json')
    fakta = wikidata.country_facts({P(f, 'WIKIDATAID') for f in countries}, TOOLS / 'wikidata_staty.json')

    polys, polys_lo, labels, info = build_staty(lab, fakta, prehled)
    mesta = build_mesta(lab, info, prehled)
    if prehled:
        return
    reky = build_reky(lab)
    jezera, jezera_popisky = build_jezera(lab)
    priroda, pohori = build_priroda(lab)

    print('Zapisuji data/…', flush=True)
    write('staty.json', polys)
    write('staty_hruby.json', polys_lo)
    write('staty_popisky.json', labels)
    write('mesta.json', mesta)
    # Hlavní toky a velká jezera hned, podrobnosti až po přiblížení (viz assets/app.js).
    write('reky.json', [f for f in reky if f['properties']['sr'] <= 6])
    write('reky_vse.json', reky)
    write_rivers_index(reky)
    write('jezera.json', [f for f in jezera if f['properties']['sr'] <= 5])
    write('jezera_vse.json', jezera)
    write('pohori.json', pohori)
    write('priroda_popisky.json', jezera_popisky + priroda)
    (OUT / 'staty_info.json').write_text(json.dumps(info, ensure_ascii=False, separators=(',', ':')))
    print(f"  staty_info.json: {(OUT / 'staty_info.json').stat().st_size / 1e6:.2f} MB")
    build_vlajky(info)


if __name__ == '__main__':
    main()
