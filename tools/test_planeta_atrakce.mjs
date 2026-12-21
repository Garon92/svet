import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../assets/vendor/three-187/three.module.js';
import { atrakce, vytah } from '../assets/planeta/atrakce.js';
import { postavMisto } from '../assets/planeta/modely-mist.js';

function postav(druh,detail=true){
  const body=[];
  const misto={druh,x:-320,y:172,z:733,dx:.6,dz:.8,h:37,l:34,w:6};
  const pohyb=postavMisto(misto,detail,(a,b,c,d)=>body.push(...a,...b,...c,...a,...c,...d),()=>body.length/9);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(body,3));
  geo.computeVertexNormals();
  const krok=atrakce(geo,[{}, {pohyb}]);
  return {a:pohyb,g:geo.attributes,t:t=>krok(t,misto),p:geo.attributes.position.array};
}
const blizko=(a,b)=>assert.ok(Math.abs(a-b)<.00014,a+' / '+b);

test('Kolo otáčí výplet i kabiny kolem šikmé osy, podpěry stojí a kabiny se nepřevracejí',()=>{
  for(const detail of [true,false]){
    const {a,g,t,p}=postav('kolo',detail);
    const puvodni=p.slice(), n=g.normal.array.slice();
    const venec=a.dily[0], budka=a.dily.find(d=>d.typ==='kabina');
    const ctvrtdoba=Math.PI*.5*a.r/.82;
    for(let i=0;i<60;i++)t(i*ctvrtdoba/60);
    t(ctvrtdoba);
    assert.deepEqual(p.slice(0,venec.od*9),puvodni.slice(0,venec.od*9));
    assert.notDeepEqual(g.normal.array.slice(9*venec.od,9*venec.do),n.slice(9*venec.od,9*venec.do));
    for(let i=budka.od*9;i<budka.do*9;i+=3){
      blizko(p[i]-puvodni[i],-a.dx*a.r);
      blizko(p[i+1]-puvodni[i+1],a.r);
      blizko(p[i+2]-puvodni[i+2],-a.dz*a.r);
    }
    assert.equal(g.position.updateRanges.length,a.dily.length);
    t(ctvrtdoba*400);
    assert.deepEqual(p,puvodni);
  }
});

test('Kolotoč otáčí střechu s koníky, poloměr i výška se zachovají',()=>{
  const {a,t,p}=postav('kolotoc'),puvodni=p.slice();
  const vzd=(q,i)=>Math.hypot(q[i]-a.x,q[i+2]-a.z);
  t(7);
  assert.notDeepEqual(p,puvodni);
  for(let i=0;i<p.length;i+=3){
    blizko(p[i+1],puvodni[i+1]);
    blizko(vzd(p,i),vzd(puvodni,i));
  }
});

test('Sedadla volného pádu zabrzdí nad zemí a vyjedou pod střechu, nosník zůstane stát',()=>{
  const {a,t,p}=postav('volnyPad'),puvodni=p.slice(), od=a.dily[0].od*9;
  for(let i=0;i<=42;i++){
    t(i);
    const y=vytah(i,a.h);
    assert.ok(y>=1.1&&y<a.h);
    assert.equal(p[0],puvodni[0]);
    blizko(p[od+1]-puvodni[od+1],y-.32*a.h);
  }
});
