# Sportoviště, parkoviště a oplocení v Živé planetě

Volba **Přistát tady** používá pro všechna místa stejný postup. Rozhodují druh, rozměry a poloha objektů vůči okolí. Dva sousední výřezy se mohou lišit pokrytím, stářím podkladů i tím, které vrstvy se stihly načíst. Karta **Mapa a odhady** vysvětluje, co je převzaté a co dopočítané. Funkce **Poznat** popisuje i jednotlivé objekty.

## Zdroje

Všechny zde popsané vrstvy vycházejí z [OpenStreetMap](https://www.openstreetmap.org/copyright), © OpenStreetMap contributors, ODbL 1.0. Překryv dvou vrstev tak sám o sobě nepotvrzuje správnost údaje. Pokud zdroj změní schéma nebo není dostupný, příslušné detaily mohou chybět.

| Zdroj | Použití při přistání | Omezení |
| --- | --- | --- |
| [OpenFreeMap](https://openfreemap.org/) a [schéma OpenMapTiles](https://openmaptiles.org/docs/schema/) | Z již načtených dlaždic vybíráme účely ploch, mola, přístaviště, sportovní areály a hranice pozemků. | Ořez obrysu na dlaždici může rozdělit sportoviště. Podél samotného řezu plot nevzniká. |
| [OpenStreetMap Leisure Areas, Esri](https://www.arcgis.com/home/item.html?id=4740fdbc0d514d7a927166d8781000b0) | Jeden regionální dotaz na čtverec o straně 2,2 km. Obrysy, druh sportu, povrch, zastřešení a oplocení. | Do 550 záznamů a 650 000 bajtů. U společného hřiště se bere první uvedený sport. |
| [OSM France](https://www.openstreetmap.fr/usage/) přes Overpass | Jeden dotaz na čtverec o straně 1,16 km. Bariéry, vchody, průchody, nábřeží, kotviště, parkování, vlastnosti ulic, lampy, vybavení míst, polohy komínů a vybrané vlastnosti staveb. Vodopády hledáme ve čtverci o straně 2,3 km. | Do 1 800 prvků a 1 120 000 bajtů. Skupiny mají vlastní limity, například až 440 linií bariér, 118 průchodů, 20 vodopádů, 8 komínů a 34 záznamů o architektuře. Když server selže nebo 1,6 s mlčí, stejný dotaz dostane [Private.coffee](https://overpass.private.coffee/) a po něm [overpass-api.de](https://overpass-api.de/). Mezi dotazy v téže otevřené stránce musí uplynout alespoň 6 s. Při rychlém letu se proto vrstva může vynechat. |
| [VersaTiles](https://versatiles.org/terms/) a [schéma Shortbread](https://shortbread-tiles.org/schema/1.1/) | Všechny dlaždice úrovně 14, které zasahují do výřezu, nejvýš devět. Každá přispěje jen tím, co leží uvnitř ní. Vybíráme i obrysy dětských hřišť a veřejných areálů, polohy hřišť, parkoviště, pěší tunely a vlastnosti ulic. | Do 1 250 000 bajtů na dlaždici, dohromady to bývá 0,5 až 2,5 MB. Podrobnější obrys z Overpass dostává přednost. |

Tyto doplňkové požadavky běží souběžně se zbývajícími podklady a mají společnou lhůtu 3,05 s, u sousedního výřezu chystaného za letu 6 s, která se na pomalé síti [prodlouží](planeta-online.md#limity-pro-jedno-přistání). Hra je při neúspěchu neopakuje. Vynechá je při zákazu internetu, při práci bez sítě, v úsporném režimu přenosu dat a u předem připravených míst. Provozovatelé dostávají číslo mapové dlaždice nebo obálku kolem bodu zaokrouhleného na 0,004°. Z oblasti lze poznat přibližné místo. Požadavky nepřikládají cookies, pro OSM France a VersaTiles povolují doménu webu jako odkazující stránku. Z odpovědí do modelu nepřebíráme adresy ani jména, jen název vodopádu. Aplikace tyto odpovědi samostatně nearchivuje.

## Jaké podrobnosti vzniknou

- **Hřiště a stadiony.** [Orientace plochy](../assets/planeta/sport.js) se počítá z nejmenšího opsaného obdélníku. Uvnitř dostatečně pravidelného obrysu se odhadnou lajny, branky, koše nebo počet kurtů. Ovál může dostat rovnoběžné dráhy. Samotné fotbalové hřiště k přidání tribun nestačí. Potřebujeme obrys stadionu nebo velký prstenec kolem hřiště. Řady, schody, zastřešení a přístupové otvory jsou modelované. Uličky mají při chůzi stupně vysoké nejvýš 18 cm. Ochozy a věže uvnitř obrysu patří ke stadionu, nedostanou proto okna bytů. Prstenec, který v mapě visí ve vzduchu, podepřou sloupy. [Sportovní haly](planeta-budovy.md) čerpají i z údajů o stavbě.
- **Líc plochy.** Obkreslovači map vedou obrys jednou po směru hodin a jindy proti němu. Hra ho proto [srovná](../assets/planeta/arealy.js), aby trávník, parkoviště i dráha měly líc vzhůru. Plocha otočená rubem byla tmavá a zastiňovala sama sebe v jemných čárkách.
- **Parkování.** Z obrysu vynecháváme ostrovy a zjevné překážky. Vyznačené průjezdy vedou [rozvržení stání](../assets/planeta/zivot-stani.js). Při chybějících údajích pomáhá orientace nejdelší hrany. Hra používá pro čáry i zaparkovaná auta tatáž místa. Označená podzemní garáž potlačí méně určitý obrys venkovního parkoviště. U velkých ploch z dlaždic Shortbread se při pochybnostech vyžaduje příjezd do plochy. Na náměstí v Lyonu tak přestala vznikat stání na pěších cestách. Parkoviště bez zakreslených příjezdů se tím může vynechat. Hra nezná aktuální obsazenost.
- **Ploty.** [Mapa má přednost](../assets/planeta/oploceni.js). Viditelné úseky se přerušují u cest, staveb a branek. U samostatného malého domu s odstupem od ulice a travnatým předpolím mohou přibýt krátké úseky s mezerou pro vstup. Odhad ustoupí zakreslenému oplocení. Další odhady využívají například školní nebo sportovní areál. Samotná hranice zahrady k vytvoření plotu nestačí. Odhadované ploty jsou průchozí, aby neuzamkly celé okolí. Ani zakreslená branka nezaručuje přístup ve skutečnosti.
- **Chodníky a voda.** [Samostatné pěší cesty](../assets/planeta/chodniky.js) při dostatečném překryvu potlačí nadbytečný chodník na odpovídající straně silnice. U doloženého chodníku lze doplnit šířku, obrubu a materiál. Linie přístavní hrany pomůže vyrovnat pěší část nad hladinou i bez okolních domů. Výšku zídky odhadujeme z okolní souše. Na [molech](../assets/planeta/arealy.js) lze stát nad vodou, včetně míst s proměnlivou hloubkou. [Lodě a vozidla](planeta-zivot.md) jsou herní modely.

Při kontrole v Praze na Hájích se z malého výřezu načetlo 106 linií bariér a 28 bodů vchodů. K budovám se přiřadilo 26 vchodů. V kontrolním výřezu u Labe nebyla žádná taková linie. Absence záznamu neříká, zda na místě skutečně stojí plot. V Londýně a Riu vznikly tribuny nad mapovanými areály podle téhož pravidla.

## Ulice a místa v okolí

[Přiřazení vlastností ulic](../assets/planeta/ulice-data.js) kontroluje druh komunikace, souběh a překrytí většiny délky. Dříve přicházely jen z dlaždice, ve které leží místo přistání, a velká část okolí zůstala bez nich. Teď se čtou pro celý výřez (24. 12. 2026): povrch zná hra v Praze u 4 006 z 5 323 ulic místo 1 297, v New Yorku u 2 394 místo 1 316 a v Nairobi u 624 místo 413, parkovišť je v Praze 497 místo 138. Na obrácené ose přehodí strany parkování i chodníků. Když není k dispozici šířka v metrech, může ji odvodit z počtu pruhů. U povrchu rozeznává například asfalt, betonové panely, dlažbu, kostky, štěrk a hlínu. Odstín je odhad. Ustupující či souběžné cesty se stále mohou zaměnit. Zákazy stání, oddělená stání a označení obslužných vjezdů omezují přidávání aut. Zrušené či zavřené parkoviště vyřadíme i v případě, že v jiné vrstvě ještě je. Samotná závora není důkazem zrušení.

U zakresleného oplocení se rozlišují i dřevěné laťky, podezdívky a svislé mříže. Zmínka o graffiti či nástěnné malbě může ovlivnit vzhled zdi. Uchováme jen příznak a kresbu vytvoří hra. Cesta podél hranice nemusí znamenat díru v plotě. Při odhadu krátkého plotu před nízkým domem či chatou pomáhají barvy pokryvu, poloha cesty a vstupu. Ani přesná mapa nezaručuje, že jsou zaznamenané všechny branky.

[Značky míst](../assets/planeta/mista-data.js) se spojují podle typu a polohy. [Rozmístění](../assets/planeta/mista.js) kontroluje terén, vodu, volné místo a blízké ulice. [Modely](../assets/planeta/modely-mist.js) sdílejí síť s ostatní zástavbou. Vybavení v mapě může být zachycené jen přibližně nebo může zcela chybět.

- U tržiště či terasy známe obvykle jen místo nebo obrys. Rozestupy stánků, zboží a slunečníky doplňuje hra. Stejně postupuje u záhonů. U restaurací vyžaduje údaj o venkovním posezení.
- U [dětského hřiště](../assets/planeta/detska-hriste.js) se nejprve zkouší umístit přímo zapsané vybavení. Tři umístěné prvky stačí, aby hra další nepřidávala. K jednomu či dvěma přidá nejvýše tři. U prázdného obrysu odhaduje až devět prvků podle plochy po odečtení otvorů. Zkouší více směrů a rozestupů a kontroluje půdorysy sousedních atrakcí. Mezi modely jsou i lanová pyramida, pružinové houpadlo, zapuštěná trampolína a kladina. Samostatný bod bez obrysu dovolí odhadnout jedinou atrakci. Odhady jsou v poznávání rozlišené.
- U majáku, stánku, čerpací stanice a velkých atrakcí ověřujeme [vztah k okolní zástavbě](../assets/planeta/obrysy-mist.js). Jednoduchý obrys přístřešku čerpací stanice může dostat místo zdí sloupy a výdejní stojany. U ruského kola hledáme jednotlivé články konstrukce nebo jediný obrys atrakce odpovídající výšky. U nejednoznačných souběhů mohou zůstat části původního modelu.
- Vstup do metra může být ve fasádě či na chodníku. Klesající schody jsou optický efekt, podzemní síť není součástí výřezu. Kolize hlídají boční zábradlí, závory a u doložených půdorysů také stojany či patu majáku. Koše, kontejnery a další drobné vybavení ulice lze procházet.

## Ověření

V kontrolních výřezech z 21. 12. 2026 jsme sledovali i přenos údajů do herní geometrie. V Jokohamě u 139.6328, 35.4546 měla mapa u ruského kola také 112 m vysokou celistvou stavbu. Po zohlednění druhu a výšky už uvnitř kola nestojí věž s okny. Ve Vídni jsme kontrolovali čerpací stanici i vybavení hřiště u Prátru, v Praze Havelské tržiště a vstup do metra a u amerického Portland Head Light umístění majáku na pobřeží. V brooklynském výřezu kolem −73.9835, 40.6719 se podařilo doplnit konkrétní povrch u 679 linií, ani u jedné však nebyla dodatečně nalezena šířka v metrech. Počet linií závisí na dělení mapy a na dostupných vrstvách. Tyto příklady neověřují shodu každého modelu se skutečností.

`node --test tools/test_planeta_mestska_mista.mjs` ověří limity a výběr údajů, vícenásobné značky, povrchy, parkování, branky, překážky, nahrazení obrysů i výsledné trojúhelníky.

`node --test tools/test_planeta_arealy.mjs tools/test_planeta_kotviste.mjs tools/test_planeta_priroda.mjs` ověří mimo jiné směr chodníku, otvor v mole, průchod brankou, obě úrovně detailu areálů, polohu lodí a výpadky podkladů. Výšky, změnu sklonu a nerovnost kolejí porovnáváme [na 22 výřezech](planeta-profily.md).

### Jak se změnila okolí na stejných vstupech

Dne 21. 12. 2026 jsme porovnali postup z revize `d9264d20` s novým na šesti uložených výřezech. Použili jsme stejné budovy, hranice, cesty a výškový profil. U [průchodů](planeta-budovy.md#pěší-průchody) počítáme jednotlivé otvory v půdorysech. Potom jsme po 37 cm prošli osu každého nového i zachovaného otvoru přes kolizní model. Některé osy zablokovala sousední stavba. Ani průchozí model nepotvrzuje skutečný veřejný přístup.

U vybavení a oplocení jsme porovnávali pouze rozmísťování. V obou variantách byly pro tento dílčí test vypnuté kontroly vody, blízkosti ulic a typu okolního porostu. Nové zdroje obrysů hřišť a os průchodů ani podloubí tabulka nezahrnuje.

| Místo, délka a šířka | Otvory před → po | Průchozí po úpravě | Herní prvky před → po | Odhadnuté oplocení v m před → po |
| --- | ---: | ---: | ---: | ---: |
| Háje, 14.52521, 50.0318 | 10 → 12 | 10 | 314 → 415 | 13 817 → 5 972 |
| Praha, 14.4207, 50.0872 | 36 → 78 | 77 | 104 → 151 | 9 676 → 2 415 |
| Vídeň, 16.3947, 48.2166 | 62 → 74 | 71 | 296 → 434 | 11 169 → 3 626 |
| Brooklyn, −73.9835, 40.6719 | 0 → 0 | 0 | 152 → 188 | 5 660 → 2 455 |
| Jokohama, 139.6328, 35.4546 | 12 → 12 | 11 | 15 → 27 | 8 518 → 1 886 |
| São Paulo, −46.65798, −23.5648 | 18 → 18 | 18 | 2 → 4 | 3 774 → 451 |

Počet modelů sám o sobě neměří věrnost. Přírůstek vybavení tvoří převážně odhady. V tomto výřezu Brooklynu chyběl použitelný podklad pro průchod a v São Paulu zůstalo vybavení velmi řídké.

### Kontrola běžného načtení

Se všemi třemi doplňkovými zdroji a zapnutými kontrolami dal tentýž střed Prahy 91 otvorů, z toho 51 s přímým údajem o průchodu, a dvě podloubí. V okolí bylo 27 cílů dětských hřišť se třemi přímo zakreslenými a 136 odhadnutými prvky. Hra sestavila 8 255 m oplocení podle mapy a 1 926 m odhadem. Ve Vídni vzniklo 79 otvorů, z toho 16 s přímým údajem, jedno podloubí a 64 cílů hřišť s 32 zakreslenými a 363 odhadnutými prvky. Oplocení měřilo 12 968 m podle mapy a 3 330 m odhadem.

Jediná cesta může otevřít několik sekcí. Do nabídky cílů v okolí vybíráme nejvýše 256 míst dohromady. Blízké cíle slučujeme a u průchodů kontrolujeme průchodnost. V Praze zůstalo 90 cílů průchodů, ve Vídni 73. Počty závisejí na dostupnosti služeb a verzi dat.

Pro vlastní opakování s místním serverem a Playwrightem s Chromiem slouží `PLANETA_URL=http://127.0.0.1:8762/ node tools/mereni_planeta_okoli.cjs praha viden`. [Skript](../tools/mereni_planeta_okoli.cjs) postupně načte vybrané výřezy. Bez argumentů jen vypíše nabídku. Kontroly rozmístění, kolizí a zobrazení bez internetu spustí `node --test tools/test_planeta_hriste_ploty.mjs tools/test_planeta_detaily_domu.mjs`.
