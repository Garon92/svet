# Živá planeta a podrobná výšková data

Hra vybírá vrstvy podle místa přistání. Mapové obrysy, dopočítané výšky střech a jednotlivé modely stromů mají různý původ. Výška nad zemí z dálkového průzkumu je odhad. Ani metrový rastr neurčuje přesnou polohu kmene, druh dřeviny nebo tvar střechy. Snímky a zákresy mohou zachycovat různé roky.

## Výběr podkladů

| Co hra zjišťuje | Přednostní zdroj | Kde získá náhradní údaj |
| --- | --- | --- |
| Nadmořská výška terénu | V Česku DMR 5G, jinde podle pokrytí GEM-15 DTM | Mapzen Terrain Tiles, při výpadku [místní reliéf](planeta-online.md) |
| Výška střechy bez přímo zapsané výšky či podlaží | V Česku rozdíl DMP OK a DMR 5G, jinde podle pokrytí Open Buildings Temporal | Průměr GHSL pro okolí, sousední stavby a model podle typu domu |
| Koruny | CHMv2 s jemným detailem uprostřed výřezu | Na českých plochách se zelení také rozdíl DMP a DMR. Dále [GLAD, WorldCover a herní vegetace](planeta-porost.md) |

Při přistání na mapě mají nová data přednost jen tam, kde se načtou platné vzorky. U mezery nebo hranice jemného výškopisu se výška plynule vrací k základnímu terénu v pásu až osmi kroků sítě, tedy 64 m. Rozdílné výškové systémy, překryvy a místní chyby odhadu mohou být při změně výřezu pořád vidět. Připravené výpravy si ponechávají vlastní terén a půdorysy. Z těchto nových podkladů využijí jen CHMv2.

Při zákazu internetu, práci offline nebo nastavení prohlížeče `saveData` se tyto podrobné vrstvy nevyžadují. U zařízení s hlášenou pamětí nejvýše 2 GB, nejvýše dvěma vlákny nebo připojením 2G hra sníží rozlišení DMP a CHM a vynechá oba zdroje od Googlu. Souběžné doplnění omezuje časový limit 3,3 s, u české služby 3,4 s. Narušení jednoho zdroje nevyřadí ostatní.

## Koruny ve světě

[WRI a Meta CHMv2](https://registry.opendata.aws/dataforgood-fb-forestsv2/) vychází z odhadu výšky korun nad zemí. Metodu popisují [Tolan a kol.](https://arxiv.org/abs/2304.07213) a [Brandt a kol.](https://arxiv.org/abs/2603.06382). Data © Meta / Data for Good a WRI, úprava © Taylor Geospatial Engine Labs, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Hra vzorkuje upravenou projekci po blocích a odvozuje z nich velikost a hustotu vegetace.

Původní úložiště Meta při ověření nepovolilo nezbytné čtení napříč webovými doménami. [Veřejné vydání na Source Cooperative](https://source.coop/tge-labs/meta-chm-v2) s [licencí distributora](https://data.source.coop/tge-labs/meta-chm-v2/LICENSE) nabízí předem připravené Cloud Optimized GeoTIFF. Prohlížeč je čte přímo z [veřejného úložiště Source Cooperative v AWS](https://data.source.coop/tge-labs/meta-chm-v2/README.md). Souborům odpovídají dlaždice Web Mercatoru na úrovni 10. Uprostřed scény je při dostatku dat rozestup bodů asi 1,19 m na rovníku a 0,77 m u Prahy. Ve vzdálenější části se čte zmenšenina stejné vrstvy, zpravidla s čtyřnásobným rozestupem. Výsledné rozmístění stromů hra dále omezuje kvůli kolizím a výkonu.

Každý blok má vlastní masku platnosti. Chybějící údaje mají odlišný význam od platné nuly. V lesích hra ponechá prostor pro náhradní odhad i při nepřesvědčivých nízkých hodnotách. Pokud kontrolní body v kroku 16 m včetně okrajů pokrývá CHMv2 a do 750 ms přijde souvislý WorldCover, lze vynechat hrubší GLAD. Jinak se hra pokusí načíst i GLAD.

## Terén a výšky v Česku

[ČÚZK a Zeměměřický úřad](https://ags.cuzk.gov.cz/opendata/) zveřejňují [DMR 5G](https://ags.cuzk.gov.cz/arcgis2/rest/services/dmr5g/ImageServer) pro holý terén a [DMP OK](https://ags.cuzk.gov.cz/arcgis2/rest/services/dmp/ImageServer) včetně objektů. © ČÚZK, [otevřená data](https://www.cuzk.gov.cz/Uvod/Produkty-a-sluzby/Otevrena-data/Otevrena-data-zakladni-informace.aspx) pod CC BY 4.0. Platí také [podmínky služeb](https://geoportal.cuzk.gov.cz/Dokumenty/podminky.pdf).

Dvojice požadavků `exportImage` čte numerické rastry bez stínování. Zaokrouhlené okolí bodu má stranu přibližně 3 072 m. Hra interpoluje terén v kroku 8 m, povrch v kroku 2 m nebo 4 m. Tyto rozestupy popisují výstup služby požadovaný hrou. Rozdíl ve výškách nad mořem zahrnuje i stromy a mosty. Na svazích se může projevit rozdílné rozlišení obou zdrojů. Český výškopis vybírá přibližná obálka a platnost vzorků. Výřez těsně za hranicí tak může zůstat u základního výškopisu.

## Terén mimo Česko

[Google GEM-15 v1.1](https://developers.google.com/earth-engine/datasets/catalog/projects_climate-and-sustainability_assets_gem-15_v1_1) je experimentální model z optických stereosnímků. **This dataset is produced by Google**. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), [Batchu a kol.](https://doi.org/10.31223/X55N75), [katalog STAC](https://storage.googleapis.com/climate-and-sustainability/gem-15_v1.1.0/stac/catalog.json). Hra převádí patnáctimetrový model terénu v příslušné zóně UTM na místní síť. Výšky se vztahují ke geoidu EGM2008. Veřejná verze nepokrývá například Rusko, Čínu, Mongolsko, Grónsko ani Antarktidu. Model vynechává vodu, led a sníh. V hustém lese či složité zástavbě mohou v terénu zůstat části vegetace nebo domů.

Zkoušený model povrchu DSM ukládá společně pět pásem. V souborech zahrnujících Prahu, Paříž, Rio de Janeiro a čtyři další oblasti měl medián délky běžného bloku nad 200 kB podle oblasti 3,49 až 4,22 MB. Na okrajích by bylo třeba stáhnout až čtyři takové bloky. Kvůli přenosu a smíchání střech s okolím v patnáctimetrových buňkách hra používá pouze terén DTM.

## Domy v dalších zemích

[Google Open Buildings Temporal 2.5D](https://sites.research.google/gr/open-buildings/temporal/) pokrývá více než sto zemí, zejména v Africe, Asii a Latinské Americe. Používáme vydání v1 pro rok 2023, [Sirko a kol.](https://arxiv.org/abs/2310.11622), podle nabídnuté [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Stejnou licencí se řídí odvozený [rejstřík](../data/planeta/open-buildings/v1-2023.bin). Zdrojové výšky využívají upravená data Copernicus Sentinel z roku 2023. [Postup přístupu k veřejným souborům](https://github.com/google-research/google-research/blob/master/building_detection/open_buildings_temporal_download_region_geotiffs.ipynb) funguje bez klíče pro Earth Engine.

Hra používá přehled ve čtyřmetrovém kroku odpovídajícím efektivnímu rozlišení. Ověřuje skóre přítomnosti budovy alespoň 0,55 a výšku do 100 m. Práh je volba hry, skóre není kalibrovaná pravděpodobnost. Vzhledem k limitu přenosu se čtou maximálně tři dvojice bloků nejblíže hráči. Okraj výřezu a některé velké budovy mohou být mimo dosah.

U českých i světových výšek se počítá pouze uvnitř již známého půdorysu po vynechání dvorů. Alespoň čtyři platné vzorky musí pokrývat alespoň 52 % zkoušených bodů. Výška vychází ze 69. percentilu, aby se potlačily nízké okraje, výstupky a komíny. Velký rozptyl, průchody a neobvykle vysoké hodnoty u malých staveb odhad vylučují. Různá stáří snímků, staveb a blízké stromy mohou přesto výsledek zkreslit.

[GlobalBuildingAtlas](https://github.com/zhu-xlab/GlobalBuildingAtlas#access-to-the-data) výslovně omezuje automatické požadavky na svoji prohlížecí službu WFS. Hra ji nekontaktuje. Autoři [rozlišují licence a upozorňují na nesoulad s ODbL](https://github.com/zhu-xlab/GlobalBuildingAtlas#license-notice). GBA.ODbLPolygon poskytuje půdorysy, zatímco GBA.Polygon, GBA.Height a GBA.LoD1 mají licenci CC BY-NC 4.0. Tyto výšky jsme do hry ani připravených dat nepřevzali.

## Přenos, obnova katalogů a test

Pro každý výřez je limit CHM 2 048 000 B, úsporně 900 000 B. GEM-15 má limit 1 950 000 B a Open Buildings 2 350 000 B. U ČÚZK platí samostatně 850 000 B pro DMR a 2 350 000 B pro DMP, úsporně 950 000 B pro DMP. Jde o limity příslušných vrstev nad rámec základní mapy. Při čtení archivů ověřujeme HTTP 206 a délku odpovědi. Výřezy archivů sdílejí mezipaměť nejvýše 112 položek a 28 MiB, s platností sedm dnů. Spotřeba sítě může být při dalším letu nižší. Adresa dlaždice, požadovaný rozsah nebo zaokrouhlený rámeček prozrazují poskytovateli přibližné okolí hráče. Požadavky neposílají přihlašovací údaje ani odkaz na stránku.

Repozitář obsahuje pouze malé odvozené katalogy dostupnosti těchto vrstev. Celé mapy zůstávají u poskytovatelů. Pro běžný provoz se generátory nespouštějí. K obnově stačí Python 3.10+ a pro první skript balíček `duckdb`. Volitelná složka `--cache` u posledního generátoru šetří opakovaný přenos veřejných manifestů. Nové vydání dat vyžaduje kontrolu formátu a změnu verzovaných cest.

```sh
python3 tools/build_planeta_chm.py
python3 tools/build_planeta_gem.py
python3 tools/build_planeta_open_buildings.py --cache /tmp/svet-ob-2023
node --test tools/test_planeta_podrobnosti.mjs tools/test_planeta_online.mjs tools/test_planeta_porost.mjs
```

Stav při ověření 20. prosince 2026 byl 213 109 dlaždic korun v masce 11 182 B, 13 485 výřezů GEM v mapě 3 290 B a 13 988 skupin v 151 manifestech Open Buildings v rejstříku 99 052 B. Testy kontrolují i přechod datové hranice, chyby komprese, pořadí zdrojů, odmítnutí úplné odpovědi na částečný požadavek a vypnutí sítě.

## Zkouška v prohlížeči

Při ověření v Chromiu se načetlo CHMv2 u deseti zkoušených přistání včetně Manily, Cali a Vysočiny. Pět opakovaných výřezů ve WebKitu vrátilo stejná data o počtu střech s doplněnou výškou jako v Chromiu. Například u bodu 36,817° v. d. a 1,286° j. š. v Nairobi přispělo Open Buildings k 1 263 částem staveb a kolem 14,421° v. d. a 50,0873° s. š. v Praze přispěl DMP k 1 229 částem. To ověřuje dostupnost a zpracování obou služeb. Přesnost jednotlivých výšek by vyžadovala srovnání s nezávislým měřením.

Pražský výřez u 14,4235° v. d. a 50,0873° s. š. protíná svislou hranu dvou souborů CHMv2. Po zohlednění rozdělených řádků se na testovací síti po 6 m snížil počet míst bez vzorku z 19 642 na nulu. První načtení korun včetně vzorkování v Chromiu trvalo přibližně 2,43 s při 877 kB, stejné místo z mezipaměti přibližně 46 ms. Při dalším posunu asi o 107 m se stahovaly tři nové úseky o souhrnné velikosti 112 kB. Jde o výsledky jednoho běhu samotné vrstvy, rychlost celé hry záleží také na dalších zdrojích, síti a zařízení.
