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

Na svahu se kamera nad zem za hráčem zvedne, dokud má postava v obraze hlavu
a ramena. Při chůzi z kopce tak zůstane vidět i na svahu kolem čtyřiceti stupňů.
Na sedmi skutečných hradních kopcích klesl podíl nechtěného pohledu z očí
ze 7,9 na 1,9 % času a kamera sebou neškube víc než dřív.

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

[Rodiny a skupinky návštěvníků](../assets/planeta/zivot-setkani.js) mají
společnou trasu. Na široké pěší cestě mohou jít vedle sebe, v úzkém místě
se zařadí za sebe. Dítě má vlastní proporce, batůžek a kratší krok.
Objeví se jen s dospělým a na volném místě. Když pro druhého člověka
nenajdeme bezpečný pokračující průchod, může doprovod ze záběru zmizet.

U domu se zakreslenou provozovnou hledáme průčelí obrácené k chodníku
nebo pěší ploše. Pokud mapa zná i vchod, má při výběru přednost. Během
dne tu může kolemjdoucí zpomalit, otočit se k výloze a vrátit se k ulici.
Poloha výlohy, otevírací doba a zákazníci jsou odhad.

[Postavy](../assets/planeta/zivot-lide.js) se rozhlížejí, mrkají, nesou
nákup či zvednou fotoaparát. Zápěstí se může natočit jinak než loket.
Prsty se ohnou kolem ucha tašky nebo telefonu. U cestujících se zavazadlem
se kolečka kufru drží při chůzi u země. Za deště někteří chodci rozevřou deštník.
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
rodinné vozy a dodávky. Potkáš i drobný městský minivůz, minibus se třemi
řadami oken, starší sedan s kulatými světly a fastback se splývavou zádí.
Odhad podílů jednotlivých karoserií se liší
podle skupin zemí i mezi ulicemi ve stejném městě.
Hra přidává skútry častěji v teplých oblastech a v části jižní a jihovýchodní
Asie a východní Afriky i motorové rikši. Jde o výtvarný odhad podle prostředí.
Barvy, tvary tabulek a stylizované znaky slouží jen k odlišení vozů.
Konkrétní auta v ulici ani registrační značky hra nezjišťuje.

### Co víme o stáří a pohonu

Zdrojem souhrnných podílů za rok 2024 je Eurostat. Hra využívá
[osobní auta podle stáří](https://doi.org/10.2908/road_eqs_carage)
a [osobní auta podle druhu pohonu](https://doi.org/10.2908/road_eqs_carpda)
pro země EU a ESVO. [Podmínky dalšího využití](https://ec.europa.eu/eurostat/help/copyright-notice)
dovolují přepočet s uvedením zdroje. Za úpravy ani herní model Eurostat neodpovídá.

[Přepočet](../tools/planeta_vozy_eurostat.mjs) ukládá [malou tabulku](../assets/planeta/zivot-flotila.js)
podílů v desetitisícinách. Stáří do 2, 5 a 10 let lze určit u 26 z 31 zemí.
U Česka a Itálie rozdělujeme poslední společné pásmo 10 let a více už
odhadem. U zbylých zemí s věkovými daty známe i samostatné pásmo nad 20 let.
Zařadíme pouze tabulky, ve kterých se součet pásem liší od celkového počtu
o méně než půl procenta. Podíl čistě elektrických vozů je k dispozici
pro všech 31 zemí, podíl nafty včetně hybridů pro 29 zemí.

Stáří uvnitř pásma a jeho souvislost s typem motoru či karoserií hra odhaduje.
Elektromobily vybírá mezi mladšími vozy, ostatní pohony mimo naftu
zjednodušuje na benzin. Dodávky a speciální vozy mají samostatný herní
odhad. Chybějící údaje, místa mimo pokrytí i místa bez jistého státu
používají náhradní odhad. **Poznat** u osobního auta prozradí, které
podklady jsou pro jeho oblast k dispozici. Vozový park celého státu může
mít jiné složení než provoz na jedné ulici.

Pro obnovení podkladů stačí v kořeni projektu spustit
`node tools/planeta_vozy_eurostat.mjs > /tmp/vozy.js` a porovnat výstup
s uloženou tabulkou. Hra sama Eurostat při hraní nekontaktuje.

### Pohyb v ulicích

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
  směrovka a při zpomalení se rozsvítí brzdová světla. Za tmy vidíš
  na vozovce před blízkými vozy i krátké světelné kužely.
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
  Pokud u zadních dveří pokračuje volný chodník, může tam jiný cestující
  vystoupit a pokračovat po něm pěšky. V oknech lze zahlédnout siluety
  cestujících, které hra dopočítává podle směru pohledu.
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
vůz z provozu a použije stejnou karoserii, barvu, věk a pohon v ovládaném modelu.
[Přístroje v kabině](../assets/planeta/kabina.js) ukazují rychlost a převod
ze simulace. Otáčkoměr má rozdílnou stupnici podle motoru.
Při vystoupení ho vrátí na místo, kde jsi zastavil. Chodci a řidiči v okolí
berou v úvahu i jeho šířku, délku a natočení. Parkování trvá jen v načtené
scéně. Totožnost řízeného vozu se zachová i při přechodu do sousedního výřezu.

## Parkoviště

Kde je v mapě obrys parkoviště, navrhne hra [rozvržení míst](../assets/planeta/zivot-stani.js).
Přednost mají řady vedle zakreslených průjezdů. Když průjezdy chybí, určuje
směr nejdelší hrana plochy. Mezi protilehlými řadami se nechává ulička široká
přibližně šest metrů. Jedno stání zabírá 2,64 × 5,2 m. Hra kontroluje rohy,
vnitřní ostrovy a odstup od dalších řad i vozovky.
Na úzkém pásu těsně podél silnice mohou auta stát kolmo nebo podélně
a zajíždět přímo z vozovky. Souběžný chodník z mapy ponechá hře prostor
pro stání u obrubníku. Tam, kde auta stojí v ulici, se cyklisté i řidiči
drží ve zbývající části vozovky.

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

Zvuk se spouští při prvním pohybu, skoku či nástupu do auta. Tlačítko
reproduktoru a klávesa **Z** zvuk přepínají. Hlasitost hry nastavíš pod
hodinami v nabídce **Obloha a zvuk**. Vypnutí i hlasitost se pamatují
v daném prohlížeči, pokud dovoluje místní ukládání. Zkus se otočit u pobřeží
nebo stát u silnice. Zvuk přejíždí mezi ušima a při průjezdu kolem tebe
se mění výška zvuku motoru. Při chůzi poznáš i rozdíl mezi sněhem, trávou,
pískem a dlažbou. Hra [vytváří krátké vzorky](../assets/planeta/zvuk-vlny.js)
přímo v zařízení. Nepotřebuje nahrávky lidí, mikrofon ani další stahování.

Při jízdě je motor vlastního vozu uprostřed. [Pohon](../assets/planeta/pohon.js)
odvozuje otáčky z obvodu kola, rychlosti a převodu. Přeřazení na okamžik
utlumí tah. Vznětový motor má výraznější pulzy, elektrický při zastavení
utichá. Hlasitost pneumatik se mění s rychlostí, štěrkem a deštěm. Při
brzdění, nástupu a výstupu jsou slyšet krátké mechanické ruchy. Zvuky jsou
syntetické a neodpovídají žádné konkrétní značce auta.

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

## Skutečná auta a postavy

Po přistání stojí v ulici nejdřív kreslené tvary, takže start výpravy na nic
dalšího nečeká. Až je krajina kolem vykreslená, počká hra ještě 1,2 sekundy
a [stáhne](../assets/planeta/zivot-nahrada.js) balík [aut](../data/planeta/vozy.bin),
po něm balík [postav](../data/planeta/lide.bin). Po kompresi gzip mají
1,4 a 1,0 MB. Tvary se připravují po kouscích mezi snímky a programy pro
grafiku se překládají mimo ně. Potom hra mezi dvěma snímky vymění všechna
auta, později všechny lidi. Poloha, trasa, barva, řízení i denní program
zůstanou stejné. V sousedním výřezu téže výpravy jsou už modely připravené.

Kreslené tvary zůstanou v úsporném režimu, při zapnutém šetření dat a také
tehdy, když se soubor nepodaří stáhnout nebo přečíst. Hra běží dál.
Autobus, skútr, rikša, kolo, pes, kočárek a lidé u vody jsou kreslení vždy.

[Auta](../assets/planeta/zivot-vozy-modely.js) mají 20 tvarů pro 13 druhů
karoserie. O tvaru rozhoduje druh, stáří a náhodné číslo vozu, a proto stejné
auto vypadá stejně v provozu, na parkovišti i pod řidičem. Rozměry a poloměr kol
určuje dál tabulka v [zivot-vozy.js](../assets/planeta/zivot-vozy.js). Zblízka má
auto 5 600 až 7 400 trojúhelníků, dál než 51 metrů asi 1 200. Textury balík
neobsahuje. Každý vrchol nese druh povrchu, například lak, sklo, chrom
nebo světlo, a shader k němu dopočítá odraz oblohy, siluety za sklem,
disky a svítilny. Značky výrobců a nápisy odstranil převod. Tabulky kreslí hra
a rozlišuje na nich jen formát podle země.

[Postavy](../assets/planeta/zivot-lide-modely.js) vycházejí z 15 modelů lidí.
Oblečení hra přebarvuje a odstíny pleti bere ze stejné palety jako dřív.
Děti jsou zmenšené modely dospělých s větší hlavou. V zimě přibude čepice,
turisté nosí batoh. [Kostra](../assets/planeta/zivot-kostra.js) s 28 klouby přehrává
zachycenou chůzi, běh, stání, hovor a psaní na telefonu. Délka kroku odpovídá
rychlosti, noha dosedá na skutečnou výšku chodníku nebo schodu
a během opory neklouže. Pózy počítá procesor a předává je shaderu v textuře.
Najednou se do ní vejde 176 postav, na dotykových zařízeních 72.
V davu mají přednost nejbližší lidé i s dětmi a kamarády, se kterými jdou.
Zblízka má postava 3 600 až 4 400 trojúhelníků, dál než 34 metrů asi 650.

### Jak vznikly balíky

Převod běží předem na počítači, ve hře ani na webu žádný není.
[Převodník aut](../tools/build_planeta_vozy.py) ze zdrojového modelu odstraní interiér,
kola, značky a neviditelné plochy, doplní chybějící skla, rozdělí povrch do tříd
a zjednoduší síť na dvě úrovně. [Převodník postav](../tools/build_planeta_lide.py)
sjednotí kostru, vybere části oděvu pro přebarvení, složí obličej a látky
do jednoho atlasu a z pohybů vystřihne opakovatelné smyčky.
Společné kroky obsahuje [planeta_sit.py](../tools/planeta_sit.py).

```sh
python tools/build_planeta_vozy.py <složka s modely> --mezi <složka na mezivýsledky>
python tools/build_planeta_lide.py <složka zdrojů> --mezi <složka na mezivýsledky>
```

Vstupem jsou modely, kterým už předchozí krok mimo tento repozitář určil třídu
materiálu a společnou kostru. Popis vstupu je na začátku obou skriptů. Skripty potřebují
numpy, scipy, OpenCV a meshoptimizer, auta ještě scikit-image. Balík začíná značkou `ZPB1`, délkou hlavičky
a hlavičkou JSON. Za ní následuje jediný blok dat, ve kterém hlavička určuje začátek
a délku každého proudu. Polohy jsou uložené jako rozdíly po bajtech, takže je
gzip dobře stlačí. Čte je [zivot-balik.js](../assets/planeta/zivot-balik.js).

`node --test tools/test_planeta_auta_modely.mjs tools/test_planeta_lide_modely.mjs`
kontroluje bez sítě velikost balíků, rozměry, kola a světla každého tvaru,
délky kostí, dosednutí a skluz chodidel, výměnu ve scéně i návrat ke kresleným
tvarům, když soubor chybí.

### Autoři modelů a pohybů

Všechny modely aut a postav jsou ze Sketchfabu a mají licenci
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Upravili jsme je: mají méně
trojúhelníků, jednotné materiály a žádné značky ani nápisy. Pick-up a minibus
jsme odvodili z terénního vozu a z dodávky. Autoři modelů hru nepodporují
ani neschvalují.

| Tvar v balíku | Původní model | Autor |
| --- | --- | --- |
| `male_a` | [Skoda Fabia II, PBR](https://sketchfab.com/3d-models/d4ac03f054b04160945c13ac75cefa5d) | ziomek.jakub |
| `male_b` | [(FREE) 1995 Fiat Punto GT](https://sketchfab.com/3d-models/48db6facb4b64e99b60f36b8c01185e1) | Karol Miklas |
| `male_c` | [Skoda Felicia (1998 Facelift)](https://sketchfab.com/3d-models/346c9d3fcbaf4e84a8b443041239b3ad) | SimonStrikesBack |
| `sedan_a`, `kombi_b` | [Skoda Octavia RS](https://sketchfab.com/3d-models/852ea89f86e647998b11b7eb9cac6f8a) | vershinin.nvkz |
| `sedan_b` | [skoda](https://sketchfab.com/3d-models/1dbb40ecd2334a0f8e93569385cb41c5) | PAndras |
| `sedan_c` | [Renault Logan 2015 FBX (FREE TO USE)](https://sketchfab.com/3d-models/20235fc4ceb2442ebad4f60de961e4f4) | itsvipergfx |
| `kombi_a` | [Volkswagen Passat Variant R- Line2016](https://sketchfab.com/3d-models/f946c79a2e534137a5ffd30aa0173566) | ANDREO12 |
| `suv_a` | [Skoda Kamiq GT 2020](https://sketchfab.com/3d-models/c45d77b41a814ab98a361a6f3fa855fb) | RADMATTER12 |
| `suv_b` | [2015 Hyundai Tucson](https://sketchfab.com/3d-models/7674a3bd168a451daf73fc0a33d39589) | razor24 |
| `suv_c` | [Mazda CX-5](https://sketchfab.com/3d-models/0ca0354c7b2a41bbb84c835ff046e8e5) | tnnv |
| `suv_d` | [VW Tiguan 2021](https://sketchfab.com/3d-models/0a11d748fd8f4b3f9bc879aed8d6d208) | Hyap |
| `mpv_a` | [Citroen PICASSO 3D model](https://sketchfab.com/3d-models/2fbf653e4e6c438b95a290928137cf9d) | ziedarchi |
| `kupe_a` | [BMW Serie 1 2010](https://sketchfab.com/3d-models/757bc6c49d894ece85a6950c0a7fbb67) | Max (Max-5532) |
| `fastback_a` | [Mazda 3 Hatchback vector](https://sketchfab.com/3d-models/4a169a5dec9f4407a47aa9b74f6bf5e4) | Antonis_zks |
| `terenni_a`, `pickup_a` | [2011 Dacia (Renault) Duster](https://sketchfab.com/3d-models/30bc2e09de66426bb67be72c95fa2476) | razor24 |
| `dodavka_a`, `minibus_a` | [2014 Fiat Ducato](https://sketchfab.com/3d-models/8a651ad182414bb0a8b6c6d8d5bd7c01) | razor24 |
| `dodavka_b` | [Mercedes Benz Sprinter 2006](https://sketchfab.com/3d-models/f69de1315bb049c8946d57f6006acd73) | Max (Max-5532) |

Všech 15 postav vytvořil [Egunoff](https://sketchfab.com/egunoff):
[daniel](https://sketchfab.com/3d-models/c18e83daa9e847178697c60b01f1e6c0),
[gordon](https://sketchfab.com/3d-models/38d97e79ef674f55834c7ceef70812a9),
[daren](https://sketchfab.com/3d-models/682af9b4e83b4bcbba145b2596ba2abe),
[arthur](https://sketchfab.com/3d-models/5efe768880ad49d2845a74a826c74a2f),
[andrew](https://sketchfab.com/3d-models/3aaaf5c42dae43a1bd1ca447964f65b8),
[nasier](https://sketchfab.com/3d-models/fa435c444771472d97a8bdbd3db6f545),
[jamal](https://sketchfab.com/3d-models/a169a23fa24f4df39daace6c55b24194),
[duke](https://sketchfab.com/3d-models/12ecadfe0f154fe8b7e9107cb186408a),
[jessica](https://sketchfab.com/3d-models/9a567132f9524cc7ad9d4f71b770f892),
[kelly](https://sketchfab.com/3d-models/b8b2c15ba88f40958c31711b3615166f),
[veronika](https://sketchfab.com/3d-models/93375bff36fe43958668f2d2333818a2),
[marie](https://sketchfab.com/3d-models/6210c4688a8048858a8655e5f9ab0b98),
[mrsfirst](https://sketchfab.com/3d-models/625592f5ffc9470391ce30bbc24c70db),
[clare](https://sketchfab.com/3d-models/dd7967c3cc5d44029081347d6912500e)
a [nora](https://sketchfab.com/3d-models/2e1d91ec24d14fb0938b4f44fdca20d8).

| Pohyby v balíku | Zdroj | Licence |
| --- | --- | --- |
| `chuze`, `chuze_z`, `beh`, `beh_z`, `rozhled`, `mluvi_z` | [ACCAD Open Motion Project](https://accad.osu.edu/), The Ohio State University | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| `stani`, `kapsy`, `mobil`, `zalozene`, `ruce_vzadu`, `chuze_kapsy`, `chuze_mobil`, `chuze_vzadu` | [100STYLE](https://zenodo.org/records/8127870), Mason, Starke a Komura (2022) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |

Pohyby jsme převedli na společnou kostru a zkrátili na opakovatelné smyčky.

## Vykreslení a kontrola

Kreslené [modely](../assets/planeta/zivot-modely.js) vznikají přímo
z geometrických těles. Každý typ sdílí jednu geometrii a vykresluje se přes
`InstancedMesh`. Shader otáčí klouby, kola i hlavy, liší barvy oděvů a
vzor pruhů zeber. Stejný pohyb využívají stíny. V jednom snímku se vykreslí
nejvýše 25 jedinců každého typu do vzdálenosti 188 metrů, v úsporném režimu
devět do 125 metrů. Kdo je dál než 46 metrů a mimo záběr, nedostane v tom
snímku pózu ani stín. Lidé a auta daleko za dohledem spí, dokud by se k nim
hráč nemohl přiblížit. V New Yorku tím medián jejich výpočtu na jednom Macu
klesl z 5,8 na 2,7 milisekundy na snímek. Vzdálené postavy a osobní auta mají jednodušší síť
se stejnou polohou, klouby, rozvorem a odstíny. Přechod mezi oběma
úrovněmi je u lidí kolem 34 metrů a u aut kolem 51 metrů. Úsporný režim
je přepíná už kolem 18 a 28 metrů. Vodítko psa zůstává u podrobné ruky
jeho majitele. Lodě mají samostatný vzdálený model s jednodušší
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

`node --test tools/test_planeta_zivot_mix.mjs` ověřuje také pohon a stáří
ve všech 31 zemích tabulky, dva druhy stání u vozovky, skupiny, výlohy,
kufry, výstup z autobusu, osvětlení a přepínání detailu.
`node tools/mereni_planeta_zivot.mjs` vypíše do JSONL pro různé oblasti
vždy 30 000 vzorků na třech stejných profilech ulic. Porovnává zvlášť
výběr dopravního prostředku a vlastnosti osobních aut. Jde o kontrolu
vlivu prostředí při stejných vstupních podmínkách.

S argumenty `node tools/mereni_planeta_zivot.mjs mesto1.json mesto2.json`
se místo toho přehraje základní zpráva workeru každého výřezu. Předává se
objekt `data`, v němž jsou typovaná pole uložena jako běžná pole JSON.
Měří se jediný snímek v čase 1 s ve 14.30 herního času u místa přistání.
Počítají se i objekty za zády hráče. Výstup uvádí počet trojúhelníků
všech aktivních instancí lidí a vozidel a vedle něj počet pro tytéž
objekty v plném detailu. Obě měření běží bez sítě.

S [lokálním serverem](vyvoj.md) a Playwrightem lze spustit
`node tools/test_planeta_zvuk.cjs` a pro WebKit `WEBKIT=1 node tools/test_planeta_zvuk.cjs`.
Test v paměti vytvoří 21 zvukových scén a porovná levý a pravý kanál
před otočením a po něm. Zvuk nejde do reproduktorů.
