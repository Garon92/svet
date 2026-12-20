"""Příprava tří malých, samostatně stažitelných výřezů pro Živou planetu.

© OpenStreetMap contributors (ODbL 1.0), Mapzen Terrain Tiles, ESA WorldCover.
Podrobnosti o zdrojích, licencích a úpravách jsou v data/planeta/README.md.
"""
import argparse
import hashlib
import json
import math
from pathlib import Path
import re
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

import numpy as np
from PIL import Image
from scipy import ndimage
import shapely as geo
from shapely.ops import polygonize

from build_planeta_cover import cover

OUT = Path(__file__).resolve().parents[1] / "data" / "planeta"
OVERPASS = "https://overpass.openstreetmap.fr/api/interpreter"
TERRARIUM = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/13"
STEP, EDGE = 8, 1280
FRAME = geo.box(-EDGE, -EDGE, EDGE, EDGE)
AXIS = np.arange(-EDGE, EDGE + 1, STEP)
X, Z = np.meshgrid(AXIS, AXIS)
SITES = {
    # Střed, dopad na zem, výška hladiny, malý výřez přes Overpass QL
    "rio": ((-43.16425, -22.955), (-54, 67), 0,
            "(way(-22.967,-43.1775,-22.943,-43.151);node[natural=peak][ele](-22.967,-43.1775,-22.943,-43.151););(._;>;);"),
    "kochi": ((76.242, 9.9655), (-240, -177), 0,
              "(way(9.9535,76.23,9.9775,76.254);rel[natural=water](9.9535,76.23,9.9775,76.254););(._;>>;);"),
    "naivasha": ((36.4185, -0.772), (40, 88), 1884,
                 "(way(-0.784,36.4065,-0.760,36.4305);rel(5609597););(._;>>;);"),
}


def read_url(url, dest):
    if not dest.exists():
        req = urllib.request.Request(url, headers={"User-Agent": "Svet/0.1 (https://github.com/Garon92/svet)"})
        with urllib.request.urlopen(req, timeout=100) as response:
            dest.write_bytes(response.read())
    return hashlib.sha256(dest.read_bytes()).hexdigest()


def terrain(lon, lat, cache, sources):
    """Bilineární interpolace mezi středy pixelů Web Mercator včetně švů."""
    x = (lon + 180) / 360 * 2 ** 21 - .5
    y = (1 - np.arcsinh(np.tan(np.radians(lat))) / np.pi) * 2 ** 20 - .5
    tiles_x = range(int(x.min() // 256), int((x.max() + 1) // 256) + 1)
    tiles_y = range(int(y.min() // 256), int((y.max() + 1) // 256) + 1)
    data = np.empty((len(tiles_y) * 256, len(tiles_x) * 256))
    for j, ty in enumerate(tiles_y):
        for i, tx in enumerate(tiles_x):
            tile = cache / f"13-{tx}-{ty}.png"
            sources[f"13/{tx}/{ty}.png"] = read_url(f"{TERRARIUM}/{tx}/{ty}.png", tile)
            with Image.open(tile) as image:
                rgb = np.asarray(image, dtype=float)
            data[j*256:j*256+256, i*256:i*256+256] = rgb[:, :, 0]*256 + rgb[:, :, 1] + rgb[:, :, 2]/256 - 32768
    return ndimage.map_coordinates(data, [y - 256 * tiles_y.start, x - 256 * tiles_x.start], order=1)


def ground_grid(site, cache, sources):
    (lng, lat), _, water_level, _ = SITES[site]
    lon = lng + X / (111320 * math.cos(math.radians(lat)))
    lat = lat - Z / 111320
    h = terrain(lon, lat, cache, sources) - water_level
    c = cover(lon, lat, cache)
    sources["ESA_WorldCover_2021_v200"] = hashlib.sha256(c.tobytes()).hexdigest()
    return h, c


def tags(feature):
    return {t.get("k"): t.get("v") for t in feature.iter("tag")}


def osm(site, cache, sources):
    (lng, lat), _, _, bounds = SITES[site]
    query = "[out:xml][timeout:60];" + bounds + "out qt;"
    file = cache / f"{site}.xml"
    sources["osmSHA256"] = read_url(OVERPASS + "?" + urllib.parse.urlencode({"data": query}), file)
    root = ET.parse(file).getroot()
    if root.tag != "osm" or root.find("remark") is not None:
        raise ValueError(f"Neúplná odpověď Overpassu v {file}")
    sources["osmBase"] = root.find("meta").get("osm_base")
    mx = 111320 * math.cos(math.radians(lat))
    nodes, ways, peaks = {}, {}, []
    for node in root.iter("node"):
        x = (float(node.get("lon")) - lng) * mx
        z = (lat - float(node.get("lat"))) * 111320
        nodes[node.get("id")] = (x, z)
        t = tags(node)
        if t.get("natural") == "peak" and "ele" in t:
            peaks.append((x, z, float(t["ele"])))
    for way in root.iter("way"):
        pts = [nodes[node.get("ref")] for node in way.iter("nd")]
        if len(pts) >= 2:
            ways[way.get("id")] = tags(way), geo.LineString(pts)
    return ways, list(root.iter("relation")), peaks


def ocean(coast):
    """Směr OSM pobřeží má vodu vpravo. Osa z míří k jihu."""
    lines = geo.union_all(coast).intersection(FRAME)
    samples = []
    for line in geo.get_parts(lines):
        coords = np.array(line.coords)
        dx, dz = np.diff(coords, axis=0).T
        mid = (coords[:-1] + coords[1:]) / 2
        samples.extend(mid + np.column_stack((-dz, dx)) * .001)
    sea = geo.MultiPoint(samples)
    return geo.union_all([face for face in polygonize(lines.union(FRAME.boundary)) if face.intersects(sea)])


def water_shapes(ways, relations):
    coast = [line for t, line in ways.values() if t.get("natural") == "coastline"]
    water = [ocean(coast)] if coast else []
    # Přístav a jezero zasahují daleko mimo výřez. Nejprve sestavit celý multipolygon.
    for rel in relations:
        if tags(rel).get("natural") != "water":
            continue
        def rings(role):
            lines = [ways[m.get("ref")][1] for m in rel.iter("member")
                     if m.get("type") == "way" and m.get("role") == role]
            return geo.union_all(list(polygonize(lines)))
        water.append(rings("outer").difference(rings("inner")))
    for t, line in ways.values():
        if line.is_ring and t.get("natural") == "water" and t.get("water") != "pond":
            water.append(geo.Polygon(line))
    return geo.union_all(water).intersection(FRAME)


def metres(value):
    m = re.fullmatch(r"(\d+(?:[.,]\d+)?)\s*m?", value or "")
    return float(m[1].replace(",", ".")) if m else 0


def coords(g):
    return [[round(x, 1), round(z, 1)] for x, z in g.coords]


def vectors(ways):
    buildings, roads, areas, lifts = [], [], [], []
    widths = dict(motorway=12, trunk=10, primary=9, secondary=8, tertiary=7, residential=5.5,
                  living_street=4, service=3.5, track=3, footway=1.8, cycleway=2, path=1.4, steps=1.6)
    for key, (t, line) in sorted(ways.items()):
        if not line.intersects(FRAME):
            continue
        if t.get("aerialway") == "cable_car" and FRAME.contains(line):
            lifts.append(dict(id=int(key), p=coords(line)))
        road = t.get("highway")
        if road and road not in ("construction", "proposed", "via_ferrata") and not t.get("tunnel"):
            w = metres(t.get("width")) or widths.get(road, 5)
            for segment in geo.get_parts(line.intersection(FRAME)):
                if segment.length >= 1:
                    roads.append(dict(id=int(key), w=min(20, w), p=coords(segment.simplify(.25))))
        if not line.is_ring:
            continue
        poly = geo.Polygon(line)
        if t.get("building") not in (None, "no", "roof", "ruins", "construction"):
            if poly.area < 6 or not FRAME.contains(poly.centroid):
                continue
            # Vektory hran a svislic mají ve hře vytvořit normály směřující ven.
            shell = geo.orient_polygons(poly.simplify(.18)).exterior
            b = dict(id=int(key), h=metres(t.get("height")), p=coords(shell)[:-1])
            if not b["h"] and metres(t.get("building:levels")):
                b["levels"] = metres(t["building:levels"])
            if t["building"] == "greenhouse":
                b["greenhouse"] = True
            buildings.append(b)
        kind = {"wood":"wood", "beach":"beach", "bare_rock":"rock", "grassland":"grass"}.get(t.get("natural"))
        if t.get("landuse") in ("grass", "forest", "meadow"):
            kind = "wood" if t["landuse"] == "forest" else "grass"
        if t.get("leisure") in ("garden", "park", "pitch"):
            kind = "grass"
        if kind:
            for part in geo.get_parts(poly.intersection(FRAME)):
                if part.area > 12:
                    areas.append(dict(kind=kind, p=coords(part.simplify(.5).exterior)[:-1]))
    return buildings, roads, areas, lifts


def landscape(h, cover_codes, water, areas, peaks, level):
    wet = geo.intersects_xy(water, X, Z)
    # OSM má zde přesnější břeh než radarový reliéf. Okraj výřezu není břeh.
    shore = water.boundary.difference(FRAME.boundary)
    distance = geo.distance(geo.points(X, Z), shore)
    # SRTM obsahuje i střechy. Nižší kvantil a vyhlazení v zástavbě tlumí umělé hrboly.
    city = ndimage.gaussian_filter((cover_codes == 50).astype(float), 3)
    low = ndimage.percentile_filter(h, 18, size=11)
    city_h = ndimage.gaussian_filter(low, 3)
    h = ndimage.gaussian_filter(h, 1) * (1-city) + city_h * city
    # Ostré vrcholy jsou v rastru podhodnocené. Ukotvit podle OSM ele.
    for x, z, ele in peaks:
        if max(abs(x), abs(z)) > EDGE:
            continue
        i, j = round((z+EDGE)/STEP), round((x+EDGE)/STEP)
        radius = max(60, ele * .25)
        influence = np.exp(-((X-x)**2 + (Z-z)**2) / radius**2)
        h += (ele - level - h[i, j]) * influence
    if peaks:
        h = np.minimum(h, max(ele for _, _, ele in peaks) - level)
    h = np.clip(h, 1.1, None) * np.minimum(1, distance / 24)
    sand = geo.union_all([geo.Polygon(a["p"]) for a in areas if a["kind"] == "beach"])
    if not sand.is_empty:
        weight = np.clip(1 - geo.distance(geo.points(X, Z), sand)/28, 0, 1)
        h = h * (1-weight) + np.minimum(distance * .066, 2.4) * weight
    h = np.where(wet, -np.clip(distance * .13, .1, 12), np.maximum(.1, h))
    if not np.isfinite(h).all() or np.mean(wet != (cover_codes == 80)) > .10:
        raise ValueError("Chyba terénu nebo podezřelá odchylka vodní plochy proti ESA WorldCover")
    return np.round(h, decimals=1)


def build(site, cache):
    origin, spawn, level, _ = SITES[site]
    sources = {
        "osm": "© OpenStreetMap contributors, ODbL 1.0, https://www.openstreetmap.org/copyright",
        "database": "https://opendatacommons.org/licenses/odbl/1-0/",
        "cover": ("© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) "
                  "processed by ESA WorldCover consortium. v200, CC BY 4.0, https://doi.org/10.5281/zenodo.7254221"),
        "terrain": "Mapzen Terrain Tiles, SRTM/GMTED2010 USGS, ETOPO1 NOAA",
    }
    ways, rels, peaks = osm(site, cache, sources)
    water = water_shapes(ways, rels)
    buildings, roads, areas, lifts = vectors(ways)
    buildings = [b for b in buildings if not water.contains(geo.Polygon(b["p"]).centroid)]
    h, codes = ground_grid(site, cache, sources)
    heights = landscape(h, codes, water, areas, peaks, level)
    # Vzdálená krajina za hlavní sítí. Stejná výšková data jako v detailu.
    pole = np.arange(-5120, 5121, 64)
    x, z = np.meshgrid(pole, pole)
    lon, lat = origin
    daleko = terrain(lon + x / (111320 * math.cos(math.radians(lat))), lat - z / 111320, cache, sources)
    if level == 0:
        # Jen pobřežní výřezy. U Kochi obsahuje rastr nad mořem i chybné hodnoty pod −14 km.
        # Dno stejně jako v blízkém terénu kreslíme nejvýše 12 metrů pod hladinou.
        daleko = np.maximum(daleko, -12)
    daleko = np.rint(daleko).astype(int).ravel().tolist()
    here = geo.Point(spawn)
    if here.distance(water) < 10 or any(here.distance(geo.Polygon(b["p"])) < 8 for b in buildings):
        raise ValueError("Místo přistání je příliš blízko vody či stavby")
    if not buildings or not roads or (site == "rio" and len(lifts) != 2):
        raise ValueError("Neúplná data oblasti")
    if any(not geo.Polygon(b["p"]).is_valid for b in buildings + areas):
        raise ValueError("Chybná geometrie po zaokrouhlení")
    data = dict(version=1, sources=sources, origin=origin, spawn=spawn, step=STEP, size=len(X),
                waterLevel=level, dalka=daleko, heights=heights.ravel().tolist(), cover=codes.ravel().tolist(),
                buildings=buildings, roads=roads, areas=areas, lanovky=lifts)
    dest = OUT / f"{site}.json"
    dest.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":"), allow_nan=False) + "\n")
    print(f"{site}: {len(buildings)} staveb, {len(roads)} cest, {len(areas)} ploch,"
          f" maximum {heights.max() + level:.1f} m, {dest.stat().st_size} B")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path, help="pracovní složka mimo web")
    parser.add_argument("--site", choices=SITES, help="jen jeden výřez")
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(exist_ok=True)
    for name in [args.site] if args.site else SITES:
        build(name, args.cache)
