// „Věděl jsi, že…?“ – zajímavosti o světadílech a o Zemi. Ukážou se v okně (náhodně nebo podle světadílu)
// a jedna i při spuštění glóbu.
import { h } from './dom.js?v=4ac121c9';
import { ctiSam } from './hlas.js?v=4ac121c9';

export const ZAJIMAVOSTI = {
  evropa: ['🇻🇦 Nejmenší stát světa je Vatikán – je menší než pražská Stromovka.', '🇷🇺 Rusko je největší stát světa a leží v Evropě i v Asii.',
    '🏰 V Česku je přes 2 000 hradů a zámků – víc než skoro kdekoli jinde na světě.', '🌊 Ze žádného místa v Evropě to není k moři dál než asi 700 km – tak členité má pobřeží.',
    '🇮🇸 Na Islandu nežijí komáři.'],
  asie: ['🏔️ V Asii je všech 14 hor vyšších než 8 000 metrů.', '🇨🇳 V Číně žije skoro každý šestý člověk na světě.', '🇮🇩 Indonésie má přes 17 000 ostrovů.',
    '🌊 Bajkal obsahuje víc vody než všechna Velká jezera v Americe dohromady.', '🇯🇵 V Japonsku je víc automatů na pití než v kterékoli jiné zemi.'],
  afrika: ['🌍 Afrika je jediný světadíl, který leží na všech čtyřech polokoulích – severní, jižní, východní i západní.', '🐘 V Africe žije největší suchozemské zvíře (slon) i nejrychlejší (gepard).',
    '🏜️ Sahara je skoro tak velká jako celé Spojené státy.', '🗣️ V Africe se mluví asi dvěma tisíci jazyků.', '🌊 Nil teče přes jedenáct států.'],
  severni_amerika: ['🇨🇦 Kanada má nejdelší pobřeží na světě.', '🌋 Na Havaji vzniká nová pevnina – láva tuhne v moři.',
    '🇺🇸 Grand Canyon je hluboký skoro 2 km a dlouhý 446 km.', '❄️ Grónsko je největší ostrov světa, ale žije na něm jen asi 56 tisíc lidí.', '🦅 Orel bělohlavý je symbolem USA.'],
  jizni_amerika: ['🌳 Amazonský prales vyrábí obrovské množství kyslíku a říká se mu „plíce Země“.', '💦 Nejvyšší vodopád světa, Salto Ángel ve Venezuele, padá z výšky 979 m.',
    '🏔️ Andy jsou nejdelší pohoří na světě – 7 000 km.', '🌵 V poušti Atacama jsou místa, kde nikdy nepršelo.', '🦙 Lamy a alpaky pocházejí z And.'],
  oceanie: ['🦘 V Austrálii žije víc klokanů než lidí.', '🐨 Koala spí až 20 hodin denně.', '🐠 Velký bariérový útes je největší stavba vytvořená živými tvory.',
    '🇳🇿 Na Novém Zélandu je víc ovcí než lidí – asi pět na každého obyvatele.', '🏝️ Tichý oceán je větší než všechna pevnina dohromady.'],
  zeme: ['🌍 Země se otáčí rychlostí asi 1 670 km/h (na rovníku) – a my to necítíme.', '💧 Voda pokrývá 71 % povrchu Země.', '🌋 Na Zemi je asi 1 350 činných sopek.',
    '⚡ Na Zemi udeří blesk asi 100krát za sekundu.', '🧊 Antarktida je největší poušť světa – je to ledová poušť.'],
};
export const NAZVY = { evropa: 'Evropa', asie: 'Asie', afrika: 'Afrika', severni_amerika: 'Severní Amerika', jizni_amerika: 'Jižní Amerika', oceanie: 'Austrálie a Oceánie', zeme: 'Země' };
export const vsechny = () => Object.values(ZAJIMAVOSTI).flat();
export const nahodna = () => { const v = vsechny(); return v[Math.floor(Math.random() * v.length)]; };
// Zajímavost dne (pro všechny stejná).
export const zajimavostDne = (d = new Date()) => { const v = vsechny(); return v[Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000) % v.length]; };

export function otevriZajimavosti(kont = null) {
  let d = document.getElementById('zajimavosti');
  if (!d) {
    d = h('dialog', { id: 'zajimavosti', class: 'dialog dialog-nastroj', 'aria-labelledby': 'zajimavosti-nadpis' });
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    document.body.append(d);
  }
  const seznam = h('ul', { class: 'zajimavosti-seznam' });
  const ukaz = (k) => {
    const pole = k ? ZAJIMAVOSTI[k] : vsechny().sort(() => Math.random() - 0.5).slice(0, 6);
    seznam.replaceChildren(...pole.map((t) => h('li', {}, t)));
    ctiSam(pole.join(' '), { zpozdeni: 300 });
  };
  d.replaceChildren(
    h('div', { class: 'dialog-hlava' },
      h('div', {}, h('h2', { id: 'zajimavosti-nadpis' }, '💡 Věděl jsi, že…?'), h('p', {}, 'Zajímavosti o světadílech a o Zemi.')),
      h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))),
    h('div', { class: 'nastroj-obsah' },
      h('div', { class: 'stitky' }, h('button', { type: 'button', class: 'stitek', onclick: () => ukaz(null) }, '🎲 Náhodné'),
        ...Object.entries(NAZVY).map(([k, n]) => h('button', { type: 'button', class: 'stitek', onclick: () => ukaz(k) }, n))),
      seznam));
  ukaz(kont);
  if (!d.open) d.showModal();
}
