# Sportoviště, parkoviště a oplocení v Živé planetě

Volba **Přistát tady** používá pro všechna místa stejný postup. Rozhodují druh, rozměry a poloha objektů vůči okolí. Dva sousední výřezy se mohou lišit pokrytím, stářím podkladů i tím, které vrstvy se stihly načíst. Karta **Mapa a odhady** vysvětluje, co je převzaté a co dopočítané. Funkce **Poznat** popisuje i jednotlivé objekty.

## Zdroje

Všechny zde popsané vrstvy vycházejí z [OpenStreetMap](https://www.openstreetmap.org/copyright), © OpenStreetMap contributors, ODbL 1.0. Překryv dvou vrstev tak sám o sobě nepotvrzuje správnost údaje. Pokud zdroj změní schéma nebo není dostupný, příslušné detaily mohou chybět.

| Zdroj | Použití při přistání | Omezení |
| --- | --- | --- |
| [OpenFreeMap](https://openfreemap.org/) a [schéma OpenMapTiles](https://openmaptiles.org/docs/schema/) | Z již načtených dlaždic vybíráme účely ploch, mola, přístaviště, sportovní areály a hranice pozemků. | Ořez obrysu na dlaždici může rozdělit sportoviště. Podél samotného řezu plot nevzniká. |
| [OpenStreetMap Leisure Areas, Esri](https://www.arcgis.com/home/item.html?id=4740fdbc0d514d7a927166d8781000b0) | Jeden regionální dotaz na čtverec o straně 2,2 km. Obrysy, druh sportu, povrch, zastřešení a oplocení. | Do 550 záznamů a 650 000 bajtů. U společného hřiště se bere první uvedený sport. |
| [OSM France](https://www.openstreetmap.fr/usage/) přes Overpass | Jeden dotaz na čtverec o straně 1,16 km. Bariéry, vchody, průchody, nábřeží, kotviště, parkování, vlastnosti ulic, lampy a vybavení míst. | Do 1 800 prvků a 1 120 000 bajtů. Skupiny mají vlastní limity, aby třeba pouliční lampy nevytlačily ploty. Mezi dotazy v téže otevřené stránce musí uplynout alespoň 6 s. Při rychlém letu se proto vrstva může vynechat. |
| [VersaTiles](https://versatiles.org/terms/) a [schéma Shortbread](https://shortbread-tiles.org/schema/1.1/) | Jediná dlaždice úrovně 14 obsahující bod přistání. Vybíráme parkoviště, vlastnosti ulic a vybrané body zájmu. | Do 1 250 000 bajtů. Pokrytí končí na okraji dlaždice. Podrobnější obrys z Overpass dostává přednost. |

Tři doplňkové požadavky běží souběžně se zbývajícími podklady a mají společný časový limit 3,05 s. Hra je při neúspěchu neopakuje. Vynechá je při zákazu internetu, při práci bez sítě, v úsporném režimu přenosu dat a u předem připravených míst. Provozovatelé dostávají číslo mapové dlaždice nebo obálku kolem bodu zaokrouhleného na 0,004°. Z oblasti lze poznat přibližné místo. Požadavky nepřikládají cookies, pro OSM France a VersaTiles povolují doménu webu jako odkazující stránku. Z odpovědí do modelu nepřebíráme jména ani adresy. Aplikace tyto tři odpovědi samostatně nearchivuje.

## Jaké podrobnosti vzniknou

- **Hřiště a stadiony.** [Orientace plochy](../assets/planeta/sport.js) se počítá z nejmenšího opsaného obdélníku. Uvnitř dostatečně pravidelného obrysu se odhadnou lajny, branky, koše nebo počet kurtů. Ovál může dostat rovnoběžné dráhy. Samotné fotbalové hřiště k přidání tribun nestačí. Potřebujeme obrys stadionu nebo velký prstenec kolem hřiště. Řady, schody, zastřešení a přístupové otvory jsou modelované. Uličky mají při chůzi stupně vysoké nejvýš 18 cm. [Sportovní haly](planeta-budovy.md) čerpají i z údajů o stavbě.
- **Parkování.** Z obrysu vynecháváme ostrovy a zjevné překážky. Vyznačené průjezdy vedou [rozvržení stání](../assets/planeta/zivot-stani.js). Při chybějících údajích pomáhá orientace nejdelší hrany. Hra používá pro čáry i zaparkovaná auta tatáž místa. Nezná aktuální obsazenost a některé garáže se mohou v méně podrobném zdroji jevit jako venkovní parkoviště.
- **Ploty.** [Mapa má přednost](../assets/planeta/oploceni.js). Viditelné úseky se přerušují u cest, staveb a branek. U malého domu s odstupem od ulice a travnatým předpolím můžou přibýt krátké úseky s mezerou pro vstup. Jiné odhady sledují obrys školy, zahrady nebo sportoviště. Odhadované ploty jsou průchozí, aby neuzamkly celé okolí. Ani zakreslená branka nezaručuje přístup ve skutečnosti.
- **Chodníky a voda.** [Samostatné pěší cesty](../assets/planeta/chodniky.js) při dostatečném překryvu potlačí nadbytečný chodník na odpovídající straně silnice. U doloženého chodníku lze doplnit šířku, obrubu a materiál. Linie přístavní hrany pomůže vyrovnat pěší část nad hladinou i bez okolních domů. Výšku zídky odhadujeme z okolní souše. Na [molech](../assets/planeta/arealy.js) lze stát nad vodou, včetně míst s proměnlivou hloubkou. [Lodě a vozidla](planeta-zivot.md) jsou herní modely.

Při kontrole v Praze na Hájích se z malého výřezu načetlo 106 linií bariér a 28 bodů vchodů. K budovám se přiřadilo 26 vchodů. V kontrolním výřezu u Labe nebyla žádná taková linie. Absence záznamu neříká, zda na místě skutečně stojí plot. V Londýně a Riu vznikly tribuny nad mapovanými areály podle téhož pravidla.

## Ulice a místa v okolí

[Přiřazení vlastností ulic](../assets/planeta/ulice-data.js) kontroluje druh komunikace, souběh a překrytí většiny délky. Na obrácené ose přehodí strany parkování i chodníků. Když není k dispozici šířka v metrech, může ji odvodit z počtu pruhů. U povrchu rozeznává například asfalt, betonové panely, dlažbu, kostky, štěrk a hlínu. Odstín je odhad. Ustupující či souběžné cesty se stále mohou zaměnit. Zákazy stání, oddělená stání a označení obslužných vjezdů omezují přidávání aut. Zrušené či zavřené parkoviště vyřadíme i v případě, že v jiné vrstvě ještě je. Samotná závora není důkazem zrušení.

U zakresleného oplocení se rozlišují i dřevěné laťky, podezdívky a svislé mříže. Cesta podél hranice nemusí znamenat díru v plotě. Při odhadu krátkého plotu před nízkým domem či chatou pomáhají barvy pokryvu, poloha cesty a vstupu. Ani přesná mapa nezaručuje, že jsou zaznamenané všechny branky.

[Značky míst](../assets/planeta/mista-data.js) se spojují podle typu a polohy. [Rozmístění](../assets/planeta/mista.js) kontroluje terén, vodu, volné místo a blízké ulice. [Modely](../assets/planeta/modely-mist.js) sdílejí síť s ostatní zástavbou. Vybavení v mapě může být zachycené jen přibližně nebo může zcela chybět.

- U tržiště či terasy známe obvykle jen místo nebo obrys. Rozestupy stánků, zboží a slunečníky doplňuje hra. Stejně postupuje u záhonů. U restaurací vyžaduje údaj o venkovním posezení.
- Je-li na dětském hřišti zakresleno vybavení, má přednost. Jinak vybíráme třeba prolézačku nebo houpačku podle volné plochy uvnitř obrysu. Umístění odhadem je označené v poznávání.
- U majáku, stánku, čerpací stanice a velkých atrakcí ověřujeme [vztah k okolní zástavbě](../assets/planeta/obrysy-mist.js). Jednoduchý obrys přístřešku čerpací stanice může dostat místo zdí sloupy a výdejní stojany. U ruského kola hledáme jednotlivé články konstrukce nebo jediný obrys atrakce odpovídající výšky. U nejednoznačných souběhů mohou zůstat části původního modelu.
- Vstup do metra může být ve fasádě či na chodníku. Klesající schody jsou optický efekt, podzemní síť není součástí výřezu. Kolize hlídají boční zábradlí, závory a u doložených půdorysů také stojany či patu majáku. Koše, kontejnery a další drobné vybavení ulice lze procházet.

## Ověření

V kontrolních výřezech z 21. 12. 2026 jsme sledovali i přenos údajů do herní geometrie. V Jokohamě u 139.6328, 35.4546 měla mapa u ruského kola také 112 m vysokou celistvou stavbu. Po zohlednění druhu a výšky už uvnitř kola nestojí věž s okny. Ve Vídni jsme kontrolovali čerpací stanici i vybavení hřiště u Prátru, v Praze Havelské tržiště a vstup do metra a u amerického Portland Head Light umístění majáku na pobřeží. V brooklynském výřezu kolem −73.9835, 40.6719 se podařilo doplnit konkrétní povrch u 679 linií, ani u jedné však nebyla dodatečně nalezena šířka v metrech. Počet linií závisí na dělení mapy a na dostupných vrstvách. Tyto příklady neověřují shodu každého modelu se skutečností.

`node --test tools/test_planeta_mestska_mista.mjs` ověří limity a výběr údajů, vícenásobné značky, povrchy, parkování, branky, překážky, nahrazení obrysů i výsledné trojúhelníky.

`node --test tools/test_planeta_arealy.mjs tools/test_planeta_kotviste.mjs tools/test_planeta_priroda.mjs` ověří mimo jiné směr chodníku, otvor v mole, průchod brankou, obě úrovně detailu areálů, polohu lodí a výpadky podkladů. Výšky, změnu sklonu a nerovnost kolejí porovnáváme [na 22 výřezech](planeta-profily.md).
