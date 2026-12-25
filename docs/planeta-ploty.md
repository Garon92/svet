# Zdi a ploty kolem domů

Bez plotů působila předměstí jako domy rozsypané po trávníku. Mapa oplocení většinou nezná, hra
ho proto kolem domů odhaduje na celém světě.

## Kde pozemek končí

Volný katastr pro celý svět není. [Rozdělení na pozemky](../assets/planeta/pozemky.js) vychází
jen z obrysů domů a z ulic:

1. Ulice rozdělí okolí na bloky. Příjezd k domu ani ulička na parkovišti blok nedělí.
2. Kůlna nebo garáž se přiřadí k nejbližšímu většímu domu. V části světa patří k jednomu dvoru
   víc stavení, například v Mali.
3. Blok se dělí rovnými řezy podél a napříč domů, pokaždé nejširší mezerou. Vznikne tak společná
   zadní hranice a boční ploty kolmo k ulici, jak se čtvrti dělí i doopravdy.
4. K ulici sahá pozemek po kraj chodníku. Kde v zemi stojí zdi až u domů, posune se hranice k nim.
   Kde soused chybí, uzavře se zahrada devět metrů za domem.
5. Průčelí je strana k nejbližší vozovce. Chodník zakreslený zvlášť k ní patří, pěšina v parku ne.

Počítá se až blok, který hra právě kreslí. Vedlejší výřez za letu vyjde stejně.

## Co kolem pozemku stojí

[Zvyklosti zemí](../assets/planeta/ploty-zeme.js) popisují 258 zemí a území. Říkají, jaký plot
bývá do ulice, jaký mezi zahradami a jak často je v něm branka nebo vjezd. V USA zůstává trávník
před domem otevřený, v Rusku ho zavírá plech nebo prkna, v Egyptě zeď. Sousedé se napodobují,
část plotů ve čtvrti proto vychází stejně.

Skupiny zemí jsme sepsali ručně jako odhad. Rozdíly mezi zeměmi uvnitř skupiny upravují
[podíly ze značek](../assets/planeta/ploty-podily.js) `barrier` a `fence_type` v OpenStreetMap.
V mapě jsou i ohrady pastvin a hřiště, hra proto podíl nepřebírá přímo.

[Rozmístění](../assets/planeta/ploty-domu.js) vynechá činžáky, úřady, haly, obchody v přízemí,
vodu, hřiště, parkoviště a místa, kde oplocení zakreslili lidé. Každý plot má do ulice branku nebo
vrata, ta stojí tam, kudy vede [vjezd k domu](planeta-vjezdy.md). U krámku se plot do ulice nestaví.

[Kresba](../assets/planeta/plot-kresba.js) má dvacet druhů od živého plotu po hliněnou zeď.
Prkna, vlny plechu i pletivo kreslí shader do jediné plochy, v dálce se úseky spojují. Mezi
plaňkami a mříží prochází slunce i do stínu.

## Chůze a auta

Plotem se projít nedá, brankou a vraty ano, i když jsou zavřené. Auta, která hra odhadla na
chodník nebo do zálivu za ním, plotu ustoupí. Auta na parkovištích z mapy mají přednost před plotem.

## Jak přesné to je

Hranice i druh plotu jsou odhad. Hranice jsme porovnali s leteckými snímky třinácti čtvrtí. Přední
a boční sedí většinou na plot viditelný na snímku, zadní bývá posunutá tam, kde jsou zahrady různě
dlouhé. Konkrétní plot ve skutečnosti stát nemusí.

## Obnova tabulky

```bash
python3 -I tools/build_planeta_ploty.py <složka na stažené statistiky plotů>
```

Statistiky poskytuje [taginfo pro výřezy Geofabrik](https://taginfo.geofabrik.de/), staženo
24. 12. 2026. Chování hlídá `tools/test_planeta_pozemky.mjs`.
