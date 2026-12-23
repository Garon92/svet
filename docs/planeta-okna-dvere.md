# Okna, dveře a slepé zdi podle zemí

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
| Plný zděný parapet balkonu | země | [parter.js](../assets/planeta/parter.js) |
| Hliněné domy a jejich barva | země a podnebí | [mistni-raz.js](../assets/planeta/mistni-raz.js), [domy.js](../assets/planeta/domy.js) |
| Plechové střechy | země | [krytina.js](../assets/planeta/krytina.js) |

**Okna.** Osm podob: posuvné, výsuvné, s příčkami, lamelové, s ocelovou mřížkou, jednodílné, dvoudílné a zavřené plné
okenice. Rám je bílý, hliníkový, tmavý nebo hnědý. Tabulka má 196 zemí. Spojené státy se dělí: na východě
převládají výsuvná okna, na jihozápadě posuvná.

**Dveře.** Kazetové, jednokřídlé, hladké, mřížové, prkenné, plechové a pancéřové. Krámek v chudší zemi prodává rovnou
z ulice, místo výlohy má otevřený vchod a za ním police se zbožím. Zboží je smyšlené a nemá žádné nápisy.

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

## Testy

`node --test tools/test_planeta_okna_zeme.mjs` porovná oba výpočty na jedenácti tisících polí, zkontroluje součty podílů
u všech zemí, meze šestnáctibitových údajů, shodu blízké a vzdálené podoby domu a volný sloupec nade dveřmi.
