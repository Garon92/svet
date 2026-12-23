# Živá planeta – data tří výprav

Kliknutím na oblast stáhneš úplný soubor, ze kterého hra staví scénu.
Výřez měří 2 560 × 2 560 m. Uprostřed se dá prozkoumat čtverec 2 × 2 km.
Okraj široký 280 m doplňuje výhled za jeho hranicí. Za ním navazuje řidší síť reliéfu.
Při delším letu se načte [sousední oblast](../../docs/planeta-online.md). Stejný dokument
popisuje i původ a sestavení přehledového souboru `etopo.bin`.
[Fotografické materiály](../../docs/planeta-priroda.md) pro krajinu a zástavbu
jsou uložené v `povrchy.bin` a dostupné i v režimu bez internetu.

| Výřez ke stažení | Budovy | Z toho s výškou v mapě | Úseky cest | Velikost po gzip |
| --- | ---: | ---: | ---: | ---: |
| [Praia Vermelha, Rio de Janeiro](https://garon92.github.io/svet/data/planeta/rio.json) | 1 023 | 420 | 772 | 195 KiB |
| [Fort Kochi, Indie](https://garon92.github.io/svet/data/planeta/kochi.json) | 5 073 | 11 | 666 | 223 KiB |
| [Jezero Naivasha, Keňa](https://garon92.github.io/svet/data/planeta/naivasha.json) | 1 047 | 0 | 123 | 130 KiB |

Počty platí pro celý výřez včetně okraje. Velikosti vycházejí z místní komprese gzip.
Rozsah přenosu záleží na webovém serveru a mezipaměti.
Rozpočet jednoho připraveného výřezu je 1,5 MB JSON, 256 KiB po gzip, 6 000 budov a 1 000 úseků cest.

## Průchody a hradby celého světa

Složka [zdi](zdi) obsahuje 194 malých binárních souborů s průchody domy a městskými hradbami.
Je to odvozená databáze © [přispěvatelé OpenStreetMap](https://www.openstreetmap.org/copyright) pod
[Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Obsah, formát a sestavení popisuje
[dokument o zdech](../../docs/planeta-zdi.md) a [nástroj](../../tools/build_planeta_zdi.py), který soubory vytváří.

## Původ, změny a licence

**Mapová databáze © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).**
Odvozenou databázi v každém výřezu nabízíme pod [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
Strojově čitelnou kopii lze získat zdarma z odkazů nahoře nebo [přímo z repozitáře](https://github.com/Garon92/svet/tree/main/data/planeta).
Kódu hry ani práv k původním samostatným vrstvám se tím licence nemění.

- [Overpass, OpenStreetMap France](https://overpass.openstreetmap.fr/api/interpreter) poskytl snímky z 20. 12. 2026.
  Stav databáze je pro Rio z 05:03:21 UTC, pro Indii a Keňu z 05:02:11 UTC.
  Převádíme souřadnice do metrů, ořezáváme trasy a plochy, zjednodušujeme tvary
  a zaokrouhlujeme na desetiny metru. Budovy používají jednoduché uzavřené půdorysy
  od 6 m² se středem ve výřezu na souši. Vícedílné stavby mohou chybět.
  Šířku cesty bez údaje odvozujeme z její třídy. OSM udává i dvě trasy lanovky na
  Cukrovou homoli ([první](https://www.openstreetmap.org/way/29189291),
  [druhá](https://www.openstreetmap.org/way/29189293)). Kabiny, jejich pohyb, výšku lan a podpěry vytváří hra.
- [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) z AWS, přístup 20. 12. 2026,
  Terrarium v přiblížení 13. Pro tyto oblasti používáme globální zdroje ve veřejné doméně
  podle [přehledu pro jednotlivé země a měřítka](https://github.com/tilezen/joerd/blob/master/docs/data-sources.md)
  a [licencí Mapzenu](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).
  SRTM and GMTED2010 data courtesy of the U.S. Geological Survey. Global ETOPO1 terrain data by NOAA.
  Výšky mezi pixely interpolujeme. V zastavěných oblastech tlumíme otisk střech a v Riu
  korigujeme pět vrcholů podle hodnot `ele` v OSM. Samotný rastr v oblasti
  [Pão de Açúcar](https://www.openstreetmap.org/node/34582421) dosahoval jen asi 305 m.
  Po korekci vrchol dosahuje 392 m. Tvar skály je přibližný.
- **© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium.**
  Zanaga et al. (2022), [ESA WorldCover 10 m 2021 v200](https://doi.org/10.5281/zenodo.7254221),
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Z původní vrstvy](https://esa-worldcover.org/en/data-access)
  čteme výřezy z dlaždic S24W045, N09E075 a S03E036. Převzorkování ponechává původní
  čísla tříd pokryvu. Poloha jednotlivých stromů, jejich druh a výška jsou odhady.
- Hranice vody vychází z pobřeží a vodních ploch OSM včetně ostrovů.
  Upravujeme výšku břehu a sklon písku, hloubku pod hladinou odhadujeme podle vzdálenosti od břehu.
  V pobřežních balíčcích omezujeme dno moře i za hranicí výřezu na hloubku 12 metrů.
  Tím odstraňujeme také chybné hodnoty pod −14 km v dlaždici `13/5829/3867` západně od Kochi.
  Pro jezero používáme referenční výšku [1 884 m](https://nema.go.ke/wp-content/uploads/2025/03/KENGEN-GREEN-ENERGY-PARK-FINAL-SEA-REPORT_v1-min.pdf#page=88).
  Skutečná hladina kolísá. Tyto údaje nejsou vhodné k navigaci.

## Formát 1

- `origin` je délka a šířka ve stupních WGS84. Souřadnice `[x,z]` jsou místní metry
  na východ a na jih od středu. `spawn` je doporučený bod přistání.
- `heights` a `cover` mají po 321 × 321 hodnotách, po řádcích od severozápadu.
  Rozteč `step` je 8 m. Zdrojový reliéf má rozlišení zhruba 30 m.
  K výšce v metrech se pro údaj nad mořem přičte `waterLevel`. Záporná hodnota v síti označuje vodu.
- `dalka` má 161 × 161 nadmořských výšek v celých metrech včetně překryvu se středem.
  Rozteč je 64 m. Vnější okraj leží 5 120 m od středu na každou stranu.
  Je to zjednodušený reliéf z Mapzenu pro dokreslení obzoru. Kolize využívají výhradně podrobnou síť.
- `buildings`, `roads`, `areas` a `lanovky` používají body `p`. Polygony neopakují první bod.
  `id` je číslo cesty OSM. Po oříznutí může jedna cesta tvořit víc úseků.
  U budov `h > 0` znamená výšku z OSM v metrech. Při `h = 0` pomůže volitelný počet pater `levels`.
  U cest je `w` šířka v metrech.
- `sources` obsahuje datum snímku OSM, otisky SHA-256 vstupního XML a každé dlaždice PNG
  a otisk bajtů výsledné vrstvy ESA. Verzi výsledku určuje obsah JSON a revize v Gitu.

## Obnova a kontrola

Spusť v kořeni repozitáře v prostředí s [knihovnami pro přípravu dat](../../tools/requirements.txt).

```sh
cache="$(mktemp -d)"
python3 tools/build_planeta.py "$cache" --site rio
python3 tools/build_planeta.py "$cache"
python3 tools/test_planeta_data.py
```

[Generátor](../../tools/build_planeta.py) a [čtečka pokryvu](../../tools/build_planeta_cover.py)
opakovaně používají místní kopie vstupů. Nová prázdná složka načte aktuální snímky.
Veřejný Overpass používáme pro jednotlivé malé výřezy. Při hromadném zpracování je vhodnější
[regionální export](https://download.geofabrik.de/). Žádný dotaz na Overpass neběží při hraní.

Kontrola při sestavení odmítne neúplná data, vadné polygony nebo přistání příliš blízko budov či vody.
Porovnává také vodní plochy s klasifikací ESA. U těchto snímků se označení vody liší v 1,4 % bodů
v Riu, 1,8 % v Indii a 3,4 % v Keni. Odchylka zachycuje i rozdílné datum a rozlišení podkladů.
Po sestavení ze stejných uložených vstupů byly všechny tři JSON bajtově shodné.
[Samostatný test](../../tools/test_planeta_data.py) funguje i bez externích knihoven
a bez připojení. Ověřuje rozpočty, souřadnice, výšky, vodu, umístění přistání,
orientaci obvodů budov, průniky hran a počet tras lanovky.

Malé soubory `chm-v2.bin`, `gem-15-v1.1.bin` a `open-buildings/v1-2023.bin`
obsahují rejstříky pro podrobnější výřezy v online režimu. Původ dat, způsob výběru
a [obnovu rejstříků](../../docs/planeta-podrobnosti.md#přenos-obnova-katalogů-a-test)
popisuje dokumentace k podrobným vrstvám.

[Další prověřené zdroje a jejich omezení](../../docs/planeta-zdroje.md)
