// Den dětí ve světě: jak vypadá obyčejný den dítěte v deseti zemích – škola, jídlo, hry. Krátké povídání
// a „Ukaž na glóbu“. Jde o typický den, ne o každé dítě v té zemi.
import { h } from './dom.js?v=e5f71052';
import { ctiSam, tlacitkoCti } from './hlas.js?v=e5f71052';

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
  ['CZE', '🇨🇿', 'A co ty?', 'Jak vypadá tvůj den? Kolik máš do školy, co jíš ke svačině a na co si hraješ? Zkus to někomu vyprávět – třeba kamarádovi z jiné země!'],
];

/** api: { ukazStat(id) } */
export function otevriDetiSveta(api) {
  let d = document.getElementById('deti-sveta');
  if (!d) {
    d = h('dialog', { id: 'deti-sveta', class: 'dialog dialog-nastroj', 'aria-labelledby': 'deti-sveta-nadpis' });
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    document.body.append(d);
  }
  d.replaceChildren(
    h('div', { class: 'dialog-hlava' },
      h('div', {}, h('h2', { id: 'deti-sveta-nadpis' }, '🧒 Den dětí ve světě'), h('p', {}, 'Jak vypadá obyčejný den dětí v různých zemích?')),
      h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))),
    h('div', { class: 'nastroj-obsah' }, ...DETI.map(([id, vlajka, jmeno, text]) => {
      const p = h('p', {}, text);
      return h('article', { class: 'deti-karta' },
        h('h3', {}, `${vlajka} ${jmeno}`, tlacitkoCti(() => p, 'Přečíst', { uvod: jmeno })), p,
        id !== 'CZE' ? h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => { d.close(); api.ukazStat?.(id); } }, '🌍 Ukaž na glóbu') : null);
    })));
  if (!d.open) d.showModal();
  ctiSam('Den dětí ve světě.', { zpozdeni: 300 });
}
