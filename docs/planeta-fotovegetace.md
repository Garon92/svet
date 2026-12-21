# Zeleň z více pohledů

Strom na mapě nemusí mít v ulici viditelný kmen a zelená plocha na fotce může být trávník před domem. Hra proto porovnává několik různých stanovišť se stejnou částí mapy. Při jediném snímku, dvou kopiích stejné fotky nebo příliš malém posunu fotoaparátu do výsadby nezasáhne. Nepotřebuje natrénovaný model. Používá již stažené fotografie Panoramaxu, terén, půdorysy, cesty a podle dostupnosti [výšky porostu](planeta-porost.md).

## Od pixelů ke koruně

1. Po [kalibraci kamer](planeta-fotokalibrace.md) vytvoří [foto-listi.js](../assets/planeta/foto-listi.js) z náhledu 512 × 320 poloviční masky listí, oblohy a drobných tmavých větví. Detektor rozlišuje svislé a vodorovné změny jasu, vynechá neplatné okraje a přes šev panoramatu spojí obrys. V perspektivním snímku počítá hloubku podél osy objektivu. V panoramatu používá vodorovnou vzdálenost.
2. [fotovegetace.js](../assets/planeta/fotovegetace.js) protne paprsky ke kmenům či osám korun. Stanoviště musí být od sebe alespoň 3 m, hledaná koruna nanejvýš 42 m od obou kamer. Téměř rovnoběžné směry odmítne. Pro každý směr uchovává největší sklon k terénu a střechám před cílem. Za vysokou zdí tak nepočítá s viditelností keřů.
3. Krajní paprsky se koruny dotýkají. Z horního a dolního úhlu vychází střed a svislý poloměr. Jsou-li vidět oba boční okraje, vodorovný poloměr je přibližně vzdálenost krát sinus poloviční úhlové šířky. Paprsky z druhého pohledu musí dávat slučitelné výšky. Výsledek se znovu promítne i s šířkou do snímků. Několik pohledů na prázdnou plochu umí vyvrátit zdánlivý průsečík dvou různých stromů.
4. Výška z mapy a spárované zelené body ze stereoskopie jsou další oporou. Bez výškového podkladu nestačí drobné tmavé obrysy. Alespoň dvakrát žádáme zřetelné listí nebo větve s prosvítající oblohou. Souběžně se zkouší body dvoumetrové sítě. Shoda obrysů s výškou z mapy v síti je vždy odhad.
5. U keřů hledáme průběh zeleně mezi patou na zemi a vrcholem do 3,25 m. Z aspoň tří souvislých vzorků podobné výšky na přímce lze odvodit živý plot. Každý vzorek vyžaduje několik pohledů. Hra zamítne celý plot, pokud by jeho část zablokovala ulici nebo vedla skrz dům.

Když mezi 0,8 a 8,8 m nad terénem v dostatečně širokém pruhu opakovaně vidíme část oblohy bez zeleně, větví a překážek, nepřidáme do dané buňky náhodný strom. Potřebujeme dva pohledy z různých směrů, při výšce koruny v mapě alespoň 3 m dokonce tři. Tmavá či nevyfocená plocha tento důkaz neposkytuje.

## Co prozrazuje původ objektu

Výsledek je v `profil.snimky.fotovegetace`. Obsahuje počty použitelných pohledů, stromů, keřů, plotů, měření, odhadů a průhledů. V `objekty` se uchovají místní souřadnice `x,z`, výška a začátek koruny `vyska,od`, poloměr, případně délka a směr plotu. Délkové údaje jsou v metrech, úhel v radiánech. `objem` v m³ odpovídá obálce elipsoidu nebo kvádru. Zahrnuje vzduch mezi větvemi.

- `mereno` označuje strom s geometricky určenou polohou a výškou. `rozdilVysek` je nesoulad dvojice pozorování v metrech. `merenaSirka` vyžaduje dva vzájemně slučitelné obrysy. Bez nich bereme šířku z proporcí stromu. Souhlas záběrů nevylučuje společnou chybu GPS.
- `chm` označuje podporu výškovou mapou a `body` shodu s prostorovým detailem snímků. `jistota` je pomocné skóre od 0 do 1 pro pořadí kandidátů. Pravděpodobnost správnosti z něj nevyčíslujeme.
- `zdroje` obsahují identifikátory snímků, údaje o autorovi a licenci jsou jednou v `profil.snimky.prameny`. U průhledů jsou identifikátory v `data.fotoPorost.volno` u klíče buňky. Obrazová data si výsledek neponechává.

[foto-porost.js](../assets/planeta/foto-porost.js) po úpravách terénu znovu ověří každý kmen a celý živý plot vůči vodě, budovám, sportovištím, sklonu, cestám, lampám a místu startu. Počty přepočítá z ponechaných objektů. Obě úrovně detailu mají stejnou polohu a rozměry. Přes index instance vede odkaz na zdroje až do režimu průzkumu.

Druh dřeviny je místní odhad. U teplého moře tvar vysoko nasazené koruny podporuje použití palmy. U opadavých stromů měříme průsvit oblohy mezi větvemi ve dvou nebo více pohledech ze stejné části roku. `prusvit` eviduje zvlášť jaro a podzim včetně použitých snímků. Zohledňujeme polokouli. Teprve dvě takto vyhodnocené koruny umožní odhad pro sousedy, který se vzdáleností slábne a v 88 m mizí. Keřům, palmám a tropickým dřevinám tímto postupem listy neubíráme.

## Ověření

`node --test tools/test_planeta_fotovegetace.mjs` ověřuje známou prostorovou geometrii včetně švu panoramatu. Syntetická koule má vrchol v 9,75 m a poloměr 3,25 m. Ze tří pohledů vyšlo v panoramatu 9,89 m a 3,46 m, v perspektivě 9,76 m a 3,35 m. U desetimetrového živého plotu výšky 1,60 m vyšla délka 9,20 m a výška 1,70 až 1,75 m. Ve skutečné ulici takovou přesnost očekávat nelze.

Pro vývoj jsme použili 13 míst. V každé sadě zůstal první snímek stranou. Z ostatních vybral postup hry nejvýše sedm záběrů. Po přípravě místních podkladů přes `tools/planeta_pary.mjs` a `tools/planeta_predpocet.mjs` lze na adresáři v `PLANETA_FOTO` spustit měření bez sítě. Proměnná `PLANETA_PYTHON` může ukazovat na Python s Pillow pro dekódování odložených JPEG.

```sh
node tools/mereni_planeta_fotovegetace.mjs brest saone lyon2 bruss cayenne morava brno2 taipei guade lyon tahiti benatky praha
```

Porovnáváme střed projekce korun v dosahu 40 m s dosud nepoužitým záběrem bez dodatečného posunu kamery. Shoda vyžaduje více než 24 % listí či větví ve středových 57 % šířky a 59 % výšky. Na horních 49 % snímku měříme i podíl průniku a sjednocení masek (IoU). Modelovou masku tvoří sjednocené elipsy korun. Přepínač `PLANETA_STROMY` vybere alternativní složku s polohami skutečně vykreslených stromů v poli `stromy` příslušného JSON.

Ve vývojovém předvýpočtu jsme dostali 60 stromů, 3 keře, 1 úsek živého plotu a 20 buněk s průhledem. Z 57 promítnutých korun vyšla shoda u 47, mezi geometricky měřenými u 16 z 21. Na Saôně prošlo 11 ze 14, na Moravě 17 z 21, v Lyonu a na Tahiti po 6 ze 6. Ve druhé lyonské sadě a v Cayenne neprošel ani jediný ze dvou kandidátů. Z nízké zeleně se do záběru promítly tři prvky, žádný se nepotvrdil. Nízké keře snadno zakryje auto a souvislý trávník může splývat s listím. IoU samotných korun odvozených z fotek činilo 15,0 %. Značnou část viditelné zeleně tedy metoda nepokrývá.

Vývojové výsledky jsou orientační. Podle těchto míst jsme ladili pravidla. Hodnocení používá stejný barevný detektor a nezohledňuje všechny zákryty, rozdíly v roční době a změny mezi roky. Shoda v obrazu nepotvrzuje skutečné souřadnice kmene ani počet stromů. V lokálním Node.js 24 vyšel medián času samotného výpočtu zeleně přes 13 sad na 34 ms při třech opakováních na sadu, bez stahování a kalibrace.
