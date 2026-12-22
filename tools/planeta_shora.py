"""Srovnání hry kolmo dolů se skutečným snímkem místa.

PLANETA_FOTO  složka se snímky z tools/test_planeta_shora.cjs (mimo repozitář)
python3 tools/planeta_shora.py <varianta> [<varianta> …]

Předlohy se stáhnou jednou do složky „predlohy“. V Česku Ortofoto ČR,
jinde roční kompozit Sentinel-2. Snímky se do repozitáře neukládají.
"""
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
from io import BytesIO
from pathlib import Path
import html
import json
import math
import os
import sys
import time
import urllib.request

import numpy as np
from PIL import Image, ImageDraw

MISTA = json.loads((Path(__file__).parent / "planeta-shora.json").read_text(encoding="utf-8"))
CUZK = "https://ags.cuzk.gov.cz/arcgis1/rest/services/ORTOFOTO_WM/MapServer/tile/{z}/{y}/{x}"
DRUZICE = ("https://titiler.terrascope.be/wms?service=WMS&request=GetMap&version=1.3.0"
           "&layers=esa-worldcover-s2rgbnir-10m-2021-v2_tcc&styles=&format=image/jpeg"
           "&crs=EPSG:3857&time=2021-01-01")
STUPEN = 111320
R = 6378137


def stahni(url):
    pozadavek = urllib.request.Request(url, headers={"User-Agent": "AtlasSvetaGlobus/1.0 (static educational website)"})
    for pokus in range(3):
        try:
            with urllib.request.urlopen(pozadavek, timeout=40) as r:
                return r.read()
        except OSError:
            if pokus == 2:
                raise
            time.sleep(2 + 3 * pokus)


# --- převod místních metrů hry na souřadnice snímku ---
def mercator(sirka):
    return math.asinh(math.tan(math.radians(sirka)))


def mrizka(bod, strana, n):
    """Zeměpisné souřadnice středů pixelů, stejný převod jako prostor.js."""
    osa = ((np.arange(n) + .5) / n - .5) * strana
    lon = bod[0] + osa / (STUPEN * math.cos(math.radians(bod[1])))
    lat = bod[1] - osa / STUPEN
    return lon, lat


def odber(obraz, x, y):
    """Bilineární odběr v mřížce sloupců x a řádků y (středy pixelů)."""
    h, w, _ = obraz.shape
    x, y = np.clip(x - .5, 0, w - 1.001), np.clip(y - .5, 0, h - 1.001)
    i, j = x.astype(int), y.astype(int)
    u, v = (x - i)[None, :, None], (y - j)[:, None, None]
    a = obraz[np.ix_(j, i)] * (1 - u) + obraz[np.ix_(j, i + 1)] * u
    b = obraz[np.ix_(j + 1, i)] * (1 - u) + obraz[np.ix_(j + 1, i + 1)] * u
    return a * (1 - v) + b * v


def z_dlazdic(bod, strana, n, z):
    lon, lat = mrizka(bod, strana, n)
    svet = 2 ** z
    x = (lon + 180) / 360 * svet
    y = (1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * svet
    x0, x1, y0, y1 = (int(math.floor(v)) for v in (x.min(), x.max(), y.min(), y.max()))
    plocha = np.zeros(((y1 - y0 + 1) * 256, (x1 - x0 + 1) * 256, 3), np.float32)
    vyber = [(i, j) for j in range(y0, y1 + 1) for i in range(x0, x1 + 1)]
    with ThreadPoolExecutor(4) as fronta:
        for (i, j), data in zip(vyber, fronta.map(lambda b: stahni(CUZK.format(z=z, x=b[0], y=b[1])), vyber)):
            with Image.open(BytesIO(data)) as d:
                plocha[(j - y0) * 256:(j - y0 + 1) * 256, (i - x0) * 256:(i - x0 + 1) * 256] = np.asarray(d.convert("RGB"))
    return odber(plocha, (x - x0) * 256, (y - y0) * 256)


def z_odrazivosti(obraz):
    """Sentinel ukládá odrazivost lineárně. Barvy obrazovky z ní počítáme stejně jako hra
    (letecky-kresba.js); poměr kanálů je změřený proti Ortofotu ČR na šesti místech."""
    v = obraz / 255
    bily = np.clip((v.min(-1, keepdims=True) - .84) / .16, 0, 1)
    bily = bily * bily * (3 - 2 * bily)
    lin = v * np.array([.514, .523, .58]) * (1 - bily) + np.array([.8, .84, .9]) * bily
    return 255 * np.where(lin <= .0031308, lin * 12.92, 1.055 * np.maximum(lin, 1e-9) ** (1 / 2.4) - .055)


def z_druzice(bod, strana, n):
    m = strana / math.cos(math.radians(bod[1])) / 2 * 1.02
    x, y = math.radians(bod[0]) * R, mercator(bod[1]) * R
    box = ",".join(f"{v:.2f}" for v in (x - m, y - m, x + m, y + m))
    with Image.open(BytesIO(stahni(f"{DRUZICE}&width=1024&height=1024&bbox={box}"))) as d:
        obraz = np.asarray(d.convert("RGB"), np.float32)
    lon, lat = mrizka(bod, strana, n)
    a = (np.radians(lon) * R - (x - m)) / (2 * m) * 1024
    b = ((y + m) - np.arcsinh(np.tan(np.radians(lat))) * R) / (2 * m) * 1024
    return z_odrazivosti(odber(obraz, a, b))


def predloha(slozka, misto, strana):
    soubor = slozka / "predlohy" / f"{misto['klic']}-shora{strana}.png"
    if not soubor.exists():
        if strana == 400 and not misto.get("cesko"):
            return None
        soubor.parent.mkdir(parents=True, exist_ok=True)
        obraz = (z_dlazdic(misto["bod"], strana, 1024, 18 if strana == 400 else 15) if misto.get("cesko")
                 else z_druzice(misto["bod"], strana, 1024))
        Image.fromarray(np.clip(obraz + .5, 0, 255).astype(np.uint8)).save(soubor)
    return nacti(soubor)


def nacti(soubor):
    with Image.open(soubor) as d:
        return np.asarray(d.convert("RGB"), np.float32)


# --- měření ---
def lin(rgb):
    c = rgb / 255
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)


def lab(rgb):
    xyz = lin(rgb) @ np.array([[.4124, .2126, .0193], [.3576, .7152, .1192], [.1805, .0722, .9505]], np.float32)
    xyz = xyz / np.array([.95047, 1, 1.08883], np.float32)
    f = np.where(xyz > .008856, np.cbrt(np.maximum(xyz, 1e-9)), 7.787 * xyz + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], axis=-1)


def rozmaz(obraz, r):
    """Klouzavý průměr čtvercem o straně r bodů, bez posunu."""
    r = max(1, int(r) | 1)
    k = r // 2
    a = np.pad(obraz, ((k + 1, k), (k + 1, k), (0, 0)), mode="edge").astype(np.float64)
    s = a.cumsum(0).cumsum(1)
    return ((s[r:, r:] - s[:-r, r:] - s[r:, :-r] + s[:-r, :-r]) / r ** 2).astype(np.float32)


def posun(hra, vzor, bod, dosah=12):
    """Posun hry proti předloze v metrech (východ, jih) a síla shody hran."""
    def hrany(a):
        jas = rozmaz((a @ np.array([.299, .587, .114], np.float32))[..., None], 3)[..., 0]
        g = np.hypot(*np.gradient(jas))
        g = np.minimum(g, np.percentile(g, 98))
        g -= g.mean()
        n = g.shape[0]
        okno = np.minimum(1, np.minimum(np.arange(n), np.arange(n)[::-1]) / (n * .08))
        return g * okno[:, None] * okno[None, :]
    a, b = hrany(hra), hrany(vzor)
    n = a.shape[0]
    q = np.fft.irfft2(np.fft.rfft2(a, (2 * n, 2 * n)) * np.conj(np.fft.rfft2(b, (2 * n, 2 * n))))
    q /= math.sqrt(float((a ** 2).sum() * (b ** 2).sum())) or 1
    m = round(dosah / bod)
    okoli = np.roll(q, (m, m), (0, 1))[:2 * m + 1, :2 * m + 1]
    j, i = np.unravel_index(okoli.argmax(), okoli.shape)

    def vrchol(rada, k):
        if not 0 < k < len(rada) - 1:
            return k
        u, v, w = rada[k - 1], rada[k], rada[k + 1]
        d = u - 2 * v + w
        return k + (.5 * (u - w) / d if d < 0 else 0)
    return ((vrchol(okoli[j], i) - m) * bod, (vrchol(okoli[:, i], j) - m) * bod, float(okoli[j, i]))


def rozdil(hra, vzor, maska, r):
    """Střední ΔE*ab po rozmazání a vyrovnání průměrného jasu uvnitř masky."""
    if maska.sum() < 400:
        return None
    a, b = lab(rozmaz(hra, r))[maska], lab(rozmaz(vzor, r))[maska]
    a[:, 0] += b[:, 0].mean() - a[:, 0].mean()
    return float(np.sqrt(((a - b) ** 2).sum(1)).mean())


def masky(domy, strana, n, okraj, posuny=False):
    """Vyplněné půdorysy zvětšené (+) nebo zmenšené (−) o okraj v metrech."""
    vysledek = []
    k = n / strana
    for d in domy:
        dx, dz = d.get("posun") or (0, 0) if posuny else (0, 0)
        body = [((x + dx) * k + n / 2, (z + dz) * k + n / 2) for x, z in d["p"]]
        x0, x1 = min(b[0] for b in body), max(b[0] for b in body)
        y0, y1 = min(b[1] for b in body), max(b[1] for b in body)
        rez = max(1, math.ceil(abs(okraj) * k)) + 2
        ram = (max(0, math.floor(x0) - rez), max(0, math.floor(y0) - rez), min(n, math.ceil(x1) + rez), min(n, math.ceil(y1) + rez))
        if ram[2] - ram[0] < 2 or ram[3] - ram[1] < 2:
            continue
        plat = Image.new("L", (ram[2] - ram[0], ram[3] - ram[1]))
        g = ImageDraw.Draw(plat)
        g.polygon([(x - ram[0], y - ram[1]) for x, y in body], fill=1)
        for dira in d.get("diry") or []:
            g.polygon([((x + dx) * k + n / 2 - ram[0], (z + dz) * k + n / 2 - ram[1]) for x, z in dira], fill=0)
        m = np.asarray(plat, np.float32)
        if okraj:
            pokryti = rozmaz(m[..., None], 2 * abs(okraj) * k)[..., 0]
            m = pokryti > .02 if okraj > 0 else pokryti > .98
        vysledek.append((d, ram, m > 0, x0 >= 0 and y0 >= 0 and x1 <= n and y1 <= n))
    return vysledek


def pole_vody(text, n):
    m = math.isqrt(len(text))
    a = np.frombuffer(text.encode(), np.uint8).reshape(m, m) == 49
    return np.asarray(Image.fromarray(a.astype(np.uint8) * 255).resize((n, n), Image.Resampling.NEAREST)) > 127


def plocha_pudorysu(p):
    return abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:] + p[:1]))) / 2


def strechy(hra, vzor, domy, strana, posuny=False):
    """Shoda průměrné barvy každé střechy a zvlášť shoda kresby na ní (ΔE po bodech)."""
    odchylky, kresba = [], []
    n = hra.shape[0]
    k = n / strana
    ostra_hra, ostry_vzor = lab(rozmaz(hra, 1.2 * k)), lab(rozmaz(vzor, 1.2 * k))
    for d, ram, m, cely in masky(domy, strana, n, -1):
        if not cely or plocha_pudorysu(d["p"]) < 60 or m.sum() < 12:
            continue
        x0, y0, x1, y1 = ram
        a = hra[y0:y1, x0:x1][m].mean(0)
        dx, dz = (d.get("posun") or (0, 0)) if posuny else (0, 0)
        px, py = round(dx * k), round(dz * k)
        ys, xs = np.nonzero(m)
        ys, xs = ys + y0, xs + x0
        uvnitr = (ys + py >= 0) & (ys + py < n) & (xs + px >= 0) & (xs + px < n)
        if uvnitr.sum() < 12:
            continue
        ys, xs = ys[uvnitr], xs[uvnitr]
        b = vzor[ys + py, xs + px].mean(0)
        odchylky.append(float(np.sqrt(((lab(a[None]) - lab(b[None])) ** 2).sum())))
        kresba.append(np.sqrt(((ostra_hra[ys, xs] - ostry_vzor[ys + py, xs + px]) ** 2).sum(1)))
    if not odchylky:
        return None
    o = np.array(odchylky)
    return {"staveb": len(o), "median": round(float(np.median(o)), 1), "do15": round(float((o <= 15).mean()) * 100),
            "kresba": round(float(np.concatenate(kresba).mean()), 1)}


def koruny(hra, vzor, mista, strana):
    """Shoda barvy korun: kruh 2 m kolem kmene, jen tam, kde i předloha ukazuje zeleň."""
    n = hra.shape[0]
    k = n / strana
    if len(mista) < 5:
        return None
    a, b = rozmaz(hra, 1.6 * k), rozmaz(vzor, 1.6 * k)
    ix = [(int(np.clip((z + strana / 2) * k, 0, n - 1)), int(np.clip((x + strana / 2) * k, 0, n - 1))) for x, z in mista]
    p, q = np.array([a[i] for i in ix]), np.array([b[i] for i in ix])
    zelen = (q[:, 1] >= q[:, 0] * .97) & (q[:, 1] > q[:, 2] * 1.04)
    if zelen.sum() < 5:
        return None
    p, q = p[zelen], q[zelen]
    o = np.sqrt(((lab(p) - lab(q)) ** 2).sum(1))
    return {"stromu": int(zelen.sum()), "median": round(float(np.median(o)), 1),
            "hra": [round(float(v), 3) for v in lin(p).mean(0)], "vzor": [round(float(v), 3) for v in lin(q).mean(0)]}


def zesvetli(obraz, jas):
    """Tmavé místo hra zesvětlí jako fotograf (expozice v letecky-mapa.js). Předloha dostane totéž."""
    if not jas or jas <= 1:
        return obraz
    v = lin(obraz) * jas
    return 255 * np.clip(np.where(v <= .0031308, v * 12.92, 1.055 * np.maximum(v, 1e-9) ** (1 / 2.4) - .055), 0, 1)


def obzor(slozka, varianta, klic):
    """Krajina za výřezem na záběrech z výšky: pestrost barev a návaznost na oblohu."""
    body, skoky = [], []
    for smer in (0, 90, 180, 270):
        maska = next((m for v in (varianta, *sorted(d.name for d in slozka.iterdir() if d.is_dir()))
                      if (m := slozka / v / f"{klic}-maska{smer}.png").exists()), None)
        if not maska:
            return {}
        znacka, obraz = nacti(maska), nacti(slozka / varianta / f"{klic}-vzduch{smer}.jpg")
        daleko = (znacka[..., 0] > 252) & (znacka[..., 2] > 252) & (znacka[..., 1] < 252)
        body.append(obraz[daleko])
        # Nejvyšší bod terénu v každém sloupci a obloha těsně nad ním, jen u vzdáleného obzoru.
        for x in np.nonzero(daleko.any(0))[0][::3]:
            y = int(daleko[:, x].argmax())
            if y > 4 and daleko[y:y + 3, x].all() and znacka[y, x, 1] * 400 > 25000:
                a, b = lab(obraz[y + 1:y + 3, x].mean(0)[None]), lab(obraz[y - 4:y - 1, x].mean(0)[None])
                skoky.append(float(np.sqrt(((a - b) ** 2).sum())))
    body = np.concatenate(body)
    v = {}
    if len(body) > 500:
        barvy = lab(body)
        v["obzor"] = round(float(np.sqrt(((barvy - barvy.mean(0)) ** 2).sum(1).mean())), 1)
    if len(skoky) > 40:
        v["horizont"] = [round(float(np.percentile(skoky, q)), 1) for q in (50, 90)]
    return v


def zmer(slozka, varianta, misto):
    zaklad = slozka / varianta / misto["klic"]
    popis = Path(f"{zaklad}.json")
    if not popis.exists():
        return None
    info = json.loads(popis.read_text(encoding="utf-8"))
    v = {}
    jas = ((info.get("mereni") or {}).get("letecky") or {}).get("jas")
    if jas and jas > 1:
        v["jas"] = jas
    vzor = predloha(slozka, misto, 400)
    if vzor is not None:
        vzor = zesvetli(vzor, jas)
        hra = nacti(f"{zaklad}-shora400.png")
        n = hra.shape[0]
        x, z, sila = posun(hra, vzor, 400 / n)
        v["posun"] = [round(x, 2), round(z, 2)] if sila >= .15 else None
        v["sila"] = round(sila, 3)
        zem = ~pole_vody(info["voda400"], n)
        for _, (x0, y0, x1, y1), m, _ in masky(info["domy"], 400, n, 2):
            zem[y0:y1, x0:x1] &= ~m
        v["zem"] = round(rozdil(hra, vzor, zem, 1.2 * n / 400) or 0, 1)
        v["strechy"] = strechy(hra, vzor, info["domy"], 400)
        if any(d.get("posun") for d in info["domy"]):
            v["strechyPosun"] = strechy(hra, vzor, info["domy"], 400, True)
        if info.get("stromy"):
            v["stromy"] = koruny(hra, vzor, info["stromy"], 400)
    vzor = zesvetli(predloha(slozka, misto, 4000), jas)
    hra = nacti(f"{zaklad}-shora4000.png")
    n = hra.shape[0]
    sous = ~pole_vody(info["voda4000"], n)
    osa = np.abs(((np.arange(n) + .5) / n - .5) * 4000)
    vyrez = np.maximum(osa[:, None], osa[None, :]) < 1270
    v["dalka"] = round(rozdil(hra, vzor, sous, 4) or 0, 1)
    v["vyrez"] = round(rozdil(hra, vzor, sous & vyrez, 4) or 0, 1)
    # Přechod na okraji výřezu: rozdíl barev dvou sousedních pásů po obvodu.
    vne, uvnitr = lab(rozmaz(hra, 5)), []
    for od in (1, -1):
        k = round((1280 + od * 42) / 4000 * n)
        a, b = n // 2 - k, n // 2 + k
        s = np.linspace(n // 2 - 300, n // 2 + 300, 48).astype(int)
        uvnitr.append(np.concatenate([vne[a, s], vne[b, s], vne[s, a], vne[s, b]]))
    v["okraj"] = round(float(np.median(np.sqrt(((uvnitr[0] - uvnitr[1]) ** 2).sum(1)))), 1)
    v.update(obzor(slozka, varianta, misto["klic"]))
    return v


def galerie(slozka, varianty, vysledky):
    def nahled(cesta, sirka=560):
        cil = slozka / "nahledy" / (cesta.parent.name + "-" + cesta.stem + ".jpg")
        if not cesta.exists():
            return None
        if not cil.exists() or cil.stat().st_mtime < cesta.stat().st_mtime:
            cil.parent.mkdir(exist_ok=True)
            with Image.open(cesta) as d:
                d = d.convert("RGB")
                d.thumbnail((sirka, sirka))
                d.save(cil, quality=88)
        return "nahledy/" + cil.name

    casti = ["<!doctype html><html lang=cs><meta charset=utf-8><title>Živá planeta shora</title><style>"
             "body{font:15px system-ui;margin:24px;background:#f5f4ef;color:#1c2526}h2{margin:36px 0 8px}"
             ".r{display:grid;gap:10px;margin:0 0 12px}figure{margin:0}img{width:100%;display:block;background:#ddd}"
             "figcaption{font-size:13px;color:#4b585a;padding-top:3px}pre{white-space:pre-wrap;font-size:12px}</style>"
             "<h1>Živá planeta shora</h1>"]
    for misto in MISTA:
        k = misto["klic"]
        casti.append(f"<h2>{html.escape(misto['nazev'])}</h2>")
        for v in varianty:
            chyba = slozka / v / f"{k}-chyba.txt"
            if chyba.exists() and not (slozka / v / f"{k}.json").exists():
                casti.append(f"<p><b>{html.escape(v)}: nepodařilo se.</b></p><pre>{html.escape(chyba.read_text())}</pre>")
            elif vysledky.get(v, {}).get(k):
                casti.append(f"<pre>{html.escape(v)}: {html.escape(json.dumps(vysledky[v][k], ensure_ascii=False))}</pre>")
        for strana in (400, 4000):
            rada = [("předloha", slozka / "predlohy" / f"{k}-shora{strana}.png")]
            rada += [(v, slozka / v / f"{k}-shora{strana}.png") for v in varianty]
            obrazky = [(n, nahled(c)) for n, c in rada]
            obrazky = [(n, c) for n, c in obrazky if c]
            casti.append(f"<div class=r style='grid-template-columns:repeat({max(1, len(obrazky))},1fr)'>" + "".join(
                f"<figure><img loading=lazy src='{c}'><figcaption>{html.escape(n)} · {strana} m</figcaption></figure>" for n, c in obrazky) + "</div>")
        for pohled in ("vzduch", "zem"):
            for v in varianty:
                obrazky = [nahled(slozka / v / f"{k}-{pohled}{s}.jpg") for s in (0, 90, 180, 270)]
                if any(obrazky):
                    casti.append("<div class=r style='grid-template-columns:repeat(4,1fr)'>" + "".join(
                        f"<figure><img loading=lazy src='{c}'><figcaption>{html.escape(v)} · {pohled} · {n}</figcaption></figure>"
                        for c, n in zip(obrazky, ("S", "V", "J", "Z")) if c) + "</div>")
    (slozka / "souhrn.html").write_text("\n".join(casti), encoding="utf-8")


def main():
    slozka = Path(os.environ["PLANETA_FOTO"])
    varianty = sys.argv[1:] or ["vychozi"]
    vysledky = {v: {} for v in varianty}
    ukoly = [(slozka, v, misto) for misto in MISTA for v in varianty]
    with ProcessPoolExecutor(min(6, os.cpu_count() or 1)) as fronta:
        for (_, v, misto), m in zip(ukoly, fronta.map(zmer, *zip(*ukoly))):
            if m:
                vysledky[v][misto["klic"]] = m
                print(f"{misto['klic']:18} {v:10}", json.dumps(m, ensure_ascii=False))
    (slozka / "shora.json").write_text(json.dumps(vysledky, ensure_ascii=False, indent=1), encoding="utf-8")
    galerie(slozka, varianty, vysledky)


if __name__ == "__main__":
    main()
