// Krátký městský autobus a lehká dodávka. Stejné světelné skupiny,
// odlesky a otáčení náprav jako u osobních vozů. Vpředu je -Z.
const sklo=-15, svetlo=-4, zadni=-6, barva=-5, linka=-16, blinkr=-17;
const ram=0x142533, pryž=0x171d24, kov=0x8e9da8, bila=0xebe9da, zluta=0xe6a638;

function podvozek({tyc,box,kloub},w,r,napravy) {
  for(const s of [-1,1]) for(const z of napravy) {
    const x=(w-.117)*s;
    kloub(z<0 ? 19 : 6,x,r,z);
    tyc(pryž,[x-.128,r,z],[x+.128,r,z],r);
    tyc(kov,[x,r,z],[x+.143*s,r,z],r*.668);
    tyc(ram,[x,r,z],[x+.147*s,r,z],r*.384);
    tyc(kov,[x,r,z],[x+.151*s,r,z],r*.189);
    for(let i=0;i<6;i++) {
      const t=i*Math.PI/3;
      box(ram,x+.144*s,r+r*.502*Math.cos(t),z+r*.502*Math.sin(t),.007,.032,.048,t);
    }
    kloub();
    for(let i=0;i<9;i++) {
      const a=i*Math.PI/8;
      box(pryž,s*w,r+(r+.038)*Math.sin(a),z+(r+.038)*Math.cos(a),
        .018,.024,r*.228,-Math.PI/2-a);
    }
  }
}

export function autobus(m, vlevo) {
  const {box,plech,kloub,tyc}=m;
  const w=1.094, d=4.067, r=.416;
  const bok=vlevo ? -1 : 1;
  // Skutečný prostor u obou dveří. Práh a podlaha leží ve výšce,
  // kam se při nástupu přenese těžiště postavy.
  box(pryž,0,.332,0,w-.048,.067,d-.064);
  box(bila,-bok*.61,.814,0,w-.61,.433,d);
  box(ram,-bok*.61,1.882,0,w-.63,.729,d-.074);
  for(const [od,konec] of [[-d,-3.72],[-2.632,.205],[1.293,d]]) {
    const z=(od+konec)*.5, l=(konec-od)*.5;
    box(bila,bok*.477,.814,z,w-.477,.433,l);
    box(ram,bok*.477,1.882,z,w-.496,.729,l);
    box(linka,bok*w,1.107,z,.011,.084,l);
  }
  plech(bila,0,2.677,0,w,.112,d);
  box(kov,0,2.811,.614,.744,.077,1.04);
  for(let i=0;i<4;i++) box(ram,0,2.892,.08+i*.324,.551,.014,.078);
  // Čelní sklo, dvojité stěrače a obrysová světla.
  box(sklo,0,1.83,-d+.062,.991,.583,.031,-.052);
  for(const s of [-1,1]) {
    tyc(ram,[s*.407,1.276,-d-.008],[s*.407+.143,1.614,-d-.001],.015);
    box(pryž,.41*s+.15,1.601,-d,.31,.016,.017);
    box(ram,.817*s,.893,-d,.179,.104,.026);
    box(svetlo,.787*s,.927,-d-.032,.112,.053,.019);
    box(blinkr,.944*s,.927,-d-.034,.041,.048,.019);
    box(ram,s*1.115,2.331,-d+.129,.163,.028,.034);
    box(ram,s*1.251,2.159,-d+.142,.06,.182,.056);
    box(kov,s*1.251,2.158,-d+.198,.045,.147,.009);
    box(zadni,s*.913,1.062,d,.06,.263,.034);
    box(blinkr,s*.913,1.207,d+.038,.061,.047,.021);
    box(zadni,s*.859,2.679,d-.003,.08,.019,.016);
  }
  box(ram,0,2.483,-d+.059,.743,.115,.029);
  // Svítící směrová tabule má pouze symboly bez vymyšleného čísla linky.
  for(const i of [-1,0,1]) for(const s of [-1,1]) {
    box(zluta,.189*i,2.488+.025*s,-d+.026,.066,.013,.008,0,-.38*s);
  }
  box(linka,0,.602,-d,.997,.109,.029);
  box(bila,0,.556,-d-.039,.204,.062,.015);
  box(sklo,0,1.973,d-.068,.962,.503,.026);
  for(let i=0;i<6;i++) box(ram,0,.693+.087*i,d,.662,.025,.014);
  box(bila,0,.487,d,.214,.064,.019);
  for(const s of [-1,1]) {
    const vstup = vlevo ? s<0 : s>0;
    for(const [od,do_] of vstup ? [[-2.587,.186],[1.314,3.911]] : [[-3.943,3.911]]) {
      const n=Math.round((do_-od)/1.34);
      for(let j=0;j<n;j++) {
        const sirka=(do_-od)/(2*n), z=od+(2*j+1)*sirka;
        box(sklo,s*(w-.019),1.904,z,.014,.579,sirka-.03);
        box(ram,s*(w-.007),2.226,z,.009,.017,sirka);
        box(ram,s*(w-.009),1.911,z-sirka,.019,.698,.039);
      }
    }
    if(!vstup) box(linka,s*w,1.107,0,.011,.084,d-.136);
    box(ram,s*w,.716,-.862,.012,.155,.235);
    for(let i=0;i<4;i++) box(kov,s*(w+.014),.61+i*.078,-.862,.006,.013,.181);
    for(const z of [-3.61,-1.47,1.73,3.46]) box(zluta,s*(w+.006),.588,z,.015,.029,.067);
    if(!vstup) continue;
    // Dveřní křídla se po zastavení odsunou v obou směrech.
    for(const z of [-3.176,.749]) {
      box(pryž,s*.542,.411,z,.578,.014,.544);
      box(zluta,s*(w+.016),.412,z,.018,.016,.539);
      box(ram,-s*.105,1.443,z,.029,1.058,.544);
      box(ram,s*.537,2.526,z,.575,.073,.544);
      box(svetlo,s*.737,2.445,z,.085,.011,.37);
      box(kov,s*.128,1.136,z-.451,.064,.272,.037);
      for(const d of [-1,1]) {
        box(ram,s*.535,1.445,z+.537*d,.579,1.056,.014);
        box(zluta,s*(w-.094),1.423,z+.467*d,.022,.986,.018);
        box(kov,s*.51,1.049,z+.469*d,.491,.014,.019);
        kloub(20*d,0,0,0);
        box(ram,s*(w+.091),1.417,z+.268*d,.024,1.037,.265);
        box(sklo,s*(w+.115),1.484,z+.268*d,.011,.891,.211);
        box(kov,s*(w+.122),1.297,z+.268*d,.009,.027,.221);
        kloub();
      }
    }
  }
  podvozek(m,w,r,[-2.033,2.433]);
}

export function dodavka(m) {
  const {plech,box,okna}=m;
  const w=.936, d=2.35;
  box(pryž,0,.341,0,w-.065,.103,d-.046);
  plech(barva,0,.638,0,w,.322,d);
  plech(barva,0,1.446,.633,w-.009,.629,1.717);
  okna(sklo,0,1.404,-1.284,w-.076,.47,.722);
  plech(barva,0,1.935,-1.196,w-.037,.117,.591);
  box(ram,0,.489,-d+.007,w-.031,.106,.056);
  box(pryž,0,.721,-d,.503,.141,.029);
  for(let i=0;i<3;i++) box(kov,0,.648+i*.067,-d-.026,.379,.014,.008);
  box(bila,0,.525,-d-.056,.186,.06,.014);
  box(pryž,0,.479,d,w-.042,.093,.041);
  box(ram,0,1.257,d,.009,.664,.006);
  for(const s of [-1,1]) {
    box(svetlo,s*.705,.752,-d,.127,.074,.022);
    box(blinkr,s*.828,.75,-d,.036,.076,.022);
    box(zadni,s*.828,1.036,d,.054,.264,.021);
    box(blinkr,s*.828,1.132,d+.022,.057,.048,.019);
    box(barva,s*.862,1.404,-1.878,.052,.509,.047,.25);
    box(pryž,s*.938,1.284,-1.853,.086,.093,.046);
    box(ram,s*.934,1.003,-1.103,.015,.662,.016);
    box(ram,s*.934,1.164,.413,.012,.01,1.444);
    box(ram,s*.936,1.026,-1.32,.014,.024,.099);
    box(ram,s*.936,.994,-.815,.014,.023,.1);
    for(let i=0;i<3;i++) box(linka,s*.935,1.436+i*.109,.861,.01,.042,1.022-i*.161);
  }
  podvozek(m,w,.353,[-1.447,1.476]);
}
