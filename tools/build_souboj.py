#!/usr/bin/env python3
"""Mapy pro hru „Souboj o mapu“ → data/souboj.json.

Pro každou mapu (kraje Česka, Evropa, Afrika, Asie, Amerika, Austrálie a Oceánie, svět) seznam území,
kdo s kým sousedí a bod pro značku hlavního města hráče. Sousedí ta území, která mají společnou hranici;
přes moře jsou spojená ta blízko sebe (do 250 km – Británie s Francií, Kypr s Tureckem…), jen když spojnice
nevede přes jinou pevninu. Když by nějaký ostrov nebo kus mapy zůstal odříznutý, spojí se s nejbližším
územím, ať jde dobýt celá mapa.

Zdroje jsou data glóbu: data/staty_hruby.json, staty_info.json, staty_popisky.json, cesko_kraje.json
a cesko_popisky.json.

Spuštění (z kořene repozitáře, Python se shapely):
    python3 tools/build_souboj.py
"""
import json
import math
from pathlib import Path

from shapely import STRtree
from shapely.geometry import LineString, shape
from shapely.ops import nearest_points

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / 'data'

MORE_KM = 250  # přes moře sousedí území blíž než tohle
# Svět: největší a nejznámější státy všech světadílů (a Česko).
SVET = ['RUS', 'UKR', 'FRA', 'ESP', 'SWE', 'NOR', 'DEU', 'FIN', 'POL', 'ITA', 'GBR', 'CZE', 'GRC',
        'CHN', 'IND', 'KAZ', 'SAU', 'IRN', 'MNG', 'IDN', 'PAK', 'TUR', 'JPN', 'THA',
        'DZA', 'COD', 'SDN', 'LBY', 'EGY', 'ZAF', 'NGA', 'ETH', 'KEN', 'MAR',
        'CAN', 'USA', 'MEX', 'BRA', 'ARG', 'PER', 'COL', 'CHL', 'VEN', 'BOL', 'AUS', 'NZL', 'PNG']


def nacti(soubor):
    return json.loads((DATA / soubor).read_text())


def km(a, b):
    la1, lo1, la2, lo2 = map(math.radians, (a[1], a[0], b[1], b[0]))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 6371 * 2 * math.asin(math.sqrt(h))


def vzdalenost(g1, g2):
    """Nejkratší vzdálenost dvou tvarů v km (přes nejbližší body)."""
    if g1.intersects(g2):
        return 0
    a, b = nearest_points(g1, g2)
    return km((a.x, a.y), (b.x, b.y))


def sousedstvi(tvary, zeme=None):
    """zeme = (STRtree, seznam id, seznam tvarů) všech států – spojnice přes moře nesmí vést přes jinou pevninu."""
    ids = list(tvary)
    sousede = {i: set() for i in ids}
    dist = {}
    for x in range(len(ids)):
        for y in range(x + 1, len(ids)):
            a, b = ids[x], ids[y]
            # Rychlé vyřazení: rámečky daleko od sebe (víc než ~5° = stovky km).
            ax0, ay0, ax1, ay1 = tvary[a].bounds
            bx0, by0, bx1, by1 = tvary[b].bounds
            if ax0 - 6 > bx1 or bx0 - 6 > ax1 or ay0 - 6 > by1 or by0 - 6 > ay1:
                continue
            d = vzdalenost(tvary[a], tvary[b])
            dist[(a, b)] = d
            if d <= 3:
                spojit = True
            elif zeme is None or d > MORE_KM:
                spojit = False
            else:
                # Přes moře: úsečka mezi nejbližšími body (bez kousku u břehů) nesmí přetnout jiný stát.
                pa, pb = nearest_points(tvary[a], tvary[b])
                usecka = LineString([pa, pb])
                vnitrek = usecka.interpolate(0.05, normalized=True), usecka.interpolate(0.95, normalized=True)
                usecka = LineString(vnitrek)
                strom, sid, stvary = zeme
                spojit = not any(sid[j] not in (a, b) and stvary[j].intersects(usecka) for j in strom.query(usecka))
            if spojit:
                sousede[a].add(b)
                sousede[b].add(a)
    # Odříznuté kusy (ostrovy, vzdálené světadíly) spojit s nejbližším územím jinde.
    while True:
        komponenty = []
        zbyva = set(ids)
        while zbyva:
            fronta = [zbyva.pop()]
            kus = set(fronta)
            while fronta:
                for s in sousede[fronta.pop()]:
                    if s not in kus:
                        kus.add(s)
                        zbyva.discard(s)
                        fronta.append(s)
            komponenty.append(kus)
        if len(komponenty) == 1:
            break
        komponenty.sort(key=len)
        maly = komponenty[0]
        ostatni = set(ids) - maly
        nej = min(((a, b) for a in maly for b in ostatni), key=lambda p: dist.get(p) or dist.get(p[::-1]) or vzdalenost(tvary[p[0]], tvary[p[1]]))
        sousede[nej[0]].add(nej[1])
        sousede[nej[1]].add(nej[0])
    return {i: sorted(s) for i, s in sousede.items()}


def main():
    info = nacti('staty_info.json')
    tvary_statu = {f['properties']['id']: shape(f['geometry']).buffer(0) for f in nacti('staty_hruby.json')['features']}
    body_statu = {f['properties']['id']: f['geometry']['coordinates'] for f in nacti('staty_popisky.json')['features']}
    sid = list(tvary_statu)
    stvary = [tvary_statu[i] for i in sid]
    zeme = (STRtree(stvary), sid, stvary)
    kraje = nacti('cesko_kraje.json')['features']
    tvary_kraju = {f['properties']['id']: shape(f['geometry']).buffer(0) for f in kraje}
    body_kraju = {f['properties']['id']: f['geometry']['coordinates'] for f in nacti('cesko_popisky.json')['features'] if f['properties'].get('vrstva') == 'kraj'}

    def staty(kont, minimum):
        return [i for i, s in info.items() if s.get('stat') and s.get('kont') in kont and (s.get('rozloha') or 0) >= minimum and i in tvary_statu]

    mapy = {
        'cesko': list(tvary_kraju),
        'evropa': staty(('evropa',), 1500),
        'afrika': staty(('afrika',), 5000),
        'asie': staty(('asie',), 5000),
        'amerika': staty(('severni_amerika', 'jizni_amerika'), 5000),
        'oceanie': staty(('oceanie',), 5000),
        'svet': [i for i in SVET if info.get(i, {}).get('stat') and i in tvary_statu],
    }
    vystup = {}
    for klic, uzemi in mapy.items():
        cz = klic == 'cesko'
        tvary = {i: (tvary_kraju if cz else tvary_statu)[i] for i in uzemi}
        body = {}
        for i in uzemi:
            b = (body_kraju if cz else body_statu).get(i)
            if not b:
                p = tvary[i].representative_point()
                b = [p.x, p.y]
            body[i] = [round(b[0], 3), round(b[1], 3)]
        sousede = sousedstvi(tvary, None if cz else zeme)
        vystup[klic] = {'uzemi': sorted(uzemi), 'sousede': sousede, 'body': body}
        bez = [i for i, s in sousede.items() if not s]
        print(f'{klic:8} {len(uzemi):3} území, průměrně {sum(map(len, sousede.values())) / len(uzemi):.1f} sousedů{", bez sousedů: " + ", ".join(bez) if bez else ""}')
    out = DATA / 'souboj.json'
    out.write_text(json.dumps({'mapy': vystup}, ensure_ascii=False, separators=(',', ':')))
    print(f'{out.relative_to(ROOT)}: {out.stat().st_size // 1024} kB')
    print('CZ-10:', vystup['cesko']['sousede']['CZ-10'], '| CZE ve světě:', vystup['svet']['sousede'].get('CZE'), '| GBR v Evropě:', vystup['evropa']['sousede'].get('GBR'))
    print('NZL ve světě:', vystup['svet']['sousede'].get('NZL'), '| ISL v Evropě:', vystup['evropa']['sousede'].get('ISL'), '| JPN v Asii:', vystup['asie']['sousede'].get('JPN'))


if __name__ == '__main__':
    main()
