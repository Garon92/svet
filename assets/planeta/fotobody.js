// Rekonstrukce detailů. Vstupy jsou vyrovnané kamery a místní výšky.
// Popisy malých výřezů, pixely ani stopy bodů se z workeru neodesílají.
import { omez, povrch } from './prostor.js?v=e3bd05bd';
import { opakovany, zeleny } from './foto-textura.js?v=e3bd05bd';
import { prekryv } from './fotopary.js?v=e3bd05bd';
import { vyrovnejSvazek } from './foto-svazek.js?v=e3bd05bd';
import { hustsi } from './foto-hloubka.js?v=e3bd05bd';
import { paprsek, protni, doKamery, chybaBodu, zpresniBod } from './foto-paprsek.js?v=e3bd05bd';
export { paprsek, protni, doKamery, zpresniBod };

function silaRohu(jas,o,w,krok){
  let a=0,b=0,c=0;
  for(let j=-2;j<=2;j+=krok)for(let i=-2;i<=2;i+=krok){
    const p=o+j*w+i,r=jas[p+1]-jas[p-1],s=jas[p+w]-jas[p-w];
    a+=r*r;b+=s*s;c+=r*s;
  }
  if(a<1600||b<1600)return 0;
  return a+b-Math.sqrt((a-b)**2+4*c*c);
}

// Z hrubé mřížky přejdeme na skutečné lokální maximum včetně
// podpixelové polohy. Jediný pixel může u vzdálené zdi znamenat metr.
function zpresniRoh(p,jas,w){
  let v=0,dx=0,dy=0;
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
    const s=silaRohu(jas,p.o+j*w+i,w,1);
    if(s>v){v=s;dx=i;dy=j}
  }
  p.o+=dx+dy*w;
  function posun(k){
    const a=silaRohu(jas,p.o-k,w,1),b=silaRohu(jas,p.o+k,w,1);
    const q=2*v-a-b;
    return q>0?omez((b-a)*.5/q,-.5,.5):0;
  }
  p.x+=dx+posun(1);p.y+=dy+posun(w);
}

// Lokální maxima menšího vlastního čísla matice gradientů. Rozložíme
// je po snímku, aby jedna mříž nebo koruna nespotřebovala celý rozpočet.
function body(k,teren,podrobne,hd){
  const {sirka:w,vyska:h}=hd||k,detail=hd?hd.pixely:k.detail;
  const jas=new Uint8Array(w*h);
  for(let i=0,q=0;i<jas.length;i++,q+=4)
    jas[i]=(detail[q]*2+detail[q+1]*5+detail[q+2])>>3;
  const mriz=new Map();
  const pano=k.zaber>6,policko=(podrobne?9:12)*w/k.sirka;
  const krok=Math.max(2,Math.round(w/(podrobne?700:510)));
  const omezeni=hd?(podrobne?510:238):(podrobne?620:360);
  for(let y=pano?Math.ceil(h*.205):10;y<(pano?h*.705:h-10);y+=krok){
    for(let x=10;x<w-10;x+=krok){
      const o=y*w+x;
      if(!detail[(o-8*w-8)*4+3]||!detail[(o+8*w+8)*4+3]||
        !detail[(o-8*w+8)*4+3]||!detail[(o+8*w-8)*4+3])continue;
      const sila=silaRohu(jas,o,w,2);
      if(sila<3400)continue;
      const id=Math.floor(x/policko)+w*Math.floor(y/policko);
      if(sila>(mriz.get(id)?.sila||0))mriz.set(id,{x,y,o,sila});
    }
  }
  const vystup=[],vybrane=new Set();
  for(const p of [...mriz.values()].sort((a,b)=>b.sila-a.sila)){
    if(vystup.length>=omezeni)break;
    zpresniRoh(p,jas,w);
    if(vybrane.has(p.o) || opakovany(jas,p.o,w))continue;
    vybrane.add(p.o);
    // Směr a síla gradientů v devíti hladce se prolínajících oblastech.
    // Malá změna měřítka nebo posun o pixel nemá skokově vyměnit popis.
    const popis=new Float32Array(36),svetlo=new Float32Array(25);
    let zelen=0;
    for(let v=-7;v<=7;v++)for(let u=-7;u<=7;u++){
      const i=p.o+v*w+u,q=i*4;
      svetlo[Math.floor((u+7)/3)+5*Math.floor((v+7)/3)]+=jas[i];
      const a=jas[i+1]-jas[i-1],b=jas[i+w]-jas[i-w];
      const tx=1+u*.2,ty=1+v*.2;
      if(zeleny(detail[q],detail[q+1],detail[q+2]))zelen++;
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
    let prumer=0;
    for(let i=0;i<25;i++)prumer+=svetlo[i]/25;
    norma=0;
    for(let i=0;i<25;i++){svetlo[i]-=prumer;norma+=svetlo[i]**2}
    if(norma<2000)continue;
    norma=1/Math.sqrt(norma);
    for(let i=0;i<25;i++)svetlo[i]*=norma;
    const u=(p.x+.5)/w,v=(p.y+.5)/h;
    vystup.push({paprsek:paprsek(k,u,v,teren),popis,svetlo,zelen:zelen>56,u,v});
  }
  return vystup;
}

function porovnej(a,b){
  let g=0;
  for(let n=0;n<36;n++)g+=a.popis[n]*b.popis[n];
  if(g<.7)return 0;
  let j=0;
  for(let n=0;n<25;n++)j+=a.svetlo[n]*b.svetlo[n];
  return .88*g+.12*j;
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
      const s=porovnej(a,b);
      if(s>.66){zapis(leva[i],s,j);zapis(prava[j],s,i)}
    }
  }
  const navrhy=[];
  for(const [i,m] of leva.entries()){
    if(m.prvni<.886)continue;
    const j=m.protikus,p=prava[j];
    if(p.protikus!==i || 1-m.prvni>.66*(1-Math.max(p.druhy,m.druhy)))continue;
    const a=A[i],b=B[j],bod=protni(a.paprsek,b.paprsek);
    navrhy.push({a,b,bod,s:m.prvni});
  }
  return navrhy;
}

function potvrzeni(p,m,a,b,pamet){
  const dalsi=[];
  for(const [k,list] of pamet){
    if(k===a || k===b || !list.length)continue;
    if(Math.hypot(k.x-a.x,k.z-a.z)<2.8 || Math.hypot(k.x-b.x,k.z-b.z)<2.8 ||
        dalsi.some(([v])=>Math.hypot(k.x-v.x,k.z-v.z)<2.8))continue;
    const q=doKamery(k,p.x,p.y-list[0].paprsek.y,p.z);
    if(!q)continue;
    let nej=.86,zapas;
    for(const bod of list){
      let dx=Math.abs(bod.u-q.u);
      if(k.zaber>6)dx=Math.min(dx,1-dx);
      const e=(dx*k.sirka)**2+((bod.v-q.v)*k.vyska)**2;
      if(e>49)continue;
      const s=.5*(porovnej(bod,m.a)+porovnej(bod,m.b))-e*.0011;
      if(s>nej){nej=s;zapas=bod}
    }
    if(zapas)dalsi.push([k,zapas]);
  }
  return dalsi;
}

// Samostatné volání umožňuje zkontrolovat finální polohy kamer bez
// opakovaného výpočtu hloubek. Vrácená měření zůstávají uvnitř workeru.
export function srovnejKamery(data,fotky,profil){
  if(!(data?.size>=2 && data.step>0 && data.heights?.length===data.size**2) || fotky.length<2)return;
  const zem=povrch(data),podrobne=data.podrobneFoto===true;
  const mozne=[...new Map(fotky.filter(k=>k.detail?.length===4*k.sirka*k.vyska && k.udaje?.id)
    .map(k=>[k.udaje.id,k])).values()]
    .sort((a,b)=>a.udaje.id<b.udaje.id?-1:a.udaje.id>b.udaje.id?1:0);
  const dvojice=[];
  for(let i=0;i<mozne.length;i++)for(let j=i+1;j<mozne.length;j++){
    const a=mozne[i],b=mozne[j],shoda=prekryv(a,b);
    if(shoda>.065)dvojice.push({a,b,shoda});
  }
  const pamet=new Map(),jemne=new Map(),stopy=new Set(),mereni=[];
  function priprav(k){
    if(pamet.has(k))return;
    const h=zem(k.x,k.z),hd=k.hd;
    pamet.set(k,body(k,h,podrobne));
    if(hd?.sirka>=k.sirka*1.5 && hd.vyska>=k.vyska*1.5 &&
       hd.sirka<=4096 && hd.vyska<=4096 && hd.pixely?.length===4*hd.sirka*hd.vyska)
      jemne.set(k,body(k,h,podrobne,hd));
  }
  // Každé kameře ponecháme nejsilnějšího partnera, i když se většina
  // dobrých dvojic potkává jen na jednom konci ulice.
  dvojice.sort((a,b)=>b.shoda-a.shoda);
  const videne=new Set(),nutne=new Set();
  for(const d of dvojice){
    if(!videne.has(d.a)||!videne.has(d.b))nutne.add(d);
    videne.add(d.a);videne.add(d.b);
  }
  const limit=podrobne?64:21;
  let zbyva=Math.max(0,limit-nutne.size);
  const volba=dvojice.filter(d=>nutne.has(d) || zbyva-- > 0).slice(0,limit);
  for(const {a,b} of volba){priprav(a);priprav(b)}
  // Srovnáváme výřezy na příslušné úrovni pyramidy. Tentýž obrazový
  // roh z náhledu a detailu může v jedné kameře podpořit jen jednu stopu.
  for(const vrstva of [jemne,pamet])for(const {a,b} of volba){
    if(!vrstva.has(a) || !vrstva.has(b))continue;
    const navrhy=pary(vrstva.get(a),vrstva.get(b));
    for(const n of navrhy){
      if(stopy.has(n.a)||stopy.has(n.b))continue;
      const {x,z,y,chyba,sinus,t,s}=n.bod;
      const vyska=y-zem(x,z);
      if(!(vyska>.15 && vyska<68))continue;
      // Při opakujících se oknech nestačí blízká barva ani dvojice
      // korespondujících bodů. Hledáme konzistentní posun i v sousedství.
      const opora=navrhy.some(m=>m!==n &&
        (m.a.u-n.a.u)**2+(m.a.v-n.a.v)**2<.041 &&
        (m.a.u-n.a.u-m.b.u+n.b.u)**2+(m.a.v-n.a.v-m.b.v+n.b.v)**2<.003 &&
        Math.hypot(m.bod.x-x,m.bod.z-z)<Math.min(11,t*.48));
      // Opětovné párování nesmí stejný bod se dvěma různými okny
      // započítat jako nezávislé potvrzení. Ve stopě je jedno měření na kameru.
      const dalsi=potvrzeni(n.bod,n,a,b,vrstva).filter(([,v])=>!stopy.has(v));
      if(!opora && !dalsi.length && (n.s<.975 || chyba>.4 || sinus<.2))continue;
      let poz=[[a,n.a],[b,n.b],...dalsi];
      let q=zpresniBod(n.bod,poz);
      if(!q)continue;
      if(q.odchylky.some(d=>d>4.5)){
        poz=poz.filter((_,i)=>i<2||q.odchylky[i]<=4.5);
        q=zpresniBod(n.bod,poz);
      }
      if(!q || q.odchylky.some(d=>d>4.5) || Math.hypot(x-q.x,z-q.z)>.65+.07*Math.min(t,s))continue;
      const h=q.y-zem(q.x,q.z);
      if(!(h>.15 && h<68))continue;
      const nejistota=((a.odchylka??3)+(b.odchylka??3))*.5;
      const odchylka=Math.sqrt(q.odchylky.reduce((a,b)=>a+b*b,0)/poz.length);
      const jistota=omez(.38+(n.s-.88)*2.1+sinus*.18+(opora?.14:0)-
        chyba*.18-nejistota*.018+Math.min(a.kalibrace?.jistota||0,b.kalibrace?.jistota||0)*.09,.12,.87);
      const pred=poz.reduce((sum,[k,b])=>sum+Math.hypot(...chybaBodu(n.bod,k,b))**2,0)/poz.length;
      const bod={x:q.x,z:q.z,y:h,chyba,odchylka,pred:Math.sqrt(pred),jistota:poz.length>=3?
        Math.min(.94,jistota+.14-.034*odchylka):Math.min(.49,jistota),
        zelen:n.a.zelen&&n.b.zelen,zdroje:poz.map(([k])=>k.udaje.id).sort()};
      for(const [k,v] of poz){
        stopy.add(v);
        if(vrstva===jemne)for(const o of pamet.get(k))
          if(((o.u-v.u)*k.sirka)**2+((o.v-v.v)*k.vyska)**2<12)stopy.add(o);
      }
      mereni.push({bod:q,poz,detail:bod});
    }
  }
  const svazek=vyrovnejSvazek(mereni,zem,profil);
  return {svazek,mereni,zem,podrobne,volba,pamet};
}

export function spojBody(data,fotky,profil){
  const reseni=srovnejKamery(data,fotky,profil);
  if(!reseni)return [];
  const {svazek,mereni,zem,podrobne,volba,pamet}=reseni;
  const platne=[];
  for(const t of mereni){
    if(svazek.kamery){
      // Po změně poloh znovu zaměříme i kontrolní body, včetně ověření
      // úhlu a souhlasu výšek prvních dvou paprsků.
      const p=protni(t.poz[0][1].paprsek,t.poz[1][1].paprsek);
      if(!p)continue;
      const q=zpresniBod(p,t.poz);
      if(!q || q.odchylky.some(d=>d>4.5) || Math.hypot(p.x-q.x,p.z-q.z)>.65+.07*Math.min(p.t,p.s))continue;
      const h=q.y-zem(q.x,q.z);
      if(!(h>.15 && h<68))continue;
      const odchylka=Math.sqrt(q.odchylky.reduce((a,b)=>a+b*b,0)/t.poz.length);
      t.bod=q;
      Object.assign(t.detail,{x:q.x,z:q.z,y:h,odchylka,chyba:p.chyba});
    }
    platne.push(t);
  }
  const rohy=platne.map(t=>t.detail).sort((a,b)=>b.jistota-a.jistota).slice(0,podrobne?1800:512);
  const vice=rohy.filter(p=>p.zdroje.length>2);
  const prumer=k=>vice.length?Math.round(1000*vice.reduce((s,p)=>s+p[k],0)/vice.length)/1000:null;
  const {body:hloubky,statistika:hustota}=hustsi(platne,volba,zem,podrobne,pamet);
  // Chybu průmětu měříme jen na pozorovaných rozích. Zpětný nesoulad
  // plošných shod má jiný význam a jeho přičtení by průměr zkreslilo.
  (profil.snimky??={}).stereo={dvojice:volba.length,body:rohy.length+hloubky.length,
    rohy:rohy.length,rohyPotvrzene:vice.length,potvrzene:vice.length+hustota.potvrzene,
    pred:prumer('pred'),po:prumer('odchylka'),svazek,hustota};
  return rohy.concat(hloubky);
}
