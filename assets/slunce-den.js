// Východ a západ Slunce (zjednodušený výpočet NOAA, přesnost na pár minut) pro kartu státu: kdy dnes
// v hlavním městě vyjde a zapadne Slunce (místního času) a jak dlouhý je tam den.
const RAD = Math.PI / 180;

/** Vrátí { vychod: Date, zapad: Date, delka: hodin } nebo { polarniDen } / { polarniNoc }. */
export function slunceDnes(lat, lng, datum = new Date()) {
  const den = Math.floor((Date.UTC(datum.getUTCFullYear(), datum.getUTCMonth(), datum.getUTCDate()) - Date.UTC(datum.getUTCFullYear(), 0, 0)) / 86400000);
  const g = ((2 * Math.PI) / 365) * (den - 1);
  const rovnice = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const dekl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g)
    - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const cosH = (Math.cos(90.833 * RAD) - Math.sin(lat * RAD) * Math.sin(dekl)) / (Math.cos(lat * RAD) * Math.cos(dekl));
  if (cosH < -1) return { polarniDen: true, delka: 24 };
  if (cosH > 1) return { polarniNoc: true, delka: 0 };
  const H = Math.acos(cosH) / RAD;
  const poledne = 720 - 4 * lng - rovnice; // minut UTC
  const zaklad = Date.UTC(datum.getUTCFullYear(), datum.getUTCMonth(), datum.getUTCDate());
  return { vychod: new Date(zaklad + (poledne - 4 * H) * 60000), zapad: new Date(zaklad + (poledne + 4 * H) * 60000), delka: (8 * H) / 60 };
}

/** Text do karty: „☀️ Dnes vyjde v 7:41 a zapadne v 16:02 (místního času), den trvá 8 h 21 min.“ */
export function textSlunce(lat, lng, tz) {
  const s = slunceDnes(lat, lng);
  if (s.polarniDen) return '☀️ Teď je tu polární den – Slunce celý den nezapadne.';
  if (s.polarniNoc) return '🌑 Teď je tu polární noc – Slunce celý den nevyjde.';
  const cas = (d) => d.toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit', ...(tz ? { timeZone: tz } : {}) });
  return `☀️ Dnes tu Slunce vyjde v ${cas(s.vychod)} a zapadne v ${cas(s.zapad)}${tz ? ' (místního času)' : ''} – den trvá ${Math.floor(s.delka)} h ${Math.round((s.delka % 1) * 60)} min.`;
}
