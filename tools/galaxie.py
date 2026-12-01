"""Mléčná dráha zeshora (pohled od severního galaktického pólu) → assets/planety/galaxie.webp.

Kreslená podle známé stavby naší Galaxie: uprostřed výduť a příčka, dvě hlavní ramena (Scutum–Centaurus a Perseus),
dvě slabší (Norma a Střelec) a krátké Orionovo rameno, ve kterém je Slunce – 26 000 světelných let od středu,
na obrázku přímo pod ním. Galaxie se zeshora otáčí po směru hodinových ručiček a ramena se táhnou za otáčením.
Střed obrázku = střed Galaxie, 1 pixel = 108,7 světelného roku (Galaxie o průměru 100 000 let ≈ 920 px).

Spuštění: python3 tools/galaxie.py (numpy, pillow)
"""
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
CIL = ROOT / 'assets' / 'planety' / 'galaxie.webp'
N = 1024
LY_PX = 108.7
SKLON = np.radians(14.5)  # úhel stoupání ramen
R0 = 10_000.0
rng = np.random.default_rng(7)

yy, xx = np.mgrid[0:N, 0:N].astype(np.float64)
X = (xx + 0.5 - N / 2) * LY_PX
Y = (yy + 0.5 - N / 2) * LY_PX  # dolů kladně (jako na obrazovce)
r = np.hypot(X, Y)
theta = np.arctan2(Y, X)


def sum_sumu(meritko, oktavy=4, seme=0):
    """Hladký šum 0..1 (zvětšená náhodná mřížka, několik oktáv)."""
    g = np.random.default_rng(seme)
    vysledek = np.zeros((N, N))
    vaha = 1.0
    celkem = 0.0
    for o in range(oktavy):
        n = max(4, int(N / meritko * 2 ** o))
        mriz = (g.random((n, n)) * 255).astype(np.uint8)
        vetsi = np.asarray(Image.fromarray(mriz).resize((N, N), Image.BICUBIC), dtype=np.float64) / 255
        vysledek += vetsi * vaha
        celkem += vaha
        vaha *= 0.5
    return vysledek / celkem


def rozmazat(pole, sigma):
    """Gaussovské rozmazání (po řádcích a pak po sloupcích)."""
    k = np.arange(-int(3 * sigma), int(3 * sigma) + 1)
    jadro = np.exp(-(k / sigma) ** 2 / 2)
    jadro /= jadro.sum()
    pole = np.apply_along_axis(lambda radek: np.convolve(radek, jadro, mode='same'), 1, pole)
    return np.apply_along_axis(lambda sloupec: np.convolve(sloupec, jadro, mode='same'), 0, pole)


def hladky_prechod(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# Fáze spirály: body jednoho ramene mají stejné psi (ramena se vinou s rostoucím r proti otáčení).
psi = theta + np.log(np.maximum(r, 2000) / R0) / np.tan(SKLON)
# Rameno Perseus (hlavní) jde 32 000 ly od středu přímo pod středem – tam, kde je Slunce (jen o kus dál).
fi0 = (np.pi / 2 + np.log(32_000 / R0) / np.tan(SKLON)) % np.pi
hlavni = ((1 + np.cos(2 * (psi - fi0))) / 2) ** 8
slabsi = ((1 + np.cos(2 * (psi - fi0 - np.pi / 2))) / 2) ** 12
# Orionovo rameno: krátký kus ramene přes Slunce (26 000 ly, přímo dolů).
fi_orion = np.pi / 2 + np.log(26_000 / R0) / np.tan(SKLON)
d_orion = np.angle(np.exp(1j * (psi - fi_orion)))
uhel_od_slunce = np.angle(np.exp(1j * (theta - np.pi / 2)))
orion = np.exp(-(d_orion / 0.16) ** 2) * np.exp(-(uhel_od_slunce / 0.42) ** 2)
# Prach na vnitřní straně hlavních ramen.
prach = ((1 + np.cos(2 * (psi - fi0 + 0.2))) / 2) ** 26

hrudky = sum_sumu(30, 3, seme=1)
oblaka = sum_sumu(22, 2, seme=2)
useky = sum_sumu(5, 3, seme=3)  # velké kusy ramen jasnější, jiné skoro zmizí
okraj = 52_000 + (sum_sumu(8, 3, seme=4) - 0.5) * 14_000
ramena = (hlavni * (0.35 + 1.1 * useky) + 0.55 * slabsi * hladky_prechod(0.3, 0.75, useky[::-1]) + 0.5 * orion)
ramena *= hladky_prechod(8_000, 14_000, r) * (1 - hladky_prechod(okraj - 14_000, okraj + 4_000, r))
ramena *= 0.55 + 0.9 * hrudky ** 1.3
ramena *= 0.75 + 0.5 * oblaka
# Lehké rozmazání: ramena jsou oblaka hvězd, ne ostré skvrny.
ramena = rozmazat(ramena, 2.2)

# Výduť a příčka (blízký konec příčky míří ke Slunci a doleva, 27° od spojnice Slunce–střed).
vyduť = np.exp(-(r / 3_600) ** 2)
uhel_pricky = np.radians(90 + 27)
xb = X * np.cos(uhel_pricky) + Y * np.sin(uhel_pricky)
yb = -X * np.sin(uhel_pricky) + Y * np.cos(uhel_pricky)
pricka = np.exp(-((xb / 11_500) ** 4) - (yb / 3_600) ** 2)
disk = np.exp(-r / 13_000) * (1 - hladky_prechod(okraj - 10_000, okraj + 6_000, r)) * (0.7 + 0.6 * oblaka)

# Barvy (lineárně, pak měkké „přesvícení“): střed teplý, ramena modrobílá.
svetlo = np.zeros((N, N, 3))
svetlo += vyduť[..., None] * np.array([1.0, 0.86, 0.62]) * 2.4
svetlo += pricka[..., None] * np.array([1.0, 0.84, 0.6]) * 1.25
svetlo += disk[..., None] * np.array([0.9, 0.84, 0.74]) * 1.05
svetlo += ramena[..., None] * np.array([0.62, 0.74, 1.0]) * 0.95
svetlo *= (1 - 0.55 * (prach * hladky_prechod(9_000, 13_000, r) * (1 - hladky_prechod(42_000, 52_000, r))))[..., None]

# Hvězdy, mladé modré hvězdokupy a růžové mlhoviny (porodnice hvězd) – víc tam, kde jsou ramena.
hustota = (ramena * 0.9 + disk * 0.5 + pricka * 0.4).ravel()
hustota /= hustota.sum()
for pocet, barva, sila, velikost in [(45_000, (0.85, 0.9, 1.0), 0.45, 0), (1_300, (0.62, 0.78, 1.0), 1.4, 1), (650, (1.0, 0.42, 0.62), 1.3, 1)]:
    idx = rng.choice(N * N, size=pocet, p=hustota)
    py, px = np.divmod(idx, N)
    jas = rng.random(pocet) ** 3 * sila
    for dy in range(-velikost, velikost + 1):
        for dx in range(-velikost, velikost + 1):
            utlum = 1.0 if dx == 0 and dy == 0 else 0.35
            qy = np.clip(py + dy, 0, N - 1)
            qx = np.clip(px + dx, 0, N - 1)
            for k in range(3):
                np.add.at(svetlo[..., k], (qy, qx), jas * barva[k] * utlum)

barva = 1 - np.exp(-1.7 * svetlo)
alfa = np.clip(barva.max(axis=2) * 1.35, 0, 1)
# Barvy bez alfy (ať se okraj nemíchá s černou dvakrát).
rgb = np.where(alfa[..., None] > 0.004, barva / np.maximum(alfa[..., None], 0.004), 0)
obraz = np.dstack([np.clip(rgb, 0, 1), alfa])
Image.fromarray((obraz * 255).round().astype(np.uint8), 'RGBA').save(CIL, 'WEBP', quality=76, method=6)
print(CIL.relative_to(ROOT), CIL.stat().st_size // 1024, 'kB')
