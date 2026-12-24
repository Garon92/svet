# Okna, dveře, balkony a slepé zdi podle zemí

Mapa skoro nikdy neříká, jaká má dům okna a dveře. Hra proto dřív kreslila po celém světě stejná křídlová okna, okno
v každém poli zdi a dveře z českého paneláku nebo činžáku. Teď se řídí zemí, druhem domu a stranou, na kterou se zeď dívá.

**Všechno na této stránce je odhad.** Podíly v tabulkách jsme sestavili podle obvyklé stavební praxe v každé zemi,
ne podle měření. Hra z nich losuje podle čísla domu, takže konkrétní dům může ve skutečnosti vypadat jinak. Stěny změřené
z volných fotek ulic se nemění.

## Co se řídí čím

| Část | Podle čeho | Kde |
| --- | --- | --- |
| Dělení a rám okna | země, u domů bez vlastního slohu | [okna-zeme.js](../assets/planeta/okna-zeme.js) |
| Domovní dveře | země, druh domu, bohatství země | [dvere.js](../assets/planeta/dvere.js) |
| Pole bez okna nebo s malým oknem | strana domu, země, délka zdi | [slepa-pole.js](../assets/planeta/slepa-pole.js) |
| Balkony bytových domů | země, druh domu, počet pater, strana domu | [balkony-zeme.js](../assets/planeta/balkony-zeme.js), [balkony.js](../assets/planeta/balkony.js) |
| Mříže na oknech | země, výš v domě jich ubývá | [mistni-raz.js](../assets/planeta/mistni-raz.js) |
| Hliněné domy a jejich barva | země a podnebí | [mistni-raz.js](../assets/planeta/mistni-raz.js), [domy.js](../assets/planeta/domy.js) |
| Plechové střechy | země | [krytina.js](../assets/planeta/krytina.js) |

**Okna.** Osm podob: posuvné, výsuvné, s příčkami, lamelové, s ocelovou mřížkou, jednodílné, dvoudílné a zavřené plné
okenice. Rám je bílý, hliníkový, tmavý nebo hnědý. Tabulka má 196 zemí. Spojené státy se dělí: na východě
převládají výsuvná okna, na jihozápadě posuvná.

**Dveře.** Kazetové, jednokřídlé, hladké, mřížové, prkenné, plechové a pancéřové. Krámek v chudší zemi prodává rovnou
z ulice, místo výlohy má otevřený vchod a za ním police se zbožím. Zboží je smyšlené a nemá žádné nápisy.

**Balkony.** Dostává je bytový dům od tří pater výš, a to na zeď do ulice a na protější stranu. Tabulka říká, kolik
domů v zemi balkony má a kolik z nich je průběžných přes celé průčelí, zasklených, s mříží nebo s markýzou. Aténský
činžák tak má balkon po celé délce každého patra, soulský zasklenou lodžii a dům v Dháce mříž. V Mexiku nebo v New Yorku
zůstává většina domů bez balkonů. Starší činžáky v západní Evropě a v Americe je mají jen občas, památky, úřady
a prosklené domy vůbec.

Balkon je dutina hluboká 1,15 m, kterou do zdi kreslí materiál. Z chodníku je proto vidět strop, zadní stěna s oknem
i zábradlí a zdálky zůstane stejný. Geometrie nepřibyla. Běžné bytové domy s balkony mají zároveň bledší omítku,
protože barvy do mapy lidé zapisují hlavně u nápadných domů.

**Mříže.** Do druhého patra má mříže celý dům, výš jich ubývá podle toho, jak jsou v zemi běžné.
V Tunisku zůstávají skoro na všech oknech, na vysokém domě v Moskvě málokde.

**Zdi bez oken.** Boční zeď domku má některá pole prázdná a některá jen s malým oknem. Hliněný dům v Sahelu se do ulice
skoro neotvírá. Památky, školy, úřady, prosklené domy, řadové domy a průčelí evropských činžáků zůstávají celé.
Nad dveřmi vždy zbývá sloupec běžných oken, protože tam bývá balkon.

**Hliněné domy.** V Mali, Nigeru, Burkině Faso, Čadu, Súdánu a severní Nigérii mají barvu místní hlíny, dřevěné nebo
plechové dveře a chrliče dešťové vody. Jemenské věžové domy mají mezi patry bílý klikatý vlys a bíle orámovaná okna.
Kolik domů v zemi je z hlíny, je odhad. Města mají i domy z tvárnic, v Kanu a Kampale s plechovou střechou.

## Proč je los na dvou místech

Geometrii staví worker, okna kreslí grafická karta. Obě strany musí o každém poli rozhodnout stejně, jinak by ostění
vystupovalo z prázdné zdi. Stejný celočíselný výpočet je proto v `slepa-pole.js` dvakrát, v JavaScriptu a v GLSL.
Údaje cestují v osmi bitech u každé stěny, žádná další data vrcholu nepřibyla.

Balkony mají vlastní bajt ve čtveřici, která už u stěny byla (vrstva, šířka pole, výška patra a balkony). První pole zdi
se posune tak, aby se hranice bytů v obou výpočtech potkaly.

## Testy

`node --test tools/test_planeta_okna_zeme.mjs` porovná oba výpočty na jedenácti tisících polí, zkontroluje součty podílů
u všech zemí, meze šestnáctibitových údajů, shodu blízké a vzdálené podoby domu a volný sloupec nade dveřmi.

`node --test tools/test_planeta_balkony.mjs` hlídá dělení zdi mezi byty, výběr stěn, podíly podle zemí, shodu blízké
a vzdálené podoby a to, že před balkony nezůstala stará římsa, parapet ani cedule.
