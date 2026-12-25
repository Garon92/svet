// Počítáme místní intenzitu činnosti z mapy, nikoli počet skutečných lidí.
// Sto metrů je dost pro jednu stranu bloku, mírné vyhlazení přidá i okolní ulice.
import { pokryv, povrchCesty } from './meritko.js?v=bfd31c0c';
import { generator, omez, klicBunky } from './prostor.js?v=bfd31c0c';

export function ruch(data) {
  const N = 32, D = 100;
  const n = new Float32Array(N*N), zastavba = n.slice(), cesty = n.slice(), sluzby = n.slice(), kola = n.slice();
  const index = (x,z) => (Math.floor(x/D)+16) + (Math.floor(z/D)+16)*N;
  for (const d of data.domy || []) {
    if (d.sklenik || d.kamen) continue;
    const k = index((d.x0+d.x1)/2, (d.z0+d.z1)/2);
    let plocha = 0;
    for (let i=0, j=d.p.length-1; i<d.p.length; j=i++) {
      plocha += d.p[j][0]*d.p[i][1] - d.p[j][1]*d.p[i][0];
    }
    const patra = omez(Math.round((d.vyska || 3.2)/3.2), 1, 12);
    zastavba[k] += Math.min(3000, Math.abs(plocha)*.5)*Math.sqrt(patra);
    n[k]++;
  }
  for (const { p, zakaz, trida, koleje } of data.trasy || []) {
    if (zakaz || trida==='rail' || koleje) continue;
    for (let i=1; i<p.length; i++) {
      const [x,z] = p[i-1], dx = p[i][0]-x, dz = p[i][1]-z;
      const delka = Math.hypot(dx,dz), kusu = Math.ceil(delka/50);
      for (let j=0; j<kusu; j++) {
        const t = (j+.5)/kusu;
        cesty[index(x+dx*t,z+dz*t)] += delka/kusu;
      }
    }
  }
  for (const { x,z,druh } of data.vybaveni || []) {
    sluzby[index(x,z)] += druh === 'bus' ? 3 : druh === 'bicycle_parking' ? 1 : .15;
    if(druh==='bicycle_parking' || druh==='bicycle_rental') kola[index(x,z)]++;
  }
  function intenzita(x,z) {
    const k = index(x,z);
    let domy = 0, sit = 0, mista = 0;
    for (let i=-1; i<=1; i++) for (let j=-1; j<=1; j++) {
      const b = k+i+j*N, vliv = 1/(1+2*(i*i+j*j));
      domy += (zastavba[b] + n[b]*65)*vliv;
      sit += cesty[b]*vliv;
      mista += sluzby[b]*vliv;
    }
    const kod = pokryv(data,x,z);
    const plocha = kod === 102 ? .3 : kod === 50 ? .18 : 0;
    const okoli = plocha + Math.min(.62,domy/10500) + Math.min(.2,sit/3200) + Math.min(.35,mista/12);
    // GHS-POP udává bydliště, ne skutečnou návštěvnost. Ani obchodní
    // centrum bez obyvatel se proto nevylidní. Chybějící údaje mají kód −1.
    const lide = data.populace?.[k];
    const hustota = lide>=0 ? Math.min(1,Math.sqrt(lide/12000)) : 0;
    return omez(lide>=0 ? okoli*.85 + hustota*.30 : okoli, 0, 1);
  }
  // Stojany a stanoviště sdílených kol z mapy jsou místní nápovědou.
  // Chybějící bod nikdy nesnižuje základní odhad využití cyklostezky.
  intenzita.kola=(x,z)=>{
    const k=index(x,z);
    let pocet=0;
    for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++) pocet+=kola[k+i+j*N]/(1+i*i+j*j);
    return Math.min(1.11,pocet*.28);
  };
  return intenzita;
}

// Uvnitř pěší plochy bývá v mapě jen pár spojnic, někdy vůbec žádné.
// Hledáme volná místa k setkání a souvislé úseky na procházku po dlažbě.
export function namesti(data, intenzita, budova, teren, cesta) {
  const { size, step, kod } = data;
  if (!kod?.includes(102)) return [];
  // Na letištní plochu se bez letenky nesmí.
  const letiste = data.letiste?.plocha;
  const vyskaCesty = povrchCesty(data), stred = (size-1)/2, skupiny = [];
  function volno(x,z) {
    if (pokryv(data,x,z) !== 102 || vyskaCesty(x,z) || letiste?.[Math.round(x/step)+Math.round(z/step)*size+(size**2-1)/2]) return false;
    const y = teren(x,z);
    return y > .1 && budova(x,z,y) <= y;
  }
  for (let k=0; k<kod.length; k++) {
    if (kod[k] !== 102 || letiste?.[k]) continue;
    const X = step*(k%size-stred), Z = step*(Math.floor(k/size)-stred);
    const rng = generator(['namesti',klicBunky(data,X,Z,step)]);
    const x = X+.68*step*(rng()-.5), z = Z+.68*step*(rng()-.5);
    const ruch = intenzita(x,z);
    if (rng() > .47*ruch*ruch || !volno(x,z)) continue;
    const lide = [], smer = 2*Math.PI*rng(), rozvrh = rng();
    function pridej(typ, p, rychlost=0) {
      const trasa=cesta(p,0,true);
      trasa.namesti=true;
      trasa.naDlazbe=volno;
      lide.push({ typ, trasa, rychlost, start:rychlost ? rng() : 0,
        barva:rng(), velikost:.88+.19*rng(), rozvrh });
    }
    const dx = Math.sin(smer), dz = Math.cos(smer);
    if (rng() < .56) {
      // Paprsky v obou směrech končí před autem, budovou nebo okrajem dlažby.
      const konce = [-1,1].map(s => {
        let d = 0;
        while (d < 21 && volno(x+(d+1)*s*dx,z+(d+1)*s*dz)) d++;
        return [x+d*s*dx,z+d*s*dz];
      });
      if (Math.hypot(konce[0][0]-konce[1][0],konce[0][1]-konce[1][1]) >= 10) {
        const v=rng();
        pridej(v<.4 ? 'cesta' : v<.59 ? 'vylet' : v<.72 ? 'telefon' : 'nakup', konce, 1.05+.43*rng());
      }
    } else if (rng() < .25) {
      pridej('foto', [[x,z],[x+dx,z+dz]]);
    } else {
      const n = 2+Math.floor(2.4*rng());
      for (let i=0; i<n; i++) {
        const a = smer+i*2*Math.PI/n+.22*rng(), r = .61+.19*rng();
        const u=x+r*Math.sin(a), v=z+r*Math.cos(a);
        if (!volno(u,v)) break;
        pridej('rozhovor', [[u,v],[x,z]]);
      }
      if (lide.length < 2) continue;
    }
    if (lide.length) skupiny.push({x0:x-21, x1:x+21, z0:z-21, z1:z+21, lide});
  }
  return skupiny;
}
