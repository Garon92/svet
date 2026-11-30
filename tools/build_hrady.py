#!/usr/bin/env python3
"""Hrady, zámky a zříceniny Česka z Wikidat (s fotkou a článkem na české Wikipedii) → data/hrady.json.
Kraj se doplní podle polohy (data/cesko_kraje.json). Odpověď Wikidat se ukládá do tools/hrady_wikidata.json.
Spuštění: python3 tools/build_hrady.py
"""
import json
import urllib.parse
import urllib.request
from pathlib import Path

from shapely.geometry import Point, shape

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / 'tools' / 'hrady_wikidata.json'
UA = 'AtlasSvetaGlobus/1.0 (static educational website)'
TYPY = {'Q23413': 'hrad', 'Q751876': 'zámek', 'Q17715832': 'zřícenina'}
DOTAZ = """
SELECT ?item ?nazev ?coord ?obrazek ?typ ?clanek ?linky WHERE {
  VALUES ?typ { wd:Q23413 wd:Q751876 wd:Q17715832 }
  ?item wdt:P31 ?typ; wdt:P17 wd:Q213; wdt:P625 ?coord; wdt:P18 ?obrazek; wikibase:sitelinks ?linky.
  ?clanek schema:about ?item; schema:isPartOf <https://cs.wikipedia.org/>.
  ?item rdfs:label ?nazev. FILTER(LANG(?nazev) = "cs")
}"""


def main():
    if CACHE.exists():
        radky = json.loads(CACHE.read_text())
    else:
        url = 'https://query.wikidata.org/sparql?' + urllib.parse.urlencode({'query': DOTAZ, 'format': 'json'})
        with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': 'application/sparql-results+json'}), timeout=300) as r:
            radky = json.load(r)['results']['bindings']
        CACHE.write_text(json.dumps(radky, ensure_ascii=False))
    kraje = [(f['properties']['id'], f['properties']['name'], shape(f['geometry']))
             for f in json.loads((ROOT / 'data' / 'cesko_kraje.json').read_text())['features']]
    mista = {}
    for r in radky:
        q = r['item']['value'].rsplit('/', 1)[1]
        m = mista.setdefault(q, {'typy': set()})
        m['typy'].add(TYPY[r['typ']['value'].rsplit('/', 1)[1]])
        lon, lat = map(float, r['coord']['value'].removeprefix('Point(').removesuffix(')').split())
        m.update(n=r['nazev']['value'], bod=[round(lon, 5), round(lat, 5)], linky=int(r['linky']['value']),
                 foto=urllib.parse.unquote(r['obrazek']['value'].rsplit('/', 1)[1]),
                 wiki=urllib.parse.unquote(r['clanek']['value'].rsplit('/', 1)[1]).replace('_', ' '))
    features = []
    for q, m in mista.items():
        t = m['typy']
        typ = 'zřícenina' if 'zřícenina' in t else 'hrad a zámek' if {'hrad', 'zámek'} <= t else 'hrad' if 'hrad' in t else 'zámek'
        bod = Point(m['bod'])
        kraj = next((k for k in kraje if k[2].contains(bod)), None)
        if not kraj:
            continue  # souřadnice mimo Česko (chyba ve Wikidatech)
        features.append({'type': 'Feature', 'properties': {
            'hid': len(features), 'n': m['n'], 'typ': typ, 'kraj': kraj[0], 'krajNazev': kraj[1], 'linky': m['linky'], 'foto': m['foto'], 'wiki': m['wiki'], 'q': q,
        }, 'geometry': {'type': 'Point', 'coordinates': m['bod']}})
    features.sort(key=lambda f: -f['properties']['linky'])
    for i, f in enumerate(features):
        f['properties']['hid'] = i
    (ROOT / 'data' / 'hrady.json').write_text(json.dumps({'type': 'FeatureCollection', 'features': features}, ensure_ascii=False, separators=(',', ':')))
    from collections import Counter
    print(len(features), 'míst', Counter(f['properties']['typ'] for f in features).most_common())
    print('nejznámější:', ', '.join(f['properties']['n'] for f in features[:30]))


if __name__ == '__main__':
    main()
