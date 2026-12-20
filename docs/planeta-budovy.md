# Budovy a ulice v Živé planetě

Při online přistání načítá hra půdorysy a osy ulic z [OpenFreeMap](https://openfreemap.org/) v podobě dlaždic OpenMapTiles, © [přispěvatelé OpenStreetMap](https://www.openstreetmap.org/copyright). Údaje doplňuje podle dostupnosti z vrstvy budov OpenStreetMap u Esri, mimo Evropu také z VIDA. Jedna budova může mít několik částí s vlastní výškou a střechou. Při výpadku doplňků zůstávají původní půdorysy. [Budovy Overture Maps](https://docs.overturemaps.org/guides/buildings/) lze zkusit ve vývojovém režimu `pruzkumPMTiles`. Další informace o [načítání map a jeho omezeních](planeta-online.md).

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

## Střechy, průchody a drobné stavby

Dvorům ponecháváme volný prostor od terénu až k obloze. Zvýšené části mají spodní hranu a podhled, aby se dalo projít pod nimi. U nepravidelných obrysů dělíme půdorys na trojúhelníky a zvedáme společné body uvnitř podle vzdálenosti od vnějších i dvorních okapů. Pro zobrazení, přistání a vrstvu původu používáme tutéž síť. U půdorysů nad 144 bodů ponecháme kvůli výkonu plochou střechu.

Sedla, valby, pultové střechy, mansardy, báně a věže vycházejí z tvaru uvedeného ve zdroji nebo z místního stylu. Směr spádu či orientaci hřebene hra převezme z mapy, případně je odvodí z tvaru domu. U protáhlých nepravidelných obrysů protíná síť střechy rovinou hřebene a doplní čela štítů. Na části vysokých sedlových střech ve střední Evropě přidá vikýře. U kruhového východoasijského pavilonu může několik okapů přesahovat nižší prstence. Při dosednutí na střechu proto hledáme nejvyšší průsečík v daném místě. Při uvedeném materiálu rozlišujeme plech, tašky, břidlici a ploché povlakové krytiny.

Důležitou částí rozpoznatelné siluety jsou velmi malé půdorysy. U částí Overture se zadanou výškou přijímáme i plochy od 0,22 m². Pro OpenMapTiles stejný práh platí, má-li objekt uvedenou výšku přes 5 m, zvýšenou spodní hranu nebo barvu. V testovacím výřezu Prahy měl dřík sloupu na Staroměstském náměstí na mapě jen 0,294 m². Původní mez 4 m² vyřazovala celkem šest dílů sloupu. Výřez po opravě obsahoval základnu a devět dílčích půdorysů. Části jedné konstrukce sdílejí výškový bod u celků do 19 × 19 m, u zvýšených konstrukcí a věží i u větších celků s oběma rozměry pod 102 m. V místech s vlastními mapovanými věžičkami vynecháme stylizované fiály. Sochařská výzdoba se z půdorysů určit nedá.

## Účel stavby a plné stěny

[Přiřazení účelu](../assets/planeta/ucel-map.js) využívá body zájmu ze stejných dlaždic OpenMapTiles. Ověřuje, zda bod leží uvnitř obrysu a mimo volné nádvoří. U obecných turistických cílů, pomníků a dalších snadno zaměnitelných bodů vyžaduje také shodný identifikátor. Skrytý půdorys `hide_3d` slouží jen ke spojení článků jedné stavby, například podpěr a střechy. U kostelů se posuzuje překryv věží, mezilehlých článků a lodi. Účel mateřské budovy pomáhá určit vzhled i u částí bez vlastní kategorie.

[Typ konstrukce](../assets/planeta/ucel.js) vychází také z tloušťky, výšky a umístění jednotlivých částí. Zvonice má otvory v horní části, chrámová loď může mít vitráže, sloupy a sokly zůstávají plné. Haly, garáže a technické stavby dostávají například pásy světlíků či mřížky větrání. Pro tyto prvky se ani z dálky nespouští kreslení obytných místností. Tvar štítů, množství otvorů, barva glazury a ornamenty jsou stylizace. Vykreslení tlumí krajně syté odstíny stavebních barev, původní hodnoty zůstávají v modelu.

Každou [stěnu](../assets/planeta/zdivo.js) posuzujeme samostatně. Na styku se sousední stavbou, v krátkých ústupcích a na některých bočních štítech volíme plné zdivo. Výlohy směřují do ulice. Na svahu mohou být jednotlivá okna přízemí zakrytá, zatímco zbytek řady má stále stejnou výšku. Kde chybí účel i dostatečné detaily půdorysu, může hra zvolit chybný typ.

## Kostel, loď a věže

U katedrály rozdělené na více částí může bod z mapy ležet v jediné boční lodi. Má-li bod stejný identifikátor jako skrytá obálka a leží v ní, přeneseme účel přes celý obrys. U věží pak rozhoduje skutečná poloha jednotlivých dílů, jejich překryv a uvedené spodní a horní výšky. Zvlášť zakreslená věžička nad křížením lodí dostane stříšku. U vysoké věže s krátkým polygonálním mezikružím pod vrcholem lze ve střední Evropě odhadnout členitou báň. Zlacené pásy, lucerny a tvar báně jsou výtvarná volba. Celkovou výšku dál určuje zdroj. Tuto kombinaci lze vidět na katedrále sv. Víta.

U [samostatného kostela s jedním půdorysem](../assets/planeta/zvonice.js) se naopak může ztratit celá zvonice. Hledáme jediný čtyřúhelníkový výstupek uprostřed čela protáhlé stavby, s výraznými rameny fasády na obou stranách. Výškopis ČÚZK dovoluje srovnat výšku hřebene lodi s výškami uvnitř výstupku. O věži rozhodne převýšení větší části výstupku, jediná vysoká hodnota nestačí. Když výškopis zachytí nízkou předsíň, ponecháme původní obrys. Bez výškopisu použijeme u jednoduchých středoevropských kostelů přísnější podmínky tvaru a výšku označíme jako odhad. U budov s přímým výškovým údajem či s více mapovými díly k takovému dělení nedochází.

Při rozdělení zůstane součet půdorysů i průchozí prostor kolem stavby stejný. Obě části mají vlastní střechu a výškový profil pro přistání. V kontrolním výřezu kostela Nanebevzetí Panny Marie v Čelákovicích vyšel z DMP hřeben kolem 14 m a západní věž téměř 21 m nad terénem. Hodnoty ovlivňuje rozlišení výškopisu a poloha vzorků. Odhad nemusí zachytit například nejvyšší hrot nebo kříž.

## Souvislé bytové domy

Mapa někdy dělí dům po vchodech. [Rozpoznání řad](../assets/planeta/rady-domu.js) hledá opakující se vyšší bytové sekce podobné velikosti na opačných stranách společné stěny. Navazující příčné stěny musejí mít přibližně stejný směr. U dvojice požadujeme bytové využití obou domů a alespoň šest podlaží. Samostatnou mezeru mezi budovami, podchod ani odlišný typ stavby pravidlo nepřeklene. Při nepřesné návaznosti hran proto může zůstat skutečná řada rozdělená.

Sekce sdílejí základní vzhled, orientaci krytiny, směr vchodů podle přístupových cest a rytmus lodžií. Každý vchod má dál vlastní polohu v terénu. Přímo zadané barvy, členění z fotografií, jednotlivá okna, osvětlení i kolize zůstávají samostatné. Při shodném počtu podlaží a rozptylu odhadovaných úrovní plochých střech menším než 87 cm použijeme jejich společný medián. Výškové odskoky doložené přímým údajem a rozdíly v počtu pater zůstávají. U sousedů se shodnou úrovní střechy se vynechají obě vnitřní stěny.

## Ráz čtvrti a členění oken

[Čtvrť](../assets/planeta/ctvrt.js) vyhodnocujeme nad devíti sousedními buňkami po 128 m. Sledujeme přibližnou zastavěnou plochu, podíl malých domů, výškových budov, dvorů, hal a provozoven. Nejméně šest známých tvarů střech umožní přimíchat místní podíl šikmých střech do odhadu pro další domy. Funkce budovy, známé materiály a rozměry pomáhají rozlišit například nízkou usedlost, řadový dům, obchod, prosklenou kancelář, dům s verandou a městský blok s lodžiemi. Výsledný typ je výtvarný odhad. Hra z něj neurčuje adresu, stáří stavby ani název podniku.

Při dostupnosti pouličních fotografií dostane [průčelí](../assets/planeta/pruceli.js) vybrané hodnoty z obrazové analýzy. Ze dvou souhlasných pohledů využijeme rozteč a skutečné polohy potvrzených os na příslušné stěně. Mezery, které mohly zakrýt stromy nebo auta, doplníme podle rytmu. U jediného průkazného snímku mícháme pozorování s typickou podobou domu v poměru 78 ku 22. U přenosu ze sousedních staveb má pozorování váhu 45 %. Neplatné hodnoty zahazujeme. Žádné pixely fotografií se nepřenášejí na průčelí.

Plnou stěnu nízkého domu přijímáme z fotografií jen při shodě dvou pohledů vzdálených alespoň 5 m. Každý musí pokrýt nejméně 87 % šířky hrany a mít dostatečné rozlišení i zřetelnou povrchovou kresbu. Vylučujeme silné zastínění, oblohu, vegetaci a přepaly. Zachycený rytmus oken na téže hraně má přednost. Informaci o plné zdi nepřenášíme na jiné hrany, do dvora ani na sousední domy.

Pro každou stěnu nastavujeme rozteč v metrech, podíl šířky a výšky otvoru a odstín skla. Dvě původní souřadnice UV obsahují vedle rozvržení také šest bitů pro proporce okna a index palety skel. Každý rozměr má osm pásem. Nad 54 podlažími mají kvůli přesnosti souřadnic přednost typické proporce domu. Okna a zdi zachovávají jeden sdílený materiál. Ve [skle](../assets/planeta/okna.js) se pohled posouvá podle průsečíku paprsku se stěnami virtuální místnosti. Interiéry výloh se střídají po celých stěnách. V jedné může být kavárna se stolky a svítidly, v další knihy v regálech. Nábytek, provozovny, osvětlení a odrazy jsou výtvarný odhad.

## Podrobnosti na úrovni chodce

Nejbližší výřezy přidávají ostění zapuštěná do fasády, rámy vstupů, římsy, překlady, svody, markýzy, lodžie, truhlíky a zábradlí. [Přízemí](../assets/planeta/parter.js) vybírá vchod směrem k ulici. Předzahrádku hra přidá jen při dostatečném odstupu od komunikace a volném prostoru před domem. Při kontrole vzorkuje i přítomnost vody, vydlážděných náměstí, jiných staveb a sklon terénu. Uprostřed zachovává mezeru ke dveřím. Dekorativní prvky nepřidávají kolize mimo půdorys. Šířka silnice vychází z údaje v metrech, počtu pruhů nebo typu cesty.

Dlaždice 256 × 256 m může v blízkém detailu obsahovat až 320 modulů s fyzickým ostěním, 225 vstupů, 315 úseků okapů a 12 120 trojúhelníků výzdoby. Část rozpočtu zůstává na vchody ve zbytku ulice. Dalších nejvýše 1 880 trojúhelníků mohou využít římsy, opěráky a sloupky zvláštních staveb. Vzdálená síť zachovává půdorys, střechu, rytmus oken a vzhled stěn, zatímco drobná výzdoba mizí.

Samostatnou kontrolu měřítka, dvorů, oken z fotografií, průchodů, drobných částí, husté zástavby a shody kolizí se střechami spustí `node --test tools/test_planeta_zastavba.mjs tools/test_planeta_architektura.mjs tools/test_planeta_zdivo.mjs tools/test_planeta_klenba.mjs tools/test_planeta_rady.mjs`. Testy zahrnují obě úrovně detailu, složené kostely, výpadek výškopisu, nízkou předsíň, navazující domy i úmyslně oddělené řady.
