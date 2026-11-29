#!/usr/bin/env python3
"""Ikony aplikace (PWA): glóbus na tmavém pozadí v několika velikostech do assets/.
Spuštění: python3 tools/ikony.py
"""
from pathlib import Path

from PIL import Image, ImageDraw

ASSETS = Path(__file__).resolve().parent.parent / 'assets'
POZADI = (5, 10, 20)


def globus(velikost, okraj):
    k = 4  # kreslení ve čtyřnásobku a zmenšení = hladké hrany
    s = velikost * k
    img = Image.new('RGB', (s, s), POZADI)
    d = ImageDraw.Draw(img)
    r = s / 2 - okraj * s
    c = s / 2
    # Oceán s jemným přechodem.
    for i in range(int(r), 0, -2):
        t = i / r
        barva = (int(30 + 40 * (1 - t)), int(110 + 70 * (1 - t)), int(190 + 50 * (1 - t)))
        d.ellipse((c - i, c - i, c + i, c + i), fill=barva)
    # Pevnina (stylizované světadíly).
    zelena = (88, 190, 110)
    for x, y, rx, ry in ((-0.28, -0.18, 0.22, 0.30), (0.05, 0.10, 0.16, 0.32), (0.32, -0.25, 0.26, 0.16), (0.36, 0.30, 0.13, 0.10)):
        d.ellipse((c + (x - rx) * r, c + (y - ry) * r, c + (x + rx) * r, c + (y + ry) * r), fill=zelena)
    # Zeměpisná síť.
    bila = (235, 245, 255)
    w = max(2, int(s * 0.012))
    d.ellipse((c - r, c - r, c + r, c + r), outline=bila, width=w)
    for f in (0.35, 0.7):
        d.ellipse((c - r * f, c - r, c + r * f, c + r), outline=bila, width=w)
    d.line((c, c - r, c, c + r), fill=bila, width=w)
    for y in (-0.5, 0, 0.5):
        half = r * (1 - y * y) ** 0.5
        d.line((c - half, c + y * r, c + half, c + y * r), fill=bila, width=w)
    return img.resize((velikost, velikost), Image.LANCZOS)


def uloz(img, nazev):
    # 256 barev stačí a soubor je několikrát menší.
    img.quantize(256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(ASSETS / nazev, optimize=True)


def main():
    uloz(globus(180, 0.08), 'ikona-180.png')
    uloz(globus(192, 0.08), 'ikona-192.png')
    uloz(globus(512, 0.08), 'ikona-512.png')
    uloz(globus(512, 0.18), 'ikona-maskable-512.png')  # bezpečná zóna pro kulaté ikony
    print('Ikony uloženy do assets/')


if __name__ == '__main__':
    main()
