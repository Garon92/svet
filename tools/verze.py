#!/usr/bin/env python3
"""Doplní ke skriptům a stylům verzi (?v=…) podle jejich obsahu.

GitHub Pages nechává soubory 10 minut v mezipaměti prohlížeče. Bez verze by se po
aktualizaci mohla nová stránka potkat se starým skriptem. Při nasazení ho spouští GitHub Actions
(.github/workflows/nasazeni.yml); ručně:
    python3 tools/verze.py
"""
import hashlib
import re
from pathlib import Path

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
    for p in sorted((ROOT / 'data').glob('*.json')) + [ROOT / 'mapy' / 'katalog.json']:
        h.update(p.read_bytes())
    v = h.hexdigest()[:8]

    styl = ASSETS / 'styl.js'
    text = styl.read_text()
    novy = re.sub(r"export const VERZE_DAT = '[^']*';", f"export const VERZE_DAT = '?v={v}';", text)
    if novy != text:
        styl.write_text(novy)

    # Importy vlastních modulů – všude stejně, jinak by se modul načetl dvakrát.
    vzor = re.compile(r"""(from\s+['"]\./)(%s)(\?v=[0-9a-f]+)?(['"])""" % '|'.join(re.escape(m) for m in MODULY))
    for p in ASSETS.glob('*.js'):
        text = p.read_text()
        novy = vzor.sub(lambda m: f'{m[1]}{m[2]}?v={v}{m[4]}', text)
        if novy != text:
            p.write_text(novy)

    index = ROOT / 'index.html'
    text = index.read_text()
    novy = re.sub(r'(assets/app\.(?:js|css))(\?v=[0-9a-f]+)?(")', lambda m: f'{m[1]}?v={v}{m[3]}', text)
    if novy != text:
        index.write_text(novy)
    print(f'Verze souborů: {v}')


if __name__ == '__main__':
    main()
