// Co žije v přírodních krajinách (F079): typická zvířata a rostliny ke kartě krajiny (bid jako v data/biomy.json)
// a k rychlému kvízu „Kdo žije v jaké krajině?“. Položka [ikona, název, 1] = jednoznačná, smí do kvízu: nežije ani
// neroste v krajinách, které kvíz nabízí jako špatné možnosti (VZDALENE podle skupiny).
import { h } from './dom.js?v=6cacadbb';

export const ZIVOT_KRAJIN = {
  1: {
    nazev: 'Tropický deštný les', skupina: 'tropy',
    zvirata: [['🐆', 'jaguár', 1], ['🦜', 'papoušek ara', 1], ['🦥', 'lenochod', 1], ['🐸', 'pralesnička', 1], ['🦍', 'gorila', 1], ['🦧', 'orangutan', 1]],
    rostliny: [['🍫', 'kakaovník', 1], ['🍌', 'banánovník', 1], ['🌳', 'kapok', 1], ['🌸', 'orchideje'], ['🌿', 'liány']],
  },
  2: {
    nazev: 'Suchý tropický les', skupina: 'tropy',
    zvirata: [['🐘', 'slon indický', 1], ['🦚', 'páv', 1], ['🐒', 'lemur sifaka', 1], ['🐅', 'tygr']],
    rostliny: [['🌳', 'týk', 1], ['🎋', 'bambus', 1], ['🥭', 'mangovník', 1], ['🌳', 'baobab', 1]],
  },
  3: {
    nazev: 'Tropický jehličnatý les', skupina: 'tropy',
    zvirata: [['🦋', 'motýl monarcha (přezimuje tu)'], ['🦃', 'krocan divoký'], ['🐿️', 'veverka']],
    rostliny: [['🌲', 'borovice'], ['🌲', 'jedle'], ['🌳', 'dub']],
  },
  4: {
    nazev: 'Listnatý a smíšený les', skupina: 'mirny',
    zvirata: [['🦉', 'puštík obecný', 1], ['🦌', 'jelen'], ['🐗', 'prase divoké'], ['🦊', 'liška'], ['🦔', 'ježek'], ['🐿️', 'veverka']],
    rostliny: [['🌳', 'buk', 1], ['🍁', 'javor', 1], ['🌰', 'líska', 1], ['🌳', 'dub']],
  },
  5: {
    nazev: 'Jehličnatý les mírného pásu', skupina: 'mirny',
    zvirata: [['🐻', 'medvěd baribal', 1], ['🦌', 'jelen wapiti', 1], ['🦉', 'sova'], ['🐿️', 'veverka']],
    rostliny: [['🌲', 'sekvoj – nejvyšší stromy světa', 1], ['🌲', 'douglaska', 1], ['🌲', 'smrk', 1], ['🌲', 'jedle', 1]],
  },
  6: {
    nazev: 'Tajga', skupina: 'chlad',
    zvirata: [['🦌', 'los', 1], ['🐱', 'rys kanadský', 1], ['🐻', 'medvěd hnědý'], ['🐺', 'vlk'], ['🦉', 'výr']],
    rostliny: [['🌲', 'smrk', 1], ['🌲', 'modřín', 1], ['🌳', 'bříza', 1], ['🫐', 'borůvky', 1], ['🌲', 'borovice']],
  },
  7: {
    nazev: 'Savana', skupina: 'tropy',
    zvirata: [['🦁', 'lev', 1], ['🦒', 'žirafa', 1], ['🐘', 'slon africký', 1], ['🦓', 'zebra', 1], ['🐆', 'gepard']],
    rostliny: [['🌳', 'baobab', 1], ['🌳', 'akácie'], ['🌾', 'vysoká tráva']],
  },
  8: {
    nazev: 'Step a prérie', skupina: 'mirny',
    zvirata: [['🦬', 'bizon', 1], ['🐎', 'kůň Převalského', 1], ['🐹', 'sysel', 1], ['🦅', 'orel stepní']],
    rostliny: [['🌾', 'kavyl', 1], ['🌻', 'slunečnice', 1], ['🌾', 'traviny']],
  },
  9: {
    nazev: 'Zaplavované travnaté oblasti', skupina: 'tropy',
    zvirata: [['🐊', 'kajman', 1], ['🐾', 'kapybara', 1], ['🐆', 'jaguár', 1], ['🐦', 'čáp jabiru', 1]],
    rostliny: [['🌸', 'lekníny'], ['🌾', 'rákos'], ['🌿', 'papyrus']],
  },
  10: {
    nazev: 'Horské louky a pastviny', skupina: 'hory',
    zvirata: [['🐐', 'kozorožec', 1], ['🦙', 'lama', 1], ['🐂', 'jak', 1], ['🐆', 'levhart sněžný', 1], ['🦅', 'kondor', 1]],
    rostliny: [['🌼', 'protěž', 1], ['🌸', 'hořec', 1], ['🌾', 'horské trávy']],
  },
  11: {
    nazev: 'Tundra', skupina: 'chlad',
    zvirata: [['🦌', 'sob', 1], ['🦊', 'polární liška', 1], ['🦉', 'sovice sněžní', 1], ['🐹', 'lumík', 1], ['🐂', 'pižmoň', 1]],
    rostliny: [['🌳', 'zakrslá bříza', 1], ['🫐', 'brusinky', 1], ['🌿', 'mechy'], ['🌿', 'lišejníky']],
  },
  12: {
    nazev: 'Středomořská krajina', skupina: 'mirny',
    zvirata: [['🐐', 'koza'], ['🦎', 'ještěrka'], ['🐢', 'želva'], ['🦅', 'sup']],
    rostliny: [['🫒', 'olivovník', 1], ['🍇', 'vinná réva', 1], ['💜', 'levandule', 1], ['🌳', 'korkový dub', 1], ['🌿', 'rozmarýn', 1]],
  },
  13: {
    nazev: 'Poušť a polopoušť', skupina: 'poust',
    zvirata: [['🐪', 'velbloud', 1], ['🦊', 'fenek', 1], ['🦎', 'moloch ostnitý', 1], ['🦂', 'štír'], ['🐍', 'chřestýš']],
    rostliny: [['🌵', 'kaktusy', 1], ['🌴', 'datlová palma v oázách', 1], ['🌿', 'welwitschie podivná', 1]],
  },
  14: {
    nazev: 'Mangrovy', skupina: 'tropy',
    zvirata: [['🐟', 'lezec – ryba, která leze po bahně', 1], ['🐒', 'kahau nosatý', 1], ['🐊', 'krokodýl mořský', 1], ['🐅', 'tygr'], ['🦀', 'krabi']],
    rostliny: [['🌳', 'mangrovníky s kořeny jako chůdy', 1]],
  },
  15: {
    nazev: 'Led a skály', skupina: 'chlad',
    zvirata: [['🐧', 'tučňák císařský', 1], ['🐻‍❄️', 'lední medvěd', 1], ['🦭', 'tuleň']],
    rostliny: [['🌿', 'skoro nic – jen lišejníky na skalách']],
  },
};
// Špatné možnosti v kvízu: krajiny, kde zvíře ze skupiny určitě nežije (lev není v tajze ani na ledu…).
export const VZDALENE = { tropy: [6, 11, 15, 12, 8], mirny: [1, 7, 14, 15], chlad: [1, 7, 13, 14, 2], hory: [1, 7, 14, 9], poust: [6, 11, 15, 9, 14] };
export const jmenoBezPopisu = (x) => x.split(' – ')[0].split(' (')[0];

/** Seznamy „Kdo tu žije“ a „Co tu roste“ do karty krajiny. */
export function zivotKrajiny(bid) {
  const z = ZIVOT_KRAJIN[bid];
  if (!z) return [];
  const seznam = (nadpis, pole) => h('div', { class: 'krajina-seznam' }, h('h3', {}, nadpis),
    h('div', { class: 'stitky' }, ...pole.map(([ikona, nazev]) => h('span', { class: 'stitek' }, `${ikona} ${nazev}`))));
  return [seznam('🐾 Kdo tu žije', z.zvirata), seznam('🌿 Co tu roste', z.rostliny)];
}
