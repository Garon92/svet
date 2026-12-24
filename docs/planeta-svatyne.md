# Chrámy, mešity a pagody světa

Mapa u chrámu většinou říká jen půdorys, víru a někdy výšku. Hra z toho dřív udělala evropský kostel s gotickými okny,
kamenný kvádr, a u neoznačených síní dokonce činžák. Teď má každá víra v každé části světa vlastní podobu.

**Podoba je odhad.** Polohu a půdorys bere hra z mapy, víru také. Tvar střech, barvy, minarety, lucerny a sochy
doplňuje podle toho, jak se podobné stavby v dané zemi obvykle stavějí. Konkrétní chrám může vypadat jinak. Karta stavby
proto vždy uvádí, co je z mapy a co hra odhadla.

## Slohy

| Kde | Co hra staví |
| --- | --- |
| Turecko a Balkán, Egypt a Blízký východ, Maghreb, Perský záliv, Jemen, Írán a Střední Asie, Indie a Pákistán, Indonésie a Malajsie, Afrika, Sahel | deset podob mešit: tvar kopule a minaretu, kachle, pruhované zdivo, hlína; mihráb míří k Mekce |
| Japonsko, Čína, Korea, Vietnam | dřevěné síně s velkou taškovou střechou, v Japonsku také šintoistické svatyně s bránou torii |
| Thajsko, Laos, Kambodža, Barma | vat se stupňovitou střechou, stúpy, khmerské věže u Angkoru, cihlové chrámy v Baganu |
| Indie, Nepál, Srí Lanka, Himálaj | severoindická věž, jihoindický chrám s bránami gopuram, Kérala, nepálské patrové chrámy, tibetské kláštery, gurdváry |
| Jáva a Bali | kamenné čandi, balijské věže meru |

Pravidla jsou v [svatyne.js](../assets/planeta/svatyne.js), modely v [svatyne-modely.js](../assets/planeta/svatyne-modely.js),
[svatyne-mesity.js](../assets/planeta/svatyne-mesity.js) a [svatyne-pagody.js](../assets/planeta/svatyne-pagody.js).
Víru, kterou mapa uvádí jen u bodu, dostane stavba pod ním nebo těsně vedle.
Pokud z bodu vychází modlitebna v zemi, kde bývá v obyčejném domě, zůstane domem.

## Areály

Velké chrámy a paláce východní Asie mají v mapě označenou jednu síň. Ostatní síně, kryté chodby a brány kolem ní jsou
bez údajů. Hra je k areálu přidá, když od nich nevede ulice pro auta, neodděluje je silnice a nestojí v řadě domů.
Neoznačené stavby převezmou sloh největšího chrámu v areálu. Ve Vietnamu stojí svatyně mezi domy, proto se tam
přidávají jen chodby, které se jich dotýkají. Že stavba k areálu patří, je odhad a karta to říká.
Výpočet je v [svatyne-arealy.js](../assets/planeta/svatyne-arealy.js).

Stejně se skládají císařské paláce a bílé japonské hrady. Hlavní věž hradu vzniká z pater, která uvádí mapa.

## Pagody

Pagodu pozná hra podle značky, podle památky s nejméně třemi patry, nebo podle štíhlé věže uvnitř areálu.
Výška z mapy se dodrží přesně. Když v mapě chybí, je výška i počet pater odhad. Dřevěné pagody staví hra v Japonsku
a Koreji, zděné v Číně, s taškovými okapy v jižní Číně, na Tchaj-wanu a ve Vietnamu.

## Stavby, které visely ve vzduchu

Některé díly začínají v mapě až ve výšce a spodek chybí. Horní patro Angkor Vatu proto viselo 23 metrů nad zemí
a podobně několik mrakodrapů v Singapuru. [opory.js](../assets/planeta/opory.js) takový díl spustí na nejbližší
střechu pod ním nebo až na zem. Skupině dílů postaví společnou podnož, nad silnicí sloupy. Tenké přístřešky a lávky
opřené o sousední domy nechává být. Doplněná podnož je odhad.

## Testy

`node --test tools/test_planeta_svatyne.mjs tools/test_planeta_opory.mjs` ověří sloh podle víry a země, všechny modely
bez neplatných čísel a s omezeným počtem trojúhelníků, výšku pagod, hranice areálů a dosednutí visících dílů.
