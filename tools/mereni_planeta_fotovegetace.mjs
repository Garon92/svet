// Měření na odložených snímcích. Tento skript vegetaci neregeneruje
// a nevyužívá fotografie k posunu stromů ani ke kalibraci kontrolní kamery.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { kamera, pripravKameru } from '../assets/planeta/fotopruskum.js';
import { pohledNaListi } from '../assets/planeta/foto-listi.js';
import { povrch } from '../assets/planeta/prostor.js';

function skore() {
  return {stromy:0,shoda:0,zFotky:0,shodaFoto:0,merene:0,shodaMerene:0,kere:0,shodaKere:0,
    prunik:0,sjednoceni:0,model:0,snimek:0};
}

export function zmer(data,kontrola,objekty) {
  const h=povrch(data),m=pohledNaListi(kontrola,h);
  assert.ok(m,'Neplatný kontrolní pohled');
  const r=skore(),pix=new Uint8Array(m.w*m.h);
  for(const a of objekty){
    assert.ok(!a.zdroje?.includes(kontrola.udaje.id),'Kontrola mezi použitými snímky');
    assert.ok([a.x,a.z,a.vyska,a.od,a.polomer].every(Number.isFinite) && a.vyska>a.od && a.polomer>0);
    const p=m.paprsek(a.x,a.z);
    if(!p||p.d>40)continue;
    const q=h(a.x,a.z),j=p.radek(q+(a.vyska+a.od)/2);
    if(j<3||j>m.h-3)continue;
    const ry=Math.max(1,(p.radek(q+a.od)-p.radek(q+a.vyska))*.5);
    const rx=Math.min(m.w*.15,Math.max(1.34,m.w*(m.pano?1/(2*Math.PI):.5/Math.tan(m.k.zaber/2))*a.polomer/p.d));
    const a0=p.u-rx*.57,a1=p.u+rx*.57,b0=j-ry*.59,b1=j+ry*.59;
    const list=m.plocha(a0,b0,a1,b1);
    if(a.druh==='ker'||a.druh==='plot'){
      r.kere++;
      if(list>.24)r.shodaKere++;
      continue;
    }
    const shoda=list+m.prouti(a0,b0,a1,b1)>.24;
    r.stromy++;
    if(shoda)r.shoda++;
    if(a.foto||a.zdroje?.length){r.zFotky++;if(shoda)r.shodaFoto++;}
    if(a.mereno){r.merene++;if(shoda)r.shodaMerene++;}
    // Siluety jsou aproximace. Každý pixel započteme jednou i v aleji
    // s mnoha překrytými korunami. Panoramata pokračují za levým okrajem.
    for(let x=Math.floor(p.u-rx);x<=Math.ceil(p.u+rx);x++)for(let y=Math.max(0,Math.floor(j-ry));y<Math.min(m.h,Math.ceil(j+ry));y++){
      if(!m.pano&&(x<0||x>=m.w))continue;
      if(((x+.5-p.u)/rx)**2+((y+.5-j)/ry)**2<=1)pix[(x+m.w)%m.w+y*m.w]=1;
    }
  }
  for(let i=0;i<pix.length*.49;i++){
    const f=m.list[i]||m.vetve[i];
    if(f)r.snimek++;
    if(pix[i])r.model++;
    if(pix[i]&&f)r.prunik++;
    if(f||pix[i])r.sjednoceni++;
  }
  return r;
}

const nacti=f=>JSON.parse(readFileSync(f,'utf8'));
const procenta=(a,b)=>b?Math.round(a/b*10000)/100:null;
const sPodily=r=>({...r,shodaProcent:procenta(r.shoda,r.stromy),IoU:procenta(r.prunik,r.sjednoceni)});

function soubor(dir,id,zdroj) {
  const {origin,prvky}=nacti(join(dir,'sady',id,'meta.json'));
  const k=kamera(prvky[0],origin);
  assert.ok(k,'Chybná kontrolní kamera');
  const vstup=nacti(join(dir,'vstupy',id+'.json'));
  assert.equal(k.udaje.id,vstup.kontrola);
  assert.ok(vstup.vstupy.every(q=>q.udaje.id!==k.udaje.id),'Únik kontrolního snímku');
  const data=nacti(join(dir,'mapy',id+'.json'));
  const vysledek=nacti(join(dir,zdroj,id+'.json'));
  if(vysledek.prameny)assert.ok(vysledek.prameny.every(q=>q.id!==k.udaje.id),'Únik snímku do podkladů');
  const objekty=vysledek.stromy??vysledek.porost??vysledek.meta?.fototest?.fotovegetace?.objekty;
  assert.ok(Array.isArray(objekty),'Chybí pole stromů v sadě '+id);
  const fn=join(dir,'sady',id,k.udaje.id+'.jpg');
  const obraz=execFileSync(process.env.PLANETA_PYTHON||'python3',['-c',
    'from PIL import Image; import sys; sys.stdout.buffer.write(Image.open(sys.argv[1]).convert("RGBA").resize((512,320)).tobytes())',fn]);
  pripravKameru(k,new Uint8ClampedArray(obraz));
  return zmer(data,k,objekty);
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const dir=process.env.PLANETA_FOTO,zdroj=process.env.PLANETA_STROMY||'fotometrie';
  const mesta=process.argv.slice(2);
  assert.ok(dir && mesta.length && /^[a-z0-9_-]+$/i.test(zdroj),'Nastav PLANETA_FOTO a vyjmenuj série');
  const celkem=skore();
  for(const id of new Set(mesta)){
    assert.match(id,/^[a-z0-9_-]+$/i);
    const r=soubor(dir,id,zdroj);
    for(const k of Object.keys(celkem))celkem[k]+=r[k];
    console.log(JSON.stringify({id,...sPodily(r)}));
  }
  console.log(JSON.stringify({zdroj,...sPodily(celkem)}));
}
