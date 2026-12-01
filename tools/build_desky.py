#!/usr/bin/env python3
"""Tektonické desky pro vrstvu „Tektonické desky“ → data/desky.json.

Zdroj: Peter Bird (2003), PB2002 – GeoJSON z repozitáře fraxen/tectonicplates
(Open Data Commons Attribution License 1.0). Soubory se stáhnou do tools/zdroje/desky/ (mimo git).
Výstup: hranice desek jako čáry (s = 1 podsouvání / subdukce, s = 0 ostatní) a popisky hlavních desek česky.
"""
import json
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ZDROJE = ROOT / 'tools' / 'zdroje' / 'desky'
URL = 'https://raw.githubusercontent.com/fraxen/tectonicplates/master/GeoJSON/PB2002_boundaries.json'
UA = 'AtlasSvetaGlobus/1.0 (static educational website)'

# Hlavní desky česky – popisek uprostřed desky (ručně, ať neleží na hranici ani na pevnině jiné desky).
POPISKY = [
    ('Pacifická deska', [-150, 5]), ('Severoamerická deska', [-100, 50]), ('Jihoamerická deska', [-45, -20]),
    ('Euroasijská deska', [85, 55]), ('Africká deska', [20, 5]), ('Antarktická deska', [100, -66]),
    ('Indická deska', [78, 12]), ('Australská deska', [133, -26]), ('Nazca', [-88, -18]),
    ('Kokosová deska', [-97, 8]), ('Karibská deska', [-75, 15]), ('Filipínská deska', [132, 18]),
    ('Arabská deska', [46, 22]), ('Juan de Fuca', [-128, 45.5]), ('Scotia', [-45, -57.5]),
]


def stahni():
    ZDROJE.mkdir(parents=True, exist_ok=True)
    cil = ZDROJE / 'PB2002_boundaries.json'
    if not cil.exists():
        req = urllib.request.Request(URL, headers={'User-Agent': UA})
        cil.write_bytes(urllib.request.urlopen(req, timeout=60).read())
    return json.loads(cil.read_text())


def zaokrouhli(cara):
    out = []
    for lon, lat in cara:
        b = [round(lon, 2), round(lat, 2)]
        if not out or out[-1] != b:
            out.append(b)
    return out


def main():
    d = stahni()
    features = []
    for f in d['features']:
        g = f['geometry']
        cary = [g['coordinates']] if g['type'] == 'LineString' else g['coordinates']
        s = 1 if (f['properties'].get('Type') or '') == 'subduction' else 0
        for c in cary:
            c = zaokrouhli(c)
            if len(c) >= 2:
                features.append({'type': 'Feature', 'properties': {'s': s}, 'geometry': {'type': 'LineString', 'coordinates': c}})
    for nazev, bod in POPISKY:
        features.append({'type': 'Feature', 'properties': {'n': nazev}, 'geometry': {'type': 'Point', 'coordinates': bod}})
    out = ROOT / 'data' / 'desky.json'
    out.write_text(json.dumps({'type': 'FeatureCollection', 'features': features}, ensure_ascii=False, separators=(',', ':')))
    print(f'{out.relative_to(ROOT)}: {len(features)} prvků, {out.stat().st_size // 1024} kB')


if __name__ == '__main__':
    main()
