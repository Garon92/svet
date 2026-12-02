#!/usr/bin/env python3
"""Lesnatost států pro tematickou mapu „Lesy“ (I017) → data/lesnatost.json.

Podíl lesa na souši státu v procentech (ukazatel AG.LND.FRST.ZS Světové banky podle FAO, licence CC BY 4.0),
vždy nejnovější rok, který má hodnotu. Státy se párují podle kódu ISO (třípísmenný, jinak iso2 z data/staty_info.json).
Stažená data se uloží do tools/zdroje/lesnatost.json (mimo git), další spuštění už síť nepotřebuje:
    python3 tools/build_lesnatost.py
"""
import json
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ZDROJ = ROOT / 'tools' / 'zdroje' / 'lesnatost.json'
CIL = ROOT / 'data' / 'lesnatost.json'
URL = 'https://api.worldbank.org/v2/country/all/indicator/AG.LND.FRST.ZS?format=json&per_page=400&mrnev=1'
UA = 'AtlasSvetaGlobus/1.0 (static educational website)'


def stahni():
    if ZDROJ.exists():
        return json.loads(ZDROJ.read_text())
    with urllib.request.urlopen(urllib.request.Request(URL, headers={'User-Agent': UA}), timeout=60) as r:
        data = json.load(r)
    ZDROJ.parent.mkdir(exist_ok=True)
    ZDROJ.write_text(json.dumps(data, ensure_ascii=False))
    return data


def main():
    meta, rows = stahni()
    info = json.loads((ROOT / 'data' / 'staty_info.json').read_text())
    # Nejdřív podle třípísmenného kódu (CZE, BRA…), jinak podle dvoupísmenného – ten mají v datech někdy i sporná
    # území (Brazilský ostrov má „br“ jako Brazílie), proto jen jako záloha (Kosovo XKX → KOS, Jižní Súdán SSD → SDS).
    podle_iso2 = {}
    for a3, x in info.items():
        if x.get('iso2') and len(x['iso2']) == 2:
            podle_iso2.setdefault(x['iso2'].upper(), a3)
    out, roky = {}, {}
    for r in rows:
        a3 = r['countryiso3code'] if r['countryiso3code'] in info else podle_iso2.get(r['country']['id'])
        if a3 and r['value'] is not None:
            out[a3] = round(r['value'], 1)
            roky[r['date']] = roky.get(r['date'], 0) + 1
    CIL.write_text(json.dumps({'rok': max(roky, key=roky.get), 'aktualizace': meta.get('lastupdated'), 'staty': dict(sorted(out.items()))},
                              ensure_ascii=False, separators=(',', ':')))
    print(f'{CIL.relative_to(ROOT)}: {len(out)} států (roky {roky})')


if __name__ == '__main__':
    main()
