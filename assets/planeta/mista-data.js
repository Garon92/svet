// Rozhodují běžné mapové značky. Z názvů památek neurčujeme typ stavby.
// Vstup pod zem bývá na úrovni 0 i při záporné úrovni stanice.
const hradiste={swing:'houpacka',slide:'skluzavka',sandpit:'pisek',seesaw:'vahadlo',climbingframe:'prolezacka',
  climbing_frame:'prolezacka',playhouse:'domecek',structure:'domecek',roundabout:'tocidlo',play_structure:'domecek',
  springy:'pruzina',spring_rider:'pruzina',balancebeam:'kladina',balance_beam:'kladina',
  climbing_net:'sit',rope_pyramid:'sit',climbing_pyramid:'sit',trampoline:'trampolina'};
const atrakce={big_wheel:'kolo',ferris_wheel:'kolo',carousel:'kolotoc',merry_go_round:'kolotoc',drop_tower:'volnyPad'};
const stanky=new Set(['kiosk','street_vendor','market_stall']);
const druhy={playground:'hriste',marketplace:'trh',fuel:'benzin',biergarten:'stolky',outdoor_seating:'stolky',flowerbed:'zahony',
  waste_disposal:'odpad',waste_basket:'waste_basket',recycling:'recycling',subway_entrance:'metro',lighthouse:'majak',
  theme_park:'pout',street_lamp:'lampa',lift_gate:'zavora',bollard:'bollard',cycle_barrier:'zabrana'};
const znamy=(slovnik,s)=>Object.hasOwn(slovnik,s)?slovnik[s]:undefined;
const metr=v=>typeof v==='string'?Number(v.replace(/\s*m$/,'').replace(',','.')):Number(v);
export function zarizeni(t) {
  if(t.indoor && t.indoor!=='no' || t.tunnel && t.tunnel!=='no' || t.location==='underground' ||
    t.layer<0 || t.level && +t.level!==0 || t.disused==='yes' || t.abandoned==='yes') return;
  const typ=t.subclass||t.class;
  let druh=znamy(hradiste,t.playground) || znamy(atrakce,t.attraction);
  if(!druh && typ==='attraction')druh='atrakce';
  if(!druh && t['tower:type']==='drop_tower')druh='volnyPad';
  if(!druh && (stanky.has(t.shop)||stanky.has(typ)||t.building==='kiosk'))druh='stanek';
  if(!druh) for(const kod of [typ,t.railway,t.man_made,t.leisure,t.amenity,t.tourism,t.landuse,t.highway,t.barrier]){
    druh=znamy(druhy,kod);
    if(druh)break;
  }
  if(!druh && ['yes','only','terrace','street','patio'].includes(t.outdoor_seating) &&
    ['restaurant','fast_food','pub','cafe','bar'].includes(t.amenity))druh='terasa';
  if(!druh)return;
  const a={typ:'misto',druh};
  const h=metr(t.height);
  if(h>.2 && h<270)a.h=h;
  const smer=Number(t.direction);
  if(smer>=0 && smer<=360)a.smer=smer;
  if(druh==='odpad' || druh==='recycling'){
    if(t.recycling_type==='centre')return;
    if(t.waste==='trash'||t.waste==='household')a.smes=true;
  }
  return a;
}

// Jedna značka může přijít jako bod, střed plochy i bod v jiné mapě.
// Detailní obrys nebo bod má přednost před zobecněnou dlaždicí.
export function pripojMista(data,mista){
  const sit=new Map(),lampy=[],pole=[];
  const vybaveni=data.vybaveni??=[];
  for(const a of mista){
    const {x,z,druh,h}=a;
    if(!Number.isFinite(x+z) || Math.max(Math.abs(x),Math.abs(z))>=1230)continue;
    if(druh==='lampa'){if(lampy.length<2400)lampy.push({x,z,h});continue;}
    const r=['kolo','pout','trh','benzin'].includes(druh)?24:druh==='majak'?10:1.55;
    const k=Math.floor(x/24)*256+Math.floor(z/24);
    let nalezen;
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const b=sit.get(k+i*256+j);
      if(b?.some(b=>b.druh===druh && (b.x-x)**2+(b.z-z)**2<r*r))nalezen=true;
    }
    if(nalezen)continue;
    if(!sit.has(k))sit.set(k,[]);
    sit.get(k).push(a);
    if(['waste_basket','recycling','bollard'].includes(druh)){
      vybaveni.push({x,z,druh});
    }else pole.push(a);
  }
  pole.sort((a,b)=>a.x*a.x+a.z*a.z-b.x*b.x-b.z*b.z);
  data.mista=pole.slice(0,1800);
  data.lampy=lampy;
}
