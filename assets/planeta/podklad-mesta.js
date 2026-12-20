// Korekce zbytků střech v hrubém reliéfu. V režimu DMR měřený
// terén neměníme. Nedoplňujeme chybějící údaje v oceánu ani na svazích.
export function terenMesta({size:n,heights,cover,meta,buildings}) {
  if(!meta || meta.dmr5g || meta.zaloha || !buildings.length || !cover) return;
  const src=new Float32Array(heights);
  const maska=new Uint8Array(src.length);
  for(let i=0;i<src.length;i++){
    if(cover[i]!==102 && cover[i]!==50) continue;
    const x=i%n,z=Math.floor(i/n);
    for(let b=Math.max(0,z-2);b<=Math.min(n-1,z+2);b++){
      maska.fill(1,b*n+Math.max(0,x-2),b*n+Math.min(n,x+3));
    }
  }
  // Páry v protilehlých směrech zachovají skutečný sklon i na svahu.
  // Při výrazném výškovém rozdílu mezi protějšími body dáme přednost mapě.
  for(let z=6;z<n-6;z++) for(let x=6;x<n-6;x++){
    const i=x+n*z,h=src[i];
    if(!maska[i] || h<=0) continue;
    let sum=0,vaha=0;
    for(const d of [1,n,n+1,n-1]) for(const r of [2,4,6]){
      const a=src[i+d*r],b=src[i-d*r];
      if(a<=0||b<=0) continue;
      const k=1/(1+((a-b)/(r*1.6))**2);
      sum+=k*(a+b)*.5;
      vaha+=k;
    }
    if(vaha<2.8) continue;
    const odchylka=sum/vaha-h;
    const plaza=cover[i]===102;
    const podil=plaza?.87:meta.gem15?.31:odchylka<0?.69:.38;
    heights[i]=h+Math.max(-10,Math.min(6,odchylka))*podil;
  }
  // Náměstí a přilehlé ulice sdílejí síť, měkký okraj brání vzniku schodu.
  for(let k=0;k<4;k++){
    src.set(heights);
    for(let i=n+1;i<src.length-n-1;i++){
      if(!maska[i] || i%n===0 || i%n===n-1 || src[i]<=0) continue;
      const a=src[i-1],b=src[i+1],c=src[i-n],d=src[i+n];
      if(Math.min(a,b,c,d)<=0) continue;
      const v=(a+b+c+d)*.25-src[i];
      heights[i]+=v*(cover[i]===102?.86:.44);
    }
  }
}
