# Budovy a ulice v Živé planetě

Při online přistání načítá hra půdorysy a osy ulic z [OpenFreeMap](https://openfreemap.org/) v podobě dlaždic OpenMapTiles, © [přispěvatelé OpenStreetMap](https://www.openstreetmap.org/copyright). Kde jsou dostupné podrobnější [budovy Overture Maps](https://docs.overturemaps.org/guides/buildings/), nahradí odpovídající část mapy. Jedna budova může mít několik částí s vlastní výškou a střechou. Při výpadku podrobnějšího zdroje zůstávají původní půdorysy. Další informace o [načítání map a jeho omezeních](planeta-online.md).

## Co se vejde do okolí hráče

Výřez má stranu 2 560 m. Hra upřednostňuje stavby a cesty po čtvercových pásech širokých 256 m od středu. Počítá vzdálenost k nejbližšímu okraji obálky, takže dlouhá ulice procházející středem zůstává mezi prvními. V posledním pásu dostávají přednost výraznější siluety a širší komunikace.

| Prvky | Nejvýše prvků | Nejvýše bodů |
|---|---:|---:|
| Půdorysy včetně částí a bodů vnitřních dvorů | 18 000 | 112 000 |
| Úseky cest | 6 500 | 46 000 |

Položky `meta.domy` a `meta.cesty` zaznamenávají výběr z OpenFreeMap ještě před případnou výměnou budov. Hodnota `vynechano` počítá vyřazené prvky, `vnitrek` jen ty z prvních čtyř pásů. I tam může dojít k redukci při mimořádně husté zástavbě. Další mezery vzniknou, pokud zdroj nezahrnuje všechny objekty, zjednodušil obrysy nebo chybí část dlaždic.

Lokální kontrola z 20. 12. 2026 porovnala dvě verze výběru nad shodnými dlaždicemi OpenFreeMap `20261214_190122_pt`. Tabulka uvádí počty půdorysů a úseků, nikoli počty samostatných adres nebo ulic.

| Střed výřezu v pořadí délka, šířka | Původní půdorysy | Nové půdorysy | Původní úseky | Nové úseky |
|---|---:|---:|---:|---:|
| Praha (14.421, 50.0873) | 4 721 | 5 674 | 3 200 | 5 983 |
| Tokio (139.6985, 35.696) | 4 800 | 16 606 | 3 200 | 3 874 |
| Rio de Janeiro (−43.17, −22.95) | 2 635 | 2 670 | 1 002 | 1 003 |

Po zapojení Overture `2026-12-16.0` měl stejný výřez Prahy 5 746 půdorysů včetně částí, z toho 5 449 z Overture. Po snížení prahu pro drobné podpěry vzrostl počet na 5 849, z toho 5 552 z Overture. Počet závisí na verzi dat i dosažitelnosti služeb.

## Výška a původ údajů

Přímá výška v mapě zahrnuje střechu. Je-li zadána i výška střechy, rozdíl určuje výšku okapu. Počítáme-li výšku jen z počtu běžných podlaží, přičteme k nim střechu zvlášť. Jedno podlaží odhadujeme podle regionu na 3 až 3,45 m. Na svahu bereme střední výšku terénu po obvodu a v případě potřeby zvedneme okap nad nejvyšší roh.

V průzkumu má každá výška vyznačen původ. Jen přímo zapsaná výška dostane ve vrstvě „Jak to víme?“ barvu mapového údaje. Ani údaj v mapě nezaručuje geodetickou přesnost.

- `vyska` označuje údaj ze zdroje, `model` výšku z mapového modelu a `patra` přepočet z podlaží.
- `dmp` a `openBuildings` jsou odhady pro konkrétní půdorys z českého modelu povrchu nebo z Open Buildings. Respektujeme i hodnotu přesně 5 m. Tyto odhady nevstupují do mediánu okolí a neoznačujeme je za přímo zapsanou výšku.
- `snimky` je odhad ze shody několika pohledů z ulice. `ghsl` využívá průměr okolní zástavby v rastru [GHS-BUILT-H 2018, JRC](https://doi.org/10.2905/85005901-3A49-48DD-9D19-6261354F56FE) po třech úhlových vteřinách.
- `okoli` vychází z mediánu nejméně pěti použitelných výšek v devíti sousedních buňkách po 128 m. Výsledek omezí plocha domu, aby jediná věž neproměnila vedlejší garáže v mrakodrapy. Častou obecnou hodnotu 5 m může hra ve větších budovách nahradit odhadem, pokud chybí přímá výška i patra. `odhad` zbývá například tam, kde chybí i okolní údaje.

## Střechy, průchody a drobné stavby

Dvorům ponecháváme volný prostor od terénu až k obloze. Zvýšené části mají spodní hranu a podhled, aby se dalo projít pod nimi. U nepravidelných obrysů dělíme půdorys na trojúhelníky a zvedáme společné body uvnitř podle vzdálenosti od vnějších i dvorních okapů. Pro zobrazení, přistání a vrstvu původu používáme tutéž síť. U půdorysů nad 144 bodů ponecháme kvůli výkonu plochou střechu.

Sedla, valby, pultové střechy, mansardy, báně a věže vycházejí z tvaru uvedeného ve zdroji nebo z místního stylu. Sklon a orientaci hra dopočítá z tvaru domu. Na části vysokých sedlových střech ve střední Evropě přidá vikýře. Stříška, čelo a boční stěny vikýře jsou součástí sítě použité i pro kolize. Při uvedeném materiálu rozlišujeme plech, tašky, břidlici a ploché povlakové krytiny.

Důležitou částí rozpoznatelné siluety jsou velmi malé půdorysy. U částí Overture se zadanou výškou přijímáme i plochy od 0,22 m². V testovacím výřezu Prahy měl dřík sloupu na Staroměstském náměstí na mapě jen 0,294 m². Původní mez 4 m² vyřazovala celkem šest dílů sloupu. Výřez po opravě obsahuje základnu a devět dílčích půdorysů. Drobné části přebírají výškový bod celku, pokud patří ke stejnému objektu se zvýšenou částí a jejich společná obálka se vejde do 19 × 19 m. V místech s vlastními mapovanými věžičkami vynecháme stylizované fiály. Sochařská výzdoba se z půdorysů určit nedá.

## Ráz čtvrti a členění oken

[Čtvrť](../assets/planeta/ctvrt.js) vyhodnocujeme nad devíti sousedními buňkami po 128 m. Sledujeme přibližnou zastavěnou plochu, podíl malých domů, výškových budov, dvorů, hal a provozoven. Nejméně šest známých tvarů střech umožní přimíchat místní podíl šikmých střech do odhadu pro další domy. Funkce budovy, známé materiály a rozměry pomáhají rozlišit například nízkou usedlost, řadový dům, obchod, prosklenou kancelář, dům s verandou a městský blok s lodžiemi. Výsledný typ je výtvarný odhad. Hra z něj neurčuje adresu, stáří stavby ani název podniku.

Při dostupnosti pouličních fotografií dostane [průčelí](../assets/planeta/pruceli.js) vybrané hodnoty z obrazové analýzy. Ze dvou souhlasných pohledů využijeme rozteč a skutečné polohy potvrzených os na příslušné stěně. Mezery, které mohly zakrýt stromy nebo auta, doplníme podle rytmu. U jediného průkazného snímku mícháme pozorování s typickou podobou domu v poměru 78 ku 22. U přenosu ze sousedních staveb má pozorování váhu 45 %. Neplatné hodnoty zahazujeme. Žádné pixely fotografií se nepřenášejí na průčelí.

Pro každou stěnu nastavujeme rozteč v metrech, podíl šířky a výšky otvoru a odstín skla. Dvě původní souřadnice UV obsahují vedle rozvržení také šest bitů pro proporce okna a index palety skel. Každý rozměr má osm pásem. Nad 54 podlažími mají kvůli přesnosti souřadnic přednost typické proporce domu. Okna a zdi zachovávají jeden sdílený materiál. Ve [skle](../assets/planeta/okna.js) se pohled posouvá podle průsečíku paprsku se stěnami virtuální místnosti. Nábytek, výlohy, osvětlení a odrazy jsou přibližné.

## Podrobnosti na úrovni chodce

Nejbližší výřezy přidávají ostění zapuštěná do fasády, rámy vstupů, římsy, překlady, svody, markýzy, lodžie, truhlíky a zábradlí. [Přízemí](../assets/planeta/parter.js) vybírá vchod směrem k ulici. Předzahrádku hra přidá jen při dostatečném odstupu od komunikace a volném prostoru před domem. Při kontrole vzorkuje i přítomnost vody, vydlážděných náměstí, jiných staveb a sklon terénu. Uprostřed zachovává mezeru ke dveřím. Dekorativní prvky nepřidávají kolize mimo půdorys. Šířka silnice vychází z údaje v metrech, počtu pruhů nebo typu cesty.

Dlaždice 256 × 256 m může v blízkém detailu obsahovat až 320 modulů s fyzickým ostěním, 225 vstupů, 315 úseků okapů a 12 120 trojúhelníků výzdoby. Část rozpočtu zůstává na vchody ve zbytku ulice. Vzdálená síť zachovává půdorys, střechu, rytmus oken a vzhled stěn, zatímco drobná výzdoba mizí.

Samostatnou kontrolu měřítka, dvorů, oken z fotografií, průchodů, drobných částí, husté zástavby a shody kolizí se střechami spustí `node --test tools/test_planeta_zastavba.mjs tools/test_planeta_architektura.mjs`.
