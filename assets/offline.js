// Aplikace do zařízení a bez internetu: service worker, „Uložit do zařízení“ s výběrem částí a velikostí,
// kolik glóbus v zařízení zabírá, a co bez internetu jde a co ne (při výpadku i jedna jasná hláška).
import { $, h } from './dom.js?v=0cc72eca';
import { VELIKOST_OFFLINE } from './styl.js?v=0cc72eca';

const KLIC = 'globus-offline';
const KLIC_CASTI = 'globus-offline-casti';
const cislo = new Intl.NumberFormat('cs-CZ', { maximumFractionDigits: 1 });
// Volitelné části (mapy, data, kvízy a hry se ukládají vždy) – stejné dělení má sw.js i tools/verze.py.
const CASTI = [
  ['pravek', '🦖 Pravěk a dinosauři'],
  ['vesmir', '🪐 Planety a vesmír'],
  ['vlajky', '🏳️ Vlajky v kartách'],
];
const BEZ_INTERNETU = {
  jde: ['politická mapa a hledání', 'karty států a Česka', 'kvízy, hry a Souboj o mapu', 'výpravy, škola a pas', 'planety, vesmír a hvězdy (když jsou uložené)', 'pravěk a mapy minulosti'],
  nejde: ['satelit a podrobná mapa', 'fotky a Wikipedie', 'počasí, zemětřesení a ISS', 'rádia', 'dalekohled (fotky oblohy)'],
};

function cti(klic, vychozi) {
  try { return JSON.parse(localStorage.getItem(klic)) ?? vychozi; } catch { return vychozi; }
}
function zapis(klic, hodnota) {
  try { localStorage.setItem(klic, JSON.stringify(hodnota)); } catch { /* soukromé okno */ }
}
const vybraneCasti = () => cti(KLIC_CASTI, CASTI.map(([k]) => k));
const chceUlozit = () => cti(KLIC, 0) === 1;

/** @param {object} api – oznam(text, ms, klik), zobrazStav(text, ms), prepniNaPolitickou(), mapaPripravena (Promise), maMapu */
export function nastavOffline(api) {
  const tlacitko = $('#offline-ulozit');
  const info = $('#offline-info');
  const mb = (x) => `${cislo.format(x)} MB`;
  const velikost = () => {
    const v = VELIKOST_OFFLINE || {};
    return (v.zaklad || 0) + (v.data || 0) + vybraneCasti().reduce((s, k) => s + (v[k] || 0), 0);
  };
  const popisTlacitka = () => `📥 Uložit do zařízení${velikost() ? ` (asi ${mb(Math.round(velikost()))})` : ''}`;

  // Výběr částí a seznam „co bez internetu jde“ – nad tlačítkem Uložit.
  const vyber = h('details', { class: 'offline-casti' }, h('summary', {}, 'Co uložit'),
    h('p', { class: 'poznamka' }, `Mapy, data, kvízy a hry vždy (${mb(Math.round((VELIKOST_OFFLINE?.zaklad || 0) + (VELIKOST_OFFLINE?.data || 0)))}).`),
    ...CASTI.map(([k, nazev]) => h('label', { class: 'offline-cast' },
      h('input', {
        type: 'checkbox', checked: vybraneCasti().includes(k),
        onchange: (e) => {
          const casti = new Set(vybraneCasti());
          if (e.target.checked) casti.add(k); else casti.delete(k);
          zapis(KLIC_CASTI, [...casti]);
          if (!tlacitko.disabled) tlacitko.textContent = popisTlacitka();
        },
      }),
      ` ${nazev}${VELIKOST_OFFLINE?.[k] ? ` (${mb(VELIKOST_OFFLINE[k])})` : ''}`)));
  const coJde = h('details', { class: 'offline-co' }, h('summary', {}, 'Co bez internetu funguje?'),
    h('div', { class: 'offline-sloupce' },
      h('div', {}, h('strong', {}, '✓ Funguje'), h('ul', {}, ...BEZ_INTERNETU.jde.map((t) => h('li', {}, t)))),
      h('div', {}, h('strong', {}, '✗ Potřebuje internet'), h('ul', {}, ...BEZ_INTERNETU.nejde.map((t) => h('li', {}, t))))));
  tlacitko.before(vyber);
  info.after(coJde);
  tlacitko.textContent = popisTlacitka();

  // Kolik místa glóbus v zařízení zabírá (a jestli je úložiště trvalé).
  async function ukazUlozeni() {
    if (!navigator.storage?.estimate) return;
    try {
      const { usage } = await navigator.storage.estimate();
      const trvale = await navigator.storage.persisted?.();
      if (!usage) return;
      info.textContent = `V zařízení zabírá asi ${cislo.format(Math.max(1, Math.round(usage / 1e6)))} MB${trvale ? ' · trvale uložené' : ''}.`;
      info.hidden = false;
    } catch { /* prohlížeč neumí */ }
  }
  if (chceUlozit()) setTimeout(ukazUlozeni, 4000);

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    // Řídil už stránku service worker? Pak jeho výměna znamená novou verzi webu (při první návštěvě ne).
    const bylRidici = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').catch((e) => console.warn('service worker', e));
    navigator.serviceWorker.addEventListener('message', (e) => {
      if (e.data?.typ !== 'ulozeni') return;
      if (e.data.hotovo) {
        tlacitko.disabled = false;
        tlacitko.textContent = '✓ Uloženo – glóbus funguje i bez internetu';
        ukazUlozeni();
        if (!e.data.tise) api.oznam('📥 Glóbus je uložený v zařízení. Politická mapa, kvíz i výpravy půjdou i bez internetu.', 6000);
      } else if (!e.data.tise) tlacitko.textContent = `Ukládám… ${e.data.procent} %`;
    });
    // Kdo si glóbus uložil, tomu se po každé nové verzi webu uloží znovu (stáhne se jen to, co ještě chybí).
    const obnovUlozeni = async () => {
      if (!chceUlozit() || !navigator.onLine) return;
      const reg = await navigator.serviceWorker.ready;
      reg.active?.postMessage({ typ: 'ulozVse', tise: true, casti: vybraneCasti() });
    };
    obnovUlozeni();
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      obnovUlozeni();
      if (!bylRidici) return;
      api.oznam('✨ Je tu nová verze glóbu – klepni sem a načte se.', 30000, () => location.reload());
      // Tlačítko v liště zůstane, i když oznámení zmizí.
      if (!document.getElementById('nova-verze')) {
        document.querySelector('.logo div')?.append(h('button', { type: 'button', id: 'nova-verze', class: 'nova-verze', title: 'Načíst novou verzi glóbu', onclick: () => location.reload() }, '✨ Nová verze'));
      }
    });
  }
  tlacitko.addEventListener('click', async (e) => {
    // Tlačítko si vzít hned – po await už je e.currentTarget prázdné.
    const b = e.currentTarget;
    const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : null;
    if (!reg?.active) {
      api.oznam('Uložit do zařízení jde jen na webu garon92.github.io/svet.', 6000);
      return;
    }
    zapis(KLIC, 1);
    // Požádat o trvalé úložiště – prohlížeč pak uložený glóbus sám nesmaže, když dochází místo.
    navigator.storage?.persist?.().then(() => ukazUlozeni()).catch(() => {});
    b.disabled = true;
    b.textContent = 'Ukládám…';
    reg.active.postMessage({ typ: 'ulozVse', casti: vybraneCasti() });
  });

  // Bez internetu: politická mapa (je celá v zařízení) a jedna jasná hláška, co jde a co ne.
  function prepniOffline() {
    const offline = !navigator.onLine;
    document.body.classList.toggle('offline', offline);
    const nadpis = $('.logo h1');
    if (nadpis) nadpis.title = offline ? 'Bez internetu – běží verze uložená v zařízení' : '';
    if (!offline || !api.maMapu) return;
    api.prepniNaPolitickou();
    api.zobrazStav(`📡 Jsi bez internetu – ukazuji politickou mapu. Funguje: ${BEZ_INTERNETU.jde.slice(0, 3).join(', ')}. Nejde: ${BEZ_INTERNETU.nejde.slice(0, 3).join(', ')}.`, 9000);
  }
  addEventListener('offline', prepniOffline);
  addEventListener('online', () => {
    document.body.classList.remove('offline');
    api.zobrazStav('Jsi zase připojený k internetu.', 4000);
  });
  api.mapaPripravena.then(() => { if (!navigator.onLine) prepniOffline(); });
  return { ukazUlozeni };
}
