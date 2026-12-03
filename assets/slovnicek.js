// Slovníček zeměpisných pojmů s obrázky: rovník, obratník, delta, fjord… Ke každému pojmu krátké vysvětlení,
// malý obrázek (kreslený v SVG) a tlačítko „Ukaž na glóbu“, které přiletí k příkladu.
import { h } from './dom.js?v=a0076b86';
import { ctiSam, tlacitkoCti } from './hlas.js?v=a0076b86';

// [pojem, ikona, vysvětlení, příklad (text), [délka, šířka, zoom] | null, obrázek]
export const POJMY = [
  ['Rovník', '🌐', 'Pomyslná čára kolem celé Země přesně uprostřed mezi severním a jižním pólem. Je dlouhý asi 40 000 km a je na něm pořád teplo.', 'Rovník vede přes Ekvádor, Keňu i Indonésii.', [-78.5, 0, 3], 'rovnik'],
  ['Obratník', '☀️', 'Dvě rovnoběžky (obratník Raka na severu a Kozoroha na jihu). Až sem může stát Slunce v poledne přímo nad hlavou.', 'Obratník Raka vede přes Saharu a Mexiko.', [10, 23.4, 2.6], 'obratnik'],
  ['Polární kruh', '❄️', 'Rovnoběžky u pólů. Za polárním kruhem je v zimě polární noc (Slunce nevyjde) a v létě polární den (Slunce nezapadne).', 'Severní polární kruh protíná Norsko, Švédsko a Finsko.', [25, 66.5, 3.4], 'kruh'],
  ['Poledník', '📍', 'Čára od severního pólu k jižnímu. Nultý poledník vede přes Greenwich v Londýně – od něj se počítá zeměpisná délka.', 'Nultý poledník prochází Londýnem.', [0, 51.48, 5], 'polednik'],
  ['Rovnoběžka', '〰️', 'Čára kolem Země souběžná s rovníkem. Podle rovnoběžek se počítá zeměpisná šířka – Česko leží kolem 50. rovnoběžky.', 'Praha leží skoro přesně na 50. rovnoběžce.', [14.42, 50.08, 5], 'rovnobezka'],
  ['Delta', '🔺', 'Ústí řeky do moře, kde se řeka rozvětví na mnoho ramen a usazuje bahno. Vypadá jako trojúhelník – řecké písmeno delta.', 'Delta Nilu v Egyptě.', [31, 31, 6.5], 'delta'],
  ['Fjord', '🏞️', 'Dlouhý a úzký mořský záliv mezi strmými horami. Vyhloubil ho ledovec v době ledové.', 'Fjordy jsou hlavně v Norsku.', [6.5, 61.1, 6.5], 'fjord'],
  ['Poloostrov', '🗺️', 'Pevnina, kterou ze tří stran obklopuje moře a jen jednou stranou se drží pevniny.', 'Itálie leží na poloostrově ve tvaru boty.', [12.5, 42.5, 4.6], 'poloostrov'],
  ['Ostrov', '🏝️', 'Kus pevniny, který je ze všech stran obklopený vodou. Největší ostrov světa je Grónsko.', 'Island je sopečný ostrov.', [-19, 65, 5], 'ostrov'],
  ['Průliv', '↔️', 'Úzký pruh moře mezi dvěma pevninami, který spojuje dvě moře.', 'Gibraltarský průliv odděluje Evropu od Afriky.', [-5.6, 35.97, 7], 'pruliv'],
  ['Záliv', '🌊', 'Část moře, která se zařezává do pevniny.', 'Biskajský záliv u Francie a Španělska.', [-4, 45, 5], 'zaliv'],
  ['Průplav', '🚢', 'Uměle vykopaný kanál, kudy proplouvají lodě, aby nemusely objíždět celý světadíl.', 'Suezský průplav spojuje Středozemní a Rudé moře.', [32.35, 30.6, 7], 'pruplav'],
  ['Sopka', '🌋', 'Hora, ze které může vybuchnout láva, popel a plyny z nitra Země.', 'Etna na Sicílii je činná sopka.', [14.99, 37.75, 8], 'sopka'],
  ['Kráter', '🕳️', 'Mísovitá jáma na vrcholu sopky – nebo díra po dopadu meteoritu.', 'Meteorový kráter v Arizoně.', [-111.02, 35.03, 11], 'krater'],
  ['Ledovec', '🧊', 'Obrovská masa ledu, která pomalu teče z hor dolů jako velmi hustá řeka.', 'Aletschský ledovec ve Švýcarsku.', [8.03, 46.5, 9], 'ledovec'],
  ['Poušť', '🏜️', 'Krajina, kde skoro neprší. Může být písečná, kamenitá – i ledová.', 'Sahara je největší horká poušť.', [12, 23, 3.4], 'poust'],
  ['Savana', '🦒', 'Tropická travnatá krajina s jednotlivými stromy. Je tu období dešťů a období sucha.', 'Serengeti v Tanzanii.', [34.8, -2.3, 6], 'savana'],
  ['Tundra', '🦌', 'Studená krajina na severu bez stromů – jen mechy, lišejníky a nízké keříky. Půda pod ní je pořád zmrzlá.', 'Tundra na severu Kanady a Ruska.', [70, 70, 3.4], 'tundra'],
  ['Prales', '🌳', 'Hustý les, kam člověk skoro nezasáhl. Tropický deštný prales je domovem většiny druhů zvířat.', 'Amazonský prales.', [-62, -4, 4], 'prales'],
  ['Nížina', '🌾', 'Rovná krajina nízko nad mořem. Bývají tu pole a velká města.', 'Polabská nížina u Labe.', [15.2, 50.15, 7.5], 'nizina'],
  ['Gejzír', '⛲', 'Horký pramen, který čas od času vystříkne vodu a páru vysoko do vzduchu.', 'Strokkur na Islandu.', [-20.27, 64.31, 12], 'gejzir'],
  ['Kaňon', '🏜️', 'Hluboké a úzké údolí se strmými stěnami, které vyhloubila řeka.', 'Grand Canyon v USA.', [-112.1, 36.1, 9], 'kanon'],
  ['Vodopád', '💦', 'Místo, kde řeka padá ze skály dolů.', 'Niagarské vodopády.', [-79.07, 43.08, 13], 'vodopad'],
  ['Útes', '🪨', 'Strmá skála na pobřeží, do které naráží moře.', 'Bílé útesy v Doveru.', [1.36, 51.13, 12], 'utes'],
  ['Laguna', '🏝️', 'Mělká mořská zátoka oddělená od moře písečným pruhem nebo korálovým útesem.', 'Benátská laguna.', [12.33, 45.42, 10.5], 'laguna'],
  ['Oáza', '🌴', 'Místo v poušti, kde je voda – rostou tu palmy a žijí lidé.', 'Oáza Síwa v Egyptě.', [25.52, 29.2, 11], 'oaza'],
  ['Step', '🌾', 'Rovina porostlá trávou, skoro bez stromů. V Americe se jí říká prérie.', 'Mongolská step.', [103, 47, 5.5], 'step'],
  ['Souostroví', '🏝️', 'Skupina ostrovů blízko u sebe.', 'Japonské ostrovy.', [138, 37, 4.5], 'souostrovi'],
  ['Mys', '📍', 'Výběžek pevniny, který vybíhá do moře.', 'Mys Dobré naděje.', [18.47, -34.36, 11], 'mys'],
  ['Náhorní plošina', '🏔️', 'Rovina vysoko v horách.', 'Tibetská náhorní plošina.', [88, 33, 5], 'plosina'],
  ['Monzun', '🌧️', 'Vítr, který půl roku přináší velké deště a půl roku sucho.', 'Monzuny v Indii.', [80, 22, 4.5], 'monzun'],
  ['Meandr', '〰️', 'Zákrut řeky, která se klikatí jako had.', 'Vltava u Českého Krumlova.', [14.32, 48.81, 13.5], 'meandr'],
  ['Pohoří', '⛰️', 'Řada hor, které spolu souvisejí. Nejvyšší pohoří světa je Himálaj.', 'Himálaj s Mount Everestem.', [86.9, 28, 5.5], 'pohori'],
  ['Prameniště', '💧', 'Místo, kde vyvěrá voda a začíná řeka.', 'Pramen Vltavy na Šumavě.', [13.82, 48.97, 10], 'pramen'],
  ['Povodí', '🗺️', 'Celé území, ze kterého voda stéká do jedné řeky. Česko leží v povodí tří moří.', 'Povodí Labe.', [14.5, 50.5, 5.5], 'povodi'],
  ['Rozvodí', '⛰️', 'Hranice mezi povodími – z jedné strany teče voda do jednoho moře, z druhé do jiného.', 'Na Králickém Sněžníku je rozvodí tří moří.', [16.85, 50.207, 10], 'rozvodi'],
  ['Atol', '🪸', 'Prstencový korálový ostrov kolem laguny. Vzniká na vrcholu potopené sopky.', 'Atoly na Maledivách.', [73.5, 4.2, 7], 'atol'],
  ['Kontinent', '🌍', 'Velká souvislá pevnina – světadíl. Je jich sedm (nebo šest, když se Amerika počítá jako jedna).', 'Afrika je druhý největší kontinent.', [20, 5, 2], 'kontinent'],
  ['Oceán', '🐋', 'Obrovské moře mezi světadíly. Největší je Tichý oceán – je větší než všechna pevnina dohromady.', 'Tichý oceán.', [-150, 0, 1.6], 'ocean'],
  ['Měřítko mapy', '📏', 'Říká, kolikrát je mapa menší než skutečnost. 1 : 100 000 znamená, že 1 cm na mapě je 1 km ve skutečnosti.', 'Měřítko je vlevo dole na glóbu.', null, 'meritko'],
  ['Legenda mapy', '🔑', 'Vysvětlivky ke značkám a barvám na mapě.', 'Legendu zapnutých vrstev máš vlevo dole.', null, 'legenda'],
  ['Světové strany', '🧭', 'Sever, jih, východ a západ. Na mapě je sever skoro vždy nahoře. Slunce vychází na východě a zapadá na západě.', 'Kompas ukazuje k severu.', null, 'strany'],
  ['Časové pásmo', '🕐', 'Pruh Země, kde mají hodiny stejný čas. Když u nás je poledne, v Japonsku je už večer.', 'Na glóbu jdou zapnout ve Vrstvách.', null, 'pasmo'],
  ['Nadmořská výška', '🏔️', 'Jak vysoko je místo nad hladinou moře. Sněžka má 1 603 metrů, Mount Everest 8 849 metrů.', 'Sněžka v Krkonoších.', [15.74, 50.736, 10], 'vyska'],
  // Další pojmy (dávka 2): krajiny, tvary povrchu, jevy a pojmy o státech – obrázek zastoupí velké emoji.
  ['Tajga', '🌲', 'Obrovský severský les jehličnatých stromů (smrky, modříny). Zimy jsou tu dlouhé a mrazivé.', 'Tajga pokrývá velkou část Sibiře v Rusku.', [100, 60, 3], 'tajga'],
  ['Prérie', '🌾', 'Široké travnaté pláně skoro bez stromů. Dřív se tu proháněla stáda bizonů.', 'Prérie leží uprostřed USA a Kanady.', [-100, 42, 3.5], 'prerie'],
  ['Pampa', '🐎', 'Travnatá rovina v Jižní Americe, kde se pasou stáda dobytka a koní.', 'Pampa je hlavně v Argentině.', [-62, -35, 4], 'pampa'],
  ['Mangrovy', '🌳', 'Stromy, které rostou na tropických pobřežích přímo ve slané vodě na chůdovitých kořenech.', 'Sundarbany v Bangladéši – největší mangrovový les.', [89.2, 21.9, 7], 'mangrovy'],
  ['Korálový útes', '🪸', 'Útes z vápenitých schránek drobných živočichů – korálů. Žije v něm spousta barevných ryb.', 'Velký bariérový útes u Austrálie je vidět i z vesmíru.', [147, -18, 5], 'koraly'],
  ['Šíje', '🏝️', 'Úzký pruh pevniny, který spojuje dvě větší části souše.', 'Panamská šíje spojuje Severní a Jižní Ameriku.', [-80, 9, 6], 'sije'],
  ['Ústí', '🌊', 'Místo, kde řeka končí – vlévá se do moře, jezera nebo jiné řeky.', 'Labe ústí do Severního moře u Cuxhavenu v Německu.', [8.7, 53.9, 7], 'usti'],
  ['Přítok', '💧', 'Řeka nebo potok, který se vlévá do jiné, větší řeky.', 'Vltava je přítok Labe – spojují se u Mělníka.', [14.47, 50.35, 9], 'pritok'],
  ['Jezero', '🏞️', 'Voda, která se nashromáždila v prohlubni na souši. Může být sladká i slaná.', 'Bajkal v Rusku je nejhlubší jezero světa.', [108, 53.5, 5], 'jezero'],
  ['Mokřad', '🐸', 'Krajina, kde je půda pořád nasáklá vodou – bažiny, rašeliniště, močály. Žije tu spousta ptáků a žab.', 'Pantanal v Brazílii je největší mokřad světa.', [-57, -17, 5], 'mokrad'],
  ['Vrchovina', '⛰️', 'Kopcovitá krajina vyšší než pahorkatina, ale nižší než hory.', 'Českomoravská vrchovina mezi Čechami a Moravou.', [15.6, 49.5, 7], 'vrchovina'],
  ['Pahorkatina', '🌄', 'Mírně zvlněná krajina s nízkými kopci a širokými údolími.', 'Většina Česka jsou pahorkatiny a vrchoviny.', [14.5, 49.6, 7], 'pahorkatina'],
  ['Údolí', '🏞️', 'Protáhlá prohlubeň mezi kopci nebo horami, často s řekou na dně.', 'Údolím Vltavy vede řeka z Šumavy až do Prahy.', [14.4, 49.7, 8], 'udoli'],
  ['Soutěska', '🪨', 'Úzké a hluboké údolí se skoro svislými skalními stěnami.', 'Soutěsky Kamenice v Českém Švýcarsku – jezdí se tu na loďkách.', [14.33, 50.86, 11], 'souteska'],
  ['Vrchol', '🏔️', 'Nejvyšší bod hory nebo kopce. Na vysokých vrcholech bývá sníh i v létě.', 'Sněžka (1 603 m) je nejvyšší vrchol Česka.', [15.74, 50.74, 11], 'vrchol'],
  ['Průsmyk', '🛤️', 'Nižší místo v horách, kudy se dá přejít nebo přejet na druhou stranu.', 'Brennerským průsmykem se jezdí z Rakouska do Itálie.', [11.5, 47.0, 9], 'prusmyk'],
  ['Zemětřesení', '🌍', 'Otřesy země, když se kusy zemské kůry (desky) najednou posunou.', 'V Japonsku bývají zemětřesení často – domy se tu staví pružné.', [138, 37, 4.5], 'zemetreseni'],
  ['Tektonická deska', '🧩', 'Obrovský kus zemské kůry. Desky se pomalu pohybují – asi jako rostou nehty.', 'Na Islandu se dvě desky od sebe vzdalují a je vidět trhlina v zemi.', [-19, 64.9, 5], 'desky'],
  ['Tsunami', '🌊', 'Obří vlna, kterou způsobí zemětřesení nebo sopka pod mořem. Na pobřeží může zaplavit celá města.', 'Velká tsunami zasáhla pobřeží Indického oceánu v roce 2004.', [95, 4, 4], 'tsunami'],
  ['Hurikán', '🌀', 'Mohutná tropická bouře s velmi silným větrem a deštěm, točí se kolem klidného „oka“. V Asii se jí říká tajfun.', 'Hurikány často přicházejí do Karibiku a na Floridu.', [-75, 20, 4], 'hurikan'],
  ['Polární záře', '🌌', 'Barevné světelné závoje na noční obloze u pólů. Vznikají, když do vzduchu narážejí částice ze Slunce.', 'Polární záři jde často vidět v severním Norsku.', [18.9, 69.6, 5], 'zare'],
  ['Permafrost', '🧊', 'Půda, která je trvale zmrzlá – i v létě rozmrzne jen její horní kousek.', 'Permafrost je na velké části Sibiře a Aljašky.', [130, 65, 3], 'permafrost'],
  ['Hlavní město', '🏛️', 'Město, kde sídlí vláda a parlament státu. Často je to i největší město.', 'Hlavní město Česka je Praha.', [14.42, 50.09, 9], 'hlavni'],
  ['Enkláva', '🧩', 'Území, které je ze všech stran obklopené jiným státem.', 'Vatikán leží uprostřed Říma a San Marino uprostřed Itálie.', [12.45, 41.9, 12], 'enklava'],
  // Zkratky a organizace (G093) – co znamenají OSN, EU nebo NATO, jednoduše pro děti.
  ['OSN', '🇺🇳', 'Organizace spojených národů. Patří do ní skoro všechny státy světa – 193. Snaží se, aby byl na světě mír a lidé měli jídlo, školy a lékaře.', 'Hlavní sídlo OSN je v New Yorku u řeky East River.', [-73.968, 40.749, 15], 'osn'],
  ['EU', '🇪🇺', 'Evropská unie – spolek 27 evropských států. Obchodují spolu bez cel, mnohé z nich mají společné peníze a společně rozhodují o spoustě věcí. Česko je členem od roku 2004.', 'Hodně úřadů Evropské unie sídlí v Bruselu v Belgii.', [4.383, 50.839, 13], 'eu'],
  ['NATO', '🛡️', 'Severoatlantická aliance – spolek států Evropy a Severní Ameriky. Slíbily si, že se budou navzájem bránit, kdyby na některý z nich někdo zaútočil. Česko je členem od roku 1999.', 'Sídlo aliance je v Bruselu v Belgii.', [4.425, 50.879, 13], 'nato'],
  ['UNESCO', '🏛️', 'Organizace OSN pro výchovu, vědu a kulturu. Vede seznam světového dědictví – nejcennějších památek a přírodních míst světa.', 'V Česku je na seznamu třeba historické centrum Prahy nebo Českého Krumlova.', [14.315, 48.811, 14], 'unesco'],
  ['Schengen', '🛂', 'Schengenský prostor – státy, mezi kterými se cestuje bez kontroly pasů na hranicích. Jméno má podle vesničky Schengen v Lucembursku, kde se na tom státy v roce 1985 dohodly.', 'Z Česka do Německa nebo Rakouska se jezdí bez zastavení na hranici.', [6.37, 49.47, 12], 'schengen'],
  ['Červený kříž', '⛑️', 'Organizace, která pomáhá lidem v nouzi – při válkách, povodních nebo zemětřeseních. Založil ji Švýcar Henri Dunant.', 'Mezinárodní výbor Červeného kříže sídlí v Ženevě ve Švýcarsku.', [6.137, 46.227, 14], 'pomoc'],
  // Dávka 532 (K183, K198): pojmy z nových vrstev, lekcí a karet zvířat.
  ['Endemit', '🦎', 'Rostlina nebo zvíře, které žije jen na jednom místě na světě a nikde jinde. Nejvíc endemitů je na ostrovech, kam se jiné druhy těžko dostanou.', 'Lemuři žijí jen na Madagaskaru, v Krkonoších roste jen tam jeřáb sudetský.', [46.9, -19.0, 4.5], 'endemit'],
  ['Biom', '🌍', 'Velká oblast Země s podobným podnebím, rostlinami a zvířaty – třeba poušť, savana, deštný prales, tajga nebo tundra. Stejný biom může být na různých světadílech.', 'Savany jsou v Africe, ale i v Brazílii a na severu Austrálie.', [35, 0, 2.6], 'biom'],
  ['Býložravec', '🦌', 'Zvíře, které jí jen rostliny – trávu, listí, plody nebo kůru. Má ploché zuby, kterými potravu rozmělní.', 'Slon, žirafa, zebra i kráva jsou býložravci.', [34.8, -2.3, 6], 'bylozravec'],
  ['Masožravec', '🦁', 'Zvíře, které se živí hlavně masem jiných zvířat. Často je to šelma s ostrými zuby a drápy, která loví.', 'Lev, vlk, tygr i orel jsou masožravci.', [31.5, -24.0, 6], 'masozravec'],
  ['Všežravec', '🐻', 'Zvíře, které jí rostliny i maso – co zrovna najde. Takový jídelníček se hodí, když je potravy málo.', 'Medvěd hnědý, prase divoké, liška, havran i člověk jsou všežravci.', null, 'vsezravec'],
  ['Hmyzožravec', '🦔', 'Zvíře, které se živí hlavně hmyzem, žížalami, pavouky a jinými drobnými živočichy.', 'Ježek, krtek, netopýr i pásovec jsou hmyzožravci.', null, 'hmyzozravec'],
  ['Potravní řetězec', '🔗', 'Kdo koho jí: rostlinu sní býložravec, toho uloví masožravec. Každý článek potřebuje ten předchozí – když jeden zmizí, ostatní mají hlad.', 'Tráva → zebra → lev.', [34.8, -2.3, 6], 'retezec'],
  ['Nezávislost', '🗽', 'Když si stát vládne sám a žádná cizí země mu neporoučí. Mnoho států Afriky a Asie získalo nezávislost až ve 20. století, když přestaly být koloniemi.', 'Spojené státy vyhlásily nezávislost na Británii 4. července 1776 ve Filadelfii.', [-75.15, 39.9489, 15], 'nezavislost'],
  ['Kolonie', '⛵', 'Území, které ovládal cizí, často hodně vzdálený stát. Evropské státy měly kolonie v Africe, Asii i Americe. Dnes už jsou skoro všechny bývalé kolonie samostatné.', 'Indie byla britskou kolonií až do roku 1947.', [77.2, 28.6, 4], 'kolonie'],
  ['Okres', '🗂️', 'Menší část kraje. Česko má 76 okresů a k tomu Prahu. Okres se většinou jmenuje podle svého největšího města.', 'Okres Benešov leží ve Středočeském kraji.', [14.69, 49.78, 9], 'okres'],
  ['Trojmezí', '🔺', 'Místo, kde se potkávají hranice tří států. Často ho označuje kámen nebo pomník a dá se tam stát kousek od tří zemí najednou.', 'U Hrčavy se potkávají Česko, Slovensko a Polsko.', [18.8509, 49.5171, 13], 'trojmezi'],
  ['Historická země', '🛡️', 'Část státu, která má vlastní dlouhé dějiny a svůj znak. Česko tvoří Čechy, Morava a část Slezska – Čechy mají ve znaku lva, Morava červenobílou šachovanou orlici a Slezsko černou orlici.', 'Hranice Čech a Moravy vede Vysočinou.', [15.6, 49.6, 7], 'zeme'],
  ['Rašeliniště', '🌿', 'Podmáčené místo, kde se z odumřelých rostlin, hlavně mechu rašeliníku, pomalu tvoří rašelina. Voda je tu kyselá a studená a rostou tu vzácné rostliny.', 'Chalupská slať na Šumavě je rašeliniště s jezírkem.', [13.65, 49.0, 12], 'raseliniste'],
  ['Kras', '🪨', 'Krajina z vápence, který dešťová voda pomalu rozpouští. Vznikají v ní jeskyně, propasti, krápníky a řeky, které mizí pod zem.', 'Moravský kras u Brna má přes 1 000 jeskyní.', [16.73, 49.37, 11], 'kras'],
  ['Propast', '🕳️', 'Hluboká svislá díra do země. V krasu vzniká, když se zřítí strop jeskyně, kterou vymyla voda.', 'Propast Macocha v Moravském krasu je hluboká 138 metrů.', [16.7294, 49.3733, 14], 'propast'],
  ['Pramen', '💧', 'Místo, kde voda sama vytéká ze země. Z pramenů začínají potoky a řeky.', 'Pramen Labe je v Krkonoších ve výšce asi 1 390 metrů.', [15.5378, 50.7764, 14], 'pramenVody'],
  ['Léčivý pramen', '♨️', 'Voda vyvěrající ze země, ve které jsou rozpuštěné minerální látky nebo plyny. Lidé ji pijí nebo se v ní koupou, aby se uzdravili.', 'V Karlových Varech vyvěrá Vřídlo s vodou teplou asi 73 °C.', [12.8822, 50.2224, 15], 'lecivy'],
  ['Lázně', '🛁', 'Město nebo místo s léčivými prameny, bahnem nebo zdravým vzduchem, kam lidé jezdí na léčení a odpočinek.', 'Karlovy Vary, Mariánské a Františkovy Lázně tvoří západočeský lázeňský trojúhelník.', [12.62, 50.1, 9], 'lazne'],
  ['Cyklostezka', '🚲', 'Cesta jen pro kola (a často i chodce), kam nesmí auta. Značí se modrou kulatou značkou s bílým kolem. Cyklotrasy po silnicích a cestách se v Česku značí žlutými tabulkami s číslem.', 'Labská stezka vede podél Labe z Krkonoš až k Severnímu moři.', [14.03, 50.66, 8], 'cyklostezka'],
  ['Poznávací značka', '🚗', 'Tabulka s písmeny a čísly na autě – podle ní se dá každé auto poznat. Na dnešních českých značkách je písmeno kraje, staré značky (SPZ) měly dvě písmena okresu.', 'Písmeno A mají auta z Prahy, B z Jihomoravského kraje.', null, 'znacka'],
  ['Datová hranice', '📅', 'Pomyslná čára v Tichém oceánu, kde se mění datum. Kdo ji přepluje nebo přeletí na západ, přeskočí o den dopředu, kdo na východ, prožije ten den znovu.', 'Vede mezi ostrovy Samoa a Americká Samoa.', [-171, -14, 5], 'datova'],
  ['Pravěk', '🦴', 'Nejstarší období dějin lidí – od prvních lidí až do doby, kdy se začalo psát. Známe ho jen z vykopávek: z kostí, nástrojů a kreseb v jeskyních. Pravěkem se někdy říká i době dinosaurů, ta ale skončila dávno předtím, než se objevili první lidé.', 'V Dolních Věstonicích žili pravěcí lovci mamutů.', [16.65, 48.88, 10], 'pravek'],
  ['Starověk', '🏺', 'Období dějin, kdy vznikly první státy, města a písmo – zhruba od roku 3000 před naším letopočtem do konce Západořímské říše v roce 476.', 'Staří Egypťané postavili pyramidy v Gíze.', [31.1342, 29.9792, 13], 'starovek'],
  ['Civilizace', '🏛️', 'Vyspělá společnost lidí s městy, písmem, zákony a řemesly. Nejstarší civilizace vznikly u velkých řek – Nilu, Eufratu a Tigridu, Indu a Žluté řeky.', 'Mayové vybudovali města s pyramidami v pralesích Střední Ameriky.', [-89.6234, 17.222, 13], 'civilizace'],
  ['Archeolog', '🔍', 'Vědec, který hledá a zkoumá stopy dávných lidí – kosti, nástroje, nádoby nebo zbytky domů. Kopá opatrně, vrstvu po vrstvě, a každý nález zapíše.', 'Archeologové objevili hrobku faraona Tutanchamona v roce 1922.', [32.6014, 25.7402, 14], 'archeolog'],
  ['Hieroglyfy', '📜', 'Písmo ze značek a obrázků – ptáků, očí, rukou, slunce. Psali jím staří Egypťané. Přečíst se ho podařilo až díky kameni z Rosetty, na kterém byl stejný text i řecky.', 'Hieroglyfy zdobí stěny chrámu v Karnaku.', [32.6573, 25.7188, 14], 'hieroglyfy'],
  ['Akvadukt', '🌉', 'Most nebo kanál, který vedl vodu z pramenů v horách do měst. Staří Římané stavěli akvadukty s mnoha oblouky nad sebou.', 'Pont du Gard ve Francii je římský akvadukt vysoký skoro 50 metrů.', [4.5354, 43.9475, 15], 'akvadukt'],
  ['Obelisk', '🗼', 'Vysoký úzký kamenný sloup se špičkou nahoře, často z jednoho kusu kamene. První obelisky stavěli staří Egypťané u chrámů na počest bohů a vládců.', 'V Aksumu v Etiopii stojí obelisky staré asi 1 700 let.', [38.7194, 14.131, 15], 'obelisk'],
  ['Vyhynulý druh', '🦤', 'Druh zvířete nebo rostliny, který už nikde na Zemi nežije. Patří k nim dinosauři, mamuti nebo pták dodo, kterého vyhubili lidé.', 'Pták dodo žil jen na ostrově Mauricius – zmizel asi před 350 lety.', [57.55, -20.25, 8], 'vyhynuly'],
  ['Ohrožený druh', '🦍', 'Druh, kterého na světě zbývá tak málo, že by mohl vyhynout. Chrání ho zákony, národní parky a záchranné chovy v zoo.', 'Gorila horská žije už jen v sopečných horách na pomezí Rwandy, Ugandy a Konga – zbývá jich asi tisíc.', [29.5, -1.45, 9], 'ohrozeny'],
  ['Chráněná krajinná oblast', '🌲', 'Velké území se vzácnou přírodou i krajinou, kde lidé žijí a hospodaří, ale musí přírodu šetřit. Zkracuje se CHKO.', 'CHKO Český ráj je plná pískovcových skal.', [15.2, 50.53, 10], 'chko'],
  ['Národní park', '🏞️', 'Území s nejcennější přírodou, která je chráněná víc než kdekoli jinde. Část parku se nechává úplně divoká a lidé smějí chodit jen po vyznačených cestách.', 'Nejstarší národní park světa je Yellowstone v USA, v Česku je největší Šumava.', [-110.5885, 44.428, 8], 'narodniPark'],
  ['Vnitrozemský stát', '🏔️', 'Stát, který nemá vlastní moře ani oceán – je ze všech stran obklopený jinými státy. Na světě je takových států přes 40.', 'Česko, Slovensko, Rakousko i Švýcarsko jsou vnitrozemské státy.', [15.47, 49.82, 5], 'vnitrozemsky'],
  ['Ostrovní stát', '🏝️', 'Stát, který leží celý na jednom nebo více ostrovech – žádná jeho část není na pevnině. Někdy se o ostrov dělí dva státy, jako Haiti a Dominikánská republika.', 'Island, Japonsko, Madagaskar i Nový Zéland jsou ostrovní státy.', [138.5, 36.5, 4], 'ostrovniStat'],
  ['Solná pláň', '🧂', 'Rovná bílá plocha ze soli. Vznikne, když se z jezera vypaří voda a sůl, která v ní byla rozpuštěná, zůstane ležet.', 'Salar de Uyuni v Bolívii je největší solná pláň světa.', [-67.49, -20.13, 7], 'solnaPlan'],
  ['Maják', '⚓', 'Vysoká věž u moře nebo jezera se silným světlem nahoře. V noci a v mlze ukazuje lodím cestu a varuje je před skalami.', 'Herkulova věž ve Španělsku svítí lodím už skoro 2 000 let.', [-8.4065, 43.3858, 15], 'majak'],
  ['Orloj', '🕰️', 'Velké věžní hodiny, které kromě času ukazují i polohu Slunce a Měsíce a dny v roce. Často mají pohyblivé figurky.', 'Pražský orloj ukazuje čas od roku 1410 a každou celou hodinu se v jeho okénkách ukážou apoštolové.', [14.4206, 50.087, 17], 'orloj'],
];

// Jednoduché obrázky (SVG) – jedna kresba na pojem.
const KRESBY = {
  gejzir: '<rect width="100" height="100" fill="#bfe3ff"/><rect y="78" width="100" height="22" fill="#a8775a"/><path d="M50 80 C44 60 56 45 48 28 C46 20 54 14 50 6" stroke="#ffffff" stroke-width="10" fill="none" stroke-linecap="round" opacity="0.9"/><ellipse cx="50" cy="80" rx="16" ry="5" fill="#7fd0f5"/>',
  kanon: '<rect width="100" height="100" fill="#bfe3ff"/><path d="M0 25 H30 L36 45 L40 88 H0 Z M100 25 H70 L64 45 L60 88 H100 Z" fill="#d07a4a"/><path d="M0 25 H30 M100 25 H70" stroke="#b5603a" stroke-width="4"/><rect x="40" y="84" width="20" height="16" fill="#4fb3ff"/><rect y="92" width="100" height="8" fill="#b5603a"/>',
  vodopad: '<rect width="100" height="100" fill="#bfe3ff"/><path d="M0 30 H60 V100 H0 Z" fill="#8a8f98"/><rect x="0" y="22" width="60" height="10" fill="#4fb3ff"/><rect x="56" y="30" width="14" height="62" fill="#7fd0f5"/><ellipse cx="68" cy="92" rx="30" ry="8" fill="#4fb3ff"/>',
  utes: '<rect width="100" height="100" fill="#4fb3ff"/><path d="M45 0 H100 V100 H60 L52 70 L58 45 L48 20 Z" fill="#a8775a"/><path d="M45 0 H100 V10 H46 Z" fill="#7cc36b"/><path d="M0 85 Q20 78 40 86" stroke="#ffffff" stroke-width="3" fill="none"/>',
  laguna: '<rect width="100" height="100" fill="#2e6fb5"/><circle cx="50" cy="50" r="40" fill="#f1d59e"/><circle cx="50" cy="50" r="30" fill="#7fe0e6"/><path d="M84 30 L92 22" stroke="#2e6fb5" stroke-width="8"/>',
  oaza: '<rect width="100" height="100" fill="#f1d59e"/><ellipse cx="50" cy="70" rx="26" ry="10" fill="#4fb3ff"/><path d="M38 68 Q36 45 40 30 M62 68 Q66 48 60 32" stroke="#8a6a50" stroke-width="4" fill="none"/><path d="M40 30 q-14 -4 -20 6 M40 30 q14 -6 20 2 M40 30 q-4 -12 -14 -14 M60 32 q-14 -4 -18 6 M60 32 q14 -4 20 6 M60 32 q4 -12 14 -12" stroke="#3f9a4a" stroke-width="4" fill="none" stroke-linecap="round"/>',
  step: '<rect width="100" height="100" fill="#bfe3ff"/><rect y="56" width="100" height="44" fill="#e6d690"/><path d="M5 56 l2 -8 l2 8 M22 56 l2 -10 l2 10 M44 56 l2 -7 l2 7 M66 56 l2 -9 l2 9 M86 56 l2 -8 l2 8" stroke="#bfa94f" stroke-width="2" fill="none"/>',
  souostrovi: '<rect width="100" height="100" fill="#4fb3ff"/><ellipse cx="25" cy="30" rx="12" ry="8" fill="#c9a27e"/><ellipse cx="55" cy="22" rx="8" ry="6" fill="#c9a27e"/><ellipse cx="72" cy="48" rx="14" ry="9" fill="#c9a27e"/><ellipse cx="38" cy="62" rx="10" ry="7" fill="#c9a27e"/><ellipse cx="62" cy="80" rx="9" ry="6" fill="#c9a27e"/>',
  mys: '<rect width="100" height="100" fill="#4fb3ff"/><path d="M0 0 H70 Q60 40 66 60 Q70 80 52 96 Q40 70 30 50 Q20 30 0 30 Z" fill="#c9a27e"/><path d="M52 96 L58 86" stroke="#ff5b5b" stroke-width="4"/>',
  plosina: '<rect width="100" height="100" fill="#bfe3ff"/><path d="M0 95 L18 40 H82 L100 95 Z" fill="#b8a27c"/><path d="M18 40 H82" stroke="#9c865f" stroke-width="4"/>',
  monzun: '<rect width="100" height="100" fill="#9fb3c8"/><ellipse cx="40" cy="28" rx="26" ry="14" fill="#6b7a8f"/><ellipse cx="62" cy="24" rx="22" ry="12" fill="#6b7a8f"/><path d="M25 50 l-4 12 M40 48 l-4 12 M55 50 l-4 12 M70 48 l-4 12 M32 70 l-4 12 M48 68 l-4 12 M63 70 l-4 12" stroke="#2e6fb5" stroke-width="3" stroke-linecap="round"/><rect y="88" width="100" height="12" fill="#7cc36b"/>',
  meandr: '<rect width="100" height="100" fill="#7cc36b"/><path d="M10 0 C10 25 60 15 60 35 C60 55 20 45 20 65 C20 85 70 75 70 100" stroke="#4fb3ff" stroke-width="9" fill="none"/>',
  tajga: '<rect width="100" height="100" fill="#dfefff"/><rect y="70" width="100" height="30" fill="#f4f8fb"/><path d="M5 74 L15 40 L25 74 Z M28 76 L39 34 L50 76 Z M52 74 L62 42 L72 74 Z M72 78 L83 38 L94 78 Z" fill="#2b6656"/>',
  prerie: '<rect width="100" height="100" fill="#bfe3ff"/><circle cx="80" cy="22" r="9" fill="#ffcf5a"/><rect y="55" width="100" height="45" fill="#d8c35a"/><path d="M0 55 Q25 50 50 55 T100 55 V62 H0 Z" fill="#cbb54c"/>',
  pampa: '<rect width="100" height="100" fill="#bfe3ff"/><rect y="58" width="100" height="42" fill="#9cc96b"/><path d="M10 58 l3 -10 l3 10 M30 58 l3 -12 l3 12 M60 58 l3 -9 l3 9 M80 58 l3 -11 l3 11" stroke="#6f9a43" stroke-width="2" fill="none"/>',
  mangrovy: '<rect width="100" height="100" fill="#bfe3ff"/><rect y="62" width="100" height="38" fill="#4fb3ff"/><ellipse cx="50" cy="32" rx="32" ry="18" fill="#3f8f80"/><path d="M50 44 V60 M50 54 Q37 60 33 78 M50 54 Q63 60 67 78 M50 58 Q45 66 44 80 M50 58 Q55 66 56 80" stroke="#6b4f3a" stroke-width="3" fill="none"/>',
  koraly: '<rect width="100" height="100" fill="#4fb3ff"/><rect y="80" width="100" height="20" fill="#f1d59e"/><path d="M20 82 V60 M20 68 L12 58 M20 64 L28 54" stroke="#ff7b7b" stroke-width="5" stroke-linecap="round" fill="none"/><circle cx="50" cy="72" r="9" fill="#ffb347"/><path d="M78 82 V58 M78 66 L85 56 M78 70 L71 60" stroke="#c58cff" stroke-width="5" stroke-linecap="round" fill="none"/>',
  sije: '<rect width="100" height="100" fill="#4fb3ff"/><path d="M0 0 H100 V35 H58 V65 H100 V100 H0 V65 H42 V35 H0 Z" fill="#c9a27e"/>',
  usti: '<rect width="100" height="100" fill="#7cc36b"/><rect y="70" width="100" height="30" fill="#4fb3ff"/><path d="M50 0 Q38 28 50 48 T50 72" stroke="#4fb3ff" stroke-width="9" fill="none"/>',
  pritok: '<rect width="100" height="100" fill="#7cc36b"/><path d="M55 0 V100" stroke="#4fb3ff" stroke-width="11" fill="none"/><path d="M0 18 Q32 32 55 58" stroke="#4fb3ff" stroke-width="5" fill="none"/>',
  jezero: '<rect width="100" height="100" fill="#7cc36b"/><ellipse cx="50" cy="52" rx="32" ry="20" fill="#4fb3ff"/>',
  mokrad: '<rect width="100" height="100" fill="#8dc26f"/><ellipse cx="30" cy="60" rx="18" ry="8" fill="#4fb3ff"/><ellipse cx="68" cy="74" rx="20" ry="9" fill="#4fb3ff"/><path d="M50 62 v-18 M55 64 v-14 M45 64 v-12 M84 58 v-16 M88 60 v-12" stroke="#4f7a32" stroke-width="2.5"/>',
  vrchovina: '<rect width="100" height="100" fill="#bfe3ff"/><path d="M0 70 Q15 45 30 62 Q45 38 62 60 Q78 40 100 62 V100 H0 Z" fill="#7aa95c"/>',
  pahorkatina: '<rect width="100" height="100" fill="#bfe3ff"/><path d="M0 72 Q20 58 40 70 Q60 60 80 70 Q90 64 100 68 V100 H0 Z" fill="#9cc96b"/>',
  udoli: '<rect width="100" height="100" fill="#bfe3ff"/><path d="M0 30 L44 86 H56 L100 30 V100 H0 Z" fill="#7aa95c"/><path d="M44 88 H56" stroke="#4fb3ff" stroke-width="5"/>',
  souteska: '<rect width="100" height="100" fill="#bfe3ff"/><path d="M0 10 H40 L45 95 H0 Z M100 10 H60 L55 95 H100 Z" fill="#a8775a"/><rect x="45" y="88" width="10" height="12" fill="#4fb3ff"/>',
  vrchol: '<rect width="100" height="100" fill="#bfe3ff"/><path d="M10 95 L50 28 L90 95 Z" fill="#8a8f98"/><path d="M50 28 L41 43 L59 43 Z" fill="#ffffff"/><path d="M50 28 V8" stroke="#333" stroke-width="2"/><path d="M50 8 L64 13 L50 18 Z" fill="#ff5b5b"/>',
  prusmyk: '<rect width="100" height="100" fill="#bfe3ff"/><path d="M0 95 L25 25 L50 60 L75 20 L100 95 Z" fill="#8a8f98"/><path d="M18 95 Q40 76 50 60 Q60 76 82 95" stroke="#f1d59e" stroke-width="3" fill="none" stroke-dasharray="4 3"/>',
  zemetreseni: '<rect width="100" height="100" fill="#bfe3ff"/><rect y="55" width="100" height="45" fill="#a8775a"/><path d="M50 55 L44 68 L56 76 L46 90 L52 100" stroke="#3b2a1f" stroke-width="4" fill="none"/><path d="M10 40 l6 -8 l6 8 l6 -8 l6 8 M60 40 l6 -8 l6 8 l6 -8 l6 8" stroke="#ff5b5b" stroke-width="3" fill="none"/>',
  desky: '<rect width="100" height="100" fill="#ffb347"/><path d="M0 40 H48 L44 100 H0 Z" fill="#a8775a"/><path d="M100 30 H52 L56 100 H100 Z" fill="#8a6a50"/><path d="M32 20 H10 M10 20 l6 -5 M10 20 l6 5 M68 20 H90 M90 20 l-6 -5 M90 20 l-6 5" stroke="#333" stroke-width="3" fill="none"/>',
  tsunami: '<rect width="100" height="100" fill="#bfe3ff"/><path d="M0 100 V70 Q20 20 60 30 Q82 36 70 52 Q60 45 55 55 Q70 70 100 70 V100 Z" fill="#2e6fb5"/><rect y="90" width="100" height="10" fill="#f1d59e"/>',
  hurikan: '<rect width="100" height="100" fill="#dfefff"/><path d="M50 50 m-4 0 a4 4 0 1 1 8 0 a10 10 0 1 1 -20 0 a18 18 0 1 1 36 0 a26 26 0 1 1 -52 0" stroke="#6b7a8f" stroke-width="5" fill="none"/>',
  zare: '<rect width="100" height="100" fill="#0b1d33"/><path d="M0 50 Q25 20 50 45 T100 35" stroke="#5be37d" stroke-width="8" fill="none" opacity="0.8"/><path d="M0 62 Q30 35 55 58 T100 48" stroke="#c58cff" stroke-width="5" fill="none" opacity="0.6"/><rect y="82" width="100" height="18" fill="#dfefff"/>',
  permafrost: '<rect width="100" height="100" fill="#bfe3ff"/><rect y="40" width="100" height="15" fill="#8a6a50"/><rect y="55" width="100" height="45" fill="#cfe8f7"/><path d="M10 70 h12 M40 80 h14 M70 66 h12 M25 90 h10 M80 88 h12" stroke="#7fb3d5" stroke-width="3"/>',
  hlavni: '<rect width="100" height="100" fill="#f6d7a7"/><path d="M50 22 L58 42 L80 42 L62 55 L69 76 L50 63 L31 76 L38 55 L20 42 L42 42 Z" fill="#ff5b5b"/>',
  enklava: '<rect width="100" height="100" fill="#cfe6b8"/><circle cx="50" cy="50" r="16" fill="#f3c2c2" stroke="#333" stroke-width="2"/>',
  osn: '<rect width="100" height="100" fill="#4b92db"/><circle cx="50" cy="50" r="28" fill="none" stroke="#ffffff" stroke-width="4"/><ellipse cx="50" cy="50" rx="12" ry="28" fill="none" stroke="#ffffff" stroke-width="3"/><path d="M22 50 H78" stroke="#ffffff" stroke-width="3"/>',
  eu: '<rect width="100" height="100" fill="#1f4fa8"/><circle cx="50.0" cy="22.0" r="4" fill="#ffcf2e"/><circle cx="64.0" cy="25.8" r="4" fill="#ffcf2e"/><circle cx="74.2" cy="36.0" r="4" fill="#ffcf2e"/><circle cx="78.0" cy="50.0" r="4" fill="#ffcf2e"/><circle cx="74.2" cy="64.0" r="4" fill="#ffcf2e"/><circle cx="64.0" cy="74.2" r="4" fill="#ffcf2e"/><circle cx="50.0" cy="78.0" r="4" fill="#ffcf2e"/><circle cx="36.0" cy="74.2" r="4" fill="#ffcf2e"/><circle cx="25.8" cy="64.0" r="4" fill="#ffcf2e"/><circle cx="22.0" cy="50.0" r="4" fill="#ffcf2e"/><circle cx="25.8" cy="36.0" r="4" fill="#ffcf2e"/><circle cx="36.0" cy="25.8" r="4" fill="#ffcf2e"/>',
  nato: '<rect width="100" height="100" fill="#1d3b6e"/><circle cx="50" cy="50" r="22" fill="none" stroke="#ffffff" stroke-width="2"/><path d="M50 14 L56 50 L50 86 L44 50 Z M14 50 L50 44 L86 50 L50 56 Z" fill="#ffffff"/>',
  unesco: '<rect width="100" height="100" fill="#dfefff"/><path d="M15 40 L50 18 L85 40 Z" fill="#8a8f98"/><rect x="20" y="42" width="8" height="38" fill="#8a8f98"/><rect x="36" y="42" width="8" height="38" fill="#8a8f98"/><rect x="56" y="42" width="8" height="38" fill="#8a8f98"/><rect x="72" y="42" width="8" height="38" fill="#8a8f98"/><rect x="12" y="80" width="76" height="8" fill="#6b7280"/>',
  schengen: '<rect width="100" height="100" fill="#bfe3ff"/><rect y="60" width="100" height="40" fill="#7cc36b"/><path d="M35 100 L45 60 H55 L65 100 Z" fill="#6b7280"/><path d="M30 60 V30" stroke="#333" stroke-width="4"/><path d="M30 32 L62 10" stroke="#ff5b5b" stroke-width="5"/>',
  pomoc: '<rect width="100" height="100" fill="#fff4f4"/><path d="M50 82 C20 60 12 42 25 30 C35 21 47 26 50 36 C53 26 65 21 75 30 C88 42 80 60 50 82 Z" fill="#e53935"/>',
  rovnik: '<circle cx="50" cy="50" r="38" fill="#2e6fb5"/><ellipse cx="50" cy="50" rx="38" ry="7" fill="none" stroke="#ffd54a" stroke-width="3"/>',
  obratnik: '<circle cx="50" cy="50" r="38" fill="#2e6fb5"/><ellipse cx="50" cy="35" rx="34" ry="6" fill="none" stroke="#ff9f0a" stroke-width="2.5"/><ellipse cx="50" cy="65" rx="34" ry="6" fill="none" stroke="#ff9f0a" stroke-width="2.5"/><ellipse cx="50" cy="50" rx="38" ry="7" fill="none" stroke="#fff" stroke-width="1" stroke-dasharray="3 3"/>',
  kruh: '<circle cx="50" cy="50" r="38" fill="#2e6fb5"/><ellipse cx="50" cy="20" rx="22" ry="4" fill="none" stroke="#bfe3ff" stroke-width="3"/><ellipse cx="50" cy="80" rx="22" ry="4" fill="none" stroke="#bfe3ff" stroke-width="3"/>',
  polednik: '<circle cx="50" cy="50" r="38" fill="#2e6fb5"/><ellipse cx="50" cy="50" rx="10" ry="38" fill="none" stroke="#ffd54a" stroke-width="3"/>',
  rovnobezka: '<circle cx="50" cy="50" r="38" fill="#2e6fb5"/><ellipse cx="50" cy="30" rx="30" ry="5" fill="none" stroke="#ffd54a" stroke-width="3"/><ellipse cx="50" cy="50" rx="38" ry="7" fill="none" stroke="#fff" stroke-width="1"/>',
  delta: '<rect width="100" height="100" fill="#4fb3ff"/><path d="M50 0 L50 40 L20 95 M50 40 L40 95 M50 40 L60 95 M50 40 L80 95" stroke="#2e6fb5" stroke-width="4" fill="none"/><path d="M50 30 L10 100 L90 100 Z" fill="#7cc36b" opacity="0.55"/>',
  fjord: '<rect width="100" height="100" fill="#4fb3ff"/><path d="M0 0 H40 L48 60 L45 100 H0 Z M100 0 H60 L52 60 L55 100 H100 Z" fill="#6b8f5a"/>',
  poloostrov: '<rect width="100" height="100" fill="#4fb3ff"/><path d="M0 0 H100 V30 H60 L65 80 L50 92 L42 70 L40 30 H0 Z" fill="#c9a27e"/>',
  ostrov: '<rect width="100" height="100" fill="#4fb3ff"/><ellipse cx="50" cy="52" rx="28" ry="20" fill="#c9a27e"/><circle cx="58" cy="44" r="7" fill="#5be37d"/>',
  pruliv: '<rect width="100" height="100" fill="#4fb3ff"/><path d="M0 0 H100 V42 Q50 36 0 42 Z M0 100 H100 V58 Q50 64 0 58 Z" fill="#c9a27e"/>',
  zaliv: '<rect width="100" height="100" fill="#c9a27e"/><path d="M0 100 Q20 40 50 45 Q80 40 100 100 Z" fill="#4fb3ff"/>',
  pruplav: '<rect width="100" height="100" fill="#c9a27e"/><rect x="0" y="0" width="100" height="22" fill="#4fb3ff"/><rect x="0" y="78" width="100" height="22" fill="#4fb3ff"/><rect x="46" y="20" width="8" height="60" fill="#4fb3ff"/>',
  sopka: '<rect width="100" height="100" fill="#bfe3ff"/><path d="M10 95 L42 30 H58 L90 95 Z" fill="#8a5a3c"/><path d="M42 30 Q50 10 58 30 Z" fill="#ff5d2a"/><circle cx="46" cy="14" r="6" fill="#999"/><circle cx="56" cy="8" r="7" fill="#aaa"/>',
  krater: '<rect width="100" height="100" fill="#c9a27e"/><ellipse cx="50" cy="55" rx="34" ry="22" fill="#8a5a3c"/><ellipse cx="50" cy="58" rx="26" ry="15" fill="#6b4630"/>',
  ledovec: '<rect width="100" height="100" fill="#bfe3ff"/><path d="M0 100 L20 20 L35 40 L50 10 L65 35 L80 15 L100 100 Z" fill="#7a8a99"/><path d="M40 100 Q48 50 50 22 Q52 50 60 100 Z" fill="#e8f6ff"/>',
  poust: '<rect width="100" height="100" fill="#ffd9a0"/><path d="M0 70 Q25 50 50 70 T100 70 V100 H0 Z" fill="#e8b866"/><circle cx="78" cy="22" r="10" fill="#ffd54a"/>',
  savana: '<rect width="100" height="100" fill="#ffe08a"/><rect y="65" width="100" height="35" fill="#d8c060"/><rect x="62" y="40" width="4" height="28" fill="#6b4630"/><ellipse cx="64" cy="40" rx="18" ry="7" fill="#6b8f3a"/>',
  tundra: '<rect width="100" height="100" fill="#dfeaf2"/><rect y="62" width="100" height="38" fill="#9aaa7a"/><circle cx="30" cy="66" r="4" fill="#6b8f5a"/><circle cx="70" cy="70" r="5" fill="#6b8f5a"/>',
  prales: '<rect width="100" height="100" fill="#2f6b2f"/><circle cx="25" cy="35" r="18" fill="#3d8a3d"/><circle cx="60" cy="28" r="22" fill="#4aa04a"/><circle cx="85" cy="45" r="16" fill="#3d8a3d"/><circle cx="40" cy="70" r="20" fill="#2f7a2f"/>',
  nizina: '<rect width="100" height="100" fill="#bfe3ff"/><rect y="55" width="100" height="45" fill="#9bd17a"/><path d="M0 75 Q50 65 100 78" stroke="#4fb3ff" stroke-width="4" fill="none"/>',
  pohori: '<rect width="100" height="100" fill="#bfe3ff"/><path d="M0 100 L25 40 L40 65 L60 20 L80 60 L100 35 V100 Z" fill="#7a6a5a"/><path d="M60 20 L54 32 H66 Z" fill="#fff"/>',
  pramen: '<rect width="100" height="100" fill="#6b8f5a"/><circle cx="30" cy="30" r="8" fill="#4fb3ff"/><path d="M30 38 Q40 60 70 70 T100 90" stroke="#4fb3ff" stroke-width="5" fill="none"/>',
  povodi: '<rect width="100" height="100" fill="#9bd17a"/><path d="M50 95 L50 60 L20 20 M50 60 L80 20 M50 75 L15 60 M50 75 L85 58" stroke="#2e6fb5" stroke-width="3" fill="none"/>',
  rozvodi: '<rect width="100" height="100" fill="#bfe3ff"/><path d="M0 100 L50 25 L100 100 Z" fill="#7a6a5a"/><path d="M45 35 L15 90 M55 35 L85 90" stroke="#4fb3ff" stroke-width="3"/>',
  atol: '<rect width="100" height="100" fill="#2e6fb5"/><circle cx="50" cy="50" r="32" fill="#ffe08a"/><circle cx="50" cy="50" r="24" fill="#6ad1e3"/>',
  kontinent: '<rect width="100" height="100" fill="#2e6fb5"/><path d="M30 15 Q60 10 70 30 Q80 50 60 70 Q50 92 40 70 Q20 55 25 35 Z" fill="#7cc36b"/>',
  ocean: '<rect width="100" height="100" fill="#1f5fa0"/><path d="M0 40 Q12 32 25 40 T50 40 T75 40 T100 40 M0 65 Q12 57 25 65 T50 65 T75 65 T100 65" stroke="#8fd0ff" stroke-width="3" fill="none"/>',
  meritko: '<rect width="100" height="100" fill="#f2efe9"/><rect x="10" y="60" width="80" height="8" fill="#333"/><rect x="10" y="60" width="20" height="8" fill="#fff"/><rect x="50" y="60" width="20" height="8" fill="#fff"/><text x="50" y="45" font-size="14" text-anchor="middle" fill="#333">1 : 100 000</text>',
  legenda: '<rect width="100" height="100" fill="#f2efe9"/><rect x="12" y="18" width="14" height="14" fill="#ff5d5d"/><rect x="12" y="43" width="14" height="14" fill="#4fb3ff"/><rect x="12" y="68" width="14" height="14" fill="#5be37d"/><rect x="34" y="22" width="50" height="6" fill="#999"/><rect x="34" y="47" width="40" height="6" fill="#999"/><rect x="34" y="72" width="46" height="6" fill="#999"/>',
  strany: '<circle cx="50" cy="50" r="40" fill="#f2efe9"/><path d="M50 12 L58 50 L50 88 L42 50 Z" fill="#ff5d5d"/><path d="M50 50 L58 50 L50 88 L42 50 Z" fill="#666"/><text x="50" y="10" font-size="12" text-anchor="middle" fill="#333">S</text>',
  pasmo: '<circle cx="50" cy="50" r="38" fill="#2e6fb5"/><path d="M30 14 V86 M42 12 V88 M58 12 V88 M70 14 V86" stroke="#ffd54a" stroke-width="2"/>',
  vyska: '<rect width="100" height="100" fill="#bfe3ff"/><rect y="85" width="100" height="15" fill="#4fb3ff"/><path d="M15 85 L50 20 L85 85 Z" fill="#7a6a5a"/><path d="M50 20 V85" stroke="#ff5d5d" stroke-width="2" stroke-dasharray="4 3"/>',
  // Dávka 532: kresby k novým pojmům.
  endemit: '<rect width="100" height="100" fill="#4fb3ff"/><ellipse cx="50" cy="58" rx="34" ry="24" fill="#7cc36b"/><ellipse cx="46" cy="56" rx="10" ry="8" fill="#a8775a"/><circle cx="44" cy="44" r="7" fill="#a8775a"/><circle cx="41" cy="42" r="1.8" fill="#ffffff"/><circle cx="47" cy="42" r="1.8" fill="#ffffff"/><path d="M56 58 q16 -2 14 -22" stroke="#ffffff" stroke-width="5" fill="none" stroke-linecap="round" stroke-dasharray="4 4"/><path d="M56 58 q16 -2 14 -22" stroke="#343a40" stroke-width="5" fill="none" stroke-linecap="round" stroke-dasharray="4 4" stroke-dashoffset="4"/>',
  biom: '<rect width="50" height="50" fill="#e7f5ff"/><rect x="50" width="50" height="50" fill="#3f9a4a"/><rect y="50" width="50" height="50" fill="#f1d59e"/><rect x="50" y="50" width="50" height="50" fill="#e6d690"/><path d="M75 10 L64 38 H86 Z" fill="#1e6b2a"/><circle cx="25" cy="25" r="10" fill="#ffffff" stroke="#a5d8ff" stroke-width="2"/><path d="M12 90 q12 -24 26 0" fill="#c98a3a"/><path d="M75 92 V72 M64 72 q11 -12 22 0" stroke="#8a6a50" stroke-width="4" fill="none"/>',
  bylozravec: '<rect width="100" height="100" fill="#e6f7d9"/><path d="M50 88 C18 72 18 30 50 12 C82 30 82 72 50 88 Z" fill="#5cb85c"/><path d="M50 88 V18 M50 52 L34 40 M50 64 L66 52 M50 40 L62 30" stroke="#2f7d32" stroke-width="3" fill="none"/>',
  masozravec: '<rect width="100" height="100" fill="#fff1e6"/><ellipse cx="42" cy="45" rx="26" ry="20" fill="#c0392b"/><ellipse cx="42" cy="45" rx="17" ry="12" fill="#e57373"/><path d="M60 58 L78 76" stroke="#f5f5f5" stroke-width="9" stroke-linecap="round"/><circle cx="82" cy="73" r="6" fill="#f5f5f5"/><circle cx="76" cy="82" r="6" fill="#f5f5f5"/>',
  vsezravec: '<rect width="100" height="100" fill="#fff8e1"/><path d="M50 12 C20 28 20 72 50 88 Z" fill="#5cb85c"/><path d="M50 12 C80 28 80 72 50 88 Z" fill="#e57373"/><path d="M50 8 V92" stroke="#ffffff" stroke-width="3"/><path d="M38 40 L30 32 M36 56 L26 52" stroke="#2f7d32" stroke-width="3"/>',
  hmyzozravec: '<rect width="100" height="100" fill="#d3f9d8"/><ellipse cx="50" cy="58" rx="20" ry="26" fill="#2b8a3e"/><circle cx="50" cy="30" r="9" fill="#212529"/><path d="M50 34 V84" stroke="#212529" stroke-width="2"/><path d="M30 48 L16 42 M30 60 L14 62 M32 74 L18 82 M70 48 L84 42 M70 60 L86 62 M68 74 L82 82 M46 22 L40 12 M54 22 L60 12" stroke="#212529" stroke-width="3" stroke-linecap="round"/>',
  retezec: '<rect width="100" height="100" fill="#f1f8e9"/><circle cx="16" cy="50" r="12" fill="#5cb85c"/><circle cx="50" cy="50" r="12" fill="#e6d690"/><circle cx="84" cy="50" r="12" fill="#f0a830"/><path d="M30 50 H38 M64 50 H72" stroke="#555555" stroke-width="4"/><path d="M35 44 L40 50 L35 56 M69 44 L74 50 L69 56" stroke="#555555" stroke-width="3" fill="none"/>',
  nezavislost: '<rect width="100" height="100" fill="#bfe3ff"/><rect x="22" y="12" width="5" height="80" fill="#6b4f3a"/><path d="M27 14 H80 L70 30 L80 46 H27 Z" fill="#ff5d5d"/><rect y="90" width="100" height="10" fill="#7cc36b"/>',
  kolonie: '<rect width="100" height="100" fill="#4fb3ff"/><path d="M20 68 H80 L70 82 H30 Z" fill="#8a5a3a"/><rect x="48" y="20" width="4" height="48" fill="#5a3a2a"/><path d="M52 22 L74 40 L52 58 Z" fill="#ffffff"/><path d="M48 24 L30 44 L48 60 Z" fill="#f1f1f1"/><path d="M52 12 h12 v7 h-12 z" fill="#ff5d5d"/>',
  okres: '<rect width="100" height="100" fill="#ffffff"/><path d="M10 30 L40 15 L70 20 L90 45 L80 80 L45 88 L15 70 Z" fill="#cfe8ff" stroke="#2e6fb5" stroke-width="3"/><path d="M45 50 L90 45 L80 80 L45 88 Z" fill="#ffd54a" opacity="0.85"/><path d="M40 15 L45 50 L15 70 M45 50 L90 45 M45 50 L45 88" stroke="#2e6fb5" stroke-width="2" stroke-dasharray="4 3" fill="none"/>',
  trojmezi: '<rect width="100" height="100" fill="#ffd8a8"/><path d="M50 55 L0 20 V0 H100 V20 Z" fill="#b2f2bb"/><path d="M50 55 L100 20 V100 H55 Z" fill="#a5d8ff"/><path d="M50 55 L0 20 M50 55 L100 20 M50 55 L55 100" stroke="#c92a2a" stroke-width="3" stroke-dasharray="5 3"/><circle cx="50" cy="55" r="6" fill="#c92a2a"/>',
  zeme: '<rect width="100" height="100" fill="#f1f3f5"/><path d="M15 12 H50 V92 C32 86 15 72 15 50 Z" fill="#c92a2a"/><path d="M50 12 H85 V52 H50 Z" fill="#1c7ed6"/><path d="M50 52 H85 C85 72 68 86 50 92 Z" fill="#fab005"/><path d="M15 12 H85 V50 C85 72 68 86 50 92 C32 86 15 72 15 50 Z" fill="none" stroke="#343a40" stroke-width="3"/>',
  raseliniste: '<rect width="100" height="100" fill="#d3f9d8"/><ellipse cx="50" cy="76" rx="42" ry="13" fill="#5c7a4a"/><ellipse cx="45" cy="75" rx="18" ry="5" fill="#3b5bdb" opacity="0.6"/><path d="M25 70 V45 M40 68 V38 M62 70 V42 M78 72 V50" stroke="#2f7d32" stroke-width="3"/><circle cx="25" cy="43" r="5" fill="#ffffff"/><circle cx="40" cy="36" r="5" fill="#ffffff"/><circle cx="62" cy="40" r="5" fill="#ffffff"/><circle cx="78" cy="48" r="5" fill="#ffffff"/>',
  kras: '<rect width="100" height="100" fill="#bfe3ff"/><path d="M0 35 Q25 25 50 35 T100 35 V100 H0 Z" fill="#dee2e6"/><path d="M30 100 V70 Q50 45 70 70 V100 Z" fill="#495057"/><path d="M40 62 V72 M50 56 V68 M60 62 V70" stroke="#dee2e6" stroke-width="3"/>',
  propast: '<rect width="100" height="100" fill="#bfe3ff"/><rect y="30" width="100" height="70" fill="#a8775a"/><path d="M35 30 L40 95 H60 L65 30 Z" fill="#212529"/><rect y="26" width="100" height="6" fill="#7cc36b"/>',
  pramenVody: '<rect width="100" height="100" fill="#d3f9d8"/><path d="M0 60 Q30 40 60 55 T100 50 V100 H0 Z" fill="#7cc36b"/><ellipse cx="35" cy="58" rx="14" ry="6" fill="#868e96"/><path d="M42 60 Q55 70 60 80 Q65 92 80 96" stroke="#4fb3ff" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="38" cy="55" r="3" fill="#4fb3ff"/>',
  lecivy: '<rect width="100" height="100" fill="#fff4e6"/><path d="M30 45 H70 L64 85 H36 Z" fill="#ffffff" stroke="#868e96" stroke-width="3"/><path d="M70 52 q14 4 0 18" stroke="#868e96" stroke-width="3" fill="none"/><path d="M40 38 q-6 -8 0 -16 q6 -8 0 -16 M52 38 q-6 -8 0 -16 q6 -8 0 -16 M64 38 q-6 -8 0 -16" stroke="#adb5bd" stroke-width="3" fill="none"/><rect x="36" y="52" width="28" height="8" fill="#ffa94d"/>',
  lazne: '<rect width="100" height="100" fill="#e7f5ff"/><path d="M15 50 H85 V62 C85 76 72 84 58 84 H42 C28 84 15 76 15 62 Z" fill="#ffffff" stroke="#4dabf7" stroke-width="3"/><rect x="18" y="50" width="64" height="8" fill="#74c0fc"/><circle cx="35" cy="40" r="6" fill="#a5d8ff"/><circle cx="52" cy="32" r="8" fill="#a5d8ff"/><circle cx="68" cy="42" r="5" fill="#a5d8ff"/><path d="M28 84 L24 92 M72 84 L76 92" stroke="#4dabf7" stroke-width="4"/>',
  cyklostezka: '<rect width="100" height="100" fill="#ffffff"/><circle cx="50" cy="50" r="44" fill="#1c7ed6"/><circle cx="32" cy="60" r="12" fill="none" stroke="#ffffff" stroke-width="4"/><circle cx="68" cy="60" r="12" fill="none" stroke="#ffffff" stroke-width="4"/><path d="M32 60 L44 40 H62 L68 60 M44 40 L52 60 L62 40 M40 36 H50 M60 34 H68" stroke="#ffffff" stroke-width="4" fill="none" stroke-linejoin="round"/>',
  znacka: '<rect width="100" height="100" fill="#e9ecef"/><rect x="8" y="34" width="84" height="32" rx="4" fill="#ffffff" stroke="#212529" stroke-width="3"/><rect x="8" y="34" width="14" height="32" rx="3" fill="#1c7ed6"/><path d="M30 44 V56 M38 44 L44 56 L50 44 M44 52 H48 M58 44 H64 V50 H58 V56 H64 M72 44 V56 M72 44 H78 V50 H72 M80 50 V56" stroke="#212529" stroke-width="3" fill="none"/>',
  datova: '<rect width="100" height="100" fill="#1971c2"/><path d="M50 0 V30 L58 40 V60 L44 72 V100" stroke="#ffd54a" stroke-width="4" fill="none"/><rect x="10" y="40" width="24" height="22" fill="#ffffff"/><rect x="66" y="40" width="24" height="22" fill="#ffffff"/><rect x="10" y="40" width="24" height="6" fill="#ff5d5d"/><rect x="66" y="40" width="24" height="6" fill="#ff5d5d"/><path d="M18 52 h8 M18 57 h8 M74 52 h8 M74 57 h8" stroke="#868e96" stroke-width="2"/>',
  pravek: '<rect width="100" height="100" fill="#e8c9a0"/><path d="M28 72 L72 28" stroke="#fff8e7" stroke-width="12" stroke-linecap="round"/><circle cx="24" cy="68" r="8" fill="#fff8e7"/><circle cx="32" cy="76" r="8" fill="#fff8e7"/><circle cx="68" cy="24" r="8" fill="#fff8e7"/><circle cx="76" cy="32" r="8" fill="#fff8e7"/>',
  starovek: '<rect width="100" height="100" fill="#fff4e6"/><path d="M42 14 H58 V24 C72 30 74 56 64 74 L58 86 H42 L36 74 C26 56 28 30 42 24 Z" fill="#d9480f"/><path d="M42 24 C30 22 28 34 36 40 M58 24 C70 22 72 34 64 40" stroke="#d9480f" stroke-width="4" fill="none"/><path d="M34 50 H66 M36 60 H64" stroke="#212529" stroke-width="3"/>',
  civilizace: '<rect width="100" height="100" fill="#bfe3ff"/><path d="M15 35 L50 15 L85 35 Z" fill="#e9ecef" stroke="#868e96" stroke-width="2"/><rect x="18" y="35" width="64" height="6" fill="#dee2e6"/><path d="M26 41 V80 M40 41 V80 M54 41 V80 M68 41 V80" stroke="#f8f9fa" stroke-width="7"/><rect x="14" y="80" width="72" height="8" fill="#ced4da"/>',
  archeolog: '<rect width="100" height="100" fill="#e8c9a0"/><rect y="30" width="100" height="22" fill="#d4a373"/><rect y="52" width="100" height="22" fill="#bc8a5f"/><rect y="74" width="100" height="26" fill="#a47148"/><path d="M40 60 Q50 54 60 60 L58 66 H42 Z" fill="#e76f51"/><path d="M62 14 L78 40" stroke="#6b4f3a" stroke-width="5"/><path d="M76 38 L84 50 L78 54 L70 42 Z" fill="#ffd166"/>',
  hieroglyfy: '<rect width="100" height="100" fill="#f4e3b2"/><rect x="12" y="10" width="76" height="80" fill="#e9d29a" stroke="#c9a227" stroke-width="2"/><circle cx="30" cy="28" r="7" fill="#c92a2a"/><path d="M48 22 q8 -6 14 2 q-6 2 -6 10 M44 36 h20" stroke="#343a40" stroke-width="3" fill="none"/><path d="M24 50 q6 -8 12 0 q6 8 12 0" stroke="#1c7ed6" stroke-width="3" fill="none"/><ellipse cx="66" cy="54" rx="10" ry="5" fill="none" stroke="#343a40" stroke-width="3"/><circle cx="66" cy="54" r="2.5" fill="#343a40"/><path d="M26 72 h20 M56 66 v16 M50 72 h12" stroke="#343a40" stroke-width="3"/>',
  akvadukt: '<rect width="100" height="100" fill="#bfe3ff"/><rect x="5" y="22" width="90" height="70" fill="#e0b97a"/><path d="M10 92 V62 A8 8 0 0 1 26 62 V92 Z M34 92 V62 A8 8 0 0 1 50 62 V92 Z M58 92 V62 A8 8 0 0 1 74 62 V92 Z M82 92 V62 A6 8 0 0 1 94 62 V92 Z" fill="#bfe3ff"/><path d="M10 50 V40 A5 5 0 0 1 20 40 V50 Z M28 50 V40 A5 5 0 0 1 38 40 V50 Z M46 50 V40 A5 5 0 0 1 56 40 V50 Z M64 50 V40 A5 5 0 0 1 74 40 V50 Z M82 50 V40 A5 5 0 0 1 92 40 V50 Z" fill="#bfe3ff"/><rect x="5" y="18" width="90" height="5" fill="#4fb3ff"/>',
  obelisk: '<rect width="100" height="100" fill="#bfe3ff"/><path d="M42 85 L45 22 L50 12 L55 22 L58 85 Z" fill="#e0b97a" stroke="#b08850" stroke-width="2"/><rect x="34" y="85" width="32" height="8" fill="#b08850"/><rect y="93" width="100" height="7" fill="#f1d59e"/>',
  vyhynuly: '<rect width="100" height="100" fill="#d3f9d8"/><ellipse cx="50" cy="60" rx="24" ry="20" fill="#868e96"/><circle cx="66" cy="36" r="11" fill="#868e96"/><path d="M74 34 L90 40 L76 46 Z" fill="#fab005"/><circle cx="68" cy="33" r="2.5" fill="#212529"/><path d="M44 80 V92 M56 80 V92" stroke="#fab005" stroke-width="4"/><path d="M26 56 q-8 -6 -4 -14" stroke="#ffffff" stroke-width="4" fill="none"/>',
  ohrozeny: '<rect width="100" height="100" fill="#fff5f5"/><path d="M50 12 L90 84 H10 Z" fill="#ffffff" stroke="#e03131" stroke-width="7" stroke-linejoin="round"/><ellipse cx="50" cy="66" rx="10" ry="8" fill="#343a40"/><circle cx="38" cy="52" r="4.5" fill="#343a40"/><circle cx="46" cy="46" r="4.5" fill="#343a40"/><circle cx="54" cy="46" r="4.5" fill="#343a40"/><circle cx="62" cy="52" r="4.5" fill="#343a40"/>',
  chko: '<rect width="100" height="100" fill="#bfe3ff"/><path d="M0 70 Q25 45 50 62 T100 55 V100 H0 Z" fill="#69db7c"/><path d="M20 66 L28 46 L36 66 Z M60 62 L68 40 L76 62 Z M78 60 L84 46 L90 60 Z" fill="#2b8a3e"/><circle cx="80" cy="20" r="9" fill="#ffd43b"/>',
  narodniPark: '<rect width="100" height="100" fill="#bfe3ff"/><path d="M0 80 L30 35 L50 60 L70 30 L100 80 Z" fill="#868e96"/><path d="M24 44 L30 35 L36 44 Z M64 39 L70 30 L76 39 Z" fill="#ffffff"/><rect y="78" width="100" height="22" fill="#69db7c"/><path d="M15 90 L22 70 L29 90 Z" fill="#2b8a3e"/><rect x="66" y="74" width="20" height="12" fill="#a0522d"/><rect x="74" y="86" width="4" height="10" fill="#a0522d"/>',
  vnitrozemsky: '<rect width="100" height="100" fill="#d0bfff"/><path d="M50 0 V30 M0 45 H28 M72 52 H100 M45 100 V74" stroke="#ffffff" stroke-width="3"/><path d="M28 30 H72 V74 H28 Z" fill="#ff8787" stroke="#ffffff" stroke-width="3"/>',
  ostrovniStat: '<rect width="100" height="100" fill="#4fb3ff"/><ellipse cx="38" cy="60" rx="24" ry="14" fill="#7cc36b"/><ellipse cx="74" cy="34" rx="12" ry="7" fill="#7cc36b"/><rect x="36" y="30" width="3" height="30" fill="#5a3a2a"/><path d="M39 31 H56 V41 H39 Z" fill="#ff5d5d"/>',
  solnaPlan: '<rect width="100" height="100" fill="#bfe3ff"/><rect y="55" width="100" height="45" fill="#f8f9fa"/><path d="M0 55 L20 40 L35 50 L50 38 L70 52 L85 42 L100 55 Z" fill="#b197fc"/><path d="M10 70 L30 66 L44 74 L62 68 L84 74 M20 86 L40 80 L60 88 L80 82" stroke="#ced4da" stroke-width="2" fill="none"/>',
  majak: '<rect width="100" height="100" fill="#1c3d6e"/><path d="M50 20 L18 8 V32 Z M50 20 L82 8 V32 Z" fill="#ffe066" opacity="0.7"/><rect x="42" y="14" width="16" height="12" fill="#ffe066"/><path d="M40 28 H60 L64 88 H36 Z" fill="#ffffff"/><path d="M39 44 H61 L62 56 H38 Z M37 70 H63 L64 82 H36 Z" fill="#e03131"/><rect y="88" width="100" height="12" fill="#4fb3ff"/>',
  orloj: '<rect width="100" height="100" fill="#d9c8a9"/><circle cx="50" cy="50" r="38" fill="#1c7ed6"/><path d="M12 50 A38 38 0 0 0 88 50 Z" fill="#212529" opacity="0.6"/><circle cx="50" cy="50" r="38" fill="none" stroke="#c9a227" stroke-width="5"/><circle cx="50" cy="50" r="20" fill="none" stroke="#c9a227" stroke-width="3"/><path d="M50 50 L50 18 M50 50 L72 60" stroke="#ffd43b" stroke-width="4" stroke-linecap="round"/><circle cx="64" cy="36" r="5" fill="#ffd43b"/>',
};

/** api: { letNa([lng, lat, zoom]) } */
function zamichej(pole) {
  const a = [...pole];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Kvíz pojmů: popis pojmu (samotné slovo je schované „…“) → vyber, který pojem to je.
// Pojmy v textu (C079, C080): které pojmy ze slovníčku se objevily v textu karty (článek z Wikipedie). Tvary
// zachytí i skloňování (delta, deltě, deltou…). Obecná slova (ostrov, jezero, údolí, hlavní město) se vynechávají –
// ta děti znají a řádek by byl moc dlouhý. Zkratky (OSN, EU, NATO, UNESCO) se hledají jen velkými písmeny.
const TVARY = {
  Rovník: 'rovník\\p{L}*', Obratník: 'obratník\\p{L}*', 'Polární kruh': 'polární\\p{L}*\\s+kruh\\p{L}*', Poledník: 'poledník\\p{L}*',
  Rovnoběžka: 'rovnoběž\\p{L}*', Delta: 'delt(?:a|y|ě|u|ou|ách|ami)', Fjord: 'fjord\\p{L}*', Poloostrov: 'poloostrov\\p{L}*',
  Průliv: 'průliv\\p{L}*', Záliv: 'záliv\\p{L}*', Průplav: 'průplav\\p{L}*', Sopka: '(?:sopk\\p{L}*|sopek|sopečn\\p{L}*)',
  Kráter: 'kráter\\p{L}*', Ledovec: 'ledov(?:ec|c\\p{L}+)', Poušť: 'pouš[tť]\\p{L}*', Savana: 'savan\\p{L}*', Tundra: 'tundr\\p{L}*',
  Prales: 'prales\\p{L}*', Nížina: 'nížin\\p{L}*', Gejzír: 'gejzír\\p{L}*', Kaňon: 'kaňon\\p{L}*', Vodopád: 'vodopád\\p{L}*',
  Laguna: 'lagun\\p{L}*', Oáza: 'oáz\\p{L}*', Step: 'step(?:i|í|ích|mi|ní|ních|ním)?', Souostroví: 'souostroví\\p{L}*',
  Mys: 'mys(?:u|em|y|ů)?', 'Náhorní plošina': 'náhorní\\p{L}*\\s+plošin\\p{L}*', Monzun: 'monzun\\p{L}*', Meandr: 'meandr\\p{L}*',
  Prameniště: 'prameništ\\p{L}*', Povodí: 'povodí\\p{L}*', Rozvodí: 'rozvodí\\p{L}*', Atol: 'atol(?:u|y|ů|em|ech)?',
  'Časové pásmo': 'časov\\p{L}*\\s+pásm\\p{L}*', 'Nadmořská výška': 'nadmořsk\\p{L}*\\s+výš\\p{L}*', Tajga: '(?:tajg\\p{L}*|tajze)',
  Prérie: 'préri\\p{L}*', Pampa: 'pamp(?:a|y|ě|ou|ách|ami)', Mangrovy: 'mangrov\\p{L}*', 'Korálový útes': 'korálov\\p{L}*\\s+útes\\p{L}*',
  Útes: 'útes\\p{L}*', Šíje: 'šíj(?:e|i|í)', Přítok: 'přítok\\p{L}*', Mokřad: 'mokřad\\p{L}*', Vrchovina: 'vrchovin\\p{L}*',
  Pahorkatina: 'pahorkatin\\p{L}*', Soutěska: '(?:soutěsk\\p{L}*|soutěsek)', Průsmyk: 'průsmyk\\p{L}*', Zemětřesení: 'zemětřesení\\p{L}*',
  'Tektonická deska': 'tektonick\\p{L}*\\s+des(?:k\\p{L}*|ek|ce)', Tsunami: 'tsunami', Hurikán: 'hurikán\\p{L}*',
  'Polární záře': 'polární\\p{L}*\\s+zář\\p{L}*', Permafrost: 'permafrost\\p{L}*', Enkláva: 'enkláv\\p{L}*', OSN: 'OSN', EU: 'EU',
  NATO: 'NATO', UNESCO: 'UNESCO', Schengen: 'schengen\\p{L}*', 'Červený kříž': 'červen\\p{L}*\\s+kříž\\p{L}*',
  // Dávka 532: tvary nových pojmů. „Kolonie“ jen jako území státu (britská kolonie, kolonie Francie) – ne kolonie tučňáků.
  Endemit: '(?:endemit\\p{L}*|endemick\\p{L}*)', Biom: 'biom(?:y|u|ů|em|ech|ům)?', Býložravec: 'býložrav\\p{L}*', Masožravec: 'masožrav\\p{L}*',
  Všežravec: 'všežrav\\p{L}*', Hmyzožravec: 'hmyzožrav\\p{L}*', 'Potravní řetězec': 'potravn\\p{L}*\\s+řetěz\\p{L}*', Nezávislost: 'nezávislost\\p{L}*',
  Kolonie: '(?:(?<=(?:britsk|francouzsk|španělsk|portugalsk|nizozemsk|holandsk|belgick|německ|italsk|evropsk|bývalou|bývalá|bývalé|bývalých|zámořsk|korunní|řeck|fénick|dánsk|osmansk|anglick)\\p{L}*\\s)koloni(?:e|í|i|ích|ím|emi)|koloni(?:e|í|i)(?=\\s+(?:Británie|Francie|Španělska|Portugalska|Nizozemska|Belgie|Německa|Itálie|Říma|Anglie|Dánska))|koloniáln\\p{L}*)',
  Okres: 'okres(?:u|y|ů|em|ech|ům|e)?', Trojmezí: 'trojmezí(?:m|ch|mi)?', 'Historická země': 'historick\\p{L}*\\s+zem(?:ě|í|i|ích|ím|ěmi)',
  Rašeliniště: 'rašeliništ\\p{L}*', Kras: 'kras(?:u|em|ech|y|ů)?', Propast: 'propast(?:i|í|ech|mi)?', Pramen: 'pramen(?:y|u|ů|em|ech|ům)?',
  'Léčivý pramen': 'léčiv\\p{L}*\\s+pramen\\p{L}*', Lázně: 'lázn(?:ě|í|ích|ím|ěmi)', Cyklostezka: '(?:cyklostez\\p{L}*|cyklotras\\p{L}*)',
  'Poznávací značka': '(?:poznávac\\p{L}*\\s+značk\\p{L}*|SPZ)', 'Datová hranice': 'datov\\p{L}*\\s+hranic\\p{L}*', Pravěk: '(?:pravěk\\p{L}*|pravěc\\p{L}*)',
  Starověk: '(?:starověk\\p{L}*|starověc\\p{L}*)', Civilizace: 'civilizac\\p{L}*', Archeolog: 'archeolog\\p{L}*', Hieroglyfy: 'hieroglyf\\p{L}*',
  Akvadukt: 'akvadukt\\p{L}*', Obelisk: 'obelisk\\p{L}*', 'Vyhynulý druh': 'vyhynul\\p{L}*(?:\\s+druh\\p{L}*)?',
  'Ohrožený druh': 'ohrožen\\p{L}*\\s+(?:druh|zvíř|rostlin)\\p{L}*', 'Chráněná krajinná oblast': '(?:chráněn\\p{L}*\\s+krajinn\\p{L}*\\s+oblast\\p{L}*|CHKO)',
  'Národní park': 'národn\\p{L}*\\s+park\\p{L}*', 'Vnitrozemský stát': 'vnitrozemsk\\p{L}*\\s+(?:stát|zem)\\p{L}*', 'Ostrovní stát': 'ostrovn\\p{L}*\\s+stát\\p{L}*',
  'Solná pláň': 'soln\\p{L}*\\s+plá(?:ň|n\\p{L}+)', Maják: 'maják\\p{L}*', Orloj: 'orloj\\p{L}*',
};
const ZKRATKY = new Set(['OSN', 'EU', 'NATO', 'UNESCO']);
let vzory = null;
/** Pojmy ze slovníčku v textu – v pořadí, jak jdou v textu (každý jednou, nejvýš max). */
export function pojmyVTextu(text, max = 6) {
  vzory ||= POJMY.filter(([p]) => TVARY[p]).map((pojem) => ({ pojem, re: new RegExp(`(^|[^\\p{L}])(${TVARY[pojem[0]]})(?!\\p{L})`, ZKRATKY.has(pojem[0]) ? 'u' : 'iu') }));
  const nalezy = [];
  for (const { pojem, re } of vzory) {
    const m = re.exec(text || '');
    if (m) nalezy.push({ pojem, od: m.index + m[1].length, do: m.index + m[1].length + m[2].length });
  }
  // Delší pojem vyhraje nad kratším uvnitř (korálový útes × útes).
  nalezy.sort((a, b) => a.od - b.od || (b.do - b.od) - (a.do - a.od));
  const vybrane = [];
  for (const n of nalezy) if (!vybrane.length || n.od >= vybrane.at(-1).do) vybrane.push(n);
  return vybrane.slice(0, max).map((n) => n.pojem);
}
/** Řádek „📖 Slova z textu“ – klepnutí na pojem ukáže vysvětlení (a příklad na glóbu / pojem ve slovníčku). */
export function radekPojmu(text, { letNa, otevri } = {}) {
  const nalezene = pojmyVTextu(text);
  if (!nalezene.length) return null;
  const vysvetleni = h('div', { class: 'pojmy-vysvetleni', 'aria-live': 'polite' });
  const tlacitka = nalezene.map((p) => h('button', { type: 'button', class: 'stitek pojem-tlacitko', 'aria-expanded': 'false', onclick: (e) => {
    const b = e.currentTarget;
    const otevreno = b.getAttribute('aria-expanded') === 'true';
    for (const x of tlacitka) x.setAttribute('aria-expanded', 'false');
    if (otevreno) { vysvetleni.replaceChildren(); return; }
    b.setAttribute('aria-expanded', 'true');
    const [nazev, ikona, popis, priklad, bod] = p;
    const odstavec = h('p', {}, h('strong', {}, `${ikona} ${nazev}: `), popis, priklad ? ` ${priklad}` : '');
    vysvetleni.replaceChildren(odstavec, h('div', { class: 'pojmy-tlacitka' }, tlacitkoCti(odstavec, `Přečíst: ${nazev}`),
      bod && letNa ? h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: () => letNa(bod) }, '🌍 Příklad na glóbu') : null,
      otevri ? h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: () => otevri(nazev) }, '📖 Ve slovníčku') : null));
  } }, `${p[1]} ${p[0]}`));
  return h('div', { class: 'pojmy-blok' }, h('div', { class: 'pojmy-z-textu' }, h('span', { class: 'pojmy-nadpis' }, '📖 Slova z textu:'), ...tlacitka), vysvetleni);
}

export function otazkyPojmu(n = 10) {
  return zamichej(POJMY).slice(0, n).map(([pojem, , text]) => {
    const kmen = pojem.toLowerCase().slice(0, Math.max(4, pojem.length - 2)).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const maska = new RegExp(`(?<!\\p{L})${kmen}\\p{L}*`, 'giu');
    const jine = zamichej(POJMY.filter(([p]) => p !== pojem)).slice(0, 3).map(([p]) => p);
    return { q: text.replace(maska, '…'), a: pojem, moznosti: zamichej([pojem, ...jine]) };
  });
}

export function otevriSlovnicek(api, hledat = '') {
  let d = document.getElementById('slovnicek');
  if (!d) {
    d = h('dialog', { id: 'slovnicek', class: 'dialog dialog-nastroj', 'aria-labelledby': 'slovnicek-nadpis' });
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    document.body.append(d);
  }
  const pole = h('input', { type: 'search', class: 'slovnicek-hledat', placeholder: 'Hledat pojem…', 'aria-label': 'Hledat pojem', value: hledat });
  const seznam = h('div', { class: 'slovnicek-seznam' });
  const vykresli = () => {
    const q = pole.value.trim().toLowerCase();
    seznam.replaceChildren(...POJMY.filter(([p, , t]) => !q || p.toLowerCase().includes(q) || t.toLowerCase().includes(q)).map(([pojem, ikona, text, priklad, kde, kresba]) => {
      const obr = h('span', { class: 'slovnicek-obrazek', 'aria-hidden': 'true' });
      if (KRESBY[kresba]) obr.innerHTML = `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">${KRESBY[kresba]}</svg>`;
      else { obr.textContent = ikona; obr.classList.add('slovnicek-emoji'); }
      const popis = h('p', {}, text);
      return h('article', { class: 'slovnicek-pojem' }, obr,
        h('div', {}, h('h3', {}, `${ikona} ${pojem}`, tlacitkoCti(() => `${pojem}. ${text} ${priklad}`, 'Přečíst')), popis,
          h('p', { class: 'poznamka' }, priklad),
          kde ? h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => { d.close(); api.letNa?.(kde); } }, '🌍 Ukaž na glóbu') : null));
    }));
  };
  pole.addEventListener('input', vykresli);
  d.replaceChildren(
    h('div', { class: 'dialog-hlava' },
      h('div', {}, h('h2', { id: 'slovnicek-nadpis' }, '📖 Slovníček'), h('p', {}, 'Zeměpisné pojmy s obrázkem – klepni na „Ukaž na glóbu“ a uvidíš příklad.')),
      h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))),
    h('div', { class: 'nastroj-obsah' }, h('div', { class: 'slovnicek-nahore' }, pole, h('button', {
      type: 'button', class: 'tlacitko-sekundarni slovnicek-kviz', onclick: () => {
        const hraj = () => import('./kvizy3.js?v=a0076b86').then((m) => m.hrajSadu('🎯 Kvíz pojmů', otazkyPojmu(), { znovu: hraj }));
        d.close();
        hraj();
      },
    }, '🎯 Kvíz pojmů')), seznam));
  vykresli();
  if (!d.open) d.showModal();
  ctiSam('Slovníček zeměpisných pojmů.', { zpozdeni: 300 });
}
