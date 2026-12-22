// Polohusté stereo. Vzorkujeme texturu malého společného výřezu v metrech.
// Vyhodnocení každé další kamery používá její vlastní projekci a rozlišení.
import { omez } from './prostor.js?v=545396b1';
import { paprsek, doKamery } from './foto-paprsek.js?v=545396b1';
import { linearizuj } from './foto-svazek.js?v=545396b1';
import { opakovany, zeleny } from './foto-textura.js?v=545396b1';

const stred={u:.5,v:.5};
const vyrez=()=>({jas:new Float64Array(25),prumer:0,norma:0,r:0,b:0,zelen:false});
const delka=(a,p)=>Math.hypot(p.x-a.x,p.z-a.z);
const vzdal=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const klic=p=>[p.x,p.y,p.z].map(x=>Math.floor(x*3)).join(',');
const bod=(r,d)=>({x:r.x+r.dx*d,y:r.y+r.sklon*d,z:r.z+r.dz*d});

// Průměty středu a dvou vektorů malé svislé plochy. Lineární přiblížení
// je jen uvnitř výřezu. Každý kandidát hloubky dostane novou transformaci.
function vzorkuj(k,p,t,m){
  const g=linearizuj(k,p,stred);
  if(!g)return false;
  const {w,h,pixely:a,pano}=k;
  const cx=(g.u/k.sirka+.5)*w-.5,cy=(g.v/k.vyska+.5)*h-.5;
  const du=(g.a[0]*t.x+g.a[2]*t.z)*w/k.sirka;
  const dv=(g.b[0]*t.x+g.b[2]*t.z)*h/k.vyska,dy=g.b[1]*t.k*h/k.vyska;
  // Záporná horizontální derivace značí pohled z druhé strany stěny.
  if(!(du>.55 && dy<-.55 && Math.max(du,-dy)<18))return false;
  let s=0,s2=0,n=0,r=0,b=0,zelen=0;
  for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++){
    let u=cx+x*du;
    const v=cy+x*dv+y*dy;
    if(pano)u-=w*Math.floor(u/w);
    if(!(v>=0 && v<h-1 && u>=0 && (pano || u<w-1)))return false;
    const i=Math.floor(u),j=Math.floor(v),o=4*(i+w*j),vpravo=i===w-1?o+4-4*w:o+4;
    const dole=o+4*w,roh=vpravo+4*w;
    if(!a[o+3]||!a[vpravo+3]||!a[dole+3]||!a[roh+3])return false;
    const f=u-i,d=v-j,l=(1-f)*(1-d),q=f*(1-d),e=(1-f)*d;
    const R=l*a[o]+q*a[vpravo]+e*a[dole]+f*d*a[roh];
    const G=l*a[o+1]+q*a[vpravo+1]+e*a[dole+1]+f*d*a[roh+1];
    const B=l*a[o+2]+q*a[vpravo+2]+e*a[dole+2]+f*d*a[roh+2];
    const vaha=(2*R+5*G+B)/8;
    m.jas[n++]=vaha;s+=vaha;s2+=vaha*vaha;
    r+=R-G;b+=B-G;
    if(zeleny(R,G,B))zelen++;
  }
  const rozptyl=s2-s*s/25;
  if(rozptyl<25*7**2)return false;
  m.prumer=s/25;m.norma=1/Math.sqrt(rozptyl);m.r=r/25;m.b=b/25;m.zelen=zelen>=9;
  return true;
}

// Normalizovaná korelace tlumí vliv expozice, barevná odchylka chrání
// před záměnou obrysu stromu za podobně světlou hranu střechy.
function shoda(a,b){
  const odstin=Math.abs(a.r-b.r)+Math.abs(a.b-b.b);
  if(odstin>42 || Math.abs(a.prumer-b.prumer)>69 || a.norma>3*b.norma || b.norma>3*a.norma)return -1;
  let s=0;
  for(let i=0;i<25;i++)s+=a.jas[i]*b.jas[i];
  return (s-25*a.prumer*b.prumer)*a.norma*b.norma-.00125*odstin;
}

function smer(a,b,p){
  const da=delka(a,p),db=delka(b,p);
  if(Math.min(da,db)<2.5 || Math.max(da,db)>65)return;
  const ax=(p.x-a.x)/da,az=(p.z-a.z)/da,bx=(p.x-b.x)/db,bz=(p.z-b.z)/db;
  const sinus=Math.abs(ax*bz-az*bx);
  if(sinus<.16 || ax*bx+az*bz<.48 || Math.min(da,db)<.46*Math.max(da,db))return;
  // Normála půlí úhel mezi pohledy, dokud není známá konkrétní zeď.
  const x=-az-bz,z=ax+bx,l=Math.hypot(x,z);
  const k=omez(Math.max(a.mer*da,b.mer*db)*1.32,.04,.48);
  return {x:x*k/l,z:z*k/l,k,da,db,sinus};
}

// Rovnoměrné vzorkování v převrácené vzdálenosti udržuje podobné
// rozestupy kandidátů v druhém obraze u blízkých i vzdálených bodů.
function prohledej(r,d,t,m,b,vzorek,skore,n,rozsah){
  const krok=rozsah/n;
  let nej=-1,idx=0;
  for(let i=0;i<=2*n;i++){
    const p=bod(r,d/(1+(i-n)*krok));
    const s=vzorkuj(b,p,t,vzorek)?shoda(m,vzorek):-1;
    skore[i]=s;
    if(s>nej){nej=s;idx=i}
  }
  if(nej<.72 || idx===0 || idx===2*n)return;
  // Stejná textura na několika různých hloubkách je dvojznačná.
  let druhy=-1;
  for(let i=0;i<=2*n;i++)if(Math.abs(idx-i)>2)druhy=Math.max(druhy,skore[i]);
  if(nej-druhy<.042)return;
  const l=skore[idx-1],q=skore[idx+1],den=2*(2*nej-l-q);
  const delta=l>0 && q>0 && den>.001?(q-l)/den:0;
  const p=bod(r,d/(1+(idx+delta-n)*krok));
  if(!vzorkuj(b,p,t,vzorek))return;
  const s=shoda(m,vzorek);
  if(s<.75 || s-druhy<.05)return;
  return {p,s,odstup:s-druhy};
}

function hloubka(a,b,r,d,ostatni,zem,buf,podrobne,siroce){
  const t=smer(a,b,bod(r,d));
  if(!t)return;
  const {A,B,C,skore}=buf;
  if(!vzorkuj(a,bod(r,d),t,A))return;
  const rozsah=siroce?.68:.23;
  const n=omez(Math.ceil(rozsah*d*t.sinus/(t.db*b.mer)),7,siroce?34:podrobne?20:13);
  const u=prohledej(r,d,t,A,b,B,skore,n,rozsah);
  if(!u)return;
  const {p,s,odstup}=u;
  const h=p.y-zem(p.x,p.z);
  if(!(h>.24 && h<56))return;
  const q=doKamery(b,p.x,p.y-b.y,p.z),detail=smer(a,b,p);
  if(!q || !detail)return;
  if(siroce){
    const u=doKamery(a,p.x,p.y-a.y,p.z);
    if(!u || opakujeSe(a,u) || opakujeSe(b,q))return;
  }
  // Zpětný směr začíná nezávislou řadou hloubek. Pokud by jiný bod
  // v prvním snímku vysvětlil měření lépe, dvojici nepoužijeme.
  const rb=paprsek(b,q.u,q.v,b.teren);
  const zpet=prohledej(rb,q.d,t,B,a,C,skore,9,omez(a.mer*8/detail.sinus,.055,.29));
  if(!zpet)return;
  const chyba=vzdal(zpet.p,p);
  if(chyba>Math.min(.66,.09+detail.da*.026))return;
  const odchylka=chyba*detail.sinus/(detail.da*a.mer);
  if(odchylka>1.3)return;
  const zdroje=[a.id,b.id],dalsi=[];
  let zelen=+A.zelen + +B.zelen;
  // Každé další potvrzení vyžaduje souhlas na téže 3D souřadnici.
  // Neměníme hloubku podle dalších kamer, ty jsou nezávislou kontrolou.
  for(const k of ostatni){
    if(k===a || k===b || delka(a,k)<2.8 || delka(b,k)<2.8 || dalsi.some(m=>delka(k,m)<2.8))continue;
    if(!vzorkuj(k,p,t,C))continue;
    const c=shoda(A,C),e=shoda(B,C);
    if(Math.min(c,e)<.65 || (c+e)*.5<.76)continue;
    zdroje.push(k.id);
    dalsi.push(k);
    if(C.zelen)zelen++;
    if(zdroje.length===6)break;
  }
  if(zdroje.length<3 && (siroce || s<.885 || odstup<.106 || odchylka>.82))return;
  if(siroce && (s<.84 || odstup<.1))return;
  const jistota=zdroje.length<3?.46:omez(.57+(s-.8)*.89+.06*(zdroje.length-3)-odchylka*.04,.49,.87);
  return {x:p.x,y:h,z:p.z,chyba,odchylka,jistota,husty:true,zelen:zelen*2>zdroje.length,
    zdroje:zdroje.sort()};
}

function opakujeSe(k,p){
  const i=Math.floor(p.u*k.sirka),j=Math.floor(p.v*k.vyska);
  if(i<7 || i>=k.sirka-7 || j<7 || j>=k.vyska-7)return true;
  return opakovany(k.detail.subarray(1),j*k.sirka+i,k.sirka,4);
}

function kamera(k,zem){
  const hd=k.hd,teren=zem(k.x,k.z),pano=k.zaber>6;
  const spravne=hd && hd.sirka>=k.sirka && hd.vyska>=k.vyska && hd.pixely?.length===4*hd.sirka*hd.vyska;
  const w=spravne?hd.sirka:k.sirka,h=spravne?hd.vyska:k.vyska;
  const mer=(pano?2*Math.PI:2*Math.tan(k.zaber/2))/Math.sqrt(k.sirka*w);
  return {...k,y:teren+(k.oko??(pano?2.25:1.65)),id:k.udaje.id,pano,mer,teren,
    w,h,pixely:spravne?hd.pixely:k.detail};
}

// Rozpočet určuje počet zkoušek, nikdy čas procesoru. Na pomalém
// telefonu mají stejné snímky vést ke stejnému výsledku jako na stolním PC.
export function hustsi(stopy,volba,zem,podrobne,rohy){
  const kamery=new Map();
  function ziskej(k){
    if(!kamery.has(k))kamery.set(k,kamera(k,zem));
    return kamery.get(k);
  }
  for(const {a,b} of volba){ziskej(a);ziskej(b)}
  const vse=[...kamery.values()];
  const buf={A:vyrez(),B:vyrez(),C:vyrez(),skore:new Float64Array(69)};
  const vysledek=new Map(),obsazeno=new Set(stopy.map(t=>klic(t.detail)));
  const samostatne=new Set(),statistika={pokusu:0,body:0,potvrzene:0,bezRohu:0};
  const maxBodu=podrobne?3500:640;
  function pridej(a,b,r,d,siroce){
    statistika.pokusu++;
    const p=hloubka(a,b,r,d,vse,zem,buf,podrobne,siroce);
    if(!p)return;
    const i=klic(p);
    if(obsazeno.has(i) || (vysledek.get(i)?.jistota??0)>=p.jistota)return;
    if(siroce)samostatne.add(p);
    vysledek.set(i,p);
  }
  // Rozšiřujeme různé stopy postupně po prstencích okolo zaměřeného
  // rohu. Žádná souřadnice se nedoplní jen interpolací sousedů.
  const seznam=[...stopy].sort((a,b)=>b.detail.jistota-a.detail.jistota);
  const limit=podrobne?12000:2600;
  for(let okruh=1;okruh<=(podrobne?4:3) && statistika.pokusu<limit;okruh++){
    for(const {bod:p,poz} of seznam){
      if(statistika.pokusu>=limit || vysledek.size>=maxBodu*1.6)break;
      const a=ziskej(poz[0][0]),b=ziskej(poz[1][0]),d=delka(a,p);
      const q=doKamery(a,p.x,p.y-a.y,p.z);
      if(!q)continue;
      const krok=omez(a.mer*d*(podrobne?3:4),.37,1.14);
      for(let j=-okruh;j<=okruh;j++)for(let i=-okruh;i<=okruh;i++){
        if(Math.max(Math.abs(j),Math.abs(i))!==okruh)continue;
        const u=q.u+i*krok/d/(a.pano?2*Math.PI:2*Math.tan(a.zaber/2));
        const v=q.v-j*krok/d/(a.pano?Math.PI:2*a.pomer*Math.tan(a.zaber/2));
        if(v<.07 || v>.91 || !a.pano && (u<.02 || u>.98))continue;
        const r=paprsek(a,u,v,a.teren);
        // První interval míří na svislou rovinu procházející rohem.
        const hl=(r.dx*(p.x-a.x)+r.dz*(p.z-a.z))/d;
        if(hl>.86)pridej(a,b,r,d/hl,false);
      }
    }
  }
  // Vyhledáme i povrchy, kde nelze rozlišit jednotlivé spolehlivé rohy.
  // Širší interval hloubek musí potvrdit třetí pohled a zpětná shoda.
  if(vse.length>=3 && vysledek.size<maxBodu){
    for(const par of volba.slice(0,podrobne?34:10)){
      const a=ziskej(par.a),b=ziskej(par.b),n=podrobne?24:15;
      const d=omez(delka(a,b)*1.4,10,19);
      // Okraje korun a nepravidelně členěné zdi často leží mezi
      // řádky mřížky. Zkusíme i tyto směry bez výchozí hloubky.
      const body=rohy.get(par.a);
      const pocet=podrobne?115:43;
      let bezne=0,zelene=0;
      for(const {u,v,zelen} of body){
        if(zelen ? ++zelene>pocet*.5 : ++bezne>pocet)continue;
        pridej(a,b,paprsek(a,u,v,a.teren),d,true);
      }
      for(let i=0;i<n;i++)for(let j=0;j<7;j++){
        const u=(i+.5)/n,v=a.pano?.25+j*.048:.11+j*.074;
        pridej(a,b,paprsek(a,u,v,a.teren),d,true);
      }
    }
  }
  const body=[...vysledek.values()].sort((a,b)=>b.jistota-a.jistota).slice(0,maxBodu);
  statistika.body=body.length;
  statistika.potvrzene=body.filter(p=>p.zdroje.length>=3).length;
  statistika.bezRohu=body.filter(p=>samostatne.has(p)).length;
  return {body,statistika};
}
