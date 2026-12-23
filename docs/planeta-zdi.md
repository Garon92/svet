# Hradby, zdi a průchody domy

Mapa vede dlouhou zeď často jako jeden dům. Dům má ve hře rovný vršek, takže Hladová zeď na Petříně
vyrostla dole ve svahu do 81 metrů a měla okna. Městské hradby zakreslené čárou naopak úplně chyběly,
třeba v Ávile. A z průchodů domy se otevřela jen část, protože spolehlivý údaj o nich chodil
z dobrovolnického serveru, který často neodpovídá.

## Data pro celý svět

[Nástroj](../tools/build_planeta_zdi.py) stáhne z veřejné kopie OpenStreetMap ve službě
[QLever](https://qlever.dev/) cesty se značkou `tunnel=building_passage` a hradby (`barrier=city_wall`,
`historic=citywalls`). Spojí navazující úseky, zjednoduší je na desítky centimetrů a rozdělí podle polohy.
Stav z 23. 12. 2026:

| Obsah | Počet |
| --- | ---: |
| průchody domy | 392 211 |
| hradby a jejich části | 71 490 |
| soubory | 194, dohromady 4,8 MB |
| co stáhne jedno přistání | většinou jeden soubor, 15 až 34 kB |

Soubory leží v [data/planeta/zdi](../data/planeta/zdi), čte je [zdi-mapa.js](../assets/planeta/zdi-mapa.js).
Je to odvozená databáze © přispěvatelé OpenStreetMap pod
[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Dobrovolnický server už pro průchody hra
nepotřebuje, z jeho odpovědi bere dál ploty, vchody a účely ploch. Když se soubor nestáhne, zůstane
u dřívějších zdrojů.

## Zdi ve svahu

[Postup](../assets/planeta/hradby.js):

- Zeď se rozdělí napříč na kusy. Kus smí po délce klesnout asi o metr, takže koruna zdi jde po stupních
  s terénem. Rovná zeď zůstane v kusech do 26 metrů. Za 420 metry od hráče stačí hrubší dělení.
- Výšku omezuje tloušťka: dvoumetrová zeď má nejvýš asi pět metrů, šestimetrová dvacet. Letecké měření
  totiž u zdi v parku často změří koruny stromů a v mapě bývá výška zaokrouhlená (Hladová zeď 10 m,
  ve skutečnosti 4 až 6 m).
- Čára z mapy dostane tloušťku podle výšky. Bez údaje má městská hradba 7 metrů, jiná zeď 4,6 metru.
  Zřícenina je nízká, nepravidelná a nemá zuby.
- Zdivo je podle kraje: ve střední Evropě kámen, v Polsku a v Nizozemsku cihla, v Marrákeši růžová hlína,
  v Číně šedá cihla.
- Kde zdí prochází cesta, vznikne brána. Nízká zeď a široká silnice mají mezeru. Stezka po ochozu nebo
  cesta podél paty zdi bránu neotevře.
- Když je tatáž zeď v mapě jako čára i jako dům, postaví se jednou.

Úzké domy v řadě zůstávají domy. V Hanoji jsou stovky domů širokých 2,3 až 3,4 metru, zeď se od nich
pozná tak, že má aspoň po jedné straně volno.

Výška, tloušťka a podoba zdí bez údaje v mapě jsou odhad. Věže hradeb jsou v mapě někdy jen body, ty
hra nestaví.

## Lomené a rozvětvené průchody

Rovný průchod otevírá [původní postup](planeta-budovy.md#pěší-průchody). Neuměl ale chodbu za roh,
pasáž se třemi vchody ani odbočku. Pro ně je [chodby.js](../assets/planeta/chodby.js):

- Trasa se srovná a rozdělí na rovné pruhy. Pruhy se uvnitř domu překrývají a stěny se kreslí jen tam,
  kde do nich neústí jiný pruh.
- Konec trasy do 2,6 metru za fasádou se k ní dotáhne, protože obrysy domů z dlaždic bývají posunuté.
- Chodba bez spojení s ulicí nebo dvorem se neotevře. Slepá chodba má na konci zeď.
- Soukromé průchody zůstávají zavřené, stejně tak průchody v klenutých branách věží, když by se kvůli
  další cestě musela klenba zbourat.

### Kolik průchodů se otevře

Zkouška vezme všechny skutečné veřejné průchody z mapy, které vedou domem, a podle fyziky hry ověří, jestli se
jimi dá projít. Čtverec 2,5 × 2,5 km, 23. 12. 2026:

| Město | Průchodů | Dřív | Teď |
| --- | ---: | ---: | ---: |
| Praha, Staré Město | 271 | 37 % | 91 % |
| Berlín, Mitte | 230 | 54 % | 98 % |
| Varšava, Staré Město | 112 | 57 % | 94 % |
| Paříž, Opéra | 100 | 41 % | 98 % |
| Boloňa | 99 | 21 % | 94 % |
| Lyon, Vieux Lyon | 98 | 28 % | 94 % |
| Dohromady | 910 | 41 % | 95 % |

Varšavu a Lyon jsme při ladění nepoužili. Zbylé průchody jsou hlavně v domech nižších než průchod, v domech,
které mapa vede jako zeď nebo sloup, a na místech s průchody v různých patrech.

## Testy

```sh
node --test tools/test_planeta_zdi.mjs tools/test_planeta_chodby.mjs tools/test_planeta_pruchody.mjs tools/test_planeta_klenba.mjs
```

Hlídají soubory a rejstřík, výšku a dělení zdí, brány, trubkové domy, dvojí zakreslení a zříceniny. U chodeb
procházejí osu i její okraje a paprsky z lomů a křižovatek ověřují, že nikde není vidět do zdiva.
