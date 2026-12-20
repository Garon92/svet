#!/usr/bin/env python3
"""Projde složku mapy/, vytvoří náhledy a katalog mapy/katalog.json pro web.

Novou mapu přidáš tak, že PNG (300 DPI; plakát 3600 × 2400 px, nebo přesně A4 3508 × 2480 px)
uložíš do složky oblasti, např. mapy/01_Evropa/01_Evropa_07_neco_v1.png, a spustíš:
    python3 tools/build_katalog.py
Volitelné PDF pro A4 se jmenuje stejně, jen s příponou _A4.pdf. Formát (A4 na šířku / na výšku, 3 : 2)
se pozná z rozměrů obrázku.
"""
import json
import re
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
MAPY = ROOT / 'mapy'
NAHLEDY = MAPY / 'nahledy'

OBLASTI = [
    ('01_Evropa', 'Evropa'), ('02_Afrika', 'Afrika'), ('03_Asie', 'Asie'),
    ('04_Severni_Amerika', 'Severní Amerika'), ('05_Jizni_Amerika', 'Jižní Amerika'),
    ('06_Australie_a_Oceanie', 'Austrálie a Oceánie'), ('07_Cely_svet', 'Celý svět'), ('08_Cesko', 'Česko'),
]
DRUHY = {
    'mapa': ('Přírodní mapa', 'Reliéf, řeky, jezera a hranice států – bez popisků.'),
    'vlajkova_mapa': ('Vlajková mapa', 'Státy vyplněné jejich vlajkami.'),
    'kolaz': ('Ilustrovaná koláž', 'Příroda, zvířata, památky a lidé.'),
    'mapa_hory_a_stromy': ('Malovaná mapa', 'Hory, lesy, pouště a moře jako obrázky.'),
    'slepa_mapa': ('Slepá mapa', 'Hranice, řeky, jezera a tečky hlavních měst – bez názvů.'),
    'obrysova_mapa': ('Obrysová mapa', 'Jen obrysy států a pobřeží – k vybarvení.'),
    'slepa_mapa_vyskova': ('Slepá mapa s výškami', 'Barvy podle nadmořské výšky, řeky a nádrže – k učení hor a nížin.'),
}
# U Česka jsou místo států kraje.
DRUHY_OBLAST = {
    '08_Cesko': {
        'slepa_mapa': ('Slepá mapa', 'Kraje, řeky, nádrže a tečky krajských měst – bez názvů.'),
        'obrysova_mapa': ('Obrysová mapa', 'Jen obrysy krajů – k vybarvení.'),
    },
}
def format_mapy(w, h):
    """Jak je obrázek velký na papír: přesně A4 (na šířku / na výšku), nebo plakát 3 : 2."""
    if abs(w / h - 297 / 210) < 0.01:
        return 'A4 na šířku'
    if abs(h / w - 297 / 210) < 0.01:
        return 'A4 na výšku'
    if abs(w / h - 1.5) < 0.01:
        return '3 : 2'
    return f'{w} : {h}'


PATTERN = re.compile(r'^(?P<folder>\d\d_[A-Za-z_]+?)_(?P<num>\d\d)_(?P<druh>[a-z_]+?)_v(?P<ver>\d+)$')


def main():
    NAHLEDY.mkdir(parents=True, exist_ok=True)
    katalog = {'oblasti': []}
    for folder, nazev in OBLASTI:
        mapy = []
        for png in sorted((MAPY / folder).glob('*.png')):
            m = PATTERN.match(png.stem)
            if not m:
                print('  přeskočeno (neznámý název):', png.name)
                continue
            druh = m['druh']
            titul, popis = DRUHY_OBLAST.get(folder, {}).get(druh) or DRUHY.get(druh, (druh.replace('_', ' ').capitalize(), ''))
            with Image.open(png) as im:
                w, h = im.size
                dpi = round(im.info.get('dpi', (0, 0))[0] or 0)
                # Náhledy jako WebP (A006) – o pětinu menší než JPG; Safari je umí od iOS 14.
                small, big = NAHLEDY / f'{png.stem}_m.webp', NAHLEDY / f'{png.stem}_v.webp'
                if not small.exists() or small.stat().st_mtime < png.stat().st_mtime:
                    rgb = im.convert('RGB')
                    v = rgb.copy()
                    v.thumbnail((1500, 1500) if w < 1.45 * h else (1500, 1000), Image.LANCZOS)
                    v.save(big, quality=80, method=6)
                    rgb.thumbnail((480, 480) if w < 1.45 * h else (480, 320), Image.LANCZOS)
                    rgb.save(small, quality=80, method=6)
            pdf = png.with_name(png.stem + '_A4.pdf')
            mapy.append({
                'cislo': m['num'], 'druh': druh, 'nazev': titul, 'popis': popis, 'verze': int(m['ver']),
                'png': png.relative_to(ROOT).as_posix(), 'png_mb': round(png.stat().st_size / 1e6, 1),
                'pdf': pdf.relative_to(ROOT).as_posix() if pdf.exists() else None,
                'pdf_mb': round(pdf.stat().st_size / 1e6, 1) if pdf.exists() else None,
                'nahled': small.relative_to(ROOT).as_posix(), 'nahled_velky': big.relative_to(ROOT).as_posix(),
                'px': f'{w} × {h}', 'dpi': dpi, 'format': format_mapy(w, h),
            })
        katalog['oblasti'].append({'slozka': folder, 'nazev': nazev, 'mapy': mapy})
        print(f'  {nazev}: {len(mapy)} map')
    (MAPY / 'katalog.json').write_text(json.dumps(katalog, ensure_ascii=False, indent=1))
    print('Hotovo: mapy/katalog.json')
    # Stránka Mapy k tisku (mapy/index.html) ze stejného katalogu – bez JavaScriptu, pro vyhledávače a tisk.
    import build_mapy_stranka
    build_mapy_stranka.main()


if __name__ == '__main__':
    main()
