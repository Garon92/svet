#!/usr/bin/env python3
"""Webkamery z otevřených dat silničních správ a dalších provozovatelů → data/kamery_svet.json.

Každý zdroj dává seznam kamer volně (bez klíče) a snímek na pevné adrese u provozovatele; Glóbus si z ní obrázek bere
až v kartě kamery. Do souboru jde u každého zdroje kdo snímek dává, licence, šablona adresy obrázku ({id}) a kamery
jako [id, šířka, délka, název] – id je buď text, nebo seznam (víc pohledů z jednoho místa, třeba Island a Finsko).

Spuštění:  python3 -I tools/kamery_svet.py            (stáhne seznamy, u každého zdroje ověří 3 snímky, zapíše data)
           python3 -I tools/kamery_svet.py --bez-kontroly
"""
import gzip
import hashlib
import json
import random
import re
import sys
import time
import urllib.request
from datetime import date
from pathlib import Path

UA = 'AtlasSvetaGlobus/1.0 (static educational website)'
CIL = Path(__file__).resolve().parent.parent / 'data' / 'kamery_svet.json'


# Slova, která do atlasu nepatří – v kódu jen jejich otisky (SHA-256), ne slova samotná. Kamera, v jejímž názvu
# takové slovo je, se vynechá.
VYNECHANA_SLOVA = {
    '3b5cf85fe10fafcb77319d6cb0033b4ac7d7d6ac71e35f7cd7547accc0a580fc',
    '803773257bb109de1b34cb1372f9782d73de2d44cbf780b86333660fb4447793',
    'f7f376a1fcd0d0e11a10ed1b6577c99784d3a6bbe669b1d13fae43eb64634f6e',
}


def vynechat(nazev):
    t = str(nazev).lower()
    return any(hashlib.sha256(t[i:i + n].encode()).hexdigest() in VYNECHANA_SLOVA for n in (3, 4) for i in range(len(t) - n + 1))


def stahni(url, timeout=90):
    req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': 'application/json, application/xml, */*',
                                               'Accept-Encoding': 'gzip', 'Digitraffic-User': 'AtlasSvetaGlobus'})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        data = r.read()
    return gzip.decompress(data) if data[:2] == b'\x1f\x8b' else data


def bod(lat, lon):
    lat, lon = float(lat), float(lon)
    if not (-90 <= lat <= 90 and -180 <= lon <= 180) or (lat == 0 and lon == 0):
        return None
    return round(lat, 4), round(lon, 4)


def cisty(text):
    return re.sub(r'\s+', ' ', str(text or '')).strip()


# --- jednotlivé zdroje: každá funkce vrátí [[id, lat, lon, název], …] -------------------------------------------------

def dgt():
    x = stahni('https://nap.dgt.es/datex2/v3/dgt/DevicePublication/camaras_datex2_v36.xml').decode('utf-8')
    kamery = []
    for blok in re.findall(r'<(?:\w+:)?device\b[^>]*>(.*?)</(?:\w+:)?device>', x, re.S):
        def pole(nazev):
            m = re.search(rf'<(?:\w+:)?{nazev}>([^<]*)<', blok)
            return cisty(m.group(1)) if m else ''
        if pole('typeOfDevice') != 'camera':
            continue
        m = re.match(r'https://etraffic\.dgt\.es/camarasEtraffic/([\w-]+)\.jpg$', pole('deviceUrl'))
        b = bod(pole('latitude') or 'nan', pole('longitude') or 'nan') if pole('latitude') else None
        if not m or not b:
            continue
        silnice, km, provincie = pole('roadName'), pole('kilometerPoint'), pole('province').title()
        nazev = silnice + (f', km {km.replace(".", ",")}' if km else '') + (f' – {provincie}' if provincie else '')
        kamery.append([m.group(1), *b, nazev or 'Kamera DGT'])
    return kamery


def digitraffic():
    d = json.loads(stahni('https://tie.digitraffic.fi/api/weathercam/v1/stations'))
    kamery = []
    for f in d['features']:
        p = f['properties']
        jmeno = cisty(p.get('name'))
        pohledy = [x['id'] for x in p.get('presets') or [] if x.get('inCollection') and re.fullmatch(r'C\d{7}', x.get('id', ''))]
        b = bod(f['geometry']['coordinates'][1], f['geometry']['coordinates'][0])
        if p.get('collectionStatus') != 'GATHERING' or not pohledy or not b or jmeno.upper().startswith('TEST'):
            continue
        # kt51_Inkoo → Inkoo (silnice 51); „Tie 103 Vuosaari, Niinisaarentie“ zůstane, jak je.
        m = re.match(r'(?i)(?:vt|kt|st|yt|mt)(\d+)_(.+)$', jmeno)
        nazev = f'{m.group(2).replace("_", " ")} (silnice {m.group(1)})' if m else jmeno.replace('_', ' ')
        kamery.append([pohledy if len(pohledy) > 1 else pohledy[0], *b, nazev])
    return kamery


def vegagerdin():
    d = json.loads(stahni('https://gagnaveita.vegagerdin.is/api/vefmyndavelar2014_1'))
    mista = {}
    for c in d:
        m = re.match(r'https://www\.vegagerdin\.is/vgdata/vefmyndavelar/([\w.-]+)\.jpg$', c.get('Slod') or '')
        b = bod(c.get('Breidd'), c.get('Lengd')) if c.get('Breidd') else None
        if not m or not b:
            continue
        silnice = cisty(c.get('NrVegur'))
        nazev = cisty(c.get('Myndavel')) + (f' (silnice {silnice})' if silnice else '')
        misto = mista.setdefault(c.get('Maelist_nr') or nazev, [[], *b, nazev])
        misto[0].append(m.group(1))
    return [[ids if len(ids) > 1 else ids[0], lat, lon, n] for ids, lat, lon, n in mista.values()]


def drivebc():
    d = json.loads(stahni('https://www.drivebc.ca/api/webcams/'))
    kamery = []
    for c in d:
        if not c.get('is_on') or c.get('marked_stale') or not c.get('should_appear', True):
            continue
        souradnice = (c.get('location') or {}).get('coordinates') or []
        b = bod(souradnice[1], souradnice[0]) if len(souradnice) >= 2 else None
        if not b or not re.fullmatch(r'\d+', str(c.get('id'))):
            continue
        silnice = cisty(c.get('highway_display'))
        # „Sooke - W“ a „Sooke - E“ jsou dva pohledy z jednoho místa – směr do názvu nepatří.
        nazev = re.sub(r'\s*-\s*(?:[NSEW]{1,2}|North|South|East|West)$', '', cisty(c.get('name')))
        kamery.append([str(c['id']), *b, nazev + (f' (silnice {silnice})' if silnice else '')])
    return kamery


def tfl():
    d = json.loads(stahni('https://api.tfl.gov.uk/Place/Type/JamCam'))
    kamery = []
    for c in d:
        vlastnosti = {p['key']: p['value'] for p in c.get('additionalProperties') or []}
        m = re.match(r'https://s3-eu-west-1\.amazonaws\.com/jamcams\.tfl\.gov\.uk/([\w.]+)\.jpg$', vlastnosti.get('imageUrl', ''))
        b = bod(c.get('lat'), c.get('lon')) if c.get('lat') is not None else None
        if vlastnosti.get('available') != 'true' or not m or not b:
            continue
        kamery.append([m.group(1), *b, cisty(c.get('commonName'))])
    return kamery


def nzta():
    d = json.loads(stahni('https://trafficnz.info/service/traffic/rest/4/cameras/all'))
    kamery = []
    for c in d['response']['camera']:
        m = re.match(r'/camera/(\d+)\.jpg$', c.get('imageUrl') or '')
        b = bod(c.get('latitude'), c.get('longitude')) if c.get('latitude') is not None else None
        if c.get('offline') or not m or not b:
            continue
        kamery.append([m.group(1), *b, cisty(c.get('name'))])
    return kamery


def hongkong():
    x = stahni('https://static.data.gov.hk/td/traffic-snapshot-images/code/Traffic_Camera_Locations_En.xml').decode('utf-8')
    kamery, videne = [], set()
    for blok in re.findall(r'<image>(.*?)</image>', x, re.S):
        def pole(nazev):
            m = re.search(rf'<{nazev}>([^<]*)</{nazev}>', blok)
            return cisty(m.group(1)) if m else ''
        klic, url = pole('key'), pole('url')
        b = bod(pole('latitude') or 'nan', pole('longitude') or 'nan') if pole('latitude') else None
        if not re.fullmatch(r'[A-Z0-9]+', klic) or url != f'https://tdcctv.data.one.gov.hk/{klic}.JPG' or not b or klic in videne:
            continue
        videne.add(klic)
        kamery.append([klic, *b, re.sub(r'\s*\[[A-Z0-9]+\]$', '', pole('description').replace('&amp;', '&'))])
    return kamery


def alertca():
    d = json.loads(stahni('https://cameras.alertcalifornia.org/public-camera-data/all_cameras-v3.json'))
    ted = time.time()
    kamery = []
    for f in d['features']:
        p = f['properties']
        b = bod(f['geometry']['coordinates'][1], f['geometry']['coordinates'][0])
        # Jen kamery, které za poslední den poslaly snímek (ostatní jsou vypnuté nebo v opravě).
        if not b or not re.fullmatch(r'[\w-]+', p.get('id', '')) or ted - (p.get('last_frame_ts') or 0) > 86_400:
            continue
        kamery.append([p['id'], *b, cisty(p.get('name'))])
    return kamery


ZDROJE = [
    # k: klíč, z: kdo snímek dává, l: licence, o: šablona obrázku, w: stránka provozovatele, s: stát (ISO3),
    # m: jak často se snímek obnovuje (minuty), d: 1 = dopravní kamera (jde schovat), p: popis pro dítě
    dict(k='dgt', fce=dgt, z='DGT – Dirección General de Tráfico', l='CC BY', s='ESP', m=5, d=1,
         o='https://etraffic.dgt.es/camarasEtraffic/{id}.jpg', w='https://etraffic.dgt.es/etrafficWEB/',
         p='Dopravní kamera na španělské silnici nebo dálnici – uvidíš, jestli tam jezdí auta a jaké je tam počasí.'),
    dict(k='alertca', fce=alertca, z='ALERTCalifornia | UC San Diego', l='nekomerční použití s uvedením zdroje', s='USA', m=1, d=0,
         o='https://cameras.alertcalifornia.org/public-camera-data/{id}/latest-frame.jpg', w='https://cameras.alertcalifornia.org/',
         p='Kamera na kopci v Kalifornii hlídá lesy a hory – když se někde objeví kouř, hasiči o požáru hned vědí.'),
    dict(k='drivebc', fce=drivebc, z='DriveBC – Britská Kolumbie', l='Open Government Licence – British Columbia', s='CAN', m=10, d=1,
         o='https://www.drivebc.ca/images/{id}.jpg', w='https://www.drivebc.ca/',
         p='Kamera u silnice v kanadské Britské Kolumbii – hory, lesy, jezera a v zimě spousta sněhu.'),
    dict(k='hongkong', fce=hongkong, z='Transport Department, Hongkong', l='DATA.GOV.HK', s='HKG', m=2, d=1,
         o='https://tdcctv.data.one.gov.hk/{id}.JPG', w='https://www.td.gov.hk/en/home/index.html',
         p='Dopravní kamera v Hongkongu – městě mrakodrapů, kde se na malém kousku země tísní přes 7 milionů lidí.'),
    dict(k='tfl', fce=tfl, z='Transport for London', l='Powered by TfL Open Data', s='GBR', m=5, d=1,
         o='https://s3-eu-west-1.amazonaws.com/jamcams.tfl.gov.uk/{id}.jpg', w='https://tfl.gov.uk/traffic/status/',
         p='Dopravní kamera v Londýně – možná zahlédneš dvoupatrový autobus nebo londýnské taxi.'),
    dict(k='digitraffic', fce=digitraffic, z='Fintraffic / digitraffic.fi', l='CC BY 4.0', s='FIN', m=10, d=1,
         o='https://weathercam.digitraffic.fi/{id}.jpg', w='https://liikennetilanne.fintraffic.fi/',
         p='Finská kamera hlídá počasí na silnici – v zimě sníh, led a krátký den, v létě skoro nekonečný den.'),
    dict(k='vegagerdin', fce=vegagerdin, z='Vegagerðin – islandská správa silnic, silniční kamery', l='CC BY 4.0', s='ISL', m=10, d=1,
         o='https://www.vegagerdin.is/vgdata/vefmyndavelar/{id}.jpg', w='https://umferdin.is/',
         p='Kamera u silnice na Islandu – sopečná krajina, hory, často sníh a vítr.'),
    dict(k='nzta', fce=nzta, z='NZ Transport Agency Waka Kotahi', l='CC BY 4.0', s='NZL', m=5, d=1,
         o='https://trafficnz.info/camera/{id}.jpg', w='https://www.journeys.nzta.govt.nz/traffic-cameras',
         p='Dopravní kamera na Novém Zélandu – leží na jižní polokouli, takže tam mají vždycky opačné roční období než my.'),
]


def seskup(kamery):
    """Kamery na stejném místě (do 10 m) → jeden bod s víc pohledy. Název: společný základ („Otay Mtn. 1“, „Otay Mtn. 2“
    → „Otay Mtn.“), jinak název první kamery."""
    mista = {}
    for ids, lat, lon, nazev in kamery:
        misto = mista.setdefault((lat, lon), [[], lat, lon, []])
        misto[0].extend(ids if isinstance(ids, list) else [ids])
        misto[3].append(nazev)
    vysledek = []
    for ids, lat, lon, nazvy in mista.values():
        zaklady = {re.sub(r'\s*\d+$', '', n) for n in nazvy}
        nazev = zaklady.pop() if len(nazvy) > 1 and len(zaklady) == 1 and nazvy[0] not in zaklady else nazvy[0]
        vysledek.append([ids if len(ids) > 1 else ids[0], lat, lon, nazev])
    return vysledek


def volne_kamery():
    """Místa volných kamer z data/kamery.json (lon, lat) – stejná kamera se do seznamu podruhé nedá."""
    try:
        return [k['b'] for k in json.loads((CIL.parent / 'kamery.json').read_text(encoding='utf-8'))['kamery']]
    except (OSError, ValueError, KeyError):
        return []


def over(zdroj, kamery, kolik=3):
    """Pár náhodných snímků zdroje – jestli šablona adresy pořád vede na obrázek."""
    vadne = 0
    for k in random.sample(kamery, min(kolik, len(kamery))):
        kid = k[0][0] if isinstance(k[0], list) else k[0]
        url = zdroj['o'].replace('{id}', kid)
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA, 'Referer': 'https://garon92.github.io/'})
            with urllib.request.urlopen(req, timeout=40) as r:
                data = r.read(4096)
                ok = r.headers.get('Content-Type', '').startswith('image/') or data[:3] == b'\xff\xd8\xff'
        except Exception:
            ok = False
        if not ok:
            vadne += 1
            print(f'  ✗ {zdroj["k"]}: {url}')
    return vadne


def main():
    kontrola = '--bez-kontroly' not in sys.argv
    stare = {}
    if CIL.exists():
        stare = {z['k']: z for z in json.loads(CIL.read_text(encoding='utf-8')).get('zdroje', [])}
    vystup, celkem, chyby = [], 0, 0
    volne = volne_kamery()
    for zdroj in ZDROJE:
        meta = {k: v for k, v in zdroj.items() if k != 'fce'}
        try:
            kamery = zdroj['fce']()
            if len(kamery) < 20:
                raise ValueError(f'jen {len(kamery)} kamer')
        except Exception as e:  # zdroj nejde – nechá se poslední stažený seznam
            print(f'⚠ {zdroj["k"]}: {e} – ponechávám předchozí seznam')
            chyby += 1
            if zdroj['k'] in stare:
                vystup.append({**meta, 'kamery': stare[zdroj['k']]['kamery'], 'stazeno': stare[zdroj['k']].get('stazeno')})
            continue
        kamery = [k for k in seskup(kamery) if not vynechat(k[3]) and not any(abs(k[1] - lat) < 0.003 and abs(k[2] - lon) < 0.006 for lon, lat in volne)]
        kamery.sort(key=lambda k: (k[1], k[2]))
        if kontrola and over(zdroj, kamery):
            chyby += 1
        pohledu = sum(len(k[0]) if isinstance(k[0], list) else 1 for k in kamery)
        print(f'{zdroj["k"]}: {len(kamery)} míst, {pohledu} kamer')
        celkem += len(kamery)
        vystup.append({**meta, 'stazeno': date.today().isoformat(), 'kamery': kamery})
    CIL.write_text(json.dumps({'zdroje': vystup}, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    print(f'→ {CIL.name}: {celkem} míst, {CIL.stat().st_size // 1024} kB')
    return 1 if chyby else 0


if __name__ == '__main__':
    sys.exit(main())
