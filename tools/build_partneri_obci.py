#!/usr/bin/env python3
"""Partnerská města 200 největších obcí Česka (G028) → data/partneri_obci.json.

Z Wikidat: obec (podle článku na české Wikipedii) → vlastnost P190 (partnerské město / obec / region), bez partnerství,
která skončila (kvalifikátor P582). U partnera české jméno (jinak anglické), článek na české Wikipedii, souřadnice (P625)
a stát (P17 → kód ISO 3166-1 alpha-3, P298). Formát: {"obce": {"Plzeň": [[jméno, ISO3, délka, šířka, článek | null], …]}}.
Spuštění z kořene repozitáře (potřebuje internet): python3 tools/build_partneri_obci.py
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


def entity(ids, props):
    out = {}
    ids = list(ids)
    for i in range(0, len(ids), 50):
        d = dotaz({'action': 'wbgetentities', 'format': 'json', 'ids': '|'.join(ids[i:i + 50]), 'props': props,
                   'languages': 'cs|en', 'sitefilter': 'cswiki'})
        out.update(d.get('entities', {}))
        time.sleep(3)
    return out


def platne(claims, vlastnost):
    """Hodnoty vlastnosti bez zastaralých a bez těch, které už skončily (P582)."""
    for c in claims.get(vlastnost, []):
        if c.get('rank') == 'deprecated' or c.get('qualifiers', {}).get('P582'):
            continue
        v = c['mainsnak'].get('datavalue', {}).get('value')
        if v is not None:
            yield v


def main():
    obce = json.loads((ROOT / 'data/cesko_obce.json').read_text())['obce']
    tituly = [o[7] if isinstance(o[7], str) else o[0] for o in obce[:200]]
    partneri_obci = {}
    for i in range(0, len(tituly), 50):
        d = dotaz({'action': 'wbgetentities', 'format': 'json', 'sites': 'cswiki', 'props': 'claims|sitelinks', 'sitefilter': 'cswiki',
                   'titles': '|'.join(tituly[i:i + 50])})
        for e in d.get('entities', {}).values():
            t = e.get('sitelinks', {}).get('cswiki', {}).get('title')
            p = [v['id'] for v in platne(e.get('claims', {}), 'P190') if isinstance(v, dict) and v.get('id')]
            if t and p:
                partneri_obci[t] = list(dict.fromkeys(p))
        time.sleep(3)
    vsichni = {q for p in partneri_obci.values() for q in p}
    ent = entity(vsichni, 'labels|claims|sitelinks')
    staty = {v['id'] for e in ent.values() for v in platne(e.get('claims', {}), 'P17') if isinstance(v, dict)}
    ent_staty = entity(staty, 'claims')
    iso3 = {q: next(platne(e.get('claims', {}), 'P298'), None) for q, e in ent_staty.items()}
    vysledek = {}
    for obec, qs in partneri_obci.items():
        radky = []
        for q in qs:
            e = ent.get(q) or {}
            jmeno = (e.get('labels', {}).get('cs') or e.get('labels', {}).get('en') or {}).get('value')
            sour = next(platne(e.get('claims', {}), 'P625'), None)
            stat = next((iso3.get(v['id']) for v in platne(e.get('claims', {}), 'P17') if isinstance(v, dict)), None)
            if not jmeno or not sour or not stat:
                continue
            clanek = e.get('sitelinks', {}).get('cswiki', {}).get('title')
            radky.append([jmeno, stat, round(sour['longitude'], 3), round(sour['latitude'], 3), clanek])
        # Stejné jméno ve stejném státě dvakrát (Brusel – město i region): nechat jen to s článkem.
        jednou = {}
        for r in radky:
            k = (r[0], r[1])
            if k not in jednou or (r[4] and not jednou[k][4]):
                jednou[k] = r
        if jednou:
            vysledek[obec] = sorted(jednou.values(), key=lambda r: r[0])
    (ROOT / 'data/partneri_obci.json').write_text(json.dumps(
        {'zdroj': 'Wikidata (P190 – partnerská města; bez ukončených partnerství)', 'obce': vysledek}, ensure_ascii=False, separators=(',', ':')))
    print(f'obcí s partnery: {len(vysledek)} z {len(tituly)}, partnerů celkem {sum(len(v) for v in vysledek.values())}')


if __name__ == '__main__':
    main()
