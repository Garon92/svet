"""Malá mapa dostupnosti DTM a odpovídajících UTM zón z oficiálního STAC.

Google GEM-15 v1.1.0, CC BY 4.0, This dataset is produced by Google.
Viz docs/planeta-podrobnosti.md. Stačí Python 3.10+.
"""
import argparse
import gzip
import json
from pathlib import Path
from urllib.request import urlopen


ZAKLAD = "https://storage.googleapis.com/climate-and-sustainability/gem-15_v1.1.0/"
SOUBOR = Path(__file__).resolve().parents[1] / "data/planeta/gem-15-v1.1.bin"


def vytvor(katalog, vystup):
    zona = bytearray(360*180)
    for radek in katalog:
        j = json.loads(radek)
        x, y = map(int, j["bbox"][:2])
        skupina = f"{y//10*10:+d}_{x//10*10:+d}".replace("+","p").replace("-","m")
        bunka = f"w{x}s{y}".replace("-","m")
        adresa = f"{ZAKLAD}{skupina}/{bunka}/dtm/zall/mosaic.tif"
        kod = int(j["properties"]["proj:epsg"])-32600
        i = x+180+(y+90)*360
        if zona[i] or kod//100 > 1 or not 1<=kod%100<=60 or j["assets"]["dtm"]["href"]!=adresa:
            raise ValueError(f"Změna struktury {j['id']}")
        zona[i] = kod
    pocet = sum(v>0 for v in zona)
    if pocet < 13000:
        raise ValueError("Chybí část souborů")
    data = gzip.compress(bytes(zona), mtime=0)
    vystup.parent.mkdir(parents=True, exist_ok=True)
    vystup.write_bytes(data)
    print(f"{pocet} výřezů, {len(data)} B")


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--katalog",type=Path)
    p.add_argument("--vystup",type=Path,default=SOUBOR)
    volba = p.parse_args()
    with volba.katalog.open("rb") if volba.katalog else urlopen(ZAKLAD+"stac/items.ndjson",timeout=60) as r:
        vytvor(r,volba.vystup)
