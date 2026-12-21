// Jediný pás průčelí v obou detailech. Výška nad místním prahem je
// v první souřadnici, vzdálenost podél obvodu ve druhé, obojí v metrech.
export function stenaProdejny(d,f,bod,c,teren,vstup){
  const {x,z,xx,zz,delka:L,ux,uz}=f;
  const zem=vstup?.zem??teren((x+xx)/2,(z+zz)/2);
  const vysoky=d.obchodniDum==='centrum' || d.obchodniDum==='sklo';
  const plna=f.dvur || d.pruceli?.plne?.includes(f.i);
  const sirka=vstup && !plna ? Math.min(L*.5,vysoky?18:11.2):0;
  const stred=Math.min(L-sirka,Math.max(sirka,vstup?.s||0));
  const sklad=plna || d.obchodniDum!=='sklo'?-82:-84;
  function pas(a,b,k){
    if(b-a<.02)return;
    const vrchol=(s,y)=>bod(x+s*ux,y,z+s*uz,c,k+Math.max(-.42,Math.min(.42,(y-zem)/112)),s);
    vrchol(a,d.min);vrchol(b,d.min);vrchol(b,d.y);
    vrchol(b,d.y);vrchol(a,d.y);vrchol(a,d.min);
  }
  pas(0,stred-sirka,sklad);
  pas(stred-sirka,stred+sirka,vysoky?-84:-83);
  pas(stred+sirka,L,sklad);
}

// Barevný portál, prosklené posuvné dveře, lamely nad vstupem a světlý
// pás pro označení obchodu. Nezobrazujeme značky konkrétních podniků.
export function vstupProdejny(d,celo,barva,nastroje,vedlejsi){
  const {s,delka:L,odstup,zem}=celo;
  const {deska,kvadr,lista}=nastroje;
  const v=d.y-zem;
  const r=Math.min(s-.03,L-s-.03,vedlejsi?2.36:4.7),g=Math.min(v-.44,vedlejsi?3.14:3.98);
  const a=Math.min(r-.23,1.93);
  if(a<.61 || g<2.1)return;
  const bile=barva(0xe4e5e1),kov=barva(0x424c54),sklo=barva(0x527080);
  const znak=barva([0xbe392e,0x30718c,0x317967,0xd78e33,0x294568][Math.floor(d.styl*5)]);
  const presah=odstup<.76?.48:odstup<1.6?.97:1.75;
  const dve=Math.min(2.94,g-.31);
  kvadr(kov,s-a-.12,s+a+.12,-.22,dve+.19,.02,.28);
  deska(sklo,s-a,s+a,-.1,dve,.31,.31,.93,-22);
  for(const b of [-1,1]){
    const i=s+b*(r-.112);
    kvadr(bile,i-.105,i+.105,-.18,g,.03,.41);
    const j=s+b*a*.5;
    kvadr(kov,j-.037,j+.037,0,dve,.31,.361);
  }
  deska(bile,s-a,s+a,1.1,1.18,.38,.38);
  lista(znak,s-r,s+r,g-.34,g+.28,presah);
  if(!vedlejsi && r>2.3){
    const u=Math.min(v-.07,g+1.68);
    if(u>g+.93){
      // Jednoduchá nákupní taška bez názvu nebo loga podniku.
      const h=u-g-.29,k=g+.29;
      kvadr(znak,s-.77*h,s+.77*h,k,u,.052,.44);
      deska(bile,s-.317*h,s+.317*h,k+h*.115,k+h*.619,.46,.46);
      for(const t of [-1,1]){
        const i=s+t*.163*h;
        deska(bile,i-.036*h,i+.036*h,k+.617*h,k+.85*h,.46,.46);
      }
      deska(bile,s-.129*h,s+.129*h,k+h*.78,k+h*.85,.46,.46);
    }
    for(const i of [-1,1])deska(kov,s+i*r-.06,s+i*r+.06,g+.49,g+.03,.02,presah);
  }
}
