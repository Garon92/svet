#!/usr/bin/env python3
"""Tvary rekordů pro kvíz „Rekordy Země / Česka“ → data/rekordy_tvary.json.

Nejdelší řeka, největší stát nebo poušť nejsou jeden bod. Kvíz proto u nich počítá vzdálenost
kliknutí od skutečného tvaru (od řeky, od hranice státu, od pobřeží jezera…) a po odpovědi celý
tvar ukáže. Rekordy, které tu nejsou (hory, vodopády, budovy), zůstávají bodem s poloměrem.

Zdroje jsou data glóbu: řeky a jezera z Natural Earth (reky.json, jezera.json), státy
(staty_hruby.json), pohoří (pohori.json), přírodní krajiny (biomy.json) a řeky Česka (cesko_reky.json).

Spuštění (z kořene repozitáře, Python se shapely):
    python3 tools/build_rekordy_tvary.py
"""
import json
from pathlib import Path

import shapely
from shapely.geometry import LineString, MultiPolygon, Point, Polygon, box, mapping, shape
from shapely.ops import linemerge, unary_union

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / 'data'


def nacti(soubor):
    return json.loads((DATA / soubor).read_text())


def reka(data, *nazvy):
    casti = [shape(f['geometry']) for f in data['features'] if f['properties'].get('name') in nazvy]
    assert casti, nazvy
    return linemerge(unary_union(casti))


def stat(data, kod):
    return next(shape(f['geometry']) for f in data['features'] if f['properties']['id'] == kod)


def jezero(data, lon, lat):
    bod = Point(lon, lat)
    return next(shape(f['geometry']) for f in data['features'] if shape(f['geometry']).contains(bod))


def biom(data, bid, oriz, odecti=None):
    g = unary_union([shape(f['geometry']) for f in data['features'] if f['properties']['bid'] == bid]).intersection(oriz)
    if odecti is not None:
        g = g.difference(odecti)
    # Jen větší kusy – drobné ostrůvky by v mapě i ve výpočtu jen překážely.
    casti = [p for p in getattr(g, 'geoms', [g]) if isinstance(p, Polygon) and p.area > 0.4]
    return unary_union(casti)


def voda(souse, oblast, *semena):
    """Souvislá voda v oblasti, která obsahuje některý ze zadaných bodů (ne Karibik, Hudsonův záliv ani jezera)."""
    zbytek = oblast.difference(souse)
    return unary_union([p for p in getattr(zbytek, 'geoms', [zbytek]) if any(p.contains(Point(*s)) for s in semena)])


def tichy_ocean(souse):
    """Tichý oceán = moře mezi Asií, Austrálií a Amerikou (bez Indického oceánu u Austrálie)."""
    zapad = box(99, -60, 180, 66).difference(box(99, -60, 146.9, -8.5))
    vychod = box(-180, -60, -67.3, 66)
    return unary_union([voda(souse, zapad, (170, 0)), voda(souse, vychod, (-150, 0))])


def zaokrouhli(g, mista):
    return shapely.set_precision(g, 10 ** -mista)


def bez_drobnosti(g, ostrov=0.0, dira=0.0):
    """Bez malých ostrovů (plocha ve čtverečních stupních) a bez děr – ostrov v oceánu se počítá k oceánu."""
    if not isinstance(g, (Polygon, MultiPolygon)):
        return g
    casti = [Polygon(p.exterior, [r for r in p.interiors if dira and Polygon(r).area >= dira]) for p in getattr(g, 'geoms', [g])]
    vetsi = [p for p in casti if p.area >= ostrov] or [max(casti, key=lambda p: p.area)]
    return unary_union(vetsi)


def main():
    reky = nacti('reky.json')
    staty = nacti('staty_hruby.json')
    jezera = nacti('jezera.json')
    pohori = nacti('pohori.json')
    biomy = nacti('biomy.json')
    cz_reky = nacti('cesko_reky.json')
    # Souš = všechny státy dohromady (Kaspické moře ani oceány v nich nejsou).
    souse = unary_union([shape(f['geometry']).buffer(0) for f in staty['features']])

    # id rekordu → (tvar, zjednodušení ve stupních, tolerance v km, nejmenší ostrov v °², nejmenší díra v °²)
    tvary = {
        'nil': (reka(reky, 'Nil', 'Bílý Nil', 'Modrý Nil'), 0.03, 300),
        'amazonka': (reka(reky, 'Amazonka'), 0.03, 300),
        'kaspicke': (voda(souse, box(45, 35, 56, 48), (50.5, 41.5)), 0.05, 150, 0.5),
        'bajkal': (jezero(jezera, 108.0, 53.5), 0.03, 120),
        'rusko': (stat(staty, 'RUS'), 0.2, 150, 2.0),
        'gronsko': (stat(staty, 'GRL'), 0.2, 150, 0.5),
        'indie': (stat(staty, 'IND'), 0.08, 150, 0.3),
        'sahara': (biom(biomy, 13, box(-17.5, 14.5, 35.0, 33.5)), 0.2, 200, 1.0, 1.0),
        'atacama': (biom(biomy, 13, box(-72.5, -30.5, -68.0, -16.5)), 0.05, 150),
        # Amazonie bez pralesů na tichomořské straně And (Chocó).
        'amazonie': (biom(biomy, 1, box(-79.5, -18.5, -44.0, 9.0), box(-82, -1.5, -76.4, 9.5)), 0.2, 200, 1.0, 1.0),
        'tibet': (biom(biomy, 10, box(73.0, 27.0, 104.0, 40.0)), 0.15, 200, 1.0, 1.0),
        'andy': (unary_union([shape(f['geometry']) for f in pohori['features'] if f['properties'].get('name') == 'Andy']), 0.08, 250, 0.3),
        'utes': (LineString([(142.6, -10.7), (143.5, -12.5), (144.0, -14.0), (145.3, -15.4), (146.2, -17.0), (147.5, -18.6),
                             (149.0, -19.8), (150.5, -20.8), (151.8, -22.2), (152.8, -23.6)]), 0, 250),
        'tichy': (tichy_ocean(souse), 0.6, 300, 4.0),
        'vltava': (reka(cz_reky, 'Vltava'), 0.004, 12),
    }
    rekordy = {f['properties']['id'] for f in nacti('rekordy.json')['features']}
    features = []
    for rid, (g, tol, km, *drobnosti) in tvary.items():
        assert rid in rekordy, rid
        assert not g.is_empty, rid
        g = bez_drobnosti(g, *drobnosti)
        if tol:
            g = g.simplify(tol, preserve_topology=True)
        if isinstance(g, (Polygon, MultiPolygon)):
            g = g.buffer(0)
        g = zaokrouhli(g, 3 if km < 50 else 2)
        features.append({'type': 'Feature', 'properties': {'id': rid, 'tol': km}, 'geometry': mapping(g)})
        bodu = len(shapely.get_coordinates(g))
        print(f'{rid:10} {g.geom_type:16} {bodu:5} bodů, tolerance {km} km')
    out = DATA / 'rekordy_tvary.json'
    out.write_text(json.dumps({'type': 'FeatureCollection', 'features': features}, ensure_ascii=False, separators=(',', ':')))
    print(f'{out.relative_to(ROOT)}: {out.stat().st_size // 1024} kB')


if __name__ == '__main__':
    main()
