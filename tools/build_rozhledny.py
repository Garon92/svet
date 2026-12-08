#!/usr/bin/env python3
"""Rozhledny Česka pro vrstvu „Rozhledny Česka“ (H018) → assets/rozhledny-data.js.

Z Wikidat (CC0) vezme rozhledny v Česku (P31/P279* rozhledna Q1440300, stát Česko) s polohou, fotkou a článkem
na české Wikipedii a vybere 100 nejznámějších (podle počtu článků ve Wikipediích). Výška (P2048), rok postavení
(P571) a obec (P131) jsou z Wikidat; popis je krátká věta z těchto údajů. Stažená data se uloží do
tools/zdroje/rozhledny.json (mimo git), další spuštění už síť nepotřebuje:
    python3 tools/build_rozhledny.py
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'tools'))
import wikidata  # noqa: E402

ZDROJ = ROOT / 'tools' / 'zdroje' / 'rozhledny.json'
CIL = ROOT / 'assets' / 'rozhledny-data.js'
POCET = 100
# Ruční opravy chyb ve Wikidatech (podle článku na české Wikipedii nebo webu obce):
OPRAVY_VYSKY = {'Strupčice (rozhledna)': 7.5}  # web obce Strupčice: celková výška 7,5 m (Wikidata 75 m)
# Stavby, které nejsou rozhlednou přístupnou veřejnosti.
VYRADIT = {'Vysílač Velká Javořina'}

DOTAZ = '''
SELECT ?item ?nazev ?coord ?vyska ?jednotka ?rok ?presnost ?obecNazev ?wiki ?odkazu WHERE {
  ?item wdt:P31/wdt:P279* wd:Q1440300 ; wdt:P17 wd:Q213 ; wdt:P625 ?coord ; wdt:P18 ?foto ; wikibase:sitelinks ?odkazu .
  ?wiki schema:about ?item ; schema:isPartOf <https://cs.wikipedia.org/> .
  OPTIONAL { ?item rdfs:label ?nazev FILTER(LANG(?nazev) = "cs") }
  OPTIONAL { ?item p:P2048/psv:P2048 [ wikibase:quantityAmount ?vyska ; wikibase:quantityUnit ?jednotka ] }
  OPTIONAL { ?item p:P571/psv:P571 [ wikibase:timeValue ?rok ; wikibase:timePrecision ?presnost ] }
  OPTIONAL { ?item wdt:P131 ?obec . ?obec rdfs:label ?obecNazev FILTER(LANG(?obecNazev) = "cs") }
}'''


def stahni():
    if ZDROJ.exists():
        return json.loads(ZDROJ.read_text())
    rows = wikidata.sparql(DOTAZ)
    ZDROJ.parent.mkdir(exist_ok=True)
    ZDROJ.write_text(json.dumps(rows, ensure_ascii=False))
    return rows


def velke(t):
    return t[:1].upper() + t[1:] if t else t


def jmeno(nazev):
    """„Krudum (rozhledna)“ → „Rozhledna Krudum“ – závorka z Wikipedie dětem nic neříká."""
    m = re.match(r'^(.*?) \((?:(.*), )?rozhledna\)$', nazev)
    if not m:
        return nazev
    zaklad = m[1] + (f' ({m[2]})' if m[2] else '')
    return zaklad if re.search(r'rozhledn|vyhlídk|věž', zaklad, re.I) else f'Rozhledna {zaklad}'


def main():
    rows = stahni()
    vezi = {}
    for r in rows:
        q = r['item']['value'].rsplit('/', 1)[1]
        m = re.match(r'Point\(([-\d.eE]+) ([-\d.eE]+)\)', r['coord']['value'])
        if not m:
            continue
        wiki = r['wiki']['value'].rsplit('/wiki/', 1)[1]
        from urllib.parse import unquote
        wiki = unquote(wiki).replace('_', ' ')
        v = vezi.setdefault(q, {'bod': [round(float(m[1]), 4), round(float(m[2]), 4)], 'wiki': wiki,
                                'nazev': r.get('nazev', {}).get('value') or re.sub(r'\s*\([^)]*\)$', '', wiki),
                                'odkazu': int(r['odkazu']['value']), 'vyska': None, 'rok': None, 'obec': None})
        # Výška jen v metrech (Q11573), rok jen s přesností aspoň na rok (9).
        if r.get('jednotka', {}).get('value', '').endswith('/Q11573') and v['vyska'] is None:
            v['vyska'] = float(r['vyska']['value'])
        if r.get('rok') and int(r.get('presnost', {}).get('value', 0)) >= 9 and v['rok'] is None:
            rok = re.match(r'([+-]?\d+)-', r['rok']['value'])
            if rok:
                v['rok'] = int(rok[1])
        if r.get('obecNazev') and not v['obec']:
            v['obec'] = r['obecNazev']['value']
    for v in vezi.values():
        v['vyska'] = OPRAVY_VYSKY.get(v['wiki'], v['vyska'])
    vyber = sorted((v for v in vezi.values() if v['wiki'] not in VYRADIT), key=lambda v: (-v['odkazu'], -(v['vyska'] or 0), v['nazev']))[:POCET]
    vyber.sort(key=lambda v: v['nazev'])
    radky = []
    for v in vyber:
        vyska = f"{v['vyska']:.1f}".rstrip('0').rstrip('.').replace('.', ',') if v['vyska'] else None
        # Popis pro děti: výška přirovnaná k domu nebo k Petřínské rozhledně (63,5 m) a rok postavení.
        veta = ''
        if vyska:
            m = v['vyska']
            srovnani = (f"jako {max(2, round(m / 3))}patrový dům" if m < 50 else 'skoro jako Petřínská rozhledna' if m < 63
                        else 'vyšší než Petřínská rozhledna')
            veta = f"Je vysoká {vyska} m – {srovnani}."
        if v['rok']:
            veta += f" Postavili ji v roce {v['rok']}." if veta else f"Postavili ji v roce {v['rok']}."
        veta = veta.strip() or 'Rozhledna s výhledem do kraje.'
        # Petřínská rozhledna je měřítko pro ostatní (v celém glóbu 63,5 m).
        if v['nazev'] == 'Petřínská rozhledna':
            vyska, veta = '63,5', 'Pražská „Eiffelovka“ – podle ní tu porovnáváme výšku ostatních rozhleden.' + (f" Postavili ji v roce {v['rok']}." if v['rok'] else '')
        udaje = ' · '.join(x for x in [v['obec'], f'{vyska} m' if vyska else None, str(v['rok']) if v['rok'] else None] if x) or 'Česko'
        radky.append([velke(jmeno(v['nazev'])), v['bod'], '🗼', veta, v['wiki'], udaje])
    js = ('// Rozhledny Česka (H018): 100 nejznámějších podle Wikidat (CC0) – vytvořil tools/build_rozhledny.py, ručně neupravovat.\n'
          '// [jméno, [délka, šířka], ikona, popis, článek české Wikipedie, výška · rok]\n'
          'export const ROZHLEDNY = [\n'
          + ''.join(f'  {json.dumps(r, ensure_ascii=False)},\n' for r in radky) + '];\n')
    CIL.write_text(js)
    print(f'{CIL.relative_to(ROOT)}: {len(radky)} rozhleden (z {len(vezi)} s fotkou a článkem)')


if __name__ == '__main__':
    main()
