# Zeleň z více pohledů

Strom na mapě nemusí mít v ulici viditelný kmen a zelená plocha na fotce může být trávník před domem. Hra proto porovnává několik různých stanovišť se stejnou částí mapy. Při jediném snímku, dvou kopiích stejné fotky nebo příliš malém posunu fotoaparátu do výsadby nezasáhne. Nepotřebuje natrénovaný model. Používá již stažené fotografie Panoramaxu, terén, půdorysy, cesty a podle dostupnosti [výšky porostu](planeta-porost.md).

## Od pixelů ke koruně

1. Po [kalibraci kamer](planeta-fotokalibrace.md) vytvoří [foto-listi.js](../assets/planeta/foto-listi.js) z náhledu 512 × 320 poloviční masky listí, oblohy a drobných tmavých větví. Detektor rozlišuje svislé a vodorovné změny jasu, vynechá neplatné okraje a přes šev panoramatu spojí obrys. V perspektivním snímku počítá hloubku podél osy objektivu. V panoramatu používá vodorovnou vzdálenost.
2. [fotovegetace.js](../assets/planeta/fotovegetace.js) protne paprsky ke kmenům či osám korun. Stanoviště musí být od sebe alespoň 3 m, hledaná koruna nanejvýš 42 m od obou kamer. Téměř rovnoběžné směry odmítne. Pro každý směr uchovává největší sklon k terénu a střechám před cílem. Za vysokou zdí tak nepočítá s viditelností keřů.
3. Krajní paprsky se koruny dotýkají. Z horního a dolního úhlu vychází střed a svislý poloměr. Jsou-li vidět oba boční okraje, vodorovný poloměr je přibližně vzdálenost krát sinus poloviční úhlové šířky. Paprsky z druhého pohledu musí dávat slučitelné výšky. Výsledek se znovu promítne i s šířkou do snímků. Několik pohledů na prázdnou plochu umí vyvrátit zdánlivý průsečík dvou různých stromů.
4. Výška z mapy a spárované zelené body ze stereoskopie jsou další oporou. Bez výškového podkladu nestačí drobné tmavé obrysy. Alespoň dvakrát žádáme zřetelné listí nebo větve s prosvítající oblohou. Souběžně se zkouší body dvoumetrové sítě. Shoda obrysů s výškou z mapy v síti je vždy odhad.
5. U keřů hledáme průběh zeleně mezi patou na zemi a vrcholem do 3,25 m. Z aspoň tří souvislých vzorků podobné výšky na přímce lze odvodit živý plot. Každý vzorek vyžaduje několik pohledů. Hra zamítne celý plot, pokud by jeho část zablokovala ulici nebo vedla skrz dům.

Když mezi 0,8 a 8,8 m nad terénem v dostatečně širokém pruhu opakovaně vidíme část oblohy bez zeleně, větví a překážek, nepřidáme do dané buňky náhodný strom. Potřebujeme dva pohledy z různých směrů, při výšce koruny v mapě alespoň 3 m dokonce tři. Tmavá či nevyfocená plocha tento důkaz neposkytuje.

## Zpřesnění v prostoru

[foto-objem.js](../assets/planeta/foto-objem.js) zkouší nad stejným místem několik výškových hladin. V souvislém porostu, kde chybí obrys jednotlivého stromu, vyžaduje místní vrchol v rastru výšek a listí nejméně ze dvou různých směrů. Pomocnou vahou je zelenost ortofota nebo družicového snímku. U keře navíc kontroluje, zda je nad ním mezera a zda se liší od země v popředí. Pokud je zelená i zem, hledá rozdíl v jemnosti textury. Podrost může podpořit samostatné měření nízkého patra nebo prostorový bod z alespoň tří fotografií. Tři dostatečně široké pohledy na volnou oblohu v očekávané výšce koruny omezí náhodnou výsadbu i tam, kde je pata stromu skrytá.

U každé samostatné koruny postupujeme po několika krocích.

1. Pod listím měříme úzké svislé hrany kontrastu. Osa podle jednoho snímku určuje jen směr. Pokud se shodují aspoň dvě různá stanoviště, protneme jejich přímky váženou metodou nejmenších čtverců. Při velkém rozptylu návrh zahodíme. Přijatou změnu polohy ještě musí umožnit terén, zástavba a okolní kmeny.
2. Horní a dolní tečnu elipsoidu promítneme do fotografie. V sedmi vodorovných pásech obrysu spočteme shodu s listím a větvemi i rozpor s otevřenou oblohou. Okrajové pixely přispívají přesně podle překryté plochy. Měníme poloměr, nasazení koruny, výšku a u odhadů i střed. Změny omezují původní měření a zelené body ze stereoskopie, které by změnou vyšly mimo korunu. Přijmeme jen vyšší skóre při zachování či zlepšení původní shody. Pro optimalizaci se použijí pouze vstupní pohledy.
3. V místních souřadnicích elipsoidu vznikne síť 4 × 4 × 4 buněk. V podrobném režimu `data.podrobneFoto` má 6 × 6 × 6 buněk. Každou spornou či okrajovou buňku rozdělíme na osm menších. Jednu svislici stačí promítnout do každého snímku jednou, v ní už se mění jen výška. Po vyřazení zákrytů musí zůstat nejméně dva pohledy. Pokud je dostupný podrobný snímek, přispívá devíti barevnými vzorky na promítnutou buňku. Průhled k obloze dostává větší váhu než listí, které může ve skutečnosti patřit vzdálenější koruně.
4. Z obsazenosti buněk počítáme těžiště a hlavní osy druhých momentů. Ty určují natočení, protažení a odklon koruny od paty kmene. Poměr obsazenosti spodní, střední a horní části upravuje profil. Mřížka se po výpočtu zahodí. [vegetace.js](../assets/planeta/vegetace.js) a [krajina.js](../assets/planeta/krajina.js) přenášejí výsledek do instancí, úpravy tvaru větví, průhledů v listí i kontaktního stínu. Běžné stromy mimo měřenou oblast nepotřebují vlastní kopie modelu.

## Co prozrazuje původ objektu

Výsledek je v `profil.snimky.fotovegetace`. Obsahuje počty použitelných pohledů, stromů, keřů, plotů, měření, odhadů a průhledů. V `objekty` se uchovají místní souřadnice `x,z`, výška a začátek koruny `vyska,od`, poloměr, případně délka a směr plotu. Délkové údaje jsou v metrech, úhel v radiánech. `objem` v m³ odpovídá obálce elipsoidu nebo kvádru. Zahrnuje vzduch mezi větvemi.

- `mereno` označuje strom s geometricky určenou polohou a výškou. `rozdilVysek` je nesoulad dvojice pozorování v metrech. `merenaSirka` vyžaduje dva vzájemně slučitelné obrysy. Bez nich bereme šířku z proporcí stromu. Souhlas záběrů nevylučuje společnou chybu GPS.
- `chm` označuje podporu výškovou mapou a `body` shodu s prostorovým detailem snímků. `jistota` je pomocné skóre od 0 do 1 pro pořadí kandidátů. Pravděpodobnost správnosti z něj nevyčíslujeme.
- `zdroje` obsahují identifikátory snímků, údaje o autorovi a licenci jsou jednou v `profil.snimky.prameny`. U průhledů jsou identifikátory v `data.fotoPorost.volno` u klíče buňky. Obrazová data si výsledek neponechává.
- `koruna3d` shrnuje měření buněk. `pokryti` udává viditelnou část obálky, `hustota` shodu s listím, `prusvit` viditelnost oblohy a `vypln` odhad obsazenosti. Vnořené `koruna3d.objem` je objem elipsoidu násobený odhadem obsazenosti. Jde o geometrickou aproximaci v m³, nikoli odhad biomasy. `pred` a `po` jsou skóre projekce na použitých snímcích. Slouží ke kontrole optimalizace, nehodí se pro nezávislé hodnocení. `kmen` je počet pozorování použitelné osy kmene. `hd` počítá promítnuté detailní vzorky a `ton` popisuje odstín zeleně.

[foto-porost.js](../assets/planeta/foto-porost.js) po úpravách terénu znovu ověří každý kmen a celý živý plot vůči vodě, budovám, sportovištím, sklonu, cestám, lampám a místu startu. Počty přepočítá z ponechaných objektů. Obě úrovně detailu mají stejnou polohu a rozměry. Přes index instance vede odkaz na zdroje až do režimu průzkumu.

Druh dřeviny je místní odhad. U teplého moře tvar vysoko nasazené koruny podporuje použití palmy. U opadavých stromů měříme průsvit oblohy mezi větvemi ve dvou nebo více pohledech ze stejné části roku. `prusvit` eviduje zvlášť jaro a podzim včetně použitých snímků. Zohledňujeme polokouli. Teprve dvě takto vyhodnocené koruny umožní odhad pro sousedy, který se vzdáleností slábne a v 88 m mizí. Keřům, palmám a tropickým dřevinám tímto postupem listy neubíráme.

V sadu lze použít tvar se širokou rozsochou, v tropickém lese vysokou korunu s převisy a v pásmech s výskytem smrku prokazatelně se zužující korunu. Shoda několika opadavých stromů do 22 m také snižuje zastoupení náhodně doplněných smrků. Všechny tyto volby jsou odhady růstového tvaru. Z malého barevného výřezu nelze bezpečně určit botanický druh.

## Ověření

`node --test tools/test_planeta_fotovegetace.mjs` ověřuje známou prostorovou geometrii včetně švu panoramatu. Syntetická koule má vrchol v 9,75 m a poloměr 3,25 m. Ze tří pohledů vyšlo v panoramatu 9,77 m a 3,36 m, v perspektivě 9,64 m a 3,35 m. U desetimetrového živého plotu výšky 1,60 m vyšla délka 9,20 m a výška 1,70 až 1,75 m. Pět perspektivních záběrů protáhlé koruny navíc ověřuje směr hlavní osy, odhad kmene, změnu skóre a předání tvaru do vykreslovače. Ve skutečné ulici takovou přesnost očekávat nelze.

Pro první vývojové porovnání jsme použili 13 míst. V každé sadě zůstal první snímek stranou. Z ostatních vybral tehdejší postup hry nejvýše sedm záběrů. Rekonstrukce vegetace nyní zpracuje v rychlém režimu nejvýše 10 a v podrobném režimu 24 jedinečných snímků. Limit 24 stanovišť ověřuje i syntetický test. Po přípravě místních podkladů přes `tools/planeta_pary.mjs` a `tools/planeta_predpocet.mjs` lze na adresáři v `PLANETA_FOTO` spustit měření bez sítě. Proměnná `PLANETA_PYTHON` může ukazovat na Python s Pillow pro dekódování odložených JPEG.

```sh
node tools/mereni_planeta_fotovegetace.mjs brest saone lyon2 bruss cayenne morava brno2 taipei guade lyon tahiti benatky praha
```

Porovnáváme střed projekce korun v dosahu 40 m s dosud nepoužitým záběrem bez dodatečného posunu kamery. Shoda vyžaduje více než 24 % listí či větví ve středových 57 % šířky a 59 % výšky. Na horních 49 % snímku měříme i podíl průniku a sjednocení masek (IoU). Modelovou masku tvoří sjednocené elipsy korun. Přepínač `PLANETA_STROMY` vybere alternativní složku s polohami skutečně vykreslených stromů v poli `stromy` příslušného JSON.

Na 13 původních vývojových místech jsme porovnali skutečné instance hry po vyřazení kolizí. V obou bězích jsme použili stejné výřezy map a stejná ID fotografií. Vývojový běh v Chromiu používal `PEVNE=1 PLANETA_HD=1 PLANETA_HLOUBKA=1`. Zahrnuje i změny v kalibraci a hloubkových bodech. Proběhl před závěrečnou úpravou podzimních průhledů a textury podrostu. Tabulka slouží jako záznam průběžného vývoje, pro posouzení výsledné verze je rozhodující samostatná kontrolní sada.

| Měření | Původní hra | Vývojový běh s prostorovou korunou |
|---|---:|---:|
| Středy viditelných korun | 78 / 118 | 86 / 120 |
| Z toho odvozené z fotografií | 46 / 56 | 63 / 74 |
| Z toho s geometricky měřenou polohou a výškou | 16 / 21 | 16 / 21 |
| IoU všech korun | 19,57 % | 20,38 % |

Překryv masek stoupl v sadách Saône, Lyon a Tahiti. V Brestu, na Moravě a v sadě Guade klesl. Většina viditelné zeleně stále nemá přesnou prostorovou shodu. Zvlášť obtížné zůstávají nízké keře, které může snadno zakrýt auto a které často splývají s trávníkem. Měření instancí stromů je nezahrnuje. Hodnocení elips také neověří tvar jednotlivých větví, odstíny a mezery ve výsledném renderu.

Vývojové výsledky jsou orientační. Podle těchto míst jsme ladili pravidla. Hodnocení používá stejný barevný detektor a nezohledňuje všechny zákryty, rozdíly v roční době a změny mezi roky. Shoda v obrazu nepotvrzuje skutečné souřadnice kmene ani počet stromů. Při třech opakováních na sadu v lokálním Node.js 24 vyšel medián času samotného výpočtu zeleně přibližně 40 ms bez stahování, dekódování, kalibrace a stereoskopie. Nejnáročnější z těchto 13 sad vyžadovala v podrobném režimu přibližně 138 ms.
