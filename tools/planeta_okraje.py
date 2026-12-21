"""Odchylka promítnutého obrysu od nejbližší podobně natočené hrany.
Hrana v záběru může patřit i jinému objektu. Měříme obrazovou oporu, ne
skutečnou polohovou chybu v metrech. Výpočet nevrací údaje do rekonstrukce.
"""
import json
import os
from collections import defaultdict
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

SLOZKA = Path(os.environ["PLANETA_FOTO"])


def odchylky(obr, tvary):
    vys = defaultdict(list)
    with Image.open(obr) as im:
        assert im.width == 960
        jas = np.asarray(im.convert("L").filter(ImageFilter.GaussianBlur(1.2)), dtype=np.float32)
    dy, dx = np.gradient(jas)
    h, w = jas.shape
    d = np.arange(-24, 25)[:, None]
    for q in tvary:
        druh = q["druh"]
        body = q["body"]
        konec = [] if druh == "obrys" else body[:1]
        for (x, y), (a, b) in zip(body, body[1:] + konec):
            l = np.hypot(a-x, b-y)
            if l < 1:
                continue
            n = min(320, max(1, round(l/5)))
            u = (np.arange(n) + .5)/n
            X, Y = x + (a-x)*u, y + (b-y)*u
            uvnitr = (X > 25) & (X < w-26) & (Y > 25) & (Y < h-26)
            if not uvnitr.any():
                continue
            nx, ny = (b-y)/l, (x-a)/l
            i = np.rint(X[uvnitr] + nx*d).astype(int)
            j = np.rint(Y[uvnitr] + ny*d).astype(int)
            g, f = dx[j, i], dy[j, i]
            kolmo = np.abs(g*nx + f*ny)
            napric = np.abs(g*ny - f*nx)
            vzd = np.where((kolmo >= 9) & (kolmo >= napric*1.73), np.abs(d), 25)
            vys[druh].extend(vzd.min(axis=0).tolist())
    return vys


def main():
    mista = defaultdict(list)
    vystup = []
    for r in json.loads((SLOZKA/"obrysy.json").read_text()):
        if not r["tvary"]:
            continue
        soubor = SLOZKA/"vzor"/(r["key"] + ".jpg")
        for druh, d in odchylky(soubor, r["tvary"]).items():
            mista[(r["v"], r["kontrola"], druh)].append((r["misto"], d))
            vystup.append(dict(key=r["key"], verze=r["v"], druh=druh, pocet=len(d),
                               odchylka=round(float(np.mean(d)), 2)))
    for k, pole in sorted(mista.items()):
        vse = np.array([v for _, hodnoty in pole for v in hodnoty])
        print(*k, len(set(m for m, _ in pole)), "míst", len(vse), "bodů",
              round(vse.mean(), 2), "px", round(100*np.mean(vse <= 5), 1), "% do 5 px")
    (SLOZKA/"okraje.json").write_text(json.dumps(vystup, indent=2))


if __name__ == "__main__":
    main()
