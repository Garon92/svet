"""Zmenšené mapy povrchů pro pohled z vesmíru (assets/planety/male/*.webp, 1024 × 512).

Velké obrázky planet pro glóbus jsou čtvercové v Mercatorově zobrazení (tak je MapLibre natáhne na glóbus),
koule ve vesmíru se ale kreslí z rovnoběžkové mapy (zeměpisná šířka rovnoměrně) – čtvercové se proto převedou.
Obrázky 2 : 1 (Slunce, Země) už rovnoběžkové jsou, jen se zmenší.

Spuštění: python3 tools/planety_male.py (numpy, pillow)
"""
from pathlib import Path

import numpy as np
from PIL import Image

ZDROJ = Path(__file__).resolve().parent.parent / 'assets' / 'planety'
W, H = 1024, 512
MAX_SIRKA = np.radians(85.0511)

(ZDROJ / 'male').mkdir(exist_ok=True)
for p in sorted(ZDROJ.glob('*.webp')):
    if p.stem in ('galaxie', 'venuse'):  # Venuše je z vesmíru zahalená mraky – kreslí se jako nažloutlá koule
        continue
    im = Image.open(p).convert('RGB')
    if im.width == im.height:
        # Mercator → rovnoběžková mapa: pro každou šířku najít řádek v Mercatoru (za 85° se opakuje okraj).
        src = np.asarray(im)
        sirky = np.radians(90 - (np.arange(H) + 0.5) * 180 / H)
        y = (1 - np.log(np.tan(np.pi / 4 + np.clip(sirky, -MAX_SIRKA, MAX_SIRKA) / 2)) / np.pi) / 2 * im.height
        radky = np.clip(y.astype(int), 0, im.height - 1)
        im = Image.fromarray(src[radky])
    male = im.resize((W, H), Image.LANCZOS)
    cil = ZDROJ / 'male' / p.name
    male.save(cil, 'WEBP', quality=80, method=6)
    print(f'{p.name:12s} → {cil.relative_to(ZDROJ.parent.parent)} ({cil.stat().st_size // 1024} kB)')
