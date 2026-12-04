// Česká syntéza v zařízení pro prohlížeče bez českého systémového hlasu.
// Worker dostane vždy jen krátký kus textu. Při zastavení se ukončí i rozpracovaný výpočet.
const Audio = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
export const umiMistniHlas = !!Audio && typeof Worker !== 'undefined';
const jadro = new URL('./vendor/mespeak-2.0.7/mespeak-core.js', import.meta.url);
let kontext;

// Odemknutí patří přímo do gesta. Síťový systémový hlas může chybu vrátit až později.
export function odemkniMistniHlas() {
  kontext ||= new Audio();
  return kontext.state === 'running' ? Promise.resolve() : kontext.resume();
}

function* useky(promluvy) {
  for (const p of promluvy) {
    let text = p.text;
    let prvni = p.prvni;
    while (text.length > 240) {
      const mezera = text.lastIndexOf(' ', 240);
      const konec = mezera > 0 ? mezera : 240;
      yield { text: text.slice(0, konec), prvni, veta: p.veta };
      prvni = false;
      text = text.slice(konec).trimStart();
    }
    if (text) yield { text, prvni, veta: p.veta };
  }
}

export function prectiMistne(promluvy, { rychlost, hlasitost, onVeta, onKonec }) {
  // Volat přímo z gesta, ještě před načtením hlasu. Safari pozdější odemknutí zvuku blokuje.
  const odemceni = odemkniMistniHlas();
  const worker = new Worker(jadro);
  const fronta = useky(promluvy);
  const hlas = kontext.createGain();
  hlas.gain.value = hlasitost;
  hlas.connect(kontext.destination);
  let aktualni, zvuk, casovac;
  let zavreno = false;

  function zavri() {
    if (zavreno) return;
    zavreno = true;
    clearTimeout(casovac);
    worker.terminate();
    if (zvuk) {
      zvuk.onended = null;
      zvuk.stop();
      zvuk.disconnect();
    }
    hlas.disconnect();
  }
  function dokonci(chyba) {
    if (zavreno) return;
    zavri();
    onKonec(chyba);
  }
  function hlidejNacitani() {
    clearTimeout(casovac);
    casovac = setTimeout(() => dokonci(true), 20000);
  }
  function dalsi() {
    aktualni = fronta.next().value;
    if (!aktualni) return dokonci(false);
    // Rozhraní eSpeak 1.45 očekává v argumentu po jednom bajtu UTF-8 na znak JS.
    const text = Array.from(new TextEncoder().encode(aktualni.text), (b) => String.fromCharCode(b)).join('');
    hlidejNacitani();
    worker.postMessage({ job: 'speak', args: ['-w', 'wav.wav', '-b', '1', '-v', 'cs',
      '-s', String(Math.round(175 * rychlost)), '--path=/espeak', '--', text] });
  }
  worker.onmessage = async ({ data }) => {
    try {
      if (data.rsp === 'ready') {
        worker.postMessage({ job: 'useTransferables' });
        worker.postMessage({ job: 'loadVoice', args: [new URL('cs.json', jadro).href] });
      } else if (data.rsp === 'voiceLoaded') {
        if (data.success) dalsi();
        else dokonci(true);
      } else if (data.rsp === 'wav') {
        const [buffer] = await Promise.all([kontext.decodeAudioData(data.audiodata), odemceni]);
        if (zavreno) return;
        clearTimeout(casovac);
        zvuk = kontext.createBufferSource();
        zvuk.buffer = buffer;
        zvuk.connect(hlas);
        zvuk.onended = () => {
          zvuk.disconnect();
          zvuk = null;
          dalsi();
        };
        zvuk.start();
        if (aktualni.prvni) onVeta?.(aktualni.veta);
      }
    } catch { dokonci(true); }
  };
  odemceni.catch(() => dokonci(true));
  worker.onerror = () => dokonci(true);
  hlidejNacitani();
  return zavri;
}
