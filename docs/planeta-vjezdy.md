# Vjezdy, garáže a auta na dvorech

Příjezd k domu v mapě většinou chybí. Hra ho proto hledá na leteckém snímku a zbytek odhaduje, na celém
světě stejným postupem.

## Kde vjezd vede

[Rozhodování](../assets/planeta/vjezdy.js) navazuje na [odhad pozemků](planeta-ploty.md):

1. Příjezd zakreslený v mapě má přednost, druhý hra nepřidá.
2. Samostatná garáž na zahradě říká jasně, kudy se jezdí. Pruh vede k jejím vratům.
3. Jinak hra zkouší polohy po půl metru před domem i vedle něj, kde se vejde auto.

Polohy porovnává podle snímku: dlažba je proti zbytku dvora méně zelená, méně hnědá a světlejší,
světlejší bývá i nájezd přes trávník u silnice. Čtvrtým vodítkem je šířka mezery vedle domu. Modrá barva
se nepočítá, jinak by vyhrával bazén nebo stín.

Kde snímek nic neukáže, rozhodne místo kolem domu. V zemích, kde bývá garáž v průčelí, vede vjezd
k vratům u kraje domu.

Chodník bývá v mapě zakreslený zvlášť. Hra za ním proto hledá vozovku a pruh k ní protáhne přes
chodník i trávník. Bez toho neměla vjezdy skoro celá předměstí Austrálie, Irska a Nového Zélandu.

## Kolik jich je

Podíl domů s vjezdem vychází z [počtu aut v zemi](../assets/planeta/ulice-kraje.js) a z místa na
pozemku. Výrazná stopa na snímku ho zvyšuje. V USA mívá vjezd většina rodinných domů, v Mali málokterý.

[Povrch](../assets/planeta/vjezdy-zeme.js) se řídí značkami `surface` u příjezdů v OpenStreetMap ve
132 zemích. Podíl garáží v průčelí a vjezdů na dvě auta jsme odhadli ručně.

Do oplocení přijde mezera s vraty nebo bez nich, podle zvyku země. Obrubník se u vjezdu sníží. Auta
stojí na pruhu, ne na chodníku.

## Jak přesné to je

Váhy vodítek vyšly z 2 547 domů v 35 zemích, u kterých příjezd do mapy zakreslili lidé. Zkoušeli jsme je
vždy na zemích, které se do výpočtu nezapočítaly:

| Výběr | Vjezd do 2,6 m od zakresleného | Náhodná poloha |
| --- | --- | --- |
| všechny domy na snímku | 68 % | 41 % |
| jistější polovina | 81 % | |

Část rozdílů dělá sama mapa. Na ostrých snímcích vedla u chyb často čára v mapě metr či dva vedle
skutečné dlažby. Vzor sousedních domů polohu nezpřesnil, hra ho proto nepoužívá.

Snímek pokrývá okolí 768 metrů od středu světa. Dál rozhoduje jen místo u domu a trefa je jen o málo
lepší než náhoda. Garážová vrata, auta i povrch jsou odhad všude.

## Obnova tabulky povrchů

```bash
python3 -I tools/build_planeta_vjezdy.py data/mesta.json <složka na stažené součty> assets/planeta/vjezdy-zeme.js
```

Součty poskytuje veřejná služba Esri nad daty © přispěvatelů OpenStreetMap (ODbL), staženo 25. 12. 2026.
Chování hlídá `tools/test_planeta_vjezdy.mjs`.
