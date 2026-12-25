// Krajina sahá od volantu před očima až k obzoru za 80 km. Logaritmická
// hloubka to zvládne, ale počítá se v každém bodě obrazu, a grafický čip proto
// vybarvuje i všechno zakryté. V husté čtvrti je to většina práce.
// Obrácená hloubka v plovoucí čárce je přesnější a zakryté plochy přeskočí.
// Potřebuje rozšíření EXT_clip_control a paměť, která není celočíselná.
// Její druh prohlížeč neprozradí, proto ho zjistí dvě skoro stejně vzdálené
// plochy. Když se rozliší, může three.js obrácenou hloubku použít.
const BLIZKO = 1e-6, ROZDIL = 1e-6;

export function presnaHloubka(platno,antialias) {
  // Kontext založí tenhle dotaz, three.js pak dostane týž. Až na průhlednost má vlastnosti, jaké by
  // žádal sám. Listí a větvičky zapisují do plátna své krytí a mezerami by prosvítalo pozadí stránky.
  const gl = platno.getContext('webgl2',{ alpha:false, depth:true, stencil:false, antialias,
    premultipliedAlpha:true, preserveDrawingBuffer:false, powerPreference:'default', failIfMajorPerformanceCaveat:false });
  const rozsah = gl?.getExtension('EXT_clip_control');
  if(!rozsah) return false;
  const cast = (druh,kod) => {
    const s = gl.createShader(druh);
    gl.shaderSource(s,'#version 300 es\nprecision highp float;\n'+kod);
    gl.compileShader(s);
    gl.attachShader(program,s);
    return s;
  };
  const program = gl.createProgram();
  const casti = [
    cast(gl.VERTEX_SHADER,'uniform float hloubka; void main(){ gl_Position=vec4(float(gl_VertexID%2)*4.-1.,float(gl_VertexID/2)*4.-1.,hloubka,1.); }'),
    cast(gl.FRAGMENT_SHADER,'uniform float barva; out vec4 bod; void main(){ bod=vec4(barva); }')];
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) return false;
  gl.useProgram(program);
  const hloubka = gl.getUniformLocation(program,'hloubka'), barva = gl.getUniformLocation(program,'barva');
  rozsah.clipControlEXT(rozsah.LOWER_LEFT_EXT,rozsah.ZERO_TO_ONE_EXT);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.GREATER);
  gl.clearDepth(0);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  for(const [h,b] of [[BLIZKO,0],[BLIZKO*(1+ROZDIL),1]]) {
    gl.uniform1f(hloubka,h);
    gl.uniform1f(barva,b);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  const bod = new Uint8Array(4);
  gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,bod);
  // Kontext se vrací v původním stavu, three.js s ním počítá.
  rozsah.clipControlEXT(rozsah.LOWER_LEFT_EXT,rozsah.NEGATIVE_ONE_TO_ONE_EXT);
  gl.disable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LESS);
  gl.clearDepth(1);
  gl.useProgram(null);
  for(const s of casti) gl.deleteShader(s);
  gl.deleteProgram(program);
  return bod[0]>127;
}
