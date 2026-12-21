"""Lokální kontrola rozložení scény. Fotografie a váhy modelu zůstanou mimo hru."""
from pathlib import Path
import json
import os
import sys

import numpy as np
from PIL import Image
import onnxruntime as rt

SLOZKA = Path(os.environ["PLANETA_FOTO"])
TRIDY = {
    "obloha": [2],
    "stavby": [0, 1, 8, 14, 25, 32, 38, 42, 48, 51, 58, 61, 79, 84, 86, 88, 106],
    "vegetace": [4, 9, 17, 29, 66, 72],
    "cesty": [3, 6, 11, 52, 53, 54, 59, 91, 121],
    "zem": [13, 16, 34, 46, 68, 94],
    "voda": [21, 26, 60, 109, 113, 128],
    "doprava": [20, 76, 80, 83, 90, 102, 103, 116, 127],
    "lidé": [12],
    "ostatní": [],
}
TRIDA = np.full(150, len(TRIDY) - 1)
for i, ids in enumerate(TRIDY.values()):
    TRIDA[ids] = i


def precti(soubor):
    return (SLOZKA / soubor).read_text(encoding="utf-8")


def mapa(model, soubor):
    # Předzpracování podle preprocessor_config.json. Výsledek ponecháme
    # v nativním rozlišení výstupu, běžně 128 × 128.
    with Image.open(SLOZKA / soubor) as img:
        pix = img.convert("RGB").resize((512, 512), Image.Resampling.BILINEAR)
    x = np.asarray(pix, dtype=np.float32) / 255
    x -= [.485, .456, .406]
    x /= [.229, .224, .225]
    z = model.run(None, {model.get_inputs()[0].name: x.transpose(2, 0, 1)[None]})[0]
    assert z.shape == (1, 150, 128, 128)
    maska = TRIDA[z[0].argmax(axis=0)]
    # Nehodnotíme ikonku návratu k ovládání a kredit zdrojů u spodního okraje.
    maska = maska[8:120, 4:124]
    vys = np.eye(len(TRIDY), dtype=np.float32)[maska]
    return vys.reshape(4, 28, 4, 30, -1).mean(axis=(1, 3))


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
    nastaveni = rt.SessionOptions()
    nastaveni.intra_op_num_threads = 2
    model = rt.InferenceSession(str(SLOZKA / "model/onnx/model.onnx"),
                                sess_options=nastaveni, providers=["CPUExecutionProvider"])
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
        m = mapa(model, "vzor/" + j + ".jpg")
        h = hrany("vzor/" + j + ".jpg")
        radek = {"key": j, "kontrola": k["kontrola"], "vzor": podily(m)}
        for v in varianty:
            info = json.loads(precti(v + "/" + j + ".json"))
            assert info["kamera"] == k, "Změna polohy snímku nebo úhlu pohledu"
            g = mapa(model, v + "/" + j + ".jpg")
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
