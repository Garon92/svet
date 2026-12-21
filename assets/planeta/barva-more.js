// Hlubinu nelze vyčíst z modelu povrchu vody. Výškopis na otevřeném
// moři často obsahuje rovinu -0,6 m i falešné kruhové prohlubně.
// Tato optická hloubka mění pouze odstín, pěnu a amplitudu vln.
// Pro fyziku, lodě i hranici skutečné souše zůstává původní terén.
export function hloubkaProVlny({size:n,step,heights:h,hloubky,meta,waterLevel},cil) {
  if(!(meta?.more || meta?.pobrezi || !meta && waterLevel===0))return;
  const vzd=new Float32Array(h.length);
  for(let i=0;i<h.length;i++) {
    if(h[i]<=0 && (!hloubky || hloubky[i]>=0)) vzd[i]=300;
  }
  for(const s of [1,-1]) {
    for(let i=s>0?0:h.length-1;i>=0 && i<h.length;i+=s){
      if(!vzd[i]) continue;
      const x=i%n,radek=i-n*s;
      const vlevo=x>0,vpravo=x<n-1;
      if(s>0?vlevo:vpravo) vzd[i]=Math.min(vzd[i],vzd[i-s]+step);
      if(radek<0 || radek>=h.length)continue;
      vzd[i]=Math.min(vzd[i],vzd[radek]+step);
      if(vlevo)vzd[i]=Math.min(vzd[i],vzd[radek-1]+step*Math.SQRT2);
      if(vpravo)vzd[i]=Math.min(vzd[i],vzd[radek+1]+step*Math.SQRT2);
    }
  }
  for(let i=0;i<h.length;i++) {
    if(vzd[i]<=step)continue;
    const d=vzd[i]-step;
    const podleBrehu=.61+14.4*(1-Math.exp(-d/89));
    const pred=(cil[i]-128)*.125;
    // Zachovej strmý nástup u skalních stěn. Směrem do otevřené
    // vody postupně potlač i chybné odlehlé vzorky výškopisu.
    const u=Math.min(1,d/80);
    const opticka=Math.max(pred,podleBrehu)*(1-u)+podleBrehu*u;
    cil[i]=Math.min(255,Math.round(128+8*opticka));
  }
  // U vysokého útesu může první mokrý uzel ležet hluboko, další už
  // jen na hladině. Nenechat za ním vystoupit jinou umělou mělčinu.
  for(const s of [1,-1])for(let i=s>0?0:h.length-1;i>=0 && i<h.length;i+=s){
    if(vzd[i]<=step) continue;
    const soused=i-s,radek=i-n*s;
    if((s>0?i%n>0:i%n<n-1) && vzd[soused]>0 && vzd[i]>=vzd[soused])
      cil[i]=Math.max(cil[i],cil[soused]-11);
    if(vzd[radek]>0 && vzd[i]>=vzd[radek])cil[i]=Math.max(cil[i],cil[radek]-11);
  }
}
