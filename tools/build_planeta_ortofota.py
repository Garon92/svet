#!/usr/bin/env python3
"""Území, pro která mají úřady vlastní letecké snímky (assets/planeta/ortofota-uzemi.js).

Hranice zemí, spolkových zemí a krajů jsou z Natural Earth 1 : 10 mil. (public domain).
Hra podle nich jen vybírá, kterého úřadu se zeptat první. Chyba hranice do dvou
kilometrů nevadí: u kraje území se zeptá i souseda a prázdná místa jím doplní.

Spuštění (potřebuje shapely): python3 tools/build_planeta_ortofota.py
"""
import json
import urllib.request
from pathlib import Path

from shapely.geometry import box, shape
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'tools' / 'zdroje'
NE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/'
UA = 'AtlasSvetaGlobus/1.0 (static educational website)'

# Zdroj → kódy států (ISO 3166-1 alpha-3), jejich částí (ISO 3166-2) nebo názvy
# italských krajů, „bez“ některou část vynechá. Klíče odpovídají seznamu v
# assets/planeta/ortofota.js. Výřez omezuje území na obdélník [západ, jih, východ,
# sever], třeba na město. Hrubost ve stupních je u velkých zemí s členitým
# pobřežím vyšší, aby soubor nenarostl.
# Celosvětový zdroj obrys nepotřebuje, v seznamu je jen kvůli týdenní kontrole.
UZEMI = {k: u for k, u in json.loads((ROOT / 'tools' / 'planeta-ortofota.json').read_text()).items() if not u.get('svet')}


def zdroj(name):
    path = SRC / f'{name}.geojson'
    if not path.exists():
        SRC.mkdir(parents=True, exist_ok=True)
        print('Stahuji', name, flush=True)
        with urllib.request.urlopen(urllib.request.Request(NE + name + '.geojson', headers={'User-Agent': UA}), timeout=300) as r:
            path.write_bytes(r.read())
    return json.loads(path.read_text())['features']


def main():
    casti = {}
    for f in zdroj('ne_10m_admin_1_states_provinces'):
        p, g = f['properties'], shape(f['geometry'])
        for k in {p['iso_3166_2'], p['adm0_a3'], p['adm0_a3'] == 'ITA' and p['region']}:
            casti.setdefault(k, []).append((p['iso_3166_2'], g if g.is_valid else g.buffer(0)))
    vysledek, bodu = {}, 0
    for klic, u in UZEMI.items():
        chybi = [k for k in u['casti'] if k not in casti]
        assert not chybi, f'{klic}: neznámá území {chybi}'
        g = unary_union([g for k in u['casti'] for kod, g in casti[k] if kod not in u.get('bez', [])])
        if u.get('vyrez'):
            g = g.intersection(box(*u['vyrez']))
        # Území přesahuje asi o kilometr do moře i k sousedům, drobné zálivy zaniknou.
        h = u.get('hrubost', .012)
        g = g.buffer(h).simplify(h)
        dily = sorted(getattr(g, 'geoms', [g]), key=lambda d: -d.area)
        kruhy = []
        for d in dily:
            body = [round(v * 100) for bod in d.exterior.coords[:-1] for v in bod[:2]]
            kruhy.append(body)
            bodu += len(body) // 2
        vysledek[klic] = kruhy
    radky = ',\n'.join(f'  {json.dumps(k)}: {json.dumps(v, separators=(",", ":"))}' for k, v in vysledek.items())
    cil = ROOT / 'assets' / 'planeta' / 'ortofota-uzemi.js'
    cil.write_text('// Vytváří tools/build_planeta_ortofota.py. Hranice: Natural Earth, public domain.\n'
                   '// Zdroj → obrysy území, dvojice délka a šířka v setinách stupně.\n'
                   f'export const UZEMI = {{\n{radky}\n}};\n')
    print(f'{len(vysledek)} území, {bodu} bodů, {cil.stat().st_size / 1000:.0f} kB')


if __name__ == '__main__':
    main()
