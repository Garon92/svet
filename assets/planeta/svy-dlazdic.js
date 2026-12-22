// Mapa přichází po čtvercových dlaždicích a každá uřízne půdorysy přesně na
// své hraně. Dům na švu by proto vznikl nadvakrát: s dvojí odhadnutou výškou,
// barvou i střechou. Obě poloviny mají stejné údaje a na hraně skoro stejné
// body, takže je zase spojíme. Nic se nedomýšlí, mění se jen řez.
const ODCHYLKA=1.3;    // dvojí zaokrouhlení souřadnic v sousedních dlaždicích
const obsah=p=>{
  let s=0;
  for(let i=0,j=p.length-1;i<p.length;j=i++) s+=p[j][0]*p[i][1]-p[i][0]*p[j][1];
  return s/2;
};
const kladne=p=>obsah(p)<0 ? p.slice().reverse() : p;

// Úseky obrysu mimo hranu, vždy od bodu na hraně k dalšímu bodu na hraně.
function useky(p,osa,hrana) {
  const n=p.length, hranou=i=>p[i%n][osa]===hrana && p[(i+1)%n][osa]===hrana;
  const casti=[];
  for(let i=0;i<n;i++) {
    if(!hranou(i+n-1) || hranou(i)) continue;
    const body=[p[i]];
    let j=i;
    do body.push(p[++j%n]); while(!hranou(j) && j<i+n);
    casti.push(body);
  }
  return casti;
}

// Konce úseků z jedné strany hledají nejbližší začátky na druhé straně.
function sparuj(konce,zacatky,ven,cil) {
  const pary=[];
  for(const a of konce) for(const b of zacatky) {
    const d=Math.abs(a.konec-b.zacatek);
    if(d<=ODCHYLKA) pary.push([d,a,b]);
  }
  for(const [,a,b] of pary.sort((a,b)=>a[0]-b[0])) if(!a[ven] && !b[cil]) { a[ven]=b; b[cil]=a; }
}

// Prstence se stejnými údaji po obou stranách jedné hrany. Vrátí spojené
// prstence a seznam použitých kusů. Kus bez úplného protějšku zůstane, jak je.
export function spojPrstence(vlevo,vpravo,osa,hrana) {
  const strany=[vlevo,vpravo].map(kusy=>kusy.flatMap(kus=>
    useky(kladne(kus.p),osa,hrana).map(body=>({kus,body,zacatek:body[0][1-osa],konec:body[body.length-1][1-osa]}))));
  const [a,b]=strany;
  if(!a.length || !b.length || a.length*b.length>250000) return [];
  sparuj(a,b,'dal','pred');
  sparuj(b,a,'dal','pred');
  // Společně se spojí všechno, co na sebe přes hranu navazuje.
  const otec=new Map();
  const koren=k=>{ while(otec.has(k)) k=otec.get(k); return k; };
  const spatne=new Set();
  for(const u of [...a,...b]) if(u.dal) {
    const x=koren(u.kus), y=koren(u.dal.kus);
    if(x!==y) otec.set(x,y);
  }
  for(const u of [...a,...b]) if(!u.dal || !u.pred) spatne.add(koren(u.kus));
  const skupiny=new Map();
  for(const u of [...a,...b]) {
    const k=koren(u.kus);
    if(spatne.has(k)) continue;
    if(!skupiny.has(k)) skupiny.set(k,{kusy:new Set(),useky:[]});
    const s=skupiny.get(k);
    s.kusy.add(u.kus);
    s.useky.push(u);
  }
  const vysledek=[];
  for(const {kusy,useky:casti} of skupiny.values()) {
    const prstence=[], hotovo=new Set();
    for(const prvni of casti) {
      if(hotovo.has(prvni)) continue;
      const p=[];
      for(let u=prvni;!hotovo.has(u);u=u.dal) {
        hotovo.add(u);
        p.push(...u.body.slice(1,-1));
        const spoj=u.body[u.body.length-1].slice();
        spoj[1-osa]=(u.konec+u.dal.zacatek)/2;
        spoj.sev=true;
        p.push(spoj);
      }
      prstence.push(vyrovnej(p));
    }
    vysledek.push({kusy:[...kusy],prstence:prstence.filter(p=>p.length>2)});
  }
  return vysledek;
}

// Bod na švu uprostřed rovné zdi je zbytečný a dělal by v ní drobný zlom.
function vyrovnej(p) {
  const q=p.filter((v,i)=>{
    if(!v.sev || p.length<4) return true;
    const a=p[(i+p.length-1)%p.length], b=p[(i+1)%p.length];
    if(a.sev || b.sev) return true;
    const x=b[0]-a[0], z=b[1]-a[1], l=Math.hypot(x,z);
    return l<.01 || Math.abs((v[0]-a[0])*z-(v[1]-a[1])*x)/l>.55;
  });
  return (q.length>2 ? q : p).map(([x,z])=>[x,z]);
}

const nasaHrane=(p,osa,hrana)=>{
  let min=Infinity, max=-Infinity, bodu=0;
  for(const v of p) {
    if(v[osa]===hrana) bodu++;
    min=Math.min(min,v[osa]); max=Math.max(max,v[osa]);
  }
  // Jediný dotyk rohem není řez.
  return bodu<2 ? 0 : max===hrana ? -1 : min===hrana ? 1 : 0;
};
const udaje=({id,p,diry,...zbytek})=>JSON.stringify(zbytek);

function uvnitr(p,x,z) {
  let v=false;
  for(let i=0,j=p.length-1;i<p.length;j=i++) {
    const [a,b]=p[i], [c,d]=p[j];
    if((b>z)!==(d>z) && x<(c-a)*(z-b)/(d-b)+a) v=!v;
  }
  return v;
}

function hrana(domy,osa,h) {
  const podle=new Map();
  for(const b of domy) {
    const strana=nasaHrane(b.p,osa,h);
    if(!strana) continue;
    const k=udaje(b);
    if(!podle.has(k)) podle.set(k,[[],[]]);
    podle.get(k)[strana<0 ? 0 : 1].push(b);
  }
  const nahrady=new Map(), pryc=new Set();
  let spojeno=0;
  for(const [vlevo,vpravo] of podle.values()) {
    if(!vlevo.length || !vpravo.length) continue;
    for(const {kusy,prstence} of spojPrstence(vlevo,vpravo,osa,h)) {
      const obrysy=prstence.filter(p=>obsah(p)>0), diry=prstence.filter(p=>obsah(p)<-1);
      if(!obrysy.length) continue;
      // Dvory rozříznuté stejnou hranou se spojí stejným postupem.
      const dvory=[[],[]];
      for(const b of kusy) for(const p of b.diry || []) {
        const strana=nasaHrane(p,osa,h);
        if(strana) dvory[strana<0 ? 0 : 1].push({p});
        else diry.push(p);
      }
      const cele=spojPrstence(...dvory,osa,h), pouzite=new Set(cele.flatMap(s=>s.kusy));
      for(const s of cele) diry.push(...s.prstence.filter(p=>obsah(p)>1));
      for(const d of dvory.flat()) if(!pouzite.has(d)) diry.push(d.p);
      const poradi=kusy.slice().sort((a,b)=>Math.abs(obsah(b.p))-Math.abs(obsah(a.p)));
      const nove=obrysy.sort((a,b)=>obsah(b)-obsah(a)).map((p,i)=>{
        const b={...(poradi[i] || {...poradi[0],id:poradi[0].id+'/'+i}),p};
        const moje=obrysy.length<2 ? diry : diry.filter(d=>uvnitr(p,(d[0][0]+d[1][0]+d[2][0])/3,(d[0][1]+d[1][1]+d[2][1])/3));
        if(moje.length) b.diry=moje;
        else delete b.diry;
        return b;
      });
      for(const b of kusy) pryc.add(b);
      nahrady.set(poradi[0],nove);
      spojeno+=kusy.length-nove.length;
    }
  }
  if(spojeno) {
    // Nový půdorys stojí v pořadí na místě největšího kusu.
    const seznam=domy.flatMap(b=>nahrady.get(b) || (pryc.has(b) ? [] : [b]));
    domy.length=0;
    for(const b of seznam) domy.push(b);
  }
  return spojeno;
}

// Souřadnice svislých a vodorovných hran v metrech od místa přistání.
// Seznam se upraví na místě, vrátí se počet domů, které přestaly být dvakrát.
export function slepSvy(domy,svisle,vodorovne) {
  let n=0;
  for(const x of new Set(svisle)) n+=hrana(domy,0,x);
  for(const z of new Set(vodorovne)) n+=hrana(domy,1,z);
  return n;
}
