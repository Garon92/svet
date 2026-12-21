# Která okna měla oporu ve více snímcích

Hra odhaduje členění konkrétní zdi ve směru hrany půdorysu. V nabídce
**Poznat** se u takové stěny objeví počet záběrů a vysvětlení, co z nich
šlo vyčíst. **Data** obsahují zdroje, autory a licence. Půdorys, výška
budovy, poloha oken a odstín zdi mají každý vlastní míru nejistoty.
Počet zjištěných řad proto nemusí odpovídat počtu podlaží.

Vstupem jsou [pouliční fotografie](planeta-snimky.md) a mapové
obrysy. Pokud je k dispozici větší rastr celého záběru, použije se jeho
skutečné rozlišení pro viditelnost, siluetu i měření otvorů. Při chybějícím
detailu zůstává k dispozici menší náhled. Stejná číselná pozorování lze připojit z [místní
dlaždice](../assets/planeta/fotodlazdice.js) při shodě půdorysu a směru
hran. V modelu ani v dlaždici nejsou snímky ani výřezy fotografií.

## Od dvou pohledů k jedné rovině

1. Po [kalibraci kamer](planeta-fotokalibrace.md) vedeme z každého
   stanoviska dva paprsky na sloupec fotografie. [Zkouška viditelnosti](../assets/planeta/foto-rovina.js)
   bere v úvahu i dvory, krátké hrany a stavby, které samy nedostanou
   odhad oken. Vodorovný paprsek končí na prvním půdorysu. Je to
   konzervativní zjednodušení, které může vyřadit i horní patro
   viditelné přes nižší sousední stavbu.
2. Ve dvojici potřebujeme různá ID, odstup alespoň 3,6 m a aspoň
   4,2 m společné délky při rozlišení nejméně 17 pixelů. Nejde-li
   přiřadit stanovisko mimo budovu, vynecháme celý pohled. Snímek
   s běžnou perspektivou i panorama včetně hrany mezi prvním a posledním
   sloupcem promítáme na tutéž mřížku v kroku 20 cm. Měří se podél
   stěny od začátku hrany a svisle od založení domu. V ulici ve svahu
   se započítá rozdíl terénu pod kamerou a u domu.
3. [Vyrovnání obou pohledů](../assets/planeta/foto-shoda.js) zkouší
   posun, měřítko a malé natočení. Normalizovaná korelace místních změn
   jasu tlumí vliv rozdílů expozice. Maska vyřazuje oblohu, výraznou
   zeleň, přepaly i nečitelná tmavá místa. U každého sloupce se znovu
   kontroluje zakrytí jinou budovou. Nenalezené vzorky se do průměrů
   nezapočítají.
4. V překryvu se hledají obdélníky s tmavším středem, světlými boky
   a rozlišitelným horním či dolním okrajem. U podrobných snímků
   se zkouší také opačný kontrast pro světlé výplně a místní úprava
   expozice pro části zdi ve stínu. Po úpravě středu a rozměrů
   se kandidát promítne zpět do obou původních rastrů. V každém z nich
   musí projít samostatnou kontrolou kontrastu. Hledáme ještě opakování
   v řadách a osách. Jediný tmavý pruh na snímku nestačí.
5. [Sloučení na stěně](../assets/planeta/fotodomy.js) dovoluje napojit
   další dvojici, když souhlasí rozteč a poloha společného otvoru.
   U neúplných řad musí alespoň dva společné otvory potvrdit stejný
   posun mezi dílčími pozorováními. Třetí a další pohledy mohou
   podpořit malý posun celé sestavy, jedné osy nebo řady.
   Pro každou zkoušenou polohu se porovnávají stejné vzorky na stejných
   snímcích. Dvě fotografie téhož místa mohou sdílet stejnou chybu GPS.

Živý výpočet rozvržení používá až 32 dvojic, nejvýše pět na stěnu,
a dohromady 286 000 buněk. Podrobný výpočet dovoluje až 96 dvojic,
deset na stěnu a celkem 960 000 buněk. Jedna dvojice zkoumá nejvýše
36 × 26 m. Delší nebo
vzdálenější průčelí tak může mít jen částečný záznam. Přijetí zdi
bez viditelných oken vyžaduje téměř celý pohled ve dvou snímcích,
známou nebo dostatečně doloženou výšku a klidný povrch s čitelným
odstínem. Zmapovaný vchod má přednost.

## Jemnější měření v původních snímcích

[Měření detailu](../assets/planeta/foto-detail.js) obrátí vyrovnání
každé dvojice. U každé kandidátní šířky se porovnává vnitřek otvoru
s levým a pravým ostěním, parapetem a nadpražím. Pro změnu rozměru
jsou potřeba dva souhlasné odhady. V ostatních případech zůstane šířka
odvozená z typického modulu stěny. Opravu jedné osy či řady zkoušíme
po deseti centimetrech do dvaceti centimetrů na obě strany.

U dveří se měří výplň i těsně nad zemí. Širší výplň může být výloha,
pokud tomu odpovídají také další znaky přízemí nebo využití stavby.
Odhad průjezdu smí upravit rozměry již ověřené mapové spojky.
Samotná fotka průchod chodcům neotevře. Pro balkon se porovnává poloha
desky a zábradlí při různém odsazení od stěny. Odsazená konstrukce musí
ve dvou pohledech lépe vysvětlit posun okrajů než římsa v rovině zdi.

Na čtyřúhelníkovém domě bez známé výšky či střechy se navíc zkoušejí
[dvě šikmé hrany štítu](../assets/planeta/fotovyska.js). Musejí se sejít
nad středem zdi. Nejméně dvě oddělené kamery musí potvrdit jak výšku
hřebene, tak rozdíl mezi ním a okapem. Výška štítu v metrech je
v `silueta.strecha`. Hrana půdorysu určuje orientaci sedla.

Na částech stěny mimo okna se porovnávají rozdíly jasu a směr drobných
změn. U stěn bez rozvržení oken může další [porovnání ploch](../assets/planeta/foto-obklad.js)
potvrdit alespoň společný odstín a strukturu. Údaj o látce povrchu je
odhad z barvy a změn jasu. Vodorovné spáry může napodobit stín římsy.
Z výslovného údaje o materiálu v mapě má hra vycházet přednostně.

## Co se předává do hry

Na domě se vedou nejvýše čtyři položky `fotosteny`. U pozorování
bez pravidelného členění zůstanou pole `osy` a `rady` prázdná.

| Údaj | Význam |
| --- | --- |
| `hrana` | Index prvního vrcholu stěny ve vnějším obrysu |
| `zdroje`, `jistota` | ID přispívajících snímků a pomocná síla dokladů v rozmezí 0 až 1. Hodnota není kalibrovaná pravděpodobnost. |
| `chyba`, `posun` | Velikost vzájemného posunu dvojice a případná další vodorovná oprava v metrech. Neurčují přesnost GPS. |
| `body3d` | Počet podporujících prostorových bodů ze stejných pohledů poblíž zdi, nejvýše sedm |
| `osy`, `roztec` | Polohy doložených sloupců a přibližná vzdálenost mezi nimi v metrech |
| `rady` | Každá řada má výšku středu `y`, velikost otvoru `vyska` v metrech, vlastní `osy`, jejich `pocet` a případně jednotlivé `sirky` v metrech |
| `kresba` | Rozsah `od`, `doK`, `vyska` v metrech, směr struktury `druh`, volitelný materiál `latka` a mřížka `n` × `m` s nejvýše 96 odchylkami `jas` od −24 do +24 |
| `prvky` | Nejvýše 16 odhadů dveří, výloh, průjezdů nebo balkonů. Střed `x` podél zdi a dolní hrana `y`, rozměry v metrech, síla dokladů `jistota` a u balkonů odsazení `hloubka` |
| `krok`, `sirka`, `vyska` | Svislá rozteč v metrech a typické podíly šířky a výšky otvoru v modulu |
| `plna`, `omitka`, `sklo`, `prizemi.odstin` | Možná souvislá zeď, odhad barev a případný odlišný pás přízemí. Odstín sám neurčuje přítomnost obchodu. |

[Model domu](../assets/planeta/ctvrt.js) dovolí odhad `fotoPatra`
pouze při věrohodném rozestupu, souladu s výškou stavby a omezeními
z mapy. Přednost má známý počet podlaží. Při souvislých řadách nad
vyšším přízemím se zohledňuje i volné místo na střechu. U kulturního
sálu bez známé výšky může [samostatná zkouška římsy](../assets/planeta/foto-rimsa.js)
odhadnout horní okraj podle společného zlomu jasu a barvy nad širokými
okny. Vyžaduje shodu nejméně tří snímků. Výsledek `silueta.rimsa`
má vlastní zdroje, jistotu a průměrnou odchylku výšek od mediánu
v metrech. Zřetelný vyšší pás skla na stejných osách může získat
příznak `nadsvetlik`. Samostatné další podlaží z něj neodvozujeme.

[Geometrie průčelí](../assets/planeta/pruceli.js) používá stejné
osy i svislé hranice oken v obou úrovních detailu. U obytných budov hra
ve zbylých mezerách doplní další pole v odhadovaném rytmu. U sálu
vykreslí pouze doložené skupiny otvorů. [Materiál](../assets/planeta/fasada.js)
omezí nahodilé okenice, oblouky a dekorativní prvky na měřených stěnách.
Barvu skla přibližuje paleta. Rámy, osvětlení, římsy, interiér a ostatní
detaily zůstávají výtvarnou interpretací.

`profil.snimky.fotodomy` uvádí počet domů, stěn, os, řad, plných stěn,
odhadů podlaží, odlišných přízemí a odstínů omítky, průměrnou sílu
dokladů a počet různých snímků. Počet dvojic osa–řada uvádí `pole`.
Samostatně se počítají `textury`, `dvere`, `vylohy`, `prujezdy`,
`balkony` a `strechy`. Souhrn vzniká před výběrem modelů do
scény. Počet skutečně viditelných oken závisí i na účelu stavby, vchodech,
vzdálenosti, zakrytí a terénu.

## Kontrola a omezení

`node --test tools/test_planeta_fotodomy.mjs tools/test_planeta_fotodetail.mjs` ověří metrickou scénu
se známými otvory, záměrnou chybou polohy, panoramatem přes šev, svahem,
zakrytím garáží, zelení i slepou stěnou. Kontroluje i to, že blízká
a vzdálená síť skutečně obsahuje upravené vrcholy a barvy. Podrobná
zkouška zahrnuje 24 kamer, rozdílné šířky oken, dveře, výlohu, balkon,
průjezd, výšku štítu i odmítnutí poškozených údajů. Jde o připravenou
scénu se známými rozměry, která neříká, jak často se prvek podaří
nalézt na běžných pouličních záběrech.

## Podrobné snímky na vývojové sadě

Tabulka vychází z původních 13 vývojových míst a 87 dostupných vstupních
snímků. Pro každé místo jsme ponechali první záběr stranou. Zkouška s
omezením na 1 024 pixelů představuje levnější výpočet. Podrobná zkouška
použila větší rozlišení podle dostupnosti až do šířky 2 048 pixelů.
Počet záběrů zůstal stejný. Tyto série patřily k vývoji, výsledky nelze
považovat za slepou kontrolu.

| Zkouška | Místa se stěnou | Domy | Stěny | Otvory | Ověřitelné otvory | Srovnatelné otvory | Kontrast původní osy | Kontrast nové osy |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Do 1 024 px | 6 | 17 | 19 | 39 | 27 | 10 | −1,47 | −8,84 |
| Do 2 048 px | 8 | 30 | 33 | 55 | 34 | 17 | +2,55 | −1,09 |

Ověřitelný otvor má na vynechaném snímku čitelný střed a oba boky.
U srovnatelného otvoru jde změřit také původní nejbližší osu. Kladné
číslo značí tmavší střed. U podrobné zkoušky pocházelo všech 17
srovnatelných otvorů z jediného vynechaného záběru. V obou řádcích se
průměrný kontrast na srovnatelných osách zhoršil. Samotné vyšší pokrytí
proto nedokazuje přesnější rozmístění oken. Odhady vstupů, výloh,
průjezdů, balkonů a sedlových střech zatím na těchto podrobných
záběrech neprošly všemi podmínkami. Vykreslení takových detailů dál
často vychází z mapy a obecných pravidel.

Reprodukce používá `PLANETA_FOTO` se zmrazenými vstupy a Python s Pillow.
První dva příkazy vynechávají výchozí záběr série. Třetí postupně
vynechává každý z ostatních snímků a výchozí záběr vůbec neotevírá.
Při této křížové zkoušce vyšlo v 87 opakováních 143 ověřitelných
otvorů a 93 srovnatelných. Průměrný kontrast na srovnatelných osách
vzrostl z −0,69 na +2,16. Srovnání šlo provést ve dvou lokalitách
a opakovaně zahrnuje tytéž stěny.

```sh
set -- brest saone lyon2 bruss cayenne morava brno2 taipei guade lyon tahiti benatky praha
PLANETA_HD=1 node tools/mereni_planeta_serie.mjs "$@"
PLANETA_HLOUBKA=1 node tools/mereni_planeta_serie.mjs "$@"
PLANETA_HLOUBKA=1 node tools/mereni_planeta_fotodomy.mjs --krizem "$@"
```

## Výsledky starší verze nad náhledy

Ve 13 vývojových sériích z [místní přípravy snímků](../tools/planeta_pary.mjs)
jsme první záběr každé série vynechali z výpočtu. U celkem 12 stěn
ve čtyřech sériích se uplatnila alespoň barva. V devíti dalších sériích
nestačily podklady ani na tento druh shody. Na pěti stěnách vyšlo
18 vodorovně rozmístěných os, 13 řad a 36 dvojic osa–řada. Na vývojovém
záběru z Lyonu pomohl odhad římsy u sálu snížit výšku odvozenou
z okolních domů z 16 m na 7,8 m. Čtyři snímky měly od mediánu
průměrnou odchylku 0,3 m. Skutečná výška nebyla geodeticky ověřena.

Ve vynechaných pohledech bylo možné znovu proměřit střed a oba boky
u 13 otvorů. Střed byl v průměru o 12,1 jednotky jasu tmavší než
okolí na škále 0 až 255. Jde o kontrolu kontrastu, který může vzniknout
i ve stínu nebo při odrazu. Hra může zaměnit či minout okna, zvlášť
za korunami, na lesklém skle nebo při nepřesné poloze kamery.

Další kontrola postupně vynechá každý ze vstupních snímků, pokaždé
znovu provede kalibraci a odhad, poté změří kontrast na vynechaném
snímku. Nepotřebuje síť ani další prohlížeč. V `PLANETA_FOTO` musí být
odpovídající složky `vstupy` a `mapy`.

```sh
node tools/mereni_planeta_fotodomy.mjs --krizem \
  brest saone lyon2 bruss cayenne morava brno2 taipei guade lyon tahiti benatky praha
```

V 87 opakováních šlo zkontrolovat 80 otvorů. U 48 z nich lze ve stejné
výšce porovnat nejbližší dřívější osu. Průměrný rozdíl jasu mezi boky
a středem na těchto 48 místech vyšel u původního rozvržení −0,53
a u nového −1,19. Měření tedy **neprokazuje obecně přesnější polohu
oken**. Tytéž stěny se opakují a většina míst nemá ověřitelné společné
záběry. Výsledek ovlivňuje i převzorkování snímků. Smyslem kontroly je
zachytit i zhoršení a doložit meze použití při dalším vývoji.
