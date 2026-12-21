// Místní modely bez textur. Osa zobáku či čenichu je -Z. Každý paprsek
// křídla má vlastní líc a rub. Zápěstí přebírá úhel i polohu lokte.
const tmava=0x20202a, svetla=0xfff0cc, zluta=0xffc321, cervena=0xe93827, modra=0x1653b0;
const oko=0x141522, stribrna=0xb6bac2;

// Kresba letky se rozbíhá k vnějšímu konci. Pět různých šířek
// stačí k naznačení zakulacení a zúžení letky směrem ke špičce.
function pero(m,s,c,rub,x0,x1,y,z0,z1,r) {
  const x=x1-x0,z=z1-z0,d=r/Math.hypot(x,z);
  m.list(c,rub,[[0,0],[.22,-.76],[.63,-1],[.89,-.58],[1,0],[.84,.77],[.36,.96]].map(([u,v])=>
    [s*(x0+x*u-z*d*v),y+.009*Math.sin(Math.PI*u),z0+z*u+x*d*v]));
}

function ara(m) {
  const {oval,tyc,kloub,list}=m;
  oval(cervena,0,.123,.014,.078,.093,.226,.13);
  oval(0xa41f32,0,.084,.013,.069,.061,.142);
  kloub(38,0,.123,.156);
  for(const s of [-1,1]) {
    pero(m,s,modra,0x73223c,.011,.078,.129,.125,.455,.027);
    pero(m,s,cervena,0x752337,.008,.024,.138,.119,.587,.029);
  }
  kloub(36,0,.177,-.117);
  oval(cervena,0,.195,-.173,.078,.079,.089,.42);
  oval(0xf4ca94,0,.174,-.252,.049,.051,.056);
  tyc(0xe5b880,[0,.191,-.273],[0,.109,-.308],.03,true);
  oval(tmava,0,.131,-.258,.032,.024,.038);
  for(const s of [-1,1]) {
    oval(svetla,s*.062,.186,-.197,.016,.046,.054);
    oval(0xe6b353,s*.077,.199,-.201,.008,.012,.012);
    oval(oko,s*.082,.198,-.201,.005,.008,.007);
  }
  for(const s of [-1,1]) {
    kloub(30*s,.06*s,.157,-.04);
    list(0xe13722,0x971f2a,[[.036,.165,-.108],[.282,.156,-.105],[.32,.154,.107],[.033,.143,.163]].map(([x,y,z])=>[s*x,y,z]));
    for(let i=0;i<6;i++) {
      const x=.052+i*.038;
      pero(m,s,modra,0x312c5c,x,x+.055,.16-i*.0005,.039,.183-.013*i,.034);
      pero(m,s,zluta,0xd58432,x,x+.056,.17-i*.0005,-.076,.103-.009*i,.038);
      pero(m,s,cervena,0xaf1622,x,x+.067,.182-i*.0005,-.116,.024-.008*i,.04);
    }
    kloub(31*s,.286*s,.158,-.074);
    for(let i=0;i<7;i++) {
      const f=i/6;
      pero(m,s,i<3 ? 0x1042a2 : 0x1762b9,0x393269,.267,.592-.164*f*f,.164+.001*i,
        -.102+.029*i,-.028+.182*f,.034);
      if(i<5) pero(m,s,i<2 ? cervena : 0x329389,0x982835,.236,.396-.08*f,.174,
        -.109+.034*i,-.078+.042*i,.033);
    }
  }
}

function motyl(m,modry) {
  const {oval,tyc,kloub,list}=m;
  const c=modry ? 0x168eed : 0xef941e, b=modry ? 0x61d6ff : 0xffce42;
  oval(0x26181c,0,0,.002,.003,.004,.021);
  for(const s of [-1,1]) {
    tyc(tmava,[s*.001,.003,-.015],[s*.008,.009,-.029],.00064);
    kloub(32*s,0,0,0);
    for(const [j,tvar] of [
      [[.027,-.012],[[0,.003],[.011,-.019],[.056,-.042],[.066,-.038],[.067,-.022],[.051,.004],[.024,.016]]],
      [[.021,.021],[[0,0],[.05,0],[.052,.019],[.033,.041],[.018,.043],[.005,.028]]],
    ]) {
      for(const [r,h,barva] of [[1,-.0001,0x201321],[.84,.0005,c],[.46,.0008,b]]) {
        const body=tvar.map(([x,z])=>[s*(j[0]+(x-j[0])*r),h,j[1]+(z-j[1])*r]);
        list(barva,r===1 ? 0x654332 : 0x82563e,body);
      }
    }
    for(let i=0;i<4;i++) {
      const x=.011+i*.009,z=.035-Math.pow(i-1,2)*.00265;
      oval(0x33262b,x*s,-.0005,z,.0027,.0005,.0029);
      oval(0xf5c684,x*s,-.001,z,.0014,.0005,.0016);
    }
  }
}

function holub(m) {
  const {oval,tyc,kloub}=m;
  oval(0x93949c,0,.126,.003,.073,.071,.134,.11);
  oval(0x606574,0,.146,-.071,.058,.061,.07);
  for(const s of [-1,1]) {
    kloub(s,.021*s,.088,.004);
    tyc(0xa45b54,[.022*s,.093,.009],[.025*s,.012,0],.006);
    for(const x of [-.013,.013]) tyc(0xb05951,[.025*s,.005,0],[.024*s+x,.005,-.033],.004);
    kloub(38,0,.141,.073);
    pero(m,s,0x46505f,0x4f535d,.015,.037,.153,.081,.224,.036);
    kloub(34*s,.044*s,.17,-.055);
    for(let i=0;i<8;i++) {
      const v=i/7;
      pero(m,s,i<4 ? 0x474552 : 0x636674,0x797e88,.056,.32-.18*v*v,.159+i*.0006,-.077+.019*i,.023+.122*v,.029);
      pero(m,s,stribrna,0x8c8f95,.04,.235-.12*v*v,.171+i*.0004,-.092+.021*i,-.036+.147*v,.024);
    }
    kloub(35*s,.052*s,.147,.016);
    oval(0xadb0b7,.052*s,.144,.045,.03,.048,.108,-.07);
    for(let j=0;j<2;j++) {
      oval(0x394252,s*(.079-.009*j),.137,.058+j*.041,.006,.04,.009,-.27);
    }
  }
  kloub(37,0,.165,-.067);
  oval(0x345e59,0,.191,-.082,.041,.067,.042,-.25);
  oval(0x6a4567,0,.206,-.075,.042,.034,.041);
  oval(0x505664,0,.241,-.102,.044,.045,.046);
  tyc(0x3e3337,[0,.233,-.139],[0,.219,-.188],.015,true);
  oval(svetla,0,.242,-.147,.01,.009,.014);
  for(const s of [-1,1]) {
    oval(0xde7328,.042*s,.249,-.111,.005,.008,.008);
    oval(oko,.045*s,.249,-.111,.003,.004,.004);
  }
}

// Stehna a lýtka navazují na společnou osu. Přední a zadní noha
// na každé straně se při pomalé chůzi střídají.
function nohy(m,c,bok,kycel,delka,r,tlapky) {
  const {oval,tyc,kloub}=m;
  for(const s of [-1,1]) for(const q of [-1,1]) {
    const x=bok*s,z=delka*q;
    kloub(s*q,x,kycel,z);
    oval(c,x,kycel*.84,z,r*1.35,kycel*.37,r*1.62);
    tyc(c,[x,kycel*.72,z],[x,kycel*.31,z-q*r*.28],r*.86);
    tyc(tlapky,[x,kycel*.38,z-q*r*.28],[x,r*.48,z],r*.68);
    oval(tlapky,x,r*.39,z-r*.18,.81*r,.39*r,1.14*r);
  }
  kloub();
}

function tapir(m) {
  const {oval,tyc,kloub}=m;
  const hneda=0x50403a;
  oval(hneda,0,.724,.025,.423,.451,.769,.09);
  oval(0x58453d,0,.763,.447,.42,.424,.457);
  oval(0x4e3d35,0,.733,-.425,.343,.372,.472);
  nohy(m,hneda,.225,.777,.479,.13,0x312a2b);
  kloub(8,0,.863,.84);
  tyc(0x3b302b,[0,.863,.84],[0,.62,.912],.041,true);
  kloub(7,0,.889,-.52);
  oval(0x322c2e,0,1.03,-.576,.076,.188,.397,.05);
  oval(hneda,0,.922,-.772,.242,.219,.386,-.32);
  oval(0x5c4940,0,.766,-1,.176,.179,.235,-.74);
  tyc(0x463a34,[0,.781,-1.092],[0,.539,-1.215],.098);
  oval(0x292326,0,.526,-1.215,.096,.061,.091);
  for(const s of [-1,1]) {
    oval(svetla,s*.183,1.113,-.756,.079,.114,.049,-.16,-s*.43);
    oval(tmava,s*.179,1.103,-.77,.075,.103,.057,-.16,-s*.43);
    oval(0x9f8275,s*.199,.927,-.931,.021,.027,.026);
    oval(oko,s*.212,.926,-.932,.016,.02,.021);
    oval(0x151519,s*.04,.49,-1.261,.021,.022,.023);
  }
}

function kapybara(m) {
  const {oval,kloub,tyc}=m;
  oval(0x9b5935,0,.364,.074,.239,.282,.515,.045);
  oval(0xb57845,0,.367,-.167,.215,.252,.315,.16);
  nohy(m,0x925935,.136,.344,.266,.069,0x623b2a);
  kloub(7,0,.427,-.25);
  oval(0xb37849,0,.492,-.38,.165,.177,.199,-.066);
  oval(0x925934,0,.457,-.515,.14,.12,.143,-.13);
  oval(0x6f4532,0,.469,-.613,.102,.069,.068,-.16);
  for(const s of [-1,1]) {
    oval(0x773f28,.123*s,.632,-.326,.048,.063,.029,.08,-s*.57);
    oval(0xc78259,.127*s,.633,-.346,.031,.043,.018,.08,-s*.57);
    oval(0x312630,.136*s,.545,-.47,.018,.017,.024);
    oval(0x241d1b,.061*s,.497,-.66,.018,.014,.018);
    tyc(0x512d28,[0,.405,-.646],[s*.078,.405,-.616],.006);
  }
}

function liska(m) {
  const {oval,tyc,kloub}=m;
  const kuze=0xb54719;
  oval(kuze,0,.34,.031,.138,.172,.35);
  oval(svetla,0,.294,-.16,.104,.129,.163);
  nohy(m,kuze,.077,.349,.202,.045,0x382425);
  kloub(8,0,.371,.36);
  oval(kuze,0,.31,.554,.061,.085,.261,.292);
  oval(svetla,0,.233,.786,.047,.061,.114,.44);
  kloub(7,0,.394,-.214);
  oval(kuze,0,.46,-.286,.119,.121,.149,-.33);
  oval(svetla,0,.408,-.364,.086,.059,.113,-.31);
  tyc(kuze,[0,.468,-.354],[0,.401,-.527],.064,true);
  oval(tmava,0,.403,-.522,.02,.017,.021);
  for(const s of [-1,1]) {
    tyc(kuze,[.062*s,.538,-.282],[.093*s,.671,-.261],.052,true);
    tyc(0x3b2225,[.061*s,.548,-.318],[.094*s,.667,-.27],.035,true);
    oval(oko,.067*s,.491,-.397,.011,.013,.012);
  }
}

function pevec(m) {
  const {oval,tyc,kloub}=m;
  const hneda=0x74513c;
  oval(hneda,0,.097,.012,.049,.051,.097,.34);
  oval(0xe4c49b,0,.082,-.007,.048,.045,.073,.27);
  for(const s of [-1,1]) {
    kloub(s,.021*s,.066,.007);
    tyc(tmava,[.019*s,.063,.01],[.018*s,.006,.003],.0039);
    tyc(tmava,[.018*s,.003,.012],[.018*s,.003,-.024],.0036);
    kloub(38,0,.091,.072);
    pero(m,s,hneda,0x443933,.011,.029,.083,.061,.191,.021);
    kloub(34*s,.038*s,.114,-.042);
    for(let i=0;i<6;i++) {
      const v=i/5;
      pero(m,s,i<3 ? 0x695242 : hneda,0x9b8166,.03,.203-.107*v*v,.121+i*.0008,-.052+.013*i,-.028+.134*v,.023);
      pero(m,s,0xb19369,0xb19369,.023,.118-.04*v*v,.129+i*.0007,-.048+.016*i,-.019+.087*v,.017);
    }
    kloub(35*s,.043*s,.094,.018);
    oval(0x51392e,.043*s,.105,.032,.016,.034,.077,.31);
    oval(0xd4c19b,.057*s,.106,.014,.004,.025,.004,-.51);
  }
  kloub(37,0,.128,-.046);
  oval(hneda,0,.146,-.049,.043,.046,.048);
  oval(0xca7335,0,.116,-.061,.042,.041,.039);
  tyc(0x392924,[0,.141,-.086],[0,.14,-.121],.013,true);
  for(const s of [-1,1]) {
    oval(svetla,.039*s,.156,-.051,.004,.005,.024,.1);
    oval(oko,.038*s,.15,-.065,.006,.008,.008);
  }
}

function kachna(m) {
  const {oval,tyc,kloub}=m;
  // Barevné plochy kačera i samice sdílejí geometrii, modré zrcátko
  // na křídle se objeví u obou.
  oval(-30,0,.057,.032,.116,.111,.251,.051);
  oval(-33,0,.085,-.107,.11,.119,.124,-.18);
  oval(tmava,0,.09,.241,.077,.054,.1,-.28);
  kloub(7,0,.146,-.124);
  oval(-31,0,.208,-.139,.058,.081,.059,-.22);
  oval(-31,0,.258,-.164,.075,.069,.081);
  oval(-32,0,.243,-.259,.041,.016,.072,-.157);
  oval(0x302620,0,.232,-.324,.015,.01,.009);
  oval(-34,0,.178,-.132,.064,.013,.067,.12);
  for(const s of [-1,1]) {
    oval(oko,.066*s,.271,-.188,.009,.012,.014);
    oval(svetla,.074*s,.276,-.194,.002,.003,.003);
    tyc(0x422c21,[s*.02,.253,-.261],[s*.017,.254,-.282],.003);
    kloub();
    oval(-30,.076*s,.109,.054,.047,.064,.165,.14);
    oval(0xf6f1dc,.113*s,.108,.103,.015,.029,.06,.12);
    oval(0x284479,.119*s,.109,.104,.013,.023,.043,.12);
    for(let i=0;i<7;i++) {
      const z=-.036+i*.028;
      oval(-35,.119*s,.129,z,.008,.016,.005,-.59);
    }
  }
}

function pes(m) {
  const {oval,tyc,kloub}=m;
  const srst=-36, usi=-37;
  oval(srst,0,.389,.021,.153,.176,.337,.016);
  oval(srst,0,.39,-.176,.154,.193,.173);
  oval(0xffeed9,0,.373,-.246,.124,.169,.116,-.31);
  oval(srst,0,.491,-.233,.134,.193,.136,-.5);
  nohy(m,srst,.099,.377,.214,.057,0xefe1ce);
  kloub(8,0,.471,.314);
  tyc(srst,[0,.472,.285],[0,.556,.539],.047);
  tyc(svetla,[0,.553,.528],[0,.679,.651],.048,true);
  kloub();
  oval(0x2479a7,0,.528,-.251,.139,.043,.149,.38);
  oval(0xfcbb37,0,.479,-.377,.031,.039,.012);
  kloub(7,0,.518,-.227);
  oval(srst,0,.632,-.321,.138,.143,.152,-.23);
  oval(svetla,0,.583,-.433,.09,.069,.111,-.13);
  oval(tmava,0,.55,-.449,.081,.022,.092);
  oval(0xe48687,0,.522,-.497,.033,.044,.024,-.48);
  oval(0x2d2627,0,.607,-.538,.049,.031,.027);
  for(const s of [-1,1]) {
    oval(usi,.135*s,.639,-.295,.045,.119,.076,.25,s*.18);
    oval(0x47312a,.085*s,.658,-.431,.019,.023,.019);
    oval(svetla,.089*s,.665,-.447,.006,.006,.004);
    oval(0xf4ddba,.083*s,.697,-.422,.025,.01,.008,.1,-s*.19);
  }
  // Skutečný koncový bod vodítka je v souřadnicích ruky člověka.
  kloub(42);
  for(let i=0;i<10;i++) tyc(0x293f4c,[0,0,i*.1],[0,0,(i+1)*.1],.0083);
}

// Jednotlivé letky se v sedu složí k bokům, prsty obejmou větev.
// Proti dlouhému zobáku vyvažuje trup vějíř peří na ocase.
function pralesniPtak(m,zoborozec) {
  const {oval,tyc,kloub,pas}=m;
  const kridlo=0x18202a,svetlo=zoborozec?0xf9db94:0xf9e571;
  const telo=zoborozec ? 0x30292b:0x172327;
  oval(telo,0,.137,.025,.089,.092,.159,.521);
  oval(svetlo,0,.159,-.071,.078,.091,.081,.376);
  oval(zoborozec?svetla:0xb5331f,0,.084,.093,.062,.047,.093,.48);
  for(const s of [-1,1]) {
    kloub(s,.031*s,.093,.026);
    const noha=zoborozec?0x53534d:0x5d8491;
    tyc(noha,[.031*s,.094,.026],[.033*s,.014,-.018],.011);
    for(const k of [-1,1]) {
      tyc(noha,[.033*s,.014,-.018],[.032*s+k*.011,.006,-.053],.0055);
      tyc(noha,[.033*s,.014,-.018],[.031*s+k*.009,.002,.034],.0055);
    }
    kloub(38,0,.088,.119);
    for(let j=0;j<3;j++)
      pero(m,s,j===0&&zoborozec?svetla:kridlo,0x303036,.01,.021+.026*j,.073-.002*j,.094,.333-.014*j,.027);
    kloub(s*35,s*.054,.147,.025);
    oval(kridlo,.066*s,.157,.045,.038,.057,.127,.533);
    oval(0x2c363a,.089*s,.158,.061,.018,.036,.091,.61);
    if(zoborozec) oval(svetla,.094*s,.153,.106,.007,.029,.028,.44);
    kloub(s*34,.062*s,.171,-.02);
    for(let j=0;j<10;j++) {
      const t=j/9;
      pero(m,s,kridlo,0x322d27,.041,.44-.196*t*t,.186-.001*j,-.082+.017*j,-.064+.225*t,.037);
      pero(m,s,zoborozec && j<6 ? svetla:0x303936,0x36302a,.034,.251-.07*t*t,.194-.001*j,-.083+.016*j,-.037+.162*t,.032);
    }
  }
  kloub(43,0,.196,-.059);
  oval(telo,0,.234,-.071,.077,.082,.089);
  oval(svetlo,0,.211,-.113,.069,.061,.069);
  const druh=zoborozec?0xe2ad54:0xef8e16;
  for(const s of [-1,1]) {
    oval(zoborozec?0xae7045:0x488baf,s*.068,.25,-.103,.011,.029,.036);
    oval(0xf4c449,s*.075,.253,-.108,.008,.017,.017);
    oval(oko,s*.081,.254,-.109,.006,.012,.012);
    oval(svetla,s*.086,.261,-.113,.002,.003,.003);
    const rady=[[.13,.263,.052,.044],[.168,.272,.05,.043],[.232,.274,.039,.037],
      [.294,.265,.022,.031],[.331,.238,.012,.018],[.341,.209,.002,.002]].map(([z,y,w,h])=>
        [[0,y-h,-z],[.82*s*w,y-.69*h,-z],[s*w,y+.095*h,-z],[.78*s*w,y+.69*h,-z],[0,y+h,-z]]);
    pas(druh,rady.slice(0,4),s>0);
    pas(zoborozec?0xb27230:0x241e1b,rady.slice(3),s>0);
    tyc(0x61341a,[s*.049,.239,-.154],[s*.021,.244,-.294],.0032);
  }
  if(zoborozec) oval(0xd38f36,0,.315,-.173,.031,.036,.08,.096);
}

// Malpa sedí na větvi, obě chodidla zůstávají u kůry. Hlava,
// paže s plodem a zahnutý ocas mají oddělené osy pohybu.
function malpa({oval,tyc,kloub}) {
  const srst=0x6a462f,ruka=0x302427,hlava=0x3a2a27,tvar=0xc18a60;
  oval(srst,0,.194,.022,.118,.185,.126,-.182);
  oval(0xb1885d,0,.204,-.051,.105,.148,.086,-.191);
  for(const s of [-1,1]) {
    oval(srst,s*.089,.096,-.003,.061,.083,.086,-.26);
    tyc(hlava,[s*.137,.116,-.036],[s*.112,.026,-.036],.033);
    oval(ruka,s*.112,.013,-.009,.038,.022,.046);
    for(let j=0;j<4;j++) tyc(ruka,[s*(.093+j*.012),.011,-.016],[s*(.093+j*.012),-.038,-.069],.006);
    kloub(s*45,.082*s,.303,-.038);
    tyc(srst,[.082*s,.303,-.038],[.132*s,.206,-.146],.046);
    tyc(hlava,[.132*s,.206,-.146],[.067*s,.228,-.254],.033);
    oval(ruka,.058*s,.233,-.249,.029,.028,.043);
    if(s>0) oval(0xefaa21,.049,.245,-.254,.035,.038,.034);
  }
  kloub(44,0,.309,.006);
  oval(hlava,0,.365,-.041,.097,.097,.103);
  oval(0xb48253,0,.356,-.105,.076,.084,.062);
  oval(tvar,0,.324,-.141,.053,.044,.048);
  oval(hlava,0,.34,-.181,.021,.012,.01);
  tyc(hlava,[-.021,.312,-.186],[.021,.312,-.186],.003);
  for(const s of [-1,1]) {
    oval(hlava,.088*s,.363,-.031,.02,.034,.016);
    oval(tvar,.093*s,.364,-.041,.016,.024,.011);
    oval(0x966344,.038*s,.388,-.141,.035,.028,.021);
    oval(oko,.038*s,.385,-.155,.017,.018,.012);
    oval(svetla,.043*s,.391,-.165,.005,.005,.004);
    oval(hlava,.044*s,.433,-.051,.042,.034,.079,-.18);
  }
  kloub(46,0,.119,.078);
  let p=[0,.119,.078];
  for(let i=1;i<=16;i++) {
    const t=i/16;
    const q=[.047*Math.sin(5.4*t),.105-.414*t+.094*Math.sin(6.6*t),.085+.123*Math.sin(2.84*t)+.132*t];
    tyc(i<7?srst:hlava,p,q,.032-.019*t);
    p=q;
  }
}

function racekMorsky(m) {
  const {oval,tyc,kloub}=m;
  oval(0xfffdf7,0,.024,.026,.086,.084,.218,.193);
  kloub(36,0,.064,-.127);
  oval(0xfffdf9,0,.099,-.164,.061,.061,.085);
  tyc(0xebaf38,[0,.084,-.217],[0,.074,-.303],.021,true);
  for(const s of [-1,1]) {
    oval(oko,s*.054,.108,-.188,.008,.007,.008);
    kloub(38,0,.038,.172);
    for(let i=0;i<3;i++) pero(m,s,svetla,svetla,.013,.024+.033*i,.05,.122,.311-.014*i,.023);
    kloub(30*s,.06*s,.055,-.036);
    for(let i=0;i<7;i++) pero(m,s,0xaab7be,0xf7f6f1,.036,.302,.058+.002*i,-.083+.028*i,-.109+.024*i,.043);
    kloub(31*s,.286*s,.056,-.07);
    for(let i=0;i<8;i++) {
      const t=i/7;
      pero(m,s,i<3?tmava:0x9ca8b1,i<3?tmava:0xf9f7f2,.266,.634-.22*t*t,.065+.001*i,-.11+.024*i,.019+.131*t,.036);
      pero(m,s,0xb6c1ca,0xf9f8ee,.236,.442-.131*t*t,.073+.001*i,-.105+.022*i,-.061+.11*t,.029);
    }
  }
}

export const priroda={ara,malpa,racekMorsky,tukan:m=>pralesniPtak(m,false),zoborozec:m=>pralesniPtak(m,true),holub,pevec,kachna,pes,tapir,kapybara,liska,morfo:m=>motyl(m,true),motyl:m=>motyl(m,false)};

export const pohybPrirody=`
attribute vec4 kloub;
attribute vec4 provozZ;
attribute vec3 zivot;
attribute float povrchZ;
uniform float zCas;
mat3 kridlo(float a){
  float c=cos(a), s=sin(a);
  return mat3(c,s,0., -s,c,0., 0.,0.,1.);
}
mat3 pohybZ(){
  float i=abs(kloub.w), s=sign(kloub.w), cas=zCas+zivot.z*20.;
  float a=0., b=0., f=zivot.x, krok=zivot.y;
  if(i==30.) return kridlo(s*(.236+.72*krok*sin(f)));
  if(i==31.) return kridlo(s*(.073+.995*krok*sin(f-.39)));
  if(i==32.) return kridlo(s*(.457+.813*sin(f)));
  if(i==34.) return kridlo(s*(.11+1.16*sin(f)));
  if(i==1.) a=s*.34*sin(f)*krok;
  if(i==7.) {
    b=.224*sin(.78*cas);
    a=-(1.-.84*krok)*.765*smoothstep(-.4,.51,sin(1.36*cas));
  }
  if(i==8.) b=.36*sin(2.94*cas);
  if(i==36.) b=.167*sin(1.68*cas);
  if(i==37.) {
    b=.48*sin(2.07*cas);
    a=-1.45*(1.-provozZ.y)*pow(max(0.,cos(cas*4.8)),5.);
  }
  if(i==38.) a=.067*sin(f-.85);
  if(i==43.) { b=.57*sin(1.47*cas); a=.166*sin(1.95*cas); }
  if(i==44.) { b=.79*sin(cas)+.19*cos(2.93*cas); a=-.21+.171*sin(2.89*cas); }
  if(i==45.) a=s>0. ? .76*smoothstep(-.26,.94,sin(2.*cas)) : -.68+.093*sin(1.79*cas);
  if(i==46.) b=.454*sin(1.36*cas)+.239*sin(1.16*cas);
  float ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b);
  return mat3(cb,0.,-sb, sb*sa,ca,cb*sa, sb*ca,-sa,cb*ca);
}
vec3 telo(vec3 pos) {
  float i=abs(kloub.w), s=sign(kloub.w);
  if(i==31.) {
    vec3 kost=vec3(.226*s,.001,-.034);
    pos+=kridlo(s*(.236+.72*zivot.y*sin(zivot.x)))*kost-kost;
  }
  if((i==34. && provozZ.y<.03) || (i==35. && provozZ.y>=.03)) return vec3(0.,.14,0.);
  if(i==37.) pos.z-=.026*sin(zivot.x);
  if(i==42.) {
    float u=pos.z;
    vec3 uvaz=vec3(0.,.572,-.189);
    vec3 voditko=provozZ.xyz-uvaz;
    vec3 bok=normalize(cross(voditko,vec3(0.,1.,0.)));
    vec3 normal=normalize(cross(bok,voditko));
    pos=uvaz+voditko*u+bok*pos.x+normal*pos.y;
    pos.y-=u*(1.-u)*provozZ.w;
  }
  return pos;
}`;
