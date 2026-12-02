#!/usr/bin/env python3
"""Hlasy zvířat z Wikimedia Commons (vlastnost P51 „zvuk“ na Wikidatech) → data/zvuky.json.
Ke každé nahrávce i převedená verze MP3 (hraje všude, i na iPadu) a odkaz na stránku souboru s licencí.
Zvířata z vrstvy Zvířata (data/zvirata.json) a navíc ručně vybraná známá zvířata (NAVIC, G045) – ta nejsou
na mapě, a tak mají v datech i jméno pro děti („n“) a ikonu („i“). Nahrávka, jejíž MP3 neodpoví, se vynechá
(kontrolují se zvířata navíc a zvířata, která v datech ještě nebyla – třeba nově přidaná na mapu).
Spuštění: python3 tools/build_zvuky.py
"""
import hashlib
import json
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UA = {'User-Agent': 'AtlasSvetaGlobus/1.0 (static educational website)'}


def api(url, params):
    with urllib.request.urlopen(urllib.request.Request(url + '?' + urllib.parse.urlencode(params), headers=UA), timeout=60) as r:
        return json.load(r)


def commons(soubor):
    jmeno = soubor.replace(' ', '_')
    md5 = hashlib.md5(jmeno.encode()).hexdigest()
    cesta = f'{md5[0]}/{md5[:2]}/{urllib.parse.quote(jmeno)}'
    original = f'https://upload.wikimedia.org/wikipedia/commons/{cesta}'
    mp3 = original if jmeno.lower().endswith('.mp3') else f'https://upload.wikimedia.org/wikipedia/commons/transcoded/{cesta}/{urllib.parse.quote(jmeno)}.mp3'
    return {'mp3': mp3, 'puvodni': original, 'stranka': f'https://commons.wikimedia.org/wiki/File:{urllib.parse.quote(jmeno)}'}


# Článek české Wikipedie → (jméno pro děti, ikona). Vybraná zvířata se známým hlasem a čistou nahrávkou na Commons.
NAVIC = {
    'Kur domácí': ('Slepice', '🐔'), 'Prase domácí': ('Prase', '🐷'), 'Velbloud': ('Velbloud', '🐪'), 'Prase divoké': ('Divočák', '🐗'),
    'Liška obecná (šelma)': ('Liška', '🦊'), 'Vrabec domácí': ('Vrabec', '🐦'), 'Žirafa severní': ('Žirafa', '🦒'), 'Krkavec velký': ('Krkavec', '🐦‍⬛'),
    'Straka obecná': ('Straka', '🐦'), 'Dudek chocholatý': ('Dudek', '🐦'), 'Kukačka obecná': ('Kukačka', '🐦'), 'Kosatka dravá': ('Kosatka', '🐋'),
    'Morče domácí': ('Morče', '🐹'), 'Husa velká': ('Husa', '🪿'), 'Včela medonosná': ('Včela', '🐝'), 'Sova pálená': ('Sova pálená', '🦉'),
    'Slavík obecný': ('Slavík', '🐦'), 'Tetřev hlušec': ('Tetřev', '🐦'), 'Labuť velká': ('Labuť', '🦢'), 'Bažant obecný': ('Bažant', '🐦'),
    'Svišť': ('Svišť', '🐿️'), 'Skřivan polní': ('Skřivan', '🐦'), 'Jelen evropský': ('Jelen', '🦌'), 'Sýkora koňadra': ('Sýkora', '🐦'),
    'Vlaštovka obecná': ('Vlaštovka', '🐦'), 'Šakal obecný': ('Šakal', '🐺'), 'Jezevec lesní': ('Jezevec', '🦡'), 'Orel skalní': ('Orel skalní', '🦅'),
    'Kavka obecná': ('Kavka', '🐦‍⬛'), 'Žluva hajní': ('Žluva', '🐦'),
}


def mp3_hraje(url):
    """Odpoví MP3 (převedená verze na Commons)? Jen prvních pár bajtů; při „moc dotazů“ (429) chvíli počká a zkusí znovu."""
    for pokus in range(4):
        time.sleep(1.5 + 4 * pokus)
        req = urllib.request.Request(url, headers={**UA, 'Range': 'bytes=0-1023'})
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.status in (200, 206)
        except urllib.error.HTTPError as e:
            if e.code != 429:
                print('  HTTP', e.code, url)
                return False
        except Exception as e:  # noqa: BLE001 – síť
            print('  chyba', e, url)
    return False


def main():
    z = json.loads((ROOT / 'data' / 'zvirata.json').read_text())
    cil = ROOT / 'data' / 'zvuky.json'
    drive = json.loads(cil.read_text()) if cil.exists() else {}
    tituly = sorted({f['properties']['wiki'] for f in z['features'] if f['properties'].get('wiki')} | set(NAVIC))
    qid = {}
    for i in range(0, len(tituly), 50):
        d = api('https://cs.wikipedia.org/w/api.php', {'action': 'query', 'titles': '|'.join(tituly[i:i + 50]), 'prop': 'pageprops',
                                                        'ppprop': 'wikibase_item', 'redirects': 1, 'format': 'json'})
        presmerovani = {r['to']: r['from'] for r in d['query'].get('redirects', [])}
        for p in d['query']['pages'].values():
            q = p.get('pageprops', {}).get('wikibase_item')
            if q:
                qid[presmerovani.get(p['title'], p['title'])] = q
    entity = {}
    qs = list(qid.values())
    for i in range(0, len(qs), 50):
        entity.update(api('https://www.wikidata.org/w/api.php', {'action': 'wbgetentities', 'ids': '|'.join(qs[i:i + 50]), 'props': 'claims', 'format': 'json'})['entities'])
    zvuky = {}
    for titul, q in sorted(qid.items()):
        tvrzeni = entity[q]['claims'].get('P51', [])
        if not tvrzeni:
            continue
        z1 = commons(tvrzeni[0]['mainsnak']['datavalue']['value'])
        if (titul in NAVIC or titul not in drive) and not mp3_hraje(z1['mp3']):
            print('  nehraje:', titul, z1['mp3'])
            continue
        if titul in NAVIC:
            z1['n'], z1['i'] = NAVIC[titul]
        zvuky[titul] = z1
    cil.write_text(json.dumps(zvuky, ensure_ascii=False, indent=1))
    print(len(zvuky), 'zvířat s nahrávkou:', ', '.join(zvuky))


if __name__ == '__main__':
    main()
