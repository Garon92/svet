import { omez, uvnitr } from './prostor.js?v=0e2abc97';
import { plocha } from './zastavba.js?v=0e2abc97';

const bunka=(x,z)=>Math.floor(x/8)*65536+Math.floor(z/8);
const vzd=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const klic=(x,z)=>Math.round(x/1.6)*65536+Math.round(z/1.6);
function hranaDlazdice([a,b],[x,z],box){
  if(!box) return false;
  return Math.abs(a-x)<.02 && (Math.abs(a-box[0])<.02 || Math.abs(a-box[2])<.02) ||
    Math.abs(b-z)<.02 && (Math.abs(b-box[1])<.02 || Math.abs(b-box[3])<.02);
}

export function rozmisteniPlotu(data,domy,{teren,voda,uCesty,strecha,okoli,typ},vloz){
  const plne=data.ploty||[],znamky=new Set(),branky=new Map(),blokace=[];
  const box=data.vyrezPlotu;
  const podrobne=(x,z)=>box && x>=box[0] && z>=box[1] && x<=box[2] && z<=box[3];
  // V okruhu s podrobnou mapou nepřidáváme ke dveřím nízkou zídku z parteru.
  if(box)for(const d of domy)if(d.vyska<=12 && podrobne((d.x0+d.x1)*.5,(d.z0+d.z1)*.5))d.bezPlotu=true;
  for(const {x,z,druh,sirka} of data.branky||[]) {
    const k=bunka(x,z);
    if(!branky.has(k)) branky.set(k,[]);
    if(['lift_gate','cycle_barrier','gate','swing_gate','entrance','stile','kissing_gate','turnstile',undefined].includes(druh))
      branky.get(k).push([x,z,sirka>=.8 && sirka<=12?Math.max(.7,sirka/2):['stile','kissing_gate'].includes(druh)?.86:1.63]);
  }
  function vstup(x,z) {
    const k=bunka(x,z);
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const b=branky.get(k+i*65536+j);
      if(b?.some(([u,v,r])=>(x-u)**2+(z-v)**2<r*r))return true;
    }
  }
  const obsazeno=(x,z)=>znamky.has(klic(x,z));
  // Odhadnutý plot nesmí stát mezi kamerou a hráčem ani ve výhledu po přistání.
  const [sx,sz]=data.spawn||[Infinity,Infinity];
  const uStartu=(x,z)=>(x-sx)**2+(z-sz)**2<196;
  const mapovane=new Set();
  const vysledek={plotyMapa:0,plotyOdhad:0};
  let prace=92000,primyPlot;
  // Branka může být značkou uprostřed hrany. Hledání jen ve vrcholech
  // obrysu by k ní přidalo další vymyšlený vchod na opačné straně.
  function maBranku(p){
    if(!branky.size || !prace)return false;
    for(let i=0;i<p.length && prace>0;i++){
      const a=p[i],b=p[(i+1)%p.length],n=Math.ceil(vzd(a,b));
      for(let j=0;j<n && --prace>0;j++)
        if(vstup(a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n))return true;
    }
    return false;
  }
  function vlozLinii({p,linie={p},druh='fence',material,forma,podmurovka,malba,h,odhad=false,box,zavrit=false,branka=false}){
    if(!(p?.length>1) || prace<=0) return;
    if(!druh || druh==='no' || druh==='yes') druh='fence';
    if(druh==='fence'){
      if(/chain_link|wire|mesh|netting/.test(forma))druh='fence';
      else if(/wood|paling|timber|board/.test(material) || /picket|paling|board/.test(forma))druh='latky';
      else if(/concrete|brick|stone/.test(material))druh='wall';
      else if(/railing|bars|palisade|iron|metal|steel/.test(material) || /railing|bars|palisade/.test(forma))druh='mriz';
    }
    const zed=['wall','city_wall','retaining_wall'].includes(druh);
    const vyska=h>=.19 && h<=8?h:druh==='city_wall'?3.74:druh==='retaining_wall'?.88:zed?1.67:druh==='hedge'?1.5:druh==='railing'?1.05:1.54;
    let brana=branka,delkaCesty=0;
    for(let i=1;i<p.length+(zavrit?1:0) && prace>0;i++){
      const a=p[i-1],b=p[i%p.length];
      const l=vzd(a,b);
      if(l<.24 || hranaDlazdice(a,b,box))continue;
      const n=Math.ceil(l/(odhad?1.14:.84)),x=k=>a[0]+(b[0]-a[0])*k/n,z=k=>a[1]+(b[1]-a[1])*k/n;
      const soubezne=(u,v)=>{
        // Zobecněný okraj cesty může překrýt zakreslený plot o několik
        // decimetrů. Mezeru potřebuje příčná cesta, ne celý souběžný chodník.
        if(!uCesty(u,v,odhad?.87:.42))return false;
        if(odhad || !okoli)return true;
        for(const s of okoli(u,v)){
          if(s.most || !(s.len>0))continue;
          const t=omez(((u-s.x)*s.dx+(v-s.z)*s.dz)/s.len**2,0,1);
          const k=Math.hypot(u-s.x-t*s.dx,v-s.z-t*s.dz);
          const rovnobezne=Math.abs(s.dx*(a[0]-b[0])+s.dz*(a[1]-b[1]))>s.len*l*.933;
          // U slepého konce souběžné osy necháváme průchozí jen
          // příčný nástup. Parkovací pruh nikdy není důkaz brány.
          if(rovnobezne && s.trida==='path')continue;
          if(k<(rovnobezne?s.w*.23:s.w*.5+.19))return true;
        }
        return false;
      };
      const otevrit=brana && l>=7;
      if(otevrit)brana=false;
      let od=-1,navazuje=false,zacatekBrany=false,bylaBrana=false;
      for(let j=0;j<=n && --prace>0;j++){
        const u=x(j+.5),v=z(j+.5),y=teren(u,v);
        const branka=!!vstup(u,v);
        const vynechat=j===n || Math.max(Math.abs(u),Math.abs(v))>1130 || (otevrit && Math.abs(j+.5-n/2)*l/n<1.55)
          || y<=.06 || voda?.(u,v)>0 || data.bezPlotu?.some(p=>uvnitr(p,u,v)) || (odhad && (obsazeno(u,v)||mapovane.has(klic(u,v))||uStartu(u,v)))
          || (zavrit && primyPlot?.has(klic(u,v))) || soubezne(u,v)
          || strecha(u,v,y,.4)>y+.14 || branka;
        if(!vynechat && od<0)zacatekBrany=bylaBrana;
        bylaBrana=branka;
        if(!vynechat && od<0) od=j;
        if(od<0 || !vynechat && j-od<(odhad?6:8)) continue;
        const x0=x(od),z0=z(od),x1=x(j),z1=z(j);
        const y0=teren(x0,z0),y1=teren(x1,z1),delka=Math.hypot(x1-x0,z1-z0);
        if(delka>(odhad?1.25:.32) && y0>0 && y1>0 && Math.abs(y0-y1)<delka*.78+.35){
          const q={a:[x0,z0],b:[x1,z1],y0,y1,druh,h:vyska,odhad,material,forma,podmurovka,linie,
            navazuje,dalsi:!vynechat,malba,prubeh:delkaCesty+od*l/n,brana0:zacatekBrany,brana1:branka};
          vloz((x0+x1)/2,(z0+z1)/2,q);
          vysledek[odhad?'plotyOdhad':'plotyMapa']+=delka;
          if(!odhad){
            blokace.push([x0,z0,x1,z1,y0,y1,vyska]);
            for(let k=od;k<j;k++){
              const id=klic(x(k+.5),z(k+.5));
              for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)mapovane.add(id+i*65536+j);
            }
          }
          for(let k=od;k<j;k++)znamky.add(klic(x(k+.5),z(k+.5)));
        }
        zacatekBrany=false;
        navazuje=!vynechat;
        od=vynechat?-1:j;
      }
      delkaCesty+=l;
    }
  }
  for(const b of plne) if(b.druh!=='quay') vlozLinii(b);
  if(znamky.size)primyPlot=new Set(znamky);
  for(const b of [...data.hriste,...data.hranicePozemku]){
    if(b.plot==='no' || b.typ==='stadium' || b.stadion || b.typ==='track' || b.typ==='ice_rink' ||
       !b.plot && ['industrial','orchard','sports_centre','playground'].includes(b.typ) ||
       b.typ==='pitch' && !b.plot && (!b.osa?.hranate || b.osa.w<6 || b.osa.l>67 ||
         !['tennis','basketball','futsal','multi','padel'].includes(b.sport))) continue;
    if(!b.plot && (b.typ==='garden' || podrobne((b.x0+b.x1)*.5,(b.z0+b.z1)*.5)))continue;
    const m=plocha(b.p);
    if(m<62 && !b.plot || m>210000)continue;
    // Podrobná mapa na okolních pozemcích, ale žádný doklad oplocení
    // na tomto obrysu. Neuzavírat školu nebo hřiště druhým plotem.
    if(!b.plot && plne.length>0 && b.p.some(([u,v])=>mapovane.has(klic(u,v))))continue;
    const deti=b.typ==='playground'||b.typ==='kindergarten';
    const druh=b.plot || (b.typ==='garden'?'hedge':b.typ==='allotments'?'latky':b.typ==='cemetery'?'wall':'fence');
    const vstupNaObvodu=maBranku(b.p);
    vlozLinii({p:b.p,druh,odhad:!b.plot,box:b.box,zavrit:true,branka:!vstupNaObvodu,
      h:deti?1.14:b.typ==='pitch'?3.15:b.typ==='industrial'?2.09:1.48});
  }
  data.plotoveUseky=blokace;
  for(const [k,v] of Object.entries(vysledek)) data.meta[k]=Math.round(v);
}

// Překážkou je úsečka s výškou a tloušťkou. Kdo stojí příliš blízko, může vždy couvnout.
export function kolizePlotu(useky) {
  if(!useky?.length) return;
  const sit=new Map();
  for(const p of useky){
    const [x,z,u,v]=p,r=.7+(p[7]||0);
    for(let i=Math.floor((Math.min(x,u)-r)/8);i<=Math.floor((Math.max(x,u)+r)/8);i++)
      for(let j=Math.floor((Math.min(z,v)-r)/8);j<=Math.floor((Math.max(z,v)+r)/8);j++) {
        const k=i*65536+j;
        if(!sit.has(k))sit.set(k,[]);
        sit.get(k).push(p);
      }
  }
  return (x,z,y,r,odX,odZ)=>{
    const pole=sit.get(bunka(x,z));
    if(!pole) return false;
    for(const [a,b,u,v,y0,y1,h,sirka=0] of pole) {
      const dx=u-a,dz=v-b,d2=dx*dx+dz*dz;
      const t=(x,z)=>d2?omez(((x-a)*dx+(z-b)*dz)/d2,0,1):0;
      const s=t(x,z),d=(x-a-dx*s)**2+(z-b-dz*s)**2,vyska=y0+s*(y1-y0);
      if(y>=vyska+h || y<vyska-1.8 || d>(r+.052+sirka)**2)continue;
      if(odX!=null){
        const q=t(odX,odZ);
        if(d>=(odX-a-q*dx)**2+(odZ-b-q*dz)**2)continue;
      }
      return true;
    }
    return false;
  };
}
