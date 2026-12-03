// Rozcestník „Objevuj“ (všechno, co tu jde dělat, na jednom místě) a krátký průvodce při první návštěvě.
// Stejné skupiny a ikony používá i nápověda – ať má celý glóbus jeden „jazyk“.
import { h } from './dom.js?v=d3756043';
import { KAMERY, SLUZBA } from './sluzba.js?v=d3756043';
import { ctiSam, tlacitkoHlas, ztlum } from './hlas.js?v=d3756043';

// [ikona, název, popis, akce] – akce = klíč do mapy funkcí z app.js
export const OBJEVUJ = [
  {
    barva: '#4dabf7', nazev: '🧭 Cestuj a poznávej', polozky: [
      ['🧭', 'Výpravy s průvodcem', 'Glóbus tě provede kolem světa, po řekách, k sopkám i hradům.', 'vypravy'],
      ['🚙', 'Hanzelka a Zikmund', 'Výprava tatrovkou napříč Afrikou (1947–1950).', 'vypravaHanzelka'],
      ['🏅', 'Olympijské hry', 'Kde se konaly letní a zimní hry – a kde slavili Češi (Zátopek, Nagano…).', 'olympiady'],
      ['✈️', 'Letíme do…', 'Naplánuj cestu: jak daleko to je, jak dlouho se letí a co si zabalit.', 'cesta'],
      ['📍', 'Kde jsem?', 'Tvoje poloha, východ Slunce a protinožci.', 'kdeJsem'],
      ['📋', 'Seznam států', 'Všechny státy pod sebou – podle světadílů, abecedy, velikosti nebo počtu lidí.', 'seznamStatu'],
      ['🏡', 'Můj domov', 'Jak daleko to máš k moři, do Prahy a na Sněžku? A který hrad je nejblíž?', 'mujDomov'],
      ['🎲', 'Náhodný stát', 'Překvap mě – kam se dnes podíváme?', 'nahodnyStat'],
      ['🏙️', 'Města ve 3D', 'Praha, Paříž, New York… budovy ve skutečné výšce.', 'mesta3d'],
      ['🕐', 'Let přes časová pásma', 'Kolik bude hodin v Tokiu, až tam přiletíme?', 'letovyCas'],
      ['🏙️', 'Nejvyšší stavby světa', 'Burdž Chalífa, Eiffelovka… a kolikrát jsou vyšší než Petřín.', 'stavby'],
      ['🌉', 'Mosty a tunely', 'Golden Gate, Eurotunel, nejdelší most světa.', 'mosty'],
      ['✈️', 'Letový provoz', SLUZBA ? 'Skutečná letadla, která právě letí – odkud a kam letí, jak vysoko a jak rychle.' : 'Letadla na nejrušnějších trasách světa – ukázka, kudy se létá.', 'letadla'],
      ...(KAMERY ? [['📷', 'Webkamery světa', 'Jak to teď vypadá na horách, u moře i ve městech – obrázky z kamer.', 'kamery']] : []),
      ['🛫', 'Letiště', 'Letiště Česka a ta nejzajímavější na světě – na pláži, na umělém ostrově i s vodopádem uvnitř.', 'letiste'],
      ['🧭', 'Kompas', 'Glóbus se natočí podle toho, kam míří tablet.', 'kompas'],
      ['🏛️', 'Slavné stavby světa', 'Eiffelova věž, Koloseum, pyramidy, Tádž Mahal – kdy je postavili?', 'slavneStavby'],
      ['⚓', 'Majáky světa', 'Starověký Faros, maják ve vlnách, maják posunutý po kolejích i socha, která svítila lodím.', 'majaky'],
      ['🕰️', 'Orloje a slavné hodiny', 'Pražský orloj, brněnský orloj s kuličkou, Big Ben a největší ciferník světa.', 'orloje'],
      ['🔺', 'Trojmezí – kde se potkávají tři státy', 'Čtyři trojmezí Česka, žlutý kužel za polárním kruhem a hora tří států.', 'trojmezi'],
      ['🏅', 'Odkud jsou sporty', 'Kde vznikl fotbal, lední hokej, basketbal, judo nebo nohejbal?', 'sporty'],
      ['🧸', 'Odkud jsou hry a hračky', 'Šachy, lego, matrjoška, Rubikova kostka i pexeso – kde je vymysleli?', 'hracky'],
      ['🏛️', 'Dávné civilizace', 'Egypťané, Chetité, Mayové nebo Inkové – kde žili a co vymysleli?', 'starovek'],
      ['🏺', 'Nejstarší města světa', 'Jericho, Damašek, Plovdiv nebo peruánský Caral – města stará tisíce let.', 'nejstarsiMesta'],
      ['🛶', 'Města na vodě', 'Benátky, Amsterdam, africké Ganvié nebo plovoucí ostrovy na jezeře Titicaca.', 'mestaNaVode'],
      ['🚢', 'Slavné lodě a vraky', 'Titanic, Vasa, vor Kon-Tiki, pirátská loď nebo lodě Vikingů – kde jsou dnes?', 'lode'],
      ['🏆', 'Rekordní zvířata', 'Nejrychlejší, největší, nejmenší i nejstarší zvířata světa – a kde žijí.', 'rekordniZvirata'],
      ['🌈', 'Barevná místa Země', 'Duhové hory, růžové jezero, řeka v pěti barvách nebo pláž, která v noci svítí.', 'barevnaMista'],
      ['🦴', 'Naleziště pravěkých lidí', 'Lucy, stopy v Laetoli, Neandertal, hobit z Floresu i naše Dolní Věstonice.', 'pravekLide'],
      ['🏝️', 'Ostrovy zvláštních zvířat', 'Galapágy, Madagaskar, Komodo nebo Mauricius, kde žil dodo.', 'ostrovyZvirat'],
      ['📚', 'Místa ze slavných knih', 'Kde žije Heidi, Pipi nebo Mumínci, kde přistál pilot z Malého prince a kde bydlel Rumcajs.', 'knihy'],
    ],
  },
  {
    barva: '#ff6b6b', nazev: '🇨🇿 Česko', polozky: [
      ['🗺️', 'Cesta po krajích Česka', 'Všech 14 krajů – v každém něco slavného.', 'vypravaKraje'],
      ['⛵', 'Po Labi od pramene k moři', 'Z Krkonoš přes Mělník a Hřensko až do Severního moře.', 'vypravaLabe'],
      ['🏛️', 'Česko UNESCO', 'Památky Česka na seznamu světového dědictví UNESCO.', 'vypravaUnesco'],
      ['🌃', 'Česko v noci', 'Světla měst z družice – nejjasněji svítí Praha. Najdeš Brno, Ostravu a Plzeň?', 'ceskoVNoci'],
      ['⭐', 'Slavní Češi', 'Kde se narodil Smetana, Zátopek nebo Wichterle – a čím jsou slavní?', 'osobnosti'],
      ['🦁', 'ZOO v Česku', '19 zoologických zahrad – zajímavost, web a cesta na výlet.', 'zoo'],
      ['🚆', 'Železnice Česka', 'Hlavní tratě a 35 velkých nádraží – kudy jezdí vlaky z Prahy do Brna nebo Ostravy.', 'zeleznice'],
      ['🚗', 'Okresy a staré SPZ', '77 okresů Česka – odkud bylo auto se značkou BN, KV nebo ZL?', 'okresy'],
      ['🛡️', 'Čechy, Morava a Slezsko', 'Tři historické země Česka – kudy vede jejich hranice a jaký mají znak.', 'zeme'],
      ['🚴', 'Cyklostezky', 'Dálkové cyklotrasy přes Česko – Labská stezka, Greenways Praha–Vídeň, stezka železné opony…', 'cyklostezky'],
      ['🎓', 'Kvíz: slavní Češi', 'Kde se narodil Smetana nebo Jágr? A kdo vymyslel Krtečka?', 'rychly_slavniCesi'],
      ['🥨', 'Kvíz: čím je známé české město?', 'Perník, tvarůžky, okurky nebo Jízda králů – které město to je?', 'rychly_ceskaMista'],
      ['🛣️', 'Kvíz: kam vede dálnice?', 'D1 do Brna, D5 do Plzně, D8 do Drážďan – víš, kam jezdíme?', 'rychly_dalnice'],
      ['🎎', 'Kvíz: české tradice', 'Čarodějnice, pomlázka, Mikuláš, Morana a Tři králové – kdy a jak se slaví?', 'rychly_tradice'],
      ['👑', 'Po stopách Karla IV.', 'Karlův most, univerzita, Karlštejn i Karlovy Vary.', 'vypravaKarel4'],
      ['🏅', 'Za českými rekordy', 'Nejvyšší, nejnižší, nejhlubší místa Česka.', 'vypravaRekordy'],
      ['💡', 'Za českými vynálezci', 'Hromosvod, lodní šroub, kontaktní čočky…', 'vypravaVynalezci'],
      ['🧭', 'Kolem Česka po hranicích', 'Nejzápadnější, nejsevernější, nejvýchodnější a nejjižnější místo.', 'vypravaHranice'],
      ['🌊', 'Úmoří Česka', 'Kam teče voda z Česka – do tří moří. A kde je střecha Evropy?', 'umori'],
      ['🔦', 'Jeskyně a rozhledny Česka', 'Macocha, Ještěd, Petřín, Adršpach, Pravčická brána… tipy na výlety.', 'vylety'],
      ['🗼', 'Rozhledny Česka', '100 rozhleden – jak jsou vysoké, kdy je postavili a jak vypadají.', 'rozhledny'],
      ['🌤️', 'Kam o víkendu', 'Jaké bude počasí a kam na výlet kousek od domova – do deště i na slunce.', 'kamOVikendu'],
      ['⭕', 'Města Česka', 'Kruhy podle počtu obyvatel – kde žije nejvíc lidí.', 'mestaKruhy'],
      ['🗺️', 'Kvíz: kraj podle tvaru', 'Poznáš kraj Česka jen podle obrysu?', 'rychly_krajTvar'],
      ['🏞️', 'Kvíz: ve kterém kraji to je?', 'Sněžka, Lipno, Karlštejn – ve kterém kraji leží?', 'rychly_krajKde'],
      ['🏔️', 'Kvíz: hory Česka', 'Která hora je nejvyšší v Krkonoších nebo na Šumavě?', 'rychly_horyCeska'],
      ['🏙️', 'Kvíz: která řeka teče městem?', 'Praha a Vltava, Brno a Svratka – poznáš řeky měst?', 'rychly_rekyMest'],
      ['📸', 'Česká města podle fotky', 'Poznáš Olomouc, Plzeň nebo Liberec z fotky? Glóbus pak ukáže, kde leží.', 'kvizCzMestaFoto'],
      ['🇨🇿', 'Kvíz: sousedé Česka pro nejmenší', 'Kdo je náš soused a na které straně leží?', 'rychly_sousedeCeska'],
      ['🚗', 'Kvíz: značky aut v krajích', 'Auto s písmenem B na značce je z… Jihomoravského kraje!', 'rychly_spz'],
      ['🗺️', 'Kvíz: okresy a kraje', 'Do kterého kraje patří okres Benešov, Jeseník nebo Tachov?', 'rychly_okresyKraje'],
      ['🚙', 'Kvíz: staré značky okresů', 'Auto se značkou BN bylo z Benešova – poznáš okresy podle starých SPZ?', 'rychly_spzOkresu'],
      ['🚴', 'Kvíz: kudy vede cyklostezka?', 'Vede Labská stezka přes Děčín, nebo přes Brno? Poznáš města na dálkových cyklotrasách?', 'rychly_cyklostezky'],
      ['🌷', 'Kvíz: kde u nás roste vzácná rostlina?', 'Koniklec, kandík psí zub, zvonek český – kde rostou?', 'rychly_rostlinyCeska'],
      ['🦊', 'Kvíz: kde u nás žije zvíře?', 'Rys, vlk, medvěd nebo vydra – ve kterých horách a krajích je potkáš?', 'rychly_zvirataCeska'],
      ['🐉', 'Kvíz: ve kterém kraji je pověst?', 'Blaník, Říp, Golem, Bílá paní – kde se pověsti odehrávají?', 'rychly_povestiKraj'],
      ['♨️', 'Kvíz: které lázně to jsou?', 'Poznáš lázně podle popisu – Vřídlo, Vincentka, slatina?', 'rychly_lazneCeska'],
      ['🏭', 'Kvíz: co se kde v Česku vyrábí?', 'Auta, tužky, klavíry, boty nebo korálky – které město to je?', 'rychly_vyrobaCeska'],
      ['⛏️', 'Kvíz: technické památky', 'Doly, vysílače, lanovky a elektrárny – kde je najdeš?', 'rychly_technikaCeska'],
      ['🗼', 'Kvíz: která rozhledna je vyšší?', 'Dvě rozhledny – víš, která je vyšší?', 'rychly_rozhlednyVyssi'],
      ['💧', 'Kvíz: přehrady a rybníky', 'Lipno, Orlík, Rožmberk – poznáš je podle popisu?', 'rychly_prehradyCeska'],
      ['👑', 'Kvíz: kdo vládl dřív?', 'Svatý Václav, Karel IV., Jiří z Poděbrad – kdo byl dřív?', 'rychly_panovniciDriv'],
      ['🏙️', 'Kvíz: ve kterém městě je památka?', 'Špilberk, Techmania, Samsonova kašna – ve kterém městě jsou?', 'rychly_pamatkyMest'],
      ['🏞️', 'Přehrady a rybníky Česka', 'Lipno, Orlík, hráz jako hrad i rybník Karla IV.', 'prehradyCesko'],
      ['🔬', 'Muzea a vědecká centra pro děti', 'Techmania, VIDA!, iQLANDIA, letadla v Kbelích – kam o víkendu za pokusy?', 'muzeaDeti'],
      ['🦊', 'Zvířata Česka', 'Rys, vlk, bobr, čáp, losos i nejbarevnější pták – kde je potkáš?', 'zvirataCesko'],
      ['🇨🇿', 'Česko v číslech', 'Kolik nás je, kolik máme obcí a okresů, co je u nás nejvyšší, nejnižší a nejmenší.', 'ceskoVCislech'],
      ['🌷', 'Vzácné rostliny Česka', 'Koniklec, kandík psí zub nebo masožravá rosnatka – kde u nás rostou a proč se nesmí trhat?', 'rostlinyCesko'],
      ['🌾', 'Co se kde v Česku pěstuje', 'Obilí na Hané, chmel u Žatce, kapři na Třeboňsku, meruňky i koně z Kladrub.', 'zemedelstvi'],
      ['🥨', 'Dobroty z Česka', 'Olomoucké tvarůžky, pardubický perník, štramberské uši, hořické trubičky – odkud jsou?', 'dobroty'],
      ['♨️', 'Lázně Česka', 'Vřídlo v Karlových Varech, Vincentka, zpívající fontána – a proč se v Třeboni koupou v bahně?', 'lazne'],
      ['⚙️', 'Technické památky Česka', 'Doly v Ostravě, Ještěd, lanovka na Petřín, Temelín i plavební kanál na Šumavě.', 'technika'],
      ['🏭', 'Co se vyrábí v Česku', 'Auta Škoda, Tatry, žluté tužky, klavíry Petrof, klobouky i LEGO z Kladna – co se kde dělá?', 'vyroba'],
      ['🌳', 'Stromy roku', 'Lípy, duby, hrušně i borovice, které lidé vybrali v anketě Strom roku – od roku 2000.', 'stromy'],
      ['🏙️', 'Památky velkých měst', 'Pražský hrad, orloj, Špilberk s brněnským drakem, ostravská radnice i plzeňská katedrála.', 'velkamesta'],
    ],
  },
  {
    barva: '#f59f00', nazev: '⏳ Cestuj časem', polozky: [
      ['👣', 'Cesta prvních lidí', 'Jak lidé z Afriky obsadili celý svět – přes Austrálii a Evropu až na Nový Zéland.', 'vypravaPrvniLide'],
      ['🌅', 'Kde už je zítra?', 'Kde už začal nový den a kde je ještě včera – a na Silvestra, kde už slaví Nový rok.', 'temaZitra'],
      ['📜', 'Mapy minulosti', 'Od Římské říše po rok 1993 – jak se měnily státy a říše.', 'dejiny'],
      ['🦕', 'Pravěká Země', 'Pangea, dinosauři a kde tehdy leželo Česko.', 'pravek'],
      ['🌗', 'Den a noc', 'Stroj času: kde je den a kde noc v kterýkoli den roku.', 'noc'],
      ['⏳', 'Časová osa Země', 'Od vzniku Země přes dinosaury a Římany až po dnešek.', 'casovaOsa'],
      ['🛰️', 'Dřív a dnes', 'Satelit v roce 2000 a teď: vysychající jezera, mizející prales, nová města.', 'driveDnes'],
      ['💥', 'Slavné sopky a zemětřesení', 'Vesuv, Krakatoa, Tambora… co se kde stalo.', 'udalosti'],
      ['🐉', 'Pověsti a báje', 'Blaník, Golem, Krakonoš, Théseus a Mínotauros, trojský kůň…', 'povesti'],
      ['🤴', 'Panovníci Česka', 'Svatý Václav, Karel IV., Marie Terezie i první prezident – kde žili a co po nich zůstalo?', 'panovnici'],
      ['💡', 'Vynálezy', 'Kde lidé vymysleli kolo, papír, žárovku – a kontaktní čočky.', 'vynalezy'],
    ],
  },
  {
    barva: '#9775fa', nazev: '🪐 Vesmír', polozky: [
      ['🪐', 'Planeta dne', 'Každý den jedna planeta sluneční soustavy.', 'planetaDne'],
      ['🌙', 'Měsíce planet', 'Io se sopkami, Europa s oceánem, Titan s jezery…', 'mesicePlanet'],
      ['⭐', 'Hvězdy proti Slunci', 'Jak malé je Slunce proti Betelgeuzi.', 'hvezdyVelikost'],
      ['🛰️', 'Vesmírné sondy', 'Roboti, kteří zkoumají planety.', 'sondy'],
      ['🕐', 'Den a rok na planetách', 'Na Venuši je den delší než rok!', 'denRok'],
      ['🛰️', 'Jak se žije na ISS', 'Spaní, jídlo, záchod a 16 východů Slunce za den.', 'issZivot'],
      ['✨', 'Souhvězdí podle ročního období', 'Co je na obloze v zimě a co v létě.', 'souhvezdiObdobi'],
      ['📖', 'Báje o souhvězdích', 'Proč je na nebi medvědice, lovec Orion nebo Andromeda? Řecké příběhy ke hvězdám.', 'souhvezdiBaje'],
      ['🪐', 'Kvíz: poznáš planetu?', 'Rezavý Mars, pruhovaný Jupiter, modrý Neptun – poznáš je podle povrchu?', 'rychly_povrchy'],
      ['🚀', 'Jak velké jsou rakety', 'Starship, Saturn V, Sojuz i Gagarinův Vostok – a vedle nich Petřínská rozhledna.', 'raketyVelikost'],
      ['⏱️', 'Příští starty raket', 'Kdy a odkud poletí další raketa do vesmíru – s odpočtem.', 'startyRaket'],
      ['🔤', 'Vesmírná abeceda', 'Od A jako astronaut po Ž jako žhavé jádro.', 'vesmirnaAbeceda'],
      ['🎯', 'Kvíz: měsíce a sondy', 'Kolem čeho obíhá Titan? Kam letí Juno?', 'kvizMesiceSondy'],
      ['☄️', 'Meteority a krátery', 'Kde na Zemi dopadly kameny z vesmíru.', 'meteority'],
      ['🚀', 'Kosmodromy', 'Odkud startují rakety do vesmíru.', 'kosmodromy'],
      ['🔭', 'Hvězdárny a observatoře', 'Kde stojí velké dalekohledy – i v Česku.', 'observatore'],
      ['🚀', 'Do vesmíru', 'Oddal glóbus až ke Slunci a planetám – obíhají tam, kde právě jsou. Přibliž se k planetě a přistaneš na ní.', 'vesmir'],
      ['🌌', 'Hvězdy a galaxie', 'Od Slunce k nejbližším hvězdám, přes Mléčnou dráhu až k dalekým galaxiím – ve skutečných vzdálenostech.', 'hvezdy'],
      ['🔭', 'Noční obloha dalekohledem', 'Opravdové fotky oblohy: souhvězdí česky, jasné hvězdy, galaxie a mlhoviny – přibliž si Andromedu nebo Orion.', 'obloha'],
      ['🌙', 'Dnes večer na obloze', 'Které planety uvidíš a kde, Měsíc a jeho fáze, přelety ISS a nejbližší zatmění.', 'vecer'],
      ['💡', 'Cesta světlem', 'Od Země přes Slunce a hvězdy až k Andromedě – jak dlouho k nám letí světlo.', 'cestaSvetlem'],
      ['📏', 'Jak velké to je?', 'Země, planety, Slunce a obří hvězdy vedle sebe.', 'velikosti'],
      ['🎯', 'Vesmírný kvíz', 'Planety, hvězdy, galaxie a lidé ve vesmíru.', 'vesmirKviz'],
      ['🧑‍🚀', 'Lidé ve vesmíru', 'Gagarin, Apollo 11, Vladimír Remek a další.', 'lideVesmir'],
      ['☀️', 'Slunce zblízka', 'Naše hvězda: zrnitý povrch a sluneční skvrny.', 'slunce'],
      ['🌕', 'Měsíc', 'Krátery, měsíční moře a místa přistání Apolla.', 'mesic'],
      ['🔴', 'Mars', 'Olympus Mons, Valles Marineris a vozítka Curiosity a Perseverance.', 'mars'],
      ['🪐', 'Sluneční soustava', 'Merkur, Venuše, Jupiter, Saturn, Uran a Neptun.', 'planety'],
      ['🛰️', 'Vesmírná stanice ISS', 'Kde právě letí – živě.', 'iss'],
      ['📅', 'Vesmírný kalendář', 'Zatmění, meteorické roje a starty raket na rok dopředu.', 'vesmirnyKalendar'],
      ['🧑‍🚀', 'Já ve vesmíru', 'Kolik bys vážil(a) a kolik by ti bylo let na jiných planetách.', 'jaVeVesmiru'],
      ['🛰️', 'Voyager právě teď', 'Jak daleko jsou nejvzdálenější sondy – živé počítadlo.', 'voyager'],
      ['👩‍🚀', 'Kdo je teď ve vesmíru', 'Astronauti na ISS a na čínské stanici právě teď.', 'astronauti'],
      ['🔭', 'Můj deník pozorování', 'Zapiš, co jsi viděl(a) na noční obloze.', 'pozorovani'],
      ['⚽', 'Kdyby Slunce byl míč', 'Jak malé jsou planety a jak strašně daleko.', 'meritkoVesmiru'],
      ['☀️', 'Seřaď planety', 'Od Slunce až k Neptunu – zvládneš to?', 'poradiPlanet'],
      ['✨', 'Kvíz souhvězdí', 'Poznáš Orion nebo Velký vůz podle tvaru?', 'kvizSouhvezdi'],
      ['🌊', 'Příliv a odliv', 'Jak Měsíc hýbe mořem.', 'prilivOdliv'],
      ['🕐', 'Sluneční hodiny', 'Stín, který ukazuje čas.', 'slunecniHodiny'],
      ['🏆', 'Vesmírné rekordy', 'Nejteplejší planeta, nejvyšší hora, nejvzdálenější sonda…', 'vesmirneRekordy'],
    ],
  },
  {
    barva: '#51cf66', nazev: '🌋 Živá Země a příroda', polozky: [
      ['🐙', 'Co žije v hlubinách moře', 'Od delfínů u hladiny po rybky v 8 300 m – a v jaké hloubce leží Titanic?', 'hlubinyMore'],
      ['🥣', 'Odkud je moje snídaně?', 'Kakao z Afriky, káva z Brazílie, banány z Ekvádoru, vanilka z Madagaskaru – kde to roste?', 'snidane'],
      ['🌱', 'Rostliny světa', 'Baobab, nejvyšší strom, největší květ i obří leknín – kde rostou?', 'rostliny'],
      ['🌳', 'Lesy a pralesy', 'Amazonie, tajga, obří sekvoje i Boubínský prales – největší a nejstarší lesy světa.', 'lesy'],
      ['🌋', 'Zemětřesení', 'Kde se Země třásla za posledních 7 dní.', 'zemetreseni'],
      ['🌌', 'Polární záře teď', 'Kde je právě teď šance vidět polární záři – živá předpověď.', 'zare'],
      ['🌋', 'Činné sopky', 'Etna, Stromboli, Kīlauea… a nejmladší sopka v Česku.', 'sopky'],
      ['🧩', 'Tektonické desky', 'Země je rozlámaná na desky – kde se srážejí, jsou sopky a zemětřesení.', 'desky'],
      ['💧', 'Vodopády světa', 'Angelův vodopád padá skoro kilometr. A který je nejvyšší v Česku?', 'vodopady'],
      ['🧊', 'Polární stanice', 'Kde v Antarktidě bádají vědci – i čeští na Mendelově stanici.', 'stanice'],
      ['🗻', 'Výšková mapa', 'Barvy podle výšky hor i hloubky moře.', 'vyska'],
      ['👑', 'Koruna Země', 'Nejvyšší hory všech světadílů.', 'koruna'],
      ['🌊', 'Mořské proudy', 'Golfský proud a další „řeky v oceánu“.', 'proudy'],
      ['💧', 'Jezera světa', 'Největší a nejhlubší – i růžové jezero, jezero pod ledem a Loch Ness.', 'jezera'],
      ['🏜️', 'Pouště světa', 'Sahara, Atacama, Gobi – i ledová poušť.', 'pouste'],
      ['🦇', 'Jeskyně světa', 'Svítící červíci, obří krystaly, pravěké malby a nejhlubší jeskyně.', 'jeskyne'],
      ['✨', 'Divy přírody', 'Sedm divů přírody, které vybrali lidé z celého světa – Amazonie, zátoka Ha Long nebo Stolová hora.', 'divyPrirody'],
      ['⛲', 'Gejzíry a horké prameny', 'Old Faithful, islandský Strokkur, opice v horkém prameni i karlovarské Vřídlo.', 'gejziry'],
      ['🧂', 'Solná jezera a pláně', 'Obří solné zrcadlo v Bolívii, Mrtvé moře, ve kterém se nedá potopit, a růžové jezero.', 'solnaJezera'],
      ['🏜️', 'Kaňony a soutěsky', 'Grand Canyon, nejhlubší kaňon v Tibetu a lodičky v Českém Švýcarsku.', 'kanony'],
      ['🧊', 'Ledovce světa', 'Z Grónska, Antarktidy, Alp i Himálaje – a ledovec přikrytý dekou.', 'ledovce'],
      ['🏝️', 'Největší ostrovy světa', 'Grónsko, Borneo, Madagaskar… a ostrov jako matrjoška.', 'velkeOstrovy'],
      ['🌊', 'Moře a oceány', 'Jak jsou velké a hluboké – a které moře nemá pobřeží.', 'moreOceany'],
      ['🏞️', 'Národní parky', 'Yellowstone, Galapágy, Krkonoše a Šumava.', 'parky'],
      ['⛅', 'Počasí teď', 'Teplota a počasí v hlavních městech světa.', 'pocasi'],
      ['🌬️', 'Vítr teď', 'Odkud zrovna fouká – vítr nad celou Zemí jako animace.', 'vitr'],
      ['🪁', 'Proč fouká vítr', 'Pasáty, západní větry u nás, monzun a proč se bouře točí do kruhu.', 'vetry'],
      ['🌡️', 'Proč je kde teplo', 'Proč je u rovníku horko a u pólů zima? Posuň jezdcem od rovníku k pólu a uvidíš skutečná města.', 'teplo'],
      ['🌧️', 'Srážkový radar', 'Kde právě prší nebo sněží.', 'radar'],
      ['❄️', 'Kde leží sníh', 'Družice ukáže, kde na Zemi leží sníh – v zimě i v půlce Evropy.', 'snih'],
      ['🐾', 'Stěhování zvířat', 'Velryby, rybáci, čápi a pakoně na svých dlouhých cestách.', 'migrace'],
      ['💧', 'Pusť kapku', 'Kudy teče voda z Vltavy, Dunaje nebo Nilu až do moře.', 'kapka'],
      ['⛰️', 'Mořské dno a hory v řezu', 'Mariánský příkop, Everest a podmořské hory.', 'rezy'],
      ['📻', 'Rádia světa', 'Poslouchej živě rádio odkudkoli na světě – zelené tečky na glóbu.', 'radia'],
      ['🌳', 'Přírodní krajiny', 'Pouště, pralesy, savany, tajga a tundra – a kdo v nich žije a co tam roste.', 'krajiny'],
      ['🌃', 'Kde žije nejvíc lidí', 'Světla měst v noci z družice – kde svítí nejvíc, tam žije nejvíc lidí.', 'svetVNoci'],
      ['🦁', 'Zvířata světa', 'Kde žije lev, klokan, ptakopysk nebo narval – 80 zvířat na mapě.', 'zvirata'],
      ['🐼', 'Ohrožená zvířata', 'Proč jsou ohrožená a jak jim pomoct.', 'ohrozena'],
      ['🎵', 'Hudební nástroje světa', 'Didgeridoo, sitár, djembe… klepni a poslouchej.', 'nastroje'],
      ['🏛️', 'Památky UNESCO', 'Přes 1 200 nejvzácnějších míst světa.', 'unesco'],
      ['🏰', 'Hrady a zámky', 'Přes 1 700 hradů, zámků a zřícenin v Česku.', 'hrady'],
      ['🍽️', 'Jídla světa', 'Co se kde jí – od pizzy po momo.', 'jidla'],
    ],
  },
  {
    barva: '#22b8cf', nazev: '🎓 Uč se a hraj', polozky: [
      ['🏫', 'Škola', 'Krátké lekce podle učiva od 1. třídy, s otázkami a pracovním listem na tisk.', 'skola'],
      ['✍️', 'Diktát', 'Hlas přečte stát, město nebo řeku a ty to napíšeš – s háčky a velkými písmeny.', 'diktat'],
      ['🗂️', 'Kartičky – hlavní města', 'Každý den pár kartiček na opakování.', 'karticky'],
      ['🏳️', 'Kartičky – vlajky', 'Poznáš vlajku? Každý den pár kartiček.', 'kartickyVlajky'],
      ['⛰️', 'Kartičky – nejvyšší hory', 'Nejvyšší hora každého státu – každý den pár kartiček.', 'kartickyHory'],
      ['💰', 'Kartičky – měny', 'Jakou měnou se kde platí? Každý den pár kartiček.', 'kartickyMeny'],
      ['🐾', 'Kartičky – kde žijí zvířata', 'Lev, tučňák, koala… Kde které zvíře žije? Každý den pár kartiček.', 'kartickyZvirata'],
      ['📅', 'Kartičky – rok vzniku států', 'Od kterého roku je který stát samostatný? Každý den pár kartiček.', 'kartickyVznik'],
      ['🚗', 'Kartičky – staré SPZ okresů', 'BN, KV, ZL… Ze kterého okresu bylo auto? Každý den pár kartiček.', 'kartickySpz'],
      ['🌋', 'Kartičky – gejzíry, majáky a orloje', 'Kde stříká Strokkur a kde svítí Herkulova věž? Každý den pár kartiček.', 'kartickyMista'],
      ['📝', 'Hlavní města Evropy – pracovní list', 'Doplň hlavní města k vlajkám. Na tisk, s klíčem.', 'tiskMestEvropy'],
      ['🧳', 'Deník cestovatele na papír', 'Vytiskni si stránku do deníku z výletu – kam, s kým, vlajka a obrázek.', 'tiskDeniku'],
      ['✂️', 'Domino vlajek k vystřižení', 'Vytiskni si domino – ke jménu státu přilož kostku s jeho vlajkou.', 'tiskDomina'],
      ['🥾', 'Zeměpisná procházka', 'Úkoly na vycházku: najdi sever podle Slunce, změř krokem 100 metrů, zjisti, kudy teče voda. Na tisk.', 'tiskProchazky'],
      ['📏', 'Změř stín', 'Venku změř tyč a její stín – glóbus spočítá, jak vysoko je Slunce.', 'zmerStin'],
      ['🏴‍☠️', 'Mapa pokladu k tisku', 'Nakresli mapu pokoje nebo zahrady, schovej poklad a napiš nápovědy se světovými stranami.', 'tiskMapyPokladu'],
      ['🎲', 'Kostka se světadíly k vystřižení', 'Slep si kostku – na kterou stranu padne, z toho světadílu vyjmenuj stát.', 'tiskKostky'],
      ['🏁', 'Závod po Evropě – desková hra', 'Vytiskni hrací plán: z Prahy kolem Evropy a zpátky, s kostkou a zvláštními políčky.', 'tiskZavodu'],
      ['🌐', 'Glóbus k vystřižení', 'Vytiskni 12 dílků mapy světa, vystřihni je a nalep na míček – máš vlastní glóbus!', 'tiskGlobusu'],
      ['🪐', 'Plakát Sluneční soustava', 'Vytiskni si plakát s osmi planetami a zajímavostmi o každé z nich.', 'tiskPlakatuSoustavy'],
      ['📜', 'Časová osa dějin Česka', 'Na tisk: od Sámovy říše přes Karla IV. a Husa po rok 1989 a vstup do Evropské unie.', 'tiskOsyCeska'],
      ['🖨️', 'Listy k tisku: vlajky, zvířata, příroda a Česko', 'Vlajky kontinentů k vybarvení, kde žijí zvířata, co jí, kartičky, okresy se SPZ, trojmezí, hodiny… Na A4 s klíčem.', 'listyKTisku'],
      ['🗺️', 'Mapa Evropy s názvy k tisku', 'Mapa států Evropy s názvy – nebo slepá mapa či pracovní list s čísly, jak si vybereš.', 'tiskEvropy'],
      ['🎲', 'Vylosuj stát na referát', 'Losování ve třídě i doma – třeba jen z Evropy nebo Afriky. Hned vytiskneš list na referát.', 'losovaniReferat'],
      ['📺', 'Otázka na tabuli', 'Pro třídu: velká otázka s odpočtem, odpověď se ukáže až potom. Mezerníkem dál.', 'otazkaNaTabuli'],
      ['🧒', 'Den dětí ve světě', 'Jak žijí děti v Japonsku, Keni nebo Mongolsku.', 'detiSveta'],
      ['🪁', 'Hry dětí ve světě', 'Na co si hrají děti jinde – kabaddi, kendama, piňata. Zkus to taky!', 'hrySveta'],
      ['🎂', 'Narozeniny ve světě', 'Piňata v Mexiku, nudle dlouhého života v Číně, vlajka v okně v Dánsku – jak se slaví jinde?', 'narozeninySveta'],
      ['💃', 'Tance světa', 'Polka z Čech, tango z Argentiny, haka z Nového Zélandu, flamenco ze Španělska.', 'tanceSveta'],
      ['👘', 'Tradiční oblečení', 'Kimono, sárí, kilt, pončo nebo moravský kroj – co se kde nosí na svátky?', 'obleceniSveta'],
      ['🏠', 'Jak se bydlí ve světě', 'Jurta, iglú, dům na kůlech, hausbót nebo roubenka – kde jak lidé bydlí?', 'bydleniSveta'],
      ['💡', 'Věděl jsi, že…?', 'Zajímavosti o světadílech a o Zemi.', 'zajimavosti'],
      ['🗣️', 'Jazykové rodiny', 'Které jazyky jsou příbuzné – barevně na mapě.', 'jazykoveRodiny'],
      ['🔢', 'Počítání do deseti', 'Jedna, dva, tři anglicky, německy, japonsky i svahilsky – s výslovností a hlasem.', 'cislaSveta'],
      ['📖', 'Slovníček', 'Rovník, obratník, delta, fjord… pojmy s obrázkem a příkladem na glóbu.', 'slovnicek'],
      ['🌍', 'Proč máme roční období?', 'Animace: Země obíhá Slunce s nakloněnou osou.', 'rocniObdobi'],
      ['🎯', 'Kvíz', 'Slepá mapa, vlajky, satelit, dinosauři, svátky…', 'kviz'],
      ['⚔️', 'Souboj o mapu', 'Dobývej území správnými odpověďmi – proti počítači nebo až ve čtyřech.', 'souboj'],
      ['🎲', 'Hry', 'Pexeso, kvarteto států a skládačka.', 'hry'],
      ['☀️', 'Otázka dne', 'Každý den jedna nová – sbírej sérii.', 'den'],
      ['⚡', 'Rychlé prsty', 'Kolik států najdeš na mapě za jednu minutu?', 'rychlePrsty'],
      ['🌍', 'Stát dne', 'Každý den jiný stát – co o něm víš?', 'statDne'],
      ['🔊', 'Zvuky zvířat', 'Poslechni si zvuk a hádej zvíře.', 'kvizZvuky'],
      ['📸', 'Hlavní města podle fotky', 'Poznáš město na fotce?', 'kvizMestaFoto'],
      ['⬆️', 'Výš nebo níž?', 'Který stát je větší, lidnatější, má vyšší horu – a kde je tento měsíc tepleji?', 'vysNiz'],
      ['🕵️', 'Kdo jsem?', 'Hádej stát podle nápověd – čím dřív, tím víc bodů.', 'kdoJsem'],
      ['🔍', 'Kdo sem nepatří?', 'Tři státy mají něco společného – jeden ne. Najdi vetřelce!', 'kdoNepatri'],
      ['🧭', 'Co je dál na sever?', 'Které hlavní město je dál na sever, jih, východ nebo západ.', 'naSever'],
      ['🎈', 'Hádej stát (balónky)', 'Hádej písmena – za chybu praskne balónek.', 'sibenice'],
      ['⚽', 'Slovní fotbal', 'Stát nebo město na poslední písmeno – proti počítači.', 'slovniFotbal'],
      ['🔤', 'Osmisměrka', 'Najdi státy Evropy v mřížce písmen.', 'osmismerka'],
      ['🌉', 'Stavitel mostů', 'Logická hra: spoj ostrovy mosty podle čísel – mosty se nesmí křížit.', 'stavitelMostu'],
      ['🎈', 'Balónky s vlajkami', 'Klepni na balónek se správnou vlajkou, než uletí!', 'balonky'],
      ['👥', 'Kolik lidí tam žije?', 'Odhadni posuvníkem, kolik lidí žije ve státě – pro srovnání máš Česko.', 'odhadniObyvatele'],
      ['📏', 'Seřaď podle velikosti', 'Od největšího státu po nejmenší.', 'seradStaty'],
      ['📐', 'Odhadni vzdálenost', 'Jak daleko je to z Prahy do…? Nebo mezi dvěma městy Česka – s mapkou.', 'odhadniVzdalenost'],
      ['🧭', 'Kterým směrem?', 'Sever, jih, východ, nebo západ? Kterým směrem pojedeš z jednoho města Česka do druhého.', 'kterymSmerem'],
      ['🏠', 'Zvířata do domečků', 'Kde bydlí lev, tučňák nebo velbloud? Rozřaď zvířata do jejich domečků.', 'domecky'],
      ['🍽️', 'Krmení zvířat', 'Rostliny, maso, nebo hmyz? Dej každému zvířeti správnou misku.', 'krmeniZvirat'],
      ['🐭', 'Od nejmenšího po největší', 'Seřaď zvířata podle velikosti – od ledňáčka po slona.', 'odMalych'],
      ['🏁', 'Rychlejší vyhrává', 'Závod zvířat: tipni si, kdo bude v cíli první – gepard, nebo pštros?', 'zavodZvirat'],
      ['⚖️', 'Váha zvířat – houpačka', 'Kolik zeber vyváží slona? Vyrovnej houpačku.', 'houpacka'],
      ['🌊', 'Vnitrozemí, nebo moře?', 'Má stát mořské pobřeží, nebo leží uprostřed pevniny? Rozřaď státy.', 'vnitrozemiMore'],
      ['🏝️', 'Ostrov, nebo pevnina?', 'Leží stát na ostrově, nebo na světadílu? Rozřaď státy.', 'ostrovPevnina'],
      ['📜', 'Časová osa států', 'Seřaď státy podle toho, odkdy jsou samostatné – od nejstaršího.', 'casovaOsaStatu'],
      ['🔎', 'Hledačka', 'Najdi na glóbu nejvyšší horu, poušť nebo sopku – bez názvů, jen podle „teplo, zima“.', 'hledacka'],
      ['🐾', 'Hledačka zvířat', 'Najdi na glóbu, kde žije pět zvířat z pralesa, moře, hor nebo savany – každé kolo jiné prostředí.', 'hledackaZvirat'],
      ['🔺', 'Najdi trojmezí', 'Kde se potkávají hranice tří států? Najdi trojmezí Česka i světa – bez názvů na mapě.', 'najdiTrojmezi'],
      ['🦖', 'Dinosauří expedice', 'Najdi na glóbu, kde našli tyranosaura, velociraptora i jediného dinosaura z Česka.', 'dinoExpedice'],
      ['📻', 'Odkud hraje tohle rádio?', 'Poslouchej živé rádio a hádej, ze kterého je státu.', 'radiohra'],
      ['🦁', 'Kde žije zvíře?', 'Fotka zvířete – klepni na glóbus tam, kde žije.', 'kvizZvirata'],
      ['🏝️', 'Obrysy řek, ostrovů, hor a poloostrovů', 'Poznáš Nil, Island, Alpy nebo Skandinávii podle tvaru?', 'kvizObrysy'],
      ['🧳', 'Hra na cestovatele', 'Z Prahy do Tokia vlakem, lodí a letadlem – a vejdi se do rozpočtu.', 'cestovatel'],
      ['🧭', 'Dobrodružství kolem světa', 'Vybírej, kam poletíš dál – pyramidy, polární záře, klokani, lední medvědi…', 'pribeh'],
      ['🚀', 'Přistaň s raketou', 'Přistaň jemně na Měsíci, Marsu nebo Zemi.', 'raketa'],
      ['🆚', 'Souboj dvou hráčů', 'Dva hráči proti sobě na jednom tabletu – kdo dřív klepne správně.', 'duel'],
      ['📲', 'Souboj o mapu na dvou iPadech', 'Každý na svém tabletu, spojení kódem – kdo odpoví rychleji, zabere stát.', 'dvaIpady'],
      ['🏆', 'Rodinný turnaj', 'Žebříček týdne z rodinného kvízu.', 'turnaj'],
    ],
  },
  {
    barva: '#fcc419', nazev: '⚡ Rychlé kvízy a hry', polozky: [
      ['🎲', 'Překvap mě kvízem', 'Náhodný rychlý kvíz – nejdřív ty, které jsi ještě nehrál/a.', 'nahodnyKviz'],
      ['📅', 'Kvíz týdne', 'Každé pondělí nová sada – celý týden stejné otázky pro celou rodinu. Kdo zodpoví nejvíc?', 'kvizTydne'],
      ['💰', 'Kvíz: měny světa', 'Jakými penězi se kde platí?', 'rychly_meny'],
      ['⛰️', 'Kvíz: nejvyšší hory', 'Která hora je nejvyšší v Itálii nebo v Japonsku?', 'rychly_hory'],
      ['🕐', 'Kvíz: kolik je tam hodin?', 'Když je u nás ráno, v Japonsku je večer.', 'rychly_hodiny'],
      ['🚗', 'Kvíz: vlevo, nebo vpravo?', 'Kde jezdí auta po levé straně silnice.', 'rychly_jizda'],
      ['🤔', 'Pravda, nebo lež?', 'Je Francie větší než Německo? Rozhodni!', 'rychly_pravdaLez'],
      ['🌍', 'Světadíly pro malé', 'Na kterém světadílu leží…?', 'rychly_svetadily'],
      ['🤝', 'Kvíz: kolik má sousedů?', 'S kolika státy sousedí?', 'rychly_sousede'],
      ['👨‍👩‍👧', 'Víc lidí než Česko?', 'Žije tam víc, nebo míň lidí než u nás?', 'rychly_vicNezCesko'],
      ['🌊', 'Kvíz: u moře, nebo bez moře?', 'Leží Švýcarsko u moře? A Portugalsko?', 'rychly_more'],
      ['✍️', 'Kvíz: velká písmena v názvech', 'Severní moře, nebo Severní Moře? Čeština v zeměpise.', 'rychly_pravopis'],
      ['🧀', 'Kvíz: francouzský, nebo italský?', 'Sýr z Francie je francouzský – přídavná jména od států.', 'rychly_pridavna'],
      ['🇬🇧', 'Kvíz: barvy a zvířata anglicky', 'Red, blue, lion, elephant – 🔊 přečte anglicky.', 'rychly_anglicky'],
      ['⛰️', 'Kvíz: ve kterém pohoří je…?', 'Mont Blanc, Everest, Sněžka – poznáš jejich pohoří?', 'rychly_horyPohori'],
      ['🏳️', 'Kvíz: rozlišuj podobné vlajky', 'Rumunsko, nebo Čad? Irsko, nebo Pobřeží slonoviny?', 'rychly_podobneVlajky'],
      ['🌡️', 'Kvíz: kde je tepleji?', 'Káhira, nebo Oslo? Kde je v lednu tepleji a kde víc prší?', 'rychly_teplo'],
      ['🌗', 'Kvíz: den, nebo noc – právě teď?', 'Je teď v Tokiu den, nebo noc? Glóbus to spočítá podle Slunce.', 'rychly_denNoc'],
      ['🎄', 'Kvíz: Vánoce ve světě', 'Kdo nosí dárky v Rusku, Itálii nebo Španělsku? A kde se slaví na pláži?', 'rychly_vanoce'],
      ['📖', 'Kvíz: odkud je pohádka?', 'Pinocchio, Malá mořská víla, Mauglí, Krteček – ze kterého státu jsou?', 'rychly_pohadky'],
      ['🏷️', 'Kvíz: jak se dřív jmenovaly?', 'Cejlon, Siam, Persie nebo Barma – které dnešní státy to jsou?', 'rychly_jmena'],
      ['🔤', 'Kvíz: co znamená jméno státu?', 'Island je ledová země a Argentina stříbrná. A co znamená Kamerun?', 'rychly_vyznam'],
      ['🎂', 'Kvíz: nejmladší státy', 'Jižní Súdán, Kosovo, Černá Hora i Česko – kdy vznikly?', 'rychly_mladeStaty'],
      ['🧑‍🤝‍🧑', 'Kvíz: jak se jmenují obyvatelé?', 'Francouz a Francouzka, Řek a Řekyně – odkud kdo je?', 'rychly_obyvatele'],
      ['📄', 'Čtení s porozuměním', 'Krátký text o státě a tři otázky – kdo pozorně čte, ví odpověď.', 'rychly_cteni'],
      ['🤔', 'Kvíz: pravda, nebo lež? Zajímavosti', 'Je Velká čínská zeď vidět z Měsíce? Má velbloud ve hrbu vodu? 30 tvrzení s vysvětlením.', 'rychly_zajimavosti'],
      ['📝', 'Kvíz: poznáš písmo?', 'Привет, 你好, مرحبا – ve kterém státě se takhle píše „ahoj“?', 'rychly_pisma'],
      ['🦁', 'Kvíz: zvířata a symboly států', 'Klokan, panda, kivi nebo galský kohout – ke kterému státu patří?', 'rychly_symboly'],
      ['🏅', 'Sportovní kvíz', 'Odkud je Usain Bolt, kde vzniklo judo a kdo vyhrál mistrovství světa 2026?', 'rychly_sport'],
      ['🏡', 'Kvíz: obce kolem domova', 'Která obec je nejblíž tvému domovu a kterým směrem leží sousední obce?', 'rychly_okoli'],
      ['⏳', 'Kvíz: co bylo dřív?', 'Karlův most, nebo Kolumbus? Titanic, nebo první let do vesmíru?', 'rychly_drive'],
      ['📅', 'Seřaď události', 'Pyramidy, Karlův most, Titanic, Měsíc – seřaď čtyři události od nejstarší.', 'seradUdalosti'],
      ['🏳️', 'Najdi vlajku (pro nečtenáře)', 'Hlas řekne stát, ty klepneš na správnou vlajku – číst nemusíš.', 'rychly_najdiVlajku'],
      ['🔌', 'Kvíz: poznáš zásuvku?', 'Britská má tři hranaté dírky, americká dvě štěrbiny – ve které zemi je která?', 'rychly_zasuvky'],
      ['🦖', 'Kvíz: dinosauři', 'Žil tyranosaurus v juře, nebo ve křídě? A kde našli velociraptora?', 'rychly_dinosauri'],
      ['🕰️', 'Kvíz: komu patřilo území?', 'Čí bylo území dnešního Česka v roce 1500? A Egypta v roce 1648? Z map minulosti.', 'rychly_rise'],
      ['🧭', 'Kvíz: polokoule a rovník', 'Leží Austrálie na jižní polokouli? A Brazílie na západní? Které město je blíž rovníku?', 'rychly_polokoule'],
      ['🌊', 'Kvíz: kterou řekou vede hranice?', 'Odra, Rýn, Dunaj, Rio Grande nebo naše Dyje – která řeka odděluje dva státy?', 'rychly_hranicniReky'],
      ['🏝️', 'Kvíz: ostrovní státy', 'Který stát leží celý na ostrovech – Island, Japonsko, Kuba, nebo Maledivy?', 'rychly_ostrovniStaty'],
      ['⛰️', 'Kvíz: která hora je vyšší?', 'Kilimandžáro, nebo Mont Blanc? Dvě nejvyšší hory států – která je vyšší?', 'rychly_vyssiHora'],
      ['🧭', 'Kvíz: které město je severněji?', 'Berlín, nebo Vídeň? Madrid, nebo Řím? Které hlavní město je blíž severnímu pólu?', 'rychly_severneji'],
      ['🏞️', 'Kvíz: řeky hlavních měst', 'Praha a Vltava, Paříž a Seina – na které řece leží Londýn, Káhira nebo Bangkok?', 'rychly_rekyHlavnichMest'],
      ['🗺️', 'Kvíz: Čechy, Morava, nebo Slezsko?', 'Leží Jihlava v Čechách, nebo na Moravě? A Opava? Poznáš historickou zemi města?', 'rychly_zemeMest'],
      ['👋', 'Kvíz: jak se zdraví ve světě?', 'Bonjour, Hola, Konničiwa… Poznáš, ve kterém jazyce se takhle zdraví?', 'rychly_pozdravy'],
      ['✈️', 'Kvíz: kam letí letadlo?', 'Letadlo letí z Prahy na jihozápad 1 700 km – kam doletí? Světové strany a vzdálenosti.', 'rychly_letadlo'],
      ['🌳', 'Kvíz: kdo žije v jaké krajině?', 'Lev, sob, nebo kakaovník – ve které přírodní krajině je najdeš?', 'rychly_krajinyZivot'],
      ['🦁', 'Kdo koho jí?', 'Tráva, zebra, lev – seřaď potravní řetězec od rostliny po lovce.', 'potravniRetezce'],
      ['🌍', 'Kvíz: odkud je to?', 'Kimono, jurta, tango, piňata – ze které země to je?', 'rychly_zvykySveta'],
      ['🌊', 'Kvíz: kudy teče řeka?', 'Kterým státem protéká Dunaj, Rýn, Nil nebo Mekong?', 'rychly_rekyStaty'],
      ['🧭', 'Kvíz: objevitelé', 'Kolumbus, Magalhães, Amundsen, Armstrong – kdo co dokázal?', 'rychly_objevitele'],
      ['🏜️', 'Kvíz: pouště a pralesy', 'Kde leží Sahara, Gobi a Atacama? A kde roste největší prales?', 'rychly_pouste'],
      ['📜', 'Kvíz: krátká historie – který stát?', 'Přečti si tři věty z dějin a hádej, o kterém státě jsou.', 'rychly_historieStatu'],
      ['📅', 'Kvíz: od kdy je stát samostatný?', 'Česko 1993, Slovensko 1993, Indie 1947 – víš, kdy vznikly státy?', 'rychly_vznikStatu'],
      ['🌍', 'Kvíz: které zvíře žije v tomhle státě?', 'Klokan, nebo panda? Které ze čtyř zvířat žije v Austrálii, v Česku nebo v Brazílii?', 'rychly_zvireStatu'],
      ['🐾', 'Kvíz: kde zvíře žije?', 'V savaně, v pralese, nebo v moři? Prostředí zvířat ze Zvířat světa.', 'rychly_prostrediZvirat'],
      ['🍽️', 'Kvíz: co jí zvíře?', 'Bambus, maso, nebo krill? Víš, co jí panda, lev nebo keporkak?', 'rychly_potravaZvirat'],
      ['📏', 'Kvíz: které zvíře je větší?', 'Žirafa, nebo slon? Kosatka, nebo žralok? Porovnej velikosti.', 'rychly_velikostZvirat'],
      ['💨', 'Kvíz: které zvíře je rychlejší?', 'Gepard, nebo lev? Sob, nebo medvěd? Kdo by vyhrál závod?', 'rychly_rychlostZvirat'],
      ['🛡️', 'Kvíz: ohrožené, nebo ne?', 'Je panda ohrožená? A liška? Hádej podle Červeného seznamu.', 'rychly_ohrozeniZvirat'],
      ['🌸', 'Kvíz: kdy kvete?', 'Bledule, koniklec, nebo hořec – co kvete brzy na jaře a co až v létě?', 'rychly_kdyKvete'],
      ['🤔', 'Kvíz: pravda, nebo lež o zvířatech?', 'Žije lední medvěd v poušti? Je panda masožravec? Rozhodni, co je pravda.', 'rychly_pravdaLezZvirata'],
      ['🔍', 'Kvíz: které zvíře sem nepatří?', 'Tři zvířata žijí ve stejném prostředí – najdi to čtvrté, které ne.', 'rychly_nepatriZvirata'],
      ['🌱', 'Kvíz: kde roste ve světě?', 'Baobab, sekvoje, raflézie nebo kakaovník – odkud jsou?', 'rychly_rostlinySveta'],
      ['💡', 'Kvíz: kde vznikl vynález?', 'Kolo, papír, kompas nebo knihtisk – ve které zemi vznikly?', 'rychly_vynalezyStat'],
      ['🐼', 'Kvíz: kde žije ohrožené zvíře?', 'Tygři, pandy, gorily a nosorožci – ve které zemi žijí?', 'rychly_ohrozenaStat'],
      ['🎵', 'Kvíz: odkud je hudební nástroj?', 'Didgeridoo, sitár, dudy nebo balalajka – ze které země jsou?', 'rychly_nastrojeStat'],
      ['✨', 'Kvíz: divy přírody', 'Poznáš div přírody podle popisu – drak, varan, nebo podzemní řeka?', 'rychly_divyPrirody'],
      ['⛲', 'Kvíz: gejzíry a horké prameny', 'Old Faithful, Strokkur nebo opičí lázně – ve které zemi jsou?', 'rychly_gejziry'],
      ['🧂', 'Kvíz: solná jezera', 'Solné zrcadlo, růžové jezero, nebo moře, ve kterém se nedá potopit?', 'rychly_solnaJezera'],
      ['⚓', 'Kvíz: majáky světa', 'Ve které zemi svítí Herkulova věž nebo maják na konci světa?', 'rychly_majaky'],
      ['🕰️', 'Kvíz: orloje a slavné hodiny', 'Kostlivec, kulička v 11 hodin, nebo medvídci – které hodiny to jsou?', 'rychly_orloje'],
      ['🔺', 'Kvíz: trojmezí', 'Které tři státy se potkávají u Hrčavy, na Šumavě nebo v Basileji?', 'rychly_trojmezi'],
      ['🏅', 'Kvíz: odkud je sport?', 'Hokej, judo, volejbal nebo capoeira – ve které zemi vznikly?', 'rychly_sporty'],
      ['🧸', 'Kvíz: odkud jsou hračky?', 'Lego, matrjoška, Rubikova kostka nebo tetris – kde je vymysleli?', 'rychly_hracky'],
      ['🏛️', 'Kvíz: dávné civilizace', 'Mayové, Chetité nebo Kušité – ve které dnešní zemi žili?', 'rychly_starovek'],
      ['🏺', 'Kvíz: nejstarší města', 'Ve které dnešní zemi leží Jericho, Uruk nebo Caral?', 'rychly_nejstarsiMesta'],
      ['🛶', 'Kvíz: města na vodě', 'Ve které zemi jsou Benátky, Ganvié nebo Kampong Ayer?', 'rychly_mestaNaVode'],
      ['🚢', 'Kvíz: slavné lodě', 'Poznáš loď podle jejího příběhu?', 'rychly_lode'],
      ['🏆', 'Kvíz: rekordní zvířata', 'Které zvíře je nejrychlejší, největší nebo nejstarší?', 'rychly_rekordniZvirata'],
      ['🌈', 'Kvíz: barevná místa', 'Ve které zemi jsou duhové hory, růžové jezero nebo svítící pláž?', 'rychly_barevnaMista'],
      ['🦴', 'Kvíz: pravěcí lidé', 'Ve které dnešní zemi našli Lucy, hobita nebo Pekingského člověka?', 'rychly_pravekLide'],
      ['🏝️', 'Kvíz: ostrovy zvířat', 'Ke které zemi patří Galapágy, Špicberky nebo Vánoční ostrov?', 'rychly_ostrovyZvirat'],
      ['📚', 'Kvíz: místa ze slavných knih', 'Ze které knížky je švýcarská pastvina, vila ve Švédsku nebo ostrov v Tichém oceánu?', 'rychly_knihy'],
      ['🏛️', 'Slavné stavby podle fotky', 'Eiffelova věž, Koloseum, Tádž Mahal… poznáš je z fotky? Glóbus pak přiletí až k nim.', 'kvizStavbyFoto'],
      ['🚢', 'Kvíz: doplul bys tam lodí?', 'Z Prahy do moře po Labi, z Chicaga do Atlantiku – a kudy vede Suez a Panama?', 'rychly_lodniCesta'],
      ['❓', 'Kvíz: Proč?', 'Proč je v Antarktidě zima, proč je obloha modrá a proč je moře slané?', 'rychly_proc'],
      ['➗', 'Počítání se zeměpisem', 'Kolikrát je Francie větší než Česko? Co znamená měřítko 1 : 100 000? Slovní úlohy.', 'rychly_matika'],
      ['✏️', 'Město, jméno, zvíře', 'Stát, hlavní město a zvíře na jedno písmeno.', 'mjz'],
      ['🎯', 'Bingo vlajek', 'Glóbus vyvolává státy, ty hledáš vlajky na kartě.', 'bingo'],
      ['🚶', 'Cesta po sousedech', 'Dojdi z jednoho státu do druhého přes sousedy.', 'cestaSousedy'],
      ['🏅', 'Denní výzva', 'Tři úkoly na dnešek.', 'denniVyzva'],
      ['🏆', 'Rodinná tabulka', 'Kdo z rodiny má nejvíc odznaků?', 'rodinnaTabulka'],
      ['💱', 'Mapa: měny světa', 'Státy obarvené podle peněz, kterými se platí.', 'temaMeny'],
      ['📝', 'Mapa písem', 'Kde se píše latinkou, azbukou, arabským písmem nebo čínskými znaky?', 'temaPisma'],
      ['⚽', 'Mapa mistrů světa ve fotbale', 'Kdo vyhrál mistrovství světa a kolikrát? Brazílie pětkrát, Španělsko naposledy v roce 2026.', 'temaFotbal'],
      ['⏰', 'Kde se mění čas', 'Ve kterých státech se posouvají hodiny na letní čas – a proč kolem rovníku ne?', 'temaLetniCas'],
      ['🏒', 'Mapa slavných sportů', 'Kde je nejslavnější hokej, kde fotbal a kde kriket? Barevně na glóbu.', 'temaSport'],
      ['🔌', 'Mapa: zásuvky ve světě', 'Kam si vzít redukci do zásuvky.', 'temaZasuvky'],
      ['🌙', 'Mapa: kolik je tam teď hodin', 'Kde je teď noc a kde odpoledne.', 'temaHodiny'],
      ['🍂', 'Mapa: roční období teď', 'Kde je zima a kde léto – právě teď.', 'temaObdobi'],
      ['🛂', 'Mapa: kolik hranic od Česka', 'Přes kolik států se dá dojet po souši.', 'temaHranice'],
      ['❌', 'Mapa: moje chyby v kvízech', 'Státy, které se ti pletou – procvič je.', 'temaChyby'],
      ['🗺️', 'Všechny tematické mapy', 'Hustota, jazyky, hory, délka dne, sousedé a další.', 'temaMapa'],
    ],
  },
  {
    barva: '#f783ac', nazev: '🎉 Pro radost', polozky: [
      ['🎄', 'Adventní kalendář', 'Každý den v prosinci jedno okénko – vánoční zvyk jedné země a glóbus tam přiletí.', 'advent'],
      ['🎡', 'Kolo úkolů pro rodinu', 'Roztočte kolo: kdo dřív najde Austrálii? Vyjmenuj sousedy Česka! Zeměpisná hra pro celou rodinu.', 'koloUkolu'],
      ['🧩', 'Hádanka dne', 'Každý den jedna nová – uhodneš ji?', 'hadanka'],
      ['🐾', 'Zvíře dne', 'Každý den jiné zvíře a kde žije.', 'zvireDne'],
      ['📷', 'Fotka dne', 'Vybraná fotografie dne z Wikimedia Commons.', 'fotkaDne'],
      ['🛰️', 'Satelitní snímek dne', 'Zajímavé místo na Zemi z vesmíru.', 'snimekDne'],
      ['💰', 'Tajný poklad týdne', 'Hledej poklad schovaný na glóbu – teplo, nebo zima?', 'poklad'],
      ['🦜', 'Papoušek Kuba radí', 'Tipy, co všechno jde na glóbu dělat.', 'kuba'],
      ['🏳️', 'Album vlajek', 'Samolepky vlajek za objevené státy.', 'albumVlajek'],
      ['✈️', 'Cesta snů', 'Poskládej si cestu přes víc států – glóbus ji nakreslí a spočítá kilometry.', 'cestaSnu'],
      ['🏡', 'Počasí doma', 'Jaké je teď počasí tam, kde bydlíš (podle deníku).', 'pocasiDoma'],
      ['🌦️', 'Deník počasí', 'Zapiš každý den, jaké je venku počasí – sluníčko, déšť, kolik je stupňů.', 'pocasiDenik'],
      ['🧳', 'Můj cestovatel na glóbu', 'Postavička, která s tebou přeletí do každého státu.', 'avatar'],
      ['🎡', 'Kolo štěstí', 'Zatoč a uvidíš, kam se dnes podíváme.', 'koloStesti'],
      ['🖍️', 'Omalovánka vlajek', 'Vybarvi vlajku podle paměti.', 'omalovanka'],
      ['😄', 'Zeměpisný vtip dne', 'Každý den jeden vtip.', 'vtipDne'],
      ['⏳', 'Kolik dní zbývá?', 'Odpočet do Mikuláše, Vánoc, Velikonoc, prázdnin i narozenin.', 'odpocet'],
      ['🐾', 'Moje sbírka zvířat', 'Zvířata, která jsi už potkal na glóbu.', 'sbirkaZvirat'],
      ['🌟', 'Samolepky ze Školy', 'Za každou hotovou lekci jedna – zlatá za tři hvězdy.', 'samolepky'],
      ['📸', 'Snímek glóbu', 'Ulož si obrázek toho, co je teď na glóbu.', 'snimekGlobu'],
      ['🏆', 'Diplom Cestovatel roku', 'Diplom na tisk se všemi objevenými státy a odznaky.', 'diplomRoku'],
    ],
  },
  {
    barva: '#adb5bd', nazev: '🛂 Moje', polozky: [
      ['🛂', 'Cestovatelský pas', 'Razítka za objevené státy, odznaky a diplom.', 'pas'],
      ['⭐', 'Moje oblíbené státy', 'Státy, které sis označil hvězdičkou.', 'oblibeneStaty'],
      ['📊', 'Můj přehled', 'Kolik jsi toho tento týden zvládl.', 'mujPrehled'],
      ['📅', 'Dnešní plán', 'Co ti rodiče naplánovali na dnešek.', 'planDne'],
      ['⚙️', 'Nastavení', 'Písmo, čtení nahlas, zvuky, přístupnost a další volby.', 'nastaveni'],
      ['👪', 'Návod pro rodiče', 'Jak glóbus používat – profily, PIN, tisk, bez internetu.', 'navodRodice'],
      ['📚', 'Zdroje a licence', 'Odkud glóbus bere mapy, fotky a data.', 'zdroje'],
      ['🖨️', 'Tisk a mapy', 'Slepé mapy, pracovní listy a hotové mapy k tisku.', 'tisk'],
      ['🖍️', 'Kraje Česka k vybarvení', 'Slepá mapa krajů s úkoly na tisk.', 'tiskKraju'],
      ['🏙️', 'Krajská města k doplnění', 'Slepá mapa krajů s tečkami krajských měst – doplň jejich jména (tisk).', 'tiskKrajuMesta'],
      ['🌊', 'Řeky Česka k popisu', 'Slepá mapa s dvanácti očíslovanými řekami – napiš jejich jména (tisk, s nápovědou).', 'tiskRek'],
      ['⛰️', 'Pohoří Česka k popisu', 'Slepá mapa s dvanácti očíslovanými pohořími – Krkonoše, Šumava… (tisk, s nápovědou).', 'tiskPohori'],
      ['📏', 'Měření', 'Jak daleko je to odsud tam.', 'mereni'],
      ['📐', 'Plocha', 'Obejdi kus mapy a zjisti, jak je velký.', 'mereniPlochy'],
      ['🧳', 'Kde jsme byli', 'Státy, kde jsi byl/a, se obarví – podle deníku.', 'navstivene'],
      ['🧠', 'Co už umím', 'Státy se obarví podle kvízů: zeleně umím, žlutě se učím, červeně si pletu.', 'znalosti'],
      ['✏️', 'Kreslení po glóbu', 'Nakresli trasu výletu nebo zakroužkuj moře.', 'kreslit'],
      ['⚙️', 'Nápověda a nastavení', 'Co všechno jde, zvuky, větší písmo, klávesy.', 'napoveda'],
    ],
  },
];

/**
 * Obsah dialogu Objevuj.
 * @param {HTMLElement} el
 * @param {object} api – akce (klíč → funkce), zavri(), aktivni(klíč) → zapnuté vrstvy a režimy se označí,
 *   vypni(klíč, jenZjistit) → zapnutou vrstvu druhé klepnutí na dlaždici vypne
 */
const KLIC_POSLEDNI = 'globus-objevuj-posledni';
const posledni = () => { try { return JSON.parse(localStorage.getItem(KLIC_POSLEDNI) || '[]'); } catch { return []; } };
function zapisPosledni(klic) {
  try { localStorage.setItem(KLIC_POSLEDNI, JSON.stringify([klic, ...posledni().filter((k) => k !== klic)].slice(0, 6))); } catch { /* plné úložiště */ }
}
const bezDiakritiky = (t) => String(t).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
// Oblíbené dlaždice (B011): ⭐ v rohu dlaždice, oblíbené jsou nahoře v „Moje oblíbené“ (nejvýš 12).
const KLIC_OBLIBENE = 'globus-objevuj-oblibene';
export const oblibeneDlazdice = () => { try { return JSON.parse(localStorage.getItem(KLIC_OBLIBENE) || '[]'); } catch { return []; } };
function prepniOblibenou(klic) {
  const o = oblibeneDlazdice();
  const nove = o.includes(klic) ? o.filter((k) => k !== klic) : [...o, klic].slice(-12);
  try { localStorage.setItem(KLIC_OBLIBENE, JSON.stringify(nove)); } catch { /* soukromé okno */ }
}

// Dlaždice, které bez internetu nefungují (živá data, rádia, fotky z Wikimedia) – offline se ztlumí a řeknou proč (A009, E080).
const JEN_ONLINE = new Set(['letadla', 'kamery', 'zemetreseni', 'zare', 'pocasi', 'vitr', 'radar', 'radia', 'radiohra', 'iss', 'kvizMestaFoto', 'kvizCzMestaFoto', 'fotkaDne', 'snimekDne', 'pocasiDoma']);

// Doporučení (E079): dlaždice ze stejných skupin jako oblíbené a naposledy otevřené, které tam ještě nejsou.
// Pořadí se mění jednou za den (podle data) – při každém otevření Objevuj se tedy nepřehází.
function doporuceni(api, oblibene, nedavne, kolik = 4) {
  const znam = new Set([...oblibene, ...nedavne].map((p) => p[3]));
  if (!znam.size) return [];
  const den = Math.floor(Date.now() / 864e5);
  const poradi = (klic) => [...klic].reduce((a, z) => (Math.imul(a, 31) + z.charCodeAt(0)) >>> 0, den * 7919 >>> 0);
  const kandidati = new Map(OBJEVUJ.filter((s) => s.polozky.some((p) => znam.has(p[3])))
    .flatMap((s) => s.polozky).filter((p) => !znam.has(p[3]) && api.akce[p[3]]).map((p) => [p[3], p]));
  return [...kandidati.values()].sort((a, b) => poradi(a[3]) - poradi(b[3])).slice(0, kolik);
}

// Režim pro předškoláky (C082): v Objevuj jen dlaždice pro nejmenší (obrázky, zvuky, hry bez čtení) – starší dítě
// nebo rodič tlačítkem ukáže všechno.
export const PRO_PREDSKOLAKY = new Set(['zvirata', 'kvizZvuky', 'omalovanka', 'balonky', 'hry', 'rychly_najdiVlajku', 'rychly_svetadily',
  'rychly_sousedeCeska', 'zvireDne', 'raketa', 'advent', 'narozeninySveta', 'hrySveta', 'detiSveta', 'rocniObdobi', 'cislaSveta', 'tanceSveta',
  'obleceniSveta', 'bydleniSveta', 'kreslit', 'hadanka', 'vtipDne', 'pravek', 'sbirkaZvirat', 'krajiny', 'fotkaDne', 'mesic', 'planety',
  'koloUkolu', 'albumVlajek', 'avatar', 'pas', 'domecky', 'krmeniZvirat', 'zavodZvirat', 'houpacka', 'kterymSmerem']);
let vseProPredskolaka = false;

export function vykresliObjevuj(el, api) {
  const vsechny = new Map(OBJEVUJ.flatMap((s) => s.polozky).map((p) => [p[3], p]));
  // Barva skupiny (B081): proužek u dlaždice – i v Oblíbených a Naposledy podle skupiny, odkud dlaždice je.
  const barvaKlice = new Map(OBJEVUJ.flatMap((s) => s.polozky.map((p) => [p[3], s.barva])));
  const dlazdice = ([ikona, nazev, popis, klic]) => {
    const zapnuto = api.aktivni?.(klic);
    // Zapnutá vrstva: druhé klepnutí ji vypne (dřív šlo jen přes panel Vrstvy).
    const vypnout = zapnuto && api.vypni?.(klic, true);
    const oblibena = oblibeneDlazdice().includes(klic);
    const bezSite = navigator.onLine === false && JEN_ONLINE.has(klic);
    return h('div', { class: 'objevuj-polozka' }, h('button', {
      type: 'button', class: `objevuj-dlazdice${zapnuto ? ' zapnuto' : ''}${bezSite ? ' bez-internetu' : ''}`, 'data-hledat': bezDiakritiky(`${nazev} ${popis}`),
      style: barvaKlice.get(klic) ? `--barva-skupiny:${barvaKlice.get(klic)}` : null,
      onclick: () => { api.zavri(); zapisPosledni(klic); if (vypnout) api.vypni(klic); else api.akce[klic](); },
    }, h('span', { class: 'objevuj-ikona', 'aria-hidden': 'true' }, ikona),
    h('span', { class: 'objevuj-text' }, h('strong', {}, nazev, zapnuto ? ' ✓' : ''), h('small', {}, vypnout ? 'Zapnuto – klepnutím vypneš.' : bezSite ? '📶 Potřebuje internet – teď nefunguje.' : popis))),
    h('button', {
      type: 'button', class: 'objevuj-hvezda', 'data-klic': klic, 'aria-pressed': String(oblibena),
      'aria-label': `${oblibena ? 'Odebrat z oblíbených' : 'Přidat do oblíbených'}: ${nazev}`, title: oblibena ? 'Odebrat z oblíbených' : 'Přidat do oblíbených',
      onclick: () => {
        prepniOblibenou(klic);
        // Překreslit a zůstat na stejném místě seznamu.
        const okno = el.closest('dialog');
        const y = [okno?.scrollTop, el.querySelector('.objevuj-telo')?.scrollTop];
        vykresliObjevuj(el, api);
        if (okno) okno.scrollTop = y[0] || 0;
        const telo = el.querySelector('.objevuj-telo');
        if (telo) telo.scrollTop = y[1] || 0;
      },
    }, '⭐'));
  };
  const nedavne = posledni().map((k) => vsechny.get(k)).filter((p) => p && api.akce[p[3]]);
  const oblibene = oblibeneDlazdice().map((k) => vsechny.get(k)).filter((p) => p && api.akce[p[3]]);
  const tipy = doporuceni(api, oblibene, nedavne);
  // 🆕 Nové (K264): dlaždice z posledních novinek („Co je nového“) – nejvýš osm, nejnovější první.
  const nove = [...new Set(api.nove || [])].map((k) => vsechny.get(k)).filter((p) => p && api.akce[p[3]]).slice(0, 8);
  const predskolak = document.body.classList.contains('predskolak');
  const jenProMale = predskolak && !vseProPredskolaka;
  const sekce = [...(oblibene.length ? [{ nazev: '⭐ Moje oblíbené', polozky: oblibene, nedavne: true }] : []),
    ...(nedavne.length ? [{ nazev: '🕘 Naposledy', polozky: nedavne, nedavne: true }] : []),
    ...(nove.length ? [{ nazev: '🆕 Nové', polozky: nove, nedavne: true, nove: true }] : []),
    ...(tipy.length ? [{ nazev: '✨ Mohlo by tě bavit', polozky: tipy, nedavne: true }] : []), ...OBJEVUJ]
    .map((s) => (jenProMale ? { ...s, polozky: s.polozky.filter((p) => PRO_PREDSKOLAKY.has(p[3])) } : s)).filter((s) => s.polozky.length);
  const telo = h('div', { class: 'objevuj-telo' }, ...sekce.map((s) => h('section', { 'data-nedavne': s.nedavne ? '1' : null, 'data-nove': s.nove ? '1' : null, style: s.barva ? `--barva-skupiny:${s.barva}` : null },
    h('h3', {}, s.nazev, s.nedavne ? null : tlacitkoHlas(h, () => `${s.nazev}. ${s.polozky.filter(([, , , klic]) => api.akce[klic]).map(([, nazev, popis]) => `${nazev}: ${popis}`).join(' ')}`, `Přečíst: ${s.nazev}`)),
    h('div', { class: 'objevuj-mrizka' }, ...s.polozky.filter(([, , , klic]) => api.akce[klic]).map(dlazdice)))));
  // Hledání v dlaždicích (bez diakritiky): „sopky“, „vlajky“, „mars“…
  const nic = h('p', { class: 'poznamka objevuj-nic', hidden: true }, 'Nic takového tu není – zkus jiné slovo.');
  const hledat = h('input', {
    type: 'search', class: 'objevuj-hledat', placeholder: '🔍 Hledej… třeba sopky, vlajky, Mars', 'aria-label': 'Hledat v Objevuj', autocomplete: 'off', enterkeyhint: 'search',
    oninput: () => {
      const q = bezDiakritiky(hledat.value.trim());
      let celkem = 0;
      for (const sek of telo.querySelectorAll('section')) {
        let vSekci = 0;
        for (const b of sek.querySelectorAll('.objevuj-dlazdice')) {
          const ok = !q || b.dataset.hledat.includes(q);
          b.hidden = !ok;
          b.parentElement.hidden = !ok;
          if (ok) vSekci += 1;
        }
        // Při hledání se „Naposledy“ schová – dlaždice by tam byly dvakrát.
        sek.hidden = !vSekci || (!!q && sek.dataset.nedavne === '1');
        if (!sek.hidden) celkem += vSekci;
      }
      nic.hidden = celkem > 0;
    },
  });
  telo.prepend(h('div', { class: 'objevuj-hledani' }, hledat), nic);
  if (predskolak) {
    telo.append(h('p', { class: 'objevuj-predskolak' }, h('button', {
      type: 'button', class: 'tlacitko-sekundarni objevuj-vse', onclick: () => { vseProPredskolaka = !vseProPredskolaka; vykresliObjevuj(el, api); },
    }, vseProPredskolaka ? '🧸 Zpátky jen pro malé' : '👀 Ukázat všechno (pro starší děti)')));
  }
  el.replaceChildren(
    h('div', { class: 'dialog-hlava' },
      h('div', {}, h('h2', {}, '🚀 Objevuj'), h('p', {}, 'Všechno, co tu jde dělat. Klepni a jde se na to.')),
      h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))),
    telo);
}

// ------------------------------------------------------------ průvodce při první návštěvě
const KLIC_PRUVODCE = 'globus-pruvodce';
export const pruvodceVidel = () => { try { return localStorage.getItem(KLIC_PRUVODCE) === '1'; } catch { return true; } };
const pruvodceHotovo = () => { try { localStorage.setItem(KLIC_PRUVODCE, '1'); } catch { /* soukromé okno */ } };

/**
 * Pár bublin u důležitých tlačítek. Nic neblokuje – mapa i tlačítka fungují dál, bublina jde přeskočit.
 * @param {Array<{cil: string, text: string}>} kroky
 */
export function spustPruvodce(kroky) {
  const platne = kroky.filter((k) => {
    const el = document.querySelector(k.cil);
    return el && el.getClientRects().length;
  });
  if (!platne.length) return;
  let i = 0;
  const kruh = h('div', { class: 'pruvodce-kruh', 'aria-hidden': 'true' });
  const text = h('p', {});
  const pocet = h('span', { class: 'pruvodce-pocet' });
  const dalsi = h('button', { type: 'button', class: 'tlacitko-start' });
  const bublina = h('div', { class: 'pruvodce-bublina', role: 'dialog', 'aria-label': 'Průvodce' },
    text,
    h('div', { class: 'pruvodce-tlacitka' }, tlacitkoHlas(h, () => text.textContent, 'Přečíst'), pocet,
      h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: () => konec() }, 'Přeskočit'), dalsi));
  const konec = () => {
    ztlum();
    pruvodceHotovo();
    kruh.remove();
    bublina.remove();
    removeEventListener('resize', umisti);
    document.removeEventListener('keydown', klavesa);
  };
  const klavesa = (e) => { if (e.key === 'Escape') konec(); };
  const umisti = () => {
    const el = document.querySelector(platne[i].cil);
    if (!el) return konec();
    const r = el.getBoundingClientRect();
    Object.assign(kruh.style, { left: `${r.left - 6}px`, top: `${r.top - 6}px`, width: `${r.width + 12}px`, height: `${r.height + 12}px` });
    const sirka = Math.min(320, innerWidth - 24);
    const vlevo = Math.max(12, Math.min(innerWidth - sirka - 12, r.left + r.width / 2 - sirka / 2));
    const pod = r.bottom + 12 + 150 < innerHeight;
    Object.assign(bublina.style, { left: `${vlevo}px`, width: `${sirka}px`, top: pod ? `${r.bottom + 12}px` : 'auto', bottom: pod ? 'auto' : `${innerHeight - r.top + 12}px` });
  };
  const ukaz = () => {
    text.textContent = platne[i].text;
    ctiSam(platne[i].text, { zpozdeni: 400 });
    pocet.textContent = `${i + 1} / ${platne.length}`;
    dalsi.textContent = i === platne.length - 1 ? 'Jdu objevovat!' : 'Další →';
    umisti();
  };
  dalsi.addEventListener('click', () => {
    i += 1;
    if (i >= platne.length) konec();
    else ukaz();
  });
  addEventListener('resize', umisti);
  document.addEventListener('keydown', klavesa);
  document.body.append(kruh, bublina);
  ukaz();
}
