"""Počty obyvatel velkoměst podle OSN (World Urbanization Prospects 2025, města podle stupně urbanizace).

Natural Earth má počty asi z roku 2010 a každý z jiného zdroje – minihra „Které město má víc obyvatel?“
pak někdy vyhodnotí odpověď špatně. Tady se každé město z data/mesta.json spáruje s městem OSN
(stejné jméno do 50 km od bodu) a dostane odhad pro rok 2025.

Spuštění: python3 tools/build_mesta_osn.py <WUP2025-F21-DEGURBA-Cities_Pop.xlsx>
Zapíše tools/mesta_osn2025.json (malý výtah, z něj bere čísla i tools/build_data.py) a upraví data/mesta.json.
Zdroj: UN DESA, Population Division (2025). World Urbanization Prospects 2025, CC BY 3.0 IGO.
"""
import json
import math
import re
import sys
import unicodedata
import zipfile
from collections import Counter
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
M = '{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'
ROK = '2025'
# Jiný přepis jména u OSN (Konakry je u OSN „Coyah (Conacry)“).
ALIASY = {'Konakry': ['Conacry']}
# Hlavní města, kde OSN počítá celé souměstí a číslo je víc než pětkrát větší než staré „i s okolím“ z Natural Earth –
# ověřeno ručně: Kuala Lumpur s Klangským údolím, Ammán se Zarkou, Islámábád s Rávalpindí, Kolombo s Kotte.
PRIJMOUT = {'Kuala Lumpur', 'Ammán', 'Islámábád', 'Kolombo'}


def klice(feats):
    """Klíč města ve výtahu: jméno|stát, u dvou stejnojmenných měst v jednom státě (Su-čou) i zeměpisná délka."""
    pocet = Counter(f"{f['properties']['name']}|{f['properties']['id']}" for f in feats)

    def klic(f):
        k = f"{f['properties']['name']}|{f['properties']['id']}"
        return f"{k}|{f['geometry']['coordinates'][0]:.1f}" if pocet[k] > 1 else k
    return klic


def mesta_osn(cesta):
    z = zipfile.ZipFile(cesta)
    ss = [''.join(t.text or '' for t in si.iter(M + 't')) for si in ET.fromstring(z.read('xl/sharedStrings.xml')).findall(M + 'si')]
    hlavicka, vysledek = None, []
    for _, el in ET.iterparse(z.open('xl/worksheets/sheet2.xml')):
        if el.tag != M + 'row':
            continue
        radek = {}
        for c in el.findall(M + 'c'):
            v = c.find(M + 'v')
            t = v.text if v is not None else ''
            if c.get('t') == 's' and t:
                t = ss[int(t)]
            radek[re.sub(r'\d', '', c.get('r'))] = t
        el.clear()
        if hlavicka is None:
            hlavicka = {v: k for k, v in radek.items()}
            continue
        pop = radek.get(hlavicka[ROK])
        if not pop:
            continue
        vysledek.append({'iso': radek[hlavicka['ISO3_Code']], 'jmeno': radek[hlavicka['City_Name']],
                         'lon': float(radek[hlavicka['PWCent_Longitude']]), 'lat': float(radek[hlavicka['PWCent_Latitude']]),
                         'pop': round(float(pop) * 1000)})
    return vysledek


def norm(s):
    s = unicodedata.normalize('NFKD', s or '').encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]', '', s)


def km(a, b):
    la1, la2 = math.radians(a[1]), math.radians(b[1])
    d = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin(math.radians(b[0] - a[0]) / 2) ** 2
    return 6371 * 2 * math.asin(math.sqrt(d))


def jmena_ne(p):
    vse = [p.get('NAME'), p.get('NAMEASCII'), p.get('NAMEPAR'), p.get('MEGANAME'), p.get('LS_NAME')]
    vse += (p.get('NAMEALT') or '').split('|')
    return {n for n in (norm(x) for x in vse) if len(n) >= 4}


def shoda(jmena, osn):
    o = norm(osn)
    return any(n == o or (len(o) >= 4 and (n in o or o in n)) for n in jmena)


def main():
    osn = mesta_osn(sys.argv[1])
    ne = {}
    for f in json.loads((ROOT / 'tools' / 'zdroje' / 'ne_10m_populated_places.geojson').read_text())['features']:
        p = f['properties']
        ne[(round(p['LONGITUDE'], 4), round(p['LATITUDE'], 4))] = p
    cesta = ROOT / 'data' / 'mesta.json'
    data = json.loads(cesta.read_text())
    vybrane, bez = {}, []
    # 1. stejné jméno do 50 km
    for f in data['features']:
        p, bod = f['properties'], f['geometry']['coordinates']
        jm = jmena_ne(ne.get((round(bod[0], 4), round(bod[1], 4)), {})) | {norm(p['name'])}
        jm |= {norm(x) for x in ALIASY.get(p['name'], [])}
        kandidati = sorted((km(bod, (o['lon'], o['lat'])), i) for i, o in enumerate(osn) if abs(o['lat'] - bod[1]) < 1 and shoda(jm, o['jmeno']))
        kandidati = [k for k in kandidati if k[0] <= 50]
        if kandidati:
            vybrane[p['mid']] = kandidati[0][1]
    # Jen shoda jména: podle polohy by se k městu přiřadilo sousední předměstí (Birmingham → Homewood).
    bez = [f['properties']['name'] for f in data['features'] if f['properties']['mid'] not in vybrane]
    vytah, klic = {}, klice(data['features'])
    for f in data['features']:
        p = f['properties']
        if p['mid'] in vybrane:
            o = osn[vybrane[p['mid']]]
            # OSN počítá „město“ jinde jako celé souměstí (Jakarta), jinde jen jádro (Chicago, Benátky) –
            # hodnoty víc než dvakrát menší než dosavadní (i s okolím) necháme být.
            if 0.5 <= o['pop'] / max(p['pop'], 1) <= 5 or p['name'] in PRIJMOUT:
                vytah[klic(f)] = o['pop']
            elif '--ukaz' in sys.argv:
                print(f"  ponechano {p['name']:22} {p['id']} {p['pop']:>11,} (OSN {o['pop']:>11,} {o['jmeno']})")
    (ROOT / 'tools' / 'mesta_osn2025.json').write_text(json.dumps(dict(sorted(vytah.items())), ensure_ascii=False, indent=0) + '\n')
    pouzij_osn(data['features'], vytah)
    cesta.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')))
    print(f'Spárováno {len(vytah)} z {len(data["features"])} měst; bez páru {len(bez)}: {", ".join(bez[:40])}…')


def pouzij_osn(feats, vytah):
    """Počty OSN 2025 místo Natural Earth (sdílí tools/build_data.py), pak stejné řazení a čísla mid jako při sestavení."""
    klic = klice(feats)
    for f in feats:
        p = f['properties']
        k = klic(f)
        if k in vytah:
            p['pop'] = vytah[k]
            p['osn'] = 1
    feats.sort(key=lambda x: ({'hl': 0, 'hl2': 1, 'reg': 2, 'mesto': 3}[x['properties']['typ']], -x['properties']['pop']))
    for i, f in enumerate(feats):
        f['properties']['mid'] = i


if __name__ == '__main__':
    main()
