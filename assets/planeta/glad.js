// University of Maryland GLAD, Potapov et al. (2022), CC BY 4.0.
// Pouze konkrétní formát GLCLU v2 (2020). Rozložení a převod tříd v docs/planeta-porost.md.
import { doMapy } from './prostor.js?v=d20a292a';

const URL_GLAD = 'https://storage.googleapis.com/earthenginepartners-hansen/GLCLU2000-2020/v2/2020/';
const SIRKA = 40000, VELIKOSTI = 230, POZICE = VELIKOSTI + SIRKA * 4;

// Slovník TIFF LZW se obnovuje pro každou řádku, paměť zůstává jedna.
// Kódy rostou z 9 na 12 bitů, nejvyšší bit se čte první.
export function radekTIFF(velikost = SIRKA) {
  const pred = new Uint16Array(4096), znak = new Uint8Array(4096), zasobnik = new Uint8Array(4096);
  const radek = new Uint8Array(velikost);
  return (b) => {
    let dalsi = 258, sirka = 9, bit = 0, minuly = -1, prvni = 0, delka = 0;
    while (bit + sirka <= b.length * 8) {
      const i = bit >> 3;
      const kod = ((b[i] << 16 | b[i+1] << 8 | b[i+2]) >> (24 - (bit & 7) - sirka)) & ((1 << sirka) - 1);
      bit += sirka;
      if (kod === 257) break;
      if (kod === 256) { dalsi = 258; sirka = 9; minuly = -1; continue; }
      if (kod > dalsi || (minuly < 0 && kod > 255)) throw new Error('Neplatný kód LZW');
      let n = 0, k = kod;
      if (k === dalsi) { zasobnik[n++] = prvni; k = minuly; }
      while (k >= 258) { zasobnik[n++] = znak[k]; k = pred[k]; }
      prvni = k;
      radek[delka++] = k;
      while (n) radek[delka++] = zasobnik[--n];
      if (delka > velikost) throw new Error('Přetečení bloku TIFF');
      if (minuly >= 0 && dalsi < 4096) {
        pred[dalsi] = minuly;
        znak[dalsi++] = prvni;
        if (sirka < 12 && dalsi === (1 << sirka) - 1) sirka++;
      }
      minuly = kod;
    }
    if (delka !== velikost) throw new Error('Neúplný blok TIFF');
    return radek;
  };
}

function overHlavicku(bytes) {
  const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tagy = new Map();
  if (d.getUint32(0, true) !== 0x002a4949 || d.getUint32(4, true) !== 8 || d.getUint16(8, true) !== 18) return false;
  for (let i = 10; i < 226; i += 12) {
    const tag = d.getUint16(i, true);
    if ((tag === 273 || tag === 279) && (d.getUint16(i+2, true) !== 4 || d.getUint32(i+4, true) !== SIRKA)) return false;
    tagy.set(tag, d.getUint32(i+8, true));
  }
  return tagy.get(256) === SIRKA && tagy.get(257) === SIRKA && tagy.get(258) === 8 &&
    tagy.get(259) === 5 && tagy.get(273) === POZICE && tagy.get(277) === 1 &&
    tagy.get(278) === 1 && tagy.get(279) === VELIKOSTI && tagy.get(317) === 1;
}

// Rozdělení podle poledníků a rovnoběžek funguje i přes datovou hranici.
function rozdel({ origin, step, size }, sever) {
  const casti = new Map();
  for (let i = 0; i < size; i++) {
    const posun = step * (i - (size - 1) / 2);
    const u = sever ? doMapy(origin, 0, posun)[1] : doMapy(origin, posun, 0)[0];
    const kraj = (sever ? Math.ceil(u / 10) : Math.floor(u / 10)) * 10;
    const pixel = Math.min(SIRKA - 1, Math.floor(Math.abs(u - kraj) * 4000));
    if (!casti.has(kraj)) casti.set(kraj, []);
    casti.get(kraj).push([i, pixel]);
  }
  return casti;
}

async function vyrez(sever, zapad, xs, ys, nacti, pole, size) {
  const lat = String(Math.abs(sever)).padStart(2, '0') + (sever < 0 ? 'S' : 'N');
  const lon = String(Math.abs(zapad)).padStart(3, '0') + (zapad < 0 ? 'W' : 'E');
  const url = URL_GLAD + lat + '_' + lon + '.tif';
  // Zarovnání na osm řádků omezuje přesnost odesílané polohy.
  const y0 = ys[0][1] & ~7, n = ((ys.at(-1)[1] | 7) + 1) - y0;
  if (n <= 0 || n > 112) return;
  // I poslední řádku souboru čteme přesně podle její délky.
  const [hlavicka, offset, delky] = await Promise.all([
    nacti(url, 0, VELIKOSTI), nacti(url, POZICE + y0 * 4, n * 4), nacti(url, VELIKOSTI + y0 * 4, n * 4),
  ]);
  if (!overHlavicku(hlavicka)) return;
  const u32 = b => new DataView(b.buffer, b.byteOffset, b.byteLength);
  const pozice = u32(offset), delka = u32(delky);
  // Souběžně komprimované řádky v souboru nemusí následovat po sobě.
  let zacatek = Infinity, konec = 0;
  for (let i = 0; i < n; i++) {
    const a = pozice.getUint32(i * 4, true), pocet = delka.getUint32(i * 4, true);
    if (a < POZICE + SIRKA * 4 || !pocet || pocet > 65536) return;
    zacatek = Math.min(zacatek, a);
    konec = Math.max(konec, a + pocet);
  }
  const bytes = await nacti(url, zacatek, konec - zacatek);
  const rozbal = radekTIFF();
  const vystup = new Uint8Array(xs.length * n);
  for (let i = 0; i < n; i++) {
    const a = pozice.getUint32(i * 4, true) - zacatek;
    const radek = rozbal(bytes.subarray(a, a + delka.getUint32(i * 4, true)));
    for (let j = 0; j < xs.length; j++) vystup[i * xs.length + j] = radek[xs[j][1]];
  }
  for (const [j, y] of ys) {
    const a = (y - y0) * xs.length;
    pole.set(vystup.subarray(a, a + xs.length), j * size + xs[0][0]);
  }
}

export async function glad(data, nacti) {
  const pole = new Uint8Array(data.size ** 2).fill(255);
  const sloupce = rozdel(data, false), radky = rozdel(data, true);
  const casti = [];
  for (const [zapad, xs] of sloupce) for (const [sever, ys] of radky) {
    casti.push(vyrez(sever, zapad, xs, ys, nacti, pole, data.size));
  }
  await Promise.allSettled(casti);
  return pole;
}
