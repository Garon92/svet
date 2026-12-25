#!/usr/bin/env python3
"""Čím se v jednotlivých zemích oplocuje (assets/planeta/ploty-podily.js).

Použití: python3 -I tools/build_planeta_ploty.py <složka na stažené statistiky plotů>

Zdroj: taginfo.geofabrik.de, značky barrier a fence_type v OpenStreetMap (© přispěvatelé
OpenStreetMap, ODbL). Stažené soubory zůstávají mimo repozitář, další spuštění je použije znovu.
Výpisy Geofabriku spojují některé sousední země, dostanou stejné číslo. V mapě jsou i ohrady
pastvin a hřiště, hra proto podíly bere jen jako rozdíl mezi zeměmi se stejnými zvyky.
"""
import json, os, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor

HLAVICKA = {'User-Agent': 'AtlasSvetaGlobus/1.0 (static educational website)'}
# Druhy oplocení, které se staví kolem domů. Drát a ohradníky pastvin mezi ně nepatří.
DRUHY = [
    {'chain_link', 'wire_mesh', 'mesh', 'net', 'netting', 'chain'},
    {'metal', 'bars', 'metal_bars', 'railing', 'railings', 'palisade', 'metal_palisade', 'steel', 'grate', 'balustrade'},
    {'wood', 'wooden', 'slatted', 'paling', 'picket', 'wood_panel', 'panel', 'vinyl'},
    {'concrete', 'brick', 'stone', 'cement_block', 'wall', 'cement'},
    {'corrugated_metal', 'sheet_metal', 'metal_sheet', 'profiled_sheet', 'metal_panel'},
]


def stahni(slozka):
    os.makedirs(slozka, exist_ok=True)
    seznam = json.load(urllib.request.urlopen(urllib.request.Request('https://download.geofabrik.de/index-v1-nogeom.json', headers=HLAVICKA), timeout=60))

    def vypis(url):
        for pokus in range(3):
            try:
                return json.load(urllib.request.urlopen(urllib.request.Request(url, headers=HLAVICKA), timeout=30)).get('data', [])
            except Exception as chyba:
                duvod = str(chyba)[:90]
                time.sleep(1 + pokus)
        print('nestaženo', url[:80], duvod)
        return []

    def jedna(kraj):
        iso, cesta = kraj
        soubor = os.path.join(slozka, '-'.join(iso)[:60] + '.json')
        if os.path.exists(soubor) and os.path.getsize(soubor) > 200:
            return
        data = {'_iso': iso, '_kraj': cesta}
        for klic in ('barrier', 'fence_type'):
            data[klic] = vypis(f'https://taginfo.geofabrik.de/{cesta}/api/4/key/values?key={klic}&filter=ways&sortname=count&sortorder=desc&rp=40&page=1&format=json')
        json.dump(data, open(soubor, 'w'))

    kraje = [(p['iso3166-1:alpha2'], (p['parent'] + ':' if p.get('parent') else '') + p['id'])
             for p in (f['properties'] for f in seznam['features']) if p.get('iso3166-1:alpha2')]
    with ThreadPoolExecutor(5) as vlakna:
        list(vlakna.map(jedna, kraje))


def main():
    slozka = sys.argv[1]
    koren = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    if not os.path.isdir(slozka) or len(os.listdir(slozka)) < 150:
        stahni(slozka)
    staty = json.load(open(os.path.join(koren, 'data', 'staty_info.json')))
    # Zámořská území sdílejí dvoupísmenný kód se svou zemí.
    iso3 = {}
    for kod, stat in staty.items():
        if stat.get('iso2'):
            iso3.setdefault(stat['iso2'].upper(), []).append(kod)
    soucty, kontinent = {}, {}
    for soubor in sorted(os.listdir(slozka)):
        j = json.load(open(os.path.join(slozka, soubor)))
        bariery = {r['value']: r['count'] for r in j['barrier']}
        typy = {r['value']: r['count'] for r in j['fence_type']}
        # Zábradlí bývá i u schodů a mostů, počítá se proto zpola.
        h = [bariery.get(k, 0) for k in ('fence', 'wall', 'hedge')] + [sum(typy.get(t, 0) * (.5 if 'railing' in t else 1) for t in m) for m in DRUHY]
        svet = j['_kraj'].split(':')[0]
        prumer = kontinent.setdefault(svet, [0] * 8)
        for i, v in enumerate(h):
            prumer[i] += v
        # Výpis zemí Zálivu obsahuje i Saúdskou Arábii, v seznamu kódů ale chybí.
        for iso in j['_iso'] + (['SA'] if 'QA' in j['_iso'] else []):
            for kod in iso3.get(iso, []):
                soucty[kod] = (h, svet)
    radky = []
    for kod, (h, svet) in sorted(soucty.items()):
        if not sum(kontinent[svet][3:]):
            continue
        ven = []
        # Kde je v mapě plotů pár, doplní je průměr světadílu.
        for od, do in ((0, 3), (3, 8)):
            k = kontinent[svet][od:do]
            a = [x + 80 * y / (sum(k) or 1) for x, y in zip(h[od:do], k)]
            ven += [round(100 * x / sum(a)) for x in a]
        radky.append(kod + ','.join(map(str, ven)))
    with open(os.path.join(koren, 'assets', 'planeta', 'ploty-podily.js'), 'w') as ven:
        ven.write('// Vytvořil tools/build_planeta_ploty.py, neupravovat ručně. © přispěvatelé OpenStreetMap, ODbL.\n'
                  '// Oplocení zakreslené v mapě, v procentech: ploty, zdi a živé ploty. Z plotů se známým druhem\n'
                  '// pletivo, mříže, dřevo, beton s cihlou a plech.\n'
                  "export const PLOTY_ZEMI = '" + ';'.join(radky) + "';\n")
    print(len(radky), 'zemí')


main()
