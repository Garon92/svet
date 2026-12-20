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

Po zapojení Overture `2026-12-16.0` měl stejný výřez Prahy 5 746 půdorysů včetně částí, z toho 5 449 z Overture. Počet závisí na verzi dat i dosažitelnosti služeb.

## Výška a původ údajů

Přímá výška v mapě zahrnuje střechu. Je-li zadána i výška střechy, rozdíl určuje výšku okapu. Počítáme-li výšku jen z počtu běžných podlaží, přičteme k nim střechu zvlášť. Jedno podlaží odhadujeme podle regionu na 3 až 3,45 m. Na svahu bereme střední výšku terénu po obvodu a v případě potřeby zvedneme okap nad nejvyšší roh.

V průzkumu má každá výška vyznačen původ. Jen přímo zapsaná výška dostane ve vrstvě „Jak to víme?“ barvu mapového údaje. Ani údaj v mapě nezaručuje geodetickou přesnost.

- `vyska` označuje údaj ze zdroje, `model` výšku z mapového modelu a `patra` přepočet z podlaží.
- `snimky` je odhad ze shody několika pohledů z ulice. `ghsl` využívá průměr okolní zástavby v rastru [GHS-BUILT-H 2018, JRC](https://doi.org/10.2905/85005901-3A49-48DD-9D19-6261354F56FE) po třech úhlových vteřinách.
- `okoli` vychází z mediánu nejméně pěti použitelných výšek v devíti sousedních buňkách po 128 m. Výsledek omezí plocha domu, aby jediná věž neproměnila vedlejší garáže v mrakodrapy. Častou obecnou hodnotu 5 m může hra ve větších budovách nahradit odhadem, pokud chybí přímá výška i patra. `odhad` zbývá například tam, kde chybí i okolní údaje.

## Co doplňuje hra

Dvorům ponecháváme volný prostor od terénu až k obloze. Zvýšené části mají spodní hranu a podhled, aby se dalo projít pod nimi. U nepravidelných obrysů dělíme půdorys na trojúhelníky a zvedáme společné body uvnitř podle vzdálenosti od vnějších i dvorních okapů. Pro zobrazení, přistání a vrstvu původu používáme tutéž síť. U půdorysů nad 144 bodů ponecháme kvůli výkonu plochou střechu.

Sedla, valby, mansardy, báně a věže vycházejí z tvaru uvedeného ve zdroji nebo z místního stylu. Sklony, průběh hřebenů a ozdobné věžičky jsou stylizované. Barvy ze zdroje mají přednost před odstíny získanými z fotografií a místní paletou. Vchody, šířku oken, balkony, osvětlení i materiály bez příslušného údaje navrhuje hra. Šířka silnice vychází z údaje v metrech, počtu pruhů nebo typu cesty. Vyjadřuje šířku herní vozovky, přesný průběh obrubníků z osy ulice určit nelze.

Samostatnou kontrolu měřítka, průchodů, dvorů a shody kolizí se střechami spustí `node --test tools/test_planeta_zastavba.mjs`.
