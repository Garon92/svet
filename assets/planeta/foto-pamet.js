// Nic se neukládá na disk. Po zavření stránky zanikne i seznam míst.
// Střed je v klíči přesný, protože číselné vzorky země mají místní souřadnice.
const klic=([x,z])=>x+','+z;
export function pametFotografii(limit=12,doba=1800000){
  const pamet=new Map();
  return {
    smaz(){pamet.clear()},
    najdi(bod,cas){
      const k=klic(bod),a=pamet.get(k);
      if(!a)return;
      pamet.delete(k);
      if(cas-a.cas>doba)return;
      pamet.set(k,a);
      return a.zaznam;
    },
    uloz(zaznam,cas){
      const k=klic(zaznam.mereni.origin);
      pamet.delete(k);
      pamet.set(k,{zaznam,cas});
      if(pamet.size>limit)pamet.delete(pamet.keys().next().value);
    }
  };
}
