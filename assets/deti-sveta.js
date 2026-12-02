// Den dětí ve světě: jak vypadá obyčejný den dítěte ve třiceti zemích – škola, jídlo, hry. Krátké povídání,
// „Ukaž na glóbu“ a výběr světadílu (F061). Jde o typický den, ne o každé dítě v té zemi.
import { h } from './dom.js?v=52dd30e9';
import { ctiSam, tlacitkoCti } from './hlas.js?v=52dd30e9';

export const DETI = [
  ['JPN', '🇯🇵', 'Haruto z Japonska', 'Do školy chodí pěšky sám, s velkou koženou aktovkou randoseru. Po obědě s ostatními uklízí třídu – uklízečky ve škole nemají. Doma jí rýži hůlkami a o víkendu hraje baseball.'],
  ['KEN', '🇰🇪', 'Amani z Keni', 'Do školy to má pět kilometrů a chodí pěšky. Učí se anglicky i svahilsky. Ke snídani je čaj s mlékem a placka čapáti a o přestávce hraje fotbal s míčem z látky.'],
  ['IND', '🇮🇳', 'Priya z Indie', 'Ve škole nosí uniformu a třída má přes čtyřicet dětí. Doma jí rukou rýži s čočkou a kořením. Nejvíc se těší na Diválí – svátek světel s lampičkami a ohňostrojem.'],
  ['BRA', '🇧🇷', 'Lucas z Brazílie', 'Do školy chodí jen dopoledne, odpoledne hraje fotbal na pláži nebo na ulici. Doma se jí rýže s černými fazolemi. Mluví portugalsky.'],
  ['FIN', '🇫🇮', 'Aino z Finska', 'Do školy začala chodit až v sedmi letech. Úkolů má málo a o přestávkách chodí ven i v mrazu. V zimě je venku skoro celý den tma, a tak chodí do sauny.'],
  ['CHN', '🇨🇳', 'Mei z Číny', 'Ve škole se učí tisíce znaků čínského písma. Ráno všichni cvičí na školním hřišti. K obědu jsou knedlíčky a nudle a na Nový rok dostane červenou obálku s penězi.'],
  ['MNG', '🇲🇳', 'Batu z Mongolska', 'Rodina žije v jurtě – kulatém stanu z plsti – a stěhuje se se stády. Batu jezdí na koni od čtyř let. Do školy jezdí na internát a domů jen o prázdninách.'],
  ['AUS', '🇦🇺', 'Ruby z Austrálie', 'Bydlí na farmě daleko od města, a tak se učí přes internet. Vánoce slaví v létě na pláži. Na zahradě jí přes plot skáčou klokani.'],
  ['MEX', '🇲🇽', 'Diego z Mexika', 'K snídani má tortilly s fazolemi. Na Den mrtvých zdobí s rodinou oltář s květinami a cukrovými lebkami – je to veselý svátek vzpomínání.'],
  ['GRL', '🇬🇱', 'Malik z Grónska', 'Bydlí v barevném domku u moře plného ker. V zimě jezdí na saních tažených psy. Mluví grónsky a dánsky a nejoblíbenější jídlo je ryba.'],
  ['USA', '🇺🇸', 'Emma z USA', 'Do školy jezdí žlutým školním autobusem. Ráno ve třídě s rukou na srdci slibuje věrnost vlajce. K obědu si nosí sendvič s arašídovým máslem a po škole hraje basketbal.'],
  ['CAN', '🇨🇦', 'Liam z Kanady', 'V zimě je tolik sněhu, že o přestávce staví sněhové pevnosti. Hraje lední hokej a na palačinky si dává javorový sirup. Ve škole se učí anglicky i francouzsky.'],
  ['PER', '🇵🇪', 'Mateo z Peru', 'Bydlí vysoko v Andách, kde je řidší vzduch. Doma se mluví kečuánsky i španělsky a rodina chová lamy. Jí hodně brambor – v Peru jich pěstují tisíce druhů.'],
  ['ARG', '🇦🇷', 'Valentina z Argentiny', 'Do školy nosí bílý plášť – to je tu školní uniforma. Odpoledne rodina pije z tykvičky čaj maté. Fotbal tu miluje skoro každý.'],
  ['GBR', '🇬🇧', 'Oliver z Británie', 'Do školy začal chodit už ve čtyřech letech a nosí uniformu – svetr, košili a kravatu. Ke snídani má fazole v rajčatové omáčce na toastu. O víkendu hraje fotbal nebo kriket.'],
  ['FRA', '🇫🇷', 'Léa z Francie', 'Ve středu odpoledne mívá volno a chodí na kroužky. Oběd ve školní jídelně má několik chodů – předkrm, hlavní jídlo, sýr a dezert. Ke snídani si namáčí croissant do kakaa.'],
  ['DEU', '🇩🇪', 'Jonas z Německa', 'První den ve škole dostal velký papírový kornout plný sladkostí a pastelek. Do školy jezdí na kole a vyučování často končí už kolem poledne. Ke svačině má chleba se sýrem.'],
  ['ESP', '🇪🇸', 'Pablo ze Španělska', 'Večeří se tu až kolem deváté večer, a tak chodí později spát. V létě je velké horko a prázdniny trvají skoro tři měsíce. Dárky dostává hlavně na Tři krále 6. ledna.'],
  ['RUS', '🇷🇺', 'Saša z Ruska', 'První školní den 1. září nese paní učitelce kytici. Zima je dlouhá a mrazivá, a tak bruslí a jezdí na lyžích. Babička peče bliny – tenké palačinky se zakysanou smetanou.'],
  ['TUR', '🇹🇷', 'Elif z Turecka', 'Ke snídani je na stole spousta talířků – sýr, olivy, rajčata, okurky, vajíčka a med. Ve škole se v pondělí ráno zpívá hymna. Na Den dětí 23. dubna je v celé zemi velká oslava.'],
  ['EGY', '🇪🇬', 'Omar z Egypta', 'Bydlí v Káhiře u řeky Nil, nedaleko pyramid. Ve škole píše arabsky – zprava doleva. Ke snídani jí fazolovou kaši fúl s plackou a volno má v pátek a v sobotu.'],
  ['MAR', '🇲🇦', 'Yasmine z Maroka', 'Bydlí ve starém městě s úzkými uličkami a pestrými trhy. Doma mluví arabsky a ve škole se učí i francouzsky. Ke svačině má placku s medem a k pití mátový čaj.'],
  ['NGA', '🇳🇬', 'Chidi z Nigérie', 'Ve škole nosí uniformu a učí se anglicky, doma mluví jazykem igbo. Nejraději jí rýži džolof s rajčaty a pálivou paprikou. O přestávce hraje fotbal – ten tu miluje skoro každý.'],
  ['GHA', '🇬🇭', 'Kofi z Ghany', 'Jeho jméno prozrazuje, že se narodil v pátek – v Ghaně dostávají děti jméno i podle dne narození. Ve škole mluví anglicky, doma jazykem twi. Nejraději jí fufu – kaši z manioku a banánů.'],
  ['ETH', '🇪🇹', 'Abebe z Etiopie', 'Jí rukou placku indžeru, na kterou se nandávají omáčky. V Etiopii má rok třináct měsíců a Nový rok se slaví v září. Rád běhá – z jeho země pocházejí slavní běžci.'],
  ['ZAF', '🇿🇦', 'Sipho z Jihoafrické republiky', 'Doma mluví zulsky a ve škole se učí i anglicky – jeho země má dvanáct úředních jazyků. Rád jí kukuřičnou kaši pap s grilovaným masem. Na školním výletě viděl slony a žirafy.'],
  ['NPL', '🇳🇵', 'Pasang z Nepálu', 'Bydlí v horách pod Himálajem a do školy jde přes hodinu po strmé stezce. Dvakrát denně jí rýži s čočkovou polévkou – říká se jí dál bhát. Za jasného dne vidí ze školy zasněžené velehory.'],
  ['THA', '🇹🇭', 'Ploy z Thajska', 'Ráno se ve škole stojí v řadě u vlajky a zpívá se hymna. Učitele zdraví úklonou se sepjatýma rukama. K jídlu je rýže s kari a hodně ovoce, třeba sladké mango.'],
  ['IDN', '🇮🇩', 'Putri z Indonésie', 'Žije na ostrově Jáva – jednom ze sedmnácti tisíc ostrovů své země. Do školy ji vozí táta na skútru. Jí rýži s kořeněnou omáčkou a o přestávce skáče přes gumu.'],
  ['NZL', '🇳🇿', 'Aroha z Nového Zélandu', 'Ve škole se učí anglicky i maorsky. Školní tým před zápasem tančí haku – starý maorský tanec. V její zemi žije víc ovcí než lidí.'],
  ['CZE', '🇨🇿', 'A co ty?', 'Jak vypadá tvůj den? Kolik máš do školy, co jíš ke svačině a na co si hraješ? Zkus to někomu vyprávět – třeba kamarádovi z jiné země!'],
];

// Světadíly pro výběr (Česko – „A co ty?“ – je vidět vždycky).
const SVETADILY_DETI = {
  evropa: ['Evropa', 'FIN GBR FRA DEU ESP RUS'],
  asie: ['Asie', 'JPN IND CHN MNG IDN THA NPL TUR'],
  afrika: ['Afrika', 'KEN EGY NGA ZAF MAR ETH GHA'],
  amerika: ['Amerika', 'BRA MEX USA CAN PER ARG GRL'],
  oceanie: ['Austrálie a Oceánie', 'AUS NZL'],
};
export const svetadilDitete = (id) => Object.keys(SVETADILY_DETI).find((k) => SVETADILY_DETI[k][1].split(' ').includes(id)) || null;

/** api: { ukazStat(id) } */
export function otevriDetiSveta(api) {
  let d = document.getElementById('deti-sveta');
  if (!d) {
    d = h('dialog', { id: 'deti-sveta', class: 'dialog dialog-nastroj', 'aria-labelledby': 'deti-sveta-nadpis' });
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    document.body.append(d);
  }
  // Výběr světadílu: ukáže jen děti z něj (a „A co ty?“).
  const vyber = (k) => {
    for (const b of filtr.querySelectorAll('button')) b.setAttribute('aria-checked', String(b.dataset.svetadil === k));
    for (const a of d.querySelectorAll('.deti-karta')) a.hidden = !!k && !!a.dataset.svetadil && a.dataset.svetadil !== k;
  };
  const filtr = h('div', { class: 'kviz-volby skola-filtr deti-filtr', role: 'radiogroup', 'aria-label': 'Světadíl' },
    ...[['', 'Všechny'], ...Object.entries(SVETADILY_DETI).map(([k, [nazev]]) => [k, nazev])].map(([k, nazev]) => h('button', {
      type: 'button', role: 'radio', 'data-svetadil': k, 'aria-checked': String(!k), onclick: () => vyber(k),
    }, nazev)));
  d.replaceChildren(
    h('div', { class: 'dialog-hlava' },
      h('div', {}, h('h2', { id: 'deti-sveta-nadpis' }, '🧒 Den dětí ve světě'), h('p', {}, 'Jak vypadá obyčejný den dětí v různých zemích?')),
      h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))),
    h('div', { class: 'nastroj-obsah' }, filtr, ...DETI.map(([id, vlajka, jmeno, text]) => {
      const p = h('p', {}, text);
      return h('article', { class: 'deti-karta', 'data-svetadil': svetadilDitete(id) || '' },
        h('h3', {}, `${vlajka} ${jmeno}`, tlacitkoCti(() => p, 'Přečíst', { uvod: jmeno })), p,
        id !== 'CZE' ? h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => { d.close(); api.ukazStat?.(id); } }, '🌍 Ukaž na glóbu') : null);
    })));
  if (!d.open) d.showModal();
  ctiSam('Den dětí ve světě.', { zpozdeni: 300 });
}
