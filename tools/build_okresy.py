"""Okresy Česka (H005): hranice 76 okresů a Prahy a staré poznávací značky (SPZ).

Zdroje:
  * hranice: RÚIAN – ČÚZK (CC BY 4.0), mapová služba ags.cuzk.cz (vrstvy Okres a VÚSC pro Prahu),
  * kódy SPZ: Wikidata (CC0), vlastnost P395 – do roku 2001 začínala značka kódem okresu (BN = Benešov),
    některé okresy měly kódů víc (Brno-město BM, BS, BZ),
  * dnešní značky mají místo okresu písmeno kraje (S = Středočeský kraj).

Výstup data/cesko_okresy.json: plochy okresů zjednodušené společně (sousední okresy na sebe navazují)
a body pro popisky (vrstva „popisek“). Mezipaměť stažených dat je v tools/zdroje/ (není v gitu).
"""
import json
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

import shapely
from pyproj import Geod
from shapely.geometry import shape

sys.path.insert(0, str(Path(__file__).parent))
from build_data import geojson_feature, label_point  # noqa: E402

UA = 'AtlasSvetaGlobus/1.0 (static educational website)'
RUIAN = 'https://ags.cuzk.cz/arcgis/rest/services/RUIAN/MapServer'
WIKIDATA = 'https://query.wikidata.org/sparql'
TOOLS = Path(__file__).parent
ZDROJE = TOOLS / 'zdroje'
VYSTUP = TOOLS.parent / 'data' / 'cesko_okresy.json'
GEOD = Geod(ellps='WGS84')

# Písmeno kraje na dnešních značkách (od roku 2001), podle kódu NUTS 3 kraje.
PISMENO_KRAJE = {
    'CZ010': 'A', 'CZ020': 'S', 'CZ031': 'C', 'CZ032': 'P', 'CZ041': 'K', 'CZ042': 'U', 'CZ051': 'L',
    'CZ052': 'H', 'CZ053': 'E', 'CZ063': 'J', 'CZ064': 'B', 'CZ071': 'M', 'CZ072': 'Z', 'CZ080': 'T',
}
NAZEV_KRAJE = {
    'CZ010': 'Hlavní město Praha', 'CZ020': 'Středočeský kraj', 'CZ031': 'Jihočeský kraj', 'CZ032': 'Plzeňský kraj',
    'CZ041': 'Karlovarský kraj', 'CZ042': 'Ústecký kraj', 'CZ051': 'Liberecký kraj', 'CZ052': 'Královéhradecký kraj',
    'CZ053': 'Pardubický kraj', 'CZ063': 'Kraj Vysočina', 'CZ064': 'Jihomoravský kraj', 'CZ071': 'Olomoucký kraj',
    'CZ072': 'Zlínský kraj', 'CZ080': 'Moravskoslezský kraj',
}


def stahni(url, data=None, pokusy=4):
    for i in range(pokusy):
        try:
            req = urllib.request.Request(url, data=data, headers={'User-Agent': UA, 'Accept': 'application/json, application/sparql-results+json'})
            with urllib.request.urlopen(req, timeout=180) as r:
                return json.load(r)
        except Exception as e:  # noqa: BLE001 – služby občas spadnou, zkusí se znovu
            if i == pokusy - 1:
                raise
            print(f'  znovu ({e})')
            time.sleep(5 * (i + 1))


def ruian(vrstva, kde, nazev):
    cache = ZDROJE / f'okresy_{nazev}.json'
    if cache.exists():
        return json.loads(cache.read_text())
    q = urllib.parse.urlencode({'where': kde, 'outFields': 'kod,nazev,nutslau', 'f': 'geojson', 'outSR': 4326,
                                'maxAllowableOffset': 0.00005, 'geometryPrecision': 5, 'returnGeometry': 'true'})
    d = stahni(f'{RUIAN}/{vrstva}/query?{q}')
    ZDROJE.mkdir(exist_ok=True)
    cache.write_text(json.dumps(d))
    return d


def kody_spz():
    cache = ZDROJE / 'okresy_spz.json'
    if cache.exists():
        return json.loads(cache.read_text())
    dotaz = '''SELECT ?o ?oLabel ?spz ?wiki WHERE { ?o wdt:P31 wd:Q548611 . OPTIONAL { ?o wdt:P395 ?spz }
      OPTIONAL { ?wiki schema:about ?o ; schema:isPartOf <https://cs.wikipedia.org/> }
      SERVICE wikibase:label { bd:serviceParam wikibase:language "cs". } }'''
    d = stahni(WIKIDATA, urllib.parse.urlencode({'query': dotaz}).encode())
    vysl = {}
    for b in d['results']['bindings']:
        n = b['oLabel']['value'].removeprefix('okres ')
        z = vysl.setdefault(n, {'spz': [], 'wiki': ''})
        if 'spz' in b and b['spz']['value'] not in z['spz']:
            z['spz'].append(b['spz']['value'])
        if 'wiki' in b:
            z['wiki'] = urllib.parse.unquote(b['wiki']['value'].rsplit('/', 1)[1]).replace('_', ' ')
    for z in vysl.values():
        z['spz'].sort()
    ZDROJE.mkdir(exist_ok=True)
    cache.write_text(json.dumps(vysl, ensure_ascii=False, indent=1))
    return vysl


def main():
    okresy = ruian(15, '1=1', 'ruian')['features']
    praha = ruian(17, "nutslau='CZ010'", 'praha')['features']
    assert len(okresy) == 76 and len(praha) == 1, (len(okresy), len(praha))
    spz = kody_spz()
    vse = okresy + praha
    geoms = [shape(f['geometry']).buffer(0) for f in vse]
    simple = shapely.coverage_simplify(geoms, tolerance=0.004, simplify_boundary=True)
    plochy, popisky = [], []
    for f, g, g0 in zip(vse, simple, geoms):
        p = f['properties']
        jePraha = p['nutslau'] == 'CZ010'
        nazev = 'Praha' if jePraha else p['nazev']
        nuts = p['nutslau'][:5]
        z = {'spz': ['A'], 'wiki': 'Praha'} if jePraha else spz.get(nazev)
        assert z and z['spz'], f'chybí SPZ: {nazev}'
        lp = label_point(g)
        km2 = round(abs(GEOD.geometry_area_perimeter(g0)[0]) / 1e6)
        props = {'id': str(p['kod']), 'n': nazev, 'spz': ' · '.join(z['spz']), 'kraj': NAZEV_KRAJE[nuts],
                 'pk': PISMENO_KRAJE[nuts], 'km2': km2, 'wiki': z['wiki'] or f'Okres {nazev}',
                 'x': round(lp.x, 4), 'y': round(lp.y, 4)}
        if jePraha:
            props['praha'] = 1
        plochy.append(geojson_feature(g, props, 4))
        popisky.append(geojson_feature(lp, {'vrstva': 'popisek', 'id': props['id'], 'n': nazev, 'spz': props['spz']}, 4))
    plochy.sort(key=lambda x: x['properties']['n'])
    # Malý modul pro kartu okresu (i z hledání, kdy vrstva okresů není načtená): název → [kódy SPZ, písmeno kraje].
    spz_js = {f['properties']['n']: [f['properties']['spz'].split(' · '), f['properties']['pk']] for f in plochy if not f['properties'].get('praha')}
    (TOOLS.parent / 'assets' / 'okresy-spz.js').write_text(
        '// Vygenerováno tools/build_okresy.py – kódy okresů na starých SPZ (do roku 2001, Wikidata CC0)\n'
        '// a písmeno kraje na dnešních značkách. Název okresu → [kódy, písmeno kraje].\n'
        f'export const SPZ_OKRESU = {json.dumps(spz_js, ensure_ascii=False, separators=(",", ":"))};\n')
    VYSTUP.write_text(json.dumps({'type': 'FeatureCollection', 'features': plochy + popisky}, ensure_ascii=False, separators=(',', ':')))
    print(f'{len(plochy)} okresů, {VYSTUP.stat().st_size / 1000:.0f} kB')


if __name__ == '__main__':
    main()
