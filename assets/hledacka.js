// Hledačka: najdi na glóbu nejvyšší horu, největší poušť, sopku… bez názvů na mapě. Po klepnutí glóbus řekne,
// jestli je to „teplo“ nebo „zima“ (jak daleko jsi), po pár pokusech napoví světadíl. Pět úkolů v jednom kole.
// Další sady: Dinosauří expedice, Hledačka zvířat (pět zvířat z jednoho prostředí) a Najdi trojmezí.
import { Marker } from './vendor/maplibre-gl/maplibre-gl.mjs';
import { posunNaMape } from './vyrez-mapy.js?v=d7fbebec';
import { h } from './dom.js?v=d7fbebec';
import { mluv } from './hlas.js?v=d7fbebec';
import { oslava, zvuk } from './efekty.js?v=d7fbebec';

const KOLO = 5;
// [id, úkol, ikona, světadíl, cíl, fakt, lehký?] – cíl: { bod, dosah (km) } nebo { cara, dosah } nebo { sirka: [od, do] }
export const UKOLY = [
  ['everest', 'Najdi nejvyšší horu světa', '🏔️', 'Asie', { bod: [86.925, 27.988], dosah: 300 }, 'Mount Everest má 8 849 metrů. Leží v Himálaji na hranici Nepálu a Číny.', 1],
  ['sahara', 'Najdi největší horkou poušť světa', '🏜️', 'Afrika', { bod: [12, 23], dosah: 1500 }, 'Sahara je skoro tak velká jako celá Evropa. Písek tvoří jen asi pětinu – zbytek jsou kameny a skály.', 1],
  ['amazonie', 'Najdi největší deštný prales', '🌳', 'Jižní Amerika', { bod: [-62, -4], dosah: 1400 }, 'Amazonský prales roste kolem řeky Amazonky. Žije v něm desetina všech druhů zvířat a rostlin na Zemi.', 1],
  ['gronsko', 'Najdi největší ostrov světa', '🧊', 'Severní Amerika', { bod: [-41, 72], dosah: 1000 }, 'Grónsko je skoro celé pod ledem – místy je led silný přes 3 kilometry.', 1],
  ['antarktida', 'Najdi nejstudenější světadíl', '🐧', 'Antarktida', { sirka: [-90, -64] }, 'V Antarktidě naměřili −89 °C. Žijí tam tučňáci, ale žádní lidé natrvalo – jen vědci na stanicích.', 1],
  ['pol', 'Najdi severní pól', '🧭', 'Arktida', { sirka: [80, 90] }, 'Na severním pólu není pevnina, jen zamrzlý Severní ledový oceán. Všechny směry odtud vedou na jih!', 1],
  ['rovnik', 'Najdi rovník', '🌐', 'kolem celé Země', { sirka: [-2.5, 2.5] }, 'Rovník obepíná Zemi uprostřed mezi póly, je dlouhý asi 40 000 km. Den a noc tu trvají pořád skoro stejně – 12 hodin.', 1],
  ['nil', 'Najdi nejdelší řeku Afriky', '🐊', 'Afrika', { cara: [[31.2, 30], [31.3, 27.2], [32.9, 24.1], [32.5, 19.6], [32.5, 15.6], [31.6, 11.5], [31.6, 9.5], [32.4, 3.6], [32.9, 0.4]], dosah: 180 }, 'Nil teče přes 6 600 km do Středozemního moře. Bez jeho vody by ve starém Egyptě nemohly vyrůst pyramidy.', 1],
  ['australie', 'Najdi stát, který je zároveň světadílem', '🦘', 'Austrálie a Oceánie', { bod: [134, -25], dosah: 1500 }, 'Austrálie je jediný stát, který zabírá celý světadíl. Žijí tam klokani, koaly a ptakopysk.', 1],
  ['etna', 'Najdi nejvyšší činnou sopku Evropy', '🌋', 'Evropa', { bod: [14.993, 37.751], dosah: 150 }, 'Etna na Sicílii soptí skoro pořád. Je vysoká asi 3 300 metrů a pořád roste.', 0],
  ['kilimandzaro', 'Najdi nejvyšší horu Afriky', '⛰️', 'Afrika', { bod: [37.355, -3.066], dosah: 250 }, 'Kilimandžáro (5 895 m) je spící sopka a na vrcholu má sníh, i když leží skoro na rovníku.', 0],
  ['bajkal', 'Najdi nejhlubší jezero světa', '💧', 'Asie', { bod: [108.1, 53.6], dosah: 350 }, 'Bajkal je hluboký 1 642 metrů. Je v něm pětina sladké vody všech jezer na světě.', 0],
  ['utes', 'Najdi největší korálový útes', '🐠', 'Austrálie a Oceánie', { bod: [146.5, -17.5], dosah: 800 }, 'Velký bariérový útes u Austrálie je dlouhý přes 2 000 km – je vidět i z vesmíru.', 0],
  ['mrtve', 'Najdi nejníž položené místo na souši', '🧂', 'Asie', { bod: [35.5, 31.5], dosah: 120 }, 'Břeh Mrtvého moře je asi 440 m pod hladinou oceánu. Voda je tak slaná, že tě nadnese jako matrace.', 0],
  ['prikop', 'Najdi nejhlubší místo oceánů', '🌊', 'Tichý oceán', { bod: [142.2, 11.35], dosah: 350 }, 'Mariánský příkop je hluboký skoro 11 km – Mount Everest by se do něj schoval celý.', 0],
  ['snezka', 'Najdi nejvyšší horu Česka', '🇨🇿', 'Evropa', { bod: [15.74, 50.736], dosah: 30 }, 'Sněžka v Krkonoších má 1 603 m. Vede na ni lanovka a stojí na ní česko-polská hranice.', 0],
  ['fuji', 'Najdi nejvyšší horu Japonska', '🗻', 'Asie', { bod: [138.727, 35.361], dosah: 150 }, 'Fudži je sopka vysoká 3 776 m. Japonci ji považují za posvátnou a v létě na ni lezou tisíce lidí.', 0],
  ['iguacu', 'Najdi skoro 300 vodopádů vedle sebe', '💦', 'Jižní Amerika', { bod: [-54.44, -25.69], dosah: 200 }, 'Vodopády Iguaçu na hranici Brazílie a Argentiny tvoří skoro 300 vodopádů vedle sebe.', 0],
  ['panama', 'Najdi průplav mezi dvěma oceány', '🚢', 'Severní Amerika', { bod: [-79.68, 9.08], dosah: 150 }, 'Panamským průplavem proplouvají lodě z Atlantiku do Tichého oceánu. Nemusí obeplouvat celou Jižní Ameriku.', 0],
  ['kaspicke', 'Najdi největší jezero světa', '🐟', 'Asie', { bod: [50.5, 41.5], dosah: 550 }, 'Kaspické moře je ve skutečnosti obrovské slané jezero – větší než celé Německo.', 0],
  ['andy', 'Najdi nejdelší pohoří na souši', '🦙', 'Jižní Amerika', { cara: [[-75, 8], [-78, -2], [-77, -10], [-70, -18], [-68, -25], [-70, -33], [-71, -42], [-73, -50]], dosah: 350 }, 'Andy se táhnou 7 000 km podél celé Jižní Ameriky. Žijí tam lamy a kondoři.', 0],
  ['vesuv', 'Najdi sopku, která zasypala Pompeje', '🏛️', 'Evropa', { bod: [14.426, 40.821], dosah: 120 }, 'Vesuv vybuchl v roce 79 a popel zasypal římská města Pompeje a Herculaneum.', 0],
  ['island', 'Najdi ostrov ohně a ledu', '🔥', 'Evropa', { bod: [-19, 64.9], dosah: 350 }, 'Na Islandu jsou sopky pod ledovci a horké prameny – teplou vodou z nich tam topí v domech.', 0],
  ['madagaskar', 'Najdi ostrov, kde žijí lemuři', '🐒', 'Afrika', { bod: [46.8, -19], dosah: 550 }, 'Madagaskar je čtvrtý největší ostrov světa. Lemuři žijí ve volné přírodě skoro jen tady – pár druhů lidé přivezli i na Komory.', 0],
  ['atacama', 'Najdi nejsušší poušť mimo Antarktidu', '🌵', 'Jižní Amerika', { bod: [-69.5, -24], dosah: 450 }, 'V poušti Atacama v Chile někde nepršelo stovky let. Vědci tam zkoušejí vozítka pro Mars.', 0],
  // Další úkoly (E043): Česko, slavné stavby a místa a příroda.
  ['praha', 'Najdi hlavní město Česka', '🏰', 'Evropa', { bod: [14.42, 50.087], dosah: 40 }, 'Praha leží na Vltavě a žije v ní přes milion lidí. Pražský hrad je největší starobylý hradní komplex na světě.', 1],
  ['brno', 'Najdi druhé největší město Česka', '🐊', 'Evropa', { bod: [16.608, 49.195], dosah: 30 }, 'V Brně stojí hrad Špilberk a na staré radnici visí brněnský drak – ve skutečnosti je to vycpaný krokodýl.', 0],
  ['pariz', 'Najdi město s Eiffelovou věží', '🗼', 'Evropa', { bod: [2.294, 48.858], dosah: 100 }, 'Paříž je hlavní město Francie. Eiffelova věž je vysoká 330 m a postavili ji v roce 1889.', 1],
  ['pyramidy', 'Najdi pyramidy v Gíze', '🔺', 'Afrika', { bod: [31.134, 29.979], dosah: 200 }, 'Velká pyramida v Gíze je stará přes 4 500 let a skoro 4 000 let byla nejvyšší stavbou na Zemi.', 1],
  ['zed', 'Najdi Velkou čínskou zeď', '🧱', 'Asie', { bod: [116.57, 40.43], dosah: 500 }, 'Velká čínská zeď je i se všemi odbočkami dlouhá přes 20 000 km. Stavěla se stovky let.', 1],
  ['lochness', 'Najdi jezero, kde prý žije příšera Nessie', '🦕', 'Evropa', { bod: [-4.45, 57.3], dosah: 150 }, 'Loch Ness ve Skotsku je hluboké 230 m. Příšeru Nessie ale ještě nikdo pořádně nevyfotil.', 0],
  ['grandcanyon', 'Najdi největší kaňon v USA', '🏜️', 'Severní Amerika', { bod: [-112.11, 36.1], dosah: 250 }, 'Grand Canyon vyhloubila řeka Colorado – je hluboký až 1,8 km a dlouhý 446 km.', 0],
  ['niagara', 'Najdi Niagarské vodopády', '💦', 'Severní Amerika', { bod: [-79.075, 43.08], dosah: 200 }, 'Niagarské vodopády leží na hranici USA a Kanady. Každou vteřinu jimi proteče skoro tolik vody, co je v olympijském bazénu.', 0],
  ['tokio', 'Najdi hlavní město Japonska', '🏙️', 'Asie', { bod: [139.69, 35.69], dosah: 150 }, 'V Tokiu a okolí žije přes 30 milionů lidí – víc než třikrát tolik co v celém Česku. Je to jedno z největších měst světa.', 0],
  ['machupicchu', 'Najdi ztracené město Inků v Andách', '🦙', 'Jižní Amerika', { bod: [-72.545, -13.163], dosah: 200 }, 'Machu Picchu postavili Inkové na horském hřebeni ve výšce 2 430 m. Svět ho znovu objevil až v roce 1911.', 0],
  ['galapagy', 'Najdi ostrovy obřích želv', '🐢', 'Jižní Amerika', { bod: [-90.5, -0.6], dosah: 400 }, 'Na Galapágách žijí obří želvy, které váží přes 200 kg a dožívají se přes 100 let. Ostrovy patří Ekvádoru.', 1],
  ['uluru', 'Najdi velkou červenou skálu uprostřed Austrálie', '🪨', 'Austrálie a Oceánie', { bod: [131.036, -25.345], dosah: 300 }, 'Uluru je posvátná skála původních obyvatel Austrálie. Při západu slunce svítí jako rozžhavená.', 0],
  ['havaj', 'Najdi sopečné ostrovy uprostřed Tichého oceánu', '🌺', 'Austrálie a Oceánie', { bod: [-155.5, 19.6], dosah: 600 }, 'Havajské ostrovy vznikly ze sopek. Sopka Mauna Kea je od mořského dna vyšší než Mount Everest.', 0],
];

const RAD = Math.PI / 180;
function km(a, b) {
  const d = Math.sin(((b[1] - a[1]) * RAD) / 2) ** 2 + Math.cos(a[1] * RAD) * Math.cos(b[1] * RAD) * Math.sin(((b[0] - a[0]) * RAD) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(d)));
}
// Vzdálenost bodu od cíle (0 = trefa).
// Dinosauří expedice (E038): stejná hra jako Hledačka, ale hledají se místa, kde našli slavné dinosaury.
export const UKOLY_DINO = [
  ['tyranosaurus', 'Najdi, kde našli kostru, podle které tyranosaura pojmenovali', '🦖', 'Severní Amerika', { bod: [-106.9, 47.6], dosah: 700 }, 'Kostru Tyrannosaura rexe objevil v roce 1902 Barnum Brown v Montaně v USA. Podle ní vědci v roce 1905 tyranosaura pojmenovali. Byl dlouhý přes 12 metrů.', 1],
  ['velociraptor', 'Najdi, kde našli velociraptora', '🦎', 'Asie', { bod: [103.7, 44.1], dosah: 700 }, 'Velociraptora našli v roce 1923 v poušti Gobi v Mongolsku. Byl velký asi jako krocan a měl peří.', 1],
  ['spinosaurus', 'Najdi, kde našli spinosaura s plachtou na zádech', '🐊', 'Afrika', { bod: [28.9, 28.35], dosah: 700 }, 'Spinosaura objevili v roce 1912 v egyptské oáze Bahríja. Lovil ryby a byl ještě delší než tyranosaurus.', 0],
  ['iguanodon', 'Najdi uhelný důl, kde našli 38 iguanodonů', '⛏️', 'Evropa', { bod: [3.73, 50.47], dosah: 400 }, 'V roce 1878 našli horníci v belgickém Bernissartu v uhelném dole kostry 38 iguanodonů najednou.', 0],
  ['archeopteryx', 'Najdi, kde našli praptáka archeopteryxe', '🪶', 'Evropa', { bod: [11.0, 48.89], dosah: 400 }, 'Archeopteryx – napůl dinosaurus, napůl pták – se našel v kamenolomech u Solnhofenu v Německu.', 0],
  ['stegosaurus', 'Najdi, kde našli stegosaura s deskami na zádech', '🦕', 'Severní Amerika', { bod: [-105.2, 38.5], dosah: 700 }, 'Stegosaura objevili v Coloradu v USA. Mozek měl prý velký jen jako vlašský ořech.', 1],
  ['argentinosaurus', 'Najdi, kde našli jednoho z největších dinosaurů', '🦕', 'Jižní Amerika', { bod: [-68.9, -38.95], dosah: 900 }, 'Argentinosaurus z argentinské Patagonie byl dlouhý přes 30 metrů – jako tři autobusy za sebou.', 0],
  ['burianosaurus', 'Najdi, kde našli prvního pojmenovaného dinosaura z Česka', '🇨🇿', 'Evropa', { bod: [15.27, 49.95], dosah: 150 }, 'Burianosaura našli u Kutné Hory. Je to první dinosaurus z Česka, který dostal vlastní jméno – pojmenovali ho po malíři Zdeňku Burianovi.', 1],
];

export function vzdalenostOdCile(cil, bod) {
  if (cil.sirka) {
    const [od, doo] = cil.sirka;
    if (bod[1] >= od && bod[1] <= doo) return 0;
    return Math.min(Math.abs(bod[1] - od), Math.abs(bod[1] - doo)) * 111;
  }
  const body = cil.cara ? hustaCara(cil.cara) : cil.body || [cil.bod];
  const nejbliz = Math.min(...body.map((b) => km(b, bod)));
  return Math.max(0, nejbliz - cil.dosah);
}
function hustaCara(cara) {
  const out = [];
  for (let i = 1; i < cara.length; i += 1) {
    for (let t = 0; t < 1; t += 0.1) out.push([cara[i - 1][0] + (cara[i][0] - cara[i - 1][0]) * t, cara[i - 1][1] + (cara[i][1] - cara[i - 1][1]) * t]);
  }
  out.push(cara.at(-1));
  return out;
}
const stredCile = (cil, bod) => (cil.bod ? cil.bod : cil.body ? cil.body.reduce((a, b) => (km(a, bod) <= km(b, bod) ? a : b)) : cil.cara ? cil.cara[Math.floor(cil.cara.length / 2)] : [bod[0], (cil.sirka[0] + cil.sirka[1]) / 2]);
const cislo = new Intl.NumberFormat('cs-CZ');
function zamichej(pole) {
  const a = [...pole];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

class Hledacka {
  /** api: { map, zapni(), vypni(), vek(), onKonec(body), zoomCeleZeme() } */
  constructor(api) {
    this.api = api;
    this.map = api.map;
    this.aktivni = false;
    this.panel = null;
    this.znacky = [];
  }

  // „Další kolo“ hraje stejnou sadu (dinosauři, zvířata, trojmezí) – volby si pamatuje. ukoly může být i funkce,
  // která vrátí { ukoly, nazev } – Hledačka zvířat tak má každé kolo jiné prostředí.
  start(volby = this.volby || {}) {
    this.volby = volby;
    const sada = typeof volby.ukoly === 'function' ? volby.ukoly() : volby;
    const { ukoly = UKOLY, nazev = '🔎 Hledačka' } = sada;
    this.ukonci(false);
    this.api.zapni?.();
    this.aktivni = true;
    this.nazev = nazev;
    const lehke = (this.api.vek?.() || '8-10') === '5-7';
    const lehkeUkoly = ukoly.filter((u) => u[6]);
    const pool = lehke && lehkeUkoly.length >= 3 ? lehkeUkoly : ukoly; // málo lehkých úkolů → hraje se se všemi
    this.ukoly = zamichej(pool).slice(0, KOLO).map(([id, ukol, ikona, svetadil, cil, fakt]) => ({ id, ukol, ikona, svetadil, cil, fakt, stav: null }));
    this.index = 0;
    this.body = 0;
    this.map.flyTo({ center: [15, 25], zoom: this.api.zoomCeleZeme?.() ?? 1.6, pitch: 0, bearing: 0, duration: 1200 });
    this.ukazUkol();
  }

  ukazUkol() {
    const u = this.ukoly[this.index];
    this.pokusy = 0;
    this.vyreseno = false;
    this.zprava = h('p', { class: 'kviz-zprava', 'aria-live': 'polite' }, 'Klepni na glóbus tam, kde si myslíš, že to je. Názvy jsou schované – můžeš otáčet a přibližovat.');
    this.tlacitka = h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.ukaz() }, 'Nevím – ukaž mi to'));
    this.vykresli(h('div', { class: 'kviz-ukol' }, h('span', { class: 'kviz-ikona', 'aria-hidden': 'true' }, u.ikona),
      h('div', {}, h('p', { class: 'nadtitul' }, `Úkol ${this.index + 1} z ${this.ukoly.length}`), h('h2', {}, u.ukol))), this.zprava, this.tlacitka);
    mluv(u.ukol);
  }

  vykresli(...obsah) {
    this.panel?.remove();
    this.panel = h('section', { class: 'panel info kviz hledacka-panel', 'aria-label': 'Hledačka' },
      h('button', { type: 'button', class: 'zavrit', 'aria-label': 'Ukončit hledačku', onclick: () => this.ukonci() }, '×'),
      h('div', { class: 'kviz-hlava' }, h('span', {}, this.nazev || '🔎 Hledačka'), h('span', { class: 'kviz-body' }, `★ ${this.body}`)),
      h('ol', { class: 'hledacka-seznam' }, ...this.ukoly.map((u, i) => h('li', { class: u.stav ? `hotovo-${u.stav}` : i === this.index ? 'ted' : '' },
        h('span', { 'aria-hidden': 'true' }, u.stav === 'ok' ? '✅' : u.stav === 'ukazano' ? '👀' : u.ikona), ` ${u.stav ? u.ukol.replace(/^Najdi,? /, '') : i === this.index ? u.ukol.replace(/^Najdi,? /, '') : '…'}`))),
      ...obsah);
    document.body.append(this.panel);
  }

  klik(e) {
    if (!this.aktivni || this.vyreseno) return;
    const u = this.ukoly[this.index];
    const bod = [e.lngLat.lng, e.lngLat.lat];
    const daleko = vzdalenostOdCile(u.cil, bod);
    this.pokusy += 1;
    if (daleko === 0) {
      u.stav = 'ok';
      this.body += this.pokusy <= 2 ? 2 : 1;
      zvuk('ok');
      return this.vyresit(u, bod, `✅ Našel jsi to${this.pokusy === 1 ? ' hned napoprvé' : ''}!`);
    }
    zvuk('chyba');
    const pocit = daleko < 500 ? '🔥 Horko! Jsi úplně blízko.' : daleko < 1500 ? '♨️ Teplo – už jsi blízko.' : daleko < 4000 ? '🌤️ Vlažno.' : '❄️ Zima – je to daleko.';
    const rada = this.pokusy >= 3 ? ` Nápověda: hledej – ${u.svetadil}.` : '';
    this.zprava.textContent = `${pocit} Chybí ještě asi ${cislo.format(Math.round(daleko / 50) * 50 || 50)} km.${rada}`;
    this.znacka(bod, '📍', 1200);
  }

  ukaz() {
    const u = this.ukoly[this.index];
    if (this.vyreseno) return;
    u.stav = 'ukazano';
    this.vyresit(u, null, `👀 Tady to je.`);
  }

  vyresit(u, bod, uvod) {
    this.vyreseno = true;
    const stred = stredCile(u.cil, bod || this.map.getCenter().toArray());
    this.znacka(stred, u.ikona);
    const posledni = this.index + 1 >= this.ukoly.length;
    this.zprava.textContent = `${uvod} ${u.fakt}`;
    mluv(`${uvod} ${u.fakt}`);
    this.tlacitka.replaceChildren(h('button', { type: 'button', class: 'tlacitko-start', onclick: () => (posledni ? this.konec() : this.dalsi()) }, posledni ? 'Ukázat výsledek' : 'Další úkol →'));
    this.panel.querySelector('.kviz-body').textContent = `★ ${this.body}`;
    const li = this.panel.querySelectorAll('.hledacka-seznam li')[this.index];
    if (li) li.className = `hotovo-${u.stav}`;
    this.map.flyTo({ center: stred, offset: posunNaMape(this.map), zoom: Math.max(this.map.getZoom(), u.cil.dosah && u.cil.dosah < 400 ? 4.2 : 2.6), duration: 1400 });
  }

  dalsi() {
    this.index += 1;
    this.ukazUkol();
  }

  znacka(bod, ikona, ms = 0) {
    const z = new Marker({ element: h('div', { class: 'trasa-znacka hledacka-znacka', 'aria-hidden': 'true' }, ikona) }).setLngLat(bod).addTo(this.map);
    this.znacky.push(z);
    if (ms) setTimeout(() => { z.remove(); this.znacky = this.znacky.filter((x) => x !== z); }, ms);
  }

  konec() {
    const nalezeno = this.ukoly.filter((u) => u.stav === 'ok').length;
    const max = this.ukoly.length * 2;
    if (nalezeno === this.ukoly.length) oslava();
    const text = nalezeno === this.ukoly.length ? 'Všechno jsi našel! Jsi skvělý průzkumník! 🎉' : nalezeno >= 3 ? 'Výborně, svět znáš!' : 'Dobrý začátek – zkus další kolo!';
    mluv(`Našel jsi ${nalezeno} z ${this.ukoly.length}. ${text}`);
    this.api.onKonec?.(this.body, nalezeno);
    this.vyreseno = true;
    this.vykresli(h('h2', {}, `Našel jsi ${nalezeno} z ${this.ukoly.length} · ★ ${this.body} z ${max}`), h('p', {}, text),
      h('div', { class: 'kviz-tlacitka' },
        h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.start() }, 'Další kolo'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.ukonci() }, 'Konec')));
  }

  ukonci(vypnout = true) {
    const bylo = this.aktivni;
    this.aktivni = false;
    for (const z of this.znacky) z.remove();
    this.znacky = [];
    this.panel?.remove();
    this.panel = null;
    if (vypnout && bylo) this.api.vypni?.();
  }
}

let instance = null;
export function hledacka(api) {
  instance ||= new Hledacka(api);
  instance.api = api;
  return instance;
}

// Hledačka zvířat (K104): pět zvířat z jednoho prostředí (prales, moře, hory…) – najdi, kde žijí. Cíl jsou všechna místa
// zvířete z vrstvy Zvířata světa (stačí trefit jedno), nápověda je text „kde žije“. Prostředí s aspoň pěti zvířaty.
export function ukolyZvirat(zvirataFc, prostredi) {
  const mista = new Map(); // jméno → { p, body }
  const podle = new Map(); // prostředí → Set jmen
  for (const f of zvirataFc?.features || []) {
    const p = f.properties;
    if (!mista.has(p.name)) mista.set(p.name, { p, body: [] });
    mista.get(p.name).body.push(f.geometry.coordinates);
    if (prostredi[p.biom]) (podle.get(p.biom) || podle.set(p.biom, new Set()).get(p.biom)).add(p.name);
  }
  const vhodne = [...podle.entries()].filter(([, jmena]) => jmena.size >= 5);
  if (!vhodne.length) return { ukoly: UKOLY };
  const [biom, jmena] = vhodne[Math.floor(Math.random() * vhodne.length)];
  const male = (t) => String(t).charAt(0).toLocaleLowerCase('cs') + String(t).slice(1);
  return {
    nazev: `🐾 Hledačka zvířat – ${prostredi[biom][1]}`,
    ukoly: [...jmena].map((n) => mista.get(n)).map(({ p, body }) => [`zvire-${p.zid || p.name}`, `Najdi, kde žije ${male(p.name)}`, p.ikona, male(p.zije || prostredi[biom][1]),
      { body, dosah: biom === 'more' ? 1500 : 1000 }, `${p.name}: ${p.zije}.`, ['🐾', '🐦'].includes(p.ikona) ? 0 : 1]),
  };
}

// Najdi trojmezí (K128): místa z vrstvy Trojmezí – kde se potkávají hranice tří států. U Česka stačí trefit 30 km,
// jinde 80 km; malí hledají jen trojmezí Česka.
export function ukolyTrojmezi(body) {
  const ukoly = (body || []).map(([nazev, bod, , popis, , stitek], i) => {
    const staty = String(stitek).split(' · ')[0];
    const cesko = /Česko/.test(staty);
    const kde = cesko ? 'Evropa – na hranici Česka' : bod[1] > 60 ? 'Evropa – daleko na severu' : bod[0] < -30 ? 'Jižní Amerika' : bod[0] > 60 ? 'Asie' : 'Evropa';
    return [`trojmezi-${i}`, `Najdi trojmezí: ${staty}`, '🔺', kde, { bod, dosah: cesko ? 30 : 80 }, `${nazev}: ${String(popis).split(/(?<=[.!?])\s/)[0]}`, cesko ? 1 : 0];
  });
  return { ukoly, nazev: '🔺 Najdi trojmezí' };
}
