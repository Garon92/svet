# Ulice světa v Živé planetě

[Přehled hry](planeta.md) · [Krajina a zástavba](planeta-oblasti.md) · [Původ dat](planeta-zdroje.md)

Na předměstí Kampaly nebo v Timbuktu bývá obytná ulice hliněná, v Nizozemsku cihlová,
na Filipínách betonová. Mapa přitom povrch u velké části ulic neuvádí. Hra dřív všechny
takové kreslila asfaltem s bílou čárou uprostřed a s chodníky po obou stranách.

## Z čeho ulice jsou

Známý povrch z OpenStreetMap se nikdy nemění. Kde chybí, [odhadne ho hra](../assets/planeta/ulice-kraje.js):

1. **Sousední ulice.** Nejvíc váží ulice se známým povrchem do vzdálenosti asi 300 m, hlavní
   a obytné zvlášť.
2. **Země.** [Tabulka 201 zemí a území](../assets/planeta/ulice-zeme.js) udává, kolik obytných
   ulic je nezpevněných a kolik zpevněných je z betonu, zámkové dlažby nebo kostek.
3. **Zástavba.** V hustém centru bývá asfalt i tam, kde je na okraji města hlína.

- Los drží na místě v krajině. Sousední výřez proto dojde ke stejnému povrchu
  a ulice téže čtvrti se spíš shodují.
- Polní a lesní cesty bez údaje jsou z hlíny nebo štěrku, stejně tak pěšiny, parkoviště
  a dvory mezi hliněnými ulicemi.
- Pěšina v parku nebo v lese bez údaje má povrch známých pěšin do 300 m. Kde žádné nejsou, je
  z asfaltu nebo mlatu, v zemích s hliněnými ulicemi z hlíny. Dřív tam ležela zámková dlažba.
- Hliněná ulice nemá chodník, obrubník, čáry ani vyasfaltovaná parkovací stání. Má vyježděné
  koleje a roztřepený okraj. Barvu bere ze zdejší půdy. Mezi kolejemi polní cesty roste tráva.
- Chodník chybí v části obytných ulic podle podílu v zemi: v Japonsku ve většině, v Česku
  hlavně na vsi.

### Ohyby a konce

Ulice se kreslí po rovných úsecích. Do prosince 2026 každý končil kolmo a na vnější straně ohybu
zůstal klín bez povrchu. Ve 28 místech jsme jich napočítali obvykle 11 na kilometr, většina byla
širší než 30 cm. Teď se oba úseky [seříznou v ose úhlu](../assets/planeta/ohyby.js), a to i tam,
kde mapa ulici rozdělila na dvě linky. Pěšiny a cesty bez asfaltu končí půlkruhem.
Kontrola: `node --test tools/test_planeta_ohyby.mjs`.

### Jak přesné to je

Kontrola z 23. 12. 2026 v 53 městech a vesnicích: u poloviny ulic se známým povrchem jsme údaj
skryli a nechali ho odhadnout.

| Místo | Nezpevněných ve skutečnosti | Podle odhadu |
| --- | --- | --- |
| Timbuktu, Mali | 98 % | 97 % |
| Pikine, Senegal | 66 % | 70 % |
| Předměstí Nairobi, Keňa | 52 % | 58 % |
| Siem Reap, Kambodža | 24 % | 22 % |
| Bamako, Mali | 7 % | 26 % |
| Villa El Salvador, Peru | 6 % | 6 % |
| Český Krumlov | 4 % | 5 % |
| Dakar, Senegal | 0 % | 6 % |

Podíl v místě se lišil průměrně o 4 procentní body. U konkrétní ulice je to ale jen odhad: správně
vyšlo 87 % délky, a kdyby hra všechny prohlásila za zpevněné, trefila by se u 85 %. Zmapované
ulice navíc nemusejí odpovídat těm nezmapovaným.

## Čáry, obrubníky a chodníky

[Značení](../assets/planeta/znaceni.js) se řídí zemí, druhem ulice a počtem pruhů. V obytné ulici
střední čára není, pokud nemá víc než dva pruhy nebo není širší než 9,6 m.

- **Žlutá střední čára:** Amerika kromě Chile, Norsko, Čína, Korea, Tchaj-wan, Thajsko a Vietnam.
- **Žlutý kraj vozovky:** jih Afriky, Izrael, Irsko a země Perského zálivu.
- **Pruhované obrubníky** na části hlavních ulic: černobílé třeba v Indii, Egyptě a Nigérii,
  černožluté v Pákistánu a v Zálivu, červenobílé v Maroku a Thajsku.
- **Žlutý vodicí pás pro nevidomé:** Japonsko, Korea, Čína a Tchaj-wan.
- **Bílé čáry u kraje obytných ulic bez chodníku:** Japonsko.

Seznamy zemí jsou odhad. V pramenech jsme ověřili jen
[žlutou čáru](https://en.wikipedia.org/wiki/Yellow_line_(road_marking)) v USA, Kanadě a Norsku.

## Jak jsou ulice široké

Mapa zná skoro vždy jen druh ulice. Dřív proto měla každá obytná ulice 5,5 metru. Na leteckých
snímcích jsme změřili 278 úseků ulic v 84 čtvrtích po celém světě. Polovina vozovek měla od obrubníku
k obrubníku víc než osm metrů, protože k ní patří i místo pro stojící auta.

[Odhad šířky](../assets/planeta/sirky-ulic.js) vychází z těchto měření a skládá se z několika kroků:

1. Podél ulice se po osmi metrech změří vzdálenost domů na obou stranách.
2. Ze vzdálenosti průčelí, hustoty obyvatel, druhu ulice, bohatství země a přirážky země vyjde šířka.
   U zemí, kde jsme neměřili, je přirážka odhadnutá podle sousedů.
3. Navazující kusy téže ulice se vyrovnají, aby se obrubník nelámal u každého domu.
4. Vozovka se nerozšíří přes nejbližší dům ani do vody, do protisměru vedeného zvlášť a do chodníku
   s vlastní osou. Domů, které trčí do vozovky, tím ve sto zkušebních čtvrtích ubyla zhruba polovina.
   Ty zbylé stojí v silnici už podle mapy.

Kde je mezi domy méně než sedm metrů, sahá dlažba od zdi ke zdi a chodí se po ní. Chodník v bloku
vysokých domů vede až k průčelí, před nízkými domy zbývá místo na předzahrádku. Šířku uvedenou v mapě hra nemění.
Mimo zástavbu zůstává obvyklá šířka silnice, v Severní Americe a v Austrálii větší.

Na týchž 278 úsecích klesla průměrná chyba z 3,1 na 1,9 metru. Polovina ulic sedí do metru a půl,
73 % do dvou metrů. Rozdíly mezi ulicemi hra spíš zmírňuje, takže hodně široké ulice vycházejí užší.

## Auta u obrubníku

Na 253 úsecích jsme spočítali i stojící auta. Z toho vznikla [pravidla pro řady](../assets/planeta/rady-aut.js):

- Čím širší ulice, hustší čtvrť a bohatší země, tím víc míst je obsazených. V jednosměrkách
  a mezi souvislými domy bývá plněji.
- Vždycky zbude místo na jízdu. V obytné ulici je to aspoň 3,6 metru, v jednosměrce tři.
- V Česku, Polsku a na Slovensku se v širokých ulicích často stojí kolmo nebo šikmo, v Německu,
  Británii a v Americe téměř nikdy.
- V Japonsku auta na ulici skoro nestojí.
- Zákaz stání a vyznačené stání z mapy mají přednost.

Podíl obsazených míst se od skutečnosti v jedné ulici liší v průměru o pětinu. Kde a jaká auta doopravdy
stojí, hra neví. Jednotlivá [stání](../assets/planeta/zivot-parkovani.js) se počítají od začátku mapové
ulice, takže po přeletu do sousedního výřezu zůstanou auta na svých místech. Vynechají se křižovatky,
přechody, zastávky, vjezdy na dvory a svahy. Jízdní pruh, čáry i dráhy aut a kol se posunou do místa,
které vedle nich zbylo.

Stojící auta kreslí [samostatná vrstva](../assets/planeta/zivot-stojici.js). Výšku a sklon každého auta
určí jednou a seznam pro grafiku mění, jen když hráč popojde nebo se otočí. Najednou jich ukáže nejvýš 420,
na telefonu 90.

## Kolik je kde aut

V chudších zemích je vozidel na silnici i na parkovištích méně a chodců víc. Násobek vychází
z odmocniny HDP na obyvatele, naplno platí od 30 tisíc dolarů v paritě kupní síly. Je to herní
odhad, počty registrovaných aut hra mimo Evropu nezná.

## Obnova tabulky

```bash
python3 -I tools/build_planeta_ulice.py <složka na statistiky ulic> <soubor na HDP>
```

Skript stáhne chybějící statistiky z [taginfo pro výřezy Geofabrik](https://taginfo.geofabrik.de/)
a [HDP Světové banky](https://data.worldbank.org/indicator/NY.GDP.PCAP.PP.CD). Údaje zemí s málo
ulicemi přitahuje k průměru světadílu. Chování hlídá `tools/test_planeta_ulice_sveta.mjs`.
