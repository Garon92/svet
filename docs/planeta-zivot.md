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
Při chůzi rychlostí 1,42 m/s i při běhu rychlostí 3,2 m/s se krok řídí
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
V zimě si obléknou šálu a čepici. Je-li aktivní místní předpověď, jejich
oblečení se řídí také teplotou.

[Vybavení ulice](../assets/planeta/mobiliar.js) vychází z bodů online mapy.
Uvidíš třeba pítko, sloupek, lavičku, schránku, tříděný odpad či stanoviště
sdílených kol. Z mapy známe druh a místo předmětu. Natočení odvozujeme
z blízké ulice. Vzhled, barvy, počet kol ve stojanu a přístřešek na zastávce
jsou domyšlené. Pokud je příliš blízko dům či prudký svah, přístřešek vynecháme.

## Na cestě

[Simulace](../assets/planeta/zivot.js) přebírá linie cest z mapy a
[stranu jízdy](../data/jizda.json) z profilu oblasti. V Riu jezdí auta vpravo,
v Indii a Keni vlevo. Pokud strana jízdy chybí, auta a kola vynecháme. V Indii
se mezi auty objevují také motorové rikši, v Keni terénní vozy.

- Chodci využívají cesty delší než 22 metrů. U širokých ulic chodí podél okrajů.
  Na březích tří připravených výprav se procházejí i po ručně navržených trasách.
- Od osmi do sedmi večer potkáš nakupující. Brzy ráno a později odpoledne
  přibude běžců. Po osmé večer a před půl šestou ráno provoz řídne.
  Světla reagují na soumrak, mlhu i srážky. Při otáčení auta bliká
  směrovka a při zpomalení se rozsvítí brzdová světla.
- Cyklisté jezdí po cyklostezkách a vybraných ulicích. Pohyb chodidel na
  pedálech i otáčení výpletu závisí na ujeté vzdálenosti.
- Pro auta vybíráme úseky delší než 35 metrů s šířkou alespoň pět metrů,
  u vyznačených jednosměrek tři metry. Šířka je orientační. Na konci
  obousměrné ulice auto zpomalí a po půlkruhu se vrátí opačným pruhem.
  Na jednosměrce začne znovu na začátku. Z online map využíváme také typ
  cesty a dostupná omezení vstupu. Připravené výpravy obsahují méně údajů.
  Hra neřeší přednost, průjezdy křižovatkami ani vzájemné kolize.
  Na vodě, pod budovami a v prudkém svahu může provoz zmizet.
- [Autobus](../assets/planeta/zivot-linky.js) jezdí u zmapovaných zastávek,
  pokud najdeme dostatečně dlouhý a široký úsek ulice. Zabrzdí u označníku,
  otevře dveře na straně chodníku, po několika sekundách je zavře a rozjede se.
  Auta za ním na témže úseku zpomalují také. Pohyb vzniká ve hře, skutečné
  jízdní řády ani trasy linek neznáme.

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
jsou součástí herní atmosféry. Podle zvuku nelze určit výskyt druhu v místě.

## U vody

Zdroje dokládají výskyt druhu v daném regionu. Konkrétní scény na břehu jsou
výtvarná kompozice. Mimo připravené výpravy tato vrstva zvířata nevkládá.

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
devět do 125 metrů.

Příkaz `node tools/test_planeta_zivot.mjs` ověří bez sítě tři výpravy,
oba směry jízdy, neznámou stranu provozu, den a noc, moře, opakovatelnost
poloh po návratu i uvolnění zdrojů po odchodu.
Další test `node tools/test_planeta_meritko.mjs` ověřuje výšku očí a přilby,
rychlost chůze a běhu, výskok, podchody, kameru, hustotu provozu,
jednosměrky, cyklostezky a pěší náměstí bez cest.
Příkaz `node --test tools/test_planeta_zivost.mjs` kontroluje polohu chodidel,
obě strany nástupu do autobusu, brzdění, vybavení ulice, deštníky a směr zvuku.
S [lokálním serverem](vyvoj.md) a Playwrightem lze spustit
`node tools/test_planeta_zvuk.cjs` a pro WebKit `WEBKIT=1 node tools/test_planeta_zvuk.cjs`.
Test v paměti vytvoří osm zvukových scén a porovná levý a pravý kanál
před otočením a po něm. Zvuk nejde do reproduktorů.
