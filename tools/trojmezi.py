#!/usr/bin/env python3
"""Trojmezí z hranic států → data/trojmezi.json (řádek Trojmezí v kartě státu).

Sousední státy mají v data/staty.json společné vrcholy hranic; vrchol, který leží na hranici tří (nebo víc) států,
je trojmezí. Sporná a pronajatá území (Indeterminate, Lease) se nepočítají – kartu Kypru tak nezaplní nárazníková zóna.
Stejná trojice států se počítá jednou. Výsledek: { "CZE": [["DEU", "POL", [14.81, 50.858]], …], … }
Spouští se po změně hranic: python3 tools/trojmezi.py
"""
import json
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def main():
    staty = json.loads((ROOT / 'data' / 'staty.json').read_text())
    info = json.loads((ROOT / 'data' / 'staty_info.json').read_text())
    platne = {k for k, v in info.items() if v.get('typ') not in ('Indeterminate', 'Lease')}
    vrcholy = defaultdict(set)
    for f in staty['features']:
        sid = f['properties']['id']
        if sid not in platne:
            continue
        g = f['geometry']
        for poly in ([g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']):
            for ring in poly:
                for x, y in ring:
                    vrcholy[(round(x, 4), round(y, 4))].add(sid)
    vysledek = defaultdict(list)
    videno = set()
    for bod, ids in sorted(vrcholy.items()):
        if len(ids) < 3 or tuple(sorted(ids)) in videno:
            continue
        videno.add(tuple(sorted(ids)))
        for sid in ids:
            vysledek[sid].append([*sorted(ids - {sid}), [bod[0], bod[1]]])
    cesko = sorted('+'.join(x[:-1]) for x in vysledek.get('CZE', []))
    # Hlídka: Česko má čtyři trojmezí (Hrádek nad Nisou, Hrčava, soutok Moravy a Dyje, Trojmezná).
    assert cesko == ['AUT+DEU', 'AUT+SVK', 'DEU+POL', 'POL+SVK'], cesko
    cil = ROOT / 'data' / 'trojmezi.json'
    cil.write_text(json.dumps(dict(sorted(vysledek.items())), ensure_ascii=False, separators=(',', ':')))
    print(f'{len(videno)} trojmezí, {len(vysledek)} států → {cil.relative_to(ROOT)}')


if __name__ == '__main__':
    main()
