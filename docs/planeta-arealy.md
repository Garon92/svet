# Sportoviště, parkoviště a oplocení v Živé planetě

Volba **Přistát tady** používá pro všechna místa stejný postup. Rozhodují druh, rozměry a poloha objektů vůči okolí. Dva sousední výřezy se mohou lišit pokrytím, stářím podkladů i tím, které vrstvy se stihly načíst. Karta **Mapa a odhady** vysvětluje, co je převzaté a co dopočítané. Funkce **Poznat** popisuje i jednotlivé objekty.

## Zdroje

Všechny zde popsané vrstvy vycházejí z [OpenStreetMap](https://www.openstreetmap.org/copyright), © OpenStreetMap contributors, ODbL 1.0. Překryv dvou vrstev tak sám o sobě nepotvrzuje správnost údaje. Pokud zdroj změní schéma nebo není dostupný, příslušné detaily mohou chybět.

| Zdroj | Použití při přistání | Omezení |
| --- | --- | --- |
| [OpenFreeMap](https://openfreemap.org/) a [schéma OpenMapTiles](https://openmaptiles.org/docs/schema/) | Z již načtených dlaždic vybíráme účely ploch, mola, přístaviště, sportovní areály a hranice pozemků. | Ořez obrysu na dlaždici může rozdělit sportoviště. Podél samotného řezu plot nevzniká. |
| [OpenStreetMap Leisure Areas, Esri](https://www.arcgis.com/home/item.html?id=4740fdbc0d514d7a927166d8781000b0) | Jeden regionální dotaz na čtverec o straně 2,2 km. Obrysy, druh sportu, povrch, zastřešení a oplocení. | Do 550 záznamů a 650 000 bajtů. U společného hřiště se bere první uvedený sport. |
| [OSM France](https://www.openstreetmap.fr/usage/) přes Overpass | Jeden dotaz na čtverec o straně 1,16 km. Linie plotů, bran, zdí, zábradlí a nábřeží, vchody, parkování, chodníky a kotviště. | Do 1 800 prvků a 1 120 000 bajtů. Mezi dotazy v téže otevřené stránce musí uplynout alespoň 6 s. Při rychlém letu se proto vrstva může vynechat. |
| [VersaTiles](https://versatiles.org/terms/) a [schéma Shortbread](https://shortbread-tiles.org/schema/1.1/) | Jediná dlaždice úrovně 14 obsahující bod přistání. Vybíráme jen plochy parkovišť. | Do 1 250 000 bajtů. Pokrytí končí na okraji dlaždice. Podrobnější obrys z Overpass dostává přednost. |

Tři doplňkové požadavky běží souběžně se zbývajícími podklady a mají společný časový limit 3,05 s. Hra je při neúspěchu neopakuje. Vynechá je při zákazu internetu, při práci bez sítě, v úsporném režimu přenosu dat a u předem připravených míst. Provozovatelé dostávají číslo mapové dlaždice nebo obálku kolem bodu zaokrouhleného na 0,004°. Z oblasti lze poznat přibližné místo. Požadavky nepřikládají cookies, pro OSM France a VersaTiles povolují doménu webu jako odkazující stránku. Z odpovědí do modelu nepřebíráme jména ani adresy. Aplikace tyto tři odpovědi samostatně nearchivuje.

## Jaké podrobnosti vzniknou

- **Hřiště a stadiony.** [Orientace plochy](../assets/planeta/sport.js) se počítá z nejmenšího opsaného obdélníku. Uvnitř dostatečně pravidelného obrysu se odhadnou lajny, branky, koše nebo počet kurtů. Ovál může dostat rovnoběžné dráhy. Samotné fotbalové hřiště k přidání tribun nestačí. Potřebujeme obrys stadionu nebo velký prstenec kolem hřiště. Řady, schody, zastřešení a přístupové otvory jsou modelované. Uličky mají při chůzi stupně vysoké nejvýš 18 cm. [Sportovní haly](planeta-budovy.md) čerpají i z údajů o stavbě.
- **Parkování.** Z obrysu vynecháváme ostrovy a zjevné překážky. Vyznačené průjezdy vedou [rozvržení stání](../assets/planeta/zivot-stani.js). Při chybějících údajích pomáhá orientace nejdelší hrany. Hra používá pro čáry i zaparkovaná auta tatáž místa. Nezná aktuální obsazenost a některé garáže se mohou v méně podrobném zdroji jevit jako venkovní parkoviště.
- **Ploty.** [Mapa má přednost](../assets/planeta/oploceni.js). Viditelné úseky se přerušují u cest, staveb a branek. U malého domu s odstupem od ulice a travnatým předpolím můžou přibýt krátké úseky s mezerou pro vstup. Jiné odhady sledují obrys školy, zahrady nebo sportoviště. Odhadované ploty jsou průchozí, aby neuzamkly celé okolí. Ani zakreslená branka nezaručuje přístup ve skutečnosti.
- **Chodníky a voda.** [Samostatné pěší cesty](../assets/planeta/chodniky.js) při dostatečném překryvu potlačí nadbytečný chodník na odpovídající straně silnice. U doloženého chodníku lze doplnit šířku, obrubu a materiál. Linie přístavní hrany pomůže vyrovnat pěší část nad hladinou i bez okolních domů. Výšku zídky odhadujeme z okolní souše. Na [molech](../assets/planeta/arealy.js) lze stát nad vodou, včetně míst s proměnlivou hloubkou. [Lodě a vozidla](planeta-zivot.md) jsou herní modely.

Při kontrole v Praze na Hájích se z malého výřezu načetlo 106 linií bariér a 28 bodů vchodů. K budovám se přiřadilo 26 vchodů. V kontrolním výřezu u Labe nebyla žádná taková linie. Absence záznamu neříká, zda na místě skutečně stojí plot. V Londýně a Riu vznikly tribuny nad mapovanými areály podle téhož pravidla.

## Ověření

`node --test tools/test_planeta_arealy.mjs tools/test_planeta_kotviste.mjs tools/test_planeta_priroda.mjs` ověří mimo jiné směr chodníku, otvor v mole, průchod brankou, obě úrovně detailu areálů, polohu lodí a výpadky podkladů. Výšky, změnu sklonu a nerovnost kolejí porovnáváme [na 22 výřezech](planeta-profily.md).
