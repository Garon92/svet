#!/usr/bin/env python3
"""Kde mívají domy štíty, valby a ploché střechy (assets/planeta/strechy-zeme.js).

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
OSTATNI = ('mansard', 'skillion', 'lean_to', 'pitched', 'crosspitched', 'cross_gabled')
DOPLNEK = 120
# Podíl plochých střech ve městech, v procentech: odhad podle stavebních zvyklostí. Platí tam, kde lidé do
# mapy zapsali jen pár střech, zapisovali hlavně ty šikmé (Turecko, Izrael) nebo hlavně paneláky (Srbsko,
# Slovensko), nebo kde výpis spojuje dvě různé země.
ZVYK = {
    'AFG': 85, 'ARE': 85, 'BHR': 94, 'IRN': 75, 'IRQ': 94, 'ISR': 60, 'JOR': 93, 'KWT': 96, 'LBN': 75, 'OMN': 92, 'PAK': 86,
    'PSX': 88, 'QAT': 92, 'SAU': 95, 'SYR': 92, 'YEM': 95, 'CYP': 60, 'TUR': 18, 'AZE': 10, 'GEO': 18, 'TKM': 25, 'TJK': 15,
    'KAZ': 25, 'BGD': 55, 'LKA': 12, 'MDV': 30, 'MMR': 15, 'THA': 20, 'KHM': 28, 'VNM': 38, 'PHL': 15, 'KOR': 55, 'TWN': 40,
    'PRK': 35, 'NPL': 75, 'SGP': 40,
    'DZA': 85, 'LBY': 94, 'TUN': 90, 'MAR': 88, 'MRT': 85, 'MLI': 72, 'NER': 75, 'TCD': 60, 'SDN': 70, 'BFA': 40, 'SEN': 78,
    'GMB': 15, 'CIV': 28, 'NGA': 15, 'CMR': 12, 'ERI': 50, 'DJI': 60, 'ETH': 15, 'SOM': 45, 'KEN': 38, 'TZA': 12, 'RWA': 18,
    'MWI': 18, 'ZWE': 25, 'ZAF': 34, 'LSO': 40, 'NAM': 38, 'AGO': 42, 'COD': 25, 'MDG': 15, 'MUS': 75, 'CPV': 72, 'MOZ': 22,
    'MEX': 84, 'GTM': 42, 'SLV': 25, 'CUB': 60, 'DOM': 45, 'HTI': 50, 'VEN': 50, 'COL': 32, 'ECU': 52, 'PER': 70, 'BOL': 45,
    'ARG': 42, 'URY': 62, 'CHL': 8,
    'MLT': 95, 'SRB': 22, 'BIH': 15, 'MNE': 15, 'HRV': 9, 'MKD': 12, 'ROU': 14, 'MDA': 10, 'SVK': 28, 'BGR': 22, 'BLR': 20,
    'EST': 24, 'LVA': 25, 'POL': 28, 'CAN': 24,
}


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
        ploche = j['hodnoty'].get('flat', 0)
        vse = ploche + sum(h) + sum(j['hodnoty'].get(t, 0) for t in OSTATNI)
        # Do průměru světadílu má každá země stejný hlas, jinak by rozhodla ta nejpilněji mapovaná.
        if sum(h) >= DOPLNEK:
            svetadily.setdefault(svet, []).append([x / sum(h) for x in h] + [ploche / vse])
        for iso in j['iso'] + (['SA'] if 'QA' in j['iso'] else []):
            for kod in iso3.get(iso, []):
                zeme[kod] = (h, svet, ploche, vse)
    radky = []
    for kod, (h, svet, ploche, vse) in sorted(zeme.items()):
        vzory = svetadily.get(svet)
        if not vzory:
            continue
        a = [x + DOPLNEK * sum(v[i] for v in vzory) / len(vzory) for i, x in enumerate(h)]
        p = ZVYK[kod] / 100 if kod in ZVYK else (ploche + DOPLNEK * sum(v[3] for v in vzory) / len(vzory)) / (vse + DOPLNEK)
        radky.append(kod + ','.join(str(round(100 * x)) for x in (a[0] / sum(a), a[1] / sum(a), p)))
    with open(os.path.join(koren, 'assets', 'planeta', 'strechy-zeme.js'), 'w') as ven:
        ven.write('// Vytvořil tools/build_planeta_strechy.py, neupravovat ručně. © přispěvatelé OpenStreetMap, ODbL.\n'
                  '// Šikmé střechy zakreslené v mapě, v procentech: se štíty a s polovalbou, zbytek do sta jsou valby.\n'
                  '// Třetí číslo je podíl plochých ze všech střech, u některých zemí odhad podle zvyklostí.\n'
                  "export const STRECHY_ZEMI = '" + ';'.join(radky) + "';\n")
    print(len(radky), 'zemí')


main()
