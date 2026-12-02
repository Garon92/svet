#!/usr/bin/env python3
"""Zoologické zahrady v Česku → data/zoo.json (vrstva „ZOO v Česku“).

Seznam a krátké zajímavosti jsou ruční; polohu a oficiální web doplní Wikidata (CC0, P625 a P856).
Stažená data se uloží do tools/zdroje/zoo.json (mimo git), další spuštění už síť nepotřebuje:
    python3 tools/build_zoo.py
"""
import json
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ZDROJ = ROOT / 'tools' / 'zdroje' / 'zoo.json'
UA = 'AtlasSvetaGlobus/1.0 (static educational website)'

# (Wikidata, jméno na mapě, zajímavost | None, článek české Wikipedie)
ZOO = [
    ('Q220086', 'Zoo Praha', 'Jedna z nejlepších zoo na světě – žijí tu gorily, sloni i obří želvy z Galapág.', 'Zoo Praha'),
    ('Q2698060', 'Zoo Dvůr Králové', 'Safari: africká zvířata – žirafy, zebry a nosorožce – uvidíš i ze safaribusu.', 'Zoologická zahrada Dvůr Králové'),
    ('Q2533994', 'Zoo Plzeň', 'Zoologická a botanická zahrada – zvířata i rostliny z celého světa.', 'Zoologická a botanická zahrada města Plzně'),
    ('Q10861305', 'Zoo Brno', 'Zoo na Mniší hoře – žijí tu třeba lední medvědi.', 'Zoo Brno'),
    ('Q3562223', 'Zoo Ostrava', 'Jedna z největších zoo v Česku – se slony a velkým botanickým parkem.', 'Zoologická zahrada a botanický park Ostrava'),
    ('Q2315180', 'Zoo Liberec', 'Nejstarší zoo v Česku – otevřela v roce 1919.', 'Zoologická zahrada Liberec'),
    ('Q10861313', 'Zoo Olomouc', 'Zoo na Svatém Kopečku s vyhlídkou na celou Hanou.', 'Zoologická zahrada Olomouc'),
    ('Q10861319', 'Zoo Zlín', 'Zoo Lešná u zámku – zvířata jsou rozdělená podle světadílů.', 'Zoologická zahrada Zlín'),
    ('Q8079417', 'Zoo Ústí nad Labem', None, 'Zoologická zahrada Ústí nad Labem'),
    ('Q10856999', 'Zoo Děčín', 'Zoo na skále Pastýřská stěna vysoko nad Labem.', 'Zoologická zahrada Děčín – Pastýřská stěna'),
    ('Q10861309', 'Zoo Jihlava', None, 'Zoologická zahrada Jihlava'),
    ('Q8553030', 'Zoo Hluboká', None, 'Zoo Hluboká'),
    ('Q10861307', 'Zoo Hodonín', None, 'Zoologická zahrada Hodonín'),
    ('Q11756334', 'Zoo Tábor', None, 'Zoologická zahrada Tábor'),
    ('Q12045888', 'Zoopark Chomutov', 'Velký zoopark v lese – žijí tu i zvířata z Evropy a Asie a je tu skanzen.', 'Zoopark Chomutov'),
    ('Q10861328', 'Zoopark Vyškov', 'Zoopark plný domácích zvířat – jako na velkém statku.', 'Zoopark Vyškov'),
    ('Q10856998', 'Zoo Chleby', None, 'Zoologická zahrada Chleby'),
    ('Q8546991', 'Zoo Dvorec', None, 'ZOO Dvorec'),
    ('Q32759958', 'Zoo Na Hrádečku', None, 'Zoo Na Hrádečku'),
]


def stahni():
    if ZDROJ.exists():
        return json.loads(ZDROJ.read_text())
    url = 'https://www.wikidata.org/w/api.php?' + urllib.parse.urlencode({'action': 'wbgetentities', 'ids': '|'.join(q for q, *_ in ZOO), 'props': 'claims', 'format': 'json'})
    d = json.load(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=60))
    out = {}
    for qid, e in d['entities'].items():
        c = e.get('claims', {})
        k = c.get('P625', [{}])[0].get('mainsnak', {}).get('datavalue', {}).get('value', {})
        web = c.get('P856', [{}])[0].get('mainsnak', {}).get('datavalue', {}).get('value')
        if k:
            out[qid] = {'bod': [round(k['longitude'], 4), round(k['latitude'], 4)], 'web': web}
    ZDROJ.parent.mkdir(parents=True, exist_ok=True)
    ZDROJ.write_text(json.dumps(out, indent=1))
    return out


def main():
    d = stahni()
    features = []
    for qid, jmeno, zajimavost, wiki in ZOO:
        x = d.get(qid)
        if not x:
            print('! bez polohy', jmeno)
            continue
        vl = {'n': jmeno, 'wiki': wiki}
        if zajimavost:
            vl['z'] = zajimavost
        if x.get('web', '') and x['web'].startswith('http'):
            vl['web'] = x['web']
        features.append({'type': 'Feature', 'properties': vl, 'geometry': {'type': 'Point', 'coordinates': x['bod']}})
    cil = ROOT / 'data' / 'zoo.json'
    cil.write_text(json.dumps({'type': 'FeatureCollection', 'features': features}, ensure_ascii=False, separators=(',', ':')))
    print(f'{cil.relative_to(ROOT)}: {len(features)} zoo, {cil.stat().st_size} B')


if __name__ == '__main__':
    main()
