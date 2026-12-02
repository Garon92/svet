#!/usr/bin/env python3
"""Kontrola odkazů v dokumentaci (A028).

V README.md a assets/vendor/README.md musí odkazy [text](cesta) vést na existující soubor nebo složku a kotvy #…
na existující nadpis. Cesty v `zpětných uvozovkách` (tools/verze.py, assets/vendor/…) se kontrolují taky – když
první část cesty je složka nebo soubor v kořeni repozitáře (nebo vedle README). Šablony jako data/dino/<číslo>.png
se přeskočí. Spouští se při nasazení (balíček webu); při chybě se web nenasadí.
"""
import re
import subprocess
import sys
from pathlib import Path

KOREN = Path(__file__).resolve().parent.parent
SOUBORY = ['README.md', 'assets/vendor/README.md']


def ignorovana(cesta, slozka=False):
    """Cesta, kterou git záměrně nesleduje (.gitignore – třeba stažené zdroje v tools/zdroje/): na GitHubu není, nekontroluje se.
    Složka se gitu předá s lomítkem na konci – vzor „tools/zdroje/“ platí jen pro složky."""
    rel = str(Path(cesta).resolve().relative_to(KOREN)) + ('/' if slozka else '')
    try:
        return subprocess.run(['git', 'check-ignore', '-q', rel], cwd=KOREN, capture_output=True).returncode == 0
    except OSError:
        return False


def slug(nadpis):
    """Kotva nadpisu jako na GitHubu: malá písmena, bez interpunkce, mezery → pomlčky (diakritika zůstává)."""
    return re.sub(r'[^\w\- ]', '', nadpis.strip().lower()).replace(' ', '-')


def kontrola(md):
    cesta = KOREN / md
    text = cesta.read_text(encoding='utf-8')
    kotvy = set()
    for m in re.finditer(r'^#{1,6}\s+(.+?)\s*#*\s*$', text, re.M):
        zaklad = slug(m.group(1))
        kotva, i = zaklad, 1
        while kotva in kotvy:
            kotva, i = f'{zaklad}-{i}', i + 1
        kotvy.add(kotva)
    chyby = []
    for m in re.finditer(r'\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)', text):
        cil = m.group(1)
        if re.match(r'^[a-z][a-z0-9+.-]*:', cil):  # https:, mailto:…
            continue
        soubor, _, kotva = cil.partition('#')
        if soubor and not (cesta.parent / soubor).exists() and not ignorovana(cesta.parent / soubor, soubor.endswith('/')):
            chyby.append(f'{md}: odkaz vede na neexistující {cil}')
        elif not soubor and kotva and kotva not in kotvy:
            chyby.append(f'{md}: kotva #{kotva} nemá nadpis')
    for m in re.finditer(r'`([\w.\-]+/[\w./\-]*)`', text):
        c = m.group(1)
        prvni = c.split('/')[0]
        if (KOREN / prvni).exists():
            zaklad = KOREN
        elif (cesta.parent / prvni).exists():
            zaklad = cesta.parent
        else:
            continue  # není to cesta (18/18, km/h…)
        if not (zaklad / c.rstrip('/')).exists() and not ignorovana(zaklad / c, c.endswith('/')):
            chyby.append(f'{md}: cesta `{c}` neexistuje')
    return chyby


def main():
    chyby = [ch for md in SOUBORY for ch in kontrola(md)]
    for ch in chyby:
        print(ch)
    print(f'kontrola odkazů: {len(SOUBORY)} soubory, {len(chyby)} chyb')
    return 1 if chyby else 0


if __name__ == '__main__':
    sys.exit(main())
