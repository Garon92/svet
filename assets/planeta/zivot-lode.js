// Poloha mola nebo kotviště pochází z mapy. Jednotlivé lodě, jejich
// rozměry, obsazení stání i pohyb na hladině jsou odhady hry.
import { generator, indexBudov, meze, omez, povrch, uvnitr, klicMista } from './prostor.js?v=e7a19b01';
import { hloubkaVody } from './spad.js?v=e7a19b01';
import { vlnky } from './zivot-plaz.js?v=e7a19b01';
import { naTrase, vodniLinky, blizkoVody, doplnKotviste, naMori } from './zivot-plavba.js?v=e7a19b01';
import { stavebnice } from './zivot-modely.js?v=e7a19b01';

// Délka, šířka, výška boku nad hladinou a barva trupu.
const typy={
  clun:[5.6,2.01,.57,0x186c85,'Motorový člun','Všimni si motoru zavěšeného přes záď. Při zatáčení se otáčí i s lodním šroubem.'],
  pramice:[6.43,1.58,.51,0x216f5c,'Dřevěný rybářský člun','Uprostřed člunu je stříška proti slunci. Na přídi je stočené lano, na zádi motor a na lavici bedna na úlovky.'],
  veslice:[4.33,1.42,.451,0x944325,'Veslice','Vesla jsou složená přes lavice. Všimni si, že mají na jedné straně široký list a na druhé úzkou rukojeť.'],
  plachetnice:[10.3,3.32,.93,0xe9e9dc,'Plachetnice','V přístavu je plachta sbalená na ráhně. Šikmá lana drží stěžeň vzpřímený.'],
  plavba:[10.3,3.32,.93,0xe9e9dc,'Plavba pod plachtami','Vpředu se napíná kosatka, za stěžněm je hlavní plachta. Sleduj, jak se mění směr plavby.'],
  rybarska:[9.6,3.04,1.08,0x296f79,'Rybářský člun','Nad zadní palubou je rám pro spouštění sítí. Při návratu ke břehu pomohou posádce barevné bóje.'],
  motorak:[8.4,2.77,.84,0xebeee8,'Motorová loď','Kam míří loď s nízkou kajutou? Podívej se, jak se na zádi rozbíhají dvě stopy po průjezdu.'],
  nakladni:[54.6,11.45,3.06,0x354c68,'Nákladní loď','Z vysokého můstku na zádi má posádka výhled přes řady barevných kontejnerů.'],
  jachta:[11.7,3.72,1.26,0xf5ebd7,'Kajutová loď','Kormidelna je vysoko, aby z ní bylo vidět přes příď.'],
  pracovni:[13.6,4.52,1.39,0x99362e,'Pracovní loď','Za kormidelnou je volná paluba pro náklad. Na boku visí odrazníky.'],
  trajekt:[29.3,7.53,1.98,0x1b415d,'Osobní přívoz','Řady oken nad palubou prozrazují prostor pro cestující.'],
  linkova:[14.2,4.1,1.08,0x146f80,'Malá linková loď','Na zádi je otevřený prostor pro nástup. Vpředu je za vysokým sklem místo pro kormidelníka.'],
};

function useky(objekt,uloz) {
  const {p,plocha}=objekt;
  for(let i=plocha ? 0 : 1;i<p.length;i++) {
    const [x,z]=p[i?i-1:p.length-1],dx=p[i][0]-x,dz=p[i][1]-z,l=Math.hypot(dx,dz);
    if(l>.03) uloz({x,z,dx:dx/l,dz:dz/l,l,r:plocha ? 0 : 1.2});
  }
}

export function rozmisteniLodi(data) {
  if(!data.pristavy?.length && !((data.meta?.more||data.meta?.pobrezi||data.meta?.ocean) && data.domy?.length>=12)) return [];
  const zem=povrch(data),voda=hloubkaVody(data),dum=indexBudov(data.domy||[]);
  const hloubka=voda||((x,z)=>-zem(x,z));
  const okraj=(data.size-1)*data.step/2-2;
  const mola=[],plochy=[],okoli=[],cile=[],lode=[],prekazky=[],linky=[];
  for(const a of data.pristavy||[]) {
    if(!a.p?.length) continue;
    if(a.typ==='molo') {
      useky(a,t=>mola.push(t));
      if(a.plocha) {
        plochy.push({p:a.p,diry:a.diry,...meze(a.p)});
        for(const p of a.diry||[])useky({p,plocha:true},t=>mola.push(t));
      }
    } else if(a.typ==='trajekt'||a.typ==='kotviste') cile.push(a);
    else if(a.typ==='linka') linky.push(a);
    else okoli.push(a);
  }
  for(const t of data.trasy || []) if(t.most || t.koleje)
    useky(t,q=>prekazky.push({...q,r:(t.w||3)/2}));
  for(const q of mola) prekazky.push(q);
  const index=new Map(),klic=(x,z)=>Math.floor(x/28)*65536+Math.floor(z/28);
  function zapis(b,u,v,r) {
    for(let i=Math.floor((Math.min(b.x,u)-r)/28);i<=Math.floor((Math.max(b.x,u)+r)/28);i++)
      for(let j=Math.floor((Math.min(b.z,v)-r)/28);j<=Math.floor((Math.max(b.z,v)+r)/28);j++) {
        const k=i*65536+j;
        if(!index.has(k)) index.set(k,[]);
        index.get(k).push(b);
      }
  }
  for(const t of prekazky) zapis(t,t.x+t.dx*t.l,t.z+t.dz*t.l,t.r+35);
  // Oddělující osy obou trupů. Proti molu se navíc započítá půlka
  // jeho šířky. Funguje pro šikmá mola a křížení sousedních ramen.
  function prekryv(x,z,dx,dz,l,w,b) {
    const q=b.l*.5,r=b.r;
    const u=x-b.x-b.dx*q,v=z-b.z-b.dz*q;
    const c=Math.abs(dx*b.dx+dz*b.dz),s=Math.abs(dx*b.dz-dz*b.dx);
    return Math.abs(u*dx+v*dz)<l+c*q+s*r &&
      Math.abs(u*dz-v*dx)<w+c*r+s*q &&
      Math.abs(u*b.dx+v*b.dz)<q+c*l+s*w &&
      Math.abs(u*b.dz-v*b.dx)<r+c*w+s*l;
  }
  function zkus(typ,x,z,dx,dz,meritko,nahoda,jenTest=false) {
    if(typ==='pramice' && Math.abs(data.origin?.[1]??0)>39) typ='veslice';
    const [L,W]=typy[typ],l=L*.5*meritko,w=W*.5*meritko;
    if(Math.max(Math.abs(x),Math.abs(z))+l>okraj || lode.length>=1520) return false;
    const hl=hloubka(x,z);
    if(!(hl>.12)) return false;
    if(plochy.some(a=>a.x0<=x && a.x1>=x && a.z0<=z && a.z1>=z && uvnitr(a.p,x,z) && !a.diry?.some(p=>uvnitr(p,x,z)))) return false;
    for(const o of index.get(klic(x,z))||[]) if(prekryv(x,z,dx,dz,l+.32,w+.31,o)) return false;
    const y=voda ? zem(x,z)+hl : 0;
    if(y>.18 && (typ==='motorak'||typ==='rybarska'||typ==='plavba')) return false;
    // Při ověřování celé dráhy se vzorky jednotlivých průjezdů navzájem
    // překrývají. U stojící lodi prověříme i krátké rohy domů u nábřeží.
    const n=Math.ceil(l/(jenTest ? 1.38 : .51));
    const m=jenTest ? 1 : Math.max(1,Math.ceil(w/1.03));
    for(let i=0;i<=n;i++) for(let j=-m;j<=m;j++) {
      const b=j*w/m;
      const a=l*(i*2/n-1),u=x+dx*a-dz*b,v=z+dz*a+dx*b;
      const h=hloubka(u,v);
      if(!(h>.075)||dum(u,v)>y || voda && Math.abs(zem(u,v)+h-y)>.18) return false;
    }
    if(jenTest) return true;
    const o={typ,x,z,y,dx,dz,l,w,meritko,faze:nahoda()*6.28,odstin:nahoda()};
    lode.push(o);
    zapis({x:x-l*dx,z:z-l*dz,dx,dz,l:l*2,r:w},x+l*dx,z+l*dz,35);
    return true;
  }
  const vzdalenost=(u,x,z)=>{
    const a=x-u.x,b=z-u.z;
    const t=omez(a*u.dx+b*u.dz,0,u.l);
    return (a-t*u.dx)**2+(b-t*u.dz)**2;
  };
  const pocetZastavek=cile.filter(a=>a.typ==='trajekt').length;
  const hustaSit=pocetZastavek>=7 || linky.length>14;
  if(linky.length) vodniLinky(linky,data,zkus,lode,zapis,hustaSit);
  // U značky přívozu vyhradíme nejprve dlouhou stranu mola pro jednu
  // loď. Bez vhodné vody se odhad nepřesouvá do jiné části zálivu.
  for(const cil of cile) {
    const [x,z]=cil.p[0], rng=generator(['privoz',klicMista(data,x,z)]);
    if(cil.typ==='kotviste') {
      blizkoVody(x,z,17,rng,(u,v,dx,dz)=>zkus('plachetnice',u,v,dx,dz,.8+.28*rng(),rng));
      continue;
    }
    // V husté síti zastávek má být většina nástupišť volná. Přítomnost
    // více linek v témže místě neznamená souběžný příjezd všech lodí.
    if(hustaSit && rng()>(pocetZastavek>=16?.36:.52)) continue;
    if(lode.some(o=>(o.typ==='trajekt'||o.typ==='linkova') && (o.x-x)**2+(o.z-z)**2<91**2)) continue;
    const misto=mola.filter(t=>t.l>12 && vzdalenost(t,x,z)<65**2);
    const mala=hustaSit ? rng()<.78 : !misto.some(t=>t.l>23) && rng()<.89;
    const typ=mala ? 'linkova':'trajekt';
    const pred=lode.length;
    misto.sort((a,b)=>vzdalenost(a,x,z)-vzdalenost(b,x,z));
    jeden: for(const m of misto) {
      if(!mala && m.l<21) continue;
      const od=mala?6:11;
      const pos=omez((x-m.x)*m.dx+(z-m.z)*m.dz,od,m.l-od);
      for(const s of [-1,1]) {
        const v=s*(m.r+(mala?2.71:4.41));
        if(zkus(typ,m.x+pos*m.dx-m.dz*v,m.z+pos*m.dz+m.dx*v,m.dx,m.dz,.885+.144*rng(),rng)) break jeden;
      }
    }
    if(pred===lode.length) {
      // U bodové zastávky bez mola se držíme místní linie břehu.
      blizkoVody(x,z,59,rng,(u,v,dx,dz)=>zkus(typ,u,v,-dz,dx,(mala?.9:.73)+.095*rng(),rng));
    }
  }
  function pobliz(x,z,typ) {
    return okoli.some(a=>a.typ===typ && (a.plocha && uvnitr(a.p,x,z) ||
      a.p.some(([u,v])=>(x-u)**2+(z-v)**2<(a.plocha ? 39 : 113)**2)));
  }
  // Uvnitř marín kotví lodě převážně zádí k molu. Na ostatních březích
  // řadíme čluny řidčeji podél mola a necháme místo pro přístup k vodě.
  for(const t of mola) {
    if(t.l<6 || lode.length>=1520) continue;
    const {x,z,dx,dz,l}=t;
    const marina=pobliz(x+l*dx/2,z+l*dz/2,'marina');
    const pristav=pobliz(x+l*dx/2,z+l*dz/2,'pristav');
    const rng=generator(['molo',klicMista(data,x,z)]);
    if(!marina && !pristav && rng()>.78) continue;
    if(pristav && !marina && l>79 && rng()<.62) {
      const meritko=.82+.17*rng();
      for(const s of [-1,1]) {
        const a=s*(7.04+t.r),u=x+dx*l*.5-dz*a,v=z+dz*l*.5+dx*a;
        if(hloubka(u-dz*a*2,v+dx*a*2)>.4 && zkus('nakladni',u,v,dx,dz,meritko,rng)) break;
      }
    }
    for(const s of [-1,1]) {
      const krok=marina ? 4.86 : l>22 ? 16.7 : 7.6;
      for(let d=Math.min(krok*.5,l*.5);d<=l-1.9;d+=krok) {
        if(rng()>(marina ? .8:pristav ? .64:.426)) continue;
        const f=rng();
        const typ=marina ? (f<.53?'plachetnice':f<.81?'jachta':f<.94?'clun':'pramice') :
          l<18 ? f<.61?'clun':'pramice' : f<(pristav ? .87:.42) ? 'pracovni' : f<.57?'jachta':f<.82?'clun':'pramice';
        const k=.856+.212*rng(),v=s*(t.r+.74+typy[typ][marina?0:1]*.5*k);
        const u=x+d*dx-v*dz,b=z+d*dz+v*dx;
        const smer=rng()<.23?-1:1;
        zkus(typ,u,b,marina?-s*dz:smer*dx,marina?s*dx:smer*dz,k,rng);
      }
    }
  }
  doplnKotviste(okoli,data,hloubka,zkus,lode);
  naMori(data,hloubka,zkus,lode,zapis);
  return lode;
}

const kov=0xa4b5ba, svetla=0xf5f2e7, tmava=0x172b38, okno=0x2a5667, drevo=0xb88153;
function postav(T,typ,detail) {
  const {pas,tyc,box,plech,oval,spoj}=stavebnice(T);
  const [delka,sirka,H]=typy[typ], L=delka*.5,W=sirka*.5;
  const naklad=typ==='nakladni',plavba=typ==='plavba',rybari=typ==='rybarska',motor=typ==='motorak';
  const veslice=typ==='veslice',clunek=typ==='pramice'||veslice;
  const linkova=typ==='linkova',trajekt=typ==='trajekt'||linkova, plachta=typ==='plachetnice'||plavba, maly=typ==='clun'||clunek, prace=typ==='pracovni';
  const tvar=[[-1,.012,.22],[-.918,.328,.145],[-.722,.688,.073],[-.436,.902,.024],[-.123,1,0],
    [.193,1,0],[.62,.952,.01],[.862,.844,.017],[.992,.74,.032]];
  function bod(s,[z,w,h],j) {
    const [x,y,a]=[[.015,-.804,.822],[.683,-.45,.935],[.916,-.092,.98],[.971,.139,.99],[.979,.219,.992],
      [1,.871,.998],[1,.994,1],[.883,1,1],[0,1,1]][j];
    const b=trajekt||prace||naklad ? z<-.6?Math.sqrt(w):.87+.13*w:w;
    return [s*x*W*b,(y+h)*H,z*a*L];
  }
  for(const s of [-1,1]) {
    if(!detail) {
      // Obrys na horizontu z šesti příčných řezů. Kotevní lana,
      // zábradlí a jednotlivé odrazníky na velkou dálku vynecháme.
      const rady=[0,2,3,4,6,8].map(i=>[1,3,6,8].map(j=>bod(s,tvar[i],j)));
      pas(-52,rady.map(r=>r.slice(0,3)),s<0);
      pas(drevo,rady.map(r=>r.slice(2)),s<0);
      pas(-52,rady.at(-1).slice(0,3).map(([x,y,z])=>[[x,y,z],[0,y,z]]),s>0);
      pas(-52,rady[0].slice(0,3).map(([x,y,z])=>[[x,y,z],[0,y,z]]),s<0);
      continue;
    }
    const rady=tvar.map(r=>Array.from({length:9},(_,j)=>bod(s,r,j)));
    pas(tmava,rady.map(r=>r.slice(0,4)),s<0);
    pas(svetla,rady.map(r=>r.slice(3,5)),s<0);
    pas(-52,rady.map(r=>r.slice(4,6)),s<0);
    pas(tmava,rady.map(r=>r.slice(5,7)),s<0);
    pas(svetla,rady.map(r=>r.slice(6,8)),s<0);
    pas(maly?0x674130:drevo,rady.map(r=>r.slice(7,9)),s<0);
    pas(-52,rady.at(-1).slice(0,8).map(([x,y,z])=>[[x,y,z],[0,y,z]]),s>0);
    pas(-52,rady[0].slice(0,8).map(([x,y,z])=>[[x,y,z],[0,y,z]]),s<0);
    const vaha=trajekt ? .92:maly ? .28:.49;
    let pred;
    for(const j of [1,2,3,4,5,6,7,8]) {
      const [x,y,z]=rady[j][6],vrch=[x,y+vaha,z];
      if(!maly || !clunek && j<4) {
        tyc(kov,[x,y,z],vrch,trajekt ? .039:.019);
        if(pred) tyc(kov,pred,vrch,trajekt ? .042:.017);
      }
      pred=vrch;
      if(j>=3 && j<=6 && !maly) {
        const tl=trajekt ? .253:.145;
        oval(prace?tmava:svetla,x+s*tl*.61,y-.21,z,tl,tl*1.94,tl);
        tyc(tmava,[x,y+vaha,z],[x+s*tl*.61,y-.12,z],.013);
      }
    }
  }
  if(!maly && detail) {
    tyc(kov,bod(-1,tvar[8],6),bod(1,tvar[8],6),.033);
    for(const s of [-1,1]) {
      const [x,y,z]=bod(s,tvar[8],6);
      tyc(kov,[x,y+.482,z],[0,y+.482,z],.024);
      if(!prace && !trajekt && !naklad) {
        // Kokpit, zadní sedáky, úchyty a světlíky v kajutě.
        plech(svetla,s*.513*W,H+.17,.758*L,.161*W,.177,.167*L);
        box(0xe4ddca,s*.516*W,H+.373,.758*L,.153*W,.029,.152*L);
        for(const z of [-.365*L,.635*L]) tyc(kov,[s*.82*W,H,z],[s*.82*W,H+.149,z],.061);
      }
    }
  }
  if(rybari || motor) {
    // Místo zábradlí na zádi potřebuje rybářská loď výložník a pro
    // motorový člun je typický snížený profil s čelním štítkem.
    const z=rybari ? -L*.21:-L*.103;
    const sir=W*.665,d=L*(rybari?.241:.369),h=rybari?1.84:1.17;
    plech(rybari?0xe5d6a5:svetla,0,H+h*.273,z,sir,.31*h,d);
    plech(okno,0,H+h*.724,z,sir*.977,.207*h,d*.953);
    plech(svetla,0,H+h*.966,z,sir*1.056,.059*h,d*1.016);
    for(const s of [-1,1]) {
      if(rybari) {
        tyc(0xb28949,[s*.83*W,H,L*.641],[s*.52*W,H+2.775,L*.731],.054);
        tyc(0x9ca5ac,[s*.52*W,H+2.775,L*.731],[0,H+1.847,L*.77],.018);
      }
      if(!detail) continue;
      for(let j=-1;j<=1;j++) box(svetla,s*sir*.946,H+h*.748,z+j*d*.495,.036,.217*h,.032);
      box(svetla,s*.336*sir,H+h*.749,z-d*.936,.042,.217*h,.032);
      box(s<0?0xc84332:0x20945f,s*sir,H+h,z-.84*d,.048,.045,.086);
      if(rybari) {
        for(let i=0;i<3;i++) oval(i%2?0xef861b:0xe9e297,s*.726*W,H+.222,L*(.198+i*.14),.195,.214,.202);
        box(0x567b68,s*.232,H+.196,L*.426,.198,.203,.579);
      } else {
        plech(0xe4ddca,s*.53*W,H+.23,L*.742,.276*W,.214,.606);
        plech(0x293340,.368*s,H-.14,L+.103,.196,.529,.233);
      }
    }
    if(rybari) {
      tyc(0xaa8051,[-W*.639,H+2.775,L*.731],[W*.639,H+2.775,L*.731],.067);
      tyc(kov,[0,H+h,z],[0,H+h+1.629,z],.042);
      if(detail) oval(0xe99838,0,H+1.732,L*.77,.171,.179,.168);
    }
    return spoj();
  }
  if(naklad) {
    for(let i=0;i<5;i++) for(let j=0;j<3;j++) {
      const x=(j-1)*2.6,z=(i-2)*6.34-3.68;
      const vrsty=(i+j)%3===1?1:2;
      for(let k=0;k<vrsty;k++) {
        const barva=[0xa33423,0x253d52,0x166d74,0xc97925,0xd8d7ce,0x345479][(i*5+2*j+k)%6];
        box(barva,x,H+1.26+k*2.56,z,1.228,1.245,3.02);
        if(detail && j!==1) for(let m=-7;m<=7;m++) box(barva,x+(j-1)*1.233,H+1.26+k*2.56,z+m*.36,.026,1.163,.031);
      }
    }
    const z=L*.649;
    box(svetla,0,H+3.1,z,W*.627,3.1,3.3);
    box(svetla,0,H+6.84,z,W*.811,.67,3.78);
    box(okno,0,H+8.08,z,W*.808,.629,3.76);
    box(svetla,0,H+8.87,z,W*.851,.17,3.96);
    box(0xcf4a26,0,H+4.86,L*.844,1.198,4.87,1.014);
    box(tmava,0,H+9.56,L*.844,1.21,.323,1.025);
    if(detail) {
      for(let i=-5;i<=5;i++) box(svetla,i*.808,H+8.08,z-3.767,.058,.638,.048);
      for(const s of [-1,1]) for(let i=-2;i<=2;i++) for(let j=0;j<3;j++)
        box(okno,s*W*.632,H+1.36+j*1.83,z+i*1.18,.044,.414,.365);
      tyc(kov,[0,H+8.9,z],[0,H+13.7,z],.085);
      tyc(kov,[-1.95,H+12,z],[1.95,H+12,z],.085);
    }
    return spoj();
  }
  if(veslice) {
    if(!detail) return spoj();
    for(const z of [-.566,-.091,.534]) box(0xc89b6a,0,H+.043,L*z,.65*W,.036,.122);
    for(const s of [-1,1]) {
      const x=.238*s;
      tyc(0xd0a670,[x,H+.1,-.916],[x,H+.1,.913],.028);
      box(0xcaac72,x,H+.1,.966,.061,.021,.229);
      tyc(0x513b2b,[x,H+.1,-1.15],[x,H+.1,-.917],.023);
      for(let j=2;j<8;j++) tyc(0xf3edda,bod(s,tvar[j],6),bod(s,tvar[j+1],6),.033);
    }
  } else if(clunek) {
    // Ohnuté rámy nesou barevnou plachtu. Střídání tmavého dna,
    // laviček a podélných lemů je vidět i při pohledu ze břehu.
    for(const s of [-1,1]) {
      for(const z of [-.334*L,.428*L]) tyc(0x75634e,[s*.77*W,H,z],[s*.73*W,H+1.32,z],.026);
      const oblouk=z=>[[0,H+1.47,z],[s*.51*W,H+1.426,z],[s*.847*W,H+1.33,z],[s*.89*W,H+1.229,z]];
      const platno=[oblouk(-L*.381),oblouk(L*.474)];
      pas(-52,platno); pas(-52,platno,true);
      tyc(svetla,[s*.89*W,H+1.229,-L*.38],[s*.89*W,H+1.229,L*.473],.017);
      if(!detail) continue;
      for(let j=2;j<8;j++) tyc(0xe4b765,bod(s,tvar[j],6),bod(s,tvar[j+1],6),.037);
    }
    if(detail) {
      for(const z of [-.62,-.264,.162,.542,.79]) box(0xc09261,0,H+.072,L*z,.65*W,.044,.142);
      for(let i=0;i<15;i++) {
        const roh=k=>[.201*Math.cos(k*Math.PI/7.5),H+.153,-.62*L+.112*Math.sin(k*Math.PI/7.5)];
        tyc(0xdebd74,roh(i),roh(i+1),.033);
      }
      box(0x32655b,0,H+.248,L*.542,.313,.165,.239);
      for(let i=0;i<3;i++) box(0x6ab5a3,0,H+.168+i*.09,L*.542,.327,.023,.251);
      plech(0x292d32,.186,H+.084,L-.072,.155,.294,.172);
      tyc(tmava,[.184,H-.149,L-.052],[.184,-.251,L+.144],.066);
    }
  } else if(maly) {
    if(!detail) return spoj();
    for(const z of [-.54,.18,.704]) box(drevo,0,H+.072,L*z,.65*W,.066,.169);
    plech(tmava,0,H-.16,L+.12,.175,.369,.171);
    tyc(tmava,[0,H-.26,L+.15],[0,-.224,L+.27],.056);
  } else {
    const z=prace?-.264*L:linkova?-.104*L:trajekt?-.048*L:.054*L;
    const sir=W*(trajekt ? .869:prace ? .69:.614),dl=L*(trajekt ? .693:prace ? .292:.482);
    const pocet=trajekt && !linkova ? 2 : 1,h=linkova?2.19:trajekt?2.45:prace?1.98:plachta ? .66:1.28;
    for(let j=0;j<pocet;j++) {
      const y=H+j*h;
      plech(svetla,0,y+.34*h,z,sir,.353*h,dl);
      plech(okno,0,y+.76*h,z,sir*.959,.19*h,dl*.949);
      plech(svetla,0,y+.958*h,z,sir*1.038,.052*h,dl*.999);
      if(detail) for(const s of [-1,1]) {
        const n=linkova ? 7 : trajekt?12:4;
        for(let i=0;i<n;i++) box(svetla,s*sir*.966,y+.758*h,z+dl*(i/(n-1)-.5)*1.69,.041,.207*h,.05);
        for(const a of [-1,1]) box(svetla,s*.369*sir,y+.761*h,z+a*dl*.947,.042,.217*h,.032);
        box(s<0?0xc84332:0x20945f,s*sir,y+h,z-dl*.684,.047,.057,.085);
      }
    }
    const strop=H+pocet*h;
    if(linkova) {
      // Nízký nástup na zádi, záchranné pásy a společná markýza.
      box(0xe4c268,0,strop-.164,L*.716,.81*W,.058,.178*L);
      for(const s of [-1,1]) {
        tyc(kov,[s*.731*W,H,L*.858],[s*.731*W,strop-.16,L*.858],.038);
        box(0x146f80,s*.873*W,H+.869,z,.021,.131,.633*L);
        if(!detail) continue;
        for(let i=0;i<14;i++) {
          const bod=k=>[s*.91*W,H+1.064+.268*Math.sin(k*Math.PI/7),.346*L+.268*Math.cos(k*Math.PI/7)];
          tyc(i%4 ? 0xf06013 : svetla,bod(i),bod(i+1),.065);
        }
      }
    }
    if(plachta) {
      const z=-L*.113,h=delka*1.176;
      if(detail) plech(0x224867,0,strop+.036,-.32*L,.366,.029,.269);
      if(detail) plech(0x2d4556,0,strop+.038,.306*L,.392,.028,.226);
      tyc(kov,[0,strop,z],[0,h,z],.059);
      tyc(kov,[-W*.768,h*.63,z],[W*.768,h*.63,z],.028);
      tyc(0x134465,[0,H+1.53,z],[0,H+1.53,L*.716],plavba?.064:.133);
      if(plavba) {
        for(const strana of [-1,1]) {
          const pruhy=detail?9:4;
          for(let j=0;j<pruhy;j++) {
            const roh=(a,b)=>{
              const d=(1-a)*b;
              const zacatek=strana>0 ? z+.091 : z-.055;
              const konec=strana>0 ? L*.713 : -L*.94;
              const y=H+(strana>0?1.57:1.04);
              return [.061+.529*(1-a)*Math.sin(Math.PI*b),y+(h-y)*(a*.98),zacatek+(konec-zacatek)*d];
            };
            const radek=k=>[0,.25,.5,.75,1].map(t=>roh(k/pruhy,t));
            const satka=[radek(j),radek(j+1)],barva=j===1?(strana>0?0x2a7098:0xe75d34):0xf8f8e9;
            pas(barva,satka); pas(barva,satka,true);
          }
        }
      }
      if(detail) for(const s of [-1,1]) {
        tyc(kov,[s*W*.919,H,z+.34],[s*.715*W,h*.63,z],.013);
        tyc(kov,[s*.715*W,h*.63,z],[0,h,z],.012);
        tyc(kov,[0,h,z],[0,H*1.074,L*s*.936],.014);
      }
      box(0xe4b248,.042,h-.48,z+.24,.009,.155,.265);
    } else {
      tyc(kov,[0,strop,z],[0,strop+1.72,z],.049);
      tyc(kov,[-.507,strop+.91,z],[.507,strop+.91,z],.042);
      oval(svetla,0,strop+.48,z,.316,.119,.201);
      if(prace||trajekt && !linkova) {
        const d=dl*.62;
        plech(0xdb7323,0,strop+.413,z+d,.36,.484,.459);
        box(tmava,0,strop+.936,z+d,.359,.079,.423);
      }
      if(prace) {
        tyc(0xe6a638,[0,H,L*.48],[0,H+2.55,L*.48],.186);
        tyc(0xe6a638,[0,H+2.45,L*.48],[0,H+3.33,L*.88],.113);
        tyc(tmava,[0,H+3.35,L*.88],[0,H+.566,L*.88],.021);
      }
    }
  }
  return spoj();
}

export function lode(T,scena,data,uspora) {
  const lode=rozmisteniLodi(data);
  if(!lode.length) return;
  const cas={value:0},stopy=lode.some(o=>o.draha) ? vlnky(T,scena,16,cas,true) : null;
  const site=new Map(),m=new T.Object3D(),barva=new T.Color(),okoli=[];
  const limitDetail=uspora?12:28,limitDalky=uspora?82:267;
  const voda=hloubkaVody(data),teren=voda?povrch(data):null;
  for(const typ of new Set(lode.map(o=>o.typ))) for(const detail of [true,false]) {
    const geo=postav(T,typ,detail),mat=new T.MeshPhongMaterial({vertexColors:true,shininess:27,specular:0x121f22});
    const sit=new T.InstancedMesh(geo,mat,detail?limitDetail:limitDalky);
    mat.onBeforeCompile=shader=>{
      shader.vertexShader='attribute float povrchZ;\n'+shader.vertexShader.replace('#include <color_vertex>',
        `#include <color_vertex>
        #ifdef USE_INSTANCING_COLOR
          vColor.rgb=povrchZ==52. ? instanceColor : color;
        #endif`);
    };
    const [,,,,nazev,popis]=typy[typ];
    const puvod=['plavba','rybarska','motorak'].includes(typ) ? 'Pobřeží a okolní zástavbu známe z mapy. Plavidlo i jeho dráhu na volné vodě odhadla hra. Lodní provoz nesledujeme.' :
      typ==='trajekt'||typ==='linkova' ? 'Mapa zaznamenala trasu nebo přístaviště přívozu. Polohu, velikost lodi i dobu plavby odhadla hra.' :
      'Mapa ukazuje molo, přístav nebo kotviště. Druh lodi i místo uvázání odhadla hra. Nemáme údaje o skutečných plavidlech.';
    sit.userData.objev={id:'lod',nazev,popis,puvod};
    sit.name=typ;
    sit.castShadow=detail;
    sit.count=0;
    sit.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scena.add(sit);
    site.set(detail?typ:typ+'Dalka',sit);
  }
  function krok(t,p,led=0) {
    cas.value=t;stopy?.zacni();
    for(const sit of site.values()) sit.count=0;
    okoli.length=0;
    const dosah=uspora?584:1060;
    for(const o of lode) {
      // Zamrzlou vodou se nepluje. V přístavu zůstanou jen velké lodě sevřené ledem.
      if(led>.3 && (o.draha || o.meritko*typy[o.typ][0]<30)) continue;
      if(o.draha) {
        naTrase(o,t);
        if(voda) o.y=teren(o.x,o.z)+voda(o.x,o.z);
      }
      o.dalka=(o.x-p.x)**2+(o.z-p.z)**2+(o.y-p.y)**2;
      if(o.dalka<dosah**2) okoli.push(o);
    }
    okoli.sort((a,b)=>a.dalka-b.dalka);
    for(const o of okoli) {
      const celek=site.get(o.typ), dalka=site.get(o.typ+'Dalka');
      const sit=celek.count<limitDetail && o.dalka<(uspora?72:128)**2 ? celek:dalka;
      if(sit.count>=sit.instanceMatrix.count) continue;
      if(o.draha) stopy.pridejLod(o,t);
      const s=o.faze+t*(1.15+.36*o.odstin);
      const houpe=1-led;
      m.position.set(o.x,o.y+.044*houpe*Math.sin(s),o.z);
      const lehke=o.typ==='plavba', tezke=o.typ==='nakladni'||o.typ==='trajekt';
      m.rotation.set((tezke?.002:.009)*houpe*Math.cos(s),Math.atan2(-o.dx,-o.dz)+.004*houpe*Math.cos(s*.71),
        (tezke?.004:.019)*houpe*Math.sin(s*1.17)+(lehke?.087:0),'YXZ');
      m.scale.setScalar(o.meritko);
      m.updateMatrix();
      sit.setMatrixAt(sit.count,m.matrix);
      const f=o.odstin,bila=o.typ==='plachetnice'||o.typ==='jachta';
      const barvaBoku=o.typ==='pramice' ? (f<.24?0x178891:f<.48?0xd07a27:f<.68?0x206bb2:f<.88?0xb13c2a:0x398143) :
        f<(bila ? .56:.35) ? typy[o.typ][3] : f<.7 ? 0x23415a :
        f<.79 ? 0x6a8c94 : f<.872 ? 0x43858c : f<.936 ? 0xdcd6c1 : 0x963c37;
      sit.setColorAt(sit.count++,barva.setHex(barvaBoku));
    }
    stopy?.hotovo();
    for(const sit of site.values()) {
      sit.visible=sit.count>0;
      if(!sit.visible) continue;
      sit.instanceColor.needsUpdate=sit.instanceMatrix.needsUpdate=true;
      sit.computeBoundingSphere();
    }
  }
  function zrus() {
    stopy?.zrus();
    for(const sit of site.values()) {
      sit.removeFromParent();
      sit.dispose();sit.geometry.dispose();sit.material.dispose();
    }
  }
  return {krok,zrus};
}
