# Letiště

Živá planeta kreslila letiště jako pole s fotkou země a z odbavovacích hal dělala bytové domy nebo paláce. Teď mají
dráhy, stojánky, haly, hangáry, věže i noční světla a stojí na nich letadla, nástupní mosty a vozy. Funguje to na celém
světě, od Heathrow po prašnou dráhu v Serengeti.

## Odkud jsou údaje

| Co | Zdroj |
| --- | --- |
| Osy drah a pojezdů, plochy, východy k letadlům, heliporty, čísla drah | vrstva `aeroway` z OpenStreetMap (OpenMapTiles) |
| Šířka dráhy, posun osy, posunutý práh, krajnice, odstín asfaltu | letecký snímek |
| Kde je beton a kde tráva | letecký snímek spolu s ESA WorldCover |
| Sklon | výškopis, vyhlazený jen na zpevněných plochách |
| Místo, směr a velikost letadel | letecký snímek |
| Nástupní mosty | lávky pro pěší z OpenStreetMap, jinde odhad |

Všechno ostatní je odhad: přesné místo značek, cedule, větrné rukávy, světla, účel a výška většiny staveb, nátěry letadel,
vozy a stožáry.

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

## Letadla

`letadla-snimek.js` hledá na snímku podobu osmi předloh (sportovní, malý tryskáč, turbovrtulové kratší a delší, regionální,
úzké, široké a čtyřmotorové letadlo) ve 24 směrech. Střecha nebo přívěs vyplní i místa vedle trupu, proto se kontroluje, že
je tam zem. Na světlém betonu mezi vozíky rozhodnou ramena kříže. O typu nakonec rozhoduje změřené rozpětí.

Kolik stačí jistoty, záleží na okolí:

- Osamělé sportovní letadlo musí být zřetelné. V řadě vedle jistých stačí slabší podoba a o směru napoví sousedé.
- Kde stojí víc jistých tryskáčů a jen pár východů, je letiště soukromých letadel. Tam stačí méně i u ostatních a velká
  letadla jsou soukromá, ne dopravní.
- Malý nález na ocasu nebo křídle velkého letadla se zahodí.

Při kontrole od oka bylo mezi 106 náhodně vybranými nálezy asi 5 omylů. V Palo Altu našel hledač 182 letadel, bez
pravidla o řadách jen 112.

Od 24. 12. 2026 sahá snímek všude na 768 metrů kolem místa přistání, dřív na některých letištích chyběla i polovina. Na 12
velkých letištích se tím našlo 375 letadel místo 229 (Frankfurt 43 místo 5, Moskva-Šeremetěvo 46 místo 7). Ze 151 nově
nalezených bylo při kontrole od oka nejvýš 8 omylů.

Hledání trvá na velkém letišti dvě až čtyři sekundy. Začíná proto hned, jak dorazí mapa a snímek, a běží ve dvou vedlejších
vláknech (`letadla-delnik.js`), zatímco hra staví město. Na největších letištích tím bývá přistání delší asi o půl až tři čtvrtě sekundy. Když hledání
neskončí do 15 sekund, letadla se nepostaví. Kde mezitím přibyl dům z jiného zdroje, letadlo nestojí.

Vyfocené letadlo by na zemi zůstalo namalované vedle modelu. `letadla-stopy.js` proto pozná, kam padal stín, a letadlo
i se stínem ze snímku zahladí barvou okolí. Sousední svět převezme už nalezená letadla, takže se při přeletu nic nepohne.

Model (`letadlo-tvar.js`) má tři podrobnosti: do 170 metrů 1200–7700 trojúhelníků, do 420 metrů 340–1150 a dál 120–410.
Zblízka se kreslí nejvýš dvanáct letadel, v úsporném režimu čtyři. Nátěry (`letadla-natery.js`) jsou smyšlené, bez
značek skutečných společností. Letadla na stejném kousku letiště mívají stejný.

## Mosty, vozy a světla

`nastupni-mosty.js` napojí most z mapy na levé dveře letadla, u širokého trupu případně dva. Kde mapa mosty nemá, dostane
ho jen letadlo stojící přídí u haly. U prázdného stání zůstane most zaparkovaný.

`letistni-technika.js` rozestaví kolem dopravního letadla zdroj proudu, vozíky, pásy, cisternu, tahač a kužely. Nic se
nepřekrývá s letadlem ani mostem. Letadlo, které podle snímku pojíždí, a soukromá letadla obsluhu nemají.

Velké letiště má u hal stožáry s reflektory. Osvětlují zem, letadla i stěny stejnou cestou jako pouliční lampy.

Do sloupů mostu, vozů a stožárů se narazí, pod trupem a tunelem se projde. Nejdražší případ, Atlanta s 99 letadly, stojí
na grafice M1 Pro asi 1,2 ms na snímek navíc.

## Testy

`node --test tools/test_planeta_letiste.mjs` zkouší na umělých datech čtení mapy, spojení drah, šířku a práh ze snímku,
beton a trávu, vyhlazení výšek vedle vody, značení, účel staveb a řídicí věž.
`node --test tools/test_planeta_letadla.mjs` si letadla sám „vyfotí“ a zkouší hledač, zahlazení snímku, tvary, mosty, vozy
a stožáry.
