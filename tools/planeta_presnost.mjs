// Geometrii porovnáváme až po dokončení běhu. U starší hry, která
// dlaždici nevracela, je třeba připravit ji její verzí předvýpočtu.
import { readFileSync,writeFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { obrysy } from './planeta_promitnuti.mjs';
import { boky } from './planeta_vyhledy.cjs';

const d=process.env.PLANETA_FOTO;
const json=n=>JSON.parse(readFileSync(join(d,n+'.json'),'utf8'));
const cile=json('vzorek'),kontrola=new Set(cile.map(c=>c.id)),vysledky=[];
const varianty=process.argv.slice(2);
assert.ok(varianty.length);
for(const v of varianty)assert.match(v,/^[a-z0-9_-]+$/);
for(const k of cile){
  assert.match(k.key,/^[a-z0-9_-]+$/);
  const mapa=json('mapy/'+k.key);
  for(const v of varianty){
    const snimek=json(v+'/'+k.key);
    const q=snimek.meta.rekonstrukce??json('fotometrie-'+v+'/'+k.key);
    assert.deepEqual(mapa.origin,q.origin);
    assert.ok(q.prameny.every(p=>!kontrola.has(p.id)));
    assert.equal(q.domy.reduce((s,d)=>s+d.steny.length,0),snimek.meta.fototest.fotodomy?.steny||0,
      'Neshoda počtu stěn '+k.key);
    for(const z of [k,...boky(k)]){
      const o=z===k?snimek:json(v+'/'+z.key);
      assert.deepEqual(o.kamera,z);
      const tvary=obrysy(o,q,mapa);
      vysledky.push({misto:k.key,kontrola:k.kontrola,key:z.key,v,tvary});
    }
  }
}
writeFileSync(join(d,'obrysy.json'),JSON.stringify(vysledky));
console.log('Pohledy včetně verzí',vysledky.length);
