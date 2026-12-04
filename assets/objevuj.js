// Nabídka glóbu (všechno, co tu jde dělat) ve třech domovech Objevuj · Hraj · Moje – ukazuje ji List (ovladani.js).
// Stejné skupiny a ikony používá i nápověda – ať má celý glóbus jeden „jazyk“.
import { h } from './dom.js?v=242b47f5';
import { KAMERY, SLUZBA } from './sluzba.js?v=242b47f5';

// Tři domovy (dávka 549): 🚀 Objevuj = co ukázat na glóbu, 🎯 Hraj = co dělat (má to začátek a konec),
// 🛂 Moje = já, můj pokrok a nastavení. Každá věc má právě jeden domov (hlídá to test „katalog“).
export const DOMOVY = [
  { id: 'objevuj', ikona: '🚀', nazev: 'Objevuj' },
  { id: 'hraj', ikona: '🎯', nazev: 'Hraj' },
  { id: 'moje', ikona: '🛂', nazev: 'Moje' },
];

// Na glóbu: přepínače vrstev po skupinách (id vrstev z VRSTVY v app.js). Přepínač = ukázat/schovat na glóbu.
// mapa = co je nakreslené přímo v mapě (názvy, čáry, plochy) – stránka je má nahoře pod „Na mapě“, zbytek jsou
// „Zajímavá místa“ s ikonkou a kartou.
export const NA_GLOBU = [
  { id: 'zive', ikona: '📡', nazev: 'Živě', ukazky: [['letadla', 'Letadla'], ['radia', 'Rádia']], vrstvy: ['kamery', 'letadla', 'zemetreseni', 'iss', 'zare', 'pocasi', 'vitr', 'radar', 'snih', 'pasma', 'radia'] },
  { id: 'priroda', ikona: '🏞️', nazev: 'Příroda', ukazky: [['reky', 'Řeky'], ['sopky', 'Sopky']], mapa: ['more', 'reky', 'jezera', 'pohori', 'krajiny', 'ostrovy', 'desky', 'proudy'], vrstvy: ['more', 'reky', 'jezera', 'pohori', 'krajiny', 'ostrovy', 'desky', 'proudy', 'sopky', 'udalosti', 'gejziry', 'koruna', 'ledovce', 'jeskyne', 'kanony', 'vodopady', 'jezeraSveta', 'solnaJezera', 'moreOceany', 'velkeOstrovy', 'pouste', 'lesy', 'parky', 'divyPrirody', 'barevnaMista', 'rekordy', 'meteority'] },
  { id: 'zvirata', ikona: '🦁', nazev: 'Zvířata a rostliny', ukazky: [['zvirata', 'Zvířata světa'], ['rostliny', 'Rostliny']], vrstvy: ['zvirata', 'migrace', 'ohrozena', 'rekordniZvirata', 'ostrovyZvirat', 'rostliny', 'snidane'] },
  { id: 'lide', ikona: '🏛️', nazev: 'Lidé a stavby', ukazky: [['unesco', 'Památky'], ['mosty', 'Mosty']], vrstvy: ['unesco', 'jidla', 'olympiady', 'slavneStavby', 'stavby', 'mosty', 'majaky', 'orloje', 'trojmezi', 'letiste', 'kosmodromy', 'observatore', 'stanice', 'starovek', 'nejstarsiMesta', 'mestaNaVode', 'lode', 'pravekLide', 'knihy', 'sporty', 'hracky', 'nastroje', 'povesti', 'vynalezy', 'jazykoveRodiny'] },
  { id: 'cesko', ikona: '🇨🇿', nazev: 'Česko', ukazky: [['kraje', 'Kraje'], ['hrady', 'Hrady']], mapa: ['kraje', 'zeme', 'okresy', 'chranene', 'umori', 'zeleznice', 'cyklostezky', 'mestaKruhy'], vrstvy: ['kraje', 'zeme', 'okresy', 'chranene', 'umori', 'zeleznice', 'cyklostezky', 'mestaKruhy', 'hrady', 'zoo', 'vylety', 'rozhledny', 'prehradyCesko', 'lazne', 'technika', 'muzeaDeti', 'velkamesta', 'osobnosti', 'panovnici', 'zvirataCesko', 'rostlinyCesko', 'stromy', 'zemedelstvi', 'dobroty', 'vyroba'] },
  { id: 'barvy', ikona: '🎨', nazev: 'Barvy na mapě', ukazky: [['svetadily', 'Světadíly'], ['vyska', 'Výška']], vrstvy: ['svetadily', 'biomy', 'pasy', 'vyska'] },
  { id: 'fotky', ikona: '📷', nazev: 'Fotky z okolí', ukazky: [['wiki', 'Místa'], ['inat', 'Příroda']], vrstvy: ['commons', 'wiki', 'inat'] },
  { id: 'moje', ikona: '🛂', nazev: 'Moje na mapě', ukazky: [['denik', 'Deník'], ['objevene', 'Objevené státy']], vrstvy: ['denik', 'objevene', 'navstivene', 'znalosti'] },
];
// Vzhled mapy: názvy, hranice, síť a 3D hory (k tomu podklad, otáčení a výchozí stav).
export const VZHLED = ['staty', 'hlavni', 'mesta', 'hranice', 'vlajky', 'sit', 'teren'];

// Dlaždice, které dřív jen zapínaly vrstvu (je z nich přepínač) nebo které nahradilo něco jiného – hledání
// a staré odkazy (?akce=, oblíbené) je dál znají; v domovech nejsou.
export const STARE_DLAZDICE = ['barevnaMista', 'cyklostezky', 'desky', 'divyPrirody', 'dobroty', 'gejziry', 'hracky', 'hrady', 'iss', 'jazykoveRodiny', 'jeskyne', 'jezera', 'jidla', 'kanony', 'knihy', 'koruna', 'kosmodromy', 'krajiny', 'lazne', 'ledovce', 'lesy', 'letadla', 'letiste', 'lode', 'majaky', 'mestaKruhy', 'mestaNaVode', 'meteority', 'migrace', 'moreOceany', 'mosty', 'muzeaDeti', 'nastroje', 'navstivene', 'nejstarsiMesta', 'observatore', 'ohrozena', 'okresy', 'olympiady', 'orloje', 'osobnosti', 'ostrovyZvirat', 'panovnici', 'parky', 'pocasi', 'pouste', 'povesti', 'pravekLide', 'prehradyCesko', 'proudy', 'radar', 'rekordniZvirata', 'rostliny', 'rostlinyCesko', 'rozhledny', 'slavneStavby', 'snidane', 'snih', 'solnaJezera', 'sopky', 'sporty', 'stanice', 'starovek', 'stavby', 'stromy', 'technika', 'trojmezi', 'udalosti', 'umori', 'unesco', 'velkamesta', 'velkeOstrovy', 'vitr', 'vodopady', 'vylety', 'vynalezy', 'vyroba', 'vyska', 'zare', 'zeleznice', 'zeme', 'zemedelstvi', 'zemetreseni', 'znalosti', 'zoo', 'zvirata', 'zvirataCesko', 'hry', 'temaFotbal', 'temaHodiny', 'temaHranice', 'temaLetniCas', 'temaMapa', 'temaMeny', 'temaObdobi', 'temaPisma', 'temaSport', 'temaZasuvky', 'temaZitra'];

// [ikona, název, popis, akce] – akce = klíč do mapy funkcí z app.js. Popis je na dlaždici na jeden řádek, celý ho
// přečte 🔊 a je v nápovědě. Skupina s podskupinami má polozky = všechny dlaždice za sebou (hledání, testy).
export const OBJEVUJ = [
  {
    domov: 'objevuj', id: 'vesmir', popis: 'Planety a hvězdy', barva: '#9775fa', ikona: '🪐', nazev: '🪐 Vesmír', podskupiny: [
      { nazev: 'Planety a měsíce', polozky: [
        ['🪐', 'Sluneční soustava', 'Merkur, Venuše, Jupiter, Saturn, Uran a Neptun.', 'planety'],
        ['🚀', 'Do vesmíru', 'Oddal glóbus až ke Slunci a planetám – obíhají tam, kde právě jsou. Přibliž se k planetě a přistaneš na ní.', 'vesmir'],
        ['🌕', 'Měsíc', 'Krátery, měsíční moře a místa přistání Apolla.', 'mesic'],
        ['🔴', 'Mars', 'Olympus Mons, Valles Marineris a vozítka Curiosity a Perseverance.', 'mars'],
        ['🌙', 'Měsíce planet', 'Io se sopkami, Europa s oceánem, Titan s jezery…', 'mesicePlanet'],
        ['🕐', 'Den a rok na planetách', 'Na Venuši je den delší než rok!', 'denRok'],
        ['🌊', 'Příliv a odliv', 'Jak Měsíc hýbe mořem.', 'prilivOdliv'],
      ] },
      { nazev: 'Hvězdy a noční obloha', polozky: [
        ['🌌', 'Hvězdy a galaxie', 'Od Slunce k nejbližším hvězdám, přes Mléčnou dráhu až k dalekým galaxiím – ve skutečných vzdálenostech.', 'hvezdy'],
        ['🔭', 'Noční obloha dalekohledem', 'Opravdové fotky oblohy: souhvězdí česky, jasné hvězdy, galaxie a mlhoviny – přibliž si Andromedu nebo Orion.', 'obloha'],
        ['🌙', 'Dnes večer na obloze', 'Které planety uvidíš a kde, Měsíc a jeho fáze, přelety ISS a nejbližší zatmění.', 'vecer'],
        ['✨', 'Souhvězdí podle ročního období', 'Co je na obloze v zimě a co v létě.', 'souhvezdiObdobi'],
        ['📖', 'Báje o souhvězdích', 'Proč je na nebi medvědice, lovec Orion nebo Andromeda? Řecké příběhy ke hvězdám.', 'souhvezdiBaje'],
        ['📅', 'Vesmírný kalendář', 'Zatmění, meteorické roje a starty raket na rok dopředu.', 'vesmirnyKalendar'],
      ] },
      { nazev: 'Rakety a astronauti', polozky: [
        ['🧑‍🚀', 'Lidé ve vesmíru', 'Gagarin, Apollo 11, Vladimír Remek a další.', 'lideVesmir'],
        ['👩‍🚀', 'Kdo je teď ve vesmíru', 'Astronauti na ISS a na čínské stanici právě teď.', 'astronauti'],
        ['🛰️', 'Jak se žije na ISS', 'Spaní, jídlo, záchod a 16 východů Slunce za den.', 'issZivot'],
        ['🛰️', 'Voyager právě teď', 'Jak daleko jsou nejvzdálenější sondy – živé počítadlo.', 'voyager'],
        ['🛰️', 'Vesmírné sondy', 'Roboti, kteří zkoumají planety.', 'sondy'],
        ['⏱️', 'Příští starty raket', 'Kdy a odkud poletí další raketa do vesmíru – s odpočtem.', 'startyRaket'],
        ['🚀', 'Jak velké jsou rakety', 'Starship, Saturn V, Sojuz i Gagarinův Vostok – a vedle nich Petřínská rozhledna.', 'raketyVelikost'],
      ] },
      { nazev: 'Velikosti a pokusy', polozky: [
        ['🧑‍🚀', 'Já ve vesmíru', 'Kolik bys vážil(a) a kolik by ti bylo let na jiných planetách.', 'jaVeVesmiru'],
        ['⚽', 'Kdyby Slunce byl míč', 'Jak malé jsou planety a jak strašně daleko.', 'meritkoVesmiru'],
        ['📏', 'Jak velké to je?', 'Země, planety, Slunce a obří hvězdy vedle sebe.', 'velikosti'],
        ['💡', 'Cesta světlem', 'Od Země přes Slunce a hvězdy až k Andromedě – jak dlouho k nám letí světlo.', 'cestaSvetlem'],
        ['☀️', 'Slunce zblízka', 'Naše hvězda: zrnitý povrch a sluneční skvrny.', 'slunce'],
        ['⭐', 'Hvězdy proti Slunci', 'Jak malé je Slunce proti Betelgeuzi.', 'hvezdyVelikost'],
        ['🕐', 'Sluneční hodiny', 'Stín, který ukazuje čas.', 'slunecniHodiny'],
        ['🔤', 'Vesmírná abeceda', 'Od A jako astronaut po Ž jako žhavé jádro.', 'vesmirnaAbeceda'],
        ['🏆', 'Vesmírné rekordy', 'Nejteplejší planeta, nejvyšší hora, nejvzdálenější sonda…', 'vesmirneRekordy'],
      ] },
    ],
  },
  {
    domov: 'objevuj', id: 'minulost', popis: 'Dějiny a dinosauři', barva: '#f59f00', ikona: '⏳', nazev: '⏳ Minulost a čas', polozky: [
      ['📜', 'Mapy minulosti', 'Od Římské říše po rok 1993 – jak se měnily státy a říše.', 'dejiny'],
      ['🦕', 'Pravěká Země', 'Pangea, dinosauři a kde tehdy leželo Česko.', 'pravek'],
      ['🌗', 'Den a noc', 'Stroj času: kde je den a kde noc v kterýkoli den roku.', 'noc'],
      ['⏳', 'Časová osa Země', 'Od vzniku Země přes dinosaury a Římany až po dnešek.', 'casovaOsa'],
      ['🛰️', 'Dřív a dnes', 'Satelit v roce 2000 a teď: vysychající jezera, mizející prales, nová města.', 'driveDnes'],
    ],
  },
  {
    domov: 'objevuj', id: 'svet', popis: 'Státy a zvyky', barva: '#4dabf7', ikona: '🌍', nazev: '🌍 Svět a lidé', polozky: [
      ['🎲', 'Náhodný stát', 'Překvap mě – kam se dnes podíváme?', 'nahodnyStat'],
      ['📋', 'Seznam států', 'Všechny státy pod sebou – podle světadílů, abecedy, velikosti nebo počtu lidí.', 'seznamStatu'],
      ['💡', 'Věděl jsi, že…?', 'Zajímavosti o světadílech a o Zemi.', 'zajimavosti'],
      ['🧒', 'Den dětí ve světě', 'Jak žijí děti v Japonsku, Keni nebo Mongolsku.', 'detiSveta'],
      ['🪁', 'Hry dětí ve světě', 'Na co si hrají děti jinde – kabaddi, kendama, piňata. Zkus to taky!', 'hrySveta'],
      ['🎂', 'Narozeniny ve světě', 'Piňata v Mexiku, nudle dlouhého života v Číně, vlajka v okně v Dánsku – jak se slaví jinde?', 'narozeninySveta'],
      ['💃', 'Tance světa', 'Polka z Čech, tango z Argentiny, haka z Nového Zélandu, flamenco ze Španělska.', 'tanceSveta'],
      ['👘', 'Tradiční oblečení', 'Kimono, sárí, kilt, pončo nebo moravský kroj – co se kde nosí na svátky?', 'obleceniSveta'],
      ['🏠', 'Jak se bydlí ve světě', 'Jurta, iglú, dům na kůlech, hausbót nebo roubenka – kde jak lidé bydlí?', 'bydleniSveta'],
      ['🔢', 'Počítání do deseti', 'Jedna, dva, tři anglicky, německy, japonsky i svahilsky – s výslovností a hlasem.', 'cislaSveta'],
      ['📅', 'Kalendář svátků', 'Co se kde slaví – Vánoce na pláži, svátek barev, svátek světel…', 'kalendar'],
      ['📻', 'Pusť náhodné rádio', 'Zapne rádia na glóbu a pustí stanici odněkud ze světa.', 'radia'],
      ['🌃', 'Kde žije nejvíc lidí', 'Světla měst v noci z družice – kde svítí nejvíc, tam žije nejvíc lidí.', 'svetVNoci'],
      ['🌃', 'Česko v noci', 'Světla měst z družice – nejjasněji svítí Praha. Najdeš Brno, Ostravu a Plzeň?', 'ceskoVNoci'],
      ['🇨🇿', 'Česko v číslech', 'Kolik nás je, kolik máme obcí a okresů, co je u nás nejvyšší, nejnižší a nejmenší.', 'ceskoVCislech'],
      ['🌤️', 'Kam o víkendu', 'Jaké bude počasí a kam na výlet kousek od domova – do deště i na slunce.', 'kamOVikendu'],
      ['✈️', 'Cesta snů', 'Poskládej si cestu přes víc států – glóbus ji nakreslí a spočítá kilometry.', 'cestaSnu'],
      ['🦜', 'Papoušek Kuba radí', 'Tipy, co všechno jde na glóbu dělat.', 'kuba'],
    ],
  },
  {
    domov: 'objevuj', id: 'priroda', popis: 'Počasí a krajina', barva: '#51cf66', ikona: '🌋', nazev: '🌋 Příroda a počasí', polozky: [
      ['🐙', 'Co žije v hlubinách moře', 'Od delfínů u hladiny po rybky v 8 300 m – a v jaké hloubce leží Titanic?', 'hlubinyMore'],
      ['🌍', 'Proč máme roční období?', 'Animace: Země obíhá Slunce s nakloněnou osou.', 'rocniObdobi'],
      ['🪁', 'Proč fouká vítr', 'Pasáty, západní větry u nás, monzun a proč se bouře točí do kruhu.', 'vetry'],
      ['🌡️', 'Proč je kde teplo', 'Proč je u rovníku horko a u pólů zima? Posuň jezdcem od rovníku k pólu a uvidíš skutečná města.', 'teplo'],
      ['💧', 'Pusť kapku', 'Kudy teče voda z Vltavy, Dunaje nebo Nilu až do moře.', 'kapka'],
      ['⛰️', 'Mořské dno a hory v řezu', 'Mariánský příkop, Everest a podmořské hory.', 'rezy'],
    ],
  },
  {
    domov: 'objevuj', id: 'nastroje', popis: 'Změř nebo kresli', barva: '#74c0fc', ikona: '🧭', nazev: '🧭 Nástroje', polozky: [
      ['📍', 'Kde jsem?', 'Tvoje poloha, východ Slunce a protinožci.', 'kdeJsem'],
      ['✈️', 'Letíme do…', 'Naplánuj cestu: jak daleko to je, jak dlouho se letí a co si zabalit.', 'cesta'],
      ['🏡', 'Můj domov', 'Jak daleko to máš k moři, do Prahy a na Sněžku? A který hrad je nejblíž?', 'mujDomov'],
      ['📏', 'Změřit vzdálenost', 'Vyber na mapě dvě místa.', 'mereni'],
      ['📐', 'Změřit plochu', 'Označ na mapě rohy oblasti.', 'mereniPlochy'],
      ['✏️', 'Kreslení po glóbu', 'Nakresli trasu výletu nebo zakroužkuj moře.', 'kreslit'],
      ['🧭', 'Kompas', 'Glóbus se natočí podle toho, kam míří telefon nebo tablet.', 'kompas'],
      ['🕐', 'Let přes časová pásma', 'Kolik bude hodin v Tokiu, až tam přiletíme?', 'letovyCas'],
      ['🏙️', 'Města ve 3D', 'Praha, Paříž, New York… budovy ve skutečné výšce.', 'mesta3d'],
      ['📏', 'Změř stín', 'Venku změř tyč a její stín – glóbus spočítá, jak vysoko je Slunce.', 'zmerStin'],
      ['📸', 'Snímek glóbu', 'Ulož si obrázek toho, co je teď na glóbu.', 'snimekGlobu'],
    ],
  },
  {
    domov: 'objevuj', id: 'tisk', popis: 'Mapy a listy', barva: '#adb5bd', ikona: '🖨️', nazev: '🖨️ Tisk a stažení', polozky: [
      ['🖨️', 'Vytisknout tento výřez', 'Slepá mapa, mapa s názvy nebo pracovní list z toho, co je teď vidět.', 'tisk'],
      ['⤓', 'Slepé a další mapy ke stažení', 'Hotové mapy světadílů a Česka – i slepé a obrysové, přesně na A4.', 'stahovani'],
      ['🖨️', 'Listy k tisku: vlajky, zvířata, příroda a Česko', 'Vlajky kontinentů k vybarvení, kde žijí zvířata, co jí, kartičky, okresy se SPZ, trojmezí, hodiny… Na A4 s klíčem.', 'listyKTisku'],
      ['🗺️', 'Mapa Evropy s názvy k tisku', 'Mapa států Evropy s názvy – nebo slepá mapa či pracovní list s čísly, jak si vybereš.', 'tiskEvropy'],
      ['📝', 'Hlavní města Evropy – pracovní list', 'Doplň hlavní města k vlajkám. Na tisk, s klíčem.', 'tiskMestEvropy'],
      ['🖍️', 'Kraje Česka k vybarvení', 'Slepá mapa krajů s úkoly na tisk.', 'tiskKraju'],
      ['🏙️', 'Krajská města k doplnění', 'Slepá mapa krajů s tečkami krajských měst – doplň jejich jména (tisk).', 'tiskKrajuMesta'],
      ['🌊', 'Řeky Česka k popisu', 'Slepá mapa s dvanácti očíslovanými řekami – napiš jejich jména (tisk, s nápovědou).', 'tiskRek'],
      ['⛰️', 'Pohoří Česka k popisu', 'Slepá mapa s dvanácti očíslovanými pohořími – Krkonoše, Šumava… (tisk, s nápovědou).', 'tiskPohori'],
      ['🌐', 'Glóbus k vystřižení', 'Vytiskni 12 dílků mapy světa, vystřihni je a nalep na míček – máš vlastní glóbus!', 'tiskGlobusu'],
      ['🪐', 'Plakát Sluneční soustava', 'Vytiskni si plakát s osmi planetami a zajímavostmi o každé z nich.', 'tiskPlakatuSoustavy'],
      ['📜', 'Časová osa dějin Česka', 'Na tisk: od Sámovy říše přes Karla IV. a Husa po rok 1989 a vstup do Evropské unie.', 'tiskOsyCeska'],
      ['🧳', 'Deník cestovatele na papír', 'Vytiskni si stránku do deníku z výletu – kam, s kým, vlajka a obrázek.', 'tiskDeniku'],
      ['🥾', 'Zeměpisná procházka', 'Úkoly na vycházku: najdi sever podle Slunce, změř krokem 100 metrů, zjisti, kudy teče voda. Na tisk.', 'tiskProchazky'],
      ['🏴‍☠️', 'Mapa pokladu k tisku', 'Nakresli mapu pokoje nebo zahrady, schovej poklad a napiš nápovědy se světovými stranami.', 'tiskMapyPokladu'],
      ['✂️', 'Domino vlajek k vystřižení', 'Vytiskni si domino – ke jménu státu přilož kostku s jeho vlajkou.', 'tiskDomina'],
      ['🎲', 'Kostka se světadíly k vystřižení', 'Slep si kostku – na kterou stranu padne, z toho světadílu vyjmenuj stát.', 'tiskKostky'],
      ['🏁', 'Závod po Evropě – desková hra', 'Vytiskni hrací plán: z Prahy kolem Evropy a zpátky, s kostkou a zvláštními políčky.', 'tiskZavodu'],
    ],
  },
  {
    domov: 'hraj', id: 'dnes', popis: 'Denní výzvy', barva: '#fcc419', ikona: '☀️', nazev: '☀️ Dnes', polozky: [
      ['☀️', 'Otázka dne', 'Každý den jedna nová – sbírej sérii.', 'den'],
      ['📅', 'Kvíz týdne', 'Každé pondělí nová sada – celý týden stejné otázky pro celou rodinu. Kdo zodpoví nejvíc?', 'kvizTydne'],
      ['🏅', 'Denní výzva', 'Tři úkoly na dnešek.', 'denniVyzva'],
      ['💰', 'Tajný poklad týdne', 'Hledej poklad schovaný na glóbu – teplo, nebo zima?', 'poklad'],
      ['🌍', 'Stát dne', 'Každý den jiný stát – co o něm víš?', 'statDne'],
      ['🐾', 'Zvíře dne', 'Každý den jiné zvíře a kde žije.', 'zvireDne'],
      ['🪐', 'Planeta dne', 'Každý den jedna planeta sluneční soustavy.', 'planetaDne'],
      ['🧩', 'Hádanka dne', 'Každý den jedna nová – uhodneš ji?', 'hadanka'],
      ['📷', 'Fotka dne', 'Vybraná fotografie dne z Wikimedia Commons.', 'fotkaDne'],
      ['🛰️', 'Satelitní snímek dne', 'Zajímavé místo na Zemi z vesmíru.', 'snimekDne'],
      ['😄', 'Zeměpisný vtip dne', 'Každý den jeden vtip.', 'vtipDne'],
      ['🎄', 'Adventní kalendář', 'Každý den v prosinci jedno okénko – vánoční zvyk jedné země a glóbus tam přiletí.', 'advent'],
    ],
  },
  {
    domov: 'hraj', id: 'kvizy', popis: 'Otázky a odpovědi', barva: '#22b8cf', ikona: '🎯', nazev: '🎯 Kvízy', podskupiny: [
      { nazev: 'Na glóbu a náhodně', polozky: [
        ['🎯', 'Kvíz na mapě', 'Najdi stát, město, řeku nebo horu na slepém glóbu – vyber si téma.', 'kviz'],
        ['🎲', 'Překvap mě kvízem', 'Náhodný rychlý kvíz – nejdřív ty, které jsi ještě nehrál/a.', 'nahodnyKviz'],
        ['🏝️', 'Obrysy řek, ostrovů, hor a poloostrovů', 'Poznáš Nil, Island, Alpy nebo Skandinávii podle tvaru?', 'kvizObrysy'],
        ['📸', 'Hlavní města podle fotky', 'Poznáš město na fotce?', 'kvizMestaFoto'],
        ['🏛️', 'Slavné stavby podle fotky', 'Eiffelova věž, Koloseum, Tádž Mahal… poznáš je z fotky? Glóbus pak přiletí až k nim.', 'kvizStavbyFoto'],
      ] },
      { nazev: 'Státy, vlajky a města', polozky: [
        ['🌍', 'Světadíly pro malé', 'Na kterém světadílu leží…?', 'rychly_svetadily'],
        ['🏳️', 'Najdi vlajku (pro nečtenáře)', 'Hlas řekne stát, ty klepneš na správnou vlajku – číst nemusíš.', 'rychly_najdiVlajku'],
        ['🏳️', 'Kvíz: rozlišuj podobné vlajky', 'Rumunsko, nebo Čad? Irsko, nebo Pobřeží slonoviny?', 'rychly_podobneVlajky'],
        ['🤝', 'Kvíz: kolik má sousedů?', 'S kolika státy sousedí?', 'rychly_sousede'],
        ['👨‍👩‍👧', 'Víc lidí než Česko?', 'Žije tam víc, nebo míň lidí než u nás?', 'rychly_vicNezCesko'],
        ['🌊', 'Kvíz: u moře, nebo bez moře?', 'Leží Švýcarsko u moře? A Portugalsko?', 'rychly_more'],
        ['🏝️', 'Kvíz: ostrovní státy', 'Který stát leží celý na ostrovech – Island, Japonsko, Kuba, nebo Maledivy?', 'rychly_ostrovniStaty'],
        ['💰', 'Kvíz: měny světa', 'Jakými penězi se kde platí?', 'rychly_meny'],
        ['🏷️', 'Kvíz: jak se dřív jmenovaly?', 'Cejlon, Siam, Persie nebo Barma – které dnešní státy to jsou?', 'rychly_jmena'],
        ['🔤', 'Kvíz: co znamená jméno státu?', 'Island je ledová země a Argentina stříbrná. A co znamená Kamerun?', 'rychly_vyznam'],
        ['🎂', 'Kvíz: nejmladší státy', 'Jižní Súdán, Kosovo, Černá Hora i Česko – kdy vznikly?', 'rychly_mladeStaty'],
        ['🧑‍🤝‍🧑', 'Kvíz: jak se jmenují obyvatelé?', 'Francouz a Francouzka, Řek a Řekyně – odkud kdo je?', 'rychly_obyvatele'],
        ['🦁', 'Kvíz: zvířata a symboly států', 'Klokan, panda, kivi nebo galský kohout – ke kterému státu patří?', 'rychly_symboly'],
        ['📜', 'Kvíz: krátká historie – který stát?', 'Přečti si tři věty z dějin a hádej, o kterém státě jsou.', 'rychly_historieStatu'],
        ['📅', 'Kvíz: od kdy je stát samostatný?', 'Česko 1993, Slovensko 1993, Indie 1947 – víš, kdy vznikly státy?', 'rychly_vznikStatu'],
        ['🧭', 'Kvíz: které město je severněji?', 'Berlín, nebo Vídeň? Madrid, nebo Řím? Které hlavní město je blíž severnímu pólu?', 'rychly_severneji'],
        ['🧭', 'Kvíz: polokoule a rovník', 'Leží Austrálie na jižní polokouli? A Brazílie na západní? Které město je blíž rovníku?', 'rychly_polokoule'],
        ['🕐', 'Kvíz: kolik je tam hodin?', 'Když je u nás ráno, v Japonsku je večer.', 'rychly_hodiny'],
        ['🚗', 'Kvíz: vlevo, nebo vpravo?', 'Kde jezdí auta po levé straně silnice.', 'rychly_jizda'],
        ['🔌', 'Kvíz: poznáš zásuvku?', 'Britská má tři hranaté dírky, americká dvě štěrbiny – ve které zemi je která?', 'rychly_zasuvky'],
        ['📝', 'Kvíz: poznáš písmo?', 'Привет, 你好, مرحبا – ve kterém státě se takhle píše „ahoj“?', 'rychly_pisma'],
        ['🚢', 'Kvíz: doplul bys tam lodí?', 'Z Prahy do moře po Labi, z Chicaga do Atlantiku – a kudy vede Suez a Panama?', 'rychly_lodniCesta'],
        ['✈️', 'Kvíz: kam letí letadlo?', 'Letadlo letí z Prahy na jihozápad 1 700 km – kam doletí? Světové strany a vzdálenosti.', 'rychly_letadlo'],
        ['🏞️', 'Kvíz: řeky hlavních měst', 'Praha a Vltava, Paříž a Seina – na které řece leží Londýn, Káhira nebo Bangkok?', 'rychly_rekyHlavnichMest'],
        ['🌊', 'Kvíz: kterou řekou vede hranice?', 'Odra, Rýn, Dunaj, Rio Grande nebo naše Dyje – která řeka odděluje dva státy?', 'rychly_hranicniReky'],
        ['🌊', 'Kvíz: kudy teče řeka?', 'Kterým státem protéká Dunaj, Rýn, Nil nebo Mekong?', 'rychly_rekyStaty'],
      ] },
      { nazev: 'Česko', polozky: [
        ['🇨🇿', 'Kvíz: sousedé Česka pro nejmenší', 'Kdo je náš soused a na které straně leží?', 'rychly_sousedeCeska'],
        ['🗺️', 'Kvíz: kraj podle tvaru', 'Poznáš kraj Česka jen podle obrysu?', 'rychly_krajTvar'],
        ['🏞️', 'Kvíz: ve kterém kraji to je?', 'Sněžka, Lipno, Karlštejn – ve kterém kraji leží?', 'rychly_krajKde'],
        ['📸', 'Česká města podle fotky', 'Poznáš Olomouc, Plzeň nebo Liberec z fotky? Glóbus pak ukáže, kde leží.', 'kvizCzMestaFoto'],
        ['🏔️', 'Kvíz: hory Česka', 'Která hora je nejvyšší v Krkonoších nebo na Šumavě?', 'rychly_horyCeska'],
        ['🏙️', 'Kvíz: která řeka teče městem?', 'Praha a Vltava, Brno a Svratka – poznáš řeky měst?', 'rychly_rekyMest'],
        ['🏡', 'Kvíz: obce kolem domova', 'Která obec je nejblíž tvému domovu a kterým směrem leží sousední obce?', 'rychly_okoli'],
        ['🗺️', 'Kvíz: Čechy, Morava, nebo Slezsko?', 'Leží Jihlava v Čechách, nebo na Moravě? A Opava? Poznáš historickou zemi města?', 'rychly_zemeMest'],
        ['🗺️', 'Kvíz: okresy a kraje', 'Do kterého kraje patří okres Benešov, Jeseník nebo Tachov?', 'rychly_okresyKraje'],
        ['🚗', 'Kvíz: značky aut v krajích', 'Auto s písmenem B na značce je z… Jihomoravského kraje!', 'rychly_spz'],
        ['🚙', 'Kvíz: staré značky okresů', 'Auto se značkou BN bylo z Benešova – poznáš okresy podle starých SPZ?', 'rychly_spzOkresu'],
        ['🛣️', 'Kvíz: kam vede dálnice?', 'D1 do Brna, D5 do Plzně, D8 do Drážďan – víš, kam jezdíme?', 'rychly_dalnice'],
        ['🚴', 'Kvíz: kudy vede cyklostezka?', 'Vede Labská stezka přes Děčín, nebo přes Brno? Poznáš města na dálkových cyklotrasách?', 'rychly_cyklostezky'],
        ['🥨', 'Kvíz: čím je známé české město?', 'Perník, tvarůžky, okurky nebo Jízda králů – které město to je?', 'rychly_ceskaMista'],
        ['🏙️', 'Kvíz: ve kterém městě je památka?', 'Špilberk, Techmania, Samsonova kašna – ve kterém městě jsou?', 'rychly_pamatkyMest'],
        ['🎓', 'Kvíz: slavní Češi', 'Kde se narodil Smetana nebo Jágr? A kdo vymyslel Krtečka?', 'rychly_slavniCesi'],
        ['👑', 'Kvíz: kdo vládl dřív?', 'Svatý Václav, Karel IV., Jiří z Poděbrad – kdo byl dřív?', 'rychly_panovniciDriv'],
        ['🎎', 'Kvíz: české tradice', 'Čarodějnice, pomlázka, Mikuláš, Morana a Tři králové – kdy a jak se slaví?', 'rychly_tradice'],
        ['🐉', 'Kvíz: ve kterém kraji je pověst?', 'Blaník, Říp, Golem, Bílá paní – kde se pověsti odehrávají?', 'rychly_povestiKraj'],
        ['🌷', 'Kvíz: kde u nás roste vzácná rostlina?', 'Koniklec, kandík psí zub, zvonek český – kde rostou?', 'rychly_rostlinyCeska'],
        ['🦊', 'Kvíz: kde u nás žije zvíře?', 'Rys, vlk, medvěd nebo vydra – ve kterých horách a krajích je potkáš?', 'rychly_zvirataCeska'],
        ['♨️', 'Kvíz: které lázně to jsou?', 'Poznáš lázně podle popisu – Vřídlo, Vincentka, slatina?', 'rychly_lazneCeska'],
        ['🏭', 'Kvíz: co se kde v Česku vyrábí?', 'Auta, tužky, klavíry, boty nebo korálky – které město to je?', 'rychly_vyrobaCeska'],
        ['⛏️', 'Kvíz: technické památky', 'Doly, vysílače, lanovky a elektrárny – kde je najdeš?', 'rychly_technikaCeska'],
        ['🗼', 'Kvíz: která rozhledna je vyšší?', 'Dvě rozhledny – víš, která je vyšší?', 'rychly_rozhlednyVyssi'],
        ['💧', 'Kvíz: přehrady a rybníky', 'Lipno, Orlík, Rožmberk – poznáš je podle popisu?', 'rychly_prehradyCeska'],
      ] },
      { nazev: 'Zvířata a příroda', polozky: [
        ['🔊', 'Zvuky zvířat', 'Poslechni si zvuk a hádej zvíře.', 'kvizZvuky'],
        ['🦁', 'Kde žije zvíře?', 'Fotka zvířete – klepni na glóbus tam, kde žije.', 'kvizZvirata'],
        ['🌍', 'Kvíz: které zvíře žije v tomhle státě?', 'Klokan, nebo panda? Které ze čtyř zvířat žije v Austrálii, v Česku nebo v Brazílii?', 'rychly_zvireStatu'],
        ['🐾', 'Kvíz: kde zvíře žije?', 'V savaně, v pralese, nebo v moři? Prostředí zvířat ze Zvířat světa.', 'rychly_prostrediZvirat'],
        ['🍽️', 'Kvíz: co jí zvíře?', 'Bambus, maso, nebo krill? Víš, co jí panda, lev nebo keporkak?', 'rychly_potravaZvirat'],
        ['📏', 'Kvíz: které zvíře je větší?', 'Žirafa, nebo slon? Kosatka, nebo žralok? Porovnej velikosti.', 'rychly_velikostZvirat'],
        ['💨', 'Kvíz: které zvíře je rychlejší?', 'Gepard, nebo lev? Sob, nebo medvěd? Kdo by vyhrál závod?', 'rychly_rychlostZvirat'],
        ['🛡️', 'Kvíz: ohrožené, nebo ne?', 'Je panda ohrožená? A liška? Hádej podle Červeného seznamu.', 'rychly_ohrozeniZvirat'],
        ['🐼', 'Kvíz: kde žije ohrožené zvíře?', 'Tygři, pandy, gorily a nosorožci – ve které zemi žijí?', 'rychly_ohrozenaStat'],
        ['🤔', 'Kvíz: pravda, nebo lež o zvířatech?', 'Žije lední medvěd v poušti? Je panda masožravec? Rozhodni, co je pravda.', 'rychly_pravdaLezZvirata'],
        ['🔍', 'Kvíz: které zvíře sem nepatří?', 'Tři zvířata žijí ve stejném prostředí – najdi to čtvrté, které ne.', 'rychly_nepatriZvirata'],
        ['🏆', 'Kvíz: rekordní zvířata', 'Které zvíře je nejrychlejší, největší nebo nejstarší?', 'rychly_rekordniZvirata'],
        ['🏝️', 'Kvíz: ostrovy zvířat', 'Ke které zemi patří Galapágy, Špicberky nebo Vánoční ostrov?', 'rychly_ostrovyZvirat'],
        ['🦖', 'Kvíz: dinosauři', 'Žil tyranosaurus v juře, nebo ve křídě? A kde našli velociraptora?', 'rychly_dinosauri'],
        ['🦁', 'Kdo koho jí?', 'Tráva, zebra, lev – seřaď potravní řetězec od rostliny po lovce.', 'potravniRetezce'],
        ['🌳', 'Kvíz: kdo žije v jaké krajině?', 'Lev, sob, nebo kakaovník – ve které přírodní krajině je najdeš?', 'rychly_krajinyZivot'],
        ['🌸', 'Kvíz: kdy kvete?', 'Bledule, koniklec, nebo hořec – co kvete brzy na jaře a co až v létě?', 'rychly_kdyKvete'],
        ['🌱', 'Kvíz: kde roste ve světě?', 'Baobab, sekvoje, raflézie nebo kakaovník – odkud jsou?', 'rychly_rostlinySveta'],
        ['⛰️', 'Kvíz: nejvyšší hory', 'Která hora je nejvyšší v Itálii nebo v Japonsku?', 'rychly_hory'],
        ['⛰️', 'Kvíz: ve kterém pohoří je…?', 'Mont Blanc, Everest, Sněžka – poznáš jejich pohoří?', 'rychly_horyPohori'],
        ['⛰️', 'Kvíz: která hora je vyšší?', 'Kilimandžáro, nebo Mont Blanc? Dvě nejvyšší hory států – která je vyšší?', 'rychly_vyssiHora'],
        ['🏜️', 'Kvíz: pouště a pralesy', 'Kde leží Sahara, Gobi a Atacama? A kde roste největší prales?', 'rychly_pouste'],
        ['🌡️', 'Kvíz: kde je tepleji?', 'Káhira, nebo Oslo? Kde je v lednu tepleji a kde víc prší?', 'rychly_teplo'],
        ['🌗', 'Kvíz: den, nebo noc – právě teď?', 'Je teď v Tokiu den, nebo noc? Glóbus to spočítá podle Slunce.', 'rychly_denNoc'],
        ['✨', 'Kvíz: divy přírody', 'Poznáš div přírody podle popisu – drak, varan, nebo podzemní řeka?', 'rychly_divyPrirody'],
        ['⛲', 'Kvíz: gejzíry a horké prameny', 'Old Faithful, Strokkur nebo opičí lázně – ve které zemi jsou?', 'rychly_gejziry'],
        ['🧂', 'Kvíz: solná jezera', 'Solné zrcadlo, růžové jezero, nebo moře, ve kterém se nedá potopit?', 'rychly_solnaJezera'],
      ] },
      { nazev: 'Vesmír', polozky: [
        ['🎯', 'Vesmírný kvíz', 'Planety, hvězdy, galaxie a lidé ve vesmíru.', 'vesmirKviz'],
        ['🪐', 'Kvíz: poznáš planetu?', 'Rezavý Mars, pruhovaný Jupiter, modrý Neptun – poznáš je podle povrchu?', 'rychly_povrchy'],
        ['🎯', 'Kvíz: měsíce a sondy', 'Kolem čeho obíhá Titan? Kam letí Juno?', 'kvizMesiceSondy'],
        ['✨', 'Kvíz souhvězdí', 'Poznáš Orion nebo Velký vůz podle tvaru?', 'kvizSouhvezdi'],
      ] },
      { nazev: 'Lidé a dějiny', polozky: [
        ['👋', 'Kvíz: jak se zdraví ve světě?', 'Bonjour, Hola, Konničiwa… Poznáš, ve kterém jazyce se takhle zdraví?', 'rychly_pozdravy'],
        ['🌍', 'Kvíz: odkud je to?', 'Kimono, jurta, tango, piňata – ze které země to je?', 'rychly_zvykySveta'],
        ['🎄', 'Kvíz: Vánoce ve světě', 'Kdo nosí dárky v Rusku, Itálii nebo Španělsku? A kde se slaví na pláži?', 'rychly_vanoce'],
        ['📖', 'Kvíz: odkud je pohádka?', 'Pinocchio, Malá mořská víla, Mauglí, Krteček – ze kterého státu jsou?', 'rychly_pohadky'],
        ['🏅', 'Sportovní kvíz', 'Odkud je Usain Bolt, kde vzniklo judo a kdo vyhrál mistrovství světa 2026?', 'rychly_sport'],
        ['🏅', 'Kvíz: odkud je sport?', 'Hokej, judo, volejbal nebo capoeira – ve které zemi vznikly?', 'rychly_sporty'],
        ['🧸', 'Kvíz: odkud jsou hračky?', 'Lego, matrjoška, Rubikova kostka nebo tetris – kde je vymysleli?', 'rychly_hracky'],
        ['⏳', 'Kvíz: co bylo dřív?', 'Karlův most, nebo Kolumbus? Titanic, nebo první let do vesmíru?', 'rychly_drive'],
        ['🕰️', 'Kvíz: komu patřilo území?', 'Čí bylo území dnešního Česka v roce 1500? A Egypta v roce 1648? Z map minulosti.', 'rychly_rise'],
        ['🧭', 'Kvíz: objevitelé', 'Kolumbus, Magalhães, Amundsen, Armstrong – kdo co dokázal?', 'rychly_objevitele'],
        ['💡', 'Kvíz: kde vznikl vynález?', 'Kolo, papír, kompas nebo knihtisk – ve které zemi vznikly?', 'rychly_vynalezyStat'],
        ['🎵', 'Kvíz: odkud je hudební nástroj?', 'Didgeridoo, sitár, dudy nebo balalajka – ze které země jsou?', 'rychly_nastrojeStat'],
        ['🏛️', 'Kvíz: dávné civilizace', 'Mayové, Chetité nebo Kušité – ve které dnešní zemi žili?', 'rychly_starovek'],
        ['🏺', 'Kvíz: nejstarší města', 'Ve které dnešní zemi leží Jericho, Uruk nebo Caral?', 'rychly_nejstarsiMesta'],
        ['🦴', 'Kvíz: pravěcí lidé', 'Ve které dnešní zemi našli Lucy, hobita nebo Pekingského člověka?', 'rychly_pravekLide'],
        ['🛶', 'Kvíz: města na vodě', 'Ve které zemi jsou Benátky, Ganvié nebo Kampong Ayer?', 'rychly_mestaNaVode'],
        ['🚢', 'Kvíz: slavné lodě', 'Poznáš loď podle jejího příběhu?', 'rychly_lode'],
        ['⚓', 'Kvíz: majáky světa', 'Ve které zemi svítí Herkulova věž nebo maják na konci světa?', 'rychly_majaky'],
        ['🕰️', 'Kvíz: orloje a slavné hodiny', 'Kostlivec, kulička v 11 hodin, nebo medvídci – které hodiny to jsou?', 'rychly_orloje'],
        ['🔺', 'Kvíz: trojmezí', 'Které tři státy se potkávají u Hrčavy, na Šumavě nebo v Basileji?', 'rychly_trojmezi'],
        ['🌈', 'Kvíz: barevná místa', 'Ve které zemi jsou duhové hory, růžové jezero nebo svítící pláž?', 'rychly_barevnaMista'],
        ['📚', 'Kvíz: místa ze slavných knih', 'Ze které knížky je švýcarská pastvina, vila ve Švédsku nebo ostrov v Tichém oceánu?', 'rychly_knihy'],
      ] },
      { nazev: 'Čtení, slova a počítání', polozky: [
        ['📄', 'Čtení s porozuměním', 'Krátký text o státě a tři otázky – kdo pozorně čte, ví odpověď.', 'rychly_cteni'],
        ['🤔', 'Pravda, nebo lež?', 'Je Francie větší než Německo? Rozhodni!', 'rychly_pravdaLez'],
        ['🤔', 'Kvíz: pravda, nebo lež? Zajímavosti', 'Je Velká čínská zeď vidět z Měsíce? Má velbloud ve hrbu vodu? 30 tvrzení s vysvětlením.', 'rychly_zajimavosti'],
        ['❓', 'Kvíz: Proč?', 'Proč je v Antarktidě zima, proč je obloha modrá a proč je moře slané?', 'rychly_proc'],
        ['✍️', 'Kvíz: velká písmena v názvech', 'Severní moře, nebo Severní Moře? Čeština v zeměpise.', 'rychly_pravopis'],
        ['🧀', 'Kvíz: francouzský, nebo italský?', 'Sýr z Francie je francouzský – přídavná jména od států.', 'rychly_pridavna'],
        ['🇬🇧', 'Kvíz: barvy a zvířata anglicky', 'Red, blue, lion, elephant – 🔊 přečte anglicky.', 'rychly_anglicky'],
        ['➗', 'Počítání se zeměpisem', 'Kolikrát je Francie větší než Česko? Co znamená měřítko 1 : 100 000? Slovní úlohy.', 'rychly_matika'],
      ] },
    ],
  },
  {
    domov: 'hraj', id: 'hry', popis: 'Pexeso a hádanky', barva: '#ff922b', ikona: '🎲', nazev: '🎲 Hry', podskupiny: [
      { nazev: 'Karty a vlajky', polozky: [
        ['🃏', 'Pexeso', 'Najdi dvojice: vlajka a stát, stát a hlavní město – sám nebo ve dvou.', 'pexeso'],
        ['🎴', 'Kvarteto států', 'Karetní hra proti počítači: přebij soupeře rozlohou, obyvateli nebo horami.', 'kvarteto'],
        ['🎯', 'Bingo vlajek', 'Glóbus vyvolává státy, ty hledáš vlajky na kartě.', 'bingo'],
        ['🎈', 'Balónky s vlajkami', 'Klepni na balónek se správnou vlajkou, než uletí!', 'balonky'],
        ['🖍️', 'Omalovánka vlajek', 'Vybarvi vlajku podle paměti.', 'omalovanka'],
      ] },
      { nazev: 'Se zvířaty', polozky: [
        ['🐾', 'Hledačka zvířat', 'Najdi na glóbu, kde žije pět zvířat z pralesa, moře, hor nebo savany – každé kolo jiné prostředí.', 'hledackaZvirat'],
        ['🏠', 'Zvířata do domečků', 'Kde bydlí lev, tučňák nebo velbloud? Rozřaď zvířata do jejich domečků.', 'domecky'],
        ['🍽️', 'Krmení zvířat', 'Rostliny, maso, nebo hmyz? Dej každému zvířeti správnou misku.', 'krmeniZvirat'],
        ['🐭', 'Od nejmenšího po největší', 'Seřaď zvířata podle velikosti – od ledňáčka po slona.', 'odMalych'],
        ['🏁', 'Rychlejší vyhrává', 'Závod zvířat: tipni si, kdo bude v cíli první – gepard, nebo pštros?', 'zavodZvirat'],
        ['⚖️', 'Váha zvířat – houpačka', 'Kolik zeber vyváží slona? Vyrovnej houpačku.', 'houpacka'],
      ] },
      { nazev: 'Hledání na mapě', polozky: [
        ['🧩', 'Skládačka', 'Přetáhni obrys státu nebo kraje na jeho místo na glóbu.', 'skladacka'],
        ['⚡', 'Rychlé prsty', 'Kolik států najdeš na mapě za jednu minutu?', 'rychlePrsty'],
        ['🔎', 'Hledačka', 'Najdi na glóbu nejvyšší horu, poušť nebo sopku – bez názvů, jen podle „teplo, zima“.', 'hledacka'],
        ['🦖', 'Dinosauří expedice', 'Najdi na glóbu, kde našli tyranosaura, velociraptora i jediného dinosaura z Česka.', 'dinoExpedice'],
        ['🧭', 'Kterým směrem?', 'Sever, jih, východ, nebo západ? Kterým směrem pojedeš z jednoho města Česka do druhého.', 'kterymSmerem'],
        ['🚶', 'Cesta po sousedech', 'Dojdi z jednoho státu do druhého přes sousedy.', 'cestaSousedy'],
        ['🧭', 'Co je dál na sever?', 'Které hlavní město je dál na sever, jih, východ nebo západ.', 'naSever'],
        ['🔺', 'Najdi trojmezí', 'Kde se potkávají hranice tří států? Najdi trojmezí Česka i světa – bez názvů na mapě.', 'najdiTrojmezi'],
      ] },
      { nazev: 'Slova a hádanky', polozky: [
        ['🎈', 'Hádej stát (balónky)', 'Hádej písmena – za chybu praskne balónek.', 'sibenice'],
        ['🕵️', 'Kdo jsem?', 'Hádej stát podle nápověd – čím dřív, tím víc bodů.', 'kdoJsem'],
        ['🔤', 'Osmisměrka', 'Najdi státy Evropy v mřížce písmen.', 'osmismerka'],
        ['✏️', 'Město, jméno, zvíře', 'Stát, hlavní město a zvíře na jedno písmeno.', 'mjz'],
        ['🔍', 'Kdo sem nepatří?', 'Tři státy mají něco společného – jeden ne. Najdi vetřelce!', 'kdoNepatri'],
        ['⚽', 'Slovní fotbal', 'Stát nebo město na poslední písmeno – proti počítači.', 'slovniFotbal'],
        ['🌉', 'Stavitel mostů', 'Logická hra: spoj ostrovy mosty podle čísel – mosty se nesmí křížit.', 'stavitelMostu'],
      ] },
      { nazev: 'Odhady a řazení', polozky: [
        ['⬆️', 'Výš nebo níž?', 'Který stát je větší, lidnatější, má vyšší horu – a kde je tento měsíc tepleji?', 'vysNiz'],
        ['📏', 'Seřaď podle velikosti', 'Od největšího státu po nejmenší.', 'seradStaty'],
        ['👥', 'Kolik lidí tam žije?', 'Odhadni posuvníkem, kolik lidí žije ve státě – pro srovnání máš Česko.', 'odhadniObyvatele'],
        ['📐', 'Odhadni vzdálenost', 'Jak daleko je to z Prahy do…? Nebo mezi dvěma městy Česka – s mapkou.', 'odhadniVzdalenost'],
        ['🌊', 'Vnitrozemí, nebo moře?', 'Má stát mořské pobřeží, nebo leží uprostřed pevniny? Rozřaď státy.', 'vnitrozemiMore'],
        ['🏝️', 'Ostrov, nebo pevnina?', 'Leží stát na ostrově, nebo na světadílu? Rozřaď státy.', 'ostrovPevnina'],
        ['📅', 'Seřaď události', 'Pyramidy, Karlův most, Titanic, Měsíc – seřaď čtyři události od nejstarší.', 'seradUdalosti'],
        ['📜', 'Časová osa států', 'Seřaď státy podle toho, odkdy jsou samostatné – od nejstaršího.', 'casovaOsaStatu'],
        ['☀️', 'Seřaď planety', 'Od Slunce až k Neptunu – zvládneš to?', 'poradiPlanet'],
      ] },
      { nazev: 'Cesty a dobrodružství', polozky: [
        ['🚀', 'Přistaň s raketou', 'Přistaň jemně na Měsíci, Marsu nebo Zemi.', 'raketa'],
        ['📻', 'Odkud hraje tohle rádio?', 'Poslouchej živé rádio a hádej, ze kterého je státu.', 'radiohra'],
        ['🧳', 'Hra na cestovatele', 'Z Prahy do Tokia vlakem, lodí a letadlem – a vejdi se do rozpočtu.', 'cestovatel'],
        ['🧭', 'Dobrodružství kolem světa', 'Vybírej, kam poletíš dál – pyramidy, polární záře, klokani, lední medvědi…', 'pribeh'],
        ['🎡', 'Kolo štěstí', 'Zatoč a uvidíš, kam se dnes podíváme.', 'koloStesti'],
      ] },
    ],
  },
  {
    domov: 'hraj', id: 'spolu', popis: 'Pro více hráčů', barva: '#e64980', ikona: '👨‍👩‍👧', nazev: '👨‍👩‍👧 Spolu', polozky: [
      ['⚔️', 'Souboj o mapu', 'Dobývej území správnými odpověďmi – proti počítači nebo až ve čtyřech.', 'souboj'],
      ['🆚', 'Souboj dvou hráčů', 'Dva hráči proti sobě na jedné obrazovce – kdo dřív klepne správně.', 'duel'],
      ['📲', 'Souboj na dvou zařízeních', 'Každý na svém zařízení – kdo odpoví rychleji, zabere stát.', 'dvaIpady'],
      ['🏆', 'Rodinný turnaj', 'Žebříček týdne z rodinného kvízu.', 'turnaj'],
      ['🏆', 'Rodinná tabulka', 'Kdo z rodiny má nejvíc odznaků?', 'rodinnaTabulka'],
      ['🎡', 'Kolo úkolů pro rodinu', 'Roztočte kolo: kdo dřív najde Austrálii? Vyjmenuj sousedy Česka! Zeměpisná hra pro celou rodinu.', 'koloUkolu'],
      ['📺', 'Otázka na tabuli', 'Pro třídu: velká otázka s odpočtem, odpověď se ukáže až potom. Mezerníkem dál.', 'otazkaNaTabuli'],
      ['🎲', 'Vylosuj stát na referát', 'Losování ve třídě i doma – třeba jen z Evropy nebo Afriky. Hned vytiskneš list na referát.', 'losovaniReferat'],
    ],
  },
  {
    domov: 'hraj', id: 'vypravy', popis: 'Cesty s průvodcem', barva: '#20c997', ikona: '🧭', nazev: '🧭 Výpravy', polozky: [
      ['🧭', 'Výpravy s průvodcem', 'Glóbus tě provede kolem světa, po řekách, k sopkám i hradům.', 'vypravy'],
      ['🗺️', 'Cesta po krajích Česka', 'Všech 14 krajů – v každém něco slavného.', 'vypravaKraje'],
      ['⛵', 'Po Labi od pramene k moři', 'Z Krkonoš přes Mělník a Hřensko až do Severního moře.', 'vypravaLabe'],
      ['🧭', 'Kolem Česka po hranicích', 'Nejzápadnější, nejsevernější, nejvýchodnější a nejjižnější místo.', 'vypravaHranice'],
      ['🏛️', 'Česko UNESCO', 'Památky Česka na seznamu světového dědictví UNESCO.', 'vypravaUnesco'],
      ['👑', 'Po stopách Karla IV.', 'Karlův most, univerzita, Karlštejn i Karlovy Vary.', 'vypravaKarel4'],
      ['🏅', 'Za českými rekordy', 'Nejvyšší, nejnižší, nejhlubší místa Česka.', 'vypravaRekordy'],
      ['💡', 'Za českými vynálezci', 'Hromosvod, lodní šroub, kontaktní čočky…', 'vypravaVynalezci'],
      ['🚙', 'Hanzelka a Zikmund', 'Výprava tatrovkou napříč Afrikou (1947–1950).', 'vypravaHanzelka'],
      ['👣', 'Cesta prvních lidí', 'Jak lidé z Afriky obsadili celý svět – přes Austrálii a Evropu až na Nový Zéland.', 'vypravaPrvniLide'],
    ],
  },
  {
    domov: 'hraj', id: 'skola', popis: 'Lekce a kartičky', barva: '#748ffc', ikona: '🏫', nazev: '🏫 Škola', polozky: [
      ['🏫', 'Škola', 'Krátké lekce podle učiva od 1. třídy, s otázkami a pracovním listem na tisk.', 'skola'],
      ['🗂️', 'Kartičky – hlavní města', 'Každý den pár kartiček na opakování.', 'karticky'],
      ['🏳️', 'Kartičky – vlajky', 'Poznáš vlajku? Každý den pár kartiček.', 'kartickyVlajky'],
      ['⛰️', 'Kartičky – nejvyšší hory', 'Nejvyšší hora každého státu – každý den pár kartiček.', 'kartickyHory'],
      ['💰', 'Kartičky – měny', 'Jakou měnou se kde platí? Každý den pár kartiček.', 'kartickyMeny'],
      ['🐾', 'Kartičky – kde žijí zvířata', 'Lev, tučňák, koala… Kde které zvíře žije? Každý den pár kartiček.', 'kartickyZvirata'],
      ['📅', 'Kartičky – rok vzniku států', 'Od kterého roku je který stát samostatný? Každý den pár kartiček.', 'kartickyVznik'],
      ['🚗', 'Kartičky – staré SPZ okresů', 'BN, KV, ZL… Ze kterého okresu bylo auto? Každý den pár kartiček.', 'kartickySpz'],
      ['🌋', 'Kartičky – gejzíry, majáky a orloje', 'Kde stříká Strokkur a kde svítí Herkulova věž? Každý den pár kartiček.', 'kartickyMista'],
      ['✍️', 'Diktát', 'Hlas přečte stát, město nebo řeku a ty to napíšeš – s háčky a velkými písmeny.', 'diktat'],
      ['📖', 'Slovníček', 'Rovník, obratník, delta, fjord… pojmy s obrázkem a příkladem na glóbu.', 'slovnicek'],
    ],
  },
  {
    domov: 'moje', id: 'pas', popis: 'Razítka a odznaky', barva: '#ffa94d', ikona: '🛂', nazev: '🛂 Pas a sbírky', polozky: [
      ['🛂', 'Cestovatelský pas', 'Razítka za objevené státy, odznaky a diplom.', 'pas'],
      ['🏳️', 'Album vlajek', 'Samolepky vlajek za objevené státy.', 'albumVlajek'],
      ['🐾', 'Moje sbírka zvířat', 'Zvířata, která jsi už potkal na glóbu.', 'sbirkaZvirat'],
      ['🌟', 'Samolepky ze Školy', 'Za každou hotovou lekci jedna – zlatá za tři hvězdy.', 'samolepky'],
      ['🧳', 'Můj cestovatel na glóbu', 'Postavička, která s tebou přeletí do každého státu.', 'avatar'],
      ['🏆', 'Diplom Cestovatel roku', 'Diplom na tisk se všemi objevenými státy a odznaky.', 'diplomRoku'],
    ],
  },
  {
    domov: 'moje', id: 'denik', popis: 'Zapsaná místa', barva: '#a9e34b', ikona: '📔', nazev: '📔 Můj deník', polozky: [
      ['📍', 'Zápisy z cest', 'Místa, kde už jsi byl/a nebo kam se chceš podívat. Tady můžeš přidat další.', 'zapisyZCest'],
      ['📊', 'Můj přehled', 'Kolik jsi toho tento týden zvládl.', 'mujPrehled'],
      ['⭐', 'Moje oblíbené státy', 'Státy, které sis označil hvězdičkou.', 'oblibeneStaty'],
      ['🛂', 'Moje na mapě', 'Kde jsme byli, co už umím a objevené státy – barevně na glóbu.', 'mojeNaMape'],
      ['❌', 'Moje chyby v kvízech', 'Státy, které si nejčastěji pleteš, se obarví.', 'temaChyby'],
      ['🏡', 'Počasí doma', 'Jaké je teď počasí tam, kde bydlíš (podle deníku).', 'pocasiDoma'],
      ['🌦️', 'Deník počasí', 'Zapiš každý den, jaké je venku počasí – sluníčko, déšť, kolik je stupňů.', 'pocasiDenik'],
      ['🔭', 'Můj deník pozorování', 'Zapiš, co jsi viděl(a) na noční obloze.', 'pozorovani'],
    ],
  },
  {
    domov: 'moje', id: 'plan', popis: 'Úkoly na dnešek', barva: '#63e6be', ikona: '📅', nazev: '📅 Můj plán', polozky: [
      ['📅', 'Dnešní plán', 'Co ti rodiče naplánovali na dnešek.', 'planDne'],
      ['⏳', 'Kolik dní zbývá?', 'Odpočet do Mikuláše, Vánoc, Velikonoc, prázdnin i narozenin.', 'odpocet'],
    ],
  },
  {
    domov: 'moje', id: 'nastaveni', popis: 'Ovládání a pomoc', barva: '#adb5bd', ikona: '⚙️', nazev: '⚙️ Nastavení a pomoc', polozky: [
      ['⚙️', 'Nastavení', 'Písmo, čtení nahlas, zvuky, přístupnost a další volby.', 'nastaveni'],
      ['👆', 'Jak na to', 'Ovládání glóbu, klávesy, přístupnost a tipy.', 'napoveda'],
      ['🆕', 'Co je nového', 'Co na glóbu nedávno přibylo.', 'novinky'],
      ['📥', 'Bez internetu', 'Ulož si glóbus do zařízení – pak funguje i offline.', 'offline'],
      ['👪', 'Pro rodiče', 'Přehled, vlastní kvíz, PIN, profily a vzkazy.', 'rodice'],
      ['👪', 'Návod pro rodiče', 'Jak glóbus používat – profily, PIN, tisk, bez internetu.', 'navodRodice'],
      ['📚', 'Zdroje a licence', 'Odkud glóbus bere mapy, fotky a data.', 'zdroje'],
    ],
  },
];
for (const s of OBJEVUJ) if (s.podskupiny) s.polozky = s.podskupiny.flatMap((p) => p.polozky);

export const STARE_POLOZKY = [
  ['🌈', 'Barevná místa Země', 'Duhové hory, růžové jezero, řeka v pěti barvách nebo pláž, která v noci svítí.', 'barevnaMista'],
  ['🚴', 'Cyklostezky', 'Dálkové cyklotrasy přes Česko – Labská stezka, Greenways Praha–Vídeň, stezka železné opony…', 'cyklostezky'],
  ['🧩', 'Tektonické desky', 'Země je rozlámaná na desky – kde se srážejí, jsou sopky a zemětřesení.', 'desky'],
  ['✨', 'Divy přírody', 'Sedm divů přírody, které vybrali lidé z celého světa – Amazonie, zátoka Ha Long nebo Stolová hora.', 'divyPrirody'],
  ['🥨', 'Dobroty z Česka', 'Olomoucké tvarůžky, pardubický perník, štramberské uši, hořické trubičky – odkud jsou?', 'dobroty'],
  ['⛲', 'Gejzíry a horké prameny', 'Old Faithful, islandský Strokkur, opice v horkém prameni i karlovarské Vřídlo.', 'gejziry'],
  ['🧸', 'Odkud jsou hry a hračky', 'Šachy, lego, matrjoška, Rubikova kostka i pexeso – kde je vymysleli?', 'hracky'],
  ['🏰', 'Hrady a zámky', 'Přes 1 700 hradů, zámků a zřícenin v Česku.', 'hrady'],
  ['🛰️', 'Vesmírná stanice ISS', 'Kde právě letí – živě.', 'iss'],
  ['🗣️', 'Jazykové rodiny', 'Které jazyky jsou příbuzné – barevně na mapě.', 'jazykoveRodiny'],
  ['🦇', 'Jeskyně světa', 'Svítící červíci, obří krystaly, pravěké malby a nejhlubší jeskyně.', 'jeskyne'],
  ['🦢', 'Jezera světa', 'Největší a nejhlubší – i růžové jezero, jezero pod ledem a Loch Ness.', 'jezera'],
  ['🍲', 'Jídla světa', 'Co se kde jí – od pizzy po momo.', 'jidla'],
  ['🪨', 'Kaňony a soutěsky', 'Grand Canyon, nejhlubší kaňon v Tibetu a lodičky v Českém Švýcarsku.', 'kanony'],
  ['📚', 'Místa ze slavných knih', 'Kde žije Heidi, Pipi nebo Mumínci, kde přistál pilot z Malého prince a kde bydlel Rumcajs.', 'knihy'],
  ['👑', 'Koruna Země', 'Nejvyšší hory všech světadílů.', 'koruna'],
  ['🚀', 'Kosmodromy', 'Odkud startují rakety do vesmíru.', 'kosmodromy'],
  ['🌳', 'Přírodní krajiny', 'Pouště, pralesy, savany, tajga a tundra – a kdo v nich žije a co tam roste.', 'krajiny'],
  ['♨️', 'Lázně Česka', 'Vřídlo v Karlových Varech, Vincentka, zpívající fontána – a proč se v Třeboni koupou v bahně?', 'lazne'],
  ['🧊', 'Ledovce světa', 'Z Grónska, Antarktidy, Alp i Himálaje – a ledovec přikrytý dekou.', 'ledovce'],
  ['🌳', 'Lesy a pralesy', 'Amazonie, tajga, obří sekvoje i Boubínský prales – největší a nejstarší lesy světa.', 'lesy'],
  ['✈️', 'Letový provoz', SLUZBA ? 'Skutečná letadla, která právě letí – odkud a kam letí, jak vysoko a jak rychle.' : 'Letadla na nejrušnějších trasách světa – ukázka, kudy se létá.', 'letadla'],
  ['🛫', 'Letiště', 'Letiště Česka a ta nejzajímavější na světě – na pláži, na umělém ostrově i s vodopádem uvnitř.', 'letiste'],
  ['🚢', 'Slavné lodě a vraky', 'Titanic, Vasa, vor Kon-Tiki, pirátská loď nebo lodě Vikingů – kde jsou dnes?', 'lode'],
  ['⚓', 'Majáky světa', 'Starověký Faros, maják ve vlnách, maják posunutý po kolejích i socha, která svítila lodím.', 'majaky'],
  ['⭕', 'Města Česka', 'Kruhy podle počtu obyvatel – kde žije nejvíc lidí.', 'mestaKruhy'],
  ['🛶', 'Města na vodě', 'Benátky, Amsterdam, africké Ganvié nebo plovoucí ostrovy na jezeře Titicaca.', 'mestaNaVode'],
  ['☄️', 'Meteority a krátery', 'Kde na Zemi dopadly kameny z vesmíru.', 'meteority'],
  ['🐾', 'Stěhování zvířat', 'Velryby, rybáci, čápi a pakoně na svých dlouhých cestách.', 'migrace'],
  ['🐚', 'Moře a oceány', 'Jak jsou velké a hluboké – a které moře nemá pobřeží.', 'moreOceany'],
  ['🌉', 'Mosty a tunely', 'Golden Gate, Eurotunel, nejdelší most světa.', 'mosty'],
  ['🔬', 'Muzea a vědecká centra pro děti', 'Techmania, VIDA!, iQLANDIA, letadla v Kbelích – kam o víkendu za pokusy?', 'muzeaDeti'],
  ['🎵', 'Hudební nástroje světa', 'Didgeridoo, sitár, djembe… klepni a poslouchej.', 'nastroje'],
  ['🧳', 'Kde jsme byli', 'Státy, kde jsi byl/a, se obarví – podle deníku.', 'navstivene'],
  ['🏺', 'Nejstarší města světa', 'Jericho, Damašek, Plovdiv nebo peruánský Caral – města stará tisíce let.', 'nejstarsiMesta'],
  ['🔭', 'Hvězdárny a observatoře', 'Kde stojí velké dalekohledy – i v Česku.', 'observatore'],
  ['🐼', 'Ohrožená zvířata', 'Proč jsou ohrožená a jak jim pomoct.', 'ohrozena'],
  ['🚗', 'Okresy a staré SPZ', '77 okresů Česka – odkud bylo auto se značkou BN, KV nebo ZL?', 'okresy'],
  ['🏅', 'Olympijské hry', 'Kde se konaly letní a zimní hry – a kde slavili Češi (Zátopek, Nagano…).', 'olympiady'],
  ['🕰️', 'Orloje a slavné hodiny', 'Pražský orloj, brněnský orloj s kuličkou, Big Ben a největší ciferník světa.', 'orloje'],
  ['⭐', 'Slavní Češi', 'Kde se narodil Smetana, Zátopek nebo Wichterle – a čím jsou slavní?', 'osobnosti'],
  ['🦎', 'Ostrovy zvláštních zvířat', 'Galapágy, Madagaskar, Komodo nebo Mauricius, kde žil dodo.', 'ostrovyZvirat'],
  ['🤴', 'Panovníci Česka', 'Svatý Václav, Karel IV., Marie Terezie i první prezident – kde žili a co po nich zůstalo?', 'panovnici'],
  ['🏕️', 'Národní parky', 'Yellowstone, Galapágy, Krkonoše a Šumava.', 'parky'],
  ['⛅', 'Počasí teď', 'Teplota a počasí v hlavních městech světa.', 'pocasi'],
  ['🐪', 'Pouště světa', 'Sahara, Atacama, Gobi – i ledová poušť.', 'pouste'],
  ['🐉', 'Pověsti a báje', 'Blaník, Golem, Krakonoš, Théseus a Mínotauros, trojský kůň…', 'povesti'],
  ['🦴', 'Naleziště pravěkých lidí', 'Lucy, stopy v Laetoli, Neandertal, hobit z Floresu i naše Dolní Věstonice.', 'pravekLide'],
  ['🏞️', 'Přehrady a rybníky Česka', 'Lipno, Orlík, hráz jako hrad i rybník Karla IV.', 'prehradyCesko'],
  ['🌀', 'Mořské proudy', 'Golfský proud a další „řeky v oceánu“.', 'proudy'],
  ['🌧️', 'Srážkový radar', 'Kde právě prší nebo sněží.', 'radar'],
  ['🐆', 'Rekordní zvířata', 'Nejrychlejší, největší, nejmenší i nejstarší zvířata světa – a kde žijí.', 'rekordniZvirata'],
  ['🌱', 'Rostliny světa', 'Baobab, nejvyšší strom, největší květ i obří leknín – kde rostou?', 'rostliny'],
  ['🌷', 'Vzácné rostliny Česka', 'Koniklec, kandík psí zub nebo masožravá rosnatka – kde u nás rostou a proč se nesmí trhat?', 'rostlinyCesko'],
  ['🗼', 'Rozhledny Česka', '100 rozhleden – jak jsou vysoké, kdy je postavili a jak vypadají.', 'rozhledny'],
  ['🗽', 'Slavné stavby světa', 'Eiffelova věž, Koloseum, pyramidy, Tádž Mahal – kdy je postavili?', 'slavneStavby'],
  ['🥣', 'Odkud je moje snídaně?', 'Kakao z Afriky, káva z Brazílie, banány z Ekvádoru, vanilka z Madagaskaru – kde to roste?', 'snidane'],
  ['❄️', 'Kde leží sníh', 'Družice ukáže, kde na Zemi leží sníh – v zimě i v půlce Evropy.', 'snih'],
  ['🧂', 'Solná jezera a pláně', 'Obří solné zrcadlo v Bolívii, Mrtvé moře, ve kterém se nedá potopit, a růžové jezero.', 'solnaJezera'],
  ['🌋', 'Činné sopky', 'Etna, Stromboli, Kīlauea… a nejmladší sopka v Česku.', 'sopky'],
  ['⚽', 'Odkud jsou sporty', 'Kde vznikl fotbal, lední hokej, basketbal, judo nebo nohejbal?', 'sporty'],
  ['🧊', 'Polární stanice', 'Kde v Antarktidě bádají vědci – i čeští na Mendelově stanici.', 'stanice'],
  ['🏛️', 'Dávné civilizace', 'Egypťané, Chetité, Mayové nebo Inkové – kde žili a co vymysleli?', 'starovek'],
  ['🏙️', 'Nejvyšší stavby světa', 'Burdž Chalífa, Eiffelovka… a kolikrát jsou vyšší než Petřín.', 'stavby'],
  ['🌳', 'Stromy roku', 'Lípy, duby, hrušně i borovice, které lidé vybrali v anketě Strom roku – od roku 2000.', 'stromy'],
  ['⚙️', 'Technické památky Česka', 'Doly v Ostravě, Ještěd, lanovka na Petřín, Temelín i plavební kanál na Šumavě.', 'technika'],
  ['🔺', 'Trojmezí – kde se potkávají tři státy', 'Čtyři trojmezí Česka, žlutý kužel za polárním kruhem a hora tří států.', 'trojmezi'],
  ['💥', 'Slavné sopky a zemětřesení', 'Vesuv, Krakatoa, Tambora… co se kde stalo.', 'udalosti'],
  ['🌊', 'Úmoří Česka', 'Kam teče voda z Česka – do tří moří. A kde je střecha Evropy?', 'umori'],
  ['🗿', 'Památky UNESCO', 'Přes 1 200 nejvzácnějších míst světa.', 'unesco'],
  ['🏙️', 'Památky velkých měst', 'Pražský hrad, orloj, Špilberk s brněnským drakem, ostravská radnice i plzeňská katedrála.', 'velkamesta'],
  ['🏖️', 'Největší ostrovy světa', 'Grónsko, Borneo, Madagaskar… a ostrov jako matrjoška.', 'velkeOstrovy'],
  ['🌬️', 'Vítr teď', 'Odkud zrovna fouká – vítr nad celou Zemí jako animace.', 'vitr'],
  ['💦', 'Vodopády světa', 'Angelův vodopád padá skoro kilometr. A který je nejvyšší v Česku?', 'vodopady'],
  ['🔦', 'Jeskyně a rozhledny Česka', 'Macocha, Ještěd, Petřín, Adršpach, Pravčická brána… tipy na výlety.', 'vylety'],
  ['💡', 'Vynálezy', 'Kde lidé vymysleli kolo, papír, žárovku – a kontaktní čočky.', 'vynalezy'],
  ['🏭', 'Co se vyrábí v Česku', 'Auta Škoda, Tatry, žluté tužky, klavíry Petrof, klobouky i LEGO z Kladna – co se kde dělá?', 'vyroba'],
  ['🗻', 'Výšková mapa', 'Barvy podle výšky hor i hloubky moře.', 'vyska'],
  ['🌌', 'Polární záře teď', 'Kde je právě teď šance vidět polární záři – živá předpověď.', 'zare'],
  ['🚆', 'Železnice Česka', 'Hlavní tratě a 35 velkých nádraží – kudy jezdí vlaky z Prahy do Brna nebo Ostravy.', 'zeleznice'],
  ['🛡️', 'Čechy, Morava a Slezsko', 'Tři historické země Česka – kudy vede jejich hranice a jaký mají znak.', 'zeme'],
  ['🌾', 'Co se kde v Česku pěstuje', 'Obilí na Hané, chmel u Žatce, kapři na Třeboňsku, meruňky i koně z Kladrub.', 'zemedelstvi'],
  ['🌋', 'Zemětřesení', 'Kde se Země třásla za posledních 7 dní.', 'zemetreseni'],
  ['🧠', 'Co už umím', 'Státy se obarví podle kvízů: zeleně umím, žlutě se učím, červeně si pletu.', 'znalosti'],
  ['🦁', 'ZOO v Česku', '19 zoologických zahrad – zajímavost, web a cesta na výlet.', 'zoo'],
  ['🦒', 'Zvířata světa', 'Kde žije lev, klokan, ptakopysk nebo narval – 80 zvířat na mapě.', 'zvirata'],
  ['🦊', 'Zvířata Česka', 'Rys, vlk, bobr, čáp, losos i nejbarevnější pták – kde je potkáš?', 'zvirataCesko'],
  ['🎲', 'Hry', 'Pexeso, kvarteto států a skládačka.', 'hry'],
  ['⚽', 'Mapa mistrů světa ve fotbale', 'Kdo vyhrál mistrovství světa a kolikrát? Brazílie pětkrát, Španělsko naposledy v roce 2026.', 'temaFotbal'],
  ['🌙', 'Mapa: kolik je tam teď hodin', 'Kde je teď noc a kde odpoledne.', 'temaHodiny'],
  ['🛂', 'Mapa: kolik hranic od Česka', 'Přes kolik států se dá dojet po souši.', 'temaHranice'],
  ['⏰', 'Kde se mění čas', 'Ve kterých státech se posouvají hodiny na letní čas – a proč kolem rovníku ne?', 'temaLetniCas'],
  ['🗺️', 'Všechny tematické mapy', 'Hustota, jazyky, hory, délka dne, sousedé a další.', 'temaMapa'],
  ['💱', 'Mapa: měny světa', 'Státy obarvené podle peněz, kterými se platí.', 'temaMeny'],
  ['🍂', 'Mapa: roční období teď', 'Kde je zima a kde léto – právě teď.', 'temaObdobi'],
  ['📝', 'Mapa písem', 'Kde se píše latinkou, azbukou, arabským písmem nebo čínskými znaky?', 'temaPisma'],
  ['🏒', 'Mapa slavných sportů', 'Kde je nejslavnější hokej, kde fotbal a kde kriket? Barevně na glóbu.', 'temaSport'],
  ['🔌', 'Mapa: zásuvky ve světě', 'Kam si vzít redukci do zásuvky.', 'temaZasuvky'],
  ['🌅', 'Kde už je zítra?', 'Kde už začal nový den a kde je ještě včera – a na Silvestra, kde už slaví Nový rok.', 'temaZitra'],
];

// Seznam klíčů z localStorage – jen pole řetězců (obnovená záloha nebo ruční úprava může obsahovat cokoli, i null).
const seznamKlicu = (klic) => {
  try {
    const v = JSON.parse(localStorage.getItem(klic) || '[]');
    return Array.isArray(v) ? v.filter((k) => typeof k === 'string') : [];
  } catch { return []; }
};
const KLIC_POSLEDNI = 'globus-objevuj-posledni';
export const posledni = () => seznamKlicu(KLIC_POSLEDNI);
// Co už dítě z nabídky nebo z hledání spustilo (dávka 549) – 🆕 Nové v Listu ukazuje jen to, co ještě nezkusilo.
// Kdo glóbus používal už dřív, má zatím jen „naposledy“ – to se počítá jako vyzkoušené.
const KLIC_VYZKOUSENE = 'globus-objevuj-vyzkousene';
export const vyzkousene = () => {
  const v = seznamKlicu(KLIC_VYZKOUSENE);
  return v.length ? v : posledni();
};
export function zapisPosledni(klic) {
  try {
    const uz = vyzkousene();
    localStorage.setItem(KLIC_POSLEDNI, JSON.stringify([klic, ...posledni().filter((k) => k !== klic)].slice(0, 6)));
    if (!seznamKlicu(KLIC_VYZKOUSENE).includes(klic)) localStorage.setItem(KLIC_VYZKOUSENE, JSON.stringify([...uz.filter((k) => k !== klic), klic].slice(-300)));
  } catch { /* plné úložiště */ }
}
export const bezDiakritiky = (t) => String(t).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
// Oblíbené dlaždice (B011): ⭐ v rohu dlaždice, oblíbené jsou nahoře v „Moje oblíbené“ (nejvýš 12).
const KLIC_OBLIBENE = 'globus-objevuj-oblibene';
export const oblibeneDlazdice = () => seznamKlicu(KLIC_OBLIBENE);
export function prepniOblibenou(klic) {
  const o = oblibeneDlazdice();
  const nove = o.includes(klic) ? o.filter((k) => k !== klic) : [...o, klic].slice(-12);
  try { localStorage.setItem(KLIC_OBLIBENE, JSON.stringify(nove)); } catch { /* soukromé okno */ }
}

// Dlaždice, které bez internetu nefungují (živá data, rádia, fotky z Wikimedia) – offline se ztlumí a řeknou proč (A009, E080).
export const JEN_ONLINE = new Set(['letadla', 'kamery', 'zemetreseni', 'zare', 'pocasi', 'vitr', 'radar', 'radia', 'radiohra', 'iss', 'kvizMestaFoto', 'kvizCzMestaFoto', 'fotkaDne', 'snimekDne', 'pocasiDoma']);

// Režim pro předškoláky (C082): v nabídce jen dlaždice pro nejmenší (obrázky, zvuky, hry bez čtení) – starší dítě
// nebo rodič tlačítkem ukáže všechno.
export const PRO_PREDSKOLAKY = new Set(['kvizZvuky', 'omalovanka', 'balonky', 'pexeso', 'rychly_najdiVlajku', 'rychly_svetadily',
  'rychly_sousedeCeska', 'zvireDne', 'raketa', 'advent', 'narozeninySveta', 'hrySveta', 'detiSveta', 'rocniObdobi', 'cislaSveta', 'tanceSveta',
  'obleceniSveta', 'bydleniSveta', 'kreslit', 'hadanka', 'vtipDne', 'pravek', 'sbirkaZvirat', 'fotkaDne', 'mesic', 'planety',
  'koloUkolu', 'albumVlajek', 'avatar', 'pas', 'domecky', 'krmeniZvirat', 'zavodZvirat', 'houpacka', 'kterymSmerem']);
