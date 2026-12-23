#!/usr/bin/env python3
"""Průchody domy a městské hradby celého světa pro Živou planetu.

Z veřejné služby QLever (kopie celé databáze OpenStreetMap, ODbL) stáhne
cesty se značkou tunnel=building_passage a hradby (barrier=city_wall,
historic=citywalls). Zjednoduší je, spojí na sebe navazující úseky a rozdělí
do malých souborů podle polohy. Hra si při přistání stáhne jen ten nejbližší.

Použití: python3 tools/build_planeta_zdi.py [složka se staženými TSV]
Bez parametru data stáhne (asi 90 MB, minuta). Zapíše data/planeta/zdi/*.bin
a rejstřík assets/planeta/zdi-uzemi.js.
"""
import math
import os
import re
import sys
import tempfile
import urllib.parse
import urllib.request

KOREN = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CIL = os.path.join(KOREN, 'data', 'planeta', 'zdi')
REJSTRIK = os.path.join(KOREN, 'assets', 'planeta', 'zdi-uzemi.js')
SLUZBA = 'https://qlever.dev/api/osm-planet'
KROK = 3e-6        # stupně, nejvýš 33 cm
SOUBOR = 34000     # cílová velikost jednoho souboru v bajtech

PREDPONY = '''PREFIX osmkey: <https://www.openstreetmap.org/wiki/Key:>
PREFIX geo: <http://www.opengis.net/ont/geosparql#>
'''
def dotaz(vyber, klice):
    promenne = ' '.join('?' + k.replace(':', '_') for k in klice)
    volitelne = ' '.join('OPTIONAL{?w osmkey:%s ?%s}' % (k, k.replace(':', '_')) for k in klice)
    return PREDPONY + 'SELECT ?w %s ?g WHERE { %s ?w geo:hasGeometry/geo:asWKT ?g . %s }' % (promenne, vyber, volitelne)

HRADBY_KLICE = ['height', 'width', 'ruins', 'tunnel', 'layer', 'location']
DOTAZY = {
    'pruchody': dotaz('?w osmkey:tunnel "building_passage" . ?w osmkey:highway ?highway .',
                      ['width', 'height', 'maxheight', 'access', 'foot', 'indoor', 'location']).replace('?w ?width', '?w ?highway ?width', 1),
    'hradby': dotaz('?w osmkey:barrier "city_wall" .', HRADBY_KLICE + ['historic']),
    'citywalls': dotaz('?w osmkey:historic "citywalls" .', HRADBY_KLICE + ['barrier']),
}


def stahni(slozka):
    # Dotazy posíláme po jednom, víc najednou služba odmítne (429).
    for jmeno, sparql in DOTAZY.items():
        r = urllib.request.Request(SLUZBA, data=urllib.parse.urlencode({'query': sparql}).encode(), headers={
            'User-Agent': 'AtlasSvetaGlobus/1.0 (static educational website)', 'Accept': 'text/tab-separated-values'})
        with urllib.request.urlopen(r, timeout=300) as u, open(os.path.join(slozka, jmeno + '.tsv'), 'wb') as f:
            f.write(u.read())


def radky(cesta):
    with open(cesta, encoding='utf8') as f:
        hlavicka = [k.lstrip('?') for k in f.readline().rstrip('\n').split('\t')]
        for radek in f:
            pole = radek.rstrip('\n').split('\t')
            yield {k: v.split('"^^')[0].strip('"') for k, v in zip(hlavicka, pole) if v}


def prstence(wkt):
    """Čáry a plochy z WKT: ('LINESTRING', [[bod…]]) nebo ('POLYGON', [vnější, díry…])."""
    if wkt.startswith('LINESTRING'):
        return [('LINESTRING', [body(wkt[wkt.index('(') + 1:-1])])]
    if wkt.startswith(('POLYGON', 'MULTIPOLYGON')):
        return [('POLYGON', [body(p) for p in re.findall(r'\(([^()]+)\)', dil)])
                for dil in re.findall(r'\((\([^()]+\)(?:\s*,\s*\([^()]+\))*)\)', wkt)]
    return []


def body(text):
    return [tuple(map(float, b.split())) for b in text.split(',')]


def metry(p, lat):
    k = 111320 * math.cos(math.radians(lat))
    return [(x * k, y * 110574) for x, y in p]


def delka(p):
    q = metry(p, p[0][1])
    return sum(math.hypot(a[0] - b[0], a[1] - b[1]) for a, b in zip(q, q[1:]))


def zjednodus(p, mez):
    """Douglas–Peucker v metrech."""
    if len(p) < 3:
        return p
    q = metry(p, p[0][1])
    nech = {0, len(p) - 1}
    if q[0] == q[-1]:  # uzavřený prstenec nejdřív rozdělí nejvzdálenější bod
        nech.add(max(range(len(q)), key=lambda i: math.hypot(q[i][0] - q[0][0], q[i][1] - q[0][1])))
    zasobnik = sorted(nech)
    zasobnik = list(zip(zasobnik, zasobnik[1:]))
    while zasobnik:
        i, j = zasobnik.pop()
        (ax, ay), (bx, by) = q[i], q[j]
        dx, dy = bx - ax, by - ay
        d = math.hypot(dx, dy)
        nej, kde = mez, None
        for k in range(i + 1, j):
            v = abs((q[k][0] - ax) * dy - (q[k][1] - ay) * dx) / d if d > 1e-9 else math.hypot(q[k][0] - ax, q[k][1] - ay)
            if v > nej:
                nej, kde = v, k
        if kde:
            nech.add(kde)
            zasobnik += [(i, kde), (kde, j)]
    return [p[i] for i in sorted(nech)]


def cislo(text, mez):
    m = re.match(r'\s*(\d+(?:[.,]\d+)?)\s*(m|\'|ft)?\s*$', text or '')
    if not m:
        return 0
    v = float(m[1].replace(',', '.')) * (.3048 if m[2] in ("'", 'ft') else 1)
    return v if 0 < v <= mez else 0


TRIDY = {**dict.fromkeys(['footway', 'path', 'pedestrian', 'cycleway', 'corridor', 'bridleway'], 0), 'steps': 1,
         **dict.fromkeys(['service', 'living_street', 'residential', 'unclassified', 'track', 'road'], 2),
         **dict.fromkeys(['tertiary', 'secondary', 'primary', 'trunk', 'tertiary_link', 'secondary_link', 'primary_link', 'busway'], 3)}


def pruchody(cesta):
    useky = []
    for e in radky(cesta):
        if e.get('highway') not in TRIDY or e.get('indoor') == 'yes' or e.get('location') == 'underground':
            continue
        soukrome = e.get('access') in ('private', 'no') and e.get('foot') not in ('yes', 'permissive', 'designated')
        for druh, p in prstence(e['g']):
            if druh == 'LINESTRING' and len(p[0]) > 1 and .8 < delka(p[0]) < 260:
                useky.append({'t': TRIDY[e['highway']], 's': soukrome, 'w': cislo(e.get('width'), 20),
                              'h': cislo(e.get('maxheight'), 25) or cislo(e.get('height'), 25), 'p': p[0]})
    # Jeden průchod bývá v mapě rozdělený dveřmi nebo změnou povrchu.
    konce = {}
    for i, u in enumerate(useky):
        for k in (u['p'][0], u['p'][-1]):
            konce.setdefault(k, []).append(i)
    hotovo, spojene = set(), []
    for i, u in enumerate(useky):
        if i in hotovo:
            continue
        hotovo.add(i)
        p, casti = list(u['p']), [u]
        for _ in range(2):
            while len(p) < 60:
                spolecne = [j for j in konce.get(p[-1], []) if j not in hotovo]
                if len(konce.get(p[-1], [])) != 2 or len(spolecne) != 1:
                    break
                d = useky[spolecne[0]]
                if (d['t'] > 1) != (u['t'] > 1) or d['s'] != u['s']:
                    break
                q = d['p'] if d['p'][0] == p[-1] else d['p'][::-1]
                (ax, ay), (bx, by), (cx, cy) = metry([p[-2], p[-1], q[1]], p[-1][1])
                if (bx - ax) * (cx - bx) + (by - ay) * (cy - by) < .5 * math.hypot(bx - ax, by - ay) * math.hypot(cx - bx, cy - by):
                    break
                p += q[1:]
                casti.append(d)
                hotovo.add(spolecne[0])
            p.reverse()
        sirky, vysky = [c['w'] for c in casti if c['w']], [c['h'] for c in casti if c['h']]
        if delka(p) > 1.2:
            spojene.append({'t': max(c['t'] for c in casti) if u['t'] > 1 else u['t'], 's': u['s'], 'w': min(sirky, default=0),
                            'h': min(vysky, default=0), 'p': zjednodus(p, .22)})
    return spojene


def hradby(cesty):
    videno, vysledek = set(), []
    for cesta, znacka in cesty:
        for e in radky(cesta):
            e = {**znacka, **e}
            if e['w'] in videno or e.get('tunnel', 'no') != 'no' or e.get('location') == 'underground' or \
                    e.get('barrier') not in (None, 'city_wall', 'wall', 'retaining_wall') or (cislo(e.get('layer'), 9) == 0 and e.get('layer', '0').startswith('-')):
                continue
            videno.add(e['w'])
            spolecne = {'z': e.get('ruins') not in (None, 'no', 'wall', 'castle') or e.get('historic') == 'ruins',
                        'o': e.get('barrier') == 'retaining_wall', 'm': e.get('historic') in ('citywalls', 'castle_wall', 'castle', 'fort'),
                        'v': cislo(e.get('height'), 40), 'w': cislo(e.get('width'), 14)}
            for druh, casti in prstence(e['g']):
                if druh == 'POLYGON':
                    q = [metry(r, casti[0][0][1]) for r in casti]
                    plocha = [abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(r, r[1:]))) / 2 for r in q]
                    obvod = sum(math.hypot(a[0] - b[0], a[1] - b[1]) for r in q for a, b in zip(r, r[1:]))
                    m2 = plocha[0] - sum(plocha[1:])
                    if m2 < 2 or obvod < 8:
                        continue
                    if m2 / (obvod / 2) > 9:       # čára uzavřená kolem města, ne půdorys zdi
                        druh = 'LINESTRING'
                    else:
                        vysledek.append({**spolecne, 'a': True, 'p': [zjednodus(r, .3) for r in casti]})
                        continue
                for cara in casti:
                    usek, od = [cara[0]], 0
                    for a, b in zip(cara, cara[1:]):
                        usek.append(b)
                        od += delka([a, b])
                        if od > 900:
                            vysledek.append({**spolecne, 'a': False, 'p': [zjednodus(usek, .35)]})
                            usek, od = [b], 0
                    if len(usek) > 1 and delka(usek) > 1.5:
                        vysledek.append({**spolecne, 'a': False, 'p': [zjednodus(usek, .35)]})
    return vysledek


def var(ven, v):
    while v > 127:
        ven.append(v & 127 | 128)
        v >>= 7
    ven.append(v)


def lom(ven, p, zaklad):
    x, y = zaklad
    for lon, lat in p:
        u, v = round(lon / KROK), round(lat / KROK)
        for d in (u - x, v - y):
            var(ven, d * 2 if d >= 0 else -d * 2 - 1)
        x, y = u, v
    return round(p[0][0] / KROK), round(p[0][1] / KROK)


def zapis(prvky):
    """Pořadí: hlavička, průchody, hradby. První bod se počítá od předchozího prvku."""
    pr, hr = [e for e in prvky if 't' in e], [e for e in prvky if 't' not in e]
    ven, zaklad = bytearray(b'Z1'), (round(prvky[0]['bod'][0] / KROK), round(prvky[0]['bod'][1] / KROK))
    for v in zaklad:
        ven += v.to_bytes(4, 'little', signed=True)
    var(ven, len(pr))
    var(ven, len(hr))
    for e in pr:
        n = len(e['p']) - 2
        ven.append(e['t'] | e['s'] << 2 | bool(e['w']) << 3 | bool(e['h']) << 4 | min(n, 7) << 5)
        if n >= 7:
            var(ven, n)
        for k in 'wh':
            if e[k]:
                ven.append(min(255, max(1, round(e[k] * 10))))
        zaklad = lom(ven, e['p'], zaklad)
    for e in hr:
        ven.append(e['a'] | e['z'] << 1 | e['m'] << 2 | bool(e['w']) << 3 | bool(e['v']) << 4 | e['o'] << 5)
        if e['w']:
            ven.append(min(255, max(1, round(e['w'] * 10))))
        if e['v']:
            ven.append(min(255, max(1, round(e['v'] * 5))))
        if e['a']:
            var(ven, len(e['p']))
        for r in e['p']:
            q = r[:-1] if e['a'] else r
            var(ven, len(q))
            zaklad = lom(ven, q, zaklad)
    return bytes(ven)


def morton(e):
    x, y = int((e['bod'][0] + 180) / 360 * 65535 * 16), int((e['bod'][1] + 90) / 180 * 65535 * 16)
    return sum((x >> i & 1) << 2 * i | (y >> i & 1) << 2 * i + 1 for i in range(20))


def rozdel(prvky):
    data = zapis(sorted(prvky, key=morton)) if len(prvky) < 9000 else b' ' * SOUBOR * 9
    if len(data) <= SOUBOR or len(prvky) < 2:
        yield prvky, data
        return
    rozpeti = [max(e['bod'][i] for e in prvky) - min(e['bod'][i] for e in prvky) for i in (0, 1)]
    osa = 0 if rozpeti[0] * math.cos(math.radians(prvky[0]['bod'][1])) > rozpeti[1] else 1
    prvky.sort(key=lambda e: e['bod'][osa])
    pul = len(prvky) // 2
    yield from rozdel(prvky[:pul])
    yield from rozdel(prvky[pul:])


def main():
    slozka = sys.argv[1] if len(sys.argv) > 1 else tempfile.mkdtemp(prefix='zdi-')
    if len(sys.argv) < 2:
        stahni(slozka)
    pr = pruchody(os.path.join(slozka, 'pruchody.tsv'))
    hr = hradby([(os.path.join(slozka, 'hradby.tsv'), {'barrier': 'city_wall'}),
                 (os.path.join(slozka, 'citywalls.tsv'), {'historic': 'citywalls'})])
    for e in pr:
        e['bod'] = e['p'][0]
    for e in hr:
        e['bod'] = e['p'][0][0]
    if len(pr) < 250000 or len(hr) < 40000:
        sys.exit('Podezřele málo dat: %d průchodů, %d hradeb. Soubory zůstávají beze změny.' % (len(pr), len(hr)))
    os.makedirs(CIL, exist_ok=True)
    for f in os.listdir(CIL):
        if re.fullmatch(r'\d+\.bin', f):
            os.remove(os.path.join(CIL, f))
    meze, celkem = [], 0
    for i, (prvky, data) in enumerate(rozdel(pr + hr)):
        with open(os.path.join(CIL, '%d.bin' % i), 'wb') as f:
            f.write(data)
        celkem += len(data)
        vse = [b for e in prvky for r in ([e['p']] if 't' in e else e['p']) for b in r]
        meze.append([math.floor(min(b[0] for b in vse) * 100), math.floor(min(b[1] for b in vse) * 100),
                     math.ceil(max(b[0] for b in vse) * 100), math.ceil(max(b[1] for b in vse) * 100)])
    with open(REJSTRIK, 'w', encoding='utf8') as f:
        f.write('// Vytvořil tools/build_planeta_zdi.py. Rozsah souborů data/planeta/zdi/N.bin v setinách stupně:\n'
                '// západ, jih, východ, sever. © přispěvatelé OpenStreetMap, ODbL.\nexport const uzemi=[\n')
        for i in range(0, len(meze), 6):
            f.write('  ' + ','.join('[%d,%d,%d,%d]' % tuple(m) for m in meze[i:i + 6]) + ',\n')
        f.write('];\n')
    print('průchodů %d, hradeb %d, souborů %d, celkem %.2f MB' % (len(pr), len(hr), len(meze), celkem / 1e6))


if __name__ == '__main__':
    main()
