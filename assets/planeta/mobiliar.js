// Body jsou z mapy, rozměry a orientace vůči nejbližší ulici jsou odhad.
// Drobné předměty sdílejí síť s domy, nepotřebují vlastní materiál ani kolize.
export function mobiliar({ x, z, druh }, y, cesty, bod, barva) {
  let a = 1, b = 0, nej = 24 * 24;
  for (const r of cesty || []) {
    const t = Math.max(0, Math.min(1, ((x-r.x)*r.dx + (z-r.z)*r.dz) / r.len ** 2));
    const d = (r.x+t*r.dx-x)**2 + (r.z+t*r.dz-z)**2;
    if (d >= nej || (druh === 'bus' && r.w < 3)) continue;
    nej = d; a = r.dx / r.len; b = r.dz / r.len;
  }
  function v(u, h, k, c, typ = -1, uv = 0) {
    bod(x+a*u-b*k, y+h, z+b*u+a*k, c, typ, uv);
  }
  const kov = barva(0x42484b), svetly = barva(0x899498), bily = barva(0xfaf2d7);
  function plast(r0, h0, r1, h1, c, n = 6) {
    const krok = 2 * Math.PI / n;
    function bod(i, r, h) { v(Math.cos(krok*i)*r, h, Math.sin(krok*i)*r, c); }
    for (let i=0; i<n; i++) {
      bod(i,r0,h0); bod(i,r1,h1); bod(i+1,r0,h0);
      if (r1) { bod(i+1,r0,h0); bod(i,r1,h1); bod(i+1,r1,h1); }
    }
  }
  if (druh === 'bollard') {
    plast(.097,-.09,.071,.69,kov);
    plast(.071,.69,.071,.766,bily);
    plast(.071,.766,.071,.82,kov);
    plast(.071,.82,0,.849,kov);
  } else if (druh === 'waste_basket') {
    plast(.16,-.09,.16,.22,kov);
    plast(.211,.22,.249,.728,barva(0x436d60));
    plast(.249,.728,.252,.764,svetly);
    plast(.252,.764,.26,.826,barva(0x36554d));
    plast(.276,.826,.276,.906,kov);
    plast(.276,.906,.201,.906,svetly);
    plast(.201,.906,0,.81,barva(0x0e1719));
  } else if (druh === 'bicycle_parking') {
    // Tři rámy z ohnuté trubky s čtvercovým průřezem.
    const profil = [[-.438,-.14],[-.438,.87],[.438,.87],[.438,-.14]];
    for (const u of [-.65,0,.65]) {
      function roh(i, j) {
        const [k,h] = profil[i];
        const strana = j === 1 || j === 2 ? .027 : -.027;
        v(u+(j>1 ? .027 : -.027), h+strana, k+Math.sign(k)*strana, svetly);
      }
      for (let i=0; i<3; i++) for (let j=0; j<4; j++) {
        const l = (j+1)%4;
        roh(i,j); roh(i+1,j); roh(i,l);
        roh(i,l); roh(i+1,j); roh(i+1,l);
      }
    }
  } else if (druh === 'bus') {
    plast(.064,-.09,.045,2.77,svetly,5);
    function deska(sirka, spodek, vrsek, c, typ) {
      function roh(i,j) {
        v(.06*strana, j ? vrsek : spodek, sirka*i, c, typ+.25*i, j);
      }
      let strana;
      for (strana of [-1,1]) {
        roh(-1,0); roh(-1,1); roh(1,1);
        roh(1,1); roh(1,0); roh(-1,0);
        const k = strana * sirka;
        v(-.06,spodek,k,kov); v(-.06,vrsek,k,kov); v(.06,vrsek,k,kov);
        v(.06,vrsek,k,kov); v(.06,spodek,k,kov); v(-.06,spodek,k,kov);
      }
    }
    deska(.303,2.17,2.78,barva(0x165ca2),-15);
    deska(.19,1.08,1.69,bily,-16);
  }
}
