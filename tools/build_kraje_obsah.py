#!/usr/bin/env python3
"""Co v kraji najdeš → data/cesko_kraje_obsah.json (pro kartu kraje a kvíz „Ve kterém kraji to je?“).

Z hotových dat glóbu (data/cesko_kraje.json, cesko_pohori.json, cesko_reky.json, cesko_vody.json,
cesko_chranene.json – odvozená z OpenStreetMap, ODbL) spočítá, které pohoří, řeky, přehrady a rybníky,
národní parky a CHKO leží v kterém kraji: prvek patří do kraje, když v něm leží dost bodů jeho obrysu nebo čáry
(pohoří: aspoň jeden bod čáry; řeky: aspoň 8 bodů; plochy: aspoň 8 bodů a desetina obrysu).
Výstup odkazuje na prvky pořadím v souborech dat ([pořadí, jméno]) – po přestavění dat Česka
(tools/build_cesko.py) je potřeba spustit znovu:
    python3 tools/build_kraje_obsah.py
"""
import json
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


def main():
    kraje = json.loads((DATA / 'cesko_kraje.json').read_text())['features']
    vrstvy = {v: json.loads((DATA / f'cesko_{v}.json').read_text())['features'] for v in VRSTVY}
    out = {}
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
    cil = DATA / 'cesko_kraje_obsah.json'
    cil.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')))
    print(f'{cil.relative_to(ROOT)}: {cil.stat().st_size} B')


if __name__ == '__main__':
    main()
