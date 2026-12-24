import { flotila } from './zivot-flotila.js?v=2d26f6f2';

// Jednotkou je metr, příď vozu směřuje k −Z. Tytéž rozměry řídí
// geometrii kol, polohu na svahu, odstup za autem i vůli v parkovacím místě.
//              délka šířka výška poloměr rozvor začátek a konec skel (díl délky od středu)
export const vozy={
  male:  [3.69,1.68,1.486,.301,2.38,-.314,-.166,.315,.435],
  sedan: [4.57,1.81,1.445,.332,2.72,-.285,-.108,.173,.345],
  kombi: [4.65,1.84,1.525,.329,2.77,-.272,-.128,.344,.442],
  suv:   [4.38,1.87,1.679,.365,2.66,-.294,-.142,.272,.405],
  mpv:   [4.67,1.81,1.838,.325,2.911,-.355,-.22,.366,.438],
  kupe:  [4.36,1.839,1.334,.344,2.64,-.248,-.07,.124,.382],
  pickup:[5.04,1.927,1.826,.394,3.04,-.235,-.116,.104,.129],
  mikro: [3.39,1.59,1.735,.283,2.411,-.36,-.251,.362,.436],
  klasik:[4.29,1.733,1.434,.305,2.471,-.276,-.144,.176,.282],
  fastback:[4.69,1.89,1.462,.351,2.839,-.328,-.116,.116,.414],
  minibus:[4.94,1.927,2.105,.361,3.136,-.384,-.27,.372,.444],
};
const lak=-5,sklo=-7,kov=0x9ca7ac,plast=0x181e24,guma=0x202126,mat=0x35434a,bila=0xf5f2e8;

// Herní váhy siluet, nikoli statistika registrací. Velikost ulice,
// použití pro zásobování a hustota zástavby působí i uvnitř zemí.
// Skupiny se překrývají, neomezují výběr na jediný druh vozidla.
const pracovni=new Set(['USA','CAN','AUS','NZL','MEX','ARG','ZAF','THA']);
const maleVozy=new Set(['JPN','KOR','ITA','FRA','ESP','PRT','GRC','GBR','IND','PAK','IDN','BRA']);
const kombiky=new Set(['CZE','SVK','POL','DEU','AUT','CHE','SWE','FIN','NOR','DNK','NLD','BEL','HUN']);
const viceMist=new Set(['JPN','IDN','MYS','PHL','THA','IND','PAK','KEN','UGA','ZAF','GHA','TZA','NGA']);
const dveKola=new Set(['VNM','IDN','THA','TWN','KHM','MYS','PHL','MMR','LAO','IND','LKA','NPL','UGA','RWA','BEN','BFA']);
const triKola=new Set(['IND','LKA','BGD','PAK','NPL','THA','KHM','PHL','IDN','MMR','KEN','TZA','UGA','NGA','ETH','PER']);
const minibusy=new Set(['KEN','TZA','UGA','GHA','NGA','ZAF','EGY','PER','BOL','PHL','PAK','MEX','IDN','TUR','RWA','ETH']);

// Počty registrací za stát určují jen výběr pásma. Věk uvnitř pásma,
// vazba na karoserii a vazba mezi stářím a motorem jsou model.
export function puvodVozu(oblast) {
  const d=flotila[oblast?.stat];
  if(!d) return 'Stáří a pohon tu hra odhaduje bez místních statistik.';
  const polozky=d[0] ? 'věk a pohon' : d[1]!=null ? 'pohon' : 'podíl elektromobilů';
  return 'Pro '+polozky+' používáme upravené podíly za stát (Eurostat 2024). Ostatní údaje jsou odhad.';
}
const zaklad=[1090,2480,4850,8730];
export function vlastnostiVozu(oblast,znak,uzitkovy=false) {
  // U dodávky nebo speciálního vozu nepoužíváme registr osobních aut.
  const udaje=!uzitkovy && flotila[oblast?.stat];
  const [vek,nafta,elektro]=udaje||[];
  const [a,b,c,d]=vek||zaklad;
  const e=d??(c+.611*(10000-c));
  const usporadani=(znak*1801.73)%1*10000;
  const stari=Math.floor(usporadani<a ? 2*usporadani/a :
    usporadani<b ? 2+3*(usporadani-a)/(b-a) :
    usporadani<c ? 5+5*(usporadani-b)/(c-b) :
    usporadani<e ? 10+10*(usporadani-c)/(e-c) :
    20+14*(1-Math.sqrt((10000-usporadani)/(10000-e))));
  const p=elektro??(uzitkovy?91:322), u=znak*727.113%1;
  // Čistě elektrický pohon se losuje mezi mladšími auty. U ostatních
  // se dopočítá poměr nafty, aby seděly obě samostatné statistiky.
  const el=usporadani<c ? p/c:0;
  const diesel=(nafta??(uzitkovy ? 7540 : pracovni.has(oblast?.stat) ? 1350 : 2740))/(10000-p);
  const motor=u<el ? 'elektro' : u<el+(1-el)*diesel ? 'nafta' : 'benzin';
  return {stari,motor};
}

// Pro podvozek a motor se používá stejný rozvor a poloměr jako v modelu.
const hmotnosti={mikro:894,male:1085,klasik:1040,sedan:1450,kombi:1530,kupe:1460,
  suv:1680,fastback:1630,pickup:2040,mpv:1640,minibus:2080,dodavka:2020,terenni:1940};
export function hmotnostVozu(druh,motor,stari,znak) {
  return Math.round(hmotnosti[druh]*(.955+.094*(znak*149.3%1)-.0023*Math.min(stari,23))+
    (motor==='elektro'?241:motor==='nafta'?59:0));
}
export function vozidloUlice(oblast,w,ruch,trida,znak) {
  const stat=oblast?.stat||oblast?.odhadJizdy;
  const dalnice=trida==='motorway'||trida==='trunk';
  const teplo=['tropy','sucho','savana','more'].includes(oblast?.pas);
  const rozvoz=trida==='service'||trida==='minor'||trida==='tertiary';
  const skutr=dveKola.has(stat) ? .266+.206*ruch : teplo ? .121+.191*ruch : .027+.061*ruch;
  const kratkeSpoje=['IND','LKA','BGD','PAK','KHM','PHL','NPL'].includes(stat);
  if(!dalnice && triKola.has(stat) && znak<(w<8 ? .22:.105)*(kratkeSpoje?1:.443)) return 'riksa';
  if(!dalnice && znak>1-skutr) return 'skutr';
  const sluzby=rozvoz ? .142 : dalnice ? .05 : .103;
  if(znak>.435 && znak<.435+sluzby && w>=5.92) return 'dodavka';
  if(w>=5.6 && ruch<.245 && znak>.334 && znak<.427) return 'terenni';
  return 'auto';
}
export function vyberVozu(oblast,w,ruch,znak,stoji,stari=11,motor='benzin') {
  const stat=oblast?.stat||oblast?.odhadJizdy;
  const mesto=ruch>.56, sirsi=w>=8.25, uzke=w<6;
  const kraj=(!mesto && !uzke && ['step','savana','sucho','hory'].includes(oblast?.pas)) || (sirsi && !mesto);
  const velke=pracovni.has(stat), male=maleVozy.has(stat);
  // Dlouhý pick-up i s nárazníky přesahuje délku běžného stání.
  const vahy=[
    ['pickup',stoji ? 0 : (kraj ? 18 : uzke ? 1 : 4)*(velke ? 2.8 : 1)],
    ['klasik',stari<20 ? 0 : stari<24 ? 15 : 67],
    ['fastback',stari>9 ? 0 : motor==='elektro'?76:stari<5?22:8],
    ['mikro',stat==='JPN' ? 59 : uzke && !velke ? 15 : male ? 9 : velke ? .5 : 3],
    ['minibus',stoji || uzke ? 0 : (minibusy.has(stat) ? 18 : 3)*(mesto ? 1.21:.66)],
    ['male',(uzke ? 47 : mesto ? 32 : kraj ? 9 : 20)*(male ? 1.59 : velke ? .49 : 1)],
    ['sedan',32],
    ['kombi',kombiky.has(stat) ? 29 : velke ? 4 : 11],
    ['kupe',uzke ? 2 : 5],
    ['mpv',viceMist.has(stat) ? 23 : 8],
    ['suv',(kraj ? 33 : uzke ? 15 : 23)*(velke ? 1.88 : 1)*(stari<7 ? 1.38 : stari>17 ? .51 : 1)],
  ];
  let cil=znak*vahy.reduce((a,b)=>a+b[1],0);
  for(const [druh,vaha] of vahy) if((cil-=vaha)<0) return druh;
  return 'suv';
}

function kolo({kloub,pas,tyc},x,z,r,male=false,druh='') {
  kloub(z<0 ? 19 : 6,x,r,z);
  const stare=druh==='klasik'||druh==='minibus', sport=druh==='kupe'||druh==='fastback';
  const s=Math.sign(x)||1,g=male ? .067:stare ? .098:.112, rafek=sport ? .772 : stare ? .614 : .698;
  const prurez=[[-g,.901],[-g*.76,1],[g*.76,1],[g,.929],[g*1.05,.859],[g,rafek],[g*.83,rafek-.062],[g*.69,.03]];
  const n=male?18:24;
  function vence(profil) {
    return Array.from({length:n+1},(_,i)=>{
      const a=i*2*Math.PI/n;
      return profil.map(([d,p])=>[x+s*d,r+p*r*Math.cos(a),z+p*r*Math.sin(a)]);
    });
  }
  pas(guma,vence(prurez.slice(0,6)),s>0);
  pas(kov,vence(prurez.slice(5,7)),s>0);
  pas(0x3e4144,vence(prurez.slice(6)),s>0);
  for(const strana of x?[s]:[-1,1]) {
    const bok=x+strana*(g+.002);
    const pocet=stare?11:druh==='fastback'?8:druh==='kombi'||druh==='suv'?7:5;
    for(let i=0;i<pocet;i++) {
      const a=i*2*Math.PI/pocet;
      function rameno(u,b,l,h) {
        return [-1,1].map(k=>[bok+h*strana,r+u*r*Math.cos(a+b+k*l),z+u*r*Math.sin(a+b+k*l)]);
      }
      const tl=stare?.159:sport?.11:.087;
      pas(stare?kov:0xc2cbcd,[
        rameno(.15,0,stare?.32:.36,-.001),
        rameno(rafek*.61,sport?.07:0,stare?.211:tl+.031,.009),
        rameno(rafek-.012,sport?.183:0,tl,-.002)
      ],strana>0);
      if(sport) pas(0x858f95,[rameno(.334,.067,.068,.011),rameno(rafek-.03,-.12,.063,0)],strana>0);
    }
    tyc(stare?kov:mat,[x,r,z],[bok+strana*.015,r,z],(stare?.32:.165)*r);
    tyc(stare?plast:kov,[bok,r,z],[bok+strana*.02,r,z],.098*r);
  }
  kloub();
}

// Vzdálená karoserie sdílí rozměry, sklony skel, umístění světel,
// lak, poloměr a rozvor. Neskládáme už jednotlivé paprsky disků.
function vuzZdalky(m,druh,typ) {
  const {box,kloub,tyc,pas}=m;
  const [delka,sirka,H,r,rozvor,a,b,c,d]=vozy[druh];
  const L=delka*.5,W=sirka*.5, R=r+.043;
  const pickup=druh==='pickup', dodavka=druh==='mpv'||druh==='minibus', sport=druh==='kupe'||druh==='fastback';
  const stoji=typ==='stani'||typ==='zaliv';
  const kapota=(dodavka?.479:druh==='mikro'?.507:.552)*H+.046;
  const nos=kapota-(pickup||druh==='klasik'||druh==='mikro'?.091:druh==='suv'?.145:.186);
  const hrana=z=>kapota+(druh==='klasik'?.016:sport?.097:.068)*(z/L+.5);
  const A=a*delka,B=b*delka,C=c*delka,D=d*delka;
  const vrch=H-.072,sklon=dodavka||druh==='mikro'?.83:.766;
  if(typ==='zaliv') box(0x747573,0,-.076,0,1.17,.071,2.52);
  const podlaha=pickup||druh==='suv'?.23:.156;
  box(plast,0,podlaha+.066,0,W*.74,.052,L*.978);
  const zad=hrana(L)-.056;
  for(const s of [-1,1]) {
    const w=s*W;
    const rady=[];
    function bok(z,y,x) {
      const h=z<A ? nos+(hrana(A)-nos)*Math.sqrt(Math.max(0,(z+L)/(A+L))) : z===L ? zad : hrana(z);
      rady.push([[x*.937,y,z],[x,h-.092,z],[x*.887,h,z],[0,h+.033,z]]);
    }
    bok(-L,podlaha,w*.795);
    for(const z of [-rozvor*.5-.021,rozvor*.5-.021]) {
      bok(z-R-.031,podlaha,w*.962);
      for(let j=0;j<=6;j++) {
        const q=j*Math.PI/6;
        bok(z-R*Math.cos(q),r+R*Math.sin(q),w);
      }
      bok(z+R+.031,podlaha,w*.963);
      const x=s*(W-.119);
      kloub(z<0?19:6,x,r,z);
      const kruh=Array.from({length:11},(_,j)=>{
        const u=Math.cos(j*Math.PI/5),v=Math.sin(j*Math.PI/5);
        return [[x-.094*s,r+r*u,z+r*v],[x+.106*s,r+r*u,z+r*v],[x+.109*s,r+r*.63*u,z+r*.63*v],
          [x+.11*s,r,z]];
      });
      pas(guma,kruh.map(q=>q.slice(0,3)),s>0);
      pas(kov,kruh.map(q=>q.slice(2)),s>0);
      box(mat,x+.117*s,r,z,.009,.49*r,.055*r);
      kloub();
    }
    bok(L,podlaha,w*.792);
    pas(lak,rady,s<0);
    const aa=[w*.918,hrana(A),A],bb=[w*sklon,vrch,B],cc=[w*(sklon-.021),vrch,C],dd=[w*.895,hrana(D),D];
    pas(sklo,[[aa,aa],[[w*.914,hrana(B),B],bb],[[w*.902,hrana(C),C],cc],[dd,dd]],s<0);
    tyc(lak,aa,bb,.037);
    tyc(lak,cc,dd,.061);
    const z=B+(C-B)*.442;
    tyc(plast,[w*.911,hrana(z),z],[w*sklon,vrch,z],.042);
    box(lak,w,hrana(A)+.117,A+.244,.126,.055,.064);
    const y=zad-.112;
    box(stoji?0xcbd6d9:-4,w*.611,nos-.117,-L-.012,.166,.041,.016);
    box(stoji?0x952026:-6,w*.613,y,L+.026,.169,.058,.021);
    if(!stoji) box(-17,w*.751,y,L+.053,.031,.022,.009);
  }
  const okno=(z,h,w)=>[[-w*W,h,z],[w*W,h,z]];
  const p=okno(A,hrana(A),.918),q=okno(B,vrch,sklon),u=okno(C,vrch,sklon-.021),v=okno(D,hrana(D),.895);
  pas(sklo,[p,q],true);pas(sklo,[u,v],true);
  pas(druh==='fastback'?plast:lak,[q,u],true);
  for(const s of [-1,1]) tyc(lak,[s*W*sklon,vrch,B],[s*W*(sklon-.021),vrch,C],.039);
  box(lak,0,(podlaha+nos)*.5,-L+.046,W*.777,(nos-podlaha)*.5,.047);
  box(lak,0,(podlaha+zad)*.5,L-.036,W*.777,(zad-podlaha)*.5,.052);
  box(plast,0,nos-.154,-L-.014,W*.328,.073,.023);
  for(const s of [-1,1]) box(bila,0,s>0?zad-.294:podlaha+.173,s*(L+.046),.205,.052,.009);
  if(pickup) box(plast,0,zad+.079,L*.603,W*.89,.021,L*.328);
}

export function karoserie(m,druh,typ,stat) {
  if(m.zdalky) return vuzZdalky(m,druh,typ);
  const {pas,tyc,box,oval,plech}=m;
  const [delka,sirka,H,r,rozvor,a,b,c,d]=vozy[druh];
  const W=sirka*.5,L=delka*.5, R=r+.043;
  const stoji=typ==='stani'||typ==='zaliv', suv=druh==='suv', pickup=druh==='pickup', kombi=druh==='kombi';
  const mikro=druh==='mikro', klasik=druh==='klasik', fastback=druh==='fastback', minibus=druh==='minibus';
  const kupe=druh==='kupe', mpv=druh==='mpv'||minibus, sport=kupe||fastback;
  const vysoke=suv||pickup||minibus;
  const lampy=stoji ? 0xc3cdda:-4,brzda=stoji ? 0x931620:-6,smer=stoji ? 0xb15b24:-17;
  const podlaha=vysoke ? .23:.156;
  const osa=[-rozvor*.5-.021,rozvor*.5-.021];
  const kapota=(mpv?.479:mikro?.507:.552)*H+.046, nos=kapota-(pickup||klasik||mikro ? .091:suv ? .145:kupe?.137:.186);
  const hrana=z=>kapota+(klasik?.016:sport?.097:.068)*(z/L+.5);
  const sirkaV=z=>W*(1-(klasik||minibus?.126:sport?.29:.211)*Math.max(0,(Math.abs(z/L)-.72)/.28)**2);
  if(typ==='terenni') {
    // Nosiče na střeše a rezerva na zadních dveřích.
    tyc(guma,[0,H*.46,L+.012],[0,H*.46,L+.252],r*.95);
    tyc(kov,[0,H*.46,L+.197],[0,H*.46,L+.262],r*.518);
    for(const z of [-.174*L,.338*L]) box(plast,0,H+.072,z,W*.771,.022,.042);
  }
  if(typ==='zaliv') {
    box(0x747573,0,-.076,0,1.17,.071,2.52);
    for(const s of [-1,1]) box(0xe4ddca,0,-.003,s*2.41,1.088,.003,.042);
  }
  box(plast,0,podlaha+.066,0,W*.75,.052,L*.978);
  // Tvar boků opisuje výřezy nad pneumatikami, vlastní ramena karoserie
  // i zaoblení čela. Každý průřez navazuje na oba sousední průřezy.
  const polohy=[-L,-.978*L,-.915*L,-.792*L,-.46*L,0,.39*L,.83*L,.928*L,.982*L,L];
  for(const z of osa) {
    // Dolní roh u začátku výřezu. Bez něj se práh táhl šikmo
    // od středu nápravy a černý podvozek vystupoval jako trojúhelník.
    polohy.push(z-R-.029,z+R+.029);
    for(let j=0;j<=12;j++) polohy.push(z+R*Math.cos(Math.PI*j/12));
  }
  polohy.sort((a,b)=>a-b);
  function profil(z,s) {
    const x=s*sirkaV(z),v=z/L;
    const zadek=Math.max(0,v-.77)/.23;
    const vyrez=Math.min(Math.abs(z-osa[0]),Math.abs(z-osa[1]));
    const y=vyrez<R+.00001 ? r+Math.sqrt(Math.max(0,R**2-vyrez**2)) : podlaha;
    const h=(v<a*2 ? nos+(hrana(a*delka)-nos)*Math.sqrt(Math.max(0,(v+1)/(a*2+1))) : hrana(z))-.083*zadek*zadek;
    const konec=Math.max(0,(Math.abs(v)-.85)/.15)**2,hrbet=.031*konec*Math.sign(z);
    const vybouleni=(sport ? .041 : vysoke ? .026:.015)*Math.max(0,1-(vyrez/.69)**2);
    return [[x*.787,y,z],[x*.928,y,z],[x*.968,y+(h-y)*.213,z],
      [x*.981,y+(h-y)*.563,z],[x,Math.max(h-.115,y+.015),z],
      [x*.975,h-.047+vybouleni,z],[x*.89,h-.01+vybouleni,z-hrbet*.54],
      [x*.729,h+.025,z-hrbet*.8],[x*.604,h+.022,z-hrbet],[x*.326,h+.039,z-hrbet],[0,h+.042,z-hrbet]];
  }
  for(const s of [-1,1]) {
    pas(lak,polohy.map(z=>profil(z,s)),s<0);
    for(const t of [-1,1]) {
      const z=t*L,body=profil(z,s).slice(1);
      const y=t>0?hrana(L)-.083:nos;
      const hrany=body.slice(4).map(([x,h,q])=>{
        const bok=(Math.abs(x)/W)**3;
        return [[x,h,q],[x,y-.163,z+t*.013*(1-bok)],[x,y-.298,z+t*.032*(1-bok)],
          [x,podlaha+.187,z+t*.085*(1-bok)],[x*.943,podlaha+.054,z+t*.059*(1-bok)],[x*.87,podlaha,z]];
      });
      pas(lak,hrany,t*s>0);
      // Bok nárazníku obtáčí roh až k podběhu.
      pas(lak,[body.slice(0,5),[...hrany[0]].reverse().filter((_,j)=>j!==4)],s*t>0);
    }
    for(const z of osa) {
      kolo(m,s*(W-.121),z,r,false,druh);
      const oblouk=[];
      for(let j=0;j<=12;j++) {
        const a=Math.PI*j/12,q=z+R*Math.cos(a),y=r+R*Math.sin(a);
        const x=s*sirkaV(q);
        oblouk.push([[x*.76,y,q],[x,y,q],[x+s*.008,y+.029*Math.sin(a),q+.029*Math.cos(a)]]);
      }
      pas(vysoke?plast:lak,oblouk,s>0);
    }
    box(vysoke ? plast:mat,s*(W-.015),podlaha+.048,0,.021,.037,rozvor*.5-R);
    if(minibus||klasik) {
      box(minibus?-16:plast,s*W,kapota*.751,.04,.008,minibus?.069:.021,.747*L);
      box(kov,s*(W+.009),kapota*.751+.023,.04,.006,.008,.744*L);
    }
  }

  // Čelní sklo, klenutá střecha a zadní sklo mají společné hrany. Vnější
  // sloupky se zužují směrem vzhůru a kopírují sklon skla.
  const Z=[a,b,c,d].map(u=>u*delka);
  const h0=hrana(Z[0])-.004,h1=hrana(Z[3])-.007,hs=H-(sport?.123:.091);
  const stena=mikro||minibus||klasik ? .835:.772;
  const okno=(s,j)=>[s*W*[.918,stena,stena-.021,.895][j],[h0,hs,hs-.012,h1][j],Z[j]];
  for(const s of [-1,1]) {
    const [A,B,C,D]=Z.map((_,j)=>okno(s,j));
    const klenba=(j)=>{
      const [x,y,z]=okno(s,j);
      const top=j===1||j===2;
      return [[x,y,z],[x*.923,y+(top ? .045:.012),z],[x*.635,y+(top ? .063:.019),z],[0,y+(top ? .07:.025),z]];
    };
    const skloV=(j,t)=>{
      const od=klenba(j),do_=klenba(j+1),u=4*t*(1-t);
      return od.map(([x,y,z],i)=>{
        const [X,Y,Z]=do_[i];
        const h=j===1 ? (sport ? .048 : .014) : sport ? .065 : klasik?.003:.019;
        return [x+t*(X-x),y+t*(Y-y)+h*u,z+t*(Z-z)+u*(j-1)*Math.min(i*.027,.049)];
      });
    };
    for(let i=0;i<3;i++) {
      pas(i===1 ? fastback ? 0x182833:lak : sklo,
        [klenba(i),skloV(i,.32),skloV(i,.68),klenba(i+1)],s<0);
    }
    const base=(z)=>[s*W*(.918-.023*(z-Z[0])/(Z[3]-Z[0])),hrana(z)+.014,z];
    const strop=z=>skloV(1,(z-Z[1])/(Z[2]-Z[1]))[0];
    const kraj=[A];
    for(let j=0;j<3;j++) {
      for(const q of [.32,.68,1]) {
        const vrch=skloV(j,q)[0];
        tyc(lak,kraj.at(-1),vrch,j===2?(pickup?.067:.061):j===1?.038:.033);
        kraj.push(vrch);
      }
    }
    pas(sklo,kraj.map((q,i)=>[i===0?A:i===9?D:base(q[2]),q]),s<0);
    tyc(plast,base(Z[0]+.087),[B[0],B[1]-.042,B[2]+.025],.013);
    tyc(plast,base(Z[3]-.105),[C[0],C[1]-.054,C[2]-.035],.023);
    tyc(kov,[A[0],A[1]-.024,A[2]],[D[0],D[1]-.024,D[2]],.005);
    tyc(plast,A,D,.018);
    const pricka=Z[1]+(Z[2]-Z[1])*(pickup ? .52:kombi || mpv ? .38:kupe?.76:.47);
    tyc(plast,base(pricka),strop(pricka),.043);
    if(minibus) {
      tyc(plast,base(pricka+1.53),strop(pricka+1.53),.046);
      box(plast,s*(W+.009),podlaha+.021,.278,.069,.032,.827);
    }
    if(mpv) {
      // Posuvné zadní dveře, třetí řada oken a vodicí lišta.
      tyc(plast,base(pricka+.89),strop(pricka+.89),.048);
      box(mat,s*(W-.003),.838,pricka+.918,.009,.009,.74);
      box(plast,s*(W-.005),.595,pricka+.951,.009,.309,.007);
      tyc(lak,[s*.7,H-.111,Z[2]],[s*.715,H-.189,Z[3]],.06);
    }
    if(kombi||suv||mikro) tyc(plast,base(Z[2]-.26),strop(Z[2]-.31),.027);
    if(kombi||suv) {
      const l=Z[1]+.14,p=Z[2]-.095;
      tyc(mat,[s*W*.676,H+.033,l],[s*W*.676,H+.021,p],.019);
      for(const z of [l,p]) box(plast,s*W*.676,H-.002,z,.034,.036,.099);
    }
    // Kliky, zrcátka a jemná spára oddělující dveře.
    for(const z of kupe ? [pricka-.206] : [pricka-.206,mpv ? pricka+.176 : Math.min(Z[2]-.09,pricka+.744)]) {
      oval(plast,s*W,hrana(z)-.141,z,.012,.029,.114);
      box(kov,s*(W+.009),hrana(z)-.13,z,.013,.012,.097);
    }
    const spina=z=>{
      const rada=profil(z,s).slice(1,7);
      pas(0x454947,[z-.005,z+.005].map(v=>rada.map(([x,y])=>[x+s*.004,y,v])),s<0);
    };
    spina(pricka);
    spina(Math.max(Z[0]+.063,-rozvor*.5+R+.033));
    if(!kupe) spina(Math.min(rozvor*.5-R-.08,pricka+.847));
    if(!klasik && !minibus) tyc(kov,[s*W,hrana(-L*.6)-.09,-L*.61],[s*W,hrana(L*.65)-.09,L*.65],.005);
    const mz=Z[0]+.255;
    tyc(plast,[.914*s*W,h0+.031,mz],[s*W,h0+.092,mz],.024);
    oval(lak,s*(W+.036),h0+.131,mz,.123,.064,.076);
    oval(0x51656c,s*(W+.048),h0+.13,mz+.054,.093,.041,.025);
    // Protažené světlomety přes bok a oddělené pásy zadních světel.
    const u=s*W;
    const svetlo=(z,v,y,w,h)=>[[u*v,y-h,z],[u*w,y+h,z]];
    const den=stoji ? kov : -53;
    if(klasik||mikro||druh==='male') {
      // Kruhové paraboly zapuštěné v rámečku, u staršího sedanu dvojice.
      for(const f of klasik?[.531,.761]:[.691]) {
        const q=klasik?.081:.106, y=nos-.127;
        const lampa=(c,d,r)=>tyc(c,[u*f,y,-L-d+.034],[u*f,y,-L-d],q*r);
        lampa(plast,.038,1.08); lampa(kov,.047,.963); lampa(0x536069,.052,.843);
        lampa(lampy,.061,.651);
      }
      box(smer,u*.628,nos-.257,-L-.051,.057,.015,.013);
    } else {
      const vah=sport?.71:vysoke?1.57:1;
      pas(plast,[svetlo(-L-.037,.372,nos-.124,.413,.059*vah),
        svetlo(-L-.035,.766,nos-.105,.792,.071*vah),svetlo(-L*.958,.888,nos-.086,.89,.067*vah),
        svetlo(-L*.848,.955,nos-.023,.954,.034*vah)],s<0);
      pas(lampy,[svetlo(-L-.044,.431,nos-.122,.467,.026*vah),
        svetlo(-L-.049,.692,nos-.107,.726,.032*vah),svetlo(-L*.967,.865,nos-.071,.878,.029*vah),
        svetlo(-L*.877,.947,nos-.03,.951,.012*vah)],s<0);
      tyc(den,[u*.39,nos-.122-.046*vah,-L-.049],[u*.763,nos-.103-.054*vah,-L-.055],.011);
      tyc(den,[u*.763,nos-.103-.054*vah,-L-.055],[u*.781,nos-.096+.056*vah,-L-.051],.011);
      if(vysoke) tyc(kov,[u*.577,nos-.18,-L-.057],[u*.59,nos-.03,-L-.057],.009);
      box(smer,u*.707,nos-.105+.047*vah,-L-.053,.041,.009,.006);
    }
    const y=hrana(L)-.19;
    pas(brzda,[svetlo(.873*L,.979,y+.018,.974,.038),svetlo(.96*L,.94,y,.93,.077),
      svetlo(L+.032,.776,y,.779,.071),svetlo(L+.042,pickup ? .53:.309,y-.026,pickup ? .54:.279,.04)],s<0);
    box(smer,u*.642,y-.015,L+.047,.095,.011,.009);
    if(!klasik) {
      oval(plast,u*.577,podlaha+.143,-L-.074,.154,.064,.029);
      box(kov,u*.577,podlaha+.167,-L-.098,.108,.008,.006);
      if(suv||minibus) oval(lampy,u*.584,podlaha+.132,-L-.099,.039,.03,.021);
    }
    box(0x951515,u*.572,podlaha+.159,L+.083,.091,.013,.009);
    tyc(mat,[u*.313,y-.055,L+.047],[u*.334,podlaha+.231,L+.081],.005);
    if(mpv) tyc(brzda,[u*.728,y,L+.052],[u*.732,y+.564,L-.169],.055);
    if(sport) {
      box(plast,u*.457,y-.012,L+.038,W*.421,.023,.013);
      box(brzda,u*.432,y-.021,L+.058,W*.441,.012,.007);
      box(lak,u*.559,hrana(L)-.056,.945*L,.216,.042,.124);
    }
    if(kombi||suv) tyc(brzda,[u*.693,y,L+.046],[u*.743,y+.101,L+.014],.014);
    if(!pickup&&!fastback) {
      oval(kov,u*.502,podlaha+.035,L+.069,.08,.034,.048);
      oval(plast,u*.502,podlaha+.036,L+.087,.059,.022,.047);
    }
    if(pickup) {
      box(lak,u*.926,hrana(.83*L)+.066,.616*L,.051,.098,.341*L);
      box(plast,u*.926,hrana(.83*L)+.161,.616*L,.056,.014,.341*L);
    }
  }
  const cap=pickup||minibus ? .161 : suv||klasik ? .108:druh==='male'?.041:.076;
  const mez=nos-(pickup ? .075:.097)-cap;
  const A=W*(pickup ? .416:suv ? .378:klasik ? .416:kombi ? .32:.291);
  if(klasik) for(const t of [-1,1]) {
    plech(plast,0,podlaha+.209,t*(L+.068),W*.939,.055,.059);
    box(kov,0,podlaha+.236,t*(L+.118),W*.845,.013,.008);
  }
  if(fastback) {
    tyc(stoji?kov:-53,[-W*.433,nos-.138,-L-.046],[W*.433,nos-.138,-L-.046],.009);
    box(brzda,0,hrana(L)-.187,L+.062,.483,.012,.008);
  }
  if(!fastback) for(const s of [-1,1]) {
    const mrizka=[];
    for(const k of [0,.48,.85,.958,1]) {
      const t=1-.69*Math.max(0,(k-.84)/.16)**1.62;
      const x=s*k*A;
      mrizka.push([[x*(suv ? .91:1),mez-.88*cap*t,-L-.058],[x,mez+cap*t,-L-.052]]);
    }
    pas(plast,mrizka,s<0);
  }
  if(!fastback) {
    const n=pickup||minibus?5:suv||klasik?4:2;
    for(let j=0;j<n;j++) box(klasik?kov:mat,0,mez+cap*(.65-1.3*j/(n-1)),-L-.064,A*.906,.006,.003);
    box(kov,0,mez,-L-.065,.038,.023,.009);
  }
  oval(plast,0,podlaha+.11,-L-.082,W*.341,.094,.035);
  // Pouze formát tabulky, bez skutečných jmen, značek nebo čísel aut.
  for(const t of [-1,1]) {
    const {w,h,zluta,modra}=tabulka(stat,t>0);
    const y=t>0 ? hrana(L)-.372 : podlaha+(klasik?.11:.23);
    const z=t*(L+(t>0 ? .066:.091));
    plech(plast,0,podlaha+.036,t*(L+.032),W*(sport?.628:.736),.052,.044);
    box(plast,0,y,z,w,h,.013);
    box(zluta?0xe7b645:bila,0,y,z+t*.014,w-.009,h-.009,.009);
    if(modra) box(0x21508e,-t*(w-.027),y,z+t*.024,.014,h-.009,.002);
    for(let j=0;j<6;j++) {
      const x=t*(j-2.32)*w*.238;
      box(mat,x,y,z+t*.025,w*.038,.026,.002);
      box(mat,x+.014*t,y+(j%2?.02:-.02),z+t*.025,w*.036,.007,.002);
    }
  }
  box(kov,0,hrana(L)-.229,L+.042,.043,.024,.012);
  tyc(mat,[-W*.69,podlaha+.21,L+.085],[W*.69,podlaha+.21,L+.085],.009);
  if(sport) {
    plech(lak,0,hrana(L)+.02,L-.06,W*.819,.017,.106);
    plech(plast,0,podlaha+.028,-L-.046,W*.671,.03,.063);
  }
  if(pickup) {
    box(plast,0,hrana(.83*L)+.052,.616*L,W*.864,.018,.341*L);
    box(lak,0,hrana(.97*L)+.066,.953*L,W*.879,.091,.045);
  } else {
    box(brzda,0,hs-.051,Z[2]+.051,.131,.012,.013);
    tyc(mat,[.286,h1+.048,Z[3]],[0,h1+.09,Z[3]-.031],.009);
    if(kombi||suv) plech(lak,0,H-.022,Z[2],.698,.028,.11);
  }
}

// Formát registrační tabulky podle země: poloviční rozměry, žlutý podklad
// a modrý pruh. Skutečné značky, jména ani čísla hra nikdy nekreslí.
export function tabulka(stat,vzadu) {
  const kratka=['USA','CAN','MEX','JPN','BRA','ARG','AUS','CHL','TWN','IDN'].includes(stat);
  return {w:kratka?.159:.226,h:kratka?.074:.063,modra:!!flotila[stat],
    zluta:['NLD','ISR','LUX'].includes(stat) || vzadu && ['GBR','KEN','UGA','ZWE','ZMB','LKA'].includes(stat)};
}

// Malý skútr s jezdcem. Osa řízení je oddělená od otáčení předního kola.
export function skutr(m) {
  const {tyc,box,oval,profil,kloub}=m;
  const r=.231;
  for(const z of [-.657,.657]) {
    kolo(m,0,z,r,true);
    for(const s of [-1,1]) tyc(mat,[s*.088,r,z],[s*.085,.642,z*.674],.029);
    oval(lak,0,r+.226,z,.131,.052,.247);
  }
  box(plast,0,.193,0,.19,.04,.485);
  oval(lak,0,.445,.46,.206,.245,.434);
  oval(guma,0,.715,.296,.211,.098,.469);
  oval(lak,0,.618,-.469,.239,.382,.123,.234);
  tyc(mat,[-.39,1.036,-.461],[.39,1.036,-.461],.022);
  oval(lak,0,1.03,-.492,.193,.105,.148);
  oval(-4,0,1.037,-.606,.128,.071,.044);
  box(-6,0,.578,.866,.119,.047,.049);
  box(bila,0,.479,.883,.105,.054,.009);
  for(const s of [-1,1]) {
    tyc(mat,[s*.285,1.04,-.45],[s*.371,1.22,-.451],.01);
    oval(plast,s*.37,1.224,-.452,.064,.044,.024);
    oval(-17,s*.186,1.013,-.536,.036,.023,.039);
    oval(-17,s*.148,.576,.809,.031,.023,.035);
    tyc(-9,[s*.086,.831,.117],[s*.141,.654,-.24],.087);
    tyc(-9,[s*.141,.654,-.24],[s*.143,.319,-.117],.066);
    oval(plast,s*.135,.282,-.159,.065,.059,.139);
    tyc(-2,[s*.174,1.274,.016],[s*.251,1.024,-.045],.065);
    tyc(-2,[s*.251,1.024,-.045],[s*.315,1.033,-.397],.049);
    oval(-1,s*.315,1.031,-.445,.044,.041,.069);
  }
  profil(-2,[[.731,.166,.12,0,.119],[.921,.167,.132,0,.111],
    [1.223,.191,.147,0,.029],[1.288,.191,.132,0,.022],[1.343,.076,.065]]);
  oval(-1,0,1.441,0,.096,.134,.103);
  oval(-10,0,1.502,.019,.132,.149,.143);
  oval(sklo,0,1.476,-.077,.123,.075,.098);
  // Část skútrů má za jezdcem přepravní box s reflexním pásem.
  kloub(27);
  box(plast,0,.757,.826,.208,.036,.193);
  box(-16,0,.95,.821,.222,.169,.207);
  box(bila,0,.979,.821,.225,.022,.209);
  box(plast,0,1.121,.821,.231,.021,.217);
  box(0xe75936,0,1.058,1.029,.12,.021,.008);
  kloub();
}

export function riksa(m) {
  const {plech,box,oval,tyc}=m;
  const zluta=0xf5ab16;
  plech(-56,0,.49,.038,.655,.253,1.207);
  plech(plast,0,.396,.083,.614,.105,1.171);
  plech(zluta,0,1.708,.231,.717,.094,1.076);
  box(plast,0,1.624,.224,.68,.032,1.036);
  box(zluta,0,1.168,-.928,.601,.483,.064,.31);
  box(sklo,0,1.238,-.968,.555,.313,.048,.31);
  box(plast,0,1.168,1.178,.663,.481,.08);
  box(sklo,0,1.332,1.266,.429,.169,.022);
  plech(plast,0,.836,.75,.588,.11,.286);
  oval(-2,0,1.033,-.266,.179,.31,.152);
  oval(-1,0,1.389,-.279,.107,.136,.116);
  oval(-8,0,1.472,-.274,.111,.065,.124);
  for(const s of [-1,1]) {
    tyc(-2,[s*.153,1.221,-.286],[s*.227,1.053,-.578],.055);
    oval(-1,.226*s,1.046,-.583,.042,.049,.048);
    for(const z of [-.694,.46,1.132]) tyc(plast,[s*.631,.658,z],[s*.661,1.692,z],.032);
    box(plast,s*.678,1.017,-.852,.096,.06,.062);
    oval(-4,s*.396,.672,-1.15,.095,.089,.092);
    box(-6,s*.512,.591,1.246,.077,.045,.024);
    box(-17,s*.512,.66,1.246,.064,.024,.024);
    kolo(m,s*.582,.779,.255);
  }
  kolo(m,0,-1.032,.255);
}
