import { steny, usekTunelu } from './tunely.js?v=781c5158';

// Vyřízneme jen vnitřek tunelu. Každý dotčený trojúhelník rozstřihneme
// v rovinách příčného řezu. Zachováme orientaci, barvu, normálu i UV.
// Vše ostatní, zejména povrch hory a silnice nad tunelem, zůstává původní.
export function proraz(geo,{size,step},tunely){
  if(!tunely?.length)return geo;
  const {body,pole}=geo;
  const stred=(size-1)/2;
  const bunka=v=>Math.min(size-2,Math.max(0,Math.floor(stred+v/step)));
  const zasah=new Map();
  for(const {q,r} of tunely)for(let k=1;k<q.length;k++){
    const a=q[k-1],b=q[k],orez=steny(usekTunelu(a,b,r+.16));
    const s=r*1.14+.7;
    for(let i=bunka(Math.min(a.x,b.x)-s);i<=bunka(Math.max(a.x,b.x)+s);i++)
      for(let j=bunka(Math.min(a.z,b.z)-s);j<=bunka(Math.max(a.z,b.z)+s);j++){
        const id=(i+j*(size-1))*6;
        if(!zasah.has(id))zasah.set(id,[]);
        zasah.get(id).push(orez);
      }
  }
  if(!zasah.size)return geo;
  const pridano={body:[],barvy:[],normaly:[],uv:[]};
  const slozky=Object.keys(pridano),puvodni=body.length/3, index=[];
  const bod=(k,i,j,w)=>i<puvodni?geo[k][i*j+w]:pridano[k][(i-puvodni)*j+w];
  const hodnota=(f,i)=>f(bod('body',i,3,0),bod('body',i,3,1),bod('body',i,3,2));
  function prusecik(a,b,t){
    const i=pridano.body.length/3;
    for(const k of slozky){
      const n=k==='uv'?2:3;
      for(let j=0;j<n;j++){
        const A=bod(k,a,n,j), B=bod(k,b,n,j);
        pridano[k].push(A+(B-A)*t);
      }
    }
    return puvodni+i;
  }
  function vyriz(poly,steny,vne){
    if(steny.some(f=>poly.every(i=>hodnota(f,i)<=0))){
      vne.push(poly);
      return;
    }
    for(const f of steny){
      const plus=[],minus=[];
      let a=poly.at(-1),v=hodnota(f,a);
      for(const b of poly){
        const w=hodnota(f,b);
        if((v<0&&w>0)||(w<0&&v>0)){
          const i=prusecik(a,b,v/(v-w));
          plus.push(i);minus.push(i);
        }
        if(w>=0)plus.push(b);
        if(w<=0)minus.push(b);
        a=b;v=w;
      }
      if(minus.length>=3)vne.push(minus);
      if(plus.length<3)return;
      poly=plus;
    }
  }
  for(const [od,orezy] of zasah){
    for(let i=od;i<od+6;i+=3){
      let tvary=[[pole[i],pole[i+1],pole[i+2]]];
      for(const rez of orezy){
        const nove=[];
        for(const tvar of tvary)vyriz(tvar,rez,nove);
        tvary=nove;
      }
      for(const tvar of tvary)for(let j=2;j<tvar.length;j++)index.push(tvar[0],tvar[j-1],tvar[j]);
    }
  }
  const vystup={pole:new Uint32Array(pole.length-6*zasah.size+index.length)};
  let n=0;
  for(let i=0;i<pole.length;i+=6)if(!zasah.has(i)){
    for(let j=i;j<i+6;j++)vystup.pole[n++]=pole[j];
  }
  vystup.pole.set(index,n);
  for(const k of slozky){
    vystup[k]=new Float32Array(geo[k].length+pridano[k].length);
    vystup[k].set(geo[k]);vystup[k].set(pridano[k],geo[k].length);
  }
  if(geo.stena){
    vystup.stena=new Uint8Array(vystup.body.length/3);
    vystup.stena.set(geo.stena);
  }
  return vystup;
}
