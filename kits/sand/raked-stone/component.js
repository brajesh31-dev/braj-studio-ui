/* Braj Studio integration of upstream MIT-licensed code by Justin Finkelman. Visual implementation from zen-sand-ui at 214b9f0888b167f2e746e551aee67cfaf85b92ab. Audio data omitted. Original copyright and license in LICENSE-UPSTREAM.txt. */
// Zen Sand Thinking: <sand-thinking state="thinking">. An agent's working state as a rock in a round tray of sand,
// raked by nothing you can see: the sand just moves. Each state drags its own kind of line:
//   thinking  - closed rings around the rock, stepping out to the rim, then smoothed away again
//   searching - straight spokes drawn out from the rock, each a golden angle round from the last, so it never
//               looks in the same place twice
//   tool      - parallel lines that part round the rock, the way water flows past a stone
//   writing   - one line spirals out from the rock in dashes, like lines of text
// Between states the sand sweeps itself smooth in a few wide passes. Set state="idle" (or remove it) and the sand
// stops, leaving the garden as it is. A status region: it is read out as Thinking, Searching, Using a tool,
// Writing or Ready. rock="your.png" swaps the rock for any top-down cut-out with a transparent background.
//
// One file, no dependencies: the sand engine, the sounds and the rock are inside it.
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
// >>> art (stamped by tools/build.mjs from art/)
const ROCK = 'data:image/webp;base64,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';
// <<< art
const { Sound, SandTray } = window.ZenSand;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const TAU = Math.PI * 2, GOLD = Math.PI * (3 - Math.sqrt(5));
const KIND = { thinking: 'ring', searching: 'spoke', tool: 'flow', writing: 'write' };
const LABEL = { thinking: 'Thinking', searching: 'Searching', tool: 'Using a tool', writing: 'Writing' };

class SandThinking extends SandTray {
  get aspect() { return 1; }
  get padRatio() { return 0.065; }
  static get observedAttributes() { return ['thinking', 'state']; }
  attributeChangedCallback() { this.want = this.readState(); if (this.isConnected) this.aria(); }
  readState() {
    const s = this.getAttribute('state');
    if (s && KIND[s]) return s;
    return this.hasAttribute('thinking') && !s ? 'thinking' : null;
  }
  init() {
    this.setAttribute('role', 'status'); this.style.touchAction = 'auto';
    this.img = new Image();
    this.img.onload = () => { this.rockReady = true; if (this.W) { this.css = 0; this.resize(); } };
    this.img.src = this.getAttribute('rock') ? new URL(this.getAttribute('rock'), document.baseURI).href : ROCK;
    this.want = this.readState(); this.aria();
    this.rk = null; this.show = 0; this.cycle = 0;
  }
  get state() { return this.want || 'idle'; }
  set state(v) { if (KIND[v]) this.setAttribute('state', v); else { this.removeAttribute('state'); this.removeAttribute('thinking'); } }
  get thinking() { return !!this.want; }
  set thinking(v) { this.state = v ? (this.want || 'thinking') : 'idle'; }
  aria() { this.setAttribute('aria-busy', !!this.want); this.setAttribute('aria-label', LABEL[this.want] || 'Ready'); }

  layout() {
    const W = this.W, H = this.H, r = this.inner;
    this.cx = W / 2; this.cy = H / 2; this.R = (r.y1 - r.y0) / 2;
    this.small = this.R <= 60;
    this.p = this.small ? Math.max(4, this.R * 0.17) : Math.max(3, this.R * 0.075);   // groove pitch
    this.tines = this.small ? 1 : 3;                         // small: one bolder groove at a time
    this.tr = this.p * (this.small ? 0.42 : 0.34);           // tine radius
    // the stage hangs over the tray so the handle can reach past the frame
    const m = this.om = Math.round(H * 0.25), k = this.k;
    Object.assign(this.o.style, { inset: 'auto', left: -m + 'px', top: -m + 'px', width: W + 2 * m + 'px', height: H + 2 * m + 'px' });
    this.o.width = Math.round((W + 2 * m) * k); this.o.height = Math.round((H + 2 * m) * k);
    // the rock: its footprint in the sand, and its outline as a radius for each direction
    const rs = this.rs = this.R * 0.46;
    const N = 180, rad = this.rad = new Float32Array(N).fill(this.R * 0.2);
    const hold = this.hold = new Uint8Array(W * H);
    if (this.rockReady) {
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const g = c.getContext('2d'); g.drawImage(this.img, this.cx - rs, this.cy - rs, rs * 2, rs * 2);
      const a = g.getImageData(0, 0, W, H).data;
      rad.fill(0);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        if (a[(y * W + x) * 4 + 3] < 128) continue;
        hold[y * W + x] = 1;
        const dx = x + 0.5 - this.cx, dy = y + 0.5 - this.cy, b = Math.floor(((Math.atan2(dy, dx) + TAU) % TAU) / TAU * N) % N;
        rad[b] = Math.max(rad[b], Math.hypot(dx, dy));
      }
      const s = new Float32Array(N);
      for (let i = 0; i < N; i++) { let v = 0; for (let j = -4; j <= 4; j++) v = Math.max(v, rad[(i + j + N) % N] - Math.abs(j) * 0.4); s[i] = v; }
      rad.set(s);
    } else {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (Math.hypot(x + 0.5 - this.cx, y + 0.5 - this.cy) < this.R * 0.2) hold[y * W + x] = 1;
    }
    this.radAvg = rad.reduce((a, b) => a + b, 0) / N;
    // smoothed sand with the faintest old rake lines, and a little berm where the rock sits in it
    const h = this.h, ins = this.inside;
    for (let y = r.y0; y < r.y1; y++) for (let x = r.x0; x < r.x1; x++) {
      const i = y * W + x; if (!ins[i]) continue;
      const d = Math.hypot(x + 0.5 - this.cx, y + 0.5 - this.cy) - this.ringR(Math.atan2(y + 0.5 - this.cy, x + 0.5 - this.cx), 0);
      h[i] = this.lines(x, y, 14, 0.4) * 0.1 + (d > 0 ? 0.5 * Math.exp(-d / (this.p * 0.6)) : 0);
    }
    this.relax(r.x0, r.x1, 2);
    this.base = new Float32Array(h);
    this.rk = null; this.cycle = 0;
  }
  // Where a ring at distance d out from the rock lies, in direction a: hugging the rock near it,
  // rounding out to a circle further away.
  ringR(a, d) {
    const N = this.rad.length, f = ((a % TAU) + TAU) % TAU / TAU * N, i = Math.floor(f) % N, t = f - Math.floor(f);
    const rr = this.rad[i] * (1 - t) + this.rad[(i + 1) % N] * t;
    return d + rr + (this.radAvg - rr) * clamp01(d / (this.R * 0.45));
  }
  pt(a, r) { return [this.cx + Math.cos(a) * r, this.cy + Math.sin(a) * r]; }

  // ---- passes -------------------------------------------------------------------------------
  startPass() {
    const st = this.want, kind = KIND[st];
    const rk = this.rk = { st, kind, phase: 'down', t: 0, air: 0, cutting: false, tool: kind === 'write' ? 'stick' : 'rake' };
    const dir = this.cycle % 2 ? -1 : 1; this.cycle++;
    // the rake comes back turned over to clear the tray: after writing (the stick can't smooth),
    // and, quickly and in wide sweeps, between two states, so each state's lines read on their own
    const change = this.drawn && this.drawn !== st;
    if (this.smoothNext || change) {
      this.smoothNext = false; rk.tool = 'rake'; rk.kind = 'smooth'; rk.fast = change; this.cycle--;
      Object.assign(rk, { a: Math.random() * TAU, d: this.R - this.radAvg - this.smoothSpan(rk) - this.p, dir, lap: TAU, hop: null });
      this.pose(rk); return;
    }
    if (kind === 'ring') Object.assign(rk, { a: Math.random() * TAU, d: this.p * 0.9, dir, lap: TAU, hop: null });
    if (kind === 'spoke') { Object.assign(rk, { a0: Math.random() * TAU, n: 0 }); this.spokeBegin(rk); }
    if (kind === 'flow') this.flowSetup(rk, dir);
    if (kind === 'write') Object.assign(rk, { a0: Math.random() * TAU, th: 0, dir, d0: this.p * 0.7, gap: this.p * (this.small ? 1.25 : 1.2), ink: true, left: this.word() });
    this.pose(rk);
  }
  pose(rk) { rk.head = this[rk.kind + 'Pose'](rk); }
  // Lift the tool, carry it to where the next stroke starts, and set it down there.
  jumpTo(rk, kind, dur = 0.45) {
    const from = rk.head; rk.kind = kind; const to = this[kind + 'Pose'](rk);
    rk.jump = { from, to, u: 0, dur };
  }
  smoothSpan(rk) { return this.tines * this.p * (rk.fast ? 2 : 1); }
  toSmooth(rk) {
    const span = this.tines * this.p, h = rk.head;
    const a = Math.atan2(h.pts[0][1] - this.cy, h.pts[0][0] - this.cx);
    Object.assign(rk, { a, d: this.R - this.radAvg - span - this.p, dir: rk.dir || 1, lap: TAU, hop: null });
    this.jumpTo(rk, 'smooth', 0.4); rk.tool = 'rake';
    Sound.play('settle', 0.1, 0.9);
  }

  step(dt) {
    if (!this.rk && this.want) this.startPass();
    const rk = this.rk;
    if (rk) {
      rk.t += dt; rk.cutting = false;
      if (rk.phase === 'down') {                             // the tool settles onto the sand
        this.show = Math.min(1, this.show + dt / 0.15);
        if (rk.t > 0.15) { rk.phase = 'go'; rk.t = 0; if (rk.kind === 'spoke') Sound.play('reach', 0.22, 0.95 + Math.random() * 0.1); }
      } else if (rk.phase === 'go') {
        if (rk.jump) {
          const j = rk.jump; j.u = Math.min(1, j.u + dt / j.dur);
          const e = 0.5 - 0.5 * Math.cos(Math.PI * j.u), mix = (p, q) => p + (q - p) * e;
          rk.head = { ...j.to, pts: j.to.pts.map((q, i) => { const p = j.from.pts[Math.min(i, j.from.pts.length - 1)]; return [mix(p[0], q[0]), mix(p[1], q[1])]; }),
            tx: mix(j.from.tx, j.to.tx), ty: mix(j.from.ty, j.to.ty), hx: mix(j.from.hx, j.to.hx), hy: mix(j.from.hy, j.to.hy) };
          rk.air = Math.sin(Math.PI * j.u) * 0.8;
          if (j.u >= 1) {
            rk.jump = null; rk.air = 0; rk.head = j.to;
            if (rk.reach) { rk.reach = false; Sound.play('reach', 0.22, 0.92 + Math.random() * 0.16); }   // each spoke, one drawn-out swish
          }
        } else {
          this[rk.kind + 'Tick'](rk, dt);
          if (rk.cutting) this.drawn = rk.st;
          if (rk.phase === 'go' && !rk.jump) this.pose(rk);
        }
        if (rk.phase === 'go' && rk.st !== this.want && rk.t > 0.3) { rk.phase = 'up'; rk.t = 0; Sound.play('settle', 0.12, 1.05); }
      } else if (rk.phase === 'up') {                        // lifts away
        this.show = Math.max(0, this.show - dt / 0.2);
        if (this.show <= 0) { if (rk.st !== this.want) this.smoothNext = false; this.rk = null; if (!this.want) this.settle = 0.8; }
      }
      const m = this.R; this.relax(this.cx - m, this.cx + m, 1);
    }
    if (this.settle > 0) { this.settle -= dt; this.relax(this.cx - this.R, this.cx + this.R, 1); }
    this.sound();
  }
  substeps(dist) { return Math.max(1, Math.ceil(dist / Math.max(0.7, this.tr * 0.6))); }
  endPass(rk) { rk.phase = 'up'; rk.t = 0; }

  // ---- thinking: closed rings, out to the rim; then smoothed back in -----------------------
  ringTick(rk, dt) { this.lapTick(rk, dt, false); }
  smoothTick(rk, dt) { this.lapTick(rk, dt, true); }
  lapTick(rk, dt, smooth) {
    const span = smooth ? this.smoothSpan(rk) : this.tines * this.p, rMid = this.radAvg + rk.d + span / 2;
    const speed = Math.max(40, this.R * (smooth ? (rk.fast ? 4 : 2.2) : 1.3));
    const da = Math.min(0.25, speed * dt / rMid), n = this.substeps(da * rMid);
    for (let s = 0; s < n; s++) {
      rk.a += rk.dir * da / n;
      if (rk.hop) {                                          // stepping across, the tines just off the sand
        rk.hop.u = Math.min(1, rk.hop.u + da / n / 0.5);
        rk.d = rk.hop.from + (rk.hop.to - rk.hop.from) * (0.5 - 0.5 * Math.cos(Math.PI * rk.hop.u));
        if (rk.hop.u >= 1) rk.hop = null;
        continue;
      }
      if (smooth) this.smoothAt(rk.a, rk.d, span); else { this.ringAt(rk.a, rk.d, rk.dir); rk.cutting = true; }
      rk.lap -= da / n;
      if (rk.lap <= 0) {
        rk.lap = TAU;
        const out = this.R - this.radAvg - this.p * 1.2;
        if (!smooth && rk.d + 2 * span < out) rk.hop = { from: rk.d, to: rk.d + span, u: 0 };
        else if (!smooth) { rk.dir *= -1; this.toSmooth(rk); return; }
        else if (rk.d - span > -this.p * 0.5) rk.hop = { from: rk.d, to: rk.d - span, u: 0 };
        else { this.drawn = null; this.endPass(rk); return; }
      }
    }
  }
  ringAt(a, d, dir) {
    const ca = Math.cos(a), sa = Math.sin(a), tx = -sa * dir, ty = ca * dir;
    for (let k = 0; k < this.tines; k++) { const R = this.ringR(a, d + k * this.p); this.cut(this.cx + ca * R, this.cy + sa * R, this.tr, tx, ty); }
  }
  ringPose(rk) {
    const ca = Math.cos(rk.a), sa = Math.sin(rk.a), tx = -sa * rk.dir, ty = ca * rk.dir;
    const pts = []; for (let k = 0; k < this.tines; k++) pts.push(this.pt(rk.a, this.ringR(rk.a, rk.d + k * this.p)));
    return { pts, tx, ty, hx: -tx, hy: -ty };
  }
  smoothPose(rk) { return this.ringPose(rk); }
  // The rake turned over, its flat back drawn across the rings: they smooth back into the sand.
  smoothAt(a, d, span) {
    const ca = Math.cos(a), sa = Math.sin(a);
    const R0 = this.ringR(a, d - this.p * 0.6), R1 = this.ringR(a, d + span + this.p * 0.5), rm = (R0 + R1) / 2, hw = (R1 - R0) / 2 + 1;
    const x = this.cx + ca * rm, y = this.cy + sa * rm, W = this.W, h = this.h, b = this.base, ins = this.inside, hold = this.hold;
    for (let yy = Math.floor(y - hw); yy <= Math.ceil(y + hw); yy++) for (let xx = Math.floor(x - hw); xx <= Math.ceil(x + hw); xx++) {
      const i = yy * W + xx; if (!ins[i] || hold[i]) continue;
      const q = Math.hypot(xx + 0.5 - x, yy + 0.5 - y) / hw; if (q > 1) continue;
      h[i] += (b[i] - h[i]) * 0.35 * (1 - q * q);
    }
    this.dirty = true;
  }

  // ---- searching: spokes pulled out from the rock, a golden angle apart ---------------------
  spokeBegin(rk) {
    rk.ang = rk.a0 + rk.n * GOLD;
    const om = (this.tines - 1) / 2 * this.p;
    rk.s = this.ringR(rk.ang, 0) + this.tr * 0.5;
    rk.s1 = Math.sqrt(Math.max(0, (this.R - this.p * 0.9) ** 2 - om * om));
  }
  spokePose(rk) {
    const ux = Math.cos(rk.ang), uy = Math.sin(rk.ang), pts = [];
    for (let k = 0; k < this.tines; k++) { const o = (k - (this.tines - 1) / 2) * this.p; pts.push([this.cx + ux * rk.s - uy * o, this.cy + uy * rk.s + ux * o]); }
    return { pts, tx: ux, ty: uy, hx: ux, hy: uy };          // pulled: the handle leads, out past the rim
  }
  spokeTick(rk, dt) {
    const speed = Math.max(40, this.R * 1.15), ds = speed * dt, n = this.substeps(ds);
    const ux = Math.cos(rk.ang), uy = Math.sin(rk.ang);
    for (let s = 0; s < n; s++) {
      rk.s += ds / n;
      if (rk.s >= rk.s1) {
        rk.n++;
        if (rk.n >= (this.small ? 6 : 9)) { this.toSmooth(rk); return; }
        this.spokeBegin(rk); this.jumpTo(rk, 'spoke', 0.5); rk.reach = true; return;
      }
      for (let k = 0; k < this.tines; k++) {
        const o = (k - (this.tines - 1) / 2) * this.p;
        this.cut(this.cx + ux * rk.s - uy * o, this.cy + uy * rk.s + ux * o, this.tr, ux, uy);
      }
      rk.cutting = true;
    }
  }

  // ---- tool: streamlines of water flowing past a stone, bent to the rock's own outline ------
  flowSetup(rk, dir) {
    const q = this.tines > 1 ? this.p * 1.25 : this.p * 1.1, m = Math.floor((this.R - this.p) / q);
    const fa = Math.random() * TAU; rk.e = [Math.cos(fa), Math.sin(fa)];
    this.fa2 = (this.radAvg + this.p * 0.6) ** 2;
    const passes = [];
    for (let g = 0; g * this.tines < m; g++) for (const side of [1, -1]) {
      const psis = []; for (let k = 0; k < this.tines; k++) { const j = g * this.tines + k + 1; if (j <= m) psis.push(j * q * side); }
      passes.push({ psis, dir: passes.length % 2 ? -dir : dir });
    }
    Object.assign(rk, { passes, pi: 0 }); this.flowBegin(rk);
  }
  flowBegin(rk) {
    const ps = rk.passes[rk.pi], pm = Math.max(...ps.psis.map(Math.abs));
    const X = Math.sqrt(Math.max(0, (this.R - this.p * 0.8) ** 2 - pm * pm));
    rk.x = -X * ps.dir; rk.xe = X * ps.dir; rk.dir = ps.dir;
  }
  // The streamline psi of flow past a cylinder (psi = y(1 - a²/r²)), at x along the flow; then the
  // point is moved out radially so the line hugs the real rock, not a circle.
  flowPt(rk, x, psi) {
    const a2 = this.fa2, S = Math.abs(psi), sg = Math.sign(psi);
    let lo = Math.sqrt(Math.max(0, a2 - x * x)), hi = this.R * 2;
    for (let i = 0; i < 22; i++) { const y = (lo + hi) / 2; if (y * (1 - a2 / (x * x + y * y)) < S) lo = y; else hi = y; }
    const y = sg * (lo + hi) / 2, [ex, ey] = rk.e;
    const wx = x * ex - y * ey, wy = x * ey + y * ex, rc = Math.hypot(wx, wy), a = Math.atan2(wy, wx);
    const r = this.ringR(a, Math.max(0, rc - this.radAvg));
    return [this.cx + Math.cos(a) * r, this.cy + Math.sin(a) * r];
  }
  flowPose(rk) {
    const ps = rk.passes[rk.pi], pts = ps.psis.map(s => this.flowPt(rk, rk.x, s));
    const mid = ps.psis[(ps.psis.length - 1) >> 1], A = this.flowPt(rk, rk.x, mid), B = this.flowPt(rk, rk.x + rk.dir, mid);
    const l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, tx = (B[0] - A[0]) / l, ty = (B[1] - A[1]) / l;
    return { pts, tx, ty, hx: -tx, hy: -ty };
  }
  flowTick(rk, dt) {
    const speed = Math.max(40, this.R * 1.25), dx = speed * dt, n = this.substeps(dx);
    const ps = rk.passes[rk.pi];
    for (let s = 0; s < n; s++) {
      rk.x += rk.dir * dx / n;
      if ((rk.xe - rk.x) * rk.dir <= 0) {
        rk.pi++;
        if (rk.pi >= rk.passes.length) { this.toSmooth(rk); return; }
        this.flowBegin(rk); this.jumpTo(rk, 'flow', 0.45); return;
      }
      for (const psi of ps.psis) {
        const A = this.flowPt(rk, rk.x, psi), B = this.flowPt(rk, rk.x + rk.dir, psi), l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1;
        this.cut(A[0], A[1], this.tr, (B[0] - A[0]) / l, (B[1] - A[1]) / l);
      }
      rk.cutting = true;
    }
  }

  // ---- writing: a stick spirals out in dashes, like lines of text ---------------------------
  word() { return this.p * (this.small ? 0.8 : 0.75) * (2 + Math.floor(Math.random() * 6)); }
  writeD(rk) { return rk.d0 + rk.gap * rk.th / TAU; }
  writePose(rk) {
    const a = rk.a0 + rk.dir * rk.th, d = this.writeD(rk), r = this.ringR(a, d);
    const tx = -Math.sin(a) * rk.dir, ty = Math.cos(a) * rk.dir;
    // the stick leans back along the line and out of the tray, the way a hand holds it
    let hx = -tx + Math.cos(a) * 0.9, hy = -ty + Math.sin(a) * 0.9; const l = Math.hypot(hx, hy); hx /= l; hy /= l;
    return { pts: [this.pt(a, r)], tx, ty, hx, hy };
  }
  writeTick(rk, dt) {
    const speed = Math.max(36, this.R * 1.05), ds = speed * dt, n = this.substeps(ds), trw = this.tr * (this.small ? 0.95 : 0.9);
    for (let s = 0; s < n; s++) {
      const d = this.writeD(rk), r = this.ringR(rk.a0 + rk.dir * rk.th, d);
      rk.th += ds / n / r;
      if (d + rk.gap > this.R - this.radAvg - this.p * 0.9) { this.toSmooth(rk); return; }
      rk.left -= ds / n;
      if (rk.left <= 0) { rk.ink = !rk.ink; rk.left = rk.ink ? this.word() : this.p * (0.8 + Math.random() * 0.4); if (rk.ink) Sound.play('scratch', 0.16, 0.9 + Math.random() * 0.25); }
      if (rk.ink) {
        const a = rk.a0 + rk.dir * rk.th, [x, y] = this.pt(a, this.ringR(a, this.writeD(rk)));
        this.cut(x, y, trw, -Math.sin(a) * rk.dir, Math.cos(a) * rk.dir); rk.cutting = true;
      }
    }
    rk.air += ((rk.ink ? 0 : 0.3) - rk.air) * Math.min(1, dt * 18);  // the stick lifts between words
  }

  // One tine's press: a rounded groove, the sand pushed out to its sides and a little ahead.
  cut(x, y, r, dx, dy) {
    const W = this.W, h = this.h, ins = this.inside, hold = this.hold, D = 0.55 + 0.1 * r, R2 = r * 2.4;
    const x0 = Math.floor(x - R2), x1 = Math.ceil(x + R2), y0 = Math.floor(y - R2), y1 = Math.ceil(y + R2);
    let V = 0, wt = 0; const dep = this.dep || (this.dep = []); dep.length = 0;
    for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) {
      const i = yy * W + xx; if (!ins[i] || hold[i]) continue;
      const ox = xx + 0.5 - x, oy = yy + 0.5 - y, d = Math.hypot(ox, oy);
      if (d < r) { const q = d / r, want = -D * (1 - q * q); if (h[i] > want) { V += h[i] - want; h[i] = want; } }
      else if (d < R2) {
        const c = (ox * dx + oy * dy) / d; if (c < -0.25) continue;
        const w = Math.sin(Math.PI * (d - r) / (R2 - r)) * (1 - 0.5 * Math.max(0, c));
        dep.push(i, w); wt += w;
      }
    }
    if (V > 0 && wt > 0) for (let n = 0; n < dep.length; n += 2) h[dep[n]] += V * 0.95 * dep[n + 1] / wt;
    this.dirty = true;
  }
  // Two recorded loops: a soft circular drift for rings and smoothing, a flowing rush for the
  // tool's lines. Spokes and words are one-shots, played where each starts.
  sound() {
    if (!Sound.ctx) return;
    const v = this.voices || (this.voices = {});
    for (const k of ['drift', 'flow']) if (!v[k] && Sound.buf[k]) v[k] = Sound.loop(k);
    const rk = this.rk, live = rk && rk.phase === 'go' && !rk.jump;
    const want = { drift: live && (rk.kind === 'ring' && rk.cutting || rk.kind === 'smooth') ? (rk.kind === 'smooth' ? 0.09 : 0.12) : 0,
                   flow: live && rk.kind === 'flow' && rk.cutting ? 0.11 : 0 };
    const now = Sound.ctx.currentTime;
    for (const k in v) {
      v[k].g.gain.setTargetAtTime(want[k], now, 0.12);
      v[k].s.playbackRate.setTargetAtTime(k === 'drift' && rk && rk.kind === 'smooth' ? (rk.fast ? 1.15 : 0.9) : 1, now, 0.15);
    }
  }

  // The rock. Nothing rakes the sand that you can see.
  sprites() {
    const c = this.ox, k = this.k, om = this.om || 0;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.o.width, this.o.height);
    c.setTransform(k, 0, 0, k, om * k, om * k);
    if (!this.rockReady) return;
    const rs = this.rs;
    c.save();
    c.shadowColor = 'rgba(45,30,15,.42)'; c.shadowBlur = rs * 0.16; c.shadowOffsetX = rs * 0.1; c.shadowOffsetY = rs * 0.13;
    c.drawImage(this.img, this.cx - rs, this.cy - rs, rs * 2, rs * 2);
    c.restore();
  }
}
if (!customElements.get('sand-thinking')) customElements.define('sand-thinking', SandThinking);
})();
