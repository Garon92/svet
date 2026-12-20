# Hladiny a podélné profily v Živé planetě

Kde se v jediném online výřezu potkávají moře, jezera a řeky, nestačí jedna výška vody. Podobně stezka vedená po úbočí potřebuje malý příčný sklon i tam, kde její osa výrazně stoupá. Výpočet ve workeru používá metry, skutečný půdorys, místní výškopis a stejnou trojúhelníkovou síť jako pohyb postavy. Neobsahuje pravidla podle názvu lokality nebo souřadnic.

## Výškové podklady a voda

1. V místech s neúplným pokrytím GEM porovnáváme překryv s původním výškopisem mimo vodu. Oprava vyžaduje minimálně 80 vzorků, odchylku mediánu alespoň 18 m, malý mezikvartilový rozptyl a shodu nejméně čtyř částí výřezu i 80 % částí s dostatkem vzorků. Výšku chybějících míst upravíme podle 30. percentilu rozdílů na souši. Tam, kde je GEM dostupný, má přednost. Stejnou chybu u nejbližšího prstence horizontu lze nahradit daty z nižšího přiblížení po ověření proti společné ploše.
2. Z OpenMapTiles zachováme během přípravy rozlišení oceánu, jezera a řeky. Vodu propojujeme jen podél šesti hran sítě. Široká vodní plocha na třech okrajích v nulové výšce může představovat záliv vedený jako jezero.
3. Pro souvislou vodní plochu bereme medián výšek vnitřních bodů, podle dostupnosti s odstupem od břehu. U neúplného výškopisu kontrolujeme i nízký kvantil břehů. U řek s mírným rozsahem výšek zjišťujeme, zda výška soustavně roste s polohou. Při silném rozptylu bez souvislého spádu volíme nižší kvartil výšek. Řekám s jasným poklesem vyhlazujeme výšky uvnitř jejich komponenty.
4. Výška moře zůstává nulová. Vyšší nádrže dostanou vlastní síť. Průsečnice hladiny a dna určuje břeh pro vykreslování i postavu. Změny podkladu cesty podél břehu vždy respektují výšku sousední vody. Zrcadlový odraz moře se nepřenáší na hladiny nad ním.

V kontrolním výřezu Central Parku ležely původně všechny plochy na nule. U dvou velkých oddělených nádrží vychází odhad 36,87 m a 16,73 m nad mořem. Medián převýšení nejbližšího suchého uzlu vůči hladině klesl z 36,24 na 0,12 m a ze 17,82 na 1,15 m. Každá spojnice mokrého a suchého uzlu se počítá jednou. V Reykjavíku vyšla oprava původního rastru o 68,3 m dolů. Počítá se vždy znovu z aktuálního překryvu. Tato čísla popisují kontrolovaný výřez a nejsou geodetickým měřením.

## Cesty a koleje

Ve městě při souvislém stoupání na délce 48 m zachováváme část jemnějšího reliéfu. Na osách silnic a pěších cest vzorkujeme po nejvýše 7 m a tlumíme změny sklonu se zohledněním vzdálenosti sousedů. Přímá rampa má nulovou druhou diferenci. K okolním vrcholům terénu přeneseme výšku kolmého průmětu na osu i požadovaný podélný sklon. V kříženích rozhoduje vzdálenost, šířka a váha druhu cesty. Vynecháváme tunely, schody a mosty s vlastní mostovkou.

Na železnici propojujeme uzly včetně švů linií a větví. Rozestupy vzorků jsou nejvýše 5 m. Po úpravě podkladu probíhá druhý průchod s kontrolou výšky pod oběma kolejnicemi. Výsledný profil sdílejí obě kolejnice, pražce, štěrk i chůze. Podle blízkosti se přidávají boční plochy a pražce. Nástup mostu přebírá úroveň lože. Přidané vzepětí vlastní mostovky je u kolejí mírnější než u silnic.

## Kontrolní výřezy

Srovnání původního a nového výpočtu na týchž uložených podkladech online výřezů. Souřadnice jsou délka a šířka středu ve stupních. Pracujeme s body v pásmu ±1 200 m od středu v obou osách. Vzorky podél linií po 4 m přeskakují vodu, tunely, mosty a schody. Seskupení podle šířky rozlišuje trasy od 4 m a užší cesty včetně pěšin. Metriky používají absolutní hodnoty.

- Příčný sklon je 95. percentil rozdílu výšek ve vzdálenosti 2 m od osy na každou stranu u širších cest. U úzkých cest jde o 38 % šířky, nejvýše 90 cm na každou stranu.
- Podélný sklon je 90. percentil průměrného stoupání na délce 80 m. Popisuje zachování charakteru delších svahů.
- Nerovnost kolejí je 95. percentil vzdálenosti středu šestnáctimetrového úseku od přímky jeho konců. Původní koleje ležely na terénu, nový výpočet používá profil lože. Zaokrouhlení na celé centimetry může skrýt malé rozdíly.

| Místo | Střed | Příčně široké % | Příčně úzké % | Podélně široké % | Podélně úzké % | Koleje cm |
|---|---|---:|---:|---:|---:|---:|
| Central Park | -73.97, 40.779 | 1,75 → 2,17 | 9,87 → 5,10 | 2,30 → 2,28 | 3,02 → 2,85 | — |
| Reykjavík západ | -21.9393, 64.1461 | 7,41 → 2,67 | 61,15 → 4,39 | 4,66 → 3,81 | 14,70 → 2,31 | — |
| Reykjavík východ | -21.926, 64.1424 | 4,28 → 3,25 | 53,97 → 4,87 | 4,63 → 4,30 | 9,32 → 2,75 | — |
| San Francisco | -122.41443, 37.79296 | 4,92 → 5,25 | 13,84 → 7,46 | 12,85 → 12,74 | 11,37 → 11,28 | — |
| Čelákovice | 14.76876, 50.17204 | 8,58 → 3,38 | 15,06 → 7,19 | 2,24 → 2,23 | 1,71 → 1,80 | 22 → 2 |
| Lausanne | 6.6278, 46.5189 | 10,43 → 9,83 | 21,76 → 13,08 | 8,83 → 8,81 | 8,54 → 8,56 | 8 → 1 |
| Tyrolsko | 11.293, 47.3567 | — | 64,61 → 16,84 | — | 26,35 → 25,61 | — |
| Innsbruck | 11.3988, 47.2601 | 12,69 → 10,28 | 23,27 → 7,99 | 4,46 → 4,53 | 5,52 → 5,55 | 3 → 2 |
| Lisabon | -9.136, 38.708 | 14,20 → 12,00 | 27,07 → 17,23 | 11,58 → 11,55 | 8,65 → 8,64 | 9 → 3 |
| Praha | 14.4111, 50.08637 | 15,33 → 9,44 | 42,32 → 22,58 | 4,90 → 4,82 | 6,31 → 6,36 | 12 → 1 |
| Ósaka | 135.4987, 34.7007 | 3,63 → 4,03 | 9,97 → 6,89 | 3,80 → 4,37 | 3,90 → 4,45 | 5 → 2 |
| Melbourne | 144.967, -37.817 | 7,00 → 7,05 | 9,47 → 7,44 | 5,23 → 5,57 | 5,23 → 5,48 | 1 → 1 |
| Nairobi | 36.822, -1.288 | 4,89 → 4,22 | 9,36 → 4,88 | 3,96 → 3,90 | 3,80 → 3,75 | 6 → 2 |
| Hongkong | 114.17, 22.298 | 4,73 → 4,86 | 12,59 → 6,67 | 4,48 → 4,35 | 4,44 → 4,33 | 6 → 2 |
| Peking | 116.427, 39.904 | 6,12 → 5,45 | 16,01 → 8,23 | 5,12 → 4,90 | 5,09 → 4,94 | 15 → 3 |
| Lima | -77.0546, -12.044 | 3,36 → 2,21 | 4,16 → 2,44 | 2,00 → 1,97 | 1,99 → 1,98 | 2 → 0 |
| Kapské Město | 18.421, -33.925 | 8,57 → 6,29 | 12,83 → 6,26 | 7,71 → 7,67 | 5,60 → 5,54 | 6 → 2 |
| São Paulo | -46.655, -23.562 | 7,99 → 6,19 | 12,35 → 6,65 | 8,84 → 8,77 | 8,40 → 8,40 | — |
| Kjóto | 135.78, 34.967 | 6,80 → 5,42 | 22,01 → 9,68 | 7,66 → 7,56 | 15,17 → 15,29 | 3 → 1 |
| Soul | 126.977, 37.5765 | 6,45 → 5,82 | 17,69 → 10,16 | 6,64 → 6,57 | 8,25 → 8,44 | — |
| Tokio | 139.704, 35.691 | 3,58 → 3,40 | 7,59 → 4,75 | 3,58 → 3,45 | 3,51 → 3,44 | 6 → 2 |
| Rio de Janeiro | -43.165, -22.955 | 17,55 → 7,17 | 71,36 → 30,15 | 6,44 → 6,34 | 19,28 → 18,53 | — |

Medián přírůstku času přípravy výšek, městského podkladu, vody a tras v tomto průchodu na vývojovém počítači byl přibližně 77 ms na výřez. Čas zahrnuje i opětovné dosazení dostupných vzorků GEM u nové verze. Nezahrnuje síťový přenos ani vykreslování.

### Omezení

Výsledek závisí na pokrytí vektorovými daty, správné klasifikaci vody a hustotě výškopisu. Mělká odpojená část přístavu se může jevit jako rybník a úzký tok může mezi uzly zmizet. Přesná poloha hladiny, koruna hráze, převýšení kolejnic v oblouku a projektové sklony pro trať nejsou v těchto podkladech spolehlivě doložené. V husté síti různě orientovaných cest může lokálně příčný sklon i vzrůst. Na ostrých svazích zůstává limitem rozestup uzlů 8 m. Čísla porovnávají oba modely, shodu s měřením v terénu by bylo nutné ověřit nezávislými profily.

Regresní zkoušky lze spustit příkazem `node --test tools/test_planeta_profily.mjs tools/test_planeta_mosty.mjs`.
