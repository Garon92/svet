#!/usr/bin/env python3
"""Z čeho bývají vjezdy k domům v jednotlivých zemích (assets/planeta/vjezdy-zeme.js).

Použití: python3 -I tools/build_planeta_vjezdy.py <data/mesta.json> <složka na stažené statistiky> <výstup.js>

Zdroj: značka surface u příjezdů k domům (highway=service, service=driveway) v OpenStreetMap kolem
největších měst každé země, sečtená veřejnou službou Esri nad daty © přispěvatelů OpenStreetMap (ODbL).
Stažené součty zůstávají mimo repozitář, další spuštění je použije znovu.
"""
import json, os, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

HLAVICKA = {'User-Agent': 'AtlasSvetaGlobus/1.0 (static educational website)'}
A, E, P = 'services6.arcgis.com/Do88DoK2xjTUCXd1', 'services-eu1.arcgis.com/zci5bUiJ8olAal7N', 'services-ap1.arcgis.com/iA7fZQOnjY9D67Zx'
VRSTVY = [(A, 'OSM_NA_Highways'), (A, 'OSM_CA_Highways'), (A, 'OSM_SA_Highways'), (E, 'OSM_Highways_EU'), (E, 'OSM_AF_Highways'),
          (P, 'OSM_AS_Highways'), (P, 'OSM_AU_Highways')]
DRUHY = {'asphalt': 0, 'paved': 0, 'chipseal': 0, 'tarmac': 0, 'concrete': 1, 'concrete:plates': 1, 'concrete:lanes': 1, 'cement': 1,
         'paving_stones': 2, 'bricks': 2, 'brick': 2, 'interlock': 2, 'sett': 2, 'cobblestone': 2, 'unhewn_cobblestone': 2, 'stone': 2, 'grass_paver': 2,
         'gravel': 3, 'compacted': 3, 'fine_gravel': 3, 'pebblestone': 3,
         'ground': 4, 'dirt': 4, 'earth': 4, 'sand': 4, 'mud': 4, 'clay': 4, 'grass': 4, 'unpaved': 4}


def vrstva(lon, lat):
    if lon < -30:
        return 0 if lat > 24 else 1 if lat > 7.3 and lon > -118 and not (lat < 13 and lon > -72 and lat < 12.6) else 2
    if lat < -10 and lon > 110 or lon > 155 or lon < -140: return 6
    if lon < 60 and lat > 36.2 and not (lon > 26.2 and lat < 42 and lon < 45): return 3
    if lat < 37.5 and lon < 34.3 or lat < 12.5 and lon < 52: return 4
    return 5


def dotaz(k, boxy, kam):
    if os.path.exists(kam): return json.load(open(kam))
    server, jmeno = VRSTVY[k]
    tvar = {'rings': [[[w, s], [w, n], [e, n], [e, s], [w, s]] for w, s, e, n in boxy], 'spatialReference': {'wkid': 4326}}
    telo = urllib.parse.urlencode({'where': "service='driveway' AND surface IS NOT NULL", 'geometry': json.dumps(tvar), 'geometryType': 'esriGeometryPolygon',
                                   'inSR': 4326, 'groupByFieldsForStatistics': 'surface', 'f': 'json',
                                   'outStatistics': '[{"statisticType":"count","onStatisticField":"OBJECTID","outStatisticFieldName":"n"}]'}).encode()
    for pokus in range(3):
        try:
            r = urllib.request.Request(f'https://{server}/arcgis/rest/services/{jmeno}/FeatureServer/0/query', telo, HLAVICKA)
            d = json.load(urllib.request.urlopen(r, timeout=60))
            if 'features' not in d: raise ValueError(str(d)[:200])
            v = {f['attributes']['surface']: f['attributes']['n'] for f in d['features']}
            json.dump(v, open(kam, 'w'))
            return v
        except Exception as chyba:
            print(kam.rsplit('/', 1)[-1], 'znovu:', str(chyba)[:120], file=sys.stderr)
            time.sleep(4 * (pokus + 1))
    return {}


def main(mesta, slozka, vystup):
    zeme = {}
    for f in json.load(open(mesta))['features']:
        p, (lon, lat) = f['properties'], f['geometry']['coordinates']
        if p.get('id') and len(p['id']) == 3: zeme.setdefault(p['id'], []).append((p.get('pop') or 0, lon, lat))
    def zjisti(polozka):
        stat, m = polozka
        m = sorted(m, reverse=True)[:7]
        po = {}
        for _, lon, lat in m: po.setdefault(vrstva(lon, lat), []).append((lon - .4, lat - .3, lon + .4, lat + .3))
        soucet = [0] * 5
        for k, boxy in po.items():
            for povrch, n in dotaz(k, boxy, f'{slozka}/{stat}-{k}.json').items():
                if povrch in DRUHY: soucet[DRUHY[povrch]] += n
        return stat, soucet
    with ThreadPoolExecutor(3) as bazen: vysledky = sorted(bazen.map(zjisti, zeme.items()))
    radky = []
    for stat, s in vysledky:
        n = sum(s)
        print(stat, n, ' '.join(f'{100 * v / n:.0f}' for v in s) if n else '')
        if n >= 40: radky.append(stat + ','.join(str(round(100 * v / n)) for v in s))
    print(len(radky), 'zemí')
    with open(vystup, 'w') as f:
        f.write('// Vygenerováno: tools/build_planeta_vjezdy.py. Povrch vjezdů k domům podle značek v OpenStreetMap (ODbL),\n'
                '// v procentech: asfalt, beton, dlažba, štěrk, hlína nebo tráva.\n')
        f.write("export const VJEZDY_ZEMI = '" + ';'.join(radky) + "';\n")


if __name__ == '__main__': main(*sys.argv[1:4])
