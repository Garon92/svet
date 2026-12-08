// Plánovač cesty „Letíme do…“: vzdálenost a doba letu, časový posun, měna a pozdrav, počasí teď, podnebí
// v měsíci cesty a co si zabalit. Načte se až při prvním otevření (z app.js – otevriCestu, ukazCestu).
import { h } from './dom.js?v=f2a3ccba';
import { dobaCesty, oblouk, vzdalenost } from './mereni.js?v=f2a3ccba';
import { nactiPodnebi, pocasiTed, podnebiMesta, popisPocasi, typPodnebi } from './pocasi.js?v=f2a3ccba';
import { pozdravStatu } from './pozdravy.js?v=f2a3ccba';

const EU = new Set(['BEL', 'BGR', 'CZE', 'DNK', 'EST', 'FIN', 'FRA', 'HRV', 'IRL', 'ITA', 'CYP', 'LTU', 'LVA', 'LUX', 'HUN', 'MLT', 'DEU', 'NLD', 'POL',
  'PRT', 'AUT', 'ROU', 'GRC', 'SVK', 'SVN', 'ESP', 'SWE']);
const MESICE_KRATKE = ['led', 'úno', 'bře', 'dub', 'kvě', 'čvn', 'čvc', 'srp', 'zář', 'říj', 'lis', 'pro'];
const V_MESICI = ['v lednu', 'v únoru', 'v březnu', 'v dubnu', 'v květnu', 'v červnu', 'v červenci', 'v srpnu', 'v září', 'v říjnu', 'v listopadu', 'v prosinci'];
const OBLIBENE = ['HRV', 'ITA', 'GRC', 'EGY', 'FRA', 'ESP', 'GBR', 'USA', 'JPN', 'AUS', 'BRA', 'THA'];

function coZabalit(t, srazky, typ, id) {
  const veci = [];
  if (t < 0) veci.push('🧥 zimní bundu, čepici a rukavice');
  else if (t < 10) veci.push('🧥 teplou bundu a svetr');
  else if (t < 18) veci.push('🧶 mikinu a dlouhé kalhoty');
  else if (t < 25) veci.push('👕 trička a lehkou mikinu na večer');
  else veci.push('🩳 kraťasy a lehké oblečení');
  if (t >= 22) veci.push('🧢 kšiltovku a opalovací krém');
  if (srazky >= 120) veci.push('☔ pláštěnku – v tom měsíci hodně prší');
  else if (srazky >= 60) veci.push('🌂 skládací deštník');
  if (typ?.startsWith('BW')) veci.push('💧 láhev na vodu – je tam poušť');
  if (typ === 'Af' || typ === 'Am' || typ === 'Aw') veci.push('🦟 repelent proti komárům');
  veci.push(EU.has(id) ? '🪪 občanský průkaz nebo pas' : '🛂 cestovní pas');
  return veci;
}

export function otevriCestu(api) {
  api.zastavOtaceni();
  api.naDnesniZemi();
  const vyber = (id) => ukazCestu(api, id);
  const staty = Object.entries(api.stav.info).filter(([id, s]) => s.stat && id !== 'CZE').sort(([, a], [, b]) => api.abeceda(a.name, b.name));
  const pole = h('input', { type: 'search', class: 'denik-poznamka', list: 'cesta-staty', placeholder: 'Napiš stát, kam poletíš…', 'aria-label': 'Cíl cesty' });
  pole.addEventListener('change', () => {
    const hit = staty.find(([, s]) => s.name.toLowerCase() === pole.value.trim().toLowerCase());
    if (hit) vyber(hit[0]);
  });
  api.otevriInfo(
    api.hlavicka('Plánovač cesty', '✈️ Letíme do…', 'Kam poletíme?'),
    h('p', { class: 'poznamka' }, 'Vyber stát a ukážu ti, jak je daleko, jak dlouho se letí, kolik je tam hodin, jaké je tam počasí a co si zabalit.'),
    pole, h('datalist', { id: 'cesta-staty' }, ...staty.map(([, s]) => h('option', { value: s.name }))),
    h('p', { class: 'poznamka' }, 'Oblíbené cíle:'),
    h('div', { class: 'stitky' }, ...OBLIBENE.filter((id) => api.stav.info[id]).map((id) => h('button', { type: 'button', class: 'stitek', onclick: () => vyber(id) }, api.stav.info[id].name))),
    h('p', { class: 'poznamka' }, 'Taky můžeš otevřít kartu kteréhokoli státu a kliknout na „✈️ Letíme sem“.'));
}

export async function ukazCestu(api, id, mesic = new Date().getMonth()) {
  const s = api.stav.info[id];
  if (!s || !api.map) return;
  api.zastavOtaceni();
  const mesta = await nactiPodnebi(api.data).catch(() => []);
  const m = podnebiMesta(mesta, id);
  const cil = m?.b || [(s.bbox[0] + s.bbox[2]) / 2, (s.bbox[1] + s.bbox[3]) / 2];
  const odkud = api.odkud() || api.praha;
  const km = vzdalenost(odkud, cil);
  const doba = dobaCesty(km);
  // Trasa letu na glóbu (zmizí po zavření karty).
  api.stav.cestaCara = true;
  api.map.getSource('mereni')?.setData({
    type: 'FeatureCollection', features: [
      { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: oblouk(odkud, cil) } },
      { type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: odkud } },
      { type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: cil } },
    ],
  });
  const xs = [odkud[0], cil[0]];
  const ys = [odkud[1], cil[1]];
  api.priletNaRamecek([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], 5.5, 0.6);
  const posun = s.tz ? api.posunPasma(s.tz) - api.posunPasma('Europe/Prague') : null;
  const poledne = posun == null ? null : ((12 + posun) % 24 + 24) % 24;
  const pozdrav = pozdravStatu(s);
  const t = m?.t[mesic];
  const p = m?.p[mesic];
  const [typ] = m ? typPodnebi(m.k) : [''];
  const ted = h('span', {}, '…');
  if (m) {
    pocasiTed([m.b]).then(([c]) => {
      const [ikona, popis] = popisPocasi(c.weather_code, !!c.is_day);
      ted.textContent = `${ikona} ${api.cislo1.format(c.temperature_2m)} °C, ${popis}`;
    }).catch(() => { ted.textContent = 'nepodařilo se načíst'; });
  }
  api.otevriInfo(
    api.hlavicka(`Letíme do · ${api.odkud() ? 'z místa, kde jsi' : 'z Prahy'}`, `✈️ ${s.name}`, `Cesta do státu ${s.name}`,
      s.iso2 ? h('img', { class: 'vlajka', src: `data/vlajky/${s.iso2}.png`, alt: '', onerror: (e) => e.target.remove() }) : null),
    h('dl', { class: 'fakta' },
      api.fakt('Vzdálenost', `${api.cislo.format(Math.round(km / 10) * 10)} km`),
      api.fakt('✈️ Letadlem', `asi ${doba.letadlo}`),
      doba.auto ? api.fakt('🚗 Autem', `asi ${doba.auto}`) : null,
      posun != null ? api.fakt('🕐 Časový posun', posun === 0 ? 'stejný čas jako u nás' : `${posun > 0 ? '+' : '−'}${api.hodin(posun)}`) : null,
      poledne != null && posun ? api.faktSiroky('Když je u nás poledne', `tam je ${String(Math.floor(poledne)).padStart(2, '0')}:${String(Math.round((poledne % 1) * 60)).padStart(2, '0')}`) : null,
      s.meny?.length ? api.fakt('💰 Měna', s.meny[0]) : null,
      pozdrav ? api.fakt('👋 Pozdrav', `${pozdrav.text}${pozdrav.prepis ? ` (${pozdrav.prepis})` : ''}`) : null,
      m ? api.faktSiroky(`🌡️ Počasí teď (${m.n})`, ted) : null),
    m ? h('section', { class: 'podnebi' },
      h('h3', {}, `🧳 Kdy pojedeš? (${m.n})`),
      h('div', { class: 'dejiny-ery' }, ...MESICE_KRATKE.map((nazev, i) => h('button', {
        type: 'button', class: 'dejiny-era', 'aria-checked': String(i === mesic), role: 'radio', onclick: () => ukazCestu(api, id, i),
      }, nazev))),
      h('p', {}, `${api.velkym(V_MESICI[mesic])} tam bývá průměrně ${api.cislo1.format(t)} °C a naprší asi ${api.cislo.format(p)} mm${typ ? ` (podnebí: ${typ})` : ''}.`),
      h('p', { class: 'nadtitul' }, 'Zabal si:'),
      h('ul', { class: 'cesta-zabalit' }, ...coZabalit(t, p, m.k, id).map((v) => h('li', {}, v)))) : null,
    api.denik.tlacitka(s.name, cil),
    h('div', { class: 'info-tlacitka' },
      h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => api.ukazStat(id, { prelet: true }) }, `Karta státu ${s.name}`),
      h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => otevriCestu(api) }, 'Jiný cíl')));
}
