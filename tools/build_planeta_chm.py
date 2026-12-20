"""Sestaví masku dostupných výřezů CHMv2 pro výběr dlaždic v prohlížeči.

Python 3.10+ a duckdb. Stačí oficiální katalog Taylor Geospatial Engine Labs,
žádné obří rastrové soubory. © Meta / Data for Good a Taylor Geospatial
Engine Labs, CC BY 4.0, https://source.coop/tge-labs/meta-chm-v2
"""
from argparse import ArgumentParser
import gzip
from pathlib import Path
import tempfile
from urllib.request import urlopen

import duckdb


ADRESA = "https://data.source.coop/tge-labs/meta-chm-v2/tiles.parquet"
SOUBOR = Path(__file__).resolve().parents[1] / "data/planeta/chm-v2.bin"


def vytvor(katalog, vystup):
    rows = duckdb.read_parquet(str(katalog)).select("x, y, z").fetchall()
    maska = bytearray(1024 * 128)
    for x, y, z in rows:
        if z != 10 or not (0 <= x < 1024 and 0 <= y < 1024):
            raise ValueError(f"Nesprávný index {z}/{x}/{y}")
        maska[128*y+x//8] |= 1 << (x % 8)
    if sum(k.bit_count() for k in maska) != len(rows) or len(rows) < 210000:
        raise ValueError("Chybná velikost nebo duplicitní dlaždice")
    tvar = gzip.compress(bytes(maska), mtime=0)
    vystup.parent.mkdir(parents=True, exist_ok=True)
    vystup.write_bytes(tvar)
    print(f"{len(rows)} dlaždic, maska {len(tvar)} B")


if __name__ == "__main__":
    p = ArgumentParser(description=__doc__)
    p.add_argument("--katalog", type=Path)
    p.add_argument("--vystup", type=Path, default=SOUBOR)
    volba = p.parse_args()
    with tempfile.TemporaryDirectory() as slozka:
        katalog = volba.katalog or Path(slozka) / "tiles.parquet"
        if not volba.katalog:
            with urlopen(ADRESA, timeout=40) as r:
                katalog.write_bytes(r.read(10_000_000))
        vytvor(katalog, volba.vystup)
