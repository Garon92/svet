import { omez } from './prostor.js?v=4abd8395';

// Herní odhad teploty pro konkrétní místo a denní dobu. Vstupem je
// teplota vzduchu z počasí, pokud je k dispozici. Jinak používáme pásmo,
// polohu, sezonu a nadmořskou výšku. Nejde o předpověď ani měření vody.
const den={tropy:30,savana:29,sucho:30,step:17,mirne:16,more:21,sever:9,tundra:3,hory:8,led:-9};
export function teplotaOkoli(data,stav,hodina=stav?.hodina??14.5,y) {
  if(Number.isFinite(stav?.zdroj?.teplota)) return stav.zdroj.teplota;
  const {pas,podnebi}=data.oblast||{},rok=stav?.rok;
  const zima=rok?.zima||0,leto=rok?.leto||0;
  const lat=Math.abs(data.origin?.[1]??44);
  const stred=data.heights?.[Math.floor(data.heights.length/2)]||0;
  const nadMorem=(data.waterLevel||0)+(y??stred);
  const kolisani=pas==='sucho'?6.5:pas==='tropy'?2.9:3.8;
  if(podnebi && rok) {
    // Dlouhodobý průměr místa mezi lednem a červencem podle výšky slunce v roce.
    const prumer=(podnebi.leden+podnebi.cervenec)/2+(podnebi.cervenec-podnebi.leden)/2*omez(rok.deklinace/.406,-1,1);
    return prumer-.0059*(nadMorem-podnebi.vyska)+kolisani*Math.cos((hodina-14.5)*Math.PI/12)-2.7*(stav?.voda||0);
  }
  // U rovníku zasahuje prales i do hor a zjednodušená hranice atlasu
  // někdy mine obydlené pobřeží. V nížinách proto držíme teplý základ.
  const teple=omez((38-lat)/15,0,1);
  const chladnyPas=pas==='led'||pas==='tundra'||pas==='hory';
  const vyska=chladnyPas ? 0 : Math.max(0,nadMorem-320);
  const zaklad=chladnyPas ? den[pas] : Math.max(den[pas]??16,16+13*teple*(1-zima));
  const sezona=(pas==='more'?7:9)*leto-(pas==='more'?10:16)*zima;
  const noc=kolisani*(1-Math.cos((hodina-14.5)*Math.PI/12));
  return zaklad+sezona-.0059*vyska-noc-2.7*(stav?.voda||0);
}

// Volba srážek může být na přání hráče jiná než očekávané počasí.
// Poslední typ srážek zůstává ve stavu i dlouho po rozjasnění.
export const snezi=stav=>stav?.pocasi==='snih' || !!stav?.snih && (stav.voda==null || stav.voda>.075);

export function teplotaProOdev(data,stav,hodina,y) {
  const t=teplotaOkoli(data,stav,hodina,y);
  return snezi(stav) ? Math.min(t,1):t;
}
