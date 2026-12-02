// Měna státu a kolik tam stojí kopeček zmrzliny – v jejich penězích i v korunách. Kurzy a ceny jsou přibližné
// (konec roku 2025, zaokrouhlené); jde o to, aby šlo porovnat, kde je co dražší.
import { h } from './dom.js?v=54ff5ca0';

// [poznávací kus názvu měny, značka, kolik Kč je 1 jednotka, kopeček zmrzliny v místní měně]
const MENY = [
  [/koruna česká/, 'Kč', 1, 45], [/^euro$/, '€', 24.3, 2], [/americký dolar/, '$', 21, 4], [/libra šterlink/, '£', 27.5, 3],
  [/japonský jen/, '¥', 0.135, 400], [/švýcarský frank/, 'CHF', 26, 4.5], [/zlot/, 'zł', 5.7, 8], [/forint/, 'Ft', 0.062, 600],
  [/švédská koruna/, 'kr', 2.2, 40], [/norská koruna/, 'kr', 2.05, 50], [/dánská koruna/, 'kr', 3.25, 35], [/islandská koruna/, 'kr', 0.165, 700],
  [/jüan|renminbi/, '¥', 2.9, 15], [/indická rupie/, '₹', 0.235, 60], [/brazilský real/, 'R$', 3.9, 12], [/egyptská libra/, 'E£', 0.43, 40],
  [/keňský šilink/, 'KSh', 0.16, 150], [/australský dolar/, 'A$', 13.7, 6], [/novozélandský dolar/, 'NZ$', 12, 6], [/kanadský dolar/, 'C$', 15, 5],
  [/thajský baht/, '฿', 0.64, 50], [/turecká lira/, '₺', 0.5, 70], [/mexické peso/, '$', 1.13, 40], [/ruský rubl/, '₽', 0.26, 150],
  [/jihoafrický rand/, 'R', 1.2, 30], [/won/, '₩', 0.0145, 3500], [/indonéská rupie/, 'Rp', 0.00127, 15000], [/dong/, '₫', 0.0008, 25000],
  [/dirham Spojených|SAE dirham|emirátsk/, 'dh', 5.7, 15], [/rumunsk/, 'lei', 4.8, 8], [/ukrajinská hřivna/, '₴', 0.5, 50],
  [/argentinské peso/, '$', 0.016, 2500], [/chilské peso/, '$', 0.022, 2000], [/marocký dirham/, 'dh', 2.25, 15], [/izraelský šekel/, '₪', 6.2, 15],
];
const cislo = new Intl.NumberFormat('cs-CZ', { maximumFractionDigits: 2 });
const kc = (n) => `${new Intl.NumberFormat('cs-CZ').format(Math.round(n))} Kč`;

export function menaStatu(stat) {
  for (const m of stat?.meny || []) {
    const z = MENY.find(([re]) => re.test(m));
    if (z) return { nazev: m, znacka: z[1], kurz: z[2], zmrzlina: z[3] };
  }
  return null;
}

/** Řádky do karty státu: měna, kurz a zmrzlina. */
export function sekceCeny(stat) {
  const m = menaStatu(stat);
  if (!m) return null;
  const zmrzlinaKc = m.zmrzlina * m.kurz;
  const zaSto = Math.floor(100 / zmrzlinaKc);
  const kurzText = m.kurz === 1 ? 'naše koruna' : m.kurz >= 1 ? `1 ${m.znacka} ≈ ${cislo.format(m.kurz)} Kč`
    : `100 ${m.znacka} ≈ ${cislo.format(m.kurz * 100)} Kč`;
  return h('details', { class: 'ceny' },
    h('summary', {}, `🍦 Kolik tu stojí zmrzlina?`),
    h('p', {}, `💰 Platí se tu: ${m.nazev} (${m.znacka}) – ${kurzText}.`),
    h('p', {}, `🍦 Kopeček zmrzliny stojí asi ${cislo.format(m.zmrzlina)} ${m.znacka}`, m.kurz === 1 ? '.' : `, to je asi ${kc(zmrzlinaKc)}.`),
    m.kurz === 1 ? null : h('p', {}, zaSto >= 1 ? `Za 100 Kč by sis tu koupil(a) ${zaSto} ${zaSto === 1 ? 'kopeček' : zaSto < 5 ? 'kopečky' : 'kopečků'} (u nás 2).`
      : 'Za 100 Kč by sis tu nekoupil(a) ani jeden kopeček!'),
    h('p', { class: 'poznamka' }, 'Ceny a kurzy jsou přibližné (konec roku 2025) – mění se.'));
}
