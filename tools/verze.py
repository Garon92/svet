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
import sys
from pathlib import Path
from urllib.parse import quote, unquote

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / 'assets'
VERZE = re.compile(r'\?v=[0-9a-f]+')
MODULY = sorted(p.name for p in ASSETS.glob('*.js'))


def main():
    soubory = sorted(ASSETS.glob('*.js')) + sorted(ASSETS.glob('*.css'))
    h = hashlib.sha1()
    for p in soubory:
        h.update(VERZE.sub('', p.read_text()).encode())
    # I data a katalog map – nová data se tak nikdy nepotkají se starým skriptem a naopak.
    for p in sorted((ROOT / 'data').glob('*.json')) + sorted((ROOT / 'data').glob('*/*.json')) + [ROOT / 'mapy' / 'katalog.json']:
        h.update(p.read_bytes())
    v = h.hexdigest()[:8]

    styl = ASSETS / 'styl.js'
    text = styl.read_text()
    novy = re.sub(r"export const VERZE_DAT = '[^']*';", f"export const VERZE_DAT = '?v={v}';", text)
    if novy != text:
        styl.write_text(novy)

    # Importy vlastních modulů (i dynamické import('./…')) – všude stejně, jinak by se modul načetl dvakrát.
    vzor = re.compile(r"""((?:from\s+|import\(\s*)['"]\./)(%s)(\?v=[0-9a-f]+)?(['"])""" % '|'.join(re.escape(m) for m in MODULY))
    for p in ASSETS.glob('*.js'):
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
    print(f'Verze souborů: {v}')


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
    texty = {p.name: p.read_text() for p in ASSETS.glob('*.js')}
    texty['index.html'] = (ROOT / 'index.html').read_text()
    for m in MODULY:
        if m == 'app.js':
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
              *[f'assets/{m}?v={v}' for m in MODULY],
              *[url(p) for p in sorted((ASSETS / 'fonts').rglob('*.pbf'))],
              *[f'data/{f}?v={v}' for f in ZAKLADNI_DATA], f'mapy/katalog.json?v={v}']
    # Rádia bez internetu stejně nehrají – jejich seznam se do zařízení neukládá.
    vse = [f'data/{p.name}?v={v}' for p in sorted((ROOT / 'data').glob('*.json')) if p.name not in ZAKLADNI_DATA and p.name != 'radia.json']
    vse += [f'data/pravek/{p.name}?v={v}' for p in sorted((ROOT / 'data' / 'pravek').glob('*.json'), key=lambda p: -int(p.stem))]
    vse += [f'data/dino/{p.name}?v={v}' for p in sorted((ROOT / 'data' / 'dino').glob('*.json'))]
    vse += [url(p) for p in sorted((ROOT / 'data' / 'dino').glob('*.png'))]  # siluety dinosaurů
    vse += [url(p) for p in sorted((ROOT / 'data' / 'vlajky').glob('*.png'))]
    vse += [url(p) for p in sorted((ASSETS / 'planety').glob('*.webp'))]  # povrchy planet – ať jde Sluneční soustava i bez internetu
    vse += [url(p) for p in sorted((ASSETS / 'planety' / 'male').glob('*.webp'))]  # zmenšené pro pohled z vesmíru
    vse += [url(p) for p in sorted((ASSETS / 'vendor' / 'astronomy').glob('*.js'))]  # výpočty oblohy (Dnes večer) i bez internetu
    vse += [url(p) for p in sorted((ASSETS / 'vendor' / 'satellite').rglob('*.js'))]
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
