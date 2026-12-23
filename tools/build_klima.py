#!/usr/bin/env python3
"""Mřížka podnebí pro Živou planetu: data/klima.json.

Spuštění: python3 tools/build_klima.py SLOŽKA
Potřebuje numpy, scipy, Pillow a rasterio s ovladačem netCDF. Co ve složce chybí, stáhne:
  air.mon.v501.ltm.1981-2010.nc, precip.mon.v501.ltm.1981-2010.nc
    University of Delaware V5.01, měsíční průměry 1981–2010 po 0,5 stupně.
    UDel_AirT_Precip data provided by the NOAA PSL, Boulder, Colorado, USA,
    from their website at https://psl.noaa.gov
  terrarium/{x}_{y}.png
    výšky AWS Open Data (Terrain Tiles), zoom 4

Teploty se přepočtou na hladinu moře (5,8 °C na kilometr), nad mořem se doplní nejbližší
pevninou. Výstup má jeden znak na stupeň: kód znaku je teplota + 85, u ročních srážek
35 + odmocnina z milimetrů / 1,6 a u měsíčních srážek v zimě 35 + 2,5násobek odmocniny.
Zpětné lomítko (92) nahrazuje vykřičník.
"""
import json
import sys
import urllib.request
import warnings
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
import rasterio
from PIL import Image
from scipy import ndimage

warnings.filterwarnings('ignore')
KOREN = Path(__file__).resolve().parent.parent
UA = {'User-Agent': 'AtlasSvetaGlobus/1.0 (static educational website)'}
PSL = 'https://downloads.psl.noaa.gov/Datasets/udel.airt.precip/'
VYSKY = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/4/'
NA_METR = .0058


def stahni(url, cil):
    if not cil.exists():
        with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r:
            cil.write_bytes(r.read())


def mesice(slozka, soubor, velicina):
    with rasterio.open(f'netcdf:{slozka / soubor}:{velicina}') as r:
        a, nic = r.read().astype(float), r.nodata
    a[(a == nic) | (np.abs(a) > 1e6)] = np.nan
    return a


def vyska_souse(slozka):
    """Průměrná výška souše v polích 0,5 stupně, řádky od severu, sloupce od nultého poledníku."""
    m = np.zeros((4096, 4096), 'f4')
    for x in range(16):
        for y in range(16):
            a = np.asarray(Image.open(slozka / f'{x}_{y}.png').convert('RGB')).astype('f4')
            m[y * 256:y * 256 + 256, x * 256:x * 256 + 256] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768

    def radek(sirka):
        s = np.sin(np.radians(sirka))
        return (.5 - np.log((1 + s) / (1 - s)) / (4 * np.pi)) * 4096
    e = np.zeros((360, 720))
    for i in range(360):
        sever, jih = 90 - i / 2, 89.5 - i / 2
        if jih < -84.9 or sever > 84.9:
            continue
        a = int(radek(sever))
        pruh = m[a:max(a + 1, int(np.ceil(radek(jih))))]
        for j in range(720):
            k = int(((j / 2 + 180) % 360) / 360 * 4096)
            v = pruh[:, k:k + 6]
            v = v[v > 0]
            e[i, j] = v.mean() if len(v) else 0
    return e


def dopln(a):
    """Moře dostane hodnotu nejbližší pevniny, přes datovou hranici se počítá dokola."""
    b = np.concatenate([a, a, a], 1)
    i = ndimage.distance_transform_edt(np.isnan(b), return_distances=False, return_indices=True)
    return b[tuple(i)][:, 720:1440]


def main():
    slozka = Path(sys.argv[1])
    dlazdice = slozka / 'terrarium'
    dlazdice.mkdir(parents=True, exist_ok=True)
    soubory = ['air.mon.v501.ltm.1981-2010.nc', 'precip.mon.v501.ltm.1981-2010.nc']
    for s in soubory:
        stahni(PSL + s, slozka / s)
    with ThreadPoolExecutor(8) as e:
        list(e.map(lambda a: stahni(f'{VYSKY}{a[0]}/{a[1]}.png', dlazdice / f'{a[0]}_{a[1]}.png'),
                   [(x, y) for x in range(16) for y in range(16)]))
    t = mesice(slozka, soubory[0], 'air') + NA_METR * vyska_souse(dlazdice)[None]
    p = mesice(slozka, soubory[1], 'precip')
    # Průměrný měsíc chladné čtvrtiny roku, tedy prosinec až únor, nebo červen až srpen.
    zimni = np.where(dopln(t[0]) < dopln(t[6]), dopln(p[[11, 0, 1]].mean(0)), dopln(p[5:8].mean(0))) * 10
    vrstvy = dopln(t[0]), dopln(t[6]), dopln(np.where(np.isnan(p).any(0), np.nan, p.sum(0) * 10)), zimni
    # Po stupních od 84° s. š. k 60° j. š., dál jsou jen ledovce.
    leden, cervenec, srazky, zimni = (a.reshape(180, 2, 360, 2).mean((1, 3))[6:150] for a in vrstvy)

    def radky(a):
        return [''.join('!' if c == 92 else chr(c) for c in np.clip(np.rint(r), 34, 126).astype(int)) for r in a]
    json.dump({'zdroj': 'University of Delaware V5.01, 1981–2010, NOAA PSL', 'sever': 84,
               'leden': radky(leden + 85), 'cervenec': radky(cervenec + 85), 'srazky': radky(35 + np.sqrt(srazky) / 1.6),
               'zimni': radky(35 + 2.5 * np.sqrt(zimni))},
              open(KOREN / 'data/klima.json', 'w'), ensure_ascii=False, separators=(',', ':'))


if __name__ == '__main__':
    main()
