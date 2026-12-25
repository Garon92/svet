# Odkud pocházejí stromy a pole

Při přistání na mapě se zapnutým internetem může hra zkombinovat otevřené družicové mapy krajinného pokryvu a výšek korun. Využívá je ke zpřesnění rozmístění lesa, polí, políček a luk. Žádná z nich neurčuje polohu kmene, druh dřeviny či konkrétní plodinu. Tyto podrobnosti a případné mezery doplňuje hra podle podnebí, nadmořské výšky a okolí.

## Zdroje a úpravy

* [CHMv2 od Meta a WRI](planeta-podrobnosti.md#koruny-ve-světě) dodává v dostupných místech odhad výšky a mezer v korunách. Podrobnější střed výřezu využívá upravená data Taylor Geospatial Engine Labs přes Source Cooperative. Při chybějícím pokrytí lze využít GLAD.
* [ESA WorldCover 2021 v200](https://doi.org/10.5281/zenodo.7254221), [přístup k datům](https://esa-worldcover.org/en/data-access), [WMS Terrascope](https://titiler.terrascope.be/wms?service=WMS&request=GetCapabilities). © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Pro zobrazení přebíráme známé barvy kartografické vrstvy `esa-worldcover-map-10m-2021-v2_map` s původním rozlišením 10 m. Převzorkování na herní síť po 8 m přesnost nezvyšuje. Neznámé barvy ignorujeme.
* [GLAD, University of Maryland, GLCLU v2, rok 2020](https://storage.googleapis.com/earthenginepartners-hansen/GLCLU2000-2020/v2/download.html), [popis dat](https://glad.geog.umd.edu/dataset/GLCLUC2020), [legenda XLSX](https://storage.googleapis.com/earthenginepartners-hansen/GLCLU2000-2020/legend.xlsx). Potapov, P., Hansen, M. C., Pickens, A., Hernandez-Serna, A., Tyukavina, A., Turubanova, S., Zalles, V., Li, X., Khan, A., Stolle, F. a Harris, N. (2022). [The Global 2000–2020 Land Cover and Land Use Change Dataset Derived From the Landsat Archive · First Results](https://doi.org/10.3389/frsen.2022.856903). Frontiers in Remote Sensing 3, 856903. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Výška je modelový odhad pro buňku přibližně 30 m. Ve vyšších zeměpisných šířkách mimo dosah měření GEDI je nejistota odhadu větší.

Ze tříd GLAD 25–47 a 125–147 přebíráme výšku 3–25 m. Otevřenou třídu nad 25 m vykreslujeme kolem 27 m. Měřítko omezuje model dřeviny, uvnitř buňky se výška mírně liší. V husté zástavbě často přichází pouze kód 250 bez výšky. V takovém místě určí přítomnost stromů jemnější vrstva ESA nebo mapový podklad. U tříd 0–24 převádíme nízkou vegetaci na holou půdu, řídký či souvislý porost. Rozlišení těchto tří pásem je rozhodnutí hry. Mokřad, ve kterém ESA nevidí rostliny, dostává ve hře kód 103, tedy solná nebo bahnitá pláň. Nerostou na ní stromy ani tráva. Sněhová třída se použije, jen když pokrývá alespoň 200 bodů sítě. Menší skupinky bývají světlé střechy nebo štěrk. Pole a louky mají v blízkém pohledu trsy stébel a klasů, kreslené při spuštění do volného pruhu atlasu listí.

Přednost mají vodní maska a upravené výšky terénu, zpevněné plochy, pláže, sady a mangrovy z mapy. Při výsadbě se vynechávají cesty, domy, vybrané památky a nejbližší okolí hráče. Rozdílná data pořízení mohou způsobit nesoulad se současnou zástavbou.

## Zahrady, dvory a aleje

Mezi domy se do jednoho pixelu často vejde kus střechy, strom i chodník.
[Odhad povrchu](../assets/planeta/puda.js) proto v každém výřezu porovnává
odstíny z [již načteného snímku Sentinel-2](planeta-snimky.md) na střechách
a v zástavbě s odstíny lesa a luk. Používá poměr `(2G − R − B) / (R + G + B)`
viditelných barev, vynechá velmi tmavá a přesvětlená místa a tlumí vliv
žlutého písku i tyrkysových odlesků. Slabší zelený odstín v zastavěné ploše
může podpořit koruna zachycená v několika sousedních bodech. V otevřených
obytných zónách pomáhá také množství střech v okolí.

Opačný případ nastává, když je v mapě městského porostu schovaný dvůr.
Pokud střed a čtyři okolní vzorky výšky ukazují volno, může hra podle
barvy odhadnout dlažbu nebo trávu. Při chybějící výšce tento krok vynechá.
Takto se nemění výslovně zakreslené lesy. Uprostřed scény vznikne pro
vykreslení přechodů maska po dvou metrech. Mezi vzorky družice se odstíny
plynule mísí. Přesnost snímku zůstává přibližně deset metrů. Kolem os
zpevněných silnic má přednost povrch vozovky a chodníků.

Na trávníku a v zástavbě může [výběr kmene](../assets/planeta/koruny.js)
vyzkoušet až osm sousedních míst do tří metrů. Pomáhá to úzkým alejím,
které by propadly mezi body sítě. Pro přesun je nutná koruna vysoká
alespoň tři metry na volném místě mimo cestu a dům. Přednost dostávají
vrcholky podložené okolními vzorky. Řídká jednotlivá měření mají nižší
váhu. Počet pokusných bodů na díl a objem síťových požadavků se nemění.

### Kontrola na různých místech

V Chromiu jsme nad stejnými vstupy porovnali původní a upravenou volbu
povrchu a kmenů. Vždy šlo o prostředních 16 dílů v blízkém detailu
(1 024 × 1 024 m). Tabulka počítá hlavní herní kmeny, u kterých vrstva
CHMv2 ukazuje výšku alespoň 3 m. Vynechává mladiny a ilustrativně doplněné
stromy bez této opory. Skutečný počet stromů z takového srovnání neznáme.

| Místo | Délka, šířka | Původní výběr | Upravený výběr |
|---|---|---:|---:|
| Brooklyn | −73,975 a 40,6745 | 1 197 | 2 554 |
| Tokio | 139,704 a 35,691 | 564 | 760 |
| Dubaj | 55,276 a 25,19 | 192 | 759 |
| Singapur | 103,852 a 1,289 | 548 | 976 |
| Nairobi | 36,805 a −1,286 | 3 523 | 4 406 |
| Niamey | 2,118 a 13,512 | 447 | 1 744 |
| Melbourne | 144,985 a −37,822 | 502 | 1 165 |
| Natal | −35,250566 a −5,782701 | 2 088 | 2 280 |
| Amazonský prales | −62,653 a −3,15 | 8 054 | 8 054 |

Na žádném z těchto míst se hlavní kmen neobjevil ve vzorku s výslovnou
nulou. V Brooklynu a Niamey vyšly shodné počty také ve WebKitu. V hustém
centru Tokia zůstává mezi silnicemi a domy málo místa pro kmeny. V Dubaji
bylo málo kladných vzorků korun a světlé povrchy často neměly použitelnou
barvu. I v dosahu CHM mohou chybět mladé stromky a úzké pásy
zeleně. Ve vzdálenějších částech scény se používá hrubší náhled. Při chybě
nebo výpadku snímku jsou zahrady obecnější a skutečné hranice parcel
z těchto dat nelze zjistit. Výsledky ovlivňuje dostupnost jednotlivých vrstev.

Regrese pro nezávislé výpadky, okraje ulic, odstíny, mezery a úzké koruny
spouští `node --test tools/test_planeta_zelen.mjs`.

## Falešné lesy nad střechami

Mapa korun CHMv2 občas pokládá hustou zástavbu s plechovými a betonovými střechami za les. V Lagosu, Dháce, Akkře
a Kalkatě pak nad domy rostla džungle, která na leteckém snímku není.
[koruny-strechy.js](../assets/planeta/koruny-strechy.js) proto město rozdělí na čtverce 48 × 48 metrů a ověří dvě věci:

1. **Vyhýbají se koruny střechám?** Skutečné stromy stojí hlavně ve dvorech a ulicích, i když střechy trochu přesahují.
   U falešného lesa jsou koruny nad střechami stejně husté jako nad volnou zemí.
2. **Vidí tam zeleň i jiná družice?** Pod korunami vilových čtvrtí v Atlantě má ESA WorldCover zeleň na 79 % míst,
   v Lagosu a Akkře na žádném, v Dháce a Kalkatě na 2 %.

Když neplatí ani jedno, koruny ve čtverci vynecháme. Totéž platí pro místa uvnitř falešného lesa, kde mapě domy chybí.
Dvě výjimky chrání skutečné stromy mezi střechami:

- Kde WorldCover zeleň vidí, stromy zůstanou i uprostřed falešného lesa.
- Zůstanou i koruny, které jsou na leteckém snímku zelenější než místa bez korun. Nejdřív se ze snímku odečte závoj
  (nejtmavší odstín každé barvy), jinak by v zamženém Lagosu vypadal jako strom každý stín. Bez této výjimky mizely
  stromy ve dvorech v Bogotě, kde mapa kreslí bloky bez dvorů.

Bez dat WorldCover se nic nemění. Letecký snímek pokrývá asi 770 metrů od místa přistání, dál rozhodují první dvě pravidla.

Na výřezech 1 × 1 km klesl podíl korun v Lagosu z 21 na 2 %, v Kalkatě z 26 na 9 %, v Dháce z 19 na 5 % a v Akkře
z 10 na 2 %. Atlanta a Hanoj zůstaly beze změny, Paříž, Kampala, Abidžan, Caracas a Dakar skoro beze změny.
Překryv s leteckými snímky jsme prohlédli v šestnácti městech, konečnou podobu zblízka v Bogotě, Monrovii a Kalkatě.
Občas zmizí i skutečný strom ve stínu a občas zůstane zelený plechový přístřešek.

Pravidlo hlídá `node --test tools/test_planeta_koruny_strechy.mjs`.

## Keře a živé ploty

Mapa korun CHMv2 má do tří set metrů od místa přistání jeden bod na metr a zná i zeleň vysokou
jeden až tři metry. Hra ji dřív zahazovala, protože část nízkých hodnot leží na střechách, autech
a okrajích korun. [Výběr keřů](../assets/planeta/kere.js) proto každý bod prověří:

* nesmí ležet na domě ani těsně u jeho zdi, na cestě, na hřišti a ve vodě,
* vysoká koruna smí být nejvýš z jedné strany, jinak jde o okraj stromu,
* aspoň dva sousední body musí být také zelené a nízké, osamělý bod je šum,
* letecký snímek tam musí ukazovat zeleň. Když je celý snímek z doby bez listí, rozhodne jen mapa korun.

Na snímku Jižního Města keře sedí na skutečné živé ploty a zahrady, ve Stromovce na břehy potoka.
V okruhu podrobných dílů jich je v Jižním Městě přes šest tisíc, v Petřinách kolem pěti set.
Výška odpovídá mapě, druh ne: jestli je keř stálezelený, hra odhaduje podle tmavosti na snímku.
V zimě proto část keřů zůstane zelená a z ostatních jsou jen větvičky.

Kde podrobná mapa korun chybí nebo nedorazí, dostanou jen obytné domy záhony podél zdí mimo vchody.
Tohle je odhad a skutečné keře tam být nemusí. Pod každým keřem je záhon hlíny, aby nerostl z dlažby.
Zblízka má keř skutečné větvičky, dál ho zastoupí [snímek](#stromy-z-dálky).

Ve volné krajině platí přísnější pravidla. Keř nevyroste nad hranicí lesa ani ve stěně s větším
sklonem než 35°. V suchém kraji ho musí potvrdit snímek a je menší, na holém písku nestojí žádný.
V tundře sahá keř po kotníky. Divoký keř nemá pod sebou záhon, má nepravidelný obrys, málo květů
a tlumenější barvu na podzim. Za okrasný ho hra pokládá jen u domů, v zahradách a parcích.
Velikosti a podíly jsou odhad.

Živé ploty se ukážou i tam, kde je dobrovolníci do mapy nezakreslili. Keř vyšší než tři metry
hra vede jako strom. Pravidla kontroluje `node --test tools/test_planeta_kere.mjs`.

## Tráva, obilí a rákos

Tráva se skládá ze skutečných stébel. [Mapa trávy](../assets/planeta/mapa-travy.js) určí v pracovním
vlákně pro každý metr druh, výšku, hustotu a vzdálenost od nejbližší cesty, zdi nebo koleje. Polohu
a tvar každého stébla pak dopočítá [grafická karta](../assets/planeta/trava.js).

* **Co kde roste:** rozhoduje roční úhrn srážek proti možnému výparu podle
  [Holdridge (1967)](https://en.wikipedia.org/wiki/Holdridge_life_zones), typ pokryvu ESA WorldCover
  a využití pozemku. Vlhká louka je zelená a po lýtka, savana po pás, v poušti rostou řídké trsy.
  V tundře je tráva po kotníky, v mokřadu rákos s latami a na dalekém severu ostřice.
* **U lidí je nízko:** trávník v zahradě a parku má šest centimetrů. Divoká tráva se snižuje
  k cestám a domům a uprostřed zástavby sahá sotva po kolena.
* **Kde neroste:** ve vodě a na pláži, na strmé skále, nad sněžnou čárou, na hřišti s vlastním povrchem
  a na dlažbě. Nad hranicí lesa zůstává jen krátká horská tráva a ke sněhu řídne.
* **Pole:** jak vysoko plodina stojí, řekne letecký snímek. Na zeleném poli je vzrostlá, na holé
  hlíně teprve vzchází. Meze polí jsou proto ve hře tam, kde ve skutečnosti. Kukuřice má listy
  a palice, slunečnice úbor. Která plodina roste na kterém poli, je odhad.
* **Barva a světlo:** stéblo si bere odstín, stín i sníh ze snímku země pod sebou. Z trávníku tak
  nevystupují tmavé paty a zdálky přejde tráva do povrchu bez hranice. Ze sněhu trčí suchá stébla.

U nohou je 384 stébel na metr, ve třiceti metrech deset a v osmdesáti jedno nebo dvě, zato širší.
Podle výkonu zařízení sahá tráva do 44, 74 nebo 118 metrů, v úsporném režimu do 34 metrů. Počítají
se jen čtverce, které zasahují do záběru. Výšky a hustoty jsou odhad pro typ krajiny, neplatí pro
konkrétní louku. Pravidla hlídá `node --test tools/test_planeta_trava.mjs`.

Výpočet stébla nesmí číst nic, co se kreslí v tomtéž snímku. První verze si v něm četla mapu stínů,
karta kvůli tomu čekala s celou scénou a tráva v nizozemském polderu stála asi 4,5 ms na snímek. Teď se
stín čte až při kreslení bodu a barva země ze snímku dokončeného dřív, takže stejná louka stojí asi 2,9 ms
(Apple M1 Pro, 1500 × 844 bodů).

## Koruny, podrost a pole

U kmene se rozšiřují kořeny. Z větví vyrůstají trsy listí, které se natáčejí ve větru.
Blízko očí lístky řídnou, aby bylo možné projít pod větvemi i na svahu.
[Podrost](../assets/planeta/podrost.js) přidává podle pokryvu mimo jiné kapradí,
květy, kameny, houby, hnědou hrabanku a spadlé větve. Byliny nesvítí víc než země kolem nich, kameny jsou oblé a mají barvu
místní půdy, pod sněhem malé rostliny zmizí. V poli vycházejí
[brázdy a rozestupy rostlin](../assets/planeta/osev.js) ze stejné soustavy souřadnic.
Pruhy obilí, kukuřice, řepky a rýže jsou ilustrativní.
Měsíc a polokoule mění barvu a množství listí, v zimě se stonky zkracují.
Opadavý strom v zimě ztratí listí a zbydou [holé větve](#stromy-v-zimě). Asi 7 % stromů, ve skutečnosti hlavně duby a buky, drží hnědé listí do jara. Sníh leží v koruně jen
místy, tam, kde na větve vidí obloha.
V tropech a suchých oblastech hra nepoužívá středoevropský cyklus opadávání.

Hrubá mapa krajin řadí k tundře i zalesněné pobřeží Aljašky nebo severu Norska. Kde les
pokrývá aspoň desetinu souše, vyrostou skutečné stromy: v Evropě hlavně břízy, jinde
jehličnany. Vysoký smrk zůstane smrkem. Dřív ho hra v tajze nahrazovala břízou,
protože její model je vyšší.

## Koruna zblízka

Listí tvoří [chomáče větviček](../assets/planeta/koruny-zblizka.js) na koncích větví. Mezi nimi
zůstávají mezery a stín, obrys koruny je proto hrbolatý a není vidět žádná rovná plocha. Listy jsou
dlouhé 8 až 12 cm. Barvu zeleně jsme v prosinci 2026 srovnali s fotkami skutečných ulic: červené má
listí 85 % a modré 66 % zelené, na fotkách 92 % a 74 %. Dřív to bylo jen 67 % a 47 %.

## Stromy v zimě

[Holá koruna](../assets/planeta/hole-koruny.js) vznikne, teprve když je v krajině zima:

1. V prostoru koruny se rozmístí cíle, každý co nejdál od ostatních.
2. Od rozsoch modelu k nim doroste souvislá síť větví. Každá další se připojí tam, odkud to má
   k ní i ke kmeni nejblíž. Silnější je ta, která nese víc ostatních.
3. Nejtenčí větvičky dokreslí vzor na ploškách. Každá jeho menší úroveň se kreslí znovu, tenká
   větvička tak v dálce jen zprůhlední a nezhoustne do hnědé skvrny.

Stín holého stromu je řídký podle jeho větviček. Karty pro dálku se vyfotí z téhož stromu.

## Stromy z dálky

Strom u hráče má kmen a [větvičky s listy](../assets/planeta/koruny-zblizka.js), několik tisíc
trojúhelníků. Tisíce takových stromů by hra nenakreslila a dřívější hrubé trsy vypadaly jako
vystřižené z papíru. [Vzdálené stromy](../assets/planeta/koruny-zdalky.js) proto nesou snímky
těch blízkých:

* Po přistání se každý druh jednou vyfotí z osmi stran a ze tří výšek (5°, 40° a 76°). Snímek
  drží barvu, průhlednost, sklon listů a hloubku. Světlo, vítr, roční období a sníh se počítají
  až ve scéně.
* Karta stromu se natáčí ke kameře a vybírá nejbližší snímek. Mezi dvěma stranami se prolne jen
  v prostřední čtvrtině úhlu, jinde je vidět jediný ostrý. Hloubka posouvá větve proti sobě.
* Karta je ořezaná podle obrysu koruny. Prázdné rohy by stály víc než strom sám.
* Opadavé druhy mají druhou sadu snímků bez listí. Vyfotí se, až přijde zima.
* Jeden druh zabere asi 10 MB paměti grafiky, keř čtvrtinu, v úsporném režimu je to čtyřikrát méně.

Hranice mezi blízkým stromem a kartou se měří i do výšky, takže stromy pod letícím hráčem mají
listí stejně jako stromy v dálce. Na podzim má každý strom vlastní barvu. Červených je nejvíc
na východě Severní Ameriky a ve východní Asii, v Evropě převládá žlutá. Podíly jsou odhad.

Obrys, výběr snímku i přechody hlídají `tools/test_planeta_koruny_zdalky.mjs`
a `tools/test_planeta_koruny_zblizka.mjs`.

## Přenos a odolnost

* Při zákazu internetu, náhradním reliéfu nebo v oblasti pokryté jen vodou se tyto služby vůbec nevolají. U tří připravených výprav jsou základem data z balíčku, při připojení je doplňujeme stejným postupem jako u ostatních přistání. Výpadek jedné služby nebrání využití druhé. Lhůta síťových požadavků je 2,5 s a na pomalé síti se [prodlouží](planeta-online.md#limity-pro-jedno-přistání). Když nedorazí výšky korun, zůstanou stromy v parku tam, kde má mapa pokryvu souvislou zeleň. Dřív byl park v takovém případě holý.
* ESA používá stejný výřez 384 × 384 pixelů se zaokrouhleným středem jako snímek Sentinel-2 a limit 430 kB. Při přechodu přes datovou hranici nebo mimo rozsah výřezu se vynechá.
* GLAD čte pomocí HTTP Range pouze hlavičku, část dvou tabulek TIFF a potřebné řádky s celkovým rozpočtem 2,3 MB. Na každou dotčenou 10° dlaždici jsou nejvýše čtyři požadavky. Rozsah řádků se zarovnává po osmi, celý sloupec zeměpisných délek uvnitř dlaždice se vybírá až místně. Dekodér kontroluje očekávaný formát, délku odpovědi a počet pixelů po dekompresi LZW. Při změně formátu či odmítnutí částečného přenosu výřez vynechá.
* Při testu z Chromia odpovídaly soubory [WRI / Meta CHM v1](https://registry.opendata.aws/dataforgood-fb-forests/), [v2](https://registry.opendata.aws/dataforgood-fb-forestsv2/) a ESA COG přímo z Amazon S3 na požadavek s rozsahem, ale prohlížeč k odpovědi nepovolil přístup kvůli CORS. Hra tyto adresy nekontaktuje.

Regrese bez sítě spouští `node tools/test_planeta_porost.mjs`. Živá zkouška v Chromiu načetla obě vrstvy v Paříži, Praze, Síwě, u Everestu i v Amazonii. Přenos činil přibližně 145 kB až 1,53 MB na výřez. U Eiffelovy věže a Everestu v daném výřezu nebyla žádná využitelná výška korun. Počet bodů herní sítě s odhadem výšky (`meta.pocetKorun`) se liší od počtu vykreslených stromů.
