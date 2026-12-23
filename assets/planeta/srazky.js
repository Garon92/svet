// Jediný průchod instancovaných kapek. WebGPU je volitelné, načítá se až při srážkách.
// Stejné souřadnice používá i varianta pro základní WebGL2 renderer.
import * as T from '../vendor/three-187/three.module.js';
import { generator } from './prostor.js?v=c689c52b';

const wgsl = `
struct Stav {
  oko: mat4x4f,
  cas: f32, snih: f32, voda: f32, svetlo: f32,
  poloha: vec4f,
  unos: vec4f,
}
@group(0) @binding(0) var<uniform> s: Stav;
struct Vystup {
  @builtin(position) bod: vec4f,
  @location(0) alpha: f32,
  @location(1) uv: vec2f,
}
@vertex fn vrchol(@builtin(vertex_index) n: u32, @location(0) nahoda: vec3f) -> Vystup {
  let rohy = array<vec2f,6>(vec2f(-1,-1),vec2f(1,-1),vec2f(-1,1),vec2f(-1,1),vec2f(1,-1),vec2f(1,1));
  let uv = rohy[n];
  let v = vec3f(s.unos.x, mix(-12.,-1.7,s.snih)*s.cas, s.unos.y);
  let p = (fract(nahoda + (v-s.poloha.xyz)/22.)-.5)*22.;
  let d = length(p);
  let k = smoothstep(.5,2.,d)*(1.-smoothstep(8.,11.,d));
  var q = s.oko * vec4f(p + vec3f(s.snih*.21*sin(s.cas+nahoda.y*77.),0.,0.),1.);
  let r = max(.008,d*.0015);
  q = q + vec4f(uv.x*r*(.5+s.snih)-uv.y*.022*(1.-s.snih),uv.y*mix(.145,r*1.52,s.snih),0.,0.);
  q.z = .5 * (q.z+q.w);
  var vystup: Vystup;
  vystup.bod = q;
  vystup.alpha = k*s.voda*mix(.245,.78,s.snih)*s.svetlo;
  vystup.uv = uv;
  return vystup;
}
@fragment fn barva(v: Vystup) -> @location(0) vec4f {
  let a = v.alpha * (1.-smoothstep(.38,1.,length(v.uv)));
  return vec4f(vec3f(.83,.93,1.)*a,a);
}`;

async function gpu(vrstva, castice, konec, ztrata) {
  const adapter = await navigator.gpu?.requestAdapter();
  if (!adapter || konec()) return;
  const device = await adapter.requestDevice();
  const context = vrstva.getContext('webgpu');
  let zavreno = false;
  function zrus() {
    zavreno = true;
    context?.unconfigure();
    device.destroy();
  }
  try {
    if (!context || konec()) { zrus(); return; }
    device.lost.then(() => { if (!zavreno) ztrata(); });
    const format = navigator.gpu.getPreferredCanvasFormat();
    context.configure({ device, format, alphaMode: 'premultiplied' });
    const modul = device.createShaderModule({ code: wgsl });
    const michani = { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' };
    const pipeline = await device.createRenderPipelineAsync({
      layout: 'auto',
      vertex: { module: modul, entryPoint: 'vrchol', buffers: [{ arrayStride: 12, stepMode: 'instance',
        attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x3' }] }] },
      fragment: { module: modul, entryPoint: 'barva', targets: [{ format, blend: { color: michani, alpha: michani } }] },
    });
    if (konec()) { zrus(); return; }
    const body = device.createBuffer({ size: castice.byteLength, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST });
    device.queue.writeBuffer(body, 0, castice);
    const data = new Float32Array(28);
    const pole = device.createBuffer({ size: data.byteLength, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    const uniformy = device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: pole } }] });
    function vykresli(oko, stav, kamera) {
      oko.toArray(data);
      data.set([stav.cas, Number(stav.snih), stav.voda, .45 + stav.den * .55, kamera.x, kamera.y, kamera.z], 16);
      data.set([stav.unosX*2.7,stav.unosZ*2.7],24);
      device.queue.writeBuffer(pole, 0, data);
      const prikazy = device.createCommandEncoder();
      const pass = prikazy.beginRenderPass({ colorAttachments: [{ view: context.getCurrentTexture().createView(),
        clearValue: [0, 0, 0, 0], loadOp: 'clear', storeOp: 'store' }] });
      pass.setPipeline(pipeline);
      pass.setVertexBuffer(0, body);
      pass.setBindGroup(0, uniformy);
      pass.draw(6, castice.length / 3);
      pass.end();
      device.queue.submit([prikazy.finish()]);
    }
    return { vykresli, zrus };
  } catch { zrus(); }
}

function kapky(castice) {
  const geometrie = new T.BufferGeometry();
  geometrie.setAttribute('position', new T.BufferAttribute(castice, 3));
  const material = new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { unos: {value:new T.Vector2()}, stav: { value: new T.Vector4() }, oko: { value: new T.Matrix4() }, poloha: { value: new T.Vector3() } },
    vertexShader: `
      #include <common>
      #include <logdepthbuf_pars_vertex>
      uniform vec4 stav;
      uniform mat4 oko;
      uniform vec2 unos;
      uniform vec3 poloha;
      varying float sila;
      void main(){
        vec3 v=vec3(unos.x, mix(-12.,-1.7,stav.y)*stav.x, unos.y);
        vec3 p=(fract(position+(v-poloha)/22.)-.5)*22.;
        float d=length(p);
        sila=smoothstep(.5,2.,d)*(1.-smoothstep(8.,11.,d))*stav.z*stav.w;
        p.x+=stav.y*.21*sin(stav.x+position.y*77.);
        gl_Position=oko*vec4(p,1.);
      #include <logdepthbuf_vertex>

        gl_PointSize=clamp(mix(96.,29.,stav.y)/max(1.,d),3.,28.);
      }`,
    fragmentShader: `
      #include <logdepthbuf_pars_fragment>
      uniform vec4 stav;
      varying float sila;
      void main(){
      #include <logdepthbuf_fragment>

        vec2 p=gl_PointCoord-.5;
        p.x=mix((p.x-.15*p.y)*8.,p.x,stav.y);
        gl_FragColor=vec4(.83,.93,1.,sila*mix(.28,.8,stav.y)*(1.-smoothstep(.15,.5,length(p))));
      }`,
  });
  const body = new T.Points(geometrie, material);
  body.frustumCulled = false;
  body.renderOrder = 20;
  return body;
}

export function srazky(platno, uspora, signal) {
  const rng = generator('srazky');
  const castice = Float32Array.from({ length: 3 * (uspora ? 2300 : 6400) }, rng);
  const vrstva = document.createElement('canvas'), gl = kapky(castice);
  const oko = new T.Matrix4(), poloha = new T.Vector3();
  vrstva.className = 'zp-srazky';
  vrstva.hidden = true;
  platno.after(vrstva);
  let pokus = false, grafika, aktivni = false;
  function zrus() {
    grafika?.zrus();
    grafika = null;
    vrstva.hidden = true;
  }
  signal.addEventListener('abort', () => {
    zrus();
    vrstva.remove();
    gl.removeFromParent();
    gl.material.dispose(); gl.geometry.dispose();
  });
  function priprav(scena, kamera, stav, pocatek) {
    aktivni = stav.voda > .023;
    gl.visible = aktivni && !grafika;
    vrstva.hidden = !aktivni || !grafika;
    if (!aktivni) return;
    if (!pokus) {
      pokus = true;
      gpu(vrstva, castice, () => signal.aborted, zrus).then((g) => {
        if (signal.aborted) g?.zrus();
        else grafika = g;
      }).catch(zrus);
    }
    poloha.copy(kamera.position).add(pocatek);
    oko.makeRotationFromQuaternion(kamera.quaternion).invert().premultiply(kamera.projectionMatrix);
    if (!grafika) {
      if (gl.parent !== scena) scena.add(gl);
      const u = gl.material.uniforms;
      u.stav.value.set(stav.cas, +stav.snih, stav.voda, .45 + stav.den * .55);
      u.unos.value.set(stav.unosX*2.7,stav.unosZ*2.7);
      u.oko.value.copy(oko);
      u.poloha.value.copy(poloha);
    } else {
      if (vrstva.width !== platno.width) vrstva.width = platno.width;
      if (vrstva.height !== platno.height) vrstva.height = platno.height;
      try { grafika.vykresli(oko, stav, poloha); } catch { zrus(); }
    }
  }
  return { priprav, vrstva, zdroj: () => grafika ? 'WebGPU' : 'WebGL2', odpoj: () => gl.removeFromParent() };
}
