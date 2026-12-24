// Pomocné vlákno: hledání letadel na velkém letišti trvá i sekundy, přistání na něj nečeká.
// První zpráva je celý úkol, druhá kříže, které mezitím našlo druhé takové vlákno.
import { letadlaNaSnimku, najdiKrize } from './letadla-snimek.js?v=ca992a1f';

let predej;
const krize = new Promise(ok => { predej = ok; });
self.onmessage = async ({ data: { ukol, jenKrize, nalezene } }) => {
  if (!ukol) return predej(nalezene);
  try { postMessage(jenKrize ? najdiKrize(...ukol) : await letadlaNaSnimku(...ukol, krize)); }
  catch { postMessage(null); }
};
