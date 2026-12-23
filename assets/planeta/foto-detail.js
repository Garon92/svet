// Zpracování jedné hrany v metrech. Obrazová data slouží jen v průběhu
// měření, zapsané parametry musí být odvoditelné ze dvou různých kamer.
import { krok, promitni, jas, vzorek } from './foto-rovina.js?v=20d2c876';
import { omez } from './prostor.js?v=20d2c876';

const cm=x=>Math.round(x*100)/100;
const median=a=>a.sort((x,y)=>x-y)[a.length>>1];

// Dlaždice přenáší pouze odvozená čísla. Meze zahrnují nejvýše
// dva centimetry zaokrouhlení obou konců hrany v uloženém půdorysu.
export function overDetaily(s,L){
  const mezi=(x,a,b)=>Number.isFinite(x) && x>=a && x<=b;
  if(!(L>0) || !Array.isArray(s?.rady) || s.svetle!=null && typeof s.svetle!=='boolean')return false;
  for(const r of s.rady){
    if(!Array.isArray(r?.osy))return false;
    if(r.sirky!=null && !(Array.isArray(r.sirky) && r.sirky.length===r.osy.length &&
      r.sirky.every(w=>mezi(w,.5,3.2))))return false;
  }
  const k=s.kresba;
  if(k!=null && !(mezi(k.od,0,L) && mezi(k.doK,k.od+.1,L+.02) && mezi(k.vyska,1,26) &&
    (k.latka==null || ['sklo','cihla','kamen','omitka','plech'].includes(k.latka)) &&
    Number.isInteger(k.n) && mezi(k.n,2,12) && Number.isInteger(k.m) && mezi(k.m,2,8) &&
    ['hladky','hruby','vodorovny','svisly'].includes(k.druh) && Array.isArray(k.jas) &&
    k.jas.length===k.n*k.m && k.jas.every(x=>Number.isInteger(x) && mezi(x,-24,24))))return false;
  if(s.prvky==null)return true;
  return Array.isArray(s.prvky) && s.prvky.length<=16 && s.prvky.every(p=>
    ['dvere','vyloha','prujezd','balkon'].includes(p?.typ) && mezi(p.jistota,.1,1) &&
    mezi(p.sirka,.65,6) && mezi(p.x,p.sirka*.5-.02,L-p.sirka*.5+.02) && mezi(p.vyska,.65,5) &&
    (p.typ==='balkon'?mezi(p.y,2.5,24) && mezi(p.hloubka,.38,1.65):p.y===0 && p.hloubka==null) &&
    (p.odstin==null || Number.isInteger(p.odstin) && mezi(p.odstin,0,0xffffff)));
}

// Inverze vážené podobnosti z foto-shoda. Bod ve společné soustavě zdi
// promítáme do obou kamer včetně jejich vlastního zbytku chyby.
// Při měření balkonu se paprsek protne s rovinou průčelí až za deskou.
function kamera({q,p},druhy){
  const c=druhy?q.b:q.a,s=q.s,{k}=c.a;
  const pomer=(q.a.a.rozptyl+.7)/(q.a.a.rozptyl+q.b.a.rozptyl+1.4);
  const a=1+pomer*(p.k-1),b=pomer*p.r,d=a*a+b*b;
  const t0=q.od+krok*(p.x0+.5),h0=krok*(p.y0+.5);
  const x0=t0+p.x*krok*pomer,y0=h0+p.y*krok*pomer;
  const D=Math.abs((k.x-s.x)*s.uz-(k.z-s.z)*s.ux);
  const T=(k.x-s.x)*s.ux+(k.z-s.z)*s.uz,O=c.a.oko-(c.uroven||0);
  function barva(x,y,z=0){
    if(z){
      if(z>D*.4)return 0;
      const r=z/(D-z);
      x+=(x-T)*r;y+=(y-O)*r;
    }
    const u=((x-x0)*a+(y-y0)*b)/d,v=((y-y0)*a-(x-x0)*b)/d;
    const t=t0+(druhy?p.x*krok+p.k*u-p.r*v:u);
    const h=h0+(druhy?p.y*krok+p.k*v+p.r*u:v);
    const o=promitni(c,t,true);
    return o?vzorek(k,o.u,o.radek(h)):0;
  }
  return {barva,D,T,O,id:k.udaje.id};
}

// Nezávislé ostění vlevo, vpravo i nad otvorem. Úzký stín stojícího
// chodce nebo zástěna před domem v jediném záběru nejsou potvrzením.
// Jasy uvnitř otvoru se berou po celé šířce, ne jen ze střední tabulky.
function sila(f,x,y,w,h,znamenko=1,prizemi=false){
  if(prizemi){
    // Rychle odmítneme i šablonu, která pokrývá obě sousední okna,
    // pokud pod nimi v úrovni prahu souvisle pokračuje omítka.
    const m=jas(f.barva(x,.24));
    const a=jas(f.barva(x-w*.5-.16,.24)),b=jas(f.barva(x+w*.5+.16,.24));
    if(!m || Math.min(a,b)<m+12)return;
  }
  const vnitrni=[],barvy=[];
  let l=0,r=0,L=0,R=0;
  for(const z of [-.36,0,.36]){
    const a=jas(f.barva(x-w*.5-.16,y+h*z)),b=jas(f.barva(x+w*.5+.16,y+h*z));
    if(a){l+=a;L++}
    if(b){r+=b;R++}
    for(const t of [-.31,0,.31]){
      const c=f.barva(x+t*w,y+h*z);
      if(c){vnitrni.push(jas(c));barvy.push(c)}
    }
  }
  if(vnitrni.length<7 || L<2 || R<2)return;
  const m=median(vnitrni);
  const bok=Math.min(znamenko*(l/L-m),znamenko*(r/R-m));
  if(bok<10)return;
  const pas=h=>{
    const a=jas(f.barva(x-.23*w,h)),b=jas(f.barva(x+.23*w,h));
    return a&&b?(a+b)*.5:a||b;
  };
  const n=pas(y+h*.5+.14),p=pas(y-h*.5-.14);
  if(!n || prizemi && (!p || p>m+22 || Math.abs(l/L-r/R)>65))return;
  const strop=znamenko*(n-m),sokl=p?znamenko*(p-m):0;
  const horni=prizemi?strop:Math.max(strop,sokl);
  if(horni<10 || Math.min(strop,sokl)<-40)return;
  // Důležitější než prostý rozdíl tónu je zlom přímo na hraně ostění.
  const a=jas(f.barva(x-w*.5+.12,y)),b=jas(f.barva(x+w*.5-.12,y));
  if(!a || !b)return;
  const zlom=Math.min(znamenko*(l/L-a),znamenko*(r/R-b));
  if(prizemi){
    const u=pas(y+h*.5-.17);
    if(!u || n-u<18 || zlom<15)return;
    const A=jas(f.barva(x-w*.5+.17,.33)),B=jas(f.barva(x+w*.5-.17,.33));
    if(!A || !B || Math.max(A,B)>m+28)return;
  }
  return {s:bok*.45+horni*.27+zlom*.28,m,zlom,odstin:barvy.sort((a,b)=>jas(a)-jas(b))[barvy.length>>1]};
}

// Základní mřížka má krok 20 cm. V původních rastrech hledáme polohu
// společnou všem otvorům řady nebo osy. Rozhodují stejné kamery a stejné
// otvory ve všech pokusech. Dvě kamery se musejí samostatně zlepšit.
function doladRozvrh(s,v,f){
  if(!v.osy.length || f.length<3)return;
  const w=v.roztec*v.sirka,sg=v.svetle?-1:1;
  const kroky=[0,-.1,.1,-.2,.2];
  function posun(otvory,dx,dy){
    if(otvory.length<2)return 0;
    const hlasy=f.map(k=>{
      const ceny=kroky.map(()=>0);
      let n=0;
      for(const {x,y,h} of otvory){
        const c=kroky.map(t=>sila(k,x+t*dx,y+t*dy,w,h,sg));
        if(!c[0] || c[0].s<10)continue;
        for(let i=0;i<c.length;i++)ceny[i]+=omez((c[i]?.s??0)-c[0].s,-40,34);
        n++;
      }
      if(n>=2)return ceny.map(a=>a/n);
    }).filter(Boolean);
    let zisk=4,nej=0;
    for(let i=1;i<kroky.length;i++){
      if(hlasy.filter(c=>c[i]>3).length<2)continue;
      const cena=hlasy.reduce((n,c)=>n+c[i],0)/hlasy.length-Math.abs(kroky[i])*11;
      if(cena>zisk){zisk=cena;nej=kroky[i]}
    }
    return nej;
  }
  for(const r of v.rady){
    const d=posun(r.osy.map(x=>({x,y:r.y,h:r.vyska})),0,1);
    if(!d || r.y+d<r.vyska*.5+.09 || v.rady.some(t=>t!==r && Math.abs(t.y-r.y-d)<2.25))continue;
    r.y=cm(r.y+d);
  }
  for(const [i,x] of v.osy.entries()){
    const d=posun(v.rady.filter(r=>r.osy.includes(x)).map(r=>({x,y:r.y,h:r.vyska})),1,0);
    if(!d || x+d<w*.5+.18 || x+d>s.L-w*.5-.18 ||
      x+d-v.osy[i-1]<1.08 || v.osy[i+1]-x-d<1.08)continue;
    v.osy[i]=cm(x+d);
    for(const r of v.rady)r.osy=r.osy.map(t=>t===x?v.osy[i]:t);
  }
}

function zpresniOkna(v,f){
  const w=v.roztec*v.sirka,sg=v.svetle?-1:1;
  for(const r of v.rady){
    const osy=[],sirky=[];
    for(const x of v.osy){
      const dano=r.osy.includes(x);
      const vysledky=[];
      for(const kamera of f){
        let nej;
        for(const k of [1,.85,1.15,.7,1.3,1.45,1.6]){
          const sirka=w*k;
          if(sirka<.5 || sirka>3.2 || sirka>v.roztec*.91)continue;
          const o=sila(kamera,x,r.y,sirka,r.vyska,sg);
          if(!o || o.s<15 || o.zlom<9)continue;
          const cena=o.s-Math.abs(k-1)*16;
          if(!nej || nej.cena<cena)nej={cena,sirka};
        }
        if(nej)vysledky.push(nej);
      }
      const sirka=median(vysledky.map(q=>q.sirka));
      const shoda=vysledky.filter(a=>Math.abs(a.sirka-sirka)<=w*.16);
      if(!dano && (shoda.filter(a=>a.cena>24).length<2 || r.y<1.6))continue;
      osy.push(x);sirky.push(cm(omez(shoda.length>=2?sirka:w,.5,3.2)));
    }
    r.osy=osy;r.sirky=sirky;r.pocet=osy.length;
  }
}

// Vstup musí mít tmavou výplň až k zemi a ve dvou snímcích stejnou
// polohu nadpraží. Samotné široké prosklení neurčuje provozovatele.
// Průjezd označíme jen tam, kde podklad obsahuje trasu skrz budovu.
function parter(s,v,f,od,doK,data){
  const navrhy=[];
  const X=f[0],Y=f[1],b=s.b;
  for(let x=od+.6;x<doK-.6;x+=.2){
    for(const w of [.94,1.27,1.64,2.38,3.2,4.2,5.25]){
      if(x-w*.5<od+.15 || x+w*.5>doK-.15)continue;
      for(const h of w>2?[2.36,2.72,3.16,3.64,4.26]:[2.15,2.42,2.74]){
        if(b.h>3 && h>b.h-.16)continue;
        const y=.5*(h+.34);
        const a=sila(X,x,y,w,h-.34,1,true);
        if(!a || a.s<30 || a.zlom<22)continue;
        const c=sila(Y,x,y,w,h-.34,1,true);
        if(!c || c.s<30 || c.zlom<22 || Math.abs(c.m-a.m)>44)continue;
        const stin=Math.max(c.m,a.m);
        let typ='dvere';
        if(w>2){
          const tunel=h>=2.72 && stin<100 && data.tunely?.some(t=>t.p?.some(([u,v])=>
            Math.hypot(u-s.x-x*s.ux,v-s.z-x*s.uz)<w*.6));
          if(tunel)typ='prujezd';
          else if(h<=3.16 && stin>32 && (b.obchody?.length ||
              ['retail','commercial','shop','supermarket','mall'].includes(b.typ) || v.prizemi && v.osy.length))typ='vyloha';
          else continue;
        }
        const cena=Math.min(a.s,c.s)+2*w;
        navrhy.push({x:cm(x),y:0,typ,sirka:w,vyska:h,cena,odstin:a.odstin});
      }
    }
  }
  const prvky=[];
  for(const {cena,...p} of navrhy.sort((a,b)=>b.cena-a.cena)){
    if(prvky.some(t=>Math.abs(t.x-p.x)<(t.sirka+p.sirka)*.5+.34))continue;
    if(p.typ==='dvere' && prvky.some(t=>t.typ==='dvere'))continue;
    p.jistota=cm(omez(.58*v.jistota+.18+.0021*(cena-30),.22,.84));
    prvky.push(p);
    if(prvky.length===5)break;
  }
  return prvky;
}

// Místo tmavého pruhu v rovině zdi hledáme dvojici čelních hran desky
// a zábradlí. Test hloubky vyžaduje, aby se oba pohledy zlepšily při
// témže vysunutí. Římsa na omítce musí prohrát na vodorovné paralaxe.
function balkony(s,v,f,prvky){
  if(v.jistota<.48 || v.rady.length<1)return;
  const pruh=(k,x,y,w,d)=>{
    let n=0,s=0,z=0;
    for(const t of [-.45,-.31,-.15,0,.15,.31,.45]){
      const u=x+w*t;
      const dole=jas(k.barva(u,y-.19,d)),nahore=jas(k.barva(u,y+.08,d));
      const kov=jas(k.barva(u,y+.97,d)),za=jas(k.barva(u,y+1.11,d));
      if(!dole || !nahore || !kov || !za)continue;
      n++;s+=omez(nahore-dole,-45,60);z+=Math.min(50,Math.abs(kov-za));
    }
    if(n<6 || z<n*9 || s<n*16)return 0;
    let okraj=0;
    for(const t of [-.58,.58]){
      const u=x+w*t;
      const dole=jas(k.barva(u,y-.19,d)),nahore=jas(k.barva(u,y+.08,d));
      if(!dole || !nahore)return 0;
      okraj+=omez(nahore-dole,0,60);
    }
    return (s+z*.46)/n-.36*okraj;
  };
  for(const r of v.rady){
    if(r.y<3.86 || r.y>24)continue;
    const w=omez(v.roztec*.81,1.75,4.6);
    for(const x of r.osy){
      const poradi=[...f].sort((a,b)=>(x-a.T)/a.D-(x-b.T)/b.D);
      const a=poradi[0],b=poradi.at(-1);
      if(x<w*.5+.1 || x>s.L-w*.5-.1 || Math.abs((x-a.T)/a.D-(x-b.T)/b.D)<.28)continue;
      let nej;
      for(let y=r.y-1.92;y<r.y-.85;y+=.13){
        if(y<2.58)continue;
        for(const d of [.52,.82,1.12,1.42]){
          const p=pruh(a,x,y,w,d);
          if(p<33)continue;
          const q=pruh(b,x,y,w,d);
          if(q<33)continue;
          // Plochá římsa by při stejném odsazení jen změnila zdánlivou
          // výšku. Srovnáme i tuto alternativní projekci bez paralaxy.
          const r=d/(a.D-d)*.5,t=d/(b.D-d)*.5;
          const X=x+(x-a.T)*r+(x-b.T)*t,Y=y+(y-a.O)*r+(y-b.O)*t,W=w*(1+r+t);
          const z1=pruh(a,X,Y,W,0),z2=pruh(b,X,Y,W,0);
          if(p+q<z1+z2+17 || Math.min(p-z1,q-z2)<-6)continue;
          const cena=Math.min(p,q);
          if(!nej || cena>nej.cena)nej={cena,d,y};
        }
      }
      if(nej)prvky.push({typ:'balkon',x,y:cm(nej.y),sirka:cm(w),vyska:1,hloubka:nej.d,
        jistota:cm(omez(.52*v.jistota+.12+.003*nej.cena,.24,.8))});
      if(prvky.length===16)return;
    }
  }
}

// Nízké prostorové frekvence zbytkové světlosti bez otvorů. Nejde o
// kopii snímku. Jedna buňka je robustní statistika plochy asi 2 × 2 m.
// Stín měnící se mezi záběry a popředí se do struktury nepřepisují.
function povrch(v,f,od,doK,vyska){
  const n=omez(Math.ceil((doK-od)/2),2,12),m=omez(Math.ceil(vyska/2.1),2,8);
  const pole=Array.from({length:n*m},()=>[]);
  const w=doK-od;
  let dx=0,dy=0,pocet=0;
  for(let j=0;j<m*7;j++){
    const y=vyska*(j+.5)/(7*m);
    const rady=v.rady.filter(r=>Math.abs(r.y-y)<.54*r.vyska);
    for(let i=0;i<n*7;i++){
      const x=od+w*(i+.5)/(7*n);
      if(rady.some(r=>r.osy.some(t=>Math.abs(t-x)<v.sirka*v.roztec*.58)))continue;
      const a=jas(f[0].barva(x,y)),b=jas(f[1].barva(x,y));
      if(Math.min(a,b)<35 || Math.abs(a-b)>48)continue;
      pole[Math.floor(i/7)+n*Math.floor(j/7)].push((a+b)*.5);
      const X=jas(f[0].barva(x+.12,y)),Y=jas(f[0].barva(x,y+.12));
      const U=jas(f[1].barva(x+.12,y)),V=jas(f[1].barva(x,y+.12));
      if(!X || !Y || !U || !V)continue;
      dx+=Math.min(32,Math.abs(X-a),Math.abs(U-b));
      dy+=Math.min(32,Math.abs(Y-a),Math.abs(V-b));
      pocet++;
    }
  }
  const hodnoty=pole.map(a=>a.length>=12?median(a):0);
  const spolecne=hodnoty.filter(Boolean);
  if(spolecne.length<Math.max(4,n*m*.35) || pocet<83)return;
  const stred=median(spolecne);
  const druh=dy>dx*1.6 && dy>pocet*3?'vodorovny':dx>dy*1.6 && dx>pocet*3?'svisly':
    dx+dy>pocet*9?'hruby':'hladky';
  const jasnost=hodnoty.map(h=>h?omez(Math.round((h-stred)*.42),-24,24):0);
  return {od:cm(od),doK:cm(doK),vyska:cm(vyska),n,m,jas:jasnost,druh};
}

export function detailSteny(data,s,v,pary){
  if(!pary?.length || v.jistota<.36 || v.plna)return;
  const vhodne=pary.filter(({p,q})=>p?.cena>=.28 && q.a.a.detail && q.b.a.detail &&
    v.zdroje.includes(q.a.a.k.udaje.id) && v.zdroje.includes(q.b.a.k.udaje.id));
  if(!vhodne.length)return;
  const cena=o=>o.p.cena*Math.min(55,o.q.n);
  vhodne.sort((a,b)=>cena(b)-cena(a));
  const f=[],ids=new Set();
  for(const o of vhodne){
    for(const druha of [false,true]){
      const a=kamera(o,druha);
      if(!ids.has(a.id)){ids.add(a.id);f.push(a)}
    }
    if(f.length>=4)break;
  }
  const {q}=vhodne[0],od=q.od,doK=od+krok*q.n;
  const h=s.b.h-(s.b.vyskaStrechy||0);
  const vyska=Math.min(q.m*krok,h>3 && (h!==5 || s.b.mereni)?h:Math.max(6,(v.rady.at(-1)?.y||0)+1.4));
  doladRozvrh(s,v,f);
  zpresniOkna(v,f);
  const kresba=povrch(v,f,od,doK,vyska);
  if(kresba){
    if(!s.b.material && v.jistota>.5){
      const c=v.omitka,r=c>>16,g=c>>8&255,b=c&255;
      if(kresba.druh==='svisly' && Math.abs(r-b)<16 && ['warehouse','hangar','industrial'].includes(s.b.typ))
        kresba.latka='plech';
      else if(kresba.druh==='hruby' && r>g+23 && g>b+6 && b<150)kresba.latka='cihla';
      else if(kresba.druh==='hladky' && v.sirka>.7 && v.vyska>.62 && v.sklo && (v.sklo&255)>(v.sklo>>16)+8)
        kresba.latka='sklo';
    }
    v.kresba=kresba;
  }
  const prvky=parter(s,v,f,od,doK,data);
  balkony(s,v,f,prvky);
  if(prvky.length)v.prvky=prvky;
}
