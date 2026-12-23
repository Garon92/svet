import { omez } from './prostor.js?v=a55a9d1b';
import { nacti } from './snimky.js?v=a55a9d1b';
import { podilOpadu } from './klima.js?v=a55a9d1b';

export const obdobi = { ted:'Podle data', jaro:'Jaro', leto:'Léto', podzim:'Podzim', zima:'Zima' };
const cyklus = ['zima','jaro','leto','podzim'];

// Vegetační cyklus má opačnou fázi za rovníkem. Vždyzelené porosty a
// tropické nížiny nejsou v prosinci pod sněhem kvůli měsíci v kalendáři.
// Kde známe teplotu nejchladnějšího měsíce, rozhodne ona, jinak šířka a pás.
export function sezona(lat, volba, mesic, pas, podnebi) {
  const posun=lat<0 ? 6 : 0;
  const n=volba==='ted' ? Math.floor(((mesic+posun+1)%12)/3) : cyklus.indexOf(volba);
  const rocni=Math.max(0,n);
  const mira=podnebi ? podilOpadu(podnebi.zima) : pas==='sucho' || pas==='tropy' || pas==='savana' ? 0 : omez((Math.abs(lat)-22)/21,0,1);
  const sklon=volba==='ted' ? Math.cos((mesic-.1)*Math.PI/6) : Math.cos((rocni+(lat<0?2:0))*Math.PI/2);
  return { jmeno:cyklus[rocni], jaro:Number(rocni===1)*mira, podzim:Number(rocni===3)*mira,
    zima:Number(rocni===0)*mira, leto:Number(rocni===2)*mira, deklinace:-.406*sklon,
    // Na horách v zimě leží sníh i nad městem, kde palmy zůstávají zelené.
    snih:Number(rocni===0)*omez((Math.abs(lat)-22)/21,0,1) };
}

// Herní hodiny jsou místní sluneční čas. Zachováme možnost přepnout
// na západ v 18 i u polárního kruhu a v průběhu roku měníme sklon dráhy.
export function smerSlunce(stav, lat) {
  const sklon=omez(lat*Math.PI/180-stav.rok.deklinace,-1.28,1.28);
  const vyska=Math.sin(stav.uhel);
  stav.slunceX=Math.cos(stav.uhel);
  stav.slunceY=vyska*Math.cos(sklon);
  stav.slunceZ=vyska*Math.sin(sklon);
}

export function rozlisPocasi(c) {
  const {temperature_2m:teplota, wind_direction_10m:smer, wind_speed_10m:vitr,
    weather_code:kod,cloud_cover:obloha,snow_depth:sneh}=c || {};
  if (![teplota,smer,vitr,kod,obloha].every(Number.isFinite) || !(vitr>=0 && vitr<=140) ||
      Math.abs(teplota)>95 || smer<0 || smer>360 || obloha<0 || obloha>100 || !Number.isInteger(kod) || kod<0 || kod>99) return;
  const pocasi=kod===45 || kod===48 ? 'mlha' : (kod>=71 && kod<=77) || kod===85 || kod===86 ? 'snih' :
    kod>=51 ? 'dest' : kod>=2 ? 'oblacno' : 'jasno';
  // Ve vnitrozemí Antarktidy nebo Grónska udává model i desítky metrů ledu.
  return {teplota,smer,vitr,pocasi,obloha:obloha/100,sneh:Number.isFinite(sneh) && sneh>=0 ? Math.min(sneh,5) : undefined};
}
const pamet=new Map();
export async function pocasiVMiste([lon,lat], signal, mist=2) {
  const misto=lat.toFixed(mist)+'&longitude='+lon.toFixed(mist);
  const hit=pamet.get(misto);
  if(hit && hit.do>Date.now()) return hit.udaje;
  const url='https://api.open-meteo.com/v1/forecast?latitude='+misto+
    '&current=temperature_2m,weather_code,wind_speed_10m,wind_direction_10m,cloud_cover,snow_depth&wind_speed_unit=ms';
  const blob=await nacti(url,signal,24000,'application/json');
  const udaje=rozlisPocasi(JSON.parse(await blob.text()).current);
  if(!udaje) throw new Error('Chybí údaje počasí');
  pamet.set(misto,{do:Date.now()+600000,udaje});
  if(pamet.size>20) pamet.delete(pamet.keys().next().value);
  return udaje;
}
