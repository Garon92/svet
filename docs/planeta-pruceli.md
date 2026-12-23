# Průčelí domů podle úřední evidence

Mapa u většiny domů neříká, kolik mají oken, jestli mají balkony a z čeho jsou. Hra to dřív odhadovala
hlavně z výšky a z regionu, a tak v ulicích činžáků stály paneláky a tovární haly měly obytná okna.
Teď se nejdřív podívá do veřejné evidence budov. Kde evidence není, rozhodne stáří zástavby z družice
a tvar půdorysů.

Přesnou podobu průčelí žádný z těchto zdrojů neuvádí. Počet oken na patře, barva omítky a tvar balkonů
zůstávají odhadem podle doby, místa a účelu stavby.

## Odkud víme rok stavby

[Evidence budov](../assets/planeta/evidence.js) má pro každé místo nejvýš jeden zdroj. Hra posílá jen výřez
zaokrouhlený na 0,004 stupně, z odpovědi si nechá polohu, rok, účel, stavivo a počet podlaží a bytů.
Adresy ani čísla budov nežádá. Licence jsme ověřili u zdrojů 23. 12. 2026.

| Území | Zdroj | Co z něj hra bere | Podmínky |
| --- | --- | --- | --- |
| Česko | [RÚIAN](https://www.cuzk.gov.cz/ruian/), © ČÚZK | rok, stavivo, podlaží, byty, účel | CC BY 4.0 |
| Francie | [BD TOPO](https://geoservices.ign.fr/bdtopo), © IGN | rok, stavivo, podlaží, byty, účel, výška okapu | Licence Ouverte 2.0 |
| Nizozemsko | [BAG](https://www.kadaster.nl/zakelijk/registraties/basisregistraties/bag), © Kadaster | rok, účel, počet jednotek | Public Domain Mark 1.0 |
| Švýcarsko | [GWR](https://www.housing-stat.ch/), © BFS | rok nebo období, podlaží, byty, účel | [volné užití s uvedením zdroje](https://www.geo.admin.ch/en/general-terms-of-use-fsdi) |
| Vídeň | [Gebäudeinformation](https://digitales.wien.gv.at/open-data/), © Stadt Wien | období, podlaží, účel, paláce | CC BY 4.0 |
| New York | [PLUTO](https://data.cityofnewyork.us/d/64uk-42ks), NYC DCP | rok, podlaží, byty, účel, lofty | NYC Open Data |
| San Francisco | [Assessor Property Tax Rolls](https://data.sf.gov/d/wv5m-vpq2), DataSF | rok, podlaží, byty, účel | PDDL 1.0 |
| Melbourne | [Buildings (CLUE)](https://data.melbourne.vic.gov.au/explore/dataset/buildings-with-name-age-size-accessibility-and-bicycle-facilities/), City of Melbourne | rok, podlaží, účel | CC BY 4.0 |

Chicago jsme vyřadili. Jeho podmínky vyžadují, aby web zveřejnil předepsané prohlášení a nesl případné nároky.

Na jednom půdorysu bývá víc záznamů, třeba vchody. Rok je prostřední z nich, účel a stavivo hra přijme
jen při jasné většině. Výšku změřenou nebo zapsanou v mapě evidence nemění.

Na zbytku světa pomáhá [World Settlement Footprint Evolution](https://geoservice.dlr.de/web/datasets/wsf_evo),
© DLR 2024, CC BY 4.0. Ukazuje, od kterého roku mezi lety 1985 a 2015 je místo zastavěné, v síti 30 metrů.
Rok 1985 znamená jen „tehdy už stálo“, o stáří domu nic neříká. Uplatní se proto až od roku 1988.

Obě vrstvy se stahují jen na rychlém připojení. Při výpadku hra pokračuje bez nich.

## Tvar zástavby

[Bloky](../assets/planeta/bloky.js) spojí domy, které se dotýkají stěnami. Uzavřený blok kolem dvora je široký
a hustě zastavěný, řada panelových sekcí úzká. Bez roku stavby se tak činžáky a sídliště rozliší
kdekoli na světě. Kůlna nebo garáž dva domy nespojí.

## Jak dům dostane průčelí

[Sloh](../assets/planeta/sloh.js) vybírá podle roku, staviva, účelu a místních zvyklostí:

- Do roku 1920 dostane evropský dům průčelí s římsami, větší honosný dům průčelí paláce. V Nizozemsku, Británii
  nebo v New Yorku bývá z režného zdiva.
- Mezi lety 1921 a 1960 převládá prostý činžák s hladkou omítkou a trojdílnými okny.
- Panelák vyžaduje stavivo nebo dobu a volně stojící dům. Část je zateplená a natřená, část má viditelné spáry.
- Od roku 1992 má dům velká okna, předsazené balkony a zasklený vchod.
- Prosklené jsou kancelářské budovy od roku 1992. Starší kanceláře mají zdivo a okna.
- Stará tovární hala má cihly a velká dělená okna. Mladší haly a sklady mají plech, garáže a trafostanice okna nemají.

Zábradlí francouzských oken, okenice a balkony se řídí zvyklostmi země. Pařížský dům má průběžný balkon ve druhém
a předposledním patře, barcelonský malý balkon u každého okna. Český dům okenice skoro nikdy nemá.
[Barvy omítek](../assets/planeta/kraje.js) jsou zvlášť určené pro 24 měst. Podíly jsou naším odhadem.

Muzea, divadla, radnice a další známé stavby celého světa, hrázděné domy a přístřešky popisuje
[samostatný dokument](planeta-stavby.md).

Slepé zdi zůstávají tam, kde dům sousedí s jiným. [Stěna](../assets/planeta/zdivo.js) delší než 18 metrů má okna nad
přízemní přístavbou a delší než 28 metrů i nad vyšším sousedem. Totéž platí pro dům aspoň
o sedm pater vyšší, než je soused, a pro novou obchodní nebo veřejnou budovu vyšší o dvě patra.
Kratší štít bývá požární zeď a má jen šedší nahození.

Úřad, škola nebo nádraží z poválečné doby má rovná okna bez říms a oblouků. Bez známého
roku to platí i ve východní a jižní Asii, v tropech, ve východní Africe, pro ploché
střechy a pro domy na sídlišti. Výjimkou je socialistický realismus: v zemích východního
bloku mají domy z let 1950 až 1957 (v Sovětském svazu od roku 1946) římsy a šambrány,
třeba v Porubě. Projeví se to jen u domů, u kterých známe rok.

## Stavivo z mapy

Mapové dlaždice nesou u domu jedinou barvu. Když v OpenStreetMap chybí barva zdi, ale je tam stavivo, zapíšou
[pevný kód](https://github.com/openmaptiles/openmaptiles/blob/master/layers/building/building.sql):
sklo je `#5a81a0`, cihla `#bd8161`, kámen `#b4a995` a tak dál. Hra ho dřív brala jako nátěr, takže skleněný mrakodrap
mohl vyjít jako modrý cihlový dům. Teď z kódu [pozná stavivo](../assets/planeta/zastavba.js) a barvu zdi zvolí podle něj.

- Skleněná budova je prosklená, i když je to úzké schodiště nebo jeden díl věže.
- Cihlový dům má spáry cihel, v Británii, Irsku, Belgii, Nizozemsku a Dánsku podobu řadového domu.
- Plechová nízká stavba je hala, věž s plechovým obkladem má okna.
- Kamenný venkovský dům má malá okna, vysoký kamenný obklad je hladký.
- Omítnutý, betonový nebo kamenný dům už nedostane náhodně cihly ani prkna.
- Sytě modrý nebo zelený dům bez udaného staviva má sklo nebo moderní průčelí, ne modré cihly.

Jen kód místo barvy mělo 15 % domů v centru Seattlu (366), 8 % v Londýně (675) a Vancouveru (275), 3 % v New Yorku (288)
a 1 % v Praze (45). Měřeno 23. 12. 2026 v okolí místa přistání.

Mrakodrap bývá v mapě poskládaný z mnoha úzkých dílů. [Hra je sečte](../assets/planeta/odskoky.js), a když jich je víc než tři
a mají dohromady aspoň 180 m², dostanou okna jako jedna budova. Barevná pole a spáry panelů patří jen sídlištím střední
a východní Evropy a bývalého Sovětského svazu, jinde má věžák jednobarevnou zeď.

## Co se změnilo

Počet domů podle průčelí do 350 metrů od místa přistání, měřeno 23. 12. 2026:

| Místo | Dřív | Teď |
| --- | --- | --- |
| Praha, Vinohrady | 268 paneláků, 79 činžáků | 16 paneláků, 226 činžáků, 89 prostých činžáků, 51 hal |
| Praha, Karlín | 143 paneláků | 3 paneláky, 176 činžáků, 27 ústavů, 22 novostaveb |
| Amsterdam | 617 omítaných činžáků | 491 cihlových, 192 omítaných, 188 řadových |
| New York, Midtown | 273 panelových, 15 cihlových | 141 bytových, 111 cihlových, 95 paláců, 47 prosklených |

## Barvy omítek a pálených střech

**Omítky.** Střední a východní Evropa (26 zemí) měla jen pět odstínů, mezi nimi růžový, mátový a hnědý, a žádný
bílý ani šedý. [Nová paleta](../assets/planeta/oblasti.js) vychází z odrazivostí změřených na fotkách pražských ulic.
Sedmnáct odstínů patří novým nátěrům, hlavně bílým a světle šedým, sedm starším tvrdým omítkám. Pro ostatní země je to
odhad. Města se známou barvou, třeba Vídeň, mají dál vlastní seznam. Dva domy se stejným nátěrem se navíc o pár procent
liší jasem.

**Pálená taška.** Na leteckých snímcích je vybledlá. Medián poměru červené k zelené v lineárních barvách:

| Místo a zdroj | Snímek | Ve hře po úpravě |
| --- | ---: | ---: |
| Praha, Žižkov (ČÚZK) | 1,87 | 2,57 |
| Telč (ČÚZK) | 2,23 | 2,71 |
| Dubrovník (Esri) | 2,14 | 2,67 |
| Florencie (Esri) | 1,53 | 2,07 |

Na fotkách z ulic vychází kolem 3,1. Funkce `sytaTaska` v [krytina.js](../assets/planeta/krytina.js) poměr posune o 62 %
zbývající cesty ke třem a ubere modrou. Jas střechy se nemění, jen velmi světlá taška ztmavne na odrazivost 0,56.
Úprava platí pro střechy s taškovou krytinou. Šedé, hnědé a ploché střechy a barvy zapsané v mapě zůstávají, jak byly.

**Štíty.** Štít široký aspoň 4,6 metru a vysoký aspoň 2 metry má jedno nebo dvě okna a nad nimi okénko na půdu, pokud
se pod šikminu vejdou. Do štítu, ke kterému přiléhá vyšší soused, okno nepatří. Dřív tam byly větrací otvory, nebo nic.
Skutečná poloha oken není v žádném otevřeném zdroji, jde o odhad.

## Proč ne Google Street View

[Podmínky Google](https://cloud.google.com/maps-platform/terms) v bodě 3.2.3 zakazují snímky hromadně stahovat, ukládat
i odvozovat z nich vlastní data, jako příklad uvádějí soupis stromů podle Street View. Hra proto měří okna a stěny jen z volných snímků [Panoramax](planeta-fotodomy.md), kde existují. Snímky samotné neukazuje.

## Testy

`node --test tools/test_planeta_evidence.mjs` ověří převod všech evidencí, zaokrouhlení polohy v dotazu, výpadky, barvy
družicové mapy, rozlišení bloku a panelové řady a výběr průčelí podle roku. Dostupnost služeb test nekontroluje.
`node --test tools/test_planeta_staviva.mjs` ověří kódy staviva, jejich průčelí a mrakodrapy z úzkých dílů.
