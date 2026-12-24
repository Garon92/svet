// Jednotkou je metr. Siluetu oděvu a končetin tvoří proměnlivé průřezy.
// Kloub označuje část, která se bude otáčet kolem společného bodu.
import { omez } from './prostor.js?v=ea83af42';
import { snezi } from './zivot-teplota.js?v=ea83af42';
export { teplotaProOdev } from './zivot-teplota.js?v=ea83af42';
import { postoj } from './kroky.js?v=ea83af42';

const plet=-1, triko=-2, vlasy=-8, kalhoty=-9, doplnek=-10, spodniRukav=-24, nohavice=-25;
const tmava=0x202c38, bila=0xf5eddc, kuze=0x7d4428, zip=0x99a6a8;
export const destniky = new Set(['cesta','nakup','vylet','telefon','ceka']);
// Nezávisle losujeme účes, stavbu těla i osobní oděvní doplňky.
// Osvětlení a počasí v průběhu hry nemění identitu postavy.
const dlouhe=-41, culik=-42, kudrny=-43, vousy=-44, obruba=-45, kabatZ=-46, lem=-47;
export const lide = new Set(['cesta','beh','foto','nakup','ceka','rozhovor','lavicka','vylet','telefon',
  'plaz','odpocinek','plavec','brodeni','dite','spolu','vyloha','cestujici']);
const koupani=new Set(['plaz','odpocinek','plavec','brodeni']);

// Široce se překrývající herní palety. Posun preferovaného tónu je
// plynulý podle zeměpisné šířky. Neukládáme rasy ani složení populace.
export function paletaMista(data) {
  const lat=Math.abs(data.origin?.[1]??33);
  const t=omez((54-lat)/39,0,1);
  return t*t*(3-2*t);
}

function hlava({profil,kloub,tyc,oval,box},typ) {
  kloub(3,0,1.485,0);
  profil(plet,[
    [1.511,.026,.038,0,-.053],[1.522,.045,.059,0,-.041],
    [1.537,.064,.073,0,-.029],[1.566,.076,.085,0,-.018],
    [1.594,.084,.093,0,-.011],[1.618,.083,.101,0,-.006],
    [1.64,.085,.104,0,-.007],[1.677,.084,.099,0,-.004],
    [1.711,.066,.083,0,.002],[1.735,.025,.042],
  ],16);
  for(const s of [-1,1]) {
    oval(plet,s*.084,1.603,.001,.012,.026,.016);
    // Bělmo a duhovka sdílejí osu mrknutí.
    oval(-11,s*.034,1.617,-.1,.0142,.0057,.0038);
    oval(-12,s*.034,1.617,-.104,.0055,.0056,.0033);
    tyc(vlasy,[.021*s,1.619,-.105],[.037*s,1.622,-.104],.0014);
    tyc(vlasy,[.019*s,1.633,-.111],[.044*s,1.636,-.098],.0036);
    tyc(vlasy,[.044*s,1.636,-.098],[.054*s,1.632,-.089],.0029);
    tyc(0x824138,[0,1.555,-.105],[s*.019,1.559,-.101],.0024);
    if(!koupani.has(typ) && typ!=='vylet' && typ!=='lavicka') {
      box(obruba,.035*s,1.617,-.113,.031,.019,.003);
      tyc(obruba,[.065*s,1.625,-.11],[.091*s,1.623,.008],.0028);
      tyc(obruba,[0,1.62,-.116],[.018*s,1.622,-.111],.003);
    }
  }
  // Nos s plynulým přechodem od kořene ke špičce a plnější spodní ret.
  profil(plet,[[1.576,.013,.011,0,-.105],[1.586,.012,.017,0,-.111],
    [1.608,.008,.01,0,-.104],[1.63,.011,.007,0,-.101]],8);
  oval(0xa06254,0,1.551,-.102,.014,.003,.004);
  if(typ==='plavec') return;
  if(typ!=='dite') profil(vousy,[[1.504,.022,.035,0,-.058],[1.518,.055,.061,0,-.047],
    [1.539,.07,.07,0,-.035],[1.548,.072,.062,0,-.03]],10);
  profil(vlasy,[
    [1.552,.064,.047,0,.046],[1.607,.091,.069,0,.035],
    [1.655,.094,.102,0,.009],[1.684,.094,.117,0,-.004],
    [1.721,.082,.103,0,.007],[1.749,.044,.055,0,.012],[1.753,.016,.022],
  ],10);
  // Několik střihů ve stejné instanci. Volbu provede shader z jednoho
  // parametru účesu, společného pro všechny vrcholy téže hlavy.
  profil(dlouhe,[[1.395,.088,.048,0,.083],[1.477,.109,.067,0,.074],
    [1.561,.096,.071,0,.041],[1.679,.089,.092,0,.016]],10);
  for(const s of [-1,1]) {
    oval(dlouhe,.084*s,1.542,-.006,.023,.132,.046,-.139);
    if(!['beh','foto','vylet','dite'].includes(typ)) {
      oval(kudrny,.064*s,1.685,.014,.052,.065,.09,-.196);
      oval(kudrny,.042*s,1.722,-.029,.067,.057,.085,.19);
      oval(kudrny,.012*s,1.727,-.025,.064,.061,.092,.03);
    }
  }
  oval(culik,0,1.599,.109,.061,.069,.056);
  oval(culik,.012,1.493,.126,.037,.113,.048,-.22);
  oval(vlasy,-.036,1.696,-.053,.058,.044,.061,.28);
  if(typ==='foto' || typ==='vylet' || typ==='beh' || typ==='odpocinek' || typ==='dite') {
    const lak=typ==='foto'?0xc99858:typ==='dite'?-16:doplnek;
    oval(lak,0,1.71,0,.111,.075,.126);
    oval(lak,0,1.687,typ==='foto'||typ==='odpocinek'?-.01:-.119,typ==='foto'||typ==='odpocinek' ? .171:.091,.01,typ==='foto'||typ==='odpocinek' ? .179:.073);
    if(typ==='foto') oval(kuze,0,1.695,0,.113,.017,.127);
  }
  if(typ==='lavicka' || typ==='vylet' || typ==='odpocinek') {
    for(const s of [-1,1]) {
      box(tmava,.037*s,1.618,-.111,.036,.021,.004);
      box(0x416579,.037*s,1.618,-.116,.031,.016,.002);
      tyc(tmava,[.072*s,1.626,-.109],[.094*s,1.625,.008],.003);
    }
  }
}

function trup({profil,tyc,oval,box,kloub},typ) {
  const beh=typ==='beh', kabat=['vylet','lavicka','telefon'].includes(typ);
  const svetr=typ==='nakup' || typ==='ceka';
  const w=beh ? .16 : svetr || typ==='dite' ? .158 : .174;
  kloub();
  profil(kalhoty,[[.866,.137,.084],[.926,.171,.124,0,.006],[.984,.163,.116],[1.047,.149,.106]],10);
  profil(triko,[
    [kabat ? .932:.998,w,.125],[1.031,w-.005,.122],[1.146,w-.021,.101],
    [1.272,w,.124,0,-.006],[1.367,w+.015,.118,0,-.007],
    [1.419,w+.014,.087],[1.458,.098,.069],[1.474,.062,.058],
  ],10);
  profil(plet,[[1.429,.073,.07],[1.508,.052,.054],[1.576,.061,.067]]);
  oval(beh ? bila : doplnek,0,1.459,0,.083,.021,.078);
  // Zateplená bunda sahá přes boky a vytváří jinou siluetu než tričko.
  profil(kabatZ,[[.9,w+.019,.136],[.953,w+.03,.143],[1.08,w+.016,.131],
    [1.177,w+.012,.121],[1.302,w+.031,.147],[1.395,w+.026,.145],
    [1.44,.15,.097],[1.478,.086,.069]],12);
  for(const y of [1.022,1.103,1.191,1.277,1.357]) {
    oval(lem,0,y,y<1.24?-.13:-.153,.014,.014,.009);
  }
  for(const s of [-1,1]) {
    tyc(lem,[.132*s,1.115,-.098],[.094*s,1.033,-.124],.008);
    tyc(lem,[.092*s,1.454,-.084],[.026*s,1.377,-.156],.014);
  }
  if(!beh && !kabat && !svetr) {
    for(const s of [-1,1]) tyc(doplnek,[.078*s,1.455,-.052],[.012*s,1.407,-.118],.011);
    for(const y of [1.35,1.311,1.271]) oval(doplnek,0,y,-.132,.008,.009,.006);
  }
  if(kabat) {
    for(const s of [-1,1]) {
      tyc(doplnek,[.086*s,1.449,-.064],[.016*s,1.292,-.129],.014);
      tyc(tmava,[.11*s,1.11,-.084],[.072*s,1.045,-.111],.007);
    }
    tyc(zip,[0,1.293,-.127],[0,1.02,-.122],.005);
  }
  if(svetr) {
    for(const h of [1.265,1.296,1.327]) profil(doplnek,[
      [h-.007,w+.016,.131,0,-.007],[h+.007,w+.016,.131,0,-.007]
    ],10);
  }
  if(['spolu','cesta','rozhovor','nakup','vyloha','ceka','telefon'].includes(typ)) {
    // Látka od pasu ke kolenům dostane při kroku prostor před koleny.
    profil(-54,[[.561,.213,.169],[.604,.207,.158],[.748,.192,.147],
      [.886,.185,.132],[.934,.177,.129],[1.018,.16,.122]],14);
  }
  if(typ==='cesta' || typ==='foto' || typ==='vylet' || typ==='dite') {
    const platno = typ==='vylet' ? 0x7d4930 : typ==='dite'?-16:0x315166;
    profil(platno,[[1.006,.108,.053,0,.157],[1.042,.147,.079,0,.163],
      [1.291,.145,.089,0,.159],[1.366,.112,.061,0,.135],[1.382,.055,.034,0,.134]],8);
    box(doplnek,0,1.138,.244,.092,.084,.025);
    box(kuze,0,1.177,.266,.093,.017,.009);
    box(zip,0,1.162,.272,.016,.017,.005);
    for(const s of [-1,1]) {
      tyc(platno,[.13*s,1.083,-.078],[s*.133,1.246,-.11],.016);
      tyc(platno,[.13*s,1.246,-.11],[s*.134,1.441,-.069],.021);
      tyc(platno,[.134*s,1.441,-.069],[.12*s,1.332,.184],.021);
    }
  }
  if(typ==='foto') {
    kloub(18,0,1.29,-.337);
    box(tmava,0,1.29,-.337,.092,.055,.043);
    box(0x354758,0,1.346,-.332,.044,.015,.025);
    tyc(0x738a94,[0,1.29,-.38],[0,1.29,-.438],.041);
    tyc(0x234456,[0,1.29,-.431],[0,1.29,-.445],.034);
  }
}

// Zápěstí má vlastní osu odlišnou od lokte. Směrem ke špičkám se
// prsty zužují a při úchopu telefonu nebo tašky stáčejí k dlani.
function dlan(profil,kloub,typ,s) {
  const drzi=s>0 && ['nakup','telefon','ceka','vyloha','cestujici'].includes(typ);
  const k=drzi||typ==='beh'?.035:.009;
  kloub(s*19,.224*s,.853,0);
  profil(plet,[[.768,.017,.036,s*.218,-.004],[.788,.023,.042,s*.222,-.006],
    [.828,.025,.037,s*.222,-.004],[.868,.029,.035,.224*s]],8);
  profil(plet,[[.764,.006,.007,s*.196,-.053],[.79,.011,.012,s*.201,-.047],
    [.808,.016,.018,s*.207,-.032],[.829,.011,.014,s*.214,-.017]],6);
  for(let i=0;i<4;i++) {
    const z=-.032+.018*i, l=[.066,.073,.065,.052][i];
    profil(plet,[
      [.776-l+k*.65,.006,.006,s*(.213-k),z],
      [.776-.7*l+k*.18,.008,.008,s*(.219-k*.57),z],
      [.777-.31*l,.009,.009,s*.221,z],[.794,.011,.01,s*.219,z]
    ],5);
  }
}

function kufr({box,tyc,kloub}) {
  kloub(26);
  const x=.287;
  for(const s of [-1,1]) {
    tyc(zip,[x+s*.074,.817,.208],[x+s*.074,.421,.38],.009);
    tyc(tmava,[x+s*.115,.045,.597],[x+s*.141,.045,.597],.044);
  }
  tyc(tmava,[x-.113,.816,.208],[x+.073,.816,.208],.016);
  box(-16,x,.287,.498,.159,.221,.111,-.352);
  for(const z of [-1,1]) box(tmava,x+.159*z,.287,.498,.005,.221,.109,-.352);
  for(let i=-2;i<=2;i++) tyc(tmava,[x+.049*i,.185,.649],[x+.049*i,.466,.546],.006);
  box(zip,x,.389,.581,.049,.022,.009,-.352);
}

function ruka({profil,tyc,oval,box,kloub},typ,s) {
  if(typ==='foto') {
    kloub(5,0,1.402,0);
    const loket=[.228*s,1.156,-.113], ruka=[.102*s,1.289,-.334];
    tyc(triko,[.174*s,1.398,0],loket,.062);
    oval(triko,.179*s,1.392,-.01,.066,.069,.076);
    tyc(spodniRukav,loket,ruka,.041);
    oval(plet,...ruka,.039,.049,.038);
    return;
  }
  const hodinky=typ==='lavicka' || typ==='telefon';
  kloub(s*2,.183*s,1.397,0);
  profil(triko,[
    [1.215,.052,.059,s*.216],
    [1.246,.061,.071,.213*s],[1.369,.069,.074,.189*s],[1.414,.053,.058,.176*s],
    [1.438,.025,.041,.161*s],
  ]);
  profil(spodniRukav,[[1.059,.047,.051,.226*s],
    [1.096,.049,.05,.226*s],[1.179,.053,.058,.219*s],[1.241,.051,.056,.216*s]]);
  oval(triko,.171*s,1.391,0,.061,.048,.067);
  oval(doplnek,.215*s,1.222,0,.054,.012,.062);
  kloub(s*16,.226*s,1.092,0);
  profil(spodniRukav,[
    [.853,.035,.038,.224*s],[.925,.038,.045,.227*s],[1.035,.051,.056,.231*s],
    [1.095,.049,.051,.226*s],[1.13,.027,.039,.225*s],
  ]);
  if(hodinky || typ==='beh') oval(hodinky ? doplnek : tmava,.224*s,.869,0,.039,.018,.042);
  dlan(profil,kloub,typ,s);
  if(typ==='nakup' && s>0) {
    kloub(17,.222,.795,-.006);
    for(const z of [-.126,.126]) tyc(kuze,[.225,.795,-.01],[.264,.673,z],.011);
    box(0xe4b86c,.266,.547,0,.079,.13,.166);
    box(0xce6844,.266,.512,0,.081,.017,.167);
    oval(0x5c8d41,.283,.703,.023,.042,.118,.043,-.27);
    oval(0x385835,.268,.692,-.063,.046,.09,.037,.41);
    oval(0xd89646,.252,.699,.109,.046,.153,.045,-.15);
  } else if((typ==='telefon'||typ==='ceka') && s>0) {
    box(tmava,.216,.776,-.061,.014,.044,.081,-.42);
    box(0x8ac9d9,.2,.776,-.061,.003,.04,.074,-.42);
  } else if(typ==='vyloha' && s>0) {
    kloub(17,.222,.795,-.006);
    for(const z of [-.077,.077]) tyc(kuze,[.216,.785,-.009],[.253,.663,z],.005);
    box(0xd19b63,.256,.552,0,.064,.123,.123);
    box(doplnek,.257,.584,0,.065,.014,.122);
    box(kuze,.257,.659,0,.065,.006,.123);
  }
}

function noha({profil,oval,box,kloub},typ,s) {
  const x=.092*s, beh=typ==='beh';
  kloub(s,x,.915,0);
  profil(kalhoty,[
    [beh ? .689:.585,.064,.073,x],[.67,.074,.083,x],
    [.839,.086,.095,x],[.925,.08,.105,x],[.988,.065,.082,x],
  ]);
  profil(nohavice,[[.451,.049,.048,x],[.484,.054,.06,x],[.536,.055,.06,x],[.69,.069,.08,x]]);
  kloub(4*s,x,.483,0);
  profil(nohavice,[
    [.092,.045,.048,x],[.185,.044,.05,x],[.349,.058,.068,x,.012],
    [.434,.049,.055,x],[.476,.054,.06,x],[.493,.053,.059,x],[.515,.041,.045,x],
  ]);
  if(beh) oval(bila,x,.138,0,.047,.058,.053);
  kloub(15*s,x,.088,0);
  profil(beh ? doplnek : tmava,[
    [.019,.057,.132,x,-.049],[.054,.058,.131,x,-.047],[.092,.052,.082,x,-.009],[.117,.047,.054,x],
  ]);
  profil(bila,[[0,.054,.124,x,-.05],[.015,.057,.131,x,-.05],[.025,.057,.129,x,-.05]],10);
  for(let i=0;i<3;i++) box(bila,x,.073+.008*i,-.102+.018*i,.028,.004,.005);
}

// Jednodílný sportovní oděv s barevnými panely a plavecké šortky.
// Paže, ramena a bosá chodidla mají vlastní průřezy bez bot a rukávů.
function plavky(m,typ) {
  const {profil,tyc,oval,box,kloub,pas}=m;
  const panel=-48,sortky=-49,lemovka=-51;
  kloub();
  profil(sortky,[[.856,.134,.094],[.904,.166,.126],[.953,.162,.109],[1.022,.146,.11]],12);
  profil(panel,[[.992,.149,.114],[1.076,.143,.106],[1.166,.134,.096],
    [1.285,.169,.117,0,-.013],[1.345,.176,.124,0,-.009],[1.398,.177,.101],
    [1.442,.133,.071],[1.472,.064,.057]],12);
  profil(plet,[[1.437,.067,.066],[1.517,.052,.054],[1.577,.063,.068]]);
  oval(lemovka,0,1.456,0,.088,.014,.067);
  for(const s of [-1,1]) {
    tyc(lemovka,[.113*s,1.432,-.042],[.083*s,1.298,-.124],.011);
    tyc(lemovka,[.077*s,1.298,-.124],[.136*s,1.191,-.038],.014);
    tyc(lemovka,[.139*s,1.181,-.032],[.122*s,1.035,-.068],.008);
    const x=.091*s;
    kloub(s*2,.183*s,1.397,0);
    oval(plet,.178*s,1.386,.002,.058,.068,.071);
    profil(plet,[[1.066,.041,.046,.226*s],[1.149,.045,.054,.222*s],[1.281,.058,.062,.197*s],
      [1.38,.061,.068,.178*s],[1.428,.046,.058,.169*s]]);
    kloub(s*16,.226*s,1.092,0);
    profil(plet,[[.85,.034,.037,.223*s],[.93,.038,.045,.227*s],[1.035,.051,.056,.231*s],
      [1.095,.049,.051,.226*s],[1.13,.027,.039,.225*s]]);
    dlan(profil,kloub,typ,s);
    kloub(s,x,.915,0);
    profil(sortky,[[.735,.078,.081,x],[.839,.086,.099,x],[.924,.081,.109,x],[.99,.062,.086,x]]);
    oval(bila,x,.742,0,.079,.014,.085);
    profil(plet,[[.45,.055,.061,x],[.546,.056,.064,x],[.69,.071,.082,x],[.812,.076,.087,x]]);
    kloub(s*4,x,.483,0);
    profil(plet,[[.073,.028,.034,x],[.179,.031,.042,x],[.337,.054,.061,x,.019],
      [.434,.046,.051,x],[.488,.056,.067,x],[.516,.044,.057,x]]);
    kloub(s*15,x,.088,0);
    profil(plet,[[.004,.044,.113,x,-.055],[.024,.049,.119,x,-.053],
      [.052,.045,.089,x,-.025],[.079,.035,.047,x,.004],[.116,.029,.039,x]]);
  }
  hlava(m,typ);
  if(typ==='plavec') {
    oval(sortky,0,1.693,.014,.106,.083,.124);
    for(const s of [-1,1]) {
      oval(tmava,.037*s,1.617,-.108,.039,.022,.014);
      oval(0x55abaf,.036*s,1.617,-.118,.029,.013,.008);
      tyc(tmava,[.069*s,1.618,-.11],[.099*s,1.625,.048],.005);
    }
    return;
  }
  if(typ!=='odpocinek') return;
  kloub(24);
  box(-50,0,.793,-.317,.48,.008,.957);
  for(const z of [-1.17,.54]) for(const u of [-.04,.04]) box(bila,0,.803,z+u,.478,.003,.021);
  // Skládací slunečník patří jen části položek. Drží se na závětrné
  // straně za sedící postavou, vodní hrana zůstává volná.
  kloub(25);
  const x=.66,z=.58;
  tyc(0xb59664,[x,.74,z],[x,3.012,z],.021);
  for(let i=0;i<12;i++) {
    function paprsek(k) {
      const t=k*Math.PI/6,dx=Math.sin(t),dz=Math.cos(t);
      return [[x,3,z],[x+.67*dx,2.911,z+.67*dz],[x+1.24*dx,2.646,z+1.24*dz],
        [x+1.23*dx,2.566,z+1.23*dz]];
    }
    const p=[paprsek(i),paprsek(i+1)];
    const lak=i%2 ? 0xf6e2b9:-50;
    pas(lak,p); pas(lak,p,true);
    if(!(i%2)) tyc(0xdac9b1,[x,2.58,z],p[0][1],.008);
  }
  oval(0xe4c6a9,x,3.012,z,.048,.036,.048);
}

// Ve vzdálenosti řádově desítek metrů zabere celá dlaň jediný pixel.
// Zachováme stejné kosterní body, počasí, barvy a předměty v rukou.
function clovekZdalky(m,typ) {
  const {profil,kloub,tyc,oval,box}=m;
  const beh=typ==='beh', foto=typ==='foto';
  profil(kalhoty,[[.876,.143,.106],[.928,.171,.12],[1.028,.154,.105]],6);
  profil(triko,[[.978,.168,.125],[1.152,.152,.108],[1.384,.191,.132],[1.465,.074,.061]],6);
  profil(kabatZ,[[.911,.192,.148],[1.392,.214,.15],[1.478,.094,.069]],6);
  if(['spolu','cesta','rozhovor','nakup','vyloha','ceka','telefon'].includes(typ))
    profil(-54,[[.561,.213,.169],[.886,.185,.132],[1.018,.16,.122]],8);
  if(['cesta','foto','vylet','dite'].includes(typ))
    box(typ==='dite'?-16:typ==='vylet'?0x7d4930:0x315166,0,1.193,.168,.139,.174,.086);
  kloub(3,0,1.485,0);
  profil(plet,[[1.45,.052,.054],[1.51,.055,.064],[1.574,.084,.103,0,-.013],[1.653,.085,.104]],6);
  profil(vlasy,[[1.641,.093,.117],[1.71,.089,.111],[1.755,.048,.057]],7);
  oval(dlouhe,0,1.542,.061,.102,.136,.083);
  if(foto||typ==='vylet'||beh||typ==='dite') {
    oval(typ==='dite'?-16:doplnek,0,1.71,0,.112,.077,.124);
    box(doplnek,0,1.685,-.124,.083,.01,.054);
  } else {
    kloub(23,0,1.485,0);
    oval(doplnek,0,1.692,0,.116,.113,.132);
  }
  if(destniky.has(typ)) m.destnik();
  if(typ==='cestujici') kufr(m);
  for(const s of [-1,1]) {
    const x=.092*s;
    kloub(s,x,.915,0);
    tyc(kalhoty,[x,.943,0],[x,beh?.689:.585,0],.084);
    tyc(nohavice,[x,.69,0],[x,.454,0],.062);
    kloub(4*s,x,.483,0);
    tyc(nohavice,[x,.494,0],[x,.09,0],.054);
    kloub(15*s,x,.088,0);
    box(tmava,x,.049,-.054,.057,.049,.123);
    if(foto) {
      kloub(5,0,1.402,0);
      tyc(triko,[.174*s,1.398,0],[.228*s,1.156,-.113],.062);
      tyc(spodniRukav,[.228*s,1.156,-.113],[.102*s,1.289,-.334],.044);
      kloub(18,0,1.29,-.337);
      box(tmava,0,1.29,-.337,.092,.055,.043);
      continue;
    }
    kloub(s*2,.183*s,1.397,0);
    tyc(triko,[.174*s,1.409,0],[.216*s,1.215,0],.067);
    oval(triko,.174*s,1.386,0,.064,.057,.073);
    tyc(spodniRukav,[.216*s,1.229,0],[.226*s,1.072,0],.054);
    kloub(s*16,.226*s,1.092,0);
    tyc(spodniRukav,[.226*s,1.107,0],[.224*s,.835,0],.047);
    oval(plet,.222*s,.795,-.006,.032,.087,.044);
    if(s>0 && (typ==='nakup'||typ==='vyloha')) {
      kloub(17,.222,.795,-.006);
      tyc(kuze,[.225,.795,0],[.264,.673,0],.016);
      box(0xe4b86c,.266,.547,0,.079,.13,.148);
    }
  }
}

export function clovek(m,typ) {
  if(koupani.has(typ)) return plavky(m,typ);
  if(m.zdalky) return clovekZdalky(m,typ);
  trup(m,typ);
  hlava(m,typ);
  if(typ==='cestujici') kufr(m);
  if(destniky.has(typ)) m.destnik();
  if(typ!=='beh') {
    m.kloub(22,0,1.436,0);
    m.oval(doplnek,0,1.468,0,.114,.057,.105);
    m.box(doplnek,-.073,1.353,-.144,.034,.122,.014,-.189);
    if(!['foto','vylet','dite'].includes(typ)) {
      m.kloub(23,0,1.485,0);
      m.oval(doplnek,0,1.699,-.006,.115,.101,.136);
      m.oval(doplnek,0,1.67,-.003,.118,.049,.138);
    }
  }
  for(const s of [-1,1]) {
    ruka(m,typ,s);
    noha(m,typ,s);
  }
}

// Postoj se spočítá jednou na viditelnou postavu. Pro každý její vrchol
// i stín stačí v shaderu přenést lokální souřadnice přes dva sousední klouby.
const nohy=[{},{}];
export function postavCloveka(sit,i,o,faze,cas,pocasi,teplotaMista=18,podlaha) {
  const beh=o.typ==='beh', sedi=o.typ==='lavicka', plave=o.typ==='plavec', lezi=o.typ==='odpocinek', dite=o.typ==='dite';
  const krok=o.krok, t=cas+o.barva*13.7;
  const h=postoj(nohy,faze,krok,beh ? 1 : 0,1,beh ? 1.04 : .682,0,false,o.vstupuje ? o.podlaha : podlaha);
  const attr=sit.geometry.attributes;
  const snih=snezi(pocasi);
  const mokro=pocasi && !snih ? pocasi.voda : 0;
  const destnik=destniky.has(o.typ) && !o.spoj && mokro>.14+1.12*(o.barva*31%1);
  o.destnik=destnik;
  const rozhled=o.prechazi && o.doPrechodu>-.3 ? .83*Math.sin((o.rozhlizi||0)*6.32) : 0;
  const pozdrav=o.mavani ? Math.max(0,Math.min(1,3.8*o.mavani,3.8*(1.72-o.mavani))) : 0;
  const partner=o.vyprava?.[0];
  const spolecne=partner && cas-partner.cas<.24 ? -.53*partner.pohled : 0;
  const pozoruje=o.obchod && krok<.2 ? .452*Math.sin(t*1.471) : 0;
  const kufr=o.typ==='cestujici' ? .915-h+(podlaha?.(.597)||0) : 0;
  attr.gestoZ.setXYZW(i,rozhled || (o.pohled||0)*.74 || spolecne || pozoruje,pozdrav,pozdrav*Math.sin(12.1*(o.mavani||0)),kufr);
  const teplota=pocasi?.zdroj?.teplota ?? teplotaMista;
  const zima=Math.max((14-teplota)*.078, snih ? 1 : 0);
  const teplo=o.plaz ? 1 : omez((teplota-2+(beh?6:0)+12*(o.barva*17%1-.5))/24,0,1);
  attr.vzhledZ.setXYZW(i,.853+.285*(o.barva*63%1),.817+.448*(o.barva*103%1),
    snih ? .035 : teplo,(dite?1:0)+o.barva*37%1);
  const cepice=zima>.19+.76*(o.barva*57%1);
  for(let j=0;j<2;j++) {
    const n=nohy[j], s=j ? 1 : -1;
    const r= j ? attr.pravaZ : attr.levaZ;
    if(plave) {
      // Kraul. Ramena se střídají o půl cyklu, kop je rychlejší než záběr.
      const a=4.26*t+(j?Math.PI:0);
      const kop=.139*Math.sin(3*a);
      r.setXYZW(i,kop,kop-.14-.146*Math.cos(3*a),-a,-a+.72*Math.sin(a));
      attr.postojZ.array[i*4+j]=-.99+kop;
      continue;
    }
    if(lezi) {
      r.setXYZW(i,1.972+s*.177,1.12-s*.172,-.32,.154+s*.135);
      attr.postojZ.array[i*4+j]=1.394;
      continue;
    }
    const spicka=sedi ? 0 : n.bota;
    const a=sedi ? 1.389 : n.stehno;
    const b=sedi ? .113+.094*s : a+n.ohyb;
    const kyv=Math.cos(2*Math.PI*faze+.16)*krok*s+.053*(1-krok)*Math.sin(t*1.68+s);
    let rameno=(beh ? .64:dite?.529:.322+.103*(o.barva*19%1))*kyv-(beh ? .721:.129);
    let loket=rameno+(beh?1.42+.143*kyv:.233+.106*kyv);
    if((o.typ==='rozhovor'||o.mluvi) && s>0) {
      const m=Math.max(0,Math.sin(t*1.03));
      rameno=-.056-.125*Math.sin(t*2.7);
      loket=.38+m*(1.18+.31*Math.sin(t*4.8));
    } else if(o.typ==='cestujici' && s>0) {
      rameno=-.427+.019*kyv;
      loket=-.293;
    } else if((o.typ==='nakup'||o.typ==='vyloha') && s>0) {
      rameno=.14*kyv-.04;
      loket=.119*kyv+.04;
    } else if(o.typ==='telefon'||o.typ==='ceka') {
      if(s>0) {
        rameno=.21-.31*(o.vstupuje || 0);
        loket=2.02+.059*Math.sin(2*t)-1.51*(o.vstupuje || 0);
      }
    } else if(sedi) {
      rameno=.77;
      loket=1.374;
    }
    if(destnik && s<0) {
      rameno=.23;
      loket=1.63;
    }
    if(pozdrav && s>0) {
      rameno+=(.97-rameno)*pozdrav;
      loket+=(2.78-loket)*pozdrav;
    }
    if(o.venci && s>0) {
      rameno=-.052;
      loket=1.222;
    }
    r.setXYZW(i,a,b,rameno,loket);
    attr.postojZ.array[i*4+j]=spicka;
  }
  if(plave || lezi) {
    attr.postojZ.array[i*4+2]=0;
    attr.postojZ.array[i*4+3]=lezi ? .195 : 0;
    if(plave) attr.gestoZ.setXYZ(i,1.184*Math.max(0,Math.sin(t*2.13))**4,-1,0);
    return lezi ? -.789 : 0;
  }
  attr.postojZ.array[i*4+2]=(cepice ? 1 : 0)+(sedi || o.typ==='telefon' || o.typ==='ceka' ? -.21*(1-(o.vstupuje||0)) : 0);
  attr.postojZ.array[i*4+3]=(destnik ? 1 : 0)+(beh ? -.142 : sedi ? -.164 : -.031*krok);
  return sedi ? .561-.915 : h-.915;
}

export const pohybLidi = `
attribute vec4 kloub;
attribute vec3 zivot;
attribute vec4 gestoZ;
attribute vec4 vzhledZ;
attribute vec4 levaZ, pravaZ, postojZ;
attribute float povrchZ;
uniform float zCas;
mat2 otoc(float a) { return mat2(cos(a),sin(a),-sin(a),cos(a)); }
mat3 pohybZ(){
  float i=abs(kloub.w), s=sign(kloub.w), cas=zCas+zivot.z*13.7;
  vec4 q=s>0.?pravaZ:levaZ;
  float a=0., b=0.;
  if(i==1.) a=q.x;
  if(i==4.) a=q.y;
  if(i==15.) a=s>0.?postojZ.y:postojZ.x;
  if(i==2.) a=q.z;
  if(i==16.) a=q.w;
  if(i==17.) a=q.w*.42;
  if(i==19.) a=q.w+.093*sin(cas*2.7+s)+gestoZ.z*.319;
  if(i==3. || i==23.) {
    b=gestoZ.x+(.186*sin(.91*cas)+.125*sin(.527*cas+.53))*(1.-abs(gestoZ.x));
    a=gestoZ.y<0. ? .533+.311*b : (postojZ.z-step(.5,postojZ.z))*(.8+.28*sin(.67*cas))+.025*sin(cas*3.1);
  }
  if(i==5.) a=.95*smoothstep(-.2,.65,sin(cas*.91));
  if(i==18.) a=.085*smoothstep(-.2,.65,sin(cas*.91));
  float ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b);
  return mat3(cb,0.,-sb, sb*sa,ca,cb*sa, sb*ca,-sa,cb*ca);
}
vec3 clovekZ(vec3 pos) {
  float i=abs(kloub.w), cas=zCas+zivot.z*13.7;
  vec4 q=kloub.w>0.?pravaZ:levaZ;
  if(i==24.) return pos;
  if(povrchZ==51. && fract(zivot.z*73.)<.31) return vec3(0.,1.,0.);
  if(i==25.) return fract(zivot.z*59.)<.44 ? pos : vec3(0.,1.,0.);
  if(i==26.) {
    pos.y+=gestoZ.w*(1.-smoothstep(.48,.84,pos.y));
    return pos;
  }
  float styl=fract(vzhledZ.w), p=povrchZ;
  if(p==54.) {
    if(vzhledZ.z<.49 || fract(zivot.z*283.17)>.256) return vec3(0.,1.,0.);
    float dolni=1.-smoothstep(.565,.944,pos.y);
    pos.z*=1.+dolni*(.42+.683*zivot.y*abs(cos(6.283*zivot.x)));
    pos.x+=dolni*.014*sin(cas*3.1);
    return pos;
  }
  if((p==41. && (styl<.3 || styl>.51)) || (p==42. && (styl<.52 || styl>.66)) ||
    (p==43. && (styl<.78 || postojZ.z>.5)) || (p==44. && styl>.19) ||
    (p==45. && fract(zivot.z*153.)>.22) || ((p==46. || p==47.) && vzhledZ.z>.415))
    return vec3(0.,1.,0.);
  if(i==3. || i==23.) {
    // Oči i vlasové doplňky používají stejný bod otáčení jako hlava.
    float hlava=.941+.121*fract(zivot.z*67.)+.173*step(1.,vzhledZ.w);
    pos.xz*=hlava;
    pos.y=1.485+(pos.y-1.485)*(.968+.079*fract(zivot.z*171.)+.122*step(1.,vzhledZ.w));
  } else if(i!=21.) {
    float hrudnik=smoothstep(.88,1.228,position.y);
    float pas=1.-smoothstep(.056,.335,abs(position.y-1.106));
    float postava=mix(1.,vzhledZ.y,pas);
    float objem=vzhledZ.z<.415?1.126:1.;
    if(i==2. || i==16.) {
      pos.x=kloub.x+(pos.x-kloub.x)*objem;
      pos.z*=objem;
    }
    pos.x*=mix(.9+.1*vzhledZ.y,vzhledZ.x,hrudnik)*mix(1.,postava,.53);
    if(i==0.) pos.z*=postava;
  }
  if(i==4. || i==15.) {
    vec2 k=vec2(-.432,0.);
    pos.yz+=otoc(q.x)*k-k;
    if(i==15.) { k=vec2(-.395,0.); pos.yz+=otoc(q.y)*k-k; }
  }
  if(i==16. || i==17. || i==19.) {
    vec2 k=vec2(-.305,0.);
    pos.yz+=otoc(q.z)*k-k;
    if(i==17.) { k=vec2(-.297,-.006); pos.yz+=otoc(q.w)*k-k; }
    if(i==19.) { k=vec2(-.239,0.); pos.yz+=otoc(q.w)*k-k; }
  }
  if(gestoZ.y>0. && (kloub.w==2. || kloub.w==16. || kloub.w==19.)) {
    vec2 k=vec2(.183,1.397);
    if(kloub.w!=2.) {
      vec2 loket=vec2(.226,1.397-.305*cos(q.z));
      pos.xy=loket+otoc(.41*gestoZ.z-.55*gestoZ.y)*(pos.xy-loket);
    }
    pos.xy=k+otoc(.82*gestoZ.y)*(pos.xy-k);
  }
  if(i==18.) {
    vec2 k=vec2(-.112,-.337);
    pos.yz+=otoc(.95*smoothstep(-.2,.65,sin(cas*.91)))*k-k;
  }
  if((i==21. && postojZ.w<.5) || (i>=22. && postojZ.z<.5)) return vec3(0.,1.,0.);
  if(i==0. || i==3. || i==5. || i==2. || i==16. || i==17. || i>=18.) {
    vec2 k=vec2(.975,0.);
    pos.yz=k+otoc(postojZ.w-step(.5,postojZ.w))*(pos.yz-k);
    pos.xz=otoc(.081*zivot.y*cos(zivot.x*6.283)) * pos.xz;
    float klid=1.-zivot.y;
    float dech=.005*klid*sin(1.714*cas);
    pos.y+=dech*(i==0. ? smoothstep(.96,1.42,pos.y) : 1.);
    pos.x+=.021*klid*sin(.897*cas)*max(0.,pos.y-.97);
  }

  return pos;
}`;
