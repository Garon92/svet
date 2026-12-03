#!/usr/bin/env python3
"""Vlajky k vybarvení (listy k tisku) → data/vlajky-obrys/<iso2>.png.

Z ostrých předloh vlajek (PNG široké 1280 px – stejná složka jako u build_data.py --vlajky) udělá černobílý obrys:
podobné odstíny sloučí (ať se stínování ve znacích nerozpadne na stovky čar), hranice ploch obtáhne čarou a kolem
obdélníkové vlajky dá rámeček. Barvy se nikam nepíšou – dítě je musí poznat samo. Jen pro státy (stat v staty_info.json).
Spouští se ručně po změně vlajek:
    python3 tools/build_vlajky_obrys.py --vlajky <složka s PNG vlajkami> [iso2 …]
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
CIL = ROOT / 'data' / 'vlajky-obrys'
MAX_SIRKA, MAX_VYSKA = 800, 600  # na půlku A4 (86 mm) skoro 240 dpi – čáry jsou ostré

# Základní barvy (sRGB, odstíny jak bývají na vlajkách): plochy s barvou stejného jména se sloučí.
BARVY = [
    ('bílá', (255, 255, 255)), ('černá', (0, 0, 0)), ('šedá', (140, 140, 140)),
    ('červená', (206, 17, 38)), ('červená', (237, 41, 57)), ('červená', (220, 60, 50)), ('červená', (180, 30, 50)), ('tmavě červená', (120, 20, 50)),
    ('oranžová', (255, 136, 0)), ('oranžová', (247, 127, 0)),
    ('žlutá', (252, 209, 22)), ('žlutá', (255, 230, 0)), ('žlutá', (230, 180, 30)),
    ('hnědá', (130, 80, 40)), ('hnědá', (170, 110, 60)),
    ('zelená', (0, 150, 60)), ('zelená', (0, 122, 61)), ('zelená', (40, 160, 40)), ('zelená', (0, 85, 45)),
    ('světle modrá', (100, 180, 230)), ('světle modrá', (0, 160, 220)), ('světle modrá', (117, 170, 219)),
    ('modrá', (0, 80, 170)), ('modrá', (0, 56, 168)), ('modrá', (30, 100, 190)), ('modrá', (0, 36, 100)), ('modrá', (10, 49, 97)),
    ('fialová', (110, 50, 130)), ('růžová', (240, 140, 180)),
]


def lab(rgb):
    """sRGB 0–255 (…×3) → CIE Lab (D65)."""
    c = np.asarray(rgb, dtype=np.float64) / 255.0
    c = np.where(c > 0.04045, ((c + 0.055) / 1.055) ** 2.4, c / 12.92)
    m = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])
    xyz = c @ m.T / np.array([0.95047, 1.0, 1.08883])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


JMENA = list(dict.fromkeys(n for n, _ in BARVY))
LAB_BAREV = lab([c for _, c in BARVY])
INDEX_BAREV = np.array([JMENA.index(n) for n, _ in BARVY])


def nacti(cesta):
    im = Image.open(cesta)
    pruhledne = None
    if im.mode in ('RGBA', 'LA', 'P', 'PA'):
        im = im.convert('RGBA')
        alfa = np.asarray(im)[..., 3]
        if (alfa < 128).any():
            pruhledne = alfa < 128
        podklad = Image.new('RGBA', im.size, (255, 255, 255, 255))
        podklad.alpha_composite(im)
        im = podklad
    return np.asarray(im.convert('RGB')), pruhledne


def plochy(rgb, pruhledne):
    """Každý pixel → index základní barvy (−1 = mimo vlajku, třeba kolem nepálské vlajky)."""
    h, w = rgb.shape[:2]
    uvnitr = np.ones((h, w), bool) if pruhledne is None else ~pruhledne
    kod = (rgb[..., 0].astype(np.int32) << 16) | (rgb[..., 1].astype(np.int32) << 8) | rgb[..., 2]
    barvy, pocty = np.unique(kod[uvnitr], return_counts=True)
    # Semena: skutečné barvy vlajky (aspoň 0,05 % plochy). Mezibarvy z vyhlazených okrajů jsou vzácné – do semen se nedostanou.
    semena_lab = []
    for i in np.argsort(-pocty):
        if pocty[i] < 0.0005 * uvnitr.sum() or len(semena_lab) >= 40:
            break
        l = lab(((barvy[i] >> 16) & 255, (barvy[i] >> 8) & 255, barvy[i] & 255))
        if all(np.linalg.norm(l - s) > 6 for s in semena_lab):
            semena_lab.append(l)
    semena_lab = np.array(semena_lab)
    jmeno_semene = INDEX_BAREV[np.argmin(((semena_lab[:, None, :] - LAB_BAREV[None, :, :]) ** 2).sum(-1), axis=1)]
    obr_lab = lab(rgb.reshape(-1, 3)).astype(np.float32)
    nejblizsi = np.empty(h * w, np.int32)
    for od in range(0, h * w, 200_000):
        d = ((obr_lab[od:od + 200_000, None, :] - semena_lab[None, :, :].astype(np.float32)) ** 2).sum(-1)
        nejblizsi[od:od + 200_000] = np.argmin(d, axis=1)
    stitky = jmeno_semene[nejblizsi].reshape(h, w)
    stitky[~uvnitr] = -1
    # Dvakrát „většinový filtr“ 3×3: zmizí tenké proužky z vyhlazených okrajů a zubaté hrany.
    for _ in range(2):
        druhy = np.unique(stitky)
        pocty = np.stack([ndimage.uniform_filter((stitky == k).astype(np.float32), size=3) for k in druhy])
        stitky = druhy[np.argmax(pocty, axis=0)]
    return stitky


def obrys(stitky, pruhledne):
    """Čáry na hranicích ploch (asi 0,5 mm na půlce A4) a rámeček kolem obdélníkové vlajky."""
    h, w = stitky.shape
    r = max(2, round(w / 1280 * 3))
    hrany = np.zeros((h, w), bool)
    d = stitky[:, 1:] != stitky[:, :-1]
    hrany[:, 1:] |= d
    hrany[:, :-1] |= d
    d = stitky[1:, :] != stitky[:-1, :]
    hrany[1:, :] |= d
    hrany[:-1, :] |= d
    yy, xx = np.mgrid[-r:r + 1, -r:r + 1]
    cary = ndimage.binary_dilation(hrany, structure=(xx ** 2 + yy ** 2) <= r * r)
    if pruhledne is None:
        t = 2 * r + 2
        cary[:t, :] = cary[-t:, :] = True
        cary[:, :t] = cary[:, -t:] = True
    return cary


def main():
    if '--vlajky' not in sys.argv:
        sys.exit('Použití: python3 tools/build_vlajky_obrys.py --vlajky <složka s PNG vlajkami> [iso2 …]')
    zdroj = Path(sys.argv[sys.argv.index('--vlajky') + 1])
    jen = {a for a in sys.argv[1:] if len(a) == 2}
    info = json.loads((ROOT / 'data' / 'staty_info.json').read_text())
    kody = sorted({v['iso2'] for v in info.values() if v.get('stat') and v.get('iso2')})
    CIL.mkdir(parents=True, exist_ok=True)
    for kod in kody:
        if jen and kod not in jen:
            continue
        rgb, pruhledne = nacti(zdroj / f'{kod}.png')
        cary = obrys(plochy(rgb, pruhledne), pruhledne)
        obr = Image.fromarray(np.where(cary, 0, 255).astype(np.uint8), 'L')
        obr.thumbnail((MAX_SIRKA, MAX_VYSKA), Image.LANCZOS)
        # Čtyři odstíny šedi stačí na hladké čáry a soubor zůstane malý.
        obr.quantize(colors=4).save(CIL / f'{kod}.png', optimize=True, bits=2)
    chybi = [k for k in kody if not (CIL / f'{k}.png').exists()]
    velikost = sum(p.stat().st_size for p in CIL.glob('*.png'))
    print(f'{len(kody) - len(chybi)} obrysů vlajek → {CIL.relative_to(ROOT)} ({velikost / 1e6:.2f} MB)' + (f', chybí: {chybi}' if chybi else ''))


if __name__ == '__main__':
    main()
