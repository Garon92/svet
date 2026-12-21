# Jak se z fotografií odhaduje vzdálenost

Jeden obrazový bod určuje směr od fotoaparátu. K určení vzdálenosti
potřebujeme poznat stejný detail v jiném záběru z jiného místa.
Výsledek pomáhá ověřit [stěny](planeta-fotodomy.md) a odhady
[vegetace](planeta-fotovegetace.md). Zakryté nebo jednobarevné části
mohou zůstat bez jediného měření.

## Od obrazového rohu k prostoru

1. Po [kalibraci kamer](planeta-fotokalibrace.md) vyhledáme
   [výrazné rohy](../assets/planeta/fotobody.js) na rastru 512 × 320
   a případně zvlášť ve větším obraze. Lokální maximum změny jasu
   ve dvou směrech zpřesníme pod úroveň pixelu. V okolí porovnáme
   směry hran a normalizovaný jas. Nápadně pravidelné motivy, například
   shodná okna, mohou mít několik stejně dobrých umístění. Takovou
   shodu vyřadíme.
2. Dva rohy se musí vzájemně vybrat s odstupem od druhé možnosti.
   [Průsečík paprsků](../assets/planeta/foto-paprsek.js) vyžaduje
   dostatečný úhel, rozumné vzdálenosti a souhlas ve výšce. V jiných
   pohledech hledáme tentýž detail kolem vypočtené polohy. Jedna
   fotografie nesmí do téže stopy přispět dvěma měřeními. Další
   potvrzení potřebuje samostatné stanoviště s odstupem alespoň 2,8 m.
3. Bod ve třech rozměrech upravujeme podle vzdálenosti jeho průmětů
   od skutečně naměřených rohů. V panoramatu měříme chybu přes šev
   kratší cestou. Výpočet používá výšku terénu pod každou kamerou.
   Zpět do hry přechází výška bodu nad terénem v místě bodu.

## Společné vyrovnání kamer a bodů

[Vyrovnání svazku paprsků](../assets/planeta/foto-svazek.js) řeší současně
tři souřadnice každého bodu a polohu, výšku i azimut příslušných kamer.
Náklon zůstává podle předchozí kalibrace. Změny omezují výchozí údaje
o přesnosti a opora v mapě. Přídavná vodorovná oprava smí činit nejvýše
30 cm v každé ose, změna absolutní výšky 14 cm a změna azimutu
0,016 radiánu. Nejisté průsečíky mají nižší váhu.

Používáme analytické derivace perspektivy i kulového panoramatu.
Huberova ztráta omezuje vliv odlehlých bodů. V každém z nejvýše šesti
kroků vyřadíme souřadnice bodů pomocí Schurova doplňku. Společná matice
má proto nejvýše 96 řádků i pro tisíce bodů. Po řešení pro kamery
dopočítáme změny bodů.

Každou pátou stopu ponecháme stranou. Z dostupných pohledů musí pocházet
alespoň tři kamery, z nichž nejméně dvě mají dost opor k opravě. Každá
upravovaná kamera potřebuje alespoň pět použitých stop ve třech různých
částech obrazu. Vynechané body znovu zaměříme před úpravou i po ní.
Chyba na použitých stopách musí klesnout o více než 4 % a na vynechaných
o více než 3 % i více než 0,02 pixelu. Jinak zůstanou kamery beze změny.
Tato zkouška měří soulad uvnitř jedné série. Zcela nezávislou zkouškou
podoby scény je [porovnání s fotografií](planeta-fototest.md), kterou
výpočet nikdy nedostal.

## Další hloubky mezi rohy

[Polohusté stereo](../assets/planeta/foto-hloubka.js) prochází další
paprsky kolem spolehlivých průsečíků i na vzdálenějších částech snímku.
Na každém paprsku zkouší několik hodnot převrácené vzdálenosti.
V jiné kameře se tím udrží podobný rozestup průmětů blízkých a vzdálených
bodů. Pro každou zkoušenou hloubku promítáme malou svislou plošku,
jejíž normála půlí úhel mezi směry pohledů. Orientace plošky je místní
odhad, který selhává například na vodorovné dlažbě nebo na hraně střechy.

Porovnáváme 25 vzorků jasu pomocí normalizované korelace a kontrolujeme
barevný rozdíl. Na vítězné hloubce musí vyjít jednoznačná shoda
i v opačném směru. Třetí pohled ověřuje právě tuto polohu bez dalšího
posouvání výřezu. Při širším hledání bez známé počáteční hloubky je
třetí pohled povinný. Ostatní výsledky ze dvou obrazů mají omezenou váhu.
Podobný list nebo okno se může splést i po těchto kontrolách.

## Výpočetní meze a statistiky

| Omezení | Běžný průzkum | Podrobný předvýpočet |
| --- | ---: | ---: |
| Dvojice kamer pro stereo | 21 | 64 |
| Rohy na snímek v náhledu | 360 | 620 |
| Další rohy z detailu | 238 | 510 |
| Předané prostorové rohy | 512 | 1 800 |
| Předané další hloubky | 640 | 3 500 |

Rozpočet je dán počty zkoušek. Rychlost počítače nerozhoduje,
které návrhy projdou. Ve workeru zůstávají pixely, popisy výřezů
a dočasné stopy. Po využití bodů v analýze scény se pole
`data.fotobody` odstraní.

Souhrn ukládáme v `profil.snimky.stereo`.

| Položka | Význam |
| --- | --- |
| `body`, `potvrzene` | Všechny předané body a jejich část ze tří či více stanovišť |
| `rohy`, `rohyPotvrzene` | Totéž jen pro nezávisle nalezené obrazové rohy |
| `pred`, `po` | Průměr chyby průmětu potvrzených rohů v pixelech základního rastru před zpřesněním a po něm. Bez potvrzených rohů jsou obě hodnoty `null`. |
| `svazek` | Počet upravených kamer, použitých a vynechaných stop a jejich chyby. I odmítnutý návrh může mít vyčíslenou chybu, ale počet upravených kamer je potom nula. |
| `hustota` | Počet pokusů, dodatečných hloubek, jejich potvrzení a výsledků bez výchozího průsečíku |

Plošné shody mají jinou kontrolu, při které se měří návrat paprsku
do první kamery. Proto nevstupují do průměrů `pred` a `po`.

## Ověření

```sh
node --test tools/test_planeta_stereo.mjs tools/test_planeta_fotokalibrace.mjs
```

Testy kontrolují derivace u švu, změny poloh včetně odmítnutého návrhu,
náklon obou rastrů, nejednoznačnou periodickou texturu, pořadí stažení
a známou stěnu vzdálenou 20 m. Nezávisle vykreslená stěna má známý
vzor i barvy a přidané chyby polohy kamer. Vyžadujeme, aby se více
než 95 % plošných shod vešlo do půl metru od roviny stěny.

Nad místními vstupy z [předvýpočtu](planeta-rekonstrukce.md) lze měřit
stejnou sadu v obou režimech. Proměnná `PLANETA_FOTO` určuje pracovní
adresář mimo web. Pro podrobnou sérii s až 24 vstupy je potřeba zapnout
`PLANETA_HLOUBKA=1` už při přípravě párů.

```sh
PLANETA_HD=1 node tools/mereni_planeta_serie.mjs
PLANETA_HLOUBKA=1 node tools/mereni_planeta_serie.mjs
```

### Měření při vývoji

Na stejných 87 vstupních fotografiích ze 13 dříve vybraných vývojových
sérií vyšly následující počty. Každá série měla tři až sedm vstupů.

| Varianta | Rohy ze 3+ pohledů | Plošné shody ze 3+ | Celkem ze 3+ | Chyba rohů před → po |
| --- | ---: | ---: | ---: | ---: |
| Původní postup | 57 | 0 | 57 | 2,141 → 1,790 px |
| Detail do 1 024 px | 106 | 88 | 194 | 2,217 → 1,603 px |
| Podrobný výpočet do 2 048 px | 183 | 271 | 454 | 2,150 → 1,619 px |

V samostatném běhu se 24 vstupy z jedné vývojové série vzniklo
230 bodů ze tří a více pohledů. Dodatečný posun kamer se zamítl,
protože na 60 vynechaných stopách by průměrná chyba vzrostla
z 1,048 na 1,050 px. Stereo na tomto počítači s Node.js 24 trvalo
1,93 s, samotná předběžná kalibrace 1,32 s bez dekódování fotografií.
V běžných dávkách se třemi až sedmi kamerami byl medián času sterea
189 ms. Na telefonu se výkon může výrazně lišit.

Počet zaměřených bodů závisí na viditelnosti a členitosti konkrétního
místa. Každá varianta našla poněkud jiné rohy a nízká chyba v pixelech
může provázet nepřesnou vzdálenost v metrech. Vývojová čísla proto
nevyjadřují úspěšnost pro celý svět.
