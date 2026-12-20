"""Světový přehled pro přistání bez připojení. Postup a zdroje v docs/planeta-online.md."""
import argparse
import hashlib
import json
from pathlib import Path
import struct
import urllib.request

import numpy as np
import rasterio
from rasterio.features import rasterize
from rasterio.windows import Window

DATA = Path(__file__).resolve().parents[1] / "data"
NAME = "ETOPO_2022_v1_60s_N90W180_surface.tif"
BASE = "https://www.ngdc.noaa.gov/mgg/global/relief/ETOPO2022/data/60s/60s_surface_elev_gtif/"
WIDTH, HEIGHT, STEP = 21600, 10800, 6
SHA256 = "9d27d4b8ea8e76977e2988bca667d7c8fa68b927355feffcddd6b4875a7fd08e"


def runs(row):
    borders = np.flatnonzero(row[:-1] != row[1:]) + 1
    for start, end in zip(np.r_[0, borders], np.r_[borders, len(row)]):
        while start < end:
            length = min(16383, end - start)
            yield start, length
            start += length


def pack(source, output):
    # 0 = moře, 1 = země, 2 = jezero. Zachovat i prolákliny pod mořskou hladinou.
    shapes = [(f["geometry"], code) for name, code in [("staty", 1), ("jezera_vse", 2)]
              for f in json.loads((DATA / f"{name}.json").read_text())["features"]]
    with rasterio.open(source) as dem:
        if dem.shape != (HEIGHT, WIDTH) or tuple(dem.bounds) != (-180, -90, 180, 90):
            raise ValueError("Neočekávaná mřížka ETOPO")
        coast = rasterize(shapes, dem.shape, transform=dem.transform, dtype="uint8")
        terrain = np.empty((HEIGHT // STEP, WIDTH // STEP), dtype=np.uint8)
        # Číst po pruzích, aby v paměti nebyly najednou výšky celé planety.
        for start in range(0, HEIGHT, 300):
            window = Window(0, start, WIDTH, 300)
            z = dem.read(1, window=window)
            mask = coast[start:start + 300]
            mask[(mask == 0) & (z > 0)] = 1  # ostrovy chybějící v obrysech států
            land = mask != 0
            z[~land] = 0
            dims = (300 // STEP, STEP, WIDTH // STEP, STEP)
            count = land.reshape(dims).sum(axis=(1, 3))
            mean = z.reshape(dims).sum(axis=(1, 3)) / np.maximum(count, 1)
            # V nížinách zachovat jemnější odstupňování než na horách.
            levels = np.where(mean < 0, mean / 20, np.sqrt(np.maximum(mean, 0) * 6))
            code = np.clip(np.rint(levels) + 25, 1, 255).astype(np.uint8)
            code[count == 0] = 0
            terrain[start // STEP:(start + 300) // STEP] = code

    # V jednom bodě pólu se sbíhají všechny poledníky.
    terrain[-1] = round(terrain[-1].mean())
    coast[-1] = 1
    offsets, body = [], bytearray()
    for row in terrain:
        offsets.append(len(body))
        for x, n in runs(row != 0):
            body.extend(struct.pack("<H", n | (0x4000 if row[x] else 0)))
            if row[x]:
                body.extend(row[x:x + n].tobytes())
    for row in coast:
        offsets.append(len(body))
        for x, n in runs(row):
            body.extend(struct.pack("<H", n | (int(row[x]) << 14)))
    offsets.append(len(body))
    with output.open("wb") as file:
        file.write(struct.pack("<4sHHHH", b"ETP1", WIDTH, HEIGHT, STEP, 0))
        file.write(np.asarray(offsets, dtype="<u4").tobytes())
        file.write(body)
    print(output, output.stat().st_size, "B")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path, help="pracovní složka mimo web")
    cache = parser.parse_args().cache
    cache.mkdir(parents=True, exist_ok=True)
    path = cache / NAME
    if not path.exists():
        tmp = path.with_suffix(".part")
        urllib.request.urlretrieve(BASE + NAME, tmp)
        tmp.replace(path)
    with path.open("rb") as file:
        if hashlib.file_digest(file, "sha256").hexdigest() != SHA256:
            raise ValueError(f"Ověř vydání nebo stáhni zdroj znovu: {path}")
    pack(path, DATA / "planeta" / "etopo.bin")
