/* Braj Studio integration of upstream MIT-licensed code by Justin Finkelman. Visual implementation from hangtag-ui at 6a390dd3f4f2e82357276abc3edfe18054a55b24. Audio data omitted. Original copyright and license in LICENSE-UPSTREAM.txt. */
// Hangtag Slider: a length of heavy woven webbing run through a matte black cam buckle. The buckle is the thumb and
// shows the value on its plate. Drag it and the webbing ratchets through, one tick at a time, the ticks rising in
// pitch as the strap tightens; the buckle tips a little in the direction it is pulled.
//
// One file, no dependencies. Load it with a script tag and use <hangtag-slider value="68" label="Tension">.
// Read el.value; it fires input while it moves and change when it is let go. Works in forms with a name.
(() => {
function component(ht) {
const W = 400, H = 96, L = 0.07, SPAN = 0.84;   // the buckle travels from 7% to 91% of the track

class HangtagSlider extends ht.Base {
  static delegates = true;
  static formAssociated = true;
  static observedAttributes = ['value', 'min', 'max', 'step', 'disabled', 'label', 'print', 'unit'];
  static css = `
.track{position:absolute;left:0;right:0;top:14px;height:68px;display:flex;align-items:center;cursor:ew-resize;touch-action:pan-y;user-select:none;-webkit-user-select:none}
:host([disabled]) .track{cursor:not-allowed;opacity:.55}
.strap{position:relative;width:calc(100% - 14px);height:58px;overflow:hidden;display:flex;align-items:center;background-color:#F2C500;
  background-image:repeating-linear-gradient(0deg,rgba(0,0,0,.06) 0px,rgba(0,0,0,.06) 1px,transparent 1px,transparent 3px),
    repeating-linear-gradient(90deg,rgba(255,255,255,.12) 0px,rgba(255,255,255,.12) 2px,rgba(0,0,0,.04) 2px,rgba(0,0,0,.04) 4px),
    linear-gradient(180deg,#F6CE17 0%,#EFC100 50%,#E0B200 100%);
  border-top:4px solid #141415;border-bottom:4px solid #141415;box-shadow:0 7px 16px rgba(18,18,19,.16),inset 0 1px 0 rgba(255,255,255,.35),inset 0 -1px 0 rgba(0,0,0,.2)}
.strap::before,.strap::after{content:"";position:absolute;left:0;right:0;height:1px;background:repeating-linear-gradient(90deg,rgba(255,255,255,.28) 0 4px,transparent 4px 8px);pointer-events:none}
.strap::before{top:2px}.strap::after{bottom:2px}
.print{white-space:nowrap;font-size:36px;font-weight:900;font-style:italic;letter-spacing:-.025em;color:#111112;text-transform:uppercase;padding-left:14px;line-height:1;opacity:.93;text-shadow:0 1px 0 rgba(255,255,255,.18);will-change:transform;pointer-events:none}
.end{position:absolute;right:0;width:18px;height:62px;border-radius:2px 5px 5px 2px;background:linear-gradient(90deg,#27272A 0%,#151517 45%,#2D2D31 100%);box-shadow:0 6px 14px rgba(0,0,0,.28),inset 1px 0 0 rgba(255,255,255,.15)}
.clamp{position:absolute;top:50%;left:68%;width:84px;height:82px;transform:translate(-50%,-50%);border-radius:7px;display:flex;align-items:center;justify-content:center;cursor:grab;
  background:linear-gradient(180deg,#343438 0%,#1C1C1F 18%,#151517 82%,#0B0B0C 100%);
  box-shadow:0 12px 24px rgba(0,0,0,.34),0 3px 6px rgba(0,0,0,.24),inset 0 1px 1px rgba(255,255,255,.24),inset 0 -2px 2px rgba(0,0,0,.65);transition:box-shadow 140ms ease;will-change:left,transform}
.box.drag .clamp{cursor:grabbing;box-shadow:0 16px 32px rgba(0,0,0,.42),0 0 0 2px #FF4F00,inset 0 1px 1px rgba(255,255,255,.28)}
.box:has(input:focus-visible) .clamp{outline:2px solid #FF4F00;outline-offset:4px}
.clamp::before,.clamp::after{content:"";position:absolute;top:9px;bottom:9px;width:6px;border-radius:2px;background:linear-gradient(180deg,#09090A,#232326,#09090A);box-shadow:inset 0 1px 2px rgba(0,0,0,.8)}
.clamp::before{left:7px}.clamp::after{right:7px}
.plate{width:52px;height:60px;border-radius:4px;background:linear-gradient(180deg,#27272B 0%,#19191C 100%);border:1px solid rgba(255,255,255,.08);box-shadow:inset 0 2px 4px rgba(0,0,0,.45);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px}
.val{font-size:19px;font-weight:800;color:#fff;font-variant-numeric:tabular-nums;letter-spacing:-.02em;line-height:1;white-space:nowrap}
.unit{font-size:7.5px;font-weight:700;letter-spacing:.08em;color:rgba(255,255,255,.48);text-transform:uppercase}
input{position:absolute;left:0;top:14px;width:100%;height:68px;margin:0;opacity:0;pointer-events:none}`;
  get value() { return this.r ? +this.r.value : +(this.getAttribute('value') ?? 50); }
  set value(v) { if (this.r) { this.r.value = v; this.show(false); } else this.setAttribute('value', v); }
  get min() { return +(this.getAttribute('min') ?? 0); }
  get max() { return +(this.getAttribute('max') ?? 100); }
  get name() { return this.getAttribute('name'); }
  get disabled() { return this.hasAttribute('disabled'); }
  set disabled(v) { this.toggleAttribute('disabled', !!v); }
  size() { return [W, H]; }
  attributeChangedCallback(n) {
    if (!this.r) return;
    if (n === 'value' && this.touched) return;
    if (n === 'print') this.$('.print').textContent = this.printText();
    if (n === 'unit') this.show(false);
    for (const a of ['min', 'max', 'step']) if (this.hasAttribute(a)) this.r.setAttribute(a, this.getAttribute(a));
    if (n === 'value') this.r.value = this.getAttribute('value');
    this.r.disabled = this.disabled; this.r.setAttribute('aria-label', this.getAttribute('label') || 'Slider');
    this.show(false);
  }
  formResetCallback() { this.touched = false; this.r.value = this.getAttribute('value') ?? (this.min + this.max) / 2; this.show(false); }
  printText() { const p = this.getAttribute('print') ?? 'WEIGHT SECURING SYSTEM · 5,400 LBS'; return `“${p}” · “${p}” · `; }
  render() {
    return `<div class="track"><div class="strap"><div class="print"></div></div><div class="end" aria-hidden="true"></div>
<div class="clamp" aria-hidden="true"><div class="plate"><span class="val"></span><span class="unit">CLAMP</span></div></div></div>
<input type="range" part="input">`;
  }

  setup() {
    const r = this.r = this.$('input'), box = this.box, track = this.$('.track'), clamp = this.$('.clamp'), val = this.$('.val'), print = this.$('.print');
    for (const a of ['min', 'max', 'step']) if (this.hasAttribute(a)) r.setAttribute(a, this.getAttribute(a));
    r.value = this.getAttribute('value') ?? (this.min + this.max) / 2;
    r.disabled = this.disabled; r.setAttribute('aria-label', this.getAttribute('label') || 'Slider');
    print.textContent = this.printText();
    let lastStep = null, tilt = 0;
    // show the value: the buckle's place and plate, the print sliding a little with it, and a ratchet tick every 4%
    this.show = (sound = true) => {
      const f = (r.value - this.min) / ((this.max - this.min) || 1), pct = f * 100;
      clamp.style.left = `${(L + f * SPAN) * 100}%`;
      clamp.style.transform = `translate(-50%, -50%) rotate(${tilt.toFixed(2)}deg)`;
      const unit = this.getAttribute('unit') ?? '%';
      val.textContent = `${r.value}${unit}`;
      val.style.fontSize = val.textContent.length > 4 ? `${Math.max(11, 19 * 4 / val.textContent.length)}px` : '';
      print.style.transform = `translateX(${((50 - pct) * 0.55).toFixed(1)}px)`;
      r.setAttribute('aria-valuetext', `${r.value}${unit === '%' ? '%' : ' ' + unit}`);
      this.internals?.setFormValue(String(r.value));
      const step = Math.floor(pct / 4);
      if (sound && lastStep !== null && step !== lastStep) this.sfx(ht.pick('tick', 4), { rate: 0.86 + pct * 0.0032, gain: 0.85, group: 'tick', gap: 0.035 });
      lastStep = step;
    };
    this.show(false);
    // keys and screen readers work the real range input underneath
    r.addEventListener('input', () => { this.touched = true; tilt = 0; this.show(); });
    r.addEventListener('change', () => this.fire('change'));

    // the pointer: a mouse or pen moves it at once; a finger only once it has moved sideways, so the page still scrolls
    let id = null, x0 = 0, y0 = 0, px = 0, dragging = false, moved = false;
    const at = (clientX) => {
      const b = track.getBoundingClientRect(), f = ht.clamp((clientX - (b.left + b.width * L)) / (b.width * SPAN));
      const step = +(r.getAttribute('step') || 1), v = this.min + f * (this.max - this.min);
      return Math.min(this.max, Math.max(this.min, Math.round((v - this.min) / step) * step + this.min));
    };
    const set = (clientX) => {
      const v = at(clientX), dx = clientX - px; px = clientX;
      tilt = ht.calm ? 0 : Math.max(-3.2, Math.min(3.2, dx * 0.14));
      if (+r.value !== v) { r.value = v; this.touched = true; moved = true; this.show(); this.dispatchEvent(new Event('input', { bubbles: true, composed: true })); }
      else this.show(false);
    };
    const begin = (e) => { dragging = true; box.classList.add('drag'); try { track.setPointerCapture(e.pointerId); } catch {} r.focus({ preventScroll: true }); set(e.clientX); };
    track.addEventListener('pointerdown', (e) => {
      if (this.disabled || (e.pointerType === 'mouse' && e.button !== 0)) return;
      id = e.pointerId; x0 = px = e.clientX; y0 = e.clientY; moved = false; dragging = false;
      if (e.pointerType !== 'touch') { e.preventDefault(); begin(e); }
    });
    track.addEventListener('pointermove', (e) => {
      if (e.pointerId !== id) return;
      if (!dragging) { const dx = Math.abs(e.clientX - x0), dy = Math.abs(e.clientY - y0); if (dx > 6 && dx > dy) begin(e); else return; }
      set(e.clientX);
    });
    const end = (e, cancelled) => {
      if (e.pointerId !== id) return;
      if (!dragging && !cancelled && e.pointerType === 'touch') { px = e.clientX; set(e.clientX); }   // a tap sets it there
      id = null; dragging = false; box.classList.remove('drag'); tilt = 0; this.show(false);
      if (moved) this.fire('change');
      moved = false;
    };
    track.addEventListener('pointerup', (e) => end(e, false));
    track.addEventListener('pointercancel', (e) => end(e, true));
  }
}
ht.define('hangtag-slider', HangtagSlider);
}
// >>> sounds (stamped by tools/build.mjs from sounds/: edit the list in tools/build.mjs, not this block)
const SOUNDS = {
  'tick-1': '',
  'tick-2': '',
  'tick-3': '',
  'tick-4': '',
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
