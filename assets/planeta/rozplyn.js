// Nechá prvek nad hrou zmizet a vždycky ho odstraní. Úsporný režim animace i přechody ze stylů vypíná
// a na jejich konec by se čekalo marně. Kopie obrazu z přeletu tak zůstala ležet přes hru a hlavní obraz
// stál až do obnovení stránky, i když pod ním hra běžela dál.
export function rozplyn(prvek, ms) {
  const pryc = () => prvek.remove();
  const animace = prvek.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: 'ease-out', fill: 'forwards' });
  animace?.finished.then(pryc, pryc);
  setTimeout(pryc, ms + 600);
}
