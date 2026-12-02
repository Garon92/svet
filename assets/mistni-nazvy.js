// Jak to řeknou místní: hlavní města v jazyce země (München ne, ale Paris, Wien, Warszawa…), přečtená hlasem
// toho jazyka, když ho zařízení má.
import { h } from './dom.js?v=3f344253';
import { mluvJazykem, umiJazyk } from './hlas.js?v=3f344253';

// stát: [místní název hlavního města, kód hlasu, výslovnost česky]
export const MISTNI = {
  DEU: ['Berlin', 'de-DE', 'berlín'], AUT: ['Wien', 'de-DE', 'vín'], CHE: ['Bern', 'de-DE', 'bern'], FRA: ['Paris', 'fr-FR', 'parí'], BEL: ['Bruxelles', 'fr-FR', 'brusel'],
  ITA: ['Roma', 'it-IT', 'róma'], ESP: ['Madrid', 'es-ES', 'madrid'], PRT: ['Lisboa', 'pt-PT', 'ližboa'], POL: ['Warszawa', 'pl-PL', 'varšava'], SVK: ['Bratislava', 'sk-SK', 'bratislava'],
  HUN: ['Budapest', 'hu-HU', 'budapešť'], NLD: ['Amsterdam', 'nl-NL', 'amstrdam'], DNK: ['København', 'da-DK', 'københaun'], SWE: ['Stockholm', 'sv-SE', 'stokholm'],
  NOR: ['Oslo', 'nb-NO', 'ušlu'], FIN: ['Helsinki', 'fi-FI', 'helsinki'], GBR: ['London', 'en-GB', 'landn'], IRL: ['Dublin', 'en-GB', 'dablin'], ISL: ['Reykjavík', 'is-IS', 'rejkjavík'],
  GRC: ['Αθήνα', 'el-GR', 'athína'], TUR: ['Ankara', 'tr-TR', 'ankara'], RUS: ['Москва', 'ru-RU', 'maskva'], UKR: ['Київ', 'uk-UA', 'kyjiv'], ROU: ['București', 'ro-RO', 'bukurešť'],
  BGR: ['София', 'bg-BG', 'sofija'], SRB: ['Београд', 'sr-RS', 'beograd'], HRV: ['Zagreb', 'hr-HR', 'záhřeb'], JPN: ['東京', 'ja-JP', 'tókjó'], CHN: ['北京', 'zh-CN', 'pej-ťing'],
  KOR: ['서울', 'ko-KR', 'soul'], THA: ['กรุงเทพ', 'th-TH', 'krung thep'], VNM: ['Hà Nội', 'vi-VN', 'ha noj'], IND: ['नई दिल्ली', 'hi-IN', 'naí dillí'], EGY: ['القاهرة', 'ar-SA', 'al-káhira'],
  ISR: ['ירושלים', 'he-IL', 'jerušalajim'], IRN: ['تهران', 'fa-IR', 'tehrán'], MEX: ['Ciudad de México', 'es-MX', 'sjudad de mechiko'], ARG: ['Buenos Aires', 'es-ES', 'buenos ajres'],
  BRA: ['Brasília', 'pt-BR', 'braziglja'], USA: ['Washington', 'en-US', 'vošingtn'], CAN: ['Ottawa', 'en-US', 'otava'], AUS: ['Canberra', 'en-GB', 'kenbra'], IDN: ['Jakarta', 'id-ID', 'džakarta'],
  KEN: ['Nairobi', 'sw-KE', 'najrobi'], CZE: ['Praha', 'cs-CZ', 'praha'],
};

/** Řádek do karty státu: „🔊 Jak to řeknou místní: Paris (čti parí)“. */
export function mistniNazev(id) {
  const m = MISTNI[id];
  if (!m || id === 'CZE') return null;
  const [nazev, kod, prepis] = m;
  const hlas = umiJazyk(kod.slice(0, 2));
  return h('p', { class: 'mistni-nazev' }, '🗣️ Jak to řeknou místní: ', h('strong', { lang: kod }, nazev), ` (čti ${prepis})`,
    hlas ? h('button', { type: 'button', class: 'tlacitko-hlas viditelne', 'aria-label': `Poslechnout: ${nazev}`, onclick: (e) => { e.stopPropagation(); mluvJazykem(nazev, kod); } }, '🔊') : null);
}
