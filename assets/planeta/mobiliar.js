// Body jsou z mapy, rozměry a orientace vůči nejbližší ulici jsou odhad.
// Drobné předměty sdílejí síť s domy, nepotřebují vlastní materiál ani kolize.
// Podélná osa lavičky a kladná kolmice od ulice. Tytéž souřadnice
// využije pracovní vlákno pro geometrii i hlavní vlákno pro sedící postavu.
export function smerMobiliaru(p,cesty,strecha,teren) {
  const {x,z,druh}=p;
  let a=1,b=0,nej=24*24,okraj=24,w=0,sirka=1.53;
  for(const r of cesty || []) {
    if(r.len<.01 || ((druh==='bus'||druh==='taxi') && r.w<3)) continue;
    const t=Math.max(0,Math.min(1,((x-r.x)*r.dx+(z-r.z)*r.dz)/r.len**2));
    const dx=x-(r.x+t*r.dx), dz=z-(r.z+t*r.dz), d=dx*dx+dz*dz;
    if(d>=nej) continue;
    const strana=r.dx*dz-r.dz*dx<0 ? -1 : 1;
    nej=d;
    a=strana*r.dx/r.len; b=strana*r.dz/r.len;
    okraj=Math.sqrt(d)-r.w/2; w=r.w;
    // Kladná strana úseku leží vlevo, stejně jako první číslo šířky chodníku.
    sirka=r.trasa?.kraje?.[r.i]?.[strana<0 ? 0 : 1] ?? 1.53;
  }
  p.a=a; p.b=b;
  p.chodnik=w>=5 && okraj>=0 && okraj<=sirka;
  p.okraj=okraj;
  p.misto=true;
  const volnaPlocha=druh==='bus'||druh==='bicycle_parking'||druh==='bicycle_rental'||druh==='bench';
  if(volnaPlocha && strecha && teren) {
    const y=teren(x,z);
    for(const u of [-2.64,-1.34,0,.91]) for(const k of [.1,.91]) {
      const px=x+a*u-b*k,pz=z+b*u+a*k;
      if(strecha(px,pz)>y || Math.abs(teren(px,pz)-y)>.19) p.misto=false;
    }
  }
  return p;
}

export function mobiliar(p,y,cesty,bod,barva,profil={}) {
  if(p.a==null) smerMobiliaru(p,cesty);
  const {x,z,druh,a,b}=p;
  y+=p.chodnik ? .17 : 0;
  function v(u, h, k, c, typ = -1, uv = 0) {
    bod(x+a*u-b*k, y+h, z+b*u+a*k, c, typ, uv);
  }
  const kov = barva(0x42484b), svetly = barva(0x899498), bily = barva(0xfaf2d7);
  function plast(r0, h0, r1, h1, c, n = 6) {
    const krok = 2 * Math.PI / n;
    function bod(i, r, h) { v(Math.cos(krok*i)*r, h, Math.sin(krok*i)*r, c); }
    for (let i=0; i<n; i++) {
      bod(i,r0,h0); bod(i,r1,h1); bod(i+1,r0,h0);
      if (r1) { bod(i+1,r0,h0); bod(i,r1,h1); bod(i+1,r1,h1); }
    }
  }
  const tmavy=barva(0x25353b), sklo=barva(0x68878f), drevo=barva(0xad6438);
  const druhe=barva(0xca8953), cerny=barva(0x172327);
  const linka=barva(profil.stat==='IND' ? 0x287a61 : profil.stat==='BRA' ? 0xf3b731 : 0x255783);
  const plochy=[0,3,2,0,2,1, 4,5,6,4,6,7, 0,4,7,0,7,3, 1,2,6,1,6,5,
    3,7,6,3,6,2, 0,1,5,0,5,4];
  function kvadr(u,h,k,r,vyska,s,c,sklon=0) {
    const ca=Math.cos(sklon), sa=Math.sin(sklon);
    for(const i of plochy) {
      const dh=(i&2)?vyska:-vyska, dk=(i&4)?s:-s;
      v(u+(i===1 || i===2 || i===5 || i===6 ? r : -r),h+ca*dh-sa*dk,k+sa*dh+ca*dk,c);
    }
  }
  // Nosník vedený ve svislé rovině kolmé na ulici.
  function tyc(u,h,k,h2,k2,r,c) {
    kvadr(u,(h+h2)/2,(k+k2)/2,r,Math.hypot(h2-h,k2-k)*.5,r,c,Math.atan2(k2-k,h2-h));
  }
  function lavicka(u,k) {
    for(let i=0;i<4;i++) kvadr(u,.44,k-.18+i*.115,.907,.024,.051,i%2 ? drevo : druhe);
    for(let i=0;i<3;i++) kvadr(u,.617+i*.112,k+.199+i*.021,.907,.05,.024,i%2 ? drevo : druhe,.18);
    for(const s of [-1,1]) {
      const t=u+s*.691;
      kvadr(t,.393,k,.033,.024,.241,tmavy);
      tyc(t,-.072,k-.189,.401,k-.112,.031,tmavy);
      tyc(t,-.072,k+.133,.903,k+.279,.031,tmavy);
      kvadr(t,.53,k-.113,.022,.123,.022,tmavy);
      kvadr(t,.643,k+.019,.028,.022,.19,kov);
    }
  }
  function stojan() {
    // Kolo opřené o trubku stojanu, s plášti, výpletem a rámem.
    const u=.125;
    for(const k of [-.51,.51]) {
      let h=.663, z=k;
      for(let j=1;j<=16;j++) {
        const a=j*Math.PI/8, h2=.334+Math.cos(a)*.329, z2=k+.329*Math.sin(a);
        tyc(u,h,z,h2,z2,.023,tmavy);
        if(j%2===0) tyc(u,h,z,.334,k,.004,svetly);
        h=h2; z=z2;
      }
    }
    for(const [h,k,h2,k2] of [[.334,-.51,.817,-.374],[.817,-.374,.335,0],[.335,0,.865,.165],
      [.335,0,.334,.51],[.334,.51,.865,.165],[.777,.14,.817,-.374]]) tyc(u,h,k,h2,k2,.022,linka);
    tyc(u,.817,-.374,1.01,-.33,.019,kov);
    kvadr(u,1.01,-.33,.213,.023,.02,tmavy);
    kvadr(u,.887,.171,.089,.023,.114,tmavy);
    kvadr(u,.367,.512,.041,.045,.02,barva(0xbb3118));
  }
  if (druh === 'bollard') {
    plast(.097,-.09,.071,.69,kov);
    plast(.071,.69,.071,.766,bily);
    plast(.071,.766,.071,.82,kov);
    plast(.071,.82,0,.849,kov);
  } else if (druh === 'waste_basket') {
    plast(.16,-.09,.16,.22,kov);
    plast(.211,.22,.249,.728,barva(0x436d60));
    plast(.249,.728,.252,.764,svetly);
    plast(.252,.764,.26,.826,barva(0x36554d));
    plast(.276,.826,.276,.906,kov);
    plast(.276,.906,.201,.906,svetly);
    plast(.201,.906,0,.81,barva(0x0e1719));
  } else if (druh==='bench') {
    lavicka(0,0);
  } else if (druh==='fountain') {
    const kamen=barva(0xbbac8e), voda=barva(0x58a5b8);
    plast(1.11,-.22,1.11,.29,kamen,18);
    plast(1.156,.267,1.156,.383,barva(0xdbccaa),18);
    plast(1.156,.383,1.01,.383,kamen,18);
    plast(1.01,.383,1.01,.315,kamen,18);
    plast(1.01,.315,0,.315,voda,18);
    plast(.215,.27,.12,1.013,kamen,10);
    plast(.12,1.013,.395,1.174,kamen,14);
    plast(.395,1.174,0,1.193,voda,14);
    plast(.029,1.18,.012,1.562,bily);
    for(let j=0;j<6;j++) {
      const a=j*Math.PI/3, l=Math.cos(a), m=Math.sin(a);
      function proud(i,okraj) {
        const t=i/7, r=.392+t*.365;
        v(r*l-m*okraj,1.19+.41*t-1.305*t*t,r*m+l*okraj,barva(0x9fe0e6));
      }
      for(let i=0;i<7;i++) {
        proud(i,-.017); proud(i,.017); proud(i+1,-.017);
        proud(i,.017); proud(i+1,.017); proud(i+1,-.017);
      }
    }
  } else if (druh==='drinking_water') {
    plast(.126,-.08,.104,.846,barva(0x257667),8);
    plast(.096,.846,.214,.925,svetly,10);
    plast(.214,.925,0,.878,kov,10);
    kvadr(.115,.998,0,.018,.082,.026,svetly);
    kvadr(.066,1.063,0,.067,.017,.026,svetly);
    kvadr(0,.808,-.115,.027,.027,.014,barva(0x1579ab));
  } else if (druh==='recycling') {
    const vicka=[0x287c56,0x2975a7,0xf5c437];
    for(let i=0;i<3;i++) {
      const u=(i-1)*.656, c=barva(vicka[i]);
      kvadr(u,.48,0,.286,.448,.285,kov);
      kvadr(u,.851,-.288,.237,.056,.019,c);
      kvadr(u,.96,0,.315,.049,.317,c);
      kvadr(u,.981,0,.156,.033,.219,tmavy);
      for(const s of [-1,1]) kvadr(u+s*.243,.07,.221,.044,.074,.061,cerny);
    }
  } else if (druh==='post_box') {
    const posta=barva(['GBR','JPN','IND','KEN'].includes(profil.stat) ? 0xb52a27 :
      profil.stat==='CZE' ? 0xea6725 : profil.stat==='USA' ? 0x1d4b8f : 0xe7b031);
    plast(.08,-.09,.042,.974,kov);
    kvadr(0,1.059,0,.239,.28,.138,posta);
    kvadr(0,1.36,0,.259,.034,.163,posta,-.12);
    kvadr(0,1.232,-.14,.167,.022,.012,tmavy);
    kvadr(0,1.274,-.173,.178,.017,.033,posta);
    kvadr(0,1.057,-.14,.103,.071,.012,bily);
    kvadr(0,1.074,-.154,.072,.009,.006,kov);
  } else if (druh==='telephone') {
    plast(.078,-.12,.059,1.53,kov);
    kvadr(0,1.583,.082,.272,.53,.056,linka);
    kvadr(0,1.417,-.055,.173,.264,.098,svetly);
    kvadr(-.118,1.44,-.168,.041,.172,.051,tmavy);
    kvadr(.053,1.54,-.155,.076,.047,.015,sklo);
    kvadr(.053,1.354,-.155,.066,.081,.017,kov);
    kvadr(0,2.104,-.185,.318,.04,.353,linka);
    for(const s of [-1,1]) kvadr(s*.286,1.69,-.144,.026,.419,.247,sklo);
  } else if (druh==='taxi') {
    plast(.053,-.12,.039,2.62,kov);
    kvadr(0,2.45,0,.317,.194,.039,barva(0xf0bb25));
    for(let j=0;j<7;j++) for(const s of [-1,1]) {
      kvadr((j-3)*.081,2.45+(j%2 ? .042 : -.042),s*.041,.041,.043,.005,tmavy);
    }
  } else if (druh==='bicycle_parking' || druh==='bicycle_rental') {
    // Tři rámy z ohnuté trubky s čtvercovým průřezem.
    const profil = [[-.438,-.14],[-.438,.87],[.438,.87],[.438,-.14]];
    for (const u of [-.65,0,.65]) {
      function roh(i, j) {
        const [k,h] = profil[i];
        const strana = j === 1 || j === 2 ? .027 : -.027;
        v(u+(j>1 ? .027 : -.027), h+strana, k+Math.sign(k)*strana, svetly);
      }
      for (let i=0; i<3; i++) for (let j=0; j<4; j++) {
        const l = (j+1)%4;
        roh(i,j); roh(i+1,j); roh(i,l);
        roh(i,l); roh(i+1,j); roh(i+1,l);
      }
    }
    if(p.misto && p.okraj>.92 && (p.okraj<5 || druh==='bicycle_rental')) stojan();
    if(druh==='bicycle_rental') {
      kvadr(1.09,.662,0,.119,.728,.089,linka);
      kvadr(1.09,1.181,-.09,.084,.093,.017,tmavy);
    }
  } else if (druh === 'bus') {
    plast(.064,-.09,.045,2.77,svetly,5);
    function deska(sirka, spodek, vrsek, c, typ) {
      function roh(i,j) {
        v(.06*strana, j ? vrsek : spodek, sirka*i, c, typ+.25*i, j);
      }
      let strana;
      for (strana of [-1,1]) {
        roh(-1,0); roh(-1,1); roh(1,1);
        roh(1,1); roh(1,0); roh(-1,0);
        const k = strana * sirka;
        v(-.06,spodek,k,kov); v(-.06,vrsek,k,kov); v(.06,vrsek,k,kov);
        v(.06,vrsek,k,kov); v(.06,spodek,k,kov); v(-.06,spodek,k,kov);
      }
    }
    deska(.303,2.17,2.78,barva(0x165ca2),-15);
    deska(.19,1.08,1.69,bily,-16);
    if(p.misto && p.okraj>.2 && p.okraj<3.6) {
      // Přístřešek stojí za označníkem a nad volným prostorem chodníku.
      for(const t of [-2.646,-.532]) {
        kvadr(t,1.21,.911,.047,1.309,.046,kov);
        kvadr(t,2.262,.443,.041,.036,.639,kov,-.044);
        kvadr(t,1.91,.891,.049,.074,.052,linka);
      }
      kvadr(-1.587,2.38,.387,1.356,.061,.71,linka,-.04);
      kvadr(-1.587,2.375,-.335,1.358,.035,.015,bily);
      kvadr(-1.587,1.984,.908,1.06,.051,.035,kov);
      kvadr(-1.587,1.36,.903,1.06,.019,.044,linka);
      lavicka(-1.587,.511);
    }
  }
}
