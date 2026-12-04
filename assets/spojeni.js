// Spojení dvou zařízení pro hru na dvou zařízeních. Zprávy jdou přes veřejný MQTT server (EMQX, HiveMQ nebo
// Mosquitto – zdarma, přes WebSocket); první číslice kódu hry říká, přes který, takže se obě zařízení potkají vždy
// na stejném. Posílají se jen čísla otázek, odpovědi a zabrané státy – nic osobního (žádná jména).
// Ve dvou oknech jednoho prohlížeče (a v testech) jde spojení i přes BroadcastChannel, bez internetu.
const SERVERY = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081'];
const TEMA = 'atlas-svet-globus/v1/';
const PREDPONA = 'atlas-svet-globus-';
const nahodnyText = (n = 12) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => (b % 36).toString(36)).join('');
const nahodneCislo = (od, doo) => od + (crypto.getRandomValues(new Uint32Array(1))[0] % (doo - od + 1));
// Kód 1000–3999 = server 0, 4000–6999 = server 1, 7000–9999 = server 2.
const serverKodu = (kod) => Math.min(2, Math.floor((Number(kod) - 1000) / 3000));
const kodProServer = (i) => String(nahodneCislo(1000 + i * 3000, 3999 + i * 3000));
export const novyKod = () => kodProServer(0);

// ------------------------------------------------------------------ malý klient MQTT 3.1.1 (QoS 0)
const kodovac = new TextEncoder();
const delka = (n) => {
  const out = [];
  do {
    let b = n % 128;
    n = Math.floor(n / 128);
    if (n > 0) b |= 128;
    out.push(b);
  } while (n > 0);
  return out;
};
const retezec = (s) => {
  const b = kodovac.encode(s);
  return [b.length >> 8, b.length & 255, ...b];
};
const paket = (typ, telo) => new Uint8Array([typ, ...delka(telo.length), ...telo]);

class Mqtt {
  constructor(url) { this.url = url; }

  pripoj(tema, onZprava) {
    return new Promise((ok, chyba) => {
      const ws = new WebSocket(this.url, 'mqtt');
      ws.binaryType = 'arraybuffer';
      this.ws = ws;
      const limit = setTimeout(() => { chyba(new Error('MQTT neodpovídá')); try { ws.close(); } catch { /* zavřeno */ } }, 7000);
      ws.onopen = () => ws.send(paket(0x10, [...retezec('MQTT'), 4, 2, 0, 60, ...retezec(`g-${nahodnyText(10)}`)]));
      ws.onmessage = (e) => {
        const d = new Uint8Array(e.data);
        const typ = d[0] >> 4;
        if (typ === 2) {
          if (d[3] !== 0) { clearTimeout(limit); chyba(new Error('MQTT odmítl spojení')); return; }
          ws.send(paket(0x82, [0, 1, ...retezec(tema), 0]));
        } else if (typ === 9) {
          clearTimeout(limit);
          this.ping = setInterval(() => { if (ws.readyState === 1) ws.send(new Uint8Array([0xc0, 0])); }, 30_000);
          ok();
        } else if (typ === 3) {
          let i = 1;
          for (let b = 128; b & 128; i += 1) b = d[i];
          const delkaTematu = (d[i] << 8) | d[i + 1];
          const qos = (d[0] >> 1) & 3;
          const zacatek = i + 2 + delkaTematu + (qos ? 2 : 0);
          try { onZprava(JSON.parse(new TextDecoder().decode(d.slice(zacatek)))); } catch { /* cizí zpráva */ }
        }
      };
      ws.onerror = () => { clearTimeout(limit); chyba(new Error('MQTT nejde')); };
      ws.onclose = () => { clearInterval(this.ping); this.onZavreno?.(); };
    });
  }

  posli(tema, data) {
    if (this.ws?.readyState === 1) this.ws.send(paket(0x30, [...retezec(tema), ...kodovac.encode(JSON.stringify(data))]));
  }

  zavri() {
    clearInterval(this.ping);
    try {
      if (this.ws?.readyState === 1) this.ws.send(new Uint8Array([0xe0, 0]));
      this.ws?.close();
    } catch { /* zavřeno */ }
  }
}

export class Spojeni extends EventTarget {
  constructor({ kanal = false } = {}) {
    super();
    this.kanal = kanal;
    this.otevreno = false;
    this.ja = nahodnyText(8);
    this.protistrana = null;
  }

  udalost(typ, detail = null) { this.dispatchEvent(new CustomEvent(typ, { detail })); }

  // Společné zpracování zpráv (MQTT i BroadcastChannel). Vlastní zprávy se ignorují.
  zpracuj(z) {
    if (!z || typeof z !== 'object' || z.od === this.ja) return;
    if (this.role === 'hostitel') {
      if (z.typ === 'kdo') this.posliSurove({ typ: 'jsem', od: this.ja });
      else if (z.typ === 'ahoj' && !this.protistrana) {
        this.protistrana = z.od;
        this.posliSurove({ typ: 'vitej', od: this.ja, pro: z.od });
        this.spojeno();
      } else if (z.typ === 'ahoj' && z.od !== this.protistrana) this.posliSurove({ typ: 'plno', od: this.ja, pro: z.od });
    } else {
      if (z.typ === 'vitej' && z.pro === this.ja && !this.protistrana) {
        this.protistrana = z.od;
        this.spojeno();
      } else if (z.typ === 'plno' && z.pro === this.ja) this.udalost('plno');
    }
    if (z.typ === 'jsem') this.obsazeno = true;
    if (z.typ === 'data' && z.od === this.protistrana && z.pro === this.ja) this.prijato(z.data);
    if (z.typ === 'pa' && z.od === this.protistrana) this.odpojeno();
  }

  async otevriKanal(kodHry) {
    this.kod = kodHry;
    if (this.kanal) {
      this.bc = new BroadcastChannel(`${PREDPONA}${kodHry}`);
      this.bc.onmessage = (e) => this.zpracuj(e.data);
      return;
    }
    this.mqtt = new Mqtt(SERVERY[serverKodu(kodHry)]);
    this.mqtt.onZavreno = () => { if (this.otevreno) this.odpojeno(); };
    await this.mqtt.pripoj(`${TEMA}${kodHry}`, (z) => this.zpracuj(z));
  }

  posliSurove(z) {
    if (this.bc) this.bc.postMessage(z);
    else this.mqtt?.posli(`${TEMA}${this.kod}`, z);
  }

  /** Hostitel: najde volný kód na dostupném serveru a čeká na hosta. Vrací kód. */
  async zaloz() {
    this.role = 'hostitel';
    if (this.kanal) {
      const k = novyKod();
      await this.otevriKanal(k);
      return k;
    }
    let posledniChyba = null;
    for (let server = 0; server < SERVERY.length; server += 1) {
      for (let pokus = 0; pokus < 2; pokus += 1) {
        const k = kodProServer(server);
        try {
          await this.otevriKanal(k);
        } catch (e) {
          posledniChyba = e;
          break; // tenhle server nejde – zkusit další
        }
        // Hraje už s tímhle kódem někdo jiný? Zeptat se a chvíli počkat.
        this.obsazeno = false;
        this.posliSurove({ typ: 'kdo', od: this.ja });
        await new Promise((ok) => setTimeout(ok, 700));
        if (!this.obsazeno) return k;
        this.mqtt?.zavri();
      }
    }
    throw posledniChyba || new Error('Žádný volný kód');
  }

  /** Host: připojí se ke kódu. */
  async pripoj(kodHry) {
    this.role = 'host';
    await this.otevriKanal(kodHry);
    // Hostitel nemusí první „ahoj“ zachytit (ještě se připojuje) – opakovat, dokud neodpoví.
    const zdrav = () => { if (!this.protistrana && !this.zavreno) this.posliSurove({ typ: 'ahoj', od: this.ja }); };
    zdrav();
    this.opakovani = setInterval(() => (this.protistrana ? clearInterval(this.opakovani) : zdrav()), 1500);
  }

  spojeno() {
    if (this.otevreno) return;
    clearInterval(this.opakovani);
    this.otevreno = true;
    this.udalost('spojeno');
  }

  prijato(data) {
    if (data && typeof data === 'object') this.udalost('zprava', data);
  }

  odpojeno() {
    const bylo = this.otevreno;
    this.otevreno = false;
    if (bylo) this.udalost('odpojeno');
  }

  posli(data) {
    if (!this.protistrana) return;
    this.posliSurove({ typ: 'data', od: this.ja, pro: this.protistrana, data });
  }

  zavri() {
    this.zavreno = true;
    clearInterval(this.opakovani);
    try { this.posliSurove({ typ: 'pa', od: this.ja }); } catch { /* zavřeno */ }
    this.bc?.close();
    this.mqtt?.zavri();
    this.otevreno = false;
  }
}
