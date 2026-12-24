// Počítá se výhradně v místních metrech výřezu. Polohu kmene a výšku
// lze změřit jen při vhodném úhlu obou pozorování. Souhlas fotografie
// s rastrem výšek je odhad a pozná se i po předání výsledku do hry.
import { meze, vBudove, uvnitr, povrch, omez } from './prostor.js?v=c975edf9';
import { HRISTE } from './puda.js?v=c975edf9';
import { pohledNaListi } from './foto-listi.js?v=c975edf9';
import { patroKorun, podrost, pruhled, zpresniKoruny } from './foto-objem.js?v=c975edf9';

const ctverec=(x,z)=>Math.round(x/2)*65536+Math.round(z/2);
const zaokr=x=>Math.round(x*100)/100;
const med=a=>{a.sort((x,y)=>x-y);return (a[a.length>>1]+a[(a.length-1)>>1])/2;};
const odstup=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const sin=(a,b)=>Math.abs(a.dx*b.dz-a.dz*b.dx);
const azimut=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);

function okoli(data,kamery,teren) {
  // Index jen v okolí fotografií. Pro okamžik fotografie používáme
  // surové půdorysy, po modelaci se ještě zopakuje kontrola terénu.
  const bunky=new Map(),blok=(i,j)=>i*65536+j;
  const okolni=({x0,z0,x1,z1})=>kamery.some(k=>k.x>x0-58 && k.x<x1+58 && k.z>z0-58 && k.z<z1+58);
  function zapis(b) {
    for(let i=Math.floor(b.x0/16);i<=Math.floor(b.x1/16);i++)
      for(let j=Math.floor(b.z0/16);j<=Math.floor(b.z1/16);j++){
        const id=blok(i,j);
        if(!bunky.has(id))bunky.set(id,[]);
        bunky.get(id).push(b);
      }
  }
  for(const b of data.buildings||[]) {
    const m=meze(b.p);
    if(!okolni(m) || b.spodek>3)continue;
    const h=teren((m.x0+m.x1)*.5,(m.z0+m.z1)*.5);
    zapis({...m,b,y:h+(b.h||b.levels*3.1||8)});
  }
  for(const t of data.roads||[]) {
    if(t.tunel)continue;
    const r=(t.w||2)/2+.44;
    for(let i=1;i<t.p.length;i++){
      const [x,z]=t.p[i-1],[u,v]=t.p[i],dx=u-x,dz=v-z;
      const m={x0:Math.min(x,u)-r,x1:Math.max(x,u)+r,z0:Math.min(z,v)-r,z1:Math.max(z,v)+r};
      if(okolni(m))zapis({...m,x,z,dx,dz,l:dx*dx+dz*dz||1,r2:r*r});
    }
  }
  function zasah(x,z,jenDomy) {
    const b=bunky.get(blok(Math.floor(x/16),Math.floor(z/16)));
    if(!b)return;
    for(const a of b){
      if(x<a.x0 || x>a.x1 || z<a.z0 || z>a.z1)continue;
      if(a.b) {
        if(vBudove(a.b,x,z))return a;
      }else if(!jenDomy){
        const f=omez(((x-a.x)*a.dx+(z-a.z)*a.dz)/a.l,0,1);
        if((x-a.x-a.dx*f)**2+(z-a.z-a.dz*f)**2<a.r2)return a;
      }
    }
  }
  // Hloubka první překážky v každém sloupci. Také prudký terén
  // může zakrýt nízký živý plot za ním.
  function prekazky(m){
    const osy=[];
    for(let x=0;x<m.w;x++){
      const a=m.k.smer+m.azimut(x+.5),dx=Math.sin(a),dz=-Math.cos(a);
      let sklon=-Infinity;
      const vrchy=[];
      for(let d=1.5;d<=54;d+=1.35) {
        const u=m.k.x+dx*d,v=m.k.z+dz*d;
        const s=((zasah(u,v,true)?.y??teren(u,v))-m.y-.12)/d;
        if(s>sklon){vrchy.push(d,s);sklon=s;}
      }
      osy.push(vrchy);
    }
    m.zakryva=(p,y)=>{
      const r=osy[Math.floor(p.u)]||[];
      for(let i=0;i<r.length && r[i]+.67<p.d;i+=2)if(r[i+1]*p.d>y-m.y)return true;
      return false;
    };
  }
  return {zasah,prekazky};
}

// Krajní paprsky ke koruně jsou tečny. Při blízkém pohledu na vysoký
// strom proto nelze horní hranu promítnout přímo do roviny kmene.
function rozmery(m,p,a,h) {
  const pata=p.vyska(a.kon-.35),vrch=p.vyska(a.zac+.35);
  if(!Number.isFinite(pata+vrch) || vrch<h+2.25 || pata>h+17)return;
  const dolni=Math.atan2(pata-m.y,p.d),horni=Math.atan2(vrch-m.y,p.d);
  const u=(dolni+horni)*.5,stred=m.y-h+p.d*Math.tan(u);
  const r=p.d*Math.sin((horni-dolni)*.5)/Math.cos(u);
  return {v:stred+r,od:Math.max(.4,stred-r),vyskaStredu:stred};
}

function pary(pohledy,teren,vloz) {
  for(let i=0;i<pohledy.length;i++)for(let j=0;j<i;j++){
    const a=pohledy[i],b=pohledy[j],dx=b.k.x-a.k.x,dz=b.k.z-a.k.z;
    if(Math.hypot(dx,dz)<3 || Math.hypot(dx,dz)>86)continue;
    for(const l of a.smery)for(const r of b.smery) {
      const det=l.dx*r.dz-l.dz*r.dx;
      if(Math.abs(det)<.24)continue;
      const m=(dx*r.dz-dz*r.dx)/det,n=(dx*l.dz-dz*l.dx)/det;
      if(Math.min(m,n)<2.6 || Math.max(m,n)>42)continue;
      const x=a.k.x+m*l.dx,z=a.k.z+m*l.dz;
      const h=teren(x,z);
      if(h<=.2)continue;
      const u=a.paprsek(x,z),v=b.paprsek(x,z);
      if(!u || !v)continue;
      const s=rozmery(a,u,l,h),t=rozmery(b,v,r,h);
      if(!s||!t)continue;
      const vyska=(s.v+t.v)*.5,chyba=Math.abs(s.v-t.v);
      if(vyska<2.8 || vyska>33 || chyba>Math.min(4.5,1.05+vyska*.23))continue;
      const p=m*Math.sin(.5*l.sirka),q=n*Math.sin(.5*r.sirka);
      const siri=!l.chybi && !r.chybi && Math.min(p,q)>=.67 && Math.max(p,q)<=8 &&
        Math.abs(p-q)<.74+.28*Math.min(p,q);
      if(!siri && Math.min(l.sila,r.sila)<9)continue;
      if(a.zakryva(u,h+s.vyskaStredu)||b.zakryva(v,h+t.vyskaStredu))continue;
      const polomer=siri?(p+q)*.5:omez(vyska*.29,.78,5);
      const spolehlivost=.25+.24*Math.abs(det)+.13*Math.min(a.jistota,b.jistota)+.13*Number(siri)+
        .13*Number(l.sila>9&&r.sila>9)-.26*chyba/vyska;
      vloz({x,z,vyska,polomer,od:(s.od+t.od)*.5,jistota:spolehlivost,
        par:[a.id,b.id],okraje:siri,odchylka:chyba,suche:l.suche||r.suche});
    }
  }
}

function nejblizsi(m,p,pole) {
  const i=Math.floor(p.u);
  return pole[i] || pole[m.pano?(i+1)%m.w:i+1] || pole[m.pano?(i+m.w-1)%m.w:i-1];
}

function vyhodnot(m,p,h) {
  const a=nejblizsi(m,p,m.koruny),c=nejblizsi(m,p,m.krovi);
  let koruna,ker,volno=false;
  if(a){
    const q=rozmery(m,p,a,h);
    if(q && q.v>2.65 && q.v<41 && !m.zakryva(p,h+q.vyskaStredu)){
      const zelen=m.plocha(p.u-1.6,a.zac,p.u+1.6,a.kon);
      if(zelen>.22 || a.suche)koruna={...q,zelen,suche:zelen<.22,oriznuta:a.zac<6};
    }
  }
  if(c && p.d<23 && !m.zakryva(p,h+.8)){
    const vrch=p.vyska(c.zac+.38)-h,dole=p.vyska(c.kon-.38)-h;
    if(vrch>=.62 && vrch<3.25 && dole>-.92 && dole<.67 && vrch-dole>.62 &&
       m.plocha(p.u-1,c.zac,p.u+1,c.kon)>.52 &&
       m.plocha(p.u-1,c.kon+1,p.u+1,c.kon+4)<.31)ker={v:vrch,dole};
  }
  if(!koruna && !ker && p.d<29 && m.jistota>.43 && !m.zakryva(p,h+1.45)) {
    const vrch=p.radek(h+8.8),dole=p.radek(h+.8);
    const r=omez(m.w*(m.pano?1/(2*Math.PI):.5/Math.tan(m.k.zaber/2))*1.45/p.d,2,16);
    if((m.pano||p.u>=r&&p.u+r<m.w) && vrch>=1 && dole<m.h*.84 && dole-vrch>8){
      const l=p.u-r,b=p.u+r;
      volno=m.platne(l,vrch,b,dole)>.95 && m.nebe(l,vrch,b,dole)>19 &&
        m.plocha(l,vrch,b,dole)<.016 && m.prouti(l,vrch,b,dole)<.023 && m.vx(l,vrch,b,dole)<.045;
    }
  }
  return {koruna,ker,volno,m,p};
}

function nejSirsi(v) {
  let nej=0;
  for(let i=0;i<v.length;i++)for(let j=0;j<i;j++) {
    if(odstup(v[i].m.k,v[j].m.k)<3)continue;
    nej=Math.max(nej,sin(v[i].p,v[j].p));
  }
  return nej;
}

// Vracíme zpět do snímků i šířku a výšku navržené koruny, aby se
// v průsečíku úzkých větví dvou různých stromů neobjevil třetí strom.
function vypln({m,p},h,vyska,od,polomer) {
  const y=p.radek(h+(vyska+od)*.5);
  const ry=(p.radek(h+od)-p.radek(h+vyska))*.32;
  const rx=omez(m.w*(m.pano?1/(2*Math.PI):.5/Math.tan(m.k.zaber/2))*.61*polomer/p.d,1.3,18);
  if(y<3 || y>m.h-3 || m.zakryva(p,h+.5*(vyska+od)))return;
  const a=p.u-rx,b=y-ry,c=p.u+rx,d=y+ry;
  const list=m.plocha(a,b,c,d),vetve=m.prouti(a,b,c,d);
  const silny=list>.4 && m.zel(a,b,c,d)>31 || vetve>.27 && m.nebe(a,b,c,d)>18;
  return {podil:list+vetve,silny};
}

// Za listím musí skutečně prosvítat obloha a ve stejném výřezu musejí
// být vidět větve. Samotná chybějící zelená při západu světla nestačí.
function zmerPrusvit(b,vzorky,h,sirka,pas) {
  if(!(Math.abs(sirka)>27) || ['tropy','sucho','savana'].includes(pas))return;
  const obdobi={jaro:[],podzim:[]};
  for(const q of vzorky){
    const {p,m}=q,mesic=m.k.mesic;
    if(!Number.isInteger(mesic)||mesic<1||mesic>12||!b.zdroje.includes(m.id))continue;
    const o=Math.floor((mesic+(sirka<0?6:0))%12/3);
    if(o!==1 && o!==3)continue;
    const y=p.radek(h+b.vyska*.61+b.od*.39),v=(p.radek(h+b.od)-p.radek(h+b.vyska))*.32;
    const r=omez(m.w*(m.pano?1/(2*Math.PI):.5/Math.tan(m.k.zaber/2))*.67*b.polomer/p.d,1.5,19);
    if(y+v>m.h*.54 || y-v<2 || v<1.6 || m.zakryva(p,h+.52*b.vyska+.48*b.od))continue;
    const a=p.u-r,c=p.u+r;
    const nebe=m.nebe(a,y-v,c,y+v)*.01,list=m.plocha(a,y-v,c,y+v),vetricky=m.prouti(a,y-v,c,y+v);
    if(nebe<.085 || vetricky<.10 || list>.53)continue;
    const podil=omez(.38+nebe*.84+vetricky*.56-list*.79,0,1);
    obdobi[o===1?'jaro':'podzim'].push({...q,podil});
  }
  for(const [k,v] of Object.entries(obdobi)){
    if(nejSirsi(v)<.17)continue;
    const u=med(v.map(q=>q.podil));
    if(u<.36)continue;
    (b.prusvit??={})[k]={podil:zaokr(u),zdroje:v.map(q=>q.m.id)};
  }
}

function strom(b,vzorky,chm,h) {
  const kladne=vzorky.filter(s=>s.koruna);
  if(!kladne.length)return;
  const ne=vzorky.filter(s=>s.volno);
  const podklad=chm>=3;
  const cil=b.vyska || chm;
  if(!(cil>=2.8 && cil<=37))return;
  const ano=kladne.filter(({koruna:k})=>k.oriznuta ? k.v<cil*1.35 :
    Math.abs(k.v-cil)<(b.par?1.15+.23*cil:1.75+.42*cil));
  const zFoto=ano.filter(v=>!v.koruna.suche);
  const spolecne=b.par?.every(id=>ano.some(v=>v.m.id===id));
  const uhel=nejSirsi(ano);
  if(!ano.length || ne.length>=2 && ne.length>=ano.length || uhel<.19) return;
  if(!podklad && (zFoto.length<2 || !b.body && (!spolecne || !b.okraje)))return;
  if(!spolecne && !b.body && (zFoto.length<2 || ano.length<3 || !podklad || chm<4))return;
  if(!zFoto.length && (!podklad || !spolecne || ano.length<3))return;
  if(b.par && podklad && (cil>chm*1.85+1 || cil<chm*.4))return;
  const vysky=ano.filter(a=>!a.koruna.oriznuta).map(a=>a.koruna.v);
  const v=med(vysky.length?vysky:[cil]);
  const od=med(ano.map(s=>s.koruna.od));
  const presnost=med(ano.map(s=>s.m.jistota));
  const jistota=omez((b.jistota||.29)+.046*Math.min(4,ano.length)+.094*Number(podklad)+
    .05*uhel-.1*ne.length-.13*Number(!zFoto.length),.1,.61+.35*presnost);
  const mereno=!!spolecne && uhel>=.29 && b.odchylka<=.18*cil+.35 && !ne.length &&
    (!podklad || cil>=chm*.66 && cil<1.53*chm+1) &&
    jistota>=.64 && vysky.length>=2 && (podklad || zFoto.length>=3 || b.odchylka<.65) &&
    (zFoto.length>=2 || b.okraje && ano.length>=3);
  if(!mereno && !podklad && !b.body && !(zFoto.length>=3 && spolecne))return;
  const vyska=mereno?.58*cil+.42*v:podklad?.80*chm+.20*v:v;
  const polomer=omez(b.polomer??(.32*vyska),Math.max(.78,(mereno?.18:.26)*vyska),Math.min(7.7,.58*vyska));
  // Šikmý záběr může podhodnotit dolní okraj částečně zakryté koruny.
  // Omezíme zploštění i u širokých korun, jejichž pata mizí za zdí.
  const spodek=omez(od,.12*vyska,Math.min(.66*vyska,vyska-1.10*polomer));
  const dukazy=[];
  let proti=0,silne=0;
  for(const q of vzorky){
    const obrys=vypln(q,h,vyska,spodek,polomer);
    if(!obrys)continue;
    if(obrys.podil>.24 && ano.includes(q)){
      dukazy.push(q);
      if(obrys.silny)silne++;
    }else if(obrys.podil<.045 && q.m.jistota>.35)proti++;
  }
  // Bez dalšího výškového podkladu nestačí drobné tmavé obrysy. Alespoň
  // dvakrát musí být zřetelně vidět listí nebo větve na pozadí oblohy.
  if(!podklad && !b.body && silne<2)return;
  // Blízká čistá obloha v několika jiných záběrech může vyvrátit
  // průsečík dvou vzdálených siluet i bez průhledu až k zemi.
  if(proti>=2 && proti>=dukazy.length)return;
  if(nejSirsi(dukazy)<.19 || mereno && !b.par.every(id=>dukazy.some(q=>q.m.id===id)))return;
  if(!mereno && !b.body && !spolecne && dukazy.length<3)return;
  const zdroje=Array.from(new Set([...dukazy.map(v=>v.m.id),...(b.body?.zdroje||[])]));
  const vysledek={x:b.x,z:b.z,druh:'strom',vyska,polomer,od:spodek,jistota:jistota-.035*proti,
    mereno,zdroje,chm:podklad,body:!!b.body};
  if(mereno){
    vysledek.rozdilVysek=zaokr(b.odchylka);
    vysledek.merenaSirka=b.okraje && polomer===b.polomer;
  }
  return vysledek;
}

function ker(b,vzorky,nizka,kod) {
  const ano=vzorky.filter(s=>s.ker), uhel=nejSirsi(ano);
  if(uhel<.19 || vzorky.filter(s=>s.volno).length>=ano.length)return;
  const vyska=med(ano.map(s=>s.ker.v)),z=ano.filter(s=>Math.abs(s.ker.v-vyska)<.25+vyska*.19);
  const chyba=z.length?med(z.map(q=>Math.abs(q.ker.dole))):1;
  if(z.length<2 || chyba>.56 || nejSirsi(z)<.18)return;
  const chm=nizka>=1&&nizka<4;
  if(!chm && (vyska<.81 || z.length<3 || chyba>.4 || [10,40,41].includes(kod)))return;
  if(!chm && z.length===3 && med(z.map(q=>q.m.jistota))<.8)return;
  const jistota=omez(.21+.08*Math.min(4,z.length)+.19*Number(chm)+.19*uhel+.1*(1-chyba),.12,.91);
  return {x:b.x,z:b.z,druh:'ker',vyska,polomer:omez(.57*vyska,.47,1.4),od:0,jistota,
    mereno:false,zdroje:z.map(q=>q.m.id),chm};
}

// Přednost mají doložené vrcholy. U keřů na stejné linii vyžadujeme
// souvislý pás podobně vysokých vzorků, každý alespoň ve dvou pohledech.
function spojKere(kere) {
  const hotovo=new Set(),vysledek=[];
  for(const k of kere){
    if(hotovo.has(k))continue;
    const blizke=kere.filter(a=>!hotovo.has(a) && odstup(k,a)<8.6 && Math.abs(k.vyska-a.vyska)<.42);
    let rada=[],uhel;
    for(const q of blizke){
      if(odstup(k,q)<2)continue;
      const u=azimut(k,q),dx=Math.sin(u),dz=Math.cos(u);
      const body=blizke.filter(a=>Math.abs((a.x-k.x)*dz-(a.z-k.z)*dx)<.65)
        .sort((a,b)=>(a.x-b.x)*dx+(a.z-b.z)*dz);
      let skupina=[];
      for(const a of body){
        if(skupina.length && odstup(a,skupina.at(-1))>2.43)skupina=[];
        skupina.push(a);
        if(skupina.length>rada.length && skupina.includes(k)){rada=skupina.slice();uhel=u;}
      }
    }
    if(rada.length<3 || odstup(rada[0],rada.at(-1))<3.6){
      vysledek.push(k);hotovo.add(k);continue;
    }
    const a=rada[0],b=rada.at(-1);
    const zdroje=Array.from(new Set(rada.flatMap(q=>q.zdroje)));
    vysledek.push({...k,x:(a.x+b.x)*.5,z:(a.z+b.z)*.5,druh:'plot',delka:odstup(a,b)+1.2,uhel,
      vyska:med(rada.map(q=>q.vyska)),zdroje,polomer:.58});
    for(const q of rada)hotovo.add(q);
  }
  return vysledek;
}

export function souhrnPorostu(info,objekty){
  info.objekty=objekty;
  info.stromy=objekty.filter(b=>b.druh==='strom').length;
  info.kere=objekty.filter(b=>b.druh==='ker').length;
  info.ploty=objekty.filter(b=>b.druh==='plot').length;
  info.merene=objekty.filter(b=>b.mereno).length;
  info.odhady=objekty.length-info.merene;
  const prostor=objekty.filter(b=>b.koruna3d);
  info.prostorove=prostor.length;
  info.kmeny=prostor.filter(b=>b.koruna3d.kmen).length;
  info.zpresnene=prostor.filter(b=>b.koruna3d.po>b.koruna3d.pred).length;
  info.podrost=objekty.filter(b=>b.podrost).length;
  for(const k of ['jaro','podzim']){
    const dukazy=objekty.filter(b=>b.prusvit?.[k]?.podil>0 && b.prusvit[k].podil<=1);
    info[k]=dukazy.length>=2?zaokr(med(dukazy.map(b=>b.prusvit[k].podil))):0;
  }
}

export function fotovegetace(data,fotky,profil) {
  if(data)delete data.fotoPorost;
  if(profil?.snimky)delete profil.snimky.fotovegetace;
  if(!profil || !data?.heights?.length || !data.size || !data.step || !fotky?.length ||
      profil?.pas==='led' || profil?.pas==='tundra')return;
  const teren=povrch(data),kamery=[],ids=new Set();
  const limit=data.podrobneFoto===true?24:10;
  const poradiKamer=(a,b)=>String(a?.udaje?.id).localeCompare(String(b?.udaje?.id),'en');
  for(const k of [...fotky].sort(poradiKamer)) if(k?.udaje?.id && !ids.has(k.udaje.id)){
    ids.add(k.udaje.id);kamery.push(k);
    if(kamery.length===limit)break;
  }
  if(kamery.length<2)return;
  const oblast=okoli(data,kamery,teren);
  const pohledy=kamery.filter(k=>!oblast.zasah(k.x,k.z,true)).map(k=>pohledNaListi(k,teren))
    .filter(Boolean);
  if(pohledy.length<2)return;
  for(const m of pohledy)oblast.prekazky(m);
  const kandidati=new Map(),volno=new Map(),zasahy=new Map();
  function pridej(b){
    const i=ctverec(b.x,b.z),a=kandidati.get(i);
    if(!a || (b.jistota||0)>(a.jistota||0))kandidati.set(i,b);
  }
  for(const {k} of pohledy){
    for(let x=2*Math.round(k.x/2)-36;x<=k.x+36;x+=2)for(let z=2*Math.round(k.z/2)-36;z<=k.z+36;z+=2) {
      if((x-k.x)**2+(z-k.z)**2<=36**2)pridej({x,z});
    }
  }
  pary(pohledy,teren,pridej);
  const nizkeBody=new Map();
  for(const p of data.fotobody||[]) {
    if(!p.zelen || !(p.y>.68 && p.y<32) || !(p.jistota>.34) || !(p.chyba<1.6) ||
       !(p.zdroje?.length>=2) || !p.zdroje.every(id=>ids.has(id)))continue;
    const k=ctverec(p.x,p.z);
    if(p.y<=3){
      if(p.chyba<.4 && p.jistota>.46 && (nizkeBody.get(k)?.jistota??0)<p.jistota)nizkeBody.set(k,p);
      continue;
    }
    const v=zasahy.get(k);
    if(!v || p.y>v.y)zasahy.set(k,p);
  }
  for(const p of zasahy.values())pridej({x:p.x,z:p.z,vyska:p.y*1.2,jistota:.4*p.jistota+.24,body:p});
  const stromy=[],kere=[];
  const poradi=(a,b)=>b.jistota-a.jistota||a.x-b.x||a.z-b.z;
  function stanoviste(x,z) {
    const h=teren(x,z);
    if(h<.24 || h+data.waterLevel>profil.hranice || oblast.zasah(x,z) ||
       data.spawn && Math.hypot(x-data.spawn[0],z-data.spawn[1])<2.45 ||
       data.bezStromu?.some(p=>uvnitr(p,x,z)))return;
    const index=(data.size**2-1)/2+Math.round(x/data.step)+data.size*Math.round(z/data.step);
    if([70,80,81,82,83].includes(data.cover?.[index]) || data.uziti?.[index]===HRISTE)return;
    return {h,index};
  }
  for(const [k,b] of kandidati) {
    const {x,z}=b,misto=stanoviste(x,z);
    if(!misto)continue;
    const {h,index}=misto;
    const chm=data.koruna?.(x,z);
    const vzorky=[];
    for(const m of pohledy){
      const p=m.paprsek(x,z);
      if(p && p.d<43)vzorky.push(vyhodnot(m,p,h));
    }
    if(vzorky.length<2)continue;
    const ano=strom(b,vzorky,chm,h) || patroKorun(data,b,vzorky,h,chm);
    // Při shodě nezávisle spárovaného detailu s korunou nepřidáváme
    // druhý kmen u stejného stromu. Uchováme obě sady pozorování.
    const bod=zasahy.get(k);
    if(ano && !ano.body && bod && bod.y>ano.od && bod.y<ano.vyska && odstup(ano,bod)<ano.polomer){
      ano.body=true;
      ano.zdroje=[...new Set([...ano.zdroje,...bod.zdroje])];
      ano.jistota=Math.min(.96,ano.jistota+.07*bod.jistota);
    }
    if(ano){
      zmerPrusvit(ano,vzorky,h,data.origin?.[1],profil.pas);
      stromy.push(ano);
    }
    const spodni=data.nizkaKoruna?.(x,z);
    const nizke=ker(b,vzorky,spodni,data.cover?.[index]) || podrost(data,b,vzorky,h,spodni,nizkeBody.get(k));
    if(nizke)kere.push(nizke);
    if(ano||nizke)continue;
    const ne=vzorky.filter(q=>q.volno);
    if(ne.length>=(chm>=3?3:2) && nejSirsi(ne)>.28 && !vzorky.some(q=>q.ker || q.koruna && !q.koruna.suche)){
      volno.set(k,ne.map(q=>q.m.id));
    }else if(vzorky.length>=3){
      const mezi=pruhled(vzorky,h,chm);
      if(mezi)volno.set(k,mezi);
    }
  }
  const objekty=[];
  for(const a of stromy.sort((a,b)=>Number(b.mereno)-Number(a.mereno)||poradi(a,b))) {
    if(objekty.length>=110)break;
    if(!a.mereno && !a.body && a.jistota<.54)continue;
    if(objekty.some(b=>odstup(a,b)<Math.max(a.mereno?3.2:4.9,(a.polomer+b.polomer)*(a.mereno?.78:1.04))))continue;
    objekty.push(a);
  }
  const rada=spojKere(kere.sort(poradi).slice(0,164));
  rada.sort((a,b)=>(b.delka||0)-(a.delka||0)||poradi(a,b));
  for(const a of rada){
    if(objekty.length>=165)break;
    if(objekty.some(b=>{
      if(!b.delka)return odstup(a,b)<(b.druh==='strom'?1.25:1.6);
      const dx=Math.sin(b.uhel),dz=Math.cos(b.uhel);
      const s=omez((a.x-b.x)*dx+(a.z-b.z)*dz,-b.delka*.5,b.delka*.5);
      return Math.hypot(a.x-b.x-s*dx,a.z-b.z-s*dz)<2.32;
    }))continue;
    objekty.push(a);
  }
  if(!objekty.length && !volno.size)return;
  zpresniKoruny(data,objekty,pohledy,teren,stanoviste);
  for(const b of objekty){
    for(const k of ['x','z','vyska','od','polomer','delka','uhel','jistota'])if(b[k]!=null)b[k]=zaokr(b[k]);
    const v=b.vyska-b.od;
    b.objem=zaokr(b.delka?b.delka*2*b.polomer*v:Math.PI*2/3*b.polomer**2*v);
    if(b.koruna3d)b.koruna3d.objem=zaokr(b.objem*b.koruna3d.vypln);
    volno.delete(ctverec(b.x,b.z));
  }
  const sn=profil.snimky??={};
  const info={pohledy:pohledy.length,volno:volno.size};
  souhrnPorostu(info,objekty);
  sn.fotovegetace=info;
  data.fotoPorost={objekty,volno};
  const pouzite=new Set(objekty.flatMap(b=>b.zdroje));
  for(const zdroje of volno.values())for(const id of zdroje)pouzite.add(id);
  const prameny=new Map((sn.prameny||[]).map(u=>[u.id,u]));
  for(const {id,k} of pohledy)if(pouzite.has(id) && !prameny.has(id))prameny.set(id,k.udaje);
  sn.prameny=Array.from(prameny.values());
  return info;
}
