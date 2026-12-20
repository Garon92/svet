# Živá planeta mimo připravené výpravy

Volba **Přistát tady** na glóbu otevře kolem zvoleného bodu jednu oblast o rozměru 2 × 2 km. V [modulu pro online přistání](../assets/planeta/online.js) se na vyžádání připraví také 280 m okolního terénu na každé straně. Pro cestu dál je třeba vybrat další místo na glóbu. U pólů za 85° severně i jižně režim není dostupný.

## Co je v mapě a co hra odhaduje

- [Mapzen Terrain Tiles na AWS](https://registry.opendata.aws/terrain-tiles/) poskytují reliéf. Worker čte PNG Terrarium stejně jako [atlas](../assets/vyska.js). Mezi středy sousedních pixelů interpoluje výšku do sítě 321 × 321 bodů s krokem 8 m. Podrobnost měření závisí na [zdroji, oblasti a úrovni přiblížení](https://github.com/tilezen/joerd/blob/master/docs/data-sources.md). Platí [licence příslušných podkladů](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). Ověřeno 20. 12. 2026.
- [OpenFreeMap](https://openfreemap.org/), [© OpenMapTiles](https://openmaptiles.org/docs/schema/) a [© přispěvatelé OpenStreetMap](https://www.openstreetmap.org/copyright) dodávají vektorovou mapu. Při vstupu se čte [TileJSON](https://tiles.openfreemap.org/planet) s označením aktuálního vydání. Data OSM podléhají [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). [Postup zpracování](../assets/planeta/online.js) je veřejný, úpravy mapových dat jsou k dispozici za stejných podmínek ODbL 1.0. Schéma OpenMapTiles má licenci CC BY. Prohlížeč pro zobrazení konkrétního místa posílá poskytovatelům čísla dlaždic. Nespouští hromadný sběr okolních měst. Viz [podmínky OpenFreeMap](https://openfreemap.org/tos/).
- Půdorysy mohou být sloučené, na okrajích dlaždic rozdělené a bez vnitřních dvorů. Výška `render_height` je odhad i tehdy, když ji dodá mapa. Pokud chybí, odhadne ji [generátor](../assets/planeta/svet.js). Základem silnic jsou jejich osy. Šířku určuje třída cesty. Chybí výškové oddělení mostů a tunely.
- Kódy v poli `cover` se řídí třídami z [připravených výprav](planeta-zdroje.md). V online režimu je odvozujeme z polygonů využití půdy, pokryvu a vody v OpenMapTiles. Nula označuje místo bez určeného pokryvu. Třídy nemusí zachytit jednotlivé stromy, vzhled budov ani přesný druh vegetace. Ve vysokých zeměpisných šířkách se kvůli měřítku načítá menší přiblížení. Pod úrovní 13 v dodávaných dlaždicích chybějí budovy.
- Mapa určuje obrys vody, pokud ho obsahuje. Hra má jedinou vodní hladinu. U moře je to nula, ve vnitrozemí medián výšek pod vodními plochami. Výška břehu a dna se přizpůsobí hladině. Pokud by jezero zaplavilo více než 20 m hluboké údolí, hra dá přednost reliéfu a hladinu vynechá. Více nádrží v různých výškách ani spád řeky takto přesně zachytit nelze.

## Limity pro jedno přistání

| Fáze | Rozpočet | Při výpadku |
| --- | --- | --- |
| Výšková mapa | 1 až 4 PNG, do 1,2 MB, síťový limit 6 s | Přistání se zastaví a hráč může vybrat připravenou výpravu. Stejně se postupuje bez podpory OffscreenCanvas a createImageBitmap ve workeru. |
| Vektorová mapa | TileJSON a nejvýše 9 PBF, do 8 MB, síťový limit 3,6 s | Chybějící dlaždice se přeskočí. Při úplném výpadku zbývá terén včetně vody odvozené z výšky vůči moři. U proláklin a jezer může být výsledek chybný. |
| Geometrie | 4 800 půdorysů do 44 000 vrcholů, 3 200 cest do 23 000 vrcholů | Prioritu mají blízké objekty, velké bloky a hlavní silnice. Na okraji hustě zastavěného města může část geometrie chybět. |

Obě síťové fáze následují po sobě, každá má nejvýše čtyři souběžné požadavky. Limit se kontroluje po blocích rozbalených dat. Při překročení se čtení přeruší. V `meta` najdeš přiblížení `terrainZoom` a `vectorZoom`, skutečný a očekávaný počet vektorových dlaždic `vectorLoaded` a `vectorTiles`, vydání OpenFreeMap `version`, objem přečtených bajtů `bytes` a příznak zjednodušení `limited`.

## Ověření a knihovny

Dne 20. 12. 2026 načetl modulový worker v Chromiu centrum Prahy (14,4232° v. d., 50,087° s. š.) ze 4 PNG a 9 PBF vydání `20261214_190122_pt`. Zpracoval 4 602 186 bajtů a vypočetl hladinu 188 m. Při simulaci nedostupnosti OpenFreeMap vedle 180. poledníku použil obě strany datumové hranice a vrátil samotný terén. Při nedostupnosti AWS a při pokusu o přistání na 86° s. š. vrátil srozumitelnou chybu.

[Lokální dekodér PBF a ořez geometrie](../assets/vendor/vektor/vektor.js) má vedle sebe [licence závislostí](../assets/vendor/vektor/LICENSE.txt). Při obnově spusť v prázdné pracovní složce mimo repozitář následující příkazy a zkopíruj výstup včetně licencí do `assets/vendor/vektor/`.

```sh
npm install --no-audit --no-fund @mapbox/vector-tile@3.0.0 @mapbox/point-geometry@1.1.0 pbf@5.2.1 lineclip@2.0.0 esbuild@0.28.2
printf '%s\n' 'export { VectorTile, classifyRings } from "@mapbox/vector-tile";' \
  'export { PbfReader } from "pbf";' 'export { clipPolygon, clipPolyline } from "lineclip";' |
  node_modules/.bin/esbuild --bundle --format=esm --minify --target=es2020 \
  --banner:js='/*! @mapbox/vector-tile 3.0.0, @mapbox/point-geometry 1.1.0, pbf 5.2.1, lineclip 2.0.0 | see LICENSE.txt */' --outfile=vektor.js
for p in @mapbox/vector-tile @mapbox/point-geometry pbf lineclip; do
  node -p "const p=require('./node_modules/$p/package.json'); p.name+' '+p.version+' ('+p.license+')'"
  cat node_modules/$p/LICENSE*
  echo
done > LICENSE.txt
```
