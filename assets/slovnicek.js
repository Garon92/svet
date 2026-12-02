// Slovníček zeměpisných pojmů s obrázky: rovník, obratník, delta, fjord… Ke každému pojmu krátké vysvětlení,
// malý obrázek (kreslený v SVG) a tlačítko „Ukaž na glóbu“, které přiletí k příkladu.
import { h } from './dom.js?v=f025cdd9';
import { ctiSam, tlacitkoCti } from './hlas.js?v=f025cdd9';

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
  ['Tajga', '🌲', 'Obrovský severský les jehličnatých stromů (smrky, modříny). Zimy jsou tu dlouhé a mrazivé.', 'Tajga pokrývá velkou část Sibiře v Rusku.', [100, 60, 3], null],
  ['Prérie', '🌾', 'Široké travnaté pláně skoro bez stromů. Dřív se tu proháněla stáda bizonů.', 'Prérie leží uprostřed USA a Kanady.', [-100, 42, 3.5], null],
  ['Pampa', '🐎', 'Travnatá rovina v Jižní Americe, kde se pasou stáda dobytka a koní.', 'Pampa je hlavně v Argentině.', [-62, -35, 4], null],
  ['Mangrovy', '🌳', 'Stromy, které rostou na tropických pobřežích přímo ve slané vodě na chůdovitých kořenech.', 'Sundarbany v Bangladéši – největší mangrovový les.', [89.2, 21.9, 7], null],
  ['Korálový útes', '🪸', 'Útes z vápenitých schránek drobných živočichů – korálů. Žije v něm spousta barevných ryb.', 'Velký bariérový útes u Austrálie je vidět i z vesmíru.', [147, -18, 5], null],
  ['Šíje', '🏝️', 'Úzký pruh pevniny, který spojuje dvě větší části souše.', 'Panamská šíje spojuje Severní a Jižní Ameriku.', [-80, 9, 6], null],
  ['Ústí', '🌊', 'Místo, kde řeka končí – vlévá se do moře, jezera nebo jiné řeky.', 'Labe ústí do Severního moře u Cuxhavenu v Německu.', [8.7, 53.9, 7], null],
  ['Přítok', '💧', 'Řeka nebo potok, který se vlévá do jiné, větší řeky.', 'Vltava je přítok Labe – spojují se u Mělníka.', [14.47, 50.35, 9], null],
  ['Jezero', '🏞️', 'Voda, která se nashromáždila v prohlubni na souši. Může být sladká i slaná.', 'Bajkal v Rusku je nejhlubší jezero světa.', [108, 53.5, 5], null],
  ['Mokřad', '🐸', 'Krajina, kde je půda pořád nasáklá vodou – bažiny, rašeliniště, močály. Žije tu spousta ptáků a žab.', 'Pantanal v Brazílii je největší mokřad světa.', [-57, -17, 5], null],
  ['Vrchovina', '⛰️', 'Kopcovitá krajina vyšší než pahorkatina, ale nižší než hory.', 'Českomoravská vrchovina mezi Čechami a Moravou.', [15.6, 49.5, 7], null],
  ['Pahorkatina', '🌄', 'Mírně zvlněná krajina s nízkými kopci a širokými údolími.', 'Většina Česka jsou pahorkatiny a vrchoviny.', [14.5, 49.6, 7], null],
  ['Údolí', '🏞️', 'Protáhlá prohlubeň mezi kopci nebo horami, často s řekou na dně.', 'Údolím Vltavy vede řeka z Šumavy až do Prahy.', [14.4, 49.7, 8], null],
  ['Soutěska', '🪨', 'Úzké a hluboké údolí se skoro svislými skalními stěnami.', 'Soutěsky Kamenice v Českém Švýcarsku – jezdí se tu na loďkách.', [14.33, 50.86, 11], null],
  ['Vrchol', '🏔️', 'Nejvyšší bod hory nebo kopce. Na vysokých vrcholech bývá sníh i v létě.', 'Sněžka (1 603 m) je nejvyšší vrchol Česka.', [15.74, 50.74, 11], null],
  ['Průsmyk', '🛤️', 'Nižší místo v horách, kudy se dá přejít nebo přejet na druhou stranu.', 'Brennerským průsmykem se jezdí z Rakouska do Itálie.', [11.5, 47.0, 9], null],
  ['Zemětřesení', '🌍', 'Otřesy země, když se kusy zemské kůry (desky) najednou posunou.', 'V Japonsku bývají zemětřesení často – domy se tu staví pružné.', [138, 37, 4.5], null],
  ['Tektonická deska', '🧩', 'Obrovský kus zemské kůry. Desky se pomalu pohybují – asi jako rostou nehty.', 'Na Islandu se dvě desky od sebe vzdalují a je vidět trhlina v zemi.', [-19, 64.9, 5], null],
  ['Tsunami', '🌊', 'Obří vlna, kterou způsobí zemětřesení nebo sopka pod mořem. Na pobřeží může zaplavit celá města.', 'Velká tsunami zasáhla pobřeží Indického oceánu v roce 2004.', [95, 4, 4], null],
  ['Hurikán', '🌀', 'Mohutná tropická bouře s velmi silným větrem a deštěm, točí se kolem klidného „oka“. V Asii se jí říká tajfun.', 'Hurikány často přicházejí do Karibiku a na Floridu.', [-75, 20, 4], null],
  ['Polární záře', '🌌', 'Barevné světelné závoje na noční obloze u pólů. Vznikají, když do vzduchu narážejí částice ze Slunce.', 'Polární záři jde často vidět v severním Norsku.', [18.9, 69.6, 5], null],
  ['Permafrost', '🧊', 'Půda, která je trvale zmrzlá – i v létě rozmrzne jen její horní kousek.', 'Permafrost je na velké části Sibiře a Aljašky.', [130, 65, 3], null],
  ['Hlavní město', '🏛️', 'Město, kde sídlí vláda a parlament státu. Často je to i největší město.', 'Hlavní město Česka je Praha.', [14.42, 50.09, 9], null],
  ['Enkláva', '🧩', 'Území, které je ze všech stran obklopené jiným státem.', 'Vatikán leží uprostřed Říma a San Marino uprostřed Itálie.', [12.45, 41.9, 12], null],
  // Zkratky a organizace (G093) – co znamenají OSN, EU nebo NATO, jednoduše pro děti.
  ['OSN', '🇺🇳', 'Organizace spojených národů. Patří do ní skoro všechny státy světa – 193. Snaží se, aby byl na světě mír a lidé měli jídlo, školy a lékaře.', 'Hlavní sídlo OSN je v New Yorku u řeky East River.', [-73.968, 40.749, 15], null],
  ['EU', '🇪🇺', 'Evropská unie – spolek 27 evropských států. Obchodují spolu bez cel, mnohé z nich mají společné peníze a společně rozhodují o spoustě věcí. Česko je členem od roku 2004.', 'Hodně úřadů Evropské unie sídlí v Bruselu v Belgii.', [4.383, 50.839, 13], null],
  ['NATO', '🛡️', 'Severoatlantická aliance – spolek států Evropy a Severní Ameriky. Slíbily si, že se budou navzájem bránit, kdyby na některý z nich někdo zaútočil. Česko je členem od roku 1999.', 'Sídlo aliance je v Bruselu v Belgii.', [4.425, 50.879, 13], null],
  ['UNESCO', '🏛️', 'Organizace OSN pro výchovu, vědu a kulturu. Vede seznam světového dědictví – nejcennějších památek a přírodních míst světa.', 'V Česku je na seznamu třeba historické centrum Prahy nebo Českého Krumlova.', [14.315, 48.811, 14], null],
  ['Schengen', '🛂', 'Schengenský prostor – státy, mezi kterými se cestuje bez kontroly pasů na hranicích. Jméno má podle vesničky Schengen v Lucembursku, kde se na tom státy v roce 1985 dohodly.', 'Z Česka do Německa nebo Rakouska se jezdí bez zastavení na hranici.', [6.37, 49.47, 12], null],
  ['Červený kříž', '⛑️', 'Organizace, která pomáhá lidem v nouzi – při válkách, povodních nebo zemětřeseních. Založil ji Švýcar Henri Dunant.', 'Mezinárodní výbor Červeného kříže sídlí v Ženevě ve Švýcarsku.', [6.137, 46.227, 14], null],
];

// Jednoduché obrázky (SVG) – jedna kresba na pojem.
const KRESBY = {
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
        const hraj = () => import('./kvizy3.js?v=f025cdd9').then((m) => m.hrajSadu('🎯 Kvíz pojmů', otazkyPojmu(), { znovu: hraj }));
        d.close();
        hraj();
      },
    }, '🎯 Kvíz pojmů')), seznam));
  vykresli();
  if (!d.open) d.showModal();
  ctiSam('Slovníček zeměpisných pojmů.', { zpozdeni: 300 });
}
