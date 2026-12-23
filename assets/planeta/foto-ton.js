// Odhad místního kontrastu z pásu kolem horizontu. Vzorkujeme jen
// neprůhledné nepřesvětlené plochy bez listí a modré oblohy.
// Nepřenášíme absolutní expozici snímku do herního osvětlení.
import { omez } from './prostor.js?v=e6a51173';

const med=a=>a.sort((x,y)=>x-y)[a.length>>1];
function rozpeti(k){
  if(!k.detail || k.ztrata>.45 || Math.hypot(k.x,k.z)>145)return;
  const {sirka:w,vyska:h,detail:p}=k;
  const jasy=[],teple=[];
  for(let y=Math.floor(h*.38);y<h*.67;y+=3){
    for(let x=3;x<w-3;x+=4){
      const i=4*(y*w+x),r=p[i],g=p[i+1],b=p[i+2];
      if(p[i+3]<210 || g>239 || g<12 || b>g+18 ||
        g>1.06*r && g>1.11*b || Math.max(r,g,b)-Math.min(r,g,b)>68)continue;
      jasy.push((r+2*g+b)*.25);
      if(g>62&&g<209)teple.push((r-b)/(g+24));
    }
  }
  if(jasy.length<700 || teple.length<230)return;
  jasy.sort((a,b)=>a-b);
  const c=jasy[Math.floor(jasy.length*.91)]-jasy[Math.floor(jasy.length*.09)];
  return {c,t:med(teple),x:k.x,z:k.z};
}

export function barevnost(fotky){
  const m=fotky.map(rozpeti).filter(Boolean);
  if(m.length<3)return;
  const stred=med(m.map(q=>q.c)),ton=med(m.map(q=>q.t));
  const shoda=m.filter(q=>Math.abs(q.c-stred)<46 && Math.abs(q.t-ton)<.105);
  if(shoda.length<3 || shoda.length<=m.length*.5 ||
    !shoda.some(a=>shoda.some(b=>Math.hypot(a.x-b.x,a.z-b.z)>7)))return;
  const x=med(shoda.map(a=>a.x)),z=med(shoda.map(a=>a.z));
  const kontrast=omez((stred-68)/235,0,.32);
  const neutralni=omez((.13-ton)*2.1,0,.34);
  if(kontrast<.01 && neutralni<.01)return;
  return [x,z,kontrast,neutralni];
}
