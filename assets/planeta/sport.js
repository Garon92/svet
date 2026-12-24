// Osa hrací plochy vychází z obrysu, včetně hřišť pootočených vůči síti.
import { meze, uvnitr, vBudove, omez } from './prostor.js?v=c98750fb';
import { plocha } from './zastavba.js?v=c98750fb';

export function osy(p) {
  let nej=Infinity, osa;
  for(let i=0;i<p.length;i++){
    const [x,z]=p[i], [u,v]=p[(i+1)%p.length],d=Math.hypot(u-x,v-z);
    if(d<1) continue;
    const dx=(u-x)/d,dz=(v-z)/d;
    let a=Infinity,b=Infinity,c=-Infinity,e=-Infinity;
    for(const [x,z] of p){
      const m=x*dx+z*dz,n=z*dx-x*dz;
      a=Math.min(a,m);b=Math.min(b,n);c=Math.max(c,m);e=Math.max(e,n);
    }
    const l=c-a,w=e-b;
    if(l*w>=nej) continue;
    nej=l*w;
    osa={x:((a+c)*dx-(b+e)*dz)/2,z:((a+c)*dz+(b+e)*dx)/2,
      dx:w>l?-dz:dx,dz:w>l?dx:dz,l:Math.max(l,w),w:Math.min(l,w)};
  }
  return osa;
}

export const misto=(a,u,v)=>[a.x+u*a.dx-v*a.dz,a.z+u*a.dz+v*a.dx];

function vhodne(a) {
  if(!a || a.w<3 || a.l>250) return;
  if(a.l>=83 && a.l<126 && a.w>47 && a.w<90 && a.l/a.w>1.24 && a.l/a.w<1.98) return 'soccer';
  if(a.l>=22 && a.l<=25 && a.w>9.6 && a.w<12) return 'tennis';
  if(a.l>=27 && a.l<=30 && a.w>14 && a.w<16.2) return 'basketball';
}

export function rozmerHriste(b){
  const a=osy(b.p);
  if(!a || a.w<2.1 || a.l>310) return;
  const pomer=plocha(b.p)/(a.l*a.w);
  const hranate=pomer>.89 && !b.diry?.length;
  const sport=b.sport || (hranate && b.typ==='pitch'?vhodne(a):undefined);
  return {...a,hranate,sport};
}

// Schody mezi sedadly mají kratší nášlap než celé řady. Výšku menší
// než krok postavy používá stejným způsobem vykreslení i chůze.
export const schodyTribuny=(t,i,detail=true)=>detail ?
  (i%6===0 ? Math.ceil(t.vyska/.18) : Math.ceil(t.sirka/.86)) : Math.ceil(t.sirka/2.5);

// Stadion nikdy nevzniká jen z odhadované délky hřiště. Vyžadujeme
// odpovídající plochu stadionu nebo velký prstenec tribun kolem hřiště.
export function pripravSport(data) {
  const pole=data.hriste||[];
  const stadiony=pole.filter(b=>b.typ==='stadium');
  const hrat=pole.filter(b=>b.typ==='pitch'||b.typ==='ice_rink');
  const tribuny=[];
  for(const b of pole) b.osa=rozmerHriste(b);
  const velke=data.buildings.filter(b=>b.p.length>=4 && plocha(b.p)>6500 && b.p.length<950);
  for(const b of hrat) {
    const a=b.osa;
    if(!a || a.l<64 || a.w<39 || !['soccer','rugby','rugby_union','american_football','athletics','australian_football','cricket',undefined].includes(a.sport)) continue;
    const st=stadiony.find(s=>uvnitr(s.p,a.x,a.z));
    const kolem=velke.filter(d=>uvnitr(d.p,a.x,a.z));
    const kruh=kolem.find(d=>d.diry?.some(p=>uvnitr(p,a.x,a.z) && plocha(p)>2400));
    if(!st && !(kruh && (kruh.typ==='stadium' || kruh.p.length>=12 && plocha(kruh.p)>12000))) continue;
    const obvod=kruh||st;
    const box=meze(obvod.p);
    const rozpeti=Math.min(box.x1-box.x0,box.z1-box.z0);
    if(rozpeti<a.w+12 || rozpeti>475 || tribuny.some(t=>Math.hypot(a.x-t.x,a.z-t.z)<60)) continue;
    const oval=pole.some(t=>t.typ==='track' && uvnitr(t.p,a.x,a.z));
    const A=a.l/2+(oval?25:5),B=a.w/2+(oval?12:5);
    // Místo pro tribuny měříme vně čar hřiště. Nevyplňujeme ochozy
    // křivkou přes druhou stranu složitého areálu.
    const n=80;
    const ram=(i,s=0)=>{
      const t=i*2*Math.PI/n;
      const roh=m=>Math.sign(m)*Math.abs(m)**(oval?.84:.46);
      return misto(a,roh(Math.cos(t))*(A+s),roh(Math.sin(t))*(B+s));
    };
    const max=[];
    for(let i=0;i<n;i++) {
      let w=0;
      for(let j=1;j<=38;j+=2){
        if(!uvnitr(obvod.p,...ram(i,j))) break;
        w=j;
      }
      max.push(w);
    }
    max.sort((u,v)=>u-v);
    if(max[14]<5) continue;
    const sirka=Math.min(max[14]*.88,kruh?36:14);
    if(kruh) {
      // Velká část vnějšího prstence bývá převis střechy. U souběžných
      // obrysů pod ní necháme volný prostor směrem k ochozům.
      kruh.prstenec=true;
      for(const d of velke){
        if(d===kruh || ![undefined,'building','yes','roof','stadium','stand','grandstand','sports_centre'].includes(d.typ)) continue;
        if(!d.diry?.length && d.p.length>=6 && d.p.filter(p=>uvnitr(kruh.p,...p)).length>d.p.length*.67 &&
           d.p.some(([x,z])=>Math.hypot(x-a.x,z-a.z)<a.l*.65)) d.prstenec=true;
      }
    }
    for(const d of kolem){
      if(d.typ && !['stadium','building','yes','grandstand','sports_centre','roof','stand'].includes(d.typ)) continue;
      d.typ='stadium';
      // Při ztrátě vnitřního prstence v dlaždici lze použít podrobnější
      // obrys z mapy stadionu. U ostatních domů žádný otvor nevymýšlíme.
      const dira=st?.diry?.find(p=>uvnitr(p,a.x,a.z) && p.every(v=>uvnitr(d.p,...v)));
      if(!d.diry?.length && dira) d.diry=[dira];
    }
    pripravPlast(data,[obvod.p,...kolem.map(d=>d.p)],st?.p||obvod.p);
    const sirkaTribuny=Math.max(3,Math.floor(sirka));
    const hrany=[];
    for(let i=0;i<n;i++)hrany.push([ram(i),ram(i,sirkaTribuny)]);
    tribuny.push({x:a.x,z:a.z,hrany,sirka:sirkaTribuny,typ:'tribuna',obvod:kruh?.p});
    b.stadion=true;
  }
  data.tribuny=tribuny;
  if(data.meta) data.meta.stadiony=tribuny.length;
}

// Dva obrysy rozdělené hranicí dlaždice mají rovnoběžné hrany na téže
// svislé nebo vodorovné přímce a překrývají se aspoň v délce osmi metrů.
function rez(p,q) {
  for(const o of [0,1]) for(let i=0,j=p.length-1;i<p.length;j=i++) {
    if(Math.abs(p[i][o]-p[j][o])>.15 || Math.abs(p[i][1-o]-p[j][1-o])<8) continue;
    const a=Math.min(p[i][1-o],p[j][1-o]),b=Math.max(p[i][1-o],p[j][1-o]);
    for(let k=0,m=q.length-1;k<q.length;m=k++) {
      if(Math.abs(q[k][o]-q[m][o])>.15 || Math.abs(q[k][o]-p[i][o])>.6) continue;
      if(Math.min(b,Math.max(q[k][1-o],q[m][1-o]))-Math.max(a,Math.min(q[k][1-o],q[m][1-o]))>8) return true;
    }
  }
  return false;
}

// Věže, ochozy a tribuny uvnitř obrysu patří ke stadionu, okna bytů na nich
// nebyla by na místě. Prstenec, který v mapě visí ve vzduchu, dostane sloupy.
function pripravPlast(data,obrysy,cely) {
  const obecne=[undefined,'building','yes','building_part','part'];
  // Plášť bývá rozdělený na úzké díly, které obrys kousek přesahují.
  const {x0:l,x1:r,z0:h,z1:o}=meze(cely),kx=(l+r)/2,kz=(h+o)/2,dosah=Math.hypot(r-l,o-h)*.65;
  let kolo=0;
  const patri=([x,z])=>obrysy.some(p=>uvnitr(p,x,z) || !kolo && uvnitr(p,kx+(x-kx)*.95,kz+(z-kz)*.95));
  const dily=[];
  let zbyle=data.buildings.filter(d=>d.p.every(([x,z])=>Math.hypot(x-kx,z-kz)<dosah));
  for(;kolo<3;kolo++) {
    const pridane=[],dal=[];
    // Hranice mapové dlaždice stadion rozřízne. Odříznutý kus s ním má
    // společnou rovnou hranu, sousední dům se ho dotýká nanejvýš rohem.
    for(const d of zbyle)
      (d.p.filter(patri).length>d.p.length*.6 || obecne.includes(d.typ) && obrysy.some(p=>rez(p,d.p)) ? pridane : dal).push(d);
    if(!pridane.length) break;
    dily.push(...pridane);
    obrysy=pridane.filter(d=>plocha(d.p)>150).map(d=>d.p);
    zbyle=dal;
  }
  for(const d of dily) if(obecne.includes(d.typ) && !d.prodejna) d.typ='grandstand';
  const visi=dily.filter(d=>d.spodek>4 && plocha(d.p)>9000).sort((a,b)=>plocha(b.p)-plocha(a.p))[0];
  if(!visi || dily.some(d=>d!==visi && !(d.spodek>2) && plocha(d.p)>plocha(visi.p)*.93)) return;
  const {x0,x1,z0,z1}=meze(visi.p),x=(x0+x1)/2,z=(z0+z1)/2;
  let zbyva=0;
  for(let i=0,j=visi.p.length-1;i<visi.p.length;j=i++) {
    const [a,b]=visi.p[j],[u,v]=visi.p[i],l=Math.hypot(u-a,v-b);
    for(let s=zbyva;s<l;s+=11) {
      // Sloup stojí dva metry uvnitř obrysu, aby ho převis zakryl.
      const px=a+(u-a)*s/l,pz=b+(v-b)*s/l,r=Math.hypot(px-x,pz-z),k=(r-2)/r,cx=x+(px-x)*k,cz=z+(pz-z)*k;
      if(!dily.some(d=>!(d.spodek>2) && uvnitr(d.p,cx,cz)))
        data.buildings.push({id:`sloup-${px|0}-${pz|0}`,p:[[cx-.7,cz-.7],[cx+.7,cz-.7],[cx+.7,cz+.7],[cx-.7,cz+.7]],h:visi.spodek,typ:'pillar'});
    }
    zbyva=((zbyva-l)%11+11)%11;
  }
}

// Počítáme i trojúhelníky, jejichž vrchol leží těsně za čarou. Jinak
// se kraj kurtu zvedne do svahu a úzká plocha obsahuje jen dva uzly.
// Malá hřiště s navazujícím výběhem sdílejí terasu, pokud si jsou
// výškově blízká. Sousedící úrovně oddělené svahem zůstanou samostatné.
export function srovnejHriste(data) {
  const {size:n,step,heights:h,cover,hriste,hloubky}=data;
  if(!hriste?.length) return;
  const c=(n-1)/2,plochy=[],styk=new Map();
  function rodic(p) {
    while(p.rodic) p=p.rodic;
    return p;
  }
  for(const b of hriste){
    const a=b.osa;
    if(!['pitch','ice_rink'].includes(b.typ) || !a?.hranate || a.w<7 || a.l>178 || a.l<11) continue;
    const {x,z,dx,dz,l,w}=a;
    const jadro=[],okoli=[],vysky=[];
    let mokro=false;
    const presah=step*3.1;
    const minX=Math.max(-c,Math.ceil((b.x0-presah)/step)),maxX=Math.min(c,Math.floor((b.x1+presah)/step));
    const minZ=Math.max(-c,Math.ceil((b.z0-presah)/step)),maxZ=Math.min(c,Math.floor((b.z1+presah)/step));
    const polomer=step*(Math.abs(dx)+Math.abs(dz));
    for(let j=minZ;j<=maxZ;j++) for(let i=minX;i<=maxX;i++) {
      const k=(j+c)*n+i+c;
      const u=i*step-x,v=j*step-z;
      const pod=Math.abs(u*dx+v*dz)-l/2,bok=Math.abs(v*dx-u*dz)-w/2;
      const odsazeni=Math.hypot(Math.max(0,pod),Math.max(0,bok));
      if(odsazeni>presah)continue;
      if(h[k]<=0 || cover?.[k]===80 || hloubky?.[k]>0) {
        if(odsazeni<step*.6)mokro=true;
        continue;
      }
      if(pod<=0 && bok<=0 && vBudove(b,i*step,j*step)) {
        jadro.push(k);vysky.push(h[k]);
      }
      const okraj=Math.max(pod-polomer,bok-polomer,odsazeni-step*1.415);
      const t=omez(1-okraj/(1.65*step),0,1);
      if(t>0)okoli.push({k,sila:t*t*(3-2*t),vnitrni:Math.max(pod,bok)<=0});
    }
    if(!vysky.length) continue;
    vysky.sort((a,b)=>a-b);
    const stred=Math.floor(vysky.length/2);
    const m=(vysky[stred]+vysky[vysky.length-1-stred])*.5;
    const rozsah=vysky.at(-1)-vysky[0];
    // Prudký izolovaný zlom nebo přesah do vody nejsou doklad pro
    // vysoký násep. U vody ponecháme původní omezenou opravu jádra.
    if(rozsah>Math.min(23,l*.32+3))continue;
    if(mokro) {
      if(rozsah<=11 && vysky.length>=6) for(const k of jadro) h[k]+=omez(m-h[k],-2.8,2.8);
      continue;
    }
    const p={b,okoli,min:m,max:m,soucet:m*jadro.length,vaha:jadro.length};
    plochy.push(p);
    for(const {k,sila} of okoli){
      if(sila<1)continue;
      const r=styk.get(k);
      if(!r){styk.set(k,p);continue;}
      const q=rodic(r),t=rodic(p);
      if(q===t || Math.max(q.max,t.max)-Math.min(q.min,t.min)>1.65)continue;
      t.rodic=q;
      q.min=Math.min(q.min,t.min); q.max=Math.max(q.max,t.max);
      q.soucet+=t.soucet;q.vaha+=t.vaha;
    }
  }
  const uzly=new Map();
  for(const p of plochy) {
    const q=rodic(p),m=q.soucet/q.vaha;
    p.cil=m;
    for(const {k,sila,vnitrni} of p.okoli){
      if(hloubky?.[k]<0 &&
        [1,-1,n,-n,n-1,1-n].some(d=>cover?.[k+d]===80))continue;
      const vaha=sila*(vnitrni?10:1),u=uzly.get(k);
      const strop=sila===1 ? m : Infinity;
      if(!u)uzly.set(k,{cil:vaha*m,vaha,sila,strop});
      else {u.cil+=vaha*m;u.vaha+=vaha;u.sila=Math.max(u.sila,sila);u.strop=Math.min(u.strop,strop);}
    }
  }
  for(const [k,{cil,vaha,sila,strop}] of uzly)h[k]+=sila*omez(Math.min(strop,cil/vaha)-h[k],-13,10);
  // Společný vrchol dvou stupňů leží na nižší úrovni. Nad ní doplníme
  // vyšší hrací plochu a opěrnou stěnu z přesného obvodu vektorové mapy.
  for(const {b,okoli,cil} of plochy) {
    let rozdil=0,presah=0;
    for(const {k,sila} of okoli) if(sila===1) {
      rozdil=Math.max(rozdil,cil-h[k]);
      presah=Math.max(presah,h[k]-cil);
    }
    if(rozdil>.025 && rozdil<13 && presah<.04) b.terasa=cil;
  }
  if(data.meta)data.meta.rovnaHriste=plochy.length;
}

// Odhad počtu kurtů jen u společné obdélníkové plochy běžných rozměrů.
// Pootočení o 90° zohledňuje řadu více kurtů vedle sebe.
export function kurty(a) {
  if(a.sport!=='tennis'||a.w<18 || a.l>178)return;
  let nejlepsi, chyba=Infinity;
  for(const otocit of [false,true]){
    const {x,z,dx,dz,l,w}=a;
    const osa=otocit?{...a,x,z,dx:-dz,dz:dx,w:l,l:w}:a;
    for(let i=1;i<=5;i++)for(let j=1;j<=10;j++){
      const l=osa.l/i,w=osa.w/j;
      if(l<26 || l>41 || w<12.5 || w>21 || i*j>24)continue;
      const rozdil=Math.abs(l-35)+1.9*Math.abs(w-17.5);
      if(rozdil>=chyba)continue;
      chyba=rozdil;
      nejlepsi=Array.from({length:i*j},(_,k)=>{
        const [x,z]=misto(osa,l*(Math.floor(k/j)-(i-1)/2),w*(k%j-(j-1)/2));
        return {...osa,x,z,l,w};
      });
    }
  }
  return nejlepsi;
}

// Posun dvou sousedních hran směrem do oválu zachová délku rovinek.
// U členité plochy nebo úzké rozběhové dráhy vykreslíme pouze okraje.
export function drahy(b,cara) {
  const {p,osa:a}=b;
  const okraj=(r,w,h)=>{for(let i=0;i<r.length;i++)cara(r[i],r[(i+1)%r.length],w,0xf4e8d5,h);};
  for(const r of [p,...b.diry])okraj(r,.11,.061);
  if(!a || a.w<42 || a.l<88 || a.l>226 || a.l/a.w>2.65 || p.length<10 || p.length>165 ||
     b.diry.length>1 || !uvnitr(p,a.x,a.z))return;
  const smer=Math.sign(p.reduce((s,[x,z],i)=>{
    const [u,v]=p[(i+1)%p.length];
    return s+x*v-z*u;
  },0));
  const norm=p.map(([x,z],i)=>{
    const [u,v]=p[(i+1)%p.length],f=smer/(Math.hypot(u-x,v-z)||1);
    return [(z-v)*f,(u-x)*f];
  });
  const diry=b.diry[0]&&osy(b.diry[0]);
  const pocet=omez(Math.floor((diry?(a.w-diry.w)/2:a.w*.078)/1.22),0,8);
  for(let k=1;k<=pocet;k++){
    const r=p.map(([x,z],i)=>{
      const [u,v]=norm[i],[m,n]=norm.at(i-1),d=k*1.22/Math.max(1,1+u*m+v*n);
      return [x+(u+m)*d,z+(v+n)*d];
    });
    if(!r.every(q=>vBudove(b,...q)))break;
    okraj(r,.087,.06);
  }
}

export function lajny(b,detail,{cara,tyc,sit}) {
  const a=b.osa;
  if(!a?.hranate || !a.sport || a.l<11 || a.w<5) return;
  if(!b.kurt) {
    const rozpis=kurty(a);
    if(rozpis){
      for(const osa of rozpis)lajny({osa,kurt:true},detail,{cara,tyc,sit});
      return;
    }
  }
  const poloha=(u,v)=>misto(a,u,v);
  const bila=0xf8f4e3;
  const linka=(x,y,x1,y1,w=.112)=>cara(poloha(x,y),poloha(x1,y1),w,bila,.086);
  function kruh(x,y,r,od=0,do_=2*Math.PI){
    const n=detail?38:20;
    for(let i=0;i<n;i++){
      const t=od+(do_-od)*i/n,u=od+(do_-od)*(i+1)/n;
      linka(x+r*Math.cos(t),y+r*Math.sin(t),x+r*Math.cos(u),y+r*Math.sin(u));
    }
  }
  const tenis=a.sport==='tennis'||a.sport==='padel', kos=a.sport==='basketball';
  const odrazena=a.sport==='volleyball'||a.sport==='beachvolleyball';
  const fotbal=['soccer','futsal','football'].includes(a.sport);
  const amerika=a.sport==='american_football';
  if(!fotbal && !tenis && !kos && !amerika && !odrazena) return;
  const l=Math.min(a.l*.481,tenis?11.885:kos?14:odrazena?9:amerika?54.86:55);
  const w=Math.min(a.w*.481,tenis?5.485:kos?7.5:odrazena?4.5:amerika?24.38:36);
  if(l/w>3.1 || l/w<1.13 || tenis && !b.kurt && a.w>21) return;
  linka(0,-w,0,w);
  const stred=(fotbal||kos)&&!amerika;
  if(stred) kruh(0,0,Math.min(w*.28,kos?1.8:9.15));
  if(amerika)for(let i=-9;i<=9;i++) if(i)linka(l*i/12,-w,l*i/12,w);
  if(detail && (tenis||odrazena)){
    const h=tenis?1.05:2.4;
    for(const s of [-1,1])tyc(poloha(0,(w+.42)*s),0,h+.12,.045,0x39464d);
    sit(poloha(0,-w-.4),poloha(0,w+.4),tenis?.07:h-1,h,0xd7d8d0);
  }
  for(const s of [-1,1]){
    linka(-l,s*w,l,s*w); linka(s*l,-w,s*l,w);
    if(tenis){
      linka(-l,s*w*.75,l,s*w*.75); linka(0,0,s*l*.54,0);
      linka(s*l*.54,-w*.75,s*l*.54,w*.75);
    }else if(odrazena) linka(s*l/3,-w,s*l/3,w);
    else if(kos || fotbal){
      for(const vel of (kos?[5.8]:[5.5,16.5])){
        const r=Math.min(w*.74,kos?2.45:(3.66+vel)*Math.min(1,l/48)),x=l-Math.min(l*.32,vel);
        linka(s*x,-r,s*x,r);
        for(const v of [-r,r])linka(s*x,v,s*l,v);
      }
      if(kos && w>5){
        kruh(s*(l-5.8),0,1.8);
        if(detail){
          tyc(poloha(s*(l+.25),0),0,3.55,.069,0x445661);
          sit(poloha(s*(l-.6),-.92),poloha(s*(l-.6),.92),2.95,4.03,0xc0d3d4,false);
          cara(poloha(s*(l+.25),0),poloha(s*(l-.7),0),.13,0x495968,3.5);
          for(let i=0;i<12;i++){
            const t=i*Math.PI/6,roh=t=>poloha(s*(l-.93)+.235*Math.cos(t),.235*Math.sin(t));
            cara(roh(t),roh(t+.524),.06,0xdb4c26,3.05);
          }
        }
      } else if(detail && fotbal) {
        const v=Math.min(3.66,w*.23),h=v<2?2:2.44;
        for(const u of [-v,v]){
          tyc(poloha(s*l,u),0,h,.066,bila);
          sit(poloha(s*l,u),poloha(s*(l+1.6),u),0,h,0xc8d3ca);
        }
        cara(poloha(s*l,v),poloha(s*l,-v),.135,bila,h);
        sit(poloha(s*l,v),poloha(s*l,-v),h-.128,h,bila,false);
        sit(poloha(s*(l+1.6),v),poloha(s*(l+1.6),-v),0,h,0xc8d3ca);
      }
    }
  }
}
