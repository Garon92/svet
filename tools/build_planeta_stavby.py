#!/usr/bin/env python3
"""Rok, sloh, účel a střecha známých staveb celého světa pro Živou planetu.

Mapová dlaždice zná u domu jen výšku a barvu. Muzeum, divadlo nebo radnice tak
mohly dostat průčelí úřadu nebo haly. Z veřejné služby QLever proto stáhneme
budovy, které mají v OpenStreetMap (ODbL) odkaz na Wikidata, a doplníme k nim
rok vzniku, sloh, účel, výšku a počet pater z Wikidat (CC0).
Kostely vynecháváme, ty hra pozná jinak. Památkově chráněná stavba bez roku je
skoro vždy starší, hra jí proto nedá prosklené ani panelové průčelí.

Použití: python3 tools/build_planeta_stavby.py [složka se staženými TSV]
Bez parametru data stáhne (asi 190 MB, deset minut, služba omezuje délku dotazů).
Zapíše data/planeta/stavby/*.bin a rejstřík assets/planeta/stavby-uzemi.js.
"""
import collections
import math
import os
import re
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request

KOREN = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CIL = os.path.join(KOREN, 'data', 'planeta', 'stavby')
REJSTRIK = os.path.join(KOREN, 'assets', 'planeta', 'stavby-uzemi.js')
KROK = 1e-5        # stupně, nejvýš 1,1 m
SOUBOR = 30000     # cílová velikost jednoho souboru v bajtech

PREDPONY = '''PREFIX geo: <http://www.opengis.net/ont/geosparql#>
PREFIX geof: <http://www.opengis.net/def/function/geosparql/>
PREFIX osmkey: <https://www.openstreetmap.org/wiki/Key:>
PREFIX wdt: <http://www.wikidata.org/prop/direct/>
PREFIX wd: <http://www.wikidata.org/entity/>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX p: <http://www.wikidata.org/prop/>
PREFIX psn: <http://www.wikidata.org/prop/statement/value-normalized/>
PREFIX wikibase: <http://wikiba.se/ontology#>
'''
KLICE = ['start_date', 'building:architecture', 'building:levels', 'height', 'building:material', 'building:colour',
         'roof:shape', 'roof:colour', 'roof:material', 'tourism', 'amenity', 'historic', 'railway', 'office']

# Pořadí určuje kód v souboru, stejný seznam má assets/planeta/stavby-mapa.js.
DRUHY = ['', 'museum', 'theatre', 'townhall', 'courthouse', 'palace', 'government', 'library', 'train_station', 'arts_centre',
         'university', 'school', 'hospital', 'hotel', 'bank', 'cinema', 'villa', 'office', 'commercial', 'apartments', 'house', 'industrial']
Z_WIKIDAT = {
    'museum': 'Q33506 Q207694', 'theatre': 'Q24354 Q153562 Q57660343 Q1060829', 'townhall': 'Q543654 Q25550691',
    'courthouse': 'Q1137809', 'palace': 'Q16560 Q751876', 'government': 'Q7138926', 'library': 'Q7075', 'train_station': 'Q55488',
    'arts_centre': 'Q1329623', 'university': 'Q3918', 'school': 'Q3914 Q1244442', 'hospital': 'Q16917', 'hotel': 'Q27686', 'cinema': 'Q41253',
    'villa': 'Q879050 Q3950 Q1802963', 'office': 'Q1021645', 'commercial': 'Q655686 Q216107', 'apartments': 'Q13402009 Q11755880',
    'house': 'Q3947 Q1307276 Q489357 Q5783996',
}
SLOHY = ['', 'gotika', 'romanika', 'renesance', 'baroko', 'klasicismus', 'historismus', 'secese', 'artdeco', 'moderna', 'brutalismus', 'soucasny',
         'lidovy', 'hrazdeny', 'dreveny']
VZORY = [
    ('hrazdeny', r'half.?timber|timber.?fram|fachwerk|colombage|hr.zd.n'),
    ('dreveny', r'umgebinde|\blog\b|log.?(house|cabin)|chalet|shingle|stick.?style|carpenter|rustic'),
    ('soucasny', r'postmodern|contemporary|deconstructiv|high.?tech|neo.?futur|sustainable|parametric|blobitecture|neo.?modern'),
    ('brutalismus', r'brutalis'),
    ('secese', r'art.?nouveau|jugend|secession|modernisme|catalan.?modernism|liberty|young.?poland|national.?romantic|arts.?and.?crafts'),
    ('artdeco', r'art.?deco|(?<!nachkriegs)moderne|amsterdam.?school'),
    ('moderna', r'modern_?(architecture|ist|ism)?$|modern(ist)? |functionalis|international.?style|constructivis|objectivity|neues.?bauen|bauhaus|structuralis|rationalis|mid.?century|minimalis|purism|prairie|expressionis|googie|nachkriegsmoderne'),
    ('baroko', r'second.?empire|baroque|rococo|beaux|churriguer'),
    ('klasicismus', r'classic|greek.?revival|empire|federal|georgian|palladian|regency|biedermeier|stalin|colonial|noucentisme'),
    ('renesance', r'renaissance|italianate|mannerism|plateresque|manueline|weser|elizabethan|jacobean|tudor'),
    ('romanika', r'romanesque|norman|rundbogen|byzantine|mudejar|moorish'),
    ('gotika', r'gothic|gotik|scottish.?baronial'),
    ('historismus', r'historicis|eclectic|victorian|queen.?anne|edwardian|revival|gr[uü]nderzeit|wilhelmin|russian|romanticism|brick.?style'),
    ('lidovy', r'vernacular|heimat|folk'),
]
STRECHY = ['', 'flat', 'gabled', 'hipped', 'pyramidal', 'mansard', 'gambrel', 'half-hipped', 'dome', 'onion', 'round', 'skillion']
MATERIALY = ['', 'brick', 'stone', 'plaster', 'glass', 'concrete', 'wood', 'metal']
CIRKEVNI = {'church', 'chapel', 'cathedral', 'mosque', 'temple', 'synagogue', 'shrine', 'monastery', 'convent', 'bell_tower', 'religious',
            'basilica', 'kingdom_hall', 'wayside_shrine', 'pagoda', 'stupa', 'minaret', 'presbytery', 'campanile'}
VYNECHAT = {'roof', 'ruins', 'bunker', 'tower', 'gate', 'city_gate', 'bridge', 'windmill', 'watermill', 'lighthouse', 'silo', 'storage_tank', 'stadium',
            'grandstand', 'garage', 'garages', 'shed', 'barn', 'greenhouse', 'service', 'castle', 'fort', 'wall', 'tomb', 'mausoleum', 'pavilion',
            'water_tower', 'cooling_tower', 'chimney', 'construction', 'transformer_tower', 'gatehouse', 'sports_hall', 'hangar', 'houseboat', 'ship'}


def dotazy():
    v = lambda k: '?' + k.replace(':', '_')
    vyber, volitelne = ' '.join(map(v, KLICE)), ' '.join('OPTIONAL{?o osmkey:%s %s}' % (k, v(k)) for k in KLICE)
    druhy = ' '.join('wd:' + q for q in sorted({q for s in Z_WIKIDAT.values() for q in s.split()}))
    yield 'osm-wd.tsv', 'osm-planet', 'SELECT ?o ?q ?b %s WHERE { ?o osmkey:building ?b ; osmkey:wikidata ?q . %s }' % (vyber, volitelne)
    yield 'osm-wd-stred.tsv', 'osm-planet', ('SELECT ?o (geof:centroid(?g) AS ?c) (geof:metricArea(?g) AS ?m2) WHERE '
        '{ ?o osmkey:building ?b ; osmkey:wikidata ?q ; geo:hasGeometry/geo:asWKT ?g . }')
    for soubor, podminka in (('osm-sloh.tsv', 'building:architecture ?a'), ('osm-hrazdeni.tsv', 'building:material "timber_framing"')):
        yield soubor, 'osm-planet', ('SELECT ?o ?b (geof:centroid(?g) AS ?c) (geof:metricArea(?g) AS ?m2) %s WHERE '
            '{ ?o osmkey:building ?b ; osmkey:%s ; geo:hasGeometry/geo:asWKT ?g . %s }' % (vyber, podminka, volitelne))
    yield 'wd-sloh.tsv', 'wikidata', 'SELECT ?i ?s WHERE { ?i wdt:P149 ?s . }'
    yield 'wd-rok.tsv', 'wikidata', 'SELECT ?i ?t WHERE { ?i wdt:P571 ?t ; wdt:P625 ?c ; wdt:P31 ?d . ?d wdt:P279* wd:Q41176 . }'
    yield 'wd-sloh-jmena.tsv', 'wikidata', None
    yield 'wd-druh.tsv', 'wikidata', 'SELECT ?i ?d WHERE { VALUES ?d { %s } ?i wdt:P31 ?d ; wdt:P625 ?c . }' % druhy
    # Výška bývá i ve stopách, proto bereme hodnotu převedenou na metry.
    yield 'wd-vyska.tsv', 'wikidata', ('SELECT ?i ?h ?p WHERE { ?i wdt:P625 ?c . { ?i p:P2048/psn:P2048/wikibase:quantityAmount ?h } '
        'UNION { ?i wdt:P1101 ?p } }')
    yield 'wd-pamatka.tsv', 'wikidata', 'SELECT DISTINCT ?i WHERE { ?i wdt:P1435 ?h ; wdt:P625 ?c }'


def stahni(slozka):
    # Služba dovolí třicet sekund výpočtu za minutu a deset minut za hodinu, proto čekáme.
    for soubor, sluzba, sparql in dotazy():
        cesta = os.path.join(slozka, soubor)
        if os.path.exists(cesta):
            continue
        if not sparql:
            n = collections.Counter(r['s'].rsplit('/', 1)[-1] for r in radky(os.path.join(slozka, 'wd-sloh.tsv')))
            sparql = 'SELECT ?s ?l WHERE { VALUES ?s { %s } ?s rdfs:label ?l . FILTER(LANG(?l)="en") }' % ' '.join('wd:' + q for q, _ in n.most_common(230) if q[0] == 'Q')
        r = urllib.request.Request('https://qlever.dev/api/' + sluzba, data=urllib.parse.urlencode({'query': PREDPONY + sparql}).encode(), headers={
            'User-Agent': 'AtlasSvetaGlobus/1.0 (static educational website)', 'Accept': 'text/tab-separated-values'})
        for pokus in range(12):
            try:
                with urllib.request.urlopen(r, timeout=300) as u, open(cesta + '.cast', 'wb') as f:
                    while kus := u.read(1 << 20):
                        f.write(kus)
                os.rename(cesta + '.cast', cesta)
                print(soubor, os.path.getsize(cesta) // 1000, 'kB', flush=True)
                break
            except urllib.error.HTTPError as e:
                if e.code != 429 or pokus == 11:
                    raise
                time.sleep(min(400, int(e.headers.get('Retry-After') or 60) + 5))


def radky(cesta):
    with open(cesta, encoding='utf8') as f:
        hlavicka = [k.lstrip('?') for k in f.readline().rstrip('\n').split('\t')]
        for radek in f:
            pole = radek.rstrip('\n').split('\t')
            yield {k: re.sub(r'"(\^\^.*|@[\w-]+)$', '', v).strip('"<>') for k, v in zip(hlavicka, pole) if v}


def rok(text):
    """Rok z letopočtu, století nebo rozmezí. Neurčité údaje bereme jen přibližně."""
    if not text:
        return 0
    if m := re.search(r'(?<![\d-])(1\d{3}|20[0-2]\d)(?!\d)', text):
        return int(m[1])
    if m := re.search(r'[Cc]?\s*(1\d|20|2[01]|[89])\s*(th|st|c\b|\.? ?stol)|^C(1\d|20|21)$', text):
        return int(m[1] or m[3]) * 100 - 50
    return 0


def cislo(text, nejvic):
    m = re.match(r'\s*(\d+(?:[.,]\d+)?)', text or '')
    v = float(m[1].replace(',', '.')) if m else 0
    if text and ("'" in text or 'ft' in text):
        v *= .3048
    return v if 0 < v <= nejvic else 0


JMENA = {'black': 0x222222, 'gray': 0x808080, 'grey': 0x808080, 'darkgray': 0x555555, 'darkgrey': 0x555555, 'lightgray': 0xbbbbbb, 'lightgrey': 0xbbbbbb,
         'silver': 0xc0c0c0, 'white': 0xf2f2f2, 'red': 0xa8442e, 'darkred': 0x7a2e24, 'maroon': 0x7a3a2c, 'brown': 0x7a4a34, 'saddlebrown': 0x7a4a34,
         'sienna': 0x96502f, 'orange': 0xc0683a, 'green': 0x5f8f76, 'darkgreen': 0x3f6b54, 'lightgreen': 0x8fb8a0, 'blue': 0x50688c, 'gold': 0xc8a23c}


def barva(text):
    if not text:
        return None
    if m := re.fullmatch(r'#([0-9a-fA-F]{6})', text):
        return int(m[1], 16)
    if m := re.fullmatch(r'#([0-9a-fA-F]{3})', text):
        return int(''.join(c * 2 for c in m[1]), 16)
    return JMENA.get(text.lower())


# U školy nebo knihovny uvádějí Wikidata rok založení instituce, ne domu. U muzea a divadla
# taky, jenže velké a nechráněné stavby z druhé poloviny 20. století vznikly s ním.
INSTITUCE = {'library', 'university', 'school', 'hospital', 'bank', 'government'}
S_DOMEM = {'museum', 'theatre', 'arts_centre', 'hotel', 'cinema'}
# Výška stavby s věží nic neříká o střeše pod ní.
S_VEZI = {'townhall', 'palace', 'university', 'school', 'train_station', 'courthouse', 'government', 'villa', 'library'}


def druh_osm(e):
    b, a, t, h = e.get('b', ''), e.get('amenity', ''), e.get('tourism', ''), e.get('historic', '')
    if t == 'museum' or b == 'museum':
        return 'museum'
    if a in ('theatre', 'concert_hall') or b in ('theatre', 'opera', 'opera_house', 'concert_hall'):
        return 'theatre'
    if a == 'townhall' or b in ('townhall', 'town_hall', 'city_hall'):
        return 'townhall'
    if a == 'courthouse' or b == 'courthouse':
        return 'courthouse'
    if b == 'palace' or h == 'palace':
        return 'palace'
    if b in ('government', 'parliament') or e.get('office') == 'government' or a in ('embassy', 'parliament'):
        return 'government'
    if a == 'library' or b == 'library':
        return 'library'
    if b == 'train_station' or e.get('railway') == 'station':
        return 'train_station'
    if t == 'gallery' or a in ('arts_centre', 'exhibition_centre', 'conference_centre'):
        return 'arts_centre'
    if a in ('university', 'college') or b in ('university', 'college'):
        return 'university'
    if a == 'school' or b == 'school':
        return 'school'
    if a == 'hospital' or b == 'hospital':
        return 'hospital'
    if t == 'hotel' or b == 'hotel':
        return 'hotel'
    if a == 'bank' or b == 'bank':
        return 'bank'
    if a == 'cinema' or b == 'cinema':
        return 'cinema'
    if h in ('manor', 'villa') or b in ('manor', 'villa'):
        return 'villa'
    return {'office': 'office', 'commercial': 'commercial', 'retail': 'commercial', 'apartments': 'apartments', 'residential': 'apartments',
            'dormitory': 'apartments', 'house': 'house', 'detached': 'house', 'farm': 'house', 'semidetached_house': 'house', 'terrace': 'house',
            'industrial': 'industrial', 'warehouse': 'industrial', 'factory': 'industrial'}.get(b, '')


def sloh(text):
    t = (text or '').lower()
    for jmeno, vzor in VZORY:
        if re.search(vzor, t):
            return jmeno
    return ''


def stavby(slozka):
    c = lambda f: radky(os.path.join(slozka, f))
    q = lambda v: v.rsplit('/', 1)[-1]
    jmena = {q(r['s']): sloh(r.get('l')) for r in c('wd-sloh-jmena.tsv')}
    slohy, roky, druhy, vysky, patra = {}, {}, {}, {}, {}
    for r in c('wd-sloh.tsv'):
        s = jmena.get(q(r.get('s', '')))
        if s:
            slohy.setdefault(q(r['i']), s)
    for r in c('wd-rok.tsv'):
        v = rok(r.get('t', ''))
        if v:
            i = q(r['i'])
            roky[i] = min(v, roky.get(i, 9999))
    z_druhu = {k: d for d, s in Z_WIKIDAT.items() for k in s.split()}
    for r in c('wd-druh.tsv'):
        d, i = z_druhu.get(q(r['d'])), q(r['i'])
        if d and (i not in druhy or DRUHY.index(d) < DRUHY.index(druhy[i])):
            druhy[i] = d
    for r in c('wd-vyska.tsv'):
        i = q(r['i'])
        if h := cislo(r.get('h'), 700):
            vysky[i] = h
        if p := cislo(r.get('p'), 200):
            patra[i] = p
    chranene = {q(r['i']) for r in c('wd-pamatka.tsv')}
    mista = {r['o']: (r.get('c', ''), float(r.get('m2') or 0)) for r in c('osm-wd-stred.tsv')}
    videno, pocty = set(), collections.Counter()
    for zdroj in ('osm-wd.tsv', 'osm-sloh.tsv', 'osm-hrazdeni.tsv'):
        for e in c(zdroj):
            o = e['o']
            stred, m2 = mista.get(o) or (e.get('c', ''), float(e.get('m2') or 0))
            m = re.match(r'POINT\(([-\d.]+) ([-\d.]+)\)', stred)
            b = e.get('b', '')
            if not m or m2 < 60 or m2 > 4e5 or o in videno or '/node/' in o or b in CIRKEVNI or b in VYNECHAT or e.get('amenity') == 'place_of_worship':
                continue
            if e.get('historic') in ('castle', 'ruins', 'city_gate', 'tower', 'fort', 'tomb', 'monastery', 'church', 'ship', 'archaeological_site'):
                continue
            videno.add(o)
            i = e.get('q', '')
            d = druh_osm(e)
            # Účel z Wikidat platí celé stavbě, ne bytu nebo obchodu v jejím přízemí.
            if d in ('', 'office', 'commercial') and i in druhy:
                d = druhy[i]
            z = {'lon': float(m[1]), 'lat': float(m[2]), 'm2': m2, 'druh': d, 'pamatka': i in chranene,
                 'sloh': sloh(e.get('building_architecture')) or slohy.get(i, ''),
                 'strecha': e.get('roof_shape', '').replace('hipped-and-gabled', 'hipped').replace('saltbox', 'gabled'),
                 'material': {'bricks': 'brick', 'sandstone': 'stone', 'limestone': 'stone', 'marble': 'stone', 'granite': 'stone', 'steel': 'metal',
                              'timber_framing': 'timber', 'mirror': 'glass', 'panel': 'concrete'}.get(e.get('building_material', ''), e.get('building_material', '')),
                 'krytina': barva(e.get('roof_colour')), 'patra': int(cislo(e.get('building_levels'), 160) or patra.get(i, 0)),
                 'vyska': 0 if e.get('height') or d in S_VEZI else vysky.get(i, 0)}
            z['rok'] = rok(e.get('start_date'))
            if not z['rok'] and i in roky and (z['sloh'] or d not in INSTITUCE):
                if z['sloh'] or d not in S_DOMEM or roky[i] < 1932 or roky[i] >= 1946 and not z['pamatka'] and m2 > 1500:
                    z['rok'] = roky[i]
            if z['material'] == 'timber' or 'timber' in e.get('building_material', ''):
                z['sloh'], z['material'] = 'hrazdeny', ''
            if z['sloh'] == 'baroko' and not z['strecha'] and 'empire' in e.get('building_architecture', '').lower():
                z['strecha'] = 'mansard'
            if z['strecha'] not in STRECHY:
                z['strecha'] = ''
            if z['material'] not in MATERIALY:
                z['material'] = ''
            # Samotný typ domu bez roku a slohu mapová dlaždice zná, nic nového by nepřinesl.
            if not (z['rok'] or z['sloh'] or z['pamatka'] or z['strecha'] or z['material'] or z['krytina'] is not None or 0 < DRUHY.index(d) <= 16):
                continue
            pocty.update(k for k in ('druh', 'pamatka', 'rok', 'sloh', 'strecha', 'material', 'patra', 'vyska') if z[k])
            pocty['krytina'] += z['krytina'] is not None
            yield z
    print(dict(pocty))


def var(ven, v):
    v = v * 2 if v >= 0 else -v * 2 - 1
    while v > 127:
        ven.append(v & 127 | 128)
        v >>= 7
    ven.append(v)


def zapis(prvky):
    """Hlavička S1, počet, pak stavby: rozdíl polohy, plocha, příznaky a jen vyplněné údaje."""
    ven = bytearray(b'S1') + len(prvky).to_bytes(4, 'little')
    x = y = 0
    for e in prvky:
        u, v = round(e['lon'] / KROK), round(e['lat'] / KROK)
        var(ven, u - x)
        var(ven, v - y)
        x, y = u, v
        ven.append(min(255, round(12 * math.log2(e['m2']))))
        c = e['krytina']
        ven.append((bool(e['druh']) or e['pamatka']) | bool(e['rok']) << 1 | bool(e['sloh']) << 2 | bool(e['strecha']) << 3 | bool(e['material']) << 4 |
                   (c is not None) << 5 | bool(e['patra']) << 6 | bool(e['vyska']) << 7)
        if e['druh'] or e['pamatka']:
            ven.append(DRUHY.index(e['druh']) | e['pamatka'] << 5)
        if e['rok']:
            ven += e['rok'].to_bytes(2, 'little')
        if e['sloh']:
            ven.append(SLOHY.index(e['sloh']))
        if e['strecha']:
            ven.append(STRECHY.index(e['strecha']))
        if e['material']:
            ven.append(MATERIALY.index(e['material']))
        if c is not None:
            ven += ((c >> 19) << 11 | (c >> 10 & 63) << 5 | c >> 3 & 31).to_bytes(2, 'little')
        if e['patra']:
            ven.append(e['patra'])
        if e['vyska']:
            ven += round(e['vyska'] * 10).to_bytes(2, 'little')
    return bytes(ven)


def morton(e):
    x, y = int((e['lon'] + 180) / 360 * 1048575), int((e['lat'] + 90) / 180 * 1048575)
    return sum((x >> i & 1) << 2 * i | (y >> i & 1) << 2 * i + 1 for i in range(20))


def rozdel(prvky):
    data = zapis(sorted(prvky, key=morton)) if len(prvky) < 9000 else b' ' * SOUBOR * 9
    if len(data) <= SOUBOR or len(prvky) < 2:
        yield prvky, data
        return
    rozpeti = [max(e[k] for e in prvky) - min(e[k] for e in prvky) for k in ('lon', 'lat')]
    osa = 'lon' if rozpeti[0] * math.cos(math.radians(prvky[0]['lat'])) > rozpeti[1] else 'lat'
    prvky.sort(key=lambda e: e[osa])
    pul = len(prvky) // 2
    yield from rozdel(prvky[:pul])
    yield from rozdel(prvky[pul:])


def main():
    slozka = sys.argv[1] if len(sys.argv) > 1 else tempfile.mkdtemp(prefix='stavby-')
    stahni(slozka)
    vse = list(stavby(slozka))
    if len(vse) < 120000:
        sys.exit('Podezřele málo dat: %d staveb. Soubory zůstávají beze změny.' % len(vse))
    os.makedirs(CIL, exist_ok=True)
    for f in os.listdir(CIL):
        if re.fullmatch(r'\d+\.bin', f):
            os.remove(os.path.join(CIL, f))
    meze, celkem = [], 0
    for i, (prvky, data) in enumerate(rozdel(vse)):
        with open(os.path.join(CIL, '%d.bin' % i), 'wb') as f:
            f.write(data)
        celkem += len(data)
        meze.append([math.floor(min(e['lon'] for e in prvky) * 100), math.floor(min(e['lat'] for e in prvky) * 100),
                     math.ceil(max(e['lon'] for e in prvky) * 100), math.ceil(max(e['lat'] for e in prvky) * 100)])
    with open(REJSTRIK, 'w', encoding='utf8') as f:
        f.write('// Vytvořil tools/build_planeta_stavby.py. Rozsah souborů data/planeta/stavby/N.bin v setinách stupně:\n'
                '// západ, jih, východ, sever. © přispěvatelé OpenStreetMap (ODbL), Wikidata (CC0).\nexport const uzemi=[\n')
        for i in range(0, len(meze), 6):
            f.write('  ' + ','.join('[%d,%d,%d,%d]' % tuple(m) for m in meze[i:i + 6]) + ',\n')
        f.write('];\n')
    print('staveb %d, souborů %d, celkem %.2f MB' % (len(vse), len(meze), celkem / 1e6))


if __name__ == '__main__':
    main()
