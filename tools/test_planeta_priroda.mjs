import test from 'node:test';
import assert from './tvrzeni.mjs';
import { readFileSync } from 'node:fs';
import { relativniBarva } from './priprav_planeta_povrchy.mjs';
import { upravPokryv, maskaZahrad, zelen, krytina, vyuziti, BYDLENI, ZAHRADA, AREAL, SAD, LOUKA, PARK, HRISTE } from '../assets/planeta/puda.js';
import { cetnost, rozestupy } from '../assets/planeta/koruny.js';
import { trsPodrostu } from '../assets/planeta/podrost.js';
import { prekazky } from '../assets/planeta/prekazky.js';
import { pripravMosty, stupne, nastup } from '../assets/planeta/mosty.js';
import { zaznamenejBreh, upravBreh, zdiNabrezi } from '../assets/planeta/brehy.js';
import { terenMesta } from '../assets/planeta/podklad-mesta.js';
import { povrch } from '../assets/planeta/prostor.js';
import { vyskaTrasy, povrchCesty } from '../assets/planeta/meritko.js';
import { pohyb } from '../assets/planeta/pohyb.js';

const rovina=(size=17,h=3)=>({size,step:8,heights:new Float32Array(size**2).fill(h),domy:[],meta:{},trasy:[]});
const blizko=(a,b)=>assert.ok(Math.abs(a-b)<.0001,a+' ≠ '+b);
test('Satelit nepřepíše sady, zahrady, louky ani dlážděná náměstí',()=>{
  const data=rovina(5),profil={pas:'mirne'};
  data.uziti=[ZAHRADA,LOUKA,PARK,BYDLENI,AREAL,ZAHRADA,SAD,ZAHRADA,HRISTE,ZAHRADA];
  const kod=new Uint8Array(25).fill(50);
  kod[5]=102; kod[7]=80;
  data.heights[7]=-.25;
  data.rgb=new Uint32Array(25).fill(0x779742);
  const strecha=(x,z)=>x===16 && z===-8 ? 12 : -Infinity;
  upravPokryv(data,kod,strecha,profil);
  assert.deepEqual([...kod.slice(0,10)],[30,30,30,30,50,102,41,80,30,50]);
  assert.ok(profil.sady);
  assert.equal(vyuziti('landcover','grass','garden'),ZAHRADA);
  assert.equal(vyuziti('landcover','grass','allotments'),ZAHRADA);
  assert.equal(vyuziti('landcover','farmland','orchard'),SAD);
  assert.equal(vyuziti('landuse','residential'),BYDLENI);
  assert.equal(vyuziti('landuse','commercial'),AREAL);
  assert.equal(vyuziti('landcover','grass','park'),PARK);
  assert.equal(vyuziti('landuse','pitch'),HRISTE);
  assert.ok(zelen(0x628540)>.7 && zelen(0x858585)<.21);
});

test('Detail zahrady se drží u konkrétního domu a neobarví zelení střechu',()=>{
  const d=rovina(321);
  const k=new Uint8Array(321*321).fill(30);
  const c=(k.length-1)/2;
  k[c+1]=102;
  d.orto=(x,z)=>x<-12 ? 0x9a958f : 0x6ba442;
  const maska=maskaZahrad(d,k);
  assert.ok(maska[256*512+256]>190);
  assert.equal(maska[256*512+260],128);
  assert.ok(maska[256*512+230]<125);
  const dum={x0:1,x1:15,z0:1,z1:12,p:[[1,1],[15,1],[15,12],[1,12]]};
  assert.equal(krytina(d.orto,dum),undefined);
  assert.ok(krytina(()=>0xb26141,dum)>0x980000);
  assert.equal(krytina(()=>0xb26141,{...dum,barvaStrechy:0x434343}),undefined);
  // Severní svah byl na snímku ve stínu, střecha má mít barvu slunného svahu a sytost jí zůstane.
  const pul=krytina((x,z)=>z<6 ? 0x5a3c36 : 0xc0704f,dum), slozky=[pul>>16,pul>>8&255,pul&255];
  assert.ok(slozky[0]>165 && slozky[0]/slozky[2]>2.1,slozky.join());
});

test('Přesná nula, neznámá výška a lokální vrchol nejsou totéž',()=>{
  const c=(u,v,h=16,t=30)=>cetnost(t,u,h,false,.81,()=>v,0,0);
  assert.equal(c(PARK,16,0),0);
  assert.equal(c(HRISTE,12),0);
  assert.ok(c(PARK,0,null)<.05);
  assert.ok(c(LOUKA,16)<c(PARK,16));
  assert.ok(c(PARK,16)>c(PARK,22));
  assert.ok(c(null,16,16,10)>c(PARK,16));
  assert.deepEqual([102,103].map(t=>c(null,5,16,t)),[0,0]);
  const misto=rozestupy();
  assert.ok(misto(-.1,0,3));
  assert.ok(!misto(1,1,2));
  assert.ok(misto(7,0,2));
});

test('Liány, kapradiny i kořeny mají normály a omezenou geometrii',()=>{
  for(let i=8;i<=12;i++){
    const g=trsPodrostu(i,true);
    const n=g.attributes.position.count;
    assert.ok(n>0 && n%3===0 && n<6000);
    for(const a of Object.values(g.attributes)){
      assert.equal(a.count,n);
      assert.ok(a.array.every(Number.isFinite));
    }
    g.dispose();
  }
});

test('Odebrání dlaždice uvolní kmen i u hrany sousední buňky, listí neblokuje',()=>{
  const d={...rovina(),oblast:{stromy:['listnac','smrk'],dalsiStromy:{22:'ker'}}},k=prekazky(d);
  // Kmen hráč oběhne, prázdným místem proběhne rovně. Vrací, jak blízko středu se dostal.
  const probehni=()=>{
    const {p,krok}=pohyb(d,[0,0],90,assert.fail);
    let nejbliz=Infinity;
    for(let i=0;i<90;i++){ krok(1/60,0,1,0,true); nejbliz=Math.min(nejbliz,Math.hypot(p.x-7.99,p.z)); }
    assert.ok(p.x>11,p.x);
    return nejbliz;
  };
  k.pridej('0,0',[1,3,0,1,0,22,.1, 7.99,2.73,0,1,0,0,.7]);
  assert.equal(k.naraz(1,0,3),false);
  assert.equal(k.naraz(8.17,0,3),true);
  assert.equal(k.naraz(8.17,0,13),false);
  assert.equal(k.naraz(8.2,0,3,.26,8.15,0),false);
  assert.ok(probehni()>=k.sloup(8.17,0,3).r+.26);
  k.odeber('0,0');
  assert.equal(k.sloup(8.17,0,3),undefined);
  assert.ok(probehni()<.1);
});

test('Výška mostu se plynule spojí na hraně dvou dlaždic, chodec i doprava jsou na téže vozovce',()=>{
  const data=rovina(17);
  for(let i=0;i<data.heights.length;i++) if(Math.abs(i%17-8)<5) data.heights[i]=-2;
  data.trasy=[{p:[[-40,0],[0,0]],w:6,most:true},{p:[[0,0],[40,0]],w:6,most:true}];
  const [a,b]=data.trasy;
  assert.equal(pripravMosty(data.trasy,povrch(data)),2);
  blizko(a.niveleta.at(-1),b.niveleta[0]);
  assert.ok(a.niveleta.at(-1)>3);
  assert.equal(a.niveleta[0],3);
  const hra=pohyb(data,[0,0],0,assert.fail);
  blizko(hra.p.y,vyskaTrasy(data)(0,0,true));
  assert.ok(hra.p.stoji && !hra.p.leti);
  hra.krok(3,0,1,0,true);
  assert.ok(hra.p.stoji && hra.p.z< -3 && hra.p.z> -4.55);
  const pres=pohyb(data,[-45,0],90,assert.fail);
  for(let i=0;i<1800;i++) pres.krok(1/60,0,1,0,true);
  assert.ok(pres.p.x>45 && pres.p.stoji && !pres.p.leti);
});

test('Dlouhý most drží výšku obou břehů a odvodí šířku pouze pro středovou osu',()=>{
  const lavka=z=>({p:[[-240,z],[240,z]],trida:'path',podtrida:'pedestrian',most:true,w:2});
  const osa=lavka(0), bok=lavka(4), zadana={...lavka(-.4),sirkaZMapy:true};
  pripravMosty([osa,bok,zadana],x=>x<=-239?14:x>=239?22:-7,
    [[[-240,-5.15],[240,-5.15],[240,5.15],[-240,5.15]]]);
  assert.equal(osa.w,10.3);
  assert.equal(bok.w,2);
  assert.equal(zadana.w,2);
  const a=osa.niveleta;
  assert.ok(a[Math.floor(a.length/2)]>18);
  assert.ok(a.every((h,i)=>h>=14 && (!i || Math.abs(h-a[i-1])<.7)));
});

test('Pod mostem zůstává další cesta průchozí a strop zastaví jetpack',()=>{
  const d=rovina(9,2);
  d.trasy=[{p:[[-12,0],[12,0]],w:3,most:true,niveleta:[8,8]},{p:[[0,-28],[0,28]],w:4}];
  const h=pohyb(d,[0,4],0,assert.fail);
  h.krok(2.8,0,1,0,false);
  blizko(h.p.y,2.048);
  blizko(h.strop(0,0,2),7.52);
  h.jetpack();
  h.krok(2,0,0,1,false);
  assert.ok(h.p.y>5.6 && h.p.y+1.81<=7.521);
  blizko(vyskaTrasy(d)(0,0,true),8.048);
  blizko(vyskaTrasy(d)(0,0,false),2.048);
});

test('Stupně mají stejnou výšku v obou směrech a menší rozdíl než výška kroku',()=>{
  const d=rovina(5,2);
  for(let i=0;i<25;i++) d.heights[i]+=i%5*2;
  d.trasy=[{p:[[-8,0],[8,0]],w:1.9,podtrida:'steps'}];
  const a=stupne(4,8,16),b=stupne(8,4,16);
  assert.ok(a.v<=.16 && a.n===b.n);
  for(const t of [.18,.415,.977]) blizko(nastup(a,t),nastup(b,1-t));
  const vyska=povrchCesty(d);
  blizko(vyska(-7.93,0)+povrch(d)(-7.93,0),vyska(-7.67,0)+povrch(d)(-7.67,0));
  const h=pohyb(d,[-8,0],90,assert.fail);
  h.krok(6,0,1,0,true);
  assert.ok(h.p.x>8 && h.p.stoji);
});

test('Břeh sleduje vektorový obrys a nábřeží nevysune mořské dno nad hladinu',()=>{
  const d=rovina(17);
  zaznamenejBreh(d,[[[3,-64],[64,-64],[64,64],[3,64]]],[-64,-64,64,64]);
  const kod=Uint8Array.from(d.heights,(_,i)=>i%17>8?80:50);
  for(let i=0;i<kod.length;i++) if(kod[i]===80) d.heights[i]=-.6;
  upravBreh(d,kod);
  const h=povrch(d);
  assert.ok(h(2.25,0)>0 && h(4,0)<0);
  let zdi=0;
  zdiNabrezi(d,(p,o)=>{
    assert.ok(p.length>=3 && o.length===2);
    assert.ok(p.flat().every(Number.isFinite));
    zdi++;
  });
  assert.ok(zdi>=16);
});

test('Otevřený břeh bez budov dostane zpevněnou hranu jen v úseku zakresleného nábřeží',()=>{
  const d=rovina(17);
  zaznamenejBreh(d,[[[3,-64],[64,-64],[64,64],[3,64]]],[-64,-64,64,64]);
  const kod=Uint8Array.from(d.heights,(_,i)=>i%17>8?80:30);
  for(let i=0;i<kod.length;i++) if(kod[i]===80) d.heights[i]=-1;
  d.ploty=[{druh:'quay',p:[[3,-32],[3,0],[3,16]]}];
  upravBreh(d,kod);
  const h=povrch(d);
  assert.ok(d.nabrezi[8*17+9]>1 && !d.nabrezi[15*17+9]);
  blizko(h(0,0),h(2,0));
  assert.ok(h(2.98,0)>2.98 && h(3.02,0)<0 && h(2,56)<h(2,0));
});

test('Město vyrovná falešnou vyvýšeninu pod stavbou a zachová DMR i sklon',()=>{
  const d=rovina(23,9);
  d.buildings=[{}];
  d.cover=new Uint8Array(d.heights.length).fill(102);
  const c=(d.heights.length-1)/2;
  d.heights[c]=17;
  d.meta.dmr5g=true;
  terenMesta(d);
  assert.equal(d.heights[c],17);
  d.meta.dmr5g=false;
  terenMesta(d);
  assert.ok(d.heights[c]<10);
  for(let i=0;i<d.heights.length;i++) d.heights[i]=5+.5*(i%23);
  terenMesta(d);
  blizko(d.heights[c],10.5);
});

test('Sken povrchu nemění odstín, nese jen rozdíl od svého průměru',()=>{
  const albedo=Buffer.alloc(3*4096), ao=Buffer.alloc(3*4096,255);
  for(let i=0;i<4096;i++){
    const s=40*Math.sin(i*.37)+12*Math.sin(i*2.1);
    albedo.set([96+s,82+s*.9,70+s*.7].map(Math.round),3*i);
  }
  const b=relativniBarva(albedo,ao), prumer=[0,0,0], odchylka=[0,0,0];
  for(let i=0;i<b.length;i++) prumer[i%3]+=b[i]/4096;
  for(let i=0;i<b.length;i++) odchylka[i%3]+=Math.abs(b[i]-prumer[i%3])/4096;
  assert.ok(prumer.every(v=>Math.abs(v-128)<1),`průměry ${prumer.map(v=>v.toFixed(1))}`);
  assert.ok(odchylka[2]<odchylka[1]*1.05,'modrá nesmí kolísat víc než zelená');
});

test('Atlas povrchů má deset dvojic snímků, rozpoznatelnou hlavičku a omezenou velikost',()=>{
  const b=readFileSync(new URL('../data/planeta/povrchy.bin',import.meta.url));
  assert.deepEqual([...b.subarray(0,8)],[83,86,80,1,128,1,20,0]);
  assert.equal(b.toString('ascii',16,20),'WEBP');
  assert.ok(b.length<950000);
});
