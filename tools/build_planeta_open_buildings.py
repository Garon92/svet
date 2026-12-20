"""Rejstřík skupin Google Open Buildings Temporal 2023, bez dat jednotlivých domů.

Python 3.10+, bez závislostí. Z oficiálních JSON manifestů uloží pro každou
skupinu buňku S2, zónu UTM a začátek i délku záznamu. Hra pak
načítá pouze potřebné úseky z veřejného úložiště Google Cloud Storage.
Viz docs/planeta-podrobnosti.md a https://sites.research.google/gr/open-buildings/temporal/
"""
import argparse
import gzip
import itertools
import json
from pathlib import Path
import re
import struct
import tempfile
from urllib.parse import quote
from urllib.request import urlopen


ZAKLAD = "https://storage.googleapis.com/"
SLOZKA = "open-buildings-temporal-data"
SEZNAM = (ZAKLAD + "storage/v1/b/" + SLOZKA + "/o?prefix=v1/manifests/"
          "&fields=nextPageToken,items(name,size)&maxResults=1000&matchGlob=v1/manifests/*_2023_*.json")
VYSTUP = Path(__file__).resolve().parents[1] / "data/planeta/open-buildings/v1-2023.bin"


def nacti(slozka, jmeno, url, velikost=None):
    soubor = slozka / jmeno
    if soubor.is_file() and (velikost is None or soubor.stat().st_size == velikost):
        return soubor.read_bytes()
    with urlopen(url, timeout=60) as odpoved:
        b = odpoved.read((velikost or 500000) + 1)
    if velikost is not None and len(b) != velikost:
        raise ValueError(f"Nesouhlasí délka {jmeno}")
    json.loads(b)
    soubor.write_bytes(b)
    return b


def zaznamy(jmeno, data):
    token, _, kod, *_ = jmeno.split("_")
    obsah = json.loads(data)
    if obsah["properties"]["s2cell_token"] != token or int(kod)//100 not in [326,327]:
        raise ValueError(jmeno)
    prefix = obsah["uriPrefix"].split("geotiffs/")[-1]
    dlazdice = obsah["tilesets"][0]["sources"]
    span = list(re.finditer(rb'\{\s*"uris"\s*:\s*\[.*?"dimensions"\s*:\s*\{[^}]+\}\s*\}', data, re.S))
    if len(span) != len(dlazdice):
        raise ValueError(f"Změna formátu {jmeno}")

    def skupina(i):
        uri = prefix + dlazdice[i]["uris"][0]
        if not re.fullmatch(r"[a-f0-9]{5}_2023_06_30/tile_[A-Za-z0-9_-]{11}\.tif", uri):
            raise ValueError(uri)
        return int(uri[:5],16)

    for s2, idx in itertools.groupby(range(len(dlazdice)), key=skupina):
        radky = list(idx)
        zacatek = span[radky[0]].start()
        delka = span[radky[-1]].end() - zacatek
        for i in radky:
            d = dlazdice[i]
            a = d["affineTransform"]
            if a["scaleX"] != .5 or a["scaleY"] != -.5:
                raise ValueError("Jiná velikost pixelu")
        yield struct.pack("<BB3s3sH", int(kod)-32600, int(token,16),
                          s2.to_bytes(3,"little"), zacatek.to_bytes(3,"little"), delka)


def vytvor(slozka, vystup):
    slozka.mkdir(parents=True,exist_ok=True)
    seznam = json.loads(nacti(slozka, "google.json", SEZNAM))
    if seznam.get("nextPageToken") or not seznam.get("items"):
        raise ValueError("Chybí část seznamu manifestů")
    vystupni = bytearray()
    for polozka in seznam["items"]:
        klic = polozka["name"]
        jmeno = Path(klic).name
        url = ZAKLAD + "download/storage/v1/b/" + SLOZKA + "/o/" + quote(klic,safe="") + "?alt=media"
        data = nacti(slozka, jmeno, url, int(polozka["size"]))
        for z in zaznamy(jmeno,data):
            vystupni.extend(z)
    vystup.parent.mkdir(parents=True,exist_ok=True)
    data = gzip.compress(bytes(vystupni),mtime=0)
    vystup.write_bytes(data)
    print(f"{len(vystupni)//10} oblastí v {len(seznam['items'])} manifestech, {len(data)} B")


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--cache",type=Path)
    p.add_argument("--vystup",type=Path,default=VYSTUP)
    volba = p.parse_args()
    with tempfile.TemporaryDirectory() as docasna:
        vytvor(volba.cache or Path(docasna),volba.vystup)
