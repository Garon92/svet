import { vyrezSouboru } from './vyrezy.js?v=03e5d8b3';
// Viz docs/planeta-porost.md. Obě vrstvy jsou volitelné a selhávají samostatně.
import { ramec, nacti, rastr } from './snimky.js?v=03e5d8b3';
import { glad } from './glad.js?v=03e5d8b3';
import { lhuta } from './sit.js?v=03e5d8b3';

const tridy = new Map([
  [0x006400,10], [0xffbb22,20], [0xffff4c,30], [0xf096ff,40], [0xfa0000,50],
  [0xb4b4b4,60], [0xf0f0f0,70], [0x0064c8,80], [0x0096a0,90], [0x00cf75,95], [0xfae6a0,100],
]);

// Sdílíme zaokrouhlený rámeček a přesný výřez barevného snímku.
async function esa({origin, size, step}, signal) {
  const r = ramec(origin);
  if (!r || size !== 321 || step !== 8) return;
  const url = 'https://titiler.terrascope.be/wms?service=WMS&request=GetMap&version=1.3.0' +
    '&layers=esa-worldcover-map-10m-2021-v2_map&styles=&format=image/png&width=384&height=384' +
    '&crs=EPSG:4326&time=2021-01-01&bbox=' + r.snimek;
  const blob = await nacti(url, signal, 430000, 'image/png');
  const rgba = await rastr(blob,384,384,true);
  if (!rgba) return;
  const x0 = Math.floor(32+r.dx/8), z0 = Math.floor(32+r.dz/8);
  const mapa = new Uint8Array(size * size);
  for (let z=0;z<size;z++) for (let x=0;x<size;x++) {
    const j = 4*((z+z0)*384+x+x0);
    if (rgba[j+3] === 255) mapa[z*size+x] = tridy.get(rgba[j]<<16 | rgba[j+1]<<8 | rgba[j+2]) || 0;
  }
  if (mapa.some(Boolean)) return {mapa, bajty:blob.size};
}

// Mapu pokryvu potřebuje hra až po výškách a ulicích, její služba ale odpovídá
// pomalu. Zeptáme se jí proto hned na začátku přistání.
export function predemPokryv(origin) {
  const konec = new AbortController(), mapa = esa({origin,size:321,step:8},konec.signal);
  mapa.catch(()=>{});
  return { origin, mapa, zrus:()=>konec.abort() };
}

function pokryv(k) {
  if (k <= 24) return k <= 4 ? 60 : k <= 14 ? 20 : 30;
  if (k <= 48 || (k >= 125 && k <= 148)) return 10;
  if (k >= 100 && k <= 124) return 90;
  return k === 241 ? 70 : k === 244 ? 40 : k === 250 ? 50 : 0;
}

export function spojPorost(data, glad2020, esa2021) {
  const {cover, heights, meta} = data;
  const koruny = new Uint8Array(cover.length), snih = [];
  for (let i=0; i<cover.length; i++) {
    // Mapa vody se už promítla do reliéfu. Zachováme i dláždění, písek, sady a mangrovy.
    const t = cover[i];
    if (heights[i] <= 0 || t === 80 || t === 101 || t === 102) continue;
    const k = glad2020?.[i] ?? 255, e = esa2021?.[i];
    const v = k >= 125 && k <= 148 ? k-100 : k;
    const vyska = v >= 25 && v <= 48 ? (v === 48 ? 27 : v - 22) : 0;
    const kod = pokryv(k);
    if (kod) meta.porost = true;
    if (e) meta.worldcover = true;
    if (t !== 41 && t !== 95) {
      // Uvnitř měst i polí rozlišíme jednotlivé skupiny stromů. Hrubší
      // GLAD vyplňuje mezery, kde jemnější klasifikace není k dispozici.
      // Mokřad, kde družice nevidí rostliny, je solná nebo bahnitá pláň.
      if (e && e !== 80) cover[i] = t === 90 && e === 60 ? 103 : e;
      else if (!t || vyska) cover[i] = kod || t;
      if (cover[i] === 70 && t !== 70) snih.push([i,t]);
    }
    if ([10,41,95].includes(cover[i])) koruny[i] = vyska;
  }
  // Ledovec zabírá tisíce políček. Pár jich je světlá střecha nebo štěrk.
  if (snih.length < 200) for (const [i,t] of snih) cover[i] = t || 60;
  if (meta.porost) {
    data.koruny = koruny;
    meta.pocetKorun = koruny.reduce((n,k)=>n+Number(k>0),0);
  }
}

export async function porost(data, internet = true, predem) {
  if (!internet || !data.meta || data.meta.zaloha || globalThis.navigator?.onLine === false ||
      !data.cover || !data.heights.some(h=>h>0) || Math.abs(data.origin[1]) >= 84) return;
  const {signal,konec} = lhuta(2500);
  let rezervace = 0, bajty = 0;
  async function rozsah(url, zacatek, delka) {
    rezervace += delka;
    if (rezervace > 2300000) throw new Error('Velký výřez GLAD');
    const b = new Uint8Array((await vyrezSouboru(url,zacatek,delka,signal)).data);
    bajty += b.length;
    return b;
  }
  try {
    // Pokud již známe podrobné koruny přes celou scénu, počkáme na
    // WorldCover. GLAD doplní porost při výpadku nebo v mezerách mapy.
    // Na dřívější dotaz čekáme stejně dlouho, jako kdyby odešel teprve teď.
    const drive=predem?.origin.every((v,i)=>v===data.origin[i]) && Promise.race([
      predem.mapa.catch(()=>esa(data, signal)),
      new Promise(ok=>signal.addEventListener('abort',()=>ok(),{once:true})),
    ]);
    const mapa=(drive || esa(data, signal)).catch(()=>undefined);
    // Při pomalé síti necháme dost času i na samostatné načtení GLAD.
    let cekani;
    const rychlaMapa=data.meta.plnaCHM && await Promise.race([
      mapa, new Promise(resolve=>{ cekani=setTimeout(resolve,750); }),
    ]);
    clearTimeout(cekani);
    const plna=rychlaMapa?.mapa?.every(Boolean);
    const [g,e] = await Promise.allSettled([plna ? undefined : glad(data, rozsah), mapa]);
    data.meta.porostBajty = bajty + (e.value?.bajty || 0);
    spojPorost(data, g.value, e.value?.mapa);
  } finally { konec(); }
}
