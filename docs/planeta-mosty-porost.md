# Mosty, nájezdy a porost v Živé planetě

Měření níže srovnává model před změnou (verze `52053080`) a po změně. Kontroluje především průběh mostovky mezi známými nástupy, prostor pod ní, překážky v cestě a vznik několika pater zeleně. Nejde o zaměření staveb, navigační údaje ani sčítání stromů v terénu.

## Jak vzniká výška mostu

- `predmosti.js` odliší pokračování po trase od cesty pod ní. Krátkou mezeru u nástupu může doplnit. Značka `doseda` vyjadřuje rozpoznaný kontakt se zemí na konkrétním konci. Příčný směr, schody nebo křižující tunel nemají vytvořit falešný nájezd.
- `najezdy.js` opravuje nedostatečnou výšku náspu a zářezu ještě před sjednocením příčných profilů v `profily.js`. Je tak stejná při pohybu, na chodníku, ve vozovce i v jejím nejbližším okolí. Změna se rozkládá podél skutečného příjezdu a klesá do stran. U DMR 5G a 3DEP nesnižujeme terén a zdvih nástupu omezujeme na 0,7 m. Na hrubším podkladu lze zvednout silnici nejvýš o 3,7 m a snížit podjezd nejvýš o 1,75 m, u kolejí o 0,95 m. Vynecháváme vodu, pláže a bezprostřední okolí břehu.
- `niveleta.js` sestaví síť propojených úseků. V místech ořezu porovnává konce přes sousední buňky, směr, třídu a identifikátor. Každý uzel hledá dvě různé větve ke kotvám. Výchozí úroveň určuje spojnice nástupů, nad vodou doplněná mírným vzepětím. Strmost přístupové cesty měříme v délce až 20 m. U podjezdu má vlastní naměřená hodnota, pokud ji vrstva předá, přednost před odhadem pro cestu, vozovku či trať. Vyšší most počítá také s polohou spodního mostu při známém pořadí vrstev.
- Dolní mez chrání povrch pod mostem. Potřebná výška od překážky se šíří do sousedních úseků. Následuje 24 střídavých průchodů vyhlazení váženého délkou. Kotvy zůstávají na místě. Doložený rozdíl výšek konců může vyžadovat větší spád, než jaký bychom zvolili při volném odhadu. U krátkého mostu nemusí být možné zároveň splnit světlost, sklon i výšku obou konců.
- `mostni-pole.js` srovná souběžné koleje i lávky podle výsledného profilu. `mosty.js` staví pilíře rovněž na suchu a vynechává křížící komunikace. Za vysokou dvojitou mostovku s dlouhým přímým úsekem nad vodou považuje `visute.js` nejméně 840 m dlouhý tah s alespoň 92 po sobě jdoucími vzorky po 9 m nad vodou. Vyžaduje dvě vozovky alespoň na 79 % těchto vzorků, výšku přes 18 m a uprostřed alespoň 28 m. Pár vysokých příčných půdorysů se shodnou polohou vůči vozovkám a podobnou výškou může určit místa pylonů, jejich výšku a barvu. Základy, sloupy a příčky pak kreslí jediná konstrukce. Vlastní lana, tvary a vzdálenosti závěsů jsou procedurální. Chybí-li obě věže, jde i u jejich umístění o odhad. Při neúplné dvojici rozpoznaných podpěr zůstanou mapované stavby. I velmi dlouhé přemostění může ve skutečnosti používat jiný konstrukční systém.
- Mimo mosty se na vegetací pokrytých svazích za krajnicí dříve vrací původní reliéf. Prodloužená přímka z obce do polí může být rozdělena na kratší úseky s různými podmínkami pro souběžný chodník. Značené strany a parkování mají přednost.

### Stejné vstupní výřezy pro obě verze

Výběr zahrnoval 26 míst. V pořadí zeměpisná délka, šířka byly mezi nimi Karlův most (14.4118, 50.0865), Nusle (14.43, 50.064), Millau (3.0235, 44.08), New York (−73.997, 40.706), Golden Gate (−122.478, 37.819), Bospor (29.034, 41.045), Lisabon (−9.177, 38.69), Sydney, Akaši, Đà Nẵng, Rio de Janeiro, Bangkok, Jakarta, Panama, Johannesburg, Santiago, Dubaj, Šanghaj, Toronto, Chang-čou, Hamburk, Birmingham, Soul, Mombasa, Bergen a Tokio.

V prohlížeči byl pro každý výřez uložen výškopis a linie z běžného online načtení včetně pokryvu, předmostí z mapy a obrysů. Snímek OpenMapTiles měl označení `20261214_190122_pt`. Nad dvěma kopiemi vstupu proběhla příprava reliéfu, profilů a mostů obou verzí. Čísla níže jsou ze společného souboru výřezů, nikoli průměr z průměrů měst. Delší a členitější mosty mají více vzorků.

| Kontrola modelu | Před | Po |
|---|---:|---:|
| Absolutní sklon podélně, 95. percentil | 13,63 % | 7,97 % |
| Úseky prudší než 12 % z 35 632 | 2 135 | 227 |
| Rozdíl sousedních sklonů přes 5 procentních bodů z 33 637 | 787 | 738 |
| Odchylka na suchém nástupu větší než 20 cm z 1 689 rozpoznaných | 0 | 0 |
| Pokles přes 1 m pod spojnici obou nástupů z 2 931 vnitřních bodů delších mostů | 316 | 0 |
| Vrch mostovky pod suchým terénem o více než 2 cm | 51 z 24 983 | 0 z 24 987 |
| Vrch mostovky níže než 50 cm nad vodou | 55 z 10 649 | 33 z 10 645 |
| Medián prostoru pod mostem nad silnicí | 2,27 m | 4,72 m |
| Medián nad kolejemi | 1,79 m | 5,13 m |
| Medián nad cestou pro pěší | 3,91 m | 4,72 m |

Měřeny byly linie dlouhé alespoň 6 m, segmenty od 35 cm uvnitř čtverce ±1 250 m a pro pokles úseky přes 80 m se dvěma rozpoznanými nástupy. Výška pod mostem je jednoduchý rozdíl výšek v průsečíku os se srážkou 48 cm na mostovku. Vynechány byly tunely, průsečíky do 6 m od konce, průsečíky nad vodou a téměř rovnoběžné osy s absolutní hodnotou sinu úhlu pod 0,36. V přepočteném profilu se několik bodů u břehu zařadilo do jiné skupiny.

Pod kontrolní mezí 4,2 m nad silnicí zůstalo 746 z 1 559 křížení oproti původním 1 048. U kolejí pod mezí 5,2 m zůstalo 157 z 305 oproti 297. U pěších cest pod 2,1 m zůstalo 292 z 1 461 oproti 471 z 1 459. Výšky pod krátkými nadjezdy, víceúrovňové křižovatky a mosty s oběma konci mimo výřez jsou stále nejisté. Průsečík čar také nemusí být skutečný podjezd. Výsledky nelze použít k rozhodnutí, zda vozidlo projede.

Na změněných místech obyčejných silnic je patrná i cena návratu reliéfu a doplnění náspů. U 32 257 suchých bodů po 4 m na vozovkách širokých alespoň 4 m, kde se výška lišila od původní alespoň o 5 cm, vzrostl 95. percentil absolutního příčného sklonu ze 4,63 % na 4,90 % a podélného z 15,74 % na 16,01 %. Toto je záměrný výběr změněných míst, ostatní úseky do něj nevstupují.

Při samostatné kontrole vykreslení v Chromiu se do pylonů spojilo na Golden Gate 44 mapovaných částí, na Bosporu 6 a v Lisabonu 4. Počty zahrnují i příčky a základy. U všech tří bylo možné ověřit, že ve stejném místě nezůstala druhá samostatná věž.

## Porost, ulice a džungle

Výška povrchu nad zemí 1–2 m z vrstvy výšky korun (CHM) se nyní čte samostatně pro nízké patro. `nalety.js` používá okolní vzorky v mřížce 3 × 3, barvu dostupného snímku, sousedství lesa, křoví a mokřadů a mapu využití pozemku. Keřové patro může vzniknout i mezi stromy na původně travnaté ploše. Jediný nízký bod ani samotná značka rozvojové parcely na zastavěném pokryvu nestačí. Na hřištích, v zahradách a parcích se odhad divokého náletu vynechává. Nad hranicí lesa se rozhoduje podle skutečné nadmořské výšky. Stáří dat, stín, sečení, dočasná skládka nebo nedávná těžba mohou výsledek zkreslit.

`aleje.js` sleduje obě strany ulic i vzdálenější pás za příkopem. Dlažba a úzké městské plochy mají vlastní hledání ve výšce korun. Kandidáty omezují objekty na zemi, kolize s půdorysy, trasy, výška a rozestup od ostatních kmenů. Výšku a polohu kmene odhadujeme z několika bodů koruny. Tím lze doplnit souvislou alej i na silnici mezi poli. Hranice koruny neříká přesně, kde je její kmen.

V hustém lese nejprve rozmístíme vysoké stromy. U každého hledáme místo pro mladé kmeny až za jeho vlastním poloměrem. Původní pevný odstup 3,3 m právě u největších stromů kolidoval s ochranou jejich kmene. V tropech se v nižším patře střídá křoví s rozložitými listy. Skupiny keřů a vysoké trávy se člení po 64 m. Zobrazují se do 166, 104 nebo 66 m podle úrovně detailu. O načtení rozhoduje vzdálenost k nejbližší části dlaždice, včetně rohu.

Pro nejbližší byliny slouží index po 16 m a výběr s osmimetrovou rezervou. Jemné listy mizí postupným prořídnutím při zachování rozměrů a výšky vůči zemi. Dohled činí 46 nebo 32 m, v nejúspornějším režimu 22 m jen v pralese. Když rostlin jednoho druhu přibude příliš mnoho, rozpočet instancí zkrátí vzdálenost prolnutí. Skoky při rychlém letu, opožděném načtení dílu nebo přechodu vzdálených korun do plného detailu tím zcela nezmizí.

### Měření vegetace a nákladů

Vzorek 22 výřezů zahrnoval Háje, dvě místa v Lyonu, Dakar, dvě místa v Tchaj-peji, Hanoj, Mayotte, Cayenne, Tahiti, Amazonii (−59.948, −2.956), Borneo (117.748, 4.963), Rio de Janeiro, Polabí, Hloubětín, Jablonec, Pittsburgh, İzmir, Sumatru, Kribi, okolí Saôny (4.765109257, 46.893497438) a Brno. Část byla použita již při ladění. Kontrola ověřuje geometrický účinek změny na různorodých podkladech. Počet stromů sám o sobě neurčuje věrnost konkrétnímu snímku.

Každý průchod vzal stejné výšky, pokryv, půdorysy, trasy a výšky korun převzorkované po 2 m. Nízké koruny byly zachyceny v centrálních ±320 m. Počítaly se kmeny a keře ve čtyřech podrobných dílech do poloměru 240 m od středu. Pro kontrolu kolizí byl každý půdorys považován za plnou překážku a kontrolovala se i vzdálenost od hran trasy. Pomocný průchod nezahrnuje všechny dodatečné zákazy u vybavení, sportovišť a staveb v plné hře. Proto se počty na obrazovce mohou lišit.

| Ve všech 22 kruzích dohromady | Před | Po |
|---|---:|---:|
| Kmeny stromů včetně mlází | 14 604 | 21 977 |
| Buňky 8 × 8 m s alespoň jedním kmenem | 12 716 | 16 555 |
| Kmeny do 3,8 m od kraje mapované trasy | 974 | 2 199 |
| Kmeny na dlážděných plochách | 0 | 140 |
| Keře celkem | 38 759 | 63 209 |
| Keře na travnatém podkladu | 0 | 3 936 |
| Trsy vysoké trávy | 17 503 | 27 460 |
| Kmen či střed keře uvnitř půdorysu nebo cesty s rezervou 32 cm pro kmen a 10 cm pro keř | 0 | 0 |

V amazonském výřezu přibylo včetně mladých stromů 1 793 kmenů (2 202 → 3 995), na Borneu 1 709 (1 451 → 3 160). Na Hájích vzrostl počet kmenů u cest z 91 na 155 a v Hanoji ze 114 na 295. V prvním výřezu Lyonu se na dlažbě podle výšek korun našlo 104 kandidátů, které prošly také kontrolou místa.

Orientační čas v Node při lokálním přehrání bez sítě byl pro výpočet samotných mostů a jejich polí v mediánu 5,31 → 8,25 ms na výřez. Příprava náletu, druhové skladby a alejí pro celý výřez přidala v mediánu 99,6 ms ve workeru. Medián následného rozmístění rostlin ve čtyřech dílech byl v obou průchodech 23,3 ms. Jde o čas jednotlivých částí přípravy při jednom měření.

Ve zvláštní kontrole rozpracované verze v Chromiu při rozlišení 980 × 590 ukázalo počítadlo vykreslených trojúhelníků u země v Amazonii 3,18 → 3,21 milionu a na Borneu 2,67 → 3,05 milionu. Ve výšce 95 m v Amazonii kleslo z 2,03 na 1,76 milionu. Po tomto měření se ještě doladila hranice načítání dílů. Výsledek závisí na natočení kamery, počasí, počtu stínů i dokončení streamování. Snímková frekvence na telefonu se tím neměřila.

## Automatická kontrola

Z kořene repozitáře lze bez připojení spustit

```sh
node --test tools/test_planeta_niveleta.mjs tools/test_planeta_nalety.mjs tools/test_planeta_mosty.mjs tools/test_planeta_profily.mjs
```

Testy pokrývají mimo jiné suchou rokli, protisměrný ořez, oddělené úrovně, koleje, plynulý nájezd, mapované pylony, zachování značených chodníků, úzkou alej, keřové patro, rozpočet instancí i načtení rohu dlaždice. Síťová data se v čase mění. Podrobnosti o zdrojích jsou v [přehledu podkladů](planeta-zdroje.md) a o práci s vodou v [profilech terénu](planeta-profily.md).
