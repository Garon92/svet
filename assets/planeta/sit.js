// Čekání na síť, společné všem mapovým vrstvám v jednom vlákně. Lhůta platí pro
// službu, která mlčí. Dokud do vlákna přitékají data, třeba jen pomalu nebo pro
// jinou vrstvu, hra počká. Na slabém připojení tak přistání trvá déle, ale město
// má domy a park stromy. Služba, která neodpoví, zdrží nejvýš o zlomek vteřiny
// déle než ostatní vrstvy.
const KLID = 700, NEJVYS = 16000;
let naposled = -Infinity;

// Volá se po každém kusu dat ze sítě, ne po čtení z disku.
export function prislo() { naposled = performance.now(); }

export function lhuta(ms, nejvys = NEJVYS) {
  const kontrola = new AbortController(), od = performance.now();
  let podruhe = false, cas = setTimeout(hlidej, ms);
  function hlidej() {
    const ted = performance.now(), ticho = ted - naposled;
    if (ted - od >= nejvys) return kontrola.abort();
    if (ticho < KLID) podruhe = false;
    // Po dlouhém výpočtu časovač předběhne data, která už čekají ve frontě.
    else if (podruhe) return kontrola.abort();
    else podruhe = true;
    cas = setTimeout(hlidej, podruhe ? 40 : KLID - ticho + 1);
  }
  return { signal: kontrola.signal, konec() { clearTimeout(cas); kontrola.abort(); } };
}
