// Výběr plodiny je ilustrace, případné sady už určila mapa.
// Plochy jsou ve stejných souřadnicích jako brázdy ve stínovacím programu.
export function zahon(x,z,tropy) {
  const u=.932*x+.362*z, v=-.362*x+.932*z;
  const a=Math.floor(u/188), b=Math.floor(v/245);
  // Stejný celočíselný výpočet v povrchy.js určuje i šířku řádku.
  const k=((a*17+b*23+a*b*3)%11+11)%11;
  const pres=(k&1)===1, druh=k===1 || k===4 || k===9 ? 1 : !tropy && k>=7 ? 2 : 0;
  const s=druh===1?.71:.32, pruh=pres ? v : u, od=Math.round(pruh/s)*s-pruh;
  const kolej=Math.abs(Math.abs(((pruh+9)%18+18)%18-9)-.88);
  return {x:x+od*(pres?-.362:.932), z:z+od*(pres?.932:.362), druh, uhel:pres ? -.37-Math.PI/2 : -.37, kolej:kolej<.15};
}
