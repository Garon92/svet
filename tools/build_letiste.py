#!/usr/bin/env python3
"""Nejrušnější letiště světa pro vrstvu „Letiště“ (G057) → assets/letiste-data.js.

Z Wikidat (CC0) vezme letiště s kódem IATA (P238) a počtem cestujících (P3872) za rok 2023 nebo novější a vybere
50 nejrušnějších (podle posledního roku, který mají). Jméno je „Letiště + město“ (P931, česky), u měst s víc
letišti i s kódem. Letiště, která už vrstva má ručně (kód v údaji „kód XXX“ v assets/sady2.js), se vynechají.
Stažená data se uloží do tools/zdroje/letiste.json (mimo git), další spuštění už síť nepotřebuje:
    python3 tools/build_letiste.py
"""
import json
import re
import sys
from pathlib import Path
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'tools'))
import wikidata  # noqa: E402

ZDROJ = ROOT / 'tools' / 'zdroje' / 'letiste.json'
CIL = ROOT / 'assets' / 'letiste-data.js'
POCET = 50
CESKO = 10.9  # milionů obyvatel – pro srovnání v popisu
# Město, podle kterého se letiště jmenuje, když Wikidata u „obsluhovaného místa“ (P931) uvádějí víc míst.
MESTO = {'DFW': 'Dallas', 'MNL': 'Manila', 'CGK': 'Jakarta', 'IST': 'Istanbul', 'SAW': 'Istanbul', 'EWR': 'New York', 'JFK': 'New York',
         'ORD': 'Chicago', 'BKK': 'Bangkok', 'DMK': 'Bangkok', 'LAS': 'Las Vegas'}

DOTAZ = '''
SELECT ?a ?iata ?n ?t ?coord ?mesto ?mestoCs ?mestoEn ?wiki WHERE {
  ?a wdt:P238 ?iata ; wdt:P625 ?coord ; p:P3872 ?st .
  ?st ps:P3872 ?n ; pq:P585 ?t .
  FILTER(YEAR(?t) >= 2023 && ?n > 25000000)
  OPTIONAL { ?a wdt:P931 ?mesto . OPTIONAL { ?mesto rdfs:label ?mestoCs FILTER(LANG(?mestoCs) = "cs") }
             OPTIONAL { ?mesto rdfs:label ?mestoEn FILTER(LANG(?mestoEn) = "en") } }
  OPTIONAL { ?wiki schema:about ?a ; schema:isPartOf <https://cs.wikipedia.org/> }
}'''


def stahni():
    if ZDROJ.exists():
        return json.loads(ZDROJ.read_text())
    rows = wikidata.sparql(DOTAZ)
    ZDROJ.parent.mkdir(exist_ok=True)
    ZDROJ.write_text(json.dumps(rows, ensure_ascii=False))
    return rows


def main():
    sady2 = (ROOT / 'assets' / 'sady2.js').read_text()
    zac = sady2.index('letiste: {')
    rucne = set(re.findall(r'kód ([A-Z]{3})', sady2[zac:sady2.index('\n    ],', zac)]))
    letiste = {}
    for r in stahni():
        kod = r['iata']['value']
        m = re.match(r'Point\(([-\d.eE]+) ([-\d.eE]+)\)', r['coord']['value'])
        if not m or not re.fullmatch(r'[A-Z]{3}', kod):
            continue
        rok, n = int(r['t']['value'][:4]), float(r['n']['value'])
        a = letiste.setdefault(kod, {'kod': kod, 'bod': [round(float(m[1]), 3), round(float(m[2]), 3)], 'rok': 0, 'n': 0, 'mesta': [], 'wiki': None})
        if (rok, n) > (a['rok'], a['n']):
            a['rok'], a['n'] = rok, n
        mesto = r.get('mestoCs', {}).get('value') or r.get('mestoEn', {}).get('value')
        if mesto and mesto not in a['mesta']:
            a['mesta'].append(mesto)
        if r.get('wiki') and not a['wiki']:
            a['wiki'] = unquote(r['wiki']['value'].rsplit('/wiki/', 1)[1]).replace('_', ' ')
    vyber = sorted((a for a in letiste.values() if a['mesta']), key=lambda a: -a['n'])[:POCET]
    mest = {}
    for a in vyber:
        # Město z opravy, jinak to, které je v názvu článku, jinak první uvedené.
        a['mesto'] = MESTO.get(a['kod']) or next((m for m in a['mesta'] if a['wiki'] and m in a['wiki']), a['mesta'][0])
        mest[a['mesto']] = mest.get(a['mesto'], 0) + 1
    radky = []
    for a in vyber:
        if a['kod'] in rucne:
            continue
        mil = round(a['n'] / 1e6)
        krat = round(a['n'] / 1e6 / CESKO)
        nazev = f"Letiště {a['mesto']}" + (f" ({a['kod']})" if mest[a['mesto']] > 1 else '')
        text = (f"Jedno z nejrušnějších letišť světa – v roce {a['rok']} jím prošlo asi {mil} milionů cestujících, "
                f"{'zhruba tolik, kolik má Česko obyvatel' if krat <= 1 else f'{krat}× víc, než má Česko obyvatel'}.")
        radky.append([nazev, a['bod'], '✈️', text, a['wiki'], f"{a['mesto']} · kód {a['kod']}"])
    js = ('// Nejrušnější letiště světa (G057): 50 podle počtu cestujících z Wikidat (CC0) bez těch, která vrstva Letiště už má\n'
          '// ručně – vytvořil tools/build_letiste.py, ručně neupravovat. [jméno, [délka, šířka], ikona, popis, článek, údaj]\n'
          'export const NEJRUSNEJSI_LETISTE = [\n'
          + ''.join(f'  {json.dumps(r, ensure_ascii=False)},\n' for r in radky) + '];\n')
    CIL.write_text(js)
    print(f'{CIL.relative_to(ROOT)}: {len(radky)} letišť (z {len(vyber)} nejrušnějších, ručně už {len(rucne & {a["kod"] for a in vyber})})')


if __name__ == '__main__':
    main()
