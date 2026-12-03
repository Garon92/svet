#!/usr/bin/env python3
"""Okresní města (K159) do data/cesko_okresy.json – tečka s názvem pro každé okresní město (vrstva „mesto“).

Okresní město má stejné jméno jako okres; okresy Praha-východ a Praha-západ mají za okresní město Prahu, Brno-město
a Brno-venkov Brno, Plzeň-město, Plzeň-jih a Plzeň-sever Plzeň a Ostrava-město Ostravu (jako OKRESNI_MESTA
v assets/app.js). Poloha je z obcí v data/cesko_obce.json (Wikidata): obec toho jména v tom okrese, jinak největší
obec toho jména. Každé město je jen jednou (Brno, Plzeň a Praha mají jednu tečku). Skript jde spustit opakovaně –
staré tečky nahradí; po tools/build_okresy.py ho spusť znovu: python3 tools/okresni_mesta.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ZVLASTNI = {'Praha-východ': 'Praha', 'Praha-západ': 'Praha', 'Brno-město': 'Brno', 'Brno-venkov': 'Brno',
            'Plzeň-město': 'Plzeň', 'Plzeň-jih': 'Plzeň', 'Plzeň-sever': 'Plzeň', 'Ostrava-město': 'Ostrava'}


def main():
    cesta = ROOT / 'data' / 'cesko_okresy.json'
    okresy = json.loads(cesta.read_text())
    obce = json.loads((ROOT / 'data' / 'cesko_obce.json').read_text())
    jmena_okresu = [o[0] for o in obce['okresy']]
    mesta = {}
    for f in okresy['features']:
        p = f['properties']
        if not p.get('km2'):
            continue
        mesto = 'Praha' if p.get('praha') else ZVLASTNI.get(p['n'], p['n'])
        if mesto in mesta:
            continue
        kandidati = [o for o in obce['obce'] if o[0] == mesto]
        assert kandidati, f'okresní město {mesto} chybí v cesko_obce.json'
        v_okrese = [o for o in kandidati if 0 <= o[5] < len(jmena_okresu) and jmena_okresu[o[5]] == p['n']]
        o = max(v_okrese or kandidati, key=lambda x: x[3])
        mesta[mesto] = [round(o[1], 4), round(o[2], 4)]
    okresy['features'] = [f for f in okresy['features'] if f['properties'].get('vrstva') != 'mesto'] + [
        {'type': 'Feature', 'properties': {'vrstva': 'mesto', 'n': n}, 'geometry': {'type': 'Point', 'coordinates': b}}
        for n, b in sorted(mesta.items())]
    cesta.write_text(json.dumps(okresy, ensure_ascii=False, separators=(',', ':')))
    print(f'{len(mesta)} okresních měst → {cesta.relative_to(ROOT)}')


if __name__ == '__main__':
    main()
