# Živá planeta – lidé, doprava a zvířata

[Přehled hry](planeta.md) · [Krajina a stavby](planeta-oblasti.md) · [Mapové podklady](planeta-zdroje.md)

Mapa určuje průběh cest, reliéf a polohu budov. Všechny postavy, jejich činnosti,
počet aut, jejich rychlost i umístění zvířat jsou **herní odhady**. Hra nesleduje
pohyb skutečných lidí, vozidel ani zvířat. U každého modelu je pro průzkum a
fotoúkoly k dispozici krátký popis a vysvětlení původu.

## Na cestě

[Simulace](../assets/planeta/zivot.js) přebírá linie cest z mapy a
[stranu jízdy](../data/jizda.json) z profilu oblasti. V Riu jezdí auta vpravo,
v Indii a Keni vlevo. Pokud strana jízdy chybí, auta vynecháme. V Indii
se mezi auty objevují také motorové rikši, v Keni terénní vozy.

- Chodci využívají cesty delší než 22 metrů. U širokých ulic chodí podél okrajů.
  Na březích tří připravených výprav se procházejí i po ručně navržených trasách.
  Pozoruj fotografa u vody, běžce nebo někoho s batohem či taškou z nákupu.
- Přes den od osmi do sedmi večer potkáš nakupující. Brzy ráno a později
  odpoledne přibude běžců. Po osmé večer a před půl šestou ráno provoz
  řídne a autům svítí světla. Rozhoduje herní hodina.
- Pro auta vybíráme úseky delší než 35 metrů s šířkou alespoň pět metrů.
  Každé auto jede po jedné linii a na konci se po půlkruhu vrací opačným
  pruhem. Šířka je orientační. Hra neřeší jednosměrky, průjezdy křižovatkami,
  přednost ani vzájemné kolize. Na vodě, pod budovami a v prudkém svahu
  může provoz zmizet.

## U vody

Zdroje dokládají výskyt druhu v daném regionu. Konkrétní scény na břehu jsou
výtvarná kompozice. Mimo připravené výpravy tato vrstva zvířata nevkládá.

| Výprava | Koho hledat | Podklady |
| --- | --- | --- |
| Rio de Janeiro | Racek jižní hledá na pláži potravu. | [Studie UFRRJ o potravě racků na pobřeží Ria](https://rima.ufrrj.br/jspui/handle/20.500.14407/10818) a [popis druhu na BOTANY.cz](https://botany.cz/cs/larus-dominicanus/) |
| Fort Kochi | Volavku stříbřitou poznáš podle dlouhých tmavých nohou a žlutých prstů. | [Pozorování ptáků v Kérale](https://kerala.india.birding.day/v2taxon.php?l=en&s=108) a [popis druhu na BOTANY.cz](https://botany.cz/cs/egretta-garzetta/) |
| Jezero Naivasha | Zebry stepní se pasou u břehu a hroši se brodí vodou. | Kenya Wildlife Service popisuje [hrochy u jezera](https://kws.go.ke/driven-by-curiosity-saynotobushmeat-campaign/) a uvádí [počty zeber ve výroční zprávě](https://www.kws.go.ke/sites/default/files/2019-11/KWS%20Annual%20Report%202014.pdf#page=16). |

## Vykreslení a kontrola

[Jedenáct původních modelů](../assets/planeta/zivot-modely.js) vzniká přímo
z geometrických těles. Každý typ sdílí jednu geometrii a vykresluje se přes
`InstancedMesh`. Shader otáčí klouby, kola i hlavy, liší barvy oděvů a
vzor pruhů zeber. Stejný pohyb využívají stíny. V jednom snímku se vykreslí
nejvýše 18 jedinců každého typu do vzdálenosti 188 metrů, v úsporném režimu
devět do 125 metrů.

Příkaz `node tools/test_planeta_zivot.mjs` ověří bez sítě tři výpravy,
oba směry jízdy, neznámou stranu provozu, den a noc, moře, opakovatelnost
poloh po návratu i uvolnění zdrojů po odchodu.
