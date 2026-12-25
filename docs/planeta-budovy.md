# Budovy a ulice v Živé planetě

Při online přistání načítá hra půdorysy a osy ulic z [OpenFreeMap](https://openfreemap.org/) v podobě dlaždic OpenMapTiles, © [přispěvatelé OpenStreetMap](https://www.openstreetmap.org/copyright). Údaje doplňuje podle dostupnosti z vrstvy budov OpenStreetMap u Esri a z VIDA. Kde většina domů v mapě chybí, [obkreslí je z leteckého snímku](planeta-chybejici-domy.md). Jedna budova může mít několik částí s vlastní výškou a střechou. Při výpadku doplňků zůstávají původní půdorysy. [Budovy Overture Maps](https://docs.overturemaps.org/guides/buildings/) lze zkusit ve vývojovém režimu `pruzkumPMTiles`. Další informace o [načítání map a jeho omezeních](planeta-online.md).

## Co se vejde do okolí hráče

Výřez má stranu 2 560 m. Hra upřednostňuje stavby a cesty po čtvercových pásech širokých 256 m od středu. Počítá vzdálenost k nejbližšímu okraji obálky, takže dlouhá ulice procházející středem zůstává mezi prvními. V posledním pásu dostávají přednost výraznější siluety a širší komunikace.

| Prvky | Nejvýše prvků | Nejvýše bodů |
|---|---:|---:|
| Půdorysy včetně částí a bodů vnitřních dvorů | 18 000 | 112 000 |
| Úseky cest | 6 500 | 46 000 |

Položky `meta.domy` a `meta.cesty` zaznamenávají výběr z OpenFreeMap ještě před případnou výměnou budov. Hodnota `vynechano` počítá vyřazené prvky, `vnitrek` jen ty z prvních čtyř pásů. I tam může dojít k redukci při mimořádně husté zástavbě. Další mezery vzniknou, pokud zdroj nezahrnuje všechny objekty, zjednodušil obrysy nebo chybí část dlaždic.

Lokální kontrola z 20. 12. 2026 porovnala dvě verze výběru nad shodnými dlaždicemi OpenFreeMap `20261214_190122_pt`. Tabulka uvádí počty půdorysů a úseků, nikoli počty samostatných adres nebo ulic.

| Střed výřezu v pořadí délka, šířka | Původní půdorysy | Nové půdorysy | Původní úseky | Nové úseky |
|---|---:|---:|---:|---:|
| Praha (14.421, 50.0873) | 4 721 | 5 674 | 3 200 | 5 983 |
| Tokio (139.6985, 35.696) | 4 800 | 16 606 | 3 200 | 3 874 |
| Rio de Janeiro (−43.17, −22.95) | 2 635 | 2 670 | 1 002 | 1 003 |

V samostatném testu s Overture `2026-12-16.0` měl stejný výřez Prahy 5 746 půdorysů včetně částí, z toho 5 449 z Overture. Po snížení prahu pro drobné podpěry vzrostl počet na 5 849, z toho 5 552 z Overture. Počet závisí na verzi dat i dosažitelnosti služeb.

## Výška a původ údajů

Přímá výška v mapě zahrnuje střechu. Je-li zadána i výška střechy, rozdíl určuje výšku okapu. Počítáme-li výšku jen z počtu běžných podlaží, přičteme k nim střechu zvlášť. Jedno podlaží odhadujeme podle regionu na 3 až 3,45 m. Na svahu bereme medián výšek v rozích. Při určování spodní hrany soklu a nejnižší možné výšky okapu kontrolujeme i průsečíky obvodu s hranami trojúhelníků terénu. I uprostřed dlouhé stěny tak sokl dosáhne pod terén.

V Česku rozlišujeme převzatý počet nadzemních podlaží ČSÚ (`rsoPatra`) a interval (`rozsahPater`), do něhož se musí vejít odhad. U domu s výškou z digitálního modelu povrchu (DMP) a známým počtem podlaží ponecháme při odhadu střechy pro každé patro pokud možno 2,55 m. Když mapa tvar střechy neuvádí a DMP zachytí převýšení středu nad okrajem menší než 0,70 m, dáváme přednost ploché střeše. Od 1,65 m volíme u vhodných staveb šikmou střechu. Mezi těmito hodnotami rozhoduje ráz čtvrti. Koruny stromů a nepravidelný tvar domu mohou odhad zkreslit.

V průzkumu má každá výška vyznačen původ. Jen přímo zapsaná výška dostane ve vrstvě „Jak to víme?“ barvu mapového údaje. Ani údaj v mapě nezaručuje geodetickou přesnost.

- `vyska` označuje údaj ze zdroje, `model` výšku z mapového modelu a `patra` přepočet z podlaží.
- `dmp` a `openBuildings` jsou odhady pro konkrétní půdorys z českého modelu povrchu nebo z Open Buildings. Respektujeme i hodnotu přesně 5 m. Tyto odhady nevstupují do mediánu okolí a neoznačujeme je za přímo zapsanou výšku.
- `snimky` je odhad ze shody několika pohledů z ulice. `ghsl` využívá průměr okolní zástavby v rastru [GHS-BUILT-H 2018, JRC](https://doi.org/10.2905/85005901-3A49-48DD-9D19-6261354F56FE) po třech úhlových vteřinách.
- `okoli` vychází z mediánu nejméně pěti použitelných výšek v devíti sousedních buňkách po 128 m. Výsledek omezí plocha domu, aby jediná věž neproměnila vedlejší garáže v mrakodrapy. Častou obecnou hodnotu 5 m může hra ve větších budovách nahradit odhadem, pokud chybí přímá výška i patra. `odhad` zbývá například tam, kde chybí i okolní údaje.

## Jak hra porovnává výšku se sousedními budovami

[Porovnání půdorysů](../assets/planeta/podobne-domy.js) je společné pro všechny země. Nevyžaduje další síťový dotaz. Výšku zapsanou u konkrétní stavby chápe v metrech, centimetrech i ve stopách s volitelnými palci. Údaj o počtu pater zůstává bez jednotek. Pokud výška chybí a počet podlaží známe, lze obvyklé metry na patro zpřesnit z osmi či více budov stejného využití ve výřezu. Ty musejí mít přímý údaj o výšce i počet podlaží. Odečteme uvedenou výšku střechy a vyžadujeme, aby se prostřední polovina přepočtů vešla do rozpětí 0,75 m na patro.

- Pro dům bez výšky a pater hledáme samostatné stavby do 200 m. Plochu po odečtení dvorů srovnáváme v rozmezí poloviny až dvojnásobku, sledujeme poměr obvodu k ploše, orientaci stěn, dvory, střechu a využití stavby. Známou halu nesrovnáváme s bytem. Ze srovnání vyřazujeme mimo jiné věže, průchody, nadzemní části, drobné hospodářské objekty i vlastní předchozí odhady hry.
- Z nejvýše devíti vhodných staveb mají větší váhu blízké domy podobného tvaru a údaje přímo z mapy. Při použití samotných výšek z mapového modelu potřebujeme alespoň pět kandidátů. Po vyloučení výšek mimo okolí váženého mediánu musí zbýt nejméně tři a alespoň 56 % váhy. Výsledek `podobne` spojuje tento medián s váženým průměrem zbývající skupiny. `vzorky` udává počet jejích členů. Výšku střechy přičteme jen tehdy, když převažují přepočty z pater.
- Pokud chybí shoda, může pomoci hrubý rastr GHS-BUILT-H. V jedné buňce mohou ležet nízké domy vedle výškové budovy. Ve výřezu s alespoň 24 referenčními stavbami proto pro podobnou velikost, využití a úroveň zástavby sledujeme poměr známých výšek k rastru. Vyžadujeme alespoň 18 výšek z pěti nebo více čtverců po 100 m, nízký rozptyl a převažující odchylku jedním směrem. Místní oprava rastru je nanejvýš ±35 %. Pro výsledný odhad dál platí omezení podle plochy a funkce. Původ zůstává `ghsl`.
- Když ve stejné čtvrti chybí podklady i pro srovnání, může vyjít pouze obecný odhad. U izolovaných výškových dominant, rozestavěných čtvrtí a staveb s neznámou funkcí může být chyba velká. Stejné pravidlo v různých zemích nezaručuje stejnou dostupnost vstupů.

### Kontrola na zahraničních výřezech

Dne 20. 12. 2026 jsme porovnali původní algoritmus z revize `32b79678` s novým na stejných 24 výřezech. Z každého seznamu po načtení podkladů a před sestavením okolí jsme vybrali indexy dělitelné čtyřmi, počítáno od nuly. Z nich jsme ponechali běžné domy o ploše 38 až 6 600 m² s výškou nad 2,65 a pod 230 m, bez dílčích konstrukcí, zvýšených spodních hran, skleníků, odhadů DMP, Open Buildings a fotografických odhadů. Vyřazena je také obecná hodnota 5 m bez přímého údaje. Přesný výběr funkcí a poloh je v [kontrolním skriptu](../tools/over_planeta_vysky.cjs).

Všem kontrolním domům současně skryjeme výšku, počet podlaží a příznaky zdroje výšky. Teprve poté sestavíme pro každý algoritmus nový index okolí včetně místních přepočtů pater a korekcí rastru. Geometrie, funkce, značka střechy a zveřejněný rastr JRC zůstávají dostupné. Z publikovaného průměru nelze jednotlivé budovy odečíst. Výsledná chyba je absolutní rozdíl celkové výšky modelu včetně hřebene a skryté hodnoty v metrech. V agregaci má každý dům jednu váhu.

| Výběr | Počet | Medián před → po | Průměr před → po |
| --- | ---: | ---: | ---: |
| První sada | 6 157 | 6,37 → 3,02 | 12,23 → 9,60 |
| Z ní pouze přímé údaje | 586 | 9,00 → 4,10 | 14,76 → 11,24 |
| Druhá sada | 4 753 | 5,33 → 2,74 | 9,63 → 7,49 |
| Z ní pouze přímé údaje | 394 | 4,31 → 1,19 | 7,26 → 5,03 |

Počty a mediány v jednotlivých výřezech ukazují, jak se liší pokrytí i výsledek.

| První sada | Počet | Před → po (m) | Druhá sada | Počet | Před → po (m) |
| --- | ---: | ---: | --- | ---: | ---: |
| New York, Central Park | 1 295 | 5,65 → 1,25 | Melbourne | 239 | 17,60 → 15,40 |
| Tokio | 449 | 7,00 → 5,00 | Dillí | 10 | 4,04 → 2,56 |
| Hongkong | 217 | 17,00 → 9,00 | Dubaj | 100 | 18,00 → 17,40 |
| Helsinky | 0 | – | San Francisco | 1 767 | 4,71 → 1,76 |
| Nairobi | 114 | 10,00 → 10,59 | Buenos Aires | 93 | 15,20 → 13,80 |
| Lima | 431 | 2,60 → 2,65 | Londýn | 922 | 4,60 → 2,48 |
| Dakar | 14 | 13,40 → 13,40 | Berlín | 392 | 5,27 → 3,77 |
| Chicago | 258 | 21,68 → 20,40 | Bali | 0 | – |
| Singapur | 13 | 8,80 → 10,85 | Kapské Město | 200 | 7,52 → 5,60 |
| Ciudad de México | 67 | 5,00 → 4,80 | Peking | 109 | 4,76 → 1,60 |
| Lisabon | 530 | 4,15 → 2,66 | Krakov | 921 | 5,20 → 3,14 |
| Káthmándú | 148 | 7,20 → 4,11 | | | |
| São Paulo | 2 621 | 8,80 → 3,70 | | | |

Kontrola měří shodu s mapou. Většina kontrolních hodnot sama pochází z modelu v dlaždici. Ani přímé zápisy nemusejí být geodeticky přesné. Výběr míst sloužil i při vývoji a zastoupení zemí je nerovnoměrné. Chybějící údaje v běžném provozu navíc často postihují celou čtvrť najednou. U Helsinek a Bali chyběla použitelná kontrolní výška. V Nairobi, Limě a Singapuru se medián zhoršil, v posledním případě při pouhých 13 kontrolách. Rozdíly při opakování mohou způsobit aktualizace map, pořadí prvků či nedostupnost některé vrstvy.

Při druhém způsobu výběru (`PLANETA_BLOKY=1`) jsme skryli celé čtverce 500 × 500 m se středy v kilometrových odstupech od středu výřezu v obou osách. Podle středu obálky odstraníme výšku u všech domů ve čtverci včetně těch, které nesplňují podmínky hodnocení. V hlubokém vnitřku pak chybí srovnatelní sousedé v dosahu 200 m. Zlepšení je menší. V Dubaji se například medián u 147 domů nezměnil (21,60 m), v Melbourne stoupl z 16,20 na 16,30 m. Výsledky obou způsobů výběru se částečně překrývají, počty proto nesčítáme.

| Skryté bloky | Počet | Medián před → po (m) | Průměr před → po (m) |
| --- | ---: | ---: | ---: |
| První sada | 8 667 | 6,00 → 5,00 | 11,43 → 10,38 |
| Z ní pouze přímé údaje | 483 | 9,00 → 6,80 | 14,12 → 12,66 |
| Druhá sada | 6 031 | 5,20 → 4,00 | 9,72 → 8,67 |
| Z ní pouze přímé údaje | 337 | 4,20 → 2,12 | 6,15 → 4,71 |

Pro opakování spusťte místní server, zpřístupněte Node.js knihovnu Playwright s Chromiem a v kořeni projektu proveďte následující příkazy. Skript načítá místa po jednom, jako argumenty přijímá i jednotlivá jména, například `hk melbourne`. Bez `PLANETA_PRED` vyhodnotí pouze aktuální algoritmus.

```sh
pred=$(mktemp)
git show 32b79678:assets/planeta/zastavba.js > "$pred"
PLANETA_URL=http://127.0.0.1:8751/ PLANETA_PRED="$pred" node tools/over_planeta_vysky.cjs
rm "$pred"
```

## Střechy, průchody a drobné stavby

Dvorům ponecháváme volný prostor od terénu až k obloze. Zvýšené části mají spodní hranu a podhled, aby se dalo projít pod nimi. U nepravidelných obrysů dělíme půdorys na trojúhelníky a zvedáme společné body uvnitř podle vzdálenosti od vnějších i dvorních okapů. Pro zobrazení, přistání a vrstvu původu používáme tutéž síť. U půdorysů nad 144 bodů ponecháme kvůli výkonu plochou střechu.

Střechy obyčejných domů skládáme podle půdorysu a společných zdí, viz [Střechy, komíny a vikýře](planeta-strechy.md). Pultové střechy, báně, věže a střechy složitějších staveb vycházejí z tvaru uvedeného ve zdroji nebo z místního stylu. Směr spádu či orientaci hřebene hra převezme z mapy, případně je odvodí z tvaru domu. U protáhlých nepravidelných obrysů protíná síť střechy rovinou hřebene a doplní čela štítů. U kruhového východoasijského pavilonu může několik okapů přesahovat nižší prstence. Při dosednutí na střechu proto hledáme nejvyšší průsečík v daném místě. Při uvedeném materiálu rozlišujeme plech, vlnitý plech, tašky, břidlici a ploché povlakové krytiny. Bez údaje rozhoduje kraj: v teplých zemích je rovná střecha z betonu, v části Afriky, Karibiku a Tichomoří se šikmé střechy skládají z různě starých tabulí vlnitého plechu. Podíl krytin, stáří tabulí a rez jsou odhad.

[Střešní nástavby](../assets/planeta/vybaveni-strech.js) používají stejnou výškovou síť jako kolize. Přednost má poloha komínu z mapy uvnitř budovy. Častěji se komín odhaduje podle [zvyků země](planeta-strechy.md#komíny-a-vikýře). Na plochých střechách vyšších domů a hal lze očekávat strojovnu nebo vzduchotechniku. U každé nástavby kontrolujeme všechny rohy i další části budovy nad střechou. Zjednodušená kolize bere nejvyšší bod i nad mezerou mezi dvěma průduchy. Mimo střechy obyčejných domů vznikne na dlaždici 256 × 256 m nejvýše 69 nástaveb, v celém výřezu 3 100. Obyčejné domy mají vlastní mez 9 000 komínů a vikýřů. V [kontrole Prahy a Vídně](planeta-arealy.md#kontrola-běžného-načtení) šlo o 2 377 a 2 214 nástaveb. Z toho bylo 1 701 a 1 631 modelů komínů. Jejich počet ani stáří z map spolehlivě určit nelze.

Důležitou částí rozpoznatelné siluety jsou velmi malé půdorysy. U částí Overture se zadanou výškou přijímáme i plochy od 0,22 m². Pro OpenMapTiles stejný práh platí, má-li objekt uvedenou výšku přes 5 m, zvýšenou spodní hranu nebo barvu. V testovacím výřezu Prahy měl dřík sloupu na Staroměstském náměstí na mapě jen 0,294 m². Původní mez 4 m² vyřazovala celkem šest dílů sloupu. Výřez po opravě obsahoval základnu a devět dílčích půdorysů. Části jedné konstrukce sdílejí výškový bod u celků do 19 × 19 m, u zvýšených konstrukcí a věží i u větších celků s oběma rozměry pod 102 m. V místech s vlastními mapovanými věžičkami vynecháme stylizované fiály. Sochařská výzdoba se z půdorysů určit nedá.

## Účel stavby a plné stěny

[Přiřazení účelu](../assets/planeta/ucel-map.js) využívá body zájmu ze stejných dlaždic OpenMapTiles. Ověřuje, zda bod leží uvnitř obrysu a mimo volné nádvoří. U obecných turistických cílů, pomníků a dalších snadno zaměnitelných bodů vyžaduje také shodný identifikátor. Skrytý půdorys `hide_3d` spojuje články jedné stavby, například podpěry a střechu. U kostelů se posuzuje překryv věží, mezilehlých článků a lodi. Účel mateřské budovy pomáhá určit vzhled i u částí bez vlastní kategorie.

Skrytý obrys také vysvětlí, proč se vršek mrakodrapu vznáší nad prázdným místem. Mapa má někdy jako díly jen patra nad podnoží a spodek zůstal pouze v obrysu. Hra proto prochází obrysy, pod kterými na zemi skoro nic nestojí, a doplní je až k nejnižšímu rozsáhlejšímu dílu. V Tokiu tak dostala spodních 117 metrů věž Docomo, v Singapuru nejvyšší mrakodrap podnož do 30 metrů. Ve dvaceti středech velkých měst takto přibylo 27 spodků. Má-li podnož i vlastní díly, dosedne věž rovnou na zem. Tenké střechy tržnic, spojovací lávky, převisy a stavby na mapovaných sloupech se nemění. Tvar doplněné části zůstává odhadem.

### Stavba, ze které byla vidět jen věž

Dlaždice skryjí obrys každé stavby, která má v mapě aspoň jeden vlastní díl. Když je
tím dílem jen věž nebo kupole, zbylo ve hře prázdné místo: v Segovii věž bez
katedrály, z Louvru pár pavilonů. [Hra proto nakreslí i obrys](../assets/planeta/tela.js),
pokud díly pokryjí méně než polovinu jeho plochy. V Lübecku tak přibylo asi 670 domů,
v Madridu 38 staveb a v Drážďanech 28.

- Obrys nese výšku celé stavby, často tedy výšku věže. Tělo je nižší: končí tam, kde
  začíná nástavba, věžák stojí na podnoži do 8 metrů a jinak hra odhadne 45 % výšky.
- Stadion zůstane otevřený, pozná se podle hřiště uvnitř.
- Nízký díl schovaný celý v těle se vynechá, vyšší se nepatrně rozšíří, aby se dvě
  stěny ve stejné rovině nepřebíjely.
- Účel, omítku a okna sdílí tělo se svými díly.
- Když díly pokryjí víc než polovinu obrysu a zbude aspoň 60 m², chybí obvykle nízké
  křídlo, vstupní hala nebo podnož věžáku. Hra je doplní do výšky, kterou má obrys
  v mapě, jinak 4 až 8 metrů podle nejnižšího dílu. Výška je odhad. Kudy vede cesta,
  tam zůstane dvůr. Na jednom přistání tak v městech přibývá asi 10 až 45 staveb.

Počet doplněných těl je v `meta.tela`.

### Patra, která visela ve vzduchu

Některý dům má v mapě jen poslední patro, dřív proto ve Vratislavi viselo 27 metrů nad
zemí. Hra najde, co je pod ním, a spustí ho na nejbližší střechu nebo na zem. Tenké
střechy na sloupech, rozlehlé haly, lávky a kabiny Londýnského oka zůstanou. Ze 178
zkontrolovaných míst visí po opravě 184 dílů z 32 541, hlavně lávky a střechy.
Počet spuštěných dílů je v `meta.vrsky.dosedlo`.

Celou skupinu visících dílů, která se nedotýká ničeho pod sebou, řeší
[opory.js](../assets/planeta/opory.js): postaví jí společnou podnož až na zem, nad silnicí
sloupy. Na svahu počítá výšku všech dílů jedné stavby od stejného místa.

[Typ konstrukce](../assets/planeta/ucel.js) vychází také z tloušťky, výšky a umístění jednotlivých částí. Zvonice má otvory v horní části, chrámová loď může mít vitráže, sloupy a sokly zůstávají plné. Haly, garáže a technické stavby dostávají například pásy světlíků či mřížky větrání. Pro tyto prvky se ani z dálky nespouští kreslení obytných místností. Tvar štítů, množství otvorů, barva glazury a ornamenty jsou stylizace. Vykreslení tlumí krajně syté odstíny stavebních barev, původní hodnoty zůstávají v modelu.

Každou [stěnu](../assets/planeta/zdivo.js) posuzujeme samostatně. Na styku se sousední stavbou, v krátkých ústupcích a na některých bočních štítech volíme plné zdivo. Výlohy směřují do ulice. Na svahu mohou být jednotlivá okna přízemí zakrytá, zatímco zbytek řady má stále stejnou výšku. Kde chybí účel i dostatečné detaily půdorysu, může hra zvolit chybný typ.

### Kdy má stěna okna

- Palác, zámek ani členitá budova nemají náhodně slepé boky, Orlík a Národní muzeum
  proto mají okna kolem dokola.
- Dům do 17 pater ukazuje nižšímu sousedovi plnou požární zeď a užší boky může mít
  slepé. Tak vypadají činžáky v Buenos Aires i nižší domy na Manhattanu.
- Věžák má okna na všech volných stranách, a to i na ústupcích výš než 40 metrů nad
  ulicí. Začínají hned nad střechou souseda, rozhoduje ten nejnižší podél stěny.
- Loubí, terasa nebo vstupní síň před průčelím není soused, pokud je o 11 metrů dál
  zase volno. Jinak by vídeňská radnice měla na náměstí holou zeď.

### Mrakodrapy s odskoky

Newyorský mrakodrap má v mapě každý stupeň jako úzký pruh kolem jádra a zkosený roh
jako klín. Samostatně by takový díl vypadal jako kamenná věž bez oken, proto hra
[hledá jádro](../assets/planeta/odskoky.js), kterého se dotýká, a dá mu stejná okna.

- Jádro je vyšší než 62 metrů a má aspoň 300 m², nad sto metrů stačí i menší.
  Pod 62 metrů předepisuje vzhled jen velká hmota téže budovy. Nárožní věž k ní patří,
  i když ji mapa vede zvlášť, pokud stojí uvnitř jejího půdorysu.
- Věž, která nad okolí vyčnívá, zůstane věží. Kostely a hrady se neposuzují.
- Hlavní hmoty jedné budovy sdílejí styl, věžák a jeho nízká podnož mají každý svůj.
- Kaple nebo muzeum zapsané jen jako bod v přízemí nezmění mrakodrap v kostel ani sál.

Díly jedné budovy mají také společnou barvu. Díl bez vlastní barvy převezme tu, kterou
má v mapě aspoň 40 % stěn budovy, jinak dostanou všechny stejný odstín. Dřív měla
každá část jinou omítku a velká budova vypadala jako slepenec několika domů.

### Zeď, nebo sklo

Věžáky, které mapa nijak nepopisuje, dřív byly všechny ze skla. V New Yorku má přitom
72 % věžáků se známou barvou zeď, a tak o materiálu rozhoduje barva z mapy: béžová,
cihlová a světlá je zdivo, modrá, zelená a tmavě šedá sklo. Bez barvy hra losuje podle
čísla budovy, takže stejný dům vypadá pokaždé stejně. V USA jsou zděné asi dvě třetiny,
v Číně tři čtvrtiny, v Emirátech a Kanadě necelá polovina. Nad 130 metrů a v obchodní
čtvrti je skla víc. Tyto podíly jsou odhad.

### Radnice, muzea a divadla

Velké veřejné budovy v Evropě a Latinské Americe bývají paláce. Muzeum, divadlo, soud
nebo radnice s výškou 10 až 58 metrů proto dostane okna a římsy místo slepých stěn
výstavní síně. Muzeum a divadlo musí mít aspoň 600 m², úřad 1 400 m². V USA to platí
pro úřady, ne pro muzea a divadla.

Podmínkou je hustá stará zástavba kolem, historický sloh nebo kamenné zdivo. Moderní
stavby stojí většinou mimo ni, třeba opery v Oslu a Kodani nebo Guggenheimovo muzeum
v Bilbau. V centru prozradí novostavbu jméno (Pompidou, BMW, justiční čtvrť), sloh,
materiál nebo barva. Palác v parku nebo na velkém náměstí se pozná podle jména (Petit
Palais, Palacio de Bellas Artes). Kongresový, sportovní ani kulturní palác se nepočítá.
Stavby bez takového jména (Teatro Colón v Buenos Aires, Altes Museum v Berlíně) pozná
[soubor známých staveb](planeta-stavby.md) podle roku, slohu nebo památkové ochrany.

Když mapa nezná výšku, dlaždice uvádí pět metrů, u jedné části Britského muzea dokonce
dva. Velká veřejná budova by tak byla nižší než domy v ulici. Dostane proto běžnou výšku
okolí, nejvýš 21 metrů, a palác v parku 15 metrů (Petit Palais).

Účel se bere i z bodu, který v mapě zastupuje celou budovu. Národní muzeum v Praze je
v ní totiž zároveň vedené jako kanceláře a hra z něj dělala skleněný kvádr.

## Kostel, loď a věže

Chrámy, mešity a pagody mimo Evropu popisuje [samostatná stránka](planeta-svatyne.md).

Kostel mívá v mapě dva obrysy a účel jen u jednoho. Skupina dílů bez účelu k němu patří,
když se ho většinou dotýká (Remeš), nebo když ho věžemi a bočními loděmi celý obklopuje
a samotná loď zabírá aspoň 15 % celku (Saint-Sulpice v Paříži). Zámek s malou kaplí na
nádvoří proto zůstane zámkem.

U katedrály rozdělené na více částí může bod z mapy ležet v jediné boční lodi. Má-li bod stejný identifikátor jako skrytá obálka a leží v ní, přeneseme účel přes celý obrys. U věží pak rozhoduje skutečná poloha jednotlivých dílů, jejich překryv a uvedené spodní a horní výšky. Zvlášť zakreslená věžička nad křížením lodí dostane stříšku. U vysoké věže s krátkým polygonálním mezikružím pod vrcholem lze ve střední Evropě odhadnout členitou báň. Zlacené pásy, lucerny a tvar báně jsou výtvarná volba. Celkovou výšku dál určuje zdroj. Tuto kombinaci lze vidět na katedrále sv. Víta.

U [samostatného kostela s jedním půdorysem](../assets/planeta/zvonice.js) se naopak může ztratit celá zvonice. Hledáme jediný čtyřúhelníkový výstupek uprostřed čela protáhlé stavby, s výraznými rameny fasády na obou stranách. Výškopis ČÚZK dovoluje srovnat výšku hřebene lodi s výškami uvnitř výstupku. O věži rozhodne převýšení větší části výstupku, jediná vysoká hodnota nestačí. Když výškopis zachytí nízkou předsíň, ponecháme původní obrys. Bez výškopisu použijeme u jednoduchých středoevropských kostelů přísnější podmínky tvaru a výšku označíme jako odhad. U budov s přímým výškovým údajem či s více mapovými díly k takovému dělení nedochází.

Při rozdělení zůstane součet půdorysů i průchozí prostor kolem stavby stejný. Obě části mají vlastní střechu a výškový profil pro přistání. V kontrolním výřezu kostela Nanebevzetí Panny Marie v Čelákovicích vyšel z DMP hřeben kolem 14 m a západní věž téměř 21 m nad terénem. Hodnoty ovlivňuje rozlišení výškopisu a poloha vzorků. Odhad nemusí zachytit například nejvyšší hrot nebo kříž.

### Kupole a špice

Mapa popisuje slavné kupole jako válce postavené na sebe. Uvádí spodní a horní
výšku každého dílu, o tvaru střechy ale nic neříká. Florentský dóm proto končil
stometrovým šedým hranolem a chrám svatého Pavla v Londýně schodištěm z válců.
[Hra dnes hledá](../assets/planeta/vrsky.js) kruhové a mnohoúhelníkové díly,
které vystupují nad chrám, a dokreslí jim vršek:

- **Kupole** dostane nejvyšší široký díl, který přečnívá nad střechu pod sebou.
  Díly pod ním tvoří tambur s okny. Stojí-li na kupoli ještě úzký válec,
  zůstane jako lucerna.
- **Špice** dostane štíhlý díl na věži, například v Kolíně nad Rýnem a v Záhřebu.
- **Kněžiště** přiléhající ke stejně vysoké lodi zůstane beze změny a nízká kaple
  u závěru katedrály dostane jehlan.
- **Pozlacený vršek** je báň i u věže, u které mapa účel neuvádí. Zlatou zvonici
  tak dostala svatá Sofie v Kyjevě.
- **Lucerna přesně nad středem lodi** znamená kupoli, i když ji mapa neuvádí.
  Vídeňský Karlskirche je v ní jediný členitý díl. Kupole se dokreslí jako elipsa
  uvnitř půdorysu.
- **Štíhlá kulatá věž** bez účelu se nekreslí jako dům s okny. Ve střední Evropě
  dostane kužel, třeba v Českém Krumlově.

Jinde než na chrámech se kupole kreslí u úředních budov a u staveb nejméně se
dvěma zužujícími se kruhy nad sebou, třeba na washingtonském Kapitolu. Křídla
takové budovy dostanou stejný kámen. Vodojemy, sila, plynojemy a kruhové paneláky
zůstávají válci.

Které díly patří k jedné stavbě, mapa většinou neříká. Hra to pozná z polohy:
samostatné domy přes sebe nestojí, takže co se v půdorysu překrývá, je jedna
stavba. Připojí i díl, který se jí dotýká ve vzduchu, a skupinu se stejnými údaji,
když se jí dotýkají všechny její díly. Chrám svatého Izáka tak získal čtyři nárožní
věže a portály, které se dřív kreslily jako paneláky.

Výšky a půdorysy jsou z mapy. Tvar oblouku, žebra a barva jsou odhad podle země
a víry: nízké olověné báně v Turecku, cibulové v Rusku a na Ukrajině, kuželové
v Gruzii a Arménii, tašky v jižní Evropě, bílé báně mešit u Perského zálivu.
Uvádí-li mapa barvu, má přednost. U kupolí širších než 18 metrů má přednost i barva
z ostrého leteckého snímku. Družicový bod měří deset metrů a kupoli míchá s okolím,
proto se u ní nepoužije.

Čtyři chyby v mapě hra přitom obchází:

- **Obrys přes celý chrám.** Katedrála v Mexiku má obrys vysoký 67 metrů a zvlášť
  loď a věže. Obrys by je schoval do jediného kvádru. Je-li vyšší než všechny
  vlastní díly a ty zakrývají aspoň 30 % jeho plochy, sníží se pod střechu lodi.
- **Vršek bez dříku.** Z Giottovy zvonice ve Florencii jsou v mapě jen metry
  80 až 85. Hra ji doplní až k zemi. Lávky, převisy a střechy na sloupech pozná
  podle sousedů a nechá je být.
- **Báň dvakrát.** Drážďanská Frauenkirche má v mapě dva stejně široké válce
  do 59 a 62 metrů. Nižší by kupoli schoval, proto se spustí k její patě.
- **Katedrála bez účelu.** Obrys v Burgosu ani v Remeši neříká, že jde o kostel,
  a věže se kreslily jako paneláky. Hra ho spojí s bodem katedrály na mapě: podle
  čísla prvku, nebo podle polohy a jména. Kaple uvnitř paláce celý palác na kostel
  nezmění, rozhodují slova jako katedrála, dóm nebo bazilika.

Štíhlý sloup od země až po hrot je sanktusník nad křížením lodí, třeba na pařížské
Notre-Dame. Dostane vysokou jehlu, minaret zůstane minaretem.

Počet upravených vršků je v `meta.vrsky`.

### Vasil Blažený

Moskevský chrám má v mapě stovky dílů, ale žádné barvy, a kopule v ní jsou složené
z osmibokých plátků. [Hra je kreslí znovu](../assets/planeta/vasil.js) ve stejné výšce
a každé dá její vzor: zelenobílý závit, červenobílé vlny, modré a bílé pruhy. Barvy
jsou podle tří fotografií z Wikimedia Commons, které hra neobsahuje:
[detail kopulí](https://commons.wikimedia.org/wiki/File:Detail_of_the_domes_of_Saint_Basil%27s_Cathedral,_Moscow,_Russia.jpg) (CC BY 4.0),
[celkový pohled](https://commons.wikimedia.org/wiki/File:Saint_Basil%27s_Cathedral,_Moscow_-_General_view1.jpg) (CC BY 4.0)
a [snímek ze srpna 2026](https://commons.wikimedia.org/wiki/File:Храм_Василия_Блаженного,_Москва_03.08.2026.jpg) (CC BY-SA 4.0).
Vzory jsou zjednodušené. Skutečné kopule mají jemnější reliéf.

### Střechy vysokých lodí

Odhad střechy se u domů zastaví pod 27 metry, protože výš stojí hlavně věžáky
s plochou střechou. Lodě katedrál jsou ale stejně vysoké a končily rovně jako
krabice. [Hra jim střechu dokreslí](../assets/planeta/lode.js) uvnitř výšky, kterou
uvádí mapa. Hřeben tedy zůstane tam, kde má být, a níž se posune jen okap.

Sklon je odhad podle kraje: strmý ve střední, severní a západní Evropě, mírný
u Středomoří a v Latinské Americe. Kostel s kupolí má i na severu sklon mírnější.
Díl posazený na nižší zeď, který je na šířku větší než na výšku, je střecha celý.
Mimo tyto kraje se nic nemění.

Rovný vršek zůstane věžím, dílům pod vyšší lodí, stavbám s plochou střechou
naměřenou z výšek a španělským a portugalským katedrálám zakresleným do posledního
dílu. Po střeše katedrály v Seville i milánského dómu se opravdu dá chodit. Římské
baziliky krov mají. Věž s fiálami na rozích, například
v Yorku, jehlan také nedostane, fiály by nad ním visely.

Počet je v `meta.strechyLodi`.

### Domy na hraně dlaždice

Mapa přichází po čtvercích a každý uřízne domy přesně na své hraně. Obě poloviny
pak dostaly vlastní odhad výšky, barvy i střechy a uprostřed domu vznikl schod.
[Hra je znovu spojí](../assets/planeta/svy-dlazdic.js), mají-li stejné údaje
a sedí-li na sebe konce stěn do 1,3 metru. V Praze se to týká 176 domů, ve Florencii
229, v Rize 126 a ve Stockholmu 145. Kus bez protějšku zůstane, jak je.
Počet najdeš v `meta.svy`.

## Hrady a zámky

Hrad je v mapě většinou jen půdorys bez výšky a bez střechy. Ve hře stál jako nízká
krabice. [Pravidlo pro hrady](../assets/planeta/hrady.js) platí pro celý svět a z půdorysu
vyčte, co se dá:

- **Věže** hledá v obrysu. Oblá bašta je oblouk, který z něj vyčnívá, hranatá věž je
  výrazný roh. Hluboká jich tak dostala jedenáct, Konopiště čtyři.
- **Druh sídla** určí jméno: hrad, zámek, nebo palác. Zámek a hrad bývají celý soubor
  domů, městský palác je jeden dům v řadě a sousedy nemění. Hrad zapsaný v mapě jako
  muzeum (Alcázar v Segovii) se pozná také podle jména. Kaple, radnice nebo knihovna
  v zámku nic nemění, Špilberk ani Slavkov proto nevypadají jako kostel a knihovna.
- **Město:** v husté zástavbě je hradem jen stavba, která se tak jmenuje nebo stojí do sta
  metrů od pojmenovaného hradu. V Gentu, Budapešti nebo Praze má totiž mapa jako hrad zapsané
  i desítky městských domů. Ty jsou ve hře městský palác a hráč kvůli nim jinam neuhne.
- **Předhradí** patří u osamělého hradu k němu, i když v něm mapa vede byty nebo kancelář
  a dělí je příkop. Ve městě se k hradu počítají jen stavby, které se ho dotýkají.
- **Střecha, zdi a barva** jsou podle kraje: strmá a omítaná ve střední Evropě,
  břidlicová ve Francii, cihla kolem Baltu, kámen s cimbuřím v Británii a ve Španělsku.
- **Cimbuří** má obrubu půl metru a zuby do 1,2 metru.
- **Zřícenina** zůstane bez střechy a bez oken. Z Trosek nebo Házmburku stojí jen úzké věže.
  Pravidlo je bere, jen když stojí na skále, která vyčnívá aspoň pět metrů nad okolí.
  Špičatou střechu, jakou u nás mívají kulaté věže, zřícenina nedostane.
- **Japonský hrad** má [vlastní pravidlo](../assets/planeta/tensu.js). Hlavní věž dostane
  kamennou podezdívku a dvě až pět zužujících se bílých pater se širokými střechami.
  Celková výška je z mapy. Předlohou poměrů je Himedži, kde ze zhruba 46 metrů
  připadá [31,5 metru na věž](https://www.nippon.com/en/articles/-/17046) a
  [14,85 metru na podezdívku](https://livejapan.com/en/in-kansai/in-pref-hyogo/in-himeji_akashi/article-a2000058).

Půdorys je skutečný. V Česku je změřená i celková výška křídel, hra ji čte z laserového
[měření ČÚZK](../assets/planeta/domy-cz.js): Hluboká má 27 metrů, Pernštejn 34. Laser má u hradu
přednost i před výškou zapsanou v mapě, když vyjde aspoň o polovinu vyšší. Bouzov měl v mapě
devět metrů místo pětadvaceti. Strmou věž naopak podměří, a tak u půdorysu do 520 m² platí
vyšší údaj z mapy. Jinde je výška zdí odhad, stejně jako všude tvary střech, okna a vršky věží,
a karta **Poznat** to u hradu říká.

Katedrála uvnitř hradu zůstane katedrálou, palác vyšší než 45 metrů je mrakodrap a střechu
nedostane. Kolik se toho upravilo, je v `meta.hrady`.

Brána a vítězný oblouk mají kamenné zdi bez oken, i když je v nich podle mapy muzeum.

## Souvislé bytové domy

Mapa někdy dělí dům po vchodech. [Rozpoznání řad](../assets/planeta/rady-domu.js) hledá opakující se vyšší bytové sekce podobné velikosti na opačných stranách společné stěny. Navazující příčné stěny musejí mít přibližně stejný směr. U dvojice požadujeme bytové využití obou domů a alespoň šest podlaží. Samostatnou mezeru mezi budovami, podchod ani odlišný typ stavby pravidlo nepřeklene. Při nepřesné návaznosti hran proto může zůstat skutečná řada rozdělená.

Sekce sdílejí základní vzhled, orientaci krytiny, směr vchodů podle přístupových cest a rytmus lodžií. Každý vchod má dál vlastní polohu v terénu. Přímo zadané barvy, členění z fotografií, jednotlivá okna, osvětlení i kolize zůstávají samostatné. Při shodném počtu podlaží a rozptylu odhadovaných úrovní plochých střech menším než 87 cm použijeme jejich společný medián. Výškové odskoky doložené přímým údajem a rozdíly v počtu pater zůstávají. U sousedů se shodnou úrovní střechy se vynechají obě vnitřní stěny.

## Ráz čtvrti a členění oken

Rok stavby, stavivo a účel z úřední evidence popisuje [samostatný dokument](planeta-pruceli.md), další vysvětluje
[okna, dveře a slepé zdi podle zemí](planeta-okna-dvere.md)
a [barvy a stavivo stěn podle zemí](planeta-steny.md).

[Čtvrť](../assets/planeta/ctvrt.js) vyhodnocujeme nad devíti sousedními buňkami po 128 m. Sledujeme přibližnou zastavěnou plochu, podíl malých domů, výškových budov, dvorů, hal a provozoven. Nejméně šest známých tvarů střech umožní přimíchat místní podíl šikmých střech do odhadu pro další domy. Funkce budovy, známé materiály a rozměry pomáhají rozlišit například nízkou usedlost, řadový dům, obchod, prosklenou kancelář, dům s verandou a městský blok s lodžiemi. Výsledný typ je výtvarný odhad. Hra z něj neurčuje adresu, stáří stavby ani název podniku.

Při dostupnosti pouličních fotografií dostane [průčelí](../assets/planeta/pruceli.js) vybrané hodnoty z obrazové analýzy. Ze dvou souhlasných pohledů využijeme rozteč a skutečné polohy potvrzených os na příslušné stěně. Mezery, které mohly zakrýt stromy nebo auta, doplníme podle rytmu. U jediného průkazného snímku mícháme pozorování s typickou podobou domu v poměru 78 ku 22. U přenosu ze sousedních staveb má pozorování váhu 45 %. Neplatné hodnoty zahazujeme. Žádné pixely fotografií se nepřenášejí na průčelí.

Plnou stěnu nízkého domu přijímáme z fotografií jen při shodě dvou pohledů vzdálených alespoň 5 m. Každý musí pokrýt nejméně 87 % šířky hrany a mít dostatečné rozlišení i zřetelnou povrchovou kresbu. Vylučujeme silné zastínění, oblohu, vegetaci a přepaly. Zachycený rytmus oken na téže hraně má přednost. Informaci o plné zdi nepřenášíme na jiné hrany, do dvora ani na sousední domy.

Pro každou stěnu nastavujeme rozteč v metrech, podíl šířky a výšky otvoru a odstín skla. Dvě původní souřadnice UV obsahují vedle rozvržení také šest bitů pro proporce okna a index palety skel. Každý rozměr má osm pásem. Nad 54 podlažími mají kvůli přesnosti souřadnic přednost typické proporce domu. Okna a zdi zachovávají jeden sdílený materiál. Ve [skle](../assets/planeta/okna.js) se pohled posouvá podle průsečíku paprsku se stěnami virtuální místnosti. Interiéry výloh se střídají po celých stěnách. V jedné může být kavárna se stolky a svítidly, v další knihy v regálech. Mapa může určit druh provozovny. Nábytek, osvětlení a odrazy jsou výtvarný odhad.

## Podrobnosti na úrovni chodce

Z veřejných areálů v mapě lze odvodit využití školních nebo zdravotnických budov. U rozlehlých nepravidelných nízkých staveb se mohou objevit prosklené pásy s pilíři. Úzké vedlejší křídlo nemusí dosahovat výšky hlavní části. Dlouhé obytné bloky mívají světlejší panely a těsnější rozteč podlaží. Při chybějícím přesném počtu pater mohou takové domy dostat přibližně třímetrová podlaží v rámci známého intervalu. Pokud mapa uvádí materiál nebo architektonický styl, pomáhá rozlišit například kamenný plášť, režné zdivo a moderní sklo. Tyto znaky neurčí přesnou podobu konkrétního domu.

Při srovnání v prohlížeči jsme sledovali panelové domy na Hájích, siluetu kostela v Brestu, nízké křídlo budovy v Lyonu, členění prosklené fasády v Oslu a hlubší přesahy střech a zábradlí v Cayenne. U dvou domů na Hájích se odhady změnily z deseti na dvanáct a ze sedmi na osm podlaží. Jde o vývojové příklady. Místní ráz, umístění přístavků i konkrétní okna mohou zůstat odlišné od skutečnosti.

Nejbližší výřezy přidávají ostění zapuštěná do fasády, rámy vstupů, římsy, překlady, svody, markýzy, lodžie, truhlíky a zábradlí. [Přízemí](../assets/planeta/parter.js) upřednostní vstup z mapy a jinak hledá přístup od ulice. Předzahrádku hra přidá jen při dostatečném odstupu od komunikace a volném prostoru před domem. Při kontrole vzorkuje i přítomnost vody, vydlážděných náměstí, jiných staveb a sklon terénu. Uprostřed zachovává mezeru ke dveřím. Dekorativní prvky nepřidávají kolize mimo půdorys. Šířka silnice vychází z údaje v metrech, počtu pruhů nebo typu cesty.

Dlaždice 256 × 256 m může v blízkém detailu obsahovat až 320 modulů s fyzickým ostěním, 225 vstupních průčelí, 315 úseků okapů a 12 120 trojúhelníků výzdoby. Při sestavení detailu se v husté zástavbě nejprve zpracují nejbližší domy. Výběr barev, druhu stavby i nástaveb přitom zůstane stejný. Část rozpočtu zůstává na vchody ve zbytku ulice. Dalších nejvýše 1 880 trojúhelníků mohou využít římsy, opěráky a sloupky zvláštních staveb. Vzdálená síť zachovává půdorys, střechu, rytmus oken a vzhled stěn, zatímco drobná výzdoba mizí.

Samostatnou kontrolu měřítka, dvorů, oken z fotografií, průchodů, drobných částí, husté zástavby a shody kolizí se střechami spustí `node --test tools/test_planeta_zastavba.mjs tools/test_planeta_architektura.mjs tools/test_planeta_zdivo.mjs tools/test_planeta_klenba.mjs tools/test_planeta_rady.mjs`. Testy zahrnují obě úrovně detailu, složené kostely, výpadek výškopisu, nízkou předsíň, navazující domy i úmyslně oddělené řady.


### Okna, omítky a stíny na zdi

Zeď je rovná plocha, všechno na ní kreslí [shader průčelí](../assets/planeta/fasada.js). Okno má přesto hloubku: paprsek od oka se posune o 3 až 24 cm za líc zdi podle druhu domu a dopadne buď na sklo, nebo dřív na ostění, nadpraží či parapet. Ze směru slunce se počítá stín nadpraží, ostění, říms, parapetů i okenic. Mezi 60 a 125 m od hráče hloubka plynule zmizí.

Okno obyčejného domu začíná v přízemí nejméně [1,05 m nad chodníkem](../assets/planeta/parapet.js), horní hranu má v řadě s okny nad ním. Dřív začínalo podle druhu domu už 42 až 80 cm nad zemí a vypadalo jako výloha. Níž sahají jen výlohy, prosklené stěny, posuvné dveře na zahradu a okna apartmánů. Výška parapetu je odhad.

Hrany oken a proužků vyhlazuje sám shader podle toho, jakou část pixelu kryjí (`pas`, `nad`, `pulsy` v [povrchy.js](../assets/planeta/povrchy.js)). Z výšky proto místo blikajícího vzoru zůstane jeho průměr.

Kolik metrů měří pole oken a patro, spočítá [mira-sten.js](../assets/planeta/mira-sten.js) už při stavbě dlaždice a uloží do dvou bajtů u vrcholu. Odhad z rozdílu sousedních pixelů měl zblízka chybu kolem deseti procent a příčky výloh se třásly.

Omítka má jen slabé zrno, větší skvrny a stékance bere ze dvou vzorků společné textury. Hrubý povrch zůstal kameni, cihle a asi čtvrtině omítek. Sokl, šambrány a římsy dostane jen část domů, podíly podle druhu domu jsou výtvarný odhad.

Klimatizace, mříže, cedule a rolety se počítají před okny. Grafický čip rezervuje paměť podle nejsložitějšího místa programu a okna by se jinak zdražila i domům, které nic z toho nemají. Stejná zeď přes celou obrazovku trvala při opačném pořadí o 42 % déle, teď je to v mezích chyby měření jako předtím.

Tenká plocha viditelná z obou stran, třeba lavička nebo plot, si při výpočtu vlastního stínu vybere vždy tu stranu, na kterou se hráč dívá. Dřív se na druhé straně kreslily tmavé vlnky.

Okraj stínu od slunce skládá devět vzorků s pevnými vahami ([opar.js](../assets/planeta/opar.js)). Původní náhodně natočené vzorky nechávaly ve stínu zrno.

Výpočty hlídá `node --test tools/test_planeta_okna_zdi.mjs`.

## Vstupy, výlohy a sportovní haly

[Přiřazení bodů](../assets/planeta/provoz.js) probíhá po spojení všech dostupných půdorysů. Používá stejné dlaždice [OpenFreeMap](https://openfreemap.org/) s [body OpenMapTiles](https://openmaptiles.org/schema/#poi) a údaji [© přispěvatelů OpenStreetMap](https://www.openstreetmap.org/copyright). Umí využít také body vstupů a obrysy hal z [vrstvy areálů](../assets/planeta/arealy-data.js). Model budov sám další dotazy neposílá. Při výpadku doplňkových zdrojů zůstávají dostupné běžné mapové vrstvy. Připravené výpravy bez těchto údajů si podrží původní odhady.

- **Vchody.** Přednost má bod hlavního vchodu, poté jiný zaznamenaný vchod nebo osamocený konec pěšiny mířící do stěny. Přímý bod připouští odchylku do 2 m od hrany, pěšina do 1,65 m. Pěšina je jen indicie. Chodník podél domu, křižovatka a úsek přerušený hranicí dlaždic jako doklad nestačí. Kde poloha chybí, dál rozhoduje směr komunikace, fotografie nebo rytmus sousední řady. Budova může mít několik dveří na stejné stěně i na více stranách. Překážky, svah, šířka otvoru a rozpočet detailů mohou některé dveře posunout či vynechat.
- **Lodžie.** U bytových bloků vybíráme dlouhou volnou fasádu, přednostně dál od schodiště. Sloupce lodžií sledují osy oken, vyhýbají se sousedům a nechávají místo pod deskou. Ve vstupních datech obvykle chybí poloha balkonů. Jejich strana, počet a vzhled jsou odhady.
- **Provozovny.** Přenášíme druh a souřadnice bez názvu. Přiřazujeme nejvýše jeden přízemní půdorys, vynecháváme dvory, vnitřní body a body ve vyšším či podzemním podlaží. Při neznámém podlaží může nastat omyl. Bod obchodu v obytném domě ovlivní jen přízemí. U dlouhé fasády se výlohy soustředí poblíž bodu. Kavárna, knihkupectví a prodejna mají odlišné vybavení. U velké nízké prodejny může účel ovlivnit i členění podlaží a střechu. V online výřezu už samotná hustota čtvrti náhodné výlohy nepřidá. V místech s řídkým mapováním proto mohou prodejny chybět.
- **Obchodní domy.** [Členění pláště](../assets/planeta/obchodni-dum.js) dává přednost prosklení kolem vstupů a panelům na ostatních stěnách. Bere v úvahu velkou prodejnu či souběh více obchodů, rozměry, sklon střechy a počet pater. Výlohy mají posuvné dveře, rámy a při chůzi před sklem je vidět pohyb regálů vůči oknům. Symbol nákupní tašky, vybavení výloh a materiál jsou ilustrační. Skutečná prodejna může zabírat jen část budovy.
- **Zóny v mapě.** Účel obchodu, skladu, garáže či kanceláří bez přímého údaje lze odhadnout i podle plochy obchodní, průmyslové nebo garážové zóny. Kontroluje se střed, rozmístění rohů půdorysu, výška a plocha. Velké domy na okraji zóny i promíchaná zástavba se stále mohou zařadit chybně. Na nižší sousední stavbu nebo širší společnou podnož reaguje [rozložení oken](../assets/planeta/zdivo.js) ve vyšších patrech. Při kontrole v São Paulu měly některé věže širší spodní část vysokou kolem 3 m. Okna na volných stěnách pokračují nad ní.
- **Haly.** Největší váhu má účel samotné budovy, s ním spojený sportovní areál nebo shodný identifikátor bodu. Pro samostatný bod sportovního centra bez shody vyžadujeme větší nízký půdorys. Prosklení tvoří vysoký souvislý pás pod střechou, vstup kryje stříška. Doložený tvar má přednost. U vhodné haly bez tvaru můžeme odhadnout valenou střechu, pokud tomu neodporuje výškový profil. Tvar `round` u podlouhlých obrysů využívá tutéž síť s dvanácti pruhy včetně štítů a kolizí. Bez místního měření nelze odlišit všechny rovné, sedlové a klenuté střechy.

## Pěší průchody

Celoplanetární data o průchodech a hradbách, zdi ve svahu a lomené chodby popisuje [samostatný dokument](planeta-zdi.md).

Okna začínají až nad průjezdem. Zámek na skále, do kterého vede most v úrovni patra, by
tak přišel o všechna (Červená Lhota). Když by nad průjezdem zbylo méně než 2,6 metru zdi,
zámkem se neprochází a cesta skončí u brány.

[Průchody](../assets/planeta/pruchody.js) vyžadují dost místa pro nosné stěny. Přednost má značka `tunnel=building_passage` v malém výřezu OSM. Nebereme cesty se zákazem průchodu, soukromé cesty ani interiérové spojky. U obecného pěšího tunelu z dlaždice vyžadujeme pokračování na obou stranách. Krátké pěší spojky rozdělené přes dvě dlaždice lze opět spojit. U bytových sekcí může průchod ležet na společné hraně, v takovém případě se otvor promítne do obou částí. U rovného stropu zůstávají podél otvoru zachovaná okna přízemí. [Podhled](../assets/planeta/klenba.js) a kolize vycházejí ze stejné osy a šířky.

Bez explicitního tunelu připouštíme [odhad](../assets/planeta/pesi-spojky.js) jen u souvislé, téměř rovné pěšiny, která téměř kolmo protne dvě stěny bytového bloku a pokračuje ven. Může mít vložené body. Dva samostatné chodníky před protilehlými vchody nestačí. Jeden blok s rovným podhledem může obsahovat až šest navzájem oddělených rovnoběžných průchodů. U tohoto odhadu vynecháváme například obrysy s nádvořím a místa, kde by prodloužená osa prořízla další křídlo.

Je-li v mapě průchod či použitelná osa tunelu, [řez půdorysem](../assets/planeta/rez-pruchodu.js) lze omezit jen na konkrétní křídlo. Průchod do dvora tak zůstane otevřený i u uzavřeného bloku a končí u dvorní zdi. Uvnitř kreslíme obklad, sokl a stropní světla. Tyto detaily jsou ilustrační a nezmenšují volný prostor.

Dlouhá pěší osa uvnitř průčelí může znamenat [podloubí](../assets/planeta/podloubi.js). Bez přímého údaje o průchodu požadujeme alespoň dvě příčné spojky. Ověřujeme sklon terénu a místo pro sloupy i zadní stěnu. V Benátkách tak hra podél 83 m dlouhé stěny vytvořila 16 oblouků. Počet, rozestupy a tvar jsou odhady. Chůze respektuje polohu sloupů. Zobrazený otvor nezaručuje veřejný přístup. [Měření v šesti čtvrtích](planeta-arealy.md#jak-se-změnila-okolí-na-stejných-vstupech) odděluje počet otvorů od průchodnosti podél jejich os.

Průchody v obou detailech a ve fyzice, odlišení prodejny od bytů, překryvy podnoží a hledání chybějících dříků ověřuje `node --test tools/test_planeta_typy_domu.mjs`.

### Kontrola nad stejnými dlaždicemi

Dne 20. 12. 2026 jsme porovnali algoritmus z revize `4445ee7d` se změnou ve čtvercích o straně 2,56 km. Porovnání izolovalo mapové body, budovy a cesty OpenMapTiles na rovném podkladu bez dodatečných vstupů a výškopisu. Profil čtvrti určila běžná funkce atlasu podle středu výřezu. Počty výloh zde znamenají domy s příznakem prodejny před vykreslením, nikoli počet jednotlivých obchodů. U průchodů počítáme otevřené půdorysy. Čísla nevyjadřují ověřenou shodu se skutečnou ulicí.

| Střed výřezu, délka a šířka | Body provozoven v domech | Ústí pěšin u stěn | Domy s výlohami dříve → nyní | Průchody dříve → nyní |
| --- | ---: | ---: | ---: | ---: |
| Háje, 14.525, 50.031 | 151 | 290 | 44 → 70 | 5 → 6 |
| Praha u O₂ areny, 14.4934, 50.1049 | 284 | 85 | 258 → 186 | 8 → 8 |
| Berlín, 13.374, 52.538 | 626 | 205 | 647 → 397 | 38 → 46 |
| Brooklyn, −73.975, 40.6745 | 1 177 | 40 | 2 924 → 977 | 1 → 1 |
| Barcelona, 2.17, 41.39 | 2 935 | 89 | 4 609 → 1 963 | 10 → 10 |

V prohlížeči jsme ověřili i výsledný vzhled po spojení dostupných podkladů. V Hájích u 14.526734, 50.030865 při azimutu 350° vede zakreslená pěšina přízemím členitého domu. Na 14.511981, 50.027076 při pohledu k jihozápadu má sportovní hala průběžné vysoké prosklení a v mapě přímo uvedenou plochou střechu. Na Union Street v Brooklynu se přidané markýzy a výlohy drží přízemí. Pozdější kontrola s [vrstvou oplocení a vchodů](planeta-arealy.md) v Hájích přiřadila k budovám i 26 přímo zakreslených vchodů. Jejich prioritu a průchod přes dvě sekce na společné hraně ověřuje `node --test tools/test_planeta_prizemi.mjs` bez připojení k internetu.
