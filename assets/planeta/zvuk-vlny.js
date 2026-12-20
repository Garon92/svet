// Původní krátké vzorky. Vznikají lokálně z šumu, mechanických pulzů a
// rezonancí, bez mikrofonu, nahrávek řeči a stahování zvukových souborů.
import { generator } from './prostor.js?v=8a021b73';
export function banka(ctx) {
  const f=Math.min(24000,ctx.sampleRate), nahoda=generator('vlny na brehu');
  function vlna(delka, vzorek, smycka=false) {
    const n=Math.round(f*delka), b=ctx.createBuffer(1,n,f), a=b.getChannelData(0);
    for(let i=0;i<n;i++) a[i]=vzorek(i/f,nahoda()*2-1,i);
    if(smycka) {
      // Prolínačka se začátkem díky rezervě za koncem smyčky.
      const m=Math.min(Math.round(f*.12),n>>2);
      for(let i=0;i<m;i++) {
        const k=i/m;
        a[i]=k*a[i]+(1-k)*vzorek((n+i)/f,nahoda()*2-1,n+i);
      }
    }
    return b;
  }
  let jemny=0, hluboky=0;
  const sum=vlna(5.18,(_t,r)=>r,true);
  const vitr=vlna(5.7,(_t,r)=>{
    jemny+=.033*(r-jemny);
    hluboky+=.008*(r-hluboky);
    return 2.85*jemny+2.7*hluboky;
  },true);
  // Jeden pulz výfuku za zážeh, tichý nesouměrný chod po dvojicích válců.
  const motor=vlna(1.8,(t,r)=>{
    const a=2*Math.PI*40*t+.038*Math.sin(2*Math.PI*t*5);
    const tlak=Math.max(0,Math.sin(a));
    return .31*Math.sin(a)+.11*Math.sin(a*.5)+.2*Math.sin(a*2)+
      .073*Math.sin(a*3.5)+.092*Math.sin(a*5)+.19*tlak*tlak*r;
  },true);
  // Nesrozumitelné hlasy: střídání rezonančních pásem, výšky a mezer.
  // Při vzdálení zůstane jen tlumené šumění skupiny.
  let faze=0, dalsi=0, zacatek=0, hz=0, f1=0, f2=0, f3=0;
  const hlasy=vlna(5.9,(t,r)=>{
    if(t>=dalsi) {
      zacatek=t; dalsi=t+.11+.19*nahoda()+(nahoda()<.18 ? .43 : 0);
      hz=117+33*nahoda()+27*Math.sin(t*5.2);
      f1=3+Math.floor(nahoda()*4); f2=8+Math.floor(nahoda()*10); f3=f2+5;
    }
    const u=(t-zacatek)/(dalsi-zacatek);
    const okno=Math.min(1,u*7)*Math.min(1,(1-u)*7)*Math.min(1,Math.max(0,1.4-(t-zacatek)*4.1));
    faze+=2*Math.PI*hz*(1+.07*Math.sin(u*Math.PI)+r*.024)/f;
    return okno*(.142*Math.sin(faze)+.18*Math.sin(faze*2)+.184*Math.cos(faze*f1)+
      .073*Math.sin(faze*f2)+.058*Math.sin(faze*f3)+.052*r);
  },true);
  function pata(hz,cas,drsnost) {
    let v=0;
    return vlna(.32,(t,r)=>{
      v+=drsnost*(r-v);
      const tlumeni=Math.min(1,t*1200)*Math.exp(-t/cas);
      return tlumeni*(v+.36*Math.sin(2*Math.PI*hz*t/(1+5*t)))+
        .32*v*Math.exp(-42*Math.abs(t-.084));
    });
  }
  const krok={ kamen:pata(153,.041,.88), trava:pata(82,.067,.24), pisek:pata(72,.079,.47), snih:pata(67,.096,.61) };
  // Dva různě dlouhé dozvuky mosazného cyklistického zvonku.
  const zvonek=vlna(1.38,(t,r)=>Math.min(1,t*700)*(
    Math.exp(-4.6*t)*(.32*Math.sin(2*Math.PI*1402*t)+.18*Math.sin(2*Math.PI*1407*t))+
    Math.exp(-9*t)*.21*Math.sin(2*Math.PI*2982*t)+.25*r*Math.exp(-139*t)));
  return { sum, vitr, motor, hlasy, krok, zvonek };
}
