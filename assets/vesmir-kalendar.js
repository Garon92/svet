// Vesmírný kalendář na rok dopředu: meteorické roje, zatmění Slunce a Měsíce, rovnodennosti a slunovraty,
// kdy jsou Mars, Jupiter a Saturn nejlépe vidět (opozice) – spočítané v zařízení (astronomy-engine) –
// a nejbližší starty raket (Launch Library 2, jen když je internet; výsledek si pamatuje hodinu).
import { h } from './dom.js?v=100a7c3a';
import { nactiAstronomy } from './nebe.js?v=100a7c3a';

const ROJE = [[0, 3, 'Kvadrantidy', 'až 100 meteorů za hodinu, ale je zima'], [3, 22, 'Lyridy', 'asi 20 meteorů za hodinu'],
  [4, 6, 'Éta Akvaridy', 'prach z Halleyovy komety, lépe vidět na jihu'], [7, 12, 'Perseidy', 'nejoblíbenější roj – teplé letní noci a až 100 meteorů za hodinu'],
  [9, 21, 'Orionidy', 'taky prach z Halleyovy komety'], [10, 17, 'Leonidy', 'rychlé meteory, jednou za 33 let i meteorický déšť'],
  [11, 14, 'Geminidy', 'nejbohatší roj roku – až 120 meteorů za hodinu']];
const PLANETY = [['Mars', 'Mars', '🔴'], ['Jupiter', 'Jupiter', '🟠'], ['Saturn', 'Saturn', '🪐']];
const KLIC = 'globus-starty';
const datum = (d) => d.toLocaleDateString('cs-CZ', { day: 'numeric', month: 'long', year: 'numeric' });

async function starty() {
  try {
    const ulozeno = JSON.parse(sessionStorage.getItem(KLIC) || 'null');
    if (ulozeno && Date.now() - ulozeno.cas < 3600_000) return ulozeno.data;
  } catch { /* soukromé okno */ }
  const r = await fetch('https://ll.thespacedevs.com/2.2.0/launch/upcoming/?limit=8&mode=list');
  if (!r.ok) throw new Error(`Launch Library ${r.status}`);
  const data = (await r.json()).results.map((x) => ({ nazev: x.name, kdy: x.net, kde: x.location, kdo: x.lsp_name }));
  try { sessionStorage.setItem(KLIC, JSON.stringify({ cas: Date.now(), data })); } catch { /* soukromé okno */ }
  return data;
}

export async function udalostiRoku(od = new Date()) {
  const A = await nactiAstronomy();
  const konec = new Date(od.getTime() + 365 * 86400000);
  const out = [];
  for (const rok of [od.getFullYear(), od.getFullYear() + 1]) {
    for (const [m, d, n, popis] of ROJE) out.push({ kdy: new Date(rok, m, d, 22), ikona: '☄️', nazev: `Meteorický roj ${n}`, popis });
    const s = A.Seasons(rok);
    out.push({ kdy: s.mar_equinox.date, ikona: '🌷', nazev: 'Jarní rovnodennost', popis: 'den a noc jsou stejně dlouhé, začíná jaro' },
      { kdy: s.jun_solstice.date, ikona: '☀️', nazev: 'Letní slunovrat', popis: 'nejdelší den roku' },
      { kdy: s.sep_equinox.date, ikona: '🍂', nazev: 'Podzimní rovnodennost', popis: 'den a noc jsou stejně dlouhé, začíná podzim' },
      { kdy: s.dec_solstice.date, ikona: '❄️', nazev: 'Zimní slunovrat', popis: 'nejkratší den roku' });
  }
  // Zatmění Měsíce a Slunce (u Slunce i jestli bude vidět z Prahy).
  let lun = A.SearchLunarEclipse(od);
  for (let i = 0; i < 4 && lun.peak.date < konec; i += 1) {
    const druh = { total: 'úplné', partial: 'částečné', penumbral: 'polostínové' }[lun.kind] || '';
    out.push({ kdy: lun.peak.date, ikona: '🌕', nazev: `Zatmění Měsíce (${druh})`, popis: lun.kind === 'penumbral' ? 'Měsíc jen trochu ztmavne' : 'Měsíc zčervená nebo z něj „ukousne“ zemský stín' });
    lun = A.NextLunarEclipse(lun.peak);
  }
  const praha = new A.Observer(50.08, 14.42, 250);
  let sol = A.SearchGlobalSolarEclipse(od);
  for (let i = 0; i < 4 && sol.peak.date < konec; i += 1) {
    const druh = { total: 'úplné', annular: 'prstencové', partial: 'částečné', hybrid: 'hybridní' }[sol.kind] || '';
    let uNas = '';
    try {
      const mistni = A.SearchLocalSolarEclipse(new Date(sol.peak.date.getTime() - 86400000), praha);
      if (Math.abs(mistni.peak.time.date - sol.peak.date) < 2 * 86400000 && mistni.peak.altitude > 0) uNas = ` – z Česka bude vidět (zakryje ${Math.round(mistni.obscuration * 100)} % Slunce)`;
    } catch { /* nevidět */ }
    out.push({ kdy: sol.peak.date, ikona: '🌑', nazev: `Zatmění Slunce (${druh})`, popis: `${uNas || 'z Česka nebude vidět'}. Do Slunce se nikdy nedívej bez speciálních brýlí!` });
    sol = A.NextGlobalSolarEclipse(sol.peak);
  }
  // Opozice: planeta je naproti Slunci – celou noc na obloze a nejjasnější.
  for (const [id, nazev, ikona] of PLANETY) {
    try {
      const t = A.SearchRelativeLongitude(A.Body[id], 0, od);
      if (t.date < konec) out.push({ kdy: t.date, ikona, nazev: `${nazev} nejlépe vidět`, popis: 'je naproti Slunci – svítí celou noc a je nejjasnější' });
    } catch { /* nic */ }
  }
  return out.filter((u) => u.kdy >= od && u.kdy < konec).sort((a, b) => a.kdy - b.kdy);
}

export async function otevriKalendar() {
  let d = document.getElementById('vesmirny-kalendar');
  if (!d) {
    d = h('dialog', { id: 'vesmirny-kalendar', class: 'dialog dialog-nastroj', 'aria-labelledby': 'vesmirny-kalendar-nadpis' });
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    document.body.append(d);
  }
  const obsah = h('div', { class: 'nastroj-obsah' }, h('p', {}, '⏳ Počítám…'));
  d.replaceChildren(
    h('div', { class: 'dialog-hlava' },
      h('div', {}, h('h2', { id: 'vesmirny-kalendar-nadpis' }, '📅 Vesmírný kalendář'), h('p', {}, 'Co se bude dít na obloze a ve vesmíru během příštího roku.')),
      h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))),
    obsah);
  if (!d.open) d.showModal();
  let udalosti = [];
  try {
    udalosti = await udalostiRoku();
  } catch (e) {
    console.warn('kalendář', e);
  }
  const rakety = h('div', { class: 'kalendar-rakety' }, h('h3', {}, '🚀 Nejbližší starty raket'), h('p', { class: 'poznamka' }, navigator.onLine ? 'Načítám…' : '📴 Starty raket potřebují internet.'));
  obsah.replaceChildren(
    h('ol', { class: 'kalendar' }, ...udalosti.map((u) => h('li', {},
      h('span', { class: 'kalendar-datum' }, datum(u.kdy)), h('span', { class: 'kalendar-ikona', 'aria-hidden': 'true' }, u.ikona),
      h('span', {}, h('strong', {}, u.nazev), h('small', {}, ` – ${u.popis}`))))),
    rakety);
  if (!navigator.onLine) return;
  try {
    const s = await starty();
    rakety.replaceChildren(h('h3', {}, '🚀 Nejbližší starty raket'), h('ul', { class: 'kalendar-starty' }, ...s.map((x) => h('li', {},
      h('strong', {}, x.nazev), h('small', {}, ` – ${new Date(x.kdy).toLocaleString('cs-CZ', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' })}${x.kde ? `, ${x.kde}` : ''}`)))),
    h('p', { class: 'poznamka' }, 'Zdroj: Launch Library 2 (The Space Devs). Termíny startů se často posouvají.'));
  } catch {
    rakety.querySelector('.poznamka').textContent = '🚀 Starty raket se teď nepodařilo načíst.';
  }
}
