# Mapy ke stažení a tisku

[Přehled projektu](../README.md)

Složka [`mapy/`](../mapy/) – pro Evropu, Afriku, Asii, Severní Ameriku, Jižní Ameriku, Austrálii a Oceánii a celý svět:

| Číslo | Mapa | Popis |
|---|---|---|
| 01 | Přírodní mapa | reliéf, řeky, jezera a hranice, bez popisků |
| 02 | Vlajková mapa | státy vyplněné vlajkami |
| 03 | Ilustrovaná koláž | příroda, zvířata, památky a lidé |
| 04 | Malovaná mapa | hory, lesy, pouště a moře jako obrázky |
| 05 | **Slepá mapa** | hranice států, řeky, jezera a tečky hlavních měst, bez názvů |
| 06 | **Obrysová mapa** | jen obrysy států a pobřeží – k vybarvení |
| 07 | **Slepá mapa s výškami** | jen Česko: barvy podle nadmořské výšky, řeky a nádrže |

Česko (`mapy/08_Cesko/`) má slepou mapu s kraji, řekami a krajskými městy, obrysovou mapu krajů k vybarvení
a slepou mapu s výškopisem (výšky z Terrarium/AWS).

Mapy 01–04 jsou PNG **3600 × 2400 px, 300 DPI, poměr 3 : 2** (tisk 30 × 20 cm nebo A4 na šířku).
Slepé, obrysové a výšková mapa (05–07) jsou **přesně na A4** (3508 × 2480 px, 300 DPI) a mají i **PDF** (`…_A4.pdf`,
obrázek přes celou stránku, beze ztráty kvality). Mapa jde až ke krajům papíru: podstatná část (státy oblasti, u Česka
celé Česko) je zvětšená tak, aby od kraje papíru zbylo jen 6 mm, kam tiskárny běžně dotisknou, a podle tvaru oblasti
je stránka na šířku, nebo na výšku (Severní a Jižní Amerika). Malé ostrovy bez hlavního města, Havaj a Galapágy výřez
neurčují. Zobrazení je stejné jako u ostatních map téže oblasti, výřez je jen těsnější.
PDF má v dolním rohu drobně šedě `garon.cz/mapy` (krátká adresa stránky Mapy k tisku, v prohlížeči PDF na ni jde
klepnout): vpravo dole, a když je tam pobřeží nebo hranice, vlevo dole. V PNG adresa není. Zapisuje ji `png_do_pdf`
v [`tools/render_slepe_mapy.py`](../tools/render_slepe_mapy.py).

## Stránka Mapy k tisku

[`mapy/index.html`](../mapy/index.html) (na webu `https://garon92.github.io/svet/mapy/`) je obyčejná stránka bez
JavaScriptu se všemi mapami z katalogu: po oblastech, s náhledem, názvem, druhem a formátem a s přímými odkazy na PDF
a PNG. Je pro vyhledávače a pro každého, kdo chce mapy rovnou vytisknout; tlačítko vede zpátky na mapy ke stažení
v glóbu (`?akce=stahovani`). Ručně se needituje – vytváří ji [`tools/build_mapy_stranka.py`](../tools/build_mapy_stranka.py)
z `mapy/katalog.json` a spouští ji `tools/build_katalog.py` i `tools/verze.py`, takže je vždy stejná jako katalog.
Má vlastní Content-Security-Policy (jen obrázky z webu a vložený styl s otiskem sha256) a žádné odkazy ven.
Dole jsou stejné zdroje jako v glóbu a u map Česka OpenStreetMap a výšky.

Mapa webu pro vyhledávače [`sitemap.xml`](../sitemap.xml) uvádí jen glóbus a tuhle stránku (jednotlivé PDF a PNG ne).

## Jak přidat další mapu

1. Ulož PNG do složky oblasti a pojmenuj ho podle vzoru `01_Evropa_07_nazev_mapy_v1.png` (oblast, číslo, název, verze).
   Volitelně přidej PDF se stejným jménem a koncovkou `_A4.pdf`.
2. Pro nový druh mapy doplň český název a popis do slovníku `DRUHY` v `tools/build_katalog.py`.
3. Spusť `python3 tools/build_katalog.py` z kořene projektu. Vytvoří náhledy, aktualizuje `mapy/katalog.json`
   a stránku Mapy k tisku `mapy/index.html`.
4. Commit + push – GitHub Pages web za chvíli aktualizuje.
