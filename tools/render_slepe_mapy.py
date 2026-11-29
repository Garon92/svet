#!/usr/bin/env python3
"""Slepé a obrysové mapy k tisku – 7 oblastí, 3600 × 2400 px, 300 DPI, poměr 3:2.

Používá stejná zobrazení a výřezy jako tištěné mapy atlasu (cartography_config.json),
takže slepá mapa přesně odpovídá přírodní, vlajkové i malované mapě téže oblasti.

Výstup pro každou oblast (složka mapy/<oblast>/):
  *_05_slepa_mapa_v1.png      státy, řeky, jezera a tečky hlavních měst, bez názvů
  *_05_slepa_mapa_v1_A4.pdf   totéž připravené na A4 na šířku (5 mm okraje)
  *_06_obrysova_mapa_v1.png   jen obrysy států a pobřeží – k vybarvení
  *_06_obrysova_mapa_v1_A4.pdf

Data: Natural Earth 1 : 10 mil. (public domain). Krym je jako v celém atlasu součástí Ukrajiny.
Spuštění:  python3 tools/render_slepe_mapy.py [europe africa ...]
"""
import json
import math
import struct
import sys
import zlib
from pathlib import Path

import numpy as np
from affine import Affine
from PIL import Image, ImageDraw
from pyproj import Transformer
from rasterio.features import rasterize
from scipy.ndimage import binary_erosion
from shapely.geometry import shape, Polygon, MultiPolygon, mapping

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_data  # noqa: E402  (stejná geometrie států včetně úpravy Krymu)

ROOT = Path(__file__).resolve().parent.parent
TOOLS = ROOT / 'tools'
CFG = json.loads((TOOLS / 'cartography_config.json').read_text())
W, H = CFG['size']
M = CFG['margin']
SS = 2                       # vykreslení ve 2× rozlišení a zmenšení = vyhlazené hrany
W2, H2 = W * SS, H * SS
MAX_ANGLE = 150              # body dál než 150° od středu zobrazení jsou na odvrácené straně

STYLY = {
    'slepa': {
        'paper': (255, 255, 255), 'ocean': (214, 236, 248), 'land': (255, 255, 255),
        'context': (232, 232, 230), 'lake': (214, 236, 248), 'lake_line': (90, 150, 196),
        'river': (60, 140, 200), 'border': (70, 70, 70), 'border_ctx': (165, 165, 165),
        'coast': (40, 98, 145), 'grid': (150, 190, 214), 'frame': (190, 190, 190),
        'capital': True, 'rivers': True, 'lakes_max_world': 5, 'lakes_max': 7,
    },
    'obrys': {
        'paper': (255, 255, 255), 'ocean': (243, 248, 251), 'land': (255, 255, 255),
        'context': (236, 236, 236), 'lake': (243, 248, 251), 'lake_line': (40, 40, 40),
        'river': None, 'border': (30, 30, 30), 'border_ctx': (150, 150, 150),
        'coast': (20, 20, 20), 'grid': (205, 205, 205), 'frame': (190, 190, 190),
        'capital': False, 'rivers': False, 'lakes_max_world': 2, 'lakes_max': 3,
    },
}
SOUBOR = {'slepa': '05_slepa_mapa_v1', 'obrys': '06_obrysova_mapa_v1'}


def target(p, key):
    """Stejné vymezení oblastí jako u tištěných map (physical_maps.py)."""
    c, a = p['CONTINENT'], p['ADM0_A3']
    if key == 'world':
        return True
    if key == 'europe':
        return c == 'Europe' or a in ('TUR', 'KAZ', 'CYP')
    if key == 'asia':
        return c == 'Asia' or a == 'RUS'
    return c == {'africa': 'Africa', 'north_america': 'North America',
                 'south_america': 'South America', 'oceania': 'Oceania'}[key]


class Projekce:
    def __init__(self, region):
        self.key = region['key']
        self.tr = Transformer.from_crs('EPSG:4326', region['proj'], always_xy=True)
        xmin, xmax, ymin, ymax = region['extent']
        self.scale = min((W - 2 * M) / (xmax - xmin), (H - 2 * M) / (ymax - ymin)) * SS
        self.cx, self.cy = (xmin + xmax) / 2, (ymin + ymax) / 2
        self.lon0, self.lat0 = region['longitude'], region['latitude']
        self.azimuthal = 'laea' in region['proj']

    def __call__(self, coords):
        """lon/lat (N×2) -> pixely ve 2× plátně + maska platných bodů."""
        c = np.asarray(coords, dtype=float)[:, :2]
        x, y = self.tr.transform(c[:, 0], c[:, 1])
        px = W2 / 2 + (np.asarray(x) - self.cx) * self.scale
        py = H2 / 2 - (np.asarray(y) - self.cy) * self.scale
        ok = np.isfinite(px) & np.isfinite(py)
        if self.azimuthal:
            la1, la2 = math.radians(self.lat0), np.radians(c[:, 1])
            dl = np.radians(c[:, 0] - self.lon0)
            cosd = math.sin(la1) * np.sin(la2) + math.cos(la1) * np.cos(la2) * np.cos(dl)
            ok &= cosd > math.cos(math.radians(MAX_ANGLE))
        return np.stack([px, py], axis=1), ok


def polygon_parts(geom):
    if isinstance(geom, Polygon):
        yield geom
    elif isinstance(geom, MultiPolygon):
        yield from geom.geoms
    elif hasattr(geom, 'geoms'):
        for g in geom.geoms:
            yield from polygon_parts(g)


def project_polygon(poly, proj):
    """Promítne polygon do pixelů; části na odvrácené straně Země vynechá."""
    ext, ok = proj(poly.exterior.coords)
    if not ok.all():
        return None
    holes = []
    for ring in poly.interiors:
        pts, ok2 = proj(ring.coords)
        if ok2.all():
            holes.append(pts)
    return Polygon(ext, holes)


def on_canvas(pts, pad=0):
    return not (pts[:, 0].max() < -pad or pts[:, 0].min() > W2 + pad or
                pts[:, 1].max() < -pad or pts[:, 1].min() > H2 + pad)


def line_runs(coords, proj):
    """Úseky čáry v pixelech, rozdělené na švech zobrazení a na odvrácené straně."""
    pts, ok = proj(coords)
    if len(pts) < 2:
        return
    seg_ok = ok[1:] & ok[:-1] & (np.abs(np.diff(pts[:, 0])) < W2 / 3) & (np.abs(np.diff(pts[:, 1])) < H2 / 3)
    i = 0
    n = len(seg_ok)
    while i < n:
        if not seg_ok[i]:
            i += 1
            continue
        j = i
        while j < n and seg_ok[j]:
            j += 1
        run = pts[i:j + 1]
        if on_canvas(run, 50):
            yield [tuple(p) for p in run]
        i = j


def rings(geom):
    for poly in polygon_parts(geom):
        yield np.asarray(poly.exterior.coords)
        for r in poly.interiors:
            yield np.asarray(r.coords)


def mask_from(polys):
    shapes = [(mapping(p), 255) for p in polys if p is not None and not p.is_empty]
    if not shapes:
        return np.zeros((H2, W2), dtype=bool)
    return rasterize(shapes, out_shape=(H2, W2), transform=Affine.identity(), fill=0, dtype='uint8') > 0


def graticule(step):
    lines = []
    for lo in range(-180, 181, step):
        lines.append(np.array([(lo, la) for la in np.linspace(-89.5, 89.5, 720)]))
    for la in range(-80, 81, step):
        lines.append(np.array([(lo, la) for lo in np.linspace(-180, 180, 1441)]))
    return lines


def world_outline(proj):
    edge = ([(-180, a) for a in np.linspace(-90, 90, 721)] + [(a, 90) for a in np.linspace(-180, 180, 721)] +
            [(180, a) for a in np.linspace(90, -90, 721)] + [(a, -90) for a in np.linspace(180, -180, 721)])
    pts, _ = proj(np.array(edge))
    return pts


def render(region, data, styl):
    s = STYLY[styl]
    key = region['key']
    proj = Projekce(region)
    world = key == 'world'
    print(f'  {region["folder"]} – {styl}', flush=True)

    tpolys, cpolys, t_geoms, c_geoms = [], [], [], []
    for f, g in data['countries']:
        is_t = target(f['properties'], key)
        for part in polygon_parts(g):
            pp = project_polygon(part, proj)
            if pp is None or pp.is_empty:
                continue
            xs, ys = pp.exterior.xy
            if max(xs) < 0 or min(xs) > W2 or max(ys) < 0 or min(ys) > H2:
                continue
            (tpolys if is_t else cpolys).append(pp)
        (t_geoms if is_t else c_geoms).append(g)

    lake_max = s['lakes_max_world'] if world else s['lakes_max']
    lpolys = []
    for f, g in data['lakes']:
        if (f['properties'].get('scalerank') or 99) > lake_max:
            continue
        for part in polygon_parts(g):
            pp = project_polygon(part, proj)
            if pp is not None and not pp.is_empty:
                lpolys.append(pp)

    m_t, m_c, m_l = mask_from(tpolys), mask_from(cpolys), mask_from(lpolys)
    m_c &= ~m_t
    rgb = np.empty((H2, W2, 3), dtype=np.uint8)
    rgb[:] = s['ocean']
    rgb[m_c] = s['context']
    rgb[m_t] = s['land']
    land = m_t | m_c
    rgb[m_l & land] = s['lake']
    if world:
        outline = world_outline(proj)
        globe = mask_from([Polygon(outline)])
        rgb[~globe] = s['paper']

    img = Image.fromarray(rgb)
    d = ImageDraw.Draw(img)

    # Zeměpisná síť: 10° na kontinentech, 20° u světa.
    for line in graticule(20 if world else 10):
        for run in line_runs(line, proj):
            d.line(run, fill=s['grid'], width=2 * SS // 2 + 1)

    if s['rivers']:
        max_r = 4 if world else 6
        for f, g in data['rivers']:
            p = f['properties']
            if (p.get('scalerank') or 99) > max_r or 'Lake Centerline' in (p.get('featurecla') or ''):
                continue
            w = 2 if world else (3 if p['scalerank'] <= 3 else 2)
            for part in (g.geoms if hasattr(g, 'geoms') else [g]):
                for run in line_runs(np.asarray(part.coords), proj):
                    d.line(run, fill=s['river'], width=w * SS // 2 + 1, joint='curve')

    for pp in lpolys:
        for r in [np.asarray(pp.exterior.coords)] + [np.asarray(i.coords) for i in pp.interiors]:
            if on_canvas(r):
                d.line([tuple(q) for q in r], fill=s['lake_line'], width=SS + 1)

    # Hranice: nejdřív okolní státy (světleji), pak státy oblasti.
    bw = (4 if world else 5) if styl == 'obrys' else (3 if world else 4)
    for geoms, color, width in ((c_geoms, s['border_ctx'], 3), (t_geoms, s['border'], bw)):
        for g in geoms:
            for ring in rings(g):
                for run in line_runs(ring, proj):
                    d.line(run, fill=color, width=width, joint='curve')

    # Pobřeží: okraj pevniny z rastru (přesně navazuje na výplň).
    rgb = np.asarray(img).copy()
    coast = land & ~binary_erosion(land, iterations=(4 if world else 6) if styl == 'obrys' else (3 if world else 4))
    rgb[coast & m_t] = s['coast']
    rgb[coast & m_c & ~m_t] = s['border_ctx']
    img = Image.fromarray(rgb)
    d = ImageDraw.Draw(img)

    if s['capital']:
        r_out = (4.5 if world else 8) * SS
        for f in data['capitals']:
            p = f['properties']
            if p['typ'] != 'hl' or (not world and p['id'] not in data['target_ids'][key]):
                continue
            pts, ok = proj([f['geometry']['coordinates']])
            if not ok[0]:
                continue
            x, y = pts[0]
            if not (M * SS < x < W2 - M * SS and M * SS < y < H2 - M * SS):
                continue
            d.ellipse((x - r_out, y - r_out, x + r_out, y + r_out), fill=(255, 255, 255), outline=(25, 25, 25),
                      width=3 if world else 3 * SS)

    if world:
        d.line([tuple(q) for q in outline] + [tuple(outline[0])], fill=(120, 150, 170) if styl == 'slepa'
               else (60, 60, 60), width=3, joint='curve')

    # Bílý okraj a jemný rámeček jako u ostatních plakátů.
    d.rectangle((0, 0, W2 - 1, H2 - 1), outline=s['paper'], width=M * SS)
    d.rectangle(((M - 10) * SS, (M - 10) * SS, (W - M + 9) * SS, (H - M + 9) * SS), outline=s['frame'], width=2 * SS)
    out = img.resize((W, H), Image.LANCZOS)
    return out


# --------------------------------------------------------------------------- PDF A4
def png_to_a4_pdf(png_path: Path, pdf_path: Path, title: str):
    """Vloží PNG beze ztráty (bez překódování) na stránku A4 na šířku s 5mm okraji."""
    data = png_path.read_bytes()
    assert data[:8] == b'\x89PNG\r\n\x1a\n'
    pos, idat = 8, []
    w = h = None
    while pos < len(data):
        length, ctype = struct.unpack('>I4s', data[pos:pos + 8])
        chunk = data[pos + 8:pos + 8 + length]
        if ctype == b'IHDR':
            w, h, depth, color, _, _, interlace = struct.unpack('>IIBBBBB', chunk)
            assert depth == 8 and color == 2 and interlace == 0, 'očekávám 8bit RGB PNG bez prokládání'
        elif ctype == b'IDAT':
            idat.append(chunk)
        pos += 12 + length
    img = b''.join(idat)
    pw, ph = 841.89, 595.28                         # A4 na šířku v bodech
    margin = 5 / 25.4 * 72
    iw = pw - 2 * margin
    ih = iw * h / w
    if ih > ph - 2 * margin:
        ih = ph - 2 * margin
        iw = ih * w / h
    x, y = (pw - iw) / 2, (ph - ih) / 2
    content = f'1 g 0 0 {pw} {ph} re f q {iw:.2f} 0 0 {ih:.2f} {x:.2f} {y:.2f} cm /Im0 Do Q'.encode()

    def esc(t):
        return t.replace('\\', '\\\\').replace('(', '\\(').replace(')', '\\)')
    title_hex = 'FEFF' + title.encode('utf-16-be').hex().upper()
    objs = [
        b'<< /Type /Catalog /Pages 2 0 R >>',
        b'<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
        f'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 {pw} {ph}] '
        f'/Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>'.encode(),
        (f'<< /Type /XObject /Subtype /Image /Width {w} /Height {h} /ColorSpace /DeviceRGB '
         f'/BitsPerComponent 8 /Filter /FlateDecode /DecodeParms << /Predictor 15 /Colors 3 '
         f'/BitsPerComponent 8 /Columns {w} >> /Length {len(img)} >>').encode() + b'\nstream\n' + img + b'\nendstream',
        f'<< /Length {len(content)} >>'.encode() + b'\nstream\n' + content + b'\nendstream',
        f'<< /Title <{title_hex}> /Producer ({esc("render_slepe_mapy.py")}) >>'.encode(),
    ]
    out = bytearray(b'%PDF-1.4\n%\xe2\xe3\xcf\xd3\n')
    offsets = []
    for i, o in enumerate(objs, 1):
        offsets.append(len(out))
        out += f'{i} 0 obj\n'.encode() + o + b'\nendobj\n'
    xref = len(out)
    out += f'xref\n0 {len(objs) + 1}\n0000000000 65535 f \n'.encode()
    for off in offsets:
        out += f'{off:010d} 00000 n \n'.encode()
    out += f'trailer\n<< /Size {len(objs) + 1} /Root 1 0 R /Info {len(objs)} 0 R >>\nstartxref\n{xref}\n%%EOF\n'.encode()
    pdf_path.write_bytes(bytes(out))


NAZEV = {'europe': 'Evropa', 'africa': 'Afrika', 'asia': 'Asie', 'north_america': 'Severní Amerika',
         'south_america': 'Jižní Amerika', 'oceania': 'Austrálie a Oceánie', 'world': 'Celý svět', 'cesko': 'Česko'}


# --------------------------------------------------------------------------- Česko
CESKO = {
    'folder': '08_Cesko', 'key': 'cesko', 'latitude': 49.8, 'longitude': 15.45,
    'proj': '+proj=laea +lat_0=49.8 +lon_0=15.45 +datum=WGS84 +units=m +no_defs',
    'extent': [-275000, 275000, -183333, 183333],
}
DEM_ZOOM = 9
DEM_URL = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'
# Barvy výškopisu jako ve školním atlase: nížiny zeleně, vrchoviny žlutohnědě, hory hnědě.
VYSKY = [(100, (92, 160, 96)), (200, (150, 196, 112)), (350, (212, 222, 142)), (500, (238, 216, 146)),
         (700, (222, 174, 108)), (900, (198, 136, 84)), (1200, (164, 104, 72)), (1600, (128, 82, 62))]
LEGENDA = [('do 200 m', 150), ('200–500 m', 350), ('500–1 000 m', 750), ('nad 1 000 m', 1250)]


def dem_mozaika(w, s, e, n):
    """Výškopis z Terrarium dlaždic (AWS, volně dostupné) – mozaika v pixelech Web Mercatoru."""
    import io
    import urllib.request
    zdroj = TOOLS / 'zdroje' / 'cesko' / 'dem'
    zdroj.mkdir(parents=True, exist_ok=True)
    k = 2 ** DEM_ZOOM

    def tile_xy(lon, lat):
        x = (lon + 180) / 360 * k
        y = (1 - math.log(math.tan(math.radians(lat)) + 1 / math.cos(math.radians(lat))) / math.pi) / 2 * k
        return x, y
    x0, y0 = (int(v) for v in tile_xy(w, n))
    x1, y1 = (int(v) for v in tile_xy(e, s))
    mozaika = np.zeros(((y1 - y0 + 1) * 256, (x1 - x0 + 1) * 256), dtype=np.float32)
    for tx in range(x0, x1 + 1):
        for ty in range(y0, y1 + 1):
            cesta = zdroj / f'{DEM_ZOOM}_{tx}_{ty}.png'
            if not cesta.exists():
                req = urllib.request.Request(DEM_URL.format(z=DEM_ZOOM, x=tx, y=ty), headers={'User-Agent': build_data.wikidata.UA})
                with urllib.request.urlopen(req, timeout=60) as r:
                    cesta.write_bytes(r.read())
            rgb = np.asarray(Image.open(io.BytesIO(cesta.read_bytes())).convert('RGB'), dtype=np.float32)
            vyska = rgb[..., 0] * 256 + rgb[..., 1] + rgb[..., 2] / 256 - 32768
            mozaika[(ty - y0) * 256:(ty - y0 + 1) * 256, (tx - x0) * 256:(tx - x0 + 1) * 256] = vyska
    return mozaika, x0 * 256, y0 * 256, k * 256


def vyskopis(proj, w, h, mozaika, ox, oy, svet):
    """Nadmořská výška pro každý pixel výstupu (bilineárně z mozaiky)."""
    xs = (np.arange(w) + 0.5 - w / 2) / (proj.scale / SS) + proj.cx
    ys = proj.cy - (np.arange(h) + 0.5 - h / 2) / (proj.scale / SS)
    X, Y = np.meshgrid(xs, ys)
    lon, lat = Transformer.from_crs(proj.tr.target_crs, 'EPSG:4326', always_xy=True).transform(X, Y)
    px = (lon + 180) / 360 * svet - ox
    py = (1 - np.log(np.tan(np.radians(lat)) + 1 / np.cos(np.radians(lat))) / np.pi) / 2 * svet - oy
    x0 = np.clip(np.floor(px).astype(int), 0, mozaika.shape[1] - 2)
    y0 = np.clip(np.floor(py).astype(int), 0, mozaika.shape[0] - 2)
    fx = np.clip(px - x0, 0, 1)
    fy = np.clip(py - y0, 0, 1)
    m = mozaika
    return ((m[y0, x0] * (1 - fx) + m[y0, x0 + 1] * fx) * (1 - fy) + (m[y0 + 1, x0] * (1 - fx) + m[y0 + 1, x0 + 1] * fx) * fy)


def barvy_vysek(vyska):
    out = np.zeros(vyska.shape + (3,), dtype=np.float32)
    meze = [v for v, _ in VYSKY]
    for c in range(3):
        out[..., c] = np.interp(vyska, meze, [b[c] for _, b in VYSKY])
    return out


def stin(vyska, metru_na_px, prevyseni=2.2):
    """Stínovaný reliéf (světlo od severozápadu)."""
    dy, dx = np.gradient(vyska * prevyseni, metru_na_px)
    sklon = np.arctan(np.hypot(dx, dy))
    smer = np.arctan2(-dx, dy)
    zenit, azimut = math.radians(45), math.radians(315)
    hs = np.cos(zenit) * np.cos(sklon) + np.sin(zenit) * np.sin(sklon) * np.cos(azimut - smer)
    return np.clip(hs, 0, 1)


def carkovane(d, body, barva, sirka, carka, mezera):
    """PIL neumí přerušované čáry – nakreslí je po kouscích."""
    zbyva, kreslim = carka, True
    for (x1, y1), (x2, y2) in zip(body, body[1:]):
        delka = math.hypot(x2 - x1, y2 - y1)
        pozice = 0.0
        while pozice < delka:
            krok = min(zbyva, delka - pozice)
            if kreslim:
                t1, t2 = pozice / delka, (pozice + krok) / delka
                d.line([(x1 + (x2 - x1) * t1, y1 + (y2 - y1) * t1), (x1 + (x2 - x1) * t2, y1 + (y2 - y1) * t2)], fill=barva, width=sirka)
            pozice += krok
            zbyva -= krok
            if zbyva <= 0:
                kreslim = not kreslim
                zbyva = carka if kreslim else mezera


def render_cesko(cz, countries, styl, dem=None):
    """Tři mapy Česka: slepá (kraje, řeky, krajská města), obrysová (kraje k vybarvení)
    a slepá s výškopisem (barvy podle nadmořské výšky, řeky, nádrže)."""
    proj = Projekce(CESKO)
    print(f'  08_Cesko – {styl}', flush=True)
    cesko = shape(cz['obrys']['features'][0]['geometry'])
    m_cz = mask_from([pp for part in polygon_parts(cesko) if (pp := project_polygon(part, proj)) is not None])
    rgb = np.empty((H2, W2, 3), dtype=np.uint8)
    rgb[:] = (234, 234, 231) if styl != 'obrys' else (240, 240, 240)
    if styl == 'vysky':
        mozaika, ox, oy, svet = dem
        v = vyskopis(proj, W, H, mozaika, ox, oy, svet)
        barvy = barvy_vysek(v) * (0.62 + 0.38 * stin(v, 1 / (proj.scale / SS)))[..., None]
        velke = np.asarray(Image.fromarray(np.clip(barvy, 0, 255).astype(np.uint8)).resize((W2, H2), Image.BILINEAR))
        rgb[m_cz] = velke[m_cz]
    else:
        rgb[m_cz] = (255, 255, 255)
    img = Image.fromarray(rgb)
    d = ImageDraw.Draw(img)

    # Sousední státy: jen hranice mezi nimi, světle. Úseky podél Česka vynechat – hranice Natural Earth
    # vede kousek vedle hranice z OSM a byla by z toho dvojitá čára.
    kolem = cesko.buffer(0.03)
    for f, g in countries:
        if f['properties']['ADM0_A3'] == 'CZE' or not g.intersects(kolem.buffer(1.5)):
            continue
        cary = g.boundary.difference(kolem)
        for part in getattr(cary, 'geoms', [cary]):
            if part.is_empty or part.geom_type != 'LineString':
                continue
            for run in line_runs(np.asarray(part.coords), proj):
                d.line(run, fill=(170, 170, 170), width=3 * SS // 2 + 1, joint='curve')

    if styl != 'obrys':
        for f in cz['vody']['features']:
            for part in polygon_parts(shape(f['geometry'])):
                pp = project_polygon(part, proj)
                if pp is not None and not pp.is_empty:
                    d.polygon([tuple(q) for q in pp.exterior.coords], fill=(190, 222, 244), outline=(60, 130, 190))
        for f in sorted(cz['reky']['features'], key=lambda f: -f['properties']['r']):
            r = f['properties']['r']
            if styl == 'vysky' and r == 3:
                continue
            g = shape(f['geometry'])
            sirka = {1: 6, 2: 4, 3: 3}[r] * SS // 2 + 1
            for part in getattr(g, 'geoms', [g]):
                for run in line_runs(np.asarray(part.coords), proj):
                    d.line(run, fill=(40, 120, 200), width=sirka, joint='curve')

    if styl != 'vysky':
        for f in cz['hranice']['features']:
            g = shape(f['geometry'])
            for part in getattr(g, 'geoms', [g]):
                for run in line_runs(np.asarray(part.coords), proj):
                    if styl == 'obrys':
                        d.line(run, fill=(40, 40, 40), width=5 * SS // 2 + 1, joint='curve')
                    else:
                        carkovane(d, run, (110, 110, 110), 4 * SS // 2 + 1, 18 * SS, 10 * SS)
    for ring in rings(cesko):
        for run in line_runs(ring, proj):
            d.line(run, fill=(30, 30, 30), width=(8 if styl == 'obrys' else 7) * SS // 2 + 1, joint='curve')

    if styl != 'obrys':
        for f in cz['mesta']['features']:
            p = f['properties']
            if p['typ'] == 'mesto':
                continue
            pts, ok = proj([f['geometry']['coordinates']])
            x, y = pts[0]
            r = (13 if p['typ'] == 'hl' else 10) * SS
            d.ellipse((x - r, y - r, x + r, y + r), fill=(255, 255, 255), outline=(25, 25, 25), width=3 * SS)
            if p['typ'] == 'hl':
                r2 = 5 * SS
                d.ellipse((x - r2, y - r2, x + r2, y + r2), fill=(25, 25, 25))

    if styl == 'vysky':
        # Legenda výšek (čísla nejsou názvy – slepá mapa zůstává slepá).
        from PIL import ImageFont
        try:
            pismo = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf', 26 * SS)
        except OSError:
            pismo = ImageFont.load_default()
        x0, y0 = (M + 40) * SS, (H - M - 40 - 4 * 52) * SS
        d.rounded_rectangle((x0 - 20 * SS, y0 - 20 * SS, x0 + 300 * SS, y0 + 4 * 52 * SS + 6 * SS), radius=14 * SS, fill=(255, 255, 255), outline=(190, 190, 190), width=2 * SS)
        for i, (text, vyska) in enumerate(LEGENDA):
            barva = tuple(int(c) for c in barvy_vysek(np.array([vyska], dtype=np.float32))[0])
            y = y0 + i * 52 * SS
            d.rectangle((x0, y, x0 + 60 * SS, y + 36 * SS), fill=barva, outline=(120, 120, 120), width=SS)
            d.text((x0 + 76 * SS, y + 4 * SS), text, fill=(40, 40, 40), font=pismo)

    d.rectangle((0, 0, W2 - 1, H2 - 1), outline=(255, 255, 255), width=M * SS)
    d.rectangle(((M - 10) * SS, (M - 10) * SS, (W - M + 9) * SS, (H - M + 9) * SS), outline=(190, 190, 190), width=2 * SS)
    return img.resize((W, H), Image.LANCZOS)


def main_cesko():
    print('Česko…', flush=True)
    data = ROOT / 'data'
    cz = {k: json.loads((data / f'cesko_{s}.json').read_text()) for k, s in
          (('obrys', 'obrys'), ('hranice', 'hranice_kraju'), ('reky', 'reky'), ('vody', 'vody'), ('mesta', 'mesta'))}
    countries = [(f, shape(f['geometry'])) for f in build_data.staty_geometrie()]
    folder = ROOT / 'mapy' / CESKO['folder']
    folder.mkdir(parents=True, exist_ok=True)
    dem = dem_mozaika(11.5, 48.2, 19.5, 51.4)
    for styl, soubor, druh in (('slepa', '05_slepa_mapa_v1', 'Slepá mapa'), ('obrys', '06_obrysova_mapa_v1', 'Obrysová mapa'),
                               ('vysky', '07_slepa_mapa_vyskova_v1', 'Slepá mapa s výškami')):
        img = render_cesko(cz, countries, styl, dem if styl == 'vysky' else None)
        png = folder / f"{CESKO['folder']}_{soubor}.png"
        img.save(png, dpi=(300, 300), compress_level=9)
        png_to_a4_pdf(png, png.with_name(png.stem + '_A4.pdf'), f'{druh} – Česko')
        print(f'    {png.name}: {png.stat().st_size / 1e6:.1f} MB', flush=True)


def main():
    print('Načítám data…', flush=True)
    countries = build_data.staty_geometrie()
    data = {
        'countries': [(f, shape(f['geometry'])) for f in countries],
        'lakes': [(f, shape(f['geometry'])) for f in build_data.zdroj('ne_10m_lakes')],
        'rivers': [(f, shape(f['geometry'])) for f in build_data.zdroj('ne_10m_rivers_lake_centerlines_scale_rank')],
        'capitals': json.loads((ROOT / 'data' / 'mesta.json').read_text())['features'],
        'target_ids': {r['key']: {f['properties']['ADM0_A3'] for f in countries if target(f['properties'], r['key'])}
                       for r in CFG['regions']},
    }
    keys = sys.argv[1:]
    if not keys or 'cesko' in keys:
        main_cesko()
        if keys == ['cesko']:
            return
    for region in CFG['regions']:
        if keys and region['key'] not in keys:
            continue
        folder = ROOT / 'mapy' / region['folder']
        folder.mkdir(parents=True, exist_ok=True)
        for styl in ('slepa', 'obrys'):
            img = render(region, data, styl)
            png = folder / f"{region['folder']}_{SOUBOR[styl]}.png"
            img.save(png, dpi=(300, 300), compress_level=9)
            druh = 'Slepá mapa' if styl == 'slepa' else 'Obrysová mapa'
            png_to_a4_pdf(png, png.with_name(png.stem + '_A4.pdf'), f'{druh} – {NAZEV[region["key"]]}')
            print(f'    {png.name}: {png.stat().st_size / 1e6:.1f} MB', flush=True)


if __name__ == '__main__':
    main()
