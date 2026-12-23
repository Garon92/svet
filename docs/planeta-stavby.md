# Známé stavby, přístřešky a domy přes sebe

Úřední evidence budov mají jen některé země. O muzeích, divadlech, radnicích, školách a památkách ale mapa
a Wikidata vědí hodně po celém světě. Hra proto veze vlastní soubor s 346 tisíci staveb a nemusí se při přistání
nikoho ptát.

## Co v souboru je

[build_planeta_stavby.py](../tools/build_planeta_stavby.py) vybírá budovy, které v OpenStreetMap mají odkaz na
Wikidata, architektonický sloh nebo hrázděné zdivo. Stav k 23. 12. 2026:

| Údaj | Počet staveb |
| --- | --- |
| Účel (muzeum, divadlo, radnice, škola, vila…) | 262 tisíc |
| Památková ochrana | 198 tisíc |
| Počet pater | 127 tisíc |
| Rok stavby | 116 tisíc |
| Sloh | 71 tisíc |
| Tvar střechy | 53 tisíc |
| Barva střechy | 21 tisíc |
| Stavivo | 18 tisíc |

Kostely, hrady a věže v souboru nejsou, mají [vlastní pravidla](planeta-budovy.md). Rok z Wikidat bývá u školy nebo
knihovny rokem založení instituce, ne domu. Bereme ho proto jen u staveb se známým slohem. U muzeí, divadel, hotelů
a kin platí i tehdy, když je starší než 1932 nebo jde o velkou nechráněnou stavbu z doby po roce 1946.

Data leží ve 128 souborech ve složce `data/planeta/stavby/`, dohromady 2,7 MB. Jedno přistání stáhne jeden až dva,
každý má nejvýš 30 kB.

## Jak se údaj dostane ke správnému domu

Čísla prvků se v mapových dlaždicích liší od mapy. Stavbu proto pozná těžiště půdorysu a jeho plocha: těžiště se smí
lišit nejvýš o 16 metrů, u menších domů méně, a plocha asi o polovinu. Každý údaj dostane jen jeden dům.

Muzeum složené z mnoha dílů má v mapě společný obrys. Rok a účel dostanou všechny díly uvnitř, výšku a počet pater ne.
Díl bez údajů se připojí i tehdy, když nad známou stavbou visí nebo se jí dotýká a má v mapě stejnou barvu
(Guggenheimovo muzeum v Bilbau, NEMO v Amsterdamu).

Údaj z úřední evidence nebo podrobnější mapy má přednost. Známý účel nahradí jen obecné označení jako „veřejná budova“
nebo „kanceláře“.

## Co se podle toho změní

- **Stará veřejná budova** (do roku 1945 nebo památka) má okna a římsy místo slepých stěn. Platí to i pro malá městská
  muzea, která sídlí v běžných domech.
- **Nové muzeum nebo divadlo** má velké plochy bez oken, prosklené přízemí a úzké svislé pásy skla. Skleněná stavba
  je prosklená celá (Centre Pompidou).
- **Staré divadlo** vyšší než 22 metrů má vysokou střechu nad hledištěm, ne další patra oken. Reprezentační patra mají
  5,5 metru.
- **Tenká slupka kolem domu** zbude v mapě, když se od budovy odečtou její části. Jako zeď od země by zakryla skutečné
  průčelí, proto zmizí. Když je vyšší než dům za ní, zůstane jen část nad střechou. V New Yorku takhle zmizelo přes
  sto tisíc metrů čtverečních falešných stěn, v Praze holá zeď před Muzeem hlavního města.
- **Nová opera nebo muzeum v barvě skla** je prosklené i bez uvedeného staviva.
- **Neznámé muzeum** mimo Spojené státy má okna jako jiná veřejná budova. Slepé stěny mu zůstanou, jen když mapa
  uvádí sklo, kov, beton nebo barvu skla.
- **Kino nebo divadlo ve vysokém domě** zabírá jen pár pater, zbytek domu má okna. Totéž platí pro parkoviště v domě
  vyšším než 32 metrů a pro stavby, které mapa pořád vede jako rozestavěné.
- **Velká budova bez výšky** dostane výšku podle družicového měření uvnitř svého půdorysu. Přírodovědné muzeum
  v Londýně mělo dřív pět metrů.
- **Tmavě zlatá barva** z mapy se tlumí na pískovec. Národní divadlo v Praze bylo celé zlaté.

## Hrázděné domy

Mapa jich na celém světě zná jen asi 14 tisíc. Ve starých jádrech německých, alsaských, normandských nebo anglických
měst je proto doplňuje odhad: asi padesát [oblastí a měst](../assets/planeta/kraje.js) s podílem do 50 %. Města vybombardovaná za
války (Hannover, Frankfurt, Kolín) mají podíl nízký a Berlín žádný. Odhad se týká jen menších domů ve staré zástavbě,
u kterých mapa neuvádí novější rok, jiné stavivo ani plochou střechu. Trámy kreslí shader: sloupky vedle oken, prahy,
šikmé vzpěry a ondřejské kříže. Podíly jsou náš odhad, ne sčítání.

## Přístřešky

Nástupiště, zastávka, čerpací stanice nebo krytý trh mají v mapě značku „jen střecha“. Hra z nich dřív stavěla plné
betonové bloky. Teď mají střechu na [sloupcích](../assets/planeta/pristresky.js) a dá se pod nimi projít. Výšku mapa
většinou nezná, odhaduje se podle plochy od 2,65 do 5,4 metru. Úzké nástupiště má jednu řadu sloupů uprostřed.
Poloha sloupků je odhad.

Kůlna nebo stánek do 45 m² bez výšky měří 2,5 až 3,4 metru místo pěti.

## Domy přes sebe

Mapa někdy kreslí menší dům přes větší, třeba muzeum uvnitř půdorysu milánské Scaly. Dvě průčelí se pak ve stejné
rovině prolínala. [Nižší dům](../assets/planeta/prekryvy.js) se teď schová ve vyšším a z vyššího zůstane část nad
střechou. V Praze je takových dvojic do 700 metrů od středu 89, v Berlíně 119, v Paříži 15. Kostely se tím neřídí.

## Zdroj a licence

Budovy pocházejí z © přispěvatelů OpenStreetMap ([ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)), soubory
ve složce `data/planeta/stavby/` jsou odvozená databáze pod stejnou licencí. Rok, sloh, účel a ochrana doplněné
z [Wikidat](https://www.wikidata.org/wiki/Wikidata:Licensing) jsou CC0. Obě databáze poskytla v dotazovatelné podobě
služba [QLever](https://qlever.dev/) Freiburské univerzity.

Nové sestavení: `python3 -I tools/build_planeta_stavby.py <složka pro stažená data>`. Stažené soubory skript znovu
nestahuje a respektuje omezení služby, první běh proto trvá desítky minut.

## Testy

`node --test tools/test_planeta_stavby.mjs tools/test_planeta_pristresky.mjs` ověří čtení souborů, přiřazení
k půdorysům, podobu starých a nových staveb, hrázdění, přístřešky a překryvy. Na 29 schválně rozbitých místech kódu
testy chybu pokaždé poznaly.
