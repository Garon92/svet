#!/usr/bin/env python3
"""Počet obyvatel států v čase (1960–2024) pro tematickou mapu „Obyvatelé v čase“ (I042) → data/obyvatele_roky.json.

Ukazatel SP.POP.TOTL Světové banky (licence CC BY 4.0) pro vybrané roky. Státy se párují podle kódu ISO
(třípísmenný, jinak iso2 z data/staty_info.json) – stejně jako tools/build_lesnatost.py. Hodnota je v milionech
na jedno desetinné místo (malé státy v tisících by se zaokrouhlily na 0,0 – proto 3 desetinná místa pod milion).
Stažená data se uloží do tools/zdroje/obyvatele_roky.json (mimo git), další spuštění už síť nepotřebuje:
    python3 tools/build_obyvatele_roky.py
"""
import json
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ZDROJ = ROOT / 'tools' / 'zdroje' / 'obyvatele_roky.json'
CIL = ROOT / 'data' / 'obyvatele_roky.json'
ROKY = [1960, 1970, 1980, 1990, 2000, 2010, 2020, 2024]
URL = 'https://api.worldbank.org/v2/country/all/indicator/SP.POP.TOTL?format=json&per_page=20000&date=1960:2024'
UA = 'AtlasSvetaGlobus/1.0 (static educational website)'


def stahni():
    if ZDROJ.exists():
        return json.loads(ZDROJ.read_text())
    with urllib.request.urlopen(urllib.request.Request(URL, headers={'User-Agent': UA}), timeout=120) as r:
        data = json.load(r)
    ZDROJ.parent.mkdir(exist_ok=True)
    ZDROJ.write_text(json.dumps(data, ensure_ascii=False))
    return data


def main():
    meta, rows = stahni()
    info = json.loads((ROOT / 'data' / 'staty_info.json').read_text())
    podle_iso2 = {}
    for a3, x in info.items():
        if x.get('iso2') and len(x['iso2']) == 2:
            podle_iso2.setdefault(x['iso2'].upper(), a3)
    staty = {}
    for r in rows:
        rok = int(r['date'])
        if rok not in ROKY or r['value'] is None:
            continue
        a3 = r['countryiso3code'] if r['countryiso3code'] in info else podle_iso2.get(r['country']['id'])
        if not a3:
            continue
        mil = r['value'] / 1e6
        staty.setdefault(a3, [None] * len(ROKY))[ROKY.index(rok)] = round(mil, 1 if mil >= 1 else 3)
    staty = {k: v for k, v in sorted(staty.items()) if v[-1] is not None}
    CIL.write_text(json.dumps({'roky': ROKY, 'aktualizace': meta.get('lastupdated'), 'staty': staty}, ensure_ascii=False, separators=(',', ':')))
    print(f'{CIL.relative_to(ROOT)}: {len(staty)} států, roky {ROKY}')


if __name__ == '__main__':
    main()
