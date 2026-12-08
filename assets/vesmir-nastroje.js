// Nástroje ve vesmíru: jak velká jsou tělesa vedle sebe, jak dlouho bychom kam letěli, lidé ve vesmíru (časová osa),
// vesmírný kvíz a výprava „Cesta světlem“ od Země až ke vzdáleným galaxiím. Načte se až při prvním použití.
import { h } from './dom.js?v=040ce876';
import { ctiSam, tlacitkoCti } from './hlas.js?v=040ce876';

const cislo = new Intl.NumberFormat('cs-CZ');

function dialog(id, nadpis, popis) {
  let d = document.getElementById(id);
  if (!d) {
    d = h('dialog', { id, class: 'dialog dialog-nastroj', 'aria-labelledby': `${id}-nadpis` },
      h('div', { class: 'dialog-hlava' },
        h('div', {}, h('h2', { id: `${id}-nadpis` }), h('p', { class: 'nastroj-popis' })),
        h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))),
      h('div', { class: 'nastroj-obsah' }));
    document.body.append(d);
  }
  d.querySelector('h2').textContent = nadpis;
  d.querySelector('.nastroj-popis').textContent = popis || '';
  if (!d.open) d.showModal();
  return d.querySelector('.nastroj-obsah');
}

// ------------------------------------------------------------------ jak velké to je?
const VELIKOSTI = [
  { nazev: 'Země a sousedé', text: 'Měsíc je asi čtvrtina Země, Mars polovina.', telesa: [['Země', 12_742, '#4f86d8'], ['Mars', 6_779, '#c96a3c'], ['Měsíc', 3_474, '#c8c8c8'], ['Merkur', 4_879, '#a9a29a']] },
  { nazev: 'Planety', text: 'Do Jupiteru by se vešlo přes 1 300 Zemí.', telesa: [['Jupiter', 139_820, '#d8b48c'], ['Saturn', 116_460, '#e3cf98'], ['Uran', 50_724, '#9fd8e0'], ['Neptun', 49_244, '#4b70dd'], ['Země', 12_742, '#4f86d8'], ['Venuše', 12_104, '#e8cf9a'], ['Mars', 6_779, '#c96a3c']] },
  { nazev: 'Slunce', text: 'Slunce je 109× širší než Země – vešel by se do něj víc než milion Zemí.', telesa: [['Slunce', 1_392_700, '#ffcc4d'], ['Jupiter', 139_820, '#d8b48c'], ['Země', 12_742, '#4f86d8']] },
  { nazev: 'Obří hvězdy', text: 'Kdyby Betelgeuze stála místo Slunce, sahala by až za pás planetek – skoro k Jupiteru. Slunce je vedle ní jen tečka.', telesa: [['Betelgeuze', 1_060_000_000, '#ff9466'], ['Antares', 950_000_000, '#ff8a5a'], ['Rigel', 110_000_000, '#a8bfff'], ['Aldebaran', 61_000_000, '#ffc283'], ['Arktur', 35_000_000, '#ffc283'], ['Slunce', 1_392_700, '#ffcc4d']] },
];

function kresliVelikosti(platno, krok) {
  const dpr = Math.min(2, devicePixelRatio || 1);
  const w = platno.clientWidth;
  const vys = platno.clientHeight;
  platno.width = w * dpr;
  platno.height = vys * dpr;
  const g = platno.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = '#02040b';
  g.fillRect(0, 0, w, vys);
  const telesa = krok.telesa;
  const nejvetsi = telesa[0][1];
  const obri = nejvetsi / telesa.at(-1)[1] > 60;
  // Velký rozdíl: největší těleso jako obří oblouk zespodu, ostatní vedle něj v řadě.
  const meritko = obri ? (vys * 2.2) / nejvetsi : (Math.min(vys * 0.62, (w * 0.9) / telesa.reduce((s, t) => s + t[1], 0) * telesa[0][1]) / nejvetsi);
  let x = obri ? w * 0.08 : (w - telesa.reduce((s, t) => s + t[1] * meritko + 14, 0)) / 2;
  telesa.forEach(([nazev, prumer, barva], i) => {
    const r = Math.max(1.2, (prumer * meritko) / 2);
    let cx;
    let cy;
    if (obri && i === 0) {
      cx = w * 0.5;
      cy = vys + r - vys * 0.42;
    } else {
      cx = x + r;
      cy = obri ? vys * 0.24 : vys * 0.5;
      x += r * 2 + 14;
    }
    const gr = g.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
    gr.addColorStop(0, '#ffffff');
    gr.addColorStop(0.25, barva);
    gr.addColorStop(1, barva);
    g.fillStyle = gr;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.fill();
    g.font = '600 13px system-ui, -apple-system, "Segoe UI", sans-serif';
    g.textAlign = 'center';
    g.fillStyle = '#e8eef8';
    const ty = obri && i === 0 ? vys * 0.64 : cy + r + 16;
    g.fillText(r < 2 ? `${nazev} (tečka)` : nazev, cx, Math.min(vys - 6, ty));
  });
}

function velikosti() {
  const obsah = dialog('nastroj-velikosti', '📏 Jak velké to je?', 'Tělesa vedle sebe ve stejném měřítku – vzdálenosti mezi nimi jsou ve skutečnosti obrovské.');
  const platno = h('canvas', { class: 'velikosti-platno', role: 'img', 'aria-label': 'Porovnání velikostí' });
  const text = h('p', { class: 'dejiny-text' });
  const tlacitka = h('div', { class: 'dejiny-ery', role: 'radiogroup', 'aria-label': 'Co porovnat' });
  const ukaz = (i) => {
    for (const [j, b] of [...tlacitka.children].entries()) b.setAttribute('aria-checked', String(i === j));
    text.replaceChildren(VELIKOSTI[i].text, ' ', tlacitkoCti(() => text, 'Přečíst'));
    requestAnimationFrame(() => kresliVelikosti(platno, VELIKOSTI[i]));
    ctiSam(null, { prvek: text, uvod: VELIKOSTI[i].nazev, zpozdeni: 300 });
  };
  tlacitka.append(...VELIKOSTI.map((k, i) => h('button', { type: 'button', role: 'radio', class: 'dejiny-era', onclick: () => ukaz(i) }, k.nazev)));
  obsah.replaceChildren(tlacitka, platno, text);
  ukaz(0);
}

// ------------------------------------------------------------------ jak dlouho bychom letěli?
const CILE = [['🌙 K Měsíci', 384_400], ['🔴 K Marsu (když je nejblíž)', 55_000_000], ['☀️ Ke Slunci', 149_600_000], ['🔵 K Neptunu', 4_500_000_000], ['⭐ K Proximě, nejbližší hvězdě po Slunci', 40_100_000_000_000]];
const STROJE = [['🚶', 'pěšky', 5], ['🚗', 'autem', 100], ['✈️', 'letadlem', 900], ['🚀', 'rychlou sondou', 58_000], ['💡', 'světlem', 1_079_252_849]];

export function doba(hodin) {
  const tvar = (n, j, d, m) => (!Number.isInteger(n) ? d : n === 1 ? j : n >= 2 && n <= 4 ? d : m);
  if (hodin < 1 / 60) {
    const s = Math.max(1, Math.round(hodin * 3600 * 10) / 10);
    return `${String(s).replace('.', ',')} ${tvar(s, 'sekunda', 'sekundy', 'sekund')}`;
  }
  if (hodin < 1) return `${Math.round(hodin * 60)} ${tvar(Math.round(hodin * 60), 'minuta', 'minuty', 'minut')}`;
  if (hodin < 48) return `${Math.round(hodin)} ${tvar(Math.round(hodin), 'hodina', 'hodiny', 'hodin')}`;
  const dni = hodin / 24;
  if (dni < 60) return `${Math.round(dni)} ${tvar(Math.round(dni), 'den', 'dny', 'dní')}`;
  const let_ = dni / 365.25;
  if (let_ < 2) return `${Math.round(dni / 30.4)} ${tvar(Math.round(dni / 30.4), 'měsíc', 'měsíce', 'měsíců')}`;
  if (let_ < 1000) return `${cislo.format(Math.round(let_))} ${tvar(Math.round(let_), 'rok', 'roky', 'let')}`;
  if (let_ < 1e6) {
    const t = Math.round(let_ / 1000);
    return `${cislo.format(t)} ${tvar(t, 'tisíc', 'tisíce', 'tisíc')} let`;
  }
  const m = Math.round(let_ / 1e6);
  return `${cislo.format(m)} ${tvar(m, 'milion', 'miliony', 'milionů')} let`;
}

function cesta() {
  const obsah = dialog('nastroj-cesta', '🚀 Jak dlouho bychom letěli?', 'Kdybychom jeli bez zastávky a pořád stejně rychle. Světlo je nejrychlejší – rychlejší nic není.');
  obsah.replaceChildren(h('div', { class: 'cesta-tabulka-obal' }, h('table', { class: 'cesta-tabulka' },
    h('thead', {}, h('tr', {}, h('th', {}, ''), ...STROJE.map(([ikona, nazev]) => h('th', { scope: 'col' }, h('span', { 'aria-hidden': 'true' }, ikona), h('small', {}, nazev))))),
    h('tbody', {}, ...CILE.map(([cil, km]) => h('tr', {}, h('th', { scope: 'row' }, cil), ...STROJE.map(([, , rychlost]) => h('td', {}, doba(km / rychlost)))))))),
  h('p', { class: 'poznamka' }, 'Pěšky 5 km/h, auto 100 km/h, letadlo 900 km/h, rychlá sonda asi 58 000 km/h (tak rychle odletěla od Země sonda New Horizons), světlo skoro 1,1 miliardy km/h.'));
}

// ------------------------------------------------------------------ lidé ve vesmíru
const OSA = [
  [1957, '🛰️', 'Sputnik 1 – první umělá družice Země (Sovětský svaz). Ještě ten rok letěla fenka Lajka – první zvíře na oběžné dráze.'],
  [1961, '🧑‍🚀', 'Jurij Gagarin – první člověk ve vesmíru. Obletěl Zemi za 108 minut.'],
  [1963, '👩‍🚀', 'Valentina Těreškovová – první žena ve vesmíru.'],
  [1965, '🧑‍🚀', 'Alexej Leonov – první výstup do volného prostoru, jen na laně u lodi.'],
  [1969, '🌕', 'Apollo 11 – Neil Armstrong a Buzz Aldrin jako první lidé chodí po Měsíci.'],
  [1977, '🛰️', 'Startují sondy Voyager 1 a 2 – dnes jsou nejdál ze všech lidských výtvorů.'],
  [1978, '🇨🇿', 'Vladimír Remek – první Čechoslovák ve vesmíru. Byl prvním člověkem ve vesmíru, který nebyl ze Sovětského svazu ani z USA.'],
  [1981, '🚀', 'První let raketoplánu Columbia – vesmírné lodi, která přistávala jako letadlo.'],
  [1990, '🔭', 'Hubbleův vesmírný dalekohled – fotí vesmír z oběžné dráhy, bez rušení vzduchem.'],
  [1998, '🛰️', 'Začala stavba Mezinárodní vesmírné stanice ISS. Od roku 2000 na ní pořád žijí lidé.'],
  [2012, '🤖', 'Vozítko Curiosity přistálo na Marsu.'],
  [2015, '🪐', 'Sonda New Horizons vyfotila zblízka Pluto.'],
  [2019, '🌑', 'Čínská sonda Čchang-e 4 jako první přistála na odvrácené straně Měsíce.'],
  [2021, '🚁', 'Vrtulníček Ingenuity – první řízený let s motorem na jiné planetě (na Marsu, s vozítkem Perseverance).'],
  [2022, '✨', 'Vesmírný dalekohled Jamese Webba poslal první snímky – vidí nejvzdálenější galaxie.'],
  [2022, '🇨🇿', 'Aleš Svoboda vybrán mezi astronauty Evropské kosmické agentury.'],
  [2026, '🌕', 'Artemis II: čtyři astronauti obletěli Měsíc – po 53 letech zase lidé u Měsíce a dál od Země než kdokoli předtím.'],
  [2026, '☿️', 'Sonda BepiColombo začala obíhat Merkur.'],
];

function lide() {
  const obsah = dialog('nastroj-lide', '🧑‍🚀 Lidé ve vesmíru', 'Od první družice po dalekohled, který vidí nejdál.');
  obsah.replaceChildren(h('ol', { class: 'casova-osa' }, ...OSA.map(([rok, ikona, text]) => {
    const p = h('p', {}, text);
    return h('li', {}, h('span', { class: 'casova-osa-rok' }, String(rok)), h('span', { class: 'casova-osa-ikona', 'aria-hidden': 'true' }, ikona), p);
  })));
}

// ------------------------------------------------------------------ vesmírný kvíz
const OTAZKY = [
  ['Která planeta je největší?', ['Jupiter', 'Saturn', 'Země', 'Neptun'], 'Jupiter – vešlo by se do něj přes 1 300 Zemí.'],
  ['Jak dlouho letí světlo ze Slunce k Zemi?', ['8 minut', '1 sekundu', '1 den', '1 rok'], 'Asi 8 minut – Slunce vidíš, jak vypadalo před 8 minutami.'],
  ['Která hvězda je nám nejblíž (kromě Slunce)?', ['Proxima Centauri', 'Sirius', 'Polárka', 'Betelgeuze'], 'Proxima Centauri – světlo z ní letí přes 4 roky.'],
  ['Jak se jmenuje naše Galaxie?', ['Mléčná dráha', 'Andromeda', 'Vír', 'Sombrero'], 'Mléčná dráha – na noční obloze je vidět jako mléčný pruh.'],
  ['Která planeta má největší prstence?', ['Saturn', 'Mars', 'Venuše', 'Merkur'], 'Saturn – jeho prstence jsou z ledu a kamení.'],
  ['Kdo byl první člověk ve vesmíru?', ['Jurij Gagarin', 'Neil Armstrong', 'Vladimír Remek', 'Buzz Aldrin'], 'Jurij Gagarin v roce 1961.'],
  ['Kdo jako první chodil po Měsíci?', ['Neil Armstrong', 'Jurij Gagarin', 'Vladimír Remek', 'Valentina Těreškovová'], 'Neil Armstrong v roce 1969 (s ním Buzz Aldrin).'],
  ['Která planeta je nejteplejší?', ['Venuše', 'Merkur', 'Mars', 'Jupiter'], 'Venuše – hustý vzduch drží teplo jako skleník, i když je dál od Slunce než Merkur.'],
  ['Jak se jmenuje nejbližší velká galaxie kromě naší Mléčné dráhy?', ['Andromeda', 'Mléčná dráha', 'Orion', 'Plejády'], 'Andromeda – světlo z ní letí 2,5 milionu let.'],
  ['Co je Slunce?', ['hvězda', 'planeta', 'měsíc', 'kometa'], 'Slunce je hvězda – úplně obyčejná, jen je nám nejblíž.'],
  ['Kolik planet má Sluneční soustava?', ['8', '9', '7', '12'], 'Osm – Pluto je od roku 2006 trpasličí planeta.'],
  ['Která planeta je rudá?', ['Mars', 'Jupiter', 'Neptun', 'Venuše'], 'Mars – rezavou barvu mu dává prach s oxidy železa.'],
  ['Kdy se k nám vrátí Halleyova kometa?', ['v roce 2061', 'v roce 2030', 'v roce 2100', 'v roce 3000'], 'V roce 2061 – vrací se každých 76 let.'],
  ['Kdo byl první Čechoslovák ve vesmíru?', ['Vladimír Remek', 'Aleš Svoboda', 'Karel Čapek', 'Jan Žižka'], 'Vladimír Remek v roce 1978.'],
  ['Za jak dlouho oběhne Země kolem Slunce?', ['za rok', 'za den', 'za měsíc', 'za 100 let'], 'Za rok. Roční období se střídají proto, že je zemská osa nakloněná.'],
  ['Který měsíc je největší ve Sluneční soustavě?', ['Ganymed', 'náš Měsíc', 'Titan', 'Io'], 'Ganymed u Jupiteru – je větší než planeta Merkur.'],
];
const zamichej = (pole) => pole.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);

function kviz(api) {
  const obsah = dialog('nastroj-kviz', '🎯 Vesmírný kvíz', 'Šest otázek o planetách, hvězdách a lidech ve vesmíru.');
  const otazky = zamichej(OTAZKY).slice(0, 6);
  let i = 0;
  let body = 0;
  const dalsi = () => {
    if (i >= otazky.length) {
      obsah.replaceChildren(h('p', { class: 'kviz-otazka' }, `Hotovo! ${body} z ${otazky.length} správně ${body === otazky.length ? '🏆' : body >= 4 ? '🌟' : '🚀'}`),
        h('div', { class: 'info-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-start', onclick: () => kviz(api) }, '↺ Hrát znovu')));
      if (body === otazky.length) api?.pas?.hra?.('vesmirny-kviz');
      ctiSam(`Hotovo! ${body} z ${otazky.length} správně.`, { zpozdeni: 300 });
      return;
    }
    const [otazka, moznosti, vysvetleni] = otazky[i];
    const zprava = h('p', { class: 'kviz-zprava', 'aria-live': 'polite' });
    const volby = h('div', { class: 'kviz-volby' }, ...zamichej(moznosti).map((m) => h('button', {
      type: 'button', class: 'kviz-volba', 'data-spravna': m === moznosti[0],
      onclick: (e) => {
        if (volby.dataset.hotovo) return;
        volby.dataset.hotovo = '1';
        const spravne = m === moznosti[0];
        if (spravne) body += 1;
        e.currentTarget.classList.add(spravne ? 'spravne' : 'spatne');
        for (const b of volby.children) if (b.hasAttribute('data-spravna')) b.classList.add('spravne');
        zprava.replaceChildren(spravne ? '✅ Správně! ' : '❌ Ne tak docela. ', vysvetleni);
        ctiSam(`${spravne ? 'Správně.' : 'Ne tak docela.'} ${vysvetleni}`, { zpozdeni: 200 });
        i += 1;
        obsah.append(h('div', { class: 'info-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-hlavni', onclick: dalsi }, i < otazky.length ? 'Další otázka ▶' : 'Výsledek')));
      },
    }, m)));
    obsah.replaceChildren(h('p', { class: 'poznamka' }, `Otázka ${i + 1} z ${otazky.length}`), h('p', { class: 'kviz-otazka' }, otazka), volby, zprava);
    ctiSam(otazka, { zpozdeni: 300 });
  };
  dalsi();
}

// ------------------------------------------------------------------ cesta světlem
const CESTA = [
  ['Jsme u Země. Světlo je nejrychlejší věc ve vesmíru – za jednu sekundu by oběhlo Zemi sedmkrát.', (v) => v.naStupen('mesic')],
  ['K Měsíci letí světlo jen jednu a čtvrt sekundy.', (v) => v.vyber('mesic')],
  ['Ke Slunci letí světlo 8 minut. Slunce tedy vidíš, jak vypadalo před 8 minutami.', (v) => v.vyber('slunce')],
  ['K Neptunu, poslední planetě, letí světlo přes 4 hodiny.', (v) => v.vyber('neptun')],
  ['K sondě Voyager 1, nejvzdálenějšímu lidskému výtvoru, letí rádiový signál skoro celý den.', (v) => v.vyber('voyager1')],
  ['K Proximě, nejbližší hvězdě po Slunci, letí světlo přes 4 roky.', (v) => v.ukazObjekt('Proxima Centauri')],
  ['Většina hvězd, které vidíš v noci, je desítky až stovky světelných let daleko – vidíš je, jak vypadaly dávno předtím, než ses narodil. Z jasného Siria k nám světlo letí asi 9 let.', (v) => v.naStupen('hvezdy')],
  ['Přes celou Mléčnou dráhu letí světlo 100 tisíc let.', (v) => v.naStupen('galaxie')],
  ['Z Andromedy k nám letí světlo 2,5 milionu let – vyrazilo, když na Zemi žili první pralidé.', (v) => v.ukazObjekt('Galaxie v Andromedě')],
  ['Z galaxie M87 letí světlo 54 milionů let – vyrazilo asi 12 milionů let po vyhynutí dinosaurů.', (v) => v.ukazObjekt('Galaxie M87 s černou dírou')],
];

function cestaSvetlem(api) {
  const v = api?.vesmir;
  if (!v) return;
  document.querySelector('.cesta-svetlem')?.remove();
  let i = 0;
  const text = h('p', { class: 'cesta-svetlem-text' });
  const dal = h('button', { type: 'button', class: 'tlacitko-hlavni' }, 'Dál ▶');
  const karta = h('div', { class: 'panel cesta-svetlem', role: 'dialog', 'aria-label': 'Cesta světlem' },
    h('div', { class: 'cesta-svetlem-hlava' }, h('strong', {}, '💡 Cesta světlem'), h('span', { class: 'cesta-svetlem-krok' }),
      h('button', { type: 'button', class: 'zavrit', 'aria-label': 'Ukončit cestu světlem', onclick: () => karta.remove() }, '×')),
    text, h('div', { class: 'info-tlacitka' }, dal));
  const krok = () => {
    const [t, akce] = CESTA[i];
    text.textContent = t;
    karta.querySelector('.cesta-svetlem-krok').textContent = `${i + 1} / ${CESTA.length}`;
    dal.textContent = i < CESTA.length - 1 ? 'Dál ▶' : 'Konec ✓';
    try { akce(v); } catch (e) { console.warn('cesta světlem', e); }
    ctiSam(t, { zpozdeni: 400 });
  };
  dal.addEventListener('click', () => {
    if (i >= CESTA.length - 1) {
      karta.remove();
      return;
    }
    i += 1;
    krok();
  });
  document.getElementById('vesmir').append(karta);
  krok();
}

/** id: velikosti | cesta | lide | kviz | svetlo; api: { vesmir, pas } */
export function otevriNastroj(id, api) {
  if (id === 'velikosti') velikosti();
  else if (id === 'cesta') cesta();
  else if (id === 'lide') lide();
  else if (id === 'kviz') kviz(api);
  else if (id === 'svetlo') cestaSvetlem(api);
}
