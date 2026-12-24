# Letiště

Živá planeta kreslila letiště jako pole s fotkou země a z odbavovacích hal dělala bytové domy nebo paláce. Teď mají
dráhy, stojánky, haly, hangáry, věže i noční světla. Funguje to na celém světě, od Heathrow po prašnou dráhu v Serengeti.

## Odkud jsou údaje

| Co | Zdroj |
| --- | --- |
| Osy drah a pojezdů, plochy, východy k letadlům, heliporty, čísla drah | vrstva `aeroway` z OpenStreetMap (OpenMapTiles) |
| Šířka dráhy, posun osy, posunutý práh, krajnice, odstín asfaltu | letecký snímek |
| Kde je beton a kde tráva | letecký snímek spolu s ESA WorldCover |
| Sklon | výškopis, vyhlazený jen na zpevněných plochách |

Všechno ostatní je odhad: přesné místo značek, cedule, větrné rukávy, světla, účel a výška většiny staveb.

## Dráhy

`letiste.js` spojí kusy dráhy rozříznuté dlaždicemi mapy a z příčného řezu snímkem změří šířku. Bílé postranní čáry
musí být po obou stranách stejně daleko od osy. Bez snímku rozhodne plocha v mapě nebo délka dráhy.

Pruhy na prahu, číslo, místa pro dosednutí a osa odpovídají mezinárodním pravidlům (ICAO, příloha 14), ve Spojených
státech pravidlům FAA. Počet pruhů prozradí šířku: 4 pruhy na 18 metrech, 6 na 23, 8 na 30, 12 na 45 a 16 na 60.

Travnatou a prašnou dráhu pozná hra podle pokryvu a barvy. Nemaluje na ni čáry a nedává k ní asfalt. Dráhy
hydroplánů na vodě vynechá.

## Povrch a výšky

Letiště má vlastní rastr po dvou metrech: dráha, pojezd, stojánka, trávník, nezpevněná dráha. Stín a střechu
snímek nevysvětlí, povrch pod nimi se převezme z nejbližšího viditelného místa. Suchá tráva je na snímku skoro šedá,
proto musí být tam, kde družice hlásí trávu, barva opravdu neutrální.

Výškopis z družic má na letištích boule po letadlech a halách. Každé zpevněné místo dostane výšku roviny proložené
okolím do 100 metrů, takže sklon dráhy v Lukle zůstane. Dno a hladina jezera nebo moře se nemění.

Na stojánce nerostou stromy, nestojí tam lampy ani lavičky a nechodí tam lidé z ulice.

## Stavby

- **Odbavovací hala** stojí u východů k letadlům nebo navazuje na jinou halu. Má skleněnou stěnu a v noci svítí.
- **Hangár** hledí na zpevněnou plochu, vrata má jen na té straně.
- **Řídicí věž** dostane štíhlý dřík, ochoz a širší prosklenou kabinu. Celková výška zůstane podle mapy.
- **Obrysy z počítačového rozpoznávání** (VIDA) někdy označí za dům stojící letadlo. Na ploše se takové obrysy vynechají.
- **Chybějící domy** se v areálu letiště neobkreslují, protože beton družice často považuje za střechy.

Karta stavby i panel „Data“ říkají, co je odhad.

## Testy

`node --test tools/test_planeta_letiste.mjs` zkouší na umělých datech čtení mapy, spojení drah, šířku a práh ze snímku,
beton a trávu, vyhlazení výšek vedle vody, značení, účel staveb a řídicí věž.
