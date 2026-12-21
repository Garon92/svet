# Domy a zeleň z několika pouličních fotografií

Po přistání do mapy otevřete **Data** tlačítkem na obrazovce nebo klávesou **I**. Položka **Fotky z ulic** uvádí použité podklady.
Další řádky se zobrazí podle výsledků měření. **Poznat** u jednotlivých domů a rostlin
rozlišuje různé zdroje údajů. Při vypnuté síti, úspoře dat nebo chybějících záběrech
může hra stále sestavit podobu čtvrti podle map a obecných pravidel.

## Postup

1. [Výběr](../assets/planeta/fotopary.js) porovná zorná pole až 48 kandidátů
   z Panoramaxu. U dvanácti úhlů a čtyř hloubek zkouší, zda bod vidí i druhá kamera.
   Výhodu mají blízké páry s použitelným úhlem průsečíku. Pořadí stahování výsledek nemění.
   Při výpadku je ovšem k dispozici méně snímků. [Přenosy a zdroje](planeta-snimky.md)
   zahrnují zaokrouhlování polohy, licence a limity.
2. [Kalibrace](planeta-fotokalibrace.md) porovná svislice a obrysy s mapou,
   ověří vzájemnou polohu kamer a opraví směr, náklon i případný posun.
3. [Řídké body](../assets/planeta/fotobody.js) se vybírají podle změn jasu ve
   dvou směrech. Popis tvoří rozdělení směrů hran v devíti políčkách. Vyžadujeme
   vzájemně nejlepší shodu, odstup od druhé možnosti a průsečík vepředu.
   Odhad ve třech rozměrech zpětně promítáme do dalších kamer a zmenšujeme
   chybu v obrazových bodech včetně přechodu přes šev panoramatu.
   Dva pohledy samy mají omezenou váhu. Úzká základna, opakování stejných oken
   a nepřesná GPS mohou vést k chybným shodám i přes tyto kontroly.
4. [Výška](../assets/planeta/fotovyska.js) vychází z přechodu mezi střechou
   a oblohou. Na stěně musí souhlasit většina použitelných záběrů a nejméně
   dva fotoaparáty s odstupem aspoň 4,5 m. Nad 32 m požadujeme tři.
   Přednost mají doložené výšky a podlaží. [Průčelí](planeta-fotodomy.md)
   se měří zvlášť po viditelných hranách. U sálů lze využít také římsu před vyšší stavbou.
5. [Koruny, keře a živé ploty](planeta-fotovegetace.md) posuzujeme podle překryvu
   zeleně, větví, volného výhledu a výškových rastrů. Teprve po kontrole ulic,
   vody a budov může hra odhad použít. Roční doba a stáří záběru ovlivňují shodu.
6. Jistota vyjadřuje soulad měření a geometrie. Neudává statistickou pravděpodobnost.
   Výpočet využívá číselné operace nad pixely a geometrií. Neučí se na kontrolních
   snímcích a nepoužívá trénovaný model. Původ externích mapových produktů se liší,
   například u družicových vrstev a map výšky korun.

## Opakovatelný předvýpočet

V kořeni projektu s Node.js a Playwrightem podle [návodu](vyvoj.md) spusťte
na místním serveru novou hru. Zde je příklad pro port 8762.
Všechny obrázky, rastry a odvozené podklady patří do pracovního adresáře mimo web.

```sh
export PLANETA_FOTO=$(mktemp -d)
export PLANETA_URL=http://127.0.0.1:8762/
node tools/planeta_serie.mjs
node tools/planeta_pary.mjs
node tools/planeta_mapy.cjs
node tools/planeta_predpocet.mjs
```

- [Výběr sérií](../tools/planeta_serie.mjs) ve výchozím stavu přečte
  [testovací seznam](../tools/planeta-serie.json). Identifikátory a licence
  pocházejí z [katalogu Panoramax](https://docs.panoramax.fr/federated-catalog/)
  pod ODbL 1.0. Snímky mají vlastní licence. Stažení pevných sérií trvá několik minut.
  Jména sérií za příkazem omezí rozsah. Změnu zdroje či chybějící licenci je třeba
  vyšetřit před pokračováním. Staré soubory v pracovní složce se automaticky nepřepisují.
- Pro vlastní místa připravte v prázdné pracovní složce před prvním krokem
  `centra.json`, např. `{"ulice":["Popis",14.4,50.1,true]}`.
  Pořadí je popis, délka, šířka a příslušnost ke kontrolní skupině.
  Vybírá se až devět záznamů, potřebujete nejméně tři. Případně vložte do
  `sady/ulice/` soubory `ID.jpg` a `meta.json` s položkami `origin` (délka, šířka),
  `prvky` (pole úplných záznamů Panoramax), `title` a `kontrola` a první příkaz vynechte.
- [Příprava párů](../tools/planeta_pary.mjs) oddělí první snímek pro nezávislou
  kontrolu a ověří jeho nepřítomnost na vstupu všech sérií. Dále se počítá
  z nejvýše sedmi zbývajících pohledů v rozlišení 512 × 320 a 128 × 80.
  Lokální výpočet používá zmenšené SD. Živá hra používá SD u panoramat,
  u běžných pohledů menší náhledy.
- [Mapa](../tools/planeta_mapy.cjs) uchová místní podklady pro shodné opakování.
  Podrobná síť ulic a budov je pro měření omezená na blízké okolí. Obě verze
  dostanou tentýž výřez. Není záruka shody s pozdějším živým přistáním.
- [Výpočet](../tools/planeta_predpocet.mjs) vytvoří `fotometrie/*.json` a
  `fotokatalog.js`. [Načtení výsledku](../assets/planeta/fotodlazdice.js)
  kontroluje původ, měřítko, vzdálenost, počet podkladů a shodu vrcholů půdorysu
  včetně směru a pořadí s tolerancí 24 cm. Balíček doplňuje chybějící údaje.
  Ke zkoušce v oddělené lokální kopii hry patří `fotometrie` do `data/`
  a `fotokatalog.js` do `assets/planeta/`. Veřejná verze má prázdný katalog,
  rekonstrukci provádí přímo při přistání. Nezvýhodňuje žádná testovaná místa.

## Kontrola odloženou fotografií

Pro starší hru použijte druhý místní server na portu 8763 s revizí `3da718ea`.
Soubory se vytvářejí pod stejným `PLANETA_FOTO` jako výše.

```sh
python3 -m venv "$PLANETA_FOTO/env"
export PLANETA_PYTHON="$PLANETA_FOTO/env/bin/python"
"$PLANETA_PYTHON" -m pip install numpy pillow
node tools/mereni_planeta_serie.mjs
for verze in drive nyni; do
  if [ "$verze" = drive ]; then port=8763; else port=8762; fi
  export PLANETA_URL="http://127.0.0.1:$port/"
  PEVNE=1 node tools/test_planeta_fotky.cjs "$verze"
  PEVNE=1 KONTROLA=1 node tools/test_planeta_fotky.cjs "$verze"
done
"$PLANETA_PYTHON" tools/planeta_shoda.py drive nyni
BOKY=1 "$PLANETA_PYTHON" tools/planeta_shoda.py drive nyni
node tools/planeta_galerie.mjs
```

V `srovnani/Globus.html` lze přepnout směr, posunovat předěl mezi snímky,
zobrazit odhad v samostatné vrstvě nad fotografií a najít zdroje.
[Projekce](../tools/planeta_promitnuti.mjs) používá kameru zadanou podle
metadat. Polohy oken, odhady výšky a koruny se promítají bez ručního posunu.
Kompas, výška kamery a čas mohou být nepřesné. [Shoda ploch a hran](planeta-fototest.md)
je citlivá na počasí, sezónu a světlo. Dvě ulice se stejnou barvou
mohou dostat podobné body i při odlišné architektuře.

## Zkouška z 21. prosince 2026

Z 236 fotografií ve 30 sériích bylo 30 vyhrazeno pro hodnocení, 188 vybráno
jako vstup a zbytek vyřazen výběrem kamer. Třináct míst sloužilo vývoji.
Sedmnáct míst zůstalo stranou do dokončení výpočtu. Vzorek obsahuje
převážně evropské lokality s několika blízkými pohledy. Je zvýhodněný
proti náhodné poloze na planetě. I v těchto podmínkách bylo možné využít
více pohledů pro konkrétní stěny jen v osmi z třiceti výřezů.

| Výstup | Vývoj, 13 míst | Kontrola, 17 míst |
| --- | ---: | ---: |
| Použité kamery | 87 | 101 |
| Upravené kamery | 45 | 38 |
| Body s oporou aspoň tří pohledů | 57 | 28 |
| Průměr chyby promítnutí těchto bodů před zpřesněním, px | 2,14 | 2,05 |
| Po zpřesnění na týchž vstupech, px | 1,79 | 1,62 |
| Budovy se stěnou odvozenou z několika pohledů | 12 | 7 |
| Počet takových stěn | 12 | 9 |
| Odhadnuté otvory v potvrzených řadách | 36 | 9 |
| Odhadnuté výšky budov | 5 | 3 |
| Stromy z fotografií po kontrole průjezdnosti | 59 | 95 |
| Z nich s výškou a polohou z průsečíků | 22 | 39 |

Chyba promítnutí je průměrem kvadratických průměrů pro jednotlivé body.
Měří shodu použitých pohledů. Přesnost v metrech z ní určit nelze.
V kontrolním souboru stoupla korelace jasu s odloženou fotografií
na 154 společných pruzích fasád z 0,248 na 0,257.
[Samostatné měření](../tools/mereni_planeta_serie.mjs) mohlo v této skupině
ověřit kontrast u pouhých tří otvorů. Z toho jen jeden měl tmavší střed
o více než deset jasových bodů. Výsledek neprokazuje obecně lepší polohu oken.

Při srovnání skutečně vykreslených stromů do 40 metrů od kontrolní kamery
vzrostl podíl středů korun s oporou v obraze z 258/362 na 270/370.
U stromů odvozených z několika snímků prošlo 57 z 66, v přísnější skupině
s odhadem výšky i polohy 31 z 33. Překryv odhadnuté plochy korun
s viditelnou zelení (průnik dělený sjednocením) vzrostl z 22,65 na 26,04 %.
Jde o aproximaci siluet. Polohu kmene, jednotlivé druhy ani kompletnost
porostu na místě tato zkouška nepotvrzuje.

Vstupy se při živém přistání mění. V samostatném síťovém testu sedmi
míst mělo hledání s krokem 0,004° ve výřezu 600 × 600 m medián vzdálenosti 104 m. Po zmenšení
výřezu a přechodu na celá panoramata to bylo 10 m u 45 načtených
snímků. Přenos včetně katalogu činil přibližně 0,23 až 4,08 MB na místo.
Provozovatel, čas, připojení i dostupnost obrázků mohou čísla změnit.

### Výhled ze hry

| Vzorek | Plochy dřív | Plochy nyní | Hrany dřív | Hrany nyní |
| --- | ---: | ---: | ---: | ---: |
| 17 hlavních kontrolních pohledů | 38,02 | 38,74 | 44,09 | 43,83 |
| 27 vedlejších kontrolních směrů | 37,60 | 38,84 | 45,89 | 46,31 |
| 13 hlavních vývojových pohledů | 41,00 | 40,79 | 48,95 | 49,86 |
| 33 vedlejších vývojových směrů | 42,62 | 44,77 | 52,08 | 55,13 |

Hlavní výhledy mají každý jeden hlas. Vedlejší směry stejného panoramatu jsou
závislé. U kontrolních výhledů vzrostla shoda ploch devětkrát a klesla pětkrát.
U hran vzrostla pětkrát a klesla devětkrát. Ve třech případech se výsledek
po zaokrouhlení nezměnil. Kolize a nesprávný azimut nejsou důvodem k vyřazení.
Při opakování se může změnit pohyb aut, lidí, větru a čas zachycení snímku.
I tyto vlivy mohou změnit rozdíl v řádu desetin bodu. Kontrola nepřináší
důkaz o výrazném zlepšení celé scény. Pomáhá ukázat konkrétní nedostatky.
