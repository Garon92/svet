// Povrch zpevněné země mezi domy. Každý pozemek má jeden druh podle nejbližšího
// domu, hranice tak vedou středem mezi sousedy. Poměr druhů určuje kraj světa.
import { omez, generator, klicMista } from './prostor.js?v=423d6fd3';
import { typ } from './ctvrt.js?v=423d6fd3';

export const KOSTKY = 0, DESKY = 1, ASFALT = 2, HLINA = 3, CIHLY = 4, STERK = 5, CTVERCE = 6, ZAMKOVA = 7, BETON = 8;
const N = 512, DOSAH = 9;

export function druhDvora(d, { dvory }, hlina = 0, data = {}) {
  // U hliněné ulice není vydlážděný ani dvůr, občas je vysypaný štěrkem.
  if (hlina > .5) return d.styl * 613.7 % 1 < .9 ? HLINA : STERK;
  // Haly a obchodní domy obklopuje asfalt nebo beton, k chatám vede štěrk a hlína.
  const provoz = [typ.hala, typ.obchod, typ.tovarna, typ.kancelare].includes(d.arch);
  const vahy = provoz ? dvory.map((v, i) => i === ASFALT || i === DESKY ? 2.4 * v : i === STERK || i === CIHLY ? .5 * v : .7 * v) : dvory;
  // Vjezd k samostatnému domu má každý jiný. V souvislé zástavbě je dlažba společná pro celý blok.
  const sam = [typ.statek, typ.vila, typ.bungalov, typ.veranda, typ.drevo].includes(d.arch);
  const los = sam ? d.styl * 977.13 % 1 : generator(['dvur', klicMista(data, (d.x0 + d.x1) / 2, (d.z0 + d.z1) / 2, 84)])();
  let zbyva = los * vahy.reduce((a, b) => a + b, 0);
  return Math.max(0, vahy.findIndex(v => (zbyva -= v) < 0));
}

// Druhy po dvou metrech, stejná mřížka jako u masky zahrad. Volné plochy daleko
// od domů mají druh obvyklý v kraji, náměstí jeden společný pro celé okolí.
export function mapaDlazby(domy, zpevneni, namesti, hlina, data) {
  const druhy = new Uint8Array(N * N).fill(hlina?.celkem > .5 ? HLINA : zpevneni.volno), dal = new Uint8Array(N * N).fill(255);
  let fronta = [];
  const zasad = (x, z, druh) => {
    const i = Math.round((x + 511) / 2), j = Math.round((z + 511) / 2), k = i + N * j;
    if (i < 0 || j < 0 || i >= N || j >= N || !dal[k]) return;
    dal[k] = 0; druhy[k] = druh; fronta.push(k);
  };
  for (const d of domy) {
    if (d.x1 < -520 || d.x0 > 520 || d.z1 < -520 || d.z0 > 520 || d.podchod && !d.pruchod) continue;
    const druh = druhDvora(d, zpevneni, hlina?.((d.x0 + d.x1) / 2, (d.z0 + d.z1) / 2), data), { p } = d;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [x, z] = p[j], [u, v] = p[i], n = Math.max(1, Math.ceil(Math.hypot(u - x, v - z) / 2));
      for (let k = 0; k < n; k++) zasad(x + (u - x) * k / n, z + (v - z) * k / n, druh);
    }
  }
  for (let krok = 1; krok <= DOSAH && fronta.length; krok++) {
    const nove = [];
    for (const k of fronta) {
      const i = k % N;
      for (const s of [i ? k - 1 : -1, i < N - 1 ? k + 1 : -1, k - N, k + N]) {
        if (s < 0 || s >= N * N || dal[s] !== 255) continue;
        dal[s] = krok; druhy[s] = druhy[k]; nove.push(s);
      }
    }
    fronta = nove;
  }
  if (namesti) for (let k = 0; k < druhy.length; k++)
    if (namesti((k % N) * 2 - 511, Math.floor(k / N) * 2 - 511)) druhy[k] = zpevneni.namesti;
  return druhy;
}

// Maska zahrad a druhy povrchu v jedné textuře, každá v jednom kanálu.
export function spojMapy(zahrady, druhy) {
  const spolu = new Uint8Array(2 * N * N);
  for (let k = 0; k < N * N; k++) { spolu[2 * k] = zahrady ? zahrady[k] : 128; spolu[2 * k + 1] = omez(druhy[k], 0, 7); }
  return spolu;
}

// Kresba v metrech. Spára užší než bod obrazovky by zrnila, proto s dálkou slábne.
export const kresbaDlazby = `
float druhZeme=0., sparaZeme=0., reliefSpar=0.;
// Osy dlažby a rozměr pixelu na zemi. Při šikmém pohledu je mnohem delší než širší.
vec2 osyZeme=mat2(.949,-.316,.316,.949)*plan;
vec2 bodZeme=max(abs(dFdx(osyZeme))+abs(dFdy(osyZeme)),vec2(1.e-4));
if(dlazba>.01 && dal<115.){
  ivec2 rozmerMapy=textureSize(mapaZahrad,0);
  // Mřížka má dva metry. Vyhraje druh, který má kolem bodu největší podíl, hranice
  // pozemků tak vede šikmo a mírně zvlněně místo po schodech.
  vec2 kde=clamp(uvZahrady,vec2(0.),vec2(.9995))*vec2(rozmerMapy)-.5+.7*(textureLod(zrno,p/19.,3.5).rb-.5);
  ivec2 roh=ivec2(floor(kde)), kraj=rozmerMapy-1;
  vec2 podil=kde-vec2(roh);
  vec4 rohy=floor(vec4(texelFetch(mapaZahrad,clamp(roh,ivec2(0),kraj),0).g,texelFetch(mapaZahrad,clamp(roh+ivec2(1,0),ivec2(0),kraj),0).g,
    texelFetch(mapaZahrad,clamp(roh+ivec2(0,1),ivec2(0),kraj),0).g,texelFetch(mapaZahrad,clamp(roh+1,ivec2(0),kraj),0).g)*255.+.5);
  vec4 vahy=vec4((1.-podil.x)*(1.-podil.y),podil.x*(1.-podil.y),(1.-podil.x)*podil.y,podil.x*podil.y);
  float nejvic=-1.;
  for(int i=0;i<4;i++){
    float s=dot(vahy,vec4(equal(rohy,vec4(rohy[i]))));
    if(s>nejvic){ nejvic=s; druhZeme=rohy[i]; }
  }
  float bod=max(bodZeme.x,bodZeme.y);
  float zblizka=1.-smoothstep(18.,68.,dal), kresbaZeme=1.;
  vec3 tonZeme=vec3(1.);
  if(druhZeme<.5){
    vec2 m=osyZeme*vec2(4.25,5.25);
    m.x += .5*mod(floor(m.y),2.);
    vec2 mez = .5-abs(fract(m)-.5);
    float hrana = min(mez.x,mez.y);
    float kamen = hash2(floor(m));
    float spolecny = smoothstep(.02,.07,hrana+zrnka.r*.03);
    kresbaZeme = .82+.35*kamen -.44*(1.-spolecny) + .29*(zrnka.g-.5);
    float pruh = min(abs(fract(m.x/24.)-.5),abs(fract(m.y/24.)-.5));
    kresbaZeme *= .74 + .26*smoothstep(.017,.024,pruh);
    vec2 spary=abs(fract(m)-.5);
    float cele=ostre(bod*5.25);
    kresbaZeme=mix(.86,kresbaZeme,cele);
    sparaZeme=smoothstep(.416,.487,max(spary.x,spary.y))*cele;
    reliefSpar=1.-smoothstep(.007,.02,bod);
  }else if(druhZeme==1. || druhZeme==6. || druhZeme==8.){
    // Lité betonové desky, dlaždice po čtyřiceti centimetrech, nebo velké desky letištní plochy.
    float strana=druhZeme==1. ? 1.62 : druhZeme==8. ? 6. : .42;
    vec2 m=osyZeme/strana, mez=.5-abs(fract(m)-.5);
    float kus=hash2(floor(m));
    sparaZeme=spara(mez*strana,bodZeme,druhZeme==8. ? .022 : .013)*(.7+.6*zrnka.r);
    reliefSpar=1.-smoothstep(.002,.006,bod);
    float skvrna=smoothstep(.52,.8,stred.r+.3*(zrnka.b-.5));
    kresbaZeme=1.01+.14*(kus-.5)*ostre(bod/strana)+.17*(zrnka.g-.5)-.42*sparaZeme-.13*skvrna;
    if(druhZeme==1. || druhZeme==8.){
      // Praskliny jdou přes desku a přeruší je spára.
      if(kus>.6 && zblizka>0.) kresbaZeme-=.3*praskliny(plan+7.*kus,.008+.0012*dal)*zblizka;
    }else kresbaZeme-=.07*mod(floor(m.x)+floor(m.y),2.)*(1.-smoothstep(12.,34.,dal));
  }else if(druhZeme==2.){
    // Asfalt se záplatami a sítí prasklin.
    vec2 m=osyZeme/vec2(3.7,6.3), mez=.5-abs(fract(m)-.5);
    float zaplata=step(.83,hash2(floor(m)))*step(.12,min(mez.x,mez.y));
    kresbaZeme=.9+.2*(zrnka.g-.5)+.2*(stred.r-.5)-.13*zaplata;
    if(zblizka>0.) kresbaZeme-=.34*praskliny(plan,.011+.0014*dal)*zblizka;
    tonZeme=vec3(.97,.985,1.02);
  }else if(druhZeme==4. || druhZeme==7.){
    // Cihly po dvou, střídavě na délku a na šířku.
    vec2 m=osyZeme/.42, blok=floor(m), f=fract(m), bodCihly=bodZeme;
    if(mod(blok.x+blok.y,2.)>.5) { f=f.yx; bodCihly=bodCihly.yx; }
    vec2 c=f*vec2(4.,2.), mez=.5-abs(fract(c)-.5);
    float kus=hash2(blok*7.+floor(c)), blizka=ostre(bod/.105);
    sparaZeme=spara(mez*vec2(.105,.21),bodCihly,.007);
    reliefSpar=1.-smoothstep(.0015,.004,bod);
    kresbaZeme=.98+.3*(kus-.5)*blizka+.16*(zrnka.g-.5)-.4*sparaZeme;
    tonZeme=druhZeme==4. ? mix(vec3(1.3,.88,.7),vec3(1.12,.94,.82),kus*blizka) : vec3(1.02,1.,.97);
  }else{
    // Udusaná hlína s kamínky a vyježděnými místy, nebo štěrk. Kamínky se kreslí naplno, jen než se načte sken.
    bool sterk=druhZeme==5.;
    vec2 pole=osyZeme*(sterk ? 27. : 13.), bunka=floor(pole);
    float kaminek=hash2(bunka), jeho=hash2(bunka+17.3);
    // Oblázek je kulatý, každý jinak velký a jinde ve svém poli.
    vec2 odKamene=(pole-bunka-.5-.36*(vec2(jeho,fract(jeho*31.7))-.5))*vec2(1.,.8+.6*fract(jeho*7.1));
    float oblazek=1.-smoothstep(.55,1.,length(odKamene)/(.17+.2*fract(jeho*13.3)));
    float vyjezdene=smoothstep(.42,.7,makro.g+.5*(stred.b-.5));
    kresbaZeme=(sterk ? .97 : 1.)+(sterk ? .34 : .3)*(zrnka.g-.5)+.3*(stred.g-.5)-.1*vyjezdene
      +(sterk ? .5*(kaminek-.5)*(.4+oblazek) : (.36*kaminek+.02)*oblazek*step(.94,kaminek))*(1.-.8*zapniSkeny)*ostre(bod*(sterk ? 27. : 13.));
    tonZeme=sterk ? vec3(1.03,1.,.95) : vec3(1.13,.97,.78);
  }
  diffuseColor.rgb*=mix(vec3(1.),kresbaZeme*mix(vec3(1.),tonZeme,.8),dlazba*max(zblizka,.35*step(.5,druhZeme)*(1.-smoothstep(68.,115.,dal))));
}`;

// Chodník podél ulice. Druh je jeden pro celé místo a řídí se zemí, souřadnice jsou
// v metrech od osy chodníku a po délce ulice. Spáry tak běží kolmo k obrubníku.
export const kresbaChodniku = `
    vec2 osaChodniku=vec2((patro.x+4.)*16.,patro.y);
    vec2 bodChodniku=max(abs(dFdx(osaChodniku))+abs(dFdy(osaChodniku)),vec2(1.e-4));
    float zblizkaChodnik=1.-smoothstep(16.,58.,dal);
    if(vzorChodniku<.5){
      vec2 m=osaChodniku*vec2(4.38,2.2);
      m.x += .5 * mod(floor(m.y), 2.);
      vec2 okraj = abs(fract(m)-.5);
      float cele=ostre(max(bodChodniku.x*4.38,bodChodniku.y*2.2));
      zmena = (hash2(floor(m))*.18 - .05 - .26 * smoothstep(.425,.49,max(okraj.x,okraj.y)))*cele - .04;
      sparaChodniku=smoothstep(.412,.486,max(okraj.x,okraj.y))*cele;
    }else if(vzorChodniku==1. || vzorChodniku==6.){
      // Betonové desky se spárou po metru a půl, nebo čtvercové dlaždice.
      float strana=vzorChodniku==1. ? 1.52 : .4;
      vec2 m=osaChodniku/strana+vec2(.5,0.), mez=.5-abs(fract(m)-.5);
      float kus=hash2(floor(m));
      vec2 odSpary=mez*strana;
      if(vzorChodniku==1. && abs(osaChodniku.x)<.76) odSpary.x=1.;
      sparaChodniku=spara(odSpary,bodChodniku,.011);
      float skvrna=smoothstep(.5,.8,noise2(misto.xz*.61)+.24*(noise2(misto.xz*3.7)-.5));
      zmena=(vzorChodniku==1. ? .13 : .2*zblizkaChodnik)*(kus-.5)-.36*sparaChodniku-.12*skvrna;
      if(vzorChodniku==1. && kus>.62 && zblizkaChodnik>0.) zmena-=.26*praskliny(misto.xz+7.*kus,.007+.0012*dal)*zblizkaChodnik;
    }else if(vzorChodniku==2.){
      vec2 m=osaChodniku/vec2(3.1,5.3)+.5, mez=.5-abs(fract(m)-.5);
      float zaplata=step(.8,hash2(floor(m)))*step(.08,min(mez.x,mez.y));
      zmena=.17*(noise2(misto.xz*.8)-.5)-.13*zaplata;
      if(zblizkaChodnik>0.) zmena-=.3*praskliny(misto.xz,.009+.0013*dal)*zblizkaChodnik;
    }else{
      vec2 m=osaChodniku/.42, blok=floor(m), f=fract(m), bodCihly=bodChodniku;
      if(mod(blok.x+blok.y,2.)>.5) { f=f.yx; bodCihly=bodCihly.yx; }
      vec2 c=f*vec2(4.,2.), mez=.5-abs(fract(c)-.5);
      float blizka=ostre(max(bodCihly.x,bodCihly.y)/.105);
      sparaChodniku=spara(mez*vec2(.105,.21),bodCihly,.007);
      zmena=.26*(hash2(blok*7.+floor(c))-.5)*blizka-.36*sparaChodniku-.1*smoothstep(.5,.8,noise2(misto.xz*.61));
    }
    zmena+=.29*zrno;
`;
