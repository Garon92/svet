import { osazeni, osazeniSteny, typ } from './ctvrt.js?v=0e2abc97';
import { ulice, celoDomu, stena, poleSteny, vyplneSalu } from './pruceli.js?v=0e2abc97';
import { prizemi, prvkySteny } from './parter.js?v=0e2abc97';
import { druhStrechy, izolace, tasky, terasa, vikyr, otvorLucerny, syta } from './krytina.js?v=0e2abc97';
import { sitStrechy, rohy, vyplneStitu, celeStity, krovDomu, sklonKrovu } from './strechy.js?v=0e2abc97';
import { stityKrovu } from './krov.js?v=0e2abc97';
import { stitove, kresliOkraje } from './krov-kresba.js?v=0e2abc97';
import { stresniOkna, zvykPodkrovi } from './vikyre.js?v=0e2abc97';
import { cihlyKraje } from './kraje.js?v=0e2abc97';
// Zdi, střechy a vybavení se vkládají do jediné sdílené sítě dlaždice.
import { ShapeUtils, Vector2 } from '../vendor/three-187/three.core.js';
import { bodySedla, svahySedla } from './prostor.js?v=0e2abc97';
import { zed, jeSin, vMetrech } from './ucel.js?v=0e2abc97';
import { rozvrzeniSteny, celaStena, jeClenity, smerHrany, jePodel } from './zdivo.js?v=0e2abc97';
import { stavPodloubi } from './podloubi.js?v=0e2abc97';
import { vykresliSloupky } from './pristresky.js?v=0e2abc97';
import { barvyVyplne } from './mistni-raz.js?v=0e2abc97';
import { vykresliNastavby } from './vybaveni-strech.js?v=0e2abc97';
import { klenba, rezyZdi } from './klenba.js?v=0e2abc97';
import { stenaProdejny } from './obchodni-dum.js?v=0e2abc97';
import { cimburi } from './cimburi.js?v=0e2abc97';
import { dilVzoru } from './vasil.js?v=0e2abc97';
import { kodSteny } from './slepa-pole.js?v=0e2abc97';
import { balkonyDomu, balkonySteny } from './balkony-zeme.js?v=0e2abc97';
import { kodBalkonu } from './balkony.js?v=0e2abc97';
import { smichej } from './barvy-mapy.js?v=0e2abc97';
import { postavSklenik } from './sklenik.js?v=0e2abc97';
import { vrataGaraze } from './vjezd-kresba.js?v=0e2abc97';

// Dva sousedé se stejným nátěrem nejsou nikdy stejně staří ani čistí. Pět stupňů jasu.
function stari(rgb,volba) {
  const k=.965+.0155*Math.floor(volba*61.7%1*5);
  return [rgb>>16,rgb>>8&255,rgb&255].reduce((s,v)=>s*256+Math.min(255,Math.round(v*k)),0);
}

// Značka barvy v mapě bývá plně sytý vzorník. Na velké ploše zdiva
// stáhneme jen jeho extrémy. V modelu domu zůstává původní hodnota.
export function stavebniBarva(rgb) {
  const r=rgb>>16, g=rgb>>8&255, b=rgb&255;
  const min=Math.min(r,g,b), max=Math.max(r,g,b), rozdil=max-min;
  // Tmavě zlatá v mapě bývá omšelý pískovec, na celé stěně by vypadala jako zlacení.
  if(r===max && g>.7*r && b===min && max<225) {
    const mez=58+Math.max(0,max-190)*1.6;
    if(rozdil>mez) { const k=mez/rozdil; return [r,g,b].reduce((s,j)=>s*256+Math.round(max-(max-j)*k),0); }
  }
  if(rozdil<=77 || max<112) return rgb;
  const prebytek=rozdil-77;
  const dole=min+.55*prebytek, nahore=max-.16*prebytek-.48*Math.max(0,max-215);
  const k=(nahore-dole)/rozdil;
  const teple=r===max && g<=b+27 ? .31*prebytek : 0;
  const kanal=j=>dole+(j-min)*k;
  return Math.round(kanal(r))*65536+Math.round(kanal(g)+teple)*256+Math.round(kanal(b));
}

// Tatáž vrcholová vějířová síť se používá při přistání v indexBudov.
// Ze středu musí být vidět všechny hrany, bez překrývajících se ploch.
export function lzeZastresit(p, x, z) {
  let orientace = 0;
  for (let i = 0; i < p.length; i++) {
    const [a, b] = p[i], [c, d] = p[(i + 1) % p.length];
    const s = (c-a)*(z-b) - (d-b)*(x-a);
    if (Math.abs(s) < .02 || s * orientace < 0) return false;
    orientace = s;
  }
  return true;
}

// Litinový sloupek s lucernou. Stejná síť a materiál jako ulice, místo
// samostatného bodového světla se rozsvítí jen skla pod stříškou.
export function lucerna(x, y, z, bod, barva, vyska=4.36) {
  const kov = barva(0x3e4848), sklo = barva(0xf1efd9);
  const profil = [[0,.135],[.48,.135],[.62,.077],[3.58,.054],[3.68,.176],
    [4.1,.222],[4.14,.278],[4.36,0]];
  const rohy = [[-1,-1],[-1,1],[1,1],[1,-1]];
  for (let i = 1; i < profil.length; i++) {
    const sviti = i === 5;
    function vrchol(j, k) {
      const [a,b] = rohy[j % 4], [h,r] = profil[k];
      bod(x+a*r, y+(h<1?h:vyska-4.36+h), z+b*r, sviti ? sklo : kov, sviti ? -10 : -1);
    }
    for (let j = 0; j < 4; j++) {
      vrchol(j,i-1); vrchol(j+1,i-1); vrchol(j,i);
      if (profil[i][1]) { vrchol(j,i); vrchol(j+1,i-1); vrchol(j+1,i); }
    }
  }
}

// Obydlené podkroví má ve štítě okna, podle šířky jedno nebo dvě, a nad nimi
// okénko na půdu. Do štítu, ke kterému přiléhá jiný dům, okno nepatří.
const bezOkenVeStitu=new Set([typ.sklo,typ.hala,typ.chram,typ.zdeny,typ.dvorec,typ.tovarna,typ.obchod]);
export function oknaStitu(d,[x,z],[u,v],y,strecha,h=d.hreben) {
  const w=Math.hypot(u-x,v-z), okna=[];
  if(!(w>=4.6 && h>=2) || d.modelStrechy && !d.svah && !d.krov || d.zed || d.kamen || d.clanek || d.sklenik || d.schody || d.podchod ||
    d.povrch===4 || bezOkenVeStitu.has(d.arch) || d.vyska<2.4) return okna;
  const ex=(u-x)/w, ez=(v-z)/w, mx=(x+u)/2, mz=(z+v)/2, ven=(mx-(d.x0+d.x1)/2)*-ez+(mz-(d.z0+d.z1)/2)*ex<0 ? -1 : 1;
  const nx=-ez*ven, nz=ex*ven;
  if(strecha) for(const t of [-.3,0,.3]) if(strecha(mx+ex*w*t+nx*1.3,mz+ez*w*t+nz*1.3)>y+.6) return okna;
  // Vejde se otvor o půlce šířky q s horní hranou ve výšce v pod šikminu?
  const volno=(s,q,v)=>Math.abs(s)+q<w/2*(1-v/h)-.42;
  const pridej=(s,q,od,vyska)=>okna.push({x:mx+ex*s,z:mz+ez*s,y:y+od,q,h:vyska,ex,ez,nx,nz});
  const los=d.styl*97%1, roztec=1.3+.42*los, dole=Math.min(.55,.16*h);
  const dve=volno(roztec,.52,dole+1.2);
  if(dve) for(const s of [-roztec,roztec]) pridej(s,.52,dole,1.2);
  else if(volno(0,.52,dole+1.15)) pridej(0,.52,dole,1.15);
  else if(volno(0,.36,dole+.8)) pridej(0,.36,dole,.8);
  if(okna.length && volno(0,.26,dole+2.45)) pridej(0,.26,dole+1.9,.55);
  return okna;
}
function oknoStitu(bod,{x,z,y,q,h,ex,ez,nx,nz},barva) {
  const deska=(r,y0,y1,ven,c,okno,jas)=>{
    for(const [s,t] of ven_[Math.sign(nx*-ez+nz*ex)||1]) {
      // Prosklené čelo vikýře má rám a sklo v podílech šířky a výšky.
      bod(x+ex*s*r+nx*ven,t?y1:y0,z+ez*s*r+nz*ven,c,okno?vikyr+.5+s*.32:-1,okno?.16+t*.713:0,jas);
    }
  };
  deska(q+.09,y-.13,y+h+.09,.025,barva(0xe9e4d8),false,1);
  deska(q,y,y+h,.045,barva(0xe9e4d8),true,1);
}
// Dva trojúhelníky obdélníku podle toho, na kterou stranu se štít dívá.
const ven_={1:[[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]],[-1]:[[1,0],[-1,0],[-1,1],[1,0],[-1,1],[1,1]]};

// Nepálená hlína má barvu místní půdy.
export const barvyHliny={MLI:[0xb98d64,0xaf8159,0xc49a70,0xa87a55,0xcaa57d],YEM:[0xb3906a,0xa57f5c,0xc09c74,0x9d7a5c],AFG:[0xb79d7c,0xab8f6f,0xc3aa88],
  PAK:[0xb79d7c,0xab8f6f,0xc3aa88],MAR:[0xc58d6b,0xb87c5b,0xd09c7a,0xc2a07a],USA:[0xc79870,0xb7835d,0xd3a980,0xbf8d69],IRN:[0xc0a27c,0xb3946e,0xcdb18c],
  UZB:[0xc3a983,0xb79a74,0xcfb792],CHN:[0xb99a72,0xad8c65,0xc4a680]};

// Podrobnosti plánujeme jen pro nejbližší výřezy. U husté zástavby drží
// rozpočet stálou mez i při několika stech domech v jediné dlaždici.
export function postavDomy(domy, cesty, profil, detail, bod, barva, teren, okoli) {
  // Pořadí v souboru může ponechat bez okapů i dům přímo před hráčem.
  // Při stavbě blízké sítě přidělujeme rozpočet podle vzdálenosti
  // k nejbližší části obrysu. Původní seznam a fyziku neměníme.
  if(detail && domy.length>12){
    const {px=0,pz=0}=okoli || {};
    const vzd=d=>Math.max(0,d.x0-px,px-d.x1)**2+Math.max(0,d.z0-pz,pz-d.z1)**2;
    domy=domy.slice().sort((a,b)=>vzd(a)-vzd(b));
  }
  const pisek = barva(0xffefd7),bila=barva(0xf0f0e9);
  const omitkyBloku=[0xe7e6df,0xe2e1db,0xd4d8d6,0xe8e5da,0xe2d6c1,0xddd9cb,0xe0e3de,0xe4e2db];
  const plotyCihel=profil.cihly ?? cihlyKraje(profil.stat,profil.region);
  // Hladká bílá, šedá a béžová novostaveb, škrábaný břízolit domů z let 1921 až 1960.
  const slohove=profil.region==='suche' || profil.region==='kolonie' ? {} : {
    [typ.novy]:[0xf0efea,0xe6e4dd,0xd9d6cf,0xc9c8c4,0xeee6d6,0xb9b7b2,0xf4f3ef,0x8d8f90],
    [typ.prosty]:[0xd9cdb4,0xcfc4ae,0xc9c3b6,0xd8c6a0,0xc7b59a,...profil.fasady]};
  slohove[typ.hlineny]=barvyHliny[profil.stat || profil.odhadJizdy] || barvyHliny.MLI;
  const cesta=domy.length ? ulice(cesty) : null;
  const podkrovi=zvykPodkrovi(profil.stat || profil.odhadJizdy,profil.region,profil.bod?.[1]);
  const rozpocet={osteni:320,vyzdoba:12120,vchody:225,okapy:315,osobite:1880,krovy:118,okraje:900};
  let zbyva=domy.length;
  const kamen = [0xc59c71, 0xd9b690, 0xd3a675, 0xe7c494];
  const sklenene = [0x64879f, 0x7b919d, 0x567683, 0x8a9aa1, 0x6c8a8c];
  // Nátěry prken a odstíny kamene podle země. Kde nic nevíme, zůstává barva dřeva.
  const kontejnery=[0x7b5a4e,0x5f6670,0x80705a,0x6a5b58];
  // Plechové haly bývají bílé a šedé, sem tam modré, béžové nebo zelenavé.
  const barvyHal=[0xd9dbda,0xc6cacb,0xe4e2da,0xb3bcc2,0x9fb0bd,0xd5cdb8,0xcfd2d0,0xa9b5a6,0x8d979e,0x7f97ad,0xdedcd2,0xb98f78];
  const palubky=profil.obklad?.prkna ?? [0x9b6946,0x86603f,0xa87c54,0x77583e], kamenDomu=profil.obklad?.kameny ?? [0xb9ac94,0xaca08a,0xc6baa0];
  const vyplne = [0xf3eee2, 0xece1c8, 0xf6f2e8, 0xe5d1a4, 0xdfbf94, 0xd6a88c, 0xeee8da, 0xe8dfcf];
  const steny = [0xdedcd6, 0xc9c7c1, 0xe9e7e2, 0xb4b1aa, 0xcfc5b4, 0xa3a19c, 0xf0efeb, 0x9a6a50];
  for (const d of domy) {
    zbyva--;
    if(d.svatyne?.cely) continue;
    if(d.sklenik && d.zed) { postavSklenik(d,d.zed===zed.tabule,detail,bod,barva,okoli); continue; }
    const { min, y, p, styl } = d;
    const panel=d.arch===typ.bytovy && (d.rada || d.bytovy || d.material==='panels') && !d.stit;
    const rimsa=panel || [typ.sklo,typ.kancelare,typ.novy].includes(d.arch) ? bila : pisek;
    const odstiny = d.kamen ? kamen : d.hrazdeni ? vyplne : panel ? omitkyBloku : !d.zed && slohove[d.arch] || profil.fasady;
    const zaklad = odstiny[Math.floor((d.odstin ?? styl) * odstiny.length)];
    const vezicka=d.clanek && d.stit && d.arch===typ.chram;
    // Díly jedné budovy ze stejného staviva mají i stejný odstín.
    const volba=d.odstin ?? styl;
    const omitka=vezicka ? 0x5b5754 : d.clanek ? 0xb9a894 : d.zed===zed.svetlik ? barvyHal[Math.floor(styl*7.31%1*barvyHal.length)] : d.zed===zed.terminal ? (styl<.5 ? 0xc3c8ca : 0xb4b7b5) : d.zed===zed.kabina || d.zed===zed.beton && d.ridiciVez ? 0xc6c5bf : d.zed>=zed.kontejnery ? kontejnery[Math.floor(styl*kontejnery.length)] :
      d.zed===zed.pavilon ? ((profil.stat || profil.odhadJizdy)==='JPN' && styl<.8 ? (styl<.4 ? 0x7f664c : 0x94806a) : 0x9e3024) : d.zed===zed.podstavec ? 0xbdb6a7 :
      d.zed===zed.lod || d.zed===zed.zvonice || d.zed===zed.vez ? 0xc3b395 :
      d.zed===zed.sport ? 0xb5c4c6 : d.zed===zed.sal ? 0xdacdb9 : d.zed===zed.galerie ? steny[Math.floor(styl*steny.length)] : d.zed===zed.silo ? 0xb1b5b6 :
      d.obchodniDum ? (styl<.32?0xb7b9b9:styl<.72?0x8c979b:0xc2b7a3) :
      d.kostra ? barvyVyplne[d.kostra][Math.floor(volba*barvyVyplne[d.kostra].length)] :
      d.material==='stone' ? profil.obklad ? kamenDomu[Math.floor(volba*kamenDomu.length)] : volba<.51?0xae9e87:0xbdb6a9 :
      d.material==='cement_block' ? (volba<.5?0xa7a59e:0x969690) :
      d.material==='mud' ? (volba<.5?0xa98a68:0xb99c78) :
      d.material==='glass' && !d.zed ? sklenene[Math.floor(volba*sklenene.length)] :
      d.arch===typ.dvorec ? (styl<.56 ? 0x9a9287 : 0xb8b8b0) :
      d.arch===typ.kancelare ? (styl<.5 ? 0x868b8f : 0xb4bbb9) :
      d.arch===typ.radovy || d.arch===typ.cihla || d.arch===typ.tovarna || d.povrch===2 || d.material==='brick' || d.obklad==='cihla' ? plotyCihel[Math.floor(volba*plotyCihel.length)] :
      d.material==='concrete' && !panel ? (volba<.45?0xb7b8b2:0xc2bdb2) :
      d.povrch===3 || d.obklad==='drevo' ? palubky[Math.floor(volba*palubky.length)] :
      d.obklad==='kamen' || d.arch===typ.zdeny ? kamenDomu[Math.floor(volba*kamenDomu.length)] :
      d.povrch===4 ? 0xadb4b5 : zaklad;
    const barvaZdi=d.omitka ?? omitka;
    const nater=d.kamen ? zaklad : d.zed===zed.pavilon ? barvaZdi : stavebniBarva(barvaZdi===zaklad && !panel ? stari(zaklad,volba) : barvaZdi);
    const zakladni=osazeni(d,d.pruceli?.hrana!=null ? null : d.pruceli);
    // Balkony kreslí materiál stěny (balkony.js). Barvy do mapy lidé zapisují hlavně u nápadných
    // domů, obyčejný činžák s balkony proto bývá bledší.
    const balkony=balkonyDomu(d,profil,zakladni.patra), sBalkony=new Set();
    const c=barva(balkony && barvaZdi===zaklad ? smichej(nater,0xe9e5da,.5) : nater);
    const povrch=druhStrechy(d,profil);
    const odstin=d.barvaBane ?? (vezicka ? 0x44404a : d.modelStrechy==='jehlan' ? 0x46474c :
      d.modelStrechy==='pagoda' ? 0x304d72 : d.zed===zed.sport ? 0x889da7 :
      d.arch===typ.dvorec ? (styl<.51 ? 0x505054 : 0x696b6d) :
      d.zed===zed.pavilon ? 0x4c5c6e :
      d.modelStrechy==='dome' || d.modelStrechy==='onion' ? 0x608777 : povrch!==izolace && povrch!==terasa ?
      profil.strechy[Math.floor((styl * 13 % 1) * profil.strechy.length)] :
      profil.region === 'suche' ? 0xdac6a9 : styl < .67 ? 0x94948c : 0xbeb9ae);
    const barvaKrytiny=d.barvaStrechy ?? d.rada?.krytina ?? (vezicka || d.barvaBane!=null && !d.letecky ? odstin : d.krytina) ?? odstin;
    const zeSnimku=povrch===tasky && !d.sklenik && d.barvaStrechy==null && barvaKrytiny!==odstin;
    const krytina=d.kamen || d.schody || (d.clanek && !d.stit && d.barvaStrechy==null) ? c :
      zeSnimku ? barva(syta(barvaKrytiny)) :
      barva(d.sklenik ? 0xdddfe2 : d.glazura ? barvaKrytiny : stavebniBarva(barvaKrytiny));
    // Boky vikýřů bývají oplechované nebo obložené krytinou, omítnuté jen občas.
    const bokVikyre=styl*9.7%1<.28 ? c : barva(smichej(barvaKrytiny,0x55575a,.5));
    const cx = (d.x0 + d.x1) / 2, cz = (d.z0 + d.z1) / 2;
    const vektory = ring => ring.map(([x,z]) => new Vector2(x,z));
    const obrys = vektory(p);
    const hreben = d.hreben ?? 1.4;
    const zFotky=d.pruceli?.hrana!=null ? osazeni(d) : zakladni;
    const smer = ShapeUtils.isClockWise(obrys) ? -1 : 1;
    const letni=[typ.veranda,typ.bungalov].includes(d.arch);
    const vylozeni=d.stit && !d.podchod && !d.zed && !d.kamen && !d.schody && !d.spoje && d.vyska>2.42 &&
      (letni || [typ.posuvne,typ.statek,typ.vila,typ.drevo,typ.okenice].includes(d.arch));
    const presah=vylozeni ? (letni?.86:d.arch===typ.posuvne?.64:.42)+styl*.25 : 0;
    let celaPresahu;
    // Směr k ulici vybíráme i za hranicí detailu. Obchodní parter a slepé
    // boky tak při přechodu mezi sítěmi nezmění umístění.
    const celo=d.clanek ? null : celoDomu(d,zakladni,zFotky,smer,cesta,teren,okoli);
    const vchod=detail && (!d.podloubi || d.podloubi.i!==celo?.i) && rozpocet.vchody && rozpocet.vyzdoba>32 ? celo : null;
    let nej = 0, sx = 1, sz = 0;
    for (let i=0,j=p.length-1;i<p.length;j=i++) {
      const dx=p[i][0]-p[j][0], dz=p[i][1]-p[j][1];
      const l=Math.hypot(dx,dz);
      if (l>nej) { nej=l; sx=dx/l; sz=dz/l; }
    }
    const clenity=jeClenity(d,nej), smerCela=celo && smerHrany(p,celo.i), zdi=d.krov ? [] : null;
    // Zeď k sousedovi bývá jen nahozená, nátěr průčelí na ni nedošel.
    let nahoz;
    okoli?.dum?.(d,sx,sz);
    const otevrene=d.pruchod?.oblouk===0 ? new Set() : null;
    const vedlejsi=celo?.vedlejsi?.slice(0,vchod ? Math.max(0,Math.min(rozpocet.vchody-1,
      Math.floor((rozpocet.vyzdoba-32)/16))) : 0) || [];
    function fasada(f) {
      if(!f.dvur && d.podloubi?.i===f.i){
        stavPodloubi(d,bod,barva,c,detail);
        if(!d.podloubi.oblouk){
          const osy=d.pruceli?.hrana===f.i ? zFotky : zakladni;
          stena(d,f.i,null,osy,c,bod,null,{...f,min:d.podloubi.y,obchod:false});
        }
        return false;
      }
      if(d.obchodniDum && !d.pruchod){
        const vstup=f.hlavni && (celo?.i===f.i?celo:celo?.vedlejsi.find(q=>q.i===f.i));
        stenaProdejny(d,f,bod,c,teren,vstup||null);
        return false;
      }
      const osy=f.dvur ? zakladni : osazeniSteny(d,f.i,zakladni,zFotky);
      const snimek=!f.dvur && d.fotosteny?.find(v=>v.hrana===f.i);
      if(snimek?.kresba)f.kresba=snimek.kresba;
      const odstin=snimek?.omitka!=null?barva(stavebniBarva(snimek.omitka)):c;
      if(snimek?.prizemi) f.sokl=barva(stavebniBarva(snimek.prizemi.odstin));
      if(snimek && jeSin(d.zed) && !d.podchod && vyplneSalu(d,f,snimek,bod,odstin)){
        f.kod=d.zed;
        if(detail)celaStena(d,f,odstin,bod,barva,rozpocet,snimek);
        return false;
      }
      rozvrzeniSteny(d,f,osy,teren,okoli?.strecha,okoli?.typ);
      if (f.pozarni) nahoz ||= c.clone().lerp(barva(0xa8a199),.5);
      const hala=vMetrech(f.kod);
      // Hala potřebuje v materiálu svou výšku a číslo, podle kterého se liší vrata a obklad.
      if(hala) okoli?.dvere?.(Math.round(100*Math.min(300,d.vyska)),1+Math.floor(styl*7919%1*998));
      if (f.kod || f.min>d.min) celaStena(d,f,f.pozarni ? nahoz : odstin,bod,barva,detail && rozpocet);
      if(hala) okoli?.dvere?.(0,0);
      if (f.kod) return false;
      const vstup=f.hlavni && f.min===d.min ? (vchod?.i===f.i ? vchod : vedlejsi.find(q=>q.i===f.i)) : null;
      if(detail && snimek?.prvky && !d.pruchod && !d.zed && f.min===d.min)
        prvkySteny(d,f,snimek.prvky,bod,barva,teren,okoli,rozpocet,vstup);
      if(f.obchod) f.obchod=!!f.prodej;
      if(otevrene && !f.dvur && f.min===d.min){
        // Přízemí dlouhého bloku pokračuje na obou stranách průchodu.
        // Vyřízneme jen samotný otvor, včetně kratších odskočených stěn.
        otevrene.add(f.i);
        f.min=d.pruchod.pata;
        const rezy=rezyZdi(d.pruchod,f.x,f.z,f.ux,f.uz,f.delka);
        if(rezy.length)f.vyrezy=rezy.map(v=>({...v,strop:osy.patra-(d.y-d.min)/osy.krok}));
      }
      // Změřené průčelí, stěna s lodžiemi a průchod mají okna v každém poli.
      const zmerena=snimek || osy.foto || d.pruceli?.hrana===f.i || otevrene;
      if(!zmerena){
        const q={delka:f.delka,nej:f.nej,dvur:f.dvur,podelCela:f.podelCela,poli:Math.round(f.delka/osy.modul),
          ulicni:f.hlavni || !f.dvur && !!okoli?.uCesty?.((f.x+f.xx)/2+f.nx*4,(f.z+f.zz)/2+f.nz*4,3)};
        const pole=balkony && (vstup?.osy ?? poleSteny(d,f,osy));
        if(pole && !pole.osy && f.min===d.min && !f.pozarni && !f.vyrezy) f.balkon=balkonySteny(balkony,{...q,poli:pole.n});
        if(f.balkon){ if(!f.dvur) sBalkony.add(f.i); }
        else if(celo?.lodzie?.i!==f.i) f.pole=kodSteny(d,q,profil.stat || profil.odhadJizdy);
      }
      // Garáž v průčelí, na kterou vede vjezd. Okno pod vraty zmizí i v dálce.
      const garaz=!f.dvur && d.vrataGaraze?.i===f.i && f.min===d.min && !f.vyrezy;
      if(garaz) (f.vylohy??=[]).push({x:d.vrataGaraze.s,sirka:d.vrataGaraze.w+.3});
      f.pole ||= 0;
      okoli?.pole?.(f.pole);
      if(f.balkon) okoli?.balkon?.(kodBalkonu(f.balkon));
      stena(d,f.i,vstup,osy,odstin,bod,f.vyrezy ? null : rozpocet,f);
      okoli?.pole?.(0);
      if(f.balkon) okoli?.balkon?.(0);
      if(garaz) vrataGaraze(d,f,profil.stat || profil.odhadJizdy,bod,barva,teren,okoli);
      return true;
    }
    for (let i = 0; i < p.length; i++) {
      if(d.spoje?.includes(i)) continue;
      const [x, z] = p[i], [xx, zz] = p[(i + 1) % p.length];
      const delka = Math.hypot(xx - x, zz - z);
      if (delka < .01) continue;
      const ux = (xx - x) / delka, uz = (zz - z) / delka;
      const nx = uz * smer, nz = -ux * smer;
      const vstup=celo?.i===i ? celo : celo?.vedlejsi.find(q=>q.i===i);
      const zed_={p,i,x,z,xx,zz,delka,ux,uz,nx,nz,nej,clenity,hlavni:!!vstup,dvur:false,podelCela:jePodel(smerCela,ux,uz),
        prodej:vstup?.prodej,druh:vstup?.druh,sloupec:vstup?.sloupec}, okna=fasada(zed_);
      if(zdi) zdi[i]=zed_;
      if (d.stit && d.sedlo == null && !d.modelStrechy) {
        const hloubka = Math.hypot((cx-x)*nx + (cz-z)*nz, hreben);
        bod(x, y, z, krytina, povrch, 0);
        bod(cx, y + hreben, cz, krytina, povrch + (cx-x)*ux + (cz-z)*uz, hloubka, 1.08);
        bod(xx, y, zz, krytina, povrch + delka, 0);
      }
      if (detail && rozpocet.okapy && okna && !zdi) {
        rozpocet.okapy--;
        // Před sluncem a deštěm kryje verandu šikmý přesah. Průsečík
        // odsazených hran u nároží spojí obě desky střechy bez mezery.
        if(presah && delka>2.25 && rozpocet.krovy>0 && [.14,.5,.86].every(t=>
            !(okoli?.strecha?.(x+ux*delka*t+nx*presah,z+uz*delka*t+nz*presah)>y-.69))){
          rozpocet.krovy--;
          const roh=(a,b,t)=>{
            const [u,v]=p[(i+(t?2:p.length-1))%p.length];
            const l=Math.hypot(u-a,v-b) || 1;
            const dx=(v-b)*smer*(t?1:-1)/l,dz=(a-u)*smer*(t?1:-1)/l;
            const k=Math.max(.56,1+nx*dx+nz*dz);
            return [a+presah*(nx+dx)/k,b+presah*(nz+dz)/k];
          };
          const q=[p[i],p[(i+1)%p.length],roh(xx,zz,true),roh(x,z,false)];
          const sklon=presah*(letni?.19:.31),kraj=y-sklon;
          function deska(i,j,k,l,c,jas,strecha=false){
            for(const a of [i,j,k,i,k,l]){
              const [u,v]=q[a%4];
              bod(u,(a%4<2?y:kraj)-(a>=4?.149:0),v,c,
                strecha?povrch+(u-x)*ux+(v-z)*uz:-1,strecha?(a%4<2?0:presah):0,jas);
            }
          }
          deska(0,1,2,3,krytina,1,true);
          deska(4,7,6,5,rimsa,.48);
          deska(3,2,6,7,rimsa,.85);
          // U krátké sousední hrany či zdi vedlejšího domu může kraj
          // přesahu zůstat otevřený. Ve společném rohu čela vynecháme.
          celaPresahu??=new Map();
          const j=(i+1)%p.length;
          if(!celaPresahu.delete(i))celaPresahu.set(i,()=>deska(0,3,7,4,rimsa,.81));
          if(!celaPresahu.delete(j))celaPresahu.set(j,()=>deska(2,1,5,6,rimsa,.81));
          continue;
        }
        // Profil římsy vystupuje 16 cm ven, zůstává pod hranou pro přistání.
        function kraj(k, pokles, sirka, jas) {
          bod((k ? xx : x) + nx*sirka, y-pokles, (k ? zz : z) + nz*sirka, rimsa, -1, 0, jas);
        }
        kraj(0,0,.16,.88); kraj(1,0,.16,.88); kraj(0,.22,.16,.67);
        kraj(0,.22,.16,.67); kraj(1,0,.16,.88); kraj(1,.22,.16,.67);
        kraj(0,.22,.16,.48); kraj(1,.22,.16,.48); kraj(0,.22,0,.33);
        kraj(0,.22,0,.33); kraj(1,.22,.16,.48); kraj(1,.22,0,.33);
      }
    }
    if(celaPresahu)for(const uzavri of celaPresahu.values())uzavri();
    for (const dvur of d.diry || []) {
      const strana=ShapeUtils.isClockWise(vektory(dvur)) ? 1 : -1;
      for (let i=0; i<dvur.length; i++) {
        const [x,z]=dvur[i], [xx,zz]=dvur[(i+1)%dvur.length];
        const delka=Math.hypot(xx-x,zz-z);
        if (delka<.01) continue;
        const ux=(xx-x)/delka, uz=(zz-z)/delka;
        fasada({p:dvur,i,x,z,xx,zz,delka,ux,uz,nx:uz*strana,nz:-ux*strana,nej,clenity,hlavni:false,dvur:true});
      }
    }
    if (d.pruchod) klenba(d,detail,bod,c,barva,otevrene);
    else if (d.podchod && d.stit) {
      const vse = d.diry ? [p,...d.diry].flat() : p;
      for (const t of ShapeUtils.triangulateShape(obrys,(d.diry||[]).map(vektory))) {
        for (const k of t) bod(vse[k][0],min,vse[k][1],c,-1,0,.43);
      }
    }
    if (d.modelStrechy) {
      const obla=d.modelStrechy==='onion' || d.modelStrechy==='dome', vez=obla || d.modelStrechy==='jehlan';
      // Švy plechu na báni vedou od paty k vrcholu, ne rovnoběžně přes ni.
      const zeber=obla && p.length>=8 ? Math.max(14,Math.min(44,Math.round((d.x1-d.x0)*1.65)))/10.93 : 0;
      if(obla && p.length>=10) okoli?.hladce?.(true);
      const pagoda=d.modelStrechy==='pagoda';
      for (const t of sitStrechy(d)) for (const [x,z,h,l,r] of t) {
        const u=(x-cx)*sx+(z-cz)*sz, v=(z-cz)*sx-(x-cx)*sz;
        if (t.material===3) bod(x,y+h,z,barva(0x285e63),-1,0,.82);
        else if (t.material===4) bod(x,y+h,z,barva(0xd0a550),-1,0,1.08);
        else if (t.material===5) bod(x,y+h,z,krytina,otvorLucerny+l,r);
        else if (t.material===2) bod(x,y+h,z,rimsa,vikyr+l,r,.92);
        else if (t.material===1) bod(x,y+h,z,bokVikyre,-1,0,.76);
        else if (t.material===6) bod(x,y+h,z,krytina,povrch+l,r,.85+.23*h/hreben);
        else if (d.schody) bod(x,y+h,z,c,-49,h,.92);
        else if (d.vzor) {
          // Barvu dostane celý trojúhelník podle svého těžiště, vzor tak má ostré hrany.
          const m=Math.atan2(t[0][1]+t[1][1]+t[2][1]-3*cz,t[0][0]+t[1][0]+t[2][0]-3*cx)/(2*Math.PI)+1;
          bod(x,y+h,z,barva(d.vzor.barvy[dilVzoru(d.vzor.druh,m%1,(t[0][2]+t[1][2]+t[2][2])/(3*hreben))]),-1,0,.9+.18*h/hreben);
        }
        else if (pagoda || zeber) {
          const a=Math.atan2(t[0][1]-cz,t[0][0]-cx), b=Math.hypot(x-cx,z-cz)<.001 ? a : Math.atan2(z-cz,x-cx);
          const theta=b-a>Math.PI ? b-2*Math.PI : a-b>Math.PI ? b+2*Math.PI : b;
          if(pagoda) bod(x,y+h,z,krytina,povrch+theta*38/Math.PI,h,.93-.11*h/hreben);
          else bod(x,y+h,z,krytina,povrch+theta*zeber,h,.85+.23*h/hreben);
        }
        else bod(x,y+h,z,krytina,povrch+u,vez ? h : v,.85+.23*h/hreben);
      }
      if(obla && p.length>=10) okoli?.hladce?.(false);
      if (d.modelStrechy==='pult') {
        const q=rohy(d);
        for (const [i,h] of [[1,0],[2,1],[2,0],[2,0],[2,1],[3,1],[2,0],[3,1],[3,0],[3,0],[3,1],[0,0]]) {
          bod(q[i][0],y+h*hreben,q[i][1],d.glazura ? krytina : c,d.schody ? -6 : -1);
        }
      }
      if (zdi) {
        stitove(d,zdi,bod,c,nahoz,okoli?.pole);
        // Slepý štít nemá okna ani v podkroví.
        for(const s of stityKrovu(krovDomu(d))) if(!s.hrany.every(i=>zdi[i]?.kod))
          for(const o of oknaStitu(d,s.a,s.b,y,okoli?.strecha,s.vyska*sklonKrovu(d))) oknoStitu(bod,o,barva);
        if(detail && rozpocet.okraje) rozpocet.okraje-=kresliOkraje(d,bod,barva,profil.stat || profil.odhadJizdy,rozpocet.okraje);
        if(detail) stresniOkna(d,podkrovi[2],bod,barva);
      }
      if (d.svah) vyplneStitu(d,(a,b,e)=>{
        for(const [x,z,h,u] of [a,b,e]) {
          if(d.zed===zed.lod) bod(x,y+h,z,c,-48.4+u*.8,h/hreben);
          else bod(x,y+h,z,d.glazura ? krytina : c,-1,0,.81);
        }
      });
      if (d.svah) for(const [a,b] of celeStity(d)) for(const o of oknaStitu(d,a,b,y,okoli?.strecha)) oknoStitu(bod,o,barva);
    }
    if (d.sedlo != null) {
      const vrcholy = bodySedla(d);
      const [x0,z0] = vrcholy[0], dx = vrcholy[1][0]-x0, dz = vrcholy[1][1]-z0;
      const delka = Math.hypot(dx,dz);
      if (!d.modelStrechy) for (const t of svahySedla) for (const k of t) {
        const [x,z] = vrcholy[k];
        const u = ((x-x0)*dx + (z-z0)*dz)/delka;
        const v = ((x-x0)*dz - (z-z0)*dx)/delka;
        bod(x,k>=4 ? y+hreben : y,z,krytina,povrch+u,v,k>=4 ? 1.08 : .9);
      }
      for (const i of [1,3]) {
        const [x,z] = vrcholy[i], [u,v] = vrcholy[(i+1)%4], [a,b] = vrcholy[i===1 ? 5 : 4];
        if (d.zed===zed.lod) {
          bod(x,y,z,c,-48.4,0); bod(a,y+hreben,b,c,-48,1); bod(u,y,v,c,-47.6,0);
        } else {
          if (d.arch===typ.statek || d.arch===typ.vila || d.arch===typ.radovy) {
            bod(x,y,z,c,-26.2,0); bod(a,y+hreben,b,c,-26,1); bod(u,y,v,c,-25.8,0);
          } else { bod(x,y,z,c); bod(a,y+hreben,b,c); bod(u,y,v,c); }
          for(const o of oknaStitu(d,[x,z],[u,v],y,okoli?.strecha)) oknoStitu(bod,o,barva);
        }
      }
    } else if (!d.stit) {
      const diry = (d.diry || []).map(vektory);
      const vse = diry.length ? [p,...d.diry].flat() : p;
      const rx=d.rada?.x ?? cx, rz=d.rada?.z ?? cz;
      if(d.rada) { sx=d.rada.sx; sz=d.rada.sz; }
      for (const t of ShapeUtils.triangulateShape(obrys,diry)) {
        for (let j=2; j>=0; j--) {
          const [x,z] = vse[t[j]];
          const u = (x-rx)*sx+(z-rz)*sz, v = (z-rz)*sx-(x-rx)*sz;
          bod(x,y,z,krytina,d.kamen || d.clanek ? -1 : povrch+u,v);
        }
        if (d.podchod && !d.pruchod) for (const k of t) bod(vse[k][0],min,vse[k][1],c,-1,0,.43);
      }
    }
    if(d.sloupky) vykresliSloupky(d,bod,barva);
    if(d.cimburi && !d.stit) cimburi(d,smer,bod,c,detail);
    if(d.nastavby)vykresliNastavby(d,bod,barva,detail,okoli?.hladce,{c,krytina,povrch});
    if (vchod) {
      rozpocet.vchody-=1+vedlejsi.length;
      // Z větší dávky nevyčerpáme vše na prvních pár domech. Rezerva na
      // základní vchody ve zbytku ulice zůstává i v husté zástavbě.
      const rezerva=Math.min(zbyva,rozpocet.vchody)*25;
      const limit=Math.max(26,rozpocet.vyzdoba-rezerva);
      const cast={vyzdoba:limit};
      for(const q of [vchod,...vedlejsi]) q.balkony=sBalkony.has(q.i);
      if(vchod.lodzie && sBalkony.has(vchod.lodzie.i)) vchod.lodzie=null;
      for(const q of vedlejsi) if(d.podloubi?.i!==q.i) prizemi(d,q,profil,bod,barva,teren,okoli,cast,c,true);
      prizemi(d,vchod,profil,bod,barva,teren,okoli,cast,c);
      rozpocet.vyzdoba-=limit-cast.vyzdoba;
    }
  }
}

// Rozřízneme pruh přesně v hranách trojúhelníků výškové sítě (SV–JZ).
// Odpadá podélné vzorkování po 2 m, tráva tak nevystoupí středem vozovky
// a řídký i blízký model leží ve stejné výšce. Zbývající složky nesou UV a výšku.
export function rozdelPruh(pas, krok, vloz) {
  function del(p, osa) {
    if (osa === 3) {
      vloz(p);
      return;
    }
    function souradnice(v) { return osa === 2 ? v[0] + v[1] : v[osa]; }
    let a = Infinity, b = -Infinity;
    for (const v of p) {
      const t = souradnice(v);
      a = Math.min(t, a);
      b = Math.max(t, b);
    }
    for (let hrana = (Math.floor((a + 1e-6) / krok) + 1) * krok; hrana < b - 1e-6; hrana += krok) {
      const pred = [], za = [];
      let v = p[p.length - 1], x = souradnice(v) - hrana;
      for (const w of p) {
        const y = souradnice(w) - hrana;
        if (x * y < 0) {
          const t = x / (x - y);
          const prusecik = v.map((n, i) => n + (w[i] - n) * t);
          pred.push(prusecik);
          za.push(prusecik);
        }
        if (y <= 0) pred.push(w);
        if (y >= 0) za.push(w);
        v = w;
        x = y;
      }
      if (pred.length >= 3) del(pred, osa + 1);
      p = za;
    }
    if (p.length >= 3) del(p, osa + 1);
  }
  del(pas, 0);
}
