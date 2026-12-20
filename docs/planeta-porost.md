# Odkud pocházejí stromy a pole

Při přistání na mapě se zapnutým internetem může hra zkombinovat otevřené družicové mapy krajinného pokryvu a výšek korun. Využívá je ke zpřesnění rozmístění lesa, polí, políček a luk. Žádná z nich neurčuje polohu kmene, druh dřeviny či konkrétní plodinu. Tyto podrobnosti a případné mezery doplňuje hra podle podnebí, nadmořské výšky a okolí.

## Zdroje a úpravy

* [CHMv2 od Meta a WRI](planeta-podrobnosti.md#koruny-ve-světě) dodává v dostupných místech odhad výšky a mezer v korunách. Podrobnější střed výřezu využívá upravená data Taylor Geospatial Engine Labs přes Source Cooperative. Při chybějícím pokrytí lze využít GLAD.
* [ESA WorldCover 2021 v200](https://doi.org/10.5281/zenodo.7254221), [přístup k datům](https://esa-worldcover.org/en/data-access), [WMS Terrascope](https://titiler.terrascope.be/wms?service=WMS&request=GetCapabilities). © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Pro zobrazení přebíráme známé barvy kartografické vrstvy `esa-worldcover-map-10m-2021-v2_map` s původním rozlišením 10 m. Převzorkování na herní síť po 8 m přesnost nezvyšuje. Neznámé barvy ignorujeme.
* [GLAD, University of Maryland, GLCLU v2, rok 2020](https://storage.googleapis.com/earthenginepartners-hansen/GLCLU2000-2020/v2/download.html), [popis dat](https://glad.geog.umd.edu/dataset/GLCLUC2020), [legenda XLSX](https://storage.googleapis.com/earthenginepartners-hansen/GLCLU2000-2020/legend.xlsx). Potapov, P., Hansen, M. C., Pickens, A., Hernandez-Serna, A., Tyukavina, A., Turubanova, S., Zalles, V., Li, X., Khan, A., Stolle, F. a Harris, N. (2022). [The Global 2000–2020 Land Cover and Land Use Change Dataset Derived From the Landsat Archive · First Results](https://doi.org/10.3389/frsen.2022.856903). Frontiers in Remote Sensing 3, 856903. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Výška je modelový odhad pro buňku přibližně 30 m. Ve vyšších zeměpisných šířkách mimo dosah měření GEDI je nejistota odhadu větší.

Ze tříd GLAD 25–47 a 125–147 přebíráme výšku 3–25 m. Otevřenou třídu nad 25 m vykreslujeme kolem 27 m. Měřítko omezuje model dřeviny, uvnitř buňky se výška mírně liší. V husté zástavbě často přichází pouze kód 250 bez výšky. V takovém místě určí přítomnost stromů jemnější vrstva ESA nebo mapový podklad. U tříd 0–24 převádíme nízkou vegetaci na holou půdu, řídký či souvislý porost. Rozlišení těchto tří pásem je rozhodnutí hry. Pole a louky mají v blízkém pohledu trsy stébel a klasů, kreslené při spuštění do volného pruhu atlasu listí.

Přednost mají vodní maska a upravené výšky terénu, zpevněné plochy, pláže, sady a mangrovy z mapy. Při výsadbě se vynechávají cesty, domy, vybrané památky a nejbližší okolí hráče. Rozdílná data pořízení mohou způsobit nesoulad se současnou zástavbou.

## Koruny, podrost a pole

U kmene se rozšiřují kořeny. Z větví vyrůstají trsy listí, které se natáčejí ve větru.
Blízko očí lístky řídnou, aby bylo možné projít pod větvemi i na svahu.
[Podrost](../assets/planeta/podrost.js) přidává podle pokryvu mimo jiné kapradí,
květy, kameny a houby. V poli vycházejí [brázdy a rozestupy rostlin](../assets/planeta/osev.js)
ze stejné soustavy souřadnic. Pruhy obilí, kukuřice, řepky a rýže jsou ilustrativní.
Měsíc a polokoule mění barvu a množství listí, v zimě se stonky zkracují.
V tropech a suchých oblastech hra nepoužívá středoevropský cyklus opadávání.

## Přenos a odolnost

* Při zákazu internetu, náhradním reliéfu nebo v oblasti pokryté jen vodou se tyto služby vůbec nevolají. U tří připravených výprav jsou základem data z balíčku, při připojení je doplňujeme stejným postupem jako u ostatních přistání. Výpadek jedné služby nebrání využití druhé. Společný časový limit síťových požadavků je 2,5 s.
* ESA používá stejný výřez 384 × 384 pixelů se zaokrouhleným středem jako snímek Sentinel-2 a limit 430 kB. Při přechodu přes datovou hranici nebo mimo rozsah výřezu se vynechá.
* GLAD čte pomocí HTTP Range pouze hlavičku, část dvou tabulek TIFF a potřebné řádky s celkovým rozpočtem 2,3 MB. Na každou dotčenou 10° dlaždici jsou nejvýše čtyři požadavky. Rozsah řádků se zarovnává po osmi, celý sloupec zeměpisných délek uvnitř dlaždice se vybírá až místně. Dekodér kontroluje očekávaný formát, délku odpovědi a počet pixelů po dekompresi LZW. Při změně formátu či odmítnutí částečného přenosu výřez vynechá.
* Při testu z Chromia odpovídaly soubory [WRI / Meta CHM v1](https://registry.opendata.aws/dataforgood-fb-forests/), [v2](https://registry.opendata.aws/dataforgood-fb-forestsv2/) a ESA COG přímo z Amazon S3 na požadavek s rozsahem, ale prohlížeč k odpovědi nepovolil přístup kvůli CORS. Hra tyto adresy nekontaktuje.

Regrese bez sítě spouští `node tools/test_planeta_porost.mjs`. Živá zkouška v Chromiu načetla obě vrstvy v Paříži, Praze, Síwě, u Everestu i v Amazonii. Přenos činil přibližně 145 kB až 1,53 MB na výřez. U Eiffelovy věže a Everestu v daném výřezu nebyla žádná využitelná výška korun. Počet bodů herní sítě s odhadem výšky (`meta.pocetKorun`) se liší od počtu vykreslených stromů.
