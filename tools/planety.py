#!/usr/bin/env python3
"""Povrch Měsíce a Marsu pro glóbus: mapy ve válcovém zobrazení převede do Mercatorova zobrazení (jako dlaždice webových map).

Zdroje (volné dílo):
  Měsíc – NASA SVS, CGI Moon Kit (LRO LROC): https://svs.gsfc.nasa.gov/4720 – lroc_color_poles_2k.tif
  Mars  – USGS / NASA Viking MDIM 2.1 barevná mozaika: Wikimedia Commons „Mars Viking MDIM21 ClrMosaic 1km.jpg“
Soubory patří do tools/zdroje/planety/ (mesic.tif, mars.jpg). Výstup: assets/planety/mesic.jpg a mars.jpg.
Spuštění: python3 tools/planety.py
"""
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ZDROJ = ROOT / 'tools' / 'zdroje' / 'planety'
CIL = ROOT / 'assets' / 'planety'
VELIKOST = 2048  # textura 2048 × 2048 – na tabletu ještě v pohodě


def merkator(obr, velikost=VELIKOST):
    """Válcové zobrazení (zeměpisná šířka lineárně) → Mercator mezi ±85,05°."""
    obr = obr.convert('RGB').resize((velikost, velikost // 2), Image.LANCZOS)
    s = np.asarray(obr)
    h = s.shape[0]
    y = (np.arange(velikost) + 0.5) / velikost
    sirka = np.degrees(np.arctan(np.sinh(np.pi * (1 - 2 * y))))
    radky = np.clip(((90 - sirka) / 180 * h).astype(int), 0, h - 1)
    return Image.fromarray(s[radky])


def main():
    CIL.mkdir(parents=True, exist_ok=True)
    for vstup, vystup in (('mesic.tif', 'mesic.jpg'), ('mars.jpg', 'mars.jpg')):
        obr = Image.open(ZDROJ / vstup)
        print(vstup, obr.size, obr.mode)
        merkator(obr).save(CIL / vystup, quality=82, optimize=True, progressive=True)
        print('  →', CIL / vystup, round((CIL / vystup).stat().st_size / 1024), 'kB')


if __name__ == '__main__':
    main()
