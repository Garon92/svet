#!/usr/bin/env python3
"""Kontrola odkazů v dokumentaci (A028).

V README.md, docs/*.md a assets/vendor/README.md musí odkazy [text](cesta) vést na existující soubor nebo složku.
Kotva v odkazu na Markdown musí odpovídat nadpisu v cílovém souboru. Cesty v `zpětných uvozovkách`
(tools/verze.py, assets/vendor/…) se kontrolují taky, když první část cesty existuje v kořeni repozitáře
nebo vedle dokumentu. Šablony jako data/dino/<číslo>.png se přeskočí. Spouští se při nasazení (balíček webu).
"""
import re
import subprocess
import sys
from pathlib import Path
from urllib.parse import unquote, urlsplit

KOREN = Path(__file__).resolve().parent.parent


def ignorovana(cesta, slozka=False):
    """Cesta, kterou git záměrně nesleduje (.gitignore – třeba stažené zdroje v tools/zdroje/): na GitHubu není, nekontroluje se.
    Složka se gitu předá s lomítkem na konci – vzor „tools/zdroje/“ platí jen pro složky."""
    try:
        rel = str(Path(cesta).resolve().relative_to(KOREN)) + ('/' if slozka else '')
        return subprocess.run(['git', 'check-ignore', '-q', rel], cwd=KOREN, capture_output=True).returncode == 0
    except (OSError, ValueError):
        return False


def slug(nadpis):
    """Kotva nadpisu jako na GitHubu: malá písmena, bez interpunkce, mezery → pomlčky (diakritika zůstává)."""
    return re.sub(r'[^\w\- ]', '', nadpis.strip().lower()).replace(' ', '-')


def kotvy_nadpisu(text):
    kotvy = set()
    for m in re.finditer(r'^#{1,6}\s+(.+?)\s*#*\s*$', text, re.M):
        zaklad = slug(m.group(1))
        kotva, i = zaklad, 1
        while kotva in kotvy:
            kotva, i = f'{zaklad}-{i}', i + 1
        kotvy.add(kotva)
    return kotvy


def kontrola(md):
    cesta = KOREN / md
    text = cesta.read_text(encoding='utf-8')
    chyby = []
    for m in re.finditer(r'\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)', text):
        cil = m.group(1)
        odkaz = urlsplit(cil)
        if odkaz.scheme or odkaz.netloc:
            continue
        soubor = unquote(odkaz.path)
        cilova_cesta = cesta.parent / soubor if soubor else cesta
        if not cilova_cesta.exists():
            if not ignorovana(cilova_cesta, soubor.endswith('/')):
                chyby.append(f'{md}: odkaz vede na neexistující {cil}')
        elif odkaz.fragment and cilova_cesta.suffix.lower() == '.md' and cilova_cesta.is_file():
            obsah = cilova_cesta.read_text(encoding='utf-8') if soubor else text
            if unquote(odkaz.fragment) not in kotvy_nadpisu(obsah):
                chyby.append(f'{md}: odkaz {cil} nemá odpovídající nadpis')
    for m in re.finditer(r'`([\w.\-]+/[\w./\-]*)`', text):
        c = m.group(1)
        prvni = c.split('/')[0]
        if prvni in {'.', '..'}:
            zaklad = cesta.parent
        elif (KOREN / prvni).exists():
            zaklad = KOREN
        elif (cesta.parent / prvni).exists():
            zaklad = cesta.parent
        else:
            continue  # není to cesta (18/18, km/h…)
        if not (zaklad / c.rstrip('/')).exists() and not ignorovana(zaklad / c, c.endswith('/')):
            chyby.append(f'{md}: cesta `{c}` neexistuje')
    return chyby


def main():
    dokumentace = sorted(cesta.relative_to(KOREN) for cesta in (KOREN / 'docs').glob('*.md'))
    soubory = ['README.md', *dokumentace, 'assets/vendor/README.md']
    chyby = [ch for md in soubory for ch in kontrola(md)]
    for ch in chyby:
        print(ch)
    print(f'kontrola odkazů: počet souborů {len(soubory)}, počet chyb {len(chyby)}')
    return 1 if chyby else 0


if __name__ == '__main__':
    sys.exit(main())
