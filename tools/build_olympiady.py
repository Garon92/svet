#!/usr/bin/env python3
"""Olympijské hry – kde se konaly (a kde budou) letní a zimní hry → data/olympiady.json.

Seznam pořadatelů a zajímavostí (i české medaile) je ruční; polohu měst doplní Wikidata (CC0, P625) podle článku
české Wikipedie. Stažené polohy se uloží do tools/zdroje/olympiady.json (mimo git):
    python3 tools/build_olympiady.py
"""
import json
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ZDROJ = ROOT / 'tools' / 'zdroje' / 'olympiady.json'
UA = 'AtlasSvetaGlobus/1.0 (static educational website)'

# (město, článek české Wikipedie, letní hry, zimní hry, zajímavost | None)
MESTA = [
    ('Athény', 'Athény', [1896, 2004], [], 'První novodobé olympijské hry (1896) navázaly na hry ve starověkém Řecku.'),
    ('Paříž', 'Paříž', [1900, 1924, 2024], [], 'Paříž pořádala letní hry třikrát – naposledy v roce 2024.'),
    ('St. Louis', 'St. Louis', [1904], [], None),
    ('Londýn', 'Londýn', [1908, 1948, 2012], [], 'Londýn pořádal letní hry třikrát. V roce 2012 tu Barbora Špotáková podruhé vyhrála hod oštěpem.'),
    ('Stockholm', 'Stockholm', [1912], [], None),
    ('Antverpy', 'Antverpy', [1920], [], 'Na hrách v Antverpách poprvé zavlála olympijská vlajka s pěti kruhy.'),
    ('Amsterdam', 'Amsterdam', [1928], [], 'V Amsterdamu poprvé hořel olympijský oheň.'),
    ('Los Angeles', 'Los Angeles', [1932, 1984, 2028], [], None),
    ('Berlín', 'Berlín', [1936], [], 'Do Berlína poprvé doběhla olympijská pochodeň z Olympie v Řecku.'),
    ('Helsinky', 'Helsinky', [1952], [], 'V Helsinkách vyhrál Emil Zátopek tři zlaté medaile – v běhu na 5 a 10 km a v maratonu.'),
    ('Melbourne', 'Melbourne', [1956], [], 'První olympijské hry na jižní polokouli.'),
    ('Řím', 'Řím', [1960], [], None),
    ('Tokio', 'Tokio', [1964, 2020], [], 'V Tokiu 1964 získala gymnastka Věra Čáslavská tři zlaté. Hry 2020 se kvůli covidu konaly až v roce 2021.'),
    ('Ciudad de México', 'Ciudad de México', [1968], [], 'V Mexiku získala Věra Čáslavská čtyři zlaté medaile.'),
    ('Mnichov', 'Mnichov', [1972], [], None),
    ('Montréal', 'Montréal', [1976], [], None),
    ('Moskva', 'Moskva', [1980], [], None),
    ('Soul', 'Soul', [1988], [], None),
    ('Barcelona', 'Barcelona', [1992], [], 'V Barceloně vyhrál Jan Železný první ze tří olympijských zlatých v hodu oštěpem.'),
    ('Atlanta', 'Atlanta', [1996], [], None),
    ('Sydney', 'Sydney', [2000], [], None),
    ('Peking', 'Peking', [2008], [2022], 'Jediné město, kde byly letní i zimní hry. V roce 2008 tu poprvé vyhrála oštěpařka Barbora Špotáková.'),
    ('Rio de Janeiro', 'Rio de Janeiro', [2016], [], 'První olympijské hry v Jižní Americe.'),
    ('Brisbane', 'Brisbane', [2032], [], None),
    ('Chamonix', 'Chamonix-Mont-Blanc', [], [1924], 'Tady se v roce 1924 konaly první zimní olympijské hry.'),
    ('Svatý Mořic', 'Svatý Mořic', [], [1928, 1948], None),
    ('Lake Placid', 'Lake Placid', [], [1932, 1980], None),
    ('Garmisch-Partenkirchen', 'Garmisch-Partenkirchen', [], [1936], None),
    ('Oslo', 'Oslo', [], [1952], None),
    ('Cortina d’Ampezzo', 'Cortina d’Ampezzo', [], [1956, 2026], 'V roce 2026 tu byly zimní hry spolu s Milánem.'),
    ('Squaw Valley', 'Olympic Valley', [], [1960], None),
    ('Innsbruck', 'Innsbruck', [], [1964, 1976], None),
    ('Grenoble', 'Grenoble', [], [1968], None),
    ('Sapporo', 'Sapporo', [], [1972], None),
    ('Sarajevo', 'Sarajevo', [], [1984], None),
    ('Calgary', 'Calgary', [], [1988], None),
    ('Albertville', 'Albertville', [], [1992], None),
    ('Lillehammer', 'Lillehammer', [], [1994], None),
    ('Nagano', 'Nagano', [], [1998], 'V Naganu vyhráli čeští hokejisté olympijský turnaj – Česko tehdy slavilo v ulicích.'),
    ('Salt Lake City', 'Salt Lake City', [], [2002, 2034], None),
    ('Turín', 'Turín', [], [2006], None),
    ('Vancouver', 'Vancouver', [], [2010], 'Ve Vancouveru vyhrála rychlobruslařka Martina Sáblíková dvě zlaté medaile.'),
    ('Soči', 'Soči', [], [2014], None),
    ('Pchjongčchang', 'Pchjongčchang', [], [2018], 'Tady vyhrála Ester Ledecká zlato na lyžích i na snowboardu – jako první v historii.'),
    ('Milán', 'Milán', [], [2026], 'V roce 2026 tu byly zimní hry spolu s Cortinou d’Ampezzo.'),
]


def polohy():
    if ZDROJ.exists():
        return json.loads(ZDROJ.read_text())
    out = {}
    tituly = [w for _, w, *_ in MESTA]
    for i in range(0, len(tituly), 40):
        cast = tituly[i:i + 40]
        url = 'https://www.wikidata.org/w/api.php?' + urllib.parse.urlencode({'action': 'wbgetentities', 'sites': 'cswiki', 'titles': '|'.join(cast), 'props': 'claims|sitelinks', 'sitefilter': 'cswiki', 'format': 'json'})
        d = json.load(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=60))
        for qid, e in d['entities'].items():
            titul = e.get('sitelinks', {}).get('cswiki', {}).get('title')
            k = e.get('claims', {}).get('P625', [{}])[0].get('mainsnak', {}).get('datavalue', {}).get('value', {})
            if titul and k:
                out[titul] = [round(k['longitude'], 4), round(k['latitude'], 4)]
    ZDROJ.parent.mkdir(parents=True, exist_ok=True)
    ZDROJ.write_text(json.dumps(out, ensure_ascii=False, indent=1))
    return out


def main():
    p = polohy()
    features = []
    for jmeno, wiki, letni, zimni, zajimavost in MESTA:
        if wiki not in p:
            print('! bez polohy', jmeno, wiki)
            continue
        vl = {'n': jmeno, 'wiki': wiki, 'l': letni, 'z': zimni, 'druh': 'obe' if letni and zimni else 'letni' if letni else 'zimni',
              'popisek': f"{jmeno} {' · '.join(str(r) for r in sorted(letni + zimni))}"}
        if zajimavost:
            vl['zaj'] = zajimavost
        features.append({'type': 'Feature', 'properties': vl, 'geometry': {'type': 'Point', 'coordinates': p[wiki]}})
    cil = ROOT / 'data' / 'olympiady.json'
    cil.write_text(json.dumps({'type': 'FeatureCollection', 'features': features}, ensure_ascii=False, separators=(',', ':')))
    print(f'{cil.relative_to(ROOT)}: {len(features)} měst, {cil.stat().st_size // 1024} kB')


if __name__ == '__main__':
    main()
