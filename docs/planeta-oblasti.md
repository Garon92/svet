# Živá planeta – krajina a stavby

[Zpět k přehledu hry](planeta.md) · [Původ mapových dat](planeta-zdroje.md)

## Co je v mapě

[Vyhledání oblasti](../assets/planeta/oblasti.js) používá tři soubory atlasu.
Při výběru nového místa je worker načítá souběžně s reliéfem. Stejná data využívá
i [záložní terén](../assets/planeta/relief.js). Při vstupu do tří připravených
výprav stačí údaje uložené v modulu.

| Vrstva | Použití |
| --- | --- |
| [Přírodní krajiny](../data/biomy.json), [Ecoregions 2017 © RESOLVE](https://ecoregions.appspot.com/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Atlas sloučil ekoregiony do 15 kategorií. Podle polohy středu výřezu v jejich polygonech vybíráme odstíny půdy a dvě skupiny rostlin. |
| [Zjednodušené státy](../data/staty_hruby.json), [Natural Earth](https://www.naturalearthdata.com/), public domain | Kód území pro volbu místních architektonických prvků a pravidla provozu. |
| [Strana jízdy](../data/jizda.json), [Wikidata](https://www.wikidata.org/wiki/Wikidata:Licensing), CC0 | Pokud atlas zná místní stranu jízdy, předá ji hra spolu s liniemi tras [provozu](../assets/planeta/zivot.js). |

V přístavu může bod ležet za obrysem zjednodušené pevniny. Zkoušíme i osm bodů
při okraji hratelného území. Ve vzdálenosti do přibližně pěti kilometrů od středu
každého balíčku se použije profil dané výpravy. Pokud se nepodaří krajinu určit,
pomůže zeměpisná šířka. Neznámá strana jízdy zůstane neurčená.
Hranice i určení krajiny jsou orientační, zvlášť u malých ostrůvků a na hranicích států.

## Co odhaduje hra

[Worker](../assets/planeta/svet.js) kombinuje přírodní krajinu s místním pokryvem
z vrstvy ESA WorldCover nebo z mapových polygonů. Zohledňuje výšku nad mořem,
strmost, vzdálenost od cesty a typ povrchu. Skloněné plochy bez porostu, sníh,
zástavba a mokřady dostávají různé odstíny. Značky pro budovy, místo přistání,
blízkost silnic a vyhrazený prostor památek omezují výsadbu.

- V Riu převládají rozložité koruny, u vody se objevují palmy. Fort Kochi má
  větší podíl palem, pálené krytiny, barevné omítky a okenice. U jezera Naivasha
  má tráva sušší odstín, stromy připomínají akácie a skleníky mají světlé střechy.
- V mírném pásu se poměr listnáčů a smrků mění s výškou. Další modely představují
  břízy, borovice, středomořské olivovníky, cypřiše a nízké keře. Výskyt konkrétního
  druhu u jednotlivého domu, hranice lesa i sněhu a barevnost krajiny jsou odhady.
- [Domy](../assets/planeta/domy.js) přebírají půdorys z mapy. Při chybějící výšce
  se zohlední počet pater, případně odhad podle lokality. Malé čtyřúhelníkové domy
  mohou mít valbovou střechu. Její výška včetně šikmých ploch se promítá do kolizí.
  Vchod hledáme na dostatečně dlouhé stěně směrem k cestě. Dveře, madlo, markýza,
  zábradlí či květináče jsou výtvarné doplňky bez samostatných kolizí.
- [Materiál](../assets/planeta/povrchy.js) rozlišuje asfalt, dlažbu, přerušované
  čáry, střechy, omítky, okenice a prosklení. V noci část oken září podle
  společného parametru osvětlení. Hra nesleduje lidi v budovách.

### Domy a stromy podle krajů

Hrubá mapa krajin řekne, že je někde poušť nebo tropický les. Neřekne, jak se
tam staví. Marrákeš, Moab v Utahu i Alice Springs leží v suchém pásmu a dřív
měly všechny tři stejné hliněné domy s oblouky. V Cuscu a Quitu zase rostly
smrky a u Grand Canyonu palmy. [Tabulka krajů](../assets/planeta/kraje.js)
proto vybírá styl domů, podíl šikmých střech, omítky a krytiny podle státu,
polohy a výšky, teprve potom podle podnebí.

- **Ploché střechy:** severní Afrika, Blízký východ, Střední Asie, Sahel, Tibet
  a Ladak. V Marrákeši jsou domy načervenalé, v Mali a Nigeru hliněné, u Perského
  zálivu bílé. Volné zdivo má v suchých krajích béžovou cihlu místo červené.
- **Latinská Amerika** má vlastní styl s omítkou, dvorem a pálenou taškou.
  V Mexiku a na Kubě jsou omítky pestřejší, v Andách světlé. V Amazonii
  zůstává dřevo a plech.
- **Severní Amerika, Austrálie a jih Afriky** mají obyčejné rodinné domy i v suchu.
  Adobe zůstalo Novému Mexiku a nízko položeným pouštím.
- **Města známá svou barvou** mají vlastní omítky: Džódhpur, Džajpur, Šafšáwan,
  Marrákeš, Burano, Valparaíso, Willemstad, Izamal a Kyklady.

Stejný soubor vybírá dvojici převládajících dřevin. Datlovníky rostou jen tam,
kde přežijí zimu, smrky nejsou v Andách a deštníkové akácie zůstaly hlavně
v Africe. Na západě Madagaskaru jsou z větší části baobaby s lahvovitým kmenem,
jednotlivě se objeví v africké savaně a na severozápadě Austrálie.

Styl, barva, krytina i druh stromu jsou odhad pro celý kraj, ne údaj o konkrétním
domě nebo stromu. Přednost má barva a materiál z mapy a barva střechy ze snímku.
Hranice mezi styly jsou zjednodušené: jih a sever země mohou vypadat jinak,
než jak je hra kreslí.

### Podnebí, listí a palmy

Šířka a hrubý krajinný pás nepoznají, že v Los Angeles nebo Havaně stromy v zimě
neopadají, kdežto v Soulu ano. [Mřížka podnebí](../data/klima.json) proto drží
průměrnou teplotu ledna a července a roční srážky po jednom stupni. Teploty jsou
přepočtené na hladinu moře a [hra](../assets/planeta/klima.js) odečte výšku místa.
Proti měření ve 218 městech atlasu se nejchladnější měsíc liší v průměru o 0,3 °C,
směrodatná odchylka je 1,8 °C. O víc než 5 °C se liší tři města v horách.

- **Listí:** podle nejchladnějšího měsíce opadá celá koruna jen u části stromů.
  Pod 5 °C u všech, nad 13,5 °C u žádného. Meze jsou odhad.
- **Palmy ve městech** rostou i dál od moře, pokud je v nejchladnějším měsíci
  v průměru aspoň 8 °C. Podíl podle země je odhad: v Los Angeles asi 30 %, v Římě
  mimo pobřeží žádné. Vysoko v horách se ztrácejí.
- **Druh palmy** určuje kraj: v Kalifornii, Arizoně a Kambodži vějířové, v suchých krajích
  a u Středozemního moře datlovníky, jinde kokosové. Je to odhad převládajícího druhu.
- **Oprava krajiny podle srážek.** Hrubá mapa klade třeba Mogadišo do deštného lesa a Washington do stepi.
  Rozhoduje proto i poměr ročních srážek k možnému výparu: pod 0,18 je poušť, v tropech pod 0,5 savana,
  v mírném pásu pod 0,35 step, a step nad 1 patří k mírnému pásu. Změnilo se 35 z 992 měst. Domů se oprava netýká.
- **Teplota bez předpovědi** (oblečení lidí, déšť nebo sníh) vychází ze stejné mřížky.

### Sníh a led

Ležící sníh popisují [dvě čísla](../assets/planeta/snih.js): výška, od které leží, a jak
souvislá vrstva je. V údolí proto může být zeleno a na kopci nad ním bílo.

- **Skutečná výška sněhu:** při zobrazení „Podle data“ se hra po přistání zeptá Open-Meteo.
  Od 1,5 cm město zbělá, při nule zůstane bez sněhu a bílé jsou jen kopce, kde sníh
  čeká podnebí. Na sníh se neptá v létě a mezi 27. rovnoběžkami.
- **Odhad bez internetu a pro zvolené roční období:** rozhoduje teplota měsíce, zimní
  srážky a výška slunce. Přesnost popisuje [původ dat](planeta-zdroje.md#podnebí).
- **Město:** na střechách, trávě a jehličnanech leží sníh souvisle. Z vozovky je odhrnutý
  ke kraji, na části ulic zůstává ujetý a chodníky jsou prošlapané. Při měsíčním průměru
  pod −7 °C zůstává sníh uježděný i na silnicích, pod −15 °C všude. Okraj odklizené
  plochy je nepravidelný. Rozložení je smyšlené.
- **Led:** jezera zamrzají od břehu, plně asi při −5 °C, řeky při −9 °C a moře při −17 °C,
  v severním Baltu dřív. V prosinci je ledu méně než v únoru. Murmansk a Nuuk proto
  zůstávají bez ledu. Prahy jsou odhad, hloubku jezer a teplé proudy hra nezná.
  Dlouhé praskliny v ledu běží čtyřmi směry, jejich poloha je smyšlená.
- **Chůze po ledu:** unese jen úplně zamrzlá hladina. Při prvním kroku hra připomene, že
  doma se na led smí jen s dospělým.

### Země mezi domy a chodníky

Mapa zná povrch jen u části cest a o dvorech nemluví vůbec. Dřív je proto všude
pokrývaly evropské žulové kostky. [Dlažba](../assets/planeta/dlazba.js) teď rozlišuje
kostky, betonové desky, asfalt, udusanou hlínu, cihly, štěrk, čtvercové dlaždice
a zámkovou dlažbu.

- Každý pozemek má jeden druh, hranice vede středem mezi sousedními domy. Poměr druhů
  určuje [tabulka zemí](../assets/planeta/kraje.js): v Mali převládá hlína, v USA beton
  a asfalt, v Nizozemsku cihly. Kolem hal a obchodů je častěji asfalt a beton.
- Náměstí má v celém okolí jeden povrch.
- Chodník má v celém místě jeden vzor a barvu: betonové desky v Americe, čtvercové
  dlaždice v Německu a Číně, asfalt v Rusku a Francii, světlé kostky v Portugalsku.
  Povrch, který uvádí mapa, má přednost.
- U [hliněných ulic](planeta-ulice.md) jsou hliněné i dvory a prostranství mezi domy.
- Barvu dál určuje letecký snímek, kresba mění jen vzor a jemný odstín.

Všechny podíly jsou odhad, ne měření.

### Místní ráz ulic

Mapa neví, jestli mají domy mříže na oknech, klimatizaci nebo nádrž na střeše. Hra to
doplňuje podle země. Všechny hodnoty v `assets/planeta/mistni-raz.js` jsou odhad pro
celou zemi, ne údaj o konkrétním domě.

- **Zdi:** část domů v Egyptě, Peru, Bolívii nebo Bangladéši zůstává neomítnutá, z cihel
  nebo tvárnic mezi betonovými sloupky. V historickém středu je jich asi pětkrát míň než
  ve zbytku města. Ve vlhku přibývají tmavé stékance, v suchu prach.
- **Okna:** mříže a venkovní jednotky klimatizace. Kde v nejteplejším měsíci nebývá
  horko, klimatizace chybí.
- **Střechy:** nádrže na vodu, satelitní talíře, zděné výlezy a sloupky s výztuží pro
  další patro. Rozpočet dostanou nejdřív domy nejblíž místu přistání.
- **Obchody:** v jižní a jihovýchodní Asii, v Africe nebo na Blízkém východě má přízemí
  obchod častěji než v Evropě. Část z nich je otevřená do ulice nebo má staženou roletu.
- **Nápisy** (`assets/planeta/napisy.js`): jen obecná slova jako Pekárna, Lékárna nebo
  Knihy v jazyce země. V Indii, Švýcarsku, Belgii, Kanadě a Itálii rozhoduje i kraj,
  hranice jazyků jsou přibližné. Skutečná jména obchodů na cedulích nejsou.
- **Sloupy a dráty** (`assets/planeta/dratovi.js`): podíl ulic se sloupy podle země,
  třeba v Japonsku skoro všechny vedlejší ulice. V Evropě jen tam, kde jsou domy
  průměrně do 8,5 metru. Drát nevede skrz dům, sloup nestojí ve vozovce.

### Sady a oáza Síwa

Vektorové dlaždice [OpenFreeMap](https://openfreemap.org/) využívají údaje
[© přispěvatelé OpenStreetMap](https://www.openstreetmap.org/copyright).
Plochy s označením `orchard` dostanou kód 41, ostatní pole kód 40.
Hra vysazuje v sadech nepravidelné řady s rozestupem kolem 8,5 m.
V teplých suchých nížinách převažují datlovníky. V egyptské oáze
se tak nad světlým pískem rýsuje pás zeleně až k jezeru.
[FAO popisuje tradiční zemědělství v Síwě](https://www.fao.org/giahs/giahs-around-the-world/egypt-siwa-oasis-dates-system/en)
včetně kombinace datlovníků s dalšími plodinami. Hra odhaduje druh,
počet a rozmístění jednotlivých stromů. Bez mapové vrstvy sadů se použije
obecný profil krajiny.

### Výšková pásma a Everest

Při výběru krajiny i vykreslování sněhu používáme nadmořskou výšku.
K výšce povrchu přičítáme úroveň místní hladiny `waterLevel`. Místo 50 m
nad jezerem s hladinou ve výšce 4 950 m tak leží 5 000 m nad mořem.
Pokud střed výřezu překročí odhadovanou hranici lesa či sněhu, hra zvolí
horský profil a nastaví `oblast.vyskovyPas`. Na prudkých svazích vystupují
ze sněhu pásy skály. Jejich kresbu i rozsah sněhu dopočítává shader.

Hranice lesa i trvalého sněhu závisí na zeměpisné šířce a na části světa. Obě leží
nejvýš v suchých horách kolem 25. rovnoběžky a k rovníku i k pólům klesají. Jediný
vzorec pro celý svět dával ve 31 z 68 zkoušených míst sníh tam, kde není: Lhasa,
Leh, Potosí i Tengboche ležely pod sněhem celý rok. Teď hra čte
[křivky podle šířky](../assets/planeta/oblasti.js) zvlášť pro Evropu, pro ostrovy a pobřeží
s vlhkým podnebím (Japonsko, Havaj, východ Severní Ameriky), pro zbytek severní
polokoule a pro jižní polokouli. Afrika má vlastní čáru sněhu. Ze 125 zkoušených
míst nesedí dvě, Mount Kenya a Puncak Jaya. Jejich malé ledovce hra pozná z mapy
pokryvu. Mezi oblastmi je přechod skokem a křivky neznají srážky jednotlivého
pohoří, skutečná hranice se proto může o pár set metrů lišit.

Kde les vidí družice, rostou stromy i nad odhadnutou hranicí. Alpské
vesnice a sady v Himálaji o ně tak nepřijdou.

Výšková dlaždice v okolí Everestu vyhlazuje špičku hory. Pro podrobný
online reliéf upravujeme nejbližší uzel sítě podle
[souřadnic nepálské asociace horských vůdců](https://www.nnmga.org/mountainsofnepal/mount-everest/)
(27° 59′ 17″ s. š., 86° 55′ 31″ v. d.) a
[výšky podle nepálského úřadu pro cestovní ruch](https://giwmscdntwo.gov.np/media/pdf_upload/Facts%202025%20Final_jktttlf.pdf#page=7)
8 848,86 m. Korekce se provede jen při chybějících méně než 250 m výšky
a směrem od vrcholu slábne až k nule ve vzdálenosti 300 m. Tvar tohoto úseku
je výtvarný odhad. Upravený reliéf používají mapa, pohyb i vykreslení.
Příznak `oblast.everest` oznamuje, že se tato úprava provedla. Ostatní štíty zvedá
[obecný postup podle mapy](planeta-vyskopis.md#vrcholy-hor).

## Rozpočet a opakovatelnost

Na díl 256 × 256 m připadá jedna společná síť domů a cest a nejvýše dvě
skupiny instancí stromů. Vyšší detail zkouší 900 bodů pro porost, nižší 250.
Při změně detailu mají oba seznamy stejné první body. Základ generátoru tvoří
souřadnice začátku výpravy a index dílu včetně posunů mezi výřezy.
Odlišnosti původních map v překryvu se stále mohou projevit, zejména při přechodu
z připraveného balíčku na online mapu.

Pouze vysoký detail přidává chodníky, obrubníky a vybavení průčelí až 84 domů na díl.
Pomocný index po 16 m vyhledává blízké silnice pro volbu místa porostu a přerušení
chodníků u křižovatek. Mosty mohou zůstat v úrovni terénu. Každý vchod, balkon
a střecha sdílí vykreslovací volání své dlaždice. Okna vznikají přímo ve shaderu.

## Ověření

V kořeni projektu spusť `node tools/test_planeta_oblasti.mjs` a `node tools/test_planeta.mjs`.
První sada ověřuje mimo jiné polygony s vnitřními prstenci, profily míst, oba detaily
stromů, střechy a předání nočního osvětlení. Druhá používá skutečný modul workeru
a kontroluje návrat na stejné místo i opakovatelnost geometrie.
Při ručním ověření v Chromiu s WebGL 2 jsme prohlédli ulice všech tří výprav
a denní i noční vykreslení ve Fort Kochi. U online dat jsme zkontrolovali
přelet nad ovocnými sady v Síwě a pohled od severovýchodu na Everest za soumraku.
