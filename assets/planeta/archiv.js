import { vyrezSouboru } from './vyrezy.js?v=41551e6b';
// Úzká čtečka PMTiles v3 pro vektorové vrstvy s kompresí gzip.
// https://github.com/protomaps/PMTiles/blob/main/spec/v3/spec.md
// Jediný soubor má přes 100 GB. Nikdy nečíst tělo odpovědi bez potvrzeného Range.
export function poradi(z, x, y) {
  const n = 2 ** z;
  let id = (n*n - 1) / 3;
  for (let d = n / 2; d >= 1; d /= 2) {
    const a = (x & d) ? 1 : 0, b = (y & d) ? 1 : 0;
    id += d*d * ((a*3) ^ b);
    if (!b) {
      if (a) { x = n - x - 1; y = n - y - 1; }
      [x, y] = [y, x];
    }
  }
  return id;
}

export function adresar(buf) {
  let pos = 0;
  function cislo() {
    let v = 0;
    for (let i = 0; i < 8 && pos < buf.length; i++) {
      const b = buf[pos++];
      v += (b & 127) * 128 ** i;
      if (b < 128 && Number.isSafeInteger(v)) return v;
    }
    throw new Error('Vadný index dlaždic.');
  }
  const n = cislo();
  if (!n || n > 100000 || n > buf.length / 4) throw new Error('Velikost adresáře nesouhlasí.');
  let id = 0, konec = 0;
  const prvky = Array.from({ length:n }, () => ({ id: id += cislo() }));
  for (const p of prvky) p.pocet = cislo();
  for (const p of prvky) p.delka = cislo();
  for (const p of prvky) {
    const k = cislo();
    p.od = k ? k - 1 : konec;
    konec = p.od + p.delka;
  }
  return (cil) => {
    let a = 0, b = n;
    while (a < b) {
      const m = (a + b) >>> 1;
      if (prvky[m].id <= cil) a = m + 1;
      else b = m;
    }
    const p = prvky[a - 1];
    if (p && (!p.pocet || cil < p.id + p.pocet)) return p;
  };
}

async function rozbal(buf, limit) {
  const proud = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
  const r = proud.getReader(), dily = [];
  let delka = 0;
  for (;;) {
    const {value, done} = await r.read();
    if (done) break;
    delka += value.length;
    if (delka > limit) { await r.cancel(); throw new Error('Příliš velká dlaždice.'); }
    dily.push(value);
  }
  const vysledek = new Uint8Array(delka);
  let i = 0;
  for (const dil of dily) { vysledek.set(dil, i); i += dil.length; }
  return vysledek;
}

export async function archiv(url, signal, limit) {
  const seznamy = new Map();
  let celkem = 0;
  async function cast(od, delka) {
    if (!Number.isSafeInteger(od + delka) || od < 0 || !delka || celkem + delka > limit) throw new Error('Limit mapy.');
    celkem += delka;
    const blok = await vyrezSouboru(url,od,delka,signal,true);
    return new Uint8Array(blok.data);
  }
  const h = await cast(0, 16384);
  const cti = i => Number(new DataView(h.buffer).getBigUint64(i, true));
  if (new TextDecoder().decode(h.subarray(0, 7)) !== 'PMTiles' || h[7] !== 3 ||
      h[97] !== 2 || h[98] !== 2 || h[99] !== 1) throw new Error('Neznámý formát mapy.');
  const koren = adresar(await rozbal(h.subarray(cti(8), cti(8) + cti(16)), 1000000));
  return {
    get bajty() { return celkem; },
    async dlazdice(z, x, y) {
      if (z < h[100] || z > h[101]) return;
      const id = poradi(z,x,y);
      let p = koren(id);
      for (let i = 0; p && i < 4; i++) {
        if (p.pocet) {
          if (p.delka > 1900000) return;
          return rozbal(await cast(cti(56) + p.od, p.delka), 9500000);
        }
        if (!seznamy.has(p.od)) {
          seznamy.set(p.od, cast(cti(40) + p.od, p.delka).then(b => rozbal(b, 1000000)).then(adresar));
        }
        p = (await seznamy.get(p.od))(id);
      }
    },
  };
}
