// Pomocné vlákno pro obkreslení střech v jednom díle výřezu.
import { obkresli } from './obkres-strech.js?v=27da7ac0';

self.onmessage = ({ data }) => {
  try { postMessage(obkresli(data)); }
  catch { postMessage(null); }
};
