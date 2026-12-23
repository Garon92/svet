import test from 'node:test';
import assert from 'node:assert/strict';
import { Color, Ray, Vector3 } from '../assets/vendor/three-187/three.core.js';
import { chodby, narovnej } from '../assets/planeta/chodby.js';
import { pruchody, cilePruchodu } from '../assets/planeta/pruchody.js';
import { klenba } from '../assets/planeta/klenba.js';
import { indexBudov, meze, podhled } from '../assets/planeta/prostor.js';
import { zed } from '../assets/planeta/ucel.js';

const rovina=()=>5, barva=k=>new Color(k);
const obdelnik=(x,z,u,v)=>[[x,z],[u,z],[u,v],[x,v]];
const dum=(p,o={})=>({p,...meze(p),min:3.5,y:21,vyska:16,patra:5,...o});
const cesta=(p,o={})=>({p,w:2.1,trida:'path',podtrida:'footway',primo:true,...o});
const volno=(index,x,z)=>index(x,z,5.02)<=5.02;
// Projde po ose a zkontroluje, že nad hlavou i po stranách je místo.
function projdi(domy,p,rozpeti=.55) {
  const index=indexBudov(domy);
  for(let i=1;i<p.length;i++) {
    const [a,b]=p[i-1], l=Math.hypot(p[i][0]-a,p[i][1]-b), ux=(p[i][0]-a)/l, uz=(p[i][1]-b)/l;
    for(let s=0;s<=l;s+=.2) for(const k of [-rozpeti,0,rozpeti]) if(!volno(index,a+ux*s-uz*k,b+uz*s+ux*k)) return `[${(a+ux*s).toFixed(1)}, ${(b+uz*s).toFixed(1)}] k=${k}`;
  }
  return '';
}
function steny(d) {
  const t=[], body=[];
  klenba(d,false,(x,y,z)=>body.push(new Vector3(x,y,z)),barva(0xc3b395),barva);
  for(let i=0;i<body.length;i+=3) t.push(body.slice(i,i+3));
  return t;
}
// Z chodby nesmí být vidět do zdiva: paprsek narazí na stěnu dřív, než opustí volný prostor.
function tesna(d,body) {
  const t=steny(d), index=indexBudov([d]), cil=new Vector3(), chyby=[];
  for(const [x,z] of body) for(let a=0;a<72;a++) {
    const u=(a+.37)/36*Math.PI, dx=Math.cos(u), dz=Math.sin(u), r=new Ray(new Vector3(x,6.4,z),new Vector3(dx,0,dz));
    let zasah=Infinity;
    for(const [b,c,e] of t) if(r.intersectTriangle(b,c,e,false,cil)) zasah=Math.min(zasah,cil.distanceTo(r.origin));
    let s=0;
    while(s<60 && volno(index,x+dx*s,z+dz*s)) s+=.02;
    if(s<60 && zasah>s+.06) chyby.push(`${x},${z} směr ${(u*57.3).toFixed(0)}° zeď ${s.toFixed(2)} m, kresba ${zasah.toFixed(2)} m`);
    if(zasah<s-.06) chyby.push(`${x},${z} směr ${(u*57.3).toFixed(0)}° kresba ${zasah.toFixed(2)} m překáží, volno ${s.toFixed(2)} m`);
  }
  return chyby;
}

test('Průchod za roh vede ulicí do dvora a dům kolem něj zůstane plný',()=>{
  const d=dum(obdelnik(-15,-10,15,10)), osa=[[-20,-3],[2,-3],[2,14]];
  assert.equal(chodby([d],[cesta(osa)],rovina).size,1);
  assert.equal(projdi([d],osa),'');
  const index=indexBudov([d]);
  for(const [x,z] of [[-8,1],[8,-3],[2,-8],[8,6],[-14,8]]) assert.ok(!volno(index,x,z),`zdivo u ${x}, ${z}`);
  assert.ok(d.min>=7.5 && d.min<9.5 && d.podchod && d.pruchod.pata===3.5);
  assert.deepEqual(tesna(d,[[-10,-3],[1.7,-3],[2,-2.6],[2,5]]),[]);
});

test('Pasáž se třemi vchody se větví a z křižovatky není vidět do zdi',()=>{
  const d=dum(obdelnik(-20,-12,20,12)), hlavni=[[-22,0],[22,0]], vetev=[[3,0],[3,15]], sikma=[[-6,0],[-13,-14]];
  assert.equal(chodby([d],[cesta(hlavni),cesta(vetev),cesta(sikma)],rovina).size,3);
  for(const p of [hlavni,vetev,sikma]) assert.equal(projdi([d],p),'');
  assert.equal([d.pruchod,...d.pruchod.dalsi].length,3);
  assert.deepEqual(tesna(d,[[-15,0],[3,0],[3,.4],[3,7],[-6,-.2],[-9,-6],[14,.3]]),[]);
});

test('Chodba, která uvnitř končí, má čelo, a bez východu se neotevře',()=>{
  const slepa=dum(obdelnik(-15,-10,15,10)), osa=[[-18,0],[4,0]];
  assert.equal(chodby([slepa],[cesta(osa)],rovina).size,1);
  assert.equal(projdi([slepa],osa),'');
  assert.ok(!volno(indexBudov([slepa]),6,0));
  assert.deepEqual(tesna(slepa,[[-10,0],[3.5,.2]]),[]);
  const plna=dum(obdelnik(-15,-10,15,10));
  assert.equal(chodby([plna],[cesta([[-8,0],[8,0]])],rovina).size,0);
  assert.ok(!plna.pruchod && plna.min===3.5);
});

test('Průchod dvěma křídly projde i dvorem a protější křídlo bez cesty neporuší',()=>{
  const d=dum(obdelnik(-20,-20,20,20),{diry:[obdelnik(-9,-9,9,9)]}), osa=[[-24,0],[-4,0],[0,5],[0,24]];
  assert.equal(chodby([d],[cesta(osa)],rovina).size,1);
  assert.equal(projdi([d],osa),'');
  const index=indexBudov([d]);
  assert.ok(!volno(index,14,0) && !volno(index,0,-14) && volno(index,3,-3));
  assert.deepEqual(tesna(d,[[-14,0],[0,14]]),[]);
});

test('Konec kousek za fasádou se k ní dotáhne, daleký zůstane uvnitř',()=>{
  const d=dum(obdelnik(-6,-10,6,10)), kratka=[[-4.2,0],[4.5,0]];
  assert.equal(chodby([d],[cesta(kratka)],rovina).size,1);
  assert.equal(projdi([d],[[-9,0],[9,0]]),'');
  const daleko=dum(obdelnik(-30,-10,6,10));
  chodby([daleko],[cesta(kratka)],rovina);
  assert.ok(volno(indexBudov([daleko]),5.9,0) && !volno(indexBudov([daleko]),-8,0));
});

test('Soukromý průchod, klenutá věž, zeď z hradby a dům se stropem pod cestou zůstanou zavřené',()=>{
  const osa=[[-20,-3],[2,-3],[2,14]];
  for(const [c,o] of [[{zakaz:true},{}],[{},{zidka:true}],[{},{stadion:true}],[{},{zed:zed.silo}],[{},{y:7.6,vyska:2}]]) {
    const d=dum(obdelnik(-15,-10,15,10),o);
    assert.equal(chodby([d],[cesta(osa,c)],rovina).size,0,JSON.stringify([c,o]));
    assert.ok(!d.pruchod);
  }
  const vez=dum(obdelnik(-6,-5,6,5),{zed:zed.vez,podchod:true,min:9,pruchod:{x:0,z:-5,nx:-1,nz:0,r:2,pata:3.5,oblouk:2,od:0,doK:10}});
  assert.equal(chodby([vez],[cesta([[-9,0],[0,0],[3,8]])],rovina).size,0);
  assert.equal(vez.pruchod.oblouk,2);
});

test('Hlavní funkce otevře rovný průchod po staru a lomený jako chodbu',()=>{
  const rovny=dum(obdelnik(-15,-10,15,10)), lomeny=dum(obdelnik(35,-10,65,10));
  const osa=[[30,-3],[52,-3],[52,14]], trasy=[{p:[[-80,30],[80,30]],w:6,trida:'minor'}];
  assert.equal(pruchody([rovny,lomeny],trasy,[cesta([[0,-12],[0,12]]),cesta(osa)],rovina),2);
  assert.ok(!rovny.pruchod.chodba && lomeny.pruchod.chodba);
  assert.equal(trasy.filter(t=>t.pruchod).length,2);
  const cile=cilePruchodu([rovny,lomeny],rovina,indexBudov([rovny,lomeny]));
  assert.ok(cile.length>=2 && cile.every(c=>volno(indexBudov([rovny,lomeny]),c.x,c.z)));
  // Cíl orientace leží u ústí, ne uprostřed domu.
  for(const c of cile) assert.ok(Math.min(Math.abs(Math.abs(c.z)-10),Math.abs(c.x-35))<1.1,`${c.x}, ${c.z}`);
  assert.equal(podhled(lomeny,52,5),lomeny.min);
});

test('Drobná odchylka trasy není zatáčka',()=>{
  assert.equal(narovnej([[0,0],[5,.3],[10,0]]).length,2);
  assert.equal(narovnej([[0,0],[5,.9],[10,0]]).length,3);
  assert.deepEqual(narovnej([[0,0],[10,0],[10,8],[10,16]]),[[0,0],[10,0],[10,16]]);
});
