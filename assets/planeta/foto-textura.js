// Stejný barevný práh pro řídké rohy, plošné shody i masky zeleně.
export function zeleny(r,g,b){
  return g>=19 && g-b>=Math.max(4,g*.053) && g-r>-.18*g &&
    2*g-r-b>Math.max(12,.122*g) && b<215;
}

// Podobný roh často patří sousednímu oknu. Části obrazce uvnitř
// téhož snímku označíme, pokud se v dosahu podél epipoláry opakují
// skoro stejné jasy. Stačí levný test po řádku pro svislé fasády.
export function opakovany(jas,o,w,krok=1){
  let s=0,s2=0;
  for(let j=-6;j<=6;j+=2)for(let i=-6;i<=6;i+=2){
    const v=jas[(o+j*w+i)*krok];s+=v;s2+=v*v;
  }
  const rozptyl=s2-s*s/49;
  if(rozptyl<49*8**2)return true;
  const x=o%w;
  for(let d=Math.max(7-x,-54);d<=Math.min(w-8-x,54);d++){
    if(Math.abs(d)<7)continue;
    if(Math.abs(jas[o*krok]-jas[(o+d)*krok])>42 || Math.abs(jas[(o+2*w)*krok]-jas[(o+d+2*w)*krok])>42)continue;
    let b=0,b2=0,ab=0;
    for(let j=-6;j<=6;j+=2)for(let i=-6;i<=6;i+=2){
      const p=o+j*w+i,v=jas[(p+d)*krok];
      b+=v;b2+=v*v;ab+=v*jas[p*krok];
    }
    if(ab-s*b/49>.97*Math.sqrt(rozptyl*(b2-b*b/49)) && Math.abs(b-s)<49*27)return true;
  }
  return false;
}
