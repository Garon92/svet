# Památky v Živé planetě

[Modely pro hru](../assets/planeta/pamatky.js) vznikají přímo z geometrie v Three.js.
Fungují i nad [místním přehledem světa](planeta-online.md). Při spuštění nepotřebují další mapové služby, textury ani soubory s modely.

## Polohy a rozměry

Středy staveb vycházejí z [Wikidat (CC0)](https://www.wikidata.org/wiki/Wikidata:Licensing), ověřeno 20. 12. 2026.
Rozměry v tabulce patří herním modelům. Přibližují dnešní stav a mají měřítko v metrech.

| Památka | Východní délka | Severní šířka | Půdorys v m | Výška v m |
| --- | ---: | ---: | ---: | ---: |
| [Eiffelova věž](https://www.wikidata.org/wiki/Q243) | 2,294479° | 48,858296° | 125 × 125 | 330 |
| [Chufuova pyramida](https://www.wikidata.org/wiki/Q37200) | 31,13422° | 29,97915° | 230,4 × 230,4 | 138 |
| [Rachefova pyramida](https://www.wikidata.org/wiki/Q208358) | 31,130972° | 29,976° | 215,2 × 215,2 | 136,5 |
| [Menkaureova pyramida](https://www.wikidata.org/wiki/Q238623) | 31,128333° | 29,9725° | 104,6 × 102,2 | 61 |

[Eiffelova věž](https://www.toureiffel.paris/en/the-monument/key-figures) má čtyři patky široké zhruba 25 m.
V modelu jsou vyhlídkové terasy ve výškách 57, 115 a 276 m. [Oblouky a příhradovou konstrukci](https://www.toureiffel.paris/en/the-monument/history) přibližuje 1 730 dílů v jediném objektu s opakovanou geometrií. Pod oblouky se dá projít. Srážky řešíme jen na patkách, při letu lze proletět i vyšší konstrukcí.

Egyptské ministerstvo cestovního ruchu a památek uvádí u [Chufuovy pyramidy](https://egymonuments.gov.eg/monuments/the-great-pyramid/) původní výšku 146,5 m. U [Rachefovy pyramidy](https://egymonuments.gov.eg/en/monuments/pyramid-complex-of-khafre-khefren) se zachovala část vápencového obkladu nahoře. Na spodní části [Menkaureovy pyramidy](https://egymonuments.gov.eg/en/monuments/pyramid-complex-of-menkaure) byla použita žula z Asuánu. Modely tyto rozdíly zvýrazňují barvou, stupni a hladkým vrškem. Počet řad, šířka plošiny na vrcholu a spáry mezi kameny jsou výtvarný odhad. Každá pyramida tvoří jeden objekt. Výška pro přistání sleduje jednotlivé stupně i sklon obkladu.

## Jak stavby zapadají do mapy

Výšková mapa může zahrnout i památku samotnou. Hra proto odhadne okolní terén ze čtyř bodů za rohy, vezme průměr dvou prostředních výšek a srovná podstavu. V okolí naváže na původní terén pozvolna. Ze stejné plochy vynechá stromy a překrývající se půdorysy budov. Souřadnice z různých zdrojů se mohou o několik až desítky metrů rozcházet.

V Gíze se po stranách Chufuovy pyramidy rozkládají [východní a západní pohřebiště](https://egymonuments.gov.eg/monuments/eastern-and-western-cemeteries/). Mnohé hrobky mají nadzemní obdélníkovou stavbu, mastabu. Projekt Digital Giza Harvardské univerzity dokládá [kamenné mastaby](https://giza.fas.harvard.edu/sites/1853/full/) i [hrobky vytesané do skály](https://giza.fas.harvard.edu/sites/1829/full/) také v centrální části areálu.

V [OpenStreetMap](https://www.openstreetmap.org/copyright) jsme 20. 12. 2026 přes Overpass ověřili 574 cest se značkou `building=ruins` ve výřezu 29,969–29,983° s. š. a 31,125–31,138° v. d. Patří sem i [objekt poblíž středu pohřebiště](https://www.openstreetmap.org/way/484066992). Vrstva budov v OpenFreeMap sdružuje různé půdorysy stejné výšky a účel jednotlivé stavby z ní nelze spolehlivě vyčíst. Ve čtyřech přibližných oblastech soustředění ruin proto kreslíme nízké kamenné stavby bez běžných oken a balkonů. Zjednodušení zahrnuje i některé chrámy, menší pyramidy a může zasáhnout i novější objekty. Hra konkrétní půdorysy neoznačuje jako hrobky. Výšky a barvy jsou odhad. Úpravy mapových dat jsou k dispozici za podmínek [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), © přispěvatelé OpenStreetMap. [Podrobnosti o mapových zdrojích](planeta-online.md).

## Kontrola

[Test bez prohlížeče](../tools/test_planeta_pamatky.mjs) kontroluje průchod pod věží, zakrytí půdorysů, výšku modelů, vyloučení stromů a odlišení okolního města od ruin. U každé pyramidy ověřuje výšky pro přistání proti průsečíkům paprsku se skutečnými trojúhelníky. V Chromiu jsme ověřili také rozpoznání Rachefovy pyramidy a splnění fotovýpravy.

```sh
node --test tools/test_planeta_pamatky.mjs tools/test_planeta_online.mjs
```
