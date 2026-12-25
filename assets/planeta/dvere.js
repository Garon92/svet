// Vchodové dveře podle země a druhu domu. V Londýně mají jedno křídlo a světlík, v Tokiu hladký plech
// se svislým madlem, v Káhiře mříž s mléčným sklem, v Pekingu bezpečnostní plech a v Timbuktu prkna
// s cvočky. Mapa o dveřích mlčí, podíly i barvy podle zemí jsou odhad.
import { typ } from './ctvrt.js?v=0e2abc97';
import { generator, omez } from './prostor.js?v=0e2abc97';
import { stara } from './sloh.js?v=0e2abc97';
import { svepomoc } from './slepa-pole.js?v=0e2abc97';

// Nula nechá dvoukřídlé evropské dveře s kazetami (fasada.js).
export const KAZETOVE = 0, KRIDLO = 1, HLADKE = 2, MRIZOVE = 3, PRKENNE = 4, PLECHOVE = 5, PANCEROVE = 6, OTEVRENE = 7, GARAZOVE = 8;

const barvy = {
  brit: [0x1d2a3c, 0x232322, 0x173d31, 0x7c1f1d, 0xd8d5cb, 0x55656c, 0x2f6271],
  usa: [0xe9e6dc, 0xe2ded2, 0x5f321f, 0x242423, 0x2a3a50, 0x7d2420, 0x7a5636],
  sever: [0x24432f, 0x2a2a29, 0xdcd9ce, 0x76502e, 0x46596a, 0x7a2220, 0x8a8f90],
  evropa: [0x814827, 0x184741, 0x682f26, 0x3e4d59, 0x775135, 0xd8d5ca, 0x6d7275],
  jih: [0x5f3a20, 0x2c4a3e, 0x74492a, 0x2f4f66, 0x4a2c1a, 0x8a6a48],
  rusko: [0x4a2f20, 0x4d5154, 0x5b3a26, 0x2f4634, 0x6f7376, 0x3a3230],
  japan: [0x4a3427, 0x34302d, 0x6b4e38, 0x8d8d89, 0x9a7857, 0x57524c],
  cina: [0x5e2018, 0x6b3c22, 0x8f9191, 0x43302a, 0x7a2d20, 0x57463a],
  asie: [0x6a4428, 0x2f5f7c, 0x355c49, 0x8a8a84, 0x7d4a2a, 0x4a3a2f],
  indie: [0x2e5c4a, 0x2f6187, 0x6d3f26, 0x8c8a82, 0x7b3126, 0xb9a47c],
  arab: [0x262524, 0x503423, 0x2d4c3d, 0x6f6d68, 0x7a5a38, 0x5a2620],
  maroko: [0x27566f, 0x335f4a, 0x5f3d25, 0x7b4f2e, 0x3a2c22, 0x46718a],
  sahel: [0x6f4e33, 0x5d4029, 0x3a6480, 0x3b6350, 0x7d6a50, 0x84817a],
  afrika: [0x35607d, 0x35604a, 0x633f28, 0x807e78, 0x70301f, 0x8d7a55, 0xa7a49a],
  latina: [0x5c3823, 0x2a2928, 0x33526a, 0x6d6c67, 0x7a2f24, 0x35604a, 0x8a8a83],
};
//        kazet křídl hladk mříž prken plech pancéř
const tabulka = `
GBR IRL IMN JEY GGY|3 87 9 0 1 0 0|brit
USA CAN|2 86 10 0 0 2 0|usa
AUS NZL|2 74 18 6 0 0 0|usa
NLD BEL LUX DNK FRO|8 66 26 0 0 0 0|sever
SWE NOR ISL FIN ALD EST LVA LTU|10 60 26 0 2 2 0|sever
DEU AUT CHE LIE|16 46 37 1 0 0 0|evropa
CZE SVK POL HUN SVN|30 42 26 2 0 0 0|evropa
ROU BGR SRB BIH HRV MNE MKD KOS ALB|14 40 26 14 0 3 3|evropa
FRA MCO AND|26 48 18 4 4 0 0|evropa
ITA SMR VAT MLT ESP PRT GRC CYP|30 30 12 14 8 2 4|jih
TUR CYN|6 16 20 30 0 4 24|arab
RUS UKR BLR MDA KAZ KGZ UZB TJK TKM MNG GEO ARM AZE|10 20 6 4 4 18 38|rusko
JPN|0 3 97 0 0 0 0|japan
KOR|0 4 80 8 0 0 8|japan
TWN|0 4 18 28 0 4 46|cina
CHN|0 2 14 4 6 6 68|cina
HKG MAC|0 2 16 46 0 0 36|cina
PRK|20 44 8 0 18 10 0|rusko
VNM|4 8 10 48 14 12 4|asie
THA LAO KHM MMR|2 22 14 28 14 18 2|asie
IDN MYS BRN SGP TLS PHL|4 44 12 26 6 8 0|asie
IND NPL BGD LKA BTN MDV PAK|4 18 6 30 18 24 0|indie
IRN IRQ AFG|2 6 6 46 10 30 0|arab
EGY LBY|4 6 4 60 6 20 0|arab
SYR JOR LBN PSX PSE ISR|2 14 14 48 4 14 4|arab
MAR DZA TUN SAH|4 6 3 42 30 15 0|maroko
SAU ARE QAT BHR KWT OMN|0 8 26 46 12 8 0|arab
YEM|0 0 1 24 52 23 0|maroko
MLI NER BFA TCD MRT SDN SDS SOM DJI CAF|0 3 0 10 32 55 0|sahel
SEN GMB GIN GNB CIV TGO BEN LBR SLE|0 18 3 34 8 37 0|afrika
GHA NGA CMR GAB GNQ COG|0 17 6 42 3 32 0|afrika
KEN UGA TZA RWA BDI ETH ERI|0 14 2 27 7 50 0|afrika
ZWE ZMB MWI MOZ AGO COD MDG COM|0 26 2 22 10 40 0|afrika
ZAF NAM BWA LSO SWZ|2 46 6 28 2 16 0|afrika
MEX|0 20 8 30 8 34 0|latina
GTM HND SLV NIC CRI PAN BLZ|0 22 5 36 7 30 0|latina
CUB DOM HTI JAM PRI BHS TTO BRB|10 44 4 26 6 10 0|latina
COL ECU VEN PER BOL|5 20 7 32 8 28 0|latina
BRA PRY GUY SUR|2 30 7 40 4 17 0|latina
ARG URY CHL|20 34 7 28 3 8 0|latina
FJI PNG SLB VUT WSM TON NCL PLW FSM KIR|0 60 3 13 13 11 0|asie`;
const zeme = new Map();
for (const radek of tabulka.trim().split('\n')) {
  const [staty, podily, paleta] = radek.split('|');
  for (const s of staty.split(' ')) zeme.set(s, [podily.split(' ').map(Number), paleta]);
}
export const zemeDveri = [...zeme.keys()];
const vzory = { stred: 'CZE', sever: 'SWE', stredomori: 'ITA', suche: 'JOR', monzun: 'IDN', tropy: 'GHA', vychod: 'CHN',
  kolonie: 'COL', atlantik: 'JAM', vysocina: 'KEN', zapad: 'NLD' };

function vyber(vahy, los) {
  let zbyva = los * vahy.reduce((a, b) => a + b, 0);
  for (let i = 0; i < vahy.length; i++) if ((zbyva -= vahy[i]) < 0) return i;
  return vahy.findLastIndex(v => v > 0);
}
// Reprezentační a veřejné stavby si dveře nechávají podle svého slohu.
const vlastni = new Set([typ.chram, typ.hala, typ.sklo, typ.kancelare, typ.skola, typ.ustav, typ.palac, typ.tovarna]);

// Dveře domu: druh, barva, polovina šířky a výška v metrech. Prázdný výsledek nechá evropské dveře.
export function dvereDomu(d, profil, prodej = false) {
  const a = d.arch, stat = profil.stat || profil.odhadJizdy;
  // Kůlna má úzká prkenná nebo plechová dvířka, garáž vrata přes celou stěnu.
  if (d.kulna === 'kulna') return { druh: d.material === 'wood' ? PRKENNE : PLECHOVE, pul: .45, vyska: 1.95, barva: d.material === 'wood' ? 0x5d4733 : 0x7b817f, los: d.styl };
  if (vlastni.has(a) || d.sportovniHala || d.hospodarska || d.moderni || d.zed || d.obchodniDum || d.hrad || d.pamatka) return null;
  const los = generator(['dvere', Math.round((d.stylSekce ?? d.styl) * 1e6)]), [p, q, r] = [los(), los(), los()], chude = svepomoc(stat);
  if (prodej || a === typ.obchod) {
    // Kde se prodává rovnou z ulice, jsou dveře krámku přes den dokořán.
    const podil = Math.max(omez(((profil.raz?.obchod ?? 1) - 1.15) * .75, 0, .8), .85 * chude);
    return p < podil ? { druh: OTEVRENE, los: r } : null;
  }
  // Prosklený vchod činžáku má i Afrika, malý dům o dvou patrech ne.
  if ((a === typ.bytovy || a === typ.novy) && ((d.patra || d.vyska / 3) > 5 || chude < .25)) return null;
  const [podily, paleta] = zeme.get(stat) || zeme.get(vzory[profil.region]) || zeme.get('DEU');
  let vahy = podily;
  if (a === typ.hlineny) vahy = stat === 'USA' ? [0, 30, 0, 0, 70, 0, 0] : [0, 0, 0, 3, 55, 42, 0];
  else if (a === typ.dvorec) vahy = [0, 0, 0, 0, 80, 8, 12];
  else if (a === typ.posuvne) vahy = [0, 0, 100, 0, 0, 0, 0];
  else if (a === typ.mestsky || a === typ.radovy && !['GBR', 'IRL', 'USA', 'NLD'].includes(stat)) vahy = podily.map((v, i) => i === KAZETOVE ? v * 4 + 12 : i === HLADKE ? v * .2 : i === KRIDLO ? v * .4 : v);
  else if (a === typ.novy || d.rok >= 1995) vahy = podily.map((v, i) => i === HLADKE ? v * 2.5 + 8 : i === PRKENNE || i === KAZETOVE ? v * .2 : v);
  else if (stara(d)) vahy = podily.map((v, i) => i === HLADKE ? v * .3 : v);
  const druh = vyber(vahy, p);
  if (druh === KAZETOVE) return null;
  let odstiny = barvy[paleta];
  if (a === typ.dvorec) odstiny = [0x7a2a20, 0x6b241c, 0x5a3524, 0x3f2f28];
  // Plech je natřený, prkna mívají barvu dřeva. V paletě Sahelu a Maroka jsou obě skupiny.
  if (druh === PRKENNE && paleta !== 'maroko') odstiny = [0x6f4e33, 0x5d4029, 0x7b5a3c, 0x4e3726];
  const siroke = r < .5, [pul, vyska] = [, [siroke && stat === 'USA' ? .82 : .5, q < .55 ? 2.35 : 2.1], [siroke ? .62 : .5, 2.2], [.62, 2.3],
    [siroke ? .6 : .5, a === typ.hlineny ? 1.95 : 2.15], [siroke ? .64 : .48, 2.1], [siroke ? .62 : .5, 2.1]][druh];
  return { druh, pul, vyska, barva: odstiny[Math.floor(q * odstiny.length)], los: r };
}
// Dvě čísla u vrcholů dveří: druh s výškou a polovina šířky s náhodným číslem.
export const kodDveri = (v, pul, vyska) => [v.druh + 10 * Math.round(vyska * 20), Math.round(omez(pul, .2, 1.9) * 100) + 200 * Math.floor(v.los * 150)];

export const pomuckyDveri = `
float cara(float d,float w,float px){ return 1.-smoothstep(w,w+px,d); }
float ram_(vec2 p,vec2 s){ vec2 q=abs(p)-s; return max(q.x,q.y); }
`;
// Kresba jednoho křídla v metrech. Vstupem jsou x, y a barva křídla, výstupem kridlo a mapaLesku.
export const kresbaDveri = `
    float kodA=floor(posunFoto.x*100.+.5), kodB=floor(posunFoto.y*100.+.5);
    int sloh=int(mod(kodA,10.));
    float V=floor(kodA*.1)*.05, W=mod(kodB,200.)*.01, los=floor(kodB*.005)/150.;
    vec2 D=vec2(x*2.*W,y*V), dDx=vec2(dFdx(D.x),dFdy(D.x)), dDy=vec2(dFdx(D.y),dFdy(D.y));
    float px=clamp(max(length(dDx),length(dDy)),.0004,.2), okraj=min(W-abs(D.x),V-D.y), sklo_=0., zrno_=noise2(vec2(D.x*15.,D.y*3.)+los*31.);
    vec3 kov_=los<.5 ? vec3(.42,.42,.4) : vec3(.5,.34,.12);
    if(sloh==1){
      // Jedno křídlo s kazetami, část má světlík nebo boční okénka.
      float vrch=V>2.2 ? 2.04 : V, K=W>.7 ? .48 : W, list=max(abs(D.x)-K+.05,D.y-vrch+.05);
      if(list<0.){
        float kx=abs(abs(D.x)-K*.47)-K*.47+.1, prvni=max(kx,abs(D.y-.47)-.29), druhy=max(kx,abs(D.y-1.2)-.27), treti=max(kx,abs(D.y-1.74)-.15);
        float q=min(prvni,min(druhy,treti));
        kridlo*=(.95+.1*zrno_)*(1.-.4*cara(abs(q),.007,px)+.13*cara(q+.035,0.,px));
        if(los>.22 && los<.72 && treti<-.012) sklo_=1.;
        if(los>.86 && ram_(D-vec2(0.,1.35),vec2(.2,.45))<0.) sklo_=1.;
        // Kulička a schránka na dopisy.
        if(length(D-vec2(K-.12,1.02))<.032) { kridlo=kov_; mapaLesku=.8; }
        if(los<.6 && ram_(D-vec2(0.,.86),vec2(.12,.02))<0.) { kridlo=kov_*.8; mapaLesku=.6; }
      } else if(okraj>.05 && (D.y>vrch+.03 || abs(D.x)>K+.03 && D.y>.3 && D.y<vrch-.05)) sklo_=1.;
      else kridlo=mix(vec3(.75,.735,.69),kridlo*.8,step(.72,los));
    } else if(sloh==2){
      // Hladké kovové křídlo, svislé madlo a u širších dveří úzké boční sklo.
      float bok=W>.55 ? .15 : 0., K=W-bok, X=D.x+bok;
      vec3 zarub=los<.55 ? vec3(.06,.055,.052) : vec3(.36,.36,.35);
      if(okraj<.04 || bok>0. && abs(X-K)<.02) kridlo=zarub;
      else if(X<K){
        kridlo*=.93+.14*noise2(vec2(D.x*70.,D.y*2.)+los*9.);
        if(los<.45) sklo_=cara(ram_(vec2(X+K*.42,D.y-1.15),vec2(.035,.8)),0.,px);
        else if(los<.75) kridlo*=1.-.4*cara(abs(fract(D.y/.31)-.5)*.31,.004,px);
        else kridlo*=1.-.35*cara(abs(fract(D.x/.11)-.5)*.11,.003,px);
        float madlo=ram_(vec2(X-K+.13,D.y-1.1),vec2(.012,.42));
        kridlo*=1.-.4*cara(ram_(vec2(X-K+.155,D.y-1.08),vec2(.014,.42)),0.,px);
        kridlo=mix(kridlo,vec3(.5,.5,.49),cara(madlo,0.,px));
      } else sklo_=.8;
      mapaLesku=.35;
    } else if(sloh==3){
      // Kovová mříž přes mléčné sklo, dole plný plech.
      float L=abs(D.x)-W*.5, k=W*.5-.05, stred=(.78+V-.1)*.5;
      if(max(abs(L)-k,abs(D.y-stred)-stred+.78)<0.){
        vec2 g=vec2(L,D.y-stred);
        float prut=abs(fract(g.x/.105+.5)-.5)*.105, vzor=los<.3 ? abs(abs(g.x)+abs(abs(g.y)-.32)*.6-.13)*.86 :
          los<.62 ? abs(length(vec2(g.x,abs(g.y)-.32))-.13) : abs(fract(g.y/.3+.5)-.5)*.3;
        float mriz=max(cara(prut,.006,px),cara(vzor,.008,px));
        sklo_=.62*(1.-mriz);
        kridlo=mix(vec3(.2,.225,.22),kridlo,mriz);
      } else {
        kridlo*=1.-.34*cara(abs(max(abs(L)-k+.02,abs(D.y-.4)-.27)),.009,px)-.7*cara(abs(D.x),.005,px);
        if(okraj<.03) kridlo*=.7;
      }
      if(ram_(vec2(abs(D.x)-.075,D.y-1.04),vec2(.016,.1))<0.){ kridlo=kov_; sklo_=0.; }
      mapaLesku=.3;
    } else if(sloh==4){
      // Svislá prkna, řady kovaných cvočků nebo příčné svlaky a kruhové klepadlo.
      float prkno=D.x/.15+los, spara=(.5-abs(fract(prkno)-.5))*.15;
      kridlo*=(.76+.42*hash2(vec2(floor(prkno),floor(los*97.))))*(.86+.3*noise2(vec2(D.x*75.,D.y*2.6)));
      kridlo*=1.-.6*cara(spara,.003,px);
      if(los<.6){
        float radek=min(abs(D.y-.36),min(abs(D.y-1.),abs(D.y-1.62))), r=length(vec2((fract(D.x/.12+.5)-.5)*.12,radek));
        kridlo=mix(kridlo,vec3(.13,.12,.105)*(1.6-22.*r),cara(r,.02,px));
      } else {
        float svlak=min(abs(D.y-.4),abs(D.y-1.55))-.065;
        kridlo*=1.+.16*cara(svlak,0.,px)-.4*cara(abs(svlak-.012),.012,px);
      }
      if(W>.52) kridlo*=1.-.75*cara(abs(D.x),.006,px);
      float kruh=abs(length(vec2(abs(D.x)-.11,D.y-1.12))-.045);
      kridlo=mix(kridlo,vec3(.05,.047,.042),cara(kruh,.008,px));
      if(okraj<.05) kridlo*=.62;
    } else if(sloh==5){
      // Natřený plech s prolisy, vybledlý sluncem a zdola prorezlý. Uprostřed petlice s visacím zámkem.
      bool dve=W>.56;
      float L=dve ? abs(D.x)-W*.5 : D.x, k=(dve ? W*.5 : W)-.06, pulV=V*.25, fy=abs(abs(D.y-V*.5)-pulV)-pulV+.06, q=max(abs(L)-k,fy);
      kridlo=mix(kridlo,vec3(dot(kridlo,vec3(.33)))*1.35,.12+.3*noise2(D*vec2(1.7,1.1)+los*13.));
      kridlo*=1.-.36*cara(abs(q),.008,px);
      if(los<.42 && q<0.) kridlo*=1.-.3*cara(abs(abs(L)/k-(1.-abs(fy)/(pulV-.06)))*k*.6,.007,px);
      else if(los>.74) kridlo*=mix(.84+.22*cos(D.x*95.),.9,smoothstep(.008,.03,px));
      float rez=smoothstep(.62,.95,noise2(D*vec2(7.,3.4)+los*17.)+.6*exp(-D.y*6.));
      kridlo=mix(kridlo,vec3(.19,.09,.045),.65*rez);
      kridlo*=1.-.7*(dve ? cara(abs(D.x),.005,px) : 0.);
      float osa=dve ? D.x : D.x-W+.1;
      if(ram_(vec2(osa,D.y-1.05),vec2(.09,.012))<0. || ram_(vec2(osa,D.y-1.01),vec2(.024,.032))<0.) kridlo=vec3(.16,.15,.13);
      if(okraj<.035) kridlo*=.66;
      mapaLesku=.12;
    } else if(sloh==6){
      // Bezpečnostní dveře s lisovanými poli, u širších ještě úzké druhé křídlo.
      float K=W>.56 ? .43 : W-.045, X=W>.56 ? D.x+W-K-.045 : D.x, dr=W-.045-(K-(W-K-.045)), osa2=W-.045-dr*.5;
      if(okraj<.045) kridlo*=.74;
      else {
        bool hlavni_=X<K;
        float s=hlavni_ ? X : D.x-osa2, k=hlavni_ ? K : dr*.5, q=max(abs(s)-k+.055,abs(D.y-V*.5)-V*.5+.11);
        float p=max(abs(s)-k+.12,min(abs(D.y-.52)-.28,abs(D.y-1.42)-.42));
        kridlo*=1.-.3*cara(abs(q),.006,px)+.26*cara(abs(p),.011,px)-.2*cara(abs(p+.045),.006,px)+.1*cara(p+.09,0.,px);
        kridlo*=1.-.7*cara(abs(X-K),.005,px);
        if(hlavni_ && ram_(vec2(X-K+.05,D.y-1.05),vec2(.021,.13))<0.) { kridlo=kov_; }
        // Červený papír pro štěstí visí na dveřích po celý rok.
        float list=abs(X)+abs(D.y-1.45);
        if(hlavni_ && los<.34 && list<.17) kridlo=mix(vec3(.55,.02,.015),vec3(.72,.42,.06),max(cara(abs(list-.15),.006,px),cara(abs(length(vec2(X,D.y-1.45))-.06),.01,px)));
      }
      mapaLesku=.45;
    } else if(sloh==8){
      // Vrata garáže. Údaj o šířce je poloviční. Náhodné číslo nese druh: kazety, prolisy, svislé lamely, roleta.
      W*=2.; D.x*=2.;
      float druh_=floor(los*4.), q_=fract(los*4.), k_=min(W-abs(D.x),V-D.y);
      float R=V/4., y_=fract(D.y/R), spara_=min(y_,1.-y_)*R;
      kridlo*=.96+.07*zrno_;
      if(druh_<.5){
        // Kazety: v každé sekci řada lisovaných polí, část vrat má nahoře okénka.
        float n=max(2.,floor(W*2./.62+.5)), sx=2.*W/n, fx=(abs(fract((D.x+W)/sx)-.5)-.5)*sx+.07, fy=abs(y_-.5)*R-R*.5+.09, o=max(fx,fy);
        kridlo*=1.-.3*cara(abs(o),.007,px)+.09*cara(o+.03,0.,px);
        if(q_<.42 && D.y>3.*R && o<-.012) sklo_=1.;
        kridlo*=1.-.5*cara(spara_,.004,px);
      } else if(druh_<1.5){
        float z_=abs(fract(D.y/R*(q_<.5 ? 4. : 1.))-.5)*R/(q_<.5 ? 4. : 1.);
        kridlo*=1.-.24*cara(z_,.006,px)-.4*cara(spara_,.004,px);
      } else if(druh_<2.5){
        kridlo*=1.-.42*cara((.5-abs(fract(D.x/.11)-.5))*.11,.005,px);
        kridlo*=1.-.3*cara(abs(abs(D.y-V*.5)-V*.5+.1),.006,px);
      } else kridlo*=mix(.84+.2*sin(D.y*78.),.88,smoothstep(.008,.03,px));
      // Madlo uprostřed dole, stín nadpraží a guma u země.
      if(ram_(D-vec2(0.,.62),vec2(.09,.014))<0.) kridlo=kov_*.7;
      kridlo*=mix(.5,1.,smoothstep(.0,.13,V-D.y))*mix(.55,1.,smoothstep(.02,.05,D.y));
      if(k_<.02) kridlo*=.6;
      mapaLesku=.3;
    } else {
      // Krámek dokořán: podlaha, stěny s regály a nahoře svinutá roleta. Paprsek pokračuje dovnitř.
      vec3 kOku_=normalize(vViewPosition)*mat3(viewMatrix), n_=normalize(vNormal)*mat3(viewMatrix);
      if(dot(kOku_,n_)<0.) n_=-n_;
      vec3 podel_=vec3(-n_.z,0.,n_.x);
      if(dot(podel_,dFdx(misto))*dFdx(D.x)+dot(podel_,dFdy(misto))*dFdy(D.x)<0.) podel_=-podel_;
      vec2 s=vec2(dot(podel_,kOku_),kOku_.y)/max(.16,dot(n_,kOku_));
      float tX=(1.7-D.x*sign(-s.x))/max(.001,abs(s.x)), tY=s.y>0. ? D.y/max(.001,s.y) : (2.75-D.y)/max(.001,-s.y), t=min(3.4,min(tX,tY));
      vec2 q=D-s*t;
      vec3 b_;
      if(t==tY && t<3.4) b_=s.y>0. ? vec3(.2,.185,.16)*(1.-.35*cara(abs(fract(q.x*2.5)-.5),.015,.05)) : vec3(.12);
      else {
        // Police po 38 cm. V každé je jiné zboží: řada stejných krabic, lahve nebo pytle.
        float podel_=t==tX ? t : q.x, police=floor(q.y/.38), usek=floor(podel_/.62+police*.37), h=hash2(vec2(usek,police)+los*53.);
        float sirka_=h<.3 ? .055 : h<.7 ? .11 : .24, kus=podel_/sirka_, vys=(h<.3 ? .25 : h<.7 ? .15+.11*fract(h*17.) : .27)*(.86+.2*hash2(vec2(floor(kus),police+3.))), nad_=q.y-police*.38;
        float o=fract(h*7.7), jas=.7+.5*hash2(vec2(floor(kus),police));
        vec3 zbozi=o<.3 ? vec3(.34,.31,.26) : o<.48 ? vec3(.21,.13,.075) : o<.6 ? vec3(.33,.085,.05) : o<.72 ? vec3(.34,.23,.07) : o<.84 ? vec3(.07,.13,.2) : vec3(.09,.17,.1);
        b_=nad_>.02 && nad_<.02+vys && abs(fract(kus)-.5)<.46 && police>0. && h<.93 ? zbozi*jas*(nad_>.4*vys && nad_<.62*vys && h>.3 ? 1.35 : 1.) : vec3(.06,.05,.04);
        if(nad_<.02) b_=vec3(.13,.095,.06);
      }
      b_*=(.17+.6*exp(-t*.75))*(.7+.3*D.y);
      totalEmissiveRadiance+=b_*vec3(1.3,1.1,.8)*noc;
      kridlo=mix(kridlo*.8,b_,step(.05,okraj));
      if(V-D.y<.26) kridlo=vec3(.33,.335,.33)*(.7+.35*mix(cos(D.y*88.),0.,smoothstep(.01,.03,px)));
    }
    if(sklo_>0.){
      vec3 pohled=normalize(vViewPosition)*mat3(viewMatrix);
      vec3 s=mix(vec3(.03,.058,.064),vec3(.27,.37,.45),smoothstep(-.24,.49,-pohled.y+.06*y))*(.66+.26*y);
      kridlo=mix(kridlo,s,min(1.,sklo_));
      totalEmissiveRadiance+=vec3(.57,.311,.122)*noc*sklo_*.45;
      mapaLesku=mix(mapaLesku,.78,sklo_);
    }
`;
