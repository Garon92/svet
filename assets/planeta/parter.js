// Viditelné podrobnosti přízemí, lodžií a předzahrádek. Vše v metrech podél
// vybraného průčelí. Nula výšky je terén pod dveřmi. Dekorativní prvky
// nemění půdorys budovy ani nepřidávají neviditelnou překážku chodci.
import { typ, krajOkna, stredOkna } from './ctvrt.js?v=c975edf9';
import { znak } from './sloh.js?v=c975edf9';
import { vstupProdejny } from './obchodni-dum.js?v=c975edf9';
import { dvereDomu, kodDveri, KRIDLO, PRKENNE, OTEVRENE } from './dvere.js?v=c975edf9';
import { svepomoc } from './slepa-pole.js?v=c975edf9';

const plachty=[0x287a68,0x993923,0xd18d37,0x304364,0x712e39,0x257285];
const dvere=[0x814827,0x184741,0x682f26,0x3e4d59,0x775135];
const kvetiny=[0xb33132,0xdd9664,0xa54a5a,0xdab545];
const zelene=[0x597832,0x57784b,0x396654,0x446135];

// Balkony s plným zděným parapetem místo kovového zábradlí, podíl v procentech (odhad).
const plnyParapet=Object.fromEntries(('JPN75 KOR45 TWN60 CHN50 HKG70 MAC60 IND45 PAK50 BGD35 NPL40 LKA40 IDN30 PHL35 VNM30 THA30 MYS40 KHM30 MMR35 EGY55 JOR50 SYR60 LBN40 '+
  'IRQ60 IRN35 MAR50 DZA60 TUN50 LBY60 TUR35 GRC35 CYP40 ISR60 PSX55 SAU60 ARE45 YEM50 BRA45 MEX40 GTM35 HND35 COL35 ECU40 PER40 BOL40 VEN40 NGA45 GHA40 KEN40 '+
  'UGA40 TZA40 ETH35 COD45 AGO45 MOZ40 SEN45 CIV45 CMR45 ESP30 PRT30 ITA18').split(' ').map(v=>[v.slice(0,3),v.slice(3)/100]));

// Ověřené balkony i výlohy patří na konkrétní stranu domu. Není nutné,
// aby na ní byl i hlavní vchod nebo aby u domu byl známý obchod.
export function prvkySteny(d,f,prvky,bod,barva,teren,okoli,rozpocet,vchod){
  const {x,z,ux,uz,nx,nz,delka:L}=f;
  const kov=barva(0x444b4c),deska=barva(0xd8d4c8);
  const roh=([t,h,r],c,u,v,jas)=>bod(x+ux*t+nx*r,h,z+uz*t+nz*r,c,u,v,jas);
  function plocha(c,a,b,e,g,jas=1,znak=-1){
    const u=znak===-22?-.2:0;
    roh(a,c,znak+u,0,jas);roh(b,c,znak+u,1,jas);roh(e,c,znak-u,1,jas);
    roh(e,c,znak-u,1,jas);roh(g,c,znak-u,0,jas);roh(a,c,znak+u,0,jas);
    rozpocet.vyzdoba-=2;
  }
  for(const p of prvky){
    if(p.jistota<.47 || rozpocet.vyzdoba<20)continue;
    const l=p.x-.5*p.sirka,r=p.x+.5*p.sirka;
    if(l<.04 || r>L-.04)continue;
    const a=teren(x+ux*l,z+uz*l),b=teren(x+ux*r,z+uz*r);
    if(p.typ==='balkon'){
      const h=d.y-d.vyska+p.y,R=p.hloubka,H=h+p.vyska;
      if(h<Math.max(a,b)+2.36 || H>d.y-.35 ||
        [l,p.x,r].some(t=>okoli?.strecha?.(x+ux*t+nx*R,z+uz*t+nz*R)>h-.2))continue;
      plocha(deska,[l,h-.16,R],[l,h,R],[r,h,R],[r,h-.16,R]);
      plocha(deska,[l,h,R],[l,h,0],[r,h,0],[r,h,R]);
      plocha(deska,[l,h-.16,0],[l,h-.16,R],[r,h-.16,R],[r,h-.16,0],.49);
      plocha(kov,[l,h,R],[l,H,R],[r,H,R],[r,h,R],.87,-8);
      plocha(kov,[l,H-.06,R],[l,H,R],[r,H,R],[r,H-.06,R]);
      for(const t of [l,r]){
        plocha(deska,[t,h-.16,0],[t,h,0],[t,h,R],[t,h-.16,R],.88);
        plocha(kov,[t,h,0],[t,H,0],[t,H,R],[t,h,R],.74,-8);
      }
    }else if(p.typ==='vyloha'){
      if(Math.abs(a-b)>.39 || vchod && [vchod,...(vchod.dalsi||[])].some(o=>o.s>=l-.8 && o.s<=r+.8))continue;
      const h=Math.max(a,b)+.12,H=Math.min(d.y-.21,h+p.vyska-.12);
      if(H-h<1.7)continue;
      plocha(kov,[l,h,.066],[l,H,.066],[r,H,.066],[r,h,.066]);
      const c=barva(p.odstin??0x51616d);
      plocha(c,[l+.07,h+.08,.079],[l+.07,H-.08,.079],[r-.07,H-.08,.079],[r-.07,h+.08,.079],1,-22);
      (f.vylohy??=[]).push(p);
    }
  }
}

export function prizemi(d,celo,profil,bod,barva,teren,okoli,rozpocet,omitka,vedlejsi=false) {
  const {x,z,ux,uz,nx,nz,s,sloupec,osy,odstup,delka:L,zem,osazeni}=celo;
  const {arch:a,krok,patra}=osazeni;
  const v=d.y-zem, h=v-krok*(patra-1);
  const styl=d.styl, prodej=celo.prodej ?? (!d.obchody && d.prodejna);
  const sport=d.sportovniHala;
  const kostel=a===typ.chram, historicky=a===typ.mestsky || a===typ.radovy || a===typ.palac || kostel;
  const letni=a===typ.veranda || a===typ.letovisko || a===typ.okenice || a===typ.bungalov;
  const vchodSklo=sport || d.moderni || a===typ.sklo || prodej || a===typ.bytovy || a===typ.novy || a===typ.kancelare || a===typ.skola;
  const teple=a===typ.hlineny || profil.pas==='sucho';
  const rimsa=barva(kostel ? 0xf3dbba : teple ? 0xd1a073 : 0xf6ebd0);
  const kov=barva(historicky ? 0x2c3634 : 0x3c474a);
  const sokl=barva(teple ? 0xa57a58 : 0x877967);
  const drevo=barva(dvere[Math.floor(styl*dvere.length)]);
  const rostlina=barva(zelene[Math.floor(styl*4)]);
  const plachta=barva(prodej && celo.druh==='jidlo' ? 0x9e3f2a :
    prodej && celo.druh==='knihy' ? 0x1d6659 : plachty[Math.floor(styl*plachty.length)]);
  const bodNaZdi=(t,y,r,c,u,v,jas)=>bod(x+ux*t+nx*r,zem+y,z+uz*t+nz*r,c,u,v,jas);
  // Dva trojúhelníky. Krajní dvojice rovnoběžných hran může mít různý odstup,
  // proto stejnou funkcí modelujeme zeď, vodorovnou desku i šikmou stříšku.
  function deska(c,l,r,dole,nahore,bliz,dal,jas=1,znak=-1) {
    if (r-l<.012 || rozpocet.vyzdoba<2) return;
    rozpocet.vyzdoba-=2;
    const vzor=znak<=-18;
    const roh=(t,y,k,u,v)=>bodNaZdi(t,y,k,c,vzor ? znak+(u-.5)*.4 : znak,vzor ? v : t,jas);
    roh(l,dole,bliz,0,0); roh(l,nahore,dal,0,1); roh(r,nahore,dal,1,1);
    roh(r,nahore,dal,1,1); roh(r,dole,bliz,1,0); roh(l,dole,bliz,0,0);
  }
  function bok(c,t,y,b,r,u,jas=.69,znak=-1) {
    if (rozpocet.vyzdoba<2) return;
    rozpocet.vyzdoba-=2;
    const roh=(h,k)=>bodNaZdi(t,h,k,c,znak,k,jas);
    roh(y,r); roh(y,u); roh(b,r); roh(b,r); roh(y,u); roh(b,u);
  }
  function kvadr(c,l,r,y,b,k,dal,jas=1) {
    deska(c,l,r,y,b,dal,dal,jas);
    deska(c,l,r,b,b,k,dal,jas);
    bok(c,l,y,b,k,dal,jas*.82);
    bok(c,r,y,b,k,dal,jas*.82);
  }
  function lista(c,l,r,y,b,dal) {
    deska(c,l,r,y,b,dal,dal,.92);
    deska(c,l,r,b,b,-.01,dal,1.08);
    deska(c,l,r,y,y,-.01,dal,.49);
  }
  function volno(t,r,chodnik=false) {
    if (!okoli) return false;
    const X=x+ux*t+nx*r, Z=z+uz*t+nz*r;
    const h=teren(X,Z);
    if (!Number.isFinite(h) || h<.12 || Math.abs(h-zem)>.21) return false;
    if (okoli.uCesty?.(X,Z,chodnik ? 1.94 : .22) || okoli.strecha?.(X,Z)>h+.1) return false;
    const povrch=okoli.typ?.(X,Z);
    return povrch!==80 && povrch!==81 && povrch!==101 && povrch!==102;
  }

  // Vchod patří mezi krajní osy vybraného modulu i při nepravidelné fasádě.
  if(d.obchodniDum && !d.pruchod)return vstupProdejny(d,celo,barva,{deska,kvadr,lista},vedlejsi);
  const polovina=Math.min(s-krajOkna(osy,sloupec),krajOkna(osy,sloupec+1)-s);
  // Dveře podle země (dvere.js). Změřené z fotky a reprezentační vchody mají svoje.
  const stat=profil.stat || profil.odhadJizdy, dv=celo.dvere ? null : dvereDomu(d,profil,!!prodej);
  const sirka=Math.min(polovina*.81,celo.dvere?celo.dvere.sirka*.5:kostel ? 1.34 : d.kulna && dv ? dv.pul : a===typ.hala ? 2.19 : dv?.pul ?? (vchodSklo ? 1.06 : .685));
  const strop=Math.min(v-.22,Math.max(2.12,h-.23),celo.dvere?.vyska??dv?.vyska??(kostel ? 4.31 : sport ? 2.85 : a===typ.hala ? 3.65 : vchodSklo ? 2.61 : 2.34));
  const ploche=dv && dv.druh!==KRIDLO, ven=Math.min(s,L-s,sirka+(ploche ? .07 : dv ? .12 : .19));
  const ram=dv?.druh===PRKENNE ? barva(0x4b3423) : dv?.druh===KRIDLO ? barva(historicky || dv.los<.7 ? 0xe9e5da : dv.barva) :
    ploche && dv.barva!=null ? barva(dv.barva) : historicky ? rimsa : a===typ.hlineny ? sokl : vchodSklo ? kov : drevo;
  const plech=!dv && (!prodej && !sport && a===typ.hala || d.hospodarska);
  const material=plech ? -23 : kostel ? -24 : dv ? -21 : vchodSklo ? -22 : -21;
  deska(ram,s-ven,s+ven,-.22,strop+(ploche ? .06 : .09),.045,.045,.91);
  const vypln=celo.dvere?.odstin!=null?barva(celo.dvere.odstin):plech ? sokl : dv?.barva!=null ? barva(dv.barva) : vchodSklo ? kov : drevo;
  // Druh a rozměr dveří jede ve vedlejším údaji vrcholů, který dveře jinak nevyužijí.
  const kridlo=(l,r,y,b,k)=>{ if(dv) okoli?.dvere?.(...kodDveri(dv,(r-l)/2,b-y)); deska(dv ? vypln : l===s-sirka ? vypln : kov,l,r,y,b,k,k,1,material); okoli?.dvere?.(0,0); };
  kridlo(s-sirka,s+sirka,dv ? -.03 : -.087,strop,.064);
  // Další vchody na téže straně mají vlastní výšku prahu i osu.
  for(const q of celo.dalsi || []){
    const y=q.zem-zem, t=q.s, k=Math.min(1.02,(t-krajOkna(osy,q.sloupec))*.84,
      (krajOkna(osy,q.sloupec+1)-t)*.84);
    if(k<.43 || rozpocet.vyzdoba<8) continue;
    const vrch=Math.min(y+2.35,v-.15);
    deska(ram,t-k-.1,t+k+.1,y-.2,vrch+.09,.045,.045);
    kridlo(t-k,t+k,y-.09,vrch,.066);
    deska(rimsa,t-k-.19,t+k+.19,vrch+.12,vrch+.11,.0,.76);
    deska(kov,t-k-.19,t+k+.19,vrch,vrch+.11,.76,.76);
  }
  if(vedlejsi){
    const k=Math.min(s-.09,L-s-.09,prodej ? 3.4 : 1.24);
    deska(prodej ? plachta : rimsa,s-k,s+k,strop+.22,strop+.07,.01,.81);
    deska(prodej ? plachta : kov,s-k,s+k,strop-.09,strop+.07,.81,.81);
    return;
  }
  if (rozpocet.vyzdoba<16) return;
  if(dv?.druh===PRKENNE) kvadr(ram,Math.max(0,s-ven-.12),Math.min(L,s+ven+.12),strop+.01,strop+.15,0,.085,.9);
  if(!ploche) lista(ram,s-ven,s+ven,strop-.055,strop+.12,dv ? .13 : .201);
  if(!dv) for (const strana of [-1,1]) {
    const t=s+strana*(sirka+.08);
    bok(ram,t,-.06,strop,.051,.157);
    deska(ram,t-.082,t+.082,-.08,strop,.157,.157,.9);
  }
  if (plech || d.hospodarska) return;
  const chude=svepomoc(stat);
  if(!kostel && !prodej && !sport && a!==typ.hlineny && chude<.7 && ven+.32<L-s && rozpocet.vyzdoba>30){
    // Malý zvonkový panel na zárubni. Bez nápisů a čísel skutečných bytů.
    const t=s+ven+.127;
    const rada=a===typ.bytovy || patra>3;
    deska(kov,t-.086,t+.086,1.05,rada?1.49:1.28,.071,.071,.88);
    for(let i=0;i<(rada?4:1);i++){
      const y=1.09+i*.067;
      deska(rimsa,t-.054,t+.011,y,y+.036,.083,.083,.78);
      deska(barva(0x9abdb9),t+.027,t+.059,y,y+.031,.083,.083);
    }
    if(strop>1.92 && odstup>1.1){
      deska(rimsa,t-.09,t+.09,strop-.25,strop-.127,.085,.085,.9,-10);
      lista(kov,t-.127,t+.127,strop-.117,strop-.063,.133);
    }
  }
  if(sport){
    // Široké prosklené zádveří a vyložená stříška místo vrat skladu.
    const W=Math.min(5.2,s-.1,L-s-.1), y=Math.min(v-.16,strop+.29);
    const R=odstup<1.6 ? .74 : 1.87;
    const modra=barva(0x235a72);
    for(const k of [-1,1]){
      const t=s+k*W, u=s+k*ven;
      deska(kov,Math.min(u,t),Math.max(u,t),.12,strop,.038,.038,.91,-22);
    }
    deska(kov,s-W,s+W,y-.16,y-.16,0,R,.66);
    deska(modra,s-W,s+W,y,y,0,R);
    deska(modra,s-W,s+W,y-.16,y,R,R);
    for(const t of [s-W,s+W]) bok(modra,t,y-.16,y,0,R);
    return;
  }
  if (historicky && h>2.9) {
    const m=Math.min(ven+.17,s,L-s);
    lista(rimsa,s-m,s+m,strop+.12,strop+.202,.275);
    if (kostel) {
      // Vytažená supraporta s klenákem.
      kvadr(rimsa,s-.154,s+.154,strop-.14,strop+.29,.04,.32);
    }
  }
  if (rozpocet.vyzdoba<12 || kostel) return;
  const bezpecnaHloubka=odstup<.48 ? .34 : odstup<1.6 ? .61 : 1.04;
  const veranda=a===typ.veranda || a===typ.letovisko || a===typ.posuvne || a===typ.pavlac || a===typ.bungalov;
  const stineni=(prodej || letni || teple && (a!==typ.hlineny && stat!=='USA' || styl*11%1<.2) || a===typ.vila || a===typ.drevo || a===typ.zdeny) &&
    v>2.88 && strop<Math.min(v-.25,3.2);
  if (stineni && (prodej || patra===1 || !veranda)) {
    const presah=bezpecnaHloubka;
    const W=prodej ? Math.min(L*.5-.09,d.obchody && a!==typ.obchod ? 5.4 : 7.5) : Math.min(s-.045,L-s-.045,ven+.52);
    const stred=prodej ? Math.max(W+.08,Math.min(L-W-.08,celo.vyloha ?? s)) : s;
    const barvaStrechy=prodej ? plachta : barva(a===typ.drevo ? 0x474f53 : teple ? 0x876448 : 0x984d36);
    const y=Math.min(v-.4,strop+.083);
    const t=prodej ? -9 : -25;
    deska(barvaStrechy,stred-W,stred+W,y+.278,y,-.01,presah,1,t);
    deska(barvaStrechy,stred-W,stred+W,y-.164,y,presah,presah,.84,t);
    for (const strana of [-1,1]) {
      const t=stred+strana*(W-.127);
      deska(kov,t-.037,t+.037,y-.39,y-.044,.04,presah,.64);
    }
    if (prodej) {
      const m=Math.min(11,osy.n);
      for (let j=1;j<m;j++) {
        const t=krajOkna(osy,j);
        if(t<stred-W || t>stred+W) continue;
        deska(kov,t-.044,t+.044,0,y,.045,.045,.71);
      }
    }
  }

  if(d.moderni && v>5.2 && L>8 && !prodej && !osy.osy){
    // Prosklené přízemí administrativních budov. Pilíře vycházejí
    // z mezer mezi okny, hlavice končí pod vyloženou deskou.
    const W=Math.min(.325,.098*osy.m);
    const Y=Math.min(h,v-.68);
    if(Y>2.42){
      lista(rimsa,0,L,Y-.12,Y+.18,.84);
      for(let j=1;j<osy.n && rozpocet.vyzdoba>=18;j++){
        const t=krajOkna(osy,j);
        kvadr(rimsa,t-W,t+W,-.41,Y-.124,.014,.491,.86);
        deska(sokl,t-W,t+W,-.17,.445,.527,.527,.76);
      }
    }
  }
  // Hliněný dům má z ploché střechy dřevěné chrliče, v Novém Mexiku z ní trčí konce trámů.
  if (a===typ.hlineny && L>3 && v>2.4 && stat!=='YEM' && !d.stit) {
    const tramy=stat==='USA', roztec=tramy ? .95 : 4.6, n=Math.floor((L-1)/roztec), c=barva(tramy ? 0x6d4a2f : 0x5b4331);
    const y=v-(tramy ? .72 : .5), w=tramy ? .085 : .06, delkaTramu=tramy ? .34 : .62;
    for(let i=0;i<=n && rozpocet.vyzdoba>20;i++) {
      const t=(L-n*roztec)/2+i*roztec;
      kvadr(c,t-w,t+w,y-w,y+w,delkaTramu,delkaTramu,.9);
      deska(c,t-w,t+w,y+w,y+w,0,delkaTramu,1.05); deska(c,t-w,t+w,y-w,y-w,0,delkaTramu,.5);
      bok(c,t-w,y-w,y+w,0,delkaTramu,.75); bok(c,t+w,y-w,y+w,0,delkaTramu,.75);
    }
  }
  if (v>3 && L>4.8 && (historicky || teple && a!==typ.hlineny && styl*7%1<.4 || a===typ.drevo)) {
    const material=teple ? sokl : rimsa;
    lista(material,0,L,v-.34,v-.191,.243);
    if (h>2.66 && h<v-.45) lista(material,0,L,h-.111,h+.047,.197);
    if (historicky && v>5.3) {
      const pilastry=a===typ.palac && !osy.osy && osy.n<=9 ? osy.n : 1;
      for (let j=0;j<=pilastry && rozpocet.vyzdoba>16;j++) {
        const t=.245+(L-.49)*j/pilastry;
        const sloup=d.sloh==='klasicismus' && pilastry>1 && h<v*.73;
        const w=sloup?.245:.167;
        kvadr(material,t-w,t+w,sloup?h:.02,v-.301,.003,sloup?.525:.186,.91);
        if(sloup){
          kvadr(material,t-.339,t+.339,h,h+.44,.003,.647,.96);
          kvadr(material,t-.364,t+.364,v-.845,v-.321,.003,.671,.99);
          continue;
        }
        deska(material,t-w-.043,t+w+.043,.0,.58,.213,.213,.79);
        deska(material,t-w-.067,t+w+.067,v-.683,v-.301,.219,.219,1.07);
      }
    }
  }
  // Vyložená ostění a překlady jsou zřetelné hlavně při chůzi podél zdi.
  // Pásy nepřidáváme na úzká okna, balkony či tam, kde by překryly vstup.
  const statek=a===typ.statek;
  if (statek || a===typ.zdeny || a===typ.veranda || a===typ.vila) {
    for (const t of [.151,L-.151]) {
      const c=statek ? rimsa : a===typ.zdeny ? sokl : omitka;
      kvadr(c,t-.123,t+.123,-.12,v-.148,-.02,.087);
      deska(c,t-.15,t+.15,.02,.57,.104,.104,.72);
    }
    if (statek) lista(rimsa,0,L,v-.273,v-.137,.23);
  }
  if (!osazeni.foto && (historicky || statek || a===typ.okenice) && L>4.8 && osy.n<=12 && rozpocet.vyzdoba>30) {
    const horni=patra>1 && !statek;
    const zaklad=horni ? h : h-krok;
    const parapet=zaklad+krok*(.96-osazeni.vyska)*.56;
    const nadprazi=parapet+krok*osazeni.vyska;
    if (parapet>.18 && nadprazi<v-.12) {
      for (let j=0;j<osy.n && rozpocet.vyzdoba>18;j++) {
        if (!horni && (j===sloupec || prodej)) continue;
        const t=stredOkna(osy,j), pul=Math.min(t-krajOkna(osy,j),krajOkna(osy,j+1)-t);
        const w=Math.min(pul-.038,pul*osazeni.sirka+.21);
        lista(rimsa,t-w,t+w,parapet-.106,parapet-.024,.157);
        const y=nadprazi+.076;
        if (y<v-.31) {
          lista(rimsa,t-w,t+w,y,y+.095,.183);
          if ((a===typ.palac || a===typ.mestsky && styl>.21) && y<v-.47) {
            // Mělký trojúhelný fronton nad oknem reprezentačního patra.
            const vrchol=y+.265+Math.min(.11,w*.076);
            function roh(t,y,r,j=1) { bodNaZdi(t,y,r,rimsa,-1,0,j); }
            roh(t-w,y+.095,.123,.79); roh(t,vrchol,.123); roh(t+w,y+.095,.123,.79);
            for (const k of [-1,1]) {
              roh(t,vrchol,.003); roh(t,vrchol,.193); roh(t+k*w,y+.095,.003);
              roh(t+k*w,y+.095,.003); roh(t,vrchol,.193); roh(t+k*w,y+.095,.193);
            }
            rozpocet.vyzdoba-=5;
          }
        }
      }
    }
  }
  // Svod je úzký hranol se světlým okrajem a tmavšími objímkami.
  // Na hliněném domě ani v poušti svody nejsou.
  if (!kostel && (!d.rada || d.spoje?.length===1) && L>6 && styl>.16+.6*(profil.raz?.prach || 0) && a!==typ.hlineny && v>2.9 && rozpocet.vyzdoba>20) {
    const t=styl<.56 ? .462 : L-.462;
    const svod=historicky ? barva(0x73634f) : barva(0x68706d);
    kvadr(svod,t-.047,t+.047,.16,v-.115,.047,.18,.88);
    deska(svod,t-.051,t-.019,.16,v-.097,.186,.186,1.43);
    for(let i=0;i<Math.min(patra,4);i++) {
      const y=.63+i*krok;
      if (y<v-.26) deska(kov,t-.061,t+.061,y,y+.049,.193,.193);
    }
  }
  // Závěsný vývěsní štít nese pouze ornament. Hra z něj neodvozuje jméno
  // ani typ konkrétní provozovny. Pod ním zůstává volná výška průchodu.
  if (prodej && h>3.32 && L>5 && odstup>1.2 && rozpocet.vyzdoba>9) {
    const t=styl>.5 ? .278 : L-.278, y=Math.min(h-.166,3.54);
    bok(kov,t,y-.067,y,.02,1.24,.94);
    bok(kov,t,y-.21,y,.41,.453,.94);
    bok(kov,t,y-.21,y,1.105,1.146,.94);
    function roh(u,w) {
      bodNaZdi(t,y-.21-w*.54,.367+.821*u,plachta,-28+(u-.5)*.4,1-w,.94);
    }
    roh(0,0); roh(1,0); roh(1,1);
    roh(0,0); roh(1,1); roh(0,1);
    rozpocet.vyzdoba-=2;
  }
  if (kostel || rozpocet.vyzdoba<16) return;

  // Balkony mají boční zábradlí a stín pod deskou. U opakujících se
  // lodžií pokračuje parapet podél několika oken, u městských domů jen
  // před střední osou. Ve svahu musí zůstat průchozí prostor nad chodníkem.
  const francouzsky=a===typ.mestsky || a===typ.okenice || a===typ.palac;
  const panel=[typ.bytovy,typ.letovisko,typ.novy,typ.prosty].includes(a);
  const zFotky=i=>d.fotosteny?.some(v=>v.hrana===i && v.prvky?.some(p=>p.typ==='balkon' && p.jistota>=.47));
  if(celo.lodzie && !zFotky(celo.lodzie.i) && (d.rada || a===typ.bytovy || a===typ.novy || !d.obchody)){
    lodzieBytu(d,celo.lodzie,bod,teren,okoli,rozpocet,omitka,kov,rimsa);
  }
  // Pařížské domy mají průběžný balkon ve druhém a v předposledním patře,
  // španělské a argentinské malý balkon s mříží u každého okna.
  if((d.znaky&znak.zabradli) && francouzsky && patra>2 && L>3.9 && !zFotky(celo.i)){
    const R=Math.min(.68,bezpecnaHloubka);
    const balkonek=(l,r,y)=>{
      deska(rimsa,l,r,y-.15,y-.15,0,R,.5);
      deska(rimsa,l,r,y-.15,y,R,R,.92);
      deska(rimsa,l,r,y,y,0,R);
      deska(kov,l,r,y,y+.94,R,R,.8,-8);
      deska(kov,l,r,y+.93,y+.99,R,R,.75);
      for(const t of [l,r]){ bok(rimsa,t,y-.15,y,0,R,.8); bok(kov,t,y,y+.94,0,R,.75,-8); }
    };
    const prah=j=>h+(j-1)*krok+krok*(.96-osazeni.vyska)*.56-.07;
    if(['FRA','MCO','BEL'].includes(profil.stat)){
      for(const j of new Set([2,patra>5 ? patra-2 : patra-1])) if(j<patra && prah(j)>2.7 && rozpocet.vyzdoba>30) balkonek(.21,L-.21,prah(j));
    } else for(let j=1;j<Math.min(patra,7);j++) for(let i=0;i<Math.min(osy.n,12);i++){
      if(rozpocet.vyzdoba<30 || prah(j)<2.7) break;
      const t=stredOkna(osy,i), w=Math.min(t-krajOkna(osy,i),krajOkna(osy,i+1)-t)*osazeni.sirka+.22;
      balkonek(Math.max(.05,t-w),Math.min(L-.05,t+w),prah(j));
    }
    return;
  }
  const balkon=!panel && (veranda || a===typ.okenice || a===typ.palac || (a===typ.mestsky && styl>.32) ||
    (a===typ.omitka && styl>.72));
  if (balkon && patra>1 && L>3.9 && rozpocet.vyzdoba>=28 && !zFotky(celo.i)) {
    const W=veranda ? Math.min(L*.46,9.) : Math.min(osy.m*.6,2.1,s-.145,L-s-.145);
    const stred=veranda ? L*.5 : Math.max(W+.08,Math.min(L-W-.08,s));
    const l=stred-W, r=stred+W, R=bezpecnaHloubka*(francouzsky ? .71 : 1);
    const desky=rimsa;
    const plne=styl*29%1<(plnyParapet[stat] ?? .06), zabradli=plne ? omitka : letni && styl>.47 ? drevo : kov, vzor=plne ? -1 : -8;
    const sloupky=veranda && a!==typ.posuvne && L<15.2;
    const pocet=Math.min(patra,francouzsky ? 3 : d.rada ? 15 : 7);
    const lodzie=d.rada && styl>.21;
    for (let j=1;j<pocet && rozpocet.vyzdoba>22;j++) {
      const y=h+(j-1)*krok;
      if (y<2.63 || y>v-1.6) continue;
      lista(desky,l,r,y-.182,y,R);
      bok(desky,l,y-.182,y,0,R); bok(desky,r,y-.182,y,0,R);
      deska(zabradli,l,r,y+.927,y+1.008,R,R,.78);
      deska(zabradli,l,r,y,y+.928,R,R,plne ? .95 : .8,vzor);
      for (const t of [l,r]) {
        const hrana=lodzie ? Math.min(y+krok,v-.13) : y+1;
        if(lodzie) bok(desky,t,y,hrana,0,R,.54);
        else bok(zabradli,t,y,y+.938,0,R,.77,vzor);
        deska(lodzie ? rimsa : zabradli,t-.046,t+.046,y,hrana,R,R,.87);
      }
      if(lodzie && j===pocet-1) lista(desky,l,r,Math.min(y+krok,v-.13)-.14,Math.min(y+krok,v-.13),R);
      if (sloupky) {
        const y0=y-krok<.4 ? .02 : y-krok;
        const n=Math.max(2,Math.round((r-l)/3.7));
        for (let i=0;i<=n;i++) {
          const t=l+.113+(r-l-.226)*i/n;
          const dole=y0<1 && !volno(t,R-.09) ? y : y0;
          if (dole<y-.21) kvadr(rimsa,t-.093,t+.093,dole,y-.181,R-.16,R-.008,.91);
          if(j===patra-1 && v>y+1.91 && rozpocet.vyzdoba>15)
            kvadr(rimsa,t-.078,t+.078,y+.81,v-.34,R-.16,R-.008,.88);
        }
        if(j===patra-1 && v>y+1.91 && rozpocet.vyzdoba>9){
          deska(rimsa,l,r,v-.232,v-.392,.035,R+.148,.83);
          deska(rimsa,l,r,v-.53,v-.39,R+.148,R+.148,.89);
        }
      }
      const zelena=d.pruceli?.zelena ?? (teple ? .08 : letni ? .32 : .19);
      if (zelena>.09 && ((d.stylSekce??styl)+j*.319)%1<zelena+.29) {
        const t=l+.31, u=Math.min(l+1.19,r-.18);
        deska(plachta,t,u,y+.59,y+.818,R+.047,R+.047,.82);
        deska(rostlina,t-.078,u+.078,y+.779,y+1.094,R+.064,R+.064,.94,-18);
        deska(barva(kvetiny[j%4]),t+.045,u-.05,y+.875,y+.96,R+.078,R+.078,1,-19);
      }
    }
  }
  if (d.bezPlotu || d.predzahradka || rozpocet.vyzdoba<30 || prodej || patra>3 || d.bytovy || d.hospodarska ||
      panel || d.sportovniHala || a===typ.hala || odstup<3.36 || L<5.4 || !okoli ||
      a===typ.posuvne && d.styl<.5 || d.pruceli?.zelena===0) return;
  const zadni=Math.min(3.5,odstup-2.15);
  // Pásy po obou stranách branky. U zdi, napříč chodníkem, nad vodou ani
  // ve zlomu svahu zahradu nedoplňujeme. Uprostřed zůstává cesta ke dveřím.
  for (const strana of [-1,1]) {
    const l=strana<0 ? Math.max(.23,s-5.8) : s+1.18;
    const r=strana<0 ? s-1.18 : Math.min(s+5.8,L-.23);
    if (r-l<1.26 || !Number.isFinite(odstup)) continue;
    const roztec=Math.ceil((r-l)/.79);
    let prazdne=true;
    for (let j=0;j<=roztec;j++) for (const k of [.45,zadni*.61,zadni]) {
      if (!volno(l+(r-l)*j/roztec,k,true)) prazdne=false;
    }
    if (!prazdne) continue;
    const R=zadni-.05;
    if(okoli.typ && !teple && !(d.pruceli?.zelena>.09)){
      const X=x+ux*(l+r)/2,Z=z+uz*(l+r)/2;
      if(![.5,R].some(t=>[10,20,30,41].includes(okoli.typ(X+nx*t,Z+nz*t))))continue;
    }
    const podezdivka=teple || a===typ.hlineny || a===typ.veranda;
    const vyska=podezdivka ? .78 : .33;
    kvadr(podezdivka ? omitka : sokl,l,r,-.26,vyska,R-.16,R,.88);
    deska(rimsa,l-.023,r+.023,vyska-.03,vyska+.06,R+.03,R+.03,.92);
    for (const t of [l+.12,r-.12]) kvadr(sokl,t-.116,t+.116,-.15,1.07,R-.21,R+.046);
    if (!podezdivka) {
      deska(drevo,l+.12,r-.12,.324,.922,R-.034,R-.034,.91,-20);
      deska(drevo,l+.12,r-.12,.663,.71,R-.07,R-.07,.82);
    }
    if (!teple || d.pruceli?.zelena>.15) {
      const vyska=.92+.44*styl;
      const t=R-.31;
      deska(rostlina,l+.09,r-.09,.02,vyska,t,t,.92,-18);
      deska(rostlina,l+.09,r-.09,vyska,vyska-.06,t,t-.41,1.12,-18);
      bok(rostlina,l+.09,.06,vyska,t-.41,t);
      bok(rostlina,r-.09,.06,vyska,t-.41,t);
    }
  }
}

// Samostatné sloupce lodžií podle okenních os. U vyrovnaných sekcí se
// jejich rytmus opakuje u každého bytu nezávisle na poloze schodiště.
function lodzieBytu(d,q,bod,teren,okoli,rozpocet,omitka,kov,rimsa){
  const {x,z,ux,uz,nx,nz,osy,odstup,osazeni}=q;
  const {patra,krok}=osazeni;
  const spodek=d.y-patra*krok,R=odstup<.63 ? .55 : 1.16;
  const pocet=Math.min(5,Math.max(1,Math.floor(osy.n/3)));
  const sloupy=[];
  for(let i=0;i<pocet;i++){
    const j=Math.floor((i+.5)*osy.n/pocet);
    const s=stredOkna(osy,j);
    const l=Math.max(.31,s-1.96,krajOkna(osy,j)-.37);
    const r=Math.min(q.delka-.31,s+1.96,krajOkna(osy,j+1)+.37);
    if(r-l<1.54) continue;
    let zem=-Infinity;
    for(const t of [l,s,r]){
      const X=x+ux*t+nx*R,Z=z+uz*t+nz*R;
      zem=Math.max(zem,teren(X,Z),okoli?.strecha?.(X,Z) ?? -Infinity);
    }
    if(zem<d.y-3) sloupy.push({l,r,zem});
  }
  const boky=d.arch===typ.bytovy && d.styl>.23;
  function deska(l,r,y,h,u,v,c,jas,material=-1){
    const a=(t,k,Y)=>bod(x+ux*t+nx*k,Y,z+uz*t+nz*k,c,material,t+k,jas);
    a(l,u,y); a(l,v,h); a(r,v,h);
    a(r,v,h); a(r,u,y); a(l,u,y);
    rozpocet.vyzdoba-=2;
  }
  function bok(t,y,h){
    const a=(k,Y)=>bod(x+ux*t+nx*k,Y,z+uz*t+nz*k,boky ? omitka : kov,boky ? -1 : -8,k,.74);
    a(0,y); a(R,h); a(0,h); a(0,y); a(R,y); a(R,h);
    rozpocet.vyzdoba-=2;
  }
  for(let j=1;j<Math.min(patra,17);j++){
    const y=spodek+j*krok;
    for(const {l,r,zem} of sloupy){
      if(rozpocet.vyzdoba<26) return;
      if(y-zem<2.61 || y>d.y-1.6) continue;
      deska(l,r,y-.15,y-.15,0,R,omitka,.51);
      deska(l,r,y-.15,y,R,R,rimsa,.89);
      deska(l,r,y,y,0,R,omitka,1);
      deska(l,r,y,y+.65,R,R,omitka,.83);
      deska(l,r,y+.65,y+.97,R,R,kov,.8,-8);
      deska(l,r,y+.97,y+1.03,R,R,kov,.98);
      if((j*.399+d.styl+l*.183)%1>.73 && rozpocet.vyzdoba>34){
        // Květináč na vnitřní straně parapetu, stejná hloubka jako zábradlí.
        deska(l+.13,l+.88,y+.69,y+.917,R-.088,R-.088,kov,.91);
        deska(l+.095,l+.964,y+.839,y+1.186,R-.081,R-.081,omitka,.79,-18);
      }
      const h=boky ? Math.min(y+krok,d.y-.12) : y+1.03;
      bok(l,y,h); bok(r,y,h);
      if(boky && j===patra-1){
        deska(l,r,h-.13,h-.13,0,R,omitka,.66);
        deska(l,r,h-.13,h,R,R,rimsa,.91);
        deska(l,r,h,h,0,R,omitka,1);
      }
    }
  }
}
