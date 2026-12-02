#!/usr/bin/env python3
"""Znaky 200 největších obcí Česka (H006) → data/znaky_obci.json: {článek na cs Wikipedii: soubor znaku na Commons}.
Soubor znaku je z Wikidat (vlastnost P94 – obrázek znaku), dotazy po 50 obcích přes jejich článek na české Wikipedii.
Spuštění z kořene repozitáře (potřebuje internet): python3 tools/build_znaky_obci.py
"""
import json
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UA = {'User-Agent': 'AtlasSvetaGlobus/1.0 (static educational website)'}


def dotaz(params):
    url = 'https://www.wikidata.org/w/api.php?' + urllib.parse.urlencode(params)
    for _ in range(6):
        try:
            return json.load(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60))
        except urllib.error.HTTPError as e:
            if e.code != 429:
                raise
            time.sleep(int(e.headers.get('Retry-After') or 30) + 5)
    raise RuntimeError('Wikidata pořád odpovídají 429')


def main():
    obce = json.loads((ROOT / 'data/cesko_obce.json').read_text())['obce']
    # Nejlidnatější obce (data jsou seřazená podle počtu obyvatel); článek = 8. položka, jinak jméno obce.
    tituly = [o[7] if isinstance(o[7], str) else o[0] for o in obce[:200]]
    znaky = {}
    for i in range(0, len(tituly), 50):
        davka = tituly[i:i + 50]
        d = dotaz({'action': 'wbgetentities', 'format': 'json', 'sites': 'cswiki', 'props': 'claims|sitelinks', 'sitefilter': 'cswiki', 'titles': '|'.join(davka)})
        for e in d.get('entities', {}).values():
            t = e.get('sitelinks', {}).get('cswiki', {}).get('title')
            z = [c['mainsnak'].get('datavalue', {}).get('value') for c in e.get('claims', {}).get('P94', []) if c.get('rank') != 'deprecated']
            if t and z and z[0]:
                znaky[t] = z[0]
        time.sleep(4)
    (ROOT / 'data/znaky_obci.json').write_text(json.dumps({'zdroj': 'Wikidata (P94), obrázky Wikimedia Commons', 'znaky': znaky}, ensure_ascii=False, separators=(',', ':')))
    print(f'znaky: {len(znaky)} z {len(tituly)} obcí')


if __name__ == '__main__':
    main()
