import { omez } from './prostor.js?v=32f0e40e';

// Převod zahrnuje i diferenciál. Otáčky kola se počítají z uražené
// vzdálenosti, nikoliv z polohy plynu. Spojka dovolí rozjezd z klidu.
const prevody=[14.25,8.35,5.62,4.14,3.2,2.52];
export function pohon(vuz) {
  const {motor='benzin',polomerKola=.318,hmotnost=1400,stari=8}=vuz;
  const elektrina=motor==='elektro', nafta=motor==='nafta';
  const tezky=omez((hmotnost-1200)/2300,0,1);
  const klid=elektrina?0:nafta?770:870;
  const obvod=2*Math.PI*omez(polomerKola,.2,.65);
  const staly=nafta?.83:1;
  let stupen=1, preruseni=0, otacky=klid;
  function krok(p,v,dt,plyn,brzda){
    const rychlost=Math.abs(v), kolo=60*rychlost/obvod;
    const tah=brzda || v*plyn<0?0:omez(Math.abs(plyn)*(.62+.38/(1+.08*rychlost))+Math.sin(p.svahVozu||0)*Math.sign(v)*2,0,1);
    preruseni=Math.max(0,preruseni-dt);
    const zpet=v<-.035;
    if(zpet || rychlost<.1)stupen=1;
    else if(!elektrina && !preruseni){
      const pred=stupen;
      if(stupen<6 && kolo*prevody[stupen-1]>2690+1640*tah)stupen++;
      else if(stupen>1 && kolo*prevody[stupen-2]<2110+780*tah)stupen--;
      if(stupen!==pred)preruseni=.19;
    }
    const vazba=kolo*(elektrina?8.8:staly*(zpet?12.4:prevody[stupen-1]));
    const cil=elektrina?vazba:omez(Math.max(klid+510*tah,vazba),klid,nafta?4600:6200);
    otacky+=(cil-otacky)*(1-Math.exp(-dt*(elektrina?23:12)));
    Object.assign(p,{motor,otacky:Math.round(otacky),stupen:zpet?'R':elektrina?'D':stupen,
      zaberMotoru:tah*(preruseni>.065?.14:1),razeni:preruseni,tezky,opotrebeni:omez(stari/24,0,1)});
  }
  return {krok,akcelerace:omez(4.6*(1400/hmotnost)**.31*(elektrina?1.27:nafta?.96:1),2.3,6.8)};
}
