# Střechy, komíny a vikýře

Mapa obyčejně zná jen půdorys domu. Střechu si k němu hra skládá sama, na celém světě stejným
postupem. Co mapa o střeše uvádí, má přednost.

## Plochá, nebo šikmá

O každém domě bez značky v mapě rozhoduje [jedno pravidlo](../assets/planeta/krov-domu.js) pro celý svět.
Nejvíc váží země, potom velikost a výška domu, nejméně jeho typ. V poušti a u řadových domů na
severovýchodě Spojených států, v San Francisku a v Québecu přibývá plochých střech. Sousedé mívají střechu
stejnou, spojené domy ještě častěji.

Váhy vyšly ze 107 tisíc domů ve 155 čtvrtích, u kterých střechu zná mapa nebo ji změřil letecký laser. Každou
čtvrť pravidlo hádalo, aniž ji předtím vidělo:

| Domy, u kterých sedí plochá i šikmá | Dřív | Teď |
|---|---|---|
| 39 čtvrtí změřených laserem | 71 % | 83 % |
| 94 čtvrtí podle značek v mapě | 75 % | 82 % |

Zkoušeli jsme i neuronovou síť nad leteckým snímkem. Ve městech, která neznala, byla horší než tohle
pravidlo, proto ve hře není.

## Jak se střecha složí

[Krov](../assets/planeta/krov.js) rozdělí pravoúhlý půdorys na obdélníky. Nad každým postaví svahy se
stejným sklonem a stejně vysokým okapem, takže se křídla domu protnou v úžlabí. Šikmá nároží,
arkýře a drobné zuby v půdorysu srovná. Kdo pravoúhlý není, má jednodušší střechu z
[dřívějších tvarů](../assets/planeta/strechy.js).

[Směr hřebene](../assets/planeta/krov-domu.js) se hledá v tomto pořadí:

1. značka `roof:direction` nebo `roof:orientation` v mapě,
2. společná zeď: řadový dům má hřeben od souseda k sousedovi, i když je hlubší než širší,
3. delší strana domu.

Druhé pravidlo jsme ověřili na 6 000 domech ve 29 evropských čtvrtích, u kterých mapa směr uvádí. Platí
u 87 % z nich. Pravidlo „vždy podél delší strany“ by vyšlo jen u 28 %.

Hřeben končí štítem, polovalbou, nebo valbou. Domy v jedné řadě mají konec i sklon stejný.

Městský dům o třech a více patrech může mít i mansardu, tedy střechu s dolní strmou a horní mírnou
částí a s vikýři. V mapě skoro nikdy označená není, proto ji hra přidává odhadem: ve Francii severně od
Lyonu asi u poloviny takových domů, v Lucembursku a Belgii u pětiny až čtvrtiny, jinde ve střední a
severní Evropě, v Kanadě a Argentině jen občas.

## Podle čeho se řídí

| Vlastnost | Zdroj |
|---|---|
| Podíl štítů a valeb | značky `roof:shape` z OpenStreetMap ve [200 zemích](../assets/planeta/strechy-zeme.js) |
| Podíl plochých střech | tytéž značky, v 98 zemích odhad podle stavebních zvyklostí |
| Sklon | laser v 5 zemích, výšky střech z mapy v dalších 11, jinde odhad |
| Přesah okapu a štítu | odhad podle země a typu domu |
| Mansardy | odhad podle země, u městských domů od tří pater |
| Komíny, vikýře a střešní okna | odhad podle země |

Podíly připraví [nástroj](../tools/build_planeta_strechy.py) ze statistik
[taginfo](https://taginfo.geofabrik.de/), © přispěvatelé OpenStreetMap, ODbL. U málo zmapovaných zemí je
přiblíží k průměru okolí. Ploché střechy mají odhad tam, kde lidé zapsali jen pár domů nebo si vybírali: v Turecku
hlavně valby, na Slovensku hlavně paneláky.

Sklon na šířce domu skoro nezávisí. Ukázal to laser na 61 tisících domech: české střechy mají prostřední polovinu
mezi 27° a 36°, nizozemské mezi 32° a 42°, jihofrancouzské kolem 18°. Široký nízký dům má proto střechu vyšší než zdi.
Haly a velké nízké prodejny mají sklon mírný.

## Zeď nad okapem

Trojúhelník štítu pokračuje ve [stejném zdivu](../assets/planeta/krov-kresba.js) jako stěna pod ním, včetně
výšky cihel a prken. Okna v něm jsou jen tam, kde má okna i stěna. Blízký dům má navíc žlaby, podbití a
okrajová prkna. V chudších zemích žlaby chybějí.

## Komíny a vikýře

[Komín](../assets/planeta/kominy.js) stojí tam, kde bývá: v Británii a Irsku u společné zdi a s řadou
keramických nástavců, v Severní Americe a Austrálii u štítu, ve střední Evropě poblíž hřebene. V tropech
a v Japonsku chybí.

[Vikýř](../assets/planeta/vikyre.js) dostane jen střecha dost strmá a vysoká na to, aby pod ní bylo místo.
Nizozemsko má vikýře ploché, střední Evropa i sedlové. Ostatní podkroví mívají střešní okno.

Nic z toho nepřesahuje půdorys domu a po střeše i vikýři se dá chodit.

## Země na pobřeží

Zjednodušené hranice států odříznou i celá přístavní města. U 69 z 992 zkoušených měst hra zemi neznala
a zvyky země v nich neplatily. Domy, komíny, auta a letadla se tam teď řídí nejbližší zemí do 8 km. Kde jsou
blízko dvě, zůstává země neznámá. Pas a zvířata dál používají jen jistý údaj.

## Co je odhad

Plochá, nebo šikmá střecha bez značky v mapě je odhad, asi u každého pátého až šestého domu nesedí. Směr, sklon,
přesah, komíny i vikýře jsou bez značky také odhad. Skutečný dům může vypadat jinak.

Tvary, stěny pod střechou, chůzi po ní a umístění komínů hlídá
[samostatný test](../tools/test_planeta_krov.mjs).
