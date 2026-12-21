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
3. [Společné vyrovnání kamer a bodů a hustší hloubky](planeta-stereo.md) využívají
   vynechanou část stop k ověření oprav. [Řídké body](../assets/planeta/fotobody.js) se vybírají podle změn jasu ve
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
   [Porovnání povrchu](../assets/planeta/foto-obklad.js) umožňuje přenést z více pohledů
   také členění a odstín bez oken. Samotná shoda barvy nedokládá polohu otvorů
   ani slepou zeď. [Místní kontrast](../assets/planeta/foto-ton.js) se odhaduje z více
   pohledů. Vliv mizí s rostoucí vzdáleností od okolí kamer.
5. [Koruny, keře a živé ploty](planeta-fotovegetace.md) posuzujeme podle překryvu
   zeleně, větví, volného výhledu a výškových rastrů. Teprve po kontrole ulic,
   vody a budov může hra odhad použít. Roční doba a stáří záběru ovlivňují shodu.
6. Jistota vyjadřuje soulad měření a geometrie. Neudává statistickou pravděpodobnost.
   Výpočet využívá číselné operace nad pixely a geometrií. Neučí se na kontrolních
   snímcích a nepoužívá trénovaný model. Původ externích mapových produktů se liší,
   například u družicových vrstev a map výšky korun.

## Tři úrovně podrobnosti

- Při přistání čteme původní pixely až do šířky 1 024, na dotykových zařízeních
  do 768. Menší rastry nezvětšujeme. Záběry se špatnou ostrostí nebo velkým
  přepalem nepoužíváme jako detail. Přechod mezi rozlišeními zachovává naklonění
  kamery i původní úhel záběru.
- Na počítači po načtení scény přepočítá další worker původní JPEG až do šířky
  1 536 a zkusí přidat až čtyři kamery. Výběr počítá překryv volných buněk a
  prvních viditelných stěn. Lepší měření aktualizují fasády a koruny po dílech.
  Při návratu využijeme i nové výšky a změny poloh stromů. Číselné záznamy
  zůstávají jen v paměti stránky. Podrobnosti viz [rozpočty](planeta-snimky.md).
- Pro vlastní rozsáhlejší sady nastavte `PLANETA_HLOUBKA=1` už před získáním
  snímků. Z ústředního a nejvýše čtyř blízkých výřezů vybíráme 25 stanovišť
  včetně jednoho kontrolního. Předvýpočet zpracuje až 24 kamer do šířky
  2 048. Je potřeba Python s Pillow. Volitelná proměnná `PLANETA_PYTHON`
  vybírá interpreter. Pokud už existuje výřez mapy se stejným středem,
  výběr používá i konkrétní zdi. Ověřená metadata lze uchovat pro další běhy.
  K pevným sériím lze v samostatné pracovní složce přidat záběry z okolí.
  Nastavte `PLANETA_HLOUBKA=1 PLANETA_ROZSIRENI=1 PLANETA_DOPLNIT=8` v prostředí
  obou kroků `planeta_serie` a `planeta_pary`. Číslo 8 znamená nejvýše osm
  dodatečných vstupů na místo. Stále platí strop 24 použitých fotek. Neúspěšné
  přenosy doplňků se vynechají. Původní `meta.json` zůstane beze změny,
  výběr přibude v `doplnek.json`. Tuto sadu vyhodnocujte odděleně.
  Pro opakování se stejnými obrázky použijte uchované soubory včetně doplňku
  a opakujte až krok `planeta_pary`.

## Opakovatelný předvýpočet

V kořeni projektu s Node.js a Playwrightem podle [návodu](vyvoj.md) spusťte
na místním serveru novou hru. Zde je příklad pro port 8762.
Všechny obrázky, rastry a odvozené podklady patří do pracovního adresáře mimo web.

```sh
export PLANETA_FOTO=$(mktemp -d)
export PLANETA_URL=http://127.0.0.1:8762/
export PLANETA_ROZSIRENI=1 PLANETA_UPLNE=1
node tools/planeta_serie.mjs
node tools/planeta_pary.mjs
node tools/planeta_mapy.cjs
node tools/planeta_predpocet.mjs
```

- [Výběr sérií](../tools/planeta_serie.mjs) ve výchozím stavu přečte
  [testovací seznam](../tools/planeta-serie.json). Při `PLANETA_ROZSIRENI=1`
  doplní [dalších 90 míst](../tools/planeta-rozsireni.json) a rozdělí vzorek
  na původních 30 a nových 90. Bez přepínače platí původní rozdělení 13 a 17. Identifikátory a licence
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
  Pro opakování s větším detailem nastavte `PLANETA_HD=1` až u nové verze.
  Při `PLANETA_UPLNE=1` má místní sběr podkladů vyšší rozpočet na stejných devět dlaždic mapy.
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

Pro starší hru použijte druhý místní server na portu 8763 s revizí `16e5e5b9`.
Soubory se vytvářejí pod stejným `PLANETA_FOTO` jako výše.

```sh
python3 -m venv "$PLANETA_FOTO/env"
export PLANETA_PYTHON="$PLANETA_FOTO/env/bin/python"
"$PLANETA_PYTHON" -m pip install numpy pillow
PLANETA_HLOUBKA=1 node tools/mereni_planeta_serie.mjs
for verze in drive nyni; do
  if [ "$verze" = drive ]; then
    port=8763
    unset PLANETA_HD PLANETA_HLOUBKA
  else
    port=8762
    export PLANETA_HD=1 PLANETA_HLOUBKA=1
  fi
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

Pro kontrolu hran spusťte `node tools/planeta_presnost.mjs nyni` a
`"$PLANETA_PYTHON" tools/planeta_okraje.py`. Pro starší verzi bez záznamu geometrie
ve výsledku je třeba dodat její číselné dlaždice ve složce `fotometrie-drive`.
Na každém obrysu v rozestupu přibližně pěti pixelů hledáme podél normály
nejbližší podobně natočenou hranu do 24 pixelů. Neúspěchu přiřadíme 25 pixelů.
Blízká hrana může patřit i jinému prvku. Skóre závisí na množství i výběru
viditelných prvků. Samo o sobě nedokazuje změnu polohy v metrech.

## Srovnání po doplnění detailu, 21. prosince 2026

Základem byla hra `16e5e5b9`. Před vyhodnocením nové verze jsme oddělili 90 nových míst.
Vývoj používal 13 míst ze starší třicítky. Soubor 120 míst má 770 vybraných vstupních
obrázků a 120 odložených fotografií. Žádné ID kontrolní fotky se nevyskytuje ve vstupech.
Obě hry dostaly stejné mapové výřezy a stejných tři až sedm záběrů na místo. Nová hra
navíc využila pixely SD do šířky 1 536 v podrobném režimu. Při živé návštěvě
záleží na dostupnosti vrstev a zařízení. Srovnání neodhaduje pokrytí všech zemí.
Převažují evropská města s dostupným Panoramaxem. Pouště ani husté lesy zde nemají
dostatečné zastoupení. Atlas neobsahuje ručně předpřipravené výjimky pro tento vzorek.

| Pohledy | Plochy před | Plochy po | Hrany před | Hrany po |
| --- | ---: | ---: | ---: | ---: |
| 30 původních míst | 39,54 | 40,67 | 46,24 | 47,50 |
| 90 nových kontrolních míst | 37,37 | 38,01 | 47,67 | 48,98 |
| Všech 120 hlavních pohledů | 37,91 | 38,68 | 47,31 | 48,61 |
| 180 dalších směrů z panoramat | 39,54 | 40,66 | 49,00 | 49,79 |

U ploch na 90 nových místech došlo k 66 zlepšením, 23 zhoršením a jedné shodě.
U hran vyšlo 63 zlepšení, 26 zhoršení a jedna shoda. Ponechali jsme i 11 z celkových
120 pohledů s překážkou v místě fotoaparátu. Při opakování se může mírně změnit
provoz a okamžik zachycení snímku. Proto je výchozí skóre nové dvojice trochu jiné
než dříve. Rozložení tónů a hran nelze vykládat jako procento věrnosti světa.

| Měření | 30 původních míst | 90 nových míst |
| --- | ---: | ---: |
| Místa se stěnou podle více snímků | 8 → 14 | 30 → 45 |
| Počet stěn | 21 → 47 | 70 → 182 |
| Z toho nové odhady jen podle barevných ploch | 10 | 48 |
| Místa s polohami oken | 5 → 5 | 5 → 15 |
| Odhadnutá okna | 45 → 74 | 56 → 294 |
| Výšky z fotografií | 8 → 15 | 30 → 39 |
| Body z alespoň tří pohledů | 85 → 766 | 221 → 3 116 |
| Překryv odhadnutých korun a obrazu | 24,25 → 26,67 % | 5,45 → 7,95 % |
| Středy korun s oporou ve fotografii | 71,31 → 73,13 % | 56,38 → 60,87 % |

Na původních 17 kontrolních místech vzrostl překryv korun z 26,04 na 28,86 %,
shoda ploch z 38,69 na 39,78 a shoda hran ze 43,64 na 44,29. Cíle 20 z 30 míst,
40 % překryvu, 45 bodů za plochy a 50 za hrany hlavní běh nesplnil.
U korun srovnáváme v horní části záběru průnik a sjednocení masek. Měření používá
přibližné elipsy stromů do 40 metrů, v obraze mohou být listy i ve větší vzdálenosti.
Na nových místech se překryv zlepšil v 16 případech, zhoršil v osmi a v 66 zůstal
stejný. Na celém vzorku hra při závěrečné kontrole umístila jen pět odhadů podrostu.
Ve výsledcích se objevily dva návrhy balkonů, žádné potvrzené dveře, výlohy, průjezdy
nebo štíty. Umělé scény ověřují výpočet v těchto případech, úspěch v terénu z nich nelze odvodit.

### Přesnost a regrese

Na 90 místech klesla průměrná vzdálenost promítnutých horních hran budov
od podobně natočených hran fotografie ze 14,55 na 13,87 px. U stromů se změnila
z 16,85 na 16,53 px. **U oken se zhoršila z 11,17 na 13,87 px.** Pozorovatelné
obrysy oken byly v pěti původních a třinácti nových záběrových sadách této skupiny.
Jde tedy o různé množiny. Přesná shoda obrysů by navíc vyžadovala ověřenou pozici,
natočení a výšku kontrolního fotoaparátu.

Nezávislý výpočet s Pillow do šířky 2 048 v téže kontrolní skupině zmenšil
chybu zpětné projekce 883 společných rohů z 1,98 na 1,51 px. Na 1 042 společných
pruzích fasád ale skóre po kalibraci kleslo z 0,202 na 0,158. U 66 srovnatelných
oken byl průměrný rozdíl jasu mezi ostěním a středem 9,04 u nejbližší výchozí osy
a −0,54 u odhadnuté osy. Tato zkouška porovnává dvě varianty umístění v téže
výšce, nikoli dva screenshoty. Kontrast závisí i na odrazu světla. Větší počet
nalezených oken proto nepovažujeme za důkaz přesnějšího umístění.

## Starší zkouška z 21. prosince 2026 před doplněním detailu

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
