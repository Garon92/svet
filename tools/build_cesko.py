#!/usr/bin/env python3
"""Podrobná data o Česku pro glóbus, kvíz a tiskové mapy (data/cesko_*.json).

Zdroje
  * OpenStreetMap přes Overpass API – kraje, řeky, vodní nádrže, pohoří (geomorfologické
    celky), národní parky a CHKO, vrcholy a města. © přispěvatelé OpenStreetMap, licence ODbL:
    data/cesko_*.json jsou z OpenStreetMap odvozená, proto jsou také pod ODbL.
  * Wikidata (CC0) – počet obyvatel, rozloha, délka řek, kam se vlévají, odkazy na českou Wikipedii.

Stažená surová data se ukládají do tools/zdroje/cesko/ (nejsou v gitu), další spuštění
už síť nepotřebuje. Spuštění z kořene repozitáře:
    python3 tools/build_cesko.py
"""
import json
import math
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from collections import defaultdict
from pathlib import Path

import shapely
from pyproj import Geod
from shapely.geometry import LineString, MultiLineString, Point, shape
from shapely.ops import linemerge, polygonize, unary_union

sys.path.insert(0, str(Path(__file__).resolve().parent))
import wikidata  # noqa: E402
from build_data import axis_rotation, geojson_feature, label_point, polygon_parts  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
TOOLS = ROOT / 'tools'
SRC = TOOLS / 'zdroje' / 'cesko'
OUT = ROOT / 'data'
OVERPASS = 'https://overpass-api.de/api/interpreter'
CESKO = 3600051684          # oblast Overpassu pro relaci 51684 (Česko)
GEOD = Geod(ellps='WGS84')

KRAJSKA_MESTA = {
    'CZ-10': 'Praha', 'CZ-20': 'Praha', 'CZ-31': 'České Budějovice', 'CZ-32': 'Plzeň', 'CZ-41': 'Karlovy Vary',
    'CZ-42': 'Ústí nad Labem', 'CZ-51': 'Liberec', 'CZ-52': 'Hradec Králové', 'CZ-53': 'Pardubice',
    'CZ-63': 'Jihlava', 'CZ-64': 'Brno', 'CZ-71': 'Olomouc', 'CZ-72': 'Zlín', 'CZ-80': 'Ostrava',
}
# Řeky: (název v OSM, důležitost 1–3). 1 = hlavní toky, 3 = menší řeky jen po přiblížení.
REKY = {
    'Labe': 1, 'Vltava': 1, 'Morava': 1, 'Odra': 1, 'Dyje': 1, 'Ohře': 1,
    'Berounka': 2, 'Sázava': 2, 'Lužnice': 2, 'Otava': 2, 'Jizera': 2, 'Svratka': 2, 'Jihlava': 2,
    'Bečva': 2, 'Opava': 2, 'Ostravice': 2, 'Olše': 2, 'Svitava': 2, 'Orlice': 2, 'Divoká Orlice': 2,
    'Tichá Orlice': 2, 'Chrudimka': 2, 'Mže': 2, 'Radbuza': 2, 'Malše': 2, 'Ploučnice': 2,
    'Lužická Nisa': 2, 'Oslava': 2, 'Moravice': 2, 'Úhlava': 2, 'Želivka': 2, 'Cidlina': 2,
    'Metuje': 2, 'Úpa': 2, 'Blanice': 3, 'Bílina': 3, 'Doubrava': 3, 'Střela': 3, 'Úslava': 3,
    'Teplá': 3, 'Svatava': 3, 'Loučná': 3, 'Smědá': 3, 'Jevišovka': 3, 'Rokytná': 3, 'Litava': 3,
    'Desná': 3, 'Moravská Sázava': 3, 'Dřevnice': 3, 'Morávka': 3, 'Lubina': 3, 'Kamenice': 3,
    'Mrlina': 3, 'Rolava': 3, 'Romže': 3, 'Haná': 3, 'Oskava': 3, 'Bystřice': 3, 'Nežárka': 3,
}
# Pohoří: zobrazený název → (celky z OSM, které ho tvoří, důležitost, 'hlavni' / 'cast').
POHORI = {
    'Krkonoše': (['Krkonoše'], 1, 'hlavni'),
    'Šumava': (['Šumava'], 1, 'hlavni'),
    'Krušné hory': (['Krušné hory'], 1, 'hlavni'),
    'Hrubý Jeseník': (['Hrubý Jeseník'], 1, 'hlavni'),
    'Moravskoslezské Beskydy': (['Moravskoslezské Beskydy'], 1, 'hlavni'),
    'Českomoravská vrchovina': (['Křemešnická vrchovina', 'Hornosázavská pahorkatina', 'Železné hory',
                                 'Hornosvratecká vrchovina', 'Křižanovská vrchovina', 'Javořická vrchovina',
                                 'Jevišovická pahorkatina'], 1, 'hlavni'),
    'Jizerské hory': (['Jizerské hory'], 2, 'hlavni'),
    'Lužické hory': (['Lužické hory'], 2, 'hlavni'),
    'Orlické hory': (['Orlické hory'], 2, 'hlavni'),
    'Nízký Jeseník': (['Nízký Jeseník'], 2, 'hlavni'),
    'Králický Sněžník': (['Králický Sněžník'], 2, 'hlavni'),
    'Javorníky': (['Javorníky'], 2, 'hlavni'),
    'Bílé Karpaty': (['Bílé Karpaty'], 2, 'hlavni'),
    'Chřiby': (['Chřiby'], 2, 'hlavni'),
    'Drahanská vrchovina': (['Drahanská vrchovina'], 2, 'hlavni'),
    'Brdy': (['Brdská vrchovina'], 2, 'hlavni'),
    'Novohradské hory': (['Novohradské hory'], 2, 'hlavni'),
    'Český les': (['Český les'], 2, 'hlavni'),
    'Slavkovský les': (['Slavkovský les'], 2, 'hlavni'),
    'Doupovské hory': (['Doupovské hory'], 2, 'hlavni'),
    'České středohoří': (['České středohoří'], 2, 'hlavni'),
    'Rychlebské hory': (['Rychlebské hory'], 3, 'hlavni'),
    'Vsetínské vrchy': (['Vsetínské vrchy'], 3, 'hlavni'),
    'Hostýnské vrchy': (['Hostýnské vrchy'], 3, 'hlavni'),
    'Ždánický les': (['Ždánický les'], 3, 'hlavni'),
    'Smrčiny': (['Smrčiny'], 3, 'hlavni'),
    'Broumovská vrchovina': (['Broumovská vrchovina'], 3, 'hlavni'),
    'Křivoklátská vrchovina': (['Křivoklátská vrchovina'], 3, 'hlavni'),
    'Žďárské vrchy': (['Žďárské vrchy'], 3, 'cast'),
    'Železné hory': (['Železné hory'], 3, 'cast'),
    'Jihlavské vrchy': (['Jihlavské vrchy'], 3, 'cast'),
}
# Vrcholy: název, výška a přibližná poloha (podle ní se vybere ten správný bod z OSM).
VRCHOLY = [
    ('Sněžka', 1603, 15.74, 50.736), ('Luční hora', 1555, 15.68, 50.73), ('Praděd', 1491, 17.23, 50.083),
    ('Králický Sněžník', 1424, 16.85, 50.207), ('Plechý', 1378, 13.85, 48.78), ('Boubín', 1362, 13.82, 48.99),
    ('Lysá hora', 1323, 18.45, 49.546), ('Smrk', 1276, 18.36, 49.50), ('Klínovec', 1244, 12.97, 50.396),
    ('Radhošť', 1129, 18.22, 49.49), ('Smrk', 1124, 15.27, 50.886), ('Velká Deštná', 1115, 16.37, 50.30),
    ('Kleť', 1084, 14.28, 48.86), ('Čerchov', 1042, 12.78, 49.385), ('Ještěd', 1012, 14.985, 50.733),
    ('Velká Javořina', 970, 17.68, 48.857), ('Tok', 865, 13.92, 49.71), ('Javořice', 837, 15.33, 49.22),
    ('Milešovka', 837, 13.93, 50.555), ('Devět skal', 836, 16.03, 49.66), ('Říp', 456, 14.29, 50.387),
]
# Doplnění údajů, které u některých řek ve Wikidatech chybí (délka celého toku v km, kam se vlévá).
REKY_FAKTA = {
    'Labe': (1094, 'Severní moře'), 'Dyje': (306, 'Morava'), 'Lužnice': (208, 'Vltava'), 'Lužická Nisa': (252, 'Odra'),
    'Opava': (None, 'Odra'), 'Olše': (None, 'Odra'), 'Divoká Orlice': (None, 'Orlice'), 'Smědá': (None, 'Lužická Nisa'),
    'Svatava': (None, 'Ohře'),
}
# Nejvyšší vrchol pohoří (jméno a výška kvůli dvěma různým Smrkům).
VRCHOL_POHORI = {
    'Krkonoše': ('Sněžka', 1603), 'Šumava': ('Plechý', 1378), 'Krušné hory': ('Klínovec', 1244),
    'Hrubý Jeseník': ('Praděd', 1491), 'Moravskoslezské Beskydy': ('Lysá hora', 1323), 'Českomoravská vrchovina': ('Javořice', 837),
    'Jizerské hory': ('Smrk', 1124), 'Orlické hory': ('Velká Deštná', 1115), 'Králický Sněžník': ('Králický Sněžník', 1424),
    'Brdy': ('Tok', 865), 'Český les': ('Čerchov', 1042), 'České středohoří': ('Milešovka', 837),
    'Žďárské vrchy': ('Devět skal', 836), 'Jihlavské vrchy': ('Javořice', 837), 'Bílé Karpaty': ('Velká Javořina', 970),
}
# Pohoří přes hranici, jehož nejvyšší vrchol leží v sousední zemi (karta pak neříká, že je nejvyšší celé pohoří).
VRCHOL_ZA_HRANICI = {
    'Šumava': 'celé Šumavy Velký Javor (1456 m) v Německu',
    'Jizerské hory': 'celých Jizerských hor Wysoka Kopa (1126 m) v Polsku',
}
# Nížiny a pánve – jen popisky (přibližný střed).
NIZINY = [
    ('Polabská nížina', 15.1, 50.15), ('Hornomoravský úval', 17.2, 49.45), ('Dolnomoravský úval', 17.1, 48.9),
    ('Dyjsko-svratecký úval', 16.55, 48.95), ('Třeboňská pánev', 14.77, 49.0), ('Českobudějovická pánev', 14.45, 49.06),
    ('Ostravská pánev', 18.3, 49.83), ('Mostecká pánev', 13.6, 50.5), ('Chebská pánev', 12.4, 50.08),
]


# --------------------------------------------------------------------------- stahování
def overpass(nazev, dotaz):
    path = SRC / f'{nazev}.json'
    if path.exists():
        return json.loads(path.read_text())['elements']
    SRC.mkdir(parents=True, exist_ok=True)
    print(f'  Overpass: {nazev}…', flush=True)
    body = urllib.parse.urlencode({'data': dotaz}).encode()
    for pokus in range(5):
        try:
            req = urllib.request.Request(OVERPASS, data=body, headers={'User-Agent': wikidata.UA})
            with urllib.request.urlopen(req, timeout=900) as r:
                data = json.loads(r.read())
            break
        except (urllib.error.HTTPError, urllib.error.URLError, TimeoutError) as e:
            if pokus == 4:
                raise
            print(f'  ! {e} – zkusím znovu', flush=True)
            time.sleep(30 * (pokus + 1))
    path.write_text(json.dumps(data, ensure_ascii=False))
    return data['elements']


def body_cesty(el):
    return [(p['lon'], p['lat']) for p in el['geometry']]


def plocha(el):
    """Plocha z uzavřené cesty nebo z relace (outer/inner)."""
    if el['type'] == 'way':
        pts = body_cesty(el)
        if len(pts) < 4 or pts[0] != pts[-1]:
            return None
        return shapely.make_valid(shapely.Polygon(pts))
    outer, inner = [], []
    for m in el.get('members', []):
        if m['type'] == 'way' and m.get('geometry'):
            (inner if m.get('role') == 'inner' else outer).append(LineString([(p['lon'], p['lat']) for p in m['geometry']]))
    if not outer:
        return None
    o = unary_union(list(polygonize(unary_union(outer))))
    if inner:
        o = o.difference(unary_union(list(polygonize(unary_union(inner)))))
    return shapely.make_valid(o) if not o.is_empty else None


def plocha_km2(g):
    return abs(GEOD.geometry_area_perimeter(g)[0]) / 1e6


def zapis(nazev, features):
    path = OUT / nazev
    path.write_text(json.dumps({'type': 'FeatureCollection', 'features': features}, ensure_ascii=False, separators=(',', ':')))
    print(f'  {nazev}: {len(features)} prvků, {path.stat().st_size / 1e3:.0f} kB', flush=True)


def vybrat_plochy(g):
    """Jen plochy (GeometryCollection z make_valid může obsahovat i čáry)."""
    parts = list(polygon_parts(g))
    return shapely.MultiPolygon(parts) if len(parts) > 1 else (parts[0] if parts else None)


def rotace_osy(line):
    """Natočení popisku podél osy pohoří (stupně po směru hodinek, jako u popisků pohoří světa)."""
    (x1, y1), (x2, y2) = line.coords[0], line.coords[-1]
    k = math.cos(math.radians((y1 + y2) / 2))
    ang = math.degrees(math.atan2(y2 - y1, (x2 - x1) * k))
    while ang > 90:
        ang -= 180
    while ang <= -90:
        ang += 180
    return round(-max(-70, min(70, ang)))


def reky_wikidata(qids):
    """Délka řeky a kam se vlévá (Wikidata P2043, P403)."""
    cache_path = TOOLS / 'wikidata_cesko_reky.json'
    cache = json.loads(cache_path.read_text()) if cache_path.exists() else {}
    todo = sorted(q for q in qids if q and q not in cache)
    if todo:
        values = ' '.join(f'wd:{q}' for q in todo)
        rows = wikidata.sparql(f'''
            SELECT ?item ?delka ?usti ?ustiCs WHERE {{
              VALUES ?item {{ {values} }}
              OPTIONAL {{ ?item p:P2043 ?st . ?st psn:P2043/wikibase:quantityAmount ?delka }}
              OPTIONAL {{ ?item wdt:P403 ?usti . OPTIONAL {{ ?usti rdfs:label ?ustiCs FILTER(LANG(?ustiCs) = "cs") }} }}
            }}''')
        for q in todo:
            cache[q] = {'delka': None, 'usti': None}
        for r in rows:
            q = r['item']['value'].rsplit('/', 1)[1]
            if 'delka' in r:
                km = float(r['delka']['value']) / 1000
                cache[q]['delka'] = max(cache[q]['delka'] or 0, round(km))
            if 'ustiCs' in r:
                cache[q]['usti'] = r['ustiCs']['value']
        cache_path.write_text(json.dumps(dict(sorted(cache.items())), ensure_ascii=False, indent=0))
    return cache


# --------------------------------------------------------------------------- sestavení
def main():
    OUT.mkdir(exist_ok=True)
    jmena_rek = '|'.join(sorted(REKY))
    hranice = overpass('kraje', f'[out:json][timeout:900];(relation(51684);relation["boundary"="administrative"]["admin_level"="4"](area:{CESKO}););out geom;')
    reky_el = overpass('reky', f'[out:json][timeout:900];area({CESKO})->.cz;(relation["waterway"="river"]["name"~"^({jmena_rek})$"](area.cz);way["waterway"="river"]["name"~"^({jmena_rek})$"](area.cz););out geom;')
    vody_el = overpass('vody', f'[out:json][timeout:900];area({CESKO})->.cz;nwr["natural"="water"]["wikidata"]["name"](area.cz);out geom;')
    pohori_el = overpass('pohori', f'[out:json][timeout:900];area({CESKO})->.cz;nwr["natural"="mountain_range"](area.cz);out geom;')
    chranene_el = overpass('chranene', f'[out:json][timeout:900];area({CESKO})->.cz;(relation["boundary"="national_park"](area.cz);relation["boundary"="protected_area"]["protection_title"~"hráněná krajinná oblast"](area.cz););out geom;')
    jmena_vrch = '|'.join(sorted({v[0] for v in VRCHOLY}))
    # Obdélník místo území Česka – vrcholy přímo na státní hranici (Sněžka, Králický Sněžník) by jinak chyběly.
    # Pohraniční vrcholy mají v OSM dvojjazyčný název („Sněžka / Śnieżka“), proto i name:cs.
    vrcholy_el = overpass('vrcholy3', f'[out:json][timeout:300];(node["natural"="peak"]["name"~"^({jmena_vrch})( /|$)"](48.4,12.0,51.2,19.0);node["natural"="peak"]["name:cs"~"^({jmena_vrch})$"](48.4,12.0,51.2,19.0););out;')
    for e in vrcholy_el:
        e['tags']['name'] = e['tags'].get('name:cs') or e['tags'].get('name', '').split(' / ')[0]
    mesta_el = overpass('mesta', f'[out:json][timeout:300];area({CESKO})->.cz;node["place"~"^(city|town)$"](area.cz);out;')

    # ----------------------------------------------------------------- kraje a hranice
    print('Kraje…', flush=True)
    cesko_rel = next(e for e in hranice if e['id'] == 51684)
    kraje_el = [e for e in hranice if e['tags'].get('admin_level') == '4' and e['tags'].get('ISO3166-2', '').startswith('CZ-')]
    kraje_el.sort(key=lambda e: e['tags']['ISO3166-2'])
    geoms = [vybrat_plochy(plocha(e)) for e in kraje_el]
    simple = shapely.coverage_simplify(geoms, tolerance=0.0015, simplify_boundary=True)
    cesko = unary_union(list(simple))
    cesko_presne = vybrat_plochy(plocha(cesko_rel))
    print(f'  {len(kraje_el)} krajů, Česko {plocha_km2(cesko_presne):,.0f} km²')

    qids = set()
    for el in kraje_el + reky_el + vody_el + pohori_el + chranene_el + vrcholy_el + mesta_el:
        if el.get('tags', {}).get('wikidata'):
            qids.add(el['tags']['wikidata'])
    lab = wikidata.labels(qids, TOOLS / 'wikidata_cesko.json')
    mesta_qid = {e['tags']['wikidata'] for e in mesta_el if e['tags'].get('wikidata')}
    kraje_qid = {e['tags']['wikidata'] for e in kraje_el if e['tags'].get('wikidata')}
    fakta = wikidata.country_facts(mesta_qid | kraje_qid, TOOLS / 'wikidata_cesko_fakta.json')

    def wiki(el):
        return lab.get(el.get('tags', {}).get('wikidata'), {}).get('wiki')

    kraje, kraje_body = [], []
    for e, g in zip(kraje_el, simple):
        t = e['tags']
        kod = t['ISO3166-2']
        fa = fakta.get(t.get('wikidata'), {})
        name = 'Praha' if kod == 'CZ-10' else t['name']
        props = {'id': kod, 'name': name, 'mesto': KRAJSKA_MESTA.get(kod), 'wiki': wiki(e) or name,
                 'obyvatel': fa.get('obyvatel'), 'rok': fa.get('rok'),
                 'rozloha': round(plocha_km2(geoms[kraje_el.index(e)]))}
        kraje.append(geojson_feature(g, props, 4))
        kraje_body.append(geojson_feature(label_point(g), {'vrstva': 'kraj', 'id': kod, 'name': name}, 4))
    # Hranice mezi kraji (bez státní hranice – tu kreslí vrstva států).
    vnitrni = []
    for i in range(len(simple)):
        for j in range(i + 1, len(simple)):
            if not simple[i].intersects(simple[j]):
                continue
            spolecna = simple[i].boundary.intersection(simple[j].boundary)
            cary = [c for c in getattr(spolecna, 'geoms', [spolecna]) if c.geom_type in ('LineString', 'MultiLineString')]
            if cary:
                spojena = linemerge(unary_union(cary))
                if not spojena.is_empty:
                    vnitrni.append(geojson_feature(spojena, {}, 4))

    # ----------------------------------------------------------------- města
    print('Města…', flush=True)
    mesta = []
    krajska = set(KRAJSKA_MESTA.values())
    for e in mesta_el:
        t = e['tags']
        name = t.get('name')
        if not name:
            continue
        fa = fakta.get(t.get('wikidata'), {})
        pop = fa.get('obyvatel') or int(float(t.get('population', '0').replace(' ', '') or 0))
        typ = 'hl' if name == 'Praha' else 'kraj' if name in krajska else 'mesto'
        if typ == 'mesto' and pop < 20000:
            continue
        kraj = next((k['properties']['id'] for k in kraje if shape(k['geometry']).contains(Point(e['lon'], e['lat']))), None)
        mesta.append(geojson_feature(Point(e['lon'], e['lat']), {
            'name': name, 'typ': typ, 'pop': pop, 'wiki': wiki(e) or name, 'kraj': kraj}, 4))
    mesta.sort(key=lambda f: ({'hl': 0, 'kraj': 1, 'mesto': 2}[f['properties']['typ']], -f['properties']['pop']))
    for i, f in enumerate(mesta):
        f['properties']['cid'] = i
    print(f"  {len(mesta)} měst ({sum(f['properties']['typ'] != 'mesto' for f in mesta)} krajských)")

    # ----------------------------------------------------------------- řeky
    print('Řeky…', flush=True)
    okoli = cesko_presne.buffer(0.004)  # řeky na státní hranici (Dyje, Morava, Odra) nechceme useknout
    skupiny = defaultdict(list)          # (název, wikidata) → čáry
    qid_reky = {}
    relace_cesty = set()
    for e in reky_el:
        if e['type'] == 'relation':
            name = e['tags'].get('name')
            klic = (name, e['tags'].get('wikidata') or f'r{e["id"]}')
            for m in e.get('members', []):
                if m['type'] == 'way' and m.get('geometry') and m.get('role', '') in ('', 'main_stream', 'side_stream'):
                    relace_cesty.add(m['ref'])
                    skupiny[klic].append(LineString([(p['lon'], p['lat']) for p in m['geometry']]))
            qid_reky[klic] = e['tags'].get('wikidata')
    for e in reky_el:
        if e['type'] == 'way' and e['id'] not in relace_cesty and len(e.get('geometry', [])) > 1:
            name = e['tags'].get('name')
            klic = next((k for k in skupiny if k[0] == name), (name, e['tags'].get('wikidata') or f'w-{name}'))
            skupiny[klic].append(LineString(body_cesty(e)))
            qid_reky.setdefault(klic, e['tags'].get('wikidata'))
    rinfo = reky_wikidata(set(qid_reky.values()))
    reky = []
    for (name, _k), cary in skupiny.items():
        u = unary_union(cary)
        g = (linemerge(u) if u.geom_type == 'MultiLineString' else u).intersection(okoli)
        if g.is_empty:
            continue
        g = g.simplify(0.0008)
        if g.length < 0.05:   # kratší než asi 5 km – jen kousek u hranice
            continue
        q = qid_reky.get((name, _k))
        d = rinfo.get(q, {}) if q else {}
        delka, usti = d.get('delka'), d.get('usti')
        if name in REKY_FAKTA:
            delka = delka or REKY_FAKTA[name][0]
            usti = usti or REKY_FAKTA[name][1]
        reky.append(geojson_feature(g, {
            'name': name, 'r': REKY.get(name, 3), 'wiki': (lab.get(q, {}).get('wiki') if q else None) or f'{name} (řeka)',
            'delka': delka, 'usti': usti}, 4))
    reky.sort(key=lambda f: (f['properties']['r'], -shape(f['geometry']).length))
    for i, f in enumerate(reky):
        f['properties']['rid'] = i
    print(f'  {len(reky)} řek')

    # ----------------------------------------------------------------- vodní nádrže a jezera
    vody = []
    for e in vody_el:
        g = plocha(e)
        if g is None:
            continue
        g = vybrat_plochy(g)
        if g is None or not g.intersects(cesko_presne) or plocha_km2(g) < 1.5:
            continue
        name = lab.get(e['tags']['wikidata'], {}).get('cs') or e['tags']['name']
        # Na mapách se píše jen „Lipno“, „Orlík“… – bez „vodní nádrž“ a „přehrada“ na začátku.
        name = re.sub(r'^(vodní nádrž|přehrada|nádrž)\s+', '', name, flags=re.I)
        if name.lower() in ('těžební jezero', 'jezero', 'rybník'):
            continue
        name = name[0].upper() + name[1:]
        vody.append(geojson_feature(g.simplify(0.0004, preserve_topology=True), {
            'name': name, 'wiki': wiki(e), 'rozloha': round(plocha_km2(g), 1)}, 4))
    vody.sort(key=lambda f: -f['properties']['rozloha'])
    print(f'  {len(vody)} vodních ploch')

    # ----------------------------------------------------------------- pohoří, vrcholy, nížiny
    print('Pohoří…', flush=True)
    # V OSM jsou české geomorfologické celky jako čáry podél hřebene (osa pro popisek), ne jako plochy.
    celky = {}
    for e in pohori_el:
        name = e.get('tags', {}).get('name')
        if not name or e['type'] != 'way' or len(e.get('geometry', [])) < 2:
            continue
        g = LineString(body_cesty(e))
        klic = (not g.is_closed, g.length)   # osa (otevřená čára) má přednost před obrysem
        if name not in celky or klic > celky[name][2]:
            celky[name] = (g, e, klic)
    vrcholy = []
    for name, vyska, lon, lat in VRCHOLY:
        kandidati = [e for e in vrcholy_el if e['tags'].get('name') == name]
        if not kandidati:
            print('  ! chybí vrchol', name)
            continue
        e = min(kandidati, key=lambda e: (e['lon'] - lon) ** 2 + (e['lat'] - lat) ** 2)
        if math.hypot(e['lon'] - lon, e['lat'] - lat) > 0.12:
            print('  ! vrchol daleko od očekávané polohy', name)
            continue
        try:
            v = round(float(e['tags'].get('ele', '').replace(',', '.')))
        except ValueError:
            v = vyska
        vrcholy.append(geojson_feature(Point(e['lon'], e['lat']), {
            'vrstva': 'vrchol', 'name': name, 'vyska': v, 'wiki': wiki(e) or name}, 4))
    pohori, popisky = [], []
    for zobrazeny, (casti, r, druh) in POHORI.items():
        nalezene = [celky[c] for c in casti if c in celky]
        if not nalezene:
            print('  ! chybí pohoří', zobrazeny)
            continue
        osa = unary_union([n[0] for n in nalezene])
        e = nalezene[0][1] if len(nalezene) == 1 else None
        hledany = VRCHOL_POHORI.get(zobrazeny)
        nejvyssi = next((v for v in vrcholy if hledany and v['properties']['name'] == hledany[0]
                         and abs(v['properties']['vyska'] - hledany[1]) < 15), None)
        props = {'pid': len(pohori), 'name': zobrazeny, 'r': r, 'druh': druh,
                 'wiki': (wiki(e) if e else None) or zobrazeny,
                 'vrchol': (f"{nejvyssi['properties']['name']} ({nejvyssi['properties']['vyska']} m)"
                            + (f" na české straně, {VRCHOL_ZA_HRANICI[zobrazeny]}" if zobrazeny in VRCHOL_ZA_HRANICI else ''))
                 if nejvyssi else None}
        pohori.append(geojson_feature(osa, props, 4))
        # Popisek uprostřed nejdelší části osy, natočený podél ní.
        nejdelsi = max(getattr(osa, 'geoms', [osa]), key=lambda x: x.length)
        stred = nejdelsi.interpolate(0.5, normalized=True)
        popisky.append(geojson_feature(stred, {
            'vrstva': 'pohori', 'name': zobrazeny, 'r': r, 'pid': props['pid'], 'rot': rotace_osy(nejdelsi)}, 4))
    for name, lon, lat in NIZINY:
        popisky.append(geojson_feature(Point(lon, lat), {'vrstva': 'nizina', 'name': name, 'r': 2}, 4))
    print(f'  {len(pohori)} pohoří, {len(vrcholy)} vrcholů')

    # ----------------------------------------------------------------- národní parky a CHKO
    chranene = []
    for e in chranene_el:
        t = e['tags']
        np_ = t.get('boundary') == 'national_park'
        if np_ and t.get('protection_title') != 'Národní park':
            continue   # sousední parky v Německu, Rakousku a Polsku
        g = vybrat_plochy(plocha(e))
        if g is None:
            continue
        name = t['name'].replace('CHKO ', '').replace('chráněná krajinná oblast ', '').replace(' - ', ' – ').strip()
        if np_ and not name.lower().startswith(('národní park', 'krkonošský')):
            name = f'Národní park {name}'
        props = {'name': name, 'druh': 'np' if np_ else 'chko', 'wiki': wiki(e), 'rozloha': round(plocha_km2(g))}
        chranene.append(geojson_feature(g.simplify(0.001, preserve_topology=True), props, 4))
        popisky.append(geojson_feature(label_point(g), {'vrstva': props['druh'], 'name': name, 'r': 1 if np_ else 2}, 4))
    chranene.sort(key=lambda f: (f['properties']['druh'] != 'np', f['properties']['name']))
    print(f"  {sum(f['properties']['druh'] == 'np' for f in chranene)} národní parky, "
          f"{sum(f['properties']['druh'] == 'chko' for f in chranene)} CHKO")

    print('Zapisuji data/cesko_*…', flush=True)
    zapis('cesko_kraje.json', kraje)
    zapis('cesko_hranice_kraju.json', vnitrni)
    zapis('cesko_obrys.json', [geojson_feature(cesko, {'name': 'Česko'}, 4)])
    zapis('cesko_mesta.json', mesta)
    zapis('cesko_reky.json', reky)
    zapis('cesko_vody.json', vody)
    zapis('cesko_pohori.json', pohori)
    zapis('cesko_chranene.json', chranene)
    zapis('cesko_popisky.json', kraje_body + popisky + vrcholy)
    # Co v kraji najdeš (karta kraje, kvíz) – odkazuje na pořadí prvků v datech, proto po každém přestavění.
    import build_kraje_obsah  # noqa: E402
    build_kraje_obsah.main()


if __name__ == '__main__':
    main()
