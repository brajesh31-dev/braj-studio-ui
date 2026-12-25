/* Braj Studio integration of upstream MIT-licensed code by Justin Finkelman. Visual implementation from hangtag-ui at 6a390dd3f4f2e82357276abc3edfe18054a55b24. Audio data omitted. Original copyright and license in LICENSE-UPSTREAM.txt. */
// Hangtag Checkbox: a square patch of crinkled mint Tyvek with safety-orange bar-tacks at its four corners, drawn by a
// shader so the creases catch the light as the pointer moves. Tick it and a rubber stamp comes down: a big black X and
// a word land on the Tyvek, a size too big and then settling, with a thud. Untick it and it crackles clear.
//
// One file, no dependencies. Load it with a script tag and use <hangtag-checkbox>Verified</hangtag-checkbox>.
// Read el.checked and listen for change. Works in forms with a name. The text inside is its accessible name.
(() => {
function component(ht) {
const W = 124, H = 124;

// the Tyvek: two crinkle fields and two creases make a height map; it is lit like waxy paper, and the stamp is printed
// over it, scaled down from 136% as it lands
const FS = `
uniform vec2 uRes; uniform vec2 uLight; uniform float uSeed; uniform float uChecked; uniform sampler2D uStampTex;
float tyvekHeight(vec2 p) {
  float broad = (waveField(p * 1.45, uSeed) - 0.5) * 0.44;
  float mid = (waveField(p * 3.15 + vec2(1.4, -2.1), uSeed + 2.7) - 0.5) * 0.22;
  float crease1 = exp(-pow((p.x * 0.72 + p.y * 0.68 - 0.14 + broad * 0.55) * 4.8, 2.0)) * 0.15;
  float crease2 = exp(-pow((p.x * 0.52 - p.y * 0.85 + 0.24 + mid * 0.65) * 5.8, 2.0)) * 0.10;
  float fiber = (waveField(p * 12.5, uSeed + 5.4) - 0.5) * 0.032;
  return broad + mid + crease1 + crease2 + fiber;
}
void main() {
  vec2 p = (vUv - 0.5) * 2.0;
  vec2 boxHalf = vec2(0.84, 0.84);
  float dBox = sdRoundBox(p, boxHalf, 0.028);
  float mask = smoothstep(0.018, -0.012, dBox);
  float shad = smoothstep(0.17, -0.04, sdRoundBox(p - vec2(0.02, -0.06), boxHalf, 0.042)) * 0.22;
  vec2 ap = abs(p);
  float dTack = min(sdCapsule2(ap, vec2(0.58, 0.825), vec2(0.825, 0.825), 0.042), sdCapsule2(ap, vec2(0.825, 0.58), vec2(0.825, 0.825), 0.042));
  float tackMask = smoothstep(0.015, -0.012, dTack);
  float tackShad = smoothstep(0.06, -0.01, min(
    sdCapsule2(abs(p - vec2(0.014, -0.020)), vec2(0.58, 0.825), vec2(0.825, 0.825), 0.046),
    sdCapsule2(abs(p - vec2(0.014, -0.020)), vec2(0.825, 0.58), vec2(0.825, 0.825), 0.046))) * 0.28;
  vec3 col = vec3(0.0);
  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 L1 = normalize(vec3(uLight.x * 0.9 - 0.25, uLight.y * 0.8 + 0.65, 1.25));
  if (mask > 0.001) {
    float e = 0.016;
    float hC = tyvekHeight(p);
    vec3 N = normalize(vec3((hC - tyvekHeight(p + vec2(e, 0.0))) / e * 0.052, (hC - tyvekHeight(p + vec2(0.0, e))) / e * 0.052, 1.0));
    float diff = max(dot(N, L1), 0.0) * 0.22 + 0.80;
    float waxySpec = ggxSpec(N, V, L1, 0.62) * 0.14;
    vec3 tyvekCol = mix(vec3(0.77, 0.865, 0.825), vec3(0.85, 0.92, 0.89), clamp(hC * 0.6 + 0.5, 0.0, 1.0)) * diff;
    tyvekCol += vec3(0.98, 1.0, 0.99) * waxySpec + vec3(0.05) * smoothstep(0.06, 0.0, -dBox);
    float sc = mix(1.36, 1.0, clamp(uChecked, 0.0, 1.12));
    vec2 stUv = (p / (boxHalf * 2.0 * sc)) + 0.5;
    stUv.y = 1.0 - stUv.y;
    if (stUv.x > 0.0 && stUv.x < 1.0 && stUv.y > 0.0 && stUv.y < 1.0) {
      vec4 st = texture(uStampTex, stUv);
      tyvekCol = mix(tyvekCol, st.rgb, st.a * clamp(uChecked * 1.15, 0.0, 1.0) * 0.94);
    }
    tyvekCol *= (1.0 - tackShad);
    col = tyvekCol;
  }
  if (tackMask > 0.001) {
    float threadRib = 0.90 + 0.10 * sin((ap.x + ap.y) * 90.0);
    float hi = smoothstep(0.042, -0.01, dTack);
    vec3 tCol = vec3(1.0, 0.31, 0.02) * threadRib * (0.85 + 0.20 * hi) + vec3(1.0, 0.80, 0.68) * hi * 0.14;
    col = mix(col, tCol, tackMask);
  }
  float solid = max(mask, tackMask);
  fragColor = vec4(col * solid, clamp(max(solid, shad), 0.0, 1.0));
}`;
let prog, made = 0;
const SEEDS = [1.7, 4.9, 3.1, 6.2];

class HangtagCheckbox extends ht.Base {
  static delegates = true;
  static formAssociated = true;
  static lit = true;
  static observedAttributes = ['checked', 'disabled', 'label', 'stamp'];
  static css = `
.patch{position:absolute;inset:0;transition:transform 130ms cubic-bezier(.34,1.56,.64,1)}
@media (hover:hover){:host(:not([disabled])) .box:hover .patch{transform:translateY(-2px)}}
.box:active .patch{transform:scale(.95)}
canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer;appearance:none;-webkit-appearance:none;touch-action:manipulation}
input:disabled{cursor:not-allowed}
.box:has(input:focus-visible){outline:2px solid #FF4F00;outline-offset:2px;border-radius:4px}
:host([disabled]) .patch{opacity:.55}
slot{display:none}`;
  get checked() { return this.c ? this.c.checked : this.hasAttribute('checked'); }
  set checked(v) { if (this.c) { this.c.checked = !!v; this.sync(false); } else this.toggleAttribute('checked', !!v); }
  get disabled() { return this.hasAttribute('disabled'); }
  set disabled(v) { this.toggleAttribute('disabled', !!v); }
  get name() { return this.getAttribute('name'); }
  get value() { return this.getAttribute('value') ?? 'on'; }
  size() { return [W, H]; }
  attributeChangedCallback(n) {
    if (!this.c) return;
    if (n === 'checked' && !this.touched) { this.c.checked = this.hasAttribute('checked'); this.sync(false); }
    if (n === 'disabled') this.c.disabled = this.disabled;
    if (n === 'stamp') this.tex = null;
    this.name_(); this.dirty = true;
  }
  formResetCallback() { this.touched = false; this.c.checked = this.hasAttribute('checked'); this.sync(false); }
  name_() { this.c.setAttribute('aria-label', this.getAttribute('label') || this.textContent.trim() || 'Checkbox'); }
  render() { return `<div class="patch"><canvas aria-hidden="true"></canvas></div><input type="checkbox" part="checkbox"><slot></slot>`; }
  // the stamp: a heavy X and the word under it, black on clear, drawn once
  stampCanvas() {
    const c = document.createElement('canvas'); c.width = 280; c.height = 280;
    const g = c.getContext('2d', { willReadFrequently: true }), word = (this.getAttribute('stamp') ?? 'VERIFIED').toUpperCase();
    g.fillStyle = '#121213'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 124px "Helvetica Neue", Helvetica, Arial, sans-serif'; g.fillText('X', 140, 118);
    let s = 31; g.font = `800 ${s}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
    while (s > 12 && g.measureText(word).width > 236) { s -= 1; g.font = `800 ${s}px "Helvetica Neue", Helvetica, Arial, sans-serif`; }
    g.fillText(word, 140, 198);
    return c;
  }

  setup() {
    const c = this.c = this.$('input'), canvas = this.$('canvas');
    c.checked = this.hasAttribute('checked'); c.disabled = this.disabled; this.name_();
    new MutationObserver(() => this.name_()).observe(this, { childList: true, characterData: true, subtree: true });
    const seed = parseFloat(this.getAttribute('seed') ?? SEEDS[made++ % SEEDS.length]);   // each patch on a page is crinkled differently
    let val = c.checked ? 1 : 0, vel = 0;
    this.sync = (motion) => {
      this.internals?.setFormValue(c.checked ? this.value : null);
      if (!motion || ht.calm) { val = c.checked ? 1 : 0; vel = 0; } else if (c.checked) vel = 0.22;
      this.dirty = true;
    };
    this.sync(false);
    c.addEventListener('change', () => {
      this.touched = true; this.sync(true);
      this.sfx(c.checked ? 'stamp' : 'crinkle', { rate: ht.jitter(0.04), group: 'stamp' });
      this.fire('change');
    });
    this.step = () => {
      const target = c.checked ? 1 : 0;
      if (Math.abs(target - val) < 0.002 && Math.abs(vel) < 0.002) { val = target; vel = 0; return false; }
      vel = (vel + (target - val) * 0.26) * 0.62; val += vel; return true;
    };
    this.draw = () => {
      prog ||= ht.program(FS);
      if (!this.tex) this.tex = ht.texture(this.stampCanvas());
      const [w, h] = this.px(canvas);
      ht.shade(canvas, w, h, prog, (g, L) => {
        g.uniform1f(L.uSeed, seed); g.uniform1f(L.uChecked, val);
        g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.tex); g.uniform1i(L.uStampTex, 0);
      });
    };
  }
}
ht.define('hangtag-checkbox', HangtagCheckbox);
}
// >>> sounds (stamped by tools/build.mjs from sounds/: edit the list in tools/build.mjs, not this block)
const SOUNDS = {
  'stamp': '',
  'crinkle': '',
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
