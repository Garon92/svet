// Neznámou výšku porovnáváme s jednotlivými srovnatelnými půdorysy,
// ne s jednotlivými články věží či odhady již vytvořenými hrou.
// Rozměry jsou v metrech. Buňky jen zrychlují výběr, výsledná váha
// klesá plynule podle skutečné vzdálenosti i přes hranice dlaždic.
const rodinne=new Set(['house','bungalow','semidetached_house','detached','villa','cabin','terrace']);
const byty=new Set(['apartments','flats','dormitory']);
const kancelare=new Set(['office','hotel','commercial']);
const haly=new Set(['warehouse','industrial','manufacture','hangar','supermarket','barn','stable']);
const instituce=new Set(['school','education','hospital','university','college','government','public']);
const doplnky=new Set(['garage','garages','hut','shed','carport','roof','outbuilding','kiosk','farm_auxiliary']);
const neurcene=new Set([undefined,'building','yes','residential']);
function skupina(b) {
  const t=b.typ;
  if(rodinne.has(t)) return 1;
  if(byty.has(t)) return 2;
  if(kancelare.has(t)) return 3;
  if(haly.has(t)) return 4;
  if(instituce.has(t)) return 5;
  if(neurcene.has(t) && b.subtype!=='religious') return 0;
  return -1;
}

export function vedlejsi(b) {
  return doplnky.has(b.typ);
}

// Neomezujeme výšky ze zdrojů. Tato mez platí jen pro odhad ze
// souhrnného rastru nebo celé čtvrti bez srovnatelných domů.
export function mezOdhadu(b,plocha,patro) {
  if(vedlejsi(b)) return 1;
  if(haly.has(b.typ)) return 5;
  if(rodinne.has(b.typ)) return 3;
  const sirka=Math.sqrt(plocha);
  return Math.min(24,Math.max(1,Math.round((sirka-3)*2.65/patro)));
}

// Rastr GHSL udává průměr celé stometrové buňky. Malý dům mezi velkými z něj vychází
// asi dvakrát vyšší, než je. Poměr k ploše půdorysu a odchylky zemí jsou nastavené podle
// 48 měst, kde OpenStreetMap u domů uvádí patra nebo výšku (docs/planeta-zdroje.md).
const krajRastru={AUS:.7,BGR:1.3,CAN:.9,CHN:.65,ITA:1.2,NPL:1.9,NZL:.8,RUS:.7,TUR:1.35,TWN:1.15};
export const pomerRastru=(m2,stat)=>Math.max(.3,Math.min(1.15,.62*(Math.max(m2,1)/150)**.24))*(krajRastru[stat] || 1);

const bunka=100;
const index=(x,z,k)=>(x*128+z)*64+k;
const clamp=(a,b,c)=>Math.max(b,Math.min(c,a));
const median=a=>a.sort((u,v)=>u-v)[a.length>>1];

function tvar(b,m2) {
  let obvod=0,dx=0,dz=0,d=0;
  for(let i=0,j=b.p.length-1;i<b.p.length;j=i++) {
    const x=b.p[i][0]-b.p[j][0],z=b.p[i][1]-b.p[j][1];
    const v=x*x+z*z;
    obvod+=Math.sqrt(v);
    if(v>d) { dx=x; dz=z; d=v; }
  }
  if(!d || 4*m2/obvod<3.6) return;
  // U natočených obdélníků je obvod vůči ploše stejný. Směr hlavní
  // hrany je periodický po 90°, takže můžeme porovnávat i kolmé boky.
  const a=(dx*dx-dz*dz)/d, c=2*dx*dz/d;
  return {kompakt:4*Math.sqrt(m2)/obvod,u:a*a-c*c,v:2*a*c};
}

function vhodny(b,m2) {
  return m2>=35 && m2<=7500 && !b.spodek && !b.min_height && !b.kamen &&
    !b.greenhouse && !b.rodic && !b.rodicTyp && !b.dilOMT && !b.okraj &&
    !b.zvoniceVez && !b.zvoniceLod && !b.schody;
}

function kvantil(a,w,q) {
  let zbyva=w*q;
  for(const t of a) {
    zbyva-=t.w;
    if(zbyva<=0) return t.h;
  }
  return a.at(-1).h;
}

// Referenční údaje vzniknou jednou před stavbou prvního modelu.
// Vztah počtu podlaží a metrů kalibrujeme jen z explicitních dvojic.
export function porovnani() {
  const sit=new Map(), podlazi=new Map();
  const pouzite=new Set();
  let pocet=0;
  function pridej(b,x,z,m2) {
    if(!vhodny(b,m2) || b.dmp || b.openBuildings || b.fotoVyska) return;
    const primo=b.mereni || b.zdroj==='vyska' || b.vyskaOSM>0;
    const vyska=b.vyskaOSM || b.h;
    const h=vyska>=2.4 && vyska<=240 && (primo || vyska!==5) ? vyska : 0;
    if(!h && !(b.levels>=1 && b.levels<=65)) return;
    const typ=skupina(b);
    if(typ<0) return;
    const t=tvar(b,m2);
    if(!t) return;
    // Zdvojené půdorysy na hranici dlaždic nemají být několika hlasy.
    const bod=Math.round(x*10)*100000+Math.round(z*10);
    if(pouzite.has(bod)) return;
    pouzite.add(bod);
    if(primo && h && b.levels>=3 && b.levels<=50 && (!b.tvar || b.tvar==='flat' || b.vyskaStrechy)) {
      const krok=(h-(b.vyskaStrechy || 0))/b.levels;
      if(krok>=2.55 && krok<=4.6) {
        if(!podlazi.has(typ)) podlazi.set(typ,[]);
        podlazi.get(typ).push(krok);
      }
    }
    const log=Math.log2(m2), k=index(Math.floor(x/bunka),Math.floor(z/bunka),Math.floor(log));
    if(!sit.has(k)) sit.set(k,[]);
    sit.get(k).push({x,z,log,typ,t,h,b,priorita:primo ? 1.4 : b.levels ? 1.12 : .84});
    pocet++;
    return true;
  }

  const patra=new Map();
  function patro(b,zaklad) {
    const typ=skupina(b);
    if(!patra.has(typ)) {
      const a=podlazi.get(typ);
      let h=0;
      if(a?.length>=8) {
        const m=median(a);
        if(a[Math.floor(.75*a.length)]-a[Math.floor(.25*a.length)]<=.75)
          h=clamp(m,2.7,4.2);
      }
      patra.set(typ,h);
    }
    return patra.get(typ) || zaklad;
  }

  // Jeden pixel GHS může obsahovat nízký dům i přilehlou výškovou
  // stavbu. Sledujeme proto poměr známých výšek k rastru odděleně
  // pro různě velké půdorysy, kategorie staveb a úrovně zástavby.
  const hlavicka=(typ,log,h)=>typ*1024+Math.floor(log)*32+Math.floor(1.5*Math.log2(h));
  const pomery=new Map();
  let vrstva;
  function opravRastr(b,m2,h,rastr,pomer=()=>1) {
    if(pocet<24 || !rastr || !(h>=3)) return h;
    const typ=skupina(b);
    if(typ<0) return h;
    if(vrstva!==rastr) {
      vrstva=rastr;
      pomery.clear();
      const soubory=new Map();
      for(const seznam of sit.values()) for(const d of seznam) {
        if(!d.h) continue;
        const z=rastr(d.x,d.z)*pomer(2**d.log);
        if(!(z>=3)) continue;
        const k=hlavicka(d.typ,d.log,z);
        if(!soubory.has(k)) soubory.set(k,{hodnoty:[],bloky:new Set()});
        const s=soubory.get(k);
        s.hodnoty.push(d.h/z);
        s.bloky.add(Math.floor(d.x/bunka)*128+Math.floor(d.z/bunka));
      }
      for(const [k,s] of soubory) {
        const a=s.hodnoty,n=a.length;
        if(n<18 || s.bloky.size<5) continue;
        const m=median(a),q1=a[n>>2],q3=a[Math.floor(.75*n)];
        // Zásah vyžaduje soustavnou odchylku v témže směru. I při
        // zřetelné shodě upravíme jen část rozdílu, nejvýš o 35 %.
        if((q1>1.05 || q3<.95) && q3-q1<.82*m) pomery.set(k,clamp(1+.58*(m-1),.65,1.35));
      }
    }
    return h*(pomery.get(hlavicka(typ,Math.log2(m2),h)) || 1);
  }

  function odhad(b,x,z,m2,krok) {
    if(!sit.size || !vhodny(b,m2)) return;
    const typ=skupina(b);
    if(typ<0) return;
    const t=tvar(b,m2);
    if(!t) return;
    const log=Math.log2(m2),k=Math.floor(log),i=Math.floor(x/bunka),j=Math.floor(z/bunka);
    const vyber=[];
    // Dva prstence, devět nejlepších shod. Uprostřed velmi husté
    // zástavby je zbytečné procházet všechny vzdálenější bloky.
    for(let r=1;r<=2;r++) {
      for(let u=i-r;u<=i+r;u++) for(let v=j-r;v<=j+r;v++) {
        if(r===2 && Math.abs(i-u)<2 && Math.abs(j-v)<2) continue;
        for(let l=k-1;l<=k+1;l++) {
          const hodnoty=sit.get(index(u,v,l));
          if(!hodnoty) continue;
          for(const s of hodnoty) {
            const dx=x-s.x,dz=z-s.z,d2=dx*dx+dz*dz;
            if(d2<4 || d2>40000 || s.b===b || s.b.id!=null && s.b.id===b.id) continue;
            if(typ!==s.typ && (typ && s.typ || typ>=4 || s.typ>=4)) continue;
            const a=Math.abs(s.log-log),c=Math.abs(s.t.kompakt-t.kompakt);
            if(a>1 || c>.23 || !!s.b.diry?.length!==!!b.diry?.length) continue;
            if(b.tvar && s.b.tvar && (b.tvar==='flat')!==(s.b.tvar==='flat')) continue;
            const funkce=typ===s.typ ? typ ? 1.6 : 1 : .53;
            const smer=1-.19*(1-s.t.u*t.u-s.t.v*t.v);
            const w=funkce*s.priorita*smer/((1+d2/4300)*(1+4*a*a+45*c*c));
            if(w<.054 || vyber.length===9 && vyber[8].w>w) continue;
            const h=s.h || krok*s.b.levels;
            let n=vyber.length;
            while(n && (vyber[n-1].w<w || vyber[n-1].w===w && vyber[n-1].h>h)) {
              vyber[n]=vyber[n-1]; n--;
            }
            vyber[n]={w,h,patra:!s.h,s};
            if(vyber.length>9) vyber.pop();
          }
        }
      }
      if(vyber.length===9 && vyber[8].w>.18) break;
    }
    if(vyber.length<3) return;
    const suma=vyber.reduce((w,s)=>w+s.w,0);
    if(suma<.55 || vyber[0].w>.63*suma) return;
    const dolozene=vyber.filter(d=>d.s.priorita>1).length;
    if(!dolozene && vyber.length<5) return;
    vyber.sort((a,b)=>a.h-b.h);
    const m=kvantil(vyber,suma,.5);
    // Odlehlý mrakodrap ani nízká přístavba nesmějí stáhnout výšku
    // celé ulice. Pokud se skupina rozpadá na dva shluky, ustoupíme.
    let vahy=0,vysky=0,patra=0,n=0;
    for(const s of vyber) {
      if(Math.abs(s.h-m)>Math.max(3.2,.36*m)) continue;
      vahy+=s.w;
      vysky+=s.w*s.h;
      if(s.patra) patra+=s.w;
      n++;
    }
    if(n<3 || vahy<.56*suma) return;
    const h=.55*m+.45*vysky/vahy;
    if(typ===1 && h>14 || typ===4 && h>27 || h>Math.min(155,3.8*Math.sqrt(m2))) return;
    return {h,n,dolozene,zeZdi:patra>vahy*.5};
  }
  return {pridej,patro,odhad,opravRastr};
}
