import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../assets/vendor/three-187/three.module.js';
import { doplnDruhy, podilPalem, druhStromu, typLouky, sirsiZastavba, shluky, korunaNaPlazi } from '../assets/planeta/skladba.js';
import { strom, trava, podStromy } from '../assets/planeta/vegetace.js';
import { prekazky } from '../assets/planeta/prekazky.js';
import { trsPodrostu } from '../assets/planeta/podrost.js';
import { PARK, LOUKA, ZAHRADA, HRISTE, BYDLENI } from '../assets/planeta/puda.js';

function oblast(pas,sirka,pobrezi=true) {
  const tropy=pas==='tropy',lyze=pas==='hory';
  const d={pas,stromy:tropy?['prales','palma']:lyze?['smrk','ker']:
    pas==='more'?['oliva','cypris']:['listnac','smrk'],prales:tropy};
  doplnDruhy({origin:[0,sirka],pasBrehu:pobrezi?{}:null},d,new Uint8Array([10,20,30,50]));
  return d;
}
function konecne(g) {
  for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite));
  assert.ok(!g.index || g.index.array.every(i=>i<g.attributes.position.count));
}

test('Palmy patří do nízké teplé pobřežní zeleně, jezero a polární pás samy nestačí',()=>{
  const jih=oblast('more',-36),sever=oblast('more',36);
  const odhad=d=>podilPalem(d,34,50,PARK,10,8);
  assert.ok(odhad(jih)>.55);
  assert.equal(odhad(jih),odhad(sever));
  assert.equal(druhStromu(jih,4),'palma');
  assert.equal(druhStromu(jih,8),'listnac');
  assert.equal(odhad(oblast('more',36,false)),0);
  assert.equal(odhad(oblast('mirne',56)),0);
  assert.equal(odhad(oblast('hory',22)),0);
  assert.equal(odhad(oblast('tundra',64)),0);
  assert.equal(podilPalem(jih,7,30,PARK,308,9),0);
  assert.equal(podilPalem(jih,7,30,PARK,2,27),0);
  assert.equal(podilPalem(jih,7,30,HRISTE,2,17),0);
  for(const t of [20,40,41,90,95])assert.equal(podilPalem(jih,7,t,0,2,9),0);
  assert.ok(podilPalem(jih,37,10,0,2,9)<.1);
  assert.equal(podilPalem(jih,1300,50,PARK,2,9),0);
  assert.equal(oblast('tropy',4).dalsiStromy[4],undefined);
});

test('Úzká koruna na písku musí být potvrzená modelem a mimo vlny',()=>{
  assert.ok(korunaNaPlazi(0,0,9,7,x=>Math.abs(x)<.1?6:1));
  assert.ok(!korunaNaPlazi(0,0,9,7,(x,z)=>Math.hypot(x,z)<.7?8:0));
  assert.ok(!korunaNaPlazi(0,0,3,7,()=>7));
  assert.ok(!korunaNaPlazi(0,0,9,undefined,()=>7));
  assert.ok(!korunaNaPlazi(0,0,9,2,()=>2));
});

test('Vysoká louka i menší ostrůvky podrostu závisejí na využití okolí',()=>{
  assert.equal(typLouky(30,LOUKA,0),2);
  assert.equal(typLouky(30,0,1),1);
  assert.equal(typLouky(30,0,6),0);
  // Městský parčík s ulicemi kolem má krátký trávník, louka za vesnicí ne.
  const n=41,kod=new Uint8Array(n*n).fill(30),stred=20*n+20;
  assert.equal(typLouky(30,LOUKA,0,sirsiZastavba(kod,n,stred)),2);
  for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(Math.max(Math.abs(i-20),Math.abs(j-20))>8)kod[j*n+i]=50;
  assert.equal(typLouky(30,LOUKA,0,sirsiZastavba(kod,n,stred)),0);
  assert.equal(sirsiZastavba(kod,n,0),8);
  for(const u of [PARK,ZAHRADA,HRISTE,BYDLENI])assert.equal(typLouky(30,u,0),0);
  for(const t of [40,41,50,60,70,80,101,102])assert.equal(typLouky(t,0,0),0);
  const hodnoty=Array.from({length:600},(_,j)=>shluky(j-420,137+j));
  assert.ok(Math.max(...hodnoty)>.86 && Math.min(...hodnoty)<.12);
  for(let j=0;j<hodnoty.length;j++){
    assert.ok(hodnoty[j]>=0 && hodnoty[j]<=1);
    assert.equal(hodnoty[j],shluky(j-1444+1024,137+j));
  }
});

test('Kmen s liánami drží stejné kotvení i délku při přepnutí detailu',()=>{
  const prales=oblast('tropy',3);
  assert.equal(druhStromu(prales,6),'prales');
  const konce=[];
  for(const detail of [false,true]) {
    const g=strom(6,detail,prales);
    konecne(g);
    assert.ok(g.index.count<=(detail?190:40)*3);
    const {position:p,uv}=g.attributes;
    const vrcholy=[];
    for(let i=0;i<uv.count;i++) {
      if(Math.abs(uv.getY(i)-.461)>.0001)continue;
      vrcholy.push([p.getX(i),p.getY(i),p.getZ(i)]);
    }
    const y=vrcholy.map(p=>p[1]);
    assert.ok(Math.max(...y)-Math.min(...y)>9);
    const kraje=vrcholy.filter(p=>Math.abs(p[1]-.86)<.0001 || Math.abs(p[1]-10.46)<.0001);
    assert.ok(kraje.length>=6);
    konce.push(kraje);
    g.dispose();
  }
  for(const p of konce[0])assert.ok(konce[1].some(q=>q.every((v,i)=>v===p[i])));
});

test('Tvar nových trsů, květenství i nízkých keřů má omezený počet vrcholů',()=>{
  const d=oblast('more',34);
  const ker=strom(5,true,d),palma=strom(4,true,d);
  konecne(ker);konecne(palma);
  assert.ok(ker.index.count/3<=22 && palma.index.count/3<=190);
  for(const typ of [13,14,15,16]) {
    const g=trsPodrostu(typ,typ===15);
    konecne(g);
    const p=g.attributes.position;
    assert.ok(p.count>0 && p.count<5000);
    g.computeBoundingBox();
    if(typ===13)assert.ok(g.boundingBox.max.y<.3);
    if(typ===14)assert.ok(g.boundingBox.max.y>1);
    g.dispose();
  }
  ker.dispose();palma.dispose();
  const nizka=trava(d),vysoka=trava(d,true);
  nizka.computeBoundingBox();vysoka.computeBoundingBox();
  assert.ok(vysoka.boundingBox.max.y>2*nizka.boundingBox.max.y);
  assert.ok(vysoka.index.count/3<=16);
  konecne(vysoka);
  nizka.dispose();vysoka.dispose();
});

test('Tráva nezíská kolizi ani stín kmene, vedlejší stromy mají stejná pravidla jako hlavní',()=>{
  const data={oblast:oblast('tropy',3),size:5,step:8,heights:new Float32Array(25).fill(1)};
  const skupina=new T.Group(),stiny=podStromy(data),kmeny=prekazky(data);
  const trava=[0,1,0,1,0,7,.54];
  stiny.pridej(skupina,trava);
  assert.equal(skupina.children.length,0);
  const les=[...trava,1,1,0,1,0,5,.64,4,1,0,1,0,6,.83];
  stiny.pridej(skupina,les);
  assert.equal(skupina.children.length,1);
  konecne(skupina.children[0].geometry);
  kmeny.pridej('kus',les);
  assert.ok(!kmeny.naraz(0,0,1));
  assert.ok(!kmeny.naraz(1,0,1));
  assert.ok(kmeny.naraz(4,0,1));
  kmeny.odeber('kus');
  assert.ok(!kmeny.naraz(4,0,1));
  skupina.children[0].geometry.dispose();stiny.zrus();
});
