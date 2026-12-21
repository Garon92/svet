// Číselné pořadí je jen pro test hloubky při kreslení. Fyzika a stíny
// pracují se skutečnou výškou. Vrstva náleží celému objektu i přes šev
// dílů, aby se neměnila při otáčení kamery a při výměně úrovně detailu.
function protinaji(a,b){
  // Test oddělujících os obou obdélníků včetně přesahu obrubníků.
  const x=b.cx-a.cx,z=b.cz-a.cz;
  const cos=Math.abs(a.ux*b.ux+a.uz*b.uz),sin=Math.abs(a.ux*b.uz-a.uz*b.ux);
  return Math.abs(x*a.ux+z*a.uz)<a.d+b.d*cos+b.r*sin &&
    Math.abs(x*a.uz-z*a.ux)<a.r+b.d*sin+b.r*cos &&
    Math.abs(x*b.ux+z*b.uz)<b.d+a.d*cos+a.r*sin &&
    Math.abs(x*b.uz-z*b.ux)<b.r+a.d*sin+a.r*cos;
}

function ramec(a){
  const {x,z,dx,dz,w,len}=a;
  if(len>0){
    const r=w*.5+(w>=5?1.7:.05),d=len*.5+.15,ux=dx/len,uz=dz/len;
    return {a,ux,uz,d,r,cx:x+dx*.5,cz:z+dz*.5,
      rx:Math.abs(ux)*d+Math.abs(uz)*r,rz:Math.abs(uz)*d+Math.abs(ux)*r};
  }
  const d=(a.x1-a.x0)*.5,r=(a.z1-a.z0)*.5;
  return {a,cx:a.x0+d,cz:a.z0+r,rx:d,rz:r,d,r,ux:1,uz:0};
}

export function rozlisVrstvy(dily){
  const veci=[];
  for(const dil of dily){
    for(const a of dil.arealy||[])if(a.typ!=='molo' && a.typ!=='tribuna')veci.push(ramec(a));
    for(const a of dil.cesty||[])veci.push(ramec(a));
  }
  // Rozhoduje geometrie, ne pořadí v mapové odpovědi. Široké hlavní
  // tahy a malá hřiště při soutěži o stejnou rovinu kreslíme výše.
  const vaha=q=>q.a.w || (q.a.typ==='parking'?-3:q.a.typ==='playground'?-2:-1);
  veci.sort((a,b)=>vaha(a)-vaha(b)||b.d*b.r-a.d*a.r||a.cx-b.cx||a.cz-b.cz||a.ux-b.ux||a.uz-b.uz);
  const index=new Map(), blok=x=>Math.floor(x/24);
  for(const q of veci){
    const {cx,cz,rx,rz}=q;
    if(!Number.isFinite(cx+cz+rx+rz))continue;
    const obsazeno=new Set();
    let nad=1;
    for(let i=blok(cx-rx);i<=blok(cx+rx);i++)for(let j=blok(cz-rz);j<=blok(cz+rz);j++){
      const id=i*65536+j;
      let seznam=index.get(id);
      if(!seznam)index.set(id,seznam=[]);
      for(const b of seznam){
        if(b.naposledy===q || !protinaji(b,q))continue;
        b.naposledy=q;
        obsazeno.add(b.a.vrstva);
        if(vaha(b)<vaha(q))nad=Math.max(nad,b.a.vrstva+1);
      }
      seznam.push(q);
    }
    // Nehromadíme malé posuny podél řetězce různě širokých ulic.
    let volno=nad>8?1:nad;
    while(obsazeno.has(volno))volno++;
    q.a.vrstva=Math.min(volno,127);
  }
}
