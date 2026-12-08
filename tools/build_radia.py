#!/usr/bin/env python3
"""Online rádia pro vrstvu „Rádia světa“ → data/radia.json.

Zdroj: Radio Browser (https://www.radio-browser.info) – komunitní databáze internetových rádií.
Bere se jen stanice:
- funkční při poslední kontrole databáze, ve formátu MP3 nebo AAC (hraje i Safari na iPadu), bez HLS,
- se zabezpečeným streamem: web běží na https a prohlížeč by stream přes http zablokoval. Když má stanice v databázi
  jen http adresu, skript zkusí stejný stream přes https (většina českých serverů ho má) a vezme ho, jen když opravdu hraje,
- bez stanic pro dospělé.
Z každého státu se vezmou ty nejoblíbenější (podle hlasů v databázi), z Česka víc. Stanice bez polohy dostanou polohu
města podle kraje nebo města v databázi, jinak hlavního města. Stanice ve stejném místě (do ~2 km) se sloučí do jednoho
bodu na mapě – jako na radio.garden. Bod dostane český název nejbližšího města (velkoměsta glóbu, v Česku obce).

Spuštění (z kořene repozitáře):
    python3 tools/build_radia.py [--znovu]
Bez --znovu se použije seznam stažený minule a ověřené https adresy (tools/zdroje/radia/, není v gitu).
"""
import json
import math
import random
import re
import socket
import sys
import time
import unicodedata
import urllib.parse
import urllib.request
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / 'data'
ZDROJE = ROOT / 'tools' / 'zdroje' / 'radia'
STAZENO = ZDROJE / 'stanice.json'
OVERENO = ZDROJE / 'https.json'
UA = 'AtlasSvetaGlobus/1.0 (static educational website; data build script)'
ZALOZNI = ['de1.api.radio-browser.info', 'de2.api.radio-browser.info', 'fi1.api.radio-browser.info', 'at1.api.radio-browser.info']
KODEKY = {'MP3', 'AAC', 'AAC+'}
PRO_DOSPELE = re.compile(r'\b(adult|sex|sexy|erotic|erotik|erotica|xxx|porn|porno|nsfw|18\+|playboy|strip)\b', re.I)
MISTO_KM = 2.0       # stanice blíž než tohle jsou jeden bod na mapě
NAZEV_KM = 30.0      # jak daleko smí být město, podle kterého se bod jmenuje
CESKO_KVOTA = 120
# Kraje Česka (i jak je píše databáze) → krajské město.
KRAJE_CZ = {
    'praha': 'Praha', 'prague': 'Praha', 'prag': 'Praha', 'stredocesky kraj': 'Praha', 'central bohemian': 'Praha', 'central bohemia': 'Praha',
    'jihocesky kraj': 'České Budějovice', 'south bohemian': 'České Budějovice', 'plzensky kraj': 'Plzeň', 'pilsen': 'Plzeň',
    'karlovarsky kraj': 'Karlovy Vary', 'ustecky kraj': 'Ústí nad Labem', 'liberecky kraj': 'Liberec',
    'kralovehradecky kraj': 'Hradec Králové', 'pardubicky kraj': 'Pardubice', 'kraj vysocina': 'Jihlava', 'vysocina': 'Jihlava',
    'jihomoravsky kraj': 'Brno', 'south moravian': 'Brno', 'moravia': 'Brno', 'olomoucky kraj': 'Olomouc', 'zlinsky kraj': 'Zlín',
    'moravskoslezsky kraj': 'Ostrava', 'moravskoslezsko': 'Ostrava', 'moravian-silesian': 'Ostrava', 'ostrava': 'Ostrava',
}


def bez_diakritiky(t):
    t = unicodedata.normalize('NFKD', (t or '').lower())
    return ''.join(c for c in t if not unicodedata.combining(c)).strip()


def klic_nazvu(t):
    return re.sub(r'[^a-z0-9]+', '', bez_diakritiky(t))


def servery():
    """Seznam serverů API podle DNS (doporučení Radio Browser), náhodně zamíchaný, se zálohou."""
    jmena = []
    try:
        for ip in sorted({a[4][0] for a in socket.getaddrinfo('all.api.radio-browser.info', 443, proto=socket.IPPROTO_TCP)}):
            try:
                jmena.append(socket.gethostbyaddr(ip)[0])
            except OSError:
                pass
    except OSError:
        pass
    random.shuffle(jmena)
    return jmena + [z for z in ZALOZNI if z not in jmena]


def stahni():
    dotaz = 'hidebroken=true&order=votes&reverse=true&limit=200000'
    for server in servery():
        try:
            print(f'stahuji z {server}…', flush=True)
            req = urllib.request.Request(f'https://{server}/json/stations/search?{dotaz}', headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=300) as r:
                return json.loads(r.read())
        except Exception as e:  # noqa: BLE001 – zkusit další server
            print(f'  ! {server}: {e}', flush=True)
            time.sleep(2)
    raise SystemExit('Radio Browser není dostupný.')


def km(a, b):
    """Vzdálenost dvou bodů [lng, lat] v km."""
    (x1, y1), (x2, y2) = a, b
    f1, f2 = math.radians(y1), math.radians(y2)
    d = math.sin((f2 - f1) / 2) ** 2 + math.cos(f1) * math.cos(f2) * math.sin(math.radians(x2 - x1) / 2) ** 2
    return 6371 * 2 * math.asin(min(1, math.sqrt(d)))


def vhodna(s):
    url = (s.get('url_resolved') or s.get('url') or '').strip()
    if not url.startswith(('https://', 'http://')) or s.get('hls') or not s.get('lastcheckok'):
        return False
    if (s.get('codec') or '').upper() not in KODEKY:
        return False
    if PRO_DOSPELE.search(f"{s.get('name', '')} {s.get('tags', '')}"):
        return False
    return bool((s.get('name') or '').strip()) and len(s.get('countrycode') or '') == 2


def kandidati_https(url):
    """Adresy, na kterých může stejný stream hrát přes https (bez portu i s ním)."""
    u = urllib.parse.urlsplit(url)
    if u.scheme == 'https':
        return [url]
    cesta = urllib.parse.urlunsplit(('', '', u.path or '/', u.query, ''))
    out = [f'https://{u.hostname}{cesta}']
    if u.port and u.port not in (80, 443):
        out.append(f'https://{u.hostname}:{u.port}{cesta}')
    return out


def hraje(url):
    """Ozve se na adrese opravdu zvukový stream? Přečte jen pár kilobajtů."""
    try:
        req = urllib.request.Request(url, headers={'User-Agent': UA, 'Icy-MetaData': '0'})
        with urllib.request.urlopen(req, timeout=8) as r:
            typ = (r.headers.get('Content-Type') or '').lower()
            return r.status == 200 and typ.startswith('audio/') and len(r.read(4096)) > 1000
    except Exception:  # noqa: BLE001 – nehraje
        return False


def https_adresa(s, overeno):
    url = (s.get('url_resolved') or s.get('url')).strip()
    if url.startswith('https://') and not s.get('ssl_error'):
        return url
    if url in overeno:
        return overeno[url]
    vysledek = None
    for k in kandidati_https(url):
        if hraje(k):
            vysledek = k
            break
    overeno[url] = vysledek
    return vysledek


def kvota(n, cc):
    if cc == 'CZ':
        return min(n, CESKO_KVOTA)
    return min(n, max(5, min(40, round(3.2 * math.sqrt(n)))))


def stitky(t):
    out = []
    for x in (t or '').split(','):
        x = x.strip().lower()
        if x and len(x) <= 18 and x not in out and not PRO_DOSPELE.search(x):
            out.append(x)
        if len(out) == 3:
            break
    return ', '.join(out)


def main():
    ZDROJE.mkdir(parents=True, exist_ok=True)
    if '--znovu' in sys.argv or not STAZENO.exists():
        STAZENO.write_text(json.dumps(stahni(), ensure_ascii=False))
    vse = json.loads(STAZENO.read_text())
    overeno = json.loads(OVERENO.read_text()) if OVERENO.exists() and '--znovu' not in sys.argv else {}
    print(f'v databázi (funkční): {len(vse)}')

    info = json.loads((DATA / 'staty_info.json').read_text())
    # Kód ISO2 → stát. Některá území mají stejný kód jako jejich stát (Brazilský ostrov BR, Bajkonur KZ, Clipperton FR,
    # Ashmorův ostrov AU) – vyhraje samostatný stát, jinak by tam spadla rádia z Brazílie nebo Austrálie.
    iso2 = {}
    for k, v in info.items():
        kod = (v.get('iso2') or '').upper()
        if kod and (kod not in iso2 or (v.get('stat') and not info[iso2[kod]].get('stat'))):
            iso2[kod] = k
    mesta_fc = json.loads((DATA / 'mesta.json').read_text())['features']
    mesta = [(tuple(f['geometry']['coordinates']), f['properties']['name'], f['properties'].get('pop') or 0, f['properties'].get('id')) for f in mesta_fc]
    hlavni = {}
    for bod, nazev, pop, stat in mesta:
        if stat and (stat not in hlavni or pop > hlavni[stat][2]) and any(f['properties']['name'] == nazev and f['properties']['typ'] == 'hl' for f in mesta_fc):
            hlavni[stat] = (bod, nazev, pop)
    mesta_podle_nazvu = defaultdict(list)
    for m in mesta:
        mesta_podle_nazvu[bez_diakritiky(m[1])].append(m)
    obce = [((o[1], o[2]), o[0], o[3] or 0, 'CZE') for o in json.loads((DATA / 'cesko_obce.json').read_text())['obce']]
    obce_podle_nazvu = {}
    for o in sorted(obce, key=lambda o: o[2]):  # u stejných názvů vyhraje větší obec
        obce_podle_nazvu[bez_diakritiky(o[1])] = o

    def poloha(s):
        """Poloha stanice: z databáze, jinak město podle kraje či názvu, jinak hlavní město."""
        lat, lng = s.get('geo_lat'), s.get('geo_long')
        if lat is not None and lng is not None and -85 < lat < 85 and -180 <= lng <= 180 and not (abs(lat) < 0.01 and abs(lng) < 0.01):
            return (round(lng, 4), round(lat, 4))
        cc = s['countrycode'].upper()
        st = bez_diakritiky(s.get('state'))
        if cc == 'CZ':
            if st in KRAJE_CZ:
                return obce_podle_nazvu[bez_diakritiky(KRAJE_CZ[st])][0]
            if st in obce_podle_nazvu:
                return obce_podle_nazvu[st][0]
        for m in mesta_podle_nazvu.get(st, []):
            if m[3] == iso2[cc]:
                return m[0]
        # Regionální stanice bez polohy mívají město v názvu (Český rozhlas Brno, ČRo Hradec Králové, Radio Hamburg).
        slova = re.findall(r'\w+', bez_diakritiky(s.get('name')))
        for n in (3, 2, 1):
            for i in range(len(slova) - n + 1):
                kus = ' '.join(slova[i:i + n])
                o = obce_podle_nazvu.get(kus) if cc == 'CZ' else None
                if o and o[2] >= 20000:
                    return o[0]
                for m in mesta_podle_nazvu.get(kus, []):
                    if m[3] == iso2[cc]:
                        return m[0]
        return hlavni[iso2[cc]][0] if iso2[cc] in hlavni else None

    # Výběr: vhodné stanice, jedna od každého názvu ve státě (nejvíc hlasů), z každého státu ty nejoblíbenější,
    # které hrají přes https.
    podle_statu = defaultdict(dict)
    for s in vse:
        if not vhodna(s) or s['countrycode'].upper() not in iso2:
            continue
        cc = s['countrycode'].upper()
        k = klic_nazvu(s['name'])
        stara = podle_statu[cc].get(k)
        if k and (not stara or (s.get('votes') or 0) > (stara.get('votes') or 0)):
            podle_statu[cc][k] = s
    poradi = {cc: sorted(st.values(), key=lambda s: (-(s.get('votes') or 0), -(s.get('clickcount') or 0))) for cc, st in podle_statu.items()}
    # Ověřit https jen u kandidátů, kteří by se mohli vybrat (dvojnásobek kvóty), paralelně.
    k_overeni = [s for cc, st in poradi.items() for s in st[:kvota(len(st), cc) * 2]
                 if not (s.get('url_resolved') or s['url']).startswith('https://') and (s.get('url_resolved') or s['url']) not in overeno]
    print(f'ověřuji https u {len(k_overeni)} stanic…', flush=True)
    with ThreadPoolExecutor(24) as pool:
        for i, _ in enumerate(pool.map(lambda s: https_adresa(s, overeno), k_overeni)):
            if i % 200 == 199:
                print(f'  {i + 1}', flush=True)
                OVERENO.write_text(json.dumps(overeno, ensure_ascii=False))
    OVERENO.write_text(json.dumps(overeno, ensure_ascii=False))

    vybrane = []
    for cc, stanice in poradi.items():
        q = kvota(len(stanice), cc)
        n = 0
        for s in stanice[:q * 2]:
            url = https_adresa(s, overeno)
            bod = poloha(s)
            if not url or not bod:
                continue
            vybrane.append({**s, '_url': url, '_bod': bod})
            n += 1
            if n >= q:
                break
    print(f'vybráno: {len(vybrane)} stanic z {len({s["countrycode"] for s in vybrane})} států')

    # Místa: stanice blízko sebe = jeden bod (nejdřív ty nejoblíbenější, ať je bod tam, kde je hlavní rádio).
    vybrane.sort(key=lambda s: -(s.get('votes') or 0))
    mista = []  # [souřadnice, stát, [stanice]]
    mrizka = defaultdict(list)
    for s in vybrane:
        bod = tuple(s['_bod'])
        cc = s['countrycode'].upper()
        bunka = (round(bod[0] * 20), round(bod[1] * 20))
        cil = next((m for dx in (-1, 0, 1) for dy in (-1, 0, 1) for m in mrizka[(bunka[0] + dx, bunka[1] + dy)]
                    if m[1] == cc and km(m[0], bod) <= MISTO_KM), None)
        if not cil:
            cil = [bod, cc, []]
            mista.append(cil)
            mrizka[bunka].append(cil)
        cil[2].append(s)

    def nazev_mista(bod, cc):
        kandidati = obce if cc == 'CZ' else [m for m in mesta if m[3] == iso2[cc]] or mesta
        nejblizsi = min(kandidati, key=lambda m: km(m[0], bod) - math.log10(m[2] + 10) * 0.5)
        return nejblizsi[1] if km(nejblizsi[0], bod) <= NAZEV_KM else info[iso2[cc]]['name']

    vlastnosti = []
    stanice_out = []
    for i, (bod, cc, stanice) in enumerate(sorted(mista, key=lambda m: -len(m[2]))):
        vlastnosti.append({
            'type': 'Feature', 'properties': {'i': i, 'n': nazev_mista(bod, cc), 's': iso2[cc], 'p': len(stanice)},
            'geometry': {'type': 'Point', 'coordinates': [round(bod[0], 4), round(bod[1], 4)]},
        })
        for s in stanice:
            # Web bez „https://“ (aplikace ho doplní), příliš dlouhé adresy se vynechají.
            web = re.sub(r'^https://', '', (s.get('homepage') or '').strip()).rstrip('/')
            stanice_out.append([i, s['name'].strip()[:70], s['_url'], web if len(web) <= 70 else '', stitky(s.get('tags')), s['stationuuid']])
    vystup = {
        'zdroj': 'Radio Browser (radio-browser.info)', 'stazeno': date.fromtimestamp(STAZENO.stat().st_mtime).isoformat(),
        'mista': {'type': 'FeatureCollection', 'features': vlastnosti},
        # [místo, název, stream (https), web (bez „https://“), štítky, uuid v Radio Browser – podle něj se najde nová adresa, když stará nehraje]
        'stanice': stanice_out,
    }
    (DATA / 'radia.json').write_text(json.dumps(vystup, ensure_ascii=False, separators=(',', ':')))
    cz = sum(1 for s in stanice_out if vlastnosti[s[0]]['properties']['s'] == 'CZE')
    print(f'míst: {len(vlastnosti)}, stanic: {len(stanice_out)} (Česko {cz}), {(DATA / "radia.json").stat().st_size // 1024} kB')


if __name__ == '__main__':
    main()
