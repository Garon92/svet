// Věk hráče (obtížnost): 5–7 let = méně možností a jen známé státy, 8–10 let = běžně, 11+ = těžší.
// Uloží se jen v tomhle zařízení.
const KLIC = 'globus-vek';
export const VEKY = { '5-7': '5–7 let', '8-10': '8–10 let', '11+': '11 a víc' };
export function vek() {
  try {
    const v = localStorage.getItem(KLIC);
    return VEKY[v] ? v : '8-10';
  } catch {
    return '8-10';
  }
}
export function nastavVek(v) {
  if (!VEKY[v]) return;
  try { localStorage.setItem(KLIC, v); } catch { /* soukromé okno */ }
  document.dispatchEvent(new CustomEvent('globus-vek', { detail: v }));
}
