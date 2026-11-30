#!/usr/bin/env python3
"""Povrch Měsíce a Marsu pro glóbus: mapy ve válcovém zobrazení převede do Mercatorova zobrazení (jako dlaždice webových map).

Zdroje (volné dílo):
  Měsíc   – NASA SVS, CGI Moon Kit (LRO LROC): https://svs.gsfc.nasa.gov/4720 – lroc_color_poles_2k.tif
  Mars    – USGS / NASA Viking MDIM 2.1 barevná mozaika: Wikimedia Commons „Mars Viking MDIM21 ClrMosaic 1km.jpg“
  Merkur  – NASA MESSENGER: Commons „Mercury map by MESSENGER global mosaic enhancedcolor over completebasemap.png“
  Venuše  – NASA Magellan: Commons „Cylindrical Map of Venus.jpg“
  Jupiter – NASA Cassini: Commons „Jupiter Cylindrical Map - Dec 2000 PIA07782.jpg“
  Saturn, Uran a Neptun nemají pevný povrch – jejich pásy se kreslí podle barev ze snímků sond.
Soubory patří do tools/zdroje/planety/ (mesic.tif, mars.jpg). Výstup: assets/planety/*.webp (WebP je o třetinu menší než JPEG – rychlejší načtení i menší offline úložiště).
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


def plynny_obr(barvy, pasy, sum=0.06, seme=1):
    """Plynný obr: vodorovné pásy v barvách podle snímků sond (Saturn, Uran a Neptun nemají pevný povrch)."""
    rng = np.random.default_rng(seme)
    w, h = 2048, 1024
    lat = np.linspace(90, -90, h)[:, None]
    t = np.zeros((h, 1))
    for frekvence, sila, faze in pasy:
        t = t + sila * np.sin(np.radians(lat) * frekvence + faze)
    t = (t - t.min()) / max(1e-9, t.max() - t.min())
    barvy = np.array(barvy, dtype=float)
    idx = t * (len(barvy) - 1)
    i0 = np.floor(idx).astype(int).clip(0, len(barvy) - 2)
    f = idx - i0
    radek = barvy[i0[:, 0]] * (1 - f) + barvy[i0[:, 0] + 1] * f
    obraz = np.repeat(radek[:, None, :], w, axis=1)
    # jemné vlnky a šum, ať to nevypadá jako pruhovaná látka
    x = np.linspace(0, 2 * np.pi, w)[None, :]
    vlny = np.sin(x * 6 + np.radians(lat) * 30) * 0.015
    obraz = obraz * (1 + vlny[..., None] + rng.normal(0, sum / 4, (h, w, 1)))
    return Image.fromarray(np.clip(obraz, 0, 255).astype('uint8'))


def main():
    CIL.mkdir(parents=True, exist_ok=True)
    zdroje = (('mesic.tif', 'mesic.webp'), ('mars.jpg', 'mars.webp'), ('merkur.png', 'merkur.webp'), ('venuse.jpg', 'venuse.webp'), ('jupiter.jpg', 'jupiter.webp'))
    for vstup, vystup in zdroje:
        if not (ZDROJ / vstup).exists():
            print('chybí', vstup)
            continue
        obr = Image.open(ZDROJ / vstup)
        print(vstup, obr.size, obr.mode)
        merkator(obr).convert('RGB').save(CIL / vystup, 'WEBP', quality=80, method=6)
        print('  →', CIL / vystup, round((CIL / vystup).stat().st_size / 1024), 'kB')
    plyny = {
        'saturn.webp': ([(196, 164, 110), (226, 205, 160), (210, 184, 132), (236, 220, 180), (181, 150, 98)], [(9, 1, 0.3), (23, 0.5, 1.1), (41, 0.25, 2.0)]),
        'uran.webp': ([(135, 196, 204), (160, 214, 220), (148, 205, 212), (172, 222, 226)], [(5, 1, 0.2), (17, 0.25, 0.8)]),
        'neptun.webp': ([(48, 82, 186), (70, 110, 210), (58, 96, 200), (92, 132, 222), (40, 70, 170)], [(7, 1, 0.5), (19, 0.4, 1.7), (37, 0.2, 0.4)]),
    }
    for i, (vystup, (barvy, pasy)) in enumerate(plyny.items()):
        merkator(plynny_obr(barvy, pasy, seme=i + 1)).convert('RGB').save(CIL / vystup, 'WEBP', quality=80, method=6)
        print('  →', CIL / vystup, round((CIL / vystup).stat().st_size / 1024), 'kB')


if __name__ == '__main__':
    main()
