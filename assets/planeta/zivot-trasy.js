// Jedna ulice může v mapě končit na hraně dlaždice nebo uprostřed
// křižovatky. Pro pohyb spojíme pouze odpovídající konce jejích os.
// Původní polylinie (i fyzika, dlažba a mosty v mapě) se nemění.
import { generator, omez, klicMista } from './prostor.js?v=0e2abc97';
import { jizdniPas } from './rady-aut.js?v=0e2abc97';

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
    u.podtrida!==v.podtrida || Math.abs(u.w-v.w)>(u.trida==='path' ? .05 : 4) ||
    (a.x-b.x)**2+(a.z-b.z)**2>.42**2) return false;
  const tam=(u.jednosmerka||0)*(a.i ? 1 : -1);
  const odtud=(v.jednosmerka||0)*(b.i ? -1 : 1);
  return tam===odtud;
}

// Ulice si nese číslo podle svých mapových čar. Po spojení vyhraje nejmenší z nich, takže
// i ulice useknutá okrajem jiného výřezu dostane skoro vždy totéž a s ním stejná auta i lidi.
const losUlice=u=>generator(['ulice',u.id,...(u.kotva || u.p[0])])();
function spoj(casti) {
  const puvod=casti[0].silnice, p=[], vysky=[], zebry={}, kraje={}, sirky=[], pasy=[];
  let prechod=false, most=false;
  for(const {silnice:u,i:obracene} of casti) {
    const k=obracene ? u.p.length-1 : 0, [volno,posun]=jizdniPas(u), pas=[volno,obracene ? -posun : posun];
    if(!p.length) p.push(u.p[k]);
    for(let n=1;n<u.p.length;n++) {
      const i=obracene ? k-n+1 : n;
      sirky[p.length]=u.w; pasy[p.length]=pas;
      if(u.kraje?.[i]) kraje[p.length]=obracene ? [...u.kraje[i]].reverse() : u.kraje[i];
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
  return {...puvod,los:Math.min(...casti.map(k=>losUlice(k.silnice))),p,most,kraje:Object.keys(kraje).length ? kraje : undefined,sirky,pasy,
    usekyMostu:most ? vysky : undefined,
    jednosmerka:(puvod.jednosmerka||0)*(casti[0].i ? -1 : 1),zebry:prechod ? zebry : undefined};
}

export function spojTrasy(vsechny) {
  // Záporná šířka chodníku znamená, že se chodí po vozovce u zdi.
  const trasy=vsechny.map(t=>t.odZdi ? {...t,kraje:t.p.map(()=>[-1.2,-1.2])} : t);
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
    if(!dvojice) { vysledek.push({...u,los:losUlice(u)}); continue; }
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
    if(casti.length<2) { vysledek.push({...u,los:losUlice(u)}); continue; }
    // Směr spojené ulice nesmí záviset na tom, který její kus přišel z mapy první.
    const cil=konce.get(casti.at(-1).silnice)[1-casti.at(-1).i], dx=cil.x-casti[0].x;
    if(dx<0 || !dx && cil.z<casti[0].z) casti.reverse().forEach((k,i,a)=>{ a[i]=konce.get(k.silnice)[1-k.i]; });
    vysledek.push(spoj(casti));
  }
  return vysledek;
}

// Volný pás pro jízdu podél celé ulice. Kde se navazující kusy liší šířkou nebo řadou stojících aut,
// přejede vůz do nového pásu plynule. Krátká spojka na křižovatce ho nevychýlí.
export function pasUlice(usek,s) {
  const [volno,posun]=jizdniPas(usek), {pasy}=usek;
  if(!pasy) return {volno,posun,nejuz:volno};
  const body=[];
  let nejdelsi=0, hlavni=[volno,posun];
  for(let od=1,i=2;i<=s.length;i++) {
    if(i<s.length && pasy[i]===pasy[od]) continue;
    const a=s[od-1], b=s[i-1], l=b-a, pas=pasy[od];
    if(l>nejdelsi) { nejdelsi=l; hlavni=pas; }
    if(l>18) body.push([a+Math.min(6,l/2),...pas],[b-Math.min(6,l/2),...pas]);
    od=i;
  }
  if(body.length<3) return {volno:hlavni[0],posun:hlavni[1],nejuz:hlavni[0]};
  return {volno:hlavni[0],posun:hlavni[1],nejuz:Math.min(...body.map(b=>b[1])),body};
}
// Půlka vozovky a šířka chodníku v místě chodce. Na rozhraní dvou kusů ulice se krátce prolnou,
// aby neuskočil, a z nich vyjde pás od osy, kterého se drží i jeho doprovod a pes.
const pulka=(t,i)=>(t.sirky?.[i] ?? t.w)/2, chodnik=(t,i,k)=>t.kraje?.[i]?.[k] ?? 1.53;
export function pasChodce(trasa,i,d,strana,o) {
  const {s}=trasa, k=strana>0 ? 1 : 0, a=s[i-1], b=s[i], r=Math.min(1.6,(b-a)/2);
  const j=d-a<r ? i-1 : b-d<r ? i+1 : 0;
  let pul=pulka(trasa,i), kraj=chodnik(trasa,i,k);
  if(j>0 && j<s.length && r>0) {
    const u=.5-.5*(j<i ? d-a : b-d)/r;
    pul+=(pulka(trasa,j)-pul)*u; kraj+=(chodnik(trasa,j,k)-kraj)*u;
  }
  const meze=o.meze ||= [0,0];
  meze[0]=kraj<0 ? pul+kraj-.1 : pul+.2;
  meze[1]=kraj<0 ? pul-.28 : pul+Math.max(.5,kraj);
  // Na širokém chodníku si každý najde své místo mezi obrubníkem a domy.
  return pul+(kraj<1.7 ? kraj/2 : .85+.82*o.barva*(kraj-1.7));
}
export function vPasu({volno,posun,body},d,ven) {
  ven[0]=volno; ven[1]=posun;
  if(!body) return ven;
  let i=1;
  while(i<body.length-1 && body[i][0]<d) i++;
  const [a,u,x]=body[i-1], [b,v,y]=body[i], t=omez((d-a)/(b-a || 1),0,1);
  ven[0]=u+(v-u)*t; ven[1]=x+(y-x)*t;
  return ven;
}

// Cesta k přechodu vede nejprve po chodníku, pokračuje přes snížené
// obruby a na druhé straně znovu po chodníku. Souřadnice zebra pochází
// ze stejného segmentu jako pruhy na asfaltu, nikoli z rastru terénu.
export function presUlici(data,usek,lide,cesta,teren,budova,intenzita) {
  const {p,zebry,zakaz,bezPesich}=usek;
  if(!zebry || zakaz || bezPesich) return;
  for(const i of Object.keys(zebry).map(Number)) {
    const [a,b]=p[i-1], [c,d]=p[i], delka=Math.hypot(c-a,d-b), w=usek.sirky?.[i] ?? usek.w;
    if(delka<5) continue;
    const dx=(c-a)/delka, dz=(d-b)/delka;
    for(const r of zebry[i]) {
      const x=a+dx*r, z=b+dz*r, okraj=w*.5+.84;
      const odkud=r>delka-r ? -1 : 1, usec=odkud<0 ? r : delka-r;
      const rng=generator(['zebra',klicMista(data,x,z)]), ruch=intenzita(x,z);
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
  lide.push({ typ:'cestujici', trasa, rychlost:1.16+.2*rng(), rozvrh:rng(), barva:rng(),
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

// Z mapy neznáme počet jízd k jednotlivým domům. Simulujeme průjezd
// jen mezi uzly silniční sítě. Vjezd na dvůr ani pokračování po pěšině
// neudělají ze slepé obytné uličky průjezdnou. Oříznutí na okraji
// mapového výřezu naopak nepovažujeme za skutečný konec silnice.
export function prujezdnost(trasy,okraj=1100) {
  const bunky=new Map(),index=x=>Math.floor(x/24);
  const vedlejsi=t=>t==='minor'||t==='service'||t==='living_street'||t==='residential'||t==='track';
  const prijezd=u=>u.trida==='service'||u.trida==='track'||['driveway','parking_aisle','alley'].includes(u.podtrida);
  const prujezd=u=>!u.zakaz&&!u.koleje&&!prijezd(u)&&u.w>=3 &&
    !['rail','path','pedestrian','busway'].includes(u.trida) &&
    !['footway','steps','pedestrian','cycleway'].includes(u.podtrida);
  for(const u of trasy) {
    if(!prujezd(u)) continue;
    for(let i=1;i<u.p.length;i++) {
      const [x,z]=u.p[i-1],[a,b]=u.p[i],dx=a-x,dz=b-z,d=dx*dx+dz*dz;
      if(d<.01) continue;
      const s={u,x,z,dx,dz,d,most:!!(u.usekyMostu ? u.usekyMostu[i] : u.most)};
      for(let j=index(Math.min(x,a)-1.2);j<=index(Math.max(x,a)+1.2);j++)
        for(let l=index(Math.min(z,b)-1.2);l<=index(Math.max(z,b)+1.2);l++) {
          const k=j*65536+l;
          if(!bunky.has(k)) bunky.set(k,[]);
          bunky.get(k).push(s);
        }
    }
  }
  function spojeno(u,i) {
    const [x,z]=u.p[i];
    if(Math.max(Math.abs(x),Math.abs(z))>=okraj) return true;
    const most=!!(u.usekyMostu ? u.usekyMostu[i||1] : u.most);
    const okoli=bunky.get(index(x)*65536+index(z));
    if(!okoli) return false;
    for(const s of okoli) {
      if(s.u===u) continue;
      const a=x-s.x,b=z-s.z;
      const t=omez((a*s.dx+b*s.dz)/s.d,0,1);
      // Most smí navazovat na běžnou silnici jen na skutečném uzlu.
      if(most!==s.most && Math.min(t,1-t)**2*s.d>1.44) continue;
      if((a-t*s.dx)**2+(b-t*s.dz)**2<1.44) return true;
    }
    return false;
  }
  return function prujezdnyUsek(u,trasa) {
    if(u.podtrida==='parking_aisle'||u.podtrida==='driveway') return 0;
    if(!vedlejsi(u.trida)) return 1;
    const konec=u.p.length-1;
    let a=0,b=konec;
    while(a<konec && !spojeno(u,a)) a++;
    while(b>a && !spojeno(u,b)) b--;
    if(b<=a || trasa.s[b]-trasa.s[a]<36) return 0;
    // Jen pohyb aut. Chodec, stojící auta či zastávka mohou být i za posledním uzlem.
    trasa.odUzlu=trasa.s[a];
    trasa.poUzel=trasa.s[b];
    return prijezd(u) ? .135 : u.trida==='living_street' ? .31 : .78;
  };
}

// Ulice bez chodníku nemůže vést chodce středem vozovky. Pěší trasy
// rozdělíme v místě, kde se mění přístupná strana. Samostatnou pěšinu
// z mapy máme v seznamu cest zvlášť, nevytváříme ji na kraji pruhu podruhé.
export function poChodniku(usek,trasa,cesta,pridej) {
  if(!usek.kraje || !trasa.silnice) { pridej(false);return; }
  let od=0,strany=-1;
  for(let i=1;i<=usek.p.length;i++) {
    const okraj=usek.kraje[i];
    const dalsi=!okraj ? 3 : Number(Math.abs(okraj[0])>.4)+2*Number(Math.abs(okraj[1])>.4);
    if(strany===dalsi && i<usek.p.length) continue;
    if(strany>0 && trasa.s[i-1]-trasa.s[od]>13) {
      const o=cesta(trasa.p.slice(od,i),trasa.w);
      o.sirky=trasa.sirky?.slice(od,i);
      o.kraje=Array.from({length:i-od},(_,k)=>usek.kraje[od+k]);
      if(trasa.usekyMostu) o.usekyMostu=trasa.usekyMostu.slice(od,i);
      o.silnice=true;
      o.most=trasa.most;
      o.trida=trasa.trida;
      o.jednosmerka=trasa.jednosmerka;
      pridej(false,o,strany===3 ? 0:strany===1 ? -1:1);
    }
    od=i-1; strany=dalsi;
  }
}
