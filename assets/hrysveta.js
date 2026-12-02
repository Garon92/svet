// Hry dětí ve světě (G069): tradiční hry z různých zemí s krátkými pravidly – a kde ta země leží na glóbu.
// A jak se slaví narozeniny (E066), tance (G067), tradiční oblečení (G068) a bydlení (G025) – vše ve stejném okně s kartami.
import { h } from './dom.js?v=c00c7b52';
import { tlacitkoCti } from './hlas.js?v=c00c7b52';

// [stát, název hry, ikona, pravidla krátce]
export const HRY_SVETA = [
  ['CZE', 'Cukr, káva, limonáda', '🧍', 'Jeden hráč stojí čelem ke zdi a říká „cukr, káva, limonáda, čaj, rum, bum“. Ostatní se k němu zatím plíží – na „bum“ se otočí a kdo se ještě hýbe, jde zpátky na start.'],
  ['CZE', 'Skákací panák', '🦶', 'Na zem se nakreslí panák z políček. Hodíš kamínek do políčka a skáčeš po jedné noze tak, abys políčko s kamínkem přeskočil.'],
  ['JPN', 'Daruma-san ga koronda', '🎎', 'Japonská obdoba hry Cukr, káva, limonáda. Místo říkanky se volá „Darumasan ga koronda“ – „panáček daruma upadl“.'],
  ['JPN', 'Kendama', '🪀', 'Dřevěná hračka – kulička na provázku, kterou chytáš do misek nebo na špičku. Chce to hodně trpělivosti.'],
  ['CHN', 'Ťien-c’', '🪶', 'Velký košíček s peříčky, který se kope nohama do vzduchu. Kdo ho udrží nejdéle, aniž spadne na zem?'],
  ['CHN', 'Tangram', '🔷', 'Skládačka ze sedmi dílků – pěti trojúhelníků, čtverce a kosodélníku. Poskládáš z nich zvířátka, lidi i lodě.'],
  ['KOR', 'Jut-nori', '🪵', 'Rodinná hra o Novém roce. Místo kostky se házejí čtyři dřívka a podle toho, jak dopadnou, se jde figurkou dopředu.'],
  ['KOR', 'Kongi', '🪨', 'Hra s pěti kamínky: vyhodíš jeden do vzduchu, sebereš ze země další a chytíš ten letící – a pořád dokola.'],
  ['IND', 'Kabaddi', '🤼', 'Útočník vběhne na polovinu soupeřů a na jeden nádech opakuje „kabaddi, kabaddi“. Snaží se někoho dotknout a vrátit zpátky – soupeři ho chtějí zastavit.'],
  ['IND', 'Kho-kho', '🏃', 'Honič smí běhat jen jedním směrem. Když potřebuje jinam, plácne sedícího spoluhráče, zavolá „kho!“ a ten honí místo něj.'],
  ['AFG', 'Souboj draků', '🪁', 'Na jaře se nad městy pouštějí papíroví draci. Jejich lanka se kříží a vyhrává ten, kdo lanko soupeře přetře.'],
  ['TUR', 'Čelik čomak', '🏏', 'Dlouhou holí se nadhodí a odpálí krátký kolík co nejdál. Podobnou hru hrají i děti v Indii – říkají jí gilli-danda.'],
  ['RUS', 'Gorodki', '🪵', 'Z dřevěných válečků se postaví obrazec a hráči ho z dálky rozbíjejí házením dlouhé hole.'],
  ['FIN', 'Mölkky', '🎳', 'Hází se dřevěnou kuželkou na dvanáct očíslovaných kolíků. Vyhraje, kdo má přesně 50 bodů – kdo přetáhne, padá zpátky na 25.'],
  ['SWE', 'Kubb', '👑', 'Říká se jí vikingské šachy. Házením dřevěných kolíků se shazují soupeřovy špalíky a nakonec král uprostřed.'],
  ['NLD', 'Sjoelen', '🥌', 'Na dlouhém dřevěném stole se posílají dřevěné kotouče do čtyř branek – každá branka má jiný počet bodů.'],
  ['GBR', 'Conkers', '🌰', 'Na podzim se hraje s kaštany na provázku. Hráči do sebe kaštany střídavě tlučou, dokud jeden nepraskne.'],
  ['ITA', 'Bocce', '⚪', 'Koule se hází co nejblíž k malé kuličce. Podobná hra ve Francii se jmenuje pétanque.'],
  ['EGY', 'Senet', '🏺', 'Jedna z nejstarších deskových her světa. Hráli ji už staří Egypťané před 5 000 lety – desky se našly i v hrobkách faraonů.'],
  ['GHA', 'Oware', '🫘', 'Desková hra s dvanácti jamkami a semínky. Hráči rozdělují semínka po jamkách dokola a sbírají je – vyhraje, kdo jich má víc.'],
  ['TZA', 'Bao', '🪨', 'Hra se semínky ze Zanzibaru a Tanzanie. Deska má čtyři řady jamek – patří k nejtěžším hrám s kamínky na světě.'],
  ['ZAF', 'Morabaraba', '⚫', 'Hráči tvoří řady po třech kamenech („mlýn“) a za každý mlýn seberou soupeři jeden kámen. U nás se podobné hře říká mlýn.'],
  ['MEX', 'Piňata', '🪅', 'Papírová figurka plná sladkostí visí na provázku. Děti se zavázanýma očima do ní tlučou holí, dokud nepraskne.'],
  ['MEX', 'Lotería', '🃏', 'Mexické obrázkové bingo – místo čísel se vyvolávají obrázky jako „el gallo“ (kohout) nebo „la luna“ (měsíc).'],
  ['USA', 'Kickball', '⚽', 'Něco jako baseball, ale místo pálky se kope do velkého gumového míče a pak se běží po metách.'],
  ['BRA', 'Peteca', '🏸', 'Míček s peříčky, který se odráží dlaní – nesmí spadnout na zem. Je to něco jako badminton bez rakety.'],
  ['CHL', 'Trompo', '🌀', 'Dřevěná káča, kterou roztočíš omotaným provázkem. Šikulové ji chytí do dlaně, i když se pořád točí.'],
];

// Jak se slaví narozeniny ve světě (E066) – v den narozenin se nabídne jako narozeninová výprava.
// [stát, zvyk, ikona, popis]
export const NAROZENINY_SVETA = [
  ['CZE', 'Hodně štěstí, zdraví', '🎉', 'U nás se zpívá „Hodně štěstí, zdraví“ a sfoukávají se svíčky na dortu. Kdo je sfoukne všechny naráz, tomu se prý splní přání.'],
  ['MEX', 'Piňata', '🪅', 'Na oslavě visí piňata – papírová figurka plná bonbonů. Děti do ní se zavázanýma očima tlučou holí, dokud nepraskne a bonbony se nevysypou.'],
  ['DNK', 'Vlajka v okně', '🚩', 'Když má někdo narozeniny, vyvěsí rodina za okno dánskou vlajku – celá ulice pak ví, kdo slaví.'],
  ['CAN', 'Namazaný nos', '🧈', 'V kanadském Novém Skotsku namažou oslavenci nos máslem. Namazaný nos je kluzký, takže po něm smůla sklouzne.'],
  ['CHN', 'Nudle dlouhého života', '🍜', 'K narozeninám se jedí dlouhé nudle. Nesmějí se přetrhnout ani překousnout – čím delší nudle, tím delší život.'],
  ['KOR', 'Polévka z mořských řas', '🥣', 'V Koreji se k narozeninám jí polévka z mořských řas. Stejnou polévku jedí maminky po porodu – připomíná den, kdy se dítě narodilo.'],
  ['VNM', 'Všichni naráz', '🧧', 'Ve Vietnamu se dřív o rok starším stával každý najednou – o svátku Tết, na začátku roku podle Měsíce. Děti dostávají červené obálky s penězi pro štěstí.'],
  ['NLD', 'Korunní narozeniny', '👑', 'Pět, deset, patnáct… Kulatým narozeninám se v Nizozemsku říká korunní a oslavenec dostane větší dárek. Gratuluje se i rodičům a sourozencům.'],
  ['GHA', 'Snídaně oto', '🍠', 'V Ghaně dostane oslavenec k snídani oto – placky z rozmačkaných jamů (sladkých hlíz) a vajec, smažené na palmovém oleji.'],
  ['BRA', 'Tahání za ouško', '👂', 'V Brazílii oslavence jemně zatahají za ušní lalůček – jednou za každý rok. K oslavě patří čokoládové kuličky brigadeiro.'],
  ['IRL', 'Ťuknutí pro štěstí', '🙌', 'V Irsku oslavence zvednou za ruce a nohy a jemně ho ťuknou o zem – jednou za každý rok a ještě jednou pro štěstí.'],
  ['JAM', 'Mouka na hlavu', '🌾', 'Na Jamajce kamarádi oslavence pro legraci posypou moukou. Kdo má narozeniny, musí počítat s bílými vlasy!'],
  ['IND', 'Barevné oblečení', '🍬', 'V Indii jde dítě v den narozenin do školy v novém barevném oblečení místo uniformy a rozdá spolužákům bonbony.'],
  ['AUS', 'Pohádkový chléb', '🍞', 'Na dětských oslavách v Austrálii se jí „fairy bread“ – chléb s máslem posypaný barevným cukrovým posypem.'],
  ['DEU', 'Svíčka života', '🕯️', 'V Německu se blahopřeje až v den narozenin – dřív to prý nosí smůlu. Na stole hoří svíčka života s čísly let.'],
  ['SWE', 'Snídaně do postele', '🎶', 'Ve Švédsku rodina ráno přinese oslavenci snídani do postele a zazpívá mu píseň, aby žil sto let.'],
  ['JPN', 'Šiči-go-san', '👘', 'Japonské děti ve věku 3, 5 a 7 let slaví v listopadu svátek Šiči-go-san. Oblečou si kimono a dostanou dlouhé bonbony pro dlouhý život.'],
  ['USA', 'Happy Birthday', '🎂', 'Nejznámější narozeninovou píseň na světě vymyslely dvě sestry učitelky z USA – původně jako ranní pozdrav ve školce.'],
  ['RUS', 'Narozeninový koláč', '🥧', 'V Rusku se místo dortu někdy peče koláč, do jehož kůrky se vyryje přání k narozeninám.'],
  ['NGA', 'Velké kulaté oslavy', '🥁', 'V Nigérii se nejvíc slaví 1., 5., 10., 15. a další kulaté narozeniny – s hudbou, tancem a jídlem pro spoustu hostů.'],
  ['ISR', 'Židle do výšky', '🪑', 'V Izraeli posadí oslavence na židli a zvednou ho do vzduchu – tolikrát, kolik mu je let, a ještě jednou navíc.'],
  ['GBR', 'Mince v dortu', '🪙', 'V Británii se dřív do narozeninového dortu zapékaly drobnosti. Kdo našel minci, toho prý čekalo bohatství.'],
];

// Tance světa (G067) – [stát, tanec, ikona, popis]
export const TANCE_SVETA = [
  ['CZE', 'Polka', '💃', 'Rychlý veselý tanec ve dvojicích, který vznikl v Čechách kolem roku 1830. Odtud se rozšířil do celého světa.'],
  ['AUT', 'Valčík', '🎼', 'Tanec ve dvojici, kdy se tanečníci točí dokola v rytmu raz-dva-tři. Nejslavnější valčíky složil Johann Strauss ve Vídni.'],
  ['ESP', 'Flamenco', '💃', 'Vášnivý tanec z Andalusie na jihu Španělska. Tanečnice dupe podpatky do rytmu kytary a tleskání.'],
  ['ARG', 'Tango', '🕺', 'Tanec ve dvojici z Buenos Aires. Tanečníci se drží blízko u sebe a dělají dlouhé elegantní kroky.'],
  ['BRA', 'Samba', '🥁', 'Rychlý tanec z Brazílie, který patří ke karnevalu v Riu de Janeiru – s bubny, peřím a třpytivými kostýmy.'],
  ['NZL', 'Haka', '🙌', 'Tanec Maorů s dupáním, pleskáním a výraznými grimasami. Před zápasem ho předvádějí ragbisté Nového Zélandu.'],
  ['IRL', 'Irský step', '👞', 'Tanečníci mají ruce podél těla a nohama vyťukávají rychlý rytmus. Proslavila ho show Riverdance.'],
  ['USA', 'Hula', '🌺', 'Tradiční tanec z Havaje. Pohyby rukou a boků vyprávějí příběhy o moři, ostrovech a předcích.'],
  ['IND', 'Kathak', '🔔', 'Klasický indický tanec s rychlými otočkami. Tanečníci mají na kotnících spoustu zvonečků, které cinkají při každém kroku.'],
  ['CUB', 'Salsa', '🎺', 'Rytmický tanec ve dvojici, který vyrostl z kubánské hudby. Tančí se na trubky, bubínky a klavír.'],
  ['HUN', 'Čardáš', '🎻', 'Maďarský tanec, který začíná pomalu a pak se zrychluje, až se tanečníci točí jako vítr.'],
  ['GRC', 'Sirtaki', '🫒', 'Tanec v řadě, při kterém se tanečníci drží kolem ramen. Vymysleli ho pro film Řek Zorba v roce 1964.'],
  ['ITA', 'Tarantella', '🪘', 'Rychlý tanec z jihu Itálie s tamburínou. Podle legendy se jím léčilo kousnutí pavouka tarantule.'],
  ['FRA', 'Kankán', '🦵', 'Divoký tanec z Paříže s vysokým kopáním nohou a vlnícími se sukněmi. Proslavil ho kabaret Moulin Rouge.'],
  ['CHN', 'Lví tanec', '🦁', 'Dva tanečníci v kostýmu lva skáčou a třesou hřívou za zvuku bubnů. Tančí se o čínském Novém roce pro štěstí.'],
  ['IDN', 'Kecak', '🔥', 'Tanec z ostrova Bali: desítky mužů sedí v kruhu a místo hudby rytmicky volají „čak-čak-čak“.'],
  ['ZAF', 'Gumboot', '🥾', 'Tanec v gumových holínkách. Vymysleli ho horníci v Jižní Africe, kteří si dupáním a pleskáním posílali zprávy.'],
  ['UKR', 'Hopak', '🕺', 'Kozácký tanec s vysokými skoky. Tanečníci se v podřepu střídavě vymršťují nohama – to chce hodně síly.'],
  ['ROU', 'Hora', '⭕', 'Kruhový tanec, při kterém se všichni drží za ruce a točí se dokola. Tančí se na svatbách a oslavách.'],
  ['MEX', 'Jarabe tapatío', '👒', 'Mexický „tanec se sombrerem“. Na konci tanečník položí sombrero na zem a tanečnice tančí kolem něj.'],
  ['JPN', 'Bon odori', '🏮', 'Letní tanec v kruhu pod lampiony. Japonci jím o svátku Obon vítají duše předků.'],
];
// Tradiční oblečení (G068) – [stát, oděv, ikona, popis]
export const OBLECENI_SVETA = [
  ['CZE', 'Kroj', '👗', 'Sváteční oblečení podle kraje. Nejbarevnější jsou kroje z Moravy – vyšívané sukně, pentle a čepce.'],
  ['JPN', 'Kimono', '👘', 'Dlouhý hedvábný oděv s širokými rukávy, který se převazuje širokým pásem obi. Nosí se na svátky a svatby.'],
  ['IND', 'Sárí', '🥻', 'Dlouhý pruh látky – až osm metrů –, který si ženy omotají kolem těla a přehodí přes rameno.'],
  ['GBR', 'Kilt', '🧵', 'Skotská sukně z kostkované látky. Každý skotský rod (klan) má své vlastní kostky a barvy.'],
  ['KOR', 'Hanbok', '🎎', 'Korejský oděv s krátkým kabátkem a širokou barevnou sukní. Oblékají ho děti i dospělí o svátcích.'],
  ['MEX', 'Sombrero', '👒', 'Klobouk s obrovskou krempou, který chrání před ostrým sluncem. Nosí ho i hudebníci mariachi.'],
  ['PER', 'Pončo', '🦙', 'Teplý přehoz s dírou na hlavu, utkaný z vlny lam a alpak. Vysoko v Andách bývá zima i v létě.'],
  ['GHA', 'Kente', '🧶', 'Pestrobarevná látka tkaná z úzkých pruhů. Každá barva i vzor má svůj význam – zlatá znamená bohatství.'],
  ['KEN', 'Šuka Masajů', '🔴', 'Masajové nosí jasně červené přehozy a spoustu korálkových náhrdelníků. Červená je v savaně vidět zdaleka.'],
  ['NOR', 'Gákti', '🦌', 'Barevný kabátec Sámů z dalekého severu. Podle vzoru a barev se pozná, odkud jeho majitel pochází.'],
  ['UKR', 'Vyšyvanka', '🌻', 'Bílá košile s vyšívanými vzory. Každý kraj Ukrajiny má své barvy a ornamenty.'],
  ['DEU', 'Dirndl a kožené kalhoty', '🥨', 'V Bavorsku a v Rakousku se o slavnostech nosí šaty dirndl a krátké kožené kalhoty.'],
  ['CHN', 'Čchi-pao', '🏮', 'Přiléhavé hedvábné šaty s vysokým límečkem a ozdobnými knoflíčky. Často jsou červené – v Číně barva štěstí.'],
  ['VNM', 'Áo dài', '🎋', 'Dlouhé splývavé šaty s rozparky nošené přes kalhoty. Bílé áo dài nosí ve Vietnamu i studentky do školy.'],
  ['NLD', 'Dřeváky', '👞', 'Dřevěné boty vydlabané z jednoho kusu dřeva. Dřív je nosili zemědělci na mokrých polích.'],
  ['RUS', 'Ušanka', '🧢', 'Kožešinová čepice s klapkami na uši, které se dají zavázat pod bradou. Chrání před krutým mrazem.'],
  ['MAR', 'Džalába', '🧥', 'Dlouhý volný plášť s kapucí, ve kterém je v létě chladno a v zimě teplo. Nosí ho muži i ženy.'],
  ['NGA', 'Gele', '🎀', 'Velký šátek, který si ženy v Nigérii uvazují na hlavě do tvaru vějíře nebo květu – hlavně na oslavy.'],
  ['GTM', 'Huipil', '🌈', 'Ručně tkaná halenka mayských žen s barevnými vzory zvířat a rostlin. Utkat jednu trvá i několik měsíců.'],
  ['BTN', 'Gho', '🏔️', 'Muži v Bhútánu nosí kabát gho po kolena převázaný páskem. Ve škole a v úřadech je to povinné oblečení.'],
];

// Jak se bydlí ve světě (G025) – [stát, druh domu, ikona, popis]
export const BYDLENI_SVETA = [
  ['CZE', 'Roubenka', '🏡', 'Dřevěná chalupa z kmenů položených na sebe. Spáry mezi trámy se vymazávaly hlínou a vápnem – proto má bílé pruhy.'],
  ['MNG', 'Jurta', '⛺', 'Kulatý stan z dřevěné kostry a plsti. Kočovní pastevci ho rozeberou a na novém místě postaví za pár hodin.'],
  ['CAN', 'Iglú', '🧊', 'Inuité stavěli z ledových kvádrů iglú jako úkryt na lovu. Uvnitř bývá o desítky stupňů tepleji než venku.'],
  ['ISL', 'Drnové domy', '🌱', 'Na Islandu se dřív stavěly domy se střechou z drnů. Tráva na střeše dobře držela teplo.'],
  ['THA', 'Domy na kůlech', '🛖', 'V jihovýchodní Asii stojí domy na vysokých kůlech – v období dešťů pod nimi teče voda a dovnitř se nedostanou zvířata.'],
  ['MLI', 'Hliněné domy', '🧱', 'V Mali se staví z nepálených cihel z bláta a slámy. Po každém období dešťů se domy musí znovu omítnout blátem.'],
  ['USA', 'Týpí', '🏕️', 'Kuželovitý stan indiánů z Velkých plání, potažený kůžemi bizonů. Kouř z ohně uniká otvorem nahoře.'],
  ['ITA', 'Trulli', '🏠', 'Bílé kamenné domky s kuželovitou střechou z plochých kamenů v Alberobellu – skládaly se úplně bez malty.'],
  ['TUR', 'Domy ve skalách', '🪨', 'V Kappadokii lidé vytesali byty, kostely i celá podzemní města do měkkých sopečných skal.'],
  ['ZAF', 'Rondavel', '🛖', 'Kulatá chýše s kuželovitou doškovou střechou. Silné hliněné zdi drží v létě chlad a v zimě teplo.'],
  ['NLD', 'Hausbóty', '🚢', 'V Amsterdamu žijí lidé i v lodích na kanálech. Hausbót má kuchyň i ložnici – a za oknem plavou kachny.'],
  ['JPN', 'Japonský dům', '🎍', 'Posuvné stěny z papíru, podlaha z rohoží tatami a boty se nechávají u vchodu. Spí se na matracích futon.'],
  ['KOR', 'Hanok', '♨️', 'Tradiční korejský dům s podlahovým topením ondol – kouř z kamen dřív proudil pod podlahou a vyhříval ji.'],
  ['CHN', 'Dům kolem dvora', '🏯', 'Ve starém Pekingu stojí domy kolem čtvercového dvora (siheyuan). Dvůr uprostřed sdílí celá velká rodina.'],
  ['MAR', 'Riad', '🌿', 'Dům se zahradou a fontánou uprostřed – venku je hlučná ulice, uvnitř stín a klid.'],
  ['ARE', 'Mrakodrapy', '🏙️', 'V Dubaji stojí Burdž Chalífa – nejvyšší budova světa (828 m). Lidé tu bydlí i ve stém patře.'],
  ['GRL', 'Barevné domy', '🎨', 'V Grónsku mají domy jasné barvy – červené, žluté, modré. Dřív barva prozrazovala, k čemu dům slouží: nemocnice byly žluté.'],
  ['PER', 'Rákosové ostrovy', '🌾', 'Na jezeře Titicaca žije lid Uros na ostrovech postavených z rákosu. Z rákosu mají i domy a lodě.'],
  ['IDN', 'Tongkonan', '⛵', 'Domy lidu Toradža na ostrově Sulawesi mají obrovské střechy prohnuté jako lodě.'],
];

// Okno s kartami ze světa (hry, narozeniny, tance, oblečení, bydlení): polozky = [stát, název, ikona, text]; 🌍 přeletí na stát a okno zavře.
const dialogy = new Map();
function otevriKartyStatu({ id, nadpis, popis, polozky, api, precist }) {
  let dialog = dialogy.get(id);
  if (!dialog) {
    dialog = h('dialog', { id, class: 'dialog dialog-nastroj', 'aria-labelledby': `${id}-nadpis` });
    dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
    document.body.append(dialog);
    dialogy.set(id, dialog);
  }
  const info = api.info || {};
  const karty = polozky.filter(([st]) => info[st]).map(([st, nazev, ikona, text]) => {
    const s = info[st];
    const odstavec = h('p', { class: 'hry-sveta-text' }, text);
    return h('article', { class: 'hry-sveta-hra', 'data-stat': st },
      h('div', { class: 'hry-sveta-hlava' },
        s.iso2 ? h('img', { class: 'vlajka', src: `data/vlajky/${s.iso2}.png`, alt: '', loading: 'lazy' }) : null,
        h('strong', {}, `${ikona} ${nazev}`), h('small', {}, ` · ${s.name}`)),
      odstavec,
      h('div', { class: 'kviz-tlacitka' }, tlacitkoCti(odstavec, `${precist}: ${nazev}`, { napis: '🔊 Přečíst', uvod: `${nazev}, ${s.name}.` }),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => { dialog.close(); api.ukazStat?.(st); } }, '🌍 Ukaž na glóbu')));
  });
  dialog.replaceChildren(h('div', { class: 'dialog-hlava' },
    h('div', {}, h('h2', { id: `${id}-nadpis` }, nadpis), h('p', {}, popis)),
    h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))),
  h('div', { class: 'nastroj-obsah hry-sveta' }, ...karty));
  if (!dialog.open) dialog.showModal();
  return karty.length;
}
/** api: { info: stav.info, ukazStat(id) } */
export function otevriHrySveta(api) {
  return otevriKartyStatu({ id: 'hry-sveta', nadpis: '🪁 Hry dětí ve světě', popis: 'Na co si hrají děti v jiných zemích? Vyzkoušej to taky – venku nebo doma.', polozky: HRY_SVETA, api, precist: 'Přečíst pravidla' });
}
export function otevriBydleniSveta(api) {
  return otevriKartyStatu({ id: 'bydleni-sveta', nadpis: '🏠 Jak se bydlí ve světě', popis: 'Jurta, iglú, dům na kůlech nebo hausbót – kde jak lidé bydlí a proč?', polozky: BYDLENI_SVETA, api, precist: 'Přečíst' });
}
export function otevriTanceSveta(api) {
  return otevriKartyStatu({ id: 'tance-sveta', nadpis: '💃 Tance světa', popis: 'Jak se tančí jinde? Polka je z Čech – a odkud je tango, haka nebo flamenco?', polozky: TANCE_SVETA, api, precist: 'Přečíst' });
}
export function otevriObleceniSveta(api) {
  return otevriKartyStatu({ id: 'obleceni-sveta', nadpis: '👘 Tradiční oblečení', popis: 'Kimono, sárí, kilt nebo kroj – co se kde nosí na svátky?', polozky: OBLECENI_SVETA, api, precist: 'Přečíst' });
}
export function otevriNarozeninySveta(api) {
  return otevriKartyStatu({ id: 'narozeniny-sveta', nadpis: '🎂 Narozeniny ve světě', popis: 'Jak se slaví narozeniny jinde? Vyber si, kam se vydáš na narozeninovou výpravu.', polozky: NAROZENINY_SVETA, api, precist: 'Přečíst' });
}
