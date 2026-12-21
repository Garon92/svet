// node tools/planeta_vozy_eurostat.mjs > assets/planeta/zivot-flotila.js
// Volitelně přijme dvě předem stažené odpovědi ve stejném pořadí jako níže.
import { readFile } from 'node:fs/promises';
const staty={AT:'AUT',BE:'BEL',BG:'BGR',CH:'CHE',CY:'CYP',CZ:'CZE',DE:'DEU',DK:'DNK',EE:'EST',
  EL:'GRC',ES:'ESP',FI:'FIN',FR:'FRA',HR:'HRV',HU:'HUN',IE:'IRL',IS:'ISL',IT:'ITA',LI:'LIE',LT:'LTU',
  LU:'LUX',LV:'LVA',MT:'MLT',NL:'NLD',NO:'NOR',PL:'POL',PT:'PRT',RO:'ROU',SE:'SWE',SI:'SVN',SK:'SVK'};
const rok=2024;
async function tabulka(nazev,soubor) {
  const cesta='https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/'+nazev+'?lang=en&time='+rok;
  const d=soubor?JSON.parse(await readFile(soubor,'utf8')):await (await fetch(cesta,{signal:AbortSignal.timeout(25000)})).json();
  if(d.class!=='dataset' || d.source!=='ESTAT') throw Error(nazev);
  return (geo,pole)=>{
    const volba={geo,time:rok,unit:'NR',leg_form:'TOTAL',freq:'A',age:pole,mot_nrg:pole};
    let i=0;
    for(const [j,k] of d.id.entries()) {
      const n=d.dimension[k].category.index[volba[k]];
      if(n==null) throw Error(nazev+' '+k+' '+volba[k]);
      i=i*d.size[j]+n;
    }
    return d.value[i];
  };
}
const vek=await tabulka('road_eqs_carage',process.argv[2]);
const motor=await tabulka('road_eqs_carpda',process.argv[3]);
const podil=(n,d)=>Number.isFinite(n)&&d>0&&n>=0&&n<=d ? Math.round(n*10000/d) : null;
const tab=[];
for(const [geo,iso] of Object.entries(staty)) {
  const [celkem,a,b,c,d,e]=['TOTAL','Y_LT2','Y2-5','Y5-10','Y10-20','Y_GT20'].map(k=>vek(geo,k));
  const soucet=a+b+c+d+(e??0);
  const stari=Math.abs(soucet/celkem-1)<.005 ? [a,a+b,a+b+c,e==null?null:a+b+c+d].map(n=>podil(n,soucet)) : null;
  const pohon=['DIE','ELC'].map(k=>podil(motor(geo,k),motor(geo,'TOTAL')));
  if(stari || pohon.some(v=>v!=null)) tab.push('  '+iso+':'+JSON.stringify([stari,...pohon])+',');
}
if(tab.length<25) throw Error('Neúplná data');
console.log(`// Zdrojem jsou data Eurostatu za rok ${rok}, staženo ${new Date().toISOString().slice(0,10)}.
// https://doi.org/10.2908/road_eqs_carage a https://doi.org/10.2908/road_eqs_carpda
// Výběr EU a ESVO, přepočet na desetitisíciny. Eurostat za úpravy neodpovídá.
// [kumulativní věk do 2, 5, 10 a 20 let, nafta včetně hybridů, elektřina].
// null označuje nedostupnou hodnotu. Obnova pomocí tools/planeta_vozy_eurostat.mjs.
export const flotila={
${tab.join('\n')}
};`);
