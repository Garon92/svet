// Spuštění: node tools/priprav_planeta_povrchy.mjs /cesta/k/rozbalenym-fotografiim
// ambientCG, 1K-JPG, CC0. Viz docs/planeta-priroda.md. Potřebuje ImageMagick s WebP.
import { execFileSync } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const poradi=['Ground037','Ground020','Ground080','Rock063','PaintedPlaster017','Bricks105','Asphalt033','PavingStones036','Gravel032','Ground067'];
const n=384, velikost=n*n*3;

// Jas i odstín se řídí barvou konkrétní parcely. Každý snímek nese jen
// relativní rozdíl vůči průměru a ztmavení štěrbin. Průměr všech tří složek
// proto musí vyjít stejně, jinak by asfalt zfialověl a omítka zežloutla.
export function relativniBarva(albedo,ao){
  const stred=[0,0,0], vysledek=Buffer.alloc(albedo.length);
  for(let i=0;i<albedo.length;i++) stred[i%3]+=albedo[i]*3/albedo.length;
  for(let i=0;i<albedo.length;i++){
    const s=(albedo[i]-stred[i%3])*.32+(albedo[i-i%3+1]-stred[1])*.68;
    vysledek[i]=Math.round(Math.max(0,Math.min(255,128+s*1.52-(255-ao[i])*.28)));
  }
  return vysledek;
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const zdroj=process.argv[2], listy=[];
  if(!zdroj) throw new Error('Zadej adresář s rozbalenými soubory ambientCG.');
  for(const kod of poradi){
    function vrstva(typ){
      const cesta=join(zdroj,kod+'_1K-JPG_'+typ+'.jpg');
      if(typ==='AmbientOcclusion' && !existsSync(cesta)) return Buffer.alloc(velikost,255);
      return execFileSync('magick',[cesta,'-resize',n+'x'+n+'!','-depth','8','rgb:-']);
    }
    const normala=vrstva('NormalGL'), drsnost=vrstva('Roughness');
    // Dva sklony a drsnost.
    for(let i=2;i<velikost;i+=3) normala[i]=drsnost[i];
    listy.push(relativniBarva(vrstva('Color'),vrstva('AmbientOcclusion')),normala);
  }
  // 20 vrstev v pořadí barevnost / normála a drsnost. Každá má samostatné mipmapy.
  const hlavicka=Buffer.from([83,86,80,1,n&255,n>>8,listy.length,0]);
  const webp=execFileSync('magick',['-size',n+'x'+(n*listy.length),'-depth','8','rgb:-','-quality','85','-define','webp:method=6','webp:-'],
    {input:Buffer.concat(listy),maxBuffer:8000000});
  writeFileSync(new URL('../data/planeta/povrchy.bin',import.meta.url),Buffer.concat([hlavicka,webp]));
  console.log(webp.length+' B');
}
