// Nápověda „Co tu můžu dělat?“ a novinky po aktualizaci (ty se ukážou jednou – jen tomu, kdo už web dřív používal).
import { h, vlna } from './dom.js?v=d3009a58';
import { ceskeHlasy, ctiKratce, ctiNahlas, hlasitostHlasu, mluv, nastavCteni, nastavCtiKratce, nastavHlas, nastavHlasitostHlasu, nastavRychlost, navodHlas, rychlostCteni, RYCHLOSTI_CTENI, tlacitkoHlas, umiCesky, umiRucne, vybranyHlas } from './hlas.js?v=d3009a58';
import { nastavPredskolak, nastavVelkaPismena, predskolak, velkaPismena } from './rezimy.js?v=d3009a58';
import { nastavTitulky, titulkyZapnute } from './titulky.js?v=d3009a58';
import { VOLBY as PRISTUPNOST, nastav as nastavPristupnost, nastavVelikostPisma, velikostPisma, zapnuto as pristupnostZapnuta } from './pristupnost.js?v=d3009a58';
import { zamcenaNastaveni } from './rodice-zaklad.js?v=d3009a58';
import { VEKY, nastavVek, vek } from './vek.js?v=d3009a58';
import { hlasitostEfektu, nastavHlasitostEfektu, nastavPanely, nastavUsporu, nastavZvuky, nastavZvukyOdpovedi, usporny, vetsiPismo, vyraznePanely, zvuk, zvukyOdpovedi, zvukyZapnute } from './efekty.js?v=d3009a58';
import { OBJEVUJ } from './objevuj.js?v=d3009a58';
import { sCtenimDialogu } from './dialog-cteni.js?v=d3009a58';

// Při každé větší novince změnit – vracejícím se uživatelům se pak novinky jednou ukážou.
// Předvolby přístupnosti: [popis, volby z pristupnost.js] (Zrak navíc zvětší písmo).
const PREDVOLBY_PRISTUPNOSTI = {
  cteni: ['📖 Čtení', ['citelnost', 'dyslexie']],
  zrak: ['👓 Zrak', ['kontrast', 'velkaTlacitka']],
  motorika: ['✋ Ovládání', ['velkaTlacitka', 'bezGest', 'sipky']],
};
export const NOVINKY_ID = '2026-12-27';

// [ikona, název, popis, akce] – akce = klíč do mapy funkcí z app.js (tlačítko „Vyzkoušet“).
// Skupiny jsou stejné jako v rozcestníku 🚀 Objevuj – nápověda k nim jen přidá ovládání a tipy.
const JAK_NA_TO = {
  nazev: '👆 Jak na to', polozky: [
    ['🗺️', 'Mapa Glóbusu', 'Všechno, co glóbus umí, na jedné mapě: uprostřed Glóbus, od něj větve k trojím dveřím Objevuj, Hraj a Moje a ke všem kategoriím. Klepni na kategorii a ukáže, co v ní je; klepnutím na věc ji spustíš. Otevřeš ji tlačítkem 🗺️ nahoře v nabídce.', 'mapaGlobusu'],
    ['👋', 'Prohlídka za minutu', 'Čtyři krátké kroky přímo na obrazovce: glóbus, hledání, troje dveře dole a Mapa Glóbusu. Každý krok můžeš hned zkusit, nebo klepnout na Dál; Přeskočit vše nebo ✕ prohlídku kdykoli ukončí. Na novém zařízení ji Glóbus po spuštění nabídne.', 'prohlidka'],
    ['🧭', 'Stezky – kudy začít', 'Na Mapě Glóbusu je nahoře 🧭 Stezky: pět zastávek k jednomu tématu (zvířata, Česko, vesmír, pro malé…) spojených čarou. Po každé zastávce ukáže mapa další, ✓ = tam už jsi byl.', 'stezky'],
    ['🚪', 'Tři tlačítka dole', '🚀 Objevuj = co ukázat na glóbu (zvířata, hory, počasí, vesmír, minulost), 🎯 Hraj = kvízy, hry, výpravy a škola, 🛂 Moje = pas, deník a nastavení. Otevřou panel vlevo (na telefonu dole) – ← nebo Esc vede o krok zpátky, ✕ ho zavře.', 'objevuj'],
    ['👆', 'Ovládání glóbu', 'Otáčej prstem, přibližuj dvěma prsty nebo kolečkem myši. Klepni na stát, město, řeku nebo horu a ukáže se karta.', null],
    ['⬆️', 'Pohled shora', 'Když se mapa naklopí nebo pootočí, tlačítko „⬆️ Pohled shora“ ji srovná. Naklápět jde ve 3D horách a ve Městech ve 3D.', null],
    ['🗣️', 'Čti mi nahlas', 'Tlačítko 🗣️ nahoře: karty, otázky, vysvětlení i výpravy se přečtou samy. 🔊 u textu přečte jen ten text, druhé klepnutí zastaví. Rychlost čtení je v Nastavení dole.', 'cteni'],
    ['🔍', 'Hledání', 'Stát, město, každá obec i vesnice v Česku, řeka, hora, hrad, jídlo – ale i planeta, dinosaurus nebo rok v dějinách. Poradí si s překlepem i s nadiktovaným „v Čelákovicích“; co nenajde, zkusí na internetu.', 'hledani'],
    ['🗺️', 'Karta státu', 'Vlajka, hymna, pozdrav, jídlo, svátek, počasí, porovnání s Českem – a jak tu vypadal svět v minulosti.', null],
    ['🗺️', 'Vrstvy mapy', 'V nabídce Objevuj → Vrstvy mapy zapneš, co má být na mapě vidět: zvířata, UNESCO, hrady, počasí, letadla… Ve Vzhledu mapy je podklad (satelit, politická) a 3D hory. Vrstvu vypneš stejným přepínačem, některé jdou vypnout i v legendě.', 'vrstvy'],
    ['🚀', 'Do vesmíru', 'Oddal glóbus co nejvíc – poletíš ke Slunci a planetám a dál k hvězdám a galaxiím. Přiblížením k planetě na ní přistaneš, k Zemi se vrátíš domů. Řada ikon v panelu vesmíru ukazuje, kde jsi.', 'vesmir'],
    ['🌍', 'Zpět na Zemi', 'Z vesmíru, Měsíce, pravěku nebo minulosti vede zpátky vždy tlačítko „🌍 Zpět“ v panelu (nebo klávesa Esc).', null],
  ],
};
const PRO_RODICE = {
  nazev: '👪 Pro rodiče', polozky: [
    ['👪', 'Přehled a vlastní kvíz', 'Jak se dítěti daří, co se plete, a kvíz na míru (třeba státy EU na test).', 'rodice'],
    ['📅', 'Kalendář svátků', 'Co se kde slaví – Vánoce na pláži, svátek barev, svátek světel…', 'kalendar'],
    ['📥', 'Bez internetu', 'V Moje → Nastavení a pomoc jde glóbus uložit do zařízení – pak funguje i offline.', 'offline'],
  ],
};
// Prohlášení o přístupnosti (C097): co glóbus umí pro čtení, zrak, sluch a ovládání – a kde to zapnout.
const PRISTUPNOST_INFO = {
  nazev: '♿ Přístupnost', polozky: [
    ['🔠', 'Velké písmo i na mapě', 'V Nastavení je posuvník Velikost písma (i rychlé A / A+ / A++) – zvětší text v kartách i názvy na mapě. Předvolba „Zrak“ zapne velké písmo, kontrast a velká tlačítka naráz.', null],
    ['🗣️', 'Čtení nahlas a po slabikách', 'Každý text jde přečíst (🔊), režim „Čti mi nahlas“ čte karty a otázky sám. Pro začínající čtenáře je text po slabikách, pro dyslektiky jiné písmo a větší mezery.', null],
    ['◐', 'Kontrast a barvy', 'Vysoký kontrast (zapne se i podle nastavení zařízení), světlé panely, výrazné panely bez průhlednosti a barvy pro barvoslepé na mapě světadílů.', null],
    ['⌨️', 'Klávesnice a čtečka', 'Glóbus jde ovládat klávesnicí (Tab, Enter, Esc, šipky, 1–4 v kvízu; O Objevuj, K kvíz, V vrstvy mapy, Z zvířata, R rostliny, / hledání, ? nápověda) a po zavření okna se fokus vrátí na tlačítko. Tlačítka mají popisky pro čtečku obrazovky.', null],
    ['🤫', 'Klid a pohyb', 'Klidný režim vypne zvuky, vibrace a konfety; „Bez animací“ zastaví otáčení a přelety. Glóbus respektuje i omezený pohyb nastavený v zařízení.', null],
    ['🎤', 'Hlas místo psaní', 'Na 🎤 jde říct „Ukaž Francii“, „Ukaž zvířata“, „Kvíz vlajky“, „Kvíz historie“, „Přečti to“ nebo „Zpět“. Řeč převádí na text prohlížeč, glóbus nic neukládá.', null],
    ['✉️', 'Něco nejde?', 'Když je něco špatně čitelné nebo nejde ovládat, napište autorovi na GitHub (Garon92/svet) – rádi to opravíme.', null],
  ],
};
const SKUPINY = [JAK_NA_TO, ...OBJEVUJ.map((s) => ({ ...s, polozky: s.polozky.filter(([, , , klic]) => klic !== 'napoveda' && klic !== 'nastaveni') })), PRISTUPNOST_INFO, PRO_RODICE];

const NOVE = [
  ['🇬🇧', 'Anglický režim umí víc', 'Když si v Nastavení zapneš 🇬🇧 Anglicky, přepne se do angličtiny i celé nastavení, názvy dlaždic v Objevuj, ovládání kvízů, her, vesmíru i deníku, nastavení Hry o území a barvy mapy – třeba „Quiz: world currencies“, „Question 3 of 10“ nebo „Temperature in July“.', 'nastaveni'],
  ['🔎', 'Hledání najde i kvízy', 'Napiš do hledání třeba „hymna“, „vlajky“ nebo „kraje“ – nahoře hned uvidíš kvíz na to téma. A dlaždice ⚙️ Nastavení teď otevře rovnou nastavení: písmo zvětšíš tlačítky A, A+ a A++.', 'nastaveni'],
  ['🗺️', 'Mapa Glóbusu jako myšlenková mapa', 'Uprostřed Glóbus, od něj barevné větve k trojím dveřím a ke všem kategoriím s počtem věcí – všechno přečteš hned, nic se nemusí přibližovat. Klepni na kategorii a ukáže, co v ní je. Je pod 🗺️ nahoře v nabídce.', 'mapaGlobusu'],
  ['🧭', 'Stezky na Mapě Glóbusu', 'Nevíš, kde začít? Na Mapě Glóbusu klepni nahoře na 🧭 Stezky a vyber si: zvířata, Česko, vesmír, dinosauři nebo hry pro malé. Několik zastávek spojených čarou – po každé ti mapa ukáže další.', 'stezky'],
  ['👋', 'Prohlídka za minutu', 'Na novém zařízení ji Glóbus po spuštění nabídne – spustíš ji tlačítkem 👋 Ukaž mi to, nebo klepneš na Přeskočit. Čtyři kroky ukážou glóbus, hledání, troje dveře dole a Mapu Glóbusu; najdeš ji i v Moje → Nastavení a pomoc.', 'prohlidka'],
  ['⭐', 'Moje mapy', 'Naklikané vrstvy ulož jedním klepnutím (Objevuj → Vrstvy mapy → 💾) a příště je zase jedním zapneš. Hned vedle je ↺ Výchozí a 🧹 Čistý glóbus, 📲 Do mobilu je přenese QR kódem.', 'mojeMapy'],
  ['👆', 'Oznámení jde odstrčit', 'Žlutou bublinu odstrčíš prstem, podržením ji zastavíš a ✕ ji zavře – nemusíš čekat, až zmizí.', null],
  ['↩️', 'Zpátky jedním klepnutím', 'Hra nebo okno spuštěné z nabídky má vlevo nahoře ← – vrátí tě na stránku nabídky, odkud se spustilo. A 🔊 u nadpisu přečte, co to je.', 'pexeso'],
  ['🗂️', 'Přehlednější karta státu', 'Nahoře je vlajka, hlavní město, obyvatelé a rozloha. Příroda, jazyk, jídlo, historie, sousedé, hry i tisk jsou v řádcích, které rozbalíš klepnutím – a co rozbalíš, zůstane rozbalené i u dalších států.', 'nahodnyStat'],
  ['📱', 'Na telefonu je vidět, co se zapnulo', 'Vrstvy mapy zaberou na telefonu jen spodní část obrazovky – nad nimi je vidět mapa, takže hned uvidíš, co se zapnulo.', 'vrstvy'],
  ['🗺️', 'Na glóbu přehledněji', 'V Přírodě a Česku je nahoře, co se kreslí přímo do mapy (názvy moří, řeky, kraje…), a pod tím zajímavá místa s kartou. Každý přepínač má na stránce jiné jméno i ikonku – stejnou má i v legendě. Vodopády jsou jen ve vrstvě Vodopády, na telefonu je legenda ze začátku sbalená.', 'vrstvy'],
  ['🧭', 'Nové ovládání: Objevuj · Hraj · Moje', 'Dole jsou jen tři tlačítka a nahoře hledání. Objevuj = co ukázat na glóbu, Hraj = kvízy, hry, výpravy a škola, Moje = pas, deník a nastavení. Všechno se otevře v jednom panelu vlevo se šipkou zpět (🔊 nahoře přečte, co v něm je) – a co dřív bylo ve Vrstvách, je v Objevuj → Vrstvy mapy.', 'vrstvy'],
  ['🌍', 'Klidnější start', 'Po otevření se glóbus jen pomalu točí – bubliny průvodce ani okno s novinkami samy nevyskočí. Jen na novém zařízení Glóbus jednou nabídne krátkou prohlídku. Novinky najdeš v Moje → Nastavení a pomoc.', null],
  ['📷', 'Webkamery po celém světě', 'Vrstva Webkamery (živě) ukazuje přes 10 000 žlutých bodů – webkamery z windy.com, kamery u silnic ve Španělsku, Finsku, na Islandu, v Londýně, Kanadě, Hongkongu a na Novém Zélandu, kamery hlídající lesy v Kalifornii a k tomu hory Česka, sopky, hvězdárny i Antarktida. Někde je víc pohledů z jednoho místa (👁️ 1, 2, 3). Dopravní kamery jdou v legendě schovat. Klepni a uvidíš, jak to tam teď vypadá; v noci bývá obrázek tmavý.', 'kamery'],
  ['⛰️', 'Cyklostezky: výškový profil a kvíz', 'V kartě dálkové cyklostezky (EuroVelo, Greenways, Panevropská) tlačítko ⛰️ Výškový profil trasy nakreslí, kde trasa stoupá a kde klesá – i s nejvyšším a nejnižším místem. Labská stezka začíná u Hřenska, v nejnižším místě Česka. Nový rychlý kvíz 🚴 Cyklostezky – kudy vede? se ptá, kterými městy trasy vedou.', 'cyklostezky'],
  ['🚲', 'Tři nové výpravy po Česku', 'Po Labské stezce na kole od pramene Labe do Hřenska, Greenways Praha – Vídeň přes Tábor, Třeboň, Telč a Lednici a výprava Čechy, Morava a Slezsko po třech historických zemích.', 'vypravy'],
  ['🚗', 'Okresní města na mapě okresů', 'Ve vrstvě Okresy a staré SPZ je každé okresní město bílou tečkou, zblízka i s názvem. Klepnutím se otevře karta města.', 'okresy'],
  ['📝', 'Testy s klíčem a Můj okres na papír', 'Listy k tisku mají testy Krátká historie států, Zvířata světa a Rostliny světa a Česka – 12 otázek a klíč pro učitele, každý vytištěný test je jiný. Nový list Můj okres ukáže obrys okresu, kde bydlíte (podle domova v deníku), se sousedními okresy a okresním městem.', 'listyKTisku'],
  ['🐾', 'Souboj o mapu: zvířata států', 'V Souboji o mapu přibyl druh otázek Zvířata – které zvíře žije ve státě, o který se hraje. Je i v předvolbě Pro malé.', 'souboj'],
  ['🧠', 'Zopakuj si kartu', 'Když si dítě chvíli prohlíží kartu státu a pak ji zavře, glóbus dole nabídne 3 rychlé otázky o tom státě – hlavní město, světadíl a měnu.', null],
  ['💡', 'Co dál procvičit: i rychlé kvízy', 'Pro rodiče v části Co dál procvičit ukáže až tři rychlé kvízy, které dítěti naposledy nešly (míň než 70 % správně) – klepnutím se hned spustí znovu.', null],
  ['🦁', 'Zvířata světa jen z jednoho světadílu nebo prostředí', 'V legendě Zvířat světa klepni na prostředí (savany, pralesy, moře…) nebo na světadíl – na glóbu zůstanou jen ta zvířata. S volbou Barvy pro barvoslepé má každé prostředí i znak (▲ savany, ★ pralesy, ≈ moře…) v legendě i v rohu ikonky. Do hledání stačí napsat „savana“ nebo „poušť“.', 'zvirata'],
  ['🔺', 'Trojmezí a Koruna Země', 'Karta státu ukáže trojmezí – místa, kde se potkávají hranice tří států (Česko jich má čtyři). Klepnutím na ně glóbus přiletí. V kartě nejvyšší hory světadílu (Koruna Země) můžeš štítkem přeskočit na další nejvyšší horu.', null],
  ['📻', 'Rádia: elektro a techno zvlášť, Teď hraje častěji', 'Styl rádia má nově 🎛️ Elektro, techno a house (zvlášť od 💃 Tance a disca), ⛪ Duchovní hudbu a 🎬 Filmovou a herní hudbu. Když styl vybereš, karta rádia ukáže nejbližší rádia toho stylu – klepnutím hrají. Teď hraje ukáže i písničku, kterou katalog nezná (s hledáním ve Spotify a na YouTube), a když rádio názvy písní neposílá, přehrávač to řekne.', 'radia'],
  ['🖍️', 'Vlajky k vybarvení podle kontinentů', 'V Listech k tisku jsou černobílé vlajky všech států Evropy, Asie, Afriky, Ameriky i Oceánie – šest na stránku A4. Barvy nikde nejsou napsané, dítě si je musí pamatovat (nebo najít na glóbu); barevný klíč pro rodiče je na poslední stránce. I omalovánka vlajek na papír má barvy jen vzhůru nohama dole.', 'listyKTisku'],
  ['💬', 'Pro rodiče a učitele', 'Dítě může na vzkaz od rodičů odpovědět hlasem a při nahrávání je vidět, že mikrofon slyší. Tabulka třídy jde filtrovat podle úkolu, řadit podle jména a tisknout na šířku, na telefonu jsou z řádků karty. Hotové sady otázek Zvířata světa a Krátká historie států do souboru, náhled souboru před načtením, kopírování otázky a test z vlastních otázek k tisku i s fotkami. Záloha obsahuje i fotky otázek a nahrávky, nové cíle týdne „Objev 5 zvířat“ a „Historie 10 států“ a v přehledu je vidět, co dítě nově objevilo. Bingo ukáže náhled karty a QR kód u hry na dvou zařízeních se zvětší klepnutím.', 'pas'],
  ['👨‍👩‍👧', 'Rodinná výprava: jména a hlasování hlasem', 'V rodinné výpravě napište, kdo hlasuje – hlasuje se popořadě a u zastávky je vidět, kdo pro ni byl. Hlasovat jde i hlasem („první“, „druhá“) a zastávky mají obrázky, takže si vybere i malé dítě.', 'vypravy'],
  ['🗣️', 'Hlas, klávesy a pas jako knížka', 'Řekni „Ukaž zvířata“, „Ukaž okresy“ nebo „Kvíz historie“ – glóbus zapne vrstvu nebo spustí kvíz. Klávesy Z a R zapnou zvířata a rostliny. Karta zvířete přečte jedním 🔊 i velikost a co zvíře jí, krátká historie státu má vlastní 🔊 a stejná oznámení se nepřečtou dvakrát. Pas se listuje i klávesami Page Up a Page Down, novinky jsou v Moje → Nastavení a pomoc → Přehled změn a nápověda najde i hry a kvízy.', 'pas'],
  ['🖨️', 'Listy k tisku: zvířata, příroda a Česko', 'Nové okno Listy k tisku: pracovní listy Kde žijí zvířata? a Co jí zvíře?, kartičky zvířat k vystřižení, plakát zvířat podle prostředí, tvoje sbírka zvířat, kdy kvetou vzácné rostliny, gejzíry, slepá mapa okresů se starými SPZ, kartičky SPZ, trojmezí Česka, odkud jsou sporty a hry, státy bez moře a na ostrově a orloje s ciferníky k dokreslení. Úkoly mají klíč pro rodiče.', 'listyKTisku'],
  ['🇨🇿', 'Česko v číslech a okres podle SPZ', 'Nové okno Česko v číslech: kolik nás je, kolik máme obcí, měst, okresů a krajů, nejvyšší hora, nejnižší místo i nejmenší obec. A hledání najde okres i podle staré SPZ – napiš třeba BN.', 'ceskoVCislech'],
  ['🦊', 'Zvířata Česka, rozhledny a přehrady', 'Zvířata Česka mají barevné kroužky podle prostředí a výběr „jen lesy, jen řeky…“. Karta řekne, jak je zvíře velké, kolik váží a co jí. Rozhledny znají své pořadí podle výšky, přehrady svou rozlohu ve fotbalových hřištích a karta rekordu Česka zapne svou vrstvu.', 'zvirataCesko'],
  ['🐾', 'Hledačka zvířat, trojmezí a sbírka po prostředích', 'Hledačka zvířat: najdi, kde žije pět zvířat z pralesa, moře nebo hor. Najdi trojmezí: kde se potkávají hranice tří států. Sbírka zvířat má štítky prostředí s počítadlem a Zvíře dne řekne, kde žije, co jí a kolik váží.', 'hledackaZvirat'],
  ['🏅', 'Nové odznaky, hádanky a kolo štěstí', 'Odznaky Znalec zvířat, Historik, Cyklista, Rodinný cestovatel a Knihomol. Hádanky dne o zvířatech, gejzírech, majácích a orlojích. Kolo štěstí „Co budeme hrát?“ umí kvízy o zvířatech, rostlinách a historii i Zvíře na mapě.', 'pas'],
  ['🧭', 'Kterým směrem? a vzdálenosti v Česku', 'Nová minihra Kterým směrem?: pojedeš z Plzně do Liberce na sever, nebo na severovýchod? Malí mají čtyři strany a mapku, větší osm. Odhadni vzdálenost umí i dvě města Česka a po tipu ukáže mapku.', 'kterymSmerem'],
  ['🃏', 'Pexeso, kvarteto a osmisměrka se zvířaty', 'Pexeso má nové dvojice: zvíře + kde žije, rostlina + kde roste, okres + stará SPZ, sport + kde vznikl, hlavní město + řeka, gejzír a maják + stát. Kvarteto umí Zvířata světa (velikost, váha, rychlost, délka života), osmisměrka zvířata, vzácné rostliny a okresní města.', 'hry'],
  ['🏠', 'Minihry se zvířaty', 'Zvířata do domečků (předškoláci mají tři velké domečky a velké obrázky), Krmení zvířat, Od nejmenšího po největší, závod Rychlejší vyhrává a Váha zvířat – kolik zeber vyrovná houpačku se slonem?', 'domecky'],
  ['🏝️', 'Minihry se státy a kvízy o zvířatech', 'Rozřaď státy: Vnitrozemí, nebo moře? a Ostrov, nebo pevnina?, seřaď je na Časové ose států. A dva nové kvízy: Pravda, nebo lež o zvířatech a Které zvíře sem nepatří?', 'ostrovPevnina'],
  ['🌸', 'Rostliny: kde rostou a kdy kvetou', 'Rostliny světa mají barevný kroužek podle prostředí (prales, poušť, hory, moře, pole…) a pod přepínačem vrstvy filtr. Přibylo 16 rostlin – kakaovník, kávovník, rýže, láčkovka, živé kameny i nejosamělejší rostlina světa. Vzácné rostliny Česka řeknou, kdy kvetou, filtr najde, co kvete teď, přibylo 12 rostlin (bledule, moruška, tořič čmelákovitý…), nový kvíz Kdy kvete? a odznak Botanik za všech 30.', 'rychly_kdyKvete'],
  ['🐆', 'Kolik zvíře váží, jak dlouho žije a jak rychle běhá', 'Karta zvířete teď řekne, kolik váží (a kolik dětí by vážilo stejně), kolik let se dožívá, jak rychle běží, letí nebo plave (proti autu nebo kolu) a jestli je ohrožené podle Červeného seznamu – s barevným štítkem. A dva nové kvízy: Které zvíře je rychlejší? a Ohrožené, nebo ne?', 'rychly_rychlostZvirat'],
  ['🗺️', 'Nové řádky v kartách', 'Karta státu ukáže rostliny, které tam rostou, a u ostrovních států, kolik mají ostrovů a který je největší. Karta kraje má seznam okresů a historickou zemi, karta okresu okresní město a karta obce okres, starou SPZ a jestli leží v Čechách, na Moravě, nebo ve Slezsku – okres a zemi ukáže i Můj domov. Karty moří a pouští řeknou, kdo v nich žije, karty velkých měst jejich památky a cyklostezky svou délku a kolik dní se jedou na kole.'],
  ['🗂️', 'Nové kartičky, pojmy a zajímavosti', 'Kartičky na opakování: kde žijí zvířata, od kterého roku je který stát samostatný, staré SPZ okresů a gejzíry, majáky a orloje. Ve Slovníčku je 37 nových pojmů s obrázky (endemit, býložravec, kolonie, trojmezí, kras, orloj…) a karty zvířat a míst na ně odkazují. A 55 nových zajímavostí Věděl jsi? o zvířatech, rostlinách a zvláštních místech.', 'kartickyZvirata'],
  ['🏫', '16 nových lekcí ve Škole', 'Historické země Česka, vzácné rostliny, na kole po Česku, okresy a staré SPZ, zvířata a jejich prostředí, co jedí zvířata, jak vznikaly a rozpadaly se státy, Rok Afriky, starověké civilizace, divy přírody, ostrovy zvláštních zvířat, pravěcí lidé, sporty světa, voda pod zemí a jak měříme čas. Zastávky samy zapnou svou vrstvu a na konci je 5 otázek.', 'skola'],
  ['🧭', '16 nových výprav s průvodcem', 'Glóbus tě provede po městech na vodě, slavných lodích, místech ze slavných knih, gejzírech, majácích, solných jezerech, pravěkých lidech, starověkých civilizacích, ale i po českých trojmezích, orlojích a vzácných rostlinách. Na konci tě čeká kvíz.', 'vypravy'],
  ['🐾', 'Zvířata tady', 'Karta státu ukáže zvířata z vrstvy Zvířata světa, která v tom státě žijí – klepnutím otevřeš kartu zvířete. A nový rychlý kvíz: které ze čtyř zvířat žije v Austrálii, v Česku nebo v Brazílii?', 'rychly_zvireStatu'],
  ['🌊', 'Kterou řekou vede hranice?', 'Nový rychlý kvíz: Odra mezi Německem a Polskem, Rio Grande mezi USA a Mexikem, Zambezi s Viktoriinými vodopády nebo naše Dyje a Olše.', 'rychly_hranicniReky'],
  ['🗺️', 'Okresy a kraje', 'Nový rychlý kvíz o Česku: do kterého kraje patří okres Benešov, Jeseník nebo Tachov? Po odpovědi i písmeno kraje na značkách aut.', 'rychly_okresyKraje'],
  ['🏝️', 'Ostrovní státy', 'Nový rychlý kvíz: který ze čtyř států leží celý na ostrovech? Island, Japonsko, Kuba, Maledivy, Fidži…', 'rychly_ostrovniStaty'],
  ['📚', 'Místa ze slavných knih', 'Nová vrstva: kde se odehrávají slavné knížky – Heidi ve švýcarských horách, Pipi ve Švédsku, Malý princ na Sahaře, Medvídek Pú, Petr Pan, Robinson, Mumínci, Babička i Rumcajs. K ní kvíz „Ze které knihy je tohle místo?“.', 'knihy'],
  ['⛰️', 'Která hora je vyšší?', 'Nový rychlý kvíz: nejvyšší hory dvou států – která z nich je vyšší? Po odpovědi uvidíš výšky obou.', 'rychly_vyssiHora'],
  ['🎯', 'Kvíz přímo z karty místa', 'Karta místa z tematické vrstvy (třeba lodě, města na vodě nebo hrady) nabídne 🎯 Kvíz z této vrstvy. A po odpovědi jde místo 🌍 ukázat na mapě – otevře se jeho karta.', 'vrstvy'],
  ['🌈', 'Barevná místa Země', 'Nová vrstva: duhové hory v Číně a Peru, růžové jezero, řeka Caño Cristales v pěti barvách, sedmibarevná země na Mauriciu nebo pláž, která v noci svítí. K ní rychlý kvíz.', 'barevnaMista'],
  ['🦴', 'Naleziště pravěkých lidí', 'Nová vrstva: Lucy, stopy v Laetoli, Turkanský chlapec, Neandertal, hobit z Floresu, Dolní Věstonice a Předmostí. K ní rychlý kvíz.', 'pravekLide'],
  ['🏝️', 'Ostrovy zvláštních zvířat', 'Nová vrstva: Galapágy, Madagaskar, Komodo, Tasmánie, Vánoční ostrov s miliony krabů nebo Mauricius, kde žil dodo. K ní rychlý kvíz.', 'ostrovyZvirat'],
  ['🛶', 'Města na vodě', 'Nová vrstva: Benátky, Amsterdam, vesnice na kůlech Ganvié a Kampong Ayer, rákosové ostrovy Uros nebo plovoucí vesnice na jezeře Tonlésap. K ní rychlý kvíz.', 'mestaNaVode'],
  ['🚢', 'Slavné lodě a vraky', 'Nová vrstva: Titanic, Vasa, vor Kon-Tiki, Endurance pod antarktickým ledem, Bounty nebo pirátská loď Whydah. K ní kvíz – poznáš loď podle příběhu?', 'lode'],
  ['🏆', 'Rekordní zvířata', 'Nová vrstva: nejrychlejší, největší, nejmenší, nejpomalejší i nejstarší zvířata světa a kde žijí. K ní kvíz.', 'rekordniZvirata'],
  ['🏛️', 'Dávné civilizace', 'Nová vrstva: Egypťané, Řekové, Římané, Chetité (jejich písmo rozluštil Čech Bedřich Hrozný), Mayové, Aztékové nebo Inkové – kde žili a co vymysleli. K ní rychlý kvíz.', 'starovek'],
  ['🏺', 'Nejstarší města světa', 'Nová vrstva: Jericho, Damašek, Uruk, Plovdiv nebo Caral – nejstarší města světa. V některých se bydlí dodnes, z jiných zbyly ruiny. K ní rychlý kvíz.', 'nejstarsiMesta'],
  ['🏅', 'Odkud jsou sporty', 'Nová vrstva na glóbu: kde vznikl fotbal, lední hokej, basketbal, judo, capoeira nebo nohejbal. K ní rychlý kvíz Odkud je sport?', 'sporty'],
  ['🧸', 'Odkud jsou hry a hračky', 'Nová vrstva: kde vymysleli šachy, lego, matrjošku, Rubikovu kostku, tetris nebo pexeso. K ní rychlý kvíz.', 'hracky'],
  ['✈️', 'Skutečná letadla', 'Vrstva Letový provoz teď zblízka ukazuje skutečná letadla, která právě letí – čím výš letí, tím teplejší barva. Klepni na letadlo a uvidíš, odkud a kam letí, jak vysoko a jak rychle, a jeho fotku.', 'letadla'],
  ['🎵', 'Teď hraje u víc rádií', 'Název písničky se teď ukáže u mnohem víc rádií z celého světa – ne jen u velkých stanic.', 'radia'],
  ['🖼️', 'Šipky u fotek jdou kolem místa', 'Šipka › u fotky ukáže další fotku kolem místa, kde jsi začal – od nejbližší dál, ať je kterýmkoli směrem. Šipkou ‹ se vrátíš.', 'vrstvy'],
  ['🧭', 'Které město je severněji?', 'Nový rychlý kvíz: dvě hlavní města ze stejného světadílu – které z nich leží blíž severnímu pólu? Ke každé otázce se dozvíš, jak daleko od rovníku leží.', 'rychly_severneji'],
  ['🗺️', 'Čechy, Morava, nebo Slezsko?', 'Nový rychlý kvíz: leží Jihlava v Čechách, nebo na Moravě? A Opava? Ke každému městu se dozvíš, ve které historické zemi leží.', 'rychly_zemeMest'],
  ['🏞️', 'Řeky hlavních měst', 'Nový rychlý kvíz: na které řece leží Londýn, Káhira, Bangkok nebo Moskva? (Pozor, Moskva leží na řece Moskvě.)', 'rychly_rekyHlavnichMest'],
  ['🎵', 'Teď hraje', 'Když posloucháš rádio, nad přehrávačem se ukáže, jaká písnička právě hraje – s obalem desky a tlačítky, která ji najdou na Spotify nebo YouTube (otevřou se v novém okně). Rádia, která název písničky neposílají, ji neukážou.', 'radia'],
  ['🎲', 'Náhodné rádio podle světadílu a hudby', 'Pod kostkou v kartě rádií si vybereš světadíl a druh hudby – třeba Afrika a jazz, Jižní Amerika a latino nebo celý svět a rádia pro děti.', 'radia'],
  ['✨', 'Šest nových vrstev', 'Divy přírody, gejzíry a horké prameny (i karlovarské Vřídlo), solná jezera, majáky světa, orloje a slavné hodiny a trojmezí – místa, kde se potkávají tři státy. Najdeš je v Objevuj.', 'divyPrirody'],
  ['🎯', 'Kvízy z vrstev', 'Přes 25 nových rychlých kvízů: kde zvíře žije a co jí, které je větší, kdy vznikl stát, kde roste vzácná rostlina, které hodiny to jsou nebo které tři státy se potkávají v trojmezí.', 'rychly_trojmezi'],
  ['👨‍👩‍👧', 'Rodinná výprava', 'Ve Výpravách zaškrtni Rodinná výprava – po každé zastávce si celá rodina odhlasuje, kam poletíte dál.', 'vypravy'],
  ['📖', 'Pas jako knížka', 'Razítka v cestovatelském pasu jsou teď po světadílech na stránkách – listuje se tažením prstem do stran.', 'pas'],
  ['📷', 'Hra na dvou zařízeních přes QR kód', 'Druhé zařízení se do hry připojí i tak, že fotoaparátem naskenuje QR kód z prvního – bez psaní kódu.', 'dvaIpady'],
  ['🎯', 'Bingo pro celou třídu', 'Bingo vlajek jde vytisknout až pro 30 dětí – i s hlavními městy místo vlajek nebo jen s Evropou.', 'bingo'],
  ['📷', 'Vlastní otázky s fotkou', 'Rodiče teď můžou k vlastní otázce přidat fotku – třeba „Kde jsme byli na téhle fotce?“. Fotka zůstane jen v tomhle zařízení.', 'rodice'],
  ['🎨', 'Kde zvířata žijí', 'Na mapě Zvířata světa má každé zvíře kroužek v barvě svého prostředí – žlutá savana, zelený prales, modré moře, světle modré polární kraje… Barvy vysvětlí legenda.', 'zvirata'],
  ['📜', 'Krátká historie státu', 'Karta každého státu světa teď ve třech větách poví, jak stát vznikl a co zažil – třeba kdo postavil Angkor Vat, proč se Kostarika obejde bez armády nebo kdo vládl Rakousku.', null],
  ['🎙️', 'Vzkaz hlasem', 'Rodiče můžou dítěti vzkaz i namluvit (Pro rodiče → Vzkaz pro dítě). Při startu glóbu se ukáže oznámení – klepni na něj a vzkaz si poslechneš. Nahrávka zůstane jen v tomhle zařízení.', 'rodice'],
  ['🌷', 'Vzácné rostliny Česka', 'Nová vrstva: 18 chráněných rostlin – koniklec z Pálavy, kandík, který u nás roste jen na jednom místě, masožravá rosnatka nebo zvonek, který roste jen v Krkonoších.', 'rostlinyCesko'],
  ['🦔', 'Nová zvířata', 'Na mapě Zvířata světa přibyl ježek, liška, ptakopysk, narval, kapybara, okapi, kůň Převalského a další – už 80 zvířat i s tím, co jedí a jak jsou velká.', 'zvirata'],
  ['🏁', 'Závod po Evropě', 'Nová desková hra k vytištění: z Prahy kolem Evropy a zpátky – hází se kostkou a na každém městě řekneš, ve kterém státě leží.', 'tiskZavodu'],
  ['🚴', 'Cyklostezky', 'Nová vrstva: dálkové cyklotrasy přes Česko – Labská stezka, Greenways Praha–Vídeň, stezka podél bývalé železné opony a další. Klepni na trasu.', 'cyklostezky'],
  ['🦖', '25 nových dinosaurů', 'V pravěku přibylo 25 dinosaurů – i z Austrálie, Antarktidy, Indie nebo Maroka: terizinosaurus s obřími drápy, opeřený sinosauropteryx, trpasličí europasaurus…', 'pravek'],
  ['⚔️', 'Jak se hraje Souboj', 'Před první hrou Souboje o mapu se ukáže krátká ukázka pravidel – pět obrázků, které se samy přepínají. Jde ji přeskočit.', 'souboj'],
  ['🗣️', 'Řekni to anglicky', 'V kartě státu je u anglického názvu tlačítko 🗣️ Řekni to anglicky – řekneš název do mikrofonu a glóbus pozná, jestli to sedí.', null],
  ['🌱', 'Rostliny světa', 'Nová vrstva: 33 rostlin – největší květ raflézie, nejvyšší strom sekvoje, baobaby z Madagaskaru, leknín, který unese dítě… Klepni na ikonku.', 'rostliny'],
  ['🎧', 'Kvíz bez dívání', 'V rychlých kvízech je přepínač 🎧 Bez dívání: hlas přečte otázku i možnosti A, B, C a ty odpovíš hlasem – třeba v autě. Funguje tam, kde prohlížeč umí rozpoznat řeč.', null],
  ['🌉', 'Stavitel mostů', 'Nová logická hra: spoj ostrovy mosty. Číslo říká, kolik mostů z ostrova vede – a mosty se nesmí křížit. Když nevíš, pomůže 💡 Nápověda.', 'stavitelMostu'],
  ['❄️', 'Kde leží sníh', 'Nová vrstva: družice NASA ukáže, kde na Zemi leží sníh – v Alpách, ve Skandinávii, a když přijde zima, i u nás.', 'snih'],
  ['💧', 'Kudy teče řeka', 'V kartě české řeky je tlačítko 💧 Ukázat, kudy teče – kapka projede řeku od pramene až k ústí. Zkus Vltavu z Šumavy až k Mělníku.', null],
  ['⛰️', 'Výškový profil pohoří', 'V kartě pohoří je tlačítko ⛰️ Výškový profil napříč – ukáže, jak hory stoupají z nížiny a zase klesají. Zkus Krkonoše nebo Himálaj!', null],
  ['👆', 'Karta jde stáhnout prstem', 'Táhni prstem po nadpisu karty dolů – karta se schová a uvidíš mapu. Tahem nahoru se zase ukáže.', null],
  ['🛡️', 'Čechy, Morava a Slezsko', 'Nová vrstva: tři historické země Česka v barvách svých znaků. Klepni na zemi a dozvíš se, jaký má znak a která města k ní patří.', 'zeme'],
  ['🚗', 'Okresy a staré SPZ', 'Nová vrstva: všech 77 okresů Česka. Pod názvem je kód ze starých značek aut – třeba BN pro Benešov. Klepni na okres a uvidíš i dnešní písmeno kraje.', 'okresy'],
  ['💾', 'Víc rozehraných Soubojů', 'Souboj o mapu si pamatuje až tři rozehrané hry najednou – nová hra už tu starou nesmaže. Každou jde dohrát nebo smazat zvlášť.', 'souboj'],
  ['😂', 'Smajlíci na dvou zařízeních', 'V Souboji na dvou zařízeních si můžete během hry poslat smajlíka – 👍 😂 😮 🎉 😅 🙈 vyletí soupeři na obrazovce.', 'dvaIpady'],
  ['🏘️', 'Kde v Česku bydlí lidé', 'Ve vrstvě Města Česka jsou teď i tečky všech menších obcí – v nížinách a kolem měst jsou husté, v horách a lesích skoro žádné.', 'mestaKruhy'],
  ['🚆', 'Železnice Česka', 'Nová vrstva: hlavní železniční tratě a 35 velkých nádraží. Klepni na nádraží a přečti si o něm – třeba o pražském hlavním nádraží.', 'zeleznice'],
  ['🌃', 'Světla měst v noci', 'Ve vrstvě Den a noc se na noční straně Země rozsvítí velká města – čím víc lidí, tím větší světlo. Zkus stroj času a uvidíš, jak se tma posouvá.', 'noc'],
  ['🧭', 'Dobrodružství kolem světa', 'Nová hra: vyrazíš z Prahy a sám vybíráš, kam poletíš dál – k pyramidám, za polární září, k lemurům, ledním medvědům nebo na karneval do Ria.', 'pribeh'],
  ['📚', 'Pokrok v Mapě učiva', 'Ve Škole v Mapě učiva je u každého okruhu RVP vidět, kolik lekcí už je hotových – a u ročníkového stupně taky.', 'skola'],
  ['🔒', 'Internet po kouskách', 'Pro rodiče: ve Skrytých tématech jde vypnout zvlášť internetová rádia, fotky z internetu nebo Wikipedii v kartách – nebo všechno najednou.', 'pas'],
  ['👨‍👩‍👧', 'Obyvatelé v čase', 'Nová tematická mapa: kolik lidí žilo ve státech v roce 1960, 1980, 2000… až 2024. Posuň rok a uvidíš, jak rostla Nigérie nebo Indie.', 'temaMapa'],
  ['🎵', 'Hudební nástroj v kartě státu', 'Karta Indie, Austrálie, Japonska nebo Švýcarska ukáže jejich hudební nástroj – sitár, didgeridoo, koto, alpský roh… Klepni a poslechni si ho.', 'nastroje'],
  ['🔊', 'Víc zvuků zvířat', 'Kvíz Zvuky zvířat má nové hlasy: slepice, prase, morče, kukačka, slavík, jelen, svišť, včela, kosatka… Poznáš je po čuchu – teda po sluchu?', 'kvizZvuky'],
  ['📅', 'Víc svátků a významných dnů', 'Kalendář svátků má 21 nových dnů: Den čísla π, Den kosmonautiky, Světový den včel, Den Měsíce, Den slonů, Den korejského písma…', 'kalendar'],
  ['📅', 'Připomenutí do kalendáře', 'Pro rodiče: vyber dny a čas a stáhni soubor do kalendáře – telefon pak každý týden připomene chvilku na Glóbusu.', 'pas'],
  ['🏛️', 'Slavné stavby podle fotky', 'Nový kvíz: poznáš z fotky Eiffelovu věž, Koloseum, Tádž Mahal nebo Pražský hrad? Po odpovědi glóbus přiletí až ke stavbě.', 'kvizStavbyFoto'],
  ['🌡️', 'Kde je tepleji?', 'Ve hře Výš nebo níž? je nové kolo: ve kterém městě je tento měsíc průměrně tepleji – a proč (jižní polokoule, rovník).', 'vysNiz'],
  ['✈️', 'Nejrušnější letiště', 'Vrstva Letiště má nově i 46 nejrušnějších letišť světa s kódem – Tokio, Chicago, Paříž, Peking… a kolik lidí jimi za rok projde.', 'letiste'],
  ['🔭', 'Hubble a čínská stanice', 'Na vrstvě Vesmírná stanice ISS teď letí i Hubbleův dalekohled a čínská stanice Tchien-kung – klepni na ně a dozvíš se, jak vysoko jsou.', 'iss'],
  ['🌲', 'Mapa lesů', 'Nová tematická mapa Lesy: kolik procent země pokrývá les. Česko má lesy asi na třetině území, Finsko na třech čtvrtinách – a v poušti skoro nic.', 'temaMapa'],
  ['🌤️', 'Kam o víkendu', 'Nové okno v Objevuj → Svět a lidé: jaké bude o víkendu počasí u tvého domova a tipy na výlet kousek od něj – když bude pršet, do muzea nebo jeskyně, když bude hezky, na rozhlednu nebo do zoo.', 'kamOVikendu'],
  ['🗼', 'Rozhledny Česka', 'Nová vrstva: 100 rozhleden po celém Česku – jak jsou vysoké (jako kolikapatrový dům), kdy je postavili a fotka. Tip na výlet!', 'rozhledny'],
  ['🚀', 'Příští starty raket', 'Nové okno ve Vesmíru: kdy a odkud poletí další rakety – s odpočtem („za 2 dny“) a tlačítkem Ukázat na glóbu.', 'startyRaket'],
  ['🎓', 'Diplom ve čtyřech barvách', 'Diplom cestovatele v pasu má motivy: zlatý, vesmírný, přírodní a mořský – s obrázky v rozích. Vyber si, který se ti líbí.', 'pas'],
  ['🎵', 'Hymny v kvízu zkrátka', 'V kvízu Hymny hraje hymna jen 20 sekund – na poznání to stačí. Kdo chce, pustí si ji celou nebo znovu od začátku.', 'kviz'],
  ['🏛️', 'Víc památek UNESCO', 'Na glóbu přibylo 78 památek UNESCO, které chyběly – opera v Sydney, Dolomity, Florencie, Efez, Babylón i olomoucký Sloup Nejsvětější Trojice.', 'unesco'],
  ['🧗', 'Kdo první vylezl na horu', 'Karty slavných hor ukazují první výstup: na Mount Everest 1953 Edmund Hillary a Tenzing Norgay, na Mont Blanc už v roce 1786.', null],
  ['🛰️', 'Slunce dnes', 'Ve Sluneční soustavě u Slunce rozbal „Slunce dnes“ – uvidíš dnešní snímky ze sondy SDO: sluneční skvrny i zářící smyčky žhavého plynu.', 'slunce'],
  ['🛣️', 'Kolik je to po silnici', 'Měření vzdálenosti ukáže i odhad po silnici – silnice se kroutí, takže je to asi o pětinu dál než vzdušnou čarou.', 'mereni'],
  ['🌋', 'Kdy sopka soptila', 'Karty sopek ukazují, kdy naposledy soptily: Vesuv v roce 1944, Hekla v roce 2000 – a Etna nebo Stromboli soptí skoro pořád.', 'sopky'],
  ['🏰', 'Víc hradů v kvízu', 'Kvíz Hrady a zámky podle fotky se řídí věkem: nejmenší poznávají 40 nejznámějších, starší děti od 11 let až 150 hradů a zámků.', 'kviz'],
  ['🚢', 'Doplul bys tam lodí?', 'Nový rychlý kvíz: dá se z Prahy doplout do moře? Kudy vede nejkratší cesta do Indie? Moře, řeky, průplavy a průlivy s vysvětlením.', 'rychly_lodniCesta'],
  ['🗣️', 'Poslechni si příbuzné jazyky', 'Ve vrstvě Jazykové rodiny jsou tlačítka 🔊 – zařízení řekne „dobrý den“ česky, slovensky, polsky, rusky… a uslyšíš, jak jsou si příbuzné jazyky podobné.', 'jazykoveRodiny'],
  ['🌍', 'Pevniny v pohybu', 'V Pravěké Zemi je tlačítko Přehrát pohyb pevnin – glóbus sám projde od Pangey po dnešek a značka Česka putuje s pevninami od rovníku až na 50. rovnoběžku.', 'pravek'],
  ['🏷️', 'Nálepky za hvězdy', 'V pasu je sbírka nálepek: za hvězdy z kvízů se odemyká tučňák, klokan, Eiffelova věž, panda… každá se zajímavostí. Kolik jich nasbíráš?', 'pas'],
  ['🇬🇧', 'Kvíz česky i anglicky', 'V nastavení kvízu se státy zvol Jazyk → Česky i anglicky: u každého státu uvidíš i anglický název (Německo – Germany). Angličtina se učí sama.', 'kviz'],
  ['🛫', 'Letiště', 'Nová vrstva: letiště Česka a ta nejzajímavější na světě – na pláži ve Skotsku, na umělém ostrově, s vodopádem uvnitř i nejvýše položené.', 'letiste'],
  ['🌡️', 'Proč je kde teplo', 'Nové okno: posuň jezdcem od rovníku k pólu – uvidíš, jak vysoko je Slunce, v jakém jsi tepelném pásu a jak teplo je ve skutečných městech.', 'teplo'],
  ['🌳', 'Lesy a pralesy', 'Nová vrstva: Amazonie, tajga, obří sekvoje, mangrovy, mlžný les i Boubínský a Žofínský prales – kdo v nich žije a proč jsou vzácné.', 'lesy'],
  ['📸', 'Česká města podle fotky', 'Nový kvíz: poznáš české město z fotky? Po odpovědi glóbus ukáže, kde leží – 64 měst od Prahy po Třinec.', 'kvizCzMestaFoto'],
  ['🖼️', 'Fotka po odpovědi', 'V kvízech hlavních měst, řek a pohoří se po odpovědi ukáže fotka toho místa – ať víš, jak tam to vypadá.', 'kviz'],
  ['📷', 'Fotka v deníku', 'K místu v deníku můžeš přidat fotku z výletu nebo vyfocenou kresbu – zůstane jen v tomhle zařízení. Místo s fotkou má na mapě zlatý kroužek.', null],
  ['🧭', 'Poloostrovy v kvízu obrysů', 'Kvíz obrysů má i poloostrovy – Skandinávský, Pyrenejský, Apeninský, Arabský, Korejský, Jutský a Malou Asii. Poznáš je podle tvaru?', 'kvizObrysy'],
  ['🤝', 'Partnerská města', 'Karta českého města ukáže jeho partnerská města ve světě (Plzeň – Řezno, Limoges, Winterthur…) – klepni a glóbus tam doletí.', null],
  ['🏛️', 'Hlavní město vždy vidět', 'Když otevřeš kartu státu, jeho hlavní město je na mapě vždy popsané – už ho neschová vlajka ani sousední město (Vídeň a Bratislava).', null],
  ['🎨', 'Tematické mapy pro barvoslepé', 'S volbou Barvy pro barvoslepé mají tematické mapy (hustota, teploty, měny…) barvy, které jdou rozlišit i při poruše vnímání barev – čím víc, tím tmavší.', 'temaMapa'],
  ['⏸️', 'Kvíz počká', 'Když kvíz zavřeš uprostřed, počká na tebe – příště stačí klepnout na Pokračovat a jedeš od další otázky i s body.', 'kviz'],
  ['☰', 'Najdi na mapě i ze seznamu', 'V kvízu Najdi na mapě je tlačítko Vybrat ze seznamu – hodí se, když se nedaří trefit malý stát, nebo se čtečkou obrazovky (VoiceOver).', 'kviz'],
  ['📐', 'Měření plochy', 'Objevuj → Nástroje → Změřit plochu (nebo 📐 v kartě měření): klikej na rohy a glóbus spočítá plochu a obvod tvaru, porovná ho s Prahou nebo Českem a najde podobně velký stát.', 'mereniPlochy'],
  ['🔭', 'Rozhlédni se na výpravě', 'Na každé zastávce výpravy je tlačítko Rozhlédni se kolem – glóbus se nakloní a pomalu otočí dokola, jako bys tam stál/a.', 'vypravy'],
  ['🎨', 'Politická mapa pro barvoslepé', 'Volba Barvy pro barvoslepé (Nastavení → Přístupnost) teď přebarví i politickou mapu – odstíny, které jdou rozlišit i při poruše vnímání červené a zelené.', 'napoveda'],
  ['🏙️', 'Památky velkých měst', 'Nová vrstva: Pražský hrad, Karlův most, orloj, Špilberk a brněnský drak, ostravská radnice, plzeňská katedrála, olomoucký sloup i Samsonova kašna.', 'velkamesta'],
  ['🧑‍🏫', 'Scénář hodiny k lekci', 'U každé lekce ve Škole je nové tlačítko: scénář 45minutové hodiny k tisku – úvod, lekce na tabuli, otázky, pracovní list a závěr.', 'skola'],
  ['🏁', 'Otázka na tabuli: soutěž týmů', 'Třída se může rozdělit na 2 až 4 týmy – po odhalení odpovědi učitel klepne na týmy, které odpověděly správně, a na konci je vítěz.', 'otazkaNaTabuli'],
  ['🗓️', 'Tematický plán k tisku', 'Ve Škole je nové tlačítko: vyberete ročník a vytiskne se plán lekcí po týdnech s políčkem na odškrtnutí – pro učitele i rodiče.', 'skola'],
  ['🚀', 'Přistaň s raketou: nová tělesa', 'Raketa teď přistává i na Plutu (skoro plachtí), na Titanu s hustým vzduchem a na horké Venuši.', 'raketa'],
  ['🦁', 'Kdo koho jí?', 'Nová hra: seřaď potravní řetězec od rostliny po lovce – tráva, zebra, lev; kril, tučňák, tuleň leopardí…', 'potravniRetezce'],
  ['📏', 'Jak velké je zvíře a co jí?', 'Karta zvířete ukáže, co zvíře jí a jak je velké proti dítěti – žirafa je jako 5 dětí na sobě, keporkak jako 12 dětí vleže za sebou.', 'zvirata'],
  ['🌳', 'Stromy roku', 'Nová vrstva: 26 vítězů ankety Strom roku od roku 2000 – lípy, duby, hrušně, borovice i Chudobínská borovice, Evropský strom roku 2020.', 'stromy'],
  ['🏭', 'Co se vyrábí v Česku', 'Nová vrstva: auta Škoda a Tatra, žluté tužky z Budějovic, klavíry Petrof, traktory Zetor, boty ze Zlína, klobouky, varhany i LEGO z Kladna.', 'vyroba'],
  ['⚙️', 'Technické památky Česka', 'Nová vrstva: doly v Ostravě, Ještěd, Žižkovský vysílač, lanovky, Temelín, ruční papírna i Schwarzenberský plavební kanál.', 'technika'],
  ['👆', 'Souboj: náhled před útokem', 'V Dalších možnostech Souboje jde zapnout, aby se po klepnutí na území nejdřív ukázalo, komu patří a co získáš – a útok až po potvrzení.', 'souboj'],
  ['👨‍👩‍👧', 'Společný cíl rodiny', 'V okně Kvíz týdne je společný cíl: 50 správných odpovědí za týden na každé dítě – sčítají se všechny profily v zařízení.', 'kvizTydne'],
  ['👶', 'Rychlé kvízy podle věku', 'Když je v nastavení věk 5–7 let, mají rychlé kvízy jen tři možnosti – a v režimu pro předškoláky dvě.', 'nahodnyKviz'],
  ['🧸', 'Objevuj pro předškoláky', 'V režimu pro předškoláky ukáže Objevuj jen dlaždice pro nejmenší – zvířata, zvuky, omalovánky a hry. Tlačítkem dole se ukáže všechno.', 'objevuj'],
  ['🌍', 'Kvíz: odkud je to?', 'Kimono, jurta, tango, piňata – nový rychlý kvíz z oken Tance světa, Tradiční oblečení, Jak se bydlí a Narozeniny ve světě.', 'rychly_zvykySveta'],
  ['🌐', 'Glóbus k vystřižení', 'Vytiskni 12 dílků mapy světa na A4, vystřihni pás a nalep ho na míček – vlastní glóbus o průměru asi 8,5 cm.', 'tiskGlobusu'],
  ['🔢', 'Počítání do deseti', 'Jedna, dva, tři ve 12 jazycích – anglicky, německy, polsky, japonsky, čínsky i svahilsky. S výslovností a hlasem zařízení.', 'cislaSveta'],
  ['🏠', 'Jak se bydlí ve světě', 'Jurta v Mongolsku, iglú, domy na kůlech, hausbóty v Amsterdamu i česká roubenka – nové okno v Objevuj.', 'bydleniSveta'],
  ['💃', 'Tance a oblečení světa', 'Dvě nová okna: Tance světa (polka, tango, haka, flamenco…) a Tradiční oblečení (kimono, sárí, kilt, kroj…) – s přeletem na stát.', 'tanceSveta'],
  ['🌃', 'Česko v noci', 'Světla měst z družice: jak svítí Česko v noci a kde na světě žije nejvíc lidí – v Objevuj.', 'ceskoVNoci'],
  ['🎂', 'Narozeniny ve světě', 'Jak se slaví narozeniny jinde – piňata v Mexiku, nudle dlouhého života v Číně, namazaný nos v Kanadě. V den narozenin se nabídne samo.', 'narozeninySveta'],
  ['♨️', 'Lázně Česka', 'Nová vrstva: 20 lázní – Vřídlo v Karlových Varech, zpívající fontána, Vincentka, první radonové lázně v Jáchymově a slatina v Třeboni.', 'lazne'],
  ['📖', 'Slova z textu', 'Pod článkem z Wikipedie jsou těžší slova z textu – delta, oáza, průplav, monzun… Klepnutím se vysvětlí, i s příkladem na glóbu.', 'slovnicek'],
  ['🌳', 'Kdo žije v jaké krajině?', 'Karta přírodní krajiny ukáže, kdo v ní žije a co tam roste – lev na savaně, sob v tundře, kakaovník v pralese. K tomu nový rychlý kvíz.', 'rychly_krajinyZivot'],
  ['📺', 'Otázka na tabuli', 'Pro třídu: velká otázka s možnostmi A–D a odpočtem, odpověď se ukáže až potom. Na klávesnici stačí mezerník.', 'otazkaNaTabuli'],
  ['🎲', 'Losování státu pro referát', 'Vylosuj stát na referát – z celého světa nebo jen z jednoho světadílu, bez opakování. List referátu má nově i kontrolu „v referátu mám“ a hodnocení hvězdičkami.', 'losovaniReferat'],
  ['📅', 'Kvíz týdne', 'Každé pondělí nová sada otázek – celý týden stejná pro celou rodinu. Nejlepší výsledek každého dítěte se zapíše do tabulky týdne.', 'kvizTydne'],
  ['🎲', 'Souboj: náhodné události', 'V Souboji o mapu jde v Dalších možnostech zapnout náhodné události – občas padne štěstí (hvězda navíc), nebo bouře, kdy hráč jeden tah počká.', 'souboj'],
  ['👣', 'Výprava: Cesta prvních lidí', 'Jak lidé z Afriky obsadili celý svět: do Austrálie na vorech, do Ameriky po suchém mostě, k lovcům mamutů na Moravu a nakonec až na Nový Zéland.', 'vypravaPrvniLide'],
  ['🪁', 'Proč fouká vítr', 'Nové okno o pásech větrů: pasáty, západní větry (i u nás), polární větry, monzun a proč se bouře točí do kruhu – a tlačítko na živý vítr.', 'vetry'],
  ['🎒', 'Tipy na výlet od domova', 'Karta Můj domov (i Kde jsem) nabídne nejbližší muzea a vědecká centra pro děti a jeskyně nebo rozhledny – klepnutím se ukáže jejich karta.', 'mujDomov'],
  ['🛡️', 'Znaky měst a obcí', 'Karta města nebo obce ukáže její znak – u 200 největších obcí Česka, od Prahy a Brna po menší města – najdi svou.', 'hledani'],
  ['🥣', 'Odkud je moje snídaně?', 'Nová vrstva: kde roste nejvíc kakaa, kávy, banánů, čaje, pšenice, rýže, vanilky, avokád, pomerančů a oliv.', 'snidane'],
  ['🥨', 'Dobroty z Česka', 'Nová vrstva krajových specialit: olomoucké tvarůžky, pardubický perník, karlovarské oplatky, hořické trubičky, štramberské uši, valašský frgál, chodský koláč a další.', 'dobroty'],
  ['👶', 'Rodinný kvíz: výhoda pro mladší', 'U jména hráče jde zaškrtnout 👶 ×2 – mladší hráč dostane za správnou odpověď dvojnásobek bodů a může porazit i rodiče.', 'turnaj'],
  ['🎡', 'Kolo úkolů pro rodinu', 'Roztočte kolo a splňte zeměpisný úkol: kdo dřív najde Austrálii, vyjmenuj sousedy Česka, předveď australské zvíře…', 'koloUkolu'],
  ['🌅', 'Mapa: Kde už je zítra?', 'Nová tematická mapa ukáže, kde už začal zítřek a kde je ještě včera – a na Silvestra, kde už slaví Nový rok.', 'temaZitra'],
  ['🎄', 'Adventní kalendář na glóbu', 'Každý den do Vánoc jedno okénko: vánoční zvyk jedné země – od českého kapra přes islandské skřítky až po Betlém. Glóbus tam přiletí.', 'advent'],
  ['🛰️', 'Lekce: Jak vzniká mapa', 'Nová lekce ve Škole: od snímku z družice přes podrobnou mapu, značky a výšku krajiny až po měřítko – glóbus u každé zastávky přepne podklad.', 'skola'],
  ['✈️', 'Kvíz: kam letí letadlo?', 'Světové strany a vzdálenosti: letadlo letí z Prahy (nebo od tvého domova z deníku) na jihozápad 1 700 km – kam doletí?', 'rychly_letadlo'],
  ['💡', '12 nových vynálezů', 'Ve vrstvě Vynálezy přibyly kyvadlové hodiny, ponorka, balon, baterie, běhadlo, rentgen, Kaplanova turbína z Brna, polarografie, televize, LEGO, internet a mobilní telefon.', 'vynalezy'],
  ['📷', 'Kdo fotku vyfotil', 'U fotek z Wikimedia Commons (památky UNESCO, hrady, výpravy, fotokvíz) je teď drobně autor a licence – fotky jsou volné, ale autora je slušné uvést.', 'unesco'],
  ['🏛️', 'Památky UNESCO v kartě státu', 'Karta státu má rozbalovací seznam jeho památek UNESCO – klepnutím glóbus přiletí k památce a ukáže její kartu s fotkou.', 'unesco'],
  ['🏛️', 'Slavná stavba v kartě státu', 'Karta Francie, Itálie, Egypta nebo Číny ukáže i slavnou stavbu – klepnutím glóbus přiletí k Eiffelově věži, Koloseu nebo pyramidám.', 'slavneStavby'],
  ['🐙', 'Co žije v hlubinách moře', 'Ponoř se od hladiny až na dno Mariánského příkopu: tučňák přes 550 m, vorvaň v 2 250 m, Titanic v 3 800 m a rybky v 8 300 m.', 'hlubinyMore'],
  ['🌾', 'Co se kde v Česku pěstuje', 'Nová vrstva: obilí a řepa na Hané, Zahrada Čech, chmel u Žatce, kapři na Třeboňsku, velkopavlovické meruňky, znojemské okurky i koně z Kladrub.', 'zemedelstvi'],
  ['🛡️', 'Znaky krajů', 'Karta kraje má vedle názvu jeho znak (z Wikimedia Commons) – třeba na Cestě po krajích Česka.', 'vypravaKraje'],
  ['👋', 'Kvíz: jak se zdraví ve světě?', 'Bonjour, ¡Hola!, Merhaba nebo こんにちは – poznáš, ve kterém jazyce se takhle zdraví?', 'rychly_pozdravy'],
  ['🎨', 'Barevné skupiny v Objevuj', 'Každá skupina v Objevuj má svou barvu – vesmír fialovou, příroda zelenou, minulost oranžovou… Barevný proužek mají i dlaždice v Oblíbených.', 'objevuj'],
  ['◐', 'Vysoký kontrast i na mapě', 'Volba Vysoký kontrast teď zesílí i hranice států a krajů na glóbu a dá popiskům výraznější obrys.', 'nastaveni'],
  ['🏅', 'Diplom za 30 dní', 'V Pro rodiče jde vytisknout diplom za posledních 30 dní: kolik dní dítě objevovalo, minuty, otázky, úspěšnost, nové státy a lekce.', 'rodice'],
  ['✏️', 'Jméno a datum na pracovním listu', 'Pracovní listy k lekcím a výpravám mají vyplněné jméno z profilu dítěte (jen v tomhle zařízení) a dnešní datum.', 'skola'],
  ['🏛️', 'Mapy minulosti: jak se dřív jmenovala města', 'V Mapách minulosti jsou města se jménem z té doby: Vindobona (Vídeň), Cařihrad (Istanbul), Prešpurk (Bratislava), Nový Amsterdam (New York) nebo Gottwaldov (Zlín).', 'dejiny'],
  ['🔳', 'QR kód na pracovních listech', 'Pracovní list k lekci i k výpravě má v rohu QR kód – naskenuj ho telefonem nebo tabletem a lekce nebo výprava se rovnou otevře.', 'skola'],
  ['🚀', 'Jak velké jsou rakety', 'Ve vesmíru je porovnání raket: Starship, Saturn V, SLS, Falcon 9, raketoplán, Sojuz a Gagarinův Vostok – a pro srovnání Petřínská rozhledna a socha Svobody.', 'raketyVelikost'],
  ['🪐', 'Kvíz: poznáš planetu?', 'Rezavý Mars, pruhovaný Jupiter, ledový Uran – poznáš planetu, Měsíc nebo Slunce jen podle povrchu?', 'rychly_povrchy'],
  ['📖', 'Báje o souhvězdích', 'Ve vesmíru je osm řeckých příběhů ke hvězdám: Velká medvědice, Orion a Štír, Andromeda a Perseus, Lyra, Labuť, Blíženci, Lev a Plejády – i s tím, kdy je u nás uvidíš.', 'souhvezdiBaje'],
  ['🧭', 'Kvíz: polokoule a rovník', 'Lehký kvíz o souřadnicích: leží město na severní, nebo jižní polokouli? Na východní, nebo západní? A které je blíž rovníku?', 'rychly_polokoule'],
  ['🎨', 'Souboj i pro barvoslepé', 'Se zapnutými „Barvami pro barvoslepé“ (Nastavení) má v Souboji o mapu každé obsazené území i postavičku hráče – nejen barvu.', 'souboj'],
  ['🤴', 'Panovníci Česka', 'Nová vrstva: od Velké Moravy přes svatého Václava, Karla IV. a Marii Terezii po prvního prezidenta – u každého místo, které s ním souvisí.', 'panovnici'],
  ['✨', 'Objevuj: Začni třeba tady', 'Dokud si neoznačíš oblíbené dlaždice, nabízí Objevuj nahoře tři tipy, čím začít.', 'objevuj'],
  ['🌟', 'Souboj: co ses dozvěděl/a', 'Po Souboji o mapu je vidět, co ses ve hře dozvěděl/a – a co ti dřív nešlo a dnes už ano.', 'souboj'],
  ['📈', 'Souboj: graf území', 'Na konci Souboje o mapu je graf, kolik území kdo měl po každém kole – je vidět, kdy se hra otočila.', 'souboj'],
  ['🕰️', 'Kvíz: komu patřilo území?', 'Nový kvíz z Map minulosti: komu patřila většina území dnešního Česka, Francie nebo Egypta v roce 800, 1500 nebo 1914?', 'rychly_rise'],
  ['🦖', 'Kvíz: dinosauři', 'Nový rychlý kvíz: ve kterém období žil tyranosaurus, stegosaurus nebo plateosaurus – a ve kterém dnešním státě je našli?', 'rychly_dinosauri'],
  ['🗺️', 'Mapa Evropy k tisku jedním klepnutím', 'V Objevuj je „Mapa Evropy s názvy k tisku“ – glóbus přeletí nad Evropu a připraví tisk. V okně jde přepnout i na slepou mapu nebo pracovní list.', 'tiskEvropy'],
  ['⬇️', 'Přehled do tabulky', 'V Pro rodiče jde stáhnout přehled posledních 30 dní jako tabulku (CSV) – minuty, otázky, úspěšnost, nové státy a lekce den po dni.', null],
  ['🏳️', 'Vlajka u odpovědi v kvízu', 'Když v kvízu uhodneš stát nebo hlavní město, ukáže se u odpovědi i vlajka státu – líp se pamatuje.', 'kviz'],
  ['📜', 'Časová osa dějin Česka k tisku', 'V Objevuj je nová tiskovina: nejdůležitější události českých dějin od Sámovy říše po vstup do Evropské unie, barevně podle období.', 'tiskOsyCeska'],
  ['🪐', 'Plakát Sluneční soustava', 'V Objevuj je nový plakát k tisku: osm planet v pořadí od Slunce, kroužky podle velikosti a zajímavost o každé planetě.', 'tiskPlakatuSoustavy'],
  ['⛪', 'Sagrada Família je nejvyšší kostel', 'Ve vrstvě Slavné stavby: barcelonská Sagrada Família má od roku 2026 dostavěnou hlavní věž (172,5 m) – je to nejvyšší kostel na světě.', 'slavneStavby'],
  ['✈️', 'Cesta snů', 'V kartě státu je tlačítko „✈️ Do cesty snů“. Poskládej si cestu přes víc států – glóbus ji nakreslí a spočítá kilometry i dobu letu.', 'cestaSnu'],
  ['🦖', 'Dinosauří expedice', 'Nová hra jako Hledačka: najdi na glóbu, kde našli tyranosaura, velociraptora, spinosaura i prvního pojmenovaného dinosaura z Česka.', 'dinoExpedice'],
  ['📸', 'Ostřejší fotky', 'Fotky ve výpravách a v kartách se načítají ve větší velikosti – jsou ostré i na jemném displeji.', null],
  ['🦖', 'Pravěk s názvy období', 'V Pravěké Zemi je u každé doby i název období – konec prvohor, jura, křída…', 'pravek'],
  ['📜', 'Mapy minulosti: napiš rok', 'V Mapách minulosti jde napsat rok, třeba 1620 – glóbus ukáže nejbližší starší mapu, kterou máme.', 'dejiny'],
  ['☀️', 'Stroj času po hodinách', 'Ve Stroji času (den a noc) jsou tlačítka o hodinu a o den dřív nebo později – jde to přesněji než posuvníkem.', 'noc'],
  ['🕐', 'Lekce Den, noc a čas: stín', 'Lekce o dni a noci má zastávku o stínu – proč je v poledne nejkratší a ukazuje k severu – a úkol ven: Změř stín.', 'skola'],
  ['📏', 'Změř stín', 'Úkol ven: změř tyč a její stín a glóbus spočítá, jak vysoko je Slunce – a porovná to se skutečností pro tvůj domov.', 'zmerStin'],
  ['🌦️', 'Deník počasí', 'Podívej se z okna a zapiš, jaké je dnes počasí – obrázek, kolik je stupňů a jestli fouká. Deník ukáže, jaký byl celý týden.', 'pocasiDenik'],
  ['🏫', 'Známka i v rychlých kvízech', 'Když je ve Škole zapnuté známkování jako ve škole, ukáže se známka 1 až 5 i na konci rychlých kvízů.', 'skola'],
  ['🏙️', 'Velká města jsou větší tečky', 'Ve vrstvě měst je tečka tím větší, čím víc lidí ve městě žije – hned je vidět, kde jsou obří velkoměsta.', null],
  ['🏙️', 'Nové rekordy měst', 'V mapě rekordů je největší velkoměsto podle OSN (Džakarta, skoro 42 milionů lidí), nejvýš položené sídlo vlády La Paz a nejsevernější a nejjižnější hlavní město.', 'kvizRekordy'],
  ['🎲', 'Kostka se světadíly k vystřižení', 'V Objevuj je nová vystřihovánka: kostka se šesti světadíly. Hoď a vyjmenuj stát, město nebo zvíře ze světadílu, který padl.', 'tiskKostky'],
  ['🔊', 'Přečíst jen kousek karty', 'V kartě státu má vlastní 🔊 i odstavec o vlajce a srovnání s Českem – přečte se jen ten kousek.', null],
  ['🔍', 'Souboj: moje území', 'V Souboji o mapu je při tahu tlačítko „🔍 Moje území“ – přiblíží všechna tvoje území – a „🗺️ Celá mapa“ pro pohled na celou hru.', 'souboj'],
  ['⏳', 'Víc událostí z dějin', 'Kvíz Co bylo dřív? a Časová osa mají deset nových událostí – od založení Říma přes telefon, první auto a Sputnik až po let Artemis II kolem Měsíce.', 'rychly_drive'],
  ['📅', 'Nová hra: Seřaď události', 'Seřaď čtyři události od nejstarší po nejnovější – pyramidy, Karlův most, Kolumbus, Titanic nebo let na Měsíc. Stačí na ně postupně klepnout.', 'seradUdalosti'],
  ['🌔', 'Měsíc dnes', 'V Objevuj → Vesmír otevři Dnes večer na obloze – uvidíš dnešní fázi Měsíce, planety i přelety ISS.', 'vecer'],
  ['🌕', 'Vesmír v roce 2026', 'Ve vesmírných rekordech a dějinách letů je Artemis II – lidé nejdál od Země – a sonda BepiColombo u Merkuru. Saturn má už skoro 300 známých měsíců.', 'vesmirneRekordy'],
  ['🌡️', 'Rekordy počasí Česka', 'V mapě rekordů je nový teplotní rekord – 41,9 °C v Doksanech (28. června 2026) – a k tomu nejsušší a nejdeštivější místo Česka a největrnější hora Milešovka.', 'kvizRekordy'],
  ['🌌', 'Polární záře teď', 'Nová živá vrstva: kde je právě teď šance vidět polární záři – předpověď amerického úřadu NOAA, obnovuje se každých 15 minut.', 'zare'],
  ['⚔️', 'Souboj o Česko pro nejmenší', 'V Souboji o mapu na mapě Česka je předvolba „🧒 Pro malé“ – jen krajská města a hledání krajů na mapě.', 'souboj'],
  ['🔬', 'Muzea a vědecká centra pro děti', 'Nová vrstva s 20 tipy na výlet: Techmania, VIDA!, iQLANDIA, Národní technické muzeum, letadla v Kbelích, Království železnic, mamut v Anthroposu…', 'muzeaDeti'],
  ['🏯', 'Výprava Marco Polo do Číny', 'Nová objevná cesta: s Markem Polem z Benátek přes Pamír a poušť ke dvoru chána Kublaje do Pekingu a po moři zpátky – i s trasou na glóbu.', 'vypravy'],
  ['📚', 'Mapa učiva podle RVP', 'Ve Škole je pod lekcemi „Mapa učiva“ – lekce seřazené podle okruhů vlastivědy (1.–5. třída) a zeměpisu (6.–9. třída), jak je mají školy v RVP.', 'skola'],
  ['🚢', 'Lekce Doprava a průmysl', 'Nová lekce ve Škole pro starší: kontejnerové lodě, Suezský průplav, Transsibiřská magistrála, rychlovlaky, největší letiště a elektrárna světa a průmysl v Česku.', 'skola'],
  ['🏫', 'Známka na konci lekce', 'Ve Škole jde pod seznamem lekcí zapnout známkování – na konci lekce pak přijde známka 1 až 5 jako ve škole.', 'skola'],
  ['🖍️', 'Omalovánka vlajek: česká vlajka, kříže a kruhy', 'V Omalovánce vlajek vybarvíš i českou vlajku s klínem, severské kříže (Dánsko, Švédsko, Norsko, Island…) a vlajky s kruhem (Japonsko, Bangladéš, Laos, Palau).', 'omalovanka'],
  ['🖍️', 'Omalovánka státu', 'V kartě státu je nové tlačítko 🖍️ Omalovánka – vytiskne velký obrys státu s tečkou hlavního města a prázdnou vlajku k vybarvení.', null],
  ['🧒', 'Den dětí ve světě: 30 zemí', 'Jak vypadá den dětí v Kanadě, Ghaně, Nepálu nebo na Novém Zélandu? Teď je jich třicet a jde vybrat světadíl.', 'detiSveta'],
  ['🏛️', 'Zvláštní hlavní města', 'Karta státu vysvětlí, proč má Nizozemsko vládu v Haagu, Jihoafrická republika tři hlavní města a proč hlavní město Austrálie není Sydney.', null],
  ['🔌', 'Kvíz: poznáš zásuvku?', 'Na obrázku je zásuvka – ve které zemi ji mají? A je stejná jako u nás doma? Po odpovědi se dozvíš, kdy na cestu potřebuješ redukci.', 'rychly_zasuvky'],
  ['🔌', 'Obrázek zásuvky v kartě', 'Karta státu ukáže, jak tamní zásuvka vypadá – britská má tři hranaté dírky, americká dvě štěrbiny, švýcarská tři kulaté.', null],
  ['🔎', 'Hledačka má 13 nových úkolů', 'Najdi bez názvů na mapě Prahu a Brno, pyramidy, Velkou čínskou zeď, jezero s příšerou Nessie, Niagarské vodopády nebo ostrovy obřích želv – teplo, nebo zima?', 'hledacka'],
  ['🌡️', 'Grafy podnebí v lekci', 'V lekci Podnebné pásy a počasí jsou podnebné diagramy – jak je v Singapuru, v Káhiře a v Praze teplo a kolik tam naprší v každém měsíci.', 'skola'],
  ['📋', 'Víc vlastních otázek najednou', 'Rodiče a učitelé můžou do vlastních otázek vložit celý seznam – jeden řádek na otázku, třeba zkopírovaný z tabulky.', null],
  ['🗒️', 'Kratší čtení karty', 'V Nastavení jde zapnout „Z karty číst jen to hlavní“ – 🔊 u karty pak přečte jen pár nejdůležitějších údajů a začátek textu.', 'nastaveni'],
  ['🔍', 'Hledání najde i jeskyně, stavby a rozhledny', 'Napiš do hledání třeba „Loch Ness“, „Son Doong“ nebo „Petřínská rozhledna“ – glóbus zapne správnou vrstvu a ukáže kartu.', 'hledani'],
  ['🪁', 'Hry dětí ve světě', '27 tradičních her z celého světa s krátkými pravidly – japonská obdoba Cukr, káva, limonáda, indické kabaddi, mexická piňata nebo finské Mölkky. Zkus je taky!', 'hrySveta'],
  ['🦊', 'Větší postavičky pro malé', 'V režimu pro předškoláky jsou postavičky cestovatele velké a po výběru glóbus řekne, kdo je tvůj cestovatel – liška, panda nebo raketa.', 'avatar'],
  ['🧘', 'Přestávka s nápady', 'Když rodiče nastaví přestávku, glóbus nabídne 16 nápadů na pohyb – skoč jako klokan, choď jako tučňák, ukaž, kde je sever – a ukáže, jak dlouho už hraješ.', null],
  ['📏', 'Lekce: Měřítko mapy', 'Ve Škole je lekce o měřítku – při ní se zapne pravítko a sám/sama změříš, jak daleko je z Prahy do Brna.', 'skola'],
  ['🦜', 'Kuba radí, co ještě neznáš', 'Papoušek Kuba teď doporučí věci, které jsi ještě nezkusil/a – a tlačítkem ▶ Zkusit je rovnou spustíš.', 'kuba'],
  ['🧩', 'Hádanka dne podle věku', 'Hádanka dne má tři obtížnosti: pro malé (Co svítí ve dne na obloze?), střední a těžší (Která řeka teče dvakrát přes rovník?).', 'hadanka'],
  ['🎤', 'Město, jméno, zvíře hlasem', 'Ve hře Město, jméno, zvíře má každé políčko mikrofon – odpověď stačí říct a sama se napíše.', 'mjz'],
  ['🦕', 'Lekce: Pravěk a dinosauři', 'Ve Škole je nová lekce: glóbus se při ní vrátí do pravěku – od Pangey přes obří dinosaury a moře nad Českem až ke konci dinosaurů.', 'skola'],
  ['🎤', 'V Souboji jde odpovídat hlasem', 'U otázek s možnostmi v Souboji o mapu je tlačítko „🎤 Řeknu to“ – odpověď stačí říct nahlas.', null],
  ['🏛️', 'Slavné stavby světa', 'Nová vrstva: 27 slavných staveb od pyramid po Tančící dům – u každé, kdy ji postavili a proč je slavná.', 'slavneStavby'],
  ['🌙', 'Všech šest přistání na Měsíci', 'Na Měsíci jsou teď všechna místa, kde přistáli lidé – Apollo 11, 12, 14, 15, 16 a 17. Na místě Apolla 14 se hrál golf!', 'mesic'],
  ['🦊', 'Zvířata Česka', 'Nová vrstva: rys na Šumavě, vlci, kteří se vrátili, bobři, lososi z moře, zubři u Milovic i nejbarevnější pták vlha – a kde je můžeš potkat.', 'zvirataCesko'],
  ['🍦', 'Odměna s obrázkem', 'Rodiče můžou k odměně za odznaky vybrat obrázek (zmrzlina, kolo, kino…) a v pasu je vidět ukazatel, kolik odznaků ještě chybí.', null],
  ['🎲', 'Přehled všech her', 'V Hraj → Hry jsou všechny hry rozdělené podle témat – výběr Téma ukáže jen jednu skupinu.', null],
  ['🧸', 'Texty pro malé', 'V režimu pro předškoláky má karta 53 známých států krátký text, kterému malé dítě rozumí – místo dlouhé Wikipedie.', null],
  ['🏞️', 'Přehrady a rybníky Česka', 'Nová vrstva: Lipno, Orlík, Dalešice s nejvyšší hrází, Želivka s pitnou vodou pro Prahu i Máchovo jezero. A ve vrstvě mostů tunel Blanka, Nuselský most a Sky Bridge 721.', 'prehradyCesko'],
  ['💬', 'Titulky při čtení otázek', 'Když hlas čte otázku v rychlém kvízu, v Souboji nebo v Kvízu „Kde to je?“, zvýrazňuje právě čtené slovo – dá se číst s ním.', null],
  ['🔊', 'Čtení pokračuje, kde jsi přestal', 'Když zastavíš předčítání delšího textu, další klepnutí na 🔊 pokračuje větou, u které jsi přestal.', null],
  ['📏', 'Lekce: Jak velké jsou státy doopravdy', 'Ve Škole je nová lekce: obrys Grónska ve skutečné velikosti přesuneš do Afriky, Rusko přes Jižní Ameriku a Česko do Grónska.', 'skola'],
  ['💧', 'Jezera světa', 'Vrstva jezer má 32 jezer: růžové jezero v Senegalu, jezero pod ledem Antarktidy, Loch Ness i Černé jezero na Šumavě – a u každého, jestli je slané, nebo sladké.', 'jezera'],
  ['🌊', 'Moře a oceány', 'Nová vrstva: oceány a moře s rozlohou, největší hloubkou a zajímavostí – i moře bez pobřeží.', 'moreOceany'],
  ['✍️', 'Diktát', 'Hlas přečte stát, město nebo řeku, ty to napíšeš a glóbus ukáže, kde je chyba. Písmena s háčky jsou i na obrazovce.', 'diktat'],
  ['🏝️', 'Největší ostrovy světa', 'Nová vrstva: 27 největších ostrovů od Grónska po Sicílii – s pořadím, rozlohou a zajímavostí.', 'velkeOstrovy'],
  ['🦇', 'Jeskyně, kaňony a ledovce', 'Tři nové vrstvy na glóbu: jeskyně se svítícími červíky a obřími krystaly, nejhlubší kaňony světa a ledovce od Grónska po Himálaj.', 'jeskyne'],
  ['🗣️', 'Hlas umí cizí názvy', 'Předčítání vyslovuje cizí města, hory, řeky a slavné lidi tak, jak se říkají: Bordeaux jako „bordó“, New York jako „ňújork“, Chile jako „čile“.', null],
  ['📌', 'Co je tady?', 'Podrž prst kdekoli na glóbu (na počítači pravé tlačítko) a ukáže se, co tam je – stát, kraj, nejbližší obec, výška a Slunce.', null],
  ['🎯', 'Kvíz z výpravy', 'Po výpravě přes víc států se nabídne kvíz: ve kterém státě byla která zastávka? A na výpravě funguje hlasem „pokračuj“ a „zpátky“.', 'vypravy'],
  ['🧽', 'Guma v kreslení', 'V kreslení po glóbu je guma – přejeď prstem přes čáru nebo razítko a zmizí.', 'kreslit'],
  ['📏', 'Pravítko pro čtení', 'V Nastavení → Přístupnost je pravítko pro čtení: světlý pruh jde za prstem a pomáhá udržet řádek.', null],
  ['🔌', 'Zásuvka a výška v kartách', 'Karta státu řekne, jakou má zásuvku (a jestli je potřeba redukce). Karty měst a obcí ukážou nadmořskou výšku a Kde jsem? graf délky dne.', 'kdeJsem'],
  ['🏴‍☠️', 'Mapa pokladu', 'Nový list na tisk: síť se souřadnicemi a kompasem – nakresli pokoj nebo zahradu, schovej poklad a napiš nápovědy.', 'tiskMapyPokladu'],
  ['🏳️', 'Najdi vlajku – pro nečtenáře', 'Nový kvíz bez čtení: hlas řekne název státu a klepne se na jednu ze čtyř vlajek.', 'rychly_najdiVlajku'],
  ['⏳', 'Kvíz: co bylo dřív?', 'Nový kvíz z dějin: co se stalo dřív – Karlův most, nebo Kolumbus? Po odpovědi se dozvíš oba roky.', 'rychly_drive'],
  ['🏒', 'Mapa slavných sportů', 'Nová tematická mapa: ve kterém sportu je který stát slavný – hokej, fotbal, kriket, basketbal nebo běh.', 'temaSport'],
  ['⏰', 'Mapa: kde se mění čas', 'Nová tematická mapa ukáže, kde se posouvají hodiny na letní čas – v Evropě ano, kolem rovníku a v Rusku ne.', 'temaLetniCas'],
  ['🏡', 'Kvíz: obce kolem domova', 'Nový kvíz o tvém okolí: která obec je nejblíž tvému domovu a kterým směrem leží obce kolem. Domov se označí v deníku („🏠 Tady bydlím“).', 'rychly_okoli'],
  ['🧭', 'Výprava: Livingstone napříč Afrikou', 'Nová výprava za cestovatelem Davidem Livingstonem – od Kapského Města přes Viktoriiny vodopády až k setkání se Stanleym u jezera Tanganika.', 'vypravy'],
  ['📋', 'Seznam států', 'Nová dlaždice Seznam států: všechny státy pod sebou, podle světadílů, abecedy, velikosti nebo počtu lidí. Klepnutím se ukáže karta.', 'seznamStatu'],
  ['🎨', 'Album vlajek podle barev', 'V albu vlajek jde vybrat barvu – třeba 🟢 zelená ukáže jen vlajky se zelenou a řekne, kolik jich už máš.', 'albumVlajek'],
  ['🎵', 'Kdo složil hymnu', 'U hymny v kartě státu je teď její jméno a autoři – třeba Kde domov můj: hudba František Škroup, slova Josef Kajetán Tyl.', null],
  ['⛰️', 'Pohoří Česka k popisu', 'Další pracovní list: slepá mapa s dvanácti očíslovanými pohořími – Krkonoše, Šumava, Beskydy… Nápověda je pod mapou.', 'tiskPohori'],
  ['🌊', 'Řeky Česka k popisu', 'Nový pracovní list: slepá mapa Česka s dvanácti očíslovanými řekami – Labe, Vltava, Morava… Napiš jejich jména, nápověda je pod mapou.', 'tiskRek'],
  ['📤', 'Výsledek kvízu jako obrázek', 'Na konci rychlého kvízu je 📤 Poslat výsledek jako obrázek – s hvězdami a body, bez jména. Třeba pro babičku.', 'rychly_sport'],
  ['🥾', 'Zeměpisná procházka', 'Nový list na tisk s deseti úkoly na vycházku: najdi sever podle Slunce, změř krokem 100 metrů, zjisti, kudy teče voda, a nakresli mapku cesty.', 'tiskProchazky'],
  ['📅', 'Svátky do kalendáře', 'V Kalendáři svátků je tlačítko 📅 Přidat svátky do kalendáře – svátky ze světa na celý rok se přidají do kalendáře v počítači nebo telefonu.', 'kalendar'],
  ['📸', 'Obrázek mých států', 'V pasu je tlačítko 📸 Obrázek mých států – uloží mapu světa, kde jsou zeleně všechny státy z pasu. Můžeš ji poslat babičce nebo vytisknout.', 'pas'],
  ['✂️', 'Domino vlajek', 'Nová dlaždice Domino vlajek k vystřižení: vytiskni 14 kostek a přikládej ke jménu státu jeho vlajku, až vznikne kruh.', 'tiskDomina'],
  ['✂️', 'Kartičky k vystřižení', 'V kartičkách na opakování je tlačítko 🖨️ Kartičky k vystřižení – vytiskne 12 kartiček (otázka a odpověď), které se přeloží napůl. Hlavně ty, které ještě neumíš.', 'karticky'],
  ['🎤', 'Na kvízy můžeš odpovídat hlasem', 'V rychlých kvízech je tlačítko 🎤 Řeknu to – stačí říct odpověď nahlas, třeba „Francie“ nebo „panda“.', 'rychly_sport'],
  ['🏅', 'Nové odznaky za kvízy', 'Osm nových odznaků do pasu za 3 hvězdy v rychlých kvízech: Sportovec, Strážce symbolů, Písař, Říční kapitán, Objevitel, Bankéř, Vlajkový detektiv a Znalec českých měst.', 'pas'],
  ['🛂', 'Razítka z výprav', 'Každá zastávka výpravy v novém státě dá razítko do cestovního pasu – třeba Řím na výpravě Po stopách Karla IV.', 'vypravy'],
  ['⚽', 'Mapa mistrů světa ve fotbale', 'Nová tematická mapa obarví státy podle toho, kolikrát vyhrály mistrovství světa ve fotbale – a modře ukáže, kdo ho pořádal. Naposledy v roce 2026 vyhrálo Španělsko.', 'temaFotbal'],
  ['🏡', 'Můj domov', 'Nová dlaždice Můj domov: kraj, nadmořská výška, kolik je to k moři, do Prahy a na Sněžku, nejbližší hrady a zoo. Stačí v deníku označit „🏠 Tady bydlím“.', 'mujDomov'],
  ['🏅', 'Sportovní kvíz a symboly států', 'Dva nové kvízy: odkud je Usain Bolt a kdo vyhrál mistrovství světa 2026 – a ke kterému státu patří klokan, panda nebo galský kohout.', 'rychly_sport'],
  ['📸', 'Kresba jako obrázek', 'Při kreslení po glóbu je tlačítko 📸 Uložit obrázek – kresba i s mapou se uloží jako obrázek se zlatým rámečkem a datem.', 'kreslit'],
  ['📍', 'Co je kolem mě', 'Kde jsem? teď v Česku ukáže i tři nejbližší hrady a zámky a nejbližší zoo – klepnutím se ukáže jejich karta. Tipy na výlet!', 'kdeJsem'],
  ['📏', 'Měřítko v čase', 'Pod měřítkem mapy vlevo dole je teď i to, jak dlouho by ta vzdálenost trvala autem (nebo pěšky či letadlem).', 'napoveda'],
  ['🐼', 'Symboly států', 'Karta státu ukáže jeho symbol – dvouocasý lev v Česku, panda v Číně, klokan v Austrálii, kivi na Novém Zélandu nebo tulipán v Nizozemsku.', 'napoveda'],
  ['🏅', 'Ve sportu', 'Karta státu ukáže, v jakém sportu stát vyniká – Česko a Kanada v hokeji, Brazílie ve fotbale, Indie v kriketu, Jamajka ve sprintu…', 'napoveda'],
  ['💡', 'Věděl jsi?', 'Karta státu u 45 států prozradí zajímavost – třeba proč byl Island dlouho bez komárů nebo že se Eiffelova věž v létě prodlouží.', 'napoveda'],
  ['🛂', 'Pas na papír', 'Cestovatelský pas jde vytisknout jako knížku A5 – obálka, razítka navštívených států s vlajkami po světadílech a odznaky.', 'pas'],
  ['💌', 'Hezčí pohlednice', 'Pohlednice z karty státu má motivy (hory, moře, zvířata, město, vesmír), řádek na podpis a na zadní straně místo na adresu a známku – jako opravdová.', 'napoveda'],
  ['🗂️', 'Nové kartičky', 'Kromě hlavních měst a vlajek jsou kartičky i na nejvyšší hory a měny států – co umíš, přijde zase za pár dní.', 'kartickyHory'],
  ['🛂', 'Razítko BUCH!', 'Když navštívíš nový stát, otiskne se přes glóbus razítko s vlajkou – jako na opravdové hranici. V klidném režimu se neukazuje.', 'pas'],
  ['🗺️', 'Mapa písem', 'Nová tematická mapa Písma světa obarví státy podle písma – latinka, azbuka, arabské písmo, čínské znaky a další.', 'temaPisma'],
  ['📝', 'Písma světa', 'Karta státu ukáže, jakým písmem se tam píše – azbukou, arabským písmem, čínskými znaky nebo hangulem – s ukázkou slova „ahoj“. A je k tomu kvíz Poznáš písmo?', 'rychly_pisma'],
  ['⭐', 'Slavné osobnosti v kartách', 'Karta státu u 35 států ukáže slavnou osobnost – třeba Mozarta v Rakousku, Andersena v Dánsku nebo Pelého v Brazílii.', 'napoveda'],
  ['🌊', 'Kvíz: kudy teče řeka?', 'Kterým z těchto států protéká Dunaj, Rýn, Nil, Amazonka nebo Mekong? Po odpovědi se dozvíš všechny státy na řece.', 'rychly_rekyStaty'],
  ['🤔', 'Pravda, nebo lež? Zajímavosti', 'Je Velká čínská zeď vidět z Měsíce? Je největší poušť Sahara? Má velbloud ve hrbu vodu? Nový kvíz s 30 tvrzeními a vysvětlením.', 'rychly_zajimavosti'],
  ['🧭', 'Kvíz: objevitelé', 'Kolumbus, Vasco da Gama, Magalhães, Cook, Amundsen, Gagarin, Armstrong – a čeští cestovatelé Emil Holub, Hanzelka a Zikmund. Kdo co dokázal?', 'rychly_objevitele'],
  ['🏜️', 'Kvíz: pouště a pralesy', 'Kde leží Sahara, Gobi, Atacama nebo Namib – a kde rostou největší deštné pralesy? Nový rychlý kvíz se zajímavostí ke každé otázce.', 'rychly_pouste'],
  ['❓', 'Kvíz: Proč?', 'Proč se střídá den a noc, proč je moře slané, proč sopky chrlí lávu a proč je v Austrálii o Vánocích léto? Ke každé otázce je vysvětlení.', 'rychly_proc'],
  ['➗', 'Počítání se zeměpisem', 'Slovní úlohy z glóbu: kolikrát víc lidí žije v Německu než v Česku, kolikrát je Francie větší, co znamená měřítko mapy a za jak dlouho dojede auto.', 'rychly_matika'],
  ['📖', 'Čtení s porozuměním', 'Krátký text o státě a tři otázky k němu – odpověď je vždycky v textu. Text jde nechat přečíst nahlas.', 'rychly_cteni'],
  ['🧑‍🤝‍🧑', 'Kvíz: obyvatelé států', 'Jak se jmenuje obyvatel Francie, jak se řekne ženě z Řecka a odkud je Japonec? Nový rychlý kvíz – a připomene, že jména obyvatel se píšou s velkým písmenem.', 'rychly_obyvatele'],
  ['♻️', 'Lekce: Ochrana přírody', 'Ohrožená zvířata, mizející pralesy, plasty v moři, národní parky Česka – a co můžeš udělat ty (třeba jak třídit odpad).', 'skola'],
  ['🚂', 'Lekce: Cestování dřív a dnes', 'Pěšky, na koni, plachetnicí, vlakem, autem, letadlem a raketou – jak dlouho trvaly cesty dřív a dnes.', 'skola'],
  ['🚧', 'Lekce: Hranice a státy', 'Proč existují hranice, proč některé vedou po horách a jiné rovně jako podle pravítka, nejdelší hranice světa a stát uprostřed města.', 'skola'],
  ['🗺️', 'Lekce: Proč jsou mapy zkreslené', 'Na ploché mapě je Grónsko skoro jako Afrika – ve skutečnosti je Afrika 14× větší. Nová lekce přepíná mezi plochou mapou a glóbem.', 'skola'],
  ['⛰️', 'Lekce: Nadmořská výška a vrstevnice', 'Co je nadmořská výška, nížina a vrchovina, jak se kreslí vrstevnice a co znamenají barvy na mapě – s Krkonošemi ve 3D.', 'skola'],
  ['🌴', 'Lekce: Rostliny a podnebné pásy', 'Od deštného pralesa přes savanu, poušť a Středomoří až po tajgu a tundru – co kde roste a proč. Nová lekce ve Škole.', 'skola'],
  ['🤝', 'Lekce: Sousedé Česka', 'Nová lekce ve Škole: Německo, Polsko, Slovensko a Rakousko – hlavní města, jazyky, pozdravy a jídla. Na konci je kvíz a osvědčení.', 'skola'],
  ['⏳', 'Kolik dní zbývá?', 'Nový odpočet v Objevuj: kolik dní zbývá do Mikuláše, Vánoc, Velikonoc, Dne dětí, prázdnin – a do tvých narozenin, když je máš zadané.', 'odpocet'],
  ['🎂', 'Nejmladší státy', 'Karta státu ukáže, od kdy je stát samostatný – nejmladší je Jižní Súdán (2011), Česko je od roku 1993. A je k tomu nový kvíz.', 'rychly_mladeStaty'],
  ['🎎', 'Kvíz: české tradice', 'Kdy se pálí čarodějnice, co je kraslice, kdo přijíždí na bílém koni a kolik svíček má adventní věnec? Nový kvíz v Hraj → Kvízy → Česko.', 'rychly_tradice'],
  ['📜', 'Pověsti hradů', 'Karty hradů teď vyprávějí pověsti a zajímavosti: Zvíkovský rarášek, Bílá paní na Rožmberku, věže Panna a Baba na Troskách, zubr z Pernštejna…', 'hrady'],
  ['🛣️', 'Kvíz: kam vede dálnice?', 'Nový rychlý kvíz pro cestovatele: kam vede D1, D5 nebo D8? A která dálnice jede do Hradce Králové?', 'rychly_dalnice'],
  ['🏔️', 'Výpravy po Česku', 'Sedm nových výprav: Krkonoše a Šumava ve 3D, České Švýcarsko, Jižní Morava, Beskydy a Valašsko, Praha za jeden den a Českem po stopách pravěku (trilobiti, jediný český dinosaurus, lovci mamutů).', 'vypravy'],
  ['▶', 'Vysvětlení v klidu', 'V rychlých kvízech s vysvětlením (třeba Slavní Češi nebo Co znamená jméno státu) už další otázka nepřeskočí sama – vysvětlení si v klidu přečteš nebo pustíš 🔊 a pak klepneš na „Další ▶“.', 'napoveda'],
  ['🥨', 'Kvíz: čím je známé české město?', 'Pardubice a perník, Znojmo a okurky, Zlín a boty… Nový kvíz v Hraj → Kvízy → Česko se ptá, čím jsou česká města slavná.', 'rychly_ceskaMista'],
  ['💱', 'Kolik to je v korunách?', 'Karta státu u měny ukáže přibližný kurz – třeba 1 euro ≈ 24 Kč nebo kolik korun je 100 japonských jenů (podle kurzu ČNB).', 'napoveda'],
  ['🎓', 'Osvědčení za lekci', 'Na konci každé lekce ve Škole je tlačítko 🎓 Osvědčení – vytiskne diplom s názvem lekce, hvězdičkami a dnešním datem.', 'skola'],
  ['🦁', 'Razítka v kreslení', 'Při kreslení po glóbu jsou nově i razítka – lev, slon, tučňák, hrad, srdce, letadlo… Vyber razítko a klepni na glóbus. Třeba ke státu, kde to zvíře žije.', 'kreslit'],
  ['🎯', 'Bingo vlajek na papír', 'V Bingu vlajek rozbal 🖨️ Karty pro třídu, vyber počet karet (6 až 30) a klepni na 🖨️ Vytisknout – vytiskne různé karty a list pro vyvolávače. Hodí se do školy i na rodinnou oslavu.', 'bingo'],
  ['🖨️', 'Pracovní list k výpravě', 'Na konci každé výpravy je tlačítko 🖨️ Pracovní list – vytiskne zastávky výpravy s řádky na to, co ses dozvěděl/a, a rámeček na obrázek.', 'vypravy'],
  ['🎯', 'Denní cíl: 10 otázek', 'Po deseti zodpovězených otázkách za den ti Glóbus oznámí, že máš dnešní cíl splněný. Graf otázek za celý týden je v nastavení kvízu.', 'kviz'],
  ['🖨️', 'Deník na papír', 'V pasu u Mého deníku cestovatele je nové tlačítko 🖨️ Vytisknout deník – všechna místa, kde jsi byl/a nebo se tam chceš podívat, i s poznámkami.', 'pas'],
  ['▾', 'Karta se dá schovat', 'Tlačítko ▼ nahoře v kartě ji schová jen na nadpis – uvidíš celou mapu. Klepnutím na nadpis nebo ▲ se karta zase ukáže. A když dlouhou kartou listuješ, nahoře zůstane název státu s vlajkou.', 'napoveda'],
  ['🎤', 'Nové hlasové povely', 'Klepni na 🎤 a řekni „Přečti to“ – glóbus přečte otevřenou kartu. „Zpět“ vrátí předchozí kartu. A při poslechu glóbus napoví, co dalšího jde říct.', 'napoveda'],
  ['🔤', 'Co znamená jméno státu', 'Island je „ledová země“, Argentina „stříbrná“ a Kamerun má jméno po krevetách. Karta státu teď ukáže, co jméno znamená – a je k tomu nový kvíz.', 'rychly_vyznam'],
  ['🇺🇳', 'OSN, EU a NATO ve Slovníčku', 'Co znamenají zkratky OSN, EU, NATO, UNESCO nebo Schengen? Slovníček je teď vysvětluje jednoduše a ukáže na glóbu, kde mají sídlo.', 'slovnicek'],
  ['🏷️', 'Jak se dřív jmenovaly?', 'Srí Lanka byla Cejlon, Thajsko Siam a Írán Persie. Nový kvíz se ptá na stará jména států a karta státu ukáže „Dřívější jméno“.', 'rychly_jmena'],
  ['🎓', 'Kvíz: slavní Češi', 'Nový rychlý kvíz: kde se narodil Bedřich Smetana nebo Věra Čáslavská? A o kom je řeč – kdo vymyslel Krtečka nebo vynalezl kontaktní čočky?', 'rychly_slavniCesi'],
  ['⭕', 'Kroužky malých států', 'Vatikán, Monako nebo ostrovní státy v oceánu jsou na glóbu maličké. Teď mají zlatý kroužek – uvidíš je a trefíš je prstem.', 'napoveda'],
  ['🔠', 'Větší popisky na mapě', 'Posuvník Velikost písma v Nastavení teď zvětší i názvy států, měst, řek a hor přímo na mapě – když jsou popisky moc malé.', 'napoveda'],
  ['😄', 'Vtipy z minulých dní', 'Vtip dne má tlačítko 🔊 Přečíst vtip a pod ním vtipy z minulého týdne. Zimní sníh při spuštění se teď vypíná spolu se sezónní výzdobou v Nastavení.', 'vtipDne'],
  ['🪨', 'Skalní města na výlet', 'Ve vrstvě Jeskyně a rozhledny Česka přibyla skalní města: Adršpach, Prachovské skály, Hruboskalsko, Tiské stěny, Broumovské stěny, Drábské světničky a Pravčická brána.', 'vylety'],
  ['🦁', 'ZOO v Česku', 'Nová vrstva ukazuje 19 zoologických zahrad v Česku – od Prahy a safari ve Dvoře Králové po nejstarší zoo v Liberci. Karta má odkaz na web zoo a cestu na výlet.', 'zoo'],
  ['⛵', 'Výprava po Labi', 'Nová výprava Po Labi od pramene k moři: z Labské louky v Krkonoších přes Hradec Králové, Mělník (kde Vltava přináší víc vody než Labe!), Hřensko a Drážďany až do Hamburku a Severního moře.', 'vypravaLabe'],
  ['🌋', 'Síla zemětřesení po dětsku', 'Karta zemětřesení řekne, co daná síla znamená – jestli ho skoro nikdo necítí, nebo cinkají sklenice a praskají zdi. A malé státy se v kartě porovnají s Prahou: Vatikán je asi 1 100× menší!', 'zemetreseni'],
  ['⭐', 'Oblíbené v Objevuj', 'Každá dlaždice v Objevuj má v rohu hvězdičku. Klepni na ni a dlaždice se objeví nahoře v sekci „Moje oblíbené“ – ať máš nejmilejší hry a kvízy hned po ruce.', 'objevuj'],
  ['🇨🇿', 'Kde najdeš Česko', 'Vrstvy o Česku (kraje, úmoří, hrady, rozhledny, slavní Češi…) jsou v Objevuj → Vrstvy mapy → Česko, výpravy po krajích, s Karlem IV. nebo za vynálezci v Hraj → Výpravy a kvízy o Česku (kraje, hory, řeky, sousedé, značky aut) v Hraj → Kvízy → Česko.', 'objevuj'],
  ['📖', 'Kvíz: odkud je pohádka?', 'Nový rychlý kvíz: ze kterého státu je Pinocchio, Malá mořská víla, Mauglí, Pipi Dlouhá punčocha, Mumínci nebo Krteček? Po odpovědi se dozvíš, kdo pohádku napsal.', 'rychly_pohadky'],
  ['❓', 'Tajné odznaky', 'V pasu jsou tři tajné odznaky – nikdo neví, jak se získávají. Zkus na glóbu objevovat různé věci… Jeden třeba dostaneš, když budeš zdvořilý/á.', 'pas'],
  ['🏘️', 'Lekce: Města a vesnice', 'Nová lekce ve Škole: proč města vznikla u řek, co je brod, proč vyrostla Kutná Hora nebo Karlovy Vary a jak vypadá náves.', 'skola'],
  ['🎄', 'Kvíz: Vánoce ve světě', 'Nový vánoční rychlý kvíz: kdo nosí dárky v Rusku, Itálii nebo Španělsku, kde se o Vánocích chodí na pláž a co se kde jí. Hodí se k výpravě Vánoce ve světě.', 'rychly_vanoce'],
  ['⭐', 'Příběhy vlajek v albu', 'V Albu vlajek mají některé vlajky hvězdičku – klepni a dozvíš se, proč vypadají tak, jak vypadají. Lekce o horách a sopkách teď ukáže i tektonické desky a skutečná zemětřesení z posledních dní.', 'albumVlajek'],
  ['🌗', 'Kvíz: den, nebo noc?', 'Nový rychlý kvíz: je teď v Tokiu, Limě nebo Sydney den, nebo noc? Glóbus to spočítá podle polohy Slunce právě teď a po odpovědi řekne, kolik je tam hodin.', 'rychly_denNoc'],
  ['🌡️', 'Kvíz: kde je tepleji?', 'Nový rychlý kvíz z dat o podnebí: ve kterém hlavním městě je v lednu nebo v červenci tepleji a kde za rok víc naprší. Po odpovědi uvidíš skutečné teploty a srážky.', 'rychly_teplo'],
  ['🏳️', 'Rozlišuj podobné vlajky', 'Nový rychlý kvíz s vlajkami, které si plete skoro každý: Rumunsko a Čad, Irsko a Pobřeží slonoviny, Indonésie a Monako… Po odpovědi se dozvíš, podle čeho je rozeznáš.', 'rychly_podobneVlajky'],
  ['🚗', 'Tři nové rychlé kvízy', 'V Rychlých kvízech přibyly Sousedé Česka pro nejmenší (kdo je náš soused a na které straně leží), Značky aut v krajích (písmeno B je Jihomoravský kraj) a Ve kterém pohoří je…? (Mont Blanc, Everest, Sněžka).', 'rychly_spz'],
  ['👥', 'Kolik lidí tam žije?', 'Nová minihra: posuvníkem odhadni, kolik lidí žije ve státě – od pár tisíc po miliardu. Pro srovnání vidíš Česko. Čím blíž, tím víc hvězd.', 'odhadniObyvatele'],
  ['🇨🇿', 'Věděl jsi, že… o Česku', 'Ve „Věděl jsi, že…?“ je nová skupina Česko – 20 zajímavostí: proč je Česko střechou Evropy, kdo vynalezl kontaktní čočky, odkud je slovo robot nebo kde je největší skalní brána v Evropě.', 'zajimavosti'],
  ['📝', 'Referát o státě', 'V kartě státu je nové tlačítko „📝 Referát k tisku“: na A4 se vytiskne vlajka a základní údaje (hlavní město, obyvatelé, jazyky, měna, sousedé…) a místo na tvoje poznámky a obrázek – hotový základ referátu do školy.', 'napoveda'],
  ['⚡', 'Rychlé předvolby přístupnosti', 'V Nastavení jsou tři tlačítka: 📖 Čtení (větší mezery a písmo pro snazší čtení), 👓 Zrak (vysoký kontrast, velká tlačítka a větší písmo) a ✋ Ovládání (velká tlačítka, šipky na posun glóbu a bez náhodných gest).', 'napoveda'],
  ['🐉', 'Nové české pověsti', 'Ve vrstvě Pověsti a báje přibylo 13 českých pověstí: Přemysl Oráč, Bivoj, dívčí válka, kůň Šemík, Dalibor, Faustův dům, mnich z Kutné Hory, Švanda dudák, Čertova stěna, Kozina a Lomikar a v Brně drak, kolo a poledne v jedenáct.', 'povesti'],
  ['🧳', 'Deník cestovatele na papír', 'V Objevuj je nový list k tisku: stránka cestovatelského deníku – kam jsi jel/a, s kým, nakresli vlajku, co jsi viděl/a, nejlepší jídlo a obrázek z výletu.', 'tiskDeniku'],
  ['🧊', 'Polární stanice', 'Nová vrstva ukazuje stanice v Antarktidě – i českou Mendelovu stanici na ostrově Jamese Rosse. Kde naměřili −89,2 °C, kde se narodilo první dítě v Antarktidě a která stanice stojí na nožičkách?', 'stanice'],
  ['⭐', 'Slavní Češi', 'Nová vrstva ukazuje, kde se narodili slavní Češi – od Karla IV. a Komenského přes Smetanu, Dvořáka a Čapka až po Zátopka, Wichterleho, Remka a Ester Ledeckou. Karta řekne, čím jsou slavní.', 'osobnosti'],
  ['🥾', 'Lekce: Turistické značky', 'Nová lekce ve Škole: proč má značka tři pruhy, co znamená červená, modrá, zelená a žlutá, jak číst rozcestník a kde vznikla první značená cesta.', 'skola'],
  ['⚔️', 'Souboj: předvolby otázek', 'V Souboji o mapu jde druhy otázek vybrat jedním klepnutím: Pro malé (města, vlajky, světadíly, sousedé), Zeměpis, nebo Lidé a kultura (jazyky, měny, jídla, pozdravy). V Česku Města a hrady.', 'souboj'],
  ['🎈', 'Balónky s vlajkami', 'Nová minihra: balónky s vlajkami stoupají k nebi a ty klepneš na ten se správnou vlajkou, než uletí. Deset kol, každé o kousek rychlejší.', 'balonky'],
  ['🌊', 'Úmoří – kam teče voda z Česka', 'Nová vrstva obarví řeky Česka podle moře, kam z nich voda doteče: modře do Severního moře (Labe), zeleně do Baltského (Odra) a červeně do Černého (Morava a Dunaj). A na Klepáči je „střecha Evropy“, odkud teče voda do všech tří moří. Karta řeky to taky řekne.', 'umori'],
  ['🏅', 'Olympijské hry na glóbu', 'Nová vrstva ukazuje všechna města, kde byly letní (oranžově) a zimní (modře) olympijské hry, i kde teprve budou. Karta připomene i české úspěchy – Emil Zátopek v Helsinkách, hokejisté v Naganu, Ester Ledecká v Pchjongčchangu.', 'olympiady'],
  ['🇬🇧', 'Barvy a zvířata anglicky', 'Nový rychlý kvíz: jak se anglicky řekne červená, modrá, lev nebo slon? 🔊 u možností přečte slovíčko anglickým hlasem.', 'rychly_anglicky'],
  ['✍️', 'Čeština v zeměpise', 'Dva nové rychlé kvízy: Velká písmena v názvech (Severní moře, jižní Čechy, Karlův most…) s vysvětlením pravidla a Francouzský, nebo italský? – přídavná jména od států.', 'rychly_pravopis'],
  ['🌊', 'Řeky Česka zblízka', 'Karta české řeky ukáže, kterými kraji a městy teče a které řeky se do ní vlévají – klepni a glóbus tam doletí. Třeba do Vltavy se vlévá Otava, Lužnice, Sázava i Berounka.', 'rekyCeska'],
  ['👆', 'Listování prstem', 'Ve výpravách a lekcích stačí přejet prstem doleva (další zastávka) nebo doprava (zpět). Během kvízu a her se glóbus omylem neotočí.', 'vypravy'],
  ['📅', 'Co přibylo za týden', 'V Pro rodiče → Tento týden je u nově objevených států i jejich seznam – vidíte, které státy dítě za týden poznalo.', 'rodice'],
  ['🖨️', 'Osmisměrka na papír', 'Osmisměrku jde vytisknout – na A4 je mřížka se slovy a na druhé stránce řešení pro rodiče.', 'osmismerka'],
  ['💧', 'Vodopády světa', 'Nová vrstva Vodopády: 30 nejznámějších vodopádů světa a Česka – od Angelova vodopádu (979 m) po Pančavský vodopád v Krkonoších, nejvyšší v Česku. Karta ukáže výšku, porovná ji s Petřínskou rozhlednou a řekne zajímavost.', 'vodopady'],
  ['🗺️', 'Cesta po krajích a nové lekce', 'Nová výprava Cesta po krajích Česka projde všech 14 krajů – od Prahy přes lázně a rybníky až po Ostravu. Ve Škole jsou dvě nové lekce: Chráněná území Česka (národní parky a CHKO) a Praha – hlavní město.', 'vypravaKraje'],
  ['🔤', 'Osmisměrka s tématy', 'Osmisměrka má témata – státy Evropy, Afriky, Asie a Ameriky, hlavní města, řeky, hory a města Česka – a tři velikosti (8×8 pro nejmenší, 10×10 a 12×12). Hádanka dne ukáže i hádanky z minulých dní.', 'osmismerka'],
  ['🏞️', 'Kraje Česka zblízka', 'Karta kraje ukáže nejvyšší horu kraje (Sněžka, Praděd, Plechý…) a co v kraji najdeš: pohoří, řeky, přehrady a rybníky, národní parky a CHKO – klepni a glóbus tam doletí. V Rychlých kvízech jsou čtyři nové: Kraj podle tvaru, Ve kterém kraji to je?, Hory Česka a Která řeka teče městem?', 'rychly_krajKde'],
  ['🗣️', 'Hezčí hlas a čtení podle zařízení', 'Glóbus sám vybere nejkvalitnější český hlas (✨ u vylepšených hlasů v Nastavení). Předškolákům čte pomaleji. Když zařízení česky číst neumí, Nastavení poradí, kde hlas přidat. Zvýšený kontrast a omezená průhlednost z nastavení zařízení platí i tady a s omezeným pohybem planety ve vesmíru stojí, dokud je nepustíš.', 'napoveda'],
  ['🖍️', 'Omalovánka vlajek i na papír', 'Omalovánka vlajek má 7 nových vlajek (Arménie, Čad, Peru…) a tlačítko „🖨️ Vytisknout k vybarvení“ – na A4 je šest prázdných vlajek s názvem státu a barvami.', 'omalovanka'],
  ['🤠', 'Noví cestovatelé za razítka', 'V Moje → Pas a sbírky → Můj cestovatel na glóbu se za objevené státy odemykají noví cestovatelé: kovboj za 10 států, kouzelník za 25, superhrdina za 50, pilot za 75, drak za 100 a král cestovatelů za 150.', 'avatar'],
  ['🔠', 'Rychlá velikost písma a čtení času', 'V Nastavení jsou u posuvníku tři tlačítka A, A+ a A++ – písmo se zvětší jedním klepnutím. Předčítání teď čte čas jako „15 hodin 30 minut“.', 'napoveda'],
  ['⬆️', 'Výš nebo níž? i s městy', 'Ve hře Výš nebo níž? se teď porovnávají i velká města: které má víc obyvatel – Tokio, nebo Šanghaj? Pod městem je vidět, ve kterém státě leží.', 'vysNiz'],
  ['🌡️', 'Mapy teplot a srážek', 'V Objevuj → Vrstvy mapy → Barvy na mapě (🎨 Obarvi státy podle…) jsou nové mapy: teplota v lednu a v červenci (u nás je zima, v Austrálii léto) a kolik za rok naprší – od pouští po deštné pralesy. Když je tematická mapa zapnutá, karta státu ukáže, do které barvy stát patří.', 'vrstvy'],
  ['🧩', 'Tektonické desky', 'Nová vrstva ukazuje, jak je Země rozlámaná na obří desky. Červeně jsou místa, kde se jedna deska podsouvá pod druhou – tam jsou sopky a zemětřesení (Ohnivý kruh kolem Tichého oceánu). Klepni na čáru a přečti si víc.', 'desky'],
  ['🃏', 'Pexeso pro mistry', 'Pexeso má novou obtížnost 12 dvojic – 24 kartiček. Čas a tahy se počítají a nejlepší výsledek se pamatuje.', 'pexeso'],
  ['🎡', 'Kolo štěstí: co budeme hrát?', 'Kolo štěstí umí kromě „Kam poletíme?“ i „Co budeme hrát?“ – zatoč a kolo vybere kvíz, výpravu, pexeso, raketu nebo jinou hru a rovnou ji spustí.', 'koloStesti'],
  ['🔍', 'Nová hra Kdo sem nepatří?', 'Tři státy mají něco společného – leží na stejném světadílu, platí eurem nebo se v nich mluví stejným jazykem. Najdi ten čtvrtý, který sem nepatří!', 'kdoNepatri'],
  ['🌊', 'Kvíz: u moře, nebo bez moře?', 'Nový rychlý kvíz v Objevuj: leží Švýcarsko u moře? A Portugalsko? Půlka států je u moře, půlka ve vnitrozemí jako Česko.', 'rychly_more'],
  ['🛳️', 'Výprava Slavné cesty a průplavy', 'Suezský a Panamský průplav, Bospor a Gibraltar, nejpomalejší rychlík v Alpách, Transsibiřská magistrála, Route 66 a Panamerická dálnice.', 'vypravy'],
  ['🎄', 'Výprava Vánoce ve světě', 'Kdo kde nosí dárky: Ježíšek, Sinterklaas, svatá Lucie, Santa na polárním kruhu, třináct islandských skřítků, čarodějnice Befana, piňata v Mexiku a Vánoce na pláži v Austrálii.', 'vypravy'],
  ['💡', 'Tipy pro rodiče a pestřejší kvíz', 'V Návodu pro rodiče je deset tipů, jak se s dítětem učit zeměpis (krátce a často, od domova, přes jídlo a hudbu…). Ve světovém kvízu se světadíly střídají – nejdou tři otázky z Afriky za sebou.', 'navodRodice'],
  ['▶️', 'Výpravy: pokračovat, mapka a délka', 'Rozjetou výpravu jde dokončit později – v seznamu výprav je nahoře „▶ Pokračovat“ od zastávky, kde jsi skončil. Každá výprava má malou mapku trasy a kolik minut asi trvá.', 'vypravy'],
  ['🦖', 'Výprava Za dinosaury', 'Naleziště dinosaurů po celém světě: nejstarší dinosauři v Argentině, archeopteryx, první vejce v poušti Gobi, dinosauři s peřím, tyranosaurus – a burianosaurus, první pojmenovaný dinosaurus z Česka.', 'vypravy'],
  ['🏆', 'Výprava Rekordy Země a popisky na telefonu', 'Nová výprava za rekordy: Everest, Mariánský příkop, Grónsko, nejvyšší vodopád, Kaspické moře, Bajkal, poušť Atacama, nejteplejší i nejchladnější místo. Na telefonu mají tlačítka dole pod ikonou i popisek.', 'vypravy'],
  ['🎯', 'Kvíz pojmů ve Slovníčku', 'Ve Slovníčku je nahoře „🎯 Kvíz pojmů“: glóbus popíše pojem (třeba fjord nebo obratník) a ty vybereš, co to je. Slovo samotné je v popisu schované.', 'slovnicek'],
  ['🐉', 'Výprava Za českými pověstmi', 'Praotec Čech na Řípu, kněžna Libuše na Vyšehradě, Přemysl Oráč, kůň Šemík, rytíři spící v Blaníku, Krakonoš a Bruncvíkův meč v Karlově mostě – každá pověst na svém místě na glóbu.', 'vypravy'],
  ['🐊', 'Čtyři nové výpravy', 'Po Nilu od pramene k moři (Abú Simbel, Údolí králů, pyramidy), Austrálie a její zvířata (Uluru, korálový útes, klokani), Island – země ohně a ledu (gejzíry, ledovce, sopka, která zastavila letadla) a Napříč Saharou (duny, oázy, skalní malby a karavany).', 'vypravy'],
  ['🖨️', 'Mapa k tisku černobíle', 'Vlastní mapa k tisku (tlačítko s tiskárnou) jde vytisknout i černobíle – tiskárna pak nebere barevný inkoust a slepá mapa nebo pracovní list vyjde stejně čitelně.', 'tisk'],
  ['🎲', 'Jiný náhodný stát a čáry na glóbu', 'Každá karta státu má „🎲 Jiný náhodný stát“ – objevuj svět na kostku. Když je zapnutá vrstva Rovník, obratníky a síť, klepni na rovník, obratník, polární kruh nebo nultý poledník a glóbus vysvětlí, co znamenají.', 'vrstvy'],
  ['🔁', 'Přečti znovu a lekce odkazem', 'Když je zapnuté Čti mi nahlas, je vedle 🔁 – přečte ještě jednou, co zaznělo naposledy. Hotovou lekci jde poslat kamarádovi odkazem a glóbus si poradí i se slabou Wi-Fi (data zkusí načíst znovu).', 'cteni'],
  ['🇨🇿', 'Lekce Státní symboly a počty ve Vrstvách', 'Ve Škole je nová lekce o sedmi státních symbolech – vlajka, znaky, barvy, vlajka prezidenta, pečeť a hymna, i s místy v Praze. Ve Vrstvách je u každé skupiny vidět, kolik je v ní zapnuto, a v režimu Čti mi nahlas se přečte i výsledek kvízu.', 'skola'],
  ['🕵️', 'Nová hra Kdo jsem?', 'Stát o sobě prozrazuje nápovědy – světadíl, nejvyšší horu, sousedy, jazyk a nakonec vlajku. Čím dřív ho poznáš, tím víc bodů. V naposledy hledaných jde ✕ smazat položku a rodiče můžou v zámku vypnout odkazy ven z glóbu.', 'kdoJsem'],
  ['✂️', 'Polovička v kvízu a pexeso krajů', 'U otázek s možnostmi je jednou za kvíz „✂️ Polovička“ – vyřadí polovinu špatných odpovědí. Pexeso má novou sadu kraj + krajské město. Karta místa ukáže, jak je daleko od domova, a u míst v Česku je „🥾 Na výlet“ s turistickou mapou.', 'kviz'],
  ['🧠', 'Co už umím a kvíz do první chyby', 'Nová vrstva „Co už umím“ (Objevuj → Vrstvy mapy → Moje na mapě) obarví státy podle kvízů: zeleně umím, žlutě se učím, červeně si pletu. V kvízu jde vybrat „∞ do první chyby“ – otázky jdou, dokud neodpovíš špatně, a počítá se rekord v řadě. Po kvízu svítí na glóbu zeleně, co se povedlo, a červeně, na co se ještě podívat.', 'znalosti'],
  ['❤️', 'Oblíbená rádia a Zpět, které nezavře glóbus', 'U každého rádia je 🤍 – oblíbená rádia pak najdeš v kartě rádií nahoře („❤️ Moje rádia“) a srdce je i v přehrávači. Gesto Zpět na iPadu (přejetí od levého okraje) zavře kartu nebo okno, místo aby glóbus zmizel. Karta státu ukáže, na které straně silnice jezdí auta, a Souboj má počítač „Začátečník“.', 'radia'],
  ['🔢', 'Kvíz na 5, 10 nebo 20 otázek a „Nevím“', 'V nastavení kvízu jde vybrat, kolik bude otázek: 5 na rychlovku, 10 normálně nebo 20 na dlouhý kvíz. U otázek s možnostmi je „Nevím – ukaž mi to“ a další kvíz začne otázkami, které dlouho nepřišly. Nápověda má nahoře hledání a obsah. Ve Vrstvách je „🧹 Vypnout vše“ – čistý glóbus bez názvů na zkoušení zpaměti. Rodičovský PIN po třech špatných pokusech chvíli počká.', 'kviz'],
  ['🚩', 'Kvíz vlajek s podobnými vlajkami a série 🔥', 'Od 8 let přijdou v kvízu vlajek i vlajky, které se pletou (Rumunsko a Čad, Indonésie a Monako…). Za správné odpovědi v řadě roste série 🔥. V kartě státu je i „děkuji“ v místním jazyce, u Česka slova hymny, ve slovníčku 24 nových pojmů a v pasu 13 nových odznaků.', 'kviz'],
  ['🔎', 'Hledání dlaždic a ✕ v hledání', 'Hledání nahoře na obrazovce najde i vrstvy, hry a kvízy (napiš třeba „sopky“) a řekne, kde v nabídce jsou. Zapnutou vrstvu vypneš druhým klepnutím na dlaždici. Hledání na mapě má ✕ pro smazání. Pro rodiče: návod, jak z glóbu udělat aplikaci na iPadu, zapnout český hlas, Řízený přístup a tisk.', 'objevuj'],
  ['🔊', 'Možnosti si nech přečíst', 'U každé odpovědi v kvízu, Souboji, škole i otázce dne je 🔊 – přečte ji nahlas (pozdravy a anglická slova hlasem jejich jazyka). V Souboji „jen vlajky“ platí i při obraně a na počítači jsou panely s otázkou vyšší, takže se nemusí rolovat.', 'kviz'],
  ['🖨️', 'Slepé mapy přes celou A4', 'Slepé, obrysové i výšková mapa jdou až ke krajům papíru a mapa je o 10–90 % větší než dřív. Severní a Jižní Amerika jsou na výšku. Kraje Česka k vybarvení se tisknou na šířku s velkou mapou a vlastní mapa k tisku umí i A4 na výšku.', 'stahovani'],
  ['🎡', 'Zábava 3', 'Kolo štěstí, omalovánka vlajek, vtip dne, sbírka zvířat, samolepky ze Školy, snímek glóbu, pohlednice z cest (v kartě státu), diplom Cestovatel roku a nápověda k tajnému pokladu. V zimě chvilku sněží a na narozeniny glóbus popřeje.', 'objevuj'],
  ['🔋', 'Technika 3', 'Glóbus se po 2 minutách bez dotyku přestane sám točit (šetří baterii), po pádu karty prohlížeče otevře poslední stát, rodiče si můžou zkontrolovat služby z internetu a v technických údajích je plynulost.', 'napoveda'],
  ['📖', 'Čtení a ovládání 3', 'Čtecí režim karty (📖), text po slabikách, posuvník velikosti písma, písmo pro dyslektiky, tlačítka pro posun glóbu, zámek otáčení, klidný režim, výrazný rámeček pro klávesnici a světlé panely podle zařízení. Nové hlasové povely: „kvíz vlajky“, „ukaž Evropu“, „kolik je hodin v Japonsku“.', 'napoveda'],
  ['👪', 'Pro rodiče a učitele 3', 'Plán na týden, vzkaz pro dítě, statistiky kvízů, kalendář aktivity s exportem do CSV, tabulka výsledků žáků, diplom za týdenní cíl, návod pro rodiče a zdroje. Dítě má oblíbené státy, svůj přehled a rychlé přepnutí profilu.', 'pas'],
  ['🪐', 'Vesmír 3', 'Planeta dne, měsíce planet, hvězdy proti Slunci, vesmírné sondy, den a rok na planetách, jak se žije na ISS, souhvězdí podle ročního období, vesmírná abeceda a kvíz o měsících a sondách. Na glóbu meteority a krátery, kosmodromy a hvězdárny.', 'objevuj'],
  ['🏫', 'Nové lekce a výpravy', 'Lekce Světadíly pro nejmenší, Země a vesmír, Mapa a buzola, Podnebné pásy, Obyvatelé Česka a Jak vznikají hory a sopky. Výpravy Po stopách Karla IV., Za českými rekordy a Za českými vynálezci. Škola nabídne zopakovat chyby, nové kartičky vlajek a pracovní list s hlavními městy Evropy.', 'skola'],
  ['⚡', 'Rychlé kvízy a hry', 'Měny, nejvyšší hory, kolik je tam hodin, jízda vlevo, pravda/lež, světadíly pro malé, sousedé a víc lidí než Česko. Navíc Město, jméno, zvíře, bingo vlajek, cesta po sousedech, denní výzva a rodinná tabulka.', 'objevuj'],
  ['🗺️', 'Nové tematické mapy', 'Měny, zásuvky, moře a vnitrozemí, nejvyšší hory, kolikrát větší než Česko, kolik hranic od Česka, počet sousedů, kde se dnes slaví, roční období a délka dne právě teď, kolik je tam hodin, časová pásma a tvoje chyby z kvízů.', 'vrstvy'],
  ['🎉', 'Pro radost', 'V Objevuj nová sekce: hádanka dne, zvíře dne, fotka dne, satelitní snímek dne, tajný poklad týdne, papoušek Kuba s tipy, album vlajek, počasí doma a cestovatel na glóbu.', 'objevuj'],
  ['🥇', 'Medaile Na všech světadílech', 'Za aspoň jeden objevený stát na každém obydleném světadílu. Za každé nové razítko v pasu padají konfety.', 'pas'],
  ['🌍', 'Glóbus si pamatuje, kde jsi skončil', 'Po spuštění se otevře tam, kde jsi byl minule. Rozehrané pexeso jde po zavření dohrát. Glóbus startuje rychleji a v úsporném režimu šetří paměť.', 'napoveda'],
  ['🎯', 'Pro rodiče: cíle, odměna a doporučení', 'Cíle na týden, odměna za odznaky (ukáže se v pasu), co dál procvičit podle chyb a nejoblíbenější činnosti. Navíc vlastní otázky do kvízu, test k tisku s klíčem a odkaz s pokrokem pro babičku.', 'pas'],
  ['🌙', 'Kdy se dá glóbus používat a záloha', 'Rodiče nastaví hodiny, kdy se glóbus dá používat, zálohu všeho do souboru, start rovnou na Česku a skrytí her (jen učení).', 'pas'],
  ['◐', 'Lepší čitelnost a ovládání pro každého', 'V Nastavení: vysoký kontrast, větší mezery v textu, bez animací, velká tlačítka na mapě, světlé panely a barvy pro barvoslepé.', 'napoveda'],
  ['⌨️', 'Klávesové zkratky a zvětšení obrázků', 'O = Objevuj, K = kvíz, V = vrstvy, H = hledat, M = měřit, P = pas, D = domů. Klepnutím na vlajku nebo fotku v kartě se zvětší; na telefonu jde karta zavřít tahem dolů.', 'napoveda'],
  ['📴', 'Upozornění bez internetu', 'Když vypadne internet, glóbus řekne, co funguje dál. V režimu Čti mi nahlas přečte i výsledky hledání.', 'napoveda'],
  ['🏫', 'Nové lekce a výpravy', 'Lekce Mapa a plán obce, Evropská unie, Řeky a jezera světa a Co se kde pěstuje. Výpravy Hanzelka a Zikmund Afrikou, Česko UNESCO a Kolem Česka po hranicích.', 'skola'],
  ['🗂️', 'Kartičky, jazykové rodiny a Den dětí ve světě', 'Kartičky hlavních měst na opakování po dnech, mapa příbuzných jazyků a jak žijí děti v jiných zemích.', 'karticky'],
  ['🗣️', 'Jak to řeknou místní a zajímavosti', 'Karta státu ukáže, jak se hlavní město řekne místním jazykem (i nahlas). V Objevuj je „Věděl jsi, že…?“ a slepá mapa krajů k vybarvení.', 'zajimavosti'],
  ['⬆️', 'Sedm nových miniher', 'Výš nebo níž?, Co je dál na sever?, hádání státu s balónky, slovní fotbal proti počítači, osmisměrka, seřazení států podle velikosti a odhad vzdálenosti.', 'vysNiz'],
  ['🔊', 'Kvíz zvuků zvířat a měst podle fotky', 'Nové kvízy: poznej zvíře podle hlasu a hlavní město podle fotky. V Poznej jde zapnout 15 sekund na otázku a odpovídat klávesami 1–4.', 'kvizZvuky'],
  ['🌍', 'Stát dne a pexeso s obrysy', 'Každý den jiný stát v Objevuj a nová sada pexesa: obrys státu + jeho název.', 'statDne'],
  ['🧑‍🚀', 'Já ve vesmíru, Voyager a astronauti', 'Kolik bys vážil(a) a kolik by ti bylo let na jiných planetách, jak daleko jsou právě teď sondy Voyager a kdo je teď ve vesmíru.', 'jaVeVesmiru'],
  ['🔭', 'Planety v dalekohledu a deník pozorování', 'Dalekohled ukazuje planety a Měsíc tam, kde jsou na obloze právě teď. Co uvidíš večer, si zapiš do deníku pozorování.', 'pozorovani'],
  ['✨', 'Kvíz souhvězdí a vesmírné hraní', 'Poznej souhvězdí podle tvaru, seřaď planety, kdyby Slunce bylo míč, příliv a odliv, sluneční hodiny a vesmírné rekordy.', 'kvizSouhvezdi'],
  ['🌋', 'Sopky, stavby, mosty, parky, pouště a jezera', 'Nové vrstvy s kartami: činné sopky, nejvyšší stavby (kolikrát vyšší než Petřín), mosty a tunely, národní parky, Koruna Země, pouště a jezera.', 'sopky'],
  ['🗻', 'Výšková mapa, mořské proudy a města Česka', 'Barevná mapa podle výšky hor i hloubky moře, plující mořské proudy a kruhy měst Česka podle počtu obyvatel.', 'vyska'],
  ['🕐', 'Let přes časová pásma a Slunce v kartě státu', 'Spočítej, kolik bude hodin, až přiletíš do Tokia. Karta státu ukáže, kdy tam dnes vychází a zapadá Slunce, a jak je to daleko od domova (z deníku).', 'letovyCas'],
  ['👪', 'Pro rodiče: profily dětí, zámek a přestávky', 'V pasu → Pro rodiče: každé dítě může mít svůj pas, deník a kvízy, rodičovský zámek s PINem (i bez věcí z internetu), připomenutí přestávky, skrytí témat (třeba zemětřesení) a týdenní přehled.', 'rodice'],
  ['🔒', 'Soukromí a nahlášení chyby', 'V nápovědě je přehled, co si glóbus pamatuje (a jak to smazat), a tlačítko, které zkopíruje technické údaje k chybě – bez osobních věcí.', 'soukromi'],
  ['🖨️', 'Pexeso a kvarteto na papír, úkoly a projektor', 'Pexeso i kvarteto jde vytisknout a vystřihnout. Vlastní kvíz od učitele má na konci „Poslat výsledek“. Pro výuku je režim školního projektoru (odkaz s ?projektor).', 'hry'],
  ['🧸', 'Režim pro předškoláky a VELKÁ PÍSMENA', 'V Nastavení: režim pro předškoláky (velká tlačítka, méně textu, všechno se čte samo, lehčí otázky) a velká tiskací písmena i v názvech na glóbu.', 'napoveda'],
  ['🗣️', 'Hlasové povely a výběr hlasu', 'Klepni na 🎤 u hledání a řekni třeba „Ukaž Francii“, „Leť do vesmíru“, „Kvíz“ nebo „Domů“. V Nastavení jde vybrat hlas a při čtení se zvýrazňuje právě čtené slovo.', 'napoveda'],
  ['💬', 'Titulky ke zvukům a anglický režim', 'Když hraje hymna, zvíře nebo rádio, dole se ukáže, co zní. Ovládání jde přepnout do angličtiny na procvičení. Vesmír jde ovládat i klávesnicí (šipky, + a −, Enter, Esc).', 'napoveda'],
  ['🐉', 'Pověsti, vynálezy, ohrožená zvířata a nástroje', 'Nové vrstvy s kartami: pověsti a báje (Blaník, Golem, Théseus), vynálezy (kolo, papír, kontaktní čočky), ohrožená zvířata s tipy, jak pomoct, a hudební nástroje světa – klepni a poslouchej.', 'povesti'],
  ['📖', 'Slovníček, roční období a vesmírný kalendář', 'Pojmy jako rovník nebo fjord s obrázkem a příkladem na glóbu, animace, proč máme roční období, a kalendář zatmění, meteorických rojů a startů raket.', 'slovnicek'],
  ['🏫', 'Škola od 1. třídy a pracovní listy', 'Nové lekce pro 1.–3. třídu (Náš domov, Světové strany, Roční období, Voda), výběr třídy a pracovní list k tisku po každé lekci. Přibylo 5 výprav: safari, Amazonie, Antarktida, Hedvábná stezka a Japonsko.', 'skola'],
  ['🔢', 'Počítání, „děkuji“ a zmrzlina', 'Karta státu umí počítat do deseti a říct „děkuji“ v jejich jazyce (i nahlas) a ukáže, kolik tam stojí kopeček zmrzliny. Na výlety po Česku jsou jeskyně a rozhledny.', 'vylety'],
  ['⚡', 'Nové hry: Rychlé prsty, Hledačka, rádia a raketa', 'Kolik států najdeš za minutu, hledání na glóbu bez názvů („teplo – zima“), hádání států podle živého rádia, hra na cestovatele s rozpočtem a přistání s raketou na Měsíci, Marsu i Zemi.', 'rychlePrsty'],
  ['🆚', 'Dva hráči: na jedné obrazovce i na dvou zařízeních', 'Souboj dvou hráčů na rozdělené obrazovce a Souboj na dvou zařízeních spojených kódem. Rodinný kvíz má týdenní turnaj se žebříčkem.', 'duel'],
  ['🦁', 'Nové kvízy a odpovídání hlasem', 'Kde žije zvíře? (s fotkami), obrysy řek, ostrovů a hor. V režimu Poznej jde odpovědět hlasem (🎤) a chyby se v Procvič chyby vracejí, dokud se je nenaučíš.', 'kvizZvirata'],
  ['🎴', 'Pexeso a kvarteto s planetami a dinosaury', 'Nové sady: planety, dinosauři a hrady (s fotkou). V Nastavení jde vybrat věk – mladší děti dostanou lehčí otázky. V pasu jsou nálepky za vesmír, galaxie a dalekohled.', 'hry'],
  ['🌬️', 'Vítr, radar a letadla', 'Ve Vrstvách je živý vítr nad celou Zemí, srážkový radar (kde právě prší) a ukázka letového provozu na nejrušnějších trasách.', 'vitr'],
  ['🐾', 'Stěhování zvířat a Pusť kapku', 'Velryby, čápi, rybáci a pakoně putují po glóbu – klepni na zvíře a leť s ním. Kapka vody ukáže, kudy teče Vltava, Dunaj nebo Nil až do moře.', 'migrace'],
  ['⏳', 'Časová osa, Dřív a dnes, slavné sopky', 'Jedna osa od vzniku Země po dnešek, satelitní snímky z roku 2000 a z posledních let (Aralské jezero, prales) a slavné výbuchy sopek a zemětřesení.', 'casovaOsa'],
  ['🏙️', 'Města ve 3D, kompas a kreslení', 'Budovy Prahy, Paříže nebo New Yorku ve skutečné výšce, glóbus natočený podle telefonu nebo tabletu a kreslení prstem po glóbu.', 'mesta3d'],
  ['🧳', 'Kde jsme byli', 'V deníku jde označit domov, rodinu a oblíbená místa. Vrstva „Kde jsme byli“ obarví státy, kde jste byli. Měření ukáže i cestu na kole.', 'navstivene'],
  ['🌙', 'Dnes večer na obloze', 'Které planety uvidíš a kde, Měsíc a jeho fáze na celý měsíc, kdy přeletí vesmírná stanice ISS a nejbližší zatmění – spočítané pro místo, kde jsi.', 'vecer'],
  ['🪐', 'Měsíce, Pluto a kometa', 'U Jupiteru jsou vidět jeho měsíce, u Saturnu Titan. Přibyly Pluto, Ceres, pás planetek, Halleyova kometa (přeskoč do roku 2061!) a sondy Voyager. Saturn má prstence i na glóbu.', 'vesmir'],
  ['💡', 'Cesta světlem a vesmírné nástroje', 'Cesta světlem od Země až ke vzdáleným galaxiím, porovnání velikostí, jak dlouho bychom kam letěli, lidé ve vesmíru a vesmírný kvíz.', 'cestaSvetlem'],
  ['🏹', 'Pověsti souhvězdí', 'V dalekohledu mají souhvězdí postavičky – klepni na název a přečti si pověst.', 'obloha'],
  ['🔋', 'Úsporný režim a rychlejší start', 'Glóbus startuje rychleji (velké hry a vesmír se načtou, až je potřeba). Na starším zařízení zapni v Nastavení úsporný režim – poběží plynuleji.', null],
  ['📥', 'Uložit do zařízení po částech', 'V 🛂 Moje → Nastavení a pomoc → Bez internetu je vidět, kolik co zabere, jde vybrat, co uložit, a rozbalit, co bez internetu funguje.', 'offline'],
  ['➕', 'Vesmír i bez gest', 'Kdo ještě neumí přibližovat dvěma prsty, má ve vesmíru i v dalekohledu vpravo tlačítka ＋ a −. Dvojité klepnutí na planetu přiblíží a zblízka je planeta ostřejší.', 'vesmir'],
  ['🌌', 'Cesta vesmírem až ke galaxiím', 'Oddaluj dál než Sluneční soustava: Slunce se zmenší do hvězdy a kolem se objeví nejbližší hvězdy, pak hvězdy noční oblohy, celá Mléčná dráha a další galaxie – ve skutečných vzdálenostech. Řada ikon v panelu ukazuje, kde právě jsi, a klepnutím tam přeletíš.', 'hvezdy'],
  ['🪐', 'Přistání přiblížením', 'Ve vesmíru se přibliž k planetě, Měsíci nebo Slunci (kolečkem nebo prsty) a přistaneš na nich. Oddálením zase odletíš zpátky do vesmíru.', 'vesmir'],
  ['🔭', 'Dalekohled', 'U hvězdy nebo galaxie klepni na „🔭 Podívej se dalekohledem“ a uvidíš ji na opravdových fotkách oblohy. „← Zpět“ tě vrátí tam, odkud jsi přišel.', 'obloha'],
  ['☀️', 'Slunce zblízka', 'Naše hvězda jako glóbus: zrnitý povrch a sluneční skvrny.', 'slunce'],
  ['📻', 'Rádia světa', 'Zelené tečky na glóbu jsou rádia – klepni a poslouchej živé vysílání odkudkoli na světě. 🎲 pustí náhodné rádio a glóbus k němu přiletí.', 'radia'],
  ['🏳️', 'Vlajky v tematických mapách', 'Vyber tematickou mapu (Objevuj → Vrstvy mapy → Barvy na mapě) a u názvů států se ukážou vlajky. Barvu v legendě rozbalíš na vlajky států v ní. Vrstva „Vlajky u států“ jde zapnout i sama – a bez názvů hádáš, čí je vlajka.', 'temaVlajky'],
  ['🦖', 'Každý dinosaurus jinak', 'V pravěku má každý dinosaurus svou siluetu – masožravci v červeném kroužku, býložravci v zeleném.', 'pravek'],
  ['🗣️', 'Cizí slova cizím hlasem', 'Při předčítání se pozdrav i anglický název státu čtou svým jazykem a čísla s jednotkami celými slovy.', 'cteni'],
  ['⚔️', 'Souboj: vyber si otázky', 'V Souboji o mapu jde zaškrtat, na co se má ptát – třeba jen vlajky nebo jen hlavní města.', 'souboj'],
  ['📷', 'Fotky jdou listovat', 'Otevřenou fotku listuj šipkami ◀ ▶ na sousední fotky – když dojdou, načtou se další o kus dál.', null],
  ['🛰️', 'Obce na satelitu', 'Satelitní mapa po přiblížení ukáže názvy měst, obcí a vesnic.', null],
  ['🧩', 'Vrstvy s ikonkami', 'Každá vrstva má ikonku a křížek zůstává nahoře i v posunutém panelu. Zblízka mapa nezežloutne a otázka dne neotravuje upozorněním.', 'vrstvy'],
  ['🗣️', 'Čti mi nahlas', 'Tlačítko 🗣️ nahoře zapne předčítání: glóbus sám přečte kartu, otázku, vysvětlení po odpovědi, krok výpravy i oznámení. U textů je 🔊 – čtená věta svítí a druhé klepnutí čtení zastaví.', 'cteni'],
  ['🔍', 'Hledání najde každou obec', 'Všech 6 258 obcí a 9 000 vesnic a čtvrtí Česka i okresy. Rozumí diktování („Najdi Čelákovice“, „v Čelákovicích“), zkratkám a souřadnicím, místo ukáže značkou a co nenajde, zkusí na internetu.', 'hledani'],
  ['⚔️', 'Souboj o mapu – ještě lepší', 'Rychlý start jedním klepnutím, přehledné nastavení hráčů, deník tahů soupeřů, předání zařízení ve dvou, otázky na mapě se špendlíkem a tlačítko Dál vždy po ruce. Hra o území proti počítači nebo ve 2–4 hráčích.', 'souboj'],
];
// Pro test (A028): klíče akcí u položek nápovědy a novinek – každý musí být v AKCE, jinak tlačítko Vyzkoušet chybí.
export const klicePolozek = () => [...NOVE, ...NEDAVNO, ...SKUPINY.flatMap((s) => s.polozky || [])].map((p) => p[3]).filter(Boolean);
const NEDAVNO = [
  ['🚀', 'Objevuj', 'Vše na jednom místě.', 'objevuj'], ['⏳', 'Cesta časem po Česku', 'Výprava.', 'vypravaCas'],
  ['🌕', 'Na Měsíc a na Mars', 'Výprava.', 'vypravaVesmir'], ['🎯', 'Mapy minulosti a Planety', 'Kvízy.', 'kvizDejiny'],
  ['🦕', 'Česko v pravěku', 'Kde leželo.', 'pravek'], ['🧑‍🚀', 'Odznaky z vesmíru', 'V pasu.', 'pas'],
  ['🛰️', 'Satelitní hádanka', 'Kvíz.', 'kvizSatelit'], ['🤝', 'Sousedé a Jazyky', 'Kvízy.', 'kvizSousede'],
];

function hlava(nadpis) {
  return h('div', { class: 'dialog-hlava' },
    h('h2', {}, nadpis),
    h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×')));
}

const bezDiakritiky = (t) => String(t).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

function seznam(polozky, { akce, zavri, skryta }, kratce = false) {
  // Co rodič skryl (Nastavení → Skrytá témata), nápověda nenabízí – stejně jako List.
  const vidim = polozky.filter(([, , , klic]) => !klic || !skryta?.(klic));
  return h('ul', { class: `napoveda-seznam${kratce ? ' kratce' : ''}` }, ...vidim.map(([ikona, nazev, popis, klic]) => h('li', { class: 'napoveda-polozka', 'data-hledat': bezDiakritiky(`${nazev} ${popis}`) },
    h('span', { class: 'napoveda-ikona', 'aria-hidden': 'true' }, ikona),
    h('div', {}, h('strong', {}, nazev, tlacitkoHlas(h, nazev, `Přečíst: ${nazev}`)), h('p', {}, vlna(popis))),
    klic && akce[klic] ? h('button', {
      type: 'button', class: 'tlacitko-sekundarni', onclick: () => { zavri(); akce[klic](); },
    }, 'Vyzkoušet') : null)));
}

// Nastavení zobrazení – pamatuje si ho prohlížeč (assets/efekty.js).
let odemceno = false;
// sNadpisem: v nápovědě je Nastavení jednou z částí a potřebuje nadpis; samostatné okno Nastavení má nadpis v hlavičce.
function nastaveni(api, sNadpisem = true) {
  const nadpis = () => (sNadpisem ? h('h3', {}, '⚙️ Nastavení') : null);
  const prepinac = (popis, zapnuto, zmena) => sCtenimDialogu(h('label', { class: 'napoveda-prepinac' },
    h('input', { type: 'checkbox', checked: zapnuto, onchange: (e) => zmena(e.target.checked) }), h('span', {}, popis)), popis);
  if (zamcenaNastaveni() && !odemceno) {
    const sekce = h('section', { class: 'napoveda-nastaveni' }, nadpis(),
      h('p', {}, '🔒 Nastavení je zamčené rodičovským PINem.'),
      h('button', {
        type: 'button', class: 'tlacitko-sekundarni', onclick: () => import('./rodice-nastroje.js?v=d3009a58').then((m) => m.zeptejSeNaPin()).then((ok) => {
          if (!ok) return;
          odemceno = true;
          sekce.replaceWith(nastaveni(api, sNadpisem));
        }),
      }, 'Odemknout'));
    return sekce;
  }
  return h('section', { class: 'napoveda-nastaveni' },
    nadpis(),
    prepinac('🔊 Zvuky v kvízu a ve hrách', zvukyZapnute(), nastavZvuky),
    prepinac('🔔 Zvuk při správné a špatné odpovědi', zvukyOdpovedi(), nastavZvukyOdpovedi),
    umiCesky() ? prepinac('🗣️ Čti mi nahlas – karty, otázky, vysvětlení a výpravy se přečtou samy (taky tlačítko 🗣️ nahoře)', ctiNahlas(), (zap) => {
      nastavCteni(zap);
      if (zap) mluv('Budu ti číst nahlas.');
    }) : h('p', { class: 'poznamka hlas-navod' }, umiRucne() ? 'Tlampače používají český hlas Glóbusu. Pro automatické čtení si můžeš přidat český hlas do zařízení. ' : 'Pro čtení nahlas je potřeba český hlas. ', navodHlas()),
    umiCesky() ? prepinac('🗒️ Z karty číst jen to hlavní – kratší čtení bez dlouhého výčtu čísel', ctiKratce(), nastavCtiKratce) : null,
    umiRucne() ? h('div', { class: 'napoveda-rychlost', role: 'radiogroup', 'aria-label': 'Rychlost čtení' }, h('span', {}, 'Rychlost čtení:'),
      ...Object.entries(RYCHLOSTI_CTENI).map(([k, [popis]]) => h('button', {
        type: 'button', class: 'kviz-volba', role: 'radio', 'aria-checked': String(rychlostCteni() === k),
        onclick: (e) => {
          nastavRychlost(k);
          for (const b of e.currentTarget.parentElement.querySelectorAll('button')) b.setAttribute('aria-checked', String(b === e.currentTarget));
          mluv('Takhle rychle budu číst.');
        },
      }, popis))) : null,
    // Hlasitost čtení a zvukových efektů zvlášť (C045).
    h('div', { class: 'napoveda-hlasitost' },
      umiRucne() ? h('label', {}, h('span', {}, '🔉 Hlasitost čtení'), h('input', {
        type: 'range', min: 0, max: 1, step: 0.1, value: hlasitostHlasu(), 'aria-label': 'Hlasitost čtení',
        onchange: (e) => { nastavHlasitostHlasu(e.target.value); mluv('Takhle nahlas budu číst.'); },
      })) : null,
      h('label', {}, h('span', {}, '🎵 Hlasitost zvuků'), h('input', {
        type: 'range', min: 0, max: 1, step: 0.1, value: hlasitostEfektu(), 'aria-label': 'Hlasitost zvukových efektů',
        onchange: (e) => { nastavHlasitostEfektu(e.target.value); zvuk('ok'); },
      }))),
    h('div', { class: 'napoveda-rychlost napoveda-vek', role: 'radiogroup', 'aria-label': 'Věk hráče' }, h('span', {}, '🎂 Věk hráče:'),
      ...Object.entries(VEKY).map(([k, popis]) => h('button', {
        type: 'button', class: 'kviz-volba', role: 'radio', 'aria-checked': String(vek() === k),
        onclick: (e) => {
          nastavVek(k);
          for (const b of e.currentTarget.parentElement.querySelectorAll('button')) b.setAttribute('aria-checked', String(b === e.currentTarget));
        },
      }, popis))),
    h('p', { class: 'poznamka' }, 'Mladší děti dostanou v kvízech a hrách méně možností a jen známé státy.'),
    ceskeHlasy().length > 1 ? h('div', { class: 'napoveda-rychlost napoveda-hlas', role: 'radiogroup', 'aria-label': 'Hlas' }, h('span', {}, '🗣️ Hlas:'),
      ...ceskeHlasy().map((v, i) => h('button', {
        type: 'button', class: 'kviz-volba', role: 'radio', 'aria-checked': String(vybranyHlas() ? vybranyHlas() === v.jmeno : i === 0),
        onclick: (e) => {
          nastavHlas(v.jmeno);
          for (const b of e.currentTarget.parentElement.querySelectorAll('button')) b.setAttribute('aria-checked', String(b === e.currentTarget));
          mluv('Ahoj, takhle budu číst.');
        },
        title: v.kvalitni ? 'Kvalitnější (vylepšený) hlas' : undefined,
      }, `${v.jmeno.replace(/\s*\(.*\)$/, '')}${v.kvalitni ? ' ✨' : ''}`))) : null,
    prepinac('🧸 Režim pro předškoláky – víc obrázků, méně textu, všechno se čte samo', predskolak(), nastavPredskolak),
    prepinac('🔤 VELKÁ TISKACÍ PÍSMENA (pro začínající čtenáře)', velkaPismena(), nastavVelkaPismena),
    prepinac('💬 Titulky ke zvukům (hymny, zvířata, rádia)', titulkyZapnute(), nastavTitulky),
    // Sezónní výzdoba = zimní sníh při spuštění (zabava3.js); přepínač si jen pamatuje volbu.
    prepinac('❄️ Sezónní výzdoba (v zimě při spuštění chvilku sněží)', (() => { try { return localStorage.getItem('globus-sezona') !== '0'; } catch { return true; } })(),
      (zap) => { try { localStorage.setItem('globus-sezona', zap ? '1' : '0'); } catch { /* soukromé okno */ } }),
    prepinac('🇬🇧 Anglicky – ovládání v angličtině na procvičení', (() => { try { return localStorage.getItem('globus-anglicky') === '1'; } catch { return false; } })(),
      (zap) => import('./anglicky-rezim.js?v=d3009a58').then((m) => m.nastavAnglicky(zap))),
    // Posuvník a k němu tři rychlé velikosti (A, A+, A++) – dítě posuvník snadno přejede. Dřívější přepínač „Větší písmo“
    // posuvník přebíjel (nastavená velikost vyhrála a přepínač pak nic nedělal) – velikost písma se nastavuje jen tady.
    (() => {
      const RYCHLE = [['A', 1, 'Běžné písmo'], ['A+', 1.25, 'Větší písmo'], ['A++', 1.5, 'Největší písmo']];
      const ted = () => velikostPisma() || (vetsiPismo() ? 1.15 : 1);
      const oznac = (x) => rychle.forEach((b, i) => b.setAttribute('aria-pressed', String(Math.abs(Number(x) - RYCHLE[i][1]) < 0.01)));
      const posuvnik = h('input', { type: 'range', min: 0.85, max: 1.6, step: 0.05, value: ted(), 'aria-label': 'Velikost písma',
        oninput: (e) => { nastavVelikostPisma(e.target.value); oznac(e.target.value); } });
      const rychle = RYCHLE.map(([text, v, popis]) => h('button', {
        type: 'button', class: 'stitek', title: popis, 'aria-label': popis, onclick: () => { nastavVelikostPisma(v); posuvnik.value = String(v); oznac(v); },
      }, text));
      oznac(ted());
      return h('div', { class: 'napoveda-pismo' },
        h('label', { class: 'napoveda-posuvnik' }, h('span', {}, '🔠 Velikost písma'), posuvnik),
        h('div', { class: 'napoveda-pismo-volby', role: 'group', 'aria-label': 'Rychlá velikost písma' }, ...rychle));
    })(),
    // Rychlé předvolby (C099): jedním klepnutím zapne, co pomáhá se čtením, se zrakem nebo s ovládáním.
    h('div', { class: 'napoveda-predvolby', role: 'group', 'aria-label': 'Rychlé předvolby přístupnosti' }, h('span', {}, '⚡ Rychle zapnout:'),
      ...Object.entries(PREDVOLBY_PRISTUPNOSTI).map(([k, [popis, volby]]) => h('button', {
        type: 'button', class: 'kviz-volba', 'data-predvolba': k, onclick: (e) => {
          for (const v of volby) nastavPristupnost(v, true);
          if (k === 'zrak' && (velikostPisma() || 1) < 1.3) nastavVelikostPisma(1.3);
          e.currentTarget.closest('.napoveda-nastaveni')?.replaceWith(nastaveni(api, sNadpisem));
        },
      }, popis))),
    ...Object.entries(PRISTUPNOST).map(([k, popis]) => prepinac(popis, pristupnostZapnuta(k), (zap) => nastavPristupnost(k, zap))),
    prepinac('🌓 Výrazné panely (bez průhlednosti – lépe se čtou)', vyraznePanely(), nastavPanely),
    prepinac('🔋 Úsporný režim – pro starší zařízení: méně animací, glóbus se sám neotáčí, menší rozlišení', usporny(), nastavUsporu),
    api.akce.vychoziVrstvy ? h('p', {}, h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => { api.zavri(); api.akce.vychoziVrstvy(); } }, '↺ Vrátit mapu a vrstvy na začátek')) : null,
    h('p', {}, h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: () => import('./rodice-nastroje.js?v=d3009a58').then((m) => m.otevriSoukromi()) }, '🔒 Soukromí – co glóbus ukládá'),
      ' · ', h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: () => import('./rodice-nastroje.js?v=d3009a58').then((m) => m.otevriNahlaseniChyby()) }, '🐞 Nahlásit chybu')),
    h('p', { class: 'poznamka' }, '⌨️ Na klávesnici: ', h('kbd', {}, '/'), ' hledání · ', h('kbd', {}, '?'), ' nápověda · ', h('kbd', {}, 'Esc'), ' zavře okno · ',
      h('kbd', {}, '←'), ' ', h('kbd', {}, '→'), ' kroky výpravy · ', h('kbd', {}, 'Z'), ' zvířata · ', h('kbd', {}, 'R'), ' rostliny'));
}

// Hledání v nápovědě (bez diakritiky): „rádio“, „tisk“, „PIN“, „gejzír“… Schová, co nesedí; nastavení zůstane,
// když se hledané slovo objeví v něm (třeba „písmo“ nebo „hlas“). Dlaždice nabídky jsou v nápovědě jako řádky s „Vyzkoušet“.
function hledaniNapovedy(telo, api) {
  const nic = h('p', { class: 'poznamka napoveda-nic', hidden: true }, 'Nic takového v nápovědě není – zkus jiné slovo.');
  const pole = h('input', {
    type: 'search', class: 'objevuj-hledat napoveda-hledat', placeholder: '🔍 Hledej v nápovědě… třeba rádio, tisk, PIN', 'aria-label': 'Hledat v nápovědě',
    autocomplete: 'off', enterkeyhint: 'search',
    oninput: () => {
      const q = bezDiakritiky(pole.value.trim());
      let celkem = 0;
      for (const sek of telo.querySelectorAll(':scope > section')) {
        const polozky = sek.querySelectorAll('.napoveda-polozka');
        let vSekci = 0;
        if (polozky.length) {
          for (const li of polozky) {
            const ok = !q || li.dataset.hledat.includes(q);
            li.hidden = !ok;
            if (ok) vSekci += 1;
          }
        } else vSekci = !q || bezDiakritiky(sek.textContent).includes(q) ? 1 : 0;
        sek.hidden = !vSekci;
        celkem += vSekci;
      }
      for (const x of telo.querySelectorAll(':scope > p, :scope > nav')) x.hidden = !!q && x !== nic;
      nic.hidden = celkem > 0;
    },
  });
  return [h('div', { class: 'objevuj-hledani napoveda-hledani' }, pole), nic];
}

export function vykresliNapovedu(el, api) {
  const plynule = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
  const sekce = SKUPINY.map((s) => h('section', {}, h('h3', {}, s.nazev), seznam(s.polozky, api)));
  // Obsah: skupiny jako štítky – klepnutí doroluje na skupinu.
  const obsah = h('nav', { class: 'napoveda-obsah', 'aria-label': 'Obsah nápovědy' }, ...SKUPINY.map((s, i) => h('button', {
    type: 'button', class: 'stitek', onclick: () => sekce[i].scrollIntoView({ behavior: plynule(), block: 'start' }),
  }, s.nazev)));
  const telo = h('div', { class: 'napoveda-telo' },
    h('p', { class: 'napoveda-novinky-odkaz' }, h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => vykresliNovinky(el, api) }, '📰 Přehled změn'), ' ',
      // Nastavení je až na konci dlouhé nápovědy – skok rovnou na něj.
      h('button', { type: 'button', class: 'tlacitko-sekundarni napoveda-skok-nastaveni', onclick: () => el.querySelector('.napoveda-nastaveni')
        ?.scrollIntoView({ behavior: plynule(), block: 'start' }) }, '⚙️ Nastavení')),
    obsah, ...sekce, nastaveni(api));
  telo.prepend(...hledaniNapovedy(telo, api));
  el.replaceChildren(
    hlava('❓ Co tu můžu dělat?'),
    telo);
}

// Dlaždice Nastavení (Moje): jen nastavení s vlastním nadpisem – dřív otevřela celou nápovědu „Co tu můžu dělat?“
// a nastavení bylo až pod ní.
export function vykresliNastaveni(el, api) {
  el.scrollTop = 0;
  el.closest('dialog')?.scrollTo?.(0, 0);
  el.replaceChildren(
    hlava('⚙️ Nastavení'),
    h('div', { class: 'napoveda-telo' },
      nastaveni(api, false),
      h('p', { class: 'napoveda-pata' },
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => vykresliNapovedu(el, api) }, '❓ Všechno, co tu jde dělat'),
        h('button', { type: 'button', class: 'tlacitko-start', onclick: api.zavri }, 'Hotovo'))));
}

export function vykresliNovinky(el, api) {
  el.replaceChildren(
    hlava('📰 Přehled změn'),
    h('div', { class: 'napoveda-telo' },
      // Jen 12 nejnovějších – starší jsou sbalené, ať dítě nezahltí dlouhý seznam.
      h('section', {}, seznam(NOVE.slice(0, 12), api)),
      NOVE.length > 12 ? h('details', { class: 'novinky-starsi' }, h('summary', {}, `📜 Starší změny (${NOVE.length - 12})`), seznam(NOVE.slice(12), api)) : null,
      h('section', {}, h('h3', {}, 'Další změny'), seznam(NEDAVNO, api, true)),
      h('p', { class: 'napoveda-pata' },
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => vykresliNapovedu(el, api) }, '❓ Všechno, co tu jde dělat'),
        h('button', { type: 'button', class: 'tlacitko-start', onclick: api.zavri }, 'Jdu objevovat!'))));
}

// Ukázat novinky? true = vracející se uživatel, který je ještě neviděl; 'tip' = nový návštěvník (jen tip na nápovědu).
export function cekajiNovinky() {
  try {
    const videl = localStorage.getItem('globus-novinky');
    if (videl === NOVINKY_ID) return false;
    const vraci = ['globus-pas', 'globus-den', 'globus-nastaveni', 'globus-kviz'].some((k) => localStorage.getItem(k));
    localStorage.setItem('globus-novinky', NOVINKY_ID);
    return vraci ? true : 'tip';
  } catch {
    return false;
  }
}
