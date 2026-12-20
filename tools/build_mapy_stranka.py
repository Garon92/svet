#!/usr/bin/env python3
"""Stránka Mapy k tisku (mapy/index.html) z katalogu map mapy/katalog.json.

Obyčejné HTML bez JavaScriptu – pro vyhledávače, pro tisk a pro každého, kdo chce mapy rovnou bez glóbu:
mapy po oblastech v pořadí katalogu, u každé náhled z mapy/nahledy, název, druh a formát a přímé odkazy na PDF a PNG.
Vlastní Content-Security-Policy povolí jen obrázky z tohoto webu a vložený styl (otisk sha256 se počítá tady),
odkazy ven stránka nemá (rodičovský zámek z glóbu na ni nedosáhne). Výstup je pokaždé stejný (žádné datum),
takže opakované spuštění nic nezmění, dokud se nezmění katalog.

Spouští ji tools/build_katalog.py po sestavení katalogu a tools/verze.py před nasazením.
Samostatně: python3 tools/build_mapy_stranka.py
"""
import base64
import hashlib
import html
import json
import re
from pathlib import Path

KOREN = Path(__file__).resolve().parent.parent
KATALOG = KOREN / 'mapy' / 'katalog.json'
VYSTUP = KOREN / 'mapy' / 'index.html'
ADRESA = 'https://garon92.github.io/svet/'

NADPIS = 'Mapy k tisku: slepé, vlajkové a přírodní mapy zdarma'
POPIS = ('Slepé a obrysové mapy světadílů, celého světa a Česka na A4 v PDF i PNG a velké přírodní, vlajkové '
         'a malované mapy k vytištění zdarma. Z atlasu Glóbus – atlas světa česky.')
# Stejné zdroje jako pod mapami ke stažení v glóbu (index.html, dialog #stahovani) a u Česka OpenStreetMap
# a výšky (README.md, tools/render_slepe_mapy.py). Jen text – stránka nemá odkazy ven.
ZDROJE = ('Mapy: Natural Earth (volné dílo), vlajky flagcdn.com, koláže vytvořené AI. '
          'Mapy Česka: © přispěvatelé OpenStreetMap (ODbL, openstreetmap.org/copyright), výšky Mapzen Terrain Tiles. '
          'Tisk: celý obrázek bez ořezu.')
# „Slepá mapa Evropy“: 2. pád oblasti do názvu mapy. Oblast, která tu chybí, dostane „Slepá mapa – Oblast“.
KOHO = {
    '01_Evropa': 'Evropy', '02_Afrika': 'Afriky', '03_Asie': 'Asie', '04_Severni_Amerika': 'Severní Ameriky',
    '05_Jizni_Amerika': 'Jižní Ameriky', '06_Australie_a_Oceanie': 'Austrálie a Oceánie', '07_Cely_svet': 'světa',
    '08_Cesko': 'Česka',
}

STYL = """
:root { color-scheme: dark; --vesmir: #030916; --panel-svetly: rgba(166, 199, 255, 0.085); --cara: rgba(169, 203, 255, 0.17);
  --text: #f4f8ff; --text-tlumeny: #b2c5e0; --akcent: #65d8ff; --akcent-tmavy: #0e6eb0;
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", "Helvetica Neue", Arial, sans-serif; }
* { box-sizing: border-box; }
body { margin: 0; color: var(--text); line-height: 1.5; -webkit-font-smoothing: antialiased;
  background: radial-gradient(ellipse at 50% -20%, rgba(28, 141, 216, 0.3), transparent 60%), var(--vesmir); }
.obal { max-width: 1180px; margin: 0 auto; padding: 18px 18px 40px; }
a { color: var(--akcent); }
a:focus-visible { outline: 2px solid var(--akcent); outline-offset: 2px; }
.zpet { margin: 0 0 14px; font-size: 14px; }
.zpet a { font-weight: 600; text-decoration: none; }
h1 { margin: 0 0 10px; font-size: clamp(24px, 4vw, 34px); line-height: 1.2; }
.uvod { max-width: 780px; margin: 0 0 14px; color: #d6e0ec; }
.v-atlasu { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; margin: 0 0 18px; color: var(--text-tlumeny); font-size: 14px; }
.tlacitko { display: inline-block; padding: 10px 18px; border-radius: 11px; font-weight: 800; text-decoration: none;
  background: linear-gradient(180deg, #ffd45c, #f0a92a); color: #2a1a00; }
nav ul { display: flex; flex-wrap: wrap; gap: 8px; margin: 0; padding: 0; list-style: none; }
nav a { display: inline-block; padding: 7px 13px; border: 1px solid var(--cara); border-radius: 999px; background: var(--panel-svetly);
  color: var(--text); font-size: 14px; font-weight: 600; text-decoration: none; }
nav a:hover, .soubory a:hover { border-color: var(--akcent); }
section { margin-top: 30px; scroll-margin-top: 12px; }
h2 { margin: 0 0 12px; font-size: 22px; }
.mrizka { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(250px, 100%), 1fr)); gap: 14px; margin: 0; padding: 0; list-style: none; }
.karta { display: flex; flex-direction: column; overflow: hidden; border: 1px solid var(--cara); border-radius: 14px; background: var(--panel-svetly); }
.nahled { display: block; aspect-ratio: 3 / 2; background: #0a0f1a; }
.nahled img { display: block; width: 100%; height: 100%; object-fit: cover; }
.a4 .nahled img { padding: 8px; object-fit: contain; }
.text { flex: 1; padding: 10px 12px 4px; }
h3 { margin: 0 0 2px; font-size: 16px; line-height: 1.3; }
.text p { margin: 0 0 4px; color: #c3cfdc; font-size: 13px; line-height: 1.4; }
.text .druh { color: var(--text-tlumeny); font-size: 12px; }
.soubory { display: flex; flex-wrap: wrap; gap: 6px; margin: 0; padding: 8px 12px 12px; }
.soubory a { padding: 8px 12px; border: 1px solid rgba(255, 255, 255, 0.2); border-radius: 9px; background: var(--akcent-tmavy); color: #fff;
  font-size: 13.5px; font-weight: 700; text-decoration: none; }
.soubory a.druhotne { border-color: var(--cara); background: transparent; color: var(--text); }
footer { margin-top: 36px; padding-top: 14px; border-top: 1px solid var(--cara); color: var(--text-tlumeny); font-size: 13px; }
footer p { margin: 0 0 6px; }
"""


def rozmer_webp(cesta):
    """Šířka a výška obrázku WebP z hlavičky (VP8, VP8L i VP8X) – bez knihovny, ať skript nic nepotřebuje."""
    with open(cesta, 'rb') as f:
        d = f.read(30)
    if len(d) < 30 or d[:4] != b'RIFF' or d[8:12] != b'WEBP':
        return None
    druh = d[12:16]
    if druh == b'VP8X':
        return 1 + int.from_bytes(d[24:27], 'little'), 1 + int.from_bytes(d[27:30], 'little')
    if druh == b'VP8 ':
        return int.from_bytes(d[26:28], 'little') & 0x3FFF, int.from_bytes(d[28:30], 'little') & 0x3FFF
    if druh == b'VP8L':
        b = int.from_bytes(d[21:25], 'little')
        return (b & 0x3FFF) + 1, ((b >> 14) & 0x3FFF) + 1
    return None


def mb(x):
    """2.7 → „2,7 MB“, 3.0 → „3 MB“ – jako cislo1 v glóbu (Intl.NumberFormat cs-CZ, nejvýš jedno desetinné místo)."""
    return f'{x:.1f}'.rstrip('0').rstrip('.').replace('.', ',') + ' MB'


def nazev_mapy(m, oblast):
    """„Slepá mapa“ + Evropa → „Slepá mapa Evropy“, „Slepá mapa s výškami“ + Česko → „Slepá mapa Česka s výškami“."""
    koho = KOHO.get(oblast['slozka'])
    if koho:
        n = re.sub(r'^(.*?\b(?:mapa|koláž))(?=\s|$)', lambda x: f'{x[1]} {koho}', m['nazev'], count=1)
        if n != m['nazev']:
            return n
    return f"{m['nazev']} – {oblast['nazev']}"


def kotva(slozka):
    """01_Evropa → evropa, 06_Australie_a_Oceanie → australie-a-oceanie."""
    return re.sub(r'^\d+_', '', slozka).lower().replace('_', '-')


def v_mapach(cesta):
    """Cesty v katalogu jsou od kořene webu (mapy/01_Evropa/…), stránka leží v mapy/."""
    return cesta[len('mapy/'):] if cesta.startswith('mapy/') else f'../{cesta}'


def karta(m, oblast):
    e = html.escape
    a4 = (m.get('format') or '').startswith('A4')
    nazev = nazev_mapy(m, oblast)
    rozmer = rozmer_webp(KOREN / m['nahled'])
    sirka_vyska = f' width="{rozmer[0]}" height="{rozmer[1]}"' if rozmer else ''
    format_ = m['format'] if a4 else f"30 × 20 cm, {m['dpi']} DPI"
    odkazy = []
    if m.get('pdf'):
        pdf = f'PDF · {mb(m["pdf_mb"])}'
        odkazy.append(f'<a href="{e(v_mapach(m["pdf"]))}" aria-label="{e(nazev)} – {pdf} (na A4)">{pdf}</a>')
    druhotne = ' class="druhotne"' if m.get('pdf') else ''
    png = f'PNG · {mb(m["png_mb"])}'
    odkazy.append(f'<a{druhotne} href="{e(v_mapach(m["png"]))}" aria-label="{e(nazev)} – {png} ({e(m["px"])} px)">{png}</a>')
    return (
        f'<li class="karta{" a4" if a4 else ""}">\n'
        f'<a class="nahled" href="{e(v_mapach(m["nahled_velky"]))}"><img src="{e(v_mapach(m["nahled"]))}"{sirka_vyska} '
        f'alt="Větší náhled: {e(nazev)}" loading="lazy" decoding="async"></a>\n'
        f'<div class="text"><h3>{e(nazev)}</h3>\n'
        f'<p class="druh">{e(m["nazev"])} · {e(format_)}</p>\n'
        f'<p>{e(m["popis"])}</p></div>\n'
        f'<p class="soubory">{" ".join(odkazy)}</p>\n'
        f'</li>'
    )


def stranka(katalog):
    e = html.escape
    oblasti = [o for o in katalog['oblasti'] if o.get('mapy')]
    sekce = []
    for o in oblasti:
        # Jako v glóbu: mapy přesně na A4 napřed, pak velké obrázky (pořadí z katalogu zůstane).
        mapy = sorted(o['mapy'], key=lambda m: not (m.get('format') or '').startswith('A4'))
        k = kotva(o['slozka'])
        sekce.append(
            f'<section id="{k}" aria-labelledby="h-{k}">\n<h2 id="h-{k}">{e(o["nazev"])}</h2>\n<ul class="mrizka">\n'
            + '\n'.join(karta(m, o) for m in mapy)
            + '\n</ul>\n</section>')
    styl = STYL.strip()
    otisk = base64.b64encode(hashlib.sha256(styl.encode()).digest()).decode()
    navigace = '\n'.join(f'<li><a href="#{kotva(o["slozka"])}">{e(o["nazev"])}</a></li>' for o in oblasti)
    return f"""<!doctype html>
<html lang="cs">
<head>
<meta charset="utf-8">
<!-- Vytváří tools/build_mapy_stranka.py z mapy/katalog.json – needitovat ručně. -->
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self'; style-src 'sha256-{otisk}'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(NADPIS)} · Glóbus</title>
<meta name="description" content="{e(POPIS)}">
<link rel="canonical" href="{ADRESA}mapy/">
<meta name="theme-color" content="#050a14">
<meta property="og:type" content="website">
<meta property="og:locale" content="cs_CZ">
<meta property="og:url" content="{ADRESA}mapy/">
<meta property="og:title" content="{e(NADPIS)}">
<meta property="og:description" content="{e(POPIS)}">
<meta property="og:image" content="{ADRESA}assets/nahled.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Glóbus s českými názvy států">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="../assets/ikona.svg" type="image/svg+xml">
<style>{styl}</style>
</head>
<body>
<div class="obal">
<header>
<p class="zpet"><a href="../">← Glóbus – atlas světa česky</a></p>
<h1>{e(NADPIS)}</h1>
<p class="uvod">Slepé a obrysové mapy jsou přesně na A4 – PDF stačí vytisknout, celý obrázek bez ořezu. Přírodní, vlajkové
a malované mapy a ilustrované koláže jsou velké obrázky PNG na plakát, do sešitu nebo k promítání. Klepnutím na náhled
se otevře větší.</p>
<p class="v-atlasu"><a class="tlacitko" href="../?akce=stahovani">Mapy ke stažení v Glóbusu</a>
<span>V glóbu jde oblast ukázat na mapě a vytisknout i vlastní výřez.</span></p>
<nav aria-label="Oblasti">
<ul>
{navigace}
</ul>
</nav>
</header>
<main>
{chr(10).join(sekce)}
</main>
<footer>
<p>{e(ZDROJE)}</p>
<p><a href="../">Glóbus – atlas světa česky</a> · <a href="../?akce=stahovani">mapy ke stažení v Glóbusu</a></p>
</footer>
</div>
</body>
</html>
"""


def main():
    katalog = json.loads(KATALOG.read_text(encoding='utf-8'))
    text = stranka(katalog)
    stary = VYSTUP.read_text(encoding='utf-8') if VYSTUP.exists() else None
    if text != stary:
        VYSTUP.write_text(text, encoding='utf-8')
    pocet = sum(len(o.get('mapy', [])) for o in katalog['oblasti'])
    print(f'Stránka map k tisku: {VYSTUP.relative_to(KOREN)} ({pocet} map{"" if text != stary else ", beze změny"})')


if __name__ == '__main__':
    main()
