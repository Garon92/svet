// Diktát (F074): hlas přečte název státu, města nebo řeky, dítě ho napíše a glóbus ukáže, co bylo dobře.
// Počítají se velká písmena i háčky a čárky – u chyby se zvýrazní písmena, která chybí nebo jsou jinak.
import { h } from './dom.js?v=c7aa6bba';
import { mluv, ztlum } from './hlas.js?v=c7aa6bba';
import { oslava, zvuk } from './efekty.js?v=c7aa6bba';

const SADY = {
  staty: ['🌍 Státy', ['Česko', 'Slovensko', 'Německo', 'Rakousko', 'Polsko', 'Maďarsko', 'Francie', 'Itálie', 'Španělsko', 'Řecko',
    'Švýcarsko', 'Chorvatsko', 'Norsko', 'Švédsko', 'Finsko', 'Dánsko', 'Rusko', 'Čína', 'Japonsko', 'Indie', 'Egypt', 'Austrálie',
    'Kanada', 'Brazílie', 'Mexiko', 'Island', 'Irsko', 'Turecko', 'Ukrajina', 'Belgie', 'Nizozemsko', 'Portugalsko', 'Rumunsko',
    'Bulharsko', 'Slovinsko', 'Argentina', 'Keňa', 'Peru', 'Thajsko', 'Mongolsko']],
  mesta: ['🏙️ Města', ['Praha', 'Brno', 'Ostrava', 'Plzeň', 'Olomouc', 'Liberec', 'České Budějovice', 'Hradec Králové', 'Ústí nad Labem',
    'Pardubice', 'Zlín', 'Jihlava', 'Karlovy Vary', 'Vídeň', 'Berlín', 'Paříž', 'Řím', 'Londýn', 'Varšava', 'Bratislava', 'Budapešť',
    'Madrid', 'Moskva', 'Peking', 'Tokio', 'Kodaň']],
  priroda: ['⛰️ Řeky a hory', ['Vltava', 'Labe', 'Morava', 'Odra', 'Ohře', 'Jizera', 'Sázava', 'Dunaj', 'Nil', 'Amazonka', 'Sněžka',
    'Krkonoše', 'Šumava', 'Jeseníky', 'Beskydy', 'Tatry', 'Alpy', 'Himálaj', 'Sahara', 'Lipno']],
};
const PISMENA = ['á', 'č', 'ď', 'é', 'ě', 'í', 'ň', 'ó', 'ř', 'š', 'ť', 'ú', 'ů', 'ý', 'ž'];
const KOLIK = 8;
const zamichej = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const bezHacku = (x) => x.normalize('NFD').replace(/\p{M}/gu, '');

// Která písmena správného slova chybí nebo jsou napsaná jinak (zarovnání jako u Levenshteinovy vzdálenosti).
export function chybnaPismena(spravne, napsane) {
  const a = [...spravne];
  const b = [...napsane];
  const d = a.map((_, i) => [i + 1]);
  d.unshift([...Array(b.length + 1).keys()]);
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  }
  const spatne = new Set();
  let i = a.length;
  let j = b.length;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && d[i][j] === d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)) {
      if (a[i - 1] !== b[j - 1]) spatne.add(i - 1);
      i -= 1;
      j -= 1;
    } else if (i > 0 && d[i][j] === d[i - 1][j] + 1) {
      spatne.add(i - 1);
      i -= 1;
    } else j -= 1;
  }
  return spatne;
}

// Co říct k napsanému slovu: [správně?, zpráva].
export function hodnoceni(spravne, napsane) {
  const t = napsane.replace(/\s+/g, ' ').trim();
  if (t === spravne) return [true, '✅ Správně!'];
  if (t.toLowerCase() === spravne.toLowerCase()) {
    return [false, / [a-zá-ž]/.test(spravne) ? '🔠 Skoro! Pozor na velká a malá písmena.' : '🔠 Skoro! Názvy států, měst, řek a hor začínají velkým písmenem.'];
  }
  if (bezHacku(t).toLowerCase() === bezHacku(spravne).toLowerCase()) return [false, '✏️ Skoro! Chybí nebo přebývá háček či čárka.'];
  return [false, `❌ Správně se píše: ${spravne}.`];
}

let dialog = null;
export function otevriDiktat({ onOdpoved, onKonec } = {}) {
  let sada = 'staty';
  let slova = [];
  let i = 0;
  let body = 0;
  if (!dialog) {
    dialog = h('dialog', { id: 'diktat', class: 'dialog dialog-nastroj', 'aria-labelledby': 'diktat-nadpis' });
    dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => ztlum());
    document.body.append(dialog);
  }
  const obsah = h('div', { class: 'nastroj-obsah' });
  dialog.replaceChildren(h('div', { class: 'dialog-hlava' },
    h('div', {}, h('h2', { id: 'diktat-nadpis' }, '✍️ Diktát'), h('p', {}, 'Poslechni si slovo a napiš ho. Pozor na háčky, čárky a velká písmena!')),
    h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))), obsah);

  const precti = () => mluv(`Napiš: ${slova[i]}.`);
  const novaHra = (s = sada) => {
    sada = s;
    slova = zamichej(SADY[sada][1]).slice(0, KOLIK);
    i = 0;
    body = 0;
    ukazSlovo();
  };
  const volbaSady = () => h('div', { class: 'diktat-sady', role: 'group', 'aria-label': 'Co budeš psát' }, ...Object.entries(SADY).map(([k, [nazev]]) => h('button', {
    type: 'button', class: `tlacitko-sekundarni${k === sada ? ' vybrana' : ''}`, 'aria-pressed': String(k === sada), onclick: () => novaHra(k),
  }, nazev)));

  function ukazSlovo() {
    if (i >= slova.length) return konec();
    const vstup = h('input', {
      type: 'text', class: 'diktat-vstup', lang: 'cs', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false',
      'aria-label': 'Sem napiš slovo', enterkeyhint: 'done',
    });
    const zprava = h('p', { class: 'kviz-zprava', 'aria-live': 'polite' });
    const ukazka = h('p', { class: 'diktat-ukazka', hidden: true });
    let velka = false;
    const pismena = h('div', { class: 'diktat-pismena', 'aria-label': 'Písmena s háčky a čárkami' });
    const kresliPismena = () => pismena.replaceChildren(h('button', { type: 'button', class: 'diktat-pismeno diktat-shift', 'aria-pressed': String(velka), 'aria-label': 'Velká písmena',
      onclick: () => { velka = !velka; kresliPismena(); } }, '⇧'), ...PISMENA.map((p) => {
      const z = velka ? p.toUpperCase() : p;
      return h('button', { type: 'button', class: 'diktat-pismeno', onclick: () => {
        vstup.setRangeText(z, vstup.selectionStart ?? vstup.value.length, vstup.selectionEnd ?? vstup.value.length, 'end');
        vstup.focus();
        if (velka) { velka = false; kresliPismena(); }
      } }, z);
    }));
    kresliPismena();
    const zkontroluj = h('button', { type: 'button', class: 'tlacitko-start' }, '✔ Zkontrolovat');
    const napoveda = h('button', { type: 'button', class: 'tlacitko-sekundarni' }, '💡 První písmeno');
    napoveda.addEventListener('click', () => {
      const s = slova[i];
      ukazka.hidden = false;
      ukazka.textContent = [...s].map((z, k) => (k === 0 || z === ' ' ? z : '_')).join(' ');
    });
    const hotovo = () => {
      if (zkontroluj.disabled || !vstup.value.trim()) { vstup.focus(); return; }
      const s = slova[i];
      const [ok, text] = hodnoceni(s, vstup.value);
      if (ok) body += 1;
      zvuk(ok ? 'ok' : 'chyba');
      onOdpoved?.(ok);
      zkontroluj.disabled = true;
      zkontroluj.hidden = true;
      napoveda.disabled = true;
      vstup.readOnly = true;
      zprava.textContent = text;
      if (!ok) {
        const spatne = chybnaPismena(s, vstup.value.replace(/\s+/g, ' ').trim());
        ukazka.hidden = false;
        ukazka.replaceChildren('Správně: ', ...[...s].map((z, k) => (spatne.has(k) ? h('mark', { class: 'diktat-chyba' }, z) : z)));
      } else ukazka.hidden = true;
      i += 1;
      const dal = h('button', { type: 'button', class: 'tlacitko-start', onclick: ukazSlovo }, i >= slova.length ? 'Výsledek ▶' : 'Další slovo ▶');
      zprava.after(h('div', { class: 'kviz-tlacitka' }, dal));
      dal.focus({ preventScroll: true });
      mluv(ok ? 'Správně!' : `Píše se ${s}.`, { docasne: true });
    };
    zkontroluj.addEventListener('click', hotovo);
    vstup.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); hotovo(); } });
    obsah.replaceChildren(volbaSady(), h('p', { class: 'nadtitul' }, `Slovo ${i + 1} z ${slova.length} · ★ ${body}`),
      h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-sekundarni diktat-poslech', onclick: precti }, '🔊 Poslechni si slovo'), napoveda),
      vstup, pismena, ukazka, h('div', { class: 'kviz-tlacitka' }, zkontroluj), zprava);
    vstup.focus({ preventScroll: true });
    precti();
  }

  function konec() {
    const hvezdy = body >= slova.length * 0.9 ? 3 : body >= slova.length * 0.6 ? 2 : body > 0 ? 1 : 0;
    if (hvezdy === 3) oslava();
    obsah.replaceChildren(volbaSady(), h('p', { class: 'kvizy3-vysledek' }, `${'★'.repeat(hvezdy)}${'☆'.repeat(3 - hvezdy)}`),
      h('p', {}, `${body} z ${slova.length} slov bez chyby.`),
      h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-start', onclick: () => novaHra() }, '↺ Psát znovu')));
    mluv(`${body} z ${slova.length} slov bez chyby.`, { docasne: true });
    onKonec?.(body, slova.length);
  }

  if (!dialog.open) dialog.showModal();
  novaHra();
  return { slovo: () => slova[i], dialog };
}
