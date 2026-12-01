#!/usr/bin/env python3
"""Povrch Slunce pro glóbus (assets/planety/slunce.webp) – nakreslený podle snímků sondy SDO (NASA).

Slunce nemá pevný povrch ani mapu jako planety, a tak se kreslí: zrnitá „granulace“ (bubliny horkého plynu),
světlejší pole kolem skvrn a sluneční skvrny ve dvou pásech kolem rovníku (jak na SDO ve viditelném světle,
jen barevně jako na fotkách přes filtr). Výstup je rovnoběžkové zobrazení 2048 × 1024 jako u ostatních planet.

Spuštění (Python s numpy a Pillow): python3 tools/slunce.py
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
VYSTUP = ROOT / 'assets' / 'planety' / 'slunce.webp'
W, H = 2048, 1024
rng = np.random.default_rng(1859)  # rok Carringtonovy erupce – vždy stejný obrázek


def body_koule():
    lon = np.linspace(-np.pi, np.pi, W, endpoint=False)
    lat = np.linspace(np.pi / 2, -np.pi / 2, H)
    lo, la = np.meshgrid(lon, lat)
    return np.cos(la) * np.cos(lo), np.cos(la) * np.sin(lo), np.sin(la)


def sum_na_kouli(x, y, z, frekvence, oktavy=3):
    """Hladký šum bez švu a bez kruhových vzorů: 3D „value noise“ (mřížka náhodných čísel, plynulé přechody)
    vzorkovaný v bodech koule – na mapě pak nikde není šev ani natažení u pólů."""
    vysledek = np.zeros_like(x)
    amp, celkem = 1.0, 0.0
    for o in range(oktavy):
        f = frekvence * 2 ** o
        n = int(2 * f) + 3
        g = rng.random((n, n, n), dtype=np.float32)
        sx, sy, sz = (x + 1) * f, (y + 1) * f, (z + 1) * f
        ix, iy, iz = np.floor(sx).astype(np.int32), np.floor(sy).astype(np.int32), np.floor(sz).astype(np.int32)
        hladce = lambda t: t * t * (3 - 2 * t)  # noqa: E731
        u, v, w = hladce(sx - ix), hladce(sy - iy), hladce(sz - iz)
        def roh(dx, dy, dz):
            return g[ix + dx, iy + dy, iz + dz]
        x00 = roh(0, 0, 0) * (1 - u) + roh(1, 0, 0) * u
        x10 = roh(0, 1, 0) * (1 - u) + roh(1, 1, 0) * u
        x01 = roh(0, 0, 1) * (1 - u) + roh(1, 0, 1) * u
        x11 = roh(0, 1, 1) * (1 - u) + roh(1, 1, 1) * u
        vysledek += amp * ((x00 * (1 - v) + x10 * v) * (1 - w) + (x01 * (1 - v) + x11 * v) * w)
        celkem += amp
        amp *= 0.5
    return vysledek / celkem


def bunky(x, y, z, f):
    """Buňkový (Worleyho) šum v bodech koule: vzdálenost k nejbližšímu a druhému nejbližšímu náhodnému bodu.
    Rozdíl je u hranice dvou buněk malý – to jsou tmavé uličky mezi světlými zrnky granulace."""
    # Posun o 1 buňku, ať mají i krajní buňky všechny sousedy (jinak by na okraji mřížky vznikly fleky).
    bod = np.stack([(x + 1) * f + 1, (y + 1) * f + 1, (z + 1) * f + 1], -1).astype(np.float32)
    bunka = np.floor(bod).astype(np.int32)
    n = int(2 * f) + 4
    posun = rng.random((n, n, n, 3), dtype=np.float32)
    f1 = np.full(x.shape, 9, np.float32)
    f2 = f1.copy()
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            for dz in (-1, 0, 1):
                c = np.clip(bunka + np.array([dx, dy, dz], np.int32), 0, n - 1)
                d = np.sqrt(((bod - (c + posun[c[..., 0], c[..., 1], c[..., 2]])) ** 2).sum(-1))
                f2 = np.where(d < f1, f1, np.minimum(f2, d))
                f1 = np.minimum(f1, d)
    return f1, f2


def main():
    # Granulace: světlá zrnka (stoupající horký plyn) s tmavými uličkami + větší „supergranulace“.
    x, y, z = body_koule()
    f1, f2 = bunky(x, y, z, 60)
    ulicky = np.clip((f2 - f1) / 0.32, 0, 1) ** 0.7
    jas_zrnka = sum_na_kouli(x, y, z, 60, 1)  # každé zrnko trochu jinak jasné
    hrubsi = sum_na_kouli(x, y, z, 7, 3)
    jas = 0.55 + 0.28 * ulicky + 0.08 * (jas_zrnka - 0.5) * 2 + 0.08 * (hrubsi - 0.5) * 2

    # Skvrny ve dvou pásech (±8° až ±32°), kolem nich světlejší pole (fakule).
    for _ in range(9):
        sirka = np.radians(rng.uniform(8, 32) * rng.choice([-1, 1]))
        delka = rng.uniform(-np.pi, np.pi)
        velikost = rng.uniform(0.018, 0.045)
        cx, cy, cz = np.cos(sirka) * np.cos(delka), np.cos(sirka) * np.sin(delka), np.sin(sirka)
        uhel = np.arccos(np.clip(x * cx + y * cy + z * cz, -1, 1))
        jas += 0.10 * np.exp(-((uhel / (velikost * 4)) ** 2))  # fakule
        jas -= 0.35 * np.clip(1.4 - uhel / (velikost * 1.6), 0, 1)  # penumbra
        jas -= 0.45 * np.clip(1.6 - uhel / (velikost * 0.7), 0, 1)  # umbra
        # Malé skvrny kolem velké (skupina).
        for _ in range(rng.integers(1, 4)):
            ds, dd = rng.normal(0, 0.03), rng.normal(0, 0.05)
            sx, sy, sz = np.cos(sirka + ds) * np.cos(delka + dd), np.cos(sirka + ds) * np.sin(delka + dd), np.sin(sirka + ds)
            u = np.arccos(np.clip(x * sx + y * sy + z * sz, -1, 1))
            jas -= 0.5 * np.clip(1.5 - u / (velikost * 0.45), 0, 1)
    jas = np.clip(jas, 0.05, 1.05)

    # Barvy jako na fotkách Slunce přes filtr: tmavě oranžová – zlatá – světle žlutá.
    body = np.array([0.0, 0.35, 0.7, 0.9, 1.05])
    barvy = np.array([[60, 12, 0], [190, 70, 8], [245, 150, 30], [255, 200, 70], [255, 236, 150]], dtype=float)
    rgb = np.stack([np.interp(jas, body, barvy[:, k]) for k in range(3)], axis=-1)
    obr = Image.fromarray(rgb.clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.5))
    VYSTUP.parent.mkdir(exist_ok=True)
    obr.save(VYSTUP, 'WEBP', quality=80, method=6)
    print(f'{VYSTUP.relative_to(ROOT)}: {VYSTUP.stat().st_size // 1024} kB')


if __name__ == '__main__':
    main()
