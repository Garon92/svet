# Živá planeta a podrobná výšková data

Hra vybírá vrstvy podle místa přistání. Mapové obrysy, dopočítané výšky střech a jednotlivé modely stromů mají různý původ. Výška nad zemí z dálkového průzkumu je odhad. Ani metrový rastr neurčuje přesnou polohu kmene, druh dřeviny nebo tvar střechy. Snímky a zákresy mohou zachycovat různé roky.

## Výběr podkladů

| Co hra zjišťuje | Přednostní zdroj | Kde získá náhradní údaj |
| --- | --- | --- |
| Nadmořská výška terénu | V Česku DMR 5G, v zemích s národním měřením [Mapterhorn](planeta-vyskopis.md), jinde podle pokrytí GEM-15 DTM | Copernicus GLO-30 z Mapterhornu, pak Mapzen Terrain Tiles, při výpadku [místní reliéf](planeta-online.md) |
| Půdorysy budov | OpenFreeMap podle OpenStreetMap | Mimo země s domy z katastru doplnění z VIDA, kde i tak většina chybí, [obkreslení z leteckého snímku](planeta-chybejici-domy.md) |
| Počet nadzemních podlaží | Tam, kde lze přiřadit budovu, český RSO a značky OSM | V ostatních případech odhad podle výšky a typu budovy |
| Výška střechy | Přímá výška v mapě, v Česku poté rozdíl DMP OK a DMR 5G | Známý počet podlaží, podle pokrytí Open Buildings Temporal, průměr GHSL, okolní stavby a model podle typu domu |
| Koruny | V české zeleni rozdíl DMP a DMR s kontrolou proti CHMv2, jinde CHMv2 | [GLAD, WorldCover a herní vegetace](planeta-porost.md) |

Při přistání na mapě mají nová data přednost jen tam, kde se načtou platné vzorky. U mezery nebo hranice jemného výškopisu se výška plynule vrací k základnímu terénu v pásu až osmi kroků sítě, tedy 64 m. Rozdílné výškové systémy, překryvy a místní chyby odhadu mohou být při změně výřezu pořád vidět. Připravené výpravy si ponechávají vlastní terén a půdorysy. Z těchto nových podkladů využijí jen CHMv2.

Při zákazu internetu, práci offline nebo nastavení prohlížeče `saveData` se tyto podrobné vrstvy nevyžadují. U zařízení s hlášenou pamětí nejvýše 2 GB, nejvýše dvěma vlákny nebo připojením 2G hra sníží rozlišení DMP a CHM a vynechá oba zdroje od Googlu. Souběžné doplnění omezuje časový limit 3,3 s, u české služby 3,4 s. Narušení jednoho zdroje nevyřadí ostatní.

## Půdorysy a vlastnosti budov

Základní vektorové dlaždice [OpenFreeMap](https://openfreemap.org/) obsahují i výšku určenou pro vykreslení. Ta může být jen zástupná. Samotných 5 m nevypovídá o počtu pater. Hra rozlišuje výšku v metrech zapsanou v mapě, počet podlaží, výškový model a hrubý odhad. Ani hodnotu v metrech z mapy nemusí mít autor geodeticky zaměřenou.

[OpenStreetMap Buildings od Esri](https://www.arcgis.com/home/item.html?id=b9abc540c5524258a673ded17cc5f4f9) dodává budovám v celém výřezu dostupné značky pro účel, výšku, podlaží, podkroví, rok stavby a vzhled střechy či fasády. © OpenStreetMap contributors, [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), [využití veřejných vrstev v aplikacích](https://www.esri.com/arcgis-blog/products/arcgis-living-atlas/mapping/live-openstreetmap-data-in-arcgis). Hra zvolí jedinou regionální službu, pokud možno podle státu z místního atlasu. Výřez rozdělí na devět čtverců o straně 1 024 m a ve formátu [PBF](https://github.com/Esri/arcgis-pbf/blob/main/proto/FeatureCollection/FeatureCollection.proto) se ptá jen na stavby, které mají vyplněnou aspoň jednu užitečnou značku. Když se jich do jedné odpovědi všechny nevejdou, čtverec rozdělí na čtvrtiny. Využije pouze atributy staveb s odpovídajícím půdorysem. Porovná obálky, plochy i vzorky uvnitř obou obrysů. Zachová původní dvory, průchody a výšky složených částí, například jednotlivých věží kostela. Aktualizace a rozsah dostupných značek se mezi regiony liší. Dříve přišly značky jen ke čtverci 1 120 m kolem středu, a kde bylo staveb přes dva tisíce, jen k náhodné části z nich. V Praze tak zná hra účel u 4 884 domů místo 1 464 a podlaží u 4 587 místo 1 174 (24. 12. 2026).

[Google–Microsoft–OSM Open Buildings v2.0](https://data.source.coop/vida/google-microsoft-osm-open-buildings/README.md), © VIDA a © OpenStreetMap contributors, ODbL 1.0, je veřejný archiv na Source Cooperative. Prohlížeč z něj ve výřezu na úrovni 14 přidá půdorysy míst, kde dosud dům chyběl. Vynechává jen země, kde domy v OpenStreetMap pocházejí z katastru, například Česko, Francii nebo Polsko. U kandidátů Googlu vyžaduje skóre alespoň 0,71, u méně jistých (od 0,65) souhlas [družicové mapy střech](planeta-chybejici-domy.md#doplňkové-půdorysy). Vyřazuje duplicity a půdorysy se středem ve vodě nebo na silnici, domy přesahující o kousek přes souseda [ořízne](planeta-chybejici-domy.md#doplňkové-půdorysy). Celá scéna sdílí rozpočet 18 000 obrysů a 112 000 vrcholů s původní vrstvou. Automaticky rozpoznané budovy mohou být zastaralé, nepřesné nebo chybné. Výška ani počet podlaží z tohoto archivu nepocházejí.

### Vývojový průzkum Overture

[Podmínky vydání PMTiles Overture](https://docs.overturemaps.org/getting-data/cloud-sources/#pmtiles) vyhrazují tyto dlaždice k prohlížení dat. Veřejná aplikace je nekontaktuje. Při místním vývoji na localhostu lze jednotlivě prohlédnout vydání `2026-12-16.0` s parametrem `?pruzkum=overture`. Pro jednotlivé části staveb se přenese účel z rodičovského záznamu. Výška a počet podlaží se vyhodnocují pro každou část zvlášť. Při výpadku zůstávají veřejné vrstvy uvedené výše. [Atribuce Overture Maps](https://docs.overturemaps.org/attribution/). Samostatné soubory GeoParquet a jejich skupiny řádků mají příliš velký objem pro průběžné načítání výřezů během hry.

## Koruny ve světě

[WRI a Meta CHMv2](https://registry.opendata.aws/dataforgood-fb-forestsv2/) vychází z odhadu výšky korun nad zemí. Metodu popisují [Tolan a kol.](https://arxiv.org/abs/2304.07213) a [Brandt a kol.](https://arxiv.org/abs/2603.06382). Data © Meta / Data for Good a WRI, úprava © Taylor Geospatial Engine Labs, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Hra vzorkuje upravenou projekci po blocích a odvozuje z nich velikost a hustotu vegetace.

Původní úložiště Meta při ověření nepovolilo nezbytné čtení napříč webovými doménami. [Veřejné vydání na Source Cooperative](https://source.coop/tge-labs/meta-chm-v2) s [licencí distributora](https://data.source.coop/tge-labs/meta-chm-v2/LICENSE) nabízí předem připravené Cloud Optimized GeoTIFF. Prohlížeč je čte přímo z [veřejného úložiště Source Cooperative v AWS](https://data.source.coop/tge-labs/meta-chm-v2/README.md). Souborům odpovídají dlaždice Web Mercatoru na úrovni 10. Uprostřed scény je při dostatku dat rozestup bodů asi 1,19 m na rovníku a 0,77 m u Prahy. Ve vzdálenější části se čte zmenšenina stejné vrstvy, zpravidla s čtyřnásobným rozestupem. Výsledné rozmístění stromů hra dále omezuje kvůli kolizím a výkonu.

Každý blok má vlastní masku platnosti. Chybějící údaje mají odlišný význam od platné nuly. V lesích hra ponechá prostor pro náhradní odhad i při nepřesvědčivých nízkých hodnotách. Pokud kontrolní body v kroku 16 m včetně okrajů pokrývá CHMv2 a do 750 ms přijde souvislý WorldCover, lze vynechat hrubší GLAD. Jinak se hra pokusí načíst i GLAD.

## Terén a výšky v Česku

[ČÚZK a Zeměměřický úřad](https://ags.cuzk.gov.cz/opendata/) zveřejňují [DMR 5G](https://ags.cuzk.gov.cz/arcgis2/rest/services/dmr5g/ImageServer) pro holý terén a [DMP OK](https://ags.cuzk.gov.cz/arcgis2/rest/services/dmp/ImageServer) včetně objektů. © ČÚZK, [otevřená data](https://www.cuzk.gov.cz/Uvod/Produkty-a-sluzby/Otevrena-data/Otevrena-data-zakladni-informace.aspx) pod CC BY 4.0. Platí také [podmínky služeb](https://geoportal.cuzk.gov.cz/Dokumenty/podminky.pdf).

Dvojice požadavků `exportImage` čte numerické rastry bez stínování. Zaokrouhlené okolí bodu má stranu přibližně 3 072 m. Hra interpoluje terén v kroku 8 m, povrch v kroku 2 m nebo 4 m. Tyto rozestupy popisují výstup služby požadovaný hrou. Rozdíl ve výškách nad mořem zahrnuje i stromy a mosty. Na svazích se může projevit rozdílné rozlišení obou zdrojů. Český výškopis vybírá přibližná obálka a platnost vzorků. Výřez těsně za hranicí tak může zůstat u základního výškopisu.

V české zeleni a parcích dává hra přednost DMP, pokud výšku potvrzují sousední vzorky. V běžné zástavbě vyžaduje ještě přítomnost koruny v CHMv2. Pokud CHMv2 v zeleni ukazuje nulu, potřebujeme pro přidání stromu výrazný místní vrcholek. Tím se omezuje záměna ploché střechy za strom. Plochý povrch těsně nad zemí naopak může zrušit strom z jiného roku. Při mezeře či silném výškovém rozporu zůstává původní odhad CHMv2. Nakonec se zvlášť zkontrolují cesty a půdorysy domů.

U budov se počítá až 13 × 13 vzorků v půdorysu. Hra hledá horní část střechy na 87. percentilu s omezením podle 30. a 60. percentilu, aby výsledek neovládl jediný komín nebo strom. U dostatečně velkých střech odhad zpřesní z výšek uvnitř stavby. Přitom porovná rozptyl samotného povrchu se střední výškou podloží, takže na svahu může rozpoznat i plochou střechu. Přímou výšku v mapě nikdy nenahrazuje.

### Nadzemní podlaží podle ČSÚ

© ČSÚ, [Registr sčítacích obvodů a budov](https://geodata.csu.gov.cz/server/rest/services/Hosted/Open_data_RSO/FeatureServer/3), [otevřená GIS data](https://csu.gov.cz/produkty/statisticky-geoportal-nove-nabizi-otevrena-gis-data) a [podmínky užití, CC BY 4.0](https://csu.gov.cz/podminky_pro_vyuzivani_a_dalsi_zverejnovani_statistickych_udaju_csu). Přiřazení k herním modelům a odvozené odhady vytváří hra. ČSÚ tyto výsledky nevydává ani neověřuje.

Hra používá [počet nadzemních podlaží JPPODLA](https://apl2.czso.cz/iSMS/cisdet.jsp?kodcis=3047&delka_strany=30&razeni=cd). [Metodika RSO](https://csu.gov.cz/docs/107871/4c7e3be8-7ca9-3a94-dbaa-e5a0ecd14055/METODIKA_RSO_01012018_v1fin.pdf?version=1.0#page=78) započítává přízemí a může zahrnout i obývané podkroví. [Počet podlaží v RÚIAN](https://vdp.cuzk.gov.cz/help/topics/teadefinice.htm) zahrnuje i podzemní podlaží, proto z něj výšku průčelí neurčujeme.

| Kód JPPODLA | Význam pro hru |
| --- | --- |
| 01 až 05 | Konkrétní počet 1 až 5 |
| 06, 07, 08 | 6 až 8, 9 až 12, 13 a více |
| 51, 52, 53 | 1 až 2, 3 až 4, 5 a více |
| Ostatní včetně 88, 99 | Počet neznámý |

V rozmezí hra volí odhad podle výšky a okolí. U otevřených skupin má výpočet horní mez 60. Používají se pouze polohy definičních bodů s [kvalitou 1, 2 nebo 5](https://csu.gov.cz/rso/adresni-struktura), počet podlaží, [CZ-CC](https://csu.gov.cz/docs/107516/0ae65071-de67-b972-d979-9e18d07c42bc/cz_cc_od_2019_01_01.pdf) a [způsob využití stavby](https://apl2.czso.cz/iSMS/cisdet_prn.jsp?kodcis=76). Adresy, jména, počty bytů ani údaje o obyvatelích dotaz nežádá. Body zůstanou v pracovním vlákně.

Bod musí ležet v půdorysu mimo dvůr. Při více kandidátech má přednost větší stavba, při více bodech je nutná shoda alespoň dvou třetin platných hodnot. Údaje z různých období mohou být v rozporu. Rozhoduje i dostupná výška v metrech a tvar střechy. U obytných budov se tak může opravit chybně zadané jediné podlaží. Při věrohodném údaji o více podlažích v mapě zůstane obvykle tento údaj. Složené objekty se známou výškou, průchody, věže a sakrální stavby chráníme před přenosem počtu pater ze společné základny.

## Terén mimo Česko

### USA a Portoriko

Tato část platí, když hra v USA použije záložní dlaždice místo [Mapterhornu](planeta-vyskopis.md).

[Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) v USA kombinují několik [zdrojů výškopisu](https://github.com/tilezen/joerd/blob/master/docs/data-sources.md), včetně [USGS 3D Elevation Program](https://www.usgs.gov/3d-elevation-program/about-3dep-products-services), dříve National Elevation Dataset (NED). [Podmínky a poděkování poskytovatelům](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). Zaokrouhlení v síti ani výsledné herní metry nevyjadřují přesnost měření.

Při ověření hlavička `x-amz-meta-x-imagery-sources` u [dlaždice Times Square](https://s3.amazonaws.com/elevation-tiles-prod/terrarium/13/2412/3078.png) uvedla mimo jiné USGS NED v kroku 1/3 úhlové vteřiny. V [San Franciscu](https://s3.amazonaws.com/elevation-tiles-prod/terrarium/13/1310/3165.png) uvedla NED Topobathy v kroku 1/9 úhlové vteřiny. Hra v souvislé části USA, na Havaji a v Portoriku ponechá výšky z již načtené vrstvy Mapzen. V těchto oblastech vynechá požadavek na GEM-15, který na Manhattanu obsahoval výrazné zbytky střech. Nepotřebuje další síťovou službu ani přímé stahování výřezů od USGS.

Přesné složení jednotlivých dlaždic se liší a může zahrnout i jiné zdroje, například SRTM. Prohlížeč k uvedené hlavičce při načítání z cizí domény nemá vždy přístup. Příznak `meta.usgs3dep` proto znamená regionální volbu výškopisu Mapzen. Pro rozpoznání státu stačí jednoduchá mapa atlasu včetně okolních bodů na pobřeží. U hranic a ostrovů může být volba nepřesná.

### Družicový model mimo tyto oblasti

[Google GEM-15 v1.1](https://developers.google.com/earth-engine/datasets/catalog/projects_climate-and-sustainability_assets_gem-15_v1_1) je experimentální model z optických stereosnímků. **This dataset is produced by Google**. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), [Batchu a kol.](https://doi.org/10.31223/X55N75), [katalog STAC](https://storage.googleapis.com/climate-and-sustainability/gem-15_v1.1.0/stac/catalog.json). Hra převádí patnáctimetrový model terénu v příslušné zóně UTM na místní síť. Výšky se vztahují ke geoidu EGM2008. Veřejná verze nepokrývá například Rusko, Čínu, Mongolsko, Grónsko ani Antarktidu. Model vynechává vodu, led a sníh. V hustém lese či složité zástavbě mohou v terénu zůstat části vegetace nebo domů.

Zkoušený model povrchu DSM ukládá společně pět pásem. V souborech zahrnujících Prahu, Paříž, Rio de Janeiro a čtyři další oblasti měl medián délky běžného bloku nad 200 kB podle oblasti 3,49 až 4,22 MB. Na okrajích by bylo třeba stáhnout až čtyři takové bloky. Kvůli přenosu a smíchání střech s okolím v patnáctimetrových buňkách hra používá pouze terén DTM.

## Terén pod domy a ulicemi

[Úprava reliéfu v pracovní vrstvě](../assets/planeta/podklad-mesta.js) probíhá jednou na výřez před založením domů a vozovek. Využívá souvislou síť po osmi metrech. Vztahuje se na místa u budov, zpevněných ploch a ulic, směrem do okolní krajiny slábne. Hra zachová vodu, český DMR 5G i záložní místní reliéf.

1. Porovnání protilehlých bodů odhalí ostrý zlom v povrchu. I strmá rovnoměrná ulice tímto testem projde bez zásahu do svého převýšení.
2. V okolí zlomů hra hledá úzké výstupky ve třech poloměrech od 48 do 176 m. Pomocí místních minim a maxim odhadne okolní povrch pod falešným vrcholem. U širšího návrší vyžaduje větší rozdíl výšek. Všechny tyto meze jsou odhady hry.
3. Dva průchody sousedními výškami na souši změkčí zbývající hrany. U vozovek od čtyř metrů šířky přiblížíme přilehlé vrcholy výšce osy ulice, čímž omezíme nežádoucí boční náklon. V křižovatkách se použije vážený průměr. Tato úprava podle osy se netýká mostů, tunelů ani kolejí.

Algoritmus může potlačit i část skutečného ostrého zlomu, například u opěrné zdi. V blízkosti vody, velmi vysoké zástavby nebo mimo dosah přesného výškopisu mohou zůstat chyby. Mostní konstrukce, viadukty ani sklony pro bezpečnou dopravu z těchto údajů nelze určit.

### Kontrola sklonu ulic

V prohlížeči jsme uložili místní síť terénu po načtení výškopisu, vektorů a pokryvu. Na stejných osách komunikací od čtyř metrů šířky jsme vyhodnotili absolutní podélný sklon terénu před změnou a po ní. Tabulka uvádí 95. percentil. Jde o porovnání herních modelů, nikoli terénní měření.

| Okolí | Střed výřezu v pořadí délka, šířka | Počet vzorků | Před úpravou | Po úpravě |
| --- | --- | ---: | ---: | ---: |
| New York, Times Square | −73.98513, 40.75803 | 7 031 | 44,86 % | 2,77 % |
| New York, Empire State Building | −73.9857, 40.7485 | 7 367 | 32,82 % | 2,82 % |
| New York, World Trade Center | −74.0096, 40.71105 | 6 825 | 35,23 % | 3,54 % |
| New York, Wall Street | −74.0112, 40.7062 | 4 853 | 43,23 % | 3,49 % |
| New York, Brooklyn | −73.9897, 40.6933 | 8 068 | 4,61 % | 4,14 % |
| San Francisco, Nob Hill | −122.4141, 37.793 | 8 720 | 15,23 % | 15,90 % |
| San Francisco, Lombard Street | −122.4188, 37.8021 | 7 336 | 15,76 % | 16,93 % |
| Praha, Staroměstské náměstí | 14.421, 50.0873 | 5 947 | 5,06 % | 5,06 % |
| Tokio, Šindžuku | 139.704, 35.691 | 9 387 | 13,79 % | 6,09 % |
| Singapur, centrum | 103.852, 1.289 | 4 556 | 29,24 % | 6,13 % |

Vzorky leží ve čtverci o straně 1 800 m kolem středu, po osmi metrech od počátku každého úseku délky alespoň tři metry. Sklon se počítá z výšek čtyři metry před bodem a za ním ve směru úseku. Vynechali jsme mosty, tunely, koleje a vzorky v kontaktu s vodou. Kontrola proběhla před doplněním nábřežních zdí. Při novém vydání map nebo výpadku podkladů se mohou hodnoty změnit.

## Domy v dalších zemích

[Google Open Buildings Temporal 2.5D](https://sites.research.google/gr/open-buildings/temporal/) pokrývá více než sto zemí, zejména v Africe, Asii a Latinské Americe. Používáme vydání v1 pro rok 2023, [Sirko a kol.](https://arxiv.org/abs/2310.11622), podle nabídnuté [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Stejnou licencí se řídí odvozený [rejstřík](../data/planeta/open-buildings/v1-2023.bin). Zdrojové výšky využívají upravená data Copernicus Sentinel z roku 2023. [Postup přístupu k veřejným souborům](https://github.com/google-research/google-research/blob/master/building_detection/open_buildings_temporal_download_region_geotiffs.ipynb) funguje bez klíče pro Earth Engine.

Hra používá přehled ve čtyřmetrovém kroku odpovídajícím efektivnímu rozlišení. Ověřuje skóre přítomnosti budovy alespoň 0,55 a výšku do 100 m. Práh je volba hry, skóre není kalibrovaná pravděpodobnost. Přednost mají dvojice bloků nejblíže hráči (do 2,35 MB), zbytek výřezu se dočte, dokud to dovolí lhůta a celkový limit 8,6 MB.

U českých i světových výšek se počítá pouze uvnitř již známého půdorysu po vynechání dvorů. Alespoň čtyři platné vzorky musí pokrývat alespoň 52 % zkoušených bodů. U Open Buildings vychází výška ze 69. percentilu, aby se potlačily nízké okraje, výstupky a komíny. Velký rozptyl, průchody a neobvykle vysoké hodnoty u malých staveb odhad vylučují. Různá stáří snímků, staveb a blízké stromy mohou přesto výsledek zkreslit.

[GlobalBuildingAtlas](https://github.com/zhu-xlab/GlobalBuildingAtlas#access-to-the-data) výslovně omezuje automatické požadavky na svoji prohlížecí službu WFS. Hra ji nekontaktuje. Autoři [rozlišují licence a upozorňují na nesoulad s ODbL](https://github.com/zhu-xlab/GlobalBuildingAtlas#license-notice). GBA.ODbLPolygon poskytuje půdorysy, zatímco GBA.Polygon, GBA.Height a GBA.LoD1 mají licenci CC BY-NC 4.0. Tyto výšky jsme do hry ani připravených dat nepřevzali.

## Přenos, obnova katalogů a test

Pro každý výřez je limit CHM 2 048 000 B, úsporně 900 000 B. GEM-15 má limit 1 950 000 B a Open Buildings 8 600 000 B. U ČÚZK platí samostatně 850 000 B pro DMR a 2 350 000 B pro DMP, úsporně 950 000 B pro DMP. ČSÚ má limit 1 170 000 B a 9 000 bodů. Esri má limit 850 000 B a 5 000 prvků na jeden čtverec. VIDA má limit 1 450 000 B a šest dlaždic. Esri a VIDA se načítají souběžně s lhůtou 3,1 s, pro sousední výřez chystaný za letu 6 s. Jde o limity příslušných vrstev nad rámec základní mapy. Při čtení archivů ověřujeme HTTP 206 a délku odpovědi. Výřezy archivů sdílejí mezipaměť nejvýše 112 položek a 28 MiB, s platností sedm dnů. Spotřeba sítě může být při dalším letu nižší. Adresa dlaždice, požadovaný rozsah nebo zaokrouhlený rámeček prozrazují poskytovateli přibližné okolí hráče. Požadavky neposílají přihlašovací údaje ani odkaz na stránku.

Repozitář obsahuje pouze malé odvozené katalogy dostupnosti těchto vrstev. Celé mapy zůstávají u poskytovatelů. Pro běžný provoz se generátory nespouštějí. K obnově stačí Python 3.10+ a pro první skript balíček `duckdb`. Volitelná složka `--cache` u posledního generátoru šetří opakovaný přenos veřejných manifestů. Nové vydání dat vyžaduje kontrolu formátu a změnu verzovaných cest.

```sh
python3 tools/build_planeta_chm.py
python3 tools/build_planeta_gem.py
python3 tools/build_planeta_open_buildings.py --cache /tmp/svet-ob-2023
node --test tools/test_planeta_teren.mjs tools/test_planeta_registr.mjs tools/test_planeta_podrobnosti.mjs tools/test_planeta_online.mjs tools/test_planeta_porost.mjs
```

Stav při ověření 20. prosince 2026 byl 213 109 dlaždic korun v masce 11 182 B, 13 485 výřezů GEM v mapě 3 290 B a 13 988 skupin v 151 manifestech Open Buildings v rejstříku 99 052 B. Testy kontrolují i přechod datové hranice, chyby komprese, pořadí zdrojů, odmítnutí úplné odpovědi na částečný požadavek a vypnutí sítě.

## Zkouška v prohlížeči

Při ověření veřejného režimu v Chromiu a WebKitu se pracovní vlákno obešlo bez dotazů na Overture. U bodu 36,817° v. d. a 1,286° j. š. v Nairobi přibylo 1 046 půdorysů z VIDA ke 3 380 původním. Na Bali u 115,272° v. d. a 8,45° j. š. jich v Chromiu přibylo 4 296 ke 277 původním. Výsledek závisí na stáří map a dostupnosti dlaždic.

Na veřejných místech v Česku jsme v Chromiu vybrali přiřazené obrysy nad 40 m² s kódem pro tři nadzemní podlaží. Níže je počet modelů s konkrétním údajem o třech podlažích po spojení mapy, ČSÚ a DMP. Část modelů se při rozporu opírá o jiný počet z mapy nebo jen o výšku v metrech.

| Okolí | Odpovídající obrysy s kódem 03 | Modely s třemi podlažími |
| --- | ---: | ---: |
| Praha, Ladronka | 532 | 531 |
| Praha, Staroměstské náměstí | 304 | 276 |
| Brno, centrum | 337 | 290 |

Kontrola dokládá přenos údajů do modelů. Přesnost jednotlivých domů by vyžadovala srovnání s nezávislým měřením. V pražském centru zůstala u všech 73 rozpoznaných částí kostelů se zadanou výškou od 15 m původní výška po spojení s českými zdroji.

Pražský výřez u 14,4235° v. d. a 50,0873° s. š. protíná svislou hranu dvou souborů CHMv2. Po zohlednění rozdělených řádků se na testovací síti po 6 m snížil počet míst bez vzorku z 19 642 na nulu. První načtení korun včetně vzorkování v Chromiu trvalo přibližně 2,43 s při 877 kB, stejné místo z mezipaměti přibližně 46 ms. Při dalším posunu asi o 107 m se stahovaly tři nové úseky o souhrnné velikosti 112 kB. Jde o výsledky jednoho běhu samotné vrstvy, rychlost celé hry záleží také na dalších zdrojích, síti a zařízení.
