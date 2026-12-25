/* Braj Studio integration of upstream MIT-licensed code by Justin Finkelman. Visual implementation from zen-sand-ui at 214b9f0888b167f2e746e551aee67cfaf85b92ab. Audio data omitted. Original copyright and license in LICENSE-UPSTREAM.txt. */
// Zen Sand Slider: <sand-slider value="40" label="Volume">. A bamboo rake in a tray of sand. Drag right and its
// four tines cut grooves and push a little bow wave of sand ahead; pull back and its back drags the sand level.
// Double-click rakes the tray flat. A slider underneath: arrow keys, Page Up and Down, Home and End.
// Read el.value; it fires input while it moves and change when it comes to rest. With a name it is sent with its form.
//
// One file, no dependencies: the visual sand engine is inside it.
(() => {
// >>> zen sand core (stamped by tools/build.mjs from core.js: edit core.js, not this)
// The Zen Sand core: the engine every control in the set is built on. A tray is a walnut frame holding a
// height field of sand, simulated at one cell per CSS pixel in JavaScript and lit on the GPU (WebGL2). Controls
// extend SandTray, carve the field, and may draw stones in the shader and sprites on an overlay canvas. Sound effects
// are omitted in this visual-only edition.
//
// This file is the source. tools/build.mjs stamps a copy into every control file, so each file works alone.
// The first one loaded sets window.ZenSand; the others find it there and reuse it.
(() => {
if (window.ZenSand) return;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
/* Visual-only compatibility interface; no audio resources, fetching or playback. */
const Sound = { buf: Object.create(null), ctx: null, on: false, add(){}, wake(){}, play(){}, loop(){return null}, toggle(){return false} };

const VERT = `#version 300 es
in vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uH;      // sand height, one texel per sim cell
uniform vec2 uRes;         // canvas size in device pixels
uniform vec2 uSim;         // sim grid size in cells
uniform float uPad;        // frame thickness, device pixels
uniform vec4 uStone;       // stone centre and radii, device pixels (rx = 0: no stone)
uniform vec4 uMoss;        // moss centre, radius, feather, device pixels
uniform vec2 uShape;       // stone shape: x = 0 ellipse (zw = radii), 1 rounded slab (zw = half size, y = corner radius)
uniform float uLift;       // how high the stone sits: scales its shadow (1 = resting)
uniform vec2 uStoneA;      // opacity of the stone and of its shadow (1, 1 = solid)
uniform vec4 uSt[4];       // up to four more stones, ellipses: centre and radii, device pixels
uniform vec4 uStP[4];      // and for each: lift, stone opacity, shadow opacity
uniform int uNSt;
out vec4 o;
const vec3 L = vec3(-0.6255, -0.4237, 0.6558);
float hash(vec2 p) {                               // integer hash: no visible pattern on any GPU
  // straight from float to uint, and >> 8u at the end: ivec->uvec casts and float(h & mask)
  // both came out as 0 on an NVIDIA driver, which silently removed all the grain
  uvec2 q = uvec2(floor(p) + 65536.), f = uvec2(fract(p) * 4096.);
  uint h = q.x * 1973u + q.y * 9277u + f.x * 26699u + f.y * 104729u;
  h ^= h >> 13u; h *= 0x5bd1e995u; h ^= h >> 15u; h *= 0x27d4eb2du; h ^= h >> 16u;
  return float(h >> 8u) * (1. / 16777216.);
}
float vnoise(vec2 p) {                             // smooth value noise for the stone's mottling
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float H(vec2 s) { return texture(uH, s / uSim).r; }
// One stone over the sand: its soft shadow, then its body, lit by the same light.
vec3 stone(vec3 col, vec2 p, vec4 S, vec2 shp, float lift, vec2 A) {
    // the stone's outline: d < 0 inside, in device px; g points outward; t runs 0 at the rim to 1 on top
    vec2 rel = p - S.xy, sh = vec2(0.19, 0.24) * S.w * lift;
    float d, ds, t; vec2 gr;
    if (shp.x < 0.5) {
      vec2 e = rel / S.zw; float r = length(e);
      d = (r - 1.) * S.w; gr = e / max(r, 1e-4);
      ds = (length((rel - sh) / (S.zw * 1.04)) - 1.) * S.w;
      t = 1. - r;
    } else {
      float cr = shp.y;
      vec2 q = abs(rel) - S.zw + cr;
      d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - cr;
      gr = (q.x > 0. && q.y > 0.) ? normalize(q) * sign(rel) : (q.x > q.y ? vec2(sign(rel.x), 0.) : vec2(0., sign(rel.y)));
      vec2 q2 = abs(rel - sh) - S.zw * 1.04 + cr;
      ds = length(max(q2, 0.)) + min(max(q2.x, q2.y), 0.) - cr;
      t = clamp(-d / (cr * 0.85), 0., 1.);
    }
    // soft shadow cast down and to the right
    col *= 1. - 0.42 * A.y * (1. - smoothstep(-0.45 * S.w * min(lift, 1.5), 0.25 * S.w * max(1., lift), ds));
    if (d < 0. && A.x > 0.) {
      vec3 sn;
      if (shp.x < 0.5) { vec2 e = rel / S.zw; float z = sqrt(max(0., 1. - dot(e, e))); sn = normalize(vec3(e, z * 1.35)); }
      else { float z = sqrt(max(0., 1. - (1. - t) * (1. - t))); sn = normalize(vec3(gr * (1. - t), z * 1.35)); }
      vec2 e = rel / S.zw;
      float sl = max(0., dot(sn, L));
      float mot = 0.86 + 0.24 * vnoise(e * 3.2 + 7.) + 0.06 * hash(p);
      vec3 st = vec3(92., 94., 96.) / 255. * mot * (0.38 + 0.8 * sl);
      st += pow(max(0., dot(reflect(-L, sn), vec3(0, 0, 1))), 18.) * 0.16;   // satin sheen
      float edge = clamp(-d / 1.2, 0., 1.);
      col = mix(col, st, edge * A.x);
    }
  return col;
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  float fr = uRes.y * 0.5;
  float cxo = clamp(p.x, fr, uRes.x - fr);
  vec2 dvo = vec2(p.x - cxo, p.y - fr);
  float dout = length(dvo) - fr;
  float alpha = clamp(0.5 - dout, 0., 1.);
  if (alpha <= 0.) { o = vec4(0.); return; }
  float rr = (uRes.y - 2. * uPad) * 0.5;
  float cxi = clamp(p.x, uPad + rr, uRes.x - uPad - rr);
  float di = length(vec2(p.x - cxi, p.y - (uPad + rr))) - rr;
  float g = 0.9 + 0.2 * hash(p);
  float px = uRes.y / 208.;                          // one sim-height-208 pixel, for line widths
  vec3 col;
  if (di > 0.) {                                     // walnut frame, soft top-left bevel
    float bev = 1. - min(1., di / (uPad * 0.9));
    float lit = dot(dvo, L.xy) / fr;
    float s = (0.62 + 0.25 * -lit * (1. - bev) + 0.18 * bev) * (0.9 + 0.2 * hash(p * 0.37 + 9.1));
    col = vec3(96., 70., 50.) / 255. * s;
    if (di < 1.5 * px) col *= 0.55;
  } else {
    vec2 s = p / uRes * uSim;
    float hc = H(s);
    float sc = 1.5 * uSim.y / 120.;
    vec3 n = vec3(-(H(s + vec2(1, 0)) - H(s - vec2(1, 0))) * sc, -(H(s + vec2(0, 1)) - H(s - vec2(0, 1))) * sc, 1.);
    n.xy += (vec2(hash(p + 17.3), hash(p + 41.9)) - 0.5) * 0.14;
    n = normalize(n);
    float lit = max(0., dot(n, L));
    float occl = 0.78 + 0.22 * min(1., -di / (uPad * 0.6));
    float crest = 1. + clamp(hc * 0.06, -0.12, 0.07);
    vec3 sand = vec3(240., 225., 196.) / 255.;
    vec3 moss = vec3(150., 166., 84.) / 255.;
    float m = uMoss.z > 0. ? 1. - smoothstep(uMoss.z - uMoss.w, uMoss.z, length(p - uMoss.xy)) : 0.;
    m *= 0.92 + 0.16 * vnoise(p / (14. * px));        // moss takes unevenly
    vec3 alb = mix(sand, moss, clamp(m, 0., 1.));
    col = alb * (0.42 + 0.72 * lit) * occl * g * crest;
    float sp = hash(p * 1.731 + 3.3);
    if (sp > 0.98) col *= vec3(0.8, 0.78, 0.76); else if (sp < 0.02) col = col * 0.6 + vec3(100., 96., 88.) / 255.;
    if (uStone.z > 0.) col = stone(col, p, uStone, uShape, uLift, uStoneA);
    for (int i = 0; i < uNSt; i++) col = stone(col, p, uSt[i], vec2(0.), uStP[i].x, uStP[i].yz);
  }
  o = vec4(min(col, 1.) * alpha, alpha);
}`;

// Shared GL program per page (one per canvas context, but compiled from the same source).
class SandTray extends HTMLElement {
  constructor() { super(); if (this.constructor.formAssociated) this.internals = this.attachInternals(); }
  get reduced() { return reduced.matches; }
  // the form value, for the controls that have one (formAssociated)
  formValue(v) { this.internals?.setFormValue(v); }
  disconnectedCallback() { this.running = false; }
  connectedCallback() {
    if (this.c) { if (!this.running) { this.running = true; this.last = performance.now(); requestAnimationFrame(this.tick); } return; }
    this.style.cssText += ';display:block;position:relative;touch-action:none;outline:none;-webkit-tap-highlight-color:transparent';
    this.c = document.createElement('canvas'); this.c.style.cssText = 'display:block;width:100%;height:auto;pointer-events:none';   // events come from the element itself
    this.o = document.createElement('canvas'); this.o.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
    this.append(this.c, this.o);
    this.ox = this.o.getContext('2d');
    this.initGL();
    this.stone = null; this.moss = null;
    this.init?.();
    this.resize(); new ResizeObserver(() => this.resize()).observe(this);
    this.running = true; this.last = performance.now(); this.tick = this.tick.bind(this); requestAnimationFrame(this.tick);
  }
  get aspect() { return 0.2; }
  initGL() {
    const gl = this.gl = this.c.getContext('webgl2', { premultipliedAlpha: true, antialias: false });
    if (!gl) { this.nogl = true; this.u = {}; return; }   // no WebGL2: the control still works, it just isn't drawn
    const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(s); return s; };
    const pr = this.prog = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr);
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    this.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.u = Object.fromEntries(['uH', 'uRes', 'uSim', 'uPad', 'uStone', 'uMoss', 'uShape', 'uLift', 'uStoneA', 'uNSt'].map(n => [n, gl.getUniformLocation(pr, n)]));
  }
  resize() {
    const css = this.clientWidth || 300, dpr = Math.min(2, devicePixelRatio || 1);
    if (this.css === css) return; this.css = css;
    const W = Math.round(css), H = Math.round(css * this.aspect);
    this.W = W; this.H = H; this.k = dpr;
    this.c.width = this.o.width = Math.round(W * dpr); this.c.height = this.o.height = Math.round(H * dpr);
    this.pad = Math.max(3, Math.round(H * (this.padRatio ?? 0.12)));
    this.h = new Float32Array(W * H);
    this.inside = new Uint8Array(W * H);
    const r = this.inner, rr = (r.y1 - r.y0) / 2;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const cx = Math.min(Math.max(x + 0.5, r.x0 + rr), r.x1 - rr);
      if (Math.hypot(x + 0.5 - cx, y + 0.5 - (r.y0 + rr)) < rr - 0.5) this.inside[y * W + x] = 1;
    }
    this.talus = 0.115 * 208 / Math.max(H, 60);       // steepest slope the sand holds, per cell
    this.moved = [W, 0]; this.dirty = true;
    const gl = this.gl; if (gl) { gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, W, H, 0, gl.RED, gl.FLOAT, null); }
    this.layout?.();
    this.spriteKey = null;
  }
  get inner() { return { x0: this.pad, x1: this.W - this.pad, y0: this.pad, y1: this.H - this.pad }; }

  // Straight raked lines, n of them across the tray, wandering slightly like a hand on the rake.
  lines(x, y, n, seed = 0) {
    const { y0, y1 } = this.inner, p = (y1 - y0) / n, w = p * 0.28; let v = 0;
    for (let l = 0; l < n; l++) {
      const yc = y0 + p * (l + 0.5) + Math.sin(x * 0.022 + l * 1.7 + seed) * p * 0.05 + Math.sin(x * 0.074 + l + seed) * p * 0.02;
      const t = (y - yc) / w;
      if (t > 3 || t < -3) continue;
      v += this.groove(t);
    }
    return v;
  }
  // One raked groove seen across it: a rounded trough with a low ridge either side.
  groove(t) { const at = t < 0 ? -t : t; return -1.0 * Math.exp(-t * t * 1.3) + 0.4 * Math.exp(-((at - 1.25) ** 2) * 3); }
  // Push `extra` sand from cell i ahead in direction dir (+1/-1 along x), landing k0..k0+reach
  // cells away and spread across ±spread rows: the bow wave in front of whatever moved it.
  push(i, extra, dir, k0, reach, spread) {
    const W = this.W, h = this.h, ins = this.inside;
    if (!this.kw || this.kw.length !== reach + 1) { const a = [0]; let t = 0; for (let k = 1; k <= reach; k++) { const u = k / (reach + 1); a[k] = u * (1 - u) * (1 - u); t += a[k]; } this.kw = a.map(v => v / t); }
    for (let dy = -spread; dy <= spread; dy++) {
      const wy = extra * 0.95 * (1 - Math.abs(dy) / (spread + 1)) / (spread + 1);
      for (let k = 1; k <= reach; k++) {
        let j = i + dy * W + dir * (k0 + k);
        // sand pushed into the rim piles up against it instead of vanishing
        for (let n = 0; n < k0 + k && !ins[j]; n++) j -= dir;
        if (ins[j]) h[j] += wy * this.kw[k];
      }
    }
  }
  // Sand slides downhill until no step is steeper than the talus slope. `wall` (a column) blocks it.
  relax(xa, xb, iters, wall = -9) {
    const { y0, y1 } = this.inner, W = this.W, h = this.h, ins = this.inside, T = this.talus, xs = this.xsmooth || 0, hold = this.hold;
    xa = Math.max(this.inner.x0, Math.floor(xa)); xb = Math.min(this.inner.x1 - 1, Math.ceil(xb));
    let lo = W, hi = 0;
    for (let it = 0; it < iters; it++) {
      for (let y = y0; y < y1 - 1; y++) for (let x = xa; x < xb; x++) {
        const i = y * W + x; if (!ins[i] || (hold && hold[i])) continue;
        let j = i + 1;
        if (ins[j] && x !== wall && !(hold && hold[j])) {
          const d = h[i] - h[j], ex = (d < 0 ? -d : d) - T;
          if (ex > 0) { const m = d > 0 ? ex * 0.22 : -ex * 0.22; h[i] -= m; h[j] += m; if (ex > 2e-3) { if (x < lo) lo = x; if (x > hi) hi = x; } }
          // a little smoothing along x: grooves that run along x are untouched, seams across them fade
          if (xs) { const m = (h[i] - h[j]) * xs; h[i] -= m; h[j] += m; }
        }
        j = i + W;
        if (ins[j] && !(hold && hold[j])) {
          const d = h[i] - h[j], ex = (d < 0 ? -d : d) - T;
          if (ex > 0) { const m = d > 0 ? ex * 0.22 : -ex * 0.22; h[i] -= m; h[j] += m; if (ex > 2e-3) { if (x < lo) lo = x; if (x > hi) hi = x; } }
        }
      }
    }
    if (hi >= lo) { this.moved = [lo, hi]; this.dirty = true; } else this.moved = [W, 0];
  }
  render() {
    if (this.nogl) return;
    const gl = this.gl, k = this.k;
    const key = this.stone ? this.stone.map(v => v.toFixed(2)).join() + '|' + (this.stoneShape || [0, 0]).join() + '|' + (this.lift ?? 1).toFixed(3) + '|' + (this.stoneA || [1, 1]).map(v => v.toFixed(3)).join() : '';
    const st = this.stones || [];                        // [x, y, rx, ry, lift, a, shadow] each
    const skey = st.map(v => v.map(n => n.toFixed(3)).join()).join('|');
    const mkey = this.moss ? this.moss.map(v => v.toFixed(1)).join() : '';
    if (this.dirty || key !== this.stoneKey || skey !== this.stonesKey || mkey !== this.mossKey) {
      gl.bindTexture(gl.TEXTURE_2D, this.tex);
      if (this.dirty) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.W, this.H, gl.RED, gl.FLOAT, this.h);
      gl.viewport(0, 0, this.c.width, this.c.height);
      gl.useProgram(this.prog);
      gl.uniform1i(this.u.uH, 0); gl.uniform2f(this.u.uRes, this.c.width, this.c.height);
      gl.uniform2f(this.u.uSim, this.W, this.H); gl.uniform1f(this.u.uPad, this.pad * k);
      const s = this.stone || [0, 0, 0, 0]; gl.uniform4f(this.u.uStone, s[0] * k, s[1] * k, s[2] * k, s[3] * k);
      const sp = this.stoneShape || [0, 0]; gl.uniform2f(this.u.uShape, sp[0], sp[1] * k); gl.uniform1f(this.u.uLift, this.lift ?? 1);
      const sa = this.stoneA || [1, 1]; gl.uniform2f(this.u.uStoneA, sa[0], sa[1]);
      if (!this.u.uSt) { this.u.uSt = gl.getUniformLocation(this.prog, 'uSt'); this.u.uStP = gl.getUniformLocation(this.prog, 'uStP'); }
      const a = new Float32Array(16), b = new Float32Array(16);
      st.slice(0, 4).forEach((v, i) => { a.set([v[0] * k, v[1] * k, v[2] * k, v[3] * k], i * 4); b.set([v[4], v[5], v[6], 0], i * 4); });
      gl.uniform4fv(this.u.uSt, a); gl.uniform4fv(this.u.uStP, b); gl.uniform1i(this.u.uNSt, Math.min(4, st.length));
      const m = this.moss || [0, 0, 0, 1]; gl.uniform4f(this.u.uMoss, m[0] * k, m[1] * k, m[2] * k, m[3] * k);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      this.dirty = false; this.stoneKey = key; this.stonesKey = skey; this.mossKey = mkey;
    }
  }
  tick(now) {
    if (!this.running) return;
    const dt = Math.min(0.033, (now - this.last) / 1000); this.last = now;
    this.step(dt);
    this.render();
    this.sprites?.();
    requestAnimationFrame(this.tick);
  }
}

window.ZenSand = { Sound, SandTray, version: 1 };
})();
// <<< zen sand core
// >>> sounds (stamped by tools/build.mjs from sounds/)
/* Audio registration omitted. */
// <<< sounds
const { Sound, SandTray } = window.ZenSand;

class SandSlider extends SandTray {
  static formAssociated = true;
  static observedAttributes = ['label'];
  attributeChangedCallback() { this.setAttribute('aria-label', this.getAttribute('label') || 'Slider'); }
  num(n, d) { const v = parseFloat(this.getAttribute(n)); return Number.isFinite(v) ? v : d; }
  get min() { return this.num('min', 0); }
  get max() { const m = this.num('max', 100); return m > this.min ? m : this.min + 100; }
  get inc() { const s = this.num('step', 1); return s > 0 ? s : 1; }   // the step attribute (step() is the sim's)
  // the rake works in 0..1 along the tray; value is that, in min..max and on a step
  frac(v) { return Math.min(1, Math.max(0, (v - this.min) / (this.max - this.min))); }
  snap(f) { const v = this.min + f * (this.max - this.min), s = this.inc; return +Math.min(this.max, Math.max(this.min, Math.round((v - this.min) / s) * s + this.min)).toFixed(10); }
  init() {
    this.tabIndex = 0; this.setAttribute('role', 'slider');
    this.setAttribute('aria-valuemin', this.min); this.setAttribute('aria-valuemax', this.max); this.attributeChangedCallback();
    this.v = this.frac(this.num('value', this.min)); this.formValue(String(this.value)); this.target = this.v; this.vel = 0;
    this.speed = 0; this.moving = 0; this.xsmooth = 0.2;
    // a finger only takes the rake once it has moved sideways, so the page still scrolls past the tray
    this.style.touchAction = 'pan-y';
    this.addEventListener('pointerdown', e => {
      Sound.wake();
      if (e.pointerType === 'touch') { this.pend = { x: e.clientX, y: e.clientY, id: e.pointerId }; return; }
      this.setPointerCapture(e.pointerId); this.drag = true; this.fromPointer(e);
    });
    this.addEventListener('pointermove', e => {
      const p = this.pend;
      if (p) { const dx = e.clientX - p.x, dy = e.clientY - p.y; if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy)) return; this.pend = null; this.setPointerCapture(p.id); this.drag = true; }
      if (this.drag) this.fromPointer(e);
    });
    this.addEventListener('pointerup', e => { if (this.pend) { this.pend = null; this.fromPointer(e); } this.drag = false; this.target = Math.min(1, Math.max(0, this.target)); });
    this.addEventListener('pointercancel', () => { this.pend = null; this.drag = false; this.target = Math.min(1, Math.max(0, this.target)); });
    this.addEventListener('dblclick', () => { Sound.wake(); this.target = 0; this.sweeping = true; Sound.play('sweep', 0.8); });
    this.addEventListener('keydown', e => {
      Sound.wake();
      const st = this.inc / (this.max - this.min), pg = Math.max(st, 0.1);
      const k = { ArrowRight: st, ArrowUp: st, ArrowLeft: -st, ArrowDown: -st, PageUp: pg, PageDown: -pg }[e.key];
      if (k) { this.target = this.frac(this.snap(Math.min(1, Math.max(0, this.target + k)))); e.preventDefault(); }
      if (e.key === 'Home') { this.target = 0; e.preventDefault(); } if (e.key === 'End') { this.target = 1; e.preventDefault(); }
    });
  }
  get value() { return this.snap(this.v); }
  set value(v) { this.target = this.frac(+v); if (!this.W) this.v = this.target; }
  formResetCallback() { this.value = this.num('value', this.min); }
  layout() {
    const r = this.inner;
    this.pitch = (r.y1 - r.y0) / 4;
    // rake the starting grooves the way a drag does, so there is no seam where a drag begins
    this.prevX = Math.round(this.rakeX(0)) - Math.round(this.H * 0.2);
    for (let v = 0; v <= this.v; v += 0.012) { this.carveTo(v); const x = this.rakeX(v); this.relax(x - this.H * 0.9, x + this.H * 0.9, 3, this.prevX); }
    this.carveTo(this.v); this.relax(r.x0, r.x1, 12, this.prevX);
  }
  rakeX(v) { const r = this.inner, m = this.H * 0.2; return r.x0 + m + v * (r.x1 - r.x0 - 2 * m); }
  fromPointer(e) {
    const b = this.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * this.W;
    const r = this.inner, m = this.H * 0.2;
    this.target = Math.min(1.06, Math.max(-0.06, (x - r.x0 - m) / (r.x1 - r.x0 - 2 * m)));   // past the end: the rake hits the rim
  }
  // The rake passes column x heading dir (+1: tines carve; -1: its back drags the sand level).
  sweepColumn(x, dir) {
    const { y0, y1 } = this.inner, W = this.W, h = this.h, ins = this.inside;
    const reach = Math.max(4, Math.round(this.H * 0.12)), spread = Math.round(this.pitch * 0.5), k0 = Math.round(this.H * 0.085);
    for (let y = y0; y < y1; y++) {
      const i = y * W + x; if (!ins[i]) continue;
      const want = dir > 0 ? this.lines(x, y, 4) : 0;
      const extra = h[i] - want; h[i] = want;
      if (extra > 0) this.push(i, extra, dir, k0, reach, spread);
    }
    this.dirty = true;
  }
  carveTo(v) {
    const x = Math.round(this.rakeX(v));
    const a = this.prevX, b = x;
    if (b > a) for (let c = a; c <= b; c++) this.sweepColumn(c, 1);
    if (b < a) for (let c = a; c > b; c--) this.sweepColumn(c, -1);
    this.prevX = b;
  }
  step(dt) {
    // dragging: the rake stays under the finger (stiff, critically damped); keys and the sweep: softer
    const k = this.drag ? 2400 : this.sweeping ? 140 : 300, z = this.drag || this.sweeping ? 1 : 0.82;
    const d = 2 * Math.sqrt(k) * z, n = Math.ceil(dt / 0.004), hh = dt / n;
    for (let i = 0; i < n; i++) { this.vel += (k * (this.target - this.v) - d * this.vel) * hh; this.v += this.vel * hh; }
    // the rim: one knock when the rake arrives, none while it is held against it
    if (this.v < 0) { if (this.vel < -0.35 && this.rim !== 0) this.knock(-this.vel); this.rim = 0; this.v = 0; this.vel = Math.abs(this.vel) * 0.1; }
    if (this.v > 1) { if (this.vel > 0.35 && this.rim !== 1) this.knock(this.vel); this.rim = 1; this.v = 1; this.vel = -Math.abs(this.vel) * 0.1; }
    if (this.v > 0.02 && this.v < 0.98) this.rim = null;
    const goal = Math.min(1, Math.max(0, this.target));
    const wasMoving = this.vel !== 0;
    if (Math.abs(goal - this.v) < 1e-4 && Math.abs(this.vel) < 1e-3) { this.v = goal; this.vel = 0; this.sweeping = false; }
    this.carveTo(this.v);
    const rx = this.rakeX(this.v), win = this.H * 0.9;
    this.relax(Math.min(rx - win, this.moved[0] - 4), Math.max(rx + win, this.moved[1] + 4), 3, this.prevX);
    this.sound(dt);
    const val = this.value;
    if (val !== this.lastV) {
      const first = this.lastV === undefined; this.lastV = val;
      this.setAttribute('aria-valuenow', val); this.formValue(String(val));
      if (!first) this.dispatchEvent(new Event('input', { bubbles: true }));
    }
    if (wasMoving && this.vel === 0) this.dispatchEvent(new Event('change', { bubbles: true }));
  }
  knock(speed) { Sound.play('tap', Math.min(1, 0.25 + speed * 0.3), 0.92 + Math.random() * 0.16); }
  sound(dt) {
    const sp = Math.abs(this.vel);
    this.speed += (sp - this.speed) * Math.min(1, dt * 18);
    if (!this.voice && Sound.buf.loop) this.voice = Sound.loop();
    if (this.voice) {
      this.voice.g.gain.setTargetAtTime(Math.min(1, Math.pow(this.speed * 0.8, 0.8)) * 0.75, Sound.ctx.currentTime, 0.03);
      this.voice.s.playbackRate.setTargetAtTime(0.8 + Math.min(0.45, this.speed * 0.4), Sound.ctx.currentTime, 0.05);
    }
    this.moving = sp > 0.12 ? Math.min(1, this.moving + dt * 3) : this.moving;
    if (this.moving > 0.25 && sp < 0.02) { Sound.play('settle', 0.35 + this.moving * 0.4, 0.95 + Math.random() * 0.1); this.moving = 0; }
    if (sp < 0.02) this.moving = Math.max(0, this.moving - dt);
  }
  sprites() {
    const lean = Math.max(-0.1, Math.min(0.1, -this.vel * 0.06)), x = this.rakeX(this.v);
    const key = x.toFixed(2) + '|' + lean.toFixed(3);
    if (key === this.spriteKey) return; this.spriteKey = key;
    const c = this.ox, k = this.k, H = this.H * k, pad = this.pad * k, pitch = this.pitch * k, X = x * k;
    c.clearRect(0, 0, this.o.width, this.o.height);
    const w = H * 0.07, top = pad - H * 0.04, bot = H - pad + H * 0.04;
    c.save();
    c.translate(X, H / 2); c.transform(1, 0, Math.tan(lean), 1, 0, 0); c.translate(-X, -H / 2);
    c.shadowColor = 'rgba(40,28,15,.45)'; c.shadowBlur = H * 0.05; c.shadowOffsetX = H * 0.03; c.shadowOffsetY = H * 0.035;
    const tl = H * 0.16, tw = H * 0.032;
    c.fillStyle = '#d9c38c';
    for (let i = 0; i < 4; i++) { const ty = pad + pitch * (i + 0.5); c.beginPath(); c.roundRect(X - tl, ty - tw / 2, tl, tw, tw / 2); c.fill(); }
    const g = c.createLinearGradient(X - w, 0, X + w, 0);
    g.addColorStop(0, '#c9b27a'); g.addColorStop(0.45, '#e8d6a2'); g.addColorStop(1, '#a88f58');
    c.fillStyle = g; c.beginPath(); c.roundRect(X - w / 2, top, w, bot - top, w / 2); c.fill();
    c.shadowColor = 'transparent';
    c.strokeStyle = 'rgba(90,70,35,.6)'; c.lineWidth = Math.max(1, H * 0.008);
    for (let i = 1; i < 4; i++) { const y = top + (bot - top) * i / 4; c.beginPath(); c.moveTo(X - w / 2, y); c.lineTo(X + w / 2, y); c.stroke(); }
    c.restore();
  }
}
if (!customElements.get('sand-slider')) customElements.define('sand-slider', SandSlider);
})();
