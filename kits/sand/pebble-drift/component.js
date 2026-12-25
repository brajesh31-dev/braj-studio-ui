/* Braj Studio integration of upstream MIT-licensed code by Justin Finkelman. Visual implementation from zen-sand-ui at 214b9f0888b167f2e746e551aee67cfaf85b92ab. Audio data omitted. Original copyright and license in LICENSE-UPSTREAM.txt. */
// Zen Sand Toggle: <sand-toggle label="Focus mode">. A river stone resting at one end of a pill tray of raked sand.
// Switch it on and the stone glides gently along the tray: it parts the sand, which rolls off to either side and
// trails behind it as a wake. The stone is also a seal: where it rests at the "off" end it has pressed a glyph into
// the sand under it, hidden while it sits there. Switch it on and the glyph is uncovered; off, and it is covered
// again. Drag the stone part way and let go: it glides on to the nearer end.
// A switch underneath: click, Space or Enter. Read el.checked; it fires change. With a name it is sent with its form.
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
const easeInOut = (u) => 0.5 - 0.5 * Math.cos(Math.PI * u);

class SandToggle extends SandTray {
  static formAssociated = true;
  static observedAttributes = ['label'];
  attributeChangedCallback() { this.setAttribute('aria-label', this.getAttribute('label') || 'Toggle'); }
  formResetCallback() { this.checked = this.defaultOn; }
  get aspect() { return 0.44; }
  init() {
    this.tabIndex = 0; this.setAttribute('role', 'switch');
    this.on = this.defaultOn = this.hasAttribute('checked'); this.attributeChangedCallback();
    this.formValue(this.on ? this.getAttribute('value') || 'on' : null);
    this.s = this.on ? 1 : 0; this.vel = 0;
    this.setAttribute('aria-checked', this.on);
    this.addEventListener('pointerdown', e => {
      Sound.wake(); this.setPointerCapture(e.pointerId);
      this.press = { x: e.clientX, s: this.s, moved: false };
    });
    this.addEventListener('pointermove', e => {
      if (!this.press) return;
      const b = this.getBoundingClientRect(), dx = (e.clientX - this.press.x) / b.width * this.W;
      if (!this.press.moved && Math.abs(e.clientX - this.press.x) > 4) { this.press.moved = true; this.glide = null; }
      if (this.press.moved) this.dragTo = Math.min(1, Math.max(0, this.press.s + dx / this.span));
    });
    const up = () => {
      if (!this.press) return;
      const moved = this.press.moved; this.press = null; this.dragTo = null;
      this.set(moved ? this.s > 0.5 : !this.on);
    };
    this.addEventListener('pointerup', up);
    // the page took the touch for a scroll: finish a drag, but a press that never moved switches nothing
    this.addEventListener('pointercancel', () => { if (!this.press) return; const moved = this.press.moved; this.press = null; this.dragTo = null; if (moved) this.set(this.s > 0.5); });
    this.style.touchAction = 'pan-y';
    this.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); Sound.wake(); this.set(!this.on); } });
  }
  get checked() { return this.on; }
  set checked(v) { this.set(!!v); }
  set(on) {
    const was = this.on;
    this.on = on; this.setAttribute('aria-checked', on); this.formValue(on ? this.getAttribute('value') || 'on' : null);
    const to = on ? 1 : 0, dist = Math.abs(to - this.s);
    // a gentle push: eased in and out, slower for longer journeys
    if (dist > 0.001) this.glide = { from: this.s, to, t: 0, dur: 0.35 + 1.0 * dist };
    if (on !== was) this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  layout() {
    const r = this.inner, ih = r.y1 - r.y0;
    this.cy = this.H / 2;
    this.ry = ih * 0.3; this.rx = this.ry * 1.2;
    this.xa = r.x0 + ih * 0.5; this.xb = r.x1 - ih * 0.5; this.span = this.xb - this.xa;
    // start raked: three straight lines end to end
    const W = this.W, h = this.h, ins = this.inside;
    for (let y = r.y0; y < r.y1; y++) for (let x = r.x0; x < r.x1; x++) { const i = y * W + x; if (ins[i]) h[i] = this.lines(x, y, 3, 2.1); }
    // the seal's mark at the off end, under the stone if it is there
    this.stamp();
    this.press = null; this.lastCx = null;
    this.footprint(this.sx(this.s));
    this.relax(r.x0, r.x1, 6);
  }
  sx(s) { return this.xa + s * this.span; }

  // The glyph the stone presses into the sand at the off end: an open brushed circle with
  // a short stroke through its gap — a quiet power sign — carved as grooves.
  glyph(x, y) {
    const cx = this.xa, cy = this.cy, R = this.ry * 0.62, w = R * 0.17;
    const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy);
    const ang = Math.atan2(dx, -dy);                                // 0 = straight up, clockwise
    const gap = 35 * Math.PI / 180;
    let best;
    // the circle, open for 70° at the top; the brush thins toward the open ends
    if (Math.abs(ang) > gap) best = Math.abs(d - R) / (w * (0.75 + 0.25 * Math.min(1, (Math.abs(ang) - gap) / 0.9)));
    else { const e = [Math.sin(gap) * R * Math.sign(ang || 1), -Math.cos(gap) * R]; best = Math.hypot(dx - e[0], dy - e[1]) / (w * 0.75); }
    // the stroke, from just above the ring down toward its middle
    const t0 = -R * 1.12, t1 = -R * 0.2, sy = Math.min(t1, Math.max(t0, dy));
    best = Math.min(best, Math.hypot(dx, dy - sy) / (w * 0.95));
    return best < 3 ? this.groove(best) * 0.85 : 0;
  }
  stamp() {
    const W = this.W, h = this.h, ins = this.inside, cx = this.xa, cy = this.cy;
    for (let y = Math.floor(cy - this.ry * 1.1); y <= Math.ceil(cy + this.ry * 1.1); y++)
      for (let x = Math.floor(cx - this.rx * 1.1); x <= Math.ceil(cx + this.rx * 1.1); x++) {
        const i = y * W + x; if (!ins[i]) continue;
        const e = Math.hypot((x + 0.5 - cx) / (this.rx * 1.02), (y + 0.5 - cy) / (this.ry * 1.02));
        if (e > 1) continue;
        h[i] = this.dish * (e < 0.8 ? 1 : 1 - ((e - 0.8) / 0.22) ** 2 * 0.7) + this.glyph(x + 0.5, y + 0.5);
      }
    this.dirty = true;
  }
  get dish() { return -0.22; }

  // The stone sits at cx: sand inside its footprint is pressed down to a shallow dish and
  // what it displaces rolls outward, just past the rim. Moving, this pushes a low bow ahead,
  // heaps sand along both sides, and leaves a furrow behind with ridges either side: the wake.
  footprint(cx, dir = 0) {
    const W = this.W, h = this.h, ins = this.inside, cy = this.cy, rx = this.rx, ry = this.ry;
    const x0 = Math.floor(cx - rx * 1.05), x1 = Math.ceil(cx + rx * 1.05), y0 = Math.floor(cy - ry * 1.05), y1 = Math.ceil(cy + ry * 1.05);
    const share = [0.46, 0.32, 0.22];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = y * W + x; if (!ins[i]) continue;
      const ex = (x + 0.5 - cx) / rx, ey = (y + 0.5 - cy) / ry, e = Math.hypot(ex, ey);
      if (e > 1.02) continue;
      // the seal's mark is left alone: only the stone coming to rest there presses it again
      if (Math.hypot((x + 0.5 - this.xa) / (rx * 1.02), (y + 0.5 - cy) / (ry * 1.02)) <= 1) continue;
      // the dish: a little deeper in the middle, easing up to the rim
      const want = this.dish * (e < 0.8 ? 1 : 1 - ((e - 0.8) / 0.22) ** 2 * 0.7);   // flat-bottomed, easing up at the rim
      const extra = h[i] - want;
      if (extra <= 0.002) { if (extra < 0) h[i] += (want - h[i]) * 0.5; continue; }   // grooves under the stone fill in
      h[i] = want;
      // roll it outward along the line from the centre, landing in a soft band past the rim;
      // more goes to the sides than straight ahead, so a moving stone leaves ridges along its path
      let nx = ex / (e || 1), ny = ey / (e || 1);
      // the back half of a moving stone can't push sand into the path behind it: it rolls off sideways
      if (dir && nx * dir < 0) { nx = 0; ny = ny < 0 ? -1 : 1; }
      const side = 0.8 + 0.2 * Math.abs(ny);
      for (let k = 0; k < 3; k++) {
        const rr = 1.07 + k * 0.08, px = cx + nx * rx * rr, py = cy + ny * ry * rr;
        const j = Math.round(py) * W + Math.round(px);
        h[ins[j] ? j : i] += extra * side * share[k];               // against the frame it stays put
      }
      h[i] += extra * (1 - side) * 0.5;                              // and a little settles back in
    }
    this.dirty = true;
  }

  step(dt) {
    const prev = this.s;
    if (this.dragTo != null) {
      // held: the stone follows the finger, unhurried
      const k = 260, d = 2 * Math.sqrt(k);
      this.vel += (k * (this.dragTo - this.s) - d * this.vel) * dt; this.s += this.vel * dt;
    } else if (this.glide) {
      const g = this.glide; g.t += dt;
      const u = Math.min(1, g.t / g.dur);
      this.s = g.from + (g.to - g.from) * easeInOut(u);
      if (u >= 1) { this.glide = null; this.land(); }
    }
    this.s = Math.min(1, Math.max(0, this.s));
    const speed = Math.abs(this.s - prev) / Math.max(dt, 1e-3);
    if (this.dragTo == null) this.vel = (this.s - prev) / Math.max(dt, 1e-3);
    // press the footprint along the way, a cell at a time so the wake is continuous
    const cx = this.sx(this.s);
    if (this.lastCx == null) this.lastCx = cx;
    const n = Math.ceil(Math.abs(cx - this.lastCx));
    const dir = Math.sign(cx - this.lastCx);
    for (let i = 1; i <= n; i++) this.footprint(this.lastCx + (cx - this.lastCx) * i / n, dir);
    this.lastCx = cx;
    // the sand settles: the bow and the side ridges slump gently into a wake
    const win = this.rx * 2.6;
    this.relax(Math.min(cx - win, this.moved[0] - 3), Math.max(cx + win, this.moved[1] + 3), 2);
    this.sound(dt, speed);
    this.stone = [cx, this.cy, this.rx, this.ry];
    this.moss = null;
  }
  land() {
    // back at the off end the seal presses its mark again, under the stone
    if (this.s === 0) this.stamp();
    Sound.play('stone', 0.22, 0.85 + Math.random() * 0.06);
    setTimeout(() => Sound.play('settle', 0.22, 0.9), 90);
  }
  sound(dt, speed) {
    // the sand hissing under the stone, swelling and fading with its speed
    if (!this.voice && Sound.buf.loop) this.voice = Sound.loop();
    if (!this.voice) return;
    this.hush = (this.hush || 0) + (Math.min(1.2, speed) - (this.hush || 0)) * Math.min(1, dt * 10);
    this.voice.g.gain.setTargetAtTime(Math.pow(this.hush * 0.8, 0.9) * 0.55, Sound.ctx.currentTime, 0.05);
    this.voice.s.playbackRate.setTargetAtTime(0.62 + this.hush * 0.22, Sound.ctx.currentTime, 0.08);
  }
}
if (!customElements.get('sand-toggle')) customElements.define('sand-toggle', SandToggle);
})();
