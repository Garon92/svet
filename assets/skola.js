// Škola: krátké lekce podle učiva vlastivědy (4.–5. třída) a zeměpisu (6. třída).
// Každá lekce = pár zastávek s výkladem a ukázkou na glóbu + otázky na konec. Pokrok si pamatuje prohlížeč.
import { h, vlna, listovaniPrstem } from './dom.js?v=0d66770f';
import { sCtenimDialogu } from './dialog-cteni.js?v=0d66770f';
import { ctiNahlas, ctiPrvek, ctiSam, mluv, sHlasem, tlacitkoCti, tlacitkoHlas, umiCesky, ztlum } from './hlas.js?v=0d66770f';
import { oslava, zvuk } from './efekty.js?v=0d66770f';

const KLIC = 'globus-lekce';
// Kdy se lekce naposledy dokončila (F028) – po týdnu se nabídne k zopakování.
const KLIC_KDY = 'globus-lekce-kdy';
const kdyLekci = () => { try { return JSON.parse(localStorage.getItem(KLIC_KDY) || '{}') || {}; } catch { return {}; } };
const dnesText = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const dnuOd = (t) => Math.floor((Date.parse(dnesText()) - Date.parse(t)) / 86_400_000);
export function lekceKZopakovani(lekce, n = 2) {
  const kdy = kdyLekci();
  return lekce.filter((l) => kdy[l.id] && dnuOd(kdy[l.id]) >= 7).sort((a, b) => kdy[a.id].localeCompare(kdy[b.id])).slice(0, n);
}
const CELA_ZEME = { center: [15, 25], zoom: 1.4 };

// Zastávka: nadpis, text, pohled {center, zoom}, vrstvy (zapnou se jen na chvíli), staty (zvýraznit), mercator (plochá mapa),
// porovnej {stat, kam} – obrys státu ve skutečné velikosti přesunutý jinam (jde chytit a táhnout, F096),
// pravek: miliony let – glóbus ukáže pevniny a dinosaury v tom období (F023), mereni: true – zapne pravítko (F003),
// graf: {mesto, stat} – podnebný diagram města (teploty a srážky po měsících, F005).
// Otázka: [text, správná odpověď, ...špatné odpovědi].
// Otázky z lekcí, které se nepovedly – Škola je nabídne k zopakování (nejvýš 30, po správné odpovědi zmizí).
const KLIC_CHYBY = 'globus-lekce-chyby';
export const chybyLekci = () => { try { return JSON.parse(localStorage.getItem(KLIC_CHYBY) || '[]'); } catch { return []; } };
function zapisChybuLekce(lekceId, otazka, ok) {
  const c = chybyLekci().filter(([, q]) => q !== otazka);
  if (!ok) c.push([lekceId, otazka]);
  try { localStorage.setItem(KLIC_CHYBY, JSON.stringify(c.slice(-30))); } catch { /* plné úložiště */ }
}

export const LEKCE = [
  // Pro předškoláky (F091, F093): barvy na mapě a „kde bydlím“ – od domu až po celou Zemi.
  {
    id: 'barvy-mapy', ikona: '🎨', nazev: 'Barvy na mapě', trida: 'předškoláci',
    zastavky: [
      { nadpis: 'Modrá je voda', pohled: { center: [-30, 20], zoom: 1.8 }, text: 'Když se na glóbus podíváš, nejvíc je tu modré barvy. To je voda – moře a oceány. Vody je na Zemi víc než pevniny.' },
      { nadpis: 'Zelená jsou lesy a louky', pohled: { center: [-60, -5], zoom: 3.2 }, text: 'Zelená barva jsou lesy, louky a pole. Tady v Jižní Americe roste obrovský prales Amazonie – žijí v něm opice a papoušci.' },
      { nadpis: 'Žlutá a hnědá je poušť', pohled: { center: [12, 23], zoom: 3.2 }, text: 'Žlutohnědá místa jsou pouště. Tahle velká je Sahara v Africe – skoro tam neprší a je tam spousta písku.' },
      { nadpis: 'Bílá je sníh a led', pohled: { center: [-42, 72], zoom: 2.8 }, text: 'Bílá barva je sníh a led. Tohle je Grónsko – velký ostrov skoro celý pod ledem. Je tam pořád zima.' },
      { nadpis: 'Vrásky jsou hory', pohled: { center: [86, 29], zoom: 4.6 }, text: 'Hory vypadají jako zmačkaný papír. Tady jsou Himálaje a v nich nejvyšší hora světa – Mount Everest.' },
    ],
    otazky: [
      ['Co je na mapě modře?', 'voda', 'les', 'poušť'],
      ['Jakou barvu mají na mapě lesy?', 'zelenou', 'bílou', 'modrou'],
      ['Kde je na mapě bílá barva?', 'kde je sníh a led', 'kde je moře', 'kde je město'],
      ['Jak se jmenuje velká poušť v Africe?', 'Sahara', 'Amazonie', 'Grónsko'],
    ],
  },
  {
    id: 'zvirata-domov', ikona: '🦘', nazev: 'Zvířata a kde žijí', trida: 'předškoláci',
    zastavky: [
      { nadpis: '🦘 Klokan v Austrálii', pohled: { center: [134, -25], zoom: 3.3 }, text: 'Klokani žijí v Austrálii. Skáčou po zadních nohách a mládě nosí v kapse na břiše.' },
      { nadpis: '🦁 Lev v Africe', pohled: { center: [35, -2], zoom: 3.6 }, text: 'Lvi žijí v Africe na savaně – v trávě, kde rostou jen sem tam stromy. Lvice spolu loví a lev hlídá rodinu.' },
      { nadpis: '🐼 Panda v Číně', pohled: { center: [103, 31], zoom: 4 }, text: 'Panda velká žije v horských bambusových lesích v Číně. Celý den skoro jen jí bambus.' },
      { nadpis: '🐻‍❄️ Lední medvěd na severu', pohled: { center: [-40, 75], zoom: 2.6 }, text: 'Lední medvěd žije daleko na severu, kde je led a sníh. Je výborný plavec a loví tuleně.' },
      { nadpis: '🐧 Tučňák na jihu', pohled: { center: [0, -78], zoom: 2.2 }, text: 'Tučňáci žijí hlavně na jihu, třeba v Antarktidě. Neumějí létat, ale skvěle plavou. Lední medvěd a tučňák se nikdy nepotkají – každý žije na jiném konci Země.' },
      { nadpis: '🦌 Jelen u nás v Česku', pohled: { center: [15.5, 49.8], zoom: 5.6 }, text: 'A kdo žije u nás? V českých lesích jelen, srnka, liška, ježek nebo sova.' },
    ],
    otazky: [
      ['Kde žijí klokani?', 'v Austrálii', 'v Africe', 'v Česku'],
      ['Co jí panda?', 'bambus', 'ryby', 'trávu'],
      ['Kde žije lední medvěd?', 'na severu, kde je led', 'v poušti', 'v pralese'],
      ['Které zvíře žije v českém lese?', 'jelen', 'klokan', 'tučňák'],
    ],
  },
  {
    id: 'kde-bydlim', ikona: '🏠', nazev: 'Kde bydlím', trida: 'předškoláci',
    zastavky: [
      { nadpis: 'Můj dům', pohled: { center: [14.4205, 50.0875], zoom: 17 }, text: 'Každý bydlí v nějakém domě. Dům stojí v ulici a ulice mají jména – podle nich tě najde pošťák.' },
      { nadpis: 'Moje obec nebo město', pohled: { center: [14.42, 50.087], zoom: 11 }, text: 'Hodně ulic a domů dohromady je obec nebo město. Tohle je Praha – největší město v Česku.' },
      { nadpis: 'Můj kraj', pohled: { center: [14.6, 49.95], zoom: 7.5 }, vrstvy: ['kraje'], text: 'Obce a města patří do krajů. Česko má čtrnáct krajů – jedním z nich je i Praha.' },
      { nadpis: 'Můj stát – Česko', pohled: { center: [15.5, 49.8], zoom: 5.6 }, text: 'Kraje dohromady tvoří stát. Náš stát se jmenuje Česko a jeho hlavní město je Praha.' },
      { nadpis: 'Můj světadíl – Evropa', pohled: { center: [15, 52], zoom: 3 }, text: 'Česko leží v Evropě. Evropa je světadíl – kus pevniny s mnoha státy.' },
      { nadpis: 'Naše Země', pohled: { center: [15, 30], zoom: 1.4 }, text: 'A všechny světadíly a oceány dohromady jsou naše planeta Země. Tady bydlíme všichni.' },
    ],
    otazky: [
      ['Co je větší?', 'kraj', 'dům', 'ulice'],
      ['Jak se jmenuje náš stát?', 'Česko', 'Evropa', 'Praha'],
      ['Na kterém světadíle bydlíme?', 'v Evropě', 'v Africe', 'v Americe'],
      ['Jak se jmenuje naše planeta?', 'Země', 'Mars', 'Měsíc'],
    ],
  },
  {
    id: 'bezpecne', ikona: '🦺', nazev: 'Bezpečně na cestách', trida: '1.–3. třída',
    zastavky: [
      { nadpis: 'Znám svou adresu', pohled: { center: [14.4205, 50.0875], zoom: 15 }, text: 'Nauč se svou adresu: ulici, číslo domu a obec. Když se ztratíš, podle adresy tě dovedou domů.' },
      { nadpis: 'Telefon na rodiče', pohled: { center: [14.4205, 50.0875], zoom: 13 }, text: 'Nauč se nazpaměť telefonní číslo na mámu nebo tátu – nebo ho měj napsané na papírku v kapse.' },
      { nadpis: 'Když se ztratím', pohled: { center: [14.42, 50.087], zoom: 12 }, text: 'Zůstaň stát tam, kde jsi rodiče viděl naposledy – budou tě hledat právě tam. S cizími lidmi nikam neodcházej.' },
      { nadpis: 'Koho poprosit o pomoc', pohled: { center: [14.42, 50.087], zoom: 11 }, text: 'Požádej o pomoc policistu, prodavačku v obchodě nebo maminku s dětmi. Řekni jim, jak se jmenuješ a kde bydlíš.' },
      { nadpis: 'Tísňové linky', pohled: { center: [15.5, 49.8], zoom: 5.6 }, text: 'V nouzi se volá: 155 záchranka, 158 policie, 150 hasiči a 112 – tísňová linka, která funguje v celé Evropě. Volá se jen, když je to opravdu potřeba.' },
      { nadpis: 'Na výletě po značkách', pohled: { center: [15.74, 50.736], zoom: 11 }, text: 'Na výletě se drž značené cesty. Turistické značky jsou červené, modré, zelené a žluté a dovedou tě do cíle – třeba až na Sněžku.' },
    ],
    otazky: [
      ['Co uděláš, když se ztratíš?', 'zůstanu na místě a počkám', 'půjdu sám domů', 'odejdu s cizím člověkem'],
      ['Jaké číslo má záchranka?', '155', '123', '911'],
      ['Které číslo je tísňová linka pro celou Evropu?', '112', '100', '999'],
      ['Koho můžeš poprosit o pomoc?', 'policistu', 'nikoho', 'cizího řidiče v autě'],
    ],
  },
  {
    id: 'domov', ikona: '🏡', nazev: 'Náš domov Česko', trida: '1.–2. třída',
    zastavky: [
      { nadpis: 'Česko na glóbu', pohled: { center: [15.5, 49.8], zoom: 3.6 }, text: 'Tady je Česko – naše vlast. Leží uprostřed Evropy. Na glóbu je to malá zemička, ale žije v ní skoro 11 milionů lidí.' },
      { nadpis: 'Praha – hlavní město', pohled: { center: [14.42, 50.087], zoom: 10 }, text: 'Hlavní město Česka je Praha. Protéká jí řeka Vltava a nad ní stojí Pražský hrad, kde sídlí prezident.' },
      { nadpis: 'Vlajka a symboly', pohled: { center: [15.5, 49.8], zoom: 6 }, text: 'Česká vlajka má bílý a červený pruh a modrý klín. Ve znaku je dvouocasý lev. Hymna se jmenuje Kde domov můj.' },
      { nadpis: 'Naši sousedé', pohled: { center: [15.5, 50], zoom: 5 }, vrstvy: ['staty'], text: 'Česko sousedí se čtyřmi státy: na západě s Německem, na severu s Polskem, na východě se Slovenskem a na jihu s Rakouskem.' },
    ],
    otazky: [
      ['Jak se jmenuje hlavní město Česka?', 'Praha', 'Brno', 'Ostrava', 'Plzeň'],
      ['Kolik sousedů má Česko?', '4', '2', '6'],
      ['Jakou barvu má klín na české vlajce?', 'modrou', 'zelenou', 'žlutou'],
      ['Na kterém světadíle leží Česko?', 'v Evropě', 'v Asii', 'v Africe'],
    ],
  },
  {
    id: 'strany', ikona: '🧭', nazev: 'Světové strany a mapa', trida: '2.–3. třída',
    zastavky: [
      { nadpis: 'Sever nahoře', pohled: { center: [15.5, 50], zoom: 4 }, text: 'Na mapě bývá sever nahoře, jih dole, východ vpravo a západ vlevo. Pamatuj si: Severní pól je úplně nahoře.' },
      { nadpis: 'Kde vychází Slunce', pohled: { center: [60, 30], zoom: 2 }, vrstvy: ['noc'], text: 'Slunce ráno vychází na východě a večer zapadá na západě. V poledne je u nás na jihu.' },
      { nadpis: 'Barvy na mapě', pohled: { center: [15, 47], zoom: 4.5 }, text: 'Na zeměpisné mapě je voda modrá, nížiny zelené a hory hnědé – čím tmavší hnědá, tím vyšší hory.' },
      { nadpis: 'Měřítko', pohled: { center: [14.42, 50.08], zoom: 8 }, text: 'Mapa je zmenšený obrázek krajiny. Měřítko (vlevo dole) ukazuje, kolik kilometrů ve skutečnosti je jeden kousek na mapě.' },
    ],
    otazky: [
      ['Kde je na mapě obvykle sever?', 'nahoře', 'dole', 'vlevo', 'vpravo'],
      ['Kde ráno vychází Slunce?', 'na východě', 'na západě', 'na severu', 'na jihu'],
      ['Jakou barvou bývá na mapě voda?', 'modrou', 'hnědou', 'zelenou'],
      ['Jakou barvou bývají na mapě hory?', 'hnědou', 'modrou', 'zelenou'],
    ],
  },
  {
    id: 'obdobi', ikona: '🍂', nazev: 'Den, noc a roční období', trida: '1.–3. třída',
    zastavky: [
      { nadpis: 'Den a noc', pohled: CELA_ZEME, vrstvy: ['noc'], text: 'Země se pořád otáčí jako káča. Za jeden den a noc se otočí jednou dokola. Kde je natočená ke Slunci, je den, na druhé straně noc.' },
      { nadpis: 'Rok', pohled: { center: [15, 30], zoom: 1.4 }, text: 'Země zároveň obíhá kolem Slunce. Jeden oběh trvá rok – 365 dní.' },
      { nadpis: 'Roční období', pohled: { center: [15, 40], zoom: 1.8 }, text: 'Zemská osa je nakloněná. V létě je k Slunci natočená naše severní polokoule – dny jsou dlouhé a teplé. V zimě je to naopak.' },
      { nadpis: 'Opačně na jihu', pohled: { center: [135, -25], zoom: 2.4 }, text: 'Když máme my zimu, v Austrálii mají léto. Vánoce tam slaví na pláži!' },
    ],
    otazky: [
      ['Za jak dlouho se Země otočí jednou dokola?', 'za den a noc (24 hodin)', 'za týden', 'za rok'],
      ['Kolik dní má rok?', '365', '100', '30'],
      ['Kdy jsou u nás nejdelší dny?', 'v létě', 'v zimě', 'na podzim'],
      ['Jaké roční období je v Austrálii o našich Vánocích?', 'léto', 'zima', 'jaro'],
    ],
  },
  {
    id: 'voda', ikona: '💧', nazev: 'Voda na Zemi', trida: '2.–3. třída',
    zastavky: [
      { nadpis: 'Modrá planeta', pohled: { center: [-150, 0], zoom: 1.3 }, text: 'Voda pokrývá skoro tři čtvrtiny Země – proto je Země z vesmíru modrá. Většina vody je ale slaná, v mořích a oceánech.' },
      { nadpis: 'Řeka teče do moře', pohled: { center: [12, 52], zoom: 4.6 }, vrstvy: ['reky'], text: 'Řeka začíná pramenem, cestou se do ní vlévají potoky a nakonec doteče do moře. Labe z Česka teče do Severního moře.' },
      { nadpis: 'Koloběh vody', pohled: { center: [14, 48], zoom: 4 }, text: 'Slunce ohřeje vodu, ta se vypaří a vytvoří mraky. Z mraků prší, voda steče do řek a znovu do moře. Pořád dokola.' },
      { nadpis: 'Led a sníh', pohled: { center: [-40, 72], zoom: 2.6 }, text: 'Sladká voda je i zamrzlá – v ledovcích, v Grónsku a v Antarktidě. Kdyby celý ten led roztál, moře by stouplo o desítky metrů.' },
    ],
    otazky: [
      ['Jakou část Země pokrývá voda?', 'skoro tři čtvrtiny', 'polovinu', 'desetinu'],
      ['Kam nakonec doteče řeka?', 'do moře', 'do hor', 'do lesa'],
      ['Odkud se berou mraky?', 'z vypařené vody', 'z kouře', 'z písku'],
      ['Do kterého moře teče Labe?', 'do Severního', 'do Černého', 'do Rudého'],
    ],
  },
  {
    id: 'kontinenty-mali', ikona: '🧸', nazev: 'Světadíly pro nejmenší', trida: '1. třída',
    zastavky: [
      { nadpis: 'Evropa', pohled: { center: [15, 50], zoom: 3.2 }, text: 'Tady v Evropě bydlíme my. Je to malý světadíl, ale žije v něm hodně lidí a je tu spousta hradů.' },
      { nadpis: 'Asie', pohled: { center: [95, 40], zoom: 2.3 }, text: 'Asie je největší světadíl. Žijí tu pandy, tygři a stojí tu nejvyšší hora světa – Mount Everest.' },
      { nadpis: 'Afrika', pohled: { center: [20, 3], zoom: 2.5 }, text: 'V Africe žijí lvi, sloni a žirafy. Je tu velká poušť Sahara a dlouhá řeka Nil.' },
      { nadpis: 'Amerika', pohled: { center: [-80, 15], zoom: 1.8 }, text: 'Amerika má dvě části – Severní a Jižní. V Jižní Americe roste největší prales na světě.' },
      { nadpis: 'Austrálie', pohled: { center: [134, -25], zoom: 3 }, text: 'V Austrálii skáčou klokani a na stromech spí koaly.' },
      { nadpis: 'Antarktida', pohled: { center: [0, -80], zoom: 2.2 }, text: 'Antarktida je celá pod ledem. Je tu velká zima a žijí tu tučňáci.' },
    ],
    otazky: [
      ['Na kterém světadílu bydlíme?', 'v Evropě', 'v Africe', 'v Austrálii'],
      ['Kde skáčou klokani?', 'v Austrálii', 'v Evropě', 'v Antarktidě'],
      ['Který světadíl je celý pod ledem?', 'Antarktida', 'Afrika', 'Asie'],
      ['Který světadíl je největší?', 'Asie', 'Evropa', 'Austrálie'],
    ],
  },
  {
    id: 'vesmir-zeme', ikona: '🌞', nazev: 'Země a vesmír', trida: '2.–3. třída',
    zastavky: [
      { nadpis: 'Země je planeta', pohled: { center: [15, 30], zoom: 1.3 }, text: 'Země je planeta – velká koule, která letí vesmírem. Je to jediná planeta, o které víme, že je na ní život.' },
      { nadpis: 'Den a noc', pohled: { center: [15, 20], zoom: 1.4 }, vrstvy: ['noc'], text: 'Země se otáčí kolem své osy. Jedno otočení trvá den – na straně ke Slunci je den, na druhé straně noc.' },
      { nadpis: 'Rok', pohled: { center: [15, 20], zoom: 1.4 }, text: 'Země obíhá kolem Slunce. Jeden oběh trvá rok – 365 dní. Proto se střídají roční období.' },
      { nadpis: 'Měsíc', pohled: { center: [15, 20], zoom: 1.4 }, text: 'Kolem Země obíhá Měsíc. Oběhne ji asi za měsíc – proto se to tak jmenuje. Slunce je hvězda, která nám svítí a hřeje.' },
    ],
    otazky: [
      ['Za jak dlouho oběhne Země kolem Slunce?', 'za rok', 'za den', 'za týden'],
      ['Proč se střídá den a noc?', 'Země se otáčí', 'Slunce zhasíná', 'Měsíc zakrývá Slunce'],
      ['Co je Slunce?', 'hvězda', 'planeta', 'měsíc'],
      ['Co obíhá kolem Země?', 'Měsíc', 'Slunce', 'Mars'],
    ],
  },
  {
    id: 'buzola', ikona: '🧭', nazev: 'Mapa a buzola', trida: '4. třída',
    zastavky: [
      { nadpis: 'Světové strany', pohled: { center: [15.5, 49.8], zoom: 6 }, text: 'Sever, jih, východ a západ. Na mapě je sever skoro vždycky nahoře, jih dole, východ vpravo a západ vlevo.' },
      { nadpis: 'Buzola', pohled: { center: [15.5, 49.8], zoom: 6 }, text: 'Buzola má magnetickou střelku, která ukazuje na sever. Když na buzolu otočíš i mapu, víš, kam jít.' },
      { nadpis: 'Podle Slunce', pohled: { center: [15.5, 49.8], zoom: 6 }, text: 'Slunce vychází na východě, v poledne je u nás na jihu a zapadá na západě.' },
      { nadpis: 'Polárka', pohled: { center: [0, 85], zoom: 2.5 }, text: 'V noci najdeš sever podle Polárky – hvězdy, která stojí skoro přesně nad severním pólem.' },
    ],
    otazky: [
      ['Kam ukazuje střelka buzoly?', 'na sever', 'na jih', 'na východ'],
      ['Kde je Slunce v poledne u nás?', 'na jihu', 'na severu', 'na západě'],
      ['Kde Slunce vychází?', 'na východě', 'na západě', 'na severu'],
      ['Která hvězda v noci ukazuje sever?', 'Polárka', 'Sirius', 'Slunce'],
    ],
  },
  {
    id: 'podnebi', ikona: '🌦️', nazev: 'Podnebné pásy a počasí', trida: '5. třída',
    zastavky: [
      { nadpis: 'Počasí a podnebí', pohled: { center: [15.5, 49.8], zoom: 5.5 }, text: 'Počasí je to, jak je venku teď – prší, svítí, fouká. Podnebí je, jaké počasí bývá na místě obvykle, během mnoha let.' },
      { nadpis: 'Tropický pás', pohled: { center: [-60, -3], zoom: 3 }, graf: { mesto: 'Singapur', stat: 'SGP' }, text: 'U rovníku je teplo celý rok a často prší. Rostou tu deštné pralesy, třeba v Amazonii.' },
      { nadpis: 'Subtropy', pohled: { center: [15, 28], zoom: 3 }, graf: { mesto: 'Káhira', stat: 'EGY' }, text: 'Kolem obratníků je horko a sucho – leží tu pouště jako Sahara. U Středozemního moře jsou horká léta a mírné zimy.' },
      { nadpis: 'Mírný pás', pohled: { center: [15.5, 49.8], zoom: 4 }, graf: { mesto: 'Praha', stat: 'CZE' }, text: 'V mírném pásu leží Česko. Máme čtyři roční období – jaro, léto, podzim a zimu.' },
      { nadpis: 'Studený pás', pohled: { center: [-40, 72], zoom: 2.6 }, text: 'U pólů je zima většinu roku. Grónsko a Antarktidu pokrývá silný led.' },
    ],
    otazky: [
      ['Ve kterém podnebném pásu leží Česko?', 'v mírném', 'v tropickém', 've studeném'],
      ['Kde je teplo celý rok a hodně prší?', 'u rovníku v tropech', 'u pólů', 'v Alpách'],
      ['Co je počasí?', 'jaké je venku právě teď', 'průměr za mnoho let', 'mapa světa'],
      ['Kde je nejchladnější podnebí?', 'u pólů', 'u rovníku', 'u Středozemního moře'],
    ],
  },
  {
    id: 'obyvatele', ikona: '👨‍👩‍👧', nazev: 'Obyvatelé Česka', trida: '5. třída',
    zastavky: [
      { nadpis: 'Kolik nás je', pohled: { center: [15.5, 49.8], zoom: 6 }, text: 'V Česku žije asi 11 milionů lidí. Na celém světě je to přes 8 miliard.' },
      { nadpis: 'Praha', pohled: { center: [14.42, 50.08], zoom: 9.5 }, text: 'Největší město je Praha – žije tu přes 1,3 milionu lidí, skoro každý osmý obyvatel Česka.' },
      { nadpis: 'Další velká města', pohled: { center: [16.6, 49.6], zoom: 6.6 }, text: 'Po Praze jsou největší Brno, Ostrava, Plzeň a Liberec.' },
      { nadpis: 'Kde žije lidí málo', pohled: { center: [13.6, 49.0], zoom: 8 }, text: 'Nejméně lidí na kilometr čtvereční žije na horách a v lesích – třeba na Šumavě. Nejvíc ve městech.' },
    ],
    otazky: [
      ['Kolik lidí zhruba žije v Česku?', 'asi 11 milionů', 'asi 1 milion', 'asi 100 milionů'],
      ['Které město v Česku je největší?', 'Praha', 'Brno', 'Ostrava'],
      ['Které je druhé největší město Česka?', 'Brno', 'Plzeň', 'Liberec'],
      ['Kde v Česku žije nejméně lidí na km²?', 'na Šumavě', 'v Praze', 'v Brně'],
    ],
  },
  {
    id: 'doprava-prumysl', ikona: '🚢', nazev: 'Doprava a průmysl', trida: '6. třída',
    zastavky: [
      { nadpis: 'Lodě s kontejnery', pohled: { center: [121.9, 30.9], zoom: 7 }, text: 'Většinu zboží na světě vozí obří lodě v kontejnerech – plechových bednách stejné velikosti. Největší kontejnerový přístav světa je Šanghaj v Číně, ročně jím projdou desítky milionů kontejnerů.' },
      { nadpis: 'Průplavy zkracují cestu', pohled: { center: [32.35, 30.6], zoom: 6 }, text: 'Suezský průplav spojuje Středozemní a Rudé moře. Lodě z Evropy do Asie díky němu nemusí obeplouvat celou Afriku. Panamský průplav zase spojuje Atlantský a Tichý oceán.' },
      { nadpis: 'Vlakem přes celé Rusko', pohled: { center: [100, 55], zoom: 2.6 }, text: 'Transsibiřská magistrála z Moskvy do Vladivostoku je nejdelší železnice světa – měří přes 9 000 km a vlak po ní jede asi týden.' },
      { nadpis: 'Rychlovlaky', pohled: { center: [137.5, 35.5], zoom: 5.5 }, text: 'V Japonsku jezdí rychlovlaky šinkansen rychlostí až 320 km/h. Nejdelší síť rychlotratí na světě má Čína.' },
      { nadpis: 'Letadla', pohled: { center: [-84.43, 33.64], zoom: 10 }, text: 'Nejrušnějším letištěm světa je Atlanta v USA – za rok tu projde přes sto milionů cestujících. Letadlem se vozí hlavně lidé a drahé nebo spěšné zboží.' },
      { nadpis: 'Elektřina z vody', pohled: { center: [111.0, 30.82], zoom: 8 }, text: 'Největší elektrárna světa je přehrada Tři soutěsky na řece Jang-c’-ťiang v Číně. U nás vyrábějí nejvíc elektřiny jaderné elektrárny Temelín a Dukovany a uhelné elektrárny.' },
      { nadpis: 'Průmysl v Česku', pohled: { center: [15.6, 50.0], zoom: 6.4 }, text: 'Česko je země aut: v Mladé Boleslavi vyrábí Škoda Auto, další velké automobilky jsou v Kolíně a v Nošovicích. Na Ostravsku se dřív těžilo hodně uhlí a vyrábělo železo a ocel.' },
    ],
    otazky: [
      ['Čím se po světě převáží nejvíc zboží?', 'loděmi v kontejnerech', 'letadly', 'nákladními auty'],
      ['Která dvě moře spojuje Suezský průplav?', 'Středozemní a Rudé', 'Černé a Baltské', 'Severní a Karibské'],
      ['Kudy vede Transsibiřská magistrála?', 'z Moskvy do Vladivostoku', 'z Paříže do Madridu', 'z Pekingu do Šanghaje'],
      ['Ve kterém městě vyrábí auta Škoda?', 'v Mladé Boleslavi', 'v Liberci', 'v Jihlavě'],
      ['Ve které zemi je největší elektrárna světa?', 'v Číně', 'v USA', 'v Česku'],
    ],
  },
  {
    id: 'hory-sopky', ikona: '🌋', nazev: 'Jak vznikají hory a sopky', trida: '6. třída',
    zastavky: [
      { nadpis: 'Desky zemské kůry', pohled: { center: [20, 20], zoom: 1.4 }, vrstvy: ['desky'], text: 'Povrch Země je rozlámaný na obří desky. Pohybují se o pár centimetrů za rok – zhruba tak rychle, jako rostou nehty.' },
      { nadpis: 'Himálaj', pohled: { center: [85, 29], zoom: 4.5 }, text: 'Indická deska naráží do asijské a zvedá Himálaj. Proto je tu nejvyšší hora světa a hory pořád trochu rostou.' },
      { nadpis: 'Andy', pohled: { center: [-70, -20], zoom: 3.4 }, text: 'Oceánská deska se tu podsouvá pod Jižní Ameriku. Vznikly tak Andy plné sopek.' },
      { nadpis: 'Island', pohled: { center: [-19, 64.9], zoom: 5 }, text: 'Na Islandu se dvě desky od sebe vzdalují. Ostrov se pomalu roztahuje a z prasklin vytéká láva.' },
      { nadpis: 'Havaj', pohled: { center: [-155.5, 19.6], zoom: 6 }, text: 'Havajské ostrovy vznikly nad horkou skvrnou – místem, kde se k povrchu dere žhavé magma.' },
      { nadpis: 'Zemětřesení právě teď', pohled: { center: [160, 10], zoom: 1.3 }, vrstvy: ['desky', 'zemetreseni'], text: 'Na mapě jsou skutečná zemětřesení z posledních dní (data USGS). Všimni si, že se kroužky řadí podél okrajů desek – nejvíc kolem Tichého oceánu, v takzvaném Ohnivém kruhu.' },
    ],
    otazky: [
      ['Jak vznikl Himálaj?', 'srážkou dvou desek', 'vybuchla sopka', 'vyhloubila ho řeka'],
      ['Kde se desky od sebe vzdalují?', 'na Islandu', 'v Česku', 'v Himálaji'],
      ['Co jsou desky zemské kůry?', 'obří kusy povrchu Země', 'mraky', 'oceány'],
      ['Proč vznikly sopky na Havaji?', 'nad horkou skvrnou', 'kvůli ledovcům', 'kvůli větru'],
      ['Kde je nejvíc zemětřesení?', 'na okrajích desek', 'uprostřed oceánů', 'na pólech'],
    ],
  },
  {
    id: 'plan', ikona: '🗺️', nazev: 'Mapa a plán obce', trida: '3. třída',
    zastavky: [
      { nadpis: 'Plán', pohled: { center: [14.4207, 50.087], zoom: 16 }, text: 'Plán je mapa malého místa – třeba náměstí nebo obce. Je na něm vidět každá ulice, náměstí i řeka. Takhle vypadá Staroměstské náměstí v Praze shora.' },
      { nadpis: 'Ulice a značky', pohled: { center: [14.4207, 50.087], zoom: 15 }, text: 'Na plánu se kreslí značky: kostel křížkem, nádraží, škola, park zeleně. Co která značka znamená, vysvětluje legenda.' },
      { nadpis: 'Od plánu k mapě', pohled: { center: [14.45, 50.07], zoom: 11 }, text: 'Když se oddálíme, vidíme celé město. Domy už nejsou vidět jednotlivě – mapa je víc zmenšená, má jiné měřítko.' },
      { nadpis: 'Tvoje obec', pohled: { center: [15.5, 49.8], zoom: 6.6 }, text: 'Najdi si na glóbu svou obec – stačí napsat její jméno do hledání. Přibliž ji a podívej se, jak vypadá tvoje ulice z výšky.' },
    ],
    otazky: [
      ['Jak se jmenuje mapa malého místa, třeba obce?', 'plán', 'glóbus', 'atlas'],
      ['Co vysvětluje, co znamenají značky na mapě?', 'legenda', 'měřítko', 'kompas'],
      ['Na plánu obce je vidět…', 'každá ulice', 'jen hlavní města', 'celá Evropa'],
      ['Když se mapa víc zmenší, vidíme…', 'větší kus krajiny', 'víc podrobností', 'jednotlivé domy'],
    ],
  },
  {
    id: 'eu', ikona: '🇪🇺', nazev: 'Evropská unie', trida: '5.–6. třída',
    zastavky: [
      { nadpis: '27 států', pohled: { center: [12, 50], zoom: 3.4 }, vrstvy: ['staty'], text: 'Evropská unie je společenství 27 evropských států, které úzce spolupracují – lidé z nich můžou volně cestovat, pracovat a studovat v ostatních zemích Unie a obchoduje se tu bez cel.' },
      { nadpis: 'Česko v EU', pohled: { center: [15.5, 49.8], zoom: 5.6 }, text: 'Česko je v Evropské unii od roku 2004 a od roku 2007 i v Schengenském prostoru. Přes hranice s Německem, Polskem, Slovenskem a Rakouskem se proto obvykle jezdí bez kontroly pasů – jen občas tam policie někoho namátkou zastaví.' },
      { nadpis: 'Brusel a Štrasburk', pohled: { center: [4.35, 50.85], zoom: 6.4 }, text: 'Hlavní úřady Unie jsou v Bruselu v Belgii, Evropský parlament zasedá i ve francouzském Štrasburku.' },
      { nadpis: 'Euro', pohled: { center: [8, 47], zoom: 3.8 }, text: 'Jednadvacet zemí Unie platí společnými penězi – eurem. Česko zatím platí korunou. Vlajka EU je modrá s kruhem 12 zlatých hvězd.' },
    ],
    otazky: [
      ['Kolik států má Evropská unie?', '27', '12', '50'],
      ['Od kterého roku je Česko v Evropské unii?', '2004', '1993', '1918'],
      ['Ve kterém městě jsou hlavní úřady EU?', 'v Bruselu', 'v Praze', 'v Londýně'],
      ['Kolik hvězd je na vlajce EU?', '12', '27', '50'],
    ],
  },
  {
    id: 'voda-svet', ikona: '🌊', nazev: 'Řeky a jezera světa', trida: '6. třída',
    zastavky: [
      { nadpis: 'Nil a Amazonka', pohled: { center: [0, 0], zoom: 1.5 }, vrstvy: ['reky'], text: 'Nejdelší řeky světa jsou Nil v Africe a Amazonka v Jižní Americe – obě mají přes 6 400 km. Amazonka má ale nejvíc vody ze všech řek.' },
      { nadpis: 'Velké řeky Asie', pohled: { center: [105, 32], zoom: 3 }, vrstvy: ['reky'], text: 'Jang-c\'-ťiang je nejdelší řeka Asie. Na řece Ganze v Indii stojí posvátné město Váránasí.' },
      { nadpis: 'Kaspické moře a Bajkal', pohled: { center: [75, 48], zoom: 2.6 }, text: 'Kaspické moře je největší jezero světa, Bajkal nejhlubší – je hluboký přes 1,6 km.' },
      { nadpis: 'Velká jezera', pohled: { center: [-84, 45], zoom: 4.2 }, text: 'Na hranici USA a Kanady leží pět Velkých jezer. Mezi Erijským a Ontarijským jezerem padají Niagarské vodopády.' },
    ],
    otazky: [
      ['Která řeka má nejvíc vody na světě?', 'Amazonka', 'Nil', 'Dunaj', 'Vltava'],
      ['Které jezero je nejhlubší na světě?', 'Bajkal', 'Balaton', 'Kaspické moře'],
      ['Na kterém světadíle teče Nil?', 'v Africe', 'v Asii', 'v Americe'],
      ['Jaké vodopády jsou mezi Velkými jezery?', 'Niagarské', 'Viktoriiny', 'Iguaçu'],
    ],
  },
  {
    id: 'pestovani', ikona: '🌾', nazev: 'Co se kde pěstuje', trida: '6.–7. třída',
    zastavky: [
      { nadpis: 'Rýže v Asii', pohled: { center: [105, 20], zoom: 3.2 }, text: 'Rýže roste na zatopených polích – terasách na svazích hor. Nejvíc jí pěstují Čína a Indie a jí ji polovina lidí na světě.' },
      { nadpis: 'Káva a kakao', pohled: { center: [-20, 0], zoom: 1.6 }, text: 'Káva a kakao rostou jen v teplých krajích kolem rovníku. Nejvíc kávy pochází z Brazílie, nejvíc kakaa z Pobřeží slonoviny a Ghany.' },
      { nadpis: 'Pšenice a kukuřice', pohled: { center: [-95, 42], zoom: 3.2 }, text: 'Obilí roste v mírném pásu – na rovinách USA, Kanady, Ukrajiny a Ruska. Z pšenice je mouka na chleba, kukuřice krmí zvířata.' },
      { nadpis: 'Co roste u nás', pohled: { center: [15.5, 49.8], zoom: 6 }, text: 'V Česku se pěstuje pšenice, ječmen (na pivo), řepka (žlutá pole na jaře), kukuřice, brambory a chmel na Žatecku.' },
    ],
    otazky: [
      ['Kde se pěstuje nejvíc rýže?', 'v Asii', 'v Evropě', 'v Austrálii'],
      ['Ze které země pochází nejvíc kávy?', 'z Brazílie', 'z Česka', 'z Norska'],
      ['Kde rostou kakaovníky?', 'v teplých krajích u rovníku', 'v horách Evropy', 'v Arktidě'],
      ['Co se pěstuje na Žatecku?', 'chmel', 'rýže', 'káva'],
    ],
  },
  {
    id: 'globus', ikona: '🌐', nazev: 'Glóbus a mapa', trida: '4.–6. třída',
    zastavky: [
      { nadpis: 'Země je koule', pohled: CELA_ZEME, text: 'Země má tvar koule – na pólech je jen trochu zploštělá. Glóbus je její zmenšený model: ukazuje státy, moře i hory ve správném tvaru a velikosti.' },
      { nadpis: 'Rovník a póly', pohled: { center: [15, 15], zoom: 1.6 }, vrstvy: ['sit'], text: 'Rovník je myšlená čára kolem Země, přesně v půlce mezi severním a jižním pólem. Dělí Zemi na severní a jižní polokouli. Česko leží na severní polokouli.' },
      { nadpis: 'Rovnoběžky a poledníky', pohled: { center: [0, 51.48], zoom: 3.6 }, vrstvy: ['sit'], text: 'Rovnoběžky vedou kolem Země souběžně s rovníkem, poledníky od pólu k pólu. Nultý poledník prochází hvězdárnou v Greenwichi v Londýně. Podle nich se určuje poloha – zeměpisné souřadnice.' },
      { nadpis: 'Mapa', pohled: { center: [-20, 55], zoom: 1.2 }, mercator: true, text: 'Mapa je obrázek Země na rovném papíře. Kouli ale nejde rozložit do roviny bez natažení. Podívej se, jak je Grónsko na téhle mapě obrovské – ve skutečnosti je asi čtrnáctkrát menší než Afrika.' },
    ],
    otazky: [
      ['Jak se jmenuje čára, která dělí Zemi na severní a jižní polokouli?', 'rovník', 'nultý poledník', 'obratník Raka', 'polární kruh'],
      ['Kudy prochází nultý poledník?', 'Londýnem (Greenwich)', 'Prahou', 'Paříží', 'Římem'],
      ['Na které polokouli leží Česko?', 'na severní', 'na jižní'],
      ['Proč je Grónsko na plochých mapách tak velké?', 'kouli nejde rozložit do roviny bez natažení', 'je to největší země světa', 'je na něm hodně ledu'],
    ],
  },
  {
    id: 'zkresleni', ikona: '🗺️', nazev: 'Proč jsou mapy zkreslené', trida: '5.–6. třída',
    zastavky: [
      { nadpis: 'Glóbus je přesný', pohled: CELA_ZEME, text: 'Na glóbu mají státy správný tvar i velikost. Země je koule – a kouli nejde rozložit na rovný papír, aniž by se něco natáhlo nebo roztrhlo.' },
      { nadpis: 'Plochá mapa', pohled: { center: [0, 30], zoom: 1 }, mercator: true, text: 'Na ploché mapě se státy u pólů roztahují. Této mapě se říká Mercatorova – podle Gerharda Mercatora, který ji nakreslil před více než 450 lety.' },
      { nadpis: 'Grónsko, nebo Afrika?', pohled: { center: [-20, 40], zoom: 1.4 }, mercator: true, staty: ['GRL', 'DZA'], text: 'Na ploché mapě vypadá Grónsko skoro tak velké jako celá Afrika. Ve skutečnosti je Afrika asi 14× větší! Grónsko je zhruba stejně velké jako Alžírsko.' },
      { nadpis: 'Na glóbu je to vidět', pohled: { center: [-20, 45], zoom: 1.5 }, staty: ['GRL', 'DZA'], text: 'Na glóbu je pravda vidět hned: Grónsko a Alžírsko jsou podobně velké. Čím blíž k pólu, tím víc plochá mapa státy zvětšuje.' },
      { nadpis: 'Proč ploché mapy používáme', pohled: { center: [15, 30], zoom: 1 }, mercator: true, text: 'Ploché mapy jsou praktické – vejdou se do sešitu, na zeď i do mobilu. Mercatorova mapa ukazuje správné směry, proto ji používali námořníci. Jen pozor na velikosti!' },
    ],
    otazky: [
      ['Kolikrát je Afrika větší než Grónsko?', 'asi 14×', 'jsou stejně velké', 'asi 2×', 'Afrika je menší'],
      ['Kde se na ploché mapě státy nejvíc zvětšují?', 'u pólů', 'u rovníku', 'v Evropě', 'nikde'],
      ['Která mapa ukazuje velikosti států správně?', 'glóbus', 'plochá Mercatorova mapa', 'každá stejně', 'žádná'],
      ['Komu se hodila Mercatorova mapa se správnými směry?', 'námořníkům', 'kosmonautům', 'lyžařům', 'horolezcům'],
    ],
  },
  {
    id: 'mapa-vznik', ikona: '🛰️', nazev: 'Jak vzniká mapa', trida: '4.–5. třída',
    zastavky: [
      { nadpis: 'Snímek z vesmíru', pohled: { center: [14.42, 50.087], zoom: 12 }, podklad: 'satelit', text: 'Družice obíhají Zemi stovky kilometrů vysoko a fotí ji. Na snímku poznáš řeku, parky, ulice i střechy domů – jen nikde nejsou napsané názvy.' },
      { nadpis: 'Z fotky mapa', pohled: { center: [14.42, 50.087], zoom: 12 }, podklad: 'podrobna', text: 'Podle snímků a měření v krajině lidé nakreslí silnice, řeky, lesy a budovy a dopíšou názvy. Tuhle mapu kreslí dobrovolníci z celého světa – jmenuje se OpenStreetMap.' },
      { nadpis: 'Značky a barvy', pohled: { center: [14.55, 49.98], zoom: 10 }, podklad: 'podrobna', text: 'Mapa mluví značkami a barvami: modrá je voda, zelená les nebo park, tlustší čáry jsou větší silnice. Co znamená která značka, vysvětluje legenda.' },
      { nadpis: 'Výška krajiny', pohled: { center: [15.5, 49.8], zoom: 6.3 }, vrstvy: ['vyska'], text: 'Výšku krajiny ukazují barvy: zelená jsou nížiny, žlutá a hnědá kopce a hory, bílá nejvyšší štíty a modrá moře. Najdi Krkonoše a Šumavu – jsou dohněda.' },
      { nadpis: 'Měřítko', pohled: { center: [15.5, 49.8], zoom: 6 }, podklad: 'politicka', text: 'Mapa je zmenšená krajina. Měřítko říká, kolikrát je zmenšená: 1 : 1 000 000 znamená, že 1 cm na mapě je ve skutečnosti 10 km.' },
      { nadpis: 'Glóbus a mapa', pohled: CELA_ZEME, text: 'Země je kulatá, a tak ji nejvěrněji ukazuje glóbus. Na rovném papíře se musí trochu natáhnout – proto na mapě vypadá Grónsko větší, než ve skutečnosti je.' },
    ],
    otazky: [
      ['Co na snímku z družice chybí?', 'názvy míst', 'řeky', 'lesy'],
      ['Kdo kreslí mapu OpenStreetMap?', 'dobrovolníci z celého světa', 'jeden malíř', 'roboti na Měsíci'],
      ['Co vysvětluje legenda mapy?', 'co znamenají značky a barvy', 'kolik je hodin', 'jaké bude počasí'],
      ['Měřítko 1 : 1 000 000 – kolik je 1 cm na mapě ve skutečnosti?', '10 km', '1 km', '100 km'],
    ],
  },
  {
    id: 'meritko', ikona: '📏', nazev: 'Měřítko mapy', trida: '4.–5. třída',
    zastavky: [
      { nadpis: 'Co je měřítko', pohled: { center: [14.42, 50.08], zoom: 9 }, text: 'Mapa je zmenšená krajina. Měřítko vlevo dole ukazuje, kolik měří úsečka na mapě ve skutečnosti – třeba 10 km.' },
      { nadpis: 'Přiblížení', pohled: { center: [14.42, 50.087], zoom: 13 }, text: 'Když mapu přiblížíš, úsečka měřítka znamená menší vzdálenost. Vidíš menší kus krajiny, ale víc podrobností – ulice i domy.' },
      { nadpis: 'Oddálení', pohled: { center: [15.5, 49.8], zoom: 5.6 }, text: 'Když mapu oddálíš, vejde se na obrazovku celé Česko a úsečka měřítka znamená stovky kilometrů.' },
      { nadpis: 'Změř to sám', pohled: { center: [15.5, 49.7], zoom: 6.4 }, mereni: true, text: 'Zapnul jsem pravítko. Klepni na Prahu a pak na Brno – glóbus změří vzdálenost vzdušnou čarou. Vyjde asi 185 km.' },
      { nadpis: 'Měřítko na papíře', pohled: { center: [14.42, 50.08], zoom: 10.5 }, text: 'Na papírových mapách je měřítko číslem. 1 : 100 000 znamená, že 1 cm na mapě je 100 000 cm ve skutečnosti – to je 1 km.' },
    ],
    otazky: [
      ['Co ukazuje měřítko mapy?', 'jak velká je vzdálenost ve skutečnosti', 'kde je sever', 'jak vysoké jsou hory'],
      ['Měřítko 1 : 100 000 – kolik je 1 cm na mapě ve skutečnosti?', '1 km', '100 m', '10 km'],
      ['Když mapu přiblížíš, uvidíš…', 'menší kus krajiny, ale víc podrobností', 'větší kus krajiny', 'celý svět'],
      ['Jak daleko je to z Prahy do Brna vzdušnou čarou?', 'asi 185 km', 'asi 18 km', 'asi 1 850 km'],
    ],
  },
  {
    id: 'pravek-dinosauri', ikona: '🦕', nazev: 'Pravěk a dinosauři', trida: '2.–4. třída',
    zastavky: [
      { nadpis: 'Pangea – jeden velký kontinent', pohled: { center: [10, 10], zoom: 1.4 }, pravek: 250, text: 'Před 250 miliony lety byly skoro všechny pevniny spojené v jeden obří kontinent – Pangeu. Kolem ní byl jediný oceán.' },
      { nadpis: 'Přicházejí dinosauři', pohled: { center: [10, 10], zoom: 1.4 }, pravek: 200, text: 'Pangea se začala trhat a mezi Amerikou a Afrikou vzniká Atlantský oceán. Žijí první dinosauři – zatím menší a rychlí.' },
      { nadpis: 'Obři z jury', pohled: { center: [10, 10], zoom: 1.4 }, pravek: 150, text: 'Žijí obří býložravci brachiosaurus a diplodokus – dlouhým krkem dosáhli až na vršky stromů. Klepni na dinosaura na glóbu.' },
      { nadpis: 'Česko pod mořem', pohled: { center: [15, 45], zoom: 2.4 }, pravek: 100, text: 'V křídě zalilo moře i velkou část Česka. Pískovcové skály v Českém ráji a Českém Švýcarsku jsou z písku, který se usadil na dně tohoto moře.' },
      { nadpis: 'Konec dinosaurů', pohled: { center: [-60, 20], zoom: 1.6 }, pravek: 66, text: 'Před 66 miliony let dopadla do dnešního Mexika obří planetka. Většina dinosaurů vymřela – přežili jen ptáci, jejich potomci.' },
      { nadpis: 'Pevniny se hýbou pořád', pohled: { center: [10, 20], zoom: 1.4 }, pravek: 0, text: 'Pevniny se posouvají i dnes – asi o pár centimetrů za rok, zhruba tak rychle, jako ti rostou nehty.' },
    ],
    otazky: [
      ['Jak se jmenoval obří kontinent, když byly všechny pevniny spojené?', 'Pangea', 'Atlantida', 'Evropa'],
      ['Co se stalo před 66 miliony let?', 'dopadla obří planetka', 'začala stavba pyramid', 'vznikla Sněžka'],
      ['Kteří potomci dinosaurů žijí dodnes?', 'ptáci', 'kočky', 'ryby'],
      ['Jak rychle se pohybují pevniny?', 'jako rostou nehty', 'jako jede auto', 'vůbec se nehýbou'],
    ],
  },
  {
    id: 'skutecne-velikosti', ikona: '📏', nazev: 'Jak velké jsou státy doopravdy', trida: '4.–5. třída',
    zastavky: [
      { nadpis: 'Grónsko na ploché mapě', pohled: { center: [-20, 40], zoom: 1.2 }, mercator: true, staty: ['GRL'], text: 'Na ploché mapě vypadá Grónsko skoro tak velké jako celá Afrika. Je to ale pravda?' },
      { nadpis: 'Grónsko na glóbu', pohled: { center: [-40, 62], zoom: 2.4 }, staty: ['GRL'], text: 'Na glóbu je vidět, že tak obrovské Grónsko není. Plochá mapa nafukuje místa blízko pólů – čím dál od rovníku, tím víc.' },
      { nadpis: 'Grónsko v Africe', pohled: { center: [20, 3], zoom: 2.3 }, porovnej: { stat: 'GRL', kam: [20, 3] }, text: 'Tady je obrys Grónska ve skutečné velikosti, přesunutý do Afriky. Afrika je asi čtrnáctkrát větší! Chyť obrys prstem a přetáhni ho, kam chceš.' },
      { nadpis: 'Rusko přes Jižní Ameriku', pohled: { center: [-60, -15], zoom: 2 }, porovnej: { stat: 'RUS', kam: [-60, -15] }, text: 'Rusko je největší stát světa. Je skoro stejně velké jako celá Jižní Amerika – obrys ji skoro celou zakryje.' },
      { nadpis: 'Česko v Grónsku', pohled: { center: [-40, 70], zoom: 2.8 }, porovnej: { stat: 'CZE', kam: [-40, 72] }, text: 'A teď opačně: obrys Česka v Grónsku. Česko by se do Grónska vešlo asi sedmadvacetkrát.' },
    ],
    otazky: [
      ['Proč vypadá Grónsko na ploché mapě tak velké?', 'plochá mapa nafukuje místa u pólů', 'Grónsko pořád roste', 'je to největší světadíl'],
      ['Kolikrát je Afrika asi větší než Grónsko?', 'asi čtrnáctkrát', 'je stejně velká', 'dvakrát'],
      ['Který stát je největší na světě?', 'Rusko', 'Grónsko', 'Česko'],
      ['Kde jsou velikosti států nejpřesnější?', 'na glóbu', 'na ploché mapě', 'všude stejně'],
    ],
  },
  {
    id: 'hranice-staty', ikona: '🚧', nazev: 'Hranice a státy', trida: '4.–6. třída',
    zastavky: [
      { nadpis: 'Co je stát', pohled: CELA_ZEME, vrstvy: ['hranice'], text: 'Stát je území s vlastní vládou, zákony a hranicemi. Na světě je asi 195 států – největší je Rusko, nejmenší Vatikán.' },
      { nadpis: 'Hranice po horách a řekách', pohled: { center: [1, 42.6], zoom: 5.5 }, vrstvy: ['hranice'], text: 'Hranice často vedou po horách nebo po řekách. Pyreneje oddělují Francii a Španělsko a kus hranice Německa a Polska tvoří řeka Odra.' },
      { nadpis: 'Rovné hranice', pohled: { center: [-100, 49], zoom: 3 }, vrstvy: ['hranice'], text: 'Některé hranice jsou rovné jako podle pravítka. Mezi USA a Kanadou vede dlouhý kus hranice po 49. rovnoběžce. Rovné hranice má i hodně států v Africe – kreslili je evropští dobyvatelé na mapě.' },
      { nadpis: 'Hranice Česka', pohled: { center: [15.3, 49.8], zoom: 6 }, vrstvy: ['hranice'], text: 'Česko má hranici se čtyřmi státy. Do Německa, Polska, Rakouska i na Slovensko se obvykle jezdí bez zastavení – všechny jsou v Schengenském prostoru. Jen občas tam policie namátkou kontroluje.' },
      { nadpis: 'Nejdelší hranice', pohled: { center: [-100, 55], zoom: 2.4 }, vrstvy: ['hranice'], text: 'Nejdelší hranice na světě je mezi Kanadou a Spojenými státy – měří skoro 9 000 kilometrů.' },
      { nadpis: 'Stát uprostřed města', pohled: { center: [12.453, 41.903], zoom: 13 }, staty: ['VAT'], text: 'Vatikán leží uprostřed Říma a jeho hranice je dlouhá jen asi 3 kilometry – obejdeš ji pěšky za necelou hodinu.' },
    ],
    otazky: [
      ['Kolik je na světě přibližně států?', 'asi 195', 'asi 50', 'asi 1 000', 'asi 20'],
      ['Které hory oddělují Francii a Španělsko?', 'Pyreneje', 'Alpy', 'Krkonoše', 'Ural'],
      ['Kde je nejdelší hranice na světě?', 'mezi Kanadou a USA', 'mezi Českem a Německem', 'mezi Francií a Itálií', 'mezi Polskem a Slovenskem'],
      ['Proč se do sousedních států obvykle jezdí bez zastavení na hranici?', 'jsou v Schengenském prostoru', 'hranice tam nejsou', 'jezdí se jen v noci', 'celnice mají dovolenou'],
      ['Který stát leží uprostřed Říma?', 'Vatikán', 'Monako', 'San Marino', 'Malta'],
    ],
  },
  {
    id: 'cestovani', ikona: '🚂', nazev: 'Cestování dřív a dnes', trida: '3.–5. třída',
    zastavky: [
      { nadpis: 'Pěšky a na koni', pohled: { center: [15.5, 49.2], zoom: 6 }, text: 'Dřív se cestovalo pěšky, na koni nebo v kočáře. Z Prahy do Vídně se jelo několik dní a po cestě se spalo v hostincích.' },
      { nadpis: 'Plachetnicí přes oceán', pohled: { center: [-40, 28], zoom: 2 }, text: 'Kryštof Kolumbus plul v roce 1492 od Kanárských ostrovů do Ameriky asi pět týdnů. Dnes letadlo přeletí Atlantský oceán za pár hodin.' },
      { nadpis: 'Přijíždí vlak', pohled: { center: [14.43, 50.08], zoom: 7 }, text: 'V 19. století přišla železnice. První vlak přijel do Prahy v roce 1845 – cesty, které dřív trvaly dny, se zkrátily na hodiny.' },
      { nadpis: 'Autem po dálnici', pohled: { center: [15.5, 49.6], zoom: 6.5 }, text: 'Dnes dojedeš autem z Prahy do Brna po dálnici D1 asi za dvě hodiny.' },
      { nadpis: 'Letadlem', pohled: { center: [-30, 45], zoom: 1.6 }, text: 'Letadlem doletíš z Prahy do New Yorku asi za devět hodin. Kolem celého světa by let trval necelé dva dny.' },
      { nadpis: 'Nejrychleji ve vesmíru', pohled: CELA_ZEME, text: 'Nejrychleji cestují kosmonauti: Mezinárodní vesmírná stanice ISS oběhne celou Zemi asi za 90 minut.' },
    ],
    otazky: [
      ['Jak dlouho plul Kolumbus od Kanárských ostrovů do Ameriky?', 'asi 5 týdnů', 'asi 5 hodin', 'asi 5 let', 'asi 5 dní'],
      ['Za jak dlouho oběhne ISS celou Zemi?', 'asi za 90 minut', 'asi za den', 'asi za týden', 'asi za rok'],
      ['Kdy přijel do Prahy první vlak?', 'v roce 1845', 'v roce 1492', 'v roce 1969', 'v roce 2000'],
      ['Jak dlouho se jede autem z Prahy do Brna?', 'asi 2 hodiny', 'asi 2 dny', 'asi 20 minut', 'asi 2 týdny'],
      ['Co z toho je nejrychlejší?', 'vesmírná stanice', 'letadlo', 'vlak', 'kůň'],
    ],
  },
  {
    id: 'ochrana-prirody', ikona: '♻️', nazev: 'Ochrana přírody', trida: '3.–5. třída',
    zastavky: [
      { nadpis: 'Ohrožená zvířata', pohled: CELA_ZEME, vrstvy: ['ohrozena'], text: 'Některých zvířat na světě zbývá jen málo – třeba tygrů, nosorožců nebo orangutanů. Ohrožuje je kácení lesů, lov a znečištění.' },
      { nadpis: 'Pralesy mizí', pohled: { center: [-62, -4], zoom: 3.4 }, text: 'Deštné pralesy jsou domovem většiny zvířat a rostlin na Zemi. Každý rok jich ale kus zmizí kvůli polím a těžbě dřeva.' },
      { nadpis: 'Plasty v moři', pohled: { center: [-140, 32], zoom: 2.5 }, text: 'V Tichém oceánu se točí obrovská oblast plná kousků plastu. Želvy a ptáci si je pletou s potravou.' },
      { nadpis: 'Národní parky v Česku', pohled: { center: [15.3, 49.8], zoom: 6 }, vrstvy: ['chranene'], text: 'V Česku jsou čtyři národní parky: Krkonoše, Šumava, Podyjí a České Švýcarsko. Pátý, Křivoklátsko, se teprve připravuje. Parky chrání nejcennější přírodu – v nejvzácnějších místech se chodí jen po značených cestách.' },
      { nadpis: 'Co můžu dělat já', pohled: { center: [14.42, 50.09], zoom: 10 }, text: 'Třídit odpad: plasty do žlutého kontejneru, papír do modrého, sklo do zeleného (čiré do bílého). Šetřit vodou, zhasínat a nevyhazovat jídlo.' },
    ],
    otazky: [
      ['Do jaké barvy kontejneru patří plast?', 'do žlutého', 'do modrého', 'do zeleného', 'do hnědého'],
      ['Do jaké barvy kontejneru patří papír?', 'do modrého', 'do žlutého', 'do zeleného', 'do bílého'],
      ['Kolik národních parků má Česko?', '4', '1', '12', '20'],
      ['Proč jsou plasty v moři nebezpečné?', 'zvířata si je pletou s potravou', 'barví vodu do modra', 'jsou moc těžké', 'nejsou nebezpečné'],
      ['Kde je největší deštný prales?', 'v Amazonii', 'v Česku', 'na Sahaře', 'v Grónsku'],
    ],
  },
  {
    id: 'svetadily', ikona: '🌍', nazev: 'Světadíly a oceány', trida: '4.–6. třída',
    zastavky: [
      { nadpis: 'Světadíly', pohled: CELA_ZEME, vrstvy: ['svetadily'], text: 'Pevninu dělíme na světadíly: Evropu, Asii, Afriku, Ameriku, Austrálii a Oceánii a Antarktidu. Ameriku někdy počítáme jako jeden světadíl, jindy jako dva – Severní a Jižní.' },
      { nadpis: 'Největší a nejmenší', pohled: { center: [90, 40], zoom: 1.5 }, vrstvy: ['svetadily'], text: 'Největší světadíl je Asie – zabírá skoro třetinu pevniny Země. Nejmenší je Austrálie a Oceánie.' },
      { nadpis: 'Oceány', pohled: { center: [-160, 0], zoom: 1.2 }, text: 'Oceány jsou čtyři velké: Tichý (největší), Atlantský, Indický a Severní ledový (nejmenší). Moře kolem Antarktidy se někdy počítá jako pátý – Jižní oceán.' },
      { nadpis: 'Antarktida', pohled: { center: [0, -75], zoom: 1.6 }, text: 'Antarktida u jižního pólu je skoro celá pokrytá ledem, místy silným přes 4 kilometry. Nežijí tam stálí obyvatelé, jen vědci na stanicích.' },
    ],
    otazky: [
      ['Který světadíl je největší?', 'Asie', 'Afrika', 'Evropa', 'Antarktida'],
      ['Který oceán je největší?', 'Tichý', 'Atlantský', 'Indický', 'Severní ledový'],
      ['Na kterém světadílu leží Česko?', 'v Evropě', 'v Asii', 'v Africe', 'v Americe'],
      ['Který světadíl je skoro celý pokrytý ledem?', 'Antarktida', 'Evropa', 'Austrálie', 'Afrika'],
    ],
  },
  {
    id: 'pasy', ikona: '🌡️', nazev: 'Teplotní pásy', trida: '6. třída',
    zastavky: [
      { nadpis: 'Slunce nesvítí všude stejně', pohled: CELA_ZEME, vrstvy: ['pasy'], text: 'Kolem rovníku dopadají sluneční paprsky skoro kolmo a hřejí nejvíc. Čím blíž k pólům, tím šikměji dopadají a tím je chladněji. Podle toho se Země dělí na teplotní pásy.' },
      { nadpis: 'Tropický pás', pohled: { center: [20, 0], zoom: 1.6 }, vrstvy: ['pasy'], text: 'Mezi obratníkem Raka a obratníkem Kozoroha je tropický pás – horko je tam celý rok a roční období se poznají spíš podle dešťů.' },
      { nadpis: 'Mírné pásy', pohled: { center: [15, 48], zoom: 2.2 }, vrstvy: ['pasy'], text: 'Mezi obratníky a polárními kruhy jsou mírné pásy. V tom severním leží i Česko – střídá se u nás jaro, léto, podzim a zima.' },
      { nadpis: 'Polární pásy', pohled: { center: [0, 75], zoom: 1.6 }, vrstvy: ['pasy'], text: 'Za polárními kruhy jsou polární pásy. V létě tam slunce nezapadá (polární den) a v zimě nevyjde (polární noc).' },
    ],
    otazky: [
      ['Ve kterém teplotním pásu leží Česko?', 'v mírném', 'v tropickém', 'v polárním'],
      ['Kde je horko celý rok?', 'kolem rovníku', 'u pólů', 've střední Evropě'],
      ['Jak se jmenuje čára, která ohraničuje tropický pás na severu?', 'obratník Raka', 'rovník', 'polární kruh', 'nultý poledník'],
      ['Co je polární den?', 'slunce celý den nezapadá', 'slunce vůbec nevyjde', 'den trvá přesně 12 hodin'],
    ],
  },
  {
    id: 'cas', ikona: '🕐', nazev: 'Den, noc a čas', trida: '4.–6. třída',
    zastavky: [
      { nadpis: 'Den a noc', pohled: { center: [15, 20], zoom: 1.5 }, vrstvy: ['noc'], text: 'Země se jednou za den otočí kolem své osy. Tam, kam svítí Slunce, je den, na druhé straně noc. Stín noci se po Zemi pořád posouvá.' },
      { nadpis: 'Rok', pohled: CELA_ZEME, text: 'Kolem Slunce oběhne Země jednou za rok – za 365 dní a skoro 6 hodin. Proto máme každý čtvrtý rok přestupný s 29. únorem.' },
      { nadpis: 'Časová pásma', pohled: { center: [60, 30], zoom: 1.4 }, vrstvy: ['pasma'], text: 'Když je u nás poledne, v Japonsku je večer a v Americe teprve ráno. Proto je Země rozdělená na časová pásma a v každém mají hodiny jinak.' },
      { nadpis: 'Stín a Slunce', pohled: { center: [14.42, 50.087], zoom: 6 }, text: 'Čím výš je Slunce na obloze, tím kratší je stín. V poledne je stín nejkratší a ukazuje k severu – podle stínu lidé dřív poznávali čas na slunečních hodinách. Zkus to venku: v Objevuj najdeš úkol „📏 Změř stín“ a glóbus ti spočítá, jak vysoko je Slunce.' },
    ],
    otazky: [
      ['Za jak dlouho se Země otočí kolem své osy?', 'za jeden den', 'za rok', 'za měsíc', 'za hodinu'],
      ['Za jak dlouho Země oběhne kolem Slunce?', 'za rok', 'za den', 'za týden', 'za sto let'],
      ['Když je v Praze poledne, je v Tokiu…', 'večer', 'ráno', 'taky poledne'],
      ['Proč má Země časová pásma?', 'Slunce svítí v různých místech v jinou dobu', 'každý stát si vybral jiný čas', 'kvůli rychlosti letadel'],
      ['Kdy je stín nejkratší?', 'v poledne', 'ráno', 'večer'],
    ],
  },
  {
    id: 'cesko', ikona: '🇨🇿', nazev: 'Česko a sousedé', trida: '4. třída',
    zastavky: [
      { nadpis: 'Kde leží Česko', pohled: { center: [15.5, 49.8], zoom: 4 }, staty: ['CZE'], text: 'Česko leží uprostřed Evropy a nemá moře. Hlavním městem je Praha. Je to vnitrozemský stát.' },
      { nadpis: 'Naši sousedé', pohled: { center: [15.5, 50], zoom: 4.2 }, staty: ['DEU', 'POL', 'SVK', 'AUT'], text: 'Česko sousedí se čtyřmi státy: na západě a severu s Německem, na severu s Polskem, na východě se Slovenskem a na jihu s Rakouskem. Nejdelší hranici máme s Německem.' },
      { nadpis: 'Čechy, Morava a Slezsko', pohled: { center: [15.6, 49.8], zoom: 6.2 }, vrstvy: ['kraje'], text: 'Česko se skládá ze tří historických zemí: Čech na západě, Moravy na východě a části Slezska na severovýchodě.' },
    ],
    otazky: [
      ['S kolika státy Česko sousedí?', '4', '3', '5', '6'],
      ['Který z těchto států NENÍ soused Česka?', 'Maďarsko', 'Polsko', 'Rakousko', 'Slovensko'],
      ['Má Česko moře?', 'nemá', 'má'],
      ['S kterým státem má Česko nejdelší hranici?', 's Německem', 's Polskem', 's Rakouskem', 'se Slovenskem'],
    ],
  },
  {
    id: 'symboly', ikona: '🇨🇿', nazev: 'Státní symboly České republiky', trida: '3.–5. třída',
    zastavky: [
      { nadpis: 'Sedm státních symbolů', pohled: { center: [15.5, 49.8], zoom: 6 }, text: 'Česká republika má sedm státních symbolů: velký a malý státní znak, státní barvy, státní vlajku, vlajku prezidenta republiky, státní pečeť a státní hymnu. Stanoví je Ústava.' },
      { nadpis: 'Státní vlajka a barvy', pohled: { center: [14.4005, 50.0905], zoom: 15 }, text: 'Vlajka má nahoře bílý pruh, dole červený a od žerdi modrý klín, který sahá do poloviny vlajky. Bílá, červená a modrá jsou i státní barvy. Vlajku máme od roku 1920 – byla to vlajka Československa a Česko si ji v roce 1993 ponechalo.' },
      { nadpis: 'Velký a malý státní znak', pohled: { center: [16.2, 49.8], zoom: 6.3 }, text: 'Velký znak má čtyři pole: dvakrát stříbrného dvouocasého lva v červeném poli za Čechy, orlici s červeno-stříbrnou šachovnicí v modrém poli za Moravu a černou orlici ve zlatém poli za Slezsko. Malý znak je jen český lev se zlatou korunou.' },
      { nadpis: 'Vlajka prezidenta a pečeť', pohled: { center: [14.4005, 50.0905], zoom: 16 }, text: 'Když je prezident na Pražském hradě, vlaje tu jeho vlajka s heslem „Pravda vítězí“. Státní pečeť má uprostřed velký státní znak s lipovými ratolestmi a kolem nápis Česká republika – opatruje ji prezident.' },
      { nadpis: 'Státní hymna', pohled: { center: [14.4234, 50.0862], zoom: 16 }, text: 'Hymna Kde domov můj zazněla poprvé v roce 1834 v divadelní hře Fidlovačka ve Stavovském divadle v Praze. Hudbu složil František Škroup a slova napsal Josef Kajetán Tyl. Při hymně se stojí.' },
    ],
    otazky: [
      ['Kolik státních symbolů má Česká republika?', 'sedm', 'tři', 'pět', 'deset'],
      ['Jaké heslo je na vlajce prezidenta?', 'Pravda vítězí', 'Kde domov můj', 'Ať žije Česko'],
      ['Které zvíře je v malém státním znaku?', 'dvouocasý lev', 'orel', 'medvěd', 'kůň'],
      ['Kdo složil hudbu české hymny?', 'František Škroup', 'Bedřich Smetana', 'Antonín Dvořák'],
      ['Jaké jsou české státní barvy?', 'bílá, červená a modrá', 'červená, žlutá a zelená', 'modrá a žlutá'],
    ],
  },
  {
    id: 'kraje', ikona: '🗺️', nazev: 'Kraje Česka', trida: '4.–5. třída',
    zastavky: [
      { nadpis: '14 krajů', pohled: { center: [15.6, 49.8], zoom: 6.2 }, vrstvy: ['kraje'], text: 'Česko je rozdělené na 14 krajů. Každý kraj má krajské město, kde sídlí krajský úřad.' },
      { nadpis: 'Praha a Středočeský kraj', pohled: { center: [14.6, 50.0], zoom: 7.2 }, vrstvy: ['kraje'], text: 'Praha je hlavní město a zároveň samostatný kraj. Kolem dokola ji obklopuje Středočeský kraj – největší kraj Česka. Jeho úřad sídlí přímo v Praze.' },
      { nadpis: 'Morava', pohled: { center: [17.2, 49.4], zoom: 6.8 }, vrstvy: ['kraje'], text: 'Na Moravě jsou kraje Jihomoravský (Brno), Zlínský (Zlín), Olomoucký (Olomouc) a Moravskoslezský (Ostrava). Brno je druhé největší město Česka.' },
    ],
    otazky: [
      ['Kolik krajů má Česko?', '14', '10', '13', '16'],
      ['Který kraj obklopuje Prahu?', 'Středočeský', 'Jihočeský', 'Ústecký', 'Plzeňský'],
      ['Které je krajské město Jihomoravského kraje?', 'Brno', 'Zlín', 'Jihlava', 'Olomouc'],
      ['Které město je druhé největší v Česku?', 'Brno', 'Ostrava', 'Plzeň', 'Olomouc'],
    ],
  },
  {
    id: 'reky', ikona: '🏞️', nazev: 'Řeky Česka a tři moře', trida: '4.–5. třída',
    zastavky: [
      { nadpis: 'Střecha Evropy', pohled: { center: [15.5, 50], zoom: 5.6 }, vrstvy: ['reky'], text: 'Česku se říká střecha Evropy: řeky od nás tečou do tří různých moří a skoro všechny u nás i pramení.' },
      { nadpis: 'Labe a Vltava', pohled: { center: [14.4, 50.2], zoom: 6.4 }, vrstvy: ['reky'], text: 'Vltava je nejdelší řeka Česka (430 km). U Mělníka se vlévá do Labe a to teče přes Německo do Severního moře.' },
      { nadpis: 'Odra a Morava', pohled: { center: [17.5, 49.5], zoom: 6.4 }, vrstvy: ['reky'], text: 'Odra pramení v Oderských vrších a teče přes Polsko do Baltského moře. Morava se vlévá do Dunaje a s ním doteče až do Černého moře.' },
    ],
    otazky: [
      ['Do kterého moře teče Labe?', 'do Severního', 'do Baltského', 'do Černého', 'do Středozemního'],
      ['Která řeka je nejdelší v Česku?', 'Vltava', 'Labe', 'Morava', 'Odra'],
      ['Do které řeky se vlévá Morava?', 'do Dunaje', 'do Labe', 'do Odry', 'do Vltavy'],
      ['Do kolika moří tečou řeky z Česka?', 'do tří', 'do jednoho', 'do dvou', 'do pěti'],
    ],
  },
  {
    id: 'hory', ikona: '⛰️', nazev: 'Hory Česka', trida: '4.–5. třída',
    zastavky: [
      { nadpis: 'Sněžka', pohled: { center: [15.74, 50.74], zoom: 8.5 }, text: 'Nejvyšší hora Česka je Sněžka v Krkonoších – měří 1 603 metrů. Krkonoše jsou naše nejvyšší pohoří a je tu nejstarší národní park.' },
      { nadpis: 'Hory po obvodu', pohled: { center: [15.5, 49.8], zoom: 5.8 }, text: 'Čechy jsou ze všech stran obklopené horami: Šumava na jihozápadě, Krušné hory na severozápadě, Krkonoše na severu. Na Moravě jsou Jeseníky s Pradědem (1 491 m) a Beskydy.' },
      { nadpis: 'Šumava', pohled: { center: [13.6, 48.95], zoom: 7.6 }, text: 'Šumava je naše největší národní park. Pramení tu Vltava a jsou tu ledovcová jezera, rašeliniště a hluboké lesy.' },
    ],
    otazky: [
      ['Jak se jmenuje nejvyšší hora Česka?', 'Sněžka', 'Praděd', 'Lysá hora', 'Plechý'],
      ['Ve kterých horách leží Sněžka?', 'v Krkonoších', 'na Šumavě', 'v Beskydech', 'v Jeseníkách'],
      ['Jak vysoká je Sněžka?', '1 603 m', '1 203 m', '2 003 m', '803 m'],
      ['Kde pramení Vltava?', 'na Šumavě', 'v Krkonoších', 'v Beskydech', 'v Krušných horách'],
    ],
  },
  {
    id: 'znacky', ikona: '🥾', nazev: 'Turistické značky', trida: '2.–4. třída',
    zastavky: [
      { nadpis: 'Značky v lese', pohled: { center: [15.5, 49.8], zoom: 6.2 }, text: 'Česko má jednu z nejhustších sítí značených turistických cest na světě – přes 40 tisíc kilometrů. Značky malují dobrovolníci z Klubu českých turistů.' },
      { nadpis: 'První cesta českých turistů', pohled: { center: [14.41, 49.85], zoom: 11 }, text: 'Klub českých turistů vyznačil svou první cestu v roce 1889 – vedla ze Štěchovic ke Svatojánským proudům na Vltavě.' },
      { nadpis: 'Tři pruhy', pohled: { center: [15.5, 49.8], zoom: 6.2 }, text: 'Turistická značka má tři pruhy: nahoře a dole bílý a uprostřed barevný – červený, modrý, zelený nebo žlutý. Bílé pruhy pomáhají, aby byla značka vidět i za šera.' },
      { nadpis: 'Co znamenají barvy', pohled: { center: [15.62, 50.74], zoom: 10 }, text: 'Červená značí dlouhé a hřebenové cesty – třeba po hřebeni Krkonoš. Modrá vede k důležitým místům, zelená po okolí a žlutá jsou kratší spojky.' },
      { nadpis: 'Rozcestník', pohled: { center: [15.74, 50.736], zoom: 13 }, text: 'Na rozcestí stojí rozcestník se směrovkami: na každé je cíl, barva cesty a kolik kilometrů je to tam pěšky.' },
      { nadpis: 'Naučné stezky a lyžařské trasy', pohled: { center: [15.5, 49.8], zoom: 6.2 }, text: 'Naučnou stezku poznáš podle šikmého zeleného pruhu na bílém čtverci – po cestě jsou tabule s vyprávěním. Lyžařské trasy se v zimě značí oranžově.' },
    ],
    otazky: [
      ['Kolik pruhů má turistická značka?', 'tři', 'dva', 'čtyři', 'jeden'],
      ['Jakou barvu mají horní a dolní pruh značky?', 'bílou', 'černou', 'červenou', 'žlutou'],
      ['Která barva značí dlouhé a hřebenové cesty?', 'červená', 'žlutá', 'zelená', 'modrá'],
      ['Co je na směrovce rozcestníku?', 'cíl a kolik kilometrů to je', 'jméno lesníka', 'předpověď počasí'],
      ['Kdy vyznačil Klub českých turistů svou první cestu?', 'v roce 1889', 'v roce 1989', 'v roce 1789', 'v roce 1945'],
    ],
  },
  {
    id: 'mesta', ikona: '🏘️', nazev: 'Města a vesnice – proč vznikla tam, kde jsou', trida: '3.–4. třída',
    zastavky: [
      { nadpis: 'Proč u řeky', pohled: { center: [15.5, 49.8], zoom: 6.2 }, vrstvy: ['reky'], text: 'Většina měst vznikla u řek. Řeka dávala vodu na pití i pro zvířata, poháněla mlýny a po vodě se dalo vozit zboží.' },
      { nadpis: 'Praha a brod', pohled: { center: [14.415, 50.087], zoom: 12.5 }, text: 'Praha vyrostla u brodu – mělkého místa, kde se dala Vltava přejít. Křížily se tu obchodní cesty a nad řekou stály hrady: Pražský hrad a Vyšehrad.' },
      { nadpis: 'Plzeň a čtyři řeky', pohled: { center: [13.38, 49.745], zoom: 11.5 }, text: 'Plzeň založil král Václav II. tam, kde se stékají čtyři řeky: Mže, Radbuza, Úhlava a Úslava. Dál už teče jedna – Berounka.' },
      { nadpis: 'České Budějovice', pohled: { center: [14.474, 48.975], zoom: 12.5 }, text: 'České Budějovice založil král Přemysl Otakar II. na soutoku Vltavy a Malše. Mají jedno z největších náměstí v Česku – čtvercové, jako na šachovnici.' },
      { nadpis: 'Kutná Hora – město stříbra', pohled: { center: [15.268, 49.948], zoom: 12.5 }, text: 'Některá města vyrostla kvůli pokladům pod zemí. V Kutné Hoře se těžilo stříbro a z malé osady se stalo jedno z nejbohatších měst v zemi.' },
      { nadpis: 'Karlovy Vary – město pramenů', pohled: { center: [12.87, 50.226], zoom: 12.5 }, text: 'Karlovy Vary vznikly kvůli horkým pramenům. Lidé sem jezdili léčit se a z vesnice vyrostlo lázeňské město.' },
      { nadpis: 'Vesnice', pohled: { center: [15.2, 49.6], zoom: 9 }, text: 'Vesnice jsou menší než města. Lidé tu dřív hlavně hospodařili na polích a chovali zvířata. Uprostřed vesnice bývá náves s rybníkem, kaplí nebo lípou.' },
    ],
    otazky: [
      ['Proč vznikla spousta měst u řek?', 'kvůli vodě, mlýnům a dopravě zboží', 'protože u řek nefouká', 'protože tam nebyly stromy'],
      ['Co je brod?', 'mělké místo, kde se dá řeku přejít', 'kamenný most', 'velká loď'],
      ['Proč vyrostla Kutná Hora?', 'kvůli stříbru', 'kvůli moři', 'kvůli sopce'],
      ['Kolik řek se stéká v Plzni?', 'čtyři', 'dvě', 'žádná', 'deset'],
      ['Proč vznikly Karlovy Vary?', 'kvůli horkým pramenům', 'kvůli zlatu', 'kvůli letišti'],
    ],
  },
  {
    id: 'chranene', ikona: '🌲', nazev: 'Chráněná území Česka', trida: '4.–6. třída',
    zastavky: [
      { nadpis: 'Proč chráníme přírodu', pohled: { center: [15.5, 49.8], zoom: 5.8 }, vrstvy: ['chranene'], text: 'Některá místa jsou tak vzácná, že je chrání zákon: žijí tam ohrožená zvířata a rostliny nebo jsou tam krásné skály, lesy a mokřady. Největší chráněná území jsou národní parky – Česko má čtyři – a chráněné krajinné oblasti (CHKO), kterých je přes 25.' },
      { nadpis: 'Krkonošský národní park', pohled: { center: [15.65, 50.72], zoom: 9.3 }, vrstvy: ['chranene'], text: 'Krkonošský národní park je nejstarší – vznikl v roce 1963. Leží v něm Sněžka, nejvyšší hora Česka, a na hřebenech roste tundra s rostlinami, které jinak najdeš až daleko na severu.' },
      { nadpis: 'Národní park Šumava', pohled: { center: [13.6, 48.95], zoom: 8.6 }, vrstvy: ['chranene'], text: 'Šumava je největší národní park. Pokrývají ji hluboké lesy, rašeliniště a ledovcová jezera. Žije tu rys ostrovid – největší kočkovitá šelma u nás.' },
      { nadpis: 'Národní park Podyjí', pohled: { center: [15.85, 48.84], zoom: 10 }, vrstvy: ['chranene'], text: 'Podyjí je nejmenší národní park. Řeka Dyje se tu klikatí hlubokým údolím na hranici s Rakouskem a na druhém břehu hned navazuje rakouský národní park Thayatal.' },
      { nadpis: 'Národní park České Švýcarsko', pohled: { center: [14.35, 50.88], zoom: 10.3 }, vrstvy: ['chranene'], text: 'České Švýcarsko je nejmladší národní park – vznikl v roce 2000. Z pískovce tu voda a vítr vymodelovaly soutěsky, skalní věže a Pravčickou bránu, největší skalní bránu v Evropě.' },
      { nadpis: 'Chráněné krajinné oblasti', pohled: { center: [16.72, 49.37], zoom: 9.5 }, vrstvy: ['chranene'], text: 'CHKO chrání krajinu, ve které lidé žijí a hospodaří. Třeba v Moravském krasu voda vyhloubila přes tisíc jeskyní a propast Macocha, na Třeboňsku jsou rybníky a mokřady a na Pálavě vápencové kopce s rostlinami, které mají rády teplo.' },
      { nadpis: 'Jak se chovat v přírodě', pohled: { center: [15.5, 49.8], zoom: 6.3 }, text: 'V chráněném území chodíme jen po značených cestách, netrháme rostliny, nerušíme zvířata a odpadky si odneseme domů. Na nejvzácnějších místech národních parků se nesmí ani sejít z cesty.' },
    ],
    otazky: [
      ['Kolik národních parků má Česko?', 'čtyři', 'dva', 'šest', 'deset'],
      ['Který národní park je nejstarší?', 'Krkonošský', 'Šumava', 'Podyjí', 'České Švýcarsko'],
      ['Která šelma žije na Šumavě?', 'rys ostrovid', 'lev', 'tygr', 'lední medvěd'],
      ['Ve kterém národním parku je Pravčická brána?', 'České Švýcarsko', 'Podyjí', 'Krkonošský', 'Šumava'],
      ['Co v chráněném území smíme?', 'chodit po značených cestách', 'trhat vzácné květiny', 'krmit divoká zvířata', 'nechat tam odpadky'],
    ],
  },
  {
    id: 'praha', ikona: '🏙️', nazev: 'Praha – hlavní město', trida: '3.–5. třída',
    zastavky: [
      { nadpis: 'Hlavní město na Vltavě', pohled: { center: [14.43, 50.07], zoom: 10.5 }, text: 'Praha je hlavní a největší město Česka – žije tu skoro 1,4 milionu lidí. Městem protéká Vltava a přes ni vede mnoho mostů a lávek.' },
      { nadpis: 'Pražský hrad', pohled: { center: [14.4005, 50.0905], zoom: 15.5 }, text: 'Pražský hrad je sídlo prezidenta republiky a jeden z největších hradních areálů na světě. Uprostřed stojí katedrála svatého Víta, ve které jsou uložené české korunovační klenoty.' },
      { nadpis: 'Karlův most', pohled: { center: [14.4114, 50.0865], zoom: 16 }, text: 'Kamenný Karlův most začal stavět Karel IV. v roce 1357. Je dlouhý přes 500 metrů a zdobí ho asi třicet soch svatých.' },
      { nadpis: 'Staroměstský orloj', pohled: { center: [14.4207, 50.087], zoom: 16.5 }, text: 'Orloj na Staroměstské radnici ukazuje čas už od roku 1410. Každou celou hodinu se v okénkách ukážou apoštolové a kostlivec zazvoní zvonkem.' },
      { nadpis: 'Vyšehrad', pohled: { center: [14.418, 50.0645], zoom: 15.5 }, text: 'Na skále nad Vltavou stojí Vyšehrad, kde podle pověsti sídlila kněžna Libuše. Na zdejším hřbitově jsou pohřbení slavní Češi, třeba skladatelé Bedřich Smetana a Antonín Dvořák.' },
      { nadpis: 'Petřínská rozhledna', pohled: { center: [14.3951, 50.0835], zoom: 15.5 }, text: 'Rozhledna na Petříně z roku 1891 vypadá jako zmenšená Eiffelova věž z Paříže. Na vyhlídku vede 299 schodů a je odtud vidět celá Praha.' },
    ],
    otazky: [
      ['Kdo začal stavět Karlův most?', 'Karel IV.', 'Josef II.', 'Přemysl Otakar II.', 'Jiří z Poděbrad'],
      ['Co se ukáže na orloji každou celou hodinu?', 'apoštolové', 'rytíři', 'draci', 'králové'],
      ['Které věži se podobá Petřínská rozhledna?', 'Eiffelově věži v Paříži', 'šikmé věži v Pise', 'Big Benu v Londýně'],
      ['Kdo sídlí na Pražském hradě?', 'prezident republiky', 'starosta Prahy', 'papež', 'král'],
      ['Kterou řekou protéká Praha?', 'Vltava', 'Morava', 'Odra', 'Dunaj'],
    ],
  },
  {
    id: 'sousede-cr', ikona: '🤝', nazev: 'Sousedé Česka', trida: '3.–5. třída',
    zastavky: [
      { nadpis: 'Čtyři sousedé', pohled: { center: [15.5, 49.8], zoom: 5.2 }, staty: ['DEU', 'POL', 'SVK', 'AUT'], text: 'Česko sousedí se čtyřmi státy: Německem, Polskem, Slovenskem a Rakouskem. K moři nemáme – Česko je vnitrozemský stát.' },
      { nadpis: 'Německo', pohled: { center: [10.4, 51.1], zoom: 4.6 }, staty: ['DEU'], text: 'Německo je náš největší soused a máme s ním nejdelší hranici. Hlavní město je Berlín, mluví se německy – ahoj se řekne „Hallo“. Typické jsou preclíky a klobásy.' },
      { nadpis: 'Polsko', pohled: { center: [19.1, 52], zoom: 4.6 }, staty: ['POL'], text: 'Polsko leží na severu, za Krkonošemi. Hlavní město je Varšava a polština je češtině hodně podobná – ahoj se řekne „Cześć“ (čti češć). Typické jídlo jsou pirohy.' },
      { nadpis: 'Slovensko', pohled: { center: [19.7, 48.7], zoom: 5.4 }, staty: ['SVK'], text: 'Se Slovenskem jsme byli do konce roku 1992 jeden stát – Československo. Hlavní město je Bratislava a slovenštině rozumíme skoro celé. Nejvyšší hory jsou Tatry, typické jídlo bryndzové halušky.' },
      { nadpis: 'Rakousko', pohled: { center: [14.5, 47.6], zoom: 5.2 }, staty: ['AUT'], text: 'Rakousko je na jihu. Hlavní město je Vídeň a mluví se tu německy. Jsou tu vysoké Alpy, kde se lyžuje. Typický je vídeňský řízek a Sachrův dort.' },
    ],
    otazky: [
      ['S kolika státy sousedí Česko?', '4', '3', '5', '6'],
      ['Jaké je hlavní město Slovenska?', 'Bratislava', 'Košice', 'Vídeň', 'Budapešť'],
      ['Jakým jazykem se mluví v Rakousku?', 'německy', 'rakousky', 'maďarsky', 'italsky'],
      ['Se kterým sousedem jsme byli do roku 1992 jeden stát?', 'se Slovenskem', 's Polskem', 's Rakouskem', 's Německem'],
      ['Se kterým státem má Česko nejdelší hranici?', 's Německem', 's Polskem', 's Rakouskem', 'se Slovenskem'],
      ['Kde se jedí bryndzové halušky?', 'na Slovensku', 'v Polsku', 'v Německu', 'v Rakousku'],
      ['Jaké je hlavní město Polska?', 'Varšava', 'Krakov', 'Gdaňsk', 'Vratislav'],
    ],
  },
  {
    id: 'rostliny-pasy', ikona: '🌴', nazev: 'Rostliny a podnebné pásy', trida: '5.–6. třída',
    zastavky: [
      { nadpis: 'Pásy kolem Země', pohled: { center: [0, 20], zoom: 1.6 }, text: 'Země má podnebné pásy: u rovníku je teplo celý rok, směrem k pólům je chladněji. Podle toho tu rostou jiné rostliny.' },
      { nadpis: 'Tropický deštný prales', pohled: { center: [-62, -4], zoom: 3.4 }, text: 'U rovníku je teplo a prší skoro každý den. Rostou tu obrovské stromy, liány a orchideje – nejvíc rostlin a zvířat na Zemi. Největší je Amazonský prales.' },
      { nadpis: 'Savana', pohled: { center: [34.8, -2.3], zoom: 4.5 }, text: 'Kde se střídá období dešťů a sucha, je savana – tráva a jednotlivé stromy, třeba baobab nebo akácie. Žijí tu žirafy, sloni a lvi.' },
      { nadpis: 'Poušť', pohled: { center: [12, 23], zoom: 3.4 }, text: 'V poušti skoro neprší. Rostliny šetří vodou: v amerických pouštích kaktusy, na Sahaře rostou datlovníky v oázách.' },
      { nadpis: 'Středomoří', pohled: { center: [14, 40], zoom: 4 }, text: 'U Středozemního moře jsou horká suchá léta a mírné deštivé zimy. Rostou tu olivovníky, citroníky a vinná réva.' },
      { nadpis: 'Mírný pás – Česko', pohled: { center: [15.3, 49.8], zoom: 5.5 }, text: 'V Česku jsou čtyři roční období. Rostou tu listnaté lesy (buky, duby) i jehličnaté (smrky, borovice) – listnatým stromům na podzim opadá listí.' },
      { nadpis: 'Tajga', pohled: { center: [100, 60], zoom: 3 }, text: 'Na severu Ruska a Kanady je tajga – obrovské jehličnaté lesy. Zima je tu dlouhá a mrazivá.' },
      { nadpis: 'Tundra a ledové pustiny', pohled: { center: [-40, 72], zoom: 2.8 }, text: 'Ještě dál na sever je tundra bez stromů – jen mechy, lišejníky a nízké keříky. Grónsko a Antarktidu pokrývá led.' },
    ],
    otazky: [
      ['Kde roste nejvíc rostlin a žije nejvíc zvířat?', 'v tropickém deštném pralese', 'v poušti', 'v tundře', 'v tajze'],
      ['Co roste v tajze?', 'jehličnaté stromy', 'palmy', 'kaktusy', 'olivovníky'],
      ['Kde rostou olivovníky?', 'u Středozemního moře', 'v tundře', 'v tajze', 'v Grónsku'],
      ['Proč jsou u rovníku pralesy?', 'je tam teplo a hodně prší', 'je tam celý rok zima', 'skoro tam neprší', 'je tam pořád tma'],
      ['Kolik ročních období je v Česku?', 'čtyři', 'dvě', 'jedno', 'šest'],
      ['Co roste v tundře?', 'mechy a lišejníky', 'obří stromy', 'banánovníky', 'kaktusy'],
    ],
  },
  {
    id: 'vyska', ikona: '⛰️', nazev: 'Nadmořská výška a vrstevnice', trida: '4.–6. třída',
    zastavky: [
      { nadpis: 'Nadmořská výška', pohled: { center: [15.3, 49.8], zoom: 6.3 }, text: 'Výška hor a měst se měří od hladiny moře – říká se jí nadmořská výška. Praha leží asi 200 metrů nad mořem, vrchol Sněžky 1 603 metrů.' },
      { nadpis: 'Nížiny', pohled: { center: [15.2, 50.15], zoom: 8 }, text: 'Nížiny jsou rovné kraje nízko nad mořem, většinou do 200 metrů. V Česku je to třeba Polabí kolem Labe nebo jižní Morava. Bývají tu pole a velká města.' },
      { nadpis: 'Pahorkatiny a vrchoviny', pohled: { center: [15.6, 49.5], zoom: 8 }, text: 'Většinu Česka tvoří kopcovité pahorkatiny a vrchoviny – třeba Českomoravská vrchovina mezi Čechami a Moravou.' },
      { nadpis: 'Hory ve 3D', pohled: { center: [15.74, 50.73], zoom: 12.5, pitch: 65, bearing: 200 }, vrstvy: ['teren'], text: 'Hory se zvedají vysoko nad okolní krajinu. Krkonoše se Sněžkou jsou nejvyšší hory Česka – ve 3D je vidět, jak jsou svahy strmé.' },
      { nadpis: 'Vrstevnice', pohled: { center: [15.74, 50.73], zoom: 13 }, text: 'Na turistické mapě se výška kreslí vrstevnicemi – čarami, které spojují místa ve stejné výšce. Kde jsou čáry blízko u sebe, je svah prudký; kde daleko, je terén mírný.' },
      { nadpis: 'Nejníž v Česku', pohled: { center: [14.2453, 50.8747], zoom: 12 }, text: 'Nejnižší místo Česka je u Hřenska, kde Labe opouští republiku – jen asi 115 metrů nad mořem.' },
      { nadpis: 'Barvy na mapě', pohled: { center: [15, 50], zoom: 4 }, text: 'Na fyzické mapě znamená zelená nížiny, žlutá a světle hnědá vyšší kopce a tmavě hnědá vysoké hory. Modrá je voda – čím tmavší, tím hlubší.' },
    ],
    otazky: [
      ['Od čeho se měří nadmořská výška?', 'od hladiny moře', 'od středu Země', 'od nejvyšší hory', 'od Prahy'],
      ['Co znamená, když jsou vrstevnice blízko u sebe?', 'svah je prudký', 'je tam rovina', 'teče tam řeka', 'je tam město'],
      ['Jak vysoká je Sněžka?', '1 603 m', '603 m', '2 603 m', '163 m'],
      ['Kde je nejnižší místo Česka?', 'u Hřenska na Labi', 'na Sněžce', 'v Praze', 'u Brna'],
      ['Jakou barvou bývají na fyzické mapě nížiny?', 'zelenou', 'tmavě hnědou', 'fialovou', 'černou'],
    ],
  },
  {
    id: 'evropa', ikona: '🏰', nazev: 'Evropa', trida: '5.–6. třída',
    zastavky: [
      { nadpis: 'Evropa', pohled: { center: [15, 52], zoom: 2.6 }, text: 'Evropa je druhý nejmenší světadíl, ale žije v ní hodně lidí. Na východě ji od Asie odděluje pohoří Ural.' },
      { nadpis: 'Největší a nejmenší', pohled: { center: [20, 48], zoom: 3 }, staty: ['UKR', 'VAT'], text: 'Největší stát, který leží celý v Evropě, je Ukrajina. Nejmenší stát Evropy i celého světa je Vatikán uprostřed Říma.' },
      { nadpis: 'Hory a řeky', pohled: { center: [25, 46], zoom: 3 }, text: 'Nejvyšší hora Alp je Mont Blanc (skoro 4 810 m), nejvyšší hora Evropy je Elbrus na Kavkaze (5 642 m). Nejdelší evropská řeka je Volha.' },
    ],
    otazky: [
      ['Který stát je nejmenší na světě?', 'Vatikán', 'Monako', 'Lucembursko', 'Malta'],
      ['Jak se jmenuje nejvyšší hora Alp?', 'Mont Blanc', 'Elbrus', 'Sněžka', 'Matterhorn'],
      ['Která řeka je nejdelší v Evropě?', 'Volha', 'Dunaj', 'Rýn', 'Labe'],
      ['Které pohoří odděluje Evropu od Asie?', 'Ural', 'Alpy', 'Karpaty', 'Pyreneje'],
    ],
  },
  {
    id: 'afrika', ikona: '🦁', nazev: 'Afrika', trida: '6.–7. třída',
    zastavky: [
      { nadpis: 'Afrika', pohled: { center: [20, 2], zoom: 2.3 }, vrstvy: ['svetadily'], text: 'Afrika je druhý největší světadíl. Prochází jí rovník a leží v ní 54 států – víc než v kterémkoli jiném světadílu.' },
      { nadpis: 'Sahara a Nil', pohled: { center: [22, 23], zoom: 2.8 }, staty: ['EGY'], text: 'Sever Afriky zabírá Sahara, největší horká poušť světa. Přes poušť teče Nil, jedna z nejdelších řek Země (asi 6 650 km). U něj stavěli staří Egypťané pyramidy.' },
      { nadpis: 'Kilimandžáro a savany', pohled: { center: [37.35, -3.07], zoom: 5 }, staty: ['TZA'], text: 'Nejvyšší hora Afriky je Kilimandžáro v Tanzanii (5 895 m). Na vrcholu leží sníh, i když je blízko rovníku. Kolem se táhnou savany, kde žijí sloni, žirafy a lvi.' },
      { nadpis: 'Největší a nejlidnatější', pohled: { center: [5, 20], zoom: 2.8 }, staty: ['DZA', 'NGA'], text: 'Největší africký stát je Alžírsko. Nejvíc lidí žije v Nigérii – přes 200 milionů, skoro dvacetkrát víc než v Česku.' },
    ],
    otazky: [
      ['Jak se jmenuje největší horká poušť světa?', 'Sahara', 'Gobi', 'Kalahari', 'Atacama'],
      ['Která hora je nejvyšší v Africe?', 'Kilimandžáro', 'Mont Blanc', 'Mount Everest', 'Elbrus'],
      ['Která slavná řeka teče Egyptem?', 'Nil', 'Amazonka', 'Dunaj', 'Kongo'],
      ['Který africký stát je největší?', 'Alžírsko', 'Egypt', 'Nigérie', 'Keňa'],
      ['Prochází Afrikou rovník?', 'ano', 'ne'],
    ],
  },
  {
    id: 'asie', ikona: '🐼', nazev: 'Asie', trida: '6.–7. třída',
    zastavky: [
      { nadpis: 'Asie', pohled: { center: [90, 40], zoom: 1.9 }, vrstvy: ['svetadily'], text: 'Asie je největší světadíl. Zabírá skoro třetinu pevniny a žije v ní přes čtyři miliardy lidí – víc než polovina všech lidí na Zemi.' },
      { nadpis: 'Himálaj', pohled: { center: [86.9, 27.99], zoom: 5.2 }, staty: ['NPL'], text: 'V Himálaji stojí nejvyšší hora světa Mount Everest (8 849 m) na hranici Nepálu a Číny. V Himálaji a sousedním Karákóramu je všech 14 hor vyšších než 8 000 metrů.' },
      { nadpis: 'Nejvíc lidí na světě', pohled: { center: [95, 28], zoom: 2.6 }, staty: ['IND', 'CHN'], text: 'Nejvíc lidí na světě žije v Indii a v Číně – v každé z nich přes 1,4 miliardy. Indie Čínu předběhla v roce 2023.' },
      { nadpis: 'Rusko a Bajkal', pohled: { center: [105, 55], zoom: 2.6 }, staty: ['RUS'], text: 'Největší stát světa, Rusko, leží v Evropě i v Asii. Na Sibiři je jezero Bajkal – nejhlubší jezero na Zemi (1 642 m).' },
    ],
    otazky: [
      ['Jak se jmenuje nejvyšší hora světa?', 'Mount Everest', 'K2', 'Kilimandžáro', 'Mont Blanc'],
      ['Který světadíl je největší?', 'Asie', 'Afrika', 'Evropa', 'Amerika'],
      ['Ve kterém státě žije nejvíc lidí na světě?', 'Indie', 'Čína', 'USA', 'Indonésie'],
      ['Které jezero je nejhlubší na Zemi?', 'Bajkal', 'Kaspické moře', 'Viktoriino jezero', 'Lipno'],
      ['V jakém pohoří leží Mount Everest?', 'Himálaj', 'Alpy', 'Andy', 'Ural'],
    ],
  },
  {
    id: 'amerika', ikona: '🦅', nazev: 'Amerika', trida: '6.–7. třída',
    zastavky: [
      { nadpis: 'Amerika', pohled: { center: [-80, 12], zoom: 1.5 }, vrstvy: ['svetadily'], staty: ['PAN'], text: 'Amerika se táhne od Arktidy skoro až k Antarktidě. Dělí se na Severní a Jižní Ameriku – spojuje je úzká Panamská šíje, přes kterou vede Panamský průplav.' },
      { nadpis: 'Severní Amerika', pohled: { center: [-100, 50], zoom: 2.2 }, staty: ['CAN', 'USA'], text: 'Největší stát Ameriky je Kanada – po Rusku druhý největší na světě. Nejvíc lidí žije ve Spojených státech. Na severovýchodě leží Grónsko, největší ostrov světa.' },
      { nadpis: 'Amazonka a prales', pohled: { center: [-60, -5], zoom: 3 }, staty: ['BRA'], text: 'Jižní Ameriku protéká Amazonka, řeka, která nese nejvíc vody na světě. Kolem ní roste největší deštný prales na Zemi. Největší stát Jižní Ameriky je Brazílie.' },
      { nadpis: 'Andy', pohled: { center: [-70, -25], zoom: 2.8 }, staty: ['ARG'], text: 'Podél západního pobřeží se táhnou Andy, nejdelší pohoří na souši (asi 7 000 km). Nejvyšší hora Ameriky je Aconcagua v Argentině (6 961 m).' },
    ],
    otazky: [
      ['Která řeka nese nejvíc vody na světě?', 'Amazonka', 'Nil', 'Mississippi', 'Dunaj'],
      ['Který stát je největší v Americe?', 'Kanada', 'USA', 'Brazílie', 'Mexiko'],
      ['Jak se jmenuje nejdelší pohoří na souši?', 'Andy', 'Himálaj', 'Alpy', 'Skalisté hory'],
      ['Jak se jmenuje největší ostrov světa?', 'Grónsko', 'Madagaskar', 'Island', 'Kuba'],
      ['Co spojuje Severní a Jižní Ameriku?', 'Panamská šíje', 'Beringův průliv', 'Gibraltarský průliv', 'Suezský průplav'],
    ],
  },
  {
    id: 'australie', ikona: '🦘', nazev: 'Austrálie a Oceánie', trida: '6.–7. třída',
    zastavky: [
      { nadpis: 'Nejmenší světadíl', pohled: { center: [150, -22], zoom: 2.4 }, vrstvy: ['svetadily'], staty: ['AUS'], text: 'Austrálie a Oceánie je nejmenší světadíl: pevnina Austrálie a tisíce ostrovů v Tichém oceánu, třeba Nový Zéland, Papua Nová Guinea nebo Fidži. Skoro celý leží na jižní polokouli – když je u nás zima, mají v Austrálii léto.' },
      { nadpis: 'Uluru a outback', pohled: { center: [131.04, -25.34], zoom: 6 }, text: 'Většinu Austrálie zabírá suchá krajina s pouštěmi – Australané jí říkají outback. Uprostřed stojí obří červená skála Uluru, posvátná pro původní obyvatele, Aboridžince.' },
      { nadpis: 'Velký bariérový útes', pohled: { center: [147.7, -18.3], zoom: 5 }, text: 'U severovýchodního pobřeží leží Velký bariérový útes – největší korálový útes na světě. Měří přes 2 000 km a dá se rozeznat i z vesmíru.' },
      { nadpis: 'Zvířata', pohled: { center: [135, -28], zoom: 3 }, staty: ['AUS'], text: 'V Austrálii žijí zvířata, která jinde ve volné přírodě nenajdeš: koaly, vombati nebo ptakopysk, savec, který klade vajíčka. Klokani skáčou ještě na sousední Nové Guineji. Klokan a pták emu jsou i ve státním znaku.' },
    ],
    otazky: [
      ['Který světadíl je nejmenší?', 'Austrálie a Oceánie', 'Evropa', 'Antarktida', 'Afrika'],
      ['Jak se jmenuje obří červená skála uprostřed Austrálie?', 'Uluru', 'Kilimandžáro', 'Matterhorn', 'Fudži'],
      ['Co je Velký bariérový útes?', 'největší korálový útes', 'nejvyšší hora Austrálie', 'nejdelší řeka', 'poušť'],
      ['Které zvíře žije ve volné přírodě v Austrálii?', 'klokan', 'lední medvěd', 'tygr', 'žirafa'],
      ['Jaké roční období je v Austrálii, když je u nás zima?', 'léto', 'zima', 'podzim'],
    ],
  },
  {
    id: 'krajiny', ikona: '🌳', nazev: 'Přírodní krajiny', trida: '6. třída',
    zastavky: [
      { nadpis: 'Deštné pralesy', pohled: { center: [-60, -3], zoom: 2.4 }, vrstvy: ['biomy'], text: 'Kolem rovníku rostou tropické deštné pralesy – prší tam skoro každý den a žije v nich víc druhů zvířat a rostlin než kdekoli jinde.' },
      { nadpis: 'Savany a pouště', pohled: { center: [15, 12], zoom: 2.4 }, vrstvy: ['biomy'], text: 'Dál od rovníku jsou savany – tráva s roztroušenými stromy, kde se střídá období dešťů a sucha. Za nimi leží pouště, kde skoro neprší. Největší horká poušť je Sahara.' },
      { nadpis: 'Lesy, tajga a tundra', pohled: { center: [60, 58], zoom: 2 }, vrstvy: ['biomy'], text: 'V mírném pásu rostou listnaté a smíšené lesy a jsou tu stepi. Na severu Ruska a Kanady je jehličnatá tajga a u Severního ledového oceánu tundra, kde rostou jen mechy, lišejníky a nízké keříky.' },
    ],
    otazky: [
      ['Kde roste tropický deštný prales?', 'kolem rovníku', 'u pólů', 'v Česku'],
      ['Jak se jmenuje jehličnatý les na severu Ruska a Kanady?', 'tajga', 'savana', 'tundra', 'step'],
      ['Která poušť je největší horká poušť?', 'Sahara', 'Gobi', 'Atacama', 'Kalahari'],
      ['Co roste v tundře?', 'mechy, lišejníky a nízké keříky', 'vysoké palmy', 'hluboké jehličnaté lesy'],
    ],
  },
  {
    id: 'oceany', ikona: '🌊', nazev: 'Oceány a moře', trida: '5.–6. třída',
    zastavky: [
      { nadpis: 'Modrá planeta', pohled: CELA_ZEME, vrstvy: ['more'], text: 'Voda pokrývá asi 71 % povrchu Země. Oceány jsou čtyři nebo pět: Tichý, Atlantský, Indický, Severní ledový a někdy se počítá i Jižní oceán kolem Antarktidy.' },
      { nadpis: 'Tichý oceán', pohled: { center: [-160, 5], zoom: 1.6 }, vrstvy: ['more'], text: 'Tichý oceán je největší a nejhlubší. Je v něm Mariánský příkop – nejhlubší místo na Zemi, skoro 11 kilometrů pod hladinou.' },
      { nadpis: 'Atlantský oceán', pohled: { center: [-35, 25], zoom: 2 }, vrstvy: ['more'], text: 'Atlantský oceán odděluje Evropu a Afriku od Ameriky. Přes něj se v roce 1492 plavil Kryštof Kolumbus.' },
      { nadpis: 'Moře kolem Evropy', pohled: { center: [15, 46], zoom: 3.2 }, vrstvy: ['more'], text: 'Moře jsou menší části oceánů u pevniny. U Evropy je Středozemní, Severní, Baltské a Černé moře. Česko moře nemá – nejblíž to máme k Baltskému a Jaderskému moři.' },
    ],
    otazky: [
      ['Kolik povrchu Země pokrývá voda?', 'asi 71 %', 'asi 30 %', 'asi 50 %', 'asi 90 %'],
      ['Který oceán je největší?', 'Tichý', 'Atlantský', 'Indický', 'Severní ledový'],
      ['Kde je nejhlubší místo na Zemi?', 'v Mariánském příkopu', 'v Baltském moři', 'v jezeře Bajkal', 've Středozemním moři'],
      ['Který oceán odděluje Evropu od Ameriky?', 'Atlantský', 'Tichý', 'Indický', 'Jižní'],
      ['Které moře neleží u Evropy?', 'Arabské moře', 'Baltské moře', 'Černé moře', 'Středozemní moře'],
    ],
  },
  {
    id: 'polarni', ikona: '🐧', nazev: 'Polární kraje', trida: '5.–6. třída',
    zastavky: [
      { nadpis: 'Arktida', pohled: { center: [0, 82], zoom: 1.8 }, text: 'Kolem severního pólu je Arktida – hlavně zamrzlý Severní ledový oceán. Žijí tu lední medvědi a tuleni a na pobřeží kolem třeba Inuité.' },
      { nadpis: 'Antarktida', pohled: { center: [0, -82], zoom: 1.6 }, text: 'Antarktida kolem jižního pólu je zamrzlý světadíl. Led je tam místy silný přes 4 kilometry a naměřili tam nejnižší teplotu na Zemi: −89,2 °C.' },
      { nadpis: 'Tučňáci a vědci', pohled: { center: [-58, -63.8], zoom: 4.5 }, text: 'Kolem Antarktidy žijí tučňáci, ale trvale tu nebydlí žádní lidé – jen vědci na výzkumných stanicích. Česká stanice Mendel stojí na ostrově Jamese Rosse.' },
      { nadpis: 'Polární den a noc', pohled: CELA_ZEME, vrstvy: ['noc'], text: 'Za polárním kruhem v létě Slunce celý den nezapadá – to je polární den. V zimě zase celý den nevyjde – polární noc.' },
    ],
    otazky: [
      ['Kde žijí lední medvědi?', 'v Arktidě', 'v Antarktidě', 'v Africe', 'v Austrálii'],
      ['Žijí tučňáci u severního pólu?', 'ne', 'ano'],
      ['Jak se jmenuje česká vědecká stanice v Antarktidě?', 'Mendel', 'Komenský', 'Masaryk', 'Hus'],
      ['Co je polární den?', 'Slunce celý den nezapadá', 'Slunce celý den nevyjde', 'celý den prší'],
      ['Který světadíl je celý pod ledem?', 'Antarktida', 'Evropa', 'Austrálie', 'Afrika'],
    ],
  },
  {
    id: 'lide', ikona: '👨‍👩‍👧', nazev: 'Lidé na Zemi', trida: '6.–7. třída',
    zastavky: [
      { nadpis: 'Kolik nás je', pohled: CELA_ZEME, text: 'Na Zemi žije přes 8 miliard lidí. Před sto lety jich byly asi 2 miliardy.' },
      { nadpis: 'Kde žije nejvíc lidí', pohled: { center: [95, 25], zoom: 2.4 }, staty: ['IND', 'CHN'], text: 'Nejvíc lidí žije v Asii. V Indii a v Číně dohromady skoro tři miliardy – každý třetí člověk na světě.' },
      { nadpis: 'Velkoměsta', pohled: { center: [110, 22], zoom: 2.6 }, text: 'K největším městům světa patří Tokio, Džakarta, Dháka, Šanghaj nebo Dillí – v každém z nich žijí i s okolím desítky milionů lidí. Víc než v celém Česku.' },
      { nadpis: 'Jazyky', pohled: CELA_ZEME, text: 'Na světě se mluví asi 7 000 jazyky. K nejrozšířenějším patří angličtina, čínština, hindština a španělština.' },
    ],
    otazky: [
      ['Kolik lidí žije na Zemi?', 'přes 8 miliard', 'asi 1 miliarda', 'asi 100 milionů', 'přes 50 miliard'],
      ['Na kterém světadílu žije nejvíc lidí?', 'v Asii', 'v Evropě', 'v Africe', 'v Austrálii'],
      ['Kolika jazyky se na světě mluví?', 'asi 7 000', 'asi 70', 'asi 700', 'asi 70 000'],
      ['Který z těchto jazyků patří k nejrozšířenějším na světě?', 'čínština', 'islandština', 'maltština', 'estonština'],
      ['Ve kterých dvou státech žije nejvíc lidí?', 'v Indii a v Číně', 'v Česku a na Slovensku', 'v Kanadě a v Austrálii'],
    ],
  },
  {
    id: 'evropa-cas', ikona: '📜', nazev: 'Jak se měnila mapa Evropy', trida: '5.–7. třída',
    zastavky: [
      { nadpis: 'Římská říše', dejiny: 117, pohled: { center: [15, 44], zoom: 2.4 }, text: 'Před téměř 2 000 lety vládla Římská říše kolem celého Středozemního moře. Na severu ji chránily řeky Rýn a Dunaj – za nimi žili Germáni.' },
      { nadpis: 'Karel Veliký', dejiny: 800, pohled: { center: [8, 47], zoom: 2.8 }, text: 'Franská říše Karla Velikého zabírala velkou část západní a střední Evropy. Roku 800 ho papež korunoval císařem.' },
      { nadpis: 'Karel IV. a Praha', dejiny: 1378, pohled: { center: [13, 49], zoom: 3.2 }, text: 'Za Karla IV. byla Praha sídlem římského císaře. Evropa se skládala z mnoha království, vévodství a knížectví.' },
      { nadpis: 'Napoleon', dejiny: 1812, pohled: { center: [10, 49], zoom: 2.6 }, text: 'Francouzský císař Napoleon ovládl většinu Evropy. Roku 1812 táhl s obrovskou armádou na Rusko – a prohrál.' },
      { nadpis: 'Velké říše', dejiny: 1914, pohled: { center: [20, 48], zoom: 2.6 }, text: 'Před první světovou válkou ovládaly Evropu velké říše: Německé císařství, Rakousko-Uhersko, Ruské impérium a Osmanská říše.' },
      { nadpis: 'Nové státy', dejiny: 1925, pohled: { center: [20, 50], zoom: 2.8 }, text: 'Po první světové válce se říše rozpadly. Vzniklo Československo, Polsko, Jugoslávie a další nové státy.' },
      { nadpis: 'Železná opona', dejiny: 1960, pohled: { center: [18, 50], zoom: 2.6 }, text: 'Po druhé světové válce rozdělila Evropu železná opona: na západě svobodné státy, na východě státy ovládané Sovětským svazem.' },
      { nadpis: 'Evropa dnes', dejiny: 1993, pohled: { center: [18, 50], zoom: 2.6 }, text: 'Sovětský svaz se rozpadl na 15 států, Jugoslávie na několik dalších a Československo na Česko a Slovensko. Mapa Evropy má teď nejvíc států v dějinách.' },
    ],
    otazky: [
      ['Kdy vzniklo Československo?', 'v roce 1918', 'v roce 1648', 'v roce 1812', 'v roce 1993'],
      ['Do které říše patřily české země v roce 1914?', 'Rakousko-Uhersko', 'Ruské impérium', 'Osmanská říše', 'Římská říše'],
      ['Která říše se v roce 1991 rozpadla na 15 států?', 'Sovětský svaz', 'Rakousko-Uhersko', 'Římská říše', 'Franská říše'],
      ['Kdo táhl roku 1812 s armádou na Rusko?', 'Napoleon', 'Karel Veliký', 'Karel IV.', 'Svatopluk'],
      ['Které řeky chránily severní hranici Římské říše?', 'Rýn a Dunaj', 'Vltava a Labe', 'Volha a Don', 'Nil a Kongo'],
    ],
  },
  {
    id: 'vesmir', ikona: '🪐', nazev: 'Sluneční soustava', trida: '4.–6. třída',
    zastavky: [
      { nadpis: 'Země a její sousedé', pohled: { center: [15, 20], zoom: 1.5 }, text: 'Kolem Slunce obíhá osm planet: Merkur, Venuše, Země, Mars, Jupiter, Saturn, Uran a Neptun. Země je třetí od Slunce a jako jediná má tekutou vodu a život.' },
      { nadpis: 'Merkur', planeta: 'merkur', pohled: { center: [0, 5], zoom: 1.6 }, text: 'Merkur je nejmenší planeta a nejblíž Slunci. Nemá skoro žádný vzduch, a tak je plný kráterů – ve dne je tam přes 400 °C, v noci −180 °C.' },
      { nadpis: 'Venuše', planeta: 'venuse', pohled: { center: [0, 5], zoom: 1.6 }, text: 'Venuše je skoro stejně velká jako Země, ale je nejteplejší planetou. Hustý vzduch z oxidu uhličitého drží teplo jako skleník.' },
      { nadpis: 'Měsíc', planeta: 'mesic', pohled: { center: [10, 10], zoom: 1.6 }, text: 'Měsíc obíhá kolem Země a ukazuje nám pořád stejnou stranu. Tmavé skvrny jsou „moře“ ze ztuhlé lávy. V roce 1969 na něm přistáli první lidé.' },
      { nadpis: 'Mars', planeta: 'mars', pohled: { center: [-60, 5], zoom: 1.6 }, text: 'Mars je rudá planeta – barvu mu dává rezavý prach. Má největší sopku Sluneční soustavy, Olympus Mons, a jezdí po něm vozítka ze Země.' },
      { nadpis: 'Jupiter', planeta: 'jupiter', pohled: { center: [0, 5], zoom: 1.6 }, text: 'Jupiter je největší planeta – vešlo by se do něj přes tisíc Zemí. Je to koule plynů a Velká rudá skvrna je bouře větší než celá Země.' },
      { nadpis: 'Saturn', planeta: 'saturn', pohled: { center: [0, 5], zoom: 1.6 }, text: 'Saturn má nádherné prstence z ledu a kamení. Je tak lehký, že by v obřím bazénu plaval.' },
      { nadpis: 'Neptun', planeta: 'neptun', pohled: { center: [0, 5], zoom: 1.6 }, text: 'Neptun je nejvzdálenější planeta – světlo ze Slunce k němu letí přes čtyři hodiny. Fouká na něm nejsilnější vítr ve Sluneční soustavě.' },
    ],
    otazky: [
      ['Která planeta je největší?', 'Jupiter', 'Saturn', 'Země', 'Neptun'],
      ['Která planeta je nejblíž Slunci?', 'Merkur', 'Venuše', 'Mars', 'Země'],
      ['Která planeta je nejteplejší?', 'Venuše', 'Merkur', 'Mars', 'Jupiter'],
      ['Kolik planet obíhá kolem Slunce?', 'osm', 'sedm', 'devět', 'dvanáct'],
      ['Proč je Mars červený?', 'má rezavý prach', 'je na něm láva', 'je moc horký', 'svítí na něj Slunce'],
    ],
  },
  // Dávka 531: lekce k tematickým vrstvám – zastávka sama zapne svou vrstvu (rostliny, okresy, starověk, sporty…).
  {
    id: 'zeme-ceska', ikona: '🛡️', nazev: 'Historické země Česka', trida: '4.–5. třída',
    zastavky: [
      { nadpis: 'Tři země v jednom státě', pohled: { center: [15.6, 49.8], zoom: 6.2 }, vrstvy: ['zeme'], text: 'Česko se skládá ze tří historických zemí: Čech, Moravy a Slezska. Na mapě vidíš hranice mezi nimi. Lidé o sobě dodnes říkají, že jsou z Čech, z Moravy nebo ze Slezska.' },
      { nadpis: 'Čechy', pohled: { center: [14.3, 49.85], zoom: 6.6 }, vrstvy: ['zeme'], text: 'Čechy jsou největší – zabírají asi dvě třetiny Česka. Obklopují je hory: Šumava, Krušné hory, Krkonoše a na hranici s Moravou Českomoravská vrchovina. Hlavním městem Čech je Praha.' },
      { nadpis: 'Morava', pohled: { center: [17, 49.35], zoom: 6.8 }, vrstvy: ['zeme'], text: 'Morava leží na východě a jméno má podle řeky Moravy, která jí protéká. Jejím hlavním městem byla dlouho Olomouc, později Brno. Na jižní Moravě se pěstuje víno a na Slovácku se nosí krásné kroje.' },
      { nadpis: 'Slezsko', pohled: { center: [17.7, 49.95], zoom: 7.6 }, vrstvy: ['zeme'], text: 'České Slezsko je nejmenší. Je to jen kousek velké země Slezsko – většina z ní dnes patří Polsku. Hlavním městem českého Slezska byla Opava. Ostrava leží přesně na hranici Moravy a Slezska, rozděluje ji řeka Ostravice.' },
      { nadpis: 'Země Koruny české', dejiny: 1378, pohled: { center: [15.5, 50.3], zoom: 5.4 }, text: 'Za Karla IV. patřily k Čechám, Moravě a Slezsku ještě Horní a Dolní Lužice. Všem dohromady se říkalo země Koruny české a vládl jim český král.' },
      { nadpis: 'Kraje a země', pohled: { center: [15.6, 49.4], zoom: 7 }, vrstvy: ['zeme', 'kraje'], text: 'Kraje mají jiné hranice než historické země. Kraj Vysočina leží zčásti v Čechách a zčásti na Moravě – Havlíčkův Brod je v Čechách, Jihlava už na Moravě.' },
    ],
    otazky: [
      ['Ze kterých tří historických zemí se skládá Česko?', 'Čechy, Morava a Slezsko', 'Čechy, Slovensko a Lužice', 'Morava, Bavorsko a Slezsko'],
      ['Podle čeho dostala jméno Morava?', 'podle řeky Moravy', 'podle moře', 'podle krále Moravy'],
      ['Která historická země je u nás nejmenší?', 'Slezsko', 'Čechy', 'Morava'],
      ['Které město bylo hlavním městem českého Slezska?', 'Opava', 'Plzeň', 'Jihlava'],
      ['Kterému státu dnes patří většina Slezska?', 'Polsku', 'Rakousku', 'Maďarsku'],
    ],
  },
  {
    id: 'rostliny-chranene', ikona: '🌷', nazev: 'Vzácné rostliny – proč se netrhají', trida: '2.–4. třída',
    zastavky: [
      { nadpis: 'Kytky, které se netrhají', pohled: { center: [15.5, 49.8], zoom: 6.2 }, vrstvy: ['rostlinyCesko'], text: 'Některé rostliny jsou tak vzácné, že je chrání zákon. Nesmí se trhat, vykopávat ani přesazovat na zahrádku. Když utrhneš květ, rostlina nevytvoří semínka – a příští rok tu může chybět.' },
      { nadpis: '🌷 Koniklec na Pálavě', pohled: { center: [16.65, 48.87], zoom: 10 }, vrstvy: ['rostlinyCesko'], text: 'Koniklec velkokvětý má velké fialové chlupaté květy, které kvetou už v březnu. Roste jen na teplých stráních jižní Moravy, nejvíc na Pálavě a v Podyjí. Je silně ohrožený.' },
      { nadpis: '🔔 Jen v Krkonoších', pohled: { center: [15.7, 50.73], zoom: 9.5 }, vrstvy: ['rostlinyCesko'], text: 'Některé rostliny nerostou nikde jinde na světě. Zvonek český a jeřáb sudetský najdeš jen v Krkonoších. Proto se v národním parku chodí jen po cestách.' },
      { nadpis: '🦟 Masožravá rosnatka', pohled: { center: [15.9, 49.63], zoom: 10 }, vrstvy: ['rostlinyCesko'], text: 'V rašeliništích roste rosnatka okrouhlolistá. Na lístcích má lepkavé kapky – muška se na ně přilepí a rosnatka ji stráví. Rašeliniště potřebují hodně vody, a když vyschnou, rosnatka zmizí.' },
      { nadpis: '❄️ Sněženka podsněžník', pohled: { center: [18.1, 49.64], zoom: 9.5 }, vrstvy: ['rostlinyCesko'], text: 'Sněženka kvete jako jedna z prvních jarních kytiček. Dřív rostla skoro všude, ale lidé ji trhali do kytic a vykopávali do zahrádek. Dnes je chráněná. Kytičky si radši vyfoť – fotka vydrží déle než kytice.' },
      { nadpis: 'Jak rostlinám pomoct', pohled: { center: [16.6, 48.85], zoom: 8 }, vrstvy: ['rostlinyCesko', 'chranene'], text: 'Vzácné rostliny nejlépe chrání národní parky a chráněné krajinné oblasti. Pomůžeš i ty: choď po cestách, netrhej chráněné kytky, nešlapej po loukách, kde kvetou, a neodhazuj odpadky.' },
    ],
    otazky: [
      ['Proč se vzácné rostliny netrhají?', 'aby vytvořily semínka a rostly i příští rok', 'protože jsou z plastu', 'protože by se rozbily'],
      ['Kde na světě roste zvonek český?', 'jen v Krkonoších', 'všude v Evropě', 'v Austrálii'],
      ['Co chytá rosnatka na lepkavé lístky?', 'malý hmyz', 'ryby', 'myši'],
      ['Kdy kvete koniklec velkokvětý?', 'brzy na jaře', 'v zimě pod sněhem', 'na podzim'],
      ['Co uděláš, když najdeš vzácnou kytku?', 'vyfotím si ji a nechám ji růst', 'utrhnu ji domů', 'vykopu ji na zahrádku'],
    ],
  },
  {
    id: 'na-kole', ikona: '🚲', nazev: 'Na kole po Česku', trida: '3.–5. třída',
    zastavky: [
      { nadpis: 'Než vyjedeš', pohled: { center: [14.42, 50.09], zoom: 12 }, text: 'Na kolo patří helma – v Česku ji musí mít každý cyklista mladší 18 let. Kolo musí mít dvě brzdy a odrazky, hodí se i zvonek. Za tmy svítí vpředu bílé a vzadu červené světlo.' },
      { nadpis: 'Pravidla na silnici', pohled: { center: [14.47, 50.1], zoom: 14 }, text: 'Cyklista jezdí vpravo, u pravého okraje silnice, a ve skupině jeden za druhým. Když odbočuje, ukáže to rukou. Děti mladší 10 let smějí na silnici jen s někým starším 15 let. Nejbezpečnější jsou cyklostezky, kam auta nesmějí.' },
      { nadpis: 'Podél Labe a Vltavy', pohled: { center: [14.3, 50.1], zoom: 7.4 }, vrstvy: ['cyklostezky'], text: 'Mezinárodní trasa EuroVelo 7 vede u nás podél Labe a Vltavy – od hranic s Německem přes Prahu až na jih Čech. Jede se skoro pořád po rovině kolem vody.' },
      { nadpis: 'Zelená stezka do Vídně', pohled: { center: [15.3, 49.2], zoom: 7 }, vrstvy: ['cyklostezky'], text: 'Greenways Praha – Vídeň vede po klidných silničkách přes jižní Čechy a Moravu – kolem zámků, rybníků a malých měst. Je tak dlouhá, že se jede několik dní.' },
      { nadpis: 'Mezi vinicemi', pohled: { center: [16.75, 48.8], zoom: 9.5 }, vrstvy: ['cyklostezky'], text: 'Na jižní Moravě vedou cyklostezky mezi vinicemi a rybníky – třeba kolem Pálavy, Lednice a Valtic. Je tu teplo, rovina a hodně stezek jen pro kola.' },
      { nadpis: 'Stezka železné opony', pohled: { center: [13.7, 48.9], zoom: 7.5 }, vrstvy: ['cyklostezky'], text: 'EuroVelo 13 vede podél bývalé železné opony. Dřív tu byla přísně střežená hranice a přes ni se nesmělo. Dnes se tu dá klidně projet na kole lesy Šumavy a jižních Čech.' },
    ],
    otazky: [
      ['Do kolika let musí cyklista v Česku nosit helmu?', 'do 18 let', 'do 6 let', 'nemusí nikdy'],
      ['Jakou barvu má zadní světlo na kole?', 'červenou', 'zelenou', 'modrou'],
      ['Po které straně silnice jezdí cyklista?', 'vpravo', 'vlevo', 'uprostřed'],
      ['Kudy vede u nás trasa EuroVelo 7?', 'podél Labe a Vltavy', 'přes Krkonoše na Sněžku', 'podél Odry do Polska'],
      ['Co uděláš, než na kole odbočíš?', 'ukážu to rukou', 'zazvoním třikrát', 'zavřu oči'],
    ],
  },
  {
    id: 'okresy-spz', ikona: '🚗', nazev: 'Okresy a staré SPZ', trida: '4.–6. třída',
    zastavky: [
      { nadpis: 'Kraje a okresy', pohled: { center: [15.5, 49.8], zoom: 6.3 }, vrstvy: ['okresy'], text: 'Česko se dělí na 14 krajů a kraje na menší okresy. Okresů je 76 a k nim ještě hlavní město Praha. Okresy mají většinou jméno podle svého hlavního města – třeba Benešov, Tábor nebo Kutná Hora.' },
      { nadpis: 'Značka podle okresu', pohled: { center: [15.27, 49.95], zoom: 8.5 }, vrstvy: ['okresy'], text: 'Až do roku 2001 začínala poznávací značka auta písmeny okresu. KH znamenalo Kutnou Horu, CK Český Krumlov a BN Benešov. Podle značky se dalo poznat, odkud auto je.' },
      { nadpis: 'Velká města měla víc písmen', pohled: { center: [16.6, 49.2], zoom: 9.5 }, vrstvy: ['okresy'], text: 'Ve velkých městech bylo aut tolik, že jim jedna dvojice písmen nestačila. Brno mělo BM, BS i BZ, Ostrava OS, OT i OV a Praha všechny značky začínající písmenem A.' },
      { nadpis: 'Nové značky podle kraje', pohled: { center: [15.5, 49.8], zoom: 6.3 }, vrstvy: ['kraje'], text: 'Od roku 2001 mají nová auta na značce písmeno kraje – A je Praha, B Jihomoravský kraj, S Středočeský a T Moravskoslezský kraj. Na většině značek je to druhý znak.' },
      { nadpis: 'Hra na cesty', pohled: { center: [14.42, 50.09], zoom: 11 }, vrstvy: ['okresy'], text: 'Staré značky s písmeny okresu pořád platí. Když na cestě potkáš starší auto, zkus podle značky uhodnout, ze kterého okresu přijelo – v Glóbusu na to je i kvíz.' },
    ],
    otazky: [
      ['Na kolik krajů se dělí Česko?', '14', '7', '76'],
      ['Kolik je v Česku okresů (bez Prahy)?', '76', '14', '200'],
      ['Co znamenala stará značka KH?', 'okres Kutná Hora', 'okres Karlovy Vary', 'okres Kladno'],
      ['Které písmeno mají na nových značkách auta z Prahy?', 'A', 'P', 'Z'],
      ['Od kterého roku mají nová auta na značce písmeno kraje?', '2001', '1918', '1993'],
    ],
  },
  {
    id: 'zvirata-prostredi', ikona: '🐾', nazev: 'Zvířata a jejich prostředí', trida: '2.–4. třída',
    zastavky: [
      { nadpis: 'Každé zvíře má svůj domov', pohled: { center: [10, 15], zoom: 1.6 }, vrstvy: ['biomy'], text: 'Barvy na mapě ukazují přírodní krajiny: tmavě zelené jsou deštné pralesy, zelené lesy, žluté savany a stepi, pískové pouště a bílý led. Každé zvíře je přizpůsobené krajině, ve které žije.' },
      { nadpis: '🐪 Poušť', pohled: { center: [10, 24], zoom: 3.4 }, vrstvy: ['biomy', 'zvirata'], text: 'V poušti je horko a skoro neprší. Velbloud vydrží dlouho bez vody a široká chodidla se mu neboří do písku. Malá liška fenek má velké uši – pomáhají jí zbavit se tepla.' },
      { nadpis: '🦜 Deštný prales', pohled: { center: [-62, -4], zoom: 3.6 }, vrstvy: ['biomy', 'zvirata'], text: 'V pralese je teplo a prší skoro každý den. Žije tu nejvíc druhů zvířat na Zemi – papoušci ara, tukani, opice, jaguáři i lenochodi, kteří skoro celý život visí ve stromech.' },
      { nadpis: '🦒 Savana', pohled: { center: [35, -2], zoom: 4 }, vrstvy: ['biomy', 'zvirata'], text: 'Savana je travnatá krajina s roztroušenými stromy. Žirafa dosáhne dlouhým krkem na listy akácií, zebry a pakoně spásají trávu a lvi na ně číhají.' },
      { nadpis: '🦌 Jehličnaté lesy na severu', pohled: { center: [100, 60], zoom: 2.8 }, vrstvy: ['biomy'], text: 'Na severu Evropy, Asie a Ameriky se táhnou obrovské jehličnaté lesy – tajga. Zimy jsou tu dlouhé a mrazivé. Žijí tu losi, medvědi hnědí, vlci a rysi s hustou zimní srstí.' },
      { nadpis: '🐻‍❄️ Led a sníh', pohled: { center: [-40, 75], zoom: 2.6 }, vrstvy: ['biomy', 'zvirata'], text: 'V Arktidě je skoro pořád zima. Lední medvěd má pod bílou srstí černou kůži a silnou vrstvu tuku, která ho hřeje i ve studené vodě. Tučňáci žijí na opačném konci Země – na jižní polokouli.' },
    ],
    otazky: [
      ['Proč má fenek velké uši?', 'aby se zbavil tepla', 'aby lépe létal', 'aby se schoval v trávě'],
      ['Kde žije nejvíc druhů zvířat?', 'v deštném pralese', 'v poušti', 'na ledu'],
      ['Jak se jmenují severské jehličnaté lesy?', 'tajga', 'savana', 'prérie'],
      ['Jakou barvu má kůže ledního medvěda?', 'černou', 'bílou', 'zelenou'],
      ['Co jí žirafa?', 'listy stromů', 'ryby', 'hmyz'],
    ],
  },
  {
    id: 'co-jedi-zvirata', ikona: '🥕', nazev: 'Co jedí zvířata', trida: '2.–3. třída',
    zastavky: [
      { nadpis: '🦓 Býložravci', pohled: { center: [35, -2], zoom: 4 }, vrstvy: ['zvirata'], text: 'Býložravci jedí jen rostliny – trávu, listy, plody nebo kůru. Zebry, žirafy a sloni na savaně se pasou skoro celý den, protože v rostlinách je málo energie.' },
      { nadpis: '🦁 Masožravci', pohled: { center: [36, -1.5], zoom: 5 }, vrstvy: ['zvirata'], text: 'Masožravci loví jiná zvířata. Lev má ostré zuby a drápy a lvice loví společně. Lev nemusí jíst každý den – maso je výživné a jedna velká kořist mu vydrží na několik dní.' },
      { nadpis: '🐗 Všežravci', pohled: { center: [15.5, 49.8], zoom: 6.5 }, text: 'Všežravci jedí rostliny i maso. U nás jsou to třeba divoká prasata nebo jezevci – a taky lidé. Medvěd hnědý spořádá borůvky, kořínky a med, ale i ryby.' },
      { nadpis: '🐼 Jen jedno jídlo', pohled: { center: [103, 31], zoom: 4.5 }, vrstvy: ['zvirata'], text: 'Někteří býložravci jedí skoro jen jednu rostlinu. Panda velká v Číně jí bambus, koala v Austrálii listy eukalyptu. Když jejich rostlina zmizí, nemají co jíst.' },
      { nadpis: '🦭 Potravní řetězec', pohled: { center: [-40, 75], zoom: 2.6 }, text: 'Kdo koho jí? Řasy v moři sežerou drobní korýši, ty ryby, ryby tuleni a tuleně lední medvěd. Takové řadě se říká potravní řetězec – na jeho začátku skoro vždycky bývají rostliny nebo řasy.' },
    ],
    otazky: [
      ['Co jedí býložravci?', 'rostliny', 'maso', 'kamínky'],
      ['Které z těchto zvířat je masožravec?', 'lev', 'zebra', 'koala'],
      ['Jak se říká zvířeti, které jí rostliny i maso?', 'všežravec', 'býložravec', 'masožravec'],
      ['Co jí panda velká?', 'bambus', 'ryby', 'mravence'],
      ['Co bývá na začátku potravního řetězce?', 'rostliny nebo řasy', 'lev', 'lední medvěd'],
    ],
  },
  {
    id: 'vznik-statu', ikona: '🗺️', nazev: 'Jak vznikaly státy', trida: '6.–7. třída',
    zastavky: [
      { nadpis: 'Svět velkých říší', dejiny: 1914, pohled: { center: [20, 20], zoom: 1.6 }, text: 'Před sto lety vypadal svět úplně jinak. Velkou část Afriky a Asie ovládaly evropské říše – Británie, Francie a další. Takovým územím se říká kolonie: vládne jim vzdálený stát.' },
      { nadpis: 'Nezávislost Ameriky', dejiny: 1848, pohled: { center: [-75, 15], zoom: 2 }, text: 'Jako první se od Evropanů odtrhly kolonie v Americe. Spojené státy vyhlásily nezávislost na Británii roku 1776 a o pár desítek let později se osamostatnily i španělské a portugalské kolonie v Jižní Americe.' },
      { nadpis: 'Po první světové válce', dejiny: 1925, pohled: { center: [20, 50], zoom: 3 }, text: 'Na konci první světové války v roce 1918 se rozpadly velké říše ve střední a východní Evropě. Vznikly nové státy – Československo, Polsko, Litva, Lotyšsko, Estonsko nebo pozdější Jugoslávie.' },
      { nadpis: 'Konec kolonií', dejiny: 1960, pohled: { center: [20, 5], zoom: 2.2 }, text: 'Po druhé světové válce získávaly nezávislost kolonie v Asii a Africe. Indie se osamostatnila v roce 1947 a v roce 1960 vzniklo v Africe najednou 17 nových států.' },
      { nadpis: 'Rozpady na konci 20. století', dejiny: 1993, pohled: { center: [40, 52], zoom: 2.4 }, text: 'V roce 1991 se rozpadl Sovětský svaz na 15 států a začala se rozpadat Jugoslávie. 1. ledna 1993 vznikly rozdělením Československa samostatné státy Česko a Slovensko.' },
      { nadpis: 'Nejmladší stát světa', pohled: { center: [30, 7.5], zoom: 4.5 }, staty: ['SDS'], text: 'Nejmladším státem světa je Jižní Súdán. Oddělil se od Súdánu v roce 2011, když lidé v hlasování rozhodli, že chtějí vlastní stát.' },
    ],
    otazky: [
      ['Jak se říká území, kterému vládne vzdálený stát?', 'kolonie', 'okres', 'republika'],
      ['Od koho získaly Spojené státy nezávislost v roce 1776?', 'od Británie', 'od Španělska', 'od Ruska'],
      ['Ve kterém roce vzniklo Československo?', '1918', '1848', '1993'],
      ['Kdy získala nezávislost Indie?', '1947', '1776', '2011'],
      ['Který stát je nejmladší na světě?', 'Jižní Súdán', 'Egypt', 'Česko'],
    ],
  },
  {
    id: 'rok-afriky', ikona: '🌍', nazev: 'Rok Afriky 1960', trida: '6.–7. třída',
    zastavky: [
      { nadpis: 'Afrika plná kolonií', dejiny: 1914, pohled: { center: [18, 3], zoom: 2.6 }, text: 'Kolem roku 1900 si skoro celou Afriku rozdělily evropské státy – hlavně Francie a Británie, ale i Belgie, Portugalsko, Německo a Itálie. Hranice často kreslili od stolu podle pravítka, bez ohledu na to, kde žijí jaké národy.' },
      { nadpis: 'Rok 1960', dejiny: 1960, pohled: { center: [10, 8], zoom: 2.8 }, text: 'V roce 1960 získalo nezávislost 17 afrických států – proto se mu říká Rok Afriky. Čtrnáct z nich byly francouzské kolonie, třeba Senegal, Mali, Pobřeží slonoviny, Čad nebo Madagaskar.' },
      { nadpis: 'Nigérie', pohled: { center: [8, 9.5], zoom: 4.6 }, staty: ['NGA'], text: 'Nigérie se osamostatnila od Británie 1. října 1960. Dnes je to stát s nejvíc obyvateli v Africe – žije tu přes 200 milionů lidí a mluví se tu stovkami jazyků.' },
      { nadpis: 'Kongo', pohled: { center: [23, -3], zoom: 4.2 }, staty: ['COD'], text: 'Belgické Kongo získalo nezávislost 30. června 1960. Dnešní Demokratická republika Kongo je druhý největší stát Afriky a protéká jí mohutná řeka Kongo.' },
      { nadpis: 'Madagaskar', pohled: { center: [46.9, -19], zoom: 4.6 }, staty: ['MDG'], text: 'Ostrov Madagaskar získal nezávislost na Francii 26. června 1960. Žijí tu lemuři a další zvířata, která nenajdeš nikde jinde.' },
      { nadpis: 'Kdo kolonií nebyl', pohled: { center: [15, 8], zoom: 2.8 }, staty: ['ETH', 'LBR'], text: 'Etiopie a Libérie se kolonií nikdy nestaly. Etiopii sice v letech 1936 až 1941 obsadila Itálie, ale pak byla zase svobodná.' },
    ],
    otazky: [
      ['Kolik afrických států získalo nezávislost v roce 1960?', '17', '3', '50'],
      ['Které zemi patřilo nejvíc kolonií, které se v roce 1960 osamostatnily?', 'Francii', 'Česku', 'Švédsku'],
      ['Od které země se osamostatnila Nigérie?', 'od Británie', 'od Francie', 'od Belgie'],
      ['Který africký stát má nejvíc obyvatel?', 'Nigérie', 'Madagaskar', 'Čad'],
      ['Která africká země nikdy nebyla kolonií?', 'Libérie', 'Nigérie', 'Senegal'],
    ],
  },
  {
    id: 'rozpady-statu', ikona: '🧩', nazev: 'Jak se rozpadly velké státy', trida: '6.–7. třída',
    zastavky: [
      { nadpis: 'Rakousko-Uhersko', dejiny: 1914, pohled: { center: [17, 47.5], zoom: 3.6 }, text: 'Před první světovou válkou patřily naše země do Rakouska-Uherska. Byla to velká říše mnoha národů – žili v ní Češi, Slováci, Němci, Maďaři, Poláci, Ukrajinci, Chorvati, Slovinci, Rumuni i Italové.' },
      { nadpis: 'Rok 1918', dejiny: 1925, pohled: { center: [17, 48], zoom: 3.6 }, text: 'Po válce se říše rozpadla. 28. října 1918 vzniklo Československo, samostatné bylo Rakousko i Maďarsko a další území připadla Polsku, Rumunsku, Itálii a Království Srbů, Chorvatů a Slovinců – pozdější Jugoslávii.' },
      { nadpis: 'Sovětský svaz', dejiny: 1960, pohled: { center: [80, 55], zoom: 2 }, text: 'Sovětský svaz byl největší stát na světě – sahal od Baltského moře až k Tichému oceánu. Na konci roku 1991 se rozpadl na 15 samostatných států. Největší z nich je Rusko, dalšími jsou třeba Ukrajina, Kazachstán nebo Estonsko.' },
      { nadpis: 'Jugoslávie', dejiny: 1960, pohled: { center: [18.5, 44], zoom: 4.6 }, text: 'Jugoslávie se rozpadala od roku 1991, bohužel i ve válkách. Vzniklo z ní Slovinsko, Chorvatsko, Bosna a Hercegovina, Srbsko, Černá Hora a Severní Makedonie. Kosovo vyhlásilo nezávislost v roce 2008.' },
      { nadpis: 'Sametový rozvod', dejiny: 1993, pohled: { center: [17, 49.2], zoom: 5.2 }, text: '1. ledna 1993 se Československo rozdělilo na Česko a Slovensko. Stalo se to pokojně, bez boje – proto se tomu říká sametový rozvod. Oba státy jsou dodnes dobří sousedé.' },
    ],
    otazky: [
      ['Do které říše patřily naše země před rokem 1918?', 'do Rakouska-Uherska', 'do Římské říše', 'do Sovětského svazu'],
      ['Kdy vzniklo Československo?', '28. října 1918', '1. ledna 1993', '1. května 2004'],
      ['Na kolik států se rozpadl Sovětský svaz?', '15', '2', '50'],
      ['Který stát vznikl rozpadem Jugoslávie?', 'Chorvatsko', 'Bulharsko', 'Řecko'],
      ['Jak se říká pokojnému rozdělení Československa?', 'sametový rozvod', 'velká válka', 'sametová svatba'],
    ],
  },
  {
    id: 'starovek', ikona: '🏺', nazev: 'Starověké civilizace', trida: '5.–6. třída',
    zastavky: [
      { nadpis: '🔺 Egypt na Nilu', pohled: { center: [31.13, 29.98], zoom: 7 }, vrstvy: ['starovek'], text: 'Staří Egypťané žili podél řeky Nil. Každý rok se rozvodnil a nechal na polích úrodné bahno. Před víc než 4 500 lety postavili pyramidy pro své krále – faraony – a psali hieroglyfy.' },
      { nadpis: '🏺 Mezopotámie', pohled: { center: [44.4, 32.5], zoom: 5.5 }, vrstvy: ['starovek'], text: 'Mezi řekami Eufrat a Tigris v dnešním Iráku vznikla jedna z prvních civilizací. Sumerové tu vymysleli klínové písmo – vtlačovali ho do hliněných tabulek.' },
      { nadpis: '🐉 Stará Čína', pohled: { center: [114.3, 36.1], zoom: 4.5 }, vrstvy: ['starovek'], text: 'U Žluté řeky vznikla čínská civilizace. Číňané vymysleli papír, hedvábí i kompas a postavili Velkou čínskou zeď, která měla chránit říši před nájezdníky ze severu.' },
      { nadpis: '🏛️ Staří Řekové', pohled: { center: [23.73, 37.97], zoom: 6 }, vrstvy: ['starovek'], text: 'Řekové žili v městských státech, jako byly Athény a Sparta. Vymysleli divadlo, olympijské hry a demokracii – vládu, ve které o věcech rozhodují občané.' },
      { nadpis: '🏟️ Římská říše', pohled: { center: [12.49, 41.89], zoom: 4.5 }, vrstvy: ['starovek'], text: 'Římané ovládli celé okolí Středozemního moře. Stavěli silnice, akvadukty, které přiváděly vodu do měst, a Koloseum. Jejich písmo – latinku – používáme dodnes.' },
      { nadpis: '🌽 Mayové v Americe', pohled: { center: [-89.62, 17.22], zoom: 5 }, vrstvy: ['starovek'], text: 'V pralesích Střední Ameriky stavěli Mayové města s pyramidami. Uměli počítat s nulou, pozorovali hvězdy a měli velmi přesný kalendář.' },
    ],
    otazky: [
      ['U které řeky žili staří Egypťané?', 'u Nilu', 'u Dunaje', 'u Amazonky'],
      ['Jak se říká písmu starých Egypťanů?', 'hieroglyfy', 'latinka', 'azbuka'],
      ['Mezi kterými řekami ležela Mezopotámie?', 'Eufrat a Tigris', 'Nil a Kongo', 'Labe a Vltava'],
      ['Kde vznikly olympijské hry?', 've starověkém Řecku', 've staré Číně', 'u Mayů'],
      ['Které písmo po Římanech používáme dodnes?', 'latinku', 'hieroglyfy', 'klínové písmo'],
    ],
  },
  {
    id: 'divy-prirody', ikona: '🏞️', nazev: 'Divy přírody', trida: '4.–6. třída',
    zastavky: [
      { nadpis: 'Sedm divů přírody', pohled: { center: [40, 0], zoom: 1.4 }, vrstvy: ['divyPrirody'], text: 'V roce 2011 vybírali lidé z celého světa v hlasování sedm nových divů přírody. Vyhrál prales, zátoka, vodopády, dva ostrovy, podzemní řeka a jedna hora. Pojďme se na ně podívat!' },
      { nadpis: '🌳 Amazonský prales', pohled: { center: [-62, -3.5], zoom: 4 }, vrstvy: ['divyPrirody'], text: 'Největší deštný prales na světě se rozkládá v devíti zemích Jižní Ameriky, nejvíc v Brazílii. Žije v něm asi každý desátý druh zvířat a rostlin na Zemi.' },
      { nadpis: '💦 Vodopády Iguaçu', pohled: { center: [-54.44, -25.69], zoom: 9 }, vrstvy: ['divyPrirody'], text: 'Na hranici Argentiny a Brazílie padá vedle sebe asi 275 vodopádů. Dohromady jsou široké skoro 3 kilometry a jejich hukot je slyšet zdaleka.' },
      { nadpis: '🐉 Zátoka Ha Long', pohled: { center: [107.1, 20.9], zoom: 8 }, vrstvy: ['divyPrirody'], text: 'Ve Vietnamu trčí z moře přes 1 600 vápencových ostrůvků porostlých lesem. Podle pověsti je sem vyplivl drak, aby zastavil lodě nepřátel.' },
      { nadpis: '🦎 Komodo', pohled: { center: [119.49, -8.55], zoom: 8 }, vrstvy: ['divyPrirody'], text: 'Na indonéském ostrově Komodo žije varan komodský – největší ještěr na světě. Měří až 3 metry. Kolem ostrova jsou korálové útesy plné ryb.' },
      { nadpis: '⛰️ Stolová hora', pohled: { center: [18.4, -33.96], zoom: 9 }, vrstvy: ['divyPrirody'], text: 'Nad Kapským Městem v Jihoafrické republice se zvedá hora s rovným vrcholem jako stůl. Když ji přikryje oblak, místní říkají, že je prostřený ubrus.' },
    ],
    otazky: [
      ['Ve kterém světadílu je Amazonský prales?', 'v Jižní Americe', 'v Africe', 'v Evropě'],
      ['Kolik je asi vodopádů Iguaçu?', 'asi 275', 'jen jeden', 'asi 5'],
      ['Kdo podle pověsti vytvořil zátoku Ha Long?', 'drak', 'obr', 'víla'],
      ['Jaké zvíře žije na ostrově Komodo?', 'varan komodský', 'klokan', 'lední medvěd'],
      ['Proč se Stolová hora jmenuje stolová?', 'má rovný vrchol jako stůl', 'stojí na ní stůl', 'je ze dřeva'],
    ],
  },
  {
    id: 'ostrovy-zvirat', ikona: '🏝️', nazev: 'Ostrovy zvláštních zvířat', trida: '3.–5. třída',
    zastavky: [
      { nadpis: 'Proč jsou ostrovy zvláštní', pohled: { center: [100, -10], zoom: 1.6 }, vrstvy: ['ostrovyZvirat'], text: 'Ostrovy obklopuje moře, a tak se zvířata z ostrova nedostanou pryč a jiná se na něj nedostanou. Za tisíce let se tu vyvinula zvířata, která jinde na světě nežijí.' },
      { nadpis: '🐢 Galapágy', pohled: { center: [-90.5, -0.7], zoom: 6.5 }, vrstvy: ['ostrovyZvirat'], text: 'Na Galapágách žijí obří želvy a leguáni, kteří se potápějí do moře. Přírodovědec Charles Darwin si tu všiml, že na každém ostrově vypadají zvířata trochu jinak – a pochopil, jak se druhy postupně mění.' },
      { nadpis: '🐾 Madagaskar', pohled: { center: [46.87, -18.77], zoom: 4.6 }, vrstvy: ['ostrovyZvirat'], text: 'Madagaskar se oddělil od ostatní pevniny už před miliony let. Lemuři tu žijí a nikde jinde na světě. Žije tu i nejmenší chameleon světa – vejde se na špičku prstu.' },
      { nadpis: '🥝 Nový Zéland', pohled: { center: [172.5, -41.5], zoom: 4.4 }, vrstvy: ['ostrovyZvirat'], text: 'Na Novém Zélandu kdysi nežili žádní suchozemští savci kromě netopýrů. Na zemi tu ptáky nelovily žádné šelmy, a tak mnozí postupně přestali létat – třeba kivi nebo papoušek kakapo.' },
      { nadpis: '🦎 Komodo', pohled: { center: [119.45, -8.58], zoom: 7.5 }, vrstvy: ['ostrovyZvirat'], text: 'Na ostrově Komodo a pár sousedních ostrovech žijí varani komodští – největší ještěři světa. Nežijí tu žádné velké šelmy, a tak se varan stal pánem ostrova.' },
      { nadpis: '🦤 Mauricius a dodo', pohled: { center: [57.55, -20.25], zoom: 7.5 }, vrstvy: ['ostrovyZvirat'], text: 'Na Mauriciu žil pták dodo, který neuměl létat a nebál se lidí. Námořníci a zvířata, která přivezli, ho vyhubili asi před 350 lety. Ostrovní zvířata jsou zranitelná – proto je chráníme.' },
    ],
    otazky: [
      ['Proč na ostrovech žijí zvířata, která nejsou jinde?', 'žijí odděleně od pevniny tisíce let', 'protože tam pořád prší', 'protože je tam přivezli lidé'],
      ['Kde žijí lemuři?', 'na Madagaskaru', 'na Islandu', 'v Česku'],
      ['Proč mnoho ptáků na Novém Zélandu neumí létat?', 'na zemi je nelovily žádné šelmy', 'mají moc těžká křídla od deště', 'nikdo je to nenaučil'],
      ['Kdo zkoumal zvířata na Galapágách?', 'Charles Darwin', 'Kryštof Kolumbus', 'Karel IV.'],
      ['Co se stalo s ptákem dodo?', 'lidé ho vyhubili', 'odletěl do Afriky', 'žije v každé zoo'],
    ],
  },
  {
    id: 'pravek-lide', ikona: '🦴', nazev: 'Pravěcí lidé', trida: '4.–6. třída',
    zastavky: [
      { nadpis: '🦴 Lucy', pohled: { center: [40.58, 11.1], zoom: 6 }, vrstvy: ['pravekLide'], text: 'V Etiopii našli vědci v roce 1974 kostru, které dali jméno Lucy. Lucy žila před 3,2 miliony let. Chodila po dvou nohách, ale ještě dobře šplhala po stromech.' },
      { nadpis: '👣 Stopy v Laetoli', pohled: { center: [35.19, -3.21], zoom: 7 }, vrstvy: ['pravekLide'], text: 'V Tanzanii se ve ztvrdlém sopečném popelu zachovaly stopy pravěkých lidí, kteří tu šli před 3,6 miliony let. Jsou to nejstarší známé stopy chůze po dvou nohách.' },
      { nadpis: '🧑 První lidé jako my', pohled: { center: [-8.87, 31.86], zoom: 6 }, vrstvy: ['pravekLide'], text: 'V Maroku se našly kosti nejstarších známých lidí našeho druhu – člověka moudrého. Žili tu asi před 300 000 lety. Z Afriky se pak lidé rozšířili do celého světa.' },
      { nadpis: '🧔 Neandertálci', pohled: { center: [6.95, 51.23], zoom: 6 }, vrstvy: ['pravekLide'], text: 'V údolí Neandertal v Německu našli v roce 1856 kosti pravěkého člověka. Neandertálci žili v Evropě i v době ledové, uměli používat oheň a lovili velká zvířata.' },
      { nadpis: '🏺 Lovci mamutů pod Pálavou', pohled: { center: [16.65, 48.88], zoom: 10 }, vrstvy: ['pravekLide'], text: 'V Dolních Věstonicích žili před 30 000 lety lovci mamutů. Vymodelovali tu z hlíny Věstonickou venuši – jednu z nejstarších vypálených sošek na světě. Dnes ji opatruje Moravské zemské muzeum v Brně.' },
      { nadpis: '🦣 Předmostí', pohled: { center: [17.43, 49.47], zoom: 10 }, vrstvy: ['pravekLide'], text: 'V Předmostí u Přerova se našly kosti asi tisíce mamutů. Lovci si z jejich kostí a klů vyráběli nástroje, šperky i umělecká díla.' },
    ],
    otazky: [
      ['Jak se jmenuje slavná kostra pravěké ženy z Etiopie?', 'Lucy', 'Venuše', 'Mína'],
      ['Ve kterém světadílu žili první lidé?', 'v Africe', 'v Austrálii', 'v Americe'],
      ['Z čeho je Věstonická venuše?', 'z vypálené hlíny', 'ze zlata', 'z plastu'],
      ['Jaká zvířata lovili lovci v Dolních Věstonicích a v Předmostí?', 'mamuty', 'dinosaury', 'klokany'],
      ['Podle čeho dostali jméno neandertálci?', 'podle údolí v Německu', 'podle krále', 'podle hory v Africe'],
    ],
  },
  {
    id: 'sporty-sveta', ikona: '⚽', nazev: 'Sporty a hry světa', trida: '3.–5. třída',
    zastavky: [
      { nadpis: '🏅 Olympie', pohled: { center: [21.63, 37.64], zoom: 7 }, vrstvy: ['sporty'], text: 'V řecké Olympii se konaly olympijské hry už v roce 776 před naším letopočtem. Novodobé olympijské hry začaly v roce 1896 v Athénách a olympijský oheň se dodnes zapaluje v Olympii.' },
      { nadpis: '⚽ Fotbal z Anglie', pohled: { center: [-0.12, 51.52], zoom: 7 }, vrstvy: ['sporty'], text: 'Míč se kopal odedávna, ale pravidla dnešního fotbalu sepsali Angličané v roce 1863 v Londýně. Z Anglie pochází i ragby, badminton a tenis.' },
      { nadpis: '🏒 Hokej z Kanady', pohled: { center: [-73.57, 45.5], zoom: 6 }, vrstvy: ['sporty'], text: 'První zápas ledního hokeje podle pravidel se hrál v roce 1875 v Montrealu v Kanadě. Hokej patří k nejoblíbenějším sportům i v Česku – naši hokejisté už mnohokrát vyhráli mistrovství světa.' },
      { nadpis: '🏀 Basketbal a volejbal', pohled: { center: [-72.6, 42.15], zoom: 7 }, vrstvy: ['sporty'], text: 'Oba sporty vznikly v USA, ve dvou městech kousek od sebe. Basketbal vymyslel v roce 1891 učitel James Naismith – jako koše použil košíky na broskve. Volejbal přibyl v roce 1895.' },
      { nadpis: '🥋 Judo z Japonska', pohled: { center: [139.75, 35.71], zoom: 7 }, vrstvy: ['sporty'], text: 'Judo založil v roce 1882 v Tokiu Kanó Džigoró. Jméno znamená „jemná cesta“ – soupeře nepřemůžeš silou, ale obratností.' },
      { nadpis: '⚽ Nohejbal z Československa', pohled: { center: [14.44, 50.08], zoom: 7 }, vrstvy: ['sporty'], text: 'I u nás vznikl sport! Nohejbal začali hrát ve 20. letech 20. století fotbalisté v Československu – kopali si míč přes natažený provaz. Dnes se hraje přes síť.' },
    ],
    otazky: [
      ['Kde se konaly první olympijské hry?', 'v řecké Olympii', 'v Londýně', 'v Praze'],
      ['Ze které země pochází fotbal?', 'z Anglie', 'z Japonska', 'z Brazílie'],
      ['Co použil James Naismith jako první basketbalové koše?', 'košíky na broskve', 'kbelíky na vodu', 'rybářské sítě'],
      ['Ve které zemi vzniklo judo?', 'v Japonsku', 'v Kanadě', 'v Řecku'],
      ['Který sport vymysleli v Československu?', 'nohejbal', 'basketbal', 'golf'],
    ],
  },
  {
    id: 'voda-pod-zemi', ikona: '♨️', nazev: 'Voda pod zemí – gejzíry a prameny', trida: '4.–6. třída',
    zastavky: [
      { nadpis: 'Voda, která se schovává', pohled: { center: [15.5, 49.8], zoom: 6.2 }, text: 'Když prší, část vody se vsákne do země. Prosakuje pískem a mezi kameny a v hloubce se z ní stane podzemní voda. Tam, kde vytéká na povrch, je pramen – z pramenů vznikají potoky a řeky.' },
      { nadpis: 'Kde pramení Labe', pohled: { center: [15.54, 50.77], zoom: 11 }, vrstvy: ['reky'], text: 'Pramen Labe je v Krkonoších na Labské louce, ve výšce asi 1 390 metrů. Voda odtud teče přes Čechy a Německo až do Severního moře.' },
      { nadpis: '♨️ Vřídlo v Karlových Varech', pohled: { center: [12.881, 50.227], zoom: 13 }, vrstvy: ['gejziry'], text: 'Někde je voda pod zemí horká. Vřídlo v Karlových Varech má 73 °C a stříká až do výšky 12 metrů. Podle pověsti pramen objevil pes Karla IV. při honu.' },
      { nadpis: '💨 Gejzíry na Islandu', pohled: { center: [-20.27, 64.31], zoom: 9 }, vrstvy: ['gejziry'], text: 'Gejzír je horký pramen, který čas od času vystříkne vodu a páru vysoko do vzduchu. Vodu pod zemí ohřívá žhavé magma. Islandský Strokkur stříká každých pár minut a podle sousedního Geysiru dostaly jméno všechny gejzíry.' },
      { nadpis: '⛲ Old Faithful', pohled: { center: [-110.83, 44.46], zoom: 9 }, vrstvy: ['gejziry'], text: 'V Yellowstonském národním parku v USA je kolem 500 gejzírů – víc než kdekoli jinde na světě. Nejslavnější Old Faithful vystříkne zhruba každou hodinu a půl.' },
      { nadpis: '🚣 Podzemní říčka Punkva', pohled: { center: [16.725, 49.372], zoom: 11 }, vrstvy: ['vylety'], text: 'V Moravském krasu teče voda i jeskyněmi. Říčka Punkva protéká pod zemí a v Punkevních jeskyních se po ní dá projet na loďce – až pod propast Macocha.' },
    ],
    otazky: [
      ['Jak se říká místu, kde podzemní voda vytéká na povrch?', 'pramen', 'ústí', 'delta'],
      ['Kde pramení Labe?', 'v Krkonoších', 'na Šumavě', 'v Alpách'],
      ['Jak teplá je voda ve Vřídle v Karlových Varech?', '73 °C', '10 °C', '200 °C'],
      ['Co ohřívá vodu v gejzírech?', 'žhavé magma pod zemí', 'slunce', 'lidé ji ohřívají'],
      ['Jak se dá projet Punkevními jeskyněmi?', 'na loďce po podzemní říčce', 'na kole', 'vlakem'],
    ],
  },
  {
    id: 'mereni-casu', ikona: '🕰️', nazev: 'Jak měříme čas', trida: '3.–5. třída',
    zastavky: [
      { nadpis: 'Slunce jako hodiny', pohled: { center: [31.13, 29.98], zoom: 6 }, text: 'Nejstarší hodiny byly sluneční. Tyč nebo sloup vrhá stín a ten se během dne posouvá – podle něj se pozná, kolik je hodin. Používali je už staří Egypťané. V noci a při mracích ale nefungují.' },
      { nadpis: '💀 Pražský orloj', pohled: { center: [14.4206, 50.087], zoom: 16 }, vrstvy: ['orloje'], text: 'Pražský orloj ukazuje čas od roku 1410. Je to nejstarší orloj na světě, který pořád funguje. Ukazuje i to, kde je na obloze Slunce a Měsíc, a každou celou hodinu se v okénkách objeví apoštolové.' },
      { nadpis: '🔔 Big Ben', pohled: { center: [-0.1246, 51.5007], zoom: 15 }, vrstvy: ['orloje'], text: 'Hodinová věž londýnského parlamentu má čtyři ciferníky, každý o průměru 7 metrů. Jméno Big Ben ale patří hlavně obřímu zvonu uvnitř, který odbíjí celé hodiny.' },
      { nadpis: '🌐 Nultý poledník', pohled: { center: [0, 51.48], zoom: 12 }, vrstvy: ['sit'], text: 'Přes Greenwich v Londýně vede nultý poledník. Od něj se počítají zeměpisné délky i čas na celém světě. Když je v Greenwichi poledne, u nás je v zimě 13 hodin.' },
      { nadpis: '🕐 Časová pásma', pohled: { center: [20, 30], zoom: 1.4 }, vrstvy: ['pasma'], text: 'Země se otočí jednou za 24 hodin, a proto je svět rozdělený na časová pásma. Když u nás vychází slunce, v Americe je ještě noc a v Japonsku už je odpoledne.' },
      { nadpis: '📅 Kde začíná nový den', pohled: { center: [180, 0], zoom: 2.4 }, vrstvy: ['pasma'], text: 'Uprostřed Tichého oceánu vede datová hranice. Kdo ji přepluje směrem na západ, přeskočí o den dopředu. Nový rok proto jako první slaví na ostrovech v Tichém oceánu.' },
    ],
    otazky: [
      ['Podle čeho se řídí sluneční hodiny?', 'podle stínu', 'podle větru', 'podle vody'],
      ['Od kterého roku ukazuje čas pražský orloj?', '1410', '1993', '1918'],
      ['Kudy vede nultý poledník?', 'přes Greenwich v Londýně', 'přes Prahu', 'přes Tokio'],
      ['Za jak dlouho se Země otočí kolem své osy?', 'za 24 hodin', 'za týden', 'za rok'],
      ['Co je Big Ben?', 'obří zvon v hodinové věži', 'nejvyšší hora Anglie', 'londýnský most'],
    ],
  },
];

const zamichej = (pole) => {
  const a = [...pole];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
function nacti() {
  try { return JSON.parse(localStorage.getItem(KLIC) || '{}'); } catch { return {}; }
}

// Známka na konci lekce (F026) – jen když si ji rodič nebo dítě zapne („Známkovat jako ve škole“).
const KLIC_ZNAMKY = 'globus-skola-znamky';
export const znamkyZapnute = () => { try { return localStorage.getItem(KLIC_ZNAMKY) === '1'; } catch { return false; } };
export const nastavZnamky = (zap) => { try { if (zap) localStorage.setItem(KLIC_ZNAMKY, '1'); else localStorage.removeItem(KLIC_ZNAMKY); } catch { /* soukromé okno */ } };
export const NAZVY_ZNAMEK = { 1: 'výborně', 2: 'chvalitebně', 3: 'dobře', 4: 'dostatečně', 5: 'nedostatečně' };
export function znamka(spravne, z) {
  const p = z ? spravne / z : 0;
  return p >= 0.9 ? 1 : p >= 0.75 ? 2 : p >= 0.5 ? 3 : p >= 0.3 ? 4 : 5;
}

// Mapa učiva (F001): lekce podle tematických okruhů RVP ZV – 1.–5. třída Člověk a jeho svět, 6.–9. třída Zeměpis.
// Jedna lekce může patřit do víc okruhů. Test hlídá, že tu je každá lekce a žádné neznámé id.
export const MAPA_UCIVA = [
  ['Předškoláci', [
    ['První krůčky s mapou', 'barvy-mapy zvirata-domov kde-bydlim kontinenty-mali'],
  ]],
  ['1.–5. třída · Člověk a jeho svět', [
    ['Místo, kde žijeme', 'domov kde-bydlim plan strany buzola meritko mapa-vznik globus cesko kraje reky hory mesta praha sousede-cr symboly chranene vyska znacky eu zeme-ceska okresy-spz na-kole'],
    ['Lidé kolem nás', 'obyvatele symboly eu sousede-cr sporty-sveta'],
    ['Lidé a čas', 'cas cestovani pravek-dinosauri evropa-cas mereni-casu pravek-lide starovek zeme-ceska'],
    ['Rozmanitost přírody', 'vesmir-zeme vesmir obdobi voda zvirata-domov ochrana-prirody podnebi rostliny-pasy zvirata-prostredi co-jedi-zvirata rostliny-chranene ostrovy-zvirat voda-pod-zemi divy-prirody'],
    ['Člověk a jeho zdraví', 'bezpecne znacky na-kole'],
  ]],
  ['6.–9. třída · Zeměpis', [
    ['Mapy a práce s nimi', 'globus zkresleni meritko mapa-vznik vyska skutecne-velikosti buzola'],
    ['Přírodní obraz Země', 'vesmir hory-sopky pasy podnebi rostliny-pasy krajiny oceany voda-svet polarni cas mereni-casu divy-prirody voda-pod-zemi ostrovy-zvirat'],
    ['Regiony světa', 'svetadily evropa afrika asie amerika australie polarni rok-afriky'],
    ['Společnost a hospodářství', 'lide pestovani doprava-prumysl hranice-staty eu evropa-cas vznik-statu rozpady-statu rok-afriky starovek pravek-lide'],
    ['Životní prostředí', 'ochrana-prirody chranene rostliny-chranene'],
    ['Česká republika', 'cesko kraje reky hory sousede-cr praha obyvatele zeme-ceska okresy-spz'],
    ['Venku a v terénu', 'strany buzola znacky plan vyska'],
  ]],
];

// Číslo se správným tvarem slova: 1 zastávka, 3 zastávky, 6 zastávek.
const tvar = (n, jeden, dva, pet) => `${n} ${n === 1 ? jeden : n >= 2 && n <= 4 ? dva : pet}`;

// Pracovní list k lekci na tisk: co jsme se naučili, otázky k zaškrtnutí a místo na kreslení.
export function htmlPracovnihoListu(l, qr = '', jmeno = '', datum = '') {
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const otazky = l.otazky.map(([q, ...moznosti], i) => {
    const zamichane = [...moznosti].sort((a, b) => a.localeCompare(b, 'cs'));
    return `<li><p>${esc(q)}</p><p class="moznosti">${zamichane.map((m) => `<span>☐ ${esc(m)}</span>`).join('')}</p></li>`;
  }).join('');
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Pracovní list – ${esc(l.nazev)}</title><style>
body{font-family:system-ui,-apple-system,"Segoe UI",sans-serif;margin:24px;color:#111}h1{margin:0 0 4px}p.trida{margin:0 0 16px;color:#555}
.zastavka{margin:0 0 10px}.zastavka strong{display:block}ol{padding-left:22px}li{margin-bottom:14px}.moznosti span{display:inline-block;margin-right:18px}
.kresli{border:1.5px dashed #999;height:180px;border-radius:10px;margin-top:8px}.jmeno{margin:16px 0;border-bottom:1px solid #999;width:75%;padding-bottom:4px;display:flex;justify-content:space-between;gap:12px}
.qr{float:right;width:30mm;margin:0 0 3mm 5mm;text-align:center;font-size:10px;line-height:1.25;color:#555}.qr svg{display:block;width:30mm;height:30mm}
</style></head><body>${qr ? `<div class="qr">${qr}<span>Naskenuj telefonem nebo tabletem – lekce se otevře v Glóbusu</span></div>` : ''}<h1>${esc(l.ikona)} ${esc(l.nazev)}</h1><p class="trida">Pracovní list · ${esc(l.trida)} · Glóbus – atlas světa česky</p>
<p class="jmeno"><span>Jméno: ${esc(jmeno)}</span><span>Datum: ${esc(datum)}</span></p><h2>Co už vím</h2>${l.zastavky.map((z) => `<div class="zastavka"><strong>${esc(z.nadpis)}</strong>${esc(z.text)}</div>`).join('')}
<h2>Zaškrtni správnou odpověď</h2><ol>${otazky}</ol><h2>Nakresli</h2><p>Nakresli, co tě v lekci nejvíc zaujalo:</p><div class="kresli"></div></body></html>`;
}
// Osvědčení o dokončení lekce (F086) – jméno z profilu dítěte (jen v tomhle zařízení), jinak řádek k dopsání.
// Tematický plán (F089): lekce vhodné pro ročník, jedna na týden – k tisku pro učitele (i rodiče).
// Ročník z textu „2.–4. třída“ → [2, 4]; předškoláci → [0, 0] (do plánu pro třídy nepatří).
const rocniky = (trida) => {
  const m = String(trida).match(/(\d+)\.(?:–(\d+)\.)?/);
  return m ? [Number(m[1]), Number(m[2] || m[1])] : [0, 0];
};
export const lekceProTridu = (g) => LEKCE.filter((l) => { const [od, doo] = rocniky(l.trida); return od > 0 && od <= g && g <= doo; });
export function htmlTematickehoPlanu(g) {
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const lekce = lekceProTridu(g);
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Tematický plán – ${g}. třída</title><style>
@page{size:A4;margin:14mm}body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;margin:0;color:#111}
h1{font-size:22px;margin:0 0 2mm}.uvod{font-size:13px;margin:0 0 4mm}table{border-collapse:collapse;width:100%;font-size:13px}
th,td{border:1px solid #bbb;padding:2mm 2.5mm;text-align:left;vertical-align:top}th{background:#f0f0f0}td.cislo{width:12mm}td.hotovo{width:16mm;text-align:center;font-size:16px}
.pata{font-size:11px;color:#777;margin-top:4mm}</style></head><body>
<h1>🗓️ Tematický plán: zeměpis v Glóbusu – ${g}. třída</h1>
<p class="uvod">Jedna lekce týdně – asi 15 až 20 minut na tabletu nebo na tabuli, k ní pracovní list k tisku (je v každé lekci).
Lekce najdete v Glóbusu v Hraj → Škola. Lekce výuku doplňují, nenahrazují.</p>
<table><tr><th>Týden</th><th>Lekce</th><th>Co v ní je</th><th>Hotovo</th></tr>
${lekce.map((l, i) => `<tr><td class="cislo">${i + 1}.</td><td>${esc(l.ikona)} ${esc(l.nazev)}</td><td>${tvar(l.zastavky.length, 'zastávka', 'zastávky', 'zastávek')} na glóbu, ${tvar(l.otazky.length, 'otázka', 'otázky', 'otázek')}</td><td class="hotovo">☐</td></tr>`).join('\n')}
</table>
<p class="pata">Glóbus – atlas světa česky · lekce podle RVP ZV (Člověk a jeho svět, Zeměpis) · ${lekce.length} ${lekce.length >= 5 ? 'týdnů' : 'týdny'}</p></body></html>`;
}

// Scénář hodiny (J025): 45 minut s lekcí z Glóbusu – úvod, lekce na tabuli, otázky, pracovní list a závěr.
export function htmlScenareHodiny(l) {
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const odkaz = `${location.origin}${location.pathname}?lekce=${encodeURIComponent(l.id)}`;
  const krok = (min, nadpis, obsah) => `<tr><td class="min">${min} min</td><td><b>${nadpis}</b>${obsah}</td></tr>`;
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Scénář hodiny – ${esc(l.nazev)}</title><style>
@page{size:A4;margin:14mm}body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;margin:0;color:#111;font-size:13px}
h1{font-size:21px;margin:0 0 1mm}.trida{color:#555;margin:0 0 4mm}table{border-collapse:collapse;width:100%}td{border:1px solid #bbb;padding:2mm 3mm;vertical-align:top}
td.min{width:16mm;font-weight:700;text-align:center;background:#f3f3f3}ul{margin:1mm 0 0;padding-left:5mm}li{margin:0.6mm 0}.pata{font-size:11px;color:#777;margin-top:4mm}</style></head><body>
<h1>🧑‍🏫 Scénář hodiny: ${esc(l.ikona)} ${esc(l.nazev)}</h1><p class="trida">${esc(l.trida)} · 45 minut · Glóbus na tabuli nebo na tabletech</p>
<table>
${krok(5, 'Úvod', `<p>Ukažte na glóbu místo z první zastávky (${esc(l.zastavky[0]?.nadpis || '')}) a zeptejte se dětí, co o něm vědí.</p>`)}
${krok(15, 'Lekce v Glóbusu', `<p>Hraj → Škola → ${esc(l.nazev)}. Na každé zastávce nechte děti nejdřív hádat, pak přečtěte text (🔊).</p><ul>${l.zastavky.map((z) => `<li>${esc(z.nadpis)}</li>`).join('')}</ul>`)}
${krok(10, 'Otázky', `<p>Otázky z lekce – nahlas, ve dvojicích, nebo v Otázce na tabuli se soutěží týmů:</p><ul>${l.otazky.map(([q]) => `<li>${esc(q)}</li>`).join('')}</ul>`)}
${krok(10, 'Pracovní list', '<p>Vytiskněte pracovní list z lekce (tlačítko 🖨️ Pracovní list). Má QR kód, kterým se lekce otevře na telefonu nebo tabletu.</p>')}
${krok(5, 'Závěr', `<p>Každý řekne jednu věc, kterou se dnes dozvěděl. Doma si mohou lekci projít znovu: <br><small>${esc(odkaz)}</small></p>`)}
</table>
<p class="pata">Glóbus – atlas světa česky · scénář je návrh – upravte ho podle třídy</p></body></html>`;
}

export function htmlOsvedceni(l, hvezdy, jmeno = '') {
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const datum = new Date().toLocaleDateString('cs-CZ', { day: 'numeric', month: 'long', year: 'numeric' });
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Osvědčení – ${esc(l.nazev)}</title><style>
@page{size:A4;margin:14mm}body{font-family:system-ui,-apple-system,"Segoe UI",sans-serif;margin:0;color:#1a1a1a}
.ram{border:7px double #c8a14a;border-radius:8mm;padding:16mm 12mm;text-align:center;min-height:230mm;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center;gap:5mm}
h1{font-size:44px;margin:0;color:#8a6a1a}.mala{font-size:17px;margin:0;color:#555}.jmeno{font-size:30px;font-weight:700;margin:0;min-height:12mm;border-bottom:1.5px solid #999;width:70%;align-self:center}
h2{font-size:30px;margin:0}.hvezdy{font-size:44px;margin:0;color:#e0a800;letter-spacing:4px}.pata{font-size:13px;color:#777;margin-top:8mm}</style></head><body><div class="ram">
<p style="font-size:64px;margin:0">🎓</p><h1>Osvědčení</h1><p class="mala">Toto osvědčení získává</p><p class="jmeno">${esc(jmeno)}</p>
<p class="mala">za úspěšné dokončení lekce</p><h2>${esc(l.ikona)} ${esc(l.nazev)}</h2><p class="hvezdy">${'★'.repeat(hvezdy)}${'☆'.repeat(3 - hvezdy)}</p>
<p class="mala">${esc(datum)}</p><p class="pata">Glóbus – atlas světa česky · Škola</p></div></body></html>`;
}

export async function tiskniPracovniList(l) {
  // QR kód s odkazem na lekci (J052): z papíru se dá lekce otevřít na tabletu. Bez QR, když se knihovna nenačte.
  const qr = await import('./denik.js?v=0d66770f').then((m) => m.qrOdkazu(`?lekce=${encodeURIComponent(l.id)}`)).catch(() => '');
  // Jméno dítěte a datum (J053) – jen z profilu v tomhle zařízení.
  const r = await import('./rodice-zaklad.js?v=0d66770f').catch(() => null);
  const ram = document.createElement('iframe');
  ram.className = 'tisk-ramec';
  ram.setAttribute('aria-hidden', 'true');
  ram.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0';
  document.body.append(ram);
  ram.contentDocument.open();
  ram.contentDocument.write(htmlPracovnihoListu(l, qr, r?.jmenoNaList() || '', r?.datumNaList() || ''));
  ram.contentDocument.close();
  setTimeout(() => {
    try { ram.contentWindow.print(); } catch { /* tisk nejde */ }
    setTimeout(() => ram.remove(), 60_000);
  }, 300);
}

export class Skola {
  /** @param {object} api – map, posun(), zapniVrstvy(ids) → vrátí funkci na vrácení, onHotovo(), onOtevri(), onZavri() */
  constructor(api) {
    this.api = api;
    this.map = api.map;
    this.panel = document.getElementById('skola');
    if (this.panel) listovaniPrstem(this.panel);
    this.otevreno = false;
    this.hvezdy = nacti();
    this.zvyraznene = [];
  }

  souhrn() {
    const hotove = Object.values(this.hvezdy);
    return {
      hotovo: hotove.length, tri: hotove.filter((x) => x >= 3).length, celkem: LEKCE.length,
      svetadily: ['afrika', 'asie', 'amerika', 'australie'].filter((id) => this.hvezdy[id]).length,
    };
  }

  otevri() {
    this.api.onOtevri?.();
    this.otevreno = true;
    this.panel.hidden = false;
    document.body.classList.add('vyprava-otevrena');
    this.seznam();
  }

  zavri() {
    if (!this.otevreno) return;
    this.uklid();
    ztlum();
    this.otevreno = false;
    this.panel.hidden = true;
    document.body.classList.remove('vyprava-otevrena');
    this.api.onZavreno?.();
  }

  obrazovka(...obsah) {
    this.panel.replaceChildren(
      h('button', { type: 'button', class: 'zavrit', 'aria-label': 'Zavřít školu', onclick: () => this.api.onZavri?.() }, '×'),
      ...obsah.filter(Boolean));
    for (const b of this.panel.querySelectorAll('.vyprava-karta')) {
      const nazev = b.querySelector('strong').textContent;
      sCtenimDialogu(b, nazev);
    }
    for (const b of this.panel.querySelectorAll('.skola-filtr [role="radio"], .skola-mapa-uciva-tlacitko, .skola-plan-tlacitko, .vyprava-ovladani button:enabled, .vyprava-zpet, .kviz-tlacitka > button')) {
      sCtenimDialogu(b);
    }
  }

  seznam() {
    this.uklid();
    const s = this.souhrn();
    // Filtr podle třídy (první číslo v „trida“).
    const tridaOd = (l) => Number(l.trida.match(/\d+/)?.[0] || 0);
    const FILTRY = { vse: 'Všechny', '1-3': '1.–3. třída', '4-5': '4.–5. třída', '6-7': '6.–7. třída' };
    const sedi = (l) => this.filtr === 'vse' || !this.filtr ? true
      : this.filtr === '1-3' ? tridaOd(l) <= 3 : this.filtr === '4-5' ? tridaOd(l) >= 4 && tridaOd(l) <= 5 : tridaOd(l) >= 6;
    const filtry = h('div', { class: 'kviz-volby skola-filtr', role: 'radiogroup', 'aria-label': 'Třída' }, ...Object.entries(FILTRY).map(([k, v]) => h('button', {
      type: 'button', class: 'kviz-volba', role: 'radio', 'aria-checked': String((this.filtr || 'vse') === k), onclick: () => { this.filtr = k; this.seznam(); },
    }, v)));
    this.obrazovka(
      h('p', { class: 'nadtitul' }, 'Škola'),
      h('h2', {}, 'Lekce zeměpisu'),
      h('p', { class: 'vyprava-uvod' }, `Hotovo ${s.hotovo} z ${s.celkem}, na tři hvězdy ${s.tri}.`),
      filtry,
      chybyLekci().length ? h('button', { type: 'button', class: 'tlacitko-sekundarni skola-opakovani', onclick: () => this.opakuj() },
        `🔁 Zopakovat chyby z lekcí (${chybyLekci().length})`) : null,
      ...(() => {
        const zopakovat = lekceKZopakovani(LEKCE.filter((l) => !this.api.skryta?.(l.id)));
        return zopakovat.length ? [h('div', { class: 'skola-zopakovat' }, h('p', {}, '📅 Je čas zopakovat – tyhle lekce sis prošel/prošla před víc než týdnem:'),
          h('div', { class: 'stitky' }, ...zopakovat.map((l) => h('button', { type: 'button', class: 'stitek', onclick: () => this.start(l) }, `${l.ikona} ${l.nazev}`))))] : [];
      })(),
      h('div', { class: 'vypravy-seznam' }, ...LEKCE.filter((l) => sedi(l) && !this.api.skryta?.(l.id)).map((l) => h('button', { type: 'button', class: 'vyprava-karta', onclick: () => this.start(l) },
        h('span', { class: 'vyprava-ikona', 'aria-hidden': 'true' }, l.ikona),
        h('strong', { class: 'vyprava-text' }, l.nazev, this.hvezdy[l.id] ? ` ${'★'.repeat(this.hvezdy[l.id])}${'☆'.repeat(3 - this.hvezdy[l.id])}` : '')))),
      h('button', { type: 'button', class: 'tlacitko-sekundarni skola-mapa-uciva-tlacitko', onclick: () => this.mapaUciva() }, '📚 Mapa učiva podle RVP'),
      h('button', { type: 'button', class: 'tlacitko-sekundarni skola-plan-tlacitko', onclick: () => this.tematickyPlan() }, '🗓️ Tematický plán k tisku'),
      h('label', { class: 'skola-znamky-volba' }, h('input', { type: 'checkbox', checked: znamkyZapnute(), onchange: (e) => nastavZnamky(e.target.checked) }),
        ' Na konci lekce dát známku jako ve škole (1–5)'));
  }

  // Mapa učiva (F001): okruhy RVP a v nich lekce (s hvězdami, když už jsou hotové).
  // Pokrok (F084): u každého okruhu a stupně, kolik lekcí už je hotových – rodič hned vidí, co dítě zvládlo.
  mapaUciva() {
    this.uklid();
    const podleId = Object.fromEntries(LEKCE.map((l) => [l.id, l]));
    const lekceOkruhu = (ids) => ids.split(' ').map((id) => podleId[id]).filter(Boolean);
    const pokrok = (lekce, popis) => {
      const hotovo = lekce.filter((l) => this.hvezdy[l.id]).length;
      return [h('small', { class: 'skola-mapa-pokrok' }, ` · hotovo ${hotovo} z ${lekce.length}${hotovo && hotovo === lekce.length ? ' ✅' : ''}`),
        h('progress', { class: 'skola-mapa-pruh', max: lekce.length, value: hotovo, 'aria-label': `${popis}: hotovo ${hotovo} z ${lekce.length}` })];
    };
    this.obrazovka(
      h('p', { class: 'nadtitul' }, 'Škola'),
      h('h2', {}, '📚 Mapa učiva'),
      h('p', { class: 'vyprava-uvod' }, 'Lekce seřazené podle okruhů Rámcového vzdělávacího programu (RVP ZV). Jsou krátké – výuku doplňují, nenahrazují.'),
      ...MAPA_UCIVA.map(([stupen, okruhy]) => {
        const vse = [...new Set(okruhy.flatMap(([, ids]) => lekceOkruhu(ids)))];
        return h('section', { class: 'skola-mapa-stupen' }, h('h3', {}, stupen, ...pokrok(vse, stupen).slice(0, 1)),
          ...okruhy.map(([okruh, ids]) => h('div', { class: 'skola-mapa-okruh' }, h('p', {}, h('strong', {}, okruh), ...pokrok(lekceOkruhu(ids), okruh)),
            h('div', { class: 'stitky' }, ...lekceOkruhu(ids).map((l) => h('button', {
              type: 'button', class: 'stitek', 'data-lekce': l.id, onclick: () => this.start(l),
            }, `${l.ikona} ${l.nazev}${this.hvezdy[l.id] ? ` ${'★'.repeat(this.hvezdy[l.id])}` : ''}`))))));
      }),
      h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.seznam() }, '← Všechny lekce')));
  }

  // Tematický plán k tisku (F089): vybrat ročník, vytiskne se tabulka lekcí po týdnech.
  tematickyPlan() {
    this.uklid();
    const tisk = (g) => import('./tisk-kraje.js?v=0d66770f').then((m) => { window.globus.posledniTiskPlanu = m.tiskniHtml(htmlTematickehoPlanu(g)); });
    this.obrazovka(
      h('p', { class: 'nadtitul' }, 'Škola'),
      h('h2', {}, '🗓️ Tematický plán k tisku'),
      h('p', { class: 'vyprava-uvod' }, 'Pro učitele i rodiče: lekce vhodné pro ročník, jedna na týden, s políčkem na odškrtnutí. Vyber třídu:'),
      h('div', { class: 'stitky' }, ...[1, 2, 3, 4, 5, 6, 7].map((g) => h('button', {
        type: 'button', class: 'stitek skola-plan-trida', 'data-trida': String(g), onclick: () => tisk(g),
      }, `${g}. třída (${lekceProTridu(g).length})`))),
      h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.seznam() }, '← Všechny lekce')));
  }

  // Lekce podle id (z hledání): otevře Školu a rovnou lekci spustí.
  // Odkaz ?lekce=… – spolužák ho otevře a lekce se rovnou spustí (sdílení, nebo zkopírování do schránky).
  async posliLekci(l, tlacitko) {
    const url = `${location.origin}${location.pathname}?lekce=${encodeURIComponent(l.id)}`;
    try {
      if (navigator.share) await navigator.share({ title: `Lekce: ${l.nazev}`, url });
      else { await navigator.clipboard.writeText(url); tlacitko.textContent = '✓ Odkaz je zkopírovaný'; }
    } catch (e) {
      if (e?.name !== 'AbortError') tlacitko.replaceWith(h('input', { class: 'kviz-odkaz', value: url, readonly: true, onfocus: (ev) => ev.target.select() }));
    }
    return url;
  }

  startId(id) {
    const l = LEKCE.find((x) => x.id === id);
    if (!l) return;
    if (!this.otevreno) this.otevri();
    this.start(l);
  }

  start(l) {
    this.lekce = l;
    this.krok = 0;
    this.ukazZastavku();
  }

  uklid() {
    this.vratVrstvy?.();
    this.vratVrstvy = null;
    this.vratPodklad?.();
    this.vratPodklad = null;
    for (const id of this.zvyraznene) this.map.removeFeatureState({ source: 'staty', id }, 'kviz');
    this.zvyraznene = [];
    if (this.mercator) {
      this.map.setProjection({ type: 'globe' });
      this.mercator = false;
    }
    if (this.porovnava) {
      this.api.zrusPorovnani?.();
      this.porovnava = false;
    }
    if (this.meri) {
      this.api.mereni?.(false);
      this.meri = false;
    }
  }

  // Podnebný diagram města do zastávky (načte se, až dorazí data).
  grafPodnebi({ mesto, stat }) {
    const box = h('figure', { class: 'skola-graf' }, h('figcaption', {}, `🌡️ Podnebí: ${mesto} – červeně teplota, modře srážky po měsících`));
    this.api.grafPodnebi?.(mesto, stat).then((svg) => { if (svg) box.append(svg); else box.remove(); }).catch(() => box.remove());
    return box;
  }

  ukazZastavku() {
    this.uklid();
    const l = this.lekce;
    const z = l.zastavky[this.krok];
    const posledni = this.krok === l.zastavky.length - 1;
    if (z.vrstvy) this.vratVrstvy = this.api.zapniVrstvy(z.vrstvy);
    if (z.podklad) this.vratPodklad = this.api.podklad?.(z.podklad) || null;
    for (const id of z.staty || []) {
      this.map.setFeatureState({ source: 'staty', id }, { kviz: 'cil' });
      this.zvyraznene.push(id);
    }
    if (z.mercator) {
      this.map.setProjection({ type: 'mercator' });
      this.mercator = true;
    }
    this.api.rezim?.(z);
    if (z.porovnej) {
      this.api.porovnej?.(z.porovnej.stat, z.porovnej.kam);
      this.porovnava = true;
    }
    if (z.mereni) {
      this.api.mereni?.(true);
      this.meri = true;
    }
    const zoom = this.api.zoomProSirku && !z.mercator ? this.api.zoomProSirku(z.pohled.zoom, z.pohled.center[1]) : z.pohled.zoom;
    // Naklonit jde jen zastávka s 3D terénem (pohled.pitch) – jinak se mapa vždy srovná.
    this.map.flyTo({ ...z.pohled, zoom, pitch: z.pohled.pitch ?? 0, bearing: z.pohled.bearing ?? 0, offset: this.api.posun(), duration: 2200 });
    this.obrazovka(
      h('div', { class: 'kviz-hlava' }, h('span', {}, `${l.ikona} ${l.nazev}`), h('span', { class: 'kviz-body' }, `${this.krok + 1} / ${l.zastavky.length}`)),
      h('div', { class: 'kviz-prubeh' }, h('span', { style: `width:${((this.krok + 1) / (l.zastavky.length + 1)) * 100}%` })),
      h('h2', {}, z.nadpis, tlacitkoCti(() => this.panel?.querySelector('.vyprava-krok-text'), 'Přečíst zastávku', { uvod: z.nadpis })),
      h('p', { class: 'vyprava-krok-text' }, vlna(z.text)),
      z.graf ? this.grafPodnebi(z.graf) : null,
      h('div', { class: 'vyprava-ovladani' },
        h('button', { type: 'button', class: 'tlacitko-sekundarni', disabled: this.krok === 0, onclick: () => { this.krok -= 1; this.ukazZastavku(); } }, '◀ Zpět'),
        h('button', {
          type: 'button', class: 'tlacitko-start', onclick: () => {
            if (posledni) this.otazky();
            else { this.krok += 1; this.ukazZastavku(); }
          },
        }, posledni ? 'Otázky ▶' : 'Další ▶')),
      h('button', { type: 'button', class: 'odkaz-tlacitko vyprava-zpet', onclick: () => this.seznam() }, '← Jiná lekce'));
    // První zastávka se přečte vždycky, další v režimu „Čti mi nahlas“.
    if (umiCesky() && (this.krok === 0 || ctiNahlas())) ctiPrvek(this.panel?.querySelector('.vyprava-krok-text'), { uvod: z.nadpis });
  }

  /** Pseudo-lekce z otázek, které se v lekcích nepovedly. */
  opakuj() {
    const otazky = chybyLekci().map(([id, q]) => {
      const o = LEKCE.find((x) => x.id === id)?.otazky.find((x) => x[0] === q);
      return o ? Object.assign([...o], { lekce: id }) : null;
    }).filter(Boolean);
    if (!otazky.length) return this.seznam();
    this.lekce = { id: 'opakovani', ikona: '🔁', nazev: 'Opakování chyb', trida: '', zastavky: [], otazky };
    this.otazky();
  }

  otazky() {
    this.uklid();
    this.api.rezim?.(null);
    ztlum();
    this.poradi = 0;
    this.spravne = 0;
    this.sada = zamichej(this.lekce.otazky);
    this.otazka();
  }

  otazka() {
    const l = this.lekce;
    if (this.poradi >= this.sada.length) return this.konec();
    const [text, spravna, ...spatne] = this.sada[this.poradi];
    const moznosti = zamichej([spravna, ...spatne]);
    const zprava = h('p', { class: 'kviz-zprava', 'aria-live': 'polite' });
    const dalsi = h('div', { class: 'kviz-tlacitka' });
    const tlacitka = moznosti.map((m) => h('button', {
      type: 'button', class: 'kviz-moznost', onclick: (e) => {
        const ok = m === spravna;
        zvuk(ok ? 'ok' : 'chyba');
        if (ok) this.spravne += 1;
        zapisChybuLekce(this.sada[this.poradi].lekce || l.id, text, ok);
        tlacitka.forEach((b, i) => {
          b.disabled = true;
          if (moznosti[i] === spravna) b.classList.add('ok');
        });
        if (!ok) e.currentTarget.classList.add('spatne');
        zprava.replaceChildren(ok ? h('strong', { class: 'kviz-ok' }, 'Správně! ') : h('strong', {}, 'Kdepak. '), ok ? '' : `Správně je: ${spravna}.`);
        if (ctiNahlas()) mluv(ok ? 'Správně!' : `Kdepak. Správně je: ${spravna}.`);
        dalsi.replaceChildren(sCtenimDialogu(h('button', { type: 'button', class: 'tlacitko-start', onclick: () => { this.poradi += 1; this.otazka(); } },
          this.poradi + 1 >= this.sada.length ? 'Výsledek' : 'Další otázka →')));
      },
    }, m));
    this.obrazovka(
      h('div', { class: 'kviz-hlava' }, h('span', {}, `${l.ikona} ${l.nazev} · otázka ${this.poradi + 1} z ${this.sada.length}`), h('span', { class: 'kviz-body' }, `★ ${this.spravne}`)),
      h('h2', {}, text, tlacitkoHlas(h, `${text} ${moznosti.join(', ')}`)),
      h('div', { class: `kviz-moznosti${moznosti.length === 2 ? ' dve' : ''}` }, ...tlacitka.map((b, i) => sHlasem(b, String(moznosti[i])))),
      zprava, dalsi);
    ctiSam(`${text} ${moznosti.map((m, i) => `${i + 1}: ${m}`).join('. ')}.`, { zpozdeni: 300 });
  }

  konec() {
    const l = this.lekce;
    const z = this.sada.length;
    const hvezdy = this.spravne === z ? 3 : this.spravne >= z - 1 ? 2 : 1;
    if (l.id !== 'opakovani') {
      this.hvezdy[l.id] = Math.max(this.hvezdy[l.id] || 0, hvezdy);
      try { localStorage.setItem(KLIC, JSON.stringify(this.hvezdy)); } catch { /* soukromé okno */ }
      try { localStorage.setItem(KLIC_KDY, JSON.stringify({ ...kdyLekci(), [l.id]: dnesText() })); } catch { /* plné úložiště */ }
    }
    this.api.onHotovo?.();
    this.api.onHotovoLekce?.(l.id);
    const index = LEKCE.indexOf(l);
    const dalsiLekce = index >= 0 ? LEKCE[index + 1] : null;
    this.obrazovka(
      h('p', { class: 'nadtitul' }, 'Lekce hotová'),
      h('h2', {}, `${l.ikona} ${l.nazev}`),
      h('p', { class: 'kviz-hvezdy', 'aria-label': `${hvezdy} ze 3 hvězd` }, '★'.repeat(hvezdy) + '☆'.repeat(3 - hvezdy)),
      h('p', {}, `${this.spravne} z ${z} správně. ${hvezdy === 3 ? 'Výborně, máš to celé!' : 'Zkus to klidně znovu na tři hvězdy.'}`),
      znamkyZapnute() ? (() => {
        const zn = znamka(this.spravne, z);
        return h('p', { class: 'skola-znamka', 'aria-label': `Známka ${zn} – ${NAZVY_ZNAMEK[zn]}` }, h('span', { class: 'skola-znamka-cislo', 'aria-hidden': 'true' }, String(zn)),
          ` ${NAZVY_ZNAMEK[zn]}${zn >= 4 ? ' – zkus lekci projít ještě jednou' : ''}`);
      })() : null,
      h('div', { class: 'kviz-tlacitka' },
        dalsiLekce ? h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.start(dalsiLekce) }, `Další lekce: ${dalsiLekce.nazev}`) : null,
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.start(l) }, 'Znovu'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.seznam() }, 'Všechny lekce'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => tiskniPracovniList(l) }, '🖨️ Pracovní list'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni skola-scenar', onclick: () => import('./tisk-kraje.js?v=0d66770f').then((t) => { window.globus.posledniTiskScenare = t.tiskniHtml(htmlScenareHodiny(l)); }) }, '🧑‍🏫 Scénář hodiny'),
        h('button', {
          type: 'button', class: 'tlacitko-sekundarni skola-osvedceni', onclick: () => Promise.all([import('./tisk-kraje.js?v=0d66770f'), import('./rodice-zaklad.js?v=0d66770f')])
            .then(([t, r]) => { const j = r.aktivniProfil()?.jmeno || ''; t.tiskniHtml(htmlOsvedceni(l, hvezdy, /^Dítě \d+$/.test(j) ? '' : j)); }),
        }, '🎓 Osvědčení'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni skola-odkaz', onclick: (e) => this.posliLekci(l, e.currentTarget) }, '🔗 Poslat lekci kamarádovi')),
      this.api.coDal?.(l.id));
    if (hvezdy === 3) {
      mluv('Výborně, máš to celé!');
      oslava();
    }
  }
}
