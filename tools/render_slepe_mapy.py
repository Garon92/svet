#!/usr/bin/env python3
"""Slepé a obrysové mapy k tisku – 7 oblastí a Česko, přesně na stránku A4 (300 DPI).

Mapa je přes celou stránku až ke krajům papíru (moře, okolní státy). Podstatná část – státy oblasti,
u Česka celé Česko – se zvětší co nejvíc: od kraje papíru zůstane jen OKRAJ (6 mm), kam běžné
tiskárny ještě dotisknou. Podle tvaru oblasti se vybere A4 na šířku, nebo na výšku.

Zobrazení (projekce) jsou stejná jako u tištěných map atlasu (cartography_config.json) a jejich výřez
určuje, kam až oblast sahá (u Evropy třeba jen evropská část Ruska). Malé ostrovy bez hlavního města
a pár odlehlých území (VYNECHAT) výřez neurčují, aby se kvůli nim celá mapa nezmenšila.

Výstup pro každou oblast (složka mapy/<oblast>/):
  *_05_slepa_mapa_v2.png      státy, řeky, jezera a tečky hlavních měst, bez názvů
  *_05_slepa_mapa_v2_A4.pdf   totéž jako PDF – obrázek přes celou stránku A4
  *_06_obrysova_mapa_v2.png   jen obrysy států a pobřeží – k vybarvení
  *_06_obrysova_mapa_v2_A4.pdf
U Česka jsou místo států kraje a navíc *_07_slepa_mapa_vyskova_v2 (barvy podle nadmořské výšky).
PDF má v dolním rohu drobně krátkou adresu stránky Mapy k tisku (ADRESA), v PNG není.

Data: Natural Earth 1 : 10 mil. (public domain), Česko z OpenStreetMap (data/cesko_*.json).
Krym je jako v celém atlasu součástí Ukrajiny.
Spuštění:  python3 tools/render_slepe_mapy.py [cesko europe africa ...]   (--meze jen vypíše výřezy)
"""
import json
import math
import re
import struct
import sys
from pathlib import Path

import numpy as np
from affine import Affine
from PIL import Image, ImageDraw
from pyproj import Transformer
from rasterio.features import rasterize
from scipy.ndimage import binary_erosion
from shapely.geometry import shape, box, Point, Polygon, MultiPolygon, mapping

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_data  # noqa: E402  (stejná geometrie států včetně úpravy Krymu)

ROOT = Path(__file__).resolve().parent.parent
TOOLS = ROOT / 'tools'
CFG = json.loads((TOOLS / 'cartography_config.json').read_text())
DPI = 300
A4 = (3508, 2480)                  # A4 na šířku (297 × 210 mm) při 300 DPI
OKRAJ = round(6 / 25.4 * DPI)      # 71 px = 6 mm: blíž ke kraji papíru podstatná část mapy nesahá
SS = 2                             # vykreslení ve 2× rozlišení a zmenšení = vyhlazené hrany
MAX_ANGLE = 150                    # body dál než 150° od středu zobrazení jsou na odvrácené straně
VERZE = 2
ADRESA = 'garon.cz/mapy'           # krátká adresa stránky Mapy k tisku, vede na garon92.github.io/svet/mapy/
ADRESA_PT = 6.5                    # výška písma v bodech (asi 2 mm); šířka textu v Helvetice je 6,56násobek
MIN_PLOCHA = 2500e6                # m²: menší ostrov výřez neurčuje (Azory, Kanárské ostrovy…), leda je na něm hlavní město
VYNECHAT = {
    # Odlehlá území, kvůli kterým by se celá mapa zbytečně zmenšila: (z. délka od, z. šířka od, z. délka do, z. šířka do).
    'north_america': [(-179.99, 15, -150, 30)],    # Havajské ostrovy
    'south_america': [(-93, -2.5, -88, 2.5)],       # Galapágy
}

STYLY = {
    'slepa': {
        'paper': (255, 255, 255), 'ocean': (214, 236, 248), 'land': (255, 255, 255),
        'context': (232, 232, 230), 'lake': (214, 236, 248), 'lake_line': (90, 150, 196),
        'river': (60, 140, 200), 'border': (70, 70, 70), 'border_ctx': (165, 165, 165),
        'coast': (40, 98, 145), 'grid': (150, 190, 214),
        'capital': True, 'rivers': True, 'lakes_max_world': 5, 'lakes_max': 7,
    },
    'obrys': {
        'paper': (255, 255, 255), 'ocean': (243, 248, 251), 'land': (255, 255, 255),
        'context': (236, 236, 236), 'lake': (243, 248, 251), 'lake_line': (40, 40, 40),
        'river': None, 'border': (30, 30, 30), 'border_ctx': (150, 150, 150),
        'coast': (20, 20, 20), 'grid': (205, 205, 205),
        'capital': False, 'rivers': False, 'lakes_max_world': 2, 'lakes_max': 3,
    },
}
SOUBOR = {'slepa': f'05_slepa_mapa_v{VERZE}', 'obrys': f'06_obrysova_mapa_v{VERZE}'}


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
    """Zobrazení oblasti na stránku A4. `meze` = podstatná část v metrech zobrazení (xmin, xmax, ymin, ymax):
    vejde se celá a od kraje papíru zůstane OKRAJ, zbytek stránky vyplní okolí. Stránka je na výšku,
    jen když se na ni mapa vejde výrazně větší než na šířku."""

    def __init__(self, region, meze=None):
        self.key = region['key']
        self.tr = Transformer.from_crs('EPSG:4326', region['proj'], always_xy=True)
        self.lon0, self.lat0 = region['longitude'], region['latitude']
        self.azimuthal = 'laea' in region['proj']
        xmin, xmax, ymin, ymax = meze or region['extent']
        sirka, vyska = xmax - xmin, ymax - ymin

        def meritko(w, h):
            return min((w - 2 * OKRAJ) / sirka, (h - 2 * OKRAJ) / vyska)
        self.na_vysku = meritko(A4[1], A4[0]) > 1.03 * meritko(*A4)
        self.W, self.H = (A4[1], A4[0]) if self.na_vysku else A4
        self.W2, self.H2 = self.W * SS, self.H * SS
        self.scale = meritko(self.W, self.H) * SS
        self.cx, self.cy = (xmin + xmax) / 2, (ymin + ymax) / 2

    def metry(self, coords):
        """lon/lat (N×2) -> souřadnice zobrazení v metrech + maska bodů na přivrácené straně Země."""
        c = np.asarray(coords, dtype=float)[:, :2]
        x, y = self.tr.transform(c[:, 0], c[:, 1])
        x, y = np.asarray(x, dtype=float), np.asarray(y, dtype=float)
        ok = np.isfinite(x) & np.isfinite(y)
        if self.azimuthal:
            la1, la2 = math.radians(self.lat0), np.radians(c[:, 1])
            dl = np.radians(c[:, 0] - self.lon0)
            cosd = math.sin(la1) * np.sin(la2) + math.cos(la1) * np.cos(la2) * np.cos(dl)
            ok &= cosd > math.cos(math.radians(MAX_ANGLE))
        return x, y, ok

    def __call__(self, coords):
        """lon/lat (N×2) -> pixely ve 2× plátně + maska platných bodů."""
        x, y, ok = self.metry(coords)
        px = self.W2 / 2 + (x - self.cx) * self.scale
        py = self.H2 / 2 - (y - self.cy) * self.scale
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


def on_canvas(pts, proj, pad=0):
    return not (pts[:, 0].max() < -pad or pts[:, 0].min() > proj.W2 + pad or
                pts[:, 1].max() < -pad or pts[:, 1].min() > proj.H2 + pad)


def line_runs(coords, proj):
    """Úseky čáry v pixelech, rozdělené na švech zobrazení a na odvrácené straně."""
    pts, ok = proj(coords)
    if len(pts) < 2:
        return
    seg_ok = (ok[1:] & ok[:-1] & (np.abs(np.diff(pts[:, 0])) < proj.W2 / 3) &
              (np.abs(np.diff(pts[:, 1])) < proj.H2 / 3))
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
        if on_canvas(run, proj, 50):
            yield [tuple(p) for p in run]
        i = j


def rings(geom):
    for poly in polygon_parts(geom):
        yield np.asarray(poly.exterior.coords)
        for r in poly.interiors:
            yield np.asarray(r.coords)


def mask_from(polys, proj):
    shapes = [(mapping(p), 255) for p in polys if p is not None and not p.is_empty]
    if not shapes:
        return np.zeros((proj.H2, proj.W2), dtype=bool)
    return rasterize(shapes, out_shape=(proj.H2, proj.W2), transform=Affine.identity(), fill=0, dtype='uint8') > 0


def graticule(step):
    lines = []
    for lo in range(-180, 181, step):
        lines.append(np.array([(lo, la) for la in np.linspace(-89.5, 89.5, 720)]))
    for la in range(-80, 81, step):
        lines.append(np.array([(lo, la) for lo in np.linspace(-180, 180, 1441)]))
    return lines


def okraj_sveta():
    """Obrys celého světa (lon/lat) – v zobrazení Equal Earth je to „ovál“ mapy světa."""
    return np.array([(-180, a) for a in np.linspace(-90, 90, 721)] + [(a, 90) for a in np.linspace(-180, 180, 721)] +
                    [(180, a) for a in np.linspace(90, -90, 721)] + [(a, -90) for a in np.linspace(180, -180, 721)])


def podstatne_meze(region, data):
    """Kam až sahá podstatná část oblasti (metry zobrazení): státy oblasti uvnitř výřezu tištěné mapy atlasu,
    bez malých ostrovů (pokud na nich není hlavní město) a bez odlehlých území z VYNECHAT."""
    key = region['key']
    proj = Projekce(region)
    if key == 'world':
        x, y, _ = proj.metry(okraj_sveta())
        return x.min(), x.max(), y.min(), y.max()
    xmin, xmax, ymin, ymax = region['extent']
    vyrez = box(xmin, ymin, xmax, ymax)
    vynech = [box(*b) for b in VYNECHAT.get(key, [])]
    mesta = [Point(f['geometry']['coordinates']) for f in data['capitals']
             if f['properties']['typ'] == 'hl' and f['properties']['id'] in data['target_ids'][key]]
    mesta = [m for m in mesta if not any(v.contains(m) for v in vynech)]
    meze = []
    for f, g in data['countries']:
        if not target(f['properties'], key):
            continue
        for part in polygon_parts(g):
            if any(v.intersects(part) for v in vynech):
                continue
            x, y, ok = proj.metry(part.exterior.coords)
            if not ok.all():
                continue
            pp = Polygon(np.stack([x, y], axis=1))
            if not pp.is_valid:
                pp = pp.buffer(0)
            # Zobrazení jsou plochojevná, takže plocha v metrech je skutečná plocha.
            if pp.area < MIN_PLOCHA and not any(part.contains(m) for m in mesta):
                continue
            cast = pp.intersection(vyrez)
            if not cast.is_empty:
                meze.append(cast.bounds)
    for m in mesta:
        x, y, ok = proj.metry([m.coords[0]])
        if ok[0] and vyrez.contains(Point(x[0], y[0])):
            meze.append((x[0], y[0], x[0], y[0]))
    b = np.array(meze)
    return b[:, 0].min(), b[:, 2].max(), b[:, 1].min(), b[:, 3].max()


def render(region, data, styl):
    s = STYLY[styl]
    key = region['key']
    proj = Projekce(region, data['meze'][key])
    W2, H2 = proj.W2, proj.H2
    world = key == 'world'
    print(f'  {region["folder"]} – {styl} ({"na výšku" if proj.na_vysku else "na šířku"})', flush=True)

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

    m_t, m_c, m_l = mask_from(tpolys, proj), mask_from(cpolys, proj), mask_from(lpolys, proj)
    m_c &= ~m_t
    rgb = np.empty((H2, W2, 3), dtype=np.uint8)
    rgb[:] = s['ocean']
    rgb[m_c] = s['context']
    rgb[m_t] = s['land']
    land = m_t | m_c
    rgb[m_l & land] = s['lake']
    if world:
        outline, _ = proj(okraj_sveta())
        globe = mask_from([Polygon(outline)], proj)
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
            if on_canvas(r, proj):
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
            if not (r_out < x < W2 - r_out and r_out < y < H2 - r_out):
                continue
            d.ellipse((x - r_out, y - r_out, x + r_out, y + r_out), fill=(255, 255, 255), outline=(25, 25, 25),
                      width=3 if world else 3 * SS)

    if world:
        d.line([tuple(q) for q in outline] + [tuple(outline[0])], fill=(120, 150, 170) if styl == 'slepa'
               else (60, 60, 60), width=3, joint='curve')

    # Žádný bílý okraj ani rámeček – mapa jde až ke krajům papíru.
    return img.resize((proj.W, proj.H), Image.LANCZOS)


# --------------------------------------------------------------------------- PDF A4
def roh_adresy(png_path: Path):
    """Levý dolní roh adresy v bodech: OKRAJ od kraje papíru, vpravo dole; když je tam pobřeží nebo hranice, vlevo dole."""
    na_px = DPI / 72
    sirka, vyska = round(6.56 * ADRESA_PT * na_px), round(ADRESA_PT * na_px)
    a = np.asarray(Image.open(png_path).convert('L'), dtype=float)
    dole = a[a.shape[0] - OKRAJ - vyska:a.shape[0] - OKRAJ]
    vpravo, vlevo = a.shape[1] - OKRAJ - sirka, OKRAJ
    neklid = {x: dole[:, x:x + sirka].std() for x in (vpravo, vlevo)}
    x = vlevo if neklid[vpravo] > neklid[vlevo] + 4 else vpravo
    return x / na_px, OKRAJ / na_px


def png_do_pdf(png_path: Path, pdf_path: Path, title: str):
    """Vloží PNG beze ztráty (bez překódování) přes celou stránku A4 – na šířku nebo na výšku podle obrázku –
    a do rohu napíše drobně ADRESU, v prohlížeči PDF na ni jde klepnout."""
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
    pw, ph = (841.89, 595.28) if w > h else (595.28, 841.89)      # A4 v bodech

    def esc(t):
        return t.replace('\\', '\\\\').replace('(', '\\(').replace(')', '\\)')
    ax, ay = roh_adresy(png_path)
    content = (f'q {pw} 0 0 {ph} 0 0 cm /Im0 Do Q\n'
               f'BT /F1 {ADRESA_PT} Tf 0.42 g {ax:.2f} {ay + 0.21 * ADRESA_PT:.2f} Td ({esc(ADRESA)}) Tj ET').encode()
    title_hex = 'FEFF' + title.encode('utf-16-be').hex().upper()
    objs = [
        b'<< /Type /Catalog /Pages 2 0 R >>',
        b'<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
        f'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 {pw} {ph}] '
        f'/Resources << /XObject << /Im0 4 0 R >> /Font << /F1 6 0 R >> >> /Contents 5 0 R /Annots [7 0 R] >>'.encode(),
        (f'<< /Type /XObject /Subtype /Image /Width {w} /Height {h} /ColorSpace /DeviceRGB '
         f'/BitsPerComponent 8 /Filter /FlateDecode /DecodeParms << /Predictor 15 /Colors 3 '
         f'/BitsPerComponent 8 /Columns {w} >> /Length {len(img)} >>').encode() + b'\nstream\n' + img + b'\nendstream',
        f'<< /Length {len(content)} >>'.encode() + b'\nstream\n' + content + b'\nendstream',
        b'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
        (f'<< /Type /Annot /Subtype /Link /Border [0 0 0] '
         f'/Rect [{ax - 3:.2f} {ay - 3:.2f} {ax + 6.56 * ADRESA_PT + 3:.2f} {ay + ADRESA_PT + 3:.2f}] '
         f'/A << /S /URI /URI (https://{esc(ADRESA)}) >> >>').encode(),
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


def uloz(img, folder: Path, soubor: str, titul: str):
    """PNG s 300 DPI + PDF na A4; staré verze téže mapy (_v1…) smaže i s náhledy."""
    png = folder / f'{folder.name}_{soubor}.png'
    img.save(png, dpi=(DPI, DPI), compress_level=9)
    png_do_pdf(png, png.with_name(png.stem + '_A4.pdf'), titul)
    zaklad = png.stem.rsplit('_v', 1)[0]
    vzor = re.compile(rf'^{re.escape(zaklad)}_v(\d+)(\.png|_A4\.pdf|_m\.jpg|_v\.jpg)$')
    for stary in list(folder.iterdir()) + list((ROOT / 'mapy' / 'nahledy').iterdir()):
        m = vzor.match(stary.name)
        if m and int(m[1]) != VERZE:
            stary.unlink()
    print(f'    {png.name}: {img.size[0]} × {img.size[1]} px, {png.stat().st_size / 1e6:.1f} MB', flush=True)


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
LEGENDA_W, LEGENDA_H = 320, len(LEGENDA) * 52 + 26      # rámeček legendy v pixelech výstupu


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


def vyskopis(proj, mozaika, ox, oy, svet):
    """Nadmořská výška pro každý pixel výstupu (bilineárně z mozaiky)."""
    w, h = proj.W, proj.H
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


def roh_legendy(maska, proj):
    """Levý horní roh legendy (pixely výstupu): roh stránky, kde legenda nejméně zakryje Česko (přednost má vlevo dole)."""
    w, h = LEGENDA_W, LEGENDA_H
    rohy = [(OKRAJ, proj.H - OKRAJ - h), (proj.W - OKRAJ - w, proj.H - OKRAJ - h), (OKRAJ, OKRAJ), (proj.W - OKRAJ - w, OKRAJ)]

    def prekryv(roh):
        x, y = roh
        return int(maska[y * SS:(y + h) * SS, x * SS:(x + w) * SS].sum())
    return min(rohy, key=prekryv)


def render_cesko(cz, countries, styl, dem=None):
    """Tři mapy Česka: slepá (kraje, řeky, krajská města), obrysová (kraje k vybarvení)
    a slepá s výškopisem (barvy podle nadmořské výšky, řeky, nádrže)."""
    cesko = shape(cz['obrys']['features'][0]['geometry'])
    x, y, _ = Projekce(CESKO).metry(np.concatenate([np.asarray(r) for r in rings(cesko)]))
    proj = Projekce(CESKO, (x.min(), x.max(), y.min(), y.max()))
    W2, H2 = proj.W2, proj.H2
    print(f'  08_Cesko – {styl} ({"na výšku" if proj.na_vysku else "na šířku"})', flush=True)
    m_cz = mask_from([pp for part in polygon_parts(cesko) if (pp := project_polygon(part, proj)) is not None], proj)
    rgb = np.empty((H2, W2, 3), dtype=np.uint8)
    rgb[:] = (234, 234, 231) if styl != 'obrys' else (240, 240, 240)
    if styl == 'vysky':
        mozaika, ox, oy, svet = dem
        v = vyskopis(proj, mozaika, ox, oy, svet)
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
        # Legenda výšek (čísla nejsou názvy – slepá mapa zůstává slepá) v rohu, kde nezakryje Česko.
        from PIL import ImageFont
        try:
            pismo = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf', 26 * SS)
        except OSError:
            pismo = ImageFont.load_default()
        lx, ly = roh_legendy(m_cz, proj)
        x0, y0 = (lx + 20) * SS, (ly + 20) * SS
        d.rounded_rectangle((lx * SS, ly * SS, (lx + LEGENDA_W) * SS, (ly + LEGENDA_H) * SS), radius=14 * SS,
                            fill=(255, 255, 255), outline=(190, 190, 190), width=2 * SS)
        for i, (text, vyska) in enumerate(LEGENDA):
            barva = tuple(int(c) for c in barvy_vysek(np.array([vyska], dtype=np.float32))[0])
            y = y0 + i * 52 * SS
            d.rectangle((x0, y, x0 + 60 * SS, y + 36 * SS), fill=barva, outline=(120, 120, 120), width=SS)
            d.text((x0 + 76 * SS, y + 4 * SS), text, fill=(40, 40, 40), font=pismo)

    return img.resize((proj.W, proj.H), Image.LANCZOS)


def main_cesko():
    print('Česko…', flush=True)
    data = ROOT / 'data'
    cz = {k: json.loads((data / f'cesko_{s}.json').read_text()) for k, s in
          (('obrys', 'obrys'), ('hranice', 'hranice_kraju'), ('reky', 'reky'), ('vody', 'vody'), ('mesta', 'mesta'))}
    countries = [(f, shape(f['geometry'])) for f in build_data.staty_geometrie()]
    folder = ROOT / 'mapy' / CESKO['folder']
    folder.mkdir(parents=True, exist_ok=True)
    dem = dem_mozaika(11.5, 48.2, 19.5, 51.4)
    for styl, soubor, druh in (('slepa', '05_slepa_mapa', 'Slepá mapa'), ('obrys', '06_obrysova_mapa', 'Obrysová mapa'),
                               ('vysky', '07_slepa_mapa_vyskova', 'Slepá mapa s výškami')):
        img = render_cesko(cz, countries, styl, dem if styl == 'vysky' else None)
        uloz(img, folder, f'{soubor}_v{VERZE}', f'{druh} – Česko')


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    jen_meze = '--meze' in sys.argv
    if (not args or 'cesko' in args) and not jen_meze:
        main_cesko()
        if args == ['cesko']:
            return
    print('Načítám data…', flush=True)
    countries = build_data.staty_geometrie()
    data = {
        'countries': [(f, shape(f['geometry'])) for f in countries],
        'capitals': json.loads((ROOT / 'data' / 'mesta.json').read_text())['features'],
        'target_ids': {r['key']: {f['properties']['ADM0_A3'] for f in countries if target(f['properties'], r['key'])}
                       for r in CFG['regions']},
    }
    regiony = [r for r in CFG['regions'] if not args or r['key'] in args]
    data['meze'] = {r['key']: podstatne_meze(r, data) for r in regiony}
    for r in regiony:
        x0, x1, y0, y1 = data['meze'][r['key']]
        p = Projekce(r, data['meze'][r['key']])
        puvodni = Projekce(r)
        print(f'  {r["folder"]}: {(x1 - x0) / 1000:.0f} × {(y1 - y0) / 1000:.0f} km, '
              f'{"na výšku" if p.na_vysku else "na šířku"}, zvětšení oproti výřezu atlasu {p.scale / puvodni.scale:.2f}×')
    if jen_meze:
        return
    data['lakes'] = [(f, shape(f['geometry'])) for f in build_data.zdroj('ne_10m_lakes')]
    data['rivers'] = [(f, shape(f['geometry'])) for f in build_data.zdroj('ne_10m_rivers_lake_centerlines_scale_rank')]
    for region in regiony:
        folder = ROOT / 'mapy' / region['folder']
        folder.mkdir(parents=True, exist_ok=True)
        for styl in ('slepa', 'obrys'):
            img = render(region, data, styl)
            druh = 'Slepá mapa' if styl == 'slepa' else 'Obrysová mapa'
            uloz(img, folder, SOUBOR[styl], f'{druh} – {NAZEV[region["key"]]}')


if __name__ == '__main__':
    main()
