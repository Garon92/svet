// Svátky ve světě: co se kde slaví dnes a co se chystá. Pevná data, data spočítaná z kalendáře
// (Velikonoce, advent, Den díkůvzdání…) a tabulky pro svátky podle měsíčního kalendáře.
// Tabulky (čínský Nový rok, Hólí, Íd al-fitr, Díválí, Chanuka) je potřeba jednou za čas prodloužit.
import { h } from './dom.js?v=6e337122';

const MESICE = ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince'];
const ROK_ZVIRETE = { 2026: 'koně', 2027: 'kozy', 2028: 'opice', 2029: 'kohouta', 2030: 'psa' };

// Velikonoční neděle (gregoriánský kalendář, „anonymní“ algoritmus).
export function velikonoce(rok) {
  const a = rok % 19;
  const b = Math.floor(rok / 100);
  const c = rok % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const hh = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - hh - k) % 7;
  const m = Math.floor((a + 11 * hh + 22 * l) / 451);
  const x = hh + l - 7 * m + 114;
  return new Date(rok, Math.floor(x / 31) - 1, (x % 31) + 1);
}
const posun = (d, dni) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + dni);
// n-tý den v týdnu (0 = neděle) v měsíci 1–12.
const nty = (rok, mesic, den, n) => new Date(rok, mesic - 1, 1 + ((den - new Date(rok, mesic - 1, 1).getDay() + 7) % 7) + 7 * (n - 1));
function posledni(rok, mesic, den) {
  const konec = new Date(rok, mesic, 0);
  return new Date(rok, mesic - 1, konec.getDate() - ((konec.getDay() - den + 7) % 7));
}
// 1. adventní neděle = čtvrtá neděle před Vánoci.
const advent = (rok) => new Date(rok, 11, 25 - (new Date(rok, 11, 25).getDay() || 7) - 21);
// Švédský Midsommar: pátek mezi 19. a 25. červnem.
const midsommar = (rok) => new Date(rok, 5, 19 + ((5 - new Date(rok, 5, 19).getDay() + 7) % 7));

// kdy: 'MM-DD', funkce (rok) → Date, nebo tabulka { rok: 'MM-DD' }. staty: kde svátek ukázat v kartě státu.
export const SVATKY = [
  { id: 'novy-rok', n: 'Nový rok', kdy: '01-01', ikona: '🎆', kde: 'celý svět', wiki: 'Nový rok',
    co: 'Začíná nový rok. Jako první ho vítají na ostrovech Kiribati v Tichém oceánu, jako poslední na Americké Samoi.' },
  { id: 'tri-kralove', n: 'Tři králové', kdy: '01-06', ikona: '👑', kde: 'Česko a další křesťanské země', staty: ['CZE'], wiki: 'Tři králové',
    co: 'Koledníci převlečení za krále Kašpara, Melichara a Baltazara chodí dům od domu, zpívají a na dveře píšou křídou K + M + B.' },
  { id: 'cinsky-novy-rok', n: (rok) => `Čínský Nový rok${ROK_ZVIRETE[rok] ? ` – rok ${ROK_ZVIRETE[rok]}` : ''}`, ikona: '🐉',
    kdy: { 2026: '02-17', 2027: '02-06', 2028: '01-26', 2029: '02-13', 2030: '02-03' },
    kde: 'Čína a další země východní Asie', staty: ['CHN', 'TWN', 'SGP'], wiki: 'Čínský Nový rok',
    co: 'Svátek jara podle měsíčního kalendáře: průvody s draky a lvy, červené lampiony, ohňostroje a velká rodinná hostina. Ve Vietnamu mu říkají Tết, v Koreji Seollal.' },
  { id: 'australie', n: 'Den Austrálie', kdy: '01-26', ikona: '🦘', kde: 'Austrálie', staty: ['AUS'], wiki: 'Den Austrálie',
    co: 'Státní svátek Austrálie: 26. ledna 1788 založili britští osadníci první osadu v zátoce Sydney Cove – vyrostlo z ní Sydney. Slaví se grilováním na pláži a ohňostroji – v lednu je tam léto. Pro původní obyvatele, Aboridžince, je to ale smutný den: připomínají si, že přišli o svou zemi.' },
  { id: 'waitangi', n: 'Den Waitangi', kdy: '02-06', ikona: '🥝', kde: 'Nový Zéland', staty: ['NZL'], wiki: 'Smlouva z Waitangi',
    co: 'Státní svátek Nového Zélandu: 6. února 1840 podepsali náčelníci Maorů a Britové smlouvu z Waitangi.' },
  { id: 'valentyn', n: 'Svatý Valentýn', kdy: '02-14', ikona: '💌', kde: 'mnoho zemí', wiki: 'Valentýn',
    co: 'Den zamilovaných – lidé si posílají přáníčka se srdíčky a dávají si květiny.' },
  { id: 'masopust', n: 'Masopust a karneval', kdy: (rok) => posun(velikonoce(rok), -47), ikona: '🎭', kde: 'Česko, Brazílie a další',
    staty: ['CZE', 'BRA'], wiki: 'Masopust',
    co: 'Poslední veselý den před postní dobou. U nás chodí vesnicemi masopustní průvody masek, v brazilském Riu de Janeiro tančí na obřím karnevalu samba.' },
  { id: 'hinamacuri', n: 'Hinamacuri – svátek panenek', kdy: '03-03', ikona: '🎎', kde: 'Japonsko', staty: ['JPN'], wiki: 'Hinamacuri',
    co: 'Rodiny s dívkami vystavují na schůdky panenky císaře, císařovny a jejich dvora a přejí dcerám zdraví a štěstí.' },
  { id: 'holi', n: 'Hólí – svátek barev', kdy: { 2026: '03-04', 2027: '03-22', 2028: '03-11', 2029: '03-01' }, ikona: '🎨', kde: 'Indie a Nepál', staty: ['IND'], wiki: 'Hólí',
    co: 'Svátek barev a příchodu jara: lidé po sobě házejí barevný prášek a stříkají obarvenou vodu – a nikdo se nezlobí.' },
  { id: 'patrik', n: 'Den svatého Patrika', kdy: '03-17', ikona: '☘️', kde: 'Irsko a Irové po celém světě', staty: ['IRL'], wiki: 'Den svatého Patrika',
    co: 'Irský národní svátek: průvody, hudba a všude zelená barva a trojlístky. V americkém Chicagu barví na zeleno i řeku.' },
  { id: 'id-al-fitr', n: 'Íd al-fitr – konec ramadánu', kdy: { 2026: '03-20', 2027: '03-09', 2028: '02-26', 2029: '02-14', 2030: '02-05' }, pribl: true, ikona: '🌙',
    kde: 'muslimové po celém světě', wiki: 'Svátek přerušení půstu',
    co: 'Svátek po postním měsíci ramadánu: rodiny se navštěvují, oblékají si nové šaty, dávají si dárky a jedí sladkosti. Přesný den záleží na tom, kdy lidé uvidí na nebi tenký srpek Měsíce.' },
  { id: 'apríl', n: 'Apríl', kdy: '04-01', ikona: '🤡', kde: 'mnoho zemí', wiki: 'Apríl',
    co: 'Den vtípků a žertíků. Ve Francii a v Itálii si děti lepí na záda papírové rybičky.' },
  { id: 'den-ucitelu', n: 'Den učitelů', kdy: '03-28', ikona: '🍎', kde: 'Česko', staty: ['CZE'], wiki: 'Den učitelů',
    co: 'V tento den se v roce 1592 narodil Jan Amos Komenský, „učitel národů“. Děti dávají učitelům kytičku nebo přání.' },
  { id: 'velikonoce', n: 'Velikonoce', kdy: velikonoce, ikona: '🐣', kde: 'křesťanské země', wiki: 'Velikonoce',
    co: 'Největší křesťanský svátek a zároveň vítání jara: barví se vajíčka, peče se mazanec a beránek. Pravoslavní křesťané slaví Velikonoce často o něco později.' },
  { id: 'pomlazka', n: 'Velikonoční pondělí', kdy: (rok) => posun(velikonoce(rok), 1), ikona: '🥚', kde: 'Česko a Slovensko', staty: ['CZE', 'SVK'],
    wiki: 'Velikonoční pondělí', co: 'Kluci chodí s pomlázkou a koledují, holky jim za to dávají malovaná vajíčka.' },
  { id: 'songkran', n: 'Songkran – thajský Nový rok', kdy: '04-13', trva: 3, ikona: '💦', kde: 'Thajsko', staty: ['THA'], wiki: 'Songkran',
    co: 'Tři dny se lidé na ulicích polévají vodou z kbelíků a vodních pistolí – v dubnu je tam velké horko, takže to všem udělá dobře.' },
  { id: 'koningsdag', n: 'Den krále', kdy: (rok) => { const d = new Date(rok, 3, 27); return d.getDay() === 0 ? new Date(rok, 3, 26) : d; },
    ikona: '🧡', kde: 'Nizozemsko', staty: ['NLD'], wiki: 'Koningsdag',
    co: 'Narozeniny nizozemského krále: celá země se obleče do oranžové a po ulicích jsou bleší trhy a slavnosti. Když 27. dubna vyjde na neděli, slaví se o den dřív.' },
  { id: 'den-zeme', n: 'Den Země', kdy: '04-22', ikona: '🌍', kde: 'celý svět', wiki: 'Den Země',
    co: 'Den, kdy myslíme na naši planetu: sázejí se stromy a uklízí se odpadky v přírodě.' },
  { id: 'carodejnice', n: 'Pálení čarodějnic', kdy: '04-30', ikona: '🧹', kde: 'Česko', staty: ['CZE'], wiki: 'Pálení čarodějnic',
    co: 'Večer se zapalují ohně a pálí se slaměné čarodějnice. Děti chodí převlečené za čarodějnice a opékají buřty.' },
  { id: 'prvni-maj', n: 'Svátek práce a 1. máj', kdy: '05-01', ikona: '🌸', kde: 'Česko a mnoho dalších zemí', staty: ['CZE'], wiki: 'Svátek práce',
    co: 'Svátek práce se slaví v mnoha zemích světa. V Česku je 1. máj zároveň „lásky čas“ – zamilovaní se líbají pod rozkvetlou třešní.' },
  { id: 'kodomo', n: 'Den dětí v Japonsku', kdy: '05-05', ikona: '🎏', kde: 'Japonsko', staty: ['JPN'], wiki: 'Kodomo no hi',
    co: 'Nad domy vlají barevné látkové ryby – kapři koinobori. Přejí dětem, aby byly silné a statečné jako kapr, který plave proti proudu.' },
  { id: 'den-matek', n: 'Den matek', kdy: (rok) => nty(rok, 5, 0, 2), ikona: '💐', kde: 'Česko, USA a mnoho dalších zemí', staty: ['CZE', 'USA'],
    wiki: 'Den matek', co: 'Děti dávají mamince květiny, přáníčka a vlastnoručně vyrobené dárky.' },
  { id: 'den-vitezstvi', n: 'Den vítězství', kdy: '05-08', ikona: '🕊️', kde: 'Česko', staty: ['CZE'], wiki: 'Den vítězství',
    co: 'Státní svátek: 8. května 1945 skončila v Evropě druhá světová válka. Připomínáme si ty, kdo bojovali za svobodu.' },
  { id: 'norsko', n: 'Den ústavy Norska', kdy: '05-17', ikona: '🎺', kde: 'Norsko', staty: ['NOR'], wiki: 'Den ústavy (Norsko)',
    co: 'Norský národní svátek patří hlavně dětem: v každém městě jdou dětské průvody s vlajkami a kapelami a sní se spousta zmrzliny.' },
  { id: 'afrika', n: 'Den Afriky', kdy: '05-25', ikona: '🥁', kde: 'Afrika', wiki: 'Den Afriky',
    co: 'Oslava afrických zemí, jejich kultury a spolupráce. Připomíná rok 1963, kdy se africké státy spojily do společné organizace.' },
  { id: 'den-deti', n: 'Mezinárodní den dětí', kdy: '06-01', ikona: '🎈', kde: 'Česko a mnoho dalších zemí', staty: ['CZE'], wiki: 'Mezinárodní den dětí',
    co: 'Svátek všech dětí – hry, soutěže, výlety a dobroty.' },
  { id: 'den-oceanu', n: 'Světový den oceánů', kdy: '06-08', ikona: '🐳', kde: 'celý svět', wiki: 'Světový den oceánů',
    co: 'Oceány pokrývají skoro tři čtvrtiny Země a žije v nich spousta zvířat. Tento den připomíná, že je potřeba je chránit – třeba před plasty.' },
  { id: 'midsommar', n: 'Midsommar – slavnost slunovratu', kdy: midsommar, ikona: '🌼', kde: 'Švédsko', staty: ['SWE'], wiki: 'Svatojánská noc',
    co: 'Oslava nejdelších dnů roku, kdy na severu skoro nezapadá slunce: tančí se kolem vysoké tyče ozdobené květinami a nosí se věnečky z kytek.' },
  { id: 'inti-raymi', n: 'Inti Raymi – slavnost Slunce', kdy: '06-24', ikona: '🌞', kde: 'Peru', staty: ['PER'], wiki: 'Inti Raymi',
    co: 'V Cuzku, starém hlavním městě Inků, se slaví velká slavnost na počest boha Slunce – s kroji, hudbou a tanci jako za dob Inků.' },
  { id: 'kanada', n: 'Den Kanady', kdy: '07-01', ikona: '🍁', kde: 'Kanada', staty: ['CAN'], wiki: 'Den Kanady',
    co: 'Narozeniny Kanady: ohňostroje, průvody a všude červené javorové listy.' },
  { id: 'usa', n: 'Den nezávislosti USA', kdy: '07-04', ikona: '🎆', kde: 'USA', staty: ['USA'], wiki: 'Den nezávislosti (Spojené státy americké)',
    co: 'Narozeniny Spojených států – 4. července 1776 vyhlásily nezávislost. Slaví se ohňostroji, průvody a pikniky.' },
  { id: 'cyril-metodej', n: 'Cyril a Metoděj', kdy: '07-05', ikona: '📜', kde: 'Česko a Slovensko', staty: ['CZE', 'SVK'], wiki: 'Den slovanských věrozvěstů Cyrila a Metoděje',
    co: 'Státní svátek: v roce 863 přišli na Velkou Moravu bratři Cyril a Metoděj. Přinesli písmo hlaholici a bohoslužby ve slovanském jazyce.' },
  { id: 'jan-hus', n: 'Den upálení mistra Jana Husa', kdy: '07-06', ikona: '🔥', kde: 'Česko', staty: ['CZE'], wiki: 'Den upálení mistra Jana Husa',
    co: 'Státní svátek: 6. července 1415 byl v Kostnici upálen kazatel Jan Hus, protože nechtěl odvolat, co učil. Večer se na jeho památku pálí ohně.' },
  { id: 'bastila', n: 'Den Bastily', kdy: '07-14', ikona: '🗼', kde: 'Francie', staty: ['FRA'], wiki: 'Dobytí Bastily',
    co: 'Francouzský národní svátek: velká přehlídka v Paříži na třídě Champs-Élysées a večer ohňostroj u Eiffelovy věže.' },
  { id: 'indie', n: 'Den nezávislosti Indie', kdy: '08-15', ikona: '🪁', kde: 'Indie', staty: ['IND'], wiki: 'Indie',
    co: 'V roce 1947 se Indie stala samostatnou a přestala patřit Británii. Lidé vyvěšují vlajky a pouštějí na nebe pestrobarevné draky.' },
  { id: 'snp', n: 'Výročí Slovenského národního povstání', kdy: '08-29', ikona: '🎖️', kde: 'Slovensko', staty: ['SVK'], wiki: 'Slovenské národní povstání',
    co: 'Státní svátek Slovenska: 29. srpna 1944 se Slováci postavili proti nacistům a jejich spojencům.' },
  { id: 'svycarsko', n: 'Švýcarský národní den', kdy: '08-01', ikona: '🏔️', kde: 'Švýcarsko', staty: ['CHE'],
    co: 'Na kopcích hoří velké ohně, děti chodí s lampiony a večer se pouštějí ohňostroje.' },
  { id: 'tomatina', n: 'La Tomatina – rajčatová bitva', kdy: (rok) => posledni(rok, 8, 3), ikona: '🍅', kde: 'Buñol ve Španělsku', staty: ['ESP'],
    co: 'V městečku Buñol po sobě lidé hodinu házejí zralá rajčata – je to největší rajčatová bitva na světě. Potom se ulice umyjí hadicemi.' },
  { id: 'vaclav', n: 'Den české státnosti – svatý Václav', kdy: '09-28', ikona: '👑', kde: 'Česko', staty: ['CZE'], wiki: 'Den české státnosti',
    co: 'Státní svátek na památku svatého Václava, českého knížete a patrona země. Jeho socha na koni stojí na Václavském náměstí v Praze.' },
  { id: 'den-zvirat', n: 'Světový den zvířat', kdy: '10-04', ikona: '🐾', kde: 'celý svět', wiki: 'František z Assisi',
    co: 'Den, kdy myslíme na zvířata a jejich ochranu. Slaví se na svátek svatého Františka z Assisi, který prý kázal i ptákům.' },
  { id: 'nemecko', n: 'Den německé jednoty', kdy: '10-03', ikona: '🧱', kde: 'Německo', staty: ['DEU'], wiki: 'Znovusjednocení Německa',
    co: 'Státní svátek Německa: 3. října 1990 se znovu spojilo západní a východní Německo, které byly po válce rozdělené – i Berlín rozdělovala zeď.' },
  { id: 'mexiko', n: 'Den nezávislosti Mexika', kdy: '09-16', ikona: '🔔', kde: 'Mexiko', staty: ['MEX'], wiki: 'Mexická válka za nezávislost',
    co: 'V noci na 16. září 1810 rozezvonil kněz Miguel Hidalgo zvon a vyzval Mexičany k boji za nezávislost. Na náměstích se to každý rok večer 15. září opakuje.' },
  { id: 'turecko', n: 'Den republiky', kdy: '10-29', ikona: '🌙', kde: 'Turecko', staty: ['TUR'], wiki: 'Den republiky (Turecko)',
    co: 'Státní svátek Turecka: v roce 1923 vyhlásil Mustafa Kemal Atatürk republiku. Večer se pouštějí ohňostroje.' },
  { id: 'vznik-csr', n: 'Den vzniku Československa', kdy: '10-28', ikona: '🦁', kde: 'Česko', staty: ['CZE'], wiki: 'Den vzniku samostatného československého státu',
    co: 'Státní svátek: 28. října 1918 vzniklo samostatné Československo – společný stát Čechů a Slováků.' },
  { id: 'halloween', n: 'Halloween', kdy: '10-31', ikona: '🎃', kde: 'USA, Irsko, Británie a další', staty: ['USA', 'IRL', 'GBR', 'CAN'], wiki: 'Halloween',
    co: 'Děti v kostýmech strašidel chodí od domu k domu a volají „Trick or treat!“ – dej mi sladkost, nebo ti něco provedu. Svítí se vydlabanými dýněmi.' },
  { id: 'diwali', n: 'Díválí – svátek světel', kdy: { 2026: '11-08', 2027: '10-29', 2028: '10-17', 2029: '11-05', 2030: '10-26' }, ikona: '🪔', kde: 'Indie a hinduisté po celém světě',
    staty: ['IND'], wiki: 'Díválí',
    co: 'V domech a ulicích svítí tisíce lampiček a svíček, kreslí se barevné obrazce rangoli, rodiny jedí sladkosti a pouštějí ohňostroje.' },
  { id: 'den-mrtvych', n: 'Den mrtvých', kdy: '11-02', ikona: '🏵️', kde: 'Mexiko', staty: ['MEX'], wiki: 'Den mrtvých',
    co: 'Rodiny vesele vzpomínají na své zemřelé blízké: zdobí oltáře oranžovými květy, svíčkami a cukrovými lebkami a vyprávějí si o nich příběhy.' },
  { id: 'dusicky', n: 'Dušičky', kdy: '11-02', ikona: '🕯️', kde: 'Česko', staty: ['CZE'], wiki: 'Dušičky',
    co: 'Lidé chodí na hřbitovy, zdobí hroby věnci a zapalují svíčky na památku zemřelých.' },
  { id: 'martin', n: 'Svatý Martin', kdy: '11-11', ikona: '🐴', kde: 'Česko, Německo a další', staty: ['CZE', 'DEU'], wiki: 'Martin z Tours',
    co: 'Říká se, že Martin přijíždí na bílém koni – tedy že přinese první sníh. Peče se martinská husa a v Německu chodí děti večer s lampiony.' },
  { id: '17-listopad', n: 'Den boje za svobodu a demokracii', kdy: '11-17', ikona: '🔑', kde: 'Česko', staty: ['CZE'],
    wiki: 'Den boje za svobodu a demokracii a Mezinárodní den studentstva',
    co: 'Státní svátek: v roce 1989 začala sametová revoluce a lidé si vybojovali svobodu. Na náměstích tehdy zvonili klíči.' },
  { id: 'diky', n: 'Den díkůvzdání', kdy: (rok) => nty(rok, 11, 4, 4), ikona: '🦃', kde: 'USA', staty: ['USA'], wiki: 'Den díkůvzdání',
    co: 'Rodiny se sejdou u velké večeře s pečeným krocanem a dýňovým koláčem a říkají si, za co jsou vděčné.' },
  { id: 'advent', n: '1. adventní neděle', kdy: advent, ikona: '🕯️', kde: 'Česko a další křesťanské země', staty: ['CZE'], wiki: 'Advent',
    co: 'Začíná advent – čtyři týdny čekání na Vánoce. Na adventním věnci se zapálí první ze čtyř svíček a od 1. prosince se otevírají okénka adventního kalendáře.' },
  { id: 'ondrej', n: 'Den svatého Ondřeje', kdy: '11-30', ikona: '🦄', kde: 'Skotsko (Spojené království)', staty: ['GBR'], wiki: 'Svatý Ondřej',
    co: 'Svátek patrona Skotska: hraje se na dudy, tančí se a jí se haggis. Národním zvířetem Skotska je – jednorožec!' },
  { id: 'barbora', n: 'Svatá Barbora', kdy: '12-04', ikona: '🌸', kde: 'Česko', staty: ['CZE'], wiki: 'Barbora z Nikomédie',
    co: 'Do vázy se dávají třešňové větvičky – barborky. Když do Štědrého dne rozkvetou, má to přinést štěstí.' },
  { id: 'chanuka', n: 'Chanuka – svátek světel', kdy: { 2026: '12-04', 2027: '12-24', 2028: '12-12', 2029: '12-01', 2030: '12-20' }, vecer: true, trva: 9, ikona: '🕎', kde: 'Izrael a Židé po celém světě',
    staty: ['ISR'], wiki: 'Chanuka',
    co: 'Osm večerů se na zvláštním svícnu zapaluje každý večer o jedno světélko víc. Jedí se smažené koblihy a bramboráky a děti si hrají s káčou.' },
  { id: 'mikulas', n: 'Mikuláš', kdy: '12-05', ikona: '😇', kde: 'Česko a Slovensko', staty: ['CZE', 'SVK'], wiki: 'Mikuláš (svátek)',
    co: 'Večer chodí Mikuláš s andělem a čertem. Hodné děti dostanou nadílku – a zlobivé prý uhlí nebo brambory.' },
  { id: 'sinterklaas', n: 'Sinterklaas', kdy: '12-05', ikona: '🎁', kde: 'Nizozemsko', staty: ['NLD'], wiki: 'Svatý Mikuláš',
    co: 'Nizozemský Mikuláš připlouvá už v listopadu na parníku a jezdí na bílém koni. Děti mu do bot dávají mrkev pro koně a večer 5. prosince přijdou dárky.' },
  { id: 'lucie', n: 'Svatá Lucie', kdy: '12-13', ikona: '✨', kde: 'Švédsko', staty: ['SWE'], wiki: 'Svatá Lucie',
    co: 'Dívky v bílých šatech s věncem svíček na hlavě zpívají v průvodech a přinášejí světlo do nejtmavší části roku. Peče se šafránové pečivo.' },
  { id: 'stedry-den', n: 'Štědrý den', kdy: '12-24', ikona: '🎄', kde: 'Česko a Slovensko', staty: ['CZE', 'SVK'], wiki: 'Štědrý den',
    co: 'U nás nosí dárky Ježíšek. K večeři bývá rybí polévka a kapr s bramborovým salátem, a když zazvoní zvoneček, pod stromečkem čekají dárky.' },
  { id: 'vanoce', n: 'Vánoce', kdy: '12-25', ikona: '🎅', kde: 'mnoho zemí', staty: ['USA', 'GBR', 'IRL', 'CAN', 'AUS'], wiki: 'Vánoce',
    co: 'V Británii, USA nebo Austrálii nosí dárky v noci Santa Claus a děti je ráno najdou pod stromečkem a v punčochách. V Austrálii je zrovna léto, takže se Vánoce často slaví na pláži.' },
  { id: 'silvestr', n: 'Silvestr', kdy: '12-31', ikona: '🥳', kde: 'celý svět', wiki: 'Silvestr',
    co: 'Poslední den roku: o půlnoci se odpočítává, pouštějí se ohňostroje a lidé si přejí šťastný nový rok.' },
  // Významné dny (G064): mezinárodní dny OSN a další, které děti zajímají – s článkem a fotkou z Wikipedie.
  { id: 'burns', n: 'Burnsova noc', kdy: '01-25', ikona: '🎻', kde: 'Skotsko', staty: ['GBR'], wiki: 'Robert Burns',
    co: 'Skotové slaví narozeniny básníka Roberta Burnse: recitují jeho básně, hrají na dudy a jedí haggis.' },
  { id: 'den-zen', n: 'Mezinárodní den žen', kdy: '03-08', ikona: '💐', kde: 'celý svět', wiki: 'Mezinárodní den žen',
    co: 'Den, kdy se oslavují ženy a jejich práva – dostávají květiny, třeba tulipány nebo karafiáty.' },
  { id: 'den-pi', n: 'Den čísla π', kdy: '03-14', ikona: '🥧', kde: 'celý svět', wiki: 'Pí (číslo)',
    co: 'Datum 3/14 připomíná číslo π = 3,14… – kolikrát je obvod kruhu delší než jeho průměr. Matematici ten den pečou koláče (anglicky pie).' },
  { id: 'den-lesu', n: 'Mezinárodní den lesů', kdy: '03-21', ikona: '🌳', kde: 'celý svět', wiki: 'Mezinárodní den lesů',
    co: 'Den, kdy se sázejí stromy a připomíná se, že lesy dávají kyslík, dřevo a domov zvířatům.' },
  { id: 'den-vody', n: 'Světový den vody', kdy: '03-22', ikona: '💧', kde: 'celý svět', wiki: 'Světový den vody',
    co: 'Připomíná, jak je čistá voda vzácná – na světě jsou místa, odkud pro ni lidé chodí kilometry daleko.' },
  { id: 'den-ptactva', n: 'Mezinárodní den ptactva', kdy: '04-01', ikona: '🐦', kde: 'celý svět', wiki: 'Mezinárodní den ptactva',
    co: 'Den ptáků – na jaře se vracejí z teplých krajin a staví hnízda. Lidé jim věší budky.' },
  { id: 'den-kosmonautiky', n: 'Den kosmonautiky', kdy: '04-12', ikona: '🚀', kde: 'celý svět', wiki: 'Jurij Gagarin',
    co: '12. dubna 1961 vzlétl Jurij Gagarin jako první člověk do vesmíru – Zemi obletěl za 108 minut.' },
  { id: 'den-knihy', n: 'Světový den knihy', kdy: '04-23', ikona: '📚', kde: 'celý svět', wiki: 'Světový den knihy a autorských práv',
    co: 'V Katalánsku si lidé na svatého Jiří dávají knihy a růže. Den připomíná i spisovatele Shakespeara a Cervantese – oba zemřeli v dubnu 1616.' },
  { id: 'den-evropy', n: 'Den Evropy', kdy: '05-09', ikona: '🇪🇺', kde: 'Evropská unie', wiki: 'Den Evropy',
    co: '9. května 1950 navrhl francouzský ministr Robert Schuman, aby evropské státy spolupracovaly – z toho nakonec vznikla Evropská unie.' },
  { id: 'den-vcel', n: 'Světový den včel', kdy: '05-20', ikona: '🐝', kde: 'celý svět', wiki: 'Světový den včel',
    co: 'Ten den se narodil slovinský včelař Anton Janša. Včely opylují květy mnoha rostlin – bez nich by bylo mnohem méně ovoce a nebyl by med.' },
  { id: 'den-prostredi', n: 'Světový den životního prostředí', kdy: '06-05', ikona: '🌍', kde: 'celý svět', wiki: 'Světový den životního prostředí',
    co: 'Den, kdy se lidé po celém světě starají o přírodu – uklízejí, sázejí stromy a třídí odpad.' },
  { id: 'den-otcu', n: 'Den otců', kdy: (rok) => { const d = new Date(rok, 5, 1); return new Date(rok, 5, 1 + ((7 - d.getDay()) % 7) + 14); }, ikona: '👨‍👧',
    kde: 'Česko a mnoho zemí', staty: ['CZE'], wiki: 'Den otců',
    co: 'Třetí červnovou neděli děti přejí tátům – třeba obrázkem nebo společným výletem.' },
  { id: 'den-emoji', n: 'Světový den emoji', kdy: '07-17', ikona: '😀', kde: 'celý svět', wiki: 'Emodži',
    co: 'Na obrázku kalendáře 📅 v telefonech bývá napsané 17. července – proto je to den emoji, obrázkových smajlíků.' },
  { id: 'den-mesice', n: 'Mezinárodní den Měsíce', kdy: '07-20', ikona: '🌕', kde: 'celý svět', wiki: 'Měsíc',
    co: '20. července 1969 přistáli na Měsíci první lidé – Neil Armstrong a Buzz Aldrin z lodi Apollo 11.' },
  { id: 'den-tygru', n: 'Mezinárodní den tygrů', kdy: '07-29', ikona: '🐯', kde: 'celý svět', wiki: 'Tygr',
    co: 'Divokých tygrů žije na světě už jen několik tisíc. Ten den se připomíná, jak je chránit.' },
  { id: 'den-slonu', n: 'Světový den slonů', kdy: '08-12', ikona: '🐘', kde: 'celý svět', wiki: 'Slon',
    co: 'Sloni jsou největší zvířata na souši. Pytláci je loví kvůli klům, proto potřebují ochranu.' },
  { id: 'den-miru', n: 'Mezinárodní den míru', kdy: '09-21', ikona: '🕊️', kde: 'celý svět', wiki: 'Mezinárodní den míru',
    co: 'Den, kdy mají celý den mlčet zbraně. V sídle OSN v New Yorku se rozezní Zvon míru.' },
  { id: 'hangul', n: 'Den korejského písma', kdy: '10-09', ikona: '🇰🇷', kde: 'Jižní Korea', staty: ['KOR'], wiki: 'Hangul',
    co: 'Korejci slaví své písmo hangul, které v 15. století nechal vymyslet král Sedžong. Základních písmen má jen 24.' },
  { id: 'guy-fawkes', n: 'Noc Guye Fawkese', kdy: '11-05', ikona: '🎆', kde: 'Spojené království', staty: ['GBR'], wiki: 'Noc Guye Fawkese',
    co: 'Britové pálí ohně a pouštějí ohňostroje na památku roku 1605, kdy se nepodařilo vyhodit do povětří parlament.' },
  { id: 'den-antarktidy', n: 'Den Antarktidy', kdy: '12-01', ikona: '🐧', kde: 'celý svět', wiki: 'Antarktida',
    co: '1. prosince 1959 podepsaly státy Smlouvu o Antarktidě – nejchladnější kontinent patří míru a vědě: nesmí se tu bojovat ani stavět vojenské základny.' },
  { id: 'den-hor', n: 'Mezinárodní den hor', kdy: '12-11', ikona: '🏔️', kde: 'celý svět', wiki: 'Mezinárodní den hor',
    co: 'Hory pokrývají asi čtvrtinu souše a pramení v nich mnoho velkých řek. Žije v nich i spousta vzácných zvířat.' },
];

export function datumSvatku(s, rok) {
  if (typeof s.kdy === 'function') return s.kdy(rok);
  const t = typeof s.kdy === 'string' ? s.kdy : s.kdy[rok];
  if (!t) return null;
  const [m, d] = t.split('-').map(Number);
  return new Date(rok, m - 1, d);
}
export const jmenoSvatku = (x) => (typeof x.s.n === 'function' ? x.s.n(x.datum.getFullYear()) : x.s.n);
const den0 = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

// Svátky od dneška na `dni` dní dopředu (i ty vícedenní, které právě probíhají), seřazené podle data.
export function svatkyOd(od = new Date(), dni = 45) {
  const out = [];
  for (const s of SVATKY) {
    for (const rok of [od.getFullYear() - 1, od.getFullYear(), od.getFullYear() + 1]) {
      const datum = datumSvatku(s, rok);
      if (!datum) continue;
      const za = Math.round((den0(datum) - den0(od)) / 864e5);
      if (za > dni || za + (s.trva || 1) - 1 < 0) continue;
      out.push({ s, datum, za, probiha: za < 0 });
    }
  }
  return out.sort((a, b) => a.za - b.za);
}
export const dnesniSvatky = (od = new Date()) => svatkyOd(od, 0).filter((x) => x.za === 0);
// Nejbližší svátek, který se slaví v daném státě (do roka).
export const svatekStatu = (id, od = new Date()) => svatkyOd(od, 366).find((x) => x.s.staty?.includes(id)) || null;

export function datumText(x) {
  const d = `${x.datum.getDate()}. ${MESICE[x.datum.getMonth()]}`;
  return `${x.s.pribl ? 'asi ' : ''}${d}${x.s.vecer ? ' večer' : ''}`;
}
export function kdyText(x) {
  if (x.probiha) return 'právě probíhá';
  if (x.za === 0) return x.s.vecer ? 'začíná dnes večer' : 'dnes';
  if (x.za === 1) return 'zítra';
  if (x.za === 2) return 'pozítří';
  return `za ${x.za} ${x.za <= 4 ? 'dny' : 'dní'}`;
}

// Jeden svátek v seznamu (dialog otázky dne, kalendář).
function polozka(x, onSvatek, { popis = true } = {}) {
  const ted = x.probiha || x.za === 0;
  // Klepnout jde kamkoli do řádku (malé dítě netrefí jen název).
  return h('li', { class: `svatek${ted ? ' ted' : ''}${onSvatek ? ' klikaci' : ''}`, onclick: onSvatek ? () => onSvatek(x) : null },
    h('span', { class: 'svatek-ikona', 'aria-hidden': 'true' }, x.s.ikona),
    h('div', {},
      h('p', { class: 'svatek-hlava' },
        onSvatek ? h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: (e) => { e.stopPropagation(); onSvatek(x); } }, jmenoSvatku(x)) : h('strong', {}, jmenoSvatku(x)),
        h('small', {}, ` · ${kdyText(x)}${x.za > 0 ? ` (${datumText(x)})` : ''} · ${x.s.kde}`)),
      popis ? h('p', { class: 'svatek-popis' }, x.s.co) : null));
}

// Seznam svátků do dialogu otázky dne: co se slaví dnes a co přijde brzy.
export function svatkyBlok({ onSvatek, onKalendar } = {}) {
  let seznam = svatkyOd(new Date(), 45).slice(0, 5);
  if (seznam.length < 3) seznam = svatkyOd(new Date(), 120).slice(0, 3);
  if (!seznam.length) return null;
  return h('section', { class: 'svatky' },
    h('h3', {}, '🎉 Svátky ve světě'),
    h('ul', { class: 'svatky-seznam' }, ...seznam.map((x) => polozka(x, onSvatek))),
    onKalendar ? h('p', { class: 'svatky-pata' }, h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: onKalendar }, '📅 Kalendář svátků na celý rok')) : null);
}

// Svátky do kalendáře v telefonu, iPadu nebo počítači (J087): soubor .ics na rok dopředu, celodenní události.
// Řádky delší než 75 bajtů se podle normy zalomí (pokračování začíná mezerou).
const slozRadek = (r) => {
  const enc = new TextEncoder();
  const out = [];
  let akt = '';
  let bajty = 0;
  for (const ch of r) {
    const n = enc.encode(ch).length;
    if (bajty + n > (out.length ? 74 : 75)) { out.push(akt); akt = ''; bajty = 0; }
    akt += ch;
    bajty += n;
  }
  out.push(akt);
  return out.join('\r\n ');
};
export function icsSvatku(od = new Date()) {
  const esc = (t) => String(t).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  const den = (d) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const ted = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const udalosti = svatkyOd(od, 364).filter((x) => !x.probiha).flatMap((x) => {
    const konec = new Date(x.datum);
    konec.setDate(konec.getDate() + (x.s.trva || 1));
    return ['BEGIN:VEVENT', `UID:${x.s.id}-${den(x.datum)}@globus-atlas-sveta`, `DTSTAMP:${ted}`, `DTSTART;VALUE=DATE:${den(x.datum)}`, `DTEND;VALUE=DATE:${den(konec)}`,
      `SUMMARY:${esc(`${x.s.ikona} ${jmenoSvatku(x)}`)}`, `DESCRIPTION:${esc(`${x.s.co} (${x.s.kde}${x.s.pribl ? ', datum je přibližné' : ''})`)}`, 'TRANSP:TRANSPARENT', 'END:VEVENT'];
  });
  return `${['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Globus atlas sveta//CS', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Svátky ve světě (Glóbus)', ...udalosti, 'END:VCALENDAR'].map(slozRadek).join('\r\n')}\r\n`;
}
export function stahniIcsSvatku() {
  const url = URL.createObjectURL(new Blob([icsSvatku()], { type: 'text/calendar;charset=utf-8' }));
  const odkaz = h('a', { href: url, download: 'svatky-ve-svete.ics' });
  document.body.append(odkaz);
  odkaz.click();
  odkaz.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

const MESICE_1P = ['Leden', 'Únor', 'Březen', 'Duben', 'Květen', 'Červen', 'Červenec', 'Srpen', 'Září', 'Říjen', 'Listopad', 'Prosinec'];
// Kalendář na dvanáct měsíců dopředu, po měsících (klepnutím na svátek se otevře jeho karta).
export function kalendarSvatku({ onSvatek } = {}) {
  const mesice = new Map();
  for (const x of svatkyOd(new Date(), 364)) {
    const d = x.probiha ? new Date() : x.datum;
    const k = `${d.getFullYear()}-${d.getMonth()}`;
    if (!mesice.has(k)) mesice.set(k, { nazev: `${MESICE_1P[d.getMonth()]} ${d.getFullYear()}`, polozky: [] });
    mesice.get(k).polozky.push(x);
  }
  return h('section', { class: 'svatky kalendar' },
    h('p', { class: 'svatky-pata' }, h('button', { type: 'button', class: 'tlacitko-sekundarni svatky-ics', onclick: stahniIcsSvatku }, '📅 Přidat svátky do kalendáře')),
    ...[...mesice.values()].map((m) => h('div', { class: 'kalendar-mesic' },
    h('h3', {}, m.nazev),
    h('ul', { class: 'svatky-seznam' }, ...m.polozky.map((x) => polozka(x, onSvatek, { popis: false }))))));
}
