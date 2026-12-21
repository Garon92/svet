# Podoba konkrétního místa v Živé planetě

Přistání na glóbu používá stejné vyhodnocení podkladů bez ohledu na stát.
Informace o skutečně využitých vrstvách jsou v nabídce **Data** včetně počtů
půdorysů a zdrojů fotografií. **Poznat** popisuje objekt pod zaměřovačem.
Poloha stěny, barva jejího povrchu i výška mohou mít různé zdroje a přesnost.
Při výpadku služby se dostupné vrstvy skládají samostatně. V režimu bez internetu
nebo se zákazem od rodiče žádný doplněk nevyžaduje externí přenos.

## Půdorysy, části domů a jejich výška

Základem jsou [vektorové dlaždice atlasu](planeta-online.md).
Na webu hru doplňuje vrstva OpenStreetMap Buildings od Esri, mimo Evropu podle
dostupnosti také VIDA. V Česku se porovnávají [údaje ČSÚ a ČÚZK](planeta-podrobnosti.md).
K odhadu zeleně a barvy střech slouží i [Ortofoto ČR](planeta-priroda.md).

### Volitelný místní průzkum

Na lokálním serveru lze k adrese stránky přidat `?pruzkum=overture`.
[Provozovatel určuje připravené PMTiles pouze pro zkoumání dat](https://docs.overturemaps.org/getting-data/cloud-sources/#pmtiles).
Veřejná verze tento přepínač ignoruje a na uvedený archiv se nepřipojuje.
[Čtečka PMTiles v3](../assets/planeta/archiv.js) vyhledá v [otevřeném archivu Overture Maps](https://docs.overturemaps.org/examples/overture-tiles/)
podle Hilbertova pořadí nejvýše šest blízkých dlaždic na úrovni 14.
Tento náhled využívá vydání 2026-12-16.0, vrstvy building a building_part.
[Sloučení](../assets/planeta/overture.js) na hranici dlaždice rozřízne původní budovy,
aby po přidání podrobnější vrstvy nevznikly dva domy na sobě. Pokud části pokrývají
většinu půdorysu, vynechá společný plášť. Na hranicích, u překrývajících se částí
nebo při změně vydání mohou vzniknout švy. Neúspěšná či mimořádně řídká dlaždice
ponechá původní půdorysy. Tři připravené balíčky zachovávají místní síť ulic a budov.

© OpenStreetMap contributors, Overture Maps Foundation. [Zdroje a jejich licence](https://docs.overturemaps.org/attribution/)
zahrnují [OpenStreetMap](https://www.openstreetmap.org/copyright), Microsoft ML Buildings
a Google Open Buildings. Vektorové podklady a odvozenou databázi zástavby poskytujeme
pod [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
[Postup sestavení budov](../assets/planeta/zastavba.js) i [modelování střech](../assets/planeta/strechy.js)
je dostupný ve zdrojovém kódu.

[Údaj o výšce a patrech](planeta-budovy.md) má přednost před odhady.
Kde chybí výška, zkoušíme v Česku [DMP OK od ČÚZK](planeta-podrobnosti.md)
i u budov se zapsaným počtem podlaží. S počtem podlaží pomáhá registr ČSÚ.
U budov bez obou údajů v pokrytých zemích lze použít také [Google Open Buildings Temporal](planeta-podrobnosti.md).
Kde chybí i tyto podklady, lze využít [výškovou a populační síť](../assets/planeta/vysky-domu.js)
Evropské komise, JRC, v kroku tří úhlových vteřin. To je přibližně 93 m
v severojižním směru. Východozápadní rozměr se zmenšuje se zeměpisnou šířkou.

- [GHS-BUILT-H R2023A](https://doi.org/10.2905/85005901-3A49-48DD-9D19-6261354F56FE)
  © Evropská unie, JRC, Pesaresi a Politis (2023), CC BY 4.0. Průměrná výška
  místní zástavby pro rok 2018 se kombinuje s údaji okolních domů a velikostí
  půdorysu. Kůlna tak nepřevezme výšku sousedního věžáku.
- [GHS-POP R2023A](https://doi.org/10.2905/2FF68A52-5B5B-4A22-8F40-C41DA8332CFE)
  © Evropská unie, JRC, Schiavina, Freire, Carioli a MacManus (2023), CC BY 4.0.
  Hustota obyvatel v roce 2020 je odvozena z počtu osob v okolí 3 × 3 buněk.
  Hra ji promítá do [odhadu ruchu](planeta-zivot.md) společně s denní dobou, cestami,
  pěšími plochami a zastávkami. Poloha chodců, provoz a parkování jsou simulované.

## Povrch, vegetace a barva střech

[ESA WorldCover](https://esa-worldcover.org/en/data-access) poskytuje přes Terrascope
barevný kompozit Sentinel-2 z roku 2021 o rozlišení přibližně 10 m.
© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021)
processed by ESA WorldCover consortium. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
[Zpracování](../assets/planeta/snimky.js) váží barvu podle povrchu, snižuje vliv
stínů a ponechává sníh i skály. U větších střech vyžaduje nejméně dva přijatelné
vzorky uvnitř obrysu mimo dvory. Malé střechy mohou sdílet pixel s ulicí nebo stromy.
Měřítko hry neznamená centimetrovou přesnost podkladů.
[Zdroje GLAD a ESA pro vegetaci](planeta-porost.md) popisují výšky korun i jejich meze.

## Jak používáme pouliční fotografie

[Panoramax](https://docs.panoramax.fr/federated-catalog/) umožňuje hledat snímky v okolí.
[Průzkum](../assets/planeta/fotopruskum.js) vybírá z nejvýše 48 záznamů až sedm
snímků z povolených serverů s uvedenou použitelnou licencí, autorem, směrem a úhlem záběru.
Na výkonnějších zařízeních může při pobytu v místě přibýt jeden sousední výřez katalogu a nejvýše čtyři další pohledy.
Uživateli zobrazuje autora, licenci, rok a odkaz na metadata v panelu **Data**.
Fotografie se do atlasu ani herní scény nevkládají. Zpracování probíhá ve workeru na zařízení.
Odvozené údaje o průčelích a okolí zveřejňujeme jako otevřená data pod ODbL 1.0 v souladu
s [podmínkami federovaného katalogu](https://docs.panoramax.fr/federated-catalog/).

Paprsek z místa pořízení snímku najde první viditelnou stěnu. Pro odstín využíváme
medián světlejších málo členitých ploch nad úrovní očí. Z více pozorovaných fasád
lze obohatit místní paletu. Záznam v mapě má vždy přednost.
[Kalibrace fotoaparátu](planeta-fotokalibrace.md) upravuje náklon,
směr i polohu podle viditelných přímek, obrysů budov a shody pohledů.
Z výšky přechodu mezi domem a oblohou lze porovnáním několika
pohledů určit výšku průčelí. U sálů se zkoumá i poloha římsy.
[Rekonstrukce ze série](planeta-rekonstrukce.md) popisuje podmínky,
zdroje chyb, místní předvýpočet a kontrolu na vynechaných fotografiích.
GPS může být nepřesná, záběry zastaralé, výhled zakrytý a fotoaparát nakloněný.

Průzkum dále zkouší odhadnout odstín cest a náměstí. Z malých ploch pod
horizontem vyřadí vegetaci, přepaly i silné hrany. Pomáhají pouze dva
podobné pohledy na stejný druh povrchu z poloh 5 až 49 metrů od sebe.
Vliv barvy klesá do nuly ve vzdálenosti 42 metrů. Neurčujeme podle ní
trasu ulice a neodstraňujeme doložený materiál povrchu. Výpočet může zkreslit
zaparkované auto, stín či prudký sklon ulice.

[Měření jednotlivých stěn](planeta-fotodomy.md) určuje polohu a rozměry
otvorů i barevné plochy přímo pro příslušnou hranu půdorysu.
Pro neúplná měření zůstávají následující základní odhady.

[Analýza průčelí](../assets/planeta/okenni-rytmus.js) promítne stejný náhled na rovinu
viditelné části stěny. Pracuje s obrazem 512 × 320 bodů. Převzorkování na pravidelnou
mřížku po 20 cm slouží k porovnání rozestupů a neudává přesnost měření.
Oblohu a zelené listy z porovnání vyřadíme.

- Zřetelné tmavší výplně mezi světlejšími pásy napovědí šířku oken vůči zdi
  a někdy i odstín. Na určení rozteče hledáme pravidelný vzor nebo tři podobné otvory.
- Pro umístění konkrétních os do modelu musí mít kamery odstup aspoň 5 m, uváděnou
  odchylku polohy nejvýše 6 m a vidět tutéž hranu půdorysu. Rozteče se mohou lišit
  nejvýše o 13 % a polohy nejméně dvou os musí souhlasit do 40 cm. Čísla určují
  podmínky shody. I při splnění podmínek mohou záběry zachytit například řadu stínů.
- U podobných domů do 85 m přebíráme jen poměry a rytmus, když se shodují alespoň
  dvě průčelí. V **Datech** se uvádějí jednotlivé počty odděleně.
- Dva či více snímků mohou napovědět podíl zeleně v ulici. Upravujeme jím jen hustotu
  vegetace v okolí, kde chybí jemná mapa korun. Při průniku více pohledů lze navíc odhadnout
  jednotlivé koruny, keře i živé ploty. Hra kontroluje jejich umístění také
  podle terénu, cest a staveb. Chybějící údaje doplní model čtvrti a místní vegetace.

## Přenos, soukromí a ověření

Střed dotazu na kompozit zaokrouhlujeme na 0,004°. Pro katalog fotek má
mřížka krok 0,001° a strana dotazu měří asi 210 m. Služby tak
mohou určit prohlíženou oblast. Adresy snímků jsou omezené na vybrané veřejné
servery Panoramaxu. Dotazy jsou bez přihlašovacích údajů. Při aktivním nastavení
prohlížeče Save-Data vynecháváme fotky a GHSL. Načítání podkladů probíhá souběžně.

| Doplněk výřezu | Strop požadavků na data | Lhůta |
| --- | ---: | ---: |
| Overture při místním vývoji | 3,6 MB | 4,25 s |
| OpenStreetMap Buildings od Esri | 850 kB | 3,1 s |
| VIDA | 1,45 MB | 3,1 s |
| Ortofoto ČR | 770 kB | 3,1 s |
| GHS-BUILT-H a GHS-POP | každá vrstva 1,599 MB | 1,9 s |
| GLAD a WorldCover | 2,3 MB a 430 kB | 2,5 s |
| Barevný kompozit | 680 kB | 3 s |
| Panoramax při přistání | katalog 750 kB a až 7 snímků, každý SD do 625 kB, případný náhradní perspektivní náhled do 145 kB | 3,8 s |
| Panoramax při doplnění na pozadí | katalog 750 kB a až 4 snímky SD do 950 kB, případný náhradní perspektivní náhled do 145 kB | 6,5 s |

Další samostatné rozpočty a přípravu rejstříků popisují [podrobné vrstvy](planeta-podrobnosti.md).

V dotykovém či úsporném režimu bereme u perspektivních záběrů pouze náhledy.
Při požadavku prohlížeče na úsporu dat se celé pouliční měření vynechá.
Po první fázi může na stejné stránce zůstat nejvýše dvanáct číselných rekonstrukcí
po dobu třiceti minut. Při shodě středu výřezu se před použitím kontrolují půdorysy domů.
Během pobytu se nemění poloha kmenů ani výška domů pod nohama hráče.

Malé náhledy panoramat ukazují jen část ulice. Pro záběr se zorným úhlem 360°
proto načítáme variantu SD a kontrolujeme poměr stran 2 : 1. Pokud překročí limit
nebo poměr nesedí, záběr vynecháme. U běžných fotografií musí poměr stran
náhledu odpovídat údajům fotoaparátu. Povolujeme odchylku do 8 %.

[Mezipaměť výřezů](../assets/planeta/vyrezy.js) uchovává jen části veřejných
verzovaných mapových souborů (cílově do 28 MiB a 112 bloků, nejvýše týden do obnovy).
Při čtení velkého souboru vyžaduje částečnou odpověď HTTP 206 a přesnou délku.
Při chybějící podpoře zůstane základní mapa. Snímky z ulic do této mezipaměti neukládáme.

Lokální testy spustí `node --test tools/test_planeta*.mjs`.
[Průřez](../tools/test_planeta_prurez.cjs) v Chromiu střídá čtyři náhodné body
na pevnině se čtyřmi náhodnými místy poblíž měst z atlasu. Používá skutečná
data ze sítě. Proměnná `PLANETA_SEED` určuje losování, `PLANETA_URL` adresu
testované aplikace a volitelná `PLANETA_FOTO` existující složku pro kontrolní záběry.
