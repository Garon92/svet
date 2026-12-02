// Co žije v hlubinách moře (G076): řez oceánem po pásmech od hladiny až na dno nejhlubšího příkopu.
// Hloubky podle Wikipedie: pásma 200 / 1 000 / 4 000 / 6 000 m, Challengerova prohlubeň 10 935 m (měření 2021),
// vrak Titaniku 3 800 m, tučňák císařský 535 m, vorvaň 2 250 m, vorvaňovec zobatý 2 992 m, chobotnice Dumbo 1 000–7 000 m,
// ryby z čeledi Liparidae přes 8 300 m, kožatka velká až 2,7 m, krakatice obrovská s chapadly až 10 m.
import { h } from './dom.js?v=8fe67c3c';
import { tlacitkoCti } from './hlas.js?v=8fe67c3c';

export const PASMA_MORE = [
  {
    od: 0, do: 200, ikona: '☀️', nazev: 'Sluneční pásmo', barva: '#1971c2', text: 'Sem ještě dosvítí slunce, a proto tu roste nejvíc řas a žije nejvíc ryb.',
    zvirata: [['🐬', 'Delfíni a velryby se chodí nadechnout k hladině.'], ['🐢', 'Kožatka velká – největší želva na světě, dlouhá až 2,7 m.'],
      ['🤿', 'Potápěči s bombou sestupují nanejvýš asi do 40 m.']],
  },
  {
    od: 200, do: 1000, ikona: '🌆', nazev: 'Soumračné pásmo', barva: '#1864ab', text: 'Světla ubývá, je tu jen modré šero. Spousta zvířat si tu svítí sama.',
    zvirata: [['🐧', 'Tučňák císařský se při lovu potopí až do 535 m.'], ['🦑', 'Krakatice obrovská – oliheň s chapadly dlouhými až 10 m.']],
  },
  {
    od: 1000, do: 4000, ikona: '🌑', nazev: 'Půlnoční pásmo', barva: '#124a80', text: 'Úplná tma a obrovský tlak vody. Jediné světlo tu dělají svítící zvířata.',
    zvirata: [['🐋', 'Vorvaň se sem potápí až do 2 250 m lovit olihně.'], ['🏅', 'Vorvaňovec zobatý drží rekord mezi savci – potopil se do 2 992 m.'],
      ['🎣', 'Ďasové lákají kořist na svítící „udičku“ na hlavě.'], ['🚢', 'V hloubce 3 800 m leží na dně vrak Titaniku.']],
  },
  {
    od: 4000, do: 6000, ikona: '🧊', nazev: 'Hlubokomořské pláně', barva: '#0b3a66', text: 'Studené a tmavé dno velké části oceánů – je tu ticho a jídla málo.',
    zvirata: [['🐙', 'Chobotnice Dumbo má ploutve jako uši slona Dumba. Žije v hloubce 1 000 až 7 000 m.']],
  },
  {
    od: 6000, do: 10935, ikona: '🕳️', nazev: 'Hlubokomořské příkopy', barva: '#06203a', text: 'Úzké a nejhlubší rýhy v oceánském dně.',
    zvirata: [['🐟', 'Malé průsvitné rybky z čeledi Liparidae žijí i v 8 300 m – nejhlouběji ze všech ryb.'],
      ['🏔️', 'Nejhlubší místo – Challengerova prohlubeň v Mariánském příkopu – má 10 935 m. Mount Everest (8 849 m) by se do ní vešel a nad vrcholem by zbyly ještě přes 2 km vody.']],
  },
];

const cislo = new Intl.NumberFormat('cs-CZ');

export function otevriHlubiny() {
  let d = document.getElementById('hlubiny-more');
  if (!d) {
    d = h('dialog', { id: 'hlubiny-more', class: 'dialog dialog-nastroj', 'aria-labelledby': 'hlubiny-nadpis' });
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    document.body.append(d);
  }
  const zony = PASMA_MORE.map((z) => {
    const telo = h('div', {}, h('p', {}, z.text), h('ul', {}, ...z.zvirata.map(([ikona, t]) => h('li', {}, h('span', { 'aria-hidden': 'true' }, ikona), ' ', t))));
    return h('article', { class: 'hlubiny-zona', style: `--barva-zony:${z.barva}` },
      h('h3', {}, `${z.ikona} ${z.nazev}`, tlacitkoCti(() => telo, 'Přečíst', { uvod: z.nazev })),
      h('small', {}, `${cislo.format(z.od)} – ${cislo.format(z.do)} m`), telo);
  });
  d.replaceChildren(
    h('div', { class: 'dialog-hlava' },
      h('div', {}, h('h2', { id: 'hlubiny-nadpis' }, '🌊 Co žije v hlubinách moře'), h('p', {}, 'Potop se od hladiny až na dno nejhlubšího příkopu.')),
      h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))),
    h('div', { class: 'nastroj-obsah hlubiny' }, ...zony));
  if (!d.open) d.showModal();
}
