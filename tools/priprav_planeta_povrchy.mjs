// Spuštění: node tools/priprav_planeta_povrchy.mjs /cesta/k/rozbalenym-fotografiim
// ambientCG, 1K-JPG, CC0. Viz docs/planeta-priroda.md. Potřebuje ImageMagick s WebP.
import { execFileSync } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const poradi=['Ground037','Ground020','Ground080','Rock063','PaintedPlaster017','Bricks105','Asphalt033','PavingStones036'];
const n=384, velikost=n*n*3, listy=[];
const zdroj=process.argv[2];
if(!zdroj) throw new Error('Zadej adresář s rozbalenými soubory ambientCG.');
for(const kod of poradi){
  function vrstva(typ){
    const cesta=join(zdroj,kod+'_1K-JPG_'+typ+'.jpg');
    if(typ==='AmbientOcclusion' && !existsSync(cesta)) return Buffer.alloc(velikost,255);
    return execFileSync('magick',[cesta,'-resize',n+'x'+n+'!','-depth','8','rgb:-']);
  }
  const albedo=vrstva('Color'), normala=vrstva('NormalGL'), drsnost=vrstva('Roughness'), ao=vrstva('AmbientOcclusion');
  const stred=[0,0,0];
  for(let i=0;i<velikost;i++) stred[i%3]+=albedo[i]/(n*n);
  // Jas i odstín se řídí barvou konkrétní parcely. Každý snímek nese
  // relativní rozdíl vůči průměru, ztmavení štěrbin a dva sklony.
  for(let i=0;i<velikost;i++){
    const s=(albedo[i]-stred[i%3])*.32+(albedo[i-i%3+1]-stred[1])*.68;
    albedo[i]=Math.round(Math.max(0,Math.min(255,128+s*1.52-(255-ao[i])*.28)));
    if(i%3===2) normala[i]=drsnost[i];
  }
  listy.push(albedo,normala);
}
// 16 vrstev v pořadí barevnost / normála a drsnost. Každá má samostatné mipmapy.
const hlavicka=Buffer.from([83,86,80,1,n&255,n>>8,listy.length,0]);
const webp=execFileSync('magick',['-size',n+'x'+(n*listy.length),'-depth','8','rgb:-','-quality','85','-define','webp:method=6','webp:-'],
  {input:Buffer.concat(listy),maxBuffer:8000000});
writeFileSync(new URL('../data/planeta/povrchy.bin',import.meta.url),Buffer.concat([hlavicka,webp]));
console.log(webp.length+' B');
