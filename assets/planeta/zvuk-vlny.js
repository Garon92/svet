// Původní krátké vzorky. Vznikají lokálně z šumu, mechanických pulzů a
// rezonancí, bez mikrofonu, nahrávek řeči a stahování zvukových souborů.
import { generator } from './prostor.js?v=4c448ced';
import { najednou } from './po-kouscich.js?v=4c448ced';
const f=24000;
// Výpočet trvá přes padesát milisekund, a proto jde po kouscích ještě před prvním stiskem klávesy.
let hotova, prace;
export const pripravBanku=()=>prace ||= vlny();
export const banka=()=>hotova || (najednou(pripravBanku()),hotova);
function* vlny() {
  const nahoda=generator('vlny na brehu');
  function* vlna(delka, vzorek, smycka=false) {
    const n=Math.round(f*delka), b=new AudioBuffer({length:n,sampleRate:f}), a=b.getChannelData(0);
    for(let i=0;i<n;i++) {
      a[i]=vzorek(i/f,nahoda()*2-1,i);
      if(i%9000===8999) yield;
    }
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
  const sum=yield* vlna(5.18,(_t,r)=>r,true);
  const vitr=yield* vlna(5.7,(_t,r)=>{
    jemny+=.033*(r-jemny);
    hluboky+=.008*(r-hluboky);
    return 2.85*jemny+2.7*hluboky;
  },true);
  // Jeden pulz výfuku za zážeh, tichý nesouměrný chod po dvojicích válců.
  const motor=yield* vlna(1.8,(t,r)=>{
    const a=2*Math.PI*40*t+.038*Math.sin(2*Math.PI*t*5);
    const tlak=Math.max(0,Math.sin(a));
    return .31*Math.sin(a)+.11*Math.sin(a*.5)+.2*Math.sin(a*2)+
      .073*Math.sin(a*3.5)+.092*Math.sin(a*5)+.19*tlak*tlak*r;
  },true);
  // Nesrozumitelné hlasy: střídání rezonančních pásem, výšky a mezer.
  // Při vzdálení zůstane jen tlumené šumění skupiny.
  let faze=0, dalsi=0, zacatek=0, hz=0, f1=0, f2=0, f3=0;
  const hlasy=yield* vlna(5.9,(t,r)=>{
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
  function* pata(hz,cas,drsnost) {
    let v=0;
    return yield* vlna(.32,(t,r)=>{
      v+=drsnost*(r-v);
      const tlumeni=Math.min(1,t*1200)*Math.exp(-t/cas);
      return tlumeni*(v+.36*Math.sin(2*Math.PI*hz*t/(1+5*t)))+
        .32*v*Math.exp(-42*Math.abs(t-.084));
    });
  }
  const krok={ kamen:yield* pata(153,.041,.88), trava:yield* pata(82,.067,.24), pisek:yield* pata(72,.079,.47), snih:yield* pata(67,.096,.61) };
  // Dva různě dlouhé dozvuky mosazného cyklistického zvonku.
  const zvonek=yield* vlna(1.38,(t,r)=>Math.min(1,t*700)*(
    Math.exp(-4.6*t)*(.32*Math.sin(2*Math.PI*1402*t)+.18*Math.sin(2*Math.PI*1407*t))+
    Math.exp(-9*t)*.21*Math.sin(2*Math.PI*2982*t)+.25*r*Math.exp(-139*t)));
  // Tření řetězu, jednotlivá cvaknutí cvrčku zadního náboje.
  const retez=yield* vlna(1.6,(t,r)=>{
    const u=t*17.5%1;
    return Math.exp(-14*u)*(.18*Math.sin(t*17398)+.64*r)+r*.051;
  },true);
  const kridla=yield* vlna(.86,(t,r)=>{
    const u=t*(9.6-1.42*t)%1;
    return r*Math.exp(-52*(u-.48)**2);
  });
  let hlasivka=0;
  const skrek=yield* vlna(.55,(t,r)=>{
    const hz=632+251*Math.sin(t*10.4)+59*Math.sin(t*110)+r*81;
    hlasivka+=hz*2*Math.PI/f;
    return Math.min(1,t*42)*(.39*Math.sin(hlasivka)+.23*Math.sin(hlasivka*2.03)+
      .166*Math.sin(hlasivka*4.06)+.24*r)*(.77+.21*Math.cos(112*t));
  });
  const cikady=yield* vlna(4.5,(t,r)=>{
    const a=2*Math.PI*t;
    const pulz=Math.sin(a*42.222+.7*Math.sin(a*2.444));
    const zbor=.24+.37*Math.sin(a*.444)**4+.39*Math.sin(a*.667+.32)**2;
    return zbor*(.42+.58*pulz**2)*(.51*r+.21*Math.sin(a*4218+.85*Math.sin(a*104))
      +.117*Math.sin(a*4371+.59*Math.sin(a*93)));
  },true);
  const kvaknuti=yield* vlna(.47,(t,r)=>{
    const a=2*Math.PI*t*(451-108*t)+.21*Math.sin(195*t);
    return (.23+.77*Math.sin(114*t)**2)*(.52*Math.sin(a)+.21*Math.sin(2*a)+
      .12*Math.sin(4*a)+r*.082);
  });
  let hlas=0;
  const kachna=yield* vlna(.36,(t,r)=>{
    hlas+=2*Math.PI*(303-227*t+31*Math.sin(t*22)+r*39)/f;
    return Math.min(1,t*73)*Math.exp(-4.9*t)*(
      .195*Math.sin(hlas)+.314*Math.sin(hlas*2)+.252*Math.sin(hlas*3.01)+.217*Math.sin(hlas*5)+r*.14);
  });
  const nafta=yield* vlna(1.8,(t,r)=>{
    const a=2*Math.PI*40*t+.071*Math.sin(2*Math.PI*t*10);
    const zapal=Math.max(0,Math.sin(a))**9;
    return .34*Math.sin(a)+.21*Math.sin(a*.5)+.19*Math.sin(2*a+.55)+
      .074*Math.sin(3*a)+.14*Math.sin(4*a)+zapal*(.39*r+.18*Math.sin(a*9));
  },true);
  const elektromotor=yield* vlna(1.5,(t,r)=>{
    const a=2*Math.PI*220*t+.056*Math.sin(2*Math.PI*12*t);
    return .21*Math.sin(a)+.135*Math.sin(1.5*a)+.067*Math.sin(2*a)+
      .022*Math.sin(a*5)+.021*r;
  },true);
  const prevod=yield* vlna(.24,(t,r)=>Math.exp(-t*27)*(.42*r+.58*Math.sin(2*Math.PI*(148-148*t)*t)));
  const dvere=yield* vlna(.42,(t,r)=>{
    const u=t-.067, naraz=u<0?0:Math.exp(-u*21);
    return .52*r*Math.exp(-t*65)+naraz*(.3*r+.69*Math.sin(2*Math.PI*(95-90*u)*u));
  });
  hotova={ sum, vitr, motor, nafta, elektromotor, prevod, dvere, hlasy, krok, zvonek, retez, kridla, skrek, cikady, kvaknuti, kachna };
}
