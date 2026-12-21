// Pouze pro lokální test. Obě verze dostanou identická rastrová i
// vektorová data a stejné náhledy. Herní geometrie a shadery zůstávají
// ve skutečném workeru. Kontrolní foto nemá mezi vstupy žádnou cestu.
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');

function vyrez(data){
  if(data.ch)data.koruna=(x,z)=>Math.abs(x)<639&&Math.abs(z)<639?
    data.ch[320+Math.round(x/2)+640*(320+Math.round(z/2))]:undefined;
  if(data.low)data.nizkaKoruna=(x,z)=>Math.abs(x)<319&&Math.abs(z)<319?
    data.low[160+Math.round(x/2)+320*(160+Math.round(z/2))]:undefined;
  data.spawn??=[0,0];
  data.heights=Float32Array.from(data.heights);
  for(const k of ['cover','uziti','druhBrehu','breh','porostMapy'])if(data[k])data[k]=Uint8Array.from(data[k]);
  for(const k of ['provozovny','vedeni','nadrze','pozemky','lampy'])data[k]??=[];
  return data;
}

// Společná cesta pro předvýpočet a nezávislé měření bez prohlížeče.
function vstupy(d,key,odlozene){
  assert.match(key,/^[a-z0-9_-]+$/);
  const a=JSON.parse(fs.readFileSync(path.join(d,'vstupy',key+'.json')));
  assert.ok(odlozene.has(a.kontrola));
  for(const k of a.vstupy){
    const sn=k.udaje.id;
    assert.ok(!odlozene.has(sn),'Kontrolní snímek je mezi vstupy');
    assert.match(sn,/^[a-f0-9-]{36}$/);
    const b=fs.readFileSync(path.join(d,'vstupy',sn+'.rgba'));
    const n=512*320*4;
    assert.equal(b.length,n+128*80*4);
    k.detail=new Uint8ClampedArray(b.buffer,b.byteOffset,n);
    k.pixely=new Uint8ClampedArray(b.buffer,b.byteOffset+n,b.length-n);
  }
  return a;
}

async function obnov(kontext,d,vyber,adresa){
  const u=new URL(adresa);
  if(!['127.0.0.1','localhost','[::1]'].includes(u.hostname))throw Error('Zkouška patří na lokální server');
  const odlozene=new Set(vyber.map(k=>k.id));
  const mapy=vyber.map(k=>{
    assert.match(k.key,/^[a-z0-9_-]+$/);
    const q=JSON.parse(fs.readFileSync(path.join(d,'vstupy',k.key+'.json')));
    assert.equal(q.kontrola,k.id);
    assert.ok(q.vstupy.every(c=>!odlozene.has(c.udaje.id)));
    return {...q,key:k.key,bod:[k.lon,k.lat]};
  });
  const hd=process.env.PLANETA_HD==='1';
  const snimky=new Map();
  if(hd)for(const m of mapy)for(const k of m.vstupy)
    snimky.set(k.udaje.id+'.jpg',path.join(d,'sady',m.key,k.udaje.id+'.jpg'));
  const soubory=new Set(mapy.flatMap(q=>q.vstupy.map(a=>a.udaje.id)));
  for(const id of soubory)assert.match(id,/^[a-f0-9-]{36}$/);
  await kontext.route('**/__mereni/**',async r=>{
    const j=new URL(r.request().url()),id=j.pathname.split('/').at(-1);
    if(j.origin!==u.origin)return r.abort();
    if(snimky.has(id))return r.fulfill({path:snimky.get(id),contentType:'image/jpeg'});
    if(soubory.has(id))return r.fulfill({path:path.join(d,'vstupy',id+'.rgba'),contentType:'application/octet-stream'});
    const k=mapy.find(m=>m.key===id);
    if(k)return r.fulfill({path:path.join(d,'mapy',k.key+'.json'),contentType:'application/json'});
    return r.abort();
  });
  // V obou verzích odečteme polohu a měřítko skutečných instancí.
  // U běžných stromů odhadujeme začátek koruny z druhu a výšky.
  await kontext.route('**/planeta/krajina.js*',async r=>{
    const response=await r.fetch(),src=await response.text();
    const body=src.replace('      const nizke=[];',`      const nizke=[],koruny=[];
      (window.stromyTest??=new Map()).set(d.id,koruny);`)
      .replace('          m.setMatrixAt(n, p.matrix);',`          m.setMatrixAt(n, p.matrix);
          if(![2,5,7,14].includes(typ) && Math.hypot(p.position.x,p.position.z)<100){
            const profil=zaklad.data.oblast;
            const zaznam=profil.snimky.fotovegetace?.objekty?.[d.fotoStromy?.[i/7]];
            if(zaznam)koruny.push({...zaznam,foto:true});
            else{
              const druh=profil.stromy[typ]||profil.dalsiStromy?.[typ];
              const palma=druh==='palma';
              const vyska=({prales:16.5,listnac:11.9,briza:13.6,akacie:7.1,oliva:5.6,ker:1.9,
                borovice:10.4,smrk:12.1,cypris:9.5,palma:12.5}[druh]||7.2)*p.scale.y;
              koruny.push({x:p.position.x,z:p.position.z,druh:druh==='ker'?'ker':'strom',
                vyska,od:(palma?.58:.31)*vyska,polomer:(palma?.22:.37)*vyska});
            }
          }`);
    assert.ok(body.includes('koruny.push') && body.includes('window.stromyTest'));
    await r.fulfill({response,body});
  });
  await kontext.route('**/planeta/svet.js*',async r=>{
    const response=await r.fetch(),src=await response.text();
    const a=src.indexOf('    const web = zprava.internet'),b=src.indexOf('    const everest = upravEverest(data);',a);
    assert.ok(a>0 && b>a,'Nepodařilo se najít vstup workeru');
    const seznam=JSON.stringify(mapy.map(({key,bod,vstupy})=>({key,bod,vstupy})));
    const cast=`
    const bod=zprava.bod,web=false,onlineRezim=true,archivFoto=null;
    const sada=${seznam}.find(q=>Math.abs(q.bod[0]-bod[0])<.000001 && Math.abs(q.bod[1]-bod[1])<.000001);
    if(!sada)throw Error('Chybí zmrazený výřez pro '+bod);
    const zdroj=id=>fetch(new URL('/__mereni/'+id,import.meta.url));
    data=(${vyrez.toString()})(await (await zdroj(sada.key)).json());
    const info=data.meta;
    vrstvy=await atlas();
    ${hd?`const {nactiDetail}=await import('./foto-rastr.js'+new URL(import.meta.url).search);
    const {vytvorDlazdici}=await import('./fotodlazdice.js'+new URL(import.meta.url).search);`:''}
    const fota=await Promise.all(sada.vstupy.map(async k=>{
      const buf=await (await zdroj(k.udaje.id)).arrayBuffer();
      if(buf.byteLength!==512*320*4+128*80*4)throw Error('Rozměry chybné');
      k.detail=new Uint8ClampedArray(buf,0,512*320*4);
      k.pixely=new Uint8ClampedArray(buf,512*320*4);
      ${hd?`await nactiDetail(k,await(await zdroj(k.udaje.id+'.jpg')).blob(),${process.env.PLANETA_HLOUBKA==='1'?1536:1024});
        data.podrobneFoto=${process.env.PLANETA_HLOUBKA==='1'};`:''}
      return k;
    }));
    `;
    const body=(src.slice(0,a)+cast+src.slice(b))
      .replace("postMessage({ druh: 'chyba', chyba: String(e.message) });","console.error('Chyba workeru',e.stack);postMessage({ druh: 'chyba', chyba: String(e.message) });")
      .replace('  rozmisteniZFotky(data,profil,{teren,strecha,uCesty,obsazeno,typ},dil);',
        '$& data.meta.vysazeno=structuredClone(profil.snimky.fotovegetace);')
      .replace('    profil.everest = everest;', `    info.fototest=structuredClone(profil.snimky);${hd?'info.rekonstrukce=vytvorDlazdici(data,profil);':''}profil.everest = everest;`);
    await r.fulfill({response,body});
  });
}
module.exports={obnov,vyrez,vstupy};
