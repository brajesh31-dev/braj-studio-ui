/* Braj Studio integration of upstream MIT-licensed code by Justin Finkelman. Visual implementation from hangtag-ui at 6a390dd3f4f2e82357276abc3edfe18054a55b24. Audio data omitted. Original copyright and license in LICENSE-UPSTREAM.txt. */
// Hangtag Progress: a loading bar under a flat acrylic faceplate with a machined chamfer round its edge, drawn by a shader
// so the glass catches the light as the pointer moves. Black hazard stripes march along the fill behind a LOADING tag;
// at a hundred the whole bar turns safety orange, says READY, and a thermal label printer whirs and cuts.
//
// One file, no dependencies. Load it with a script tag and use <hangtag-progress label="Uploading">, then call
// el.set(n) with progress from 0 to 1. Listen for hangtag:done (fires once). el.reset() for the next task.
(() => {
function component(ht) {
const W = 320, H = 40;

// the faceplate: razor flat, with only a narrow 45-degree chamfer at the edge, a diagonal sweep of glare and a rim
const FS = `
uniform vec2 uRes; uniform vec2 uLight; uniform sampler2D uBarTex;
void main() {
  float aspect = uRes.x / uRes.y;
  vec2 p = (vUv - 0.5) * vec2(aspect, 1.0) * 2.0;
  vec2 halfSz = vec2(aspect * 0.985, 0.88);
  float cornerR = 0.14;
  float d = sdRoundBox(p, halfSz, cornerR);
  float mask = smoothstep(0.022, -0.012, d);
  float shad = smoothstep(0.18, -0.02, sdRoundBox(p - vec2(0.015, -0.07), halfSz, cornerR)) * 0.14;
  if (mask < 0.001) { fragColor = vec4(0.0, 0.0, 0.0, shad); return; }
  float edgeDist = max(0.0, -d);
  float e = 0.008;
  float gx = sdRoundBox(p + vec2(e, 0.0), halfSz, cornerR) - sdRoundBox(p - vec2(e, 0.0), halfSz, cornerR);
  float gy = sdRoundBox(p + vec2(0.0, e), halfSz, cornerR) - sdRoundBox(p - vec2(0.0, e), halfSz, cornerR);
  vec2 edgeDir = normalize(vec2(gx, gy) + 1e-5);
  float chamfer = smoothstep(0.085, 0.0, edgeDist);
  vec3 N = normalize(vec3(edgeDir.x * chamfer * 0.42, edgeDir.y * chamfer * 0.48, 1.0));
  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 L1 = normalize(vec3(uLight.x * 0.85 - 0.15, uLight.y * 0.65 + 0.72, 1.25));
  float F = fresnelSchlick(max(dot(N, V), 0.0), 0.04);
  vec2 buv = vec2(vUv.x, 1.0 - vUv.y) + N.xy * vec2(0.002, 0.006);
  vec3 barCol = texture(uBarTex, clamp(buv, 0.002, 0.998)).rgb;
  float diagBand = smoothstep(0.55, 0.0, abs((vUv.x - 0.35 - uLight.x * 0.25) * 1.1 + (vUv.y - 0.5) * 0.45));
  float flatGlass = diagBand * 0.09 + ggxSpec(N, V, L1, 0.16) * 0.26;
  float topBevel = smoothstep(0.18, 0.42, N.y) * 0.24;
  vec3 col = mix(barCol, studioEnv(reflect(-V, N), uLight), F * 0.22);
  col += vec3(1.0) * (flatGlass + topBevel);
  float rim = smoothstep(0.055, 0.005, edgeDist);
  col = mix(col, vec3(0.08), rim * 0.18);
  fragColor = vec4(col * mask, max(mask, shad));
}`;
let prog;

class HangtagProgress extends ht.Base {
  static lit = true;
  static observedAttributes = ['label', 'demo', 'text', 'done-text'];
  static css = `canvas{position:absolute;inset:0;width:100%;height:100%}`;
  get value() { return this.target ?? 0; }
  size() { return [W, H]; }
  attributeChangedCallback(n) { if (!this.bar) return; if (n === 'label') this.bar.setAttribute('aria-label', this.getAttribute('label') || 'Progress'); if (n === 'demo') this.demo(); this.dirty = true; }
  render() { return `<div role="progressbar" part="bar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" style="position:absolute;inset:0"><canvas aria-hidden="true"></canvas></div>`; }

  setup() {
    const bar = this.bar = this.$('[role=progressbar]'), canvas = this.$('canvas');
    bar.setAttribute('aria-label', this.getAttribute('label') || 'Progress');
    const tex = document.createElement('canvas'); tex.width = 640; tex.height = 104; tex.getContext('2d', { willReadFrequently: true });
    let shown = 0, target = this.target = 0, phase = 0, done = false, gl = null, timer = 0;
    // feed it progress from 0 to 1. The bar eases toward it, so a jump is still travelled; jump = true goes straight there.
    this.set = (n, jump = false) => {
      const v = Math.max(0, Math.min(100, (+n || 0) * 100));
      if (v < 100) done = false;
      target = this.target = v / 100; if (jump || ht.calm) shown = v;
      bar.setAttribute('aria-valuenow', String(Math.round(v)));
      this.dirty = true;
    };
    this.reset = () => this.set(0, true);
    // the demo attribute plays a pretend load on a loop, in surges, the way a real one moves. For galleries only.
    this.demo = () => {
      clearTimeout(timer);
      if (!this.hasAttribute('demo')) return;
      let p = 0; this.set(0, true);
      const go = () => { p = Math.min(1, p + Math.random() * 0.09); this.set(p); timer = setTimeout(p >= 1 ? () => this.demo() : go, p >= 1 ? 2600 : 240); };
      timer = setTimeout(go, 500);
    };
    this.gone = () => clearTimeout(timer);
    this.demo();
    this.step = (dt) => {
      const goal = target * 100, was = shown;
      if (Math.abs(goal - shown) > 0.15) shown += (goal - shown) * 0.22; else shown = goal;
      let busy = shown !== was;   // including the last small snap onto the number, so the finished state is drawn
      if (shown >= 100 && !done) {
        done = true;
        this.sfx('done', { gap: 0.3 });
        this.emit('hangtag:done', {});
      }
      const marching = !ht.calm && shown > 0 && shown < 100;
      if (marching) { phase += dt * 42; busy = true; }   // the stripes march about one a second
      return busy;
    };
    // the printed bar under the glass: white, hazard stripes over the fill, a black tag at its end with the word on it
    const paint = (pct, ph) => {
      const g = tex.getContext('2d'), w = tex.width, h = tex.height, full = pct >= 100;
      g.clearRect(0, 0, w, h); g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, w, h);
      const pad = 8, inner = w - pad * 2;
      const word = full ? (this.getAttribute('done-text') ?? 'READY · 100%') : (this.getAttribute('text') ?? 'LOADING');
      g.font = '800 28px "Helvetica Neue", Helvetica, Arial, sans-serif';
      const tagW = Math.max(full ? 236 : 162, g.measureText(word).width + 40);
      const fillW = full ? inner : Math.max(tagW + 18, Math.min(inner - 118, inner * (pct / 100)));
      g.save(); g.beginPath(); g.roundRect(pad, pad, fillW, h - pad * 2, 3); g.clip();
      g.fillStyle = full ? '#FF4F00' : '#FFFFFF'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#121213';
      const step = 46, shift = full ? 0 : (ph % step);
      for (let x = -h - step * 2; x < fillW + h + step; x += step) {
        g.beginPath(); g.moveTo(x + shift, h); g.lineTo(x + shift + 22, h); g.lineTo(x + shift + 22 + h * 0.72, 0); g.lineTo(x + shift + h * 0.72, 0); g.closePath(); g.fill();
      }
      g.fillStyle = full ? '#FF4F00' : '#121213'; g.fillRect(pad + fillW - tagW, pad, tagW + 2, h - pad * 2);
      g.fillStyle = '#FFFFFF'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(word, pad + fillW - tagW / 2, h / 2 + 1);
      g.restore();
      if (!full) { g.fillStyle = '#121213'; g.font = '800 32px "Helvetica Neue", Helvetica, Arial, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(`${Math.round(pct)}%`, w - 22, h / 2 + 1); }
      g.strokeStyle = '#121213'; g.lineWidth = 6; g.beginPath(); g.roundRect(3, 3, w - 6, h - 6, 6); g.stroke();
    };
    this.draw = () => {
      prog ||= ht.program(FS);
      paint(shown, phase);
      gl = ht.texture(tex, gl);
      const [w, h] = this.px(canvas);
      ht.shade(canvas, w, h, prog, (g, L) => { g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, gl); g.uniform1i(L.uBarTex, 0); });
    };
  }
}
ht.define('hangtag-progress', HangtagProgress);
}
// >>> sounds (stamped by tools/build.mjs from sounds/: edit the list in tools/build.mjs, not this block)
const SOUNDS = {
  'done': '',
};
// <<< sounds
// >>> hangtag core (copied from core.js by tools/build.mjs: edit core.js, not this block)
// Hangtag UI: the core every control is built on. A copy is stamped into each control file; the first one loaded sets
// window.Hangtag and the others use it. Edit this file, then run `node tools/build.mjs` to stamp it into the controls.
// It holds the clock, the studio light that follows the pointer, the recorded sounds, a shared WebGL2 context for the
// two shader-drawn controls (the Tyvek checkbox and the acrylic progress lens), and the base class for the elements.
// The three 3D controls (toggle, tabs, toast) also carry three.js and core3d.js, which add Hangtag.THREE and Hangtag.stage().
(() => {
if (window.Hangtag) return;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
const SANS = '"Helvetica Neue", Helvetica, Inter, Arial, -apple-system, BlinkMacSystemFont, sans-serif';
const MONO = 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace';
const INK = '#121213', ORANGE = '#FF4F00';

// ---- the clock: one requestAnimationFrame loop for every element on the page. Physics runs in fixed steps of 1/60 s,
// so a reaction looks the same at any frame rate. Set Hangtag.paused and call advance(dt) to step it by hand, which is
// how the tools photograph a reaction one moment at a time.
let now = 0, raf = 0, last = -1;
const live = new Set();
const mq = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : null;
let calm = !!mq && mq.matches; mq?.addEventListener?.('change', () => { calm = mq.matches; for (const el of live) el.dirty = true; });

// ---- the studio light: a softbox that slides over everything as the pointer crosses the window. The 3D parts and the
// shader-drawn surfaces reflect it; it eases, so it never jumps.
const light = { x: -0.15, y: 0.22, tx: -0.15, ty: 0.22 };
addEventListener('pointermove', (e) => {
  light.tx = (e.clientX / Math.max(1, innerWidth) - 0.5) * 1.8;
  light.ty = -(e.clientY / Math.max(1, innerHeight) - 0.5) * 1.4;
  start();
}, { passive: true });

function run(dt) {
  now += dt;
  const dx = light.tx - light.x, dy = light.ty - light.y, k = 1 - Math.pow(0.84, dt * 60);
  let lit = false;
  if (Math.abs(dx) > 0.001 || Math.abs(dy) > 0.001) { light.x += dx * k; light.y += dy * k; lit = true; }
  for (const el of [...live]) {
    let busy = false;
    if (el.step) { el.acc = Math.min(0.25, (el.acc || 0) + dt); while (el.acc >= 1 / 60) { el.acc -= 1 / 60; if (el.step(1 / 60)) busy = true; } }
    if (busy || el.dirty || (lit && el.constructor.lit)) { el.dirty = false; try { el.draw(); } catch (e) { console.error(e); } }
  }
}
function tick(ms) {
  raf = 0; const t = ms / 1000, dt = last < 0 ? 0 : Math.min(0.05, Math.max(0, t - last)); last = t;
  if (!api.paused) run(dt);
  if (live.size) start();
}
const start = () => { if (!raf) raf = requestAnimationFrame(tick); };
const advance = (dt) => run(dt);

// ---- sound: recorded takes (ElevenLabs sound effects, cut short by the set's sound kit), carried in each control file as
// 32 kHz mono WAV. They are decoded as soon as a file loads, with an OfflineAudioContext, which needs no click, so the
// very first press already has its sound. Playback needs a real AudioContext, which browsers only start after the person
// has pressed something; the first press anywhere starts it. On unless Hangtag.sound is false; an element with the
// silent attribute makes none.
const RATE = 32000, raw = {}, bufs = {}, lastPlay = {}, lastPick = {};
let ac = null, off = null;
const bytes = (uri) => { const b = atob(uri.slice(uri.indexOf(',') + 1)), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
function addSounds(o) {
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  for (const k in o) {
    if (raw[k]) continue; raw[k] = o[k];
    try { off ||= new OAC(1, 1, RATE); off.decodeAudioData(bytes(o[k]), (b) => { bufs[k] = b; }, () => {}); } catch {}
  }
}
// true once the person has pressed or typed something on the page, which is when browsers let sound start
const awake = () => navigator.userActivation ? navigator.userActivation.hasBeenActive : woke;
let woke = false;
function audio() {
  if (!awake()) return null;
  if (!ac) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; try { ac = new AC(); } catch { return null; } }
  if (ac.state === 'suspended') ac.resume().catch(() => {});
  return ac;
}
const warm = () => { woke = true; if (api.sound) audio(); removeEventListener('pointerdown', warm, true); removeEventListener('keydown', warm, true); };
addEventListener('pointerdown', warm, true); addEventListener('keydown', warm, true);
// play a take. gap collapses bursts (a fast drag); group shares that gap between related takes.
function play(name, { gain = 1, rate = 1, delay = 0, gap = 0.03, group = name } = {}) {
  if (!api.sound) return;
  const a = audio(), b = bufs[name]; if (!a || !b) return;
  const t = performance.now() / 1000; if (t - (lastPlay[group] ?? -1) < gap) return; lastPlay[group] = t;
  const src = a.createBufferSource(); src.buffer = b; src.playbackRate.value = rate;
  const g = a.createGain(); g.gain.value = gain * api.volume;
  src.connect(g).connect(a.destination); src.start(a.currentTime + delay);
  api.heard.push({ t: now + delay, name, gain, rate });
  if (api.heard.length > 400) api.heard.splice(0, 200);
}
// one of n numbered takes (prefix-1 to prefix-n), never the same one twice in a row
function pick(prefix, n) { let i = Math.floor(Math.random() * n); if (i === lastPick[prefix]) i = (i + 1) % n; lastPick[prefix] = i; return `${prefix}-${i + 1}`; }
const jitter = (a) => 1 + (Math.random() * 2 - 1) * a;

// ---- a shared WebGL2 context for full-frame fragment shaders. A control draws into it and copies the result to its own
// 2D canvas, so any number of checkboxes and progress bars use one context.
let gl = null, glCanvas = null, vao = null;
const VS = `#version 300 es
out vec2 vUv;
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); vUv = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;
// helpers every shader gets: a smooth wave field for crinkles, rounded-box and capsule distances, GGX and Fresnel, and
// the studio the surfaces reflect (a softbox and a strip light that follow the pointer)
const GLSL = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;
float waveField(vec2 p, float seed) {
  float s = 0.0;
  s += sin(dot(p, vec2( 1.92,  1.24)) + seed * 1.7) * 0.34;
  s += sin(dot(p, vec2(-1.48,  2.15)) + seed * 2.9 + 1.1) * 0.27;
  s += sin(dot(p, vec2( 2.85, -1.62)) - seed * 2.1 + 2.4) * 0.19;
  s += sin(dot(p, vec2( 0.78,  3.45)) + seed * 3.3 + 0.5) * 0.12;
  s += sin(dot(p, vec2(-3.65, -2.18)) + seed * 1.3 + 3.7) * 0.08;
  return s * 0.5 + 0.5;
}
float sdRoundBox(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float sdCapsule2(vec2 p, vec2 a, vec2 b, float r) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h) - r; }
float ggxSpec(vec3 N, vec3 V, vec3 L, float rough) {
  vec3 H = normalize(L + V); float ndh = max(dot(N, H), 0.0); float a = rough * rough; float a2 = a * a;
  float d = ndh * ndh * (a2 - 1.0) + 1.0; return a2 / (3.1415926 * d * d + 1e-4);
}
float fresnelSchlick(float cosTheta, float F0) { return F0 + (1.0 - F0) * pow(clamp(1.0 - cosTheta, 0.0, 1.0), 5.0); }
vec3 studioEnv(vec3 R, vec2 lightPos) {
  vec3 base = vec3(0.93, 0.925, 0.905);
  vec2 boxP = R.xy - lightPos * 0.48 - vec2(-0.12, 0.28);
  float softbox = smoothstep(0.46, 0.14, sdRoundBox(boxP, vec2(0.42, 0.24), 0.08));
  float strip1 = smoothstep(0.11, 0.012, abs((R.x * 0.72 + R.y * 0.69) - (0.28 + lightPos.x * 0.25)));
  return base * 0.58 + vec3(1.00, 0.99, 0.97) * softbox * 1.05 + vec3(0.96, 0.985, 1.00) * strip1 * 0.95;
}
`;
// It draws into an OffscreenCanvas where there is one and hands each picture over with transferToImageBitmap(), which
// waits for the frame to be finished; a straight drawImage from an on-page WebGL canvas can catch it half drawn.
let offscreen = false;
function getGL() {
  if (gl === null) {
    offscreen = typeof OffscreenCanvas === 'function';
    glCanvas = offscreen ? new OffscreenCanvas(2, 2) : document.createElement('canvas');
    gl = glCanvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: !offscreen }) || false;
    if (gl) vao = gl.createVertexArray();
  }
  return gl || null;
}
function program(fs) {
  const g = getGL(); if (!g) return null;
  const sh = (type, src) => { const s = g.createShader(type); g.shaderSource(s, src); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) console.warn(g.getShaderInfoLog(s)); return s; };
  const prog = g.createProgram(); g.attachShader(prog, sh(g.VERTEX_SHADER, VS)); g.attachShader(prog, sh(g.FRAGMENT_SHADER, GLSL + fs)); g.linkProgram(prog);
  const locs = {};
  for (let i = 0, n = g.getProgramParameter(prog, g.ACTIVE_UNIFORMS); i < n; i++) { const info = g.getActiveUniform(prog, i); locs[info.name] = g.getUniformLocation(prog, info.name); }
  return { prog, locs };
}
function texture(canvas, tex) {
  const g = getGL(); if (!g) return null;
  if (!tex) {
    tex = g.createTexture(); g.bindTexture(g.TEXTURE_2D, tex);
    for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v);
  } else g.bindTexture(g.TEXTURE_2D, tex);
  g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, canvas);
  return tex;
}
// draw a program over the whole of a w by h pixel target and copy it into that canvas
function shade(target, w, h, p, set) {
  const g = getGL(); if (!g || !p) return;
  if (glCanvas.width < w || glCanvas.height < h) { glCanvas.width = Math.max(glCanvas.width, w); glCanvas.height = Math.max(glCanvas.height, h); }
  g.viewport(0, 0, w, h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT);
  g.useProgram(p.prog); g.bindVertexArray(vao);
  if (p.locs.uRes) g.uniform2f(p.locs.uRes, w, h);
  if (p.locs.uLight) g.uniform2f(p.locs.uLight, light.x, light.y);
  set(g, p.locs);
  g.drawArrays(g.TRIANGLES, 0, 3);
  const c = target.getContext('2d'); c.clearRect(0, 0, w, h);
  if (offscreen) { const bmp = glCanvas.transferToImageBitmap(); c.drawImage(bmp, 0, bmp.height - h, w, h, 0, 0, w, h); bmp.close(); }
  else c.drawImage(glCanvas, 0, glCanvas.height - h, w, h, 0, 0, w, h);
}

const BASE_CSS = `
:host{display:inline-block;position:relative;max-width:100%;vertical-align:middle;-webkit-tap-highlight-color:transparent;color:${INK};font:400 14px/1.2 ${SANS};contain:layout;-webkit-font-smoothing:antialiased}
:host([hidden]){display:none}
*{box-sizing:border-box}
.box{position:absolute;left:0;top:0;transform-origin:0 0}
canvas{display:block}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@media (prefers-reduced-motion: reduce){*,*::before,*::after{transition-duration:0.01ms!important;animation-duration:0.01ms!important}}`;

// The base for every control. Each one is drawn at one size, W by H, and the element is W pixels wide by default; give
// it any other CSS width and the whole thing scales to fit. A control gives render() (its shadow HTML), setup() (its
// listeners and state), and optionally step(dt) (one 1/60 s of physics; return true while anything is still moving) and
// draw() (paint the canvases). draw() runs only when something moved, the light moved, or this.dirty was set.
class Base extends HTMLElement {
  constructor() {
    super(); this.root = this.attachShadow({ mode: 'open', delegatesFocus: !!this.constructor.delegates });
    if (this.constructor.formAssociated && this.attachInternals) this.internals = this.attachInternals();
  }
  connectedCallback() {
    // a control built from its <option>s waits until the parser has read them
    if (!this.ready && this.constructor.fromChildren && document.readyState === 'loading') {
      if (!this.waiting) { this.waiting = true; document.addEventListener('DOMContentLoaded', () => { this.waiting = false; if (this.isConnected) this.connectedCallback(); }, { once: true }); }
      return;
    }
    if (!this.ready) {
      this.ready = true; [this.W, this.H] = this.size();
      this.root.innerHTML = `<style>${BASE_CSS}:host{width:${this.W}px;aspect-ratio:${this.W} / ${this.H}}.box{width:${this.W}px;height:${this.H}px}${this.constructor.css || ''}</style><div class="box" part="box">${this.render()}</div>`;
      this.box = this.$('.box');
      this.fit(); this.setup();
      this.sizer = new ResizeObserver(() => this.fit());
      this.seer = new IntersectionObserver((es) => { this.seen = es[es.length - 1].isIntersecting; if (this.seen) this.dirty = true; this.listen(); }, { rootMargin: '120px' });
    }
    this.sizer.observe(this); this.seer.observe(this); this.seen = true; this.dirty = true; this.listen();
  }
  disconnectedCallback() { live.delete(this); this.sizer?.disconnect(); this.seer?.disconnect(); this.gone?.(); }
  // drawn only while it is on the page and near the screen
  listen() { if (this.isConnected && this.seen) { live.add(this); start(); } else live.delete(this); }
  // the drawing is scaled to the element's width, and its canvases are given enough pixels for that size
  fit() {
    const s = (this.clientWidth || this.W) / this.W; this.scale = s; this.box.style.transform = s === 1 ? '' : `scale(${s})`;
    this.ratio = clamp(Math.min(2, window.devicePixelRatio || 1) * s, 1, 3); this.dirty = true;
  }
  // size a canvas drawn at w by h design pixels, and return its size in real pixels
  px(canvas, w = this.W, h = this.H) {
    const pw = Math.max(2, Math.round(w * this.ratio)), ph = Math.max(2, Math.round(h * this.ratio));
    if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
    return [pw, ph];
  }
  $(s) { return this.root.querySelector(s); }
  $$(s) { return [...this.root.querySelectorAll(s)]; }
  size() { return [300, 120]; } render() { return ''; } setup() {} draw() {}
  emit(type, detail) { this.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true, detail })); }
  fire(type) { this.dispatchEvent(new Event(type, { bubbles: true })); }
  // play one of this control's sounds, unless it is marked silent
  sfx(name, o) { if (!this.silent && !this.hasAttribute('silent')) play(name, o); }
}
const define = (tag, cls) => { if (!customElements.get(tag)) customElements.define(tag, cls); };

const api = window.Hangtag = {
  version: 1, paused: false, sound: true, volume: 1, heard: [],
  get now() { return now; }, get calm() { return calm; }, light,
  clamp, lerp, smoothstep, SANS, MONO, INK, ORANGE,
  advance, addSounds, play, pick, jitter, getGL, program, texture, shade, Base, define,
};
})();
// <<< hangtag core
window.Hangtag.addSounds(SOUNDS); component(window.Hangtag);
})();
