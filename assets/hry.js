// Hry: pexeso (vlajky, hlavní města, anglické názvy, zvířata, rostliny, SPZ, řeky… – i ve dvou), kvarteto států, planet,
// dinosaurů a zvířat proti počítači
// a skládačka (obrys státu nebo kraje se přetáhne na jeho místo na glóbu). Rekordy si pamatuje jen tento prohlížeč.
import { h } from './dom.js?v=ba0d4852';
import { ctiNahlas, ctiSam, mluv, mluvJazykem, tlacitkoHlas, umiJazyk } from './hlas.js?v=ba0d4852';
import { vzdalenost } from './mereni.js?v=ba0d4852';
import { anglicky, jinakAnglicky } from './anglicky.js?v=ba0d4852';
import { oslava, zvuk } from './efekty.js?v=ba0d4852';

const KLIC = 'globus-hry';
const KLIC_ROZEHRANE = 'globus-pexeso';
const rozehrane = () => { try { const r = JSON.parse(localStorage.getItem(KLIC_ROZEHRANE) || 'null'); return r && Date.now() - r.t < 14 * 86400000 ? r : null; } catch { return null; } };
const smazRozehrane = () => { try { localStorage.removeItem(KLIC_ROZEHRANE); } catch { /* nic */ } };
const cislo = new Intl.NumberFormat('cs-CZ');
const naKm2 = (v) => (v < 10 ? Math.round(v * 10) / 10 : Math.round(v)); // malé státy s desetinou (Vatikán 0,4 km²)
const cislo1 = new Intl.NumberFormat('cs-CZ', { maximumFractionDigits: 1 });
const OBLASTI = {
  evropa: { nazev: 'Evropa', kont: ['evropa'] },
  asie: { nazev: 'Asie', kont: ['asie'] },
  afrika: { nazev: 'Afrika', kont: ['afrika'] },
  amerika: { nazev: 'Amerika', kont: ['severni_amerika', 'jizni_amerika'] },
  svet: { nazev: 'Celý svět', kont: null },
};
// Skládačky: oblast na glóbu, nejmenší stát (malé dílky nejdou na tabletu chytit) a kolik dílků.
export const SKLADACKY = {
  evropa: { nazev: 'Státy Evropy', kont: ['evropa'], bbox: [-11, 35, 42, 70], min: 20_000, bez: ['RUS'], kusu: 10 },
  afrika: { nazev: 'Státy Afriky', kont: ['afrika'], bbox: [-18, -35, 52, 37], min: 60_000, kusu: 10 },
  asie: { nazev: 'Asie', kont: ['asie'], bbox: [26, -10, 146, 55], min: 90_000, bez: ['RUS'], kusu: 10 },
  severni_amerika: { nazev: 'Severní Amerika', kont: ['severni_amerika'], bbox: [-168, 7, -52, 72], min: 20_000, kusu: 8 },
  jizni_amerika: { nazev: 'Jižní Amerika', kont: ['jizni_amerika'], bbox: [-82, -55, -34, 13], min: 50_000, kusu: 10 },
  kraje: { nazev: 'Kraje Česka', bbox: [12.1, 48.55, 18.86, 51.06], kusu: 14, cesko: true },
  // Česko a sousedé kolem – menší výřez, větší dílky.
  stredni: { nazev: 'Střední Evropa', bbox: [5.5, 45.2, 24.6, 55.1], vyber: ['CZE', 'DEU', 'POL', 'SVK', 'AUT', 'HUN', 'CHE', 'SVN'], kusu: 8 },
  // Deset největších států (bez Ruska – přes datovou hranici 180° se na glóbu nedá táhnout).
  nejvetsi: { nazev: 'Největší státy světa', bbox: [-150, -45, 150, 70], nejvetsi: 10, bez: ['RUS'], kusu: 10 },
};
const zamichej = (pole) => {
  const a = [...pole];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const nacti = () => {
  try { return JSON.parse(localStorage.getItem(KLIC) || '{}'); } catch { return {}; }
};
const cas = (ms) => {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
const popisLidi = (n) => (n >= 1e9 ? `${cislo1.format(n / 1e9)} mld.` : n >= 1e6 ? `${cislo1.format(n / 1e6)} mil.` : cislo.format(Math.round(n)));
const tvar = (n, jeden, dva, pet) => `${n} ${n === 1 ? jeden : n >= 2 && n <= 4 ? dva : pet}`;
const tahu = (n) => tvar(n, 'tah', 'tahy', 'tahů');
const karet = (n) => tvar(n, 'karta', 'karty', 'karet');

// Vlastnosti v kvartetu – vyhrává vyšší hodnota.
const VLASTNOSTI = [
  { id: 'rozloha', nazev: 'Rozloha', ikona: '📐', hodnota: (s) => s.rozloha, text: (v) => `${cislo.format(naKm2(v))} km²`, vic: 'větší rozlohu',
    popis: 'Jak velké je území státu. Česko má asi 79 tisíc km².' },
  { id: 'obyvatel', nazev: 'Obyvatelé', ikona: '👥', hodnota: (s) => s.obyvatel, text: popisLidi, vic: 'víc obyvatel',
    popis: 'Kolik lidí ve státě žije. V Česku je to skoro 11 milionů.' },
  { id: 'hustota', nazev: 'Hustota zalidnění', ikona: '🏘️', hodnota: (s) => s.obyvatel / s.rozloha, text: (v) => `${cislo.format(Math.round(v))} na km²`, vic: 'hustší zalidnění',
    popis: 'Kolik lidí v průměru žije na jednom čtverečním kilometru (čtverec 1 × 1 km). V Česku asi 140.' },
  { id: 'hora', nazev: 'Nejvyšší hora', ikona: '⛰️', hodnota: (s) => s.vrchol.vyska, text: (v) => `${cislo.format(v)} m`, vic: 'vyšší horu',
    popis: 'Výška nejvyššího vrcholu nad mořem. U nás je to Sněžka – 1 603 m.' },
  { id: 'sousede', nazev: 'Sousedé', ikona: '🤝', hodnota: (s) => s.sousede.length, text: (v) => `${v}`, vic: 'víc sousedů',
    popis: 'S kolika státy má společnou hranici na souši. Česko má 4 sousedy.' },
];

// Pexeso: planeta + čím je zvláštní, dinosaurus + poznávací znamení.
const PEXESO_PLANETY = [['☀️ Slunce', 'naše hvězda'], ['🪨 Merkur', 'nejblíž Slunci'], ['🌕 Venuše', 'nejteplejší planeta'], ['🌍 Země', 'jediná s životem'],
  ['🌙 Měsíc', 'byli tu lidé'], ['🔴 Mars', 'rudá planeta'], ['🟠 Jupiter', 'největší planeta'], ['🪐 Saturn', 'velké prstence'], ['🔵 Uran', 'točí se vleže na boku'],
  ['🔷 Neptun', 'nejsilnější vítr'], ['⚪ Pluto', 'trpasličí planeta'], ['☄️ Halleyova kometa', 'vrátí se v roce 2061']];
const PEXESO_DINO = [['🦖 Tyranosaurus', 'zuby jako banány'], ['🦕 Triceratops', 'tři rohy a límec'], ['🛡️ Ankylosaurus', 'pancíř a kyj na ocase'],
  ['🪖 Pachycefalosaurus', 'kostěná kopule na hlavě'], ['🦃 Velociraptor', 'velký jako krocan, s peřím'], ['🎺 Parasaurolophus', 'dutý hřeben jako trouba'],
  ['⛵ Spinosaurus', 'plachta na zádech, lovil ryby'], ['🐘 Argentinosaurus', 'těžký jako deset slonů'], ['🦕 Stegosaurus', 'desky na zádech'],
  ['🦒 Brachiosaurus', 'přední nohy delší než zadní'], ['🐍 Diplodokus', 'nejdelší ocas'], ['🐦 Archeopteryx', 'peří i zuby – napůl pták'],
  ['🦋 Microraptor', 'čtyři křídla'], ['🥚 Maiasaura', '„dobrá matka“ s hnízdy'], ['🎀 Dilophosaurus', 'dva hřebínky na hlavě'], ['🐂 Karnotaurus', 'rohy nad očima']];
// Kvarteto planet a dinosaurů.
const PLANETY_KARTY = [
  ['merkur', '🪨 Merkur', 4879, 58, 0, 167, 88], ['venuse', '🌕 Venuše', 12104, 108, 0, 464, 225], ['zeme', '🌍 Země', 12742, 150, 1, 15, 365],
  ['mars', '🔴 Mars', 6779, 228, 2, -65, 687], ['jupiter', '🟠 Jupiter', 139820, 778, 95, -110, 4333], ['saturn', '🪐 Saturn', 116460, 1434, 146, -140, 10759],
  ['uran', '🔵 Uran', 50724, 2871, 28, -195, 30687], ['neptun', '🔷 Neptun', 49244, 4495, 16, -200, 60190], ['pluto', '⚪ Pluto', 2377, 5906, 5, -225, 90560],
  ['ceres', '🪨 Ceres', 940, 414, 0, -105, 1680],
].map(([id, name, prumer, vzdalenost, mesice, teplota, rok]) => ({ id, s: { name, prumer, vzdalenost, mesice, teplota, rok } }));
const VLASTNOSTI_PLANET = [
  { id: 'prumer', nazev: 'Průměr', ikona: '📏', hodnota: (s) => s.prumer, text: (v) => `${cislo.format(v)} km`, vic: 'větší průměr', popis: 'Jak je těleso velké – Země má průměr skoro 13 tisíc km.' },
  { id: 'vzdalenost', nazev: 'Od Slunce', ikona: '☀️', hodnota: (s) => s.vzdalenost, text: (v) => `${cislo.format(v)} mil. km`, vic: 'je dál od Slunce', popis: 'Jak daleko je od Slunce. Země je 150 milionů km.' },
  { id: 'mesice', nazev: 'Měsíce', ikona: '🌙', hodnota: (s) => s.mesice, text: (v) => `${v}`, vic: 'víc měsíců', popis: 'Kolik měsíců kolem něj obíhá.' },
  { id: 'teplota', nazev: 'Teplota', ikona: '🌡️', hodnota: (s) => s.teplota, text: (v) => `${v > 0 ? '+' : ''}${v} °C`, vic: 'vyšší teplotu', popis: 'Průměrná teplota na povrchu (u obřích planet v mracích).' },
  { id: 'rok', nazev: 'Délka roku', ikona: '📅', hodnota: (s) => s.rok, text: (v) => `${cislo.format(v)} dní`, vic: 'delší rok', popis: 'Za kolik dní oběhne kolem Slunce. Země za 365 dní.' },
];
const DINO_HMOTNOST = { Tyranosaurus: 8, Triceratops: 9, Ankylosaurus: 6, Pachycefalosaurus: 0.45, Velociraptor: 0.015, Protoceratops: 0.08, Oviraptor: 0.03,
  Parasaurolophus: 2.5, Maiasaura: 3, Karnotaurus: 1.5, Spinosaurus: 7, Argentinosaurus: 70, Giganotosaurus: 7, Iguanodon: 3.5, Microraptor: 0.001,
  Stegosaurus: 5, Brachiosaurus: 40, Diplodokus: 15, Allosaurus: 2, Archeopteryx: 0.001, Mamenchisaurus: 15, Dilophosaurus: 0.4, Plateosaurus: 0.7,
  Coelophysis: 0.02, Herrerasaurus: 0.35 };
const VLASTNOSTI_DINO = [
  { id: 'delka', nazev: 'Délka', ikona: '📏', hodnota: (s) => s.delka, text: (v) => `${String(v).replace('.', ',')} m`, vic: 'delší tělo', popis: 'Jak byl dlouhý od hlavy po konec ocasu. Autobus má asi 12 m.' },
  { id: 'hmotnost', nazev: 'Hmotnost', ikona: '⚖️', hodnota: (s) => s.hmotnost, text: (v) => (v >= 1 ? `${String(v).replace('.', ',')} t` : `${cislo.format(Math.round(v * 1000))} kg`), vic: 'větší hmotnost', popis: 'Kolik vážil (vědci to odhadují podle kostí). Slon váží asi 6 tun.' },
  { id: 'stari', nazev: 'Stáří', ikona: '⏳', hodnota: (s) => s.ma, text: (v) => `před ${v} mil. let`, vic: 'žil dřív', popis: 'Před kolika miliony let žil – vyhrává ten starší.' },
];

// Pexeso z vrstev mapy (dávka 537): zvíře + kde žije, rostlina, sport, gejzír a maják + stát, okres + stará SPZ,
// hlavní město + řeka. Každá kartička je ve hře jen jednou – dvě stejné „USA“ nebo „savana“ by dvojici rozbily.
const DRUHY_VRSTEV = {
  zvirata: '🦁 Zvíře + kde žije', rostliny: '🌱 Rostlina + kde roste', spz: '🚗 Okres + stará SPZ', sporty: '🏅 Sport + kde vznikl',
  reky: '🏞️ Hlavní město + řeka', gejziry: '⛲ Gejzír + stát', majaky: '⚓ Maják + stát',
};
const DOMOV_ZVIRAT = {
  savana: '🌾 savana', step: '🌱 step a prérie', poust: '🏜️ poušť', prales: '🌴 deštný prales', les: '🌲 les', hory: '⛰️ hory',
  polar: '🧊 led a sníh', more: '🌊 moře', reky: '🏞️ řeka a jezero',
};
const STITEK_VRSTVY = { rostliny: 'tady roste', sporty: 'tady vznikl', gejziry: 'stát', majaky: 'stát' };
const prvniVeta = (t) => String(t || '').split(/(?<=[.!?])\s/)[0];
// Kvarteto zvířat (dávka 537) – jen zvířata, u kterých známe velikost, hmotnost, rychlost i délku života.
const desetinne = (v) => String(v).replace('.', ',');
const VLASTNOSTI_ZVIRAT = [
  { id: 'velikost', nazev: 'Velikost', ikona: '📏', hodnota: (s) => s.velikost, text: (v) => `${desetinne(v)} m`, vic: 'větší tělo',
    popis: 'Výška, délka nebo rozpětí křídel – podle toho, jak se zvíře měří. Ty měříš asi 1,2 m.' },
  { id: 'hmotnost', nazev: 'Hmotnost', ikona: '⚖️', hodnota: (s) => s.hmotnost,
    text: (v) => (v >= 1000 ? `${cislo1.format(v / 1000)} t` : v < 1 ? `${Math.round(v * 1000)} g` : `${cislo1.format(v)} kg`), vic: 'větší hmotnost',
    popis: 'Kolik váží dospělé zvíře. Ty vážíš asi 25 kg.' },
  { id: 'rychlost', nazev: 'Rychlost', ikona: '💨', hodnota: (s) => s.rychlost, text: (v) => `${desetinne(v)} km/h`, vic: 'vyšší rychlost',
    popis: 'Jak rychle zvíře nejvíc běží, plave nebo letí. Auto ve městě jede 50 km/h.' },
  { id: 'zivot', nazev: 'Délka života', ikona: '⏳', hodnota: (s) => s.zivot,
    text: (v) => `${desetinne(v)} ${!Number.isInteger(v) ? 'roku' : v === 1 ? 'rok' : v < 5 ? 'roky' : 'let'}`, vic: 'delší život',
    popis: 'Kolik let se zvíře v přírodě obvykle dožívá.' },
];

export class Hry {
  /** @param {object} api – info(), onSkladacka(oblast), onVyhra(hra) */
  constructor(api) {
    this.api = api;
    this.dialog = document.getElementById('hry');
    this.el = document.getElementById('hry-obsah');
    this.d = nacti();
    const ulozene = this.d.nastaveni || {};
    this.n = {
      pexeso: { druh: 'vlajky', oblast: 'evropa', pary: 8, hraci: 1, ...ulozene.pexeso },
      kvarteto: { oblast: 'evropa', karet: 20, souper: 'hodny', ...ulozene.kvarteto },
      skladacka: { oblast: 'evropa', ...ulozene.skladacka },
    };
    this.dialog.addEventListener('close', () => this.uklid());
  }

  uloz() {
    this.d.nastaveni = this.n;
    try { localStorage.setItem(KLIC, JSON.stringify(this.d)); } catch { /* soukromé okno */ }
  }

  uklid() {
    clearTimeout(this.casovac);
    clearInterval(this.stopky);
  }

  // Souboj o mapu: odehrané hry, výhry nad počítačem a úspěšnost odpovědí (ukáže se v menu her a v nastavení hry).
  zapisSouboj(v) {
    this.d.soubojHry = (this.d.soubojHry || 0) + 1;
    if (v.clovekVyhral && v.protiPocitaci) this.d.souboj = (this.d.souboj || 0) + 1;
    this.d.soubojOk = (this.d.soubojOk || 0) + (v.ok || 0);
    this.d.soubojCelkem = (this.d.soubojCelkem || 0) + (v.celkem || 0);
    this.uloz();
  }

  statistikaSouboje() {
    return { hry: this.d.soubojHry || 0, vyhry: this.d.souboj || 0, ok: this.d.soubojOk || 0, celkem: this.d.soubojCelkem || 0 };
  }

  otevri(hra) {
    if (!this.dialog.open) this.dialog.showModal();
    if (hra === 'pexeso') return this.nastaveniPexesa();
    if (hra === 'kvarteto') return this.nastaveniKvarteta();
    if (hra === 'skladacka') return this.nastaveniSkladacky();
    return this.menu();
  }

  hlava(nadpis, popis, zpet = true) {
    return h('div', { class: 'dialog-hlava' },
      h('div', {}, h('h2', {}, nadpis), popis ? h('p', {}, popis) : null),
      h('div', { class: 'hry-hlava-tlacitka' },
        zpet ? h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.menu() }, '← Hry') : null,
        h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít hry' }, '×'))));
  }

  volba(nazev, moznosti, hodnota, zmena) {
    return h('div', { class: 'hry-volba' }, h('h3', {}, nazev),
      h('div', { class: 'kviz-volby', role: 'radiogroup', 'aria-label': nazev }, ...Object.entries(moznosti).map(([k, v]) => h('button', {
        type: 'button', class: 'kviz-volba', role: 'radio', 'aria-checked': String(String(k) === String(hodnota)), onclick: () => zmena(k),
      }, v))));
  }

  // Přehled dalších her (E078): [ikona, název, popis, akce, od kolika let, asi minut]. Filtr podle věku.
  static DALSI = [
    ['🖍️', 'Omalovánka vlajek', 'Vybarvi vlajku podle paměti.', 'omalovanka', 4, 5],
    ['🎈', 'Balónky s vlajkami', 'Klepni na balónek se správnou vlajkou, než uletí!', 'balonky', 5, 3],
    ['🔎', 'Hledačka', 'Najdi na glóbu horu, poušť nebo sopku podle „teplo, zima“.', 'hledacka', 5, 5],
    ['🦖', 'Dinosauří expedice', 'Najdi, kde našli slavné dinosaury – teplo, nebo zima?', 'dinoExpedice', 6, 5],
    ['🎯', 'Bingo vlajek', 'Glóbus vyvolává státy, ty hledáš vlajky na kartě.', 'bingo', 5, 10],
    ['🆚', 'Souboj dvou hráčů', 'Dva hráči na jednom tabletu – kdo dřív klepne správně.', 'duel', 6, 5],
    ['🚀', 'Přistaň s raketou', 'Přistaň jemně na Měsíci, Marsu nebo Zemi.', 'raketa', 6, 5],
    ['💰', 'Tajný poklad týdne', 'Hledej poklad schovaný na glóbu – teplo, nebo zima?', 'poklad', 6, 10],
    ['🏆', 'Rodinný turnaj', 'Žebříček týdne z rodinného kvízu.', 'turnaj', 6, 10],
    ['🎲', 'Překvap mě kvízem', 'Náhodný rychlý kvíz – nejdřív ty, které jsi ještě nehrál/a.', 'nahodnyKviz', 6, 5],
    ['📅', 'Kvíz týdne', 'Každé pondělí nová sada otázek – stejná pro celou rodinu.', 'kvizTydne', 6, 5],
    ['🎈', 'Hádej stát (balónky)', 'Hádej písmena – za chybu praskne balónek.', 'sibenice', 7, 5],
    ['🕵️', 'Kdo jsem?', 'Hádej stát podle nápověd – čím dřív, tím víc bodů.', 'kdoJsem', 7, 5],
    ['📅', 'Seřaď události', 'Seřaď čtyři události od nejstarší po nejnovější.', 'seradUdalosti', 8, 5],
    ['⬆️', 'Výš nebo níž?', 'Který stát je větší, lidnatější, má vyšší horu?', 'vysNiz', 7, 5],
    ['🔤', 'Osmisměrka', 'Najdi státy Evropy v mřížce písmen.', 'osmismerka', 7, 10],
    ['🌉', 'Stavitel mostů', 'Logická hra: spoj ostrovy mosty podle čísel.', 'stavitelMostu', 6, 10],
    ['✏️', 'Město, jméno, zvíře', 'Stát, hlavní město a zvíře na jedno písmeno.', 'mjz', 7, 5],
    ['✍️', 'Diktát', 'Hlas přečte stát nebo město, ty to napíšeš.', 'diktat', 7, 5],
    ['📲', 'Souboj na dvou iPadech', 'Každý na svém tabletu – kdo odpoví rychleji, zabere stát.', 'dvaIpady', 7, 15],
    ['🔍', 'Kdo sem nepatří?', 'Tři státy mají něco společného – jeden ne.', 'kdoNepatri', 8, 5],
    ['⚽', 'Slovní fotbal', 'Stát nebo město na poslední písmeno – proti počítači.', 'slovniFotbal', 8, 10],
    ['📏', 'Seřaď podle velikosti', 'Od největšího státu po nejmenší.', 'seradStaty', 8, 5],
    ['🚶', 'Cesta po sousedech', 'Dojdi z jednoho státu do druhého přes sousedy.', 'cestaSousedy', 8, 10],
    ['🧭', 'Co je dál na sever?', 'Které hlavní město je dál na sever, jih, východ nebo západ.', 'naSever', 9, 5],
    ['👥', 'Kolik lidí tam žije?', 'Odhadni posuvníkem, kolik lidí žije ve státě.', 'odhadniObyvatele', 9, 5],
    ['📐', 'Odhadni vzdálenost', 'Jak daleko je to z Prahy do…? Nebo mezi dvěma městy Česka.', 'odhadniVzdalenost', 9, 5],
    ['🧭', 'Kterým směrem?', 'Sever, jih, východ, nebo západ? Z jednoho města Česka do druhého.', 'kterymSmerem', 6, 5],
    ['🧳', 'Hra na cestovatele', 'Z Prahy do Tokia vlakem, lodí a letadlem – a vejdi se do rozpočtu.', 'cestovatel', 9, 15],
  ];

  // Věk pro filtr: z nastavení věku (5–7 → 6 let, 8–10 → 9 let, 11+ → všechny).
  vekFiltru() {
    if (this.filtrVeku != null) return this.filtrVeku;
    const v = this.api.vek?.();
    return v === '5-7' ? 6 : v === '8-10' ? 9 : 99;
  }

  dalsiHry() {
    const vek = this.vekFiltru();
    const seznam = Hry.DALSI.filter((x) => x[4] <= vek);
    const filtr = h('div', { class: 'kviz-volby hry-vek', role: 'radiogroup', 'aria-label': 'Hry pro věk' },
      ...[[5, 'Pro 5 let'], [7, 'Pro 7 let'], [9, 'Pro 9 let'], [99, 'Všechny']].map(([k, popis]) => h('button', {
        type: 'button', class: 'kviz-volba', role: 'radio', 'aria-checked': String(k === vek),
        onclick: () => { this.filtrVeku = k; this.menu(); this.el.querySelector('.hry-dalsi')?.scrollIntoView({ block: 'start' }); },
      }, popis)));
    return h('section', { class: 'hry-dalsi' }, h('h3', {}, `Další hry (${seznam.length})`), filtr,
      h('div', { class: 'vypravy-seznam' }, ...seznam.map(([ikona, nazev, popis, klic, od, min]) => h('button', {
        type: 'button', class: 'vyprava-karta', 'data-hra': klic,
        onclick: () => { if (this.dialog.open) this.dialog.close(); this.api.akce?.(klic); },
      }, h('span', { class: 'vyprava-ikona', 'aria-hidden': 'true' }, ikona),
      h('span', { class: 'vyprava-text' }, h('strong', {}, nazev), h('small', {}, popis), h('small', { class: 'hry-vek-delka' }, `od ${od} let · asi ${min} min`))))));
  }

  menu() {
    this.uklid();
    const kv = this.d.kvarteto;
    const karta = (ikona, nazev, popis, rekord, onclick, vekDelka = null) => h('button', { type: 'button', class: 'vyprava-karta', onclick },
      h('span', { class: 'vyprava-ikona', 'aria-hidden': 'true' }, ikona),
      h('span', { class: 'vyprava-text' }, h('strong', {}, nazev), h('small', {}, popis), vekDelka ? h('small', { class: 'hry-vek-delka' }, vekDelka) : null,
        rekord ? h('small', { class: 'hry-rekord' }, rekord) : null));
    this.el.replaceChildren(
      this.hlava('🎲 Hry', 'Zahraj si se státy a mapou – sám, ve dvou, nebo proti počítači.', false),
      h('div', { class: 'hry-telo' }, h('div', { class: 'vypravy-seznam' },
        karta('🃏', 'Pexeso', 'Najdi dvojice: vlajka a stát, stát a hlavní město, nebo český a anglický název. Jde hrát i ve dvou.',
          this.d.pexesoHotovo ? `🏆 Dohráno ${this.d.pexesoHotovo}×` : null, () => this.nastaveniPexesa(), 'od 4 let · asi 5 min'),
        karta('🎴', 'Kvarteto států', 'Karetní hra proti počítači: vyber, v čem je tvůj stát silný – rozloha, obyvatelé, hory… – a přebij soupeře.',
          kv ? `🏆 Výhry ${kv.vyhry || 0} · prohry ${kv.prohry || 0}` : null, () => this.nastaveniKvarteta(), 'od 7 let · asi 10 min'),
        karta('⚔️', 'Souboj o mapu', 'Dobývej kraje Česka, státy Evropy, světadíly nebo celý svět správnými odpověďmi – proti počítači nebo ve 2–4 hráčích.',
          this.d.souboj ? `🏆 Výhry ${this.d.souboj}×` : null, () => { if (this.dialog.open) this.dialog.close(); this.api.onSouboj?.(); }, 'od 6 let · 15–30 min'),
        karta('🧩', 'Skládačka', 'Přetáhni obrys státu (nebo kraje Česka) na jeho místo na glóbu. Obrys má skutečnou velikost.',
          this.d.skladackaHotovo ? `🏆 Složeno ${this.d.skladackaHotovo}×` : null, () => this.nastaveniSkladacky(), 'od 6 let · asi 5 min')),
        this.dalsiHry()));
  }

  // ------------------------------------------------------------ pexeso
  nastaveniPexesa() {
    this.uklid();
    const n = this.n.pexeso;
    const zmen = (k, v) => { n[k] = v; this.uloz(); this.nastaveniPexesa(); };
    this.el.replaceChildren(
      this.hlava('🃏 Pexeso', 'Otáčej kartičky a hledej dvojice, které k sobě patří.'),
      h('div', { class: 'hry-telo' },
        this.volba('Dvojice', { vlajky: '🏳️ Vlajka + stát', mesta: '🏙️ Stát + hlavní město', vlajkymesta: '🏳️ Vlajka + hlavní město', anglicky: '🔤 Česky + anglicky', jidla: '🍽️ Jídlo + stát',
          planety: '🪐 Vesmír: těleso + čím je zvláštní', dinosauri: '🦖 Dinosaurus + poznávací znamení', hrady: '🏰 Hrad + jeho fotka (internet)', obrysy: '🗺️ Obrys státu + stát',
          kraje: '🇨🇿 Kraj + krajské město', ...DRUHY_VRSTEV }, n.druh, (v) => zmen('druh', v)),
        ['planety', 'dinosauri', 'hrady', 'kraje'].includes(n.druh) || DRUHY_VRSTEV[n.druh] ? null : this.volba('Státy', Object.fromEntries(Object.entries(OBLASTI).map(([k, o]) => [k, o.nazev])), n.oblast, (v) => zmen('oblast', v)),
        this.volba('Počet dvojic', { 6: '6 – lehké', 8: '8', 10: '10 – těžké', 12: '12 – pro mistry' }, n.pary, (v) => zmen('pary', Number(v))),
        this.volba('Hráči', { 1: 'Hraju sám', 2: 'Hrajeme ve dvou' }, n.hraci, (v) => zmen('hraci', Number(v))),
        rozehrane() ? h('div', { class: 'pexeso-rozehrane' },
          h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.pexeso(rozehrane()) },
            `▶ Dohrát rozehranou hru (${rozehrane().nalezene.length / 2} z ${rozehrane().pary.length} dvojic)`),
          h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: () => { smazRozehrane(); this.nastaveniPexesa(); } }, 'zahodit')) : null,
        h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: rozehrane() ? 'tlacitko-sekundarni' : 'tlacitko-start', onclick: () => { smazRozehrane(); this.pexeso(); } }, 'Začít novou hru'),
          h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.tiskPexesa() }, '🖨️ Vytisknout na papír'))));
  }

  dvojice(druh, oblast, pocet) {
    const info = this.api.info();
    const kont = OBLASTI[oblast]?.kont;
    let staty = Object.entries(info).filter(([, s]) => s.stat && (!kont || kont.includes(s.kont)));
    // Z celého světa jen větší státy – ať to nejsou samé neznámé ostrovy.
    if (oblast === 'svet') staty = staty.filter(([, s]) => (s.obyvatel || 0) >= 5e6);
    const pary = [];
    for (const [id, s] of zamichej(staty)) {
      if (druh === 'vlajky') {
        if (!s.iso2) continue;
        pary.push({ id, a: { vlajka: s.iso2, popis: `vlajka – ${s.name}` }, b: { text: s.name }, popis: `Vlajka a stát ${s.name}.` });
      } else if (druh === 'vlajkymesta') {
        // Těžší: vlajka a hlavní město (bez názvu státu).
        const m = s.mesta?.[0];
        if (!s.iso2 || !m) continue;
        pary.push({ id, a: { vlajka: s.iso2, popis: `vlajka – ${s.name}` }, b: { text: m, maly: 'hlavní město' }, popis: `Vlajka státu ${s.name} a jeho hlavní město ${m}.` });
      } else if (druh === 'mesta') {
        const m = s.mesta?.[0];
        if (!m || m === s.name) continue;
        pary.push({ id, a: { text: s.name, maly: 'stát' }, b: { text: m, maly: 'hlavní město' }, popis: `${s.name} – hlavní město ${m}.` });
      } else {
        if (!jinakAnglicky(id, s)) continue;
        const en = anglicky(id, s);
        pary.push({ id, a: { text: s.name, maly: 'česky' }, b: { text: en, maly: 'anglicky', lang: 'en' }, popis: `${s.name} se anglicky řekne ${en}.`, en });
      }
      if (pary.length >= pocet) break;
    }
    return pary;
  }

  // Obrys státu a jeho název (obrys jako obrázek SVG – stejný jako v kvízu Obrysy států).
  async dvojiceObrysu(oblast, pocet) {
    const [geo, { silueta }] = await Promise.all([this.api.data('staty_hruby.json'), import('./kviz.js?v=ba0d4852')]);
    const tvary = new Map(geo.features.map((f) => [f.properties.id, f.geometry]));
    return this.dvojice('vlajky', oblast, pocet).filter((p) => tvary.has(p.id)).map((p) => ({
      id: p.id, a: { tvar: silueta(tvary.get(p.id)), popis: `obrys – ${p.b.text}` }, b: { text: p.b.text }, popis: `Obrys státu ${p.b.text}.`,
    }));
  }

  // Hrad a jeho fotka (fotky z Wikimedia Commons – potřebuje internet).
  // Kraj Česka a jeho krajské město (Praha je sama krajem – vynechaná, ať nejsou dvě karty „Praha“).
  async dvojiceKraju(pocet) {
    const d = await this.api.data?.('cesko_kraje.json').catch(() => null);
    if (!d) return [];
    return zamichej(d.features.filter((f) => f.properties.mesto && f.properties.id !== 'CZ-10')).slice(0, pocet).map((f) => {
      const p = f.properties;
      return {
        id: `k${p.id}`, a: { text: `🗺️ ${p.name}` }, b: { text: `🏙️ ${p.mesto}` },
        popis: p.id === 'CZ-20' ? 'Středočeský kraj má krajský úřad v Praze, i když Praha sama je samostatný kraj.' : `${p.name} – krajské město ${p.mesto}.`,
      };
    });
  }

  async dvojiceHradu(pocet) {
    if (!navigator.onLine) return [];
    const d = await this.api.data?.('hrady.json').catch(() => null);
    if (!d) return [];
    return zamichej(d.features.slice(0, 60).filter((f) => f.properties.foto)).slice(0, pocet).map((f) => {
      const p = f.properties;
      const nazev = p.n[0].toUpperCase() + p.n.slice(1);
      return { id: `h${p.hid}`, a: { obrazek: `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(p.foto)}?width=240`, popis: `fotka – ${nazev}` },
        b: { text: nazev, maly: p.krajNazev || '' }, popis: `${nazev}${p.krajNazev ? ` (${p.krajNazev})` : ''}.` };
    });
  }

  // Pexeso z vrstev mapy (dávka 537) – druhy v DRUHY_VRSTEV.
  async dvojiceVrstev(druh, pocet) {
    let polozky = [];
    if (druh === 'zvirata') {
      const d = await this.api.data?.('zvirata.json').catch(() => null);
      const videna = new Set();
      polozky = (d?.features || []).map((f) => f.properties).filter((p) => DOMOV_ZVIRAT[p.biom] && !videna.has(p.name) && videna.add(p.name))
        .map((p) => ({ id: `z${p.zid}`, a: { text: `${p.ikona} ${p.name}` }, b: { text: DOMOV_ZVIRAT[p.biom], maly: 'tady žije' }, popis: `${p.name}: ${p.zije}.` }));
    } else if (druh === 'spz') {
      const { SPZ_OKRESU } = await import('./okresy-spz.js?v=ba0d4852');
      polozky = Object.entries(SPZ_OKRESU).map(([okres, [kody]]) => ({
        id: `s${okres}`, a: { text: okres, maly: 'okres' }, b: { text: kody[0], maly: 'stará SPZ' },
        popis: `Auta z okresu ${okres} měla na starých značkách písmena ${kody.join(' nebo ')}.`,
      }));
    } else if (druh === 'reky') {
      const { REKY_HLAVNICH_MEST } = await import('./kvizy-vrstvy.js?v=ba0d4852');
      polozky = REKY_HLAVNICH_MEST.map(([mesto, stat, reka, zajimavost]) => ({
        id: `r${mesto}`, a: { text: `🏙️ ${mesto}`, maly: 'hlavní město' }, b: { text: `🏞️ ${reka}`, maly: 'řeka' },
        popis: `${mesto} (${stat}) leží na řece ${reka}.${zajimavost ? ` ${zajimavost}` : ''}`,
      }));
    } else if (DRUHY_VRSTEV[druh]) {
      const { SADY2 } = await import('./sady2.js?v=ba0d4852');
      polozky = (SADY2[druh]?.body || []).map(([nazev, , ikona, popis, , stitek]) => {
        const kde = String(stitek).split(' · ')[0];
        return { id: `v${nazev}`, a: { text: `${ikona} ${nazev}` }, b: { text: kde, maly: STITEK_VRSTVY[druh] }, popis: `${nazev} (${kde}): ${prvniVeta(popis)}` };
      });
    }
    // Každá kartička jen jednou (víc zvířat ze savany, víc majáků v USA…).
    const videne = new Set();
    return zamichej(polozky).filter((p) => !videne.has(p.a.text) && !videne.has(p.b.text) && videne.add(p.a.text).add(p.b.text)).slice(0, pocet);
  }

  // Jídlo a stát, odkud pochází. Stejné jídlo z více států (ugali, arepa) jen jednou – jinak by dvojice nebyla jednoznačná.
  async dvojiceJidel(oblast, pocet) {
    const d = await this.api.jidla?.().catch(() => null);
    if (!d) return [];
    const info = this.api.info();
    const kont = OBLASTI[oblast]?.kont;
    const videne = new Set();
    const pary = [];
    for (const f of zamichej(d.features)) {
      const j = f.properties;
      const s = info[j.id];
      if (!s || (kont && !kont.includes(s.kont)) || videne.has(j.n)) continue;
      videne.add(j.n);
      pary.push({ id: j.id, a: { text: `${j.ikona} ${j.n}`, maly: 'jídlo' }, b: { text: s.name, maly: 'stát' }, popis: `${j.n} – ${s.name}: ${j.popis}.` });
      if (pary.length >= pocet) break;
    }
    return pary;
  }

  async pexeso(obnova = null) {
    this.uklid();
    const n = this.n.pexeso;
    const pary = obnova ? obnova.pary : n.druh === 'jidla' ? await this.dvojiceJidel(n.oblast, n.pary) : n.druh === 'hrady' ? await this.dvojiceHradu(n.pary)
      : n.druh === 'kraje' ? await this.dvojiceKraju(n.pary)
      : DRUHY_VRSTEV[n.druh] ? await this.dvojiceVrstev(n.druh, n.pary)
      : n.druh === 'obrysy' ? await this.dvojiceObrysu(n.oblast, n.pary)
      : n.druh === 'planety' || n.druh === 'dinosauri' ? zamichej(n.druh === 'planety' ? PEXESO_PLANETY : PEXESO_DINO).slice(0, n.pary).map(([a, b], i) => ({
        id: `${n.druh}${i}`, a: { text: a }, b: { text: b }, popis: `${a.replace(/^\S+ /, '')} – ${b}.`,
      })) : this.dvojice(n.druh, n.oblast, n.pary);
    if (pary.length < 3) {
      this.el.replaceChildren(this.hlava('🃏 Pexeso', 'Na tuhle kombinaci není dost států – vyber jinou.'));
      return;
    }
    const karty = obnova ? obnova.karty : zamichej(pary.flatMap((p, i) => [{ par: i, ...p.a }, { par: i, ...p.b }]));
    const hraci = obnova ? obnova.hraci : n.hraci === 2 ? [{ jmeno: 'Hráč 1', body: 0 }, { jmeno: 'Hráč 2', body: 0 }] : null;
    const st = { otocene: [], nalezene: obnova ? obnova.nalezene.length / 2 : 0, tahy: obnova?.tahy || 0, zamek: false, naRade: obnova?.naRade || 0, start: Date.now() - (obnova?.cas || 0) };
    // Rozehraná hra se ukládá po každém tahu – po zavření jde dohrát (obrysy jsou obrázky, ty se neukládají).
    const druh = obnova?.druh || n.druh;
    const ulozRozehranou = () => {
      if (druh === 'obrysy' || st.nalezene === pary.length) { smazRozehrane(); return; }
      try {
        localStorage.setItem(KLIC_ROZEHRANE, JSON.stringify({
          druh, pary: pary.map((p) => ({ popis: p.popis, en: p.en })), karty, hraci, tahy: st.tahy, naRade: st.naRade, cas: Date.now() - st.start, t: Date.now(),
          nalezene: prvky.map((p, i) => (p.classList.contains('nalezena') ? i : -1)).filter((i) => i >= 0),
        }));
      } catch { /* plné úložiště */ }
    };
    const info = h('p', { class: 'pexeso-info', 'aria-live': 'polite' });
    const zprava = h('p', { class: 'pexeso-zprava', 'aria-live': 'polite' }, hraci ? 'Hráč 1 začíná. Kdo najde dvojici, hraje znovu.' : 'Otoč dvě kartičky – patří k sobě?');
    const tlacitka = h('div', { class: 'kviz-tlacitka' },
      h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.pexeso() }, '↺ Zamíchat znovu'),
      h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.nastaveniPexesa() }, 'Nastavení'));
    const obnovInfo = () => {
      if (hraci) {
        info.replaceChildren(...hraci.map((x, i) => h('span', { class: `kviz-hrac hrac-${i}${i === st.naRade ? ' na-rade' : ''}` }, `${i === st.naRade ? '▶ ' : ''}${x.jmeno}: ★ ${x.body}`)));
      } else info.textContent = `Tahy: ${st.tahy} · Dvojice: ${st.nalezene} z ${pary.length} · ${cas(Date.now() - st.start)}`;
    };
    const prvky = karty.map((k, i) => h('button', {
      type: 'button', class: 'pexeso-karta', 'aria-label': `Kartička ${i + 1}`, onclick: () => otoc(i),
    }, h('span', { class: 'pexeso-vnitrek' },
      h('span', { class: 'pexeso-zadni', 'aria-hidden': 'true' }, '🌍'),
      h('span', { class: 'pexeso-predni' }, k.tvar ? h('span', { class: 'pexeso-obrys' }, k.tvar) : k.vlajka || k.obrazek
        ? h('img', { src: k.obrazek || `data/vlajky/${k.vlajka}.png`, alt: '', draggable: 'false', class: k.obrazek ? 'pexeso-foto' : null })
        : h('span', { class: 'pexeso-text', lang: k.lang || null }, k.text, k.maly ? h('small', { lang: 'cs' }, k.maly) : null)))));
    const otoc = (i) => {
      if (st.zamek || prvky[i].classList.contains('otocena') || st.nalezene === pary.length) return;
      prvky[i].classList.add('otocena');
      prvky[i].setAttribute('aria-label', karty[i].text || karty[i].popis);
      st.otocene.push(i);
      if (st.otocene.length < 2) return;
      st.tahy += 1;
      const [x, y] = st.otocene;
      st.otocene = [];
      if (karty[x].par === karty[y].par) {
        st.nalezene += 1;
        for (const j of [x, y]) prvky[j].classList.add('nalezena');
        ulozRozehranou();
        if (hraci) hraci[st.naRade].body += 1;
        const p = pary[karty[x].par];
        zvuk('ok');
        zprava.textContent = `✔ ${p.popis}`;
        if (p.en && umiJazyk('en')) mluvJazykem(p.en, 'en-GB');
        obnovInfo();
        if (st.nalezene === pary.length) this.konecPexesa(st, hraci, zprava, tlacitka);
      } else {
        st.zamek = true;
        zprava.textContent = hraci ? `Vedle – teď hraje ${hraci[1 - st.naRade].jmeno}.` : 'Vedle – zapamatuj si, co kde je.';
        this.casovac = setTimeout(() => {
          for (const j of [x, y]) {
            prvky[j].classList.remove('otocena');
            prvky[j].setAttribute('aria-label', `Kartička ${j + 1}`);
          }
          st.zamek = false;
          if (hraci) st.naRade = 1 - st.naRade;
          obnovInfo();
          ulozRozehranou();
        }, 1200);
      }
    };
    for (const i of obnova?.nalezene || []) prvky[i].classList.add('otocena', 'nalezena');
    window.globus && (window.globus.pexesoKarty = karty);
    obnovInfo();
    if (!hraci) this.stopky = setInterval(() => { if (info.isConnected && st.nalezene < pary.length) obnovInfo(); }, 1000);
    this.el.replaceChildren(
      this.hlava('🃏 Pexeso', null),
      h('div', { class: 'hry-telo' }, info,
        h('div', { class: `pexeso-mrizka pexeso-${karty.length}` }, ...prvky),
        zprava, tlacitka));
  }

  konecPexesa(st, hraci, zprava, tlacitka) {
    clearInterval(this.stopky);
    smazRozehrane();
    const n = this.n.pexeso;
    const ms = Date.now() - st.start;
    let text;
    if (hraci) {
      const [a, b] = hraci;
      text = a.body === b.body ? `Remíza ${a.body} : ${b.body}! 🤝` : `Vyhrává ${a.body > b.body ? a.jmeno : b.jmeno} – ${Math.max(a.body, b.body)} : ${Math.min(a.body, b.body)}! 🎉`;
    } else {
      const klic = `${n.druh}|${n.oblast}|${n.pary}`;
      const rekordy = (this.d.pexeso ||= {});
      const stary = rekordy[klic];
      const novy = !stary || st.tahy < stary.tahy || (st.tahy === stary.tahy && ms < stary.ms);
      if (novy) rekordy[klic] = { tahy: st.tahy, ms };
      text = `Hotovo za ${tahu(st.tahy)} (${cas(ms)}).${novy && stary ? ' Nový rekord! 🏆' : stary ? ` Tvůj rekord je ${tahu(stary.tahy)}.` : ''}`;
    }
    this.d.pexesoHotovo = (this.d.pexesoHotovo || 0) + 1;
    this.uloz();
    this.api.onVyhra?.('pexeso');
    oslava();
    zprava.replaceChildren(h('strong', { class: 'kviz-ok' }, '🎉 '), text);
    tlacitka.replaceChildren(
      h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.pexeso() }, '↺ Hrát znovu'),
      h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.nastaveniPexesa() }, 'Nastavení'));
    setTimeout(() => mluv(text.replace(/[🎉🤝🏆]/gu, '')), 600);
  }

  // Pexeso a kvarteto k vytištění (stejné dvojice / karty jako ve hře).
  async tiskPexesa() {
    const n = this.n.pexeso;
    const pary = n.druh === 'jidla' ? await this.dvojiceJidel(n.oblast, 12) : n.druh === 'hrady' ? await this.dvojiceHradu(12)
      : n.druh === 'kraje' ? await this.dvojiceKraju(12)
      : DRUHY_VRSTEV[n.druh] ? await this.dvojiceVrstev(n.druh, 12)
      : n.druh === 'planety' || n.druh === 'dinosauri' ? zamichej(n.druh === 'planety' ? PEXESO_PLANETY : PEXESO_DINO).slice(0, 12).map(([a, b]) => ({ a: { text: a }, b: { text: b } }))
        : this.dvojice(n.druh, n.oblast, 12);
    const zaklad = `${location.origin}${location.pathname.replace(/[^/]*$/, '')}`;
    const m = await import('./rodice-nastroje.js?v=ba0d4852');
    const karta = (k) => m.kartaHtml({ obrazek: k.vlajka ? `${zaklad}data/vlajky/${k.vlajka}.png` : k.obrazek, text: k.text, maly: k.maly });
    this.posledniTisk = m.tiskniKarty('Pexeso k vystřižení', pary.flatMap((p) => [karta(p.a), karta(p.b)]));
  }

  async tiskKvarteta() {
    const n = this.n.kvarteto;
    await this.kvarteto();
    const zaklad = `${location.origin}${location.pathname.replace(/[^/]*$/, '')}`;
    const m = await import('./rodice-nastroje.js?v=ba0d4852');
    const karty = this.kv.vsechny.map((k) => m.kartaKvartetaHtml(k.s.name, k.s.iso2 ? `${zaklad}data/vlajky/${k.s.iso2}.png` : null,
      this.vl.map((v) => [`${v.ikona} ${v.nazev}`, v.text(v.hodnota(k.s))])));
    this.posledniTisk = m.tiskniKarty({ staty: 'Kvarteto států', planety: 'Kvarteto planet', dinosauri: 'Kvarteto dinosaurů', zvirata: 'Kvarteto zvířat' }[n.balicek || 'staty'] || 'Kvarteto', karty);
    this.nastaveniKvarteta();
  }

  // ------------------------------------------------------------ kvarteto
  nastaveniKvarteta() {
    this.uklid();
    const n = this.n.kvarteto;
    const zmen = (k, v) => { n[k] = v; this.uloz(); this.nastaveniKvarteta(); };
    this.el.replaceChildren(
      this.hlava('🎴 Kvarteto', 'Ty a počítač dostanete každý půlku karet. Kdo je na řadě, vybere vlastnost – kdo má vyšší číslo, bere obě karty. Vyhrává, kdo získá všechny karty (nebo jich má víc po 25 kolech).'),
      h('div', { class: 'hry-telo' },
        this.volba('Karty', { staty: '🌍 Státy', planety: '🪐 Planety', dinosauri: '🦖 Dinosauři', zvirata: '🦁 Zvířata světa' }, n.balicek || 'staty', (v) => zmen('balicek', v)),
        (n.balicek || 'staty') === 'staty' ? this.volba('Státy', { evropa: 'Evropa', svet: 'Celý svět' }, n.oblast, (v) => zmen('oblast', v)) : null,
        (n.balicek || 'staty') === 'staty' ? this.volba('Počet karet', { 12: '12 – krátká hra', 20: '20', 30: '30 – dlouhá hra' }, n.karet, (v) => zmen('karet', Number(v))) : null,
        this.volba('Soupeř', { hodny: '😊 Hodný počítač', chytry: '🧠 Chytrý počítač' }, n.souper, (v) => zmen('souper', v)),
        h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.kvarteto() }, 'Rozdat karty'),
          h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.tiskKvarteta() }, '🖨️ Vytisknout na papír'))));
  }

  async kvarteto() {
    this.uklid();
    const n = this.n.kvarteto;
    const druh = n.balicek || 'staty';
    let balicek;
    if (druh === 'planety') {
      this.vl = VLASTNOSTI_PLANET;
      balicek = zamichej(PLANETY_KARTY);
    } else if (druh === 'dinosauri') {
      this.vl = VLASTNOSTI_DINO;
      const d = await this.api.data?.('dinosauri.json').catch(() => null);
      balicek = zamichej((d?.features || []).map((f) => f.properties).filter((p) => p.delka && DINO_HMOTNOST[p.n])
        .map((p) => ({ id: `d${p.did}`, s: { name: `${p.ikona || '🦕'} ${p.n}`, delka: p.delka, hmotnost: DINO_HMOTNOST[p.n], ma: p.ma } }))).slice(0, 20);
    } else if (druh === 'zvirata') {
      this.vl = VLASTNOSTI_ZVIRAT;
      const [d, vel] = await Promise.all([this.api.data?.('zvirata.json').catch(() => null), import('./velikosti-zvirat.js?v=ba0d4852')]);
      const videna = new Set();
      balicek = zamichej((d?.features || []).map((f) => f.properties)
        .filter((p) => !videna.has(p.name) && videna.add(p.name) && vel.VELIKOSTI[p.name] && vel.HMOTNOST[p.name] && vel.RYCHLOST[p.name] && vel.ZIVOT[p.name])
        .map((p) => ({ id: `z${p.zid}`, s: {
          name: `${p.ikona} ${p.name}`, velikost: vel.VELIKOSTI[p.name][1], hmotnost: vel.HMOTNOST[p.name], rychlost: vel.RYCHLOST[p.name][0], zivot: vel.ZIVOT[p.name],
        } }))).slice(0, 20);
    } else {
      this.vl = VLASTNOSTI;
      const kont = OBLASTI[n.oblast]?.kont;
      const vhodne = Object.entries(this.api.info())
        .filter(([, s]) => s.stat && (!kont || kont.includes(s.kont)) && s.rozloha && s.obyvatel && s.vrchol?.vyska != null && Array.isArray(s.sousede));
      balicek = zamichej(vhodne).slice(0, n.karet).map(([id, s]) => ({ id, s }));
    }
    this.druhKvarteta = druh;
    const pul = Math.floor(balicek.length / 2);
    this.kv = { hrac: balicek.slice(0, pul), pocitac: balicek.slice(pul, 2 * pul), bank: [], naRade: 'hrac', kolo: 1, vsechny: balicek };
    this.koloKvarteta();
  }

  // Jak silná je karta v dané vlastnosti (podíl karet v balíčku, které porazí) – podle toho vybírá počítač.
  sila(karta, v) {
    const x = v.hodnota(karta.s);
    return this.kv.vsechny.filter((k) => v.hodnota(k.s) < x).length / this.kv.vsechny.length;
  }

  kartaKvarteta(karta, { vyber, vybrana, vysledek } = {}) {
    const s = karta.s;
    return h('div', { class: 'kvarteto-karta' },
      h('div', { class: 'kvarteto-hlava' },
        s.iso2 ? h('img', { class: 'vlajka', src: `data/vlajky/${s.iso2}.png`, alt: '' }) : null,
        h('strong', {}, s.name)),
      h('ul', { class: 'kvarteto-vlastnosti' }, ...this.vl.map((v) => {
        const obsah = [h('span', {}, `${v.ikona} ${v.nazev}`), h('strong', {}, v.text(v.hodnota(s)))];
        return h('li', { class: `kvarteto-radek${vybrana === v.id ? ` vybrana ${vysledek || ''}` : ''}`, title: v.popis },
          vyber ? h('button', { type: 'button', class: 'kvarteto-obsah', onclick: () => vyber(v) }, ...obsah) : h('div', { class: 'kvarteto-obsah' }, ...obsah));
      })));
  }

  koloKvarteta() {
    const kv = this.kv;
    if (!kv.hrac.length || !kv.pocitac.length || kv.kolo > 25) return this.konecKvarteta();
    const moje = kv.hrac[0];
    const jeho = kv.pocitac[0];
    const stavText = h('p', { class: 'kvarteto-stav' },
      `Kolo ${kv.kolo} · Ty máš ${karet(kv.hrac.length)} · počítač ${karet(kv.pocitac.length)}${kv.bank.length ? ` · v banku ${karet(kv.bank.length)}` : ''}`);
    const zprava = h('p', { class: 'kvarteto-zprava', 'aria-live': 'polite' });
    const stul = h('div', { class: 'kvarteto-stul' });
    const tlacitka = h('div', { class: 'kviz-tlacitka' });
    const rub = () => h('div', { class: 'kvarteto-karta kvarteto-rub' }, h('span', { 'aria-hidden': 'true' }, '🌍'), h('small', {}, 'karta počítače'));
    const misto = (nadpis, karta) => h('div', { class: 'kvarteto-misto' }, h('p', { class: 'nadtitul' }, nadpis), karta);
    const porovnej = (v) => {
      clearTimeout(this.casovac);
      const a = v.hodnota(moje.s);
      const b = v.hodnota(jeho.s);
      const kdo = a > b ? 'hrac' : b > a ? 'pocitac' : 'remiza';
      if (kdo === 'hrac') zvuk('ok');
      stul.replaceChildren(
        misto('Tvoje karta', this.kartaKvarteta(moje, { vybrana: v.id, vysledek: kdo === 'hrac' ? 'vyhra' : kdo === 'pocitac' ? 'prohra' : '' })),
        misto('Karta počítače', this.kartaKvarteta(jeho, { vybrana: v.id, vysledek: kdo === 'pocitac' ? 'vyhra' : kdo === 'hrac' ? 'prohra' : '' })));
      kv.hrac.shift();
      kv.pocitac.shift();
      if (kdo === 'remiza') {
        kv.bank.push(moje, jeho);
        zprava.replaceChildren(h('strong', {}, 'Remíza! '), `Obě karty mají ${v.text(a)}. Jdou do banku – kdo vyhraje další kolo, bere i je.`);
      } else {
        const [vitez, porazeny] = kdo === 'hrac' ? [moje, jeho] : [jeho, moje];
        kv[kdo].push(vitez, porazeny, ...kv.bank);
        kv.bank = [];
        kv.naRade = kdo;
        zprava.replaceChildren(h('strong', { class: kdo === 'hrac' ? 'kviz-ok' : '' }, kdo === 'hrac' ? 'Bereš! ' : 'Bere počítač. '),
          `${vitez.s.name} ${/^(je|žil) /.test(v.vic) ? v.vic : `má ${v.vic}`} (${v.text(v.hodnota(vitez.s))}) než ${porazeny.s.name} (${v.text(v.hodnota(porazeny.s))}).`);
      }
      kv.kolo += 1;
      const konec = !kv.hrac.length || !kv.pocitac.length || kv.kolo > 25;
      const dalsi = h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.koloKvarteta() }, konec ? 'Výsledek' : 'Další kolo →');
      tlacitka.replaceChildren(dalsi);
      dalsi.focus({ preventScroll: true });
    };
    if (kv.naRade === 'hrac') {
      zprava.textContent = 'Jsi na řadě: klepni na vlastnost, ve které je tvůj stát silný.';
      stul.replaceChildren(misto('Tvoje karta', this.kartaKvarteta(moje, { vyber: porovnej })), misto('Karta počítače', rub()));
    } else {
      zprava.textContent = 'Počítač vybírá vlastnost…';
      stul.replaceChildren(misto('Tvoje karta', this.kartaKvarteta(moje)), misto('Karta počítače', rub()));
      // Chytrý počítač skoro vždy vybere, v čem je jeho karta nejsilnější; hodný často sáhne vedle.
      const nahoda = this.n.kvarteto.souper === 'chytry' ? 0.15 : 0.55;
      const nejlepsi = Math.random() < nahoda ? this.vl[Math.floor(Math.random() * this.vl.length)]
        : this.vl.reduce((a, b) => (this.sila(jeho, b) > this.sila(jeho, a) ? b : a));
      this.casovac = setTimeout(() => {
        zprava.textContent = `Počítač vybral: ${nejlepsi.ikona} ${nejlepsi.nazev}.`;
        this.casovac = setTimeout(() => porovnej(nejlepsi), 1000);
      }, 900);
    }
    const vysvetlivky = h('details', { class: 'kvarteto-vysvetlivky' }, h('summary', {}, 'ℹ️ Co znamenají vlastnosti na kartě?'),
      h('ul', {}, ...this.vl.map((v) => h('li', {}, h('strong', {}, `${v.ikona} ${v.nazev}: `), v.popis))),
      h('p', {}, 'Vyhrává vždy vyšší číslo.'));
    this.el.replaceChildren(this.hlava({ staty: '🎴 Kvarteto států', planety: '🎴 Kvarteto planet', dinosauri: '🎴 Kvarteto dinosaurů' }[this.druhKvarteta] || '🎴 Kvarteto', null),
      h('div', { class: 'hry-telo' }, stavText, stul, zprava, tlacitka, vysvetlivky));
  }

  konecKvarteta() {
    const kv = this.kv;
    const a = kv.hrac.length;
    const b = kv.pocitac.length;
    const st = (this.d.kvarteto ||= { vyhry: 0, prohry: 0, remizy: 0 });
    let text;
    if (a > b) {
      st.vyhry += 1;
      text = `Vyhrál jsi! 🎉 Máš ${karet(a)}, počítač ${b}.`;
      this.api.onVyhra?.('kvarteto');
      oslava();
    } else if (b > a) {
      st.prohry += 1;
      text = `Tentokrát vyhrál počítač (${b} : ${a}). Zkus to znovu!`;
    } else {
      st.remizy = (st.remizy || 0) + 1;
      text = `Remíza ${a} : ${b}! 🤝`;
    }
    this.uloz();
    mluv(text.replace(/[🎉🤝]/gu, ''));
    this.el.replaceChildren(this.hlava('🎴 Kvarteto států', null), h('div', { class: 'hry-telo hry-konec' },
      h('h2', {}, text),
      h('p', {}, `Celkem ${tvar(st.vyhry, 'výhra', 'výhry', 'výher')}, ${tvar(st.prohry, 'prohra', 'prohry', 'proher')}${st.remizy ? `, ${tvar(st.remizy, 'remíza', 'remízy', 'remíz')}` : ''}.`),
      h('div', { class: 'kviz-tlacitka' },
        h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.kvarteto() }, '↺ Hrát znovu'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.nastaveniKvarteta() }, 'Nastavení'))));
  }

  // ------------------------------------------------------------ skládačka (hraje se na glóbu)
  nastaveniSkladacky() {
    this.uklid();
    const n = this.n.skladacka;
    const zmen = (k, v) => { n[k] = v; this.uloz(); this.nastaveniSkladacky(); };
    const rekordy = this.d.skladacka || {};
    const r = rekordy[n.oblast];
    this.el.replaceChildren(
      this.hlava('🧩 Skládačka', 'Na glóbu se objeví obrys státu ve skutečné velikosti. Chyť ho a přetáhni tam, kam patří – hranice ti pomůžou.'),
      h('div', { class: 'hry-telo' },
        this.volba('Co budeš skládat', Object.fromEntries(Object.entries(SKLADACKY).map(([k, o]) => [k, o.nazev])), n.oblast, (v) => zmen('oblast', v)),
        r ? h('p', { class: 'poznamka' }, `🏆 Tvůj rekord: ${r.napoprve} z ${r.z} napoprvé za ${cas(r.ms)}.`) : null,
        h('div', { class: 'kviz-tlacitka' }, h('button', {
          type: 'button', class: 'tlacitko-start', onclick: () => { this.dialog.close(); this.api.onSkladacka(n.oblast); },
        }, 'Začít skládat'))));
  }

  // Výsledek skládačky (volá ji SkladackaHra) – vrací text o rekordu.
  zapisSkladacku(oblast, v) {
    const rekordy = (this.d.skladacka ||= {});
    const stary = rekordy[oblast];
    const novy = !stary || v.napoprve > stary.napoprve || (v.napoprve === stary.napoprve && v.ms < stary.ms);
    if (novy) rekordy[oblast] = v;
    this.d.skladackaHotovo = (this.d.skladackaHotovo || 0) + 1;
    this.uloz();
    return novy && stary ? 'Nový rekord! 🏆' : stary ? `Tvůj rekord: ${stary.napoprve} z ${stary.z} napoprvé.` : '';
  }
}

// Kterým směrem je cíl (pro nápovědu ve skládačce).
const SMERY = ['na sever', 'na severovýchod', 'na východ', 'na jihovýchod', 'na jih', 'na jihozápad', 'na západ', 'na severozápad'];
function smer([lon1, lat1], [lon2, lat2]) {
  const r = Math.PI / 180;
  const y = Math.sin((lon2 - lon1) * r) * Math.cos(lat2 * r);
  const x = Math.cos(lat1 * r) * Math.sin(lat2 * r) - Math.sin(lat1 * r) * Math.cos(lat2 * r) * Math.cos((lon2 - lon1) * r);
  const uhel = (Math.atan2(y, x) / r + 360) % 360;
  return SMERY[Math.round(uhel / 45) % 8];
}

export class SkladackaHra {
  /** @param {object} api – map, presun (Skladacka z mereni.js), info(), data(soubor), cesko(), zapni(cesko), vypni(),
   *  ramecek(bbox, maxZoom), zapis(oblast, výsledek) → text, onDilek(), onMenu() */
  constructor(api) {
    this.api = api;
    this.panel = document.getElementById('hry-panel');
    this.aktivni = false;
  }

  obrazovka(...obsah) {
    this.panel.replaceChildren(h('button', { type: 'button', class: 'zavrit', 'aria-label': 'Ukončit skládačku', onclick: () => this.ukonci() }, '×'), ...obsah);
  }

  async start(oblast) {
    const o = SKLADACKY[oblast] || SKLADACKY.evropa;
    this.ukonci();
    this.oblast = oblast;
    this.o = o;
    this.aktivni = true;
    this.panel.hidden = false;
    document.body.classList.add('skladacka-otevrena');
    this.obrazovka(h('p', { class: 'nadtitul' }, 'Skládačka'), h('h2', {}, o.nazev), h('p', {}, 'Připravuju dílky…'));
    this.api.zapni(!!o.cesko);
    this.api.ramecek(o.bbox, o.cesko ? 7.6 : 5);
    try {
      let dilky;
      if (o.cesko) {
        const cz = await this.api.cesko();
        dilky = cz.kraje.features.map((f) => ({ id: f.properties.id, nazev: f.properties.name, geometrie: f.geometry }));
      } else {
        const [geo, info] = [await this.api.data('staty_hruby.json'), this.api.info()];
        const staty = geo.features.filter((f) => {
          const s = info[f.properties.id];
          if (o.vyber) return o.vyber.includes(f.properties.id);
          return s?.stat && (!o.kont || o.kont.includes(s.kont)) && (s.rozloha || 0) >= (o.min || 0) && !(o.bez || []).includes(f.properties.id);
        });
        if (o.nejvetsi) staty.sort((a, b) => info[b.properties.id].rozloha - info[a.properties.id].rozloha).splice(o.nejvetsi);
        dilky = staty.map((f) => ({ id: f.properties.id, nazev: info[f.properties.id].name, iso2: info[f.properties.id].iso2, geometrie: f.geometry }));
      }
      if (!this.aktivni) return;
      this.dilky = zamichej(dilky).slice(0, o.kusu);
      this.poradi = 0;
      this.napoprve = 0;
      this.start_ = Date.now();
      this.dalsi();
    } catch (e) {
      console.warn('skládačka', e);
      this.obrazovka(h('h2', {}, o.nazev), h('p', {}, 'Dílky se nepodařilo načíst – zkontroluj připojení k internetu.'));
    }
  }

  // Kde dílek začne: v rámci oblasti, dost daleko od jeho místa – malé dílky blíž, ať je výřez přiblížený
  // a dílek jde dobře chytit prstem.
  startovniBod(cil, tolerance, polomer) {
    const [w, s, e, n] = this.o.bbox;
    const body = [[0.5, 0.5], [0.22, 0.25], [0.78, 0.25], [0.22, 0.78], [0.78, 0.78], [0.5, 0.15], [0.5, 0.85], [0.35, 0.5], [0.65, 0.5]]
      .map(([x, y]) => [w + (e - w) * x, s + (n - s) * y]);
    const min = Math.max(3 * tolerance, Math.min(vzdalenost([w, s], [e, n]) * 0.18, 5 * polomer));
    const vhodne = body.filter((b) => vzdalenost(b, cil) >= min && vzdalenost(b, cil) <= 2.6 * min);
    const daleko = vhodne.length ? vhodne : body.filter((b) => vzdalenost(b, cil) >= min);
    if (daleko.length) return daleko[Math.floor(Math.random() * daleko.length)];
    return body.reduce((a, b) => (vzdalenost(b, cil) > vzdalenost(a, cil) ? b : a));
  }

  // Výřez kolem startu a cíle dílku (s okrajem podle velikosti dílku), [západ, jih, východ, sever].
  vyrez(cil, start, polomer) {
    const okraj = Math.max(2.2 * polomer, this.o.cesko ? 40 : 250);
    const sirka = (cil[1] + start[1]) / 2;
    const dLat = okraj / 111;
    const dLon = okraj / (111 * Math.max(0.2, Math.cos((sirka * Math.PI) / 180)));
    return [Math.min(cil[0], start[0]) - dLon, Math.min(cil[1], start[1]) - dLat, Math.max(cil[0], start[0]) + dLon, Math.max(cil[1], start[1]) + dLat];
  }

  dalsi() {
    clearTimeout(this.casovac);
    if (!this.aktivni) return;
    if (this.poradi >= this.dilky.length) return this.konec();
    const d = this.dilky[this.poradi];
    this.pokusy = 0;
    this.hotovo = false;
    // Nejdřív zjistit střed a velikost dílku, pak ho postavit na start.
    const { stred, polomer } = this.api.presun.ukaz(d.geometrie, null, d.nazev);
    this.cil = stred;
    this.tolerance = Math.max(this.o.cesko ? 10 : 110, polomer * 0.35);
    const start = this.startovniBod(stred, this.tolerance, polomer);
    this.api.presun.posun(start);
    // Přiblížit tak, aby byl vidět start i cíl – i malý stát je pak dost velký na chycení prstem.
    this.api.ramecek(this.vyrez(stred, start, polomer), this.o.cesko ? 8.6 : 6.2);
    this.zprava = h('p', { class: 'kviz-zprava', 'aria-live': 'polite' }, 'Chyť oranžový obrys a přetáhni ho na jeho místo.');
    this.tlacitka = h('div', { class: 'kviz-tlacitka' },
      h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.ukaz() }, 'Nevím – ukaž mi to'));
    const otazka = `Kam patří ${d.nazev}?`;
    ctiSam(`${otazka} Chyť obrys a přetáhni ho na jeho místo.`, { zpozdeni: 600 });
    this.obrazovka(
      h('div', { class: 'kviz-hlava' }, h('span', {}, `Dílek ${this.poradi + 1} z ${this.dilky.length}`), h('span', { class: 'kviz-body' }, `★ ${this.napoprve}`)),
      h('div', { class: 'kviz-prubeh' }, h('span', { style: `width:${(this.poradi / this.dilky.length) * 100}%` })),
      h('div', { class: 'kviz-ukol' },
        d.iso2 ? h('img', { class: 'vlajka', src: `data/vlajky/${d.iso2}.png`, alt: '' }) : h('span', { class: 'kviz-ikona', 'aria-hidden': 'true' }, '🧩'),
        h('div', {}, h('p', { class: 'nadtitul' }, `Skládačka · ${this.o.nazev}`), h('h2', {}, otazka, tlacitkoHlas(h, `${otazka} Chyť oranžový obrys a přetáhni ho na jeho místo.`)))),
      this.zprava, this.tlacitka);
  }

  // Dílek puštěný na glóbu.
  pustil(stred) {
    if (!this.aktivni || this.hotovo) return;
    const km = vzdalenost(stred, this.cil);
    if (km <= this.tolerance) return this.zapadl(true);
    this.pokusy += 1;
    const blizko = km <= 3 * this.tolerance;
    const rada = this.pokusy >= 2 || blizko ? ` Posuň ho ${smer(stred, this.cil)}.` : '';
    this.zprava.replaceChildren(h('strong', {}, blizko ? 'Už jsi blízko! ' : 'Ještě ne. '), `Tady ${this.dilky[this.poradi].nazev} není.${rada}`);
    if (ctiNahlas()) mluv(this.zprava.textContent);
  }

  ukaz() {
    if (!this.aktivni || this.hotovo) return;
    this.pokusy += 1;
    this.zapadl(false);
  }

  zapadl(sam) {
    this.hotovo = true;
    const d = this.dilky[this.poradi];
    const napoprve = sam && this.pokusy === 0;
    if (napoprve) this.napoprve += 1;
    this.api.presun.zapadni(d.nazev);
    this.api.onDilek?.();
    zvuk(sam ? 'dilek' : 'chyba');
    this.zprava.replaceChildren(h('strong', { class: sam ? 'kviz-ok' : '' }, sam ? (napoprve ? 'Přesně tak! ' : 'Sedí! ') : 'Tady je: '), `${d.nazev} je na svém místě.`);
    if (ctiNahlas()) mluv(this.zprava.textContent);
    this.poradi += 1;
    const posledni = this.poradi >= this.dilky.length;
    const b = h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.dalsi() }, posledni ? 'Výsledek' : 'Další dílek →');
    this.tlacitka.replaceChildren(b);
    this.casovac = setTimeout(() => this.dalsi(), posledni ? 1600 : 1400);
  }

  konec() {
    this.api.presun.ukaz(null);
    const z = this.dilky.length;
    const ms = Date.now() - this.start_;
    const rekord = this.api.zapis(this.oblast, { napoprve: this.napoprve, z, ms });
    const text = `Hotovo! Složil jsi ${tvar(z, 'dílek', 'dílky', 'dílků')}, ${this.napoprve} napoprvé, za ${cas(ms)}.`;
    mluv(text);
    oslava();
    this.obrazovka(
      h('p', { class: 'nadtitul' }, `Skládačka · ${this.o.nazev}`),
      h('h2', {}, '🧩 ', text),
      rekord ? h('p', {}, rekord) : null,
      h('div', { class: 'kviz-tlacitka' },
        h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.start(this.oblast) }, 'Skládat znovu'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => { this.ukonci(); this.api.onMenu?.(); } }, 'Jiná skládačka'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.ukonci() }, 'Konec')));
  }

  ukonci() {
    clearTimeout(this.casovac);
    if (!this.aktivni) return;
    this.aktivni = false;
    this.panel.hidden = true;
    document.body.classList.remove('skladacka-otevrena');
    this.api.presun.zrus();
    this.api.vypni();
  }
}
