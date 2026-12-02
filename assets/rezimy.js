// Režimy čtení: pro předškoláky (víc obrázků, méně textu, všechno se čte samo) a VELKÁ TISKACÍ PÍSMENA
// pro začínající čtenáře. Pamatuje si je jen tohle zařízení.
import { nastavCteni } from './hlas.js?v=9c85103d';
import { nastavVek } from './vek.js?v=9c85103d';

const KLIC_PREDSKOLAK = 'globus-predskolak';
const KLIC_VELKA = 'globus-velka-pismena';
const cti = (k) => { try { return localStorage.getItem(k) === '1'; } catch { return false; } };
const zapis = (k, v) => { try { localStorage.setItem(k, v ? '1' : '0'); } catch { /* soukromé okno */ } };

export const predskolak = () => cti(KLIC_PREDSKOLAK);
export const velkaPismena = () => cti(KLIC_VELKA);

export function nastavPredskolak(zap) {
  zapis(KLIC_PREDSKOLAK, zap);
  document.body.classList.toggle('predskolak', zap);
  if (zap) {
    nastavCteni(true);
    nastavVek('5-7');
  }
  document.dispatchEvent(new CustomEvent('globus-rezim', { detail: { predskolak: zap } }));
}

export function nastavVelkaPismena(zap) {
  zapis(KLIC_VELKA, zap);
  document.body.classList.toggle('velka-pismena', zap);
  document.dispatchEvent(new CustomEvent('globus-rezim', { detail: { velkaPismena: zap } }));
}

// Po startu stránky: třídy podle uloženého nastavení.
export function pouzijRezimy() {
  document.body.classList.toggle('predskolak', predskolak());
  document.body.classList.toggle('velka-pismena', velkaPismena());
}
