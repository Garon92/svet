# Haly, dílny a skleníky

Mapa u velkých nízkých staveb často neříká, k čemu slouží. Živá planeta z nich dřív dělala bytové domy plné oken,
i když šlo o skladiště nebo skleník. `assets/planeta/haly.js` jim po načtení místa dá účel podle rozměrů, okolí a snímku.
Všechno, co takhle vznikne, je odhad. Karta stavby i panel „Data“ to říkají.

## Podle čeho se rozhoduje

Hloubka je vzdálenost od stěny k nejvzdálenějšímu místu uvnitř. Byt potřebuje denní světlo, proto domy s byty bývají
hluboké do 7 metrů od každé stěny. Stavba s hloubkou 9,5 metru a víc má uprostřed tmu, takže se v ní nejspíš nebydlí.

Letecký snímek ukáže střechu. Hala ji má jednolitou, slepený blok domků pestrou. Hra měří medián jasu, sytosti, kresby
(rozdíl sousedních bodů) a skvrn (rozdíl sousedních čtverců 9 × 9 m).

Kolik lidí kolem bydlí, říká mapa GHS-POP. Skleníky na jihu Španělska i Turecka stojí v místech do 1 500 obyvatel
na km², bílé ploché střechy ve městech tam mají tisíce až desetitisíce. ESA WorldCover fóliovníky nerozezná,
vede je jako zástavbu nebo vodu.

| Co hra pozná | Podmínky |
| --- | --- |
| Fóliovník | bílá jednolitá střecha, řídké osídlení, nízké okolí, aspoň čtyři podobné do 240 metrů |
| Skleník z tabulí | totéž s šedou jemně proužkovanou střechou, jen v zemích, kde se pod sklem pěstuje |
| Hala | hloubka aspoň 9,5 m, jednolitá střecha, nejvýš 11,5 m vysoká (velká až 16 m) |
| Prodejna | hala v obchodní zóně |
| Dílna | menší stavba v průmyslové zóně, v chudších zemích až od větší plochy |

Stavby se známým účelem, dvorem, více než dvěma patry nebo složitým obrysem zůstanou beze změny.

Zkouška naslepo na 35 místech světa: účel známých staveb jsme smazali a nechali hru hádat. Z 4 100 bytových domů
zařadila 9 mezi haly (0,2 %). Z 1 405 hal a obchodů poznala 32 (2,3 %), zbytek nechala jako dosud. Pravidlo je tedy
opatrné. Meze jsme ladili na části stejných míst.

## Jak se staví

Skleník staví `sklenik.js`. Lodě jsou široké asi 4 metry pod sklem a 8 metrů pod fólií, hřebeny běží směrem, který je
vidět na snímku. Stěny a střecha mají vlastní kód, takže materiál kreslí tabule, fólii i rostliny za ní. Zdálky stačí
rovná střecha. Výška z mapy nebo z měření má přednost před odhadem.

Stěnu haly kreslí `fasada.js` v metrech nad zemí: trapézový plech, vodorovné panely, nebo sokl z tvárnic. K tomu
rolovací vrata, nakládací rampy, malé dveře a pás oken pod střechou. V noci nad vraty svítí lampa.

## Karta stavby

`stavby-popisy.js` pojmenuje stavbu podle účelu z mapy (škola, nádraží, bytový dům…) a řekne, co hra jen odhadla.
Do 24. 12. 2026 se stavby s účelem odhadnutým podle zóny chybně představovaly jako kostel.

## Testy

`node --test tools/test_planeta_haly.mjs` zkouší rozpoznání na umělých snímcích, střechu skleníku bez děr a překryvů,
metry na stěnách a texty na kartě.
