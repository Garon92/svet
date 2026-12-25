# Podoba konkrétního místa v Živé planetě

Přistání na glóbu používá stejné vyhodnocení podkladů bez ohledu na stát.
Informace o skutečně využitých vrstvách jsou v nabídce **Data** včetně počtů
půdorysů a zdrojů fotografií. **Poznat** popisuje objekt pod zaměřovačem.
Poloha stěny, barva jejího povrchu i výška mohou mít různé zdroje a přesnost.
Při výpadku služby se dostupné vrstvy skládají samostatně. V režimu bez internetu
nebo se zákazem od rodiče žádný doplněk nevyžaduje externí přenos.

## Půdorysy, části domů a jejich výška

Základem jsou [vektorové dlaždice atlasu](planeta-online.md).
Na webu hru doplňuje vrstva OpenStreetMap Buildings od Esri, mimo Evropu podle
dostupnosti také VIDA. V Česku se porovnávají [údaje ČSÚ a ČÚZK](planeta-podrobnosti.md).
K odhadu zeleně a barvy střech slouží i [letecké snímky](planeta-ortofota.md).

### Volitelný místní průzkum

Na lokálním serveru lze k adrese stránky přidat `?pruzkum=overture`.
[Provozovatel určuje připravené PMTiles pouze pro zkoumání dat](https://docs.overturemaps.org/getting-data/cloud-sources/#pmtiles).
Veřejná verze tento přepínač ignoruje a na uvedený archiv se nepřipojuje.
[Čtečka PMTiles v3](../assets/planeta/archiv.js) vyhledá v [otevřeném archivu Overture Maps](https://docs.overturemaps.org/examples/overture-tiles/)
podle Hilbertova pořadí nejvýše šest blízkých dlaždic na úrovni 14.
Tento náhled využívá vydání 2026-12-16.0, vrstvy building a building_part.
[Sloučení](../assets/planeta/overture.js) na hranici dlaždice rozřízne původní budovy,
aby po přidání podrobnější vrstvy nevznikly dva domy na sobě. Pokud části pokrývají
většinu půdorysu, vynechá společný plášť. Na hranicích, u překrývajících se částí
nebo při změně vydání mohou vzniknout švy. Neúspěšná či mimořádně řídká dlaždice
ponechá původní půdorysy. Tři připravené balíčky zachovávají místní síť ulic a budov.

© OpenStreetMap contributors, Overture Maps Foundation. [Zdroje a jejich licence](https://docs.overturemaps.org/attribution/)
zahrnují [OpenStreetMap](https://www.openstreetmap.org/copyright), Microsoft ML Buildings
a Google Open Buildings. Vektorové podklady a odvozenou databázi zástavby poskytujeme
pod [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
[Postup sestavení budov](../assets/planeta/zastavba.js) i [modelování střech](../assets/planeta/strechy.js)
je dostupný ve zdrojovém kódu.

[Údaj o výšce a patrech](planeta-budovy.md) má přednost před odhady.
Kde chybí výška, zkoušíme v Česku [DMP OK od ČÚZK](planeta-podrobnosti.md)
i u budov se zapsaným počtem podlaží. S počtem podlaží pomáhá registr ČSÚ.
U budov bez obou údajů v pokrytých zemích lze použít také [Google Open Buildings Temporal](planeta-podrobnosti.md).
Kde chybí i tyto podklady, lze využít [výškovou a populační síť](../assets/planeta/vysky-domu.js)
Evropské komise, JRC, v kroku tří úhlových vteřin. To je přibližně 93 m
v severojižním směru. Východozápadní rozměr se zmenšuje se zeměpisnou šířkou.

- [GHS-BUILT-H R2023A](https://doi.org/10.2905/85005901-3A49-48DD-9D19-6261354F56FE)
  © Evropská unie, JRC, Pesaresi a Politis (2023), CC BY 4.0. Průměrná výška
  místní zástavby pro rok 2018 se kombinuje s údaji okolních domů a velikostí
  půdorysu. Kůlna tak nepřevezme výšku sousedního věžáku.
- [GHS-POP R2023A](https://doi.org/10.2905/2FF68A52-5B5B-4A22-8F40-C41DA8332CFE)
  © Evropská unie, JRC, Schiavina, Freire, Carioli a MacManus (2023), CC BY 4.0.
  Hustota obyvatel v roce 2020 je odvozena z počtu osob v okolí 3 × 3 buněk.
  Hra ji promítá do [odhadu ruchu](planeta-zivot.md) společně s denní dobou, cestami,
  pěšími plochami a zastávkami. Poloha chodců, provoz a parkování jsou simulované.

## Povrch, vegetace a barva střech

[ESA WorldCover](https://esa-worldcover.org/en/data-access) poskytuje přes Terrascope
barevný kompozit Sentinel-2 z roku 2021 o rozlišení přibližně 10 m.
© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021)
processed by ESA WorldCover consortium. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
[Zpracování](../assets/planeta/snimky.js) váží barvu podle povrchu, snižuje vliv
stínů a ponechává sníh i skály. Místa s modrým nádechem, tedy sníh, stín a mokro,
barvu půdy neukazují a zem neobarví. Jasně bílá holá země pod čarou zimního sněhu je
sůl nebo bílý písek, proto zůstane bílá až k obzoru. Mozaika vynechala nejjasnější body,
které považovala za mraky. Díry po nich hra zacelí barvou okolí. Když služba
do tří vteřin neodpoví, barvy dodá [záložní mozaika](#letní-mozaika-a-výpadek-služby). U větších střech vyžaduje nejméně dva přijatelné
vzorky uvnitř obrysu mimo dvory. Malé střechy mohou sdílet pixel s ulicí nebo stromy.
Měřítko hry neznamená centimetrovou přesnost podkladů.
[Zdroje GLAD a ESA pro vegetaci](planeta-porost.md) popisují výšky korun i jejich meze.

## Skutečné snímky na povrchu krajiny

Hra ukazuje letecké a družicové snímky přímo ve scéně. Práci s nimi řídí
[modul snímků](../assets/planeta/letecky.js). Bez internetu, při zákazu od rodiče
a při úspoře dat zůstane povrch nakreslený podle mapy, světlo a vzduch jsou stejné.

| Vrstva | Kde platí | Rozlišení | Dosah |
| --- | --- | --- | --- |
| Letecký snímek, celý výřez | [území 47 úřadů](planeta-ortofota.md), jinde Esri | 3 m na bod, dlaždice úrovně 15 | 5 × 5 dlaždic, asi 3,9 km |
| Letecký snímek, okolí hráče | tamtéž | 0,8 m, úroveň 17 | 6 × 6 dlaždic, nejméně 390 m všemi směry |
| Letecký snímek, detail | tamtéž, mimo většinu USA | 0,4 m, úroveň 18 | 6 × 6 dlaždic, 98 až 490 m |
| Sentinel-2, vnitřní snímek | celý svět | 12 m | 12,3 km |
| Sentinel-2, vnější snímek | celý svět | 80 m | 82 km, až k obzoru |
| Letní mozaika EOxCloudless | velehory, hory a sever mimo zimu, jinde při výpadku | stejné rozlišení, měkčí kresba | stejné čtverce |

- **Poloha.** [Převod souřadnic](../assets/planeta/letecky-mapa.js) klade každý bod
  snímku na stejné místo jako půdorysy z mapy. Naměřený posun v šesti českých
  místech je do 0,6 metru. Jinde na světě leží střechy na snímku i několik metrů vedle svých domů.
  Hra ten posun [změří a snímek s mapou srovná](planeta-ortofota.md#srovnání-s-mapou).
- **Země.** [Shader](../assets/planeta/letecky-kresba.js) ukazuje od 60 m skutečný snímek.
  Blíž zůstává kresba hry a snímek jí dá jen odstín, jinak by zem pod nohama byla rozmazaná.
  Kde je jen hrubý snímek, nastoupí až od 220 m.
  Pruhy na silnicích, chodníky a obrubníky kreslí hra do 150 m. Zvětšený bod snímku by byl z výšky
  rozmazaný. Čtení se proto asi o půl bodu rozvlní a skvrny hlíny a trávy dostanou členitý okraj.
  Na dlažbě a betonu se okraje jen zdrsní, aby se neroztrhaly čáry a stíny.
- **Barva střech.** Každá tabule vlnitého plechu má jednu barvu, kterou si vezme ze snímku ve svém
  středu. Pás lepenky nebo falcovaného plechu má ostrou hranu jen k sousedovi, po délce se barva
  mění plynule. Betonová terasa dostane skvrny s členitým okrajem. Tašková a břidlicová střecha
  je celá stejná a ze snímku má jen nádech, protože stín komínu a stinný svah do krytiny nepatří.
  Základní barva se proto měří na osvětlené části střechy.
  Od 60 m se mezi prvky objevuje i snímek sám. Kde je jen hrubý, nastoupí od 220 m.
- **Poloha střech.** Vysoký dům má na šikmém leteckém snímku střechu posunutou proti půdorysu.
  [Společný posun čtvrti](../assets/planeta/naklon-strech.js) se měří podle hran střech
  a každé stavbě se přidá podle její výšky. Když snímek nerozhodne, posun se nepoužije.
- **Stromy.** Koruna dostane průměrnou barvu šesti metrů leteckého snímku pod sebou, jinde
  odstín družicového snímku. Tajga je tak tmavší než prales a suchý les je žlutější. Bod
  družice má dvanáct metrů, proto rozdíly mezi sousedními stromy neukáže. Hnědá zem nebo
  střecha vedle kmene změní jen jas koruny a zimní sníh nic. Podzimní zbarvení a zimní
  větve zůstávají podle ročního období ve hře.
- **Voda.** Odstín rybníka nebo řeky určí snímek, vlny a odraz kreslí hra dál.
  Vzdálené jezero nebo moře odráží nebe stejně, jen bez vlnek. Kde voda je, poví mapa
  pokryvu ESA WorldCover, kterou hra stáhne ke každému družicovému snímku. Než dorazí, soudí
  podle rovného terénu a převahy modré. Otevřené moře družice
  nesnímá, za koncem snímku proto pokračuje barva hlubiny. Stejnou dostane i tmavé moře
  na snímku, ve kterém bývají skvrny po mracích. Laguna a kalné ústí si nechají svou barvu.
  Jas běžné vody má strop, aby ji nepřebarvil odlesk slunce ani strom nad břehem. Mléčné
  ledovcové jezero, mělká laguna nad pískem i růžové jezero Hillier jsou ale opravdu světlé.
  Hra je pozná podle syté barvy dál od břehu a jas jim nechá. Odlesk, mrak a loď jsou bílé nebo šedé.
  Světlou vodu navíc méně bělí odraz nebe. Mraky se na moři v dálce rozmažou, protože ostrý obrys
  vypadal jako písečná mělčina. Klidné jezero je zrcadlí i z dálky.
- **Krajina na obzoru.** U okraje výřezu navazuje na letecký snímek, dál pokračuje družice.
  Poměr jasu obou zdrojů i [odstín leteckého snímku](planeta-ortofota.md#barvy) se měří přímo na místě.
- **Zimní sníh.** Roční kompozit obsahuje v horách a na severu i zimní sníh. V zimě do
  krajiny patří, jindy ho nahradí [letní mozaika](#letní-mozaika-a-výpadek-služby).
  Kdyby nedorazila, hra sníh pod čarou trvalého sněhu zakryje průměrnou barvou okolní
  souše. Ve výřezu přitom zůstane vidět, kde je louka, les a skála. Sníh se pozná podle barvy a výšky.
  Měření 24 pohoří ukázalo, že u moře leží sníh na snímku až od 67. stupně a v Alpách
  zhruba od 1 600 metrů. Hra ho proto hledá jen od výšky, která se zeměpisnou šířkou
  klesá a leží s rezervou níž. Solná pláň Uyuni, ledové kry a Antarktida zůstanou bílé.
- **Skála ve velehorách.** Obě mozaiky jsou na sněhu přesvícené a bílá je v nich i skála na slunci. Nad čarou
  trvalého sněhu proto hra na svahu prudším než asi 50 stupňů ukáže mezi zasněženými lavicemi kámen v odstínu okolí,
  zblízka i na obzoru. Které lavice jsou bílé, je odhad. Čela ledovců u moře a jezer zůstanou bílá.
- **Zeleň.** Louky, lesy a hřiště bývají na snímcích tyrkysové, protože barvu posouvá vzduch pod letadlem i zpracování.
  Hra vrátí listí obvyklý poměr barev a nechá mu jas. Moře, střechy ani modrá hřiště se nemění.
- **Expozice.** Tmavé místo hra zesvětlí nejvýš o 40 %, jako by ho fotil někdo přímo tam.
- **Stín na svahu.** Severní svah je na snímku ve stínu a hra by mu dala stín podruhé, stěna Eigeru tak
  bývala skoro černá. [Hra](../assets/planeta/letecky-kresba.js) proto podle sklonu a obvyklé polohy slunce
  při focení (dopoledne v teplé půli roku) stín ze snímku odečte, nejvýš 2,3krát. Ubere i modrou, kterou do
  stínu svítí obloha. Úplně černé místo dostane aspoň tmavě šedou. Stíny domů na rovině řeší [čistá zem](#čistá-zem).

Na snímku zůstávají auta, stíny stromů a roční období ze dne, kdy vznikl. Na prudkém svahu se
kolmý snímek natáhne. Kde [snímky nenabízí úřad](planeta-ortofota.md#kde-vlastní-úřad-chybí),
použije hra tytéž jako glóbus. V Antarktidě a na místech bez obou zdrojů zbývá Sentinel-2, zblízka tam
povrch kreslí hra sama a skutečné barvy jsou vidět z výšky a na obzoru.

### Letní mozaika a výpadek služby

Snímky pro celý svět dodává jediná služba a 22. 12. 2026 dopoledne dvakrát na několik minut
přestala odpovídat. Krajina za výřezem by při takovém výpadku přišla o skutečné barvy. Druhým zdrojem je proto
[EOxCloudless](https://cloudless.eox.at), mozaika snímků stejné družice z let 2016 a 2017.
Její kresba je asi třikrát měkčí a tmavá místa mají modrý závoj, zato je letní
a bez děr. Hra ji používá [ve třech případech](../assets/planeta/letni-mozaika.js):

- **Hlavní služba neodpovídá.** Po chybě se hra zeptá hned, při tichu po pěti vteřinách.
  Ostřejší snímek má přednost do deváté vteřiny, potom se ukáže záložní. Jakmile se hlavní
  služba ozve, hra záložní snímek za běhu vymění. Čeká na první dotaz a pak se zeptá ještě dvakrát,
  po dvanácti a po dalších třiceti vteřinách. Úsporný režim zůstane u záložního. Barvy střech
  a země ve výřezu mají lhůtu kratší, asi tři vteřiny, protože na ně čeká přistání.
  Na pomalé síti se [prodlouží](planeta-online.md#limity-pro-jedno-přistání).
- **Na snímku je mimo zimu sníh.** Hledá se jen dál než 34 stupňů od rovníku, blíž bývá
  bílý písek, sůl nebo mělká laguna. Jednotlivé skvrny nahradí letní barva s okrajem
  prolnutým na několik set metrů. Pokrývá-li takový sníh víc než desetinu snímku, převezme hra
  letní snímek celý, jinak by zůstal sníh a stín pod stromy. Kde je bílý i letní snímek,
  leží ledovec nebo solná pláň a barva se nemění. Bílé střechy a skleníky se od sněhu
  poznají tak, že i na letním snímku zůstanou světlé. Přepneš-li ve hře roční období na zimu,
  vrátí se do hor původní snímek se sněhem. Tmavá voda je na letním snímku mdlá. Horské jezero, které
  na hlavním snímku nezamrzlo, si proto nechá barvu z něj, jinak by Moraine Lake přišlo o tyrkys.
- **Ve snímku velehor jsou díry.** Hlavní mozaika měla nejjasnější sníh za mraky a vynechala ho.
  Ve čtverci 12 km kolem vrcholu tak chybí na Everestu 59 % plochy, na K2 47 %, na Huascaránu 32 %,
  na Mont Blancu 21 % a na Cotopaxi celá bílá čepice. Dřív je hra vyplnila průměrnou barvou okolí a hrany
  děr byly na svazích vidět. Teď je v každém ročním období doplní druhá mozaika. Díru od moře
  bez snímku rozliší mapa pokryvu. Děravý snímek na ni čeká až čtyři vteřiny. Dorazí-li ještě později,
  díry se doplní dodatečně a do té doby je ve velkých vidět kreslený sníh a skála.
  V zimě se nepřevezmou zelená místa, na zasněžené hoře by svítila.

Barvy obou zdrojů srovnává jeden násobek a posun pro každou složku. Vyšly z 36 míst
po celém světě a rozdíl zmenšily z ΔE 8 na 6. Zbytek jsou hlavně roční období a rok pořízení.
Jednotlivé skvrny se navíc doladí podle okolní souše, kterou mají oba snímky bez sněhu,
takže z krajiny nevystupují. Celý letní snímek se takto ladí, jen když je jeho zem
výrazně modřejší než tatáž zem na hlavním snímku. To se stává na dalekém severu.
Kde na snímku nechybí souš, není na něm sníh a služba funguje, na záložní se hra neptá. Provozovatel ji nabízí
zdarma bez záruky a prosí o šetrné využití.

### Čistá zem

Na letecké fotce leží na zemi i to, co na ni nepatří: stíny ze dne focení a střechy a zdi, které se na
snímku naklonily stranou. Hra má vlastní domy i slunce. Vyfocený stín by tak ležel vedle toho kresleného,
často na opačné straně, a ulice mezi vysokými domy by zůstala černá. [Pracovní vlákno](../assets/planeta/cista-zem.js)
proto z výřezu fotky připraví zem bez nich, 512 × 512 bodů po třech metrech.

1. **Odkud svítilo slunce.** Zkusí se polohy, ve kterých slunce v dané zeměpisné šířce během roku může stát.
   Pro každou se z [výškové mapy města](../assets/planeta/vyskova-mapa.js) spočítá, kam by domy vrhly stín, a porovná se,
   jestli je tam fotka opravdu tmavší. V 31 z 38 zkoušených měst slunce našla. Kde je vzduch zakalený, domy nízké
   nebo snímek složený z více dní, se nezesvětluje nic.
2. **Stín se zesvětlí.** Dostane jas osvětlené země kolem a ztratí modrý nádech od oblohy. Jak je na fotce tmavý, změří
   hra pokaždé znovu, ve zkoušených městech měl 13 až 64 % světla. Kresba povrchu zůstane. Stejně tmavá místa do
   25 metrů od domů se berou jako stíny staveb, které v mapě chybějí. Tmavá zeleň zůstane, bývají to koruny stromů.
3. **Pod střechou a zdí** se doplní barva nejbližší země. Vynechá se celá cesta od půdorysu k posunuté střeše,
   takže chodník už nemá barvu sousedních tašek. Dvůr zůstane podle snímku.

4. **Pod korunami** je na fotce jen tmavé listí shora. Kolem jednotlivého stromu pod ním pokračuje barva okolní země,
   v souvislém lese leží lesní půda: hnědá hrabanka, rezavé jehličí, v pralese tmavá hlína. Její barva je odhad podle
   kraje a druhu stromů. Z výšky přes sto metrů se koruny z fotky vrátí, les by jinak vypadal řídký.

[Shader](../assets/planeta/letecky-kresba.js) si z čisté země bere barvu a z fotky ostrou kresbu. Kde domy ve hře ještě
nestojí, ukazuje fotku i se střechami, jinak by na jejich místě byla šedá skvrna. Barvy pod střechami a ve stínu jsou odhad.
Výpočet trvá na Macu asi 0,2 sekundy a celý snímek se kvůli němu kreslí o 2 až 6 % déle.

Čistá zem i srovnání s barvou ulic platí jen pro fotku, ze které vznikly. Když úřad nestihne poslat celý výřez do
tří sekund, připraví se svět podle celosvětových snímků, ale na zem mezitím dorazí dlaždice úřadu. Obojí se pak
vynechá, jinak by se při přeletu do sousedního světa skokem změnila barva země. Sousední svět se chystá předem,
a tak na úřad počká až šest sekund.

Výřez fotky pokrývá čtverec 1,5 × 1,5 km celý. Dlaždice úrovně 17 na to daleko od rovníku nestačí, v Paříži by chybělo 40 %
a v Moskvě přes polovinu plochy. Okraj proto doplní hrubší dlaždice téhož zdroje.

### Dlouhé stíny

Podrobná stínová mapa kryje 32 metrů kolem hráče. Na celé město by nestačila paměť ani výkon,
stín ale sahá i stovky metrů daleko. Pracovní vlákno proto složí
[výškovou mapu města po metru](../assets/planeta/vyskova-mapa.js): terén, střechy i se sklonem, dvory a nástavby.
Hra do ní připíše koruny stromů, jak přibývají díly krajiny.

[Dlouhé stíny](../assets/planeta/dlouhe-stiny.js) z ní pro každé místo spočítají výšku, pod kterou slunce
nesvítí. Mapa se natočí tak, aby ke slunci vedl její řádek, a pak se až desetkrát porovná sama se sebou posunutou
o 1, 2, 4 až 512 metrů. Každý průchod zdvojnásobí dosah. Kreslí se jeden za snímek a výsledek se vymění, až je
hotový celý. Než ho čte zem, zeď, střecha, strom, chodec nebo letadlo, stačí čtyři body mapy.

- Stíny jsou dlouhé podle skutečné výšky slunce a mají rovnou hranu. V noci je vrhá měsíc.
- Strom bez listí zachytí 42 % světla, olistěný 92 %. Jehličnany stíní celý rok stejně. Podíly jsou odhad.
- Pod mraky a se sluncem těsně nad obzorem stíny zmizí, dál než 500 metrů od oka slábnou.
- Telefon používá mapu po dvou metrech a jen tyto stíny, podrobná mapa kolem hráče tam není.
- Výšková mapa kryje celou krajinu, 1 280 metrů od středu výřezu. Mapa stínů sahá 768 metrů na všechny strany od
  hráče a jde za ním. Co stojí dál, dovnitř nestíní. Středy obou map se drží stejné mřížky, stíny se proto při
  posunu nepohnou.

Zvláštní test v prohlížeči porovnává stíny věže, domu s dvorem, sedlové střechy, svahu a stromů s paprskem
vedeným ke světlu: `tools/test_planeta_stiny.cjs`. Výpočet jednoho průchodu trvá na Macu 0,2 až 0,3 ms
a celkový čas snímku se proti dřívějším devíti krokům podél paprsku nezvýšil.

### Vzduch a světlo

- Za jasného dne pohltí [opar](../assets/planeta/opar.js) na okraji výřezu asi 6 %
  barvy a polovinu na 6 km. Barvu bere z oblohy ve stejném směru. Déšť, mraky a mlha
  dohlednost zkracují. Nad rudou nebo písečnou krajinou je opar teplejší. Pod korunami
  pralesa má barvu listí, které prosvítá místo oblohy.
- V poledne je na slunci asi 4,5krát víc světla než ve stínu. V noci se nic nemění.
- Podrobný stín stromů, domů a postav se počítá 32 metrů všemi směry od hráče. Dál na něj
  navazují [dlouhé stíny](#dlouhé-stíny) celé čtvrti.
- Světlo oblohy svítí shora i daleko od místa přistání, a to i bez snímků. Když hra
  za letu vymění výřez, barva země se proto změní nejvýš o ΔE 1.
- Polední slunce je bělejší než dřív. Snímky už mají barvy vyvážené na bílou a žluté
  světlo by je posunulo. Umělé plochy se čtyřmi barvami se na obrazovce liší nejvýš o ΔE 3.
- Měkké stíny pod stromy, lidmi a auty slábnou v mlze stejně jako zem pod nimi.
- K barvě každého bodu se přidá šum menší než jeden odstín displeje. V mlze ani
  na čistém nebi tak nejsou vidět pruhy.
- Barvy do sedmi desetin nejvyššího jasu zůstávají přesně podle snímku. Jen světlejší
  se plynule stáčejí k bílé. Hotové křivky z Three.js se nehodily: Neutral ztmaví
  každou barvu o čtyři setiny, AgX a ACES snímek odbarví.

### Sestup z glóbu

První záběr hry míří kolmo dolů a má stejný střed, natočení i šířku jako mapa ve chvíli
přistání. [Kamera](../assets/planeta/sestup.js) pak za čtyři sekundy klesne a sklopí se
k postavě. Dráhu hra spočítá předem, aby neprošla domem. Do prvního snímku zůstává
na obrazovce poslední obraz glóbu. Zásah do ovládání sestup zkrátí na třetinu sekundy.
S omezením pohybu v systému hra začne rovnou pohledem ze země.

### Jak dlouho trvá přistání

Svět chystá jedno pracovní vlákno. V Paříži padla pětina jeho práce na jedinou otázku:
leží bod uvnitř půdorysu? Klade ji hledání střech, stínů, trávy, průchodů i sousedních zdí. Od 24. 12. 2026 na ni
[odpovídá třikrát rychleji](../assets/planeta/prostor.js), [průchody](../assets/planeta/pruchody.js) se hledají jen
v okolí cesty a výška [složité střechy](../assets/planeta/strechy.js) jen v trojúhelnících, které jsou poblíž.
Výsledek je do posledního čísla stejný, hlídá to `tools/test_planeta_prostor.mjs`. Na vytíženém M1 Pro se přistání
zkrátilo v Paříži z 15,3 na 13,0 sekundy, v londýnském Finchley z 11,8 na 10,2 a v Dillí z 13,1 na 12,2,
i když přibyla čistá zem.

### Plynulost a ostrost

Logaritmická hloubka se počítá v každém bodě obrazu. Grafický čip kvůli ní neumí
přeskočit zakryté plochy a v husté čtvrti vybarvuje domy, které nikdo nevidí.
Hra proto při startu [vyzkouší](../assets/planeta/presna-hloubka.js), jestli
zařízení umí obrácenou hloubku v plovoucí čárce. Na počítačích Mac s čipem Apple ji umí
a stejný pohled na Marrákeš se kreslí za 6 ms místo 21 ms. Kde ji zařízení nemá,
zůstane logaritmická a hra běží jako dřív. Obě varianty dávají stejný obraz.

Plátno hry je neprůhledné. Listí a větvičky do něj kvůli hladkým okrajům zapisují jen částečné krytí
a mezerami v korunách dřív prosvítalo tmavě modré pozadí stránky. V lese tak bylo zakalených až 35 % obrazu.

Část ušetřeného výkonu jde do [ostrosti](../assets/planeta/rozliseni.js). Na jemném
displeji hra začíná s 2,25 milionu bodů jako dřív. Když tři vteřiny běží bez zaváhání,
obraz se po krocích zvětší až na 4,6 milionu, nejvýš na skutečné rozlišení displeje.
Při poklesu pod 55 snímků za sekundu se o krok vrátí a další pokus počká 25 vteřin.
V úsporném režimu a na dotykových zařízeních se obraz nezvětšuje.

[Měření proti skutečným snímkům](planeta-shora.md) ukazuje, co snímky na povrchu změnily.

## Jak používáme pouliční fotografie

[Panoramax](https://docs.panoramax.fr/federated-catalog/) umožňuje hledat snímky v okolí.
[Průzkum](../assets/planeta/fotopruskum.js) vybírá z nejvýše 48 záznamů až sedm
snímků z povolených serverů s uvedenou použitelnou licencí, autorem, směrem a úhlem záběru.
Na výkonnějších zařízeních může při pobytu v místě přibýt jeden sousední výřez katalogu a nejvýše čtyři další pohledy.
Uživateli zobrazuje autora, licenci, rok a odkaz na metadata v panelu **Data**.
Fotografie se do atlasu ani herní scény nevkládají. Zpracování probíhá ve workeru na zařízení.
Odvozené údaje o průčelích a okolí zveřejňujeme jako otevřená data pod ODbL 1.0 v souladu
s [podmínkami federovaného katalogu](https://docs.panoramax.fr/federated-catalog/).

Paprsek z místa pořízení snímku najde první viditelnou stěnu. Pro odstín využíváme
medián světlejších málo členitých ploch nad úrovní očí. Z více pozorovaných fasád
lze obohatit místní paletu. Záznam v mapě má vždy přednost.
[Kalibrace fotoaparátu](planeta-fotokalibrace.md) upravuje náklon,
směr i polohu podle viditelných přímek, obrysů budov a shody pohledů.
Z výšky přechodu mezi domem a oblohou lze porovnáním několika
pohledů určit výšku průčelí. U sálů se zkoumá i poloha římsy.
[Rekonstrukce ze série](planeta-rekonstrukce.md) popisuje podmínky,
zdroje chyb, místní předvýpočet a kontrolu na vynechaných fotografiích.
GPS může být nepřesná, záběry zastaralé, výhled zakrytý a fotoaparát nakloněný.

Průzkum dále zkouší odhadnout odstín cest a náměstí. Z malých ploch pod
horizontem vyřadí vegetaci, přepaly i silné hrany. Pomáhají pouze dva
podobné pohledy na stejný druh povrchu z poloh 5 až 49 metrů od sebe.
Vliv barvy klesá do nuly ve vzdálenosti 42 metrů. Neurčujeme podle ní
trasu ulice a neodstraňujeme doložený materiál povrchu. Výpočet může zkreslit
zaparkované auto, stín či prudký sklon ulice.

[Měření jednotlivých stěn](planeta-fotodomy.md) určuje polohu a rozměry
otvorů i barevné plochy přímo pro příslušnou hranu půdorysu.
Pro neúplná měření zůstávají následující základní odhady.

[Analýza průčelí](../assets/planeta/okenni-rytmus.js) promítne stejný náhled na rovinu
viditelné části stěny. Pracuje s obrazem 512 × 320 bodů. Převzorkování na pravidelnou
mřížku po 20 cm slouží k porovnání rozestupů a neudává přesnost měření.
Oblohu a zelené listy z porovnání vyřadíme.

- Zřetelné tmavší výplně mezi světlejšími pásy napovědí šířku oken vůči zdi
  a někdy i odstín. Na určení rozteče hledáme pravidelný vzor nebo tři podobné otvory.
- Pro umístění konkrétních os do modelu musí mít kamery odstup aspoň 5 m, uváděnou
  odchylku polohy nejvýše 6 m a vidět tutéž hranu půdorysu. Rozteče se mohou lišit
  nejvýše o 13 % a polohy nejméně dvou os musí souhlasit do 40 cm. Čísla určují
  podmínky shody. I při splnění podmínek mohou záběry zachytit například řadu stínů.
- U podobných domů do 85 m přebíráme jen poměry a rytmus, když se shodují alespoň
  dvě průčelí. V **Datech** se uvádějí jednotlivé počty odděleně.
- Dva či více snímků mohou napovědět podíl zeleně v ulici. Upravujeme jím jen hustotu
  vegetace v okolí, kde chybí jemná mapa korun. Při průniku více pohledů lze navíc odhadnout
  jednotlivé koruny, keře i živé ploty. Hra kontroluje jejich umístění také
  podle terénu, cest a staveb. Chybějící údaje doplní model čtvrti a místní vegetace.

## Přenos, soukromí a ověření

Střed dotazu na kompozit zaokrouhlujeme na 0,004°. Pro katalog fotek má
mřížka krok 0,001° a strana dotazu měří asi 210 m. Služby tak
mohou určit prohlíženou oblast. Adresy snímků jsou omezené na vybrané veřejné
servery Panoramaxu. Dotazy jsou bez přihlašovacích údajů. Při aktivním nastavení
prohlížeče Save-Data vynecháváme fotky a GHSL. Načítání podkladů probíhá souběžně.

| Doplněk výřezu | Strop požadavků na data | Lhůta |
| --- | ---: | ---: |
| Overture při místním vývoji | 3,6 MB | 4,25 s |
| OpenStreetMap Buildings od Esri | 850 kB na každý z devíti čtverců | 3,1 s |
| VIDA | 3,2 MB | 3,1 s |
| GHS-BUILT-S, podíl střech | asi 1,1 MB na řádek bloků, obvykle jeden nebo dva | 2,6 s |
| Esri World Imagery pro obkreslení domů | nejvýš 64 dlaždic do 240 kB | 2,6 s |
| Letecký snímek pro střechy a trávu | 980 kB | 3,1 s |
| GHS-BUILT-H a GHS-POP | každá vrstva 1,599 MB | 1,9 s |
| GLAD a WorldCover | 2,3 MB a 430 kB | 2,5 s |
| Barevný kompozit | 680 kB | 3 s |
| Panoramax při přistání | katalog 750 kB a až 7 snímků, každý SD do 625 kB, případný náhradní perspektivní náhled do 145 kB | 3,8 s |
| Panoramax při doplnění na pozadí | katalog 750 kB a až 4 snímky SD do 950 kB, případný náhradní perspektivní náhled do 145 kB | 6,5 s |

Lhůty mapových vrstev platí pro službu, která mlčí. Dokud data přitékají, hra
[počká déle](planeta-online.md#limity-pro-jedno-přistání). Fotky z ulic mají lhůtu pevnou.
Mapu pokryvu WorldCover hra žádá hned na začátku přistání, protože její služba odpovídá pomalu.

Další samostatné rozpočty a přípravu rejstříků popisují [podrobné vrstvy](planeta-podrobnosti.md).

Skutečné snímky na povrchu krajiny mají vlastní pravidla. Hra na ně při startu nečeká,
do scény se přidají, až dorazí.

| Snímky na povrchu | Počet při přistání | Strop jednoho souboru | Naměřeno |
| --- | ---: | ---: | ---: |
| Letecké dlaždice | 97, v úsporném režimu 25 | 240 kB | Česko 1,7–3,2 MB, u hranice 3,4 MB, svět 0,4–4,2 MB |
| Čtveřice dlaždic od mapového serveru | asi 27 | 900 kB | zahrnuto výše |
| Družicové snímky | 2 | 620 kB | 0,5–0,9 MB |
| Mapa pokryvu ke družicovým snímkům | 2 | 420 kB | 0,2 MB |
| Letní snímky v horách, kde je na hlavních sníh | 2 | 620 kB | navíc 0,4–0,6 MB |

- Úřad z čísel dlaždic pozná okolí o straně 393 m, ve kterém hráč stojí.
  Při chůzi se sada dlaždic mění jen na hraně tohoto čtverce.
  Družicová služba dostane střed zaokrouhlený na 0,004°.
- Hra se ptá úřadu, na jehož území hráč stojí, u hranice i souseda, a když snímek nemají, Esri. Bez internetu, při
  zákazu od rodiče a při Save-Data nežádá žádný snímek. V úsporném režimu stahuje jen hrubou úroveň.
- Na státní hranici posílá ČÚZK dlaždice PNG s průhledným okrajem, které jsou asi pětkrát
  větší. Hra z nich nakreslí skutečnou část a za hranicí pokračuje snímkem souseda, nebo družicovým.
- Chybějící dlaždice nechá na svém místě dosavadní povrch s plynulým přechodem.
  Jeden výpadek se po chvíli zopakuje, po ztrátě spojení se hra už neptá.
- Snímky zůstávají v paměti karty. Hra je neukládá do zařízení ani do balíčku offline.

V dotykovém či úsporném režimu bereme u perspektivních záběrů pouze náhledy.
Při požadavku prohlížeče na úsporu dat se celé pouliční měření vynechá.
Po první fázi může na stejné stránce zůstat nejvýše dvanáct číselných rekonstrukcí
po dobu třiceti minut. Při shodě středu výřezu se před použitím kontrolují půdorysy domů.
Během pobytu se nemění poloha kmenů ani výška domů pod nohama hráče.

Malé náhledy panoramat ukazují jen část ulice. Pro záběr se zorným úhlem 360°
proto načítáme variantu SD a kontrolujeme poměr stran 2 : 1. Pokud překročí limit
nebo poměr nesedí, záběr vynecháme. U běžných fotografií musí poměr stran
náhledu odpovídat údajům fotoaparátu. Povolujeme odchylku do 8 %.

[Mezipaměť výřezů](../assets/planeta/vyrezy.js) uchovává jen části veřejných
verzovaných mapových souborů (cílově do 28 MiB a 112 bloků, nejvýše týden do obnovy).
Při čtení velkého souboru vyžaduje částečnou odpověď HTTP 206 a přesnou délku.
Při chybějící podpoře zůstane základní mapa. Snímky z ulic do této mezipaměti neukládáme.

Lokální testy spustí `node --test tools/test_planeta*.mjs`.
[Průřez](../tools/test_planeta_prurez.cjs) v Chromiu střídá čtyři náhodné body
na pevnině se čtyřmi náhodnými místy poblíž měst z atlasu. Používá skutečná
data ze sítě. Proměnná `PLANETA_SEED` určuje losování, `PLANETA_URL` adresu
testované aplikace a volitelná `PLANETA_FOTO` existující složku pro kontrolní záběry.
