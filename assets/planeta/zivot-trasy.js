// Jedna ulice může v mapě končit na hraně dlaždice nebo uprostřed
// křižovatky. Pro pohyb spojíme pouze odpovídající konce jejích os.
// Původní polylinie (i fyzika, dlažba a mosty v mapě) se nemění.
import { generator, omez } from './prostor.js?v=ef895bd4';

const klic=(x,z)=>Math.floor(x)*65536+Math.floor(z);
function konec(silnice,i) {
  const {p}=silnice, k=i ? p.length-1 : 0;
  const [x,z]=p[k];
  for(let j=1;j<p.length;j++) {
    const [a,b]=p[k+(i ? -j : j)], len=Math.hypot(x-a,z-b);
    if(len>.05) return {silnice,i,x,z,dx:(x-a)/len,dz:(z-b)/len};
  }
}

function souhlas(a,b) {
  const u=a.silnice, v=b.silnice;
  if(u===v || !!u.bezPesich!==!!v.bezPesich || u.trida!==v.trida ||
    u.podtrida!==v.podtrida || Math.abs(u.w-v.w)>.05 ||
    (a.x-b.x)**2+(a.z-b.z)**2>.42**2) return false;
  const tam=(u.jednosmerka||0)*(a.i ? 1 : -1);
  const odtud=(v.jednosmerka||0)*(b.i ? -1 : 1);
  return tam===odtud;
}

function spoj(casti) {
  const puvod=casti[0].silnice, p=[], vysky=[], zebry={};
  let prechod=false, most=false;
  for(const {silnice:u,i:obracene} of casti) {
    const k=obracene ? u.p.length-1 : 0;
    if(!p.length) p.push(u.p[k]);
    for(let n=1;n<u.p.length;n++) {
      const i=obracene ? k-n+1 : n;
      if(u.zebry?.[i]) {
        const [x,z]=u.p[i], [a,b]=u.p[i-1];
        const d=Math.hypot(x-a,z-b);
        zebry[p.length]=obracene ? u.zebry[i].map(t=>d-t) : u.zebry[i];
        prechod=true;
      }
      if(u.most) { vysky[p.length]=true; most=true; }
      p.push(u.p[obracene ? i-1 : i]);
    }
  }
  return {...puvod,p,most,usekyMostu:most ? vysky : undefined,
    jednosmerka:(puvod.jednosmerka||0)*(casti[0].i ? -1 : 1),zebry:prechod ? zebry : undefined};
}

export function spojTrasy(trasy) {
  const uzly=new Map(), konce=new Map();
  for(const u of trasy) {
    if(!u.trida || u.zakaz || u.p.length<2) continue;
    const kraj=[konec(u,0),konec(u,1)];
    if(!kraj[0] || !kraj[1]) continue;
    konce.set(u,kraj);
    for(const k of kraj) {
      const id=klic(k.x,k.z);
      if(!uzly.has(id)) uzly.set(id,[]);
      uzly.get(id).push(k);
    }
  }
  // Při vidlici vezmeme jen jednoznačnou návaznost v obou směrech.
  for(const kraj of konce.values()) for(const k of kraj) {
    let prvni=.815, druhy=0;
    for(let x=-1;x<=1;x++) for(let z=-1;z<=1;z++) {
      const skupina=uzly.get(klic(k.x+x,k.z+z));
      if(!skupina) continue;
      for(const b of skupina) {
        if(!souhlas(k,b)) continue;
        const smer=-(k.dx*b.dx+k.dz*b.dz);
        if(smer>prvni) { druhy=k.soused ? prvni : 0; prvni=smer; k.soused=b; }
        else druhy=Math.max(druhy,smer);
      }
    }
    if(druhy>prvni-.065) k.soused=null;
  }
  const vysledek=[], hotovo=new Set();
  for(const u of trasy) {
    if(hotovo.has(u)) continue;
    const dvojice=konce.get(u);
    if(!dvojice) { vysledek.push(u); continue; }
    hotovo.add(u);
    const casti=[dvojice[0]];
    for(const kraj of dvojice) {
      let konec=kraj;
      while(casti.length<32 && konec.soused?.soused===konec) {
        const dalsi=konec.soused;
        if(hotovo.has(dalsi.silnice)) break;
        hotovo.add(dalsi.silnice);
        konec=konce.get(dalsi.silnice)[1-dalsi.i];
        if(kraj.i) casti.push(dalsi);
        else casti.unshift(konec);
      }
    }
    vysledek.push(casti.length>1 ? spoj(casti) : u);
  }
  return vysledek;
}

// Cesta k přechodu vede nejprve po chodníku, pokračuje přes snížené
// obruby a na druhé straně znovu po chodníku. Souřadnice zebra pochází
// ze stejného segmentu jako pruhy na asfaltu, nikoli z rastru terénu.
export function presUlici(data,usek,lide,cesta,teren,budova,intenzita) {
  const {p,zebry,w,zakaz,bezPesich}=usek;
  if(!zebry || zakaz || bezPesich) return;
  for(const i of Object.keys(zebry).map(Number)) {
    const [a,b]=p[i-1], [c,d]=p[i], delka=Math.hypot(c-a,d-b);
    if(delka<5) continue;
    const dx=(c-a)/delka, dz=(d-b)/delka;
    for(const r of zebry[i]) {
      const x=a+dx*r, z=b+dz*r, okraj=w*.5+.84;
      const odkud=r>delka-r ? -1 : 1, usec=odkud<0 ? r : delka-r;
      const rng=generator([data.origin,'zebra',x,z]), ruch=intenzita(x,z);
      const od=rng()<.5 ? 1 : -1;
      const bod=(t,strana)=>[x+dx*t*odkud-dz*okraj*strana,z+dz*t*odkud+dx*okraj*strana];
      function volno(x,z) {
        const y=teren(x,z);
        return y>.05 && budova(x,z,y)<=y;
      }
      if(!volno(...bod(0,1)) || !volno(...bod(0,-1))) continue;
      function chodnik(strana) {
        let t=0;
        const cil=Math.min(usec-1.6,8+21*rng());
        while(t+1<=cil && volno(...bod(t+1,strana))) t++;
        return t;
      }
      const vlevo=chodnik(od), vpravo=chodnik(-od);
      if(Math.min(vlevo,vpravo)<2) continue;
      const trasa=cesta([bod(vlevo,od),bod(0,od),bod(0,-od),bod(vpravo,-od)],0,true);
      trasa.prechod={x,z,dx,dz,od,okraj};
      trasa.pauza=1.84+2*rng();
      trasa.vozovka=true;
      const druh=rng(), typ=druh<.52 ? 'cesta' : druh<.75 ? 'vylet' : 'nakup';
      const rychlost=1.21+.32*rng();
      // První výskyt u chodníku nechá čas rozhlédnout se a zabrzdit.
      const k=rng()<.5 ? 0 : 1, n=k ? vpravo : vlevo;
      const start=.5*(k+rng()*n/(trasa.delka+rychlost*trasa.pauza));
      lide.push({trasa,typ,rychlost,velikost:.91+.14*rng(),barva:rng(),
        start,rozvrh:rng()*(.56+.48*(1-ruch))});
    }
  }
}

// Cestující dojde po chodníku k označníku nebo k lavičce a chvíli vyčká.
export function kZastavce(p,lide,cesta,teren,budova,rng,dlazba) {
  const {x,z,a,b,okraj}=p;
  if(!p.chodnik || a==null || !p.misto || okraj<.21) return;
  const k=omez(.68-okraj,-.38,.35);
  const od=3.45;
  let d=od;
  for(const cil=13+12*rng();d<cil;d++) {
    const u=x+a*(d+1)-b*k, v=z+b*(d+1)+a*k, y=teren(u,v);
    if(y<.1 || dlazba(u,v)<.05 || budova(u,v,y)>y || Math.abs(y-teren(u-a,v-b))>.27) break;
  }
  if(d<9) return;
  const trasa=cesta([[x+a*d-b*k,z+b*d+a*k],[x+a*od-b*k,z+b*od+a*k]],0,true);
  trasa.pauza=4.2+5.9*rng();
  trasa.vozovka=true;
  lide.push({ typ:'cesta', trasa, rychlost:1.26+.2*rng(), rozvrh:rng(), barva:rng(),
    velikost:.94+.11*rng(), start:rng() });
}

// Uprostřed řeky obvykle nejsou žádné domy. O ruchu na široké pěší
// lávce proto rozhodují také obě předmostí. Fotograf stojí čelem z mostu.
export function vyhlidky(trasa,lide,cesta,dlazba,budova,ruch,rng) {
  const {p,w,s,delka,usekyMostu}=trasa;
  for(let d=6+14*rng();d<delka-4;d+=17+28*rng()) {
    let i=1;
    while(i<s.length-1 && s[i]<d) i++;
    if(usekyMostu && !usekyMostu[i] || s[i]-s[i-1]<.04 || rng()>.48+.67*ruch) continue;
    const [a,b]=p[i-1],len=s[i]-s[i-1];
    const dx=(p[i][0]-a)/len, dz=(p[i][1]-b)/len;
    const x=a+dx*(d-s[i-1]), z=b+dz*(d-s[i-1]);
    const strana=rng()<.5 ? 1 : -1;
    const rozvrh=.18+.69*rng();
    function pridej(typ,u,k,kam,ven) {
      const bok=strana*(w/2-k);
      const px=x+dx*u-dz*bok, pz=z+dz*u+dx*bok;
      const y=dlazba.most(px,pz);
      if(!Number.isFinite(y) || budova(px,pz,y)>y) return;
      const cil=[px+kam*dx-ven*strana*dz,pz+kam*dz+ven*strana*dx];
      const trasa=cesta([[px,pz],cil],0,true);
      trasa.most=trasa.vozovka=true;
      lide.push({trasa,typ,start:0,rychlost:0,velikost:.89+.15*rng(),barva:rng(),rozvrh});
    }
    if(rng()<.48) {
      pridej('foto',0,.86,rng()-.5,1);
      if(rng()<.61) pridej('vylet',1.09,.66,-.42,1);
    } else {
      pridej('rozhovor',-.71,.79,1,-.38);
      pridej('rozhovor',.71,.89,-1,-.31);
      if(rng()<.59) pridej('rozhovor',0,1.81,.06,1);
    }
  }
}
