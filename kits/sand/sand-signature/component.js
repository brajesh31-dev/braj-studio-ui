/* Braj Studio integration of upstream MIT-licensed code by Justin Finkelman. Visual implementation from zen-sand-ui at 214b9f0888b167f2e746e551aee67cfaf85b92ab. Audio data omitted. Original copyright and license in LICENSE-UPSTREAM.txt. */
// Zen Sand Signature: <sand-signature name="signature">. Sign with a stick in smoothed sand. The stick writes like a
// brush: linger and it cuts wide and deep, hurry and the line thins; with a pen, pressing harder cuts wider. The
// sand it moves heaps up along both sides of the line, quick flicks throw a few grains, and the line tapers as the
// stick lifts. clear() sends a rake across that smooths it all away.
// API: el.empty, el.strokes ([[x, y, r], ...] per stroke, CSS px), el.undo(), el.clear(), el.toDataURL(ink).
// Fires input after each stroke, undo and clear. Backspace undoes, Delete clears. With a name its form gets the
// signature as a PNG data URL (empty when there is none).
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
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const ease = (u) => 0.5 - 0.5 * Math.cos(Math.PI * clamp01(u));

class SandSignature extends SandTray {
  static formAssociated = true;
  formResetCallback() { this.clear(); }
  // keep the form's copy current after every change
  sync() { this.formValue(this.empty ? null : this.toDataURL()); }
  get aspect() { return 0.42; }
  init() {
    this.tabIndex = 0; this.setAttribute('role', 'img');
    if (!this.hasAttribute('aria-label')) this.setAttribute('aria-label', 'Signature pad: draw your signature in the sand');
    this.style.cursor = 'none';
    this.strokes = []; this.history = []; this.grains = []; this.pen = null; this.tip = null; this.speed = 0;
    this.addEventListener('pointerdown', e => {
      if (this.rake) return;
      Sound.wake(); this.setPointerCapture(e.pointerId); e.preventDefault();
      const p = this.pt(e);
      this.history.push(new Float32Array(this.h)); if (this.history.length > 12) this.history.shift();
      this.pen = { x: p.x, y: p.y, t: e.timeStamp, r: this.rBase * 0.55, age: 0, dx: 1, dy: 0, pts: [], v: 0 };
      this.tip = { x: p.x, y: p.y, down: true };
      this.carveTo(p.x, p.y, this.width(e, 0) * 0.8, e);
    });
    this.addEventListener('pointermove', e => {
      const p = this.pt(e);
      this.tip = { x: p.x, y: p.y, down: !!this.pen };
      if (!this.pen) return;
      for (const ce of (e.getCoalescedEvents ? e.getCoalescedEvents() : [e])) {
        const q = this.pt(ce), dt = Math.max(1, ce.timeStamp - this.pen.t) / 1000;
        const d = Math.hypot(q.x - this.pen.x, q.y - this.pen.y);
        if (d < 0.4) continue;
        this.pen.v += (d / dt - this.pen.v) * Math.min(1, dt * 18);
        this.pen.t = ce.timeStamp;
        this.carveTo(q.x, q.y, this.width(ce, this.pen.v), ce);
      }
    });
    const up = (e) => {
      if (!this.pen) return;
      // the stick lifts: the line runs on a little and tapers out, further if it was moving fast
      const P = this.pen, run = Math.min(this.rBase * 4, P.v * 0.018);
      if (run > 1) { const n = Math.ceil(run / 0.8); for (let i = 1; i <= n; i++) this.cut(P.x + P.dx * run * i / n, P.y + P.dy * run * i / n, P.r * (1 - i / n) + 0.3, P.dx, P.dy); }
      if (P.pts.length) this.strokes.push(P.pts); else this.history.pop();
      this.pen = null; if (this.tip) this.tip.down = false;
      if (e.pointerType !== 'mouse') this.tip = null;
      this.sync(); this.dispatchEvent(new Event('input', { bubbles: true }));
    };
    this.addEventListener('pointerup', up); this.addEventListener('pointercancel', up);
    this.addEventListener('pointerleave', () => { if (!this.pen) this.tip = null; });
    this.addEventListener('keydown', e => {
      if (e.key === 'Backspace') { e.preventDefault(); Sound.wake(); this.undo(); }
      if (e.key === 'Delete') { e.preventDefault(); Sound.wake(); this.clear(); }
    });
  }
  get empty() { return this.strokes.length === 0; }
  pt(e) { const b = this.c.getBoundingClientRect(); return { x: (e.clientX - b.left) / b.width * this.W, y: (e.clientY - b.top) / b.height * this.H }; }
  // How wide the stick cuts: slower is wider, a pencil's pressure widens it too.
  width(e, v) {
    const pr = e.pointerType === 'pen' && e.pressure > 0 ? 0.55 + 0.9 * e.pressure : 1;
    return this.rBase * pr * (1.3 - 0.62 * clamp01(v / 900));
  }

  layout() {
    const r = this.inner, ih = r.y1 - r.y0, W = this.W, H = this.H, ins = this.inside;
    this.rBase = Math.max(2.2, ih * 0.03);
    // the stick reaches past the tray, so the layer it is drawn on hangs over the edges
    const m = this.om = Math.round(H * 0.7), k = this.k;
    Object.assign(this.o.style, { inset: 'auto', left: -m + 'px', top: -m + 'px', width: W + 2 * m + 'px', height: H + 2 * m + 'px' });
    this.o.width = Math.round((W + 2 * m) * k); this.o.height = Math.round((H + 2 * m) * k);
    this.base = new Float32Array(W * H);
    // smoothed sand, the faintest rake lines left in it, and a baseline with a cross, pressed in lightly
    const by = r.y0 + ih * 0.7, bx0 = r.x0 + ih * 0.42, bx1 = r.x1 - ih * 0.42, cx = bx0 + ih * 0.02, cy = by - ih * 0.09, cs = ih * 0.05;
    this.baseline = { y: by, x0: bx0 + ih * 0.13, x1: bx1 };
    for (let y = r.y0; y < r.y1; y++) for (let x = r.x0; x < r.x1; x++) {
      const i = y * W + x; if (!ins[i]) continue;
      let v = this.lines(x, y, 11, 1.3) * 0.12;
      if (x > this.baseline.x0 && x < bx1) { const t = Math.abs(y + 0.5 - by) / 1.1, f = Math.min(1, (x - this.baseline.x0) / 8, (bx1 - x) / 8); v += -0.45 * Math.exp(-t * t) * f; }
      const ux = x + 0.5 - cx, uy = y + 0.5 - cy;
      for (const [a, b] of [[1, 1], [1, -1]]) {
        const al = (ux * a + uy * b) / Math.SQRT2, ac = Math.abs(ux * b - uy * a) / Math.SQRT2;
        if (Math.abs(al) < cs) v += -0.5 * Math.exp(-((ac / 1.1) ** 2)) * Math.min(1, (cs - Math.abs(al)) / 2);
      }
      this.base[i] = v;
    }
    // a resize redraws the strokes at the new size
    const old = this.strokes, sx = this.lastW ? W / this.lastW : 1; this.lastW = W;
    this.h.set(this.base); this.strokes = []; this.history = [];
    for (const s of old) { const pts = s.map(([x, y, rr]) => [x * sx, y * sx, rr * sx]); this.pen = { x: pts[0][0], y: pts[0][1], r: pts[0][2], dx: 1, dy: 0, pts: [] }; for (const [x, y, rr] of pts) { this.pen.r = rr; this.carveTo(x, y, rr, null, true); } this.strokes.push(this.pen.pts); }
    this.pen = null; this.rake = null; this.fade = null;
    this.dirty = true;
  }
  // Move the stick from where it is to (x, y), cutting all the way.
  carveTo(x, y, rt, e, exact) {
    const P = this.pen;
    const d = Math.hypot(x - P.x, y - P.y);
    if (d > 0.01) { P.dx += ((x - P.x) / d - P.dx) * 0.5; P.dy += ((y - P.y) / d - P.dy) * 0.5; const l = Math.hypot(P.dx, P.dy) || 1; P.dx /= l; P.dy /= l; }
    const n = Math.max(1, Math.ceil(d / Math.max(0.6, P.r * 0.35)));
    for (let k = 1; k <= n; k++) {
      if (!exact) P.r += (rt - P.r) * 0.12;            // the width follows, it doesn't jump
      const u = k / n; this.cut(P.x + (x - P.x) * u, P.y + (y - P.y) * u, P.r, P.dx, P.dy);
    }
    if (d < 0.01) this.cut(x, y, P.r, P.dx, P.dy);
    P.x = x; P.y = y; P.pts.push([+x.toFixed(1), +y.toFixed(1), +P.r.toFixed(2)]);
    // a quick flick throws grains off the tip
    if (e && P.v > 650 && Math.random() < (P.v - 650) / 1400) this.throwGrain(x, y, P.dx, P.dy, P.v);
  }
  // One press of the stick: a rounded groove; the sand it moves goes to the sides and a little ahead.
  cut(x, y, r, dx, dy) {
    const W = this.W, h = this.h, ins = this.inside, D = 0.75 + 0.16 * r, R2 = r * 2.2;
    const x0 = Math.max(0, Math.floor(x - R2)), x1 = Math.min(W - 1, Math.ceil(x + R2));
    const y0 = Math.max(0, Math.floor(y - R2)), y1 = Math.min(this.H - 1, Math.ceil(y + R2));
    let V = 0, wt = 0; const dep = this.dep || (this.dep = []); dep.length = 0;
    for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) {
      const i = yy * W + xx; if (!ins[i]) continue;
      const ox = xx + 0.5 - x, oy = yy + 0.5 - y, d = Math.hypot(ox, oy);
      if (d < r) {
        const q = d / r, want = this.base[i] * 0.2 - D * (1 - q * q);
        if (h[i] > want) { V += h[i] - want; h[i] = want; }
      } else if (d < R2) {
        const c = (ox * dx + oy * dy) / d;
        if (c < -0.25) continue;                         // never back into the line just cut
        const w = Math.sin(Math.PI * (d - r) / (R2 - r)) * (1 - 0.5 * Math.max(0, c));
        dep.push(i, w); wt += w;
      }
    }
    if (V > 0 && wt > 0) for (let n = 0; n < dep.length; n += 2) h[dep[n]] += V * 0.92 * dep[n + 1] / wt;
    this.dirty = true;
  }
  throwGrain(x, y, dx, dy, v) {
    const a = Math.atan2(dy, dx) + (Math.random() - 0.5) * 1.6, s = 40 + Math.random() * v * 0.12;
    this.grains.push({ x, y, z: 0, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: 30 + Math.random() * 60 });
    if (this.grains.length > 80) this.grains.shift();
  }
  undo() {
    if (this.rake || !this.history.length) return;
    this.fade = { from: new Float32Array(this.h), to: this.history.pop(), t: 0 };
    this.strokes.pop();
    Sound.play('settle', 0.14, 1.15);
    this.sync(); this.dispatchEvent(new Event('input', { bubbles: true }));
  }
  clear() {
    if (this.rake) return;
    const r = this.inner;
    this.rake = { x: r.x0 - 14, t: 0, carry: new Float32Array(this.H) };
    this.strokes = []; this.history = []; this.pen = null;
    Sound.play('sweep', 0.3, 0.9);
    this.sync(); this.dispatchEvent(new Event('input', { bubbles: true }));
  }
  // The signature as ink, for the document: variable-width strokes on a transparent image.
  toDataURL(ink = '#1f2a44', scale = 2) {
    const c = document.createElement('canvas'); c.width = this.W * scale; c.height = this.H * scale;
    const g = c.getContext('2d'); g.fillStyle = ink; g.scale(scale, scale);
    for (const s of this.strokes) for (let i = 0; i < s.length; i++) {
      const [x, y, r] = s[i], [px, py, pr] = s[Math.max(0, i - 1)], n = Math.ceil(Math.hypot(x - px, y - py) / 0.5) || 1;
      for (let k = 0; k <= n; k++) { const u = k / n; g.beginPath(); g.arc(px + (x - px) * u, py + (y - py) * u, (pr + (r - pr) * u) * 0.62, 0, 7); g.fill(); }
    }
    return c.toDataURL('image/png');
  }

  step(dt) {
    const W = this.W, H = this.H, h = this.h;
    // undo: the last line fills back in
    if (this.fade) {
      const f = this.fade; f.t += dt / 0.3; const u = ease(f.t);
      for (let i = 0; i < h.length; i++) h[i] = f.from[i] + (f.to[i] - f.from[i]) * u;
      this.dirty = true; if (f.t >= 1) this.fade = null;
    }
    // the rake: everything behind it smooth again, a berm of what it gathered just ahead
    if (this.rake) {
      const R = this.rake, r = this.inner, ins = this.inside, b = this.base;
      R.t += dt / 1.5; const nx = r.x0 - 14 + (r.x1 - r.x0 + 40) * ease(R.t);
      for (let x = Math.max(0, Math.floor(R.x)); x < Math.min(W, Math.floor(nx)); x++) for (let y = 0; y < H; y++) {
        const i = y * W + x; if (!ins[i]) continue;
        R.carry[y] = R.carry[y] * 0.985 + Math.max(0, h[i] - b[i]) * 0.5; h[i] = b[i];
      }
      R.x = nx;
      const bw = 7;
      for (let y = 0; y < H; y++) { if (R.carry[y] < 0.01) continue; for (let k = 1; k <= bw; k++) { const x = Math.floor(nx) + k, i = y * W + x; if (x < W && ins[i]) h[i] = Math.max(h[i], b[i] + R.carry[y] * 0.28 * Math.sin(Math.PI * k / (bw + 1))); } }
      this.dirty = true;
      if (R.t >= 1) { this.rake = null; h.set(this.base); }
    }
    // thrown grains: up, over, down, and a tiny pit-and-heap where each lands
    for (const g of this.grains) {
      g.x += g.vx * dt; g.y += g.vy * dt; g.vz -= 600 * dt; g.z += g.vz * dt;
      if (g.z <= 0) {
        g.dead = true; const i = Math.round(g.y) * W + Math.round(g.x);
        if (this.inside[i]) { h[i] += 0.35; if (this.inside[i + 1]) h[i + 1] += 0.15; if (this.inside[i - W]) h[i - W] += 0.12; this.dirty = true; }
      }
    }
    this.grains = this.grains.filter(g => !g.dead);
    // a light settle near the stick, so the ridges sit like sand, not clay
    if (this.pen) { const t = this.talus; this.talus = t * 2.2; this.relax(this.pen.x - 14, this.pen.x + 14, 1); this.talus = t; this.dirty = true; }
    this.sound(dt);
  }
  sound(dt) {
    if (!this.voice && Sound.buf.loop) this.voice = Sound.loop();
    if (!this.voice) return;
    const v = this.pen ? Math.min(1, this.pen.v / 700) : 0, ct = Sound.ctx.currentTime;
    this.voice.g.gain.setTargetAtTime(this.pen ? 0.05 + 0.2 * v : this.rake ? 0.18 : 0, ct, 0.04);
    this.voice.s.playbackRate.setTargetAtTime(this.rake ? 0.7 : 1.05 + 0.4 * v, ct, 0.06);
  }
  // The stick, the rake and the flying grains, drawn over the sand.
  sprites() {
    const c = this.ox, k = this.k, Hh = this.H * k;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.o.width, this.o.height);
    c.setTransform(1, 0, 0, 1, (this.om || 0) * k, (this.om || 0) * k);
    for (const g of this.grains) {
      c.fillStyle = 'rgba(60,45,25,.25)'; c.beginPath(); c.arc((g.x + g.z * 0.12) * k, (g.y + g.z * 0.16) * k, 0.9 * k, 0, 7); c.fill();
      c.fillStyle = '#e9dbbb'; c.beginPath(); c.arc(g.x * k, (g.y - g.z * 0.25) * k, 0.8 * k, 0, 7); c.fill();
    }
    if (this.tip && !this.rake) {
      // a bamboo stick held from the lower right, its tip on the sand when writing, just above it otherwise
      const lift = this.tip.down ? 0 : 1, X = this.tip.x * k, Y = this.tip.y * k, L = Hh * 0.62, ax = 0.42, ay = 0.91;
      const w0 = Hh * 0.012, w1 = Hh * 0.03;
      const shaft = (ox, oy, col) => {
        c.fillStyle = col; c.beginPath();
        c.moveTo(X + ox - ay * w0, Y + oy + ax * w0); c.lineTo(X + ox + ay * w0, Y + oy - ax * w0);
        c.lineTo(X + ox + ax * L + ay * w1, Y + oy + ay * L - ax * w1); c.lineTo(X + ox + ax * L - ay * w1, Y + oy + ay * L + ax * w1); c.fill();
      };
      const so = (2 + 7 * lift) * k;
      c.filter = `blur(${(1.5 + 2 * lift) * k}px)`; shaft(so * 1.1, so * 0.9, 'rgba(50,35,18,.32)'); c.filter = 'none';
      const g = c.createLinearGradient(X - w1, Y, X + w1, Y); g.addColorStop(0, '#b89a5e'); g.addColorStop(0.5, '#e6d29c'); g.addColorStop(1, '#a3864d');
      shaft(0, -lift * 3 * k, g);
      c.strokeStyle = 'rgba(110,85,40,.55)'; c.lineWidth = Math.max(1, k);
      for (const f of [0.38, 0.78]) { const px = X + ax * L * f, py = Y - lift * 3 * k + ay * L * f, ww = w0 + (w1 - w0) * f; c.beginPath(); c.moveTo(px - ay * ww, py + ax * ww); c.lineTo(px + ay * ww, py - ax * ww); c.stroke(); }
    }
    if (this.rake) {
      const X = this.rake.x * k, pad = this.pad * k, w = Hh * 0.06, top = pad - Hh * 0.04, bot = Hh - pad + Hh * 0.04;
      c.save();
      c.shadowColor = 'rgba(40,28,15,.45)'; c.shadowBlur = Hh * 0.05; c.shadowOffsetX = Hh * 0.03; c.shadowOffsetY = Hh * 0.035;
      const tl = Hh * 0.1, tw = Hh * 0.022, n = 7;
      c.fillStyle = '#d9c38c';
      for (let i = 0; i < n; i++) { const ty = pad + (Hh - 2 * pad) * (i + 0.5) / n; c.beginPath(); c.roundRect(X - tl, ty - tw / 2, tl, tw, tw / 2); c.fill(); }
      const g = c.createLinearGradient(X - w, 0, X + w, 0); g.addColorStop(0, '#c9b27a'); g.addColorStop(0.45, '#e8d6a2'); g.addColorStop(1, '#a88f58');
      c.fillStyle = g; c.beginPath(); c.roundRect(X - w / 2, top, w, bot - top, w / 2); c.fill();
      c.restore();
    }
  }
}
if (!customElements.get('sand-signature')) customElements.define('sand-signature', SandSignature);
})();
