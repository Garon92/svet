# Domy, které v mapě chybí

V Číně, v Koreji, na Tchaj-wanu nebo v menších městech Íránu, Maroka a Argentiny má OpenStreetMap
ulice, ale jen málo domů. Hráč tam dřív přistál na prázdné pláni s cestami. Teď hra pozná, že domy
chybí, a obkreslí je z leteckého snímku. Obrys, výška i vzhled takového domu jsou **odhad**. Počet
obkreslených domů ukazuje ve hře panel **Data** v řádku „Domy ze snímku“.

## Postup

1. **Kolik střech tu má být.** Družicová mapa [GHS-BUILT-S R2023A](https://data.jrc.ec.europa.eu/dataset/9f06f36f-4b11-47ec-abb0-4f8b7b1d72ea)
   (© Evropská unie, JRC, CC BY 4.0, doi:10.2905/9F06F36F-4B11-47EC-ABB0-4F8B7B1D72EA) udává podíl střech po deseti metrech.
   Hra čte jen výřez kolem hráče ([zastavena-plocha.js](../assets/planeta/zastavena-plocha.js)).
2. **Kolik jich mapa zná.** Výřez se dělí na čtverce 128 × 128 m. Když má aspoň desetina
   zastavěných čtverců skoro prázdnou mapu, hra je doplní, jinak nedělá nic
   ([chybejici-domy.js](../assets/planeta/chybejici-domy.js)). V Česku a dalších zemích, kde domy
   v OpenStreetMap pocházejí z katastru, se na družicovou mapu vůbec neptá.
3. **Kde stojí.** Algoritmus hledá na snímku obdélníky: jednolitou plochu s ostrým okrajem a stínem na
   odvrácené straně, ve směru sousedních hran ([obkres-strech.js](../assets/planeta/obkres-strech.js)). Na cestě,
   kolejích, vodě, hřišti ani parkovišti nic nestaví. Skončí, když plocha střech dosáhne 85 % odhadu družice.
4. **Jak velké jsou.** Řada domků splývá ze vzduchu v jednu dlouhou střechu. Hra ji rozdělí podle toho,
   jak široké parcely v zemi bývají. Ve vysokých čtvrtích nechává panelové domy vcelku
   ([parcely.js](../assets/planeta/parcely.js)). Šířky parcel jsou ruční odhad.
5. **Výška a vzhled** vznikají stejně jako u ostatních domů bez údajů, tedy z [průměrné výšky
   zástavby](planeta-zdroje.md#výšky-domů-bez-údaje) a ze [zvyklostí země](planeta-steny.md).

Snímek je ten, který hra už má pro střechy a trávu. Na okraji výřezu ho doplní nejvýš 64 dlaždic
[Esri World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9). Esri
[obkreslování ze svých snímků pro tvorbu mapových dat dovoluje](https://wiki.openstreetmap.org/wiki/Esri).
Výpočet běží nejvýš ve čtyřech pomocných vláknech. Na silně zatíženém notebooku s M1 Pro trval 0,8 až 6 sekund.
Úsporný režim dokreslí jen okruh asi 700 m.

## Přístavy a továrny

Hromady kontejnerů vypadají ze vzduchu jako střechy. Hra je pozná podle několika odstínů v jednom obrysu,
a to jen u moře nebo na průmyslové ploše u vody či kolejí, kudy nevede obyčejná ulice. Místo domů tam
postaví řady dvou až pěti vrstev kontejnerů. Počet vrstev a barvy jsou odhad.

Na zbytku průmyslové plochy bez obytných ulic a na molech do 256 m od kontejnerů vznikají z obrysů haly,
nikdy byty. Obrysy menší než 90 m² hra zahodí, bývají to nákladní auta nebo materiál. Kde mapa průmyslovou
plochu nezná, může v továrně pořád stát obyčejný dům.

## Přelet do vedlejšího výřezu

Sousední výřez převezme hotové čtverce i s domy, takže se na rozhraní nic nepřestaví. Při zkoušce
v Pekingu a v íránském Kášmaru zůstalo na místě všech 159 a 187 společných čtverců s domy. Čtverec, ke
kterému se kvůli síti nestáhl snímek, hra za hotový nepovažuje a zkusí ho znovu.

## Jak přesné to je

Ve 25 výřezech s úplnou mapou jsme domy skryli, obkreslili je a výsledek porovnali s mapou.

| Medián z 25 míst | |
| --- | ---: |
| Obkreslená plocha, která leží na skutečném domě | 74 % |
| Kolik by na dům padlo při náhodném rozmístění | 38 % |
| Zakrytá část plochy skutečných domů | 54 % |

Nejlépe vyšlo Mexiko s 92 %, nejhůř chilská Talca s 58 %. Podle některých z těchto míst jsme postup
i nastavovali, jinde proto může být výsledek horší. Porovnání připouští posun snímku proti mapě do 5 m.
Chyby se hromadí v těsné zástavbě s tmavými střechami, pod stromy a ve stínu výškových domů. Tam obrys
často zahrne kus dvora nebo vynechá sousední dům. Družicová mapa je z roku 2018, novější čtvrti v ní chybějí.

## Doplňkové půdorysy

Stejná družicová mapa pomáhá i u půdorysů [VIDA](planeta-podrobnosti.md#půdorysy-a-vlastnosti-budov).
Domy, kterými si Google není jistý (skóre 0,65 až 0,71), hra přidá jen tam, kde je zastavěno aspoň
15 % plochy. V Dillí jsme takhle dřív zahazovali 43 % všech půdorysů od Googlu. Kolik z nich hra teď přijme,
jsme neměřili.
