// Pomocné vlákno pro obkreslení střech v jednom díle výřezu.
import { obkresli } from './obkres-strech.js?v=433f4177';

self.onmessage = ({ data }) => {
  try { postMessage(obkresli(data)); }
  catch { postMessage(null); }
};
