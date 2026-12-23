// Jedna dávka všech rostlin v dílu by zahrnovala i desítky tisíc trsů
// daleko za obzorem trávy. Nízké patro má vlastní menší dlaždice.
// Po pohybu kamery se aktualizuje jen viditelnost již hotové geometrie.
export function rozdelPatra(les,kapradi,detail) {
  const patra=new Map();
  for(let i=0;i<les.length;i+=7) {
    let typ=les[i+5];
    const male=typ===2 || typ===5 || typ===7 || typ===20 || typ===21;
    const krok=male?64:128;
    const a=detail?Math.floor(les[i]/krok):0,b=detail?Math.floor(les[i+2]/krok):0;
    if(typ===5 && kapradi && les[i+6]<.42)typ=9;
    const id=typ*65536+a*128+b;
    let skupina=patra.get(id);
    if(!skupina) {
      skupina={typ,male,x:64*a+32,z:64*b+32,indexy:[]};
      patra.set(id,skupina);
    }
    skupina.indexy.push(i);
  }
  return patra.values();
}

// Posledních 46 metrů tvoří polovina úhlopříčky buňky. Celá síť
// se skryje až za hranicí plynulého prolnutí v materiálu.
export function dosahPatra(uroven) {return uroven===2?166:uroven===1?104:66;}

// Rozhoduje vzdálenost k nejbližšímu bodu dlaždice. Od jejího středu
// k rohu je o desítky metrů dál než k hraně. Dvanáct metrů navíc
// pokryje zaokrouhlení polohy chodce v obou osách na 16m síť.
export function podrobnyDil(x,z,px,pz,dil,uroven,byl) {
  const dx=Math.max(0,Math.abs((x+.5)*dil-16*Math.round(px/16))-dil*.5);
  const dz=Math.max(0,Math.abs((z+.5)*dil-16*Math.round(pz/16))-dil*.5);
  return dx*dx+dz*dz<=(dosahPatra(uroven)+12+(byl?25:0))**2;
}
