// Jednopodlažní sál na náměstí může mít za sebou vyšší domy a stromy.
// Pokud není vidět souvislý obrys proti nebi, hledáme nad opakovanými
// velkými otvory zlom, za nímž se ve více pohledech změní i barva pozadí.
import { promitni, jas, vzorek } from './foto-rovina.js?v=569592e4';

const stred=a=>a.sort((x,y)=>x-y)[a.length>>1];

function zlom(p,v,r){
  const k=p.a.k;
  const od=v.osy[0]-.35*v.roztec,doK=v.osy.at(-1)+.35*v.roztec;
  const vzorky=[];
  let x=-1;
  for(let i=0;i<42;i++){
    const q=promitni(p,od+(doK-od)*i/41,true);
    if(!q || Math.floor(q.u)===x || q.radek(6)-q.radek(7)<2.4)continue;
    x=Math.floor(q.u);
    vzorky.push(q);
  }
  if(vzorky.length<14)return;
  const d=k.detail;
  let nej;
  for(let h=Math.max(4,r.y+.5*r.vyska+.9);h<Math.min(11.5,r.y+5.9);h+=.1){
    const svetlo=[],barva=[],sirka=[];
    for(const a of vzorky){
      const index=y=>4*(Math.floor(a.u)+k.sirka*Math.floor(a.radek(y)));
      const l=index(h-.54),u=index(h+.54),t=index(h+1.38);
      if(!d[l+3] || !d[u+3] || !d[t+3] || d[l+1]<22)continue;
      svetlo.push(.37*d[u+1]+.63*d[t+1]-d[l+1]);
      barva.push(d[t+2]-d[t]-d[l+2]+d[l]);
      sirka.push(d[index(h+.28)+1]-d[index(h-.28)+1]);
    }
    if(svetlo.length<.8*vzorky.length)continue;
    const jas=stred(svetlo),ton=stred(barva),hrana=stred(sirka);
    if(jas<28 || ton<11 || hrana<14 || svetlo[Math.floor(.28*svetlo.length)]<9)continue;
    const cena=hrana+.24*jas+.27*ton;
    if(!nej || cena>nej.cena)nej={cena,k,h};
  }
  return nej;
}

export function konecSalu(s,v){
  if(v.rady.length!==1 || v.jistota<.54 || s.pohledy.length<3 ||
    s.b.rodicTyp || s.b.tvar && s.b.tvar!=='flat' || s.b.vyskaStrechy ||
    s.b.diry?.length || s.b.rsoPatra || s.b.kamen)return;
  const r=v.rady[0];
  if(r.pocet<4 || r.y<1.6 || r.y>4.8 || v.roztec*v.sirka<1.34 ||
    r.osy.at(-1)-r.osy[0]<Math.max(7,s.L*.33))return;
  const navrhy=s.pohledy.map(a=>zlom(a,v,r)).filter(Boolean);
  if(navrhy.length<3)return;
  const h=stred(navrhy.map(a=>a.h));
  const skupina=navrhy.filter(a=>Math.abs(a.h-h)<.79);
  if(skupina.length<3 || skupina.length<=s.pohledy.length*.5 ||
    !skupina.some(({k:a})=>skupina.some(({k:b})=>Math.hypot(a.x-b.x,a.z-b.z)>5)))return;
  const chyba=skupina.reduce((u,a)=>u+Math.abs(a.h-h),0)/skupina.length;
  const jistota=Math.min(.79,.45+.064*skupina.length-.14*chyba);
  return {h:Math.round(10*h)/10,jistota:Math.round(100*jistota)/100,rimsa:true,
    hrana:s.hrana,zdroje:skupina.map(a=>a.k.udaje.id).sort(),odchylka:Math.round(100*chyba)/100};
}

// Uprostřed vysokého prosklení může mezi dvěma tabulkami vést
// světlý příčník. Druhý pruh je možný pouze na stejných osách
// a se světlým ostěním doloženým alespoň ve dvou samostatných snímcích.
export function horniPas(s,v,h){
  if(v.rady.length!==1)return;
  const r=v.rady[0],od=r.y+.5*r.vyska+.23;
  const konec=Math.min(h-.55,r.y+2.86);
  if(konec-od<.68)return;
  const pasy=[];
  for(const x of r.osy){
    const hlasy=[];
    for(const a of s.pohledy){
      const k=a.a.k;
      if(!v.zdroje.includes(k.udaje.id))continue;
      const rezy=[-.5,0,.5].map(t=>promitni(a,x+t*v.roztec,true));
      if(rezy.some(q=>!q))continue;
      let n=0,nej=0,y0;
      for(let y=od;y<=konec;y+=.18){
        const [l,b,p]=rezy.map(q=>jas(vzorek(k,q.u,q.radek(y))));
        if(l && p && b && (l+p)*.5-b>15 && Math.min(l,p)-b>5)n++;
        else n=0;
        if(n>nej){nej=n;y0=y;}
      }
      if(nej>=4)hlasy.push({y:y0-.09*(nej-1),vyska:nej*.18});
    }
    if(hlasy.length>=2){
      const y=stred(hlasy.map(a=>a.y));
      if(hlasy.filter(a=>Math.abs(a.y-y)<.54).length>=2)
        pasy.push({x,y,vyska:stred(hlasy.map(a=>a.vyska))});
    }
  }
  if(pasy.length<3)return;
  const y=stred(pasy.map(a=>a.y));
  const osy=pasy.filter(a=>Math.abs(a.y-y)<.35).map(a=>a.x);
  const vyska=Math.min(2*(y-od),2*(h-y-.47),stred(pasy.map(a=>a.vyska)));
  if(osy.length>=3 && vyska>=.68)v.rady.push({y:Math.round(y*100)/100,
    vyska:Math.round(vyska*100)/100,osy,pocet:osy.length,nadsvetlik:true});
}
