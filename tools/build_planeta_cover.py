"""Malé výřezy ESA WorldCover 2021 v200 pro Živou planetu.

Zanaga et al. (2022), https://doi.org/10.5281/zenodo.7254221 (CC BY 4.0).
© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021)
processed by ESA WorldCover consortium.
"""
from pathlib import Path

import numpy as np
import rasterio
from rasterio.windows import Window


ROOT = "https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map"
PIXELS = 12000  # na jeden stupeň, 3° × 3° v každém souboru


def cover(lons: np.ndarray, lats: np.ndarray, cache: Path) -> np.ndarray:
    """Vrať původní kódy tříd pro síť bodů WGS84. Hranice tříd neinterpoluj."""
    cache.mkdir(parents=True, exist_ok=True)
    result = np.empty(lons.shape, dtype=np.uint8)
    west = (np.floor(lons / 3) * 3).astype(int)
    south = (np.ceil(lats / 3) * 3 - 3).astype(int)
    for w in np.unique(west):
        for s in np.unique(south[west == w]):
            mask = (west == w) & (south == s)
            tile = f"{'N' if s >= 0 else 'S'}{abs(s):02}{'E' if w >= 0 else 'W'}{abs(w):03}"
            name = f"ESA_WorldCover_10m_2021_v200_{tile}_Map"
            x = np.floor((lons[mask] - w) * PIXELS).astype(int)
            y = np.floor((s + 3 - lats[mask]) * PIXELS).astype(int)
            x0, y0 = x.min(), y.min()
            width, height = x.max() - x0 + 1, y.max() - y0 + 1
            path = cache / f"{name}_{x0}_{y0}_{width}_{height}.npy"
            if not path.exists():
                # GDAL čte z Cloud Optimized GeoTIFFu jen potřebné bloky přes HTTP Range.
                with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", GDAL_HTTP_TIMEOUT="30"):
                    with rasterio.open(f"{ROOT}/{name}.tif") as src:
                        if src.shape != (3 * PIXELS, 3 * PIXELS) or src.bounds.left != w or src.bounds.top != s + 3:
                            raise ValueError(f"Nečekaná mřížka v {name}")
                        data = src.read(1, window=Window(x0, y0, width, height))
                np.save(path, data)
            else:
                data = np.load(path, allow_pickle=False)
            result[mask] = data[y - y0, x - x0]
    return result
