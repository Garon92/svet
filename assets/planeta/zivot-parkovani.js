// Obsazenost i jednotlivá stání jsou odhady. Předem vyřadíme křižovatky,
// zastávky, průjezdy, otevřenou krajinu a svahy, kde by vozu viselo kolo.
import { generator, omez, klicMista } from './prostor.js?v=e7a19b01';
import { pokryv } from './meritko.js?v=e7a19b01';

export function parkovani(data, teren, budova, vlevo, intenzita, motory=1) {
  if (typeof vlevo !== 'boolean' || !data.domy?.length) return () => {};
  const bunky = new Map(), index = x => Math.floor(x/20);
  function uloz(x,z,u,v,r,objekt) {
    for (let i=index(Math.min(x,u)-r); i<=index(Math.max(x,u)+r); i++)
      for (let j=index(Math.min(z,v)-r); j<=index(Math.max(z,v)+r); j++) {
        const k = i*65536+j;
        if (!bunky.has(k)) bunky.set(k,[]);
        bunky.get(k).push(objekt);
      }
  }
  for (const usek of data.trasy || []) for (let i=1; i<usek.p.length; i++) {
    const [x,z] = usek.p[i-1], [u,v] = usek.p[i], dx=u-x, dz=v-z;
    const r = usek.w/2 + (usek.w >= 3 ? 5 : 3.2);
    uloz(x,z,u,v,r,{ usek, i, x,z, dx,dz, l:dx*dx+dz*dz, r2:r*r });
  }
  for (const d of data.domy) {
    if (d.sklenik || d.kamen) continue;
    const x=(d.x0+d.x1)/2, z=(d.z0+d.z1)/2;
    uloz(x,z,x,z,43,{ x,z, dum:true });
  }
  function prekazka(x,z,r) {
    uloz(x,z,x,z,r,{ x,z, r2:r*r });
  }
  for (const {x,z,druh} of data.vybaveni || []) prekazka(x,z,druh==='bus' ? 11 : 3.3);
  if (data.spawn) prekazka(...data.spawn,3.8);
  for(const {x,z} of data.stani||[]) prekazka(x,z,5.1);

  function vObci(x,z,usek,i,tx,tz) {
    const okoli = bunky.get(index(x)*65536+index(z));
    let obec = false;
    for (const b of okoli || []) {
      if (b.usek === usek && Math.abs(i-b.i)<=1) continue;
      const a = x-b.x, c = z-b.z;
      if (b.dum) {
        if (a*a+c*c < 43**2) obec=true;
      } else if (b.usek) {
        const t = omez((a*b.dx+c*b.dz)/(b.l || 1),0,1);
        // Samostatná osa souběžného chodníku nemá vyřadit celý blok.
        // Kolmý přístup k přechodu naopak potřebuje volný průchod i výhled.
        const chodnik=b.usek.trida==='path' && Math.abs(tx*b.dz-tz*b.dx)<.11*Math.sqrt(b.l);
        const rezerva=chodnik ? (b.usek.w/2+1.49)**2 : b.r2;
        if ((a-t*b.dx)**2+(c-t*b.dz)**2 < rezerva) return false;
      } else if (a*a+c*c < b.r2) return false;
    }
    return obec;
  }

  return function zaparkuj(usek,trasa,lide) {
    const {w,p,trida,most,bezPesich,podtrida} = usek;
    const {jednosmerka} = trasa;
    if (most || usek.zakaz || bezPesich || w>11 || w<(jednosmerka ? 4.3 : 5) ||
        (trida && !['minor','tertiary','secondary','service'].includes(trida)) ||
        ['pedestrian','cycleway','footway','steps','parking_aisle','driveway','alley'].includes(podtrida)) return;
    // Osa může být proti zdrojové linii otočená. Worker už přepočetl
    // levou (-1) a pravou (+1) stranu na směr zdejších bodů.
    const [leva,prava]=usek.parkovani || [0,0];
    if(leva<0 && prava<0) return;
    const odhad = jednosmerka ? jednosmerka*(vlevo ? -1 : 1) : (usek.los ?? generator(['strana',usek.id,p[0]])())*997%1<.5 ? -1 : 1;
    const strana=leva===prava?odhad:leva>prava?-1:1;
    // Na úzké obousměrné silnici lze stát jen mimo chodník. Jinak vyčleníme
    // pás 2,16 m u obrubníku a jízdní dráhy posuneme do zbývajícího prostoru.
    const zaliv = Math.max(leva,prava)===2 || (!jednosmerka && w<(trasa.stanice?7.46:6.8));
    const obe = !zaliv && w>=8.85 && leva===prava;
    // Na hliněné ulici auta stojí prostě na krajnici, bez vyasfaltovaného stání.
    const krajnice = zaliv && usek.povrch==='unpaved', bok = krajnice ? w/2+.98 : zaliv ? w/2+2.76 : w/2-1.08;
    // U přechodu potřebuje řidič vidět i člověka čekajícího na chodníku.
    // Měříme podél celé osy, pruhy mohou být až na sousedním segmentu.
    const zebry=Object.entries(usek.zebry || {}).flatMap(([i,body])=>body.map(d=>trasa.s[i-1]+d));
    for (let i=1; i<p.length; i++) {
      const [u,v]=p[i-1], delka=trasa.s[i]-trasa.s[i-1];
      if (delka<7) continue;
      const tx=(p[i][0]-u)/delka, tz=(p[i][1]-v)/delka;
      for (const s of obe ? [-1,1] : [strana]) {
        const rng = generator(['u obrubníku',klicMista(data,u,v),s]);
        const smer = jednosmerka || (vlevo ? -s : s), dx=tx*smer, dz=tz*smer;
        for (let d=3.35+2.5*rng(); d<delka-3; d+=6.15+.62*rng()) {
          const obsazeni=rng(), barva=rng();
          if (trasa.s[i-1]+d<8 || trasa.delka-trasa.s[i-1]-d<8) continue;
          if (zebry.some(k=>Math.abs(k-trasa.s[i-1]-d)<6.4)) continue;
          const x=u+tx*d-tz*bok*s, z=v+tz*d+tx*bok*s;
          const dolozeno=(s<0?leva:prava)>0;
          if (obsazeni > motory*(.13+.65*intenzita(x,z))*(dolozeno ? 1.24 : zaliv ? .68 : 1)) continue;
          if (!vObci(x,z,usek,i,tx,tz) || pokryv(data,x,z)===102) continue;
          if (zaliv && [10,20,40,41,70,80,90,95,101].includes(pokryv(data,x,z))) continue;
          const y=teren(x,z);
          const sklon=(teren(x+1.25*dx,z+1.25*dz)-teren(x-1.25*dx,z-1.25*dz))/2.5;
          const pricny=(teren(x-.85*dz,z+.85*dx)-teren(x+.85*dz,z-.85*dx))/1.7;
          if (y<.45 || Math.abs(sklon)>.17 || Math.abs(pricny)>.085) continue;
          let volno=true;
          for (const a of [-2.38,0,2.38]) for (const b of [-1.17,0,1.17]) {
            const X=x+dx*a-dz*b, Z=z+dz*a+dx*b;
            if (budova(X,Z)>y || Math.abs(teren(X,Z)-y-a*sklon-b*pricny)>.063) volno=false;
          }
          if (!volno) continue;
          if (!zaliv) {
            trasa.posun = obe ? 0 : -s*1.08;
            trasa.prujezd = w - (obe ? 4.32 : 2.16);
          }
          lide.push({ typ:zaliv && !krajnice ? 'zaliv' : 'stani', stoji:true, auto:true, trasa, x,z,dx,dz,
            ujeto:0, krok:0, velikost:1, barva, pricny:Math.atan(pricny) });
          prekazka(x,z,5.78);
        }
      }
    }
  };
}

// Polygon parkoviště a polohy průjezdů jsou z mapy. Na dlažbě i v živé
// scéně používáme stejné osy míst z navrhStani(), aby se kola vešla mezi čáry.
export function naParkovisti(data,teren,budova,intenzita,motory=1) {
  const skupiny=new Map();
  for(const {x,z,dx,dz} of data.stani||[]) {
    const nahoda=generator(['stani',klicMista(data,x,z)]);
    const ruch=intenzita(x,z);
    if(nahoda()>(.3+.7*motory)*(.31+.46*ruch)) continue;
    if(data.spawn && Math.hypot(data.spawn[0]-x,data.spawn[1]-z)<3.15) continue;
    const smer=nahoda()<.31 ? -1 : 1;
    const y=teren(x,z);
    const p=(teren(x+1.33*dx,z+1.33*dz)-teren(x-1.33*dx,z-1.33*dz))/2.66;
    const q=(teren(x-.85*dz,z+.85*dx)-teren(x+.85*dz,z-.85*dx))/1.7;
    if(y<.08 || Math.abs(p)>.16 || Math.abs(q)>.12) continue;
    let volno=true;
    for(const a of [-2.32,0,2.32]) for(const b of [-1,0,1]) {
      const px=x+dx*a-dz*b,pz=z+dz*a+dx*b;
      if(budova(px,pz)>y || Math.abs(teren(px,pz)-y-a*p-b*q)>.107) volno=false;
    }
    if(!volno) continue;
    const i=Math.floor(x/50),j=Math.floor(z/50),k=i*65536+j;
    if(!skupiny.has(k)) skupiny.set(k,{x0:i*50,z0:j*50,x1:i*50+50,z1:j*50+50,lide:[]});
    const odchylka=.032*(nahoda()-.5),u=.116*(nahoda()-.5);
    skupiny.get(k).lide.push({typ:'stani',stoji:true,auto:true,parkoviste:true,trasa:{plaz:true,w:6.7,ruch},
      x:x-dz*u,z:z+dx*u,dx:smer*(dx-odchylka*dz),dz:smer*(dz+odchylka*dx),
      ujeto:0,krok:0,velikost:1,barva:nahoda(),pricny:smer*Math.atan(q)});
  }
  return [...skupiny.values()];
}

// Zasahuje do plotu půdorys stojícího auta?
export function zavazi({x,z,dx,dz},naraz,teren) {
  const y=teren(x,z);
  for(const a of [-2.1,-1.05,0,1.05,2.1]) for(const b of [-.6,0,.6]) if(naraz(x+dx*a-dz*b,z+dz*a+dx*b,y,.3)) return true;
  return false;
}
