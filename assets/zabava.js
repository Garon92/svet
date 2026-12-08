// Zábava navíc (druhá stovka): hádanka dne, tip dne (co jsi ještě nezkusil), album vlajek, počasí doma,
// papoušek Kuba s tipy, satelitní snímek dne, tajný poklad týdne a fotka dne z Wikimedia Commons.
import { h } from './dom.js?v=b7ca7403';
import { mluv, tlacitkoHlas } from './hlas.js?v=b7ca7403';
import { oslava, zvuk } from './efekty.js?v=b7ca7403';

const denCislo = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
function okno(id, nadpis, popis, ...obsah) {
  let d = document.getElementById(id);
  if (!d) {
    d = h('dialog', { id, class: 'dialog dialog-nastroj', 'aria-labelledby': `${id}-nadpis` });
    document.body.append(d);
  }
  d.replaceChildren(h('div', { class: 'dialog-hlava' }, h('div', {}, h('h2', { id: `${id}-nadpis` }, nadpis), popis ? h('p', {}, popis) : null),
    h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))), h('div', { class: 'nastroj-obsah' }, ...obsah));
  if (!d.open) d.showModal();
  return d;
}

// ------------------------------------------------------------------ hádanka dne
// [hádanka, odpověď, stát (pro „Ukaž na glóbu“) | null]
export const HADANKY = [
  ['Mám tvar boty a kopu do míče jménem Sicílie. Kdo jsem?', 'Itálie', 'ITA'], ['Jsem nejvyšší na světě, ale nemám nohy. Co jsem?', 'Mount Everest', 'NPL'],
  ['Jsem nejdelší řeka Afriky, moje povodí sahá do jedenácti států a vlévám se do Středozemního moře. Kdo jsem?', 'Nil', 'EGY'], ['Jsem největší ostrov, ale skoro celý jsem bílý. Kdo jsem?', 'Grónsko', 'GRL'],
  ['Mám javorový list na vlajce. Kdo jsem?', 'Kanada', 'CAN'], ['Jsem stát i světadíl zároveň a skáčou po mně klokani. Kdo jsem?', 'Austrálie', 'AUS'],
  ['Moje hlavní město má Eiffelovu věž. Kdo jsem?', 'Francie', 'FRA'], ['Mám na vlajce slunce a moje hlavní město je Tokio. Kdo jsem?', 'Japonsko', 'JPN'],
  ['Jsem nejmenší stát světa a bydlí ve mně papež. Kdo jsem?', 'Vatikán', 'VAT'], ['Mám tisíce jezer a vymyslela jsem saunu. Kdo jsem?', 'Finsko', 'FIN'],
  ['Mám pyramidy a řeku Nil. Kdo jsem?', 'Egypt', 'EGY'], ['Jsem nejsušší poušť mimo Antarktidu a ležím v Chile. Co jsem?', 'poušť Atacama', 'CHL'],
  ['Mám 365 ostrovů jako dní v roce? Ne, mám jich přes 17 000! Kdo jsem?', 'Indonésie', 'IDN'], ['Jsem nejhlubší jezero a zamrzám na zimu. Kdo jsem?', 'Bajkal', 'RUS'],
  ['Máme dvouocasého lva ve znaku a Sněžku. Kdo jsme?', 'Česko', 'CZE'], ['Moje vlajka má hvězdy a pruhy. Kdo jsem?', 'Spojené státy americké', 'USA'],
  ['Jsem ostrov ohně a ledu – mám sopky i ledovce. Kdo jsem?', 'Island', 'ISL'], ['Ve mně žijí pandy a mám Velkou zeď. Kdo jsem?', 'Čína', 'CHN'],
  ['Mám nejvíc obyvatel na světě a slavím svátek světel Diválí. Kdo jsem?', 'Indie', 'IND'], ['Jsem největší stát světa. Kdo jsem?', 'Rusko', 'RUS'],
  ['Mám Amazonku a karneval v Riu. Kdo jsem?', 'Brazílie', 'BRA'], ['Tečou ze mě řeky do tří moří a mám 14 krajů. Kdo jsem?', 'Česko', 'CZE'],
  ['Jsem sopka a vybuchla jsem na Pompeje. Kdo jsem?', 'Vesuv', 'ITA'], ['Jsem nejvyšší hora Afriky a mám sníh skoro na rovníku. Kdo jsem?', 'Kilimandžáro', 'TZA'],
  ['Mám fjordy a polární záři. Kdo jsem?', 'Norsko', 'NOR'], ['Jsem království s Big Benem. Kdo jsem?', 'Spojené království', 'GBR'],
  ['Mám tulipány a větrné mlýny. Kdo jsem?', 'Nizozemsko', 'NLD'], ['Jsem země flamenca a paelly na Pyrenejském poloostrově. Kdo jsem?', 'Španělsko', 'ESP'],
  ['Mám tacos a sopku Popocatépetl. Kdo jsem?', 'Mexiko', 'MEX'], ['Jsem modrá planeta a žiješ na mně. Kdo jsem?', 'Země', null],
  // Zvířata z vrstvy Zvířata světa (K106) a místa z nových vrstev – gejzíry, majáky, orloje (K127).
  ['Jsem nejrychlejší zvíře na souši – běžím až 110 km/h. Kdo jsem?', 'gepard', null], ['Jsem velryba, která zpívá dlouhé písně a vyskakuje z vody. Kdo jsem?', 'keporkak', null],
  ['Mám obrovský barevný zobák a žiju v pralesích Jižní Ameriky. Kdo jsem?', 'tukan', 'BRA'], ['Žiju jen na Madagaskaru a mám černobíle pruhovaný ocas. Kdo jsem?', 'lemur kata', 'MDG'],
  ['Jsem savec, ale kladu vejce a mám zobák jako kachna. Kdo jsem?', 'ptakopysk', 'AUS'], ['Jsem největší ještěr na světě a žiju na pár ostrovech Indonésie. Kdo jsem?', 'varan komodský', 'IDN'],
  ['Lezu tak pomalu, že mi na srsti rostou řasy. Kdo jsem?', 'lenochod', null], ['Mám bílou hlavu a jsem znakem Spojených států. Kdo jsem?', 'orel bělohlavý', 'USA'],
  ['Jsem gejzír v Yellowstonu a vystříknu vodu zhruba každou hodinu a půl. Kdo jsem?', 'Old Faithful', 'USA'],
  ['Jsem gejzír na Islandu a vystříknu vodu každých pár minut. Kdo jsem?', 'Strokkur', 'ISL'],
  ['Jsem staré hodiny na Staroměstské radnici v Praze a přes den se ve mně každou celou hodinu ukazují apoštolové. Kdo jsem?', 'Pražský orloj', 'CZE'],
];
// Lehčí hádanky pro malé (5–7 let) a těžší pro starší (11+, E058).
export const HADANKY_LEHKE = [
  ['Jsem velké a modré, plavou ve mně ryby i velryby. Co jsem?', 'moře', null], ['Jsem bílý a studený a v zimě se snáším z nebe. Co jsem?', 'sníh', null],
  ['Skáču, mám kapsu na břiše a bydlím v Austrálii. Kdo jsem?', 'klokan', 'AUS'], ['Jsem nejvyšší hora v Česku. Jak se jmenuji?', 'Sněžka', 'CZE'],
  ['Ve dne svítím na obloze a hřeji. Co jsem?', 'Slunce', null], ['Jsem černobílý medvěd a jím bambus. Kdo jsem?', 'panda', 'CHN'],
  ['Teču Prahou a jsem nejdelší řeka v Česku. Kdo jsem?', 'Vltava', 'CZE'], ['Mám nejdelší krk ze všech zvířat a žiju v Africe. Kdo jsem?', 'žirafa', null],
  ['Jsem kulatá jako míč a ty na mně bydlíš. Co jsem?', 'Země', null], ['Jsem písečná, horká a skoro v ní neprší. Co jsem?', 'poušť', null],
  ['Stojím v Paříži, jsem ze železa a jsem moc vysoká. Co jsem?', 'Eiffelova věž', 'FRA'], ['Jsem bílý, žiju na ledu a lovím tuleně. Kdo jsem?', 'lední medvěd', null],
  ['V noci svítím na obloze a měním tvar – někdy jsem kulatý a někdy jako rohlík. Kdo jsem?', 'Měsíc', null],
  ['Všude kolem mě je voda. Co jsem?', 'ostrov', null], ['Jsem hlavní město Česka. Jak se jmenuji?', 'Praha', 'CZE'],
  ['Jsem malý a bodlinatý a v zimě spím. Kdo jsem?', 'ježek', null],
  ['Mám dlouhý chobot a velké uši a jsem největší zvíře na souši. Kdo jsem?', 'slon', null], ['Jsem kůň v pruhovaném pyžamu a žiju na savaně. Kdo jsem?', 'zebra', null],
  ['Jsem pták, neumím létat, ale skvěle plavu a žiju na ledu. Kdo jsem?', 'tučňák', null], ['Mám hrb na zádech a vydržím dlouho bez vody v poušti. Kdo jsem?', 'velbloud', null],
  ['Mám hřívu a říkají mi král zvířat. Kdo jsem?', 'lev', null], ['Jím eukalyptové listy a skoro celý den spím. Kdo jsem?', 'koala', 'AUS'],
  ['Jsem vysoká věž u moře a v noci svítím lodím na cestu. Co jsem?', 'maják', null], ['Jsem horký pramen a čas od času vystříknu vodu vysoko do vzduchu. Co jsem?', 'gejzír', 'ISL'],
];
export const HADANKY_TEZKE = [
  ['Uvnitř mě leží celý jiný stát. Jaké město jsem?', 'Řím (uvnitř je Vatikán)', 'VAT'],
  ['Jsem ostrovní stát v Tichém oceánu a moje ostrovy leží na severní i jižní a zároveň na východní i západní polokouli. Kdo jsem?', 'Kiribati', 'KIR'],
  ['Mám 11 časových pásem. Kdo jsem?', 'Rusko', 'RUS'], ['Jsem nejsevernější hlavní město světa. Kdo jsem?', 'Reykjavík', 'ISL'],
  ['Jsem nejvýše položené sídlo vlády na světě – skoro 3 700 m nad mořem. Kdo jsem?', 'La Paz v Bolívii', 'BOL'],
  ['Jsem tak slané, že tě nadnesu jako matrace, a ležím přes 400 m pod hladinou oceánu. Co jsem?', 'Mrtvé moře', 'ISR'],
  ['Nemám armádu, platí se u mě švýcarským frankem a sousedím jen se Švýcarskem a Rakouskem. Kdo jsem?', 'Lichtenštejnsko', 'LIE'],
  ['Jsem řeka, která teče dvakrát přes rovník. Kdo jsem?', 'Kongo', 'COD'], ['Jsem nejdelší pohoří na souši a táhnu se celou Jižní Amerikou. Kdo jsem?', 'Andy', 'CHL'],
  ['Jsem největší sladkovodní jezero světa podle plochy. Kdo jsem?', 'Hořejší jezero', 'USA'],
  ['Měřím na délku přes 4 000 km, ale široký jsem v průměru jen asi 180 km. Kdo jsem?', 'Chile', 'CHL'],
  ['Moje hlavní město se jmenuje stejně jako já a leží na ostrově na jihu Malajského poloostrova. Kdo jsem?', 'Singapur', 'SGP'],
  ['Jsem jediný světadíl, kde nikdo natrvalo nebydlí. Kdo jsem?', 'Antarktida', null],
  ['Jsem úzký průliv mezi Evropou a Afrikou. Jak se jmenuji?', 'Gibraltarský průliv', 'ESP'],
  ['Jsem nejvyšší vodopád světa – voda ze mě letí dolů skoro kilometr. Kdo jsem?', 'Angelův vodopád', 'VEN'],
  ['Mám dlouhý kel, který je ve skutečnosti zub, a žiju v ledových mořích Arktidy. Kdo jsem?', 'narval', null],
  ['Jsem největší hlodavec na světě a žiju u řek Jižní Ameriky. Kdo jsem?', 'kapybara', 'BRA'],
  ['Jsem příbuzný žirafy, mám pruhy na nohou jako zebra a žiju v pralesích Konga. Kdo jsem?', 'okapi', 'COD'],
  ['Dožívám se i přes sto let a žiju na Galapágách. Kdo jsem?', 'želva sloní', 'ECU'],
  ['Mám černou kůži, ale srst mi vypadá bíle, a lovím tuleně na mořském ledu. Kdo jsem?', 'lední medvěd', null],
  ['Byl jsem jedním ze sedmi divů světa a svítil jsem lodím u egyptské Alexandrie. Co jsem?', 'maják na ostrově Faros', 'EGY'],
  ['Jsem nejstarší maják, který pořád svítí – postavili mě Římané ve Španělsku. Kdo jsem?', 'Herkulova věž', 'ESP'],
  ['Jsem nejteplejší pramen Karlových Varů a stříkám přes 10 metrů vysoko. Kdo jsem?', 'Vřídlo', 'CZE'],
];
// Obtížnost: 'lehke' (5–7 let), 'stredni', 'tezke' (11+) – podle věku z nastavení, v okně jde přepnout.
const SADY_HADANEK = { lehke: HADANKY_LEHKE, stredni: HADANKY, tezke: HADANKY_TEZKE };
export const obtiznostHadanky = (vek) => (vek === '5-7' ? 'lehke' : vek === '11+' ? 'tezke' : 'stredni');
export const hadankaDne = (d = new Date(), obtiznost = 'stredni') => {
  const sada = SADY_HADANEK[obtiznost] || HADANKY;
  return sada[denCislo(d) % sada.length];
};
export function otevriHadanku(api, obtiznost = obtiznostHadanky(api.vek?.())) {
  const [q, a, stat] = hadankaDne(new Date(), obtiznost);
  const odpoved = h('p', { class: 'hadanka-odpoved', hidden: true }, `👉 ${a}`);
  const volba = h('div', { class: 'kviz-volby hadanka-obtiznost', role: 'radiogroup', 'aria-label': 'Jak těžká hádanka' },
    ...[['lehke', '🐣 Pro malé'], ['stredni', '🧒 Střední'], ['tezke', '🧠 Těžší']].map(([k, popis]) => h('button', {
      type: 'button', class: 'kviz-volba', role: 'radio', 'aria-checked': String(k === obtiznost), 'data-obtiznost': k, onclick: () => otevriHadanku(api, k),
    }, popis)));
  okno('hadanka', '🧩 Hádanka dne', 'Každý den jedna nová.', volba, h('p', { class: 'hadanka-otazka' }, q),
    tlacitkoHlas(h, q, 'Přečíst hádanku'), odpoved,
    h('div', { class: 'kviz-tlacitka' },
      h('button', { type: 'button', class: 'tlacitko-start', onclick: (e) => {
        odpoved.hidden = false;
        mluv(a);
        e.currentTarget.replaceWith(tlacitkoHlas(h, a, 'Přečíst odpověď'));
      } }, '👀 Ukaž odpověď'),
      stat ? h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => { document.getElementById('hadanka').close(); api.ukazStat?.(stat); } }, '🌍 Ukaž na glóbu') : null),
    archivHadanek(6, obtiznost));
  mluv(q);
}
// Hádanky z minulých dní (týden zpátky) – kdo nějakou propásl, může si ji zahrát.
function archivHadanek(dni = 6, obtiznost = 'stredni') {
  const dnes = new Date();
  const den = (i) => new Date(dnes.getFullYear(), dnes.getMonth(), dnes.getDate() - i);
  const nazevDne = (d, i) => (i === 1 ? 'včera' : i === 2 ? 'předevčírem' : d.toLocaleDateString('cs-CZ', { weekday: 'long', day: 'numeric', month: 'numeric' }));
  return h('details', { class: 'hadanka-archiv' }, h('summary', {}, '📅 Hádanky z minulých dní'),
    h('ul', {}, ...Array.from({ length: dni }, (_, k) => k + 1).map((i) => {
      const d = den(i);
      const [q, a] = hadankaDne(d, obtiznost);
      const odpoved = h('span', { class: 'hadanka-odpoved', hidden: true }, ` 👉 ${a}`);
      return h('li', {}, h('small', {}, `${nazevDne(d, i)}: `), q, ' ',
        h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: (e) => { odpoved.hidden = false; mluv(a); e.currentTarget.remove(); } }, 'Ukaž'),
        tlacitkoHlas(h, q, `Přečíst hádanku: ${nazevDne(d, i)}`), odpoved);
    })));
}

// ------------------------------------------------------------------ album vlajek
// Barvy na vlajkách (E055): klíče z data/barvy_vlajek.json (tools/build_barvy_vlajek.py).
const BARVY_ALBA = [['cervena', '🔴', 'červená', 's červenou'], ['oranzova', '🟠', 'oranžová', 's oranžovou'], ['zluta', '🟡', 'žlutá', 'se žlutou'],
  ['zelena', '🟢', 'zelená', 'se zelenou'], ['modra', '🔵', 'modrá', 's modrou'], ['bila', '⚪', 'bílá', 's bílou'], ['cerna', '⚫', 'černá', 's černou']];
export function otevriAlbum({ info, objevene, pribehy = {}, barvy = null }) {
  const staty = Object.entries(info).filter(([, s]) => s.stat && s.iso2).sort((a, b) => a[1].name.localeCompare(b[1].name, 'cs'));
  const mam = staty.filter(([id]) => objevene[id]).length;
  // Příběh vlajky (proč takové barvy a tvary) – u vlajek s ⭐ se ukáže po klepnutí.
  const pribeh = h('p', { class: 'album-pribeh', 'aria-live': 'polite', hidden: true });
  const ukazPribeh = (s, text) => { pribeh.hidden = false; pribeh.textContent = `${s.name}: ${text}`; mluv(pribeh.textContent); };
  const mrizka = vlajkyAlba(staty, objevene, pribehy, ukazPribeh);
  for (const [i, el] of [...mrizka.children].entries()) el.dataset.iso2 = staty[i][1].iso2;
  const souhrnBarvy = barvy ? h('p', { class: 'album-souhrn-barvy', 'aria-live': 'polite' }) : null;
  const filtrBarev = barvy ? h('div', { class: 'album-barvy' },
    h('div', { class: 'stitky', role: 'group', 'aria-label': 'Ukázat vlajky s barvou' },
      h('button', { type: 'button', class: 'stitek', 'data-barva': '', 'aria-pressed': 'true', onclick: () => vyberBarvu(null) }, 'Všechny'),
      ...BARVY_ALBA.map(([k, ikona, nazev]) => h('button', { type: 'button', class: 'stitek', 'data-barva': k, 'aria-pressed': 'false', onclick: () => vyberBarvu(k) }, `${ikona} ${nazev}`))),
    souhrnBarvy) : null;
  okno('album-vlajek', '🏳️ Album vlajek', `Máš ${mam} z ${staty.length} vlajek. Vlajka se nalepí, když otevřeš kartu státu. U vlajek s ⭐ klepni a dozvíš se příběh.`,
    pribeh,
    filtrBarev,
    mrizka);
  // Třídění podle barev: klepnutí na barvu ukáže jen vlajky, na kterých ta barva je (i ty, které ještě chybí – jako „?“).
  function vyberBarvu(klic) {
    let vidim = 0;
    let mamBarvu = 0;
    for (const el of mrizka.children) {
      const ok = !klic || (barvy?.[el.dataset.iso2] || []).includes(klic);
      el.hidden = !ok;
      if (ok) { vidim += 1; if (!el.classList.contains('chybi')) mamBarvu += 1; }
    }
    for (const b of filtrBarev?.querySelectorAll('button') || []) b.setAttribute('aria-pressed', String(b.dataset.barva === (klic || '')));
    const b = BARVY_ALBA.find((x) => x[0] === klic);
    if (souhrnBarvy) souhrnBarvy.textContent = b ? `Vlajek ${b[3]}: máš ${mamBarvu} z ${vidim}.` : '';
  }
}
function vlajkyAlba(staty, objevene, pribehy, ukazPribeh) {
  return h('div', { class: 'album' }, ...staty.map(([id, s]) => (objevene[id]
      ? (pribehy[id]
        ? h('button', { type: 'button', class: 'album-vlajka album-pribehova', onclick: () => ukazPribeh(s, pribehy[id]) },
          h('img', { src: `data/vlajky/${s.iso2}.png`, alt: s.name, loading: 'lazy' }), h('span', { class: 'album-hvezda', 'aria-hidden': 'true' }, '⭐'), h('span', {}, s.name))
        : h('figure', { class: 'album-vlajka' }, h('img', { src: `data/vlajky/${s.iso2}.png`, alt: s.name, loading: 'lazy' }), h('figcaption', {}, s.name)))
      : h('figure', { class: 'album-vlajka chybi', title: 'Ještě nemáš' }, h('span', { 'aria-hidden': 'true' }, '?'), h('figcaption', {}, '…')))));
}

// ------------------------------------------------------------------ počasí doma
const KODY = { 0: '☀️ jasno', 1: '🌤️ skoro jasno', 2: '⛅ polojasno', 3: '☁️ zataženo', 45: '🌫️ mlha', 48: '🌫️ mlha', 51: '🌦️ mrholení', 61: '🌧️ déšť', 63: '🌧️ déšť', 65: '🌧️ silný déšť',
  71: '🌨️ sněžení', 73: '🌨️ sněžení', 75: '❄️ hustě sněží', 80: '🌦️ přeháňky', 95: '⛈️ bouřka' };
export async function pocasiDoma(bod) {
  const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${bod[1].toFixed(2)}&longitude=${bod[0].toFixed(2)}&current=temperature_2m,weather_code`
    + '&daily=weather_code,temperature_2m_max,temperature_2m_min&forecast_days=3&timezone=auto');
  if (!r.ok) throw new Error('Open-Meteo');
  const d = await r.json();
  // Předpověď na zítra a pozítří (I094) – když ji služba pošle.
  const den = d.daily || {};
  const dny = (den.time || []).slice(1, 3).map((datum, i) => ({
    datum, max: Math.round(den.temperature_2m_max?.[i + 1]), min: Math.round(den.temperature_2m_min?.[i + 1]), popis: KODY[den.weather_code?.[i + 1]] || '🌡️',
  })).filter((x) => Number.isFinite(x.max));
  return { teplota: Math.round(d.current.temperature_2m), popis: KODY[d.current.weather_code] || '🌡️', dny };
}

// ------------------------------------------------------------------ papoušek Kuba s tipy
export const TIPY = ['Zkus Objevuj → Stát dne – každý den jiný stát!', 'Dvěma prsty glóbus přiblížíš, jedním otočíš.', 'Oddal glóbus úplně a poletíš do vesmíru.',
  'V kvízu jde odpovídat i hlasem – klepni na 🎤.', 'V deníku si můžeš označit, kde bydlíš a kde jste byli na výletě.', 'Klepni na vlajku v kartě a zvětší se.',
  'V Hledačce musíš najít místa bez názvů na mapě – teplo, nebo zima?', 'Zkus Výš nebo níž – kolik dáš správně za sebou?', 'Ve vesmíru najdeš sondy Voyager i Halleyovu kometu.',
  'Za odznaky v pasu může být od rodičů odměna!', 'Večer se podívej na oblohu a zapiš si to do deníku pozorování.', 'Řekni „Ukaž Japonsko“ a glóbus tam poletí.'];
export function kubovaRada() { return TIPY[Math.floor(Math.random() * TIPY.length)]; }
// Kuba radí podle toho, co dítě ještě nezkusilo (E063): [akce, tip]. Až je všechno vyzkoušené, přijdou obecné tipy.
export const TIPY_AKCI = [
  ['diktat', 'Zkus Diktát – hlas ti přečte stát nebo město a ty ho napíšeš.'],
  ['skola', 'Ve Škole jsou krátké lekce – třeba o dinosaurech nebo o tom, jak velké jsou státy doopravdy.'],
  ['hadanka', 'Uhodneš dnešní hádanku? Je i lehčí verze pro malé.'],
  ['jeskyne', 'Na glóbu jsou jeskyně – se svítícími červíky i obřími krystaly!'],
  ['zvirataCesko', 'Víš, kde v Česku žijí rysi, bobři nebo lososi? Podívej se na Zvířata Česka.'],
  ['slavneStavby', 'Najdi na glóbu Eiffelovu věž, pyramidy nebo Tančící dům.'],
  ['velkeOstrovy', 'Který ostrov je největší na světě? Zkus vrstvu Největší ostrovy.'],
  ['pravek', 'Vrať se s glóbem do doby dinosaurů – zkus Pravěk.'],
  ['vesmir', 'Oddal glóbus až do vesmíru a přistaň na Měsíci.'],
  ['raketa', 'Zvládneš jemně přistát s raketou na Marsu?'],
  ['kreslit', 'Můžeš kreslit přímo na glóbus – třeba trasu výletu.'],
  ['mjz', 'Zahraj si Město, jméno, zvíře – odpovídat jde i hlasem.'],
  ['poklad', 'Tento týden je na glóbu schovaný poklad – najdeš ho?'],
  ['rychly_najdiVlajku', 'Hlas řekne stát a ty klepneš na správnou vlajku – zkus Najdi vlajku.'],
  ['rychly_zasuvky', 'Víš, jak vypadá zásuvka v Londýně nebo v Tokiu? Zkus kvíz Poznáš zásuvku?'],
  ['dejiny', 'Podívej se, jak vypadal svět dřív – zkus Mapy minulosti.'],
];
/** api: aktivita() – záznam aktivity (klíče „akce:…“), akce(klíč) – spustí akci, jeAkce(klíč) – jestli akce jde spustit. */
export function otevriKubu(api = {}) {
  const vyzkousene = new Set(Object.values(api.aktivita?.() || {}).flatMap((den) => Object.keys(den || {}))
    .filter((k) => k.startsWith('akce:')).map((k) => k.slice(5)));
  const nove = TIPY_AKCI.filter(([k]) => !vyzkousene.has(k) && (!api.jeAkce || api.jeAkce(k)));
  for (let i = nove.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [nove[i], nove[j]] = [nove[j], nove[i]]; }
  let poradi = 0;
  const tip = h('p', { class: 'kuba-tip' });
  const zkus = h('button', { type: 'button', class: 'tlacitko-sekundarni kuba-zkus', hidden: true }, '▶ Zkusit');
  const dalsi = () => {
    // Střídá nevyzkoušené věci (s tlačítkem Zkusit) a obecné rady; když nic nového není, jen obecné rady.
    const z = nove.length && (poradi % 3 !== 2) ? nove[poradi % nove.length] : null;
    poradi += 1;
    tip.textContent = z ? z[1] : kubovaRada();
    zkus.dataset.akce = z ? z[0] : '';
    zkus.hidden = !z || !api.akce;
  };
  zkus.addEventListener('click', () => {
    const k = zkus.dataset.akce;
    document.getElementById('kuba')?.close();
    if (k) api.akce?.(k);
  });
  dalsi();
  okno('kuba', '🦜 Papoušek Kuba radí', 'Kuba zná všechny kouty glóbu.', h('div', { class: 'kuba' }, h('span', { class: 'kuba-papousek', 'aria-hidden': 'true' }, '🦜'), tip),
    h('div', { class: 'kviz-tlacitka' }, zkus, h('button', { type: 'button', class: 'tlacitko-start', onclick: () => { dalsi(); mluv(tip.textContent); } }, '🦜 Další tip')));
  mluv(tip.textContent);
}

// ------------------------------------------------------------------ satelitní snímek dne
export const SNIMKY = [
  ['Delta Nilu', [31, 30.9], 7, 'Nil se před mořem rozvětví do tvaru vějíře – zelená pole uprostřed pouště.'],
  ['Grand Canyon', [-112.1, 36.1], 9.5, 'Řeka Colorado tu za miliony let vyhloubila kaňon hluboký přes kilometr a půl.'],
  ['Velký bariérový útes', [146.8, -18.3], 8, 'Největší korálový útes na světě – je vidět i z vesmíru.'],
  ['Palmové ostrovy v Dubaji', [55.14, 25.12], 12, 'Umělé ostrovy ve tvaru palmy nasypané z písku z mořského dna.'],
  ['Oko Sahary (Richatova struktura)', [-11.4, 21.13], 9.5, 'Kruhy o průměru asi 40 km – vznikly, když déšť a vítr obrušovaly vrstvy hornin.'],
  ['Fjordy Norska', [6.8, 61.2], 8.5, 'Hluboké mořské zátoky, které v době ledové vyhloubily ledovce.'],
  ['Sopka Fudži', [138.73, 35.36], 11, 'Nejvyšší hora Japonska (3 776 m) – kužel sopky se sněhem na vrcholu.'],
  ['Kráter Meteor', [-111.02, 35.03], 13, 'Kráter široký přes kilometr – asi před 50 000 lety sem dopadl železný meteorit.'],
  ['Amazonka u Manausu', [-60, -3.15], 9.5, 'Tmavá řeka Rio Negro a světlá Amazonka tečou vedle sebe a dlouho se nesmíchají.'],
  ['Ledovec Perito Moreno', [-73.05, -50.48], 11, 'Obří ledovec v Patagonii – s rachotem se z něj do jezera odlamují kusy ledu.'],
  ['Mrtvé moře', [35.5, 31.5], 9, 'Nejníž položené jezero na souši – voda je tak slaná, že člověka sama nadnáší.'],
  ['Bahamy – mělké moře', [-77.8, 24.3], 7.5, 'Tyrkysové mělčiny nad písečným dnem – místy je moře hluboké jen pár metrů.'],
  ['Lake Natron – růžové jezero', [36.03, -2.4], 9.5, 'Slané jezero, které do červena barví drobné řasy. Hnízdí tu plameňáci.'],
  ['Himálaj u Everestu', [86.93, 27.99], 10, 'Nejvyšší hory světa – uprostřed Mount Everest (8 849 m).'],
  ['Okavango', [22.9, -19.3], 8, 'Řeka, která nedoteče do moře – rozlije se do obří delty v poušti Kalahari.'],
  ['Holandské poldry', [5.6, 52.6], 9.5, 'Pole na vysušeném mořském dně – leží pod hladinou moře a chrání je hráze.'],
  ['Kanárské ostrovy', [-15.6, 28.3], 7.5, 'Sopečné ostrovy u Afriky – na Tenerife je sopka Teide.'],
  ['Praha z vesmíru', [14.42, 50.08], 11, 'Vltava se kroutí městem – najdeš Pražský hrad a ostrovy na řece?'],
  ['Benátky', [12.33, 45.44], 12.5, 'Město na víc než stovce ostrovů v laguně – místo ulic jsou tu kanály.'],
  ['Uluru', [131.04, -25.34], 12, 'Obří červená skála uprostřed Austrálie, posvátná pro tamní domorodé obyvatele.'],
  ['Pyramidy v Gíze', [31.134, 29.979], 15, 'Tři velké pyramidy staré přes 4 500 let – shora vypadají jako čtverce rozdělené na čtyři trojúhelníky.'],
  ['Manhattan v New Yorku', [-73.97, 40.78], 12.5, 'Ostrov plný mrakodrapů – uprostřed je zelený obdélník Central Parku.'],
  ['Mont-Saint-Michel', [-1.511, 48.636], 14, 'Klášter na skalním ostrůvku ve Francii – při přílivu ho obklopí moře.'],
  ['Sundarbany – delta Gangy', [89.2, 21.9], 8.5, 'Největší mangrovový les na světě. Žijí v něm tygři.'],
  ['Kráter Ngorongoro', [35.587, -3.173], 11, 'Obří kráter vyhaslé sopky v Tanzanii – uvnitř žijí sloni, lvi i nosorožci.'],
  ['Grand Prismatic Spring', [-110.838, 44.525], 15, 'Horký pramen v Yellowstonu v barvách duhy – barvy dělají drobné bakterie.'],
  ['Bora Bora', [-151.74, -16.5], 12, 'Sopečný ostrov obklopený tyrkysovou lagunou a korálovým útesem.'],
  ['Salar de Uyuni', [-67.5, -20.13], 9, 'Největší solná pláň na světě v Bolívii – bílá jako sníh.'],
  ['Velká čínská zeď', [116.57, 40.43], 15, 'Zeď se u Pekingu vine po hřebenech hor.'],
  ['Etna', [14.993, 37.751], 11, 'Nejvyšší činná sopka Evropy na Sicílii.'],
];
export const snimekDne = (d = new Date()) => SNIMKY[denCislo(d) % SNIMKY.length];

// ------------------------------------------------------------------ tajný poklad týdne
export const POKLADY = [[2.29, 48.86], [-74.04, 40.69], [139.75, 35.68], [151.21, -33.86], [-43.21, -22.95], [31.13, 29.98], [116.57, 40.43], [78.04, 27.17], [-72.55, -13.16],
  [28.98, 41.01], [-0.13, 51.5], [12.49, 41.89], [18.42, -33.96], [-99.13, 19.43], [37.62, 55.75], [-122.48, 37.82], [55.27, 25.2], [100.49, 13.75], [-79.38, 43.64], [174.76, -36.85]];
export function pokladTydne(d = new Date()) {
  const tyden = Math.floor(denCislo(d) / 7);
  return POKLADY[(tyden * 7) % POKLADY.length];
}
// Nápověda k pokladu (ve stejném pořadí jako POKLADY).
export const NAPOVEDY_POKLADU = ['Hledej město s železnou věží, která v noci třpytí.', 'Hledej velkou sochu s pochodní u přístavu za oceánem.',
  'Hledej obří město v zemi vycházejícího slunce.', 'Hledej budovu jako plachty lodí – na druhé straně Země.', 'Hledej sochu s rozpřaženýma rukama nad zátokou v Jižní Americe.',
  'Hledej tři obří trojúhelníky v poušti u Nilu.', 'Hledej nejdelší zeď na světě.', 'Hledej bílý mramorový palác lásky v Indii.', 'Hledej ztracené město Inků vysoko v horách.',
  'Hledej město na dvou světadílech u úžiny Bospor.', 'Hledej hodinovou věž Big Ben.', 'Hledej obří starověkou arénu gladiátorů.', 'Hledej Stolovou horu na jihu Afriky.',
  'Hledej obří město, které stojí na místě aztécké metropole.', 'Hledej náměstí s barevnými cibulovitými věžemi.', 'Hledej červený most přes záliv u Tichého oceánu.',
  'Hledej nejvyšší budovu světa v poušti.', 'Hledej zlatý královský palác ve městě andělů v Asii.', 'Hledej vysokou televizní věž u Velkých jezer.',
  'Hledej věž v největším městě Nového Zélandu.'];
export const napovedaPokladu = (d = new Date()) => NAPOVEDY_POKLADU[(Math.floor(denCislo(d) / 7) * 7) % POKLADY.length];
const RAD = Math.PI / 180;
export const km = ([lo1, la1], [lo2, la2]) => 2 * 6371 * Math.asin(Math.sqrt(Math.sin(((la2 - la1) * RAD) / 2) ** 2 + Math.cos(la1 * RAD) * Math.cos(la2 * RAD) * Math.sin(((lo2 - lo1) * RAD) / 2) ** 2));
export function hledejPoklad(bod) {
  const vzd = km(bod, pokladTydne());
  if (vzd < 150) {
    try { localStorage.setItem('globus-poklad', String(Math.floor(denCislo() / 7))); } catch { /* nic */ }
    oslava();
    zvuk('ok');
    return { nalezen: true, text: '💰 Našel jsi tajný poklad týdne! Příští týden bude schovaný jinde.' };
  }
  return { nalezen: false, text: vzd < 800 ? '🔥 Horko! Poklad je blízko.' : vzd < 2500 ? '♨️ Teplo.' : vzd < 6000 ? '🌤️ Vlažno.' : '❄️ Zima – poklad je daleko.' };
}
export const pokladNalezen = () => { try { return localStorage.getItem('globus-poklad') === String(Math.floor(denCislo() / 7)); } catch { return false; } };

// ------------------------------------------------------------------ fotka dne (Wikimedia Commons)
export async function fotkaDne(d = new Date()) {
  const r = await fetch(`https://api.wikimedia.org/feed/v1/wikipedia/cs/featured/${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`);
  if (!r.ok) throw new Error('fotka dne');
  const j = await r.json();
  const img = j.image;
  if (!img) throw new Error('bez fotky');
  return { src: img.thumbnail?.source || img.image?.source, popis: (img.description?.text || '').replace(/<[^>]+>/g, '').slice(0, 220), odkaz: img.file_page };
}
export async function otevriFotkuDne() {
  const telo = h('div', {}, h('p', {}, navigator.onLine ? '⏳ Načítám…' : '📴 Fotka dne potřebuje internet.'));
  okno('fotka-dne', '📷 Fotka dne', 'Vybraná fotografie dne z Wikimedia Commons.', telo);
  if (!navigator.onLine) return;
  try {
    const f = await fotkaDne();
    telo.replaceChildren(h('img', { class: 'fotka-dne', src: f.src, alt: f.popis || 'Fotka dne' }), f.popis ? h('p', {}, f.popis) : '',
      h('p', { class: 'poznamka' }, h('a', { href: f.odkaz, target: '_blank', rel: 'noopener' }, 'Autor a licence na Wikimedia Commons ↗')));
  } catch {
    telo.replaceChildren(h('p', {}, '😕 Dnešní fotku se nepodařilo načíst.'));
  }
}
