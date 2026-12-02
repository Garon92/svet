// Slovníček zeměpisných pojmů s obrázky: rovník, obratník, delta, fjord… Ke každému pojmu krátké vysvětlení,
// malý obrázek (kreslený v SVG) a tlačítko „Ukaž na glóbu“, které přiletí k příkladu.
import { h } from './dom.js?v=8be48d96';
import { ctiSam, tlacitkoCti } from './hlas.js?v=8be48d96';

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
        const hraj = () => import('./kvizy3.js?v=8be48d96').then((m) => m.hrajSadu('🎯 Kvíz pojmů', otazkyPojmu(), { znovu: hraj }));
        d.close();
        hraj();
      },
    }, '🎯 Kvíz pojmů')), seznam));
  vykresli();
  if (!d.open) d.showModal();
  ctiSam('Slovníček zeměpisných pojmů.', { zpozdeni: 300 });
}
