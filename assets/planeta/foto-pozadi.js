// Oddělený výpočet nesmí zablokovat požadavky na další díly krajiny.
// Při opuštění výřezu jej spolu s rodičovským workerem zahodí prohlížeč.
import { okoliUlice, pouzijFotky, pripravKameru } from './fotopruskum.js?v=1d45c3c0';
import { nactiDetail } from './foto-rastr.js?v=1d45c3c0';
import { rozbalVrstvy, uklidMereni } from './foto-vyrez.js?v=1d45c3c0';
import { pripojDlazdici } from './fotodlazdice.js?v=1d45c3c0';

self.onmessage=async({data:vstup})=>{
  try{
    const {data,profil,fotky,prvni}=vstup;
    rozbalVrstvy(vstup);
    const okoli=okoliUlice(data.origin,fotky,data.buildings).catch(()=>[]);
    for(const k of fotky){
      const j=k.jpeg;
      delete k.jpeg;
      await nactiDetail(k,j,1536,pripravKameru);
    }
    const sada=[...fotky,...await okoli].filter(k=>k.pixely);
    pouzijFotky(data,sada,profil);
    if(prvni)pripojDlazdici(data,profil,prvni);
    postMessage(uklidMereni(data,profil));
  }catch{postMessage(null)}
  finally{self.close()}
};
