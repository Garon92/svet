"""Srovnání rozložení barev, světlosti a hran čistě z obrazových dat."""
from pathlib import Path
import json
import os
import sys

import numpy as np
from PIL import Image

SLOZKA = Path(os.environ["PLANETA_FOTO"])
TRIDY = ["tmavá", "šedá", "světlá", "jemná kresba", "výrazné hrany",
         "zelená", "modrá", "teplé tóny", "světlý vršek"]


def precti(soubor):
    return (SLOZKA / soubor).read_text(encoding="utf-8")


def mapa(soubor):
    # Stejné pevné podmínky pro fotku i oba snímky hry. Barvy a členitost
    # jsou měřitelné vlastnosti obrazu, samy o sobě neurčují druh objektu.
    with Image.open(SLOZKA / soubor) as img:
        pix = img.convert("RGB").resize((384, 256), Image.Resampling.BILINEAR)
    r, g, b = np.asarray(pix, dtype=np.float32).transpose(2, 0, 1)
    jas = .299 * r + .587 * g + .114 * b
    sila = np.hypot(*np.gradient(jas))
    ton = np.maximum(50, jas)
    barva = np.where(jas < 76, 0, np.where(jas >= 161, 2, 1))
    barva[sila >= 9] = 3
    barva[sila >= 29] = 4
    barva[(g - r >= -.035 * ton) & (g - b > .11 * ton) & (2*g - r - b > .14*ton)] = 5
    barva[(b - r > .15 * ton) & (b - g > .025 * ton)] = 6
    barva[(r - g > .085 * ton) & (r - b > .15 * ton)] = 7
    # Světlé nebo modré plochy spojité od horního okraje. Hledáme
    # pruhy včetně malých mezer způsobených dráty nebo kompresí.
    bledy = ((jas > 174) | ((barva == 6) & (jas > 104))) & (sila < 18)
    barva[bledy & ((~bledy).cumsum(axis=0) <= 5)] = 8
    # Vynecháme ovládání a kredit u okraje snímku.
    maska = barva[16:240, 12:372]
    vys = np.eye(len(TRIDY), dtype=np.float32)[maska]
    return vys.reshape(4, 56, 4, 90, -1).mean(axis=(1, 3))


def hrany(soubor):
    # Relativní rozložení směru a síly hran včetně absolutního množství
    # detailu. Prázdná stěna tak není zaměnitelná s členitou fasádou.
    with Image.open(SLOZKA / soubor) as img:
        jas = img.convert("L").resize((384, 256), Image.Resampling.BILINEAR)
    a = np.asarray(jas, dtype=np.float32)[16:240, 12:372]
    dy, dx = np.gradient(a)
    smer = np.mod(np.arctan2(dy, dx), np.pi) * (8 / np.pi)
    sila = np.clip(np.hypot(dx, dy) - 5, 0, 62)
    kosiky = []
    for i in range(8):
        d = np.abs(smer - i)
        vaha = sila * np.maximum(0, 1 - np.minimum(d, 8 - d))
        kosiky.append(vaha.reshape(4, 56, 4, 90).mean(axis=(1, 3)))
    return np.stack(kosiky)


def podobnost_hran(a, b):
    celkem = a.sum() + b.sum()
    if celkem < 1e-5:
        return None
    return round(200 * float(np.minimum(a, b).sum() / celkem), 2)


def shoda(vzor, hra):
    # Průnik histogramů po 16 stejně velkých oblastech, 0 až 100 bodů.
    return round(100 * float(np.minimum(vzor, hra).sum(axis=2).mean()), 2)


def podily(m):
    return {k: round(float(x) * 100, 1) for k, x in zip(TRIDY, m.mean(axis=(0, 1)))}


def main():
    varianty = sys.argv[1:] or ["predtim", "nyni"]
    vyjimky = SLOZKA / "vyjimky.json"
    mimo = json.loads(vyjimky.read_text()) if vyjimky.exists() else {}
    vysledky = []
    vyber = "boky.json" if os.environ.get("BOKY") else "vzorek.json"
    for k in json.loads(precti(vyber)):
        j = k["key"]
        if j in mimo:
            print(j, mimo[j])
            continue
        if not all((SLOZKA / v / (j + ".json")).exists() for v in varianty):
            print(j, "chybí simulace")
            continue
        m = mapa("vzor/" + j + ".jpg")
        h = hrany("vzor/" + j + ".jpg")
        radek = {"key": j, "kontrola": k["kontrola"], "vzor": podily(m)}
        for v in varianty:
            info = json.loads(precti(v + "/" + j + ".json"))
            assert info["kamera"] == k, "Změna polohy snímku nebo úhlu pohledu"
            g = mapa(v + "/" + j + ".jpg")
            radek[v] = {"body": shoda(m, g), "podily": podily(g), "kolize": info.get("kolize"),
                        "hrany": podobnost_hran(h, hrany(v + "/" + j + ".jpg"))}
        vysledky.append(radek)
        print(j, *(radek[v]["body"] for v in varianty))
    for skupina in [False, True]:
        seznam = [r for r in vysledky if r["kontrola"] == skupina]
        if seznam:
            for metrika in ["body", "hrany"]:
                print("kontrola" if skupina else "vývoj", metrika, len(seznam),
                      *(round(np.mean([r[v][metrika] for r in seznam if r[v][metrika] is not None]), 2)
                        for v in varianty))
    vystup = os.environ.get("VYSLEDKY", "shoda-boky.json" if os.environ.get("BOKY") else "shoda.json")
    (SLOZKA / vystup).write_text(json.dumps(vysledky, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
