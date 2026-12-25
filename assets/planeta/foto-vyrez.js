import { vytvorDlazdici, overDlazdici, pripojDlazdici } from './fotodlazdice.js?v=0e2abc97';

// Vybereme podklady před změnou výšek domů a úpravami terénu pod silnicemi.
// U funkcí mapových vrstev pošleme malou mřížku místo celého atlasu.
export function zakladMereni(data,profil,fotky){
  const {size,step,origin,heights,waterLevel,cover,rgb,uziti,spawn}=data;
  const uvnitr=s=>s.p?.some(([x,z])=>Math.abs(x)<215 && Math.abs(z)<215);
  const vrstvy={};
  for(const k of ['koruna','nizkaKoruna','orto']){
    if(typeof data[k]!=='function')continue;
    vrstvy[k]=Float32Array.from({length:201*201},(_,i)=>
      data[k](2*(i%201-100),2*(Math.floor(i/201)-100))??NaN);
  }
  const {hranice,pas,fasady}=profil;
  return {data:{size,step,origin,heights,waterLevel,cover,rgb,uziti,spawn,
    buildings:data.buildings.filter(uvnitr),roads:data.roads.filter(uvnitr),podrobneFoto:true},
    vrstvy,profil:{hranice,pas,fasady,snimky:{}},
    fotky:fotky.map(({hd,detail,pixely,...k})=>k)};
}

export function rozbalVrstvy({data,vrstvy}){
  for(const [nazev,rastr] of Object.entries(vrstvy)){
    data[nazev]=(x,z)=>{
      const i=Math.round(x/2)+100,j=Math.round(z/2)+100;
      if(i<0||j<0||i>200||j>200)return;
      const v=rastr[i+201*j];
      if(Number.isFinite(v))return v;
    };
  }
}

export const pudorys=p=>p.map(([x,z])=>Math.round(x*100)+','+Math.round(z*100)).join('/');
export function uklidMereni(data,profil){
  const mereni=vytvorDlazdici(data,profil);
  if(!mereni.prameny.length || !overDlazdici(mereni))return;
  const {detail,barevnost,kalibrace,stereo,fasady,paleta,clenenych,vyplne,shod,okolnich}=profil.snimky;
  const barvy=data.buildings.filter(b=>b.pruceli||b.zFotky).map(b=>({
    p:pudorys(b.p),omitka:b.zFotky?b.omitka:undefined,pruceli:b.pruceli}));
  const zaznam={mereni,barvy,ulicniZelen:profil.ulicniZelen,fasady:profil.fasady,
    vzorkyZeme:data.vzorkyZeme,stat:{detail,barevnost,kalibrace,stereo,fasady,paleta,clenenych,vyplne,shod,okolnich}};
  if(JSON.stringify(zaznam).length<=384000)return zaznam;
}

export function pouzijZaznam(data,profil,q){
  if(!q || data.origin.some((a,i)=>a!==q.mereni.origin[i]) || !overDlazdici(q.mereni))return false;
  const sn=profil.snimky;
  const shoda=pripojDlazdici(data,profil,q.mereni);
  if(!shoda && (q.mereni.domy.length || q.mereni.porost.length))return false;
  const index=new Map(q.barvy.map(b=>[b.p,b]));
  const pocty=new Map();
  if(index.size){
    const kandidati=[];
    for(const b of data.buildings){
      const k=pudorys(b.p);
      if(!index.has(k))continue;
      pocty.set(k,(pocty.get(k)||0)+1);
      kandidati.push([k,b]);
    }
    for(const [k,b] of kandidati){
      if(pocty.get(k)!==1 || b.spodek || b.kamen)continue;
      const v=index.get(k);
      if(v.pruceli&&!b.greenhouse)b.pruceli=v.pruceli;
      if(v.omitka!=null && b.omitka==null){b.omitka=v.omitka;b.zFotky=true}
    }
  }
  Object.assign(sn,q.stat,{prameny:q.mereni.prameny,pamet:true});
  delete sn.predpocet;
  if(q.fasady)profil.fasady=q.fasady;
  if(q.ulicniZelen)profil.ulicniZelen=q.ulicniZelen;
  if(q.vzorkyZeme)data.vzorkyZeme=q.vzorkyZeme;
  return true;
}

// Nová stěna má přednost, pokud má další důkaz nebo přesnější rozvrh.
// Neslučujeme okna z rozdílných soustav os v jedné stěně.
export function lepsiSteny(puvodni,nove){
  const zdi=new Map((puvodni||[]).map(s=>[s.hrana,s]));
  const sila=s=>s.jistota+.025*Math.min(6,s.zdroje.length)+.14*Number(!!s.kresba)+
    .12*Number(!!s.rady.length)+.08*Number(!!s.prvky?.length);
  let zmena=false;
  for(const s of nove){
    const v=zdi.get(s.hrana);
    if(v && s.pouzePovrch && !v.pouzePovrch)continue;
    if(v && !(v.pouzePovrch && !s.pouzePovrch) && (sila(s)<=sila(v) || v.rady.length && !s.rady.length && s.jistota<=v.jistota+.12))continue;
    if(!v&&zdi.size>=4)continue;
    zdi.set(s.hrana,s);zmena=true;
  }
  if(zmena)return [...zdi.values()];
}
