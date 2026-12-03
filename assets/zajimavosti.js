// „Věděl jsi, že…?“ – zajímavosti o Česku, světadílech a o Zemi. Ukážou se v okně (náhodně nebo podle světadílu)
// a jedna i při spuštění glóbu.
import { h } from './dom.js?v=1d28825a';
import { ctiSam } from './hlas.js?v=1d28825a';

export const ZAJIMAVOSTI = {
  cesko: ['🏰 Pražský hrad je podle Guinnessovy knihy rekordů největší starobylý hradní komplex na světě.',
    '🌊 Česku se říká střecha Evropy – velké řeky z něj vytékají do tří moří a žádná velká řeka do něj nepřitéká.',
    '🐟 Rybník Rožmberk je největší rybník v Česku. Když ho v roce 1590 dostavěli, byl ještě asi dvakrát větší než dnes.',
    '🕰️ Pražský orloj ukazuje čas od roku 1410 – je to nejstarší orloj na světě, který pořád funguje.',
    '👁️ Měkké kontaktní čočky vynalezl Čech Otto Wichterle – ty první vyrobil doma na stavebnici Merkur.',
    '🤖 Slovo robot pochází z češtiny – poprvé zaznělo ve hře Karla Čapka R.U.R.',
    '🦁 Dvouocasý lev je v českém znaku už od 13. století.',
    '🚂 Česko má jednu z nejhustších železničních sítí na světě.',
    '🥾 Značené turistické cesty u nás měří asi 43 000 km – to je víc než obvod celé Země.',
    '⛏️ V Kutné Hoře se ve středověku těžila asi třetina všeho evropského stříbra.',
    '🗿 V Dolních Věstonicích na Moravě našli Věstonickou venuši – sošku starou asi 29 000 let.',
    '🌲 Lesy pokrývají asi třetinu Česka.',
    '🏞️ Pravčická brána v Českém Švýcarsku je největší skalní brána v Evropě.',
    '🐈 Na Šumavě žije rys ostrovid – největší kočkovitá šelma u nás.',
    '🚀 Vladimír Remek letěl v roce 1978 do vesmíru jako první člověk z jiné země než Sovětský svaz a USA.',
    '💧 Vltava je nejdelší řeka, která celá teče Českem – pramení na Šumavě a měří 430 km.',
    '🏙️ Pod náměstím Zelný trh v Brně je podzemní bludiště chodeb a sklepů.',
    '🧀 Olomoucké tvarůžky jsou jediný původní český sýr.',
    '🦫 Do českých řek se vrátili bobři – na Moravě a Dyji zase staví hráze.',
    '🏔️ Sněžka v Krkonoších je se 1 603 metry nejvyšší horou Česka.'],
  evropa: ['🇻🇦 Nejmenší stát světa je Vatikán – je menší než pražská Stromovka.', '🇷🇺 Rusko je největší stát světa a leží v Evropě i v Asii.',
    '🏰 V Česku je přes 2 000 hradů a zámků – víc než skoro kdekoli jinde na světě.', '🌊 Evropa má nejčlenitější pobřeží ze všech světadílů – samé poloostrovy, zálivy a ostrovy.',
    '🇮🇸 Island byl dlouho jediná obydlená země bez komárů – první komáry tam našli až na podzim 2025.'],
  asie: ['🏔️ V Asii je všech 14 hor vyšších než 8 000 metrů.', '🇨🇳 V Číně žije skoro každý šestý člověk na světě.', '🇮🇩 Indonésie má přes 17 000 ostrovů.',
    '🌊 Bajkal obsahuje víc vody než všechna Velká jezera v Americe dohromady.', '🇯🇵 V Japonsku stojí automat na pití skoro na každém rohu – vzhledem k počtu obyvatel jich nikde jinde není tolik.'],
  afrika: ['🌍 Afrikou prochází rovník i nultý poledník – leží tak na severní i jižní a na východní i západní polokouli.', '🐘 V Africe žije největší suchozemské zvíře (slon) i nejrychlejší (gepard).',
    '🏜️ Sahara je skoro tak velká jako celé Spojené státy.', '🗣️ V Africe se mluví asi dvěma tisíci jazyků.', '🌊 Nil teče přes jedenáct států.'],
  severni_amerika: ['🇨🇦 Kanada má nejdelší pobřeží na světě.', '🌋 Na Havaji vzniká nová pevnina – láva tuhne v moři.',
    '🇺🇸 Grand Canyon je hluboký skoro 2 km a dlouhý 446 km.', '❄️ Grónsko je největší ostrov světa, ale žije na něm jen asi 56 tisíc lidí.', '🦅 Orel bělohlavý je symbolem USA.'],
  jizni_amerika: ['🌳 Amazonskému pralesu se říká „plíce Země“ – roste v něm asi 390 miliard stromů a žije tam každý desátý druh zvířat a rostlin.', '💦 Nejvyšší vodopád světa, Salto Ángel ve Venezuele, padá z výšky 979 m.',
    '🏔️ Andy jsou nejdelší pohoří na světě – 7 000 km.', '🌵 V poušti Atacama jsou místa, kde nikdy nepršelo.', '🦙 Lamy a alpaky pocházejí z And.'],
  oceanie: ['🦘 V Austrálii žije víc klokanů než lidí.', '🐨 Koala spí až 20 hodin denně.', '🐠 Velký bariérový útes je největší stavba vytvořená živými tvory.',
    '🇳🇿 Na Novém Zélandu je víc ovcí než lidí – asi pět na každého obyvatele.', '🏝️ Tichý oceán je větší než všechna pevnina dohromady.'],
  zeme: ['🌍 Země se otáčí rychlostí asi 1 670 km/h (na rovníku) – a my to necítíme.', '💧 Voda pokrývá 71 % povrchu Země.', '🌋 Na Zemi je asi 1 350 činných sopek.',
    '⚡ Na Zemi udeří blesk asi 100krát za sekundu.', '🧊 Antarktida je největší poušť světa – je to ledová poušť.'],
  // Dávka 532 (K188, K199): zvířata a rostliny z vrstev, gejzíry, majáky, orloje a solná jezera.
  zvirata: ['🐧 Tučňák císařský se potápí do hloubky přes 500 metrů a pod vodou vydrží přes 20 minut.',
    '🦒 Žirafa má v krku stejně obratlů jako člověk – jen sedm. Každý je ale dlouhý až 25 centimetrů.',
    '🐨 Koala prospí až 20 hodin denně – listy eukalyptu jí dávají jen málo energie.',
    '🦥 Lenochod tříprstý slézá ze stromu jen asi jednou za týden – aby se vykakal.',
    '🐻‍❄️ Lední medvěd má pod bílou srstí černou kůži, která dobře chytá sluneční teplo.',
    '🦘 Mládě klokana se narodí velké asi jako fazole a pak roste v mamině vaku.',
    '🐙 Chobotnice má tři srdce a modrou krev.',
    '🦩 Plameňáci jsou růžoví kvůli potravě – drobní korýši a řasy, které jedí, obsahují barvivo.',
    '🐋 Keporkaci zpívají dlouhé písně, které jsou pod vodou slyšet na mnoho kilometrů.',
    '🦦 Vydry mořské se při spaní drží za tlapky, aby je proud neodnesl od sebe.',
    '🐊 Krokodýl spolyká i kameny – v žaludku mu pomáhají drtit potravu.',
    '🐼 Panda velká jí bambus skoro půl dne – a stejně skoro pořád myslí na jídlo.',
    '🦅 Orel skalní vidí několikrát ostřeji než člověk – zajíce zahlédne z velké výšky.',
    '🐫 Velbloud dokáže najednou vypít přes 100 litrů vody za necelou čtvrthodinu.',
    '🦔 Ježek má na zádech asi 5 000 až 7 000 bodlin.',
    '🐆 Gepard je nejrychlejší zvíře na souši – na krátkou vzdálenost běží i přes 100 km/h.',
    '🦫 Bobrovi rostou zuby celý život, proto musí pořád hlodat – a z větví a bahna staví hráze.',
    '🐧 Sameček tučňáka císařského zahřívá vejce na nohou celou polární zimu a přes dva měsíce přitom nejí.',
    '🦜 Ara arakanga se může dožít i 50 let.',
    '🐘 Slon africký je největší zvíře na souši a sní denně i přes 150 kg rostlin.'],
  rostliny: ['🌳 Baobab si v kmeni uloží tisíce litrů vody na období sucha.',
    '🌲 Sekvojovec obrovský Generál Sherman v Kalifornii je objemem největší strom na světě.',
    '🌲 Nejvyšší strom světa je sekvoj jménem Hyperion – měří skoro 116 metrů.',
    '🌺 Raflézie má největší květ na světě – měří až metr a smrdí jako zkažené maso, aby přilákala mouchy.',
    '🌵 Obří kaktus saguaro roste tak pomalu, že mu první větve vyrostou až po mnoha desítkách let.',
    '🌷 Koniklec kvete brzy na jaře a jeho květy i listy jsou chlupaté – chloupky ho chrání před mrazem.',
    '🪴 Rosnatka z rašelinišť je masožravá rostlina – lepkavými kapkami chytá hmyz.',
    '🌸 Kandík psí zub roste v Česku jen na pár místech. Jméno má podle cibulky, která vypadá jako psí zub.',
    '🍃 Z listů lotosu steče voda i se špínou – podle nich vědci vymysleli samočisticí nátěry.',
    '🎋 Některé bambusy vyrostou skoro o metr za jediný den.',
    '🌿 Welwitschie z pouště Namib má celý život jen dva listy – a žije i přes 1 000 let.',
    '🌾 Rýže je hlavní potravinou pro víc než polovinu lidí na světě.',
    '🌳 Banyán pouští z větví vzdušné kořeny – jeden strom tak může vypadat jako celý les.'],
  mista: ['♨️ Slovo gejzír pochází z islandštiny – podle gejzíru Geysir, který kdysi stříkal až 70 metrů vysoko.',
    '⛲ Gejzír Old Faithful v Yellowstonu vystříkne zhruba každou hodinu a půl – tak pravidelně, že se to dá předpovědět.',
    '💦 Strokkur na Islandu vystříkne vodu každých pár minut, obvykle do výšky 15 až 20 metrů.',
    '🌡️ Skoro polovina všech gejzírů na světě je v Yellowstonském národním parku v USA.',
    '🏞️ V Údolí gejzírů na Kamčatce je asi 90 gejzírů – objevila je až v roce 1941 vědkyně Taťána Ustinovová.',
    '♨️ Karlovarské Vřídlo stříká do výšky až 12 metrů a jeho voda má asi 73 °C.',
    '🏛️ Maják na ostrově Faros u Alexandrie patřil k sedmi divům světa – stál tam přes 1 500 let, než ho zbořila zemětřesení.',
    '🗼 Herkulova věž ve Španělsku je nejstarší maják, který pořád svítí – lodím ukazuje cestu od dob starých Římanů.',
    '💡 Každý maják bliká v jiném rytmu, aby ho lodníci v noci poznali.',
    '🔍 Francouz Augustin Fresnel vymyslel pro majáky čočku ze soustředných prstenců – světlo pak dosvítí desítky kilometrů.',
    '🏠 Na majácích dřív bydleli strážci, kteří každou noc doplňovali olej do lampy a leštili skla. Dnes svítí většina majáků sama.',
    '🏜️ Maják Rubjerg Knude v Dánsku v roce 2019 posunuli po kolejích o 70 metrů dál od padajícího útesu.',
    '🕰️ Pražský orloj je třetí nejstarší orloj na světě a ze všech nejstarší, který pořád funguje.',
    '💀 Na Pražském orloji zvoní Smrtka – připomíná, že čas běží každému.',
    '🔴 Olomoucký orloj má místo svatých dělníky a sportovce – po válce ho tak předělali.',
    '⚪ Brněnský orloj z černého kamene vypadá jako obří náboj a každý den v 11 hodin z něj vypadne skleněná kulička.',
    '🌞 Orloje ukazují i znamení zvěrokruhu a polohu Slunce a Měsíce na obloze.',
    '🪞 Když na Salar de Uyuni naprší, pláň se změní v obří zrcadlo a nebe se v ní odráží tak, že nepoznáš, kde končí země.',
    '🌊 Mrtvé moře leží nejníž ze všech míst na souši – jeho hladina je víc než 430 metrů pod hladinou oceánu.',
    '🦐 Ve Velkém Solném jezeře v Utahu nežijí ryby, ale miliardy drobných žábronožek – potrava pro miliony ptáků.',
    '🚢 Z Aralského jezera zbyla jen malá část – na bývalém dně dnes v poušti leží rezavé lodě.',
    '💗 Jezero Retba v Senegalu je růžové díky drobné řase, která ve slané vodě vyrábí červené barvivo.'],
};
export const NAZVY = { cesko: 'Česko', evropa: 'Evropa', asie: 'Asie', afrika: 'Afrika', severni_amerika: 'Severní Amerika', jizni_amerika: 'Jižní Amerika', oceanie: 'Austrálie a Oceánie', zeme: 'Země',
  zvirata: 'Zvířata', rostliny: 'Rostliny', mista: 'Zvláštní místa' };
export const vsechny = () => Object.values(ZAJIMAVOSTI).flat();
export const nahodna = () => { const v = vsechny(); return v[Math.floor(Math.random() * v.length)]; };
// Zajímavost dne (pro všechny stejná).
export const zajimavostDne = (d = new Date()) => { const v = vsechny(); return v[Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000) % v.length]; };

export function otevriZajimavosti(kont = null) {
  let d = document.getElementById('zajimavosti');
  if (!d) {
    d = h('dialog', { id: 'zajimavosti', class: 'dialog dialog-nastroj', 'aria-labelledby': 'zajimavosti-nadpis' });
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    document.body.append(d);
  }
  const seznam = h('ul', { class: 'zajimavosti-seznam' });
  const ukaz = (k) => {
    const pole = k ? ZAJIMAVOSTI[k] : vsechny().sort(() => Math.random() - 0.5).slice(0, 6);
    seznam.replaceChildren(...pole.map((t) => h('li', {}, t)));
    ctiSam(pole.join(' '), { zpozdeni: 300 });
  };
  d.replaceChildren(
    h('div', { class: 'dialog-hlava' },
      h('div', {}, h('h2', { id: 'zajimavosti-nadpis' }, '💡 Věděl jsi, že…?'), h('p', {}, 'Zajímavosti o světadílech, o Zemi, o zvířatech, rostlinách a zvláštních místech.')),
      h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))),
    h('div', { class: 'nastroj-obsah' },
      h('div', { class: 'stitky' }, h('button', { type: 'button', class: 'stitek', onclick: () => ukaz(null) }, '🎲 Náhodné'),
        ...Object.entries(NAZVY).map(([k, n]) => h('button', { type: 'button', class: 'stitek', onclick: () => ukaz(k) }, n))),
      seznam));
  ukaz(kont);
  if (!d.open) d.showModal();
}
