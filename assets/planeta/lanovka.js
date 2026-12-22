import { model } from './dily.js?v=8a4861b3';
import { objev } from './objevy.js?v=8a4861b3';
// Trasy jsou z OSM. Výšku lana, průvěs, vzhled i jízdní řád odhadujeme.
import { indexBudov, povrch } from './prostor.js?v=8a4861b3';

function kabina(kvadr) {
  const ram = 0x20354a, kremova = 0xfff1cf;
  kvadr(ram, 0, 0, 0, .56, .42, 2.4);
  for (const s of [-1, 1]) {
    kvadr(ram, 0, -1.32, s * .89, .22, 3.15, .24, -s * .56);
  }
  kvadr(kremova, 0, -2.72, 0, 3.95, .25, 6.24);
  kvadr(0x256081, 0, -3.72, 0, 3.68, 1.8, 5.96);
  kvadr(0xf6af28, 0, -5, 0, 3.8, .91, 6);
  kvadr(ram, 0, -5.49, 0, 3.7, .15, 5.88);
  kvadr(kremova, 0, -4.67, 0, 3.85, .17, 6.07);
  for (const x of [-1.83, 1.83]) {
    for (const z of [-2.94, -1.47, 0, 1.47, 2.94]) kvadr(ram, x, -3.7, z, .12, 1.8, .13);
    kvadr(0xf57b26, x, -5.09, 0, .16, .64, 1.43);
  }
}

function sedacka(k) {
  k(0x474f5b,0,-1.24,0,.089,2.52,.087);
  k(0x454954,0,-2.16,0,2.42,.09,.08);
  k(0x294358,0,-2.98,.11,2.52,.16,.74);
  k(0x304356,0,-2.66,.47,2.49,.72,.127,.12);
  for(const s of [-1,1])k(0x444955,s*1.17,-2.59,0,.07,.78,.08);
}

// Každý lom i hranice dlaždice musí zachovat výšku lana na obou
// stranách. Přidáme podpěru, pokud by prověšená dráha protínala hřeben.
export function podpory(p,druh,zem) {
  const otevrena=druh==='chair_lift',kabina=!druh || druh==='cable_car';
  const mez=kabina?1100:otevrena?137:262,h=kabina?12:otevrena?8:11;
  const rozpeti=[];
  function pridej(a,b,hloubka=0) {
    const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
    if(d<.05)return;
    const s=dx/d,c=dz/d;
    const vyska=t=>a.y+(b.y-a.y)*t-d*.071*t*(1-t);
    let stred,nej=0;
    for(let i=1,n=Math.max(2,Math.ceil(d/5));i<n;i++){
      const t=i/n,x=a.x+dx*t,z=a.z+dz*t;
      const potreba=zem(x,z)+(otevrena?4.7:6.7)-vyska(t);
      if(potreba>nej){ nej=potreba;stred={x,z,y:zem(x,z)+h}; }
    }
    if(stred && hloubka<5 && d>18){
      pridej(a,stred,hloubka+1);pridej(stred,b,hloubka+1);return;
    }
    const l=rozpeti.at(-1)?.konec||0;
    rozpeti.push({a,b,d,s,c,vyska,od:l,konec:l+d});
  }
  let posledni;
  for(let i=1;i<p.length;i++){
    const [x,z]=p[i-1],[u,v]=p[i],d=Math.hypot(u-x,v-z);
    const n=Math.ceil(d/mez);
    for(let j=posledni?1:0;j<=n && n;j++){
      const a=x+(u-x)*j/n,b=z+(v-z)*j/n,bod={x:a,z:b,y:zem(a,b)+h};
      if(posledni)pridej(posledni,bod);
      posledni=bod;
    }
  }
  return rozpeti;
}

export function lanovka(T,scena,data) {
  if(!data.lanovky?.length)return ()=>{};
  const teren=povrch(data),strecha=indexBudov(data.domy||[]);
  const zaklad=(x,z)=>Math.max(teren(x,z),strecha(x,z));
  const site=new Map(),material=new T.MeshLambertMaterial({vertexColors:true});
  const lana=[],pohyby=[];
  const sloupy=model(T,k=>{
    for(const {p,druh} of data.lanovky) {
      const velka=!druh || druh==='cable_car',sed=druh==='chair_lift';
      const bok=velka?3.6:sed?1.84:1.75;
      const osa=podpory(p,druh,(x,z)=>Math.max(zaklad(x,z),zaklad(x+bok,z),zaklad(x-bok,z),
        zaklad(x,z-bok),zaklad(x,z+bok)));
      if(!osa.length)continue;
      for(const r of osa) {
        const smer=Math.atan2(r.s,r.c);
        for(const a of r===osa[0]?[r.a,r.b]:[r.b]){
          const {x,y,z}=a;
          k(0x45535b,x,y+.31,z,bok*2+.97,.4,.47,0,smer);
          const dole=teren(x,z)-.48;
          k(0x858c8c,x,(y+dole)*.5,z,.51,y-dole,.51,0,smer);
          k(0xa6a7a5,x,dole+.62,z,1.22,1.51,1.18,0,smer);
          for(const s of [-1,1]) k(0x313c45,x+s*bok*r.c,y+.145,z-s*bok*r.s,.27,.39,1.56,0,smer);
        }
        const n=Math.max(3,Math.ceil(r.d/9));
        for(const s of [-1,1])for(let i=0;i<n;i++)for(const t of [i/n,(i+1)/n]){
          lana.push(r.a.x+r.s*r.d*t+s*bok*r.c,r.vyska(t),r.a.z+r.c*r.d*t-s*bok*r.s);
        }
      }
      const delka=osa.at(-1).konec;
      const pocet=velka?1:Math.min(14,Math.max(1,Math.floor(delka/(sed?60:135))));
      if(!site.has(sed))site.set(sed,model(T,sed?sedacka:kabina));
      for(const s of [-1,1]) for(let i=0;i<pocet;i++){
        const vuz=new T.Mesh(site.get(sed),material);
        if(!sed && !velka)vuz.scale.set(.6,.713,.445);
        vuz.userData.objev=druh?objev.lanovkaMapa:objev.lanovka;
        scena.add(vuz);
        pohyby.push((cas,p)=>{
          const faze=velka?(cas*8.6/delka+.32)%2:(cas*(sed?2.36:5)/delka+(i+.39)/pocet)%1;
          const t=velka?Math.min(1,(1-Math.abs(1-faze))/.93):faze;
          const f=velka?t*t*(3-2*t):t;
          const d=(s<0?1-f:f)*delka,r=osa.find(r=>r.konec>=d)||osa.at(-1);
          const x=r.a.x+r.s*(d-r.od)+s*bok*r.c,z=r.a.z+r.c*(d-r.od)-s*bok*r.s;
          vuz.position.set(x,r.vyska((d-r.od)/r.d),z);
          vuz.rotation.y=Math.atan2(r.s,r.c)+(s>0?Math.PI:0);
          vuz.visible=!p || Math.hypot(p.x-x,p.z-z)<1050;
        });
      }
    }
  });
  const draha=new T.BufferGeometry();
  draha.setAttribute('position',new T.Float32BufferAttribute(lana,3));
  scena.add(new T.Mesh(sloupy,material),new T.LineSegments(draha,new T.LineBasicMaterial({color:0x293d54})));
  const krok=(cas,p)=>{for(const pohyb of pohyby)pohyb(cas,p);};
  krok(0);
  return krok;
}
