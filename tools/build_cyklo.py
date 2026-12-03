"""Cyklostezky Česka (H038): mezinárodní dálkové cyklotrasy (EuroVelo, Greenways, Panevropská) z OpenStreetMap.

Zdroj: © přispěvatelé OpenStreetMap (ODbL) přes Overpass API. Trasy se oříznou na Česko, zjednoduší
(čára stačí pro mapu do přiblížení ~10) a uloží do data/cyklostezky.json s českým názvem, popisem a délkou v Česku (km).
Mezipaměť dotazu je v tools/zdroje/cyklo.json (není v gitu).
"""
import json
import math
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

from shapely.geometry import LineString, MultiLineString, mapping, shape
from shapely.ops import linemerge, unary_union

sys.path.insert(0, str(Path(__file__).parent))
from build_data import geojson_feature  # noqa: E402


def delka_km(cara):
    """Délka čáry po povrchu Země (haversine) v km."""
    s = 0.0
    body = list(cara.coords)
    for (x1, y1), (x2, y2) in zip(body, body[1:]):
        f1, f2 = math.radians(y1), math.radians(y2)
        d = math.sin((f2 - f1) / 2) ** 2 + math.cos(f1) * math.cos(f2) * math.sin(math.radians(x2 - x1) / 2) ** 2
        s += 2 * 6371.0088 * math.asin(math.sqrt(d))
    return s

UA = 'AtlasSvetaGlobus/1.0 (static educational website)'
OVERPASS = 'https://overpass-api.de/api/interpreter'
TOOLS = Path(__file__).parent
CACHE = TOOLS / 'zdroje' / 'cyklo.json'
VYSTUP = TOOLS.parent / 'data' / 'cyklostezky.json'

# Trasa → relace OSM (české úseky), název a popis pro kartu.
TRASY = [
    ('EV7', [2775754], 'EuroVelo 7 – Labská stezka', 'Část „Sluneční trasy“ z Norska až na Maltu. U nás vede podél Labe a Vltavy – z Prahy až do Německa k Drážďanům.'),
    ('EV4', [2764193], 'EuroVelo 4 – Trasa střední Evropou', 'Dálková trasa z francouzského přístavu Roscoff až na Ukrajinu. Česko projíždí od západu na východ.'),
    ('EV9', [2766144], 'EuroVelo 9 – Jantarová stezka', 'Vede od Baltského moře v Polsku až k Jaderskému moři. U nás přes Jeseníky, Olomouc a Brno k Břeclavi.'),
    ('EV13', [7471328, 7486666, 7492892, 7526185, 8635357], 'EuroVelo 13 – Stezka železné opony', 'Vede podél bývalé železné opony, kde dřív byla přísně střežená hranice. Dnes je to klidná trasa přírodou podél hranic s Německem a Rakouskem.'),
    ('GW P-W', [108494], 'Greenways Praha – Vídeň', 'Zelená stezka z Prahy do Vídně přes jižní Čechy a Moravu – kolem zámků, rybníků a starých městeček.'),
    ('GW K-M-W', [2110268], 'Greenways Kraków – Morava – Vídeň', 'Zelená stezka z polského Krakova přes Moravu do Vídně – podél řek, vinic a hradů.'),
    ('PAN', [2070286], 'Panevropská cyklostezka', 'Dálková trasa z Paříže do Prahy – v Česku vede ze západu přes Plzeňsko.'),
]


def stahni():
    if CACHE.exists():
        return json.loads(CACHE.read_text())
    ids = ','.join(str(i) for _, rel, _, _ in TRASY for i in rel)
    dotaz = f'[out:json][timeout:300];relation(id:{ids});out geom;'
    for pokus in range(5):
        try:
            req = urllib.request.Request(OVERPASS, data=urllib.parse.urlencode({'data': dotaz}).encode(), headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=360) as r:
                d = json.load(r)
            CACHE.parent.mkdir(exist_ok=True)
            CACHE.write_text(json.dumps(d))
            return d
        except Exception as e:  # noqa: BLE001 – Overpass bývá přetížený
            print('  znovu', e)
            time.sleep(20 * (pokus + 1))
    raise RuntimeError('Overpass')


def main():
    d = stahni()
    rel = {e['id']: e for e in d['elements'] if e['type'] == 'relation'}
    cesko = unary_union([shape(f['geometry']) for f in json.loads((TOOLS.parent / 'data' / 'cesko_obrys.json').read_text())['features']]).buffer(0.01)
    out = []
    for ref, ids, nazev, popis in TRASY:
        cary = []
        for i in ids:
            for m in rel.get(i, {}).get('members', []):
                if m.get('type') == 'way' and m.get('geometry'):
                    body = [(g['lon'], g['lat']) for g in m['geometry']]
                    if len(body) > 1:
                        cary.append(LineString(body))
        if not cary:
            print('  bez geometrie:', ref)
            continue
        g = linemerge(unary_union(cary)).intersection(cesko)
        # Délka v Česku (K284): z nezjednodušené čáry, jen kousky delší než ~1 km, zaokrouhlená na desítky km.
        km = round(sum(delka_km(x) for x in getattr(g, 'geoms', [g]) if x.geom_type == 'LineString' and x.length > 0.01) / 10) * 10
        g = g.simplify(0.0015, preserve_topology=False)
        dily = [x for x in getattr(g, 'geoms', [g]) if x.geom_type == 'LineString' and x.length > 0.01]
        if not dily:
            continue
        g = MultiLineString(dily) if len(dily) > 1 else dily[0]
        delka = sum(x.length for x in dily)
        out.append(geojson_feature(g, {'ref': ref, 'n': nazev, 'popis': popis, 'km': km}, 4))
        print(f'{ref}: {len(dily)} úseků, {delka:.1f}°, {km} km')
    VYSTUP.write_text(json.dumps({'type': 'FeatureCollection', 'features': out}, ensure_ascii=False, separators=(',', ':')))
    print(f'{len(out)} tras, {VYSTUP.stat().st_size / 1000:.0f} kB')


if __name__ == '__main__':
    main()
