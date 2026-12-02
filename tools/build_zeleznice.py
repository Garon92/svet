#!/usr/bin/env python3
"""Železnice Česka (H040) → data/zeleznice.json: hlavní tratě a velká nádraží z OpenStreetMap (ODbL).

Tratě: koleje s usage=main (bez vleček a manipulačních kolejí), spojené a zjednodušené na ~100 kB.
Nádraží: „hlavní nádraží“ a nádraží, která se jmenují stejně jako město nad 30 000 obyvatel (data/cesko_mesta.json),
s odkazem na článek české Wikipedie, když ho OSM má. Stažená data z Overpass API se uloží do tools/zdroje/
(mimo git), další spuštění už síť nepotřebuje. Potřebuje shapely (venv):
    python tools/build_zeleznice.py
"""
import json
import time
import urllib.parse
import urllib.request
from pathlib import Path

from shapely.geometry import LineString
from shapely.ops import linemerge, unary_union

ROOT = Path(__file__).resolve().parent.parent
ZDROJ = ROOT / 'tools' / 'zdroje'
CIL = ROOT / 'data' / 'zeleznice.json'
UA = 'AtlasSvetaGlobus/1.0 (static educational website)'
OVERPASS = 'https://overpass-api.de/api/interpreter'
DOTAZY = {
    'zeleznice.json': '[out:json][timeout:280];area["ISO3166-1"="CZ"][admin_level=2]->.cz;'
                      '(way["railway"="rail"]["usage"="main"][!"service"](area.cz););out geom qt;',
    'nadrazi.json': '[out:json][timeout:180];area["ISO3166-1"="CZ"][admin_level=2]->.cz;'
                    '(node["railway"="station"]["name"](area.cz););out tags center qt;',
}
TOLERANCE = 0.002  # stupňů (~150 m) – na mapě celé republiky nepoznat, soubor ~100 kB
MESTO_OD = 30_000


def stahni(soubor):
    cesta = ZDROJ / soubor
    if cesta.exists():
        return json.loads(cesta.read_text())
    url = OVERPASS + '?' + urllib.parse.urlencode({'data': DOTAZY[soubor]})
    for pokus in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=300) as r:
                data = json.load(r)
            ZDROJ.mkdir(exist_ok=True)
            cesta.write_text(json.dumps(data))
            return data
        except Exception as e:  # noqa: BLE001 – Overpass bývá přetížený (502) → počkat a zkusit znovu
            print('  Overpass:', e, '– čekám', 30 * (pokus + 1), 's')
            time.sleep(30 * (pokus + 1))
    raise SystemExit('Overpass neodpovídá – zkus to později.')


def main():
    trate = stahni('zeleznice.json')
    cary = [LineString([(p['lon'], p['lat']) for p in e['geometry']]) for e in trate['elements'] if len(e.get('geometry') or []) >= 2]
    spojene = linemerge(unary_union(cary)).simplify(TOLERANCE, preserve_topology=False)
    geomy = [g for g in (spojene.geoms if hasattr(spojene, 'geoms') else [spojene]) if g.length > 0.005]
    features = [{'type': 'Feature', 'properties': {},
                 'geometry': {'type': 'LineString', 'coordinates': [[round(x, 3), round(y, 3)] for x, y in g.coords]}} for g in geomy]

    mesta = json.loads((ROOT / 'data' / 'cesko_mesta.json').read_text())['features']
    velka = {f['properties']['name'] for f in mesta if (f['properties'].get('pop') or 0) >= MESTO_OD}
    nadrazi = stahni('nadrazi.json')['elements']
    vybrana = {}
    for e in nadrazi:
        t = e.get('tags', {})
        n = t.get('name', '')
        mesto = n.replace(' hlavní nádraží', '')
        if not ('hlavní nádraží' in n or n in velka) or (mesto not in velka and 'hlavní nádraží' not in n):
            continue
        wiki = t.get('wikipedia', '')
        vybrana.setdefault(n, {'type': 'Feature', 'properties': {'n': n, **({'wiki': wiki[3:]} if wiki.startswith('cs:') else {})},
                               'geometry': {'type': 'Point', 'coordinates': [round(e['lon'], 4), round(e['lat'], 4)]}})
    features += sorted(vybrana.values(), key=lambda f: f['properties']['n'])
    CIL.write_text(json.dumps({'type': 'FeatureCollection', 'features': features}, ensure_ascii=False, separators=(',', ':')))
    print(f'{CIL.relative_to(ROOT)}: {len(geomy)} tratí, {len(vybrana)} nádraží, {CIL.stat().st_size // 1024} kB')


if __name__ == '__main__':
    main()
