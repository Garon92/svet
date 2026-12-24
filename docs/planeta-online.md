# Živá planeta mimo připravené výpravy

Volba **Přistát tady** na glóbu otevře kolem zvoleného bodu oblast o rozměru 2 × 2 km.
[Modul pro přistání](../assets/planeta/online.js) přidá 280 m terénu na každé straně.
Při pokračování v cestě se [sousední výřez](../assets/planeta/cesta.js) posune o 1 024 m.
Polární oblasti za 85° severně i jižně využívají světový přehled uložený u atlasu.

[Sportoviště, parkoviště a ploty](planeta-arealy.md) využívají také tři doplňkové vrstvy.
[Porovnání výšek a sklonů](planeta-profily.md) vysvětluje různé hladiny vody, úpravu cest a návaznost kolejí.

## Bez internetu a v blízkosti pólů

Po uložení map a dat do zařízení umí hra sestavit i dosud nenavštívené místo bez internetu.
Když přístup zakázal rodič, prohlížeč hlásí odpojení nebo místo leží za 85°, hra si nevyžádá
žádnou cizí dlaždici. Při neohlášeném výpadku nejprve zkusí stáhnout výšky.
Když se to nepodaří, použije stejnou zálohu. [Čtečka](../assets/planeta/relief.js) načte z atlasu
[světový přehled](../data/planeta/etopo.bin) o velikosti 3,27 MB. Rozbalí jen potřebné
řádky. Chybí podrobná síť ulic a domy. Výška hory, průběh břehu i malý ostrov
se mohou od podrobné mapy výrazně lišit.

- [NOAA NCEI ETOPO 2022](https://doi.org/10.25921/fd45-gt74) (CC0, zdroj stažen 20. 12. 2026).
  Z [rastru povrchu včetně ledovců](https://www.ngdc.noaa.gov/mgg/global/relief/ETOPO2022/data/60s/60s_surface_elev_gtif/)
  s krokem 1′ vytváříme průměr z buněk mimo oceán po 6′ (asi 11 km na rovníku).
  Kód výšky zabere jeden bajt a v nížinách má jemnější odstupňování. Hra interpoluje mezi středy buněk.
- [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) (public domain).
  V původním kroku 1′ rozlišujeme moře, souš a jezera podle [obrysů států](../data/staty.json),
  [jezer](../data/jezera_vse.json) a kladných výšek v ETOPO. U moře zmírňujeme svah. Hra používá
  zjednodušené dno. Maska i výšky jsou uložené po řádcích s délkami souvislých úseků.
- [© RESOLVE Ecoregions 2017](https://developers.google.com/earth-engine/datasets/catalog/RESOLVE_ECOREGIONS_2017)
  (CC BY 4.0). Podle [školní klasifikace atlasu](../data/biomy.json) hra odhadne v okolí středu výřezu
  typ vegetace. Sněhové nerovnosti kolem jižního pólu i poloha a tvary plovoucích ker nad 80,5° s. š.
  jsou výtvarný odhad. Směrem k pólu ledu přibývá, až mezi krami zbývají jen úzké trhliny. Hráč začne
  na kře. Aktuální rozsah mořského ledu hra nezjišťuje.

[Generátor](../tools/build_planeta_etopo.py) vyžaduje Python 3.11+, NumPy a rasterio.
Při prvním spuštění uloží do pracovní složky GeoTIFF (466 MB), před výpočtem kontroluje jeho SHA-256.

```sh
python3 tools/build_planeta_etopo.py /tmp/globus-etopo
node tools/test_planeta_online.mjs
```

## Co je v mapě a co hra odhaduje

- [Skutečný tvar terénu](planeta-vyskopis.md) dodává Mapterhorn, jeho zálohou jsou [Mapzen Terrain Tiles na AWS](https://registry.opendata.aws/terrain-tiles/). Worker čte obrázky Terrarium stejně jako [atlas](../assets/vyska.js). Hodnoty pod −500 m omezujeme na tuto mez, aby poškozené pixely pod vodou nedeformovaly pobřeží. Mezi středy sousedních pixelů interpoluje výšku do sítě 321 × 321 bodů s krokem 8 m. Ze stejných dlaždic vzniká pro vzdálený horizont druhá síť `data.dalka` se 161 × 161 body po 64 m. Uchovává metry nad mořem a mimo stažené dlaždice hodnotu `NaN`. Podrobnost měření závisí na [zdroji, oblasti a úrovni přiblížení](https://github.com/tilezen/joerd/blob/master/docs/data-sources.md). Platí [licence příslušných podkladů](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). Ověřeno 20. 12. 2026.
- [OpenFreeMap](https://openfreemap.org/), [© OpenMapTiles](https://openmaptiles.org/docs/schema/) a [© přispěvatelé OpenStreetMap](https://www.openstreetmap.org/copyright) dodávají vektorovou mapu. Při vstupu se čte [TileJSON](https://tiles.openfreemap.org/planet) s označením aktuálního vydání. Data OSM podléhají [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). [Postup zpracování](../assets/planeta/online.js) je veřejný, úpravy mapových dat jsou k dispozici za stejných podmínek ODbL 1.0. Schéma OpenMapTiles má licenci CC BY. Prohlížeč pro zobrazení konkrétního místa posílá poskytovatelům čísla dlaždic. Nespouští hromadný sběr okolních měst. Viz [podmínky OpenFreeMap](https://openfreemap.org/tos/).
- [Domy, dvory a průchody](planeta-budovy.md) rozříznuté okrajem dlaždice
  [hra spojí](planeta-budovy.md#domy-na-hraně-dlaždice), na okraji výřezu zůstanou uříznuté.
  Původní mapu doplňují [podrobnosti budov](planeta-podrobnosti.md) a [snímky](planeta-snimky.md).
  Výška pro vykreslení `render_height` je odhad. U silnic mají přednost šířka a pruhy z mapy,
  pokud chybějí, použijeme třídu cesty. [Mosty, schody a nábřeží](planeta-priroda.md)
  mají vlastní výšku a povrch pro chůzi. Tunely se zatím nevykreslují.
- Kódy v poli `cover` se řídí třídami z [připravených výprav](planeta-zdroje.md). K mapovým polygonům přidáváme [pokryv a odhad výšky korun](planeta-porost.md). Nula označuje místo bez určeného pokryvu. Pro sady označené v mapě jako `orchard` používáme vlastní kód 41, aby se daly rozlišit od běžných polí (40). Třídy nemusí zachytit jednotlivé stromy, vzhled budov ani přesný druh vegetace. Jednotlivé domy s výškami jsou až na úrovni 14, na úrovni 13 jsou slité do bloků. Do 69° šířky se proto čte úroveň 14, i když je dlaždic víc. Dřív se od 56,5° přecházelo na úroveň 13 a Riga měla místo 2 906 domů 338 bloků. Severněji zůstává kvůli počtu dlaždic menší přiblížení. Pod úrovní 13 v OpenMapTiles chybějí budovy. V některých oblastech je může doplnit VIDA.
- Mapa určuje obrys vody, pokud ho obsahuje. U moře je hladina nula, ve vnitrozemí zpravidla medián výšek pod vodními plochami. Výška břehu a dna se přizpůsobí hladině. Poblíž břehu se uplatní také vzdálenost vzorku od původní vektorové hrany vody.

## Pobřeží a voda ve svahu

V původní výškové síti se na rozhraní moře a souše mohou vyskytnout úzké trhliny.
Před interpolací srovnáváme výšky v obou směrech od podezřelého bodu.
Náhradu připustíme jen při velkém skoku mezi dvěma blízkými okraji v podobné výšce poblíž
hladiny moře. Souvislé prolákliny pod hladinou zůstávají. U větších vodních ploch mohou
ojedinělé odlehlé hodnoty na souši zůstat. Rozhodnutí, zda použít rovnou hladinu,
proto zohledňuje i počet a hloubku takových bodů.

Když by jedna hladina překryla údolí hlubší než 20 m nebo se prostředních 80 % vzorků
pod vodou liší o více než 18 m, podrobná mapa umožní [místní hladiny](../assets/planeta/spad.js).
Jednotlivé propojené vodní plochy vycházejí ze stejných trojúhelníků jako terén.
U malé odchylky se použije medián plochy, jinde vyhladíme spád jen přes vodní sousedy.
Mřížka hloubek určuje břeh, výšku vody pod mosty, pohyb hráče a barvy na minimapě.
V tomto režimu je `waterLevel` posun souřadnic, povrch vody v uzlu odpovídá
`waterLevel + heights[i] + hloubky[i]` pro kladnou hloubku.
Mezi suchým a mokrým uzlem je osm metrů. Dno proto klesá stejně strmě, jako stoupá břeh,
a hladina protne terén na mapované čáře. V testu s kruhovým rybníkem a šikmou řekou leží břeh do
půl metru od ní, dřív se odchyloval až o šest. Vodu z družice známe jen po uzlech, její obrys zaoblíme. Odraz oblohy zůstává,
zrcadlení okolí podle jedné roviny je vypnuté. Jde o geometrický odhad.
Nevyjadřuje skutečné hloubky, průtok nebo přesný tvar hrází. Potoky užší než rozteč
sítě mohou chybět. [Testy](../tools/test_planeta_spad.mjs) ověřují i most, pohyb a oddělené nádrže.

## Moře ve výškopisu

Tato kapitola platí pro záložní výšky. Hlavní zdroj [má moře srovnané](planeta-vyskopis.md).

Moře má ve hře výšku nula. V dlaždicích Mapzen má u pobřeží často jinou, a tak by
z laguny trčely skály nebo by město stálo na útesu. Následující opravy proběhnou dřív,
než se vypočítá místní hladina. Zkoušeli jsme je na 188 přímořských místech světa.

1. **Výšky měřené od elipsoidu.** Podrobné dlaždice (úroveň 11 a vyšší) severně asi od
   60. stupně, na Aljašce, na Kamčatce a v Grónsku vznikly z modelu ArcticDEM, který měří
   od elipsoidu WGS 84. Moře v něm leží v Helsinkách o 18 a na Islandu o 66 metrů výš.
   [Oprava](../assets/planeta/geoid.js) porovná hladinu moře, nízký břeh a přehledovou mapu
   s modelem geoidu a posunutou krajinu vrátí. Pokud dlaždice skládá dva výškopisy, rozdělí
   ji podle schodu mezi nimi a posune jen jednu část. Kde důkaz chybí, výšky nemění.
2. **Jehly v přehledech.** V dlaždicích s malým přiblížením bývají u pobřeží chybné body
   vysoké i několik kilometrů. Osamělý bod nahradí medián okolí 5 × 5. Ve vnitrozemí je
   podmínka přísnější, aby štíty zůstaly. Podrobná mapa výřezu se takto neupravuje,
   úzké skály jsou v ní pravé.
3. **Souš, která je ve skutečnosti mořem.** Kde je moře, říká obrys vody z OpenFreeMap ve
   stejných čtvercích, jaké mají oba přehledy (přiblížení 10 a 8). V moři se dno sníží pod
   hladinu a souš se zvedne nad ni. Hluboké prolákliny ve velké dálce zůstanou, třeba
   Danakilská u Rudého moře. Obrys se stahuje jen tam, kde leží něco níž než 70 metrů.
   Okolí připravených výprav se srovná stejně.
4. **Plošina místo fjordu.** V Milford Sound má výškopis místo hladiny plošinu vysokou přes
   200 metrů, která přesahuje i na břeh. [Úprava](../assets/planeta/okolni-more.js) falešný
   břeh zahodí a doplní ho plynule mezi hladinou a nejbližší spolehlivou zemí.
   Ostrůvek, vedle kterého je v moři stejně vysoko, zvedl jen šum, proto dostane malou výšku.
   Skalní věže, které z moře opravdu trčí, zůstávají.

Obrys moře jsme na 164 místech porovnali s nezávislou mapou pokryvu ESA WorldCover. Medián
neshody je nula. Největší rozdíl, 36 %, má Mont-Saint-Michel, kde mapa počítá k moři
i plochy, které odliv odkrývá. Zůstávají drobné chyby: v Upernaviku plochý blok s vysokou
stěnou, u islandského města Vík hranatá pláž. Na Faerských ostrovech oprava jehel ubere pět skutečných
útesů vysokých do 300 metrů.

Výšku geoidu bereme z modelu [EGM96](https://cdn.proj.org/us_nga_egm96_15.tif) od americké
agentury NGA ([volné dílo](https://github.com/OSGeo/PROJ-data/blob/master/us_nga/us_nga_README.txt),
staženo 22. 12. 2026). V kódu je tabulka pro 52. až 84. stupeň s krokem 1° × 2°. Od původní
mřížky se liší v mediánu o 0,3 m, v 95 % bodů nejvýš o metr a nejvíc o 6,6 m.

## Dohled na hory

[Obzor](../assets/planeta/obzor.js) navazuje na okraj místní sítě v každém jejím vrcholu.
Za ní používáme dvě hrubší úrovně téhož výškopisu. Vnitřní přehled má 193 × 193
vzorků po 64 m a vnější 257 × 257 po 320 m. To je rozteč herní sítě, skutečné
rozlišení se mění se zeměpisnou šířkou a dostupným podkladem. Přehledy sahají
přibližně 6 a 41 km od středu výřezu v každém světovém směru. Hornatý obzor
se při letu pohybuje podle skutečné vzdálenosti. Zohledňujeme přibližné zakřivení
Země, sklon, výšku, roční období a počasí. Vnější pás přechází do oparu.

Známé štíty mají na obzoru skutečnou výšku. Jména, polohy a výšky vrcholů bereme do vzdálenosti asi
10 km z dlaždic OpenStreetMap a dál z [popisků atlasu](../data/priroda_popisky.json). Podrobnější dlaždice se
stahují jen v horách, kde jsou ve vnějším přehledu prudké svahy, a dohromady s přehledy výšek mají strop
2,6 MB. Výběr „Poznat“ pak řekne jméno, výšku a vzdálenost hory, na kterou se díváš. Funguje i pro štít
vzdálený desítky kilometrů, pokud ho nezakrývá bližší hřeben. Postup popisuje
[skutečný tvar terénu](planeta-vyskopis.md#vrcholy-hor).

Měřením je podložený reliéf. Míru zasněžení, zbarvení skal a průzračnost vzduchu
odhaduje hra. Moře pokračuje až k obzoru, jeho dno za koncem vodní plochy
splyne s oparem. Daleké budovy a stromy za okrajem podrobné mapy chybějí. Lokální
hladina řeky se za suchým okrajem neprodlužuje do vzdálených údolí. V režimu
šetření dat se přehledy nestahují. Při použití místní zálohy ETOPO vidíš jen
velké tvary hor podle stejného hrubého modelu jako v okolí hráče.

## Ulice, náměstí a názvy

[Čtečka ulic](../assets/planeta/ulice.js) používá stejné dlaždice OpenFreeMap jako budovy.
Název v záhlaví bere v tomto pořadí:

1. **Stavba pod místem dopadu.** Známý bod vrstvy `poi` uvnitř jejího obrysu, třeba Koloseum.
2. **Památka nebo vrchol v okolí.** S českým názvem do 45 metrů, bez něj do 18 metrů, vrchol do 160 metrů.
3. **Ulice** z vrstvy `transportation_name` do 45 metrů. Tunely a chodby uvnitř budov se nepočítají.
4. **Jezero, řeka nebo záliv**, když hráč přistane na vodě.
5. **Letiště nebo sídlo** z vrstvy `place` do 600 metrů.
6. **Národní park**, ve kterém místo leží. Tvary jako „Serengeti National Park“ nebo „Parque Nacional de los Picos de Europa“ hra přeloží.
7. **Ostrov** do 1,2 kilometru, moře nebo česky pojmenovaná rezervace.
8. **Okolí obce** vzdálené do 2,5 kilometru.
9. **Stát** z atlasu, když mapa žádné jméno nemá, třeba uprostřed Sahary. Na pobřeží vezme nejbližší.

Do dvou kilometrů od pólu je v záhlaví vždy Severní nebo Jižní pól, na ledu kolem něj Severní ledový oceán.
Mapa glóbu končí na 85. rovnoběžce, klepnutí za ní proto vede přímo na pól.

Přednost má český název. Kde chybí, použije se místní psaný latinkou, potom anglický.
Hrad má na svém nádvoří přednost před sochou nebo jinou menší památkou.
Přesnou polohu hráče zobrazí **Data**. Vzdálenost názvu se vztahuje ke středu výřezu.
Při letu se mění s výřezem.

## Start před stavbou

Kdo na glóbu trefí střechu, stál by na ní a stavbu by neviděl. [Výběr místa](../assets/planeta/vychoziste.js)
ho proto postaví na volnou zem opodál, čelem ke stavbě. Přistání na louce nebo uprostřed ulice zůstává
přesně tam, kam dítě ukázalo.

- Hledá se ve 48 směrech po třech metrech, nejdál 420 metrů. Stavba se má vejít do obrazu na výšku i na šířku.
- Výhled nesmí zakrývat jiný dům ani svah. Stromy se počítají zčásti, korunami je stavba vidět aspoň trochu.
  Když výšky korun nedorazí včas, počítá se les jako 16 metrů vysoký.
- Přednost má delší strana stavby, slunce v zádech a směr, kterým byla natočená mapa.
- Hráč nestojí v lese, ve vodě, na kolejích ani na široké silnici a kamera má místo i za jeho zády.
  Mírný svah za zády nevadí, skála ani sráz tam být nesmí.
- Místo není u plotu a žádný plot nestojí v cestě výhledu.
- Když je před stavbou jen úzká ulička, hra hráče otočí tam, kde má nejvíc místa. Počítá i s hradbami a s místem pro kameru za zády.
- Kdo trefí kout nebo místo blíž než 1,3 metru od zdi, začne o pár kroků dál, nejvýš o 12 metrů.
  Přes zeď ani plot ho hra nepřesune.
- Kdo trefí prudký svah těsně pod vrcholem, začne na vrcholu, pokud je do 60 metrů. Ze skalní stěny ho hra
  přesune na nejbližší římsu do 90 metrů. Když žádná není, zůstane na místě a dívá se vlastníma očima.
- Ploty, které hra jen odhaduje, nestojí blíž než 14 metrů od startu. Ploty zakreslené v mapě zůstanou.
- Od mrakodrapu vyššího než asi 400 metrů hráč poodejde dál, zblízka by viděl jen vchod.
- Kdo trefí hrad nebo zámek, začne venku a vidí ho celý i s věžemi. Hra počítá, jaká část sídla
  je z místa opravdu vidět, a vybírá ze všech směrů. Přednost má široká strana, odstup a slunce v zádech.
  Věže se počítají dvojnásob. Jedním stromem hrad prosvítá, přes hluboký les vidět není.
  Karlštejn tak hráč uvidí zdola z údolí, Chambord zepředu z parku, Loket přes Ohři a Trosky z louky
  s oběma věžemi. Bod hradu v atlasu může ležet až 90 metrů vedle. Když hrad není vidět odnikud,
  hráč zůstane tam, kam přistál.
- U [slavných staveb](planeta-pamatky.md#kde-se-přistane) stačí dopadnout do 45 metrů od nich. Hra je ukáže z nejhezčí strany a na Čínské zdi postaví hráče rovnou na ochoz.

Výběr běží ve vlákně, které připravuje krajinu, ještě před výsadbou stromů a parkováním. Ty pak místo
nechají volné. Kolem startu ve smrčině proto vznikne malá mýtina, jinak by kamera skončila ve větvích.
Chodec, který projde těsně kolem kamery za zády hráče, zprůhlední.

Pěší plochy ve vrstvě `transportation` dostávají ve hře kód 102. Zpevněný povrch dvora
v hustě zastavěné čtvrti bez údaje o pokryvu hra odhaduje podle podílu střech.
Geometrii cest, domů a těchto ploch odvozujeme z mapy. [Fasády](../assets/planeta/fasada.js),
tvary oken, krytinu, lampy a vzhled dlažby vymýšlí hra.

[Pouliční vybavení](../assets/planeta/mobiliar.js) vychází z bodů vrstvy `poi`.
Používáme jen sloupky, zastávky autobusu, koše a stojany na kola. Rozměry a orientace
jsou odhad. Rozpočet je 1 200 bodů na výřez, nejvýš 96 v blízkém dílu. Hra vynechá
duplicitní prvky stejného typu do metru, body uvnitř budov a ty pod vodou.
Při klepnutí do scény používá číslo zasaženého trojúhelníku ve sloučené síti.
Odvozená mapová data mají stejné zdroje a licenci ODbL uvedené výše.

## Limity pro jedno přistání

| Fáze | Rozpočet | Při výpadku |
| --- | --- | --- |
| Výšková mapa | 1 až 4 dlaždice, do 2,6 MB, lhůta 4 s | Zeptá se záložní služby (do 1,25 MB). Když selžou obě nebo prohlížeč neumí ve workeru přečíst obrázek, použije se světový přehled. |
| Okolní reliéf | Dva přehledy po 1 až 4 dlaždicích, každý do 2,6 MB, lhůta 2,35 s, stejná záloha | Nedostupný pás se vynechá, místní výšky zůstanou. |
| Obrys moře v okolí | 1 až 4 PBF pro každý přehled, celkem do 1,5 MB, lhůta 2,35 s, jen u míst s výškou pod 70 m | Okolí zůstane podle výškopisu. |
| Vektorová mapa | TileJSON a 4 až 9 PBF, od 58° šířky nejvýše 16 menších, do 12 MB, lhůta 2,8 s, při ztraceném spojení druhý pokus 5,2 s | Chybějící a poškozené dlaždice se přeskočí. Na co server neodpověděl ani napodruhé, to hra [zkouší dál po přistání](#když-mapa-dorazí-pozdě). V proláklinách a u moře může pomoci místní maska vody. |
| Geometrie | 18 000 půdorysů do 112 000 vrcholů, 6 500 cest do 46 000 vrcholů | Prioritu mají mosty a objekty z nejbližších pásem po 256 m. Na okraji hustě zastavěného města může část geometrie chybět. |

Lhůta platí pro službu, která mlčí. [Hlídá ji](../assets/planeta/sit.js) jeden společný modul pro všechny
mapové vrstvy: dokud do vlákna přitékají ze sítě jakákoli data, čeká se dál, nejvýš 16 vteřin. Skončí se
až po 0,7 vteřiny ticha. Dřív měla každá vrstva pevné asi tři vteřiny. Na připojení 10 Mb/s pak Tokiu
a New Yorku chyběly výšky stromů a barvy ze snímků, někdy i všechny domy a ulice. Teď se tam přistává
11 až 15 vteřin a krajina je úplná. Na 100 Mb/s
trvá start jako dřív, kolem pěti vteřin. Po osmi vteřinách čekání to hra řekne. Měřeno přes místní proxy,
která linku rovnoměrně dělí mezi spojení, 22. 12. 2026.

Výšková a vektorová mapa se stahují zároveň, na vektorovou jdou nejvýše čtyři souběžné požadavky. Okolní reliéf a podrobnosti přijdou na řadu, až dorazí výšky z nejbližšího okolí. Limit se kontroluje po blocích rozbalených dat. Při překročení se čtení přeruší. V `meta` najdeš přiblížení `terrainZoom` a `vectorZoom`, skutečný a očekávaný počet vektorových dlaždic `vectorLoaded` a `vectorTiles`, vydání OpenFreeMap `version`, objem přečtených bajtů `bytes` a příznak zjednodušení `limited`.

### Když mapa dorazí pozdě

Na pomalé síti se vektorová mapa nemusí stihnout a místo ve městě se přistane na louce.
Položka `meta.mapaChybi` počítá dlaždice, na které server neodpověděl nebo přišly
poškozené. Odpověď 404 se nepočítá, tam mapa opravdu nic nemá. Dokud něco chybí,
[proud krajiny](../assets/planeta/proud.js) se krátkým dotazem ptá, jestli mapa už
odpovídá. Teprve potom připraví stejný výřez znovu a vymění ho za dosavadní. Kdo se od
přistání nehnul, začne na místě vybraném podle úplné mapy, ostatní zůstanou, kde jsou.
Druhá příprava se zahodí, když nepřinese nic nového. Ověřeno 23. 12. 2026 v Havaně:
mapa byla 14 s nedostupná a město se dostavělo 9 s po jejím návratu.

Když část vektorové mapy chybí a terén dosahuje k hladině moře nebo níže, hra si zkusí z místního přehledu vzít masku vody (limit 2,5 s). Maska odliší suchou proláklinu od jezera a oceánu jen v místech chybějících dlaždic. Zachová výšky a nastaví `meta.maska`. Malá jezera mohou v hrubé masce chybět. Pokud chybí i přehled, zbývá odhad podle výšky vůči moři. Při úplné online mapě se přehled nenačítá.

Překrývající se výřezy sdílejí [mezipaměť atlasu](../sw.js) pro nejvýše 500 dlaždic. Index TileJSON
je v ní nejvýše 15 minut podle `Cache-Control` poskytovatele. Identifikátor vydání je součástí adresy
každé vektorové dlaždice. Počet zásahů do této mezipaměti udává `meta.cacheHits`. Do limitu bajtů se
počítají i tyto odpovědi. `meta.zaloha` rozliší místní přehled od stažených výšek, `meta.mapterhorn` a `meta.mapzen` jejich zdroj, `meta.laser` národní měření, `meta.led` upozorní na modelované kry.

Když se nepodaří dekódovat PNG nebo PBF, hra odstraní vadnou dlaždici ze sdílené mezipaměti. Při příštím přistání ji může stáhnout znovu, sousední platné dlaždice zůstanou k dispozici.

## Ověření a knihovny

Před přidáním přehledů hor dne 20. 12. 2026 načetl modulový worker v Chromiu centrum Prahy (14,4232° v. d., 50,087° s. š.) ze 4 PNG a 9 PBF vydání `20261214_190122_pt`. Zpracoval 4 602 186 bajtů a vypočetl hladinu 188 m. [Test bez sítě](../tools/test_planeta_online.mjs) kontroluje skutečný přehled na pólech, v Himálaji, u Mrtvého moře i přes datumovou hranici. Se simulovanými službami ověřuje výpadky výškové i vektorové mapy a obnovu poškozených dlaždic. V Chromiu jsme také s reálnými PNG a zablokovaným OpenFreeMap ověřili, že střed oázy Síwa (25,51944° v. d., 29,20528° s. š.) zůstane souší přibližně 14 m pod hladinou moře.

[Lokální dekodér PBF a ořez geometrie](../assets/vendor/vektor/vektor.js) má vedle sebe [licence závislostí](../assets/vendor/vektor/LICENSE.txt). Při obnově spusť v prázdné pracovní složce mimo repozitář následující příkazy a zkopíruj výstup včetně licencí do `assets/vendor/vektor/`.

```sh
npm install --no-audit --no-fund @mapbox/vector-tile@3.0.0 @mapbox/point-geometry@1.1.0 pbf@5.2.1 lineclip@2.0.0 esbuild@0.28.2
printf '%s\n' 'export { VectorTile, classifyRings } from "@mapbox/vector-tile";' \
  'export { PbfReader } from "pbf";' 'export { clipPolygon, clipPolyline } from "lineclip";' |
  node_modules/.bin/esbuild --bundle --format=esm --minify --target=es2020 \
  --banner:js='/*! @mapbox/vector-tile 3.0.0, @mapbox/point-geometry 1.1.0, pbf 5.2.1, lineclip 2.0.0 | see LICENSE.txt */' --outfile=vektor.js
for p in @mapbox/vector-tile @mapbox/point-geometry pbf lineclip; do
  node -p "const p=require('./node_modules/$p/package.json'); p.name+' '+p.version+' ('+p.license+')'"
  cat node_modules/$p/LICENSE*
  echo
done > LICENSE.txt
```
