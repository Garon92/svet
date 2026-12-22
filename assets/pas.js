// Cestovatelský pas: razítka za objevené státy a kraje, odznaky za úspěchy. Pamatuje si to prohlížeč.
import { h, sTvarem } from './dom.js?v=a71cfc10';
import { sCtenimDialogu } from './dialog-cteni.js?v=a71cfc10';
import { blokNalepek } from './nalepky.js?v=a71cfc10';

const KLIC = 'globus-pas';
const KONTINENTY = {
  evropa: ['Evropa', '🏰'], asie: ['Asie', '🐉'], afrika: ['Afrika', '🦁'], severni_amerika: ['Severní Amerika', '🦅'],
  jizni_amerika: ['Jižní Amerika', '🦜'], oceanie: ['Austrálie a Oceánie', '🦘'],
};

// Odznaky: `splneno(s)` dostane souhrn pasu (počty) a vrací true, když je odznak získaný.
// `postup(s)` → [kolik, z kolika] – u nezískaného odznaku se ukáže, kolik ještě chybí.
const ODZNAKY = [
  { id: 'prvni', ikona: '🎫', nazev: 'První razítko', popis: 'Objev první stát – stačí otevřít jeho kartu.', splneno: (s) => s.staty >= 1, postup: (s) => [s.staty, 1] },
  { id: 'cestovatel', ikona: '🧳', nazev: 'Cestovatel', popis: 'Objev 10 států.', splneno: (s) => s.staty >= 10, postup: (s) => [s.staty, 10] },
  { id: 'pul-sveta', ikona: '🌍', nazev: 'Půl světa', popis: 'Objev polovinu všech států světa.', splneno: (s) => s.staty >= s.celkem / 2, postup: (s) => [s.staty, Math.ceil(s.celkem / 2)] },
  {
    id: 'vsechny-svetadily', ikona: '🥇', nazev: 'Na všech světadílech', popis: 'Objev aspoň jeden stát na každém obydleném světadílu (6).',
    splneno: (s) => ['evropa', 'asie', 'afrika', 'severni_amerika', 'jizni_amerika', 'oceanie'].every((k) => (s.kont[k]?.objeveno || 0) > 0),
    postup: (s) => [['evropa', 'asie', 'afrika', 'severni_amerika', 'jizni_amerika', 'oceanie'].filter((k) => (s.kont[k]?.objeveno || 0) > 0).length, 6],
  },
  { id: 'cely-svet', ikona: '🏆', nazev: 'Celý svět', popis: 'Objev všechny státy světa.', splneno: (s) => s.celkem > 0 && s.staty >= s.celkem, postup: (s) => [s.staty, s.celkem] },
  ...Object.entries(KONTINENTY).map(([k, [nazev, ikona]]) => ({
    id: `kont-${k}`, ikona, nazev: `Znalec: ${nazev}`, popis: `Objev všechny státy – ${nazev}.`,
    splneno: (s) => s.kont[k] && s.kont[k].objeveno >= s.kont[k].celkem,
    postup: (s) => [s.kont[k]?.objeveno || 0, s.kont[k]?.celkem || 0],
  })),
  { id: 'kraje', ikona: '🇨🇿', nazev: 'Znalec Česka', popis: 'Objev všech 14 krajů Česka.', splneno: (s) => s.kraje >= 14, postup: (s) => [s.kraje, 14] },
  { id: 'kviz', ikona: '⭐', nazev: 'Hvězda kvízu', popis: 'Získej v kvízu 3 hvězdy.', splneno: (s) => s.kvizy3 >= 1, postup: (s) => [s.kvizy3, 1] },
  { id: 'kviz-10', ikona: '🥇', nazev: 'Kvízový šampion', popis: 'Získej 3 hvězdy v 10 kvízech.', splneno: (s) => s.kvizy3 >= 10, postup: (s) => [s.kvizy3, 10] },
  { id: 'vyprava', ikona: '🧭', nazev: 'Průzkumník', popis: 'Dokonči výpravu s průvodcem.', splneno: (s) => s.vypravy >= 1 },
  { id: 'vypravy', ikona: '🗺️', nazev: 'Velký průzkumník', popis: 'Dokonči všechny výpravy.', splneno: (s) => s.vypravyCelkem > 0 && s.vypravy >= s.vypravyCelkem, postup: (s) => [s.vypravy, s.vypravyCelkem] },
  { id: 'foto', ikona: '📷', nazev: 'Bystré oko', popis: 'Ve fotokvízu se 10× tref.', splneno: (s) => s.foto >= 10, postup: (s) => [s.foto, 10] },
  { id: 'rekordy', ikona: '🏅', nazev: 'Lovec rekordů', popis: 'Najdi v kvízu 10 rekordů Země.', splneno: (s) => s.rekordy >= 10, postup: (s) => [s.rekordy, 10] },
  { id: 'serie-3', ikona: '🔥', nazev: 'Tři dny v řadě', popis: 'Odpověz na otázku dne tři dny po sobě.', splneno: (s) => s.serie >= 3, postup: (s) => [s.serie, 3] },
  { id: 'serie-7', ikona: '📅', nazev: 'Celý týden', popis: 'Odpověz na otázku dne sedm dní po sobě.', splneno: (s) => s.serie >= 7, postup: (s) => [s.serie, 7] },
  { id: 'serie-30', ikona: '🌟', nazev: 'Měsíc v kuse', popis: 'Odpověz na otázku dne třicet dní po sobě.', splneno: (s) => s.serie >= 30, postup: (s) => [s.serie, 30] },
  { id: 'lekce-5', ikona: '🎒', nazev: 'Pilný žák', popis: 'Dokonči pět lekcí ve Škole.', splneno: (s) => s.lekce >= 5, postup: (s) => [s.lekce, 5] },
  { id: 'lekce-vse', ikona: '🎓', nazev: 'Jednička', popis: 'Dokonči všechny lekce ve Škole na tři hvězdy.', splneno: (s) => s.lekceCelkem > 0 && s.lekceTri >= s.lekceCelkem, postup: (s) => [s.lekceTri, s.lekceCelkem] },
  { id: 'pexeso', ikona: '🃏', nazev: 'Pexesák', popis: 'Dohraj pexeso.', splneno: (s) => s.hry.pexeso >= 1 },
  { id: 'kvarteto', ikona: '🎴', nazev: 'Karetní mistr', popis: 'Poraz počítač v kvartetu států.', splneno: (s) => s.hry.kvarteto >= 1 },
  { id: 'skladacka', ikona: '🧩', nazev: 'Skladatel map', popis: 'Slož celou skládačku.', splneno: (s) => s.hry.skladacka >= 1 },
  { id: 'anglicky', ikona: '🔤', nazev: 'Angličtinář', popis: 'Získej 3 hvězdy v kvízu Anglicky.', splneno: (s) => !!s.kviz3.anglicky },
  { id: 'hrady', ikona: '🏰', nazev: 'Kastelán', popis: 'Prohlédni si 10 hradů a zámků.', splneno: (s) => s.objev.hrad >= 10, postup: (s) => [s.objev.hrad || 0, 10] },
  { id: 'jidla', ikona: '🍽️', nazev: 'Gurmán', popis: 'Prohlédni si 10 jídel světa.', splneno: (s) => s.objev.jidlo >= 10, postup: (s) => [s.objev.jidlo || 0, 10] },
  { id: 'svatky', ikona: '🎉', nazev: 'Znalec svátků', popis: 'Prohlédni si 10 svátků ve světě.', splneno: (s) => s.objev.svatek >= 10, postup: (s) => [s.objev.svatek || 0, 10] },
  { id: 'svatky-kviz', ikona: '🎊', nazev: 'Oslavenec', popis: 'Získej 3 hvězdy v kvízu Svátky světa.', splneno: (s) => !!s.kviz3.svatky },
  { id: 'jidla-kviz', ikona: '👨‍🍳', nazev: 'Šéfkuchař', popis: 'Získej 3 hvězdy v kvízu Jídla světa.', splneno: (s) => !!s.kviz3.jidla },
  { id: 'hrady-30', ikona: '🛡️', nazev: 'Rytíř', popis: 'Prohlédni si 30 hradů a zámků.', splneno: (s) => s.objev.hrad >= 30, postup: (s) => [s.objev.hrad || 0, 30] },
  { id: 'botanik', ikona: '🌷', nazev: 'Botanik', popis: 'Prohlédni si všech 30 vzácných rostlin Česka (vrstva Vzácné rostliny Česka).', splneno: (s) => s.objev.rostlinaCZ >= 30, postup: (s) => [s.objev.rostlinaCZ || 0, 30] },
  // Dávka 538 (K110, K112–K115).
  { id: 'znalec-zvirat', ikona: '🦁', nazev: 'Znalec zvířat', popis: 'Prohlédni si kartu 50 různých zvířat (vrstva Zvířata světa).', splneno: (s) => s.zvirata >= 50, postup: (s) => [s.zvirata || 0, 50] },
  { id: 'historik', ikona: '📜', nazev: 'Historik', popis: 'Přečti si krátkou historii 30 států (řádek 📜 v kartě státu).', splneno: (s) => s.objev.historie >= 30, postup: (s) => [s.objev.historie || 0, 30] },
  { id: 'cyklista', ikona: '🚴', nazev: 'Cyklista', popis: 'Projeď všech 7 dálkových cyklostezek Česka – otevři kartu každé (vrstva Cyklostezky).', splneno: (s) => s.objev.cyklo >= 7, postup: (s) => [s.objev.cyklo || 0, 7] },
  { id: 'rodinny-cestovatel', ikona: '👨‍👩‍👧', nazev: 'Rodinný cestovatel', popis: 'Dokonči rodinnou výpravu – kam se poletí dál, rozhoduje hlasování celé rodiny.', splneno: (s) => s.objev.rodinna >= 1 },
  { id: 'knihomol', ikona: '📚', nazev: 'Knihomol', popis: 'Navštiv 10 míst ze slavných knih (vrstva Místa ze slavných knih).', splneno: (s) => s.objev.kniha >= 10, postup: (s) => [s.objev.kniha || 0, 10] },
  { id: 'lekce-svetadily', ikona: '🗺️', nazev: 'Cestovatel po světadílech', popis: 'Dokonči ve Škole lekce Afrika, Asie, Amerika a Austrálie.', splneno: (s) => s.lekceSvetadily >= 4, postup: (s) => [s.lekceSvetadily, 4] },
  { id: 'hry-vse', ikona: '🎲', nazev: 'Hráč', popis: 'Dohraj pexeso, poraz počítač v kvartetu a slož skládačku.', splneno: (s) => s.hry.pexeso >= 1 && s.hry.kvarteto >= 1 && s.hry.skladacka >= 1,
    postup: (s) => [['pexeso', 'kvarteto', 'skladacka'].filter((x) => s.hry[x] >= 1).length, 3] },
  { id: 'sousede-kviz', ikona: '🤝', nazev: 'Dobrý soused', popis: 'Získej 3 hvězdy v kvízu Sousedé.', splneno: (s) => !!s.kviz3.sousede },
  { id: 'jazyky-kviz', ikona: '🗣️', nazev: 'Polyglot', popis: 'Získej 3 hvězdy v kvízu Jazyky.', splneno: (s) => !!s.kviz3.jazyky },
  { id: 'satelit-kviz', ikona: '🛰️', nazev: 'Kosmonaut', popis: 'Získej 3 hvězdy v Satelitní hádance.', splneno: (s) => !!s.kviz3.satelit },
  { id: 'sopky', ikona: '🌋', nazev: 'Vulkanolog', popis: 'Dokonči výpravu Sopky a zemětřesení.', splneno: (s) => !!s.vypravyId.sopky },
  { id: 'reky', ikona: '🛶', nazev: 'Lodník', popis: 'Dokonči výpravu Největší řeky světa.', splneno: (s) => !!s.vypravyId.reky },
  { id: 'pravek', ikona: '🦕', nazev: 'Paleontolog', popis: 'Projdi všech 6 dob pravěké Země.', splneno: (s) => s.objev.pravek >= 6, postup: (s) => [s.objev.pravek || 0, 6] },
  { id: 'planetaFoto', ikona: '📷', nazev: 'Fotograf planety', popis: 'Splň tři fotografické výpravy v Živé planetě.', splneno: (s) => s.objev.planetaFoto >= 3, postup: (s) => [s.objev.planetaFoto || 0, 3] },
  { id: 'planetaPoznavani', ikona: '🔎', nazev: 'Bystré oko', popis: 'Prozkoumej šest různých věcí v Živé planetě.', splneno: (s) => s.objev.planetaPoznavani >= 6, postup: (s) => [s.objev.planetaPoznavani || 0, 6] },
  { id: 'astronaut', ikona: '🧑‍🚀', nazev: 'Astronaut', popis: 'Navštiv Měsíc a všech 7 dalších planet Sluneční soustavy.', splneno: (s) => s.objev.planeta >= 8, postup: (s) => [s.objev.planeta || 0, 8] },
  { id: 'cas', ikona: '⏳', nazev: 'Cestovatel časem', popis: 'Projdi všech 12 map minulosti – od Římanů po rok 1993.', splneno: (s) => s.objev.era >= 12, postup: (s) => [s.objev.era || 0, 12] },
  { id: 'dejiny-kviz', ikona: '📜', nazev: 'Historik', popis: 'Získej 3 hvězdy v kvízu Mapy minulosti.', splneno: (s) => !!s.kviz3.dejiny },
  { id: 'planety-kviz', ikona: '🔭', nazev: 'Hvězdář', popis: 'Získej 3 hvězdy v kvízu Planety.', splneno: (s) => !!s.kviz3.planety },
  { id: 'souboj', ikona: '⚔️', nazev: 'Vojevůdce', popis: 'Vyhraj Souboj o mapu proti počítači.', splneno: (s) => s.hry.souboj >= 1 },
  { id: 'souboj-cesko', ikona: '🇨🇿', nazev: 'Hejtman', popis: 'Vyhraj Souboj o mapu na mapě Kraje Česka proti počítači.', splneno: (s) => s.hry['souboj-cesko'] >= 1 },
  { id: 'souboj-svet', ikona: '🌍', nazev: 'Vládce světa', popis: 'Vyhraj Souboj o mapu na mapě Celý svět proti počítači.', splneno: (s) => s.hry['souboj-svet'] >= 1 },
  { id: 'vesmir-let', ikona: '🚀', nazev: 'Start!', popis: 'Odleť z glóbu do vesmíru (oddal glóbus až ke Slunci).', splneno: (s) => s.objev.vesmir >= 1 },
  { id: 'galaxie', ikona: '🌌', nazev: 'Galaktický cestovatel', popis: 'Doleť ve vesmíru až k Mléčné dráze a dalším galaxiím.', splneno: (s) => s.objev.galaxie >= 1 },
  { id: 'dalekohled', ikona: '🔭', nazev: 'Astronom', popis: 'Prohlédni si dalekohledem 5 hvězd, galaxií nebo mlhovin.', splneno: (s) => s.objev.dalekohled >= 5, postup: (s) => [s.objev.dalekohled || 0, 5] },
  { id: 'povesti', ikona: '🏹', nazev: 'Znalec pověstí', popis: 'Přečti si v dalekohledu 3 pověsti souhvězdí.', splneno: (s) => s.objev.povest >= 3, postup: (s) => [s.objev.povest || 0, 3] },
  { id: 'pilot', ikona: '🛬', nazev: 'Pilot rakety', popis: 'Přistaň s raketou na Měsíci, na Marsu i na Zemi.', splneno: (s) => s.objev.pristani >= 3, postup: (s) => [s.objev.pristani || 0, 3] },
  { id: 'radiohra', ikona: '📻', nazev: 'Ucho cestovatele', popis: 'Uhodni ve hře s rádii aspoň 4 rádia z 5.', splneno: (s) => s.hry.radiohra >= 1 },
  { id: 'hledacka', ikona: '🔎', nazev: 'Průzkumník glóbu', popis: 'Najdi v Hledačce všech 5 míst.', splneno: (s) => s.hry.hledacka >= 1 },
  { id: 'cestovatel-hra', ikona: '🧳', nazev: 'Světoběžník', popis: 'Dojeď ve hře na cestovatele do cíle za 3 hvězdy.', splneno: (s) => s.hry.cestovatel >= 1 },
  { id: 'rychle', ikona: '⚡', nazev: 'Rychlé prsty', popis: 'Najdi v Rychlých prstech aspoň 10 míst za minutu.', splneno: (s) => s.hry.rychle >= 1 },
  { id: 'zvirata-kviz', ikona: '🦁', nazev: 'Zoolog', popis: 'Získej 3 hvězdy v kvízu Kde žije zvíře?', splneno: (s) => !!s.kviz3.zvirata },
  { id: 'obrysy-kviz', ikona: '🏝️', nazev: 'Kartograf', popis: 'Získej 3 hvězdy v kvízu Obrysy řek, ostrovů, hor a poloostrovů.', splneno: (s) => !!s.kviz3.obrysy },
  { id: 'duel', ikona: '🆚', nazev: 'Soupeř', popis: 'Dohraj souboj dvou hráčů – na jedné obrazovce nebo na dvou zařízeních.', splneno: (s) => s.hry.duel >= 1 },
  // Další odznaky (dávka 2) – mezistupně, ať je pořád na co se těšit.
  { id: 'cestovatel-25', ikona: '🎒', nazev: 'Zvídavý cestovatel', popis: 'Objev 25 států.', splneno: (s) => s.staty >= 25, postup: (s) => [s.staty, 25] },
  { id: 'cestovatel-50', ikona: '✈️', nazev: 'Letec', popis: 'Objev 50 států.', splneno: (s) => s.staty >= 50, postup: (s) => [s.staty, 50] },
  { id: 'cestovatel-100', ikona: '🛳️', nazev: 'Mořeplavec', popis: 'Objev 100 států.', splneno: (s) => s.staty >= 100, postup: (s) => [s.staty, 100] },
  { id: 'kviz-25', ikona: '🏆', nazev: 'Kvízový velmistr', popis: 'Získej 3 hvězdy ve 25 kvízech.', splneno: (s) => s.kvizy3 >= 25, postup: (s) => [s.kvizy3, 25] },
  { id: 'vlajky-kviz', ikona: '🚩', nazev: 'Vexilolog', popis: 'Získej 3 hvězdy v kvízu Vlajky.', splneno: (s) => !!s.kviz3.vlajky },
  { id: 'staty-kviz', ikona: '🗺️', nazev: 'Znalec států', popis: 'Získej 3 hvězdy v kvízu Státy.', splneno: (s) => !!s.kviz3.staty },
  { id: 'mesta-kviz', ikona: '🏙️', nazev: 'Znalec hlavních měst', popis: 'Získej 3 hvězdy v kvízu Hlavní města.', splneno: (s) => !!s.kviz3.mesta },
  { id: 'siluety-kviz', ikona: '✂️', nazev: 'Stínový detektiv', popis: 'Získej 3 hvězdy v kvízu Obrysy států.', splneno: (s) => !!s.kviz3.siluety },
  { id: 'hymny-kviz', ikona: '🎺', nazev: 'Hudební cestovatel', popis: 'Získej 3 hvězdy v kvízu Hymny.', splneno: (s) => !!s.kviz3.hymny },
  { id: 'cz-kraje-kviz', ikona: '🏛️', nazev: 'Krajský odborník', popis: 'Získej 3 hvězdy v kvízu Kraje Česka.', splneno: (s) => !!s.kviz3.cz_kraje },
  { id: 'cz-reky-kviz', ikona: '🛶', nazev: 'Vodák', popis: 'Získej 3 hvězdy v kvízu Řeky Česka.', splneno: (s) => !!s.kviz3.cz_reky },
  { id: 'cz-pohori-kviz', ikona: '🥾', nazev: 'Horal', popis: 'Získej 3 hvězdy v kvízu Pohoří Česka.', splneno: (s) => !!s.kviz3.cz_pohori },
  { id: 'lekce-10', ikona: '📚', nazev: 'Knihomol', popis: 'Dokonči deset lekcí ve Škole.', splneno: (s) => s.lekce >= 10, postup: (s) => [s.lekce, 10] },
  // Odznaky za témata rychlých kvízů (D075) – 3 hvězdy v kvízu.
  { id: 'sport-kviz', ikona: '🏅', nazev: 'Sportovec', popis: 'Získej 3 hvězdy ve Sportovním kvízu.', splneno: (s) => !!s.kviz3['rychly-sport'] },
  { id: 'symboly-kviz', ikona: '🦘', nazev: 'Strážce symbolů', popis: 'Získej 3 hvězdy v kvízu Zvířata a symboly států.', splneno: (s) => !!s.kviz3['rychly-symboly'] },
  { id: 'pisma-kviz', ikona: '📝', nazev: 'Písař', popis: 'Získej 3 hvězdy v kvízu Poznáš písmo?', splneno: (s) => !!s.kviz3['rychly-pisma'] },
  { id: 'reky-sveta-kviz', ikona: '🌊', nazev: 'Říční kapitán', popis: 'Získej 3 hvězdy v kvízu Kudy teče řeka?', splneno: (s) => !!s.kviz3['rychly-rekyStaty'] },
  { id: 'objevitele-kviz', ikona: '🧭', nazev: 'Objevitel', popis: 'Získej 3 hvězdy v kvízu Objevitelé.', splneno: (s) => !!s.kviz3['rychly-objevitele'] },
  { id: 'meny-kviz', ikona: '💰', nazev: 'Bankéř', popis: 'Získej 3 hvězdy v kvízu Měny světa.', splneno: (s) => !!s.kviz3['rychly-meny'] },
  { id: 'vlajky-detektiv', ikona: '🏳️', nazev: 'Vlajkový detektiv', popis: 'Získej 3 hvězdy v kvízu Rozlišuj podobné vlajky.', splneno: (s) => !!s.kviz3['rychly-podobneVlajky'] },
  { id: 'ceska-mista-kviz', ikona: '🥨', nazev: 'Znalec českých měst', popis: 'Získej 3 hvězdy v kvízu Čím je známé české město?', splneno: (s) => !!s.kviz3['rychly-ceskaMista'] },
  // Tajné odznaky (E086): dokud je dítě nezíská, ukazují se jen jako „❓ Tajný odznak“.
  { id: 'tajny-sova', ikona: '🦉', nazev: 'Noční sova', popis: 'Tajný odznak: objevoval/a jsi glóbus večer po osmé.', tajny: true, splneno: (s) => !!s.tajne.sova },
  { id: 'tajny-tucnak', ikona: '🐧', nazev: 'Za tučňáky', popis: 'Tajný odznak: podíval/a ses do Antarktidy.', tajny: true, splneno: (s) => !!s.tajne.tucnak },
  { id: 'tajny-ahoj', ikona: '👋', nazev: 'Zdvořilý cestovatel', popis: 'Tajný odznak: pozdravil/a jsi glóbus – do hledání jsi napsal/a „ahoj“.', tajny: true, splneno: (s) => !!s.tajne.ahoj },
];
// Razítka z vesmíru a z minulosti (pořadí a popisky v pasu).
const VESMIR = [['merkur', '🪨', 'Merkur'], ['venuse', '🌕', 'Venuše'], ['mesic', '🌕', 'Měsíc'], ['mars', '🔴', 'Mars'], ['jupiter', '🟠', 'Jupiter'], ['saturn', '🪐', 'Saturn'], ['uran', '🔵', 'Uran'], ['neptun', '🔷', 'Neptun']];
const MINULOST = [117, 800, 880, 1270, 1378, 1500, 1648, 1812, 1914, 1925, 1960, 1993];
const ZALOHA = 'globus-pas-zaloha'; // pas před posledním smazáním
const PRAZDNY = () => ({ staty: {}, kraje: {}, vypravy: {}, kvizy3: 0, foto: 0, rekordy: 0, odznaky: {}, hry: {}, objev: {}, kviz3: {} });

function nacti() {
  try {
    return { ...PRAZDNY(), ...JSON.parse(localStorage.getItem(KLIC) || '{}') };
  } catch {
    return PRAZDNY();
  }
}

export class Pas {
  /** @param {object} api – info() → údaje o státech, vypravyCelkem, serie() → nejdelší série otázek dne, onOdznak(odznak) */
  constructor(api) {
    this.api = api;
    this.d = nacti();
  }

  uloz() {
    try { localStorage.setItem(KLIC, JSON.stringify(this.d)); } catch { /* soukromé okno */ }
  }

  souhrn() {
    const info = this.api.info();
    const staty = Object.entries(info).filter(([, s]) => s.stat);
    const kont = {};
    for (const [id, s] of staty) {
      const k = (kont[s.kont] ||= { celkem: 0, objeveno: 0 });
      k.celkem += 1;
      if (this.d.staty[id]) k.objeveno += 1;
    }
    return {
      staty: staty.filter(([id]) => this.d.staty[id]).length, celkem: staty.length, kont,
      kraje: Object.keys(this.d.kraje).length, kvizy3: this.d.kvizy3, foto: this.d.foto, rekordy: this.d.rekordy,
      vypravy: Object.keys(this.d.vypravy).length, vypravyCelkem: this.api.vypravyCelkem || 0, serie: this.api.serie?.() || 0, vypravyId: this.d.vypravy || {},
      lekce: this.api.lekce?.()?.hotovo || 0, lekceTri: this.api.lekce?.()?.tri || 0, lekceCelkem: this.api.lekce?.()?.celkem || 0,
      lekceSvetadily: this.api.lekce?.()?.svetadily || 0,
      hry: this.d.hry || {}, kviz3: this.d.kviz3 || {},
      objev: Object.fromEntries(Object.entries(this.d.objev || {}).map(([k, v]) => [k, Object.keys(v).length])),
      tajne: this.d.tajne || {},
      // Kolik různých zvířat dítě vidělo (sbírka zvířat) – pro odznak Znalec zvířat.
      zvirata: (() => { try { return new Set(JSON.parse(localStorage.getItem('globus-zvirata-videl') || '[]')).size; } catch { return 0; } })(),
    };
  }

  // Tajný odznak: poznamenat, že se to stalo, a odznak udělit (když jsou načtená data o státech).
  tajny(id) {
    if (this.d.tajne?.[id]) return;
    (this.d.tajne ||= {})[id] = 1;
    this.uloz();
    this.zkontroluj();
    this.uloz();
  }

  pocetOdznaku() { return ODZNAKY.filter((o) => this.d.odznaky[o.id]).length; }

  celkemOdznaku() { return ODZNAKY.length; }

  // Zkontroluje odznaky a nové oznámí (jen když už jsou načtená data o státech).
  zkontroluj() {
    if (!Object.keys(this.api.info()).length) return;
    const s = this.souhrn();
    for (const o of ODZNAKY) {
      if (!this.d.odznaky[o.id] && o.splneno(s)) {
        this.d.odznaky[o.id] = new Date().toISOString().slice(0, 10);
        this.api.onOdznak?.(o);
      }
    }
    this.uloz();
  }

  stat(id, jak = 1) {
    if (!id || !this.api.info()[id]?.stat) return;
    if ((this.d.staty[id] || 0) >= jak) return;
    const novy = !this.d.staty[id];
    this.d.staty[id] = jak;
    if (novy) {
      this.d.naposledy = [id, ...(this.d.naposledy || []).filter((x) => x !== id)].slice(0, 12);
      this.api.onRazitko?.(id);
    }
    this.zkontroluj();
    return novy;
  }

  kraj(id) {
    if (!id || this.d.kraje[id]) return;
    this.d.kraje[id] = 1;
    this.zkontroluj();
  }

  vyprava(id) {
    this.d.vypravy[id] = new Date().toISOString().slice(0, 10);
    this.zkontroluj();
  }

  kviz(hvezdy, tema) {
    if (hvezdy >= 3) {
      this.d.kvizy3 += 1;
      if (tema) (this.d.kviz3 ||= {})[tema] = 1;
      this.zkontroluj();
    }
  }

  // Dohraná hra (pexeso, kvarteto – výhra, skládačka).
  hra(druh) {
    const hry = (this.d.hry ||= {});
    hry[druh] = (hry[druh] || 0) + 1;
    this.zkontroluj();
  }

  // Prohlédnutá věc (hrad, jídlo, svátek, doba pravěku) – počítá se každá jen jednou.
  // Vrátí true jen při prvním objevu (týdenní přehled a cíle rodičů – K221).
  objev(druh, id) {
    if (id == null) return false;
    const v = ((this.d.objev ||= {})[druh] ||= {});
    if (v[id]) return false;
    v[id] = 1;
    this.zkontroluj();
    return true;
  }

  trefa(druh) {
    if (druh === 'foto') this.d.foto += 1;
    if (druh === 'rekordy') this.d.rekordy += 1;
    this.zkontroluj();
  }

  hotoveVypravy() {
    return this.d.vypravy;
  }

  // Sloučí pas z jiného zařízení: razítka a odznaky se sečtou (z data se vezme dřívější), počty se nezdvojí.
  slouc(jiny) {
    const d = this.d;
    for (const [id, jak] of Object.entries(jiny?.staty || {})) d.staty[id] = Math.max(d.staty[id] || 0, jak);
    for (const id of Object.keys(jiny?.kraje || {})) d.kraje[id] = 1;
    for (const [id, datum] of Object.entries(jiny?.vypravy || {})) if (!d.vypravy[id] || datum < d.vypravy[id]) d.vypravy[id] = datum;
    for (const k of ['kvizy3', 'foto', 'rekordy']) d[k] = Math.max(d[k] || 0, jiny?.[k] || 0);
    for (const [id, datum] of Object.entries(jiny?.odznaky || {})) if (!d.odznaky[id] || datum < d.odznaky[id]) d.odznaky[id] = datum;
    for (const [k, n] of Object.entries(jiny?.hry || {})) (d.hry ||= {})[k] = Math.max(d.hry[k] || 0, n);
    for (const k of Object.keys(jiny?.kviz3 || {})) (d.kviz3 ||= {})[k] = 1;
    for (const [druh, v] of Object.entries(jiny?.objev || {})) Object.assign(((d.objev ||= {})[druh] ||= {}), v);
    d.naposledy = [...new Set([...(d.naposledy || []), ...(jiny?.naposledy || [])])].slice(0, 12);
    this.uloz();
    this.zkontroluj();
  }

  // Odznaky v pasu: nahoře získané (nejnovější první), pak ty, ke kterým chybí nejméně.
  serazeneOdznaky(s) {
    const podil = (o) => {
      if (!o.postup) return 0;
      const [kolik, z] = o.postup(s);
      return z ? Math.min(1, kolik / z) : 0;
    };
    return [...ODZNAKY].sort((a, b) => {
      const da = this.d.odznaky[a.id];
      const db = this.d.odznaky[b.id];
      if (da && db) return db.localeCompare(da);
      if (da || db) return da ? -1 : 1;
      return podil(b) - podil(a);
    });
  }

  // 40) Diplom cestovatele: obrázek k uložení nebo vytištění (jméno se nikam neukládá ani neposílá).
  // Motivy (J035): zlatý, vesmírný, přírodní a mořský – barvy, rámeček a obrázky v rozích.
  diplom(el, zpet) {
    const MOTIVY = {
      zlaty: { nazev: '🏆 Zlatý', pozadi: '#fdf6e3', ram: '#c9971c', nadpis: '#7a4f00', text: '#3a3020', jmeno: '#1c3d6e', pata: '#5a4a2a', rohy: ['🌍', '🧭', '🗺️', '✈️'] },
      vesmir: { nazev: '🚀 Vesmírný', pozadi: '#101a3c', ram: '#8fb3ff', nadpis: '#ffd76a', text: '#e6ecff', jmeno: '#ffffff', pata: '#b8c6ee', rohy: ['🚀', '🪐', '🌙', '⭐'] },
      priroda: { nazev: '🌿 Přírodní', pozadi: '#eef8e6', ram: '#3f8f3a', nadpis: '#24602a', text: '#2a3a20', jmeno: '#1d5a34', pata: '#4a5a3a', rohy: ['🌳', '🦊', '🍄', '🦋'] },
      more: { nazev: '🌊 Mořský', pozadi: '#e6f5fb', ram: '#1f7fb0', nadpis: '#0d4e78', text: '#1a3340', jmeno: '#0b5c8a', pata: '#3a5a6a', rohy: ['🐋', '🐠', '⚓', '🐚'] },
    };
    let motiv = 'zlaty';
    const s = this.souhrn();
    const ziskane = ODZNAKY.filter((o) => this.d.odznaky[o.id]);
    const platno = h('canvas', { class: 'diplom-platno', width: 1600, height: 1130, 'aria-label': 'Diplom cestovatele' });
    const jmeno = h('input', { type: 'text', class: 'denik-poznamka', maxlength: 32, placeholder: 'Jméno (nepovinné)', 'aria-label': 'Jméno na diplomu' });
    const tvar = (n, a, b, c) => (n === 1 ? a : n >= 2 && n <= 4 ? b : c);
    const kresli = () => {
      const m = MOTIVY[motiv];
      const g = platno.getContext('2d');
      const W = platno.width;
      const H = platno.height;
      g.fillStyle = m.pozadi;
      g.fillRect(0, 0, W, H);
      g.strokeStyle = m.ram;
      g.lineWidth = 14;
      g.strokeRect(34, 34, W - 68, H - 68);
      g.lineWidth = 3;
      g.strokeRect(62, 62, W - 124, H - 124);
      // Obrázky v rozích podle motivu.
      g.font = '72px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
      g.textAlign = 'center';
      [[140, 170], [W - 140, 170], [140, H - 200], [W - 140, H - 200]].forEach(([x, y], i) => g.fillText(m.rohy[i], x, y));
      g.fillStyle = m.nadpis;
      g.font = '700 92px system-ui, -apple-system, "Segoe UI", sans-serif';
      g.fillText('DIPLOM CESTOVATELE', W / 2, 220);
      g.font = '400 38px system-ui, -apple-system, "Segoe UI", sans-serif';
      g.fillStyle = m.pata;
      g.fillText('Glóbus – atlas světa česky', W / 2, 285);
      g.font = '700 74px system-ui, -apple-system, "Segoe UI", sans-serif';
      g.fillStyle = m.jmeno;
      g.fillText(jmeno.value.trim() || '🌍 Cestovatel', W / 2, 430);
      g.font = '400 42px system-ui, -apple-system, "Segoe UI", sans-serif';
      g.fillStyle = m.text;
      g.fillText(`má v cestovatelském pasu razítka z ${s.staty} ${tvar(s.staty, 'státu', 'států', 'států')} světa a z ${s.kraje} ${tvar(s.kraje, 'kraje', 'krajů', 'krajů')} Česka.`, W / 2, 530);
      g.fillText(`Odznaků ve sbírce: ${ziskane.length} z ${ODZNAKY.length}`, W / 2, 590);
      g.font = '64px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
      const ikony = ziskane.slice(0, 16).map((o) => o.ikona);
      const krok = 84;
      ikony.forEach((ik, i) => g.fillText(ik, W / 2 - ((ikony.length - 1) * krok) / 2 + i * krok, 730));
      g.font = '400 34px system-ui, -apple-system, "Segoe UI", sans-serif';
      g.fillStyle = m.pata;
      g.textAlign = 'left';
      g.fillText(new Date().toLocaleDateString('cs-CZ'), 140, H - 130);
      g.textAlign = 'right';
      g.fillText('garon92.github.io/svet', W - 140, H - 130);
    };
    const stav = h('p', { class: 'poznamka' });
    jmeno.addEventListener('input', kresli);
    const volbaMotivu = h('div', { class: 'kviz-volby diplom-motivy', role: 'radiogroup', 'aria-label': 'Motiv diplomu' },
      ...Object.entries(MOTIVY).map(([id, m]) => h('button', {
        type: 'button', class: 'kviz-volba', role: 'radio', 'data-motiv': id, 'aria-checked': String(id === motiv),
        onclick: (e) => {
          motiv = id;
          for (const b of volbaMotivu.children) b.setAttribute('aria-checked', String(b === e.currentTarget));
          kresli();
        },
      }, m.nazev)));
    el.replaceChildren(
      h('div', { class: 'dialog-hlava' },
        h('div', {}, h('h2', {}, '🎓 Diplom cestovatele'), h('p', {}, 'Můžeš na něj napsat jméno – nikam se neukládá ani neposílá.')),
        h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))),
      h('div', { class: 'pas-telo diplom' },
        jmeno, volbaMotivu, platno,
        h('div', { class: 'kviz-tlacitka' },
          h('button', {
            type: 'button', class: 'tlacitko-start', onclick: () => platno.toBlob((blob) => {
              if (!blob) return;
              const a = h('a', { href: URL.createObjectURL(blob), download: 'diplom-cestovatele.png' });
              document.body.append(a);
              a.click();
              a.remove();
              setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
              stav.textContent = '💾 Diplom je uložený jako obrázek – jde vytisknout.';
            }, 'image/png'),
          }, '💾 Uložit obrázek'),
          sCtenimDialogu(h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: zpet }, '← Zpět do pasu'), 'Zpět do pasu')),
        stav));
    kresli();
  }

  // Obsah dialogu s pasem.
  // Pas k tisku jako knížka A5 (E088): obálka, razítka po světadílech, odznaky a souhrn.
  htmlTisku() {
    const info = this.api.info();
    const s = this.souhrn();
    const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const vlajka = (x) => (x.iso2 ? `<img src="${new URL(`data/vlajky/${x.iso2}.png`, location.href).href}" alt="">` : '');
    const stranky = Object.entries(KONTINENTY).map(([k, [nazev, ikona]]) => {
      const staty = Object.entries(info).filter(([id, x]) => x.stat && x.kont === k && this.d.staty[id]).sort(([, a], [, b]) => a.name.localeCompare(b.name, 'cs'));
      if (!staty.length) return '';
      return `<section class="strana"><h2>${ikona} ${esc(nazev)} <small>${staty.length} / ${s.kont[k]?.celkem || 0}</small></h2><div class="razitka">${staty.map(([, x]) => `<div class="razitko">${vlajka(x)}<span>${esc(x.name)}</span></div>`).join('')}</div></section>`;
    }).join('');
    const odznaky = ODZNAKY.filter((o) => this.d.odznaky[o.id]);
    return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Můj cestovatelský pas</title><style>
@page{size:A5;margin:10mm}body{font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:#1b2a3a;margin:0}
.obalka{height:180mm;display:grid;place-items:center;align-content:center;text-align:center;border:4px double #8a6a1a;border-radius:6mm;background:#1f3b5c;color:#f2d98a;page-break-after:always;break-after:page}
.obalka h1{font-size:30px;margin:4mm 0}.obalka p{margin:2mm 0;font-size:15px}.strana{break-inside:avoid-page;margin-bottom:6mm}h2{font-size:18px;border-bottom:2px solid #c0392b;padding-bottom:1mm}
h2 small{font-weight:400;color:#777;font-size:13px}.razitka{display:grid;grid-template-columns:repeat(4,1fr);gap:3mm}
.razitko{display:grid;justify-items:center;gap:1mm;padding:2mm;border:2px dashed #c0392b;border-radius:50%;aspect-ratio:1;align-content:center;text-align:center;transform:rotate(-6deg)}
.razitko:nth-child(even){transform:rotate(5deg)}.razitko img{width:60%;border:1px solid #ccc}.razitko span{font-size:9px;font-weight:700;color:#c0392b;text-transform:uppercase}
.odznaky{columns:2;font-size:12px}.souhrn{font-size:13px}</style></head><body>
<div class="obalka"><div style="font-size:64px">🛂</div><h1>Cestovatelský pas</h1><p>Glóbus – atlas světa česky</p>
<p>${sTvarem(s.staty, 'stát', 'státy', 'států')} · ${sTvarem(s.vypravy, 'výprava', 'výpravy', 'výprav')} · ${sTvarem(odznaky.length, 'odznak', 'odznaky', 'odznaků')}</p><p style="margin-top:12mm">Majitel/ka pasu: ____________________</p></div>
${stranky || '<p>Zatím žádná razítka – otevři kartu nějakého státu na glóbu.</p>'}
${odznaky.length ? `<section class="strana"><h2>🏅 Odznaky</h2><ul class="odznaky">${odznaky.map((o) => `<li>${esc(o.ikona || '🏅')} ${esc(o.nazev)}</li>`).join('')}</ul></section>` : ''}
<p class="souhrn">Vytištěno ${new Date().toLocaleDateString('cs-CZ')} · ${s.staty} z ${s.celkem} států světa</p></body></html>`;
  }

  // Možnosti se pamatují – překreslení (návrat z diplomu, nový pas) je použije znovu, i s řádkem odměny.
  vykresli(el, moznosti) {
    this.moznosti = moznosti;
    const { onStat, onZavri, denik = null, onPrenos = null, onRodice = null, onNaGlobu = null, onObrazek = null, odmena = null } = moznosti;
    const info = this.api.info();
    const s = this.souhrn();
    const pocetOdznaku = ODZNAKY.filter((o) => this.d.odznaky[o.id]).length;
    let zaloha = null;
    try { zaloha = JSON.parse(localStorage.getItem(ZALOHA) || 'null'); } catch { /* soukromé okno */ }
    const radky = Object.entries(KONTINENTY).map(([k, [nazev, ikona]]) => {
      const c = s.kont[k] || { celkem: 0, objeveno: 0 };
      const razitka = Object.entries(info).filter(([, x]) => x.stat && x.kont === k)
        .sort(([, a], [, b]) => a.name.localeCompare(b.name, 'cs'));
      return h('section', { class: 'pas-kontinent' },
        h('h3', {}, `${ikona} ${nazev}`, h('span', { class: 'pas-pocet' }, `${c.objeveno} / ${c.celkem}`)),
        h('div', { class: 'pas-prubeh' }, h('span', { style: `width:${c.celkem ? (c.objeveno / c.celkem) * 100 : 0}%` })),
        h('div', { class: 'pas-razitka' }, ...razitka.map(([id, x]) => (this.d.staty[id]
          ? h('button', { type: 'button', class: 'pas-razitko', title: x.name, onclick: () => onStat(id) },
            x.iso2 ? h('img', { src: `data/vlajky/${x.iso2}.png`, alt: x.name, loading: 'lazy' }) : h('span', {}, x.name.slice(0, 2)))
          : h('span', { class: 'pas-razitko prazdne', title: 'Ještě neobjeveno' }, '?')))));
    });
    // Knížka (B055): stránka = světadíl, listuje se tažením prstem do stran (scroll-snap) nebo šipkami ◀ ▶.
    const nazvyStran = Object.values(KONTINENTY).map(([nazev, ikona]) => `${ikona} ${nazev}`);
    const knizka = h('div', { class: 'pas-knizka', tabindex: '0', role: 'region', 'aria-label': 'Razítka po světadílech – listuj do stran' }, ...radky);
    const strana = h('span', { class: 'pas-strana', 'aria-live': 'polite' });
    const tecky = nazvyStran.map((n, i) => h('button', { type: 'button', class: 'pas-tecka', 'aria-label': `Strana ${i + 1}: ${n}`, onclick: () => listujNa(i) }));
    const listujNa = (i) => knizka.scrollTo({ left: Math.max(0, Math.min(radky.length - 1, i)) * knizka.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    const cislo = () => Math.round(knizka.scrollLeft / Math.max(1, knizka.clientWidth));
    const ukazStranu = () => {
      const i = Math.max(0, Math.min(radky.length - 1, cislo()));
      strana.textContent = `${nazvyStran[i]} · strana ${i + 1} z ${radky.length}`;
      tecky.forEach((t, j) => t.classList.toggle('aktivni', j === i));
    };
    let snimek = 0;
    knizka.addEventListener('scroll', () => { cancelAnimationFrame(snimek); snimek = requestAnimationFrame(ukazStranu); }, { passive: true });
    // Klávesnice (K239): šipky i Page Up / Page Down listují, Home a End skočí na první a poslední stranu – i když je
    // fokus na tlačítkách ◀ ▶ nebo na tečkách stran.
    const klavesy = (e) => {
      const krok = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key];
      if (krok) listujNa(cislo() + krok);
      else if (e.key === 'Home' || e.key === 'End') listujNa(e.key === 'Home' ? 0 : radky.length - 1);
      else return;
      e.preventDefault();
    };
    // První otevření (K238): nad knížkou nápověda a knížka se dvakrát pohne do strany – až když je vidět na obrazovce.
    let ukazka = false;
    try { ukazka = !localStorage.getItem('globus-pas-listovani'); } catch { /* soukromé okno */ }
    const napoveda = ukazka ? h('p', { class: 'pas-napoveda' }, h('span', { class: 'pas-napoveda-ruka', 'aria-hidden': 'true' }, '👆'),
      ' Listuj do stran jako v knížce – táhni prstem, nebo klepni na ◀ ▶.') : null;
    const listovani = h('div', { class: 'pas-listovani' },
      h('button', { type: 'button', class: 'tlacitko-sekundarni pas-listuj', 'aria-label': 'Předchozí strana pasu', onclick: () => listujNa(cislo() - 1) }, '◀'),
      strana,
      h('button', { type: 'button', class: 'tlacitko-sekundarni pas-listuj', 'aria-label': 'Další strana pasu', onclick: () => listujNa(cislo() + 1) }, '▶'));
    ukazStranu();
    const kniha = h('section', { class: 'pas-kniha', onkeydown: klavesy }, listovani, napoveda, knizka, h('div', { class: 'pas-tecky' }, ...tecky));
    if (ukazka && typeof IntersectionObserver === 'function') {
      const pozorovatel = new IntersectionObserver((zaznamy) => {
        if (!zaznamy.some((z) => z.isIntersecting)) return;
        pozorovatel.disconnect();
        try { localStorage.setItem('globus-pas-listovani', '1'); } catch { /* soukromé okno */ }
        kniha.classList.add('pas-ukazka');
        setTimeout(() => { kniha.classList.remove('pas-ukazka'); napoveda?.remove(); }, 8000);
      }, { threshold: 0.25 });
      pozorovatel.observe(knizka);
    }
    el.replaceChildren(
      h('div', { class: 'dialog-hlava' },
        h('div', {},
          h('h2', {}, '🛂 Můj cestovatelský pas'),
          h('p', {}, `Objeveno ${s.staty} ze ${s.celkem} států · ${s.kraje} ze 14 krajů Česka · ${pocetOdznaku} z ${ODZNAKY.length} odznaků`,
            s.serie ? ` · nejdelší série otázek dne: ${s.serie} 🔥. ` : '. ',
            'Stát objevíš, když otevřeš jeho kartu nebo ho správně najdeš v kvízu.')),
        h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít', onclick: onZavri }, '×'))),
      h('div', { class: 'pas-telo' },
        h('div', { class: 'kviz-tlacitka pas-akce' },
          onNaGlobu ? sCtenimDialogu(h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: onNaGlobu }, '🗺️ Moje státy na glóbu')) : null,
          onObrazek ? sCtenimDialogu(h('button', { type: 'button', class: 'tlacitko-sekundarni pas-obrazek', onclick: onObrazek }, '📸 Obrázek mých států')) : null,
          sCtenimDialogu(h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.diplom(el, () => this.vykresli(el, moznosti)) }, '🎓 Diplom'))),
        odmena?.() || null,
        h('section', { class: 'pas-odznaky' },
          h('h3', {}, 'Odznaky'),
          h('div', { class: 'pas-odznaky-mrizka' }, ...this.serazeneOdznaky(s).map((o) => {
            const ziskany = this.d.odznaky[o.id];
            const skryty = o.tajny && !ziskany;
            const [kolik, zKolika] = !ziskany && o.postup ? o.postup(s) : [0, 0];
            return h('div', { class: `pas-odznak${ziskany ? ' ziskany' : ''}${skryty ? ' tajny' : ''}`, title: skryty ? 'Tajný odznak' : o.popis },
              h('span', { class: 'pas-odznak-ikona', 'aria-hidden': 'true' }, skryty ? '❓' : ziskany ? o.ikona : '🔒'),
              h('strong', {}, skryty ? 'Tajný odznak' : o.nazev), h('small', {}, ziskany ? `Získáno ${new Date(ziskany).toLocaleDateString('cs-CZ')}` : skryty ? 'Objevíš ho náhodou…' : o.popis),
              // Postup k odznaku („3 / 10“) – jen když už je aspoň kousek hotový a cíl je větší než 1.
              zKolika > 1 && kolik > 0 ? h('span', { class: 'pas-odznak-postup', 'aria-label': `Hotovo ${Math.min(kolik, zKolika)} z ${zKolika}` },
                h('span', { class: 'pas-prubeh' }, h('span', { style: `width:${Math.min(100, (kolik / zKolika) * 100)}%` })),
                h('small', {}, `${Math.min(kolik, zKolika)} / ${zKolika}`)) : null);
          }))),
        blokNalepek(h),
        denik,
        h('section', { class: 'pas-kontinent pas-vesmir' },
          h('h3', {}, '🚀 Razítka z vesmíru a z minulosti'),
          h('div', { class: 'pas-razitka' },
            ...VESMIR.map(([id, ikona, nazev]) => (this.d.objev?.planeta?.[id]
              ? h('span', { class: 'pas-razitko pas-razitko-text', title: nazev }, ikona) : h('span', { class: 'pas-razitko prazdne', title: `${nazev} – ještě nenavštíveno` }, '?'))),
            ...MINULOST.map((rok) => (this.d.objev?.era?.[rok]
              ? h('span', { class: 'pas-razitko pas-razitko-text pas-razitko-rok', title: `Mapa roku ${rok}` }, String(rok)) : h('span', { class: 'pas-razitko prazdne', title: `Rok ${rok} – ještě neprošlý` }, '?'))))),
        kniha,
        h('p', { class: 'pas-prenos' },
          onPrenos ? h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: onPrenos }, '📲 Přenést pas a deník na jiné zařízení') : null,
          h('button', { type: 'button', class: 'tlacitko-sekundarni pas-tisk', onclick: () => import('./tisk-kraje.js?v=a71cfc10').then((m) => m.tiskniHtml(this.htmlTisku())) }, '🖨️ Vytisknout pas'),
          onRodice ? h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: onRodice }, '👪 Pro rodiče') : null),
        h('p', { class: 'pas-pata' },
          h('button', {
            type: 'button', class: 'odkaz-tlacitko', onclick: () => {
              if (window.confirm('Opravdu smazat celý pas? Razítka i odznaky zmizí. (Smazaný pas půjde ještě vrátit.)')) {
                // Záloha – kdyby to bylo omylem (třeba sourozenec), jde pas vrátit tlačítkem níže.
                try { localStorage.setItem(ZALOHA, JSON.stringify({ kdy: new Date().toISOString(), pas: this.d })); } catch { /* soukromé okno */ }
                this.d = PRAZDNY();
                this.uloz();
                this.vykresli(el, moznosti);
              }
            },
          }, 'Začít nový pas (smazat razítka)'),
          zaloha ? h('button', {
            type: 'button', class: 'odkaz-tlacitko', onclick: () => {
              this.d = { ...PRAZDNY(), ...zaloha.pas };
              this.uloz();
              try { localStorage.removeItem(ZALOHA); } catch { /* soukromé okno */ }
              this.vykresli(el, moznosti);
            },
          }, `↶ Vrátit smazaný pas (${sTvarem(Object.keys(zaloha.pas?.staty || {}).length, 'razítko', 'razítka', 'razítek')})`) : null)));
  }
}
