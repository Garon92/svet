#!/usr/bin/env python3
"""Siluety dinosaurů z PhyloPic → data/dino/<did>.png a data/dino/ikony.json (autor a licence).

Dřív měli skoro všichni dinosauři na mapě stejné emoji (🦕/🦖) – teď má každý svou siluetu, ať jdou poznat.
Bere se obrázek s licencí CC0 / Public Domain Mark, když není, tak CC BY 3.0/4.0 (autor se uvádí v kartě a v README).
Výběr se ukládá do tools/phylopic.json – opakovaný build stáhne stejné obrázky (--znovu vybere znovu).

Spuštění (z kořene repozitáře, Python s Pillow):
    python3 tools/build_dino_ikony.py [--znovu]
"""
import io
import json
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / 'data'
VYSTUP = DATA / 'dino'
CACHE = ROOT / 'tools' / 'phylopic.json'
API = 'https://api.phylopic.org'
UA = 'AtlasSvetaGlobus/1.0 (static educational website; data build script)'
VELIKOST = 128
# Když PhyloPic rod nemá, vezme se příbuzný (Burianosaurus je ornitopod jako Iguanodon).
NAHRADNI = {'Burianosaurus': ['Rhabdodon', 'Iguanodon'], 'Utahraptor': ['Dromaeosauridae', 'Deinonychus', 'Velociraptor'],
            'Compsognathus': ['Compsognathidae', 'Sinosauropteryx', 'Juravenator'], 'Amargasaurus': ['Dicraeosauridae', 'Dicraeosaurus', 'Brachytrachelopan'],
            'Muttaburrasaurus': ['Rhabdodontidae', 'Iguanodontia', 'Iguanodon'], 'Rajasaurus': ['Abelisauridae', 'Majungasaurus', 'Carnotaurus'],
            'Gallimimus': ['Ornithomimidae', 'Struthiomimus', 'Ornithomimus'], 'Sinosauropteryx': ['Compsognathidae', 'Juravenator', 'Huaxiagnathus'], 'Pachycephalosaurus': ['Pachycephalosauridae', 'Stegoceras', 'Prenocephale'],
            'Karnotaurus': ['Carnotaurus'], 'Archeopteryx': ['Archaeopteryx'],
            'Oviraptor': ['Citipati', 'Khaan', 'Oviraptoridae'], 'Argentinosaurus': ['Patagotitan', 'Dreadnoughtus', 'Titanosauria'], 'Microraptor': ['Microraptor', 'Velociraptor'], 'Mamenchisaurus': ['Mamenchisaurus', 'Omeisaurus']}
# U některých rodů je první obrázek jen lebka – dravci mají celé tělo aspoň 2× širší než vysoké.
MIN_POMER = {'Giganotosaurus': 2, 'Dilophosaurus': 2, 'Tyrannosaurus': 2, 'Allosaurus': 2, 'Carnotaurus': 2}
LICENCE = [  # pořadí = přednost
    ('publicdomain/zero', 'CC0'), ('publicdomain/mark', 'Public Domain'), ('licenses/by/4.0', 'CC BY 4.0'), ('licenses/by/3.0', 'CC BY 3.0'),
]


def ziskej(url, binarni=False, pokusu=5):
    for pokus in range(pokusu):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': '*/*'}), timeout=60) as r:
                data = r.read()
                return data if binarni else json.loads(data)
        except urllib.error.HTTPError as e:
            if e.code == 404 and not binarni:
                return {}  # PhyloPic na nenalezený název vrací 404
            if pokus == pokusu - 1:
                raise
            print(f'  ! {e} – zkusím znovu', flush=True)
            time.sleep(3 + pokus * 3)
        except Exception as e:  # noqa: BLE001 – síť: zkusit znovu
            if pokus == pokusu - 1:
                raise
            print(f'  ! {e} – zkusím znovu', flush=True)
            time.sleep(3 + pokus * 3)


def licence(href):
    for klic, nazev in LICENCE:
        if klic in (href or ''):
            return nazev
    return None


def vyber_obrazek(build, rod):
    for nazev in [rod, *NAHRADNI.get(rod, [])]:
        q = urllib.parse.urlencode({'build': build, 'filter_name': nazev.lower(), 'filter_license_nc': 'false', 'filter_license_sa': 'false',
                                    'embed_items': 'true', 'page': 0})
        d = ziskej(f'{API}/images?{q}')
        polozky = d.get('_embedded', {}).get('items', [])
        kandidati = []
        for it in polozky:
            odkazy = it.get('_links', {})
            lic = licence(odkazy.get('license', {}).get('href'))
            rastry = odkazy.get('rasterFiles', [])
            if not lic or not rastry:
                continue
            # Raster kolem 512 px na šířku (stačí pro ikonu 128 px).
            rastr = min(rastry, key=lambda r: abs(int(r.get('sizes', '512x512').split('x')[0]) - 512))
            sirka, vyska = (int(x) for x in rastr.get('sizes', '512x512').split('x'))
            if sirka / max(vyska, 1) < MIN_POMER.get(rod, 0):
                continue
            kandidati.append((next(i for i, (_, n) in enumerate(LICENCE) if n == lic), {
                'uuid': odkazy.get('self', {}).get('href', '').split('/')[-1].split('?')[0], 'titul': odkazy.get('self', {}).get('title'),
                'licence': lic, 'autor': odkazy.get('contributor', {}).get('title') or 'PhyloPic', 'rastr': rastr['href'], 'taxon': nazev,
            }))
        if kandidati:
            return min(kandidati, key=lambda k: k[0])[1]
    return None


def silueta(png):
    """Tmavá silueta na průhledném pozadí, oříznutá a vycentrovaná do čtverce."""
    im = Image.open(io.BytesIO(png)).convert('RGBA')
    alfa = im.getchannel('A')
    okraj = alfa.getbbox()
    if okraj:
        alfa = alfa.crop(okraj)
    w, h = alfa.size
    k = (VELIKOST - 8) / max(w, h)
    alfa = alfa.resize((max(1, round(w * k)), max(1, round(h * k))), Image.LANCZOS)
    out = Image.new('RGBA', (VELIKOST, VELIKOST), (0, 0, 0, 0))
    barva = Image.new('RGBA', alfa.size, (30, 30, 30, 255))
    barva.putalpha(alfa)
    out.paste(barva, ((VELIKOST - alfa.size[0]) // 2, (VELIKOST - alfa.size[1]) // 2), barva)
    return out


def main():
    znovu = '--znovu' in sys.argv
    cache = {} if znovu or not CACHE.exists() else json.loads(CACHE.read_text())
    build = ziskej(f'{API}/')['build']
    dino = json.loads((DATA / 'dinosauri.json').read_text())['features']
    VYSTUP.mkdir(exist_ok=True)
    ikony = {}
    for f in dino:
        p = f['properties']
        if not p.get('lat') or p.get('ikona') == '☄️':
            continue
        rod = p['lat'].split()[0]
        if rod not in cache:
            print(f'{rod}…', flush=True)
            cache[rod] = vyber_obrazek(build, rod)
            CACHE.write_text(json.dumps(cache, ensure_ascii=False, indent=1))
            time.sleep(0.5)
        vyber = cache[rod]
        if not vyber:
            print(f'  {rod}: silueta nenalezena – zůstane emoji')
            continue
        soubor = VYSTUP / f"{p['did']}.png"
        if znovu or not soubor.exists():
            silueta(ziskej(vyber['rastr'], binarni=True)).save(soubor, optimize=True)
        ikony[str(p['did'])] = {
            'soubor': f"dino/{p['did']}.png", 'autor': vyber['autor'], 'licence': vyber['licence'],
            'odkaz': f"https://www.phylopic.org/images/{vyber['uuid']}", 'taxon': vyber['taxon'],
        }
        print(f"  {p['n']}: {vyber['taxon']} – {vyber['autor']} ({vyber['licence']})")
    (VYSTUP / 'ikony.json').write_text(json.dumps(ikony, ensure_ascii=False, separators=(',', ':')))
    print(f'siluet: {len(ikony)} z {len(dino)}; {sum(x.stat().st_size for x in VYSTUP.glob("*.png")) // 1024} kB')


if __name__ == '__main__':
    main()
