#!/usr/bin/env python3
"""Sestaví datové vrstvy glóbu do složky data/.

Zdroje
  * Natural Earth 1 : 10 mil. (public domain) – státy, města, řeky, jezera,
    pohoří, vrcholy, moře a oceány, ostrovy, pouště.
  * Wikidata (CC0) – české názvy, odkaz na českou Wikipedii, rozloha států
    a počet obyvatel tam, kde chybí údaj Světové banky.
  * Světová banka (CC BY 4.0) – počet obyvatel samostatných států za nejnovější rok
    (tools/zdroje/obyvatele_roky.json z tools/build_obyvatele_roky.py).
  * tools/nazvy_opravy.json – ruční opravy a doplnění českých názvů.

Spuštění (z kořene repozitáře):
    python3 tools/build_data.py            # sestaví data
    python3 tools/build_data.py --prehled  # vypíše názvy ke kontrole

Potřebné balíčky: shapely>=2.1, pillow (viz tools/requirements.txt).
"""
import hashlib
import json
from datetime import datetime
from zoneinfo import ZoneInfo
import math
import re
import sys
import urllib.parse
import urllib.request
from collections import defaultdict
from pathlib import Path

import shapely
from pyproj import Geod
from shapely.geometry import shape, mapping, Point, MultiLineString, Polygon, MultiPolygon
from shapely.ops import linemerge, polylabel, unary_union

sys.path.insert(0, str(Path(__file__).resolve().parent))
import hory_vystupy  # noqa: E402
import priroda_opravy  # noqa: E402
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
    'ne_10m_geography_regions_elevation_points', 'ne_10m_geography_marine_polys', 'ne_10m_time_zones',
]
ZONE_TAB = Path('/usr/share/zoneinfo/zone.tab')  # časová pásma podle států (tzdata, public domain)
GEOD = Geod(ellps='WGS84')
OPRAVY = json.loads((TOOLS / 'nazvy_opravy.json').read_text()) if (TOOLS / 'nazvy_opravy.json').exists() else {}


def obyvatele_sb():
    """Počet obyvatel podle Světové banky (SP.POP.TOTL, CC BY 4.0) za nejnovější rok – klíčem je kód ISO3 i ISO2.
    Soubor stahuje tools/build_obyvatele_roky.py; bez něj zůstanou údaje z Wikidat."""
    zdroj = TOOLS / 'zdroje' / 'obyvatele_roky.json'
    if not zdroj.exists():
        return {}
    rows = json.loads(zdroj.read_text())[1]
    posledni = max(int(r['date']) for r in rows if r['value'] is not None)
    vysl = {}
    for r in rows:
        if int(r['date']) == posledni and r['value'] is not None:
            for k in (r['countryiso3code'], r['country']['id']):
                if k:
                    vysl.setdefault(k.upper(), (r['value'], r['date']))
    return vysl


OBYVATELE_SB = obyvatele_sb()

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
# Pro sousedy: technické celky se počítají ke státu, kterému patří.
SOUSED_ALIAS = {'SOL': 'SOM', 'CYN': 'CYP', 'KAB': 'KAZ', 'CNM': 'CYP', 'ESB': 'CYP', 'WSB': 'CYP', 'USG': 'CUB'}

# Anglické zeměpisné výrazy, které ve Wikidatech zůstaly i v „českých“ názvech (Cree Lake → jezero Cree).
# Hory s „Mount …“ a „… Peak“ zůstávají – tak se píšou i v češtině (Mount Everest).
TVARY = [
    (r'^Lake (.+)$', r'jezero \1', {'jezero'}),
    (r'^(.+) Lake$', r'jezero \1', {'jezero'}),
    (r'^(.+) River$', r'\1', {'reka'}),
    (r'^Bay of (.+)$', r'záliv \1', {'more'}),
    (r'^(.+) Bay$', r'záliv \1', {'more', 'jezero'}),
    (r'^(.+) (?:Sound|Strait)$', r'průliv \1', {'more'}),
    (r'^(.+) Islands$', r'ostrovy \1', {'ostrov'}),
    (r'^(.+) Island$', r'ostrov \1', {'ostrov'}),
    (r'^(?:Cape|Point) (.+)$', r'mys \1', {'mys'}),
    (r'^(.+) (?:Mountains|Range)$', r'pohoří \1', {'pohori'}),
    (r'^(.+) Plateau$', r'plošina \1', {'krajina'}),
    (r'^(.+) Desert$', r'poušť \1', {'poust'}),
    (r'^Delta (.+)$', r'delta \1', {'krajina'}),
]


def cesky_tvar(name, vrstva, wiki=None):
    """Ruční oprava podle výsledného názvu, jinak pravidla TVARY. Vrací (název, článek)."""
    if not name:
        return name, wiki
    o = OPRAVY.get('nazvy', {}).get(name)
    if isinstance(o, dict):
        return o.get('name', name), o.get('wiki', wiki)
    if o:
        return o, wiki
    for vzor, nahrada, vrstvy in TVARY:
        if vrstva in vrstvy and re.match(vzor, name):
            return re.sub(vzor, nahrada, name), wiki
    return name, wiki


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


def commons_url(soubor, mp3=False):
    """Přímý odkaz na soubor z Wikimedia Commons (u zvuku i převod do MP3 pro Safari)."""
    fn = soubor.replace(' ', '_')
    h = hashlib.md5(fn.encode()).hexdigest()
    q = urllib.parse.quote(fn)
    if mp3 and not fn.lower().endswith('.mp3'):
        return f'https://upload.wikimedia.org/wikipedia/commons/transcoded/{h[0]}/{h[:2]}/{q}/{q}.mp3'
    return f'https://upload.wikimedia.org/wikipedia/commons/{h[0]}/{h[:2]}/{q}'


def male_pismeno(s):
    """„Islandská koruna“ → „islandská koruna“, „Komorština“ → „komorština“ (názvy jazyků a měn)."""
    if s and len(s) > 1 and s[1].islower() and re.search(r'(ština|čtina|ský|cký|ská|cká|ské|cké)$', s.split()[0]):
        return s[0].lower() + s[1:]
    return s


def velke_pismeno(s):
    return s[0].upper() + s[1:] if s else s


def hymna(h):
    if not h or not h.get('soubor'):
        return {'nazev': velke_pismeno(h['nazev'])} if h and h.get('nazev') else None
    q = urllib.parse.quote(h['soubor'].replace(' ', '_'))
    return {'nazev': velke_pismeno(h.get('nazev')), 'ogg': commons_url(h['soubor']), 'mp3': commons_url(h['soubor'], True),
            'stranka': f'https://commons.wikimedia.org/wiki/File:{q}'}


def build_staty(lab, fakta, extra, prehled=False):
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
        # Samostatné státy mají počet obyvatel ze stejného zdroje a roku (Světová banka). Wikidata míchala odhady
        # z let 2005–2026, takže třeba Čína vycházela lidnatější než Indie a pořadí v kvízech nesedělo.
        sb = OBYVATELE_SB.get(a3) or OBYVATELE_SB.get((iso2 or '').upper())
        obyv_sb = bool(sb) and P(f, 'SOVEREIGNT') == P(f, 'ADMIN') and P(f, 'TYPE') != 'Indeterminate' \
            and a3 not in BEZ_POPISKU and a3 not in NESTATY
        if obyv_sb:
            fa['obyvatel'], fa['rok'] = sb
        ex = extra.get(qid, {})
        info[a3] = {
            'name': name, 'en': P(f, 'NAME'), 'iso2': iso2, 'kont': kont,
            'wiki': OPRAVY.get('wiki_kod', {}).get(a3) or lab.get(qid, {}).get('wiki'),
            'qid': qid, 'typ': P(f, 'TYPE'), 'sov': sov,
            'atlas': ATLAS[kont] + ATLAS_NAVIC.get(a3, []) + (['08_Cesko'] if a3 == 'CZE' else []) + ['07_Cely_svet'],
            'obyvatel': fa.get('obyvatel'), 'rok': fa.get('rok'), 'rozloha': fa.get('rozloha'),
            'jazyky': [male_pismeno(j) for j in ex.get('jazyky') or []],
            'meny': [male_pismeno(m) for m in ex.get('meny') or []],
            'vrchol': ({**ex['vrchol'], 'nazev': velke_pismeno(ex['vrchol']['nazev'])}
                       if ex.get('vrchol') and ex['vrchol'].get('nazev') else None),
            'hymna': hymna(ex.get('hymna')),
            # Samostatný stát (pro kvíz): ne závislé území, ne sporné nebo neobydlené celky.
            'stat': (P(f, 'SOVEREIGNT') == P(f, 'ADMIN') and P(f, 'TYPE') != 'Indeterminate'
                     and a3 not in BEZ_POPISKU and a3 not in NESTATY),
            # Rámeček hlavní (největší) části státu – zámořská území by pohled zbytečně oddálila.
            'bbox': [round(v, 2) for v in max(polygon_parts(shape(f['geometry'])), key=lambda q: q.area).bounds],
            'mesta': [],
        }
        if obyv_sb:
            info[a3]['obyvSB'] = True
        info[a3].update(OPRAVY.get('fakta', {}).get(a3, {}))
        if prehled:
            print(f"  {a3:4} {P(f, 'TYPE')[:10]:10} {P(f, 'NAME')[:28]:28} -> {name:32} | {info[a3]['wiki']}")

    # Sousedé po souši – z nezjednodušených hranic (Natural Earth má společné hranice přesně stejné).
    a3s = [P(f, 'ADM0_A3') for f in countries]
    tree = shapely.STRtree(geoms)
    sousede = defaultdict(set)
    for i, g in enumerate(geoms):
        ja = SOUSED_ALIAS.get(a3s[i], a3s[i])
        for j in tree.query(g, predicate='intersects'):
            on = SOUSED_ALIAS.get(a3s[j], a3s[j])
            if on != ja and on in info and on not in BEZ_POPISKU:
                sousede[ja].add(on)
    for a3, v in info.items():
        v['sousede'] = sorted(sousede.get(a3, ()))
    return polys, polys_lo, labels, info, geoms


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
            a3x = OPRAVY.get('mesta_kod', {}).get(P(f, 'ADM0_A3'), P(f, 'ADM0_A3'))
            evropa = info.get(a3x, {}).get('kont') == 'evropa'
            # Velkoměsta celého světa a v Evropě i menší města (Krakov, Drážďany…).
            # Česká města mají vlastní podrobnou vrstvu (data/cesko_mesta.json).
            if a3x == 'CZE' or (pop < 1_000_000 and not (evropa and pop >= 150_000)):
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
                info[a3]['_bod'] = (P(f, 'LONGITUDE'), P(f, 'LATITUDE'))
            elif typ == 'hl2':
                info[a3]['mesta'].append(name)
            elif typ == 'reg':
                regional[a3].append(name)
        if prehled and typ != 'mesto':
            print(f"  {typ:4} {a3:4} {P(f, 'NAME')[:26]:26} -> {name}")
    # Města, která Natural Earth zatím nemá (Ciudad de la Paz – hlavní město Rovníkové Guineje od roku 2026).
    for m in OPRAVY.get('mesta_navic', []):
        feats.append(geojson_feature(Point(m['lon'], m['lat']), {
            'name': m['name'], 'typ': m['typ'], 'pop': m['pop'], 'rank': m['rank'], 'id': m['id'], 'wiki': m.get('wiki'),
        }, 4))
        if m['id'] in info and m['typ'] == 'hl':
            info[m['id']]['mesta'].insert(0, m['name'])
            info[m['id']]['_bod'] = (m['lon'], m['lat'])
        elif m['id'] in info and m['typ'] == 'hl2':
            info[m['id']]['mesta'].append(m['name'])
    for a3, names in regional.items():
        if not info[a3]['mesta']:
            info[a3]['mesta'] = names
    # Hlavní město státu, které Natural Earth vede u jiného kódu (např. Jeruzalém).
    for a3, data in OPRAVY.get('hlavni_mesta', {}).items():
        if a3 in info:
            info[a3]['mesta'] = data
    # Počty obyvatel podle OSN 2025 (tools/build_mesta_osn.py) místo starších čísel z Natural Earth.
    osn = TOOLS / 'mesta_osn2025.json'
    vytah = json.loads(osn.read_text()) if osn.exists() else {}
    # Dvě stejnojmenná města v jednom státě (Su-čou v An-chueji a v Ťiang-su) rozliší zeměpisná délka – jako v build_mesta_osn.py.
    pocet = defaultdict(int)
    for f in feats:
        pocet[f"{f['properties']['name']}|{f['properties']['id']}"] += 1
    for f in feats:
        p = f['properties']
        k = f"{p['name']}|{p['id']}"
        k = f"{k}|{f['geometry']['coordinates'][0]:.1f}" if pocet[k] > 1 else k
        if k in vytah:
            p['pop'] = vytah[k]
            p['osn'] = 1
    feats.sort(key=lambda x: ({'hl': 0, 'hl2': 1, 'reg': 2, 'mesto': 3}[x['properties']['typ']],
                              -x['properties']['pop']))
    for i, f in enumerate(feats):
        f['properties']['mid'] = i  # jednoznačné číslo (kvíz zvýrazňuje jednotlivá města)
    return feats


def casova_pasma_statu(info, countries):
    """Časové pásmo (IANA) každého státu podle tzdata: zóna nejblíž hlavnímu městu."""
    zony = defaultdict(list)
    for line in ZONE_TAB.read_text().splitlines():
        if line.startswith('#') or not line.strip():
            continue
        cc, coord, tz = line.split('\t')[:3]
        m = re.match(r'([+-]\d{2})(\d{2})(\d{2})?([+-]\d{3})(\d{2})(\d{2})?$', coord)
        lat = int(m[1]) + math.copysign(int(m[2]) / 60, int(m[1] + '1'))
        lon = int(m[4]) + math.copysign(int(m[5]) / 60, int(m[4] + '1'))
        zony[cc.lower()].append((tz, lon, lat))
    zony['xk'] = [('Europe/Belgrade', 21.17, 42.67)]
    stred = {P(f, 'ADM0_A3'): (P(f, 'LABEL_X'), P(f, 'LABEL_Y')) for f in countries}
    for a3, v in info.items():
        bod = v.pop('_bod', None) or stred.get(a3)
        kandidati = zony.get(v.get('iso2') or '', [])
        if not kandidati or not bod or bod[0] is None:
            v['tz'] = None
            continue
        v['tz'] = min(kandidati, key=lambda z: (z[1] - bod[0]) ** 2 + (z[2] - bod[1]) ** 2)[0]
        # Víc časů jen tam, kde se pásma státu opravdu liší (Německo má dvě zóny, ale stejný čas).
        posuny = {tuple(datetime(2026, mes, 15, 12, tzinfo=ZoneInfo(z[0])).utcoffset() for mes in (1, 7)) for z in kandidati}
        v['tz_vic'] = len(posuny) > 1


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
            name, _ = cesky_tvar(jmeno(qid, P(f, 'NAME'), lab, 'reky'), 'reka')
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
    for i, f in enumerate(feats):
        f['properties']['rid'] = i
    return feats


def write_rivers_index(reky, oblast):
    """Malý rejstřík řek pro vyhledávání a kvíz (název, střed, rámeček, oblasti)."""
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
        delka = sum(GEOD.geometry_length(g) for g in geoms) / 1000
        out.append({'name': name, 'wiki': wiki, 'sr': min(f['properties']['sr'] for f in fs),
                    'rids': [f['properties']['rid'] for f in fs], 'delka': round(delka),
                    'atlas': oblast([mid, longest.interpolate(0.15, normalized=True), longest.interpolate(0.85, normalized=True)]),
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
                name, wiki = cesky_tvar(name, 'jezero', lab.get(qid, {}).get('wiki'))
                points.append(geojson_feature(label_point(g), {
                    'vrstva': 'jezero', 'name': name, 'sr': sr, 'wiki': wiki}, 3))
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


def build_priroda(lab, cesko):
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
            name, wiki = cesky_tvar(jmeno(qid, P(f, 'NAME'), lab, 'pohori'), 'pohori', lab.get(qid, {}).get('wiki'))
            bod = label_point(g)
            # Pohoří v Česku mají po přiblížení vlastní podrobnou vrstvu (data/cesko_*.json).
            cz = 1 if cesko.contains(bod) else 0
            ranges.append(geojson_feature(g.simplify(0.02, preserve_topology=True), {
                'pid': len(ranges), 'sr': P(f, 'SCALERANK'), 'name': name, 'wiki': wiki, 'cz': cz}, 2))
            if name:
                points.append(geojson_feature(bod, {
                    'vrstva': 'pohori', 'name': name, 'sr': P(f, 'SCALERANK'), 'minz': P(f, 'MIN_LABEL'),
                    'rot': axis_rotation(g), 'wiki': wiki, 'cz': cz, 'pid': ranges[-1]['properties']['pid']}, 2))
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
    for p in points:
        pr = p['properties']
        if pr['vrstva'] != 'pohori':
            pr['name'], pr['wiki'] = cesky_tvar(pr['name'], pr['vrstva'], pr.get('wiki'))
    return points, ranges


def bez_vnitrozemi(features, vnitrek):
    """Odstraní části řek a jezer uvnitř Česka – tam jsou podrobná data z OpenStreetMap."""
    out = []
    for f in features:
        g = shape(f['geometry'])
        if g.intersects(vnitrek):
            g = g.difference(vnitrek)
            if g.is_empty or g.length == 0 and g.area == 0:
                continue
            f = geojson_feature(g, f['properties'], 3)
        out.append(f)
    return out


# --------------------------------------------------------------------------- živá Země
def build_casova_pasma():
    print('Časová pásma…', flush=True)
    feats, by_zone = [], defaultdict(list)
    for f in zdroj('ne_10m_time_zones'):
        zone = P(f, 'zone')
        if zone is None:
            continue
        g = shape(f['geometry'])
        if not g.is_valid:
            g = shapely.make_valid(g)
        g = g.simplify(0.04, preserve_topology=True)
        if g.is_empty:
            continue
        props = {'zone': zone, 'nazev': utc_nazev(zone), 'pruh': int(math.floor(zone)) % 2}
        feats.append(geojson_feature(g, props, 2))
        by_zone[zone].append(g)
    body = []
    for zone, gs in by_zone.items():
        nejvetsi = max((p for g in gs for p in polygon_parts(g)), key=lambda p: p.area)
        body.append(geojson_feature(label_point(nejvetsi), {'zone': zone, 'nazev': utc_nazev(zone)}, 2))
    return feats, body


def utc_nazev(zone):
    h_, m_ = divmod(round(abs(zone) * 60), 60)
    # Pomlčka místo znaku minus – ten v písmu mapy (Noto Sans, rozsahy glyfů v assets/fonts) není.
    return 'UTC' if zone == 0 else f"UTC{'+' if zone > 0 else '–'}{h_}" + (f':{m_:02d}' if m_ else '')


# --------------------------------------------------------------------------- UNESCO a zvířata
UNESCO_SEZNAMY = [
    'Seznam světového dědictví v Africe', 'Seznam světového dědictví v arabských státech',
    'Seznam světového dědictví v Asii, A–I', 'Seznam světového dědictví v Asii, J–V',
    'Seznam světového dědictví v Austrálii a Oceánii', 'Seznam světového dědictví v Evropě, A–Ch',
    'Seznam světového dědictví v Evropě, I–M', 'Seznam světového dědictví v Evropě, N–R',
    'Seznam světového dědictví v Evropě, Ř–V', 'Seznam světového dědictví v Latinské Americe a Karibiku, A–K',
    'Seznam světového dědictví v Latinské Americe a Karibiku, M–V', 'Seznam světového dědictví v Severní Americe',
]


def unesco_ceske_nazvy():
    """Číslo památky UNESCO → český název ze seznamů na české Wikipedii (výsledek se ukládá do
    tools/unesco_cs_wiki.json, takže další build funguje i bez sítě)."""
    cache = TOOLS / 'unesco_cs_wiki.json'
    if cache.exists():
        return json.loads(cache.read_text())

    def cisty(t):
        t = re.sub(r'\[\[(?:[^|\]]*\|)?([^\]]*)\]\]', r'\1', t)
        t = re.sub(r'<[^>]+>', '', t).replace("'''", '').replace("''", '').replace('&nbsp;', ' ')
        return re.sub(r'\s+', ' ', t).strip(' ,')
    nazvy = {}
    for titul in UNESCO_SEZNAMY:
        url = 'https://cs.wikipedia.org/w/index.php?action=raw&title=' + urllib.parse.quote(titul)
        req = urllib.request.Request(url, headers={'User-Agent': wikidata.UA})
        with urllib.request.urlopen(req, timeout=60) as r:
            text = r.read().decode('utf-8')
        for line in text.splitlines():
            m = re.search(r'whc\.unesco\.org/(?:en/)?list/(\d+)', line)
            b = re.search(r"'''(.+?)'''", line)
            if line.startswith('#') and m and b:
                nazvy.setdefault(m[1], cisty(b[1]))
    cache.write_text(json.dumps(dict(sorted(nazvy.items(), key=lambda x: int(x[0]))), ensure_ascii=False, indent=0))
    return nazvy


def build_unesco(lab, a3_podle_qid):
    print('Památky UNESCO…', flush=True)
    feats = []
    ceske = unesco_ceske_nazvy()
    opravy = OPRAVY.get('unesco', {})
    for qid, d in wikidata.unesco(TOOLS / 'wikidata_unesco.json').items():
        cislo = re.sub(r'\D+', '', str(d['unesco']))
        name = (opravy.get(d.get('en')) or ceske.get(cislo) or d.get('cs')
                or (re.sub(r'\s*\([^)]*\)$', '', d['wiki']) if d.get('wiki') else None) or d.get('en'))
        if not name:
            continue
        name = velke_pismeno(name.replace('\xa0', ' '))
        feats.append(geojson_feature(Point(*d['bod']), {
            'id': d['unesco'], 'name': name,
            'cesky': 1 if (opravy.get(d.get('en')) or ceske.get(cislo) or d.get('cs') or d.get('wiki')) else 0,
            'wiki': d.get('wiki') or OPRAVY.get('unesco_wiki', {}).get(d.get('en')), 'foto': d.get('foto'),  # foto: soubor na Wikimedia Commons
            'stat': a3_podle_qid.get(d.get('stat')),
        }, 4))
    feats.sort(key=lambda f: (-f['properties']['cesky'], f['properties']['name']))
    return feats


def build_rekordy():
    print('Rekordy…', flush=True)
    feats = []
    for i, r in enumerate(json.loads((TOOLS / 'rekordy.json').read_text())['rekordy']):
        props = {k: v for k, v in r.items() if k != 'bod'}
        props['rid'] = i
        feats.append(geojson_feature(Point(*r['bod']), props, 3))
    return feats


# Přírodní krajiny (biomy) z Ecoregions 2017 © RESOLVE (CC BY 4.0), sjednocené do školních kategorií.
BIOMY = {
    1: ('Tropický deštný les', '#1f8a4c', 'Tropický deštný les', 'Hustý les kolem rovníku, kde je celý rok teplo a hodně prší. Žije tu víc druhů zvířat a rostlin než kdekoli jinde.'),
    2: ('Suchý tropický les', '#86b04a', 'Tropický střídavě vlhký les', 'Tropický les, který v období sucha shazuje listí, aby ušetřil vodu.'),
    3: ('Tropický jehličnatý les', '#4f9a6a', 'Jehličnatý les', 'Borovicové a jiné jehličnaté lesy v teplých krajích, hlavně v Mexiku a Střední Americe.'),
    4: ('Listnatý a smíšený les', '#5fbf6e', 'Listnatý les', 'Lesy s duby, buky a javory, které na podzim barví a shazují listí. Takové lesy rostou i v Česku.'),
    5: ('Jehličnatý les mírného pásu', '#2f7d5b', 'Jehličnatý les', 'Lesy smrků, jedlí a borovic – třeba v horách nebo na západě Ameriky, kde rostou obří sekvoje.'),
    6: ('Tajga', '#2b6656', 'Tajga', 'Nekonečné jehličnaté lesy na severu Evropy, Asie a Ameriky. Zimy jsou tu dlouhé a mrazivé.'),
    7: ('Savana', '#d8c35a', 'Savana', 'Travnatá krajina s osamělými stromy, kde se střídá období dešťů a sucha. Domov lvů, zeber a žiraf.'),
    8: ('Step a prérie', '#e6d690', 'Step', 'Rovné travnaté pláně skoro bez stromů. V Americe se jim říká prérie, v Asii stepi.'),
    9: ('Zaplavované travnaté oblasti', '#7cc8d0', 'Mokřad', 'Krajina, kterou část roku zaplavuje voda – třeba Pantanal v Brazílii nebo delta Okavanga.'),
    10: ('Horské louky a pastviny', '#b8a27c', None, 'Louky vysoko v horách nad hranicí lesa, kde je chladno a fouká vítr.'),
    11: ('Tundra', '#a9c9c2', 'Tundra', 'Krajina na dalekém severu, kde je půda většinu roku zmrzlá. Rostou tu jen mechy, lišejníky a nízké keříky.'),
    12: ('Středomořská krajina', '#c9a15a', 'Tvrdolistý les', 'Teplá suchá léta a mírné deštivé zimy. Rostou tu olivovníky, vinná réva a tvrdolisté keře.'),
    13: ('Poušť a polopoušť', '#f1d59e', 'Poušť', 'Místa, kde skoro neprší. Bývají písečná, kamenitá i ledová.'),
    14: ('Mangrovy', '#3f8f80', 'Mangrovy', 'Lesy stromů, které rostou ve slané vodě na pobřeží tropických moří.'),
    15: ('Led a skály', '#eef3f7', 'Ledovec', 'Krajina pokrytá věčným ledem a sněhem, kde skoro nic neroste.'),
}


def build_biomy():
    import shapefile  # pyshp
    print('Přírodní krajiny (biomy)…', flush=True)
    shp = SRC / 'biomy' / 'Ecoregions2017.shp'
    if not shp.exists():
        print('  přeskakuji – chybí tools/zdroje/biomy/Ecoregions2017.shp (https://storage.googleapis.com/teow2016/Ecoregions2017.zip)')
        return None, None
    # Sloučení stovek ekoregionů je pomalé – výsledek se ukládá do tools/zdroje/biomy/sloucene.json.
    cache = SRC / 'biomy' / 'sloucene.json'
    if cache.exists():
        sloucene = {int(k): shape(v) for k, v in json.loads(cache.read_text()).items()}
    else:
        r = shapefile.Reader(str(shp), encoding='latin-1')
        skupiny = defaultdict(list)
        for sr in r.iterShapeRecords():
            rec = sr.record
            bid = 15 if rec['BIOME_NAME'] in ('N/A', 'Rock and Ice') else int(rec['BIOME_NUM'] or 0)
            if bid not in BIOMY:
                continue
            g = shape(sr.shape.__geo_interface__)
            if not g.is_valid:
                g = shapely.make_valid(g)
            g = g.simplify(0.03, preserve_topology=True)
            if not g.is_empty:
                skupiny[bid].append(g)
        sloucene = {bid: unary_union(gs).simplify(0.04, preserve_topology=True) for bid, gs in skupiny.items()}
        cache.write_text(json.dumps({str(k): mapping(v) for k, v in sloucene.items()}))
    feats, body = [], []
    for bid, u in sorted(sloucene.items()):
        nazev, barva, wiki, popis = BIOMY[bid]
        u = u.simplify(0.12, preserve_topology=True)
        # Tisíce drobných děr (mezery mezi ekoregiony) by mapu při vykreslování zahltily – na glóbu nejsou vidět.
        casti = []
        for q in polygon_parts(u):
            if q.area < 1.0:
                continue
            q = Polygon(q.exterior, [i for i in q.interiors if Polygon(i).area >= 2.0])
            casti.extend(polygon_parts(shapely.make_valid(q)))
        if not casti:
            continue
        g = MultiPolygon(casti) if len(casti) > 1 else casti[0]
        feats.append(geojson_feature(g, {'bid': bid, 'nazev': nazev, 'barva': barva, 'wiki': wiki, 'popis': popis}, 2))
        for q in sorted(casti, key=lambda q: -q.area)[:5]:
            body.append(geojson_feature(label_point(q), {'bid': bid, 'nazev': nazev}, 2))
    return feats, body


def build_zvirata():
    print('Zvířata…', flush=True)
    feats = []
    for i, z in enumerate(json.loads((TOOLS / 'zvirata.json').read_text())['zvirata']):
        for lon, lat in z['kde']:
            feats.append(geojson_feature(Point(lon, lat), {
                'zid': i, 'name': z['name'], 'ikona': z['ikona'], 'wiki': z.get('wiki') or z['name'],
                'zije': z['zije'], 'biom': z.get('biom')}, 3))
    return feats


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
                if cls not in CAPITAL_CLASSES and (P(f, 'POP_MAX') or 0) < 150_000:
                    continue
            qids.add(P(f, 'WIKIDATAID'))
    qids.discard(None)
    qids.discard('')
    print(f'Wikidata: {len(qids)} položek', flush=True)
    wikidata.labels(qids, TOOLS / 'wikidata_cs.json')
    lab = wikidata.fill_mul(TOOLS / 'wikidata_cs.json')
    qids_staty = {P(f, 'WIKIDATAID') for f in countries}
    fakta = wikidata.country_facts(qids_staty, TOOLS / 'wikidata_staty.json')
    extra = wikidata.country_extra(qids_staty, TOOLS / 'wikidata_staty_navic.json')

    polys, polys_lo, labels, info, geoms = build_staty(lab, fakta, extra, prehled)
    mesta = build_mesta(lab, info, prehled)
    casova_pasma_statu(info, countries)
    if prehled:
        return
    a3s = [P(f, 'ADM0_A3') for f in countries]
    tree = shapely.STRtree(geoms)

    def oblast(body):
        """Oblasti atlasu (složky map) podle státu, ve kterém body leží (nebo k němuž mají nejblíž)."""
        out = []
        for b in body:
            hit = [j for j in tree.query(b, predicate='intersects')] or [tree.nearest(b)]
            for j in hit:
                for sl in info.get(a3s[j], {}).get('atlas', []):
                    if sl not in out and sl != '07_Cely_svet':
                        out.append(sl)
        return out

    cesko = next(g for f, g in zip(countries, geoms) if P(f, 'ADM0_A3') == 'CZE')
    vnitrek = cesko.buffer(-0.02)
    reky = build_reky(lab)
    jezera, jezera_popisky = build_jezera(lab)
    priroda, pohori = build_priroda(lab, cesko)
    for f in pohori:
        p = f['properties']
        p['atlas'] = oblast([label_point(shape(f['geometry']))])
    for f in priroda:
        if f['properties']['vrstva'] in ('more', 'ocean'):
            f['properties']['atlas'] = oblast([shape(f['geometry'])])
    # Ověřené polohy a výšky hor, chybná jména a odkazy (priroda_opravy.json), první výstupy na slavné hory (G031).
    popisky = jezera_popisky + priroda
    for chyba in priroda_opravy.oprav_popisky(popisky, pohori, priroda_opravy.natoceni):
        print('  oprava nenašla popisek:', chyba)
    hory_vystupy.dopln(popisky)
    priroda_opravy.oprav_staty(info)
    pasma, pasma_body = build_casova_pasma()
    unesco = build_unesco(lab, {P(f, 'WIKIDATAID'): P(f, 'ADM0_A3') for f in countries})
    zvirata = build_zvirata()
    rekordy = build_rekordy()
    biomy, biomy_body = build_biomy()

    print('Zapisuji data/…', flush=True)
    write('staty.json', polys)
    write('staty_hruby.json', polys_lo)
    write('staty_popisky.json', labels)
    write('mesta.json', mesta)
    # Hlavní toky a velká jezera hned, podrobnosti až po přiblížení (viz assets/app.js).
    write('reky.json', [f for f in reky if f['properties']['sr'] <= 6])
    write('reky_vse.json', bez_vnitrozemi(reky, vnitrek))
    write_rivers_index(reky, oblast)
    write('jezera.json', [f for f in jezera if f['properties']['sr'] <= 5])
    write('jezera_vse.json', bez_vnitrozemi(jezera, vnitrek))
    write('pohori.json', pohori)
    write('priroda_popisky.json', popisky)
    write('casova_pasma.json', pasma)
    write('casova_pasma_popisky.json', pasma_body)
    write('unesco.json', unesco)
    write('zvirata.json', zvirata)
    write('rekordy.json', rekordy)
    if biomy:
        write('biomy.json', biomy)
        write('biomy_body.json', biomy_body)
    (OUT / 'staty_info.json').write_text(json.dumps(info, ensure_ascii=False, separators=(',', ':')))
    print(f"  staty_info.json: {(OUT / 'staty_info.json').stat().st_size / 1e6:.2f} MB")
    build_vlajky(info)


if __name__ == '__main__':
    main()
