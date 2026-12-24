// Oddělený výpočet nesmí zablokovat požadavky na další díly krajiny.
// Při opuštění výřezu jej spolu s rodičovským workerem zahodí prohlížeč.
import { okoliUlice, pouzijFotky, pripravKameru } from './fotopruskum.js?v=c98750fb';
import { nactiDetail } from './foto-rastr.js?v=c98750fb';
import { rozbalVrstvy, uklidMereni } from './foto-vyrez.js?v=c98750fb';
import { pripojDlazdici } from './fotodlazdice.js?v=c98750fb';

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
