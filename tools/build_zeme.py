"""Historické země Česka (H083): Čechy, Morava a Slezsko.

Hranice zemí se skládají z obcí: každá obec má ve Wikidatech (CC0) vlastnost „historická země“ (P6885)
a její plocha je z RÚIAN – ČÚZK (CC BY 4.0). Obce stejné země se sloučí a rozdělí obrys Česka
(data/cesko_obrys.json), aby země přesně navazovaly na hranici státu na mapě. Hranice je tak přibližná
na úroveň obcí (obec rozdělená mezi dvě země – Ostrava, Frýdek-Místek – patří celá k jedné).

Výstup data/cesko_zeme.json: tři plochy zemí, body pro popisky a čáry hranic mezi zeměmi.
Mezipaměť stažených dat je v tools/zdroje/ (není v gitu).
"""
import json
import sys
import time
import urllib.parse
import urllib.request
from collections import Counter
from pathlib import Path

import shapely
from pyproj import Geod
from shapely.geometry import shape
from shapely.ops import unary_union

sys.path.insert(0, str(Path(__file__).parent))
from build_data import geojson_feature, label_point  # noqa: E402

UA = 'AtlasSvetaGlobus/1.0 (static educational website)'
RUIAN = 'https://ags.cuzk.cz/arcgis/rest/services/RUIAN/MapServer'
WIKIDATA = 'https://query.wikidata.org/sparql'
TOOLS = Path(__file__).parent
DATA = TOOLS.parent / 'data'
ZDROJE = TOOLS / 'zdroje'
GEOD = Geod(ellps='WGS84')

# Hodnota „historická země“ z Wikidat → jedna ze tří zemí. Moravské enklávy ve Slezsku (patřily k Moravě) se pro
# dětskou mapu přidají ke Slezsku, ve kterém leží – jako na školních mapách. Kousky Dolních Rakous připojené
# roku 1920 (Valticko, Vitorazsko) se přidají k zemi, ke které dnes patří okolí.
ZEME = {'Čechy': 'cechy', 'Morava': 'morava', 'Moravské enklávy ve Slezsku': 'slezsko', 'Valašsko': 'morava',
        'Slovensko': 'morava', 'České Slezsko': 'slezsko', 'Slezsko': 'slezsko', 'Horní Slezsko': 'slezsko'}
PREDNOST = ['slezsko', 'morava', 'cechy']  # obec, kterou Wikidata řadí do dvou zemí
VYJIMKY = {'554821': 'morava'}  # Ostrava – historické centrum (Moravská Ostrava) je na Moravě
NAZVY = {'cechy': 'Čechy', 'morava': 'Morava', 'slezsko': 'Slezsko'}
WIKI = {'cechy': 'Čechy', 'morava': 'Morava', 'slezsko': 'České Slezsko'}


def stahni(url, data=None, pokusy=4):
    for i in range(pokusy):
        try:
            req = urllib.request.Request(url, data=data, headers={'User-Agent': UA, 'Accept': 'application/json, application/sparql-results+json'})
            with urllib.request.urlopen(req, timeout=300) as r:
                return json.load(r)
        except Exception as e:  # noqa: BLE001 – služby občas spadnou, zkusí se znovu
            if i == pokusy - 1:
                raise
            print(f'  znovu ({e})')
            time.sleep(5 * (i + 1))


def obce_plochy():
    cache = ZDROJE / 'zeme_obce.json'
    if cache.exists():
        return json.loads(cache.read_text())
    q = urllib.parse.urlencode({'where': '1=1', 'outFields': 'kod,nazev', 'f': 'geojson', 'outSR': 4326,
                                'maxAllowableOffset': 0.0002, 'geometryPrecision': 5, 'returnGeometry': 'true'})
    d = stahni(f'{RUIAN}/12/query?{q}')
    ZDROJE.mkdir(exist_ok=True)
    cache.write_text(json.dumps(d))
    return d


def zeme_obci():
    cache = ZDROJE / 'zeme_wikidata.json'
    if cache.exists():
        return json.loads(cache.read_text())
    dotaz = '''SELECT ?kod ?zemeLabel WHERE { ?o wdt:P7606 ?kod . ?o wdt:P6885 ?zeme .
      SERVICE wikibase:label { bd:serviceParam wikibase:language "cs". } }'''
    d = stahni(WIKIDATA, urllib.parse.urlencode({'query': dotaz}).encode())
    vysl = {}
    for b in d['results']['bindings']:
        vysl.setdefault(b['kod']['value'], []).append(b['zemeLabel']['value'])
    ZDROJE.mkdir(exist_ok=True)
    cache.write_text(json.dumps(vysl, ensure_ascii=False))
    return vysl


def km2(g):
    return round(abs(GEOD.geometry_area_perimeter(g)[0]) / 1e6)


def main():
    obce = obce_plochy()['features']
    wd = zeme_obci()
    print(f'{len(obce)} obcí, {len(wd)} se zemí ve Wikidatech')
    geom = {}
    zeme = {}
    for f in obce:
        kod = str(f['properties']['kod'])
        geom[kod] = shape(f['geometry']).buffer(0)
        moznosti = {ZEME[z] for z in wd.get(kod, []) if z in ZEME}
        if not moznosti and wd.get(kod):
            # Dolní Rakousy (Valticko na jihu Moravy, Vitorazsko v jižních Čechách) – podle polohy.
            moznosti = {'morava' if geom[kod].centroid.x > 15.5 else 'cechy'}
        if kod in VYJIMKY:
            zeme[kod] = VYJIMKY[kod]
        elif moznosti:
            zeme[kod] = next(z for z in PREDNOST if z in moznosti)
    # Obce bez údaje: podle sousedů (opakovaně, než se doplní všechny).
    strom = shapely.STRtree(list(geom.values()))
    kody = list(geom)
    for _ in range(5):
        chybi = [k for k in kody if k not in zeme]
        if not chybi:
            break
        for k in chybi:
            sousedi = [kody[i] for i in strom.query(geom[k], predicate='intersects') if kody[i] != k and kody[i] in zeme]
            if sousedi:
                zeme[k] = Counter(zeme[s] for s in sousedi).most_common(1)[0][0]
    print('bez země:', [k for k in kody if k not in zeme], Counter(zeme.values()))
    # Sjednotit obce každé země (zavřít drobné škvíry mezi zjednodušenými obcemi) a rozdělit obrys Česka.
    cesko = unary_union([shape(f['geometry']) for f in json.loads((DATA / 'cesko_obrys.json').read_text())['features']]).buffer(0)
    spojene = {z: unary_union([geom[k] for k in kody if zeme.get(k) == z]).buffer(0.0008).buffer(-0.0008) for z in NAZVY}
    # Morava dostane zbytek – škvíry podél obou jejích hranic tak nezůstanou prázdné.
    slezsko = spojene['slezsko'].intersection(cesko)
    cechy = spojene['cechy'].intersection(cesko).difference(slezsko)
    morava = cesko.difference(cechy).difference(slezsko)
    casti = {'cechy': cechy, 'morava': morava, 'slezsko': slezsko}
    # Každá země jen jedním kusem jako na školní mapě: ostrůvky jedné země uvnitř jiné (obce, které Wikidata řadí
    # jinam – třeba část Harrachova, dřív pruské Slezsko) připadnou zemi, se kterou mají nejdelší společnou hranici.
    dily = [(z, p) for z, g in casti.items() for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon']
    hlavni = {z: max((p for zz, p in dily if zz == z), key=lambda p: p.area) for z in casti}
    nove = {z: [hlavni[z]] for z in casti}
    for z, p in dily:
        if p is hlavni[z] or km2(p) < 1:
            continue  # drobné zbytky po rozdělení (pod 1 km²) zahodit – zaplní je sousední země níž
        kam = max((zz for zz in casti if zz != z), key=lambda zz: p.boundary.intersection(hlavni[zz].buffer(0.002)).length)
        nove[kam].append(p)
    slezsko = unary_union(nove['slezsko']).buffer(0)
    cechy = unary_union(nove['cechy']).buffer(0).difference(slezsko)
    morava = cesko.difference(cechy).difference(slezsko)
    casti = {'cechy': cechy, 'morava': morava, 'slezsko': slezsko}
    for z, g in casti.items():
        casti[z] = max(getattr(g, 'geoms', [g]), key=lambda p: p.area) if g.geom_type == 'MultiPolygon' else g
    simple = dict(zip(casti, shapely.coverage_simplify(list(casti.values()), tolerance=0.006, simplify_boundary=True)))
    out = []
    for z, g in simple.items():
        lp = label_point(g)
        out.append(geojson_feature(g, {'id': z, 'n': NAZVY[z], 'km2': km2(casti[z]), 'wiki': WIKI[z], 'x': round(lp.x, 3), 'y': round(lp.y, 3)}, 4))
        out.append(geojson_feature(lp, {'vrstva': 'popisek', 'id': z, 'n': NAZVY[z]}, 3))
    # Hranice mezi zeměmi (bez hranice státu) – čárkovaná čára.
    for a, b in [('cechy', 'morava'), ('cechy', 'slezsko'), ('morava', 'slezsko')]:
        cara = shapely.line_merge(shapely.set_precision(simple[a], 1e-5).boundary.intersection(shapely.set_precision(simple[b], 1e-5).boundary))
        if not cara.is_empty:
            out.append(geojson_feature(cara, {'vrstva': 'hranice', 'mezi': f'{a}-{b}'}, 4))
    (DATA / 'cesko_zeme.json').write_text(json.dumps({'type': 'FeatureCollection', 'features': out}, ensure_ascii=False, separators=(',', ':')))
    print({z: km2(casti[z]) for z in casti}, f'{(DATA / "cesko_zeme.json").stat().st_size / 1000:.0f} kB')


if __name__ == '__main__':
    main()
