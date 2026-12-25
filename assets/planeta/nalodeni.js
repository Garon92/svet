import { meze, omez, povrch, uvnitr } from './prostor.js?v=bfd31c0c';

// Přístaviště se od běžného konce ulice pozná podle společného
// koncového bodu na vodní lince. Směr nájezdu určuje pozemní cesta.
// Kresba a kolize používají tutéž výšku horní plochy.
export function vyskaMola(b,x,z) {
  return b.sklon ? b.y+b.sklon*((x-b.x)*b.dx+(z-b.z)*b.dz) : b.y;
}

function vlastniMolo(mola,x,z){
  for(const m of mola) {
    if(m.plocha && uvnitr(m.p,x,z))return true;
    for(let i=1;i<m.p.length;i++){
      const [a,b]=m.p[i-1],[u,v]=m.p[i],dx=u-a,dz=v-b;
      const t=omez(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1),0,1);
      if((x-a-t*dx)**2+(z-b-t*dz)**2<16)return true;
    }
  }
  return false;
}

export function pristavniRampy(data){
  const {size:n,step,heights:h,hloubky,roads,pristavy,nabrezi}=data;
  if(!data.pasBrehu || !pristavy?.length)return;
  const linky=pristavy.filter(b=>b.typ==='linka').flatMap(b=>[b.p[0],b.p.at(-1)]);
  if(!linky.length)return;
  const mola=pristavy.filter(t=>t.typ==='molo');
  const teren=povrch(data),stred=(n-1)/2;
  const rampy=[];
  for(const t of roads) {
    if(t.most || t.koleje || t.tunel || t.p.length<2 || !(t.w>=1 && t.w<=12)) continue;
    for(const zacatek of [true,false]){
      const [x,z]=zacatek?t.p[0]:t.p.at(-1),[u,v]=zacatek?t.p[1]:t.p.at(-2);
      if(Math.max(Math.abs(x),Math.abs(z))>1240 || teren(x,z)>0)continue;
      if(!linky.some(([a,b])=>(x-a)**2+(z-b)**2<9) ||
         rampy.some(b=>(b.x-x)**2+(b.z-z)**2<10) || vlastniMolo(mola,x,z))continue;
      const l=Math.hypot(u-x,v-z);
      if(l<5)continue;
      const dx=(u-x)/l,dz=(v-z)/l;
      let breh=0;
      while(breh<Math.min(30,l) && teren(x+dx*breh,z+dz*breh)<=0)breh+=.4;
      if(breh>26 || breh>l-2.8)continue;
      const delka=Math.min(l,breh+10);
      const vyska=teren(x+dx*delka,z+dz*delka);
      if(vyska<.24 || vyska>8.5 || vlastniMolo(mola,x+dx*breh,z+dz*breh))continue;
      // Výškopis mívá nad terminálem hodnotu vzdálenější silnice
      // nebo střechy. Snížíme pouze přístup od okraje po první uzly
      // souše. Útes ani základ pod skutečným molem nenahrazujeme.
      const r=t.w*.5+.24;
      const a=Math.round((x+breh*dx)/step),b=Math.round((z+breh*dz)/step);
      const limit=Math.ceil((34+r)/step),podklad=[];
      for(let j=Math.max(-stred,b-limit);j<=Math.min(stred,b+limit);j++)
        for(let i=Math.max(-stred,a-limit);i<=Math.min(stred,a+limit);i++){
          const k=(j+stred)*n+stred+i;
          const s=i*step-x,w=j*step-z;
          const napric=Math.abs(s*dz-w*dx)-r;
          const pod = s*dx+w*dz;
          const vzd=Math.hypot(Math.max(napric,0),Math.max(breh-pod,pod-delka,0));
          if(vzd>32 || hloubky?.[k]>0 && h[k]>0)continue;
          const sila=omez((32-vzd)/21,0,1);
          if(h[k]<=0) {
            if(nabrezi && vzd<=step*1.1)podklad.push([k,h[k],0]);
            continue;
          }
          if(h[k]>10.5)continue;
          const cil=.81+.115*pod;
          const pokles=sila*sila*(3-2*sila)*omez(h[k]-cil,0,5.3);
          if(pokles>0)podklad.push([k,Math.max(.25,h[k]-pokles)]);
        }
      const upravy=[];
      for(const [k,v,zed] of podklad) {
        upravy.push([k,h[k],nabrezi?.[k]]);
        h[k]=v;
        if(zed===0)nabrezi[k]=0;
      }
      const vrch=teren(x+dx*delka,z+dz*delka)+.066;
      const y=omez(Math.min(vrch,.92),vrch-.15*delka,Math.max(vrch,.92));
      if(y>1.65 || y<.21) {
        for(const [k,v,zed] of upravy){
          h[k]=v;
          if(nabrezi)nabrezi[k]=zed;
        }
        continue;
      }
      if(hloubky)for(const [k] of podklad)if(h[k]>0)hloubky[k]=-h[k];
      const roh=(s,u)=>[x+dx*s+dz*u,z+dz*s-dx*u];
      const p=[roh(-.34,r),roh(-.34,-r),roh(delka,-r),roh(delka,r)];
      rampy.push({typ:'molo',p,...meze(p),y,x,z,dx,dz,sklon:(vrch-y)/delka,plocha:true,rampa:true});
    }
  }
  if(rampy.length) {
    data.rampy=rampy;
    if(data.meta)data.meta.rampy=rampy.length;
  }
}
