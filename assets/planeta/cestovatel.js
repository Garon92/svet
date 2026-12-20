import { POSTAVA, KYCLE } from './meritko.js?v=439cb937';
// Vlastní model cestovatele. Chodidla v počátku, pohled k −Z, rozměry v metrech.
// Volba z „Můj cestovatel“ určuje barvu výstroje a doplňky přilby.
const BARVY = {
  '🧒': 0xff7629, '👧': 0xe84e86, '👦': 0x277ccc, '🧑‍🚀': 0x4089ff, '🦊': 0xf96923,
  '🐻': 0x99512e, '🐼': 0x263957, '🦁': 0xf4a11b, '🐸': 0x58bb48, '🦄': 0xbd71fb,
  '🐧': 0x31538a, '🚀': 0xf0423a, '🤠': 0xb96c36, '🧙': 0x754ad8, '🦸': 0xea3546,
  '🧑‍✈️': 0x2460ad, '🐲': 0x00a28a, '👑': 0xffb610,
};

// Jedna síť se společným materiálem pro všechny díly. Každý vrchol patří
// jediné kosti, takže se při pohybu neprohýbají pevné části výstroje.
function stavebnice(T) {
  const kosti = [], body = [], smery = [], barvy = [], vazby = [], vahy = [], index = [];
  function kloub(rodic, x, y, z) {
    const k = new T.Bone();
    k.position.set(x, y, z);
    rodic?.add(k);
    kosti.push(k);
    return k;
  }

  // Superelipsoid. Mocnina 1 vytvoří kouli, menší hodnoty zakulacený kvádr.
  const moc = (x, e) => Math.sign(x) * Math.abs(x) ** e;
  function dil(k, barva, x, y, z, a, b, c, e = 1, naklon = 0, n = 12) {
    const zac = k.getWorldPosition(new T.Vector3()).add(new T.Vector3(x, y, z));
    const q = new T.Quaternion().setFromEuler(new T.Euler(0, 0, naklon));
    const v = new T.Vector3(), rgb = new T.Color(barva);
    const prvni = body.length / 3, kost = kosti.indexOf(k), m = n / 2;
    for (let j = 0; j <= m; j++) {
      const t = Math.PI * (j / m - .5);
      for (let i = 0; i < n; i++) {
        const u = 2 * Math.PI * i / n;
        const sx = Math.cos(t) * Math.cos(u), sy = Math.sin(t), sz = Math.cos(t) * Math.sin(u);
        v.set(a * moc(sx, e), b * moc(sy, e), c * moc(sz, e)).applyQuaternion(q).add(zac);
        body.push(v.x, v.y, v.z);
        v.set(moc(sx, 2 - e) / a, moc(sy, 2 - e) / b, moc(sz, 2 - e) / c).normalize().applyQuaternion(q);
        smery.push(v.x, v.y, v.z);
        const svetlo = .84 + .16 * v.y;
        barvy.push(rgb.r * svetlo, rgb.g * svetlo, rgb.b * svetlo);
        vazby.push(kost, 0, 0, 0);
        vahy.push(1, 0, 0, 0);
        if (j === m) continue;
        const p = prvni + j * n + i, r = prvni + j * n + (i + 1) % n;
        if (j > 0) index.push(p, p + n, r);
        if (j < m - 1) index.push(r, p + n, r + n);
      }
    }
  }

  function spoj() {
    const g = new T.BufferGeometry();
    g.setIndex(index);
    g.setAttribute('position', new T.Float32BufferAttribute(body, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(smery, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(barvy, 3));
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(vazby, 4));
    g.setAttribute('skinWeight', new T.Float32BufferAttribute(vahy, 4));
    const sit = new T.SkinnedMesh(g, new T.MeshPhongMaterial({ vertexColors: true, shininess: 28 }));
    sit.add(kosti[0]);
    sit.bind(new T.Skeleton(kosti));
    sit.castShadow = true;
    sit.frustumCulled = false; // v třetí osobě je přímo před kamerou
    return sit;
  }
  return { kloub, dil, spoj };
}

// Světelná jádra a modré obálky obou proudů v jednom průhledném průchodu.
function plameny(T) {
  const xyz = [], rgba = [], index = [];
  for (const strana of [-1, 1]) {
    for (const jadro of [false, true]) {
      const r = jadro ? .044 : .078;
      for (let j = 0; j <= 4; j++) {
        const t = j / 4, polomer = r * (1 - t ** 1.65), delka = t * (jadro ? .54 : 1);
        for (let i = 0; i < 12; i++) {
          const u = i * Math.PI / 6;
          const p = xyz.length / 3, q = i === 11 ? p - 11 : p + 1;
          xyz.push(strana * (.219 + .06 * delka) + polomer * Math.cos(u), -delka, polomer * Math.sin(u));
          if (jadro) rgba.push(1, 1, .95, 1 - t * t);
          else rgba.push(.03, .89 - .62 * t, 1, .88 * (1 - t));
          if (j < 4) index.push(p, q, p + 12, q, q + 12, p + 12);
        }
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setIndex(index);
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(rgba, 4));
  return new T.Mesh(g, new T.MeshBasicMaterial({
    vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false,
  }));
}

export function vytvorCestovatele(T, ikona = '🧒') {
  const { kloub, dil, spoj } = stavebnice(T);
  const lak = BARVY[ikona] || BARVY['🧒'], bila = 0xfff9e9, kov = 0x668298, tmava = 0x172b43;
  const modra = 0x175e82, sklo = 0x082b46, azur = 0x51f9ff, zlata = 0xffc333;
  const boky = kloub(null, 0, KYCLE, 0);
  const trup = kloub(boky, 0, POSTAVA.trup, 0);
  const hlava = kloub(trup, 0, POSTAVA.krk, 0);
  const sal = kloub(trup, -.168, .485, .12);
  dil(boky, tmava, 0, .009, 0, .207, .115, .142, .65);
  dil(trup, bila, 0, .25, 0, .222, .269, .15, .65);
  dil(trup, tmava, 0, .04, 0, .221, .043, .162, .46);
  dil(trup, kov, 0, .041, -.16, .055, .036, .01, .4);
  dil(trup, modra, 0, .3, -.144, .081, .058, .017, .45);
  dil(trup, azur, 0, .31, -.162, .045, .009, .004, .4);
  dil(trup, lak, 0, .494, 0, .223, .079, .201, .7);
  dil(sal, lak, -.17, -.043, .025, .181, .052, .025, .64, .22);
  dil(sal, lak, -.181, .014, .016, .2, .061, .031, .58, -.13);
  dil(sal, zlata, -.315, .031, .016, .015, .062, .032, .5, -.13);

  // Přilba s pruhem, zaobleným hledím, odleskem a usměvavou tváří.
  dil(hlava, bila, 0, .233, 0, .305, .28, .281, .83, 0, 28);
  dil(hlava, lak, 0, .234, 0, .061, .283, .285, .57, 0, 24);
  dil(hlava, tmava, 0, .233, -.166, .287, .184, .151, .72, 0, 24);
  dil(hlava, sklo, 0, .235, -.193, .268, .164, .14, .72, 0, 24);
  dil(hlava, 0x68a1ac, .117, .346, -.303, .048, .012, .008, .78, -.21);
  dil(hlava, tmava, 0, .151, .271, .115, .033, .018, .5);
  for (const s of [-1, 1]) {
    dil(hlava, azur, s * .086, .24, -.33, .021, .04, .01, .75);
    dil(hlava, azur, s * .02, .172, -.327, .024, .007, .01, .8, s * .3);
    dil(hlava, azur, s * .031, .151, .29, .022, .007, .004, .45);
    dil(hlava, tmava, s * .289, .211, 0, .05, .127, .127, .76);
    dil(hlava, lak, s * .319, .211, 0, .039, .107, .107, .84);
    dil(hlava, bila, s * .354, .211, 0, .012, .057, .057, .92);
    if (['🐻', '🐼', '🦁', '🐸', '🦊', '🐲', '🦄'].includes(ikona)) {
      const spic = ['🦊', '🐲', '🦄'].includes(ikona);
      dil(hlava, lak, .203 * s, .448, 0, .087, spic ? .121 : .085, .064, spic ? 1.4 : 1, -s * .5);
    }
  }
  if (ikona === '🦄' || ikona === '👑') dil(hlava, zlata, 0, .51, -.085, .06, .146, .063, 1.45);

  // Kompas na krytu jetpacku, dva motory a pohyblivé končetiny.
  dil(trup, tmava, 0, .252, .196, .186, .223, .091, .4);
  dil(trup, lak, 0, .241, .264, .151, .191, .059, .45);
  dil(trup, tmava, 0, .273, .325, .102, .102, .014);
  dil(trup, azur, 0, .273, .338, .082, .082, .007);
  dil(trup, modra, 0, .273, .344, .067, .067, .006);
  dil(trup, bila, .009, .299, .352, .023, .039, .004, 1.55, -.34);
  dil(trup, zlata, -.009, .247, .352, .023, .039, .004, 1.55, -.34);
  for (let i = -1; i <= 1; i++) dil(trup, tmava, .047 * i, .121, .322, .013, .021, .006, .45);
  const strany = [-1, 1].map((s) => {
    const x = .219 * s;
    dil(trup, tmava, .145 * s, .251, -.125, .032, .212, .032, .53, -.08 * s);
    dil(trup, lak, x, .37, .246, .086, .128, .088, .75);
    dil(trup, bila, x, .26, .246, .092, .137, .094, .57);
    dil(trup, tmava, x, .112, .246, .084, .065, .086, .56);
    dil(trup, lak, x, .146, .246, .094, .031, .096, .52);
    dil(trup, kov, x, .041, .246, .093, .045, .095, .52);
    dil(trup, azur, x, .008, .246, .085, .021, .087, .55);

    const paze = kloub(trup, .24 * s, .408, 0);
    const loket = kloub(paze, 0, -.255, 0);
    dil(paze, bila, 0, -.153, 0, .087, .125, .091, .79);
    dil(paze, lak, 0, -.025, 0, .096, .104, .1, .73);
    dil(loket, tmava, 0, -.014, 0, .075, .075, .077);
    dil(loket, bila, 0, -.112, 0, .083, .102, .089, .68);
    dil(loket, lak, 0, -.183, 0, .085, .037, .09, .54);
    dil(loket, tmava, 0, -.263, 0, .075, .094, .086, .71);
    dil(loket, tmava, -.051 * s, -.25, -.06, .035, .051, .043);

    const stehno = kloub(boky, .118 * s, 0, 0);
    const koleno = kloub(stehno, 0, -POSTAVA.stehno, 0);
    const kotnik = kloub(koleno, 0, -POSTAVA.holen, 0);
    dil(stehno, modra, 0, -.17, 0, .097, .226, .112, .71);
    dil(koleno, tmava, 0, -.023, 0, .092, .107, .101);
    dil(koleno, bila, 0, -.007, -.072, .077, .081, .049, .73);
    dil(koleno, bila, 0, -.203, 0, .09, .157, .1, .64);
    dil(koleno, lak, 0, -.151, 0, .095, .035, .103, .56);
    dil(kotnik, tmava, 0, -.045, -.041, .103, .091, .15, .58);
    dil(kotnik, lak, 0, -.051, -.114, .1, .064, .092, .54);
    dil(kotnik, kov, 0, -.12, -.046, .105, .02, .161, .41);
    dil(kotnik, lak, 0, -.035, .105, .034, .024, .006, .45);
    return { s, paze, loket, stehno, koleno, kotnik };
  });
  const model = spoj();
  hlava.scale.set(.69, POSTAVA.prilba, .74);
  const proud = plameny(T);
  trup.add(proud);
  proud.position.set(0, .01, .246);
  proud.visible = false;

  let cas = 0, faze = 0, chuze = 0, beh = 0, let_ = 0, skok = 0;
  // Rychlosti v m/s, čas v sekundách. Plynulé přechody i při změně směru ve vzduchu.
  function krok(dt, rychlost, leti, naZemi, vy = 0, smer = 1) {
    if (!Number.isFinite(rychlost)) rychlost = 0;
    cas += dt;
    const k = 1 - Math.exp(-15 * dt);
    const rychle = Math.min(1, rychlost / 18);
    chuze += ((naZemi && !leti ? Math.min(1, rychlost / 1.3) : 0) - chuze) * k;
    beh += (Math.min(1, Math.max(0, (rychlost - 1.55) / (POSTAVA.beh - 1.55))) - beh) * k;
    let_ += (Number(leti) - let_) * k;
    skok += (Number(!naZemi && !leti) - skok) * k;
    // Jeden cyklus tvoří dva kroky. Frekvence se řídí ujetou dráhou,
    // délka kroku roste od pomalé chůze k běhu.
    const delka = .73 + .36 * beh;
    if (naZemi && !leti) faze += dt * smer * Math.PI * rychlost / delka;
    const krok_ = Math.sin(faze), dech = Math.sin(cas * 2.8);
    const naklon = chuze * (.055 + .19 * beh) + let_ * (.08 + rychle * .65);
    // Při chůzi je podrážka stojné nohy celou dobu na zemi.
    const uhel = chuze * Math.asin(krok_ * (.53 + .22 * beh));
    boky.position.y = POSTAVA.chodidlo + (POSTAVA.stehno + POSTAVA.holen) * Math.cos(uhel) + .022 * dech * let_;
    boky.rotation.y = .14 * krok_ * chuze;
    trup.position.y = POSTAVA.trup + .006 * dech;
    trup.rotation.set(-naklon, -2 * boky.rotation.y, .025 * krok_ * chuze);
    hlava.rotation.set(.78 * naklon + .025 * dech, boky.rotation.y + .09 * Math.sin(cas * 1.27) * (1 - chuze), 0);
    sal.rotation.set(0, .12 + .45 * let_ + .1 * Math.sin(cas * 8), .39 - .51 * let_ + .09 * Math.sin(cas * 9));
    for (const { s, paze, loket, stehno, koleno, kotnik } of strany) {
      const swing = s * krok_ * chuze;
      const zvednuti = Math.max(0, s * smer * Math.cos(faze)) ** 2 * chuze;
      const ohyb = zvednuti * (.79 + .65 * beh) + .52 * skok + let_ * (.44 + .16 * s);
      stehno.rotation.x = s * uhel + .49 * ohyb + skok * (.29 + .27 * s) - naklon * let_;
      koleno.rotation.x = -ohyb;
      kotnik.rotation.x = -s * uhel + .25 * ohyb - .4 * let_;
      paze.rotation.x = -swing * (.42 + .37 * beh) - .19 - beh * .23 - .28 * let_;
      paze.rotation.z = s * (.115 + .02 * dech + .66 * let_ + .91 * skok);
      loket.rotation.x = .33 + .74 * beh * chuze + .22 * skok + .19 * let_;
    }
    proud.visible = let_ > .025;
    proud.scale.y = let_ * (.59 + .45 * rychle + Math.min(.38, Math.max(-.21, vy * .025)) + .065 * Math.sin(cas * 29));
  }
  function dispose() {
    model.removeFromParent();
    model.skeleton.dispose();
    model.material.dispose();
    model.geometry.dispose();
    proud.material.dispose();
    proud.geometry.dispose();
  }
  krok(0, 0, false, true);
  return { model, krok, dispose };
}
