// Jednotky větrání, strojovny a komíny jsou stylizované. Je-li v mapě
// komín, dostane přednost jeho poloha. Výšku střechy pod všemi rohy
// spočteme ze stejných trojúhelníků jako při chůzi po střeše.
import { DIL, omez, generator, vBudove, vyskaStitu } from './prostor.js?v=423d6fd3';
import { typ } from './ctvrt.js?v=423d6fd3';
import { zed } from './ucel.js?v=423d6fd3';
import { kominyDomu, zvykKominu } from './kominy.js?v=423d6fd3';
import { vikyreDomu, zvykPodkrovi, kresliVikyr } from './vikyre.js?v=423d6fd3';

// Osa podél nejdelší stěny, směr dovnitř a průměrná hloubka domu.
function osaDomu(p){
  let L=0,x0,z0,dx,dz,obsah=0;
  for(let i=0,j=p.length-1;i<p.length;j=i++){
    const [x,z]=p[j],[u,v]=p[i],l=Math.hypot(u-x,v-z);
    obsah+=x*v-u*z;
    if(l>L){L=l; x0=x; z0=z; dx=(u-x)/l; dz=(v-z)/l;}
  }
  const smer=Math.sign(obsah);
  return {L,x0,z0,dx,dz,nx:-dz*smer,nz:dx*smer,obsah,sirka:L ? Math.abs(obsah)/(2*L) : 0};
}

export function pripravStrechy(domy,profil,strecha,meta){
  const chladno=['stred','sever','vysocina'].includes(profil.region), sirkaZeme=profil.bod?.[1] ?? 50;
  const zvyk=zvykKominu(profil.stat,profil.region,sirkaZeme), podkrovi=zvykPodkrovi(profil.stat,profil.region,sirkaZeme);
  const dlazdice=new Map();
  let celkem=0,kominy=0,primo=0,pokusy=0,naStrese=0,vikyre=0;
  // Známé polohy mají přednost i v dlaždici plné střech bez údajů.
  const prednost=domy.filter(d=>d.komin);
  for(const d of prednost.length ? prednost.concat(domy.filter(d=>!d.komin)) : domy){
    if(celkem>=3100 || pokusy>23800)break;
    if(d.nastavby || d.svatyne || d.zed && d.zed!==zed.svetlik && d.zed!==zed.terminal && d.zed!==zed.vetrani ||
       d.clanek || d.podchod && !d.pruchod || d.sklenik || d.kamen || d.hospodarska || d.stadion ||
       d.arch===typ.chram || d.p.length>62 || d.diry?.length>6 || d.vyska<(d.krov ? 2.2 : 3.6) && !d.komin ||
       Math.min(d.x1-d.x0,d.z1-d.z0)<4 || ['jehlan','pagoda','dome','onion','valena'].includes(d.modelStrechy))continue;
    if(d.krov && !d.komin){ osadStrechu(d); continue; }
    const komin=d.komin || d.stit && zvyk[0]>=.3 && d.arch!==typ.hala && d.arch!==typ.dvorec && d.arch!==typ.novy &&
      d.styl<(chladno || d.arch===typ.radovy?.83:.44);
    const vytah=!d.stit && d.vyska>=13 && (d.bytovy || [typ.bytovy,typ.novy,typ.letovisko].includes(d.arch) || d.rada);
    const vzduch=!d.stit && !vytah && (d.vyska>=19 || d.obchodniDum || d.arch===typ.hala ||
      [typ.kancelare,typ.sklo,typ.obchod,typ.skola].includes(d.arch) && d.vyska>=6);
    if(!komin && !vytah && !vzduch)continue;
    const cx=(d.x0+d.x1)*.5,cz=(d.z0+d.z1)*.5;
    const id=Math.floor(cx/DIL)*1000+Math.floor(cz/DIL);
    let zbyva=dlazdice.get(id) ?? 69;
    if(!zbyva || !d.komin && Math.max(Math.abs(cx),Math.abs(cz))>1024)continue;
    const {p}=d;
    const {L,x0,z0,dx,dz,nx,nz,obsah,sirka}=osaDomu(p);
    if(!L || !d.komin && (Math.abs(obsah)<(komin?105:254) || L<(komin?4:6)))continue;
    const r=komin?(d.arch===typ.radovy || d.vyska>10 ? .58:.375):vytah?2.12:1.55;
    const s=komin?.344:vytah?1.52:1.01;
    const druh=komin?'komin':vytah?'vytah':'vzduch';
    function pripoj(x,z,mapa=false){
      pokusy++;
      if(!zbyva || celkem>=3100 || d.nastavby?.some(a=>Math.hypot(a.x-x,a.z-z)<2.5*r+1.6))return false;
      let min=Infinity,max=-Infinity;
      for(const [u,v] of [[0,0],[-r,-s],[r,-s],[-r,s],[r,s]]){
        const a=x+dx*u-dz*v,b=z+dz*u+dx*v;
        if(!vBudove(d,a,b))return false;
        const h=d.y+(d.stit?vyskaStitu(d,a,b):0);
        if(strecha(a,b)>h+.025)return false;
        min=Math.min(min,h);max=Math.max(max,h);
      }
      if(max-min>1.17 || d.stit && !mapa && max<d.y+d.hreben*.51)return false;
      const vrch=max+(komin?1.13+d.styl*.47:vytah?2.19:1.17);
      (d.nastavby??=[]).push({x,z,dx,dz,r,s,od:min-.12,vrch,druh,mapa});
      d.dosah=Math.max(d.dosah || d.y+(d.hreben || 0),vrch);
      celkem++;
      if(komin)kominy++;
      if(mapa)primo++;
      zbyva--;
      return true;
    }
    if(d.komin)pripoj(d.komin.x,d.komin.z,true);
    else {
      const n=omez(Math.round(L/(komin?15:vytah?22:27)),1,4);
      const hloubka=omez(sirka*.47,komin?1.96:3.72,komin?8.2:10.1);
      const okraj=komin?.23+d.styl*.145:.5;
      for(let j=0;j<n && zbyva;j++){
        const u=(j+(j%2?1-okraj:okraj))*L/n;
        const bod=h=>pripoj(x0+dx*u+nx*h,z0+dz*u+nz*h);
        if(!bod(hloubka) && !bod(hloubka*.68) && n===1)pripoj(cx,cz);
      }
    }
    dlazdice.set(id,zbyva);
  }
  // Komíny a vikýře nad krovem. Bývá je nosit většina domů ve čtvrti, mají proto vlastní rozpočet.
  function osadStrechu(d){
    const cx=(d.x0+d.x1)*.5,cz=(d.z0+d.z1)*.5;
    if(naStrese>=9000 || Math.max(Math.abs(cx),Math.abs(cz))>1152)return;
    const volno=(o,v)=>{
      for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        const x=o.x+a*o.r*o.dx-b*o.s*o.dz, z=o.z+a*o.r*o.dz+b*o.s*o.dx;
        if(!vBudove(d,x,z) || strecha(x,z)>v+.03)return false;
      }
      return !d.nastavby?.some(a=>Math.hypot(a.x-o.x,a.z-o.z)<Math.hypot(a.r,a.s)+Math.hypot(o.r,o.s)+.25);
    };
    const pridej=o=>{ (d.nastavby??=[]).push(o); d.dosah=Math.max(d.dosah || d.y+d.hreben,o.vrch); naStrese++; };
    const m2=(d.x1-d.x0)*(d.z1-d.z0);
    if(m2>=44)for(const o of kominyDomu(d,zvyk)){
      o.od=Math.min(...[-1,1].map(a=>d.y+vyskaStitu(d,o.x-a*o.s*o.dz,o.z+a*o.s*o.dx)),...[-1,1].map(a=>d.y+vyskaStitu(d,o.x+a*o.r*o.dx,o.z+a*o.r*o.dz)))-.3;
      if(!volno(o,d.y+d.hreben))continue;
      o.druh='komin'; pridej(o); kominy++;
    }
    if(m2>=40)for(const o of vikyreDomu(d,podkrovi))if(volno(o,o.vrch)){ pridej(o); vikyre++; }
  }
  if(meta)Object.assign(meta,{nastavby:celkem+naStrese,kominy,kominyMapa:primo,vikyre});
}

// Ploché střechy světa: výlez na střechu, nádrže na vodu, sluneční ohřev, satelity,
// výztuž nedostavěného patra a dřevěné věže New Yorku. Mapa je nezná, podíly
// podle zemí má mistni-raz.js, polohu na střeše určí stálá náhoda domu.
const nadrze={
  // [poloměr, výška nebo délka, nejnižší a nejvyšší podstavec, barvy]
  c:[.56,1.35,.35,1.1,[0x24262a,0x24262a,0x2b2c2e,0x24262a,0xd9d9d1,0x31609c]],
  m:[.66,.86,.2,.9,[0x2d6db0,0x3279bd,0x2a5f99]],
  b:[.56,1.35,.3,1,[0xe4e3dc,0xdedfd9,0xd3d6d3,0x2b2c2e]],
  o:[.55,1.3,1.5,3.2,[0xd8702a,0xcf6526,0xd8702a,0x2f69a8]],
  n:[.6,1.75,.6,1.1,[0xc3c9cc,0xb8bfc3]],
  l:[.47,1.55,.7,1.5,[0xc3c9cc,0xb8bfc3]],
  s:[.27,1.3,1.35,1.35,[0xe6e6e1]],
  d:[1.75,3.3,3.1,3.7,[0x6d5643,0x5d4a3b,0x7a6450]],
};
const lezici=new Set(['VNM','THA','LAO','KHM','PHL','MMR','MYS']);

export function vystrojStrechy(domy,profil,strecha,meta,sirkaZeme=0){
  const raz=profil.raz;
  if(!raz || Math.max(raz.nadrz,raz.talir,raz.zelezo||0,raz.vez||0)<.03) return;
  const dlazdice=new Map(), pocty={nadrzeStrech:0,talire:0,vylezy:0};
  // Družice stojí nad rovníkem. Čím dál od něj, tím blíž obzoru se talíř dívá.
  const naklon=omez(90-1.15*Math.abs(sirkaZeme),14,78)*Math.PI/180, kRovniku=sirkaZeme<0 ? -1 : 1;
  // V hustém městě by rozpočet došel dřív než domy. Začneme těmi nejblíž místu přistání.
  const dal=d => Math.max(0,d.x0,-d.x1)**2+Math.max(0,d.z0,-d.z1)**2;
  let celkem=0;
  for(const d of domy.slice().sort((a,b)=>dal(a)-dal(b))){
    if(celkem>=5600) break;
    if(d.stit || d.svatyne || d.modelStrechy || d.zed || d.clanek || d.podchod && !d.pruchod || d.sklenik || d.kamen || d.hospodarska ||
       d.stadion || d.hrad || d.sidlo || d.schody || d.obchodniDum || d.sportovniHala || d.vyska<2.7 || d.vyska>115 ||
       [typ.chram,typ.palac,typ.sklo,typ.hala].includes(d.arch) || d.p.length>26) continue;
    const cx=(d.x0+d.x1)*.5,cz=(d.z0+d.z1)*.5;
    if(Math.max(Math.abs(cx),Math.abs(cz))>1024) continue;
    const id=Math.floor(cx/DIL)*1000+Math.floor(cz/DIL);
    let zbyva=dlazdice.get(id) ?? 130;
    const osa=osaDomu(d.p), m2=Math.abs(osa.obsah)*.5;
    if(zbyva<=0 || osa.L<4 || m2<18) continue;
    const los=generator(['vystroj',Math.round(d.x0*4),Math.round(d.z0*4)]);
    const {L,x0,z0,dx,dz,nx,nz,sirka}=osa, patra=Math.max(1,Math.round(d.vyska/3.1));
    const misto=(u,h)=>[x0+dx*u+nx*h,z0+dz*u+nz*h];
    const volno=(x,z,r,s)=>[[0,0],[-r,-s],[r,-s],[-r,s],[r,s]].every(([u,v])=>{
      const a=x+dx*u-dz*v, b=z+dz*u+dx*v;
      return vBudove(d,a,b) && strecha(a,b)<=d.y+.03;
    });
    function pridej(o){
      (d.nastavby??=[]).push({dx,dz,r:0,s:0,od:d.y-.1,...o});
      if(o.r) d.dosah=Math.max(d.dosah || d.y+(d.hreben || 0),o.vrch);
      celkem++; zbyva--;
      return d.nastavby.at(-1);
    }
    let vylez;
    if(patra>=2 && patra<9 && m2>44 && los()<raz.vystup){
      const r=1.7,s=1.25;
      for(const [u,h] of [[r+.3,sirka-s-.25],[L-r-.3,sirka-s-.25],[L*.5,sirka*.55]]){
        const [x,z]=misto(u,h);
        if(!volno(x,z,r+.1,s+.1)) continue;
        vylez=pridej({x,z,r,s,vrch:d.y+2.3+.35*los(),druh:'vylez'});
        pocty.vylezy++;
        break;
      }
    }
    const vez=raz.vez && d.vyska>=17 && m2>140 && los()<raz.vez;
    if(vez || patra<9 && los()<raz.nadrz){
      const druh=vez ? 'd' : raz.druh==='n' && lezici.has(profil.stat) ? 'l' : nadrze[raz.druh] ? raz.druh : 'b';
      const [R,H,nejmin,nejvic,barvy]=nadrze[druh], naLezato=druh==='l' || druh==='s';
      const n=vez ? 1 : patra>=5 || m2>420 ? 2+Math.floor(los()*3) : los()<.22 ? 2 : 1;
      const vel=.88+.24*los(), Rn=R*vel, Hn=H*vel, podstavec=nejmin+(nejvic-nejmin)*los(), odstin=barvy[Math.floor(los()*barvy.length)];
      const r=naLezato ? Hn*.5 : Rn, s=druh==='s' ? .75 : Rn, hloubka=.35+.5*los();
      for(let i=0;i<n && zbyva>0;i++){
        if(!i && vylez && !vez && druh!=='s' && druh!=='o' && los()<.62){
          pridej({x:vylez.x,z:vylez.z,r,s,od:vylez.vrch,vrch:vylez.vrch+.22+(naLezato ? 2*Rn : Hn),druh:'nadrz',nadrz:druh,R:Rn,H:Hn,podstavec:.22,odstin});
          pocty.nadrzeStrech++;
          continue;
        }
        const u=vez ? L*(.25+.5*los()) : L-r-.4-i*(2*r+.35);
        for(const h of [sirka-s-hloubka,s+hloubka,sirka*.5]){
          const [x,z]=misto(u,h);
          if(u<r || !volno(x,z,r+.05,s+.05)) continue;
          const y=d.y+podstavec+(naLezato ? 2*Rn : Hn);
          pridej({x,z,r,s,vrch:druh==='d' ? y+1.25 : y,druh:'nadrz',nadrz:druh,R:Rn,H:Hn,podstavec,odstin,kRovniku});
          pocty.nadrzeStrech++;
          break;
        }
      }
    }
    if(los()<raz.talir){
      const n=omez(Math.round(L/9*raz.talir*(.6+los())),1,patra>=4 ? 6 : 3);
      for(let i=0;i<n && zbyva>0;i++){
        const R=.3+.27*los(), [x,z]=misto(omez(L*los(),.6,L-.6),i%2 ? .55 : Math.max(.55,sirka-.55));
        if(!volno(x,z,.3,.3)) continue;
        const a=(los()-.5)*1.1;
        pridej({x,z,vrch:d.y+.75+.7*los(),druh:'talir',R,
          smer:[Math.sin(a)*Math.cos(naklon),Math.sin(naklon),kRovniku*Math.cos(a)*Math.cos(naklon)],odstin:los()<.6 ? 0xb9bab5 : los()<.5 ? 0xd8d6cd : 0x8d857b});
        pocty.talire++;
      }
    }
    // Sloupky s výztuží čekají v rozích na další patro.
    if(patra<=4 && raz.zelezo && d.p.length<=8 && !d.moderni && d.arch!==typ.hlineny && los()<raz.zelezo){
      const rohy=[];
      for(const [a,b] of d.p){
        const v=Math.hypot(cx-a,cz-b)||1, x=a+(cx-a)/v*.42, z=b+(cz-b)/v*.42;
        if(volno(x,z,.12,.12)) rohy.push(x,z,.35+.75*los(),.5+.7*los());
      }
      if(rohy.length>=8) pridej({x:cx,z:cz,vrch:d.y,druh:'zelezo',rohy});
    }
    dlazdice.set(id,zbyva);
  }
  if(meta) Object.assign(meta,pocty);
}

// Válec, nádrže a talíře. Souřadnice u, w leží podél a napříč osou domu.
function kresliVystroj(d,a,bod,barva,detail,hladce){
  const {x,z,dx,dz,r,s,od,vrch,druh}=a;
  const bodUW=(u,h,w,c,jas=1)=>bod(x+u*dx-w*dz,h,z+u*dz+w*dx,c,-1,-1,jas);
  function hranol(u0,w0,A,B,y0,y1,c,vic,jas=1){
    const q=[[-A,-B],[-A,B],[A,B],[A,-B]];
    for(let i=0;i<4;i++){
      const [p,o]=[q[i],q[(i+1)%4]], j=(i%2 ? .97 : .82)*jas;
      for(const [v,h] of [[p,y0],[o,y0],[o,y1],[p,y0],[o,y1],[p,y1]]) bodUW(u0+v[0],h,w0+v[1],c,j);
    }
    if(vic!=null) for(const i of [0,1,2,0,2,3]) bodUW(u0+q[i][0],y1,w0+q[i][1],vic,1.04*jas);
  }
  // Osy válce: svislá, nebo podél domu.
  function valec(y0,y1,R0,R1,n,c,naLezato){
    const roh=(k,konec)=>{
      const t=2*Math.PI*k/n, R=konec ? R1 : R0;
      return naLezato ? [(konec ? .5 : -.5)*a.H,y0+R0+Math.cos(t)*R0,Math.sin(t)*R0] : [Math.cos(t)*R,konec ? y1 : y0,Math.sin(t)*R];
    };
    if(detail) hladce?.(true);
    for(let i=0;i<n;i++) for(const [k,e] of [[i,0],[i,1],[i+1,1],[i,0],[i+1,1],[i+1,0]]) bodUW(...roh(k,e),c,naLezato ? 1 : e ? 1 : .9);
    if(detail) hladce?.(false);
    for(const e of naLezato ? [0,1] : [1]) for(let i=1;i<n-1;i++) for(const k of [0,i,i+1]) bodUW(...roh(k,e),c,naLezato ? .86 : 1.05);
  }
  if(druh==='vylez'){
    const stena=barva(0xd8d2c4), deska=barva(0x9c968a);
    hranol(0,0,r,s,od,vrch-.14,stena);
    hranol(0,0,r+.12,s+.12,vrch-.14,vrch,deska,deska);
    if(detail) for(const [u,h] of [[-.42,0],[.42,0],[.42,1],[-.42,0],[.42,1],[-.42,1]]) bodUW(u+.5,d.y+.03+h*1.95,-s-.012,barva(0x4a3a2e),1);
  } else if(druh==='nadrz'){
    const c=barva(a.odstin), {R,H,podstavec,nadrz}=a, dno=od+(od>d.y ? 0 : .1)+podstavec, naLezato=nadrz==='l' || nadrz==='s';
    const n=detail ? 12 : 6;
    if(nadrz==='s'){
      // Kolektor se kloní k rovníku, nádrž leží nad jeho horní hranou.
      const k=a.kRovniku ?? 1, sklo=barva(0x18273a), ram=barva(0xa9adaf);
      const roh=(u,v)=>[x+u*.95,d.y+.32+v*1.05,z+k*(.75-v*1.05)];
      for(const [c2,o,zvys] of detail ? [[ram,1,0],[sklo,.93,.012]] : [[sklo,1,0]])
        for(const [u,v] of [[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]]){ const q=roh(u*o,.5+(v-.5)*o); bod(q[0],q[1]+zvys,q[2]+k*zvys,c2,-1,-1,1); }
      const osa=(e,t)=>[x+(e ? .62 : -.62),d.y+1.52+Math.cos(t)*R,z-k*.38+Math.sin(t)*R];
      for(let i=0;i<n;i++) for(const [q,e] of [[i,0],[i,1],[i+1,1],[i,0],[i+1,1],[i+1,0]]) bod(...osa(e,2*Math.PI*q/n),c,-1,-1,1);
      for(const e of [0,1]) for(let i=1;i<n-1;i++) for(const q of [0,i,i+1]) bod(...osa(e,2*Math.PI*q/n),c,-1,-1,.9);
      return;
    }
    // Podstavec: zděné pilíře pod plastovou nádrží, ocelový rám pod ostatními.
    if(podstavec>.3 && (detail || podstavec>1.2)){
      const ocel=['o','d','n','l'].includes(nadrz), o=ocel ? .05 : .13, noha=barva(ocel ? 0x5b5f60 : 0xb0a797);
      const A=(naLezato ? H*.42 : R*.72), B=R*.72;
      for(const u of [-A,A]) for(const w of [-B,B]) hranol(u,w,o,o,od,dno,noha);
      if(ocel && podstavec>1.2) for(const w of [-B,B]) hranol(0,w,A,o*.7,od+podstavec*.5,od+podstavec*.5+.08,noha,noha);
      hranol(0,0,naLezato ? H*.46 : R*.95,R*.95,dno-.09,dno,noha,noha);
    }
    if(naLezato) valec(dno,0,R,R,n,c,true);
    else if(nadrz==='d'){
      valec(dno,dno+H,R,R*.97,detail ? 14 : 8,c);
      // Obruče a kuželová stříška.
      if(detail) for(const t of [.12,.34,.56,.78]) valec(dno+H*t,dno+H*t+.05,R*1.012,R*1.012,14,barva(0x39322b));
      valec(dno+H,vrch,R*1.12,.05,detail ? 14 : 8,barva(0x4b4139));
    } else {
      const m=nadrz==='m';
      valec(dno,dno+H*.86,R*(m ? .84 : 1),R,n,c);
      if(detail && !m && nadrz!=='n') for(const t of [.28,.55]) valec(dno+H*t,dno+H*t+.05,R*1.035,R*1.035,n,c);
      valec(dno+H*.86,vrch,R*(m ? 1.05 : 1),R*.42,n,c);
    }
  } else if(druh==='talir' && detail){
    const c=barva(a.odstin), tyc=barva(0x6c6f6e), [nx,ny,nz]=a.smer, S=[x,vrch,z];
    const v=Math.hypot(nx,nz)||1, A=[-nz/v,0,nx/v], B=[A[1]*nz-A[2]*ny,A[2]*nx-A[0]*nz,A[0]*ny-A[1]*nx];
    const okraj=t=>S.map((q,i)=>q+a.R*(A[i]*Math.cos(t)+B[i]*Math.sin(t))), dno=S.map((q,i)=>q-a.R*.27*a.smer[i]);
    for(let i=0;i<10;i++){ const t=Math.PI*.2; for(const q of [dno,okraj(i*t),okraj((i+1)*t)]) bod(...q,c,-1,-1,q===dno ? .8 : 1); }
    hranol(0,0,.025,.025,d.y,vrch-a.R*.27*ny,tyc);
    // Hlavice na rameni před talířem.
    const h=S.map((q,i)=>q+a.R*.95*a.smer[i]), p=okraj(-Math.PI/2);
    for(const q of [p,h,[h[0],h[1]-.05,h[2]],p,[h[0],h[1]-.05,h[2]],[p[0],p[1]-.03,p[2]]]) bod(...q,tyc,-1,-1,1);
  } else if(druh==='zelezo' && detail){
    const beton=barva(0xa9a498), rez=barva(0x6b4632);
    for(let i=0;i<a.rohy.length;i+=4){
      const [u,w,h,t]=a.rohy.slice(i,i+4);
      const kvadr=(X,Z,o,y0,y1,c)=>{
        const q=[[-o,-o],[-o,o],[o,o],[o,-o]];
        for(let j=0;j<4;j++){ const [e,f]=[q[j],q[(j+1)%4]]; for(const [k,y] of [[e,y0],[f,y0],[f,y1],[e,y0],[f,y1],[e,y1]]) bod(X+k[0],y,Z+k[1],c,-1,-1,j%2 ? 1 : .84); }
        for(const j of [0,1,2,0,2,3]) bod(X+q[j][0],y1,Z+q[j][1],c,-1,-1,1);
      };
      kvadr(u,w,.12,d.y-.05,d.y+h,beton);
      for(const [e,f] of [[-.08,-.08],[.08,-.08],[-.08,.08],[.08,.08]]) kvadr(u+e,w+f,.009,d.y+h,d.y+h+t,rez);
    }
  }
}

// Komín nad krovem. Cihlový má skutečnou spárořez jako zeď, na britském stojí řada keramických
// nástavců, italský kryje stříška z tašek.
const cihly=[0x9c5a45,0x8a4c3a,0xa96a50,0x8f5b46], omitky=[0xd9d3c4,0xcfc8b8,0xe3dfd4];
function kresliKomin(d,{x,z,dx,dz,r,s,od,vrch,hlavic:n},bod,barva,detail,c){
  const zdeny=n>0, l=d.styl*31.7%1, vlastni=c && (d.arch===typ.cihla || d.arch===typ.radovy || d.obklad==='cihla');
  const telo=!zdeny ? barva(n<0 && c && l<.6 ? c : omitky[Math.floor(l*3)]) : vlastni ? c : barva(cihly[Math.floor(l*4)]);
  const blok=(u,w,y0,y1,A,B,b,jas,kod=-1,vicko)=>{
    const q=[[u-A,w-B],[u+A,w-B],[u+A,w+B],[u-A,w+B]], P=([a,e],y,k,t,j)=>bod(x+a*dx-e*dz,y,z+a*dz+e*dx,b,k,t,j);
    for(let i=0;i<4;i++){ const [e,f]=[q[i],q[(i+1)%4]]; for(const [m,y] of [[e,y0],[f,y0],[f,y1],[e,y0],[f,y1],[e,y1]]) P(m,y,kod,kod<-1 ? 12.5 : 0,i%2 ? jas : jas*.9); }
    if(vicko)for(const i of [0,1,2,0,2,3])P(q[i],y1,-1,0,jas*1.05);
  };
  const zdivo=zdeny ? -zed.cihla : -1;
  if(!detail){ blok(0,0,od,vrch,r,s,telo,.9,-1,true); return; }
  if(n<0){
    blok(0,0,od,vrch-.3,r,s,telo,.95);
    blok(0,0,vrch-.3,vrch-.12,r-.05,s-.05,barva(0x3a3632),.6);
    blok(0,0,vrch-.12,vrch-.03,r+.08,s+.08,barva(0xb3694a),.95,-1,true);
  } else if(!n){
    blok(0,0,od,vrch-.2,r,s,telo,.95);
    blok(0,0,vrch-.2,vrch-.08,r-.07,s-.07,barva(0x2f2f30),.6);
    blok(0,0,vrch-.08,vrch,r+.07,s+.07,barva(0x8b8f91),.95,-1,true);
  } else {
    // Vyložené řady cihel pod hlavou a betonová deska, ze které rostou nástavce.
    const hlava=vrch-(n>1 ? .44 : .2);
    blok(0,0,od,hlava-.24,r,s,telo,.95,zdivo);
    blok(0,0,hlava-.24,hlava-.06,r+.05,s+.05,telo,.88,zdivo);
    blok(0,0,hlava-.06,hlava,r+.02,s+.02,barva(0xa9a59a),.95,-1,true);
    const hlina=barva(n>1 && l<.75 ? 0xb9734f : 0xc7b38d);
    for(let i=0;i<n;i++)blok(n>1 ? (i+.5)/n*2*(r-.06)-(r-.06) : 0,0,hlava,vrch,.105,.105,hlina,.95,-1,true);
  }
}

// Nízký i blízký model mají totožnou výšku, včetně krycí desky.
export function vykresliNastavby(d,bod,barva,detail,hladce,plast={}){
  const plech=barva(0x646665),beton=barva(0xc8c5b9),kov=barva(0xa6a7a4);
  const komin=barva(d.styl<.43?0xa36954:d.styl<.7?0x945b49:0xc2af95);
  for(const a of d.nastavby){
    const {x,z,dx,dz,r,s,od,vrch,druh}=a;
    if(druh==='vikyr'){ kresliVikyr(d,a,bod,barva,detail,plast); continue; }
    if(a.hlavic!=null){ kresliKomin(d,a,bod,barva,detail,plast.c); continue; }
    if(!['komin','vytah','vzduch'].includes(druh)){ kresliVystroj(d,a,bod,barva,detail,hladce); continue; }
    const k=druh==='komin',v=druh==='vytah';
    const stena=k?komin:v?beton:kov;
    const prvek=(u,w,h,c,jas,f=-1,t=0)=>bod(x+u*dx-w*dz,h,z+u*dz+w*dx,c,f,t,jas);
    function blok(u,w,l,h,A,B,c,jas,kod,horni=true){
      const xy=[[-A,-B],[A,-B],[A,B],[-A,B]];
      for(let i=0;i<4;i++){
        for(const j of [0,1,3,3,2,0]){
          const v=j===1 || j===3,[a,b]=xy[(i+Number(v))%4];
          prvek(a+u,b+w,j<2?l:h,c,jas,kod?kod+(v?.39:-.39):-1,j<2?0:1);
        }
      }
      if(horni)for(const i of [0,2,1,0,3,2])prvek(xy[i][0]+u,xy[i][1]+w,h,plech,1.05);
    }
    const y=detail ? vrch-(k?.34:.15) : vrch;
    blok(0,0,od,y,r,s,stena,.86,!k && detail?-96:0,false);
    if(detail){
      blok(0,0,y,y+.15,r+.069,s+.069,k?beton:plech,.96);
      if(k){
        for(const t of r>.5?[-.236,.236]:[0])blok(t,0,y+.15,vrch,.123,.123,komin,.69);
      }
    } else {
      for(const [u,w] of [[-r,-s],[r,s],[r,-s],[-r,-s],[-r,s],[r,s]])prvek(u,w,vrch,plech,1);
    }
  }
}
