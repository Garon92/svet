#!/usr/bin/env python3
"""Všechny obce Česka a jejich části pro hledání → data/cesko_obce.json a data/cesko_casti.json.

Z Wikidat (CC0): obce v Česku (Q5153359 – i města, městyse a statutární města) se souřadnicemi, počtem
obyvatel, okresem (Q548611) a článkem na české Wikipedii; části obcí (Q61089180 – vesnice a čtvrti jako
Smíchov nebo Líšeň) a městské části (Praha 6, Brno-střed…). Kraj se dopočítá podle polohy z data/cesko_kraje.json.
Odpovědi Wikidat se ukládají do tools/wikidata_obce.json.gz – opakovaný build funguje bez sítě (--znovu stáhne znovu).

Spuštění (z kořene repozitáře, Python se shapely):
    python3 tools/build_obce.py [--znovu]
"""
import gzip
import json
import re
import sys
import urllib.parse
from collections import Counter, defaultdict
from pathlib import Path

from shapely import STRtree
from shapely.geometry import Point, shape

sys.path.insert(0, str(Path(__file__).resolve().parent))
import wikidata  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / 'data'
CACHE = ROOT / 'tools' / 'wikidata_obce.json.gz'  # zabalená mezipaměť (nebalená by měla 2,6 MB)
# Bývalé obce, které Wikidata vedou bez data zániku: Stodůlecké Podíly I (okres Klatovy).
BYVALE_OBCE = {'Q135976500'}

DOTAZY = {
    'obce': '''SELECT ?o ?nazev ?coord ?wiki WHERE {
        ?o wdt:P31/wdt:P279* wd:Q5153359 . FILTER NOT EXISTS { ?o wdt:P576 ?zanik }
        OPTIONAL { ?o rdfs:label ?nazev FILTER(LANG(?nazev) = "cs") }
        OPTIONAL { ?o wdt:P625 ?coord }
        OPTIONAL { ?wiki schema:about ?o ; schema:isPartOf <https://cs.wikipedia.org/> }
    }''',
    'obyvatele': '''SELECT ?o (MAX(?p) AS ?pop) WHERE { ?o wdt:P31/wdt:P279* wd:Q5153359 . ?o wdt:P1082 ?p } GROUP BY ?o''',
    'typy': '''SELECT ?o ?typ WHERE { VALUES ?typ { wd:Q15978299 wd:Q16155707 wd:Q257978 } ?o wdt:P31 ?typ }''',
    'okresy_obci': '''SELECT ?o ?ok WHERE { ?o wdt:P31/wdt:P279* wd:Q5153359 . ?o wdt:P131 ?ok . ?ok wdt:P31 wd:Q548611 }''',
    'okresy': '''SELECT ?ok ?nazev WHERE { ?ok wdt:P31 wd:Q548611 . ?ok rdfs:label ?nazev FILTER(LANG(?nazev) = "cs") }''',
    'casti': '''SELECT ?o ?nazev ?coord ?rodic WHERE {
        ?o wdt:P31 wd:Q61089180 . FILTER NOT EXISTS { ?o wdt:P576 ?zanik }
        ?o rdfs:label ?nazev FILTER(LANG(?nazev) = "cs")
        OPTIONAL { ?o wdt:P625 ?coord }
        OPTIONAL { ?o wdt:P131 ?rodic }
    }''',
    'mestske_casti': '''SELECT ?o ?nazev ?coord ?rodic WHERE {
        VALUES ?typ { wd:Q75338598 wd:Q21851888 } ?o wdt:P31 ?typ . FILTER NOT EXISTS { ?o wdt:P576 ?zanik }
        ?o rdfs:label ?nazev FILTER(LANG(?nazev) = "cs")
        OPTIONAL { ?o wdt:P625 ?coord }
        OPTIONAL { ?o wdt:P131 ?rodic }
    }''',
}
TYP = {'Q15978299': 2, 'Q16155707': 1, 'Q257978': 3}  # 0 obec, 1 městys, 2 město, 3 statutární město


def qid(hodnota):
    return hodnota.rsplit('/', 1)[-1]


def zkrat(radek):
    """Z odpovědi SPARQL jen hodnoty (u položek Wikidat jen Q-číslo) – mezipaměť je pak několikrát menší."""
    return {k: (v['value'].rsplit('/', 1)[1] if v['value'].startswith('http://www.wikidata.org/entity/') else v['value'])
            for k, v in radek.items()}


def bod(wkt):
    m = re.match(r'Point\(([-\d.eE]+) ([-\d.eE]+)\)', wkt or '')
    return (float(m.group(1)), float(m.group(2))) if m else None


def stahni(znovu):
    cache = {} if znovu or not CACHE.exists() else json.loads(gzip.decompress(CACHE.read_bytes()))
    # Starší mezipaměť s celými odpověďmi SPARQL převést na krátký tvar.
    cache = {k: [zkrat(r) if r and isinstance(next(iter(r.values())), dict) else r for r in v] for k, v in cache.items()}
    for klic, dotaz in DOTAZY.items():
        if klic in cache:
            continue
        print(f'Wikidata: {klic}…', flush=True)
        cache[klic] = [zkrat(r) for r in wikidata.sparql(dotaz)]
        print(f'  {len(cache[klic])} řádků', flush=True)
        CACHE.write_bytes(gzip.compress(json.dumps(cache, ensure_ascii=False, separators=(',', ':')).encode(), mtime=0))
    CACHE.write_bytes(gzip.compress(json.dumps(cache, ensure_ascii=False, separators=(',', ':')).encode(), mtime=0))
    return cache


def main():
    cache = stahni('--znovu' in sys.argv)
    kraje_f = json.loads((DATA / 'cesko_kraje.json').read_text())['features']
    kraje = [(f['properties']['id'], f['properties']['name']) for f in kraje_f]
    tvary = [shape(f['geometry']).buffer(0) for f in kraje_f]
    strom = STRtree(tvary)

    def kraj_bodu(lng, lat):
        p = Point(lng, lat)
        for i in strom.query(p):
            if tvary[i].contains(p):
                return int(i)
        return int(min(range(len(tvary)), key=lambda i: tvary[i].distance(p)))

    # Obce
    obce = {}
    for r in cache['obce']:
        q = qid(r['o'])
        o = obce.setdefault(q, {'nazev': None, 'bod': None, 'wiki': None, 'pop': 0, 'typ': 0, 'okres': None})
        if 'nazev' in r:
            o['nazev'] = r['nazev']
        if 'coord' in r and not o['bod']:
            o['bod'] = bod(r['coord'])
        if 'wiki' in r:
            o['wiki'] = urllib.parse.unquote(r['wiki'].rsplit('/wiki/', 1)[1]).replace('_', ' ')
    for r in cache['obyvatele']:
        q = qid(r['o'])
        if q in obce:
            obce[q]['pop'] = int(float(r['pop']))
    for r in cache['typy']:
        q = qid(r['o'])
        if q in obce:
            obce[q]['typ'] = max(obce[q]['typ'], TYP[qid(r['typ'])])
    nazvy_okresu = {qid(r['ok']): re.sub(r'^okres\s+', '', r['nazev']) for r in cache['okresy']}
    kandidati = defaultdict(set)
    for r in cache['okresy_obci']:
        q, ok = qid(r['o']), qid(r['ok'])
        if q in obce and ok in nazvy_okresu:
            kandidati[q].add(ok)
    # Bývalé obce, kterým ve Wikidatech chybí datum zániku (P576) – v seznamu dnešních obcí nemají být.
    for q in BYVALE_OBCE:
        obce.pop(q, None)
    bez = [q for q, o in obce.items() if not o['nazev'] or not o['bod']]
    for q in bez:
        del obce[q]
    print(f'obce: {len(obce)} (vyřazeno bez názvu či polohy: {len(bez)})')

    for o in obce.values():
        o['kraj'] = kraj_bodu(*o['bod'])
    # Okres leží celý v jednom kraji – podle většiny obcí, které mají okres jen jeden.
    kraj_okresu = {}
    hlasy = defaultdict(Counter)
    stredy = defaultdict(list)
    kandidati = {q: oks for q, oks in kandidati.items() if q in obce}
    for q, oks in kandidati.items():
        if len(oks) == 1:
            ok = next(iter(oks))
            obce[q]['okres'] = ok
            hlasy[ok][obce[q]['kraj']] += 1
            stredy[ok].append(obce[q]['bod'])
    for ok, c in hlasy.items():
        kraj_okresu[ok] = c.most_common(1)[0][0]
    stred = {ok: (sum(x for x, _ in b) / len(b), sum(y for _, y in b) / len(b)) for ok, b in stredy.items()}
    # Více okresů (obec přešla jinam): stejný kraj a nejbližší střed okresu.
    vice = 0
    for q, oks in kandidati.items():
        if len(oks) > 1:
            vice += 1
            o = obce[q]
            moznosti = [ok for ok in oks if kraj_okresu.get(ok) == o['kraj']] or [ok for ok in oks if ok in stred]
            if moznosti:
                o['okres'] = min(moznosti, key=lambda ok: (o['bod'][0] - stred[ok][0]) ** 2 + (o['bod'][1] - stred[ok][1]) ** 2 if ok in stred else 99)
    print(f'obce s více okresy ve Wikidatech: {vice}')
    # Obec bez okresu ve Wikidatech (Hranice, Terezín…): okres, ve kterém leží většina z 5 nejbližších obcí stejného kraje
    # (Praha okres nemá).
    se_okresem = [(o['bod'], o['kraj'], o['okres']) for o in obce.values() if o['okres']]
    doplneno = []
    for o in obce.values():
        if o['okres'] or o['nazev'] == 'Praha':
            continue
        blizke = sorted((b for b in se_okresem if b[1] == o['kraj']), key=lambda b: (b[0][0] - o['bod'][0]) ** 2 + (b[0][1] - o['bod'][1]) ** 2)[:5]
        if blizke:
            o['okres'] = Counter(b[2] for b in blizke).most_common(1)[0][0]
            doplneno.append(f"{o['nazev']} → {nazvy_okresu[o['okres']]}")
    print(f'okres doplněný podle sousedních obcí: {doplneno}')
    okresy = sorted(kraj_okresu, key=lambda ok: nazvy_okresu[ok])
    index_okresu = {ok: i for i, ok in enumerate(okresy)}

    # Pořadí podle počtu obyvatel (větší napřed); index obce se používá i v souboru s částmi.
    poradi = sorted(obce, key=lambda q: (-obce[q]['pop'], obce[q]['nazev']))
    index_obce = {q: i for i, q in enumerate(poradi)}
    vystup_obce = []
    for q in poradi:
        o = obce[q]
        lng, lat = o['bod']
        vystup_obce.append([
            o['nazev'], round(lng, 4), round(lat, 4), o['pop'], o['kraj'], index_okresu.get(o['okres'], -1), o['typ'],
            o['wiki'] if o['wiki'] and o['wiki'] != o['nazev'] else 0,
        ])

    # Městské části (Praha 6, Brno-střed, Líšeň…) – i jako rodiče částí obcí.
    praha = next((q for q in obce if obce[q]['nazev'] == 'Praha'), None)
    mc = {}
    for r in cache['mestske_casti']:
        q = qid(r['o'])
        m = mc.setdefault(q, {'nazev': r['nazev'], 'bod': None, 'obec': None})
        if 'coord' in r and not m['bod']:
            m['bod'] = bod(r['coord'])
        rodic = qid(r['rodic']) if 'rodic' in r else None
        if rodic in obce:
            m['obec'] = rodic
    for m in mc.values():
        if not m['obec'] and m['nazev'].startswith('Praha'):
            m['obec'] = praha
    mc = {q: m for q, m in mc.items() if m['obec']}
    nazvy_mc = sorted({m['nazev'] for m in mc.values()})
    index_mc = {n: i for i, n in enumerate(nazvy_mc)}

    # Části obcí: jen ty s jiným názvem, než má jejich obec (jádrová část „Čelákovice“ je už obec).
    casti = {}
    for r in cache['casti']:
        q = qid(r['o'])
        c = casti.setdefault(q, {'nazev': r['nazev'], 'bod': None, 'obec': None, 'mc': set()})
        if 'coord' in r and not c['bod']:
            c['bod'] = bod(r['coord'])
        rodic = qid(r['rodic']) if 'rodic' in r else None
        if rodic in obce:
            c['obec'] = rodic
        elif rodic in mc:
            c['obec'] = c['obec'] or mc[rodic]['obec']
            c['mc'].add(mc[rodic]['nazev'])
    vystup_casti = []
    videne = set()
    for q, c in casti.items():
        if not c['bod'] or not c['obec']:
            continue
        o = obce[c['obec']]
        if c['nazev'] == o['nazev']:
            continue
        lng, lat = c['bod']
        klic = (c['nazev'], c['obec'])
        if klic in videne:
            continue
        videne.add(klic)
        radek = [c['nazev'], round(lng, 4), round(lat, 4), index_obce[c['obec']]]
        # Městská část jen tehdy, když je jedna (Vinohrady leží ve více městských částech).
        if len(c['mc']) == 1 and next(iter(c['mc'])) != c['nazev']:
            radek.append(index_mc[next(iter(c['mc']))])
        vystup_casti.append(radek)
    # Městské části samy (Praha 6, Praha-Lysolaje, Brno-střed) – jen ty, co nejsou zároveň částí obce se stejným názvem.
    for m in mc.values():
        if not m['bod'] or (m['nazev'], m['obec']) in videne:
            continue
        videne.add((m['nazev'], m['obec']))
        lng, lat = m['bod']
        vystup_casti.append([m['nazev'], round(lng, 4), round(lat, 4), index_obce[m['obec']]])
    vystup_casti.sort(key=lambda x: (x[3], x[0]))
    print(f'části obcí a městské části: {len(vystup_casti)}')

    (DATA / 'cesko_obce.json').write_text(json.dumps({
        'zdroj': 'Wikidata (CC0), kraj podle polohy',
        'kraje': [[k, n] for k, n in kraje],
        'okresy': [[nazvy_okresu[ok], kraj_okresu[ok]] for ok in okresy],
        'typy': ['obec', 'městys', 'město', 'statutární město'],
        'obce': vystup_obce,
    }, ensure_ascii=False, separators=(',', ':')))
    (DATA / 'cesko_casti.json').write_text(json.dumps({
        'zdroj': 'Wikidata (CC0)', 'mestske_casti': nazvy_mc, 'casti': vystup_casti,
    }, ensure_ascii=False, separators=(',', ':')))
    for soubor in ('cesko_obce.json', 'cesko_casti.json'):
        print(f'data/{soubor}: {(DATA / soubor).stat().st_size // 1024} kB')
    cel = next((x for x in vystup_obce if x[0] == 'Čelákovice'), None)
    print('Čelákovice:', cel, '| okres', nazvy_okresu[okresy[cel[5]]] if cel and cel[5] >= 0 else None)
    print('stejné názvy (nejčastější):', Counter(x[0] for x in vystup_obce).most_common(5))


if __name__ == '__main__':
    main()
