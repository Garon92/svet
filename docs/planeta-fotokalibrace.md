# Odkud se fotoaparát doopravdy díval

Poloha a kompas u fotografie z Panoramaxu jsou výchozí údaje. Odchylka
několika metrů nebo stupňů může přesunout okno na sousední dům. I když
fotoaparát uvádí nulový náklon, může být na snímku horizont nakřivo.
[Kalibrace](../assets/planeta/fotokalibrace.js) proto před měřením zkouší
opravit samotnou kameru. Využívá geometrii snímků, mapu a případně výšky
terénu. Nepotřebuje natrénovaný model ani výsledek vykreslení hry.

## Jak vznikne oprava

1. **Svislice.** Úsečky odvozené ze změn jasu se ze snímku promítnou
   zpět na paprsky kamery. Oba konce svislé hrany určují spolu s kamerou
   rovinu obsahující směr gravitace. Pro jeho polohu hlasují různé části
   záběru. Výpočet opakujeme s vynecháním třetiny výseků. Při slabším
   výsledku musí podobný náklon vyjít i na jiném stanovisku téže série.
2. **Směr.** Průsečnice rovin vodorovných hran s horizontem porovnáváme
   se směry viditelných stěn a okolních ulic. Opravu musí podpořit dvě
   oddělené skupiny úseček. U větší změny kompasu navíc hledáme souhlas
   s polohami rohů nebo dalším snímkem. Neurčujeme směr pohledu prostě
   podle směru pohybu fotografa.
3. **Poloha.** Vodorovné paprsky z kamery zastavíme na prvním půdorysu.
   Zajímavá jsou nároží a místa, kde hloubka náhle skočí. Hledáme jedinou
   kombinaci posunu a otočení pro všechny rohy. Posun omezíme na menší
   z hodnot 3,6 m a 83 % uvedené vodorovné nejistoty. Z nového bodu
   ověříme znovu viditelnost. Bez potvrzení dalším záběrem musí souhlasit
   i vynechané čtvrtiny rohů. V panoramatu lze takto ověřit i větší
   chybu kompasu, protože při otočení nezmizí část scény za okrajem.
4. **Druhý pohled.** Blízké kamery porovnávají malé výřezy kolem míst
   s výraznou změnou jasu ve dvou směrech. Oba výřezy se musí navzájem
   vybrat s odstupem od druhé možnosti. Pro shodu musí paprsky a spojnice
   fotoaparátů ležet přibližně v jedné rovině. Ověřujeme také, že po
   zásahu do první stěny vyjde při pohledu z druhé kamery správný úhel.
   Zřetelné zhoršení těchto shod je důvod návrh nepřijmout.
5. **Společné vyrovnání.** Při [výpočtu hloubek](planeta-stereo.md)
   se mohou ještě upravit polohy, výšky a azimuty více kamer současně
   s polohami zaměřených bodů. Další posun přijímáme jen při zlepšení
   také na vynechaných bodech.

Při slabých dokladech zůstává snímek bez opravy. To bývá časté mimo
zástavbu, ve vegetaci, při opakujících se tvarech nebo pokud bod GPS
leží uvnitř půdorysu. Původní nejistotu GPS nesnižujeme. Posun nemůže
opravit chybný půdorys, vyřešit pohyb aut mezi záběry ani zaručit
viditelnost stěny za stromy. Výsledek závisí i na zadaném zorném poli.

## Rozhraní workeru

Funkce `kalibruj(data,fotky,profil)` pracuje s kamerami po základním
narovnání podle metadat. Základní kalibrace zpracuje nejvýše devět záběrů
512 × 320 a dvanáct blízkých dvojic. Podrobný předvýpočet zvyšuje
meze na 24 záběrů a 36 dvojic. Všechny návrhy vzniknou před
první změnou kamery. Při přijetí se změní příslušné souřadnice `x,z`
a `smer`. Při náklonu se navíc přepočte `detail` i zmenšený rastr
`pixely` a stejnou transformací projde i případný větší rastr
`hd.pixely`. Neplatné okraje zůstávají průhledné. Údaje poskytovatele
včetně licence zůstávají zachovány.
Popisy bodů ani výřezy se neukládají.

[Přepočet panoramatu](../assets/planeta/foto-povrch.js) spočítá směry
sloupců jednou pro všechny řádky. Malá tabulka vrací číslo zdrojového
pixelu pouze tehdy, když každý úhel v daném rozsahu vede na stejný
pixel. V okolí hranic se použije plný výpočet. Na 113 dvojicích
náklonů se výsledek shodoval s původním převodem ve všech 18 513 920
pixelech. Čas samotného převodu v místním běhu v Node klesl z 1 359
na 340 ms. Rychlost na telefonu závisí na zařízení.

Pokud zůstala kamera původní, je `k.kalibrace` rovna `null`.
Jinak obsahuje následující hodnoty.

| Položka | Význam |
| --- | --- |
| `dx,dz` | Posun v metrech, kladně k východu a jihu |
| `smer` | Změna azimutu v radiánech, kladně po směru ručiček |
| `sklon,otoceni` | Dodatečný podélný a příčný náklon použitý při narovnání, v radiánech |
| `hrany,svislice` | Počet dostupných mapových opor řešení a počet souhlasných svislých úseků |
| `shody` | Počet podporujících pohledů v nejsilnější kontrole zvýšený o jednu při přijetí společného vyrovnání |
| `svazek`, `jenSvazek` | Společné vyrovnání upravilo kameru, případně šlo o její jedinou opravu |
| `jistota` | Pomocná síla dokladů od 0 do 1. Není to pravděpodobnost správnosti. |

`profil.snimky.kalibrace` sčítá `celkem` dodaných a `upraveno`
změněných snímků. Počty `poloha`, `smer`, `naklon` a `spolecne`
se mohou překrývat. Poslední položka udává počet záběrů s oporou
v dalším pohledu.

## Jak výsledek ověřit

`node --test tools/test_planeta_fotokalibrace.mjs` promítne nezávislou
syntetickou scénu se známou polohou, ověří běžnou fotografii i panorama,
velkou chybu kompasu, náklon, správnou kameru i odmítnutí slabých
dokladů. Test s dvojicí různých stanovisek porovnává také situaci,
kdy stejnou fotografii vložíme dvakrát.

`node tools/mereni_planeta_fotokalibrace.mjs misto1.json misto2.json`
vypíše jeden řádek JSON pro každou sadu. Lokální vstup má pole
`fotky` a `kontrola` a objekt `data` s půdorysy, cestami a případně
terénem jako ve workeru. V každé kameře je `detail` jako pole bajtů
nebo řetězec base64 obsahující rozbalené RGBA. Vlastní snímky používané
při vývoji v repozitáři nejsou. Skript nekomunikuje se sítí.

Kontrolní snímek odložíme před výběrem kamer. Jeho identifikátor
se nesmí shodovat se žádným vstupem kalibrace. Změnu jasu na svislých
pruzích první viditelné stěny porovnáváme na stejných bodech před úpravou
a po ní. Okna po sobě dodatečně neposouváme. Metrikou je průměr
normalizovaných korelací jasu po pruzích. Sloupce s malým kontrastem
nebo malým společným výřezem do výsledku nevstoupí. Předpokládáme místně
rovný terén. Při původních údajích kontrolního záběru dostaneme údaj
`po`. Pro `oddelene` kalibrujeme navíc kopii každého kontrolního záběru
samostatně podle mapy bez jakékoli informace z ostatních fotografií.

### Vývojové měření z 13 míst před zavedením společného vyrovnání

Ve vzorku z Panoramaxu bylo vybráno 87 kamer. Změnilo se 48 z nich,
u 43 náklon, u 18 směr, u dvou i poloha. Další pohled podpořil 13 úprav.
Z 54 dvojic s měřitelným překryvem mělo 31 změněnou kameru. U těchto
dvojic se porovnalo 38 555 vzorků ve 242 pruzích.

| Varianta kontrolního snímku | Před | Po | Lepší dvojice | Horší dvojice |
| --- | ---: | ---: | ---: | ---: |
| Původní metadata | 0,051 | 0,072 | 14 | 12 |
| Samostatná kalibrace kopie | 0,051 | 0,122 | 19 | 7 |

Za změnu počítáme rozdíl větší než 0,01 v průměru celé dvojice.
V Brestu se například při ponechání původní kontrolní kamery korelace
zhoršila z 0,104 na 0,043. Druhá kontrola se samostatně vyrovnaným
panoramatem vyšla 0,272. Jde o vývojové měření vzájemného souladu.
Korelace jsou nízké, výsledek kolísá místo od místa a skutečnou polohu
fotoaparátů přesně neznáme. Z těchto hodnot nelze vyvodit přesnost
v metrech ani úspěšnost pro celý svět.
