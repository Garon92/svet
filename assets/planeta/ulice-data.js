// Jedna čára v dlaždici může zastupovat několik různě označených cest.
// Přenášíme jen údaje s dostatečným souběhem, bez identifikátorů ulic.
const povrchy={
  asphalt:[-3,0x64666a],chipseal:[-3,0x747476],concrete:[-78,0xb0aba2],'concrete:plates':[-78,0xb6b0a7],
  'concrete:lanes':[-78,0xaba8a0],paving_stones:[-76,0xb6ada0],sett:[-77,0x938e88],stone:[-77,0x97928a],
  unhewn_cobblestone:[-77,0x88847b],cobblestone:[-77,0x918c85],brick:[-76,0xaf7860],grass_paver:[-76,0x929780],
  wood:[-74,0xa28869],woodchips:[-79,0x997355],fine_gravel:[-79,0xbfb099],gravel:[-79,0xaba497],
  compacted:[-79,0xae9e87],pebblestone:[-79,0xa6a193],sand:[-80,0xd7bd90],grass:[-80,0x79905c],
  dirt:[-80,0x997653],ground:[-80,0xa48b67],mud:[-80,0x88664f]
};
const ulice=new Set(['motorway','trunk','primary','secondary','tertiary','residential','minor',
  'unclassified','living_street','service','track','footway','path','pedestrian','cycleway','steps','busway']);
const rodina=k=>['footway','path','pedestrian','cycleway','steps'].includes(k)?'path':
  ['residential','living_street','unclassified'].includes(k)?'minor':k;
function povrch(v){
  if(typeof v!=='string') return;
  const s=v.split(';')[0];
  return Object.hasOwn(povrchy,s) || s==='unpaved'?s:undefined;
}

export const jeSypky = s => s==='unpaved' || Object.hasOwn(povrchy,s) && povrchy[s][0]<=-79;
export function barvaUlice(s,c,k) {
  return Object.hasOwn(povrchy,s)?povrchy[s]:[k,c];
}

// Strany parkování jsou v orientaci původní osy. Samostatnou plochu umí
// vykreslit areály. U ní nesmí stát ještě druhá řada automaticky přidaných aut.
function stani(t,s) {
  const zakaz=t['parking:'+s+':restriction']||t['parking:both:restriction'];
  const b=t['parking:'+s]||t['parking:both']||t['parking:lane:'+s]||t['parking:lane:both'];
  if(['no_parking','no_stopping','no_standing','loading_only'].includes(zakaz) ||
    ['no','separate','no_parking','no_stopping','no_standing'].includes(b))return -1;
  if(['street_side','lay_by'].includes(b)) return 2;
  if(['lane','parallel','on_street','yes'].includes(b)) return 1;
  return 0;
}
const metr=v=>typeof v==='string'?Number(v.replace(/\s*m$/,'').replace(',','.')):Number(v);
export function podrobnostCesty(t) {
  if(t.tunnel && t.tunnel!=='no' || t.indoor && t.indoor!=='no' || t.bridge && t.bridge!=='no' || t.area==='yes')return;
  const druh=(t.highway||t.kind)?.replace?.(/_link$/,'');
  if(!ulice.has(druh))return;
  const s=povrch(t.surface),w=metr(t.width),pruhy=+t.lanes;
  const ped=['left','right'].map(k=>povrch(t['sidewalk:'+k+':surface']||t['sidewalk:both:surface']||t['sidewalk:surface']));
  const bok=['left','right'].map((k,i)=>{
    const v=t['sidewalk:'+k]??t['sidewalk:both']??t.sidewalk;
    if(['no','none','separate'].includes(v) || v===(i?'left':'right'))return -1;
    return ['yes','both',k].includes(v)||ped[i]?1:0;
  });
  const park=['left','right'].map(k=>stani(t,k));
  const sirka=w>=.6 && w<=30?w:undefined;
  const lanes=Number.isInteger(pruhy) && pruhy>=1 && pruhy<=8?pruhy:undefined;
  const omezeni=['private','no'].includes(t.access) || ['no','private'].includes(t.motorcar);
  const pesky=omezeni && (['yes','permissive','designated'].includes(t.foot) ||
    !['private','no'].includes(t.access) && !['private','no'].includes(t.foot));
  const lit=['yes','no'].includes(t.lit)?t.lit:undefined;
  const servis=['driveway','parking_aisle','alley'].includes(t.service)?t.service:undefined;
  if(!s && !sirka && !lanes && !bok.some(Boolean) && !park.some(Boolean) && !omezeni && !servis && !lit) return;
  return {typ:'vozovka',druh,s,sirka,lanes,omezeni,pesky,servis,lit,bok:bok.some(Boolean)?bok:undefined,
    ped:ped.some(Boolean)?ped:undefined,park:park.some(Boolean)?park:undefined};
}

function useky(p,fn) {
  for(let i=1;i<p.length;i++){
    const [x,z]=p[i-1],[u,v]=p[i],d=Math.hypot(u-x,v-z);
    if(d<.32)continue;
    fn(x,z,(u-x)/d,(v-z)/d,d);
  }
}
const klic=(x,z)=>Math.floor(x/24)*256+Math.floor(z/24);
export function priradVozovky(data,zdroje){
  if(!data.roads?.length || !zdroje.length)return;
  const sit=new Map();
  let rozpocet=240000;
  for(const a of zdroje){
    if(rozpocet<=0) break;
    useky(a.p,(x,z,dx,dz,d)=>{
      const s={a,x,z,dx,dz,d,trida:rodina(a.druh)};
      let pred;
      for(let j=0,n=Math.ceil(d/14);j<=n && --rozpocet>0;j++){
        const k=klic(x+d*dx*j/n,z+d*dz*j/n);
        if(k===pred) continue;
        pred=k;
        if(!sit.has(k)) sit.set(k,[]);
        sit.get(k).push(s);
      }
    });
  }
  let ovlivneno=0,sirky=0,stani=0,prace=5000000;
  for(const t of data.roads) {
    if(t.most || t.koleje || !t.p)continue;
    if(prace<=0)break;
    const soucet=new Map();
    let delka=0;
    useky(t.p,(x,z,dx,dz,d)=>{
      delka+=d;
      const n=Math.ceil(d/11);
      for(let i=0;i<n&&prace>0;i++){
        const u=x+dx*d*(i+.5)/n,v=z+dz*d*(i+.5)/n,k=klic(u,v);
        let vt,osm;
        for(let l=-1;l<=1;l++)for(let m=-1;m<=1;m++){
          const pole=sit.get(k+l*256+m);
          if(!pole)continue;
          for(const q of pole){
            if(--prace<=0) break;
            if(q.trida!==t.trida || t.trida==='path' && q.a.druh!==t.podtrida &&
                (['cycleway','steps'].includes(q.a.druh)||['cycleway','steps'].includes(t.podtrida)))continue;
            const shoda=dx*q.dx+dz*q.dz;
            if(Math.abs(shoda)<.966)continue;
            const r=(u-q.x)*q.dx+(v-q.z)*q.dz;
            if(r<-.55 || r>q.d+.55)continue;
            const e=Math.abs((u-q.x)*q.dz-(v-q.z)*q.dx);
            if(e>(t.trida==='path'?.89:1.26))continue;
            const cena=e+2.6*(1-Math.abs(shoda));
            const cil=q.a.vt?vt:osm;
            if(cil && cil.cena<=cena)continue;
            const hit={a:q.a,cena,smer:Math.sign(shoda)};
            if(q.a.vt)vt=hit;else osm=hit;
          }
        }
        for(const hit of [vt,osm]){
          if(!hit) continue;
          const {a,smer}=hit;
          const pridej=(k,v)=>{
            if(!v)return;
            const m=soucet.get(k)||new Map();
            soucet.set(k,m);
            const id=v.toString(),b=m.get(id)||{v,p:0,n:0};
            m.set(id,b);
            if(a.vt)b.n+=d/n;else b.p+=d/n;
          };
          const strany=k=>k && (smer===1?k:[...k].reverse());
          pridej('s',a.s);pridej('w',a.sirka);pridej('lanes',a.lanes);pridej('servis',a.servis);
          pridej('lit',a.lit);
          pridej('pesky',a.pesky);
          pridej('bok',strany(a.bok));
          pridej('zakaz',a.omezeni);pridej('park',strany(a.park));pridej('ped',strany(a.ped));
        }
      }
    });
    function vyber(k) {
      let nej=-1,hodnota;
      for(const {v,p,n} of soucet.get(k)?.values()||[]){
        const skore=p>=.52*delka?p+delka:n;
        if(skore>=.52*delka && skore>nej){nej=skore;hodnota=v;}
      }
      return hodnota;
    }
    const s=vyber('s'),w=vyber('w'),lanes=vyber('lanes'),servis=vyber('servis'),park=vyber('park'),ped=vyber('ped');
    if(s){
      t.dlazdeni=s;
      t.povrch=jeSypky(s)?'unpaved':'paved';
      ovlivneno++;
    }
    if(t.trida==='service' && servis)t.podtrida=servis;
    if(lanes && !['path','track'].includes(t.trida))t.pruhy=lanes;
    if(!t.sirkaZMapy){
      if(w && (t.trida!=='path' || w<=9)){t.w=w;t.sirkaZMapy=true;sirky++;}
      else if(lanes && !['path','track'].includes(t.trida)){
        t.w=Math.round(lanes*31)/10;
      }else if(servis==='parking_aisle' && t.trida==='service')t.w=4.8;
    }
    if(vyber('zakaz') && t.trida!=='path'){
      if(vyber('pesky') && !t.bezPesich)t.chuzePovolena=true;
      t.zakaz=true;
    }
    if(ped)t.chodnikPovrch=ped;
    const bok=vyber('bok');
    if(bok)t.chodnikZMapy=bok;
    if(vyber('lit'))t.lit=vyber('lit');
    if(park){t.parkovani=park;stani++;}
  }
  if(data.meta) Object.assign(data.meta,{povrchyCest:ovlivneno,sirkyCest:sirky,parkovaniUlice:stani});
}
