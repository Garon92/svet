# Památky v Živé planetě

[Modely pro hru](../assets/planeta/pamatky.js) vznikají přímo z geometrie v Three.js.
Fungují i nad [místním přehledem světa](planeta-online.md). Při spuštění nepotřebují další mapové služby, textury ani soubory s modely.

## Polohy a rozměry

Středy staveb vycházejí z [Wikidat (CC0)](https://www.wikidata.org/wiki/Wikidata:Licensing), ověřeno 20. 12. 2026.
Rozměry v tabulce patří herním modelům. Přibližují dnešní stav a mají měřítko v metrech.

| Památka | Východní délka | Severní šířka | Půdorys v m | Výška v m |
| --- | ---: | ---: | ---: | ---: |
| [Eiffelova věž](https://www.wikidata.org/wiki/Q243) | 2,294479° | 48,858296° | 125 × 125 | 330 |
| [Chufuova pyramida](https://www.wikidata.org/wiki/Q37200) | 31,13422° | 29,97915° | 230,4 × 230,4 | 138 |
| [Rachefova pyramida](https://www.wikidata.org/wiki/Q208358) | 31,130972° | 29,976° | 215,2 × 215,2 | 136,5 |
| [Menkaureova pyramida](https://www.wikidata.org/wiki/Q238623) | 31,128333° | 29,9725° | 104,6 × 102,2 | 61 |

[Eiffelova věž](https://www.toureiffel.paris/en/the-monument/key-figures) má čtyři patky široké zhruba 25 m.
V modelu jsou vyhlídkové terasy ve výškách 57, 115 a 276 m. [Oblouky a příhradovou konstrukci](https://www.toureiffel.paris/en/the-monument/history) přibližuje 1 730 dílů v jediném objektu s opakovanou geometrií. Pod oblouky se dá projít. Srážky řešíme jen na patkách, při letu lze proletět i vyšší konstrukcí.

Egyptské ministerstvo cestovního ruchu a památek uvádí u [Chufuovy pyramidy](https://egymonuments.gov.eg/monuments/the-great-pyramid/) původní výšku 146,5 m. U [Rachefovy pyramidy](https://egymonuments.gov.eg/en/monuments/pyramid-complex-of-khafre-khefren) se zachovala část vápencového obkladu nahoře. Na spodní části [Menkaureovy pyramidy](https://egymonuments.gov.eg/en/monuments/pyramid-complex-of-menkaure) byla použita žula z Asuánu. Modely tyto rozdíly zvýrazňují barvou, stupni a hladkým vrškem. Počet řad, šířka plošiny na vrcholu a spáry mezi kameny jsou výtvarný odhad. Každá pyramida tvoří jeden objekt. Výška pro přistání sleduje jednotlivé stupně i sklon obkladu.

## Slavné stavby světa

Dvacet dalších staveb skládá [stavebnice](../assets/planeta/stavebnice.js) z jednoduchých dílů: kvádrů, stěn s oblouky, rotačních těles a hladkých ploch. Jejich popis je v souborech [pamatky-modely.js](../assets/planeta/pamatky-modely.js), [pamatky-veze.js](../assets/planeta/pamatky-veze.js) a [pamatky-cesko.js](../assets/planeta/pamatky-cesko.js). Model vzniká až v zařízení, stránka tedy nestahuje žádné soubory s modely ani textury. Nejsložitější model má asi 50 tisíc trojúhelníků a vznikne za setiny sekundy.

Průčelí míří podle buzoly na daný azimut, 0° je sever a 90° východ. Rozměry označené ≈ jsou odhad.

| Stavba | Východní délka | Severní šířka | Azimut | Rozměry v modelu | Zdroj |
| --- | ---: | ---: | ---: | --- | --- |
| Koloseum | 12,492319° | 41,890206° | osa 110° | 188 × 156 m, výška 48,5 m, 80 oblouků v patře, z vnější zdi zbylo 33 | [Platner a Ashby](https://the-colosseum.net/docs/Colosseo(Platner%20&%20Ashby,%201929).pdf), [Parco del Colosseo](https://colosseo.it/en/opere/life-in-the-colosseum-in-the-middle-ages-1-domus-and-cryptae/) |
| Tádž Mahal | 78,042088° | 27,175023° | 180° | podnož 95,5 m, výška asi 73 m, minarety 43 m | [Wikipedie](https://en.wikipedia.org/wiki/Origins_and_architecture_of_the_Taj_Mahal) |
| Socha Svobody | −74,044532° | 40,689253° | 147° | socha 46 m, celkem 93 m | [National Park Service](https://www.nps.gov/stli/learn/historyculture/statue-statistics.htm) |
| Opera v Sydney | 151,215123° | −33,857113° | 193,3° | podnož 183 × 120 m, skořepiny z koule o poloměru 75,2 m | [geometrie skořepin](https://flatcad.com/sydney-opera-house-shells-from-one-sphere) |
| Kristus Spasitel | −43,210463° | −22,951917° | 81° | socha 30 m, podstavec 8 m, rozpětí 28 m, vrchol hory 704 m | [Wikipedie](https://en.wikipedia.org/wiki/Christ_the_Redeemer_(statue)) |
| Stonehenge | −1,826205° | 51,178861° | osa 49,95° | poloměr kruhu 15,5 m, překlady 4,9 m, triliton ≈ 6,6 m | [Stones of Stonehenge](https://www.stonesofstonehenge.org.uk) |
| Kukulkánova pyramida | −88,568641° | 20,682989° | 21,7° | základna 55,3 m, devět teras, výška 24 + 6 m, 91 schodů na každé straně | [Wikipedie](https://en.wikipedia.org/wiki/El_Castillo,_Chichen_Itza) |
| Ahu Tongariki | −109,276965° | −27,125788° | 301° | 15 soch vysokých 5,6–8,7 m, jediná má kamenný klobouk | [Imagina](https://imaginaisladepascua.com/en/easter-island-sightseeing/easter-island-archaeology/ahu-tongariki/) |
| Velká čínská zeď | 116,565769° | 40,430185° | – | ochoz 4,6 m široký a ≈ 6 m nad zemí, 25 věží | [Wikipedie](https://en.wikipedia.org/wiki/Mutianyu) |
| Pokladnice v Petře | 35,451555° | 30,322085° | 69° | průčelí 25,3 × 39,1 m | [Wikipedie](https://en.wikipedia.org/wiki/Al-Khazneh) |
| Pyramida v Louvru | 2,335854° | 48,861013° | 290,4° | výška 21,65 m, 603 kosočtverečných a 70 trojúhelníkových tabulí | [Louvre](https://www.louvre.fr/en/explore/the-palace/a-pyramid-for-a-symbol), [Structurae](https://structurae.net/structures/louvre-pyramid) |
| Zvonice svatého Marka | 12,339047° | 45,434036° | 70,6° | 12,1 × 12,1 m, výška 98,6 m | [Basilica di San Marco](https://www.basilicasanmarco.it/en/campanile/), [Wikipedie](https://en.wikipedia.org/wiki/St_Mark%27s_Campanile) |
| Big Ben | −0,124578° | 51,500706° | 5,5° | 11,2 × 11,2 m, výška 96 m, ciferníky 7 m se středem 55 m nad zemí | [Wikipedie](https://en.wikipedia.org/wiki/Big_Ben), přehled údajů britského parlamentu |
| Šikmá věž v Pise | 10,396635° | 43,723004° | 180° | průměr dříku 15,5 m, výška 56,6 m, náklon necelé 4° k jihu, 15 oblouků dole a 30 v každém ze šesti ochozů | [Wikipedie](https://en.wikipedia.org/wiki/Leaning_Tower_of_Pisa), [Ingenia](https://ingenia.org.uk/articles/the-stabilisation-of-the-leaning-tower-of-pisa/) |
| Tokyo Tower | 139,745445° | 35,65859° | 213,6° | výška 332,9 m, plošiny ve 150 a 249,6 m, rozteč noh 81,5 m podle mapy | [Japan Towers](https://japantowers.jp/en/tokyo_tower), [Wikipedie](https://en.wikipedia.org/wiki/Tokyo_Tower) |
| Tchaj-pej 101 | 121,564803° | 25,033671° | 181,5° | výška 508 m, půdorys podle mapy, členění pater ≈ | [Guinness World Records](https://www.guinnessworldrecords.com/world-records/774616-largest-tuned-mass-damper) |
| Petřínská rozhledna | 14,395086° | 50,083507° | 183,6° | výška 65,5 m, půdorys pavilonu a patek podle mapy, 299 schodů, šířka ochozů a kabiny ≈ podle fotek | [Wikipedie](https://cs.wikipedia.org/wiki/Pet%C5%99%C3%ADnsk%C3%A1_rozhledna) |
| Staroměstská mostecká věž | 14,413608° | 50,08617° | 105,1° | zdi 11,1 m podle mapy, výška 47 m, průjezd 8 m, 138 schodů v jižním přístavku | [Wikipedie](https://cs.wikipedia.org/wiki/Starom%C4%9Bstsk%C3%A1_mosteck%C3%A1_v%C4%9B%C5%BE) |
| Prašná brána | 14,427758° | 50,087245° | 106,8° | zdi s opěráky 12,2 m, výška 65 m, ochoz ve 44 m | [Wikipedie](https://cs.wikipedia.org/wiki/Pra%C5%A1n%C3%A1_br%C3%A1na) |
| Tančící dům | 14,414167° | 50,075556° | 180° | půdorys a výška podle mapy, tvar skleněné věže ≈ podle fotek | [Wikipedie](https://cs.wikipedia.org/wiki/Tan%C4%8D%C3%ADc%C3%AD_d%C5%AFm) |

Osy a obrysy Kolosea, pevnosti pod Sochou Svobody, opery, Stonehenge a [hradby u Mu-tchien-jü](../assets/planeta/velka-zed.js) vycházejí z [OpenStreetMap](https://www.openstreetmap.org/copyright) (© přispěvatelé OpenStreetMap, ODbL), ověřeno 22. 12. 2026.

[České památky](../assets/planeta/pamatky-cesko.js) mají osy natočené podle obrysů v mapě. U Tančícího domu osa míří přímo k jihu, kamenná věž stojí na nároží u řeky a skleněná dál od ní, nad náměstím. Sochy a pás znaků má mostecká věž jen na straně do Křižovnického náměstí. Jejich počet a podoba jsou zjednodušené, u Prašné brány chybí celá sochařská výzdoba. Přístavek se schodištěm je v mapě i ve hře na jižní straně mostecké věže.

Co je zjednodušené: hlediště Kolosea a skála kolem Pokladnice mají jen přibližný tvar. Aréna Kolosea leží v modelu nad úrovní okolní země, protože herní terén nejde vyhloubit. Vstupní chodba k ní proto mírně stoupá. U Tokyo Toweru jsou pruhy nátěru a u mrakodrapu Tchaj-pej 101 poměry osmi dílů jen odhad podle vzhledu, uvedené zdroje je nepotvrzují.

### Pohyb po stavbách

[Srážky](../assets/planeta/pamatky-srazky.js) počítá svislice v místě hráče. Protne trojúhelníky modelu a z jejich horních a spodních stran vznikne podlaha a strop. Dá se tak vyjít na pyramidu, projít věžemi Čínské zdi, vejít branami do arény Kolosea nebo si stoupnout mezi kameny Stonehenge. Každý díl nad průchodem proto musí mít i spodní stěnu, jinak by zastavil hráče na zemi.

### Co se změní v okolí

- Podstava se srovná podle terénu za rohy. Na hoře Corcovado známe výšku vrcholu předem, výšková mapa ostrý štít shladí. Pokladnice stojí na dně soutěsky.
- Kolem Tádž Mahalu, Sochy Svobody, Stonehenge, Kukulkánovy pyramidy a soch moai je nízký trávník místo vysoké louky.
- U věží zmizí i samostatné mapové desky těsně před zdí, třeba staré ciferníky Big Benu.
- Kolem pyramidy v Louvru zůstane palác, z mapy zmizí jen pyramidy zakreslené jako kvádry.
- Zmizí ploty a zídky z mapy, které by zakryly podnož nebo zablokovaly schody. Podél Čínské zdi zmizí i její úseky zakreslené jako budovy.
- V soutěsce před Pokladnicí hra odstraní falešné domy z odhadů a na vrcholu Corcovada sníží jejich výšku na nejvýš 4,5 m.

### Kde se přistane

Kdo z glóbu trefí stavbu nebo místo do 45 m od ní, začne před ní na zemi. [Pravidlo](../assets/planeta/vychoziste.js) dá přednost straně, ze které je stavba nejhezčí. U Čínské zdi začne přímo na ochozu a dívá se tam, kde se hradba vine nejdál.

## Jak stavby zapadají do mapy

Výšková mapa může zahrnout i památku samotnou. Hra proto odhadne okolní terén ze čtyř bodů za rohy, vezme průměr dvou prostředních výšek a srovná podstavu. V okolí naváže na původní terén pozvolna. Ze stejné plochy vynechá stromy a překrývající se půdorysy budov. Souřadnice z různých zdrojů se mohou o několik až desítky metrů rozcházet.

V Gíze se po stranách Chufuovy pyramidy rozkládají [východní a západní pohřebiště](https://egymonuments.gov.eg/monuments/eastern-and-western-cemeteries/). Mnohé hrobky mají nadzemní obdélníkovou stavbu, mastabu. Projekt Digital Giza Harvardské univerzity dokládá [kamenné mastaby](https://giza.fas.harvard.edu/sites/1853/full/) i [hrobky vytesané do skály](https://giza.fas.harvard.edu/sites/1829/full/) také v centrální části areálu.

V [OpenStreetMap](https://www.openstreetmap.org/copyright) jsme 20. 12. 2026 přes Overpass ověřili 574 cest se značkou `building=ruins` ve výřezu 29,969–29,983° s. š. a 31,125–31,138° v. d. Patří sem i [objekt poblíž středu pohřebiště](https://www.openstreetmap.org/way/484066992). Vrstva budov v OpenFreeMap sdružuje různé půdorysy stejné výšky a účel jednotlivé stavby z ní nelze spolehlivě vyčíst. Ve čtyřech přibližných oblastech soustředění ruin proto kreslíme nízké kamenné stavby bez běžných oken a balkonů. Zjednodušení zahrnuje i některé chrámy, menší pyramidy a může zasáhnout i novější objekty. Hra konkrétní půdorysy neoznačuje jako hrobky. Výšky a barvy jsou odhad. Úpravy mapových dat jsou k dispozici za podmínek [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), © přispěvatelé OpenStreetMap. [Podrobnosti o mapových zdrojích](planeta-online.md).

## Kontrola

[Test bez prohlížeče](../tools/test_planeta_pamatky.mjs) kontroluje průchod pod věží, zakrytí půdorysů, výšku modelů, vyloučení stromů a odlišení okolního města od ruin. U každé pyramidy ověřuje výšky pro přistání proti průsečíkům paprsku se skutečnými trojúhelníky. V Chromiu jsme ověřili také rozpoznání Rachefovy pyramidy a splnění fotovýpravy.

U slavných staveb test projde po cestě do arény, na pyramidu, na podnož Tádž Mahalu, do kruhu kamenů i skrz všechny věže Čínské zdi. Hlídá výšku schodů, volné místo nad hlavou a také to, že stěny nepustí.

```sh
node --test tools/test_planeta_pamatky.mjs tools/test_planeta_vychoziste.mjs tools/test_planeta_online.mjs
```
