#!/usr/bin/env python3
"""Propojení dnešních států s mapami minulosti → data/dejiny_staty.json.

Pro každý dnešní stát a každé období map minulosti spočítá, které tehdejší státy a říše
zabíraly jeho území (a kolik procent), a obráceně pro každý stát z minulosti, které dnešní
státy na jeho území leží. Karta státu pak ukáže „🕰️ V minulosti“ a karta státu z minulosti
„Dnes je tu…“.

Zdroje: data/staty_hruby.json (dnešní státy) a data/dejiny/<rok>.json (Cliopatria, CC BY 4.0).

Vedle toho vyrobí data/dejiny_kviz.json – pro kvíz „Mapy minulosti“ v každém období několik
největších států a říší (a ty, které zabíraly Česko) se zjednodušeným tvarem.

Spuštění (z kořene repozitáře, Python se shapely):
    python3 tools/build_dejiny_staty.py
"""
import json
import math
from pathlib import Path

import shapely
from shapely import STRtree
from shapely.geometry import mapping, shape
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / 'data'

MIN_PODIL_STATU = 12  # % území dnešního státu, od kolika se tehdejší stát uvede
MIN_PODIL_RISE = 4  # % území tehdejšího státu, od kolika se dnešní stát uvede v „Dnes je tu…“
# Malé samostatné státy, které mapy minulosti nezakreslují (leží uvnitř jiného státu), a od kdy byly samostatné.
# San Marino je samostatná republika od středověku – nikdy nepatřilo Papežskému státu ani Itálii.
SAMOSTATNE = {'SMR': ('San Marino', 1300)}

# Kvíz „Mapy minulosti“: známé státy a říše v jednotlivých obdobích (názvy jako v mapách).
KVIZ = {
    117: ['Římská říše', 'Parthská říše'],
    800: ['Franská říše', 'Abbásovský chalífát', 'Byzantská říše'],
    880: ['Velkomoravská říše', 'Byzantská říše', 'Abbásovský chalífát'],
    1270: ['Mongolská říše', 'Svatá říše římská', 'České království', 'Francouzské království', 'Anglické království', 'Kastilská koruna'],
    1378: ['České království', 'Uherské království', 'Polské království', 'Svatá říše římská', 'Osmanská říše', 'Francouzské království'],
    1500: ['Incká říše', 'Aztécká říše', 'Moskevské velkoknížectví', 'Osmanská říše', 'České království', 'Kastilská koruna'],
    1648: ['Habsburská monarchie', 'Ruské carství', 'Španělské impérium', 'Osmanská říše', 'Polsko-litevská unie', 'Francouzské království'],
    1812: ['Rakouské císařství', 'Ruské impérium', 'Osmanská říše', 'Spojené státy americké', 'Španělské impérium'],
    1914: ['Rakousko-Uhersko', 'Německé císařství', 'Ruské impérium', 'Britské impérium', 'Osmanská říše', 'Spojené státy americké'],
    1925: ['Československo', 'Sovětský svaz', 'Výmarská republika', 'Italské království', 'Britské impérium'],
    1960: ['Československo', 'Sovětský svaz', 'Spojené státy americké', 'Čína', 'Polsko'],
}


def plocha(g):
    """Přibližná plocha v km² (stupně přepočtené podle zeměpisné šířky těžiště) – stačí na poměry."""
    lat = g.centroid.y
    return g.area * 111.32 ** 2 * math.cos(math.radians(lat))


def main():
    staty = [(f['properties']['id'], shape(f['geometry']).buffer(0)) for f in json.loads((DATA / 'staty_hruby.json').read_text())['features']]
    staty = [(sid, g) for sid, g in staty if not g.is_empty]
    plochy_statu = {sid: plocha(g) for sid, g in staty}
    strom = STRtree([g for _, g in staty])
    roky = sorted(int(p.stem) for p in (DATA / 'dejiny').glob('*.json'))
    vystup = {'roky': roky, 'staty': {sid: [None] * len(roky) for sid, _ in staty}, 'rise': {}}
    kviz = []
    for i, rok in enumerate(roky):
        risse = {}
        prekryv = {}  # (stát, říše) → km²
        for f in json.loads((DATA / 'dejiny' / f'{rok}.json').read_text())['features']:
            p = f['properties']
            if p.get('popisek') or p.get('risse') or 'id' not in p:
                continue
            g = shape(f['geometry']).buffer(0)
            if g.is_empty:
                continue
            rid = p['id']
            risse.setdefault(rid, {'n': p.get('n') or p.get('en'), 'ceske': bool(p.get('n')), 'g': []})['g'].append(g)
        for rid, r in risse.items():
            for g in r['g']:
                for j in strom.query(g, predicate='intersects'):
                    sid, sg = staty[j]
                    km2 = plocha(sg.intersection(g))
                    if km2 > 0:
                        prekryv[(sid, rid)] = prekryv.get((sid, rid), 0) + km2
        # Dnešní stát → tehdejší státy (nejvýš tři, od největšího podílu).
        podle_statu = {}
        for (sid, rid), km2 in prekryv.items():
            podil = round(100 * km2 / plochy_statu[sid])
            if podil >= MIN_PODIL_STATU:
                podle_statu.setdefault(sid, []).append([risse[rid]['n'], min(podil, 100), rid])
        for sid, seznam in podle_statu.items():
            vystup['staty'][sid][i] = sorted(seznam, key=lambda x: -x[1])[:3]
        for sid, (nazev, od) in SAMOSTATNE.items():
            if rok >= od and sid in vystup['staty']:
                vystup['staty'][sid][i] = [[nazev, 100, None]]
        # Tehdejší stát → dnešní státy (seřazené podle toho, kolik z něj zabírají).
        plocha_rise = {}
        for (sid, rid), km2 in prekryv.items():
            plocha_rise[rid] = plocha_rise.get(rid, 0) + km2
        dnes = {}
        for (sid, rid), km2 in prekryv.items():
            podil_rise = 100 * km2 / plocha_rise[rid]
            podil_statu = 100 * km2 / plochy_statu[sid]
            if sid in SAMOSTATNE and rok >= SAMOSTATNE[sid][1]:
                continue
            if podil_rise >= MIN_PODIL_RISE or podil_statu >= 50:
                dnes.setdefault(rid, []).append((km2, sid))
        vystup['rise'][str(rok)] = {str(rid): [sid for _, sid in sorted(seznam, reverse=True)][:12] for rid, seznam in dnes.items()}
        # Kvíz: vybrané známé státy a říše (dítě o nich slyší ve škole) – v každém období několik.
        for rid, r in risse.items():
            if r['n'] not in KVIZ.get(rok, ()):
                continue
            g = unary_union(r['g'])
            casti = sorted(getattr(g, 'geoms', [g]), key=lambda x: -x.area)
            g = unary_union([casti[0]] + [x for x in casti[1:] if x.area >= 0.5])
            g = shapely.set_precision(g.simplify(0.3, preserve_topology=True).buffer(0), 0.1)
            if not g.is_empty:
                kviz.append({'type': 'Feature', 'properties': {'rok': rok, 'id': rid, 'n': r['n'], 'dnes': vystup['rise'][str(rok)].get(str(rid), [])[:6]}, 'geometry': mapping(g)})
        print(rok, len(risse), 'států a říší')
    # Státy bez jediného záznamu vynechat.
    vystup['staty'] = {sid: v for sid, v in vystup['staty'].items() if any(v)}
    out = DATA / 'dejiny_staty.json'
    out.write_text(json.dumps(vystup, ensure_ascii=False, separators=(',', ':')))
    print(f'{out.relative_to(ROOT)}: {out.stat().st_size // 1024} kB, {len(vystup["staty"])} států')
    out = DATA / 'dejiny_kviz.json'
    out.write_text(json.dumps({'type': 'FeatureCollection', 'features': kviz}, ensure_ascii=False, separators=(',', ':')))
    print(f'{out.relative_to(ROOT)}: {out.stat().st_size // 1024} kB, {len(kviz)} otázek')
    for sid in ('CZE', 'POL', 'USA', 'IND', 'EGY'):
        print(sid, [(rok, [x[:2] for x in (v or [])]) for rok, v in zip(roky, vystup['staty'].get(sid, []))])


if __name__ == '__main__':
    main()
