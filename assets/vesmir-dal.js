// Vesmír za Sluneční soustavou: nejbližší hvězdy, hvězdy noční oblohy, Mléčná dráha a další galaxie.
// Všechno leží na jedné mapě ve světelných letech: Slunce v počátku, každý objekt ve skutečné vzdálenosti
// a ve směru podle galaktické délky (střed Galaxie je nahoře, pohled od severního pólu Galaxie). Hvězdy
// a galaxie jsou nakreslené větší, než by byly, ať jsou vidět; vzdálenosti jsou skutečné.

const RAD = Math.PI / 180;
// Severní galaktický pól a délka severního nebeského pólu (J2000).
const A_NGP = 192.85948 * RAD;
const D_NGP = 27.12825 * RAD;
const L_NCP = 122.93192 * RAD;

export function galaktickaDelka(ra, dec) {
  const a = ra * RAD;
  const d = dec * RAD;
  const l = L_NCP - Math.atan2(Math.cos(d) * Math.sin(a - A_NGP), Math.sin(d) * Math.cos(D_NGP) - Math.cos(d) * Math.sin(D_NGP) * Math.cos(a - A_NGP));
  return (((l / RAD) % 360) + 360) % 360;
}

// Poloha na mapě (světelné roky): střed Galaxie (délka 0°) nahoře, délka 90° vlevo.
export function naMapu(ra, dec, ly) {
  const l = galaktickaDelka(ra, dec) * RAD;
  return { x: -ly * Math.sin(l), y: -ly * Math.cos(l) };
}

export const STRED_GALAXIE = { x: 0, y: -26_000 };
const GALAXIE_LY_PX = 108.7; // obrázek assets/planety/galaxie.webp: 1024 px, střed obrázku = střed Galaxie
const GALAXIE_PX = 1024;
export const R_MIN = 5; // nejbližší pohled: 5 světelných let od středu obrazovky k okraji
export const R_MAX = 7e7;

// Stupně cesty od Země do vesmíru (ukazatel „kde jsem“). R = polovina kratší strany obrazovky ve světelných letech.
export const STUPNE = [
  { id: 'zeme', ikona: '🌍', kratce: 'Země', nazev: 'Země' },
  { id: 'mesic', ikona: '🌙', kratce: 'Měsíc', nazev: 'Země a Měsíc', text: 'Země a Měsíc. Měsíc je od Země 384 tisíc kilometrů – světlo tu cestu uletí za jednu a čtvrt sekundy. Oddal se a uvidíš celou Sluneční soustavu.' },
  { id: 'soustava', ikona: '🪐', kratce: 'Planety', nazev: 'Sluneční soustava', text: 'Sluneční soustava: Slunce a osm planet. Planety stojí tam, kde opravdu jsou, a obíhají zrychleně. Světlo ze Slunce letí k Zemi 8 minut, k Neptunu 4 hodiny. Přibliž se k planetě a přistaneš na ní, oddal se a uvidíš další hvězdy.' },
  { id: 'blizke', ikona: '✨', kratce: 'Blízké hvězdy', nazev: 'Nejbližší hvězdy', R: 14, x: 0, y: 0, text: 'Slunce je taky hvězda – ostatní hvězdy jsou jen mnohem dál. Jejich vzdálenost se měří ve světelných letech: kolik let k nám letí jejich světlo. Z nejbližší hvězdy letí přes 4 roky, přitom ze Slunce jen 8 minut.' },
  { id: 'hvezdy', ikona: '⭐', kratce: 'Hvězdy', nazev: 'Hvězdy noční oblohy', R: 1500, x: 0, y: 0, text: 'Skoro všechny hvězdy, které v noci uvidíš, jsou tady kolem Slunce – desítky až tisíce světelných let daleko. Jsou tu i hvězdokupy a mlhoviny, oblaka plynu, ve kterých se rodí nové hvězdy.' },
  { id: 'galaxie', ikona: '🌌', kratce: 'Mléčná dráha', nazev: 'Mléčná dráha – naše Galaxie', R: 62_000, x: 0, y: -26_000, text: 'Mléčná dráha je naše Galaxie: obří vír asi 200 miliard hvězd. Slunce je jedna z nich, na kraji jednoho ramene. Přes celou Galaxii letí světlo 100 tisíc let. Uprostřed je obří černá díra.' },
  { id: 'skupina', ikona: '🌀', kratce: 'Galaxie', nazev: 'Sousední galaxie', R: 1.8e6, x: -1.0e6, y: 0.9e6, text: 'Kolem Mléčné dráhy obíhají menší galaxie – Magellanova mračna. Nejbližší velká galaxie je Andromeda: světlo z ní k nám letí 2,5 milionu let. Za několik miliard let se s Mléčnou dráhou možná srazí – vědci si tím ale nejsou jistí.' },
  { id: 'vesmir', ikona: '🌠', kratce: 'Vesmír', nazev: 'Daleké galaxie', R: 4e7, x: 1.5e7, y: -2e6, text: 'Galaxií je ve vesmíru víc než stovky miliard a ve velkých galaxiích jsou miliardy hvězd. Tyhle patří k těm nejbližším – i tak k nám jejich světlo letí desítky milionů let. Klepni na galaxii a podívej se na ni dalekohledem.' },
];

const PORADI = ['blizke', 'hvezdy', 'galaxie', 'skupina', 'vesmir'];
const podleVzdalenosti = (ly) => (ly < 70 ? 0 : ly < 9000 ? 1 : ly < 400_000 ? 2 : ly < 9e6 ? 3 : 4);
// Stupeň podle toho, jak velký kus vesmíru je vidět (R) a jak daleko od Slunce se kamera dívá (u Andromedy
// jsou to „sousední galaxie“, i když je přiblížená na celou obrazovku).
export function stupenPodleR(R, kde = 0) {
  return PORADI[Math.max(podleVzdalenosti(R), podleVzdalenosti(kde))];
}

// Barvy hvězd podle teploty (spektrální třída): modrobílé horké, žluté jako Slunce, červené chladné.
const BARVY = { B: '#a8bfff', A: '#e2eaff', F: '#fff4e0', G: '#ffe6a0', K: '#ffc283', M: '#ff9466' };

// o = jméno v data/obloha.json (odtud povídání a poloha pro dalekohled), ostatní mají vlastní popis.
// vel = poloměr značky v px, prumer = skutečný průměr (světelné roky), stupen = kde se ukáže mezi tipy.
export const OBJEKTY = [
  { id: 'proxima', n: 'Proxima', o: 'Proxima Centauri', ra: 217.4289, dec: -62.6795, ly: 4.24, druh: 'hvezda', typ: 'M', vel: 2.3, stupen: 'blizke', planety: 2 },
  { id: 'alfacen', n: 'Alfa Kentauri', o: 'Alfa Kentauri', ra: 219.9021, dec: -60.834, ly: 4.37, druh: 'hvezda', typ: 'G', vel: 3.6, stupen: 'blizke' },
  { id: 'barnard', n: 'Barnardova hvězda', ra: 269.4521, dec: 4.6934, ly: 5.96, druh: 'hvezda', typ: 'M', vel: 2.2, stupen: 'blizke',
    popis: 'Malý chladný červený trpaslík. Ze všech hvězd se po obloze posouvá nejrychleji – o šířku Měsíce v úplňku za 180 let. Bez dalekohledu ho neuvidíš.' },
  { id: 'wolf', n: 'Wolf 359', ra: 164.1217, dec: 7.0147, ly: 7.86, druh: 'hvezda', typ: 'M', vel: 2.1, stupen: 'blizke',
    popis: 'Jedna z nejbližších hvězd – malý a slabý červený trpaslík. Svítí tak málo, že ho uvidíš jen velkým dalekohledem.' },
  { id: 'sirius', n: 'Sirius', o: 'Sirius', ra: 101.2871, dec: -16.7161, ly: 8.6, druh: 'hvezda', typ: 'A', vel: 4.4, stupen: 'blizke' },
  { id: 'epseri', n: 'Epsilon Eridani', ra: 53.2327, dec: -9.4583, ly: 10.5, druh: 'hvezda', typ: 'K', vel: 2.9, stupen: 'blizke',
    popis: 'Mladší a o něco menší hvězda než Slunce. Obíhá ji planeta podobná Jupiteru a kolem ní je prachový disk.', planety: 1 },
  { id: 'procyon', n: 'Procyon', o: 'Procyon', ra: 114.8255, dec: 5.225, ly: 11.46, druh: 'hvezda', typ: 'F', vel: 3.6, stupen: 'blizke' },
  { id: 'cyg61', n: '61 Cygni', ra: 316.7246, dec: 38.7494, ly: 11.4, druh: 'hvezda', typ: 'K', vel: 2.7, stupen: 'blizke',
    popis: 'Dvojice oranžových hvězd v Labuti. Byla to vůbec první hvězda, u které lidé změřili, jak je daleko – v roce 1838.' },
  { id: 'tauceti', n: 'Tau Ceti', ra: 26.017, dec: -15.9375, ly: 11.9, druh: 'hvezda', typ: 'G', vel: 3.1, stupen: 'blizke',
    popis: 'Hvězda hodně podobná Slunci. Na ni a na Epsilon Eridani se lidé v roce 1960 poprvé zaposlouchali rádiovým dalekohledem, jestli odtud nevysílají mimozemšťané.' },
  { id: 'teegarden', n: 'Teegardenova hvězda', ra: 43.2537, dec: 16.8814, ly: 12.5, druh: 'hvezda', typ: 'M', vel: 2.1, stupen: 'blizke',
    popis: 'Malý červený trpaslík, kolem kterého obíhají planety velké asi jako Země.', planety: 3 },
  { id: 'altair', n: 'Altair', o: 'Altair', ra: 297.6958, dec: 8.8683, ly: 16.7, druh: 'hvezda', typ: 'A', vel: 3.7, stupen: 'blizke' },
  { id: 'trappist', n: 'TRAPPIST-1', ra: 346.6223, dec: -5.0414, ly: 40.7, druh: 'hvezda', typ: 'M', vel: 2.2, stupen: 'hvezdy', planety: 7,
    popis: 'Malý chladný červený trpaslík se sedmi planetami velkými asi jako Země. Tři z nich jsou ve vzdálenosti, kde by na povrchu mohla být voda.' },
  { id: 'peg51', n: '51 Pegasi', ra: 344.3667, dec: 20.7689, ly: 50.6, druh: 'hvezda', typ: 'G', vel: 3, stupen: 'hvezdy', planety: 1,
    popis: 'U této hvězdy podobné Slunci našli astronomové v roce 1995 vůbec první planetu u takové hvězdy – obří planetu blízko hvězdy. Dostali za to Nobelovu cenu.' },
  { id: 'vega', n: 'Vega', o: 'Vega', ra: 279.2347, dec: 38.7837, ly: 25, druh: 'hvezda', typ: 'A', vel: 3.9, stupen: 'hvezdy' },
  { id: 'fomalhaut', n: 'Fomalhaut', o: 'Fomalhaut', ra: 344.4127, dec: -29.6222, ly: 25, druh: 'hvezda', typ: 'A', vel: 3.4, stupen: 'hvezdy' },
  { id: 'pollux', n: 'Pollux', o: 'Pollux', ra: 116.329, dec: 28.026, ly: 34, druh: 'hvezda', typ: 'K', vel: 4.2, stupen: 'hvezdy' },
  { id: 'arktur', n: 'Arktur', o: 'Arktur', ra: 213.915, dec: 19.182, ly: 37, druh: 'hvezda', typ: 'K', vel: 4.8, stupen: 'hvezdy' },
  { id: 'kapella', n: 'Kapella', o: 'Kapella', ra: 79.172, dec: 45.998, ly: 43, druh: 'hvezda', typ: 'G', vel: 4.7, stupen: 'hvezdy' },
  { id: 'kastor', n: 'Kastor', o: 'Kastor', ra: 113.649, dec: 31.888, ly: 51, druh: 'hvezda', typ: 'A', vel: 3.6, stupen: 'hvezdy' },
  { id: 'aldebaran', n: 'Aldebaran', o: 'Aldebaran', ra: 68.98, dec: 16.509, ly: 65, druh: 'hvezda', typ: 'K', vel: 5.2, stupen: 'hvezdy' },
  { id: 'regulus', n: 'Regulus', o: 'Regulus', ra: 152.093, dec: 11.967, ly: 79, druh: 'hvezda', typ: 'B', vel: 3.8, stupen: 'hvezdy' },
  { id: 'mizar', n: 'Mizar a Alkor', o: 'Mizar a Alkor', ra: 200.981, dec: 54.925, ly: 83, druh: 'hvezda', typ: 'A', vel: 3.3, stupen: 'hvezdy' },
  { id: 'algol', n: 'Algol', o: 'Algol', ra: 47.042, dec: 40.956, ly: 90, druh: 'hvezda', typ: 'B', vel: 3.4, stupen: 'hvezdy' },
  { id: 'dubhe', n: 'Dubhe a Merak', o: 'Dubhe a Merak', ra: 165.932, dec: 61.751, ly: 123, druh: 'hvezda', typ: 'K', vel: 3.7, stupen: 'hvezdy' },
  { id: 'hyady', n: 'Hyády', o: 'Hyády', ra: 67.4471, dec: 16.9481, ly: 153, druh: 'hvezdokupa', barva: '#bcd2ff', vel: 6, prumer: 20, stupen: 'hvezdy' },
  { id: 'spika', n: 'Spika', o: 'Spika', ra: 201.298, dec: -11.161, ly: 250, druh: 'hvezda', typ: 'B', vel: 4.2, stupen: 'hvezdy' },
  { id: 'mira', n: 'Mira', o: 'Mira', ra: 34.8366, dec: -2.9771, ly: 300, druh: 'hvezda', typ: 'M', vel: 4.6, stupen: 'hvezdy' },
  { id: 'canopus', n: 'Canopus', o: 'Canopus', ra: 95.988, dec: -52.696, ly: 310, druh: 'hvezda', typ: 'F', vel: 5.2, stupen: 'hvezdy' },
  { id: 'acrux', n: 'Acrux', o: 'Acrux', ra: 186.65, dec: -63.099, ly: 320, druh: 'hvezda', typ: 'B', vel: 4.4, stupen: 'hvezdy' },
  { id: 'polarka', n: 'Polárka', o: 'Polárka', ra: 37.955, dec: 89.264, ly: 430, druh: 'hvezda', typ: 'F', vel: 4.9, stupen: 'hvezdy' },
  { id: 'plejady', n: 'Plejády', o: 'Plejády (Kuřátka)', ra: 56.6008, dec: 24.1139, ly: 444, druh: 'hvezdokupa', barva: '#9fc0ff', vel: 6.5, prumer: 15, stupen: 'hvezdy' },
  { id: 'betelgeuze', n: 'Betelgeuze', o: 'Betelgeuze', ra: 88.793, dec: 7.407, ly: 550, druh: 'hvezda', typ: 'M', vel: 6.8, stupen: 'hvezdy' },
  { id: 'antares', n: 'Antares', o: 'Antares', ra: 247.352, dec: -26.432, ly: 550, druh: 'hvezda', typ: 'M', vel: 6.2, stupen: 'hvezdy' },
  { id: 'jeslicky', n: 'Jesličky', o: 'Jesličky', ra: 130.0542, dec: 19.6211, ly: 577, druh: 'hvezdokupa', barva: '#ffe2b0', vel: 5.5, prumer: 23, stupen: 'hvezdy' },
  { id: 'helix', n: 'Mlhovina Helix', o: 'Mlhovina Helix', ra: 337.4106, dec: -20.8372, ly: 650, druh: 'mlhovina', barva: '#6fe3d4', vel: 5, prumer: 3, stupen: 'hvezdy' },
  { id: 'rigel', n: 'Rigel', o: 'Rigel', ra: 78.635, dec: -8.202, ly: 860, druh: 'hvezda', typ: 'B', vel: 6, stupen: 'hvezdy' },
  { id: 'pas', n: 'Orionův pás', o: 'Orionův pás', ra: 84.053, dec: -1.202, ly: 1300, druh: 'hvezda', typ: 'B', vel: 4.5, stupen: 'hvezdy' },
  { id: 'orion', n: 'Mlhovina v Orionu', o: 'Mlhovina v Orionu', ra: 83.8201, dec: -5.3876, ly: 1350, druh: 'mlhovina', barva: '#ff7fae', vel: 7, prumer: 24, stupen: 'hvezdy' },
  { id: 'cinka', n: 'Činková mlhovina', o: 'Činková mlhovina', ra: 299.9015, dec: 22.7212, ly: 1360, druh: 'mlhovina', barva: '#7fe6d0', vel: 4.5, prumer: 3, stupen: 'hvezdy' },
  { id: 'konska', n: 'Koňská hlava', o: 'Koňská hlava', ra: 85.2458, dec: -2.4583, ly: 1400, druh: 'mlhovina', barva: '#ff6a6a', vel: 4.5, prumer: 4, stupen: 'hvezdy' },
  { id: 'prstenec', n: 'Prstencová mlhovina', o: 'Prstencová mlhovina', ra: 283.3962, dec: 33.0291, ly: 2300, druh: 'mlhovina', barva: '#7fe0ff', vel: 4.5, prumer: 1, stupen: 'hvezdy' },
  { id: 'deneb', n: 'Deneb', o: 'Deneb', ra: 310.358, dec: 45.28, ly: 2600, druh: 'hvezda', typ: 'A', vel: 6.6, stupen: 'hvezdy' },
  { id: 'laguna', n: 'Mlhovina Laguna', o: 'Mlhovina Laguna', ra: 270.9042, dec: -24.3867, ly: 4100, druh: 'mlhovina', barva: '#ff86b4', vel: 6, prumer: 110, stupen: 'galaxie' },
  { id: 'trifid', n: 'Mlhovina Trifid', o: 'Mlhovina Trifid', ra: 270.675, dec: -22.9717, ly: 5200, druh: 'mlhovina', barva: '#ff9fc8', vel: 5, prumer: 40, stupen: 'galaxie' },
  { id: 'krab', n: 'Krabí mlhovina', o: 'Krabí mlhovina', ra: 83.6324, dec: 22.0174, ly: 6500, druh: 'mlhovina', barva: '#9fc8ff', vel: 5, prumer: 11, stupen: 'galaxie' },
  { id: 'orli', n: 'Orlí mlhovina', o: 'Orlí mlhovina (Pilíře stvoření)', ra: 274.688, dec: -13.792, ly: 7000, druh: 'mlhovina', barva: '#ffb070', vel: 6, prumer: 70, stupen: 'galaxie' },
  { id: 'kyl', n: 'Mlhovina v Lodním kýlu', o: 'Mlhovina v Lodním kýlu', ra: 161.2593, dec: -59.6999, ly: 8500, druh: 'mlhovina', barva: '#ff7fa0', vel: 7, prumer: 230, stupen: 'galaxie' },
  { id: 'omega', n: 'Omega Centauri', o: 'Omega Centauri', ra: 201.697, dec: -47.4795, ly: 17_000, druh: 'kulova', barva: '#ffe9b8', vel: 6, prumer: 150, stupen: 'galaxie' },
  { id: 'm13', n: 'Hvězdokupa v Herkulovi', o: 'Kulová hvězdokupa v Herkulovi', ra: 250.4235, dec: 36.4613, ly: 22_200, druh: 'kulova', barva: '#fff0c8', vel: 5, prumer: 145, stupen: 'galaxie' },
  { id: 'stred', n: 'Střed Galaxie', o: 'Střed Mléčné dráhy', ra: 266.4168, dec: -29.0078, ly: 26_000, druh: 'stred', vel: 6, stupen: 'galaxie' },
  { id: 'mlecna', n: 'Mléčná dráha', ra: 266.4168, dec: -29.0078, ly: 26_000, druh: 'galaxie', tvar: 'mlecna', prumer: 100_000, stupen: 'skupina',
    popis: 'Naše Galaxie – obří vír asi 200 miliard hvězd, mezi nimi i Slunce. Na noční obloze ji vidíš jako mléčný pruh plný hvězd, proto se jí říká Mléčná dráha.',
    dalekohled: { bod: [276, -18], fov: 70 } },
  { id: 'lmc', n: 'Velké Magellanovo mračno', o: 'Velký Magellanův oblak', ra: 80.8942, dec: -69.7561, ly: 163_000, druh: 'galaxie', tvar: 'nepravidelna', prumer: 32_000, stupen: 'skupina' },
  { id: 'tarantule', n: 'Mlhovina Tarantule', o: 'Mlhovina Tarantule', ra: 84.675, dec: -69.1, ly: 163_000, druh: 'mlhovina', barva: '#ff86b4', vel: 3.5, prumer: 600, stupen: 'skupina' },
  { id: 'smc', n: 'Malé Magellanovo mračno', o: 'Malý Magellanův oblak', ra: 13.1583, dec: -72.8003, ly: 200_000, druh: 'galaxie', tvar: 'nepravidelna', prumer: 19_000, stupen: 'skupina' },
  { id: 'andromeda', n: 'Andromeda', o: 'Galaxie v Andromedě', ra: 10.6847, dec: 41.2687, ly: 2.5e6, druh: 'galaxie', tvar: 'spirala', prumer: 220_000, sklon: 0.34, uhel: 38, stupen: 'skupina' },
  { id: 'trojuhelnik', n: 'Galaxie v Trojúhelníku', o: 'Galaxie v Trojúhelníku', ra: 23.4621, dec: 30.6602, ly: 2.73e6, druh: 'galaxie', tvar: 'spirala', prumer: 61_000, sklon: 0.7, uhel: -25, stupen: 'skupina' },
  { id: 'bode', n: 'Bodeho galaxie', o: 'Bodeho galaxie', ra: 148.8882, dec: 69.0653, ly: 1.2e7, druh: 'galaxie', tvar: 'spirala', prumer: 90_000, sklon: 0.5, uhel: 150, stupen: 'vesmir' },
  { id: 'doutnik', n: 'Galaxie Doutník', o: 'Galaxie Doutník', ra: 148.9685, dec: 69.6797, ly: 1.2e7, druh: 'galaxie', tvar: 'bokem', prumer: 37_000, sklon: 0.2, uhel: 65, stupen: 'vesmir' },
  { id: 'vetrnik', n: 'Galaxie Větrník', o: 'Galaxie Větrník', ra: 210.8024, dec: 54.3488, ly: 2.1e7, druh: 'galaxie', tvar: 'spirala', prumer: 170_000, sklon: 0.95, uhel: 10, stupen: 'vesmir' },
  { id: 'vir', n: 'Galaxie Vír', o: 'Galaxie Vír', ra: 202.4696, dec: 47.1953, ly: 2.3e7, druh: 'galaxie', tvar: 'spirala', prumer: 76_000, sklon: 0.85, uhel: -40, stupen: 'vesmir' },
  { id: 'sombrero', n: 'Galaxie Sombrero', o: 'Galaxie Sombrero', ra: 189.9976, dec: -11.6231, ly: 3.1e7, druh: 'galaxie', tvar: 'sombrero', prumer: 50_000, sklon: 0.32, uhel: -8, stupen: 'vesmir' },
  { id: 'm87', n: 'Galaxie M87', o: 'Galaxie M87 s černou dírou', ra: 187.7059, dec: 12.3911, ly: 5.4e7, druh: 'galaxie', tvar: 'elipsa', prumer: 120_000, stupen: 'vesmir' },
];
for (const o of OBJEKTY) Object.assign(o, o.id === 'mlecna' || o.id === 'stred' ? STRED_GALAXIE : naMapu(o.ra, o.dec, o.ly));

// ------------------------------------------------------------------ texty
const desetiny = (x) => String(Math.round(x * 10) / 10).replace('.', ',');
const tisice = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

// „8,6 roku“, „25 let“, „2,5 milionu let“ (sp = 'světelných ' / 'světelného ' se přidá podle tvaru).
function roky(ly, svetelne) {
  if (ly >= 1e6) {
    const m = ly / 1e6;
    const cele = m >= 10 || Number.isInteger(Math.round(m * 10) / 10);
    const t = m >= 10 ? String(Math.round(m)) : desetiny(m);
    const n = Math.round(m * 10) / 10;
    const slovo = !cele ? 'milionu' : n === 1 ? 'milion' : n <= 4 ? 'miliony' : 'milionů';
    return `${t} ${slovo} ${svetelne ? 'světelných ' : ''}let`;
  }
  if (ly < 10 && Math.round(ly * 10) % 10 !== 0) return `${desetiny(ly)} ${svetelne ? 'světelného ' : ''}roku`;
  const n = Math.round(ly);
  if (n === 1) return `1 ${svetelne ? 'světelný ' : ''}rok`;
  if (n >= 2 && n <= 4) return `${n} ${svetelne ? 'světelné ' : ''}roky`;
  return `${tisice(n)} ${svetelne ? 'světelných ' : ''}let`;
}
export const textLet = (ly) => roky(ly, true);
export const textRoku = (ly) => roky(ly, false);

export const DRUHY = { hvezda: '⭐ hvězda', hvezdokupa: '✨ hvězdokupa', kulova: '✨ kulová hvězdokupa', mlhovina: '☁️ mlhovina', galaxie: '🌌 galaxie', stred: '🕳️ střed Galaxie s černou dírou' };

// ------------------------------------------------------------------ kreslení
const hladce = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
// Do jakého oddálení má smysl objekt kreslit (zdálky by hvězdy splynuly se Sluncem).
const DO_R = { hvezda: 20_000, hvezdokupa: 300_000, mlhovina: 300_000, kulova: 1e6, stred: 1.2e6, galaxie: Infinity };
const hash = (s) => [...s].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);

function hvezda(g, x, y, r, barva) {
  const zare = g.createRadialGradient(x, y, 0, x, y, r * 2.8);
  zare.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  zare.addColorStop(0.18, barva);
  zare.addColorStop(0.45, `${barva}55`);
  zare.addColorStop(1, `${barva}00`);
  g.fillStyle = zare;
  g.beginPath();
  g.arc(x, y, r * 2.8, 0, Math.PI * 2);
  g.fill();
}

// Hvězda s planetami: slabá dráha a planetka, která po ní obíhá.
function planetyHvezdy(g, x, y, r, cas, seme) {
  const d = r * 3.2 + 5;
  g.strokeStyle = 'rgba(160, 210, 255, 0.45)';
  g.lineWidth = 1;
  g.beginPath();
  g.ellipse(x, y, d, d * 0.42, -0.35, 0, Math.PI * 2);
  g.stroke();
  const u = cas / 1600 + (seme % 628) / 100;
  g.fillStyle = '#9fd8ff';
  g.beginPath();
  g.arc(x + Math.cos(u) * d * Math.cos(-0.35) - Math.sin(u) * d * 0.42 * Math.sin(-0.35), y + Math.cos(u) * d * Math.sin(-0.35) + Math.sin(u) * d * 0.42 * Math.cos(-0.35), 1.8, 0, Math.PI * 2);
  g.fill();
}

function oblak(g, x, y, r, barva, seme) {
  let s = seme;
  for (let i = 0; i < 4; i += 1) {
    s = (s * 16807) % 2147483647;
    const dx = ((s % 1000) / 1000 - 0.5) * r * 0.9;
    s = (s * 16807) % 2147483647;
    const dy = ((s % 1000) / 1000 - 0.5) * r * 0.9;
    const rr = r * (0.55 + ((s >> 3) % 100) / 220);
    const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rr);
    gr.addColorStop(0, `${barva}cc`);
    gr.addColorStop(1, `${barva}00`);
    g.fillStyle = gr;
    g.beginPath();
    g.arc(x + dx, y + dy, rr, 0, Math.PI * 2);
    g.fill();
  }
}

function hvezdokupa(g, x, y, r, barva, seme) {
  const zare = g.createRadialGradient(x, y, 0, x, y, r * 1.6);
  zare.addColorStop(0, `${barva}44`);
  zare.addColorStop(1, `${barva}00`);
  g.fillStyle = zare;
  g.beginPath();
  g.arc(x, y, r * 1.6, 0, Math.PI * 2);
  g.fill();
  let s = seme;
  g.fillStyle = barva;
  for (let i = 0; i < 9; i += 1) {
    s = (s * 16807) % 2147483647;
    const u = (s % 6283) / 1000;
    s = (s * 16807) % 2147483647;
    const d = ((s % 1000) / 1000) ** 0.7 * r;
    g.beginPath();
    g.arc(x + Math.cos(u) * d, y + Math.sin(u) * d, Math.max(0.8, r * 0.13), 0, Math.PI * 2);
    g.fill();
  }
}

function kulova(g, x, y, r, barva) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r * 1.4);
  gr.addColorStop(0, '#ffffff');
  gr.addColorStop(0.3, `${barva}ee`);
  gr.addColorStop(1, `${barva}00`);
  g.fillStyle = gr;
  g.beginPath();
  g.arc(x, y, r * 1.4, 0, Math.PI * 2);
  g.fill();
}

// Galaxie: spirály z obrázku Mléčné dráhy (natočené a nakloněné), eliptická jako žlutá záře, nepravidelná jako chomáče.
function galaxie(g, o, x, y, r, obrazek) {
  const tvar = o.tvar;
  if ((tvar === 'spirala' || tvar === 'bokem' || tvar === 'sombrero' || tvar === 'mlecna') && obrazek) {
    g.save();
    g.translate(x, y);
    g.rotate(((o.uhel || 0) * Math.PI) / 180);
    g.scale(1, o.sklon || 1);
    // Obrázek je větší než samotná Galaxie (průměr 100 000 ly = 920 z 1024 px).
    const k = r * (GALAXIE_PX * GALAXIE_LY_PX) / 100_000;
    g.drawImage(obrazek, -k, -k, k * 2, k * 2);
    g.restore();
    if (tvar === 'sombrero') {
      g.save();
      g.translate(x, y);
      g.rotate(((o.uhel || 0) * Math.PI) / 180);
      const jadro = g.createRadialGradient(0, 0, 0, 0, 0, r * 0.45);
      jadro.addColorStop(0, 'rgba(255, 240, 210, 0.95)');
      jadro.addColorStop(1, 'rgba(255, 230, 190, 0)');
      g.fillStyle = jadro;
      g.beginPath();
      g.ellipse(0, 0, r * 0.45, r * 0.3, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = 'rgba(30, 18, 10, 0.85)';
      g.lineWidth = Math.max(1, r * 0.07);
      g.beginPath();
      g.ellipse(0, 0, r * 0.95, r * 0.1, 0, 0, Math.PI);
      g.stroke();
      g.restore();
    }
    return;
  }
  if (tvar === 'nepravidelna') {
    oblak(g, x, y, r, '#cfe0ff', hash(o.id));
    oblak(g, x, y, r * 0.6, '#ffffff', hash(o.id) + 5);
    return;
  }
  // Eliptická (a záložní kresba, než se načte obrázek).
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, 'rgba(255, 246, 225, 0.95)');
  gr.addColorStop(0.35, 'rgba(255, 220, 160, 0.5)');
  gr.addColorStop(1, 'rgba(255, 200, 140, 0)');
  g.fillStyle = gr;
  g.beginPath();
  g.ellipse(x, y, r, r * (tvar === 'elipsa' ? 0.85 : o.sklon || 0.8), ((o.uhel || 0) * Math.PI) / 180, 0, Math.PI * 2);
  g.fill();
}

// Mléčná dráha přes celou obrazovku: kreslí se jen kus obrázku, který je vidět (zblízka je obří).
function mlecnaDraha(g, v, obrazek) {
  const sirkaLy = GALAXIE_PX * GALAXIE_LY_PX;
  const x0 = STRED_GALAXIE.x - sirkaLy / 2;
  const y0 = STRED_GALAXIE.y - sirkaLy / 2;
  // Výřez obrazovky ve světelných letech.
  const vl = v.x + (0 - v.c.x) / v.s;
  const vp = v.x + (v.w - v.c.x) / v.s;
  const vh = v.y + (0 - v.c.y) / v.s;
  const vd = v.y + (v.h - v.c.y) / v.s;
  const l = Math.max(vl, x0);
  const p = Math.min(vp, x0 + sirkaLy);
  const hr = Math.max(vh, y0);
  const d = Math.min(vd, y0 + sirkaLy);
  if (p <= l || d <= hr) return;
  g.drawImage(obrazek,
    (l - x0) / GALAXIE_LY_PX, (hr - y0) / GALAXIE_LY_PX, (p - l) / GALAXIE_LY_PX, (d - hr) / GALAXIE_LY_PX,
    v.c.x + (l - v.x) * v.s, v.c.y + (hr - v.y) * v.s, (p - l) * v.s, (d - hr) * v.s);
}

const KRUHY = [];
for (let k = 0; k <= 8; k += 1) for (const m of [1, 2, 5]) KRUHY.push(m * 10 ** k);

/**
 * Nakreslí vesmír za Sluneční soustavou. v = { w, h, c (střed obrazovky), x, y (střed pohledu, ly), s (px na ly),
 * dolni (horní hrana panelu), vybrane, stupen, galaxie (obrázek), cas }. Vrátí místa objektů pro klepnutí.
 */
export function kresliDal(g, v) {
  const A = g.globalAlpha;
  const zasahy = new Map();
  const naObr = (p) => ({ x: v.c.x + (p.x - v.x) * v.s, y: v.c.y + (p.y - v.y) * v.s });
  const R = Math.min(v.w, v.h) / 2 / v.s;
  const slunce = naObr({ x: 0, y: 0 });
  // Mléčná dráha: zblízka slabá záře ramene, ve kterém jsme, zdálky celá Galaxie.
  if (v.galaxie && R > 2500) {
    // Zblízka by byl obrázek zvětšený do rozmazaných fleků – ukáže se až od pár tisíc světelných let.
    // Zdálky ji nahradí značka galaxie (prolnutí, ať se nekreslí dvakrát přes sebe).
    g.globalAlpha = A * hladce(2500, 10_000, R) * (1 - hladce(150_000, 500_000, R));
    if (GALAXIE_PX * GALAXIE_LY_PX * v.s > 60) mlecnaDraha(g, v, v.galaxie);
  }
  // Kruh vzdálenosti kolem Slunce (např. „10 světelných let“).
  const pul = Math.min(v.w, v.h) / 2;
  const kruh = [...KRUHY].reverse().find((r) => r * v.s <= pul * 0.82 && r * v.s >= pul * 0.3);
  if (kruh && R < 3e7) {
    const rp = kruh * v.s;
    g.globalAlpha = A * 0.9;
    g.setLineDash([5, 6]);
    g.strokeStyle = 'rgba(150, 185, 255, 0.32)';
    g.lineWidth = 1;
    g.beginPath();
    g.arc(slunce.x, slunce.y, rp, 0, Math.PI * 2);
    g.stroke();
    g.setLineDash([]);
  }
  // Objekty (zdálky splynou se Sluncem → nekreslí se).
  const popisky = [];
  const znacky = [];
  for (const o of OBJEKTY) {
    if (R > DO_R[o.druh]) continue;
    const p = naObr(o);
    const odSlunce = Math.hypot(p.x - slunce.x, p.y - slunce.y);
    let a = o.druh === 'galaxie' ? 1 : hladce(5, 16, odSlunce) * (1 - hladce(DO_R[o.druh] * 0.5, DO_R[o.druh], R));
    if (o.id === 'mlecna') a = hladce(150_000, 500_000, R); // celá naše Galaxie jako jedna z mnoha
    if (a <= 0.02) continue;
    const skutecny = (o.prumer || 0) * v.s / 2;
    const r = o.druh === 'galaxie' ? Math.max(o.id === 'mlecna' ? 13 : o.id === 'andromeda' ? 11 : 7.5, skutecny)
      : o.druh === 'hvezda' ? o.vel : Math.min(pul * 0.45, Math.max(o.vel, skutecny));
    if (p.x < -r * 3 || p.y < -r * 3 || p.x > v.w + r * 3 || p.y > v.h + r * 3) continue;
    g.globalAlpha = A * a;
    if (o.druh === 'hvezda') {
      hvezda(g, p.x, p.y, r, BARVY[o.typ]);
      if (o.planety) planetyHvezdy(g, p.x, p.y, r, v.cas, hash(o.id));
    }
    else if (o.druh === 'mlhovina') oblak(g, p.x, p.y, r, o.barva, hash(o.id));
    else if (o.druh === 'hvezdokupa') hvezdokupa(g, p.x, p.y, r, o.barva, hash(o.id));
    else if (o.druh === 'kulova') kulova(g, p.x, p.y, r, o.barva);
    else if (o.druh === 'galaxie') galaxie(g, o, p.x, p.y, r, v.galaxie);
    else if (o.druh === 'stred') {
      g.strokeStyle = 'rgba(255, 220, 140, 0.9)';
      g.lineWidth = 1.5;
      g.beginPath();
      g.arc(p.x, p.y, r, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = '#000';
      g.beginPath();
      g.arc(p.x, p.y, r * 0.45, 0, Math.PI * 2);
      g.fill();
    }
    if (v.vybrane === o.id) {
      g.globalAlpha = A;
      g.strokeStyle = '#ffd54a';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(p.x, p.y, Math.max(r * (o.druh === 'hvezda' ? 1.6 : 1), 7) + 5, 0, Math.PI * 2);
      g.stroke();
    }
    zasahy.set(o.id, { x: p.x, y: p.y, r: Math.max(r, 7) });
    if (a > 0.5 && (odSlunce > 22 || o.druh === 'galaxie')) {
      const domov = o.id === 'mlecna' && R >= 400_000;
      const priorita = v.vybrane === o.id ? 0 : domov ? 0.5 : o.stupen === v.stupen ? 1 : o.druh === 'galaxie' ? 2 : 3;
      popisky.push({ o: domov ? { id: o.id, n: '☀️ Mléčná dráha – tady jsme' } : o, p, r, priorita, zlute: domov });
      // Značka objektu je překážka pro popisky méně důležitých objektů.
      if (r >= 6) znacky.push({ id: o.id, priorita, l: p.x - r, p: p.x + r, h: p.y - r, d: p.y + r });
    }
  }
  // Slunce: zblízka hvězda, zdálky značka „tady jsme“.
  const obsazeno = [];
  g.globalAlpha = A;
  if (R < 400_000) {
    const blizko = R < 70;
    if (blizko) hvezda(g, slunce.x, slunce.y, 5.5, BARVY.G);
    else {
      const t = (v.cas / 900) % 1;
      g.strokeStyle = `rgba(255, 213, 74, ${0.9 - t * 0.8})`;
      g.lineWidth = 2;
      g.beginPath();
      g.arc(slunce.x, slunce.y, 6 + t * 14, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = '#ffd54a';
      g.beginPath();
      g.arc(slunce.x, slunce.y, 3, 0, Math.PI * 2);
      g.fill();
    }
    if (v.vybrane === 'slunce') {
      g.strokeStyle = '#ffd54a';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(slunce.x, slunce.y, 16, 0, Math.PI * 2);
      g.stroke();
    }
    zasahy.set('slunce', { x: slunce.x, y: slunce.y, r: 14 });
    popisky.push({ o: { id: 'slunce', n: blizko ? 'Slunce' : '☀️ Slunce – tady jsme' }, p: slunce, r: blizko ? 8 : 9, priorita: -1, zlute: true });
  }
  // Popisky: nejdůležitější první, ty, které by se překrývaly, se vynechají.
  g.font = '600 12.5px system-ui, -apple-system, "Segoe UI", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'top';
  g.lineWidth = 3;
  popisky.sort((a, b) => a.priorita - b.priorita);
  const prekryva = (a, b) => a.l < b.p && b.l < a.p && a.h < b.d && b.h < a.d;
  for (const { o, p, r, zlute, priorita } of popisky) {
    const sirka = g.measureText(o.n).width;
    // Pod objektem, nad ním, vpravo nebo vlevo – první místo, kde se s ničím nepřekrývá.
    const mista = [[p.x, p.y + r + 5], [p.x, p.y - r - 21], [p.x + r + 6 + sirka / 2, p.y - 8], [p.x - r - 6 - sirka / 2, p.y - 8]];
    const misto = mista.find(([x, y]) => {
      const box = { l: x - sirka / 2 - 3, p: x + sirka / 2 + 3, h: y - 2, d: y + 15 };
      if ((box.d > v.dolni || box.h < 0) && o.id !== 'slunce') return false;
      return !obsazeno.some((b) => prekryva(b, box)) && !znacky.some((z) => z.id !== o.id && z.priorita < priorita && prekryva(z, box));
    });
    if (!misto) continue;
    const [x, y] = misto;
    obsazeno.push({ l: x - sirka / 2 - 3, p: x + sirka / 2 + 3, h: y - 2, d: y + 15 });
    g.strokeStyle = 'rgba(0, 0, 0, 0.85)';
    g.strokeText(o.n, x, y);
    g.fillStyle = zlute || v.vybrane === o.id ? '#ffd54a' : '#e8eef8';
    g.fillText(o.n, x, y);
    if (obsazeno.length > 45) break;
  }
  // Popisek kruhu vzdálenosti: na kruhu tam, kde nepřekáží jiným popiskům (vlevo nahoře bývá hlavička s hledáním).
  if (kruh && R < 3e7) {
    const rp = kruh * v.s;
    const text = textLet(kruh);
    g.font = '600 12px system-ui, -apple-system, "Segoe UI", sans-serif';
    const sirka = g.measureText(text).width;
    const uhly = [-Math.PI / 4, -Math.PI * 0.75, Math.PI / 4, Math.PI * 0.75, -Math.PI / 2, Math.atan2(v.c.y - slunce.y, v.c.x - slunce.x)];
    for (const u of uhly) {
      const vpravo = Math.cos(u) > 0.3;
      const vlevo = Math.cos(u) < -0.3;
      const x = slunce.x + Math.cos(u) * rp + (vpravo ? 6 : vlevo ? -6 : 0);
      const y = slunce.y + Math.sin(u) * rp;
      const l = vpravo ? x : vlevo ? x - sirka : x - sirka / 2;
      const box = { l: l - 2, p: l + sirka + 2, h: y - 15, d: y + 1 };
      if (box.h < 30 || box.d > v.dolni - 10 || box.l < 8 || box.p > v.w - 8) continue;
      if (obsazeno.some((b) => prekryva(b, box))) continue;
      g.textAlign = vpravo ? 'left' : vlevo ? 'right' : 'center';
      g.textBaseline = 'bottom';
      g.fillStyle = 'rgba(170, 200, 255, 0.75)';
      g.fillText(text, x, y);
      break;
    }
  }
  // Slunce mimo obrazovku: šipka u okraje ukazuje cestu domů.
  const okraj = 30;
  const dole = Math.min(v.h, v.dolni) - okraj;
  if (R < 400_000 && (slunce.x < okraj || slunce.x > v.w - okraj || slunce.y < okraj || slunce.y > dole)) {
    const dx = slunce.x - v.c.x;
    const dy = slunce.y - v.c.y;
    const k = Math.min((dx > 0 ? v.w - okraj - v.c.x : v.c.x - okraj) / Math.abs(dx || 1e-9), (dy > 0 ? dole - v.c.y : v.c.y - okraj) / Math.abs(dy || 1e-9));
    const sx = v.c.x + dx * k;
    const sy = v.c.y + dy * k;
    const u = Math.atan2(dy, dx);
    g.save();
    g.translate(sx, sy);
    g.rotate(u);
    g.fillStyle = '#ffd54a';
    g.beginPath();
    g.moveTo(12, 0);
    g.lineTo(-6, -8);
    g.lineTo(-6, 8);
    g.closePath();
    g.fill();
    g.restore();
    g.font = '700 12.5px system-ui, -apple-system, "Segoe UI", sans-serif';
    g.textBaseline = 'middle';
    g.textAlign = Math.cos(u) > 0.3 ? 'right' : Math.cos(u) < -0.3 ? 'left' : 'center';
    const tx = sx - Math.cos(u) * 18;
    const ty = sy - Math.sin(u) * 18;
    g.strokeStyle = 'rgba(0, 0, 0, 0.85)';
    g.strokeText('☀️ Slunce', tx, ty);
    g.fillStyle = '#ffd54a';
    g.fillText('☀️ Slunce', tx, ty);
    zasahy.set('domu', { x: sx, y: sy, r: 22 });
  }
  g.globalAlpha = A;
  return zasahy;
}
