// Sbírka nálepek za hvězdy (E050): hvězdy z kvízů se neutrácejí – s každou další se odemkne nálepka se zajímavostí.
// Hvězdy: nejlepší výsledek v každém tématu kvízu na slepé mapě (až 3) a 1 za každý vyzkoušený rychlý kvíz.
export const NALEPKY = [
  [1, '🐧', 'Tučňák', 'Tučňáci žijí skoro jen na jižní polokouli, nejvíc kolem Antarktidy. Létat neumí, ale skvěle plavou.'],
  [3, '🦘', 'Klokan', 'Klokani žijí v Austrálii. Mládě nosí matka v kapse na břiše.'],
  [5, '🗼', 'Eiffelova věž', 'Eiffelova věž v Paříži měří asi 330 metrů. Postavili ji v roce 1889 na světovou výstavu.'],
  [8, '🐼', 'Panda velká', 'Panda velká žije jen v horách Číny a skoro celý den jí bambus.'],
  [12, '🗽', 'Socha Svobody', 'Socha Svobody v New Yorku byla dárek Francie Spojeným státům.'],
  [16, '🦁', 'Lev', 'Lvi žijí hlavně v afrických savanách ve smečkách – loví většinou lvice.'],
  [20, '🏔️', 'Mount Everest', 'Nejvyšší hora světa měří 8 849 metrů a leží v Himálaji na hranici Nepálu a Číny.'],
  [25, '🐋', 'Plejtvák obrovský', 'Největší zvíře, které kdy na Zemi žilo – je delší než autobus.'],
  [30, '🧱', 'Velká čínská zeď', 'Velká čínská zeď se táhne tisíce kilometrů přes hory a pouště severní Číny.'],
  [36, '🦒', 'Žirafa', 'Žirafa je nejvyšší zvíře světa – měří až 5,5 metru, a přece má v krku stejně obratlů jako člověk.'],
  [42, '🌋', 'Sopka', 'Na Zemi je asi 1 300 sopek, které by ještě mohly vybuchnout.'],
  [50, '🐊', 'Krokodýl', 'Krokodýli žijí na Zemi už od doby dinosaurů.'],
  [60, '🏛️', 'Koloseum', 'Římské Koloseum je staré skoro 2 000 let a zápasy v něm sledovalo až 50 000 diváků.'],
  [70, '🦅', 'Orel', 'Orel vidí kořist na kilometry daleko – mnohem ostřeji než člověk.'],
  [80, '🚀', 'Raketa', 'První člověk ve vesmíru byl Jurij Gagarin. Obletěl Zemi v roce 1961.'],
  [90, '🌍', 'Planeta Země', 'Země je jediná planeta, o které víme, že na ní žijí rostliny a zvířata.'],
  [100, '🏆', 'Zlatý glóbus', 'Sto hvězd z kvízů – jsi opravdový znalec světa!'],
];

const cti = (k) => { try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch { return {}; } };

// Hvězdy jako ve výsledku kvízu: podle poměru správných odpovědí (stopovačka má až 3 body za otázku, ∞ podle série).
export function hvezdyZaKvizy(rekordy = cti('globus-kviz-rekordy'), rychle = cti('globus-rychle-kvizy')) {
  const nej = {};
  for (const [klic, r] of Object.entries(rekordy)) {
    if (!(r?.z > 0)) continue;
    const casti = klic.split('|');
    let hv;
    if (casti.at(-1) === 'nekonecno') hv = r.body >= 15 ? 3 : r.body >= 7 ? 2 : r.body >= 3 ? 1 : 0;
    else {
      const p = r.body / (casti[1] === 'stopy' ? 3 * r.z : r.z);
      hv = p >= 0.9 ? 3 : p >= 0.6 ? 2 : p >= 0.3 ? 1 : 0;
    }
    nej[casti[0]] = Math.max(nej[casti[0]] || 0, hv);
  }
  return Object.values(nej).reduce((a, b) => a + b, 0) + Object.keys(rychle).length;
}

export function blokNalepek(h) {
  const hv = hvezdyZaKvizy();
  const dalsi = NALEPKY.find(([prah]) => hv < prah);
  const fakt = h('p', { class: 'poznamka nalepka-fakt', 'aria-live': 'polite' });
  return h('section', { class: 'pas-nalepky' },
    h('h3', {}, '🏷️ Nálepky za hvězdy', h('span', { class: 'pas-pocet' }, `${hv} ★`)),
    h('p', { class: 'poznamka' }, dalsi ? `Do další nálepky ti chybí ${dalsi[0] - hv} ★. Hvězdy sbíráš v kvízech na slepé mapě (až 3 za téma) a za každý nový rychlý kvíz.`
      : 'Máš všechny nálepky! 🏆'),
    h('div', { class: 'nalepky' }, ...NALEPKY.map(([prah, ikona, nazev, text]) => (hv >= prah
      ? h('button', { type: 'button', class: 'nalepka', title: nazev, 'aria-label': nazev, onclick: () => { fakt.textContent = `${ikona} ${nazev}: ${text}`; } }, ikona)
      : h('span', { class: 'nalepka zamcena', title: `Za ${prah} ★`, role: 'img', 'aria-label': `Zamčená nálepka – za ${prah} ${prah === 1 ? 'hvězdu' : prah <= 4 ? 'hvězdy' : 'hvězd'}` }, '🔒')))),
    fakt);
}
