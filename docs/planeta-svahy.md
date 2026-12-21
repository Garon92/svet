# Svahy, pobřeží a skladba porostu

Tato etapa navazuje na [profily cest a vody](planeta-profily.md) a [mapy vegetace](planeta-porost.md). Všechna rozhodnutí vycházejí z místního okolí. Souřadnice v tomto dokumentu slouží k opakování kontroly.

## Společný povrch

* Při odstraňování chyb výškopisu rozlišujeme zastavěnou plochu a samostatnou komunikaci. U městských bloků s četnými ostrými zlomy lze odfiltrovat zbytky střech. U přírodního hřebene pomáhá průběh výšky v obou směrech. Daleko od zástavby je korekce městským filtrem omezená na 2,2 m. Český DMR 5G se tohoto vyhlazování neúčastní.
* Na hlavních silnicích se při výskytu sklonu přes 25 % zkoumá i okolí podél osy. Vážená lineární regrese pomáhá tam, kde výška krátce přeskočila na skálu nebo do rokle. Chyba regrese je na přímém stoupání nulová. Podélné vyrovnání proto zachová i souvislou strmou rampu.
* Po promítnutí cesty do terénu se na stejných trojúhelnících jako při chůzi znovu změří rozdíl mezi oběma stranami vozovky. Na svazích také mezi středem a každým okrajem zvlášť. Deset střídavých průchodů vyrovná rozdíly a omezuje ostré změny sklonu podél směru jízdy. Kotvy železničního lože, vodu, mosty a schody řeší vlastní pravidla. U úzké pěšiny jsou opravy slabší. Horská trasa může dál stoupat.
* Mimo zastavěné území samotná šířka silnice nestačí k doplnění chodníků. Zůstávají doložené chodníky, značky konkrétní strany ulice, parkování a návaznost na mosty. Skutečná souběžná linie chodníku nemá druhou kopii přímo ve vozovce.
* U předmostí se kontrolují zakončení cest stejného druhu, směr a výška napojení. Překlenout lze mezeru do 3,5 m na suchu nebo 7,8 m přes vodní buňku. Příčná cesta pod mostem se k nájezdu nepřitahuje. Na navazujícím konci se zkontroluje i příčný profil chodníků.
* U pravoúhlých hřišť se započítají i vrcholy trojúhelníků těsně za čarou. Přilehlé kurty podobné výšky sdílejí plochu. Při větším rozdílu může horní kurt získat samostatnou terasu s pochozím povrchem a opěrnou zdí. Přesahy do vody, krajní výškové rozdíly, drobná a nepravidelná hřiště mají omezenou opravu nebo původní terén.

## Břehy a přístavy

Přechod z oceánu na stoupající vodní tok se rozhoduje podle třídy vody a skutečného výškového trendu. Připojení k moři tak nemusí snížit celou řeku na nulu. Nejbližší uzly ústí postupně navazují na hladinu.

Vektorová pláž, písek a skála se rozlišují už při čtení mapy. Při chybějícím označení může na holé nízké půdě u moře potvrdit písek světlý snímek. Na výškách pláže převažuje mírný sklon směrem k moři s místní změnou podle okolí. Oprava utichá do 96 m od vody. Silnice nad pláží může v jejím obrysu výšku dodatečně změnit jen o 13 cm. U strmého břehu má přednost skála, pokud ji nevylučuje vegetace, zástavba nebo jiné podklady. Geometrie útesu zůstává omezená rozlišením výškopisu.

Úzký pás neznámé půdy na nízkém zastavěném pobřeží může být součástí nábřeží. Povrch vozovky se u svislé hrany ořízne podle průsečíku s hladinou. U konce linky trajektu ve vodě hledáme související přístupovou cestu do 3 m. Když její poslední úsek skutečně dosáhne na nízkou souš a chybí již zmapované molo, může vzniknout odhadovaný nájezd do sklonu 15 %. Poloha a směr pocházejí z mapy, délka, výška a šířka jsou herní odhad. Kresba a chůze sdílejí rovnici rampy. Z výpočtu nelze vyčíst reálné provozní podmínky trajektu.

## Stromy a podrost

Teplé pobřeží se určuje pásmem, zeměpisnou šířkou, výškou nad mořem a vzdáleností od oceánu. Vyšší podíl palem se předpokládá především v suché nízké zeleni u sídel. Uvnitř souvislého lesa má větší váhu místní typ porostu. Na písku musí vyšší korunu potvrdit jemný výškový model v několika sousedních bodech. Doplňková síť zkouší úzké koruny mezi hlavními kandidáty. Používá vlastní deterministickou posloupnost pro oba stupně detailu. Konkrétní druh, přesná poloha jednotlivého kmene i proměnlivá výška bylin zůstávají odhadem.

Na volných loukách se mísí nízké a vysoké trsy s klasy. Zahrady, městské trávníky a hřiště mají odlišný režim. Podrost se sdružuje podle prostorově stálé funkce i po přesunu do vedlejšího výřezu. V pralese přibývají nižší dřeviny, širokolisté rostliny a další varianta stromu. Svislé liány jsou součástí téže geometrie jako jejich větev, se stejnou délkou a úchyty v obou detailech. Přízemní popínavé detaily v dálce řídnou, jejich vrcholy se nezvedají s příchodem hráče. Kolizi mají kmeny. Trsy a nízké keře jsou průchozí.

## Kontrola na skutečných podkladech

Kontrola z 20.–21. prosince 2026 přehrála stejné zachycené výřezy veřejných dat postupně původními a upravenými funkcemi. Vektorový podklad OpenFreeMap uvedl verzi `20261214_190122_pt`. Test zahrnuje rastr 321 × 321 uzlů s krokem 8 m, komunikace a plochy dostupné při načtení. Veřejné služby se mohou změnit nebo některou vrstvu neposkytnout. Výsledky vypovídají o geometrii herní scény. Přesnost vůči nezávislému geodetickému zaměření nebyla měřena.

Vzorky jsou na osách po 4 m do vzdálenosti 1 200 m v obou místních souřadnicích. U komunikací od šířky 4 m se srovnává absolutní rozdíl výšek mezi body 2 m vlevo a vpravo dělený čtyřmi metry. Podélně se porovnávají dva následující vzorky osy. Uveden je 95. percentil v procentech. Mosty, schody, koleje, tunely a osy ve vodě se do této tabulky nezahrnují.

| Oblast | Střed výřezu (délka, šířka) | Příčně před → po | Podélně před → po |
|---|---|---|---|
| Stelvio | 10.464, 46.533 | 50,86 → 5,01 | 19,37 → 18,80 |
| Sa Calobra | 2.817, 39.834 | 36,90 → 4,26 | 29,54 → 22,27 |
| Chapman’s Peak | 18.363, −34.082 | 37,26 → 2,68 | 58,64 → 16,72 |
| Funchal | −16.909, 32.658 | 30,17 → 14,19 | 28,04 → 25,78 |
| Monako | 7.438, 43.745 | 23,34 → 5,25 | 21,42 → 18,30 |
| San Francisco | −122.41443, 37.79296 | 5,28 → 3,10 | 15,17 → 16,10 |

Na Stelviu zůstalo výrazné stoupání i na delších úsecích. Devadesátý percentil sklonu přes 80 m vzrostl z 12,79 na 14,20 %. Sklon v roklích se naopak může zmenšit. Ani po opravě se v husté zástavbě Funchalu, na ostrých krajích serpentin a u překryvů cest nepodaří ve všech směrech najít hladký povrch na společné osmimetrové síti.

V Monaku klesl 90. percentil rozdílu nejvyššího a nejnižšího bodu na 26 obdélníkových hřištích z 10,14 m na méně než 1 cm. Vzorkuje se 9 × 9 bodů včetně rohů, případná horní terasa má vlastní výšku. V témže výřezu klesl 90. percentil sklonu na 238 vnitřních uzlech pláží z 31,88 na 10,04 %. Plocha se pro obě verze vybírá stejnou maskou se čtyřmi sousedy a sklon se měří středovou diferencí přes 16 m.

Samostatné přehrání přístavních dat našlo vyhovující nájezdy mimo jiné v Libreville, Pireu, Istanbulu a Dakaru. V Libreville (9.4247, 0.3956) leží společný konec trajektu a komunikace v místních souřadnicích přibližně (944, −603). Odhadovaná horní hrana nájezdu začíná ve výšce 0,92 m a stoupá k silnici přibližně 11 %. Pouhý vodní břeh bez linky k vytvoření rampy nestačí.

Kontrolní pohledy v prohlížeči zahrnují Phuket (98.29638, 7.89934), nízký tropický les na Borneu (117.748, 4.963), louku v Polabí (14.76979, 50.17890), australské útesy (143.10465, −38.66477), kurty u Monaka (7.44065, 43.75286) a horskou silnici (10.47181, 46.53291).

Lokální regresní sada bez sítě se spustí z kořene projektu.

```sh
node --test tools/test_planeta_svahy.mjs tools/test_planeta_krajina.mjs tools/test_planeta_profily.mjs tools/test_planeta_arealy.mjs tools/test_planeta_priroda.mjs
```
