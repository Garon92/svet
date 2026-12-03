#!/usr/bin/env python3
"""Emoji i pro starší iPady (A075): glóbus nesmí používat emoji z Unicode 15 a novější – iPad s iPadOS 15
(iPad Air 2, iPad mini 4) by místo nich ukázal prázdný čtvereček. Použij starší podobné emoji (husa → 🦢,
los → 🦌, černý pták → 🐦). Kontrola běží při každém nasazení (.github/workflows/nasazeni.yml).
Spuštění: python3 tools/kontrola_emoji.py
"""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
# Emoji 15.0 a 16.0 (samostatné znaky)
NOVE = {0x1F6DC, 0x1FA75, 0x1FA76, 0x1FA77, 0x1FA87, 0x1FA88, 0x1FA89, 0x1FA8F, 0x1FAAD, 0x1FAAE, 0x1FAAF,
        0x1FABB, 0x1FABC, 0x1FABD, 0x1FABE, 0x1FABF, 0x1FAC6, 0x1FACE, 0x1FACF, 0x1FADA, 0x1FADB, 0x1FADC,
        0x1FADF, 0x1FAE8, 0x1FAE9, 0x1FAF7, 0x1FAF8}
# Emoji 15.0 a 15.1 složené přes ZWJ (černý pták, fénix, limetka, hnědá houba, rozbitý řetěz, kroucení hlavou)
NOVE_ZWJ = ['🐦‍⬛', '🐦‍🔥', '🍋‍🟩', '🍄‍🟫', '⛓️‍💥', '⛓‍💥', '🙂‍↔️', '🙂‍↕️']
SOUBORY = [*sorted((ROOT / 'assets').glob('*.js')), *sorted((ROOT / 'data').glob('*.json')), ROOT / 'index.html',
           ROOT / 'tools' / 'zvirata.json', ROOT / 'tools' / 'build_zvuky.py']


def main():
    nalezeno = []
    for f in SOUBORY:
        if not f.exists():
            continue
        for i, radek in enumerate(f.read_text(encoding='utf-8').splitlines(), 1):
            spatne = [z for z in NOVE_ZWJ if z in radek] + sorted({ch for ch in radek if ord(ch) in NOVE})
            if spatne:
                nalezeno.append(f'{f.relative_to(ROOT)}:{i}: {" ".join(spatne)}')
    if nalezeno:
        print('Emoji, která starší iPady neukážou:\n' + '\n'.join(nalezeno))
        sys.exit(1)
    print('Emoji v pořádku – žádné z Unicode 15 a novější.')


if __name__ == '__main__':
    main()
