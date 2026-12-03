// Výpravy s průvodcem: glóbus sám letí z místa na místo, ukazuje karty a čte texty nahlas.
import * as maplibregl from './vendor/maplibre-gl/maplibre-gl.mjs';
import { h, listovaniPrstem, ostrejsiNahled, popisekFotky, souborCommons } from './dom.js?v=c4cc8fdf';
import { ctiPrvek, ctiSam, tlacitkoCti, umiCesky, ztlum } from './hlas.js?v=c4cc8fdf';

// Každá zastávka: kam letět (bod + zoom), nadpis, text, případně článek na Wikipedii (kvůli fotce),
// zvýrazněný stát nebo řeka a vrstvy, které se mají zapnout.
// Rozjetá výprava (kde dítě skončilo) – v seznamu výprav nabídne „Pokračovat“ (14 dní).
const KLIC_ROZEHRANA = 'globus-vyprava-rozehrana';
const rozehrana = () => {
  try {
    const r = JSON.parse(localStorage.getItem(KLIC_ROZEHRANA) || 'null');
    return r && Date.now() - r.t < 14 * 86400000 ? r : null;
  } catch { return null; }
};
const ulozRozehranou = (r) => { try { if (r) localStorage.setItem(KLIC_ROZEHRANA, JSON.stringify(r)); else localStorage.removeItem(KLIC_ROZEHRANA); } catch { /* soukromé okno */ } };

const jeAdvent = (d = new Date()) => d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6);

// Malá mapka trasy do karty výpravy: zastávky spojené čárou (prostá válcová projekce).
function mapkaTrasy(kroky) {
  const body = kroky.map((k) => k.bod).filter(Boolean);
  if (body.length < 2) return null;
  const xs = body.map((b) => b[0]);
  const ys = body.map((b) => b[1]);
  const [w, e, so, n] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const meritko = Math.min(56 / Math.max(e - w, 0.01), 32 / Math.max(n - so, 0.01));
  const x = (lng) => 4 + (lng - w) * meritko + (56 - (e - w) * meritko) / 2;
  const y = (lat) => 4 + (n - lat) * meritko + (32 - (n - so) * meritko) / 2;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 64 40');
  svg.setAttribute('class', 'vyprava-mapka');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `<polyline points="${body.map((b) => `${x(b[0]).toFixed(1)},${y(b[1]).toFixed(1)}`).join(' ')}" fill="none" stroke="currentColor" stroke-width="1.4" stroke-dasharray="3 2" stroke-linejoin="round"/>`
    + body.map((b, i) => `<circle cx="${x(b[0]).toFixed(1)}" cy="${y(b[1]).toFixed(1)}" r="${i === 0 || i === body.length - 1 ? 2.6 : 1.7}" fill="${i === 0 ? '#38e07b' : i === body.length - 1 ? '#ffcf5a' : 'currentColor'}"/>`).join('');
  return svg;
}

// Pracovní list k výpravě (F043): zastávky s řádky „Co jsem se tu dozvěděl/a“ a rámeček na obrázek – na A4.
export function htmlListuVypravy(v, qr = '', jmeno = '', datum = '') {
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Výprava: ${esc(v.nazev)}</title><style>
@page{size:A4;margin:12mm}body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#111;margin:0}h1{font-size:24px;margin:0 0 2mm}
.uvod{margin:0 0 5mm;font-size:14px;color:#444}ol{margin:0;padding-left:7mm}li{margin:0 0 3.5mm;font-size:15px;break-inside:avoid}
li b{display:block;margin-bottom:1mm}.cara{display:block;border-bottom:1px solid #888;height:7mm}
.ram{border:1.5px dashed #555;border-radius:3mm;padding:2mm 3mm;height:55mm;font-weight:700;font-size:14px;margin-top:4mm}
.pata{margin-top:4mm;font-size:11px;color:#777}.jmeno{margin:0 0 4mm;border-bottom:1px solid #999;width:75%;padding-bottom:1mm;display:flex;justify-content:space-between;gap:4mm;font-size:14px}
.qr{float:right;width:30mm;margin:0 0 3mm 5mm;text-align:center;font-size:10px;line-height:1.25;color:#555}.qr svg{display:block;width:30mm;height:30mm}</style></head><body>
${qr ? `<div class="qr">${qr}<span>Naskenuj tabletem – výprava se otevře v Glóbu</span></div>` : ''}<h1>${v.ikona || '🧭'} Výprava: ${esc(v.nazev)}</h1><p class="uvod">${esc(v.popis || '')} Ke každé zastávce napiš, co ses tam dozvěděl/a.</p>
<p class="jmeno"><span>Jméno: ${esc(jmeno)}</span><span>Datum: ${esc(datum)}</span></p>
<ol>${v.kroky.map((k) => `<li><b>☐ ${esc(k.nadpis)}</b><span class="cara"></span><span class="cara"></span></li>`).join('')}</ol>
<div class="ram">🖍️ Nakresli, co se ti na výpravě líbilo nejvíc</div>
<p class="pata">Glóbus – atlas světa česky · výpravu najdeš v Objevuj → Výpravy</p></body></html>`;
}

export const VYPRAVY = [
  {
    id: 'karel4', nazev: 'Po stopách Karla IV.', ikona: '👑', popis: 'Český král a římský císař, který postavil Karlův most a založil univerzitu.',
    kroky: [
      { nadpis: 'Pražský hrad', bod: [14.4005, 50.0909], zoom: 15, wiki: 'Karel IV.', text: 'Karel IV. se narodil v Praze roku 1316 a jako dítě se jmenoval Václav. Na Pražském hradě nechal stavět katedrálu svatého Víta.' },
      { nadpis: 'Univerzita', bod: [14.4234, 50.0861], zoom: 16, wiki: 'Univerzita Karlova', text: 'V roce 1348 založil v Praze první univerzitu ve střední Evropě – dnes se jmenuje Univerzita Karlova.' },
      { nadpis: 'Nové Město', bod: [14.4250, 50.0790], zoom: 14, wiki: 'Nové Město (Praha)', text: 'Ve stejném roce založil Nové Město pražské s obrovským Karlovým náměstím.' },
      { nadpis: 'Karlův most', bod: [14.4114, 50.0865], zoom: 16, wiki: 'Karlův most', text: 'Základní kámen kamenného mostu přes Vltavu položili v roce 1357. Most stojí dodnes a říká se mu Karlův.' },
      { nadpis: 'Karlštejn', bod: [14.1883, 49.9393], zoom: 15, wiki: 'Karlštejn', text: 'Hrad Karlštejn nechal postavit, aby v něm byly v bezpečí korunovační klenoty a vzácné památky.' },
      { nadpis: 'Karlovy Vary', bod: [12.8811, 50.2310], zoom: 13, wiki: 'Karlovy Vary', text: 'Podle pověsti objevil horký pramen při honu, když jeho pes pronásledoval jelena. Město nese jeho jméno.' },
      { nadpis: 'Řím', bod: [12.4534, 41.9022], zoom: 11, wiki: 'Svatá říše římská', text: 'V roce 1355 byl v Římě korunován císařem – stal se nejmocnějším panovníkem Evropy.' },
    ],
  },
  {
    id: 'rekordy-cesko', nazev: 'Za českými rekordy', ikona: '🏅', popis: 'Nejvyšší, nejnižší, nejhlubší a největší místa Česka.',
    kroky: [
      { nadpis: 'Sněžka', bod: [15.7399, 50.7360], zoom: 13, wiki: 'Sněžka', text: 'Nejvyšší hora Česka – 1 603 metrů. Za dobrého počasí je z ní vidět až do Polska a na Krkonoše kolem.' },
      { nadpis: 'Hřensko', bod: [14.2306, 50.8736], zoom: 13, wiki: 'Hřensko', text: 'Nejníže položené místo Česka – hladina Labe u Hřenska, jen 115 metrů nad mořem.' },
      { nadpis: 'Macocha', bod: [16.7370, 49.3735], zoom: 14, wiki: 'Macocha', text: 'Propast v Moravském krasu hluboká přes 138 metrů. Na dně teče podzemní říčka Punkva.' },
      { nadpis: 'Hranická propast', bod: [17.7478, 49.5308], zoom: 14, wiki: 'Hranická propast', text: 'Nejhlubší zatopená propast na světě – potápěči a roboti změřili přes 470 metrů a dno pořád nenašli.' },
      { nadpis: 'Lipno', bod: [14.15, 48.66], zoom: 10, wiki: 'Vodní nádrž Lipno', text: 'Největší vodní nádrž Česka. Lidé jí říkají Jihočeské moře.' },
      { nadpis: 'Černé jezero', bod: [13.1821, 49.1806], zoom: 13, wiki: 'Černé jezero', text: 'Největší přírodní jezero Česka na Šumavě – vzniklo po ledovci.' },
      { nadpis: 'Praha', bod: [14.42, 50.08], zoom: 10, wiki: 'Praha', text: 'Největší město Česka s přes milionem obyvatel – a s největším hradním areálem na světě.' },
    ],
  },
  {
    id: 'vynalezci', nazev: 'Za českými vynálezci a vědci', ikona: '💡', popis: 'Hromosvod, lodní šroub, kontaktní čočky i genetika – odkud pocházejí.',
    kroky: [
      { nadpis: 'Komenský', bod: [17.6506, 49.0255], zoom: 12, wiki: 'Jan Amos Komenský', text: 'Jan Amos Komenský, učitel národů, napsal první obrázkovou učebnici pro děti. Pochází z jihovýchodní Moravy.' },
      { nadpis: 'Prokop Diviš', bod: [16.0533, 48.8836], zoom: 13, wiki: 'Prokop Diviš', text: 'Farář Prokop Diviš postavil v Příměticích u Znojma v roce 1754 bleskosvod – zařízení, které chrání před bleskem.' },
      { nadpis: 'Josef Ressel', bod: [15.7951, 49.9511], zoom: 13, wiki: 'Josef Ressel', text: 'Josef Ressel z Chrudimi vynalezl lodní šroub, který pohání lodě dodnes.' },
      { nadpis: 'Gregor Mendel', bod: [16.5937, 49.1913], zoom: 15, wiki: 'Gregor Johann Mendel', text: 'V brněnském klášteře zkoumal Gregor Mendel hrách a objevil, jak se vlastnosti dědí z rodičů na děti. Je otcem genetiky.' },
      { nadpis: 'Viktor Kaplan', bod: [16.6068, 49.2265], zoom: 13, wiki: 'Viktor Kaplan', text: 'V Brně vymyslel Viktor Kaplan vodní turbínu, která vyrábí elektřinu v přehradách po celém světě.' },
      { nadpis: 'Jaroslav Heyrovský', bod: [14.4227, 50.0745], zoom: 14, wiki: 'Jaroslav Heyrovský', text: 'Pražský chemik Jaroslav Heyrovský vynalezl polarograf a v roce 1959 dostal Nobelovu cenu.' },
      { nadpis: 'Otto Wichterle', bod: [14.3700, 50.0950], zoom: 13, wiki: 'Otto Wichterle', text: 'Otto Wichterle vynalezl měkké kontaktní čočky – první vyrobil doma na stavebnici Merkur.' },
    ],
  },
  {
    id: 'hanzelka', nazev: 'Hanzelka a Zikmund Afrikou', ikona: '🚙', popis: 'Dva čeští cestovatelé projeli v letech 1947–1950 tatrovkou celou Afriku.',
    kroky: [
      { nadpis: 'Start v Praze', bod: [14.42, 50.09], zoom: 9, wiki: 'Jiří Hanzelka', text: 'Jiří Hanzelka a Miroslav Zikmund vyrazili v dubnu 1947 ze Zlína a Prahy ve stříbrné Tatře 87. Chtěli ukázat svět a dokázat, že české auto vydrží všechno.' },
      { nadpis: 'Přes Středomoří do Tunisu', bod: [10.18, 36.8], zoom: 7, wiki: 'Tunis', text: 'Přes Itálii a Středozemní moře se dostali do Tunisu – a do Afriky.' },
      { nadpis: 'Poušť v Libyi', bod: [20, 30], zoom: 5, wiki: 'Libyjská poušť', text: 'Projeli pouští Libye po stopách války – v písku ještě ležely tanky a miny.' },
      { nadpis: 'Pyramidy v Egyptě', bod: [31.13, 29.98], zoom: 10, wiki: 'Gízská nekropole', text: 'V Egyptě vyjeli tatrovkou až k pyramidám v Gíze.' },
      { nadpis: 'Súdán a Etiopie', bod: [38.75, 9.03], zoom: 6, wiki: 'Addis Abeba', text: 'Přes Súdán a hory Etiopie pokračovali na jih. Cesty byly rozbité a mosty často chyběly.' },
      { nadpis: 'Kilimandžáro', bod: [37.355, -3.066], zoom: 8, wiki: 'Kilimandžáro', text: 'V Tanzanii natáčeli zvířata savany pod Kilimandžárem – jejich filmy pak viděly miliony lidí.' },
      { nadpis: 'Viktoriiny vodopády', bod: [25.857, -17.925], zoom: 11, wiki: 'Viktoriiny vodopády', text: 'Na řece Zambezi fotografovali Viktoriiny vodopády.' },
      { nadpis: 'Kapské Město', bod: [18.42, -33.92], zoom: 9, wiki: 'Kapské Město', text: 'Na jihu Afriky dojeli do Kapského Města. Pak se nalodili a pokračovali do Jižní Ameriky. Napsali o cestě knihy, které čte celé Česko.' },
    ],
  },
  {
    id: 'unesco-cesko', nazev: 'Česko UNESCO', ikona: '🏛️', popis: 'Nejvzácnější místa Česka zapsaná na seznam světového dědictví.',
    kroky: [
      { nadpis: 'Praha', bod: [14.4205, 50.0875], zoom: 13, wiki: 'Pražská památková rezervace', text: 'Historické centrum Prahy – Pražský hrad, Karlův most, Staroměstské náměstí s orlojem.' },
      { nadpis: 'Kutná Hora', bod: [15.268, 49.9485], zoom: 14, wiki: 'Chrám svaté Barbory', text: 'Město stříbra s chrámem svaté Barbory a kostnicí v Sedlci.' },
      { nadpis: 'Litomyšl', bod: [16.312, 49.869], zoom: 15, wiki: 'Zámek Litomyšl', text: 'Renesanční zámek se sgrafity – v pivovaru se tu narodil Bedřich Smetana.' },
      { nadpis: 'Telč', bod: [15.4535, 49.1841], zoom: 15, wiki: 'Telč', text: 'Náměstí s barevnými renesančními domy s podloubím.' },
      { nadpis: 'Třebíč', bod: [15.8775, 49.2156], zoom: 14, wiki: 'Židovská čtvrť v Třebíči', text: 'Židovská čtvrť a bazilika svatého Prokopa.' },
      { nadpis: 'Zelená hora', bod: [15.9612, 49.5803], zoom: 15, wiki: 'Kostel svatého Jana Nepomuckého (Žďár nad Sázavou)', text: 'Poutní kostel ve tvaru hvězdy od Jana Blažeje Santiniho.' },
      { nadpis: 'Lednicko-valtický areál', bod: [16.805, 48.8], zoom: 11, wiki: 'Lednicko-valtický areál', text: 'Obří zahrada se zámky, minaretem a rybníky – kdysi jedna velká krajinná zahrada Lichtenštejnů.' },
      { nadpis: 'Vila Tugendhat', bod: [16.616, 49.207], zoom: 15, wiki: 'Vila Tugendhat', text: 'Moderní vila v Brně z roku 1930 s pohyblivou skleněnou stěnou.' },
      { nadpis: 'Kroměříž', bod: [17.394, 49.299], zoom: 14, wiki: 'Arcibiskupský zámek Kroměříž', text: 'Arcibiskupský zámek a Květná zahrada s rotundou.' },
      { nadpis: 'Olomouc', bod: [17.251, 49.594], zoom: 15, wiki: 'Sloup Nejsvětější Trojice', text: 'Sloup Nejsvětější Trojice – nejvyšší barokní sousoší ve střední Evropě.' },
      { nadpis: 'Holašovice', bod: [14.27, 48.9692], zoom: 15, wiki: 'Holašovice', text: 'Vesnice s domy v selském baroku – jako z pohádky.' },
      { nadpis: 'Český Krumlov', bod: [14.3152, 48.811], zoom: 14, wiki: 'Český Krumlov', text: 'Zámek nad Vltavou a středověké uličky.' },
      { nadpis: 'Krušnohoří', bod: [12.84, 50.42], zoom: 9, wiki: 'Hornický region Erzgebirge/Krušnohoří', text: 'Hornický kraj, kde se kdysi těžilo stříbro, cín a uran.' },
      { nadpis: 'Kladruby nad Labem', bod: [15.483, 50.06], zoom: 12, wiki: 'Národní hřebčín Kladruby nad Labem', text: 'Krajina pro chov ceremoniálních kočárových koní – starokladrubáků.' },
      { nadpis: 'Žatec', bod: [13.546, 50.327], zoom: 13, wiki: 'Žatec', text: 'Město chmele – chmel ze Žatecka se vozí do celého světa.' },
      { nadpis: 'Karlovy Vary', bod: [12.882, 50.226], zoom: 13, wiki: 'Karlovy Vary', text: 'Lázně s horkými prameny – Vřídlo stříká až 12 metrů vysoko.' },
    ],
  },
  {
    id: 'hranice', nazev: 'Kolem Česka po hranicích', ikona: '🧭', popis: 'Nejzápadnější, nejsevernější, nejvýchodnější a nejjižnější místo Česka.',
    kroky: [
      { nadpis: 'Aš – nejzápadnější cíp', bod: [12.09, 50.25], zoom: 10, wiki: 'Ašský výběžek', text: 'Ašský výběžek je nejzápadnější část Česka – na tři strany je obklopený Německem.' },
      { nadpis: 'Hřensko – nejnižší místo', bod: [14.24, 50.87], zoom: 12, wiki: 'Hřensko', text: 'Labe u Hřenska je nejníž položené místo Česka – jen 115 m nad mořem. Odtud řeka teče do Německa.' },
      { nadpis: 'Lobendava – nejsevernější', bod: [14.32, 51.06], zoom: 11, wiki: 'Lobendava', text: 'U Lobendavy ve Šluknovském výběžku je nejsevernější bod Česka.' },
      { nadpis: 'Sněžka – nejvyšší hora', bod: [15.74, 50.736], zoom: 12, wiki: 'Sněžka', text: 'Na Sněžce (1 603 m) se dá stát jednou nohou v Česku a druhou v Polsku.' },
      { nadpis: 'Králický Sněžník – tři moře', bod: [16.85, 50.207], zoom: 11, wiki: 'Králický Sněžník', text: 'Na Králickém Sněžníku je rozvodí tří moří – Severního, Baltského a Černého.' },
      { nadpis: 'Bukovec – nejvýchodnější', bod: [18.86, 49.55], zoom: 11, wiki: 'Bukovec (okres Frýdek-Místek)', text: 'Obec Bukovec u Jablunkova je nejvýchodnější místo Česka, u hranice s Polskem a Slovenskem.' },
      { nadpis: 'Soutok Moravy a Dyje', bod: [16.94, 48.62], zoom: 11, wiki: 'Morava (řeka)', text: 'Na soutoku se stýkají hranice Česka, Slovenska a Rakouska. Lužní lesy tu bývají zaplavené.' },
      { nadpis: 'Vyšší Brod – nejjižnější', bod: [14.33, 48.55], zoom: 11, wiki: 'Vyšší Brod', text: 'Nejjižnější bod Česka je u Studánek nedaleko Vyššího Brodu na Šumavě.' },
      { nadpis: 'Zpátky uprostřed', bod: [15.34, 49.74], zoom: 7, wiki: 'Česko', text: 'Hranice Česka měří přes 2 200 km. Uprostřed země leží – podle toho, jak se počítá – nedaleko Číhoště na Vysočině.' },
    ],
  },
  {
    id: 'safari', nazev: 'Safari v Africe', ikona: '🦒', popis: 'Savany, sopky a vodopády východní a jižní Afriky – za lvy, slony a pakoni.',
    kroky: [
      { nadpis: 'Serengeti', bod: [34.83, -2.33], zoom: 8, wiki: 'Serengeti', text: 'Serengeti v Tanzanii je obrovská travnatá savana. Žijí tu lvi, gepardi, žirafy a zebry – a každý rok tudy táhnou dva miliony pakoňů.' },
      { nadpis: 'Kráter Ngorongoro', bod: [35.58, -3.17], zoom: 10, wiki: 'Ngorongoro', text: 'Ngorongoro je obří kráter vyhaslé sopky. Na jeho dně žije přes 25 tisíc zvířat, jako v ohradě, kterou postavila příroda.' },
      { nadpis: 'Kilimandžáro', bod: [37.355, -3.066], zoom: 9, wiki: 'Kilimandžáro', text: 'Nejvyšší hora Afriky (5 895 m) má na vrcholu sníh, přestože leží skoro na rovníku.' },
      { nadpis: 'Masai Mara', bod: [35.1, -1.5], zoom: 8.5, wiki: 'Masai Mara', text: 'V Keni pokračuje Serengeti jako rezervace Masai Mara. Pakoně tu v létě přebíhají řeku Mara plnou krokodýlů.' },
      { nadpis: 'Delta Okavanga', bod: [22.9, -19.3], zoom: 8, wiki: 'Okavango', text: 'Řeka Okavango v Botswaně nedoteče do moře – rozlije se do pouště Kalahari a vytvoří ráj pro slony, hrochy a ptáky.' },
      { nadpis: 'Viktoriiny vodopády', bod: [25.857, -17.925], zoom: 12, wiki: 'Viktoriiny vodopády', text: 'Řeka Zambezi padá do soutěsky přes 100 metrů hluboko. Místní jim říkají Hřmící kouř – vodní tříšť je vidět z dálky.' },
      { nadpis: 'Krugerův národní park', bod: [31.5, -24], zoom: 8, wiki: 'Krugerův národní park', text: 'V Krugerově parku v Jihoafrické republice se dá potkat „velká pětka“: lev, levhart, slon, nosorožec a buvol.' },
    ],
  },
  {
    id: 'amazonie', nazev: 'Amazonským pralesem', ikona: '🦜', popis: 'Po největší řece světa od oceánu až k prameni v Andách.',
    kroky: [
      { nadpis: 'Ústí Amazonky', bod: [-49.5, -0.5], zoom: 7, wiki: 'Amazonka', text: 'Amazonka vlévá do Atlantského oceánu tolik vody, že je moře sladké ještě daleko od pobřeží. Je to nejvodnatější řeka světa.' },
      { nadpis: 'Setkání vod u Manausu', bod: [-59.9, -3.13], zoom: 10.5, wiki: 'Encontro das Águas', text: 'U města Manaus se slévá černá řeka Rio Negro se světlou Solimões. Kilometry tečou vedle sebe a nemíchají se.' },
      { nadpis: 'Deštný prales', bod: [-63, -4], zoom: 7, wiki: 'Amazonský deštný prales', text: 'Amazonský prales je největší deštný prales světa. Žije tu desetina všech druhů zvířat a rostlin – mnohé ještě nikdo nepojmenoval.' },
      { nadpis: 'Iquitos', bod: [-73.25, -3.75], zoom: 10, wiki: 'Iquitos', text: 'Iquitos v Peru je největší město na světě, kam nevede žádná silnice. Dostanete se sem jen lodí nebo letadlem.' },
      { nadpis: 'Pramen v Andách', bod: [-71.69, -15.52], zoom: 9, wiki: 'Amazonka', text: 'Amazonka pramení vysoko v peruánských Andách, jen asi 150 km od Tichého oceánu – a teče přes celý světadíl až do Atlantiku.' },
    ],
  },
  {
    id: 'antarktida', nazev: 'Výprava do Antarktidy', ikona: '🐧', popis: 'Za tučňáky, k české polární stanici a až na jižní pól.',
    kroky: [
      { nadpis: 'Ushuaia', bod: [-68.3, -54.8], zoom: 10, wiki: 'Ushuaia', text: 'Ushuaia v Argentině je nejjižnější město světa. Odtud vyplouvají lodě do Antarktidy.' },
      { nadpis: 'Drakeův průliv', bod: [-63, -58], zoom: 5, wiki: 'Drakeův průliv', text: 'Mezi Jižní Amerikou a Antarktidou je nejbouřlivější moře světa. Vlny tu bývají vysoké jako dům.' },
      { nadpis: 'Tučňáci', bod: [-62.5, -64.5], zoom: 7, wiki: 'Antarktický poloostrov', text: 'Na Antarktickém poloostrově žijí kolonie tučňáků oslích a uzdičkových. Na souši chodí nemotorně, ale ve vodě jsou rychlí jako šipka.' },
      { nadpis: 'Česká stanice Mendel', bod: [-57.88, -63.8], zoom: 9, wiki: 'Mendelova polární stanice', text: 'Na ostrově Jamese Rosse stojí česká polární stanice Johanna Gregora Mendela. Čeští vědci tu v létě zkoumají ledovce, horniny i lišejníky.' },
      { nadpis: 'Rossův šelfový ledovec', bod: [175, -81], zoom: 5, wiki: 'Rossův šelfový ledovec', text: 'Obrovská plovoucí ledová deska velká jako Francie. Na okraji je ledová stěna vysoká až 50 metrů.' },
      { nadpis: 'Stanice Vostok', bod: [106.8, -78.46], zoom: 6, wiki: 'Vostok (polární stanice)', text: 'U ruské stanice Vostok naměřili nejnižší teplotu na Zemi: −89,2 °C. Pod ledem je tu ukryté obří jezero.' },
      { nadpis: 'Jižní pól', bod: [0, -89.99], zoom: 4, wiki: 'Jižní pól', text: 'Jižní pól. Odsud vedou všechny směry na sever! Stojí tu americká stanice Amundsen–Scott a led pod ní je silný skoro 3 km.' },
    ],
  },
  {
    id: 'hedvabna', nazev: 'Hedvábná stezka', ikona: '🐫', popis: 'Po staré obchodní cestě z Číny přes pouště a oázy až do Benátek.',
    kroky: [
      { nadpis: 'Si-an', bod: [108.94, 34.34], zoom: 9, wiki: 'Terakotová armáda', text: 'Odsud, ze starého hlavního města Číny, vyrážely karavany s hedvábím. Nedaleko je Terakotová armáda – tisíce hliněných vojáků.' },
      { nadpis: 'Tun-chuang', bod: [94.66, 40.14], zoom: 9, wiki: 'Mo-kao', text: 'Oáza na okraji pouště Gobi. V jeskyních Mo-kao jsou stovky maleb a soch – a našla se tu nejstarší tištěná kniha na světě.' },
      { nadpis: 'Kašgar', bod: [75.99, 39.47], zoom: 10, wiki: 'Kašgar', text: 'Kašgar je oáza mezi horami Pamíru a pouští Taklamakan. Na jeho trhu se obchoduje už dva tisíce let.' },
      { nadpis: 'Samarkand', bod: [66.97, 39.65], zoom: 12, wiki: 'Samarkand', text: 'Samarkand v Uzbekistánu má náměstí Registán s modrými mozaikami. Byl to jeden z nejbohatších obchodních měst stezky.' },
      { nadpis: 'Buchara', bod: [64.42, 39.77], zoom: 12, wiki: 'Buchara', text: 'Buchara má staré kryté bazary, kde se dodnes prodává koření, koberce a látky – jako za časů karavan.' },
      { nadpis: 'Isfahán', bod: [51.67, 32.66], zoom: 11, wiki: 'Isfahán', text: 'Perské město Isfahán má jedno z největších náměstí světa. Říkalo se o něm „Isfahán je půl světa“.' },
      { nadpis: 'Konstantinopol', bod: [28.98, 41.01], zoom: 11, wiki: 'Istanbul', text: 'Dnešní Istanbul leží na dvou světadílech – v Evropě i v Asii. Zboží ze stezky tu přeplouvalo do Evropy.' },
      { nadpis: 'Benátky', bod: [12.33, 45.44], zoom: 12, wiki: 'Marco Polo', text: 'Z Benátek vyrazil kupec Marco Polo do Číny a vyprávěl Evropanům o jejích divech. Hedvábí, papír a koření putovaly opačně.' },
    ],
  },
  {
    id: 'japonsko', nazev: 'Cesta po Japonsku', ikona: '🗾', popis: 'Velkoměsto Tokio, hora Fudži, chrámy Kjóta a ostrovy od sněhu po korály.',
    kroky: [
      { nadpis: 'Tokio', bod: [139.7005, 35.6595], zoom: 13, wiki: 'Tokio', text: 'Tokio je jedno z největších měst světa – i s okolím v něm žije přes 30 milionů lidí. Na křižovatce Šibuja přejde ulici najednou tisíc lidí.' },
      { nadpis: 'Hora Fudži', bod: [138.7275, 35.3606], zoom: 10, wiki: 'Fudži', text: 'Sopka Fudži (3 776 m) je symbol Japonska. V létě na ni vystoupají tisíce lidí, aby z vrcholu viděli východ Slunce.' },
      { nadpis: 'Kjóto', bod: [135.7292, 35.0394], zoom: 13, wiki: 'Kinkakudži', text: 'Kjóto bylo hlavním městem tisíc let. Zlatý pavilon Kinkakudži se zrcadlí v jezírku plném kaprů.' },
      { nadpis: 'Nara', bod: [135.843, 34.685], zoom: 13, wiki: 'Nara', text: 'V parku v Naře se volně procházejí jeleni – a umějí se uklonit, když od lidí chtějí sušenku.' },
      { nadpis: 'Mijadžima', bod: [132.3196, 34.2961], zoom: 13, wiki: 'Icukušima', text: 'Červená brána torii stojí přímo v moři. Při odlivu se k ní dá dojít suchou nohou, při přílivu jako by plavala.' },
      { nadpis: 'Hokkaidó', bod: [141.35, 43.06], zoom: 10, wiki: 'Sapporo', text: 'Na severním ostrově Hokkaidó padá spousta sněhu. V Sapporu se každou zimu staví obří sochy ze sněhu a ledu.' },
      { nadpis: 'Okinawa', bod: [127.68, 26.21], zoom: 9, wiki: 'Okinawa', text: 'Na jihu leží teplé ostrovy Okinawa s korály a bílými plážemi. Lidé se tu dožívají nejvyššího věku na světě.' },
    ],
  },
  {
    id: 'nil', nazev: 'Po Nilu od pramene k moři', ikona: '🐊', popis: 'Nejdelší řekou Afriky: od Viktoriina jezera přes chrámy faraonů a pyramidy až do delty u Středozemního moře.',
    kroky: [
      { nadpis: 'Viktoriino jezero', bod: [33.2042, 0.4244], zoom: 9, wiki: 'Viktoriino jezero', text: 'Bílý Nil vytéká z Viktoriina jezera u města Džindža v Ugandě. Viktoriino jezero je největší jezero Afriky – je skoro tak velké jako celé Česko.' },
      { nadpis: 'Chartúm – soutok dvou Nilů', bod: [32.5104, 15.6197], zoom: 11, wiki: 'Chartúm', text: 'V Chartúmu, hlavním městě Súdánu, se Bílý Nil setkává s Modrým Nilem, který přitéká z hor Etiopie. Na soutoku chvíli tečou vedle sebe dvě řeky různé barvy.' },
      { nadpis: 'Abú Simbel', bod: [31.6258, 22.3372], zoom: 13, wiki: 'Abú Simbel', text: 'Chrámy v Abú Simbel nechal vytesat do skály faraon Ramesse II. Když se stavěla velká přehrada, chrámy rozřezali na bloky a postavili je o kus výš, aby je nezatopila voda.' },
      { nadpis: 'Asuánská přehrada', bod: [32.8775, 23.9706], zoom: 10, wiki: 'Asuánská přehrada', text: 'Velká Asuánská přehrada zadržuje Násirovo jezero, jedno z největších umělých jezer světa. Chrání Egypt před povodněmi a vyrábí elektřinu.' },
      { nadpis: 'Údolí králů u Luxoru', bod: [32.6014, 25.7402], zoom: 13, wiki: 'Údolí králů', text: 'Ve skalách Údolí králů jsou ukryté hrobky faraonů. Nejslavnější je hrobka Tutanchamona – v roce 1922 ji objevil Howard Carter a byla plná zlata.' },
      { nadpis: 'Pyramidy v Gíze', bod: [31.1342, 29.9792], zoom: 13, wiki: 'Gízská nekropole', text: 'Pyramidy v Gíze stojí na okraji Káhiry přes 4 500 let. Hlídá je Velká sfinga – obří lev s lidskou hlavou.' },
      { nadpis: 'Delta a Alexandrie', bod: [29.9187, 31.2001], zoom: 8, wiki: 'Alexandrie', text: 'Před mořem se Nil rozdělí do mnoha ramen a vznikne delta – trojúhelník jako řecké písmeno Δ. Na jejím okraji leží Alexandrie, kde kdysi stál slavný maják, jeden ze sedmi divů světa.' },
    ],
  },
  {
    id: 'labe', nazev: 'Po Labi od pramene k moři', ikona: '⛵', popis: 'Z krkonošské louky přes Hradec Králové, Mělník a Hřensko až do Hamburku a Severního moře – 1 094 km.',
    kroky: [
      { nadpis: 'Pramen Labe', bod: [15.5395, 50.7752], zoom: 12, wiki: 'Pramen Labe', reka: 'Labe', text: 'Labe pramení v Krkonoších na Labské louce ve výšce asi 1 386 metrů. U pramene je kamenná studánka a zeď se znaky měst, kterými řeka protéká.' },
      { nadpis: 'Špindlerův Mlýn', bod: [15.6093, 50.7259], zoom: 12, wiki: 'Špindlerův Mlýn', reka: 'Labe', text: 'Mladé Labe tu teče jako horská bystřina mezi kameny. Špindlerův Mlýn je známé horské středisko – v zimě se tu lyžuje.' },
      { nadpis: 'Hradec Králové', bod: [15.8328, 50.2092], zoom: 11, wiki: 'Hradec Králové', reka: 'Labe', text: 'V Hradci Králové se do Labe vlévá Orlice. Labe je odsud už široká nížinná řeka, která se pomalu klikatí polabskou krajinou.' },
      { nadpis: 'Pardubice a Kolín', bod: [15.5, 50.03], zoom: 9, wiki: 'Polabí', reka: 'Labe', text: 'Kolem Pardubic a Kolína teče Labe úrodnou nížinou – Polabím. Pěstuje se tu obilí, řepa i zelenina.' },
      { nadpis: 'Mělník – soutok s Vltavou', bod: [14.4747, 50.3505], zoom: 12, wiki: 'Mělník', reka: 'Labe', text: 'Pod zámkem v Mělníku se do Labe vlévá Vltava. Zajímavost: Vltava tu má víc vody než Labe – a přesto se dál řeka jmenuje Labe.' },
      { nadpis: 'Ústí nad Labem a Střekov', bod: [14.0459, 50.6463], zoom: 12, wiki: 'Střekov (hrad)', reka: 'Labe', text: 'Labe se prodírá hlubokým údolím Českého středohoří. Nad řekou u Ústí stojí na skále hrad Střekov.' },
      { nadpis: 'Hřensko – Labe opouští Česko', bod: [14.2453, 50.8747], zoom: 12, wiki: 'Hřensko', reka: 'Labe', text: 'U Hřenska Labe opouští Česko. Hladina je tu nejníže položeným místem celé republiky. Kolem jsou pískovcové skály Českého Švýcarska.' },
      { nadpis: 'Drážďany', bod: [13.7373, 51.0504], zoom: 11, wiki: 'Drážďany', reka: 'Labe', text: 'V Německu se Labe jmenuje Elbe. V Drážďanech teče kolem krásných barokních staveb – městu se proto říká Florencie na Labi.' },
      { nadpis: 'Hamburk', bod: [9.9937, 53.5511], zoom: 10, wiki: 'Hamburk', reka: 'Labe', text: 'Hamburk je jeden z největších přístavů Evropy. Velké námořní lodě sem připlouvají po Labi až od moře.' },
      { nadpis: 'Severní moře', bod: [8.7, 53.87], zoom: 8, wiki: 'Severní moře', reka: 'Labe', text: 'U Cuxhavenu se Labe vlévá do Severního moře. Za cestu od pramene urazilo 1 094 kilometrů – a voda z Krkonoš je teď v moři!' },
    ],
  },
  {
    id: 'krkonose', nazev: 'Krkonoše ve 3D', ikona: '🏔️', vrstvy: ['teren'], popis: 'Nejvyšší hory Česka – Sněžka, Luční bouda, pramen Labe, Labský důl a Krakonošova říše.',
    kroky: [
      { nadpis: 'Sněžka', bod: [15.7398, 50.736], zoom: 13, pitch: 65, bearing: 200, wiki: 'Sněžka', text: 'Sněžka (1 603 m) je nejvyšší hora Česka. Po vrcholu vede hranice s Polskem, stojí tu poštovna a moderní kruhová bouda. Nahoru se dá vyjet i lanovkou z Pece pod Sněžkou.' },
      { nadpis: 'Obří důl', bod: [15.714, 50.7365], zoom: 13, pitch: 65, bearing: 340, wiki: 'Obří důl', text: 'Pod Sněžkou leží Obří důl – hluboké údolí, které vyhloubil ledovec v době ledové. Teče jím řeka Úpa a v zimě tu padají laviny.' },
      { nadpis: 'Luční bouda', bod: [15.6969, 50.7348], zoom: 13.5, pitch: 60, bearing: 120, wiki: 'Luční bouda', text: 'Luční bouda je nejvýš položená horská chata v Česku a jedna z nejstarších v Krkonoších. V zimě ji někdy skoro zavalí sníh.' },
      { nadpis: 'Pramen Labe', bod: [15.5395, 50.7752], zoom: 13.5, pitch: 55, bearing: 60, wiki: 'Pramen Labe', reka: 'Labe', text: 'Na Labské louce pramení Labe – řeka, která teče přes Česko a Německo až do Severního moře. U studánky je zeď se znaky měst, kterými Labe protéká.' },
      { nadpis: 'Labský vodopád a Labský důl', bod: [15.5481, 50.7727], zoom: 13.5, pitch: 70, bearing: 120, wiki: 'Labský vodopád', reka: 'Labe', text: 'Mladé Labe tu padá asi 50 metrů dolů do Labského dolu – dalšího údolí po ledovci. Na skále nad vodopádem stojí velká Labská bouda.' },
      { nadpis: 'Špindlerův Mlýn', bod: [15.6093, 50.7259], zoom: 13, pitch: 55, bearing: 300, wiki: 'Špindlerův Mlýn', text: 'Horské městečko v údolí Labe je známé lyžováním. V létě se odsud chodí na túry k pramenu Labe i na Sněžku.' },
      { nadpis: 'Krakonošova říše', bod: [15.6094, 50.627], zoom: 11.5, pitch: 50, bearing: 20, wiki: 'Krkonošský národní park', text: 'Krkonoše jsou národní park – žije tu třeba tetřívek a rostou vzácné horské rostliny. Podle pověsti tu vládne vousatý vládce hor Krakonoš, který pomáhá dobrým lidem a trestá zlé.' },
    ],
  },
  {
    id: 'ceske-svycarsko', nazev: 'České Švýcarsko', ikona: '🪨', vrstvy: ['teren'], popis: 'Pískovcové skály, Pravčická brána, soutěsky Kamenice a nejnižší místo Česka u Hřenska.',
    kroky: [
      { nadpis: 'Hřensko', bod: [14.2453, 50.8747], zoom: 14, pitch: 55, bearing: 60, wiki: 'Hřensko', reka: 'Labe', text: 'Vesnička Hřensko leží v soutěsce u Labe. Je tu nejnižší místo Česka – hladina Labe jen asi 115 metrů nad mořem.' },
      { nadpis: 'Pravčická brána', bod: [14.2817, 50.8845], zoom: 15, pitch: 65, bearing: 30, wiki: 'Pravčická brána', text: 'Pravčická brána je největší přírodní skalní brána v Evropě – oblouk je široký přes 26 metrů. Na bránu se nesmí, aby se kámen nepoškodil.' },
      { nadpis: 'Soutěsky Kamenice', bod: [14.301, 50.856], zoom: 14.5, pitch: 60, bearing: 300, wiki: 'Soutěsky Kamenice', text: 'V Edmundově a Divoké soutěsce se jezdí na loďkách mezi skalami. Převozník cestou vypráví a ukáže i malý vodopád.' },
      { nadpis: 'Jetřichovické vyhlídky', bod: [14.3936, 50.8614], zoom: 14, pitch: 60, bearing: 200, wiki: 'Jetřichovice', text: 'Nad Jetřichovicemi jsou na skalách vyhlídky s dřevěnými altánky – třeba Mariina vyhlídka. Je odsud vidět daleko přes lesy a skalní města.' },
      { nadpis: 'Děčínský Sněžník', bod: [14.1083, 50.7914], zoom: 13, pitch: 55, bearing: 90, wiki: 'Děčínský Sněžník', text: 'Děčínský Sněžník (723 m) je nejvyšší stolová hora Česka – nahoře je rovná plošina a kamenná rozhledna.' },
      { nadpis: 'Národní park', bod: [14.35, 50.87], zoom: 11, pitch: 45, bearing: 0, wiki: 'Národní park České Švýcarsko', text: 'České Švýcarsko je národním parkem od roku 2000. Za hranicí na něj navazuje Saské Švýcarsko – skalní města pokračují i v Německu.' },
    ],
  },
  {
    id: 'jizni-morava', nazev: 'Jižní Morava', ikona: '🏰', popis: 'Mikulov, Pálava, Věstonická venuše, zámky Lednice a Valtice a údolí Dyje v Podyjí.',
    kroky: [
      { nadpis: 'Mikulov', bod: [16.6378, 48.8056], zoom: 13, wiki: 'Mikulov', text: 'Nad Mikulovem se tyčí zámek a Svatý kopeček s kapličkou. Z kopečku je vidět až na Pálavu a do Rakouska.' },
      { nadpis: 'Pálava', bod: [16.6503, 48.8664], zoom: 12.5, wiki: 'Pálava', text: 'Pálava jsou vápencové kopce, které vystupují z roviny jako ostrov. Nejvyšší je Děvín (550 m). Rostou tu vzácné rostliny, které mají rády teplo.' },
      { nadpis: 'Dolní Věstonice', bod: [16.6435, 48.8885], zoom: 13, wiki: 'Věstonická venuše', text: 'Pod Pálavou našli archeologové Věstonickou venuši – sošku z pálené hlíny, starou přes 25 000 let. Patří k nejstarším keramickým soškám na světě.' },
      { nadpis: 'Zámek Lednice', bod: [16.8048, 48.7999], zoom: 14, wiki: 'Lednice (zámek)', text: 'Zámek Lednice vypadá jako z pohádky – je postavený ve stylu anglické gotiky. V parku je velký skleník s tropickými rostlinami.' },
      { nadpis: 'Minaret', bod: [16.7944, 48.8122], zoom: 15, wiki: 'Minaret (Lednicko-valtický areál)', text: 'V lednickém parku stojí Minaret – vyhlídková věž vysoká přes 60 metrů. Vypadá jako věž u mešity, ale mešita to nikdy nebyla.' },
      { nadpis: 'Zámek Valtice', bod: [16.7556, 48.7408], zoom: 14, wiki: 'Valtice (zámek)', text: 'Zámek Valtice patřil Lichtenštejnům. Celý Lednicko-valtický areál s parky, rybníky a stavbami je zapsaný v UNESCO.' },
      { nadpis: 'Podyjí', bod: [15.95, 48.83], zoom: 11.5, wiki: 'Národní park Podyjí', reka: 'Dyje', text: 'Řeka Dyje se tu zařízla do hlubokého údolí. Podyjí je nejmenší národní park v Česku – na rakouské straně pokračuje jako Thayatal.' },
    ],
  },
  {
    id: 'sumava', nazev: 'Šumava ve 3D', ikona: '🌲', vrstvy: ['teren'], popis: 'Pralesy, ledovcová jezera, rašeliniště a pramen Vltavy – zelená střecha Evropy.',
    kroky: [
      { nadpis: 'Boubínský prales', bod: [13.815, 48.978], zoom: 13, pitch: 60, bearing: 30, wiki: 'Boubínský prales', text: 'Boubínský prales je jeden z nejstarších chráněných lesů v Evropě – chrání se už od roku 1858. Stromy tu nikdo nekácí, a tak tu rostou obří jedle a smrky.' },
      { nadpis: 'Pramen Vltavy', bod: [13.5672, 48.9719], zoom: 13, pitch: 55, bearing: 120, wiki: 'Vltava', reka: 'Vltava', text: 'Na úbočí Černé hory nedaleko Kvildy pramení Vltava – nejdelší česká řeka. Odsud teče přes Český Krumlov a Prahu až do Labe.' },
      { nadpis: 'Jezerní slať', bod: [13.585, 49.033], zoom: 13.5, pitch: 50, bearing: 0, wiki: 'Jezerní slať', text: 'Jezerní slať je rašeliniště – houbovitá mokřina z mechů. Je to jedno z nejchladnějších míst Česka: v zimě tu mrzne i přes −40 °C.' },
      { nadpis: 'Černé jezero', bod: [13.1817, 49.1806], zoom: 14, pitch: 65, bearing: 200, wiki: 'Černé jezero', text: 'Černé jezero je největší a nejhlubší přírodní jezero v Česku – hluboké skoro 40 metrů. Vyhloubil ho ledovec v době ledové.' },
      { nadpis: 'Plešné jezero', bod: [13.8667, 48.7767], zoom: 14, pitch: 65, bearing: 330, wiki: 'Plešné jezero', text: 'Plešné jezero leží pod strmou skalní stěnou. I ono vzniklo v době ledové, když ledovec vyhloubil v horách jámu.' },
      { nadpis: 'Lipno', bod: [14.17, 48.64], zoom: 11, pitch: 45, bearing: 0, wiki: 'Vodní nádrž Lipno', reka: 'Vltava', text: 'Lipno je největší přehradní nádrž v Česku – říká se mu Jihočeské moře. V létě se tu koupe a jezdí na lodích, v zimě se po zamrzlé hladině bruslí.' },
    ],
  },
  {
    id: 'beskydy', nazev: 'Beskydy a Valašsko', ikona: '🐑', vrstvy: ['teren'], popis: 'Pustevny, Radhošť a Radegast, Lysá hora, valašská dědina v Rožnově, Štramberk a Hukvaldy.',
    kroky: [
      { nadpis: 'Pustevny', bod: [18.2673, 49.4893], zoom: 14, pitch: 60, bearing: 240, wiki: 'Pustevny', text: 'Na Pustevnách stojí dřevěné chaty ve valašském stylu, které navrhl architekt Dušan Jurkovič. Odsud vede hřebenovka na Radhošť.' },
      { nadpis: 'Radhošť', bod: [18.2189, 49.4925], zoom: 13.5, pitch: 60, bearing: 90, wiki: 'Radhošť', text: 'Na Radhošti (1 129 m) stojí dřevěná kaple. Podle pověsti tu staří Slované uctívali boha Radegasta – jeho socha stojí na hřebeni u cesty.' },
      { nadpis: 'Lysá hora', bod: [18.4475, 49.5458], zoom: 13, pitch: 60, bearing: 180, wiki: 'Lysá hora', text: 'Lysá hora (1 323 m) je nejvyšší hora Moravskoslezských Beskyd a jedno z nejdeštivějších míst Česka – spadne tu za rok nejvíc vody.' },
      { nadpis: 'Valašská dědina', bod: [18.1456, 49.4595], zoom: 15, wiki: 'Valašské muzeum v přírodě', text: 'V Rožnově pod Radhoštěm je muzeum v přírodě – celá valašská dědina s dřevěnými chalupami, kostelem a mlýnem. Uvidíš, jak se tu dřív žilo.' },
      { nadpis: 'Štramberk', bod: [18.1172, 49.5864], zoom: 14.5, pitch: 55, bearing: 30, wiki: 'Štramberk', text: 'Nad Štramberkem stojí válcová věž Trúba. Pečou se tu Štramberské uši – sladké perníčky, které připomínají pověst o Tatarech.' },
      { nadpis: 'Hukvaldy', bod: [18.2219, 49.6233], zoom: 14, pitch: 55, bearing: 0, wiki: 'Hukvaldy (hrad)', text: 'Pod zříceninou hradu Hukvaldy se narodil skladatel Leoš Janáček. V oboře je socha lišky Bystroušky z jeho opery.' },
    ],
  },
  {
    id: 'praha', nazev: 'Praha za jeden den', ikona: '🏙️', popis: 'Hrad, Zlatá ulička, Karlův most, orloj, Petřín, Vyšehrad, Národní muzeum a na závěr zoo.',
    kroky: [
      { nadpis: 'Pražský hrad', bod: [14.4005, 50.0909], zoom: 15.5, wiki: 'Pražský hrad', text: 'Pražský hrad je jeden z největších hradních areálů na světě. Je tu katedrála svatého Víta a sídlí tu prezident.' },
      { nadpis: 'Zlatá ulička', bod: [14.4036, 50.092], zoom: 17, wiki: 'Zlatá ulička', text: 'Barevné domečky Zlaté uličky jsou tak malé, že se v nich dospělý skoro nevejde. Bydleli tu strážci hradu a řemeslníci.' },
      { nadpis: 'Karlův most', bod: [14.4114, 50.0865], zoom: 16, wiki: 'Karlův most', reka: 'Vltava', text: 'Na Karlově mostě je 30 soch světců. Kdo si sáhne na desku u sochy svatého Jana Nepomuckého, se podle pověsti do Prahy zase vrátí.' },
      { nadpis: 'Staroměstský orloj', bod: [14.4207, 50.087], zoom: 17, wiki: 'Staroměstský orloj', text: 'Orloj na Staroměstské radnici je přes 600 let starý. Každou celou hodinu se v okénkách ukážou apoštolové a kostlivec zazvoní zvonkem.' },
      { nadpis: 'Petřín', bod: [14.3951, 50.0835], zoom: 16, wiki: 'Petřínská rozhledna', text: 'Petřínská rozhledna vypadá jako malá Eiffelova věž. Na vyhlídku nahoře vede 299 schodů.' },
      { nadpis: 'Vyšehrad', bod: [14.4183, 50.0645], zoom: 16, wiki: 'Vyšehrad', text: 'Na skále nad Vltavou stojí Vyšehrad. Podle pověsti tu sídlila kněžna Libuše, která předpověděla slávu Prahy.' },
      { nadpis: 'Národní muzeum', bod: [14.431, 50.0794], zoom: 16, wiki: 'Národní muzeum', text: 'Na horním konci Václavského náměstí stojí Národní muzeum – je v něm třeba obří kostra plejtváka.' },
      { nadpis: 'Zoo Praha', bod: [14.4069, 50.1167], zoom: 15, wiki: 'Zoo Praha', text: 'A na závěr do zoo! Zoo Praha patří k nejlepším na světě – žijí tu gorily, sloni, žirafy i obří želvy.' },
    ],
  },
  {
    id: 'pravek-cesko', nazev: 'Českem po stopách pravěku', ikona: '🦣', popis: 'Trilobiti z Barrandienu, jediný český dinosaurus, jeskyně a lovci mamutů v Předmostí a Věstonicích.',
    kroky: [
      { nadpis: 'Barrandien – trilobiti', bod: [14.07, 49.96], zoom: 11, wiki: 'Barrandien', text: 'Mezi Prahou a Plzní jsou horniny plné zkamenělin. Francouz Joachim Barrande tu našel tisíce trilobitů – mořských živočichů starých přes 400 milionů let. Tehdy tu bylo moře!' },
      { nadpis: 'Koněpruské jeskyně', bod: [14.0717, 49.9146], zoom: 14, wiki: 'Koněpruské jeskyně', text: 'Koněpruské jeskyně jsou nejdelší jeskyně v Čechách. Ve středověku tu tajně razili falešné mince – našla se tu celá penězokazecká dílna.' },
      { nadpis: 'Jediný český dinosaurus', bod: [15.27, 49.95], zoom: 11, wiki: 'Burianosaurus', text: 'U Kutné Hory našli v roce 2003 kost jediného dinosaura z Česka. Dostal jméno Burianosaurus – podle malíře pravěku Zdeňka Buriana.' },
      { nadpis: 'Moravský kras', bod: [16.7317, 49.3733], zoom: 13, wiki: 'Macocha', text: 'Propast Macocha je hluboká přes 138 metrů. V jeskyních Moravského krasu žili lidé už v pravěku – v jeskyni Býčí skála našli i bronzovou sošku býčka.' },
      { nadpis: 'Předmostí – lovci mamutů', bod: [17.4417, 49.4728], zoom: 13, wiki: 'Předmostí (Přerov)', text: 'V Předmostí u Přerova žili před více než 25 000 lety lovci mamutů. Archeologové tu našli kosti stovek mamutů a rytinu ženy na mamutím klu.' },
      { nadpis: 'Dolní Věstonice', bod: [16.6435, 48.8885], zoom: 13, wiki: 'Věstonická venuše', text: 'Pod Pálavou našli Věstonickou venuši – sošku z pálené hlíny starou přes 25 000 let. Lovci mamutů tu tábořili a uměli už vypalovat hlínu.' },
    ],
  },
  {
    id: 'australie', nazev: 'Austrálie a její zvířata', ikona: '🦘', popis: 'Opera v Sydney, korálový útes, posvátná skála Uluru, klokani i tasmánský ďábel.',
    kroky: [
      { nadpis: 'Sydney', bod: [151.2153, -33.8568], zoom: 13, wiki: 'Opera v Sydney', text: 'Opera v Sydney má střechu jako nafouknuté lodní plachty. Austrálie je jediný stát, který zabírá celý světadíl.' },
      { nadpis: 'Velký bariérový útes', bod: [147.7, -18.29], zoom: 6.5, wiki: 'Velký bariérový útes', text: 'Největší korálový útes na světě je dlouhý přes 2 000 km a je vidět i z vesmíru. Žijí v něm tisíce druhů ryb, mořské želvy i delfíni.' },
      { nadpis: 'Uluru', bod: [131.0369, -25.3444], zoom: 12, wiki: 'Uluru', text: 'Uluru je obří skála uprostřed pouště, posvátná pro Aboridžince – původní obyvatele Austrálie. Při západu Slunce se zbarví do ruda.' },
      { nadpis: 'Klokaní ostrov', bod: [137.25, -35.8], zoom: 8, wiki: 'Klokan rudý', text: 'Na Klokaním ostrově žijí klokani, koaly i další vačnatci. Klokani nosí mláďata ve vaku a umějí skákat rychlostí přes 50 km/h.' },
      { nadpis: 'Canberra', bod: [149.1244, -35.3082], zoom: 12, wiki: 'Canberra', text: 'Hlavní město není Sydney ani Melbourne, ale Canberra. Postavili ji schválně mezi nimi, aby se ta dvě velká města nemusela přít, které bude hlavní.' },
      { nadpis: 'Tasmánie', bod: [146.5, -42.0], zoom: 7, wiki: 'Tasmánie', text: 'Na ostrově Tasmánie žije ďábel medvědovitý – malý černý vačnatec, který v noci hlasitě ječí. Jinde na světě v přírodě nežije.' },
    ],
  },
  {
    id: 'island', nazev: 'Island – země ohně a ledu', ikona: '🌋', popis: 'Gejzíry, vodopády, ledovce i sopka, která zastavila letadla nad Evropou – a trhlina mezi dvěma kontinenty.',
    kroky: [
      { nadpis: 'Reykjavík', bod: [-21.9426, 64.1466], zoom: 11, wiki: 'Reykjavík', text: 'Reykjavík je nejsevernější hlavní město státu na světě. Teplou vodu do domů tu berou přímo ze země – z horkých pramenů.' },
      { nadpis: 'Þingvellir – mezi kontinenty', bod: [-21.1306, 64.2559], zoom: 12, wiki: 'Þingvellir', text: 'V národním parku Þingvellir se od sebe pomalu vzdalují dvě zemské desky – americká a euroasijská – asi o 2 centimetry za rok. Trhlinou mezi nimi jde projít pěšky.' },
      { nadpis: 'Gejzír Strokkur', bod: [-20.3013, 64.3128], zoom: 14, wiki: 'Strokkur', text: 'Gejzír Strokkur vystříkne horkou vodu do výšky přes 20 metrů – a to každých pár minut. Podle islandského gejzíru Geysir se jmenují gejzíry na celém světě.' },
      { nadpis: 'Vodopád Gullfoss', bod: [-20.1211, 64.3271], zoom: 14, wiki: 'Gullfoss', text: 'Zlatý vodopád Gullfoss padá do úzké rokle ve dvou stupních. Za slunečného dne nad ním svítí duha.' },
      { nadpis: 'Sopka Eyjafjallajökull', bod: [-19.6133, 63.6314], zoom: 10, wiki: 'Eyjafjallajökull', text: 'V roce 2010 vybuchla sopka Eyjafjallajökull a mrak popela na několik dní zastavil letadla nad skoro celou Evropou.' },
      { nadpis: 'Ledovec Vatnajökull', bod: [-16.8, 64.4], zoom: 7.5, wiki: 'Vatnajökull', text: 'Vatnajökull je největší ledovec Islandu – pokrývá skoro desetinu ostrova. Pod ledem se skrývají sopky.' },
      { nadpis: 'Ledovcová laguna', bod: [-16.18, 64.0485], zoom: 12, wiki: 'Jökulsárlón', text: 'V laguně Jökulsárlón plavou kry, které se odlomily z ledovce. Občas se na nich vyhřívají tuleni.' },
    ],
  },
  {
    id: 'sahara', nazev: 'Napříč Saharou', ikona: '🐪', popis: 'Největší horká poušť světa: duny, oázy, skalní malby ze zelené Sahary a karavany velbloudů.',
    kroky: [
      { nadpis: 'Největší horká poušť', bod: [5, 23], zoom: 3.8, wiki: 'Sahara', text: 'Sahara je největší horká poušť na světě – je skoro tak velká jako celé Spojené státy. Písečné duny tvoří jen asi pětinu, zbytek jsou kamenité pláně a hory.' },
      { nadpis: 'Duny Erg Chebbi', bod: [-4.0, 31.15], zoom: 10, wiki: 'Sahara', text: 'U vesnice Merzouga v Maroku se zvedají písečné duny vysoké až 150 metrů. Vítr je pořád pomalu posouvá.' },
      { nadpis: 'Skalní malby v Tassili', bod: [9.5, 25.5], zoom: 8, wiki: 'Tassili', text: 'Na skalách v pohoří Tassili n\'Ajjer v Alžírsku jsou tisíce let staré malby žiraf, krav a lidí. Ukazují, že Sahara bývala zelená a žila tu zvířata ze savany.' },
      { nadpis: 'Oáza Siwa', bod: [25.5195, 29.2032], zoom: 11, wiki: 'Siwa', text: 'V oáze Siwa v Egyptě vyvěrá uprostřed pouště voda z podzemí. Rostou tu datlové palmy a olivovníky.' },
      { nadpis: 'Karavany soli', bod: [-3.98, 22.68], zoom: 9, wiki: 'Velbloud jednohrbý', text: 'Z dolů v Taoudenni v Mali se dodnes vozí sůl na velbloudech. Velbloud vydrží bez pití i týden a v hrbu má tuk jako zásobu – proto se mu říká loď pouště.' },
      { nadpis: 'Timbuktu', bod: [-3.0074, 16.7735], zoom: 12, wiki: 'Timbuktu', text: 'Timbuktu v Mali bylo kdysi slavné město obchodníků – připlouvaly sem karavany se solí a zlatem. Mešity tu jsou postavené z hlíny.' },
    ],
  },
  {
    id: 'rekordy-zeme', nazev: 'Rekordy Země', ikona: '🏆', popis: 'Nejvyšší hora, nejhlubší místo, největší ostrov, nejvyšší vodopád, nejsušší i nejchladnější místo na Zemi.',
    kroky: [
      { nadpis: 'Nejvyšší hora – Mount Everest', bod: [86.925, 27.9881], zoom: 9, wiki: 'Mount Everest', text: 'Mount Everest v Himálaji je s 8 849 metry nejvyšší horou světa. Na vrcholu je tak řídký vzduch, že horolezci většinou dýchají kyslík z lahví.' },
      { nadpis: 'Nejhlubší místo – Marianský příkop', bod: [142.2, 11.35], zoom: 6, wiki: 'Marianský příkop', text: 'V Marianském příkopu v Tichém oceánu je dno skoro 11 kilometrů pod hladinou. Kdyby tam někdo postavil Mount Everest, jeho vrchol by byl pořád přes 2 km pod vodou.' },
      { nadpis: 'Největší ostrov – Grónsko', bod: [-42, 72], zoom: 3.4, wiki: 'Grónsko', text: 'Grónsko je největší ostrov světa (Austrálie se počítá jako světadíl). Skoro celé ho pokrývá led, místy silný přes tři kilometry.' },
      { nadpis: 'Nejvyšší vodopád – Salto Ángel', bod: [-62.5356, 5.9675], zoom: 12, wiki: 'Salto Ángel', text: 'Ve Venezuele padá voda vodopádu Salto Ángel z výšky 979 metrů – skoro kilometr. Než dopadne, velká část se rozpráší na mlhu.' },
      { nadpis: 'Největší jezero – Kaspické moře', bod: [51, 41.7], zoom: 5, wiki: 'Kaspické moře', text: 'Kaspické moře je ve skutečnosti největší jezero světa. Je slané a tak velké, že by se do něj vešlo Česko skoro pětkrát.' },
      { nadpis: 'Nejhlubší jezero – Bajkal', bod: [108, 53.5], zoom: 6, wiki: 'Bajkal', text: 'Bajkal na Sibiři je nejhlubší jezero světa – má 1 642 metrů. Je v něm asi pětina všech sladkých vod na povrchu Země.' },
      { nadpis: 'Nejsušší poušť – Atacama', bod: [-69.25, -24.5], zoom: 6, wiki: 'Atacama', text: 'V poušti Atacama v Chile na některých místech celá desetiletí nezaprší. Vědci tu zkoušejí vozítka pro Mars, protože je tu skoro jako na Marsu.' },
      { nadpis: 'Nejtepleji – Údolí smrti', bod: [-116.87, 36.46], zoom: 9, wiki: 'Údolí smrti', text: 'V Údolí smrti v Kalifornii naměřili v roce 1913 rekordních 56,7 °C ve stínu – nejvyšší teplotu vzduchu na Zemi.' },
      { nadpis: 'Nejchladněji – stanice Vostok', bod: [106.8, -78.46], zoom: 5, wiki: 'Vostok (polární stanice)', text: 'Na ruské stanici Vostok v Antarktidě naměřili v roce 1983 −89,2 °C. Takovou zimu člověk vydrží venku jen chvíli.' },
    ],
  },
  {
    id: 'dinosauri', nazev: 'Za dinosaury', ikona: '🦖', popis: 'Naleziště dinosaurů po celém světě – od tyranosaura a prvních vajec až po jediného dinosaura z Česka.',
    kroky: [
      { nadpis: 'Ischigualasto – první dinosauři', bod: [-67.95, -30.0], zoom: 9, wiki: 'Ischigualasto', text: 'V argentinském údolí Ischigualasto leží kosti jedněch z nejstarších dinosaurů – eoraptora a herrerasaura. Žili před 230 miliony let.' },
      { nadpis: 'Solnhofen – archeopteryx', bod: [11.0, 48.9], zoom: 10, wiki: 'Archeopteryx', text: 'V jemném vápenci u Solnhofenu v Německu našli archeopteryxe – zvíře s peřím, křídly i zuby, napůl ptáka a napůl dinosaura.' },
      { nadpis: 'Gobi – vejce dinosaurů', bod: [103.72, 44.14], zoom: 9, wiki: 'Gobi', text: 'U Plamenných útesů v poušti Gobi našla výprava v roce 1923 první vejce dinosaurů, která vědci poznali. O rok později tu popsali i velociraptora.' },
      { nadpis: 'Liao-ning – dinosauři s peřím', bod: [120.5, 41.5], zoom: 7, wiki: 'Opeření dinosauři', text: 'V čínské provincii Liao-ning našli dinosaury s peřím. Dnes víme, že ptáci jsou potomci dinosaurů – vrabec na zahradě je vlastně malý dinosaurus.' },
      { nadpis: 'Dinosaur Provincial Park', bod: [-111.5, 50.76], zoom: 10, wiki: 'Dinosaur Provincial Park', text: 'V kaňonu v kanadské Albertě našli kostry desítek druhů dinosaurů. Kosti tu vyčnívají přímo ze skal.' },
      { nadpis: 'Hell Creek – tyranosaurus', bod: [-106.9, 47.6], zoom: 8, wiki: 'Tyrannosaurus', text: 'Ve skalách Hell Creek v Montaně našli tyranosaura i triceratopse. Žili tu před 66 miliony let – těsně předtím, než dinosauři vymřeli.' },
      { nadpis: 'Kutná Hora – dinosaurus z Česka', bod: [15.268, 49.948], zoom: 11, wiki: 'Burianosaurus', text: 'Jediný dinosaurus nalezený v Česku: v roce 2003 našli u Kutné Hory jeho stehenní kost. Jmenuje se burianosaurus podle malíře pravěku Zdeňka Buriana.' },
    ],
  },
  {
    id: 'vanoce', nazev: 'Vánoce ve světě', ikona: '🎄', popis: 'Kdo kde nosí dárky a jak se slaví – od Ježíška přes Sinterklaase a čarodějnici Befanu až po Vánoce na pláži.',
    kroky: [
      { nadpis: 'Česko – Ježíšek', bod: [14.42, 50.087], zoom: 11, wiki: 'Vánoce', text: 'U nás nosí dárky Ježíšek a k večeři bývá kapr s bramborovým salátem. Někdo pouští lodičky z ořechových skořápek nebo rozkrojí jablko – když je uvnitř hvězdička, bude zdraví.' },
      { nadpis: 'Německo – vánoční trhy', bod: [11.0767, 49.4521], zoom: 13, wiki: 'Vánoční trh', text: 'V Německu začínají Vánoce adventními věnci a vánočními trhy – jeden z nejslavnějších je v Norimberku. Dárky nosí Christkind nebo Weihnachtsmann.' },
      { nadpis: 'Nizozemsko – Sinterklaas', bod: [4.9, 52.37], zoom: 11, wiki: 'Svatý Mikuláš', text: 'V Nizozemsku chodí už 5. prosince Sinterklaas. Podle pověsti připluje lodí a děti mu nechávají u krbu botu s mrkví pro jeho koně.' },
      { nadpis: 'Švédsko – svatá Lucie', bod: [18.07, 59.33], zoom: 11, wiki: 'Svatá Lucie', text: 'Ve Švédsku je 13. prosince svátek svaté Lucie: dívky v bílých šatech nosí na hlavě věnec se svíčkami a zpívají v nejtmavších dnech roku.' },
      { nadpis: 'Finsko – Santa na polárním kruhu', bod: [25.85, 66.54], zoom: 10, wiki: 'Rovaniemi', text: 'U Rovaniemi na polárním kruhu bydlí podle Finů Santa Claus. Každý rok mu sem přijdou statisíce dopisů od dětí z celého světa.' },
      { nadpis: 'Island – třináct skřítků', bod: [-21.94, 64.15], zoom: 10, wiki: 'Island', text: 'Na Islandu chodí třináct vánočních skřítků. Každou noc před Vánoci přijde jeden a dá dětem do boty dárek – zlobivým prý jen brambor.' },
      { nadpis: 'Británie – punčochy a crackery', bod: [-0.1276, 51.5072], zoom: 11, wiki: 'Londýn', text: 'V Británii děti věší punčochy na krb a Father Christmas do nich v noci dá dárky. K obědu se trhají crackery – papírové trubičky, které prásknou.' },
      { nadpis: 'Itálie – čarodějnice Befana', bod: [12.4964, 41.9028], zoom: 11, wiki: 'Befana', text: 'V Itálii nosí dárky dobrá čarodějnice Befana – přilétá na koštěti v noci na 6. ledna. Hodným dětem dá sladkosti, zlobivým kousek uhlí.' },
      { nadpis: 'Mexiko – piñata', bod: [-99.1332, 19.4326], zoom: 11, wiki: 'Piñata', text: 'V Mexiku se devět večerů před Vánocemi chodí v průvodech a děti se zavázanýma očima rozbíjejí piñatu plnou sladkostí.' },
      { nadpis: 'USA – mléko a sušenky', bod: [-73.9787, 40.7587], zoom: 14, wiki: 'Rockefellerovo centrum', text: 'V USA nechávají děti Santovi na Štědrý večer mléko a sušenky. U Rockefellerova centra v New Yorku svítí obří vánoční strom.' },
      { nadpis: 'Austrálie – Vánoce v létě', bod: [151.2153, -33.8568], zoom: 11, wiki: 'Sydney', text: 'V Austrálii jsou Vánoce uprostřed léta! Spousta rodin jde na pláž, griluje a vánoční stromek stojí vedle slunečníku.' },
      { nadpis: 'Japonsko – svátek světel', bod: [139.69, 35.68], zoom: 10, wiki: 'Tokio', text: 'V Japonsku jsou Vánoce hlavně svátkem světel a dobrot: ulice září a mnoho rodin si dá smažené kuře a jahodový dort.' },
    ],
  },
  {
    id: 'cesty', nazev: 'Slavné cesty a průplavy', ikona: '🛳️', popis: 'Průplavy a úžiny, kterými plují lodě, nejdelší železnice světa, Route 66 i nejpomalejší rychlík v Alpách.',
    kroky: [
      { nadpis: 'Suezský průplav', bod: [32.35, 30.6], zoom: 8, wiki: 'Suezský průplav', text: 'Suezský průplav spojuje Středozemní a Rudé moře. Lodě z Evropy do Asie díky němu nemusí obeplouvat celou Afriku a ušetří tisíce kilometrů.' },
      { nadpis: 'Bospor v Istanbulu', bod: [29.05, 41.1], zoom: 10, wiki: 'Bospor', text: 'Průliv Bospor protéká Istanbulem a dělí ho na evropskou a asijskou část. Přes vodu vedou mosty z jednoho světadílu na druhý.' },
      { nadpis: 'Gibraltarský průliv', bod: [-5.6, 36.0], zoom: 8, wiki: 'Gibraltarský průliv', text: 'Gibraltarský průliv odděluje Evropu od Afriky – v nejužším místě má jen 14 km. Za jasného dne je z jednoho břehu vidět druhý.' },
      { nadpis: 'Glacier Express', bod: [7.7491, 46.0207], zoom: 11, wiki: 'Glacier Express', text: 'Glacier Express je „nejpomalejší rychlík světa“. Ze Zermattu do St. Moritz jede Alpami asi osm hodin a přejede přes 290 mostů.' },
      { nadpis: 'Transsibiřská magistrála', bod: [104.3, 52.29], zoom: 7, wiki: 'Transsibiřská magistrála', text: 'Nejdelší železnice světa vede z Moskvy do Vladivostoku – přes 9 000 km. Vlak jede skoro týden a cestou se sedmkrát posouvají hodinky.' },
      { nadpis: 'Route 66', bod: [-111.65, 35.2], zoom: 9, wiki: 'Route 66', text: 'Silnice Route 66 vedla z Chicaga až do Los Angeles napříč celými USA. Dnes je to slavná cesta pro výletníky a motorkáře.' },
      { nadpis: 'Panamský průplav', bod: [-79.69, 9.08], zoom: 10, wiki: 'Panamský průplav', text: 'Panamský průplav spojuje Atlantský a Tichý oceán. Zdymadla zvednou loď do jezera 26 metrů nad mořem a na druhé straně ji zase spustí dolů.' },
      { nadpis: 'Panamerická dálnice', bod: [-77.5, 8.0], zoom: 7, wiki: 'Panamerická dálnice', text: 'Panamerická dálnice vede z Aljašky až na jih Argentiny. Jen tady, v pralese mezi Panamou a Kolumbií, chybí kus silnice – auta se musí převézt lodí.' },
    ],
  },
  {
    id: 'kolem-sveta', nazev: 'Cesta kolem světa', ikona: '✈️', popis: 'Z Prahy na východ až kolem celé Země – památky, hory i oceány.',
    kroky: [
      { nadpis: 'Start v Praze', bod: [14.4, 50.09], zoom: 11, wiki: 'Pražský hrad', text: 'Začínáme doma v Praze, hlavním městě Česka. Nad Vltavou stojí Pražský hrad, jeden z největších hradních areálů na světě. Teď poletíme pořád na východ, až obletíme celou Zemi!' },
      { nadpis: 'Řím a Koloseum', bod: [12.4922, 41.8903], zoom: 12.5, wiki: 'Koloseum', text: 'Řím, hlavní město Itálie. Koloseum je téměř dva tisíce let staré a vešlo se do něj asi padesát tisíc diváků, kteří tu sledovali souboje gladiátorů.' },
      { nadpis: 'Pyramidy v Gíze', bod: [31.1333, 29.9792], zoom: 12.5, wiki: 'Gízská nekropole', text: 'Pyramidy v Gíze v Egyptě stojí přes čtyři a půl tisíce let. Největší z nich, Cheopsova pyramida, byla skoro čtyři tisíce let nejvyšší stavbou na světě.' },
      { nadpis: 'Tádž Mahal', bod: [78.0419, 27.175], zoom: 13, wiki: 'Tádž Mahal', text: 'Tádž Mahal v Indii je hrobka z bílého mramoru. Nechal ji postavit císař Šáhdžahán pro svou zesnulou manželku.' },
      { nadpis: 'Mount Everest', bod: [86.925, 27.9881], zoom: 9, wiki: 'Mount Everest', text: 'Himálaj a nejvyšší hora světa Mount Everest, 8 849 metrů. Na vrcholu je vzduch tak řídký, že horolezci většinou dýchají kyslík z lahví.' },
      { nadpis: 'Velká čínská zeď', bod: [116.0164, 40.354], zoom: 12, wiki: 'Velká čínská zeď', text: 'Velká čínská zeď se klikatí přes hory a pouště severní Číny. Se všemi větvemi měří přes dvacet tisíc kilometrů.' },
      { nadpis: 'Japonsko a hora Fudži', bod: [138.7275, 35.3606], zoom: 9, wiki: 'Fudži', text: 'Japonsko leží na ostrovech v Tichém oceánu. Nejvyšší horou je sopka Fudži, kterou je za jasného dne vidět i z Tokia.' },
      { nadpis: 'Sydney', bod: [151.2149, -33.8571], zoom: 12.5, wiki: 'Opera v Sydney', text: 'Sydney v Austrálii a slavná opera se střechou jako lodní plachty. Když je u nás zima, mají tady léto.' },
      { nadpis: 'Velikonoční ostrov', bod: [-109.35, -27.12], zoom: 9.5, wiki: 'Velikonoční ostrov', text: 'Velikonoční ostrov uprostřed Tichého oceánu je jedno z nejodlehlejších obydlených míst na Zemi. Stojí tu stovky kamenných soch moai.' },
      { nadpis: 'Machu Picchu', bod: [-72.5456, -13.1633], zoom: 12.5, wiki: 'Machu Picchu', text: 'Machu Picchu je město Inků vysoko v Andách v Peru. Postavili ho v patnáctém století a svět o něm skoro nevěděl až do roku 1911.' },
      { nadpis: 'New York', bod: [-74.0444, 40.6892], zoom: 12, wiki: 'Socha Svobody', text: 'New York ve Spojených státech. Socha Svobody byla dárkem od Francie a vítala lodě s lidmi, kteří se do Ameriky stěhovali.' },
      { nadpis: 'Londýn', bod: [-0.1246, 51.5007], zoom: 13, wiki: 'Big Ben', text: 'Londýn, hlavní město Spojeného království. Big Ben je ve skutečnosti jméno obřího zvonu ve věži, ne věže samotné.' },
      { nadpis: 'Paříž', bod: [2.2945, 48.8583], zoom: 13, wiki: 'Eiffelova věž', text: 'Paříž a Eiffelova věž. Postavili ji v roce 1889 na světovou výstavu a měla stát jen dvacet let – ale lidé si ji zamilovali.' },
      { nadpis: 'Zpátky doma', bod: [15.45, 49.8], zoom: 5.5, text: 'A jsme zpátky doma! Obletěli jsme celou Zemi. Kolem dokola měří na rovníku přes čtyřicet tisíc kilometrů.' },
    ],
  },
  {
    id: 'vltava', nazev: 'Po Vltavě až do moře', ikona: '🛶', popis: 'Od pramene na Šumavě přes Prahu a po Labi až do Severního moře.',
    reka: { nazev: 'Vltava', cesko: true },
    kroky: [
      { nadpis: 'Pramen Vltavy', bod: [13.5608, 48.9747], zoom: 11, wiki: 'Pramen Vltavy', reka: 'Vltava', text: 'Vltava pramení na Šumavě pod Černou horou. Z pramene teče jen malý potůček – teprve cestou nabírá vodu z dalších potoků a říček.' },
      { nadpis: 'Lipno', bod: [14.17, 48.66], zoom: 10, wiki: 'Vodní nádrž Lipno', reka: 'Vltava', text: 'Na Lipně je Vltava zadržená přehradou. Je to největší vodní plocha v Česku – lidé jí říkají jihočeské moře.' },
      { nadpis: 'Český Krumlov', bod: [14.3152, 48.811], zoom: 13, wiki: 'Český Krumlov', reka: 'Vltava', text: 'Vltava se kroutí kolem Českého Krumlova. Tamní zámek je po Pražském hradu druhý největší zámecký areál v Česku a celé město je památkou UNESCO.' },
      { nadpis: 'České Budějovice', bod: [14.4747, 48.9747], zoom: 12, wiki: 'České Budějovice', reka: 'Vltava', text: 'V Českých Budějovicích se do Vltavy vlévá řeka Malše. Město má jedno z největších čtvercových náměstí v Česku.' },
      { nadpis: 'Orlík', bod: [14.1705, 49.513], zoom: 12, wiki: 'Orlík (zámek)', reka: 'Vltava', text: 'Přehrada Orlík. Zámek Orlík dřív stál vysoko na skále nad řekou – po napuštění přehrady má vodu skoro u svých zdí.' },
      { nadpis: 'Praha', bod: [14.4119, 50.0864], zoom: 13, wiki: 'Karlův most', reka: 'Vltava', text: 'Vltava protéká Prahou. Přes řeku vede Karlův most se třiceti sochami. Stavět se začal v roce 1357.' },
      { nadpis: 'Soutok u Mělníka', bod: [14.4742, 50.3506], zoom: 11.5, wiki: 'Mělník', reka: 'Labe', text: 'U Mělníka se Vltava vlévá do Labe. I když je Vltava na soutoku delší a má víc vody, dál teče řeka jménem Labe.' },
      { nadpis: 'Hřensko', bod: [14.2426, 50.8745], zoom: 11, wiki: 'Hřensko', reka: 'Labe', text: 'U Hřenska Labe opouští Česko. Je to nejnižší místo naší země – jen 115 metrů nad mořem.' },
      { nadpis: 'Drážďany', bod: [13.7381, 51.0493], zoom: 11, wiki: 'Drážďany', reka: 'Labe', text: 'V Německu protéká Labe Drážďany a pak dál přes celou zemi na sever.' },
      { nadpis: 'Severní moře', bod: [8.7, 53.8667], zoom: 8, wiki: 'Cuxhaven', reka: 'Labe', text: 'Za Hamburkem se Labe široce rozlévá a u Cuxhavenu se vlévá do Severního moře. Kapka vody ze Šumavy tu má za sebou víc než tisíc kilometrů.' },
    ],
  },
  {
    id: 'divy', nazev: 'Sedm divů světa', ikona: '🏛️', popis: 'Sedm nových divů světa, jak o nich v roce 2007 hlasovali lidé z celé Země.',
    kroky: [
      { nadpis: 'Pyramidy – čestný div', bod: [31.1333, 29.9792], zoom: 12, wiki: 'Gízská nekropole', text: 'Ze sedmi divů starověku se dodnes zachovaly jen pyramidy v Gíze. V roce 2007 lidé z celého světa hlasovali o sedmi nových divech. Pojďme je navštívit!' },
      { nadpis: 'Velká čínská zeď', bod: [116.0164, 40.354], zoom: 12, wiki: 'Velká čínská zeď', text: 'Velká čínská zeď měla chránit Čínu před nájezdníky ze severu. Stavěla se mnoho staletí a pracovaly na ní statisíce lidí.' },
      { nadpis: 'Petra', bod: [35.4444, 30.3285], zoom: 13, wiki: 'Petra (město)', text: 'Petra v Jordánsku je skalní město. Jeho chrámy a hrobky vytesali Nabatejci přímo do růžového pískovce před více než dvěma tisíci lety.' },
      { nadpis: 'Koloseum', bod: [12.4922, 41.8903], zoom: 13, wiki: 'Koloseum', text: 'Koloseum v Římě je největší amfiteátr, jaký Římané postavili. Dovnitř vedlo osmdesát vchodů, aby diváci rychle přišli i odešli.' },
      { nadpis: 'Chichén Itzá', bod: [-88.5686, 20.6831], zoom: 13, wiki: 'Chichén Itzá', text: 'Chichén Itzá v Mexiku postavili Mayové. Pyramida El Castillo má 365 schodů – tolik, kolik má rok dní.' },
      { nadpis: 'Machu Picchu', bod: [-72.5456, -13.1633], zoom: 12.5, wiki: 'Machu Picchu', text: 'Machu Picchu leží na hřebeni hor v Peru, víc než dva tisíce metrů nad mořem. Inkové ho postavili bez malty – kameny do sebe přesně zapadají.' },
      { nadpis: 'Kristus Spasitel', bod: [-43.2105, -22.9519], zoom: 12.5, wiki: 'Socha Krista Spasitele', text: 'Socha Krista Spasitele shlíží na Rio de Janeiro v Brazílii. Je vysoká třicet metrů a rozpažené ruce má od sebe dvacet osm metrů.' },
      { nadpis: 'Tádž Mahal', bod: [78.0419, 27.175], zoom: 13, wiki: 'Tádž Mahal', text: 'Tádž Mahal v Indii mění barvu podle denní doby – ráno je narůžovělý, v poledne bílý a večer zlatavý.' },
      { nadpis: 'A co divy starověku?', bod: [25, 35], zoom: 3.6, wiki: 'Sedm divů světa', text: 'Ze sedmi divů starověku se kromě pyramid nic nezachovalo – zmizel třeba maják na ostrově Faros nebo visuté zahrady Semiramidiny. Pyramidy jsou tak nejstarším divem, který můžeš navštívit i dnes.' },
    ],
  },
  {
    id: 'zvirata', nazev: 'Za zvířaty světa', ikona: '🦁', popis: 'Savana, pralesy, ostrovy i led – kde žijí lvi, lemuři, klokani a tučňáci.',
    vrstvy: ['zvirata'],
    kroky: [
      { nadpis: 'Serengeti', bod: [34.6, -2.4], zoom: 7, wiki: 'Serengeti', text: 'V národním parku Serengeti v Tanzanii putuje každý rok přes milion pakoňů a statisíce zeber za čerstvou trávou. Za nimi chodí lvi a gepardi.' },
      { nadpis: 'Madagaskar', bod: [46.8, -19.5], zoom: 5.5, wiki: 'Lemur kata', text: 'Madagaskar je velký ostrov u Afriky. Žijí tu lemuři – a nikde jinde na světě je ve volné přírodě nenajdeš.' },
      { nadpis: 'Borneo', bod: [114, 0.5], zoom: 5.5, wiki: 'Orangutan', text: 'V pralesích Bornea žijí orangutani. Jejich jméno v malajštině znamená „lesní člověk“.' },
      { nadpis: 'Austrálie', bod: [140, -27], zoom: 4, wiki: 'Klokan rudý', text: 'V Austrálii skáčou klokani a na eukalyptech odpočívají koaly, které prospí až dvacet hodin denně.' },
      { nadpis: 'Galapágy', bod: [-90.55, -0.6667], zoom: 7.5, wiki: 'Galapágy', text: 'Na Galapágách žijí obří želvy, které se dožívají přes sto let. Tady přemýšlel Charles Darwin o tom, jak se zvířata vyvíjejí.' },
      { nadpis: 'Amazonský prales', bod: [-63, -3.5], zoom: 5, wiki: 'Lenochod tříprstý', text: 'V amazonském pralese visí ve větvích lenochodi. Jsou tak pomalí, že jim v srsti roste řasa a vypadají trochu zeleně.' },
      { nadpis: 'Arktida', bod: [16, 78.5], zoom: 4.5, wiki: 'Medvěd lední', text: 'Na Špicberkách v Arktidě žijí lední medvědi. Na mořském ledu loví tuleně a umí plavat i desítky kilometrů.' },
      { nadpis: 'Antarktida', bod: [166.5, -77.5], zoom: 4, wiki: 'Tučňák císařský', text: 'V Antarktidě žijí tučňáci císařští. Samečci zahřívají vejce na nohou celé dva měsíce uprostřed mrazivé zimy.' },
    ],
  },
  {
    id: 'poly', nazev: 'Na sever a na jih', ikona: '🧭', popis: 'Za polární kruh, k polární záři, na severní pól, přes rovník až do Antarktidy.',
    vrstvy: ['sit'],
    kroky: [
      { nadpis: 'Start v Praze', bod: [14.42, 50.087], zoom: 4, text: 'Z Prahy vyrazíme nejdřív až na severní pól a pak na úplně opačný konec Země. Žluté čáry na glóbu ukazují rovník, obratníky a polární kruhy.' },
      { nadpis: 'Polární kruh', bod: [25.7285, 66.5028], zoom: 6, wiki: 'Rovaniemi', text: 'U finského města Rovaniemi překročíme severní polární kruh. Za ním v létě aspoň jeden den Slunce vůbec nezapadne a v zimě aspoň jeden den nevyjde.' },
      { nadpis: 'Polární záře', bod: [18.957, 69.6496], zoom: 6.5, wiki: 'Polární záře', text: 'Nad severem Evropy se v zimních nocích objevuje polární záře – zelené závoje na obloze. Vzniká, když do ovzduší narážejí částice ze Slunce.' },
      { nadpis: 'Špicberky', bod: [15.6333, 78.2167], zoom: 6, wiki: 'Longyearbyen', text: 'Longyearbyen na Špicberkách je jedno z nejsevernějších měst světa. V zimě tu skoro čtyři měsíce nevyjde Slunce.' },
      { nadpis: 'Severní pól', bod: [0, 84], zoom: 2.6, wiki: 'Severní pól', text: 'Severní pól je uprostřed zamrzlého Severního ledového oceánu. Pod ledem není pevnina, ale moře hluboké přes čtyři kilometry.' },
      { nadpis: 'Rovník', bod: [-78.5125, -0.22], zoom: 6, wiki: 'Rovník', text: 'Cestou na jih překročíme rovník – třeba v Ekvádoru, který je po něm pojmenovaný. Den a noc tu trvají celý rok skoro stejně dlouho, zhruba dvanáct hodin.' },
      { nadpis: 'Jižní pól', bod: [0, -84], zoom: 2.6, wiki: 'Jižní pól', text: 'Jižní pól leží uprostřed Antarktidy na ledovci silném skoro tři kilometry. Jako první sem v roce 1911 dorazil Roald Amundsen.' },
      { nadpis: 'Nejstudenější místo', bod: [106.8658, -78.4642], zoom: 4, wiki: 'Vostok (polární stanice)', text: 'Na stanici Vostok naměřili nejnižší teplotu na Zemi: minus 89,2 stupně. To je víc než dvakrát větší mráz než nejstudenější den, jaký kdy byl v Česku.' },
    ],
  },
  {
    id: 'cesko', nazev: 'Česko za jeden den', ikona: '🇨🇿', popis: 'Hrady, skály, propasti a hory – to nejlepší z Česka.',
    kroky: [
      { nadpis: 'Pražský hrad', bod: [14.4, 50.09], zoom: 13.5, wiki: 'Pražský hrad', text: 'Pražský hrad bylo sídlo českých knížat a králů a dnes tu sídlí prezident. Uprostřed stojí katedrála svatého Víta.' },
      { nadpis: 'Kutná Hora', bod: [15.2636, 49.9449], zoom: 13.5, wiki: 'Chrám svaté Barbory', text: 'Kutná Hora zbohatla na stříbře – razily se tu pražské groše. Chrám svaté Barbory je památkou UNESCO.' },
      { nadpis: 'Sněžka', bod: [15.7403, 50.7361], zoom: 12, wiki: 'Sněžka', text: 'Sněžka v Krkonoších je nejvyšší hora Česka, 1 603 metrů. Na vrcholu stojí česká poštovna i polská meteorologická stanice.' },
      { nadpis: 'Adršpašské skály', bod: [16.115, 50.6114], zoom: 13, wiki: 'Adršpašsko-teplické skály', text: 'Adršpašsko-teplické skály jsou skalní město s pískovcovými věžemi. Některé mají jména – třeba Starosta a Starostová.' },
      { nadpis: 'Propast Macocha', bod: [16.7298, 49.3732], zoom: 13.5, wiki: 'Macocha', text: 'Propast Macocha v Moravském krasu je hluboká 138 metrů. Na jejím dně teče podzemní řeka Punkva a dá se po ní projet na lodičce.' },
      { nadpis: 'Brno', bod: [16.5989, 49.1944], zoom: 13, wiki: 'Špilberk', text: 'Brno je druhé největší město Česka. Na hradě Špilberk bývalo obávané vězení.' },
      { nadpis: 'Lednice a Valtice', bod: [16.775, 48.7758], zoom: 11.5, wiki: 'Lednicko-valtický areál', text: 'Lednicko-valtický areál je obrovský park se zámky, minaretem a rybníky. Je zapsaný mezi památky UNESCO.' },
      { nadpis: 'Šumava', bod: [13.8121, 48.9771], zoom: 11, wiki: 'Boubínský prales', text: 'Šumava je náš největší národní park. V Boubínském pralese rostou stromy staré stovky let a les se tu nechává růst bez lidí.' },
    ],
  },
  {
    id: 'povesti-cesko', nazev: 'Za českými pověstmi', ikona: '🐉', vrstvy: ['povesti'], popis: 'Praotec Čech na Řípu, kněžna Libuše, Přemysl Oráč, kůň Šemík, rytíři v Blaníku, Krakonoš a Bruncvíkův meč.',
    kroky: [
      { nadpis: 'Hora Říp', bod: [14.2889, 50.3866], zoom: 13, wiki: 'Říp', text: 'Podle pověsti vystoupil praotec Čech se svým lidem na horu Říp, rozhlédl se po krajině oplývající mlékem a strdím a řekl: Tady zůstaneme.' },
      { nadpis: 'Vyšehrad a kněžna Libuše', bod: [14.418, 50.0645], zoom: 15, wiki: 'Libuše', text: 'Na Vyšehradě podle pověsti sídlila moudrá kněžna Libuše. Jednou zvolala: Vidím město veliké, jehož sláva hvězd se bude dotýkat – a tak prý vznikla Praha.' },
      { nadpis: 'Stadice a Přemysl Oráč', bod: [13.9833, 50.6166], zoom: 13, wiki: 'Přemysl Oráč', text: 'Ve Stadicích oral pole Přemysl, když pro něj přijeli poslové od Libuše. Stal se jejím manželem a prvním knížetem – podle něj se rod jmenuje Přemyslovci.' },
      { nadpis: 'Neumětely a kůň Šemík', bod: [14.0442, 49.8506], zoom: 13, wiki: 'Horymír', text: 'Rytíř Horymír prchal z Vyšehradu na věrném koni Šemíkovi. Šemík skočil z hradeb až do Vltavy a doběhl domů do Neumětel. Tam padl a Horymír ho pochoval.' },
      { nadpis: 'Hora Blaník', bod: [14.8697, 49.6406], zoom: 13, wiki: 'Velký Blaník', text: 'V hoře Blaník podle pověsti spí rytíři svatého Václava. Až bude Čechům nejhůř, vyjedou z hory a pomohou.' },
      { nadpis: 'Krkonoše a Krakonoš', bod: [15.74, 50.736], zoom: 11, wiki: 'Krakonoš', text: 'Krkonoše hlídá vládce hor Krakonoš. Dobrým lidem pomáhá, zlé a lakomé trestá – třeba bouřkou nebo hustou mlhou.' },
      { nadpis: 'Karlův most a Bruncvík', bod: [14.411, 50.0863], zoom: 16, wiki: 'Bruncvík', text: 'Na pilíři Karlova mostu stojí socha rytíře Bruncvíka. Podle pověsti je v mostě zazděný jeho kouzelný meč, který by sám porazil všechny nepřátele.' },
    ],
  },
  {
    id: 'kraje', nazev: 'Cesta po krajích Česka', ikona: '🗺️', vrstvy: ['kraje'],
    popis: 'Všech 14 krajů – od Prahy přes rybníky, lázně a hory až po Ostravu. V každém kraji něco slavného.',
    kroky: [
      { nadpis: 'Praha', bod: [14.4213, 50.0875], zoom: 10.5, wiki: 'Praha', text: 'Začínáme v Praze – hlavním městě Česka a zároveň samostatném kraji. Protéká jí Vltava, přes kterou vede slavný Karlův most, a nad městem stojí Pražský hrad, jeden z největších hradních areálů na světě.' },
      { nadpis: 'Středočeský kraj', bod: [14.1879, 49.9395], zoom: 8.5, wiki: 'Středočeský kraj', text: 'Středočeský kraj obepíná Prahu jako prstenec a je ze všech krajů největší. Stojí tu hrad Karlštejn, který postavil Karel IV., a v Kutné Hoře se kdysi těžilo stříbro na pražské groše.' },
      { nadpis: 'Jihočeský kraj', bod: [14.4743, 48.9747], zoom: 8.3, wiki: 'Jihočeský kraj', text: 'Jižní Čechy jsou krajem rybníků – největší z nich je Rožmberk. Je tu i největší přehrada Lipno, pohádkový Český Krumlov a velká část Šumavy. Krajským městem jsou České Budějovice.' },
      { nadpis: 'Plzeňský kraj', bod: [13.3775, 49.7477], zoom: 8.5, wiki: 'Plzeňský kraj', text: 'Plzeň je čtvrté největší město Česka. Sídlí tu Škodovy závody, kde se dodnes vyrábějí tramvaje a vlaky. Na jihu kraje je Šumava a na západě Český les.' },
      { nadpis: 'Karlovarský kraj', bod: [12.8701, 50.2306], zoom: 9, wiki: 'Karlovarský kraj', text: 'Karlovarský kraj je krajem lázní – Karlovy Vary, Mariánské Lázně a Františkovy Lázně. Horký pramen Vřídlo v Karlových Varech má asi 73 °C a stříká až do výšky 12 metrů. Nejvyšší horou je Klínovec v Krušných horách.' },
      { nadpis: 'Ústecký kraj', bod: [14.0381, 50.6603], zoom: 8.8, wiki: 'Ústecký kraj', text: 'Ústeckým krajem protéká Labe a u Hřenska opouští Česko – je to nejníže položené místo celé republiky. Kousek odtud je Pravčická brána, největší skalní brána v Evropě, a na jihu kraje hora Říp z pověsti o praotci Čechovi.' },
      { nadpis: 'Liberecký kraj', bod: [15.0584, 50.7703], zoom: 9, wiki: 'Liberecký kraj', text: 'Nad Libercem se tyčí Ještěd se slavným vysílačem, ve kterém je i hotel. Na jihu kraje je Český ráj se skalními městy a zříceninou Trosky, na severu Jizerské hory. Z Jablonce nad Nisou pochází známá bižuterie ze skla.' },
      { nadpis: 'Královéhradecký kraj', bod: [15.8328, 50.2092], zoom: 8.8, wiki: 'Královéhradecký kraj', text: 'Na severu Královéhradeckého kraje jsou Krkonoše se Sněžkou, nejvyšší horou Česka (1 603 m), kde podle pověsti vládne Krakonoš. Ve Dvoře Králové je zoo se safari, kde žijí žirafy, zebry a nosorožci.' },
      { nadpis: 'Pardubický kraj', bod: [15.7791, 50.0386], zoom: 8.8, wiki: 'Pardubický kraj', text: 'Pardubice jsou známé perníkem a koňským dostihem Velká pardubická. V Litomyšli se narodil skladatel Bedřich Smetana a tamní zámek patří k památkám UNESCO.' },
      { nadpis: 'Kraj Vysočina', bod: [15.5903, 49.3961], zoom: 8.5, wiki: 'Kraj Vysočina', text: 'Vysočina leží na Českomoravské vrchovině mezi Čechami a Moravou. Má hned tři památky UNESCO: náměstí v Telči, židovskou čtvrť a baziliku v Třebíči a poutní kostel na Zelené hoře u Žďáru nad Sázavou.' },
      { nadpis: 'Jihomoravský kraj', bod: [16.6113, 49.1922], zoom: 8.5, wiki: 'Jihomoravský kraj', text: 'Brno je druhé největší město Česka a nad ním stojí hrad Špilberk. V Moravském krasu jsou krápníkové jeskyně a propast Macocha, na jihu kraje vinice a zámky Lednice a Valtice.' },
      { nadpis: 'Zlínský kraj', bod: [17.6667, 49.2268], zoom: 8.8, wiki: 'Zlínský kraj', text: 'Ve Zlíně založil Tomáš Baťa slavnou továrnu na boty. V Rožnově pod Radhoštěm je skanzen, kde uvidíš, jak se dřív žilo na Valašsku, a v Kroměříži zahrady a zámek zapsané v UNESCO.' },
      { nadpis: 'Olomoucký kraj', bod: [17.2511, 49.5941], zoom: 8.5, wiki: 'Olomoucký kraj', text: 'V Olomouci stojí sloup Nejsvětější Trojice, památka UNESCO, a v nedalekých Lošticích se vyrábějí olomoucké tvarůžky. Na severu kraje jsou Jeseníky s Pradědem, nejvyšší horou Moravy (1 491 m).' },
      { nadpis: 'Moravskoslezský kraj', bod: [18.293, 49.8354], zoom: 8.8, wiki: 'Moravskoslezský kraj', text: 'Ostrava je třetí největší město Česka. Dřív se tu těžilo uhlí a vyrábělo železo – staré vysoké pece v Dolních Vítkovicích si můžeš prohlédnout. Na jihu kraje jsou Beskydy s Lysou horou. A tady cesta končí – prošel jsi všech 14 krajů!' },
    ],
  },
  {
    id: 'hrady', nazev: 'Hrady a zámky Česka', ikona: '🏰', vrstvy: ['hrady'],
    popis: 'Karlštejn, Hluboká, Český Krumlov, Bouzov a další – nejslavnější hrady a zámky.',
    kroky: [
      { nadpis: 'Karlštejn', bod: [14.1879, 49.9395], zoom: 14.5, wiki: 'Karlštejn', text: 'Hrad Karlštejn dal ve 14. století postavit císař Karel IV. Ukrývaly se tu korunovační klenoty a vzácné ostatky svatých.' },
      { nadpis: 'Křivoklát', bod: [13.8725, 50.0378], zoom: 14.5, wiki: 'Křivoklát', text: 'Křivoklát je jeden z nejstarších hradů v Česku. Stojí uprostřed hlubokých lesů, kam jezdili čeští králové na lov.' },
      { nadpis: 'Konopiště', bod: [14.6567, 49.7794], zoom: 14.5, wiki: 'Konopiště', text: 'Na zámku Konopiště žil arcivévoda František Ferdinand d’Este. Byl vášnivý lovec – na chodbách visí tisíce loveckých trofejí.' },
      { nadpis: 'Hluboká', bod: [14.4419, 49.0508], zoom: 14.5, wiki: 'Hluboká nad Vltavou (zámek)', text: 'Bílý zámek Hluboká vypadá jako z pohádky. Šlechtický rod Schwarzenbergů ho nechal přestavět podle hradu Windsor v Anglii.' },
      { nadpis: 'Český Krumlov', bod: [14.3153, 48.8125], zoom: 14.5, wiki: 'Český Krumlov (hrad a zámek)', text: 'Hrad a zámek Český Krumlov je po Pražském hradu druhý největší v Česku. V hradním příkopu odedávna chovají medvědy.' },
      { nadpis: 'Pernštejn', bod: [16.3189, 49.4508], zoom: 14.5, wiki: 'Pernštejn (hrad)', text: 'Pernštejn stojí na skále nad lesy Vysočiny. Za celou dobu ho nikdo nedobyl.' },
      { nadpis: 'Bouzov', bod: [16.8897, 49.7044], zoom: 14.5, wiki: 'Bouzov (hrad)', text: 'Bouzov s mnoha věžemi patřil Řádu německých rytířů. Natáčely se tu pohádky, třeba Byl jednou jeden král…' },
      { nadpis: 'Kroměříž', bod: [17.3931, 49.3003], zoom: 14.5, wiki: 'Arcibiskupský zámek Kroměříž', text: 'Arcibiskupský zámek v Kroměříži má krásné zahrady a je zapsaný na seznamu UNESCO. Natáčel se tu i slavný film Amadeus.' },
      { nadpis: 'Trosky', bod: [15.2308, 50.5162], zoom: 14.5, wiki: 'Trosky (hrad)', text: 'Zřícenina Trosky v Českém ráji má dvě věže na sopečných skalách. Vyšší se jmenuje Panna a nižší Baba.' },
      { nadpis: 'Loket', bod: [12.7544, 50.187], zoom: 14.5, wiki: 'Loket (hrad)', text: 'Hrad Loket stojí na skále v ohybu řeky Ohře, který připomíná loket – odtud jméno. Rád sem jezdil básník Johann Wolfgang Goethe.' },
      { nadpis: 'Hradů je u nás spousta', bod: [15.45, 49.8], zoom: 6.6, text: 'Česko má jednu z nejhustších sítí hradů a zámků na světě – na glóbu jich je přes 1 700. Najdi si ten nejbližší a vyraz na výlet!' },
    ],
  },
  {
    id: 'sopky', nazev: 'Sopky a zemětřesení', ikona: '🌋',
    popis: 'Od sopky u Chebu přes Vesuv a Island až k Ohnivému kruhu kolem Tichého oceánu.',
    kroky: [
      { nadpis: 'Komorní hůrka', bod: [12.3364, 50.1006], zoom: 13.5, wiki: 'Komorní hůrka', text: 'I v Česku bývaly sopky. Komorní hůrka u Chebu vybuchovala před statisíci let a zkoumal ji i básník Johann Wolfgang Goethe.' },
      { nadpis: 'Vesuv a Pompeje', bod: [14.4292, 40.8226], zoom: 11.5, wiki: 'Vesuv', text: 'Vesuv nad Neapolí v Itálii. V roce 79 zasypal popel římské město Pompeje – archeologové ho dnes odkrývají a vypadá, jako by se v něm zastavil čas.' },
      { nadpis: 'Etna', bod: [14.9932, 37.7508], zoom: 10.5, wiki: 'Etna', text: 'Etna na Sicílii je nejvyšší činná sopka Evropy – měří přes 3 300 metrů a patří k nejaktivnějším sopkám světa.' },
      { nadpis: 'Island', bod: [-19.6, 63.6333], zoom: 9.5, wiki: 'Eyjafjallajökull', text: 'Island leží tam, kde se od sebe vzdalují dvě zemské desky – proto je tu tolik sopek a gejzírů. V roce 2010 vychrlila sopka Eyjafjallajökull tolik popela, že nad Evropou na několik dní přestala létat letadla.' },
      { nadpis: 'Yellowstone', bod: [-110.5, 44.6], zoom: 8.5, wiki: 'Yellowstonský národní park', text: 'Pod Yellowstonským parkem v USA je obrovská sopka – supervulkán. Ohřívá podzemní vodu, a tak tu stříkají gejzíry, třeba Old Faithful.' },
      { nadpis: 'Havaj', bod: [-155.2868, 19.4211], zoom: 10, wiki: 'Kilauea', text: 'Havajské ostrovy postavily sopky uprostřed Tichého oceánu. Kilauea patří k nejčinnějším sopkám světa – její láva teče až do moře a ostrov tak roste.' },
      { nadpis: 'Fudži', bod: [138.7275, 35.3606], zoom: 10, wiki: 'Fudži', text: 'Fudži je nejvyšší hora Japonska (3 776 m) a spící sopka – naposledy vybuchla v roce 1707.' },
      { nadpis: 'Krakatoa', bod: [105.423, -6.102], zoom: 11, wiki: 'Krakatoa', text: 'Výbuch Krakatoy v Indonésii v roce 1883 byl tak hlasitý, že ho slyšeli lidé skoro 5 000 km daleko. Dnes z moře roste nová sopka – Anak Krakatau, Dítě Krakatoy.' },
      { nadpis: 'Ohnivý kruh', bod: [-165, 8], zoom: 1.6, wiki: 'Ohnivý kruh', vrstvy: ['zemetreseni'], text: 'Kolem Tichého oceánu se táhne Ohnivý kruh: leží v něm většina sopek světa a Země se tu třese nejčastěji. Barevné kroužky jsou skutečná zemětřesení z posledních 7 dní – podívej, jak lemují okraje zemských desek.' },
    ],
  },
  {
    id: 'reky', nazev: 'Největší řeky světa', ikona: '🏞️', vrstvy: ['reky'],
    popis: 'Nil, Kongo, Amazonka, Jang-c’-ťiang i Dunaj – kudy teče nejvíc vody.',
    kroky: [
      { nadpis: 'Nil', bod: [31.2357, 30.0444], zoom: 8.5, wiki: 'Nil', reka: 'Nil', text: 'Nil je jedna z nejdelších řek světa – měří asi 6 650 km. Teče z jezer uprostřed Afriky na sever přes poušť až do Středozemního moře. Bez Nilu by v Egyptě nebyl život.' },
      { nadpis: 'Kongo', bod: [15.29, -4.29], zoom: 10, wiki: 'Kongo (řeka)', reka: 'Kongo', text: 'Kongo je nejhlubší řeka světa – místy přes 220 metrů. Na jeho březích stojí naproti sobě dvě hlavní města: Kinshasa a Brazzaville.' },
      { nadpis: 'Amazonka', bod: [-59.85, -3.13], zoom: 10, wiki: 'Amazonka', reka: 'Amazonka', text: 'Amazonka nese víc vody než kterákoli jiná řeka na světě. U Manausu se do ní vlévá tmavá řeka Rio Negro a obě vody tečou kilometry vedle sebe, než se smíchají.' },
      { nadpis: 'Mississippi', bod: [-89.4, 29.2], zoom: 8, wiki: 'Mississippi (řeka)', reka: 'Mississippi', text: 'Mississippi s přítokem Missouri tvoří nejdelší říční síť Severní Ameriky. Do Mexického zálivu se vlévá deltou, která vypadá jako ptačí pařát.' },
      { nadpis: 'Jang-c’-ťiang', bod: [111.003, 30.823], zoom: 11, wiki: 'Jang-c’-ťiang', reka: "Jang-c'-ťiang", text: 'Jang-c’-ťiang je nejdelší řeka Asie (asi 6 300 km). Stojí na ní přehrada Tři soutěsky s největší vodní elektrárnou na světě.' },
      { nadpis: 'Volha', bod: [48.03, 46.35], zoom: 7.5, wiki: 'Volha', reka: 'Volha', text: 'Volha je nejdelší řeka Evropy (asi 3 530 km). Teče evropskou částí Ruska a širokou deltou se vlévá do Kaspického moře.' },
      { nadpis: 'Dunaj', bod: [19.04, 47.5], zoom: 11, wiki: 'Dunaj', reka: 'Dunaj', text: 'Dunaj protéká deseti státy – víc než kterákoli jiná řeka – a čtyřmi hlavními městy: Vídní, Bratislavou, Budapeští a Bělehradem.' },
      { nadpis: 'Zpátky doma', bod: [15.45, 49.8], zoom: 5.5, text: 'A jsme doma. Česku se říká střecha Evropy: voda z našich řek teče do tří moří – Labe do Severního, Odra do Baltského a Morava s Dunajem do Černého moře.' },
    ],
  },
  // ---------------------------------------------------------------- hory ve 3D (zapne se terén)
  {
    id: 'alpy', nazev: 'Přelet nad Alpami', ikona: '🏔️', vrstvy: ['teren'], popis: 'Ve 3D nad nejvyššími horami Evropy – Mont Blanc, Matterhorn i ledovce.',
    kroky: [
      { nadpis: 'Mont Blanc', bod: [6.865, 45.833], zoom: 11.2, pitch: 65, bearing: 30, wiki: 'Mont Blanc', text: 'Mont Blanc je nejvyšší hora Alp – měří skoro 4 810 metrů. Leží na hranici Francie a Itálie a jeho vrchol je celý rok pod sněhem a ledem.' },
      { nadpis: 'Matterhorn', bod: [7.6586, 45.9763], zoom: 12.3, pitch: 70, bearing: 200, wiki: 'Matterhorn', text: 'Matterhorn (4 478 m) na hranici Švýcarska a Itálie má tvar ostré pyramidy. Je to jedna z nejslavnějších hor světa.' },
      { nadpis: 'Aletschský ledovec', bod: [8.03, 46.5], zoom: 11, pitch: 60, bearing: 160, wiki: 'Aletschský ledovec', text: 'Aletschský ledovec ve Švýcarsku je největší ledovec Alp – dlouhý asi 20 kilometrů. Protože se otepluje, každým rokem kus roztaje.' },
      { nadpis: 'Grossglockner', bod: [12.694, 47.074], zoom: 11.5, pitch: 65, bearing: 330, wiki: 'Grossglockner', text: 'Grossglockner (3 798 m) je nejvyšší hora Rakouska. Pod ním teče ledovec Pasterze.' },
      { nadpis: 'Dolomity', bod: [12.302, 46.618], zoom: 12.4, pitch: 70, bearing: 20, wiki: 'Tre Cime', text: 'Skalní věže Tre Cime v italských Dolomitech. Dolomity vznikly z dávných korálových útesů – kdysi tu bylo teplé moře.' },
    ],
  },
  {
    id: 'himalaj', nazev: 'Přelet nad Himálajem', ikona: '🗻', vrstvy: ['teren'], popis: 'Ve 3D k nejvyšším horám světa – Mount Everest, K2 a Tibet.',
    kroky: [
      { nadpis: 'Mount Everest', bod: [86.925, 27.988], zoom: 11, pitch: 65, bearing: 200, wiki: 'Mount Everest', text: 'Mount Everest je nejvyšší hora světa – 8 849 metrů. Leží na hranici Nepálu a Číny. Poprvé na jeho vrchol vystoupili v roce 1953 Edmund Hillary a Tenzing Norgay.' },
      { nadpis: 'Kančendženga', bod: [88.147, 27.703], zoom: 11, pitch: 65, bearing: 300, wiki: 'Kančendženga', text: 'Kančendženga (8 586 m) na hranici Nepálu a Indie je třetí nejvyšší hora světa.' },
      { nadpis: 'Annapurna', bod: [83.82, 28.596], zoom: 11, pitch: 65, bearing: 10, wiki: 'Annapurna', text: 'Annapurna (8 091 m) v Nepálu byla první osmitisícovka, na kterou lidé vystoupili – v roce 1950.' },
      { nadpis: 'K2', bod: [76.513, 35.881], zoom: 11, pitch: 65, bearing: 180, wiki: 'K2', text: 'K2 (8 611 m) v pohoří Karákóram je druhá nejvyšší hora světa a jedna z nejtěžších na výstup.' },
      { nadpis: 'Tibetská náhorní plošina', bod: [88, 32], zoom: 6, pitch: 55, bearing: 0, wiki: 'Tibetská náhorní plošina', text: 'Za Himálajem leží Tibetská náhorní plošina – nejvyšší a největší náhorní plošina světa. Většinou je výš než 4 000 metrů nad mořem.' },
    ],
  },
  // ---------------------------------------------------------------- objevné plavby (s trasou lodi na glóbu)
  {
    id: 'kolumbus', nazev: 'Kolumbus objevuje Ameriku', ikona: '⛵', plavba: true, popis: 'První plavba Kryštofa Kolumba přes Atlantský oceán v roce 1492.',
    kroky: [
      { nadpis: 'Palos, Španělsko', bod: [-6.89, 37.23], zoom: 6, wiki: 'Kryštof Kolumbus', text: '3. srpna 1492 vyplul Kryštof Kolumbus ze španělského přístavu Palos se třemi loděmi: Santa María, Pinta a Niña. Chtěl doplout na západ až do Indie.' },
      { nadpis: 'Kanárské ostrovy', bod: [-17.11, 28.09], zoom: 6, pres: [[-9.5, 35.6], [-13.8, 30.6]], wiki: 'Kanárské ostrovy', text: 'Na Kanárských ostrovech lodě doplnily vodu a jídlo a opravily kormidlo Pinty. 6. září vyrazily na otevřený oceán.' },
      { nadpis: 'Atlantský oceán', bod: [-45, 26.5], zoom: 2.8, pres: [[-25, 27.5]], wiki: 'Atlantský oceán', text: 'Pět týdnů plavby a kolem jen voda. Námořníci se báli, že pevninu už nikdy nespatří. Kolumbus si prý vedl dva deníky – v tom pro posádku psal menší vzdálenosti, aby se tolik nebáli.' },
      { nadpis: 'San Salvador', bod: [-74.5, 24.05], zoom: 6, pres: [[-66, 25.4]], wiki: 'San Salvador (Bahamy)', text: '12. října 1492 uviděl námořník z Pinty pevninu. Kolumbus přistál na ostrově, který pojmenoval San Salvador. Myslel si, že je v Indii – proto místním lidem říkal Indiáni.' },
      { nadpis: 'Kuba', bod: [-75.7, 21.1], zoom: 6, pres: [[-75.2, 22.9]], wiki: 'Kuba', text: '28. října doplul ke Kubě. Kolumbus si myslel, že je to pobřeží Asie.' },
      { nadpis: 'Hispaniola', bod: [-72.15, 19.85], zoom: 6, pres: [[-74.3, 20.4]], wiki: 'Hispaniola', text: 'O Vánocích 1492 najela Santa María na mělčinu a rozbila se. Ze dřeva lodi postavili osadu La Navidad – první evropskou osadu v Americe od dob Vikingů.' },
      { nadpis: 'Návrat do Španělska', bod: [-6.89, 37.23], zoom: 3.5, pres: [[-68, 21.5], [-60, 33], [-31, 37.5], [-12, 38]], wiki: 'První výprava Kryštofa Kolumba', text: 'V březnu 1493 se Kolumbus vrátil do Palosu. Do Ameriky se pak plavil ještě třikrát, ale až do smrti věřil, že doplul do Asie.' },
    ],
  },
  {
    id: 'magalhaes', nazev: 'První plavba kolem světa', ikona: '🌍', plavba: true, popis: 'Výprava Fernão de Magalhãese a Juana Sebastiána Elcana v letech 1519–1522.',
    kroky: [
      { nadpis: 'Sanlúcar, Španělsko', bod: [-6.35, 36.78], zoom: 6, wiki: 'Fernão de Magalhães', text: '20. září 1519 vyplulo ze Španělska pět lodí s více než dvěma sty muži. Vedl je portugalský mořeplavec Fernão de Magalhães – u nás se mu říká i Magellan.' },
      { nadpis: 'Rio de Janeiro', bod: [-43.2, -22.95], zoom: 5, pres: [[-17.5, 15], [-28, -2], [-36, -12]], wiki: 'Rio de Janeiro', text: 'V prosinci 1519 připluli k dnešnímu Riu de Janeiro v Brazílii a doplnili zásoby.' },
      { nadpis: 'Magalhãesův průliv', bod: [-70.9, -53.4], zoom: 5, pres: [[-50, -33], [-62, -42], [-66.5, -50], [-68.4, -52.4]], wiki: 'Magalhãesův průliv', text: 'Na konci roku 1520 našli úzký průliv na jihu Ameriky – dnes nese Magalhãesovo jméno. Proplouvali jím 38 dní. Ohně domorodců na pobřeží daly jméno Ohňové zemi.' },
      { nadpis: 'Tichý oceán', bod: [-118, -20], zoom: 2.6, pres: [[-76.5, -52], [-84, -38]], wiki: 'Tichý oceán', text: 'Za průlivem se otevřel nekonečný oceán. Byl tak klidný, že ho Magalhães nazval Tichý. Plavba přes něj trvala přes tři měsíce – námořníci hladověli a jedli i kůži z lodního vybavení.' },
      { nadpis: 'Guam', bod: [144.79, 13.44], zoom: 5, pres: [[-150, -6], [175, 8]], wiki: 'Guam', text: 'V březnu 1521 konečně přistáli na ostrově Guam a dostali čerstvé jídlo.' },
      { nadpis: 'Mactan, Filipíny', bod: [123.98, 10.31], zoom: 6, pres: [[132, 11.5]], wiki: 'Mactan', text: 'Na Filipínách se Magalhães zapletl do sporu místních vládců. 27. dubna 1521 v bitvě na ostrově Mactan zahynul.' },
      { nadpis: 'Moluky – ostrovy koření', bod: [127.4, 0.68], zoom: 5, pres: [[125.5, 6]], wiki: 'Moluky', text: 'V listopadu 1521 doplula zbylá posádka na Moluky. Hřebíček a další koření bylo v Evropě tak drahé, že náklad jediné lodi zaplatil celou výpravu.' },
      { nadpis: 'Mys Dobré naděje', bod: [18.47, -34.6], zoom: 5, pres: [[118, -12], [80, -32], [40, -37]], wiki: 'Mys Dobré naděje', text: 'Poslední loď Victoria pod velením Juana Sebastiána Elcana přeplula Indický oceán a obeplula jižní cíp Afriky.' },
      { nadpis: 'Zpátky ve Španělsku', bod: [-6.35, 36.78], zoom: 3.5, pres: [[4, -15], [-15, 6], [-23, 15], [-17, 30]], wiki: 'Juan Sebastián Elcano', text: '6. září 1522 se do Španělska vrátila jediná loď s 18 muži. Byla to první plavba kolem celé Země – dokázali, že se Země dá obeplout dokola.' },
    ],
  },
  {
    id: 'gama', nazev: 'Vasco da Gama do Indie', ikona: '🚢', plavba: true, popis: 'První cesta z Evropy do Indie po moři kolem Afriky (1497–1499).',
    kroky: [
      { nadpis: 'Lisabon', bod: [-9.14, 38.7], zoom: 6, wiki: 'Vasco da Gama', text: '8. července 1497 vyplul Vasco da Gama se čtyřmi loděmi z Lisabonu. Chtěl najít cestu do Indie po moři – kolem Afriky.' },
      { nadpis: 'Mys Dobré naděje', bod: [18.47, -34.6], zoom: 5, pres: [[-19, 15], [-26, -8], [-12, -30]], wiki: 'Mys Dobré naděje', text: 'V listopadu 1497 obeplul jižní cíp Afriky. Předtím se plavil přes tři měsíce po oceánu bez pohledu na pevninu – déle než kterýkoli Evropan před ním.' },
      { nadpis: 'Mosambik', bod: [40.73, -15.03], zoom: 6, pres: [[33, -35.5], [41, -25]], wiki: 'Mosambik (ostrov)', text: 'Na východním pobřeží Afriky potkali arabské obchodníky, kteří obchodovali se zlatem, slonovinou a kořením.' },
      { nadpis: 'Malindi', bod: [40.12, -3.22], zoom: 6, pres: [[42, -10]], wiki: 'Malindi', text: 'V přístavu Malindi v dnešní Keni získal zkušeného lodivoda, který znal cestu přes Indický oceán.' },
      { nadpis: 'Kalikat, Indie', bod: [75.78, 11.25], zoom: 6, pres: [[52, 2.5], [66, 8]], wiki: 'Kóžikkót', text: '20. května 1498 doplul do Kalikatu v Indii. Byl to první Evropan, který se do Indie dostal po moři kolem Afriky.' },
      { nadpis: 'Návrat do Lisabonu', bod: [-9.14, 38.7], zoom: 3.2, pres: [[58, 2], [42, -9], [35, -36], [10, -32], [-12, -2], [-21, 16]], wiki: 'Lisabon', text: 'Cesta zpět byla velmi těžká – mnoho námořníků zemřelo na kurděje, nemoc z nedostatku vitamínu C. Do Portugalska se vrátil v roce 1499.' },
    ],
  },
  {
    id: 'cook', nazev: 'Kapitán Cook v Tichomoří', ikona: '⚓', plavba: true, popis: 'První plavba Jamese Cooka na lodi Endeavour (1768–1771).',
    kroky: [
      { nadpis: 'Plymouth, Anglie', bod: [-4.14, 50.37], zoom: 6, wiki: 'James Cook', text: '26. srpna 1768 vyplul kapitán James Cook z Anglie na lodi Endeavour. Měl pozorovat vzácný přechod Venuše přes Slunce a pátrat po neznámé jižní pevnině.' },
      { nadpis: 'Mys Horn', bod: [-67.27, -55.98], zoom: 5, pres: [[-14, 32], [-25, 5], [-40, -24], [-56, -42], [-64.5, -54]], wiki: 'Mys Horn', text: 'V lednu 1769 obeplul mys Horn, jižní cíp Ameriky. Bývají tu obrovské vlny a bouře.' },
      { nadpis: 'Tahiti', bod: [-149.57, -17.53], zoom: 6, pres: [[-90, -45], [-130, -25]], wiki: 'Tahiti', text: 'V dubnu 1769 dorazil na Tahiti. 3. června tu vědci pozorovali, jak Venuše přechází přes Slunce – z takových měření se dá spočítat, jak daleko je Země od Slunce.' },
      { nadpis: 'Nový Zéland', bod: [178.02, -38.67], zoom: 5, pres: [[-160, -30], [-176, -37]], wiki: 'Nový Zéland', text: 'V říjnu 1769 doplul k Novému Zélandu. Za půl roku obeplul a zmapoval oba jeho hlavní ostrovy.' },
      { nadpis: 'Botany Bay, Austrálie', bod: [151.2, -34.0], zoom: 6, pres: [[171, -41], [160, -38]], wiki: 'Botanický záliv', text: 'V dubnu 1770 přistál na východním pobřeží Austrálie. Zátoku nazval Botany Bay – podle spousty neznámých rostlin, které tu sbírali přírodovědci.' },
      { nadpis: 'Velký bariérový útes', bod: [145.25, -15.47], zoom: 6, pres: [[154, -28], [151.5, -20]], wiki: 'Velký bariérový útes', text: 'V červnu 1770 Endeavour narazil na korálový útes a začal nabírat vodu. Posádka loď zachránila a pak ji celé týdny opravovala na břehu.' },
      { nadpis: 'Zpátky v Anglii', bod: [1.4, 51.22], zoom: 3.2, pres: [[142.5, -10.5], [106.8, -6.0], [80, -22], [19, -35.5], [-6, -12], [-22, 15], [-12, 44]], wiki: 'HMS Endeavour', text: 'Přes Batávii (dnešní Jakartu) a kolem Afriky se Cook v červenci 1771 vrátil do Anglie. Na cestě kolem světa strávil skoro tři roky.' },
    ],
  },
  {
    id: 'amundsen', nazev: 'Amundsen na jižním pólu', ikona: '🛷', plavba: true, popis: 'Závod o jižní pól: Roald Amundsen v letech 1910–1912.',
    kroky: [
      { nadpis: 'Norsko', bod: [7.99, 58.15], zoom: 5, wiki: 'Roald Amundsen', text: 'V srpnu 1910 vyplul Roald Amundsen z Norska na lodi Fram. Všichni si mysleli, že pluje k severnímu pólu.' },
      { nadpis: 'Madeira', bod: [-16.91, 32.65], zoom: 6, pres: [[-5, 50], [-12, 42]], wiki: 'Funchal', text: 'Až na Madeiře prozradil posádce, že poplují na jih – k jižnímu pólu. Chtěl tam být první, dřív než britská výprava Roberta Scotta.' },
      { nadpis: 'Základna Framheim', bod: [-163.7, -78.5], zoom: 4, pres: [[-22, 5], [5, -38], [60, -50], [140, -55], [178, -70]], wiki: 'Rossův šelfový ledovec', text: 'V lednu 1911 přistáli u obrovského ledového šelfu v Antarktidě a postavili základnu Framheim. Tady přečkali polární zimu, kdy slunce vůbec nevychází.' },
      { nadpis: 'Cesta k pólu', bod: [-170, -84], zoom: 4, wiki: 'Antarktida', text: '19. října 1911 vyrazilo pět mužů se čtyřmi saněmi a 52 psy. Museli přejít ledovce a vysoké hory.' },
      { nadpis: 'Jižní pól', bod: [0, -85], zoom: 2.6, wiki: 'Jižní pól', text: '14. prosince 1911 stanuli jako první lidé na jižním pólu. Scottova výprava sem dorazila o pět týdnů později.' },
      { nadpis: 'Návrat na základnu', bod: [-163.7, -78.5], zoom: 4, pres: [[-170, -84]], wiki: 'Fram', text: '25. ledna 1912 se všech pět mužů vrátilo zdraví zpátky do Framheimu. Cesta k pólu a zpět jim trvala 99 dní.' },
    ],
  },
  {
    id: 'livingstone', nazev: 'Livingstone napříč Afrikou', ikona: '🧭', plavba: true, popis: 'Skotský lékař a cestovatel David Livingstone přešel Afriku od oceánu k oceánu (1841–1873).',
    kroky: [
      { nadpis: 'Kapské Město', bod: [18.42, -33.92], zoom: 5, wiki: 'David Livingstone', text: 'V roce 1841 připlul mladý skotský lékař a misionář David Livingstone do jižní Afriky. Chtěl léčit lidi a poznat vnitrozemí, kam se Evropané skoro nedostali.' },
      { nadpis: 'Luanda', bod: [13.23, -8.84], zoom: 5, pres: [[24.5, -21], [23.8, -18.1], [18, -12]], wiki: 'Luanda', text: 'Z jihu Afriky se vydal na sever a pak na západ. V roce 1854 došel přes savany a pralesy až k Atlantskému oceánu do Luandy.' },
      { nadpis: 'Viktoriiny vodopády', bod: [25.857, -17.925], zoom: 7, pres: [[18, -12], [23.8, -18.1]], wiki: 'Viktoriiny vodopády', text: 'Pak se vrátil napříč Afrikou na východ. V listopadu 1855 uviděl obrovský vodopád, kterému místní říkají Mosi-oa-Tunya – „kouř, který hřmí“. Pojmenoval ho po britské královně Viktorii.' },
      { nadpis: 'Quelimane', bod: [36.89, -17.88], zoom: 6, pres: [[30, -16.5], [33.5, -16.2]], wiki: 'Quelimane', text: 'V květnu 1856 došel k Indickému oceánu. Přešel tak celou jižní Afriku – od Atlantského až k Indickému oceánu.' },
      { nadpis: 'Setkání u jezera Tanganika', bod: [29.68, -4.91], zoom: 6, pres: [[39.3, -6.8], [35, -6]], wiki: 'Henry Morton Stanley', text: 'Později hledal prameny Nilu a léta o něm nikdo nevěděl. Novinář Henry Morton Stanley ho vyrazil hledat a v roce 1871 ho našel u jezera Tanganika. Pozdravil ho slavnou větou: „Doktor Livingstone, předpokládám?“' },
      { nadpis: 'Jezero Bangweulu', bod: [29.75, -11.4], zoom: 6, wiki: 'Bangweulu', text: 'Livingstone zemřel v roce 1873 nedaleko jezera Bangweulu. Jeho věrní pomocníci Susi a Chuma nesli jeho tělo přes tisíc kilometrů k moři, aby mohl být pohřben doma v Británii.' },
    ],
  },
  {
    id: 'marco-polo', nazev: 'Marco Polo do Číny', ikona: '🏯', plavba: true, popis: 'Benátčan Marco Polo putoval po Hedvábné stezce ke dvoru mongolského chána Kublaje a zpátky se vrátil po moři (1271–1295).',
    kroky: [
      { nadpis: 'Benátky', bod: [12.33, 45.44], zoom: 6, wiki: 'Marco Polo', text: 'V roce 1271 vyrazil sedmnáctiletý Marco Polo z Benátek s tatínkem Niccolem a strýcem Maffeem. Do Číny jim cesta trvala skoro čtyři roky.' },
      { nadpis: 'Akko', bod: [35.07, 32.93], zoom: 6, pres: [[18.5, 40], [22, 36.5], [28, 35]], wiki: 'Akko', text: 'Nejdřív se plavili přes Středozemní moře do přístavu Akko ve Svaté zemi. Odtud pokračovali po souši přes dnešní Turecko a Írán.' },
      { nadpis: 'Hormuz', bod: [56.45, 27.1], zoom: 5, pres: [[35.8, 36.8], [41.3, 39.9], [46.3, 38.08], [54.37, 31.9], [57.08, 30.28]], wiki: 'Hormuz', text: 'V přístavu Hormuz chtěli nasednout na loď do Indie. Lodě sešité provazy jim ale připadaly moc chatrné, a tak šli dál po souši.' },
      { nadpis: 'Pamír – Střecha světa', bod: [73.5, 37.5], zoom: 5, pres: [[57.08, 30.28], [61, 33], [66.9, 36.75], [70.5, 37.1]], wiki: 'Pamír', text: 'Pak přešli vysoké hory Pamír, kterým se říká Střecha světa. Marco psal, že je tu taková výška a zima, že oheň nehřeje jako jinde a jídlo se špatně vaří.' },
      { nadpis: 'Kašgar', bod: [75.99, 39.47], zoom: 6, wiki: 'Kašgar', text: 'Za horami leží oáza Kašgar. Odtud vedla Hedvábná stezka kolem pouště Taklamakan – karavany velbloudů tudy vozily hedvábí, koření a drahé kameny.' },
      { nadpis: 'Přes poušť', bod: [94.66, 40.14], zoom: 5, pres: [[77.24, 38.4], [79.92, 37.11], [85.53, 38.13], [89.5, 39.6]], wiki: 'Tun-chuang', text: 'Cesta přes poušť trvala přes měsíc. Marco vyprávěl, že se tu dá snadno zabloudit a že poutníci v noci slyší podivné hlasy. Na jejím konci leží oáza Tun-chuang.' },
      { nadpis: 'Letní palác Šang-tu', bod: [116.18, 42.36], zoom: 6, pres: [[100.45, 38.93], [106.2, 38.5], [111.7, 40.8]], wiki: 'Šang-tu', text: 'V roce 1275 dorazili do letního paláce mongolského vládce Kublaje v Šang-tu. Chán si Marca oblíbil a posílal ho jako svého vyslance po celé říši.' },
      { nadpis: 'Chánbalyk – dnešní Peking', bod: [116.4, 39.9], zoom: 7, wiki: 'Kublaj', text: 'Hlavní město Chánbalyk – dnešní Peking – Marca ohromilo. Viděl tu papírové peníze, černé kameny, které hoří jako dřevo (uhlí), a poštu s koňmi, která donesla zprávu přes celou říši.' },
      { nadpis: 'Sumatra', bod: [95.3, 5.55], zoom: 5, pres: [[117.5, 31], [118.6, 24.9], [109.5, 12.5], [104.5, 1.5]], wiki: 'Sumatra', text: 'Po sedmnácti letech v Číně se Polové vraceli po moři. Doprovázeli mongolskou princeznu, která se měla vdávat v Persii. Na Sumatře čekali pět měsíců, než začal foukat správný vítr.' },
      { nadpis: 'Zpátky v Benátkách', bod: [12.33, 45.44], zoom: 5, pres: [[80.5, 5.8], [73, 15], [56.45, 27.1], [46.3, 38.08], [39.72, 41.0], [28.98, 41.0], [22, 36.5], [18.5, 40]], wiki: 'Milion (kniha)', text: 'V roce 1295 se po čtyřiadvaceti letech vrátili domů. Později Marco vyprávěl o cestě ve vězení spoluvězni a vznikla slavná kniha Milion. Mnozí mu nevěřili – prý ale řekl, že nevyprávěl ani polovinu toho, co viděl.' },
    ],
  },
  {
    id: 'prvni-lide', nazev: 'Cesta prvních lidí', ikona: '👣', popis: 'Jak lidé z Afriky obsadili celý svět – pěšky, na vorech a po suchém mostě do Ameriky. Trvalo to desítky tisíc let.',
    kroky: [
      { nadpis: 'Afrika – kolébka lidí', bod: [36.5, 5], zoom: 3.2, wiki: 'Člověk moudrý', text: 'Nejstarší kosti lidí, jako jsme my – druhu člověk moudrý (Homo sapiens) – jsou staré asi 300 000 let a našli je v Africe. Odtud pocházíme všichni.' },
      { nadpis: 'Z Afriky do Asie', bod: [43.4, 12.6], zoom: 4.5, wiki: 'Rudé moře', text: 'Asi před 70 000 až 60 000 lety se skupiny lidí vydaly z Afriky do Asie – možná přes úzký průliv u Arabského poloostrova, když bylo moře mělčí.' },
      { nadpis: 'Na vorech do Austrálie', bod: [133, -20], zoom: 3, wiki: 'Austrálie', text: 'Asi před 50 000 lety (možná i dřív) přepluli lidé na vorech nebo kánoích moře mezi ostrovy a dostali se až do Austrálie.' },
      { nadpis: 'Do Evropy', bod: [15, 48], zoom: 4, wiki: 'Neandertálec', text: 'Do Evropy přišli lidé jako my asi před 45 000 lety. Potkali tu neandertálce – jiný druh lidí, kteří pak vymřeli.' },
      { nadpis: 'Lovci mamutů na Moravě', bod: [16.65, 48.88], zoom: 9, wiki: 'Věstonická venuše', text: 'U Dolních Věstonic žili lovci mamutů. Z pálené hlíny tu vyrobili sošku ženy – Věstonickou venuši. Je stará asi 30 000 let a patří k nejstarším keramickým soškám na světě.' },
      { nadpis: 'Po suchu do Ameriky', bod: [-168, 65], zoom: 3.5, wiki: 'Beringie', text: 'V době ledové bylo v ledovcích tolik vody, že moře kleslo a mezi Asií a Amerikou vznikl suchý most – Beringie. Po něm přešli lidé do Ameriky nejméně před 15 000 lety.' },
      { nadpis: 'Až na jih Ameriky', bod: [-73, -41.5], zoom: 3.5, wiki: 'Chile', text: 'Lidé se pak rychle rozšířili až na jih. Na místě zvaném Monte Verde v Chile žili už asi před 14 500 lety.' },
      { nadpis: 'Poslední velké ostrovy', bod: [174.8, -41], zoom: 4, wiki: 'Maorové', text: 'Nejpozději lidé doplouvali na ostrovy v Tichém oceánu. Nový Zéland osídlili Polynésané – Maorové – až kolem roku 1300. Teprve tehdy byla obydlená skoro celá Země.' },
    ],
  },
  {
    id: 'cas-cesko', nazev: 'Cesta časem po Česku', ikona: '⏳',
    popis: 'Od Římanů a Velké Moravy přes Karla IV. a Napoleona až k Československu a dnešnímu Česku – na mapách minulosti.',
    kroky: [
      { nadpis: 'Římané a Germáni', dejiny: 117, bod: [16.6, 48.9], zoom: 4.4, wiki: 'Římská říše', text: 'Za císaře Trajána sahala Římská říše až k Dunaji. U Mušova na jižní Moravě stávala římská vojenská stanice. Na našem území tehdy žili germánští Markomani a Kvádové – v mapě tu proto žádný stát není.' },
      { nadpis: 'Velká Morava', dejiny: 880, bod: [17.08, 48.8], zoom: 4.8, wiki: 'Velkomoravská říše', text: 'Za knížete Svatopluka byla Velkomoravská říše nejmocnějším slovanským státem. Jedním z jejích center bylo hradiště Mikulčice. Konstantin a Metoděj sem přinesli slovanské písmo – hlaholici.' },
      { nadpis: 'Král železný a zlatý', dejiny: 1270, bod: [15.2, 48.6], zoom: 3.9, wiki: 'Přemysl Otakar II.', text: 'Přemysl Otakar II. vládl od Krkonoš až k Jadranu. Říkali mu král železný – pro sílu jeho vojska – a zlatý – pro bohatství ze stříbrných dolů.' },
      { nadpis: 'Karel IV.', dejiny: 1378, bod: [14.42, 50.09], zoom: 4.6, wiki: 'Karel IV.', text: 'Karel IV. byl českým králem a římským císařem. Praha patřila k největším městům Evropy – založil tu univerzitu a Nové Město a začal stavět Karlův most.' },
      { nadpis: 'Třicetiletá válka', dejiny: 1648, bod: [14.4, 50.09], zoom: 4.2, wiki: 'Třicetiletá válka', text: 'Válka začala roku 1618 v Praze a trvala třicet let. Skončila Vestfálským mírem v roce 1648. České země pak zůstaly součástí habsburské monarchie.' },
      { nadpis: 'Bitva tří císařů', dejiny: 1812, bod: [16.76, 49.13], zoom: 4.4, wiki: 'Bitva u Slavkova', text: 'Roku 1805 porazil Napoleon u Slavkova u Brna rakouského a ruského císaře. České země tehdy patřily do Rakouského císařství.' },
      { nadpis: 'Rakousko-Uhersko', dejiny: 1914, bod: [16.37, 48.21], zoom: 4, wiki: 'Rakousko-Uhersko', text: 'Naše země byly součástí Rakouska-Uherska s hlavním městem Vídní. V létě 1914 začala první světová válka.' },
      { nadpis: 'Československo', dejiny: 1925, bod: [19, 49], zoom: 4.3, wiki: 'Československo', text: '28. října 1918 vzniklo Československo – od Chebu až po Podkarpatskou Rus. Jeho prvním prezidentem byl Tomáš Garrigue Masaryk.' },
      { nadpis: 'Za železnou oponou', dejiny: 1960, bod: [14.42, 50.09], zoom: 3.4, wiki: 'Železná opona', text: 'Po druhé světové válce ovládli Československo komunisté a Sovětský svaz. Hranici na západ hlídala železná opona – ostnaté dráty a strážní věže.' },
      { nadpis: 'Česko', dejiny: 1993, bod: [15.4, 49.8], zoom: 4.8, wiki: 'Rozdělení Československa', text: '1. ledna 1993 se Československo pokojně rozdělilo na Česko a Slovensko. Od roku 2004 jsou obě země v Evropské unii.' },
    ],
  },
  {
    id: 'vesmir', nazev: 'Na Měsíc a na Mars', ikona: '🚀',
    popis: 'Z mysu Canaveral za Apollem 11 na Měsíc a pak na Mars – k největší sopce, obřímu kaňonu a vozítku Perseverance.',
    kroky: [
      { nadpis: 'Start z Floridy', bod: [-80.6, 28.57], zoom: 8, wiki: 'Apollo 11', text: '16. července 1969 odsud odstartovala obří raketa Saturn V s lodí Apollo 11. K Měsíci, vzdálenému asi 384 000 km, letěla tři dny.' },
      { nadpis: 'Přistání v Moři klidu', planeta: 'mesic', bod: [23.473, 0.674], zoom: 5, wiki: 'Neil Armstrong', text: '20. července 1969 přistál modul Eagle v Moři klidu. Neil Armstrong jako první člověk vstoupil na Měsíc, po něm Buzz Aldrin.' },
      { nadpis: 'Kráter Tycho', planeta: 'mesic', bod: [-11.36, -43.31], zoom: 4.6, wiki: 'Tycho (kráter)', text: 'Kráter Tycho je široký asi 85 km. Světlé paprsky, které z něj vybíhají, uvidíš ze Země i obyčejným dalekohledem.' },
      { nadpis: 'Poslední lidé na Měsíci', planeta: 'mesic', bod: [30.77, 20.19], zoom: 5.5, wiki: 'Apollo 17', text: 'V prosinci 1972 tu byli zatím poslední lidé na Měsíci. Jezdili po něm elektrickým vozítkem a sbírali kameny.' },
      { nadpis: 'Olympus Mons', planeta: 'mars', bod: [-133.8, 18.65], zoom: 3.6, wiki: 'Olympus Mons', text: 'Olympus Mons je největší sopka ve Sluneční soustavě – asi 22 km vysoká, víc než dvakrát vyšší než Mount Everest. Kdyby stála v Evropě, zakryla by celé Česko.' },
      { nadpis: 'Valles Marineris', planeta: 'mars', bod: [-59.2, -13.9], zoom: 3.3, wiki: 'Valles Marineris', text: 'Obří soustava kaňonů – dlouhá přes 4 000 km a hluboká až 7 km. Na Zemi by se táhla přes celou Evropu.' },
      { nadpis: 'Vozítko Perseverance', planeta: 'mars', bod: [77.45, 18.44], zoom: 6, wiki: 'Perseverance', text: 'V kráteru Jezero kdysi opravdu bylo jezero. Od roku 2021 tu jezdí vozítko Perseverance a hledá stopy dávného života. Přivezlo i helikoptéru Ingenuity.' },
    ],
  },
];

const PRAZDNE = { type: 'FeatureCollection', features: [] };

// Čáru rozdělí na 180. poledníku, aby se na glóbu nekreslila přes celou Zemi.
function useky(body) {
  const out = [[body[0]]];
  for (let i = 1; i < body.length; i++) {
    const [x0, y0] = body[i - 1];
    const [x1, y1] = body[i];
    const dx = x1 - x0;
    if (Math.abs(dx) > 180) {
      const x1u = dx > 0 ? x1 - 360 : x1 + 360;
      const okraj = dx > 0 ? -180 : 180;
      const y = y0 + ((okraj - x0) / (x1u - x0)) * (y1 - y0);
      out[out.length - 1].push([okraj, y]);
      out.push([[-okraj, y]]);
    }
    out[out.length - 1].push(body[i]);
  }
  return out.filter((u) => u.length >= 2);
}

export class Vypravy {
  /** @param {object} api – map, panel, zapniVrstvy(ids) → vrátí funkci na vrácení, onKonec(id), posun() */
  constructor(api) {
    this.api = api;
    this.map = api.map;
    this.panel = document.getElementById('vyprava');
    if (this.panel) listovaniPrstem(this.panel);
    this.otevrena = false;
    this.vyprava = null;
    this.krok = 0;
    this.prehrava = false;
    this.cteni = umiCesky();
    this.znacka = null;
    this.zvyraznene = [];
    this.casovac = null;
    // Po návratu do aplikace zámek obrazovky zase zapnout (prohlížeč ho při skrytí stránky pustí).
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && this.vyprava) this.drzObrazovku(true); });
    document.addEventListener('keydown', (e) => {
      if (!this.otevrena || document.querySelector('dialog[open]')) return;
      if (e.key === 'Escape') this.zavri();
      if (this.vyprava && e.key === 'ArrowRight') this.dalsi();
      if (this.vyprava && e.key === 'ArrowLeft') this.zpet();
      // Mezerník = přehrát / pozastavit (ne když je fokus na tlačítku – to mezerník zmáčkne samo).
      if (this.vyprava && e.key === ' ' && umiCesky() && !e.target.closest?.('button, input, textarea, select, a')) {
        e.preventDefault();
        this.prepniPrehravani();
      }
    });
  }

  otevri() {
    this.api.onOtevri?.();
    this.otevrena = true;
    this.panel.hidden = false;
    document.body.classList.add('vyprava-otevrena');
    this.seznam();
  }

  zavri() {
    const byla = this.otevrena;
    this.rozhled = (this.rozhled || 0) + 1;
    this.drzObrazovku(false);
    this.vratVrstvyKroku?.();
    this.vratVrstvyKroku = null;
    this.stop();
    this.uklid();
    this.map.getSource('vyprava-trasa')?.setData(PRAZDNE);
    this.vratVrstvy?.();
    this.vratVrstvy = null;
    this.vyprava = null;
    this.otevrena = false;
    this.panel.hidden = true;
    document.body.classList.remove('vyprava-otevrena');
    if (byla) this.api.onZavreno?.();
  }

  obrazovka(...obsah) {
    this.panel.replaceChildren(
      h('button', { type: 'button', class: 'zavrit', 'aria-label': 'Zavřít výpravu', onclick: () => this.zavri() }, '×'),
      ...obsah.filter(Boolean));
  }

  seznam() {
    this.stop();
    this.uklid();
    this.vratVrstvyKroku?.();
    this.vratVrstvyKroku = null;
    if (this.otevrena) this.api.rezim?.(null);
    this.map.getSource('vyprava-trasa')?.setData(PRAZDNE);
    this.vratVrstvy?.();
    this.vratVrstvy = null;
    this.vyprava = null;
    const hotove = this.api.dokoncene?.() || {};
    // Délka: každá zastávka zabere asi tři čtvrtě minuty (přelet a vyprávění).
    const minut = (v) => Math.max(2, Math.round(v.kroky.length * 0.75));
    const karty = (seznam) => h('div', { class: 'vypravy-seznam' }, ...seznam.map((v) => h('button', { type: 'button', class: 'vyprava-karta', onclick: () => this.start(v) },
      h('span', { class: 'vyprava-ikona', 'aria-hidden': 'true' }, v.ikona),
      h('span', { class: 'vyprava-text' },
        h('strong', {}, v.nazev, hotove[v.id] ? ' ✓' : ''),
        h('small', {}, `${v.popis} · ${v.kroky.length} zastávek · asi ${minut(v)} min`)),
      mapkaTrasy(v.kroky))));
    const r = rozehrana();
    const rv = r && VYPRAVY.find((v) => v.id === r.id);
    const hotovoZastavek = r?.rodinna && Array.isArray(r.navstivene) ? r.navstivene.length : (r?.krok ?? 0) + 1;
    const pokracovat = rv && hotovoZastavek > 1 && hotovoZastavek < rv.kroky.length ? h('button', {
      type: 'button', class: 'tlacitko-start vyprava-pokracovat', onclick: () => {
        if (r.rodinna) this.rodinna = true;
        this.start(rv, r.krok, r.rodinna ? r.navstivene : null);
      },
    }, `▶ Pokračovat: ${rv.ikona} ${rv.nazev}${r.rodinna ? ' 👨‍👩‍👧' : ''} – zastávka ${hotovoZastavek} z ${rv.kroky.length}`) : null;
    // Rodinná výprava (F048): po každé zastávce si rodina odhlasuje, kam poletí dál (ze dvou zastávek, které ještě neviděla).
    const rodinna = h('label', { class: 'vyprava-rodinna' },
      h('input', { type: 'checkbox', class: 'vyprava-rodinna-volba', checked: !!this.rodinna, onchange: (e) => { this.rodinna = e.currentTarget.checked; } }),
      ' 👨‍👩‍👧 Rodinná výprava – kam poletíte dál, rozhodne hlasování (objevné plavby jedou podle mapy)');
    this.obrazovka(
      h('p', { class: 'nadtitul' }, 'Výpravy s průvodcem'),
      h('h2', {}, 'Kam se vydáme?'),
      h('p', { class: 'vyprava-uvod' }, 'Glóbus poletí z místa na místo a u každé zastávky ti něco poví.',
        umiCesky() ? ' Texty umí i přečíst nahlas.' : ''),
      pokracovat,
      rodinna,
      // V prosinci (do Tří králů) jsou Vánoce ve světě první.
      karty(VYPRAVY.filter((v) => !v.plavba).sort((a, b) => (b.id === 'vanoce' && jeAdvent()) - (a.id === 'vanoce' && jeAdvent()))),
      h('h3', { class: 'vypravy-nadpis' }, '⛵ Objevné plavby'),
      karty(VYPRAVY.filter((v) => v.plavba)));
  }

  // Obrazovka nezhasne, dokud výprava běží (průvodce čte a glóbus letí) – na tabletu by jinak po chvíli usnula.
  async drzObrazovku(zap) {
    try {
      if (zap && !this.zamek && 'wakeLock' in navigator && document.visibilityState === 'visible') {
        this.zamek = await navigator.wakeLock.request('screen');
        this.zamek.addEventListener?.('release', () => { this.zamek = null; });
      } else if (!zap && this.zamek) {
        const z = this.zamek;
        this.zamek = null;
        await z.release();
      }
    } catch { /* zařízení to nedovolí – nevadí */ }
  }

  start(v, odKroku = 0, navstivene = null) {
    this.drzObrazovku(true);
    this.vyprava = v;
    this.krok = Math.max(0, Math.min(odKroku, v.kroky.length - 1));
    // Rodinná výprava: pořadí zastávek si vybírá rodina – pamatuje se, kde už byla (Zpět vrací po vlastní cestě).
    this.rodinnaVyprava = !!this.rodinna && !v.plavba;
    this.navstivene = this.rodinnaVyprava ? (Array.isArray(navstivene) && navstivene.length ? navstivene.filter((i) => i >= 0 && i < v.kroky.length) : [this.krok]) : null;
    this.vratVrstvy?.();
    this.vratVrstvy = v.vrstvy ? this.api.zapniVrstvy(v.vrstvy) : null;
    this.prehrava = this.cteni;
    this.vedelStaty = new Map(); // stát → zastávka, u které se ukázalo „Věděl jsi?“
    this.ukazKrok();
  }

  // „Věděl jsi?“ (F047): u první zastávky v každém státě zajímavost o tom státu (při návratu na zastávku se ukáže znovu).
  async pridejVedelJsi(id, el) {
    if (!id || !this.api.vedelJsi) return;
    const krok = this.krok;
    this.vedelStaty ||= new Map();
    if (this.vedelStaty.has(id) && this.vedelStaty.get(id) !== krok) return;
    const t = await this.api.vedelJsi(id);
    if (!t || !el.isConnected || this.krok !== krok || el.parentNode.querySelector('.vyprava-vedel')) return;
    this.vedelStaty.set(id, krok);
    el.after(h('p', { class: 'vyprava-vedel' }, h('strong', {}, '💡 Věděl jsi? '), t));
  }

  ukazKrok() {
    clearTimeout(this.casovac);
    this.uklid();
    const v = this.vyprava;
    const k = v.kroky[this.krok];
    ulozRozehranou({ id: v.id, krok: this.krok, t: Date.now(), ...(this.rodinnaVyprava ? { rodinna: true, navstivene: this.navstivene } : {}) });
    const rodinna = this.rodinnaVyprava;
    const poradi = rodinna ? this.navstivene.length : this.krok + 1;
    const posledni = rodinna ? this.navstivene.length >= v.kroky.length : this.krok === v.kroky.length - 1;
    const foto = h('div', { class: 'vyprava-foto' });
    if (k.wiki) {
      this.api.souhrn(k.wiki).then((s) => {
        if (s?.thumbnail?.source && foto.isConnected) {
          foto.replaceChildren(h('img', { src: ostrejsiNahled(s), alt: `Obrázek: ${k.nadpis}`, loading: 'lazy' }), ...[popisekFotky(souborCommons(s.originalimage?.source || s.thumbnail.source))].filter(Boolean));
        }
      });
    }
    // Fotku další zastávky stáhnout předem – po „Další“ se ukáže hned.
    const dalsiKrok = rodinna ? null : v.kroky[this.krok + 1];
    if (dalsiKrok?.wiki) this.api.souhrn(dalsiKrok.wiki).then((s) => { if (s?.thumbnail?.source) new Image().src = ostrejsiNahled(s); }).catch(() => {});
    this.tlacitkoPrehrat = h('button', {
      type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.prepniPrehravani(),
      title: 'Číst nahlas a pokračovat samo',
    }, this.prehrava ? '⏸ Pozastavit' : '▶ Přehrávat');
    const textKroku = h('p', { class: 'vyprava-krok-text' }, k.text);
    this.obrazovka(
      h('div', { class: 'kviz-hlava' }, h('span', {}, `${v.ikona} ${v.nazev}${rodinna ? ' 👨‍👩‍👧' : ''}`), h('span', { class: 'kviz-body' }, `${poradi} / ${v.kroky.length}`)),
      h('div', { class: 'kviz-prubeh' }, h('span', { style: `width:${(poradi / v.kroky.length) * 100}%` })),
      h('h2', {}, k.nadpis, tlacitkoCti(textKroku, 'Přečíst zastávku', { uvod: k.nadpis })),
      foto,
      textKroku,
      h('div', { class: 'vyprava-ovladani' },
        h('button', { type: 'button', class: 'tlacitko-sekundarni', disabled: rodinna ? this.navstivene.length <= 1 : this.krok === 0, onclick: () => this.zpet() }, '◀ Zpět'),
        umiCesky() ? this.tlacitkoPrehrat : null,
        h('button', { type: 'button', class: 'tlacitko-start', onclick: () => (posledni ? this.konec() : this.dalsi()) }, posledni ? 'Dokončit ✓' : 'Další ▶')),
      h('div', { class: 'vyprava-rozhled' }, h('button', { type: 'button', class: 'odkaz-tlacitko vyprava-rozhledni', onclick: () => this.rozhledniSe(k) }, '🔭 Rozhlédni se kolem')),
      h('button', { type: 'button', class: 'odkaz-tlacitko vyprava-zpet', onclick: () => this.seznam() }, '← Jiná výprava'));

    // Režim „Čti mi nahlas“: krok se přečte sám (při přehrávání ho čte přehrávání).
    if (!this.prehrava) ctiSam(null, { prvek: textKroku, uvod: k.nadpis, zpozdeni: 900 });
    this.api.rezim?.(k);
    this.vratVrstvyKroku?.();
    this.vratVrstvyKroku = k.vrstvy ? this.api.zapniVrstvy(k.vrstvy) : null;
    const zoom = this.api.zoomProSirku ? this.api.zoomProSirku(k.zoom, k.bod[1]) : k.zoom;
    this.rozhled = (this.rozhled || 0) + 1; // otáčení z „Rozhlédni se“ na předchozí zastávce skončí
    this.map.flyTo({ center: k.bod, zoom, pitch: k.pitch ?? 0, bearing: k.bearing ?? 0, offset: this.api.posun(), duration: 4200 }); // při „omezeném pohybu“ v systému skočí rovnou
    Promise.resolve(this.api.navstivBod?.(k.bod)).then((id) => this.pridejVedelJsi(id, textKroku));
    this.znacka = new maplibregl.Marker({ element: h('div', { class: 'kviz-pulz-obal', 'aria-hidden': 'true' }, h('div', { class: 'kviz-pulz' })) })
      .setLngLat(k.bod).addTo(this.map);
    if (k.reka) this.zvyrazniReku(k.reka);
    if (v.plavba) this.nakresliTrasu(v, this.krok);
    if (this.prehrava) this.prectiAPokracuj(k);
  }

  // Objevné plavby: proplutá část trasy plnou čarou, zbytek čárkovaně.
  nakresliTrasu(v, krok) {
    const body = (k) => [...(k.pres || []), k.bod];
    const vse = v.kroky.flatMap(body);
    const hotovo = v.kroky.slice(0, krok + 1).flatMap(body).length;
    const cara = (druh, b) => (b.length >= 2 ? [{ type: 'Feature', properties: { druh }, geometry: { type: 'MultiLineString', coordinates: useky(b) } }] : []);
    this.map.getSource('vyprava-trasa')?.setData({
      type: 'FeatureCollection', features: [...cara('hotovo', vse.slice(0, hotovo)), ...cara('zbyva', vse.slice(hotovo - 1))],
    });
  }

  prectiAPokracuj(k) {
    // Počkat, až glóbus doletí, pak číst; po dočtení chvilku počkat a jít dál.
    clearTimeout(this.casovac);
    const id = this.krok;
    this.casovac = setTimeout(() => {
      if (!this.prehrava || this.krok !== id || !this.vyprava) return;
      const dal = () => {
        this.casovac = setTimeout(() => {
          if (!this.prehrava || this.krok !== id || !this.vyprava) return;
          if (this.krok < this.vyprava.kroky.length - 1) this.dalsi(); else this.konec();
        }, 1800);
      };
      const text = this.panel?.querySelector('.vyprava-krok-text');
      if (!(text ? ctiPrvek(text, { uvod: k.nadpis, onEnd: dal }) : false)) dal();
    }, 3600);
  }

  prepniPrehravani() {
    this.prehrava = !this.prehrava;
    this.tlacitkoPrehrat.textContent = this.prehrava ? '⏸ Pozastavit' : '▶ Přehrávat';
    if (this.prehrava) this.prectiAPokracuj(this.vyprava.kroky[this.krok]);
    else this.stop(false);
  }

  stop(uplne = true) {
    clearTimeout(this.casovac);
    ztlum();
    if (uplne) this.prehrava = false;
  }

  dalsi() {
    if (this.rodinnaVyprava) return this.hlasovani();
    if (!this.vyprava || this.krok >= this.vyprava.kroky.length - 1) return;
    ztlum();
    this.krok += 1;
    this.ukazKrok();
  }

  // Hlasování rodiny (F048): dvě zastávky, které ještě neviděli (další podle mapy a jedna jiná). Každý klepne
  // na tu svou, „Letíme!“ vybere tu s víc hlasy (při shodě rozhodne los).
  hlasovani() {
    const v = this.vyprava;
    if (!v) return;
    const zbyva = v.kroky.map((_, i) => i).filter((i) => !this.navstivene.includes(i));
    if (!zbyva.length) return this.konec();
    const jdi = (i) => {
      ztlum();
      this.krok = i;
      this.navstivene.push(i);
      this.ukazKrok();
    };
    if (zbyva.length === 1) return jdi(zbyva[0]);
    this.stop(false);
    this.uklid();
    const prvni = zbyva.find((i) => i > this.krok) ?? zbyva[0];
    const jine = zbyva.filter((i) => i !== prvni);
    const moznosti = [prvni, jine[Math.floor(Math.random() * jine.length)]];
    const hlasy = new Map(moznosti.map((i) => [i, 0]));
    const pocty = new Map();
    const karty = moznosti.map((i) => {
      const k = v.kroky[i];
      const pocet = h('strong', { class: 'vyprava-hlasy', 'aria-live': 'polite' }, '0');
      pocty.set(i, pocet);
      return h('button', { type: 'button', class: 'vyprava-volba', 'data-krok': String(i), onclick: () => {
        hlasy.set(i, hlasy.get(i) + 1);
        pocet.textContent = String(hlasy.get(i));
      } }, h('span', { class: 'vyprava-volba-nadpis' }, k.nadpis), h('span', { class: 'vyprava-volba-hlas' }, '👍 ', pocet));
    });
    this.obrazovka(
      h('div', { class: 'kviz-hlava' }, h('span', {}, `${v.ikona} ${v.nazev} 👨‍👩‍👧`), h('span', { class: 'kviz-body' }, `${this.navstivene.length} / ${v.kroky.length}`)),
      h('h2', {}, '🗳️ Kam poletíme dál?'),
      h('p', {}, 'Každý klepne na zastávku, kam chce letět. Pak stiskněte „Letíme!“.'),
      h('div', { class: 'vyprava-volby' }, ...karty),
      h('div', { class: 'vyprava-ovladani' },
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.ukazKrok() }, '◀ Zpět k zastávce'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni vyprava-los', onclick: () => jdi(moznosti[Math.floor(Math.random() * moznosti.length)]) }, '🎲 Rozhodni za nás'),
        h('button', { type: 'button', class: 'tlacitko-start vyprava-letime', onclick: () => {
          const nejvic = Math.max(...hlasy.values());
          const vitezove = moznosti.filter((i) => hlasy.get(i) === nejvic);
          jdi(vitezove[Math.floor(Math.random() * vitezove.length)]);
        } }, 'Letíme! ✈️')));
    ctiSam('Kam poletíme dál? Hlasujte!');
  }

  // Rozhlédni se (F046): glóbus se na zastávce nakloní a za 10 s se otočí dokola, pak se vrátí do pohledu zastávky.
  // Při omezeném pohybu (nastavení systému) jen nakloní.
  rozhledniSe(k) {
    const m = this.map;
    const zacatek = m.getBearing();
    const generace = (this.rozhled = (this.rozhled || 0) + 1);
    m.easeTo({ pitch: 58, duration: 1200 });
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    let t0 = null;
    const krok = (t) => {
      if (this.rozhled !== generace) return;
      t0 ??= t;
      const p = Math.min(1, (t - t0) / 10_000);
      m.setBearing(zacatek + 360 * p);
      if (p < 1) requestAnimationFrame(krok);
      else m.easeTo({ pitch: k.pitch ?? 0, bearing: k.bearing ?? 0, duration: 1200 });
    };
    setTimeout(() => { if (this.rozhled === generace) requestAnimationFrame(krok); }, 1300);
  }

  zpet() {
    if (this.rodinnaVyprava) {
      if (this.navstivene.length <= 1) return;
      ztlum();
      this.navstivene.pop();
      this.krok = this.navstivene[this.navstivene.length - 1];
      return this.ukazKrok();
    }
    if (!this.vyprava || this.krok === 0) return;
    ztlum();
    this.krok -= 1;
    this.ukazKrok();
  }

  konec() {
    const v = this.vyprava;
    ulozRozehranou(null);
    this.drzObrazovku(false);
    this.stop();
    this.uklid();
    if (v.plavba) this.nakresliTrasu(v, v.kroky.length - 1);
    this.api.onKonec?.(v.id);
    this.obrazovka(
      h('p', { class: 'nadtitul' }, 'Výprava dokončena'),
      h('h2', {}, `${v.ikona} ${v.nazev} ✓`),
      h('p', { class: 'kviz-hvezdy' }, '🏁'),
      h('p', {}, 'Skvělá cesta! Do cestovatelského pasu ti přibylo razítko za výpravu.'),
      h('div', { class: 'kviz-tlacitka vyprava-konec-tlacitka' },
        h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.seznam() }, 'Další výprava'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni vyprava-list', onclick: () => Promise.all([import('./tisk-kraje.js?v=c4cc8fdf'), import('./denik.js?v=c4cc8fdf').then((d) => d.qrOdkazu(`?vyprava=${encodeURIComponent(v.id)}`)).catch(() => ''),
          import('./rodice-zaklad.js?v=c4cc8fdf').catch(() => null)])
          .then(([m, qr, r]) => m.tiskniHtml(htmlListuVypravy(v, qr, r?.jmenoNaList() || '', r?.datumNaList() || ''))) }, '🖨️ Pracovní list'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.zavri() }, 'Zavřít')),
      this.api.coDal?.(v.id));
    this.pridejKvizVypravy(v, this.panel?.querySelector('.vyprava-konec-tlacitka'));
  }

  // Kvíz z výpravy (F038): „Ve kterém státě je zastávka …?“ – jen u výprav přes aspoň tři státy
  // a bez zastávek, které název státu prozradí už v nadpisu („Finsko – Santa na polárním kruhu“).
  async pridejKvizVypravy(v, misto) {
    if (!misto || !this.api.statyBodu || !this.api.kviz) return;
    const staty = await this.api.statyBodu(v.kroky.map((k) => k.bod)).catch(() => []);
    if (!misto.isConnected) return; // mezitím odešel jinam
    const bezDia = (t) => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    const zastavky = v.kroky.map((k, i) => ({ k, s: staty[i] })).filter(({ k, s }) => s && !bezDia(k.nadpis).includes(bezDia(s.name).slice(0, 4)));
    const ruzne = [...new Map(staty.filter(Boolean).map((s) => [s.id, s])).values()];
    if (ruzne.length < 3 || zastavky.length < 3) return;
    misto.prepend(h('button', {
      type: 'button', class: 'tlacitko-start vyprava-kviz', onclick: () => {
        const michej = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((x) => x[1]);
        const otazky = michej(zastavky).slice(0, 8).map(({ k, s }) => {
          const jine = michej(ruzne.filter((x) => x.id !== s.id)).slice(0, 3).map((x) => x.name);
          return { q: `🧭 Ve kterém státě je zastávka „${k.nadpis}“?`, a: s.name, moznosti: michej([s.name, ...jine]), vysvetleni: `${k.nadpis} – ${s.name}.` };
        });
        this.zavri();
        this.api.kviz(`🎯 Kvíz: ${v.nazev}`, otazky);
      },
    }, '🎯 Kvíz z výpravy'));
  }

  // Řeka se zvýrazní žlutě (stejně jako v kvízu) – v Česku podrobná, jinde ze světové vrstvy.
  async zvyrazniReku(nazev) {
    const krok = this.krok;
    await this.api.cesko?.().catch(() => {});
    const platne = () => this.vyprava && this.krok === krok;
    if (!platne()) return;
    const zvyrazni = () => {
      for (const [source, id] of this.zvyraznene) this.map.removeFeatureState({ source, id }, 'kviz');
      this.zvyraznene = [];
      // Podrobná česká řeka má přednost – hrubá světová čára by po přiblížení vedla vedle koryta.
      for (const zdroj of ['cz-reky', 'reky']) {
        if (!this.map.getSource(zdroj)) continue;
        const ids = new Set(this.map.querySourceFeatures(zdroj).filter((f) => f.properties.name === nazev && f.id != null).map((f) => f.id));
        for (const id of ids) {
          this.map.setFeatureState({ source: zdroj, id }, { kviz: 'cil' });
          this.zvyraznene.push([zdroj, id]);
        }
        if (ids.size) break;
      }
    };
    zvyrazni();
    // Po doletu se načtou dlaždice nového místa – zvýraznit znovu.
    this.map.once('idle', () => { if (platne()) zvyrazni(); });
  }

  uklid() {
    this.znacka?.remove();
    this.znacka = null;
    for (const [source, id] of this.zvyraznene) this.map.removeFeatureState({ source, id }, 'kviz');
    this.zvyraznene = [];
  }
}
