"""Malý klient pro Wikidata: české názvy (labels) a odkazy na českou Wikipedii.

Výsledky se ukládají do tools/wikidata_cs.json, takže opakovaný build funguje
i bez sítě a je reprodukovatelný. Data z Wikidat jsou CC0.
"""
import json
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

UA = 'AtlasSvetaGlobus/1.0 (static educational website; data build script)'

SPARQL = 'https://query.wikidata.org/sparql'


def _request(req, tries=6):
    for attempt in range(tries):
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                return json.loads(r.read().decode('utf-8'))
        except urllib.error.HTTPError as e:
            if attempt == tries - 1 or e.code not in (429, 500, 502, 503, 504):
                raise
            wait = int(e.headers.get('Retry-After') or 0) + 3 + attempt * 5
            print(f'  ! HTTP {e.code} — počkám {wait} s', flush=True)
            time.sleep(wait)
        except urllib.error.URLError as e:
            if attempt == tries - 1:
                raise
            print(f'  ! {e} — zkusím znovu', flush=True)
            time.sleep(5 + attempt * 5)


def sparql(query):
    body = urllib.parse.urlencode({'query': query}).encode()
    req = urllib.request.Request(SPARQL, data=body, method='POST', headers={
        'User-Agent': UA, 'Accept': 'application/sparql-results+json',
        'Content-Type': 'application/x-www-form-urlencoded'})
    return _request(req)['results']['bindings']


def labels(qids, cache_path: Path):
    """Vrátí {qid: {'cs': ..., 'en': ..., 'wiki': ...}} a doplní chybějící do cache."""
    cache = json.loads(cache_path.read_text()) if cache_path.exists() else {}
    todo = sorted({q for q in qids if q and q not in cache})
    for i in range(0, len(todo), 400):
        chunk = todo[i:i + 400]
        values = ' '.join(f'wd:{q}' for q in chunk)
        rows = sparql(f'''
            SELECT ?item ?cs ?en ?wiki WHERE {{
              VALUES ?item {{ {values} }}
              OPTIONAL {{ ?item rdfs:label ?cs FILTER(LANG(?cs) = "cs") }}
              OPTIONAL {{ ?item rdfs:label ?en FILTER(LANG(?en) = "en") }}
              OPTIONAL {{ ?wiki schema:about ?item ; schema:isPartOf <https://cs.wikipedia.org/> }}
            }}''')
        for q_ in chunk:
            cache[q_] = {'cs': None, 'en': None, 'wiki': None}
        for r in rows:
            q_ = r['item']['value'].rsplit('/', 1)[1]
            if q_ not in cache:
                continue
            if 'cs' in r:
                cache[q_]['cs'] = r['cs']['value']
            if 'en' in r:
                cache[q_]['en'] = r['en']['value']
            if 'wiki' in r:
                title = urllib.parse.unquote(r['wiki']['value'].rsplit('/wiki/', 1)[1])
                cache[q_]['wiki'] = title.replace('_', ' ')
        print(f'  Wikidata: {min(i + 400, len(todo))}/{len(todo)}', flush=True)
        time.sleep(2)
    if todo:
        cache_path.write_text(json.dumps(dict(sorted(cache.items())), ensure_ascii=False, indent=0))
    return cache


def country_facts(qids, cache_path: Path):
    """Počet obyvatel (nejnovější údaj) a rozloha v km² pro dané státy."""
    cache = json.loads(cache_path.read_text()) if cache_path.exists() else {}
    todo = sorted({q for q in qids if q and q not in cache})
    for i in range(0, len(todo), 120):
        chunk = todo[i:i + 120]
        values = ' '.join(f'wd:{q}' for q in chunk)
        pop_rows = sparql(f'''
            SELECT ?item ?pop ?date ?rank WHERE {{
              VALUES ?item {{ {values} }}
              ?item p:P1082 ?st . ?st ps:P1082 ?pop ; wikibase:rank ?rank .
              FILTER(?rank != wikibase:DeprecatedRank)
              OPTIONAL {{ ?st pq:P585 ?date }}
            }}''')
        area_rows = sparql(f'''
            SELECT ?item ?area ?rank WHERE {{
              VALUES ?item {{ {values} }}
              ?item p:P2046 ?st . ?st psn:P2046/wikibase:quantityAmount ?area ; wikibase:rank ?rank .
              FILTER(?rank != wikibase:DeprecatedRank)
            }}''')
        best = {}
        for r in pop_rows:
            q = r['item']['value'].rsplit('/', 1)[1]
            pref = r['rank']['value'].endswith('PreferredRank')
            key = (pref, r.get('date', {}).get('value', ''))
            if q not in best or key > best[q][0]:
                best[q] = (key, float(r['pop']['value']), key[1][:4])
        area = {}
        for r in area_rows:
            q = r['item']['value'].rsplit('/', 1)[1]
            pref = r['rank']['value'].endswith('PreferredRank')
            km2 = float(r['area']['value']) / 1e6
            if q not in area or (pref and not area[q][0]):
                area[q] = (pref, km2)
        for q in chunk:
            cache[q] = {
                'obyvatel': round(best[q][1]) if q in best else None,
                'rok': best[q][2] if q in best else None,
                'rozloha': round(area[q][1], 1) if q in area else None,
            }
        print(f'  Wikidata SPARQL: {min(i + 120, len(todo))}/{len(todo)}', flush=True)
        time.sleep(1)
    if todo:
        cache_path.write_text(json.dumps(dict(sorted(cache.items())), ensure_ascii=False, indent=0))
    return cache


def fill_mul(cache_path: Path):
    """Doplní vícejazyčný štítek „mul“ u položek bez českého štítku.

    Wikidata od roku 2024 u jmen, která jsou ve všech jazycích stejná (např. Oslo),
    často nahrazuje jazykové štítky jedním štítkem „mul“.
    """
    cache = json.loads(cache_path.read_text())
    todo = sorted(q for q, v in cache.items() if not v.get('cs') and 'mul' not in v)
    for i in range(0, len(todo), 400):
        chunk = todo[i:i + 400]
        values = ' '.join(f'wd:{q}' for q in chunk)
        rows = sparql(f'''
            SELECT ?item ?mul WHERE {{
              VALUES ?item {{ {values} }}
              ?item rdfs:label ?mul FILTER(LANG(?mul) = "mul")
            }}''')
        for q_ in chunk:
            cache[q_]['mul'] = None
        for r in rows:
            q_ = r['item']['value'].rsplit('/', 1)[1]
            if q_ in cache:
                cache[q_]['mul'] = r['mul']['value']
        print(f'  Wikidata mul: {min(i + 400, len(todo))}/{len(todo)}', flush=True)
        time.sleep(2)
    if todo:
        cache_path.write_text(json.dumps(dict(sorted(cache.items())), ensure_ascii=False, indent=0))
    return cache
