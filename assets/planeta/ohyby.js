// Ulice se kreslí po rovných úsecích. Kdyby každý končil kolmo, zůstal by na vnější straně ohybu
// klín bez povrchu a na vnitřní by se úseky překryly. Konec úseku se proto seřízne v ose úhlu.
const smer=(a,b)=>{
  const x=b[0]-a[0], z=b[1]-a[1], d=Math.hypot(x,z);
  return d<.05 ? undefined : [x/d,z/d];
};
const zpet=s=>s && [-s[0],-s[1]];
// Nejbližší skutečný směr před bodem i a za ním. Zdvojené body se přeskočí.
function pred(p,i) { for(let j=i;j>0;j--){ const s=smer(p[j-1],p[j]); if(s) return s; } }
function za(p,i) { for(let j=i+1;j<p.length;j++){ const s=smer(p[j-1],p[j]); if(s) return s; } }

// Jedna ulice bývá v mapě rozdělená na víc linek. Kde se v uzlu potkají konce právě dvou a žádná
// další jím neprochází, je to obyčejný ohyb. Vrací směr jízdy před začátkem a za koncem linky.
export function navaznosti(cesty) {
  const uzly=new Map(), klic=([x,z])=>Math.round(x*5)*65536+Math.round(z*5), smery=new Map();
  for(const t of cesty) for(const zacatek of [true,false]) {
    if(!(t.p?.length>1)) continue;
    const k=klic(zacatek ? t.p[0] : t.p.at(-1));
    if(!uzly.has(k)) uzly.set(k,[]);
    uzly.get(k).push({t,zacatek});
  }
  for(const {p} of cesty) for(let i=1;i<p.length-1;i++) uzly.delete(klic(p[i]));
  const patro=t=>!!(t.most || t.niveleta);
  for(const u of uzly.values()) {
    if(u.length!==2 || !u[0].t.koleje!==!u[1].t.koleje || patro(u[0].t)!==patro(u[1].t)) continue;
    u.forEach(({t,zacatek},i)=>{
      const o=u[1-i], ven=o.zacatek ? za(o.t.p,0) : zpet(pred(o.t.p,o.t.p.length-1));
      if(!smery.has(t)) smery.set(t,{});
      if(ven) smery.get(t)[zacatek ? 'pred' : 'za']=zacatek ? zpet(ven) : ven;
    });
  }
  return smery;
}

// O kolik metrů se konec úseku posune podél ulice na každý metr od její osy, na začátku a na konci.
// Bez navazujícího úseku a v ohybu přes sto stupňů, kde by vznikl dlouhý cíp, se neseřezává. Nula je
// přímé pokračování, dlouhý úsek se totiž dělí na kusy.
export function zkoseni({dx,dz,len,posun,i,trasa},smery) {
  const {p}=trasa, x=dx/len, z=dz/len, kraj=smery?.get(trasa);
  function sklon(s) {
    const kosinus=s ? s[0]*x+s[1]*z : -1;
    return kosinus<-.18 ? undefined : (s[1]*x-s[0]*z)/(1+kosinus);
  }
  const zbyva=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1])-posun-len;
  return [posun>.01 ? 0 : sklon(pred(p,i-1) || kraj?.pred), zbyva>.01 ? 0 : sklon(za(p,i) || kraj?.za)];
}
