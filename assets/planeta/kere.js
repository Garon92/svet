// Keře a živé ploty ve městech, v parcích a na zahradách. Mapa korun CHMv2 zná po metru
// i nízkou zeleň. Část jejích nízkých hodnot ale leží na střechách a autech, proto musí
// souhlasit i letecký snímek a místo nesmí být dům ani okraj vysoké koruny.
// Kde podrobná mapa není, vysadíme jen záhony u zdí obytných domů. To je odhad.
import { DIL, generator, losBodu, omez } from './prostor.js?v=423d6fd3';
import { zelen } from './puda.js?v=423d6fd3';
import { vlaha } from './mapa-travy.js?v=423d6fd3';

export const STALEZELENY=20, OPADAVY=21;
// Síť musí beze zbytku pokrýt vzdálenost sousedních světů, 1024 m.
const KROK=1.28, DOSAH=3*DIL, NEJVIC=1900;
const kolem=[[1,0],[.71,.71],[0,1],[-.71,.71],[-1,0],[-.71,-.71],[0,-1],[.71,-.71]];

const uZdi=[[0,0],[.8,0],[-.8,0],[0,.8],[0,-.8]];

const svetlost=c=>c==null ? 128 : (c>>16)*.3+(c>>8&255)*.59+(c&255)*.11;

// Jak velké tu bývají divoké keře proti těm v mírném pásu a kolik jich je. V tundře
// roste vrba i bříza po kotníky, na poušti jen nízké polokeře. Odhad podle podnebí.
export function vzrustKeru({pas,podnebi}={}) {
  const v=vlaha(podnebi);
  if(pas==='tundra') return {vyska:.16+.42*omez(((podnebi?.cervenec ?? 8)-4)/9,0,1),podil:1};
  if(v<.2) return {vyska:.42+1.4*omez(v-.03,0,.17),podil:.08+4.6*omez(v-.03,0,.17)};
  return {vyska:1,podil:1};
}

// Vrátí mapu dílů, v každém po pěti číslech: x, z, výška, druh, odstín.
export function najdiKere(data,{strecha,teren,klic,profil={}}) {
  const ker=data.nizkaZelen, orto=data.orto;
  if(!ker) return;
  const mista=[], zelene=[];
  // Nad hranicí lesa a na skalní stěně zná mapa korun i balvany a hrany. Na suché zemi
  // má navíc zlatý písek stejný poměr barev jako suchá tráva, tam věříme jen zelené.
  const mezVysky=(profil.hranice ?? Infinity)-(data.waterLevel || 0), such=vlaha(profil.podnebi)<.35;
  const {vyska:vzrust}=vzrustKeru(profil);
  const N=Math.round(DOSAH/KROK), [posunI,posunJ]=(data.posunSveta||[0,0]).map(v=>Math.round(v/KROK));
  for(let j=-N;j<N;j++) for(let i=-N;i<N;i++) {
    const x=(i+.5)*KROK, z=(j+.5)*KROK, v=ker(x,z);
    if(!(v>=1 && v<=3)) continue;
    // Okraj koruny vysokého stromu má také tři metry. Vysoko je ale celá jedna strana,
    // keře se smějí koruny dotknout nejvýš z jednoho směru.
    let vysoko=0, vedle=0;
    for(const [a,b] of kolem) {
      if(ker(x+2.6*a,z+2.6*b)>4) vysoko++;
      if(ker(x+1.3*a,z+1.3*b)>=1) vedle++;
    }
    if(vysoko>1 || vedle<2) continue;
    const h=teren(x,z);
    if(h>mezVysky || Math.hypot(teren(x+2,z)-teren(x-2,z),teren(x,z+2)-teren(x,z-2))>2.8) continue;
    if(h<.2 || uZdi.some(([a,b])=>strecha(x+a,z+b)>h+.5)) continue;
    let g, c;
    if(orto) for(const [a,b] of [[0,0],[1.5,0],[-1.5,0],[0,1.5],[0,-1.5]]) {
      const o=orto(x+a,z+b), s=such && o!=null && (o>>8&255)<=(o>>16) ? 0 : zelen(o);
      if(s!=null && !(s<=g)) { g=s; c=o; }
    }
    mista.push([x,z,v,g,c,vedle,i+posunI,j+posunJ]);
    if(g!=null) zelene.push(g);
  }
  // Některé snímky vznikly brzy na jaře, bez listí. Ty o zeleni nic neřeknou. V horkém pásu
  // listí neopadá: co tam na snímku není zelené, bývá zídka, stan nebo hromada písku.
  zelene.sort((a,b)=>a-b);
  const plati=zelene.length>40 && (Math.abs(data.origin[1])<32 || zelene[Math.floor(zelene.length*.6)]>.42);
  const dily=new Map();
  let pocet=0;
  for(const [x,z,v,g,c,vedle,i,j] of mista) {
    const nahoda=losBodu(i,j,1), u=losBodu(i,j,2), w=losBodu(i,j,3);
    if(plati && !(g>.42)) continue;
    // Husté místo nepotřebuje keř v každém poli sítě, úzký živý plot ano.
    if(nahoda>(vedle>6 ? .55 : .97)) continue;
    const id=klic(Math.floor(x/DIL),Math.floor(z/DIL));
    if(!dily.has(id)) dily.set(id,[]);
    const d=dily.get(id);
    if(d.length>=5*NEJVIC) continue;
    const tmavy=omez((118-svetlost(c))/70,0,1);
    d.push(x+(u-.5)*.8,z+(w-.5)*.8,(v===1 ? .75+.5*u : v===2 ? 1.45+.75*u : 2.15+.8*u)*(profil.pas==='tundra' ? vzrust : 1),
      w<.22+.5*tmavy ? STALEZELENY : OPADAVY,omez(.75-.55*tmavy+.4*(losBodu(i,j,4)-.5),0,1));
    pocet++;
  }
  if(data.meta) data.meta.kere=pocet;
  return dily;
}

// Záhony u domů, kde podrobná mapa korun chybí. Skupiny po délce zdi, mimo vchody.
export function zahonyUDomu(domy,{ker,teren,volno}) {
  const v=[];
  for(const d of domy) {
    if(!(d.bytovy || d.rodinny || d.stit) || d.zed || d.clanek || d.podchod || d.prodejna || d.vyska<2.6 || v.length>=5*600) continue;
    const sx=(d.x0+d.x1)/2, sz=(d.z0+d.z1)/2;
    if(ker?.(sx,sz)!=null || ker?.(d.x1+4,sz)!=null) continue;
    const rng=generator(['zahon',d.styl]), p=d.p;
    let o=0;
    for(let i=0,j=p.length-1;i<p.length;j=i++) o+=(p[j][0]*p[i][1]-p[i][0]*p[j][1]);
    const smer=Math.sign(o) || 1, stale=rng()<.45;
    for(let i=0;i<p.length;i++) {
      const [x,z]=p[i], [a,b]=p[(i+1)%p.length], l=Math.hypot(a-x,b-z);
      if(l<4.5 || rng()>.5) continue;
      const ux=(a-x)/l, uz=(b-z)/l, nx=uz*smer, nz=-ux*smer, vchody=(d.vchody || []).filter(q=>q.i===i);
      for(let s=.9+2.5*rng();s<l-.9;) {
        const konec=Math.min(l-.8,s+1.5+6*rng()), vyska=.7+.8*rng();
        for(;s<konec;s+=.95+.35*rng()) {
          if(vchody.some(q=>Math.abs(q.s-s)<1.9)) continue;
          const k=1.05+.35*rng(), X=x+ux*s+nx*k, Z=z+uz*s+nz*k;
          if(volno(X,Z)) v.push(X,Z,vyska*(.85+.3*rng()),stale ? STALEZELENY : OPADAVY,rng());
        }
        s+=2.5+9*rng();
      }
    }
  }
  return v;
}
