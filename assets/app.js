import { pristani, zoomNavratu, ZOOM_PRISTANI } from './pristani.js?v=fd36928f';
import { posunNaMape, sledujVyrezMapy, volnyVyrez } from './vyrez-mapy.js?v=fd36928f';
// Glóbus – atlas světa česky. Hlavní skript stránky.
import * as maplibregl from './vendor/maplibre-gl/maplibre-gl.mjs';
import { BIOMY_PRUHLEDNOST, vytvorStyl, obloha, PASTEL, PASTEL_BARVOSLEPE, PODKLADY, PODROBNA_VRSTVY, POLITICKA_DETAIL, SATELIT_DETAIL, STATY_PASMA, SVETADILY_BARVY, TEMA, VLAJKY_V_NAZVECH, ZOOM_HLAVNICH_MEST, dataUrl, VERZE_DAT, souradniceText } from './styl.js?v=fd36928f';
import { Fotky, popisFotky } from './fotky.js?v=fd36928f';
import { ALIASY, Hledani } from './hledani.js?v=fd36928f';
import { doOdkazu, htmlDiplomuTurnaje, Kviz, tabulkaTurnaje, TEMATA as KVIZ_TEMATA } from './kviz.js?v=fd36928f';
import { ZivaZeme, slunce, rocniObdobi } from './zive.js?v=fd36928f';
import { akceSCtenim, castiPrvku, ctiKratce, ctiNahlas, ctiSam, mluv, mluvJazykem, nastavCteni, nastavViditelnostTlampacu, registrujCizi, rozdelNaVety, textPrvku, tlacitkoCti, tlacitkoHlas, tlacitkoNazvu, umiCesky, umiJazyk, zopakuj, ztlum } from './hlas.js?v=fd36928f';
import { pozdravStatu } from './pozdravy.js?v=fd36928f';
import { Vypravy, VYPRAVY } from './vypravy.js?v=fd36928f';
import { Pas } from './pas.js?v=fd36928f';
import { OtazkaDne } from './denni.js?v=fd36928f';
import { Dejiny, ERY, faktaDejin, rokText } from './dejiny.js?v=fd36928f';
import { PLANETY, Planety } from './planety.js?v=fd36928f';
import { titulek } from './titulky.js?v=fd36928f';
import { pouzijRezimy, velkaPismena } from './rezimy.js?v=fd36928f';
import { aktivita, aktivniProfil, bezOdkazu, dnesKlic, hlidejPrestavku, profily, projektor, skryto, skrytaAkce, skrytaVrstva, zamcenaNastaveni, zapisAktivitu, zapisNovyStat, zapisObjevDne } from './rodice-zaklad.js?v=fd36928f';
import { SVETADILY_BARVOSLEPE, cteciRezim, faktorPisma, gestaNaMape, hlidejPripojeni, madloPanelu, nastaveni as pristupnost, pouzij as pouzijPristupnost, sipkyNaMape, slabikujPrvek, zkratky, zvetsiObrazek } from './pristupnost.js?v=fd36928f';
import { vek } from './vek.js?v=fd36928f';
import { BYLI_JSME, Denik, POPIS_DRUHU, qrKod, rozbal, zabal } from './denik.js?v=fd36928f';
import { NEJVIC_MAP, nactiMapy, navicProti, nazevMapy, novaMapa, odkazMapy, prectiOdkazMapy, stejnaMapa, ulozMapy } from './moje-mapy.js?v=fd36928f';
import { LEKCE, Skola } from './skola.js?v=fd36928f';
import { ERY_PRAVEK, Pravek } from './pravek.js?v=fd36928f';
import { Radia, pocetRadii } from './radia.js?v=fd36928f';
import { vychodZapad, vyska } from './vyska.js?v=fd36928f';
import { IKONY_POCASI, diagramPodnebi, nactiPodnebi, pocasiTed, podnebiMesta, popisPocasi, shrnutiPodnebi, typPodnebi } from './pocasi.js?v=fd36928f';
import { Pravitko, Porovnani, Skladacka, dobaCesty, oblouk, srovnaniPlochy, textPlochy, vzdalenost } from './mereni.js?v=fd36928f';
import { DOMOVY, NA_GLOBU, OBJEVUJ, STARE_POLOZKY, VZHLED, zaznamenejZacatek } from './objevuj.js?v=fd36928f';
import { vytvorOvladani } from './ovladani.js?v=fd36928f';
import { nastavUsporu, slabeZarizeni, usporny, uspornyNastaven, zvuk } from './efekty.js?v=fd36928f';
import { ZAJIMAVOSTI_VLAJEK } from './vlajky.js?v=fd36928f';
import { anglicky, jinakAnglicky } from './anglicky.js?v=fd36928f';
import { datumText, dnesniSvatky, jmenoSvatku, kalendarSvatku, kdyText, svatekStatu, svatkyBlok, svatkyOd } from './kultura.js?v=fd36928f';
import { $, h, ikonaSvg, vlna, nastavSbaleni, tlacitkoSbalit, ostrejsiNahled, popisekFotky, souborCommons } from './dom.js?v=fd36928f';
import { nastavOffline } from './offline.js?v=fd36928f';
import { Prstence } from './prstence.js?v=fd36928f';
import { KAMERY, SLUZBA } from './sluzba.js?v=fd36928f';

// Zoom, při kterém glóbus zabere asi tři čtvrtiny menšího rozměru okna.
const zoomCeleZeme = () => Math.max(0.2, Math.min(2.1, Math.log2((Math.min(innerWidth, innerHeight) * 0.37) / 81.5)));
const cislo = new Intl.NumberFormat('cs-CZ');
const naKm2 = (v) => (v < 10 ? Math.round(v * 10) / 10 : Math.round(v)); // malé státy s desetinou (Vatikán 0,4 km²)
const cislo1 = new Intl.NumberFormat('cs-CZ', { maximumFractionDigits: 1 });
const abeceda = new Intl.Collator('cs').compare;
const CESKO_BBOX = [12.0, 48.5, 18.9, 51.1];

const KONTINENT = {
  evropa: 'Evropa', asie: 'Asie', afrika: 'Afrika', severni_amerika: 'Severní Amerika',
  jizni_amerika: 'Jižní Amerika', oceanie: 'Austrálie a Oceánie', antarktida: 'Antarktida',
};
const OBLASTI = {
  '01_Evropa': { nazev: 'Evropa', koho: 'Evropu', ceho: 'Evropy', center: [18, 52], zoom: 2.9 },
  '02_Afrika': { nazev: 'Afrika', koho: 'Afriku', ceho: 'Afriky', center: [20, 2], zoom: 2.4 },
  '03_Asie': { nazev: 'Asie', koho: 'Asii', ceho: 'Asie', center: [92, 38], zoom: 2.1 },
  '04_Severni_Amerika': { nazev: 'Severní Amerika', koho: 'Severní Ameriku', ceho: 'Severní Ameriky', center: [-98, 45], zoom: 2.2 },
  '05_Jizni_Amerika': { nazev: 'Jižní Amerika', koho: 'Jižní Ameriku', ceho: 'Jižní Ameriky', center: [-60, -20], zoom: 2.4 },
  '06_Australie_a_Oceanie': { nazev: 'Austrálie a Oceánie', koho: 'Austrálii a Oceánii', ceho: 'Austrálie a Oceánie', center: [160, -18], zoom: 2.2 },
  '07_Cely_svet': { nazev: 'Celý svět', koho: 'celou Zemi', ceho: 'světa', center: [15, 20], zoom: 1.4 },
  '08_Cesko': { nazev: 'Česko', koho: 'Česko', ceho: 'Česka', center: [15.45, 49.8], zoom: 6.2 },
};
const DRUH_MISTA = {
  hl: 'Hlavní město', hl2: 'Hlavní město (druhé sídlo)', reg: 'Správní centrum', mesto: 'Velkoměsto',
  more: 'Moře, záliv nebo průliv', ocean: 'Oceán', pohori: 'Pohoří', vrchol: 'Hora', jezero: 'Jezero',
  reka: 'Řeka', poust: 'Poušť', krajina: 'Krajina', ostrov: 'Ostrov', poloostrov: 'Poloostrov', mys: 'Mys',
  vodopad: 'Vodopád', pol: 'Pól', proluka: 'Proláklina', svetadil: 'Světadíl',
  cz_kraj_mesto: 'Krajské město', cz_mesto: 'Město v Česku', np: 'Národní park', chko: 'Chráněná krajinná oblast',
  nadrz: 'Vodní nádrž nebo jezero', nizina: 'Nížina, úval nebo pánev', partner: 'Partnerské město',
};

// Vrstvy v panelu. `vrstvy` = id vrstev ve stylu, `sluzba` = fotky z internetu, `zive` = živá data,
// `nacti` = data se stáhnou až při zapnutí, `akce` = něco jiného.
const VRSTVY = [
  {
    skupina: 'Názvy a hranice', ikona: '🏷️', polozky: [
      { id: 'staty', nazev: 'Státy', vrstvy: ['staty-popisky-1', 'staty-popisky-2', 'staty-popisky-3', 'staty-popisky-4', 'male-staty'], zap: true },
      { id: 'hlavni', nazev: 'Hlavní města', vrstvy: ['hlavni-body', 'hlavni-popisky', 'hlavni-vybrane', 'hlavni2-body', 'hlavni2-popisky'], zap: true },
      { id: 'mesta', nazev: 'Další velkoměsta', vrstvy: ['mesta-body', 'mesta-popisky'], zap: false },
      { id: 'hranice', nazev: 'Hranice států', vrstvy: ['hranice'], zap: true },
      { id: 'vlajky', nazev: 'Vlajky u států', vrstvy: ['vlajky-ikony'], zap: false },
      { id: 'svetadily', nazev: 'Světadíly barevně', vrstvy: ['svetadily-barvy', 'svetadily-popisky'], zap: false },
    ],
  },
  {
    skupina: 'Česko', ikona: '🇨🇿', poznamka: 'Ukáže se po přiblížení na Česko.', polozky: [
      { id: 'umori', nazev: 'Úmoří – kam teče voda', vrstvy: ['cz-reky-umori', 'cz-klepac-bod', 'cz-klepac-popisek'], akce: 'umori', zap: false },
      { id: 'kraje', nazev: 'Kraje a města', vrstvy: ['cz-kraje-plocha', 'cz-kraje-hranice', 'cz-kraje-popisky', 'cz-mesta-body', 'cz-mesta-popisky', 'cz-mesta-body-male', 'cz-mesta-popisky-male'], zap: true },
      { id: 'hrady', nazev: 'Hrady a zámky', vrstvy: ['hrady-ikony'], nacti: 'hrady', zap: false },
      { id: 'chranene', nazev: 'Národní parky a CHKO', vrstvy: ['cz-chranene-plochy', 'cz-chranene-obrys', 'cz-chranene-popisky'], zap: false },
    ],
  },
  {
    skupina: 'Příroda', ikona: '🏞️', polozky: [
      { id: 'more', nazev: 'Názvy moří a oceánů', vrstvy: ['oceany-popisky', 'more-popisky', 'more-popisky-male'], zap: true },
      { id: 'reky', nazev: 'Řeky', vrstvy: ['reky-cary', 'reky-popisky', 'cz-reky-1', 'cz-reky-2', 'cz-reky-3', 'cz-reky-popisky', 'cz-reky-popisky-male'], zap: false },
      { id: 'jezera', nazev: 'Jezera a nádrže', vrstvy: ['jezera-plochy', 'jezera-obrys', 'jezera-popisky', 'cz-vody', 'cz-vody-popisky'], zap: false },
      {
        id: 'pohori', nazev: 'Pohoří a hory',
        vrstvy: ['pohori-plochy', 'pohori-plochy-cz', 'pohori-popisky', 'pohori-popisky-cz', 'vrcholy', 'vrcholy-male', 'cz-pohori-pasy', 'cz-pohori-popisky-1', 'cz-pohori-popisky-2', 'cz-pohori-popisky-3', 'cz-vrcholy'],
        zap: false,
      },
      { id: 'krajiny', nazev: 'Názvy krajin a pouští', vrstvy: ['krajiny-popisky', 'zajimavosti', 'cz-niziny-popisky'], zap: false },
      { id: 'ostrovy', nazev: 'Ostrovy a poloostrovy', vrstvy: ['ostrovy-popisky'], zap: false },
      { id: 'sit', nazev: 'Rovník, obratníky a síť (souřadnice)', vrstvy: ['sit-cary', 'sit-hlavni', 'sit-popisky'], zap: false },
    ],
  },
  {
    skupina: 'Zajímavosti', ikona: '⭐', polozky: [
      { id: 'zvirata', nazev: 'Zvířata světa', vrstvy: ['zvirata-ikony'], nacti: 'zvirata', zap: false },
      { id: 'jidla', nazev: 'Jídla světa', vrstvy: ['jidla-ikony', 'jidla-ikony-svet'], nacti: 'jidla', zap: false },
      { id: 'radia', nazev: 'Rádia světa – poslouchej živě', vrstvy: ['radia-body', 'radia-hraje'], nacti: 'radia', zap: false },
      { id: 'unesco', nazev: 'Památky UNESCO', vrstvy: ['unesco-ikony'], nacti: 'unesco', zap: false },
      { id: 'rekordy', nazev: 'Rekordy Země', vrstvy: ['rekordy-ikony'], nacti: 'rekordy', zap: false },
      { id: 'denik', nazev: 'Můj deník cestovatele', vrstvy: ['denik-body', 'denik-popisky'], zap: true },
      { id: 'navstivene', nazev: 'Kde jsme byli (podle deníku)', vrstvy: ['navstivene'], akce: 'navstivene', zap: false },
      { id: 'znalosti', nazev: 'Co už umím (z kvízů)', vrstvy: ['znalosti-plochy'], akce: 'znalosti', zap: false },
      { id: 'migrace', nazev: 'Stěhování zvířat', modul: 'trasy', zap: false },
      { id: 'udalosti', nazev: 'Slavné sopky a zemětřesení v historii', vrstvy: ['udalosti-ikony'], nacti: 'udalosti', zap: false },
      { id: 'desky', nazev: 'Tektonické desky', vrstvy: ['desky-cary', 'desky-popisky'], nacti: 'desky', zap: false },
      { id: 'vodopady', nazev: 'Vodopády', vrstvy: ['vodopady-body', 'vodopady-popisky'], nacti: 'vodopady', zap: false },
      { id: 'olympiady', nazev: 'Olympijské hry', vrstvy: ['olympiady-body', 'olympiady-popisky'], nacti: 'olympiady', zap: false },
      { id: 'osobnosti', nazev: 'Slavní Češi', vrstvy: ['osobnosti-body', 'osobnosti-popisky'], nacti: 'osobnosti', zap: false },
      { id: 'stanice', nazev: 'Polární stanice', vrstvy: ['stanice-body', 'stanice-popisky'], nacti: 'stanice', zap: false },
      { id: 'zoo', nazev: 'ZOO v Česku', vrstvy: ['zoo-body', 'zoo-popisky'], nacti: 'zoo', zap: false },
      { id: 'zeleznice', nazev: 'Železnice Česka', vrstvy: ['zeleznice-cary', 'zeleznice-prazce', 'zeleznice-nadrazi', 'zeleznice-nadrazi-popisky'], nacti: 'zeleznice', zap: false },
      { id: 'okresy', nazev: 'Okresy a staré SPZ', vrstvy: ['okresy-plochy', 'okresy-hranice', 'okresy-popisky', 'okresy-mesta', 'okresy-mesta-popisky'], nacti: 'okresy', zap: false },
      { id: 'zeme', nazev: 'Čechy, Morava a Slezsko', vrstvy: ['zeme-plochy', 'zeme-hranice', 'zeme-popisky'], nacti: 'zeme', zap: false },
      { id: 'cyklostezky', nazev: 'Cyklostezky', vrstvy: ['cyklo-cary', 'cyklo-popisky'], nacti: 'cyklostezky', zap: false },
      { id: 'povesti', nazev: 'Pověsti a báje', modul: 'povesti', zap: false },
      { id: 'vynalezy', nazev: 'Vynálezy', modul: 'vynalezy', zap: false },
      { id: 'ohrozena', nazev: 'Ohrožená zvířata', modul: 'ohrozena', zap: false },
      { id: 'nastroje', nazev: 'Hudební nástroje světa (se zvukem)', modul: 'nastroje', zap: false },
      { id: 'vylety', nazev: 'Jeskyně a rozhledny Česka', modul: 'vylety', zap: false },
      { id: 'sopky', nazev: 'Činné sopky světa', modul: 'sopky', zap: false },
      { id: 'stavby', nazev: 'Nejvyšší stavby světa', modul: 'stavby', zap: false },
      { id: 'mosty', nazev: 'Mosty a tunely světa', modul: 'mosty', zap: false },
      { id: 'parky', nazev: 'Národní parky světa', modul: 'parky', zap: false },
      { id: 'koruna', nazev: 'Koruna Země – nejvyšší hory světadílů', modul: 'koruna', zap: false },
      { id: 'pouste', nazev: 'Pouště světa', modul: 'pouste', zap: false },
      // Vlastní id (modul se jmenuje jezera): dřív stejné id jako „Jezera a nádrže“ – přepínač i hledání jezera zapínaly tuhle vrstvu.
      { id: 'jezeraSveta', nazev: 'Jezera světa – největší, nejhlubší i nejpodivnější', modul: 'jezera', zap: false },
      { id: 'meteority', nazev: 'Meteority a krátery', modul: 'meteority', zap: false },
      { id: 'kosmodromy', nazev: 'Kosmodromy – odkud startují rakety', modul: 'kosmodromy', zap: false },
      { id: 'observatore', nazev: 'Hvězdárny a observatoře', modul: 'observatore', zap: false },
      { id: 'jeskyne', nazev: 'Jeskyně světa', modul: 'jeskyne', zap: false },
      { id: 'kanony', nazev: 'Kaňony a soutěsky', modul: 'kanony', zap: false },
      { id: 'ledovce', nazev: 'Ledovce světa', modul: 'ledovce', zap: false },
      { id: 'velkeOstrovy', nazev: 'Největší ostrovy světa', modul: 'velkeOstrovy', zap: false },
      { id: 'moreOceany', nazev: 'Moře a oceány', modul: 'moreOceany', zap: false },
      { id: 'prehradyCesko', nazev: 'Přehrady a rybníky Česka', modul: 'prehradyCesko', zap: false },
      { id: 'zvirataCesko', nazev: 'Zvířata Česka', modul: 'zvirataCesko', zap: false },
      { id: 'slavneStavby', nazev: 'Slavné stavby světa', modul: 'slavneStavby', zap: false },
      { id: 'muzeaDeti', nazev: 'Muzea pro děti', modul: 'muzeaDeti', zap: false },
      { id: 'panovnici', nazev: 'Panovníci Česka', modul: 'panovnici', zap: false },
      { id: 'zemedelstvi', nazev: 'Co se kde pěstuje', modul: 'zemedelstvi', zap: false },
      { id: 'dobroty', nazev: 'Dobroty z Česka', modul: 'dobroty', zap: false },
      { id: 'lazne', nazev: 'Lázně Česka', modul: 'lazne', zap: false },
      { id: 'technika', nazev: 'Technické památky Česka', modul: 'technika', zap: false },
      { id: 'vyroba', nazev: 'Co se vyrábí v Česku', modul: 'vyroba', zap: false },
      { id: 'stromy', nazev: 'Stromy roku', modul: 'stromy', zap: false },
      { id: 'velkamesta', nazev: 'Památky velkých měst', modul: 'velkamesta', zap: false },
      { id: 'snidane', nazev: 'Odkud je moje snídaně?', modul: 'snidane', zap: false },
      { id: 'rostliny', nazev: 'Rostliny světa', modul: 'rostliny', zap: false },
      { id: 'rostlinyCesko', nazev: 'Vzácné rostliny Česka', modul: 'rostlinyCesko', zap: false },
      { id: 'divyPrirody', nazev: 'Divy přírody', modul: 'divyPrirody', zap: false },
      { id: 'gejziry', nazev: 'Gejzíry a horké prameny', modul: 'gejziry', zap: false },
      { id: 'solnaJezera', nazev: 'Solná jezera a pláně', modul: 'solnaJezera', zap: false },
      { id: 'majaky', nazev: 'Majáky světa', modul: 'majaky', zap: false },
      { id: 'orloje', nazev: 'Orloje a slavné hodiny', modul: 'orloje', zap: false },
      { id: 'trojmezi', nazev: 'Trojmezí – kde se potkávají tři státy', modul: 'trojmezi', zap: false },
      { id: 'sporty', nazev: 'Odkud jsou sporty', modul: 'sporty', zap: false },
      { id: 'hracky', nazev: 'Odkud jsou hry a hračky', modul: 'hracky', zap: false },
      { id: 'starovek', nazev: 'Dávné civilizace', modul: 'starovek', zap: false },
      { id: 'nejstarsiMesta', nazev: 'Nejstarší města světa', modul: 'nejstarsiMesta', zap: false },
      { id: 'mestaNaVode', nazev: 'Města na vodě', modul: 'mestaNaVode', zap: false },
      { id: 'lode', nazev: 'Slavné lodě a vraky', modul: 'lode', zap: false },
      { id: 'rekordniZvirata', nazev: 'Rekordní zvířata', modul: 'rekordniZvirata', zap: false },
      { id: 'barevnaMista', nazev: 'Barevná místa Země', modul: 'barevnaMista', zap: false },
      { id: 'pravekLide', nazev: 'Naleziště pravěkých lidí', modul: 'pravekLide', zap: false },
      { id: 'ostrovyZvirat', nazev: 'Ostrovy zvláštních zvířat', modul: 'ostrovyZvirat', zap: false },
      { id: 'knihy', nazev: 'Místa ze slavných knih', modul: 'knihy', zap: false },
      { id: 'lesy', nazev: 'Lesy a pralesy', modul: 'lesy', zap: false },
      { id: 'letiste', nazev: 'Letiště', modul: 'letiste', zap: false },
      { id: 'rozhledny', nazev: 'Rozhledny Česka', modul: 'rozhledny', zap: false },
      { id: 'proudy', nazev: 'Mořské proudy', modul: 'proudy', zap: false },
      { id: 'vyska', nazev: 'Výšková mapa (barvy podle výšky a hloubky)', vrstvy: ['vyska-barvy'], zap: false },
      { id: 'mestaKruhy', nazev: 'Města Česka podle počtu obyvatel', modul: 'mestaKruhy', zap: false },
      { id: 'jazykoveRodiny', nazev: 'Jazykové rodiny (příbuzné jazyky)', modul: 'jazykoveRodiny', zap: false },
      { id: 'objevene', nazev: 'Moje objevené státy (z pasu)', vrstvy: ['pas-objevene'], akce: 'objevene', zap: false },
    ],
  },
  {
    skupina: 'Krajiny a podnebí', ikona: '🌡️', poznamka: '🎨 = barví státy – najednou jde zapnout jen jedny barvy.', polozky: [
      { id: 'biomy', nazev: 'Přírodní krajiny', vrstvy: ['biomy-plochy', 'biomy-popisky'], nacti: 'biomy', zap: false },
      { id: 'pasy', nazev: 'Teplotní pásy', vrstvy: ['pasy-plochy', 'pasy-popisky'], zap: false },
      { id: 'pocasi', nazev: 'Počasí teď (hlavní města)', vrstvy: ['pocasi-ikony'], akce: 'pocasi', zap: false },
    ],
  },
  {
    skupina: 'Živá Země', ikona: '🌋', poznamka: 'Data se načítají živě z internetu. Co znamenají barvy, ukáže legenda vlevo dole.', polozky: [
      { id: 'noc', nazev: 'Den a noc (stroj času)', vrstvy: ['noc', 'noc-svetla', 'slunce'], zive: 'noc', zap: false },
      { id: 'pasma', nazev: 'Časová pásma a čas', vrstvy: ['pasma-plochy', 'pasma-cary', 'pasma-popisky'], zive: 'pasma', zap: false },
      { id: 'zemetreseni', nazev: 'Zemětřesení za 7 dní', vrstvy: ['zemetreseni'], zive: 'zemetreseni', zap: false },
      { id: 'iss', nazev: 'Vesmírná stanice ISS', vrstvy: ['iss', 'iss-draha'], zive: 'iss', zap: false },
      { id: 'zare', nazev: 'Polární záře teď', vrstvy: ['zare'], zive: 'zare', zap: false },
      { id: 'vitr', nazev: 'Vítr teď (animace)', modul: 'vitr', zap: false },
      { id: 'radar', nazev: 'Srážky – radar', modul: 'radar', zap: false },
      { id: 'snih', nazev: 'Kde leží sníh', modul: 'snih', zap: false },
      { id: 'letadla', nazev: SLUZBA ? 'Letadla – letový provoz (živě)' : 'Letový provoz (ukázka)', modul: 'letadla', zap: false },
      ...(KAMERY ? [{ id: 'kamery', nazev: 'Webkamery (živě)', modul: 'kamery', zap: false }] : []),
    ],
  },
  {
    skupina: 'Cestuj časem a vesmírem', ikona: '⏳', poznamka: 'Tyhle přepnou celý glóbus – zpátky vede tlačítko „🌍 Zpět“.', polozky: [
      { id: 'dejiny', nazev: '📜 Mapy minulosti (od Římanů po dnešek)', akce: 'dejiny', rezim: true, zap: false },
      { id: 'planety', nazev: '🪐 Sluneční soustava místo Země', akce: 'planety', rezim: true, zap: false },
      { id: 'pravek', nazev: '🦕 Pravěká Země a dinosauři', akce: 'pravek', rezim: true, zap: false },
    ],
  },
  {
    skupina: 'Fotky z okolí', ikona: '📷', poznamka: 'Objeví se po přiblížení na město nebo krajinu.', polozky: [
      { id: 'commons', nazev: 'Fotky z Wikimedia Commons', sluzba: 'commons', zap: false },
      { id: 'wiki', nazev: 'Zajímavá místa z Wikipedie', sluzba: 'wiki', zap: false },
      { id: 'inat', nazev: 'Zvířata a rostliny (iNaturalist)', sluzba: 'inat', zap: false },
    ],
  },
  {
    skupina: '3D', ikona: '⛰️', polozky: [
      { id: 'teren', nazev: 'Hory ve 3D (terén)', akce: 'teren', zap: false },
    ],
  },
];
const VRSTVA = Object.fromEntries(VRSTVY.flatMap((s) => s.polozky).map((v) => [v.id, v]));

// Tematické mapy (obarvení států podle údaje) – logika je dál u počasí.
const JAZYKY_HLAVNI = ['angličtina', 'španělština', 'francouzština', 'arabština', 'portugalština', 'ruština', 'němčina', 'čínština'];
// Podnebí do tematických map: hodnota hlavního města státu (průměry 2001–2025, NASA POWER).
const teplotaMesice = (mesic) => (s, id, mesta) => (s.stat ? podnebiMesta(mesta, id)?.t?.[mesic] ?? null : null);
const TRIDY_TEPLOT = [[-10, '#3b4cc0', 'pod −10 °C'], [0, '#6f91f2', '−10 až 0 °C'], [10, '#b5d1f7', '0 až 10 °C'],
  [20, '#f6d8a8', '10 až 20 °C'], [25, '#f3a36b', '20 až 25 °C'], [Infinity, '#d1493b', 'přes 25 °C']];
const TRIDY_OBYVATEL = [[1e6, '#e8f4ff', 'do 1 milionu'], [5e6, '#bfe0ff', '1 až 5 milionů'], [20e6, '#8cc5f5', '5 až 20 milionů'], [50e6, '#5aa3e6', '20 až 50 milionů'],
  [100e6, '#327fcf', '50 až 100 milionů'], [300e6, '#1d59a8', '100 až 300 milionů'], [Infinity, '#0f3375', 'víc než 300 milionů']];
// Obyvatelé v čase (I042): vybraný rok (index do data/obyvatele_roky.json, null = nejnovější) a posuvník v legendě.
let rokObyvatelIndex = null;
const indexRokuObyvatel = (d) => rokObyvatelIndex ?? Math.max(0, (d?.roky?.length || 1) - 1);
const rokObyvatel = (d) => d?.roky?.[indexRokuObyvatel(d)] ?? 2024;
function posuvnikRokuObyvatel(d) {
  if (!d?.roky?.length) return null;
  const vystup = h('strong', { class: 'tema-rok-hodnota' }, String(rokObyvatel(d)));
  const r = h('input', { type: 'range', class: 'tema-rok', min: 0, max: d.roky.length - 1, step: 1, value: indexRokuObyvatel(d), 'aria-label': 'Rok' });
  r.addEventListener('input', () => { vystup.textContent = String(d.roky[Number(r.value)]); });
  // Přebarvit až po puštění posuvníku (na iPadu by se jinak mapa přebarvovala při každém posunu prstu).
  r.addEventListener('change', () => { rokObyvatelIndex = Number(r.value); nastavTema('obyvatelCas'); });
  return h('label', { class: 'tema-rok-obal' }, 'Rok: ', vystup, r);
}
const TEMATA_MAPY = {
  zadne: { nazev: 'Žádná – běžná mapa' },
  teplota1: {
    nazev: 'Teplota v lednu', popis: 'Průměrná lednová teplota v hlavním městě – u nás je zima, na jihu léto.',
    nacti: () => nactiPodnebi(data), hodnota: teplotaMesice(0), tridy: TRIDY_TEPLOT,
  },
  teplota7: {
    nazev: 'Teplota v červenci', popis: 'Průměrná červencová teplota v hlavním městě – u nás léto, na jihu zima.',
    nacti: () => nactiPodnebi(data), hodnota: teplotaMesice(6), tridy: TRIDY_TEPLOT,
  },
  srazky: {
    nazev: 'Srážky za rok', popis: 'Kolik za rok naprší v hlavním městě (v milimetrech).',
    nacti: () => nactiPodnebi(data),
    hodnota: (s, id, mesta) => { const p = s.stat ? podnebiMesta(mesta, id)?.p : null; return p ? p.reduce((a, b) => a + b, 0) : null; },
    tridy: [[250, '#f2deb0', 'méně než 250 mm – poušť'], [500, '#e3cf86', '250 až 500 mm'], [1000, '#a6d38e', '500 až 1 000 mm'],
      [2000, '#55b28a', '1 000 až 2 000 mm'], [Infinity, '#2a7b8c', 'víc než 2 000 mm']],
  },
  // Lesy (I017): podíl lesa na souši státu – Světová banka podle FAO (CC BY 4.0), data/lesnatost.json z tools/build_lesnatost.py.
  lesy: {
    nazev: 'Lesy', popis: 'Kolik procent souše státu pokrývá les (údaje Světové banky a FAO). Česko má lesy asi na třetině území.',
    nacti: () => data('lesnatost.json'), hodnota: (s, id, d) => d?.staty?.[id] ?? null,
    tridy: [[5, '#f1e9c8', 'méně než 5 % – skoro bez lesů'], [15, '#d5e6a8', '5 až 15 %'], [30, '#a3d08a', '15 až 30 %'], [45, '#68b96d', '30 až 45 %'],
      [60, '#36955a', '45 až 60 %'], [Infinity, '#1b6540', 'víc než 60 % – samý les']],
  },
  hustota: {
    nazev: 'Hustota zalidnění', popis: 'Kolik lidí žije průměrně na 1 km².', hodnota: (s) => (s.obyvatel && s.rozloha ? s.obyvatel / s.rozloha : null),
    tridy: [[10, '#fff3c4', 'méně než 10'], [25, '#ffe08a', '10 až 25'], [50, '#ffc35c', '25 až 50'], [100, '#ff9a4a', '50 až 100'],
      [200, '#f2683c', '100 až 200'], [500, '#d63f34', '200 až 500'], [Infinity, '#8f1d2c', 'víc než 500']],
  },
  obyvatel: {
    nazev: 'Počet obyvatel', popis: 'Kolik lidí v zemi žije.', hodnota: (s) => s.obyvatel || null, tridy: TRIDY_OBYVATEL,
  },
  obyvatelCas: {
    nazev: 'Obyvatelé v čase (1960–2024)',
    popis: (d) => `Kolik lidí žilo v roce ${rokObyvatel(d)} v každém státě (Světová banka). Posuň rok a uvidíš, jak rostla Afrika a Asie.`,
    nacti: () => data('obyvatele_roky.json'),
    hodnota: (s, id, d) => { const v = d?.staty?.[id]?.[indexRokuObyvatel(d)]; return v == null ? null : v * 1e6; },
    tridy: TRIDY_OBYVATEL, ovladani: posuvnikRokuObyvatel,
  },
  rozloha: {
    nazev: 'Rozloha', popis: 'Jak velké území stát zabírá.', hodnota: (s) => s.rozloha || null,
    tridy: [[10e3, '#effae6', 'do 10 tisíc km²'], [100e3, '#cdeebb', '10 až 100 tisíc km²'], [500e3, '#9fd98a', '100 až 500 tisíc km²'],
      [1e6, '#6cbf5e', '0,5 až 1 milion km²'], [3e6, '#3f9c43', '1 až 3 miliony km²'], [Infinity, '#1d6b2c', 'víc než 3 miliony km²']],
  },
  jazyky: {
    nazev: 'Jazyky', popis: 'Který velký světový jazyk je ve státě úřední (když jich je víc, ten, kterým tam mluví víc lidí).',
    kategorie: (s) => (s.jazyky || []).map((j) => (j === 'Putonghua' ? 'čínština' : j)).find((j) => JAZYKY_HLAVNI.includes(j)) || 'jiný jazyk',
    barvy: {
      angličtina: '#e4572e', španělština: '#f3a712', francouzština: '#4c6ef5', arabština: '#2a9d8f', portugalština: '#8ac926',
      ruština: '#9b5de5', němčina: '#5c677d', čínština: '#d62828', 'jiný jazyk': '#e2dccf',
    },
  },
  pisma: {
    nazev: 'Písma světa', popis: 'Jakým písmem se ve státě píše – většina světa latinkou jako my, ale i azbukou, arabským písmem nebo čínskými znaky.',
    nacti: () => import('./jmena-statu.js?v=fd36928f').then((m) => m.pismoStatu),
    kategorie: (s, id, pismoStatu) => (s.stat ? pismoStatu(id)?.[3] || 'latinka' : null),
    barvy: {
      latinka: '#e2dccf', azbuka: '#9b5de5', 'arabské písmo': '#2a9d8f', 'čínské znaky': '#d62828', 'japonské písmo': '#ff6b6b',
      'korejský hangul': '#f3a712', 'indická písma': '#ff9f1c', 'písma jihovýchodní Asie': '#8ac926', 'řecké písmo': '#4c6ef5',
      'hebrejské písmo': '#5c677d', 'gruzínské a arménské písmo': '#c77dff', 'etiopské písmo': '#a68a64',
    },
  },
  // Mistrovství světa ve fotbale (G072): tituly do roku 2026 včetně a státy, které mistrovství pořádaly.
  fotbal: {
    nazev: 'Mistrovství světa ve fotbale',
    popis: 'Kdo se stal mistrem světa a kolikrát. Brazílie vyhrála pětkrát – nejvíc ze všech, Anglie (Spojené království) jednou v roce 1966. Naposledy, v roce 2026, vyhrálo Španělsko. Modré státy mistrovství pořádaly.',
    kategorie: (s, id) => (s.stat ? ({ BRA: '5× mistr světa', DEU: '4× mistr světa', ITA: '4× mistr světa', ARG: '3× mistr světa', FRA: '2× mistr světa', URY: '2× mistr světa', ESP: '2× mistr světa', GBR: '1× mistr světa' }[id]
      || (['CHE', 'SWE', 'CHL', 'MEX', 'USA', 'KOR', 'JPN', 'ZAF', 'RUS', 'QAT', 'CAN'].includes(id) ? 'pořádal mistrovství' : null)) : null),
    barvy: { '5× mistr světa': '#c92a2a', '4× mistr světa': '#f76707', '3× mistr světa': '#f59f00', '2× mistr světa': '#fcc419', '1× mistr světa': '#ffec99', 'pořádal mistrovství': '#74c0fc' },
  },
  euro: {
    nazev: 'Kde se platí eurem', popis: 'Euro používá přes 20 evropských zemí – Česko zatím ne.',
    kategorie: (s) => ((s.meny || []).includes('euro') ? 'platí se eurem' : 'jiná měna'),
    barvy: { 'platí se eurem': '#2b6fd6', 'jiná měna': '#e2dccf' },
  },
  jizda: {
    nazev: 'Kde se jezdí vlevo', popis: 'Ve Velké Británii, Japonsku nebo Austrálii jezdí auta po levé straně silnice.',
    kategorie: (s, id, jizda) => (jizda[id] === 'L' ? 'jezdí se vlevo' : jizda[id] === 'P' ? 'jezdí se vpravo' : null),
    barvy: { 'jezdí se vlevo': '#e4572e', 'jezdí se vpravo': '#cfd8e3' },
  },
  // ---- třetí stovka (201–213)
  meny: {
    nazev: 'Měny světa', popis: 'Jakými penězi se kde platí – stejná barva = stejný druh peněz (dolarů je na světě víc druhů).',
    kategorie: (s) => {
      const m = (s.meny || [])[0] || '';
      if (!m) return null;
      return /euro/.test(m) ? 'euro' : /dolar|dollar/i.test(m) ? 'dolar' : /frank/.test(m) ? 'frank' : /peso/.test(m) ? 'peso' : /libra/.test(m) ? 'libra'
        : /rupi/.test(m) ? 'rupie' : /koruna/.test(m) ? 'koruna' : /dinár/.test(m) ? 'dinár' : /rubl/.test(m) ? 'rubl' : /jüan|jen$|won/.test(m) ? 'jüan, jen a won' : 'jiná měna';
    },
    barvy: { euro: '#2b6fd6', dolar: '#2f9e44', frank: '#ae3ec9', peso: '#f08c00', libra: '#c92a2a', rupie: '#e8590c', koruna: '#1098ad', dinár: '#5f3dc4',
      rubl: '#868e96', 'jüan, jen a won': '#d6336c', 'jiná měna': '#e2dccf' },
  },
  zasuvky: {
    nazev: 'Zásuvky ve světě', popis: 'Jaké zásuvky v zemi mají. U nás je typ E – do britské nebo americké zásuvky je potřeba redukce.',
    kategorie: (s, id) => (s.stat ? ZASUVKY[id] || 'různé nebo smíšené' : null),
    barvy: { 'C/E/F – jako u nás': '#1c7ed6', 'G – britská': '#e03131', 'A/B – americká': '#2f9e44', 'I – australská a čínská': '#f59f00', 'J – švýcarská': '#ae3ec9',
      'L – italská': '#0ca678', 'K – dánská': '#d6336c', 'H – izraelská': '#5f3dc4', 'N – brazilská': '#66a80f', 'D/M – indická a jihoafrická': '#e8590c', 'různé nebo smíšené': '#e2dccf' },
  },
  more: {
    nazev: 'Moře, nebo vnitrozemí', popis: 'Které státy mají moře a které jsou ze všech stran obklopené souší – jako Česko.',
    kategorie: (s, id) => (!s.stat ? null : !VNITROZEMSKE.has(id) ? '🌊 má moře' : DVAKRAT_VNITROZEMSKE.has(id) ? '🏔️ bez moře – i sousedé bez moře' : '🏔️ bez moře'),
    barvy: { '🌊 má moře': '#4dabf7', '🏔️ bez moře': '#e8a33d', '🏔️ bez moře – i sousedé bez moře': '#c2410c' },
  },
  hory: {
    nazev: 'Nejvyšší hora státu', popis: 'Jak vysoká je nejvyšší hora v každém státě (u nás Sněžka, 1 603 m).', hodnota: (s) => s.vrchol?.vyska ?? null,
    tridy: [[500, '#f1f8e9', 'do 500 m'], [1000, '#d7ecc0', '500 až 1 000 m'], [2000, '#b5d98f', '1 000 až 2 000 m'], [3000, '#c9a86a', '2 000 až 3 000 m'],
      [4000, '#a77b45', '3 000 až 4 000 m'], [6000, '#7d5530', '4 000 až 6 000 m'], [Infinity, '#ffffff', 'víc než 6 000 m (Himálaj, Andy…)']],
  },
  vetsiNezCesko: {
    nazev: 'Kolikrát větší než Česko', popis: 'Porovnání rozlohy s Českem (Česko = 1).', hodnota: (s) => (s.rozloha && stav.info.CZE?.rozloha ? s.rozloha / stav.info.CZE.rozloha : null),
    tridy: [[0.5, '#f3f0ff', 'menší než polovina Česka'], [1, '#d0bfff', 'menší než Česko'], [2, '#b197fc', '1× až 2× větší'], [10, '#9775fa', '2× až 10× větší'],
      [100, '#7048e8', '10× až 100× větší'], [Infinity, '#4c2a85', 'víc než 100× větší (Rusko, Kanada…)']],
  },
  hraniceOdCeska: {
    nazev: 'Kolik hranic od Česka', popis: 'Kolik hranic bys přejel/a, než se z Česka dostaneš do státu po souši (bez lodi a letadla).',
    nacti: () => vzdalenostiOdCeska(), hodnota: (s, id, vzd) => (s.stat ? vzd.get(id) ?? 99 : null),
    tridy: [[1, '#d6336c', 'Česko'], [2, '#f76707', 'sousedé Česka – 1 hranice'], [3, '#fab005', '2 hranice'], [4, '#82c91e', '3 hranice'],
      [6, '#20c997', '4 až 5 hranic'], [99, '#339af0', '6 a víc hranic'], [Infinity, '#dee2e6', 'jen přes moře']],
  },
  sousede: {
    nazev: 'Počet sousedů', popis: 'S kolika státy má stát společnou hranici na souši (Česko má 4).',
    hodnota: (s) => (s.stat ? (s.sousede || []).filter((x) => stav.info[x]?.stat).length : null),
    tridy: [[1, '#a5d8ff', 'žádný – ostrov'], [2, '#ffec99', '1 soused'], [4, '#ffd43b', '2 až 3 sousedé'], [6, '#fab005', '4 až 5 sousedů'], [9, '#f76707', '6 až 8 sousedů'],
      [Infinity, '#c92a2a', '9 a víc (Čína, Rusko, Brazílie…)']],
  },
  slavi: {
    nazev: 'Kde se dnes slaví', popis: (dnes) => (dnes.size ? 'Státy, kde je dnes svátek nebo významný den.' : 'Dnes podle našeho kalendáře nikde velký svátek není.'),
    nacti: () => new Set(dnesniSvatky().flatMap((x) => x.s.staty || [])), kategorie: (s, id, dnes) => (s.stat ? (dnes.has(id) ? '🎉 dnes se tu slaví' : 'obyčejný den') : null),
    barvy: { '🎉 dnes se tu slaví': '#f783ac', 'obyčejný den': '#e2dccf' },
  },
  obdobi: {
    nazev: 'Roční období právě teď', popis: 'Když je u nás zima, na jižní polokouli je léto. V tropech je teplo pořád.',
    kategorie: (s) => (s.stat && s.bbox ? obdobiTed((s.bbox[1] + s.bbox[3]) / 2) : null),
    barvy: { '❄️ zima': '#a5d8ff', '🌱 jaro': '#b2f2bb', '☀️ léto': '#ffd43b', '🍂 podzim': '#ffa94d', '🌴 tropy – pořád teplo': '#63e6be' },
  },
  delkaDne: {
    nazev: 'Jak dlouhý je dnes den', popis: 'Kolik hodin dnes svítí Slunce (v půlce státu). U nás v zimě kolem 8 hodin, v létě skoro 16.',
    hodnota: (s) => (s.stat && s.bbox ? delkaDneDnes((s.bbox[1] + s.bbox[3]) / 2) : null),
    tridy: [[8, '#1b2a4a', 'méně než 8 hodin'], [10, '#364fc7', '8 až 10 hodin'], [12, '#748ffc', '10 až 12 hodin'], [14, '#ffe066', '12 až 14 hodin'],
      [16, '#fcc419', '14 až 16 hodin'], [Infinity, '#f08c00', 'víc než 16 hodin']],
  },
  hodiny: {
    nazev: 'Kolik je tam teď hodin', popis: 'Podle hodin v hlavním městě – kde děti spí, snídají nebo jsou ve škole.',
    kategorie: (s) => {
      if (!s.stat || !s.tz) return null;
      const hod = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: s.tz }).format(new Date()));
      return hod < 6 || hod >= 22 ? '🌙 noc – spí se' : hod < 12 ? '🌅 dopoledne' : hod < 18 ? '☀️ odpoledne' : '🌆 večer';
    },
    barvy: { '🌙 noc – spí se': '#364fc7', '🌅 dopoledne': '#ffd8a8', '☀️ odpoledne': '#ffd43b', '🌆 večer': '#e8590c' },
  },
  // Kde už je zítra (časová pásma a datová hranice): datum v hlavním městě proti datu v tomhle zařízení.
  // Na Silvestra tak mapa ukáže, kde už slaví Nový rok.
  zitra: {
    nazev: 'Kde už je zítra?',
    popis: () => {
      const d = new Date();
      return d.getMonth() === 11 && d.getDate() === 31
        ? 'Silvestr! Kde už je zítra, tam už slaví Nový rok 🎆 – první jsou ostrovy v Tichém oceánu. Podle hodin v hlavním městě.'
        : 'Země se otáčí, a tak na východě začíná nový den dřív. Podle hodin v hlavním městě – za datovou hranicí v Tichém oceánu se datum mění.';
    },
    kategorie: (s) => {
      if (!s.stat || !s.tz) return null;
      const den = (o = {}) => new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', ...o }).format(new Date());
      const tam = den({ timeZone: s.tz });
      const tady = den();
      return tam > tady ? '🌅 už je zítra' : tam < tady ? '🌙 ještě je včera' : '📅 je dnes jako u nás';
    },
    barvy: { '🌅 už je zítra': '#f59f00', '📅 je dnes jako u nás': '#4dabf7', '🌙 ještě je včera': '#7048e8' },
  },
  pasma: {
    nazev: 'Víc časových pásem', popis: 'Velké státy mají víc časových pásem – v Rusku je jich 11!',
    kategorie: (s) => (s.stat ? (s.tz_vic ? '🕐🕒 víc časových pásem' : '🕐 jedno časové pásmo') : null),
    barvy: { '🕐🕒 víc časových pásem': '#7048e8', '🕐 jedno časové pásmo': '#e2dccf' },
  },
  // Slavné sporty států (z jmena-statu.js – jen státy, u kterých glóbus sport zná; podle prvního sportu v řádku).
  sport: {
    nazev: 'Ve kterém sportu jsou slavní',
    popis: 'Kanada a Česko v hokeji, Brazílie ve fotbale, Indie v kriketu, Keňa v běhu… Barevně jsou státy, u kterých glóbus sport zná – víc najdeš v kartě státu v řádku „Ve sportu“.',
    nacti: () => import('./jmena-statu.js?v=fd36928f').then((m) => m.SPORT_STATU),
    kategorie: (s, id, sporty) => {
      const x = s.stat && sporty?.[id]?.[0];
      if (!x) return null;
      const e = [...x][0];
      return { '🏒': 'lední hokej', '⚽': 'fotbal', '🏀': 'basketbal', '🏏': 'kriket', '🏃': 'běh', '⛷': 'zimní sporty', '⛸': 'zimní sporty', '🥋': 'bojové sporty',
        '🥊': 'bojové sporty', '🤼': 'bojové sporty', '⚾': 'baseball', '🏉': 'ragby' }[e] || 'jiné sporty';
    },
    barvy: { 'lední hokej': '#1c7ed6', fotbal: '#2f9e44', basketbal: '#f76707', kriket: '#ae3ec9', 'běh': '#fab005', 'zimní sporty': '#91a7ff', 'bojové sporty': '#e03131',
      baseball: '#a0522d', ragby: '#0ca678', 'jiné sporty': '#868e96' },
  },
  // Letní čas (I026): stát posouvá hodiny, když má jeho časové pásmo v lednu a v červenci jiný posun (počítá prohlížeč).
  letniCas: {
    nazev: 'Kde se mění čas (letní čas)',
    popis: 'V Česku a ve většině Evropy se na jaře posouvají hodiny o hodinu dopředu a na podzim zpátky. Kolem rovníku je den pořád skoro stejně dlouhý – tam se čas neposouvá. Na jižní polokouli je letní čas v našich zimních měsících.',
    kategorie: (s) => (s.stat && s.tz ? (meniCas(s.tz) ? '⏰ posouvá hodiny' : '🕐 čas se nemění') : null),
    barvy: { '⏰ posouvá hodiny': '#f08c00', '🕐 čas se nemění': '#e2dccf' },
  },
  chyby: {
    nazev: 'Moje chyby v kvízech', popis: 'Státy, které se ti v kvízech (státy, vlajky, obrysy) pletou nejvíc. Ty si procvič!',
    nacti: () => window.globus.kviz?.chybyDb || {},
    hodnota: (s, id, db) => (s.stat ? ['staty', 'vlajky', 'siluety'].reduce((n, t) => n + (db[t]?.[id] || 0), 0) : null),
    tridy: [[1, '#e9f5e9', 'bez chyb'], [2, '#ffd8a8', '1 chyba'], [4, '#ff922b', '2 až 3 chyby'], [Infinity, '#e03131', '4 a víc – procvič!']],
  },
};
// Zásuvky (převažující typ podle IEC); státy, kde se používá víc typů, zůstanou „různé nebo smíšené“.
// Hlavní města se zvláštností (A069): víc sídel, žádné úřední, nebo hlavní město není to největší a nejznámější.
// Sporná území (G070): krátce a neutrálně, kdo je uznává – ukáže se v kartě pod druhem území.
const POZNAMKY_UZEMI = {
  TWN: 'Tchaj-wan má vlastní vládu, peníze i armádu. Jako samostatný stát ho ale uznává jen málo zemí – Čína ho považuje za svou součást.',
  KOS: 'Kosovo vyhlásilo nezávislost v roce 2008. Uznává ho zhruba polovina států světa (i Česko), Srbsko ne.',
  SAH: 'O Západní Saharu se přou Maroko a hnutí Polisario. Většinu území spravuje Maroko.',
  PSX: 'Palestinu tvoří Západní břeh Jordánu a pásmo Gazy. Za stát ji uznává většina zemí světa, ne však všechny.',
  CYN: 'Severní Kypr se oddělil v roce 1983. Jako stát ho uznává jen Turecko, ostatní ho berou jako část Kypru.',
  SOL: 'Somaliland si od roku 1991 vládne sám, většina států ho ale nepovažuje za samostatný stát.',
};
const POZNAMKY_HLAVNI = {
  NLD: 'Hlavní město je Amsterdam, ale vláda, parlament i král sídlí v Haagu.',
  BOL: 'Podle ústavy je hlavním městem Sucre, vláda a parlament ale sídlí v La Pazu – nejvýš položeném sídle vlády na světě (3 640 m).',
  ZAF: 'Tři hlavní města: v Pretorii sídlí vláda, v Kapském Městě parlament a v Bloemfonteinu nejvyšší odvolací soud.',
  MYS: 'Hlavní město je Kuala Lumpur, úřady vlády se ale přestěhovaly do nového města Putrajaya.',
  LKA: 'Parlament sídlí ve městě Šrí Džajavardanapura Kotte, největší město a přístav je Kolombo.',
  CIV: 'Hlavním městem je od roku 1983 Yamoussoukro, většina úřadů a velvyslanectví ale zůstala v Abidžanu.',
  TZA: 'Hlavní město je Dodoma. Největší město a přístav je Dar es Salaam, kde dlouho sídlila i vláda.',
  BEN: 'Hlavní město je Porto Novo, vláda ale sídlí v Cotonou.',
  CHL: 'Hlavní město je Santiago, parlament ale zasedá v přístavu Valparaíso.',
  SWZ: 'Vláda sídlí v Mbabane, král a parlament v Lobambě.',
  CHE: 'Švýcarsko úředně hlavní město nemá – Bern je „spolkové město“, kde sídlí vláda a parlament.',
  NRU: 'Nauru úředně hlavní město nemá – úřady sídlí v obvodu Yaren.',
  IDN: 'Indonésie staví na ostrově Borneo nové hlavní město Nusantara – úřady se tam mají postupně přestěhovat.',
  EGY: 'Kousek od Káhiry vyrostlo Nové administrativní hlavní město, kam se stěhují ministerstva.',
  AUS: 'Ne Sydney! Canberru postavili jako nové hlavní město, aby se nepřely Sydney a Melbourne.',
  TUR: 'Ne Istanbul – ten je největší, ale hlavním městem je od roku 1923 Ankara.',
  CAN: 'Ne Toronto ani Montreal – hlavní město Ottawu vybrala královna Viktorie v roce 1857.',
  USA: 'Ne New York – hlavní město je Washington. V Bílém domě tam bydlí prezident.',
  BRA: 'Ne Rio de Janeiro – Brasílii postavili uprostřed země a hlavním městem je od roku 1960.',
  NGA: 'Ne Lagos – Abuja je hlavním městem od roku 1991.',
  MMR: 'Ne Rangún – vláda se do nového města Neipyijto přestěhovala v roce 2005.',
  KAZ: 'Ne Almaty – hlavní město se přestěhovalo do Astany v roce 1997.',
  PAK: 'Ne Karáčí – Islámábád postavili v 60. letech jako nové hlavní město.',
  MAR: 'Ne Casablanca ani Marrákeš – hlavní město je Rabat.',
  VNM: 'Ne Ho Či Minovo Město (dřív Saigon) – hlavní město je Hanoj na severu.',
  NZL: 'Ne Auckland – hlavní město je od roku 1865 Wellington.',
  ARE: 'Ne Dubaj – hlavní město je Abú Zabí.',
  CHN: 'Ne Šanghaj – hlavní město je Peking.',
  ECU: 'Ne Guayaquil – hlavní město je Quito, vysoko v horách (2 850 m).',
  BLZ: 'Ne Belize City – Belmopan postavili ve vnitrozemí, když staré hlavní město zničil hurikán.',
  PLW: 'Vláda sídlí od roku 2006 v Ngerulmudu ve státě Melekeok, kde žije jen pár stovek lidí. Největší město je Koror.',
  BDI: 'Hlavním městem je od roku 2019 Gitega uprostřed země. Největší město je Bujumbura u jezera Tanganika – dřív tu sídlila vláda a mnoho úřadů tu pořád je.',
  IND: 'Nové Dillí je část velkoměsta Dillí – sídlí tam vláda a parlament.',
  ISR: 'Izrael považuje za hlavní město Jeruzalém. Mnoho států to neuznává a má velvyslanectví v Tel Avivu.',
};
const poznamkaHlavni = (id) => (POZNAMKY_HLAVNI[id] ? h('span', { class: 'hlavni-poznamka' }, `ℹ️ ${POZNAMKY_HLAVNI[id]}`) : null);
// Obrázek zásuvky (I031): jak vypadá zásuvka daného typu – rámeček s dírkami (kreslí se jako SVG).
const SVG_NS = 'http://www.w3.org/2000/svg';
function obrazekZasuvky(kategorie) {
  const typ = String(kategorie || '').split(' – ')[0];
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 40 40');
  svg.setAttribute('class', 'zasuvka-obrazek');
  svg.setAttribute('aria-hidden', 'true');
  const el = (jmeno, atr) => { const e = document.createElementNS(SVG_NS, jmeno); for (const [k, v] of Object.entries(atr)) if (v !== '') e.setAttribute(k, v); svg.append(e); return e; };
  const hranata = /^(G|A\/B|I|H)$/.test(typ);
  if (hranata) el('rect', { x: 3, y: 3, width: 34, height: 34, rx: 7, class: 'zasuvka-tvar' });
  else el('circle', { cx: 20, cy: 20, r: 17, class: 'zasuvka-tvar' });
  const dira = (cx, cy, r = 3.2) => el('circle', { cx, cy, r, class: 'zasuvka-dira' });
  const strbina = (x, y, w, v, uhel = 0) => el('rect', { x: x - w / 2, y: y - v / 2, width: w, height: v, rx: 1, class: 'zasuvka-dira', transform: uhel ? `rotate(${uhel} ${x} ${y})` : '' });
  switch (typ) {
    case 'C/E/F': dira(13, 20); dira(27, 20); break;
    case 'G': strbina(20, 11, 3, 8); strbina(12, 26, 7, 3); strbina(28, 26, 7, 3); break;
    case 'A/B': strbina(14, 17, 2.6, 9); strbina(26, 17, 2.6, 9); dira(20, 28, 2.8); break;
    case 'I': strbina(14, 16, 2.6, 9, 30); strbina(26, 16, 2.6, 9, -30); strbina(20, 28, 2.6, 8); break;
    case 'H': strbina(13, 15, 2.6, 8, -35); strbina(27, 15, 2.6, 8, 35); strbina(20, 27, 2.6, 8); break;
    case 'J': case 'N': dira(12, 17); dira(28, 17); dira(20, 25); break;
    case 'L': dira(12, 20, 2.8); dira(20, 20, 2.8); dira(28, 20, 2.8); break;
    case 'K': dira(13, 16); dira(27, 16); el('path', { d: 'M15 26 a5 5 0 0 0 10 0 Z', class: 'zasuvka-dira' }); break;
    case 'D/M': dira(20, 12, 4); dira(12, 26, 3.6); dira(28, 26, 3.6); break;
    default: return null;
  }
  return svg;
}
const ZASUVKY = Object.fromEntries([
  ['C/E/F – jako u nás', 'FRA BEL CZE SVK POL DEU AUT NLD ESP PRT SWE NOR FIN ISL LUX GRC HUN ROU BGR HRV SVN SRB BIH MNE MKD ALB EST LVA LTU RUS UKR BLR MDA TUR KAZ UZB KGZ TJK TKM AZE ARM GEO MNG KOR PRK IDN EGY MAR DZA TUN IRN AFG CHL PRY SEN CIV CMR'],
  ['G – britská', 'GBR IRL MLT CYP SGP MYS ARE QAT BHR KWT OMN SAU KEN UGA TZA NGA GHA ZMB MWI SLE GMB MUS SYC BRN'],
  ['A/B – americká', 'USA CAN MEX JPN TWN PHL GTM HND SLV NIC CRI PAN CUB DOM HTI JAM COL VEN ECU BHS'],
  ['I – australská a čínská', 'AUS NZL CHN ARG FJI PNG WSM TON KIR SLB VUT'],
  ['J – švýcarská', 'CHE LIE'], ['L – italská', 'ITA SMR VAT'], ['K – dánská', 'DNK GRL'], ['H – izraelská', 'ISR'], ['N – brazilská', 'BRA'],
  ['D/M – indická a jihoafrická', 'IND NPL ZAF NAM LSO SWZ'],
].flatMap(([typ, staty]) => staty.split(' ').map((id) => [id, typ])));
// Po souši od Česka: kolik hranic (Česko 0, sousedé 1…). Ostrovy a zámoří zůstanou bez čísla.
// Hranice zámořských částí států po souši dál nevedou: Francouzská Guyana (Brazílie, Surinam), Ceuta a Melilla (Maroko),
// malajsijské Borneo (Indonésie, Brunej). Přes Kaliningrad se dá dojet do Ruska, ale ne dál – zbytek Ruska je za Litvou a Běloruskem.
const HRANICE_ZAMORI = new Set(['FRA-BRA', 'FRA-SUR', 'ESP-MAR', 'MYS-IDN', 'MYS-BRN']);
const JEN_DOVNITR = { RUS: ['POL', 'LTU'] };
function vzdalenostiOdCeska() {
  const zamori = (a, b) => HRANICE_ZAMORI.has(`${a}-${b}`) || HRANICE_ZAMORI.has(`${b}-${a}`) || JEN_DOVNITR[a]?.includes(b) || JEN_DOVNITR[b]?.includes(a);
  const vzd = new Map([['CZE', 0]]);
  const fronta = ['CZE'];
  while (fronta.length) {
    const x = fronta.shift();
    for (const y of stav.info[x]?.sousede || []) if (stav.info[y] && !vzd.has(y) && !zamori(x, y)) { vzd.set(y, vzd.get(x) + 1); fronta.push(y); }
  }
  for (const [cil, odkud] of Object.entries(JEN_DOVNITR)) {
    for (const z of odkud) if (vzd.has(z) && (vzd.get(cil) ?? Infinity) > vzd.get(z) + 1) vzd.set(cil, vzd.get(z) + 1);
  }
  return vzd;
}
// Roční období podle zeměpisné šířky a dnešního data (jižní polokoule má opačná období, tropy pořád teplo).
function obdobiTed(lat, d = new Date()) {
  if (Math.abs(lat) < 23.4) return '🌴 tropy – pořád teplo';
  const m = (d.getMonth() + (lat < 0 ? 6 : 0)) % 12;
  return m <= 1 || m === 11 ? '❄️ zima' : m <= 4 ? '🌱 jaro' : m <= 7 ? '☀️ léto' : '🍂 podzim';
}
// Délka dne v hodinách (s lomem světla v atmosféře).
function delkaDneDnes(lat, d = new Date()) {
  const n = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000);
  const dekl = 23.44 * Math.sin((2 * Math.PI * (284 + n)) / 365) * (Math.PI / 180);
  const f = lat * (Math.PI / 180);
  const c = (Math.sin(-0.833 * (Math.PI / 180)) - Math.sin(f) * Math.sin(dekl)) / (Math.cos(f) * Math.cos(dekl));
  return c <= -1 ? 24 : c >= 1 ? 0 : (2 * Math.acos(c) * (180 / Math.PI)) / 15;
}


// ---------------------------------------------------------------- uložené nastavení
const ulozene = (() => {
  try { return JSON.parse(localStorage.getItem('globus-nastaveni') || '{}') || {}; } catch { return {}; }
})();
// Vracející se návštěvník (už tu má něco uložené) – jen jemu se po startu řekne zajímavost dne nebo dnešní svátek.
// Nový návštěvník vidí klidný glóbus: nic samo nevyskočí (žádný průvodce, okno novinek ani panel).
// Hlavní ovládání – dok a List (ovladani.js); vzniká až s nabídkou akcí (AKCE), proto zatím null.
let ovladani = null;
const NAVRAT = (() => {
  try { return ['globus-pohled', 'globus-pas', 'globus-nastaveni', 'globus-den', 'globus-kviz', 'globus-novinky'].some((k) => localStorage.getItem(k) != null); } catch { return false; }
})();
// Uvítání na novém zařízení (dávka 563): kdo tu ještě nic nemá, dostane po startu jedinou nabídku „Ukážu ti za
// minutu, co je kde“. Dokud neodpoví, ukáže se i při dalším otevření; Ukaž mi to, Přeskočit, ✕ i Esc ji ukončí navždy.
// Zařízení, kde se Glóbus už používal, ji nedostane nikdy.
const UVITANI = (() => {
  try {
    const stav = localStorage.getItem('globus-uvitani');
    if (stav === 'ceka') return true;
    if (stav || NAVRAT) return false;
    localStorage.setItem('globus-uvitani', 'ceka');
    return true;
  } catch { return false; }
})();
// Kdo přišel odkazem na konkrétní věc (hra, výprava, stát…), dostane rovnou ji. Uvítání by leželo přes ni, počká na příště.
const Z_ODKAZU = /[?&](akce|vyprava|lekce|stat|kraj|vyzva|mapa|pas|pripojit|prehled|otazky|vysledek)=/.test(location.search);
const stav = {
  podklad: PODKLADY[ulozene.podklad] ? ulozene.podklad : 'satelit',
  vrstvy: {}, info: {}, katalog: null, vybrany: null, vybranyKraj: null, hover: null, hoverKraj: null, detail: false,
  otaceni: !location.hash.includes('pohled=') && !matchMedia('(prefers-reduced-motion: reduce)').matches && !usporny(),
  iss: null, sledujIss: false,
};
// Obnovují se atlas a vzhled mapy. Živé služby a fotky musí návštěvník zapnout sám.
const vrstvyAtlasu = NA_GLOBU.filter((skupina) => skupina.id !== 'zive' && skupina.id !== 'fotky').flatMap((skupina) => skupina.vrstvy);
const zvoleneVrstvy = Object.fromEntries([...vrstvyAtlasu, ...VZHLED]
  .filter((id) => VRSTVA[id] && !VRSTVA[id].akce && (VRSTVA[id].vrstvy || VRSTVA[id].modul))
  .map((id) => [id, typeof ulozene.vrstvy?.[id] === 'boolean' ? ulozene.vrstvy[id] : VRSTVA[id].zap]));
let zvolenyPodklad = stav.podklad;
for (const v of Object.values(VRSTVA)) stav.vrstvy[v.id] = (zvoleneVrstvy[v.id] ?? v.zap) && !skrytaVrstva(v.id);
let predKvizem = null; // podklad před spuštěním kvízu (po kvízu se vrátí)
let nabidkaPodkladu = null; // návrat z nočního pohledu nebo volba náhradní mapy
let legendaSbalena = null; // sbalená legenda ('1'/'0'), když ji úložiště nepřijme – jinak platí to uložené
const chybyPodkladu = { podklad: null, chyby: 0, dobre: 0 }; // nenačtené dlaždice podkladu (viz map.on('error'))
// Skládačka (hry.js) – deklarace nahoře, ať ji můžou ukončit i karty, kvíz a další režimy.
let skladackaHra = null;
let hledackaHra = null;
let dvaHra = null;
let kresleniMapy = null;
function uloz() {
  try {
    // Lekce, výpravy a kvízy mění právě zobrazenou mapu jen dočasně.
    localStorage.setItem('globus-nastaveni', JSON.stringify({ podklad: zvolenyPodklad, vrstvy: zvoleneVrstvy }));
  } catch { /* soukromé okno apod. */ }
}

// ---------------------------------------------------------------- data na požádání
const souboryCache = new Map();
function data(soubor) {
  if (!souboryCache.has(soubor)) {
    // Když požadavek spadne (slabá Wi-Fi, chyba serveru), zkusí se ještě jednou po krátké pauze.
    const znovu = (pokus, chyba) => (pokus < 2 && navigator.onLine !== false
      ? new Promise((ok) => setTimeout(ok, 800)).then(() => nacti(pokus + 1)) : Promise.reject(chyba));
    const nacti = (pokus) => fetch(dataUrl(soubor)).then(
      (r) => (r.ok ? r.json() : r.status >= 500 ? znovu(pokus, new Error(soubor)) : Promise.reject(new Error(soubor))),
      (e) => znovu(pokus, e));
    souboryCache.set(soubor, nacti(1).catch((e) => {
      souboryCache.delete(soubor); // bez internetu se nepovedlo – příště se zkusí znovu
      throw e;
    }));
  }
  return souboryCache.get(soubor);
}

// Podrobná data o Česku – stáhnou se, až se na Česko někdo přiblíží (nebo je potřebuje kvíz, tisk či hledání).
let ceskoP = null;
function nactiCesko() {
  if (!ceskoP) {
    const soubory = ['kraje', 'hranice_kraju', 'mesta', 'reky', 'vody', 'pohori', 'chranene', 'popisky'];
    ceskoP = Promise.all(soubory.map((f) => data(`cesko_${f}.json`))).then(([kraje, hranice, mesta, reky, vody, pohori, chranene, popisky]) => {
      urciUmori(reky);
      const d = { kraje, hranice, mesta, reky, vody, pohori, chranene, popisky };
      if (map) {
        for (const [zdroj, obsah] of [['cz-kraje', kraje], ['cz-hranice', hranice], ['cz-mesta', mesta], ['cz-reky', reky], ['cz-vody', vody],
          ['cz-pohori', pohori], ['cz-chranene', chranene], ['cz-popisky', popisky]]) map.getSource(zdroj)?.setData(obsah);
      }
      return d;
    }).catch((e) => {
      ceskoP = null;
      throw e;
    });
  }
  return ceskoP;
}
// Úmoří: kam z řeky doteče voda – po „vlévá se do“ až k moři (S = Severní moře, B = Baltské, C = Černé přes Dunaj).
const UMORI = { S: ['#4fa3ff', 'do Severního moře (přes Labe)'], B: ['#2ecc71', 'do Baltského moře (přes Odru)'], C: ['#ff6b6b', 'do Černého moře (hlavně přes Moravu a Dunaj)'] };
function urciUmori(reky) {
  const usti = new Map(reky.features.map((f) => [f.properties.name, f.properties.usti]));
  const more = (jmeno) => {
    for (let x = jmeno, i = 0; x && i < 15; i += 1) {
      const kam = usti.get(x);
      if (kam === 'Severní moře') return 'S';
      if (kam === 'Štětínský záliv' || kam === 'Baltské moře') return 'B';
      if (kam === 'Dunaj' || kam === 'Černé moře') return 'C';
      x = kam;
    }
    return null;
  };
  for (const f of reky.features) f.properties.more = more(f.properties.name);
}
// Klepáč: „střecha Evropy“ – voda odtud teče do tří moří.
function ukazKlepac() {
  otevriInfo(hlavicka('Hora', '⛰️ Klepáč (1 145 m)', 'Klepáč, střecha Evropy'),
    h('p', { class: 'popis-mista' }, 'Klepáč v masivu Králického Sněžníku se říká „střecha Evropy“. Déšť, který tu spadne, může stéct do tří moří: do Severního (přes Labe), do Baltského (přes Odru) i do Černého (přes Moravu a Dunaj). Takových míst je v Evropě jen pár.'),
    h('dl', { class: 'fakta' }, ...Object.values(UMORI).map(([barva, text]) => fakt(h('span', { class: 'legenda-tecka', style: `background:${barva}` }), text))),
    wikiBlok('Klepáč'),
    tlacitkoPriblizit(() => priletNaBod([16.7908, 50.1564], 12), 'Přiblížit'));
}

function ceskoNaDohled() {
  if (!map || ceskoP || map.getZoom() < 3.2) return;
  const b = map.getBounds();
  const [w, s, e, n] = CESKO_BBOX;
  if (b.getWest() < e && b.getEast() > w && b.getSouth() < n && b.getNorth() > s) nactiCesko().catch((err) => console.warn('Česko', err));
}

// ---------------------------------------------------------------- úložiště
// Plné úložiště prohlížeče (A034): moduly chybu při ukládání tiše přejdou (try/catch), takže by se pokrok
// přestal ukládat a nikdo by to nevěděl. Jedno místo pro všechny: při plném úložišti jednou za spuštění oznámit
// a chybu poslat dál (moduly ji dál ošetřují samy).
let plneUlozisteOznameno = false;
try {
  const ulozPuvodne = Storage.prototype.setItem;
  Storage.prototype.setItem = function setItem(klic, hodnota) {
    try {
      return ulozPuvodne.call(this, klic, hodnota);
    } catch (e) {
      const plne = e?.name === 'QuotaExceededError' || e?.name === 'NS_ERROR_DOM_QUOTA_REACHED' || e?.code === 22 || e?.code === 1014;
      if (plne && !plneUlozisteOznameno) {
        plneUlozisteOznameno = true;
        setTimeout(() => oznam('💾 Paměť prohlížeče je plná – pokrok se teď nemusí ukládat. Rodiče: Pas → Pro rodiče → 🔒 Soukromí (smazat staré věci).', 14000, null, { prednost: true }), 0);
      }
      throw e;
    }
  };
} catch { /* prohlížeč bez úložiště */ }

// ---------------------------------------------------------------- mapa
// Pojistka pro ztrátu grafického kontextu (tablet uspí kartu, slabší grafika…): MapLibre pak styl sestaví znovu
// ze zálohy, ale stavy prvků (vybraný stát, barvy v kvízu) by se ztratily a volání během obnovy by házela chyby.
// Stavy si proto pamatujeme a po obnově je vrátíme.
function pojistiMapu(m) {
  const stavy = new Map();
  const nastav = m.setFeatureState.bind(m);
  const odeber = m.removeFeatureState.bind(m);
  const zdroj = m.getSource.bind(m);
  const klic = (t) => `${t.source}|${t.sourceLayer || ''}|${t.id}`;
  let obnova = false;
  m.setFeatureState = (t, s) => {
    const k = klic(t);
    stavy.set(k, { t, s: { ...stavy.get(k)?.s, ...s } });
    try { return nastav(t, s); } catch { return m; }
  };
  m.removeFeatureState = (t, key) => {
    for (const [k, v] of stavy) {
      if (v.t.source !== t.source || (v.t.sourceLayer || '') !== (t.sourceLayer || '')) continue;
      if (t.id !== undefined && v.t.id !== t.id) continue;
      if (key) delete v.s[key];
      else stavy.delete(k);
    }
    try { return odeber(t, key); } catch { return m; }
  };
  m.getSource = (id) => (m.style ? zdroj(id) : undefined);
  m.on('webglcontextlost', () => { obnova = true; });
  m.on('style.load', () => {
    if (!obnova) return;
    obnova = false;
    for (const { t, s } of stavy.values()) {
      try { nastav(t, s); } catch { /* zdroj už neexistuje */ }
    }
  });
}

let map;
// Rodiče můžou nastavit, že glóbus začíná na Česku (jen když odkaz neurčuje jiný pohled).
// Otevřeno odkazem s parametry (?stat=…, ?vyzva=…)? Zapamatovat hned – adresa se po načtení vyčistí.
const SPUSTENO_Z_ODKAZU = location.search.length > 1;
// Karta, která byla otevřená před novým načtením stránky (přečte se hned – při startu se karty zavírají).
const POSLEDNI_KARTA = (() => { try { return JSON.parse(sessionStorage.getItem('globus-posledni-karta') || 'null'); } catch { return null; } })();
const START_CESKO = (() => { try { return localStorage.getItem('globus-start') === 'cesko' && !/pohled=/.test(location.hash); } catch { return false; } })();
// Jinak se glóbus otevře tam, kde dítě minule skončilo (pohled se pamatuje 30 dní; odkaz s pohledem nebo s ?stat=… má přednost).
const POSLEDNI_POHLED = (() => {
  if (START_CESKO || /pohled=/.test(location.hash) || location.search.length > 1) return null;
  try {
    const p = JSON.parse(localStorage.getItem('globus-pohled') || 'null');
    return p && Array.isArray(p.c) && Date.now() - p.t < 30 * 86400000 ? p : null;
  } catch { return null; }
})();
try {
  map = new maplibregl.Map({
    container: 'mapa',
    style: vytvorStyl(),
    center: START_CESKO ? [15.45, 49.8] : POSLEDNI_POHLED?.c || [15, 28],
    zoom: START_CESKO ? 6.2 : POSLEDNI_POHLED?.z > 3 ? POSLEDNI_POHLED.z : zoomCeleZeme(),
    bearing: POSLEDNI_POHLED?.b || 0,
    pitch: POSLEDNI_POHLED?.p || 0,
    hash: 'pohled',
    // Úsporný režim (starší iPad): menší mezipaměť dlaždic = méně paměti.
    ...(usporny() ? { maxTileCacheSize: 60, maxTileCacheZoomLevels: 3 } : {}),
    maxPitch: 75,
    attributionControl: false,
    locale: {
      'NavigationControl.ZoomIn': 'Přiblížit', 'NavigationControl.ZoomOut': 'Oddálit',
      'NavigationControl.ResetBearing': 'Natočit na sever', 'GlobeControl.Enable': 'Zobrazit jako glóbus',
      'GlobeControl.Disable': 'Zobrazit jako plochou mapu', 'AttributionControl.ToggleAttribution': 'Zdroje dat',
      'AttributionControl.MapFeedback': 'Nahlásit chybu v mapě', 'ScaleControl.Meters': 'm', 'ScaleControl.Kilometers': 'km',
      'FullscreenControl.Enter': 'Na celou obrazovku', 'FullscreenControl.Exit': 'Zpět z celé obrazovky',
    },
  });
  pojistiMapu(map);
} catch (e) {
  console.error(e);
  $('#mapa').append(h('div', { class: 'chyba-webgl', role: 'alert' },
    h('p', { class: 'chyba-webgl-ikona', 'aria-hidden': 'true' }, '🌍😴'),
    h('h2', {}, 'Glóbus se tady nedá roztočit'),
    h('p', {}, 'Tenhle prohlížeč neumí kreslit 3D (chybí WebGL 2). Někdy pomůže zavřít jiné aplikace a zkusit to znovu.'),
    h('p', {}, 'Jinak zkus aktuální Safari, Chrome, Firefox nebo Edge. Mapy k tisku a ke stažení fungují i tak – 🚀 Objevuj vlevo dole, Tisk a stažení.'),
    h('button', { type: 'button', class: 'tlacitko-start', onclick: () => location.reload() }, '🔄 Zkusit znovu')));
}

// Živá data (I097): odkud jsou a kdy se naposledy načetla – ukáže to legenda vrstvy („Zdroj: USGS · načteno v 14:32“).
const cerstvost = {};
const casCerstvosti = new Intl.DateTimeFormat('cs-CZ', { hour: '2-digit', minute: '2-digit' });
function zapisCerstvost(id, zdroj, cas = Date.now()) {
  const text = `Zdroj: ${zdroj} · načteno v ${casCerstvosti.format(new Date(cas))}`;
  if (cerstvost[id] === text) return;
  cerstvost[id] = text;
  // Legenda se překreslí jen při změně textu (ISS hlásí polohu každých 5 s – stačí jednou za minutu).
  if (stav.vrstvy[id]) obnovLegendu();
}
const ziva = map ? new ZivaZeme(map, { onIss: (iss) => aktualizujIss(iss), onChyba: (nazev) => sluzbaNejde(nazev), onData: zapisCerstvost }) : null;
// Jedna hláška pro výpadky cizích služeb (bez internetu, nebo služba neodpovídá) – stejná všude, každá nejvýš jednou za minutu.
const hlaseneVypadky = new Map();
function sluzbaNejde(nazev) {
  const ted = Date.now();
  if (ted - (hlaseneVypadky.get(nazev) || 0) < 60_000) return;
  hlaseneVypadky.set(nazev, ted);
  zobrazStav(navigator.onLine === false
    ? `📡 Bez internetu se ${nazev} nenačte. Glóbus, kvízy a hry fungují dál.`
    : `📡 ${nazev} teď neodpovídá – zkus to za chvíli. Zbytek glóbu funguje dál.`, 6000);
}

if (map) {
  map.addControl(new maplibregl.AttributionControl({
    compact: true,
    customAttribution: 'Data: <a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener">Natural Earth</a>, české názvy <a href="https://www.wikidata.org/" target="_blank" rel="noopener">Wikidata</a>, Česko © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">přispěvatelé OpenStreetMap</a>',
  }), 'bottom-right');
  map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-right');
  map.addControl(new maplibregl.GlobeControl(), 'bottom-right');
  map.addControl(new maplibregl.FullscreenControl(), 'bottom-right');
  map.addControl(new maplibregl.ScaleControl({ unit: 'metric', maxWidth: 110 }), 'bottom-left');
  // Měřítko i v čase cesty (I051): „1 000 km ≈ 11 h autem“ – kousek pod čárou měřítka, při najetí i v titulku.
  {
    const meritko = map.getContainer().querySelector('.maplibregl-ctrl-scale');
    if (meritko) {
      const doba = h('div', { class: 'meritko-doba', 'aria-hidden': 'true' });
      meritko.after(doba);
      const obnov = () => {
        const m = meritko.textContent.trim().match(/^([\d\s ]+)\s*(km|m)$/);
        if (!m) { doba.textContent = ''; return; }
        const km = Number(m[1].replace(/\s/g, '')) / (m[2] === 'm' ? 1000 : 1);
        const hodin = km / 90;
        doba.textContent = km < 3 ? `≈ ${Math.max(1, Math.round((km / 5) * 60))} min pěšky` : hodin < 1 ? `≈ ${Math.max(1, Math.round(hodin * 60))} min autem`
          : hodin <= 48 ? `≈ ${cislo1.format(Math.round(hodin * 2) / 2)} h autem` : `≈ ${Math.round(km / 800)} h letadlem`;
        meritko.title = `${meritko.textContent.trim()} ${doba.textContent}`;
      };
      map.on('moveend', obnov);
      map.once('idle', obnov);
    }
  }

  // Hláška při načítání (zobrazStav ještě nejde použít – jeho časovač se deklaruje níž).
  const stavNacitani = document.getElementById('stav');
  stavNacitani.textContent = '🌍 Načítám glóbus…';
  {
    const FAKTA = ['Na Zemi je 195 států.', 'Nejvyšší hora světa je Mount Everest – 8 849 metrů.', 'Nejdelší řeka světa je Nil.', 'Tři čtvrtiny Země pokrývá voda.',
      'Nejmenší stát světa je Vatikán.', 'Největší stát světa je Rusko.', 'Z Česka teče voda do tří moří.', 'Země se otočí kolem dokola za 24 hodin.',
      'Nejvyšší hora Česka je Sněžka.', 'Měsíc je od Země asi 384 000 km.', 'Antarktida je nejchladnější místo na Zemi.', 'Bajkal je nejhlubší jezero světa.'];
    stavNacitani.append(h('small', { class: 'nacitani-fakt' }, `💡 Věděl jsi, že… ${FAKTA[Math.floor(Math.random() * FAKTA.length)]}`));
  }
  stavNacitani.hidden = false;
  // Pomalé načítání (B083, A066): po 8 s říct proč a nabídnout úsporný režim (méně dat a animací).
  const pomaleNacitani = setTimeout(() => {
    if (stavNacitani.hidden || !stavNacitani.textContent.startsWith('🌍 Načítám')) return;
    stavNacitani.append(h('small', { class: 'nacitani-pomalu' }, '🐢 Načítám pomalu – asi slabší internet. ',
      usporny() ? null : h('button', {
        type: 'button', class: 'odkaz-tlacitko', onclick: (e) => { nastavUsporu(true); e.currentTarget.replaceWith('Úsporný režim je zapnutý.'); },
      }, 'Zapnout úsporný režim')));
  }, 8000);
  map.on('load', () => {
    clearTimeout(pomaleNacitani);
    if (stavNacitani.textContent.startsWith('🌍 Načítám')) stavNacitani.hidden = true;
    // Zdroje dat sbalit do ikonky „i“, ať nepřekrývají tlačítka (hlavně na mobilu).
    document.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show');
    pridejIkony();
    nastavPodklad(stav.podklad, false);
    for (const v of Object.values(VRSTVA)) if (v.vrstvy || (v.modul && stav.vrstvy[v.id])) nastavVrstvu(v.id, stav.vrstvy[v.id], false);
    uloz();
    nactiDetail();
    ceskoNaDohled();
    otacej();
    stylMapyNacten = true;
    pismoNaMape();
  });
  map.on('zoomend', nactiDetail);
  map.setMissingStyleImageResolver?.(dodejObrazek);
  povolNaklon(false);
  // „⬆ Pohled shora“ – objeví se, jen když je mapa nakloněná nebo otočená (třeba po výpravě do hor).
  const narovnat = $('#narovnat');
  const ukazNarovnat = () => { narovnat.hidden = map.getPitch() < 5 && Math.abs(map.getBearing()) < 3; };
  for (const ev of ['pitchend', 'rotateend', 'moveend']) map.on(ev, ukazNarovnat);
  narovnat.addEventListener('click', () => map.easeTo({ pitch: 0, bearing: 0, duration: 800 }));
  // Další krok otáčení až v příštím snímku, ne přímo uvnitř „moveend“: po skoku bez animace (jumpTo, odkaz
  // s pohledem, „omezený pohyb“ v zařízení) MapLibre jinak doručoval „moveend“ pořád dokola a stránka zamrzla.
  let otaceniCeka = false;
  map.on('moveend', () => {
    if (!otaceniCeka) {
      otaceniCeka = true;
      requestAnimationFrame(() => { otaceniCeka = false; otacej(); });
    }
    ceskoNaDohled();
    popisPohledu();
  });
  // Textový popis pohledu pro čtečku obrazovky (C073): „Glóbus: Česko, pohled na stát“ – stát uprostřed a jak blízko.
  let popisCeka = null;
  function popisPohledu(pokus = 0) {
    clearTimeout(popisCeka);
    popisCeka = setTimeout(() => {
      // (Při otáčení glóbu se mapa hýbe pořád – popis se počítá i tak, střed se mění jen pomalu.)
      // Až po načtení státních hranic (ne celého podkladu – satelitní dlaždice se můžou načítat dlouho).
      const nacteno = ['staty', 'cz-kraje'].every((z) => !map.getSource(z) || map.isSourceLoaded(z));
      if (!nacteno && pokus < 8) { popisPohledu(pokus + 1); return; }
      const platno = map.getCanvas();
      const stred = map.project(map.getCenter());
      // Nad Českem může stát překrýt vrstva krajů – pak je to Česko (i s krajem).
      const prvky = map.queryRenderedFeatures(stred, { layers: ['stat-vyber-plocha', 'cz-kraje-plocha'].filter((l) => map.getLayer(l)) });
      const f = prvky.find((x) => x.layer.id === 'stat-vyber-plocha');
      const kraj = prvky.find((x) => x.layer.id === 'cz-kraje-plocha');
      const id = f ? (f.id ?? f.properties.id) : kraj ? 'CZE' : null;
      const z = map.getZoom();
      const jak = z < 4 ? 'pohled na světadíl' : z < 6.5 ? 'pohled na stát' : 'zblízka';
      const kde = id && stav.info[id] ? `${stav.info[id].name}${id === 'CZE' && kraj?.properties?.name ? ` – ${kraj.properties.name}` : ''}` : 'moře';
      const popis = z < 2.5 ? 'Glóbus: celá Země' : `Glóbus: ${kde}, ${jak}`;
      platno.setAttribute('aria-label', popis);
      window.globus.popisPohledu = popis;
    }, 400);
  }
  for (const ev of ['mousedown', 'touchstart', 'wheel', 'keydown']) {
    map.getCanvasContainer().addEventListener(ev, () => {
      zastavOtaceni();
      stav.sledujIss = false;
    }, { passive: true });
  }
}

// Ikona do mapy z malého plátna. „willReadFrequently“ = plátno v paměti: čtení pixelů je pak hned,
// jinak by se každá ikona tahala zpátky z grafické karty (u desítek emoji ikon to byly vteřiny).
const ikona = (kresli, s = 48) => {
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d', { willReadFrequently: true });
  kresli(g, s);
  return g.getImageData(0, 0, s, s);
};
// Hrady: jedna ikona 🏰 v kruhu podle druhu (hrad, zámek, zřícenina).
function pridejIkonyHradu() {
  for (const [id, barva] of [['hrad-hrad', '#8b4a1c'], ['hrad-zamek', '#c9962b'], ['hrad-hradzamek', '#a0522d'], ['hrad-zricenina', '#7a7a7a']]) {
    if (map.hasImage(id)) continue;
    map.addImage(id, ikona((g, sz) => {
      g.beginPath();
      g.arc(sz / 2, sz / 2, sz / 2 - 3, 0, Math.PI * 2);
      g.fillStyle = barva;
      g.fill();
      g.lineWidth = 3;
      g.strokeStyle = '#ffffff';
      g.stroke();
      g.font = `${sz * 0.5}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('🏰', sz / 2, sz / 2 + sz * 0.04);
    }, 64), { pixelRatio: 2 });
  }
}
function pridejIkony() {
  pridejIkonyHradu();
  const trojuhelnik = (barva, dolu = false) => ikona((g, s) => {
    g.beginPath();
    if (dolu) { g.moveTo(8, 12); g.lineTo(s - 8, 12); g.lineTo(s / 2, s - 8); } else { g.moveTo(s / 2, 8); g.lineTo(s - 6, s - 10); g.lineTo(6, s - 10); }
    g.closePath();
    g.lineJoin = 'round';
    g.lineWidth = 6;
    g.strokeStyle = '#ffffff';
    g.stroke();
    g.fillStyle = barva;
    g.fill();
  });
  map.addImage('ikona-vrchol', trojuhelnik('#8a4b1a'), { pixelRatio: 2 });
  map.addImage('ikona-proluka', trojuhelnik('#2f7d4f', true), { pixelRatio: 2 });
  map.addImage('ikona-vodopad', ikona((g, s) => {
    g.beginPath();
    g.moveTo(s / 2, 5);
    g.bezierCurveTo(s * 0.85, s * 0.45, s * 0.82, s - 6, s / 2, s - 6);
    g.bezierCurveTo(s * 0.18, s - 6, s * 0.15, s * 0.45, s / 2, 5);
    g.lineWidth = 5;
    g.strokeStyle = '#ffffff';
    g.stroke();
    g.fillStyle = '#2b8fe0';
    g.fill();
  }), { pixelRatio: 2 });
  map.addImage('ikona-pol', ikona((g, s) => {
    g.translate(s / 2, s / 2);
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 8 : 20;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.closePath();
    g.lineWidth = 4;
    g.strokeStyle = '#1f2937';
    g.stroke();
    g.fillStyle = '#ffffff';
    g.fill();
  }), { pixelRatio: 2 });
  // Památka UNESCO: kroužek s chrámem.
  map.addImage('ikona-unesco', ikona((g, s) => {
    g.beginPath();
    g.arc(s / 2, s / 2, s / 2 - 3, 0, Math.PI * 2);
    g.fillStyle = '#b8325a';
    g.fill();
    g.lineWidth = 4;
    g.strokeStyle = '#ffffff';
    g.stroke();
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.moveTo(s * 0.22, s * 0.42);
    g.lineTo(s / 2, s * 0.22);
    g.lineTo(s * 0.78, s * 0.42);
    g.closePath();
    g.fill();
    for (const x of [0.29, 0.43, 0.57, 0.71]) g.fillRect(s * x - 2.5, s * 0.46, 5, s * 0.22);
    g.fillRect(s * 0.22, s * 0.7, s * 0.56, 5);
  }, 56), { pixelRatio: 2 });
  // Slunce v nadhlavníku.
  map.addImage('ikona-slunce', ikona((g, s) => {
    g.translate(s / 2, s / 2);
    g.strokeStyle = '#ffb300';
    g.lineWidth = 4;
    g.lineCap = 'round';
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      g.beginPath();
      g.moveTo(Math.cos(a) * 19, Math.sin(a) * 19);
      g.lineTo(Math.cos(a) * 28, Math.sin(a) * 28);
      g.stroke();
    }
    g.beginPath();
    g.arc(0, 0, 15, 0, Math.PI * 2);
    g.fillStyle = '#ffd54a';
    g.fill();
    g.lineWidth = 3;
    g.stroke();
  }, 64), { pixelRatio: 2 });
  // ISS: solární panely a modul.
  map.addImage('ikona-iss', ikona((g, s) => {
    g.translate(s / 2, s / 2);
    g.rotate(-0.5);
    g.fillStyle = '#ffffff';
    g.strokeStyle = '#0b1d33';
    g.lineWidth = 3;
    for (const x of [-26, 10]) {
      g.fillStyle = '#3b82f6';
      g.fillRect(x, -16, 16, 32);
      g.strokeRect(x, -16, 16, 32);
    }
    g.fillStyle = '#f3f4f6';
    g.fillRect(-10, -6, 20, 12);
    g.strokeRect(-10, -6, 20, 12);
    g.fillRect(-2, -20, 4, 40);
  }, 64), { pixelRatio: 2 });
  // Hubbleův dalekohled (I037): stříbrný tubus s tmavým otvorem a dvěma solárními panely.
  map.addImage('ikona-hubble', ikona((g, s) => {
    g.translate(s / 2, s / 2);
    g.rotate(0.5);
    g.strokeStyle = '#0b1d33';
    g.lineWidth = 3;
    g.fillStyle = '#3b82f6';
    for (const y of [-27, 11]) {
      g.fillRect(-6, y, 12, 16);
      g.strokeRect(-6, y, 12, 16);
    }
    g.fillStyle = '#d1d5db';
    g.fillRect(-20, -9, 40, 18);
    g.strokeRect(-20, -9, 40, 18);
    g.fillStyle = '#111827';
    g.fillRect(14, -7, 5, 14);
  }, 64), { pixelRatio: 2 });
}

// Data vrstev, která se stahují až při zapnutí (soubor → zdroj ve stylu).
const VRSTVY_DAT = {
  zvirata: [['zvirata.json', 'zvirata']], unesco: [['unesco.json', 'unesco']], rekordy: [['rekordy.json', 'rekordy']],
  biomy: [['biomy.json', 'biomy'], ['biomy_body.json', 'biomy-body']],
  hrady: [['hrady.json', 'hrady']],
  jidla: [['jidla.json', 'jidla']],
  radia: [['radia.json', 'radia']],
  desky: [['desky.json', 'desky']],
  vodopady: [['vodopady.json', 'vodopady']],
  olympiady: [['olympiady.json', 'olympiady']],
  osobnosti: [['osobnosti.json', 'osobnosti']],
  stanice: [['stanice.json', 'stanice']],
  zoo: [['zoo.json', 'zoo']],
  zeleznice: [['zeleznice.json', 'zeleznice']],
  okresy: [['cesko_okresy.json', 'okresy']],
  zeme: [['cesko_zeme.json', 'zeme']],
  cyklostezky: [['cyklostezky.json', 'cyklostezky']],
  udalosti: [],
};
const nactene = {};
function nastavDataZdroje(zdroj, d) {
  const s = map.getSource(zdroj);
  if (s) s.setData(d);
  else if (!map.loaded()) map.once('load', () => map.getSource(zdroj)?.setData(d));
}
function nactiVrstvu(klic) {
  // Slavné výbuchy a zemětřesení: data jsou v assets/historie.js.
  if (klic === 'udalosti') {
    nactene[klic] ||= import('./historie.js?v=fd36928f').then((m) => {
      const fc = m.geojsonUdalosti();
      pridejIkonyEmoji(fc, 'udalost-', 'uid', 'ikona', '#e8743b');
      nastavDataZdroje('udalosti', fc);
      return fc;
    });
    return nactene[klic];
  }
  nactene[klic] ||= Promise.all(VRSTVY_DAT[klic].map(async ([soubor, zdroj]) => {
    const d = await data(soubor);
    if (klic === 'zvirata') ikonyZvirat(d);
    if (klic === 'rekordy') pridejIkonyEmoji(d, 'rekord-', 'rid', 'ikona', '#ffcf5a');
    if (klic === 'jidla') pridejIkonyEmoji(d, 'jidlo-', 'jid', 'ikona', '#e8743b');
    if (klic === 'radia') {
      radia?.nastavData(d);
      nastavDataZdroje(zdroj, d.mista);
      return d;
    }
    nastavDataZdroje(zdroj, d);
    return d;
  })).catch((e) => {
    delete nactene[klic];
    throw e;
  });
  return nactene[klic];
}

// Ikony zvířat a rekordů se kreslí z emoji (systémové písmo), až když se vrstva zapne.
// Prostředí zvířat (I015): barva kroužku ikony na mapě Zvířata světa, legenda a řádek v kartě zvířete.
const PROSTREDI_ZVIRAT = {
  savana: ['#fab005', 'savany a suché křoviny'], step: ['#c0eb75', 'stepi a prérie'], poust: ['#e8590c', 'pouště'],
  prales: ['#0ca678', 'deštné pralesy'], les: ['#5c940d', 'lesy'], hory: ['#9c6644', 'hory'],
  polar: ['#a5d8ff', 'polární kraje'], more: ['#1971c2', 'moře a oceány'], reky: ['#22b8cf', 'řeky, jezera a mokřady'],
};
// Prostředí rostlin (K020): stejné barvy jako u zvířat, navíc pole a sady – rostliny, které pěstují lidé.
const PROSTREDI_ROSTLIN = {
  prales: [PROSTREDI_ZVIRAT.prales[0], 'deštné pralesy'], les: [PROSTREDI_ZVIRAT.les[0], 'lesy'], hory: [PROSTREDI_ZVIRAT.hory[0], 'hory'],
  savana: [PROSTREDI_ZVIRAT.savana[0], 'savany a suché křoviny'], poust: [PROSTREDI_ZVIRAT.poust[0], 'pouště a suché kraje'],
  polar: [PROSTREDI_ZVIRAT.polar[0], 'tundra a polární kraje'], more: [PROSTREDI_ZVIRAT.more[0], 'moře a mořská pobřeží'],
  reky: [PROSTREDI_ZVIRAT.reky[0], 'řeky, jezera a mokřady'], pole: ['#ae3ec9', 'pole, sady a zahrady – pěstují je lidé'],
};
// Prostředí zvířat Česka (K146): barvy jako u zvířat světa, navíc louky a pole a jeskyně (netopýři).
const PROSTREDI_ZVIRAT_CESKO = {
  les: PROSTREDI_ZVIRAT.les, hory: PROSTREDI_ZVIRAT.hory, reky: [PROSTREDI_ZVIRAT.reky[0], 'řeky, rybníky a mokřady'],
  louky: [PROSTREDI_ZVIRAT.step[0], 'louky, pole a stráně'], jeskyne: ['#868e96', 'jeskyně, půdy a staré stavby'],
};
// Znaky prostředí pro barvoslepé (K254): s volbou Barvy pro barvoslepé je znak v legendě i v rohu ikonky zvířete.
const ZNAK_PROSTREDI = { savana: '▲', step: '■', poust: '●', prales: '★', les: '♣', hory: '◆', polar: '✱', more: '≈', reky: '▼' };
// Filtr Zvířat světa (K035 světadíl, K234 prostředí): v legendě se klepne na prostředí nebo světadíl a vrstva ukáže jen
// ta zvířata. Světadíl bodu podle státu, ve kterém leží (Rusko za Uralem a Čukotka jsou Asie); mořská zvířata mimo státy
// jsou „Moře“, ostatní body mimo hrubé hranice (ostrovy, pobřeží) patří ke světadílu nejbližšího státu.
const KONT_ZVIRAT = { evropa: '🏰 Evropa', asie: '🐼 Asie', afrika: '🦁 Afrika', severni_amerika: '🦅 Severní Amerika', jizni_amerika: '🦜 Jižní Amerika',
  oceanie: '🦘 Austrálie a Oceánie', antarktida: '🐧 Antarktida', more: '🐋 Moře' };
const KONT_ZVIRAT_2P = { evropa: 'Evropy', asie: 'Asie', afrika: 'Afriky', severni_amerika: 'Severní Ameriky', jizni_amerika: 'Jižní Ameriky',
  oceanie: 'Austrálie a Oceánie', antarktida: 'Antarktidy', more: 'moří a oceánů' };
const filtrZvirat = { kont: '', biom: '' };
let kontinentyZvirat = null;
function kontinentZvirete(f, staty) {
  const [x, y] = f.geometry.coordinates;
  let id = staty.find((s) => x >= s.bb[0] && x <= s.bb[2] && y >= s.bb[1] && y <= s.bb[3] && bodVPolygonech(s.p, [x, y]))?.id;
  if (!id && f.properties.biom === 'more') return 'more';
  if (!id) {
    let nejbliz = Infinity;
    const k = Math.cos((y * Math.PI) / 180);
    for (const s of staty) {
      for (const poly of s.p) {
        for (const [a, b] of poly[0]) {
          const d = ((((a - x + 540) % 360) - 180) * k) ** 2 + (b - y) ** 2;
          if (d < nejbliz) { nejbliz = d; id = s.id; }
        }
      }
    }
    if (nejbliz > 15 ** 2) return 'more';
  }
  if (id === 'RUS' && (x > 59 || x < -150)) return 'asie';
  return stav.info[id]?.kont || 'more';
}
function dopocitejKontinentyZvirat() {
  kontinentyZvirat ||= Promise.all([nactiVrstvu('zvirata'), data('staty_hruby.json')]).then(([[z], g]) => {
    const staty = g.features.filter((f) => f.geometry).map((f) => ({
      id: f.properties.id, p: f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates, bb: bboxGeometrie(f.geometry),
    }));
    for (const f of z.features) f.properties.kont ??= kontinentZvirete(f, staty);
    nastavDataZdroje('zvirata', z);
    return z;
  }).catch((e) => {
    kontinentyZvirat = null;
    throw e;
  });
  return kontinentyZvirat;
}
const popisFiltruZvirat = () => [filtrZvirat.kont ? `zvířata ${KONT_ZVIRAT_2P[filtrZvirat.kont]}` : 'zvířata',
  filtrZvirat.biom ? `– ${PROSTREDI_ZVIRAT[filtrZvirat.biom]?.[1]}` : ''].filter(Boolean).join(' ');
async function nastavFiltrZvirat(zmena, potichu = false) {
  Object.assign(filtrZvirat, zmena);
  if (filtrZvirat.kont) {
    try {
      await dopocitejKontinentyZvirat();
    } catch {
      filtrZvirat.kont = '';
      zobrazStav('Data se nepodařilo načíst – zkontroluj připojení k internetu.', 5000);
    }
  }
  const podminky = [filtrZvirat.biom ? ['==', ['get', 'biom'], filtrZvirat.biom] : null, filtrZvirat.kont ? ['==', ['get', 'kont'], filtrZvirat.kont] : null].filter(Boolean);
  if (map?.getLayer('zvirata-ikony')) map.setFilter('zvirata-ikony', podminky.length ? ['all', ...podminky] : null);
  obnovLegendu();
  if (potichu) return;
  const z = await nactiVrstvu('zvirata').then(([d]) => d).catch(() => null);
  const jmena = new Set((z?.features || []).filter((f) => (!filtrZvirat.biom || f.properties.biom === filtrZvirat.biom)
    && (!filtrZvirat.kont || f.properties.kont === filtrZvirat.kont)).map((f) => f.properties.name));
  zobrazStav(podminky.length ? `🦁 Jen ${popisFiltruZvirat()} (${jmena.size})` : '🦁 Zase všechna zvířata světa', 5000);
}
// Legenda Zvířat světa: řádky prostředí jsou tlačítka filtru, pod nimi světadíly.
function legendaZvirat() {
  const znaky = !!pristupnost().barvoslepost;
  return [
    ...Object.entries(PROSTREDI_ZVIRAT).map(([k, [barva, text]]) => [barva, text, {
      id: k, symbol: znaky ? ZNAK_PROSTREDI[k] : '', aktivni: filtrZvirat.biom === k, klik: () => nastavFiltrZvirat({ biom: filtrZvirat.biom === k ? '' : k }),
    }]),
    [null, h('span', { class: 'stitky filtr-zvirat-kont' }, ...[['', '🌍 Celý svět'], ...Object.entries(KONT_ZVIRAT)].map(([k, n]) => h('button', {
      type: 'button', class: `stitek${filtrZvirat.kont === k ? ' aktivni' : ''}`, 'aria-pressed': String(filtrZvirat.kont === k), 'data-kont': k,
      onclick: () => nastavFiltrZvirat({ kont: k }),
    }, n)))],
    [null, filtrZvirat.biom || filtrZvirat.kont ? `Ukazuji jen ${popisFiltruZvirat()}. Klepni na stejné prostředí nebo na 🌍 Celý svět a uvidíš všechna.`
      : 'Barva kroužku = kde zvíře žije. Klepni na prostředí nebo světadíl – ukážu jen ta zvířata. Klepni na zvíře.'],
  ];
}
// Hledání podle prostředí (K262): „savana“ najde zvířata a rostliny savany – vrstva ukáže jen je.
const SLOVO_PROSTREDI = { savana: 'Savana', step: 'Step a prérie', poust: 'Poušť', prales: 'Deštný prales', les: 'Les', hory: 'Hory',
  polar: 'Polární kraje', more: 'Moře a oceány', reky: 'Řeky, jezera a mokřady', pole: 'Pole, sady a zahrady' };
async function ukazProstredi(co, k) {
  map?.flyTo({ center: [15, 15], zoom: 1.4, pitch: 0, duration: 1500 });
  if (co === 'zvirata') {
    await nastavVrstvu('zvirata', true);
    return nastavFiltrZvirat({ biom: k, kont: '' });
  }
  await nastavVrstvu('rostliny', true);
  // Filtr pod přepínačem vrstvy se dostaví po načtení dat rostlin – pak se v něm vybere prostředí.
  let vyber = null;
  for (let i = 0; i < 40 && !(vyber = document.querySelector(`#filtr-rostliny select option[value="${k}"]`)?.parentElement); i += 1) await new Promise((r) => setTimeout(r, 50));
  const { SADY2 } = await import('./sady2.js?v=fd36928f');
  const ix = SADY2.rostliny.body.map((b, i) => (SADY2.rostliny.prostredi?.[b[0]] === k ? i : -1)).filter((i) => i >= 0);
  if (vyber) {
    vyber.value = k;
    vyber.dispatchEvent(new Event('change'));
  } else {
    await modulVrstvy('rostliny').then(() => { if (map.getLayer('body-rostliny')) map.setFilter('body-rostliny', ['in', ['get', 'i'], ['literal', ix]]); }).catch(() => {});
  }
  zobrazStav(`🌱 Jen rostliny – ${PROSTREDI_ROSTLIN[k]?.[1]} (${ix.length}). Klepni na ikonku.`, 6000);
}
// znak(p): znak do rohu ikonky (K254, pro barvoslepé); obnov: překreslit i ikonky, které už mapa má.
function pridejIkonyEmoji(fc, predpona, idKlic, emojiKlic, barva, znak = null, obnov = false) {
  const hotove = new Set();
  for (const f of fc.features) {
    const zid = f.properties[idKlic];
    const emoji = f.properties[emojiKlic];
    const idIkony = `${predpona}${zid}`;
    if (hotove.has(zid) || (map.hasImage(idIkony) && !obnov)) continue;
    hotove.add(zid);
    const obrazek = ikona((g, s) => {
      const podleProstredi = typeof barva === 'function';
      const r = s / 2 - (podleProstredi ? 4 : 3);
      g.beginPath();
      g.arc(s / 2, s / 2, r, 0, Math.PI * 2);
      g.fillStyle = 'rgba(255,255,255,0.92)';
      g.fill();
      g.lineWidth = podleProstredi ? 4.5 : 3;
      g.strokeStyle = podleProstredi ? barva(f.properties) : barva;
      g.stroke();
      // Tmavý obrys kolem barevného kroužku (K255): světlé barvy prostředí (polární kraje, stepi, savany) jsou vidět
      // i na světlé mapě.
      if (podleProstredi) {
        g.beginPath();
        g.arc(s / 2, s / 2, r + 3, 0, Math.PI * 2);
        g.lineWidth = 1.5;
        g.strokeStyle = 'rgba(0,0,0,0.6)';
        g.stroke();
      }
      g.font = `${s * 0.56}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(emoji, s / 2, s / 2 + s * 0.04);
      // Znak prostředí v rohu (K254): černé kolečko s bílým znakem – rozliší se i bez barvy kroužku.
      const z = znak?.(f.properties);
      if (z) {
        const r2 = s * 0.2;
        g.beginPath();
        g.arc(s - r2 - 1, s - r2 - 1, r2, 0, Math.PI * 2);
        g.fillStyle = '#111';
        g.fill();
        g.lineWidth = 2;
        g.strokeStyle = '#fff';
        g.stroke();
        g.font = `700 ${Math.round(s * 0.26)}px sans-serif`;
        g.fillStyle = '#fff';
        g.fillText(z, s - r2 - 1, s - r2);
      }
    }, 64);
    if (map.hasImage(idIkony)) map.updateImage(idIkony, obrazek);
    else map.addImage(idIkony, obrazek, { pixelRatio: 2 });
  }
}
function ikonyZvirat(d, obnov = false) {
  pridejIkonyEmoji(d, 'zvire-', 'zid', 'ikona', (p) => PROSTREDI_ZVIRAT[p.biom]?.[0] || '#f0a92a',
    pristupnost().barvoslepost ? (p) => ZNAK_PROSTREDI[p.biom] : null, obnov);
}

// Předškolák (K261): ikonky zvířat (a tematických vrstev v body-vrstvy.js) o třetinu větší – malý prst se do nich trefí.
function velikostIkonZvirat() {
  if (!map?.getLayer('zvirata-ikony')) return;
  const k = document.body.classList.contains('predskolak') ? 1.35 : 1;
  map.setLayoutProperty('zvirata-ikony', 'icon-size', ['interpolate', ['linear'], ['zoom'], 1, 0.5 * k, 5, 0.8 * k]);
}

// Vlajky u států na mapě: obrázek se nahraje, až ho mapa poprvé potřebuje – MapLibre na něj počká
// (setMissingStyleImageResolver). Vlajka je v bílém rámečku se stínem, ať je vidět na satelitu i na barvách.
const VLAJKA_MAPA = [48, 34]; // pixelů obrázku (2× hustota → na mapě 24 × 17)
const vlajkyNaMape = new Map();
function kresliVlajku(obr) {
  const [sirka, vyska] = VLAJKA_MAPA;
  const c = document.createElement('canvas');
  c.width = sirka;
  c.height = vyska;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingQuality = 'high';
  const k = Math.min((sirka - 6) / obr.naturalWidth, (vyska - 6) / obr.naturalHeight);
  const w = Math.round(obr.naturalWidth * k);
  const v = Math.round(obr.naturalHeight * k);
  const x = Math.round((sirka - w) / 2);
  const y = Math.round((vyska - v) / 2);
  g.fillStyle = 'rgba(0, 0, 0, 0.35)';
  g.fillRect(x - 2, y, w + 5, v + 4);
  g.fillStyle = '#ffffff';
  g.fillRect(x - 2, y - 2, w + 4, v + 4);
  g.drawImage(obr, x, y, w, v);
  return g.getImageData(0, 0, sirka, vyska);
}
// S názvy států je vlajka přímo v popisku (název pod ní), s vypnutými názvy jsou na mapě jen vlajky.
// Během kvízu a her nikdy – Souboj o mapu se ptá i na vlajky.
function obnovVlajky() {
  if (!map?.getLayer('vlajky-ikony')) return;
  const zap = !!stav.vrstvy.vlajky && !predKvizem;
  const vNazvech = VLAJKY_V_NAZVECH[zap && stav.vrstvy.staty ? 'zap' : 'vyp'];
  for (let i = 1; i <= STATY_PASMA.length; i++) for (const [k, v] of Object.entries(vNazvech)) map.setLayoutProperty(`staty-popisky-${i}`, k, v);
  map.setLayoutProperty('vlajky-ikony', 'visibility', zap && !stav.vrstvy.staty ? 'visible' : 'none');
}
function dodejObrazek(id) {
  if (!id.startsWith('vlajka-') || map.hasImage(id)) return undefined;
  if (!vlajkyNaMape.has(id)) {
    vlajkyNaMape.set(id, (async () => {
      const iso2 = stav.info[id.slice(7)]?.iso2;
      let obrazek = { width: 1, height: 1, data: new Uint8Array(4) }; // bez vlajky (nebo bez internetu) nic
      if (iso2) {
        const obr = new Image();
        obr.src = `data/vlajky/${iso2}.png`;
        try {
          await obr.decode();
          obrazek = kresliVlajku(obr);
        } catch { vlajkyNaMape.delete(id); } // příště zkusit znovu
      }
      if (!map.hasImage(id)) map.addImage(id, obrazek, { pixelRatio: 2 });
    })());
  }
  return vlajkyNaMape.get(id);
}

// Dinosauři: hned emoji, pak silueta každého druhu z PhyloPic (data/dino, tools/build_dino_ikony.py) v kroužku
// podle potravy – červený masožravec, zelený býložravec. Dřív měli skoro všichni stejné 🦕/🦖.
let dinoSiluety = null;
const barvaPotravy = (p) => (p.potrava === 'masožravec' ? '#d9534f' : p.potrava === 'býložravec' ? '#4f9a3c' : '#8e6bb8');
function pridejIkonyDino(fc) {
  pridejIkonyEmoji(fc, 'dino-', 'did', 'ikona', '#7a9a3c');
  (dinoSiluety ||= data('dino/ikony.json').catch(() => ({}))).then((zdroje) => {
    for (const f of fc.features) {
      const p = f.properties;
      const z = zdroje[p.did];
      if (!z) continue;
      const obr = new Image();
      obr.onload = () => {
        const nazev = `dino-${p.did}`;
        if (!map.hasImage(nazev)) return;
        map.updateImage(nazev, ikona((g, s) => {
          g.beginPath();
          g.arc(s / 2, s / 2, s / 2 - 3, 0, Math.PI * 2);
          g.fillStyle = 'rgba(255,255,255,0.95)';
          g.fill();
          g.lineWidth = 3;
          g.strokeStyle = barvaPotravy(p);
          g.stroke();
          const k = Math.min((s * 0.72) / obr.width, (s * 0.72) / obr.height);
          g.drawImage(obr, (s - obr.width * k) / 2, (s - obr.height * k) / 2, obr.width * k, obr.height * k);
        }, 64));
      };
      obr.src = `data/${z.soubor}`;
    }
  });
}

// Podrobnější data se stáhnou až po přiblížení (rychlejší start): přesné hranice od zoomu 3,6 (1 MB),
// všechny řeky a jezera (dalších 1,3 MB) až od 4,6 – do té doby stačí 361 hlavních řek.
function nactiDetail() {
  const z = map.getZoom();
  if (!stav.detail && z >= 3.6) {
    stav.detail = true;
    map.getSource('staty').setData(dataUrl('staty.json'));
  }
  if (!stav.detailVody && z >= 4.6) {
    stav.detailVody = true;
    map.getSource('reky').setData(dataUrl('reky_vse.json'));
    map.getSource('jezera').setData(dataUrl('jezera_vse.json'));
  }
}

// ---------------------------------------------------------------- otáčení Země
// Úspora baterie: když se na glóbus nikdo nedívá (2 minuty bez dotyku), přestane se sám točit.
let otaceniOd = Date.now();
for (const ev of ['pointerdown', 'wheel', 'keydown']) document.addEventListener(ev, () => { otaceniOd = Date.now(); }, { passive: true });
function otacej() {
  if (pristupnost().bezAnimaci) return;
  if (Date.now() - otaceniOd > 120_000) { zastavOtaceni(); return; }
  if (!stav.otaceni || !map || map.getZoom() > 3.6) return;
  const c = map.getCenter();
  // essential: otáčení zapíná sám uživatel tlačítkem – má běžet, i když zařízení chce omezit pohyb.
  map.easeTo({ center: [c.lng - 5, c.lat], duration: 2000, easing: (t) => t, essential: true });
}
// Otáčení Zemí: stav je ve stav.otaceni, přepínač Otáčet Zemí (List → Vrstvy mapy → Vzhled mapy) ho ukazuje a mění.
const prepinacOtaceni = $('#otaceni-prepinac');
function zastavOtaceni() {
  if (!stav.otaceni) return;
  stav.otaceni = false;
  map?.stop();
  prepinacOtaceni.checked = false;
}
function prepniOtaceni(zap = !stav.otaceni) {
  stav.otaceni = !!zap;
  prepinacOtaceni.checked = stav.otaceni;
  if (!map) return;
  if (stav.otaceni) {
    if (map.getZoom() > 3.6) map.easeTo({ zoom: zoomCeleZeme(), pitch: 0, duration: 1200 });
    else otacej();
  } else map.stop();
}
prepinacOtaceni.checked = stav.otaceni;
prepinacOtaceni.addEventListener('change', () => { if (prepinacOtaceni.checked !== stav.otaceni) prepniOtaceni(prepinacOtaceni.checked); });
// Akce, které patří k dnešní Zemi (Celá Země, Kde jsem, Letíme do, výsledek hledání, měření, tisk), nejdřív vrátí
// glóbus z vesmíru, pravěku i minulosti – ať se nestane, že plánovač letů běží nad Marsem.
// Dobrodružství kolem světa (E073): uzel příběhu v kartě – fotka místa, text a volby, kam dál; glóbus přiletí.
function ukazPribeh(m, id, navstiveno = new Set()) {
  const u = m.PRIBEH[id];
  if (!u) return;
  navstiveno.add(id);
  naDnesniZemi();
  map?.flyTo({ center: u.bod, zoom: u.zoom, pitch: 0, bearing: 0, duration: delkaPreletu(2200), offset: posunStredu() });
  const foto = h('img', { class: 'info-foto', alt: '', hidden: true, onerror: (e) => { e.target.hidden = true; } });
  wikiSouhrn(u.wiki).then((s) => { const src = ostrejsiNahled(s); if (src) { foto.src = src; foto.alt = `Fotka: ${s.title || u.nadpis}`; foto.hidden = false; } }).catch(() => {});
  const text = h('p', { class: 'popis-mista pribeh-text' }, u.text, ' ', tlacitkoCti(() => text, 'Přečíst'));
  const mist = navstiveno.size - 2; // bez Prahy na začátku a na konci
  otevriInfo(hlavicka('Dobrodružství kolem světa', `${u.ikona} ${u.nadpis}`, u.nadpis), foto, text,
    u.volby.length
      ? h('div', { class: 'pribeh-volby' }, ...u.volby.map(([t, kam]) => h('button', { type: 'button', class: 'tlacitko-start pribeh-volba', onclick: () => ukazPribeh(m, kam, navstiveno) }, t)))
      : h('div', { class: 'info-tlacitka' }, h('p', { class: 'poznamka pribeh-pocet' }, `🌍 Navštívil jsi ${mist} ${mist <= 4 ? 'místa' : 'míst'} ve světě.`),
        h('button', { type: 'button', class: 'tlacitko-start', onclick: () => ukazPribeh(m, 'start') }, '↺ Hrát znovu')));
}

function naDnesniZemi() {
  let odkud = null;
  if (vesmir?.otevreno || nocniObloha?.otevreno) { odkud = 'z vesmíru'; vesmir?.zavri(); nocniObloha?.zavri(); }
  if (planety?.otevreno) { odkud = 'z vesmíru'; nastavVrstvu('planety', false, false); }
  if (pravek?.otevreno) { odkud = 'z pravěku'; nastavVrstvu('pravek', false, false); }
  if (dejiny?.otevreno) { odkud = 'z minulosti'; nastavVrstvu('dejiny', false, false); }
  if (odkud) zobrazStav(`🌍 Zpátky ${odkud} na dnešní Zemi.`, 3000);
  return !!odkud;
}
$('#domu').addEventListener('click', () => {
  zastavOtaceni();
  naDnesniZemi();
  map.flyTo({ center: [15, 25], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1800 });
});

// ---------------------------------------------------------------- podklady a vrstvy
// Rozmazané podklady se po přiblížení prolnou do ostrých satelitních snímků (jen online): [od zoomu, do zoomu].
const PRECHOD_NA_SATELIT = { vcera: [7.5, 9], priroda: [6.5, 8], noc: [6.5, 8] };
function nastavPodklad(id, ulozit = true) {
  if (nabidkaPodkladu && (ulozit || id !== stav.podklad)) {
    nabidkaPodkladu = null;
    obnovLegendu();
  }
  stav.podklad = id;
  chybyPodkladu.podklad = null;
  const online = navigator.onLine !== false;
  const prechod = online ? PRECHOD_NA_SATELIT[id] : null;
  for (const [pid, p] of Object.entries(PODKLADY)) {
    if (p.zdroj) map.setLayoutProperty(`podklad-${pid}`, 'visibility', pid === id || (pid === 'satelit' && prechod) ? 'visible' : 'none');
  }
  // Satelit pod jiným podkladem se načítá až od zoomu, kdy je potřeba; u Noci je ztlumený (noční pohled se světly měst).
  map.setLayerZoomRange('podklad-satelit', prechod ? prechod[0] - 0.5 : 0, 24);
  map.setPaintProperty('podklad-satelit', 'raster-brightness-max', id === 'noc' ? 0.3 : 1);
  if (prechod) map.setPaintProperty(`podklad-${id}`, 'raster-opacity', ['interpolate', ['linear'], ['zoom'], prechod[0], 1, prechod[1], id === 'noc' ? 0.55 : 0]);
  for (const l of PODROBNA_VRSTVY) map.setLayoutProperty(l, 'visibility', id === 'podrobna' ? 'visible' : 'none');
  const pol = id === 'politicka';
  for (const l of ['politicka-staty', 'politicka-jezera', 'politicka-vody-cz', 'politicka-relief']) map.setLayoutProperty(l, 'visibility', pol ? 'visible' : 'none');
  // Po přiblížení politické mapy silnice, zástavba a obce (v kvízu bez názvů).
  for (const l of POLITICKA_DETAIL) map.setLayoutProperty(l, 'visibility', pol && online && !(predKvizem && l === 'politicka-mista') ? 'visible' : 'none');
  // Na satelitu (i když se do něj po přiblížení prolne jiný snímek) názvy měst a vesnic – v kvízu ne.
  for (const l of SATELIT_DETAIL) map.setLayoutProperty(l, 'visibility', !pol && id !== 'podrobna' && online && !predKvizem ? 'visible' : 'none');
  map.setPaintProperty('pozadi', 'background-color', pol ? '#a8d5f2' : id === 'podrobna' ? '#f2efe9' : '#0b1d33');
  const svetle = PODKLADY[id].tema === 'svetle';
  map.setSky(obloha(svetle));
  for (const [l, prop, tmave, svetlo] of TEMA) if (map.getLayer(l)) map.setPaintProperty(l, prop, svetle ? svetlo : tmave);
  document.body.dataset.tema = svetle ? 'svetle' : 'tmave';
  for (const r of document.querySelectorAll('input[name="podklad"]')) r.checked = r.value === id;
  if (ulozit) {
    zvolenyPodklad = id;
    uloz();
  }
}

addEventListener('online', () => { if (map && stav.podklad && !document.body.classList.contains('jina-planeta')) nastavPodklad(stav.podklad, false); });
addEventListener('offline', () => { if (map && stav.podklad && !document.body.classList.contains('jina-planeta')) nastavPodklad(stav.podklad, false); });

// Jak blízko jde přiblížit: planety a pravěk mají jen hrubé snímky, mapy minulosti hrubé hranice.
function omezZoom() {
  if (!map) return;
  const z = planety?.aktivni ? PLANETY[planety.planeta]?.maxZoom : pravek?.otevreno ? 5.5 : dejiny?.otevreno ? 7.5 : null;
  map.setMaxZoom(z ?? 22);
}

// Dopravní kamery u silnic (vrstva Webkamery) jdou v legendě schovat – zařízení si to pamatuje.
let kameryBezDopravy = (() => {
  try { return localStorage.getItem('globus-kamery-bez-dopravy') === '1'; } catch { return false; }
})();
function prepniDopravniKamery() {
  kameryBezDopravy = !kameryBezDopravy;
  try { localStorage.setItem('globus-kamery-bez-dopravy', kameryBezDopravy ? '1' : '0'); } catch { /* soukromé okno */ }
  modulVrstvy('kamery').then((m) => m.nastavDopravu(!kameryBezDopravy));
  obnovLegendu();
  zobrazStav(kameryBezDopravy ? '🚗 Dopravní kamery u silnic jsou schované – zůstaly hory, města, sopky a lesy.' : '🚗 Dopravní kamery u silnic jsou zase vidět.', 3500);
}
// Ikonka u každé vrstvy – v dlouhém seznamu se hledá rychleji očima než podle textu (přepínače i štítky v Listu).
// Stejnou ikonku má i legenda mapy; na jedné stránce Na glóbu se žádná neopakuje (hlídá test).
const IKONY_VRSTEV = {
  staty: '🗺️', hlavni: '🏛️', pohori: '🏔️', mesta: '🏙️', hranice: '〰️', vlajky: '🏳️', svetadily: '🌍', kraje: '🏘️', hrady: '🏰', chranene: '🌲', more: '🌊',
  reky: '🏞️', jezera: '💧', krajiny: '🏜️', ostrovy: '🏝️', sit: '🌐', zvirata: '🦒', jidla: '🍲', unesco: '🗿', rekordy: '🏆', denik: '📔',
  objevene: '🛂', zeleznice: '🚆', okresy: '🚗', zeme: '🛡️', cyklostezky: '🚴', znalosti: '🧠', desky: '🧩', vodopady: '💦', olympiady: '🏅', umori: '🌊', osobnosti: '⭐', stanice: '🧊', zoo: '🦁', biomy: '🌳', pasy: '🌡️', pocasi: '⛅', noc: '🌗', pasma: '🕐', zemetreseni: '🌋', iss: '🛰️', zare: '🌌', dejiny: '📜', planety: '🪐',
  pravek: '🦕', commons: '🖼️', wiki: '📖', inat: '🐞', teren: '⛰️', radia: '📻', navstivene: '🧳', migrace: '🐾', udalosti: '💥', vitr: '🌬️',
  radar: '🌧️', snih: '❄️', letadla: '✈️', kamery: '📷', povesti: '🐉', vynalezy: '💡', ohrozena: '🐼', nastroje: '🎵', vylety: '🔦', rozhledny: '🗼', rostliny: '🌱', rostlinyCesko: '🌷', divyPrirody: '✨', gejziry: '⛲', solnaJezera: '🧂', jezeraSveta: '🦢', majaky: '⚓', orloje: '🕰️', trojmezi: '🔺', sporty: '⚽', hracky: '🧸', starovek: '🏛️', nejstarsiMesta: '🏺', mestaNaVode: '🛶', lode: '🚢', rekordniZvirata: '🐆', barevnaMista: '🌈', pravekLide: '🦴', ostrovyZvirat: '🦎', knihy: '📚', sopky: '🌋', stavby: '🏙️', mosty: '🌉', parky: '🏕️', koruna: '👑', meteority: '☄️', kosmodromy: '🚀', observatore: '🔭', jeskyne: '🦇', kanony: '🪨', ledovce: '🧊', velkeOstrovy: '🏖️', moreOceany: '🐚', prehradyCesko: '🏞️', zvirataCesko: '🦊', slavneStavby: '🗽', muzeaDeti: '🔬', panovnici: '🤴', zemedelstvi: '🌾', dobroty: '🥨', lazne: '♨️', technika: '⚙️', vyroba: '🏭', stromy: '🌳', velkamesta: '🏙️', snidane: '🥣', lesy: '🌳', letiste: '🛫', pouste: '🐪', proudy: '🌀', vyska: '🗻', mestaKruhy: '⭕', jazykoveRodiny: '🗣️',
};
const LEGENDY = {
  zemetreseni: ['🌋 Zemětřesení za 7 dní', () => [
    ['#ff3b30', 'za posledních 24 hodin'], ['#ff9f0a', 'před 1–3 dny'], ['#ffd60a', 'starší'], [null, 'Čím větší kroužek, tím silnější otřes.']]],
  iss: ['🛰️ Vesmírná stanice ISS', () => [[null, 'Tečka ukazuje, kde ISS letí teď, čára kudy poletí. Oblétne Zemi za 92 minut.'],
    [null, 'Kousek od ní letí i čínská stanice Tchien-kung a Hubbleův dalekohled 🔭.']]],
  zare: ['🌌 Polární záře teď', () => [['#39e67a', 'tady je teď šance vidět polární záři'],
    [null, 'Září, když částice ze Slunce narazí vysoko nad Zemí do vzduchu. Vidět je v noci za jasné oblohy – nejčastěji kolem polárního kruhu (Norsko, Island, Kanada). Do Česka dosáhne jen při silné sluneční bouři.']]],
  noc: ['🌗 Den a noc', () => [['rgba(5,10,30,0.75)', 'tady je teď noc'], ['#ffd36e', 'světla velkých měst ve tmě'], [null, '☀️ = tady je Slunce přímo nad hlavou.']]],
  pasma: ['🕐 Časová pásma', () => [[null, 'Pruhy = časová pásma. Číslo = o kolik hodin mají víc nebo míň než světový čas UTC (ten má Londýn v zimě). Letní čas mapa nepočítá.']]],
  pocasi: ['⛅ Počasí teď', () => [[null, 'Teplota a počasí v hlavních městech (aktualizuje se samo).']]],
  svetadily: ['🎨 Světadíly', () => Object.entries(pristupnost().barvoslepost ? SVETADILY_BARVOSLEPE : SVETADILY_BARVY).map(([k, barva]) => [barva, KONTINENT[k]])],
  pasy: ['🌡️ Teplotní pásy', () => [['#ff7a45', 'tropický (horký)'], ['#58c26a', 'mírný (jako u nás)'], ['#7cc3ff', 'polární (studený)']]],
  biomy: ['🌳 Přírodní krajiny', () => [[null, 'Každá barva je jiná krajina – seznam je ve Vrstvách mapy.']]],
  objevene: ['🛂 Moje objevené státy', () => [['#2fbf63', 'státy, které už máš v pasu']]],
  navstivene: ['🧳 Kde jsme byli', () => [['#ffb347', 'státy, kde jste byli (podle deníku)']]],
  znalosti: ['🧠 Co už umím', () => [['#2fbf63', 'umím – aspoň 2× správně a málo chyb'], ['#ffd23f', 'učím se'], ['#ff6b5a', 'pletu si – procvič v kvízu']]],
  vitr: ['🌬️ Vítr teď', () => [['rgb(120,180,255)', 'slabý vítr'], ['rgb(255,240,160)', 'středně silný'], ['rgb(255,110,80)', 'silný vítr'],
    [null, 'Čárky letí tam, kam vítr fouká.']]],
  radar: ['🌧️ Srážky – radar', () => [[null, 'Modrá a zelená = prší, žlutá a červená = hodně prší.'],
    [null, h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: (e) => prehrajRadar(e.currentTarget) }, '▶ Přehrát poslední hodinu')]]],
  snih: ['❄️ Kde leží sníh', () => [['#bfe6ff', 'sníh – jak ho viděla družice za 8 dní'], [null, 'Data jsou asi dva týdny stará – družice potřebuje víc dní, aby viděla i pod mraky.']]],
  letadla: [SLUZBA ? '✈️ Letadla – letový provoz' : '✈️ Letový provoz (ukázka)', () => [[null, SLUZBA
    ? 'Zblízka skutečná letadla, která právě letí (data adsb.fi) – čím výš letí, tím teplejší barva. Z dálky ukázka rušných tras. Klepni na letadlo.'
    : 'Letadla na nejrušnějších trasách – nejsou to skutečná letadla. Klepni na letadlo.']]],
  kamery: ['📷 Webkamery', () => [[null, 'Žluté body jsou webkamery po celém světě – na horách, u sopek, ve městech, u silnic i v lesích Kalifornie (windy.com, silniční správy a další). Když se přiblížíš nad stát, přibudou jeho další kamery. Klepni a uvidíš, jak to tam teď vypadá – v noci bývá obrázek tmavý.'],
    [null, '🚗 Schovat dopravní kamery u silnic', { id: 'doprava', aktivni: kameryBezDopravy, klik: prepniDopravniKamery }]]],
  migrace: ['🐾 Stěhování zvířat', () => [[null, 'Čáry = kudy zvířata každý rok táhnou. Klepni na zvíře.']]],
  zvirata: ['🦁 Zvířata světa', () => legendaZvirat()],
  udalosti: ['💥 Slavné sopky a zemětřesení', () => [[null, '🌋 výbuch sopky, 💥 zemětřesení – klepni a přečti si, co se stalo.']]],
  povesti: ['🐉 Pověsti a báje', () => [[null, 'Klepni na ikonku a přečti si pověst.']]],
  vynalezy: ['💡 Vynálezy', () => [[null, 'Kde a kdy lidé vymysleli kolo, papír, žárovku… Klepni na ikonku.']]],
  ohrozena: ['🐼 Ohrožená zvířata', () => [[null, 'Klepni na zvíře – dozvíš se, proč je ohrožené a jak mu pomoct.']]],
  nastroje: ['🎵 Hudební nástroje světa', () => [[null, 'Klepni na nástroj a pusť si, jak zní.']]],
  vylety: ['🔦 Jeskyně a rozhledny Česka', () => [[null, 'Tipy na výlety – klepni na ikonku.']]],
  sopky: ['🌋 Činné sopky světa', () => [[null, 'Klepni na ikonku a přečti si víc.']]],
  umori: ['🌊 Úmoří Česka', () => [...Object.values(UMORI), [null, 'Klepáč – hora, odkud teče voda do všech tří moří']]],
  zoo: ['🦁 ZOO v Česku', () => [['#5fd48a', 'zoologická zahrada'], [null, 'Klepni – zajímavost, web zoo a cesta na výlet.']]],
  zeleznice: ['🚆 Železnice Česka', () => [['#7a2e2e', 'hlavní trať'], ['#ffffff', 'velké nádraží – klepni a přečti si o něm']]],
  cyklostezky: ['🚴 Cyklostezky', () => [['#ffd43b', 'EuroVelo 7 – Labská stezka'], ['#ff922b', 'EuroVelo 4'], ['#94d82d', 'EuroVelo 9 – Jantarová'],
    ['#ff6b6b', 'EuroVelo 13 – železná opona'], ['#63e6be', 'Greenways Praha – Vídeň'], ['#4dabf7', 'Greenways Kraków – Vídeň'], ['#da77f2', 'Panevropská'], [null, 'Klepni na trasu.']]],
  zeme: ['🛡️ Čechy, Morava a Slezsko', () => [['#e85d5d', 'Čechy'], ['#4f7fd9', 'Morava'], ['#f2c230', 'Slezsko'], [null, 'Barvy jsou podle znaků zemí. Klepni na zemi.']]],
  okresy: ['🚗 Okresy a staré SPZ', () => [['#ffd27a', 'hranice okresu'], ['#ffffff', 'okresní město – klepni na tečku a uvidíš kartu města'],
    [null, 'Pod názvem je kód ze starých SPZ (do roku 2001). Klepni na okres.']]],
  stanice: ['🧊 Polární stanice', () => [['#ff4d4d', 'česká Mendelova stanice'], ['#bfe6ff', 'stanice jiných zemí'], [null, 'Klepni na stanici – co se tam zkoumá.']]],
  osobnosti: ['⭐ Slavní Češi', () => [['#ffd166', 'kde se narodili – větší kroužek = víc slavných lidí'], [null, 'Klepni na kroužek a dozvíš se, čím jsou slavní.']]],
  olympiady: ['🏅 Olympijské hry', () => [['#ff9f43', 'letní olympijské hry'], ['#74c0fc', 'zimní olympijské hry'], ['#c084fc', 'letní i zimní (Peking)'], [null, 'Klepni na město – kdy tu byly hry a české medaile.']]],
  vodopady: ['💧 Vodopády', () => [['#4fb3ff', 'vodopád – čím větší kroužek, tím vyšší'], [null, 'Klepni na vodopád a dozvíš se víc.']]],
  desky: ['🧩 Tektonické desky', () => [['#ff9a3c', 'okraj desek – rozestupují se nebo se o sebe třou'], ['#ff3b3b', 'jedna deska se podsouvá pod druhou – sopky a zemětřesení'], [null, 'Klepni na čáru a přečti si víc.']]],
  stavby: ['🏙️ Nejvyšší stavby světa', () => [[null, 'Klepni na ikonku a přečti si víc.']]],
  mosty: ['🌉 Mosty a tunely světa', () => [[null, 'Klepni na ikonku a přečti si víc.']]],
  parky: ['🏞️ Národní parky světa', () => [[null, 'Klepni na ikonku a přečti si víc.']]],
  koruna: ['👑 Koruna Země – nejvyšší hory světadílů', () => [[null, 'Klepni na ikonku a přečti si víc.']]],
  pouste: ['🏜️ Pouště světa', () => [[null, 'Klepni na ikonku a přečti si víc.']]],
  jezeraSveta: ['💧 Jezera světa', () => [[null, 'Klepni na ikonku – je jezero slané, nebo sladké?']]],
  meteority: ['☄️ Meteority a krátery', () => [[null, 'Klepni na ikonku a přečti si víc.']]],
  kosmodromy: ['🚀 Kosmodromy', () => [[null, 'Klepni na ikonku a přečti si víc.']]],
  observatore: ['🔭 Hvězdárny a observatoře', () => [[null, 'Klepni na ikonku a přečti si víc.']]],
  jeskyne: ['🦇 Jeskyně světa', () => [[null, 'Klepni na ikonku a přečti si víc.']]],
  kanony: ['🏜️ Kaňony a soutěsky', () => [[null, 'Klepni na ikonku a přečti si víc.']]],
  ledovce: ['🧊 Ledovce světa', () => [[null, 'Klepni na ikonku a přečti si víc.']]],
  velkeOstrovy: ['🏝️ Největší ostrovy světa', () => [[null, 'Klepni na ikonku – kolikátý největší ostrov to je?']]],
  moreOceany: ['🌊 Moře a oceány', () => [[null, 'Klepni na ikonku – jak je moře velké a hluboké?']]],
  prehradyCesko: ['🏞️ Přehrady a rybníky Česka', () => [[null, 'Klepni na ikonku a přečti si víc.']]],
  zvirataCesko: ['🦊 Zvířata Česka', () => [[null, 'Klepni na zvíře – kde ho můžeš potkat?']]],
  slavneStavby: ['🏛️ Slavné stavby světa', () => [[null, 'Klepni na stavbu – kdy ji postavili?']]],
  muzeaDeti: ['🔬 Muzea pro děti', () => [[null, 'Klepni na ikonku – co se tam dá zažít?']]],
  panovnici: ['🤴 Panovníci Česka', () => [[null, 'Klepni na ikonku – kdo tu žil a co po něm zůstalo?']]],
  zemedelstvi: ['🌾 Co se kde pěstuje', () => [[null, 'Klepni na ikonku – co se tam pěstuje nebo chová?']]],
  dobroty: ['🥨 Dobroty z Česka', () => [[null, 'Klepni na ikonku – jaká dobrota je odtud?']]],
  lazne: ['♨️ Lázně Česka', () => [[null, 'Klepni na ikonku – kde se léčí pramenem, koupelí nebo teplým bahnem?']]],
  technika: ['⚙️ Technické památky Česka', () => [[null, 'Klepni na ikonku – doly, vysílače, lanovky a elektrárny.']]],
  vyroba: ['🏭 Co se vyrábí v Česku', () => [[null, 'Klepni na ikonku – auta, tužky, klavíry, klobouky…']]],
  stromy: ['🌳 Stromy roku', () => [[null, 'Stromy, které lidé vybrali v anketě Strom roku – klepni na ikonku.']]],
  velkamesta: ['🏙️ Památky velkých měst', () => [[null, 'Praha, Brno, Ostrava, Plzeň, Olomouc a Budějovice – klepni na ikonku.']]],
  snidane: ['🥣 Odkud je moje snídaně?', () => [[null, 'Klepni na ikonku – kde roste nejvíc kakaa, kávy nebo banánů?']]],
  rostliny: ['🌱 Rostliny světa', () => [...Object.values(PROSTREDI_ROSTLIN), [null, 'Barva kroužku = kde rostlina roste. Klepni na ikonku – největší květ, nejvyšší strom, obří leknín…']]],
  rostlinyCesko: ['🌷 Vzácné rostliny Česka', () => [[null, 'Chráněné rostliny – v přírodě je jen fotografuj, netrhej! Klepni na ikonku.']]],
  divyPrirody: ['✨ Divy přírody', () => [[null, 'Sedm divů přírody vybrali v roce 2011 lidé z celého světa v hlasování. Klepni na ikonku.']]],
  gejziry: ['⛲ Gejzíry a horké prameny', () => [[null, 'Gejzír je pramen, ze kterého čas od času vystříkne voda vysoko do vzduchu. Klepni na ikonku.']]],
  solnaJezera: ['🧂 Solná jezera a pláně', () => [[null, 'Když voda z jezera bez odtoku vysychá, sůl zůstává – a jezero je čím dál slanější. Klepni na ikonku.']]],
  majaky: ['⚓ Majáky světa', () => [[null, 'Maják v noci svítí lodím, aby nenarazily na skály a našly cestu do přístavu. Klepni na ikonku.']]],
  orloje: ['🕰️ Orloje a slavné hodiny', () => [[null, 'Orloj jsou hodiny, které ukazují i polohu Slunce, Měsíce a hvězd. Klepni na ikonku.']]],
  trojmezi: ['🔺 Trojmezí', () => [[null, 'Trojmezí je místo, kde se potkávají hranice tří států. Česko jich má čtyři. Klepni na ikonku.']]],
  sporty: ['🏅 Odkud jsou sporty', () => [[null, 'Kde vznikly sporty, které hrajeme – od fotbalu po nohejbal. Klepni na ikonku.']]],
  hracky: ['🧸 Odkud jsou hry a hračky', () => [[null, 'Kde vymysleli šachy, lego, matrjošku nebo pexeso. Klepni na ikonku.']]],
  starovek: ['🏛️ Dávné civilizace', () => [[null, 'Egypťané, Řekové, Římané, Mayové, Inkové… kde žili a co vymysleli. Klepni na ikonku.']]],
  nejstarsiMesta: ['🏺 Nejstarší města světa', () => [[null, 'Nejstarší města světa – v Jerichu, Damašku nebo Plovdivu lidé bydlí tisíce let, z jiných, třeba z Caralu, zbyly jen ruiny. Klepni na ikonku.']]],
  mestaNaVode: ['🛶 Města na vodě', () => [[null, 'Města a vesnice, kde se jezdí na lodích místo aut. Klepni na ikonku.']]],
  lode: ['🚢 Slavné lodě a vraky', () => [[null, 'Kde dnes leží nebo stojí slavné lodě – vraky i muzea. Klepni na ikonku.']]],
  rekordniZvirata: ['🏆 Rekordní zvířata', () => [[null, 'Nejrychlejší, největší i nejstarší zvířata a kde žijí. Klepni na ikonku.']]],
  barevnaMista: ['🌈 Barevná místa Země', () => [[null, 'Duhové hory, růžová a červená jezera, barevné řeky i svítící pláž. Klepni na ikonku.']]],
  pravekLide: ['🦴 Naleziště pravěkých lidí', () => [[null, 'Kde se našly kosti, stopy a výtvory pravěkých lidí – od Lucy po Věstonickou venuši. Klepni na ikonku.']]],
  ostrovyZvirat: ['🏝️ Ostrovy zvláštních zvířat', () => [[null, 'Ostrovy se zvířaty, která jinde nežijí – lemuři, kivi, varani, dodo… Klepni na ikonku.']]],
  knihy: ['📚 Místa ze slavných knih', () => [[null, 'Kde se odehrávají slavné knížky – Heidi, Pipi, Malý princ, Medvídek Pú, Rumcajs… Klepni na ikonku.']]],
  lesy: ['🌳 Lesy a pralesy', () => [[null, 'Klepni na ikonku – deštné pralesy, tajga, sekvoje i pralesy v Česku.']]],
  rozhledny: ['🗼 Rozhledny Česka', () => [[null, '100 rozhleden – klepni na ikonku: jak je vysoká, kdy ji postavili a fotka.']]],
  letiste: ['✈️ Letiště', () => [[null, 'Letiště Česka, nejzajímavější a nejrušnější letiště světa. Tři písmena jsou kód letiště (PRG = Praha, ATL = Atlanta).']]],
  proudy: ['🌊 Mořské proudy', () => [['#ff6b4a', 'teplý proud'], ['#4fb3ff', 'studený proud'], [null, 'Čárky plují po směru proudu.']]],
  vyska: ['🗻 Výšková mapa', () => [['#08306b', 'hlubiny oceánu'], ['#3a7bd5', 'mělké moře'], ['#7cc36b', 'nížiny'], ['#e8d58a', 'vrchoviny'], ['#8a5a3c', 'hory'], ['#ffffff', 'velehory nad 5 000 m']]],
  mestaKruhy: ['⭕ Města Česka', () => [['#ff7eb6', 'čím větší kruh, tím víc obyvatel'], ['#ffc2dc', 'menší obce – kde jsou tečky hustě, bydlí hodně lidí']]],
  jazykoveRodiny: ['🗣️ Jazykové rodiny', () => [['#e8743b', 'slovanské'], ['#4fb3ff', 'románské'], ['#5be37d', 'germánské'], ['#b06bff', 'ugrofinské'],
    ['#ffd54a', 'turkické'], ['#c9a27e', 'semitské'], ['#ff7eb6', 'indoíránské'], ['#ff5d5d', 'čínsko-tibetské'], ['#6ad1e3', 'austronéské'], ['#9aa3ad', 'jiné'],
    [null, h('div', { class: 'stitky rodiny-pozdravy' }, ...RODINY_POZDRAVY.map(([nazev, staty]) => h('button', {
      type: 'button', class: 'stitek', onclick: () => prehrajPozdravyRodiny(staty),
    }, `🔊 ${nazev}`)))]]],
};
// Pozdravy jazykové rodiny (F060): příbuzné jazyky znějí podobně – „dobrý den“ česky, slovensky, polsky, rusky…
// Text se ukáže vždy, přečte se hlasem tabletu, který ten jazyk umí (jinak jen napsaný).
const RODINY_POZDRAVY = [['slovanské', ['CZE', 'SVK', 'POL', 'RUS', 'HRV']], ['románské', ['ITA', 'ESP', 'FRA', 'PRT', 'ROU']],
  ['germánské', ['DEU', 'NLD', 'GBR', 'SWE', 'NOR']], ['ugrofinské', ['HUN', 'FIN', 'EST']]];
function prehrajPozdravyRodiny(staty) {
  const pozdravy = staty.map((id) => [stav.info[id]?.name, pozdravStatu(stav.info[id])]).filter(([n, p]) => n && p?.text);
  zobrazStav(`🗣️ ${pozdravy.map(([n, p]) => `${p.text} (${n})`).join(' · ')}`, 15000);
  pozdravy.forEach(([, p], i) => mluvJazykem(p.text, p.jazyk, i > 0));
  return pozdravy.length;
}
function prehrajRadar(tlacitko) {
  modulVrstvy('radar').then((r) => r.prehraj((cas) => {
    if (tlacitko.isConnected) tlacitko.textContent = cas ? `⏵ ${cas.toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' })}` : '▶ Přehrát poslední 2 hodiny';
  }));
}
function obnovLegendu() {
  const el = $('#legenda-mapy');
  if (!el || !map) return;
  const vRezimu = predKvizem || planety?.otevreno || pravek?.otevreno || dejiny?.otevreno;
  const zapnute = vRezimu ? [] : Object.keys(LEGENDY).filter((id) => stav.vrstvy[id]);
  const aktivni = document.activeElement;
  const fokusVLegende = el.contains(aktivni);
  const obsahPred = el.querySelector('.legenda-mapy-obsah');
  const posun = obsahPred?.scrollTop || 0;
  const volba = vRezimu ? null : nabidkaPodkladu;
  el.hidden = !zapnute.length && !volba;
  if (el.hidden) {
    el.replaceChildren();
    if (fokusVLegende) $('#objevuj-tlacitko').focus({ preventScroll: true });
    return;
  }
  const podkladTl = volba && h('button', { type: 'button', class: 'legenda-podklad tlacitko-sekundarni', onclick: () => {
    nabidkaPodkladu = null;
    obnovLegendu();
    if (volba.vratit) nastavPodklad(volba.vratit);
    else ovladani?.otevri('vrstvy:vzhled');
    zobrazStav('');
  } }, volba.vratit ? 'Vrátit původní podklad' : 'Vybrat podklad');
  const volby = podkladTl ? [podkladTl] : [];
  const fokusPodkladu = aktivni?.classList.contains('legenda-podklad') ? podkladTl : null;
  if (!zapnute.length) {
    el.classList.add('sbalena');
    el.replaceChildren(podkladTl);
    if (fokusVLegende) podkladTl.focus({ preventScroll: true });
    return;
  }
  // Legenda jde sbalit na jeden řádek (B024) – zařízení si to pamatuje.
  let ulozeno = null;
  try { ulozeno = localStorage.getItem('globus-legenda-sbalena'); } catch { /* soukromé okno */ }
  ulozeno ??= legendaSbalena;
  // Telefon (i naležato): ze začátku sbalená, dokud ji dítě samo nerozbalí.
  const telefon = innerWidth < 600 || (innerWidth < 900 && innerWidth > innerHeight && innerHeight <= 520);
  const sbalena = ulozeno === '1' || (ulozeno === null && telefon);
  el.classList.toggle('sbalena', sbalena);
  const prepni = () => {
    const nova = sbalena ? '0' : '1';
    // Když úložiště zápis nepřijme (soukromé okno), platí volba aspoň do zavření stránky.
    try { localStorage.setItem('globus-legenda-sbalena', nova); legendaSbalena = null; } catch { legendaSbalena = nova; }
    obnovLegendu();
  };
  const tlacitko = h('button', { type: 'button', class: 'legenda-mapy-sbalit', 'aria-expanded': String(!sbalena), onclick: prepni },
    sbalena ? `🗺️ Legenda (${zapnute.length}) ▸` : '▾ Sbalit legendu');
  const vrstvy = h('button', { type: 'button', class: 'legenda-vrstvy', 'aria-controls': 'list',
    onclick: () => ovladani?.otevri('objevuj', { naGlobu: true, aktivni: true }) }, 'Vrstvy');
  const radek = h('div', { class: 'legenda-mapy-lista' }, tlacitko, akceSCtenim(vrstvy, null, 'legenda-volba', { tridaHlasu: 'hlas-v-rohu' }));
  if (sbalena) {
    el.replaceChildren(...volby, radek);
    if (fokusVLegende) (fokusPodkladu || tlacitko).focus({ preventScroll: true });
    return;
  }
  // 🔊 Přečíst legendu (I100) – i dítě, které ještě nečte, se dozví, co barvy na mapě znamenají.
  const obsahLegendy = h('div', { class: 'legenda-mapy-obsah' });
  radek.append(tlacitkoCti(obsahLegendy, 'Přečíst legendu', { uvod: 'Co je na mapě.' }));
  el.replaceChildren(radek, obsahLegendy);
  obsahLegendy.replaceChildren(...volby, ...zapnute.map((id) => {
    const [nadpisLegendy, polozky] = LEGENDY[id];
    const nadpis = IKONY_VRSTEV[id] ? nadpisLegendy.replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u, `${IKONY_VRSTEV[id]} `) : nadpisLegendy;
    return h('section', { class: 'legenda-mapy-blok', 'data-vrstva': id },
      h('div', { class: 'legenda-mapy-hlava' }, h('strong', {}, nadpis),
        h('button', { type: 'button', class: 'legenda-mapy-vypnout', 'aria-label': `Vypnout: ${nadpis}`, onclick: () => nastavVrstvu(id, false) }, 'Vypnout')),
      ...polozky().map(([barva, text, volby]) => {
        const znacka = barva ? h('span', { class: 'legenda-mapy-barva', style: `background:${barva}` }, volby?.symbol || '') : null;
        // Řádek legendy jako filtr (K234): klepnutí ukáže na mapě jen to, co řádek popisuje.
        return volby?.klik
          ? h('button', { type: 'button', class: `legenda-mapy-radek legenda-filtr${volby.aktivni ? ' aktivni' : ''}`, 'aria-pressed': String(!!volby.aktivni),
            'data-filtr': volby.id || '', onclick: volby.klik }, znacka, text)
          : h('p', { class: 'legenda-mapy-radek' }, znacka, text);
      }),
      cerstvost[id] ? h('p', { class: 'legenda-mapy-zdroj' }, cerstvost[id]) : null);
  }));
  obsahLegendy.scrollTop = posun;
  if (fokusVLegende) {
    const vrstva = aktivni.closest('[data-vrstva]')?.dataset.vrstva;
    const blok = vrstva && obsahLegendy.querySelector(`[data-vrstva="${CSS.escape(vrstva)}"]`);
    const cil = blok && [...blok.querySelectorAll('button')].find((b) =>
      aktivni.hasAttribute('data-filtr') ? b.dataset.filtr === aktivni.dataset.filtr : b.textContent === aktivni.textContent);
    (cil || fokusPodkladu || tlacitko).focus({ preventScroll: true });
  }
}

// Vrstvy, které obarvují celé státy nebo krajiny – najednou jen jedna (i s tematickou mapou), jinak se barvy míchají.
const BARVY_STATU = { svetadily: 'Světadíly barevně', biomy: 'Přírodní krajiny', pasy: 'Teplotní pásy', objevene: 'Moje objevené státy', navstivene: 'Kde jsme byli', znalosti: 'Co už umím' };
function jenJednyBarvy(ponechat, ulozit = true) {
  const vypnute = [];
  for (const [jine, nazev] of Object.entries(BARVY_STATU)) {
    if (jine !== ponechat && stav.vrstvy[jine]) {
      nastavVrstvu(jine, false, ulozit);
      vypnute.push(nazev);
    }
  }
  if (ponechat !== 'tema' && stav.tema && stav.tema !== 'zadne') {
    nastavTema('zadne');
    const vyber = $('#tema-vyber');
    if (vyber) vyber.value = 'zadne';
    vypnute.push('tematická mapa');
  }
  if (vypnute.length) zobrazStav(`🎨 Barvy na mapě jsou jen jedny najednou – vypnul jsem: ${vypnute.join(', ')}.`, 5000);
}
async function nastavVrstvu(id, zap, ulozit = true, zPanelu = false) {
  if (zap && BARVY_STATU[id] && !stav.vrstvy[id]) jenJednyBarvy(id, ulozit);
  stav.vrstvy[id] = zap;
  const v = VRSTVA[id];
  if (id === 'zvirata' && zap) velikostIkonZvirat();
  if (id === 'zvirata' && !zap && (filtrZvirat.kont || filtrZvirat.biom)) nastavFiltrZvirat({ kont: '', biom: '' }, true);
  const cb = document.getElementById(`vrstva-${id}`);
  if (cb) cb.checked = zap;
  pocitejVrstvy();
  ovladani?.obnov();
  if (id === 'vlajky') {
    if (zPanelu) stav.vlajkyZTematu = false;
    const vTematu = document.getElementById('tema-vlajky');
    if (vTematu) vTematu.checked = zap;
  }
  if ((ulozit || zPanelu) && zvoleneVrstvy[id] !== undefined) zvoleneVrstvy[id] = zap;
  if (ulozit) uloz();
  if (v.nacti && zap) {
    try {
      await nactiVrstvu(v.nacti);
    } catch (e) {
      console.warn(v.nacti, e);
      zobrazStav('Data se nepodařilo načíst – zkontroluj připojení k internetu.', 5000);
    }
  }
  if (!stav.vrstvy[id] && zap) return; // mezitím vypnuto
  if (v.vrstvy && !predKvizem) for (const l of v.vrstvy) if (map.getLayer(l)) map.setLayoutProperty(l, 'visibility', zap ? 'visible' : 'none');
  if (id === 'vlajky' || id === 'staty') obnovVlajky();
  if (v.sluzba) fotky.nastav(v.sluzba, zap);
  if (v.zive) ziva.nastav(v.zive, zap);
  // Světla velkých měst na noční straně (I043) – data měst se načtou při prvním zapnutí dne a noci.
  if (zap && v.zive === 'noc' && !ziva.svetla) {
    data('mesta.json').then((d) => ziva.nastavSvetla(d.features.filter((f) => (f.properties.pop || 0) >= 5e5)
      .map((f) => [...f.geometry.coordinates, f.properties.pop >= 5e6 ? 3 : f.properties.pop >= 2e6 ? 2 : 1]))).catch(() => {});
  }
  if (v.akce === 'teren') nastavTeren(zap);
  if (v.akce === 'objevene' && zap) obarviObjevene();
  if (v.akce === 'navstivene' && zap) obarviNavstivene();
  if (v.akce === 'umori' && zap) nactiCesko().catch(() => {});
  if (v.akce === 'znalosti' && zap) obarviZnalosti();
  if (v.modul && (zap || modulyVrstev[v.modul])) {
    modulVrstvy(v.modul).then((m) => m.nastav(zap, v.modul === 'trasy' ? { onKlik: (zvire) => ukazMigraci(zvire) } : undefined))
      .catch(() => {
        sluzbaNejde(v.nazev);
        // Vrstva, která se nenačetla (třeba bez internetu), se odškrtne – další zapnutí to zkusí znovu.
        if (zap) {
          stav.vrstvy[id] = false;
          const cb = document.getElementById(`vrstva-${id}`);
          if (cb && 'checked' in cb) cb.checked = false;
          ovladani?.obnov();
        }
      });
  }
  if (v.akce === 'pocasi') nastavPocasi(zap);
  if (v.akce === 'dejiny') {
    if (zap) {
      if (planety?.otevreno) nastavVrstvu('planety', false, false);
      if (pravek?.otevreno) nastavVrstvu('pravek', false, false);
      dejiny?.otevri();
    } else dejiny?.zavri();
  }
  if (v.akce === 'pravek') {
    if (zap) {
      if (dejiny?.otevreno) nastavVrstvu('dejiny', false, false);
      if (planety?.otevreno) nastavVrstvu('planety', false, false);
      pravek?.otevri();
    } else pravek?.zavri();
  }
  if (v.akce === 'planety') {
    if (zap) {
      if (pravek?.otevreno) nastavVrstvu('pravek', false, false);
      if (dejiny?.otevreno) nastavVrstvu('dejiny', false, false);
      planety?.otevri();
    } else planety?.zavri();
  }
  if (['dejiny', 'pravek', 'planety'].includes(v.akce)) {
    omezZoom();
    // Tlačítko režimu v panelu ukáže, že je režim zapnutý.
    const tl = document.getElementById(`vrstva-${id}`);
    if (tl?.tagName === 'BUTTON') tl.classList.toggle('zapnuto', zap);
  }
  obnovLegendu();
  if (id === 'noc') ukazStrojCasu(zap);
  if (id === 'sit') $('#souradnice').hidden = !zap;
  // Stín noci je vidět jen na celé Zemi – z přiblížení se oddálit.
  if (id === 'noc' && zap && zPanelu && map.getZoom() > 3) map.easeTo({ zoom: zoomCeleZeme(), pitch: 0, duration: 1500 });
  if (id === 'biomy') ukazLegenduKrajin(zap);
  if (id === 'hrady') {
    ukazFiltrHradu(zap);
    if (zap && zPanelu && map.getZoom() < 5.2) priletNaRamecek([12.09, 48.55, 18.86, 51.06], 7);
  }
  if (id === 'rostliny' || id === 'rostlinyCesko' || id === 'zvirataCesko') ukazFiltrRostlin(id, zap);
  if (zap && zPanelu && id === 'radia') zobrazStav('📻 Klepni na zelenou tečku a poslouchej rádio, které tam právě vysílá.', 6000);
  if (zap && zPanelu && id === 'iss') zobrazStav('ISS obletí Zemi asi za hodinu a půl. Klikni na ni a uvidíš, nad kterým státem právě letí.', 6000);
  if (zap && zPanelu && (id === 'kraje' || id === 'chranene') && map.getZoom() < 5) zobrazStav('Přibliž se na Česko – kraje, města, parky a hory Česka se ukážou po přiblížení.', 6000);
}

// Na dotyk ani myší se mapa omylem nenakloní ani neotočí – náklon a otáčení jen v režimu „Hory ve 3D“.
function povolNaklon(zap) {
  if (!map) return;
  if (zap) {
    map.dragRotate.enable();
    map.touchPitch.enable();
    map.touchZoomRotate.enableRotation();
  } else {
    map.dragRotate.disable();
    map.touchPitch.disable();
    map.touchZoomRotate.disableRotation();
  }
}
function nastavTeren(zap) {
  povolNaklon(zap);
  if (zap) {
    map.setTerrain({ source: 'dem', exaggeration: 1.5 });
    zastavOtaceni();
    if (map.getPitch() < 35) map.easeTo({ pitch: 62, duration: 1400 });
    if (map.getZoom() < 5) zobrazStav('Hory ve 3D: přibliž se třeba na Alpy nebo Himálaj a nakloň pohled pravým tlačítkem / dvěma prsty.', 7000);
  } else {
    map.setTerrain(null);
    if (map.getPitch() > 0) map.easeTo({ pitch: 0, duration: 900 });
  }
}

function vykresliPanelVrstev() {
  const nahledy = {
    satelit: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/3/2/4',
    priroda: 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/GoogleMapsCompatible_Level8/3/2/4.jpeg',
    noc: 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/2016-01-01/GoogleMapsCompatible_Level8/3/2/4.png',
    vcera: PODKLADY.vcera.zdroj.tiles[0].replace('{z}/{y}/{x}', '2/1/2'),
  };
  const box = $('#podklady');
  for (const [id, p] of Object.entries(PODKLADY)) {
    box.append(h('label', { class: 'podklad' },
      h('input', { type: 'radio', name: 'podklad', value: id, checked: id === stav.podklad, onchange: () => nastavPodklad(id) }),
      h('span', { class: `podklad-nahled podklad-${id}`, style: nahledy[id] ? `background-image:url("${nahledy[id]}")` : null }),
      h('span', { class: 'podklad-text' }, h('strong', {}, p.nazev))));
  }
  const sk = $('#skupiny');
  const ikonaVrstvy = (v) => h('span', { class: 'vrstva-ikona', 'aria-hidden': 'true' }, IKONY_VRSTEV[v.id] || '•');
  const bezIkony = (t) => t.replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u, '');
  // Skupiny = stránky Na glóbu v Listu (NA_GLOBU v objevuj.js), k tomu Vzhled mapy a režimy (ty jsou v nabídce jako dlaždice).
  const POZNAMKY = { cesko: 'Ukáže se po přiblížení na Česko.' };
  // Režimy (minulost, planety, pravěk) nejsou vrstva, ale přepnou celý glóbus – proto tlačítko, ne přepínač.
  // I přepínače skrytých témat (Pro rodiče) – List je schová a ukáže, jakmile je rodiče zase povolí.
  // Přepínač vrstvy dnešní Země vrátí glóbus z vesmíru, pravěku nebo minulosti (jinak by se vrstva po návratu
  // ukázala jinak, než říká přepínač).
  const radekVrstvy = (v) => (v.rezim
    ? h('button', { type: 'button', id: `vrstva-${v.id}`, class: 'tlacitko-sekundarni vrstva-rezim', onclick: () => nastavVrstvu(v.id, !stav.vrstvy[v.id], true, true) }, ikonaVrstvy(v), `${bezIkony(v.nazev)} →`)
    : h('label', { class: 'prepinac' },
      h('input', { type: 'checkbox', id: `vrstva-${v.id}`, checked: stav.vrstvy[v.id], onchange: (e) => { naDnesniZemi(); nastavVrstvu(v.id, e.target.checked, true, true); if (e.target.checked) { zaznamenejZacatek(`vrstva:${v.id}`); ukazVrstvuNaMape(v.id); } } }),
      h('span', { class: 'prepinac-ui', 'aria-hidden': 'true' }),
      ikonaVrstvy(v),
      h('span', { class: `prepinac-text ikona-${v.id}` }, v.nazev, BARVY_STATU[v.id] ? h('span', { class: 'vrstva-barvy', title: 'Barví státy – najednou jen jedny barvy' }, ' 🎨') : null)));
  const skupinyVrstev = [...NA_GLOBU, { id: 'vzhled', ikona: '⚙️', nazev: 'Vzhled mapy', vrstvy: VZHLED },
    { id: 'svety', ikona: '🕰️', nazev: 'Cestuj časem a vesmírem', vrstvy: ['dejiny', 'planety', 'pravek', 'noc'] }];
  for (const s of skupinyVrstev) {
    const vrstvy = s.vrstvy.map((id) => VRSTVA[id]).filter(Boolean);
    sk.append(h('section', { 'data-skupina': s.id },
      // Nadpis skupiny je v hlavičce Listu; ve Vzhledu mapy odděluje přepínače od podkladu.
      s.id === 'vzhled' ? h('h3', { class: 'vrstvy-podnadpis' }, 'Názvy, čáry a 3D') : h('h3', {}, `${s.ikona} ${s.nazev}`),
      POZNAMKY[s.id] ? h('p', { class: 'poznamka' }, POZNAMKY[s.id]) : null,
      // Příroda a Česko: nahoře co je nakreslené v mapě (názvy, čáry, plochy), pod tím místa s ikonkou a kartou.
      // Ikonka zvlášť – anglický režim přeloží samotný text a čtečka ikonku nečte.
      ...(s.mapa ? [
        h('h3', { class: 'vrstvy-podnadpis' }, h('span', { 'aria-hidden': 'true' }, '🗺️ '), 'Na mapě'), ...vrstvy.filter((v) => s.mapa.includes(v.id)).map(radekVrstvy),
        h('h3', { class: 'vrstvy-podnadpis' }, h('span', { 'aria-hidden': 'true' }, '📍 '), 'Zajímavá místa'), ...vrstvy.filter((v) => !s.mapa.includes(v.id)).map(radekVrstvy),
      ] : vrstvy.map(radekVrstvy))));
    if (s.id === 'barvy') {
      sk.append(h('section', { 'data-skupina': 'barvy' },
        h('h3', { class: 'vrstvy-podnadpis' }, '🎨 Obarvi státy podle…'),
        h('select', { id: 'tema-vyber', class: 'tema-vyber', 'aria-label': 'Tematická mapa', onchange: (e) => nastavTema(e.target.value) },
          ...Object.entries(TEMATA_MAPY).map(([k, t]) => h('option', { value: k }, t.nazev))),
        h('div', { id: 'legenda-tema', class: 'legenda legenda-tema', hidden: true })));
    }
  }
  pocitejVrstvy();
}
// Přepínač Na glóbu: vrstva Česka zapnutá nad celou Zemí by nebyla vidět – glóbus se na Česko přiblíží.
const VRSTVY_CESKA = new Set(NA_GLOBU.find((g) => g.id === 'cesko')?.vrstvy || []);
function ukazVrstvuNaMape(id) {
  if (!map || predKvizem) return;
  if (id === 'hlavni' && map.getZoom() < ZOOM_HLAVNICH_MEST && !map.isMoving()) {
    zastavOtaceni();
    map.easeTo({ zoom: ZOOM_HLAVNICH_MEST + 0.3, duration: 450 });
  }
  if (!VRSTVY_CESKA.has(id) || id === 'hrady' || map.getZoom() >= 5) return;
  zastavOtaceni();
  priletNaRamecek([12.09, 48.55, 18.86, 51.06], 7);
}
// U nadpisu skupiny ve Vrstvách: kolik je v ní zapnutých vrstev („· 2 zapnuté“).
function pocitejVrstvy() {
  for (const sek of document.querySelectorAll('#skupiny > section')) {
    const nadpis = sek.querySelector('h3');
    const pocet = [...sek.querySelectorAll('input[type=checkbox]')].filter((c) => c.checked).length;
    if (!nadpis || !sek.querySelector('input[type=checkbox]')) continue;
    let el = nadpis.querySelector('.vrstvy-pocet');
    if (!el) nadpis.append(el = h('span', { class: 'vrstvy-pocet' }));
    el.textContent = pocet ? `· ${pocet} ${pocet === 1 ? 'zapnutá' : pocet < 5 ? 'zapnuté' : 'zapnutých'}` : '';
  }
}
vykresliPanelVrstev();
// „Výchozí vrstvy“: když je zapnuto moc věcí najednou, vrátí mapu do původního stavu (satelit, hranice, názvy…).
function vychoziVrstvy() {
  if (!map) return;
  // Během kvízu a skládačky si mapu nastavuje hra sama (a po konci ji vrátí).
  if (predKvizem) return zobrazStav('Během kvízu nebo hry se vrstvy nemění – nejdřív ji ukonči.', 4000);
  for (const v of Object.values(VRSTVA)) {
    if (stav.vrstvy[v.id] !== v.zap) nastavVrstvu(v.id, v.zap, false, true);
    if (zvoleneVrstvy[v.id] !== undefined) zvoleneVrstvy[v.id] = v.zap;
  }
  if (stav.tema && stav.tema !== 'zadne') {
    nastavTema('zadne');
    const vyber = $('#tema-vyber');
    if (vyber) vyber.value = 'zadne';
  }
  nastavPodklad('satelit');
  zobrazStav('↺ Mapa a vrstvy jsou zase jako na začátku.', 4000);
}
$('#vrstvy-vychozi').addEventListener('click', vychoziVrstvy);
// „Vypnout vše“: čistý glóbus bez názvů, hranic i barev – na zkoušení zpaměti nebo na hezký pohled.
function vypniVsechnyVrstvy() {
  if (!map) return;
  if (predKvizem) return zobrazStav('Během kvízu nebo hry se vrstvy nemění – nejdřív ji ukonči.', 4000);
  for (const v of Object.values(VRSTVA)) {
    if (stav.vrstvy[v.id]) nastavVrstvu(v.id, false, false, true);
    if (zvoleneVrstvy[v.id] !== undefined) zvoleneVrstvy[v.id] = false;
  }
  if (stav.tema && stav.tema !== 'zadne') {
    nastavTema('zadne');
    const vyber = $('#tema-vyber');
    if (vyber) vyber.value = 'zadne';
  }
  uloz();
  zobrazStav('🧹 Vrstvy jsou vypnuté – čistý glóbus. Zpátky je vrátí „↺ Výchozí vrstvy“.', 5000);
}
$('#vrstvy-vypnout').addEventListener('click', vypniVsechnyVrstvy);

// ---------------------------------------------------------------- Moje mapy (dávka 560)
// Rychlé mapy v Listu (Objevuj → Vrstvy mapy, a v Moje): ↺ Výchozí, 🧹 Čistý glóbus a vlastní uložené sady vrstev.
// Živé služby a fotky se po novém načtení samy nezapínají (viz zvoleneVrstvy) – uložená mapa je zapne jedním klepnutím.
const prepinaceMap = () => new Set([...NA_GLOBU.flatMap((g) => g.vrstvy), ...VZHLED].filter((id) => VRSTVA[id] && !VRSTVA[id].rezim && !skrytaVrstva(id)));
const temaTed = () => (stav.tema && stav.tema !== 'zadne' && TEMATA_MAPY[stav.tema] ? stav.tema : null);
const mapaTed = () => ({ vrstvy: [...prepinaceMap()].filter((id) => stav.vrstvy[id]), podklad: zvolenyPodklad, tema: temaTed() });
const vychoziMapa = () => ({ id: 'vychozi', nazev: 'Výchozí', vrstvy: [...prepinaceMap()].filter((id) => VRSTVA[id].zap), podklad: 'satelit', tema: null });
const CISTA_MAPA = { id: 'cista', nazev: 'Čistý glóbus', vrstvy: [], podklad: null, tema: null };
const popisVrstvy = (id) => (VRSTVA[id] ? { nazev: VRSTVA[id].nazev, ikona: IKONY_VRSTEV[id] || '•' } : null);
function popisMapy(m, vychozi) {
  if (m.id === 'vychozi') return { id: m.id, nazev: m.nazev, ikony: '↺', popis: 'Mapa a vrstvy jako na začátku' };
  if (m.id === 'cista') return { id: m.id, nazev: m.nazev, ikony: '🧹', popis: 'Bez názvů, hranic i barev' };
  const { navic } = navicProti(m, vychozi);
  const tema = m.tema && TEMATA_MAPY[m.tema] ? [TEMATA_MAPY[m.tema].nazev] : [];
  const ikony = [...new Set([...(tema.length ? ['🎨'] : []), ...navic.map((id) => IKONY_VRSTEV[id]).filter(Boolean)])];
  return { id: m.id, nazev: m.nazev, ikony: ikony.slice(0, 3).join('') || '🗺️', popis: [...tema, ...navic.map((id) => VRSTVA[id]?.nazev).filter(Boolean)].join(', ') || m.nazev };
}
function stavMap() {
  const p = prepinaceMap();
  const ted = mapaTed();
  const vychozi = vychoziMapa();
  const ulozene = nactiMapy();
  const aktivni = [vychozi, CISTA_MAPA, ...ulozene].find((m) => stejnaMapa(m, ted, p))?.id || null;
  return {
    vestavene: [popisMapy(vychozi, vychozi), popisMapy(CISTA_MAPA, vychozi)],
    ulozene: ulozene.map((m) => popisMapy(m, vychozi)),
    aktivni, lzeUlozit: !aktivni && ulozene.length < NEJVIC_MAP,
  };
}
function zapniMapu(m, { tise = false } = {}) {
  if (!map) return false;
  if (predKvizem) {
    zobrazStav('Během kvízu nebo hry se vrstvy nemění – nejdřív ji ukonči.', 4000);
    return false;
  }
  const chci = new Set(m.vrstvy);
  for (const id of prepinaceMap()) {
    const zap = chci.has(id);
    if (!!stav.vrstvy[id] !== zap) nastavVrstvu(id, zap, false, true);
    if (zvoleneVrstvy[id] !== undefined) zvoleneVrstvy[id] = zap;
  }
  const tema = m.tema && TEMATA_MAPY[m.tema] ? m.tema : 'zadne';
  if ((temaTed() || 'zadne') !== tema) {
    nastavTema(tema);
    const vyber = $('#tema-vyber');
    if (vyber) vyber.value = tema;
  }
  if (m.podklad && PODKLADY[m.podklad] && m.podklad !== zvolenyPodklad) nastavPodklad(m.podklad);
  uloz();
  if (!tise) zobrazStav(`⭐ Na glóbu je tvoje mapa „${m.nazev}“.`, 3000);
  return true;
}
function pouzijMapu(id) {
  if (id === 'vychozi') vychoziVrstvy();
  else if (id === 'cista') vypniVsechnyVrstvy();
  else {
    const m = nactiMapy().find((x) => x.id === id);
    if (m) zapniMapu(m);
  }
  // I když se změnil jen podklad, lišta Moje mapy má zvýraznit správnou mapu.
  ovladani?.obnov();
}
function ulozAktualniMapu() {
  if (predKvizem) return zobrazStav('Během kvízu nebo hry se vrstvy nemění – nejdřív ji ukonči.', 4000);
  const ted = mapaTed();
  const vychozi = vychoziMapa();
  const mapy = nactiMapy();
  const stejna = [vychozi, CISTA_MAPA, ...mapy].find((m) => stejnaMapa(m, ted, prepinaceMap()));
  if (stejna) return zobrazStav(`Tuhle mapu už máš: ${stejna.nazev}.`, 3500);
  if (mapy.length >= NEJVIC_MAP) return zobrazStav(`Uložit jde nejvýš ${NEJVIC_MAP} map – nějakou nejdřív smaž (✏️ u Moje mapy).`, 5000);
  const nova = novaMapa({ ...ted, nazev: nazevMapy(ted, vychozi, popisVrstvy, ted.tema ? TEMATA_MAPY[ted.tema]?.nazev : null) });
  if (!ulozMapy([...mapy, nova])) return zobrazStav('Mapu se nepodařilo uložit – paměť prohlížeče je asi plná.', 5000);
  ovladani?.prekresli();
  return zobrazStav(`⭐ Uloženo do Moje mapy: „${nova.nazev}“.`, 3500);
}
function prejmenujMapu(id, nazev) {
  const mapy = nactiMapy();
  const m = mapy.find((x) => x.id === id);
  const novy = String(nazev).replace(/\s+/g, ' ').trim().slice(0, 40);
  if (!m || !novy || novy === m.nazev) return;
  m.nazev = novy;
  ulozMapy(mapy);
}
// Smazání bez ptaní – žluté oznámení nabídne vrácení (klepnutím), odšmahnutím zmizí.
function smazMapu(id) {
  const mapy = nactiMapy();
  const i = mapy.findIndex((x) => x.id === id);
  if (i < 0) return;
  const [m] = mapy.splice(i, 1);
  ulozMapy(mapy);
  ovladani?.prekresli();
  oznam(`🗑️ Smazáno: „${m.nazev}“ – klepni sem a vrátí se.`, 6000, () => {
    const ted = nactiMapy();
    if (ted.some((x) => x.id === m.id) || ted.length >= NEJVIC_MAP) return;
    ted.splice(Math.min(i, ted.length), 0, m);
    ulozMapy(ted);
    ovladani?.prekresli();
  }, { prednost: true });
}
async function qrMapy(id) {
  const m = nactiMapy().find((x) => x.id === id);
  if (!m) return null;
  const url = await odkazMapy(m);
  return { url, nazev: m.nazev, svg: await qrKod(url).catch(() => '') };
}
// ?mapa=… z odkazu nebo QR kódu z jiného zařízení: mapu zapne a uloží do Moje mapy (když tam ještě není).
async function prijmiMapu(kod) {
  const m = await prectiOdkazMapy(kod);
  if (!m) return oznam('Odkaz s mapou se nepodařilo přečíst.');
  if (!zapniMapu(m, { tise: true })) return;
  const mapy = nactiMapy();
  if (mapy.some((x) => stejnaMapa(x, m, prepinaceMap()))) return oznam(`⭐ Mapa „${m.nazev}“ z odkazu je na glóbu – v Moje mapy už je.`, 5000);
  if (mapy.length >= NEJVIC_MAP || !ulozMapy([...mapy, m])) return oznam(`⭐ Mapa „${m.nazev}“ z odkazu je na glóbu. Do Moje mapy se už nevešla.`, 6000);
  ovladani?.prekresli();
  return oznam(`⭐ Mapa „${m.nazev}“ z odkazu je na glóbu a uložená v Moje mapy.`, 6000);
}

// Panel Vrstvy je od dávky 549 v Listu (Objevuj → Vrstvy mapy) – „otevřít vrstvy“ (klávesa V) = Objevuj od začátku,
// odrolovaný na Na glóbu. Zavírat ho tu není potřeba: když se otevře karta, kvíz nebo výprava, List se zavře sám.
function otevriVrstvy() {
  ovladani?.otevri('objevuj', { naGlobu: true });
}

// ---------------------------------------------------------------- stavový řádek
let stavTimer;
let ukolNaMape = null;
// Při výběru bodu na mapě mají dočasné zprávy vlastní text. Tlačítko pro ukončení
// zůstává na místě i po jejich přepsání a po vypršení zprávy se vrátí zadání.
function zobrazStav(text, ms = 0) {
  const el = $('#stav');
  el.classList.remove('zajimavost-dne');
  clearTimeout(stavTimer);
  el.hidden = !ukolNaMape && !text;
  const obsah = ukolNaMape?.popis || el;
  obsah.replaceChildren(text || ukolNaMape?.zadani || '');
  if (text && ms) stavTimer = setTimeout(() => zobrazStav(''), ms);
}
function zacniUkolNaMape(druh, zadani, napis) {
  ukonciUkolNaMape();
  naDnesniZemi();
  zavriInfo();
  kresleniMapy?.vypni();
  skladackaHra?.ukonci();
  hledackaHra?.ukonci();
  if (dvaHra?.vybira) dvaHra.ukonci();
  souboj?.zavri();
  if (kviz.otevreny) kviz.zavri();
  if (vypravy?.otevrena) vypravy.zavri();
  zastavOtaceni();
  const popis = h('span', {});
  const tl = h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => {
    ukonciUkolNaMape();
    map?.getCanvas().focus({ preventScroll: true });
    if (druh === 'poklad') zobrazStav('Hledání pokladu skončilo.', 2500);
  } }, napis);
  ukolNaMape = { druh, zadani, popis };
  const el = $('#stav');
  el.dataset.ukol = druh;
  el.replaceChildren(popis, tl);
  zobrazStav('');
  if (map) map.getCanvas().style.cursor = 'crosshair';
  return ukolNaMape;
}
function zadaniUkolu(text) {
  if (!ukolNaMape) return;
  ukolNaMape.zadani = text;
  zobrazStav('');
}
function ukonciUkolNaMape() {
  if (!ukolNaMape) return;
  if (ukolNaMape.druh === 'mereni') pravitko.vypni();
  ukolNaMape = null;
  delete $('#stav').dataset.ukol;
  if (map) map.getCanvas().style.cursor = '';
  zobrazStav('');
}

// ---------------------------------------------------------------- fotky a zajímavosti
// Fotky hlásí, co načítají. Když žádné fotky zapnuté nejsou, smažou jen svou vlastní hlášku – jinak by po každém
// pohybu mapy zmizela i cizí nápověda nebo výsledek (počasí doma, satelitní snímek dne…).
let hlaskaFotek = null;
const fotky = map ? new Fotky(map, {
  onStav: (t) => {
    if (t) {
      hlaskaFotek = t;
      zobrazStav(t);
    } else if (hlaskaFotek && (ukolNaMape?.popis || $('#stav')).textContent === hlaskaFotek) {
      hlaskaFotek = null;
      zobrazStav('');
    }
  },
  onOtevri: (p) => (p.druh === 'wiki' ? ukazClanek(p) : ukazFoto(p)),
}) : null;
window.globus = {
  plneUlozisteOznameno: () => plneUlozisteOznameno, otaceni: () => stav.otaceni, map, fotky, cerstvost, textKarty: (o) => textKarty(o) }; // pro ladění v konzoli prohlížeče (kvíz se doplní níže)
window.globus.prehrajPozdravyRodiny = prehrajPozdravyRodiny; // pozdravy jazykové rodiny (F060)
window.globus.modulVrstvy = (nazev) => modulVrstvy(nazev); // moduly vrstev (letadla, vítr…) – pro ladění a testy
document.getElementById('nespusteno')?.remove(); // glóbus se spustil – hláška o výpadku pryč (A064)

// Fotka: šipky ‹ › (a klávesy ←/→, tah prstem) listují fotkami kolem místa, kde listování začalo – od nejbližší
// dál, na směru nezáleží (› další, ‹ zpátky); mapa se posouvá za fotkou a sousední fotky se načtou předem.
let listujFotky = null;
function ukazFoto(p) {
  const d = $('#foto');
  const img = h('img', { src: p.velka || p.nahled, alt: p.nazev, loading: 'eager' });
  const listovat = !!fotky && (p.druh === 'commons' || p.druh === 'inat');
  let pracuje = false;
  listujFotky = listovat ? async (smer) => {
    if (pracuje) return;
    pracuje = true;
    sipky.forEach((b) => b.classList.add('nacita'));
    const q = await fotky.dalsi(p, smer).catch(() => null);
    pracuje = false;
    sipky.forEach((b) => b.classList.remove('nacita'));
    if (!q) return oznam(smer < 0 ? 'Tohle je první fotka – šipkou › půjdeš na další kolem.' : 'Další fotky kolem tohohle místa už nenacházím.', 3000);
    ukazFoto(q);
    // Klávesy ←/→ fungují dál: fokus na šipku stejného směru v nové fotce.
    $(`#foto .foto-sipka-${smer < 0 ? 'vlevo' : 'vpravo'}`)?.focus({ preventScroll: true });
    if (map) map.easeTo({ center: [q.lng, q.lat], duration: 700 });
  } : null;
  const sipky = listovat ? [-1, 1].map((smer) => h('button', {
    type: 'button', class: `foto-sipka foto-sipka-${smer < 0 ? 'vlevo' : 'vpravo'}`,
    'aria-label': smer < 0 ? 'Předchozí fotka – zpátky' : 'Další fotka – o kousek dál od místa', title: smer < 0 ? 'Zpátky (←)' : 'Další fotka kolem (→)',
    onclick: () => listujFotky?.(smer),
  }, smer < 0 ? '‹' : '›')) : [];
  // Tah prstem doleva = další fotka, doprava = zpátky.
  let tah = null;
  img.addEventListener('pointerdown', (e) => { tah = { x: e.clientX, y: e.clientY }; });
  img.addEventListener('pointerup', (e) => {
    if (!tah || !listovat) return;
    const dx = e.clientX - tah.x;
    const dy = e.clientY - tah.y;
    tah = null;
    if (Math.abs(dx) > 50 && Math.abs(dy) < 60) listujFotky?.(dx < 0 ? 1 : -1);
  });
  // Sousední fotky stáhnout předem, ať se po šipce ukážou hned.
  if (listovat) for (const q of [fotky.soused(p, -1), fotky.soused(p, 1)]) if (q) new Image().src = q.velka || q.nahled;
  // Na první fotce není kam zpátky – šipka ‹ se schová.
  if (listovat && !fotky.soused(p, -1)) sipky[0].hidden = true;
  img.addEventListener('error', () => { if (p.original && img.src !== p.original) img.src = p.original; }, { once: true });
  const nazev = h('h3', { id: 'foto-nazev' }, p.nazev);
  const popis = h('p', {}, p.popis || '');
  const autor = h('p', { class: 'autor' }, [p.autor && `Autor: ${p.autor}`, p.licence, p.datum].filter(Boolean).join(' · ') || (p.pageid ? 'Načítám popis…' : ''));
  $('#foto-obsah').replaceChildren(
    h('figure', {}, h('div', { class: 'foto-ram' }, img, ...sipky),
      h('figcaption', {}, nazev,
        p.latinsky ? h('p', { class: 'latinsky', lang: 'la', 'data-necist': '' }, p.latinsky) : null,
        popis, autor,
        h('p', {}, h('a', { href: p.odkaz, target: '_blank', rel: 'noopener' }, `Otevřít na ${p.zdroj === 'iNaturalist' ? 'iNaturalist' : 'Wikimedia Commons'} ↗`)))));
  if (!d.open) d.showModal();
  if (p.pageid) {
    popisFotky(p).then((m) => {
      nazev.textContent = m.nazev;
      popis.textContent = m.popis;
      autor.textContent = [m.autor && `Autor: ${m.autor}`, m.licence, m.datum].filter(Boolean).join(' · ');
    }).catch(() => { autor.textContent = 'Autora a licenci najdeš na stránce fotky.'; });
  }
}

document.addEventListener('keydown', (e) => {
  if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || !$('#foto').open || !listujFotky) return;
  e.preventDefault();
  listujFotky?.(e.key === 'ArrowLeft' ? -1 : 1);
});
$('#foto').addEventListener('close', () => { listujFotky = null; });

// ---------------------------------------------------------------- info panel
const info = $('#info');
const madloKarty = madloPanelu(info, sbalKartu);
$('#list').prepend(madloPanelu($('#list')));
const souhrny = new Map();
// Souhrny z Wikipedie se pamatují i v IndexedDB (A040): karta se podruhé otevře hned – i bez internetu. Souhrn starší
// než 30 dní se načte znovu (bez internetu poslouží i starý). Nejstarší se mažou, ať jich není víc než WIKI_MAX.
const WIKI_MAX = 500;
let wikiDb = null;
function otevriWikiDb() {
  wikiDb ||= new Promise((ok) => {
    try {
      const r = indexedDB.open('globus-wiki', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('souhrny');
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ok(null);
      r.onblocked = () => ok(null);
    } catch { ok(null); }
  });
  return wikiDb;
}
const wikiZDb = (title) => otevriWikiDb().then((db) => new Promise((ok) => {
  if (!db) { ok(null); return; }
  try {
    const q = db.transaction('souhrny').objectStore('souhrny').get(title);
    q.onsuccess = () => ok(q.result || null);
    q.onerror = () => ok(null);
  } catch { ok(null); }
}));
let wikiZapisu = 0;
function wikiDoDb(title, data) {
  otevriWikiDb().then((db) => {
    if (!db || !data) return;
    try {
      const st = db.transaction('souhrny', 'readwrite').objectStore('souhrny');
      st.put({ t: Date.now(), data }, title);
      // Jednou za čas úklid: nejstarší záznamy pryč, když jich je moc.
      if (++wikiZapisu % 25 === 0) {
        const vse = st.getAll();
        const klice = st.getAllKeys();
        klice.onsuccess = () => {
          const zaznamy = klice.result.map((k, i) => [k, vse.result?.[i]?.t || 0]).sort((a, b) => a[1] - b[1]);
          for (const [k] of zaznamy.slice(0, Math.max(0, zaznamy.length - WIKI_MAX))) st.delete(k);
        };
      }
    } catch { /* plné úložiště – nevadí */ }
  });
}
function wikiSouhrn(title) {
  // Rodiče skryli Wikipedii (J006) nebo celý internet – žádný článek ani obrázek z ní.
  if (!title || skryto('wikipedie')) return Promise.resolve(null);
  if (!souhrny.has(title)) {
    const url = `https://cs.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`;
    souhrny.set(title, wikiZDb(title).then((ulozeny) => {
      if (ulozeny && Date.now() - ulozeny.t < 30 * 864e5) return ulozeny.data;
      return fetch(url).then((r) => (r.ok ? r.json() : null)).then((d) => { if (d) wikiDoDb(title, d); return d; })
        // Chyba sítě (bez internetu): starší uložený souhrn, jinak hláška – a po připojení se článek načte znovu.
        .catch(() => { if (ulozeny) return ulozeny.data; souhrny.delete(title); return { bezSite: true }; });
    }));
  }
  return souhrny.get(title);
}
window.globus.wikiSouhrn = wikiSouhrn;
window.globus.zapomenSouhrny = () => souhrny.clear(); // pro test: zapomenout souhrny v paměti (IndexedDB zůstane)
// Soukromí (J011): smazat i uložené články z Wikipedie v zařízení.
window.globus.smazUlozeneClanky = async () => {
  souhrny.clear();
  const db = await wikiDb;
  db?.close();
  wikiDb = null;
  await new Promise((ok) => {
    try {
      const r = indexedDB.deleteDatabase('globus-wiki');
      r.onsuccess = () => ok();
      r.onerror = () => ok();
      r.onblocked = () => ok();
    } catch { ok(); }
  });
};
// Karty jdou za sebou (stát → soused → jídlo…): předchozí obsah se pamatuje a „← Zpět“ se k němu vrátí.
let obsahKarty = [];
const historieKaret = [];
// Karta otevřená z dlaždice (Náhodný stát…): „← Zpět“ na první kartě vede zpátky na stránku Listu, odkud dítě přišlo.
let puvodKarty = null;
function kartaDoListu() {
  const p = puvodKarty;
  zavriInfo();
  if (p) ovladani?.vratZDlazdice(p);
}
// Pozdě načtené místo nesmí přepsat kartu, kterou si uživatel mezitím vybral nebo zavřel.
let poradiVyberuKarty = 0;
function vykresliKartu(obsah) {
  poradiVyberuKarty++;
  if (!info.hidden) ztlum();
  obsahKarty = obsah;
  // replaceChildren by z null udělal text „null“ – proto jen skutečné prvky.
  // Tlačítka jsou v přichyceném pruhu – zůstanou vidět i při posouvání dlouhé karty.
  info.replaceChildren(madloKarty, ...[
    h('div', { class: 'info-ovladani' },
      historieKaret.length ? h('button', { class: 'karta-zpet', type: 'button', 'aria-label': 'Zpět na předchozí kartu', onclick: kartaZpet }, '← Zpět')
        : puvodKarty ? h('button', { class: 'karta-zpet', type: 'button', 'aria-label': `Zpět: ${puvodKarty.nazev}`, title: `Zpět: ${puvodKarty.nazev}`, onclick: kartaDoListu }, '← Zpět') : null,
      h('button', { class: 'karta-cteni', type: 'button', 'aria-label': 'Čtecí režim', title: 'Čtecí režim', onclick: () => cteciRezim(info) }, ikonaSvg('cteni', 20)),
      h('button', { class: 'karta-sbalit', type: 'button', 'aria-expanded': 'true', onclick: () => sbalKartu(!info.classList.contains('sbaleny')) }),
      h('button', { class: 'zavrit', type: 'button', 'aria-label': 'Zavřít', onclick: zavriInfo }, '×')),
    // Zápisy z cest se při návratu z detailu sestaví znovu – místo mohlo mezitím změnit poznámku nebo zmizet.
    ...obsah.map((prvek) => typeof prvek === 'function' ? prvek() : prvek)].filter(Boolean));
  sbalKartu(false);
  for (const akce of info.querySelectorAll('.info-ovladani > button')) {
    akce.after(tlacitkoNazvu(akce));
  }
  info.scrollTop = 0;
  obnovHodiny();
  pruhNazvu();
}
// Kartu jde sbalit jen na nadpis (B002) – ať je vidět mapa; klepnutí na nadpis nebo ▴ ji zase rozbalí.
let posunPredSbalenim = 0;
function sbalKartu(sbalit) {
  const bylaSbalena = info.classList.contains('sbaleny');
  if (sbalit && !bylaSbalena) posunPredSbalenim = info.scrollTop;
  delete info.dataset.vyska;
  info.classList.toggle('sbaleny', sbalit);
  if (!sbalit && bylaSbalena) info.scrollTop = posunPredSbalenim;
  const b = info.querySelector('.karta-sbalit');
  if (!b) return;
  b.textContent = sbalit ? '▲' : '▼';
  const popis = sbalit ? 'Rozbalit kartu' : 'Sbalit kartu';
  b.setAttribute('aria-label', popis);
  b.title = popis;
  b.setAttribute('aria-expanded', String(!sbalit));
  const hlas = b.nextElementSibling;
  if (hlas?.matches('.tlacitko-hlas')) {
    hlas.dataset.popis = `Přečíst: ${popis}`;
    if (!hlas.classList.contains('mluvi')) { hlas.setAttribute('aria-label', hlas.dataset.popis); hlas.title = hlas.dataset.popis; }
  }
}
info.addEventListener('click', (e) => {
  if (info.classList.contains('sbaleny') && e.target.closest('.info-hlava') && !e.target.closest('button, a')) sbalKartu(false);
});

// Při rolování dlouhé karty se nahoře v pruhu s tlačítky ukáže název (u státu s vlajkou) – ať je pořád jasné,
// o čem karta je (B018). Hlídá to IntersectionObserver nad nadpisem karty.
let hlidacNazvu = null;
function pruhNazvu() {
  hlidacNazvu?.disconnect();
  const nadpis = info.querySelector('.info-hlava h2');
  const lista = info.querySelector('.info-ovladani');
  if (!nadpis || !lista || !('IntersectionObserver' in window)) return;
  const text = [...nadpis.childNodes].filter((n) => !(n.nodeType === 1 && n.matches('button'))).map((n) => n.textContent).join('').trim();
  if (!text) return;
  const vlajka = info.querySelector('.info-hlava img.vlajka');
  const pruh = h('span', { class: 'karta-pruh-nazev', 'aria-hidden': 'true' },
    vlajka ? h('img', { src: vlajka.getAttribute('src'), alt: '' }) : null, h('span', {}, text));
  pruh.addEventListener('click', () => info.scrollTo({ top: 0, behavior: 'smooth' }));
  // Před tlačítka vpravo (📖 má margin-right: auto, takže ← Zpět a 📖 zůstanou vlevo).
  lista.querySelector('.karta-sbalit')?.before(pruh);
  hlidacNazvu = new IntersectionObserver(([z]) => pruh.classList.toggle('ukaz', !z.isIntersecting && z.boundingClientRect.top < z.rootBounds?.top + 40), { root: info, threshold: 0 });
  hlidacNazvu.observe(nadpis);
}
// Místní čas v kartách států: jedny hodiny pro všechny karty, takže jdou i po návratu „← Zpět“.
function obnovHodiny() {
  for (const el of info.querySelectorAll('.hodiny[data-tz]')) el.firstChild.textContent = mistniCas(el.dataset.tz).cas;
}
setInterval(() => { if (!info.hidden && !document.hidden) obnovHodiny(); }, 20_000);
// Čtečka obrazovky (C071): krátké oznámení „Otevřena karta: Francie“ / „Karta zavřena“ – ne čtení celé karty.
function ohlas(text) {
  const el = document.getElementById('ohlas');
  if (!el) return;
  el.textContent = '';
  setTimeout(() => { el.textContent = text; }, 60);
}
let vybranyKarty = null; // stát a kraj vybraný k právě zobrazené kartě
let mistoVPaneluRezimu = null;
function otevriInfo(...obsah) {
  // Nová karta (třeba z klepnutí do mapy) je nad hledáním. Klávesnice ani
  // dobíhající dotaz jí nesmí vzít místo a první Zpět patří kartě.
  if (!hledani.seznam.hidden || document.activeElement === hledani.input) hledani.zpet();
  skladackaHra?.ukonci();
  // Karta z dlaždice začíná znovu: bez předchozích karet, „← Zpět“ vede do Listu.
  const zListu = ovladani?.prevezmiPuvod?.() || null;
  if (zListu) historieKaret.length = 0;
  else if (!info.hidden && obsahKarty.length) {
    const fokus = info.contains(document.activeElement) ? document.activeElement : null;
    historieKaret.push({ obsah: obsahKarty, posun: info.scrollTop, vybrany: vybranyKarty, fokus, vyska: info.dataset.vyska });
    if (historieKaret.length > 15) historieKaret.shift();
  }
  if (zListu || info.hidden) puvodKarty = zListu;
  if (info.hidden && matchMedia('(max-width: 899px)').matches) {
    const panel = document.querySelector('.cas-panel:not([hidden])');
    // Po zavření karty se vrátí i dok. Větší mezivýška by mohla oříznout posun seznamu.
    if (panel?.scrollTop) mistoVPaneluRezimu = { zacatek: panel.firstElementChild, posun: panel.scrollTop };
  }
  // Který stát a kraj k téhle kartě patří (výběr se mění ještě před otevřením karty) – „← Zpět“ ho pak vrátí.
  vybranyKarty = { stat: stav.vybrany, kraj: stav.vybranyKraj };
  vykresliKartu(obsah.filter(Boolean));
  info.hidden = false;
  const nadpisKarty = info.querySelector('.info-hlava h2');
  if (nadpisKarty) ohlas(`Otevřena karta: ${[...nadpisKarty.childNodes].filter((n) => !(n.nodeType === 1 && n.matches('button'))).map((n) => n.textContent).join('').trim()}`);
  // Skrytý panel se posunout nedá – nová karta musí začít nahoře, i když byla ta předchozí posunutá dolů.
  info.scrollTop = 0;
  document.body.classList.add('info-otevrene');
  zmerPanely();
  prectiKartuSama();
}
function kartaZpet() {
  const predchozi = historieKaret.pop();
  if (!predchozi) return;
  vykresliKartu(predchozi.obsah);
  if (predchozi.vyska) info.dataset.vyska = predchozi.vyska;
  // Zpátky i výběr na mapě (zvýrazněný stát nebo kraj a jeho hlavní město) – ne ten z karty, ze které se odchází.
  if (predchozi.vybrany) {
    vyberStat(predchozi.vybrany.stat);
    vyberKraj(predchozi.vybrany.kraj);
    vybranyKarty = predchozi.vybrany;
  }
  info.scrollTop = predchozi.posun || 0; // tam, kde byla karta odscrollovaná (třeba u sousedů)
  predchozi.fokus?.focus({ preventScroll: true });
  ohlas(textPrvku(info.querySelector('.info-hlava h2')));
  prectiKartuSama();
}
function zavriInfo({ zachovatMereni = false } = {}) {
  poradiVyberuKarty++;
  if (!zachovatMereni && !info.hidden && ukolNaMape?.druh === 'mereni') ukonciUkolNaMape();
  const zavrenyStat = !info.hidden && kartaStatuOd?.id === stav.vybrany ? kartaStatuOd : null;
  kartaStatuOd = null;
  try { sessionStorage.removeItem('globus-posledni-karta'); } catch { /* nic */ }
  if (!info.hidden) ohlas('Karta zavřena');
  info.classList.remove('sbaleny');
  if (stav.cestaCara && !pravitko?.aktivni) {
    map?.getSource('mereni')?.setData({ type: 'FeatureCollection', features: [] });
    stav.cestaCara = false;
  }
  info.hidden = true;
  oznacHledane(null);
  if (tokAnimace || map?.getSource('tok-reky')) zastavTok();
  clearTimeout(cekaniKarty);
  ztlum();
  historieKaret.length = 0;
  obsahKarty = [];
  puvodKarty = null;
  document.body.classList.remove('info-otevrene');
  if (mistoVPaneluRezimu) {
    const panel = mistoVPaneluRezimu.zacatek?.parentElement;
    if (panel && !panel.hidden) {
      zmerPanely();
      panel.scrollTop = mistoVPaneluRezimu.posun;
    }
    mistoVPaneluRezimu = null;
  }
  vyberStat(null);
  vyberKraj(null);
  stav.issKarta = false;
  if (zavrenyStat) nabidniZopakovani(zavrenyStat);
}
// Zopakuj si kartu (K074): po zavření karty státu, kterou si dítě aspoň 20 s prohlíželo, nabídne hláška dole
// 3 rychlé otázky o tom státě (nejvýš jednou za 5 minut; ne v kvízu, výpravě ani souboji).
let kartaStatuOd = null;
let posledniZopakovani = 0;
function nabidniZopakovani({ id, cas }) {
  const s = stav.info[id];
  const po = window.globus?.zopakujPo ?? 20_000;
  if (!s?.stat || !s.mesta?.[0] || Date.now() - cas < po || Date.now() - posledniZopakovani < (po ? 300_000 : 0)) return;
  setTimeout(() => {
    if (!info.hidden || document.querySelector('dialog[open]') || kviz.otevreny || vypravy?.otevrena || souboj?.aktivni || predKvizem) return;
    posledniZopakovani = Date.now();
    zobrazStav(h('span', { class: 'zopakuj-kartu' }, `🧠 Zopakuj si: ${s.name} – 3 rychlé otázky `,
      h('button', { type: 'button', class: 'odkaz-tlacitko zopakuj-hrat', onclick: () => { zobrazStav(''); zopakujStat(id); } }, '▶ Hrát')), 12_000);
  }, 600);
}
function zopakujStat(id) {
  return import('./kvizy3.js?v=fd36928f').then((m) => m.hrajSadu(`🧠 Zopakuj si: ${stav.info[id]?.name}`, m.otazkyOStatu(stav.info, id), {
    onOdpoved: (ok) => { zapisAktivitu('otazky'); if (ok) zapisAktivitu('spravne'); },
  }));
}
window.globus.zopakujStat = zopakujStat;
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return;
  // Esc zavře jen to, co je navrchu: nejdřív kartu, pak skládačku nebo školu (kvíz, výprava a mapy minulosti
  // mají vlastní obsluhu, která se po zavření karty už nespustí – jinak by jedno Esc zavřelo dvě věci).
  const zavri = !info.hidden ? zavriInfo : ukolNaMape ? ukonciUkolNaMape : skladackaHra?.aktivni ? () => skladackaHra.ukonci() : hledackaHra?.aktivni ? () => hledackaHra.ukonci() : souboj?.aktivni ? () => souboj.chceUkoncit() : skola?.otevreno ? () => skola.zavri()
    : kviz.otevreny || vypravy?.otevrena ? null // kvíz a výprava mají vlastní Esc
      : nocniObloha?.otevreno ? () => zpetZDalekohledu() : vesmir?.otevreno ? () => zpetNaZemi()
        : planety?.otevreno ? () => nastavVrstvu('planety', false) : pravek?.otevreno ? () => nastavVrstvu('pravek', false)
        : dejiny?.otevreno ? () => nastavVrstvu('dejiny', false) : stav.vrstvy.noc ? () => nastavVrstvu('noc', false) : null;
  if (!zavri) return;
  zavri();
  e.stopImmediatePropagation();
});
// Zpět v prohlížeči (na iPadu přejetí od levého okraje, na Androidu tlačítko) zavře, co je navrchu – jako Esc –
// místo odchodu z glóbu. Po každém dotyku nebo klávese se do historie přidá jeden „záchytný“ záznam (záznamy
// přidané bez dotyku prohlížeče při Zpět přeskakují); Zpět ho spotřebuje. Když nic otevřené není, Zpět jen
// upozorní – další Zpět (bez dotyku mezi tím) glóbus opravdu opustí.
{
  let past = false;
  let bezDotyku = 0; // kolikrát se záznam obnovil po Zpět bez dotyku mezi tím (jen pár – Zpět nesmí dítě na glóbu „zamknout“)
  const zalozPast = () => {
    if (past) return;
    try {
      history.pushState({ globus: 'zpet' }, '');
      past = true;
    } catch { /* historie nejde měnit */ }
  };
  const zaloz = (e) => {
    if (!e.isTrusted) return;
    bezDotyku = 0;
    zalozPast();
  };
  for (const typ of ['pointerdown', 'keydown']) document.addEventListener(typ, zaloz, { capture: true, passive: true });
  const necoOtevreneho = () => ovladani?.otevreny || !info.hidden || kviz.otevreny || vypravy?.otevrena || skola?.otevreno || souboj?.aktivni || skladackaHra?.aktivni
    || nocniObloha?.otevreno || vesmir?.otevreno || planety?.otevreno || pravek?.otevreno || dejiny?.otevreno || stav.vrstvy.noc
    || hledackaHra?.aktivni || ukolNaMape;
  // Záznamy v historii se liší jen #pohled=… (MapLibre ho přepisuje při každém pohybu a při hashchange na něj
  // skočí) – Zpět by glóbus přenesl na starší pohled. Kamera se proto hned po hashchange vrátí, kde byla
  // (tahle obsluha je přidaná až po mapě, takže běží po té její).
  let kameraPoZpet = null;
  window.addEventListener('hashchange', () => {
    if (!kameraPoZpet || !map) return;
    map.jumpTo(kameraPoZpet);
    kameraPoZpet = null;
  });
  window.addEventListener('popstate', () => {
    if (!past) return;
    past = false;
    if (map) {
      kameraPoZpet = { center: map.getCenter(), zoom: map.getZoom(), bearing: map.getBearing(), pitch: map.getPitch() };
      setTimeout(() => { kameraPoZpet = null; }, 1000);
    }
    const dialogy = [...document.querySelectorAll('dialog[open]')];
    if (dialogy.length) {
      // Jako Esc: okno, které se zavřít nenechá (Glóbus teď odpočívá – jen s PINem rodiče), zůstane otevřené.
      zavriOkno(dialogy[dialogy.length - 1]);
    } else if (!hledani.seznam.hidden) hledani.zpet();
    else if (!info.hidden && historieKaret.length) kartaZpet();
    else if (!info.hidden && puvodKarty) kartaDoListu();
    else if (necoOtevreneho()) document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    else return oznam('↩️ Ještě jednou Zpět a glóbus se zavře.', 3000);
    if (bezDotyku < 6 && (document.querySelector('dialog[open]') || necoOtevreneho())) {
      bezDotyku += 1;
      zalozPast();
    }
  });
}
// Táhnutí karty prstem (B003): dolů ji sbalí na nadpis (je vidět mapa), nahoru ji zase rozbalí. Na užší obrazovce
// (spodní panel) jede karta za prstem a sbalenou kartu tah dolů zavře. Na iPadu na šířku (karta je vlevo) se táhne
// jen za horní lištu nebo nadpis – tah v textu je rolování.
{
  let start = null;
  let posun = 0;
  const vratit = () => {
    if (!info.style.transform) return;
    info.style.transition = 'transform 0.2s ease-out';
    info.style.transform = '';
    setTimeout(() => { info.style.transition = ''; }, 220);
  };
  info.addEventListener('touchstart', (e) => {
    start = e.touches.length === 1 && info.scrollTop <= 0 && !e.target.closest('.madlo-panelu') ? {
      x: e.touches[0].clientX, y: e.touches[0].clientY, uzky: window.innerWidth < 900 && !naSirku(),
      sbaleny: info.classList.contains('sbaleny'), hlava: !!e.target.closest('.info-ovladani, .info-hlava'),
    } : null;
    posun = 0;
  }, { passive: true });
  info.addEventListener('touchmove', (e) => {
    if (!start) return;
    posun = e.touches[0].clientY - start.y;
    if (info.scrollTop > 0) { start = null; vratit(); return; }
    if (start.uzky) info.style.transform = posun > 0 ? `translateY(${posun}px)` : '';
  }, { passive: true });
  info.addEventListener('touchend', (e) => {
    if (!start) return;
    const s = start;
    start = null;
    vratit();
    const t = e.changedTouches[0];
    const dy = t ? t.clientY - s.y : posun;
    const dx = t ? t.clientX - s.x : 0;
    if (Math.abs(dx) > Math.abs(dy) * 0.6) return; // vodorovný tah (rolování štítků) nic nedělá
    if (dy > 110 && s.uzky && s.sbaleny) zavriInfo();
    else if (dy > 60 && s.uzky && info.dataset.vyska === 'velka') delete info.dataset.vyska;
    else if (dy > 60 && !s.sbaleny && (s.uzky || s.hlava)) sbalKartu(true);
    else if (dy < -40 && s.sbaleny) sbalKartu(false);
  }, { passive: true });
  info.addEventListener('touchcancel', () => { start = null; vratit(); }, { passive: true });
}
// Okno jde zavřít i tahem prstem dolů za hlavičku (B030) – jako karta. Napřed se pošle „cancel“ (jako Esc), takže
// okno, které se zavřít nesmí (glóbus odpočívá), zůstane otevřené.
{
  let start = null;
  document.addEventListener('touchstart', (e) => {
    const hlava = e.touches.length === 1 ? e.target.closest?.('dialog[open] .dialog-hlava') : null;
    start = hlava && !e.target.closest('button, a, input, select, textarea, label')
      ? { d: hlava.closest('dialog'), x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
  }, { passive: true });
  document.addEventListener('touchend', (e) => {
    if (!start) return;
    const s = start;
    start = null;
    const t = e.changedTouches[0];
    if (!t || !s.d.open) return;
    const dy = t.clientY - s.y;
    if (dy < 90 || Math.abs(t.clientX - s.x) > dy * 0.6) return;
    zavriOkno(s.d);
  }, { passive: true });
  document.addEventListener('touchcancel', () => { start = null; }, { passive: true });
}
// Zavření okna jako Esc (Zpět v prohlížeči, tah za hlavičku, klepnutí vedle, hlas „zavři“): nejdřív „cancel“ – okno,
// které se zavřít nenechá (Glóbus teď odpočívá), zůstane otevřené.
function zavriOkno(d) {
  const zruseni = new Event('cancel', { cancelable: true });
  d.dispatchEvent(zruseni);
  if (!zruseni.defaultPrevented) d.close();
}
// Okno se zavře i klepnutím vedle něj (na ztmavené pozadí) – každé, i to, které modul vytvoří až později (Raketa,
// vlastní otázky…). Klepnutí musí začít i skončit vedle okna: tah začatý v okně a puštěný venku okno nezavře.
{
  const vedle = (d, e) => {
    const r = d.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  let stisk = null;
  document.addEventListener('pointerdown', (e) => {
    const d = e.target;
    stisk = d instanceof HTMLDialogElement && d.open && vedle(d, e) ? d : null;
  }, true);
  document.addEventListener('click', (e) => {
    const d = e.target;
    if (d instanceof HTMLDialogElement && d.open && stisk === d && vedle(d, e)) zavriOkno(d);
    stisk = null;
  }, true);
}

// Noční pohled (H097, I013): podklad Noc a přelet nad místo.
function noc(stred, zoom, text) {
  naDnesniZemi();
  zavriInfo();
  zastavOtaceni();
  const predchozi = stav.podklad;
  if (predchozi !== 'noc') nastavPodklad('noc');
  map?.flyTo({ center: stred, zoom, pitch: 0, bearing: 0, duration: 2200 });
  nabidkaPodkladu = { vratit: predchozi === 'noc' ? null : predchozi };
  obnovLegendu();
  zobrazStav(text, 12000);
}
// Slovníček: přelet k příkladu pojmu (sdílí slovníček i „Slova z textu“).
function letNaPriklad([lng, lat, zoom]) { naDnesniZemi(); zastavOtaceni(); map?.flyTo({ center: [lng, lat], zoom, pitch: 0, bearing: 0, duration: 2000 }); }
// Slova z textu (C079, C080): pojmy ze slovníčku, které se v článku objevily – klepnutím se vysvětlí.
function pojmyBlok(text) {
  const el = h('div', { class: 'pojmy-misto' });
  import('./slovnicek.js?v=fd36928f').then((m) => {
    const r = m.radekPojmu(text, { letNa: letNaPriklad, otevri: (nazev) => m.otevriSlovnicek({ letNa: letNaPriklad }, nazev) });
    if (r) el.replaceChildren(r);
  }).catch(() => {});
  return el;
}
// Fotky k válkám a násilí (G089): u článků o válkách, bitvách, masakrech… se obrázek z Wikipedie neukáže (text ano).
// Rozhoduje název, krátký popis a první věta článku (o čem článek je) – ne zmínka někde dál v textu.
const CITLIVE_CLANKY = /(válk|válečn|bitv|holokaust|genocid|masakr|vyvražd|terori|atentát|koncentrační|vyhlazovací|poprav|bombardov|pogrom|mučen)/i;
function citlivyClanek(s) {
  const prvniVeta = (s?.extract || '').split(/(?<=[.!?])\s/)[0] || '';
  return CITLIVE_CLANKY.test(`${s?.title || ''} ${s?.description || ''} ${prvniVeta}`);
}
window.globus.citlivyClanek = citlivyClanek;

function wikiBlok(title, { obrazek = true, nahradni } = {}) {
  // Než článek dorazí, ukáže se „kostra“ textu (B064) – čtečce řekne, že se načítá.
  const box = h('div', { class: 'wiki' }, h('p', { class: 'nacitam kostra', role: 'status' },
    h('span', { class: 'jen-ctecka' }, 'Načítám z Wikipedie…'), h('span', { class: 'kostra-radek' }), h('span', { class: 'kostra-radek' }), h('span', { class: 'kostra-radek kratky' })));
  wikiSouhrn(title).then((s) => {
    if (s?.bezSite) {
      box.replaceChildren(h('p', { class: 'poznamka wiki-chyba' }, '📴 Článek z Wikipedie se teď nenačetl – potřebuje internet. ',
        h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: () => box.replaceWith(wikiBlok(title, { obrazek, nahradni })) }, 'Zkusit znovu')));
      return;
    }
    if (!s || !s.extract) { box.replaceChildren(...(nahradni ? [nahradni] : [])); return; }
    // Pro předškoláky (C081) jen začátek – první věta nebo dvě.
    const odstavec = h('p', {}, vlna(zkrat(s.extract, document.body.classList.contains('predskolak') ? 200 : 520)));
    const foto = obrazek && s.thumbnail?.source && !citlivyClanek(s);
    box.replaceChildren(...[
      foto ? h('img', { src: ostrejsiNahled(s), alt: `Obrázek: ${s.title || title}`, class: 'wiki-obrazek', loading: 'lazy' }) : null,
      foto ? popisekFotky(souborCommons(s.originalimage?.source || s.thumbnail.source)) : null,
      odstavec,
      pojmyBlok(odstavec.textContent),
      h('div', { class: 'wiki-ovladani' },
        tlacitkoCti(odstavec, 'Přečíst text z Wikipedie', { napis: '🔊 Přečíst' }),
        h('a', { href: s.content_urls?.desktop?.page || `https://cs.wikipedia.org/wiki/${encodeURIComponent(title)}`, target: '_blank', rel: 'noopener', class: 'odkaz' }, 'Číst dál na Wikipedii ↗')),
    ].filter(Boolean));
  });
  return box;
}

// Karta státu: pro předškoláky krátký text „pro malé“ (G092) místo Wikipedie – kde ho nemáme, zůstane Wikipedie.
function wikiStatu(id, s) {
  const blok = wikiBlok(s.wiki, { obrazek: false });
  if (!document.body.classList.contains('predskolak')) return blok;
  const box = h('div', { class: 'wiki' });
  import('./jmena-statu.js?v=fd36928f').then(({ PRO_MALE }) => {
    if (!PRO_MALE[id]) { box.replaceWith(blok); return; }
    const odstavec = h('p', { class: 'pro-male' }, vlna(PRO_MALE[id]));
    box.replaceChildren(odstavec, h('div', { class: 'wiki-ovladani' }, tlacitkoCti(odstavec, 'Přečíst', { napis: '🔊 Přečíst' })));
  }).catch(() => box.replaceWith(blok));
  return box;
}

function zkrat(text, max) {
  if (!text || text.length <= max) return text;
  const cut = text.slice(0, max);
  const tecka = cut.lastIndexOf('. ');
  return tecka > max * 0.5 ? cut.slice(0, tecka + 1) : `${cut.replace(/\s+\S*$/, '')}…`;
}

function popisLidi(n) {
  if (n == null) return null;
  if (n >= 1e9) return `${cislo1.format(n / 1e9)} mld.`;
  if (n >= 1e6) return `${cislo1.format(n / 1e6)} mil.`;
  return cislo.format(n);
}

// Číslo a jednotka (643 801 km², 1 603 m, −5 °C, 12 let) zůstanou na jednom řádku, předložka „v“ nebo „a“
// nezůstane na konci řádku – pevná mezera (B075, vlna v dom.js).
const sJednotkou = vlna;
const fakt = (nazev, ...hodnota) => h('div', {}, h('dt', {}, nazev), h('dd', {}, ...hodnota.map(sJednotkou)));
const faktSiroky = (nazev, ...hodnota) => h('div', { class: 'siroky' }, h('dt', {}, nazev), h('dd', {}, ...hodnota.map(sJednotkou)));
// 🔊 v nadpisu karty přečte celou kartu (údaje, text z Wikipedie, zajímavosti) – ne jen název.
const hlavicka = (nadtitul, nazev, cteni, ...navic) => {
  const tl = tlacitkoHlas(h, () => (tl.closest('#info') ? textKarty({ kratce: ctiKratce() }) : '') || cteni || nazev, 'Přečíst kartu');
  return h('header', { class: 'info-hlava' }, ...navic, h('div', {}, h('p', { class: 'nadtitul' }, nadtitul), h('h2', {}, nazev, tl)));
};
// Co přečíst z karty: nadpis, údaje („Hlavní město: Paříž“), text z Wikipedie a zajímavosti; `kratce` = pro čtení samo.
// Vrací části s jazykem – pozdrav „Bonjour“ a anglický název přečte hlas toho jazyka.
function textKarty({ kratce = false } = {}) {
  const casti = [];
  const pridej = (x) => {
    const pole = (Array.isArray(x) ? x : [x]).filter((c) => (typeof c === 'string' ? c.trim() : c?.text?.trim()));
    if (!pole.length) return;
    if (casti.length) {
      const predchozi = casti.at(-1);
      casti.push(/[.!?…][“”»)]*\s*$/u.test(predchozi.text ?? predchozi) ? ' ' : '. ');
    }
    casti.push(...pole);
  };
  const hlava = info.querySelector('.info-hlava');
  const nazev = textPrvku(hlava?.querySelector('h2'));
  const nadtitul = textPrvku(hlava?.querySelector('.nadtitul'));
  pridej(nazev);
  if (nadtitul && nadtitul.toLowerCase() !== nazev.toLowerCase()) pridej(nadtitul);
  // Karta státu (552): sbalené oddíly se nečtou – 🔊 přečte, co je vidět.
  const vidim = (el) => !el.closest('details.karta-oddil:not([open])');
  const radek = (d) => [textPrvku(d.querySelector('dt')), castiPrvku(d.querySelector('dd'))];
  const plny = ([a, b]) => a && b.length && b.map((c) => c.text).join('').trim() !== '…';
  const vsechna = [...info.querySelectorAll('.fakta > div')];
  const fakta = vsechna.filter(vidim).map(radek).filter(plny);
  // Krátká historie státu (K259) se přečte i ve zkráceném čtení („Čti mi nahlas“) – i ze sbaleného oddílu Historie.
  const historie = vsechna.map(radek).filter(plny).filter(([dt]) => /Krátká historie/.test(dt));
  const vybrane = kratce ? [...fakta.slice(0, 3), ...historie.filter(([dt]) => !fakta.slice(0, 3).some(([x]) => x === dt))] : fakta;
  for (const [dt, dd] of vybrane) pridej([`${dt}: `, ...dd]);
  // Karta zvířete (K243): co jí, jak je velké, kolik váží… jedním 🔊 – zkráceně jen potrava a velikost.
  for (const el of info.querySelectorAll(kratce ? '.zvire-velikost > .zvire-potrava, .zvire-velikost > .zvire-delka'
    : '.zvire-velikost > p:not(.poznamka):not(.zvire-velikost-obrazek)')) pridej(castiPrvku(el));
  if (!kratce) for (const el of [...info.querySelectorAll('.pozdrav')].filter(vidim)) pridej(castiPrvku(el));
  for (const el of [...info.querySelectorAll('.popis-mista, .wiki > p:not(.nacitam):not(.wiki-chyba), .vlajka-zajimavost')].filter(vidim)) {
    const t = textPrvku(el);
    if (t) pridej(kratce && !el.matches('.pribeh-text') ? rozdelNaVety(t).slice(0, 3).join(' ') : t);
  }
  for (const volba of info.querySelectorAll('.pribeh-volba')) pridej(volba.textContent);
  return casti;
}
// Režim „Čti mi nahlas“: otevřená karta se přečte sama (počká na text z Wikipedie, nejvýš 3 s).
let cekaniKarty = null;
// Ručně vybraná četba má přednost, i když ještě čekáme na text z Wikipedie.
info.addEventListener('click', (e) => {
  if (e.target.closest('.tlacitko-hlas')) clearTimeout(cekaniKarty);
}, true);
function prectiKartuSama() {
  clearTimeout(cekaniKarty);
  // Přes hrající rádio se nemluví (🔊 v kartě funguje dál).
  if (!ctiNahlas() || !umiCesky() || ['hraje', 'nacita'].includes(radia?.stav)) return;
  const od = Date.now();
  const zkus = () => {
    if (document.hidden || info.hidden || !ctiNahlas()) return;
    if (info.querySelector('.wiki .nacitam') && Date.now() - od < 3000) {
      cekaniKarty = setTimeout(zkus, 300);
      return;
    }
    mluv(textKarty({ kratce: true }), { tlacitko: info.querySelector('.info-hlava .tlacitko-hlas') });
  };
  cekaniKarty = setTimeout(zkus, 450);
}
const tlacitkoPriblizit = (fn, text = 'Přiblížit na mapě') => h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: fn }, text);

// Moje objevené státy: zeleně všechny státy s razítkem v pasu.
// ---------------------------------------------------------------- vrstvy z modulů (vítr, radar, letadla, stěhování zvířat)
const NACITANI_MODULU = {
  vitr: () => import('./vitr.js?v=fd36928f'),
  snih: () => import('./snih.js?v=fd36928f'),
  radar: () => import('./radar.js?v=fd36928f'),
  letadla: () => import('./letadla.js?v=fd36928f'),
  kamery: () => import('./kamery.js?v=fd36928f'),
  trasy: () => import('./trasy.js?v=fd36928f'),
  povesti: () => import('./body-vrstvy.js?v=fd36928f'),
  vynalezy: () => import('./body-vrstvy.js?v=fd36928f'),
  ohrozena: () => import('./body-vrstvy.js?v=fd36928f'),
  nastroje: () => import('./body-vrstvy.js?v=fd36928f'),
  vylety: () => import('./body-vrstvy.js?v=fd36928f'),
  sopky: () => import('./body-vrstvy.js?v=fd36928f'),
  stavby: () => import('./body-vrstvy.js?v=fd36928f'),
  mosty: () => import('./body-vrstvy.js?v=fd36928f'),
  parky: () => import('./body-vrstvy.js?v=fd36928f'),
  koruna: () => import('./body-vrstvy.js?v=fd36928f'),
  pouste: () => import('./body-vrstvy.js?v=fd36928f'),
  jezera: () => import('./body-vrstvy.js?v=fd36928f'),
  meteority: () => import('./body-vrstvy.js?v=fd36928f'),
  kosmodromy: () => import('./body-vrstvy.js?v=fd36928f'),
  observatore: () => import('./body-vrstvy.js?v=fd36928f'),
  jeskyne: () => import('./body-vrstvy.js?v=fd36928f'),
  kanony: () => import('./body-vrstvy.js?v=fd36928f'),
  ledovce: () => import('./body-vrstvy.js?v=fd36928f'),
  velkeOstrovy: () => import('./body-vrstvy.js?v=fd36928f'),
  moreOceany: () => import('./body-vrstvy.js?v=fd36928f'),
  prehradyCesko: () => import('./body-vrstvy.js?v=fd36928f'),
  zvirataCesko: () => import('./body-vrstvy.js?v=fd36928f'),
  slavneStavby: () => import('./body-vrstvy.js?v=fd36928f'),
  muzeaDeti: () => import('./body-vrstvy.js?v=fd36928f'),
  panovnici: () => import('./body-vrstvy.js?v=fd36928f'),
  zemedelstvi: () => import('./body-vrstvy.js?v=fd36928f'),
  dobroty: () => import('./body-vrstvy.js?v=fd36928f'),
  lazne: () => import('./body-vrstvy.js?v=fd36928f'),
  technika: () => import('./body-vrstvy.js?v=fd36928f'),
  vyroba: () => import('./body-vrstvy.js?v=fd36928f'),
  stromy: () => import('./body-vrstvy.js?v=fd36928f'),
  velkamesta: () => import('./body-vrstvy.js?v=fd36928f'),
  snidane: () => import('./body-vrstvy.js?v=fd36928f'),
  rostliny: () => import('./body-vrstvy.js?v=fd36928f'),
  rostlinyCesko: () => import('./body-vrstvy.js?v=fd36928f'),
  divyPrirody: () => import('./body-vrstvy.js?v=fd36928f'),
  gejziry: () => import('./body-vrstvy.js?v=fd36928f'),
  solnaJezera: () => import('./body-vrstvy.js?v=fd36928f'),
  majaky: () => import('./body-vrstvy.js?v=fd36928f'),
  orloje: () => import('./body-vrstvy.js?v=fd36928f'),
  trojmezi: () => import('./body-vrstvy.js?v=fd36928f'),
  sporty: () => import('./body-vrstvy.js?v=fd36928f'),
  hracky: () => import('./body-vrstvy.js?v=fd36928f'),
  starovek: () => import('./body-vrstvy.js?v=fd36928f'),
  nejstarsiMesta: () => import('./body-vrstvy.js?v=fd36928f'),
  mestaNaVode: () => import('./body-vrstvy.js?v=fd36928f'),
  lode: () => import('./body-vrstvy.js?v=fd36928f'),
  rekordniZvirata: () => import('./body-vrstvy.js?v=fd36928f'),
  barevnaMista: () => import('./body-vrstvy.js?v=fd36928f'),
  pravekLide: () => import('./body-vrstvy.js?v=fd36928f'),
  ostrovyZvirat: () => import('./body-vrstvy.js?v=fd36928f'),
  knihy: () => import('./body-vrstvy.js?v=fd36928f'),
  lesy: () => import('./body-vrstvy.js?v=fd36928f'),
  rozhledny: () => import('./body-vrstvy.js?v=fd36928f'),
  letiste: () => import('./body-vrstvy.js?v=fd36928f'),
  proudy: () => import('./proudy.js?v=fd36928f'),
  mestaKruhy: () => import('./mesta-kruhy.js?v=fd36928f'),
  jazykoveRodiny: () => import('./jazykove-rodiny.js?v=fd36928f'),
};
const modulyVrstev = {};
// Filtr pod přepínačem rostlin: Rostliny světa podle prostředí (K236), Vzácné rostliny Česka podle měsíce, kdy kvetou –
// „Co kvete teď?“ (K235), Zvířata Česka podle prostředí (K146). Ve vrstvě body-<sada> se filtruje podle pořadí bodu (vlastnost i).
function ukazFiltrRostlin(sada, zap) {
  const idFiltru = `filtr-${sada}`;
  const vrstva = `body-${sada}`;
  document.getElementById(idFiltru)?.remove();
  if (map?.getLayer(vrstva)) map.setFilter(vrstva, null);
  if (!zap) return;
  const label = document.getElementById(`vrstva-${sada}`)?.closest('label');
  if (!label) return;
  const pocet = h('small', { class: 'poznamka' });
  const zvirata = sada === 'zvirataCesko';
  const podleProstredi = sada === 'rostliny' || zvirata;
  const vyber = h('select', { class: 'tema-vyber', 'aria-label': zvirata ? 'Zvířata podle prostředí' : sada === 'rostliny' ? 'Rostliny podle prostředí' : 'Rostliny podle toho, kdy kvetou' });
  const blok = h('div', { id: idFiltru, class: 'legenda legenda-tema' }, vyber, pocet);
  (label.closest('.list-par') || label).after(blok);
  import('./sady2.js?v=fd36928f').then(({ SADY2, MESICE, kveteV }) => {
    const d = SADY2[sada];
    if (!d || !blok.isConnected) return;
    const indexy = (podminka) => d.body.map((b, i) => (podminka(b[0]) ? i : -1)).filter((i) => i >= 0);
    const ted = new Date().getMonth() + 1;
    const volby = podleProstredi
      ? Object.entries(zvirata ? PROSTREDI_ZVIRAT_CESKO : PROSTREDI_ROSTLIN).map(([k, [, text]]) => [k, text, indexy((n) => d.prostredi?.[n] === k)]).filter(([, , ix]) => ix.length)
      : [['ted', `🌸 Co kvete teď – ${MESICE[ted - 1]}`, indexy((n) => kveteV(d.kvete?.[n], ted))],
        ...MESICE.map((m, j) => [String(j + 1), m, indexy((n) => kveteV(d.kvete?.[n], j + 1))])];
    const vse = d.body.length;
    vyber.append(h('option', { value: '' }, podleProstredi ? 'Všechna prostředí' : 'Všechny měsíce'),
      ...volby.map(([k, text, ix]) => h('option', { value: k }, `${text} (${ix.length})`)));
    const nastav = () => {
      const volba = volby.find(([k]) => k === vyber.value);
      const filtr = volba ? ['in', ['get', 'i'], ['literal', volba[2]]] : null;
      modulVrstvy(sada).then(() => { if (map.getLayer(vrstva)) map.setFilter(vrstva, filtr); }).catch(() => {});
      const co = zvirata ? 'zvířat' : 'rostlin';
      pocet.textContent = !volba ? `${vse} ${co}` : volba[2].length ? `${volba[2].length} z ${vse} ${co}`
        : volba[0] === 'ted' ? 'Teď žádná nekvete – zkus jaro nebo léto.' : 'V tomhle měsíci žádná nekvete.';
    };
    vyber.addEventListener('change', nastav);
    nastav();
  }).catch(() => {});
}

const prvniPopisek = () => map.getStyle().layers.find((l) => l.type === 'symbol')?.id;
// Trojmezí (K032, data z tools/trojmezi.py): místa, kde se hranice státu potkávají se dvěma sousedy. Klepnutí přiletí na místo.
function trojmeziStatu(id, s) {
  const obal = h('div', { class: 'sousede trojmezi-statu', hidden: true });
  data('trojmezi.json').then((d) => {
    const body = d?.[id] || [];
    if (!body.length) return;
    const jmena = (x) => x.slice(0, -1).map((k) => stav.info[k]?.name || k);
    obal.append(h('p', {}, `🔺 Trojmezí (${body.length}) – tady se potkávají hranice tří států:`),
      h('div', { class: 'stitky' }, ...body.map((x) => h('button', {
        type: 'button', class: 'stitek', title: 'Ukázat trojmezí na glóbu',
        onclick: () => {
          map?.flyTo({ center: x.at(-1), zoom: 9, pitch: 0, offset: posunStredu(), duration: 1800 });
          zobrazStav(`🔺 Trojmezí: ${[s.name, ...jmena(x)].join(', ')}`, 5000);
        },
      }, `📍 ${jmena(x).join(' + ')}`))));
    obal.hidden = false;
  }).catch(() => {});
  return obal;
}

// Rychlý kvíz k tematické vrstvě (K077): vrstva → kvíz, který se ptá na její místa (karta místa ho nabídne).
const KVIZ_K_VRSTVE = { barevnaMista: 'barevnaMista', divyPrirody: 'divyPrirody', gejziry: 'gejziry', hracky: 'hracky', knihy: 'knihy', lazne: 'lazneCeska', lode: 'lode', majaky: 'majaky', mestaNaVode: 'mestaNaVode', nastroje: 'nastrojeStat', nejstarsiMesta: 'nejstarsiMesta', ohrozena: 'ohrozenaStat', orloje: 'orloje', ostrovyZvirat: 'ostrovyZvirat', panovnici: 'panovniciDriv', pouste: 'pouste', povesti: 'povestiKraj', pravekLide: 'pravekLide', prehradyCesko: 'prehradyCeska', rekordniZvirata: 'rekordniZvirata', rostliny: 'rostlinySveta', rostlinyCesko: 'rostlinyCeska', rozhledny: 'rozhlednyVyssi', solnaJezera: 'solnaJezera', sporty: 'sporty', starovek: 'starovek', technika: 'technikaCeska', trojmezi: 'trojmezi', velkamesta: 'pamatkyMest', vynalezy: 'vynalezyStat', vyroba: 'vyrobaCeska', zvirataCesko: 'zvirataCeska' };
function modulVrstvy(nazev) {
  modulyVrstev[nazev] ||= NACITANI_MODULU[nazev]().then((m) => m.vytvor({
    map, zobrazStav, sluzbaNejde, prvniPopisek: prvniPopisek(), sada: nazev, otevriInfo, hlavicka, fakt, souhrn: wikiSouhrn, data, info: () => stav.info, statNaMiste,
    onData: zapisCerstvost, bezInternetu: () => skryto('internet'), pojmy: pojmyBlok,
    prostredi: nazev === 'zvirataCesko' ? PROSTREDI_ZVIRAT_CESKO : PROSTREDI_ROSTLIN, doplnKartu: (sada, jmeno, ikona) => (sada === 'zvirataCesko' ? velikostZvireteCeska(jmeno, ikona) : null),
    // Nová zvířata a rostliny i do týdenního přehledu rodičů (K221) – jen poprvé.
    onKarta: (sada, i, nazev) => {
      if (sada === 'rostlinyCesko' && pas?.objev('rostlinaCZ', nazev)) zapisObjevDne('rostliny', nazev);
      if (sada === 'rostliny' && pas?.objev('rostlina', nazev)) zapisObjevDne('rostliny', nazev);
      if (sada === 'zvirataCesko' && pas?.objev('zvireCZ', nazev)) zapisObjevDne('zvirata', nazev);
      if (sada === 'knihy') pas?.objev('kniha', nazev);
    },
    kviz: KVIZ_K_VRSTVE[nazev] ? () => AKCE[`rychly_${KVIZ_K_VRSTVE[nazev]}`]?.() : null,
    ukazBod: (sada, i) => ukazBodVrstvy(sada, i),
  }))
    .catch((e) => {
      delete modulyVrstev[nazev];
      throw e;
    });
  return modulyVrstev[nazev];
}
// Stěhování zvířat: karta zvířete a „Leť s nimi“.
function ukazMigraci(zvire) {
  otevriInfo(hlavicka('Stěhování zvířat', `${zvire.ikona} ${zvire.nazev}`, zvire.nazev),
    h('p', { class: 'popis-mista' }, vlna(zvire.text)),
    h('div', { class: 'info-tlacitka' }, h('button', {
      type: 'button', class: 'tlacitko-hlavni', onclick: () => { zavriInfo(); modulVrstvy('trasy').then((t) => t.prohlidka(zvire)); },
    }, `▶ Leť s nimi`)));
}
// Pusť kapku: Vltavou do moře, Dunajem, Nilem.
function pustKapku() {
  naDnesniZemi();
  zastavOtaceni();
  import('./trasy.js?v=fd36928f').then(({ KAPKY }) => otevriInfo(hlavicka('Pusť kapku', '💧 Kudy teče voda do moře', 'Pusť kapku'),
    h('p', { class: 'popis-mista' }, 'Vyber řeku a pusť do ní kapku vody – uvidíš, kudy teče až do moře a kolem kterých měst.'),
    h('div', { class: 'stitky' }, ...KAPKY.map((k) => h('button', {
      type: 'button', class: 'stitek', onclick: () => { zavriInfo(); modulVrstvy('trasy').then((t) => t.prohlidka(k)); },
    }, k.nazev)))));
}
// Kde jsme byli: státy, ve kterých je v deníku místo „byl/a jsem tu“, domov, rodina nebo oblíbené místo.
function vBodu(bod, geometrie) {
  const polygony = geometrie.type === 'Polygon' ? [geometrie.coordinates] : geometrie.type === 'MultiPolygon' ? geometrie.coordinates : [];
  const [x, y] = bod;
  return polygony.some((poly) => {
    let uvnitr = false;
    const ring = poly[0];
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i];
      const [xj, yj] = ring[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) uvnitr = !uvnitr;
    }
    return uvnitr;
  });
}
async function obarviNavstivene() {
  if (!map || !denik) return;
  const mista = denik.mista.filter((m) => BYLI_JSME.has(m.druh));
  const d = await data('staty_hruby.json');
  const ids = new Set();
  for (const m of mista) {
    const f = d.features.find((x) => vBodu(m.bod, x.geometry));
    if (f) ids.add(f.properties.id);
  }
  for (const f of d.features) map.setFeatureState({ source: 'staty', id: f.properties.id }, { navstiveno: ids.has(f.properties.id) });
  if (!ids.size) zobrazStav('🧳 Zatím nic – na kartě státu nebo města klepni v deníku na „✓ Byl/a jsem tu“ a stát se obarví.', 7000);
  else zobrazStav(`🧳 Byli jste v ${ids.size} ${ids.size === 1 ? 'státě' : 'státech'}.`, 4000);
}

// Co už umím: stupeň znalosti státu z kvízů (3 umím, 2 učím se, 1 pletu si).
const KLIC_ZNALOSTI = 'globus-znalosti';
function urovenZnalosti(z) {
  if (!z || !(z.ok + z.chyba)) return 0;
  if (z.chyba > z.ok) return 1;
  return z.ok >= 2 && z.ok >= 2 * z.chyba ? 3 : 2;
}
function obarviZnalosti() {
  if (!map) return;
  let znalosti = {};
  try { znalosti = JSON.parse(localStorage.getItem(KLIC_ZNALOSTI) || '{}') || {}; } catch { /* poškozená data */ }
  for (const [id, z] of Object.entries(znalosti)) if (stav.info[id]) map.setFeatureState({ source: 'staty', id }, { znalost: urovenZnalosti(z) });
  const pocty = [0, 0, 0, 0];
  for (const z of Object.values(znalosti)) pocty[urovenZnalosti(z)] += 1;
  zobrazStav(pocty[1] + pocty[2] + pocty[3]
    ? `🧠 Umíš ${pocty[3]}, učíš se ${pocty[2]}, pleteš si ${pocty[1]} – podle kvízů.`
    : '🧠 Zatím žádné výsledky – zahraj si kvíz a státy se začnou barvit.', 5000);
}

function obarviObjevene() {
  if (!map || !pas) return;
  for (const id of Object.keys(pas.d.staty || {})) map.setFeatureState({ source: 'staty', id }, { objeveno: true });
}
function vyberStat(id) {
  if (!map) return;
  if (stav.vybrany) map.setFeatureState({ source: 'staty', id: stav.vybrany }, { vybrany: false });
  stav.vybrany = id;
  if (id) map.setFeatureState({ source: 'staty', id }, { vybrany: true });
  // Hlavní město vybraného státu vždy vidět (I002); jeho běžný popisek se zatím schová, ať tam není dvakrát.
  if (map.getLayer('hlavni-vybrane')) {
    map.setFilter('hlavni-vybrane', ['all', ['==', ['get', 'typ'], 'hl'], ['==', ['get', 'id'], id || '']]);
    map.setFilter('hlavni-popisky', id ? ['all', ['==', ['get', 'typ'], 'hl'], ['!=', ['get', 'id'], id]] : ['==', ['get', 'typ'], 'hl']);
  }
}
function vyberKraj(id) {
  if (!map) return;
  if (stav.vybranyKraj) map.setFeatureState({ source: 'cz-kraje', id: stav.vybranyKraj }, { vybrany: false });
  stav.vybranyKraj = id;
  if (id) map.setFeatureState({ source: 'cz-kraje', id }, { vybrany: true });
}

// Telefon na šířku (B072): karta je vpravo přes celou výšku (jako v app.css: do 899 px, na šířku, nejvýš 520 px vysoko).
const naSirku = () => window.innerWidth < 900 && window.innerWidth > window.innerHeight && window.innerHeight <= 520;
// MapLibre glóbus má u pólů při stejném zoomu Zemi větší (měřítko jako Mercator ve středu pohledu).
// Přehledové pohledy (malý zoom) se proto vyrovnají, ať je Grónsko, Bajkal nebo Antarktida vidět celé.
function zoomProSirku(zoom, lat) {
  const k = Math.min(1, Math.max(0, (4.5 - zoom) / 2));
  return zoom + k * Math.log2(Math.max(0.12, Math.cos((lat * Math.PI) / 180)));
}

// Po kvízu, skládačce, lekci nebo výpravě se glóbus vrátí tam, kde byl předtím.
// Když hned začne další aktivita (tlačítko „Co dál?“), převezme cíl návratu – a vrátí se tam až ona.
let navratKamery = null;
function kameraTed() {
  if (navratKamery && performance.now() - navratKamery.cas < 2500) return navratKamery.kamera;
  return { center: map.getCenter().toArray(), zoom: map.getZoom(), bearing: map.getBearing(), pitch: map.getPitch() };
}
function vratKameru(kamera) {
  if (!kamera || !map) return;
  navratKamery = { kamera, cas: performance.now() };
  map.flyTo({ ...kamera, duration: 1400 });
}

const posunStredu = () => posunNaMape(map);

// Přiblíží rámeček [západ, jih, východ, sever]; `oddalit` > 0 nechá kolem víc okolí (kvíz „Poznej“).
// Na telefonu jsou přelety kratší – malý displej, rychlejší odezva (B063).
const delkaPreletu = (ms) => Math.round(window.innerWidth < 600 ? ms * 0.65 : ms);
function priletNaRamecek(bbox, maxZoom = 6.5, oddalit = 0) {
  const [w, so, e, n] = bbox;
  zastavOtaceni();
  if (e - w >= 180) {
    map.flyTo({ center: [(w + e) / 2, (so + n) / 2], offset: posunStredu(), zoom: 2.6, duration: delkaPreletu(1600) });
    return;
  }
  const vyrez = volnyVyrez(map);
  const kamera = map.cameraForBounds([[w, so], [e, n]], { padding: vyrez.okraje, absolutePadding: true });
  if (!kamera) return;
  map.flyTo({ center: kamera.center, offset: posunStredu(), zoom: Math.min(maxZoom, kamera.zoom - oddalit), pitch: 0, duration: delkaPreletu(1600) });
}

// Měny, které má ČNB v denním kurzovním lístku: české jméno měny (jak je v datech států) → kód.
const KODY_MEN = {
  euro: 'EUR', 'americký dolar': 'USD', 'australský dolar': 'AUD', 'libra šterlinků': 'GBP', 'jihoafrický rand': 'ZAR', 'dánská koruna': 'DKK',
  'novozélandský dolar': 'NZD', 'turecká lira': 'TRY', 'švýcarský frank': 'CHF', 'hongkongský dolar': 'HKD', 'indonéská rupie': 'IDR',
  'malajsijský ringgit': 'MYR', 'indická rupie': 'INR', 'čínský jüan': 'CNY', 'nový izraelský šekel': 'ILS', 'jihokorejský won': 'KRW',
  'brazilský real': 'BRL', 'norská koruna': 'NOK', 'švédská koruna': 'SEK', 'rumunský lei': 'RON', 'maďarský forint': 'HUF', 'zlotý': 'PLN',
  'japonský jen': 'JPY', 'islandská koruna': 'ISK', 'filipínské peso': 'PHP', 'thajský baht': 'THB', 'kanadský dolar': 'CAD', 'mexické peso': 'MXN',
  'singapurský dolar': 'SGD',
};

function priletNaStat(id, maxZoom = 6.5, oddalit = 0) {
  const s = stav.info[id];
  if (!s) return;
  if (s.bbox[2] - s.bbox[0] >= 180) {
    zastavOtaceni();
    if (s.bod) map.flyTo({ center: s.bod, zoom: 2.6, duration: delkaPreletu(1600), offset: posunStredu() });
    return;
  }
  priletNaRamecek(s.bbox, maxZoom, oddalit);
}

function priletNaBod(lngLat, zoom) {
  zastavOtaceni();
  map.flyTo({ center: lngLat, zoom: Math.max(map.getZoom(), zoom), duration: delkaPreletu(1500), offset: posunStredu() });
}

// ---------------------------------------------------------------- čas a srovnání
// Posun časového pásma oproti UTC v hodinách (i s letním časem) – bez závislosti na formátu prohlížeče.
function posunPasma(tz, d = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  }).formatToParts(d).map((x) => [x.type, x.value]));
  const jakoUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute);
  return Math.round((jakoUtc - Math.floor(d.getTime() / 60000) * 60000) / 60000) / 60;
}
// Mění se v pásmu čas? Posun v polovině ledna a července se liší (výsledek se pamatuje pro každé pásmo).
const meniCasPamet = new Map();
function meniCas(tz) {
  if (!meniCasPamet.has(tz)) {
    const rok = new Date().getFullYear();
    try { meniCasPamet.set(tz, posunPasma(tz, new Date(Date.UTC(rok, 0, 15, 12))) !== posunPasma(tz, new Date(Date.UTC(rok, 6, 15, 12)))); } catch { meniCasPamet.set(tz, false); }
  }
  return meniCasPamet.get(tz);
}
function hodin(n) {
  const a = Math.abs(n);
  if (!Number.isInteger(a)) return `${cislo1.format(a)} hodiny`;
  return a === 1 ? '1 hodinu' : a >= 2 && a <= 4 ? `${a} hodiny` : `${a} hodin`;
}
function mistniCas(tz) {
  const ted = new Date();
  const cas = new Intl.DateTimeFormat('cs-CZ', { timeZone: tz, hour: '2-digit', minute: '2-digit', weekday: 'long' }).format(ted);
  const rozdil = posunPasma(tz, ted) - posunPasma('Europe/Prague', ted);
  const vztah = Math.abs(rozdil) < 0.01 ? 'stejně jako u nás' : rozdil > 0 ? `o ${hodin(rozdil)} víc než u nás` : `o ${hodin(rozdil)} míň než u nás`;
  return { cas, vztah };
}
function kolikrat(k) {
  return k >= 10 ? cislo.format(Math.round(k)) : cislo1.format(Math.round(k * 10) / 10);
}
function srovnaniSCeskem(s, id) {
  const cz = stav.info.CZE;
  if (!cz || id === 'CZE') return null;
  const radky = [];
  if (s.rozloha && cz.rozloha) {
    const k = s.rozloha / cz.rozloha;
    radky.push(k >= 1.15 ? `je ${kolikrat(k)}× větší než Česko` : k <= 0.87 ? `je ${kolikrat(1 / k)}× menší než Česko` : 'je skoro stejně velký jako Česko');
  }
  if (s.obyvatel && cz.obyvatel) {
    const k = s.obyvatel / cz.obyvatel;
    radky.push(k >= 1.15 ? `žije tam ${kolikrat(k)}× víc lidí` : k <= 0.87 ? `žije tam ${kolikrat(1 / k)}× míň lidí` : 'žije tam skoro stejně lidí');
  }
  return radky.length ? `${s.name} ${radky.join(' a ')}.` : null;
}

// Hudební nástroj státu (G005): stát → název bodu ve vrstvě Hudební nástroje světa (assets/body-vrstvy.js).
const NASTROJ_STATU = {
  AUS: 'Didgeridoo', IND: 'Sitár', MLI: 'Djembe', JPN: 'Koto', CHN: 'Er-chu', ZWE: 'Kalimba', CHE: 'Alpský roh', USA: 'Ukulele',
  ESP: 'Kastaněty', IDN: 'Gamelan', BOL: 'Charango', GRC: 'Buzuki', ARM: 'Duduk', ARG: 'Bandoneon', BRA: 'Berimbau', AUT: 'Akordeon',
};
// Přehrávač nahrávky (hymna, hlas zvířete). Nahrávky jsou na Wikimedia Commons – bez internetu se nenačtou, tak to řekne.
function prehravac(...zdroje) {
  const audio = h('audio', { controls: true, preload: 'none' }, ...zdroje);
  const chyba = () => {
    if (audio.nextElementSibling?.classList.contains('zvuk-chyba')) return;
    audio.after(h('p', { class: 'poznamka zvuk-chyba' },
      navigator.onLine ? '🔇 Nahrávku se nepodařilo přehrát – zkus to za chvíli znovu.' : '📴 Nahrávka potřebuje internet – teď se nenačte.'));
  };
  zdroje.at(-1)?.addEventListener('error', chyba);
  audio.addEventListener('error', chyba);
  audio.addEventListener('playing', () => { if (audio.nextElementSibling?.classList.contains('zvuk-chyba')) audio.nextElementSibling.remove(); });
  return audio;
}

// Státy bez přístupu k moři (vnitrozemské). Kaspické moře je ve skutečnosti obří jezero.
// Vnitrozemské státy (karta státu „Bez moře“, rychlý kvíz U moře, nebo bez moře?).
const VNITROZEMSKE = new Set(('AFG AND ARM AUT AZE BLR BTN BOL BWA BFA BDI CAF TCD CZE SWZ ETH HUN KAZ KOS KGZ LAO LSO LIE LUX '
  + 'MWI MLI MDA MNG NPL NER MKD PRY RWA SMR SRB SVK SDS CHE TJK TKM UGA UZB VAT ZMB ZWE').split(' '));
const U_KASPICKEHO = new Set(['AZE', 'KAZ', 'TKM']);
const DVAKRAT_VNITROZEMSKE = new Set(['UZB', 'LIE']); // ani žádný soused nemá moře
function moreText(id) {
  if (!VNITROZEMSKE.has(id)) return ['🌊 U moře', 'má pobřeží'];
  if (DVAKRAT_VNITROZEMSKE.has(id)) return ['🏔️ Bez moře', 'k moři je to přes dva státy – ani sousedé moře nemají'];
  if (U_KASPICKEHO.has(id)) return ['🏔️ Bez moře', 'leží jen u Kaspického moře, které je ve skutečnosti jezero'];
  return ['🏔️ Bez moře', id === 'CZE' ? 'k moři se musí přes jiný stát' : 'nemá moře – stejně jako Česko'];
}
// Pořadí států světa podle rozlohy a počtu obyvatel (počítá se jednou, při první kartě).
let poradiStatu = null;
function poradiVeSvete(id, klic) {
  if (!poradiStatu) {
    poradiStatu = {};
    const staty = Object.entries(stav.info).filter(([, x]) => x.stat);
    for (const k of ['rozloha', 'obyvatel']) {
      const serazene = staty.filter(([, x]) => x[k]).sort(([, a], [, b]) => b[k] - a[k]);
      poradiStatu[k] = Object.fromEntries(serazene.map(([sid], i) => [sid, i + 1]));
    }
  }
  const n = poradiStatu[klic]?.[id];
  if (!n) return null;
  if (klic === 'rozloha') return n === 1 ? 'největší stát světa' : `${n}. největší na světě`;
  return n === 1 ? 'nejvíc lidí na světě' : `${n}. nejlidnatější na světě`;
}
function hustotaText(s) {
  const x = s.obyvatel / s.rozloha;
  if (x < 1) return 'méně než 1 člověk na km²';
  return `${(x < 10 ? cislo1 : cislo).format(x < 10 ? Math.round(x * 10) / 10 : Math.round(x))} lidí na km²`;
}
// Jaké je teď roční období v místě se zeměpisnou šířkou `lat` (meteorologicky: zima = prosinec až únor).
function obdobiText(lat, datum = new Date()) {
  const sever = ['zima', 'zima', 'jaro', 'jaro', 'jaro', 'léto', 'léto', 'léto', 'podzim', 'podzim', 'podzim', 'zima'][datum.getMonth()];
  const ikona = { zima: '❄️', jaro: '🌱', léto: '☀️', podzim: '🍂' };
  if (Math.abs(lat) < 23.44) return ['🌴 tropy', ' – velké rozdíly mezi létem a zimou tam nejsou, roční období se poznají podle dešťů'];
  if (lat > 0) return [`${ikona[sever]} ${sever}`, ' – severní polokoule, stejně jako u nás'];
  const jih = { zima: 'léto', léto: 'zima', jaro: 'podzim', podzim: 'jaro' }[sever];
  return [`${ikona[jih]} ${jih}`, ' – na jižní polokouli je to obráceně než u nás'];
}
// 🖨️ Tisk karty státu jako pracovní list: jen karta, světle, s řádky na poznámky (tlačítka a mapa se netisknou).
function tiskKarty() {
  const sbalene = [...info.querySelectorAll('details.karta-oddil:not([open])')];
  for (const d of sbalene) d.open = true;
  document.body.classList.add('tisk-karty');
  const konec = () => {
    document.body.classList.remove('tisk-karty');
    for (const d of sbalene.splice(0)) d.open = false;
  };
  addEventListener('afterprint', konec, { once: true });
  setTimeout(() => { window.print(); setTimeout(konec, 1500); }, 50);
}
// Rovník, obratníky, polární kruhy a poledníky: klepnutí na čáru (vrstva Rovník, obratníky a síť) ji vysvětlí.
const CARY_SITE = {
  'rovník 0°': ['🌐', 'Rovník je pomyslná čára kolem celé Země přesně uprostřed mezi severním a jižním pólem. Je dlouhý asi 40 000 km. Den a noc tu trvají celý rok skoro stejně – asi 12 hodin – a je tu pořád teplo.'],
  'obratník Raka 23,4° s. š.': ['☀️', 'Obratník Raka je nejsevernější čára, kde může Slunce v poledne stát přímo nad hlavou – stane se to kolem 21. června. Vede přes Saharu, Indii a Mexiko.'],
  'obratník Kozoroha 23,4° j. š.': ['☀️', 'Obratník Kozoroha je nejjižnější čára, kde může Slunce v poledne stát přímo nad hlavou – kolem 21. prosince. Vede přes Austrálii, Brazílii a jih Afriky.'],
  'severní polární kruh 66,6° s. š.': ['❄️', 'Za severním polárním kruhem je v létě aspoň jeden den, kdy Slunce vůbec nezapadne (polární den), a v zimě aspoň jeden den, kdy vůbec nevyjde (polární noc). Vede přes Norsko, Švédsko, Finsko, Rusko, Aljašku a Kanadu.'],
  'jižní polární kruh 66,6° j. š.': ['🐧', 'Jižní polární kruh obepíná skoro celou Antarktidu. I tady je polární den a polární noc – jen v opačných měsících než na severu: polární den je tu kolem Vánoc.'],
  'nultý poledník (Greenwich) 0°': ['🕛', 'Nultý poledník vede přes hvězdárnu v Greenwichi v Londýně. Od něj se počítá zeměpisná délka na východ a na západ a podle něj se kdysi řídil světový čas.'],
  '180. poledník': ['📅', 'Sto osmdesátý poledník je na opačné straně Země než Greenwich. Skoro podél něj vede datová hranice – kdo ji přeletí nebo přepluje, posune si kalendář o jeden den.'],
};
// ZOO: zajímavost, web zoo, článek a odkaz na výlet (Mapy.cz).
function ukazZoo(p, bod) {
  otevriInfo(hlavicka('ZOO v Česku', `🦁 ${p.n}`, p.n),
    p.z ? h('p', { class: 'popis-mista' }, vlna(p.z)) : null,
    h('div', { class: 'info-tlacitka' },
      p.web ? h('a', { class: 'tlacitko-sekundarni zoo-web', href: p.web, target: '_blank', rel: 'noopener' }, '🌐 Web zoo') : null,
      Array.isArray(bod) ? h('a', {
        class: 'tlacitko-sekundarni odkaz-vylet', target: '_blank', rel: 'noopener',
        href: `https://mapy.cz/turisticka?source=coor&id=${bod[0].toFixed(5)}%2C${bod[1].toFixed(5)}&x=${bod[0].toFixed(5)}&y=${bod[1].toFixed(5)}&z=15`,
      }, '🥾 Na výlet (Mapy.cz)') : null),
    p.wiki ? wikiBlok(p.wiki) : null,
    Array.isArray(bod) ? tlacitkoPriblizit(() => priletNaBod(bod, 14), 'Přiblížit') : null);
}

// Polární stanice: čí je, co se tam zkoumá a článek z Wikipedie.
function ukazStanici(p, bod) {
  otevriInfo(hlavicka('Polární stanice', `🧊 ${p.n}`, `Polární stanice ${p.n}`),
    h('dl', { class: 'fakta' }, fakt('Stát', p.stat), fakt('Kde', 'Antarktida')),
    p.z ? h('p', { class: 'popis-mista' }, vlna(p.z)) : null,
    p.wiki ? wikiBlok(p.wiki) : null,
    Array.isArray(bod) ? tlacitkoPriblizit(() => priletNaBod(bod, 8), 'Přiblížit') : null);
}

// Slavní Češi: kdo se tu narodil a čím je slavný. Jeden člověk = i článek z Wikipedie, víc lidí = seznam s „📖 Víc“.
function ukazOsobnosti(p, bod) {
  let lidi = p.lidi;
  if (!Array.isArray(lidi)) { try { lidi = JSON.parse(lidi || '[]'); } catch { lidi = []; } }
  const roky = (c) => `${c.nar}${c.zem ? `–${c.zem}` : ''}`;
  const clovek = (c, sam) => h('section', { class: 'osobnost' },
    h('h3', {}, `${c.ik} ${c.n}`, h('small', {}, ` (${roky(c)})`)),
    h('p', {}, c.cim),
    sam ? null : h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: () => ukazOsobnosti({ misto: p.misto, lidi: [c] }, bod) }, '📖 Víc o tom'));
  const narodil = lidi.length > 1 ? 'Narodili se tu' : /á$/.test(lidi[0]?.n || '') ? 'Narodila se tu' : 'Narodil se tu';
  otevriInfo(hlavicka(narodil, lidi.length === 1 ? `${lidi[0].ik} ${lidi[0].n}` : `⭐ ${p.misto}`,
    lidi.length === 1 ? `${lidi[0].n}, ${lidi[0].cim}` : `${p.misto}: ${lidi.map((c) => c.n).join(', ')}`),
    lidi.length === 1 ? h('p', { class: 'poznamka' }, `📍 ${p.misto}`) : null,
    ...lidi.map((c) => clovek(c, lidi.length === 1)),
    lidi.length === 1 && lidi[0].wiki ? wikiBlok(lidi[0].wiki) : null,
    h('div', { class: 'info-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-sekundarni kviz-slavni', onclick: () => AKCE.rychly_slavniCesi() }, '🎓 Kvíz: slavní Češi')),
    Array.isArray(bod) ? tlacitkoPriblizit(() => priletNaBod(bod, 11), 'Přiblížit') : null);
}

// Olympijské hry: kdy tu byly (a budou) letní a zimní hry, zajímavost (i české medaile) a článek o městě.
// Pole z vlastností prvku vrací MapLibre jako text JSON – proto pole() přečte obojí.
function ukazOlympiadu(p, bod) {
  const letos = new Date().getFullYear();
  const pole = (x) => { if (Array.isArray(x)) return x; try { return JSON.parse(x || '[]'); } catch { return []; } };
  const roky = (x) => pole(x).map((r) => (r > letos ? `${r} (teprve budou)` : String(r))).join(', ');
  const radky = [];
  if (pole(p.l).length) radky.push(fakt('☀️ Letní hry', roky(p.l)));
  if (pole(p.z).length) radky.push(fakt('❄️ Zimní hry', roky(p.z)));
  otevriInfo(hlavicka('Olympijské hry', `🏅 ${p.n}`, `Olympijské hry – ${p.n}`),
    h('dl', { class: 'fakta' }, radky),
    p.zaj ? h('p', { class: 'popis-mista' }, vlna(p.zaj)) : null,
    p.wiki ? wikiBlok(p.wiki) : null,
    Array.isArray(bod) ? tlacitkoPriblizit(() => priletNaBod(bod, 10), 'Přiblížit') : null);
}

// Vodopád: výška (porovnaná s Petřínskou rozhlednou nebo domem), kde je, zajímavost a článek z Wikipedie.
function ukazVodopad(p, bod) {
  const v = Number(p.v) || 0;
  const n = Math.round(v / 63.5);
  const srovnani = n >= 2 ? `jako ${n} ${n <= 4 ? 'Petřínské rozhledny' : 'Petřínských rozhleden'} na sobě`
    : v >= 45 ? 'asi jako Petřínská rozhledna' : `jako ${Math.max(2, Math.round(v / 3))}patrový dům`;
  otevriInfo(hlavicka('Vodopád', `💦 ${p.n}`, `Vodopád ${p.n}`),
    h('dl', { class: 'fakta' }, fakt('Výška', `${cislo.format(v)} m`, h('small', {}, ` – ${srovnani}`)), fakt('Kde', p.kde)),
    p.z ? h('p', { class: 'popis-mista' }, vlna(p.z)) : null,
    p.wiki ? wikiBlok(p.wiki) : null,
    Array.isArray(bod) ? tlacitkoPriblizit(() => priletNaBod(bod, 11), 'Přiblížit') : null);
}

// Tektonické desky: klepnutí na hranici nebo název desky vysvětlí, co jsou desky a proč tam jsou sopky.
function ukazDesky(p) {
  const podsouvani = p.s === 1;
  otevriInfo(hlavicka('Tektonické desky', `🧩 ${p.n || (podsouvani ? 'Tady se deska podsouvá' : 'Hranice desek')}`, 'Tektonické desky'),
    h('p', { class: 'popis-mista' }, 'Povrch Země je rozlámaný na obří desky, které se pořád pomaličku pohybují – asi tak rychle, jak rostou nehty (pár centimetrů za rok).'),
    h('p', { class: 'popis-mista' }, podsouvani
      ? 'Na téhle hranici se jedna deska podsouvá pod druhou. Hornina se zahřeje a roztaví – vznikají sopky a často se tu třese země.'
      : 'Kde se desky rozestupují, vyvěrá zespodu láva a vzniká nové mořské dno. Kde se o sebe třou nebo se srážejí, vznikají zemětřesení a vyrůstají hory – třeba Himálaj.'),
    h('p', { class: 'poznamka' }, 'Ohnivý kruh kolem Tichého oceánu jsou místa, kde se jedna deska podsouvá pod druhou (většinou dno oceánu pod pevninu) – leží tu většina sopek světa.'),
    h('div', { class: 'info-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => AKCE.sopky?.() }, '🌋 Činné sopky')));
}

function ukazCaruSite(nazev) {
  const [ikona, text] = CARY_SITE[nazev];
  otevriInfo(hlavicka('Zeměpisná síť', `${ikona} ${nazev[0].toUpperCase()}${nazev.slice(1)}`, `${nazev}. ${text}`),
    h('p', { class: 'popis-mista' }, vlna(text)),
    h('div', { class: 'info-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => AKCE.slovnicek?.() }, '📖 Slovníček pojmů')));
}

// 🎲 Náhodný stát – kam se dnes podíváme?
function nahodnyStat(bez = stav.vybrany) {
  // Ne ten, který je právě vybraný (nebo jehož karta byla otevřená – „Jiný náhodný stát“).
  const staty = Object.keys(stav.info).filter((id) => stav.info[id].stat && id !== bez);
  if (!staty.length) return;
  zastavOtaceni();
  ukazStat(staty[Math.floor(Math.random() * staty.length)], { prelet: true, nahodny: true });
}
// ⚖️ Porovnání dvou států vedle sebe – čísla i s pruhy, aby byl rozdíl vidět.
function ukazPorovnaniStatu(a, b = a === 'CZE' ? 'DEU' : 'CZE') {
  const A = stav.info[a];
  if (!A) return;
  const staty = Object.entries(stav.info).filter(([id, s]) => s.stat && id !== a).sort(([, x], [, y]) => abeceda(x.name, y.name));
  const tabulka = h('div', { class: 'porovnani-statu' });
  const vlajka = (s) => (s.iso2 ? h('img', { class: 'stitek-vlajka', src: `data/vlajky/${s.iso2}.png`, alt: '', loading: 'lazy' }) : null);
  const vykresli = (idB) => {
    const B = stav.info[idB];
    if (!B) return;
    const radky = [
      ['📐 Rozloha', A.rozloha, B.rozloha, (v) => `${cislo.format(naKm2(v))} km²`],
      ['👥 Obyvatel', A.obyvatel, B.obyvatel, popisLidi],
      ['🏘️ Hustota zalidnění', A.obyvatel / A.rozloha, B.obyvatel / B.rozloha, (v) => `${cislo.format(Math.round(v))} na km²`],
      ['⛰️ Nejvyšší hora', A.vrchol?.vyska, B.vrchol?.vyska, (v) => `${cislo.format(v)} m`],
      ['🤝 Sousedé', A.sousede?.length ?? 0, B.sousede?.length ?? 0, (v) => `${v}`],
    ].filter(([, x, y]) => Number.isFinite(x) && Number.isFinite(y));
    const pruh = (s, v, max, text) => h('div', { class: 'porovnani-radek' },
      h('span', { class: 'porovnani-jmeno' }, vlajka(s), s.name),
      h('span', { class: 'porovnani-pruh' }, h('span', { style: `width:${max ? Math.max(1.5, (v / max) * 100) : 0}%` })),
      h('strong', {}, text(v)));
    const kolikrat = (x, y) => (x && y ? (x >= y ? x / y : y / x) : null);
    tabulka.replaceChildren(
      ...radky.map(([nazev, x, y, text]) => {
        const k = kolikrat(x, y);
        return h('section', {},
          h('h4', {}, nazev, k && k >= 1.1 ? h('small', {}, ` · ${x >= y ? A.name : B.name} ${k >= 10 ? cislo.format(Math.round(k)) : cislo1.format(Math.round(k * 10) / 10)}× víc`) : null),
          pruh(A, x, Math.max(x, y), text), pruh(B, y, Math.max(x, y), text));
      }),
      h('dl', { class: 'fakta' },
        fakt(`Hlavní město – ${A.name}`, A.mesta?.[0] || '—'), fakt(`Hlavní město – ${B.name}`, B.mesta?.[0] || '—'),
        fakt(`Světadíl – ${A.name}`, KONTINENT[A.kont] || '—'), fakt(`Světadíl – ${B.name}`, KONTINENT[B.kont] || '—'),
        fakt(`Jazyk – ${A.name}`, A.jazyky?.slice(0, 2).join(', ') || '—'), fakt(`Jazyk – ${B.name}`, B.jazyky?.slice(0, 2).join(', ') || '—')));
  };
  const vyber = h('select', { class: 'tema-vyber', 'aria-label': `Porovnat ${A.name} se státem`, onchange: (e) => vykresli(e.target.value) },
    ...staty.map(([id, s]) => h('option', { value: id, selected: id === b ? true : null }, s.name)));
  otevriInfo(
    hlavicka('Porovnání států', `⚖️ ${A.name}`, `Porovnání: ${A.name}`, A.iso2 ? h('img', { class: 'vlajka', src: `data/vlajky/${A.iso2}.png`, alt: '', onerror: (e) => e.target.remove() }) : null),
    h('label', { class: 'porovnani-vyber' }, 'Porovnat se státem: ', vyber),
    tabulka);
  vykresli(b);
}
// Hrady a zámky v kraji: kolik jich je a ty nejznámější (podle počtu odkazů na Wikipedii).
// Kraj: nejvyšší hora a co v kraji najdeš (pohoří, řeky, přehrady, národní parky a CHKO) – klepnutím glóbus ukáže.
function obsahKrajeBlok(id, cz) {
  const el = h('div', { class: 'kraj-obsah' });
  Promise.all([import('./cesko-kraje.js?v=fd36928f'), data('cesko_kraje_obsah.json')]).then(([m, obsah]) => {
    const o = m.obsahKraje(cz, obsah, id);
    const hora = m.NEJVYSSI[id];
    const jmenoKraje = cz.kraje.features.find((k) => k.properties.id === id)?.properties.name;
    const ukaz = (vrstva, f, misto) => () => {
      zastavOtaceni();
      if (!stav.vrstvy[vrstva]) nastavVrstvu(vrstva, true);
      priletNaRamecek(bboxGeometrie(f.geometry), 9);
      ukazMisto(misto, m.bodPrvku(f.geometry));
    };
    const stitek = (text, onclick) => h('button', { type: 'button', class: 'stitek', onclick }, text);
    const skupina = (nadpis, polozky) => (polozky.length ? h('div', { class: 'kraj-skupina' }, h('p', {}, nadpis), h('div', { class: 'stitky' }, ...polozky)) : null);
    el.replaceChildren(
      hora ? h('p', { class: 'kraj-hora' }, '🏔️ Nejvyšší hora: ', h('button', {
        type: 'button', class: 'odkaz-tlacitko', onclick: () => {
          zastavOtaceni();
          ukazMisto({ name: hora.n, vrstva: 'vrchol', vyska: hora.v, wiki: hora.wiki, kraj: jmenoKraje }, hora.b);
          map?.flyTo({ center: hora.b, zoom: 12, offset: posunStredu(), duration: 1600 });
        },
      }, `${hora.n} (${cislo.format(hora.v)} m)`), hora.pozn ? h('small', {}, ` – ${hora.pozn}`) : null) : '',
      skupina('⛰️ Pohoří', o.pohori.map((f) => stitek(f.properties.name, ukaz('pohori', f, { ...f.properties, vrstva: 'pohori' })))),
      skupina('🌊 Řeky', o.reky.map((f) => stitek(f.properties.name, ukaz('reky', f, { ...f.properties, vrstva: 'reka' })))),
      skupina('💧 Přehrady a rybníky', o.vody.map((f) => stitek(f.properties.name, ukaz('jezera', f, { ...f.properties, vrstva: 'nadrz' })))),
      skupina('🌲 Národní parky a CHKO', o.chranene.map((f) => stitek(f.properties.name, ukaz('chranene', f, { ...f.properties, vrstva: f.properties.druh })))));
  }).catch((e) => console.warn('obsah kraje', e));
  return el;
}

function hradyKraje(id, bbox) {
  const el = h('div', { class: 'sousede' });
  data('hrady.json').then((d) => {
    const v = d.features.filter((f) => f.properties.kraj === id);
    if (!v.length) return;
    const slavne = [...v].sort((x, y) => y.properties.linky - x.properties.linky).slice(0, 6);
    // „hrad a zámek“ se počítá mezi zámky – součet tak sedí s celkovým počtem.
    const pocet = (jeTo) => v.filter((f) => jeTo(f.properties.typ)).length;
    el.replaceChildren(
      h('p', {}, `🏰 Hrady a zámky v kraji: ${v.length}`, h('small', {},
        ` (zámky ${pocet((t) => t.includes('zámek'))}, hrady ${pocet((t) => t === 'hrad')}, zříceniny ${pocet((t) => t === 'zřícenina')})`)),
      h('div', { class: 'stitky' }, ...slavne.map((f) => h('button', {
        type: 'button', class: 'stitek', onclick: () => {
          zastavOtaceni();
          if (!stav.vrstvy.hrady) nastavVrstvu('hrady', true);
          ukazHrad(f.properties, f.geometry.coordinates);
          map?.flyTo({ center: f.geometry.coordinates, zoom: 13, offset: posunStredu(), duration: 1600 });
        },
      }, f.properties.n))),
      h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => { nastavVrstvu('hrady', true); priletNaRamecek(bbox, 9); } }, '🏰 Ukázat všechny na mapě'));
  }).catch(() => {});
  return el;
}
// Hlavní město v kartě státu jde otevřít: glóbus k němu přiletí a ukáže jeho kartu.
async function ukazHlavniMesto(id, nazev) {
  const m = await data('mesta.json').catch(() => null);
  const f = m?.features.find((x) => x.properties.name === nazev && x.properties.id === id) || m?.features.find((x) => x.properties.name === nazev);
  if (!f) return zobrazStav(`${nazev} jsem na mapě nenašel.`, 4000);
  const p = f.properties;
  zastavOtaceni();
  if (!stav.vrstvy.hlavni) nastavVrstvu('hlavni', true);
  ukazMisto({ name: p.name, typ: p.typ, id: p.id, pop: p.pop, wiki: p.wiki }, null);
  map?.flyTo({ center: f.geometry.coordinates, zoom: 10, offset: posunStredu(), duration: 1800 });
}

// Texty hymen (volná díla) – zatím česká (J. K. Tyl, 1834), ať se ji dítě může naučit.
const TEXTY_HYMEN = {
  'Kde domov můj': ['Kde domov můj, kde domov můj,', 'voda hučí po lučinách,', 'bory šumí po skalinách,', 'v sadě skví se jara květ,',
    'zemský ráj to na pohled!', 'A to je ta krásná země,', 'země česká domov můj,', 'země česká domov můj!'],
};
function textHymny(nazev) {
  const verse = TEXTY_HYMEN[nazev];
  if (!verse) return null;
  const text = h('p', { class: 'hymna-text' }, ...verse.flatMap((v, i) => (i ? [h('br'), v] : [v])));
  return h('details', { class: 'hymna-slova' }, h('summary', {}, '📜 Slova hymny'), text,
    tlacitkoCti(text, 'Přečíst slova hymny', { napis: '🔊 Přečíst' }));
}
function hymnaBlok(hy, id = null) {
  if (!hy) return null;
  const zdroje = [hy.mp3 && h('source', { src: hy.mp3, type: 'audio/mpeg' }), hy.ogg && !/\.midi?$/i.test(hy.ogg) && h('source', { src: hy.ogg, type: 'audio/ogg' })].filter(Boolean);
  // Jméno hymny a autoři (C057) – doplní se, až se načte jmena-statu.js.
  const nazev = h('p', {}, h('strong', {}, hy.nazev ? 'Hymna: ' : 'Hymna'), hy.nazev || '');
  const autor = h('p', { class: 'hymna-autor', hidden: true });
  if (id) {
    import('./jmena-statu.js?v=fd36928f').then(({ HYMNY }) => {
      const x = HYMNY[id];
      if (!x) return;
      nazev.replaceChildren(h('strong', {}, 'Hymna: '), x[0]);
      autor.replaceChildren(`✍️ ${x[1].charAt(0).toUpperCase()}${x[1].slice(1)}.`);
      autor.hidden = false;
    }).catch(() => {});
  }
  return h('div', { class: 'hymna', 'data-titulek': `🎵 Hraje ${hy.nazev ? hy.nazev.toLowerCase() : 'hymna'}` },
    nazev, autor,
    zdroje.length ? prehravac(...zdroje) : null,
    hy.stranka ? h('a', { href: hy.stranka, target: '_blank', rel: 'noopener', class: 'odkaz maly' }, 'Nahrávka z Wikimedia Commons ↗') : null,
    textHymny(hy.nazev));
}

// Oddíl karty státu (dávka 552): řádek, který jde rozbalit. Co si dítě rozbalí nebo sbalí, si glóbus pamatuje
// i pro další karty – jen po klepnutí (ne když se oddíl otevře sám, třeba při tisku). O státě je ze začátku rozbalený.
const ODDILY_KARTY = 'globus-karta-oddily';
const ODDILY_ROZBALENE = { 'o-state': true };
function stavOddilu() {
  try {
    const x = JSON.parse(localStorage.getItem(ODDILY_KARTY) || '{}');
    return x && typeof x === 'object' && !Array.isArray(x) ? x : {};
  } catch { return {}; }
}
function oddilKarty(klic, ikona, nazev, obsah) {
  const telo = obsah.filter(Boolean);
  if (!telo.length) return null;
  const souhrn = h('summary', {}, h('span', { class: 'karta-oddil-ikona', 'aria-hidden': 'true' }, ikona), h('span', { class: 'karta-oddil-nazev' }, nazev));
  souhrn.append(tlacitkoNazvu(souhrn, () => souhrn.querySelector('.karta-oddil-nazev').textContent));
  const d = h('details', { class: 'karta-oddil', 'data-oddil': klic }, souhrn, h('div', { class: 'karta-oddil-telo' }, ...telo));
  d.open = stavOddilu()[klic] ?? !!ODDILY_ROZBALENE[klic];
  souhrn.addEventListener('click', () => setTimeout(() => {
    const x = stavOddilu();
    x[klic] = d.open;
    try { localStorage.setItem(ODDILY_KARTY, JSON.stringify(x)); } catch { /* soukromé okno */ }
  }, 0));
  return d;
}
// Odkud jsou údaje (G085): zdroje faktů v kartě státu s odkazy – poslední oddíl, sbalený, ať dětem nepřekáží.
function zdrojeStatu(s) {
  const odkaz = (text, href) => h('a', { href, target: '_blank', rel: 'noopener' }, text);
  const oddil = oddilKarty('zdroje', '📚', 'Odkud jsou údaje', [
    h('ul', {},
      h('li', {}, `${s.obyvSB ? 'Rozloha' : 'Obyvatelé, rozloha'}, hlavní město, jazyky, měna a nejvyšší hora: `,
        s.qid ? odkaz('Wikidata', `https://www.wikidata.org/wiki/${s.qid}`) : 'Wikidata', !s.obyvSB && s.rok ? ` (obyvatelé k roku ${s.rok})` : ''),
      s.obyvSB ? h('li', {}, 'Počet obyvatel: ', odkaz('Světová banka', 'https://data.worldbank.org/indicator/SP.POP.TOTL'), ` (k roku ${s.rok})`) : null,
      h('li', {}, 'Hranice a obrys státu: ', odkaz('Natural Earth', 'https://www.naturalearthdata.com/')),
      s.wiki ? h('li', {}, 'Text a fotky: ', odkaz('česká Wikipedie', `https://cs.wikipedia.org/wiki/${encodeURIComponent(s.wiki.replace(/ /g, '_'))}`), ' a Wikimedia Commons') : null,
      s.meny?.length ? h('li', {}, 'Kurz měny: ', odkaz('Česká národní banka', 'https://www.cnb.cz/')) : null,
      h('li', {}, 'Podnebí: ', odkaz('NASA POWER', 'https://power.larc.nasa.gov/'), ', počasí teď: ', odkaz('Open-Meteo', 'https://open-meteo.com/')))]);
  oddil.classList.add('zdroje-karty');
  return oddil;
}

// Místní tip vede rovnou na stejnou kartu jako bod na glóbu. U delších názvů
// zůstává přesný název na detailu UNESCO. Vybíráme jen z dat patřících dané zemi.
const TIP_UNESCO = {
  AUS: '154', JPN: '1418', CZE: '616bis', USA: '75', FRA: '600bis', ITA: '394',
  EGY: '86', CHN: '438', DEU: '292bis', PER: '274', IND: '252', GBR: '373',
};
function sHlasemKarty(tl) {
  return akceSCtenim(tl, null, 'karta-volba', { tridaHlasu: 'hlas-v-rohu' });
}
function tipKarty(trida, ikona, nazev, akce) {
  return sHlasemKarty(h('button', {
    class: trida, type: 'button', onclick: akce,
  }, h('span', { 'aria-hidden': 'true' }, ikona), ' ', h('span', {}, nazev)));
}
function objevyStatu(id, s, hlava, zdroje, zvirata) {
  const radek = h('div', { class: 'stat-objevy' });
  if (s.mesta?.[0]) radek.append(tipKarty('karta-zopakuj', ikonaSvg('skupina-kvizy', 24), 'Kvíz o zemi', () => zopakujStat(id)));
  zvirata.then((tady) => {
    const zvire = tady.find((f) => id === 'AUS' && f.properties.name === 'Klokan rudý') || tady[0];
    if (!zvire) return;
    const { properties: p, geometry: { coordinates: bod } } = zvire;
    radek.prepend(tipKarty('stat-zvire', p.ikona, p.name, () => { ukazZvire(p, bod); priletNaBod(bod, 5); }));
  }).catch(() => {});
  if (radia && navigator.onLine && !skryto('radia')) data('radia_statu.json').then((index) => {
    if (!index[id] || skryto('radia')) return;
    const [m, mesto] = index[id];
    const nabidka = tipKarty('stat-radia', ikonaSvg('vrstvy-zive', 24), [h('span', {}, 'Rádia'), ' · ', mesto], () => {
      if (!skryto('radia')) ukazRadia(m, { prelet: true });
    });
    // Pořadí nezávisí na tom, která data se načetla dřív.
    radek.insertBefore(nabidka, radek.querySelector('.stat-unesco')?.parentElement || null);
  }).catch(() => {});
  data('unesco.json').then(({ features }) => {
    const mista = features.filter((f) => f.properties.stat === id);
    const cil = mista.find((f) => f.properties.id === TIP_UNESCO[id])
      || mista.find((f) => f.properties.foto && f.properties.name.length <= 27) || mista[0];
    if (!cil) return;
    const { properties: p, geometry: { coordinates: bod } } = cil;
    const nazev = p.name.split(' – ')[0];
    radek.append(tipKarty('stat-unesco', ikonaSvg('vrstvy-lide', 24), nazev.length <= 34 ? nazev : 'Památka UNESCO', () => {
      ukazUnesco(p, bod);
      priletNaBod(bod, 7);
    }));
    // Na pomalém připojení ani po chybě nevznikne prázdný pás. Fotka je pouze pozadí.
    if (!p.foto || !navigator.onLine || skryto('fotky') || skryto('wikipedie') || document.documentElement.classList.contains('uspora')) return;
    const foto = h('img', { class: 'stat-foto', alt: '', loading: 'lazy', referrerpolicy: 'no-referrer',
      onload: () => {
        foto.classList.add('nactena');
        zdroje.querySelector('.karta-oddil-telo').append(popisekFotky(p.foto));
      },
      onerror: () => foto.remove(),
      src: `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(p.foto)}?width=500` });
    hlava.prepend(foto);
  }).catch(() => {});
  return radek;
}

function ukazStat(id, { prelet = false, nahodny = false } = {}) {
  if (id === 'ATA') pas?.tajny('tucnak');
  const s = stav.info[id];
  if (!s) return;
  kartaStatuOd = { id, cas: Date.now() };
  if (prelet) naDnesniZemi();
  const poprve = pas?.stat(id);
  avatar?.presun(id);
  try { sessionStorage.setItem('globus-posledni-karta', JSON.stringify({ id, t: Date.now() })); } catch { /* nic */ }
  vyberStat(id);
  vyberKraj(null);
  // Karta státu (dávka 552): nahoře (fakta) jen to hlavní – hlavní město, světadíl, obyvatelé, rozloha; ostatní údaje
  // jsou v rozbalovacích oddílech. Každý údaj patří do jednoho oddílu.
  const fakta = [];
  const udajePriroda = [];
  const udajeLide = [];
  const udajeZvyky = [];
  const udajeHistorie = [];
  const udajeCesta = [];
  const sportANastroj = [];
  if (s.mesta?.length) {
    fakta.push(fakt(s.mesta.length > 1 ? 'Hlavní města' : 'Hlavní město', ...s.mesta.flatMap((m, i) => [i ? ', ' : null,
      h('button', { type: 'button', class: 'odkaz-tlacitko', title: `Ukázat město ${m} na glóbu`, onclick: () => ukazHlavniMesto(id, m) }, m)]).filter(Boolean), poznamkaHlavni(id)));
  } else if (POZNAMKY_HLAVNI[id]) fakta.push(fakt('Hlavní město', 'žádné', poznamkaHlavni(id)));
  fakta.push(fakt('Světadíl', KONTINENT[s.kont] || '—'));
  // Zapnutá tematická mapa: do které barvy (třídy) stát patří.
  const naTematu = stav.tema && stav.tema !== 'zadne' && stav.temaStatu?.get(id);
  if (naTematu) {
    fakta.push(faktSiroky(`🎨 ${TEMATA_MAPY[stav.tema].nazev}`, h('span', { class: 'krajina-barva', style: `background:${naTematu[0]}` }), ` ${naTematu[1]}`));
  }
  const poradiLidi = s.stat ? poradiVeSvete(id, 'obyvatel') : null;
  const poradiRozlohy = s.stat ? poradiVeSvete(id, 'rozloha') : null;
  if (s.obyvatel) fakta.push(fakt('Obyvatel', popisLidi(s.obyvatel), s.rok ? h('small', {}, ` (${s.rok})`) : null, poradiLidi ? h('small', { class: 'poradi' }, poradiLidi) : null));
  if (s.rozloha) fakta.push(fakt('Rozloha', `${cislo.format(naKm2(s.rozloha))} km²`, poradiRozlohy ? h('small', { class: 'poradi' }, poradiRozlohy) : null));
  // Malé státy proti Praze (496 km²) – ať si dítě představí, jak jsou malé (G098).
  if (s.stat && s.rozloha && s.rozloha < 5000 && id !== 'CZE') {
    const k = 496 / s.rozloha;
    const kolik = (x) => cislo.format(x >= 20 ? Math.round(x / 10) * 10 : Math.round(x));
    fakta.push(fakt('Proti Praze', k >= 1.3 ? `asi ${kolik(k)}× menší než Praha` : k <= 0.77 ? `asi ${kolik(1 / k)}× větší než Praha` : 'asi stejně velký jako Praha'));
  }
  const radekHustota = s.obyvatel && s.rozloha ? fakt('Hustota zalidnění', hustotaText(s), id !== 'CZE' && stav.info.CZE ? h('small', { class: 'poradi' }, `v Česku ${hustotaText(stav.info.CZE)}`) : null) : null;
  if (s.stat) {
    const [more, vysvetleni] = moreText(id);
    udajePriroda.push(fakt('Moře', more, h('small', { class: 'poradi' }, vysvetleni)));
    // Ostrovy (K031): u ostrovních států (a států s mnoha ostrovy) kolik ostrovů mají a který je největší – tabulka je
    // v malém modulu s historií států, řádek dostanou jen státy, které v ní jsou.
    const ostrovy = h('span', {}, '…');
    const radekOstrovy = faktSiroky('🏝️ Ostrovy', ostrovy);
    radekOstrovy.style.display = 'none';
    udajePriroda.push(radekOstrovy);
    import('./historie-statu.js?v=fd36928f').then(({ OSTROVY_STATU }) => {
      const o = OSTROVY_STATU?.[id];
      if (!o) return radekOstrovy.remove();
      radekOstrovy.firstChild.textContent = `🏝️ ${o[0]}`;
      ostrovy.textContent = o[1];
      radekOstrovy.style.display = '';
    }).catch(() => radekOstrovy.remove());
  }
  // Vzdálenost od Prahy (a od tebe, když víme, kde jsi) a roční období v hlavním městě – doplní se, až se najde jeho poloha.
  if (s.mesta?.length) {
    const odPrahy = id !== 'CZE' ? h('span', {}, '…') : null;
    const odTebe = odkudCesta ? h('span', {}, '…') : null;
    const domov = denik.mista.find((m) => m.druh === 'domov');
    const odDomova = domov && id !== 'CZE' ? h('span', {}, '…') : null;
    const slunce = h('span', {}, '…');
    const obdobi = h('span', {}, '…');
    if (odPrahy) udajeCesta.push(faktSiroky('Od Prahy', odPrahy));
    if (odTebe) udajeCesta.push(faktSiroky('Od tebe', odTebe));
    if (odDomova) udajeCesta.push(faktSiroky('Od domova', odDomova));
    udajePriroda.push(faktSiroky('Slunce dnes', slunce));
    udajePriroda.push(faktSiroky('Roční období teď', obdobi));
    const pryc = () => { for (const el of [odPrahy, odTebe, obdobi, odDomova, slunce]) el?.closest('div')?.remove(); };
    data('mesta.json').then((m) => {
      const f = m.features.find((x) => x.properties.id === id && x.properties.name === s.mesta[0]) || m.features.find((x) => x.properties.id === id && x.properties.typ === 'hl');
      if (!f) return pryc();
      const bod = f.geometry.coordinates;
      const km = (odkud) => `${cislo.format(Math.max(10, Math.round(vzdalenost(odkud, bod) / 10) * 10))} km`;
      odPrahy?.replaceChildren(km(PRAHA), h('small', {}, ` vzdušnou čarou do města ${f.properties.name} – letadlem asi ${dobaCesty(vzdalenost(PRAHA, bod)).letadlo}`));
      odTebe?.replaceChildren(km(odkudCesta), h('small', {}, ' od místa, kde jsi (podle „Kde jsem?“)'));
      odDomova?.replaceChildren(km(domov.bod), h('small', {}, ` od domova (${domov.n})`));
      import('./slunce-den.js?v=fd36928f').then((m) => slunce.replaceChildren(m.textSlunce(bod[1], bod[0], s.tz))).catch(() => slunce.closest('div')?.remove());
      const [nazev, vysvetleni] = obdobiText(bod[1]);
      obdobi.replaceChildren(nazev, h('small', {}, vysvetleni));
    }).catch(pryc);
  }
  if (s.jazyky?.length) udajeLide.push(fakt(s.jazyky.length > 1 ? 'Jazyky' : 'Jazyk', s.jazyky.slice(0, 4).join(', ') + (s.jazyky.length > 4 ? ' a další' : '')));
  if (s.meny?.length) {
    // Přibližný kurz na koruny (G014) – statický kurz ČNB s datem (data/kurzy.json, tools/build_kurzy.py).
    const kurz = h('small', { class: 'poradi' });
    udajeCesta.push(fakt('Měna', s.meny.join(', '), kurz));
    const kod = KODY_MEN[s.meny[0]];
    if (kod) {
      data('kurzy.json').then((k) => {
        const r = k?.kurzy?.[kod];
        if (!r) return;
        kurz.replaceChildren(r >= 0.5 ? `💱 1 ${s.meny[0]} ≈ ${cislo1.format(r)} Kč` : `💱 ${s.meny[0]}: 100 ≈ ${cislo1.format(r * 100)} Kč`,
          h('br'), `(kurz ČNB k ${new Date(k.datum).toLocaleDateString('cs-CZ')})`);
      }).catch(() => {});
    }
  }
  // Zásuvka (G015) – na cesty: stejná jako u nás, nebo bude potřeba redukce (data z tematické mapy Zásuvky ve světě).
  if (s.stat && ZASUVKY[id] && id !== 'CZE') {
    const z = ZASUVKY[id];
    udajeCesta.push(fakt('Zásuvka', h('span', { class: 'zasuvka-radek' }, obrazekZasuvky(z),
      z.startsWith('C/E/F') ? 'jako u nás – redukce netřeba' : `typ ${z.split(' – ')[0]} (${z.split(' – ')[1]}) – vezmi si redukci`)));
  }
  // Na které straně silnice jezdí auta (data/jizda.json – malý soubor, načte se s kartou).
  if (s.stat) {
    const jizda = h('span', {}, '…');
    udajeCesta.push(fakt('Auta jezdí', jizda));
    data('jizda.json').then((j) => {
      if (j[id] === 'L') jizda.replaceChildren('🚗 vlevo', h('small', {}, ' – jako v Británii nebo Japonsku, u nás se jezdí vpravo'));
      else if (j[id] === 'P') jizda.replaceChildren('🚗 vpravo', id === 'CZE' ? '' : h('small', {}, ' – stejně jako u nás'));
      else jizda.closest('div')?.remove();
    }).catch(() => jizda.closest('div')?.remove());
  }
  // Dřívější jméno (Cejlon, Siam, Persie…) a co jméno znamená (Island = ledová země) – malý modul, načte se s kartou;
  // řádky se ukážou, jen když je co ukázat.
  {
    const stare = h('span', {}, '…');
    const radek = fakt('Dřívější jméno', stare);
    const vyznam = h('span', {}, '…');
    const radekVyznam = faktSiroky('Co znamená jméno', vyznam);
    const vznik = h('span', {}, '…');
    const radekVznik = fakt('Samostatný stát od', vznik);
    const osobnost = h('span', {}, '…');
    const radekOsobnost = faktSiroky('Slavná osobnost', osobnost);
    const pismo = h('span', {}, '…');
    const radekPismo = faktSiroky('Píše se', pismo);
    radekPismo.style.display = 'none';
    const vedel = h('span', {}, '…');
    const radekVedel = faktSiroky('Věděl jsi?', vedel);
    radekVedel.style.display = 'none';
    // Krátká historie (G023): tři věty pro děti – malý modul, načte se s kartou; řádek jen u států, které ho mají.
    const historie = h('span', {}, '…');
    const radekHistorie = faktSiroky('📜 Krátká historie', historie);
    radekHistorie.style.display = 'none';
    import('./historie-statu.js?v=fd36928f').then(({ HISTORIE_STATU }) => {
      if (!HISTORIE_STATU[id]) return radekHistorie.remove();
      // 🔊 přímo u řádku (K244) – přečte jen krátkou historii.
      const text = h('span', {}, HISTORIE_STATU[id]);
      historie.replaceChildren(text, ' ', tlacitkoCti(text, 'Přečíst krátkou historii', { uvod: 'Krátká historie.' }));
      if (pas?.objev('historie', id)) zapisObjevDne('historie', stav.info[id]?.name || id); // cíl „Historie 10 států“ (K232)
      radekHistorie.style.display = '';
    }).catch(() => radekHistorie.remove());
    const sport = h('span', {}, '…');
    const radekSport = faktSiroky('Ve sportu', sport);
    radekSport.style.display = 'none';
    // Slavná stavba (G004): z vrstvy Slavné stavby světa podle státu v podtitulku („1889 · Francie“), klepnutím karta stavby.
    const stavba = h('span', { class: 'karta-stavba' }, '…');
    const radekStavba = faktSiroky('Slavná stavba', stavba);
    radekStavba.style.display = 'none';
    import('./sady2.js?v=fd36928f').then(({ SADY2 }) => {
      const body = SADY2.slavneStavby?.body || [];
      const tady = body.map((b, i) => [b, i]).filter(([b]) => { const k = String(b[5] || '').split(' · ').at(-1); return k === s.name || (k === 'USA' && id === 'USA'); });
      if (!tady.length) return radekStavba.remove();
      stavba.replaceChildren(...tady.flatMap(([b, i], j) => [j ? ', ' : null,
        h('button', { type: 'button', class: 'odkaz-tlacitko', title: `Ukázat na glóbu: ${b[0]}`, onclick: () => ukazBodVrstvy('slavneStavby', i) }, `${b[2]} ${b[0]}`)]).filter(Boolean));
      radekStavba.style.display = '';
    }).catch(() => radekStavba.remove());
    // Hudební nástroj (G005): z vrstvy Hudební nástroje světa – klepnutím karta nástroje s ukázkou zvuku.
    // Jen státy s nástrojem dostanou řádek (skrytý řádek s „…“ by zůstal v textu karty).
    const nastroj = h('span', { class: 'karta-nastroj' }, '…');
    const radekNastroj = NASTROJ_STATU[id] ? faktSiroky('🎵 Hudební nástroj', nastroj) : null;
    if (radekNastroj) {
      radekNastroj.style.display = 'none';
      import('./body-vrstvy.js?v=fd36928f').then(({ SADY }) => {
        const i = (SADY.nastroje?.body || []).findIndex((b) => b[0] === NASTROJ_STATU[id]);
        if (i < 0) return radekNastroj.remove();
        const b = SADY.nastroje.body[i];
        nastroj.replaceChildren(h('button', { type: 'button', class: 'odkaz-tlacitko', title: `Poslechnout a ukázat na glóbu: ${b[0]}`, onclick: () => ukazBodVrstvy('nastroje', i) }, `${b[2]} ${b[0]} – poslechni si ho`));
        radekNastroj.style.display = '';
      }).catch(() => radekNastroj.remove());
    }
    const symbol = h('span', {}, '…');
    const radekSymbol = faktSiroky('Symbol', symbol);
    radekSymbol.style.display = 'none';
    import('./jmena-statu.js?v=fd36928f').then(({ SYMBOLY_STATU }) => {
      if (!SYMBOLY_STATU[id]) return radekSymbol.remove();
      symbol.replaceChildren(SYMBOLY_STATU[id]);
      radekSymbol.style.display = '';
    }).catch(() => radekSymbol.remove());
    import('./jmena-statu.js?v=fd36928f').then(({ SPORT_STATU }) => {
      const x = SPORT_STATU[id];
      if (!x) return radekSport.remove();
      sport.replaceChildren(x[0], h('small', { class: 'poradi' }, x[1]));
      radekSport.style.display = '';
    }).catch(() => radekSport.remove());
    import('./jmena-statu.js?v=fd36928f').then(({ VEDEL_JSI }) => {
      if (!VEDEL_JSI[id]) return radekVedel.remove();
      vedel.replaceChildren(`💡 ${VEDEL_JSI[id]}`);
      radekVedel.style.display = '';
    }).catch(() => radekVedel.remove());
    radek.style.display = 'none';
    radekVyznam.style.display = 'none';
    radekVznik.style.display = 'none';
    radekOsobnost.style.display = 'none';
    udajeHistorie.push(radekVznik, radek, radekVyznam, radekHistorie, radekSymbol, radekStavba);
    udajeLide.push(radekPismo, radekHustota, radekOsobnost);
    sportANastroj.push(radekSport, radekNastroj);
    // Věděl jsi? – zajímavost hned nahoře (jen státy, které ji mají).
    radekVedel.classList.add('stat-zajimavost');
    fakta.push(radekVedel);
    import('./jmena-statu.js?v=fd36928f').then(({ pismoStatu }) => {
      const p = pismoStatu(id);
      if (!p) return radekPismo.remove();
      pismo.replaceChildren(`📝 ${p[0]}`, h('small', { class: 'poradi' }, '„Ahoj“: ', h('span', { class: 'ukazka-pisma' }, p[1])));
      radekPismo.style.display = '';
    }).catch(() => radekPismo.remove());
    import('./jmena-statu.js?v=fd36928f').then(({ OSOBNOSTI_STATU }) => {
      const x = OSOBNOSTI_STATU[id];
      if (!x) return radekOsobnost.remove();
      osobnost.replaceChildren(`⭐ ${x[0]}`, h('small', { class: 'poradi' }, x[1]));
      radekOsobnost.style.display = '';
    }).catch(() => radekOsobnost.remove());
    import('./jmena-statu.js?v=fd36928f').then(({ STARA_JMENA }) => {
      const x = STARA_JMENA[id];
      if (!x) return radek.remove();
      stare.replaceChildren(`${x[0]} (do roku ${x[1]})`, h('small', { class: 'poradi' }, x[2]));
      radek.style.display = '';
    }).catch(() => radek.remove());
    import('./jmena-statu.js?v=fd36928f').then(({ NEZAVISLOST }) => {
      const x = NEZAVISLOST[id];
      if (!x) return radekVznik.remove();
      vznik.replaceChildren(`🎂 roku ${x[0]}`, h('small', { class: 'poradi' }, x[1]));
      radekVznik.style.display = '';
    }).catch(() => radekVznik.remove());
    import('./jmena-statu.js?v=fd36928f').then(({ VYZNAM_JMEN }) => {
      const x = VYZNAM_JMEN[id];
      if (!x) return radekVyznam.remove();
      vyznam.replaceChildren(`🔤 ${x[0]}`, h('small', { class: 'poradi' }, x[1]));
      radekVyznam.style.display = '';
    }).catch(() => radekVyznam.remove());
  }
  if (s.vrchol?.nazev) {
    // Když je vrchol i na mapě (data přírodních popisků), název je odkaz – přiletí k hoře (G020).
    const hora = h('span', {}, s.vrchol.nazev);
    udajePriroda.push(fakt('Nejvyšší hora', hora, s.vrchol.vyska ? h('small', {}, ` (${cislo.format(s.vrchol.vyska)} m)`) : null));
    map?.getSource('priroda')?.getData?.().then((d) => {
      // Stejné jméno má víc hor (Soufrière) a jedna hora i dvě jména (Dinara a Sinjal), rozhodne proto výška.
      const [z, j, v, sev] = s.bbox || [];
      const stejneVysoke = (d?.features || []).filter((x) => x.properties?.vrstva === 'vrchol' && x.properties.vyska === s.vrchol.vyska);
      const f = stejneVysoke.find((x) => x.properties.name === s.vrchol.nazev)
        || d?.features?.find((x) => x.geometry?.type === 'Point' && x.properties?.name === s.vrchol.nazev)
        || stejneVysoke.find(({ geometry: { coordinates: [x, y] } }) => x >= z && x <= v && y >= j && y <= sev);
      if (f && hora.isConnected) {
        hora.replaceWith(h('button', { type: 'button', class: 'odkaz-tlacitko hora-na-mape', title: 'Ukázat horu na glóbu', onclick: () => priletNaBod(f.geometry.coordinates, 9) }, `⛰️ ${s.vrchol.nazev}`));
      }
    }).catch(() => {});
  }
  udajeZvyky.push(jidloFakt(id));
  const svatek = svatekStatu(id);
  // Další svátky tohoto státu během roku (ten nejbližší je v řádku Svátek).
  const dalsiSvatky = svatek ? svatkyOd(new Date(), 366).filter((x, i, vse) => x.s.staty?.includes(id) && x.s.id !== svatek.s.id
    && vse.findIndex((y) => y.s.id === x.s.id) === i) : [];
  if (svatek) {
    udajeZvyky.push(faktSiroky('Svátek', `${svatek.s.ikona} `, h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: () => ukazSvatek(svatek) }, jmenoSvatku(svatek)),
      h('small', {}, ` – ${svatek.za === 0 || svatek.probiha ? kdyText(svatek) : `${datumText(svatek)} (${kdyText(svatek)})`}`)));
  }
  udajeZvyky.push(...sportANastroj);
  let hodiny = null;
  if (s.tz) {
    const { cas, vztah } = mistniCas(s.tz);
    hodiny = h('span', { class: 'hodiny', 'data-tz': s.tz }, cas, h('small', {}, ` – ${vztah}${s.tz_vic ? ' (v hlavním městě)' : ''}`));
    udajeCesta.push(faktSiroky('Místní čas', hodiny));
  }
  const srovnani = srovnaniSCeskem(s, id);
  const sousede = (s.sousede || []).filter((a) => stav.info[a]).sort((a, b) => abeceda(stav.info[a].name, stav.info[b].name));
  const typ = s.sov ? `Území, které patří pod stát ${s.sov}` : (s.typ === 'Disputed' || s.typ === 'Indeterminate') ? 'Území se sporným postavením' : null;
  const mapy = (s.atlas || []).map((sl) => h('button', { type: 'button', class: 'stitek', onclick: () => otevriStahovani(sl) }, `⤓ ${OBLASTI[sl]?.nazev || sl}`));
  // Hmatová mapa (C096): obrys státu silnou čarou bez výplně – k tisku na reliéfní papír pro nevidomé a slabozraké.
  if (s.stat) {
    mapy.push(h('button', { type: 'button', class: 'stitek karta-hmatova', onclick: () => Promise.all([import('./tisk-kraje.js?v=fd36928f'), data('staty.json'), data('mesta.json').catch(() => null)])
      .then(([m, st, me]) => {
        const g = st.features.find((x) => x.properties.id === id)?.geometry;
        const hl = me?.features.find((x) => x.properties.id === id && x.properties.typ === 'hl');
        if (g) window.globus.posledniTiskHmatove = m.tiskniHtml(m.htmlHmatoveMapy(s, g, hl ? { nazev: hl.properties.name, bod: hl.geometry.coordinates } : null));
      }) }, '✋ Hmatová mapa (reliéfní papír)'));
  }
  const cteni = [s.name, s.mesta?.length ? `Hlavní město ${s.mesta[0]}.` : ''].join('. ');
  const radaTlacitek = (...b) => (b.some(Boolean) ? h('div', { class: 'info-tlacitka' }, ...b) : null);
  const udaje = (radky) => (radky.some(Boolean) ? h('dl', { class: 'fakta' }, radky) : null);
  const hlava = hlavicka(s.sov ? 'Závislé území' : 'Stát', s.name, cteni,
    s.iso2 ? h('img', { class: 'vlajka', src: `data/vlajky/${s.iso2}.png`, alt: `Vlajka – ${s.name}`, onerror: (e) => e.target.remove() }) : null);
  hlava.classList.add('stat-hlava');
  if (poprve) {
    hlava.classList.add('stat-objeven');
    hlava.addEventListener('animationend', () => hlava.classList.remove('stat-objeven'), { once: true });
  }
  const zdroje = s.stat ? zdrojeStatu(s) : null;
  const zvirata = s.stat ? mistniZvirata(id) : null;
  const akceMapy = (...tl) => h('div', { class: 'info-tlacitka stat-akce' }, ...tl.filter(Boolean).map(sHlasemKarty));
  otevriInfo(
    hlava,
    typ ? h('p', { class: 'typ' }, typ) : null,
    POZNAMKY_UZEMI[id] ? h('p', { class: 'typ poznamka-uzemi' }, '⚖️ ', POZNAMKY_UZEMI[id]) : null,
    s.stat ? objevyStatu(id, s, hlava, zdroje, zvirata) : null,
    h('dl', { class: 'fakta fakta-hlavni' }, fakta),
    // Hlavní tlačítka (na glóbu): přiblížit, porovnat velikost, další stát, let z Prahy.
    akceMapy(
      tlacitkoPriblizit(() => priletNaStat(id)),
      h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => porovnejVelikost(id) }, '📏 Porovnat velikost'),
      // Objevování „na kostku“: další náhodný stát rovnou z karty (ne tentýž).
      s.stat ? h('button', { type: 'button', class: 'tlacitko-sekundarni karta-nahodny', onclick: () => nahodnyStat(id) }, nahodny ? '🎲 Další náhodný stát' : '🎲 Jiný náhodný stát') : null,
      s.stat && id !== 'CZE' ? h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => ukazCestu(id) }, '✈️ Letíme sem') : null),
    h('div', { class: 'karta-oddily' },
      // O státě (text z Wikipedie, pro předškoláky krátký text pro malé) je rozbalený, dokud ho dítě nesbalí.
      (s.wiki && !skryto('wikipedie')) || document.body.classList.contains('predskolak') ? oddilKarty('o-state', '📖', 'O státě', [wikiStatu(id, s)]) : null,
      oddilKarty('priroda', '🌦️', 'Příroda a počasí', [
        udaje(udajePriroda),
        s.mesta?.length ? podnebiBlok(id) : null,
        s.stat ? zvirataStatu(zvirata) : null,
        s.stat ? rostlinyStatu(id) : null]),
      oddilKarty('lide', '🗣️', 'Lidé a jazyk', [
        udaje(udajeLide),
        pozdravBlok(s),
        anglickyBlok(id, s),
        s.stat ? kartaNavic(s, id, 'jazyk') : null]),
      oddilKarty('zvyky', '🍲', 'Jídlo, svátky a sport', [
        udaje(udajeZvyky),
        dalsiSvatky.length ? h('div', { class: 'sousede' }, h('p', {}, `Další svátky během roku (${dalsiSvatky.length}):`),
          // Nejvýš deset (v Česku je svátků hodně) – zbytek je v kalendáři.
          h('div', { class: 'stitky' }, ...dalsiSvatky.slice(0, 10).map((x) => h('button', { type: 'button', class: 'stitek', onclick: () => ukazSvatek(x) },
            `${x.s.ikona} ${jmenoSvatku(x)} · ${datumText(x)}`)),
            dalsiSvatky.length > 10 ? h('button', { type: 'button', class: 'stitek', onclick: () => ukazKalendarSvatku() }, '📅 Celý kalendář svátků') : null)) : null]),
      oddilKarty('historie', '📜', 'Historie a symboly', [
        udaje(udajeHistorie),
        ZAJIMAVOSTI_VLAJEK[id] ? odstavecSeCtenim(h('p', { class: 'pozdrav vlajka-zajimavost' }, '🏳️ ', h('strong', {}, 'O vlajce: '), ZAJIMAVOSTI_VLAJEK[id]), 'Přečíst, co je zajímavé na vlajce') : null,
        hymnaBlok(s.hymna, id),
        s.stat ? unescoStatu(id) : null,
        s.stat || s.sov ? minulostBlok(id) : null]),
      oddilKarty('cesta', '🧭', 'Sousedé a cestování', [
        sousede.length ? h('div', { class: 'sousede' }, h('p', {}, `Sousedé (${sousede.length}):`),
          h('div', { class: 'stitky' }, ...sousede.map((a) => h('button', { type: 'button', class: 'stitek', onclick: () => ukazStat(a, { prelet: true }) },
            stav.info[a].iso2 ? h('img', { class: 'stitek-vlajka', src: `data/vlajky/${stav.info[a].iso2}.png`, alt: '', loading: 'lazy' }) : null, stav.info[a].name))))
          : (s.stat ? h('p', { class: 'poznamka' }, 'Nemá žádné sousedy po souši – hranice má jen na moři.') : null),
        s.stat ? trojmeziStatu(id, s) : null,
        srovnani ? odstavecSeCtenim(h('p', { class: 'srovnani' }, '📏 ', srovnani), 'Přečíst srovnání s Českem') : null,
        udaje(udajeCesta),
        s.stat ? kartaNavic(s, id, 'ceny') : null,
        radaTlacitek(s.stat ? h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => ukazPorovnaniStatu(id) }, '⚖️ Porovnat s…') : null)]),
      oddilKarty('hrat', '🎮', 'Zahraj si', [s.stat ? aktivitySvetadilu(s.kont, id) : null]),
      oddilKarty('vytvor', '✏️', 'Vytvoř', [
        radaTlacitek(
          h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: tiskKarty }, '🖨️ Vytisknout kartu'),
          s.stat ? h('button', { type: 'button', class: 'tlacitko-sekundarni karta-referat', onclick: () => import('./tisk-kraje.js?v=fd36928f').then((m) => { window.globus.posledniTiskReferatu = m.tiskniReferat(s, stav.info); }) }, '📝 Referát k tisku') : null,
          // Omalovánka (E092): obrys státu k vybarvení s tečkou hlavního města.
          s.stat ? h('button', { type: 'button', class: 'tlacitko-sekundarni karta-omalovanka', onclick: () => Promise.all([import('./tisk-kraje.js?v=fd36928f'), data('staty.json'), data('mesta.json').catch(() => null)])
            .then(([m, st, me]) => {
              const g = st.features.find((x) => x.properties.id === id)?.geometry;
              const hl = me?.features.find((x) => x.properties.id === id && x.properties.typ === 'hl');
              if (g) window.globus.posledniTiskOmalovanky = m.tiskniHtml(m.htmlOmalovanky(s, g, hl ? { nazev: hl.properties.name, bod: hl.geometry.coordinates } : null));
            }) }, '🖍️ Omalovánka') : null,
          s.stat ? h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => import('./zabava3.js?v=fd36928f').then((m) => m.otevriPohlednici({ info: stav.info, id })) }, '💌 Pohlednice') : null),
        mapy.length ? h('div', { class: 'info-mapy' }, h('p', {}, 'Mapy k tisku:'), h('div', { class: 'stitky' }, mapy)) : null]),
      oddilKarty('moje', '📔', 'Moje návštěva', [
        denik?.tlacitka(s.name, () => data('staty_popisky.json').then((d) => d.features.find((f) => f.properties.id === id)?.geometry.coordinates
          || [(s.bbox[0] + s.bbox[2]) / 2, (s.bbox[1] + s.bbox[3]) / 2])),
        radaTlacitek(
          s.stat ? tlacitkoOblibeny(id) : null,
          s.stat ? h('button', { type: 'button', class: 'tlacitko-sekundarni karta-cesta-snu', onclick: () => Promise.all([import('./cesta-snu.js?v=fd36928f'), data('mesta.json').catch(() => null)])
            .then(([m, me]) => {
              const hl = me?.features.find((x) => x.properties.id === id && x.properties.typ === 'hl');
              const bod = hl?.geometry.coordinates || [(s.bbox[0] + s.bbox[2]) / 2, (s.bbox[1] + s.bbox[3]) / 2];
              const vlajka = s.iso2 ? String.fromCodePoint(...[...s.iso2.toUpperCase()].map((c) => 127397 + c.charCodeAt(0))) : '📍';
              const n = m.pridejMisto({ nazev: s.name, bod, ikona: vlajka });
              const otevri = () => AKCE.cestaSnu();
              if (n > 0) oznam(`✈️ ${s.name} je v cestě snů – ${n}. zastávka. Klepni a uvidíš celou cestu.`, 5000, otevri);
              else if (n === 0) oznam(`✈️ ${s.name} už v cestě snů je. Klepni a uvidíš celou cestu.`, 4500, otevri);
              else oznam('✈️ Cesta snů je plná – může mít nejvýš 8 zastávek.', 4500, otevri);
            }) }, '✈️ Do cesty snů') : null,
          tlacitkoSdilet({ stat: id }, s.name))]),
      zdroje),
    h('div', { class: 'jen-tisk tisk-poznamky' }, h('p', {}, '✏️ Moje poznámky:'), ...Array.from({ length: 6 }, () => h('div', { class: 'tisk-radek' }))));
  if (prelet) priletNaStat(id);
}

// Počítání do deseti, „děkuji“ a kolik tu stojí zmrzlina (moduly se načtou až s kartou).
// Odstavec karty s vlastním 🔊 na konci (C001) – dítě si nechá přečíst jen tenhle kousek, ne celou kartu.
function odstavecSeCtenim(p, popis) {
  p.append(' ', tlacitkoCti(() => p, popis));
  return p;
}

function kartaNavic(s, id, co = 'vse') {
  const el = h('div', { class: `karta-navic karta-navic-${co}` });
  Promise.all([import('./pocitani.js?v=fd36928f'), import('./ceny.js?v=fd36928f'), import('./mistni-nazvy.js?v=fd36928f')]).then(([p, c, mn]) => {
    const casti = co === 'ceny' ? [c.sekceCeny(s)] : co === 'jazyk' ? [mn.mistniNazev(id), p.sekcePocitani(s)] : [mn.mistniNazev(id), p.sekcePocitani(s), c.sekceCeny(s)];
    el.replaceChildren(...casti.filter(Boolean));
  }).catch(() => {});
  return el;
}

// 🕰️ Komu tu patřila země v minulosti – z map minulosti (tools/build_dejiny_staty.py); načte se až po rozbalení.
function minulostBlok(id) {
  const telo = h('div', { class: 'minulost-telo' }, h('p', { class: 'poznamka' }, 'Načítám…'));
  const blok = h('details', { class: 'minulost' }, h('summary', {}, '🕰️ V minulosti – komu tu patřila země'), telo);
  blok.addEventListener('toggle', () => {
    if (!blok.open || blok.dataset.hotovo) return;
    blok.dataset.hotovo = '1';
    data('dejiny_staty.json').then((d) => {
      const radky = d.staty[id];
      if (!radky) return telo.replaceChildren(h('p', { class: 'poznamka' }, 'V mapách minulosti tu žádný stát zakreslený není.'));
      telo.replaceChildren(
        h('p', { class: 'poznamka' }, 'Klepni na rok a glóbus ukáže mapu té doby.'),
        h('ol', { class: 'minulost-seznam' }, ...d.roky.map((rok, i) => {
          const r = radky[i];
          return h('li', {},
            h('button', { type: 'button', class: 'stitek minulost-rok', onclick: () => ukazEru(rok, { stat: id, rise: r?.[0]?.[2] }) }, `📜 ${rokText(rok)}`),
            h('span', {}, ...(r?.length ? r.flatMap(([n, podil], j) => [j ? ', ' : null, h('strong', {}, n), podil < 85 ? h('small', {}, ` (asi ${podil} %)`) : null].filter(Boolean))
              : [h('small', {}, 'na mapě z té doby tu žádný stát není')])));
        })));
    }).catch(() => telo.replaceChildren(h('p', { class: 'poznamka' }, 'Nepodařilo se načíst – zkontroluj připojení k internetu.')));
  });
  return blok;
}

// Z karty státu dál: kvíz, lekce a skládačka jeho světadílu.
const KONT_OBLAST = { evropa: '01_Evropa', afrika: '02_Afrika', asie: '03_Asie', severni_amerika: '04_Severni_Amerika', jizni_amerika: '05_Jizni_Amerika', oceanie: '06_Australie_a_Oceanie' };
const KONT_LEKCE = { evropa: ['evropa', 'Evropa'], afrika: ['afrika', 'Afrika'], asie: ['asie', 'Asie'], severni_amerika: ['amerika', 'Amerika'], jizni_amerika: ['amerika', 'Amerika'], oceanie: ['australie', 'Austrálie a Oceánie'] };
const KONT_SKLADACKA = { evropa: 'evropa', afrika: 'afrika', asie: 'asie', severni_amerika: 'severni_amerika', jizni_amerika: 'jizni_amerika' };
function aktivitySvetadilu(k, id) {
  const tlacitka = [
    KONT_OBLAST[k] ? ['🎯', `Kvíz: státy – ${KONTINENT[k]}`, kvizTema('staty', KONT_OBLAST[k])] : null,
    id === 'CZE' ? ['🏫', 'Lekce: Česko a sousedé', lekceId('cesko')] : KONT_LEKCE[k] ? ['🏫', `Lekce: ${KONT_LEKCE[k][1]}`, lekceId(KONT_LEKCE[k][0])] : null,
    id === 'CZE' ? ['🧩', 'Skládačka: kraje Česka', skladacka('kraje')] : KONT_SKLADACKA[k] ? ['🧩', `Skládačka: ${KONTINENT[k]}`, skladacka(KONT_SKLADACKA[k])] : null,
  ].filter(Boolean);
  if (!tlacitka.length) return null;
  return h('div', { class: 'co-dal' },
    h('p', { class: 'nadtitul' }, 'Co dál?'),
    h('div', { class: 'co-dal-tlacitka' }, ...tlacitka.map(([ikona, text, akce]) => sHlasemKarty(h('button', {
      type: 'button', class: 'tlacitko-sekundarni', onclick: () => { zavriInfo(); akce(); },
    }, `${ikona} ${text}`)))));
}

// Znak obce (H006): u 200 největších obcí Česka – soubor z Wikidat (tools/build_znaky_obci.py), náhled z Commons.
// Do hlavičky karty se dá zástupný prvek a obrázek se doplní, až dorazí data (malý soubor, načte se jednou).
function znakObce(p) {
  if (!['cz_obec', 'cz_mesto', 'cz_kraj_mesto'].includes(p.typ)) return null;
  const misto = h('span', { class: 'obec-znak-misto' });
  data('znaky_obci.json').then((d) => {
    const soubor = d?.znaky?.[p.wiki || p.name];
    if (!soubor || !misto.isConnected) return misto.remove();
    misto.replaceWith(h('img', {
      class: 'kraj-znak obec-znak', src: `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(soubor)}?width=120`,
      alt: `Znak: ${p.name}`, title: 'Znak obce (Wikimedia Commons)', loading: 'lazy', onerror: (e) => e.currentTarget.remove(),
    }));
  }).catch(() => misto.remove());
  return misto;
}

// Národní parky Česka (H020): kdo v nich žije – vzácná zvířata, kvůli kterým se parky chrání.
const ZVIRATA_NP = {
  'Národní park Šumava': ['🐈', 'rys ostrovid, tetřev hlušec, vydra říční a v rašeliništích vzácné rostliny z doby ledové'],
  'Krkonošský národní park': ['🐦', 'jelen lesní, kos horský a linduška horská – a nad hranicí lesa rostliny, které jinde v Česku nenajdeš'],
  'Národní park České Švýcarsko': ['🦅', 'sokol stěhovavý na pískovcových skalách, mlok skvrnitý a losos, který se vrátil do řeky Kamenice'],
  'Národní park Podyjí': ['🐍', 'kočka divoká, užovka stromová a vydra říční v údolí řeky Dyje'],
};
function zvirataNp(p) {
  const z = ZVIRATA_NP[p.name];
  return z ? h('p', { class: 'popis-mista np-zvirata' }, `${z[0]} Kdo tu žije: ${z[1]}.`) : null;
}

// Partnerská města (G028): u 200 největších obcí Česka z Wikidat (tools/build_partneri_obci.py → data/partneri_obci.json).
// Klepnutí na partnera: glóbus tam doletí a ukáže jeho kartu („← Zpět“ vrátí kartu české obce).
function partneriBlok(p) {
  if (!(p.typ?.startsWith('cz_') || (p.typ === 'hl' && p.id === 'CZE'))) return null;
  const el = h('section', { class: 'kraj-obsah partneri' });
  el.hidden = true;
  data('partneri_obci.json').then((d) => {
    const seznam = d?.obce?.[p.wiki] || d?.obce?.[p.name];
    if (!seznam?.length || !el.isConnected) { el.remove(); return; }
    const razene = [...seznam].sort((a, b) => a[0].localeCompare(b[0], 'cs'));
    const stitek = ([jmeno, iso3, lng, lat, clanek]) => {
      const st = stav.info[iso3];
      return h('button', {
        type: 'button', class: 'stitek', title: st?.name || '',
        onclick: () => {
          map?.flyTo({ center: [lng, lat], zoom: 6, pitch: 0, bearing: 0, duration: delkaPreletu(2200), offset: posunStredu() });
          ukazMisto({ name: jmeno, typ: 'partner', id: iso3, wiki: clanek || null, zoom: 9 }, [lng, lat]);
        },
      }, st?.iso2 ? h('img', { class: 'stitek-vlajka', src: `data/vlajky/${st.iso2}.png`, alt: st.name, loading: 'lazy' }) : null, jmeno);
    };
    const n = razene.length;
    const zemi = new Set(razene.map((r) => r[1])).size;
    const dalsi = razene.slice(12);
    el.replaceChildren(h('h3', {}, '🤝 Partnerská města'),
      h('p', { class: 'poznamka' }, `${p.name} má ${n} ${n === 1 ? 'partnerské město' : n < 5 ? 'partnerská města' : 'partnerských měst'}${zemi > 1 ? ` v ${zemi} zemích` : ''}`
        + ' – navštěvují se školy, sportovci, hasiči i muzikanti.'),
      h('div', { class: 'stitky' }, ...razene.slice(0, 12).map(stitek)),
      dalsi.length ? h('details', { class: 'partneri-dalsi' }, h('summary', {}, `a dalších ${dalsi.length}`), h('div', { class: 'stitky' }, ...dalsi.map(stitek))) : '');
    el.hidden = false;
  }).catch(() => el.remove());
  return el;
}

// Památky ve městě (K024): z vrstvy Památky velkých měst (Praha, Brno, Ostrava, Plzeň, Olomouc, České Budějovice) –
// klepnutím karta památky na glóbu.
function pamatkyMesta(p) {
  if (!['hl', 'cz_kraj_mesto', 'cz_mesto', 'cz_obec'].includes(p.typ) || (p.typ === 'hl' && p.id !== 'CZE')) return null;
  const blok = h('div', { class: 'sousede karta-pamatky', hidden: true });
  import('./sady2.js?v=fd36928f').then(({ SADY2 }) => {
    const tady = (SADY2.velkamesta?.body || []).map((b, i) => [b, i]).filter(([b]) => b[5] === p.name);
    if (!tady.length) return;
    blok.append(h('p', {}, `🏛️ Památky ve městě (${tady.length}):`), h('div', { class: 'stitky' },
      ...tady.map(([b, i]) => h('button', { type: 'button', class: 'stitek', onclick: () => ukazBodVrstvy('velkamesta', i) }, `${b[2]} ${b[0]}`))));
    blok.hidden = false;
  }).catch(() => {});
  return blok;
}

// Kdo žije v moři, v oceánu a v poušti (K033, K034): zvířata z vrstvy Zvířata světa a rostliny z vrstvy Rostliny světa
// podle tabulky ZIVOT_MIST (kvizy-vrstvy.js); klepnutím karta zvířete (u místa nejbližšího tomuhle moři) nebo rostliny.
function zivotMista(p, bod) {
  const druh = p.vrstva || p.typ;
  if (!['more', 'ocean', 'poust'].includes(druh) || !p.name) return null;
  const blok = h('div', { class: 'sousede karta-zivot', hidden: true });
  Promise.all([import('./kvizy-vrstvy.js?v=fd36928f'), data('zvirata.json'), import('./sady2.js?v=fd36928f')]).then(([{ ZIVOT_MIST }, z, { SADY2 }]) => {
    const [zvirata = [], rostliny = []] = ZIVOT_MIST[p.name] || [];
    const stitek = (text, onclick) => h('button', { type: 'button', class: 'stitek', onclick }, text);
    const zv = zvirata.map((n) => {
      const body = (z.features || []).filter((f) => f.properties.name === n);
      if (!body.length) return null;
      const f = bod ? body.map((x) => [x, vzdalenost(bod, x.geometry.coordinates)]).sort((a, b) => a[1] - b[1])[0][0] : body[0];
      return stitek(`${f.properties.ikona} ${n}`, () => { ukazZvire(f.properties, f.geometry.coordinates); priletNaBod(f.geometry.coordinates, 5); });
    }).filter(Boolean);
    const ro = rostliny.map((n) => {
      const i = (SADY2.rostliny?.body || []).findIndex((b) => b[0] === n);
      return i < 0 ? null : stitek(`${SADY2.rostliny.body[i][2]} ${n}`, () => ukazBodVrstvy('rostliny', i));
    }).filter(Boolean);
    if (!zv.length && !ro.length) return;
    blok.append(...[
      zv.length ? h('p', {}, druh === 'poust' ? '🐾 Kdo v poušti žije:' : '🐬 Kdo tu žije:') : null,
      zv.length ? h('div', { class: 'stitky' }, ...zv) : null,
      ro.length ? h('p', {}, '🌿 Co tu roste:') : null,
      ro.length ? h('div', { class: 'stitky' }, ...ro) : null].filter(Boolean));
    blok.hidden = false;
  }).catch(() => {});
  return blok;
}

// Popisky světadílů nemají článek. Z mapy i hledání vedou na země, lekce a hry.
function ukazSvetadil(k) {
  const hlava = hlavicka('Světadíl', KONTINENT[k], KONTINENT[k]);
  hlava.classList.add('stat-hlava');
  const tipy = h('div', { class: 'stat-objevy' });
  if (k === 'antarktida') {
    // Místo seznamu zemí nabídne zvíře a českou polární stanici.
    const bod = (soubor, vyber, trida, ikona, otevri) => data(soubor).then(({ features }) => {
      const cil = features.find(vyber);
      if (!cil) return;
      const { properties: p, geometry: { coordinates } } = cil;
      tipy.append(tipKarty(trida, ikona, p.name || p.n, () => { otevri(p, coordinates); priletNaBod(coordinates, 5); }));
    }).catch(() => {});
    bod('zvirata.json', (f) => f.properties.name === 'Tučňák císařský', 'stat-zvire', '🐧', ukazZvire);
    bod('stanice.json', (f) => f.properties.cz, 'stat-polarni', '🧊', ukazStanici);
    return otevriInfo(hlava, tipy, h('dl', { class: 'fakta' }, fakt('Nejvyšší hora', stav.info.ATA.vrchol.nazev),
      fakt('Výška', cislo.format(stav.info.ATA.vrchol.vyska) + ' m')), wikiBlok('Antarktida'));
  }
  const staty = Object.entries(stav.info).filter(([, s]) => s.stat && s.kont === k);
  const zeme = ([id, s]) => tipKarty('stat-zeme', h('img', { alt: '', loading: 'lazy', src: `data/vlajky/${s.iso2}.png` }),
    s.name, () => ukazStat(id, { prelet: true }));
  // Čtyři nejlidnatější země rovnou, úplný seznam abecedně pod nimi.
  staty.sort((a, b) => b[1].obyvatel - a[1].obyvatel);
  tipy.append(...staty.slice(0, 4).map(zeme));
  staty.sort((a, b) => a[1].name.localeCompare(b[1].name, 'cs'));
  otevriInfo(hlava, tipy, oddilKarty('staty', '🌍', 'Všechny státy', [
    h('div', { class: 'stat-objevy' }, ...staty.map(zeme)),
  ]), aktivitySvetadilu(k));
}

function ukazMisto(p, lngLat) {
  if (p.vrstva === 'svetadil') {
    const k = p.name === 'Austrálie' ? 'oceanie' : Object.keys(KONTINENT).find((id) => KONTINENT[id] === p.name);
    if (k) return ukazSvetadil(k);
  }
  const druhKlic = p.typ && DRUH_MISTA[p.typ] ? p.typ : p.vrstva;
  const druh = DRUH_MISTA[druhKlic] || p.druhPopis || 'Místo';
  const st = p.id && stav.info[p.id];
  const radky = [];
  if (p.vyska != null) radky.push(fakt(p.vrstva === 'proluka' ? 'Pod hladinou moře' : 'Výška', `${cislo.format(p.vyska)} m n. m.`));
  // První výstup na slavnou horu (G031): rok a kdo první stál na vrcholu.
  if (p.pv) radky.push(faktSiroky('🧗 První výstup', p.pv));
  if (st && p.typ && !p.typ.startsWith('cz_')) radky.push(fakt('Stát', h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: () => ukazStat(p.id, { prelet: true }) }, st.name)));
  if (p.pop) radky.push(fakt(p.typ?.startsWith('cz_') ? 'Obyvatel' : p.osn ? 'Obyvatel (i s okolím, OSN 2025)' : 'Obyvatel (i s okolím)', popisLidi(p.pop)));
  const jeMesto = ['hl', 'hl2', 'reg', 'mesto', 'cz_mesto', 'cz_kraj_mesto', 'cz_obec'].includes(p.typ);
  // Místní čas – jen když je město v jiném časovém pásmu než my (a stát má jedno pásmo, jinak by nemusel sedět).
  if (jeMesto && st?.tz && !st.tz_vic && p.id !== 'CZE') {
    const { cas, vztah } = mistniCas(st.tz);
    if (!vztah.startsWith('stejně')) radky.push(faktSiroky('Místní čas', h('span', { class: 'hodiny', 'data-tz': st.tz }, cas, h('small', {}, ` – ${vztah}`))));
  }
  // Kolikrát víc (nebo míň) lidí než v Praze – ze stejných dat (města i s okolím ve světě, města v Česku).
  const srovnaniSPrahou = jeMesto && p.pop && p.name !== 'Praha' ? h('span', {}, '…') : null;
  if (srovnaniSPrahou) {
    radky.push(faktSiroky('Proti Praze', srovnaniSPrahou));
    (p.typ.startsWith('cz_') ? nactiCesko().then((cz) => cz.mesta.features) : data('mesta.json').then((m) => m.features)).then((mesta) => {
      const praha = mesta.find((x) => x.properties.name === 'Praha')?.properties.pop;
      if (!praha) return srovnaniSPrahou.closest('div')?.remove();
      const k = p.pop / praha;
      srovnaniSPrahou.textContent = k >= 1.15 ? `asi ${k >= 10 ? cislo.format(Math.round(k)) : cislo1.format(Math.round(k * 10) / 10)}× víc lidí než v Praze`
        : k <= 0.87 ? `asi ${1 / k >= 10 ? cislo.format(Math.round(1 / k)) : cislo1.format(Math.round(10 / k) / 10)}× míň lidí než v Praze` : 'asi stejně lidí jako v Praze';
    }).catch(() => srovnaniSPrahou.closest('div')?.remove());
  }
  if (p.obec) {
    // Část obce: odkaz na celou obec (Smíchov → Praha, vesnice → obec, ke které patří).
    radky.push(fakt(p.mestskaCast ? 'Patří k' : 'Část obce', h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: () => ukazObecPodleJmena(p.obec, p.obecBod) }, p.obec)));
    if (p.mestskaCast) radky.push(fakt('Městská část', p.mestskaCast));
  }
  if (p.okres) {
    // Okres (K131): klepnutím karta okresu; k tomu stará SPZ okresu (malý modul, načte se až tady).
    radky.push(fakt('Okres', h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: () => ukazOkresPodleJmena(p.okres) }, p.okres)));
    const spz = h('div', { class: 'okres-spz', hidden: true });
    radky.push(spz);
    import('./okresy-spz.js?v=fd36928f').then(({ SPZ_OKRESU }) => {
      const z = SPZ_OKRESU[p.okres];
      if (z) spz.replaceWith(fakt('🚗 Stará SPZ', `${z[0].join(', ')} (do roku 2001)`));
      else spz.remove();
    }).catch(() => spz.remove());
  }
  if (p.kraj) radky.push(fakt('Kraj', p.kraj));
  // Historická země (K162): Čechy, Morava, nebo Slezsko – podle obrysů zemí (po obcích, přibližně); klepnutím karta země.
  const bodZeme = lngLat && (p.typ?.startsWith('cz_') || p.okres || p.kraj) ? [lngLat[0] ?? lngLat.lng, lngLat[1] ?? lngLat.lat] : null;
  if (bodZeme) {
    const zeme = h('div', { class: 'obec-zeme', hidden: true });
    radky.push(zeme);
    zemeNaMiste(bodZeme).then((z) => (z ? zeme.replaceWith(fakt('Historická země', tlacitkoZeme(z))) : zeme.remove())).catch(() => zeme.remove());
  }
  // Jak daleko je to od domova (když je domov v deníku) – vzdušnou čarou.
  const bodMista = lngLat ? [lngLat[0] ?? lngLat.lng, lngLat[1] ?? lngLat.lat] : null;
  const domov = denik?.mista.find((m) => m.druh === 'domov');
  if (domov && bodMista && p.name !== domov.n) {
    const km = vzdalenost(domov.bod, bodMista);
    radky.push(faktSiroky('Od domova', `${km < 10 ? cislo1.format(Math.round(km * 10) / 10) : cislo.format(Math.round(km))} km`, h('small', {}, ` vzdušnou čarou od místa ${domov.n}`)));
  }
  // Nadmořská výška obce (H007) – z výškových dlaždic jako v Kde jsem?; bez internetu se řádek schová.
  // I hlavní a velká města světa (G027) – podnebí už v kartě mají.
  if (p.vyska == null && bodMista && ['cz_obec', 'cz_mesto', 'cz_kraj_mesto', 'cz_cast', 'hl', 'hl2', 'reg', 'mesto'].includes(p.typ)) {
    const v = h('span', { class: 'vyska-obce' }, '…');
    radky.push(fakt('Nadmořská výška', v));
    vyska(bodMista).then((m) => {
      if (m == null || !Number.isFinite(m)) throw new Error('bez výšky');
      v.textContent = `asi ${cislo.format(Math.round(m / 10) * 10)} m`;
    }).catch(() => v.closest('div')?.remove());
  }
  if (p.adresa) radky.push(faktSiroky('Kde to je', p.adresa));
  if (p.delka) radky.push(fakt('Délka', `${cislo.format(p.delka)} km`));
  if (p.usti) radky.push(fakt('Vlévá se do', p.usti));
  if (p.vrchol) radky.push(fakt('Nejvyšší vrchol', p.vrchol));
  // U nádrží by plocha z obrysu v OSM nesouhlasila s Wikipedií (hladina kolísá) – proto jen u parků.
  if (p.rozloha && p.vrstva !== 'nadrz') radky.push(fakt('Rozloha', `${cislo1.format(p.rozloha)} km²`));
  const mesto = ['hl', 'hl2', 'reg', 'mesto', 'cz_mesto', 'cz_kraj_mesto', 'cz_obec', 'cz_cast', 'osm', 'partner'].includes(p.typ);
  // Světová řeka: přes které státy teče (G029) – data sdílí kvíz Kudy teče řeka?
  let rekaStaty = null;
  if (p.vrstva === 'reka' && !p.ceska && p.name) {
    rekaStaty = h('p', { class: 'popis-mista reka-staty' });
    rekaStaty.style.display = 'none';
    import('./jmena-statu.js?v=fd36928f').then(({ REKY_STATY }) => {
      const r = REKY_STATY.find(([n]) => n === p.name);
      const jmena = (r?.[1] || []).map((id) => stav.info[id]?.name).filter(Boolean);
      if (!jmena.length) return rekaStaty.remove();
      rekaStaty.textContent = jmena.length > 1 ? `🌍 ${p.name} teče přes ${jmena.length} ${jmena.length >= 5 ? 'států' : 'státy'}: ${jmena.join(', ')}.` : `🌍 ${p.name} teče jen státem ${jmena[0]}.`;
      rekaStaty.style.display = '';
    }).catch(() => rekaStaty.remove());
  }
  otevriInfo(
    hlavicka(druh, p.name, `${druh} ${p.name}`, znakObce(p)),
    radky.length ? h('dl', { class: 'fakta' }, radky) : null,
    rekaStaty,
    p.vrstva === 'reka' && (p.ceska || p.cesko) ? rekaCeskoBlok(p) : null,
    ['hl', 'hl2'].includes(p.typ) && p.id ? podnebiBlok(p.id, p.name) : p.typ === 'cz_kraj_mesto' ? podnebiBlok('CZE', p.name) : null,
    partneriBlok(p),
    p.vrstva === 'pohori' && bodMista ? profilPohoriBlok(p, bodMista) : null,
    zvirataNp(p),
    pamatkyMesta(p),
    zivotMista(p, bodMista),
    lngLat && p.name ? denik?.tlacitka(p.name, [lngLat[0] ?? lngLat.lng, lngLat[1] ?? lngLat.lat]) : null,
    p.wiki ? wikiBlok(p.wiki) : h('p', { class: 'poznamka' }, p.zdroj ? `Místo z mapy ${p.zdroj} (© přispěvatelé OpenStreetMap).` : 'K tomuto místu nemám článek z české Wikipedie.'),
    lngLat ? tlacitkoPriblizit(() => priletNaBod(lngLat, p.zoom ?? (mesto ? 9 : 6.5)), 'Přiblížit') : null,
    // Místa v Česku: turistická mapa na Mapy.cz s bodem tady (na výlet – cesty, značky, parkoviště).
    bodMista && (p.typ?.startsWith('cz_') || p.okres || p.kraj) ? h('a', {
      class: 'tlacitko-sekundarni odkaz-vylet', target: '_blank', rel: 'noopener',
      href: `https://mapy.cz/turisticka?source=coor&id=${bodMista[0].toFixed(5)}%2C${bodMista[1].toFixed(5)}&x=${bodMista[0].toFixed(5)}&y=${bodMista[1].toFixed(5)}&z=14`,
    }, '🥾 Na výlet (Mapy.cz)') : null);
}

// Kudy teče řeka (G030): úseky řeky se poskládají do jedné čáry a po ní projede tečka od pramene k ústí.
// Směr: konec blíž k řece, do které se vlévá, je ústí; u řek, které odtékají do ciziny (Labe, Odra, Morava),
// rozhodne nadmořská výška obou konců (voda teče z kopce).
function spojUseky(g) {
  const useky = (g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : []).map((c) => c.slice()).filter((c) => c.length > 1);
  if (!useky.length) return [];
  useky.sort((a, b) => b.length - a.length);
  let cesta = useky.shift();
  const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
  while (useky.length) {
    let nej = null;
    useky.forEach((u, i) => {
      const konec = cesta[cesta.length - 1];
      for (const m of [[d2(konec, u[0]), i, true, false], [d2(konec, u[u.length - 1]), i, true, true], [d2(cesta[0], u[u.length - 1]), i, false, false], [d2(cesta[0], u[0]), i, false, true]]) {
        if (!nej || m[0] < nej[0]) nej = m;
      }
    });
    const [vzd, i, naKonec, otocit] = nej;
    const u = useky.splice(i, 1)[0];
    if (vzd > 0.06 ** 2) continue; // vzdálený kousek (rameno, slepé rameno) vynechat
    if (otocit) u.reverse();
    cesta = naKonec ? cesta.concat(u) : u.concat(cesta);
  }
  return cesta;
}
let tokAnimace = null;
function zastavTok() {
  if (tokAnimace) cancelAnimationFrame(tokAnimace);
  tokAnimace = null;
  map?.getSource('tok-reky')?.setData({ type: 'FeatureCollection', features: [] });
  if (window.globus?.tokReky) window.globus.tokReky.smazano = true;
}
function vrstvyToku() {
  if (map.getSource('tok-reky')) return;
  map.addSource('tok-reky', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addLayer({
    id: 'tok-reky-cara', type: 'line', source: 'tok-reky', filter: ['==', ['geometry-type'], 'LineString'], layout: { 'line-join': 'round', 'line-cap': 'round' },
    paint: { 'line-color': '#5fd0ff', 'line-width': 6, 'line-opacity': 0.9, 'line-blur': 1 },
  });
  map.addLayer({
    id: 'tok-reky-tecka', type: 'circle', source: 'tok-reky', filter: ['==', ['get', 'druh'], 'kapka'],
    paint: { 'circle-radius': 8, 'circle-color': '#ffffff', 'circle-stroke-color': '#1e88e5', 'circle-stroke-width': 3 },
  });
  map.addLayer({
    id: 'tok-reky-popisky', type: 'symbol', source: 'tok-reky', filter: ['has', 'n'],
    layout: { 'text-field': ['get', 'n'], 'text-font': ['Noto Sans Bold'], 'text-size': 15, 'text-offset': [0, 1.1], 'text-anchor': 'top', 'text-allow-overlap': true },
    paint: { 'text-color': '#ffffff', 'text-halo-color': 'rgba(0,0,0,0.85)', 'text-halo-width': 1.6 },
  });
}
async function ukazTokReky(reka, cz) {
  if (!map) return;
  zastavTok();
  const cesta = spojUseky(reka.geometry);
  if (cesta.length < 2) return;
  const cil = cz.reky.features.find((f) => f.properties.name === reka.properties.usti);
  if (cil) {
    const body = cil.geometry.type === 'LineString' ? cil.geometry.coordinates : cil.geometry.coordinates.flat();
    const nejbliz = (x) => body.reduce((m, y) => Math.min(m, (x[0] - y[0]) ** 2 + (x[1] - y[1]) ** 2), Infinity);
    if (nejbliz(cesta[0]) < nejbliz(cesta[cesta.length - 1])) cesta.reverse();
  } else {
    const [va, vb] = await Promise.all([vyska(cesta[0], 9).catch(() => null), vyska(cesta[cesta.length - 1], 9).catch(() => null)]);
    if (va != null && vb != null && va < vb) cesta.reverse();
  }
  const delky = [0];
  for (let i = 1; i < cesta.length; i += 1) {
    delky.push(delky[i - 1] + Math.hypot((cesta[i][0] - cesta[i - 1][0]) * Math.cos((cesta[i][1] * Math.PI) / 180), cesta[i][1] - cesta[i - 1][1]));
  }
  const celkem = delky[delky.length - 1];
  const stav2 = { hotovo: false, pramen: cesta[0], usti: cesta[cesta.length - 1], body: cesta.length };
  window.globus.tokReky = stav2;
  vrstvyToku();
  priletNaRamecek(bboxGeometrie(reka.geometry), 9);
  const bod = (n, souradnice) => ({ type: 'Feature', properties: { n }, geometry: { type: 'Point', coordinates: souradnice } });
  const pramen = bod('pramen', cesta[0]);
  const bezAnimace = document.body.classList.contains('p-bezAnimaci') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const start = performance.now() + 1500; // až glóbus doletí
  const krok = (t) => {
    const k = bezAnimace ? 1 : Math.max(0, Math.min(1, (t - start) / 8000));
    const d = k * celkem;
    let i = delky.findIndex((x) => x >= d);
    if (i < 1) i = 1;
    const f = Math.min(1, (d - delky[i - 1]) / Math.max(1e-9, delky[i] - delky[i - 1]));
    const kde = [cesta[i - 1][0] + (cesta[i][0] - cesta[i - 1][0]) * f, cesta[i - 1][1] + (cesta[i][1] - cesta[i - 1][1]) * f];
    const prvky = [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [...cesta.slice(0, i), kde] } }, pramen];
    if (k < 1) prvky.push({ type: 'Feature', properties: { druh: 'kapka' }, geometry: { type: 'Point', coordinates: kde } });
    else prvky.push(bod(cil ? 'ústí' : 'teče dál', cesta[cesta.length - 1]));
    map.getSource('tok-reky')?.setData({ type: 'FeatureCollection', features: prvky });
    if (k < 1) tokAnimace = requestAnimationFrame(krok);
    else {
      tokAnimace = null;
      stav2.hotovo = prvky[prvky.length - 1].properties.n;
    }
  };
  tokAnimace = requestAnimationFrame(krok);
}

// Řeka v Česku: kterými kraji a městy teče a které řeky se do ní vlévají (z dat glóbu – tools/build_kraje_obsah.py).
function rekaCeskoBlok(p) {
  const el = h('div', { class: 'kraj-obsah reka-cesko' });
  Promise.all([nactiCesko(), data('cesko_kraje_obsah.json')]).then(([cz, obsah]) => {
    const reka = p.ceska && cz.reky.features[p.rid]?.properties.name === p.name ? cz.reky.features[p.rid] : cz.reky.features.find((x) => x.properties.name === p.name);
    if (!reka) return el.remove();
    const r = obsah._reky?.[reka.properties.rid] || {};
    const kraje = new Map(cz.kraje.features.map((f) => [f.properties.id, f.properties.name]));
    const stredCary = (g) => { const b = g.type === 'LineString' ? g.coordinates : g.coordinates.flat(); return b[Math.floor(b.length / 2)]; };
    const pritoky = cz.reky.features.filter((f) => f.properties.usti === reka.properties.name);
    const stitek = (text, onclick) => h('button', { type: 'button', class: 'stitek', onclick }, text);
    const skupina = (nadpis, polozky) => (polozky.length ? h('div', { class: 'kraj-skupina' }, h('p', {}, nadpis), h('div', { class: 'stitky' }, ...polozky)) : null);
    const umori = UMORI[reka.properties.more];
    el.replaceChildren(
      h('button', { type: 'button', class: 'tlacitko-sekundarni reka-tok', onclick: () => ukazTokReky(reka, cz) }, '💧 Ukázat, kudy teče'),
      umori ? h('p', { class: 'reka-umori' }, h('span', { class: 'legenda-tecka', style: `background:${umori[0]}` }), ` Voda z ní doteče ${umori[1]}.`) : '',
      skupina('🗺️ Teče kraji', (r.k || []).map((id) => stitek(kraje.get(id) || id, () => ukazKraj(id)))),
      skupina('🏙️ Teče městy', (r.m || []).map((jmeno) => stitek(jmeno, () => {
        const m = cz.mesta.features.find((f) => f.properties.name === jmeno);
        if (!m) return;
        zastavOtaceni();
        ukazMisto({ ...m.properties, typ: m.properties.typ === 'mesto' ? 'cz_mesto' : 'cz_kraj_mesto', kraj: kraje.get(m.properties.kraj), id: null }, m.geometry.coordinates);
        map?.flyTo({ center: m.geometry.coordinates, zoom: 11, offset: posunStredu(), duration: 1600 });
      }))),
      skupina('↘️ Vlévají se do ní', pritoky.map((f) => stitek(f.properties.name, () => {
        zastavOtaceni();
        priletNaRamecek(bboxGeometrie(f.geometry), 8);
        ukazMisto({ ...f.properties, vrstva: 'reka', ceska: true }, stredCary(f.geometry));
      }))));
  }).catch(() => el.remove());
  return el;
}

// ---------------------------------------------------------------- počasí a podnebí
// Podnebný diagram a počasí teď – v kartě státu pro hlavní město, v kartě města pro to město.
function podnebiBlok(stat, jmeno = null) {
  const el = h('section', { class: 'podnebi' });
  nactiPodnebi(data).then(async (mesta) => {
    const m = podnebiMesta(mesta, stat, jmeno);
    if (!m) return;
    const praha = mesta.find((x) => x.s === 'CZE' && x.n === 'Praha');
    const [typ, popis] = typPodnebi(m.k);
    const ted = h('p', { class: 'pocasi-ted' });
    el.replaceChildren(...[
      h('h3', {}, `🌡️ Počasí a podnebí – ${m.n}`),
      ted,
      typ ? h('p', { class: 'podnebi-typ' }, 'Podnebí: ', h('strong', {}, typ), ` – ${popis}.`) : null,
      diagramPodnebi(m),
      h('p', { class: 'podnebi-legenda' }, h('span', { class: 'leg-p' }, 'srážky (mm)'), h('span', { class: 'leg-t' }, 'teplota (°C)'), h('span', {}, 'průměry 2001–2025')),
      h('p', { class: 'poznamka' }, shrnutiPodnebi(m, praha))].filter(Boolean));
    try {
      const [c] = await pocasiTed([m.b]);
      if (c) {
        const [ikona, stavPocasi] = popisPocasi(c.weather_code, !!c.is_day);
        ted.replaceChildren(h('span', { class: 'pocasi-ikona', 'aria-hidden': 'true' }, ikona),
          h('strong', {}, `${cislo1.format(c.temperature_2m)} °C`), ` – teď ${stavPocasi ? `${stavPocasi}, ` : ''}vítr ${Math.round(c.wind_speed_10m)} km/h`);
      }
    } catch { /* bez internetu jen podnebí */ }
  }).catch(() => {});
  return el;
}

function ukazPocasiMesta(p) {
  otevriInfo(
    hlavicka('Počasí teď', p.n, `Počasí ${p.n}`),
    podnebiBlok(p.s, p.n),
    stav.info[p.s] ? h('div', { class: 'info-tlacitka' },
      h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => ukazStat(p.s, { prelet: true }) }, `Karta státu ${stav.info[p.s].name}`)) : null);
}

// ---------------------------------------------------------------- zeměpisná síť: souřadnice pod kurzorem / prstem
function ukazSouradnice({ lng, lat }) {
  const el = $('#souradnice');
  const x = ((((lng + 180) % 360) + 360) % 360) - 180;
  el.textContent = `📍 ${souradniceText(lat, 'sirka')} · ${souradniceText(x, 'delka')}`;
  el.hidden = false;
}

// ---------------------------------------------------------------- Kde jsem? (poloha zařízení)
function vGeometrii(g, [x, y]) {
  let uvnitr = false;
  for (const polygon of g.type === 'Polygon' ? [g.coordinates] : g.coordinates) {
    for (const ring of polygon) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i];
        const [xj, yj] = ring[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) uvnitr = !uvnitr;
      }
    }
  }
  return uvnitr;
}
async function statNaMiste(bod) {
  const d = await data('staty_hruby.json');
  const f = d.features.find((x) => {
    const bb = stav.info[x.properties.id]?.bbox;
    return (!bb || (bod[0] >= bb[0] - 1 && bod[0] <= bb[2] + 1 && bod[1] >= bb[1] - 1 && bod[1] <= bb[3] + 1)) && vGeometrii(x.geometry, bod);
  });
  return f?.properties.id || null;
}
let znackaJa = null;
let kartaMista = null; // údaje v naposledy otevřené kartě „Vybrané místo“
// Tečka na místě z karty. Po návratu ze Živé planety ukazuje i směr posledního pohledu.
function oznacMisto(bod, { domov, misto, smer } = {}) {
  const [nazev, popis] = smer != null ? ['Konec cesty Živou planetou', 'Tady skončila tvoje cesta Živou planetou']
    : misto ? ['Vybrané místo', 'Vybrané místo'] : ['Tady jsi', 'Tady jsi'];
  znackaJa?.remove();
  znackaJa = new maplibregl.Marker({
    element: h('button', { type: 'button', class: `ja-obal${misto ? ' misto-obal' : ''}`, title: `${popis} – klepni a ukážu, co tu je`,
      'aria-label': nazev, onclick: (e) => { e.stopPropagation(); ukazKdeJsem(bod, { domov, misto, smer }); } },
      h('div', { class: smer != null ? 'ja-sipka' : 'ja-tecka' })),
    ...(smer != null ? { rotation: smer * 180 / Math.PI, rotationAlignment: 'map', pitchAlignment: 'viewport' } : {}),
  }).setLngLat(bod).addTo(map);
}
const casText = (d) => d.toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' });
function kdeJsem() {
  if (!map) return;
  naDnesniZemi();
  if (!navigator.geolocation) {
    oznam('Tohle zařízení neumí zjistit polohu.');
    return;
  }
  zobrazStav('📍 Zjišťuji, kde jsi…');
  navigator.geolocation.getCurrentPosition((poz) => {
    zobrazStav('');
    ukazKdeJsem([poz.coords.longitude, poz.coords.latitude], { presnost: poz.coords.accuracy });
  }, (chyba) => {
    zobrazStav('');
    oznam(chyba.code === 1 ? 'Polohu jsi nepovolil/a – dá se zapnout v nastavení prohlížeče.' : 'Polohu se nepodařilo zjistit.', 6000);
  }, { enableHighAccuracy: false, timeout: 20000, maximumAge: 600000 });
}
// Moře nejblíž Česku (H002): pár bodů na pobřeží – stačí na odhad, jak daleko je to k moři.
const MORE_U_NAS = [
  ['Baltské moře', [[14.26, 53.92], [15.57, 54.18], [16.85, 54.58], [18.55, 54.52], [12.09, 54.18], [10.87, 53.96]]],
  ['Severní moře', [[8.69, 53.87], [8.12, 53.58], [4.75, 52.96]]],
  ['Jaderské moře', [[13.53, 45.78], [13.75, 45.65], [13.39, 45.67], [12.37, 45.42], [14.44, 45.33]]],
];
const SNEZKA = [15.7397, 50.736];
const nejblizsiMore = (bod) => MORE_U_NAS.flatMap(([n, body]) => body.map((b) => [n, vzdalenost(bod, b)])).sort((a, b) => a[1] - b[1])[0];

// Délka dne během roku (I093): 12 sloupců (vždy 15. den v měsíci), dnešní měsíc zlatě, pod tím nejdelší a nejkratší den.
const MESICE_PISMENA = ['L', 'Ú', 'B', 'D', 'K', 'Č', 'Č', 'S', 'Z', 'Ř', 'L', 'P'];
const MESICE_6P = ['v lednu', 'v únoru', 'v březnu', 'v dubnu', 'v květnu', 'v červnu', 'v červenci', 'v srpnu', 'v září', 'v říjnu', 'v listopadu', 'v prosinci'];
function grafDelkyDne(lat) {
  const rok = new Date().getFullYear();
  const hodiny = Array.from({ length: 12 }, (_, m) => delkaDneDnes(lat, new Date(rok, m, 15)));
  const ted = new Date().getMonth();
  const sloupce = hodiny.map((x, m) => {
    const v = Math.max(1, Math.round((x / 24) * 80));
    return `<rect x="${6 + m * 24}" y="${88 - v}" width="18" height="${v}" rx="3" fill="${m === ted ? '#ffcf5a' : '#58c4ff'}"/>`
      + `<text x="${15 + m * 24}" y="102" font-size="10" text-anchor="middle" fill="currentColor">${MESICE_PISMENA[m]}</text>`;
  }).join('');
  const el = document.createElement('div');
  el.className = 'delka-dne-graf';
  const max = hodiny.indexOf(Math.max(...hodiny));
  const min = hodiny.indexOf(Math.min(...hodiny));
  const h1 = (x) => cislo1.format(Math.round(x * 10) / 10);
  el.innerHTML = `<p><strong>☀️ Délka dne během roku</strong></p><svg viewBox="0 0 300 106" width="300" height="106" role="img" aria-label="Graf délky dne v jednotlivých měsících">`
    + `<line x1="2" y1="48" x2="298" y2="48" stroke="currentColor" stroke-opacity="0.25" stroke-dasharray="3 3"/>${sloupce}</svg>`
    + `<p class="poznamka">Nejdelší den je ${MESICE_6P[max]} (${h1(hodiny[max])} h), nejkratší ${MESICE_6P[min]} (${h1(hodiny[min])} h). Čárkovaná čára je 12 hodin.</p>`;
  return el;
}

// Kde jsem? – nebo Můj domov (H001), když je předané jméno domova z deníku.
async function ukazKdeJsem(bod, { domov, misto = false, presnost = null, smer = null, prelet = true } = {}) {
  zastavOtaceni();
  // „Co je tady?“ (B005, místo vybrané podržením prstu) nemění výchozí bod plánovače cesty.
  if (!misto) odkudCesta = bod;
  oznacMisto(bod, { domov, misto, smer });
  const [lon, lat] = bod;
  const radky = h('dl', { class: 'fakta' }, fakt('Souřadnice', `${souradniceText(lat, 'sirka')}, ${souradniceText(lon, 'delka')}`));
  // Přesnost polohy (I056): s GPS bývá pár metrů, podle Wi-Fi nebo mobilní sítě i stovky metrů.
  if (Number.isFinite(presnost) && presnost > 0) {
    radky.append(faktSiroky('Přesnost polohy', `asi ± ${presnost < 1000 ? `${cislo.format(Math.round(presnost / 5) * 5 || 1)} m` : `${cislo1.format(Math.round(presnost / 100) / 10)} km`}`,
      h('small', {}, presnost <= 50 ? ' – zařízení vidí polohu přesně (asi GPS)' : ' – poloha je odhadnutá podle Wi-Fi nebo mobilní sítě')));
  }
  const dalsi = h('div', {});
  kartaMista = misto ? radky : null;
  otevriInfo(domov ? hlavicka('Můj domov', `🏡 ${domov}`, `Můj domov: ${domov}`) : misto ? hlavicka('Co je tady?', '📌 Vybrané místo', 'Co je tady')
    : hlavicka('Kde jsem?', '📍 Tady jsi', 'Tady jsi'),
    misto && !skrytaAkce('zivaPlaneta') ? h('button', { type: 'button', class: 'tlacitko-start', onclick: () => pristatTady(bod) }, '🚀 Přistát tady') : null,
    radky, dalsi,
    h('p', { class: 'poznamka' }, domov ? 'Domov je uložený jen v tomhle zařízení – v cestovatelském deníku.'
      : misto ? 'Tip: podrž prst kdekoli na glóbu (na počítači pravé tlačítko) a ukážu, co tam je.' : 'Poloha se nikam neukládá – po zavření stránky se zapomene.'),
    h('div', { class: 'info-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: otevriCestu }, '✈️ Naplánovat cestu odsud'),
      h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => { znackaJa?.remove(); znackaJa = null; zavriInfo(); } }, '✕ Schovat tečku')));
  if (prelet) map.flyTo({ center: bod, zoom: 8.5, pitch: 0, offset: posunStredu(), duration: 2200 });
  const pridej = (...x) => radky.append(...x.filter(Boolean));
  const [id, metry, cz, unesco, mesta] = await Promise.all([
    statNaMiste(bod), vyska(bod).catch(() => null), nactiCesko().catch(() => null), data('unesco.json').catch(() => null), data('mesta.json').catch(() => null),
  ]);
  const s = id && stav.info[id];
  if (s) pridej(fakt('Stát', h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: () => ukazStat(id, { prelet: true }) }, s.name)));
  if (id === 'CZE' && cz) {
    const kraj = cz.kraje.features.find((f) => vGeometrii(f.geometry, bod));
    if (kraj) pridej(fakt('Kraj', h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: () => ukazKraj(kraj.properties.id) }, kraj.properties.name)));
    // Okres a historická země (K144) – i v kartě domova; doplní se, až se načtou obrysy okresů a zemí.
    const uzemi = h('div', { hidden: true });
    pridej(uzemi);
    Promise.all([data('cesko_okresy.json').catch(() => null), zemeNaMiste(bod).catch(() => null)]).then(([okresy, zeme]) => {
      const okres = okresy?.features.find((f) => f.properties.kraj && !f.properties.praha && f.geometry && vGeometrii(f.geometry, bod));
      const nove = [
        okres ? fakt('Okres', h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: () => ukazOkresPodleJmena(okres.properties.n) }, okres.properties.n)) : null,
        zeme ? fakt('Historická země', tlacitkoZeme(zeme)) : null].filter(Boolean);
      if (nove.length) uzemi.replaceWith(...nove);
      else uzemi.remove();
    }).catch(() => uzemi.remove());
  }
  // V Česku i nejbližší obec ze všech 6 259 (rejstřík hledání) – klepnutím se ukáže její karta.
  if (id === 'CZE') {
    const vsechny = await hledani.pripravit().then(() => hledani.obce || []).catch(() => []);
    const obec = vsechny.map((o) => [o, vzdalenost(bod, [o.lng, o.lat])]).sort((a, b) => a[1] - b[1])[0];
    if (obec && obec[1] < 6) {
      pridej(faktSiroky('Nejbližší obec', h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: () => ukazObecPodleJmena(obec[0].name, [obec[0].lng, obec[0].lat]) },
        `${obec[0].name}${obec[0].okres ? ` (okres ${obec[0].okres})` : ''}`)));
    }
  }
  const obce = id === 'CZE' && cz ? cz.mesta.features : (mesta?.features || []);
  const nej = obce.map((f) => [f, vzdalenost(bod, f.geometry.coordinates)]).sort((a, b) => a[1] - b[1])[0];
  if (nej) pridej(faktSiroky('Nejbližší větší město', `${nej[0].properties.name} – ${nej[1] < 1 ? 'jsi přímo v něm' : `asi ${cislo.format(Math.round(nej[1]))} km`}`));
  if (metry != null) pridej(fakt('Nadmořská výška', metry >= 0 ? `asi ${cislo.format(Math.round(metry / 10) * 10)} m` : `${cislo.format(Math.round(-metry))} m pod hladinou moře`));
  const sl = vychodZapad(lat, lon);
  pridej(faktSiroky('☀️ Slunce dnes', sl.polarni ? (sl.polarni === 'den' ? 'vůbec nezapadne – polární den' : 'vůbec nevyjde – polární noc')
    : `vychází v ${casText(sl.vychod)}, zapadá v ${casText(sl.zapad)} (podle času v tomhle zařízení)`));
  const more = id === 'CZE' ? nejblizsiMore(bod) : null;
  const vzd = [
    vzdalenost(bod, PRAHA) > 15 ? `🏰 do Prahy ${cislo.format(Math.round(vzdalenost(bod, PRAHA)))} km` : null,
    more ? `🌊 k moři asi ${cislo.format(Math.round(more[1] / 10) * 10)} km (${more[0]})` : null,
    id === 'CZE' ? `⛰️ na Sněžku ${cislo.format(Math.round(vzdalenost(bod, SNEZKA)))} km` : null,
    `🌍 k rovníku ${cislo.format(Math.round(Math.abs(lat) * 111.2))} km`,
    `❄️ na ${lat >= 0 ? 'severní' : 'jižní'} pól ${cislo.format(Math.round((90 - Math.abs(lat)) * 111.2))} km`,
  ].filter(Boolean);
  // Protinožci: místo přesně na druhé straně Země.
  const druhaStrana = [lon > 0 ? lon - 180 : lon + 180, -lat];
  const idDruha = await statNaMiste(druhaStrana);
  const nejUnesco = unesco?.features.map((f) => [f, vzdalenost(bod, f.geometry.coordinates)]).sort((a, b) => a[1] - b[1])[0];
  dalsi.replaceChildren(...[
    h('p', { class: 'kde-vzdalenosti' }, vzd.join(' · ')),
    grafDelkyDne(lat),
    h('p', {}, '🔁 Přesně na druhé straně Země (u protinožců) je ', h('strong', {}, idDruha ? stav.info[idDruha]?.name : 'oceán'), idDruha ? '.' : ' – kdybys vykopal/a díru skrz Zemi, vynořil/a by ses ve vodě.'),
    nejUnesco ? h('p', {}, '🏛️ Nejbližší památka UNESCO: ', h('button', {
      type: 'button', class: 'odkaz-tlacitko', onclick: () => ukazUnesco(nejUnesco[0].properties, nejUnesco[0].geometry.coordinates),
    }, nejUnesco[0].properties.name), ` (asi ${cislo.format(Math.round(nejUnesco[1]))} km)`) : null].filter(Boolean));
  // Co je kolem (I057): v Česku nejbližší hrady a zámky a nejbližší zoo – klepnutím se ukáže karta.
  if (id === 'CZE') {
    const [hrady, zoo] = await Promise.all([data('hrady.json').catch(() => null), data('zoo.json').catch(() => null)]);
    const nejblizsi = (fc, n) => (fc?.features || []).map((f) => [f, vzdalenost(bod, f.geometry.coordinates)]).sort((a, b) => a[1] - b[1]).slice(0, n);
    const km = (x) => (x < 1 ? 'kousek odtud' : `${cislo.format(Math.round(x))} km`);
    const tri = nejblizsi(hrady, 3);
    if (tri.length) {
      dalsi.append(h('p', { class: 'kolem-hrady' }, '🏰 Hrady a zámky kolem: ', ...tri.flatMap(([f, x], i) => [i ? ', ' : null,
        h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: () => ukazHrad(f.properties, f.geometry.coordinates) }, f.properties.n), ` (${km(x)})`]).filter(Boolean)));
    }
    const [z] = nejblizsi(zoo, 1);
    if (z) {
      dalsi.append(h('p', { class: 'kolem-zoo' }, '🦁 Nejbližší zoo: ',
        h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: () => ukazZoo(z[0].properties, z[0].geometry.coordinates) }, z[0].properties.n), ` (${km(z[1])})`));
    }
    // Tipy na výlet (J014): nejbližší muzea a vědecká centra pro děti a jeskyně či rozhledny – klepnutím karta (a zapne se vrstva).
    const [s2, s1] = await Promise.all([import('./sady2.js?v=fd36928f').catch(() => null), import('./body-vrstvy.js?v=fd36928f').catch(() => null)]);
    const tipy = [['muzeaDeti', s2?.SADY2?.muzeaDeti], ['vylety', s1?.SADY?.vylety]].flatMap(([sada, def]) => (def?.body || [])
      .map((b, i) => ({ sada, i, n: b[0], ikona: b[2], x: vzdalenost(bod, b[1]) })).sort((a, b) => a.x - b.x).slice(0, 2));
    if (tipy.length) {
      dalsi.append(h('p', { class: 'kolem-vylety' }, '🎒 Tipy na výlet: ', ...tipy.flatMap((t, j) => [j ? ', ' : null,
        h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: () => ukazBodVrstvy(t.sada, t.i) }, `${t.ikona} ${t.n}`), ` (${km(t.x)})`]).filter(Boolean)));
    }
  }
}

// ---------------------------------------------------------------- plánovač cesty „Letíme do…“
// Plánovač je v assets/cesta.js – načte se až při prvním otevření.
const PRAHA = [14.42, 50.087];
let odkudCesta = null; // poloha z „Kde jsem?“ (jen v paměti stránky)
const apiCesty = () => ({
  map, stav, data, zastavOtaceni, naDnesniZemi, otevriInfo, hlavicka, fakt, faktSiroky, abeceda, priletNaRamecek, posunPasma,
  cislo, cislo1, hodin, velkym, denik, ukazStat, odkud: () => odkudCesta, praha: PRAHA,
});
function otevriCestu() {
  return import('./cesta.js?v=fd36928f').then((m) => m.otevriCestu(apiCesty()));
}
function ukazCestu(id, mesic) {
  return import('./cesta.js?v=fd36928f').then((m) => m.ukazCestu(apiCesty(), id, mesic));
}

// ---------------------------------------------------------------- tematické mapy
// Pro barvoslepé (C026): stupnice od světlé po tmavou (viridis – rozliší se i při poruše vnímání červené a zelené
// a jde podle jasu i černobíle), kategorie barvami palety Okabe–Ito.
const VIRIDIS = ['#fde725', '#b5de2b', '#6ece58', '#35b779', '#1f9e89', '#26828e', '#31688e', '#3e4989', '#482878', '#440154'];
const OKABE_ITO = ['#e69f00', '#56b4e9', '#009e73', '#f0e442', '#0072b2', '#d55e00', '#cc79a7', '#999999', '#4d4d4d'];
function barvyTematuProBarvoslepe(t) {
  if (t.tridy) {
    const n = t.tridy.length;
    return new Map(t.tridy.map(([, b], i) => [b, VIRIDIS[Math.round((i * (VIRIDIS.length - 1)) / Math.max(1, n - 1))]]));
  }
  return new Map([...new Set(Object.values(t.barvy || {}))].map((b, i) => [b, OKABE_ITO[i % OKABE_ITO.length]]));
}
async function nastavTema(klic, barvoslepost = !!pristupnost().barvoslepost) {
  if (!map) return;
  if (klic && klic !== 'zadne') jenJednyBarvy('tema');
  const t = TEMATA_MAPY[klic] || TEMATA_MAPY.zadne;
  stav.tema = klic;
  ovladani?.obnov();
  const prebarvi = barvoslepost && (t.tridy || t.barvy) ? barvyTematuProBarvoslepe(t) : null;
  const barvaB = (b) => prebarvi?.get(b) || b;
  const leg = $('#legenda-tema');
  for (const id of Object.keys(stav.info)) map.removeFeatureState({ source: 'staty', id }, 'tema');
  // Barva a třída každého státu – karta státu pak ukáže, kam na zapnuté tematické mapě patří.
  stav.temaStatu = null;
  if (!t.tridy && !t.kategorie) {
    map.setLayoutProperty('tema-plochy', 'visibility', 'none');
    leg.hidden = true;
    if (stav.vlajkyZTematu) {
      stav.vlajkyZTematu = false;
      nastavVrstvu('vlajky', false, false);
    }
    return;
  }
  const extra = t.nacti ? await t.nacti() : klic === 'jizda' ? await data('jizda.json').catch(() => ({})) : null;
  const tridy = new Map(); // text třídy → [[id, hodnota], …] (jen samostatné státy)
  for (const [id, s] of Object.entries(stav.info)) {
    let polozka = null;
    let v = null;
    if (t.tridy) {
      v = t.hodnota(s, id, extra);
      if (v != null) polozka = t.tridy.find(([max]) => v < max);
    } else {
      const k = t.kategorie(s, id, extra);
      if (k) polozka = [k, t.barvy[k] || t.barvy['jiný jazyk'], k];
    }
    if (!polozka) continue;
    map.setFeatureState({ source: 'staty', id }, { tema: barvaB(polozka[1]) });
    (stav.temaStatu ||= new Map()).set(id, [barvaB(polozka[1]), polozka[2]]);
    if (s.stat) {
      if (!tridy.has(polozka[2])) tridy.set(polozka[2], []);
      tridy.get(polozka[2]).push([id, v]);
    }
  }
  map.setLayoutProperty('tema-plochy', 'visibility', predKvizem || predDejinami ? 'none' : 'visible');
  // Vlajky u států se s tematickou mapou zapnou samy – v barevné mapě je hned vidět, který stát je který.
  if (!stav.vrstvy.vlajky) {
    stav.vlajkyZTematu = true;
    nastavVrstvu('vlajky', true, false);
  }
  const radky = t.tridy ? t.tridy.map(([, barva, text]) => [barvaB(barva), text]) : Object.entries(t.barvy).map(([text, barva]) => [barvaB(barva), text]);
  const jmeno = (id) => stav.info[id].name;
  // Každá barva se dá rozbalit: vlajky a názvy států v ní (u čísel od největšího), klepnutím se ke státu přiletí.
  const trida = ([barva, text]) => {
    const staty = tridy.get(text).sort(t.tridy ? (a, b) => b[1] - a[1] : (a, b) => jmeno(a[0]).localeCompare(jmeno(b[0]), 'cs'));
    const n = staty.length;
    return h('details', { class: 'legenda-trida' },
      h('summary', { class: 'legenda-polozka' },
        h('span', { class: 'krajina-barva', style: `background:${barva}` }), text, h('small', {}, ` · ${n} ${n === 1 ? 'stát' : n < 5 ? 'státy' : 'států'}`)),
      h('div', { class: 'stitky legenda-staty' }, ...staty.map(([id]) => h('button', {
        type: 'button', class: 'stitek', onclick: () => ukazStat(id, { prelet: true }),
      }, stav.info[id].iso2 ? h('img', { class: 'stitek-vlajka', src: `data/vlajky/${stav.info[id].iso2}.png`, alt: '', loading: 'lazy' }) : null, jmeno(id)))));
  };
  leg.replaceChildren(h('p', { class: 'poznamka' }, typeof t.popis === 'function' ? t.popis(extra) : t.popis, ' Klepni na barvu a uvidíš, které státy to jsou.'),
    t.ovladani ? t.ovladani(extra) : '',
    ...radky.filter(([, text]) => tridy.get(text)?.length).map(trida),
    h('label', { class: 'prepinac legenda-prepinac' },
      h('input', { type: 'checkbox', id: 'tema-vlajky', checked: !!stav.vrstvy.vlajky, onchange: (e) => nastavVrstvu('vlajky', e.target.checked, true, true) }),
      h('span', { class: 'prepinac-ui', 'aria-hidden': 'true' }), h('span', { class: 'prepinac-text' }, '🏳️ Vlajky u států na mapě')));
  leg.hidden = false;
}
function obnovTema() {
  if (map?.getLayer('tema-plochy')) map.setLayoutProperty('tema-plochy', 'visibility', stav.tema && stav.tema !== 'zadne' ? 'visible' : 'none');
}

// Vrstva „Počasí teď“: ikona a teplota u hlavních měst, obnovuje se každých 20 minut.
let pocasiCasovac = null;
async function nastavPocasi(zap) {
  clearInterval(pocasiCasovac);
  if (!zap || !map) return;
  const obnov = async () => {
    try {
      const mesta = await nactiPodnebi(data);
      const ted = await pocasiTed(mesta.map((m) => m.b));
      zapisCerstvost('pocasi', 'Open-Meteo', ted.cas);
      for (const [typ, emoji] of Object.entries(IKONY_POCASI)) {
        if (map.hasImage(`pocasi-${typ}`)) continue;
        map.addImage(`pocasi-${typ}`, ikona((g, sz) => {
          g.beginPath();
          g.arc(sz / 2, sz / 2, sz / 2 - 2, 0, Math.PI * 2);
          g.fillStyle = 'rgba(12,19,32,0.8)';
          g.fill();
          g.font = `${sz * 0.56}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(emoji, sz / 2, sz / 2 + sz * 0.04);
        }, 64), { pixelRatio: 2 });
      }
      map.getSource('pocasi')?.setData({
        type: 'FeatureCollection',
        features: mesta.map((m, i) => {
          const c = ted[i];
          if (!c) return null;
          const [, popis, typ] = popisPocasi(c.weather_code, !!c.is_day);
          return { type: 'Feature', properties: { n: m.n, s: m.s, t: Math.round(c.temperature_2m), typ, popis, cz: m.s === 'CZE' ? 1 : 0 }, geometry: { type: 'Point', coordinates: m.b } };
        }).filter(Boolean),
      });
    } catch (e) {
      console.warn('počasí', e);
      sluzbaNejde('počasí (Open-Meteo)');
    }
  };
  await obnov();
  if (stav.vrstvy.pocasi) pocasiCasovac = setInterval(obnov, 20 * 60_000);
}

// Znaky krajů (H004): soubory na Wikimedia Commons podle Wikidat (P94), náhled 120 px přes Special:FilePath.
const ZNAKY_KRAJU = {
  'CZ-10': 'Coat of arms of Prague.svg', 'CZ-20': 'CZE Kraj Środkowoczeski COA.svg', 'CZ-31': 'South Bohemian Region CoA CZ.svg',
  'CZ-32': 'Plzen Region CoA CZ.svg', 'CZ-41': 'Karlovy Vary Region CoA CZ.svg', 'CZ-42': 'Usti nad Labem Region CoA CZ.svg',
  'CZ-51': 'Liberec Region CoA CZ.svg', 'CZ-52': 'Hradec Kralove Region CoA CZ.svg', 'CZ-53': 'Pardubice Region CoA CZ.svg',
  'CZ-63': 'Vysocina Region CoA CZ.svg', 'CZ-64': 'South Moravian Region CoA CZ.svg', 'CZ-71': 'Olomouc Region CoA CZ.svg',
  'CZ-72': 'Zlin Region CoA CZ.svg', 'CZ-80': 'Moravian-Silesian Region CoA CZ.svg',
};
const znakKraje = (id, nazev) => (ZNAKY_KRAJU[id] ? h('img', {
  class: 'kraj-znak', src: `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(ZNAKY_KRAJU[id])}?width=120`,
  alt: `Znak: ${nazev}`, title: 'Znak kraje (Wikimedia Commons)', loading: 'lazy', decoding: 'async', onerror: (e) => e.currentTarget.remove(),
}) : null);

function ukazKraj(id) {
  nactiCesko().then((cz) => {
    const f = cz.kraje.features.find((k) => k.properties.id === id);
    if (!f) return;
    const p = f.properties;
    vyberStat(null);
    vyberKraj(id);
    pas?.kraj(id);
    const fakta = [];
    fakta.push(fakt('Krajské město', id === 'CZ-10' ? 'Praha je samostatný kraj' : p.mesto));
    if (p.obyvatel) fakta.push(fakt('Obyvatel', popisLidi(p.obyvatel), p.rok ? h('small', {}, ` (${p.rok})`) : null));
    if (p.rozloha) fakta.push(fakt('Rozloha', `${cislo.format(p.rozloha)} km²`));
    // Historická země (K155): Čechy, Morava, nebo Slezsko – kde krajem vede hranice zemí, krátká poznámka.
    const zk = ZEME_KRAJE[id];
    if (zk) fakta.push(faktSiroky('Historická země', ...zk[1].flatMap((z, i) => [i ? ' a ' : null, tlacitkoZeme(z)]).filter(Boolean), zk[2] ? h('small', {}, ` – ${zk[2]}`) : null));
    otevriInfo(
      hlavicka('Kraj', p.name, `${p.name}. Krajské město ${p.mesto}.`, znakKraje(id, p.name)),
      h('dl', { class: 'fakta' }, fakta),
      okresyKraje(id, p.name),
      obsahKrajeBlok(id, cz),
      hradyKraje(id, bboxGeometrie(f.geometry)),
      wikiBlok(p.wiki, { obrazek: false }),
      h('div', { class: 'info-tlacitka' },
        tlacitkoPriblizit(() => priletNaRamecek(bboxGeometrie(f.geometry), 9)),
        tlacitkoSdilet({ kraj: id }, p.name),
        // Slepá mapa kraje k tisku (J056): obrys s tečkou krajského města.
        h('button', { type: 'button', class: 'tlacitko-sekundarni karta-slepa-kraj', onclick: () => Promise.all([import('./tisk-kraje.js?v=fd36928f'), data('cesko_mesta.json').catch(() => null)]).then(([m, me]) => {
          const c = me?.features.find((x) => x.properties.kraj === id && ['kraj', 'hl'].includes(x.properties.typ));
          window.globus.posledniTiskSlepehoKraje = m.tiskniHtml(m.htmlSlepeMapyKraje(p.name, f.geometry, c ? { nazev: c.properties.name, bod: c.geometry.coordinates } : null));
        }) }, '🖨️ Slepá mapa kraje')));
  });
}

// Rádia světa (assets/radia.js): karta místa se seznamem stanic; přehrávač je dole a hraje dál.
const radia = map ? new Radia({
  data,
  info: () => stav.info,
  zobrazStav,
  ukazMisto: (m, { prelet = false, bezKarty = false } = {}) => ukazRadia(m, { prelet, bezKarty }),
  onMisto: (m) => { if (map.getLayer('radia-hraje')) map.setFilter('radia-hraje', ['==', ['get', 'i'], m ?? -1]); },
}) : null;
window.globus.radia = radia;
async function ukazRadia(m, { prelet = false, bezKarty = false } = {}) {
  if (!radia) return;
  const vyber = ++poradiVyberuKarty;
  try {
    await radia.nacti();
  } catch {
    zobrazStav('Seznam rádií se nepodařilo načíst – zkontroluj připojení k internetu.', 5000);
    return;
  }
  if (vyber !== poradiVyberuKarty) return;
  if (!stav.vrstvy.radia) nastavVrstvu('radia', true);
  if (!bezKarty) otevriInfo(...radia.karta(m, { hlavicka }));
  if (prelet) priletNaBod(radia.misto(m).bod, 5);
}

// Zvířata tady (K014): zvířata z vrstvy Zvířata světa, jejichž místo výskytu leží v tomhle státě. Blok se ukáže, jen
// když tu nějaké je; klepnutí otevře kartu zvířete a glóbus k němu přiletí.
async function mistniZvirata(id) {
  const [z, g] = await Promise.all([data('zvirata.json'), data('staty_hruby.json')]);
  const geo = g.features.find((f) => f.properties.id === id)?.geometry;
  const polygony = geo?.type === 'Polygon' ? [geo.coordinates] : geo?.type === 'MultiPolygon' ? geo.coordinates : [];
  const videno = new Set();
  return z.features.filter((f) => !videno.has(f.properties.name) && bodVPolygonech(polygony, f.geometry.coordinates) && videno.add(f.properties.name));
}
function zvirataStatu(zvirata) {
  const nadpis = h('p', {}, '🐾 Zvířata tady:');
  const stitky = h('div', { class: 'stitky' });
  const blok = h('div', { class: 'sousede karta-zvirata', hidden: true }, nadpis, stitky);
  zvirata.then((tady) => {
    if (!tady.length) return;
    nadpis.textContent = `🐾 Zvířata tady (${tady.length}):`;
    stitky.append(...tady.map((f) => h('button', {
      type: 'button', class: 'stitek', onclick: () => { ukazZvire(f.properties, f.geometry.coordinates); priletNaBod(f.geometry.coordinates, 5); },
    }, `${f.properties.ikona} ${f.properties.name}`)));
    blok.hidden = false;
  }).catch(() => {});
  return blok;
}
// Rostliny tady (K015): rostliny z vrstvy Rostliny světa, které ve státě rostou (u Česka i Vzácné rostliny Česka);
// klepnutím karta rostliny na glóbu.
function rostlinyStatu(id) {
  const nadpis = h('p', {}, '🌿 Rostliny tady:');
  const stitky = h('div', { class: 'stitky' });
  const blok = h('div', { class: 'sousede karta-rostliny', hidden: true }, nadpis, stitky);
  Promise.all([import('./sady2.js?v=fd36928f'), data('staty_hruby.json')]).then(([{ SADY2 }, g]) => {
    const geo = g.features.find((f) => f.properties.id === id)?.geometry;
    const polygony = geo?.type === 'Polygon' ? [geo.coordinates] : geo?.type === 'MultiPolygon' ? geo.coordinates : [];
    const tady = [
      ...(SADY2.rostliny?.body || []).map((b, i) => ['rostliny', b, i]).filter(([, b]) => bodVPolygonech(polygony, b[1])),
      ...(id === 'CZE' ? (SADY2.rostlinyCesko?.body || []).map((b, i) => ['rostlinyCesko', b, i]) : []),
    ];
    if (!tady.length) return;
    nadpis.textContent = `🌿 Rostliny tady (${tady.length}):`;
    stitky.append(...tady.map(([sada, b, i]) => h('button', { type: 'button', class: 'stitek', onclick: () => ukazBodVrstvy(sada, i) }, `${b[2]} ${b[0]}`)));
    blok.hidden = false;
  }).catch(() => {});
  return blok;
}
function unescoStatu(id) {
  const seznam = h('div', { class: 'stitky' }, h('p', { class: 'poznamka' }, 'Načítám…'));
  return h('details', {
    class: 'sousede karta-unesco',
    ontoggle: (e) => {
      const el = e.currentTarget;
      if (!el.open || el.dataset.nacteno) return;
      el.dataset.nacteno = '1';
      data('unesco.json').then((d) => {
        const mista = d.features.filter((f) => f.properties.stat === id).sort((a, b) => abeceda(a.properties.name, b.properties.name));
        el.querySelector('summary').textContent = `🏛️ Památky UNESCO (${mista.length})`;
        seznam.replaceChildren(...(mista.length ? mista.map((f) => h('button', {
          type: 'button', class: 'stitek', onclick: () => { ukazUnesco(f.properties, f.geometry.coordinates); priletNaBod(f.geometry.coordinates, 7); },
        }, f.properties.name)) : [h('p', { class: 'poznamka' }, 'Tady zatím žádná památka na seznamu UNESCO není.')]));
      }).catch(() => seznam.replaceChildren(h('p', { class: 'poznamka' }, 'Seznam se nepodařilo načíst – zkontroluj připojení k internetu.')));
    },
  }, h('summary', {}, '🏛️ Památky UNESCO'), seznam);
}

function ukazUnesco(p, lngLat) {
  const st = p.stat && stav.info[p.stat];
  const foto = p.foto && !skryto('fotky') && !skryto('wikipedie') ? `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(p.foto)}?width=500` : null;
  const odkazUnesco = h('p', {}, h('a', { href: `https://whc.unesco.org/en/list/${encodeURIComponent(String(p.id).replace(/\D+$/, ''))}`, target: '_blank', rel: 'noopener', class: 'odkaz' }, 'Stránka památky na webu UNESCO (anglicky) ↗'));
  otevriInfo(
    hlavicka('Památka UNESCO', p.name, `Památka UNESCO. ${p.name}`),
    foto ? h('img', { class: 'info-foto', src: foto, alt: '', loading: 'lazy', onerror: (e) => e.target.remove() }) : null,
    foto ? popisekFotky(p.foto) : null,
    st ? h('dl', { class: 'fakta' }, fakt('Stát', h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: () => ukazStat(p.stat, { prelet: true }) }, st.name))) : null,
    p.wiki ? wikiBlok(p.wiki, { obrazek: false, nahradni: odkazUnesco }) : odkazUnesco,
    h('p', { class: 'poznamka' }, 'Světové dědictví UNESCO jsou místa tak výjimečná, že je chrání celý svět.'),
    // Česká památka (H030): výprava po všech českých památkách UNESCO.
    p.stat === 'CZE' ? h('div', { class: 'info-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-sekundarni unesco-vyprava', onclick: () => AKCE.vypravaUnesco() },
      '🧭 Výprava po českých památkách UNESCO')) : null,
    lngLat ? denik?.tlacitka(p.name, lngLat) : null,
    lngLat ? tlacitkoPriblizit(() => priletNaBod(lngLat, 12), 'Přiblížit') : null);
}

// Jak se pozdraví v úředním jazyce státu (s poslechem, když má zařízení hlas pro ten jazyk).
function pozdravBlok(s) {
  const p = pozdravStatu(s);
  if (!p) return null;
  const poslech = (text, popis) => (umiJazyk(p.jazyk) ? h('button', {
    type: 'button', class: 'tlacitko-hlas viditelne', title: popis, 'aria-label': popis, onclick: () => mluvJazykem(text, p.jazyk),
  }, '🔊') : null);
  return h('div', { class: 'pozdrav-blok' },
    h('p', { class: 'pozdrav' }, '👋 ', h('strong', {}, `Pozdrav ${p.jak}: `), h('span', { class: 'pozdrav-text', lang: p.jazyk }, p.text),
      p.prepis ? h('small', {}, ` (čti ${p.prepis})`) : null, poslech(p.text, 'Poslechnout pozdrav')),
    // „Děkuji“ v místním jazyce – nejužitečnější slovo na cestách.
    p.dekuji ? h('p', { class: 'pozdrav pozdrav-dekuji' }, '🙏 ', h('strong', {}, 'Děkuji: '), h('span', { class: 'pozdrav-text', lang: p.jazyk }, p.dekuji.text),
      p.dekuji.prepis ? h('small', {}, ` (čti ${p.dekuji.prepis})`) : null, poslech(p.dekuji.text, 'Poslechnout „děkuji“')) : null);
}

// Anglický název státu (do angličtiny ve škole) – přečte ho anglický hlas zařízení.
function anglickyBlok(id, s) {
  const en = anglicky(id, s);
  if (!en) return null;
  // Opakuj po mně (C061): dítě řekne anglický název do mikrofonu a glóbus pozná, jestli to sedí (jen kde prohlížeč
  // umí rozpoznávat řeč). Porovnává se jako u odpovědí hlasem – drobná odchylka výslovnosti nevadí.
  const Rozpoznani = window.SpeechRecognition || window.webkitSpeechRecognition;
  const vysledek = h('span', { class: 'opakuj-vysledek', 'aria-live': 'polite' });
  const opakuj = Rozpoznani ? h('button', {
    type: 'button', class: 'tlacitko-sekundarni opakuj-po-mne', title: 'Řekni název anglicky – poznám, jestli to sedí', onclick: (e) => {
      const tl = e.currentTarget;
      const r = new Rozpoznani();
      r.lang = 'en-GB';
      r.maxAlternatives = 5;
      tl.textContent = '🗣️ Poslouchám…';
      r.onresult = (ev) => {
        const prepisy = Array.from(ev.results[ev.results.length - 1] || [], (x) => x.transcript);
        import('./rozpoznani.js?v=fd36928f').then(({ najdiMoznost }) => {
          const sedi = najdiMoznost(prepisy, [en]) != null;
          vysledek.textContent = sedi ? ` ✅ Výborně! Řekl/a jsi ${en}.` : ` 🙂 Slyšel jsem „${prepisy[0] || '…'}“ – zkus to ještě jednou: ${en}.`;
          if (sedi) zvuk('ok');
        }).catch(() => {});
      };
      r.onend = () => { tl.textContent = '🗣️ Řekni to anglicky'; };
      r.onerror = r.onend;
      try { ztlum(); r.start(); } catch { r.onend(); }
    },
  }, '🗣️ Řekni to anglicky') : null;
  return h('p', { class: 'pozdrav' }, '🔤 ', h('strong', {}, 'Anglicky: '), h('span', { class: 'pozdrav-text', lang: 'en' }, en),
    umiJazyk('en') ? h('button', {
      type: 'button', class: 'tlacitko-hlas viditelne', title: 'Poslechnout anglicky', 'aria-label': 'Poslechnout anglicky', onclick: () => mluvJazykem(en, 'en-GB'),
    }, '🔊') : null, opakuj ? ' ' : null, opakuj, vysledek);
}

// Hlas zvířete z Wikimedia Commons (MP3 pro všechna zařízení + původní soubor).
function zvukBlok(wiki, nazev = '') {
  const el = h('div', { class: 'zvuk-zvirete', 'data-titulek': `🔊 Zvuk zvířete${nazev ? `: ${nazev.toLowerCase()}` : ''}` });
  data('zvuky.json').then((z) => {
    const v = wiki && z[wiki];
    if (!v) return;
    el.replaceChildren(h('p', {}, h('strong', {}, '🔊 Jak zní')),
      prehravac(h('source', { src: v.mp3, type: 'audio/mpeg' }), h('source', { src: v.puvodni })),
      h('a', { href: v.stranka, target: '_blank', rel: 'noopener', class: 'odkaz maly' }, 'Nahrávka z Wikimedia Commons ↗'));
  }).catch(() => {});
  return el;
}

const velkym = (t) => (t ? t[0].toUpperCase() + t.slice(1) : t);
// Pověsti a zajímavosti hradů (H029) – podle jména v datech hradů.
const POVESTI_HRADU = {
  Zvíkov: 'Pověst říká, že na hradě žije Zvíkovský rarášek – malý skřítek, který dělá schválnosti: přesouvá věci a zhasíná světla.',
  Rožmberk: 'Na hradě se prý zjevuje Bílá paní – Perchta z Rožmberka. V bílých rukavicích ohlašuje dobré zprávy, v černých neštěstí.',
  'Jindřichův Hradec': 'I tady se prý zjevuje Bílá paní, Perchta z Rožmberka. Na zámku je krásný Rondel – kulatý hudební pavilon.',
  Trosky: 'Hrad má dvě věže na čedičových skalách: vyšší se jmenuje Panna a nižší Baba. Je vidět z dálky – je to symbol Českého ráje.',
  Loket: 'Na hradě je uložený Loketský purkrabí – velký kus železného meteoritu. Podle pověsti je to zakletý zlý purkrabí.',
  Pernštejn: 'Pověst: uhlíř Věňava chytil divokého zubra a s kruhem v nose ho přivedl až ke králi. Hlava zubra s kruhem je proto ve znaku Pernštejnů.',
  Houska: 'Podle pověsti postavili hrad nad hlubokou dírou – „branou do pekel“, aby z ní nic nevylezlo. Hrad totiž nemá vodu ani nestojí u žádné cesty.',
  Karlštejn: 'Karel IV. tu schovával korunovační klenoty a vzácné památky. Podle známé hry Noc na Karlštejně sem nesměly ženy.',
  Bouzov: 'Bouzov vypadá jako z pohádky – a pohádky se tu opravdu natáčely, třeba O princezně Jasněnce a létajícím ševci.',
  'hrad Bítov': 'Poslední majitel hradu měl moc rád psy a choval jich tu přes sto. Dodnes tu je velká sbírka vycpaných psů.',
  'Zámek Hluboká nad Vltavou': 'Bílý zámek Hluboká byl přestavěn podle anglického královského hradu Windsor. Patřil Schwarzenbergům.',
  'vodní hrad Švihov': 'Švihov je vodní hrad – když hrozil útok, dala se kolem něj napustit voda a hrad stál uprostřed jezera.',
  Helfštýn: 'Každý rok se tu koná Hefaiston – setkání kovářů z celého světa. Na hradě uvidíš jejich kované sochy.',
  Bezděz: 'Na Bezdězu věznil Ota Braniborský malého krále Václava II. s jeho maminkou Kunhutou.',
  Křivoklát: 'Křivoklát patří k nejstarším hradům v Česku – jezdili sem čeští králové na lov do hlubokých lesů.',
  Točník: 'Točník postavil král Václav IV. hned vedle staršího hradu Žebrák – dva hrady stojí na kopcích kousek od sebe.',
  Buchlov: 'Pověst o lípě nevinnosti: nevinně odsouzený mladík zasadil lípu korunou do země. Lípa vyrostla – a dokázala, že byl nevinný.',
  Hukvaldy: 'Pod hradem se narodil skladatel Leoš Janáček. V oboře pod zříceninou stojí socha lišky Bystroušky z jeho opery.',
  Kost: 'Hrad Kost stojí na skále a je prý pevný jako kost – odtud jeho jméno.',
};
function ukazHrad(p, lngLat) {
  pas?.objev('hrad', p.hid);
  const foto = p.foto ? `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(p.foto)}?width=640` : null;
  otevriInfo(
    hlavicka(velkym(p.typ), velkym(p.n), `${p.n}, ${p.krajNazev}`),
    foto ? h('img', { class: 'info-foto', src: foto, alt: '', loading: 'lazy', onerror: (e) => e.target.remove() }) : null,
    // Autor a licence fotky (G087) – načtou se z Commons, odkaz vede na stránku souboru.
    foto ? popisekFotky(p.foto) : null,
    h('dl', { class: 'fakta' }, fakt('Druh', p.typ), fakt('Kraj', p.krajNazev)),
    POVESTI_HRADU[p.n] ? h('p', { class: 'popis-mista hrad-povest' }, `📜 ${POVESTI_HRADU[p.n]}`) : null,
    p.wiki ? wikiBlok(p.wiki, { obrazek: false }) : null,
    lngLat ? denik.tlacitka(velkym(p.n), lngLat) : null,
    lngLat ? tlacitkoPriblizit(() => priletNaBod(lngLat, 14), 'Přiblížit') : null);
}
// Výběr kraje pod přepínačem „Hrady a zámky“.
function ukazFiltrHradu(zap) {
  document.getElementById('filtr-hradu')?.remove();
  if (map?.getLayer('hrady-ikony')) map.setFilter('hrady-ikony', null);
  if (!zap) return;
  const label = document.getElementById('vrstva-hrady')?.closest('label');
  if (!label) return;
  const pocet = h('small', { class: 'poznamka' });
  const vyber = h('select', {
    class: 'tema-vyber', 'aria-label': 'Hrady a zámky v kraji', onchange: async (e) => {
      const kraj = e.target.value;
      map.setFilter('hrady-ikony', kraj ? ['==', ['get', 'kraj'], kraj] : null);
      const [d] = await nactiVrstvu('hrady');
      pocet.textContent = `${d.features.filter((f) => !kraj || f.properties.kraj === kraj).length} míst`;
      if (kraj) {
        const cz = await nactiCesko();
        const f = cz.kraje.features.find((k) => k.properties.id === kraj);
        if (f) priletNaRamecek(bboxGeometrie(f.geometry), 9);
      } else priletNaRamecek([12.09, 48.55, 18.86, 51.06], 7);
    },
  }, h('option', { value: '' }, 'Celé Česko'));
  (label.closest('.list-par') || label).after(h('div', { id: 'filtr-hradu', class: 'legenda legenda-tema' }, vyber, pocet));
  nactiCesko().then((cz) => {
    for (const f of [...cz.kraje.features].sort((a, b) => abeceda(a.properties.name, b.properties.name))) vyber.append(h('option', { value: f.properties.id }, f.properties.name));
  }).catch(() => {});
  nactiVrstvu('hrady').then(([d]) => { pocet.textContent = `${d.features.length} míst`; }).catch(() => {});
}

// Jak velké je zvíře proti dítěti (G046) – data v assets/velikosti-zvirat.js, načtou se až s kartou.
// Zvířata Česka (K147): totéž v kartě z vrstvy Zvířata Česka (slova ze slovníčku tam už jsou z popisu).
function velikostZvireteCeska(nazev, ikona) {
  const el = h('div', { class: 'zvire-velikost-misto' });
  import('./velikosti-zvirat.js?v=fd36928f').then((m) => { const r = m.radekVelikosti(nazev, ikona); if (r) el.replaceChildren(r); }).catch(() => {});
  return el;
}
function velikostZvirete(p) {
  const el = h('div', { class: 'zvire-velikost-misto' });
  import('./velikosti-zvirat.js?v=fd36928f').then((m) => { const r = m.radekVelikosti(p.name, p.ikona); if (r) el.replaceChildren(r, pojmyBlok(m.pojmyZvirete(p.name))); }).catch(() => {});
  return el;
}
function ukazZvire(p, lngLat) {
  try {
    const v = JSON.parse(localStorage.getItem('globus-zvirata-videl') || '[]');
    if (!v.includes(p.name)) {
      localStorage.setItem('globus-zvirata-videl', JSON.stringify([...v, p.name]));
      pas?.zkontroluj(); // odznak Znalec zvířat
      zapisObjevDne('zvirata', p.name); // týdenní přehled a cíle rodičů (K221, K231)
    }
  } catch { /* soukromé okno */ }
  otevriInfo(
    hlavicka('Zvíře', `${p.ikona} ${p.name}`, `${p.name}. ${p.zije}.`),
    h('dl', { class: 'fakta' }, faktSiroky('Kde žije', p.zije),
      PROSTREDI_ZVIRAT[p.biom] ? fakt('Prostředí', h('span', { class: 'zvire-prostredi' },
        h('span', { class: 'krajina-barva', style: `background:${PROSTREDI_ZVIRAT[p.biom][0]}` }), ` ${PROSTREDI_ZVIRAT[p.biom][1]}`)) : null),
    velikostZvirete(p),
    zvukBlok(p.wiki, p.name),
    wikiBlok(p.wiki),
    lngLat ? tlacitkoPriblizit(() => priletNaBod(lngLat, 5), 'Ukázat, kde žije') : null);
}

// ---------------------------------------------------------------- jídla a svátky světa
let jidlaMapa = null;
function jidla() {
  jidlaMapa ||= data('jidla.json').then((d) => new Map(d.features.map((f) => [f.properties.id, f.properties]))).catch((e) => {
    jidlaMapa = null;
    throw e;
  });
  return jidlaMapa;
}
// Řádek do karty státu – data se načtou jen jednou (a hned po startu na pozadí), řádek u státu bez jídla zmizí.
function jidloFakt(id) {
  const dd = h('span', {}, '…');
  const radek = faktSiroky('Typické jídlo', dd);
  jidla().then((m) => {
    const j = m.get(id);
    if (!j) { radek.remove(); return; }
    dd.replaceChildren(`${j.ikona} `, h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: () => ukazJidlo(j) }, j.n), h('small', {}, ` – ${j.popis}`));
  }).catch(() => radek.remove());
  return radek;
}
function ukazJidlo(p) {
  pas?.objev('jidlo', p.id);
  const st = stav.info[p.id];
  // Z mapy přijde seznam jako text JSON (vlastnosti prvků vrstvy), z dat jako pole.
  const jinde = (typeof p.jinde === 'string' ? JSON.parse(p.jinde) : p.jinde || []).filter((id) => stav.info[id]);
  otevriInfo(
    hlavicka('Typické jídlo', `${p.ikona} ${p.n}`, `${p.n}. ${velkym(p.popis)}.`),
    h('p', { class: 'kultura-popis' }, `${velkym(p.popis)}.`),
    st ? h('dl', { class: 'fakta' }, fakt('Odkud je', h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: () => ukazStat(p.id, { prelet: true }) }, st.name)),
      jinde.length ? faktSiroky('Jí se i jinde', jinde.map((id) => stav.info[id].name).join(', ')) : null) : null,
    wikiBlok(p.wiki),
    st ? tlacitkoPriblizit(() => priletNaStat(p.id), 'Ukázat na glóbu') : null);
}
function ukazSvatek(x) {
  pas?.objev('svatek', x.s.id);
  const jmeno = jmenoSvatku(x);
  const staty = (x.s.staty || []).filter((id) => stav.info[id]);
  otevriInfo(
    hlavicka('Svátek', `${x.s.ikona} ${jmeno}`, `${jmeno}. ${x.s.co}`),
    h('dl', { class: 'fakta' },
      fakt('Kdy', x.za === 0 || x.probiha ? kdyText(x) : datumText(x), x.za > 0 ? h('small', {}, ` (${kdyText(x)})`) : null),
      fakt('Kde se slaví', x.s.kde)),
    h('p', { class: 'kultura-popis' }, x.s.co),
    staty.length ? h('div', { class: 'sousede' }, h('p', {}, 'Ukázat na glóbu:'),
      h('div', { class: 'stitky' }, ...staty.map((id) => h('button', { type: 'button', class: 'stitek', onclick: () => ukazStat(id, { prelet: true }) }, stav.info[id].name))))
      : null,
    x.s.wiki ? wikiBlok(x.s.wiki) : null,
    h('div', { class: 'info-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: ukazKalendarSvatku }, '📅 Kalendář svátků')));
}
function ukazKalendarSvatku() {
  otevriInfo(
    hlavicka('Svátky ve světě', '📅 Kalendář svátků', 'Kalendář svátků'),
    h('p', { class: 'poznamka' }, 'Co se kde slaví v příštích dvanácti měsících. Klepni na svátek a dozvíš se víc.'),
    kalendarSvatku({ onSvatek: (x) => ukazSvatek(x) }));
}
// „Dnes se slaví…“ – jednou za den (pamatuje si prohlížeč, ať to neotravuje při každém načtení).
function svatekKOznameni() {
  const dnes = dnesniSvatky();
  if (!dnes.length) return null;
  const d = new Date();
  const den = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  try {
    if (localStorage.getItem('globus-svatek') === den) return null;
    localStorage.setItem('globus-svatek', den);
  } catch { /* soukromé okno */ }
  return `🎉 Dnes se slaví: ${dnes.slice(0, 2).map((x) => `${x.s.ikona} ${jmenoSvatku(x)}`).join(', ')}.`;
}

const relativni = new Intl.RelativeTimeFormat('cs', { numeric: 'auto' });
// Síla zemětřesení po dětsku: co lidé cítí a co se děje (G043).
function silaZemetreseni(mag) {
  if (mag < 3) return 'Skoro nikdo ho necítí – zaznamenají ho jen přístroje.';
  if (mag < 4) return 'Cítí ho jen někteří lidé v domech, třeba jako projíždějící náklaďák.';
  if (mag < 5) return 'Cinkají sklenice, houpou se lustry a lidé se budí.';
  if (mag < 6) return 'Padají věci z polic a praskají omítky.';
  if (mag < 7) return 'Silné – můžou se poškodit domy, hlavně ty slabší.';
  if (mag < 8) return 'Velké zemětřesení – škody na velkém území.';
  return 'Obrovské zemětřesení – katastrofa, často i s vlnou tsunami.';
}
function ukazZemetreseni(p, lngLat) {
  const hodinZpet = (Date.now() - p.cas) / 3600e3;
  const kdy = hodinZpet < 1 ? relativni.format(-Math.max(1, Math.round(hodinZpet * 60)), 'minute')
    : hodinZpet < 48 ? relativni.format(-Math.round(hodinZpet), 'hour') : relativni.format(-Math.round(hodinZpet / 24), 'day');
  const datum = new Date(p.cas).toLocaleString('cs-CZ', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
  otevriInfo(
    hlavicka('Zemětřesení', `Síla ${cislo1.format(p.mag)}`, `Zemětřesení o síle ${cislo1.format(p.mag)}`),
    h('dl', { class: 'fakta' },
      fakt('Kdy', kdy, h('small', {}, ` (${datum})`)),
      fakt('Hloubka', `${cislo.format(Math.round(p.hloubka))} km`),
      faktSiroky('Co to znamená', silaZemetreseni(p.mag)),
      faktSiroky('Kde (anglicky)', p.misto || '—')),
    p.tsunami ? h('p', { class: 'varovani' }, '🌊 Bylo silné a v oceánu – u takových zemětřesení se hlídá, jestli nepřijde vlna tsunami.') : null,
    h('p', { class: 'poznamka' }, 'Síla (magnitudo) říká, kolik energie se uvolnilo. Od síly asi 4 lidé otřesy jasně cítí, od 7 bývají velké škody.'),
    h('p', {}, h('a', { href: p.url, target: '_blank', rel: 'noopener', class: 'odkaz' }, 'Podrobnosti na USGS (anglicky) ↗')),
    lngLat ? tlacitkoPriblizit(() => priletNaBod(lngLat, 6), 'Přiblížit') : null);
}

// ISS: karta se při otevření obnovuje s každou novou polohou.
function issNadCim(iss) {
  if (!map) return null;
  const bod = map.project([iss.lon, iss.lat]);
  const f = map.queryRenderedFeatures(bod, { layers: ['stat-vyber-plocha'] })[0];
  const id = f ? (f.id ?? f.properties.id) : null;
  return id && stav.info[id] ? stav.info[id].name : null;
}
function aktualizujIss(iss) {
  stav.iss = iss;
  if (stav.sledujIss) map.easeTo({ center: [iss.lon, iss.lat], offset: posunStredu(), duration: 1000 });
  if (stav.issKarta && !info.hidden) {
    const el = info.querySelector('[data-iss]');
    if (el) el.replaceChildren(...issFakta(iss));
  }
}
function issFakta(iss) {
  const nad = issNadCim(iss);
  return [
    fakt('Výška', `${cislo.format(Math.round(iss.vyska))} km`),
    fakt('Rychlost', `${cislo.format(Math.round(iss.rychlost / 100) * 100)} km/h`),
    faktSiroky('Právě letí nad', nad || 'mořem nebo místem, které není na mapě vidět'),
    faktSiroky('Na stanici je', iss.viditelnost === 'daylight' ? 'den ☀️' : 'noc 🌙'),
  ];
}
function ukazIss() {
  const iss = stav.iss;
  if (!iss) return;
  stav.issKarta = true;
  otevriInfo(
    hlavicka('Vesmírná stanice', 'ISS', 'Mezinárodní vesmírná stanice'),
    h('dl', { class: 'fakta', 'data-iss': '' }, ...issFakta(iss)),
    h('p', { class: 'poznamka' }, 'Stanice obletí Zemi asi za 92 minut – za den 16×. Bílá čárkovaná čára ukazuje, kudy letěla a poletí.'),
    h('button', {
      type: 'button', class: 'tlacitko-sekundarni',
      onclick: (e) => { stav.sledujIss = !stav.sledujIss; e.currentTarget.textContent = stav.sledujIss ? 'Přestat sledovat' : 'Sledovat ISS na mapě'; if (stav.sledujIss) map.easeTo({ center: [stav.iss.lon, stav.iss.lat], offset: posunStredu(), zoom: Math.min(map.getZoom(), 3.5), duration: 1200 }); },
    }, stav.sledujIss ? 'Přestat sledovat' : 'Sledovat ISS na mapě'),
    wikiBlok('Mezinárodní vesmírná stanice'));
}

// Hubble a čínská stanice na vrstvě ISS (I037): [nadtitul, název, text, článek české Wikipedie].
const DRUZICE_KARTY = {
  hubble: ['Vesmírný dalekohled', '🔭 Hubbleův dalekohled', 'Dalekohled velký jako autobus obíhá Zemi od roku 1990. Nad vzduchem vidí vesmír ostřeji '
    + 'než dalekohledy na zemi – vyfotil vzdálené galaxie, mlhoviny i planety.', 'Hubbleův vesmírný dalekohled'],
  tiangong: ['Vesmírná stanice', '🛰️ Tchien-kung', 'Čínská vesmírná stanice (anglicky Tiangong) – jméno znamená „Nebeský palác“. '
    + 'Dokončená je od roku 2022 a obvykle na ní žijí tři čínští kosmonauti.', 'Vesmírná stanice Tchien-kung'],
};
function ukazDruzici(p) {
  const k = DRUZICE_KARTY[p.druh];
  if (!k) return;
  const [nadtitul, nazev, text, wiki] = k;
  otevriInfo(hlavicka(nadtitul, nazev, `${nadtitul} ${nazev}`),
    p.vyska ? h('dl', { class: 'fakta' }, fakt('Výška', `${cislo.format(p.vyska)} km`)) : null,
    h('p', { class: 'popis-mista' }, vlna(text)),
    wikiBlok(wiki));
}

// Historické země (H083): Čechy, Morava a Slezsko – znak, rozloha, velká města a článek z Wikipedie.
const HISTORICKE_ZEME = {
  cechy: {
    n: 'Čechy', wiki: 'Čechy', znak: 'stříbrný dvouocasý lev se zlatou korunou v červeném poli',
    mesta: 'Praha, Plzeň, Liberec, České Budějovice, Hradec Králové, Ústí nad Labem, Pardubice',
    text: 'Čechy jsou největší ze tří historických zemí – zabírají asi dvě třetiny Česka. Leží na západě a uprostřed a skoro kolem dokola je obklopují hory: Krkonoše, Krušné hory, Šumava.',
  },
  morava: {
    n: 'Morava', wiki: 'Morava', znak: 'červeno-bíle šachovaná orlice se zlatou korunou v modrém poli',
    mesta: 'Brno, Olomouc, Zlín, Jihlava, Prostějov, Přerov',
    text: 'Morava leží na východě. Jméno má podle řeky Moravy, která jí teče od severu až na jih. Největší město je Brno.',
  },
  slezsko: {
    n: 'Slezsko', wiki: 'České Slezsko', znak: 'černá orlice se zlatou korunou ve zlatém poli',
    mesta: 'Opava, Havířov, Karviná, Třinec, Krnov, Jeseník',
    text: 'Slezsko je nejmenší – v Česku leží jen jeho kousek na severovýchodě, větší část Slezska je dnes v Polsku. Hlavním městem českého Slezska bývala Opava.',
  },
};
// Kraje a historické země (K132, K155): ke které zemi kraj patří; kde hranice zemí vede krajem, krátká poznámka.
const ZEME_KRAJE = {
  'CZ-10': ['Praha', ['cechy']],
  'CZ-20': ['Středočeský kraj', ['cechy']],
  'CZ-31': ['Jihočeský kraj', ['cechy', 'morava'], 'kousek na jihovýchodě (Dačicko a Slavonicko) patří k Moravě'],
  'CZ-32': ['Plzeňský kraj', ['cechy']],
  'CZ-41': ['Karlovarský kraj', ['cechy']],
  'CZ-42': ['Ústecký kraj', ['cechy']],
  'CZ-51': ['Liberecký kraj', ['cechy']],
  'CZ-52': ['Královéhradecký kraj', ['cechy']],
  'CZ-53': ['Pardubický kraj', ['cechy', 'morava'], 'okolí Moravské Třebové a Jevíčka patří k Moravě'],
  'CZ-63': ['Kraj Vysočina', ['cechy', 'morava'], 'krajem vede hranice Čech a Moravy – Havlíčkův Brod a Pelhřimov jsou v Čechách, Jihlava a Třebíč na Moravě'],
  'CZ-64': ['Jihomoravský kraj', ['morava']],
  'CZ-71': ['Olomoucký kraj', ['morava', 'slezsko'], 'Jesenicko na severu patří ke Slezsku'],
  'CZ-72': ['Zlínský kraj', ['morava']],
  'CZ-80': ['Moravskoslezský kraj', ['slezsko', 'morava'], 'hranice zemí vedla řekou Ostravicí – Slezská Ostrava a Frýdek jsou ve Slezsku, Moravská Ostrava a Místek na Moravě'],
};
// Ve které historické zemi leží bod (K144, K162) – podle obrysů zemí z vrstvy Historické země.
function zemeNaMiste(bod) {
  return data('cesko_zeme.json').then((d) => d.features.find((f) => f.geometry && f.geometry.type !== 'Point' && vGeometrii(f.geometry, bod))?.properties.id || null);
}
const tlacitkoZeme = (id) => h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: () => ukazZemi(id) }, HISTORICKE_ZEME[id]?.n || id);
// Obec podle jména, i když rejstřík hledání ještě není načtený (karta země, okresní město).
const ukazObecAzBude = (jmeno) => hledani.pripravit().then(() => ukazObecPodleJmena(jmeno)).catch(() => {});

function ukazZemi(id) {
  const z = HISTORICKE_ZEME[id];
  if (!z) return;
  const plocha = map.querySourceFeatures('zeme').find((x) => x.properties.id === id && x.properties.km2)?.properties;
  const celkem = 78871;
  const krok = plocha?.km2 > 10000 ? 1000 : 500; // hranice je po obcích – přesnější číslo by klamalo
  otevriInfo(hlavicka('Historická země', `🛡️ ${z.n}`, z.n),
    h('dl', { class: 'fakta' },
      plocha ? fakt('Rozloha', `asi ${(Math.round(plocha.km2 / krok) * krok).toLocaleString('cs-CZ')} km² (${Math.round((plocha.km2 / celkem) * 100)} % Česka)`) : null,
      faktSiroky('Znak', z.znak),
      faktSiroky('Velká města', ...z.mesta.split(', ').flatMap((m, i) => [i ? ', ' : null,
        h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: () => ukazObecAzBude(m) }, m)]).filter(Boolean)),
      // Kraje v zemi (K132): celé, nebo jen zčásti – klepnutím karta kraje.
      faktSiroky('Kraje', ...Object.entries(ZEME_KRAJE).filter(([, [, zeme]]) => zeme.includes(id)).flatMap(([kid, [n, zeme]], i) => [i ? ', ' : null,
        h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: () => ukazKraj(kid) }, n), zeme.length > 1 ? ' (část)' : null]).filter(Boolean))),
    h('p', { class: 'popis-mista' }, vlna(z.text)),
    h('p', { class: 'poznamka' }, 'Čechy, Morava a Slezsko jsou historické země – dřív měly vlastní sněm a zákony. Dnes se Česko dělí na kraje a jejich hranice se se zeměmi úplně nekryjí. Hranice na mapě je přibližná (podle obcí).'),
    wikiBlok(z.wiki),
    plocha && Number.isFinite(plocha.x) ? tlacitkoPriblizit(() => priletNaBod([plocha.x, plocha.y], 7.5), 'Přiblížit') : null);
}

// Okres z vrstvy Okresy (H005): stejná karta jako z hledání (kraj, obce, lidé, největší města, stará SPZ), jen bez
// přeletu. Praha do okresů nepatří – má malou kartu o značkách.
function ukazOkresNaMape(p) {
  const o = p.km2 ? p : (map.querySourceFeatures('okresy').find((x) => x.properties.id === p.id && x.properties.km2)?.properties || p);
  const praha = () => otevriInfo(hlavicka('Hlavní město', '🚗 Praha', 'Praha'),
    h('dl', { class: 'fakta' }, fakt('🚗 Stará SPZ', 'začínala písmenem A'), fakt('🚘 Dnešní SPZ', 'A – písmeno kraje (1A2 3456)')),
    h('p', { class: 'popis-mista' }, 'Praha je hlavní město a zároveň samostatný kraj – do žádného okresu nepatří.'),
    wikiBlok('Praha'));
  if (o.praha) return praha();
  ukazOkresPodleJmena(o.n, { prelet: false });
}
// Okres podle jména (K129, K131, K154): karta okresu z rejstříku hledání – z karty obce, kraje nebo z Kde jsem.
function ukazOkresPodleJmena(nazev, { prelet = true } = {}) {
  return hledani.pripravit().then((index) => {
    const e = index.find((x) => x.druh === 'okres' && x.name === `okres ${nazev}`);
    if (e) ukazOkres(e, { prelet });
  }).catch((err) => console.warn('okres', err));
}
function ukazKrajPodleJmena(nazev) {
  return nactiCesko().then((cz) => {
    const f = cz.kraje.features.find((k) => k.properties.name === nazev);
    if (f) ukazKraj(f.properties.id);
  }).catch(() => {});
}
// Okresní město (K129): u okresů velkých měst je to to město – a Praha-východ, Praha-západ, Brno-venkov a okresy
// kolem Plzně měly úřad ve městě, které do okresu nepatří.
const OKRESNI_MESTA = {
  'Praha-východ': 'Praha', 'Praha-západ': 'Praha', 'Brno-město': 'Brno', 'Brno-venkov': 'Brno',
  'Plzeň-město': 'Plzeň', 'Plzeň-jih': 'Plzeň', 'Plzeň-sever': 'Plzeň', 'Ostrava-město': 'Ostrava',
};
const OKRESNI_MESTO_MIMO = new Set(['Praha-východ', 'Praha-západ', 'Brno-venkov', 'Plzeň-jih', 'Plzeň-sever']);
// Okresy kraje (K154): seznam okresů z vrstvy Okresy – klepnutím karta okresu (okresní město, obce, stará SPZ).
function okresyKraje(id, jmeno) {
  if (id === 'CZ-10') return null;
  const blok = h('div', { class: 'sousede karta-okresy', hidden: true });
  data('cesko_okresy.json').then((d) => {
    const okresy = d.features.filter((f) => f.properties.kraj === jmeno && f.geometry?.type !== 'Point').map((f) => f.properties.n).sort(abeceda);
    if (!okresy.length) return;
    blok.append(h('p', {}, `🗺️ Okresy v kraji (${okresy.length}):`), h('div', { class: 'stitky' },
      ...okresy.map((n) => h('button', { type: 'button', class: 'stitek', onclick: () => ukazOkresPodleJmena(n) }, n))));
    blok.hidden = false;
  }).catch(() => {});
  return blok;
}

// Cyklostezka (H038): dálková trasa – odkud kam vede a cyklomapa Mapy.cz na místě, kam se klepnulo.
function ukazCyklotrasu(p, bod) {
  pas?.objev('cyklo', p.n);
  otevriInfo(hlavicka('Cyklostezka', `🚴 ${p.n}`, p.n),
    h('p', { class: 'popis-mista' }, vlna(p.popis)),
    h('dl', { class: 'fakta' }, fakt('Značení', p.ref),
      // Délka v Česku (K133, K284): spočítaná z čáry trasy (tools/build_cyklo.py) – a jak dlouho se to jede na kole.
      p.km ? fakt('Délka v Česku', `asi ${cislo.format(p.km)} km`) : null,
      p.km ? faktSiroky('🚴 Na kole', (() => {
        const hod = Math.round(p.km / 15);
        const dni = Math.ceil(p.km / 40);
        return `asi ${cislo.format(hod)} ${hod === 1 ? 'hodinu' : hod < 5 ? 'hodiny' : 'hodin'} šlapání (15 km za hodinu) – když ujedeš 40 km denně, pojedeš ${dni} ${dni === 1 ? 'den' : dni < 5 ? 'dny' : 'dní'}`;
      })()) : null),
    h('div', { class: 'info-tlacitka' }, Array.isArray(bod) ? h('a', {
      class: 'tlacitko-sekundarni odkaz-vylet', target: '_blank', rel: 'noopener',
      href: `https://mapy.cz/cyklo?x=${bod[0].toFixed(5)}&y=${bod[1].toFixed(5)}&z=12`,
    }, '🚴 Cyklomapa (Mapy.cz)') : null,
    // Kvíz Cyklostezky – kudy vede? (K062)
    h('button', { type: 'button', class: 'tlacitko-sekundarni karta-kviz-cyklo', onclick: () => AKCE.rychly_cyklostezky() }, '🧠 Kvíz: kudy vede?')),
    profilCyklotrasyBlok(p));
}
// Výškový profil cyklostezky (K160): části čáry trasy se seřadí za sebe, 80 bodů rovnoměrně po cestě, výšky z terénu –
// nejvyšší a nejnižší místo trasy. Výšky se stáhnou až po klepnutí.
function profilCyklotrasyBlok(p) {
  const obal = h('div', { class: 'profil-cyklo' });
  const tl = h('button', {
    type: 'button', class: 'tlacitko-sekundarni karta-profil-cyklo', onclick: () => {
      tl.disabled = true;
      data('cyklostezky.json').then((d) => {
        const g = d.features.find((x) => x.properties.n === p.n)?.geometry;
        const casti = g?.type === 'LineString' ? [g.coordinates] : g?.type === 'MultiLineString' ? g.coordinates : [];
        const body = bodyPoCeste(seradCasti(casti), 80);
        if (body.length < 2) {
          obal.replaceChildren(h('p', { class: 'poznamka' }, 'Profil téhle trasy spočítat neumím.'));
          return;
        }
        obal.replaceChildren(profilBlok(body[0], body.at(-1), Number(p.km) || 100, body));
      }).catch(() => obal.remove());
    },
  }, '⛰️ Výškový profil trasy');
  obal.append(tl);
  return obal;
}
// Části čáry za sebou: začne se koncem nejdál od středu trasy, pak vždy nejbližší další část (případně obrácená).
// Část, jejíž oba konce už leží na seřazené cestě (souběžná varianta, smyčka), se přeskočí – profil se pak nevrací zpátky.
function seradCasti(casti) {
  const zbyva = casti.filter((c) => c.length > 1).map((c) => [...c]);
  if (!zbyva.length) return [];
  const vse = zbyva.flat();
  const stred = [vse.reduce((s, b) => s + b[0], 0) / vse.length, vse.reduce((s, b) => s + b[1], 0) / vse.length];
  const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
  let start = 0;
  let otocit = false;
  let nej = -1;
  zbyva.forEach((c, i) => {
    if (d2(c[0], stred) > nej) { nej = d2(c[0], stred); start = i; otocit = false; }
    if (d2(c.at(-1), stred) > nej) { nej = d2(c.at(-1), stred); start = i; otocit = true; }
  });
  let cesta = otocit ? zbyva[start].reverse() : zbyva[start];
  zbyva.splice(start, 1);
  const naCeste = (b) => cesta.some((x) => vzdalenost(x, b) < 1.5);
  while (zbyva.length) {
    const konec = cesta.at(-1);
    let i = 0;
    let otoc = false;
    let d = Infinity;
    zbyva.forEach((c, j) => {
      if (d2(c[0], konec) < d) { d = d2(c[0], konec); i = j; otoc = false; }
      if (d2(c.at(-1), konec) < d) { d = d2(c.at(-1), konec); i = j; otoc = true; }
    });
    const c = zbyva.splice(i, 1)[0];
    if (naCeste(c[0]) && naCeste(c.at(-1))) continue;
    cesta = cesta.concat(otoc ? c.reverse() : c);
  }
  return cesta;
}
function bodyPoCeste(cesta, n) {
  if (cesta.length < 2) return [];
  const delky = [0];
  for (let i = 1; i < cesta.length; i++) delky.push(delky[i - 1] + vzdalenost(cesta[i - 1], cesta[i]));
  const celkem = delky.at(-1);
  if (!celkem) return [];
  const out = [];
  let j = 0;
  for (let k = 0; k < n; k++) {
    const t = (celkem * k) / (n - 1);
    while (j < delky.length - 2 && delky[j + 1] < t) j++;
    const u = Math.min(1, (t - delky[j]) / Math.max(1e-9, delky[j + 1] - delky[j]));
    out.push([cesta[j][0] + (cesta[j + 1][0] - cesta[j][0]) * u, cesta[j][1] + (cesta[j + 1][1] - cesta[j][1]) * u]);
  }
  return out;
}

// Nádraží (H040): karta s článkem z Wikipedie (když ho OpenStreetMap zná) a přiblížením.
function ukazNadrazi(p, bod) {
  otevriInfo(hlavicka('Nádraží', `🚉 ${p.n}`, p.n),
    h('p', { class: 'popis-mista' }, 'Velké nádraží na hlavní trati – zastavují tu rychlíky a vlaky jezdí do dalších měst i do ciziny. Tmavé čáry na mapě jsou hlavní železniční tratě.'),
    p.wiki ? wikiBlok(p.wiki) : null,
    Array.isArray(bod) ? tlacitkoPriblizit(() => priletNaBod(bod, 14), 'Přiblížit') : null);
}

function ukazRekord(p, lngLat) {
  otevriInfo(
    hlavicka(p.skupina === 'cesko' ? 'Rekord Česka' : 'Rekord Země', `${p.ikona} ${p.nazev}`, `${p.nazev}: ${p.misto}, ${p.hodnota}. ${p.popis}`),
    h('dl', { class: 'fakta' }, faktSiroky('Kde', p.misto), faktSiroky('Kolik', p.hodnota)),
    h('p', { class: 'srovnani' }, vlna(p.popis)),
    p.wiki ? wikiBlok(p.wiki) : null,
    VRSTVA_REKORDU[p.id] ? h('button', { type: 'button', class: 'tlacitko-sekundarni rekord-vrstva', onclick: () => {
      nastavVrstvu(VRSTVA_REKORDU[p.id][0], true);
      zobrazStav(`${VRSTVA_REKORDU[p.id][1]} – vrstva je zapnutá.`, 4000);
    } }, `${VRSTVA_REKORDU[p.id][1]} – zapnout vrstvu`) : null,
    lngLat ? tlacitkoPriblizit(() => priletNaBod(lngLat, p.skupina === 'cesko' ? 10 : 6), 'Přiblížit') : null);
}
// Rekordy Česka (K152): z karty rekordu jde zapnout vrstvu, která k němu patří.
const VRSTVA_REKORDU = {
  snezka: ['vyska', '🗻 Výšková mapa'], hrensko: ['vyska', '🗻 Výšková mapa'], kvilda: ['vyska', '🗻 Výšková mapa'], 'bozi-dar': ['vyska', '🗻 Výšková mapa'],
  vltava: ['reky', '🏞️ Řeky'], hranicka: ['vylety', '🔦 Jeskyně a rozhledny Česka'], rozmberk: ['prehradyCesko', '🏞️ Přehrady a rybníky Česka'],
  lipno: ['prehradyCesko', '🏞️ Přehrady a rybníky Česka'], pancavsky: ['vodopady', '💦 Vodopády'], cerne: ['jezera', '💧 Jezera a nádrže'],
  'prazsky-hrad': ['hrady', '🏰 Hrady a zámky'], 'vitr-cz': ['vitr', '🌬️ Vítr teď'],
};
// Pro test: karta rekordu podle id.
window.globus.ukazRekord = (id) => data('rekordy.json').then((d) => {
  const f = d.features.find((x) => x.properties.id === id);
  if (f) ukazRekord(f.properties, { lng: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] });
});

// Kdo tu žije a co tu roste (F079) – seznamy z assets/krajiny.js, načtené až s kartou krajiny.
function zivotKrajinyBlok(bid) {
  const el = h('div', { class: 'krajina-zivot' });
  import('./krajiny.js?v=fd36928f').then((m) => el.replaceChildren(...m.zivotKrajiny(bid))).catch(() => {});
  return el;
}
function ukazKrajinu(p, statId) {
  const st = statId && stav.info[statId];
  otevriInfo(
    h('header', { class: 'info-hlava' },
      h('span', { class: 'krajina-barva', style: `background:${p.barva}`, 'aria-hidden': 'true' }),
      h('div', {}, h('p', { class: 'nadtitul' }, 'Přírodní krajina'), h('h2', {}, p.nazev, tlacitkoHlas(h, `${p.nazev}. ${p.popis}`)))),
    h('p', { class: 'srovnani' }, vlna(p.popis)),
    p.bid ? zivotKrajinyBlok(p.bid) : null,
    st ? h('dl', { class: 'fakta' }, fakt('Tady je stát', h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: () => ukazStat(statId, { prelet: true }) }, st.name))) : null,
    p.wiki ? wikiBlok(p.wiki) : null,
    h('p', { class: 'poznamka' }, 'Data: Ecoregions 2017 © RESOLVE (CC BY 4.0), sloučené do školních přírodních krajin.'));
}

function ukazTeplotniPas(p) {
  const popis = {
    tropicky: 'Mezi obratníkem Raka a obratníkem Kozoroha. Slunce tu v poledne stojí vysoko nad hlavou a je tu teplo celý rok.',
    mirny: 'Mezi obratníkem a polárním kruhem. Střídají se tu čtyři roční období – jaro, léto, podzim a zima. Leží tu i Česko.',
    studeny: 'Za polárním kruhem. Zimy jsou dlouhé a mrazivé, v létě Slunce někdy vůbec nezapadne (polární den) a v zimě nevyjde (polární noc).',
  }[p.pas];
  otevriInfo(hlavicka('Teplotní pás', p.nazev, `${p.nazev}. ${popis}`), h('p', { class: 'srovnani' }, vlna(popis)), wikiBlok('Podnebný pás'));
}

function ukazClanek(p) {
  otevriInfo(
    hlavicka('Zajímavé místo · Wikipedie', p.nazev, p.nazev),
    p.popis ? h('p', { class: 'typ' }, p.popis) : null,
    wikiBlok(p.nazev));
}

function bboxGeometrie(g) {
  let w = 180, s = 90, e = -180, n = -90;
  const projdi = (c) => {
    if (typeof c[0] === 'number') {
      w = Math.min(w, c[0]); e = Math.max(e, c[0]); s = Math.min(s, c[1]); n = Math.max(n, c[1]);
    } else c.forEach(projdi);
  };
  projdi(g.coordinates);
  return [w, s, e, n];
}

// ---------------------------------------------------------------- klikání a najetí myší
const KLIKACI = [
  'denik-body', 'denik-popisky', 'zeleznice-nadrazi', 'zeleznice-nadrazi-popisky', 'okresy-popisky', 'okresy-mesta', 'okresy-mesta-popisky', 'zeme-popisky', 'cyklo-popisky', 'radia-body', 'iss', 'letadla', 'kamery', 'udalosti-ikony', 'vodopady-body', 'vodopady-popisky', 'olympiady-body', 'olympiady-popisky', 'osobnosti-body', 'osobnosti-popisky', 'stanice-body', 'stanice-popisky', 'zoo-body', 'zoo-popisky', 'cz-klepac-bod', 'cz-klepac-popisek', 'body-povesti', 'body-vynalezy', 'body-ohrozena', 'body-nastroje', 'body-vylety', 'body-sopky', 'body-stavby', 'body-mosty', 'body-parky', 'body-koruna', 'body-pouste', 'body-jezera', 'body-meteority', 'body-kosmodromy', 'body-observatore', 'body-jeskyne', 'body-kanony', 'body-ledovce', 'body-velkeOstrovy', 'body-moreOceany', 'body-prehradyCesko', 'body-zvirataCesko', 'body-slavneStavby', 'body-muzeaDeti', 'body-panovnici', 'body-zemedelstvi', 'body-dobroty', 'body-lazne', 'body-technika', 'body-vyroba', 'body-stromy', 'body-velkamesta', 'body-snidane', 'body-rostliny', 'body-rostlinyCesko', 'body-divyPrirody', 'body-gejziry', 'body-solnaJezera', 'body-majaky', 'body-orloje', 'body-trojmezi', 'body-lesy', 'body-letiste', 'body-rozhledny', 'proudy-cary', 'pocasi-ikony', 'hrady-ikony', 'zemetreseni', 'rekordy-ikony', 'zvirata-ikony', 'jidla-ikony', 'jidla-ikony-svet', 'unesco-ikony', 'biomy-popisky', 'pasy-popisky',
  'hlavni-vybrane', 'hlavni-popisky', 'hlavni-body', 'hlavni2-popisky', 'hlavni2-body', 'cz-mesta-popisky', 'cz-mesta-body', 'cz-mesta-popisky-male', 'cz-mesta-body-male',
  'mesta-popisky', 'mesta-body', 'male-staty', 'cz-vrcholy', 'vrcholy', 'vrcholy-male', 'zajimavosti',
  'cz-pohori-popisky-1', 'cz-pohori-popisky-2', 'cz-pohori-popisky-3', 'pohori-popisky', 'pohori-popisky-cz', 'cz-chranene-popisky', 'cz-niziny-popisky',
  'cz-vody-popisky', 'jezera-popisky', 'cz-reky-popisky', 'cz-reky-popisky-male', 'reky-popisky',
  'oceany-popisky', 'more-popisky', 'more-popisky-male', 'krajiny-popisky', 'ostrovy-popisky', 'svetadily-popisky', 'sit-popisky',
  'staty-popisky-1', 'staty-popisky-2', 'staty-popisky-3', 'staty-popisky-4', 'vlajky-ikony', 'cz-kraje-popisky',
  'sit-hlavni', 'desky-popisky', 'desky-cary', 'cyklo-cary', 'cz-reky-umori', 'cz-reky-1', 'cz-reky-2', 'cz-reky-3', 'reky-cary', 'cz-vody', 'cz-chranene-plochy', 'okresy-plochy', 'zeme-plochy', 'cz-kraje-plocha', 'biomy-plochy', 'stat-vyber-plocha',
  'pasy-plochy',
];
const viditelne = () => KLIKACI.filter((id) => map.getLayer(id) && map.getLayoutProperty(id, 'visibility') !== 'none');

function klikNaPrvek(f, e) {
  const p = f.properties;
  const l = f.layer.id;
  const bod = f.geometry.type === 'Point' ? f.geometry.coordinates : [e.lngLat.lng, e.lngLat.lat];
  if (l === 'iss') return p.druh === 'hubble' || p.druh === 'tiangong' ? ukazDruzici(p) : ukazIss();
  if ((l === 'sit-hlavni' || l === 'sit-popisky') && CARY_SITE[p.name]) return ukazCaruSite(p.name);
  if (l === 'desky-cary' || l === 'desky-popisky') return ukazDesky(p);
  if (l === 'vodopady-body' || l === 'vodopady-popisky') return ukazVodopad(p, bod);
  if (l === 'olympiady-body' || l === 'olympiady-popisky') return ukazOlympiadu(p, bod);
  if (l === 'osobnosti-body' || l === 'osobnosti-popisky') return ukazOsobnosti(p, bod);
  if (l === 'stanice-body' || l === 'stanice-popisky') return ukazStanici(p, bod);
  if (l === 'zoo-body' || l === 'zoo-popisky') return ukazZoo(p, bod);
  if (l === 'zeleznice-nadrazi' || l === 'zeleznice-nadrazi-popisky') return ukazNadrazi(p, bod);
  if (l === 'okresy-mesta' || l === 'okresy-mesta-popisky') return ukazObecAzBude(p.n);
  if (l === 'okresy-plochy' || l === 'okresy-popisky') return ukazOkresNaMape(p);
  if (l === 'zeme-plochy' || l === 'zeme-popisky') return ukazZemi(p.id);
  if (l === 'cyklo-cary' || l === 'cyklo-popisky') return ukazCyklotrasu(p, bod);
  if (l === 'cz-klepac-bod' || l === 'cz-klepac-popisek') return ukazKlepac();
  if (l.startsWith('body-')) return modulVrstvy(l.slice(5)).then((m) => m.karta(p.i));
  if (l === 'proudy-cary') {
    return modulVrstvy('proudy').then((m) => {
      const [nazev, druh, text] = m.popis(p.i);
      otevriInfo(hlavicka(druh === 'tepla' ? 'Teplý mořský proud' : 'Studený mořský proud', `${druh === 'tepla' ? '🔴' : '🔵'} ${nazev}`, nazev), h('p', { class: 'popis-mista' }, vlna(text)));
    });
  }
  if (l === 'kamery') return modulVrstvy('kamery').then((m) => m.karta(p.id));
  if (l === 'letadla') {
    if (p.zive) return modulVrstvy('letadla').then((m) => m.kartaZive(p));
    return modulVrstvy('letadla').then((m) => otevriInfo(hlavicka('Letový provoz – ukázka', `✈️ ${p.z} → ${p.do}`, `Let ${p.z} do ${p.do}`),
      h('p', { class: 'popis-mista' }, m.popis(f)),
      h('p', { class: 'poznamka' }, 'Není to skutečné letadlo – jen ukázka, kudy a jak často se na téhle trase létá.')));
  }
  if (l === 'udalosti-ikony') {
    return import('./historie.js?v=fd36928f').then(({ UDALOSTI }) => {
      const u = UDALOSTI[p.i];
      otevriInfo(hlavicka(u.druh === 'sopka' ? 'Slavný výbuch sopky' : 'Slavné zemětřesení', `${u.druh === 'sopka' ? '🌋' : '💥'} ${u.n}`, u.n),
        h('dl', { class: 'fakta' }, fakt('Rok', u.rok < 1000 ? `${u.rok} n. l.` : String(u.rok))),
        h('p', { class: 'popis-mista' }, vlna(u.text)));
    });
  }
  if (l === 'radia-body') return ukazRadia(p.i);
  if (l === 'denik-body' || l === 'denik-popisky') return ukazZapisDeniku(p.id);
  if (l === 'pocasi-ikony') return ukazPocasiMesta(p);
  if (l === 'hrady-ikony') return ukazHrad(p, bod);
  if (l === 'rekordy-ikony') return ukazRekord(p, bod);
  if (l === 'biomy-plochy' || l === 'biomy-popisky') return ukazKrajinu(p, f.stat);
  if (l === 'pasy-plochy' || l === 'pasy-popisky') return ukazTeplotniPas(p);
  if (l === 'zemetreseni') return ukazZemetreseni(p, bod);
  if (l === 'zvirata-ikony') return ukazZvire(p, bod);
  if (l === 'jidla-ikony' || l === 'jidla-ikony-svet') return ukazJidlo(p);
  if (l === 'unesco-ikony') return ukazUnesco(p, bod);
  if (l === 'stat-vyber-plocha') return ukazStat(f.id ?? p.id);
  if (l === 'cz-kraje-plocha') return ukazKraj(f.id ?? p.id);
  if (l.startsWith('staty-popisky') || l === 'vlajky-ikony' || l === 'male-staty') return ukazStat(p.id);
  if (l === 'cz-kraje-popisky') return ukazKraj(p.id);
  if (l.startsWith('cz-mesta')) {
    const kraje = new Map();
    return nactiCesko().then((cz) => {
      for (const k of cz.kraje.features) kraje.set(k.properties.id, k.properties.name);
      ukazMisto({ ...p, typ: p.typ === 'mesto' ? 'cz_mesto' : 'cz_kraj_mesto', kraj: kraje.get(p.kraj), id: null }, bod);
    });
  }
  if (l.startsWith('cz-reky')) return ukazMisto({ ...p, vrstva: 'reka', ceska: true }, [e.lngLat.lng, e.lngLat.lat]);
  if (l.startsWith('reky')) return ukazMisto({ ...p, vrstva: 'reka' }, [e.lngLat.lng, e.lngLat.lat]);
  if (l.startsWith('cz-pohori-popisky')) {
    return nactiCesko().then((cz) => {
      const pp = cz.pohori.features.find((x) => x.properties.pid === p.pid)?.properties || {};
      ukazMisto({ ...p, vrstva: 'pohori', wiki: pp.wiki, vrchol: pp.vrchol, ceske: true }, bod);
    });
  }
  if (l === 'cz-chranene-popisky' || l === 'cz-chranene-plochy') {
    return nactiCesko().then((cz) => {
      const pp = cz.chranene.features.find((x) => x.properties.name === p.name)?.properties || p;
      ukazMisto({ ...pp, vrstva: pp.druh }, bod);
    });
  }
  if (l === 'cz-vody' || l === 'cz-vody-popisky') return ukazMisto({ ...p, vrstva: 'nadrz' }, bod);
  if (l === 'cz-niziny-popisky') return ukazMisto({ ...p, wiki: p.name }, bod);
  return ukazMisto(p, bod);
}

if (map) {
  // Dotyk víc prsty (sevření, otáčení) – chvíli potom se klepnutí do mapy nebere jako výběr místa (B006):
  // když dítě zvedá prsty postupně, poslední prst by jinak mohl „klepnout“ a otevřít kartu.
  let viceprstyCas = 0;
  const viceprsty = (e) => { if (e.touches.length > 1 || (e.type === 'touchend' && e.touches.length >= 1)) viceprstyCas = performance.now(); };
  for (const u of ['touchstart', 'touchmove', 'touchend']) map.getCanvasContainer().addEventListener(u, viceprsty, { passive: true, capture: true });
  window.globus.viceprsty = () => performance.now() - viceprstyCas < 500;
  let posledniKlik = 0;
  map.on('movestart', (e) => { if (e.originalEvent) posledniKlik++; });
  map.on('click', async (e) => {
    const klik = ++posledniKlik;
    if (performance.now() - viceprstyCas < 500) return;
    if (document.body.classList.contains('kresli')) return; // při kreslení (i razítkách) se karty neotevírají
    if (skladackaHra?.aktivni) return; // dílky se tahají, karty se neotevírají
    if (hledackaHra?.aktivni) return hledackaHra.klik(e);
    if (dvaHra?.vybira) return dvaHra.klik(e);
    if (souboj?.aktivni) return souboj.klik(e);
    if (pravitko?.aktivni) return pravitko.klik(e);
    if (ukolNaMape?.druh === 'denik') return pridejDoDenikuZMapy(e);
    if (ukolNaMape?.druh === 'poklad') return hledejPokladZMapy(e);
    if (planety?.aktivni) return planety.klik(e);
    if (pravek?.otevreno) return pravek.klik(e);
    if (dejiny?.otevreno) return dejiny.klik(e);
    if (kviz.otevreny) return kviz.klik(e);
    if (vypravy?.otevrena) return; // během výpravy se karty neotevírají, ať se nepřekrývají s průvodcem
    if (stav.vrstvy.sit) ukazSouradnice(e.lngLat);
    const b = 7;
    const feats = map.queryRenderedFeatures([[e.point.x - b, e.point.y - b], [e.point.x + b, e.point.y + b]], { layers: viditelne() });
    if (!feats.length) return;
    feats.sort((a, c) => KLIKACI.indexOf(a.layer.id) - KLIKACI.indexOf(c.layer.id));
    // Kroužek malého státu má přednost před jeho vlastním hlavním městem (Monako, Vaduz, Valletta… – ukáže se stát).
    if (/^hlavni/.test(feats[0].layer.id)) {
      const kruh = feats.find((x) => x.layer.id === 'male-staty' && x.properties.id === feats[0].properties.id);
      if (kruh) feats.unshift(kruh);
    }
    zastavOtaceni();
    // Karta krajiny ukáže i stát, ve kterém se kliklo.
    const stat = feats.find((x) => x.layer.id === 'stat-vyber-plocha');
    feats[0].stat = stat ? (stat.id ?? stat.properties.id) : null;
    await klikNaPrvek(feats[0], e);
    // Po vykreslení karty udrž zvolené místo na dohled i po přeskládání mobilní mapy.
    if (klik !== posledniKlik || info.hidden || map.isMoving()) return;
    const posun = posunStredu();
    const bod = map.project(e.lngLat);
    const karta = info.getBoundingClientRect();
    const platno = map.getContainer().getBoundingClientRect();
    const x = platno.left + bod.x, y = platno.top + bod.y;
    const jePodKartou = x >= karta.left - 10 && x <= karta.right + 10 && y >= karta.top - 10 && y <= karta.bottom + 10;
    if (jePodKartou || !map.getCanvasContainer().contains(document.elementFromPoint(x, y))) {
      map.easeTo({ center: e.lngLat, offset: posun, duration: delkaPreletu(600) });
    }
  });

  // „Co je tady?“ (B005): dlouhé podržení prstu na mapě (nebo pravé tlačítko myši) ukáže, co je na tom místě.
  {
    const kontejner = map.getCanvasContainer();
    let casovac = null;
    let start = null;
    const zrus = () => { clearTimeout(casovac); casovac = null; };
    const smiCoJeTady = () => !(document.body.classList.contains('kresli') || skladackaHra?.aktivni || hledackaHra?.aktivni || dvaHra?.vybira || souboj?.aktivni
      || ukolNaMape || planety?.otevreno || pravek?.otevreno || dejiny?.otevreno || kviz.otevreny || vypravy?.otevrena);
    kontejner.addEventListener('touchstart', (e) => {
      zrus();
      if (e.touches.length !== 1 || !smiCoJeTady()) return;
      start = [e.touches[0].clientX, e.touches[0].clientY];
      casovac = setTimeout(() => {
        casovac = null;
        const r = kontejner.getBoundingClientRect();
        const ll = map.unproject([start[0] - r.left, start[1] - r.top]);
        ukazKdeJsem([ll.lng, ll.lat], { misto: true });
      }, 650);
    }, { passive: true });
    kontejner.addEventListener('touchmove', (e) => {
      const t = e.touches[0];
      if (!start || e.touches.length !== 1 || Math.hypot(t.clientX - start[0], t.clientY - start[1]) > 10) zrus();
    }, { passive: true });
    for (const ev of ['touchend', 'touchcancel']) kontejner.addEventListener(ev, zrus, { passive: true });
    // Pravé tlačítko přímo z DOM (událost „contextmenu“ z MapLibre po otáčení pravým tlačítkem nemusí přijít).
    kontejner.addEventListener('contextmenu', (e) => {
      if (!smiCoJeTady()) return;
      e.preventDefault();
      const r = kontejner.getBoundingClientRect();
      const ll = map.unproject([e.clientX - r.left, e.clientY - r.top]);
      ukazKdeJsem([ll.lng, ll.lat], { misto: true });
    });
  }

  // Dvojité klepnutí na stát přiblíží celý stát (B004); když je už přiblížený víc, funguje běžné přiblížení o úroveň.
  map.on('dblclick', (e) => {
    if (document.body.classList.contains('kresli') || skladackaHra?.aktivni || hledackaHra?.aktivni || dvaHra?.vybira || souboj?.aktivni
      || ukolNaMape || planety?.aktivni || pravek?.otevreno || dejiny?.otevreno || kviz.otevreny || vypravy?.otevrena) return;
    const f = map.getLayer('stat-vyber-plocha') && map.queryRenderedFeatures(e.point, { layers: ['stat-vyber-plocha'] })[0];
    const id = f ? (f.id ?? f.properties.id) : null;
    const s = id && stav.info[id];
    if (!s?.bbox) return;
    const [w, so, v, n] = s.bbox;
    const kamera = v - w < 180 && map.cameraForBounds([[w, so], [v, n]], { padding: volnyVyrez(map).okraje, absolutePadding: true });
    if (kamera && map.getZoom() > Math.min(6.5, kamera.zoom) - 0.5) return;
    e.preventDefault?.();
    // Až po zpracování dvojkliku – MapLibre jinak přelet hned zastaví (ovladač gest je v tu chvíli „aktivní“).
    setTimeout(() => priletNaStat(id), 0);
    window.globus.posledniDvojklik = id;
  });

  const tooltip = $('#tooltip');
  map.on('mousemove', (e) => {
    if (stav.vrstvy.sit) ukazSouradnice(e.lngLat);
    const feats = map.queryRenderedFeatures(e.point, { layers: viditelne() });
    const stat = feats.find((f) => f.layer.id === 'stat-vyber-plocha');
    const id = stat ? (stat.id ?? stat.properties.id) : null;
    if (id !== stav.hover) {
      if (stav.hover) map.setFeatureState({ source: 'staty', id: stav.hover }, { hover: false });
      stav.hover = id;
      if (id) map.setFeatureState({ source: 'staty', id }, { hover: true });
    }
    const kraj = feats.find((f) => f.layer.id === 'cz-kraje-plocha');
    const kid = kraj ? (kraj.id ?? kraj.properties.id) : null;
    if (kid !== stav.hoverKraj) {
      if (stav.hoverKraj) map.setFeatureState({ source: 'cz-kraje', id: stav.hoverKraj }, { hover: false });
      stav.hoverKraj = kid;
      if (kid) map.setFeatureState({ source: 'cz-kraje', id: kid }, { hover: true });
    }
    map.getCanvas().style.cursor = ukolNaMape ? 'crosshair' : feats.length ? 'pointer' : '';
    // Rádia: „📻 Praha · 12 rádií“; státy jen bez názvů na mapě.
    const radio = feats.find((f) => f.layer.id === 'radia-body');
    const nazev = radio ? `📻 ${radio.properties.n} · ${pocetRadii(radio.properties.p)}` : id && !stav.vrstvy.staty && stav.info[id]?.name;
    if (nazev && !kviz.otevreny && matchMedia('(hover: hover)').matches) {
      tooltip.textContent = nazev;
      tooltip.style.transform = `translate(${e.point.x + 14}px, ${e.point.y + 14}px)`;
      tooltip.hidden = false;
    } else tooltip.hidden = true;
  });
  map.on('mouseout', () => {
    $('#tooltip').hidden = true;
    if (stav.hover) map.setFeatureState({ source: 'staty', id: stav.hover }, { hover: false });
    if (stav.hoverKraj) map.setFeatureState({ source: 'cz-kraje', id: stav.hoverKraj }, { hover: false });
    stav.hover = null;
    stav.hoverKraj = null;
  });
}

// ---------------------------------------------------------------- vyhledávání
// Stahování začalo už v index.html (window.globusPredem) – tady se jen převezme.
const predem = (soubor) => {
  const p = window.globusPredem?.[soubor];
  if (window.globusPredem) delete window.globusPredem[soubor];
  return (p || Promise.reject()).then((r) => (r.ok ? r : fetch(dataUrl(soubor)))).catch(() => fetch(dataUrl(soubor)));
};
const infoP = predem('staty_info.json').then((r) => r.json()).then((d) => {
  stav.info = d;
  // Anglické názvy států (Germany, Japan…) přečte v textu anglický hlas, ne český.
  registrujCizi(Object.entries(d).filter(([id, x]) => x.stat && jinakAnglicky(id, x)).map(([id, x]) => anglicky(id, x)), 'en-GB');
  return predem('staty_popisky.json').then((r) => r.json());
}).then((labels) => {
  for (const f of labels.features) if (stav.info[f.properties.id]) stav.info[f.properties.id].bod = f.geometry.coordinates;
}).catch((e) => console.warn('staty_info', e));

// Do hledání přibude Česko (kraje, města, řeky, hory…), památky UNESCO a zvířata.
async function doplnkyHledani() {
  const [cz, unesco, zvirata, hrady, jidlaData] = await Promise.all([nactiCesko(), data('unesco.json'), data('zvirata.json'),
    data('hrady.json').catch(() => ({ features: [] })), data('jidla.json').catch(() => ({ features: [] }))]);
  const out = [];
  // Vesmír, pravěk a minulost: „Mars“, „tyranosaurus“, „Římská říše“… přepnou glóbus a ukážou to.
  for (const [id, p] of Object.entries(PLANETY)) {
    out.push({ name: p.nazev, druh: 'planeta', planeta: id, lng: 0, lat: 0, vaha: 4 });
    for (const m of p.mista) out.push({ name: m.n, druh: 'planeta-misto', planeta: id, misto: m, stat: p.nazev, lng: m.bod[0], lat: m.bod[1], vaha: 1 });
  }
  for (const e of ERY) out.push({ name: e.titul, druh: 'era', rok: e.rok, stat: `rok ${rokText(e.rok)}`, lng: 15, lat: 50, vaha: 3 });
  for (const e of ERY_PRAVEK) if (e.ma) out.push({ name: e.nazev, druh: 'pravek', ma: e.ma, stat: `před ${e.ma} mil. let`, lng: 0, lat: 0, vaha: 3 });
  for (const [nazev, akce] of [['Pravěká Země a dinosauři', 'pravek'], ['Mapy minulosti', 'dejiny'], ['Sluneční soustava', 'planety'], ['Den a noc – stroj času', 'noc'],
    ['Zemětřesení', 'zemetreseni'], ['Polární záře teď', 'zare'], ['Vesmírná stanice ISS', 'iss'], ['Počasí teď', 'pocasi'], ['Vesmír', 'vesmir'], ['Noční obloha – dalekohled', 'obloha'],
    ['Hvězdy a galaxie', 'hvezdy'], ['Mléčná dráha – naše Galaxie', 'galaxie'], ['Rádia světa', 'radia'], ['Dnes večer na obloze', 'vecer'],
    ['Fáze Měsíce', 'vecer'], ['Zatmění Slunce a Měsíce', 'vecer'], ['Přelety ISS', 'vecer'], ['Cesta světlem', 'cestaSvetlem'], ['Jak velké jsou planety a hvězdy', 'velikosti'],
    ['Jak dlouho bychom letěli', 'jakDlouho'], ['Vesmírný kvíz', 'vesmirKviz'], ['Lidé ve vesmíru – kosmonauti', 'lideVesmir'],
    ['Vítr teď', 'vitr'], ['Srážkový radar – kde prší', 'radar'], ['Letadla – letový provoz', 'letadla'], ['Stěhování zvířat', 'migrace'],
    ...(KAMERY ? [['Webkamery – jak to teď vypadá ve světě', 'kamery']] : []),
    ['Pusť kapku – kudy teče řeka', 'kapka'], ['Časová osa Země', 'casovaOsa'], ['Dřív a dnes – satelitní snímky', 'driveDnes'], ['Slavné sopky a zemětřesení', 'udalosti'],
    ['Kreslení po glóbu', 'kreslit'], ['Města ve 3D', 'mesta3d'], ['Kompas', 'kompas'], ['Kde jsme byli', 'navstivene'],
    ['Soukromí – co glóbus ukládá', 'soukromi'], ['Nahlásit chybu', 'nahlasitChybu'],
    ['Činné sopky světa', 'sopky'],
    ['Nejvyšší stavby světa', 'stavby'],
    ['Mosty a tunely světa', 'mosty'],
    ['Národní parky světa', 'parky'],
    ['Koruna Země – nejvyšší hory světadílů', 'koruna'],
    ['Pouště světa', 'pouste'],
    ['Jezera světa – největší, nejhlubší, slaná i sladká', 'jezera'],
    ['Meteority a krátery', 'meteority'], ['Kosmodromy – odkud startují rakety', 'kosmodromy'], ['Hvězdárny a observatoře', 'observatore'],
    ['Rostliny světa – baobab, sekvoje, raflézie', 'rostliny'], ['Vzácné rostliny Česka – koniklec, kandík, rosnatka', 'rostlinyCesko'], ['Česko v číslech – kolik nás je, obce, okresy a co je u nás nej', 'ceskoVCislech'], ['Divy přírody – Amazonie, Ha Long, Iguaçu, Stolová hora', 'divyPrirody'], ['Gejzíry a horké prameny – Old Faithful, Strokkur, Vřídlo', 'gejziry'], ['Solná jezera a pláně – Salar de Uyuni, Mrtvé moře, růžové jezero', 'solnaJezera'], ['Majáky světa – Herkulova věž, Faros, maják na konci světa', 'majaky'], ['Orloje a slavné hodiny – pražský orloj, Big Ben, zvonkohra', 'orloje'], ['Trojmezí – kde se potkávají tři státy', 'trojmezi'], ['Odkud jsou sporty – fotbal, hokej, judo', 'sporty'], ['Odkud jsou hry a hračky – šachy, lego, matrjoška', 'hracky'], ['Dávné civilizace – Egypťané, Mayové, Inkové', 'starovek'], ['Nejstarší města světa – Jericho, Damašek, Caral', 'nejstarsiMesta'], ['Města na vodě – Benátky, Amsterdam, Ganvié', 'mestaNaVode'], ['Slavné lodě a vraky – Titanic, Vasa, Kon-Tiki', 'lode'], ['Rekordní zvířata – nejrychlejší, největší, nejstarší', 'rekordniZvirata'], ['Barevná místa Země – duhové hory, růžové jezero', 'barevnaMista'], ['Naleziště pravěkých lidí – Lucy, Neandertal, Věstonice', 'pravekLide'], ['Ostrovy zvláštních zvířat – Galapágy, Madagaskar, Komodo', 'ostrovyZvirat'], ['Místa ze slavných knih – Heidi, Pipi, Malý princ, Rumcajs', 'knihy'], ['Jeskyně světa', 'jeskyne'], ['Kaňony a soutěsky', 'kanony'], ['Ledovce světa', 'ledovce'], ['Největší ostrovy světa', 'velkeOstrovy'], ['Moře a oceány – jak jsou velké a hluboké', 'moreOceany'], ['Přehrady a rybníky Česka', 'prehradyCesko'], ['Zvířata Česka – rys, vlk, bobr, čáp…', 'zvirataCesko'], ['Slavné stavby světa – Eiffelova věž, Koloseum, pyramidy', 'slavneStavby'], ['Muzea a vědecká centra pro děti – Techmania, VIDA!, NTM', 'muzeaDeti'], ['Panovníci Česka – Karel IV., Marie Terezie, svatý Václav', 'panovnici'], ['Co se kde v Česku pěstuje – Haná, chmel, kapři, meruňky', 'zemedelstvi'], ['Dobroty z Česka – tvarůžky, perník, štramberské uši', 'dobroty'], ['Lázně Česka – Karlovy Vary, Luhačovice, Jáchymov', 'lazne'], ['Technické památky Česka – doly, Ještěd, lanovky', 'technika'], ['Co se vyrábí v Česku – Škoda, Tatra, tužky, klavíry', 'vyroba'], ['Stromy roku – lípy, duby a hrušně z ankety', 'stromy'], ['Památky velkých měst – Pražský hrad, orloj, Špilberk', 'velkamesta'], ['Odkud je moje snídaně – kakao, káva, banány, vanilka', 'snidane'], ['Lesy a pralesy – Amazonie, tajga, sekvoje, Boubín', 'lesy'], ['Letiště – Praha, Brno, Ostrava a nejzajímavější letiště světa', 'letiste'], ['Rozhledny Česka – Ještěd, Petřín, Babylon, Bolt Tower', 'rozhledny'],
    ['Měsíce planet', 'mesicePlanet'], ['Hvězdy proti Slunci', 'hvezdyVelikost'], ['Vesmírné sondy', 'sondy'], ['Den a rok na planetách', 'denRok'],
    ['Planeta dne', 'planetaDne'], ['Vesmírná abeceda', 'vesmirnaAbeceda'], ['Jak se žije na vesmírné stanici', 'issZivot'],
    ['Kartičky – kde žijí zvířata', 'kartickyZvirata'], ['Kartičky – rok vzniku států', 'kartickyVznik'], ['Kartičky – staré SPZ okresů', 'kartickySpz'],
    ['Kartičky – gejzíry, majáky a orloje', 'kartickyMista'],
    ['Kartičky vlajek', 'kartickyVlajky'], ['Hlavní města Evropy – pracovní list', 'tiskMestEvropy'],
    ['Listy k tisku – zvířata, rostliny, okresy, trojmezí, hodiny, vlajky', 'listyKTisku'],
    ['Vlajky Evropy k vybarvení – omalovánka na tisk', 'tiskVlajekEvropa'], ['Vlajky Asie k vybarvení – omalovánka na tisk', 'tiskVlajekAsie'],
    ['Vlajky Afriky k vybarvení – omalovánka na tisk', 'tiskVlajekAfrika'], ['Vlajky Severní a Střední Ameriky k vybarvení', 'tiskVlajekSevAmerika'],
    ['Vlajky Jižní Ameriky k vybarvení – omalovánka na tisk', 'tiskVlajekJizAmerika'], ['Vlajky Austrálie a Oceánie k vybarvení', 'tiskVlajekOceanie'], ['Test z krátké historie států s klíčem pro učitele – na tisk', 'tiskTestHistorie'],
    ['Test o zvířatech světa s klíčem – na tisk', 'tiskTestZvirat'], ['Test o rostlinách s klíčem – na tisk', 'tiskTestRostlin'], ['Můj okres – list k tisku s obrysem okresu', 'tiskMehoOkresu'], ['Kde žijí zvířata – pracovní list spoj čarou', 'tiskZvirataProstredi'],
    ['Co jí zvíře – pracovní list', 'tiskCoJi'], ['Kartičky zvířat k vystřižení', 'tiskKarticekZvirat'], ['Plakát zvířata světa podle prostředí', 'tiskPlakatuZvirat'],
    ['Moje sbírka zvířat k tisku', 'tiskSbirkyZvirat'], ['Kdy kvetou vzácné rostliny Česka – plakát', 'tiskRostlinCeska'], ['Gejzíry a horké prameny – plakát', 'tiskGejziru'],
    ['Okresy Česka – slepá mapa k vybarvení', 'tiskOkresu'], ['Staré SPZ – kartičky k vystřižení', 'tiskKarticekSpz'], ['Trojmezí Česka – pracovní list', 'tiskTrojmezi'],
    ['Odkud jsou sporty a hry – pracovní list', 'tiskSportu'], ['Bez moře, na ostrově, nebo u moře – pracovní list', 'tiskMoreStatu'], ['Orloje a hodiny – nakresli ručičky', 'tiskHodin'], ['Deník cestovatele k vyplnění', 'tiskDeniku'], ['Domino vlajek k vystřižení', 'tiskDomina'], ['Závod po Evropě – desková hra k tisku', 'tiskZavodu'], ['Kostka se světadíly k vystřižení', 'tiskKostky'], ['Plakát Sluneční soustava k tisku', 'tiskPlakatuSoustavy'], ['Časová osa dějin Česka k tisku', 'tiskOsyCeska'], ['Mapa Evropy s názvy k tisku', 'tiskEvropy'], ['Deník počasí – zapiš, jaké je venku', 'pocasiDenik'], ['Změř stín – jak vysoko je Slunce', 'zmerStin'], ['Cesta snů – naplánuj cestu přes víc států', 'cestaSnu'], ['Řeky Česka k popisu – slepá mapa', 'tiskRek'], ['Pohoří Česka k popisu – slepá mapa', 'tiskPohori'], ['Zeměpisná procházka – úkoly na vycházku', 'tiskProchazky'], ['Mapa pokladu k tisku', 'tiskMapyPokladu'],
    ['Po stopách Karla IV. – výprava', 'vypravaKarel4'], ['Za českými rekordy – výprava', 'vypravaRekordy'], ['Za českými vynálezci – výprava', 'vypravaVynalezci'],
    ['Mořské proudy – Golfský proud', 'proudy'], ['Výšková mapa světa', 'vyska'], ['Města Česka podle počtu obyvatel', 'mestaKruhy'],
    ['Let přes časová pásma – kolik bude hodin', 'letovyCas'],
    ['Kolik bych vážil na Měsíci a Marsu', 'jaVeVesmiru'], ['Kolik by mi bylo let na jiných planetách', 'jaVeVesmiru'], ['Voyager – jak daleko je sonda', 'voyager'],
    ['Kdo je teď ve vesmíru – astronauti', 'astronauti'], ['Můj deník pozorování oblohy', 'pozorovani'], ['Kdyby Slunce bylo míč – měřítko vesmíru', 'meritkoVesmiru'],
    ['Seřaď planety od Slunce', 'poradiPlanet'], ['Proč je příliv a odliv', 'prilivOdliv'], ['Sluneční hodiny', 'slunecniHodiny'], ['Vesmírné rekordy', 'vesmirneRekordy'],
    ['Kvíz souhvězdí', 'kvizSouhvezdi'], ['Den dětí ve světě', 'detiSveta'], ['Jazykové rodiny – příbuzné jazyky', 'jazykoveRodiny'],
    ['Mapa Glóbusu – všechno, co glóbus umí, na jedné mapě', 'mapaGlobusu'],
    ['Stezky – kudy začít (Mapa Glóbusu)', 'stezky'], ['Prohlídka za minutu – co je kde na glóbu', 'prohlidka'],
    ['Moje mapy – uložené vrstvy na jedno klepnutí', 'mojeMapy'], ['Výchozí vrstvy – mapa jako na začátku', 'vychoziVrstvy'],
    ['Vypnout všechny vrstvy – čistý glóbus', 'vypniVsechnyVrstvy'],
    ['Kartičky na opakování hlavních měst', 'karticky'], ['Věděl jsi, že… zajímavosti', 'zajimavosti'], ['Kraje Česka k vybarvení – tisk', 'tiskKraju'],
    ['Hanzelka a Zikmund – výprava', 'vypravaHanzelka'], ['Česko UNESCO – výprava', 'vypravaUnesco'], ['Kolem Česka po hranicích – výprava', 'vypravaHranice'], ['Kvíz zvuků zvířat', 'kvizZvuky'], ['Hlavní města podle fotky – kvíz', 'kvizMestaFoto'], ['Česká města podle fotky – kvíz', 'kvizCzMestaFoto'], ['Stát dne', 'statDne'],
    ['Výš nebo níž?', 'vysNiz'], ['Kdo jsem?', 'kdoJsem'], ['Kdo sem nepatří?', 'kdoNepatri'],
    ['Co je dál na sever?', 'naSever'],
    ['Hádej stát (balónky)', 'sibenice'],
    ['Slovní fotbal', 'slovniFotbal'],
    ['Diktát – napiš stát, město nebo řeku', 'diktat'],
    ['Hry dětí ve světě – kabaddi, kendama, piňata…', 'hrySveta'], ['Narozeniny ve světě – jak se slaví jinde', 'narozeninySveta'], ['Tance světa – polka, tango, haka, flamenco', 'tanceSveta'], ['Tradiční oblečení – kimono, sárí, kilt, kroj', 'obleceniSveta'], ['Jak se bydlí ve světě – jurta, iglú, hausbót', 'bydleniSveta'],
    ['Osmisměrka', 'osmismerka'], ['Stavitel mostů – spoj ostrovy', 'stavitelMostu'], ['Balónky s vlajkami', 'balonky'], ['Kolik lidí tam žije?', 'odhadniObyvatele'],
    ['Seřaď podle velikosti', 'seradStaty'],
    ['Zvířata do domečků – kde které zvíře bydlí', 'domecky'], ['Krmení zvířat – co které zvíře jí', 'krmeniZvirat'], ['Od nejmenšího po největší – seřaď zvířata', 'odMalych'],
    ['Rychlejší vyhrává – závod zvířat', 'zavodZvirat'], ['Váha zvířat – houpačka', 'houpacka'], ['Vnitrozemí, nebo moře? – rozřaď státy', 'vnitrozemiMore'],
    ['Ostrov, nebo pevnina? – rozřaď státy', 'ostrovPevnina'], ['Časová osa států – seřaď podle roku samostatnosti', 'casovaOsaStatu'],
    ['Pravda, nebo lež o zvířatech – kvíz', 'rychly_pravdaLezZvirata'], ['Které zvíře sem nepatří? – kvíz', 'rychly_nepatriZvirata'],
    ['Odhadni vzdálenost – z Prahy do světa i mezi městy Česka', 'odhadniVzdalenost'], ['Kterým směrem? – světové strany mezi městy Česka', 'kterymSmerem'],
    ['Pexeso se zvířaty, rostlinami, SPZ a řekami', 'pexeso'], ['Kvarteto zvířat – velikost, váha, rychlost', 'kvarteto'],

    ['Mariánský příkop', 'rezPrikop'], ['Mořské dno a hory v řezu', 'rezy'],
    ['Přistaň s raketou', 'raketa'], ['Odkud hraje tohle rádio? – hra', 'radiohra'], ['Souboj dvou hráčů', 'duel'], ['Souboj na dvou zařízeních', 'dvaIpady'],
    ['Hledačka – najdi na glóbu', 'hledacka'], ['Hledačka zvířat – kde žijí zvířata z pralesa, moře, hor…', 'hledackaZvirat'], ['Najdi trojmezí – kde se potkávají tři státy', 'najdiTrojmezi'], ['Dinosauří expedice – kde našli dinosaury', 'dinoExpedice'], ['Hra na cestovatele', 'cestovatel'], ['Rodinný turnaj', 'turnaj'], ['Kvíz týdne – nová sada každé pondělí', 'kvizTydne'], ['Losování státu pro referát', 'losovaniReferat'], ['Počítání do deseti v jazycích světa', 'cislaSveta'], ['Kdo koho jí? – potravní řetězce', 'potravniRetezce'], ['Glóbus k vystřižení – 12 dílků na míček', 'tiskGlobusu'], ['Otázka na tabuli – pro třídu', 'otazkaNaTabuli'], ['Kde žije zvíře? – kvíz', 'kvizZvirata'],
    ['Obrysy řek, ostrovů, hor a poloostrovů – kvíz', 'kvizObrysy'], ['Rychlé prsty – kolik najdeš za minutu', 'rychlePrsty'],
    ['Pověsti a báje', 'povesti'], ['Vynálezy', 'vynalezy'], ['Ohrožená zvířata', 'ohrozena'], ['Hudební nástroje světa', 'nastroje'],
    ['Jeskyně a rozhledny Česka', 'vylety'], ['Slovníček zeměpisných pojmů', 'slovnicek'], ['Proč máme roční období', 'rocniObdobi'],
    ['Vesmírný kalendář – zatmění, meteory, starty raket', 'vesmirnyKalendar']]) if (!skrytaAkce(akce)) out.push({ name: nazev, druh: 'rezim', akce, lng: 0, lat: 0, vaha: 4 });
  // Každá dlaždice nabídky (i ty, ze kterých jsou dnes přepínače Na glóbu) jde najít – v podtitulku je, kde v nabídce je.
  {
    const domovy = Object.fromEntries(DOMOVY.map((d) => [d.id, `${d.ikona} ${d.nazev}`]));
    const sekce = new Map(OBJEVUJ.flatMap((s) => s.polozky.map((p) => [p[3], s])));
    const kde = new Map([...sekce].map(([k, s]) => [k, `${domovy[s.domov]} → ${s.nazev.replace(/^\S+\s/, '')}`]));
    const naGlobu = new Map(NA_GLOBU.flatMap((g) => g.vrstvy.map((id) => [id, `🚀 Objevuj → Vrstvy mapy → ${g.nazev}`])));
    // Nejdřív dlaždice, které zapínají jinou vrstvu („Přírodní krajiny“ → Barvy na mapě), až pak vrstvy samy.
    for (const [k, id] of Object.entries(AKTIVNI_VRSTVA)) if (!kde.has(k) && naGlobu.has(id)) kde.set(k, naGlobu.get(id));
    for (const [id, misto] of naGlobu) if (!kde.has(id)) kde.set(id, misto);
    const uz = new Set(out.filter((e) => e.druh === 'rezim').map((e) => e.akce));
    for (const e of out) if (e.druh === 'rezim' && !e.popis && kde.has(e.akce)) e.popis = kde.get(e.akce); // i rychlé odkazy výše
    for (const [, nazev, , klic] of [...OBJEVUJ.flatMap((s) => s.polozky), ...STARE_POLOZKY]) {
      if (uz.has(klic) || skrytaAkce(klic)) continue;
      uz.add(klic);
      out.push({ name: nazev, druh: 'rezim', akce: klic, ...(kde.has(klic) ? { popis: kde.get(klic) } : {}), lng: 0, lat: 0, vaha: 4 });
    }
    // Témata kvízu (Hymny, Vlajky, Obrysy států…) – „hymna“ najde kvíz s hymnami, ne překlep „hyena“. Přesně sedí jen
    // „kvíz …“ a pár slov, pro která jiná dlaždice není; „kraje“ tak ukáže napřed vrstvu Kraje a města, kvíz až pod ní.
    if (!skrytaAkce('kviz')) {
      const navic = { hymny: ['hymna', 'hymny', 'hymnu', 'státní hymna', 'státní hymny'], vlajky: ['vlajky', 'vlajka'], siluety: ['obrysy států', 'obrys státu'] };
      for (const [k, t] of Object.entries(KVIZ_TEMATA)) {
        const ikona = t.nazev.match(/\p{Extended_Pictographic}\uFE0F?$/u)?.[0];
        const nazev = t.nazev.replace(/\s*\p{Extended_Pictographic}\uFE0F?$/u, '');
        if (skrytaAkce(k)) continue; // např. Mapy minulosti, když rodič skryl války
        const jmeno = `${nazev}${t.skupina === 'cesko' && !/Česk/.test(nazev) ? ' Česka' : ''}`;
        out.push({ name: /kvíz/i.test(jmeno) ? jmeno : `Kvíz: ${jmeno}`, druh: 'rezim', akce: 'kviz', kvizTema: k,
          popis: t.skupina === 'cesko' ? 'téma kvízu · Česko' : 'téma kvízu', ikona: ikona || '🎯', kratkeNazvy: [`kvíz ${nazev.toLowerCase()}`, ...(navic[k] || [])], lng: 0, lat: 0, vaha: 2 });
      }
    }
    // Přepínače Na glóbu a Vzhledu mapy, které žádná dlaždice nezapíná („Teplotní pásy“, „Fotky z Wikimedia Commons“).
    const zDlazdic = new Set(out.filter((e) => e.druh === 'rezim').map((e) => AKTIVNI_VRSTVA[e.akce] || e.akce));
    for (const id of new Set([...naGlobu.keys(), ...VZHLED])) {
      const v = VRSTVA[id];
      if (!v || v.rezim || zDlazdic.has(id) || skrytaVrstva(id)) continue;
      out.push({ name: v.nazev.replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u, ''), druh: 'rezim', vrstva: id,
        popis: naGlobu.get(id) || '🚀 Objevuj → Vrstvy mapy → Vzhled mapy', lng: 0, lat: 0, vaha: 3 });
    }
    const ikony = new Map([...STARE_POLOZKY, ...OBJEVUJ.flatMap((s) => s.polozky)].map(([ikona, , , klic]) => [klic, ikona]));
    const kratkeNazvy = {
      iss: ['ISS', 'Mezinárodní vesmírná stanice'],
      mereni: ['měření', 'vzdálenost'], mereniPlochy: ['měření plochy', 'plocha'],
      pas: ['pas', 'razítka'], kviz: ['kvíz'], zapisyZCest: ['deník', 'můj deník'],
      sopky: ['sopky', 'vulkán', 'vulkány'], stahovani: ['mapy k tisku', 'mapy na A4', 'slepá mapa'],
      mojeMapy: ['uložit mapu', 'uložené vrstvy', 'moje vrstvy'], vychoziVrstvy: ['výchozí', 'obnovit mapu', 'reset vrstev'],
      vypniVsechnyVrstvy: ['vymazat vše', 'vymazat vrstvy', 'vypnout vše', 'čistý glóbus'],
      mapaGlobusu: ['mapa glóbusu', 'co tu jde dělat', 'co umíš', 'přehled všeho', 'mapa všeho'],
      stezky: ['stezky', 'stezka', 'kde začít', 'nevím co dělat'],
      prohlidka: ['prohlídka', 'návod', 'tutoriál', 'jak to funguje', 'jak to tu funguje'],
      pexeso: ['pexeso'],
    };
    for (const e of out) if (e.druh === 'rezim') {
      const klic = e.akce || e.vrstva;
      if (e.kvizTema) continue; // ikonu a krátké názvy má téma kvízu vlastní
      // Celá cesta v popisu zůstává pro hlášení po zapnutí. V seznamu stačí druh akce a její oddíl.
      e.oddil = sekce.get(klic)?.id;
      e.jeVrstva = !!e.vrstva || naGlobu.has(AKTIVNI_VRSTVA[klic] || klic);
      e.ikona = ikony.get(klic) || IKONY_VRSTEV[klic];
      e.kratkeNazvy = kratkeNazvy[klic];
    }

    // Stejné soubory nabízí i okno Mapy ke stažení. Hledání konkrétní mapy vede rovnou na její náhled.
    const katalog = await katalogMap().catch(() => null);
    for (const oblast of katalog?.oblasti || []) {
      const ceho = OBLASTI[oblast.slozka]?.ceho || oblast.nazev;
      for (const m of oblast.mapy) out.push({
        name: m.druh === 'slepa_mapa_vyskova' ? `Slepá mapa ${ceho} s výškami` : `${m.nazev} ${ceho}`,
        druh: 'rezim', akce: 'stahovani', ikona: '🗺️',
        kratkeNazvy: [`${m.nazev} ${oblast.nazev}`], oblastMapy: oblast.slozka, souborMapy: m.png,
        popis: m.pdf ? 'Mapa k tisku · PDF na A4 nebo PNG' : 'Mapa k tisku · PNG', lng: 0, lat: 0,
      });
    }
  }
  // Noční obloha: galaxie, mlhoviny, hvězdy a souhvězdí („Andromeda“, „Plejády“, „Sirius“, „Orion“).
  try {
    const nebe = await data('obloha.json');
    for (const o of nebe.objekty) out.push({ name: o.n, druh: 'obloha', cil: o, stat: o.druh, lng: 0, lat: 0, vaha: 2 });
    for (const o of nebe.hvezdy) out.push({ name: o.n, druh: 'obloha', cil: o, stat: 'hvězda', lng: 0, lat: 0, vaha: 2 });
    for (const o of nebe.souhvezdi) out.push({ name: `souhvězdí ${o.n}`, druh: 'obloha', cil: { n: o.n, bod: o.bod, fov: 40, souhvezdi: o.id }, stat: 'souhvězdí', lng: 0, lat: 0, vaha: 1 });
  } catch { /* bez oblohy */ }
  try {
    for (const f of (await data('dinosauri.json')).features) out.push({ name: f.properties.n, druh: 'dinosaurus', dino: f.properties, lng: f.geometry.coordinates[0], lat: f.geometry.coordinates[1], vaha: 2 });
  } catch { /* bez dinosaurů */ }
  // Výpravy s průvodcem a lekce ve Škole – napiš „sopky“ nebo „Afrika“ a jde se rovnou na ně.
  for (const v of VYPRAVY) out.push({ name: v.nazev, druh: 'vyprava', vyprava: v.id, lng: v.kroky[0].bod[0], lat: v.kroky[0].bod[1], vaha: 3 });
  for (const l of LEKCE) out.push({ name: `${l.nazev} (lekce)`, druh: 'lekce', lekce: l.id, lng: 15, lat: 50, vaha: 3 });
  // Místa z tematických vrstev (jeskyně, kaňony, slavné stavby, rozhledny…): výsledek zapne vrstvu a otevře kartu (H093).
  try {
    const [{ SADY }, { SADY2 }] = await Promise.all([import('./body-vrstvy.js?v=fd36928f'), import('./sady2.js?v=fd36928f')]);
    for (const [sada, d] of Object.entries({ ...SADY, ...SADY2 })) {
      d.body.forEach((b, i) => out.push({ name: b[0], druh: 'bod', sada, i, popis: d.nadtitulBodu?.[b[0]] || d.nadtitul, p: { ikona: b[2] }, lng: b[1][0], lat: b[1][1], vaha: 1 }));
    }
  } catch (e) {
    console.warn('hledání – tematické vrstvy', e);
  }
  const bod = (f) => f.geometry.coordinates;
  const kraje = new Map(cz.kraje.features.map((f) => [f.properties.id, f.properties.name]));
  for (const f of cz.kraje.features) {
    const bb = bboxGeometrie(f.geometry);
    const p = cz.popisky.features.find((x) => x.properties.vrstva === 'kraj' && x.properties.id === f.properties.id);
    const [lng, lat] = p ? bod(p) : [(bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2];
    out.push({ name: f.properties.name === 'Praha' ? 'Praha (kraj)' : f.properties.name, druh: 'kraj', lng, lat, krajId: f.properties.id, bbox: bb, vaha: 5 });
  }
  for (const f of cz.mesta.features) {
    if (f.properties.typ === 'hl') continue;
    out.push({ name: f.properties.name, druh: f.properties.typ === 'kraj' ? 'cz_kraj_mesto' : 'cz_mesto', lng: bod(f)[0], lat: bod(f)[1], pop: f.properties.pop, wiki: f.properties.wiki, kraj: kraje.get(f.properties.kraj), vaha: Math.log10(f.properties.pop + 10) });
  }
  for (const f of cz.reky.features) {
    const bb = bboxGeometrie(f.geometry);
    out.push({ name: f.properties.name, druh: 'reka', lng: (bb[0] + bb[2]) / 2, lat: (bb[1] + bb[3]) / 2, bbox: bb, wiki: f.properties.wiki, delka: f.properties.delka, usti: f.properties.usti, cesko: true, vaha: 10 - f.properties.r });
  }
  for (const f of cz.popisky.features) {
    const p = f.properties;
    if (p.vrstva === 'pohori') {
      const pp = cz.pohori.features.find((x) => x.properties.pid === p.pid)?.properties || {};
      out.push({ name: p.name, druh: 'pohori', lng: bod(f)[0], lat: bod(f)[1], wiki: pp.wiki, vrchol: pp.vrchol, cesko: true, vaha: 5 - p.r });
    } else if (p.vrstva === 'vrchol') out.push({ name: p.name, druh: 'vrchol', lng: bod(f)[0], lat: bod(f)[1], wiki: p.wiki, vyska: p.vyska, cesko: true, vaha: 1 });
    else if (p.vrstva === 'np' || p.vrstva === 'chko') {
      const pp = cz.chranene.features.find((x) => x.properties.name === p.name)?.properties || {};
      out.push({ name: p.name, druh: p.vrstva, lng: bod(f)[0], lat: bod(f)[1], wiki: pp.wiki, rozloha: pp.rozloha, cesko: true });
    } else if (p.vrstva === 'nizina') out.push({ name: p.name, druh: 'nizina', lng: bod(f)[0], lat: bod(f)[1], wiki: p.name, cesko: true });
  }
  for (const f of cz.vody.features) {
    const bb = bboxGeometrie(f.geometry);
    out.push({ name: f.properties.name, druh: 'nadrz', lng: (bb[0] + bb[2]) / 2, lat: (bb[1] + bb[3]) / 2, wiki: f.properties.wiki, rozloha: f.properties.rozloha, cesko: true });
  }
  for (const f of unesco.features) out.push({ name: f.properties.name, druh: 'unesco', lng: bod(f)[0], lat: bod(f)[1], p: f.properties, vaha: f.properties.cesky });
  for (const f of hrady.features) out.push({ name: f.properties.n, druh: 'hrad', lng: bod(f)[0], lat: bod(f)[1], p: f.properties, vaha: Math.log10(f.properties.linky + 1) });
  const zvirataVidena = new Set();
  for (const f of zvirata.features) {
    if (zvirataVidena.has(f.properties.zid)) continue;
    zvirataVidena.add(f.properties.zid);
    out.push({ name: f.properties.name, druh: 'zvire', lng: bod(f)[0], lat: bod(f)[1], p: f.properties });
  }
  for (const [k, slovo] of Object.entries(SLOVO_PROSTREDI)) {
    if (PROSTREDI_ZVIRAT[k]) out.push({ name: `${slovo} – zvířata`, druh: 'prostredi', co: 'zvirata', k });
    if (PROSTREDI_ROSTLIN[k]) out.push({ name: `${slovo} – rostliny`, druh: 'prostredi', co: 'rostliny', k });
  }
  // Přezdívky států („Anglie“, „Amerika“) a anglické názvy („Germany“) – vedou na kartu státu.
  for (const [id, jmena] of Object.entries(ALIASY)) {
    const s = stav.info[id];
    if (s?.bod) for (const n of jmena) out.push({ name: n, druh: 'alias', id, lng: s.bod[0], lat: s.bod[1], stat: s.name });
  }
  for (const [id, s] of Object.entries(stav.info)) {
    const en = s.stat && s.bod ? anglicky(id, s) : null;
    if (en && en !== s.name) out.push({ name: en, druh: 'anglicky', id, lng: s.bod[0], lat: s.bod[1], stat: s.name });
  }
  for (const f of jidlaData.features) out.push({ name: f.properties.n, druh: 'jidlo', lng: bod(f)[0], lat: bod(f)[1], p: f.properties, stat: stav.info[f.properties.id]?.name });
  const videneSvatky = new Set();
  for (const x of svatkyOd(new Date(), 366)) {
    if (videneSvatky.has(x.s.id)) continue;
    videneSvatky.add(x.s.id);
    out.push({ name: jmenoSvatku(x), druh: 'svatek', x, vaha: -x.za / 400 });
  }
  return out;
}

// Výsledek hledání z tematické vrstvy: zapnout vrstvu (když není), přeletět k místu a otevřít jeho kartu.
// „🌍 Ukázat na mapě“ u otázky rychlého kvízu (K075): místo z tematické vrstvy zapne vrstvu a otevře svou kartu,
// jiné místo glóbus jen ukáže. Stejné místo bývá ve více vrstvách – přednost má vrstva, ze které je kvíz.
async function ukazMistoZKvizu(bod, klic) {
  naDnesniZemi();
  const vyber = ++poradiVyberuKarty;
  try {
    const [{ SADY }, { SADY2 }] = await Promise.all([import('./body-vrstvy.js?v=fd36928f'), import('./sady2.js?v=fd36928f')]);
    if (vyber !== poradiVyberuKarty) return;
    const vlastni = Object.keys(KVIZ_K_VRSTVE).find((s) => KVIZ_K_VRSTVE[s] === klic);
    const sady = Object.entries({ ...SADY, ...SADY2 }).sort(([a], [b]) => (b === vlastni) - (a === vlastni));
    for (const [sada, d] of sady) {
      const i = d.body.findIndex((b) => b[1][0] === bod[0] && b[1][1] === bod[1]);
      if (i >= 0 && Object.values(VRSTVA).some((v) => v.modul === sada)) return ukazBodVrstvy(sada, i);
    }
  } catch { /* bez dat vrstev jen přelet */ }
  if (vyber !== poradiVyberuKarty) return;
  map?.flyTo({ center: bod, zoom: Math.max(map.getZoom(), 5), offset: posunStredu(), duration: 1400 });
}
function ukazBodVrstvy(sada, i) {
  const vyber = ++poradiVyberuKarty;
  const v = Object.values(VRSTVA).find((x) => x.modul === sada);
  if (v && !stav.vrstvy[v.id]) nastavVrstvu(v.id, true);
  return modulVrstvy(sada).then((m) => {
    if (vyber !== poradiVyberuKarty) return;
    const bod = m.karta(i);
    if (bod) map?.flyTo({ center: bod, zoom: Math.max(map.getZoom(), 4.5), offset: posunStredu(), duration: 1400 });
  });
}
const SKRYTE_TEMA = '🔒 Tohle teď není k dispozici – rodiče to schovali v Pro rodiče.';
// Přepínač Na glóbu z hledání („Teplotní pásy“): zapne vrstvu a řekne, kde přepínač je.
function zapniVrstvuZHledani(e) {
  const v = VRSTVA[e.vrstva];
  if (!v || skrytaVrstva(e.vrstva)) return zobrazStav(SKRYTE_TEMA, 5000);
  if (predKvizem) return zobrazStav('Během kvízu nebo hry se vrstvy nemění – nejdřív ji ukonči.', 4000);
  naDnesniZemi();
  const uz = !!stav.vrstvy[e.vrstva];
  if (!uz) nastavVrstvu(e.vrstva, true, true, true);
  zaznamenejZacatek(`vrstva:${e.vrstva}`);
  ukazVrstvuNaMape(e.vrstva);
  return zobrazStav(`${uz ? '✓ Už je zapnuto' : '✅ Zapnuto'}: ${e.name}. Vypneš to ✕ v legendě nebo v ${e.popis.replace(/^\S+\s/, '')}.`, 6000);
}
// Výprava ze skrytého tématu (Pro rodiče): klíč akce je „vyprava“ + id („vypravaSopky“).
const skrytaVyprava = (id) => skrytaAkce(`vyprava${id[0].toUpperCase()}${id.slice(1)}`);
// Lekce, která ukazuje mapy minulosti (s tématem Války a dobývání se skryje).
const lekceSDejinami = (id) => !!LEKCE.find((l) => l.id === id)?.zastavky?.some((z) => z.dejiny != null);
let volbaHledani = 0; // pořadí výběru v hledání – pomalé načtení dat nepřepíše novější výběr
const hledani = new Hledani({
  input: $('#hledat'), seznam: $('#vysledky'), info: new Proxy({}, { get: (_, k) => stav.info[k] }), doplnky: doplnkyHledani,
  onNahoda: () => { ukonciUkolNaMape(); nahodnyStat(); },
  // Skrytá témata (Pro rodiče) se ve výsledcích neukážou, i když je rejstřík načtený dřív, než je rodiče schovali –
  // ani místa ze skryté vrstvy, mapy minulosti, lekce s nimi a výpravy, které by je ukázaly.
  skryte: (e) => (e.druh === 'rezim' && (e.vrstva ? skrytaVrstva(e.vrstva) : skrytaAkce(e.akce) || (e.kvizTema && skrytaAkce(e.kvizTema))))
    || (e.druh === 'bod' && (skrytaVrstva(e.sada) || skrytaAkce(e.sada)))
    || ((e.druh === 'era' || (e.druh === 'lekce' && lekceSDejinami(e.lekce))) && skrytaAkce('dejiny'))
    || (e.druh === 'vyprava' && skrytaVyprava(e.vyprava)),
  onVyber: (e) => {
    ukonciUkolNaMape();
    volbaHledani += 1;
    zastavOtaceni();
    if (e.druh === 'planeta') return ukazPlanetu(e.planeta);
    if (e.druh === 'planeta-misto') return ukazPlanetu(e.planeta, e.misto);
    if (e.druh === 'era') return ukazEru(e.rok);
    if (e.druh === 'pravek') return ukazPravek(e.ma);
    if (e.druh === 'dinosaurus') return ukazPravek(e.dino.era, e.dino.n);
    if (e.druh === 'rezim') {
      if (e.vrstva) return zapniVrstvuZHledani(e);
      // Výsledek z rejstříku načteného dřív, než rodiče téma schovali – nespustí se.
      if (skrytaAkce(e.akce)) return zobrazStav(SKRYTE_TEMA, 5000);
      if (akceDlazdice(e.akce)) zaznamenejZacatek(e.akce);
      if (e.kvizTema) return kvizTema(e.kvizTema)();
      if (e.souborMapy) return otevriStahovani(e.oblastMapy, e.souborMapy);
      return AKCE[e.akce]?.();
    }
    if (e.druh === 'obloha') return ukazNaObloze(e.cil, e.stat === 'souhvězdí');
    naDnesniZemi(); // výsledek na dnešní Zemi
    if (e.druh === 'stat' || e.druh === 'alias' || e.druh === 'anglicky') return ukazStat(e.id, { prelet: true });
    if (e.druh === 'svatek') return ukazSvatek(e.x);
    if (e.druh === 'prostredi') return ukazProstredi(e.co, e.k);
    if (e.druh === 'vyprava') {
      const v = VYPRAVY.find((x) => x.id === e.vyprava);
      if (v && vypravy) { vypravy.otevri(); vypravy.start(v); }
      return;
    }
    if (e.druh === 'lekce') return skola?.startId(e.lekce);
    if (e.druh === 'bod') return ukazBodVrstvy(e.sada, e.i);
    if (e.druh === 'okres') return ukazOkres(e);
    if (e.druh === 'souradnice') return ukazHledaneSouradnice(e);
    if (e.druh === 'cz_obec' || e.druh === 'cz_cast' || e.druh === 'osm') return ukazHledaneMisto(e);
    if (e.druh === 'kraj') {
      if (!stav.vrstvy.kraje) nastavVrstvu('kraje', true);
      ukazKraj(e.krajId);
      return priletNaRamecek(e.bbox, 8.5);
    }
    if (e.druh === 'vodopad' && !skrytaVrstva('vodopady')) {
      if (!stav.vrstvy.vodopady) nastavVrstvu('vodopady', true);
      // Než se data načtou, mohlo dítě vybrat něco jiného – pak se už nic nepřepíše.
      const volba = volbaHledani;
      const jinak = () => {
        if (volba !== volbaHledani) return;
        ukazMisto({ name: e.name, vrstva: e.druh, wiki: e.wiki, vyska: e.vyska, pv: e.pv });
        map.flyTo({ center: [e.lng, e.lat], zoom: 10, offset: posunStredu(), duration: 1800 });
      };
      return nactiVrstvu('vodopady').then(([d]) => {
        if (volba !== volbaHledani) return;
        const f = d.features.find((x) => e.wiki && x.properties.wiki === e.wiki) || d.features.find((x) => x.properties.n === e.name);
        if (!f) return jinak();
        ukazVodopad(f.properties, f.geometry.coordinates);
        map.flyTo({ center: f.geometry.coordinates, zoom: 10, offset: posunStredu(), duration: 1800 });
      }).catch(jinak);
    }
    const zoom = {
      hl: 10, hl2: 10, reg: 10, mesto: 10, vrchol: 9, vodopad: 10, jezero: 6, reka: 5, ocean: 2.2, more: 4, svetadil: 2,
      cz_mesto: 11, cz_kraj_mesto: 10.5, np: 9, chko: 9, nadrz: 10.5, nizina: 8, pohori: e.cesko ? 8 : 5, unesco: 12, zvire: 4, hrad: 13, jidlo: 4,
    }[e.druh] ?? 5;
    // Ať je hledané místo na mapě vidět, zapne se jeho vrstva.
    const vrstva = {
      reka: 'reky', jezero: 'jezera', nadrz: 'jezera', pohori: 'pohori', vrchol: 'pohori', more: 'more', ocean: 'more',
      poust: 'krajiny', krajina: 'krajiny', nizina: 'krajiny', vodopad: 'vodopady', pol: 'krajiny', proluka: 'krajiny',
      ostrov: 'ostrovy', poloostrov: 'ostrovy', mys: 'ostrovy', mesto: 'mesta', hl: 'hlavni', hl2: 'hlavni', reg: 'hlavni', svetadil: 'svetadily',
      cz_mesto: 'kraje', cz_kraj_mesto: 'kraje', np: 'chranene', chko: 'chranene', unesco: 'unesco', zvire: 'zvirata', hrad: 'hrady', jidlo: 'jidla',
    }[e.druh];
    if (vrstva && !stav.vrstvy[vrstva] && !skrytaVrstva(vrstva)) nastavVrstvu(vrstva, true);
    if (e.druh === 'unesco') ukazUnesco(e.p, [e.lng, e.lat]);
    else if (e.druh === 'zvire') ukazZvire(e.p, [e.lng, e.lat]);
    else if (e.druh === 'hrad') ukazHrad(e.p, [e.lng, e.lat]);
    else if (e.druh === 'jidlo') ukazJidlo(e.p);
    else {
      const mesto = ['hl', 'hl2', 'reg', 'mesto'].includes(e.druh);
      const czMesto = e.druh === 'cz_mesto' || e.druh === 'cz_kraj_mesto';
      ukazMisto({
        name: e.name, vrstva: mesto || czMesto ? undefined : e.druh, typ: mesto || czMesto ? e.druh : undefined, id: mesto ? e.idStatu : undefined,
        pop: e.pop, wiki: e.wiki, vyska: e.vyska, pv: e.pv, kraj: e.kraj, delka: e.delka, usti: e.usti, vrchol: e.vrchol, rozloha: e.rozloha, cesko: e.cesko,
      // Města z hledání i s bodem (jako po klepnutí do mapy) – výška, vzdálenost od domova a deník (G027).
      // Pohoří z hledání taky s bodem – kvůli výškovému profilu napříč (G032).
      }, (mesto || e.druh === 'pohori') && Number.isFinite(e.lng) && Number.isFinite(e.lat) ? [e.lng, e.lat] : null);
    }
    // Hledané místo nad kartou (na telefonu je karta dole, na počítači vlevo).
    if (e.bbox && e.bbox[2] - e.bbox[0] < 180) priletNaRamecek(e.bbox, e.cesko ? 9 : 7.5);
    else map.flyTo({ center: [e.lng, e.lat], zoom, offset: posunStredu(), duration: 1800 });
  },
});
window.globus.hledani = hledani;

// Hledané místo: značka 📍 (zmizí se zavřením karty).
let znackaHledani = null;
function oznacHledane(bod) {
  znackaHledani?.remove();
  znackaHledani = null;
  if (!bod || !map) return;
  // Vnější prvek polohuje MapLibre – vzhled (poskočení) je až na vnitřním.
  znackaHledani = new maplibregl.Marker({ element: h('div', { class: 'znacka-hledani-obal', 'aria-hidden': 'true' }, h('span', { class: 'znacka-hledani' }, '📍')), anchor: 'bottom' })
    .setLngLat(bod).addTo(map);
}
const velkePismeno = (t) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t);

// Obec, část obce nebo místo z internetu: přiblížit podle velikosti, značka a karta (okres, kraj, obyvatelé, Wikipedie).
function ukazHledaneMisto(e) {
  zastavOtaceni();
  const bod = [e.lng, e.lat];
  const zoom = e.druh === 'cz_cast' ? 13.5
    : e.druh === 'osm' ? ({ city: 11, town: 12, village: 13, hamlet: 14, suburb: 13, quarter: 13.5, neighbourhood: 14, isolated_dwelling: 15 }[e.osmTyp] ?? 12.5)
      : e.pop >= 100000 ? 10.5 : e.pop >= 10000 ? 11.5 : e.pop >= 2000 ? 12.5 : 13.5;
  // Místo nad kartou (na telefonu je karta dole, na počítači vlevo), ne pod ní.
  if (e.cesko && !stav.vrstvy.kraje) nastavVrstvu('kraje', true);
  ukazMisto({
    name: e.name, typ: e.druh, druhPopis: velkePismeno(e.druh === 'cz_obec' ? e.typObce || e.popis : e.popis), pop: e.pop, wiki: e.druh === 'cz_obec' ? e.wiki : null,
    kraj: e.kraj, okres: e.okres, obec: e.obec, obecBod: e.obecBod, mestskaCast: e.mestskaCast, adresa: e.druh === 'osm' ? e.adresa : null,
    zdroj: e.druh === 'osm' ? 'OpenStreetMap' : null, zoom,
  }, bod);
  if (e.druh === 'osm' && e.bbox && e.bbox[2] - e.bbox[0] > 0.3 && e.bbox[2] - e.bbox[0] < 180) priletNaRamecek(e.bbox, 12);
  else map.flyTo({ center: bod, zoom, offset: posunStredu(), duration: 1800 });
  oznacHledane(bod);
}
// Obec podle jména (u části obce, okresu…) – najde ji v rejstříku hledání, ať má kartu se vším.
function ukazObecPodleJmena(jmeno, bod) {
  const blizko = (x) => !bod || (Math.abs(x.lng - bod[0]) < 0.15 && Math.abs(x.lat - bod[1]) < 0.1);
  const e = (hledani.hotovo || []).find((x) => ['cz_obec', 'cz_mesto', 'cz_kraj_mesto', 'hl'].includes(x.druh) && x.name === jmeno && blizko(x));
  if (!e) return bod && priletNaBod(bod, 11);
  hledani.onVyber(e);
}
// Okres: celé území (podle jeho obcí), kraj, počet obcí a lidí, největší města (klepnutím se ukážou).
function ukazOkres(e, { prelet = true } = {}) {
  zastavOtaceni();
  if (prelet) {
    if (!stav.vrstvy.kraje) nastavVrstvu('kraje', true);
    oznacHledane(null);
  }
  const nazev = e.name.replace(/^okres /, '');
  // Stará SPZ (H005): kód okresu na značkách do roku 2001 a dnešní písmeno kraje (malý modul, načte se až tady).
  const spz = h('div', { class: 'okres-spz', hidden: true });
  import('./okresy-spz.js?v=fd36928f').then(({ SPZ_OKRESU }) => {
    const z = SPZ_OKRESU[nazev];
    if (z) spz.replaceWith(fakt('🚗 Stará SPZ', `${z[0].join(', ')} (do roku 2001)`), fakt('🚘 Dnešní SPZ', `${z[1]} – písmeno kraje (1${z[1]}2 3456)`));
  }).catch(() => {});
  otevriInfo(
    hlavicka('Okres', `Okres ${nazev}`),
    h('dl', { class: 'fakta' },
      fakt('Okresní město', h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: () => ukazObecAzBude(OKRESNI_MESTA[nazev] || nazev) }, OKRESNI_MESTA[nazev] || nazev),
        OKRESNI_MESTO_MIMO.has(nazev) ? h('small', {}, ' (leží mimo okres)') : null),
      fakt('Kraj', h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: () => ukazKrajPodleJmena(e.kraj) }, e.kraj)),
      fakt('Obcí', cislo.format(e.pocet)), fakt('Obyvatel', popisLidi(e.obyvatel)), spz),
    h('p', { class: 'nadtitul' }, 'Největší města a obce'),
    h('div', { class: 'stitky' }, ...e.mesta.map((m) => h('button', { type: 'button', class: 'stitek', onclick: () => ukazObecPodleJmena(m.name, [m.lng, m.lat]) }, m.name))),
    wikiBlok(`Okres ${nazev}`));
  if (prelet) priletNaRamecek(e.bbox, 10.5);
}
// Souřadnice z hledání: značka na místě a stát, ve kterém leží.
function ukazHledaneSouradnice(e) {
  zastavOtaceni();
  const bod = [e.lng, e.lat];
  const kde = h('dd', {}, '…');
  otevriInfo(
    hlavicka('Souřadnice', e.name),
    h('dl', { class: 'fakta' }, h('div', { class: 'siroky' }, h('dt', {}, 'Co tu je'), kde)),
    h('p', { class: 'poznamka' }, 'Zeměpisná šířka říká, jak daleko na sever nebo na jih od rovníku to je, délka jak daleko na východ nebo na západ od Greenwiche.'),
    denik?.tlacitka(e.name, bod));
  map.flyTo({ center: bod, zoom: Math.min(Math.max(map.getZoom(), 4), 8), offset: posunStredu(), duration: 1800 });
  oznacHledane(bod);
  statNaMiste(bod).then((id) => {
    const s = id && stav.info[id];
    kde.replaceChildren(s ? h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: () => ukazStat(id, { prelet: true }) }, `stát ${s.name}`) : 'moře nebo oceán (žádný stát)');
  }).catch(() => kde.replaceChildren('nevím'));
}

// ---------------------------------------------------------------- mapy ke stažení
// Hledání i okno ke stažení používají stejný katalog map.
let nactenyKatalogMap;
function katalogMap() {
  nactenyKatalogMap ||= fetch(`mapy/katalog.json${VERZE_DAT}`).then((r) => {
    if (!r.ok) throw new Error(`Katalog map: ${r.status}`);
    return r.json();
  }).catch((e) => { nactenyKatalogMap = null; throw e; });
  return nactenyKatalogMap;
}
const apiStahovani = () => ({ map, katalogMap, cislo1, zastavOtaceni, oblasti: OBLASTI, zoomCeleZeme, ceskoBbox: CESKO_BBOX });
function otevriStahovani(slozka, soubor) {
  return import('./stahovani.js?v=fd36928f').then((m) => m.otevriStahovani(apiStahovani(), slozka, soubor));
}
function otevriMapyKeStazeni() {
  return import('./stahovani.js?v=fd36928f').then((m) => m.otevriMapyKeStazeni(apiStahovani()));
}

// ---------------------------------------------------------------- vlastní mapa k tisku
// Modul tisku (i s knihovnou d3) se načte až při prvním otevření – start glóbu tak nezdržuje.
let tiskP = null;
function otevriTisk(predvolby = null) {
  if (!map) return;
  zastavOtaceni();
  naDnesniZemi();
  tiskP ||= import('./tisk.js?v=fd36928f').then(({ Tisk }) => {
    window.globus.tisk = new Tisk({ map, info: () => stav.info, cesko: nactiCesko });
    return window.globus.tisk;
  }).catch((e) => {
    tiskP = null;
    console.warn('tisk', e);
    zobrazStav('Tisk se nepodařilo načíst – zkontroluj připojení k internetu.', 5000);
    return null;
  });
  // Předvolby (J038) – třeba mapa Evropy s názvy: nastaví se před otevřením, zbytek si rodič upraví v okně.
  tiskP.then((t) => { if (t && predvolby && !(predvolby instanceof Event)) Object.assign(t.volby, predvolby); t?.otevri(); });
}
$('#tisk-hotove').addEventListener('click', () => {
  $('#tisk').close();
  otevriMapyKeStazeni();
});
$('#stahovani-vlastni').addEventListener('click', () => {
  $('#stahovani').close();
  otevriTisk();
});

// ---------------------------------------------------------------- kvíz
// Během kvízu: politická mapa bez jakýchkoli názvů + jen vrstvy, na které se v tématu kliká.
const KVIZ_VRSTVY = {
  staty: [], vlajky: [], more: [],
  mesta: ['hlavni-body'],
  reky: ['reky-cary', 'cz-reky-1'],
  pohori: ['pohori-plochy', 'pohori-plochy-cz', 'cz-pohori-pasy'],
  cz_kraje: ['cz-kraje-plocha', 'cz-kraje-hranice', 'cz-reky-1'],
  cz_mesta: ['cz-kraje-hranice', 'cz-mesta-body', 'cz-reky-1'],
  cz_reky: ['cz-reky-1', 'cz-reky-2', 'cz-kraje-hranice'],
  cz_pohori: ['cz-pohori-pasy', 'cz-reky-1', 'cz-kraje-hranice'],
  krajiny: ['biomy-plochy'], foto: [], rekordy: [], cz_rekordy: ['cz-kraje-hranice', 'cz-reky-1'],
  souboj: ['staty-popisky-1', 'staty-popisky-2', 'staty-popisky-3', 'staty-popisky-4', 'cz-kraje-popisky'], souradnice: ['sit-cary', 'sit-hlavni', 'sit-popisky'], cz_hrady: ['cz-kraje-hranice'], dinosauri: [],
  siluety: [], hymny: [], stopy: [], jidla: [], anglicky: [], svatky: [], sousede: [], jazyky: [], satelit: [],
};
const KVIZ_SKRYT = ['pas-objevene', 'znalosti-plochy', 'tema-plochy', 'mesta-body', 'hlavni2-body', 'cz-mesta-body-male', 'cz-chranene-plochy', 'cz-chranene-obrys', 'pohori-plochy', 'pohori-plochy-cz', 'cz-pohori-pasy',
  'reky-cary', 'cz-reky-1', 'cz-reky-2', 'cz-reky-3', 'cz-kraje-plocha', 'cz-kraje-hranice', 'cz-mesta-body', 'hlavni-body', 'svetadily-barvy',
  'biomy-plochy', 'pasy-plochy', 'noc', 'zemetreseni', 'zare', 'iss-draha', 'vodopady-body'];
const kviz = new Kviz({
  map,
  vek,
  onZnalost: (id, z) => { if (map && stav.vrstvy.znalosti) map.setFeatureState({ source: 'staty', id }, { znalost: urovenZnalosti(z) }); },
  onOdpoved: (ok) => { zapisAktivitu('otazky'); if (ok) zapisAktivitu('spravne'); },
  onVysledekUkolu: (v) => import('./rodice-nastroje.js?v=fd36928f').then((m) => m.odkazVysledku(v)),
  onRychle: (n) => { if (n >= 10) pas?.hra('rychle'); },
  coDal: (tema) => coDal('kviz', tema),
  info: () => stav.info,
  pozdrav: (id) => pozdravStatu(stav.info[id]),
  data,
  cesko: nactiCesko,
  oblasti: OBLASTI,
  zoomCeleZeme,
  zoomProSirku,
  priletNa: priletNaStat,
  priletNaRamecek,
  posun: posunStredu,
  souhrn: wikiSouhrn,
  ukazPravek: (ma, dinosaurus) => ukazPravek(ma, dinosaurus),
  planety: PLANETY,
  onSpravne(tema, cil) {
    if (['staty', 'vlajky', 'siluety', 'hymny', 'stopy'].includes(tema)) pas?.stat(cil.id, 2);
    if (tema === 'mesta') pas?.stat(cil.a3, 2);
    if (tema === 'cz_kraje') pas?.kraj(cil.id);
    if (tema === 'foto') pas?.trefa('foto');
    if (tema === 'rekordy' || tema === 'cz_rekordy') pas?.trefa('rekordy');
  },
  onKonec: (hvezdy, tema) => pas?.kviz(hvezdy, tema),
  zapni(tema) {
    skladackaHra?.ukonci();
    hledackaHra?.ukonci();
    if (souboj?.aktivni) souboj.zavri();
    zapniRezimKvizu(tema);
  },
  vypni: () => vypniRezimKvizu(),
});
window.globus.kviz = kviz;

// ---------------------------------------------------------------- výška panelů vlevo (počítač)
// Karta, kvíz, výprava, škola, hry i Souboj začínají hned pod hlavičkou a sahají až ke spodní liště tlačítek
// (dřív pevně 196 px shora a 125 px zdola – na MacBooku Air s Dockem zbylo na otázku jen ~400 px a rolovalo se).
// Volá se i hned po přepnutí režimu hry (ResizeObserver by to doručil až o snímek později – panel by poskočil).
function zmerOznameni() {
  const vyska = document.getElementById('oznameni')?.offsetHeight || 0;
  document.documentElement.style.setProperty('--misto-oznameni', `${vyska ? vyska + 8 : 0}px`);
}
function zmerPanely() {
  const hlavicka = document.querySelector('header.hlavicka');
  if (!hlavicka) return;
  const r = document.querySelector('.akce')?.getBoundingClientRect();
  const meritko = document.querySelector('.maplibregl-ctrl-bottom-left')?.offsetHeight || 0;
  const radio = document.getElementById('radio-prehravac');
  const vyskaRadia = radio && innerWidth <= 899 && getComputedStyle(radio).bottom !== 'auto' ? radio.offsetHeight : 0;
  const poloha = hlavicka.getBoundingClientRect();
  const podHledanim = Math.round(poloha.bottom + 8);
  const pomucky = document.querySelector('.mapove-pomucky').getBoundingClientRect();
  const podPomuckami = pomucky.height && pomucky.left < poloha.right ? pomucky.bottom + 6 : 0;
  const koren = document.documentElement.style;
  koren.setProperty('--za-hlavickou', `${Math.ceil(poloha.right)}px`);
  koren.setProperty('--pod-hledanim', `${podHledanim}px`);
  koren.setProperty('--pod-hlavickou', `${Math.ceil(Math.max(podHledanim, podPomuckami))}px`);
  koren.setProperty('--nad-listou', `${r?.height ? Math.round(innerHeight - r.top + 8) : 20}px`);
  zmerOznameni();
  koren.setProperty('--vyska-meritka', `${meritko}px`);
  koren.setProperty('--misto-radia', `${vyskaRadia ? vyskaRadia + 6 : 0}px`);
}
if ('ResizeObserver' in window) {
  // Zápis rozměrů do CSS může změnit i výšku právě měřeného listu.
  // Dokonči ho v dalším snímku, aby WebKit při přepnutí z mapy neztratil změnu.
  const ro = new ResizeObserver(() => requestAnimationFrame(zmerPanely));
  for (const el of document.querySelectorAll('header.hlavicka, .akce, .mapove-pomucky, #radio-prehravac, .maplibregl-ctrl-bottom-left')) ro.observe(el);
  // Rezerva ovlivňuje okolní panely, nikoli výšku oznámení. Nastav ji hned
  // před vykreslením, jinak na telefonu první snímek překryje začátek Listu.
  const oznameni = document.getElementById('oznameni');
  if (oznameni) new ResizeObserver(zmerOznameni).observe(oznameni);
}
addEventListener('resize', zmerPanely);
// Otočení iPadu (B039): karta zůstane otevřená a po přeskládání textu (jiná šířka) se vrátí na stejné místo – poměrně
// k délce karty, ať dítě nemusí hledat, kde četlo.
{
  const karta = document.getElementById('info');
  let pomer = 0;
  karta?.addEventListener('scroll', () => { pomer = karta.scrollTop / Math.max(1, karta.scrollHeight - karta.clientHeight); }, { passive: true });
  let ceka = 0;
  addEventListener('resize', () => {
    if (!karta || karta.hidden || !pomer || ceka) return;
    ceka = requestAnimationFrame(() => { ceka = 0; karta.scrollTop = Math.round(pomer * (karta.scrollHeight - karta.clientHeight)); });
  });
}
zmerPanely();
if (map) sledujVyrezMapy(map);

// ---------------------------------------------------------------- režim kvízu (i pro skládačku)
// Politická mapa bez popisků, jen hranice a vrstvy potřebné pro dané téma; po skončení se vše vrátí.
function zapniRezimKvizu(tema, { hra = false } = {}) {
  skola?.zavri();
  // Během kvízu a hry se glóbus omylem neotočí (dvěma prsty ani pravým tlačítkem) – jen posouvá a přibližuje.
  map.dragRotate.disable();
  map.touchZoomRotate.disableRotation();
  if (stav.vrstvy.noc) nastavVrstvu('noc', false, false);
  if (pravek?.otevreno) nastavVrstvu('pravek', false, false);
  if (planety?.otevreno) nastavVrstvu('planety', false, false);
  if (dejiny?.otevreno) nastavVrstvu('dejiny', false, false);
  if (!predKvizem) {
    // Viditelnost popisků (i pomocných – měření, porovnání, mapy minulosti) – po kvízu se vrátí přesně tak.
    predKvizem = {
      podklad: stav.podklad,
      symboly: Object.fromEntries(map.getStyle().layers.filter((l) => l.type === 'symbol').map((l) => [l.id, map.getLayoutProperty(l.id, 'visibility') ?? 'visible'])),
    };
    zastavOtaceni();
    zavriInfo();
    vypravy?.zavri();
    predKvizem.kamera = kameraTed();
    ukonciUkolNaMape();
    porovnani?.zrus();
    ukazPorovnani(false);
    const input = $('#hledat');
    input.disabled = true;
    input.dataset.placeholder = input.placeholder;
    // Krátký text – na telefonu se delší „Během kvízu se nehledá“ do pole nevešel.
    input.placeholder = hra ? 'Hledat po hře 😉' : 'Hledat po kvízu 😉';
    // Na počítači se hlavička zúží na řádek s logem (hledání je vypnuté) – panel hry/kvízu tak začne výš.
    document.body.classList.add('rezim-hry');
    zmerPanely();
  }
  obnovLegendu();
  // Satelitní hádanka se hraje na satelitních snímcích (bez názvů a hranic), ostatní kvízy na politické mapě.
  nastavPodklad(tema === 'satelit' ? 'satelit' : 'politicka', false);
  const vidim = (l, zap) => { if (map.getLayer(l)) map.setLayoutProperty(l, 'visibility', zap ? 'visible' : 'none'); };
  for (const l of map.getStyle().layers) if (l.type === 'symbol' && !l.id.startsWith('podrobna-')) vidim(l.id, false);
  for (const l of KVIZ_SKRYT) vidim(l, false);
  // V kvízu jsou tečky hlavních měst odpovědi. Musí jít vybrat i na celé Zemi.
  if (tema === 'mesta') map.setLayerZoomRange('hlavni-body', 0, 24);
  for (const l of KVIZ_VRSTVY[tema] || []) vidim(l, true);
  vidim('hranice', tema !== 'satelit');
  if (tema.startsWith('cz_') || tema === 'reky' || tema === 'pohori') nactiCesko().catch(() => {});
  // Krajiny v kvízu jednou barvou – jinak by se hádalo podle barev, ne podle polohy.
  map.setPaintProperty('biomy-plochy', 'fill-color', tema === 'krajiny' ? '#e3d6b8' : ['get', 'barva']);
  map.setPaintProperty('biomy-plochy', 'fill-opacity', tema === 'krajiny' ? 0.9 : BIOMY_PRUHLEDNOST);
  if (tema === 'krajiny') nactiVrstvu('biomy').catch(() => zobrazStav('Krajiny se nepodařilo načíst.', 4000));
  obnovVlajky();
}
function vypniRezimKvizu() {
  if (!predKvizem) return;
  gestaNaMape(map, !!pristupnost().bezGest);
  const puvodni = predKvizem;
  predKvizem = null;
  map.setLayerZoomRange('hlavni-body', ZOOM_HLAVNICH_MEST, 24);
  for (const [l, v] of Object.entries(puvodni.symboly || {})) if (map.getLayer(l)) map.setLayoutProperty(l, 'visibility', v);
  map.setPaintProperty('biomy-plochy', 'fill-color', ['get', 'barva']);
  map.setPaintProperty('biomy-plochy', 'fill-opacity', BIOMY_PRUHLEDNOST);
  nastavPodklad(puvodni.podklad, false);
  for (const v of Object.values(VRSTVA)) {
    if (v.vrstvy) for (const l of v.vrstvy) if (map.getLayer(l)) map.setLayoutProperty(l, 'visibility', stav.vrstvy[v.id] ? 'visible' : 'none');
  }
  const input = $('#hledat');
  input.disabled = false;
  input.placeholder = input.dataset.placeholder || input.placeholder;
  document.body.classList.remove('rezim-hry');
  zmerPanely();
  obnovTema();
  obnovVlajky();
  vratKameru(puvodni.kamera);
  obnovLegendu();
}

// ---------------------------------------------------------------- hry: pexeso, kvarteto, skládačka
// Hry (hry.js) se načtou až při prvním otevření (A004) – start glóbu nemusí zpracovat skript, který dítě hned nepotřebuje.
let hry = null;
let hryP = null;
function nactiHry() {
  hryP ||= import('./hry.js?v=fd36928f').then(({ Hry, SkladackaHra }) => {
    vytvorHry(Hry, SkladackaHra);
    return hry;
  }).catch((e) => {
    hryP = null;
    sluzbaNejde('Hry');
    throw e;
  });
  return hryP;
}
window.globus.nactiHry = nactiHry;
const otevriHru = (co) => nactiHry().then((x) => x.otevri(co)).catch(() => {});
const skladackaMapa = map ? new Skladacka(map, { onPust: (stred) => skladackaHra?.pustil(stred) }) : null;
function vytvorHry(Hry, SkladackaHra) {
hry = new Hry({
  info: () => stav.info,
  jidla: () => data('jidla.json'),
  onSkladacka: (oblast) => skladackaHra?.start(oblast),
  onVyhra: (hra) => pas?.hra?.(hra),
  data,
});
window.globus.hry = hry;
skladackaHra = map ? new SkladackaHra({
  map,
  presun: skladackaMapa,
  info: () => stav.info,
  data,
  cesko: nactiCesko,
  zapni(cesko) {
    if (kviz.otevreny) kviz.zavri();
    if (souboj?.aktivni) souboj.zavri();
    zapniRezimKvizu(cesko ? 'cz_kraje' : 'staty', { hra: true });
    for (const l of ['skladacka-popisky', 'skladacka-popisek']) map.setLayoutProperty(l, 'visibility', 'visible');
  },
  vypni: () => vypniRezimKvizu(),
  ramecek: (bbox, maxZoom) => priletNaRamecek(bbox, maxZoom),
  zapis: (oblast, v) => {
    const text = hry.zapisSkladacku(oblast, v);
    pas?.hra?.('skladacka');
    return text;
  },
  onMenu: () => hry.otevri('skladacka'),
}) : null;
window.globus.skladacka = skladackaHra;
}
// ⚔️ Souboj o mapu: hra o území (proti počítači nebo 2–4 hráči) – mapa bez rušivých popisků jako v kvízu.
// Souboj o mapu (největší modul, 110 kB) se načte až při prvním otevření – start glóbu je rychlejší.
let souboj = null;
let soubojP = null;
function nactiSouboj() {
  if (!map) return Promise.resolve(null);
  soubojP ||= Promise.all([import('./souboj.js?v=fd36928f'), nactiHry()]).then(([{ Souboj }]) => {
    souboj = vytvorSouboj(Souboj);
    window.globus.souboj = souboj;
    return souboj;
  }).catch((e) => {
    soubojP = null;
    sluzbaNejde('Souboj o mapu');
    throw e;
  });
  return soubojP;
}
window.globus.nactiSouboj = nactiSouboj;
const otevriSouboj = () => nactiSouboj().then((s) => s?.otevri()).catch(() => {});
const vytvorSouboj = (Souboj) => new Souboj({
  map, info: () => stav.info, data, cesko: nactiCesko, oblasti: OBLASTI, zoomCeleZeme, zoomProSirku, posun: posunStredu, priletNaRamecek,
  zapni() {
    skladackaHra?.ukonci();
    hledackaHra?.ukonci();
    if (kviz.otevreny) kviz.zavri();
    zapniRezimKvizu('souboj', { hra: true });
  },
  vypni: () => vypniRezimKvizu(),
  onKonec(v) {
    hry.zapisSouboj(v);
    if (!v.clovekVyhral || !v.protiPocitaci) return;
    pas?.hra?.('souboj');
    pas?.hra?.(`souboj-${v.mapa}`);
  },
  statistika: () => hry.statistikaSouboje(),
  lekce: (id) => lekceId(id)(),
  kviz: (tema, oblast) => kvizTema(tema, oblast)(),
});

// Minihry se zvířaty a se státy (dávka 536) – data se načtou, až když se hra spustí. V režimu Předškolák jsou hry
// jednodušší: méně domečků a misek, dvě zvířata v závodě, jen zvířata, která malé děti znají, a velké obrázky (K257).
function minihraZvirat(hra) {
  return Promise.all([import('./minihry.js?v=fd36928f'), data('zvirata.json'), import('./velikosti-zvirat.js?v=fd36928f')]).then(([m, zvirata, vel]) => {
    window.globus.minihry = m;
    return m.hraZvirat(hra, { zvirata, vel, vek: vek(), maly: document.body.classList.contains('predskolak') });
  });
}
function minihraStatu(hra) {
  return Promise.all([import('./minihry.js?v=fd36928f'), import('./historie-statu.js?v=fd36928f'), import('./kvizy-vrstvy.js?v=fd36928f')]).then(([m, hs, kv]) => {
    window.globus.minihry = m;
    return m.hraStatu(hra, { info: stav.info, historie: hs.HISTORIE_STATU, ostrovy: hs.OSTROVY_STATU, rokSamostatnosti: kv.rokSamostatnosti,
      vnitrozemske: VNITROZEMSKE, kaspicke: U_KASPICKEHO, vek: vek() });
  });
}

// ---------------------------------------------------------------- nápověda a novinky
// Listy k tisku (dávka 540, K201–K229): pracovní listy, plakáty a kartičky z dat glóbu – každý na A4, úkoly s klíčem.
const zvirataVidena = () => { try { return new Set(JSON.parse(localStorage.getItem('globus-zvirata-videl') || '[]')); } catch { return new Set(); } };
const sady2 = () => import('./sady2.js?v=fd36928f').then((m) => m.SADY2);
const LISTY_K_TISKU = {
  tiskZvirataProstredi: (tl) => data('zvirata.json').then((d) => tl.htmlZvirataProstredi(d, PROSTREDI_ZVIRAT)),
  tiskCoJi: (tl) => Promise.all([data('zvirata.json'), import('./velikosti-zvirat.js?v=fd36928f')]).then(([d, vel]) => tl.htmlCoJi(d, vel.DRUH_POTRAVY)),
  tiskKarticekZvirat: (tl) => Promise.all([data('zvirata.json'), import('./velikosti-zvirat.js?v=fd36928f')]).then(([d, vel]) => tl.htmlKarticekZvirat(d, PROSTREDI_ZVIRAT, vel)),
  tiskPlakatuZvirat: (tl) => data('zvirata.json').then((d) => tl.htmlPlakatuZvirat(d, PROSTREDI_ZVIRAT)),
  tiskSbirkyZvirat: (tl) => data('zvirata.json').then((d) => tl.htmlSbirkyZvirat(d, zvirataVidena(), PROSTREDI_ZVIRAT)),
  tiskRostlinCeska: (tl) => sady2().then((s) => tl.htmlPlakatuRostlin(s.rostlinyCesko)),
  tiskGejziru: (tl) => sady2().then((s) => tl.htmlPlakatuGejziru(s.gejziry)),
  tiskOkresu: (tl) => data('cesko_okresy.json').then((d) => tl.htmlSlepeMapyOkresu(d)),
  tiskKarticekSpz: () => import('./karticky.js?v=fd36928f').then((m) => m.htmlKarticekDruhu({ info: stav.info, druh: 'spz', data })),
  tiskTrojmezi: (tl) => Promise.all([data('cesko_obrys.json'), sady2()]).then(([obrys, s]) => tl.htmlTrojmeziCeska(obrys, s.trojmezi.body)),
  tiskSportu: (tl) => sady2().then((s) => tl.htmlOdkudSporty(s.sporty.body, s.hracky.body)),
  tiskMoreStatu: (tl) => import('./historie-statu.js?v=fd36928f').then((m) => tl.htmlMoreStatu(stav.info, VNITROZEMSKE, m.OSTROVY_STATU)),
  tiskHodin: (tl) => tl.htmlHodin(),
  // Vlajky kontinentů k vybarvení: černobílé obrysy bez názvů barev, barevný klíč pro rodiče na konci.
  tiskVlajekEvropa: (tl) => tl.htmlVlajekKVybarveni(stav.info, 'evropa'),
  tiskVlajekAsie: (tl) => tl.htmlVlajekKVybarveni(stav.info, 'asie'),
  tiskVlajekAfrika: (tl) => tl.htmlVlajekKVybarveni(stav.info, 'afrika'),
  tiskVlajekSevAmerika: (tl) => tl.htmlVlajekKVybarveni(stav.info, 'severni_amerika'),
  tiskVlajekJizAmerika: (tl) => tl.htmlVlajekKVybarveni(stav.info, 'jizni_amerika'),
  tiskVlajekOceanie: (tl) => tl.htmlVlajekKVybarveni(stav.info, 'oceanie'),
  // Testy s klíčem pro učitele (K208, K233): otázky z rychlých kvízů glóbu, každý vytištěný test je jiný.
  tiskTestHistorie: (tl) => testZRychlych(tl, '📜 Test: krátká historie států', 'O kterém státě je řeč a od kdy je samostatný? Zaškrtni správnou odpověď.', ['historieStatu', 'vznikStatu']),
  tiskTestZvirat: (tl) => testZRychlych(tl, '🐾 Test: zvířata světa', 'Kde zvířata žijí, co jedí a které je větší? Zaškrtni správnou odpověď.',
    ['prostrediZvirat', 'zvireStatu', 'potravaZvirat', 'velikostZvirat']),
  tiskTestRostlin: (tl) => testZRychlych(tl, '🌱 Test: rostliny světa a Česka', 'Kde rostliny rostou a kdy kvetou? Zaškrtni správnou odpověď.', ['rostlinySveta', 'rostlinyCeska', 'kdyKvete']),
  tiskMehoOkresu: (tl) => data('cesko_okresy.json').then((d) => tl.htmlMehoOkresu(mujOkres(d))),
};
async function testZRychlych(tl, titulek, uvod, klice, pocet = 12) {
  const sady = await Promise.all(klice.map((k) => dataRychlehoKvizu(k).then(([m, d]) => m.RYCHLE_KVIZY[k][1](d) || []).catch(() => [])));
  const otazky = [];
  for (let i = 0; otazky.length < pocet && i < pocet * 4; i += 1) {
    const o = sady[i % sady.length].shift();
    // Na papír jen otázky s textovou odpovědí (bez obrázků vlajek a fotek).
    if (o?.q && o.a != null && !o.vlajky && !o.obrazek && !otazky.some((x) => x.q === o.q)) otazky.push({ q: String(o.q), a: String(o.a), moznosti: o.moznosti?.map(String) });
  }
  return tl.htmlTestuSKlicem(titulek, uvod, otazky);
}
// Můj okres (K161): okres, kde leží domov z deníku, sousední okresy (společná hranice) a okresní město z vrstvy Okresy.
function mujOkres(d) {
  const domov = denik?.mista?.find((x) => x.druh === 'domov')?.bod;
  const plochy = d.features.filter((f) => f.properties.km2 && f.geometry);
  const okres = domov ? plochy.find((f) => vGeometrii(f.geometry, domov)) : null;
  if (!okres) return {};
  const vrcholy = (f) => new Set((f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates)
    .flatMap((p) => p[0].map(([x, y]) => `${x.toFixed(4)},${y.toFixed(4)}`)));
  const moje = vrcholy(okres);
  const sousede = plochy.filter((f) => f !== okres && [...vrcholy(f)].filter((v) => moje.has(v)).length >= 2);
  const mestoNazev = okres.properties.praha ? 'Praha' : OKRESNI_MESTA[okres.properties.n] || okres.properties.n;
  const mesto = d.features.find((f) => f.properties.vrstva === 'mesto' && f.properties.n === mestoNazev);
  return { okres, sousede, domov, mesto: mesto?.geometry.coordinates || null, mestoNazev };
}
const htmlListu = (klic) => import('./tisk-listy.js?v=fd36928f').then((tl) => LISTY_K_TISKU[klic](tl));
window.globus.htmlListu = htmlListu; // pro testy: HTML listu bez tisku
function tiskListu(klic) {
  return Promise.all([htmlListu(klic), import('./tisk-kraje.js?v=fd36928f')])
    .then(([html, tk]) => { window.globus.posledniTiskListu = klic; tk.tiskniHtml(html); })
    .catch((e) => {
      console.warn('list k tisku', e);
      zobrazStav('List k tisku se nepodařilo připravit – zkontroluj připojení k internetu.', 5000);
    });
}

// Tlačítka „Vyzkoušet“ v nápovědě – co otevřít.
// Prohlídka za minutu (dávka 562, assets/prohlidka.js): načte se až na přání.
let prohlidkaModul = null;
function spustProhlidku() {
  // Prohlídka spuštěná jinudy (hlas, hledání, Nastavení a pomoc) vyřídí i nabídku na novém zařízení.
  zavriUvitani?.();
  prohlidkaModul ||= import('./prohlidka.js?v=fd36928f');
  return prohlidkaModul.then((m) => m.spustProhlidku({
    mapa: () => map,
    listOtevreny: () => !!ovladani?.otevreny,
    otevriList: (domov) => ovladani?.otevri(domov, { naGlobu: true }),
    mapaGlobusu: () => ovladani?.mapaGlobusu || null,
    otevriMapu: () => ovladani?.mapa(),
  }));
}

// Nabídka prohlídky na novém zařízení neblokuje ostatní ovládání ani otáčení glóbu.
// Schová se, dokud je otevřený List, karta nebo výsledky hledání (CSS), a vrátí se po jejich zavření.
let zavriUvitani = null;
function ukazUvitani() {
  if (document.querySelector('.uvitani, .prohlidka')) return;
  const text = 'Za minutu ti ukážu, jak najít místa, mapy a hry.';
  const konec = () => {
    zavriUvitani = null;
    try { localStorage.setItem('globus-uvitani', 'hotovo'); } catch { /* soukromé okno */ }
    karta.remove();
  };
  // Esc zavře nabídku, jen když je fokus v ní – Esc v hledání, oknech nebo na glóbu patří jim.
  const naEsc = (e) => {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    konec();
  };
  const ano = h('button', { type: 'button', class: 'tlacitko-start uvitani-ano', onclick: () => { konec(); spustProhlidku(); } }, 'Ukaž mi to');
  const karta = h('div', { class: 'uvitani', role: 'dialog', 'aria-modal': 'false', 'aria-labelledby': 'uvitani-nadpis', 'aria-describedby': 'uvitani-text' },
    h('div', { class: 'uvitani-hlava' },
      ikonaSvg('mapa', 34),
      h('h2', { id: 'uvitani-nadpis', class: 'uvitani-nadpis' }, 'Vítej v Glóbusu!'),
      tlacitkoHlas(h, () => `Vítej v Glóbusu! ${text}`, 'Přečíst'),
      h('button', { type: 'button', class: 'zavrit', 'aria-label': 'Přeskočit', title: 'Přeskočit', onclick: konec }, '×')),
    h('p', { id: 'uvitani-text', class: 'uvitani-text' }, text),
    h('div', { class: 'uvitani-tlacitka' }, ano, h('button', { type: 'button', class: 'tlacitko-sekundarni uvitani-ne', onclick: konec }, 'Přeskočit')));
  karta.addEventListener('keydown', naEsc);
  document.body.append(karta);
  zavriUvitani = konec;
  // Fokus jen když ho nic jiného nemá (rozepsané hledání se nepřeruší).
  if (document.activeElement === document.body || !document.activeElement) ano.focus({ preventScroll: true });
  ctiSam(`Vítej v Glóbusu! ${text}`);
}

async function pristatTady(bod, smer, zaberMapy) {
  if (skrytaAkce('zivaPlaneta')) return;
  zastavOtaceni();
  map?.stop();
  const chyba = () => oznam('Živá planeta se nenačetla. Zkontroluj připojení a zkus to znovu.', 5000);
  try {
    const [hra, avatar] = await Promise.all([import('./planeta/hra.js?v=fd36928f'), import('./avatar.js?v=fd36928f')]);
    const zaber = await zaberMapy?.();
    if (skrytaAkce('zivaPlaneta')) return;
    hra.otevri({
      bod, smer, zaber, chyba, ikona: avatar.nastaveni().ikona, denik, pas, uspora: usporny(),
      bezPohybu: pristupnost().bezAnimaci || matchMedia('(prefers-reduced-motion: reduce)').matches,
      internet: () => !skryto('internet'), odkazy: () => !bezOdkazu(), povoleno: () => !skrytaAkce('zivaPlaneta'),
      nazevStatu: (id) => stav.info[id]?.name, navrat: zpetZPlanety,
    });
  } catch {
    chyba();
  }
}
// Po návratu ze Živé planety je glóbus nad místem, kam cesta vedla, a značka Přistát tady přímo na něm.
// Rozehranou hru, kvíz nebo mapu minulosti nechá být, tam se značka neukazuje.
function zpetZPlanety({ bod, smer }) {
  if (!map || !lzePristat()) return;
  // Karta Vybrané místo, ze které se přistávalo, popíše nové místo. Vymění se, tlačítko Zpět k ní nevede.
  if (!info.hidden && kartaMista && info.contains(kartaMista)) {
    obsahKarty = [];
    ukazKdeJsem(bod, { misto: true, smer, prelet: false });
  } else oznacMisto(bod, { misto: true, smer });
  posunStredu(); // na telefonu srovná střed mapy mezi otevřené panely
  const stred = map.getCenter(), zoom = map.getZoom(), { clientWidth, clientHeight } = map.getContainer();
  const cil = zoomNavratu(zoom, vzdalenost(stred.wrap().toArray(), bod) * 1000, bod[1], Math.min(clientWidth, clientHeight), navigator.onLine !== false);
  const [a, b] = [map.project(stred), map.project(bod)];
  if (cil === zoom && Math.hypot(a.x - b.x, a.y - b.y) < 2) return;
  map.flyTo({ center: bod, zoom: cil, duration: delkaPreletu(1500) });
}

const AKCE = {
  zivaPlaneta: () => pristatTady(),
  hledani: () => { zavriInfo(); $('#hledat').focus(); },
  // Zapnout „Čti mi nahlas“ (z nápovědy a novinek).
  cteni: () => { if (!ctiNahlas()) prepniCteni(); else mluv('Čtení nahlas už je zapnuté. Vypneš ho tlačítkem nahoře.'); },
  vypravy: () => otevriVypravy(),
  cesta: () => otevriCestu(),
  kdeJsem: () => kdeJsem(),
  vrstvy: () => otevriVrstvy(),
  // Rádia světa: zapnout vrstvu a pustit náhodné rádio (klepnutí = gesto uživatele, takže může hrát).
  radia: () => {
    nastavVrstvu('radia', true, true, true);
    radia?.nahodne().catch(() => zobrazStav('Seznam rádií se nepodařilo načíst – zkontroluj připojení k internetu.', 5000));
  },
  // Tematická mapa s vlajkami (z novinek): otevřít Vrstvy a vybrat počet obyvatel.
  temaVlajky: () => {
    ovladani?.otevri('vrstvy:barvy');
    const vyber = $('#tema-vyber');
    if (vyber && (!stav.tema || stav.tema === 'zadne')) {
      vyber.value = 'obyvatel';
      nastavTema('obyvatel');
    }
    vyber?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  },
  skola: () => { if (skola && !skola.otevreno) skola.otevri(); },
  den: () => otevriOtazkuDne(),
  kviz: () => { if (map && !kviz.otevreny) kviz.otevri(); },
  kvizAnglicky: () => {
    if (!map) return;
    kviz.nastaveni.tema = 'anglicky';
    if (kviz.otevreny) kviz.ukazNastaveni(); else kviz.otevri();
  },
  kvizSvatky: () => {
    if (!map) return;
    kviz.nastaveni.tema = 'svatky';
    if (kviz.otevreny) kviz.ukazNastaveni(); else kviz.otevri();
  },
  kvizSatelit: () => {
    if (!map) return;
    kviz.nastaveni.tema = 'satelit';
    if (kviz.otevreny) kviz.ukazNastaveni(); else kviz.otevri();
  },
  kvizSousede: () => {
    if (!map) return;
    kviz.nastaveni.tema = 'sousede';
    if (kviz.otevreny) kviz.ukazNastaveni(); else kviz.otevri();
  },
  vypravaHrady: () => {
    const v = VYPRAVY.find((x) => x.id === 'hrady');
    if (!v || !vypravy) return;
    vypravy.otevri();
    vypravy.start(v);
  },
  hry: () => ovladani?.otevri('skupina:hry'),
  pexeso: () => otevriHru('pexeso'),
  kvarteto: () => otevriHru('kvarteto'),
  skladacka: () => otevriHru('skladacka'),
  dejiny: () => nastavVrstvu('dejiny', true),
  pravek: () => nastavVrstvu('pravek', true),
  planety: () => nastavVrstvu('planety', true),
  vesmir: () => doVesmiru('zeme'),
  hvezdy: () => doVesmiruNa('blizke'),
  kapka: () => pustKapku(),
  // Obrázek „Moje objevené státy“ (J062): plochá mapa světa se zelenými státy z pasu, uloží se s rámečkem a počtem.
  obrazekObjevenych: async () => {
    if (!map) return null;
    naDnesniZemi();
    zastavOtaceni();
    zobrazStav('📸 Kreslím mapu tvých států…');
    const kamera = kameraTed();
    const bylo = !!stav.vrstvy.objevene;
    if (!bylo) nastavVrstvu('objevene', true);
    // Na obrázku sytější zelená, ať jsou objevené státy vidět i přes satelitní podklad.
    const pruhlednost = map.getPaintProperty('pas-objevene', 'fill-opacity');
    map.setPaintProperty('pas-objevene', 'fill-opacity', ['case', ['boolean', ['feature-state', 'objeveno'], false], 0.72, 0]);
    map.setProjection({ type: 'mercator' });
    // Celý svět na šířku plátna (při zoomu 0 má svět 512 px).
    map.jumpTo({ center: [12, 22], zoom: Math.max(0, Math.log2(map.getContainer().clientWidth / 512)), pitch: 0, bearing: 0 });
    await new Promise((ok) => { const t = setTimeout(ok, 8000); map.once('idle', () => { clearTimeout(t); ok(); }); });
    const url = await import('./zabava3.js?v=fd36928f').then((m) => m.snimekGlobu(map, `Moje objevené státy: ${pas.souhrn().staty}`)).catch(() => null);
    map.setProjection({ type: 'globe' });
    map.setPaintProperty('pas-objevene', 'fill-opacity', pruhlednost);
    if (!bylo) nastavVrstvu('objevene', false);
    vratKameru(kamera);
    zobrazStav(url ? '📸 Obrázek mých států je uložený.' : '📸 Obrázek se nepodařilo uložit.', 5000);
    return url;
  },
  seznamStatu: () => import('./zabava3.js?v=fd36928f').then((m) => { window.globus.poslednySeznamStatu = m.otevriSeznamStatu({ info: stav.info, objevene: pas.d.staty, ukaz: (id) => { document.getElementById('seznam-statu')?.close(); ukazStat(id, { prelet: true }); } }); }),
  snimekGlobu: () => { if (!map) return; zobrazStav('📸 Ukládám obrázek glóbu…'); import('./zabava3.js?v=fd36928f').then((m) => m.snimekGlobu(map)).then((url) => zobrazStav(url ? '📸 Obrázek glóbu je uložený ve Stažených souborech.' : '😕 Obrázek se nepodařilo uložit.', 6000)); },
  sbirkaZvirat: () => Promise.all([import('./zabava3.js?v=fd36928f'), data('zvirata.json')]).then(([m, d]) => m.otevriSbirkuZvirat({
    prostredi: PROSTREDI_ZVIRAT,
    zvirata: d.features.map((f) => ({ ...f.properties, bod: f.geometry.coordinates })),
    ukaz: (z) => { document.getElementById('sbirka-zvirat')?.close(); const ll = { lng: z.bod[0], lat: z.bod[1] }; ukazZvire(z, ll); priletNaBod(ll, 4); },
    vytiskni: () => tiskListu('tiskSbirkyZvirat'),
  })),
  vtipDne: () => import('./zabava3.js?v=fd36928f').then((m) => m.otevriVtip()),
  odpocet: () => import('./zabava3.js?v=fd36928f').then((m) => m.otevriOdpocet()).then((u) => { window.globus.posledniOdpocet = u; }),
  samolepky: () => Promise.all([import('./zabava3.js?v=fd36928f'), import('./skola.js?v=fd36928f')]).then(([m, s]) => m.otevriSamolepky({ lekce: s.LEKCE, hvezdy: skola?.hvezdy || {} })),
  koloStesti: () => import('./zabava3.js?v=fd36928f').then((m) => {
    const akce = Object.fromEntries(Object.entries(AKCE).filter(([k]) => !skrytaAkce(k)));
    window.globus.posledniKolo = m.kolo({ info: stav.info, onCil: (id) => ukazStat(id, { prelet: true }), akce });
  }),
  omalovanka: () => import('./zabava3.js?v=fd36928f').then((m) => { window.globus.zabava3 = m; window.globus.poslednaOmalovanka = m.omalovanka({ info: stav.info }); }),
  diplomRoku: () => Promise.all([import('./zabava3.js?v=fd36928f'), import('./rodice-zaklad.js?v=fd36928f')]).then(([m, r]) => {
    const p = r.aktivniProfil();
    window.globus.poslednaDiplomRoku = m.diplomRoku({ jmeno: p.jmeno, ikona: p.ikona, staty: pas.souhrn().staty, odznaky: pas.pocetOdznaku(), celkemOdznaku: pas.celkemOdznaku?.() || '?' });
  }),
  oblibeneStaty: () => otevriOblibene(),
  mujPrehled: () => Promise.all([import('./rodice3.js?v=fd36928f'), import('./rodice2.js?v=fd36928f')]).then(([r3, r2]) => {
    const s = pas.souhrn();
    let cile = {};
    try { cile = JSON.parse(localStorage.getItem('globus-cile') || '{}'); } catch { /* nic */ }
    r3.otevriPrehled({ souhrn: { staty: s.staty, odznaky: pas.pocetOdznaku(), lekce: s.lekce }, pokrok: r2.pokrokTydne(), cile });
  }),
  planDne: () => import('./rodice3.js?v=fd36928f').then((m) => {
    const t = m.planDnes();
    if (t && KVIZ_TEMATA[t]) return kvizTema(t)();
    otevriInfo(hlavicka('Můj plán', '📅 Dnešní plán', 'Dnešní plán'),
      h('p', { class: 'popis-mista' }, 'Dnes nemáš naplánovaný žádný kvíz.'),
      h('div', { class: 'info-tlacitka' },
        h('button', { type: 'button', class: 'tlacitko-hlavni', onclick: () => { zavriInfo(); AKCE.kviz(); } }, 'Vybrat si kvíz'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => { zavriInfo(); otevriPas(); ukazRodice({ denPlanu: new Date().getDay() }); } }, 'Pro rodiče: nastavit plán')));
  }),
  navodRodice: () => import('./rodice3.js?v=fd36928f').then((m) => m.otevriNavod()),
  zdroje: () => import('./rodice3.js?v=fd36928f').then((m) => m.otevriZdroje()),
  meteority: () => { naDnesniZemi(); nastavVrstvu('meteority', true); map?.flyTo({ center: [30, 35], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  jeskyne: () => { naDnesniZemi(); nastavVrstvu('jeskyne', true); map?.flyTo({ center: [15, 35], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  kanony: () => { naDnesniZemi(); nastavVrstvu('kanony', true); map?.flyTo({ center: [-40, 30], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  ledovce: () => { naDnesniZemi(); nastavVrstvu('ledovce', true); map?.flyTo({ center: [10, 45], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  velkeOstrovy: () => { naDnesniZemi(); nastavVrstvu('velkeOstrovy', true); map?.flyTo({ center: [100, 10], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  moreOceany: () => { naDnesniZemi(); nastavVrstvu('moreOceany', true); map?.flyTo({ center: [-20, 20], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  prehradyCesko: () => { naDnesniZemi(); nastavVrstvu('prehradyCesko', true); map?.flyTo({ center: [15.5, 49.8], zoom: 6.3, pitch: 0, bearing: 0, duration: 1600 }); },
  zvirataCesko: () => { naDnesniZemi(); nastavVrstvu('zvirataCesko', true); map?.flyTo({ center: [15.5, 49.8], zoom: 6.3, pitch: 0, bearing: 0, duration: 1600 }); },
  // Česko v číslech (K153): přehled spočítaný z dat obcí – karty přiletí na místo nebo zapnou vrstvu.
  ceskoVCislech: () => Promise.all([import('./zabava3.js?v=fd36928f'), data('cesko_obce.json')]).then(([m, obce]) => {
    const zavri = () => document.getElementById('cesko-v-cislech')?.close();
    return m.otevriCeskoVCislech({
      obce,
      ukaz: (bod, zoom) => { zavri(); naDnesniZemi(); map?.flyTo({ center: bod, zoom, pitch: 0, bearing: 0, duration: 2000 }); },
      vrstva: (id) => { zavri(); naDnesniZemi(); nastavVrstvu(id, true); map?.flyTo({ center: [15.5, 49.8], zoom: 6.3, pitch: 0, bearing: 0, duration: 1600 }); },
    });
  }),
  slavneStavby: () => { naDnesniZemi(); nastavVrstvu('slavneStavby', true); map?.flyTo({ center: [20, 35], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  muzeaDeti: () => { naDnesniZemi(); nastavVrstvu('muzeaDeti', true); map?.flyTo({ center: [15.5, 49.8], zoom: 6.3, pitch: 0, bearing: 0, duration: 1600 }); },
  panovnici: () => { naDnesniZemi(); nastavVrstvu('panovnici', true); map?.flyTo({ center: [15.3, 49.6], zoom: 6.2, pitch: 0, bearing: 0, duration: 1600 }); },
  zemedelstvi: () => { naDnesniZemi(); nastavVrstvu('zemedelstvi', true); map?.flyTo({ center: [15.4, 49.8], zoom: 6.3, pitch: 0, bearing: 0, duration: 1600 }); },
  dobroty: () => { naDnesniZemi(); nastavVrstvu('dobroty', true); map?.flyTo({ center: [15.4, 49.8], zoom: 6.3, pitch: 0, bearing: 0, duration: 1600 }); },
  lazne: () => { naDnesniZemi(); nastavVrstvu('lazne', true); map?.flyTo({ center: [15.4, 49.8], zoom: 6.3, pitch: 0, bearing: 0, duration: 1600 }); },
  // Řeky Česka zblízka: vrstva řek nad Českem a rada, ať klepne na řeku (karta ukáže kraje, města a přítoky).
  rekyCeska: () => { naDnesniZemi(); nastavVrstvu('reky', true); map?.flyTo({ center: [15.4, 49.8], zoom: 6.6, pitch: 0, bearing: 0, duration: 1600 }); zobrazStav('🌊 Klepni na řeku – karta ukáže, kterými kraji a městy teče a které řeky se do ní vlévají.', 9000); },
  technika: () => { naDnesniZemi(); nastavVrstvu('technika', true); map?.flyTo({ center: [15.4, 49.8], zoom: 6.3, pitch: 0, bearing: 0, duration: 1600 }); },
  vyroba: () => { naDnesniZemi(); nastavVrstvu('vyroba', true); map?.flyTo({ center: [15.4, 49.8], zoom: 6.3, pitch: 0, bearing: 0, duration: 1600 }); },
  stromy: () => { naDnesniZemi(); nastavVrstvu('stromy', true); map?.flyTo({ center: [15.4, 49.8], zoom: 6.3, pitch: 0, bearing: 0, duration: 1600 }); },
  velkamesta: () => { naDnesniZemi(); nastavVrstvu('velkamesta', true); map?.flyTo({ center: [15.4, 49.8], zoom: 6.3, pitch: 0, bearing: 0, duration: 1600 }); },
  rostlinyCesko: () => { naDnesniZemi(); nastavVrstvu('rostlinyCesko', true); map?.flyTo({ center: [15.5, 49.8], zoom: 6.3, pitch: 0, bearing: 0, duration: 1600 }); },
  divyPrirody: () => { naDnesniZemi(); nastavVrstvu('divyPrirody', true); map?.flyTo({ center: [30, 5], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  gejziry: () => { naDnesniZemi(); nastavVrstvu('gejziry', true); map?.flyTo({ center: [0, 40], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  solnaJezera: () => { naDnesniZemi(); nastavVrstvu('solnaJezera', true); map?.flyTo({ center: [10, 5], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  majaky: () => { naDnesniZemi(); nastavVrstvu('majaky', true); map?.flyTo({ center: [-10, 45], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  orloje: () => { naDnesniZemi(); nastavVrstvu('orloje', true); map?.flyTo({ center: [13, 48.5], zoom: 4, pitch: 0, bearing: 0, duration: 1600 }); },
  trojmezi: () => { naDnesniZemi(); nastavVrstvu('trojmezi', true); map?.flyTo({ center: [12, 42], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  sporty: () => { naDnesniZemi(); nastavVrstvu('sporty', true); map?.flyTo({ center: [0, 35], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  hracky: () => { naDnesniZemi(); nastavVrstvu('hracky', true); map?.flyTo({ center: [40, 35], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  starovek: () => { naDnesniZemi(); nastavVrstvu('starovek', true); map?.flyTo({ center: [30, 30], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  nejstarsiMesta: () => { naDnesniZemi(); nastavVrstvu('nejstarsiMesta', true); map?.flyTo({ center: [38, 33], zoom: zoomCeleZeme() + 1, pitch: 0, bearing: 0, duration: 1600 }); },
  mestaNaVode: () => { naDnesniZemi(); nastavVrstvu('mestaNaVode', true); map?.flyTo({ center: [30, 30], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  lode: () => { naDnesniZemi(); nastavVrstvu('lode', true); map?.flyTo({ center: [-25, 35], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  rekordniZvirata: () => { naDnesniZemi(); nastavVrstvu('rekordniZvirata', true); map?.flyTo({ center: [20, 0], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  barevnaMista: () => { naDnesniZemi(); nastavVrstvu('barevnaMista', true); map?.flyTo({ center: [10, 10], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  pravekLide: () => { naDnesniZemi(); nastavVrstvu('pravekLide', true); map?.flyTo({ center: [30, 10], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  ostrovyZvirat: () => { naDnesniZemi(); nastavVrstvu('ostrovyZvirat', true); map?.flyTo({ center: [100, -5], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  knihy: () => { naDnesniZemi(); nastavVrstvu('knihy', true); map?.flyTo({ center: [5, 45], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  rostliny: () => { naDnesniZemi(); nastavVrstvu('rostliny', true); map?.flyTo({ center: [10, 15], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  snidane: () => { naDnesniZemi(); nastavVrstvu('snidane', true); map?.flyTo({ center: [10, 15], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  lesy: () => { naDnesniZemi(); nastavVrstvu('lesy', true); map?.flyTo({ center: [20, 20], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  rozhledny: () => { naDnesniZemi(); nastavVrstvu('rozhledny', true); map?.flyTo({ center: [15.4, 49.8], zoom: 6.3, pitch: 0, bearing: 0, duration: 1600 }); },
  letiste: () => { naDnesniZemi(); nastavVrstvu('letiste', true); map?.flyTo({ center: [15, 40], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  kosmodromy: () => { naDnesniZemi(); nastavVrstvu('kosmodromy', true); map?.flyTo({ center: [60, 25], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  observatore: () => { naDnesniZemi(); nastavVrstvu('observatore', true); map?.flyTo({ center: [-30, 20], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  mesicePlanet: () => import('./vesmir3.js?v=fd36928f').then((m) => m.otevriMesice()),
  hvezdyVelikost: () => import('./vesmir3.js?v=fd36928f').then((m) => m.otevriHvezdy()),
  sondy: () => import('./vesmir3.js?v=fd36928f').then((m) => m.otevriSondy()),
  denRok: () => import('./vesmir3.js?v=fd36928f').then((m) => m.otevriDenRok()),
  planetaDne: () => import('./vesmir3.js?v=fd36928f').then((m) => m.otevriPlanetuDne()),
  vesmirnaAbeceda: () => import('./vesmir3.js?v=fd36928f').then((m) => m.otevriAbecedu()),
  souhvezdiObdobi: () => import('./vesmir3.js?v=fd36928f').then((m) => m.otevriSouhvezdiObdobi()),
  souhvezdiBaje: () => import('./vesmir3.js?v=fd36928f').then((m) => m.otevriBajeSouhvezdi()),
  pribeh: () => import('./pribeh.js?v=fd36928f').then((m) => ukazPribeh(m, 'start')),
  // Kam o víkendu (H037): počasí na víkend u domova z deníku a tipy na výlet – klepnutí zapne vrstvu a přiletí k místu.
  kamOVikendu: () => import('./vikend.js?v=fd36928f').then((m) => m.otevriVikend({
    domov: denik?.mista?.find((x) => x.druh === 'domov')?.bod || null,
    data,
    ukaz: (sada, bod) => { document.getElementById('kam-o-vikendu')?.close(); naDnesniZemi(); nastavVrstvu(sada, true); priletNaBod(bod, 11); },
  })),
  // Příští starty raket (I083): „Ukázat na glóbu“ zavře okno a přiletí ke startovací rampě.
  startyRaket: () => import('./vesmir3.js?v=fd36928f').then((m) => m.otevriStarty({
    naGlobu: (bod) => { document.getElementById('starty-raket')?.close(); naDnesniZemi(); priletNaBod(bod, 11); },
  })),
  raketyVelikost: () => import('./vesmir3.js?v=fd36928f').then((m) => m.otevriRaketyVelikost()),
  hlubinyMore: () => import('./hlubiny.js?v=fd36928f').then((m) => m.otevriHlubiny()),
  vetry: () => import('./vetry.js?v=fd36928f').then((m) => m.otevriVetry({ zapniVitr: () => AKCE.vitr() })),
  // Proč je kde teplo (G075): výška Slunce, tepelné pásy a teploty skutečných měst; tlačítkem vrstva Teplotní pásy.
  teplo: () => import('./teplo.js?v=fd36928f').then((m) => m.otevriTeplo({
    podnebi: () => nactiPodnebi(data),
    zapniPasy: () => { naDnesniZemi(); nastavVrstvu('pasy', true); map?.flyTo({ center: [15, 20], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  })),
  issZivot: () => import('./vesmir3.js?v=fd36928f').then((m) => m.otevriISS()),
  kvizMesiceSondy: () => Promise.all([import('./vesmir3.js?v=fd36928f'), import('./kvizy3.js?v=fd36928f')]).then(([v, k]) => {
    window.globus.kvizy3 = k;
    const spust = () => k.hrajSadu('🛰️ Kvíz: měsíce a sondy', v.otazkyMesiceSondy(), {
      onOdpoved: (ok) => { zapisAktivitu('otazky'); if (ok) zapisAktivitu('spravne'); }, znovu: spust,
    });
    spust();
  }),
  kartickyVlajky: () => import('./karticky.js?v=fd36928f').then((m) => m.otevriKarticky({ info: stav.info, druh: 'vlajky' })),
  kartickyHory: () => import('./karticky.js?v=fd36928f').then((m) => m.otevriKarticky({ info: stav.info, druh: 'hory' })),
  kartickyMeny: () => import('./karticky.js?v=fd36928f').then((m) => m.otevriKarticky({ info: stav.info, druh: 'meny' })),
  // Kartičky z dat vrstev (K185–K187, K200): kde žijí zvířata, rok vzniku států, staré SPZ okresů, gejzíry, majáky a orloje.
  kartickyZvirata: () => import('./karticky.js?v=fd36928f').then((m) => m.otevriKarticky({ info: stav.info, druh: 'zvirata', data })),
  kartickyVznik: () => import('./karticky.js?v=fd36928f').then((m) => m.otevriKarticky({ info: stav.info, druh: 'vznik', data })),
  kartickySpz: () => import('./karticky.js?v=fd36928f').then((m) => m.otevriKarticky({ info: stav.info, druh: 'spz', data })),
  kartickyMista: () => import('./karticky.js?v=fd36928f').then((m) => m.otevriKarticky({ info: stav.info, druh: 'mista', data })),
  tiskMestEvropy: () => import('./tisk-kraje.js?v=fd36928f').then((m) => { window.globus.posledniTiskMest = m.tiskniMestaEvropy(stav.info); }),
  tiskDeniku: () => import('./tisk-kraje.js?v=fd36928f').then((m) => { window.globus.posledniTiskDeniku = m.tiskniDenik(); }),
  tiskMapyPokladu: () => import('./tisk-kraje.js?v=fd36928f').then((m) => m.tiskniHtml(m.htmlMapyPokladu())),
  tiskZavodu: () => Promise.all([data('staty_hruby.json'), data('mesta.json'), import('./tisk-kraje.js?v=fd36928f')])
    .then(([st, me, m]) => { window.globus.posledniTiskZavodu = m.tiskniHtml(m.htmlZavoduEvropou(st, me, stav.info)); }),
  tiskKostky: () => import('./tisk-kraje.js?v=fd36928f').then((m) => { window.globus.posledniTiskKostky = m.tiskniHtml(m.htmlKostkySvetadilu()); }),
  tiskPlakatuSoustavy: () => import('./tisk-kraje.js?v=fd36928f').then((m) => { window.globus.posledniTiskPlakatu = m.tiskniHtml(m.htmlPlakatuSoustavy()); }),
  tiskOsyCeska: () => import('./tisk-kraje.js?v=fd36928f').then((m) => { window.globus.posledniTiskOsy = m.tiskniHtml(m.htmlCasoveOsyCeska()); }),
  tiskProchazky: () => import('./tisk-kraje.js?v=fd36928f').then((m) => m.tiskniHtml(m.htmlProchazky())),
  tiskDomina: () => Promise.all([import('./kvizy3.js?v=fd36928f'), import('./tisk-kraje.js?v=fd36928f')]).then(([k, t]) => t.tiskniHtml(k.htmlDomina(stav.info))),
  // Okno Listy k tisku a každý list zvlášť (i z hledání).
  listyKTisku: () => import('./zabava3.js?v=fd36928f').then((m) => m.otevriListyKTisku({ tiskni: (klic) => tiskListu(klic) })),
  ...Object.fromEntries(Object.keys(LISTY_K_TISKU).map((klic) => [klic, () => tiskListu(klic)])),
  vypravaKarel4: () => vypravaId('karel4')(),
  vypravaRekordy: () => vypravaId('rekordy-cesko')(),
  vypravaVynalezci: () => vypravaId('vynalezci')(),
  temaMapa: (klic) => {
    naDnesniZemi();
    ovladani?.otevri('vrstvy:barvy');
    const sel = $('#tema-vyber');
    if (!sel) return;
    if (typeof klic === 'string' && TEMATA_MAPY[klic]) { sel.value = klic; nastavTema(klic); map?.flyTo({ center: [15, 25], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1400 }); }
    sel.scrollIntoView({ block: 'center' });
    zobrazStav(typeof klic === 'string' && TEMATA_MAPY[klic] ? `🗺️ ${TEMATA_MAPY[klic].nazev} – vysvětlivky jsou v panelu vlevo.` : '🗺️ Vyber, podle čeho se státy obarví.', 6000);
  },
  temaMeny: () => AKCE.temaMapa('meny'),
  temaPisma: () => AKCE.temaMapa('pisma'),
  temaFotbal: () => AKCE.temaMapa('fotbal'),
  temaZitra: () => AKCE.temaMapa('zitra'),
  temaLetniCas: () => AKCE.temaMapa('letniCas'),
  temaSport: () => AKCE.temaMapa('sport'),
  temaZasuvky: () => AKCE.temaMapa('zasuvky'),
  temaHodiny: () => AKCE.temaMapa('hodiny'),
  temaObdobi: () => AKCE.temaMapa('obdobi'),
  temaHranice: () => AKCE.temaMapa('hraniceOdCeska'),
  temaChyby: () => AKCE.temaMapa('chyby'),
  ...Object.fromEntries(['meny', 'hory', 'hodiny', 'jizda', 'pravdaLez', 'svetadily', 'sousede', 'vicNezCesko', 'more', 'krajTvar', 'krajKde', 'horyCeska', 'rekyMest', 'pravopis', 'pridavna', 'anglicky', 'sousedeCeska', 'spz', 'horyPohori', 'podobneVlajky', 'teplo', 'denNoc', 'vanoce', 'pohadky', 'slavniCesi', 'jmena', 'vyznam', 'ceskaMista', 'dalnice', 'tradice', 'lodniCesta', 'mladeStaty', 'obyvatele', 'cteni', 'matika', 'proc', 'pouste', 'objevitele', 'zajimavosti', 'rekyStaty', 'pisma', 'symboly', 'sport', 'okoli', 'drive', 'najdiVlajku', 'zasuvky', 'dinosauri', 'rise', 'polokoule', 'povrchy', 'pozdravy', 'letadlo', 'krajinyZivot', 'zvykySveta', 'historieStatu', 'vznikStatu', 'prostrediZvirat', 'potravaZvirat', 'velikostZvirat', 'rychlostZvirat', 'ohrozeniZvirat', 'kdyKvete', 'pravdaLezZvirata', 'nepatriZvirata', 'rostlinyCeska', 'rostlinySveta', 'spzOkresu', 'povestiKraj', 'vynalezyStat', 'ohrozenaStat', 'nastrojeStat', 'lazneCeska', 'vyrobaCeska', 'technikaCeska', 'rozhlednyVyssi', 'prehradyCeska', 'panovniciDriv', 'pamatkyMest', 'zvirataCeska', 'divyPrirody', 'gejziry', 'solnaJezera', 'majaky', 'orloje', 'trojmezi', 'severneji', 'rekyHlavnichMest', 'zemeMest', 'sporty', 'hracky', 'starovek', 'nejstarsiMesta', 'mestaNaVode', 'lode', 'rekordniZvirata', 'barevnaMista', 'pravekLide', 'ostrovyZvirat', 'knihy', 'vyssiHora', 'hranicniReky', 'ostrovniStaty', 'okresyKraje', 'zvireStatu', 'cyklostezky'].map((k) => [`rychly_${k}`, () => rychlyKviz(k)])),
  // Hry dětí ve světě (G069): tradiční hry z různých zemí.
  // Seřaď události (D046): čtyři události od nejstarší po nejnovější.
  seradUdalosti: () => import('./kvizy3.js?v=fd36928f').then((m) => {
    window.globus.kvizy3 = m;
    m.seradUdalosti({ onKonec: (body, z) => { const hv = body >= z * 0.9 ? 3 : body >= z * 0.6 ? 2 : body > 0 ? 1 : 0; if (hv) pas?.kviz?.(hv, 'serad-udalosti'); } });
  }),
  // Deník počasí (F065): dítě zapisuje, jaké je venku počasí.
  pocasiDenik: () => import('./pocasi-denik.js?v=fd36928f').then((m) => m.otevriDenikPocasi()),
  // Změř stín (F064): z tyče a stínu spočítat výšku Slunce a porovnat s výpočtem pro domov.
  zmerStin: () => import('./stin.js?v=fd36928f').then((m) => m.otevriMereniStinu({ domov: denik?.mista?.find((x) => x.druh === 'domov') || null })),
  // Cesta snů (F067): cesta přes víc států z karet, s kilometry a čarou na glóbu.
  cestaSnu: () => import('./cesta-snu.js?v=fd36928f').then((m) => m.otevriCestuSnu({ map, priletNa: (b) => priletNaRamecek(b, 5) })),
  hrySveta: () => import('./hrysveta.js?v=fd36928f').then((m) => m.otevriHrySveta({ info: stav.info, ukazStat: (id) => ukazStat(id, { prelet: true }) })),
  narozeninySveta: () => import('./hrysveta.js?v=fd36928f').then((m) => m.otevriNarozeninySveta({ info: stav.info, ukazStat: (id) => ukazStat(id, { prelet: true }) })),
  tanceSveta: () => import('./hrysveta.js?v=fd36928f').then((m) => m.otevriTanceSveta({ info: stav.info, ukazStat: (id) => ukazStat(id, { prelet: true }) })),
  bydleniSveta: () => import('./hrysveta.js?v=fd36928f').then((m) => m.otevriBydleniSveta({ info: stav.info, ukazStat: (id) => ukazStat(id, { prelet: true }) })),
  obleceniSveta: () => import('./hrysveta.js?v=fd36928f').then((m) => m.otevriObleceniSveta({ info: stav.info, ukazStat: (id) => ukazStat(id, { prelet: true }) })),
  // Česko v noci (H097) a Kde žije nejvíc lidí (I013): podklad Noc – světla měst z družice NASA.
  ceskoVNoci: () => noc([15.4, 49.8], 6.3, '🌃 Takhle svítí Česko v noci z družice. Nejjasnější je Praha – najdeš i Brno, Ostravu a Plzeň?'),
  svetVNoci: () => noc([40, 30], zoomCeleZeme(), '🌃 Kde v noci svítí nejvíc světel, tam žije nejvíc lidí: Evropa, Indie, Čína, Japonsko a východ USA. Tmavé jsou pouště, pralesy a led.'),
  // Diktát (F074): hlas přečte stát, město nebo řeku, dítě to napíše.
  diktat: () => import('./diktat.js?v=fd36928f').then((m) => {
    window.globus.diktat = m.otevriDiktat({
      onOdpoved: (ok) => { zapisAktivitu('otazky'); if (ok) zapisAktivitu('spravne'); },
      onKonec: (body, z) => { const hv = body >= z * 0.9 ? 3 : body >= z * 0.6 ? 2 : body > 0 ? 1 : 0; if (hv) pas?.kviz?.(hv, 'diktat'); },
    });
  }),
  mjz: () => Promise.all([import('./kvizy3.js?v=fd36928f'), data('zvirata.json').catch(() => ({ features: [] }))]).then(([m, z]) => {
    window.globus.kvizy3 = m;
    m.mestoJmenoZvire({ info: stav.info, zvirata: z.features.map((f) => f.properties.name) });
  }),
  bingo: () => import('./kvizy3.js?v=fd36928f').then((m) => { window.globus.kvizy3 = m; window.globus.posledniBingo = m.bingo({ info: stav.info }); }),
  cestaSousedy: () => import('./kvizy3.js?v=fd36928f').then((m) => {
    window.globus.kvizy3 = m;
    window.globus.posledniCesta = m.cestaPoSousedech({ info: stav.info, ukazStat: (id) => { document.getElementById('kvizy3')?.close(); ukazStat(id, { prelet: true }); } });
  }),
  denniVyzva: () => Promise.all([import('./kvizy3.js?v=fd36928f'), import('./rodice-zaklad.js?v=fd36928f')]).then(([m, r]) => m.denniVyzva({ aktivitaDnes: r.aktivita()[r.dnesKlic()] || {} })),
  rodinnaTabulka: () => Promise.all([import('./kvizy3.js?v=fd36928f'), import('./rodice-zaklad.js?v=fd36928f')]).then(([m, r]) => m.rodinnaTabulka(rodinaProfilu(r))),
  // Otázka na tabuli (J095): téma a odpočet → velké otázky pro třídu, po sadě nové otázky nebo jiné téma.
  otazkaNaTabuli: () => import('./kvizy3.js?v=fd36928f').then((m) => {
    const vyber = () => m.otevriTabuli({ hraj });
    const hraj = (klic, sekund) => dataRychlehoKvizu(klic).then(([, d]) => m.hrajTabuli(klic, m.RYCHLE_KVIZY[klic][1](d), sekund, { znovu: () => hraj(klic, sekund), vyber }));
    vyber();
  }),
  // Glóbus k vystřižení (J043): 12 dílků mapy světa k nalepení na míček.
  tiskGlobusu: () => Promise.all([import('./tisk-glob.js?v=fd36928f'), import('./tisk-kraje.js?v=fd36928f')])
    .then(([g, t]) => g.htmlVystrihovanky().then((html) => { window.globus.posledniTiskGlobusu = t.tiskniHtml(html); })),
  // Kdo koho jí? (F080) – potravní řetězce z různých krajin.
  potravniRetezce: () => import('./retezce.js?v=fd36928f').then((m) => m.otevriRetezce()),
  // Počítání do deseti v jazycích světa (F072).
  cislaSveta: () => import('./cisla.js?v=fd36928f').then((m) => m.otevriCisla()),
  // Losování státu pro referát (J096): výsledek rovnou jako karta na glóbu, nebo referát k tisku.
  losovaniReferat: () => import('./losovani.js?v=fd36928f').then((m) => m.otevriLosovani({
    info: stav.info, ukazStat: (id) => ukazStat(id, { prelet: true }),
    referat: (id) => import('./tisk-kraje.js?v=fd36928f').then((t) => { window.globus.posledniTiskReferatu = t.tiskniReferat(stav.info[id], stav.info); }),
  })),
  // Kvíz týdne (D072): úvod s tabulkou rodiny → rychlý kvíz se sadou týdne → po kvízu zpět na tabulku.
  kvizTydne: () => Promise.all([import('./kvizy3.js?v=fd36928f'), import('./rodice-zaklad.js?v=fd36928f')]).then(([m, r]) => {
    const uvod = () => m.otevriKvizTydne({ rodina: rodinaProfilu(r), hraj: (t) => rychlyKviz(t.klic, { tyden: t, tabulka: uvod }) });
    uvod();
  }),
  hadanka: () => import('./zabava.js?v=fd36928f').then((m) => m.otevriHadanku({ ukazStat: (id) => ukazStat(id, { prelet: true }), vek: () => vek() })),
  albumVlajek: () => Promise.all([import('./zabava.js?v=fd36928f'), import('./vlajky.js?v=fd36928f'), data('barvy_vlajek.json').catch(() => null)])
    .then(([m, v, barvy]) => m.otevriAlbum({ info: stav.info, objevene: pas.d.staty, pribehy: v.ZAJIMAVOSTI_VLAJEK, barvy })),
  fotkaDne: () => import('./zabava.js?v=fd36928f').then((m) => m.otevriFotkuDne()),
  advent: () => import('./advent.js?v=fd36928f').then((m) => m.otevriAdvent({ ukazStat: (id) => ukazStat(id, { prelet: true }) })),
  koloUkolu: () => import('./kolo.js?v=fd36928f').then((m) => m.otevriKolo()),
  kuba: () => import('./zabava.js?v=fd36928f').then((m) => m.otevriKubu({ aktivita, akce: (k) => sNacitanim(AKCE[k]?.()), jeAkce: (k) => typeof AKCE[k] === 'function' && !skrytaAkce(k) })),
  snimekDne: () => import('./zabava.js?v=fd36928f').then((m) => {
    const [nazev, bod, zoom, popis] = m.snimekDne();
    naDnesniZemi();
    zavriInfo();
    zastavOtaceni();
    if (stav.podklad !== 'satelit') nastavPodklad('satelit');
    map?.flyTo({ center: bod, zoom, pitch: 0, bearing: 0, duration: 2500 });
    zobrazStav(`🛰️ Satelitní snímek dne: ${nazev}. ${popis ? `${popis} ` : ''}Zítra bude jiný!`, 12000);
  }),
  zvireDne: () => Promise.all([data('zvirata.json'), import('./velikosti-zvirat.js?v=fd36928f').catch(() => null)]).then(([d, vel]) => {
    const f = d.features[Math.floor(Date.now() / 86400000) % d.features.length];
    naDnesniZemi();
    const lngLat = { lng: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] };
    priletNaBod(lngLat, 4);
    ukazZvire(f.properties, lngLat);
    const p = f.properties;
    const KDE = { savana: 'na savaně', step: 've stepi', poust: 'v poušti', prales: 'v deštném pralese', les: 'v lese', hory: 'v horách',
      polar: 'v polárních krajích', more: 'v moři', reky: 'u řek a jezer' };
    const JI = { býložravec: 'jí rostliny', masožravec: 'jí maso', všežravec: 'jí skoro všechno', hmyzožravec: 'jí hmyz' };
    const kg = vel?.HMOTNOST?.[p.name];
    const o = [KDE[p.biom] ? `žije ${KDE[p.biom]}` : null, JI[vel?.DRUH_POTRAVY?.[p.name]], kg ? `váží ${vel.textHmotnosti(kg).split(' – ')[0]}` : null].filter(Boolean);
    zobrazStav(`🐾 Zvíře dne: ${p.name}${o.length ? ` – ${o.join(', ')}` : ''}. Zítra bude jiné!`, 8000);
  }),
  poklad: spustPoklad,
  mujDomov: () => {
    const domov = denik.mista.find((x) => x.druh === 'domov');
    if (!domov) return nabidniVyberDomova();
    ukazKdeJsem(domov.bod, { domov: domov.n });
  },
  pocasiDoma: () => {
    const domov = denik.mista.find((x) => x.druh === 'domov');
    if (!domov) return nabidniVyberDomova();
    zobrazStav('⏳ Zjišťuji počasí doma…');
    import('./zabava.js?v=fd36928f').then((m) => m.pocasiDoma(domov.bod)).then((p) => {
      const predpoved = p.dny?.length ? ` ${p.dny.map((x, i) => `${i ? 'pozítří' : 'Zítra'} ${x.popis.split(' ')[0]} ${x.max} °C`).join(', ')}.` : '';
      // Východ a západ Slunce doma (I073).
      const sl = vychodZapad(domov.bod[1], domov.bod[0]);
      const slunce = sl.polarni ? '' : ` Slunce vyjde v ${casText(sl.vychod)} a zapadne v ${casText(sl.zapad)}.`;
      const text = `🏡 Doma (${domov.n}) je teď ${p.teplota} °C a ${p.popis}.${predpoved}${slunce}`;
      zobrazStav(text, 9000);
      mluv(text.replace(/^\S+ /, ''));
    }).catch(() => sluzbaNejde('Počasí'));
  },
  avatar: () => nactiAvatar().then((a) => import('./avatar.js?v=fd36928f').then((m) => m.otevriVyber({
    avatar: a, onZap: (zap) => a.nastav(zap, posledniBodAvatara()), objeveno: Object.keys(pas?.d?.staty || {}).length,
  }))),
  detiSveta: () => import('./deti-sveta.js?v=fd36928f').then((m) => m.otevriDetiSveta({ ukazStat: (id) => ukazStat(id, { prelet: true }) })),
  jazykoveRodiny: () => { naDnesniZemi(); nastavVrstvu('jazykoveRodiny', true); map?.flyTo({ center: [40, 35], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  karticky: () => import('./karticky.js?v=fd36928f').then((m) => m.otevriKarticky({ info: stav.info })),
  zajimavosti: () => import('./zajimavosti.js?v=fd36928f').then((m) => m.otevriZajimavosti()),
  tiskPohori: () => Promise.all([data('cesko_kraje.json'), data('cesko_pohori.json'), import('./tisk-kraje.js?v=fd36928f')]).then(([d, pohori, m]) => m.tiskniHtml(m.htmlPohori(d.features, pohori.features))),
  tiskRek: () => Promise.all([data('cesko_kraje.json'), data('cesko_reky.json'), import('./tisk-kraje.js?v=fd36928f')]).then(([d, reky, m]) => m.tiskniHtml(m.htmlRek(d.features, reky.features))),
  tiskKraju: () => data('cesko_kraje.json').then((d) => import('./tisk-kraje.js?v=fd36928f').then((m) => { window.globus.posledniTiskKraju = m.tiskniKraje(d.features); })),
  tiskKrajuMesta: () => Promise.all([data('cesko_kraje.json'), data('cesko_mesta.json'), import('./tisk-kraje.js?v=fd36928f')]).then(([d, mesta, m]) => {
    window.globus.posledniTiskKraju = m.tiskniKraje(d.features, { mesta: mesta.features.filter((f) => ['kraj', 'hl'].includes(f.properties.typ)) });
  }),
  vypravaHanzelka: () => vypravaId('hanzelka')(),
  vypravaUnesco: () => vypravaId('unesco-cesko')(),
  vypravaKraje: () => vypravaId('kraje')(),
  vypravaPrvniLide: () => vypravaId('prvni-lide')(),
  vypravaLabe: () => vypravaId('labe')(),
  vypravaHranice: () => vypravaId('hranice')(),
  kdoNepatri: () => import('./minihry.js?v=fd36928f').then((m) => { window.globus.minihry = m; return m.kdoNepatri({ info: stav.info }); }),
  kdoJsem: () => import('./minihry.js?v=fd36928f').then((m) => { window.globus.minihry = m; return m.kdoJsem({ info: stav.info }); }),
  vysNiz: () => import('./minihry.js?v=fd36928f').then((m) => { window.globus.minihry = m; return m.vysNiz({ info: stav.info, data }); }),
  naSever: () => import('./minihry.js?v=fd36928f').then((m) => { window.globus.minihry = m; return m.naSever({ info: stav.info, data }); }),
  sibenice: () => import('./minihry.js?v=fd36928f').then((m) => { window.globus.minihry = m; return m.sibenice({ info: stav.info, data }); }),
  slovniFotbal: () => import('./minihry.js?v=fd36928f').then((m) => { window.globus.minihry = m; return m.slovniFotbal({ info: stav.info, data }); }),
  stavitelMostu: () => import('./minihry.js?v=fd36928f').then((m) => { window.globus.minihry = m; return m.mosty({ vek: vek() }); }),
  osmismerka: () => import('./minihry.js?v=fd36928f').then((m) => { window.globus.minihry = m; return m.osmismerka({ info: stav.info, vek: vek() }); }),
  balonky: () => import('./minihry.js?v=fd36928f').then((m) => { window.globus.minihry = m; return m.balonky({ info: stav.info, vek: vek() }); }),
  odhadniObyvatele: () => import('./minihry.js?v=fd36928f').then((m) => { window.globus.minihry = m; return m.odhadniObyvatele({ info: stav.info }); }),
  seradStaty: () => import('./minihry.js?v=fd36928f').then((m) => { window.globus.minihry = m; return m.seradStaty({ info: stav.info, data }); }),
  odhadniVzdalenost: () => import('./minihry.js?v=fd36928f').then((m) => { window.globus.minihry = m; return m.odhadniVzdalenost({ info: stav.info, data }); }),
  domecky: () => minihraZvirat('domecky'),
  krmeniZvirat: () => minihraZvirat('krmeni'),
  odMalych: () => minihraZvirat('odMalych'),
  zavodZvirat: () => minihraZvirat('zavod'),
  houpacka: () => minihraZvirat('houpacka'),
  vnitrozemiMore: () => minihraStatu('vnitrozemi'),
  ostrovPevnina: () => minihraStatu('ostrovPevnina'),
  casovaOsaStatu: () => minihraStatu('casovaOsa'),
  kterymSmerem: () => Promise.all([import('./minihry.js?v=fd36928f'), data('cesko_mesta.json'), data('cesko_obrys.json').catch(() => null)]).then(([m, mesta, obrys]) => {
    window.globus.minihry = m;
    return m.kterymSmerem({ mesta, obrys, vek: vek(), maly: document.body.classList.contains('predskolak') });
  }),
  kvizZvuky: () => kvizTema('zvuky')(),
  kvizMestaFoto: () => kvizTema('mestaFoto')(),
  kvizCzMestaFoto: () => kvizTema('cz_mestaFoto')(),
  kvizStavbyFoto: () => kvizTema('stavbyFoto')(),
  statDne: () => ukazStatDne(),
  jaVeVesmiru: () => import('./vesmir-hrani.js?v=fd36928f').then((m) => m.otevriJaVeVesmiru()),
  voyager: () => import('./vesmir-hrani.js?v=fd36928f').then((m) => m.otevriVoyager()),
  astronauti: () => import('./vesmir-hrani.js?v=fd36928f').then((m) => m.otevriAstronauty()),
  pozorovani: () => import('./vesmir-hrani.js?v=fd36928f').then((m) => m.otevriPozorovani()),
  meritkoVesmiru: () => import('./vesmir-hrani.js?v=fd36928f').then((m) => m.otevriMeritko()),
  poradiPlanet: () => import('./vesmir-hrani.js?v=fd36928f').then((m) => m.otevriPoradiPlanet()),
  prilivOdliv: () => import('./vesmir-hrani.js?v=fd36928f').then((m) => m.otevriPrilivOdliv()),
  slunecniHodiny: () => import('./vesmir-hrani.js?v=fd36928f').then((m) => m.otevriSlunecniHodiny()),
  vesmirneRekordy: () => import('./vesmir-hrani.js?v=fd36928f').then((m) => m.otevriRekordy()),
  kvizSouhvezdi: () => kvizTema('souhvezdi')(),

  sopky: () => { naDnesniZemi(); nastavVrstvu('sopky', true); map?.flyTo({ center: [20, 25], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  stavby: () => { naDnesniZemi(); nastavVrstvu('stavby', true); map?.flyTo({ center: [20, 25], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  mosty: () => { naDnesniZemi(); nastavVrstvu('mosty', true); map?.flyTo({ center: [20, 25], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  parky: () => { naDnesniZemi(); nastavVrstvu('parky', true); map?.flyTo({ center: [20, 25], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  koruna: () => { naDnesniZemi(); nastavVrstvu('koruna', true); map?.flyTo({ center: [20, 25], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  pouste: () => { naDnesniZemi(); nastavVrstvu('pouste', true); map?.flyTo({ center: [20, 25], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  jezera: () => { naDnesniZemi(); nastavVrstvu('jezeraSveta', true); map?.flyTo({ center: [20, 25], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  proudy: () => { naDnesniZemi(); nastavVrstvu('proudy', true); map?.flyTo({ center: [-30, 30], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  vyska: () => { naDnesniZemi(); nastavVrstvu('vyska', true); map?.flyTo({ center: [85, 30], zoom: zoomCeleZeme() + 0.6, pitch: 0, bearing: 0, duration: 1600 }); },
  mestaKruhy: () => { naDnesniZemi(); nastavVrstvu('mestaKruhy', true); map && priletNaRamecek([12.1, 48.55, 18.86, 51.06], 7.2); },
  letovyCas: () => import('./letovy-cas.js?v=fd36928f').then((m) => m.otevriLetovyCas()),
  soukromi: () => import('./rodice-nastroje.js?v=fd36928f').then((m) => m.otevriSoukromi()),
  nahlasitChybu: () => import('./rodice-nastroje.js?v=fd36928f').then((m) => m.otevriNahlaseniChyby()),
  povesti: () => { naDnesniZemi(); nastavVrstvu('povesti', true); map?.flyTo({ center: [15, 45], zoom: zoomCeleZeme() + 0.6, pitch: 0, bearing: 0, duration: 1600 }); },
  vynalezy: () => { naDnesniZemi(); nastavVrstvu('vynalezy', true); map?.flyTo({ center: [20, 35], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  ohrozena: () => { naDnesniZemi(); nastavVrstvu('ohrozena', true); map?.flyTo({ center: [40, 5], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  nastroje: () => { naDnesniZemi(); nastavVrstvu('nastroje', true); map?.flyTo({ center: [30, 15], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  vylety: () => { naDnesniZemi(); nastavVrstvu('vylety', true); map && priletNaRamecek([12.1, 48.55, 18.86, 51.06], 7.4); },
  slovnicek: () => import('./slovnicek.js?v=fd36928f').then((m) => m.otevriSlovnicek({ letNa: letNaPriklad })),
  rocniObdobi: () => import('./rocni-obdobi.js?v=fd36928f').then((m) => m.otevriRocniObdobi()),
  vesmirnyKalendar: () => import('./vesmir-kalendar.js?v=fd36928f').then((m) => m.otevriKalendar()),
  raketa: () => import('./raketa.js?v=fd36928f').then((m) => (window.globus.raketa = m.otevriRaketu({ onPristani: (t) => pas?.objev('pristani', t) }))),
  radiohra: () => {
    if (!radia) return;
    if (!navigator.onLine) return zobrazStav('📴 Rádia potřebují internet.', 4000);
    import('./radiohra.js?v=fd36928f').then((m) => m.spustRadioHru({
      radia, info: () => stav.info, otevriInfo, hlavicka, naDnesniZemi, vek,
      priletNa: (bod, zoom) => { zastavOtaceni(); map?.flyTo({ center: bod, zoom, offset: posunStredu(), duration: 1800 }); },
      onKonec: (body) => { if (body >= 4) pas?.hra('radiohra'); },
    }));
  },
  duel: () => import('./duel.js?v=fd36928f').then((m) => (window.globus.duel = m.otevriDuel({ info: () => stav.info, vek, onKonec: () => pas?.hra('duel') }))),
  dvaIpady: () => otevriDvaIpady(),
  hledacka: ({ dino = false, volby = null } = {}) => {
    if (!map) return;
    return import('./hledacka.js?v=fd36928f').then((m) => {
      hledackaHra = m.hledacka({
        map, vek, zoomCeleZeme,
        zapni: () => { kviz.zavri(); zapniRezimKvizu('hledacka', { hra: true }); },
        vypni: () => vypniRezimKvizu(),
        onKonec: (body, nalezeno) => { if (nalezeno >= 5) pas?.hra('hledacka'); },
      });
      window.globus.hledacka = hledackaHra;
      hledackaHra.start(typeof volby === 'function' ? volby(m) : volby || (dino ? { ukoly: m.UKOLY_DINO, nazev: '🦖 Dinosauří expedice' } : {}));
    });
  },
  // Dinosauří expedice (E038): Hledačka s nalezišti slavných dinosaurů.
  dinoExpedice: () => AKCE.hledacka({ dino: true }),
  // Hledačka zvířat (K104) – každé kolo pět zvířat z jiného prostředí; Najdi trojmezí (K128).
  hledackaZvirat: () => data('zvirata.json').then((d) => AKCE.hledacka({ volby: (m) => ({ ukoly: () => m.ukolyZvirat(d, PROSTREDI_ZVIRAT) }) })),
  najdiTrojmezi: () => import('./sady2.js?v=fd36928f').then(({ SADY2 }) => AKCE.hledacka({ volby: (m) => m.ukolyTrojmezi(SADY2.trojmezi?.body) })),
  cestovatel: () => {
    if (!map) return;
    naDnesniZemi();
    zavriInfo();
    return import('./cestovatel.js?v=fd36928f').then((m) => (window.globus.cestovatel = m.cestovatel({ map, zastavOtaceni, onKonec: (hv) => { if (hv >= 3) pas?.hra('cestovatel'); } })).start());
  },
  turnaj: () => otevriTurnaj(),
  kvizZvirata: () => kvizTema('zvirata')(),
  kvizObrysy: () => kvizTema('obrysy')(),
  rychlePrsty: () => {
    if (!map) return;
    kviz.nastaveni.rezim = 'najdi';
    kviz.nastaveni.casovka = 'ano';
    kvizTema(['staty', 'mesta', 'vlajky', 'anglicky', 'cz_kraje', 'cz_mesta'].includes(kviz.nastaveni.tema) ? kviz.nastaveni.tema : 'staty')();
  },
  vitr: () => { naDnesniZemi(); nastavVrstvu('vitr', true); },
  radar: () => { naDnesniZemi(); nastavVrstvu('radar', true); map?.flyTo({ center: [15, 50], zoom: 4.2, pitch: 0, bearing: 0, duration: 1600 }); },
  snih: () => { naDnesniZemi(); nastavVrstvu('snih', true); map?.flyTo({ center: [15, 52], zoom: 2.6, pitch: 0, bearing: 0, duration: 1600 }); },
  // Se službou rovnou nad Česko – zblízka skutečná letadla; bez ní ukázka rušných tras nad Evropou.
  letadla: () => { naDnesniZemi(); nastavVrstvu('letadla', true); map?.flyTo({ ...(SLUZBA ? { center: [15.3, 49.8], zoom: 6 } : { center: [10, 45], zoom: zoomCeleZeme() + 0.6 }), pitch: 0, bearing: 0, duration: 1600 }); },
  ...(KAMERY ? { kamery: () => { naDnesniZemi(); nastavVrstvu('kamery', true); map?.flyTo({ center: [15.3, 49.8], zoom: 6.3, pitch: 0, bearing: 0, duration: 1600 }); } } : {}),
  migrace: () => { naDnesniZemi(); nastavVrstvu('migrace', true); map?.flyTo({ center: [10, 10], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  udalosti: () => { naDnesniZemi(); nastavVrstvu('udalosti', true); map?.flyTo({ center: [60, 20], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  navstivene: () => { naDnesniZemi(); nastavVrstvu('navstivene', true); },
  znalosti: () => { naDnesniZemi(); nastavVrstvu('znalosti', true); },
  desky: () => { naDnesniZemi(); nastavVrstvu('desky', true); },
  vodopady: () => { naDnesniZemi(); nastavVrstvu('vodopady', true); },
  olympiady: () => { naDnesniZemi(); nastavVrstvu('olympiady', true); },
  osobnosti: () => { naDnesniZemi(); nastavVrstvu('osobnosti', true); priletNaRamecek(CESKO_BBOX, 7); },
  zoo: () => { naDnesniZemi(); nastavVrstvu('zoo', true); priletNaRamecek(CESKO_BBOX, 7); },
  zeleznice: () => { naDnesniZemi(); nastavVrstvu('zeleznice', true); priletNaRamecek(CESKO_BBOX, 7); },
  okresy: () => { naDnesniZemi(); nastavVrstvu('okresy', true); priletNaRamecek(CESKO_BBOX, 7); },
  zeme: () => { naDnesniZemi(); nastavVrstvu('zeme', true); priletNaRamecek(CESKO_BBOX, 7); },
  cyklostezky: () => { naDnesniZemi(); nastavVrstvu('cyklostezky', true); priletNaRamecek(CESKO_BBOX, 7); },
  stanice: () => { naDnesniZemi(); zastavOtaceni(); nastavVrstvu('stanice', true); map?.flyTo({ center: [10, -80], zoom: 2.2, pitch: 0, duration: 2200 }); },
  umori: () => { naDnesniZemi(); nactiCesko().catch(() => {}); nastavVrstvu('umori', true); priletNaRamecek(CESKO_BBOX, 7); },
  rezy: () => otevriInfo(hlavicka('Řez krajinou', '⛰️ Mořské dno a hory v řezu', 'Řez krajinou'),
    h('p', { class: 'popis-mista' }, 'Pravítko natáhne čáru přes hory nebo moře a pod ní uvidíš, jak vysoko nebo hluboko krajina je.'),
    h('div', { class: 'stitky' },
      h('button', { type: 'button', class: 'stitek', onclick: () => { zavriInfo(); AKCE.rezPrikop(); } }, '🌊 Mariánský příkop'),
      h('button', { type: 'button', class: 'stitek', onclick: () => { zavriInfo(); AKCE.rezEverest(); } }, '🏔️ Mount Everest'),
      h('button', { type: 'button', class: 'stitek', onclick: () => { zavriInfo(); AKCE.rezAtlantik(); } }, '🌍 Dno Atlantiku'))),
  casovaOsa: () => import('./historie.js?v=fd36928f').then((m) => m.otevriCasovouOsu({ eryPravek: ERY_PRAVEK, ery: ERY, ukazPravek, ukazEru, naDnesniZemi })),
  driveDnes: () => { naDnesniZemi(); import('./drive-dnes.js?v=fd36928f').then((m) => m.otevriDriveDnes({ map, zastavOtaceni, prvniPopisek: prvniPopisek() })); },
  // Při kreslení se glóbus nesmí točit – čára by „ujela“ (dotyk v kreslení otáčení sám nezastaví).
  kreslit: () => {
    ukonciUkolNaMape();
    naDnesniZemi();
    zastavOtaceni();
    return import('./kresleni.js?v=fd36928f').then((m) => {
      if (ukolNaMape) return;
      kresleniMapy = m.kresleni({ map, zobrazStav });
      kresleniMapy.zapni();
    });
  },
  mesta3d: () => otevriMesta3d(),
  kompas: () => prepniKompas(),
  rezPrikop: () => ukazRez([[140.6, 11.35], [144.2, 11.35]], 'Mariánský příkop: nejhlubší místo oceánů, skoro 11 km pod hladinou.'),
  rezEverest: () => ukazRez([[85.6, 27.3], [88.2, 28.7]], 'Himálaj s Mount Everestem: nejvyšší hora světa, 8 849 m.'),
  rezAtlantik: () => ukazRez([[-60, 28], [-12, 28]], 'Atlantský oceán: uprostřed dna se táhne hřbet – podmořské pohoří, kde se rodí nové dno.'),
  vecer: () => otevriNebe(),
  cestaSvetlem: () => nastrojVeVesmiru('svetlo'),
  velikosti: () => nastrojVeVesmiru('velikosti'),
  jakDlouho: () => nastrojVeVesmiru('cesta'),
  vesmirKviz: () => nastrojVeVesmiru('kviz'),
  lideVesmir: () => nastrojVeVesmiru('lide'),
  galaxie: () => doVesmiruNa('galaxie'),
  obloha: () => doOblohy(),
  slunce: () => pristatNaTelese('slunce'),
  noc: () => nastavVrstvu('noc', true, true, true),
  kalendar: () => ukazKalendarSvatku(),
  pas: () => otevriPas(),
  zapisyZCest: () => otevriInfo(hlavicka('Můj deník', '📍 Zápisy z cest', 'Zápisy z cest'), seznamDeniku),
  mereni: () => prepniMereni(true),
  mereniPlochy: () => prepniMereni(true, 'plocha'),
  tisk: () => otevriTisk(),
  // Mapa Evropy s názvy k tisku (J038): přelet nad Evropu a tisk s názvy států (popisky, slepá mapa i očíslování jdou přepnout).
  tiskEvropy: () => {
    if (!map) return;
    naDnesniZemi();
    map.flyTo({ center: [15, 53], zoom: zoomProSirku(3.3, 53), pitch: 0, bearing: 0, duration: 900 });
    setTimeout(() => otevriTisk({ popisky: 'nazvy', co: 'staty' }), 1000);
  },
  stahovani: () => otevriMapyKeStazeni(),
  rodice: () => { otevriPas(); ukazRodice(); },
  hrady: () => { nastavVrstvu('hrady', true); if (map) priletNaRamecek([12.1, 48.55, 18.86, 51.06], 7.4); },
  jidla: () => { naDnesniZemi(); nastavVrstvu('jidla', true); map?.flyTo({ center: [30, 25], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); zobrazStav('🍲 Klepni na jídlo a dozvíš se, odkud je a z čeho se dělá.', 5000); },
  vychoziVrstvy: () => pouzijMapu('vychozi'),
  vypniVsechnyVrstvy: () => pouzijMapu('cista'),
  // Moje mapy: Objevuj odrolovaný na Vrstvy mapy – lišta ↺ Výchozí · 🧹 Čistý glóbus · uložené mapy · 💾 Uložit.
  mojeMapy: () => ovladani?.otevri('objevuj', { naGlobu: true }),
  // Mapa Glóbusu (dávka 561): všechno, co glóbus umí, jako ostrovní svět (assets/mapa-globusu.js).
  mapaGlobusu: () => ovladani?.mapa(),
  // Stezky na Mapě Glóbusu a Prohlídka za minutu (dávka 562) – obojí jen na přání.
  stezky: () => ovladani?.mapa().then((c) => c?.ukazStezky()),
  prohlidka: () => spustProhlidku(),
  nahodnyStat: () => nahodnyStat(),
  mesic: () => ukazPlanetu('mesic'),
  mars: () => ukazPlanetu('mars'),
  iss: () => { naDnesniZemi(); nastavVrstvu('iss', true); },
  zemetreseni: () => { naDnesniZemi(); nastavVrstvu('zemetreseni', true); map?.flyTo({ center: [-170, 15], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  zare: () => { naDnesniZemi(); nastavVrstvu('zare', true); map?.flyTo({ center: [-30, 62], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  pocasi: () => { naDnesniZemi(); nastavVrstvu('pocasi', true); },
  krajiny: () => { naDnesniZemi(); nastavVrstvu('biomy', true); },
  zvirata: () => { naDnesniZemi(); nastavVrstvu('zvirata', true); map?.flyTo({ center: [20, 5], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); },
  unesco: () => { naDnesniZemi(); nastavVrstvu('unesco', true); map?.flyTo({ center: [20, 30], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1600 }); zobrazStav('🏛️ Klepni na památku UNESCO a přečti si o ní.', 5000); },
  napoveda: () => otevriNapovedu(),
  // Moje → Nastavení a pomoc a Můj deník (dávka 549): novinky v nápovědě, uložení do zařízení a moje vrstvy jsou stránky Listu.
  novinky: () => otevriNapovedu(true),
  offline: () => ovladani?.otevri('vrstvy:offline'),
  mojeNaMape: () => ovladani?.otevri('vrstvy:moje'),
  // Nastavení rovnou (B059) – otevře nápovědu a skočí na ⚙️ Nastavení.
  // Náhodný rychlý kvíz – přednostně nehraný (stejně jako „👉 Zkus i…“).
  nahodnyKviz: () => import('./kvizy3.js?v=fd36928f').then((m) => {
    // Obce kolem domova bez nastaveného domova nejdou – pak jiný kvíz.
    const domov = denik.mista.some((x) => x.druh === 'domov');
    const k = m.doporucKviz(null);
    rychlyKviz(k === 'okoli' && !domov ? m.doporucKviz('okoli') : k);
  }),
  nastaveni: () => otevriNapovedu('nastaveni'),
  objevuj: () => otevriObjevuj(),
  souboj: () => otevriSouboj(),
  vypravaCas: () => vypravaId('cas-cesko')(),
  vypravaVesmir: () => vypravaId('vesmir')(),
  kvizDejiny: () => kvizTema('dejiny')(),
  kvizRekordy: () => kvizTema('rekordy')(),
};
// Rozcestník Objevuj (velké tlačítko dole): všechno na jednom místě.
const AKTIVNI_VRSTVA = { rostliny: 'rostliny', rostlinyCesko: 'rostlinyCesko', divyPrirody: 'divyPrirody', gejziry: 'gejziry', solnaJezera: 'solnaJezera', majaky: 'majaky', orloje: 'orloje', trojmezi: 'trojmezi', sporty: 'sporty', hracky: 'hracky', starovek: 'starovek', nejstarsiMesta: 'nejstarsiMesta', mestaNaVode: 'mestaNaVode', lode: 'lode', rekordniZvirata: 'rekordniZvirata', barevnaMista: 'barevnaMista', pravekLide: 'pravekLide', ostrovyZvirat: 'ostrovyZvirat', knihy: 'knihy', jezera: 'jezeraSveta', jeskyne: 'jeskyne', kanony: 'kanony', ledovce: 'ledovce', velkeOstrovy: 'velkeOstrovy', moreOceany: 'moreOceany', prehradyCesko: 'prehradyCesko', zvirataCesko: 'zvirataCesko', slavneStavby: 'slavneStavby', muzeaDeti: 'muzeaDeti', panovnici: 'panovnici', zemedelstvi: 'zemedelstvi', dobroty: 'dobroty', lazne: 'lazne', technika: 'technika', vyroba: 'vyroba', stromy: 'stromy', velkamesta: 'velkamesta', snidane: 'snidane', lesy: 'lesy', letiste: 'letiste', rozhledny: 'rozhledny', meteority: 'meteority', kosmodromy: 'kosmodromy', observatore: 'observatore', vitr: 'vitr', radar: 'radar', letadla: 'letadla', kamery: 'kamery', migrace: 'migrace', udalosti: 'udalosti', navstivene: 'navstivene', znalosti: 'znalosti', desky: 'desky', vodopady: 'vodopady', olympiady: 'olympiady', osobnosti: 'osobnosti', stanice: 'stanice', zoo: 'zoo', zemetreseni: 'zemetreseni', zare: 'zare', pocasi: 'pocasi', krajiny: 'biomy', zvirata: 'zvirata', unesco: 'unesco', hrady: 'hrady', jidla: 'jidla', iss: 'iss', noc: 'noc' };
window.globus.akce = AKCE;

// ---------------------------------------------------------------- technika (dávka 15)
// Poslední pohled na glóbus – uloží se chvilku po každém pohybu mapy.
if (map) {
  let ulozeniPohledu = null;
  map.on('moveend', () => {
    clearTimeout(ulozeniPohledu);
    ulozeniPohledu = setTimeout(() => {
      if (vesmir?.otevreno || nocniObloha?.otevreno) return;
      const c = map.getCenter();
      try {
        localStorage.setItem('globus-pohled', JSON.stringify({ c: [+c.lng.toFixed(3), +c.lat.toFixed(3)], z: +map.getZoom().toFixed(2), b: Math.round(map.getBearing()), p: Math.round(map.getPitch()), t: Date.now() }));
      } catch { /* soukromé okno */ }
    }, 1500);
  });
  // Když grafika na chvíli „vypadne“ (málo paměti, přepnutí aplikací), glóbus se obnoví sám – a řekne to.
  let obnovaGrafiky = null;
  map.on('webglcontextlost', () => {
    zobrazStav('🔄 Glóbus si na chvilku odpočinul – obnovuji obrázek…');
    clearTimeout(obnovaGrafiky);
    obnovaGrafiky = setTimeout(() => oznam('😕 Glóbus se sám neobnovil. Klepni sem a načte se znovu.', 30000, () => location.reload()), 15000);
  });
  map.on('webglcontextrestored', () => {
    clearTimeout(obnovaGrafiky);
    zobrazStav('✅ Glóbus je zpátky.', 3000);
    map.triggerRepaint();
  });
}

// ---------------------------------------------------------------- pro radost (dávka 16)
// Tajný poklad týdne: klepání do mapy, teplo/zima, nejvýš 12 pokusů.
async function spustPoklad() {
  if (!map) return;
  const ukol = zacniUkolNaMape('poklad', 'Načítám poklad…', 'Konec hledání');
  let poklad;
  try { poklad = await import('./zabava.js?v=fd36928f'); } catch (e) {
    if (ukolNaMape === ukol) ukonciUkolNaMape();
    throw e;
  }
  if (ukolNaMape !== ukol) return;
  if (poklad.pokladNalezen()) {
    ukonciUkolNaMape();
    zobrazStav('💰 Poklad tohoto týdne už máš! Příští týden bude schovaný jinde.', 6000);
    return;
  }
  ukol.poklad = poklad;
  ukol.pokusy = 0;
  map.flyTo({ center: [15, 25], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1500 });
  zadaniUkolu(`🗺️ Někde na Zemi je schovaný poklad. ${poklad.napovedaPokladu()} Klepni na glóbus – řeknu ti, jestli je teplo, nebo zima!`);
}
function hledejPokladZMapy(e) {
  const ukol = ukolNaMape;
  if (!ukol?.poklad) return;
  const r = ukol.poklad.hledejPoklad([e.lngLat.lng, e.lngLat.lat]);
  ukol.pokusy += 1;
  if (r.nalezen) {
    ukonciUkolNaMape();
    zobrazStav(r.text, 9000);
    mluv(r.text);
  } else if (ukol.pokusy >= 12) {
    ukonciUkolNaMape();
    zobrazStav(`${r.text} Došly pokusy – zkus to zítra znovu, poklad počká do konce týdne.`, 8000);
  } else {
    zadaniUkolu(`${r.text} (pokus ${ukol.pokusy} z 12)`);
    if (ctiNahlas()) mluv(r.text);
  }
}
// Můj cestovatel na glóbu (postavička, která přeletí do každého otevřeného státu).
let avatar = null;
let avatarP = null;
const nactiAvatar = () => (avatarP ||= import('./avatar.js?v=fd36928f').then((m) => {
  avatar = m.vytvorAvatar({ maplibregl, map, data, bezAnimaci: () => !!pristupnost().bezAnimaci });
  return avatar;
}));
const posledniBodAvatara = () => denik.mista.find((x) => x.druh === 'domov')?.bod || null;
mapaPripravenaAvatar();
function mapaPripravenaAvatar() {
  let zap = false;
  try { zap = !!JSON.parse(localStorage.getItem('globus-avatar') || '{}').zap; } catch { /* nic */ }
  if (!zap || !map) return;
  const start = () => nactiAvatar().then((a) => {
    a.nastav(true, posledniBodAvatara());
    const posledni = pas?.d?.naposledy?.[0];
    if (posledni) a.presun(posledni);
  });
  if (map.loaded()) start(); else map.once('load', start);
}
window.globus.nactiAvatar = nactiAvatar;

// Přednačtení článku z Wikipedie, když dítě najede nebo sáhne na výsledek hledání se státem – karta se pak otevře i s textem.
$('#vysledky')?.addEventListener('pointerover', (e) => {
  const li = e.target.closest?.('[role="option"][id^="vysledek-"]');
  const r = li && hledani.radky[Number(li.id.slice(9))];
  const s = r?.e?.druh === 'stat' ? stav.info[r.e.id] : null;
  if (s?.wiki) wikiSouhrn(s.wiki);
});

// Profily dětí na tomhle zařízení pro rodinné tabulky – data neaktivních profilů leží v globus-profil:<id>.
function rodinaProfilu(r) {
  const p = r.profily();
  return { profily: p.seznam, aktivni: p.aktivni, ctiBalik: (id) => { try { return JSON.parse(localStorage.getItem(`globus-profil:${id}`) || 'null'); } catch { return null; } } };
}

// ---------------------------------------------------------------- rychlé kvízy (třetí stovka)
// volby: { tyden, tabulka } – kvíz týdne (D072).
// Data rychlého kvízu podle druhu (sdílí rychlý kvíz, kvíz týdne i Otázka na tabuli): [modul kvizy3, d pro generátor].
// Kvízy z vrstev (K036–K083): která data potřebují – načtou se až při otevření kvízu.
const DATA_KVIZU_VRSTEV = {
  zvireStatu: ['zvirata', 'statyGeo'], historieStatu: ['historie'], vznikStatu: ['historie'], prostrediZvirat: ['zvirata'], potravaZvirat: ['zvirata', 'velikosti'],
  velikostZvirat: ['zvirata', 'velikosti'], rychlostZvirat: ['zvirata', 'velikosti'], ohrozeniZvirat: ['zvirata', 'velikosti'], rostlinyCeska: ['sady2'], rostlinySveta: ['sady2'], kdyKvete: ['sady2'], pravdaLezZvirata: ['zvirata', 'velikosti'], nepatriZvirata: ['zvirata'], spzOkresu: ['spz'], okresyKraje: ['spz'], povestiKraj: ['sady'],
  vynalezyStat: ['sady', 'statyGeo'], ohrozenaStat: ['sady', 'statyGeo'], nastrojeStat: ['sady', 'statyGeo'], lazneCeska: ['sady2'],
  vyrobaCeska: ['sady2'], technikaCeska: ['sady2'], rozhlednyVyssi: ['sady2'], prehradyCeska: ['sady2'], panovniciDriv: ['sady2'],
  pamatkyMest: ['sady2'], zvirataCeska: ['sady2'], cyklostezky: ['cyklo'],
  divyPrirody: ['sady2'], gejziry: ['sady2'], solnaJezera: ['sady2'], majaky: ['sady2'], orloje: ['sady2'], trojmezi: ['sady2'], sporty: ['sady2'], hracky: ['sady2'], starovek: ['sady2'], nejstarsiMesta: ['sady2'], mestaNaVode: ['sady2'], lode: ['sady2'], rekordniZvirata: ['sady2'], barevnaMista: ['sady2'], pravekLide: ['sady2'], ostrovyZvirat: ['sady2'], knihy: ['sady2'],
};
function dataKvizuVrstev(klic) {
  const p = new Set(DATA_KVIZU_VRSTEV[klic] || []);
  return Promise.all([
    p.has('historie') ? import('./historie-statu.js?v=fd36928f').then((m) => m.HISTORIE_STATU) : null,
    p.has('zvirata') ? data('zvirata.json') : null,
    p.has('velikosti') ? import('./velikosti-zvirat.js?v=fd36928f') : null,
    p.has('sady2') ? import('./sady2.js?v=fd36928f').then((m) => m.SADY2) : null,
    p.has('sady') ? import('./body-vrstvy.js?v=fd36928f').then((m) => m.SADY) : null,
    p.has('statyGeo') ? data('staty_hruby.json') : null,
    p.has('spz') ? import('./okresy-spz.js?v=fd36928f').then((m) => m.SPZ_OKRESU) : null,
    p.has('cyklo') ? data('cyklostezky.json') : null, p.has('cyklo') ? data('cesko_mesta.json') : null,
  ]).then(([historie, zvirata, velikosti, sady2, sady, statyGeo, spz, cyklo, ceskoMesta]) => ({ historie, zvirata, velikosti, sady2, sady, statyGeo, spz, cyklo, ceskoMesta }));
}
function dataRychlehoKvizu(klic) {
  const domov = denik.mista.find((x) => x.druh === 'domov');
  // Kvízy o Česku potřebují data Česka (a „Ve kterém kraji to je?“ i hrady).
  return Promise.all([import('./kvizy3.js?v=fd36928f'), klic === 'jizda' ? data('jizda.json').catch(() => ({})) : null,
    ['krajTvar', 'krajKde', 'horyCeska', 'rekyMest', 'povestiKraj'].includes(klic) ? nactiCesko() : null, klic === 'krajKde' ? data('hrady.json').catch(() => null) : null,
    klic === 'krajKde' ? data('cesko_kraje_obsah.json').catch(() => null) : null,
    klic === 'teplo' ? data('podnebi.json').then((d) => d.mesta).catch(() => null) : null,
    ['denNoc', 'polokoule', 'letadlo', 'severneji'].includes(klic) ? data('mesta.json').catch(() => null) : null,
    klic === 'slavniCesi' ? data('osobnosti.json').catch(() => null) : null,
    klic === 'okoli' ? data('cesko_obce.json').catch(() => null) : null,
    klic === 'rise' ? data('dejiny_staty.json').catch(() => null) : null, dataKvizuVrstev(klic)]).then(([m, jizda, cesko, hrady, krajeObsah, podnebi, mesta, osobnosti, obce, dejiny, vrstvy]) => {
    window.globus.kvizy3 = m;
    return [m, { info: stav.info, jizda, vnitrozemske: VNITROZEMSKE, kaspicke: U_KASPICKEHO, cesko, hrady, krajeObsah, podnebi, mesta, osobnosti, obce, domov, obrazekZasuvky, dejiny, ...vrstvy }];
  });
}
function rychlyKviz(klic, volby = {}) {
  // Obce kolem domova potřebují domov z deníku (D040).
  if (klic === 'okoli' && !denik.mista.some((x) => x.druh === 'domov')) return nabidniVyberDomova();
  return dataRychlehoKvizu(klic).then(([m, d]) => {
    m.otevriRychlyKviz(klic, d, {
      onOdpoved: (ok) => { zapisAktivitu('otazky'); if (ok) zapisAktivitu('spravne'); },
      onKonec: (k, body, z, nazev) => {
        const hv = body >= z * 0.9 ? 3 : body >= z * 0.6 ? 2 : body > 0 ? 1 : 0;
        if (hv) pas?.kviz?.(hv, `rychly-${k}`);
        zapisRychlyVysledek(k, body, z, nazev);
      },
      spustJiny: (k) => rychlyKviz(k), // „👉 Zkus i…“ na konci kvízu (D100)
      ukazBod: (bod, klic) => ukazMistoZKvizu(bod, klic),
      tyden: volby.tyden,
      tabulka: volby.tabulka,
    });
  });
}
window.globus.rychlyKviz = rychlyKviz;
window.globus.kontinentyZvirat = dopocitejKontinentyZvirat; // pro testy: světadíly bodů Zvířat světa
// Výsledky rychlých kvízů (K076): Pro rodiče v „Co dál procvičit“ doporučí ty, které dítěti nešly (poslední výsledek).
function zapisRychlyVysledek(klic, body, z, nazev) {
  if (!z) return;
  try {
    const v = JSON.parse(localStorage.getItem('globus-rychle-vysledky') || '{}') || {};
    v[klic] = [body, z, new Date().toISOString().slice(0, 10), String(nazev || '').slice(0, 80)];
    localStorage.setItem('globus-rychle-vysledky', JSON.stringify(v));
  } catch { /* plné úložiště – doporučení jen nebude */ }
}

// ---------------------------------------------------------------- oblíbené státy (třetí stovka)
const oblibene = () => { try { return JSON.parse(localStorage.getItem('globus-oblibene') || '[]'); } catch { return []; } };
function tlacitkoOblibeny(id) {
  const b = h('button', { type: 'button', class: 'tlacitko-sekundarni oblibeny-tlacitko', 'aria-pressed': String(oblibene().includes(id)) });
  const popis = () => { const ano = oblibene().includes(id); b.textContent = ano ? '⭐ V oblíbených' : '☆ Do oblíbených'; b.setAttribute('aria-pressed', String(ano)); };
  b.addEventListener('click', () => {
    const o = oblibene();
    const nove = o.includes(id) ? o.filter((x) => x !== id) : [...o, id].slice(-60);
    try { localStorage.setItem('globus-oblibene', JSON.stringify(nove)); } catch { /* plné úložiště */ }
    popis();
    if (nove.includes(id)) zvuk('ok');
  });
  popis();
  return b;
}
function otevriOblibene() {
  let d = $('#oblibene-staty');
  if (!d) {
    d = h('dialog', { id: 'oblibene-staty', class: 'dialog dialog-nastroj', 'aria-labelledby': 'oblibene-nadpis' });
    document.body.append(d);
  }
  const o = oblibene().filter((id) => stav.info[id]);
  d.replaceChildren(h('div', { class: 'dialog-hlava' }, h('div', {}, h('h2', { id: 'oblibene-nadpis' }, '⭐ Moje oblíbené státy'),
    h('p', {}, 'Stát přidáš tlačítkem ☆ v jeho kartě.')), h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))),
  h('div', { class: 'nastroj-obsah' }, o.length ? h('div', { class: 'stitky' }, ...o.map((id) => h('button', {
    type: 'button', class: 'stitek', onclick: () => { d.close(); ukazStat(id, { prelet: true }); },
  }, stav.info[id].iso2 ? h('img', { class: 'stitek-vlajka', src: `data/vlajky/${stav.info[id].iso2}.png`, alt: '' }) : null, stav.info[id].name)))
    : h('p', {}, 'Zatím tu nic není – otevři kartu státu a klepni na ☆ Do oblíbených.')));
  if (!d.open) d.showModal();
}

// ---------------------------------------------------------------- rychlé přepnutí profilu (sourozenci)
import('./rodice-zaklad.js?v=fd36928f').then((r) => {
  const p = r.profily();
  if (p.seznam.length < 2) return;
  const aktivni = r.aktivniProfil();
  const tl = h('button', { type: 'button', id: 'profil-prepinac', class: 'profil-prepinac', title: `Profil: ${aktivni.jmeno}`, 'aria-label': `Přepnout profil (teď ${aktivni.jmeno})` }, aktivni.ikona);
  tl.addEventListener('click', () => {
    let d = $('#profil-volba');
    if (!d) {
      d = h('dialog', { id: 'profil-volba', class: 'dialog dialog-nastroj', 'aria-label': 'Kdo jsi?' });
      document.body.append(d);
    }
    const hlava = h('div', { class: 'dialog-hlava' }, h('h2', {}, '👋 Kdo jsi?'),
      h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×')));
    d.replaceChildren(hlava, h('div', { class: 'profil-volby' }, ...r.profily().seznam.map((x) => h('button', {
      type: 'button', class: `profil-volba${x.id === p.aktivni ? ' aktivni' : ''}`, onclick: async () => {
        // Chráněné přepínání (J008): na jiné dítě jen s PINem rodiče.
        const z = r.zamek();
        if (x.id !== p.aktivni && z.pin && z.profily) {
          d.close();
          const { zeptejSeNaPin } = await import('./rodice-nastroje.js?v=fd36928f');
          if (!(await zeptejSeNaPin())) return;
        }
        if (r.prepniProfil(x.id)) location.reload(); else d.close();
      },
    }, h('span', { 'aria-hidden': 'true' }, x.ikona), x.jmeno))));
    d.showModal();
  });
  document.querySelector('.logo div')?.append(tl);
});

// ---------------------------------------------------------------- vzkaz, plán dne a splněný týdenní cíl
function kontrolaCilu() {
  Promise.all([import('./rodice3.js?v=fd36928f'), import('./rodice2.js?v=fd36928f')]).then(([r3, r2]) => {
    let cile = {};
    try { cile = JSON.parse(localStorage.getItem('globus-cile') || '{}'); } catch { /* nic */ }
    if (r3.cilSplnenPoprve(r2.pokrokTydne(), cile)) {
      import('./efekty.js?v=fd36928f').then((m) => m.oslava());
      oznam('🎉 Splnil(a) jsi týdenní cíl! Řekni to rodičům – v Pro rodiče je diplom na tisk.', 9000);
    }
  });
}
window.globus.kontrolaCilu = kontrolaCilu;
setInterval(kontrolaCilu, 5 * 60_000);

// Když se akce chystá déle (stahuje se modul nebo data – pomalý internet), ukáže se „⏳ Načítám…“ (B065),
// ať dítě ví, že se něco děje, a neklepe znovu. Po dokončení hláška sama zmizí.
const HLASKA_NACITAM = '⏳ Načítám…';
function sNacitanim(vysledek, zpozdeni = 400) {
  if (!vysledek || typeof vysledek.then !== 'function') return vysledek;
  const t = setTimeout(() => zobrazStav(HLASKA_NACITAM, 20000), zpozdeni);
  const hotovo = () => { clearTimeout(t); if ((ukolNaMape?.popis || $('#stav')).textContent === HLASKA_NACITAM) zobrazStav(''); };
  vysledek.then(hotovo, hotovo);
  return vysledek;
}
window.globus.sNacitanim = sNacitanim;
// Hlavní ovládání (dávka 549): dok 🚀 Objevuj · 🎯 Hraj · 🛂 Moje a List vlevo – viz ovladani.js.
const akceDlazdice = (k) => typeof AKCE[k] === 'function' && !skrytaAkce(k);
// Na kartách kategorií se počítají jen přidané vrstvy. Přehled umí vypnout i ty výchozí.
function zapnuteVrstvy(zakladni = false) {
  const ids = [...NA_GLOBU.flatMap((g) => g.vrstvy), ...VZHLED]
    .filter((id) => stav.vrstvy[id] && VRSTVA[id] && !!VRSTVA[id].zap === zakladni && !skrytaVrstva(id));
  if (!zakladni && stav.tema && stav.tema !== 'zadne' && TEMATA_MAPY[stav.tema]) ids.push('tema');
  return ids;
}
function vypniTema() {
  nastavTema('zadne');
  const vyber = $('#tema-vyber');
  if (vyber) vyber.value = 'zadne';
}
ovladani = vytvorOvladani({
  spust: (k) => {
    if (!akceDlazdice(k)) return null;
    ukonciUkolNaMape();
    zapisAktivitu(`akce:${k}`);
    if (k === 'zivaPlaneta' && map?.getZoom() >= ZOOM_PRISTANI && !planety?.aktivni && !pravek?.otevreno && !dejiny?.otevreno) {
      return sNacitanim(pristatTady(map.getCenter().wrap().toArray(), map.getBearing()));
    }
    return sNacitanim(AKCE[k]());
  },
  maAkci: akceDlazdice,
  aktivni: (klic) => (AKTIVNI_VRSTVA[klic] ? !!stav.vrstvy[AKTIVNI_VRSTVA[klic]]
    : klic === 'dejiny' ? !!dejiny?.otevreno : klic === 'pravek' ? !!pravek?.otevreno
      : klic === 'mesic' || klic === 'mars' ? planety?.otevreno && planety.planeta === klic : klic === 'planety' ? !!planety?.otevreno : false),
  vypni: (klic, jenZjistit = false) => {
    const id = AKTIVNI_VRSTVA[klic];
    if (!id) return false;
    if (!jenZjistit) nastavVrstvu(id, false);
    return true;
  },
  vrstva: (id) => (id === 'tema' ? (TEMATA_MAPY[stav.tema] ? { nazev: TEMATA_MAPY[stav.tema].nazev, ikona: '🎨' } : null)
    : VRSTVA[id] && !skrytaVrstva(id) ? { nazev: VRSTVA[id].nazev, ikona: IKONY_VRSTEV[id] || '•' } : null),
  zapnute: zapnuteVrstvy,
  skryta: skrytaVrstva,
  vypniVrstvu: (id) => {
    if (id === 'tema') vypniTema(); else nastavVrstvu(id, false);
    uloz();
  },
  // Moje mapy (dávka 560): rychlé mapy a uložené sady vrstev.
  mapy: stavMap,
  pouzijMapu,
  ulozMapu: ulozAktualniMapu,
  prejmenujMapu,
  smazMapu,
  qrMapy,
  zavriKartu: () => { if (!info.hidden) zavriInfo(); },
  // Mapa Glóbusu: je vrstva zapnutá, zapnout/vypnout (zapsat jako vyzkoušenou), oznámení s akcí.
  zapnuta: (id) => !!stav.vrstvy[id],
  prepniVrstvu: (id, zap) => {
    if (predKvizem) { zobrazStav('Během kvízu nebo hry se vrstvy nemění – nejdřív ji ukonči.', 4000); return false; }
    naDnesniZemi();
    nastavVrstvu(id, zap, true, true);
    if (zap) { zaznamenejZacatek(`vrstva:${id}`); ukazVrstvuNaMape(id); }
    return true;
  },
  oznam: (text, ms, klik) => oznam(text, ms, klik, { prednost: true }),
  // Moje → Nastavení a pomoc: řádek „Od stejného autora“ (bez odkazů ven, když je rodič vypnul, a bez internetu).
  odAutora: () => odStejnehoAutora(),
});
window.globus.ovladani = ovladani;
function otevriObjevuj() {
  ovladani.otevri('objevuj');
}

// Planety, mapy minulosti a pravěk z hledání, z Objevuj a z tipů „Co dál?“.
function ukazPlanetu(id, misto = null) {
  if (!planety) return;
  zastavOtaceni();
  if (!planety.otevreno) nastavVrstvu('planety', true);
  planety.nastav(id);
  if (misto) setTimeout(() => planety.ukazMisto(misto), 1300);
}
function ukazEru(rok, { stat = null, rise = null } = {}) {
  if (!dejiny) return Promise.resolve();
  zastavOtaceni();
  if (!dejiny.otevreno) nastavVrstvu('dejiny', true);
  return dejiny.ukaz(rok).then(() => {
    if (rise != null) dejiny.ukazRisi(rise);
    if (stat) priletNaStat(stat, 5.5, 0.8);
  });
}
function ukazPravek(ma, dinosaurus = null) {
  if (!pravek) return;
  zastavOtaceni();
  if (!pravek.otevreno) nastavVrstvu('pravek', true);
  pravek.ukaz(ma).then(() => { if (dinosaurus) pravek.ukazDino(dinosaurus); });
}

// 7) „Co dál?“ – na konci výpravy, lekce a kvízu nabídnout, co na to navazuje.
const kvizTema = (tema, oblast = null) => () => {
  kviz.nastaveni.tema = tema;
  if (oblast) kviz.nastaveni.oblast = oblast;
  if (kviz.otevreny) kviz.ukazNastaveni(); else kviz.otevri();
};
const vypravaId = (id) => () => {
  const v = VYPRAVY.find((x) => x.id === id);
  if (!v || !vypravy) return;
  otevriVypravy(); // stejná příprava jako z výběru výprav (zavře kvíz, školu, mapy minulosti, pravítko…)
  vypravy.start(v);
};
const lekceId = (id) => () => skola?.startId(id);
const skladacka = (oblast) => () => nactiHry().then(() => skladackaHra?.start(oblast)).catch(() => {});
const CO_DAL = {
  vyprava: {
    'kolem-sveta': [['🎯', 'Kvíz: státy světa', kvizTema('staty', '07_Cely_svet')], ['🏳️', 'Pexeso s vlajkami', () => otevriHru('pexeso')]],
    vltava: [['🏞️', 'Výprava: Největší řeky světa', vypravaId('reky')], ['🎯', 'Kvíz: řeky Česka', kvizTema('cz_reky')]],
    divy: [['📷', 'Fotokvíz: Kde to je?', kvizTema('foto')], ['🏰', 'Výprava: Hrady a zámky Česka', vypravaId('hrady')]],
    zvirata: [['📷', 'Fotokvíz se zvířaty', kvizTema('foto')], ['🦕', 'Pravěká Země a dinosauři', () => AKCE.pravek()]],
    poly: [['🐧', 'Lekce: Polární kraje', lekceId('polarni')], ['🌗', 'Den a noc – polární den', () => AKCE.noc()]],
    // Výpravy po tematických vrstvách (dávka 530): kvíz z míst, kudy výprava vedla.
    'divy-prirody': [['🏞️', 'Kvíz: Který div přírody to je?', () => AKCE.rychly_divyPrirody?.()]],
    'ostrovy-zvirat': [['🏝️', 'Kvíz: Ostrovy zvláštních zvířat', () => AKCE.rychly_ostrovyZvirat?.()]],
    'starovek': [['🏺', 'Kvíz: Dávné civilizace – kde byly?', () => AKCE.rychly_starovek?.()]],
    'nejstarsi-mesta': [['🏘️', 'Kvíz: Nejstarší města světa', () => AKCE.rychly_nejstarsiMesta?.()]],
    'mesta-na-vode': [['🛶', 'Kvíz: Města na vodě', () => AKCE.rychly_mestaNaVode?.()]],
    'knihy': [['📚', 'Kvíz: Místa ze slavných knih', () => AKCE.rychly_knihy?.()]],
    'lode': [['🚢', 'Kvíz: Slavné lodě', () => AKCE.rychly_lode?.()]],
    'barevna-mista': [['🌈', 'Kvíz: Barevná místa Země', () => AKCE.rychly_barevnaMista?.()]],
    'pravek-lide': [['🦴', 'Kvíz: Naleziště pravěkých lidí', () => AKCE.rychly_pravekLide?.()]],
    'pravek-cesko': [['🦕', 'Pravěká Země a dinosauři', () => AKCE.pravek()], ['🦴', 'Výprava: Za pravěkými lidmi', vypravaId('pravek-lide')]],
    'sporty': [['⚽', 'Kvíz: Odkud je sport?', () => AKCE.rychly_sporty?.()]],
    'gejziry': [['♨️', 'Kvíz: Kde je gejzír nebo horký pramen?', () => AKCE.rychly_gejziry?.()]],
    'majaky': [['🗼', 'Kvíz: Ve které zemi svítí maják?', () => AKCE.rychly_majaky?.()]],
    'solna-jezera': [['🧂', 'Kvíz: Které solné jezero to je?', () => AKCE.rychly_solnaJezera?.()]],
    'trojmezi-cesko': [['🔺', 'Kvíz: Trojmezí – které tři státy?', () => AKCE.rychly_trojmezi?.()]],
    'orloje-cesko': [['🕰️', 'Kvíz: Které hodiny to jsou?', () => AKCE.rychly_orloje?.()]],
    'rostliny-cesko': [['🌷', 'Kvíz: Kde u nás roste vzácná rostlina?', () => AKCE.rychly_rostlinyCeska?.()]],
    cesko: [['🎯', 'Kvíz: kraje Česka', kvizTema('cz_kraje')], ['🏰', 'Výprava: Hrady a zámky Česka', vypravaId('hrady')]],
    hrady: [['🎯', 'Kvíz: hrady a zámky', kvizTema('cz_hrady')], ['📜', 'Mapy minulosti: Karel IV.', () => ukazEru(1378)]],
    sopky: [['🌋', 'Zemětřesení tento týden', () => AKCE.zemetreseni()], ['🏞️', 'Výprava: Největší řeky světa', vypravaId('reky')]],
    reky: [['🎯', 'Kvíz: řeky světa', kvizTema('reky', '07_Cely_svet')], ['🛶', 'Výprava: Po Vltavě až do moře', vypravaId('vltava')]],
    alpy: [['🗻', 'Výprava: Himálaj ve 3D', vypravaId('himalaj')], ['🎯', 'Kvíz: pohoří', kvizTema('pohori')]],
    himalaj: [['🏔️', 'Výprava: Alpy ve 3D', vypravaId('alpy')], ['🎯', 'Kvíz: pohoří', kvizTema('pohori')]],
    'cas-cesko': [['🎯', 'Kvíz: Mapy minulosti', kvizTema('dejiny')], ['🏫', 'Lekce: Jak se měnila mapa Evropy', lekceId('evropa-cas')]],
    vesmir: [['🎯', 'Kvíz: Planety', kvizTema('planety')], ['🏫', 'Lekce: Sluneční soustava', lekceId('vesmir')]],
  },
  plavba: [['📜', 'Mapy minulosti: objevné plavby', () => ukazEru(1500)], ['🎯', 'Kvíz: moře a oceány', kvizTema('more', '07_Cely_svet')]],
  lekce: {
    globus: [['🧭', 'Výprava: Na sever a na jih', vypravaId('poly')]],
    svetadily: [['🧩', 'Skládačka: státy Afriky', skladacka('afrika')], ['🎯', 'Kvíz: státy světa', kvizTema('staty', '07_Cely_svet')]],
    cas: [['🌗', 'Den a noc (stroj času)', () => AKCE.noc()]],
    cesko: [['🧩', 'Skládačka: Střední Evropa', skladacka('stredni')]],
    kraje: [['🧩', 'Skládačka: kraje Česka', skladacka('kraje')], ['🎯', 'Kvíz: kraje', kvizTema('cz_kraje')]],
    reky: [['🛶', 'Výprava: Po Vltavě až do moře', vypravaId('vltava')], ['🎯', 'Kvíz: řeky Česka', kvizTema('cz_reky')]],
    hory: [['🎯', 'Kvíz: hory Česka', kvizTema('cz_pohori')]],
    evropa: [['🧩', 'Skládačka: státy Evropy', skladacka('evropa')], ['🎯', 'Kvíz: státy Evropy', kvizTema('staty', '01_Evropa')]],
    afrika: [['🎯', 'Kvíz: státy Afriky', kvizTema('staty', '02_Afrika')], ['🧩', 'Skládačka: Afrika', skladacka('afrika')]],
    asie: [['🎯', 'Kvíz: státy Asie', kvizTema('staty', '03_Asie')], ['🗻', 'Výprava: Himálaj ve 3D', vypravaId('himalaj')]],
    amerika: [['🎯', 'Kvíz: státy Jižní Ameriky', kvizTema('staty', '05_Jizni_Amerika')], ['🧩', 'Skládačka: Jižní Amerika', skladacka('jizni_amerika')]],
    australie: [['🎯', 'Kvíz: Austrálie a Oceánie', kvizTema('staty', '06_Australie_a_Oceanie')]],
    krajiny: [['🌳', 'Přírodní krajiny na mapě', () => AKCE.krajiny()], ['🎯', 'Kvíz: přírodní krajiny', kvizTema('krajiny')]],
    oceany: [['🎯', 'Kvíz: moře a oceány', kvizTema('more', '07_Cely_svet')], ['🏞️', 'Výprava: Největší řeky světa', vypravaId('reky')]],
    polarni: [['🧭', 'Výprava: Na sever a na jih', vypravaId('poly')], ['🌗', 'Den a noc – polární den a noc', () => AKCE.noc()]],
    lide: [['🗣️', 'Kvíz: Jazyky', kvizTema('jazyky')], ['🤝', 'Kvíz: Sousedé', kvizTema('sousede')]],
    'evropa-cas': [['⏳', 'Výprava: Cesta časem po Česku', vypravaId('cas-cesko')], ['🎯', 'Kvíz: Mapy minulosti', kvizTema('dejiny')]],
    vesmir: [['🚀', 'Výprava: Na Měsíc a na Mars', vypravaId('vesmir')], ['🎯', 'Kvíz: Planety', kvizTema('planety')]],
  },
  kviz: {
    dinosauri: [['🦕', 'Pravěká Země', () => AKCE.pravek()]], rekordy: [['🌋', 'Výprava: Sopky a zemětřesení', vypravaId('sopky')]],
    dejiny: [['📜', 'Mapy minulosti na glóbu', () => AKCE.dejiny()], ['⏳', 'Výprava: Cesta časem po Česku', vypravaId('cas-cesko')]],
    planety: [['🪐', 'Sluneční soustava na glóbu', () => AKCE.planety()], ['🚀', 'Výprava: Na Měsíc a na Mars', vypravaId('vesmir')]],
    cz_hrady: [['🏰', 'Výprava: Hrady a zámky Česka', vypravaId('hrady')]], satelit: [['🌕', 'Měsíc zblízka', () => AKCE.mesic()], ['🔴', 'Mars zblízka', () => AKCE.mars()]],
    svatky: [['📅', 'Kalendář svátků', () => ukazKalendarSvatku()]], jidla: [['🍽️', 'Jídla na mapě', () => AKCE.jidla()]],
    sousede: [['🧩', 'Skládačka: Střední Evropa', skladacka('stredni')]], staty: [['🎴', 'Kvarteto států', () => otevriHru('kvarteto')]],
    vlajky: [['🏳️', 'Pexeso s vlajkami', () => otevriHru('pexeso')]], anglicky: [['🔤', 'Pexeso česky a anglicky', () => otevriHru('pexeso')]],
    reky: [['🏞️', 'Výprava: Největší řeky světa', vypravaId('reky')]], krajiny: [['🌳', 'Přírodní krajiny na mapě', () => AKCE.krajiny()]],
    cz_kraje: [['🧩', 'Skládačka: kraje Česka', skladacka('kraje')]], jazyky: [['👨‍👩‍👧', 'Lekce: Lidé na Zemi', lekceId('lide')]],
  },
};
function coDal(druh, id) {
  const seznam = druh === 'vyprava' && VYPRAVY.find((v) => v.id === id)?.plavba ? CO_DAL.plavba : CO_DAL[druh]?.[id];
  const most = mostVen(druh, id);
  if (!seznam?.length && !most) return null;
  return h('div', { class: 'co-dal' },
    h('p', { class: 'nadtitul' }, 'Co dál?'),
    seznam?.length ? h('div', { class: 'co-dal-tlacitka' }, ...seznam.map(([ikona, text, akce]) => h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: akce }, `${ikona} ${text}`))) : null,
    most);
}

// Odkazy na weby stejného autora (přehled všech je na garon.cz). Most = jeden odkaz po dokončené výpravě nebo lekci
// (a u textu o kambriu v pravěku), nikdy při startu ani v okně, které samo vyskočí. Vedle odkazu je vždy adresa webu,
// kam vede; otevře se v novém okně s rel="noopener" jako ostatní odkazy ven (bez noreferrer a nofollow). Nevykreslí se,
// když rodič vypnul odkazy ven, ani bez internetu (když internet vypadne až potom, schová je CSS přes body.offline).
// Funkce (ne const), ať jdou zavolat i z ovládání vytvořeného výš v tomhle souboru.
function odkazVen(href, text) {
  return h('a', { href, target: '_blank', rel: 'noopener', class: 'odkaz' }, `${text} ↗`);
}
function lzeVen() {
  return !bezOdkazu() && navigator.onLine !== false;
}
function mostVen(druh, id) {
  if (!lzeVen()) return null;
  const v = vek();
  // Skládačka na Trilobitech je asi od devíti let – nejmenším se nenabízí.
  if ((druh === 'vyprava' && id === 'pravek-cesko') || (druh === 'pravek' && id === 500)) {
    return v === '8-10' || v === '11+'
      ? odstavecMostu('Chceš trilobita vidět zblízka? Poskládej si ho ze sedmi částí.', 'https://trilobiti.info/skladacka/', 'Trilobiti, český atlas trilobitů', 'trilobiti.info')
      : null;
  }
  // Lekce, které Domškoláci mají v jiném předmětu (Svět kolem nás: vesmír, zvířata, roční období, bezpečnost, čas),
  // most nedostanou – stránka Česko a svět by k nim neseděla. Opakování chyb není jedna lekce.
  const jinyPredmet = ['opakovani', 'zvirata-domov', 'bezpecne', 'obdobi', 'voda', 'vesmir-zeme', 'hory-sopky', 'vesmir', 'zvirata-prostredi',
    'co-jedi-zvirata', 'ostrovy-zvirat', 'sporty-sveta', 'voda-pod-zemi', 'mereni-casu'];
  if (druh !== 'lekce' || jinyPredmet.includes(id) || !LEKCE.some((l) => l.id === id)) return null;
  // Slepá mapa Česka zkouší řeky, pohoří a krajská města (pro 8–14 let); jinak stránka předmětu s cvičeními podle věku.
  if (['kraje', 'reky', 'hory'].includes(id) && v !== '5-7') {
    return odstavecMostu('Procvič si to: slepá mapa na Domškolácích.', 'https://domskolaci.info/cesko-a-svet/slepa-mapa/', 'Domškoláci, cvičení do školy', 'domskolaci.info');
  }
  const roky = { '5-7': 6, '8-10': 9, '11+': 12 }[v] || 9;
  return odstavecMostu('Procvič si to: cvičení o Česku a světě pro tvůj věk na Domškolácích.', `https://domskolaci.info/cesko-a-svet/?vek=${roky}`, 'Domškoláci, cvičení do školy', 'domskolaci.info');
}
function odstavecMostu(text, href, nazev, web) {
  return h('p', { class: 'most-ven' }, `${text} `, odkazVen(href, nazev), ` (${web})`);
}
// Moje → Nastavení a pomoc: jeden řádek, že existují další projekty stejného autora.
function odStejnehoAutora() {
  if (!lzeVen()) return null;
  return h('p', { class: 'od-autora' }, 'Od stejného autora: ', odkazVen('https://domskolaci.info/', 'Domškoláci, cvičení do školy'), ' (domskolaci.info) · ',
    odkazVen('https://garon.cz/', 'všechny projekty na garon.cz'));
}
// Nápověda a novinky se načtou až při otevření.
const nactiNapovedu = () => import('./napoveda.js?v=fd36928f');
function otevriNapovedu(novinky = false) {
  const d = $('#napoveda');
  const api = { akce: AKCE, skryta: (k) => skrytaAkce(k), zavri: () => d.close() };
  return nactiNapovedu().then((m) => {
    (novinky === 'nastaveni' ? m.vykresliNastaveni : novinky ? m.vykresliNovinky : m.vykresliNapovedu)($('#napoveda-obsah'), api);
    if (!d.open) d.showModal();
  }).catch(() => sluzbaNejde('Nápověda'));
}
const prepinacTlampacu = $('#tlampace');
function ukazStavTlampacu() {
  const videt = !document.body.classList.contains('skryte-tlampace');
  prepinacTlampacu.title = videt ? 'Schovat tlampače' : 'Ukázat tlampače';
  prepinacTlampacu.setAttribute('aria-label', prepinacTlampacu.title);
  prepinacTlampacu.firstElementChild.textContent = videt ? '🔊' : '🔇';
  // „🔊 Schovat“ samo vypadalo jako ztlumení – celé „Schovat tlampače“ (na úzké hlavičce jen sloveso).
  prepinacTlampacu.lastElementChild.replaceChildren(videt ? 'Schovat' : 'Ukázat', h('span', { class: 'tlampace-slovo' }, ' tlampače'));
}
prepinacTlampacu.addEventListener('click', () => {
  nastavViditelnostTlampacu(document.body.classList.contains('skryte-tlampace'));
  ukazStavTlampacu();
});
ukazStavTlampacu();
document.addEventListener('globus-chyba-cteni', () => oznam('Český hlas se nepodařilo načíst. Zkus čtení znovu.', 4500));

for (const akce of document.querySelectorAll('.dok-tlacitko, #domu')) {
  const nazev = akce.querySelector('.dok-popisek')?.textContent || 'Celá Země';
  akceSCtenim(akce, nazev, 'dok-volba', { znacka: 'div', tridaHlasu: 'hlas-v-rohu' });
}

// Automatické předčítání může běžet i se schovanými tlampači.
const tlacitkoCteni = $('#cteni-tlacitko');
function ukazStavCteni() {
  const zap = ctiNahlas();
  // 🔁 vedle (jen když se čte nahlas): přečte znovu poslední text – otázku, kartu, vysvětlení.
  $('#cteni-znovu').hidden = !zap;
  tlacitkoCteni.setAttribute('aria-pressed', String(zap));
  tlacitkoCteni.title = zap ? 'Čtu nahlas – klepni a přestanu' : 'Čti mi nahlas';
  tlacitkoCteni.setAttribute('aria-label', tlacitkoCteni.title);
}
function prepniCteni() {
  const zap = !ctiNahlas();
  nastavCteni(zap);
  if (!zap) return oznam('🔈 Čtení nahlas je vypnuté.', 2500);
  if (!info.hidden) prectiKartuSama();
  else mluv('Budu ti číst nahlas. Karty, otázky, vysvětlení i výpravy. Vypneš mě stejným tlačítkem.');
}
tlacitkoCteni.addEventListener('click', prepniCteni);
document.addEventListener('globus-cteni', ukazStavCteni);
$('#cteni-znovu').addEventListener('click', () => { if (!zopakuj()) mluv('Zatím jsem nic nečetl. Klepni na kartu nebo spusť kvíz.'); });
ukazStavCteni();
// 🎤 Hledání hlasem – jen kde to prohlížeč umí (Safari na iPadu, Chrome). Řeč převádí na text prohlížeč, glóbus nic neukládá.
{
  const Rozpoznani = window.SpeechRecognition || window.webkitSpeechRecognition;
  const tl = $('#hledat-hlasem');
  let r = null;
  if (Rozpoznani && tl) {
    tl.hidden = false;
    tl.addEventListener('click', () => {
      if (r) return r.abort();
      if ($('#hledat').disabled) return;
      r = new Rozpoznani();
      r.lang = 'cs-CZ';
      r.interimResults = true;
      r.maxAlternatives = 5;
      tl.classList.add('posloucha');
      tl.setAttribute('aria-pressed', 'true');
      // Pár příkladů povelů, ať je jasné, co všechno jde říct (C018).
      const priklady = [...PRIKLADY_POVELU].sort(() => Math.random() - 0.5).slice(0, 2);
      zobrazStav(`🎤 Poslouchám – řekni, co mám najít. Třeba ${priklady.join(' nebo ')}.`);
      // Safari občas výsledek nikdy neoznačí jako konečný – pak se hledá po skončení poslechu z posledního přepisu.
      let posledni = [];
      let hotovo = false;
      const najdi = (prepisy) => {
        if (hotovo || !prepisy.length) return;
        hotovo = true;
        if (provedPovel(prepisy)) {
          $('#hledat').value = '';
          return;
        }
        hledani.hledejHlasem(prepisy).then(() => {
          const prvni = hledani.radky.find((x) => x.typ === 'polozka' && !x.navrh)?.e;
          mluv(prvni ? prvni.name
            : 'Nic jsem nenašel. Zkus to říct jinak.');
        });
      };
      r.onresult = (e) => {
        const vysledek = e.results[e.results.length - 1];
        if (!vysledek?.length) return;
        const input = $('#hledat');
        posledni = Array.from({ length: vysledek.length }, (_, i) => vysledek[i]?.transcript).filter(Boolean);
        // Průběžně ukazovat, co slyší; po dořečení vybrat z více přepisů ten, pro který se něco najde.
        if (!vysledek.isFinal) {
          input.value = vysledek[0].transcript.trim();
          return;
        }
        najdi(posledni);
      };
      r.onerror = (e) => {
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') zobrazStav('🎤 Mikrofon není povolený – povol ho v nastavení prohlížeče.', 5000);
        else if (e.error === 'no-speech') zobrazStav('🎤 Nic jsem neslyšel – zkus to znovu.', 3500);
        else if (e.error !== 'aborted') zobrazStav('🎤 Hlas se nepodařilo rozpoznat – zkus to znovu.', 3500);
      };
      // Časový limit (A080): když 9 s nic neuslyší, poslech skončí s hláškou; nejdéle se poslouchá 20 s.
      const limitTicha = setTimeout(() => {
        if (!r || posledni.length) return;
        r.abort();
        zobrazStav('🎤 Neslyšel jsem tě – klepni na 🎤 a zkus to znovu.', 4500);
        mluv('Neslyšel jsem tě. Zkus to znovu.');
      }, 9000);
      const limitPoslechu = setTimeout(() => r?.stop(), 20000);
      r.onend = () => {
        clearTimeout(limitTicha);
        clearTimeout(limitPoslechu);
        r = null;
        najdi(posledni);
        tl.classList.remove('posloucha');
        tl.setAttribute('aria-pressed', 'false');
        if ($('#stav').textContent.startsWith('🎤 Poslouchám')) zobrazStav('');
      };
      try { r.start(); } catch { r = null; tl.classList.remove('posloucha'); }
    });
  }
}
// 10) Na počítači jde odpovídat klávesami 1–4 (kvíz, otázka dne, škola) – čísla jsou u odpovědí vidět.
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || !/^[1-6]$/.test(e.key)) return;
  if (e.target.closest?.('textarea, select, input:not([type="checkbox"]):not([type="radio"])')) return;
  const kde = document.querySelector('dialog[open]') || document.querySelector('#kviz:not([hidden]), #skola:not([hidden])');
  const volby = [...(kde?.querySelectorAll('.kviz-moznosti .kviz-moznost') || [])].filter((b) => b.offsetParent !== null);
  const b = volby[Number(e.key) - 1];
  if (!b) return;
  e.preventDefault();
  if (!b.disabled) b.click();
});
// Klávesové zkratky (na počítači): / = hledání, ? = nápověda. Ne při psaní do pole a ne s Ctrl/Cmd.
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || document.querySelector('dialog[open]')) return;
  // Při psaní do pole ne – zaškrtávátka, posuvníky a přepínače ale zkratkám nevadí.
  if (e.target.closest?.('textarea, select, [contenteditable="true"], input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="button"])')) return;
  if (e.key === '/') {
    e.preventDefault();
    $('#hledat').focus();
  } else if (e.key === '?') {
    e.preventDefault();
    otevriNapovedu();
  }
});

// ---------------------------------------------------------------- oznámení (nové odznaky apod.)
// Oznámení jdou za sebou: když přijde další (odznak, rekord…), to současné ještě chvíli zůstane, ať se dá přečíst.
// Nic nezdržuje: klepnutí ho zavře (✕ vpravo), prst ho odšmahne do strany, nahoru i dolů, a dokud je na něm prst
// nebo stisknutá myš, samo nezmizí – dá se v klidu dočíst (dávka 559).
let oznameniTimer;
let oznameniOd = 0;
let oznameniDo = 0; // kdy současné oznámení samo zmizí
let drziOznameni = false; // prst nebo stisknutá myš na oznámení – odpočet stojí
let oznameniTazeno = false; // po tahu prstem není klepnutí akce oznámení
const frontaOznameni = [];
// prednost: odpověď na to, co dítě právě udělalo (třeba zamčený odkaz) – ukáže se hned, přerušené oznámení počká.
let aktualniOznameni = null;
function casujOznameni(ms) {
  clearTimeout(oznameniTimer);
  oznameniDo = Date.now() + ms;
  if (!drziOznameni) oznameniTimer = setTimeout(dalsiOznameni, ms);
}
function oznam(text, ms = 4500, klik = null, { prednost = false } = {}) {
  const el = $('#oznameni');
  if (el.hidden) return ukazOznameni(text, ms, klik);
  if (el.textContent === text || frontaOznameni.some((x) => x.text === text)) return;
  if (prednost) {
    if (aktualniOznameni) frontaOznameni.unshift(aktualniOznameni);
    frontaOznameni.unshift({ text, ms, klik });
    clearTimeout(oznameniTimer);
    return dalsiOznameni();
  }
  frontaOznameni.push({ text, ms, klik });
  if (frontaOznameni.length > 4) frontaOznameni.shift();
  casujOznameni(Math.max(0, oznameniOd + 2500 - Date.now()));
}
function ukazOznameni(text, ms, klik) {
  const el = $('#oznameni');
  aktualniOznameni = { text, ms, klik };
  el.textContent = text;
  ctiSam(text, { zpozdeni: 700, neprerusovat: true, docasne: true });
  el.title = klik ? 'Klepni sem (✕ jen zavře)' : 'Klepni nebo odšmahni a zavře se';
  el.classList.toggle('s-akci', !!klik);
  el.onclick = (e) => {
    if (oznameniTazeno) { oznameniTazeno = false; return; }
    clearTimeout(oznameniTimer);
    // ✕ vpravo jen zavře – i oznámení s akcí („Klepni sem a…“).
    const naKrizku = e?.clientX > el.getBoundingClientRect().right - 40;
    if (klik && !naKrizku) klik();
    dalsiOznameni();
  };
  el.classList.remove('odchazi', 'tazene', 'klidne');
  el.style.translate = '';
  el.style.opacity = '';
  el.hidden = false;
  zmerPanely();
  el.classList.remove('vidim');
  void el.offsetWidth; // restart animace
  el.classList.add('vidim');
  oznameniOd = Date.now();
  casujOznameni(ms);
}
function dalsiOznameni() {
  const el = $('#oznameni');
  const dalsi = frontaOznameni.shift();
  if (dalsi) ukazOznameni(dalsi.text, dalsi.ms, dalsi.klik);
  else { el.hidden = true; aktualniOznameni = null; }
}
// Tah prstem (nebo myší): oznámení jde za prstem a po kousku dál (nebo rychlém švihnutí) odletí tím směrem.
{
  const el = $('#oznameni');
  let tah = null;
  let odlet = 0;
  const pust = () => {
    drziOznameni = false;
    if (!el.hidden) casujOznameni(Math.max(1500, oznameniDo - Date.now()));
  };
  el.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    tah = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId, jede: false };
    drziOznameni = true;
    clearTimeout(oznameniTimer);
    try { el.setPointerCapture(e.pointerId); } catch { /* prst už je pryč */ }
  });
  el.addEventListener('pointermove', (e) => {
    if (tah?.id !== e.pointerId) return;
    const dx = e.clientX - tah.x;
    const dy = e.clientY - tah.y;
    if (!tah.jede && Math.hypot(dx, dy) < 6) return;
    tah.jede = true;
    el.classList.add('tazene');
    el.style.translate = `${dx}px ${dy}px`;
    el.style.opacity = String(Math.max(0.25, 1 - Math.hypot(dx, dy) / 240));
  });
  const konec = (e, zruseno) => {
    if (tah?.id !== e.pointerId) return;
    const dx = e.clientX - tah.x;
    const dy = e.clientY - tah.y;
    const kus = Math.hypot(dx, dy);
    const rychle = kus > 20 && kus / Math.max(1, performance.now() - tah.t) > 0.5;
    const jel = tah.jede;
    const dlouho = performance.now() - tah.t > 600;
    tah = null;
    el.classList.remove('tazene');
    // Po tahu se příletová animace už nepřehraje – oznámení jen klidně sjede zpátky na místo.
    if (jel) el.classList.add('klidne');
    // Po tahu ani po dlouhém podržení (dítě si to četlo) puštění prstu nic nespustí ani nezavře.
    if (jel || dlouho) oznameniTazeno = true;
    if (jel && !zruseno && (Math.abs(dx) > 56 || Math.abs(dy) > 36 || rychle)) {
      drziOznameni = false;
      clearTimeout(oznameniTimer);
      const k = 420 / Math.max(1, kus);
      el.classList.add('odchazi');
      el.style.translate = `${dx * k}px ${dy * k}px`;
      el.style.opacity = '0';
      const muj = ++odlet;
      const text = el.textContent;
      setTimeout(() => {
        // Mezitím mohlo přijít jiné oznámení s předností – to zůstane.
        if (muj !== odlet || el.textContent !== text || el.hidden) return;
        dalsiOznameni();
      }, 180);
      return;
    }
    el.style.translate = '';
    el.style.opacity = '';
    pust();
  };
  el.addEventListener('pointerup', (e) => konec(e, false));
  el.addEventListener('pointercancel', (e) => konec(e, true));
  // Klepnutí bez tahu zůstane klepnutím (i když prst trochu ujel) – příznak tahu platí jen pro jedno klepnutí.
  el.addEventListener('pointerdown', () => { oznameniTazeno = false; }, true);
}

// Rodičovský zámek „Nepouštět odkazy ven“: klepnutí na odkaz mimo glóbus (Wikipedie, Mapy.cz…) jen oznámí,
// že je vypnutý. Soubory glóbu (mapy ke stažení, PDF) a odkazy uvnitř stránky fungují dál.
document.addEventListener('click', (e) => {
  const a = e.target.closest?.('a[href]');
  if (!a || !bezOdkazu()) return;
  let url;
  try { url = new URL(a.href, location.href); } catch { return; }
  if (url.origin === location.origin || !/^https?:$/.test(url.protocol)) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  oznam('🔒 Odkazy ven jsou vypnuté rodičem – zůstáváme na glóbu.', 3500, null, { prednost: true });
}, true);

// Nečekaná chyba ve skriptu: srozumitelné oznámení (nejvýš jednou za minutu) místo tichého „zamrznutí“.
{
  let posledni = 0;
  const ohlas = (chyba) => {
    const text = String(chyba?.message || chyba || '');
    // Zrušené a nepovedené požadavky na síť (bez internetu) se řeší jinde – to není chyba glóbu.
    if (!text || /AbortError|aborted|Failed to fetch|Load failed|NetworkError|ResizeObserver|Script error/i.test(text)) return;
    if (Date.now() - posledni < 60_000) return;
    posledni = Date.now();
    // Klepnutí na oznámení glóbus načte znovu (karta, pohled a rozehrané hry se pamatují).
    oznam('😕 Něco se nepovedlo. Kdyby glóbus přestal poslouchat, klepni sem a načtu ho znovu.', 8000, () => location.reload());
  };
  addEventListener('error', (e) => { if (e.error) ohlas(e.error); });
  addEventListener('unhandledrejection', (e) => ohlas(e.reason));
}

// ---------------------------------------------------------------- velikost písma i na mapě
// Posuvník „Velikost písma“ (i přepínač Větší písmo) zvětší také popisky na mapě – názvy států, měst, řek a hor.
// Modul se načte, až když je písmo jiné než základní; při tažení posuvníkem se počká, až se prst zastaví.
let stylMapyNacten = false;
let popiskyNacteny = false;
let pismoCasovac = 0;
function pismoNaMape() {
  if (!map || !stylMapyNacten || (faktorPisma() === 1 && !popiskyNacteny)) return;
  import('./popisky.js?v=fd36928f').then((m) => { popiskyNacteny = true; m.nastavPopisky(map, faktorPisma()); }).catch(() => {});
}
document.addEventListener('globus-pismo', () => { clearTimeout(pismoCasovac); pismoCasovac = setTimeout(pismoNaMape, 250); });

// ---------------------------------------------------------------- denní cíl (D011)
// Po 10 zodpovězených otázkách za den pochvala (týden po dnech ukazuje graf v nastavení kvízu).
const DENNI_CIL = 10;
function denniCil(oslavit = false) {
  const n = aktivita()[dnesKlic()]?.otazky || 0;
  if (oslavit && n === DENNI_CIL) oznam(`🎯 Dnešní cíl splněn – ${DENNI_CIL} otázek! Šikula.`, 6000);
  return n;
}
document.addEventListener('globus-aktivita', (e) => { if (e.detail?.co === 'otazky') denniCil(true); });
window.globus.denniCil = denniCil;

// ---------------------------------------------------------------- razítko „buch“ (E089)
// Nové razítko v pasu se na chvíli „otiskne“ přes glóbus – kulaté razítko s vlajkou a jménem státu.
function razitkoBuch(id) {
  const s = stav.info[id];
  if (!s || document.body.classList.contains('p-klid') || document.body.classList.contains('p-bezAnimaci')) return null;
  document.querySelector('.razitko-buch')?.remove();
  const el = h('div', { class: 'razitko-buch', 'aria-hidden': 'true' },
    s.iso2 ? h('img', { src: `data/vlajky/${s.iso2}.png`, alt: '' }) : null, h('strong', {}, s.name), h('small', {}, new Date().toLocaleDateString('cs-CZ')));
  document.body.append(el);
  setTimeout(() => el.remove(), 1900);
  return el;
}
window.globus.razitkoBuch = razitkoBuch;

// ---------------------------------------------------------------- cestovatelský pas
let denni = null;
let noveOdznaky = [];
let casovacOdznaku = null;
// Tajné odznaky: večer po osmé (Noční sova) a pozdrav „ahoj“ do hledání (Zdvořilý cestovatel).
// (V automatickém testu ne – oznámení v náhodnou chvíli by rušilo kontroly.)
if (new Date().getHours() >= 20 && !navigator.webdriver) setTimeout(() => pas?.tajny('sova'), 8000);
// Připomínka spánku (J068): po 20. hodině jednou za večer jemně – glóbus tu bude i zítra.
if (!navigator.webdriver) {
  const pripomenSpanek = () => {
    const d = new Date();
    if (d.getHours() < 20) return;
    const dnes = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
    try {
      if (localStorage.getItem('globus-spanek') === dnes) return;
      localStorage.setItem('globus-spanek', dnes);
    } catch { return; }
    oznam('🌙 Je po osmé večer. Za chvíli je čas jít spát – glóbus tu na tebe počká i zítra. Dobrou noc!', 9000);
  };
  setTimeout(pripomenSpanek, 20_000);
  setInterval(pripomenSpanek, 5 * 60_000);
}
$('#hledat')?.addEventListener('input', (e) => { if (/^\s*ahoj\s*!?\s*$/i.test(e.target.value)) pas?.tajny('ahoj'); });
let skola = null;
const pas = new Pas({
  info: () => stav.info,
  vypravyCelkem: VYPRAVY.length,
  serie: () => denni?.nejdelsi || 0,
  lekce: () => skola?.souhrn(),
  onRazitko: (id) => {
    zapisAktivitu('staty');
    zapisNovyStat(id);
    if (window.globus.vypravy?.otevrena && stav.info[id]) {
      // Razítko ze zastávky výpravy (F042) – potichu, ať nepřeruší vyprávění.
      zobrazStav(`🛂 Razítko z výpravy: ${stav.info[id].name}`, 3500);
      razitkoBuch(id);
    } else if (!kviz.otevreny && !souboj?.aktivni && stav.info[id]) {
      import('./efekty.js?v=fd36928f').then((m) => m.konfety(60));
      zvuk('ok');
      oznam(`🛂 Nové razítko v pasu: ${stav.info[id].name}!`, 3500);
      razitkoBuch(id);
      avatar?.oslav();
    }
    if (stav.vrstvy.objevene) map?.setFeatureState({ source: 'staty', id }, { objeveno: true });
  },
  // Víc odznaků najednou (třeba po kvízu) – jedno oznámení a jeden zvuk místo několika za sebou.
  onOdznak: (o) => {
    noveOdznaky.push(o);
    clearTimeout(casovacOdznaku);
    casovacOdznaku = setTimeout(() => {
      const v = noveOdznaky;
      noveOdznaky = [];
      const jmena = v.map((x) => x.nazev).join(', ');
      oznam(v.length === 1 ? `${v[0].ikona} Nový odznak: ${v[0].nazev}!` : `${v.map((x) => x.ikona).join(' ')} Nové odznaky: ${jmena}!`, v.length > 1 ? 6000 : undefined);
      zvuk('odznak');
      if (!kviz.otevreny) mluv(v.length === 1 ? `Nový odznak: ${v[0].nazev}!` : `Máš ${v.length} ${v.length <= 4 ? 'nové odznaky' : 'nových odznaků'}: ${jmena}!`);
      window.globus.posledniOdznaky = v.map((x) => x.id);
    }, 300);
  },
});
window.globus.pas = pas;

// ---------------------------------------------------------------- otázka dne
denni = new OtazkaDne({
  info: () => stav.info,
  data,
  ukazStat: (id) => { zastavOtaceni(); ukazStat(id, { prelet: true }); },
  ukazBod: (bod, zoom = 5) => { zastavOtaceni(); map?.flyTo({ center: bod, zoom: zoomProSirku(zoom, bod[1]), pitch: 0, offset: posunStredu(), duration: 1800 }); },
  planety: PLANETY,
  ukazAkci(a) {
    if (a.planeta) ukazPlanetu(a.planeta);
    else if (a.rok) ukazEru(a.rok, { stat: a.stat, rise: a.rise });
    else if (a.ma != null) ukazPravek(a.ma, a.dino);
  },
  onOdpoved: () => pas.zkontroluj(),
});
window.globus.denni = denni;

// ---------------------------------------------------------------- mapy minulosti
// Během map minulosti: přírodní podklad bez dnešních hranic a názvů.
let predDejinami = null;
const dejiny = map ? new Dejiny({
  map,
  data,
  schovej() {
    skladackaHra?.ukonci();
    hledackaHra?.ukonci();
    souboj?.zavri();
    if (kviz.otevreny) kviz.zavri();
    // Výpravu a lekci nezavírat, když režim zapnula ona sama (krok „Cesta časem“, „Na Měsíc“…).
    if (!rezimZAktivity) {
      vypravy?.zavri();
      skola?.zavri();
    }
    ukonciUkolNaMape();
    porovnani?.zrus();
    ukazPorovnani(false);
    zavriInfo();
    zastavOtaceni();
    ukazStrojCasu(false);
    if (stav.vrstvy.noc) nastavVrstvu('noc', false, false);
    predDejinami = { podklad: stav.podklad };
    nastavPodklad('priroda', false);
    const vidim = (l, zap) => { if (map.getLayer(l)) map.setLayoutProperty(l, 'visibility', zap ? 'visible' : 'none'); };
    for (const l of map.getStyle().layers) if (l.type === 'symbol' && !l.id.startsWith('dejiny')) vidim(l.id, false);
    for (const l of [...KVIZ_SKRYT, 'hranice', 'pasma-plochy', 'pasma-cary']) vidim(l, false);
    if (dejiny?.dnes) vidim('hranice', true);
  },
  dnesniHranice(zap) { if (map.getLayer('hranice')) map.setLayoutProperty('hranice', 'visibility', zap ? 'visible' : 'none'); },
  onEra: (rok) => pas?.objev('era', rok),
  obnov() {
    if (!predDejinami) return;
    nastavPodklad(predDejinami.podklad, false);
    predDejinami = null;
    for (const v of Object.values(VRSTVA)) {
      if (v.vrstvy) for (const l of v.vrstvy) if (map.getLayer(l)) map.setLayoutProperty(l, 'visibility', stav.vrstvy[v.id] ? 'visible' : 'none');
    }
    obnovTema();
    obnovVlajky();
  },
  onZavri: () => nastavVrstvu('dejiny', false, false),
  prazdne(bod) {
    statNaMiste(bod).then((id) => { if (id) oznam('Tady tehdy žádný stát nebyl – jen kmeny a národy bez státu, nebo o něm nevíme.', 4000); }).catch(() => {});
  },
  karta(p, rok) {
    const nazev = p.n || p.en;
    // „Dnes je tu…“ – dnešní státy na jeho území (klepnutím zpátky do dneška na kartu státu).
    const dnes = h('div', { class: 'sousede' });
    data('dejiny_staty.json').then((d) => {
      const ids = (d.rise[String(rok)]?.[String(p.id)] || []).filter((x) => stav.info[x]);
      if (!ids.length) return;
      dnes.replaceChildren(h('p', {}, ids.length > 1 ? `Dnes jsou na jeho území tyto státy (${ids.length}):` : 'Dnes je tu:'),
        h('div', { class: 'stitky' }, ...ids.map((x) => h('button', { type: 'button', class: 'stitek', onclick: () => ukazStat(x, { prelet: true }) },
          stav.info[x].iso2 ? h('img', { class: 'stitek-vlajka', src: `data/vlajky/${stav.info[x].iso2}.png`, alt: '', loading: 'lazy' }) : null, stav.info[x].name))));
    }).catch(() => {});
    otevriInfo(
      hlavicka(`Mapa roku ${rokText(rok)}`, nazev, nazev),
      h('dl', { class: 'fakta' }, ...faktaDejin(p, rok).map(([a, b]) => fakt(a, b))),
      !p.n && p.en ? h('p', { class: 'poznamka' }, `Česky nemá ustálený název – anglicky ${p.en}.`) : null,
      dnes,
      p.w ? wikiBlok(p.w) : null);
  },
}) : null;
window.globus.dejiny = dejiny;
window.globus.ukazStat = ukazStat;
window.globus.ukazMistoKarta = ukazMisto; // karta místa (města, hory…) – pro testy
window.globus.ukazKraj = ukazKraj; // karta kraje – pro testy
window.globus.ukazVodopad = ukazVodopad;
window.globus.ukazOlympiadu = ukazOlympiadu;
window.globus.ukazOsobnosti = ukazOsobnosti;
window.globus.ukazStanici = ukazStanici;
window.globus.ukazZoo = ukazZoo;
window.globus.priletNaBod = priletNaBod;
window.globus.ukazHrad = ukazHrad;
window.globus.ukazKdeJsem = ukazKdeJsem;
window.globus.ukazMisto = ukazMisto;
window.globus.ukazZemi = ukazZemi; // karta historické země – pro testy
window.globus.ukazCyklotrasu = ukazCyklotrasu;
window.globus.ukazOkresPodleJmena = ukazOkresPodleJmena;

// ---------------------------------------------------------------- Měsíc a Mars
// Glóbus se promění v jiné těleso: všechny vrstvy Země se schovají a po návratu vrátí přesně, jak byly.
let predPlanetou = null;
const prstence = map ? new Prstence(map) : null;
const planety = map ? new Planety({
  map,
  onZmena(planeta) {
    omezZoom();
    prstence?.zapni(planeta === 'saturn'); // prstence Saturnu přes glóbus
    // Odznak Astronaut počítá Měsíc a planety – Slunce se do nich nepočítá.
    if (planeta !== 'zeme' && planeta !== 'slunce') pas?.objev('planeta', planeta);
  },
  schovej() {
    skladackaHra?.ukonci();
    hledackaHra?.ukonci();
    souboj?.zavri();
    if (kviz.otevreny) kviz.zavri();
    // Výpravu a lekci nezavírat, když režim zapnula ona sama (krok „Cesta časem“, „Na Měsíc“…).
    if (!rezimZAktivity) {
      vypravy?.zavri();
      skola?.zavri();
    }
    ukonciUkolNaMape();
    porovnani?.zrus();
    ukazPorovnani(false);
    zavriInfo();
    ukazStrojCasu(false);
    predPlanetou = {
      sky: map.getSky(), teren: !!map.getTerrain(),
      vrstvy: Object.fromEntries(map.getStyle().layers.map((l) => [l.id, map.getLayoutProperty(l.id, 'visibility') ?? 'visible'])),
    };
    if (predPlanetou.teren) map.setTerrain(null);
    for (const l of map.getStyle().layers) if (l.id !== 'pozadi' && !l.id.startsWith('planeta-')) map.setLayoutProperty(l.id, 'visibility', 'none');
    const input = $('#hledat');
    input.dataset.placeholderPlaneta = input.placeholder;
    input.placeholder = 'Hledej planetu, místo nebo dnešní Zemi…';
    document.body.classList.add('jina-planeta');
  },
  obnov() {
    if (!predPlanetou) return;
    for (const l of map.getStyle().layers) {
      if (l.id.startsWith('planeta-')) map.setLayoutProperty(l.id, 'visibility', 'none');
      else if (predPlanetou.vrstvy[l.id]) map.setLayoutProperty(l.id, 'visibility', predPlanetou.vrstvy[l.id]);
    }
    map.setSky(predPlanetou.sky);
    if (predPlanetou.teren) map.setTerrain({ source: 'dem', exaggeration: 1.5 });
    predPlanetou = null;
    const input = $('#hledat');
    input.disabled = false;
    input.placeholder = input.dataset.placeholderPlaneta || input.placeholder;
    document.body.classList.remove('jina-planeta');
    zavriInfo();
  },
  onZavri: () => nastavVrstvu('planety', false, false),
  doVesmiru: () => doVesmiru(),
  karta(m, p) {
    otevriInfo(
      hlavicka(`${p.nazev} · ${m.druh === 'pristani' ? 'přistání sondy' : 'zajímavé místo'}`, m.n, `${m.n}. ${m.text}`),
      m.rok ? h('dl', { class: 'fakta' }, fakt('Rok', String(m.rok))) : null,
      h('p', { class: 'popis-mista' }, vlna(m.text)));
  },
}) : null;
window.globus.planety = planety;

// ---------------------------------------------------------------- vesmír a noční obloha
// Oddálení glóbu (kolečko, sevření prstů, tlačítko −) pokračuje do vesmíru: Země s Měsícem, Sluneční soustava,
// hvězdy a galaxie. Přiblížením k tělesu se na něm přistane, k Zemi zpátky na glóbus; vrací i „🌍 Zpět na Zemi“ a Esc.
// Opravdové fotky oblohy ukáže dalekohled (nocniObloha) – zavře se tam, odkud se otevřel.
const polomerGlobu = (z = map.getZoom()) => 81.49 * 2 ** z; // poloměr glóbu na obrazovce v pixelech
const zoomDoVesmiru = () => zoomCeleZeme() - 1;
// Vesmír (s hvězdami a galaxiemi) a dalekohled se načtou až při první cestě do vesmíru – nebo už když se glóbus
// oddaluje k hranici vesmíru, ať je přechod plynulý.
let vesmir = null;
let nocniObloha = null;
let vesmirP = null;
function nactiVesmir() {
  if (!map) return Promise.resolve(null);
  vesmirP ||= Promise.all([import('./vesmir.js?v=fd36928f'), import('./obloha.js?v=fd36928f')]).then(([{ Vesmir }, { Obloha }]) => {
    vesmir = vytvorVesmir(Vesmir);
    nocniObloha = vytvorDalekohled(Obloha);
    window.globus.vesmir = vesmir;
    window.globus.obloha = nocniObloha;
    return vesmir;
  }).catch((e) => {
    vesmirP = null;
    sluzbaNejde('Vesmír');
    throw e;
  });
  return vesmirP;
}
window.globus.nactiVesmir = nactiVesmir;
// Čas zavření vesmíru: chvíli potom se do vesmíru znovu neletí, i když glóbus ještě doznívá v oddalování
// (prsty nebo kolečko z cesty do vesmíru by ho jinak hned otevřely znovu).
let vesmirZavrenCas = 0;
const vytvorVesmir = (Vesmir) => new Vesmir({
  data,
  zobrazStav,
  pristat: (id, polomer) => pristatNaTelese(id, polomer),
  onStupen: (id) => {
    pas?.objev('vesmir', id);
    if (['galaxie', 'skupina', 'vesmir'].includes(id)) pas?.objev('galaxie', id);
  },
  naZemi: (polomer) => zpetNaZemi(polomer),
  dalekohled: (cil) => doOblohy(cil),
  nastroj: (id) => otevriNastroj(id),
  onOtevreno: (zap) => {
    document.body.classList.toggle('ve-vesmiru', zap);
    if (!zap) {
      vesmirZavrenCas = performance.now();
      map?.stop();
    }
  },
});
// Vesmírné nástroje (assets/vesmir-nastroje.js) a „Dnes večer na obloze“ (assets/nebe.js) – načtou se až při použití.
function otevriNebe() {
  return import('./nebe.js?v=fd36928f').then((m) => m.otevriNebe({ bod: odkudCesta || PRAHA, kde: odkudCesta ? 'z místa, kde jsi' : 'z Prahy' }));
}
function otevriNastroj(id) {
  if (id === 'nebe') return otevriNebe();
  return import('./vesmir-nastroje.js?v=fd36928f').then((m) => m.otevriNastroj(id, { vesmir, pas }));
}
// Cesta světlem a ostatní nástroje i z Objevuj a z hledání (vesmír se otevře, je-li potřeba).
async function nastrojVeVesmiru(id) {
  if (id === 'svetlo') {
    await doVesmiru('zeme');
    if (!vesmir?.otevreno) return;
  }
  otevriNastroj(id);
}
let navratZDalekohledu = 'zeme'; // 'vesmir' | 'zeme'
const vytvorDalekohled = (Obloha) => new Obloha({
  data,
  zobrazStav,
  zpet: () => zpetZDalekohledu(),
  onCil: (o) => pas?.objev('dalekohled', o?.n),
  onPovest: (id) => pas?.objev('povest', id),
  zpetText: () => (navratZDalekohledu === 'vesmir' ? '← Zpět do vesmíru' : '← Zpět na glóbus'),
  naZemi: () => zpetNaZemi(),
  onOtevreno: (zap) => document.body.classList.toggle('na-obloze', zap),
});
// Ostatní režimy a hry se před cestou do vesmíru zavřou.
function opustRezimy() {
  ukonciUkolNaMape();
  skladackaHra?.ukonci();
  hledackaHra?.ukonci();
  souboj?.zavri();
  if (kviz.otevreny) kviz.zavri();
  vypravy?.zavri();
  skola?.zavri();
  zastavOtaceni();
  zavriInfo();
  if (planety?.otevreno) nastavVrstvu('planety', false, false);
  if (pravek?.otevreno) nastavVrstvu('pravek', false, false);
  if (dejiny?.otevreno) nastavVrstvu('dejiny', false, false);
}
// Z jiné planety se letí od ní (z Marsu je ve vesmíru vybraný Mars) – těleso naváže na velikost glóbu.
async function doVesmiru(od = 'zeme', { polomer = null } = {}) {
  if (!(await nactiVesmir().catch(() => null))) return;
  const odkud = planety?.aktivni ? planety.planeta : od;
  opustRezimy();
  nocniObloha?.zavri();
  pas?.objev('vesmir', 'start');
  vesmir.otevri({ od: odkud, polomer });
}
// Rovnou na stupeň vesmíru (Objevuj, hledání): „Hvězdy a galaxie“, „Mléčná dráha“.
async function doVesmiruNa(stupen) {
  if (!(await nactiVesmir().catch(() => null))) return;
  if (!vesmir.otevreno) await doVesmiru('zeme');
  vesmir.naStupen(stupen);
}
// Hvězda nebo galaxie z hledání: na mapě vesmíru (kde je a jak daleko), souhvězdí rovnou v dalekohledu.
async function ukazNaObloze(cil, souhvezdi = false) {
  await nactiVesmir().catch(() => null);
  if (vesmir && !souhvezdi) {
    if (!vesmir.otevreno) opustRezimy();
    nocniObloha?.zavri();
    if (vesmir.ukazObjekt(cil.n)) return;
  }
  doOblohy(cil);
}
// Dalekohled: opravdové fotky oblohy. Zavře se tam, odkud se otevřel (do vesmíru, nebo na glóbus).
async function doOblohy(cil = null) {
  if (!(await nactiVesmir().catch(() => null)) || !nocniObloha) return;
  navratZDalekohledu = vesmir?.otevreno ? 'vesmir' : 'zeme';
  if (!vesmir?.otevreno) opustRezimy();
  vesmir?.zavri();
  nocniObloha.otevri(cil);
}
function zpetZDalekohledu() {
  nocniObloha?.zavri();
  if (navratZDalekohledu === 'vesmir') vesmir?.otevri({ obnov: true });
}
// Návrat na glóbus: Země je stejně velká, jako byla ve vesmíru, a glóbus se pak přiblíží na celou Zemi.
function zpetNaZemi(polomer = null) {
  vesmir?.zavri();
  nocniObloha?.zavri();
  const z = polomer ? Math.log2(polomer / 81.49) : zoomDoVesmiru() + 0.2;
  map.jumpTo({ zoom: Math.max(map.getMinZoom(), z), pitch: 0, bearing: 0 });
  map.easeTo({ zoom: zoomCeleZeme(), duration: 1200 });
}
// Přistání na Slunci, planetě nebo Měsíci: glóbus tělesa začne stejně velký, jako bylo těleso ve vesmíru,
// a přiblíží se na celé těleso (nad hranicí, pod kterou oddálení vede zpátky do vesmíru).
function pristatNaTelese(id, polomer = null) {
  if (id === 'zeme') return zpetNaZemi(polomer);
  vesmir?.zavri();
  nocniObloha?.zavri();
  const z = polomer ? Math.log2(polomer / 81.49) : zoomDoVesmiru() + 0.2;
  map.jumpTo({ zoom: Math.max(map.getMinZoom(), z), pitch: 0, bearing: 0 });
  if (!planety) return;
  if (planety.otevreno) planety.nastav(id, { zoom: zoomCeleZeme() });
  else {
    planety.priOtevreni = { id, zoom: zoomCeleZeme() };
    nastavVrstvu('planety', true);
  }
}
if (map) {
  // Glóbus se nedá oddálit do tečky – místo toho se letí do vesmíru (z dnešní Země nebo z jiné planety).
  const nastavMinZoom = () => map.setMinZoom(Math.max(-1.5, zoomDoVesmiru() - 0.25));
  nastavMinZoom();
  window.addEventListener('resize', nastavMinZoom);
  const lzeDoVesmiru = () => !vesmir?.otevreno && !nocniObloha?.otevreno && !pravek?.otevreno && !dejiny?.otevreno && !predKvizem
    && !kviz.otevreny && !souboj?.aktivni && !skladackaHra?.aktivni && !vypravy?.otevrena && performance.now() - vesmirZavrenCas > 1500;
  // Během prvního načítání vesmíru přijde událostí oddalování víc – otevřít jen jednou.
  let oteviram = false;
  const doVesmiruZGlobu = async () => {
    if (oteviram) return;
    oteviram = true;
    try {
      await doVesmiru('zeme', { polomer: polomerGlobu() });
    } finally {
      oteviram = false;
    }
  };
  // Oddaluje uživatel (kolečko, prsty), ne přelet? Pak pod hranicí rovnou do vesmíru – ještě než glóbus dojde na minimum.
  const kontejner = map.getCanvasContainer();
  let vstupCas = 0;
  for (const udalost of ['wheel', 'touchmove']) kontejner.addEventListener(udalost, () => { vstupCas = performance.now(); }, { passive: true, capture: true });
  let zoomPred = map.getZoom();
  map.on('zoom', () => {
    const z = map.getZoom();
    const oddaluje = z < zoomPred - 1e-6;
    zoomPred = z;
    // Glóbus se oddaluje k hranici vesmíru → vesmír načíst dopředu, ať je přechod plynulý.
    if (oddaluje && !vesmirP && z < zoomCeleZeme() - 0.3) nactiVesmir().catch(() => {});
    if (!oddaluje || performance.now() - vstupCas > 600 || !lzeDoVesmiru() || z > zoomDoVesmiru()) return;
    doVesmiruZGlobu();
  });
  // Tlačítko − na hodně oddáleném glóbu, a kolečko nebo prsty, když už glóbus dál nejde: taky do vesmíru.
  document.querySelector('.maplibregl-ctrl-zoom-out')?.addEventListener('click', () => {
    if (lzeDoVesmiru() && map.getZoom() <= zoomDoVesmiru() + 0.6) doVesmiruZGlobu();
  });
  let kolecko = 0;
  kontejner.addEventListener('wheel', (e) => {
    if (e.deltaY <= 0 || !lzeDoVesmiru() || map.getZoom() > map.getMinZoom() + 0.05) return;
    if (performance.now() - kolecko < 2000) doVesmiruZGlobu();
    kolecko = performance.now();
  }, { passive: true });
  let stisk = null;
  const vzdalenost = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  kontejner.addEventListener('touchmove', (e) => {
    if (e.touches.length !== 2 || !lzeDoVesmiru() || map.getZoom() > map.getMinZoom() + 0.05) { stisk = null; return; }
    const d = vzdalenost(e.touches);
    stisk ??= d;
    if (d / stisk < 0.75) {
      stisk = null;
      doVesmiruZGlobu();
    }
  }, { passive: true });
  kontejner.addEventListener('touchend', () => { stisk = null; }, { passive: true });
  // Nápověda jednou za návštěvu, když je glóbus skoro úplně oddálený.
  let napovedaVesmir = false;
  map.on('zoomend', () => {
    if (napovedaVesmir || !lzeDoVesmiru() || map.getZoom() > zoomCeleZeme() - 0.45) return;
    napovedaVesmir = true;
    zobrazStav('🚀 Oddal ještě víc a poletíš do vesmíru – ke Slunci, planetám a hvězdám.', 4500);
  });
}

// ---------------------------------------------------------------- pravěká Země a dinosauři
let predPravekem = null;
const pravek = map ? new Pravek({
  map,
  data,
  ikony: (fc) => pridejIkonyDino(fc),
  schovej() {
    skladackaHra?.ukonci();
    hledackaHra?.ukonci();
    souboj?.zavri();
    if (kviz.otevreny) kviz.zavri();
    // Výpravu a lekci nezavírat, když režim zapnula ona sama (krok „Cesta časem“, „Na Měsíc“…).
    if (!rezimZAktivity) {
      vypravy?.zavri();
      skola?.zavri();
    }
    ukonciUkolNaMape();
    porovnani?.zrus();
    ukazPorovnani(false);
    zavriInfo();
    ukazStrojCasu(false);
    zastavOtaceni();
    predPravekem = {
      sky: map.getSky(), teren: !!map.getTerrain(),
      vrstvy: Object.fromEntries(map.getStyle().layers.map((l) => [l.id, map.getLayoutProperty(l.id, 'visibility') ?? 'visible'])),
    };
    if (predPravekem.teren) map.setTerrain(null);
    for (const l of map.getStyle().layers) {
      map.setLayoutProperty(l.id, 'visibility', l.id === 'pozadi' || l.id.startsWith('pravek-') ? 'visible' : 'none');
    }
    const input = $('#hledat');
    input.dataset.placeholderPravek = input.placeholder;
    input.placeholder = 'Hledej dinosaura nebo dnešní Zemi…';
    document.body.classList.add('jina-planeta');
  },
  obnov() {
    if (!predPravekem) return;
    for (const l of map.getStyle().layers) {
      if (l.id.startsWith('pravek-')) map.setLayoutProperty(l.id, 'visibility', 'none');
      else if (predPravekem.vrstvy[l.id]) map.setLayoutProperty(l.id, 'visibility', predPravekem.vrstvy[l.id]);
    }
    map.setSky(predPravekem.sky);
    if (predPravekem.teren) map.setTerrain({ source: 'dem', exaggeration: 1.5 });
    predPravekem = null;
    const input = $('#hledat');
    input.disabled = false;
    input.placeholder = input.dataset.placeholderPravek || input.placeholder;
    document.body.classList.remove('jina-planeta');
    zavriInfo();
  },
  onZavri: () => nastavVrstvu('pravek', false, false),
  onEra: (ma) => pas?.objev('pravek', ma),
  // Odkaz ven u textu o kambriu (trilobiti) – jen pro 8+ a s internetem, viz mostVen().
  most: (ma) => mostVen('pravek', ma),
  karta(p, era) {
    const silueta = p.ikona !== '☄️' ? h('img', { class: 'dino-silueta-velka', src: `data/dino/${p.did}.png`, alt: `Silueta: ${p.n}`, style: `border-color:${barvaPotravy(p)}`, onerror: (e) => e.currentTarget.remove() }) : null;
    const autor = h('p', { class: 'poznamka dino-autor' });
    (dinoSiluety ||= data('dino/ikony.json').catch(() => ({}))).then((zdroje) => {
      const z = zdroje[p.did];
      if (z) autor.append('Silueta: ', h('a', { href: z.odkaz, target: '_blank', rel: 'noopener', class: 'odkaz' }, z.autor), ` (${z.licence}, PhyloPic)`);
    });
    otevriInfo(
      hlavicka(p.jine ? 'Pravěká Země' : `Dinosaurus · před ${p.ma} miliony let`, silueta ? p.n : `${p.ikona} ${p.n}`, `${p.n}. ${p.fakt}`, silueta),
      h('dl', { class: 'fakta' },
        p.lat ? fakt('Latinsky', h('i', {}, p.lat)) : null,
        fakt('Kdy', `asi před ${p.ma} miliony let`),
        p.delka ? fakt('Délka', `asi ${cislo1.format(p.delka)} m`) : null,
        p.potrava ? fakt('Potrava', p.potrava) : null,
        p.stat ? faktSiroky('Naleziště dnes', `${p.misto} (${p.stat})`) : null),
      h('p', { class: 'popis-mista' }, vlna(p.fakt)),
      p.wiki ? wikiBlok(p.wiki) : null,
      autor,
      p.dnes ? h('div', { class: 'info-tlacitka' }, h('button', {
        type: 'button', class: 'tlacitko-sekundarni', onclick: () => {
          nastavVrstvu('pravek', false, false);
          map.flyTo({ center: p.dnes, zoom: 5, pitch: 0, offset: posunStredu(), duration: 1800 });
        },
      }, '🌍 Kde je to místo dnes')) : null);
  },
}) : null;
window.globus.pravek = pravek;
function otevriOtazkuDne() {
  const d = $('#den');
  denni.vykresli($('#den-obsah'), {
    onZavri: () => d.close(),
    navic: () => svatkyBlok({
      onSvatek: (x) => { d.close(); zastavOtaceni(); ukazSvatek(x); },
      onKalendar: () => { d.close(); zastavOtaceni(); ukazKalendarSvatku(); },
    }),
  });
  if (!d.open) d.showModal();
}
infoP.then(() => {
  // Klidný start: nic samo nevyskočí – žádný průvodce ani okno Co je nového (novinky jsou v nápovědě).
  // Jen na novém zařízení jedna nabídka prohlídky (jde přeskočit) a vracejícímu se návštěvníkovi krátké oznámení
  // o dnešním svátku, které samo zmizí.
  if (UVITANI && !Z_ODKAZU) setTimeout(ukazUvitani, 1200);
  const text = NAVRAT ? svatekKOznameni() || '' : '';
  if (text) setTimeout(() => oznam(text, text.length > 80 ? 7500 : 5000), 2500);
  setTimeout(() => jidla().catch(() => {}), 3000);
});
// iPad drží aplikaci otevřenou i několik dní: po návratu do ní (další den) se ukáže nová otázka dne a dnešní svátky
// a jednou za hodinu se zkontroluje, jestli na webu není nová verze.
{
  let den = new Date().toDateString();
  let kontrolaVerze = Date.now();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    if (new Date().toDateString() !== den) {
      den = new Date().toDateString();
      const text = svatekKOznameni();
      if (text) oznam(text, 7000);
    }
    if ('serviceWorker' in navigator && Date.now() - kontrolaVerze > 3600e3) {
      kontrolaVerze = Date.now();
      navigator.serviceWorker.getRegistration().then((r) => r?.update()).catch(() => {});
    }
  });
}
// Rodinný výlet (J084): místa „⭐ Chci se tam podívat“ v Česku seřazená do cesty od domova (vždy k nejbližšímu dalšímu),
// kilometry mezi zastávkami (vzdušnou čarou a odhad po silnici), trasa na mapě a odkaz do navigace (jen výletní místa,
// poloha domova z deníku ne).
function poradiVyletu(start, mista) {
  const zbyva = [...mista];
  const cesta = [];
  let ted = start || zbyva[0]?.bod;
  while (zbyva.length) {
    let nej = 0;
    zbyva.forEach((m, i) => { if (vzdalenost(ted, m.bod) < vzdalenost(ted, zbyva[nej].bod)) nej = i; });
    const [m] = zbyva.splice(nej, 1);
    cesta.push(m);
    ted = m.bod;
  }
  return cesta;
}
function planVyletu() {
  if (!denik) return;
  const vCesku = (b) => b?.[0] > 12 && b[0] < 18.9 && b[1] > 48.5 && b[1] < 51.1;
  const domov = denik.mista.find((m) => m.druh === 'domov' && vCesku(m.bod));
  const vybrane = new Set(denik.mista.filter((m) => m.druh === 'chci' && vCesku(m.bod)).map((m) => m.id));
  const obsah = h('div', { class: 'vylet-plan' });
  const vykresli = () => {
    const mista = denik.mista.filter((m) => vybrane.has(m.id));
    const cesta = poradiVyletu(domov?.bod, mista);
    const zastavky = domov ? [domov, ...cesta, domov] : cesta;
    let km = 0;
    const radky = zastavky.map((m, i) => {
      const usek = i ? vzdalenost(zastavky[i - 1].bod, m.bod) : 0;
      km += usek;
      return h('li', {}, h('strong', {}, `${i === 0 && domov ? '🏠' : i === zastavky.length - 1 && domov ? '🏠' : '⭐'} ${m.n}`),
        i ? h('small', {}, ` – ${cislo.format(Math.round(usek))} km vzdušnou čarou`) : null);
    });
    const naMape = () => {
      if (!map || zastavky.length < 2) return;
      stav.cestaCara = true;
      map.getSource('mereni')?.setData({
        type: 'FeatureCollection', features: [
          { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: zastavky.map((m) => m.bod) } },
          ...zastavky.map((m) => ({ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: m.bod } })),
        ],
      });
      const xs = zastavky.map((m) => m.bod[0]);
      const ys = zastavky.map((m) => m.bod[1]);
      priletNaRamecek([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], 9);
    };
    // Navigace (Google Maps) jen přes výletní místa – poloha domova z deníku se nikam neposílá; začátek je tam,
    // kde zrovna jste (poloha zařízení v navigaci).
    const souradnice = (m) => `${m.bod[1].toFixed(5)},${m.bod[0].toFixed(5)}`;
    const navigace = cesta.length ? `https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=${souradnice(cesta[cesta.length - 1])}`
      + (cesta.length > 1 ? `&waypoints=${cesta.slice(0, -1).map(souradnice).join('%7C')}` : '') : null;
    obsah.replaceChildren(
      h('p', { class: 'poznamka' }, domov ? 'Cesta začíná a končí doma a vede vždy k nejbližšímu dalšímu místu.' : 'Tip: zapiš si v deníku 🏠 Domov – cesta pak začne i skončí doma.'),
      h('div', { class: 'stitky vylet-vyber' }, ...denik.mista.filter((m) => m.druh === 'chci' && vCesku(m.bod)).map((m) => h('label', { class: 'stitek' },
        h('input', { type: 'checkbox', checked: vybrane.has(m.id), onchange: (e) => { if (e.target.checked) vybrane.add(m.id); else vybrane.delete(m.id); vykresli(); } }), ` ${m.n}`))),
      zastavky.length >= 2 ? h('ol', { class: 'vylet-zastavky' }, ...radky) : h('p', {}, 'Vyber aspoň jedno místo.'),
      zastavky.length >= 2 ? h('p', { class: 'vylet-celkem' }, `Celkem asi ${cislo.format(Math.round(km))} km vzdušnou čarou – po silnici zhruba ${cislo.format(Math.round(km * 1.25))} km.`) : '',
      h('div', { class: 'info-tlacitka' },
        zastavky.length >= 2 ? h('button', { type: 'button', class: 'tlacitko-sekundarni vylet-mapa', onclick: naMape }, '🗺️ Ukázat na mapě') : null,
        navigace ? h('a', { class: 'tlacitko-sekundarni vylet-navigace', href: navigace, target: '_blank', rel: 'noopener' }, '🚗 Otevřít v navigaci') : null));
    if (window.globus) window.globus.planVyletu = { zastavky: zastavky.map((m) => m.n), km: Math.round(km) };
  };
  vykresli();
  otevriInfo(hlavicka('Rodinný výlet', '🧭 Plán výletu', 'Plán výletu'), obsah);
}
window.globus.planVyletu = null;
window.globus.otevriPlanVyletu = planVyletu;

// Stejné zápisy a možnosti přímo v Můj deník i uvnitř cestovatelského pasu.
function seznamDeniku(dialogPasu) {
  return denik.seznam({
    sNadpisem: !!dialogPasu,
    onMisto: (m) => {
      dialogPasu?.close();
      zastavOtaceni();
      ukazZapisDeniku(m.id);
      map?.flyTo({ center: m.bod, zoom: Math.max(map.getZoom(), 6), offset: posunStredu(), duration: 1600 });
    },
    onPridat: () => {
      if (!map) return;
      dialogPasu?.close();
      zacniUkolNaMape('denik', '📍 Klepni na mapu tam, kde chceš zapsat místo.', 'Zrušit přidání');
    },
    onVylet: () => { dialogPasu?.close(); planVyletu(); },
  });
}

// Řádek s odměnou v pasu (rodice2.js): modul se načte při prvním otevření pasu, pak se pas překreslí.
let odmenaModul = null;
function otevriPas() {
  const d = $('#pas');
  pas.vykresli($('#pas-obsah'), {
    odmena: () => odmenaModul?.radekOdmeny(pas.pocetOdznaku()) || null,
    onStat: (id) => { d.close(); ukazStat(id, { prelet: true }); },
    onZavri: () => d.close(),
    denik: seznamDeniku(d),
    onPrenos: () => prenosPasu($('#pas-obsah')),
    onNaGlobu: () => {
      d.close();
      zastavOtaceni();
      nastavVrstvu('objevene', true);
      map?.flyTo({ center: [15, 30], zoom: zoomCeleZeme(), pitch: 0, duration: 1600 });
      zobrazStav('🟩 Zeleně jsou státy, které máš v pasu. Vypnout jde ve Vrstvách mapy.', 7000);
    },
    onObrazek: () => { d.close(); AKCE.obrazekObjevenych(); },
    onRodice: () => ukazRodice(),
  });
  if (!odmenaModul) {
    import('./rodice2.js?v=fd36928f').then((x) => {
      odmenaModul = x;
      // Jen doplnit řádek, nepřekreslovat – dítě mezitím mohlo otevřít diplom a překreslení by ho vrátilo zpět do pasu.
      // Při dalším vykreslení pasu už je řádek jeho součástí (odmena v možnostech).
      const akce = d.open ? $('#pas-obsah .pas-akce') : null;
      const radek = akce && !$('#pas-obsah .odmena-radek') ? x.radekOdmeny(pas.pocetOdznaku()) : null;
      if (radek) akce.after(radek);
    }).catch(() => {});
  }
  if (!d.open) d.showModal();
}

// ---------------------------------------------------------------- deník cestovatele
const denik = new Denik({ map });
// Pro rodiče: přehled a vlastní kvízy (otevírá se z pasu).
// „Pro rodiče“ (otevírá se z pasu) se načte až při prvním použití.
let rodiceP = null;
let rodiceOdemceno = false;
function ukazRodice({ denPlanu } = {}) {
  rodiceP ||= import('./rodice.js?v=fd36928f').then(({ Rodice }) => new Rodice({
    info: () => stav.info, data, pas, denik,
    get denni() { return denni; },
    get skola() { return skola; },
    hraj: (d) => { $('#pas').close(); kviz.prijmiVyzvu(doOdkazu(d)); },
    zpet: () => otevriPas(),
  })).catch((e) => {
    rodiceP = null;
    console.warn('rodiče', e);
    return null;
  });
  const zobraz = () => Promise.all([rodiceP, import('./rodice-nastroje.js?v=fd36928f'), import('./rodice2.js?v=fd36928f'), import('./rodice3.js?v=fd36928f'), import('./zabava3.js?v=fd36928f')]).then(([r, n, r2, r3, z3]) => r?.vykresli($('#pas-obsah'), () => [
    n.sekceTyden(stav.info),
    r2.sekceCile(),
    (() => {
      let cile = {};
      try { cile = JSON.parse(localStorage.getItem('globus-cile') || '{}'); } catch { /* nic */ }
      const pokrok = r2.pokrokTydne();
      const nastavene = Object.entries(cile).filter(([, v]) => v > 0);
      if (!nastavene.length || !nastavene.every(([k, v]) => (pokrok[k] || 0) >= v)) return null;
      return h('section', { class: 'rodice-sekce' }, h('h3', {}, '🏅 Týdenní cíl je splněný!'),
        h('button', { type: 'button', class: 'tlacitko-start', onclick: () => import('./rodice-zaklad.js?v=fd36928f').then((z) => { const p = z.aktivniProfil(); window.globus.posledniDiplom = r3.tiskniDiplomCile({ jmeno: p.jmeno, ikona: p.ikona, cile, pokrok }); }) }, '🖨️ Vytisknout diplom'));
    })(),
    r3.sekcePlan({ temata: KVIZ_TEMATA }),
    r3.sekceVzkaz(),
    r3.sekceStatistiky({ temata: KVIZ_TEMATA }),
    r3.sekceKalendar(),
    r3.sekceVysledkyZaku({ prectiVysledek: n.prectiVysledek }),
    r3.sekceSluzby(),
    r2.sekceOdmena(pas.pocetOdznaku()),
    r2.sekceDoporuceni({
      temata: KVIZ_TEMATA,
      hraj: (t) => { $('#pas').close(); kviz.nastaveni.vyber = 'chyby'; kvizTema(t)(); },
      nazvy: Object.fromEntries(OBJEVUJ.flatMap((s) => s.polozky.map(([, nazev, , klic]) => [klic, nazev]))),
      info: stav.info,
      rychly: (k) => { $('#pas').close(); rychlyKviz(k); },
    }),
    r2.sekceVlastniOtazky({
      hraj: (otazky) => { if (!otazky.length) return; $('#pas').close(); r2.hrajOtazky(otazky); },
      // Hotové sady otázek do souboru (K220, K230) – z rychlých kvízů glóbu.
      sadaKvizu: (k) => dataRychlehoKvizu(k).then(([m, d]) => m.RYCHLE_KVIZY[k]?.[1](d) || []),
    }),
    r2.sekceNahlasene(),
    r2.sekceSdileni({
      info: () => stav.info,
      souhrn: () => { const s = pas.souhrn(); return { staty: s.staty, odznaky: pas.pocetOdznaku(), lekce: s.lekce, serie: s.serie }; },
    }),
    n.sekceProfily({ onPrepnuto: () => location.reload() }),
    n.sekceZamek({ onZmena: () => {} }),
    n.sekcePrestavka(),
    n.sekcePripominka(),
    n.sekceSkryt({ onZmena: () => {} }),
    n.sekceProjektor(),
    r2.sekceHodiny(),
    r2.sekceStart(),
    r2.sekceZaloha(),
    z3.sekceNarozeniny(),
    h('section', { class: 'rodice-sekce' }, h('h3', {}, '🔒 Soukromí a chyby'),
      h('div', { class: 'kviz-tlacitka' },
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => n.otevriSoukromi() }, '🔒 Co glóbus ukládá'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => n.otevriNahlaseniChyby() }, '🐞 Nahlásit chybu'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => r3.otevriNavod() }, '👪 Návod pro rodiče'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => r3.otevriZdroje() }, '📚 Zdroje a licence'))),
  ])).then(() => {
    if (denPlanu != null) document.querySelector(`#pas[open] .plan-tydne select[data-den="${denPlanu}"]`)?.focus();
  });
  if (zamcenaNastaveni() && !rodiceOdemceno) {
    import('./rodice-nastroje.js?v=fd36928f').then((n) => n.zeptejSeNaPin()).then((ok) => { if (ok) { rodiceOdemceno = true; zobraz(); } else $('#pas').close(); });
  } else zobraz();
}
window.globus.denik = denik;
map?.once('load', () => denik.nakresli()); // data deníku do mapy, jakmile je styl načtený
function nabidniVyberDomova() {
  otevriInfo(hlavicka('Můj deník', 'Kde máš domov?', 'Kde máš domov?'),
    h('p', {}, 'Najdi svoje město nebo obec. Na kartě místa vyber „🏠 Tady bydlím“.'),
    h('button', { type: 'button', class: 'tlacitko-start', onclick: () => {
      zavriInfo();
      $('#hledat').focus();
    } }, 'Najít město nebo obec'));
}
function ukazZapisDeniku(id) {
  const m = denik.najdi(id);
  if (!m) return;
  otevriInfo(
    hlavicka('Můj deník', m.n, m.n),
    h('dl', { class: 'fakta' },
      fakt('Moje místo', POPIS_DRUHU[m.druh] || POPIS_DRUHU.chci),
      fakt('Zapsáno', new Date(m.datum).toLocaleDateString('cs-CZ')),
      m.pozn ? faktSiroky('Poznámka', m.pozn) : null),
    m.druh === 'planeta' ? denik.zapisPlanety(m, () => historieKaret.length ? kartaZpet() : zavriInfo()) : denik.tlacitka(m.n, m.bod));
}
function pridejDoDenikuZMapy(e) {
  ukonciUkolNaMape();
  const b = 8;
  const f = map.queryRenderedFeatures([[e.point.x - b, e.point.y - b], [e.point.x + b, e.point.y + b]], { layers: viditelne() })
    .find((x) => x.properties.name && x.layer.type === 'symbol');
  const stat = map.queryRenderedFeatures(e.point, { layers: ['stat-vyber-plocha'] })[0];
  const nazevStatu = stat && stav.info[stat.id ?? stat.properties.id]?.name;
  const nazev = f?.properties.name || (nazevStatu ? `Místo – ${nazevStatu}` : 'Moje místo');
  otevriInfo(hlavicka('Nové místo v deníku', nazev, nazev),
    h('p', { class: 'poznamka' }, 'Vyber, jestli jsi tu byl/a, nebo se sem chceš podívat. Můžeš připsat i poznámku.'),
    denik.tlacitka(nazev, [e.lngLat.lng, e.lngLat.lat]));
}

// Přenos pasu a deníku na jiné zařízení: data jsou přímo v odkazu (zkomprimovaná), žádný server.
async function prenosPasu(el) {
  // Fotky zůstávají v místní IndexedDB, na druhém zařízení by značka 📷 ukazovala na chybějící snímek.
  const mista = denik.mista.map(({ foto, ...misto }) => misto);
  const kod = await zabal({ v: 1, pas: pas.d, denik: mista, serie: denni?.nejdelsi || 0 });
  const url = `${location.origin}${location.pathname}?pas=${kod}`;
  const qr = h('div', { class: 'prenos-qr' }, h('p', { class: 'poznamka' }, 'Chystám QR kód…'));
  const pole = h('input', { class: 'kviz-odkaz', value: url, readonly: true, onfocus: (ev) => ev.target.select() });
  const stavEl = h('p', { class: 'poznamka' });
  el.replaceChildren(
    h('div', { class: 'dialog-hlava' },
      h('div', {}, h('h2', {}, '📲 Přenést pas na jiné zařízení'),
        h('p', {}, 'Na druhém zařízení (třeba tabletu) naskenuj QR kód fotoaparátem, nebo si pošli odkaz. Razítka, odznaky i deník se sloučí s tím, co tam už je.')),
      h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))),
    h('div', { class: 'pas-telo prenos' },
      qr, pole,
      h('div', { class: 'kviz-tlacitka' },
        h('button', {
          type: 'button', class: 'tlacitko-start', onclick: async () => {
            try {
              if (navigator.share) await navigator.share({ title: 'Glóbus – můj pas', url });
              else { await navigator.clipboard.writeText(url); stavEl.textContent = 'Odkaz je zkopírovaný.'; }
            } catch (err) { if (err?.name !== 'AbortError') { pole.focus(); stavEl.textContent = 'Zkopíruj si odkaz z políčka.'; } }
          },
        }, navigator.share ? 'Poslat odkaz' : 'Kopírovat odkaz'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: otevriPas }, '← Zpět do pasu')),
      stavEl,
      zalohaBlok()));
  qrKod(url).then((svg) => { qr.innerHTML = svg; }).catch(() => { qr.replaceChildren(h('p', { class: 'poznamka' }, 'QR kód se nepodařilo vytvořit – použij odkaz.')); });
}

// Záloha do souboru: všechno, co si glóbus pamatuje (pas, deník, kvízy, hry, lekce…), jako soubor JSON.
// Hodí se před smazáním dat prohlížeče nebo při přechodu na nový tablet.
function zalohaBlok() {
  const stavZalohy = h('p', { class: 'poznamka' });
  const ulozit = () => {
    const data = {};
    try {
      for (const k of Object.keys(localStorage)) if (k.startsWith('globus-') && k !== 'globus-novinky' && k !== 'globus-uvitani') data[k] = localStorage.getItem(k);
    } catch { /* soukromé okno */ }
    const dnes = new Date().toISOString().slice(0, 10);
    const soubor = new Blob([JSON.stringify({ globus: 1, kdy: new Date().toISOString(), data }, null, 1)], { type: 'application/json' });
    const a = h('a', { href: URL.createObjectURL(soubor), download: `globus-zaloha-${dnes}.json` });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    stavZalohy.textContent = '💾 Záloha je uložená (najdeš ji ve Stažených souborech).';
  };
  const nahrat = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    let z;
    try { z = JSON.parse(await f.text()); } catch { z = null; }
    if (!z?.globus || !z.data || typeof z.data !== 'object') {
      stavZalohy.textContent = 'Tohle není záloha Glóbusu.';
      return;
    }
    const razitek = Object.keys(JSON.parse(z.data['globus-pas'] || '{}').staty || {}).length;
    if (!window.confirm(`Nahradit všechno na tomhle zařízení zálohou z ${new Date(z.kdy).toLocaleDateString('cs-CZ')} (${razitek} ${tvar(razitek, 'razítko', 'razítka', 'razítek')})? Současný pas půjde ještě vrátit.`)) return;
    try {
      localStorage.setItem('globus-pas-zaloha', JSON.stringify({ kdy: new Date().toISOString(), pas: pas.d }));
      for (const [k, v] of Object.entries(z.data)) if (k.startsWith('globus-') && typeof v === 'string') localStorage.setItem(k, v);
    } catch {
      stavZalohy.textContent = 'Zálohu se nepodařilo uložit do prohlížeče.';
      return;
    }
    stavZalohy.textContent = '✓ Hotovo – glóbus se načte znovu.';
    setTimeout(() => location.reload(), 900);
  };
  const vyber = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: nahrat });
  return h('section', { class: 'zaloha' },
    h('h3', {}, '💾 Záloha do souboru'),
    h('p', { class: 'poznamka' }, 'Pas, deník, rekordy z kvízů, hry i lekce v jednom souboru – pro jistotu, nebo na nové zařízení.'),
    h('div', { class: 'kviz-tlacitka' },
      h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: ulozit }, '💾 Uložit zálohu'),
      h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => vyber.click() }, '📂 Obnovit ze zálohy'),
      vyber),
    stavZalohy);
}

const tvar = (n, jeden, dva, pet) => (n === 1 ? jeden : n >= 2 && n <= 4 ? dva : pet);
// Odkaz ?pas=… z jiného zařízení: zeptat se a sloučit.
async function prijmiPas(kod) {
  let d;
  try { d = await rozbal(kod); } catch { oznam('Odkaz s pasem se nepodařilo přečíst.'); return; }
  const razitek = Object.keys(d.pas?.staty || {}).length;
  const odznaku = Object.keys(d.pas?.odznaky || {}).length;
  const mist = (d.denik || []).length;
  const dlg = $('#pas');
  $('#pas-obsah').replaceChildren(
    h('div', { class: 'dialog-hlava' }, h('div', {}, h('h2', {}, '📲 Pas z jiného zařízení'),
      h('p', {}, `V odkazu ${tvar(razitek, 'je', 'jsou', 'je')} ${razitek} ${tvar(razitek, 'razítko', 'razítka', 'razítek')}, ${odznaku} ${tvar(odznaku, 'odznak', 'odznaky', 'odznaků')} `
        + `a ${mist} ${tvar(mist, 'místo', 'místa', 'míst')} v deníku. Mám je přidat do pasu na tomhle zařízení?`))),
    h('div', { class: 'pas-telo' }, h('div', { class: 'kviz-tlacitka' },
      h('button', {
        type: 'button', class: 'tlacitko-start', onclick: () => {
          pas.slouc(d.pas);
          for (const m of d.denik || []) if (!denik.najdi(m.id)) denik.mista.push(m);
          denik.uloz();
          oznam('📲 Pas je nahraný – razítka i deník jsou sloučené.');
          otevriPas();
        },
      }, 'Ano, sloučit'),
      h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => dlg.close() }, 'Ne, díky'))));
  if (!dlg.open) dlg.showModal();
}

// ---------------------------------------------------------------- výpravy s průvodcem
let kameraVypravy = null;
let kameraSkoly = null;
// Výprava nebo lekce může na chvíli přepnout glóbus do minulosti nebo na jinou planetu – a sama zůstane otevřená.
let rezimZAktivity = null; // 'dejiny' | 'planety'
function rezimProKrok(k) {
  if (!map) return;
  const chci = k?.dejiny && dejiny ? 'dejiny' : k?.planeta && planety ? 'planety' : k?.pravek != null && pravek ? 'pravek' : null;
  if (rezimZAktivity && rezimZAktivity !== chci) {
    const r = rezimZAktivity;
    rezimZAktivity = null;
    if (r === 'dejiny' ? dejiny?.otevreno : r === 'planety' ? planety?.otevreno : pravek?.otevreno) nastavVrstvu(r, false, false);
  }
  if (chci === 'dejiny') {
    rezimZAktivity = 'dejiny';
    if (!dejiny.otevreno) nastavVrstvu('dejiny', true, false);
    dejiny.ukaz(k.dejiny);
  } else if (chci === 'planety') {
    rezimZAktivity = 'planety';
    if (!planety.otevreno) nastavVrstvu('planety', true, false);
    planety.nastav(k.planeta);
  } else if (chci === 'pravek') {
    // Lekce o dinosaurech (F023): pevniny a dinosauři v daném období (miliony let zpátky).
    rezimZAktivity = 'pravek';
    if (!pravek.otevreno) nastavVrstvu('pravek', true, false);
    pravek.ukaz(k.pravek);
  }
  document.body.classList.toggle('rezim-z-aktivity', !!rezimZAktivity);
}
const vypravy = map ? new Vypravy({
  map, posun: posunStredu, souhrn: wikiSouhrn, cesko: nactiCesko, zoomProSirku, skryta: skrytaVyprava,
  onOtevri() { souboj?.zavri(); if (!kameraVypravy) kameraVypravy = kameraTed(); },
  onZavreno() { rezimProKrok(null); vratKameru(kameraVypravy); kameraVypravy = null; },
  rezim: (k) => rezimProKrok(k),
  zapniVrstvy(ids) {
    const zapnute = ids.filter((id) => !stav.vrstvy[id]);
    for (const id of zapnute) nastavVrstvu(id, true, false);
    return () => { for (const id of zapnute) nastavVrstvu(id, false, false); };
  },
  dokoncene: () => pas.hotoveVypravy(),
  onKonec: (id, o) => { pas.vyprava(id); if (o?.rodinna) pas.objev('rodinna', id); },
  // Zastávka v novém státě = razítko do pasu (F042); vrací stát zastávky.
  // Postavička cestovatele (je-li zapnutá) letí se zastávkou (E052).
  navstivBod: (bod) => { avatar?.presunNa(bod); return statNaMiste(bod).then((id) => { pas.stat(id); return id; }).catch(() => null); },
  vedelJsi: (id) => import('./jmena-statu.js?v=fd36928f').then((m) => m.VEDEL_JSI[id] || null).catch(() => null),
  // Kvíz z výpravy (F038): státy zastávek a spuštění sady otázek v okně rychlých kvízů.
  statyBodu: (body) => Promise.all(body.map((b) => statNaMiste(b).catch(() => null))).then((ids) => ids.map((id) => (id && stav.info[id]?.stat ? { id, name: stav.info[id].name } : null))),
  kviz: (nazev, otazky) => import('./kvizy3.js?v=fd36928f').then((m) => m.hrajSadu(nazev, otazky, {})),
  coDal: (id) => coDal('vyprava', id),
}) : null;
window.globus.vypravy = vypravy;

// ---------------------------------------------------------------- škola (lekce podle učiva)
skola = map ? new Skola({
  onHotovoLekce: () => zapisAktivitu('lekce'),
  skryta: (id) => lekceSDejinami(id) && skrytaAkce('dejiny'),
  map, posun: posunStredu, zoomProSirku,
  onZavreno() { rezimProKrok(null); vratKameru(kameraSkoly); kameraSkoly = null; },
  rezim: (z) => rezimProKrok(z),
  zapniVrstvy(ids) {
    const zapnute = ids.filter((id) => !stav.vrstvy[id]);
    for (const id of zapnute) nastavVrstvu(id, true, false);
    return () => { for (const id of zapnute) nastavVrstvu(id, false, false); };
  },
  // Podklad mapy pro zastávku lekce (F094) – neukládá se, po zastávce se vrátí ten, který měl uživatel.
  podklad(id) {
    const puvodni = stav.podklad;
    if (!PODKLADY[id] || puvodni === id) return null;
    nastavPodklad(id, false);
    return () => nastavPodklad(puvodni, false);
  },
  onOtevri() {
    skladackaHra?.ukonci();
    hledackaHra?.ukonci();
    souboj?.zavri();
    if (stav.vrstvy.noc) nastavVrstvu('noc', false, false);
    if (kviz.otevreny) kviz.zavri();
    vypravy?.zavri();
    if (pravek?.otevreno) nastavVrstvu('pravek', false, false);
    if (planety?.otevreno) nastavVrstvu('planety', false, false);
    if (dejiny?.otevreno) nastavVrstvu('dejiny', false, false);
    ukonciUkolNaMape();
    zastavOtaceni();
    zavriInfo();
    if (!kameraSkoly) kameraSkoly = kameraTed();
  },
  onZavri: () => skola.zavri(),
  // Obrys státu ve skutečné velikosti jinde na glóbu (lekce o velikostech, F096) – jde chytit a táhnout.
  async porovnej(id, kam) {
    const s = stav.info[id];
    if (!porovnani || !s) return;
    const f = (await data('staty.json')).features.find((x) => x.properties.id === id);
    if (!f) return;
    porovnani.ukaz(f, s.name);
    if (kam) porovnani.posun(kam);
  },
  zrusPorovnani: () => { porovnani?.zrus(); ukazPorovnani(false); },
  mereni: (zap) => prepniMereni(zap),
  grafPodnebi: async (mesto, stat) => { const m = podnebiMesta(await nactiPodnebi(data), stat, mesto); return m ? diagramPodnebi(m) : null; },
  onHotovo: () => pas.zkontroluj(),
  coDal: (id) => coDal('lekce', id),
}) : null;
window.globus.skola = skola;
// Výběr výprav (z dlaždice nebo odkazu); otevřený zůstane otevřený.
function otevriVypravy() {
  if (!vypravy || vypravy.otevrena) return;
  skladackaHra?.ukonci();
  hledackaHra?.ukonci();
  if (kviz.otevreny) kviz.zavri();
  skola?.zavri();
  if (planety?.otevreno) nastavVrstvu('planety', false, false);
  if (dejiny?.otevreno) nastavVrstvu('dejiny', false, false);
  if (pravek?.otevreno) nastavVrstvu('pravek', false, false);
  ukonciUkolNaMape();
  zastavOtaceni();
  zavriInfo();
  vypravy.otevri();
}

// ---------------------------------------------------------------- měření a porovnání velikosti
const pravitko = map ? new Pravitko(map, {
  onStav: (text) => {
    if (!info.hidden && info.querySelector('.mereni-vzdalenosti')) zavriInfo({ zachovatMereni: true });
    zadaniUkolu(text);
  },
  onVysledek: ({ km, doba }) => {
    zobrazStav('');
    const kolik = `${cislo.format(Math.round(km))} km`;
    otevriInfo(
      hlavicka('Měření vzdálenosti', kolik, `Vzdálenost ${Math.round(km)} ${tvar(Math.round(km), 'kilometr', 'kilometry', 'kilometrů')}`),
      h('dl', { class: 'fakta mereni-vzdalenosti' },
        doba.silnice ? fakt('🛣️ Po silnici', `asi ${cislo.format(doba.silnice)} km`) : null,
        fakt('✈️ Letadlem', `asi ${doba.letadlo}`),
        fakt('🚗 Autem', doba.auto ? `asi ${doba.auto}` : 'moc daleko'),
        faktSiroky('🚶 Pěšky', `asi ${doba.pesky}`),
        doba.kolo ? faktSiroky('🚲 Na kole', `asi ${doba.kolo}`) : null),
      h('p', { class: 'poznamka' }, 'Vzdálenost je vzdušnou čarou po povrchu Země. Silnice se kroutí kolem hor, řek a měst, takže po silnici je to asi o pětinu dál – kilometry i čas autem a pěšky jsou jen odhad. Klikni znovu a změříš další vzdálenost.'),
      pravitko.body?.length >= 2 ? profilBlok(pravitko.body[pravitko.body.length - 2], pravitko.body[pravitko.body.length - 1], km) : null,
      h('div', { class: 'info-tlacitka' },
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => prepniMereni(true, 'plocha') }, '📐 Změřit plochu'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => { prepniMereni(false); zavriInfo(); } }, 'Ukončit měření')));
  },
  // Měření plochy (I052): plocha, obvod, porovnání se známým a podobně velký stát.
  onPlocha: (r) => {
    if (!r) {
      if (!info.hidden && info.querySelector('.mereni-plochy')) zavriInfo({ zachovatMereni: true });
      return;
    }
    zobrazStav('');
    const text = textPlochy(r.km2);
    const podobny = statPodobneVelky(r.km2);
    otevriInfo(
      hlavicka('Měření plochy', text, `Plocha ${text}`),
      h('dl', { class: 'fakta mereni-plochy' },
        fakt('📐 Plocha', text),
        fakt('🔁 Obvod', `${cislo.format(Math.round(r.obvod))} km`),
        podobny ? faktSiroky('🌍 Podobně velký stát', `${podobny.name} (${textPlochy(podobny.rozloha)})`) : null),
      h('p', {}, srovnaniPlochy(r.km2)),
      h('p', { class: 'poznamka' }, `Rohů: ${r.rohu}. Klikni na další místo a tvar se zvětší. Plocha se počítá po zakřiveném povrchu Země.`),
      h('div', { class: 'info-tlacitka' },
        h('button', { type: 'button', class: 'tlacitko-sekundarni mereni-zpet', onclick: () => pravitko.zpet() }, '↶ Zpět o roh'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => { prepniMereni(false); zavriInfo(); } }, 'Ukončit měření')));
  },
}) : null;
// Stát s nejpodobnější rozlohou (nejvýš jedenapůlkrát větší nebo menší).
function statPodobneVelky(km2) {
  let nej = null;
  for (const s of Object.values(stav.info)) {
    if (!(s?.rozloha > 0) || !s.name) continue;
    const d = Math.abs(Math.log(s.rozloha / km2));
    if (d < Math.log(1.5) && (!nej || d < nej.d)) nej = { d, name: s.name, rozloha: s.rozloha };
  }
  return nej;
}
const porovnani = map ? new Porovnani(map) : null;

// Výškový profil pod čarou pravítka (výšky z dlaždic terénu, moře modře).
// Výškový profil napříč pohořím (G032): řez vede přes pohoří kolmo na jeho hlavní osu (osa z rozptylu bodů obrysu)
// a kousek za jeho okraje – je vidět, jak hory stoupají z nížiny a zase klesají. Výšky se stáhnou až po klepnutí.
function bodVPolygonech(polygony, [x, y]) {
  return polygony.some((p) => {
    let uvnitr = false;
    for (const ring of p) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
        const [xi, yi] = ring[i];
        const [xj, yj] = ring[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) uvnitr = !uvnitr;
      }
    }
    return uvnitr;
  });
}
function rezPohorim(g, bod) {
  const polygony = g?.type === 'Polygon' ? [g.coordinates] : g?.type === 'MultiPolygon' ? g.coordinates : [];
  // Pohoří v Česku jsou v datech jen čarou hřebene – osa je pak hřeben sám.
  const cary = g?.type === 'LineString' ? [g.coordinates] : g?.type === 'MultiLineString' ? g.coordinates : [];
  const body = polygony.length ? polygony.flatMap((p) => p[0]) : cary.flat();
  if (body.length < 2) return null;
  const kos = Math.cos((bod[1] * Math.PI) / 180);
  let mx = 0;
  let my = 0;
  for (const [x, y] of body) { mx += x * kos; my += y; }
  mx /= body.length;
  my /= body.length;
  let cxx = 0;
  let cyy = 0;
  let cxy = 0;
  for (const [x, y] of body) {
    const dx = x * kos - mx;
    const dy = y - my;
    cxx += dx * dx;
    cyy += dy * dy;
    cxy += dx * dy;
  }
  const uhel = 0.5 * Math.atan2(2 * cxy, cxx - cyy) + Math.PI / 2; // kolmo na hlavní osu
  const ux = Math.cos(uhel);
  const uy = Math.sin(uhel);
  const bodNa = (t) => [bod[0] + (t * ux) / kos, bod[1] + t * uy];
  if (!polygony.length) {
    // Hřeben: řez kolmo přes bod, na každou stranu třetina délky hřebene (12 až 60 km).
    let delka = 0;
    for (const c of cary) for (let i = 1; i < c.length; i += 1) delka += vzdalenost(c[i - 1], c[i]);
    const pul = Math.min(60, Math.max(12, delka * 0.35)) / 111.2;
    return [bodNa(-pul), bodNa(pul)];
  }
  let rozsah = 0;
  for (const [x, y] of body) rozsah = Math.max(rozsah, Math.hypot((x - bod[0]) * kos, y - bod[1]));
  const kroky = 240;
  const uvnitr = Array.from({ length: 2 * kroky + 1 }, (_, i) => bodVPolygonech(polygony, bodNa(((i - kroky) / kroky) * rozsah)));
  // Úsek uvnitř pohoří, na kterém leží bod (popisek je uvnitř); kdyby nebyl, ten nejdelší.
  let od = kroky;
  let po = kroky;
  if (uvnitr[kroky]) {
    while (od > 0 && uvnitr[od - 1]) od -= 1;
    while (po < 2 * kroky && uvnitr[po + 1]) po += 1;
  } else {
    let nej = null;
    for (let i = 0; i <= 2 * kroky; i += 1) {
      if (!uvnitr[i]) continue;
      let j = i;
      while (j < 2 * kroky && uvnitr[j + 1]) j += 1;
      if (!nej || j - i > nej[1] - nej[0]) nej = [i, j];
      i = j;
    }
    if (!nej) return null;
    [od, po] = nej;
  }
  const t1 = ((od - kroky) / kroky) * rozsah;
  const t2 = ((po - kroky) / kroky) * rozsah;
  const navic = Math.max(0.05, (t2 - t1) * 0.3); // kousek nížiny na obou stranách
  return [bodNa(t1 - navic), bodNa(t2 + navic)];
}
function profilPohoriBlok(p, bod) {
  const obal = h('div', { class: 'profil-pohori' });
  const tl = h('button', {
    type: 'button', class: 'tlacitko-sekundarni karta-profil-pohori', onclick: () => {
      tl.disabled = true;
      (p.ceske || p.cesko ? nactiCesko().then((cz) => cz.pohori) : data('pohori.json')).then((d) => {
        const f = (p.pid != null && d.features.find((x) => x.properties.pid === p.pid)) || d.features.find((x) => x.properties.name === p.name);
        const cara = f && rezPohorim(f.geometry, bod);
        if (!cara) {
          obal.replaceChildren(h('p', { class: 'poznamka' }, 'Profil tohohle pohoří spočítat neumím.'));
          return;
        }
        const km = vzdalenost(cara[0], cara[1]);
        obal.dataset.km = String(Math.round(km));
        // Čára řezu na mapě (zmizí se zavřením karty).
        stav.cestaCara = true;
        map?.getSource('mereni')?.setData({
          type: 'FeatureCollection', features: [
            { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: oblouk(cara[0], cara[1]) } },
            ...cara.map((b) => ({ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: b } })),
          ],
        });
        obal.replaceChildren(h('p', { class: 'poznamka' }, `Řez napříč pohořím – ${cislo.format(Math.round(km))} km z nížiny přes hory zase do nížiny (čára na mapě).`),
          profilBlok(cara[0], cara[1], km));
      }).catch(() => obal.remove());
    },
  }, '⛰️ Výškový profil napříč');
  obal.append(tl);
  return obal;
}

// trasa: body cesty (cyklostezka, K160) místo přímé čáry z a do b – profil pak řekne i nejnižší místo.
function profilBlok(a, b, km, trasa = null) {
  const el = h('section', { class: 'podnebi profil' }, h('h3', {}, '⛰️ Výškový profil'), h('p', { class: 'poznamka' }, 'Počítám výšky…'));
  const N = 80;
  const krok = Math.max(1e-4, km / 111.2 / N);
  const body = trasa || oblouk(a, b, krok);
  const z = km < 25 ? 12 : km < 100 ? 10 : km < 500 ? 8 : km < 2500 ? 6 : 4;
  // Začátek a konec přesněji (podrobnější dlaždice), cesta mezi nimi hrubším krokem.
  Promise.all([...body.map((p) => vyska(p, z).catch(() => null)), vyska(a, 12).catch(() => null), vyska(b, 12).catch(() => null)]).then((vse) => {
    const vysky = vse.slice(0, -2);
    const [va, vb] = vse.slice(-2);
    if (va != null) vysky[0] = va;
    if (vb != null) vysky[vysky.length - 1] = vb;
    const ok = vysky.filter((v) => v != null);
    if (ok.length < 2) { el.remove(); return; }
    const max = Math.max(...ok);
    const min = Math.min(0, ...ok);
    const W = 320;
    const H = 120;
    const x = (i) => (i / (vysky.length - 1)) * W;
    const y = (v) => H - 12 - ((Math.max(v ?? 0, min) - min) / Math.max(1, max - min)) * (H - 26);
    const cara = vysky.map((v, i) => `${x(i).toFixed(1)},${y(v ?? 0).toFixed(1)}`).join(' ');
    let stoupani = 0;
    for (let i = 1; i < ok.length; i++) if (ok[i] - ok[i - 1] > 3) stoupani += ok[i] - ok[i - 1];
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('class', 'diagram-profil');
    svg.innerHTML = `<polygon points="0,${H} ${cara} ${W},${H}" class="zeme"/>${min < 0 ? `<rect x="0" y="${y(0)}" width="${W}" height="${H - y(0)}" class="more"/>` : ''}`
      + `<polyline points="${cara}" class="obrys"/><text x="2" y="12" class="popis">${cislo.format(Math.round(max))} m</text>`;
    const m = (v) => (v == null ? '?' : v < 0 ? 'moře' : `${cislo.format(Math.round(v))} m`);
    if (trasa) {
      el.dataset.max = String(Math.round(max));
      el.dataset.min = String(Math.round(Math.min(...ok)));
    }
    el.replaceChildren(h('h3', {}, '⛰️ Výškový profil'), svg,
      h('p', { class: 'poznamka' }, `Začátek ${m(vysky[0])}, konec ${m(vysky[vysky.length - 1])}, nejvyšší bod asi ${cislo.format(Math.round(max))} m`
        + `${trasa ? `, nejnižší asi ${cislo.format(Math.round(Math.min(...ok)))} m` : ''}.`
        + (stoupani > 50 && km < 400 ? ` Když půjdeš přes kopce nahoru a dolů, nastoupáš celkem asi ${cislo.format(Math.round(stoupani / 100) * 100)} m.` : '')));
  });
  return el;
}
function prepniMereni(zap = !pravitko?.aktivni, rezim = 'delka') {
  if (!pravitko) return;
  if (zap) {
    zacniUkolNaMape('mereni', '', 'Ukončit měření');
    pravitko.zapni(rezim);
  } else if (pravitko.aktivni) {
    ukonciUkolNaMape();
  }
}
window.globus.mereniZapnute = () => !!pravitko?.aktivni;
async function porovnejVelikost(id) {
  const s = stav.info[id];
  if (!porovnani || !s) return;
  const d = await data('staty.json');
  const f = d.features.find((x) => x.properties.id === id);
  if (!f) return;
  zavriInfo();
  zastavOtaceni();
  const nadCeskem = porovnani.ukaz(f, s.name);
  priletNaRamecek(porovnani.ramecek(), 6, 0.4);
  ukazPorovnani(true, s.name, nadCeskem);
}
function ukazPorovnani(zap, nazev = '', nadCeskem = false) {
  const el = $('#porovnani-lista');
  el.hidden = !zap;
  if (zap) el.querySelector('span').textContent = `${nazev} ve skutečné velikosti${nadCeskem ? ' nad Českem' : ''} – chyť obrys a přetáhni ho kamkoli na glóbu.`;
}
$('#porovnani-zrusit').addEventListener('click', () => {
  porovnani?.zrus();
  ukazPorovnani(false);
});

// ---------------------------------------------------------------- stroj času pro den a noc
const casPanel = $('#cas-panel');
// Stroj času jde stejně jako ostatní režimy schovat na jeden řádek (klepnutím na „Schovat“ nebo na nadpis).
{
  const hlava = casPanel.querySelector('.cas-hlava');
  hlava.querySelector('.cas-udaje').append(tlacitkoSbalit(casPanel));
  hlava.addEventListener('click', (e) => { if (!e.target.closest('button, a, input, label')) nastavSbaleni(casPanel, !casPanel.classList.contains('sbaleny')); });
}
const MESICE = ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince'];
let casAnimace = null;
let casZive = true;
function ukazStrojCasu(zap) {
  casPanel.hidden = !zap;
  if (!zap) nastavSbaleni(casPanel, false);
  clearInterval(casAnimace);
  casAnimace = null;
  if (!zap) {
    ziva?.nastavCas(null);
    return;
  }
  nastavCasTed();
}
function nastavCasTed() {
  casZive = true;
  const ted = new Date();
  const zacatek = Date.UTC(ted.getUTCFullYear(), 0, 1);
  $('#cas-den').value = Math.min(364, Math.floor((ted.getTime() - zacatek) / 864e5));
  const praha = new Date(ted.getTime() + posunPasma('Europe/Prague', ted) * 3600e3);
  $('#cas-cas').value = praha.getUTCHours() * 60 + praha.getUTCMinutes();
  ziva?.nastavCas(null);
  popisCasu(ted);
}
function datumZeStroje() {
  const rok = new Date().getUTCFullYear();
  const den = +$('#cas-den').value;
  const minuty = +$('#cas-cas').value;
  const poledne = new Date(Date.UTC(rok, 0, 1 + den, 12));
  const posun = posunPasma('Europe/Prague', poledne);
  return new Date(Date.UTC(rok, 0, 1 + den) + (minuty - posun * 60) * 60e3);
}
function zmenCas() {
  casZive = false;
  const d = datumZeStroje();
  ziva?.nastavCas(d);
  popisCasu(d);
}
function popisCasu(d) {
  const praha = new Date(d.getTime() + posunPasma('Europe/Prague', d) * 3600e3);
  const sl = slunce(d);
  const [sever, jih] = rocniObdobi(d);
  const kde = Math.abs(sl.lat) < 0.6 ? 'nad rovníkem' : Math.abs(sl.lat) > 23.2 ? (sl.lat > 0 ? 'nad obratníkem Raka' : 'nad obratníkem Kozoroha')
    : `nad ${cislo1.format(Math.abs(sl.lat))}° ${sl.lat > 0 ? 'severní' : 'jižní'} šířky`;
  // Polární den sahá od pólu ke 90° minus sklon Slunce – na polární kruh (66,6°) dosáhne jen kolem slunovratu.
  const hranicePolarni = Math.round(90 - Math.abs(sl.lat));
  const polarni = Math.abs(sl.lat) < 0.6 ? 'Den a noc trvají skoro všude na Zemi stejně dlouho.'
    : `Od ${hranicePolarni}° severní šířky k pólu je polární ${sl.lat > 0 ? 'den' : 'noc'}, od ${hranicePolarni}° jižní šířky k pólu polární ${sl.lat > 0 ? 'noc' : 'den'}.`;
  $('#cas-popis').textContent = `${praha.getUTCDate()}. ${MESICE[praha.getUTCMonth()]} · ${String(praha.getUTCHours()).padStart(2, '0')}:${String(praha.getUTCMinutes()).padStart(2, '0')} u nás${casZive ? ' (teď)' : ''}`;
  $('#cas-info').textContent = `Na severní polokouli je ${sever}, na jižní ${jih}. Slunce je v poledne přímo nad hlavou ${kde}. ${polarni}`;
}
$('#cas-den').addEventListener('input', zmenCas);
$('#cas-cas').addEventListener('input', zmenCas);
$('#cas-ted').addEventListener('click', () => {
  clearInterval(casAnimace);
  casAnimace = null;
  $('#cas-prehrat').textContent = '▶ Přehrát den';
  nastavCasTed();
});
// ± den a ± hodina (B093): posuvník je pod prstem na iPadu moc citlivý, tlačítka posunou čas přesně.
// Přes půlnoc se změní i den, přes konec roku se jde na začátek.
for (const b of casPanel.querySelectorAll('[data-krok-min], [data-krok-den]')) {
  b.addEventListener('click', () => {
    const den = $('#cas-den');
    const c = $('#cas-cas');
    let minuty = +c.value + (+b.dataset.krokMin || 0);
    let d = +den.value + (+b.dataset.krokDen || 0);
    if (minuty < 0) { minuty += 1440; d -= 1; } else if (minuty >= 1440) { minuty -= 1440; d += 1; }
    den.value = String((d + 365) % 365);
    c.value = String(minuty);
    zmenCas();
  });
}
// Rovnodennosti a slunovraty letošního roku (Meeus, Astronomical Algorithms, kap. 27 – střední hodnoty, asi na hodinu přesně):
// tlačítka ukážou správný den v každém roce i v přestupném („Jaro 21. 3.“ dřív ukázalo 20. března).
function zacatkyObdobi(rok) {
  const Y = (rok - 2000) / 1000;
  return [[2451623.80984, 365242.37404, 0.05169, -0.00411, -0.00057], [2451716.56767, 365241.62603, 0.00325, 0.00888, -0.0003],
    [2451810.21715, 365242.01767, -0.11575, 0.00337, 0.00078], [2451900.05952, 365242.74049, -0.06223, -0.00823, 0.00032]]
    .map(([a, b, c, d, e]) => new Date((a + b * Y + c * Y ** 2 + d * Y ** 3 + e * Y ** 4 - 2440587.5) * 864e5));
}
{
  const rok = new Date().getUTCFullYear();
  const fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Prague', month: 'numeric', day: 'numeric' });
  const zacatky = zacatkyObdobi(rok);
  casPanel.querySelectorAll('[data-obdobi]').forEach((b, i) => {
    const c = Object.fromEntries(fmt.formatToParts(zacatky[i]).map((x) => [x.type, +x.value]));
    b.dataset.den = String((Date.UTC(rok, c.month - 1, c.day) - Date.UTC(rok, 0, 1)) / 864e5);
    b.textContent = `${b.dataset.obdobi} ${c.day}. ${c.month}.`;
  });
}
for (const b of casPanel.querySelectorAll('[data-den]')) {
  b.addEventListener('click', () => {
    $('#cas-den').value = b.dataset.den;
    $('#cas-cas').value = 12 * 60;
    zmenCas();
  });
}
$('#cas-prehrat').addEventListener('click', (e) => {
  if (casAnimace) {
    clearInterval(casAnimace);
    casAnimace = null;
    e.currentTarget.textContent = '▶ Přehrát den';
    return;
  }
  e.currentTarget.textContent = '⏸ Zastavit';
  casAnimace = setInterval(() => {
    const c = $('#cas-cas');
    c.value = (+c.value + 10) % 1440;
    zmenCas();
  }, 100);
});
$('#cas-zavrit').addEventListener('click', () => nastavVrstvu('noc', false));

// ---------------------------------------------------------------- legenda přírodních krajin
function ukazLegenduKrajin(zap) {
  document.getElementById('legenda-krajin')?.remove();
  if (!zap) return;
  const label = document.getElementById('vrstva-biomy')?.closest('label');
  if (!label) return;
  const el = h('div', { id: 'legenda-krajin', class: 'legenda' }, h('p', { class: 'poznamka' }, 'Načítám…'));
  (label.closest('.list-par') || label).after(el);
  nactiVrstvu('biomy').then(([plochy]) => {
    el.replaceChildren(...plochy.features.map((f) => h('button', { type: 'button', class: 'legenda-polozka', onclick: () => ukazKrajinu(f.properties) },
      h('span', { class: 'krajina-barva', style: `background:${f.properties.barva}` }), f.properties.nazev)));
  }).catch(() => { el.replaceChildren(h('p', { class: 'poznamka' }, 'Krajiny se nepodařilo načíst.')); });
}

// ---------------------------------------------------------------- sdílení odkazů
function odkazNa(params) {
  const u = new URL(location.href);
  u.search = new URLSearchParams(params).toString();
  return u.toString();
}
function tlacitkoSdilet(params, nazev) {
  return h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => sdilej(odkazNa(params), nazev) }, '🔗 Sdílet');
}
async function sdilej(url, nazev) {
  try {
    if (navigator.share) {
      await navigator.share({ title: `${nazev} – Glóbus`, text: `${nazev} na Glóbusu, atlasu světa česky`, url });
      return;
    }
    await navigator.clipboard.writeText(url);
    oznam('🔗 Odkaz je zkopírovaný – můžeš ho poslat dál.');
  } catch (e) {
    if (e?.name !== 'AbortError') oznam(`Odkaz: ${url}`, 12000);
  }
}

// Odkaz s ?stat=…, ?kraj=…, ?vyprava=… nebo ?vyzva=… otevře rovnou to, kam vede.
const mapaPripravena = new Promise((ok) => { if (!map) ok(); else if (map.loaded()) ok(); else map.once('load', ok); });
Promise.all([infoP, mapaPripravena]).then(() => {
  const q = new URLSearchParams(location.search);
  if (![...q.keys()].length || !map) return;
  history.replaceState(null, '', location.pathname + location.hash);
  zastavOtaceni();
  if (q.get('prehled') || q.get('otazky')) {
    import('./rodice2.js?v=fd36928f').then((m) => {
      if (q.get('prehled')) {
        const p = m.prectiPokrok(q.get('prehled'));
        if (p) otevriInfo(...m.kartaPokroku(p)); else oznam('Odkaz s pokrokem se nepodařilo přečíst.');
      } else {
        const o = m.prectiOtazky(q.get('otazky'));
        if (Array.isArray(o) && o.length && o.every((x) => x?.q && x.a && Array.isArray(x.s))) m.hrajOtazky(o.slice(0, 30));
        else oznam('Odkaz s otázkami se nepodařilo přečíst.');
      }
    });
  } else if (q.get('vysledek')) {
    import('./rodice-nastroje.js?v=fd36928f').then((m) => {
      const v = m.prectiVysledek(q.get('vysledek'));
      if (v) otevriInfo(...m.kartaVysledku(v)); else oznam('Odkaz s výsledkem se nepodařilo přečíst.');
    });
  } else if (/^\d{4}$/.test(q.get('pripojit') || '')) {
    // ?pripojit=1234 – odkaz nebo QR kód z druhého zařízení (E076): rovnou se připojí ke hře na dvou zařízeních.
    otevriDvaIpady(q.get('pripojit'));
  } else if (q.get('pas')) {
    prijmiPas(q.get('pas'));
  } else if (q.get('mapa')) {
    prijmiMapu(q.get('mapa'));
  } else if (q.get('vyzva')) {
    if (!kviz.prijmiVyzvu(q.get('vyzva'))) oznam('Odkaz s výzvou se nepodařilo přečíst.');
  } else if (q.get('stat')) {
    if (stav.info[q.get('stat')]) ukazStat(q.get('stat'), { prelet: true });
    else oznam('🤔 Stát z odkazu jsem nenašel – odkaz je možná neúplný.', 6000);
  } else if (q.get('kraj')) {
    nactiCesko().then((cz) => {
      const f = cz.kraje.features.find((k) => k.properties.id === q.get('kraj'));
      if (!f) return oznam('🤔 Kraj z odkazu jsem nenašel – odkaz je možná neúplný.', 6000);
      if (!stav.vrstvy.kraje) nastavVrstvu('kraje', true);
      priletNaRamecek(bboxGeometrie(f.geometry), 8.5);
      ukazKraj(f.properties.id);
    });
  } else if (q.get('lekce')) {
    // ?lekce=symboly – lekce ze Školy rovnou (odkaz pro spolužáky nebo z pracovního listu).
    if (skola && LEKCE.some((l) => l.id === q.get('lekce'))) skola.startId(q.get('lekce'));
    else oznam('🤔 Lekci z odkazu jsem nenašel – odkaz je možná neúplný.', 6000);
  } else if (q.get('akce')) {
    // ?akce=kviz, ?akce=souboj… – zkratky aplikace (manifest) a odkazy na hru. Skrytá témata se neotevřou.
    // S &hned=1 začne kvíz rovnou první otázkou a Souboj Rychlou hrou, bez nastavování (zastávky tras na garon.cz).
    const klic = q.get('akce');
    const hned = q.has('hned');
    if (!Object.prototype.hasOwnProperty.call(AKCE, klic) || skrytaAkce(klic)) oznam('🤔 Tohle z odkazu tu nemám – odkaz je možná neúplný.', 6000);
    else if (hned && klic === 'souboj') nactiSouboj().then((s) => s?.rychlaHra()).catch(() => {});
    else {
      // List k tisku se z odkazu nejdřív ukáže a vytiskne se až tlačítkem (tisk-kraje.js, ukazList).
      window.globus.nahledTisku = /^tisk[A-Z]/.test(klic);
      Promise.resolve(AKCE[klic]()).catch(() => {}).then(() => { window.globus.nahledTisku = false; });
      if (hned && kviz.otevreny) kviz.start();
    }
  } else if (q.get('vyprava')) {
    const v = VYPRAVY.find((x) => x.id === q.get('vyprava'));
    if (v && vypravy) {
      vypravy.otevri();
      vypravy.start(v);
    } else if (!v) oznam('🤔 Výpravu z odkazu jsem nenašel – odkaz je možná neúplný.', 6000);
  }
});

// Rejstřík pro hledání se připraví předem, když glóbus nic nedělá (ne v úsporném režimu a při šetření dat).
mapaPripravena.then(() => {
  if (usporny() || navigator.connection?.saveData) return;
  const priprav = () => hledani.pripravit().catch(() => {});
  if ('requestIdleCallback' in window) setTimeout(() => requestIdleCallback(priprav, { timeout: 8000 }), 3000);
  else setTimeout(priprav, 5000);
});

// ---------------------------------------------------------------- hlasové povely
// „Ukaž Francii“, „Leť do vesmíru“, „Kvíz“, „Domů“, „Přibliž“… Co není povel, se hledá jako dřív.
const bezHacku = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const PRIKLADY_POVELU = ['„Ukaž Francii“', '„Kvíz vlajky“', '„Ukaž Evropu“', '„Leť do vesmíru“', '„Kolik je hodin v Japonsku“',
  '„Přečti to“', '„Domů“', '„Překvap mě“', '„Přibliž“', '„Zpět“', '„Ukaž zvířata“', '„Kvíz historie“'];
// Rychlé kvízy hlasem (K241): „kvíz historie“, „kvíz rostliny“, „kvíz o zvířatech“… (hlavní kvíz má „kvíz vlajky“ atd.).
const KVIZY_HLASEM = {
  historie: 'historieStatu', 'kratka historie': 'historieStatu', dejiny: 'historieStatu', 'o historii': 'historieStatu',
  rostliny: 'rostlinySveta', 'o rostlinach': 'rostlinySveta', 'rostliny ceska': 'rostlinyCeska', 'vzacne rostliny': 'rostlinyCeska',
  'o zviratech': 'pravdaLezZvirata', 'zvirata ceska': 'zvirataCeska', 'co ji zvirata': 'potravaZvirat', 'ohrozena zvirata': 'ohrozenaStat',
  cyklostezky: 'cyklostezky', 'o cyklostezkach': 'cyklostezky', okresy: 'okresyKraje', 'o okresech': 'okresyKraje', spz: 'spzOkresu', znacky: 'spzOkresu', gejziry: 'gejziry', majaky: 'majaky', orloje: 'orloje',
  trojmezi: 'trojmezi', sporty: 'sporty', hracky: 'hracky', dinosauri: 'dinosauri', 'o dinosaurech': 'dinosauri', meny: 'meny', planety: 'povrchy',
  pozdravy: 'pozdravy', vynalezy: 'vynalezyStat', 'divy prirody': 'divyPrirody', lazne: 'lazneCeska', rozhledny: 'rozhlednyVyssi',
  prehrady: 'prehradyCeska', panovnici: 'panovniciDriv', kralove: 'panovniciDriv', zasuvky: 'zasuvky', pisma: 'pisma', objevitele: 'objevitele',
  tradice: 'tradice', vanoce: 'vanoce', pohadky: 'pohadky', 'slavni cesi': 'slavniCesi', nastroje: 'nastrojeStat', povesti: 'povestiKraj',
  starovek: 'starovek', civilizace: 'starovek', ostrovy: 'ostrovniStaty', 'pravda nebo lez': 'pravdaLez',
};
// Vrstva podle jména (K240): „zvířata“ → Zvířata světa, „okresy“ → Okresy a staré SPZ, „sopky“ → Činné sopky světa.
// Celá slova z názvu vrstvy; když jich sedí víc, vyhraje ta dřív v seznamu vrstev.
const slovaVrstvy = (t) => ` ${bezHacku(t).replace(/[^a-z0-9]+/g, ' ').trim()} `;
function vrstvaHlasem(fraze) {
  const f = slovaVrstvy(fraze).replace(/^ (vrstvu|vrstva|mapu) /, ' ');
  if (f.trim().length < 4) return null;
  return Object.values(VRSTVA).find((v) => slovaVrstvy(v.nazev).includes(f))?.id || null;
}
function provedPovel(prepisy) {
  window.globus.posledniPovel = prepisy[0];
  for (const surovy of prepisy) {
    const t = bezHacku(surovy);
    const najdiAOtevri = (co) => {
      hledani.hledejHlasem([co]).then(() => {
        const i = hledani.radky.findIndex((x) => x.typ === 'polozka' && !x.navrh);
        const prvni = hledani.radky[i]?.e;
        if (prvni) hledani.vyber(i);
        mluv(prvni ? `Tady je ${prvni.name}.` : `${co} jsem nenašel.`);
      });
      return true;
    };
    // Povely 2: „kvíz vlajky“, „ukaž Evropu“, „kolik je hodin v Japonsku“.
    const kv = t.match(/^(?:kviz|hrat kviz|chci kviz)\s+(vlajky|staty|mesta|hlavni mesta|reky|hory|pohori|more|zvirata)$/);
    if (kv) { kvizTema({ vlajky: 'vlajky', staty: 'staty', mesta: 'mesta', 'hlavni mesta': 'mesta', reky: 'reky', hory: 'pohori', pohori: 'pohori', more: 'more', zvirata: 'zvirata' }[kv[1]])(); return true; }
    const kr = t.match(/^(?:kviz|hrat kviz|chci kviz)\s+(.+)$/);
    const rychly = kr && KVIZY_HLASEM[kr[1].replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim()];
    if (rychly) { rychlyKviz(rychly); return true; }
    const sv = t.match(/^(?:ukaz(?: mi)?|let(?:me)? do|jed(?:eme)? do)\s+(evrop[ua]|asi[ie]|afri[kc][ua]|ameri[kc][ua]|severni ameri[kc][ua]|jizni ameri[kc][ua]|australi[ie]|oceani[ie]|antarktid[ua]|cely svet)$/);
    if (sv) {
      const k = /severni/.test(sv[1]) ? '04_Severni_Amerika' : /jizni|ameri/.test(sv[1]) ? '05_Jizni_Amerika' : /evrop/.test(sv[1]) ? '01_Evropa' : /afri/.test(sv[1]) ? '02_Afrika'
        : /asi/.test(sv[1]) ? '03_Asie' : /austral|ocean/.test(sv[1]) ? '06_Australie_a_Oceanie' : /antarkt/.test(sv[1]) ? null : '07_Cely_svet';
      naDnesniZemi();
      zavriInfo();
      const o = k ? OBLASTI[k] : { nazev: 'Antarktida', center: [0, -80], zoom: 2.4 };
      map?.flyTo({ center: o.center, zoom: o.zoom, pitch: 0, bearing: 0, duration: 1800 });
      mluv(`Letíme: ${o.nazev}.`);
      return true;
    }
    const hod = t.match(/^kolik je hodin (?:v|ve|na) (.+)$/);
    if (hod) {
      const hledany = hod[1];
      const [id, s2] = Object.entries(stav.info).find(([, x]) => x.stat && x.tz && (bezHacku(x.name).startsWith(hledany.slice(0, 4)) || (x.mesta || []).some((m) => bezHacku(m) === hledany))) || [];
      if (!id) { mluv(`${hledany} jsem nenašel.`); return true; }
      const cas = new Intl.DateTimeFormat('cs-CZ', { hour: 'numeric', minute: '2-digit', timeZone: s2.tz }).format(new Date());
      zobrazStav(`🕐 ${s2.name}: teď je tam ${cas}.`, 7000);
      mluv(`V zemi ${s2.name} je teď ${cas}.`);
      window.globus.posledniCas = { id, cas };
      return true;
    }
    // Vrstvy hlasem (K240): „ukaž zvířata“, „zapni okresy“ zapne vrstvu, „schovej zvířata“ ji vypne.
    const vr = t.match(/^(ukaz(?: mi)?|zapni|zobraz|schovej|vypni|skryj)\s+(.+)$/);
    const idVrstvy = vr && vrstvaHlasem(vr[2]);
    if (idVrstvy) {
      const zap = !/^(schovej|vypni|skryj)$/.test(vr[1]);
      if (zap !== !!stav.vrstvy[idVrstvy]) nastavVrstvu(idVrstvy, zap);
      zobrazStav(`${zap ? '✅' : '⬜'} ${VRSTVA[idVrstvy].nazev}`, 3000);
      mluv(`${zap ? 'Zapínám' : 'Vypínám'}: ${VRSTVA[idVrstvy].nazev}.`);
      return true;
    }
    const m = t.match(/^(?:ukaz(?: mi)?|najdi|kde je|let(?:me)? (?:do|na)|jed(?:eme)? do|zobraz)\s+(.+)$/);
    if (m && !/vesmir/.test(m[1])) {
      // Ze slov původního přepisu (s háčky) vynechat slova povelu.
      const slova = surovy.trim().split(/\s+/);
      return najdiAOtevri(slova.slice(slova.length - m[1].split(/\s+/).length).join(' '));
    }
    if (/vesmir/.test(t)) { AKCE.vesmir(); return true; }
    if (/hvezd|galaxi/.test(t)) { AKCE.hvezdy(); return true; }
    if (/^(kviz|hrat kviz|chci kviz)/.test(t)) { AKCE.kviz(); return true; }
    if (/^(domu|zpatky domu|ceska republika|do ceska|cesko)$/.test(t)) { ukazStat('CZE', { prelet: true }); return true; }
    // Otevřená nabídka (List) je navrchu: „zpět“ v ní jde o stránku zpátky, „zavři“ ji zavře – jako ← a ✕.
    if (ovladani?.otevreny && !document.querySelector('dialog[open]')) {
      if (/^(zpet|zpatky|vrat se|predchozi|o krok zpet)$/.test(t)) { ovladani.zpet(); return true; }
      if (/^(zavri|zavrit|konec)$/.test(t)) { ovladani.zavri(); return true; }
    }
    // Povely ve výpravě (C052): „dál / pokračuj / další“ = další zastávka, „zpátky / předchozí“ = předchozí, „přehrávej“ = čte a jede sama.
    if (vypravy?.otevrena && vypravy.vyprava) {
      if (/^(dal|dalsi|pokracuj|pokracovat|dalsi zastavka|jedeme dal|jed dal|dal prosim)$/.test(t)) { vypravy.dalsi(); return true; }
      if (/^(zpatky|zpet|predchozi|predchozi zastavka|o krok zpet)$/.test(t)) { vypravy.zpet(); return true; }
      if (/^(prehravej|prehrat|cti a jed|automaticky)$/.test(t)) { if (!vypravy.prehrava) vypravy.prepniPrehravani(); return true; }
    }
    if (/^(pribliz|priblizit|priblizi|priblizit se|pribliz to|pribliz mapu|bliz|blize|zoom)$/.test(t)) { map?.zoomIn({ duration: 600 }); return true; }
    if (/^(oddalit|oddal|oddal to|oddal mapu|dal|vzdal)$/.test(t)) { map?.zoomOut({ duration: 600 }); return true; }
    // Povely 3 (C016): „přečti to“ přečte otevřenou kartu, „zpět“ vrátí předchozí kartu.
    if (/^(precti|precti to|precti mi to|precti kartu|cti|cti nahlas)$/.test(t)) {
      const b = info.hidden ? null : info.querySelector('.info-hlava h2 .tlacitko-hlas');
      if (b) b.click(); else mluv('Nejdřív otevři kartu – řekni třeba: ukaž Francii.');
      return true;
    }
    if (/^(zpet|vrat se|predchozi|predchozi karta)$/.test(t)) { if (!info.hidden && historieKaret.length) kartaZpet(); else zavriInfo(); return true; }
    if (/^(zavri|zavrit|konec)$/.test(t)) { zavriInfo(); for (const d of document.querySelectorAll('dialog[open]')) zavriOkno(d); return true; }
    if (/^(nahodny stat|prekvap me|kam dnes)/.test(t)) { nahodnyStat(); return true; }
    // Moje mapy (dávka 560): „ulož mapu“, „moje mapy“, „výchozí vrstvy“, „čistý glóbus“.
    if (/^(uloz|ulozit|uloz mi) (mapu|tuhle mapu|vrstvy)$/.test(t)) { ulozAktualniMapu(); return true; }
    if (/^(moje mapy|ulozene mapy)$/.test(t)) { AKCE.mojeMapy(); return true; }
    if (/^vychozi (vrstvy|mapa|mapu)$/.test(t)) { pouzijMapu('vychozi'); return true; }
    if (/^(cisty globus|vypni vsechny vrstvy|vypni vsechno)$/.test(t)) { pouzijMapu('cista'); return true; }
    // Mapa Glóbusu (dávka 561): „mapa glóbusu“, „co tu jde dělat“, „co umíš“.
    if (/^(ukaz |otevri )?(mapa|mapu) globusu$|^co (tu )?(jde|muzu|se da) delat$|^co (vsechno )?umis$/.test(t)) { AKCE.mapaGlobusu(); return true; }
    // Stezky a Prohlídka (dávka 562): „stezky“, „nevím co dělat“, „kde začít“; „prohlídka“, „návod“, „jak to funguje“.
    if (/^(ukaz |otevri )?stezk[ya]$|^(ja )?nevim co (mam )?delat$|^kde (mam )?zacit$/.test(t)) { AKCE.stezky(); return true; }
    if (/^(spust |ukaz )?(prohlidk[au]|navod|tutorial)$|^jak (to )?(tu )?funguje$/.test(t)) { AKCE.prohlidka(); return true; }
    if (/^(precti|cti|cti mi)/.test(t)) { if (!info.hidden) prectiKartuSama(); return true; }
  }
  return false;
}

// Klávesnice iPadu (B014): seznam výsledků hledání jen do viditelné části nad klávesnicí (60vh by sahalo pod ni).
if (window.visualViewport) {
  const vysledky = document.getElementById('vysledky');
  const uprav = () => {
    if (!vysledky || vysledky.hidden) return;
    const vv = window.visualViewport;
    vysledky.style.setProperty('--konec-obrazovky', `${Math.round(vv.offsetTop + vv.height)}px`);
  };
  window.visualViewport.addEventListener('resize', uprav);
  window.visualViewport.addEventListener('scroll', uprav);
  if (vysledky) new MutationObserver(uprav).observe(vysledky, { attributes: true, attributeFilter: ['hidden'], childList: true });
}

// ---------------------------------------------------------------- pro rodiče: projektor, přestávka, profil
document.body.classList.toggle('projektor', projektor());
hlidejPrestavku(() => import('./rodice-nastroje.js?v=fd36928f').then((m) => m.ukazPrestavku()));
// Časový zámek („Kdy se dá glóbus používat“): mimo povolené hodiny glóbus odpočívá; rodič odemkne PINem.
{
  const hlidejHodiny = () => {
    let nastaveno = false;
    try { nastaveno = !!JSON.parse(localStorage.getItem('globus-hodiny') || 'null') && sessionStorage.getItem('globus-hodiny-odemceno') !== '1'; } catch { /* nic */ }
    if (!nastaveno || document.getElementById('odpocinek')?.open) return;
    import('./rodice2.js?v=fd36928f').then((m) => {
      if (!m.jeMimoHodiny()) return;
      m.ukazOdpocinek(() => import('./rodice-nastroje.js?v=fd36928f').then((n) => n.zeptejSeNaPin()).then((ok) => {
        if (ok) try { sessionStorage.setItem('globus-hodiny-odemceno', '1'); } catch { /* nic */ }
        return ok;
      }));
    });
  };
  hlidejHodiny();
  setInterval(hlidejHodiny, 60_000);
  window.globus.hlidejHodiny = hlidejHodiny;
}
{
  const p = profily();
  const cip = document.querySelector('.logo p');
  if (p.seznam.length > 1 && cip) cip.textContent = `${aktivniProfil().ikona} ${aktivniProfil().jmeno}`;
}

// ---------------------------------------------------------------- stát dne (stejný pro všechny po celý den)
function statDneId(datum = new Date()) {
  const kandidati = Object.entries(stav.info).filter(([, s]) => s.stat && (s.obyvatel || 0) >= 1e6).map(([id]) => id).sort();
  const den = Math.floor(Date.UTC(datum.getFullYear(), datum.getMonth(), datum.getDate()) / 86400000);
  return kandidati.length ? kandidati[(den * 2654435761) % kandidati.length] : null;
}
function ukazStatDne() {
  const id = statDneId();
  if (!id) return;
  ukazStat(id, { prelet: true });
  zobrazStav(`🌍 Stát dne: ${stav.info[id].name}. Zítra bude jiný!`, 5000);
}
window.globus.statDneId = statDneId;

// ---------------------------------------------------------------- přístupnost a ovládání (dávka 13)
pouzijPristupnost();
// Bez animací: přelety mapy okamžitě a glóbus se sám netočí.
if (map) {
  for (const f of ['flyTo', 'easeTo']) {
    const puvodni = map[f].bind(map);
    map[f] = (o = {}, ...zbytek) => puvodni(pristupnost().bezAnimaci ? { ...o, animate: false, duration: 0 } : o, ...zbytek);
  }
}
// Barvy pro barvoslepé (světadíly a politická mapa – C089).
function barvyProBarvoslepe(zap = !!pristupnost().barvoslepost) {
  if (map?.getLayer('politicka-staty')) map.setPaintProperty('politicka-staty', 'fill-color', zap ? PASTEL_BARVOSLEPE : PASTEL);
  if (!map?.getLayer('svetadily-barvy')) return;
  const barvy = zap ? SVETADILY_BARVOSLEPE : SVETADILY_BARVY;
  map.setPaintProperty('svetadily-barvy', 'fill-color', ['match', ['get', 'kont'], ...Object.entries(barvy).flat(), '#999999']);
}
// Vysoký kontrast i na mapě (C087): silnější hranice států a krajů a širší obrys popisků. Barvy mění podklad (TEMA),
// tady jen šířky – původní hodnoty se pamatují a po vypnutí vrátí.
const KONTRAST_MAPY = [
  ['hranice', 'line-width', ['interpolate', ['linear'], ['zoom'], 1, 1.1, 4, 2, 8, 3.2]],
  ['cz-kraje-hranice', 'line-width', ['interpolate', ['linear'], ['zoom'], 5, 1.4, 9, 3]],
  ...['staty-popisky-1', 'staty-popisky-2', 'staty-popisky-3', 'staty-popisky-4', 'hlavni-popisky', 'hlavni-vybrane', 'hlavni2-popisky', 'mesta-popisky',
    'cz-mesta-popisky', 'cz-mesta-popisky-male', 'cz-kraje-popisky', 'reky-popisky'].map((l) => [l, 'text-halo-width', 2.6]),
];
const puvodniKontrast = new Map();
function kontrastMapy(zap = document.body.classList.contains('p-kontrast')) {
  if (!map) return;
  for (const [l, vlastnost, hodnota] of KONTRAST_MAPY) {
    if (!map.getLayer(l)) continue;
    const k = `${l}|${vlastnost}`;
    if (!puvodniKontrast.has(k)) puvodniKontrast.set(k, map.getPaintProperty(l, vlastnost));
    map.setPaintProperty(l, vlastnost, zap ? hodnota : puvodniKontrast.get(k));
  }
}
mapaPripravena.then(() => kontrastMapy());
document.addEventListener('globus-pristupnost', () => kontrastMapy());
window.matchMedia?.('(prefers-contrast: more)').addEventListener?.('change', () => kontrastMapy());
window.globus.kontrastMapy = kontrastMapy;
sipkyNaMape(map, !!pristupnost().sipky);
gestaNaMape(map, !!pristupnost().bezGest);
document.addEventListener('globus-pristupnost', (e) => {
  sipkyNaMape(map, !!e.detail.sipky);
  gestaNaMape(map, !!e.detail.bezGest);
  if (e.detail.slabiky && !info.hidden) slabikujPrvek(info);
});
// Po slabikách: i text, který do karty dorazí později (článek z Wikipedie).
{
  let cekaSlabiky = 0;
  new MutationObserver(() => {
    if (!pristupnost().slabiky || cekaSlabiky) return;
    cekaSlabiky = requestAnimationFrame(() => { cekaSlabiky = 0; slabikujPrvek(info); });
  }).observe(info, { childList: true, subtree: true });
}
// Po slabikách i ve výpravách, lekcích a kvízech (C030) – hlídá se jen, když je volba zapnutá.
{
  const CILE = '#vyprava, #skola, #kviz, #kvizy3';
  let pozorovatel = null;
  let ceka = 0;
  const projdi = () => { for (const el of document.querySelectorAll(CILE)) slabikujPrvek(el); };
  const spust = () => {
    if (!pristupnost().slabiky) { pozorovatel?.disconnect(); pozorovatel = null; return; }
    if (pozorovatel) return;
    // Časovač, ne requestAnimationFrame – snímky glóbu se na slabém zařízení kreslí pomalu a text by čekal.
    pozorovatel = new MutationObserver(() => {
      if (ceka) return;
      ceka = setTimeout(() => { ceka = 0; projdi(); }, 30);
    });
    pozorovatel.observe(document.body, { childList: true, subtree: true });
    projdi();
  };
  spust();
  document.addEventListener('globus-pristupnost', spust);
}
document.addEventListener('globus-pristupnost', (e) => {
  barvyProBarvoslepe(!!e.detail.barvoslepost);
  // Znaky prostředí u zvířat (K254) se přidají nebo uberou hned.
  nactene.zvirata?.then(([d]) => { ikonyZvirat(d, true); obnovLegendu(); }).catch(() => {});
  if (stav.tema && stav.tema !== 'zadne') nastavTema(stav.tema, !!e.detail.barvoslepost);
  if (e.detail.bezAnimaci) zastavOtaceni();
});
// Zvětšení vlajky nebo fotky v kartě klepnutím.
document.addEventListener('click', (e) => {
  const obr = e.target.closest?.('#info img.vlajka, #info img.info-foto, #info .wiki img, #kviz img.kviz-foto');
  if (!obr || obr.closest('button, a')) return;
  zvetsiObrazek(obr.currentSrc || obr.src, obr.alt || '');
});
// Klávesové zkratky: O Objevuj, K kvíz, V vrstvy, H hledat, M měřit, P pas, D domů (Česko), Z zvířata, R rostliny.
// Z a R (K252) vrstvu zapnou, nebo vypnou a krátce řeknou, co se stalo.
function vrstvaKlavesou(id) {
  const zap = !stav.vrstvy[id];
  nastavVrstvu(id, zap);
  zobrazStav(`${zap ? '✅ Zapnuto' : '⬜ Vypnuto'}: ${VRSTVA[id].nazev}`, 2500);
}
zkratky({
  objevuj: () => otevriObjevuj(), kviz: () => AKCE.kviz(), vrstvy: () => otevriVrstvy(), hledat: () => $('#hledat')?.focus(),
  mereni: () => prepniMereni(), pas: () => AKCE.pas?.(), domu: () => ukazStat('CZE', { prelet: true }),
  zvirata: () => vrstvaKlavesou('zvirata'), rostliny: () => vrstvaKlavesou('rostliny'),
}, () => !(kviz.otevreny || vesmir?.otevreno || nocniObloha?.otevreno || skola?.otevreno || vypravy?.otevrena || skladackaHra?.aktivni || souboj?.aktivni));
// Upozornění, když vypadne internet (a odznak 📴 v liště).
hlidejPripojeni(zobrazStav);
// V režimu „Čti mi nahlas“ se přečtou i výsledky hledání.
{
  const vysledky = $('#vysledky');
  let cekani = null;
  if (vysledky) new MutationObserver(() => {
    clearTimeout(cekani);
    if (!ctiNahlas() || vysledky.hidden) return;
    cekani = setTimeout(() => {
      // Jen když dítě pořád vybírá (seznam je vidět, karta zavřená) a nic jiného se zrovna nečte.
      if (vysledky.hidden || !info.hidden || document.activeElement !== $('#hledat') || window.speechSynthesis?.speaking) return;
      const prvni = [...vysledky.querySelectorAll('[role="option"] .nazev')].slice(0, 3).map((n) => n.textContent.trim()).filter(Boolean);
      if (prvni.length) mluv(prvni.join('. '));
    }, 900);
  }).observe(vysledky, { childList: true });
}

// ---------------------------------------------------------------- hry na glóbu (dávka 5)
window.globus.povel = (text) => provedPovel([text]);
window.globus.kvizyHlasem = KVIZY_HLASEM;
// ?spojeni=kanal se přečte hned (adresa se po startu čistí od parametrů).
const SPOJENI_KANALEM = new URLSearchParams(location.search).get('spojeni') === 'kanal';
// Souboj na dvou zařízeních. ?spojeni=kanal (dvě okna jednoho prohlížeče, testy) jde bez internetu.
function otevriDvaIpady(kod = '') {
  if (!map) return;
  naDnesniZemi();
  zavriInfo();
  kviz.zavri();
  return import('./dvaipady.js?v=fd36928f').then((m) => {
    dvaHra = m.dvaIpady({
      map, info: () => stav.info, data, vek, zastavOtaceni, zobrazStav, prvniPopisek,
      kanal: () => SPOJENI_KANALEM || new URLSearchParams(location.search).get('spojeni') === 'kanal',
    });
    window.globus.dvaIpady = dvaHra;
    dvaHra.otevri();
    if (kod) dvaHra.formularKodu(kod);
  });
}
// Rodinný turnaj: žebříček týdne z rodinného kvízu.
function otevriTurnaj() {
  let d = document.getElementById('turnaj');
  if (!d) {
    d = h('dialog', { id: 'turnaj', class: 'dialog dialog-nastroj', 'aria-labelledby': 'turnaj-nadpis' });
    document.body.append(d);
  }
  d.replaceChildren(
    h('div', { class: 'dialog-hlava' },
      h('div', {}, h('h2', { id: 'turnaj-nadpis' }, '🏆 Rodinný turnaj'), h('p', {}, 'Body z rodinného kvízu se sčítají celý týden. V pondělí začíná nový turnaj.')),
      h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))),
    h('div', { class: 'nastroj-obsah' }, tabulkaTurnaje(h),
      h('div', { class: 'kviz-tlacitka' }, h('button', {
        type: 'button', class: 'tlacitko-start', onclick: () => {
          d.close();
          if (!map) return;
          if (kviz.pocetHracu() < 2) kviz.nastaveni.hraci = '2';
          if (kviz.otevreny) kviz.ukazNastaveni(); else kviz.otevri();
        },
      }, '▶ Hrát rodinný kvíz'),
      htmlDiplomuTurnaje() ? h('button', {
        type: 'button', class: 'tlacitko-sekundarni turnaj-diplom',
        onclick: () => import('./tisk-kraje.js?v=fd36928f').then((m) => { window.globus.posledniDiplomTurnaje = m.tiskniHtml(htmlDiplomuTurnaje()); }),
      }, '🖨️ Diplom pro vítěze') : null)));
  if (!d.open) d.showModal();
}

// ---------------------------------------------------------------- města ve 3D, kompas a řezy krajinou
const MESTA_3D = [['Praha', [14.4065, 50.0870], -20], ['Paříž', [2.2945, 48.8584], 40], ['New York', [-74.0115, 40.7071], 30], ['Londýn', [-0.1246, 51.5007], -30],
  ['Tokio', [139.7454, 35.6586], 20], ['Dubaj', [55.2744, 25.1972], 0], ['Řím', [12.4922, 41.8902], 10]];
let podkladPred3d = null;
function otevriMesta3d() {
  if (!map) return;
  naDnesniZemi();
  zastavOtaceni();
  const let3d = ([nazev, bod, natoceni]) => {
    podkladPred3d ??= stav.podklad;
    if (stav.podklad !== 'podrobna') nastavPodklad('podrobna', false);
    povolNaklon(true);
    map.flyTo({ center: bod, zoom: 16.2, pitch: 62, bearing: natoceni, duration: 3200 });
    zobrazStav(`🏙️ ${nazev} ve 3D – nakloň a otáčej dvěma prsty (na počítači pravým tlačítkem myši).`, 6000);
  };
  otevriInfo(hlavicka('Města ve 3D', '🏙️ Města ve 3D', 'Města ve 3D'),
    h('p', { class: 'popis-mista' }, 'Budovy vyrostou do skutečné výšky (podle OpenStreetMap). Vyber město:'),
    h('div', { class: 'stitky' }, ...MESTA_3D.map((m) => h('button', { type: 'button', class: 'stitek', onclick: () => let3d(m) }, m[0]))),
    h('div', { class: 'info-tlacitka' }, h('button', {
      type: 'button', class: 'tlacitko-sekundarni', onclick: () => {
        zavriInfo();
        if (podkladPred3d) nastavPodklad(podkladPred3d, false);
        podkladPred3d = null;
        povolNaklon(false);
        map.easeTo({ pitch: 0, bearing: 0, zoom: Math.min(map.getZoom(), 12), duration: 1200 });
      },
    }, '↩ Zpátky z 3D')));
}
// Kompas: glóbus se natočí podle toho, kam míří tablet (sever tabletu = sever mapy).
let kompasZapnuty = false;
async function prepniKompas() {
  if (!map) return;
  if (kompasZapnuty) {
    kompasZapnuty = false;
    removeEventListener('deviceorientation', priOtoceni, true);
    removeEventListener('deviceorientationabsolute', priOtoceni, true);
    map.easeTo({ bearing: 0, duration: 800 });
    zobrazStav('🧭 Kompas vypnutý.', 2500);
    return;
  }
  try {
    if (typeof DeviceOrientationEvent?.requestPermission === 'function' && (await DeviceOrientationEvent.requestPermission()) !== 'granted') throw new Error('bez povolení');
  } catch {
    zobrazStav('🧭 Kompas potřebuje povolení k senzorům pohybu – zkus to znovu a klepni na Povolit.', 6000);
    return;
  }
  if (!('ondeviceorientation' in window)) {
    zobrazStav('🧭 Kompas funguje jen na tabletu nebo telefonu s kompasem.', 5000);
    return;
  }
  kompasZapnuty = true;
  zastavOtaceni();
  addEventListener('deviceorientation', priOtoceni, true);
  // Android hlásí směr k severu jen v „absolutní“ události.
  if ('ondeviceorientationabsolute' in window) addEventListener('deviceorientationabsolute', priOtoceni, true);
  zobrazStav('🧭 Kompas: otoč telefonem nebo tabletem a glóbus se natočí podle světových stran. Znovu klepni na Kompas a vypne se.', 6000);
  setTimeout(() => { if (kompasZapnuty && posledniSmer == null) zobrazStav('🧭 Tohle zařízení kompas nemá.', 4000); }, 2500);
}
let posledniSmer = null;
function priOtoceni(e) {
  let smer = e.webkitCompassHeading ?? (e.absolute && e.alpha != null ? 360 - e.alpha : null);
  if (smer == null) return;
  // Tablet na šířku: nahoře na obrazovce je bok tabletu, ne jeho horní hrana.
  const uhel = screen.orientation?.angle ?? (typeof window.orientation === 'number' ? window.orientation : 0);
  smer = (smer + uhel + 360) % 360;
  if (posledniSmer != null && Math.abs(((smer - posledniSmer + 540) % 360) - 180) < 2) return;
  posledniSmer = smer;
  map.jumpTo({ bearing: smer });
}
// Řez krajinou (mořské dno, hory): pravítko se dvěma body a výškový profil pod ním.
function ukazRez(body, text) {
  if (!map || !pravitko) return;
  naDnesniZemi();
  zastavOtaceni();
  prepniMereni(true);
  pravitko.body = []; // případné rozměřené měření začne znovu
  for (const [lng, lat] of body) pravitko.klik({ lngLat: { lng, lat } });
  priletNaRamecek([Math.min(body[0][0], body[1][0]), Math.min(body[0][1], body[1][1]), Math.max(body[0][0], body[1][0]), Math.max(body[0][1], body[1][1])], 7, 0.4);
  zobrazStav(`📏 ${text}`, 8000);
}

// ---------------------------------------------------------------- úsporný režim
// Starší tablet: glóbus se kreslí v menším rozlišení, sám se neotáčí, animace jsou vypnuté (CSS .uspora).
function pouzijUsporu(zap) {
  if (!map) return;
  map.setPixelRatio?.(zap ? 1 : Math.min(2, devicePixelRatio || 1));
  if (zap) zastavOtaceni();
}
addEventListener('globus-uspora', (e) => pouzijUsporu(e.detail));
// VELKÁ TISKACÍ PÍSMENA: i názvy na glóbu.
function pismenaNaMape(velka = velkaPismena()) {
  if (!map) return;
  for (const l of map.getStyle().layers) {
    if (l.type === 'symbol' && map.getLayoutProperty(l.id, 'text-field') != null) map.setLayoutProperty(l.id, 'text-transform', velka ? 'uppercase' : 'none');
  }
}
document.addEventListener('globus-rezim', (e) => {
  if ('velkaPismena' in (e.detail || {})) pismenaNaMape(e.detail.velkaPismena);
  if ('predskolak' in (e.detail || {})) velikostIkonZvirat();
});
pouzijRezimy();
mapaPripravena.then(() => {
  if (velkaPismena()) pismenaNaMape(true);
  if (pristupnost().barvoslepost) barvyProBarvoslepe(true);
  try {
    const dnes = new Date().toISOString().slice(0, 10);
    if (localStorage.getItem('globus-zajimavost') !== dnes && NAVRAT) {
      // Jen když lišta zrovna nic neříká – zajímavost nesmí přepsat nápovědu nebo výsledek, který dítě čte.
      import('./zajimavosti.js?v=fd36928f').then((m) => setTimeout(() => {
        if (!$('#stav').hidden || ovladani?.otevreny || document.querySelector('#info:not([hidden]), #vysledky:not([hidden]), dialog[open], .prohlidka, .uvitani')) return;
        try { localStorage.setItem('globus-zajimavost', dnes); } catch { /* nic */ }
        zobrazStav(`💡 Věděl jsi, že… ${m.zajimavostDne()}`, 9000);
        $('#stav').classList.add('zajimavost-dne');
      }, 4000));
    }
  } catch { /* soukromé okno */ }
  setTimeout(() => import('./rodice3.js?v=fd36928f').then((m) => {
    // Vzkaz hlasem (J017): oznámení, po klepnutí na ně se nahrávka pustí.
    // Po klepnutí se otevře okno vzkazu – dítě v něm může rodičům odpovědět hlasem (K222).
    m.hlasovyVzkaz?.().then((hv) => {
      if (hv) oznam(`💌 Vzkaz od rodičů${hv.text ? `: ${hv.text}` : ''} – klepni sem a poslechni si ho ▶️`, 30000, () => { hv.prehraj(); m.oknoVzkazu?.({ text: hv.text, prehraj: hv.prehraj }); }, { prednost: true });
    }).catch(() => {});
    const vzkaz = m.vzkazKZobrazeni();
    if (vzkaz) {
      const odpovedet = !!m.umiNahravat?.();
      oznam(`💌 Vzkaz od rodičů: ${vzkaz}${odpovedet ? ' – klepni a odpověz hlasem 🎙️' : ''}`, 14000, odpovedet ? () => m.oknoVzkazu({ text: vzkaz }) : null);
      mluv(`Vzkaz od rodičů: ${vzkaz}`);
    }
    const t = m.planDnes();
    const dnes = new Date().toISOString().slice(0, 10);
    try {
      if (t && KVIZ_TEMATA[t] && localStorage.getItem('globus-plan-ukazano') !== dnes && $('#stav').hidden) {
        localStorage.setItem('globus-plan-ukazano', dnes);
        zobrazStav(`📅 Dnes je na plánu: ${KVIZ_TEMATA[t].nazev}. Najdeš to v 🛂 Moje → Můj plán.`, 9000);
      }
    } catch { /* soukromé okno */ }
    kontrolaCilu();
  }), 6000);
  // Zima: chvilku sněží (jednou za den), narozeniny: přání a konfety (jednou za den).
  setTimeout(() => import('./zabava3.js?v=fd36928f').then((m) => {
    const dnes = new Date().toISOString().slice(0, 10);
    try {
      if (localStorage.getItem('globus-snih') !== dnes && m.snih()) localStorage.setItem('globus-snih', dnes);
      if (m.jsouNarozeniny() && localStorage.getItem('globus-narozeniny-prani') !== dnes) {
        localStorage.setItem('globus-narozeniny-prani', dnes);
        import('./efekty.js?v=fd36928f').then((e) => e.oslava());
        // Narozeninová výprava (E066): klepnutím na přání se otevře, jak se slaví narozeniny ve světě.
        oznam('🎂 Všechno nejlepší k narozeninám! Klepni a podívej se, jak se slaví narozeniny ve světě.', 12000, () => AKCE.narozeninySveta());
        mluv('Všechno nejlepší k narozeninám!');
      }
    } catch { /* soukromé okno */ }
  }), 1500);
  // Obnovení po pádu (iPad zavře kartu prohlížeče kvůli paměti): znovu otevřít poslední kartu státu.
  infoP.then(() => {
    try {
      const k = POSLEDNI_KARTA;
      if (k && stav.info[k.id] && Date.now() - k.t < 30 * 60_000 && !SPUSTENO_Z_ODKAZU && info.hidden) ukazStat(k.id);
    } catch { /* nic */ }
  });
  // Úklid: data smazaných profilů a varování, když dochází místo v úložišti.
  setTimeout(() => {
    import('./rodice-zaklad.js?v=fd36928f').then((r) => {
      const ids = new Set(r.profily().seznam.map((x) => x.id));
      try { for (const k of Object.keys(localStorage)) if (k.startsWith('globus-profil:') && !ids.has(k.slice(14))) localStorage.removeItem(k); } catch { /* nic */ }
    });
    navigator.storage?.estimate?.().then((o) => {
      // Varovat už při 80 % (A036) a říct, co zabírá nejvíc.
      if (o?.quota && o.usage / o.quota > 0.8) oznam(`💾 Úložiště je z ${Math.round((o.usage / o.quota) * 100)} % plné. Místo jde uvolnit v Pro rodiče → Soukromí – nejvíc zabírají fotky v deníku, kresby a mapy uložené do zařízení.`, 10000);
    }).catch(() => {});
  }, 12_000);
  // Anglický režim (na procvičení) se načte, jen když je zapnutý.
  try { if (localStorage.getItem('globus-anglicky') === '1') import('./anglicky-rezim.js?v=fd36928f').then((m) => m.pouzij(true)); } catch { /* soukromé okno */ }
  // Kresby z minula (kreslení po glóbu) se ukážou hned.
  try {
    if (map && localStorage.getItem('globus-kresby')?.length > 4) import('./kresleni.js?v=fd36928f').then((m) => m.kresleni({ map, zobrazStav }));
  } catch { /* soukromé okno */ }
  if (usporny()) pouzijUsporu(true);
  else if (!uspornyNastaven() && slabeZarizeni()) {
    oznam('🔋 Tohle zařízení je spíš slabší. Klepni sem a zapne se úsporný režim – glóbus poběží plynuleji (jde vypnout v Nastavení).', 12000, () => nastavUsporu(true));
  } else if (!uspornyNastaven() && !navigator.webdriver) {
    // Starší iPad neprozradí, kolik má paměti – proto se po startu 5 s měří, jak plynule glóbus běží (A014).
    setTimeout(() => {
      if (document.hidden) return;
      let snimku = 0;
      const start = performance.now();
      const krok = (t) => {
        if (document.hidden) return;
        snimku += 1;
        if (t - start < 5000) { requestAnimationFrame(krok); return; }
        nabidniUsporuPodleFps((snimku * 1000) / (t - start));
      };
      requestAnimationFrame(krok);
    }, 6000);
  }
});
// Úsporný režim podle plynulosti (A014): pod 18 snímků za sekundu se nabídne – nejvýš jednou za týden.
function nabidniUsporuPodleFps(fps) {
  window.globus.fpsPoStartu = Math.round(fps);
  if (fps >= 18 || usporny()) return false;
  let posledni = 0;
  try { posledni = Number(localStorage.getItem('globus-uspora-nabidka')) || 0; } catch { /* soukromé okno */ }
  if (Date.now() - posledni < 7 * 864e5) return false;
  try { localStorage.setItem('globus-uspora-nabidka', String(Date.now())); } catch { /* plné úložiště */ }
  oznam('🔋 Glóbus tu běží trhaně. Klepni sem a zapne se úsporný režim – poběží plynuleji (jde vypnout v Nastavení).', 12000, () => nastavUsporu(true), { prednost: true });
  return true;
}
window.globus.nabidniUsporuPodleFps = nabidniUsporuPodleFps;
// Pro test: přeskočit právě zobrazené oznámení (bez spuštění jeho akce).
window.globus.dalsiOznameni = () => { clearTimeout(oznameniTimer); dalsiOznameni(); };
// Oznámení pro moduly načítané později (mapa Glóbusu, prohlídka) a pro test.
window.globus.oznam = oznam;

// ---------------------------------------------------------------- aplikace do zařízení a offline
// Service worker, „Uložit do zařízení“ (s výběrem částí a velikostí) a režim bez internetu – assets/offline.js.
nastavOffline({
  oznam, zobrazStav, mapaPripravena, maMapu: !!map,
  prepniNaPolitickou: () => { if (stav.podklad !== 'politicka') nastavPodklad('politicka', false); },
});
// Když se dlaždice podkladu (satelit, snímky NASA, podrobná mapa) nenačítají – výpadek služby, slabý signál –,
// glóbus sám přepne na politickou mapu, která je celá v zařízení.
function zdrojPodkladu() {
  return stav.podklad === 'podrobna' ? 'podrobna' : `podklad-${stav.podklad}`;
}
map?.on('error', (e) => {
  if (!e.sourceId || e.sourceId !== zdrojPodkladu() || e.error?.name === 'AbortError') return;
  if (chybyPodkladu.podklad !== stav.podklad) Object.assign(chybyPodkladu, { podklad: stav.podklad, chyby: 0, dobre: 0 });
  chybyPodkladu.chyby += 1;
  if (chybyPodkladu.chyby >= 8 && chybyPodkladu.chyby > chybyPodkladu.dobre * 2) {
    const nazev = PODKLADY[stav.podklad]?.nazev || stav.podklad;
    Object.assign(chybyPodkladu, { podklad: null, chyby: 0, dobre: 0 });
    const nocniPohled = !!nabidkaPodkladu;
    nastavPodklad('politicka', false);
    if (nocniPohled) {
      nabidkaPodkladu = { vratit: null };
      obnovLegendu();
    }
    zobrazStav(`Mapa „${nazev}“ se teď nenačítá. Zobrazuji politickou mapu.`, 9000);
  }
});
map?.on('data', (e) => {
  if (e.tile && e.sourceId === zdrojPodkladu() && chybyPodkladu.podklad === stav.podklad) chybyPodkladu.dobre += 1;
});

// Přistání patří jen k současné Zemi při volném prohlížení mapy.
function lzePristat() {
  return !planety?.aktivni && !pravek?.otevreno && !dejiny?.otevreno
    && !vesmir?.otevreno && !nocniObloha?.otevreno && !predKvizem && !kviz.otevreny
    && !ukolNaMape && !pravitko?.aktivni && !skladackaHra?.aktivni && !hledackaHra?.aktivni
    && !souboj?.aktivni && !dvaHra?.vybira && !vypravy?.otevrena && !skola?.otevreno
    && !document.body.classList.contains('kresli') && $('#list').hidden && $('#vysledky').hidden
    && !skrytaAkce('zivaPlaneta');
}
if (map) pristani(map, lzePristat, (bod, smer, zaber) => sNacitanim(pristatTady(bod, smer, zaber), 180));
