// Nepravidelné půdorysy, věže a báně. Souřadnice jsou [x,z,výška nad okapem].
// Jediná síť pro vykreslení, pohyb i vrstvu původu. Po zániku domu se uvolní.
import { ShapeUtils, Vector2 } from '../vendor/three-187/three.core.js';

const ulozene = new WeakMap();
const kriz = (a,b,c) => (b[0]-a[0])*(c[1]-a[1]) - (c[0]-a[0])*(b[1]-a[1]);
const delka2 = (a,b) => (a[0]-b[0])**2 + (a[1]-b[1])**2;
const hrana = (i,j) => i>j ? i*65536+j : j*65536+i;

// Earcut může ve starém městském bloku vytvořit dlouhé úzké trojúhelníky.
// Ve vypuklém čtyřúhelníku preferujeme kratší úhlopříčku. Nikdy neměníme
// obrys, vnitřní prstence ani strany použité jen jedním trojúhelníkem.
function zkratDiagonaly(p, troj) {
  for (let k=0; k<4; k++) {
    const okraje = new Map(), zmena = new Set();
    for (const t of troj) {
      for (let i=0; i<3; i++) {
        const a=t[i], b=t[(i+1)%3], c=t[(i+2)%3];
        const id=hrana(a,b), soused=okraje.get(id);
        if (!soused) { okraje.set(id,{t,c}); continue; }
        if (zmena.has(soused.t)) continue;
        const d=soused.c;
        if (delka2(p[c],p[d]) >= delka2(p[a],p[b])*.99 ||
            kriz(p[c],p[d],p[a])*kriz(p[c],p[d],p[b]) >= -1e-8) continue;
        t[0]=a; t[1]=d; t[2]=c;
        soused.t[0]=b; soused.t[1]=c; soused.t[2]=d;
        zmena.add(t);
        zmena.add(soused.t);
        break;
      }
    }
    if (!zmena.size) break;
  }
}

// Výška hřebene roste se vzdáleností od okapu včetně hran dvora.
// U každé vnitřní hrany uložíme jediný společný vrchol pro oba svahy.
function hrebety(d, vloz) {
  const prstence = [d.p,...(d.diry || [])];
  const [vne,...uvnitr] = prstence.map(r => r.map(([x,z]) => new Vector2(x,z)));
  const troj = ShapeUtils.triangulateShape(vne,uvnitr);
  const p = prstence.flat().map(([x,z])=>[x,z,0]);
  zkratDiagonaly(p,troj);
  const hrany = new Map(), vysky = [];
  for (const t of troj) for (let k=0; k<3; k++) {
    const a=t[k], b=t[(k+1)%3], id=hrana(a,b);
    if (!hrany.has(id)) { hrany.set(id,null); continue; }
    const x=(p[a][0]+p[b][0])/2, z=(p[a][1]+p[b][1])/2;
    let dist=Infinity;
    for (const r of prstence) for (let i=0,j=r.length-1;i<r.length;j=i++) {
      const [u,v]=r[i], dx=r[j][0]-u, dz=r[j][1]-v;
      const f=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz || 1)));
      dist=Math.min(dist,(x-u-f*dx)**2+(z-v-f*dz)**2);
    }
    const m=[x,z,Math.sqrt(dist)];
    vysky.push(m[2]);
    hrany.set(id,m);
  }
  vysky.sort((a,b)=>a-b);
  const hloubka=Math.max(.15,vysky[Math.floor(vysky.length*.83)] || 1);
  for (const m of hrany.values()) if (m) {
    const pomer=Math.min(1,m[2]/hloubka);
    m[2]=d.hreben*(d.modelStrechy==='mansard' ? 1-(1-pomer)**2 : pomer);
  }
  for (const t of troj) {
    const m = t.map((a,i)=>hrany.get(hrana(a,t[(i+1)%3])));
    const vrcholy = m.filter(Boolean).length;
    if (vrcholy===3) {
      for (let i=0;i<3;i++) vloz(p[t[i]],m[i],m[(i+2)%3]);
      vloz(...m);
    } else if (vrcholy===2) {
      const i=m.indexOf(null), j=(i+1)%3, k=(i+2)%3;
      vloz(p[t[i]],p[t[j]],m[j]);
      vloz(p[t[i]],m[j],m[k]);
      vloz(p[t[k]],m[k],m[j]);
    } else if (vrcholy===1) {
      const i=m.findIndex(Boolean), j=(i+1)%3, k=(i+2)%3;
      vloz(p[t[i]],m[i],p[t[k]]);
      vloz(m[i],p[t[j]],p[t[k]]);
    } else {
      const [a,b,c] = t.map(k=>p[k]);
      const stred = [(a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3,d.hreben];
      vloz(a,b,stred); vloz(b,c,stred); vloz(c,a,stred);
    }
  }
}

const tvary = {
  dome: [[.97,.25],[.84,.54],[.58,.81],[.26,.96]],
  onion: [[.98,.22],[.88,.42],[.61,.56],[.28,.67],[.13,.77],[.065,.91]],
  jehlan: [[.67,.08],[.34,.57],[.21,.63],[.18,.72]],
  mansarda: [[.61,.77]],
};

// Dvojice vodorovných řezů valby. Kratší hrany tvoří boky, délka
// hřebene vychází ze skutečné šířky křídel. Týž postup umí mansardu
// s lomeným sklonem i pultovou střechu s jediným spádem.
export function rohy(d) {
  return Array.from({length:4},(_,i)=>d.p[(d.osa+i)%4]);
}
const vzdalenost=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const mezi=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
function valba(d,vloz) {
  const [a,b,c,e]=rohy(d), v=d.hreben;
  const delka=vzdalenost(a,b)+vzdalenost(e,c), sirka=vzdalenost(a,e)+vzdalenost(b,c);
  const k=Math.min(.46,.51*sirka/delka);
  const levy=mezi(a,e,.5), pravy=mezi(b,c,.5);
  const x=[...mezi(levy,pravy,k),v], z=[...mezi(pravy,levy,k),v];
  let p=[a,b,c,e].map(([x,z])=>[x,z,0]);
  if (d.modelStrechy==='pult') {
    p[2][2]=p[3][2]=v;
    vloz(p[0],p[1],p[2]); vloz(p[2],p[3],p[0]);
    return;
  }
  if (d.modelStrechy==='mansardaHreben') {
    const druha=p.map((q,i)=>[...mezi(q,i===0 || i===3 ? x : z,.36),v*.72]);
    for (let i=0;i<4;i++) {
      const j=(i+1)%4;
      vloz(p[i],p[j],druha[j]); vloz(p[i],druha[j],druha[i]);
    }
    p=druha;
  }
  vloz(p[0],p[1],x); vloz(p[1],z,x);
  vloz(p[1],p[2],z);
  vloz(p[2],p[3],z); vloz(p[3],x,z);
  vloz(p[3],p[0],x);
}

// Vikýř vyřízneme přímo do svahu. Spodek pod oknem ani stěna pod stříškou
// nezůstává překrytá původním trojúhelníkem. Hráč stojí na stejném povrchu.
// Čtvrtá a pátá složka vrcholu jsou lokální souřadnice zaskleného čela.
function podkrovi(d,vloz) {
  const [a,b,c,e]=rohy(d);
  const L=mezi(a,e,.5), R=mezi(b,c,.5), h=d.hreben;
  const delka=vzdalenost(L,R);
  const pocet=Math.min(4,Math.max(1,Math.floor(delka/5.6)));
  const pul=Math.min(.11,.88/delka);
  const hmota=(a,b,c,e,k)=>{vloz(a,b,c,k);vloz(c,e,a,k);};
  function svah(a,b,oken) {
    const bod=(x,y,v=y)=>[...mezi(mezi(a,b,x),mezi(L,R,x),y),h*v];
    const plocha=(l,r,y,z)=>hmota(bod(l,y),bod(r,y),bod(r,z),bod(l,z));
    let zacatek=0;
    for (let j=0;j<oken;j++) {
      const stred=(j+.5)/oken, l=stred-pul, r=stred+pul;
      const odkud=.21, kam=odkud+Math.min(.48,1.79/h);
      plocha(zacatek,l,0,1); plocha(l,r,0,odkud); plocha(l,r,kam,1);
      const vyska=kam-.046;
      const x=[...bod(l,odkud),0,0], z=[...bod(r,odkud),1,0];
      const u=[...bod(l+pul*.045,odkud+.02,vyska),0,1], v=[...bod(r-pul*.045,odkud+.02,vyska),1,1];
      const m=bod(l,kam), n=bod(r,kam);
      hmota(x,z,v,u,2);
      vloz(x,u,m,1); vloz(z,v,n,1);
      hmota(u,v,n,m);
      zacatek=r;
    }
    plocha(zacatek,1,0,1);
  }
  svah(a,b,pocet);
  svah(e,c,d.styl>.68 ? pocet : 0);
}

export function sitStrechy(d) {
  if (ulozene.has(d)) return ulozene.get(d);
  const troj = [];
  function vloz(a,b,c,material) {
    const s = kriz(a,b,c);
    if (Math.abs(s)>1e-8) {
      const t=s<0 ? [a,b,c] : [b,a,c];
      if (material) t.material=material;
      troj.push(t);
    }
  }
  const profil = tvary[d.modelStrechy];
  if (d.modelStrechy==='vikyre') podkrovi(d,vloz);
  else if (d.osa!=null) valba(d,vloz);
  else if (profil) {
    const x=(d.x0+d.x1)/2, z=(d.z0+d.z1)/2;
    let rada=d.p.map(([u,v])=>[u,v,0]);
    for (const [r,h] of profil) {
      const vyssi=d.p.map(([u,v])=>[x+(u-x)*r, z+(v-z)*r, h*d.hreben]);
      for (let i=0, j=rada.length-1; i<rada.length; j=i++) {
        // U vysokých středoevropských věží přidáme na obvodu stylizované
        // fiály. Jejich základna vyplňuje právě jeden původní lichoběžník.
        if (d.fialy && i%2===0 && (r===.67 || r===.21)) {
          const prstenec=[rada[j],rada[i],vyssi[i],vyssi[j]];
          const a=(rada[j][0]+vyssi[i][0]+rada[i][0]+vyssi[j][0])*.25;
          const b=(rada[j][1]+vyssi[i][1]+rada[i][1]+vyssi[j][1])*.25;
          const vrchol=[a,b,d.hreben*(h+(r===.67 ? .315 : .16))];
          const sokl=prstenec.map(([u,v])=>[a+(u-a)*.64,b+(v-b)*.64,d.hreben*(h+.033)]);
          for (let k=0;k<4;k++) {
            const l=(k+1)%4;
            vloz(prstenec[k],prstenec[l],sokl[l]);
            vloz(prstenec[k],sokl[l],sokl[k]);
            vloz(sokl[k],sokl[l],vrchol);
          }
          continue;
        }
        vloz(rada[j],rada[i],vyssi[i]);
        vloz(rada[j],vyssi[i],vyssi[j]);
      }
      rada=vyssi;
    }
    const spicka=[x,z,d.hreben];
    for (let i=0,j=rada.length-1; i<rada.length; j=i++) vloz(rada[j],rada[i],spicka);
  } else hrebety(d,vloz);
  ulozene.set(d,troj);
  return troj;
}

export function vyskaStrechy(d,x,z) {
  const v=[x,z];
  for (const [a,b,c] of sitStrechy(d)) {
    const s=kriz(a,b,c), u=kriz(v,b,c)/s, t=kriz(a,v,c)/s;
    if (u>=-1e-7 && t>=-1e-7 && u+t<=1+1e-7) return u*a[2]+t*b[2]+(1-u-t)*c[2];
  }
  return 0;
}
