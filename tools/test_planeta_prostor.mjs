// Zrychlené dotazy na domy: bod v půdorysu, krajní meze, výška střechy a hledání průchodů.
// Musí odpovídat přesně jako jednoduchý zápis, jen dřív.
import test from 'node:test';
import assert from './tvrzeni.mjs';
import { generator, meze, uvnitr } from '../assets/planeta/prostor.js';
import { sitStrechy, vyskaStrechy } from '../assets/planeta/strechy.js';
import { pruchody, vObdelniku } from '../assets/planeta/pruchody.js';

// Učebnicový zápis, podle kterého se hra řídila dřív.
function vzor(p,x,z){
  let ano=false;
  for(let i=0,j=p.length-1;i<p.length;j=i++){
    const [a,b]=p[i],[c,d]=p[j];
    if((b>z)!==(d>z) && x<(c-a)*(z-b)/(d-b)+a)ano=!ano;
  }
  return ano;
}
// Hvězdicový půdorys kolem středu, zčásti zaokrouhlený na celé metry kvůli vodorovným hranám.
function pudorys(g,x=0,z=0,r=20){
  const n=3+Math.floor(g()*14), cele=g()<.4;
  return Array.from({length:n},(_,i)=>{
    const u=(i+.8*g())/n*2*Math.PI, d=r*(.35+.65*g()), v=[x+d*Math.cos(u),z+d*Math.sin(u)];
    return cele ? v.map(Math.round) : v;
  });
}

test('Bod v půdorysu vyjde stejně jako v učebnici, i na rohu a na hraně',()=>{
  const g=generator(['bod']); let uvnitrek=0, bodu=0;
  for(let q=0;q<1500;q++){
    const p=pudorys(g,g()*400-200,g()*400-200), m=meze(p);
    assert.deepEqual(m,{x0:Math.min(...p.map(a=>a[0])),x1:Math.max(...p.map(a=>a[0])),z0:Math.min(...p.map(a=>a[1])),z1:Math.max(...p.map(a=>a[1]))});
    const body=Array.from({length:24},()=>[m.x0+g()*(m.x1-m.x0),m.z0+g()*(m.z1-m.z0)]);
    p.forEach(([x,z],i)=>{ const [u,v]=p[(i+1)%p.length]; body.push([x,z],[(x+u)/2,(z+v)/2],[u,z],[x-1,z]); });
    for(const [x,z] of body){
      const je=uvnitr(p,x,z); bodu++; if(je)uvnitrek++;
      if(je!==vzor(p,x,z))assert.fail(`Bod ${x}, ${z} v ${JSON.stringify(p)}`);
    }
  }
  assert.ok(bodu>60000 && uvnitrek>15000,`${uvnitrek} z ${bodu}`);
  assert.equal([uvnitr([],1,1),uvnitr([[0,0]],0,0),uvnitr([[0,0],[4,4]],2,2)].includes(true),false);
  assert.deepEqual(meze([]),{x0:Infinity,x1:-Infinity,z0:Infinity,z1:-Infinity});
});

test('Výška střechy je stejná, jako kdyby se zkoušely všechny trojúhelníky',()=>{
  const g=generator(['strecha']), tvary=[{},{bane:'cibule'},{bane:'kupole'},{modelStrechy:'pagoda'},{modelStrechy:'jehlan'},{modelStrechy:'dome'},{modelStrechy:'onion'},{modelStrechy:'mansarda'},{lucerna:true},{fialy:true,modelStrechy:'jehlan'}];
  const kriz=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);
  const vse=(sit,x,z)=>{ const v=[x,z], ven=[]; for(const [a,b,c] of sit){ const s=kriz(a,b,c),u=kriz(v,b,c)/s,t=kriz(a,v,c)/s; if(u>=-1e-7 && t>=-1e-7 && u+t<=1+1e-7)ven.push(u*a[2]+t*b[2]+(1-u-t)*c[2]); } return ven; };
  let bodu=0, vysoko=0, sloupku=0;
  for(let q=0;q<700;q++){
    const p=pudorys(g,g()*3000-1500,g()*3000-1500,4+g()*30), d={p,...meze(p),hreben:2+g()*9,...tvary[q%tvary.length]}, sit=sitStrechy(d);
    if(!sit.length)continue;
    const shora=vyskaStrechy(d,(d.x0+d.x1)/2,(d.z0+d.z1)/2)!==vse(sit,(d.x0+d.x1)/2,(d.z0+d.z1)/2)[0];
    const body=Array.from({length:20},()=>[d.x0-1+g()*(d.x1-d.x0+2),d.z0-1+g()*(d.z1-d.z0+2)]).concat(sit.slice(0,8).flatMap(([a,b,c])=>[a,b,[(a[0]+c[0])/2,(a[1]+c[1])/2]]));
    for(const [x,z] of body){
      const v=vse(sit,x,z), h=vyskaStrechy(d,x,z); bodu++; if(h>1)vysoko++; if(v.length>1)sloupku++;
      if(h!==(v.length ? shora || d.modelStrechy==='pagoda' || d.lucerna || h===v.at(-1) ? v.at(-1) : v[0] : 0))assert.fail(`${JSON.stringify(tvary[q%tvary.length])}: ${h} místo ${v}`);
    }
  }
  assert.ok(bodu>15000 && vysoko>4000 && sloupku>300,`${bodu}, ${vysoko}, ${sloupku}`);
});

test('Hledání domů v obdélníku žádný nevynechá a drží jejich pořadí',()=>{
  const g=generator(['obdelnik']), domy=Array.from({length:900},(_,jm)=>{ const x0=g()*1600-800,z0=g()*1600-800; return {jm,x0,z0,x1:x0+g()**3*190,z1:z0+g()**3*190}; }), kolem=vObdelniku(domy);
  let nalezu=0, navic=0;
  for(let q=0;q<1500;q++){
    const x0=g()*1700-850,z0=g()*1700-850,x1=x0+g()*g()*150,z1=z0+g()*g()*150;
    const pravda=domy.filter(d=>d.x0<=x1 && d.x1>=x0 && d.z0<=z1 && d.z1>=z0).map(d=>d.jm), vse=kolem(x0,z0,x1,z1), presne=vse.filter(d=>d.x0<=x1 && d.x1>=x0 && d.z0<=z1 && d.z1>=z0).map(d=>d.jm);
    assert.deepEqual(presne,pravda,`Obdélník ${x0}, ${z0}`);
    nalezu+=pravda.length; navic+=vse.length;
  }
  assert.ok(nalezu>2500 && navic<nalezu*5,`Nalezených ${nalezu}, prohlédnutých ${navic}`);
});

test('Průchod se najde všude stejně a dostane ho dům, který je v seznamu první',()=>{
  // Dva domy přes sebe, mezi nimi rozhoduje pořadí. Kolem stojí další, které s cestou nemají nic společného.
  const scena=(x,z,opacne)=>{
    const obrys=(a,b,c,d)=>[[x+a,z+b],[x+c,z+b],[x+c,z+d],[x+a,z+d]], dum=(p,dalsi)=>({p,...meze(p),y:22,min:0,vyska:17,...dalsi});
    const domy=[dum(obrys(-6,-9,6,9),{jm:'prvni'}),dum(obrys(-6,-7,6,12),{jm:'druhy'})];
    if(opacne)domy.reverse();
    for(let i=0;i<40;i++)domy.splice(i%2 ? 0 : domy.length,0,dum(obrys(30+i*19,-60+i*11,41+i*19,-50+i*11),{jm:'jiny'+i}));
    const cesta=(p,dalsi)=>({trida:'path',podtrida:'pedestrian',w:3,p:p.map(([a,b])=>[x+a,z+b]),...dalsi});
    return {domy,trasy:[cesta([[-38,0],[-6,0]]),cesta([[6,0],[31,0]])],tunely:[cesta([[-6,0],[6,0]])]};
  };
  const vysledek=(x,z,opacne)=>{ const s=scena(x,z,opacne), n=pruchody(s.domy,s.trasy,s.tunely,()=>5); return [n,s.trasy.length,...s.domy.filter(d=>d.pruchod).map(d=>[d.jm,+d.min.toFixed(4),+d.pruchod.r.toFixed(4),+(d.pruchod.x-x).toFixed(4)].join())].join(' '); };
  const rovne=vysledek(300,300,false), opacne=vysledek(300,300,true);
  assert.ok(rovne.startsWith('2 3 ') || rovne.startsWith('1 3 '),rovne);
  assert.ok(/prvni/.test(rovne),rovne);
  // Čtverce mají 64 metrů. Dům na jejich hranici ani na záporné straně se nesmí ztratit.
  for(const x of [0,64,-64,58,70,-6,6,127.9,-1152,1018.5])for(const z of [0,64,-64,9,-9,-1000.25]){
    assert.equal(vysledek(x,z,false),rovne,`Posun ${x}, ${z}`);
    assert.equal(vysledek(x,z,true),opacne,`Posun ${x}, ${z}, obrácené pořadí`);
  }
});
