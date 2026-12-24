# Barvy a stavivo stěn podle zemí

O barvě a stavivu domu mapa většinou mlčí. Hra dřív obarvila celý světadíl několika odstíny a obyčejný domek
omítla všude stejně: v Londýně, v Bostonu i v Jerevanu. Teď se řídí zemí a krajem.

**Všechno na této stránce je odhad.** Stavivo nebo barva zapsaná v mapě, úřední registr budov a barvy změřené
z volných fotek mají vždy přednost.

## Omítky zemí

[omitky-zeme.js](../assets/planeta/omitky-zeme.js) má pro každou zemi 24 odstínů. Častější barva se v seznamu opakuje.
Soubor vytváří skript:

```bash
node tools/build_planeta_omitky.mjs <složka na stažené statistiky>
```

Skript vychází z toho, jak často mapaři v jednotlivých zemích zapisují `building:colour` a `building:material`
([taginfo pro výřezy Geofabrik](https://taginfo.geofabrik.de/), © přispěvatelé OpenStreetMap, ODbL). Data samotná
nestačí a skript je upravuje:

- Nápadný dům si o zápis řekne spíš než béžový. V Česku jsou zapsané barvy asi dvakrát sytější než omítky změřené
  na fotkách Prahy, proto se sytost všude snižuje a tmavé tóny zesvětlují.
- Kód barvy odečtený z fotky má větší váhu než pouhý název.
- Země s málo záznamy přebírá část barev od sousedů.
- Barvy cihel se vynechají podle podílu cihlových domů. Cihly mají vlastní odstíny.

Česko zůstává u odstínů naměřených na pražských fotkách. Města proslulá svou barvou (Džódhpur, Burano, Kyklady)
mají vlastní řádek v [kraje.js](../assets/planeta/kraje.js).

Názvy barev převádí [barvy-mapy.js](../assets/planeta/barvy-mapy.js). „Blue“ v mapě neznamená svítivou modrou
z obrazovky, ale obvyklý modrý nátěr. Hlavní odstíny jsou střed z kódů, které mapaři odečetli ze skutečných domů.

## Cihla, prkna, kámen

[stavivo-kraje.js](../assets/planeta/stavivo-kraje.js) drží podíly režných cihel, prken a kamene ve 124 zemích
a zvlášť v krajích, které se od zbytku země liší. Pár příkladů:

| Místo | Obyčejný domek |
| --- | --- |
| Anglie, Nizozemsko, Dánsko, sever Německa, Texas, Melbourne | převážně režná cihla |
| Nová Anglie, Seattle, Norsko, Švédsko, jih Chile | převážně prkna v místních nátěrech |
| Bath, Jeruzalém, Malta, Arménie, Halič | převážně nebo často kámen v místní barvě |
| Střední Evropa, Středomoří, Latinská Amerika | převážně omítka |

Podíly vycházejí ze stejných statistik jako omítky. Ručně jsme opravili země, kde mapaři zapisují konstrukci
schovanou pod omítkou, třeba Polsko. Hranice krajů jsou kruhy a rovné čáry, ne skutečné hranice.

Tři pětiny domů se řídí sousedstvím o velikosti asi 90 metrů, protože ulici stavěl často tentýž stavitel. Číslo
sousedství závisí jen na poloze na Zemi. Dům tak má stejné stěny, ať se přistane kdekoli.

Obklad mění materiál zdi a její barvu. Okna, dveře, střecha i tvar domu zůstávají podle jeho druhu. Do materiálu
putuje v příznacích průčelí: nejvyšší příznak s nenulovým číslem na třetím a čtvrtém bitu znamená cihlu, prkna nebo kámen.

## Slepé stěny řadových domů

Úzký řadový dům má průčelí i zadní stěnu kratší než boky. Hra kratší stěny považovala za slepé štíty, takže v řadě
domů vznikaly souvislé zdi bez oken. Rozhoduje teď směr: stěna souběžná s průčelím okna má, slepá může být jen stěna
napříč. V Bathu ubylo slepých stěn obrácených do ulice z 12 na 4 procenta, v Londýně z 9 na 6 (počítáno na jednom místě
v každém městě).

## Kůlny a garáže u domů

Mapa kreslí na zahradách tisíce drobných staveb bez popisu. Hra z nich dřív dělala omítnuté domečky s okny.
[kulny.js](../assets/planeta/kulny.js) teď rozhoduje takto:

- Stavba označená jako kůlna, bouda nebo garáž do 60 m² je přístavek v každé zemi.
- Stavba bez popisu je přístavek, jen když má nejvýš 38 m², stojí volně, má kolem sebe aspoň šest dalších staveb
  a žádný údaj o výšce, patrech ani stáří. Platí to jen v bohatších zemích. V Kampale nebo Dháce bývá tak malá stavba domovem.
- Osamělá chata v krajině zůstává chatou.

Stavivo se losuje podle země: na severu Evropy převažují prkna, v Japonsku a Austrálii plech, ve Středomoří zdivo.
Ve vnitroblocích přibývá zděných. Přístavek má úzké prkenné nebo plechové dveře, případně garážová vrata, a nemá okna,
zvonek ani domovní světlo. Vše je odhad, údaj z mapy má vždy přednost.

## Testy

[test_planeta_stavivo.mjs](../tools/test_planeta_stavivo.mjs) hlídá zápisy barev, světlost omítek, podíly staviva
ve dvaadvaceti městech, přednost známých údajů a okna řadových domů.
[test_planeta_kulny.mjs](../tools/test_planeta_kulny.mjs) hlídá, co je a co není přístavek, a jeho stavivo i dveře.
