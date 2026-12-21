// Bez sítě. Standardně stejné typy ulic v různých oblastech, aby se
// dal porovnat právě vliv prostředí. Volitelně přijme snímky z workeru.
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import * as T from '../assets/vendor/three-187/three.module.js';
import { zivot } from '../assets/planeta/zivot.js';
import { vozy, vlastnostiVozu, vozidloUlice, vyberVozu } from '../assets/planeta/zivot-vozy.js';
import { flotila } from '../assets/planeta/zivot-flotila.js';
import { povrch } from '../assets/planeta/prostor.js';

function cetnost(pole,x) {
  pole[x]=(pole[x]||0)+1;
}
function podklady(stat) {
  const d=flotila[stat];
  return {rok:d?2024:null,vek:!!d?.[0],vekNad20:d?.[0]?.[3]!=null,nafta:d?.[1]!=null,elektro:d?.[2]!=null};
}

export function rozdeleni(stat,pas,n=30000) {
  const oblast={stat,pas}, typy={}, motory={}, skupiny=[0,0,0,0,0], druhy={};
  for(let i=0;i<n;i++) {
    const poloha=(i+.5)/n;
    const {stari,motor}=vlastnostiVozu(oblast,poloha);
    const [w,ruch,trida]=[[5.6,.89,'minor'],[7.5,.62,'secondary'],[9.2,.19,'tertiary']][i%3];
    cetnost(typy,vozidloUlice(oblast,w,ruch,trida,poloha));
    cetnost(motory,motor);
    skupiny[stari<2?0:stari<5?1:stari<10?2:stari<20?3:4]++;
    cetnost(druhy,vyberVozu(oblast,w,ruch,poloha*23.87%1,false,stari,motor));
  }
  return {uloha:'stejné tři ulice',stat,pas,n,podklady:podklady(stat),typy,osobni:{druhy,motory,skupiny}};
}

export function veHre(data) {
  const scena=new T.Group();
  const hra=zivot(T,scena,data,'online',false);
  const x=data.spawn?.[0]||0,z=data.spawn?.[1]||0,y=povrch(data)(x,z);
  const p={x,y,z,smer:0};
  const snimek={uloha:'snímek mapy',stred:data.origin,stat:data.oblast?.stat,odhadStrany:data.oblast?.odhadJizdy,
    podklady:podklady(data.oblast?.stat),pohyb:{},chodci:{},stani:0,auta:{},pohon:{},chyby:0,
    trojuhelniky:0,vPlnemDetailu:0};
  hra.krok(1,p,14.5);
  const klic=s=>s.name+':'+(s.userData.karoserie||'');
  const zaklad=new Map(scena.children.filter(s=>!s.userData.zdalky).map(s=>[klic(s),s]));
  const velikost=s=>(s.geometry.index?.count||s.geometry.attributes.position.count)/3;
  for(const sit of scena.children) {
    if(!sit.isInstancedMesh || !sit.count) continue;
    const id=sit.userData.objev?.id;
    const soucet=id==='chodec'?snimek.chodci:id==='auto'?snimek.pohyb:null;
    if(!soucet)continue;
    snimek.trojuhelniky+=velikost(sit)*sit.count;
    snimek.vPlnemDetailu+=velikost(zaklad.get(klic(sit)))*sit.count;
    if(sit.name==='stani'||sit.name==='zaliv') snimek.stani+=sit.count;
    else soucet[sit.name]=(soucet[sit.name]||0)+sit.count;
    if(!sit.instanceMatrix.array.every(Number.isFinite)) snimek.chyby++;
  }
  for(const a of hra.auta.okoli(p,2000)) {
    if(!vozy[a.druh]) continue;
    cetnost(snimek.auta,a.druh);
    cetnost(snimek.pohon,a.motor);
  }
  hra.zrus();
  return snimek;
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const soubory=process.argv.slice(2);
  if(!soubory.length) {
    for(const [stat,pas] of [['CZE','mirne'],['FRA','mirne'],['NOR','sever'],['ROU','mirne'],
      ['JPN','mirne'],['IND','tropy'],['IDN','tropy'],['USA','mirne'],['BRA','tropy'],['KEN','savana'],
      ['ZAF','savana'],['AUS','sucho'],[null,'mirne']]) console.log(JSON.stringify(rozdeleni(stat,pas)));
  }
  for(const f of soubory) {
    const d=JSON.parse(await readFile(f,'utf8'));
    if(d.vel) [d.size,d.step]=d.vel;
    if(!d.origin || d.heights?.length!==d.size**2 || !d.trasy || !d.domy)
      throw Error('Chybí podklady pro '+f);
    console.log(JSON.stringify(veHre(d)));
  }
}
