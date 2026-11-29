#!/usr/bin/env python3
"""Na které straně silnice se jezdí (Wikidata P1622) → data/jizda.json {kód státu: "L" | "P"}.
Spuštění: python3 tools/build_jizda.py
"""
import json
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UA = 'AtlasSvetaGlobus/1.0 (static educational website)'
VLEVO, VPRAVO = 'Q11920728', 'Q14565199'  # „vlevo“ a „vpravo“


def main():
    info = json.loads((ROOT / 'data' / 'staty_info.json').read_text())
    qid = {k: v['qid'] for k, v in info.items() if v.get('qid')}
    ids = sorted(set(qid.values()))
    strana = {}
    for i in range(0, len(ids), 50):
        url = 'https://www.wikidata.org/w/api.php?' + urllib.parse.urlencode({
            'action': 'wbgetentities', 'ids': '|'.join(ids[i:i + 50]), 'props': 'claims', 'format': 'json'})
        with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=60) as r:
            d = json.load(r)
        for q, e in d.get('entities', {}).items():
            tvrzeni = [c for c in e.get('claims', {}).get('P1622', []) if c.get('rank') != 'deprecated']
            # Když se strana změnila (Samoa 2009), platí tvrzení s preferovaným pořadím.
            if any(c.get('rank') == 'preferred' for c in tvrzeni):
                tvrzeni = [c for c in tvrzeni if c.get('rank') == 'preferred']
            hodnoty = {c['mainsnak'].get('datavalue', {}).get('value', {}).get('id') for c in tvrzeni}
            if hodnoty == {VLEVO}:
                strana[q] = 'L'
            elif hodnoty == {VPRAVO}:
                strana[q] = 'P'
        time.sleep(1)
    vystup = {k: strana[q] for k, q in qid.items() if q in strana}
    (ROOT / 'data' / 'jizda.json').write_text(json.dumps(vystup, separators=(',', ':')))
    vlevo = sorted(info[k]['name'] for k, v in vystup.items() if v == 'L')
    print(len(vystup), 'území, vlevo', len(vlevo), ':', ', '.join(vlevo))


if __name__ == '__main__':
    main()
