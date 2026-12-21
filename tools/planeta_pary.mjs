// Lokální příprava důkazních sérií. Každý adresář má meta.json
// se středem origin a seznamem prvky ve formátu Panoramax + soubory ID.jpg.
// První záznam je rezervovaný pro kontrolu a nikdy nevstupuje do výběru.
import { readFileSync,writeFileSync,mkdirSync,existsSync,readdirSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { kamera, pripravKameru } from '../assets/planeta/fotopruskum.js';
import { vyberKamery } from '../assets/planeta/fotopary.js';
import { panorama, boky } from './planeta_vyhledy.cjs';

const d=process.env.PLANETA_FOTO;
if(!d)throw Error('Chybí pracovní adresář PLANETA_FOTO');
const {chromium}=createRequire(import.meta.url)('playwright');
const b=await chromium.launch(process.platform==='darwin'?{channel:'chromium'}:{});
const json=p=>JSON.parse(readFileSync(p,'utf8'));
const slozka=join(d,'sady');
const mesta=process.argv.length>2?process.argv.slice(2):readdirSync(slozka).sort();
const vystup=[];
const cile=new Set(),zdroje=new Set();
for(const q of ['vstupy','vzor','kontrola'])mkdirSync(join(d,q),{recursive:true});
try{
  const page=await b.newPage();
  await page.addScriptTag({content:panorama.toString()});
  for(const key of mesta){
    if(!/^[a-z0-9_-]+$/.test(key))throw Error('Nevhodný klíč');
    const dir=join(slozka,key);
    const {origin,prvky,title}=json(join(dir,'meta.json'));
    if(!origin?.every(Number.isFinite)||!prvky?.length)throw Error('Chybné souřadnice nebo metadata');
    if(Number(process.env.PLANETA_DOPLNIT)>0){
      const dalsi=json(join(dir,'doplnek.json'));
      if(prvky.length+dalsi.length>25)throw Error('Příliš mnoho kamer');
      prvky.push(...dalsi);
    }
    const f=prvky[0], k=kamera(f,origin);
    if(!k)throw Error('Chybí metadata kontrolního snímku '+key);
    cile.add(k.udaje.id);
    const dostupne=prvky.slice(1).map(o=>kamera(o,origin))
      .filter(q=>q && q.udaje.id!==k.udaje.id && existsSync(join(dir,q.udaje.id+'.jpg')));
    const vstupy=vyberKamery(dostupne,process.env.PLANETA_HLOUBKA==='1'?24:7);
    const p=f.properties,datum=p.datetime;
    const [lon,lat]=f.geometry.coordinates,hod=new Date(datum);
    const hour=(hod.getUTCHours()+hod.getUTCMinutes()/60+lon/15+24)%24;
    const pano=k.zaber>6, rad=Math.PI/180;
    const kontrola={key,title:title||key,lon,lat,heading:p['view:azimuth'],pano,ratio:pano?.625:k.pomer,
      fov:pano?90:k.zaber/rad,tilt:k.sklon/rad,roll:k.otoceni/rad,height:k.oko,datum,hour,
      src:k.src,...k.udaje,presnost:p['quality:horizontal_accuracy']??null,kontrola:!!json(join(dir,'meta.json')).kontrola};
    for(const a of [k,...vstupy]){
      const fn=join(dir,a.udaje.id+'.jpg');
      const buf=readFileSync(fn);
      if(buf.length>9000000||buf.readUIntBE(0,3)!==0xffd8ff)throw Error('Neplatné JPEG');
      const co=a===k?[kontrola,...boky(kontrola)]:[];
      const z=await page.evaluate(async({data,co})=>{
        const img=new Image();img.src='data:image/jpeg;base64,'+data;await img.decode();
        const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
        if(co.length){
          return co.map(k=>{
            const w=canvas.width=960,h=canvas.height=Math.round(w*k.ratio);
            if(k.pano)window.panorama({k,img,ctx,w,h});else ctx.drawImage(img,0,0,w,h);
            return canvas.toDataURL('image/jpeg',.95).split(',')[1];
          });
        }
        canvas.width=512;canvas.height=320;ctx.drawImage(img,0,0,512,320);
        const pix=ctx.getImageData(0,0,512,320).data;
        let s='';for(let i=0;i<pix.length;i+=16000)s+=String.fromCharCode(...pix.subarray(i,i+16000));
        return btoa(s);
      },{data:buf.toString('base64'),co});
      if(co.length){
        for(let i=0;i<co.length;i++)writeFileSync(join(d,'vzor',co[i].key+'.jpg'),Buffer.from(z[i],'base64'));
      }else{
        zdroje.add(a.udaje.id);
        pripravKameru(a,new Uint8ClampedArray(Buffer.from(z,'base64')));
        writeFileSync(join(d,'vstupy',a.udaje.id+'.rgba'),Buffer.concat([Buffer.from(a.detail),Buffer.from(a.pixely)]));
        delete a.detail;delete a.pixely;
      }
    }
    writeFileSync(join(d,'vstupy',key+'.json'),JSON.stringify({origin,kontrola:k.udaje.id,vstupy}));
    vystup.push(kontrola);
    console.log(key,vstupy.length);
  }
  for(const id of cile)if(zdroje.has(id))throw Error('Únik kontrolního snímku '+id);
  writeFileSync(join(d,'vzorek.json'),JSON.stringify(vystup,null,2));
  writeFileSync(join(d,'boky.json'),JSON.stringify(vystup.flatMap(boky)));
}finally{await b.close()}
