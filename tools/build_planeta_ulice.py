#!/usr/bin/env python3
"""Z čeho jsou v jednotlivých zemích obytné ulice (assets/planeta/ulice-zeme.js).

Použití: python3 -I tools/build_planeta_ulice.py <složka na stažené statistiky ulic> <soubor na HDP>

Zdroj: taginfo.geofabrik.de, značky surface a sidewalk u cest highway=residential
v OpenStreetMap (© přispěvatelé OpenStreetMap, ODbL). Stažené soubory zůstávají mimo repozitář, další
spuštění je použije znovu. Výpisy Geofabriku spojují některé sousední země, dostanou
stejné číslo. HDP na obyvatele v paritě kupní síly je ze Světové banky (CC BY 4.0), hra z něj
odhaduje počet aut.
"""
import json, os, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor

HLAVICKA = {'User-Agent': 'AtlasSvetaGlobus/1.0 (static educational website)'}
HLINA = {'ground', 'dirt', 'earth', 'sand', 'mud', 'clay', 'soil', 'laterite', 'murram', 'dirt/sand', 'grass'}
STERK = {'gravel', 'compacted', 'fine_gravel', 'pebblestone', 'rock', 'rocks', 'woodchips'}
NEURCENE = {'unpaved', 'unpaved;ground', 'gravel;ground'}
BETON = {'concrete', 'concrete:plates', 'concrete:lanes', 'cement'}
DLAZBA = {'paving_stones', 'bricks', 'brick', 'interlock', 'paving_stones:30'}
KOSTKY = {'sett', 'cobblestone', 'unhewn_cobblestone', 'cobblestone:flattened', 'stone'}
# Tisíce dolarů na obyvatele tam, kde Světová banka údaj nemá. Hrubý odhad.
HDP = {'TWN': 75, 'PRK': 2, 'CUB': 12, 'YEM': 2, 'SDS': 1, 'ERI': 2, 'GRL': 70, 'LIE': 150, 'MCO': 150, 'VEN': 8,
       'AFG': 2, 'SYR': 4, 'TKM': 18, 'NCL': 40, 'PYF': 30, 'FRO': 70, 'AND': 65, 'COK': 20, 'NIU': 15, 'WLF': 12, 'SHN': 12}
ZPEVNENE = {'paved', 'asphalt', 'chipseal', 'tarmac'} | BETON | DLAZBA | KOSTKY


def chodniky(data):
    ano = ne = 0
    for r in data:
        klic, hodnota, n = r['other_key'], r['other_value'], r['together_count']
        if klic not in ('sidewalk', 'sidewalk:both'):
            continue
        if hodnota in ('no', 'none'):
            ne += n
        elif hodnota in ('both', 'yes', 'left', 'right', 'separate'):
            ano += n
    return ano, ne


def stahni(slozka):
    os.makedirs(slozka, exist_ok=True)
    seznam = json.load(urllib.request.urlopen(urllib.request.Request('https://download.geofabrik.de/index-v1-nogeom.json', headers=HLAVICKA), timeout=60))

    def jedna(kraj):
        iso, cesta = kraj
        soubor = os.path.join(slozka, '-'.join(iso)[:60] + '.json')
        if os.path.exists(soubor) and os.path.getsize(soubor) > 200:
            return
        url = f'https://taginfo.geofabrik.de/{cesta}/api/4/tag/combinations?key=highway&value=residential&filter=ways&sortname=together_count&sortorder=desc&rp=200&page=1&format=json'
        for _ in range(2):
            try:
                data = json.load(urllib.request.urlopen(urllib.request.Request(url, headers=HLAVICKA), timeout=25))
                data.update(_iso=iso, _kraj=cesta)
                json.dump(data, open(soubor, 'w'))
                return
            except Exception as chyba:
                duvod = str(chyba)[:90]
                time.sleep(1)
        print('nestaženo', cesta, duvod)

    kraje = [(p['iso3166-1:alpha2'], (p['parent'] + ':' if p.get('parent') else '') + p['id'])
             for p in (f['properties'] for f in seznam['features']) if p.get('iso3166-1:alpha2')]
    with ThreadPoolExecutor(5) as vlakna:
        list(vlakna.map(jedna, kraje))


def bohatstvi(soubor):
    if not os.path.exists(soubor):
        adresa = urllib.request.Request('https://api.worldbank.org/v2/country/all/indicator/NY.GDP.PCAP.PP.CD'
                                        '?format=json&per_page=9000&date=2015:2025', headers=HLAVICKA)
        with open(soubor, 'wb') as ven:
            ven.write(urllib.request.urlopen(adresa, timeout=90).read())
    ven, roky = dict(HDP), {}
    for r in json.load(open(soubor))[1]:
        kod = {'SSD': 'SDS', 'PSE': 'PSX', 'XKX': 'KOS'}.get(r['countryiso3code'], r['countryiso3code'])
        if r['value'] and int(r['date']) > roky.get(kod, 0):
            roky[kod], ven[kod] = int(r['date']), r['value'] / 1000
    return ven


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
        c = {r['other_value']: r['together_count'] for r in j['data'] if r['other_key'] == 'surface' and r['other_value']}
        s = lambda mnozina: sum(c.get(k, 0) for k in mnozina)
        hodnoty = [s(HLINA), s(STERK), s(ZPEVNENE), s(BETON), s(DLAZBA), s(KOSTKY), s(NEURCENE), *chodniky(j['data'])]
        svet = j['_kraj'].split(':')[0]
        prumer = kontinent.setdefault(svet, [0] * 9)
        for i, h in enumerate(hodnoty):
            prumer[i] += h
        # Výpis zemí Zálivu obsahuje i Saúdskou Arábii, v seznamu kódů ale chybí.
        for iso in j['_iso'] + (['SA'] if 'QA' in j['_iso'] else []):
            for kod in iso3.get(iso, []):
                soucty[kod] = (hodnoty, svet)
    hdp, radky = bohatstvi(sys.argv[2]), []
    obvykle = {}
    for kod, (_, svet) in soucty.items():
        if kod in hdp:
            obvykle.setdefault(svet, []).append(hdp[kod])
    obvykle = {svet: sorted(v)[len(v) // 2] for svet, v in obvykle.items()}
    for kod, (h, svet) in sorted(soucty.items()):
        # Malé země mají ulic se známým povrchem pár. Doplní je průměr světadílu.
        k = kontinent[svet]
        celkem = k[0] + k[1] + k[2] + k[6] or 1
        a = [x + 150 * y / celkem for x, y in zip(h, k)]
        nezp = a[0] + a[1] + a[6]
        vse = nezp + a[2]
        # Kde je většina ulic hliněná, bývá bez chodníku i zpevněná. Průměr světadílu o tom neví.
        odhad = k[7] / (k[7] + k[8] or 1) * (1 - nezp / vse if vse else 0) ** .5
        chodnik = (h[7] + 300 * odhad) / (h[7] + h[8] + 300)
        podil = lambda x, y: round(100 * x / y) if y else 0
        radky.append(kod + ','.join(str(v) for v in (podil(nezp, vse), podil(a[0], a[0] + a[1]), podil(a[3], a[2]), podil(a[4], a[2]), podil(a[5], a[2]), round(100 * chodnik), round(hdp.get(kod, obvykle.get(svet, 15))))))
    with open(os.path.join(koren, 'assets', 'planeta', 'ulice-zeme.js'), 'w') as ven:
        ven.write('// Vytvořil tools/build_planeta_ulice.py, neupravovat ručně. © přispěvatelé OpenStreetMap, ODbL.\n'
                  '// Obytné ulice se známým povrchem, v procentech: nezpevněné, z nich hlína a písek,\n'
                  '// ze zpevněných beton, zámková dlažba a kostky. Dál podíl ulic s chodníkem\n'
                  '// a HDP na obyvatele v tisících dolarů podle parity kupní síly (Světová banka, CC BY 4.0).\n'
                  "export const ULICE_ZEMI = '" + ';'.join(radky) + "';\n")
    print(len(radky), 'zemí')


main()
