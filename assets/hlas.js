import { odemkniMistniHlas, prectiMistne, umiMistniHlas } from './hlas-mistni.js?v=d7fbebec';

// Pro čtení má přednost český hlas zařízení. Při ručním čtení jej může zastoupit přibalený český hlas.
// Delší text se čte po větách (Chrome by jinak dlouhé čtení po chvíli utnul) a čtená věta se dá zvýraznit.
// Cizí slova (anglické názvy států, pozdravy označené jazykem) čte hlas toho jazyka, čísla a jednotky česky
// („643 801 km²“ → „643801 kilometrů čtverečních“, „68,6 mil.“ → „68,6 milionu“).
// Tlačítko 🔊 při čtení ukazuje ⏹ – dalším klepnutím se čtení zastaví.
// Režim „Čti mi nahlas“ (horní lišta, nápověda → Nastavení): karty, otázky, vysvětlení, kroky výprav a oznámení se přečtou samy.
const podpora = typeof window !== 'undefined' && !!window.speechSynthesis && !!window.SpeechSynthesisUtterance;
let hlasy = [];
const KLIC_CTENI = 'globus-cti-nahlas';
const KLIC_RYCHLOST = 'globus-hlas-rychlost';
const KLIC_HLAS = 'globus-hlas-jmeno';
export const RYCHLOSTI_CTENI = { pomalu: ['🐢 Pomalu', 0.72], normalne: ['Normálně', 0.9], rychle: ['🐇 Rychleji', 1.08] };

// Kvalita hlasu: „Prémiový“ a „Vylepšený“ hlas (iPad a Mac si ho umí stáhnout) a „Natural“ (Edge) čtou mnohem
// přirozeněji než základní; hlas v zařízení má přednost před síťovým. Legrační hlasy (Eloquence) až nakonec.
export function kvalitaHlasu(v) {
  const t = `${v?.name || ''} ${v?.voiceURI || ''}`.toLowerCase();
  let b = 0;
  if (/premium|prémiov/.test(t)) b += 4;
  else if (/enhanced|vylepšen|natural|neural/.test(t)) b += 3;
  if (v?.localService) b += 1;
  if (/eloquence|\b(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/.test(t)) b -= 5;
  return b;
}

function nactiHlasy() {
  hlasy = (podpora ? speechSynthesis.getVoices() : []).filter((v) => v.lang?.toLowerCase().replace('_', '-').startsWith('cs'))
    .sort((a, b) => kvalitaHlasu(b) - kvalitaHlasu(a));
  document.body.classList.toggle('hlas-ok', hlasy.length > 0);
  document.body.classList.toggle('hlas-rucni', hlasy.length > 0 || umiMistniHlas);
}

if (typeof document !== 'undefined') nactiHlasy();
if (podpora) {
  speechSynthesis.addEventListener?.('voiceschanged', nactiHlasy);
}

export const umiCesky = () => hlasy.length > 0;
export const umiRucne = () => umiCesky() || umiMistniHlas;
// Výběr českého hlasu (když jich zařízení má víc – třeba Zuzana a Iveta na iPadu).
export const ceskeHlasy = () => hlasy.map((v) => ({ jmeno: v.name, mistni: v.localService, kvalitni: kvalitaHlasu(v) >= 3 }));

// Kde přidat český hlas, když ho zařízení nemá (ukáže se v Nastavení místo voleb čtení).
export function navodHlas(ua = navigator.userAgent, dotyk = navigator.maxTouchPoints || 0) {
  if (!podpora) return 'Pro automatické čtení otevři Glóbus v prohlížeči se systémovým hlasem, třeba v Safari, Chromu nebo Edge.';
  if (/iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && dotyk > 1)) {
    return 'Na iPadu a iPhonu: Nastavení → Přístupnost → Mluvený obsah → Hlasy → Čeština → stáhni hlas (třeba Zuzana, nejlépe „Vylepšený“). Pak glóbus zavři a otevři znovu.';
  }
  if (/Macintosh/.test(ua)) return 'Na Macu: Nastavení systému → Zpřístupnění → Mluvený obsah → Systémový hlas → Spravovat hlasy → Čeština (třeba Zuzana). Pak stránku obnov.';
  if (/Android/.test(ua)) return 'Na Androidu: Nastavení → Jazyky a zadávání → Převod textu na řeč → nainstaluj češtinu. Pak stránku obnov.';
  if (/Windows/.test(ua)) return 'Ve Windows: Nastavení → Čas a jazyk → Řeč → Přidat hlasy → Čeština, pak prohlížeč zavři a otevři znovu. (Microsoft Edge umí česky číst rovnou.)';
  return 'V nastavení zařízení přidej český hlas pro převod textu na řeč a stránku obnov.';
}
export const vybranyHlas = () => cti(KLIC_HLAS);
export const nastavHlas = (jmeno) => zapis(KLIC_HLAS, jmeno || '');

const cti = (klic) => { try { return localStorage.getItem(klic); } catch { return null; } };
const zapis = (klic, hodnota) => { try { localStorage.setItem(klic, hodnota); } catch { /* soukromé okno */ } };
const KLIC_TLAMPACE = 'globus-tlampace';
export function nastavViditelnostTlampacu(ukazat) {
  document.body.classList.toggle('skryte-tlampace', !ukazat);
  zapis(KLIC_TLAMPACE, ukazat ? '1' : '0');
  if (!ukazat && (aktivni?.tlacitko || cekaniNaSlovo)) ztlum();
}
if (typeof document !== 'undefined') document.body.classList.toggle('skryte-tlampace', cti(KLIC_TLAMPACE) === '0');
// Hlasitost čtení (C045): 0–1, výchozí plná – nastavuje se zvlášť od zvukových efektů.
const KLIC_HLASITOST_HLASU = 'globus-hlasitost-hlasu';
export const hlasitostHlasu = () => { const x = cti(KLIC_HLASITOST_HLASU); const n = Number(x); return x === null || !Number.isFinite(n) ? 1 : Math.min(1, Math.max(0, n)); };
export function nastavHlasitostHlasu(v) { zapis(KLIC_HLASITOST_HLASU, String(Math.min(1, Math.max(0, Number(v) || 0)))); }

// Karta se čte zkrátka (C048): první tři údaje a začátek textu – bez dlouhého výčtu čísel. Pamatuje si zařízení.
const KLIC_KRATCE = 'globus-cti-kratce';
export const ctiKratce = () => cti(KLIC_KRATCE) === '1';
export function nastavCtiKratce(zap) { zapis(KLIC_KRATCE, zap ? '1' : '0'); }

// Režim „Čti mi nahlas“ – co se objeví, to se samo přečte.
export const ctiNahlas = () => cti(KLIC_CTENI) === '1';
export function nastavCteni(zapnout) {
  zapis(KLIC_CTENI, zapnout ? '1' : '0');
  if (typeof document !== 'undefined') {
    document.body.classList.toggle('cti-nahlas', !!zapnout);
    document.dispatchEvent(new CustomEvent('globus-cteni', { detail: !!zapnout }));
  }
  if (!zapnout) ztlum();
}
if (typeof document !== 'undefined') document.body.classList.toggle('cti-nahlas', ctiNahlas());

// Bez vlastní volby čte hlas normálně – v režimu pro předškoláky pomaleji.
export const rychlostCteni = () => (RYCHLOSTI_CTENI[cti(KLIC_RYCHLOST)] ? cti(KLIC_RYCHLOST) : cti('globus-predskolak') === '1' ? 'pomalu' : 'normalne');
export const nastavRychlost = (k) => zapis(KLIC_RYCHLOST, RYCHLOSTI_CTENI[k] ? k : 'normalne');

const bezEmoji = (t) => String(t ?? '').replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}️‍⃣]/gu, ' ').replace(/\s+/g, ' ').trim();

// Text → věty (krátké kousky jako „s. š.“ nebo „1. 12.“ se přilepí k další větě, ať se nečte po slovech).
export function rozdelNaVety(text) {
  const casti = String(text ?? '').match(/[^.!?…]+(?:[.!?…]+["“”»)]*|$)\s*/g) || [];
  const vety = [];
  for (const c of casti) {
    const t = c.replace(/\s+/g, ' ');
    if (!t.trim()) continue;
    // Pokračování věty (malé písmeno nebo číslo po tečce: „42. největší“, „1. 12.“) se přilepí k předchozí.
    const pokracuje = /^\s*[\p{Ll}\d]/u.test(t);
    // Tečka za zkratkou („St. Louis“, „sv. Václav“, „např. Praha“) větu nekončí.
    const poZkratce = vety.length && /(^|[^\p{L}])(St|Mt|Ft|Dr|Mr|sv|tzv|např|mj|resp|č)\.\s*$/u.test(vety[vety.length - 1]);
    if (vety.length && (pokracuje || poZkratce || vety[vety.length - 1].trim().length < 18 || t.trim().length < 6)) vety[vety.length - 1] += t;
    else vety.push(t);
  }
  return vety.map((v) => v.trim()).filter(Boolean);
}

// ------------------------------------------------------------ čeština pro hlas: čísla, jednotky a zkratky
// Tvar podle čísla: 1 kilometr, 2 kilometry, 5 kilometrů, 1,5 kilometru.
const JEDNOTKY = [
  ['km²|km2(?!\\d)', ['kilometr čtvereční', 'kilometry čtvereční', 'kilometrů čtverečních', 'kilometru čtverečního']],
  ['m n\\. ?m\\.', ['metr nad mořem', 'metry nad mořem', 'metrů nad mořem', 'metru nad mořem']],
  ['km/h', ['kilometr za hodinu', 'kilometry za hodinu', 'kilometrů za hodinu', 'kilometru za hodinu']],
  ['m²', ['metr čtvereční', 'metry čtvereční', 'metrů čtverečních', 'metru čtverečního']],
  ['mil\\.', ['milion', 'miliony', 'milionů', 'milionu']],
  ['mld\\.', ['miliarda', 'miliardy', 'miliard', 'miliardy']],
  ['tis\\.', ['tisíc', 'tisíce', 'tisíc', 'tisíce']],
  ['km(?!\\p{L})', ['kilometr', 'kilometry', 'kilometrů', 'kilometru']],
  ['cm(?!\\p{L})', ['centimetr', 'centimetry', 'centimetrů', 'centimetru']],
  ['mm(?!\\p{L})', ['milimetr', 'milimetry', 'milimetrů', 'milimetru']],
  ['kg(?!\\p{L})', ['kilogram', 'kilogramy', 'kilogramů', 'kilogramu']],
  ['min(?![\\p{L}.])', ['minuta', 'minuty', 'minut', 'minuty']],
  ['h(?!\\p{L})', ['hodina', 'hodiny', 'hodin', 'hodiny']],
  ['m(?![\\p{L}²])', ['metr', 'metry', 'metrů', 'metru']],
  ['°C', ['stupeň Celsia', 'stupně Celsia', 'stupňů Celsia', 'stupně Celsia']],
  ['°', ['stupeň', 'stupně', 'stupňů', 'stupně']],
  ['%', ['procento', 'procenta', 'procent', 'procenta']],
  ['×', ['krát', 'krát', 'krát', 'krát']],
].map(([vzor, tvary]) => [new RegExp(`(\\d+(?:,\\d+)?)\\s?(?:${vzor})`, 'gu'), tvary]);
function tvarJednotky(cislo, [jedna, dve, pet, desetinne]) {
  if (cislo.includes(',')) return desetinne;
  const n = Number(cislo);
  if (n === 1) return jedna;
  if (n >= 2 && n <= 4) return dve;
  return pet;
}
const ZKRATKY = [
  [/(^|[^\p{L}])s\. ?š\./gu, '$1severní šířky'], [/(^|[^\p{L}])j\. ?š\./gu, '$1jižní šířky'], [/(^|[^\p{L}])v\. ?d\./gu, '$1východní délky'],
  [/(^|[^\p{L}])z\. ?d\./gu, '$1západní délky'], [/(^|[^\p{L}])př\. ?n\. ?l\./gu, '$1před naším letopočtem'], [/(^|[^\p{L}])n\. ?l\./gu, '$1našeho letopočtu'],
  [/(^|[^\p{L}])tzv\./gu, '$1takzvaný'], [/(^|[^\p{L}])např\./gu, '$1například'], [/(^|[^\p{L}])atd\./gu, '$1a tak dále'], [/(^|[^\p{L}])mj\./gu, '$1mimo jiné'],
  [/(^|[^\p{L}])resp\./gu, '$1respektive'], [/(^|[^\p{L}])cca\.?(?!\p{L})/gu, '$1asi'], [/(^|[^\p{L}])č\. ?(?=\d)/gu, '$1číslo '],
];
// Výslovnost cizích názvů pro český hlas (C008, C009): „Bordeaux“ by jinak zaznělo „bor-de-auks“.
// Zápis „psáno=čti“; „*“ na konci = kmen, za kterým může pokračovat cokoli (Rwanda, Rwandy, rwandský).
// Celé slovo končící souhláskou si nechá i českou koncovku (Washingtonu → vošingtonu, New Yorkem → ňújorkem).
const VYSLOVNOST = `
Chile=čile|Chilsk*=čilsk|Uruguay*=urugvaj|Paraguay*=paragvaj|Guine*=gvine|Guyan*=gujan|Ghan*=gan|Zimbabw*=zimbabv|Malawi*=malavi
Botswan*=bocvan|Rwand*=ruand|Lesotho=lesoto|Seychel*=sejšel|Eswatini=esvatyny|Belize=belíz|Nicaragu*=nikaragu|Guatemal*=gvatemal
Sierra Leone=sjera leone|Kiribati=kiribas|Myanmar*=mjanmar|Bhútán*=bútán|Tchaj-wan*=tchajvan|Marshallov*=maršalov|Kuwait=kuvajt
São Tomé=sao tomé|Príncipe=prinsipe|Djibouti=džibuti|Liechtenstein=lichtenštajn|Wales=vejls|Hawaii=havaj
New York=ňújork|Washington, D.C=vošington dý sí|Washington=vošington|Los Angeles=los endželes|Chicago=šikágo|Chicaga=šikága
Chicagu=šikágu|Chicagem=šikágem|Houston=hjúston|Phoenix=fíniks|San Diego=san dyjego|Dallas=delas|San Francisco=san francisko
Seattle=sietl|Detroit=ditrojt|Miami=majami|Baltimore=boltymór|Pittsburgh=picburk|Cincinnati=sinsinety|Milwaukee=milvóký
Kansas City=kenzas sity|St. Louis=sent luis|Virginia Beach=virdžinija bíč|Fort Worth=fort vórs|Fort Lauderdale=fort lódrdejl
Austin=óstin|Raleigh=ráli|Memphis=memfis|Providence=providens|Bridgeport=bridžport|West Palm Beach=vest pám bíč
Hollywood=holivud|Yellowstone=jeloustoun|Grand Canyon=grend keňon|Mississippi=misisipi|Missouri=mizúri|Manhattan=menhetn
Brooklyn=bruklin|Broadway=brodvej|Golden Gate=goldn gejt|Death Valley=det vely|Tennessee=tenesí|Saskatchewan=saskačuan
Athabasca=atabaska|Churchill*=čerčil|Mackenzie=mekenzi|Mackenziov*=mekenziov|Ottaw*=otav|Vancouver=venkúvr|Montréal=monreál
Montreal=monreál|Québec=kvébek|Quebec=kvébek|Calgary=kelgery|Winnipeg=vinipeg|Anchorage=enkoridž|Niagara Falls=nijagara fóls
Multnomah Falls=maltnouma fóls|Sutherland Falls=sazrlend fóls|Black Hills=blek hils|Blue Ridge=blú ridž|Front Range=frant rejndž
Murray=marej|Kuskokwim=kuskokvim|Wabash=vóbeš|San Joaquin=sen voakín|Klamath=klemet|Wasatch=vosač|Ouachita=vošitó
Chugach=čugač|Hamersley=hemrzly|Selwyn=selvin|Bitterroot=bitrůt|Willamette=vilemet|Whitney=vitny|Long Island=long ajlend
Rhode Island=roud ajlend|Robben Island=robn ajlend|National Park=nešnl park|Mount=maunt|Mont Blanc=mon blán
Manchester=menčestr|Liverpool=liverpůl|Birmingham=birmingem|Leeds=lídz|Sheffield=šefíld|Glasgow=glazgou|Edinburgh=edinbra
Newcastle upon Tyne=ňúkasl apon tajn|Newcastle=ňúkasl|Nottingham=notingem|Leicester=lestr|Portsmouth=portsmut
Bournemouth=bórnmut|Middlesbrough=midlzbro|Southampton=sauthemptn|Reading=reding|Brighton=brajtn|Southend-on-Sea=sautend on sí
Cambridge=kejmbridž|Greenwich=grinič|Stonehenge=stounhendž|Buckingham=bakingem|Westminster=vestminstr|Windsor=vinzr
Loch Ness=loch nes|Tower Bridge=tauer bridž|Derwent=dervent|St. George=sent džordž|St. John=sent džon|Saint John=sejnt džon
St. Kitts=sent kits|Saint Kitts=sejnt kits|Georgetown=džordžtaun|George Town=džordž taun
Sydney=sidny|Melbourne=melburn|Brisbane=brizbejn|Perth=pért|Adelaide=edelejd|Canberra=kenbera|Auckland=óklend
Wellington=velington|Christchurch=krajstčérč|Waikato=vajkato|Clutha=klúta|MacDonnell Ranges=makdonl rejndžis|Ayers Rock=érs rok
Port Moresby=port morzby|Bordeaux=bordó|Marseille=marsej|Toulouse=tulúz|Nice=nýs|Lille=lil|Rouen=ruán|Montpellier=monpeljé
Toulon=tulon|Nantes=nant|Strasbourg=strasbúr|Versailles=versaj|Champs-Élysées=šanzelizé|Montmartre=monmartr|Louvre=luvr
Notre-Dame=notrdam|Mont-Saint-Michel=mon sen mišel|Chamonix=šamoni|Cannes=kan|Champagne=šampaň|Provence=provans|Loire=loár
Seina=sena|Seiny=seny|Seině=seně|Seinu=senu|Seinou=senou|Rhôna=róna|Garonne=garon|Ariège=arjéž|Eiffel*=ejfel
Port-au-Prince=port o prens|Cotonou=kotonu|Ouagadougou=vagadugu|Libreville=librevil|Brazzaville=brazavil|Yaoundé=jaunde
Niamey=niamej|Bangui=bangi|Vientiane=vjentian|Port Louis=port luj|Bujumbura=bužumbura|Douala=duala|N'Djamena=ndžamena
Nouakchott=nuakšot|Charleroi=šarlroa|Lausanne=lozan|Saint-Tropez=sen tropé|Saint-Louis=sen luj|Saint-Denis=sen deni
Saint Pierre=sen pjér|Düsseldorf=dyseldorf|Saarbrücken=zárbrykn|Wuppertal=vupertál|Wiesbaden=vízbádn|Heidelberg=hajdlberk
Bielefeld=bílefeld|Augsburg=augsburk|Duisburg=dysburk|Mannheim=manhajm|Stuttgart=štutgart|Hamburg=hamburk|Freiburg=frajburk
Lübeck=lýbek|Salzburg=salcburk|Innsbruck=insbruk|Graz=grác|Neuschwanstein=nojšvanštajn|Zugspitze=cugšpice
Großglockner=grosglokner|St. Gallen=sankt galen|Göteborg=jéteborj|Göta=jéta|Malmö=malmé|Tromsø=tromsé
Vøringsfossen=véringsfosen|Gullfoss=gutlfos|Reykjavík=rejkjavík|Eyjafjallajökull=ejafjatlajékutl|Vatnajökull=vatnajékutl
Geysir=gejsír|Dalälven=dálelven|Kokemäenjoki=kokemeenjoki
Ciudad de México=sjudad de méchiko|México=méchiko|Guadalajara=gvadalachara|Monterrey=monterej|Tijuana=tichuana
Ciudad Juárez=sjudad chuáres|Nezahualcóyotl=nesaualkojotl|Guayaquil=gvajakil|Quito=kito|Medellín=medejín
Barranquilla=barankija|Maracaibo=marakajbo|Maracay=marakaj|Barquisimeto=barkisimeto|Santiago de Chile=santjago de čile
Santiago de los Caballeros=santjago de los kabajeros|Buenos Aires=buenos ajres|Asunción=asunsjón|São Paulo=sao paulo
Rio de Janeiro=rio de žanejro|Janeiro=žanejro|Belo Horizonte=belo orizonte|Brasília=brazílija|Recife=resife|Goiânia=gojánija
Maceió=masejó|Niterói=niterój|São Luís=sao luis|São Francisco=sao fransisko|Jequitinhonha=žekitiňoňa|Xingu=šingu
Iguaçu=iguasú|Iguazú=iguasú|Machu Picchu=mačupikču|Cusco=kusko|Titicaca=titikaka|Tegucigalpa=tegusigalpa
Ciudad de Guatemala=sjudad de gvatemala|San José=san chosé|San Juan=san chuan|San Sebastián=san sebastján
Santa Cruz de la Sierra=santa krus de la sjera|Santa Cruz de Tenerife=santa krus de tenerife|Palma de Mallorca=palma de majorka
Mallorca=majorka|Mallor*=major|A Coruña=a koruňa|Gijón=gichón|Sevilla=sevilja|Valencia=valensija|Murcia=mursija
Aconcagua=akonkagva|Chimborazo=čimboraso|Cotopaxi=kotopachi|Popocatépetl=popokatepetl|Chichén Itzá=čičen ica
Yucatán=jukatán|Teotihuacán=teotiuakán|Cordillera=kordiljera|Blanca=blanka|Sierra=sjera|Occidental=oksidentál|Chiapas=čjapas
Cuchilla Grande=kučija grande|Marañón=maraňón|Usumacinta=usumasinta|Chubut=čubut|Serra do Cachimbo=sera du kašimbu
Serra Tumucumaque=sera tumukumake|Ushuaia=usuaja|Cartagena=kartachena|La Paz=la pas|Mendoza=mendosa
Bologna=boloňa|Cinque Terre=činkve tere|Cagliari=kaljari|Lago Maggiore=lago madžóre
Haiphong=hajfong|Mumbai=mumbaj|Chennai=čenaj|Bangalore=bengalór|Hyderabad=hajdarabád|Taj Mahal=tádž mahal|Thimphu=thimpú
Phnompenh=pnompeň|Phnom Penh=pnompeň|Angkor Wat=angkor vat|Jakarta=džakarta|Yogyakarta=jogjakarta|Cilacap=čilačap
Quezon City=keson sity|Fuji=fudži|K2=ká dvojka|Haifa=hajfa|Chöch chot=chech chot|Hargeysa=hargejsa|Ban Gioc=ban zjok
Johannesburg=johanesburk|Cape Town=kejptaun|Port Elizabeth=port elizabet|Port Harcourt=port harkort|Bloemfontein=blumfontejn
Kinshasa=kinšasa|Lubumbashi=lubumbaši|Mbuji-Mayi=mbudži maji|Abuja=abudža|Accra=akra|Lilongwe=lilongve|Windhoek=vindhuk
Freetown=frítaun|Bissau=bisau|Banjul=bandžul|Yamoussoukro=jamusukro|Casablanca=kasablanka|Marrakech=marákeš
Ruwenzori=ruvenzori|Witwatersrand=vitvotrsrend|Kwango=kvango|Shire=šire
Cook*=kuk|Livingstone=livingston|Magalhães=magaljaeš|Hillary=hilary|Norgay=norgej|Shackleton=šekltn|Drake=drejk
Stanley=stenly|Newton=ňútn|Einstein=ajnštajn|Mozart=mócart|da Vinci=da vinči|Curie=kiry|Lincoln=linkoln|van Gogh=van gog
Picasso=pikaso|Verne=vern|Michelangelo=mikelandželo|Shakespeare=šejkspír|Beethoven=bétóvn|Chopin=šopen
Vasco da Gama=vasko da gama|Freud=frojd|Porsche=porše|Wichterle=vichterle|Garrigue=garyk|Heyrovsk*=hejrovsk|Humboldt=humbolt
Peary=píry
Atapuerca=atapuerka|Bath=bát|Bounty=baunty|Caño Cristales=kaňo kristales|Chicxulub=čikšulub|Cordouan=kordván|Daintree=dejntrí
Didgeridoo=didžeridú|Son Doong=son dong|Eisriesenwelt=ajsrízenvelt|Etosha=etoša|Fagradalsfjall=fagradalsfjatl|Old Faithful=ould fejsful
Fish River=fiš rivr|Ganvié=ganvje|Giethoorn=chíthórn|Heathrow=hítrou|Hillier=hilijer|Jakobshavn=jakobshaun|Jonathan=džonatan
Kansai=kansaj|Kõpu=kypu|Kourou=kurú|Kunshan=kunšan|Lascaux=lasko|Lærdal*=lérdal|Mayflower=mejflauer|Mayrau=majrau|Millau=mijó
Moai=moaj|Moraine Lake=morejn lejk|Moraine=morejn|Newfoundland=ňúfaundlend|Torres del Paine=tores del pajne|Queensland*=kvínslend
Queen Mary=kvín mery|Quijote=kichote|Roraima=rorajma|Sawyer*=sojer|Schwarzwald=švarcvald|Schönbrunn=šénbrun|Skytree=skajtrí
Sulawesi=sulavesi|Taekwondo=tekvondo|Taipei=tajpej|Thar=tár|Thwaites*=tvejts|Treriksröset=trériksréset|Uyuni=ujuni|Vaadhoo=vádú
Waitomo=vajtomo|Weddell*=vedel|Welwitsch*=velvič|Westerheversand=vestrhéfrsand|Whydah=vida|Willendorf*=vilendorf|Wood*=vud
Wrangel*=vrangel|Xochimilco=sočimilko|Yading=jading|Yosemite=jousemity|Éclaireurs=eklérér|Øresund=érsund|Olduvai=olduvaj
Strokkur=strokur|Pamukkale=pamukale|Old Tjikko=ould čiko|Banff=benf|Bryce Canyon=brajs keňon|Bryce=brajs|Redwood=redvud
Dover=douvr|Yukon*=jukon|Wachau=vachau|Þingvellir=tingvetlir|Thingvellir=tingvetlir|Jökulsárlón=jékulsaurlaun|Geiranger*=gejranger
Aletsch*=alač|Kiwis=kívís`;
const KONCOVKY = new Set(['u', 'em', 'a', 'e', 'ě', 'y', 'ou', 'ů', 'ům', 'ech', 'i', 'í', 'ův', 'ova', 'ovu', 'ovo', 'ovi', 'ově', 'ovou', 'ovy', 'ových', 'ovým', 'ské', 'ský', 'ská', 'ského', 'ském', 'skou']);
const SOUHLASKA = /[bcčdďfghjklmnňpqrřsštťvwxzž]$/i;
let vyslovnost = null;
function nactiVyslovnost() {
  const mapa = new Map();
  for (const zaznam of VYSLOVNOST.split(/[|\n]/)) {
    const i = zaznam.indexOf('=');
    if (i < 1) continue;
    let psano = zaznam.slice(0, i).trim();
    const kmen = psano.endsWith('*');
    if (kmen) psano = psano.slice(0, -1);
    const z = { cti: zaznam.slice(i + 1).trim(), kmen };
    mapa.set(psano, z);
    // Kmen i s malým písmenem – přídavná jména (rwandský, chilská).
    if (kmen) mapa.set(psano[0].toLowerCase() + psano.slice(1), z);
  }
  const klice = [...mapa.keys()].sort((a, b) => b.length - a.length).map(escape).join('|');
  return { mapa, vzor: new RegExp(`(^|[^\\p{L}\\p{N}])(${klice})(\\p{L}*)(?!\\p{N})`, 'gu') };
}
export function vyslovCizi(text) {
  vyslovnost ||= nactiVyslovnost();
  const { mapa, vzor } = vyslovnost;
  return String(text ?? '').replace(vzor, (cele, pred, psano, dal) => {
    const z = mapa.get(psano);
    if (!z) return cele;
    if (z.kmen || !dal) return pred + z.cti + dal;
    // „Mount“ v „Mountain“ nebo „Nice“ v „Nicea“ nechat být – jen české koncovky za souhláskou.
    return KONCOVKY.has(dal) && SOUHLASKA.test(psano) && SOUHLASKA.test(z.cti) ? pred + z.cti + dal : cele;
  });
}

export function proRec(text) {
  let t = vyslovCizi(text);
  // Tisíce s mezerou („643 801“, „1 397 880“) jako jedno číslo – jinak by to hlas přečetl jako dvě čísla.
  t = t.replace(/(^|[^\d,])(\d{1,3})((?:[   ]\d{3})+)(?!\d)/g, (_, pred, a, b) => `${pred}${a}${b.replace(/[   ]/g, '')}`);
  // Časy „15:30“ → „15 hodin 30 minut“ (hodiny 0–23, dvoumístné minuty – ne poměry „1:50000“ ani skóre „3:2“).
  t = t.replace(/(?<![\d:])([01]?\d|2[0-3]):([0-5]\d)(?![\d:])/g, (_, hh, mm) => {
    const hod = Number(hh);
    const min = Number(mm);
    const tvar = (n, [jedna, dve, pet]) => (n === 1 ? jedna : n >= 2 && n <= 4 ? dve : pet);
    return `${hod} ${tvar(hod, ['hodina', 'hodiny', 'hodin'])}${min ? ` ${min} ${tvar(min, ['minuta', 'minuty', 'minut'])}` : ''}`;
  });
  // Záporná čísla se znaménkem minus („−5 °C“) – jinak by ho hlas přeskočil.
  t = t.replace(/(^|[^\d])−\s?(?=\d)/g, '$1minus ');
  for (const [vzor, tvary] of JEDNOTKY) t = t.replace(vzor, (_, cislo) => `${cislo} ${tvarJednotky(cislo, tvary)}`);
  for (const [vzor, slovo] of ZKRATKY) t = t.replace(vzor, slovo);
  // Jednotka bez čísla („lidí na km²“).
  t = t.replace(/(^|[^\p{L}])na km²/gu, '$1na kilometr čtvereční').replace(/km²/g, 'kilometrů čtverečních').replace(/m²/g, 'metrů čtverečních')
    .replace(/km\/h/g, 'kilometrů za hodinu').replace(/°C/g, 'stupňů Celsia');
  // Rozsahy („1–3“ → „1 až 3“), šipky a oddělovače jako pauza.
  t = t.replace(/(\d)\s?[–-]\s?(\d)/g, '$1 až $2').replace(/[→←↔↑↓⇒▶◀⏹⏩⏸•·|]/g, ', ').replace(/\s+,/g, ',');
  return t.replace(/\s+/g, ' ').trim();
}

// ------------------------------------------------------------ cizí slova
// Slova, která se mají číst jiným hlasem (anglické názvy států – zaregistruje app.js), a jak je v textu najít.
const cizi = new Map();
let ciziVzor = null;
export function registrujCizi(slova, jazyk) {
  for (const s of slova) if (s && s.trim().length >= 3) cizi.set(s.trim(), jazyk);
  ciziVzor = null;
}
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const jeCesky = (jazyk) => !jazyk || /^cs/i.test(jazyk);
function rozdelCizi(text, jazyk) {
  if (!cizi.size || !jeCesky(jazyk)) return [{ text, jazyk }];
  ciziVzor ||= new RegExp(`(^|[^\\p{L}\\p{N}])(${[...cizi.keys()].sort((a, b) => b.length - a.length).map(escape).join('|')})(?![\\p{L}\\p{N}])`, 'gu');
  const out = [];
  let od = 0;
  for (const m of text.matchAll(ciziVzor)) {
    const zacatek = m.index + m[1].length;
    if (zacatek > od) out.push({ text: text.slice(od, zacatek), jazyk });
    out.push({ text: m[2], jazyk: cizi.get(m[2]) });
    od = zacatek + m[2].length;
  }
  if (od < text.length) out.push({ text: text.slice(od), jazyk });
  return out;
}

// Hlas pro jazyk (cs, en-GB, fr…) – nejdřív přesná shoda, pak stejný jazyk jiné země.
function hlasPro(jazyk) {
  if (!podpora || !jazyk) return null;
  const kod = jazyk.toLowerCase();
  const zaklad = kod.split('-')[0];
  const vsechny = speechSynthesis.getVoices();
  const norm = (v) => v.lang?.toLowerCase().replace('_', '-') || '';
  return vsechny.find((v) => norm(v) === kod && v.localService) || vsechny.find((v) => norm(v) === kod)
    || vsechny.find((v) => norm(v).split('-')[0] === zaklad) || null;
}
export const umiJazyk = (jazyk) => !!hlasPro(jazyk);

// Části textu s jazykem: řetězec, nebo pole řetězců a {text, jazyk} (z castiPrvku).
function normalizujCasti(obsah) {
  const pole = Array.isArray(obsah) ? obsah : [obsah];
  const out = [];
  for (const x of pole) {
    const c = typeof x === 'string' || typeof x === 'number' ? { text: String(x) } : x && { text: String(x.text ?? ''), jazyk: x.jazyk };
    if (!c || !c.text) continue;
    const posledni = out[out.length - 1];
    if (posledni && (jeCesky(posledni.jazyk) ? jeCesky(c.jazyk) : posledni.jazyk === c.jazyk)) posledni.text += c.text;
    else out.push({ ...c });
  }
  return out;
}

// Co se právě čte: tlačítko (ukazuje ⏹) a zvýrazněné věty.
let aktivni = null;
let poradi = 0;
const dialogCteni = (prvek) => prvek ? prvek.closest('dialog')
  : document.activeElement?.closest('dialog') || [...document.querySelectorAll('dialog[open]')].at(-1) || null;
// Poslední přečtený text – „🔁 Přečti znovu“ ho přečte ještě jednou.
let posledni = null;
export const zopakuj = () => (posledni ? mluv(posledni.obsah, { casti: posledni.casti }) : false);
function uvolni() {
  if (aktivni?.tlacitko) {
    const b = aktivni.tlacitko;
    b.classList.remove('mluvi');
    b.textContent = b.dataset.text || '🔊';
    b.setAttribute('aria-label', b.dataset.popis || 'Přečíst nahlas');
    if (b.title) b.title = b.dataset.popis || 'Přečíst nahlas';
    b.setAttribute('aria-pressed', 'false');
  }
  for (const el of document.querySelectorAll('.veta.cte-se')) el.classList.remove('cte-se');
  for (const el of document.querySelectorAll('.slovo.cte-se-slovo')) el.classList.remove('cte-se-slovo');
  aktivni = null;
}

export const mluviSe = () => Boolean(aktivni?.zastavMistni || (podpora && (speechSynthesis.speaking || speechSynthesis.pending)));

// Fronta předčítání (A078). Důležitější čtení (karta, otázka, 🔊) přeruší rozečtené – ale až na konci právě
// vyslovovaného slova, když hlas hlásí hranice slov (jinak hned); čeká nejvýš 400 ms. Oznámení (ctiSam
// s `neprerusovat`) nic nepřeruší: počká a přečte se po dočtení, pokud mezitím nezestárlo (15 s).
let hraniceFunguji = false;
// Pro test: zapnout/vypnout čekání na hranici slova (jinak se zapne samo s prvním hlášením hranice od hlasu).
export const nastavHraniceSlov = (zap) => { hraniceFunguji = !!zap; };
let cekaniNaSlovo = null; // { spust, zrus, casovac }
function poSlovu(spust, zrus) {
  if (cekaniNaSlovo) {
    // Novější čtení nahradí čekající – to staré skončí, jako by bylo přerušené (zavolá se jeho onEnd).
    const stare = cekaniNaSlovo;
    stare.spust = spust;
    const zrusStare = stare.zrus;
    stare.zrus = zrus;
    zrusStare?.();
    return;
  }
  const c = { spust, zrus };
  c.casovac = setTimeout(() => dokonciCekani(c), 400);
  cekaniNaSlovo = c;
}
function dokonciCekani(c = cekaniNaSlovo) {
  if (!c || c !== cekaniNaSlovo) return;
  clearTimeout(c.casovac);
  cekaniNaSlovo = null;
  c.spust();
}
function zrusCekani() {
  const c = cekaniNaSlovo;
  if (!c) return;
  clearTimeout(c.casovac);
  cekaniNaSlovo = null;
  c.zrus?.();
}
// Jiné hlasy (třeba po stažení nového hlasu) hlásí hranice slov jinak – zjistí se znovu.
if (podpora) speechSynthesis.addEventListener?.('voiceschanged', () => { hraniceFunguji = false; });
// Oznámení, která čekají na dočtení (A078): nejvýš tři za sebou a stejné se nezařadí dvakrát (K245) – ani když se
// zrovna čte. ⏹ i každé nové čtení frontu zahodí (K246).
let odlozena = [];
let cteneOznameni = null; // klíč oznámení, které se právě čte
const klicOznameni = (t) => JSON.stringify(t);
function prectiOdlozene() {
  const ted = Date.now();
  odlozena = odlozena.filter((o) => ted - o.cas <= 15000);
  if (!odlozena.length || !ctiNahlas()) {
    odlozena = [];
    return;
  }
  setTimeout(() => {
    if (mluviSe() || cekaniNaSlovo || !odlozena.length) return;
    const [o, ...zbytek] = odlozena;
    // mluv() začne čtení přes ztlum(), které frontu smaže – zbytek se vrátí a přečte se po tomhle oznámení.
    const cte = mluv(o.text, { docasne: o.docasne });
    odlozena = cte ? zbytek : [];
    cteneOznameni = cte ? o.klic : null;
  }, 300);
}

// Přečte text (řetězec nebo části s jazykem) – nebo `casti`: už rozdělené věty kvůli zvýrazňování.
// `onEnd` se zavolá po dočtení (i když čtení selže nebo se přeruší), `onVeta(i)` při začátku každé věty.
// Vrací false, když číst nejde.
export function mluv(obsah, volby = {}) {
  const { onEnd, casti, docasne = false } = volby;
  if (podpora && !hlasy.length) nactiHlasy();
  if (!umiRucne()) return false;
  // Promluvy: věta → česky upravený text a cizí slova zvlášť (s hlasem jejich jazyka).
  const promluvy = [];
  const pridejVetu = (veta, i, jazyk) => {
    let prvni = true;
    for (const c of rozdelCizi(veta, jazyk)) {
      const text = jeCesky(c.jazyk) ? proRec(bezEmoji(c.text)) : bezEmoji(c.text);
      if (!text || !/[\p{L}\p{N}]/u.test(text)) continue;
      promluvy.push({ text, jazyk: c.jazyk, veta: i, prvni });
      prvni = false;
    }
  };
  if (casti) casti.forEach((veta, i) => pridejVetu(String(veta), i));
  else {
    let i = 0;
    for (const c of normalizujCasti(obsah)) {
      if (jeCesky(c.jazyk)) for (const veta of rozdelNaVety(c.text)) pridejVetu(veta, i++);
      else pridejVetu(c.text, i++, c.jazyk);
    }
  }
  if (!promluvy.length) return false;
  // Krátká oznámení (nové razítko, uloženo…) se pro 🔁 Přečti znovu nepamatují – zopakuje se karta nebo otázka.
  if (!docasne) posledni = { obsah, casti };
  // Zrovna se čte a hlas hlásí hranice slov: začít až na konci slova (A078).
  const dialog = dialogCteni(volby.tlacitko);
  if (podpora && hlasy.length && hraniceFunguji && dialog === aktivni?.dialog && (speechSynthesis.speaking || cekaniNaSlovo)) {
    poSlovu(() => zacniMluvit(promluvy, volby, dialog), () => onEnd?.());
    return true;
  }
  zacniMluvit(promluvy, volby, dialog);
  return true;
}
function zacniMluvit(promluvy, { onEnd, tlacitko, onVeta, onSlovo }, dialog) {
  ztlum();
  const id = ++poradi;
  aktivni = { tlacitko, dialog };
  if (tlacitko) {
    tlacitko.classList.add('mluvi');
    tlacitko.textContent = tlacitko.dataset.text ? '⏹ Zastavit' : '⏹';
    tlacitko.setAttribute('aria-label', 'Zastavit čtení');
    if (tlacitko.title) tlacitko.title = 'Zastavit čtení';
    tlacitko.setAttribute('aria-pressed', 'true');
  }
  // Vybraný hlas, jinak nejkvalitnější (seznam je seřazený podle kvality).
  const cesky = hlasy.find((v) => v.name === cti(KLIC_HLAS)) || hlasy[0];
  const rychlost = RYCHLOSTI_CTENI[rychlostCteni()][1];
  let hotovo = false;
  const konec = (chyba) => {
    if (hotovo) return;
    hotovo = true;
    const docteno = id === poradi && !chyba;
    if (id === poradi) uvolni();
    onEnd?.();
    // Dočteno až do konce (nic ho nepřerušilo) – na řadě je odložené oznámení.
    if (docteno && id === poradi) prectiOdlozene();
  };
  let pouzivaMistni = false;
  const spustMistni = (od) => {
    pouzivaMistni = true;
    if (cesky) speechSynthesis.cancel();
    const dokonciMistni = (chyba) => {
      if (chyba && id === poradi) document.dispatchEvent(new CustomEvent('globus-chyba-cteni'));
      konec(chyba);
    };
    try {
      const zastav = prectiMistne(promluvy.slice(od), { rychlost, hlasitost: hlasitostHlasu(), onVeta, onKonec: dokonciMistni });
      aktivni.zastavMistni = () => { zastav(); konec(true); };
    } catch { dokonciMistni(true); }
  };
  if (!cesky) return spustMistni(0);
  if (umiMistniHlas && cesky.localService === false && (navigator.userActivation?.isActive ?? !!tlacitko)) {
    // Pokud online hlas selže, dovolí Safari číst lokálně i po odeznění kliknutí.
    try { odemkniMistniHlas().catch(() => {}); } catch { /* systémový hlas má dál přednost */ }
  }
  const hranice = (e) => {
    if (id !== poradi || pouzivaMistni || (e?.name && e.name !== 'word')) return;
    hraniceFunguji = true;
    if (cekaniNaSlovo) dokonciCekani();
  };
  promluvy.forEach((p, i) => {
    if (pouzivaMistni || hotovo) return;
    const u = new SpeechSynthesisUtterance(p.text);
    // Cizí slovo hlasem jeho jazyka (když ho zařízení nemá, přečte ho český hlas).
    const ciziHlas = !jeCesky(p.jazyk) && hlasPro(p.jazyk);
    u.lang = ciziHlas ? ciziHlas.lang : 'cs-CZ';
    u.voice = ciziHlas || cesky;
    u.rate = ciziHlas ? Math.min(rychlost, 0.85) : rychlost;
    u.volume = hlasitostHlasu();
    u.onstart = () => { if (id === poradi && !pouzivaMistni && p.prvni) onVeta?.(p.veta); };
    // Zvýraznění slova: kde v promluvě hlas právě je (poměr – text promluvy je upravený, čísla rozepsaná).
    if (onSlovo && !ciziHlas) u.onboundary = (e) => { if (id === poradi && !pouzivaMistni && (e.name === 'word' || !e.name)) onSlovo(p.veta, e.charIndex / Math.max(1, p.text.length)); };
    u.addEventListener?.('boundary', hranice);
    if (i === promluvy.length - 1) u.onend = () => { if (!pouzivaMistni) konec(false); };
    u.onerror = (e) => {
      if (pouzivaMistni || hotovo) return;
      const nedostupny = ['network', 'language-unavailable', 'voice-unavailable', 'synthesis-unavailable', 'synthesis-failed'].includes(e?.error);
      if (id === poradi && umiMistniHlas && nedostupny) spustMistni(i);
      else konec(true);
    };
    try { speechSynthesis.speak(u); }
    catch { u.onerror({ error: 'synthesis-failed' }); }
  });
}

function zastavRec() {
  zrusCekani();
  odlozena = [];
  cteneOznameni = null;
  poradi += 1;
  const zastavMistni = aktivni?.zastavMistni;
  if (podpora) speechSynthesis.cancel();
  if (typeof document !== 'undefined') uvolni();
  zastavMistni?.();
}
export function ztlum() {
  clearTimeout(cekaniSam?.casovac);
  cekaniSam = null;
  zastavRec();
}

// Zamknutí iPadu nebo přepnutí do jiné aplikace uprostřed čtení (A079): Safari čtení přeruší a tlačítko by zůstalo
// ve stavu „⏹ Zastavit“ – při schování stránky se proto čtení čistě ukončí (další 🔊 pokračuje rozečtenou větou).
// Po návratu se hlas odblokuje, když v Safari zůstal „pozastavený“ a nic by už nepřečetl.
if ((podpora || umiMistniHlas) && typeof document !== 'undefined') {
  // Ukončit četbu hned při skrytí okna. Událost close se může opozdit o celý snímek.
  new MutationObserver((zmeny) => {
    for (const { target } of zmeny) {
      if (target.tagName !== 'DIALOG' || target.open) continue;
      odlozena = odlozena.filter((o) => o.dialog !== target);
      if (cekaniSam?.dialog === target) {
        clearTimeout(cekaniSam.casovac);
        cekaniSam = null;
      }
      if (aktivni?.dialog === target) zastavRec();
    }
  }).observe(document.body, { attributes: true, attributeFilter: ['open'], subtree: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) ztlum();
    else if (podpora && speechSynthesis.paused) speechSynthesis.cancel();
  });
}

// Části prvku s jazykem (podle atributu lang) – bez tlačítek a skrytých částí, s mezerami mezi prvky.
export function castiPrvku(el) {
  const out = [];
  const projdi = (uzel, jazyk) => {
    if (uzel.nodeType === 3) {
      out.push({ text: uzel.textContent, jazyk });
      return;
    }
    // Tlačítka akcí se nečtou, odkazy v textu ano (hlavní město, sousedé, jídlo jsou tlačítka-odkazy).
    // [data-necist]: vidět je, ale nahlas se nečte (třeba latinský název zvířete).
    if (uzel.nodeType !== 1 || uzel.matches('button:not(.odkaz-tlacitko):not(.stitek), .tlacitko-hlas, [hidden], [aria-hidden="true"], [data-necist], script, style, img')) return;
    const lang = uzel.getAttribute('lang');
    const j = lang ? (jeCesky(lang) ? undefined : lang) : jazyk;
    out.push({ text: ' ', jazyk });
    for (const n of uzel.childNodes) projdi(n, j);
    out.push({ text: ' ', jazyk });
  };
  if (el) projdi(el, undefined);
  return normalizujCasti(out).map((c) => ({ ...c, text: c.text.replace(/\s+/g, ' ') })).filter((c) => c.text.trim());
}

// Text prvku bez tlačítek a skrytých částí (to, co je opravdu vidět a dává smysl přečíst).
export function textPrvku(el) {
  return castiPrvku(el).map((c) => c.text).join('').replace(/\s+([.,;:!?])/g, '$1').replace(/\s+/g, ' ').trim();
}

// Přečte prvek (odstavec) a zvýrazní větu, která se právě čte. `uvod` (třeba nadpis) se přečte před ním.
// Kde se čtení delšího textu přerušilo (C047): další 🔊 u stejného textu pokračuje větou, která se zrovna četla.
const rozectene = new WeakMap();
export const rozectenoOd = (el) => rozectene.get(el) || 0;
export function ctiPrvek(el, { tlacitko, onEnd, uvod } = {}) {
  if (!el) return false;
  let spany = [...el.querySelectorAll(':scope > .veta')];
  // Prostý text (bez odkazů, cizích slov a tučného písma uvnitř) jde rozdělit na věty a zvýrazňovat.
  if (!spany.length && [...el.childNodes].every((n) => n.nodeType === 3 || n.classList?.contains('tlacitko-hlas'))) {
    const tlacitka = [...el.querySelectorAll(':scope > .tlacitko-hlas')];
    const text = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('');
    if (text.trim()) {
      el.replaceChildren(...rozdelNaVety(text).map((v) => {
        const s = document.createElement('span');
        s.className = 'veta';
        for (const slovo of `${v} `.split(/(\s+)/)) {
          if (!slovo) continue;
          if (/^\s+$/.test(slovo)) s.append(slovo);
          else {
            const w = document.createElement('span');
            w.className = 'slovo';
            w.textContent = slovo;
            s.append(w);
          }
        }
        return s;
      }), ...tlacitka);
      spany = [...el.querySelectorAll(':scope > .veta')];
    }
  }
  if (spany.length) {
    const od = Math.min(rozectene.get(el) || 0, spany.length - 1);
    rozectene.delete(el);
    // Při pokračování se nadpis (úvod) znovu nečte.
    const odUvodu = uvod && !od ? 1 : 0;
    let posledni = od - 1;
    return mluv(null, {
      casti: [...(odUvodu ? [uvod] : []), ...spany.slice(od).map((s) => s.textContent)], tlacitko,
      onEnd: () => {
        if (spany.length >= 3 && posledni > 0 && posledni < spany.length - 1) rozectene.set(el, posledni);
        onEnd?.();
      },
      onVeta: (i) => {
        posledni = i - odUvodu + od;
        spany.forEach((s, j) => s.classList.toggle('cte-se', j === posledni));
      },
      onSlovo: (i, pomer) => {
        const veta = spany[i - odUvodu + od];
        if (!veta) return;
        const slova = veta.querySelectorAll('.slovo');
        const k = Math.min(slova.length - 1, Math.floor(pomer * slova.length));
        slova.forEach((w, j) => w.classList.toggle('cte-se-slovo', j === k));
      },
    });
  }
  return mluv([...(uvod ? [`${uvod}. `] : []), ...castiPrvku(el)], { tlacitko, onEnd });
}

function tlacitko(popis, napis, akce) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `tlacitko-hlas${napis ? ' s-textem' : ''}`;
  b.dataset.popis = popis;
  if (napis) b.dataset.text = napis;
  b.textContent = napis || '🔊';
  b.setAttribute('aria-label', popis);
  // Bublinka po najetí myší – na notebooku jinak samotná ikona 🔊 neříká, co přečte.
  b.title = popis;
  b.setAttribute('aria-pressed', 'false');
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    e.preventDefault();
    // Druhé klepnutí během čtení čtení zastaví.
    if (aktivni?.tlacitko === b) return ztlum();
    akce(b);
  });
  return b;
}

// Tlačítko „přečti“: `text` může být funkce (text se zjistí až při kliknutí) a vracet i části s jazykem.
// `_h` zůstává kvůli dřívějšímu volání.
export function tlacitkoHlas(_h, text, popis = 'Přečíst nahlas', { napis } = {}) {
  return tlacitko(popis, napis, (b) => mluv(typeof text === 'function' ? text() : text, { tlacitko: b }));
}

// Název se bere při klepnutí, i když se mezitím změnil text nebo výběr. U samotné ikony jej dá přístupný popisek.
export function tlacitkoNazvu(prvek, nazev) {
  const jmeno = () => {
    const text = (typeof nazev === 'function' ? nazev() : nazev)
      || (prvek.matches('select') ? prvek.selectedOptions[0]?.textContent : prvek.textContent);
    const ciste = bezEmoji(text).replace(/^[←→↺⤓✓✔]\s*|\s*[←→✓✔]$/gu, '').trim();
    return /[\p{L}\p{N}]/u.test(ciste) ? ciste : prvek.getAttribute('aria-label') || prvek.title || '';
  };
  return tlacitkoHlas(null, jmeno, `Přečíst: ${jmeno()}`);
}

// Pro akci, která má zůstat samostatná i při čtení: tlačítka jsou sourozenci, nikdy vnořená do sebe ani do popisku pole.
export function akceSCtenim(prvek, nazev, tridaObalu, { znacka = 'span', tridaHlasu } = {}) {
  if (prvek.parentElement?.classList.contains(tridaObalu)) return prvek.parentElement;
  const obal = document.createElement(znacka);
  obal.className = tridaObalu;
  const hlas = tlacitkoNazvu(prvek, nazev);
  if (tridaHlasu) hlas.classList.add(tridaHlasu);
  prvek.before(obal);
  obal.append(prvek, hlas);
  return obal;
}

// Tlačítko, které přečte prvek se zvýrazněním vět (`prvek` může být funkce – prvek se najde až při kliknutí).
export function tlacitkoCti(prvek, popis = 'Přečíst nahlas', { napis, uvod } = {}) {
  return tlacitko(popis, napis, (b) => {
    const el = typeof prvek === 'function' ? prvek() : prvek;
    if (el) ctiPrvek(el, { tlacitko: b, uvod: typeof uvod === 'function' ? uvod() : uvod });
  });
}

// V režimu „Čti mi nahlas“ přečíst samo (s malým zpožděním – víc věcí najednou = přečte se ta poslední).
// `neprerusovat`: nepřerušit, když se zrovna čte něco jiného (oznámení přes rozečtenou kartu) – oznámení počká
// a přečte se po dočtení (A078).
let cekaniSam = null;
export function ctiSam(text, { zpozdeni = 350, neprerusovat = false, prvek, tlacitko, uvod, docasne = false } = {}) {
  if (!ctiNahlas() || !umiCesky()) return;
  clearTimeout(cekaniSam?.casovac);
  const dialog = dialogCteni(tlacitko || (typeof prvek === 'object' ? prvek : null));
  const casovac = setTimeout(() => {
    cekaniSam = null;
    if (document.hidden || (dialog && !dialog.open)) return;
    if (neprerusovat && (mluviSe() || cekaniNaSlovo)) {
      const t = typeof text === 'function' ? text() : text;
      if (!t || (Array.isArray(t) && !t.length)) return;
      const klic = klicOznameni(t);
      if (klic !== cteneOznameni && !odlozena.some((o) => o.klic === klic)) odlozena = [...odlozena, { text: t, docasne, cas: Date.now(), klic, dialog }].slice(-3);
      return;
    }
    const el = typeof prvek === 'function' ? prvek() : prvek;
    if (el?.isConnected) ctiPrvek(el, { tlacitko, uvod: typeof uvod === 'function' ? uvod() : uvod });
    else {
      const t = typeof text === 'function' ? text() : text;
      if (t && (!Array.isArray(t) || t.length) && mluv(t, { tlacitko, docasne }) && neprerusovat) cteneOznameni = klicOznameni(t);
    }
  }, zpozdeni);
  cekaniSam = { casovac, dialog };
}

// 🔊 u možnosti odpovědi (kvíz, Souboj, lekce, otázka dne…). Tlačítko v tlačítku nejde, proto obal: možnost a malý
// reproduktor v jejím pravém rohu. `cteni`: text, nebo { text, jazyk, prepis } – cizí slovo přečte hlas jeho jazyka,
// a když ho zařízení nemá, český hlas přečte přepis (Γεια σας → „jia sas“).
export function sHlasem(moznost, cteni) {
  const c = typeof cteni === 'string' ? { text: cteni } : cteni || { text: moznost.textContent };
  const obal = document.createElement('div');
  obal.className = 'moznost-obal';
  const reproduktor = tlacitko(`Přečíst možnost: ${c.prepis || c.text}`, null, (b) => {
    const maHlas = !jeCesky(c.jazyk) && umiJazyk(c.jazyk);
    mluv(maHlas ? c : c.prepis || c.text, { tlacitko: b });
  });
  reproduktor.classList.add('moznost-hlas', 'hlas-v-rohu');
  obal.append(moznost, reproduktor);
  return obal;
}

// Přečte text v cizím jazyce, když na to má zařízení hlas (jinak vrací false).
// zaradit: přidat za právě čtený text (pozdravy jazykové rodiny jeden po druhém), jinak předchozí čtení zastaví.
export function mluvJazykem(text, jazyk, zaradit = false) {
  const hlas = hlasPro(jazyk);
  if (!hlas || !text) return false;
  if (!zaradit) ztlum();
  aktivni ||= { dialog: dialogCteni() };
  const id = ++poradi;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = hlas.lang;
  u.voice = hlas;
  u.rate = 0.85;
  u.volume = hlasitostHlasu();
  u.onend = u.onerror = () => { if (id === poradi) uvolni(); };
  speechSynthesis.speak(u);
  return true;
}
