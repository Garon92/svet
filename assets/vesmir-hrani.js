// Vesmírné hraní a nástroje (druhá stovka): kolik bys vážil a kolik by ti bylo let na jiných planetách,
// jak daleko jsou sondy Voyager právě teď, kdo je teď ve vesmíru, deník pozorování oblohy, měřítko vesmíru
// (kdyby Slunce bylo míč), seřaď planety, proč je příliv a odliv, sluneční hodiny a vesmírné rekordy.
import { h, sTvarem } from './dom.js?v=45f535bc';
import { ctiSam, mluv, tlacitkoCti } from './hlas.js?v=45f535bc';
import { oslava, zvuk } from './efekty.js?v=45f535bc';

const cislo = new Intl.NumberFormat('cs-CZ', { maximumFractionDigits: 1 });
const cele = new Intl.NumberFormat('cs-CZ');
// „Právě teď je ve vesmíru 1 člověk“, „… jsou … 3 lidé“, „… je … 12 lidí“.
const veVesmiru = (n) => (n === 1 ? 'Právě teď je ve vesmíru 1 člověk' : n >= 2 && n <= 4 ? `Právě teď jsou ve vesmíru ${n} lidé` : `Právě teď je ve vesmíru ${n} lidí`);
// Věk v letech: „1 rok“, „3 roky“, „12 let“, s desetinnou čárkou „8,5 roku“.
const roku = (v) => { const x = Math.round(v * 10) / 10; return Number.isInteger(x) ? sTvarem(x, 'rok', 'roky', 'let') : `${cislo.format(x)} roku`; };

function dialog(id, nadpis, popis, ...obsah) {
  let d = document.getElementById(id);
  if (!d) {
    d = h('dialog', { id, class: 'dialog dialog-nastroj', 'aria-labelledby': `${id}-nadpis` });
    d.addEventListener('close', () => { clearInterval(d.casovac); cancelAnimationFrame(d.smycka); });
    document.body.append(d);
  }
  clearInterval(d.casovac);
  d.replaceChildren(
    h('div', { class: 'dialog-hlava' }, h('div', {}, h('h2', { id: `${id}-nadpis` }, nadpis), popis ? h('p', {}, popis) : null),
      h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))),
    h('div', { class: 'nastroj-obsah' }, ...obsah));
  if (!d.open) d.showModal();
  return d;
}

// ------------------------------------------------------------------ já ve vesmíru: váha a věk
// [těleso, ikona, gravitace vůči Zemi, oběh kolem Slunce v pozemských dnech]
export const TELESA_JA = [['Merkur', '🪨', 0.38, 87.97], ['Venuše', '🌕', 0.91, 224.7], ['Země', '🌍', 1, 365.25], ['Měsíc', '🌙', 0.165, null],
  ['Mars', '🔴', 0.38, 686.98], ['Jupiter', '🟠', 2.53, 4332.6], ['Saturn', '🪐', 1.07, 10759], ['Uran', '🔵', 0.89, 30687], ['Neptun', '🔷', 1.14, 60190],
  ['Pluto', '⚪', 0.063, 90560], ['Slunce', '☀️', 27.9, null]];

export function vahaNa(kg, gravitace) { return kg * gravitace; }
export function vekNa(narozeni, obeh, ted = new Date()) { return (ted - narozeni) / 86400000 / obeh; }

export function otevriJaVeVesmiru() {
  const vaha = h('input', { type: 'number', min: 5, max: 200, value: 30, class: 'tema-vyber', 'aria-label': 'Tvoje váha v kilogramech' });
  const narozeni = h('input', { type: 'date', class: 'tema-vyber', 'aria-label': 'Datum narození', value: `${new Date().getFullYear() - 8}-06-01` });
  const tabulka = h('table', { class: 'ja-vesmir' });
  const vykresli = () => {
    const kg = Math.max(1, Number(vaha.value) || 30);
    const nar = new Date(narozeni.value || Date.now());
    tabulka.replaceChildren(h('thead', {}, h('tr', {}, h('th', {}, 'Kde'), h('th', {}, '⚖️ Vážil(a) bys'), h('th', {}, '🎂 Bylo by ti'))),
      h('tbody', {}, ...TELESA_JA.map(([n, ik, g, obeh]) => {
        const vek = obeh ? vekNa(nar, obeh) : null;
        return h('tr', {}, h('th', {}, `${ik} ${n}`), h('td', {}, `${cislo.format(vahaNa(kg, g))} kg`),
          h('td', {}, vek == null ? '–' : vek >= 1 ? roku(vek) : `${cele.format(Math.round(vek * obeh))} dní (${cislo.format(vek)} roku)`));
      })));
  };
  vaha.addEventListener('input', vykresli);
  narozeni.addEventListener('input', vykresli);
  vykresli();
  dialog('ja-ve-vesmiru', '🧑‍🚀 Já ve vesmíru', 'Kolik bys vážil(a) a kolik by ti bylo let na jiných planetách?',
    h('div', { class: 'letovy-formular' }, h('label', {}, 'Vážím ', vaha, ' kg'), h('label', {}, 'Narodil(a) jsem se ', narozeni)),
    tabulka,
    h('p', { class: 'poznamka' }, 'Na Měsíci bys vyskočil(a) šestkrát výš, na Jupiteru bys skoro nevstal(a). Rok na Merkuru trvá 88 dní – narozeniny bys tam měl(a) čtyřikrát za náš rok! Datum narození se nikam neukládá.'));
}

// ------------------------------------------------------------------ Voyager živě
// Vzdálenost od Slunce k 1. 1. 2025 a rychlost (km/s) – pak se jen přičítá.
const VOYAGER = [['Voyager 1', 24.75e9, 16.95, 'Vypuštěn 1977. Jako první opustil bublinu slunečního větru (2012) a letí mezi hvězdami.'],
  ['Voyager 2', 20.85e9, 15.35, 'Vypuštěn 1977. Jediná sonda, která navštívila Uran a Neptun.']];
const T0 = Date.UTC(2025, 0, 1);
export const vzdalenostVoyageru = (i, t = Date.now()) => VOYAGER[i][1] + VOYAGER[i][2] * ((t - T0) / 1000);

export function otevriVoyager() {
  const radky = VOYAGER.map(([n, , , text]) => {
    const km = h('strong', { class: 'voyager-km' });
    const svetlo = h('small', {});
    return { el: h('div', { class: 'voyager' }, h('h3', {}, `🛰️ ${n}`), km, h('br'), svetlo, h('p', {}, text)), km, svetlo };
  });
  const obnov = () => radky.forEach((r, i) => {
    const km = vzdalenostVoyageru(i);
    r.km.textContent = `${cele.format(Math.round(km))} km od Slunce`;
    const hodin = km / 299792.458 / 3600;
    r.svetlo.textContent = `Zpráva od něj letí ${Math.floor(hodin)} h ${Math.round((hodin % 1) * 60)} min (rychlostí světla). Každou sekundu je o ${cele.format(Math.round(VOYAGER[i][2]))} km dál.`;
  });
  obnov();
  const d = dialog('voyager', '🛰️ Sondy Voyager právě teď', 'Nejvzdálenější lidmi vyrobené předměty.', ...radky.map((r) => r.el),
    h('p', { class: 'poznamka' }, 'Obě nesou zlatou desku se zvuky Země – pozdravy v 55 jazycích (i v češtině?) a hudbou. Kdyby je někdo našel, dozví se o nás.'));
  d.casovac = setInterval(obnov, 1000);
}

// ------------------------------------------------------------------ kdo je teď ve vesmíru
const KLIC_ASTRONAUTI = 'globus-astronauti';
export async function astronautiTed() {
  try {
    const ulozeno = JSON.parse(sessionStorage.getItem(KLIC_ASTRONAUTI) || 'null');
    if (ulozeno && Date.now() - ulozeno.cas < 6 * 3600_000) return ulozeno.data;
  } catch { /* soukromé okno */ }
  const r = await fetch('https://ll.thespacedevs.com/2.2.0/astronaut/?in_space=true&limit=30&mode=list');
  if (!r.ok) throw new Error(`Launch Library ${r.status}`);
  const data = (await r.json()).results.map((a) => ({ jmeno: a.name, agentura: a.agency?.abbrev || a.agency?.name || '', narodnost: a.nationality || '' }));
  try { sessionStorage.setItem(KLIC_ASTRONAUTI, JSON.stringify({ cas: Date.now(), data })); } catch { /* soukromé okno */ }
  return data;
}
export async function otevriAstronauty() {
  const seznam = h('ul', { class: 'astronauti' }, h('li', {}, navigator.onLine ? '⏳ Zjišťuji…' : '📴 Potřebuje internet.'));
  dialog('astronauti', '🧑‍🚀 Kdo je teď ve vesmíru', 'Lidé, kteří jsou právě teď na oběžné dráze – na stanici ISS a na čínské Tchien-kung.', seznam,
    h('p', { class: 'poznamka' }, 'Zdroj: Launch Library 2 (The Space Devs).'));
  if (!navigator.onLine) return;
  try {
    const a = await astronautiTed();
    seznam.replaceChildren(h('li', { class: 'astronauti-pocet' }, `${veVesmiru(a.length)}:`),
      ...a.map((x) => h('li', {}, h('strong', {}, x.jmeno), h('small', {}, ` – ${[x.narodnost, x.agentura].filter(Boolean).join(', ')}`))));
    ctiSam(`${veVesmiru(a.length)}.`, { zpozdeni: 300 });
  } catch {
    seznam.replaceChildren(h('li', {}, '😕 Teď se to nepodařilo zjistit – zkus to později.'));
  }
}

// ------------------------------------------------------------------ deník pozorování oblohy
const KLIC_POZOROVANI = 'globus-pozorovani';
const CO_VIDIM = [['🌙', 'Měsíc'], ['⭐', 'Jasná hvězda'], ['🪐', 'Planeta'], ['🛰️', 'ISS'], ['☄️', 'Meteor'], ['🌌', 'Mléčná dráha'], ['🌈', 'Něco jiného']];
const nactiPozorovani = () => { try { return JSON.parse(localStorage.getItem(KLIC_POZOROVANI) || '[]'); } catch { return []; } };
export function otevriPozorovani() {
  const seznam = h('ul', { class: 'pozorovani' });
  const poznamka = h('input', { type: 'text', maxlength: 80, class: 'denik-poznamka', placeholder: 'Co jsi viděl(a)? (třeba „jasná Venuše na západě“)', 'aria-label': 'Poznámka k pozorování' });
  let co = CO_VIDIM[0];
  const volby = h('div', { class: 'stitky' }, ...CO_VIDIM.map((x, i) => h('button', {
    type: 'button', class: `stitek${i === 0 ? ' aktivni' : ''}`, onclick: (e) => { co = x; for (const b of e.currentTarget.parentElement.children) b.classList.toggle('aktivni', b === e.currentTarget); },
  }, `${x[0]} ${x[1]}`)));
  const vykresli = () => {
    const p = nactiPozorovani();
    seznam.replaceChildren(...(p.length ? [...p].reverse().map((x) => h('li', {}, h('strong', {}, `${x.ikona} ${x.co}`), h('small', {}, ` – ${new Date(x.kdy).toLocaleString('cs-CZ', { day: 'numeric', month: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}`), x.pozn ? h('p', {}, x.pozn) : null))
      : [h('li', { class: 'poznamka' }, 'Zatím žádné pozorování. Večer se podívej na oblohu a zapiš, co uvidíš!')]));
  };
  vykresli();
  dialog('pozorovani', '🔭 Můj deník pozorování', 'Co jsi viděl(a) na noční obloze – zůstane jen v tomhle zařízení.',
    volby, h('div', { class: 'rodice-radek' }, poznamka, h('button', {
      type: 'button', class: 'tlacitko-sekundarni', onclick: () => {
        const p = nactiPozorovani();
        p.push({ kdy: Date.now(), ikona: co[0], co: co[1], pozn: poznamka.value.trim().slice(0, 80) });
        try { localStorage.setItem(KLIC_POZOROVANI, JSON.stringify(p.slice(-100))); } catch { /* plné úložiště */ }
        poznamka.value = '';
        zvuk('ok');
        vykresli();
      },
    }, '✍️ Zapsat')), seznam);
}

// ------------------------------------------------------------------ měřítko vesmíru
// Slunce jako míč o průměru 22 cm: ostatní velikosti a vzdálenosti ve stejném měřítku.
const MERITKO = 0.22 / 1_392_700; // metrů na km
const PLANETY_M = [['Merkur', '🪨', 4879, 57.9e6], ['Venuše', '🌕', 12104, 108.2e6], ['Země', '🌍', 12742, 149.6e6], ['Mars', '🔴', 6779, 227.9e6],
  ['Jupiter', '🟠', 139820, 778.5e6], ['Saturn', '🪐', 116460, 1434e6], ['Uran', '🔵', 50724, 2871e6], ['Neptun', '🔷', 49244, 4495e6]];
const velikost = (m) => (m >= 0.01 ? `${cislo.format(m * 100)} cm` : `${cislo.format(m * 1000)} mm`);
const vzdal = (m) => (m >= 1000 ? `${cislo.format(m / 1000)} km` : `${cele.format(Math.round(m))} m`);
export function otevriMeritko() {
  dialog('meritko-vesmiru', '⚽ Kdyby Slunce bylo míč', 'Slunce zmenšíme na fotbalový míč (22 cm). Jak velké a jak daleko by byly planety?',
    h('table', { class: 'ja-vesmir' }, h('thead', {}, h('tr', {}, h('th', {}, 'Planeta'), h('th', {}, 'Velká jako'), h('th', {}, 'Od míče'))),
      h('tbody', {}, ...PLANETY_M.map(([n, ik, prumer, vzd]) => h('tr', {}, h('th', {}, `${ik} ${n}`), h('td', {}, velikost(prumer * MERITKO)), h('td', {}, vzdal(vzd * MERITKO)))))),
    h('p', {}, `🌍 Země by byla zrnko pepře 24 metrů od míče a Neptun 700 metrů daleko. A nejbližší hvězda Proxima? Kulička asi šestkrát menší než míč, ${cele.format(Math.round((4.0e13 * MERITKO) / 1000))} km daleko – to je skoro jako z Prahy do New Yorku!`),
    h('p', { class: 'poznamka' }, 'Vesmír je skoro celý prázdný – planety jsou maličké a strašně daleko od sebe.'));
}

// ------------------------------------------------------------------ seřaď planety od Slunce
const PORADI = ['Merkur', 'Venuše', 'Země', 'Mars', 'Jupiter', 'Saturn', 'Uran', 'Neptun'];
const IKONY_PL = { Merkur: '🪨', Venuše: '🌕', Země: '🌍', Mars: '🔴', Jupiter: '🟠', Saturn: '🪐', Uran: '🔵', Neptun: '🔷' };
export function otevriPoradiPlanet() {
  let dalsi = 0;
  const zamichane = [...PORADI].sort(() => Math.random() - 0.5);
  const rada = h('ol', { class: 'poradi-planet' });
  const zprava = h('p', { class: 'kviz-zprava', 'aria-live': 'polite' }, 'Klepej na planety od té, která je nejblíž Slunci.');
  const tlacitka = h('div', { class: 'stitky poradi-tlacitka' }, ...zamichane.map((p) => h('button', {
    type: 'button', class: 'stitek', onclick: (e) => {
      if (p === PORADI[dalsi]) {
        dalsi += 1;
        zvuk('ok');
        e.currentTarget.disabled = true;
        rada.append(h('li', {}, `${IKONY_PL[p]} ${p}`));
        if (dalsi === PORADI.length) {
          zprava.textContent = '🎉 Správně! Pamatuješ si to? „Moje Velká Zelená Máma Jí Smažené Uzené Nudle“ – první písmena planet.';
          oslava();
          mluv(zprava.textContent);
        } else zprava.textContent = `✅ ${p}! Která planeta je další?`;
      } else {
        zvuk('chyba');
        zprava.textContent = `❌ ${p} to není – zkus jinou.`;
      }
    },
  }, `${IKONY_PL[p]} ${p}`)));
  dialog('poradi-planet', '☀️ Seřaď planety', 'Od Slunce až k Neptunu.', h('p', { class: 'poradi-slunce' }, '☀️'), rada, tlacitka, zprava);
}

// ------------------------------------------------------------------ příliv a odliv
export function otevriPrilivOdliv() {
  const platno = h('canvas', { class: 'rocni-platno', role: 'img', 'aria-label': 'Měsíc obíhá Zemi a voda oceánu se natahuje k němu i na opačnou stranu' });
  const text = h('p', { class: 'dejiny-text' }, 'Měsíc přitahuje vodu v oceánech – na straně k Měsíci se voda „nafoukne“ a vznikne vlna přílivu. Druhá vlna je na opačné straně Země. Země se pod nimi za den otočí, a tak je skoro všude dvakrát denně příliv a dvakrát odliv.', ' ', tlacitkoCti(() => text, 'Přečíst'));
  const d = dialog('priliv-odliv', '🌊 Proč je příliv a odliv?', null, text, platno,
    h('p', { class: 'poznamka' }, 'Největší příliv na světě je v zálivu Fundy v Kanadě – voda tam stoupne až o 16 metrů!'));
  let uhel = 0;
  let posledni = performance.now();
  const kresli = (t) => {
    if (!d.open) return;
    uhel += ((t - posledni) / 6000) * Math.PI * 2;
    posledni = t;
    const w = platno.clientWidth || 500;
    const hh = platno.clientHeight || 260;
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (platno.width !== Math.round(w * dpr)) { platno.width = Math.round(w * dpr); platno.height = Math.round(hh * dpr); }
    const g = platno.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = '#05091a';
    g.fillRect(0, 0, w, hh);
    const cx = w / 2;
    const cy = hh / 2;
    const r = Math.min(w, hh) * 0.18;
    // Voda natažená k Měsíci (elipsa otočená ve směru Měsíce).
    g.save();
    g.translate(cx, cy);
    g.rotate(uhel);
    g.fillStyle = 'rgba(79, 179, 255, 0.55)';
    g.beginPath();
    g.ellipse(0, 0, r * 1.35, r * 1.05, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
    g.fillStyle = '#5ba84a';
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.fill();
    const mx = cx + Math.cos(uhel) * Math.min(w, hh) * 0.42;
    const my = cy + Math.sin(uhel) * Math.min(w, hh) * 0.42;
    g.fillStyle = '#d8d8d8';
    g.beginPath();
    g.arc(mx, my, r * 0.28, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#fff';
    g.font = '12px sans-serif';
    g.fillText('Měsíc', mx + r * 0.35, my);
    d.smycka = requestAnimationFrame(kresli);
  };
  d.smycka = requestAnimationFrame(kresli);
}

// ------------------------------------------------------------------ sluneční hodiny
// Stín hůlky podle polohy Slunce v Praze dnes (zjednodušený výpočet).
export function poziceSlunce(datum = new Date(), lat = 50.08, lng = 14.42) {
  const RAD = Math.PI / 180;
  const den = Math.floor((datum - new Date(datum.getFullYear(), 0, 0)) / 86400000);
  const dekl = 23.44 * Math.sin(((2 * Math.PI) / 365) * (den - 81)) * RAD;
  const hodinyUtc = datum.getUTCHours() + datum.getUTCMinutes() / 60;
  const hodUhel = (hodinyUtc + lng / 15 - 12) * 15 * RAD;
  const f = lat * RAD;
  const vyska = Math.asin(Math.sin(f) * Math.sin(dekl) + Math.cos(f) * Math.cos(dekl) * Math.cos(hodUhel));
  const azimut = Math.atan2(Math.sin(hodUhel), Math.cos(hodUhel) * Math.sin(f) - Math.tan(dekl) * Math.cos(f)) + Math.PI;
  return { vyska: vyska / RAD, azimut: azimut / RAD };
}
export function otevriSlunecniHodiny() {
  const platno = h('canvas', { class: 'rocni-platno', role: 'img', 'aria-label': 'Sluneční hodiny – stín hůlky během dne' });
  const posuvnik = h('input', { type: 'range', min: 5, max: 21, step: 0.25, value: Math.min(21, Math.max(5, new Date().getHours() + new Date().getMinutes() / 60)), 'aria-label': 'Hodina' });
  const popis = h('p', { class: 'rocni-fakta' });
  const kresli = () => {
    const hod = Number(posuvnik.value);
    const ted = new Date();
    const datum = new Date(ted.getFullYear(), ted.getMonth(), ted.getDate(), Math.floor(hod), Math.round((hod % 1) * 60));
    const { vyska, azimut } = poziceSlunce(datum);
    const w = platno.clientWidth || 500;
    const hh = platno.clientHeight || 260;
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (platno.width !== Math.round(w * dpr)) { platno.width = Math.round(w * dpr); platno.height = Math.round(hh * dpr); }
    const g = platno.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = vyska > 0 ? '#bfe3ff' : '#0b1424';
    g.fillRect(0, 0, w, hh);
    const cx = w / 2;
    const cy = hh * 0.6;
    g.fillStyle = '#9bd17a';
    g.beginPath();
    g.ellipse(cx, cy, w * 0.42, hh * 0.3, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#333';
    g.font = '12px sans-serif';
    for (let k = 6; k <= 18; k += 1) {
      const a = ((k - 12) * 15 * Math.PI) / 180;
      g.fillText(String(k), cx + Math.sin(a) * w * 0.38 - 6, cy - Math.cos(a) * hh * 0.26 + 4);
    }
    if (vyska > 0) {
      const delka = Math.min(4, 1 / Math.tan((Math.max(3, vyska) * Math.PI) / 180)) * hh * 0.12;
      const smer = ((azimut + 180) * Math.PI) / 180; // stín míří od Slunce
      g.strokeStyle = 'rgba(0,0,0,0.55)';
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.sin(smer) * delka * 1.6, cy - Math.cos(smer) * delka);
      g.stroke();
    }
    g.fillStyle = '#6b4630';
    g.fillRect(cx - 3, cy - hh * 0.22, 6, hh * 0.22);
    popis.textContent = vyska > 0 ? `🕐 ${Math.floor(hod)}:${String(Math.round((hod % 1) * 60)).padStart(2, '0')} – Slunce je ${Math.round(vyska)}° nad obzorem. Čím výš Slunce, tím kratší stín.`
      : `🌙 ${Math.floor(hod)}:${String(Math.round((hod % 1) * 60)).padStart(2, '0')} – Slunce je pod obzorem, sluneční hodiny teď neukazují nic.`;
  };
  posuvnik.addEventListener('input', kresli);
  dialog('slunecni-hodiny', '🕐 Sluneční hodiny', 'Stín hůlky se během dne otáčí a mění délku – podle něj lidé dřív poznali čas.', platno,
    h('div', { class: 'rocni-ovladani' }, h('span', {}, 'ráno'), posuvnik, h('span', {}, 'večer')), popis);
  kresli();
  requestAnimationFrame(kresli);
}

// ------------------------------------------------------------------ vesmírné rekordy
export const REKORDY_VESMIRU = [
  ['🏃', 'Nejrychlejší planeta', 'Merkur oběhne Slunce za 88 dní rychlostí 47 km za sekundu.'],
  ['🔥', 'Nejteplejší planeta', 'Venuše – 464 °C, víc než v troubě na pizzu. Hustá oblaka drží teplo jako peřina.'],
  ['🥶', 'Nejstudenější planeta', 'Uran – až −224 °C.'],
  ['🌋', 'Nejvyšší hora soustavy', 'Olympus Mons na Marsu – sopka vysoká asi 22 km, dvaapůlkrát víc než Everest.'],
  ['🌙', 'Nejvíc měsíců', 'Saturn – skoro 300 známých měsíců (v roce 2026 jich bylo 293), víc než všechny ostatní planety dohromady.'],
  ['🐢', 'Nejdelší den', 'Na Venuši trvá jedno otočení 243 pozemských dní – den je tam delší než rok!'],
  ['💨', 'Nejsilnější vítr', 'Na Neptunu fouká až 2 100 km/h.'],
  ['⭐', 'Jedna z největších známých hvězd', 'Stephenson 2-18 – kdyby byla místo Slunce, sahala by možná až za Saturn.'],
  ['🌌', 'Nejbližší velká galaxie', 'Andromeda – světlo z ní letí 2,5 milionu let. Je vidět i pouhým okem.'],
  ['🛰️', 'Nejvzdálenější sonda', 'Voyager 1 – přes 25 miliard km od Slunce.'],
  ['👩‍🚀', 'Lidé nejdál od Země', 'Čtyři astronauti lodi Orion při letu Artemis II kolem Měsíce v dubnu 2026 – 406 771 km od Země.'],
  ['🕳️', 'Nejbližší černá díra', 'Gaia BH1 – asi 1 560 světelných let od nás. Je neviditelná, prozradí ji jen hvězda, která kolem ní obíhá.'],
  ['🌍', 'Jediná planeta se životem', 'Země – zatím jediné místo ve vesmíru, kde víme o životě.'],
];
export function otevriRekordy() {
  const seznam = h('ul', { class: 'vesmir-rekordy' }, ...REKORDY_VESMIRU.map(([ik, n, t]) => h('li', {}, h('span', { class: 'kalendar-ikona', 'aria-hidden': 'true' }, ik),
    h('span', {}, h('strong', {}, n), h('br'), t))));
  dialog('vesmirne-rekordy', '🏆 Vesmírné rekordy', 'To nej… ze Sluneční soustavy a vesmíru.', seznam);
}
