#!/usr/bin/env python3
"""Mapy minulosti: státy a říše ve vybraných letech z datasetu Cliopatria (© Seshat Global History Databank, CC BY 4.0).

Vstup: tools/zdroje/cliopatria/cliopatria.geojson
       (https://github.com/Seshat-Global-History-Databank/cliopatria – cliopatria.geojson.zip rozbalit).
Výstup: data/dejiny/<rok>.json – vybarvené státy (bez překryvů) + obrysy velkých říší složených z více částí.
České názvy a články se berou z Wikidat (uložené v tools/dejiny_wikidata.json).
Spuštění: python3 tools/build_dejiny.py
"""
import json
import math
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from collections import defaultdict
from pathlib import Path

import shapely
from shapely.geometry import mapping, shape
from shapely.ops import unary_union
from shapely.strtree import STRtree

ROOT = Path(__file__).resolve().parent.parent
ZDROJ = ROOT / 'tools' / 'zdroje' / 'cliopatria' / 'cliopatria.geojson'
WD_CACHE = ROOT / 'tools' / 'dejiny_wikidata.json'
VYSTUP = ROOT / 'data' / 'dejiny'
UA = 'AtlasSvetaGlobus/1.0 (static educational website)'
ROKY = [1, 117, 800, 880, 1000, 1212, 1270, 1378, 1453, 1500, 1600, 1648, 1750, 1812, 1848, 1900, 1914, 1925, 1960, 1993]
TOLERANCE = 0.08
# Chyby ve zdroji: tvar státu zasahuje i na ostrovy jinde na světě (Kapverdy v Cliopatrii obsahují i Komory a Mayotte,
# „Saint Kitts“ leží na ostrově Saint Croix v Amerických Panenských ostrovech). Zůstanou jen části v rámečku
# (západ, jih, východ, sever); když nic nezbude, stát se vynechá.
OREZ = {'Republic of Cabo Verde': (-26, 14, -22, 18), 'Saint Kitts': (-63, 17, -62.5, 17.5)}
# Chyby Cliopatrie, které část území připojí k sousedovi: v roce 1900 „Katar“ omylem na poloostrově Musandam
# a východním pobřeží dnešních Emirátů (samotný Katar byl tehdy pod Osmany) – patřilo to k Smluvním státům;
# v roce 1453 „Oldenburkové“ přes sever Švédska a Finsko (Oldenburkové tam vládli až od roku 1457) – Kalmarská unie.
PRIPOJIT = {1900: {'Qatar Dynasty': 'Trucial States'}, 1453: {'House of Oldenburg': 'Kalmar Union'}}
# Mezery v Cliopatrii: Mexiko v letech 1913–1919 (revoluce) v datech vůbec není, hranice se přitom nezměnily –
# v roce 1914 použijeme jeho tvar z roku 1912.
DOPLNIT = {1914: [('Mexico', 1912)]}
# Státy, které v Cliopatrii v daném roce chybí úplně (v mapě by bylo prázdné místo): tvar z dnešní mapy Natural Earth.
# Komory jsou nezávislé od roku 1975; Západní Saharu po odchodu Španělů (1976) drží převážně Maroko, část fronta Polisario.
# Natural Earth kreslí většinu Západní Sahary (západně od valu) jako Maroko – bereme celé území jižně od 27° 40′ s. š.
Z_DNESNI_MAPY = {1993: [(['COM'], 'Comoros', 'Komory', 'Komory', 1975, 1862, None),
                        (['SAH', 'MAR'], 'Western Sahara', 'Západní Sahara (sporné území)', 'Západní Sahara', 1976, 266000, (-18, 20, -8, 27.6667))]}
# Území, které v Cliopatrii v daném roce nemá nikdo, ač patřilo státu: jeho tvar z jiného roku bez částí jiných států.
# Rok 1925: sever Číny a Mandžusko (pekingská vláda, mezinárodně uznaná Čínská republika) ve zdroji chybí.
VYPLNIT = {1925: [('Republic of China', 1915, 'Čína (vláda v Pekingu)', None)],
           # Rok 1900: sever Kanady (Severozápadní teritoria, arktické ostrovy) a francouzský Sahel a Sahara ve zdroji chybí,
           # ač tam Kanada a Francie už vládly (Timbuktu od roku 1894, říše Mossi od 1896) – podle roku 1914, jen v daném výřezu.
           1900: [('British Colonial Empire', 1914, None, (-142, 41, -52, 84)), ('French Africa', 1914, None, (-18, 8, 24, 38))]}

# Část státu, kterou zdroj přidal k jinému celku, jako samostatný útvar: v roce 1925 Cliopatria kreslí britské mandáty
# Palestinu, Zajordánsko a Irák jako součást „Britské Afriky“ – leží ale v Asii.
ROZDELIT = {1925: [('British Africa', (34.0, 28.5, 49.0, 38.0), 'British Mandates in the Middle East',
                    'Britské mandáty na Blízkém východě', 'Mandátní území', 1920, 1948)]}

# Dnešní území, které zdroj u státu vynechává: Grónsko bylo dánskou kolonií (od roku 1721, celý ostrov Dánsku
# přiznaly USA roku 1916) – Cliopatria do roku 1925 kreslí jen pobřeží, vnitrozemí patří ke kolonii taky.
PRIPOJIT_DNES = {r: [(['GRL'], 'Greenland')] for r in (1900, 1914, 1925)}
_EVROPA = []


def evropa():
    """Strom států z Natural Earth a u každého, zda leží v Evropě (Rusko celé)."""
    if not _EVROPA:
        ne = json.loads((ROOT / 'tools' / 'zdroje' / 'ne_10m_admin_0_countries.geojson').read_text())['features']
        _EVROPA.extend([STRtree([shapely.make_valid(shape(f['geometry'])) for f in ne]), [f['properties']['CONTINENT'] == 'Europe' for f in ne]])
    return _EVROPA


def v_evrope(bod):
    """Leží bod v Evropě (podle nejbližšího státu, Rusko jen po Ural)?"""
    strom, evropske = evropa()
    return bod.x < 60 and evropske[int(strom.nearest(bod))]


def zasahuje_do_evropy(g):
    strom, evropske = evropa()
    return any(evropske[int(i)] for i in strom.query(g, predicate='intersects'))


def plocha_km2(g):
    """Přibližná plocha ve km² (stupně² zmenšené podle zeměpisné šířky každé části)."""
    return sum(x.area * math.cos(math.radians(x.centroid.y)) * 111.32 ** 2 for x in getattr(g, 'geoms', [g]))
# Malé státy bez českého názvu ve Wikidatech (sultanáty, hrabství…): aspoň obecný český tvar, ať mají v mapě popisek.
OBECNE_NAZVY = [
    (r'^Sultanate of (.+)$', r'Sultanát \1'), (r'^(.+) Sultanate$', r'Sultanát \1'), (r'^(.+) Sunanate$', r'Sunanát \1'),
    (r'^Kingdom of (.+)$', r'Království \1'), (r'^(.+) Kingdom$', r'Království \1'), (r'^County of (.+)$', r'Hrabství \1'),
    (r'^Duchy of (.+)$', r'Vévodství \1'), (r'^Principality of (.+)$', r'Knížectví \1'), (r'^Emirate of (.+)$', r'Emirát \1'),
    (r'^Beylik of (.+)$', r'Bejlik \1'), (r'^Giudicato of (.+)$', r'Judikát \1'), (r'^Rajahnate of (.+)$', r'Rádžovství \1'),
    (r'^(.+) Empire$', r'Říše \1'),
]


def obecny_nazev(en):
    for vzor, cil in OBECNE_NAZVY:
        if re.match(vzor, en):
            return re.sub(vzor, cil, en)
    return en if not re.search(r'\b(of|the|and|Dynasty|Culture|Confederation|Colony|City)\b', en) else None
BARVY = 7


def wikidata(ids):
    cache = json.loads(WD_CACHE.read_text()) if WD_CACHE.exists() else {}
    chybi = [i for i in sorted(ids) if i and i not in cache]
    for k in range(0, len(chybi), 50):
        davka = chybi[k:k + 50]
        url = 'https://www.wikidata.org/w/api.php?' + urllib.parse.urlencode({
            'action': 'wbgetentities', 'ids': '|'.join(davka), 'props': 'labels|sitelinks', 'languages': 'cs',
            'sitefilter': 'cswiki', 'format': 'json'})
        d = None
        for pokus in range(6):
            try:
                with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=60) as r:
                    d = json.load(r)
                break
            except urllib.error.HTTPError as e:
                cekej = int(e.headers.get('Retry-After') or 0) or 10 * (pokus + 1)
                print('  Wikidata', e.code, '– čekám', cekej, 's')
                time.sleep(cekej)
            except Exception as e:  # noqa: BLE001
                print('  opakuji', e)
                time.sleep(5 * (pokus + 1))
        if d is None:
            print('  dávku přeskakuji – doplní se při dalším spuštění')
            continue
        for qid in davka:
            e = d.get('entities', {}).get(qid, {})
            cache[qid] = {
                'cs': e.get('labels', {}).get('cs', {}).get('value'),
                'wiki': e.get('sitelinks', {}).get('cswiki', {}).get('title'),
            }
        WD_CACHE.write_text(json.dumps(cache, ensure_ascii=False, indent=0))
        time.sleep(1.5)
    return cache


def zjednodus(g):
    g = shapely.make_valid(g).simplify(TOLERANCE, preserve_topology=True)
    casti = [p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon' and p.area >= 0.01]
    if not casti:
        return None
    return unary_union(casti)


def obarvi(staty):
    """Sousedé dostanou různé barvy (hladově, od největších)."""
    poradi = sorted(range(len(staty)), key=lambda i: -staty[i]['geom'].area)
    obalky = [shapely.prepared.prep(s['geom'].buffer(0.15)) for s in staty]
    barva = {}
    for i in poradi:
        pouzite = {barva[j] for j in barva if obalky[i].intersects(staty[j]['geom'])}
        barva[i] = next((b for b in range(BARVY) if b not in pouzite), i % BARVY)
    return barva


def main():
    d = json.loads(ZDROJ.read_text())
    radky = [f for f in d['features'] if f['properties']['Type'] == 'POLITY' and f.get('geometry')]
    # Celkové trvání každého státu (přes všechny jeho řádky).
    trvani = defaultdict(lambda: [10_000, -10_000])
    for f in radky:
        p = f['properties']
        t = trvani[p['Name']]
        t[0] = min(t[0], p['FromYear'])
        t[1] = max(t[1], p['ToYear'])
    vybrane = {rok: [f for f in radky if f['properties']['FromYear'] <= rok <= f['properties']['ToYear']] for rok in ROKY}
    for rok, seznam in DOPLNIT.items():
        for jmeno, zrok in seznam:
            vybrane[rok] += [f for f in radky if f['properties']['Name'] == jmeno and f['properties']['FromYear'] <= zrok <= f['properties']['ToYear']]
    wd = wikidata({f['properties'].get('Wikidata') for r in vybrane.values() for f in r})
    nazvy = json.loads((ROOT / 'tools' / 'dejiny_nazvy.json').read_text())
    opravy = nazvy.get('_opravy', {})  # české názvy místo chybných z Wikidat (např. „dějiny Rakouska“)
    opravy_roku = nazvy.get('_opravy_roku', {})  # oprava jen pro jeden rok (Uhersko 1925 = už Maďarské království)
    VYSTUP.mkdir(parents=True, exist_ok=True)
    for rok, rows in vybrane.items():
        staty, risse, pripojit = [], [], []
        for f in rows:
            p = f['properties']
            g = zjednodus(shape(f['geometry']))
            en = p['Name'].strip('()')
            if g is not None and en in OREZ:
                ramecek = shapely.box(*OREZ[en])
                casti = [x for x in getattr(g, 'geoms', [g]) if ramecek.contains(x.representative_point())]
                g = unary_union(casti) if casti else None
            if g is None:
                continue
            if en in PRIPOJIT.get(rok, {}):
                pripojit.append((PRIPOJIT[rok][en], g, round(p.get('Area') or 0)))
                continue
            info = wd.get(p.get('Wikidata') or '', {})
            zaznam = {
                'geom': g, 'en': en, 'cs': opravy_roku.get(str(rok), {}).get(en) or opravy.get(en) or info.get('cs') or nazvy.get(en) or obecny_nazev(en), 'wiki': info.get('wiki'),
                'od': trvani[p['Name']][0], 'do': trvani[p['Name']][1], 'km2': round(p.get('Area') or 0),
            }
            (risse if p['Name'].startswith('(') else staty).append(zaznam)
        for cil, g, km2 in pripojit:
            s = next(s for s in staty if s['en'] == cil)
            s['geom'] = unary_union([s['geom'], g])
            s['km2'] += km2
        for zdroj, ramec, en, cs, wiki, od, do in ROZDELIT.get(rok, []):
            s = next(s for s in staty if s['en'] == zdroj)
            cast, zbytek = zjednodus(s['geom'].intersection(shapely.box(*ramec))), zjednodus(s['geom'].difference(shapely.box(*ramec)))
            if cast is None or zbytek is None:
                continue
            km2 = round(plocha_km2(cast))
            s['geom'], s['km2'] = zbytek, s['km2'] - km2
            staty.append({'geom': cast, 'en': en, 'cs': cs, 'wiki': wiki, 'od': od, 'do': do, 'km2': km2})
        for a3s, en, cs, wiki, od, km2, orez in Z_DNESNI_MAPY.get(rok, []):
            ne = json.loads((ROOT / 'tools' / 'zdroje' / 'ne_10m_admin_0_countries.geojson').read_text())['features']
            g = unary_union([shape(f['geometry']) for f in ne if f['properties']['ADM0_A3'] in a3s])
            g = zjednodus(g.intersection(shapely.box(*orez)) if orez else g)
            for jiny in staty:  # dnešní hranice mají přednost (Cliopatria tu kreslí Mauritánii o kousek dál na sever)
                if jiny['geom'].intersection(g).area > 0.001:
                    jiny['geom'] = zjednodus(jiny['geom'].difference(g)) or jiny['geom']
            staty.append({'geom': g, 'en': en, 'cs': cs, 'wiki': wiki, 'od': od, 'do': 2024, 'km2': km2})
        for a3s, en in PRIPOJIT_DNES.get(rok, []):
            ne = json.loads((ROOT / 'tools' / 'zdroje' / 'ne_10m_admin_0_countries.geojson').read_text())['features']
            g = zjednodus(unary_union([shape(f['geometry']) for f in ne if f['properties']['ADM0_A3'] in a3s]).difference(unary_union([s['geom'] for s in staty])))
            s = next(s for s in staty if s['en'] == en)
            if g is not None:
                s['geom'], s['km2'] = unary_union([s['geom'], g]), s['km2'] + round(plocha_km2(g))
        for jmeno, zrok, cs, orez in VYPLNIT.get(rok, []):
            f = next(f for f in radky if f['properties']['Name'] == jmeno and f['properties']['FromYear'] <= zrok <= f['properties']['ToYear'])
            cely = shapely.make_valid(shape(f['geometry']))
            if orez:
                cely = cely.intersection(shapely.box(*orez))
            g = cely.difference(unary_union([s['geom'] for s in staty])).buffer(-0.05).buffer(0.05)  # bez tenkých proužků na hranicích
            g = zjednodus(g)
            if g is None:
                continue
            km2 = round(plocha_km2(g))
            stejny = next((s for s in staty if s['en'] == jmeno), None)
            if stejny:  # stát v tom roce už je (Britské impérium, Francouzská Afrika) – jen se zvětší
                stejny['geom'] = unary_union([stejny['geom'], g])
                stejny['km2'] += km2
                continue
            info = wd.get(f['properties'].get('Wikidata') or '', {})
            staty.append({'geom': g, 'en': jmeno, 'cs': cs, 'wiki': info.get('wiki'), 'od': trvani[jmeno][0], 'do': trvani[jmeno][1], 'km2': km2})
        barvy = obarvi(staty)
        features = []
        for i, s in enumerate(staty):
            features.append({'type': 'Feature', 'properties': {
                'id': i, 'n': s['cs'], 'en': s['en'], 'w': s['wiki'], 'od': s['od'], 'do': s['do'], 'km2': s['km2'], 'c': barvy[i],
            }, 'geometry': mapping(s['geom'])})
        # Popisky: bod uvnitř největší části, větší státy dostanou přednost. Leží-li největší část mimo Evropu
        # a do Evropy vůbec nezasahuje (Dánsko s Grónskem, Portugalsko s Angolou, Francie roku 1960), má svůj popisek
        # i větší část v Evropě.
        for i, s in enumerate(staty):
            if not s['cs']:
                continue
            casti = sorted(getattr(s['geom'], 'geoms', [s['geom']]), key=lambda x: -x.area)
            body = [casti[0].representative_point()]
            dalsi = [c.representative_point() for c in casti[1:] if plocha_km2(c) >= 20000]
            if dalsi and not zasahuje_do_evropy(casti[0]):
                body += [b for b in dalsi if v_evrope(b)][:1]
            for bod in body:
                features.append({'type': 'Feature', 'properties': {'id': i, 'n': s['cs'], 'km2': s['km2'], 'popisek': 1},
                                 'geometry': {'type': 'Point', 'coordinates': [round(bod.x, 3), round(bod.y, 3)]}})
        # Velké říše složené z více částí jen jako čárkovaný obrys (jinak by se překrývaly se svými členy).
        for s in risse:
            if s['km2'] < 300_000:
                continue
            features.append({'type': 'Feature', 'properties': {'n': s['cs'] or s['en'], 'w': s['wiki'], 'od': s['od'], 'do': s['do'], 'km2': s['km2'], 'risse': 1},
                             'geometry': mapping(s['geom'].boundary.simplify(TOLERANCE))})
        out = {'type': 'FeatureCollection', 'rok': rok, 'features': features}
        text = json.dumps(out, ensure_ascii=False, separators=(',', ':'))
        text = shapely_zaokrouhli(text)
        (VYSTUP / f'{rok}.json').write_text(text)
        bez = sum(1 for s in staty if not s['cs'])
        print(rok, len(staty), 'států', len([r for r in risse if r['km2'] >= 300_000]), 'říší', f'{len(text) / 1024:.0f} kB', 'bez českého názvu:', bez)


def shapely_zaokrouhli(text):
    """Souřadnice na 3 desetinná místa (≈ 100 m) – soubory budou výrazně menší."""
    import re
    return re.sub(r'(-?\d+\.\d{3})\d+', r'\1', text)


if __name__ == '__main__':
    import shapely.prepared  # noqa: F401 – kvůli shapely.prepared.prep
    main()
