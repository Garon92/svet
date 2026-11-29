#!/usr/bin/env python3
"""Hlasy zvířat z Wikimedia Commons (vlastnost P51 „zvuk“ na Wikidatech) → data/zvuky.json.
Ke každé nahrávce i převedená verze MP3 (hraje všude, i na iPadu) a odkaz na stránku souboru s licencí.
Spuštění: python3 tools/build_zvuky.py
"""
import hashlib
import json
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UA = {'User-Agent': 'AtlasSvetaGlobus/1.0 (static educational website)'}


def api(url, params):
    with urllib.request.urlopen(urllib.request.Request(url + '?' + urllib.parse.urlencode(params), headers=UA), timeout=60) as r:
        return json.load(r)


def commons(soubor):
    jmeno = soubor.replace(' ', '_')
    md5 = hashlib.md5(jmeno.encode()).hexdigest()
    cesta = f'{md5[0]}/{md5[:2]}/{urllib.parse.quote(jmeno)}'
    original = f'https://upload.wikimedia.org/wikipedia/commons/{cesta}'
    mp3 = original if jmeno.lower().endswith('.mp3') else f'https://upload.wikimedia.org/wikipedia/commons/transcoded/{cesta}/{urllib.parse.quote(jmeno)}.mp3'
    return {'mp3': mp3, 'puvodni': original, 'stranka': f'https://commons.wikimedia.org/wiki/File:{urllib.parse.quote(jmeno)}'}


def main():
    z = json.loads((ROOT / 'data' / 'zvirata.json').read_text())
    tituly = sorted({f['properties']['wiki'] for f in z['features'] if f['properties'].get('wiki')})
    qid = {}
    for i in range(0, len(tituly), 50):
        d = api('https://cs.wikipedia.org/w/api.php', {'action': 'query', 'titles': '|'.join(tituly[i:i + 50]), 'prop': 'pageprops',
                                                        'ppprop': 'wikibase_item', 'redirects': 1, 'format': 'json'})
        presmerovani = {r['to']: r['from'] for r in d['query'].get('redirects', [])}
        for p in d['query']['pages'].values():
            q = p.get('pageprops', {}).get('wikibase_item')
            if q:
                qid[presmerovani.get(p['title'], p['title'])] = q
    d = api('https://www.wikidata.org/w/api.php', {'action': 'wbgetentities', 'ids': '|'.join(qid.values()), 'props': 'claims', 'format': 'json'})
    zvuky = {}
    for titul, q in sorted(qid.items()):
        tvrzeni = d['entities'][q]['claims'].get('P51', [])
        if tvrzeni:
            zvuky[titul] = commons(tvrzeni[0]['mainsnak']['datavalue']['value'])
    (ROOT / 'data' / 'zvuky.json').write_text(json.dumps(zvuky, ensure_ascii=False, indent=1))
    print(len(zvuky), 'zvířat s nahrávkou:', ', '.join(zvuky))


if __name__ == '__main__':
    main()
