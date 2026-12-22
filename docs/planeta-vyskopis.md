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
- **Města.** Laserový terén je bez domů a stromů, hra ho proto v ulicích dál nevyhlazuje. Totéž platí pro DMR 5G.
- **Moře.** V Mapterhornu má moře nulu. Oprava hladiny podle geoidu zůstala jen pro zálohu, viz
  [moře ve výškopisu](planeta-online.md#moře-ve-výškopisu).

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
- Úzké skalní věže mimo země s národním měřením zůstávají o něco nižší a oblejší než ve skutečnosti.
- Převisy výšková mapa nezachytí. Ve svislé stěně má jeden bod jen jednu výšku.
- Měření se liší stářím i přesností, podrobnosti uvádí [seznam zdrojů](https://mapterhorn.com/attribution).
