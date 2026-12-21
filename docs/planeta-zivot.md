# Živá planeta – lidé, doprava a zvířata

[Přehled hry](planeta.md) · [Krajina a stavby](planeta-oblasti.md) · [Mapové podklady](planeta-zdroje.md)

Mapa určuje průběh cest, reliéf a polohu budov. Všechny postavy, jejich činnosti,
počet aut, jejich rychlost i umístění zvířat jsou **herní odhady**. Hra nesleduje
pohyb skutečných lidí, vozidel ani zvířat. U každého modelu je pro průzkum a
fotoúkoly k dispozici krátký popis a vysvětlení původu.

## Výška a pohyb cestovatele

Na ulici i na náměstí se místní hustota obyvatel z [GHS-POP](planeta-snimky.md)
kombinuje s hustotou domů a zastávek. Obytné čtvrti se tak liší od průmyslových
areálů i při podobném počtu cest. Jde o odhad provozu, stání a pohybu chodců.

Ve scéně odpovídá jedna jednotka jednomu metru. [Cestovatel](../assets/planeta/cestovatel.js)
měří včetně přilby zhruba 1,80 m. Výšku očí 1,59 m pro pohled z první osoby
i pro dalekohled [odvozujeme z rozměrů kostry](../assets/planeta/meritko.js).
Při chůzi rychlostí 1,42 m/s i při běhu rychlostí 8,4 m/s se krok řídí
skutečně překonanou vzdáleností. Na rovině vyskočíš do výšky přibližně 49 cm.
[Hráč](../assets/planeta/pohyb.js) vystoupí na obrubník a v podchodu ho při
vzletu zastaví strop. Kamera za postavou se před zdí přiblíží. Když zbývá
méně než 2,45 m místa, hra dočasně přepne do pohledu z očí.

[Výpočet kroku](../assets/planeta/kroky.js) nejdřív určí, kde je pata a kde
špička. Dokud je chodidlo na zemi, kotník se vůči tělu posouvá dozadu.
Ze vzdálenosti kyčle a kotníku pak vypočítáme ohyb kolene. Při běhu se
čas na jedné noze zkrátí a obě chodidla mohou být současně ve vzduchu.
Při dopadu po skoku cestovatel pokrčí kolena podle rychlosti pádu.

## Kde potkáš lidi

[Odhad ruchu](../assets/planeta/zivot-okoli.js) používá čtverce o straně
100 metrů a přihlíží i k sousedním čtvercům. Započítává plochu a výšku domů,
počet budov, délku cest, pokryv země i mapové body jako zastávky nebo stojany
na kola. Čím méně údajů máme, tím méně spolehlivě odhadneme, jak je místo
rušné. Na pěších plochách z mapy (kód 102) se lidé procházejí, fotografují
a potkávají ve skupinkách i bez zakreslených tras. U označníků čekají cestující.

[Postavy](../assets/planeta/zivot-lide.js) se rozhlížejí, mrkají, nesou
nákup či zvednou fotoaparát. Za deště někteří chodci rozevřou deštník.
V zimě si obléknou bundu, šálu a čepici. Za horka potkáš častěji lidi
v krátkých kalhotách a tričku. Oblečení ovlivňuje aktivita a počasí.
Při zapnutém místním počasí má přednost teplota z předpovědi. Jinak ji hra
[odhaduje](../assets/planeta/zivot-teplota.js) podle zeměpisné šířky,
přírodního pásu, nadmořské výšky, roční a denní doby. V tropické nížině
proto potkáš lidi s krátkými rukávy i v prosinci. Naopak na přilehlých horách
může být o několik stupňů chladněji.

Účes, tělesné proporce, odstín pleti a doplňky se mezi postavami liší.
V celé hře se používá stejná paleta odstínů. Jejich četnost se plynule
mění se zeměpisnou šířkou a na obou stranách státní hranice zůstává stejná.
Jde o výtvarnou volbu. Hra postavám nepřiřazuje národnost ani etnický
původ a nezná složení skutečného davu na ulici.

## V létě na pláži

Zkus v poledne letět podél písčitého břehu. Na [pláži](../assets/planeta/zivot-plaz.js)
si lidé rozkládají osušky, odpočívají pod slunečníkem nebo se v plavkách
procházejí podél vody. V mělčině se brodí, dál od břehu plavou kraulem.
Pro plavce se hledá souvislý úsek vody s místem i na záběr paží.
Při ochlazení, silnějším dešti, sněžení a za tmy plavci mizí.

Hra vybírá pás písku přiléhající k vodě podle označení pláže v mapě
nebo odhadu z povrchu pobřeží. Zohledňuje místní ruch, teplotu vzduchu
a přibližnou hloubku v modelu. Nezná skutečnou teplotu ani kvalitu vody,
proudění či přístupnost pro veřejnost. Zobrazené koupání nelze použít
jako doporučení, kde se koupat.

[Chodci](../assets/planeta/zivot-chodci.js) porovnávají volné místo před
sebou i po stranách. Při míjení odhadují, kam druhý člověk dojde za další
sekundu. Mohou uhnout hráči, obejít sloupek, lavičku či kmen, zpomalit
nebo se před zdí otočit. Při blízkém setkání se někteří podívají na hráče
a zamávají. U zastávek chodí lidé k označníku i od něj.

Někteří chodci [venčí psa](../assets/planeta/zivot-pes.js). Na úzké cestě
jde pes před člověkem, na volném prostranství může odbočit do strany.
Vodítko vede od obojku k ruce a při přiblížení se prověsí. Jde o společnou
procházku, pes se neobjeví bez svého člověka.

[Vybavení ulice](../assets/planeta/mobiliar.js) vychází z bodů online mapy.
Uvidíš třeba pítko, sloupek, lavičku, schránku, tříděný odpad či stanoviště
sdílených kol. Z mapy známe druh a místo předmětu. Natočení odvozujeme
z blízké ulice. Vzhled, barvy, počet kol ve stojanu a přístřešek na zastávce
jsou domyšlené. Pokud je příliš blízko dům či prudký svah, přístřešek vynecháme.

## Na cestě

[Simulace](../assets/planeta/zivot.js) přebírá linie cest z mapy a
[stranu jízdy](../data/jizda.json) z profilu oblasti. V Riu jezdí auta vpravo,
v Indii a Keni vlevo. Když v hrubé mapě chybí část pobřeží, lze pro
dopravu odhadnout stranu jízdy podle jediného státu do osmi kilometrů.
Druhý stát ve vzdálenosti do dvanácti kilometrů od středu výřezu odhad
vyloučí. U vozidla takový odhad vysvětluje volba **Poznat**.
Odhad státu neslouží pro cestovní pas ani pro volbu místních zvířat.
Pokud strana jízdy chybí, jedoucí auta a kola vynecháme.

[Modely vozů](../assets/planeta/zivot-vozy.js) mají různé rozvory,
poloměry pneumatik a tvary střech a podběhů. Krátká městská auta se častěji
objevují v úzkých rušných ulicích. Na širších cestách mimo města je větší
šance potkat pick-up. Míjejí tě i sedany, kombi, SUV, kupé, vícemístné
rodinné vozy a dodávky. Odhad podílů jednotlivých karoserií se liší
podle skupin zemí i mezi ulicemi ve stejném městě.
Hra přidává skútry častěji v teplých oblastech a v části jižní a jihovýchodní
Asie a východní Afriky i motorové rikši. Jde o výtvarný odhad podle prostředí.
Hra nemá údaje z registru vozidel ani z dopravních kamer.

- Chodci využívají hlavně cesty delší než 22 metrů. U širokých ulic chodí podél okrajů.
  Na vybraných křižovatkách hra odhaduje polohu přechodu. Pruhy na asfaltu,
  snížený obrubník a [pěší trasa](../assets/planeta/zivot-trasy.js) vycházejí
  ze stejných souřadnic. Před vstupem na přechod se chodec rozhlédne.
  Na široké pěší lávce se lidé rozptýlí po celé šířce, někteří se zastaví
  u zábradlí a vyfotí si výhled. Ruch tu ovlivňuje zástavba na obou březích.
  Na molu mají pod nohama palubu ve stejné výšce jako hráč. U delších
  mol v marínách se mohou procházet i bez zakreslené pěšiny. Na svahu a při
  překročení obruby se výška opory u blízkých lidí počítá pro každou nohu zvlášť.
  Na březích tří připravených výprav se procházejí i po ručně navržených trasách.
- Od osmi do sedmi večer potkáš nakupující. Brzy ráno a později odpoledne
  přibude běžců. Po osmé večer a před půl šestou ráno provoz řídne.
  Světla reagují na soumrak, mlhu i srážky. Při otáčení auta bliká
  směrovka a při zpomalení se rozsvítí brzdová světla.
- Cyklisté jezdí po cyklostezkách a vybraných ulicích. Rytmus šlapání
  a otáčení výpletu závisí na ujeté vzdálenosti. V zatáčce se nakloní,
  při zastavení sundají jednu nohu z pedálu. Jejich počet ve hře roste
  u stojanů a stanovišť sdílených kol. V Nizozemsku a Dánsku má hra
  navíc vyšší základní odhad využití kola.
- Pro auta vybíráme úseky delší než 35 metrů s šířkou alespoň pět metrů,
  u vyznačených jednosměrek tři metry. Šířka je orientační. V bočních
  ulicích hledáme dva uzly silniční sítě. Poslední část slepé uličky,
  vjezd k domu a průjezd parkovištěm do běžného provozu nezařazujeme.
  Na obslužných cestách je provoz řidší. Na konci simulovaného úseku
  obousměrné ulice auto zpomalí a po půlkruhu se vrátí opačným pruhem.
  Na jednosměrce začne znovu na začátku. Z online map využíváme také typ
  cesty a dostupná omezení vstupu. Připravené výpravy obsahují méně údajů.
  V okolí přechodu hra vynechá zaparkované vozy, aby na chodce bylo vidět.
  Na [mostech](../assets/planeta/mosty.js) jezdí auta po mostovce.
  Železniční mosty z pěších tras a silničního provozu vynecháváme.
  Nad vodou bez mostu, pod budovami a v prudkém svahu může provoz zmizet.
- [Autobus](../assets/planeta/zivot-linky.js) jezdí u zmapovaných zastávek,
  pokud najdeme dostatečně dlouhý a široký úsek ulice. Zabrzdí u označníku,
  otevře dveře na straně chodníku, po několika sekundách je zavře a rozjede se.
  Je-li mezi označníkem a předními dveřmi dost místa, můžeš sledovat
  nástup čekajícího cestujícího. Práh překročí každou nohou zvlášť.
  Auta za ním na témže úseku zpomalují také. Pohyb vzniká ve hře, skutečné
  jízdní řády ani trasy linek neznáme.

[Řidiči](../assets/planeta/zivot-doprava.js) blízko hráče porovnávají
rychlosti, rozestupy a místa, kde se jejich dráhy mohou protnout. Brzdí
před stojícím vozem či chodcem na přechodu a za deště zvětšují odstup.
Při křížení cest rozhoduje nejprve to, zda už někdo do křižovatky vjel,
pak význam obou ulic a strana příjezdu. Ve hře jde o zjednodušené rozhodování.
Skutečné dopravní značky, světelné fáze i místní pravidla se mohou lišit.
Na velmi složitých křižovatkách nebo při načtení nového kusu mapy se mohou
dva modely překrýt. Hra nesimuluje nehody.

Při [převzetí auta](../assets/planeta/zivot-ridic.js) hra odebere vybraný
vůz z provozu a použije stejnou karoserii a barvu v ovládaném modelu.
Při vystoupení ho vrátí na místo, kde jsi zastavil. Chodci a řidiči v okolí
berou v úvahu i jeho šířku, délku a natočení. Parkování trvá jen v načtené
scéně. Totožnost řízeného vozu se zachová i při přechodu do sousedního výřezu.

## Parkoviště

Kde je v mapě obrys parkoviště, navrhne hra [rozvržení míst](../assets/planeta/zivot-stani.js).
Přednost mají řady vedle zakreslených průjezdů. Když průjezdy chybí, určuje
směr nejdelší hrana plochy. Mezi protilehlými řadami se nechává ulička široká
přibližně šest metrů. Jedno stání zabírá 2,64 × 5,2 m. Hra kontroluje rohy,
vnitřní ostrovy a odstup od dalších řad i vozovky.

Značení a [zaparkovaná auta](../assets/planeta/zivot-parkovani.js) používají
stejný návrh. Auta se mohou lišit směrem zaparkování a drobným natočením.
Část míst necháváme prázdných. Hra vynechá auta na prudkém svahu, v budově
nebo u místa přistání. Obsazenost ani přesný počet a rozměry stání z mapy neznáme.

## Lodě v přístavu a na moři

[Rozmístění lodí](../assets/planeta/zivot-lode.js) vychází z obrysů či os mol,
marín, kotvišť a zastávek přívozu v online mapě. U mola v maríně může vzniknout
řada plachetnic, kajutových lodí a menších člunů. U jiných mol zkoušíme
podélné stání a v pracovních přístavech přibývají lodě s volnou zadní
palubou. Dlouhé molo v pracovním přístavu může pojmout i menší nákladní loď.
Někdy mapa zná jen bod. V jeho okolí hledáme prostor na vodě, menší
čluny se pak pohupují na více místech u břehu. V teplejších krajích můžeš
spatřit úzký člun se stříškou, jinde veslici se složenými vesly.

[Plavby přívozů](../assets/planeta/zivot-plavba.js) vycházejí z úseků
mapových linek. V husté síti zastávek nebo u krátkých mol se častěji
objeví menší linkové lodě. Nekopírujeme jízdní řády ani celou trasu.
Na volné hladině před obydleným pobřežím a v blízkosti přístavů se
mohou ukázat plachetnice pod plachtami, rybářské a motorové lodě.
Tyto okruhy jsou celé vymyšlené. Na samotný pustý oceán hra lodě nesází.

Kontrolujeme hloubku pod délkou a šířkou trupu, nábřeží, budovy, blízké
mosty a sousední plavidla. U vody se spádem používáme místní hladinu.
Při výběru nástrojem **Poznat** se u lodi zobrazí vysvětlení původu.
Poloha mola neříká, jestli u něj dnes opravdu kotví loď. Polohu, velikost
a druh každé lodi odhaduje hra. Počet současně zobrazených modelů omezuje
výkon zařízení. V připravených pobřežních výpravách zůstávají také ručně
rozmístěné čluny a plachetnice.

## Co uslyšíš

V nabídce **Obloha a zvuk** zapni zvuk krajiny. Zkus se otočit u pobřeží
nebo stát u silnice. Zvuk přejíždí mezi ušima a při průjezdu kolem tebe
se mění výška zvuku motoru. Při chůzi poznáš i rozdíl mezi sněhem, trávou,
pískem a dlažbou. Hra [vytváří krátké vzorky](../assets/planeta/zvuk-vlny.js)
přímo v zařízení. Nepotřebuje nahrávky lidí, mikrofon ani další stahování.

[Poslechové místo](../assets/planeta/zvuk-prostor.js) leží ve výšce očí
postavy. Zvuk tlumí vzdálenost, záda posluchače i budovy mezi ním a zdrojem.
Pro tři nejbližší motory využíváme prostorový filtr HRTF, ostatní provoz
splývá v ruch ulice. [Zvuková scéna](../assets/planeta/zvuky.js) sleduje
polohu zobrazených vozidel, jedoucích kol, lidí a zvířat. Směr šumění listí,
vln a větru odhaduje z okolního terénu a počasí. Ptačí hlasy i noční hmyz
jsou součástí herní atmosféry. Zblízka uslyšíš i kroky běžců, řetěz kola
a šum křídel vzlétajících holubů. Pozorný posluchač zaslechne také
zacinkání známky na obojku, štěbetání v zeleni nebo kachní zakvákání.
V tropickém lese se přes den ozývají
cikády, večer se přidá kvákání. Podle zvuku nelze určit výskyt druhu v místě.

## Zvířata na online mapě

Procházej se ve dne po náměstí, v parku nebo kolem řeky. V nabídce **Data**
se u blízkého zvířete objeví údaj **Zvířata poblíž** se jménem, přibližnou
vzdáleností a světovou stranou. Zkus se otočit podle kompasu a přiblížit
si výhled. Tip platí pro okamžik otevření nabídky. Hra ověří výhled přes
terén a budovy, někdy může zvíře schovat tráva, strom či kolemjdoucí.

Na novém výřezu mapy hra u ptáků nejdřív prozkoumá vhodná místa ve směru
počátečního pohledu. Při dalším otáčení kamery už stanoviště nepřesouvá.
Holubi se zvednou před blížícím se člověkem, drobní ptáci v zeleni
poskakují a přeletují v krátkých obloucích. U břehů řek a rybníků
ověřujeme celý prostor pro plavání i otáčení kachen. Na výřezu s mořem,
ústím řeky nebo nejistým pobřežím je vynecháme. U obydleného mořského
břehu nebo pláže se místo nich mohou objevit plachtící rackové.

V tropickém lese se rozhlédni i nad hlavou. Hra hledá skutečně vykreslený
vysoký kmen a na jeho volné straně vytvoří [větev](../assets/planeta/zivot-vetve.js).
Při přiblížení může pták vzlétnout a po krátkém oblouku znovu usednout.
Malpy na větvi zvedají k tlamě potravu. Aby byly ze země dobře vidět,
hra je i ptáky často ukazuje na nižších větvích.

[Výběr prostředí](../assets/planeta/zivot-zvirata.js) kombinuje stát, biom,
polohu, výšku nad mořem a místní pokryv. Používáme jen některé části
areálu každého druhu. Území Amazonie vymezujeme přibližně podle atlasu,
souřadnic a nížinného tropického lesa. Zobrazená zvířata jsou příklady,
jejich počet nevyjadřuje skutečnou hustotu populace. Pokud oblast nelze
určit nebo je pod námi jen oceán, tato vrstva zůstane prázdná.

| Kde se rozhlédnout | Co hra může přidat | Podklady pro výběr |
| --- | --- | --- |
| Nad korunami amazonských stromů | Ara arakanga s dlouhým ocasem v malém hejnu | [Výskyt ary](https://animaldiversity.org/accounts/Ara_macao/) a [způsob letu](https://animals.sandiegozoo.org/animals/macaw) |
| U země v amazonském pralese | Modří motýli rodu Morpho a za šera častěji tapír jihoamerický | [Muzejní doklad z brazilského státu Amazonas](https://mczbase.mcz.harvard.edu/guid/MCZ%3AEnt%3A212637), [výzkum motýlů rodu Morpho](https://www.nature.com/articles/s41467-021-27549-1) a [prostředí tapíra](https://animaldiversity.org/accounts/Tapirus_terrestris/) |
| Poblíž amazonského břehu | Skupina kapybar | [Animal Diversity Web o kapybarách](https://animaldiversity.org/accounts/Hydrochoerus_hydrochaeris/) |
| Na náměstí, ve volném prostoru mezi domy, na chodníku či široké lávce | Hejno holubů, které před tebou vzlétne | [Rozšíření holubů](https://animaldiversity.org/accounts/Columba_livia/) |
| Na větvích v části amazonského pralesa | Tukan a malpy | [Prostředí tukanů v San Diego Zoo](https://animals.sandiegozoo.org/animals/toucan) a [areál jedné z malp v Amazonii](https://animaldiversity.org/accounts/Cebus_apella/) |
| V deštných lesích Bornea a části Konžské pánve | Zoborožec | [Zoborožci afrických a asijských lesů](https://animals.sandiegozoo.org/animals/hornbill) |
| U vnitrozemské vody ve vybraných zemích Evropy, Japonsku, USA a Kanadě | Kachna divoká s kačerem | [Rozšíření, prostředí a vzhled](https://animaldiversity.org/accounts/Anas_platyrhynchos/) |
| Na okraji lesa ve vybraných zemích Evropy a v Japonsku | Liška obecná | [Prostředí lišky](https://animaldiversity.org/accounts/Vulpes_vulpes/) |
| Na savaně Keni a Tanzanie | Pasoucí se zebry | [African Wildlife Foundation o zebrách](https://www.awf.org/wildlife-conservation/zebra) |

V parcích, na loukách i mezi stromy můžeš narazit na drobné ptáky
bez druhového určení. Na loukách a v tropických lesích se ve dne mohou objevit i motýli
bez druhového určení. [Křídla, zobáky a další části těl](../assets/planeta/zivot-priroda.js)
vznikají přímo ve hře. U ar se ohýbají dvě části křídla a u motýlů uvidíš
odlišně zbarvený líc a rub.

## U vody

Zdroje dokládají výskyt druhu v daném regionu. Konkrétní scény na břehu jsou
výtvarná kompozice připravená zvlášť pro každou ze tří výprav.

| Výprava | Koho hledat | Podklady |
| --- | --- | --- |
| Rio de Janeiro | Racek jižní hledá na pláži potravu. | [Studie UFRRJ o potravě racků na pobřeží Ria](https://rima.ufrrj.br/jspui/handle/20.500.14407/10818) a [popis druhu na BOTANY.cz](https://botany.cz/cs/larus-dominicanus/) |
| Fort Kochi | Volavku stříbřitou poznáš podle dlouhých tmavých nohou a žlutých prstů. | [Pozorování ptáků v Kérale](https://kerala.india.birding.day/v2taxon.php?l=en&s=108) a [popis druhu na BOTANY.cz](https://botany.cz/cs/egretta-garzetta/) |
| Jezero Naivasha | Zebry stepní se pasou u břehu a hroši se brodí vodou. | Kenya Wildlife Service popisuje [hrochy u jezera](https://kws.go.ke/driven-by-curiosity-saynotobushmeat-campaign/) a uvádí [počty zeber ve výroční zprávě](https://www.kws.go.ke/sites/default/files/2019-11/KWS%20Annual%20Report%202014.pdf#page=16). |

## Vykreslení a kontrola

[Modely](../assets/planeta/zivot-modely.js) vznikají přímo
z geometrických těles. Každý typ sdílí jednu geometrii a vykresluje se přes
`InstancedMesh`. Shader otáčí klouby, kola i hlavy, liší barvy oděvů a
vzor pruhů zeber. Stejný pohyb využívají stíny. V jednom snímku se vykreslí
nejvýše 25 jedinců každého typu do vzdálenosti 188 metrů, v úsporném režimu
devět do 125 metrů. Lodě mají samostatný vzdálený model s jednodušší
geometrií. Za vhodných podmínek jsou vidět až přes kilometr daleko,
v úsporném režimu asi půl kilometru.

Příkaz `node tools/test_planeta_zivot.mjs` ověří bez sítě tři výpravy,
oba směry jízdy, neznámou stranu provozu, den a noc, moře, opakovatelnost
poloh po návratu i uvolnění zdrojů po odchodu.
Další test `node tools/test_planeta_meritko.mjs` ověřuje výšku očí a přilby,
rychlost chůze a běhu, výskok, podchody, kameru, hustotu provozu,
jednosměrky, cyklostezky a pěší náměstí bez cest.
Příkaz `node --test tools/test_planeta_zivost.mjs` kontroluje polohu chodidel,
obě strany nástupu do autobusu, brzdění, vybavení ulice, deštníky a směr zvuku.
Testy v `tools/test_planeta_provoz.mjs` ověřují také míjení hráče, otočení u zdi,
současný příjezd ze čtyř stran, přechody, nástup do autobusu, propojení tras
a mosty. Soubor `tools/test_planeta_zvirata.mjs`
kontroluje vhodnost prostředí, let ptáků, míjení kmenů a střídání dne a noci.
Ověřuje i tipy v nabídce, šířku vodní plochy, chůzi psa s vodítkem a rozdíl
mezi pěším a železničním mostem.
Další kontroly lze spustit bez sítě příkazem
`node --test tools/test_planeta_zivot_*.mjs`. Pokrývají převzetí a parkování
auta, slepé ulice, omezení vjezdu, denní i sezonní podmínky na pláži,
došlap na molo, souvislou vodu v trase lodí, mořské pobřeží, teplotu
v pralese a načítání i odebírání kmenů se zvířaty. Ověřují chování
modelu, nikoli shodu počtů lidí, zvířat a lodí se skutečností.
S [lokálním serverem](vyvoj.md) a Playwrightem lze spustit
`node tools/test_planeta_zvuk.cjs` a pro WebKit `WEBKIT=1 node tools/test_planeta_zvuk.cjs`.
Test v paměti vytvoří sedmnáct zvukových scén a porovná levý a pravý kanál
před otočením a po něm. Zvuk nejde do reproduktorů.
