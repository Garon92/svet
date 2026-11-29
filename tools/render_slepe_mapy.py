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
         'south_america': 'Jižní Amerika', 'oceania': 'Austrálie a Oceánie', 'world': 'Celý svět'}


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
