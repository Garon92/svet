// Řídká rekonstrukce detailů. Vstupy jsou vyrovnané kamery a místní výšky.
// Popisy malých výřezů, pixely ani stopy bodů se z workeru neodesílají.
import { omez, povrch } from './prostor.js?v=baaf51ea';
import { prekryv } from './fotopary.js?v=baaf51ea';

const pi=Math.PI;
export function paprsek(k,u,v,teren){
  const pano=k.zaber>6, f=2*Math.tan(k.zaber/2);
  const a=pano ? (u-.5)*2*pi : Math.atan((u-.5)*f);
  const sklon=pano ? Math.tan((.5-v)*pi) : (.5-v)*f*k.pomer*Math.cos(a);
  const oko=k.oko??(pano?2.25:1.65);
  return {x:k.x,z:k.z,y:teren+oko,dx:Math.sin(k.smer+a),dz:-Math.cos(k.smer+a),sklon};
}

export function protni(a,b){
  // Úhel průsečíku a délka obou paprsků omezí nestabilní hloubky.
  const det=a.dx*b.dz-a.dz*b.dx;
  if(Math.abs(det)<.129 || a.dx*b.dx+a.dz*b.dz<.35)return;
  const x=b.x-a.x,z=b.z-a.z;
  const t=(x*b.dz-z*b.dx)/det,s=(x*a.dz-z*a.dx)/det;
  if(!(t>2 && t<70 && s>2 && s<70) || t>2.5*s || s>2.5*t)return;
  const y=a.y+t*a.sklon,h=b.y+s*b.sklon,chyba=Math.abs(y-h);
  if(!(chyba<.43+.024*Math.min(t,s)))return;
  return {x:a.x+a.dx*t,z:a.z+a.dz*t,y:(y+h)/2,chyba,sinus:Math.abs(det),t,s};
}

// Lokální maxima menšího vlastního čísla matice gradientů. Rozložíme
// je po snímku, aby jedna mříž nebo koruna nespotřebovala celý rozpočet.
function body(k,teren){
  const {sirka:w,vyska:h,detail}=k;
  const jas=new Uint8Array(w*h);
  for(let i=0,q=0;i<jas.length;i++,q+=4)
    jas[i]=(detail[q]*2+detail[q+1]*5+detail[q+2])>>3;
  const mriz=new Map();
  const pano=k.zaber>6;
  for(let y=pano?Math.ceil(h*.205):10;y<(pano?h*.705:h-10);y+=2){
    for(let x=10;x<w-10;x+=2){
      const o=y*w+x;
      if(!detail[(o-8*w-8)*4+3]||!detail[(o+8*w+8)*4+3]||
        !detail[(o-8*w+8)*4+3]||!detail[(o+8*w-8)*4+3])continue;
      let a=0,b=0,c=0;
      for(let j=-2;j<=2;j+=2)for(let i=-2;i<=2;i+=2){
        const p=o+j*w+i,r=jas[p+1]-jas[p-1],s=jas[p+w]-jas[p-w];
        a+=r*r;b+=s*s;c+=r*s;
      }
      if(a<1600||b<1600)continue;
      const sila=a+b-Math.sqrt((a-b)**2+4*c*c);
      if(sila<3400)continue;
      const id=(x>>4)+128*(y>>4);
      if(sila>(mriz.get(id)?.sila||0))mriz.set(id,{x,y,o,sila});
    }
  }
  const vystup=[];
  for(const p of [...mriz.values()].sort((a,b)=>b.sila-a.sila)){
    if(vystup.length>=196)break;
    // Směr a síla gradientů v devíti hladce se prolínajících oblastech.
    // Malá změna měřítka nebo posun o pixel nemá skokově vyměnit popis.
    const popis=new Float32Array(36);
    let zelen=0;
    for(let v=-7;v<=7;v++)for(let u=-7;u<=7;u++){
      const i=p.o+v*w+u,q=i*4;
      const a=jas[i+1]-jas[i-1],b=jas[i+w]-jas[i-w];
      const tx=1+u*.2,ty=1+v*.2;
      if(detail[q+1]>detail[q]+5 && detail[q+1]>detail[q+2]+9)zelen++;
      for(let y=Math.max(0,Math.floor(ty));y<=Math.min(2,Math.floor(ty)+1);y++)
        for(let x=Math.max(0,Math.floor(tx));x<=Math.min(2,Math.floor(tx)+1);x++){
          const vaha=(1-Math.abs(ty-y))*(1-Math.abs(tx-x));
          const n=(y*3+x)*4;
          popis[n+(a<0?1:0)]+=Math.abs(a)*vaha;
          popis[n+(b<0?3:2)]+=Math.abs(b)*vaha;
        }
    }
    let norma=0;
    for(let i=0;i<36;i++)norma+=popis[i]**2;
    if(norma<64000)continue;
    norma=1/Math.sqrt(norma);
    for(let i=0;i<36;i++)popis[i]*=norma;
    const u=(p.x+.5)/w,v=(p.y+.5)/h;
    vystup.push({paprsek:paprsek(k,u,v,teren),popis,zelen:zelen>56,u,v});
  }
  return vystup;
}

function pary(A,B){
  const shody=()=>({prvni:0,druhy:0,protikus:null});
  const leva=A.map(shody),prava=B.map(shody);
  function zapis(m,s,b){
    if(s>m.prvni){m.druhy=m.prvni;m.prvni=s;m.protikus=b}
    else if(s>m.druhy)m.druhy=s;
  }
  for(let i=0;i<A.length;i++){
    const a=A[i],pa=a.paprsek;
    for(let j=0;j<B.length;j++){
      const b=B[j],pb=b.paprsek;
      if(Math.abs(pa.sklon-pb.sklon)>.52 || !protni(pa,pb))continue;
      let s=0;
      for(let n=0;n<36;n++)s+=a.popis[n]*b.popis[n];
      if(s>.66){zapis(leva[i],s,j);zapis(prava[j],s,i)}
    }
  }
  const navrhy=[];
  for(const [i,m] of leva.entries()){
    if(m.prvni<.91)continue;
    const j=m.protikus,p=prava[j];
    if(p.protikus!==i || 1-m.prvni>.66*(1-Math.max(p.druhy,m.druhy)))continue;
    const a=A[i],b=B[j],bod=protni(a.paprsek,b.paprsek);
    navrhy.push({a,b,bod,s:m.prvni});
  }
  return navrhy;
}

// Zpětný průmět do nezávislé kamery. Vzdálenost uvádíme v pixelech
// místního rastru, v panoramatu po kratší straně přes poledník.
export function doKamery(k,x,y,z){
  const dx=x-k.x,dz=z-k.z,d=Math.hypot(dx,dz),pano=k.zaber>6;
  if(d<1.6 || d>80)return;
  const a=Math.atan2(dx,-dz)-k.smer;
  const smer=a-2*pi*Math.round(a/(2*pi)),f=2*Math.tan(k.zaber/2);
  if(!pano && Math.abs(smer)>.5*k.zaber)return;
  const u=pano?.5+smer/(2*pi):.5+Math.tan(smer)/f;
  const v=pano?.5-Math.atan2(y,d)/pi:.5-y/(d*Math.cos(smer)*f*k.pomer);
  if(v>.95||v<.05)return;
  return {u,v,d};
}

function chybaBodu(p,k,b){
  const q=doKamery(k,p.x,p.y-b.paprsek.y,p.z);
  if(!q)return;
  let dx=q.u-b.u;
  if(k.zaber>6)dx-=Math.round(dx);
  return [dx*k.sirka,(q.v-b.v)*k.vyska];
}

function potvrzeni(p,m,a,b,pamet){
  const dalsi=[];
  for(const [k,list] of pamet){
    if(k===a || k===b || !list.length)continue;
    const q=doKamery(k,p.x,p.y-list[0].paprsek.y,p.z);
    if(!q)continue;
    let nej=.89,zapas;
    for(const bod of list){
      let dx=Math.abs(bod.u-q.u);
      if(k.zaber>6)dx=Math.min(dx,1-dx);
      const e=(dx*k.sirka)**2+((bod.v-q.v)*k.vyska)**2;
      if(e>49)continue;
      let s=0;
      for(let n=0;n<36;n++)s+=bod.popis[n]*(m.a.popis[n]+m.b.popis[n])*.5;
      s-=e*.0011;
      if(s>nej){nej=s;zapas=bod}
    }
    if(zapas)dalsi.push([k,zapas]);
  }
  return dalsi;
}

// Počáteční průsečík dvou paprsků minimalizuje vzdálenost v metrech.
// Následuje lokální minimalizace chyby v pixelech všech pozorování.
// Robustní váha omezuje odlehlou shodu, zvlášť u opakujících se oken.
export function zpresniBod(p,poz){
  const chyba=v=>poz.map(([k,b])=>chybaBodu(v,k,b));
  const cena=e=>e.reduce((s,q)=>{
    if(!q)return Infinity;
    const d=Math.hypot(...q);
    return s+(d<2?d*d:4*d-4);
  },0);
  let e=chyba(p),c=cena(e);
  if(!Number.isFinite(c))return;
  const puvodni=c;
  for(let i=0;i<5 && c>.001;i++){
    const j=['x','y','z'].map(o=>chyba({...p,[o]:p[o]+.004}));
    if(j.some(q=>q.some(x=>!x)))break;
    // Normální rovnice se slabým tlumením, 3 neznámé.
    const m=[[.06,0,0,0],[0,.06,0,0],[0,0,.06,0]];
    for(let n=0;n<e.length;n++){
      const vaha=Math.min(1,2/Math.hypot(...e[n]));
      for(let r=0;r<2;r++){
        const d=j.map(q=>(q[n][r]-e[n][r])*250);
        for(let l=0;l<3;l++){
          m[l][3]-=vaha*d[l]*e[n][r];
          for(let t=0;t<3;t++)m[l][t]+=vaha*d[l]*d[t];
        }
      }
    }
    for(let l=0;l<3;l++)for(let r=0;r<3;r++)if(r!==l){
      const f=m[r][l]/m[l][l];
      for(let t=l;t<4;t++)m[r][t]-=f*m[l][t];
    }
    const [x,y,z]=m.map((r,l)=>r[3]/r[l]);
    if(Math.hypot(x,y,z)>2.5)break;
    const nove={x:p.x+x,y:p.y+y,z:p.z+z},qe=chyba(nove),qc=cena(qe);
    if(!(qc<c))break;
    p=nove;e=qe;c=qc;
  }
  return {x:p.x,y:p.y,z:p.z,odchylky:e.map(v=>Math.hypot(...v)),cena:c,puvodni};
}

export function spojBody(data,fotky,profil){
  if(!data.heights || !data.step || !data.size || fotky.length<2)return [];
  const zem=povrch(data);
  const mozne=[...new Map(fotky.filter(k=>k.detail?.length===4*k.sirka*k.vyska && k.udaje?.id)
    .map(k=>[k.udaje.id,k])).values()];
  const dvojice=[];
  for(let i=0;i<mozne.length;i++)for(let j=i+1;j<mozne.length;j++){
    const a=mozne[i],b=mozne[j],shoda=prekryv(a,b);
    if(shoda>.065)dvojice.push({a,b,shoda});
  }
  const pamet=new Map(),stopy=new Map(),vystup=[];
  function ziskej(k){
    if(!pamet.has(k))pamet.set(k,body(k,zem(k.x,k.z)));
    return pamet.get(k);
  }
  const volba=dvojice.sort((a,b)=>b.shoda-a.shoda).slice(0,20);
  for(const {a,b} of volba){ziskej(a);ziskej(b)}
  for(const {a,b} of volba){
    const navrhy=pary(ziskej(a),ziskej(b));
    for(const n of navrhy){
      const {x,z,y,chyba,sinus,t,s}=n.bod;
      const vyska=y-zem(x,z);
      if(!(vyska>.15 && vyska<68))continue;
      // Při opakujících se oknech nestačí blízká barva ani dvojice
      // korespondujících bodů. Hledáme konzistentní posun i v sousedství.
      const opora=navrhy.some(m=>m!==n &&
        (m.a.u-n.a.u)**2+(m.a.v-n.a.v)**2<.041 &&
        (m.a.u-n.a.u-m.b.u+n.b.u)**2+(m.a.v-n.a.v-m.b.v+n.b.v)**2<.003 &&
        Math.hypot(m.bod.x-x,m.bod.z-z)<Math.min(11,t*.48));
      const dalsi=potvrzeni(n.bod,n,a,b,pamet);
      if(!opora && !dalsi.length && (n.s<.975 || chyba>.4 || sinus<.2))continue;
      // Opětovné párování nesmí stejný bod se dvěma různými okny
      // započítat jako nezávislé potvrzení. Ve stopě je jedno měření na kameru.
      if(stopy.has(n.a)||stopy.has(n.b))continue;
      let poz=[[a,n.a],[b,n.b],...dalsi.filter(([,v])=>!stopy.has(v))];
      let q=zpresniBod(n.bod,poz);
      if(!q)continue;
      if(q.odchylky.some(d=>d>4.5)){
        poz=poz.filter((_,i)=>i<2||q.odchylky[i]<=4.5);
        q=zpresniBod(n.bod,poz);
      }
      if(!q || q.odchylky.some(d=>d>4.5) || Math.hypot(x-q.x,z-q.z)>.65+.07*Math.min(t,s))continue;
      const h=q.y-zem(q.x,q.z);
      if(!(h>.15 && h<68))continue;
      const nejistota=(a.odchylka+b.odchylka)*.5;
      const odchylka=Math.sqrt(q.odchylky.reduce((a,b)=>a+b*b,0)/poz.length);
      const jistota=omez(.38+(n.s-.88)*2.1+sinus*.18+(opora?.14:0)-
        chyba*.18-nejistota*.018+Math.min(a.kalibrace?.jistota||0,b.kalibrace?.jistota||0)*.09,.12,.87);
      const pred=poz.reduce((sum,[k,b])=>sum+Math.hypot(...chybaBodu(n.bod,k,b))**2,0)/poz.length;
      const bod={x:q.x,z:q.z,y:h,chyba,odchylka,pred:Math.sqrt(pred),jistota:poz.length>=3?
        Math.min(.94,jistota+.14-.034*odchylka):Math.min(.49,jistota),
        zelen:n.a.zelen&&n.b.zelen,zdroje:poz.map(([k])=>k.udaje.id).sort()};
      for(const [,v] of poz)stopy.set(v,bod);
      vystup.push(bod);
    }
  }
  const body3d=vystup.sort((a,b)=>b.jistota-a.jistota).slice(0,512);
  const vice=body3d.filter(p=>p.zdroje.length>2);
  const prumer=k=>vice.length?Math.round(1000*vice.reduce((s,p)=>s+p[k],0)/vice.length)/1000:null;
  profil.snimky.stereo={dvojice:Math.min(dvojice.length,20),body:body3d.length,
    potvrzene:vice.length,pred:prumer('pred'),po:prumer('odchylka')};
  return body3d;
}
