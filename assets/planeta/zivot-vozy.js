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
export function vozidloUlice(oblast,w,ruch,trida,znak) {
  const stat=oblast?.stat||oblast?.odhadJizdy;
  const dalnice=trida==='motorway'||trida==='trunk';
  const teplo=['tropy','sucho','savana','more'].includes(oblast?.pas);
  const rozvoz=trida==='service'||trida==='minor'||trida==='tertiary';
  const skutr=dveKola.has(stat) ? .266+.206*ruch : teplo ? .121+.191*ruch : .027+.061*ruch;
  if(!dalnice && triKola.has(stat) && znak<(w<8 ? .22:.105)) return 'riksa';
  if(!dalnice && znak>1-skutr) return 'skutr';
  const sluzby=rozvoz ? .142 : dalnice ? .05 : .103;
  if(znak>.435 && znak<.435+sluzby && w>=5.92) return 'dodavka';
  if(w>=5.6 && ruch<.245 && znak>.334 && znak<.427) return 'terenni';
  return 'auto';
}
export function vyberVozu(oblast,w,ruch,znak,stoji) {
  const stat=oblast?.stat||oblast?.odhadJizdy;
  const mesto=ruch>.56, sirsi=w>=8.25, uzke=w<6;
  const kraj=(!mesto && !uzke && ['step','savana','sucho','hory'].includes(oblast?.pas)) || (sirsi && !mesto);
  const velke=pracovni.has(stat), male=maleVozy.has(stat);
  // Dlouhý pick-up i s nárazníky přesahuje délku běžného stání.
  const vahy=[
    ['pickup',stoji ? 0 : (kraj ? 18 : uzke ? 1 : 4)*(velke ? 2.8 : 1)],
    ['male',(uzke ? 47 : mesto ? 32 : kraj ? 9 : 20)*(male ? 1.59 : velke ? .49 : 1)],
    ['sedan',32],
    ['kombi',kombiky.has(stat) ? 29 : velke ? 4 : 11],
    ['kupe',uzke ? 2 : 5],
    ['mpv',viceMist.has(stat) ? 23 : 8],
    ['suv',(kraj ? 33 : uzke ? 15 : 23)*(velke ? 1.88 : 1)],
  ];
  let cil=znak*vahy.reduce((a,b)=>a+b[1],0);
  for(const [druh,vaha] of vahy) if((cil-=vaha)<0) return druh;
  return 'suv';
}

function kolo({kloub,pas,tyc,box},x,z,r,male=false) {
  kloub(z<0 ? 19 : 6,x,r,z);
  const s=Math.sign(x)||1,g=male ? .067:.112;
  const prurez=[[-g,.901],[-g*.76,1],[g*.76,1],[g,.906],[g,.697],[g*.91,.628],[g*.91,.07]];
  function vence(profil) {
    return Array.from({length:19},(_,i)=>{
      const a=i*Math.PI/9;
      return profil.map(([d,p])=>[x+s*d,r+p*r*Math.cos(a),z+p*r*Math.sin(a)]);
    });
  }
  pas(guma,vence(prurez.slice(0,5)),s>0);
  pas(kov,vence(prurez.slice(4,6)),s>0);
  pas(mat,vence(prurez.slice(5)),s>0);
  for(const strana of x?[s]:[-1,1]) {
    const bok=x+strana*(g+.002);
    for(let i=0;i<5;i++) {
      const a=i*2*Math.PI/5;
      box(0xc3c7c9,bok,r+r*.38*Math.cos(a),z+r*.38*Math.sin(a),.011,.252*r,.058*r,a);
    }
    tyc(plast,[x,r,z],[bok+strana*.015,r,z],.17*r);
    tyc(kov,[bok,r,z],[bok+strana*.02,r,z],.096*r);
  }
  kloub();
}

export function karoserie(m,druh,typ) {
  const {pas,tyc,box,oval,plech}=m;
  const [delka,sirka,H,r,rozvor,a,b,c,d]=vozy[druh];
  const W=sirka*.5,L=delka*.5, R=r+.043;
  const stoji=typ==='stani'||typ==='zaliv', suv=druh==='suv', pickup=druh==='pickup', kombi=druh==='kombi';
  const kupe=druh==='kupe', mpv=druh==='mpv';
  const vysoke=suv||pickup;
  const lampy=stoji ? 0xc3cdda:-4,brzda=stoji ? 0x931620:-6,smer=stoji ? 0xb15b24:-17;
  const podlaha=vysoke ? .23:.156;
  const osa=[-rozvor*.5-.021,rozvor*.5-.021];
  const kapota=(mpv?.479:.552)*H+.046, nos=kapota-(pickup ? .091:suv ? .145:kupe?.137:.186);
  const hrana=z=>kapota+.068*(z/L+.5);
  const sirkaV=z=>W*(1-.211*Math.max(0,(Math.abs(z/L)-.72)/.28)**2);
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
  for(const z of osa) for(let j=0;j<=12;j++) polohy.push(z+R*Math.cos(Math.PI*j/12));
  polohy.sort((a,b)=>a-b);
  function profil(z,s) {
    const x=s*sirkaV(z),v=z/L;
    const zadek=Math.max(0,v-.77)/.23;
    const vyrez=Math.min(Math.abs(z-osa[0]),Math.abs(z-osa[1]));
    const y=vyrez<R+.00001 ? r+Math.sqrt(Math.max(0,R**2-vyrez**2)) : podlaha;
    const h=(v<a*2 ? nos+(hrana(a*delka)-nos)*Math.sqrt((v+1)/(a*2+1)) : hrana(z))-.083*zadek*zadek;
    const konec=Math.max(0,(Math.abs(v)-.85)/.15)**2,hrbet=.031*konec*Math.sign(z);
    return [[x*.787,y,z],[x*.928,y,z],[x*.986,y+(h-y)*.213,z],
      [x,Math.max(h-.115,y+.015),z],[x*.975,h-.047,z],[x*.89,h-.01,z-hrbet*.54],
      [x*.729,h+.025,z-hrbet*.8],[x*.604,h+.022,z-hrbet],[x*.326,h+.039,z-hrbet],[0,h+.042,z-hrbet]];
  }
  for(const s of [-1,1]) {
    pas(lak,polohy.map(z=>profil(z,s)),s<0);
    for(const t of [-1,1]) {
      const z=t*L,body=profil(z,s).slice(1);
      const y=t>0?hrana(L)-.083:nos;
      const hrany=body.slice(3).map(([x,h,q])=>{
        const bok=(Math.abs(x)/W)**3;
        return [[x,h,q],[x,y-.163,z+t*.013*(1-bok)],[x,y-.298,z+t*.032*(1-bok)],
          [x,podlaha+.187,z+t*.085*(1-bok)],[x*.943,podlaha+.054,z+t*.059*(1-bok)],[x*.87,podlaha,z]];
      });
      pas(lak,hrany,t*s>0);
      // Bok nárazníku obtáčí roh až k podběhu.
      pas(lak,[body.slice(0,4),[...hrany[0]].reverse().filter((_,j)=>j!==2 && j!==4)],s*t>0);
    }
    for(const z of osa) {
      kolo(m,s*(W-.121),z,r);
      const oblouk=[];
      for(let j=0;j<=12;j++) {
        const a=Math.PI*j/12,q=z+R*Math.cos(a),y=r+R*Math.sin(a);
        const x=s*sirkaV(q);
        oblouk.push([[x*.76,y,q],[x,y,q],[x+s*.008,y+.029*Math.sin(a),q+.029*Math.cos(a)]]);
      }
      pas(vysoke?plast:lak,oblouk,s>0);
    }
    box(vysoke ? plast:mat,s*(W-.015),podlaha+.048,0,.021,.037,rozvor*.5-R);
  }

  // Čelní sklo, klenutá střecha a zadní sklo mají společné hrany. Vnější
  // sloupky se zužují směrem vzhůru a kopírují sklon skla.
  const Z=[a,b,c,d].map(u=>u*delka);
  const h0=hrana(Z[0])-.004,h1=hrana(Z[3])-.007,hs=H-.091;
  const okno=(s,j)=>[s*W*[.918,.772,.751,.895][j],[h0,hs,hs-.012,h1][j],Z[j]];
  for(const s of [-1,1]) {
    const [A,B,C,D]=Z.map((_,j)=>okno(s,j));
    const klenba=(j)=>{
      const [x,y,z]=okno(s,j);
      const top=j===1||j===2;
      return [[x,y,z],[x*.923,y+(top ? .045:.012),z],[x*.635,y+(top ? .063:.019),z],[0,y+(top ? .07:.025),z]];
    };
    pas(sklo,[klenba(0),klenba(1)],s<0);
    pas(lak,[klenba(1),klenba(2)],s<0);
    pas(sklo,[klenba(2),klenba(3)],s<0);
    const base=(z)=>[s*W*(.918-.023*(z-Z[0])/(Z[3]-Z[0])),hrana(z)+.014,z];
    const strop=z=>[s*W*(.772-.021*(z-Z[1])/(Z[2]-Z[1])),hs-.012*(z-Z[1])/(Z[2]-Z[1]),z];
    pas(sklo,[[A,A],[base(Z[1]),B],[base(Z[2]),C],[D,D]],s<0);
    tyc(lak,A,B,.038);
    tyc(lak,B,C,.044);
    tyc(lak,C,D,pickup ? .067:.06);
    tyc(plast,base(Z[0]+.087),[B[0],B[1]-.042,B[2]+.025],.013);
    tyc(plast,base(Z[3]-.105),[C[0],C[1]-.054,C[2]-.035],.023);
    tyc(kov,[A[0],A[1]-.024,A[2]],[D[0],D[1]-.024,D[2]],.005);
    tyc(plast,A,D,.018);
    const pricka=Z[1]+(Z[2]-Z[1])*(pickup ? .52:kombi || mpv ? .38:kupe?.76:.47);
    tyc(plast,base(pricka),strop(pricka),.043);
    if(mpv) {
      // Posuvné zadní dveře, třetí řada oken a vodicí lišta.
      tyc(plast,base(pricka+.89),strop(pricka+.89),.048);
      box(mat,s*(W-.003),.838,pricka+.918,.009,.009,.74);
      box(plast,s*(W-.005),.595,pricka+.951,.009,.309,.007);
      tyc(lak,[s*.7,H-.111,Z[2]],[s*.715,H-.189,Z[3]],.06);
    }
    if(kombi||suv) tyc(plast,base(Z[2]-.26),strop(Z[2]-.31),.027);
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
    box(mat,s*(W-.004),hrana(pricka)*.56,pricka,.005,.311*kapota,.004);
    const mz=Z[0]+.255;
    tyc(plast,[.914*s*W,h0+.031,mz],[s*W,h0+.092,mz],.024);
    oval(lak,s*(W+.036),h0+.131,mz,.123,.064,.076);
    oval(0x51656c,s*(W+.048),h0+.13,mz+.054,.093,.041,.025);
    // Protažené světlomety přes bok a oddělené pásy zadních světel.
    const u=s*W;
    const svetlo=(z,v,y,w,h)=>[[u*v,y-h,z],[u*w,y+h,z]];
    pas(lampy,[svetlo(-L-.037,.394,nos-.122,.419,.038),
      svetlo(-L-.035,.766,nos-.105,.792,.055),svetlo(-L*.958,.888,nos-.086,.89,.053),
      svetlo(-L*.848,.955,nos-.023,.954,.021)],s<0);
    tyc(bila,[u*.422,nos-.152,-L-.046],[u*.763,nos-.151,-L-.048],.011);
    tyc(plast,[u*.414,nos-.17,-L-.042],[u*.764,nos-.177,-L-.042],.009);
    const y=hrana(L)-.19;
    pas(brzda,[svetlo(.873*L,.979,y+.018,.974,.038),svetlo(.96*L,.94,y,.93,.077),
      svetlo(L+.032,.776,y,.779,.071),svetlo(L+.042,pickup ? .53:.309,y-.026,pickup ? .54:.279,.04)],s<0);
    box(smer,u*.642,y-.015,L+.047,.095,.011,.009);
    box(smer,u*.738,nos-.063,-L-.044,.036,.014,.006);
    oval(plast,u*.577,podlaha+.143,-L-.074,.154,.064,.029);
    box(kov,u*.577,podlaha+.167,-L-.098,.108,.008,.006);
    box(0x951515,u*.572,podlaha+.159,L+.083,.091,.013,.009);
    tyc(mat,[u*.313,y-.055,L+.047],[u*.334,podlaha+.231,L+.081],.005);
    if(mpv) tyc(brzda,[u*.728,y,L+.052],[u*.732,y+.564,L-.169],.055);
    if(kupe) {
      box(plast,u*.457,y-.012,L+.038,W*.421,.023,.013);
      box(brzda,u*.432,y-.021,L+.058,W*.441,.012,.007);
      box(lak,u*.559,hrana(L)-.056,.945*L,.216,.042,.124);
    }
    if(kombi||suv) tyc(brzda,[u*.693,y,L+.046],[u*.743,y+.101,L+.014],.014);
    if(!pickup) {
      oval(kov,u*.502,podlaha+.035,L+.069,.08,.034,.048);
      oval(plast,u*.502,podlaha+.036,L+.087,.059,.022,.047);
    }
    if(pickup) {
      box(lak,u*.926,hrana(.83*L)+.066,.616*L,.051,.098,.341*L);
      box(plast,u*.926,hrana(.83*L)+.161,.616*L,.056,.014,.341*L);
    }
  }
  const cap=pickup ? .161 : suv ? .108:druh==='male'?.041:.076;
  const mez=nos-(pickup ? .075:.097)-cap;
  const A=W*(pickup ? .416:suv ? .378:kombi ? .32:.291);
  for(const s of [-1,1]) {
    const mrizka=[];
    for(const k of [0,.48,.85,.958,1]) {
      const t=1-.69*Math.max(0,(k-.84)/.16)**1.62;
      const x=s*k*A;
      mrizka.push([[x*(suv ? .91:1),mez-.88*cap*t,-L-.058],[x,mez+cap*t,-L-.052]]);
    }
    pas(plast,mrizka,s<0);
  }
  for(let j=0;j<(pickup?5:suv?4:2);j++) box(mat,0,mez+.52*cap-j*.041,-L-.064,A*.906,.006,.003);
  box(kov,0,mez,-L-.065,.038,.023,.009);
  oval(plast,0,podlaha+.11,-L-.082,W*.341,.094,.035);
  for(const t of [-1,1]) {
    const y=t>0 ? hrana(L)-.372 : podlaha+.23;
    const z=t*(L+(t>0 ? .066:.091));
    plech(plast,0,podlaha+.036,t*(L+.032),W*.762,.052,.044);
    box(plast,0,y,z,.223,.064,.013);
    box(bila,0,y,z+t*.014,.212,.053,.009);
    for(let j=0;j<6;j++) box(mat,(j-2.5)*.053,y,z+t*.025,.011,.024,.002);
  }
  box(kov,0,hrana(L)-.229,L+.042,.043,.024,.012);
  tyc(mat,[-W*.69,podlaha+.21,L+.085],[W*.69,podlaha+.21,L+.085],.009);
  if(kupe) {
    plech(lak,0,hrana(L)+.02,L-.06,W*.819,.017,.106);
    box(plast,0,podlaha+.027,-L-.063,W*.771,.019,.083);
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

// Malý skútr s jezdcem. Osa řízení je oddělená od otáčení předního kola.
export function skutr(m) {
  const {tyc,box,oval,profil}=m;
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
}

export function riksa(m) {
  const {plech,box,oval,tyc}=m;
  const zluta=0xf5ab16;
  plech(0x13604b,0,.49,.038,.655,.253,1.207);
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
