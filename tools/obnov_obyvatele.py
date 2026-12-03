#!/usr/bin/env python3
"""Počet obyvatel států – roční aktualizace z Wikidat (A071).

Stáhne z Wikidat nejnovější údaj o počtu obyvatel (vlastnost P1082 s datem P585, přednost má údaj označený
jako preferovaný) pro všechny státy v data/staty_info.json a přepíše v něm „obyvatel“ a „rok“ – rok se ukazuje
v kartě státu („Obyvatel … (2024)“). Starší údaj než ten, který už v datech je, se nikdy nepoužije.
Mezipaměť tools/wikidata_staty.json se srovná, aby další úplné sestavení dat (build_data.py) dalo stejná čísla.
Jednou ročně to spouští .github/workflows/obyvatele.yml. Data z Wikidat jsou CC0.

Spuštění: python3 tools/obnov_obyvatele.py
"""
import json
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import wikidata  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
INFO = ROOT / 'data' / 'staty_info.json'
CACHE = ROOT / 'tools' / 'wikidata_staty.json'


def main():
    info = json.loads(INFO.read_text())
    qids = sorted({v['qid'] for v in info.values() if v.get('qid')})
    with tempfile.TemporaryDirectory() as d:
        nove = wikidata.country_facts(qids, Path(d) / 'fakta.json')
    cache = json.loads(CACHE.read_text()) if CACHE.exists() else {}
    zmeny = []
    for kod, s in info.items():
        q = s.get('qid')
        n = nove.get(q) or {}
        if not n.get('obyvatel') or not n.get('rok'):
            continue
        stary_rok, novy_rok = str(s.get('rok') or '0'), str(n['rok'])
        if novy_rok < stary_rok:
            continue  # nikdy ne starší údaj, než už v datech je
        if n['obyvatel'] != s.get('obyvatel') or novy_rok != stary_rok:
            zmeny.append((kod, s.get('name'), s.get('obyvatel'), s.get('rok'), n['obyvatel'], novy_rok))
            s['obyvatel'], s['rok'] = n['obyvatel'], novy_rok
        cache[q] = {**cache.get(q, {}), 'obyvatel': n['obyvatel'], 'rok': novy_rok}
    INFO.write_text(json.dumps(info, ensure_ascii=False, separators=(',', ':')))
    CACHE.write_text(json.dumps(dict(sorted(cache.items())), ensure_ascii=False, indent=0))
    for kod, nazev, stary, stary_rok, novy, novy_rok in sorted(zmeny, key=lambda z: -(z[4] or 0))[:25]:
        print(f'  {kod} {nazev}: {stary or "?"} ({stary_rok or "?"}) → {novy} ({novy_rok})')
    print(f'Počet obyvatel: změněno {len(zmeny)} států.')


if __name__ == '__main__':
    main()
