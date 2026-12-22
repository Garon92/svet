# Živá planeta proti skutečnému snímku

Letecký nebo družicový snímek existuje skoro všude na světě a polohou sedí na mapu.
Proto se s ním dá hra porovnat přesněji než s fotkou z ulice, u které je nutné
odhadnout, kde fotograf stál. Měření se dívá na dvanáct
[pevných míst](../tools/planeta-shora.json): šest v Česku a šest ve světě.
Sada se nemění a místo, kde hra vyjde špatně, se nenahrazuje.

## Jak měření zopakovat

Snímky patří mimo repozitář. Složku určuje `PLANETA_FOTO`, adresu webu `PLANETA_URL`.

```sh
node tools/test_planeta_shora.cjs pred
node tools/test_planeta_shora.cjs po
python3 tools/planeta_shora.py pred po
VYKON=1 node tools/test_planeta_shora.cjs po telc
```

- První dva příkazy, jeden před úpravou hry a druhý po ní, přistanou na všech místech
  a vyfotí je kolmo dolů, z výšky 97 m a ze země. Je letní poledne a jasno. Za názvem varianty lze vyjmenovat jen některá místa.
  `HODINA=18.3` fotí za soumraku, `HODINA=23` v noci.
- Třetí příkaz stáhne předlohy do složky `predlohy`, spočítá čísla do `shora.json`
  a připraví galerii `souhrn.html`. Potřebuje NumPy a Pillow.
- `VYKON=1` měří start, plynulost při stání a při pevném letu, dlouhé snímky, přenos a paměť.
- Přistání s nedostupnou službou se opakuje. Výpadek by jinak vypadal jako změna vzhledu.

Zkoušku samotného měřidla spouští `node --test tools/test_planeta_shora.mjs` na umělých
obrazech. Posune obraz o osm metrů, prohodí barvy a zakryje část plochy. Nástroj musí
posun i rozdíl najít.

## Co čísla znamenají

| Veličina | Význam |
| --- | --- |
| Posun | O kolik metrů se liší poloha hran ve hře a na snímku, čtverec 400 × 400 m. |
| Země | Průměrný rozdíl barev ΔE mimo domy a vodu, čtverec 400 × 400 m. |
| Střechy | Medián rozdílu průměrné barvy u střech nad 60 m². |
| Kresba střech | Medián rozdílu uvnitř střechy, po čtvercích 1,2 m. Ukáže štíty, vikýře a stín. |
| Koruny | Medián rozdílu barvy u stromů. |
| 4 km | Rozdíl barev souše po rozmazání na 16 m, celý čtverec, uvnitř výřezu a v pásu na jeho okraji. |
| Pestrost obzoru | Směrodatná odchylka barev krajiny za výřezem při pohledu z 97 m. |
| Obzor proti obloze | Rozdíl posledního řádku krajiny a prvního řádku nebe tam, kde je obzor dál než 25 km. |

ΔE je vzdálenost v prostoru Lab (CIE76). Do dvou ji oko skoro nepozná, nad deset je zřetelná.
Průměrný jas se před srovnáním vyrovná, protože snímek i hra mají jinou expozici.
V Česku je předlohou Ortofoto ČR, jinde roční kompozit Sentinel-2. Výsledky níže vznikly
22. 12. 2026 ještě před přidáním [leteckých snímků dalších zemí](planeta-ortofota.md).
Hra kreslí na povrch stejné zdroje, proto čísla ověřují polohu, převod barev
a osvětlení. Neříkají, jak přesně snímek zachytil skutečnost.

## Výsledky

<!-- tabulky -->
Letní poledne a jasno, hra bez snímků na povrchu → se snímky. U rozdílů barev je lepší menší číslo, u pestrosti větší.

| Místo v Česku | Posun (m) | Země | Střechy | Kresba střech | Koruny |
| --- | ---: | ---: | ---: | ---: | ---: |
| Telč | 0,06 | 28,5 → 7,3 | 4,9 → 3,4 | 14,0 → 5,7 | 4,0 |
| Praha, Staroměstské náměstí | 0,21 | 21,5 → 7,0 | 4,6 → 3,3 | 13,0 → 6,3 | 26,8 |
| Praha, sídliště Háje | 0,03 | 27,1 → 7,7 | 7,3 → 3,7 | 11,5 → 5,5 | 24,1 |
| Holašovice | 0,07 | 30,8 → 5,2 | 3,3 → 3,0 | 11,1 → 5,0 | 7,2 |
| Pec pod Sněžkou | 0,04 | 33,1 → 8,7 | 7,6 → 4,2 | 18,4 → 7,4 | 10,4 |
| Český Krumlov | 0,58 | 27,9 → 8,5 | 4,9 → 3,4 | 14,2 → 6,2 | 12,4 |

| Místo | 4 km celkem | Uvnitř výřezu | Přechod na okraji | Pestrost obzoru | Obzor proti obloze |
| --- | ---: | ---: | ---: | ---: | ---: |
| Telč | 19,9 → 4,5 | 22,6 → 3,2 | 7,7 → 7,9 | 5,3 → 12,2 | – |
| Praha, Staroměstské náměstí | 20,9 → 4,9 | 17,4 → 5,3 | 8,7 → 11,7 | 5,1 → 10,5 | – |
| Praha, sídliště Háje | 22,1 → 4,8 | 24,1 → 5,4 | 8,1 → 9,6 | 6,3 → 11,9 | 4,5 → 1,5 |
| Holašovice | 22,3 → 4,1 | 27,5 → 3,9 | 5,0 → 5,4 | 6,9 → 13,5 | 4,4 → 1,7 |
| Pec pod Sněžkou | 25,6 → 6,3 | 31,3 → 5,3 | 3,7 → 7,5 | 5,7 → 10,5 | – |
| Český Krumlov | 20,3 → 4,2 | 24,0 → 4,9 | 6,0 → 9,0 | 6,9 → 10,2 | – |
| Marrákeš | 21,2 → 5,7 | 15,5 → 7,7 | 6,5 → 5,6 | 7,0 → 10,2 | 4,0 → 1,6 |
| Queenstown | 20,7 → 6,5 | 14,8 → 6,3 | 7,8 → 5,3 | 7,4 → 14,9 | – |
| Nairobi | 19,1 → 5,3 | 15,7 → 7,7 | 8,6 → 5,7 | 6,9 → 10,3 | 4,8 → 2,3 |
| New York | 19,9 → 7,0 | 16,3 → 9,7 | 5,8 → 11,3 | 6,2 → 12,8 | – |
| Zermatt | 16,6 → 15,1 | 18,1 → 15,0 | 5,4 → 4,7 | 7,3 → 11,2 | – |
| Uluru | 17,4 → 5,1 | 21,0 → 5,2 | 10,0 → 6,5 | 5,6 → 11,7 | 2,5 → 0,9 |
<!-- konec tabulek -->

Barva země se v Česku přiblížila skutečnosti třikrát až šestkrát, celé okolí ve světě
většinou třikrát až čtyřikrát, rozdíl okolí klesl o 65 až 82 %. Výjimkou je Zermatt.
Předlohou je tu roční kompozit s polovinou plochy pod sněhem, hra ale mimo zimu ukazuje
[letní krajinu](planeta-snimky.md#letní-mozaika-a-výpadek-služby). Shoda s kompozitem proto
o kvalitě jeho okolí nevypovídá. New York a Pec vycházejí podle toho, jak daleko hra při volném
výkonu kreslí domy a stromy: uvnitř výřezu mezi 8,0 a 9,7, v Peci mezi 5,3 a 6,7.
Cíle, které nevyšly nebo vyšly jen zčásti:

- **Pestrost obzoru** měla být dvojnásobná. Splňuje to pět míst z dvanácti. V Hájích,
  Holašovicích a Peci chybí málo, v Krumlově, Marrákeši, Nairobi a Zermattu vzrostla
  asi o polovinu.
- **Přechod na okraji výřezu** měl mít ΔE do 6. V českých městech a v New Yorku má
  8 až 12, protože uvnitř stojí stromy a domy a za okrajem leží jen plochý snímek.
  V Peci a u Uluru má 6,5 až 7,5.
- **Koruny v Praze** zůstávají sytější než na našedlém snímku. Podle něj by stromy
  ze země vypadaly zaprášeně.
- **Kresba země zblízka.** V Českém Krumlově a Nairobi má spodní třetina záběru asi
  o třetinu menší kontrast než bez snímků. Ve stínu je teď tmavší, po vyrovnání jasu je
  kresby stejně.

## Plynulost

Čísla jsou z počítače Mac s čipem M1 Pro a okna 1280 × 720, hra bez snímků na povrchu → se snímky.
Let trvá 14 vteřin stálou rychlostí ve výšce 60 m. Displej ukáže nejvýš 120 snímků za sekundu.

| Místo | Stání (snímků/s) | Let (snímků/s) | Snímky nad 50 ms za letu | Start (s) | Textury |
| --- | --- | --- | --- | --- | --- |
| Telč | 74 → 120 | 120 → 120 | 0 → 0 | 4,0 → 4,5 | 10 → 18 |
| Praha, Staroměstské náměstí | 42 → 85 | 47 → 69 | 4 → 0 | 5,7 → 5,6 | 10 → 18 |
| Marrákeš | 41 → 115 | 62 → 72 | 2 → 0 | 4,8 → 4,7 | 10 → 13 |
| Queenstown | 37 → 75 | 42 → 76 | 1 → 0 | 3,9 → 3,8 | 10 → 13 |

- Zrychlení přinesla [obrácená hloubka](planeta-snimky.md#plynulost-a-ostrost). Samotné
  snímky, opar a převod jasu přidají na jeden snímek hry asi půl milisekundy.
- Start kolísá podle sítě až o dvě vteřiny. V Praze je proto medián z osmi přistání,
  při kterých se oba vzhledy střídaly.
- Po pěti přechodech do sousedního výřezu zůstává stejný počet textur, po opuštění
  hry žádná.

## Proč byly střechy v Telči bledé

U pěti velkých střech jsme sledovali barvu od snímku až na obrazovku. Souřadnice
jsou metry na východ a na jih od místa přistání, číslo v závorce je ΔE proti snímku.

| Střecha | Snímek | Odhad krytiny | Vrchol sítě | Dříve na obrazovce | Se snímky |
| --- | --- | --- | --- | --- | --- |
| −55, −121 (822 m²) | 168, 104, 88 | 183, 111, 92 (5,6) | 181, 121, 100 | 174, 114, 92 (4,6) | 179, 109, 87 (5,7) |
| −117, −61 (468 m²) | 187, 122, 101 | 184, 122, 102 (1,6) | 183, 125, 105 | 181, 121, 99 (2,3) | 199, 126, 99 (5,9) |
| −56, −23 (460 m²) | 179, 124, 110 | 175, 124, 112 (2,2) | 175, 124, 112 | 175, 121, 106 (1,4) | 195, 128, 106 (7,9) |
| −143, −85 (451 m²) | 152, 108, 95 | 191, 125, 100 (15,0) | 189, 134, 108 | 189, 131, 103 (14,6) | 157, 108, 89 (4,4) |
| −28, 5 (383 m²) | 185, 142, 126 | 179, 134, 117 (3,2) | 179, 134, 117 | 175, 128, 109 (5,9) | 194, 145, 121 (5,5) |

- Průměrná barva se po cestě neztrácí. V převodu na barvy obrazovky chyba není.
- Odhad krytiny posouvá všechny střechy k obvyklému odstínu. Tmavší střecha proto
  zesvětlá, na čtvrtém řádku o třetinu. Vrchol sítě pak syté barvy ještě trochu ztlumí.
- Hlavní rozdíl je v kresbě. Střecha bez snímku má jednu barvu po celé ploše, skutečná má
  tmavou a světlou stranu, vikýře, komíny a stopy oprav. Se snímky ji hra ukazuje celou.

Proto se u střech neporovnává jen průměrná barva, ale i jejich kresba.

## Převod jasu u vlastních materiálů

Opar i převod jasu platí stejně pro všechno, co má v krajině skutečnou barvu.

| Materiál | Kde vzniká | Převod jasu |
| --- | --- | --- |
| Země, domy, střechy, cesty, stromy, krajina za výřezem | [povrchy.js](../assets/planeta/povrchy.js), [krajina.js](../assets/planeta/krajina.js), [obzor.js](../assets/planeta/obzor.js) | Ano, vestavěný krok Three.js. Opar se přidá těsně před ním. |
| Obloha a voda | [ovzdusi.js](../assets/planeta/ovzdusi.js) | Ano, stejný krok vložený do vlastního shaderu. |
| Zvířata, auta, lanovky, památky, postava | běžné materiály Three.js | Ano. |
| Stín pod postavou, lidmi, auty a stromy | [krajina.js](../assets/planeta/krajina.js), [zivot-stiny.js](../assets/planeta/zivot-stiny.js), [vegetace.js](../assets/planeta/vegetace.js) | Ne. Je to průhledná vrstva s pevnou tmavou barvou přes hotový obraz, stejně jako dřív. |
| Záře lamp, déšť a sníh | [osvetleni.js](../assets/planeta/osvetleni.js), [srazky.js](../assets/planeta/srazky.js) | Ne, ze stejného důvodu. |
| Tachometr v kabině | [kabina.js](../assets/planeta/kabina.js) | Ne, displej má svítit stále stejně. |
