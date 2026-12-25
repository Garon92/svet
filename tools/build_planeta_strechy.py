#!/usr/bin/env python3
"""Kde mívají domy štíty a kde valby (assets/planeta/strechy-zeme.js).

Použití: python3 -I tools/build_planeta_strechy.py <složka na stažené statistiky>

Zdroj: taginfo.geofabrik.de, značka roof:shape v OpenStreetMap (© přispěvatelé OpenStreetMap, ODbL).
Stažené soubory zůstávají mimo repozitář, další spuštění je použije znovu. Výpisy Geofabriku spojují
některé sousední země, dostanou stejné číslo. Kde je v mapě střech pár, doplní je průměr světadílu.
"""
import json, os, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor

HLAVICKA = {'User-Agent': 'AtlasSvetaGlobus/1.0 (static educational website)'}
STITY = ('gabled', 'saltbox', 'double_saltbox', 'quadruple_saltbox', 'gambrel', 'gabled_height_moved', 'round_gabled')
POLOVALBY = ('half-hipped', 'half_hipped', 'side_half-hipped')
VALBY = ('hipped', 'side_hipped', 'hipped-and-gabled', 'pyramidal')
DOPLNEK = 120


def cti(url, cas=60):
    return json.load(urllib.request.urlopen(urllib.request.Request(url, headers=HLAVICKA), timeout=cas))


def stahni(slozka):
    os.makedirs(slozka, exist_ok=True)

    def jedna(kraj):
        iso, cesta = kraj
        soubor = os.path.join(slozka, '-'.join(iso)[:60] + '.json')
        if os.path.exists(soubor):
            return
        for pokus in range(3):
            try:
                data = cti(f'https://taginfo.geofabrik.de/{cesta}/api/4/key/values?key=roof%3Ashape&filter=all&sortname=count&sortorder=desc&rp=40&page=1&format=json', 30)['data']
                json.dump({'iso': iso, 'kraj': cesta, 'hodnoty': {r['value']: r['count'] for r in data}}, open(soubor, 'w'))
                return
            except Exception as chyba:
                duvod = str(chyba)[:90]
                time.sleep(1.5 + pokus)
        print('nestaženo', cesta, duvod)

    seznam = cti('https://download.geofabrik.de/index-v1-nogeom.json')
    kraje = [(p['iso3166-1:alpha2'], (p['parent'] + ':' if p.get('parent') else '') + p['id'])
             for p in (f['properties'] for f in seznam['features']) if p.get('iso3166-1:alpha2')]
    with ThreadPoolExecutor(5) as vlakna:
        list(vlakna.map(jedna, kraje))


def main():
    slozka = sys.argv[1]
    koren = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    if not os.path.isdir(slozka) or len(os.listdir(slozka)) < 150:
        stahni(slozka)
    # Zámořská území sdílejí dvoupísmenný kód se svou zemí.
    iso3 = {}
    for kod, stat in json.load(open(os.path.join(koren, 'data', 'staty_info.json'))).items():
        if stat.get('iso2'):
            iso3.setdefault(stat['iso2'].upper(), []).append(kod)
    zeme, svetadily = {}, {}
    for soubor in sorted(os.listdir(slozka)):
        if soubor.startswith('_'):
            continue
        j = json.load(open(os.path.join(slozka, soubor)))
        h = [sum(j['hodnoty'].get(t, 0) for t in tvary) for tvary in (STITY, POLOVALBY, VALBY)]
        svet = j['kraj'].split(':')[0]
        # Do průměru světadílu má každá země stejný hlas, jinak by rozhodla ta nejpilněji mapovaná.
        if sum(h) >= DOPLNEK:
            svetadily.setdefault(svet, []).append([x / sum(h) for x in h])
        for iso in j['iso'] + (['SA'] if 'QA' in j['iso'] else []):
            for kod in iso3.get(iso, []):
                zeme[kod] = (h, svet)
    radky = []
    for kod, (h, svet) in sorted(zeme.items()):
        vzory = svetadily.get(svet)
        if not vzory:
            continue
        a = [x + DOPLNEK * sum(v[i] for v in vzory) / len(vzory) for i, x in enumerate(h)]
        radky.append(kod + ','.join(str(round(100 * x / sum(a))) for x in a[:2]))
    with open(os.path.join(koren, 'assets', 'planeta', 'strechy-zeme.js'), 'w') as ven:
        ven.write('// Vytvořil tools/build_planeta_strechy.py, neupravovat ručně. © přispěvatelé OpenStreetMap, ODbL.\n'
                  '// Šikmé střechy zakreslené v mapě, v procentech: se štíty a s polovalbou. Zbytek do sta jsou valby.\n'
                  "export const STRECHY_ZEMI = '" + ';'.join(radky) + "';\n")
    print(len(radky), 'zemí')


main()
