// Velká průčelí sdílejí jediný materiál s jednoduchou vzdálenou sítí.
// Okna vybraných stěn mají skutečné ostění. Souřadnice v metrech podél
// fasády se počítají od prvního rohu, kladná hloubka míří směrem do ulice.
import { omez } from './prostor.js?v=e7a19b01';
import { typ, rozvrh, krajOkna, stredOkna, osazeniSteny } from './ctvrt.js?v=e7a19b01';
import { spodekOkna } from './parapet.js?v=e7a19b01';
import { zed } from './ucel.js?v=e7a19b01';
import { druhPole } from './slepa-pole.js?v=e7a19b01';
import { zacatekBalkonu } from './balkony.js?v=e7a19b01';

// Místní index jen pro volbu hlavního vchodu. Dříve šlo vždy o prvních
// několik desítek cest z dlaždice bez ohledu na vzdálenost domu.
export function ulice(cesty) {
  const pole=new Map();
  const index=(x,z)=>x*256+z;
  for (const r of cesty) {
    if (!(r.len>.1)) continue;
    const x0=Math.floor((Math.min(r.x,r.x+r.dx)-32)/48), x1=Math.floor((Math.max(r.x,r.x+r.dx)+32)/48);
    const z0=Math.floor((Math.min(r.z,r.z+r.dz)-32)/48), z1=Math.floor((Math.max(r.z,r.z+r.dz)+32)/48);
    for (let i=x0;i<=x1;i++) for (let j=z0;j<=z1;j++) {
      const k=index(i,j);
      if (!pole.has(k)) pole.set(k,[]);
      pole.get(k).push(r);
    }
  }
  return (x,z,nx,nz)=>{
    const cast=pole.get(index(Math.floor(x/48),Math.floor(z/48)));
    let nej=1600, odstup=Infinity;
    if (cast) for (const r of cast) {
      const f=omez(((x-r.x)*r.dx+(z-r.z)*r.dz)/(r.len*r.len),0,1);
      const dx=r.x+f*r.dx-x, dz=r.z+f*r.dz-z;
      const dopredu=dx*nx+dz*nz;
      if (dopredu<=0) continue;
      const bokem=dx*nz-dz*nx;
      const cena=dopredu*dopredu+2.6*bokem*bokem+(r.w<3 ? 17 : 0);
      if (cena<nej) { nej=cena; odstup=dopredu-r.w*.5; }
    }
    return {nej,odstup};
  };
}

// Párová okna mají společnou osu mezi pokoji. Obě úrovně podrobnosti
// dostanou shodné členění včetně polohy dveří a vystouplých parapetů.
function poleOken(d,L,modul,foto) {
  const pole=rozvrh(L,modul,foto?.osy);
  if(foto || d.pruceli?.roztec || d.styl<=.57 || pole.n%2 || pole.n<4 || pole.n>10 || pole.m<2.1) return pole;
  if (d.arch===typ.mestsky || d.arch===typ.palac || d.arch===typ.vila || d.arch===typ.radovy || d.arch===typ.bungalov) {
    pole.osy=Array.from({length:pole.n},(_,j)=>(j+(j%2 ? .372 : .628))*pole.m);
  }
  return pole;
}

// Jeden směr vchodů pro celou řadu. Vybíráme jej podle přístupových
// cest i přes hranice vykreslovaných dílů, jednotlivým dveřím pořád
// může bránit terén, pozorování plné stěny nebo sousední stavba.
const pristupy=new WeakMap();
function smerRady(rada,okoli) {
  if(!okoli?.uCesty) return 0;
  if(pristupy.has(rada)) return pristupy.get(rada);
  const {x,z,sx,sz,polovina,roztec,delka}=rada;
  function pristup(strana) {
    let cena=0;
    const n=Math.min(delka,4+delka%2);
    for(let i=0;i<n;i++) {
      const t=(i-(n-1)*.5)*roztec;
      for (let r=1;r<22;r+=2) {
        const d=(r+polovina)*strana;
        if(okoli.uCesty(x+t*sx+sz*d,z+t*sz-sx*d,1.94)) {
          cena+=r<4 ? 56-r : 22-r;
          break;
        }
      }
    }
    return cena;
  }
  const smer=pristup(1)>=pristup(-1) ? 1 : -1;
  pristupy.set(rada,smer);
  return smer;
}

// Je-li v mapě přímo uzel vchodu nebo konec pěšiny, střed nejbližšího
// pole posuneme na něj. Rytmus dalších oken, zvláště těch ze snímku,
// zůstane beze změny. Jedno pole nemůže pojmout dvoje vstupní dveře.
function dvereNaOse(osy,s,delka){
  let j=0;
  for(let k=1;k<osy.n;k++) if(Math.abs(stredOkna(osy,k)-s)<Math.abs(stredOkna(osy,j)-s)) j=k;
  return {sloupec:j,s:omez(s,j ? stredOkna(osy,j-1)+1.15 : .82,
    j+1<osy.n ? stredOkna(osy,j+1)-1.15 : delka-.82)};
}

export function celoDomu(d, zaklad, zFotky, smer, cesta, teren, okoli) {
  const p=d.p;
  let celo=null, minimum=Infinity;
  const moznosti=[];
  if (d.kamen || d.sklenik || d.podchod && d.pruchod?.oblouk!==0 || d.y-d.min<2.6) return;
  if (d.zed && !d.zvoniceVez && ![zed.lod,zed.oblouk,zed.svetlik,zed.terminal,zed.sport].includes(d.zed)) return;
  const pristup=d.rada && smerRady(d.rada,okoli);
  for (let i=0;i<p.length;i++) {
    if(d.pruceli?.plne?.includes(i)) continue;
    if(d.spoje?.includes(i)) continue;
    if(d.zvoniceVez && i!==1) continue;
    const [x,z]=p[i], [a,b]=p[(i+1)%p.length];
    const delka=Math.hypot(a-x,b-z);
    const body=d.vchody?.filter(v=>v.i===i);
    if (delka<(body?.length ? 2.2 : 2.9)) continue;
    const ux=(a-x)/delka, uz=(b-z)/delka;
    if(d.rada && !body?.length && Math.abs(ux*d.rada.sx+uz*d.rada.sz)<.78) continue;
    const nx=uz*smer, nz=-ux*smer;
    const osazeni=osazeniSteny(d,i,zaklad,zFotky);
    const foto=osazeni.foto || (d.pruceli?.hrana===i?d.pruceli:null);
    const osy=poleOken(d,delka,osazeni.modul,foto);
    let sloupec=Math.floor(osy.n*(d.arch===typ.radovy || d.arch===typ.vila ? .25 : .5));
    let s=stredOkna(osy,sloupec);
    let druh,cil,cena=Infinity;
    for(const o of d.obchody || []){
      const u=(o.x-x)*ux+(o.z-z)*uz;
      const t=omez(u,1.3,delka-1.3);
      const r=Math.hypot(x+t*ux-o.x,z+t*uz-o.z)+2*Math.abs(t-u);
      if(r<cena){ druh=o.typ; cil=t; cena=r; }
    }
    const prvky=d.fotosteny?.find(v=>v.hrana===i)?.prvky;
    const dvere=!d.vchody?.length && prvky?.find(o=>o.typ==='dvere' && o.jistota>=.51);
    const vybrane=body?.find(v=>v.typ==='main') || body?.[0] || (dvere?{typ:'foto',s:dvere.x}:null);
    const dalsi=[];
    if(vybrane || cil!=null && delka>4){
      const prvni=dvereNaOse(osy,vybrane?.s ?? cil,delka);
      sloupec=prvni.sloupec;
      if(vybrane){
        s=prvni.s;
        // Neměníme rozdělení hlavního průčelí kvůli neověřené provozovně.
        if(osy.n<=52){
          osy.osy ||= Array.from({length:osy.n},(_,k)=>(k+.5)*osy.m);
          osy.osy[sloupec]=s;
          for(const v of body||[]){
            if(v===vybrane || dalsi.length>=5) continue;
            const q=dvereNaOse(osy,v.s,delka);
            if(q.sloupec===sloupec || dalsi.some(p=>p.sloupec===q.sloupec)) continue;
            const X=x+ux*q.s,Z=z+uz*q.s,zem=teren(X,Z);
            if(d.y-zem<2.52 || okoli?.strecha?.(X+nx*.65,Z+nz*.65)>zem+.41) continue;
            osy.osy[q.sloupec]=q.s;
            dalsi.push({...q,zem});
          }
        }
      } else s=stredOkna(osy,sloupec);
    }
    // Dveře nemohou být ve vratech garáže. Doložený vchod má přednost, jinak se posune na nejbližší volnou osu.
    const g=d.vrataGaraze;
    if(g?.i===i && Math.abs(s-g.s)<g.w/2+.95){
      let k=-1;
      if(!vybrane) for(let j=0;j<osy.n;j++){
        const t=stredOkna(osy,j);
        if(Math.abs(t-g.s)>=g.w/2+.95 && t>=.78 && delka-t>=.78 && (k<0 || Math.abs(t-s)<Math.abs(stredOkna(osy,k)-s))) k=j;
      }
      if(k<0) d.vrataGaraze=undefined;
      else { sloupec=k; s=stredOkna(osy,k); }
    }
    if (s<.78 || delka-s<.78) continue;
    const x0=x+ux*s, z0=z+uz*s;
    if(d.pruchod){
      const o=d.pruchod;
      const otvory=o.dalsi?[o,...o.dalsi]:[o];
      const zasah=(X,Z)=>otvory.some(o=>Math.abs((X-o.x)*o.nx+(Z-o.z)*o.nz)<o.r+1.21);
      if(zasah(x0,z0)) continue;
      for(let j=dalsi.length-1;j>=0;j--){
        if(zasah(x+ux*dalsi[j].s,z+uz*dalsi[j].s)) dalsi.splice(j,1);
      }
    }
    const zem=teren(x0,z0);
    if (d.y-zem<2.47) continue;
    let {nej,odstup}=cesta(x0,z0,nx,nz);
    // Střed blízké komunikace může patřit do sousedního čtverce.
    if (odstup>12 && okoli?.uCesty) for (const t of [2.4,5.7,9.3]) {
      if (!okoli.uCesty(x0+nx*t,z0+nz*t,.54)) continue;
      nej=t*t; odstup=Math.max(.35,t-2.7); break;
    }
    const odvraceny=pristup && (nx*d.rada.sz-nz*d.rada.sx)*pristup<0;
    // Směr celé řady má přednost před cestou, která zrovna spadla do
    // stejného vykreslovacího dílu. Konkrétní průčelí ze snímku vyhrává.
    const priorita=vybrane ? vybrane.typ==='main' ? 27000 : vybrane.typ==='cesta' ? 7200 : 17000 : 0;
    const blizkost=druh ? Math.min(1400,cena*cena*2) : 0;
    const vaha=nej+blizkost-Math.min(delka,24)*1.8-(foto ? 3600 : 0)+(odvraceny ? 1680 : 0)-priorita;
    if(vaha>=minimum && !vybrane && !d.obchody && !d.ulicniObchody && ![typ.bytovy,typ.letovisko,typ.novy,typ.prosty].includes(d.arch)) continue;
    if (okoli?.strecha?.(x0+nx*.65,z0+nz*.65)>zem+.41) continue;
    if (Math.abs(teren(x0+ux,z0+uz)-teren(x0-ux,z0-uz))>.51) continue;
    const q={i,x,z,nx,nz,ux,uz,x0,z0,zem,s,sloupec,osy,odstup,delka,osazeni,dalsi,
      vstup:vybrane?.typ,dvere,druh,vyloha:cil,cena:nej+blizkost-Math.min(delka,24)*1.8};
    moznosti.push(q);
    if(vaha<minimum){ minimum=vaha; celo=q; }
  }
  if(!celo) return;
  if(d.obchody?.length){
    const vyloha=moznosti.reduce((a,b)=>a.cena<b.cena ? a : b);
    vyloha.prodej=true;
  } else celo.prodej=d.prodejna;
  if(d.ulicniObchody) for(const q of moznosti) if(q.odstup<7 && q.delka>3.3) q.prodej=true;
  celo.vedlejsi=moznosti.filter(q=>q!==celo && (q.vstup || q.prodej)).slice(0,4);
  if(([typ.bytovy,typ.letovisko,typ.novy].includes(d.arch) || d.arch===typ.prosty && d.styl<.38) && !d.sportovniHala){
    // U bytových bloků hledejme otevřenou dlouhou stěnu. Přednost má
    // strana mimo vstupní schodiště a bez stěny souseda hned za zábradlím.
    let nej=-Infinity;
    for(const q of moznosti){
      if(q.delka<6.9 || q.osy.n<2 || q.osazeni.patra<2) continue;
      const skore=Math.min(48,q.delka)+Math.min(11,q.odstup)-(q.vstup ? 7 : 0)-
        6*(q.nx*celo.nx+q.nz*celo.nz);
      if(skore<=nej) continue;
      nej=skore;
      celo.lodzie=q===celo ? {...q} : q;
    }
  }
  return celo;
}

// Korekce ve svislé ose. Hledáme souvislé přiřazení řad k podlažím.
// Výška římsy a pata domu zůstanou stejné. Hranice mezi sousedními
// řadami se smí posunout pouze do mezery mezi skutečnými otvory.
export function mezeRad({foto,krok,patra,vyska,arch},obchod){
  if(!foto?.rady?.length || patra>54 || arch===typ.hala)return;
  const posun=new Map(),pasma=new Map(),moznosti=[];
  for(const a of foto.rady)for(let j=Math.max(0,Math.floor(a.y/krok)-1);j<Math.min(patra,Math.floor(a.y/krok)+2);j++){
    const chyba=Math.abs(a.y/krok-j-.5);
    if(chyba>.62 || !j && obchod || a.y>patra*krok-.51)continue;
    moznosti.push({a,j,chyba:chyba-.035*a.pocet});
  }
  const pouzite=new Set();
  for(const {a,j} of moznosti.sort((a,b)=>a.chyba-b.chyba)){
    if(pasma.has(j)||pouzite.has(a))continue;
    pasma.set(j,a);pouzite.add(a);
  }
  const mez=j=>{
    const u=pasma.get(j-1),v=pasma.get(j);
    if(u && v)return (u.y+.5*u.vyska+v.y-.5*v.vyska)*.5;
    return j*krok;
  };
  const pul=(j,a)=>Math.min(a.vyska*.5,a.y-mez(j)-.16,mez(j+1)-a.y-.16);
  // Vyřazená řada už nesmí táhnout sousední římsu před parapet
  // neopraveného patra. Po vyřazení znovu prověříme oba sousedy.
  for(let zmena=true;zmena;){
    zmena=false;
    for(const [j,a] of pasma)if(pul(j,a)<Math.max(.32,.31*a.vyska)){
      pasma.delete(j);zmena=true;
    }
  }
  for(const [j,a] of pasma){
    const od=mez(j),doK=mez(j+1);
    const sirka=pul(j,a);
    const spodek=j+(.96-vyska)*.56,vrsek=spodek+vyska;
    posun.set(j,od-j*krok);
    posun.set(spodek,a.y-sirka-spodek*krok);
    posun.set(vrsek,a.y+sirka-vrsek*krok);
    posun.set(j+1,doK-(j+1)*krok);
  }
  if(posun.size){
    if(foto.rady.some(r=>r.sirky))posun.pasma=pasma;
    return posun;
  }
}

// Mezi středy polí měkký přechod. Mimo fotografovanou část stěny
// postupně navazuje vlastní tón domu, bez opakování textury přes roh.
function odstinKresby(k,t,h){
  const {od,doK,vyska,n,m,jas}=k;
  const mix=omez(Math.min(t-od,doK-t,h,vyska-h)*1.25,0,1);
  if(!mix)return 1;
  const x=omez(n*(t-od)/(doK-od)-.5,0,n-1),y=omez(m*h/vyska-.5,0,m-1);
  const a=Math.min(n-2,Math.floor(x)),b=Math.min(m-2,Math.floor(y));
  const u=x-a,v=y-b,i=a+b*n;
  return 1+mix*((1-v)*((1-u)*jas[i]+u*jas[i+1])+v*((1-u)*jas[i+n]+u*jas[i+n+1]))/138;
}

// U samostatného sálu vkládáme do pláště pouze konkrétní otvory
// ověřené na jeho stěně. Další sloupce nebo obytná patra se nedopočítají.
export function vyplneSalu(d,f,v,bod,c){
  if(!v.osy.length || !v.roztec || !v.rady.length || !(v.sirka>0))return false;
  const {x,z,ux,uz,delka:L}=f;
  const zaklad=d.y-d.vyska;
  const okno=18*1024+469;
  // Parametry odpovídají šířce .71 a výšce .21+6/11 v materiálu okna.
  const pul=.355,vyska=.21+6/11,spodek=(.96-vyska)*.56;
  const v0=520+64*(5+8*6)+1;
  function pas(l,r,a,b,u=-1,w=-1,v=0,t=0){
    if(r<=l || b<=a)return;
    const barva=f.sokl!=null && b<=zaklad+2.9?f.sokl:c;
    const roh=(s,h,i,j)=>bod(x+s*ux,h,z+s*uz,barva,i,j,(.69+.31*(h-d.min)/(d.y-d.min))*
      (v.kresba?odstinKresby(v.kresba,s,h-zaklad):1));
    roh(l,a,u,v);roh(l,b,u,t);roh(r,b,w,t);
    roh(r,b,w,t);roh(r,a,w,v);roh(l,a,u,v);
  }
  let posledni=d.min;
  for(const a of v.rady){
    const otvory=a.osy;
    if(!otvory || otvory.length<2)continue;
    const h=zaklad+a.y,ve=a.vyska*.5;
    const dolni=h-ve-.092,horni=h+ve+.092;
    if(horni>d.y || dolni<posledni)continue;
    pas(0,L,posledni,dolni);
    let od=0;
    for(let i=0;i<otvory.length;i++){
      const s=otvory[i],r=Math.min((a.sirky?.[i]??v.roztec*v.sirka)*.5,s-.22,L-s-.22,
        ((otvory[i+1]??Infinity)-s)*.5-.14,(s-(otvory[i-1]??-Infinity))*.5-.14);
      if(r<.26)continue;
      const l=s-r-.11,b=s+r+.11;
      pas(od,l,dolni,horni);
      const u=okno+i+.5,pu=pul*(1+.11/r),pv=.092*vyska/(2*ve);
      pas(l,b,dolni,horni,u-pu,u+pu,v0+spodek-pv,v0+spodek+vyska+pv);
      od=b;
    }
    pas(od,L,dolni,horni);
    posledni=horni;
  }
  if(posledni===d.min)return false;
  pas(0,L,posledni,d.y);
  return true;
}

// Rozdělení zdi na pole oken.
export const poleSteny=(d,{delka,hlavni},osazeni,foto)=>
  hlavni ? poleOken(d,delka,osazeni.modul,foto) : rozvrh(delka,osazeni.modul,foto?.osy);

// Přední stěna, základní geometrie a UV. U po sobě jdoucích modulů
// zůstává jediná souvislá plocha, každé ostění přidá jen vlastní čtyři boky.
export function stena(d, i, hrana, osazeni, c, bod, rozpocet, cast) {
  const {y,styl}=d;
  const p=cast?.p || d.p, min=cast?.min ?? d.min;
  const dvur=cast?.dvur;
  const [x,z]=p[i], [a,b]=p[(i+1)%p.length];
  const delka=Math.hypot(a-x,b-z);
  const {arch,posun,patra,krok,sirka,vyska}=osazeni;
  const foto=!dvur && (osazeni.foto || (d.pruceli?.hrana===i?d.pruceli:null));
  const osy=hrana?.osy || poleSteny(d,{delka,hlavni:cast?.hlavni},osazeni,foto);
  const n=osy.n;
  // U obsahuje typ a obchodní přízemí. V přenáší parametry skel a podlaží.
  const obchod=cast?.obchod ?? !!d.prodejna;
  // Běžné pole končí nejpozději na 192 + 275. Zbývající úsek
  // před další 512 proto může nést změřenou stěnu bez ztráty přesnosti.
  const seed=Math.floor((d.stylSekce??styl)*137)+i*17;
  const kresba=!dvur && cast?.kresba;
  const snimek=osazeni.foto || kresba || cast?.sokl!=null;
  // Volné kódy 28 až 31 pro strukturu povrchu. Výslovný materiál
  // v mapě má přednost před hrubým odhadem z fotografie.
  const latka=kresba?.latka;
  const struktura=({hruby:28,vodorovny:29,svisly:30}[kresba?.druh]??typ.omitka);
  const povrch=!obchod && !d.material && kresba && !d.zed && arch!==typ.chram ?
    ({cihla:typ.cihla,kamen:typ.zdeny,sklo:typ.sklo,omitka:struktura,plech:31}[latka]??
      (arch===typ.omitka?struktura:arch)):arch;
  // Kde okno chybí nebo je malé, losuje číslo pole (slepa-pole.js). Nad dveřmi bývá balkon,
  // celý jejich sloupec proto posuneme na místo s běžnými okny. Platí to i pro vzdálenou síť.
  const pole=snimek ? 0 : cast?.pole || 0;
  let zacatek=snimek && n<=40 ? 469+seed%(42-n) : seed%193;
  if(pole && cast.sloupec!=null) for(let t=0;t<48 && zacatek+t+n<468;t++){
    let volny=true;
    for(let j=1;j<Math.min(patra,6);j++) if(druhPole(zacatek+t+cast.sloupec,j,pole)) volny=false;
    if(volny){ zacatek+=t; break; }
  }
  if(cast?.balkon) zacatek=zacatekBalkonu(cast.balkon,zacatek);
  const u0=512*(2*povrch+Number(obchod))+zacatek;
  // Tři volné kódy jsou vyhrazeny výlohám v jediném spodním pásu.
  // Ponecháme přesnost UV i materiál oken bytů v dalších patrech.
  const druhProvozu=druh=>druh==='jidlo' ? 25 : druh==='knihy' ? 27 : 26;
  // V přízemí s výlohou znamenají tatáž čísla provozovnu, ne druh domu.
  const obchodArch=obchod && cast?.druh ? druhProvozu(cast.druh) : obchod && arch>=typ.novy ? 26 : arch;
  const v0=patra-(y-min)/krok;
  const vstup=hrana?.sloupec;
  const ux=(a-x)/delka, uz=(b-z)/delka;
  // Jedna provozovna v přízemí dlouhého bloku nepřepíše desítky dalších
  // polí fasády. V sousedních výlohách mohou být různé typy provozoven.
  let druhy;
  if(obchodArch!==arch && arch!==typ.obchod && delka>15 && d.obchody?.length){
    druhy=new Uint8Array(n);
    const cile=d.obchody.map(o=>({s:omez((o.x-x)*ux+(o.z-z)*uz,1,delka-1),
      vzd:Math.abs((o.x-x)*uz-(o.z-z)*ux),typ:druhProvozu(o.typ)}));
    for(let j=0;j<n;j++){
      const s=stredOkna(osy,j);
      let cena=Infinity;
      for(const q of cile){
        const r=Math.abs(s-q.s),c=r+q.vzd*.23;
        if(r>Math.max(5.5,osy.m*1.6) || c>=cena) continue;
        druhy[j]=q.typ;
        cena=c;
      }
    }
  }
  const rezy=cast?.vyrezy;
  const skryte=rezy || cast?.vylohy || cast?.teren && n<=80 ? new Uint8Array(n) : null;
  if(skryte) {
    const mez=obchod ? .19 : omez(spodekOkna(arch,vyska,krok,true)+.12,.27,.5);
    const zem=y-krok*(patra-mez);
    for(let j=0;j<n;j++) {
      const t=stredOkna(osy,j);
      if(cast.teren?.(x+ux*t,z+uz*t)>zem ||
        cast.vylohy?.some(o=>Math.abs(t-o.x)<o.sirka*.5+osy.m*.21) ||
        rezy?.some(o=>t+osy.m*.41>o.od && t-osy.m*.41<o.doK)) skryte[j]=1;
    }
  }
  const zavreno=j=>j===vstup || hrana?.dalsi?.some(v=>v.sloupec===j) || !!skryte?.[j];
  const hloubka=arch===typ.sklo ? .066 : [typ.mestsky,typ.cihla,typ.palac,typ.tovarna].includes(arch) ? .185 : arch===typ.novy ? .145 : .118;
  function vrchol(t,h,u,v,jas,hl,odstin) {
    const souX=hl ? x+ux*t-hrana.nx*hl : x+ux*t;
    const souZ=hl ? z+uz*t-hrana.nz*hl : z+uz*t;
    if(kresba)jas*=odstinKresby(kresba,t,h-y+d.vyska);
    bod(souX,h,souZ,odstin,u0+u,posun+v,dvur ? jas*.76 : jas);
  }
  const zmeny=osazeni.foto && v0<=.01 && !rezy && !d.podchod && n<=40 ?
    mezeRad(osazeni,obchod) : null;
  const uroven=v=>y+(v-patra)*krok+(zmeny?.get(v)||0);
  function pas(l,r,u,v,dole,nahore,hl=0,hotovo=false) {
    if (nahore<=dole+.00001 || r-l<.00001) return;
    if(zmeny || cast?.sokl!=null){
      // Rozdělení plochy ve změřených výškách zaručí shodný parapet
      // v dálce i na vystouplém ostění. Ostatní patra se neposunou.
      if(dole<1 && nahore>1 && cast?.sokl!=null){
        pas(l,r,u,v,dole,1,hl,hotovo);
        pas(l,r,u,v,1,nahore,hl,hotovo);
        return;
      }
      if(zmeny)for(const h of zmeny.keys())if(h>dole+.00001 && h<nahore-.00001){
        pas(l,r,u,v,dole,h,hl,hotovo);
        pas(l,r,u,v,h,nahore,hl,hotovo);
        return;
      }
    }
    const otvor=rezy?.find(o=>dole<o.strop && r>o.od && l<o.doK);
    if(otvor){
      const t=Math.max(l,otvor.od), k=Math.min(r,otvor.doK);
      const a=u+(v-u)*(t-l)/(r-l), b=u+(v-u)*(k-l)/(r-l);
      if(t>l) pas(l,t,u,a,dole,nahore,hl,hotovo);
      if(otvor.strop<nahore) pas(t,k,a,b,otvor.strop,nahore,hl,hotovo);
      if(k<r) pas(k,r,b,v,dole,nahore,hl,hotovo);
      return;
    }
    // Stejný příznak vyhradí modul přízemí zárubni i zemnímu náspu.
    // Sloučíme sousední pole beze změny v jediném pruhu stěny.
    if (!hotovo && dole<1 && (vstup!=null || skryte || druhy)) {
      let zavrit=zavreno(Math.floor(u));
      for (let j=Math.floor(u)+1;j<v;j++) {
        const dalsi=zavreno(j);
        if (dalsi===zavrit && (!druhy || druhy[j]===druhy[j-1])) continue;
        const t=l+(r-l)*(j-u)/(v-u), posun=zavrit ? 32768 : 0;
        pas(l,t,u+posun,j+posun,dole,nahore,hl,true);
        l=t; u=j; zavrit=dalsi;
      }
      if(zavrit) { u+=32768; v+=32768; }
    }
    if(obchodArch!==arch && dole<1){
      if(nahore>1){
        pas(l,r,u,v,1,nahore,hl,true);
        nahore=1;
      }
      const druh=druhy ? druhy[Math.floor(u)%32768] : obchodArch;
      const posun=druh ? (druh-arch)*1024 : -512;
      u+=posun; v+=posun;
    }
    const lo=uroven(dole), hi=uroven(nahore);
    const j0=.69+.31*omez((lo-min)/(y-min),0,1), j1=.69+.31*omez((hi-min)/(y-min),0,1);
    const odstin=nahore<=1 && cast?.sokl!=null?cast.sokl:c;
    vrchol(l,lo,u,dole,j0,hl,odstin); vrchol(l,hi,u,nahore,j1,hl,odstin); vrchol(r,hi,v,nahore,j1,hl,odstin);
    vrchol(r,hi,v,nahore,j1,hl,odstin); vrchol(r,lo,v,dole,j0,hl,odstin); vrchol(l,lo,u,dole,j0,hl,odstin);
  }
  function mezeOkna(k,s,j,pul){
    const a=krajOkna(osy,k),b=krajOkna(osy,k+1);
    const rada=zmeny?.pasma?.get(j);
    const sirka=rada?.sirky?.[rada.osy.indexOf(s)];
    if(sirka){
      const r=Math.min(sirka*.5,s-a-.05,b-s-.05);
      if(r>.2)return [s-r,s+r];
    }
    return [s-(s-a)*2*pul,s+(b-s)*2*pul];
  }
  function souvisle(dole,nahore) {
    // Směrem do dálky odpadne výklenek, nikoli poloha a šířka okna.
    if(zmeny?.pasma && osy.osy)for(const [j,rada] of zmeny.pasma){
      if(!rada.sirky)continue;
      const spodek=j+(.96-vyska)*.56,vrsek=spodek+vyska;
      if(spodek<dole-.00001 || vrsek>nahore+.00001)continue;
      if(spodek>dole+.00001)souvisle(dole,spodek);
      let kraj=0,u=0;
      for(let k=0;k<n;k++){
        const s=stredOkna(osy,k),pul=sirka*.5;
        const [l,r]=mezeOkna(k,s,j,pul);
        pas(kraj,l,u,k+.5-pul,spodek,vrsek);
        pas(l,r,k+.5-pul,k+.5+pul,spodek,vrsek);
        kraj=r;u=k+.5+pul;
      }
      pas(kraj,delka,u,n,spodek,vrsek);
      if(vrsek<nahore-.00001)souvisle(vrsek,nahore);
      return;
    }
    if(kresba && !zmeny){
      // Dlouhá zeď může mít vzorky jen na malém úseku. Řežeme pouze
      // uvnitř tohoto výřezu a pouze v pásu, který právě vykreslujeme.
      const {od,doK,vyska,n:sloupce,m}=kresba;
      const xs=[0];
      if(!osy.osy)for(let i=0;i<sloupce;i++){
        const x=od+(doK-od)*(i+.5)/sloupce;
        if(x>0 && x<delka)xs.push(x);
      }
      xs.push(delka);
      const ys=[dole];
      for(let i=0;i<m;i++){
        const h=patra+(vyska*(i+.5)/m-d.vyska)/krok;
        if(h>dole+.00001 && h<nahore-.00001)ys.push(h);
      }
      ys.push(nahore);
      const pocet=osy.osy?n:xs.length-1;
      for(let i=0;i<ys.length-1;i++)for(let j=0;j<pocet;j++){
        const a=ys[i],b=ys[i+1];
        if(osy.osy){
          const s=stredOkna(osy,j);
          pas(krajOkna(osy,j),s,j,j+.5,a,b);pas(s,krajOkna(osy,j+1),j+.5,j+1,a,b);
        }else pas(xs[j],xs[j+1],n*xs[j]/delka,n*xs[j+1]/delka,a,b);
      }
      return;
    }
    if (!osy.osy) { pas(0,delka,0,n,dole,nahore); return; }
    for (let j=0;j<n;j++) {
      const l=krajOkna(osy,j), s=stredOkna(osy,j), r=krajOkna(osy,j+1);
      pas(l,s,j,j+.5,dole,nahore); pas(s,r,j+.5,j+1,dole,nahore);
    }
  }
  if (druhy || !hrana || !rozpocet || !rozpocet.osteni || d.hospodarska || arch===typ.chram ||
      n>22 || delka<3 || patra>48 || v0>.2) {
    souvisle(v0,patra);
    return;
  }
  // Nad přízemím leží okna až za balkonem, ostění v rovině průčelí by viselo ve vzduchu.
  const pocet=Math.min(patra,cast?.balkon ? 1 : 6,Math.floor(rozpocet.osteni/n));
  if (!pocet) { souvisle(v0,patra); return; }
  rozpocet.osteni-=pocet*n;
  function bok(l,r,v,w,jas) {
    const a=uroven(v), b=uroven(w);
    const j=jas*.48;
    function bodZdi(s,h,hl,k) {
      bod(x+ux*s-hrana.nx*hl,h,z+uz*s-hrana.nz*hl,c,-1,0,k);
    }
    bodZdi(l,a,0,jas); bodZdi(r,b,0,jas); bodZdi(l,a,hloubka,j);
    bodZdi(l,a,hloubka,j); bodZdi(r,b,0,jas); bodZdi(r,b,hloubka,j);
  }
  let posledni=v0;
  for (let j=0;j<pocet;j++) {
    const vyloha=j===0 && obchod;
    const pul=vyloha ? .409 : sirka*.5;
    const spodek=j+(vyloha ? .105 : spodekOkna(arch,vyska,krok,j===0));
    const vrsek=j+(vyloha ? .79 : spodekOkna(arch,vyska,krok)+vyska);
    if (spodek<=posledni || vrsek>=j+.99) continue;
    souvisle(posledni,spodek);
    posledni=vrsek;
    let kraj=0, puvod=0;
    for (let k=0;k<n;k++) {
      const s=stredOkna(osy,k);
      const [l,r]=mezeOkna(k,s,j,pul);
      const u=k+.5-pul, v=k+.5+pul;
      pas(kraj,l,puvod,u,spodek,vrsek);
      if (j===0 && zavreno(k) || pole && !vyloha && druhPole(zacatek+k,j,pole)) {
        pas(l,r,u,v,spodek,vrsek);
        kraj=r; puvod=v;
        continue;
      }
      if (osy.osy) {
        pas(l,s,u,k+.5,spodek,vrsek,hloubka); pas(s,r,k+.5,v,spodek,vrsek,hloubka);
      } else pas(l,r,u,v,spodek,vrsek,hloubka);
      bok(l,l,spodek,vrsek,.72); bok(r,r,spodek,vrsek,.72);
      bok(l,r,spodek,spodek,1.05); bok(l,r,vrsek,vrsek,.53);
      kraj=r; puvod=v;
    }
    pas(kraj,delka,puvod,n,spodek,vrsek);
  }
  souvisle(posledni,patra);
}
