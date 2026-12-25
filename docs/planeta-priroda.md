# Živá planeta zblízka

## Jak se skládá povrch

Hráč se pohybuje v metrech. Výška oka se odvozuje ze stejné kostry jako model
cestovatele. Všechny výřezy používají stejná pravidla. V nabídce **Data** jsou
podklady, které se při konkrétním přistání skutečně podařilo použít.

[Mapové polygony](../assets/planeta/online.js) při převodu rozlišují způsob
využití pozemku a povrch. Polygony obytné zóny mohou kolem domů obsahovat
trávník, zahradu nebo dvůr. Hřiště, sady, zahrádkářské kolonie a parkové louky
mají vlastní pravidla. Vyplněné plochy pěších zón, voda a půdorysy domů mají
před odhadem trávy přednost. [Klasifikátor](../assets/planeta/puda.js) počítá
s přebytkem zelené, barvou stínu i hustotou přilehlých střech. Podle jednoho
zeleného pixelu nelze určit, zda jde o zahradu, keř či zelenou střechu.

Kde [úřad dovoluje zobrazit letecké snímky](planeta-ortofota.md), hra z nich čte i barvu
střech a trávu. V Česku je to [Ortofoto ČR](https://geoportal.gov.cz/php/micka/record/basic/CZ-CUZK-ORTOFOTO-R?dlang=eng)
z [mapové služby](https://ags.cuzk.gov.cz/arcgis1/rest/services/ORTOFOTO/MapServer).
© ČÚZK, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Ze snímku odvozujeme barvu uvnitř půdorysu a odhad trávy. Při načtení jednoho
online výřezu se žádá jediný obrázek o rozměru 1 024 × 1 024 bodů z území
1 536 × 1 536 m se středem zaokrouhleným na 0,004°. Služba tak zná prohlíženou
oblast. V režimu šetření dat a bez internetu se požadavek vynechává.
Pracovní vlákno obraz po zpracování uvolní. Pro zobrazení zůstane jen maska
s krokem dva metry uprostřed výřezu a odhady barev. Hranice mohou být posunuté
a rok, počasí i roční období se u jednotlivých snímků liší. V ostatních zemích
pomáhá zejména [Sentinel-2](planeta-snimky.md).

Skutečné snímky se kreslí i přímo na zem a střechy a koruny stromů podle nich
dostanou odstín. Postup je v kapitole
[Skutečné snímky na povrchu krajiny](planeta-snimky.md#skutečné-snímky-na-povrchu-krajiny),
výsledky ve [srovnání shora](planeta-shora.md).

## Kde vyrostou stromy

Hra spojuje [typ biomu](../assets/planeta/oblasti.js), [pokryv a odhad výšek](planeta-porost.md)
s [podrobnými mapami korun a povrchu](planeta-podrobnosti.md).
Mapa biomů je hrubá a řadu ostrovů i přístavů vynechává. Porost, domy a barvu pláží
tam určí nejbližší pevnina do 33 km. Středomoří, Kanárské ostrovy s Madeirou, okraj
Grónska a ostrovy u západní Kanady a Aljašky mají vlastní pravidlo. Santorini tak má středomořské domy a na pobřeží Grónska
nerostou smrky. Je to odhad vzhledu, v popisu místa ani při výběru zvířat se nepoužívá.
Souš jižně od 60. stupně, kterou mapa vynechává, je led. Polární pláže jsou z šedého štěrku.
Na soli a bílém písku se žlutá kresba pláže nepoužívá a neleží tam kameny.
O výsadbě rozhoduje [výška a její průběh v okolí](../assets/planeta/koruny.js).
Na louce vybíráme spíše vrcholy korun. Viditelné mezery zůstávají volné,
v nich roste [tráva](planeta-porost.md#tráva-obilí-a-rákos). Na sportovních hřištích stromy neumisťujeme.
Na mapovaných sadech mírného pásu mají ovocné stromy nižší rozvětvení
a širší korunu, vysoké lesní jehličnany se tam nevysazují. Rozteč kmenů,
druh, přesný tvar i řádky v sadech jsou odhad.

Ve vlhkém tropickém lese přibývá nižší patro, mladé palmy, široké listy,
liány, [kořenové náběhy a opad](../assets/planeta/dzungle.js).
Tyto detaily se používají poblíž postavy. Vlhký opar sílí při chůzi v lese
a ztrácí se při letu nad korunami. Na okraji lesa a ve městě se řídí i tím,
kolik lesa je v bezprostředním okolí. Není to údaj o skutečné vlhkosti.
Při přepínání detailu zůstanou hlavní stromy na stejných místech.
Koruny u řek a jezer na snímku přesahují nad hladinu. Kmen se proto posune na nejbližší
břeh, uprostřed vody strom není. Výjimkou jsou mangrovy.
Kolize a kamera používají [index právě načtených kmenů](../assets/planeta/prekazky.js).
Pružné větve a nízké rostliny jsou průchozí.

## Cesty a voda

- U [mostů](../assets/planeta/mosty.js) je výška pochozí plochy odvozená od
  obou nástupů, vzdálenosti od nich a terénu. Přerušené osy se spojují
  i na hranách dlaždic. U lávek pomáhají příčné řezy mapovým obrysem.
  Pod mostem zůstává řeka nebo cesta. Strop a zábradlí omezují pohyb.
  Výška nad hladinou, podpěry a tvar zábradlí jsou odhady.
- [Mostní pole](../assets/planeta/mostni-pole.js) dostávají přednost i při zjednodušení mapy.
  Pokud na cestě chybí příznak mostu, cesta musí kopírovat výslovně zakreslený mostní
  obrys. Samotné křížení vody nestačí. Rozlišujeme koleje, souběžnou pěší lávku,
  samostatný dlouhý cyklomost, široký pěší most a obslužnou lávku nad pilíři.
  U vodních staveb odlišujeme štíhlé zdi komory a podpěry od obydlených budov.
  Pro umístění vlakových kolejí slouží mapové osy tratí. Jejich vzhled, rozchod
  i umístění pražců jsou ilustrativní. Přesun na ulici nenabízí koleje ani trasy
  se zákazem vstupu. Hra neslouží k ověření skutečné průchodnosti.
- U samostatných dlouhých lávek přes široké koryto se rozpětí a výška pylonů
  odvozují z délky mapované trasy a šířky koryta. Stejné pravidlo platí po celém
  světě. Závěsy, kamenné klenby, příhrady a součásti jezu ilustrují možnou
  konstrukci. Skutečný typ mostu, počet polí a pilířů mohou být jiné.
- [Krátké pěší průchody](../assets/planeta/pruchody.js) vyžadují mapovanou
  pěší spojku, navazující povrchové cesty na obou koncích, vstup a výstup
  u obvodových stěn a dostatek prostoru pro boční pilíře. Křivá trasa, velký
  výškový rozdíl nebo nepřístupný tunel průchod nevytvoří. Vnitřní profil
  [klenby](../assets/planeta/klenba.js) a pilíře omezují i pohyb a vzlet.
  Přesné rozměry otvoru ani podobu ostění z mapy neznáme.
- Schody na svahu vycházejí ze známé trasy a výškového rozdílu. Výška
  jednoho stupně nepřekročí 15,8 cm. U krátkého nebo velmi prudkého úseku
  zůstane souvislá plocha. Skutečný počet stupňů hra nezná.
- Při [zpřesnění břehu](../assets/planeta/brehy.js) se měří vzdálenost od hran
  vektorové mapy. Při protnutí terénu s vodou mohou v zastavěných oblastech
  vzniknout opěrné zdi. Ovladač postavy používá stejnou rovinu jako horní plocha.
  Ve výřezu je dosud jedna společná hladina. Tok přes několik různých
  výšek, jezy a nádrže v různých nadmořských výškách zůstávají omezením.
- Moře odráží oblohu podle úhlu pohledu, shora jen pár procent a u obzoru skoro celou. Čím silnější
  vítr, tím víc vlny odraz rozmažou. Bílé mraky dřív na moři vypadaly jako hnědé skvrny. Klidné
  jezero a řeka zrcadlí okolí ostře.
- Pásy příboje vycházejí ze sklonu dna. Laguna s rovným dnem je nemá, jinak by zbělala
  celá najednou.
- V místech s hrubým výškopisem hra [tlumí zbytky střech](../assets/planeta/podklad-mesta.js)
  v reliéfu porovnáním protilehlých vzorků. Terén z DMR 5G se takto nevyhlazuje.

## Vodopády

Výšková mapa útes rozmaže do svahu a řeka by po něm jen sklouzla. [Hra](../assets/planeta/vodopady.js)
proto u známého vodopádu vrátí skále svislou stěnu a před ni postaví
[padající vodu](../assets/planeta/vodopady-kresba.js) s pěnou, tříští a duhou.

- **Třicet vodopádů z atlasu** má [vlastní popis](../assets/planeta/vodopady-data.js). Hrany,
  soutěsky a řeky jsou podle OpenStreetMap, výšky podle atlasu. Jak se výška dělí na stupně
  a kolik vody teče, je odhad.
- **Jinde na světě** stačí bod `waterway=waterfall` z OpenStreetMap. Směr pádu určí nejprudší svah
  v okolí, šířku řeka nad hranou. Výšku uvádí mapa, jinak ji hra odhadne ze spádu terénu.
  Ve výřezu je jich nejvýš čtrnáct, přednost mají pojmenované a změřené.
- Vodopád chybí tam, kde výšková mapa nemá skoro žádný spád, například Athabasca Falls v Kanadě.
- Voda padá volným pádem. Když narazí na svah, teče dál po něm.
- Kdo přistane do 430 metrů od vodopádu z atlasu nebo do 130 metrů od jiného vyššího než osm metrů,
  začne naproti němu. Kde na zemi není výhled, začne ve vzduchu. Hra vybere hodinu, kdy slunce
  svítí na vodu.
- Pěšinu, která by vedla přímo po nové stěně, hra přeruší.

Hrany, směr vody i vyhlídky ověřuje `node --test tools/test_planeta_vodopady.mjs`.

## Materiály

[Licence ambientCG](https://docs.ambientcg.com/license/) uvolňuje zdrojové
materiály jako [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
Jde o fotografie typů povrchu. Nezachycují konkrétní ulici ani konkrétní fasádu.

| Materiál | Sada |
| --- | --- |
| Trávník | [Ground037](https://ambientcg.com/a/Ground037) |
| Lesní půda | [Ground020](https://ambientcg.com/a/Ground020) |
| Písek | [Ground080](https://ambientcg.com/a/Ground080) |
| Kámen | [Rock063](https://ambientcg.com/a/Rock063) |
| Omítka | [PaintedPlaster017](https://ambientcg.com/a/PaintedPlaster017) |
| Cihly | [Bricks105](https://ambientcg.com/a/Bricks105) |
| Asfalt | [Asphalt033](https://ambientcg.com/a/Asphalt033) |
| Dlažba | [PavingStones036](https://ambientcg.com/a/PavingStones036) |
| Štěrk | [Gravel032](https://ambientcg.com/a/Gravel032) |
| Udusaná hlína | [Ground067](https://ambientcg.com/a/Ground067) |

[Generátor](../tools/priprav_planeta_povrchy.mjs) očekává rozbalené sady 1K-JPG
v jednom adresáři a ImageMagick s podporou WebP. Do dvou vrstev pro každý
povrch balí odchylku od průměrného odstínu s okolním zastíněním, normálu
a drsnost. Průměr červené, zelené i modré odchylky musí vyjít stejně. Starší
verze generátoru to nedodržela, asfalt byl proto fialový a písek nažloutlý.
[Společný soubor](../data/planeta/povrchy.bin) má asi 900 kB.
Používá se i v režimu bez internetu. Při výpadku zůstane procedurální materiál.

```sh
node tools/priprav_planeta_povrchy.mjs /tmp/ambientcg
node --test tools/test_planeta_priroda.mjs
```

Hlína, písek a štěrk se neopakují v pravidelném rastru: místa s posunutou kopií téže fotografie do sebe
plynule přecházejí. Spáry dlažby se v dálce slévají s povrchem a hranice dvou povrchů vede šikmo,
ne po dvoumetrových schodech. Štěrková cesta nemá ostrý kraj, posledních asi 17 cm se rozpadá do trávy po kamíncích. Asfalt a dlažba si ze snímku berou odstín, ale nikdy nezezelenají,
i když nad nimi na snímku leží koruny stromů.

## Hnědá zem v suchých krajích

Letecké snímky mívají v suchých krajích tmavá místa do tyrkysova: stín dun, štěrk, skálu i betonovou
střechu. Družice tam přitom vidí hnědou zem. Kde srážky pokryjí méně než 60 % možného výparu,
[kresba snímku](../assets/planeta/letecky-kresba.js) proto podle družice posílí červenou a jas ponechá.
Čím sušší kraj, tím silnější úprava. Zelené keře, pole, voda, sůl a bílý písek se nemění.
Vzhled jsme porovnali v Erg Chebbi, Namibu, Monument Valley, Vádí Rum, Petře a Káhiře, beze změny
zůstaly Toskánsko, Kampala, Kansas a solná pláň Uyuni. Síla úpravy je odhad.

Stejně se srovnají i střechy. V šesti suchých městech (Vádí Rum, Ammán, Káhira, Karáčí, Dubaj, Lima)
měly letecké snímky střech poměr červené k zelené o 5 až 22 % nižší než družicový snímek týchž míst.
[Všechny střechy výřezu](../assets/planeta/snimky.js) se proto posunou půl cesty k družici, rozdíly mezi
nimi zůstanou. Druhá polovina rozdílu může patřit hlíně na dvorech, kterou družice od střech nerozliší.

## Opakovatelná kontrola v prohlížeči

[Delší test](../tools/test_planeta_krajiny.cjs) postupně projde 116 různých
bodů. Kontroluje zprávy z pracovního vlákna, konečnost souřadnic,
výšku mostů, pohyb a vzlet. Když je zvolen výstupní adresář, uloží záběry
za postavou, z očí a po vzletu. Na vodě se začíná ve visu a v podchodu může
výšku omezit strop. Výsledek nevypovídá o geodetické přesnosti konkrétního domu.
Test používá skutečné služby, běží ručně mimo průběžnou integraci.
Pro kontrolu dílčí změny lze zadat názvy vybraných míst.

```sh
PLANETA_URL=http://127.0.0.1:8000/ PLANETA_FOTO=/tmp/vyrezy node tools/test_planeta_krajiny.cjs amaz ladronka ovocny tyn peking
```
