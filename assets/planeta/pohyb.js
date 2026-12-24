import { uvnitrTunelu } from './tunely.js?v=32f0e40e';
import { hloubkaVody } from './spad.js?v=32f0e40e';
import { povrchArealu } from './chodniky.js?v=32f0e40e';
import { prekazky } from './prekazky.js?v=32f0e40e';
import { kolizePamatek } from './pamatky.js?v=32f0e40e';
import { MEZ, povrch, indexBudov, omez } from './prostor.js?v=32f0e40e';
import { uMore } from './snih.js?v=32f0e40e';
import { POSTAVA, povrchCesty } from './meritko.js?v=32f0e40e';

// Fyzika nečeká na grafiku. Vysoká zeď nepřenese běžce na střechu.
// Voda vrací jetpack do visu, na suchu stačí spustit automatické klesání.
// Silný led na ní unese chodce i auto, tenký ne.
export function pohyb(data, start, smer, zprava, pocasi) {
  const teren = povrch(data), budova = indexBudov(data.domy);
  const areal=povrchArealu(data);
  const stavby = kolizePamatek(data.pamatky);
  const cesta = povrchCesty(data), hloubka = hloubkaVody(data);
  const slana = uMore(data);
  const naHladine = (x,z,h) => {
    if (h<=0) return true;
    if (!hloubka) return false;
    const d=hloubka(x,z);
    return d>0 && h<=teren(x,z)+d+.001;
  };
  const drzi = h => (h<=0 && slana ? pocasi?.led?.more : pocasi?.led?.jezera)>=1;
  const nadVodou = (x,z,h) => naHladine(x,z,h) && !drzi(h);
  const tunel=uvnitrTunelu(data.silnicniTunely);
  const nadHlavou=(x,z,y)=>{
    const t=tunel?.(x,z,y);
    if(t && y<t.strop && t.bok<0)return t.strop;
    return Math.min(budova.strop(x,z,y),cesta.most(x,z,y,1.81,true),stavby.strop(x,z,y));
  };
  const zem = (x, z, y = Infinity, vyska = 1.8) => {
    const h = teren(x,z);
    const t=tunel?.(x,z,y);
    if(t && y<t.strop && t.bok<0)return t.h;
    const d = hloubka?.(x,z);
    return Math.max(t?.vrch??-Infinity,d>0 ? h+d : h > 0 ? h + cesta(x,z) : 0, cesta.most(x,z,y,vyska),budova(x,z,y,vyska), stavby(x,z,y,vyska),areal(x,z));
  };
  zem.nadVodou=nadVodou;
  zem.zabradli=cesta.zabradli;
  const prekazka=prekazky(data).naraz;
  zem.naraz=tunel?(x,z,y,r=.265,odX,odZ)=>{
    const t=tunel(x,z,y,r);
    if(t && y<t.vrch-.07)return t.bok> -r;
    return prekazka(x,z,y,r,odX,odZ);
  }:prekazka;
  zem.strop=nadHlavou;
  // Na hradbách se začíná nahoře na ochozu, ne pod nimi.
  const vyskaStartu=Math.max(teren(...start),cesta.most(...start),data.start?.y ?? -Infinity);
  const p = { x: start[0], z: start[1], y: zem(...start, vyskaStartu), vy: 0, rychlost: 0,
    smer: smer * Math.PI / 180, sklon: -.075, leti: false, stoji: true, pristava: false, vyska: 0 };
  let vzlet = 0, predHranou = false, poucen = false;
  function zapni() {
    p.leti = true;
    p.stoji = p.pristava = false;
    vzlet = zem(p.x, p.z, p.y) + 10;
  }
  if (nadVodou(p.x,p.z,p.y)) { zapni(); p.y += 10; p.vyska = 10; }
  function jetpack() {
    if (!p.leti) zapni();
    else if (p.pristava) p.pristava = false;
    else if (nadVodou(p.x,p.z,zem(p.x, p.z, p.y))) zprava('Nad vodou zůstaň ve vzduchu. Přistaň na břehu.');
    else p.pristava = true;
  }
  function skok() {
    if (p.stoji) { p.vy = POSTAVA.odraz; p.stoji = false; }
  }
  function krok(dt, smerX, smerZ, stoupani, rychle) {
    if (!(dt > 0)) return;
    if (stoupani) { p.pristava = false; vzlet = -Infinity; }
    const rychlost = p.leti ? (rychle ? POSTAVA.rychlyLet : POSTAVA.let) : rychle ? POSTAVA.beh : POSTAVA.chuze;
    const k = rychlost / Math.max(1, Math.hypot(smerX, smerZ));
    const dx = (Math.cos(p.smer) * smerX + Math.sin(p.smer) * smerZ) * k;
    const dz = (Math.sin(p.smer) * smerX - Math.cos(p.smer) * smerZ) * k;
    const puvodniX = p.x, puvodniZ = p.z;
    // Maximálně 10 cm za podkrok při nejrychlejším letu.
    const n = Math.max(1, Math.ceil(dt * Math.max(100, 10 * rychlost))), t = dt / n;
    for (let i = 0; i < n; i++) {
      for (const osa of ['x', 'z']) {
        const d = (osa === 'x' ? dx : dz) * t;
        if (!d) continue;
        const cil = omez(p[osa] + d, -MEZ, MEZ);
        const x = osa === 'x' ? cil : p.x, z = osa === 'z' ? cil : p.z;
        if(zem.naraz(x,z,p.y,.265,p.x,p.z) || cesta.zabradli(x,z,p.y,p.x,p.z)) continue;
        const h = zem(x, z, p.y);
        const u=osa==='x'?Math.sign(d):0, v=osa==='z'?Math.sign(d):0;
        const pred = Math.max(budova(x+u*.28,z+v*.28,p.y),
          budova(x+u*.18-v*.18,z+v*.18+u*.18,p.y),budova(x+u*.18+v*.18,z+v*.18-u*.18,p.y));
        // Ke stěně památky blíž než na délku chodidla nejde, schody nevadí.
        if (stavby(x+u*.28,z+v*.28,p.y) > p.y + .9) continue;
        if ((pred > p.y + .16 && !(tunel?.(x,z,p.y)?.strop>p.y)) || h > p.y + (p.leti ? 1 : .24)) continue;
        if (Math.max(h,p.y) + 1.81 > nadHlavou(x,z,p.y)+1e-6) continue;
        if (!p.leti && nadVodou(x,z,h)) { zapni(); zprava('Jetpack tě nad vodou podrží.'); }
        p[osa] = cil;
      }
      const h = zem(p.x, p.z, p.y);
      const voda = nadVodou(p.x,p.z,h);
      // Led pod nohama může zmizet, třeba když hráč přepne zimu na léto.
      if (voda && !p.leti) { zapni(); zprava('Jetpack tě nad vodou podrží.'); }
      const strop = nadHlavou(p.x, p.z, p.y);
      if (p.leti) {
        if (p.pristava && voda) { p.pristava = false; zprava('K přistání potřebuješ souš.'); }
        const rychlostY = p.pristava ? -omez((p.y - h) * 2, 1.8, 24) : stoupani ? (rychle ? 54 : 21) * stoupani : omez((vzlet - p.y) * 3, 0, 13);
        p.vy += (rychlostY - p.vy) * (1 - Math.exp(-7 * t));
        if (p.y >= vzlet - .15) vzlet = -Infinity;
        p.y = Math.min(Math.max(600, h + 300), p.y + p.vy * t);
        if (!p.pristava && p.y < h + 1.4 && stoupani >= 0) p.y = h + 1.4;
        if (voda && p.y < h + 1.4) { p.y = h + 1.4; p.vy = 0; }
      } else {
        p.vy = Math.max(-13, p.vy - 9.81 * t);
        p.y += p.vy * t;
      }
      if (p.y + 1.81 > strop) {
        p.y = Math.max(h, strop - 1.81);
        p.vy = Math.min(0, p.vy);
        vzlet = -Infinity;
      }
      p.stoji = !voda && p.y <= h + (p.stoji ? .13 : 0);
      if (p.stoji) {
        p.y = h; p.vy = 0; p.leti = false; p.pristava = false;
        if (!poucen && naHladine(p.x,p.z,h)) {
          poucen = true;
          zprava('Voda je tu zamrzlá. Doma vstupuj na led jen s dospělým, který ví, že unese.');
        }
      }
      p.vyska = p.y - h;
    }
    const uKraje = !!(smerX || smerZ) && Math.max(Math.abs(p.x), Math.abs(p.z)) >= MEZ - 1;
    if (uKraje && !predHranou) zprava('Chvilku počkej, připravujeme další krajinu.');
    predHranou = uKraje;
    p.rychlost = Math.hypot(p.x - puvodniX, p.z - puvodniZ) / dt;
  }
  return { p, zem, strop: nadHlavou, krok, skok, jetpack, pokracuj() { vzlet = -Infinity; } };
}
