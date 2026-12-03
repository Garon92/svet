#!/usr/bin/env python3
"""Kontrola českých názvů (A068): najde v datech názvy, které vypadají anglicky (River, Mount, Lake, Island…),
a zapíše je do tools/podezrele_nazvy.txt k ruční kontrole. Opravy patří do tools/nazvy_opravy.json
(build_data.py je použije při dalším sestavení dat).
Spuštění: python3 tools/kontrola_nazvu.py
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / 'data'
VYSTUP = ROOT / 'tools' / 'podezrele_nazvy.txt'

# Anglická slova, která se v českém názvu objevit nemají (kromě vlastních jmen jako „Mount Everest“ – ta jsou
# na seznamu výjimek níže).
ANGLICKA = re.compile(r'\b(River|Rivers|Mountains?|Mount|Mt\.?|Lake|Lakes|Island|Islands|Isle|Desert|Sea|Gulf|Bay|Range|'
                      r'Plateau|Falls|Peak|Valley|Strait|Cape|Basin|Hills?|Creek|Lowland|Highlands?|Ocean|Channel|Sound|'
                      r'Coast|Forest|Glacier|Volcano|North|South|East|West|Upper|Lower|Great|Little|Saint|City)\b')
VYJIMKY = {'Mount Everest', 'Mount Kenya', 'Mount Cook', 'Mount Kosciuszko', 'Mount Rushmore', 'Great Barrier Reef',
           'Salt Lake City', 'Mexico City', 'Kuwait City', 'Panama City', 'Guatemala City', 'Belize City', 'Quezon City',
           'Ho Či Minovo Město', 'Cape Town', 'Cape Coast', 'Island'}  # Island = česky Iceland
SOUBORY = ['mesta.json', 'reky.json', 'reky_rejstrik.json', 'pohori.json', 'jezera.json', 'jezera_vse.json', 'priroda_popisky.json',
           'staty.json', 'rekordy.json', 'unesco.json', 'zvirata.json', 'stanice.json', 'radia.json', 'hrady.json']


def nazvy(d):
    """Všechny dvojice (název, článek) z GeoJSONu nebo seznamu."""
    prvky = d.get('features', []) if isinstance(d, dict) else d if isinstance(d, list) else []
    for f in prvky:
        p = f.get('properties', f) if isinstance(f, dict) else {}
        for klic in ('name', 'nazev', 'n'):
            if isinstance(p.get(klic), str):
                yield p[klic], p.get('wiki')


def main():
    radky = []
    for soubor in SOUBORY:
        cesta = DATA / soubor
        if not cesta.exists():
            continue
        try:
            d = json.loads(cesta.read_text())
        except json.JSONDecodeError:
            continue
        videno = set()
        for nazev, wiki in nazvy(d):
            if nazev in videno or nazev in VYJIMKY:
                continue
            videno.add(nazev)
            if not ANGLICKA.search(nazev):
                continue
            # Česká Wikipedie má článek se stejným jménem (třeba „Mount Logan“) → tak se název píše i česky.
            if wiki and re.sub(r'\s*\(.*\)$', '', wiki) == nazev:
                continue
            radky.append(f'{soubor}\t{nazev}\t{wiki or "– bez českého článku –"}')
    VYSTUP.write_text('# Podezřelé (anglické) názvy k ruční kontrole – vytváří tools/kontrola_nazvu.py\n'
                      '# soubor\tnázev\tčlánek české Wikipedie\n' + '\n'.join(radky) + ('\n' if radky else ''))
    print(f'{len(radky)} podezřelých názvů → {VYSTUP.relative_to(ROOT)}')


if __name__ == '__main__':
    main()
