# Živá planeta – původ a přesnost dat

Kontrola z 20. 12. 2026. U tří výřezů rozlišujeme mapové podklady, odhady
z družic a detaily, které vytváří hra. Ani hustší síť trojúhelníků ve hře
nezpřesní polohu skály, kterou původní výškový model zachytil jediným bodem.

## Podklady tří výřezů

Přesné verze, změny a původ souborů uvádí [popis balíčků](../data/planeta/).
[Generátor](../tools/build_planeta.py) připravuje data předem. Prohlížeč pro tyto výřezy
nepotřebuje posílat dotazy do databází poskytovatelů.

| Podklad | Co z něj čteme | Na co si dát pozor |
| --- | --- | --- |
| [Mapterhorn](https://mapterhorn.com/) | Tvar terénu při přistání kdekoli na světě. [Jak s ním hra pracuje](planeta-vyskopis.md) | Skládá národní výškopisy a Copernicus GLO-30. [Autoři a licence](https://mapterhorn.com/attribution) se liší podle místa. |
| [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) | Terén připravených výprav a záloha pro přistání jinde. Globální výšky z AWS ve formátu Terrarium. Stejné kódování používá [atlas](../assets/vyska.js). | [Zdroje se liší podle země a přiblížení](https://github.com/tilezen/joerd/blob/master/docs/data-sources.md). Na souši ve všech třech oblastech v úrovni 13 převažuje SRTM (USGS, přibližně 30 m), v moři ETOPO1 (NOAA). Pro tato veřejně dostupná díla z USA platí public domain. Při rozšíření znovu zkontrolovat [licence a autory](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). Výšky u břehu mohou zasahovat do moře. |
| [OpenStreetMap](https://www.openstreetmap.org/copyright) | Půdorysy, trasy cest, břehy a plochy z malých výřezů přes [Overpass](https://www.openstreetmap.fr/donnees/). © OpenStreetMap contributors, ODbL 1.0. | Množství zakreslených domů i výškových údajů se místně liší. Čára silnice většinou značí osu. Šířku, počet pater či podobu oken může doplnit hra. |
| [ESA WorldCover 2021 v200](https://esa-worldcover.org/en/data-access) | Globální třídy pokryvu, asi 10 m. [Čtečka](../tools/build_planeta_cover.py) stáhne jen bloky GeoTIFFu potřebné pro výřez a každému bodu přiřadí třídu jeho pixelu. | Globální přesnost klasifikace činí 76,7 %. Jednotlivé stromy a jejich druhy z ní určit nelze. Vegetace i břehy se od roku 2021 mohly změnit. |

© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium.
[Zanaga et al. (2022)](https://doi.org/10.5281/zenodo.7254221), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

### Podnebí

[data/klima.json](../data/klima.json) vychází z měsíčních průměrů 1981–2010
[University of Delaware V5.01](https://psl.noaa.gov/data/gridded/data.UDel_AirT_Precip.html).
UDel_AirT_Precip data provided by the NOAA PSL, Boulder, Colorado, USA, from their
website at https://psl.noaa.gov. Přepočet na hladinu moře používá výšky z Terrain Tiles.
Celý postup je v [generátoru](../tools/build_klima.py), staženo 23. 12. 2026.

Pravidlo, kde v zimě leží sníh, jsme nastavili podle výšky sněhu z ERA5-Land
([Open-Meteo](https://open-meteo.com/en/docs/historical-weather-api), CC BY 4.0) ve 53 městech
mimo hory, vždy ve čtyřech měsících pěti let mezi 2015 a 2023. Při zkoušce, která
testované město vždy vynechala, odhad „leží, nebo neleží“ souhlasil ve 192 z 212
případů. Sníh spíš nadhodnocuje v listopadu a na severovýchodě USA.

### Výšky domů bez údaje

Rastr GHSL udává průměrnou výšku zástavby ve stometrové buňce. V prosinci 2026 jsme ho
porovnali s patry a výškami z OpenStreetMap ve 48 městech. Domy do 120 m² měly
většinou jen třetinu až polovinu výšky buňky, domy nad 600 m² skoro celou. Hra proto
násobí výšku buňky činitelem 0,62 × (plocha / 150 m²)^0,24, nejméně 0,3 a nejvýš 1,15.

- **Přesnost:** střední odchylka klesla z 1,8násobku na 1,6násobek, v Tokiu z 2,1 na
  1,2. Města, která nastavení ovlivnila, jsme při zkoušce vždy vynechali.
- **Opravy zemí:** Turecko, Bulharsko, Itálie a Tchaj-wan mají malé domy vyšší, Austrálie,
  Čína, Rusko, Kanada a Nový Zéland nižší. Vycházejí z jednoho až tří měst.
- **Meze:** v mapě mívají patra spíš vyšší a novější domy. Skutečné poměry se proto
  mohou lišit a výška jednotlivého domu zůstává odhadem.

### Barvy a stavivo stěn

[Omítky zemí](../assets/planeta/omitky-zeme.js) a [podíly cihel, prken a kamene](../assets/planeta/stavivo-kraje.js)
vycházejí ze značek `building:colour` a `building:material` v OpenStreetMap, © přispěvatelé, ODbL. Součty za země
poskytuje [taginfo pro výřezy Geofabrik](https://taginfo.geofabrik.de/), staženo 23. 12. 2026. Obojí jsme ručně
upravili a u jednotlivého domu jde o odhad, viz [Barvy a stavivo stěn](planeta-steny.md).

### Zdi a ploty

[Podíly druhů oplocení](../assets/planeta/ploty-podily.js) vycházejí ze značek `barrier` a `fence_type`
v OpenStreetMap, © přispěvatelé, ODbL. Součty za země poskytuje
[taginfo pro výřezy Geofabrik](https://taginfo.geofabrik.de/), staženo 24. 12. 2026. Zvyklosti zemí jsme
sepsali ručně a hranice pozemků hra odhaduje, viz [Zdi a ploty kolem domů](planeta-ploty.md).

### Tvary střech

[Podíly štítů a valeb ve 200 zemích](../assets/planeta/strechy-zeme.js) vycházejí ze značek `roof:shape`
v OpenStreetMap, © přispěvatelé, ODbL. Součty za země poskytuje
[taginfo pro výřezy Geofabrik](https://taginfo.geofabrik.de/), staženo 25. 12. 2026. Podíl plochých střech je u zemí
s málo nebo jednostranně zapsanými domy odhad. Komíny a vikýře jsou odhad všude, viz
[Střechy, komíny a vikýře](planeta-strechy.md).

Sklony a pravidlo pro plochou, nebo šikmou střechu jsme naladili na leteckém laseru z 25. 12. 2026. Hra si tahle data
nestahuje, obsahuje jen výsledná čísla:

| Země | Data | Licence |
|---|---|---|
| Francie | [LiDAR HD, model povrchu](https://www.data.gouv.fr/datasets/mns-lidar-hd/), IGN | Licence Ouverte 2.0 |
| Nizozemsko | [AHN4 DSM](https://data.overheid.nl/dataset/36461-actueel-hoogtebestand-nederland-dsm--ahn4-), Rijkswaterstaat | CC0 |
| Norsko | [Nasjonal høydemodell](https://hoydedata.no/), Kartverket | CC BY 4.0 |
| Švýcarsko | [swissSURFACE3D Raster](https://www.swisstopo.admin.ch/en/height-model-swisssurface3d-raster), swisstopo | volné užití s uvedením zdroje |
| Česko | [DMP OK](https://ags.cuzk.gov.cz/arcgis2/rest/services/dmp/ImageServer), ČÚZK | CC BY 4.0 |
| Spojené státy | [3DEP](https://www.usgs.gov/3d-elevation-program), USGS | bez autorských práv |

### Vjezdy k domům

[Povrchy vjezdů ve 132 zemích](../assets/planeta/vjezdy-zeme.js) vycházejí ze značky `surface` u příjezdů
k domům (`service=driveway`) kolem největších měst v OpenStreetMap, © přispěvatelé, ODbL. Sečetla je
veřejná služba Esri [Live OpenStreetMap Data in ArcGIS](https://www.esri.com/arcgis-blog/products/arcgis-living-atlas/mapping/live-openstreetmap-data-in-arcgis),
staženo 25. 12. 2026. Kolik domů vjezd má, je odhad, viz [Vjezdy, garáže a auta na dvorech](planeta-vjezdy.md).

### Povrch ulic

[Tabulka zemí](../assets/planeta/ulice-zeme.js) vychází ze značek `surface` a `sidewalk` u obytných
ulic v OpenStreetMap, © přispěvatelé, ODbL. Součty za jednotlivé země poskytuje
[taginfo pro výřezy Geofabrik](https://taginfo.geofabrik.de/), staženo 23. 12. 2026. Přesnost popisují
[Ulice světa](planeta-ulice.md#jak-přesné-to-je). HDP na obyvatele v paritě kupní síly je ze
[Světové banky](https://data.worldbank.org/indicator/NY.GDP.PCAP.PP.CD) (CC BY 4.0), pro 21 území
bez údaje je to hrubý odhad.

Počty registrovaných vozidel ze [Světové zdravotnické organizace](https://www.who.int/about/policies/publishing/data-policy/terms-and-conditions)
hra nepoužívá. Podmínky je dovolují jen pro účely veřejného zdraví a bez úprav.

### Snímky zobrazené přímo v krajině

Hra ukazuje [skutečné snímky na povrchu země](planeta-snimky.md#skutečné-snímky-na-povrchu-krajiny).
Podmínky ověřeny 21. a 22. 12. 2026.

| Snímek | Podmínky | Uvedení zdroje |
| --- | --- | --- |
| [Letecké snímky 47 úřadů](planeta-ortofota.md) z Evropy, USA, Japonska, Austrálie a dalších zemí | U každého úřadu zvlášť, tabulka je na [samostatné stránce](planeta-ortofota.md). Všechny dovolují zobrazení zdarma, bez klíče a s uvedením zdroje. | Úřad na obrazovce, dokud je jeho snímek vidět. V panelu Data a na fotkách i datová sada s licencí. |
| [Ortofoto ČR](https://geoportal.cuzk.gov.cz/Default.aspx?mode=TextMeta&metadataID=CZ-CUZK-ORTOFOTO-R&menu=2309&side=ortofoto), dlaždice [ORTOFOTO_WM](https://ags.cuzk.gov.cz/arcgis1/rest/services/ORTOFOTO_WM/MapServer) | Popis datové sady: „Bez poplatků“, licence CC BY 4.0. Popis služby výslovně počítá s využitím „ve 3D prostředí“. | „© ČÚZK“ na obrazovce, dokud je snímek vidět. V panelu Data a na fotkách i licence. |
| [Esri World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9), tytéž snímky jako na glóbu | [Podmínky Esri](https://www.esri.com/content/dam/arcgisonline/docs/tou_summary.pdf). Hra je používá jen tam, kde chybí snímek úřadu. | „© Esri, Maxar, Earthstar Geographics“ na obrazovce, dokud je snímek vidět, a v panelu Data. |
| Roční kompozit Sentinel-2 z projektu [ESA WorldCover 2021](https://esa-worldcover.org/en/data-access) | CC BY 4.0 | „ESA“ na obrazovce, plné znění v panelu Data. |
| Letní mozaika [EOxCloudless 2016](https://cloudless.eox.at), služba [tiles.maps.eox.at](https://tiles.maps.eox.at/) | Ročník 2016 má CC BY 4.0, novější jen pro nekomerční užití. Služba je bez záruky a omezuje počet dotazů. | „EOxCloudless“ na obrazovce, dokud je snímek vidět. V panelu Data „EOxCloudless https://cloudless.eox.at by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016 & 2017)“. |

Čtení z AWS i opakované čtení z mezipaměti jsme vyzkoušeli pro dlaždice
`S24W045` (Rio), `N09E075` (Kóčin) a `S03E036` (Naivasha).

### Zveřejnění a aktualizace

- [Odvozená data](https://github.com/Garon92/svet/tree/main/data/planeta) jsou volně ke stažení ve strojově čitelném tvaru.
  Při vydání zachovej odkaz, jméno přispěvatelů a [ODbL 1.0, zejména čl. 4.3–4.6](https://opendatacommons.org/licenses/odbl/1-0/).
  Uvedení zdroje ve hře popisují [pravidla OSM Foundation](https://osmfoundation.org/wiki/Licence/Attribution_Guidelines#Computer_games_and_simulations).
- Pro větší dávky použij [regionální výřezy](https://download.geofabrik.de/). [Editační API](https://operations.osmfoundation.org/policies/api/)
  slouží k úpravám mapy. Při obnově zkontroluj také datum, otisky vstupů a ručně porovnej břeh, místo přistání a nejstrmější svah.
- Pro online mapu dalších míst už [styl atlasu](../assets/styl.js) zná [OpenFreeMap](https://openfreemap.org/).
  Veřejná služba funguje bez klíče a bez záruky dostupnosti. Zachovej označení OpenFreeMap,
  [© OpenMapTiles](https://openmaptiles.org/docs/) a © OpenStreetMap contributors.
  [Podmínky](https://openfreemap.org/tos/) zakazují automatizovaný sběr dat mimo povolená stažení pro použití offline.
  Na jedno takové stažení připadá nejvýše 3 000 dlaždic, 50 MB a na webu čtyři souběžné požadavky s hlavičkou `Referer`.

## Zdroje pro další výpravy

- [Online podklady, ETOPO a oblast bez podrobné mapy](planeta-online.md)
- [Biomy, pravidla jízdy, místní architektura a poloha Everestu](planeta-oblasti.md)
- [Pohyb a výskyt zvířat](planeta-zivot.md)
- [Rozměry Eiffelovy věže a pyramid v Gíze](planeta-pamatky.md)
- [Egyptské ministerstvo cestovního ruchu a památek o oáze Síwa](https://egymonuments.gov.eg/news/siwa-oasis-is-one-of-the-most-beautiful-oases-in-egypt)

## Další prověřené zdroje

Aktuální využití [výškopisu ČÚZK, GEM-15, Open Buildings Temporal a CHMv2](planeta-podrobnosti.md) i omezení GlobalBuildingAtlas popisujeme samostatně. [Podklady pro konkrétní místo](planeta-snimky.md) zahrnují také otevřené fotky ulic a odhady z nich. Rok stavby, stavivo a účel domů bere hra z [úředních evidencí budov](planeta-pruceli.md).

Průchody domy a hradby celého světa pocházejí z OpenStreetMap. Kopii databáze poskytla služba QLever, [postup a licenci](planeta-zdi.md) popisuje samostatný dokument. Rok, sloh a účel [známých staveb](planeta-stavby.md) pochází z OpenStreetMap a Wikidat.

Tabulka shrnuje možnosti rozšíření a původní zkoušky. Ověření přístupu k souborům nebo katalogu samo o sobě nepotvrzuje přesnost v konkrétní ulici.

| Zdroj a licence | Ověření dostupnosti a rozsah | Vhodné použití a omezení |
| --- | --- | --- |
| [GEDTM30 v1.2](https://portal.opentopography.org/datasetMetadata?otCollectionID=OT.082025.4326.1), Ho a Hengl, CC BY 4.0 | Z původního 30m GeoTIFFu odkazovaného v [Zenodu](https://doi.org/10.5281/zenodo.18887460) se podařilo načíst okolí všech tří míst. Soubory uložené přímo na Zenodu mají 240 m. Rozsah OpenTopography je zhruba 62° j. š. až 84° s. š. | Autoři doporučují jen testování. U Naivashy jsme v surovém rastru načetli 1 874,5 až 1 925,9, přestože metadata uvádějí násobek 0,1. Před nasazením vyjasnit měřítko a výškový systém EGM2008. |
| [NOAA ETOPO 2022](https://www.ncei.noaa.gov/products/etopo-global-relief-model), [CC0](https://www.ncei.noaa.gov/access/metadata/landing-page/bin/iso?id=gov.noaa.ngdc.mgg.dem%3Aetopo_2022) | Pro místní zálohu používáme globální rastr 60″ převzorkovaný po 6′. U jemnější řady ověřena hlavička dlaždice S30W045 pro Rio. Celá Země včetně dna oceánů a pólů, 15 úhlových vteřin (asi 460 m na rovníku). | Vzdálené hory a mořské dno. Pro přistání na úzké pláži příliš hrubé. |
| [Overture Maps](https://docs.overturemaps.org/getting-data/), [licence témat](https://docs.overturemaps.org/attribution/) | Na S3 ověřeny oba adresáře vydání 2026-12-16.0. Globální [Buildings](https://docs.overturemaps.org/guides/buildings/) i [Transportation](https://docs.overturemaps.org/guides/transportation/) jsou pod ODbL, uvést i příslušné zdrojové sady. | GeoParquet umožňuje prostorový výběr. Řada prvků pochází z OSM, při slučování hrozí duplicity. Automaticky rozpoznaná střecha může být posunutá vůči základům. |
| [Google Open Buildings 2.5D Temporal v1](https://sites.research.google/gr/open-buildings/temporal/), volba CC BY 4.0 nebo ODbL 1.0 | Ověřen veřejný seznam GeoTIFFů v Cloud Storage. Roční rastry 2016–2023 zahrnují Brazílii, Indii i Keňu. | Výška nad terénem do 100 m je odhad. Efektivní rozlišení je asi 4 m. Publikovaná chyba výšek vychází z jiných regionů. |
| [GHSL GHS-POP R2023A](https://data.jrc.ec.europa.eu/dataset/2ff68a52-5b5b-4a22-8f40-c41da8332cfe), [CC BY 4.0 pro rok 2020](https://jeodpp.jrc.ec.europa.eu/ftp/jrc-opendata/GHSL/GHS_POP_GLOBE_R2023A/GHS_POP_E2020_GLOBE_R2023A_54009_100/copyright.txt) | Ověřen adresář JRC pro 100m síť v Mollweidově zobrazení. Celosvětové odhady po pěti letech v období 1975–2030. | Počet obyvatel v buňce je vodítko pro obydlenost. Skutečný počet kolemjdoucích během dne neznáme. |
| [Köppen–Geiger V3](https://www.gloh2o.org/koppen/), [Beck et al. (2023)](https://doi.org/10.1038/s41597-023-02549-6), CC BY 4.0 | Ověřena hlavička ZIP na Figshare (soubor 61012822). Globální rastr asi 1 km. | Pro regionální skladbu vegetace použít historické období 1991–2020 a míru jistoty. Denní počasí z klimatické třídy nevyčteme. |
| [JRC Global Surface Water v1.5](https://global-surface-water.appspot.com/download), podmínky programu Copernicus, uvést „Source: EC JRC/Google“ a [Pekel et al.](https://doi.org/10.1038/nature20584) | Ověřena hlavička dlaždice výskytu vody 50W 20S pro Rio. Globální přehled 1984–2024, 30 m. | Rozliší trvalou a sezónní vodu. U novějších snímků hrozí posun o pixel i více. Pro konkrétní rok je nutná příslušná roční vrstva. |
| [GBIF](https://techdocs.gbif.org/en/openapi/v1/occurrence), [licence podle sady](https://training.gbif.org/en/data-use/gbif-mediated-data-principles) | API potvrdilo záznamy v okolí všech tří míst (±0,01° od středu, přítomnost bez označené prostorové chyby). Počet pozorování ve světě silně závisí na aktivitě pozorovatelů. | Agregovat podle druhu, sezóny a širší oblasti. Vynechat přesné polohy vzácných druhů a sady CC BY-NC. Pro CC0 a CC BY uchovat [citaci stažení s DOI](https://techdocs.gbif.org/en/data-use/citation). Fotky mají vlastní licence. |
| [Wikidata](https://www.wikidata.org/wiki/Wikidata:Licensing) a [data atlasu](data.md) | Ověřena [položka Ria](https://www.wikidata.org/wiki/Special:EntityData/Q8678.json). Strukturované údaje Wikidat jsou CC0. U atlasu se řídit [licencemi jednotlivých vrstev](../README.md#zdroje-a-licence). | Názvy a zajímavosti pro deník. V [seznamu UNESCO](../data/unesco.json) má krajina Ria dva různé body. Před umístěním modelu ověřit konkrétní objekt. [Zvířata atlasu](../data/zvirata.json) ukazují příklady výskytu. |
