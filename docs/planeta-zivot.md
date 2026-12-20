# Živá planeta – lidé, doprava a zvířata

[Přehled hry](planeta.md) · [Krajina a stavby](planeta-oblasti.md) · [Mapové podklady](planeta-zdroje.md)

Mapa určuje průběh cest, reliéf a polohu budov. Všechny postavy, jejich činnosti,
počet aut, jejich rychlost i umístění zvířat jsou **herní odhady**. Hra nesleduje
pohyb skutečných lidí, vozidel ani zvířat. U každého modelu je pro průzkum a
fotoúkoly k dispozici krátký popis a vysvětlení původu.

## Výška a pohyb cestovatele

Na ulici i na náměstí se místní hustota obyvatel z [GHS-POP](planeta-snimky.md)
kombinuje s hustotou domů a zastávek. Obytné čtvrti se tak liší od průmyslových
areálů i při podobném počtu cest. Jde o odhad provozu, stání a pohybu chodců.

Ve scéně odpovídá jedna jednotka jednomu metru. [Cestovatel](../assets/planeta/cestovatel.js)
měří včetně přilby zhruba 1,80 m. Výšku očí 1,59 m pro pohled z první osoby
i pro dalekohled [odvozujeme z rozměrů kostry](../assets/planeta/meritko.js).
Při chůzi rychlostí 1,42 m/s i při běhu rychlostí 3,2 m/s se krok řídí
skutečně překonanou vzdáleností. Na rovině vyskočíš do výšky přibližně 49 cm.
[Hráč](../assets/planeta/pohyb.js) vystoupí na obrubník a v podchodu ho při
vzletu zastaví strop. Kamera za postavou se před zdí přiblíží. Když zbývá
méně než 2,45 m místa, hra dočasně přepne do pohledu z očí.

## Kde potkáš lidi

[Odhad ruchu](../assets/planeta/zivot-okoli.js) používá čtverce o straně
100 metrů a přihlíží i k sousedním čtvercům. Započítává plochu a výšku domů,
počet budov, délku cest, pokryv země i mapové body jako zastávky nebo stojany
na kola. Čím méně údajů máme, tím méně spolehlivě odhadneme, jak je místo
rušné. Na pěších plochách z mapy (kód 102) se lidé procházejí, fotografují
a potkávají ve skupinkách i bez zakreslených tras. U označníků čekají cestující.

## Na cestě

[Simulace](../assets/planeta/zivot.js) přebírá linie cest z mapy a
[stranu jízdy](../data/jizda.json) z profilu oblasti. V Riu jezdí auta vpravo,
v Indii a Keni vlevo. Pokud strana jízdy chybí, auta a kola vynecháme. V Indii
se mezi auty objevují také motorové rikši, v Keni terénní vozy.

- Chodci využívají cesty delší než 22 metrů. U širokých ulic chodí podél okrajů.
  Na březích tří připravených výprav se procházejí i po ručně navržených trasách.
- Od osmi do sedmi večer potkáš nakupující. Brzy ráno a později odpoledne
  přibude běžců. Po osmé večer a před půl šestou ráno provoz řídne
  a autům svítí světla. Rozhoduje herní hodina.
- Cyklisté jezdí po cyklostezkách a vybraných ulicích. Pohyb chodidel na
  pedálech i otáčení výpletu závisí na ujeté vzdálenosti.
- Pro auta vybíráme úseky delší než 35 metrů s šířkou alespoň pět metrů,
  u vyznačených jednosměrek tři metry. Šířka je orientační. Na konci
  obousměrné ulice auto zpomalí a po půlkruhu se vrátí opačným pruhem.
  Na jednosměrce začne znovu na začátku. Z online map využíváme také typ
  cesty a dostupná omezení vstupu. Připravené výpravy obsahují méně údajů.
  Hra neřeší přednost, průjezdy křižovatkami ani vzájemné kolize.
  Na vodě, pod budovami a v prudkém svahu může provoz zmizet.

## U vody

Zdroje dokládají výskyt druhu v daném regionu. Konkrétní scény na břehu jsou
výtvarná kompozice. Mimo připravené výpravy tato vrstva zvířata nevkládá.

| Výprava | Koho hledat | Podklady |
| --- | --- | --- |
| Rio de Janeiro | Racek jižní hledá na pláži potravu. | [Studie UFRRJ o potravě racků na pobřeží Ria](https://rima.ufrrj.br/jspui/handle/20.500.14407/10818) a [popis druhu na BOTANY.cz](https://botany.cz/cs/larus-dominicanus/) |
| Fort Kochi | Volavku stříbřitou poznáš podle dlouhých tmavých nohou a žlutých prstů. | [Pozorování ptáků v Kérale](https://kerala.india.birding.day/v2taxon.php?l=en&s=108) a [popis druhu na BOTANY.cz](https://botany.cz/cs/egretta-garzetta/) |
| Jezero Naivasha | Zebry stepní se pasou u břehu a hroši se brodí vodou. | Kenya Wildlife Service popisuje [hrochy u jezera](https://kws.go.ke/driven-by-curiosity-saynotobushmeat-campaign/) a uvádí [počty zeber ve výroční zprávě](https://www.kws.go.ke/sites/default/files/2019-11/KWS%20Annual%20Report%202014.pdf#page=16). |

## Vykreslení a kontrola

[Modely](../assets/planeta/zivot-modely.js) vznikají přímo
z geometrických těles. Každý typ sdílí jednu geometrii a vykresluje se přes
`InstancedMesh`. Shader otáčí klouby, kola i hlavy, liší barvy oděvů a
vzor pruhů zeber. Stejný pohyb využívají stíny. V jednom snímku se vykreslí
nejvýše 25 jedinců každého typu do vzdálenosti 188 metrů, v úsporném režimu
devět do 125 metrů.

Příkaz `node tools/test_planeta_zivot.mjs` ověří bez sítě tři výpravy,
oba směry jízdy, neznámou stranu provozu, den a noc, moře, opakovatelnost
poloh po návratu i uvolnění zdrojů po odchodu.
Další test `node tools/test_planeta_meritko.mjs` ověřuje výšku očí a přilby,
rychlost chůze a běhu, výskok, podchody, kameru, hustotu provozu,
jednosměrky, cyklostezky a pěší náměstí bez cest.
