// Tematické body na glóbu s kartou: pověsti a báje, vynálezy, ohrožená zvířata, hudební nástroje (se zvukem)
// a výlety po Česku (jeskyně a rozhledny). Každá sada je vrstva ikonek; klepnutím se otevře karta s příběhem,
// fotkou z Wikipedie (když je internet) a u nástrojů s nahrávkou z Wikimedia Commons.
import { h, ostrejsiNahled } from './dom.js?v=6f74fcf0';
import { titulek } from './titulky.js?v=6f74fcf0';
import { SADY2, textKvete } from './sady2.js?v=6f74fcf0';
import { STRASIDELNE, skryto } from './rodice-zaklad.js?v=6f74fcf0';
import { ctiSam, tlacitkoCti } from './hlas.js?v=6f74fcf0';

// [název, [délka, šířka], ikona, text, článek na české Wikipedii, navíc]
export const SADY = {
  povesti: {
    nazev: 'Pověsti a báje', ikona: '🐉', barva: '#b06bff', nadtitul: 'Pověst',
    body: [
      ['Rytíři v Blaníku', [14.866, 49.64], '🛡️', 'Uvnitř hory Blaník podle pověsti spí rytíři svatého Václava. Až bude české zemi nejhůř, vyjedou z hory a pomohou.', 'Blaník'],
      ['Praotec Čech na Řípu', [14.3, 50.386], '⛰️', 'Praotec Čech vystoupal se svým lidem na horu Říp, rozhlédl se po krásné zemi plné lesů, luk a řek a řekl: Tady zůstaneme.', 'Říp'],
      ['Kněžna Libuše', [14.418, 50.064], '👑', 'Kněžna Libuše z Vyšehradu věštila: „Vidím město veliké, jehož sláva hvězd se bude dotýkat.“ Tak prý vznikla Praha.', 'Libuše'],
      ['Golem', [14.4188, 50.0903], '🗿', 'Rabi Löw prý uhnětl z hlíny obra Golema a oživil ho šémem – lístkem s tajným slovem. Golem pomáhal, ale jednou se rozzuřil.', 'Golem'],
      ['Krakonoš', [15.74, 50.735], '🧙', 'Vládce hor Krakonoš hlídá Krkonoše. Hodným a pracovitým lidem pomáhá, zlé a lakomé trestá – a umí přivolat bouřku i mlhu.', 'Krakonoš'],
      ['Bruncvík a kouzelný meč', [14.4117, 50.0865], '🗡️', 'Rytíř Bruncvík měl kouzelný meč, který sám bojoval. Podle pověsti je zazděný v Karlově mostě – a když bude nejhůř, vyjde ven.', 'Bruncvík'],
      ['Mistr Hanuš a orloj', [14.4207, 50.087], '🕰️', 'Konšelé prý oslepili mistra Hanuše, aby už nikde nepostavil tak krásný orloj. Hanuš se pak dotkl stroje a orloj se zastavil.', 'Pražský orloj'],
      ['Bílá paní', [15.0028, 49.1444], '👻', 'Bílá paní Perchta z Rožmberka se prý zjevuje na zámcích. V bílých rukavicích věští radost, v černých smutek.', 'Bílá paní'],
      ['Přemysl Oráč', [13.9667, 50.6167], '🐂', 'Poslové kněžny Libuše našli Přemysla, jak ve Stadicích orá pole. Zapíchl otku do země, ta se zazelenala – a Přemysl se stal knížetem. Podle něj se jmenuje rod Přemyslovců.', 'Přemysl Oráč'],
      ['Bivoj a kanec', [14.4195, 50.0648], '🐗', 'Silák Bivoj přinesl na Vyšehrad na zádech živého divokého kance, který řádil v lesích. Za odměnu dostal za ženu Libušinu sestru Kazi.', 'Bivoj'],
      ['Dívčí válka', [14.3205, 50.0984], '⚔️', 'V údolí Divoká Šárka se podle pověsti odehrála dívčí válka. Bojovnice Šárka se dala přivázat ke stromu a nalákala tak rytíře Ctirada do léčky.', 'Dívčí válka'],
      ['Kůň Šemík', [14.0367, 49.8525], '🐎', 'Kůň Šemík skočil se svým pánem Horymírem z vyšehradských hradeb do Vltavy a doběhl až domů do Neumětel. Tam padl – jeho hrob prý je u vsi dodnes.', 'Horymír'],
      ['Dalibor a housle', [14.405, 50.0924], '🎻', 'Rytíř Dalibor byl vězněn ve věži Daliborce na Pražském hradě. Podle pověsti se tam naučil hrát na housle tak krásně, že ho lidé chodili poslouchat – odtud „Nouze naučila Dalibora housti“.', 'Dalibor z Kozojed'],
      ['Faustův dům', [14.419, 50.0733], '😈', 'V domě na Karlově náměstí v Praze prý bydlel doktor Faust, který se upsal ďáblu. Ďábel ho nakonec odnesl dírou ve stropě, kterou prý nikdo nedokázal zazdít.', 'Faustův dům'],
      ['Mnich a stříbro', [15.2682, 49.9484], '⛏️', 'Mnich Antonín si prý zdřímnul na kopci, kde se pak začalo těžit stříbro, a místo si označil svou kápí – kutnou. Proto se město jmenuje Kutná Hora.', 'Kutná Hora'],
      ['Švanda dudák', [13.9024, 49.2615], '🎵', 'Strakonický dudák Švanda hrál tak krásně, že si ho čerti odvedli hrát do pekla. Nakonec se mu podařilo vrátit domů. Strakonice jsou městem dud dodnes.', 'Švanda dudák'],
      ['Čertova stěna', [14.2711, 48.6289], '😈', 'Čert chtěl u Vyššího Brodu přehradit Vltavu balvany a zatopit klášter. Než dílo dokončil, zakokrhal kohout a čert musel utéct – kamenné moře v údolí zůstalo.', 'Čertova stěna-Luč'],
      ['Kozina a Lomikar', [12.8658, 49.4416], '🪓', 'Chodský vůdce Jan Sladký Kozina před popravou vyzval pána Lomikara: „Do roka a do dne budeme spolu stát před soudem Božím!“ A Lomikar prý opravdu do roka zemřel.', 'Jan Kozina'],
      ['Brněnský drak', [16.6086, 49.1931], '🐊', 'Na Staré radnici v Brně visí drak. Podle pověsti požíral dobytek, dokud mu chytrý řezník nepodstrčil kůži nacpanou vápnem. Drak se pak napil vody a pukl. Ve skutečnosti je to vycpaný krokodýl.', 'Brněnský drak'],
      ['Brněnské kolo', [16.609, 49.1929], '🛞', 'Kolář Jiří Birek se vsadil, že za jediný den porazí strom, udělá z něj kolo a dokutálí ho z Lednice až do Brna. Dokázal to – kolo visí na Staré radnici dodnes.', 'Brněnské kolo'],
      ['Poledne v jedenáct', [16.6077, 49.1912], '🔔', 'Když Švédové obléhali Brno, jejich vojevůdce slíbil odtáhnout, pokud město do poledne nedobude. Brňané rozezvonili zvony už v jedenáct – a Švédové odtáhli. Na Petrově proto zvoní poledne v jedenáct dodnes.', 'Katedrála svatého Petra a Pavla'],
      ['Lochneska', [-4.45, 57.3], '🦕', 'V jezeře Loch Ness ve Skotsku prý žije obluda Nessie. Hledali ji ponorkami i sonarem – zatím marně.', 'Lochnesská příšera'],
      ['Král Artuš', [-4.751, 50.668], '⚔️', 'Na hradě Tintagel se podle pověsti narodil král Artuš. Jako jediný dokázal vytáhnout kouzelný meč z kamene.', 'Král Artuš'],
      ['Robin Hood', [-1.07, 53.205], '🏹', 'V Sherwoodském lese žil zbojník Robin Hood se svou družinou. Bohatým bral a chudým dával.', 'Robin Hood'],
      ['Vilém Tell', [8.644, 46.881], '🍎', 'Vilém Tell musel kuší sestřelit jablko z hlavy vlastního syna – a trefil se. Pak pomohl Švýcarům k svobodě.', 'Vilém Tell'],
      ['Krysař z Hamelnu', [9.357, 52.104], '🐀', 'Krysař vyvedl kouzelnou píšťalou z Hamelnu všechny krysy. Když mu měšťané nezaplatili, odvedl píšťalou i děti.', 'Krysař z Hamelnu'],
      ['Drákula', [25.367, 45.515], '🧛', 'Hrad Bran v Rumunsku se proslavil jako hrad upíra Drákuly z knihy. Skutečný kníže Vlad tu ale skoro nežil.', 'Hrad Bran'],
      ['Olymp – hora bohů', [22.35, 40.085], '⚡', 'Na hoře Olymp sídlili podle starých Řeků bohové. Vládl jim Zeus, který metal blesky.', 'Olymp'],
      ['Théseus a Mínotauros', [25.163, 35.298], '🐂', 'V labyrintu na Krétě žil Mínotauros – napůl člověk, napůl býk. Hrdina Théseus ho přemohl a z bludiště ho vyvedla Ariadnina nit.', 'Mínotauros'],
      ['Trojský kůň', [26.239, 39.957], '🐴', 'Řekové dobyli Tróju lstí: postavili obřího dřevěného koně a schovali se v něm. Trójané si ho sami vtáhli do města.', 'Trojský kůň'],
      ['Íkaros', [26.1, 37.6], '🪶', 'Íkaros vzlétl na křídlech z peří a vosku. Přiblížil se ale moc ke Slunci, vosk roztál a spadl do moře u ostrova Ikaria.', 'Íkaros'],
      ['Odysseova cesta', [20.67, 38.37], '⛵', 'Odysseus se z Tróje vracel domů na Ithaku deset let. Potkal obra kyklopa, čarodějku Kirké i zpívající Sirény.', 'Odysseus'],
      ['El Dorado', [-73.777, 4.978], '🪙', 'Náčelník kmene Muisků se prý pokryl zlatým prachem a skočil do jezera Guatavita. Tak vznikla pověst o zlaté zemi El Dorado.', 'Eldorádo'],
      ['Sopky – princezna a válečník', [-98.62, 19.02], '🌋', 'Aztécká pověst: princezna Iztaccíhuatl usnula navždy a válečník Popocatépetl u ní drží stráž s hořící pochodní – proto ta sopka kouří.', 'Popocatépetl'],
      ['Uluru', [131.036, -25.345], '🪨', 'Pro původní obyvatele Austrálie je skála Uluru posvátná. Podle jejich vyprávění ji vytvořily bytosti z „doby snění“.', 'Uluru'],
      ['Yetti – sněžný muž', [86.9, 28], '❄️', 'V Himálaji prý žije sněžný muž Yetti. Lidé našli ve sněhu velké stopy, ale Yettiho ještě nikdo nevyfotil.', 'Yetti'],
    ],
  },
  vynalezy: {
    nazev: 'Vynálezy', ikona: '💡', barva: '#ffd54a', nadtitul: 'Vynález',
    body: [
      ['Kolo', [46.1, 30.96], '☸️', 'Asi před 5 500 lety v Mezopotámii (dnešní Irák). Nejdřív se kolo točilo na hrnčířském kruhu, pak se dalo pod vozy.', 'Kolo', 'asi 3500 př. n. l.'],
      ['Písmo', [45.64, 31.32], '✍️', 'Sumerové ve městě Uruk ryli značky do hliněných tabulek – klínové písmo je jedno z nejstarších na světě.', 'Klínové písmo', 'asi 3200 př. n. l.'],
      ['Papír', [112.45, 34.62], '📜', 'Číňan Cchaj Lun vyrobil papír z kůry, hadrů a starých rybářských sítí. Do Evropy se papír dostal až o tisíc let později.', 'Papír', 'asi 105 n. l.'],
      ['Porcelán', [117.2, 29.3], '🏺', 'Číňané uměli vypálit tenký a průsvitný porcelán. Město Ťing-te-čen je jeho hlavním městem dodnes.', 'Porcelán', 'asi 600 n. l.'],
      ['Nula', [78.17, 26.22], '0️⃣', 'Indičtí počtáři začali používat nulu jako číslici. Bez ní by nešlo psát velká čísla tak, jak to umíme dnes.', 'Nula', 'asi 500 n. l.'],
      ['Kompas', [114.3, 34.8], '🧭', 'Číňané zjistili, že magnetická jehla ukazuje k severu. Kompas pak pomohl námořníkům objevovat svět.', 'Kompas', 'asi 1050'],
      ['Knihtisk', [8.27, 50], '📖', 'Johannes Gutenberg v Mohuči tiskl knihy pomocí pohyblivých písmen. Knihy už se nemusely opisovat ručně.', 'Knihtisk', 'asi 1450'],
      ['Dalekohled', [3.61, 51.5], '🔭', 'Brusič brýlí Hans Lippershey z nizozemského Middelburgu sestavil první dalekohled. Brzy ho na oblohu namířil Galileo.', 'Dalekohled', '1608'],
      ['Hromosvod', [16.05, 48.88], '⚡', 'Farář Prokop Diviš z Přímětic u Znojma postavil „povětrnostní stroj“ – jeden z prvních hromosvodů na světě.', 'Prokop Diviš', '1754'],
      ['Očkování', [-2.457, 51.69], '💉', 'Lékař Edward Jenner v Anglii objevil, jak chránit lidi před neštovicemi očkováním. Dnes očkování chrání před mnoha nemocemi.', 'Očkování', '1796'],
      ['Lodní šroub', [13.77, 45.65], '🚢', 'Josef Ressel, rodák z Chrudimi, vymyslel lodní šroub. Pohání lodě dodnes.', 'Josef Ressel', '1827'],
      ['Fotografie', [4.85, 46.72], '📷', 'Francouz Nicéphore Niépce pořídil první fotografii, která vydržela – výhled z okna. Expozice trvala celé hodiny.', 'Fotografie', '1826'],
      ['Kostkový cukr', [15.43, 49.08], '🧊', 'V Dačicích vymyslel Jakub Kryštof Rad kostky cukru – prý proto, že se jeho žena řízla při sekání homole cukru.', 'Kostkový cukr', '1843'],
      ['Dynamit', [18.07, 59.33], '🧨', 'Švéd Alfred Nobel vynalezl dynamit. Z peněz za něj pak založil Nobelovy ceny.', 'Dynamit', '1867'],
      ['Telefon', [-71.06, 42.36], '☎️', 'Alexander Graham Bell v Bostonu poprvé přenesl hlas drátem: „Pane Watsone, pojďte sem, potřebuji vás.“', 'Telefon', '1876'],
      ['Žárovka', [-74.33, 40.56], '💡', 'Thomas Edison v Menlo Parku vyrobil žárovku, která svítila dlouho a dala se levně vyrábět.', 'Žárovka', '1879'],
      ['Automobil', [8.47, 49.49], '🚗', 'Karl Benz v Mannheimu sestrojil první prakticky použitelný automobil s benzinovým motorem – tříkolku.', 'Automobil', '1886'],
      ['Rádio', [11.34, 44.49], '📻', 'Ital Guglielmo Marconi poslal zprávu vzduchem bez drátů. Za pár let už se rádiem dorozumívaly lodě na moři.', 'Rádio', '1895'],
      ['Kino', [4.87, 45.75], '🎬', 'Bratři Lumièrové z Lyonu promítli první film lidem v kavárně. Prý se báli vlaku, který jel přímo na ně.', 'Kinematograf', '1895'],
      ['Letadlo', [-75.67, 36.02], '✈️', 'Bratři Wrightové u Kitty Hawk poprvé vzlétli s letadlem s motorem. První let trval 12 sekund.', 'Bratři Wrightové', '1903'],
      ['Slovo robot', [14.43, 50.075], '🤖', 'Slovo robot vymyslel Josef Čapek pro hru svého bratra Karla Čapka R.U.R. Dnes ho zná celý svět.', 'Robot', '1920'],
      ['Penicilin', [-0.17, 51.52], '💊', 'Alexander Fleming v Londýně objevil, že plíseň zabíjí bakterie. Penicilin pak zachránil miliony lidí.', 'Penicilin', '1928'],
      ['Kontaktní čočky', [14.39, 50.1], '👁️', 'Otto Wichterle vynalezl měkké kontaktní čočky – stroj na jejich výrobu si sestavil doma v kuchyni ze stavebnice Merkur.', 'Kontaktní čočka', '1961'],
      ['Kyvadlové hodiny', [4.3, 52.08], '🕰️', 'Holanďan Christiaan Huygens sestrojil hodiny s kyvadlem. Skoro 300 let pak byly nejpřesnějšími hodinami na světě.', 'Kyvadlové hodiny', '1656'],
      ['Ponorka', [-0.12, 51.505], '🛥️', 'Nizozemský vynálezce Cornelis Drebbel postavil v Londýně první ponorku, která opravdu plula pod vodou – po řece Temži.', 'Ponorka', '1620'],
      ['Horkovzdušný balon', [4.67, 45.24], '🎈', 'Bratři Montgolfierové z francouzského Annonay vyrobili balon plněný horkým vzduchem. V roce 1783 s ním poprvé vzlétli do vzduchu lidé.', 'Bratři Montgolfierové', '1783'],
      ['Elektrická baterie', [9.085, 45.81], '🔋', 'Alessandro Volta z italského Coma složil první baterii, která dávala proud pořád – sloupek z kovových destiček. Po něm se jmenuje jednotka volt.', 'Voltův sloup', '1799'],
      ['Běhadlo – předchůdce kola', [8.5, 49.44], '🚲', 'Karl Drais z Mannheimu sestrojil dvoukolové běhadlo bez šlapek – odráželo se nohama. Je to předchůdce dnešního jízdního kola.', 'Karl Drais', '1817'],
      ['Rentgen', [9.93, 49.79], '🩻', 'Wilhelm Conrad Röntgen v německém Würzburgu objevil paprsky, které projdou tělem – lékaři tak vidí kosti. Dostal za to první Nobelovu cenu za fyziku.', 'Rentgenové záření', '1895'],
      ['Kaplanova turbína', [16.6, 49.2], '🌀', 'Profesor Viktor Kaplan v Brně vymyslel vodní turbínu s natáčecími lopatkami. Vyrábí elektřinu v elektrárnách na řekách po celém světě.', 'Kaplanova turbína', '1913'],
      ['Polarografie', [14.424, 50.067], '🧪', 'Chemik Jaroslav Heyrovský v Praze vymyslel polarografii – způsob, jak zjistit, co je v roztoku. Dostal za ni Nobelovu cenu (1959).', 'Polarografie', '1922'],
      ['Televize', [-0.131, 51.514], '📺', 'Skot John Logie Baird v Londýně poprvé ukázal lidem televizi – pohyblivý obrázek přenesený na dálku.', 'John Logie Baird', '1926'],
      ['LEGO kostky', [9.115, 55.73], '🧱', 'V dánském Billundu se od roku 1949 vyrábějí stavebnicové kostky, které do sebe zapadají – LEGO.', 'Lego', '1949'],
      ['Internet', [-118.445, 34.069], '🖧', 'Na univerzitě v Los Angeles poslali přes síť ARPANET první zprávu na jiný počítač. Z této sítě se později stal internet.', 'ARPANET', '1969'],
      ['Mobilní telefon', [-73.985, 40.755], '📱', 'Martin Cooper z firmy Motorola zavolal na ulici v New Yorku z prvního telefonu do ruky – vážil přes kilo.', 'Mobilní telefon', '1973'],
      ['Web (www)', [6.05, 46.23], '🌐', 'Tim Berners-Lee ve výzkumném centru CERN u Ženevy vymyslel web – stránky propojené odkazy, jako je tahle.', 'World Wide Web', '1989'],
    ],
  },
  ohrozena: {
    nazev: 'Ohrožená zvířata', ikona: '🐼', barva: '#ff7a45', nadtitul: 'Ohrožené zvíře',
    body: [
      ['Tygr ussurijský', [134, 45], '🐅', 'Největší kočka světa žije v lesích ruského Dálného východu. Zbývá jich asi 750. Ohrožují je pytláci a kácení lesů.', 'Tygr ussurijský', 'ohrožený'],
      ['Panda velká', [103, 30.8], '🐼', 'Žije v bambusových lesích v Číně. Díky přísné ochraně jich zase přibývá – už není „ohrožená“, jen „zranitelná“.', 'Panda velká', 'zranitelná – díky ochraně přibývá'],
      ['Gorila horská', [29.5, -1.45], '🦍', 'Žije v horských pralesích Afriky. Je jich asi tisíc a díky strážcům parků jich pomalu přibývá.', 'Gorila východní', 'ohrožená'],
      ['Nosorožec dvourohý', [17, -20], '🦏', 'Pytláci ho zabíjejí kvůli rohu, o kterém se nesmyslně věří, že léčí. Strážci proto nosorožce hlídají dnem i nocí.', 'Nosorožec dvourohý', 'kriticky ohrožený'],
      ['Levhart sněžný', [90, 34], '🐆', 'Žije vysoko v horách Asie a kvůli skvrnité srsti ho skoro není vidět. Pytláci ho loví pro kožešinu.', 'Irbis horský', 'zranitelný'],
      ['Orangutan', [114, 1], '🦧', 'Žije jen na ostrovech Borneo a Sumatra. Jeho prales se kácí kvůli plantážím palmy olejné.', 'Orangutan bornejský', 'kriticky ohrožený'],
      ['Slon africký', [24, -19], '🐘', 'Největší suchozemské zvíře. Pytláci ho loví kvůli klům ze slonoviny – proto je prodej slonoviny zakázaný.', 'Slon africký', 'ohrožený'],
      ['Sviňucha kalifornská', [-114.7, 31], '🐬', 'Nejmenší kytovec světa. Zbývá jich jen asi deset – zamotávají se do rybářských sítí.', 'Sviňucha kalifornská', 'kriticky ohrožená'],
      ['Lední medvěd', [-95, 74], '🐻‍❄️', 'Loví tuleně z mořského ledu. Jak se Země otepluje, ledu ubývá a medvědi mají méně potravy.', 'Lední medvěd', 'zranitelný'],
      ['Koala', [151, -29], '🐨', 'Jí jen listy blahovičníků. Ohrožují ho požáry, sucho a kácení lesů.', 'Koala', 'zranitelný'],
      ['Axolotl', [-99.1, 19.26], '🦎', 'Mlok, který se usmívá a umí si nechat dorůst ztracenou nohu. Ve volné přírodě žije už jen v kanálech u Mexika.', 'Axolotl mexický', 'kriticky ohrožený'],
      ['Kakapo', [168, -46.9], '🦜', 'Nelétavý noční papoušek z Nového Zélandu. Je jich jen asi 250 a každý má své jméno.', 'Kakapo soví', 'kriticky ohrožený'],
      ['Tasmánský čert', [146.5, -42], '😈', 'Hlasitý dravec z Tasmánie. Ohrožuje ho nakažlivá nemoc, proto vědci chovají zdravé čerty v bezpečí.', 'Ďábel medvědovitý', 'ohrožený'],
      ['Želva kožatka', [-40, 10], '🐢', 'Největší želva světa plave přes celé oceány. Často spolkne plastový sáček, protože vypadá jako medúza.', 'Kožatka velká', 'zranitelná'],
      ['Okapi', [28.5, 1.5], '🦓', 'Vypadá jako zebra, ale je to příbuzný žirafy. Žije v pralesích Konga.', 'Okapi', 'ohrožené'],
      ['Luskoun', [104, 15], '🦔', 'Má šupiny jako šiška a při nebezpečí se stočí do klubíčka. Je to nejvíc pašovaný savec světa.', 'Luskouni', 'kriticky ohrožený'],
      ['Korály', [146.5, -17.5], '🪸', 'Korálové útesy jsou domovem čtvrtiny mořských živočichů. V příliš teplé vodě korály blednou a odumírají.', 'Velký bariérový útes', 'ohrožené oteplováním'],
      ['Rys ostrovid', [13.5, 49], '🐈', 'Největší kočkovitá šelma Česka žije hlavně na Šumavě. Ohrožují ho pytláci a auta na silnicích.', 'Rys ostrovid', 'v Česku ohrožený'],
      ['Sysel obecný', [13.77, 50.4], '🐿️', 'Kdysi žil na každé louce, dnes v Česku jen na pár místech – třeba na letištích, kde se tráva pravidelně seká.', 'Sysel obecný', 'v Česku kriticky ohrožený'],
      ['Perlorodka říční', [13.95, 48.95], '🦪', 'Mlž, který se dožívá přes sto let. Potřebuje úplně čistou vodu – v Česku žije už jen v pár potocích na jihu a západě Čech.', 'Perlorodka říční', 'v Česku kriticky ohrožená'],
    ],
    pomoc: 'Jak můžeš pomoct: netrhat a nelovit, šetřit vodou a energií, nevyhazovat plasty do přírody, nekupovat výrobky ze vzácných zvířat a podporovat zoo a ochránce, kteří zvířata chrání a vracejí do přírody.',
  },
  nastroje: {
    nazev: 'Hudební nástroje světa', ikona: '🎵', barva: '#5be37d', nadtitul: 'Hudební nástroj',
    body: [
      ['Didgeridoo', [134, -12.5], '🎺', 'Dlouhá dřevěná trouba původních obyvatel Austrálie. Hráč dýchá nosem a zároveň fouká pusou, takže tón nepřestane.', 'Didgeridoo', ['https://upload.wikimedia.org/wikipedia/commons/transcoded/c/c7/Didgeridoo_sound.ogg/Didgeridoo_sound.ogg.mp3', 'Didgeridoo sound.ogg']],
      ['Sitár', [83, 25.3], '🪕', 'Indický strunný nástroj s dlouhým krkem. Kromě strun, na které se hraje, má i struny, které samy zvoní s nimi.', 'Sitár', ['https://upload.wikimedia.org/wikipedia/commons/transcoded/1/14/Sitar_sample_yaman.ogg/Sitar_sample_yaman.ogg.mp3', 'Sitar sample yaman.ogg']],
      ['Djembe', [-8, 12.65], '🥁', 'Buben ze západní Afriky, na který se hraje dlaněmi. Umí hluboké basy i ostré pleskání.', 'Džembe', ['https://upload.wikimedia.org/wikipedia/commons/transcoded/f/f8/Djembe_accompaniment.ogg/Djembe_accompaniment.ogg.mp3', 'Djembe accompaniment.ogg']],
      ['Koto', [135.77, 35.01], '🎼', 'Japonská citera se 13 strunami. Hráč má na prstech nasazené trsátka.', 'Koto', ['https://upload.wikimedia.org/wikipedia/commons/transcoded/2/2e/Koto_performance.ogg/Koto_performance.ogg.mp3', 'Koto performance.ogg']],
      ['Er-chu', [120.3, 31.57], '🎻', 'Čínské housle jen se dvěma strunami – smyčec je provlečený mezi nimi. Tahle skladba se jmenuje Měsíc v zrcadle pramene.', 'Er-chu', ['https://upload.wikimedia.org/wikipedia/commons/transcoded/f/ff/%E4%BA%8C%E6%B3%89%E6%98%A0%E6%9C%88.ogg/%E4%BA%8C%E6%B3%89%E6%98%A0%E6%9C%88.ogg.mp3', '二泉映月.ogg']],
      ['Kalimba', [31.05, -17.83], '🎶', 'Africký „palcový klavír“: kovové jazýčky na dřevěné destičce se rozezní palci.', 'Mbira', ['https://upload.wikimedia.org/wikipedia/commons/transcoded/e/e7/Kalimba_Sample.ogg/Kalimba_Sample.ogg.mp3', 'Kalimba Sample.ogg']],
      ['Alpský roh', [8.23, 46.8], '📯', 'Švýcarská dřevěná trouba dlouhá i přes 3 metry. Pastýři se s ní kdysi dorozumívali přes údolí.', 'Alpský roh', ['https://upload.wikimedia.org/wikipedia/commons/transcoded/2/2a/Alphorn-Fa.ogg/Alphorn-Fa.ogg.mp3', 'Alphorn-Fa.ogg']],
      ['Ukulele', [-157.86, 21.31], '🎸', 'Malá kytara se čtyřmi strunami z Havaje. Jméno prý znamená „skákající blecha“.', 'Ukulele', ['https://upload.wikimedia.org/wikipedia/commons/transcoded/c/c3/Ukulele_playing.ogg/Ukulele_playing.ogg.mp3', 'Ukulele playing.ogg']],
      ['Kastaněty', [-5.98, 37.39], '💃', 'Dvě dřevěné mušličky, které klapou v ruce tanečníků flamenca ve Španělsku.', 'Kastaněty', ['https://upload.wikimedia.org/wikipedia/commons/transcoded/3/3d/Casta%C3%B1uelas.ogg/Casta%C3%B1uelas.ogg.mp3', 'Castañuelas.ogg']],
      ['Gamelan', [110.36, -7.8], '🔔', 'Indonéský orchestr gongů, zvonkoher a bubnů. Hraje se na něj při slavnostech a stínovém divadle.', 'Gamelan', ['https://upload.wikimedia.org/wikipedia/commons/transcoded/6/68/Gamelan_angka_1_Kraton_Ngayogyakarta.ogg/Gamelan_angka_1_Kraton_Ngayogyakarta.ogg.mp3', 'Gamelan angka 1 Kraton Ngayogyakarta.ogg']],
      ['Charango', [-65.26, -19.04], '🪕', 'Malá kytara z And (Bolívie a Peru) s deseti strunami. Dřív se dělala z krunýře pásovce.', 'Charango', ['https://upload.wikimedia.org/wikipedia/commons/transcoded/e/e2/Charango_-_cuerdas_al_aire.ogg/Charango_-_cuerdas_al_aire.ogg.mp3', 'Charango - cuerdas al aire.ogg']],
      ['Buzuki', [23.73, 37.98], '🪕', 'Řecký strunný nástroj s kulatým bříškem a dlouhým krkem – zní vesele a jasně.', 'Buzuki', ['https://upload.wikimedia.org/wikipedia/commons/transcoded/e/e5/The_Mountain_Road_-_Medium_-_Bouzouki.ogg/The_Mountain_Road_-_Medium_-_Bouzouki.ogg.mp3', 'The Mountain Road - Medium - Bouzouki.ogg']],
      ['Duduk', [44.51, 40.18], '🎷', 'Arménský dechový nástroj z meruňkového dřeva – hraje se na široký plátek jako u hoboje. Má smutný, sametový zvuk.', 'Duduk', ['https://upload.wikimedia.org/wikipedia/commons/transcoded/7/7c/Sound_of_Armenian_Duduk.ogg/Sound_of_Armenian_Duduk.ogg.mp3', 'Sound of Armenian Duduk.ogg']],
      ['Bandoneon', [-58.38, -34.6], '🪗', 'Hranatá tahací harmonika, bez které si Argentinci neumějí představit tango.', 'Bandoneon', ['https://upload.wikimedia.org/wikipedia/commons/transcoded/a/ab/Bandone%C3%B3n.ogg/Bandone%C3%B3n.ogg.mp3', 'Bandoneón.ogg']],
      ['Berimbau', [-38.5, -12.97], '🏹', 'Brazilský luk se strunou a tykví. Jeho rytmus řídí capoeiru – boj, který vypadá jako tanec.', 'Berimbau', ['https://upload.wikimedia.org/wikipedia/commons/transcoded/f/fa/Toque-de-angola.ogg/Toque-de-angola.ogg.mp3', 'Toque-de-angola.ogg']],
      ['Akordeon', [16.37, 48.2], '🪗', 'Tahací harmoniku si dal patentovat Cyrill Demian ve Vídni v roce 1829. Hraje se na ni po celém světě.', 'Akordeon', ['https://upload.wikimedia.org/wikipedia/commons/transcoded/9/91/Accordion_registers.ogg/Accordion_registers.ogg.mp3', 'Accordion registers.ogg']],
    ],
  },
  vylety: {
    nazev: 'Jeskyně a rozhledny Česka', ikona: '🔦', barva: '#4fb3ff', nadtitul: 'Výlet po Česku',
    body: [
      ['Punkevní jeskyně a Macocha', [16.7247, 49.3725], '🛶', 'Krápníkové jeskyně v Moravském krasu, kterými se část cesty pluje na lodičkách po podzemní říčce Punkvě. Končí na dně propasti Macocha, hluboké 138 metrů.', 'Punkevní jeskyně'],
      ['Kateřinská jeskyně', [16.7124, 49.3602], '🦇', 'Má obří Hlavní dóm, kde se konají i koncerty – zvuk tu krásně zní. Krápníkům se tu říká Čarodějnice nebo Bambusový lesík.', 'Kateřinská jeskyně'],
      ['Sloupsko-šošůvské jeskyně', [16.739, 49.413], '🔦', 'Velké chodby a propasti v Moravském krasu. Našly se tu kosti jeskynních medvědů.', 'Sloupsko-šošůvské jeskyně'],
      ['Koněpruské jeskyně', [14.0677, 49.9152], '🪙', 'Nejdelší jeskyně v Čechách. Ve středověku tu tajně pracovali penězokazci – vyráběli falešné mince.', 'Koněpruské jeskyně'],
      ['Chýnovská jeskyně', [14.857, 49.411], '🧭', 'Nejstarší zpřístupněná jeskyně v Čechách – návštěvníci sem chodí od roku 1868. Stěny má pestře žíhané.', 'Chýnovská jeskyně'],
      ['Mladečské jeskyně', [17.016, 49.707], '🦴', 'Našly se tu kosti lidí z doby před více než 30 tisíci lety – jedny z nejstarších v Evropě.', 'Mladečské jeskyně'],
      ['Javoříčské jeskyně', [16.885, 49.651], '💧', 'Bohatá krápníková výzdoba – krápníky rostou o milimetr za mnoho let.', 'Javoříčské jeskyně'],
      ['Zbrašovské aragonitové jeskyně', [17.79, 49.528], '🫧', 'Teplé jeskyně (14 °C) s aragonitovými „ježky“ a jezírky, nad kterými se drží oxid uhličitý.', 'Zbrašovské aragonitové jeskyně'],
      ['Bozkovské dolomitové jeskyně', [15.347, 50.665], '🌊', 'Mají největší podzemní jezero v Česku s průzračnou modrou vodou.', 'Bozkovské dolomitové jeskyně'],
      ['Jeskyně Na Špičáku', [17.256, 50.304], '📜', 'Jedna z nejstarších známých jeskyní v Česku – na stěnách jsou nápisy návštěvníků z 16. století.', 'Jeskyně Na Špičáku'],
      ['Petřínská rozhledna', [14.3951, 50.0835], '🗼', 'Malá „Eiffelovka“ v Praze z roku 1891. Vede na ni 299 schodů a za jasného dne je vidět až na Sněžku.', 'Petřínská rozhledna'],
      ['Ještěd', [14.985, 50.733], '📡', 'Hotel a vysílač ve tvaru rakety na vrcholu hory nad Libercem – jedna z nejznámějších staveb Česka.', 'Ještěd'],
      ['Kleť', [14.284, 48.865], '🏰', 'Nejstarší kamenná rozhledna v Česku (1825). Je odsud vidět celá jižní Šumava a za jasna i Alpy.', 'Kleť'],
      ['Děčínský Sněžník', [14.093, 50.79], '🌲', 'Kamenná rozhledna na stolové hoře nad Labem. Výhled do Saska i na České středohoří.', 'Děčínský Sněžník'],
      ['Milešovka', [13.931, 50.555], '🌬️', 'Největrnější hora Česka – na věži je meteorologická stanice, která měří počasí přes sto let.', 'Milešovka'],
      ['Praděd', [17.231, 50.083], '🗻', 'Nejvyšší hora Moravy (1 491 m) s vysílačem a vyhlídkou. Pověst říká, že tu vládne duch hor Praděd.', 'Praděd'],
      ['Adršpašsko-teplické skály', [16.115, 50.6114], '🪨', 'Největší skalní město v Česku – mezi pískovcovými věžemi vede cesta i k jezírku, po kterém se jezdí na lodičce.', 'Adršpašsko-teplické skály'],
      ['Prachovské skály', [15.2842, 50.4683], '🧗', 'Skalní město v Českém ráji s úzkými průrvami a vyhlídkami. Šplhají tu horolezci.', 'Prachovské skály'],
      ['Hruboskalsko', [15.1837, 50.5516], '🏰', 'Skalní město pod zámkem Hrubá Skála – z vyhlídek je vidět zřícenina Trosky.', 'Hruboskalsko'],
      ['Tiské stěny', [14.0289, 50.7878], '🪨', 'Bludiště pískovcových skal a úzkých uliček. Natáčely se tu i filmy, třeba Letopisy Narnie.', 'Tiské stěny'],
      ['Broumovské stěny', [16.3086, 50.5328], '🌲', 'Dlouhý skalnatý hřbet s vyhlídkami a roklemi, třeba Kovářovou roklí.', 'Broumovské stěny'],
      ['Drábské světničky', [15.0319, 50.5319], '🏚️', 'Zbytky skalního hradu – místnosti tu ve středověku vytesali přímo do pískovce.', 'Drábské světničky'],
      ['Pravčická brána', [14.2817, 50.8844], '🌉', 'Největší pískovcová skalní brána v Evropě – je široká přes 26 metrů.', 'Pravčická brána'],
    ],
  },
};

function ikona(emoji, barva, tloustka = 3) {
  const s = 64;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d');
  // Kroužek podle prostředí (tloušťka 5: zvířata Česka, rostliny) je o kousek menší a má tmavý obrys – světlé barvy
  // prostředí jsou vidět i na světlé mapě (K255).
  const r = s / 2 - (tloustka > 3 ? 4.5 : 3);
  g.beginPath();
  g.arc(s / 2, s / 2, r, 0, Math.PI * 2);
  g.fillStyle = 'rgba(255,255,255,0.93)';
  g.fill();
  g.lineWidth = tloustka;
  g.strokeStyle = barva;
  g.stroke();
  if (tloustka > 3) {
    g.beginPath();
    g.arc(s / 2, s / 2, r + tloustka / 2 + 0.75, 0, Math.PI * 2);
    g.lineWidth = 1.5;
    g.strokeStyle = 'rgba(0,0,0,0.6)';
    g.stroke();
  }
  g.font = `${s * 0.54}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(emoji, s / 2, s / 2 + s * 0.04);
  return g.getImageData(0, 0, s, s);
}

// Předškolák (K261): ikonky o třetinu větší – malý prst se do nich lépe trefí; přepnutí režimu je zvětší hned.
const velikostIkon = () => {
  const k = document.body?.classList.contains('predskolak') ? 1.35 : 1;
  return ['interpolate', ['linear'], ['zoom'], 1, 0.55 * k, 5, 0.85 * k];
};
const NA_MAPE = new Set();
document.addEventListener('globus-rezim', (e) => {
  if (!('predskolak' in (e.detail || {}))) return;
  for (const v of NA_MAPE) if (v.map.getLayer(v.id)) v.map.setLayoutProperty(v.id, 'icon-size', velikostIkon());
});

class BodyVrstva {
  /** api: { map, sada, prvniPopisek, otevriInfo, hlavicka, fakt, souhrn(wiki), zobrazStav } */
  constructor(api) {
    this.api = api;
    this.map = api.map;
    this.sada = api.sada;
    this.d = SADY[api.sada] || SADY2[api.sada];
    this.id = `body-${api.sada}`;
  }

  pridej() {
    if (this.map.getSource(this.id)) return;
    const strasidelne = this.sada === 'povesti' && skryto('strasidelne');
    const features = this.d.body.map((b, i) => {
      if (strasidelne && STRASIDELNE.some((n) => b[0].includes(n))) return null;
      const obr = `${this.id}-${i}`;
      // Rostliny světa (K020): barva kroužku podle prostředí, kde rostlina roste – jako u zvířat.
      const prostredi = this.api.prostredi?.[this.d.prostredi?.[b[0]]];
      if (!this.map.hasImage(obr)) this.map.addImage(obr, prostredi ? ikona(b[2], prostredi[0], 5) : ikona(b[2], this.d.barva), { pixelRatio: 2 });
      return { type: 'Feature', properties: { i, n: b[0], obr }, geometry: { type: 'Point', coordinates: b[1] } };
    }).filter(Boolean);
    this.map.addSource(this.id, { type: 'geojson', data: { type: 'FeatureCollection', features } });
    this.map.addLayer({
      id: this.id, type: 'symbol', source: this.id,
      layout: {
        'icon-image': ['get', 'obr'], 'icon-size': velikostIkon(), 'icon-allow-overlap': true,
        'text-field': ['step', ['zoom'], '', 3.2, ['get', 'n']], 'text-font': ['Noto Sans Bold'], 'text-size': 11.5, 'text-offset': [0, 1.5], 'text-anchor': 'top', 'text-optional': true,
      },
      paint: { 'text-color': '#ffffff', 'text-halo-color': 'rgba(0,0,0,0.85)', 'text-halo-width': 1.4 },
    }, this.map.getLayer(this.api.prvniPopisek) ? this.api.prvniPopisek : undefined);
    NA_MAPE.add(this);
  }

  nastav(zap) {
    if (!zap) {
      if (this.map.getLayer(this.id)) this.map.setLayoutProperty(this.id, 'visibility', 'none');
      this.audio?.pause();
      return;
    }
    this.pridej();
    this.map.setLayoutProperty(this.id, 'visibility', 'visible');
  }

  // Rostliny: prostředí, kde rostou (K020), a kdy kvetou (K021) – řádky pod „Údaje“ v kartě.
  radkyRostliny(nazev) {
    const prostredi = this.api.prostredi?.[this.d.prostredi?.[nazev]];
    return [
      prostredi ? this.api.fakt('Prostředí', h('span', { class: 'zvire-prostredi' },
        h('span', { class: 'krajina-barva', style: `background:${prostredi[0]}` }), ` ${prostredi[1]}`)) : null,
      this.d.kvete && nazev in this.d.kvete ? this.api.fakt('🌸 Kdy kvete', textKvete(this.d.kvete[nazev])) : null,
    ].filter(Boolean);
  }

  // Rozhledny (K150): kolikátá nejvyšší je (výška je v údajích „… · 42 m“). Přehrady a rybníky (K151): rozloha jako
  // fotbalová hřiště (hřiště 105 × 68 m), zaokrouhleno na dvě platné číslice.
  radkyPoradi(nazev) {
    const out = [];
    if (this.sada === 'rozhledny') {
      const vyska = (b) => { const m = /(\d+(?:,\d+)?)\s*m$/.exec(b[5] || ''); return m ? parseFloat(m[1].replace(',', '.')) : 0; };
      const serazene = this.d.body.filter((b) => vyska(b) > 0).sort((a, b) => vyska(b) - vyska(a));
      const i = serazene.findIndex((b) => b[0] === nazev);
      if (i >= 0) {
        out.push(this.api.fakt('📏 Pořadí', i === 0 ? 'nejvyšší rozhledna na mapě!'
          : `${i + 1}. nejvyšší rozhledna na mapě – nejvyšší je ${serazene[0][0]} (${String(vyska(serazene[0])).replace('.', ',')} m)`));
      }
    }
    const km2 = this.d.plocha?.[nazev];
    if (km2) {
      const hrist = km2 * 1e6 / (105 * 68);
      const rad = 10 ** Math.max(0, Math.floor(Math.log10(hrist)) - 1);
      const plocha = km2 < 10 ? String(Math.round(km2 * 10) / 10).replace('.', ',') : String(Math.round(km2));
      out.push(this.api.fakt('⚽ Rozloha', `asi ${plocha} km² – jako ${(Math.round(hrist / rad) * rad).toLocaleString('cs-CZ')} fotbalových hřišť`));
    }
    return out;
  }

  // Karta bodu po klepnutí.
  karta(i) {
    const b = this.d.body[i];
    if (!b) return;
    const [nazev, bod, emoji, text, wiki, navic, navic2] = b;
    const foto = h('img', { class: 'info-foto', alt: nazev, hidden: true, onerror: (e) => { e.target.hidden = true; } });
    if (wiki && navigator.onLine) {
      this.api.souhrn?.(wiki).then((sh) => {
        const src = ostrejsiNahled(sh) || sh?.originalimage?.source;
        if (!src) return;
        foto.src = src;
        foto.alt = `Fotka: ${sh?.title || nazev}`;
        foto.hidden = false;
      }).catch(() => {});
    }
    const popis = h('p', { class: 'popis-mista' }, text, ' ', tlacitkoCti(() => popis, 'Přečíst'));
    const obsah = [popis];
    // Slova ze slovníčku z textu karty (K184) – endemit, gejzír, maják, orloj…
    if (this.api.pojmy) obsah.push(this.api.pojmy(text));
    // Zvířata Česka (K147): velikost, váha a co jí – jako v kartě zvířete světa (doplní app.js).
    const navicKarty = this.api.doplnKartu?.(this.sada, nazev, emoji);
    if (navicKarty) obsah.push(navicKarty);
    if (this.sada === 'vynalezy' && navic) obsah.unshift(h('dl', { class: 'fakta' }, this.api.fakt('Kdy', navic)));
    // Sady s druhým údajem (sopky: kdy soptily) ho ukážou pod „Údaje“.
    if (SADY2[this.sada] && navic) {
      obsah.unshift(h('dl', { class: 'fakta' }, this.api.fakt('Údaje', navic), ...(navic2 && this.d.druhyUdaj ? [this.api.fakt(this.d.druhyUdaj, navic2)] : []),
        ...this.radkyRostliny(nazev), ...this.radkyPoradi(nazev)));
    }
    // Koruna Země (K025): štítky ostatních nejvyšších hor světadílů – klepnutím se glóbus přesune k další.
    if (this.sada === 'koruna' && this.api.ukazBod) {
      obsah.push(h('div', { class: 'sousede koruna-dalsi' }, h('p', {}, '👑 Další nejvyšší hory světadílů:'),
        h('div', { class: 'stitky' }, ...this.d.body.map((x, j) => [x, j]).filter(([, j]) => j !== i).map(([x, j]) => h('button', {
          type: 'button', class: 'stitek', 'data-hora': String(j), onclick: () => this.api.ukazBod(this.sada, j),
        }, `🏔️ ${x[0]}`, h('small', {}, ` ${String(x[5] || '').split(' · ')[0]}`))))));
    }
    if (this.sada === 'ohrozena' && navic) {
      obsah.unshift(h('dl', { class: 'fakta' }, this.api.fakt('Jak na tom je', navic)));
      obsah.push(h('p', { class: 'poznamka' }, `💚 ${this.d.pomoc}`));
    }
    if (this.sada === 'nastroje' && navic) {
      const [mp3, soubor] = navic;
      const prehrat = h('button', { type: 'button', class: 'tlacitko-hlavni' }, '▶ Poslechnout');
      prehrat.addEventListener('click', () => {
        if (!this.audio) this.audio = new Audio();
        if (this.audio.dataset?.mp3 === mp3 && !this.audio.paused) {
          this.audio.pause();
          prehrat.textContent = '▶ Poslechnout';
          return;
        }
        this.audio.src = mp3;
        this.audio.dataset.mp3 = mp3;
        this.audio.onended = () => { prehrat.textContent = '▶ Poslechnout znovu'; };
        this.audio.onerror = () => { prehrat.textContent = navigator.onLine ? '🔇 Nahrávka teď nejde' : '📴 Potřebuje internet'; };
        this.audio.play().then(() => { prehrat.textContent = '⏸ Zastavit'; titulek(`🎵 Hraje ${nazev.toLowerCase()} (${b[3].split('.')[0].toLowerCase()})`, this.audio); }).catch(() => {});
      });
      obsah.push(h('div', { class: 'info-tlacitka' }, prehrat),
        h('p', { class: 'poznamka' }, 'Nahrávka: ', h('a', { href: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(soubor)}`, target: '_blank', rel: 'noopener' }, 'Wikimedia Commons'), ' (volná licence).'));
    }
    if (this.api.kviz) {
      obsah.push(h('div', { class: 'info-tlacitka' },
        h('button', { type: 'button', class: 'tlacitko-sekundarni vrstva-kviz', onclick: () => this.api.kviz() }, '🎯 Kvíz z této vrstvy')));
    }
    this.api.onKarta?.(this.sada, i, nazev); // prohlédnuté body (odznak Botanik)
    this.api.otevriInfo(this.api.hlavicka(this.d.nadtitulBodu?.[b[0]] || this.d.nadtitul, `${emoji} ${nazev}`, nazev), foto, ...obsah);
    ctiSam(null, { prvek: popis, uvod: nazev, zpozdeni: 500 });
    return bod;
  }
}

export function vytvor(api) {
  return new BodyVrstva(api);
}
