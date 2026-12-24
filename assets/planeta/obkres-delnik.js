// Pomocné vlákno pro obkreslení střech v jednom díle výřezu.
import { obkresli } from './obkres-strech.js?v=c98750fb';

self.onmessage = ({ data }) => {
  try { postMessage(obkresli(data)); }
  catch { postMessage(null); }
};
