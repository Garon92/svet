# Skutečný tvar terénu

Kopce, skály a údolí kreslí hra podle výškové mapy. Od 22. 12. 2026 ji bere z projektu
[Mapterhorn](https://mapterhorn.com/), který skládá volné národní výškopisy, většinou z laserového
snímání z letadla, a jinde družicový model Copernicus GLO-30. Dřívější jediný zdroj,
[Mapzen Terrain Tiles na AWS](https://registry.opendata.aws/terrain-tiles/), zůstal jako záloha.

[Načítání výšek](../assets/planeta/vyskopis.js) · [výběr zdrojů při přistání](../assets/planeta/online.js) ·
[testy bez sítě](../tools/test_planeta_vyskopis.mjs)

## Zdroje a podmínky

| Zdroj | Kde | Podmínky |
| --- | --- | --- |
| Mapterhorn, úroveň 13 | Země s národním měřením: skoro celá Evropa, USA, Japonsko, Nový Zéland, části Kanady a Austrálie a další | Projekt dlaždice [určuje pro nekomerční i komerční použití a dovoluje je ukládat](https://mapterhorn.com/faq/). Hra odkazuje na [seznam zdrojů](https://mapterhorn.com/attribution) |
| Mapterhorn, úroveň 12 | Zbytek světa, Copernicus DEM GLO-30 (rozestup 30 m) | Stejné, zdroj Copernicus je v témže seznamu |
| [Google GEM-15](planeta-podrobnosti.md) | Místa bez národního měření, doplňuje terén pod domy a stromy | CC BY 4.0 |
| DMR 5G | Česko, má přednost před vším ostatním | CC BY 4.0, © ČÚZK |
| Mapzen na AWS | Jen když Mapterhorn selže nebo 1,6 sekundy mlčí | [Podle jednotlivých zdrojů](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) |

Která místa mají národní měření, ví hra předem z [malé mapy pokrytí](../assets/planeta/vyskopis-uzemi.js)
(9 kB, čtverce asi 39 km na rovníku). Vytváří ji [generátor](../tools/build_planeta_vyskopis.mjs) z veřejných
obrysů Mapterhornu. Izraelský model vynecháváme, vychází ze stejného snímání jako světový a je šumivější.
Když podrobná dlaždice i tak chybí, hra vezme hrubší.

```sh
node tools/build_planeta_vyskopis.mjs
```

## Co se změnilo

Rozdíl dřívějšího terénu ve hře proti novým výškám ve výřezu 2,56 × 2,56 km, 22. 12. 2026:

| Místo | 95 % bodů do | Nejvíc |
| --- | ---: | ---: |
| Eiger | 129 m | 333 m |
| Matterhorn | 119 m | 272 m |
| Tři zuby v Dolomitech | 63 m | 477 m |
| Milford Sound | 97 m | 405 m |
| K2 | 681 m | 1375 m |
| Torres del Paine | 359 m | 988 m |
| Hongkong | 35 m | 132 m |
| Nairobi | 5 m | 33 m |

Vrchol Eigeru má ve hře 3965 m (skutečnost 3967 m), dřív 3914 m. Pomohlo to i městům mimo laserová
data. Sklon, který překročí jen dvacetina bodů na ulicích, klesl před dalším vyhlazením v Šanghaji ze 42 na
15 %, v São Paulu z 33 na 13 % a v Káhiře z 24 na 10 %. V Istanbulu se nezměnil, tamní kopce jsou skutečné.

## Zpracování

- **Zaokrouhlení.** Dlaždice mají výšky po 0,25 m, hrubší po 0,5 m. V rovině by z toho byly schody.
  Hra proto výšky vyhladí, ale nejvýš o polovinu zaokrouhlení. Skály a hrany se nezmění.
- **Díry v GEM-15.** Model nemá údaje pod sněhem, ve stínu skal a pod vysokými domy. Dřív se tam terén na 64 m
  vrátil k základním výškám, které bývaly o desítky metrů jinde. Teď díru vyplní základní výšky posunuté
  o rozdíl obou modelů na jejím okraji, takže na hranici nevznikne schod.
- **GEM-15 ve velehorách.** Kolem Everestu v něm chybí 82 % bodů, kolem K2 70 %. Zbylé body u okrajů děr mají
  chybu až sto metrů a na hřebenech z nich trčely trny. Když je ve výřezu převýšení přes 700 metrů a chybí víc než
  polovina bodů, hra proto model nepoužije. Jinde vynechá body, které mají kolem sebe víc děr než platných sousedů,
  a osamělý trn u díry srazí k okolnímu terénu.
- **Města.** Laserový terén je bez domů a stromů, hra ho proto v ulicích dál nevyhlazuje. Totéž platí pro DMR 5G.
- **Moře.** V Mapterhornu má moře nulu. Oprava hladiny podle geoidu zůstala jen pro zálohu, viz
  [moře ve výškopisu](planeta-online.md#moře-ve-výškopisu).

## Vrcholy hor

Výšková mapa je průměr plochy, a tak ostrý štít sníží. V družicovém modelu chybí Fitz Royi přes 800 metrů
a pahorek Sigiriya v něm skoro není. OpenStreetMap ale zná polohu i výšku vrcholu, a terén k ní proto
[dotáhneme](../assets/planeta/vrcholy.js).

| Vrchol | Výškopis | Ve hře | Skutečnost podle mapy |
| --- | ---: | ---: | ---: |
| Fitz Roy | 2524 m | 3405 m | 3405 m |
| Cerro Torre | 2489 m | 3128 m | 3128 m |
| Alpamayo | 5709 m | 5947 m | 5947 m |
| Ama Dablam | 6658 m | 6813 m | 6814 m |
| Huayna Picchu | 2482 m | 2693 m | 2693 m |
| Sigiriya | 290 m | 355 m | 363 m |
| Lion's Head v Kapském Městě | 625 m | 662 m | 669 m |
| Cukrová homole v online krajině | 363 m | 392 m | 392 m |
| Matterhorn, laserové měření | 4473 m | 4475 m | 4478 m |

Změřeno 22. 12. 2026 přímo ve hře, Cukrová homole na uloženém výřezu. Kde hráč přistane rovnou na vrcholu,
srovná se pod ním plošinka a špička je o pár metrů nižší.

- **Tvar.** Vrchol dostane výšku z mapy a okolí se k němu zvedne do vzdálenosti 100 až 450 metrů. Čím víc
  chybí, tím širší úpatí. Přesný tvar štítu je odhad hry, měření o něm nic neříká.
- **Kdy mapě nevěříme.** Když do výšky z mapy chybí víc než 1,8násobek toho, co hora měří nad okolím, nebo
  je naopak terén výrazně vyšší. Mapa občas uvádí stopy nebo výšku jiného kopce. Fitz Royi, který model srazil nejvíc,
  chybí 1,5násobek, výšce ve stopách vždy aspoň 2,28. Takovou výšku hra ani neřekne.
- **Krátery.** Značka sopky bývá uprostřed kráteru. Když je kolem ní vyšší okraj, nic se nezvedá.
- **Laser.** V zemích s národním měřením doplní nanejvýš posledních 45 metrů. Větší rozdíl znamená jinou skálu.
- **Voda** pod štítem zůstane vodorovná a srovnání terénu pod domy zvednutou skálu neubere.
- **Obzor.** Vzdálená krajina má body po stovkách metrů a špičky mezi ně propadnou. Nejbližší bod proto dostane
  výšku vrcholu, viz [dohled na hory](planeta-online.md#dohled-na-hory).

Pravidla hlídají [testy](../tools/test_planeta_vrcholy.mjs).

## Kresba skalních stěn

Snímek shora má na svislé stěně jen pár bodů. Natažené po výšce z nich byly svislé šmouhy.
[Kresba](../assets/planeta/letecky-kresba.js) proto na strmé skále vezme ze snímku jen odstín okolí a vrstvy,
komíny a pukliny kreslí z boku. Vrstvy jsou vymyšlené, neodpovídají skutečným římsám.

- Zeleň z louky nad útesem se na stěnu nepřenáší, zůstane z ní jen jas a barva kamene.
- Na skalních stupních se sklonem přes 51 stupňů hra nesází vzrostlé stromy.
- Křídová pobřeží mají bílé útesy. Rozsah určuje ruční [tabulka](../assets/planeta/oblasti.js): Dover, Thanet,
  Seven Sisters, ostrov Wight, Old Harry, White Nothe, Flamborough, Alabastrové pobřeží s Étretatem,
  Cap Blanc-Nez, Møn, Stevns a Rujána. Jinde se barva útesu řídí snímkem.

## Pořadí stahování

Výšky a vektorová mapa se stahují nejdřív a zároveň, bez nich se přistát nedá. Obzor a podrobnosti začnou až po
výškách z nejbližšího okolí. Když hlavní služba neodpoví do 1,6 sekundy, hra se zeptá i zálohy, ale hlavní dá
přednost, jakmile z ní něco přijde. Dřív stačila jediná neúspěšná dlaždice z AWS a hráč přistál bez domů a ulic.

## Meze

- GLO-30 je model povrchu, zahrnuje i střechy a stromy. Kde chybí GEM-15, vyhlazují se ulice jen odhadem.
- Úzké skalní věže, které mapa nezná nebo u nich chybí výška, zůstávají mimo země s národním měřením nižší a oblejší.
- Zvednutý štít je špičatý, i když má hora ve skutečnosti plochý vrchol, třeba Sigiriya. Chybná výška v mapě se
  pozná jen tehdy, když neodpovídá okolí. Cerro Standhardt tak má ve hře 3050 metrů, o něco víc než ve skutečnosti.
- Převisy výšková mapa nezachytí. Ve svislé stěně má jeden bod jen jednu výšku.
- Měření se liší stářím i přesností, podrobnosti uvádí [seznam zdrojů](https://mapterhorn.com/attribution).
