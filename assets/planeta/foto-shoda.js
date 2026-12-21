// Po zaměření kamery vůči mapě ještě zbývá malá chyba vzájemné
// registrace snímků. Hledáme podobnost pouze na rovině jedné stěny.
// Následující korekce nemění polohu kamer ani půdorys stavby.
import { krok, narovnej, promitni, jas, vzorek } from './foto-rovina.js?v=d20a292a';
import { omez } from './prostor.js?v=d20a292a';

const stred=a=>a.sort((x,y)=>x-y)[a.length>>1];

// Místní kontrast tlumí rozdíl expozice, stín na jedné polovině domu
// i dlouhou římsu, která by sama o sobě neurčila polohu okna.
function kontrast(v,n,m){
  const k=new Float32Array(v.length);
  for(let y=1;y<m-1;y++)for(let x=2;x<n-2;x++){
    const i=y*n+x,a=v[i];
    if(!a)continue;
    const d=Math.min(5,x,n-x-1);
    const l=v[i-d],r=v[i+d],u=v[i-n],b=v[i+n];
    if(!l || !r || !u || !b)continue;
    k[i]=omez((a*2-l-r)*.42+(a*2-u-b)*.15,-56,56);
  }
  return k;
}

// Lokální úprava expozice se používá jen pro vyhledání kandidátů.
// Hodnotu barvy, ostění a přesnou polohu odečítáme z původních snímků.
function vyrovnej(v,n,m){
  const N=n+1,S=new Int32Array(N*(m+1)),C=new Int32Array(S.length),V=new Uint8Array(v.length);
  for(let y=0;y<m;y++)for(let x=0,s=0,c=0;x<n;x++){
    const b=v[x+y*n],i=x+1+(y+1)*N;
    s+=b;c+=b?1:0;S[i]=s+S[i-N];C[i]=c+C[i-N];
  }
  for(let y=0;y<m;y++)for(let x=0;x<n;x++){
    const i=x+y*n;
    if(!v[i])continue;
    const l=Math.max(0,x-8),r=Math.min(n,x+9);
    const b=N*Math.max(0,y-7),t=N*Math.min(m,y+8);
    const c=C[t+r]-C[b+r]-C[t+l]+C[b+l];
    if(c<34)continue;
    const a=(S[t+r]-S[b+r]-S[t+l]+S[b+l])/c;
    V[i]=omez(127+(v[i]-a)*omez(173/(a+32),.86,2.1),16,239);
  }
  return V;
}

// Normalizovaná korelace nad maskou. Nejprve posun, dále měřítko
// a zbytkové natočení. Při shodě rozhodne nejmenší změna proti mapě.
function srovnej(q,A,B){
  const {n,m}=q,a=kontrast(A,n,m),b=kontrast(B,n,m);
  const x0=n*.5,y0=Math.min(34,m*.5);
  const prvek=Math.max(q.a.a.rozptyl,q.b.a.rozptyl);
  const mez=Math.min(q.podrobne?12:8,Math.ceil((.36+prvek*(q.podrobne?.48:.33))/krok));
  const body=[];
  const stride=n*m>3700?3:2;
  for(let j=4;j<m-1;j+=stride){
    for(let i=3+j%stride;i<n-2;i+=stride){
      const k=j*n+i;
      if(Math.abs(a[k])<5)continue;
      body.push(i-x0,j-y0,a[k]);
    }
  }
  if(body.length<54)return;
  let nej;
  function zkus(x,y,k,r){
    if(Math.abs(x)>mez || Math.abs(y)>5 || Math.abs(1-k)>.131 || Math.abs(r)>.12)return;
    const xc=x0+x+.5,yc=y0+y+.5;
    let uv=0,uu=0,vv=0,p=0;
    for(let i=0;i<body.length;i+=3){
      const t=body[i],h=body[i+1];
      const u=Math.floor(xc+k*t-r*h),v=Math.floor(yc+k*h+r*t);
      if(u<1 || u>=n-1 || v<1 || v>=m-1)continue;
      const l=b[v*n+u];
      if(!l && !B[v*n+u])continue;
      const s=body[i+2];
      uu+=s*s;uv+=s*l;vv+=l*l;p++;
    }
    if(p<17 || p<body.length*.15 || vv<1500)return;
    const shoda=uv/Math.sqrt(uu*vv);
    const cena=shoda*Math.min(1,.7+1.23*p/body.length)-.005*Math.abs(x)-.006*Math.abs(y)-.34*(Math.abs(k-1)+Math.abs(r));
    if(!nej || cena>nej.cena)nej={cena,shoda,p,x,y,k,r,x0,y0};
  }
  for(let y=-4;y<=4;y+=2)for(let x=-mez;x<=mez;x+=2){
    zkus(x,y,1,0);
    if(q.podrobne && Math.abs(x)%4<=1){
      zkus(x,y,.924,0);
      zkus(x,y,1.076,0);
    }
  }
  zkus(0,0,1,0);
  if(!nej || nej.cena<.08)return;
  for(const d of [1,.5]){
    const s=nej;
    for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)zkus(s.x+x*d,s.y+y*d,s.k,s.r);
    const t=nej;
    for(let k=-2;k<=2;k++)for(let r=-2;r<=2;r++)zkus(t.x,t.y,t.k+k*.043*d,t.r+r*.041*d);
  }
  return nej;
}

function prevod(q,p,x,y){
  const a=x-p.x0,b=y-p.y0;
  const u=p.x0+p.x+p.k*a-p.r*b,v=p.y0+p.y+p.k*b+p.r*a;
  // Rozdělení opravy mezi obě kamery podle jejich horizontální nejistoty.
  const pomer=(q.a.a.rozptyl+.7)/(q.a.a.rozptyl+q.b.a.rozptyl+1.4);
  return {x:x+(u-x)*pomer,y:y+(v-y)*pomer,u,v};
}

function velikost(q,p,A,B){
  const {n,m}=q,spolecny=new Uint8Array(n*m);
  for(let y=0;y<m;y++)for(let x=0;x<n;x++){
    const i=y*n+x;
    if(!A[i])continue;
    const {u,v}=prevod(q,p,x,y),a=Math.round(u),b=Math.round(v);
    if(a<0 || a>=n || b<0 || b>=m)continue;
    const j=B[b*n+a];
    if(j)spolecny[i]=(A[i]+j)*.5;
  }
  return spolecny;
}

// Obdélníkové okno s dvojicí ostění a parapetem nebo překladem.
// Integrální součet jasu i platných vzorků dává cenu každého návrhu
// v konstantním čase. Velikost okna nezávisí na vzdálenosti kamery.
function rezy(v,n,m,svetle=false){
  const k=n+1,S=new Int32Array(k*(m+1)),N=new Int32Array(S.length);
  for(let y=0;y<m;y++)for(let x=0,xs=0,xn=0;x<n;x++){
    const b=v[x+y*n],a=b&&svetle?256-b:b,i=x+1+k*(y+1);
    xs+=a;xn+=a?1:0;
    S[i]=xs+S[i-k];N[i]=xn+N[i-k];
  }
  function prumer(l,r,d,h){
    const a=l+d*k,b=r+d*k,c=l+h*k,e=r+h*k;
    const p=N[e]-N[b]-N[c]+N[a];
    return p>=.72*(r-l)*(h-d)?(S[e]-S[b]-S[c]+S[a])/p:0;
  }
  function sila(x,y,w,h){
    const l=x-(w>>1),r=l+w,b=y-(h>>1),t=b+h;
    if(l<2 || r>n-2 || b<1 || t>m-2)return 0;
    const stred=prumer(l,r,b,t);
    if(!stred)return 0;
    const leva=prumer(l-2,l,b,t),prava=prumer(r,r+2,b,t);
    const bok=Math.min(leva,prava)-stred;
    if(bok<13)return 0;
    const dole=prumer(l,r,Math.max(0,b-2),b),nahore=prumer(l,r,t,t+2);
    const hrana=Math.max(dole,nahore)-stred;
    if(hrana<8 || Math.min(dole||stred,nahore||stred)<stred-39)return 0;
    // Mírné zvýhodnění větší vysvětlené plochy zabraňuje tomu, aby
    // algoritmus vybíral pouze nejtmavší tabulku děleného okna.
    const S=bok+.55*hrana+.24*(Math.min(dole||stred,nahore||stred)-stred);
    return S*(1+.029*(w+h));
  }
  const navrhy=[],sablony=[[4,5],[5,8],[7,10],[9,7],[7,13],[12,10]];
  for(let y=5;y<m-3;y+=2)for(let x=4;x<n-3;x+=2){
    if(!v[y*n+x])continue;
    let nej=0,width,height;
    for(const [w,h] of sablony){
      const s=sila(x,y,w,h);
      if(s>nej){nej=s;width=w;height=h;}
    }
    if(nej>28)navrhy.push({x,y,w:width,h:height,s:nej});
  }
  navrhy.sort((a,b)=>b.s-a.s);
  const otvory=[];
  for(let i=0;i<Math.min(navrhy.length,450) && otvory.length<90;i++){
    let {x,y,w,h,s}=navrhy[i];
    if(otvory.some(o=>Math.abs(o.x-x)<(o.w+w)*.48+1 && Math.abs(o.y-y)<(o.h+h)*.48+1))continue;
    for(const [dx,dy] of [[1,0],[0,1],[1,0]]){
      const X=x,Y=y,W=w,H=h;
      for(let j=-1;j<=1;j++)for(let k=-2;k<=2;k++){
        const a=X+j*dx,b=Y+j*dy,u=W+k*dx,v=H+k*dy;
        if(u<3 || v<4 || u>15 || v>16 || v/u<.39 || v/u>3.9)continue;
        const t=sila(a,b,u,v);
        if(t>s){x=a;y=b;w=u;h=v;s=t;}
      }
    }
    if(s>(svetle?38:31))otvory.push({x:x-.5*(1-w%2),y:y-.5*(1-h%2),w,h,svetle});
  }
  return otvory;
}
// Zpětná projekce kandidáta do původních barevných náhledů.
// V každém pohledu zvlášť požadujeme světlejší ostění i viditelné
// vodorovné zakončení. Nepřístupný nebo zakrytý bod nepřispívá.
function over(q,p,t,druhy){
  const a=druhy?q.b:q.a,jasnost=[[],[],[],[],[]],sklo=[];
  for(const u of [-.71,-.28,0,.28,.71])for(const v of [-.69,-.32,0,.32,.69]){
    if(Math.abs(u)>.5 && Math.abs(v)>.5)continue;
    const x=t.x+u*t.w,y=t.y+v*t.h;
    const o=prevod(q,p,x,y);
    const r=promitni(a,q.od+((druhy?o.u:x)+.5)*krok,true);
    if(!r)continue;
    const c=vzorek(a.a.k,r.u,r.radek(((druhy?o.v:y)+.5)*krok));
    if(!c)continue;
    const i=u<-.5?1:u>.5?2:v<-.5?3:v>.5?4:0;
    jasnost[i].push(t.svetle?256-jas(c):jas(c));
    if(!i)sklo.push(c);
  }
  if(jasnost[0].length<6 || jasnost[1].length<2 || jasnost[2].length<2)return;
  const [m,l,r,b,h]=jasnost.map(stred);
  const bok=Math.min(l,r)-m,strop=Math.max(b||0,h||0)-m;
  const stin=a.a.detail && !t.svetle && m<107 && p.cena>.34;
  if(bok<(stin?9:12) || strop<(stin?6:8) || Math.min(b??m,h??m)<m-44)return;
  return {sila:bok+.34*strop,sklo};
}

function najdi(q,p,v){
  const okna=[];
  const navrhy=rezy(v,q.n,q.m);
  const detail=q.a.a.detail && q.b.a.detail;
  if(detail){
    const V=vyrovnej(v,q.n,q.m);
    navrhy.push(...rezy(V,q.n,q.m));
    if(p.cena>.34)navrhy.push(...rezy(V,q.n,q.m,true));
  }
  for(const o of navrhy){
    const a=over(q,p,o,false);
    if(!a)continue;
    const b=over(q,p,o,true);
    if(!b)continue;
    const sila=Math.min(a.sila,b.sila);
    if(sila<(o.svetle?27:detail&&p.cena>.34?14:19))continue;
    const r=prevod(q,p,o.x,o.y),x=q.od+(r.x+.5)*krok,y=(r.y+.5)*krok;
    const w=o.w*krok,h=o.h*krok;
    if(y<1.02 || x<w*.5+.18 || x>q.s.L-w*.5-.18 || y-h*.5<.01 || y+h*.5>q.m*krok-.32)continue;
    const chyba=krok*Math.hypot(r.u-o.x,r.v-o.y);
    const otvor={x,y,w,h,sila,chyba,svetle:o.svetle,sklo:[...a.sklo,...b.sklo]};
    const i=okna.findIndex(t=>t.svetle===o.svetle &&
      Math.abs(t.x-x)<(t.w+w)*.42 && Math.abs(t.y-y)<(t.h+h)*.43);
    if(i===-1)okna.push(otvor);
    else if(sila>okna[i].sila)okna[i]=otvor;
  }
  // Řada prosvětlených oken nebo stažených bílých žaluzií má
  // opačný kontrast. Na jedné stěně nepokládáme za okna i sloupky.
  const svetla=okna.filter(o=>o.svetle);
  return svetla.length>=3 && svetla.length>okna.length*.6?svetla:okna.filter(o=>!o.svetle);
}

function plna(q,g){
  const {n,m,s}=q;
  const h=s.b.levels*3.1 || s.b.h;
  if(!(h>=4 && h<=15.6) || h===5 && !s.b.mereni && !s.b.levels ||
     n*krok<s.L*.85 || q.od>.13*s.L || q.a.pix<43 || q.b.pix<43 ||
     Math.max(q.a.a.rozptyl,q.b.a.rozptyl)>4.4)return false;
  const zac=6,konec=Math.min(m-2,Math.floor(h*.8/krok));
  let pruhu=0;
  for(let y=zac;y<konec;y++){
    const v=[];
    for(let i=y*n;i<(y+1)*n;i++)if(g[i])v.push(g[i]);
    if(v.length<.77*n)return false;
    v.sort((a,b)=>a-b);
    const rozdil=v[Math.floor(.96*v.length)]-v[Math.floor(.04*v.length)];
    if(rozdil>34 || v[0]<46 || v.at(-1)>240 || v.at(-1)-v[0]>59)return false;
    if(rozdil>4 && v.length>.9*n)pruhu++;
  }
  return pruhu>=(konec-zac)*.62;
}

export function rozlisOkna(q){
  const A=narovnej(q,q.a),B=narovnej(q,q.b);
  const p=srovnej(q,A.hodnoty,B.hodnoty);
  if(!p || p.cena<.235){
    if(plna(q,A.hodnoty) && plna(q,B.hodnoty))return {plna:true,A,B,q};
    return;
  }
  const v=velikost(q,p,A.hodnoty,B.hodnoty);
  const okna=najdi(q,p,v);
  return {A,B,q,p,okna,plna:!okna.length && plna(q,A.hodnoty) && plna(q,B.hodnoty)};
}

// Zbytkový posun celé mřížky oproti mapě. Ve třetím a dalších
// pohledech nemáme párovou transformaci, měříme přímo v obraze.
// Při porovnání všech poloh zůstávají stejné otvory i kamery.
export function overRozvrh(s,v){
  if(!v.osy.length || s.pohledy.length<3)return;
  const sirka=v.roztec*v.sirka;
  const d=Math.min(.18,v.roztec*.055);
  const posuny=[0,-d,d,-2*d,2*d,-3*d,3*d];
  const vzorky=v.rady.flatMap(r=>r.osy.map(x=>({x,y:r.y,h:r.vyska})));
  const hlasy=[];
  for(const p of s.pohledy){
    const k=p.a.k;
    const ceny=posuny.map(()=>0);
    let n=0;
    for(let i=0;i<vzorky.length;i+=Math.ceil(vzorky.length/24)){
      const {x,y,h}=vzorky[i];
      const pruh=u=>{
        const q=promitni(p,u,true);
        if(!q)return NaN;
        const a=vzorek(k,q.u,q.radek(y-.18*h)),b=vzorek(k,q.u,q.radek(y+.18*h));
        return a && b?(jas(a)+jas(b))*.5:NaN;
      };
      const kandidati=posuny.map(t=>{
        const l=pruh(x+t-.69*sirka),r=pruh(x+t+.69*sirka);
        const stred=(pruh(x+t-.19*sirka)+pruh(x+t+.19*sirka))*.5;
        return omez(v.svetle?stred-.33*(l+r)-.34*Math.max(l,r):.33*(l+r)+.34*Math.min(l,r)-stred,-42,70);
      });
      if(!kandidati.every(Number.isFinite))continue;
      for(let j=0;j<ceny.length;j++)ceny[j]+=kandidati[j];
      n++;
    }
    if(n>=Math.max(2,Math.min(vzorky.length,24)*.39))hlasy.push({id:k.udaje.id,c:ceny.map(t=>t/n)});
  }
  if(hlasy.length<3)return;
  let nej=0,cena=2.5;
  for(let i=1;i<posuny.length;i++){
    const t=posuny[i];
    if(v.osy[0]+t<.45 || v.osy.at(-1)+t>s.L-.45)continue;
    const souhlas=hlasy.filter(o=>o.c[i]>o.c[0]+3 && o.c[i]>9);
    if(souhlas.length<2 || !souhlas.some(a=>!v.zdroje.includes(a.id)))continue;
    const zisk=hlasy.reduce((sum,o)=>sum+omez(o.c[i]-o.c[0],-26,26),0)/hlasy.length-6*Math.abs(t);
    if(zisk>cena){cena=zisk;nej=i;}
  }
  if(!nej)return;
  const opora=hlasy.filter(o=>o.c[nej]>o.c[0]+3 && o.c[nej]>9);
  v.zdroje=[...new Set([...v.zdroje,...opora.map(o=>o.id)])].sort();
  v.posun=Math.round(100*posuny[nej])/100;
  const posun=x=>Math.round((x+v.posun)*100)/100;
  v.osy=v.osy.map(posun);
  for(const r of v.rady)r.osy=r.osy.map(posun);
}
