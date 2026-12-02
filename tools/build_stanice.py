#!/usr/bin/env python3
"""Polární stanice v Antarktidě (i česká Mendelova stanice) → data/stanice.json (vrstva „Polární stanice“).

Seznam a zajímavosti pro děti jsou ruční; polohu doplní Wikidata (CC0, P625). Stažené polohy se uloží
do tools/zdroje/stanice.json (mimo git), další spuštění už síť nepotřebuje:
    python3 tools/build_stanice.py
"""
import json
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ZDROJ = ROOT / 'tools' / 'zdroje' / 'stanice.json'
UA = 'AtlasSvetaGlobus/1.0 (static educational website)'

# (Wikidata, jméno, stát, zajímavost, článek české Wikipedie | None)
STANICE = [
    ('Q743379', 'Mendelova stanice', 'Česko', 'Česká vědecká stanice na ostrově Jamese Rosse. V létě (u nás v zimě) tu bádají čeští vědci – zkoumají počasí, ledovce, mechy a lišejníky.', 'Mendelova polární stanice'),
    ('Q243307', 'Amundsen–Scott', 'USA', 'Americká stanice přímo na jižním pólu. Půl roku je tu den a půl roku noc.', 'Amundsen–Scott (polární stanice)'),
    ('Q498627', 'McMurdo', 'USA', 'Největší stanice v Antarktidě – v létě tu žije přes tisíc lidí a má i letiště na ledu.', 'McMurdo (polární stanice)'),
    ('Q211014', 'Vostok', 'Rusko', 'Tady naměřili nejnižší teplotu na Zemi: −89,2 °C (v roce 1983). Pod stanicí je obrovské jezero ukryté pod ledem.', 'Vostok (polární stanice)'),
    ('Q403127', 'Concordia', 'Francie a Itálie', 'Stanice uprostřed ledové pláně – zkouší se tu, jak by lidé dlouho žili v izolaci třeba na Marsu.', 'Concordia (polární stanice)'),
    ('Q1571679', 'Halley VI', 'Spojené království', 'Britská stanice na nožičkách s lyžemi – když se led pohne, jde ji přesunout jinam.', 'Halley (polární stanice)'),
    ('Q588342', 'Princezna Alžběta', 'Belgie', 'Belgická stanice, která jako první běží jen na energii ze slunce a větru.', None),
    ('Q1368174', 'Esperanza', 'Argentina', 'Argentinská stanice, kde se v roce 1978 narodilo první dítě v Antarktidě.', 'Esperanza (polární stanice)'),
    ('Q7933', 'Neumayer III', 'Německo', 'Německá stanice na hydraulických nohách – každý rok ji zvednou nad nový sníh.', None),
]


def polohy():
    if ZDROJ.exists():
        return json.loads(ZDROJ.read_text())
    url = 'https://www.wikidata.org/w/api.php?' + urllib.parse.urlencode({'action': 'wbgetentities', 'ids': '|'.join(q for q, *_ in STANICE), 'props': 'claims', 'format': 'json'})
    d = json.load(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=60))
    out = {}
    for qid, e in d['entities'].items():
        k = e.get('claims', {}).get('P625', [{}])[0].get('mainsnak', {}).get('datavalue', {}).get('value', {})
        if k:
            out[qid] = [round(k['longitude'], 4), round(k['latitude'], 4)]
    ZDROJ.parent.mkdir(parents=True, exist_ok=True)
    ZDROJ.write_text(json.dumps(out, indent=1))
    return out


def main():
    p = polohy()
    features = []
    for qid, jmeno, stat, zajimavost, wiki in STANICE:
        if qid not in p:
            print('! bez polohy', jmeno)
            continue
        vl = {'n': jmeno, 'stat': stat, 'z': zajimavost, 'cz': 1 if stat == 'Česko' else 0}
        if wiki:
            vl['wiki'] = wiki
        features.append({'type': 'Feature', 'properties': vl, 'geometry': {'type': 'Point', 'coordinates': p[qid]}})
    cil = ROOT / 'data' / 'stanice.json'
    cil.write_text(json.dumps({'type': 'FeatureCollection', 'features': features}, ensure_ascii=False, separators=(',', ':')))
    print(f'{cil.relative_to(ROOT)}: {len(features)} stanic, {cil.stat().st_size} B')


if __name__ == '__main__':
    main()
