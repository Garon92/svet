#!/usr/bin/env python3
"""Co v kraji najdeš → data/cesko_kraje_obsah.json (pro kartu kraje a kvíz „Ve kterém kraji to je?“).

Z hotových dat glóbu (data/cesko_kraje.json, cesko_pohori.json, cesko_reky.json, cesko_vody.json,
cesko_chranene.json – odvozená z OpenStreetMap, ODbL) spočítá, které pohoří, řeky, přehrady a rybníky,
národní parky a CHKO leží v kterém kraji: prvek patří do kraje, když v něm leží dost bodů jeho obrysu nebo čáry
(pohoří: aspoň jeden bod čáry; řeky: aspoň 8 bodů; plochy: aspoň 8 bodů a desetina obrysu).
Navíc pro každou řeku (klíč „_reky“, podle rid): kterými kraji teče a kterými městy (do 1,3 km od středu města).
Výstup odkazuje na prvky pořadím v souborech dat ([pořadí, jméno]) – po přestavění dat Česka
(tools/build_cesko.py) je potřeba spustit znovu:
    python3 tools/build_kraje_obsah.py
"""
import json
import math
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / 'data'
VRSTVY = {
    'pohori': lambda n, podil: n >= 1,
    'reky': lambda n, podil: n >= 8,
    'vody': lambda n, podil: n >= 8 and podil >= 0.1,
    'chranene': lambda n, podil: n >= 8 and podil >= 0.1,
}
NEJVIC = {'reky': 6, 'vody': 5}


def polygony(g):
    return [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']


def body(c):
    if isinstance(c[0], (int, float)):
        return [c]
    out = []
    for x in c:
        out += body(x)
    return out


def uvnitr(polys, x, y):
    for poly in polys:
        u = False
        for ring in poly:
            j = len(ring) - 1
            for i in range(len(ring)):
                xi, yi = ring[i][0], ring[i][1]
                xj, yj = ring[j][0], ring[j][1]
                if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
                    u = not u
                j = i
        if u:
            return True
    return False


def od_usecky(p, a, b):
    """Vzdálenost bodu od úsečky v km (na malém území stačí rovinné přiblížení – stejně jako v glóbu)."""
    k = math.cos(math.radians(p[1]))
    ax, ay, bx, by = (a[0] - p[0]) * k, a[1] - p[1], (b[0] - p[0]) * k, b[1] - p[1]
    dx, dy = bx - ax, by - ay
    t = max(0, min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy))) if dx or dy else 0
    return math.hypot(ax + t * dx, ay + t * dy) * 111.2


def main():
    kraje = json.loads((DATA / 'cesko_kraje.json').read_text())['features']
    vrstvy = {v: json.loads((DATA / f'cesko_{v}.json').read_text())['features'] for v in VRSTVY}
    out = {}
    reky_kraje = defaultdict(list)
    for k in kraje:
        g = k['geometry']
        polys = polygony(g)
        b = body(g['coordinates'])
        x0, x1 = min(p[0] for p in b), max(p[0] for p in b)
        y0, y1 = min(p[1] for p in b), max(p[1] for p in b)
        obsah = {}
        for v, prah in VRSTVY.items():
            nalez = []
            videno = set()
            for i, f in enumerate(vrstvy[v]):
                bb = body(f['geometry']['coordinates'])
                n = sum(1 for x, y in bb if x0 <= x <= x1 and y0 <= y <= y1 and uvnitr(polys, x, y))
                jmeno = f['properties']['name']
                if n and prah(n, n / len(bb)) and jmeno not in videno:
                    videno.add(jmeno)
                    nalez.append((i, f['properties']))
            if v == 'reky':
                for i, _ in nalez:
                    reky_kraje[i].append(k['properties']['id'])
            if v == 'pohori':
                nalez.sort(key=lambda x: x[1].get('r') or 9)
            elif v == 'reky':
                nalez.sort(key=lambda x: (x[1].get('r') or 9, -(x[1].get('delka') or 0)))
            elif v == 'vody':
                nalez.sort(key=lambda x: -(x[1].get('rozloha') or 0))
            else:
                nalez.sort(key=lambda x: (0 if x[1].get('druh') == 'np' else 1, -(x[1].get('rozloha') or 0)))
            obsah[v] = [[i, p['name']] for i, p in nalez[:NEJVIC.get(v, 99)]]
        out[k['properties']['id']] = obsah
        print(k['properties']['id'], {v: [x[1] for x in s] for v, s in obsah.items()})
    # Řeky: kraje (pořadí jako v datech) a města do 1,3 km od středu města (od největších).
    mesta = json.loads((DATA / 'cesko_mesta.json').read_text())['features']
    reky = {}
    for i, f in enumerate(vrstvy['reky']):
        g = f['geometry']
        cary = [g['coordinates']] if g['type'] == 'LineString' else g['coordinates']
        blizko = [m['properties']['name'] for m in mesta
                  if any(od_usecky(m['geometry']['coordinates'], c[j - 1], c[j]) < 1.3 for c in cary for j in range(1, len(c)))]
        zaznam = {}
        if reky_kraje.get(i):
            zaznam['k'] = reky_kraje[i]
        if blizko:
            zaznam['m'] = blizko
        if zaznam:
            reky[str(f['properties'].get('rid', i))] = zaznam
    out['_reky'] = reky
    cil = DATA / 'cesko_kraje_obsah.json'
    cil.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')))
    print(f'{cil.relative_to(ROOT)}: {cil.stat().st_size} B')


if __name__ == '__main__':
    main()
