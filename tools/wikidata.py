"""Malý klient pro Wikidata: české názvy (labels) a odkazy na českou Wikipedii.

Výsledky se ukládají do tools/wikidata_cs.json, takže opakovaný build funguje
i bez sítě a je reprodukovatelný. Data z Wikidat jsou CC0.
"""
import json
import re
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
        except (urllib.error.URLError, TimeoutError, ConnectionError) as e:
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


def _qid(uri):
    return uri.rsplit('/', 1)[1]


def _soubor_commons(uri):
    """http://commons.wikimedia.org/wiki/Special:FilePath/Czech%20anthem.ogg → 'Czech anthem.ogg'."""
    return urllib.parse.unquote(uri.rsplit('/', 1)[1]).replace('_', ' ')


def _aktualni(rows):
    """Řádky podle položky; když má položka preferované hodnoty, nechá jen ty."""
    out = {}
    for r in rows:
        q = _qid(r['item']['value'])
        pref = r['rank']['value'].endswith('PreferredRank')
        out.setdefault(q, []).append((pref, r))
    return {q: [r for p, r in vals if p or not any(pp for pp, _ in vals)] for q, vals in out.items()}


def country_extra(qids, cache_path: Path):
    """Úřední jazyky, měna, nejvyšší bod a hymna (i s nahrávkou z Wikimedia Commons)."""
    cache = json.loads(cache_path.read_text()) if cache_path.exists() else {}
    todo = sorted({q for q in qids if q and q not in cache})
    nazev = '''OPTIONAL {{ ?v rdfs:label ?cs FILTER(LANG(?cs) = "cs") }}
               OPTIONAL {{ ?v rdfs:label ?en FILTER(LANG(?en) = "en") }}'''
    for i in range(0, len(todo), 100):
        chunk = todo[i:i + 100]
        values = ' '.join(f'wd:{q}' for q in chunk)
        dotazy = {}
        for klic, prop, navic in (('jazyky', 'P37', ''), ('meny', 'P38', ''),
                                   ('hymna', 'P85', 'OPTIONAL { ?v wdt:P51 ?audio }'),
                                   ('vrchol', 'P610', 'OPTIONAL { ?v wdt:P2044 ?el }')):
            dotazy[klic] = _aktualni(sparql(f'''
                SELECT ?item ?v ?cs ?en ?rank ?audio ?el WHERE {{
                  VALUES ?item {{ {values} }}
                  ?item p:{prop} ?st . ?st ps:{prop} ?v ; wikibase:rank ?rank .
                  FILTER(?rank != wikibase:DeprecatedRank)
                  FILTER NOT EXISTS {{ ?st pq:P582 ?konec }}
                  {navic}
                  {nazev.format()}
                }}'''))
            time.sleep(1)

        def jm(r):
            return (r.get('cs') or r.get('en') or {}).get('value')
        for q in chunk:
            d = {'jazyky': [], 'meny': [], 'hymna': None, 'vrchol': None}
            for klic in ('jazyky', 'meny'):
                d[klic] = list(dict.fromkeys(n for n in (jm(r) for r in dotazy[klic].get(q, [])) if n))[:6]
            h = dotazy['hymna'].get(q)
            if h:
                # Skutečná nahrávka má přednost před MIDI (to zní jako zvonkohra).
                s_audio = [x for x in h if 'audio' in x]
                r = next((x for x in s_audio if not x['audio']['value'].lower().endswith(('.mid', '.midi'))),
                         s_audio[0] if s_audio else h[0])
                # Název hymny jen česky – anglický název („third stanza of the Deutschlandlied“) by dítě mátl.
                d['hymna'] = {'nazev': r['cs']['value'] if 'cs' in r else None,
                              'soubor': _soubor_commons(r['audio']['value']) if 'audio' in r else None}
            v = dotazy['vrchol'].get(q)
            if v:
                r = next((x for x in v if 'el' in x), v[0])
                el = r.get('el', {}).get('value')
                d['vrchol'] = {'nazev': jm(r), 'vyska': round(float(el)) if el else None}
            cache[q] = d
        print(f'  Wikidata (jazyky, měny, hymny): {min(i + 100, len(todo))}/{len(todo)}', flush=True)
    if todo:
        cache_path.write_text(json.dumps(dict(sorted(cache.items())), ensure_ascii=False, indent=0))
    return cache


def unesco(cache_path: Path):
    """Památky světového dědictví UNESCO: poloha, fotka, český název a článek.

    ID památky může mít příponu podle rozšíření zápisu (bis, ter, quater, quinquies) nebo úpravy hranic (rev –
    třeba olomoucký Sloup Nejsvětější Trojice „859rev“); části sériových památek („…-001“) se vynechají."""
    if cache_path.exists():
        return json.loads(cache_path.read_text())
    rows = sparql('''
        SELECT ?site ?id ?coord ?img ?cs ?en ?wiki ?stat WHERE {
          ?site wdt:P757 ?id . FILTER(REGEX(?id, "^[0-9]+(bis|ter|quater|quinquies|rev)?$"))
          ?site p:P1435 ?st . ?st ps:P1435 wd:Q9259 .
          FILTER NOT EXISTS { ?st pq:P582 ?konec }
          ?site wdt:P625 ?coord .
          OPTIONAL { ?site wdt:P18 ?img }
          OPTIONAL { ?site wdt:P17 ?stat }
          OPTIONAL { ?site rdfs:label ?cs FILTER(LANG(?cs) = "cs") }
          OPTIONAL { ?site rdfs:label ?en FILTER(LANG(?en) = "en") }
          OPTIONAL { ?wiki schema:about ?site ; schema:isPartOf <https://cs.wikipedia.org/> }
        }''')
    out = {}
    for r in rows:
        q = _qid(r['site']['value'])
        m = re.match(r'Point\(([-\d.eE]+) ([-\d.eE]+)\)', r['coord']['value'])
        if not m:
            continue
        d = out.setdefault(q, {'unesco': r['id']['value'], 'bod': [round(float(m[1]), 4), round(float(m[2]), 4)],
                               'cs': None, 'en': None, 'wiki': None, 'foto': None, 'stat': None})
        if 'cs' in r:
            d['cs'] = r['cs']['value']
        if 'en' in r:
            d['en'] = r['en']['value']
        if 'wiki' in r:
            d['wiki'] = urllib.parse.unquote(r['wiki']['value'].rsplit('/wiki/', 1)[1]).replace('_', ' ')
        if 'img' in r and not d['foto']:
            d['foto'] = _soubor_commons(r['img']['value'])
        if 'stat' in r and not d['stat']:
            d['stat'] = _qid(r['stat']['value'])
    cache_path.write_text(json.dumps(dict(sorted(out.items())), ensure_ascii=False, indent=0))
    return out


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
