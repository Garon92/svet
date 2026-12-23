// Oddělený výpočet nesmí zablokovat požadavky na další díly krajiny.
// Při opuštění výřezu jej spolu s rodičovským workerem zahodí prohlížeč.
import { okoliUlice, pouzijFotky, pripravKameru } from './fotopruskum.js?v=b41c4def';
import { nactiDetail } from './foto-rastr.js?v=b41c4def';
import { rozbalVrstvy, uklidMereni } from './foto-vyrez.js?v=b41c4def';
import { pripojDlazdici } from './fotodlazdice.js?v=b41c4def';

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
