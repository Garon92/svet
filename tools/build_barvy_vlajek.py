#!/usr/bin/env python3
"""Barvy vlajek → data/barvy_vlajek.json (album vlajek: třídění podle barev, E055).

U každé vlajky z data/vlajky/*.png spočítá, které základní barvy zabírají aspoň 2,2 % plochy
(malé znaky a erby se tak nepočítají; oranžová až od 4 %, ať se nepočítají hnědé orly ve znacích). Spouští se ručně po změně vlajek: python3 tools/build_barvy_vlajek.py
"""
import colorsys
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
BARVY = ['cervena', 'oranzova', 'zluta', 'zelena', 'modra', 'bila', 'cerna']


def barva(r, g, b):
    h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
    if v < 0.22:
        return 'cerna'
    if s < 0.18:
        return 'bila' if v > 0.8 else None
    if s < 0.35 and v < 0.5:
        return None
    stupne = h * 360
    if stupne < 14 or stupne >= 340:
        return 'cervena'
    if stupne < 40:
        return 'oranzova'
    if stupne < 70:
        return 'zluta'
    if stupne < 170:
        return 'zelena'
    if stupne < 260:
        return 'modra'
    return None  # fialová a růžová – na vlajkách skoro nejsou


def main():
    vysledek = {}
    for p in sorted((ROOT / 'data' / 'vlajky').glob('*.png')):
        im = Image.open(p).convert('RGB').resize((60, 40), Image.NEAREST)
        px = list(im.get_flattened_data() if hasattr(im, 'get_flattened_data') else im.getdata())
        pocty = {}
        for r, g, b in px:
            k = barva(r, g, b)
            if k:
                pocty[k] = pocty.get(k, 0) + 1
        vysledek[p.stem] = [k for k in BARVY if pocty.get(k, 0) >= (0.04 if k == 'oranzova' else 0.022) * len(px)]
    cil = ROOT / 'data' / 'barvy_vlajek.json'
    cil.write_text(json.dumps(vysledek, ensure_ascii=False, separators=(',', ':')))
    print(f'{len(vysledek)} vlajek → {cil}')


if __name__ == '__main__':
    main()
