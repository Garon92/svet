#!/usr/bin/env python3
"""Doplní ke skriptům a stylům verzi (?v=…) podle jejich obsahu.

GitHub Pages nechává soubory 10 minut v mezipaměti prohlížeče. Bez verze by se po
aktualizaci mohla nová stránka potkat se starým skriptem. Při nasazení ho spouští GitHub Actions
(.github/workflows/nasazeni.yml); ručně:
    python3 tools/verze.py
"""
import base64
import hashlib
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path
from urllib.parse import quote, unquote

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / 'assets'
VERZE = re.compile(r'\?v=[0-9a-f]+')
PLANETA = sorted((ASSETS / 'planeta').glob('*.js'))
SKRIPTY = sorted(ASSETS.glob('*.js')) + PLANETA
MODULY = [p.relative_to(ASSETS).as_posix() for p in SKRIPTY]
# Moduly, které se načítají až při použití (bodové vrstvy, listy k tisku, kvízy z vrstev) – nesmí se dostat mezi moduly
# ze startu, jinak by se stahovaly hned při otevření glóbu (K286).
# Rádia ani webkamery z otevřených dat bez internetu stejně nejdou – jejich seznamy se do zařízení neukládají.
BEZ_OFFLINE = {'radia.json', 'kamery_svet.json'}
LINE_MODULY = ['body-vrstvy.js', 'sady2.js', 'tisk-listy.js', 'tisk-kraje.js', 'velikosti-zvirat.js', 'kvizy-vrstvy.js', 'historie-statu.js']


def radia_statu():
    """Pro kartu země stačí název a číslo místa. Adresy streamů se načtou až po výběru rádia."""
    data = ROOT / 'data'
    mista = json.loads((data / 'radia.json').read_text())['mista']['features']
    vyber = {}
    for misto in sorted(mista, key=lambda m: -m['properties']['p']):
        p = misto['properties']
        if p['s'] and p['p']:
            vyber.setdefault(p['s'], [p['i'], p['n']])
    (data / 'radia_statu.json').write_text(json.dumps(vyber, sort_keys=True, ensure_ascii=False, separators=(',', ':')))


def main():
    radia_statu()
    soubory = SKRIPTY + sorted(ASSETS.glob('*.css')) + sorted((ASSETS / 'planeta').glob('*.css'))
    h = hashlib.sha1()
    for p in soubory:
        h.update(VERZE.sub('', p.read_text()).encode())
    # I data a katalog map – nová data se tak nikdy nepotkají se starým skriptem a naopak.
    for p in sorted((ROOT / 'data').glob('*.json')) + sorted((ROOT / 'data').glob('*/*.json')) + sorted((ROOT / 'data' / 'planeta').glob('*.bin')) + [ROOT / 'mapy' / 'katalog.json']:
        h.update(p.read_bytes())
    v = h.hexdigest()[:8]

    styl = ASSETS / 'styl.js'
    text = styl.read_text()
    novy = re.sub(r"export const VERZE_DAT = '[^']*';", f"export const VERZE_DAT = '?v={v}';", text)
    if novy != text:
        styl.write_text(novy)

    # Importy vlastních modulů (i dynamické import('./…')) – všude stejně, jinak by se modul načetl dvakrát.
    vzor = re.compile(r"""((?:from\s+|import\(\s*)['"]\./)(%s)(\?v=[0-9a-f]+)?(['"])""" % '|'.join(re.escape(m) for m in MODULY + [p.name for p in PLANETA]))
    for p in SKRIPTY:
        text = p.read_text()
        novy = vzor.sub(lambda m: f'{m[1]}{m[2]}?v={v}{m[4]}', text)
        if novy != text:
            p.write_text(novy)

    index = ROOT / 'index.html'
    text = index.read_text()
    novy = re.sub(r'(assets/app\.(?:js|css)|data/[\w-]+\.json)(\?v=[0-9a-f]+)?(")', lambda m: f'{m[1]}?v={v}{m[3]}', text)
    novy = predcteni_modulu(novy, v)
    novy = csp(novy)
    if novy != text:
        index.write_text(novy)
    service_worker(v)
    nepouzite_moduly()
    kontrola_modulu(v)
    # Stránka Mapy k tisku (mapy/index.html) podle katalogu map – nasadí se vždy ve shodě s ním.
    import build_mapy_stranka
    build_mapy_stranka.main()
    # Přehled vrstev a velikosti dat v docs/data.md (K271, K296) – potřebuje Node.
    if shutil.which('node'):
        subprocess.run(['node', str(ROOT / 'tools' / 'prehled.mjs')], check=True)
    print(f'Verze souborů: {v}')


def kontrola_modulu(v):
    """K300, K290, K286: import vlastního modulu vede na existující soubor a má ?v=, každý modul a datový soubor, který
    kód načítá, je v seznamu service workeru pro offline a líně načítané moduly nejsou mezi moduly ze startu.
    Při chybě skončí s návratovým kódem 1 – při nasazení se web pak nenasadí."""
    chyby = []
    sw = (ROOT / 'sw.js').read_text()
    for p in SKRIPTY:
        for m in re.finditer(r"""(?:from\s+|import\(\s*)['"]\./((?:planeta/)?[\w-]+\.js)(\?v=[0-9a-f]+)?['"]""", p.read_text()):
            if not (p.parent / m[1]).exists():
                chyby.append(f'{p.name}: import neexistujícího modulu {m[1]}')
            elif m[2] != f'?v={v}':
                chyby.append(f'{p.name}: import {m[1]} bez ?v={v}')
    chyby += [f'sw.js: modul {m} chybí v seznamu pro offline' for m in MODULY if f"'assets/{m}?v={v}'" not in sw]
    kod = '\n'.join(p.read_text() for p in SKRIPTY)
    for soubor in sorted(set(re.findall(r"""\b(?:data|dataUrl)\(\s*['"]([\w-]+\.json)['"]""", kod))):
        if not (ROOT / 'data' / soubor).exists():
            chyby.append(f'data/{soubor}: kód ho načítá, ale soubor neexistuje')
        elif soubor not in BEZ_OFFLINE and f"'data/{soubor}?v={v}'" not in sw:
            chyby.append(f'sw.js: data/{soubor} chybí v balíčku pro offline')
    staticke = set(staticke_moduly())
    chyby += [f'{m} se načítá hned při startu – má se načíst až při použití' for m in LINE_MODULY if m in staticke]
    for c in chyby:
        print(f'  ✗ {c}')
    if chyby:
        sys.exit(1)


def csp(text):
    """Content Security Policy (A057): do script-src otisky sha256 vložených skriptů v index.html – mění se s verzí
    (první skript obsahuje adresy dat s ?v=…), proto se počítají znovu při každém spuštění."""
    otisky = [base64.b64encode(hashlib.sha256(m.group(1).encode()).digest()).decode() for m in re.finditer(r'<script>(.*?)</script>', text, re.S)]
    vzor = r"(script-src 'self' 'unsafe-eval' 'wasm-unsafe-eval')(?: 'sha256-[A-Za-z0-9+/=]+')*"
    assert re.search(vzor, text), 'index.html: chybí Content-Security-Policy se script-src'
    return re.sub(vzor, lambda m: m[1] + ''.join(f" 'sha256-{o}'" for o in otisky), text)


def nepouzite_moduly():
    """Varování (A030): modul v assets/, který nikdo neimportuje ani nenačítá – asi mrtvý kód."""
    # Jen kód webu – sw.js ukládá všechny moduly a testy si je načítají samy, to se nepočítá.
    texty = {p.name: p.read_text() for p in SKRIPTY}
    texty['index.html'] = (ROOT / 'index.html').read_text()
    for m in MODULY:
        if m.startswith('planeta/') or m == 'app.js':
            continue
        vzor = re.compile(r"['\"/]%s(\?v=[0-9a-f]+)?['\"]" % re.escape(m))
        if not any(vzor.search(t) for jmeno, t in texty.items() if jmeno != m):
            print(f'  ⚠️ Modul assets/{m} nikdo neimportuje – mrtvý kód?')


def staticke_moduly():
    """Moduly, které app.js potřebuje hned (statické importy, i nepřímé) – v pořadí, jak na sobě závisí."""
    videno, poradi = set(), []

    def projdi(soubor):
        if soubor in videno:
            return
        videno.add(soubor)
        for m in re.finditer(r"^import [^;]*? from '\./([\w-]+\.js)\?v=", (ASSETS / soubor).read_text(), re.M):
            projdi(m.group(1))
        poradi.append(soubor)

    projdi('app.js')
    poradi.remove('app.js')
    return poradi


def predcteni_modulu(text, v):
    """<link rel="modulepreload"> pro moduly ze startu – prohlížeč je stáhne hned, souběžně s app.js
    (jinak by je objevoval postupně, import po importu)."""
    radky = ''.join(f'  <link rel="modulepreload" href="assets/{m}?v={v}">\n' for m in staticke_moduly())
    blok = f'  <!-- moduly ze startu: začátek (doplňuje tools/verze.py) -->\n{radky}  <!-- moduly ze startu: konec -->\n'
    if '<!-- moduly ze startu: začátek' in text:
        return re.sub(r'  <!-- moduly ze startu: začátek.*?<!-- moduly ze startu: konec -->\n', lambda m: blok, text, flags=re.S)
    kotva = '  <link rel="modulepreload" href="assets/vendor/maplibre-gl/maplibre-gl.mjs">\n'
    assert kotva in text, 'index.html: chybí modulepreload MapLibre'
    return text.replace(kotva, kotva + blok)


# Základ = to, co web potřebuje hned po startu (uloží se při instalaci service workeru).
# Zbytek dat se uloží až po kliknutí na „Uložit do zařízení“.
ZAKLADNI_DATA = ['staty_hruby.json', 'staty_popisky.json', 'staty_info.json', 'mesta.json', 'reky.json', 'jezera.json',
                 'pohori.json', 'priroda_popisky.json', 'reky_rejstrik.json']


def service_worker(v):
    url = lambda p: quote(p.relative_to(ROOT).as_posix())  # noqa: E731  (mezery v názvech písma → %20)
    zaklad = ['./', 'manifest.webmanifest', 'assets/ikona.svg', 'assets/ikona-192.png', f'assets/app.css?v={v}',
              'assets/vendor/maplibre-gl/maplibre-gl.css', 'assets/vendor/maplibre-gl/maplibre-gl.mjs',
              'assets/vendor/maplibre-gl/maplibre-gl-worker.mjs', 'assets/vendor/d3/d3-array.min.js', 'assets/vendor/d3/d3-geo.min.js',
              *[f'assets/{m}?v={v}' for m in MODULY if not m.startswith('planeta/')],
              *[url(p) for p in sorted((ASSETS / 'fonts').rglob('*.pbf'))],
              *[f'data/{f}?v={v}' for f in ZAKLADNI_DATA], f'mapy/katalog.json?v={v}']
    vse = [f'data/{p.name}?v={v}' for p in sorted((ROOT / 'data').glob('*.json')) if p.name not in ZAKLADNI_DATA and p.name not in BEZ_OFFLINE]
    vse += [f'data/pravek/{p.name}?v={v}' for p in sorted((ROOT / 'data' / 'pravek').glob('*.json'), key=lambda p: -int(p.stem))]
    vse += [f'data/dino/{p.name}?v={v}' for p in sorted((ROOT / 'data' / 'dino').glob('*.json'))]
    vse += [url(p) for p in sorted((ROOT / 'data' / 'dino').glob('*.png'))]  # siluety dinosaurů
    vse += [url(p) for p in sorted((ROOT / 'data' / 'vlajky').glob('*.png'))]
    vse += [url(p) for p in sorted((ASSETS / 'planety').glob('*.webp'))]  # povrchy planet – ať jde Sluneční soustava i bez internetu
    vse += [url(p) for p in sorted((ASSETS / 'planety' / 'male').glob('*.webp'))]  # zmenšené pro pohled z vesmíru
    vse += [url(p) for p in sorted((ASSETS / 'vendor' / 'astronomy').glob('*.js'))]  # výpočty oblohy (Dnes večer) i bez internetu
    vse += [url(p) for p in sorted((ASSETS / 'vendor' / 'satellite').rglob('*.js'))]
    vse += ['assets/vendor/mespeak-2.0.7/mespeak-core.js', 'assets/vendor/mespeak-2.0.7/cs.json']
    # Hra ani její podklady nepatří do instalace samotného atlasu.
    vse += [f'{url(p)}?v={v}' for p in PLANETA + sorted((ASSETS / 'planeta').glob('*.css')) + sorted((ROOT / 'data' / 'planeta').glob('*.json')) + sorted((ROOT / 'data' / 'planeta').glob('*.bin'))]
    vse += [url(p) for p in sorted((ASSETS / 'vendor' / 'three-187').glob('*.js'))]
    vse += ['assets/vendor/vektor/vektor.js']
    velikosti(zaklad, vse)
    sw = ROOT / 'sw.js'
    text = sw.read_text()
    seznam = lambda xs: '[\n' + ''.join(f"  '{x}',\n" for x in xs) + ']'  # noqa: E731
    novy = re.sub(r"const VERZE = '[^']*';", f"const VERZE = '{v}';", text)
    novy = re.sub(r'const ZAKLAD = \[.*?\];', lambda m: f'const ZAKLAD = {seznam(zaklad)};', novy, flags=re.S)
    novy = re.sub(r'const VSE = \[.*?\];', lambda m: f'const VSE = {seznam(vse)};', novy, flags=re.S)
    if novy != text:
        sw.write_text(novy)


# Části „Uložit do zařízení“ (stejné dělení je v sw.js): mapy a data, pravěk, planety a vesmír, vlajky.
def cast(u):
    if u.startswith(('data/pravek/', 'data/dino/')):
        return 'pravek'
    if u.startswith('assets/planety/'):
        return 'vesmir'
    if u.startswith('data/vlajky/'):
        return 'vlajky'
    return 'data'


# Kolik se do zařízení uloží (web to ukáže u „Uložit do zařízení“) – a hlídka: obří soubor zastaví nasazení,
# ať se do tabletu omylem nestahují desítky MB.
def velikosti(zaklad, vse):
    def velikost(u):
        p = ROOT / 'index.html' if u == './' else ROOT / unquote(u.split('?')[0])
        return p.stat().st_size if p.is_file() else 0
    obri = [f'{u} ({velikost(u) / 1e6:.1f} MB)' for u in zaklad + vse if velikost(u) > 6_000_000]
    if obri:
        sys.exit('Soubor je moc velký na uložení do zařízení (víc než 6 MB): ' + ', '.join(obri))
    casti = {'zaklad': sum(velikost(u) for u in zaklad)}
    for u in vse:
        casti[cast(u)] = casti.get(cast(u), 0) + velikost(u)
    celkem = sum(casti.values())
    if celkem > 250_000_000:
        sys.exit(f'Uložení do zařízení by mělo {celkem / 1e6:.0f} MB – víc než povolených 250 MB.')
    print('Do zařízení: ' + ', '.join(f'{k} {v / 1e6:.1f} MB' for k, v in casti.items()) + f' (celkem {celkem / 1e6:.1f} MB)')
    # Zaokrouhleno na 0,1 MB – drobné změny číslo nemění (a nemění se tím ani verze).
    mb = json.dumps({k: round(v / 1e5) / 10 for k, v in casti.items()})
    styl = ASSETS / 'styl.js'
    text = styl.read_text()
    radek = f'export const VELIKOST_OFFLINE = {mb};'
    if 'export const VELIKOST_OFFLINE' in text:
        novy = re.sub(r'export const VELIKOST_OFFLINE = \{[^}]*\};', radek, text)
    else:
        novy = re.sub(r"(export const VERZE_DAT = '[^']*';)", lambda m: f'{m[1]}\n// Kolik MB zabere „Uložit do zařízení“ (doplňuje tools/verze.py).\n{radek}', text)
    if novy != text:
        styl.write_text(novy)


if __name__ == '__main__':
    main()
