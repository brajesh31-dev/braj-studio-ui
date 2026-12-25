/* Braj Studio integration of upstream MIT-licensed code by Justin Finkelman. Visual implementation from hangtag-ui at 6a390dd3f4f2e82357276abc3edfe18054a55b24. Audio data omitted. Original copyright and license in LICENSE-UPSTREAM.txt. */
// Hangtag Toast: a notification sealed in an inflated clear polybag, drawn in three.js from a Blender cloth simulation.
// Call show() and a plump air-pillow bag drops in with a crinkle: a black card inside carries the message, the film
// over it bulges, catches the studio light along its shoulders and has a crimped heat-seal round the edge. It tilts
// towards the pointer, gives when pressed, and after a few seconds slides away.
//
// One file, no dependencies (three.js and the bag's shape are inside it). Load it with a script tag, put
// <hangtag-toast></hangtag-toast> where toasts should appear, and call el.show('Saved', 'Order packed').
(() => {
function component(ht) {
const W = 288, H = 154;

// the bag scene, built once per page and shared by every toast on it
function polybag(st) {
  const { THREE } = st;
  // the bag's front film: a grid of points from a Blender cloth simulation of a sealed bag under internal pressure
  const raw = Uint8Array.from(atob(MESH), (c) => c.charCodeAt(0)).buffer, dv = new DataView(raw);
  const nx = dv.getInt32(0, true), ny = dv.getInt32(4, true), bw = dv.getFloat32(8, true), bh = dv.getFloat32(12, true);
  const f = new Float32Array(raw, 16, (nx + 1) * (ny + 1) * 3), geom = new THREE.PlaneGeometry(bw, bh, nx, ny), pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setXYZ(i, f[i * 3], f[i * 3 + 1], Math.max(0, f[i * 3 + 2]));
  pos.needsUpdate = true; geom.computeVertexNormals(); geom.computeBoundingSphere();

  // the heat seal: glossy film inside, a frosted crimped weld about 3% wide round the edge, and a soft feathered cut edge
  const w = 512, h = 280, cR = document.createElement('canvas'), cB = document.createElement('canvas'), cA = document.createElement('canvas');
  cR.width = cB.width = cA.width = w; cR.height = cB.height = cA.height = h;
  const gR = cR.getContext('2d', { willReadFrequently: true }), gB = cB.getContext('2d', { willReadFrequently: true }), gA = cA.getContext('2d', { willReadFrequently: true }), rim = 13;
  gR.fillStyle = 'rgb(26,26,26)'; gR.fillRect(0, 0, w, h); gB.fillStyle = 'rgb(128,128,128)'; gB.fillRect(0, 0, w, h);
  gR.strokeStyle = 'rgb(148,148,148)'; gR.lineWidth = rim; gR.strokeRect(rim / 2, rim / 2, w - rim, h - rim);
  gB.fillStyle = 'rgb(172,172,172)';
  for (let x = 3; x < w - 3; x += 5) { gB.fillRect(x, 2, 2, rim - 3); gB.fillRect(x, h - rim + 1, 2, rim - 3); }
  for (let y = 3; y < h - 3; y += 5) { gB.fillRect(2, y, rim - 3, 2); gB.fillRect(w - rim + 1, y, rim - 3, 2); }
  gB.strokeStyle = 'rgb(88,88,88)'; gB.lineWidth = 1.5; gB.strokeRect(rim, rim, w - rim * 2, h - rim * 2);
  gA.fillStyle = '#FFFFFF'; gA.fillRect(3, 3, w - 6, h - 6); gA.strokeStyle = 'rgba(255,255,255,0.55)'; gA.lineWidth = 3; gA.strokeRect(1.5, 1.5, w - 3, h - 3);
  const roughTex = new THREE.CanvasTexture(cR), bumpTex = new THREE.CanvasTexture(cB), alphaTex = new THREE.CanvasTexture(cA);
  roughTex.anisotropy = bumpTex.anisotropy = 4;

  const S = st.scene({ fov: 24, cam: [0, 0.08, 4.85], key: [-2.6, 3.8, 5.2], keyBox: [2.4, 1.5], keyK: 2.0, keyColour: 0xffffff, blur: 16, radius: 7.5, rim: [3.4, -2.0, 3.8], rimK: 1.35, ambient: 0.22, desk: [0.17, 10, 6, -0.22] });
  S.key.shadow.bias = -0.0006; S.rim.color.setHex(0xf0f6ff);
  const group = new THREE.Group(); S.scene.add(group);
  const cardMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.94, metalness: 0, envMapIntensity: 0.04 });
  const edgeMat = new THREE.MeshStandardMaterial({ color: 0x070709, roughness: 0.92 });
  const card = new THREE.Mesh(new THREE.BoxGeometry(2.50, 1.08, 0.030), [edgeMat, edgeMat, edgeMat, edgeMat, cardMat, edgeMat]);
  card.position.z = -0.012; card.castShadow = true; group.add(card);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), new THREE.MeshBasicMaterial({ color: 0xeff2f6, transparent: true, opacity: 0.12, alphaMap: alphaTex, depthWrite: false }));
  back.position.z = -0.034; group.add(back);
  // the film: clear, glossy, faintly iridescent, then a custom finish that hazes the shoulders and the weld, lifts the
  // highlights and lets the black card show through everywhere else
  const film = new THREE.MeshPhysicalMaterial({
    color: 0x000000, transparent: true, opacity: 1, ior: 1.52, reflectivity: 1, roughness: 0.88, roughnessMap: roughTex, bumpMap: bumpTex, bumpScale: 0.008,
    metalness: 0, clearcoat: 1, clearcoatRoughness: 0.085, specularIntensity: 1, envMapIntensity: 2.35,
    iridescence: 0.30, iridescenceIOR: 1.38, iridescenceThicknessRange: [150, 420], depthWrite: false, side: THREE.FrontSide,
  });
  film.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vBagUv;\nvarying vec3 vBagViewN;\nvarying float vBagZ;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvBagUv = uv;\nvBagZ = position.z;')
      .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\nvBagViewN = normalize(transformedNormal);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vBagUv;\nvarying vec3 vBagViewN;\nvarying float vBagZ;')
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
        vec2 eDist = min(vBagUv, 1.0 - vBagUv);
        float pxX = eDist.x * 3.24;
        float pxY = eDist.y * 1.72;
        float minEdge = min(pxX, pxY);
        float sealBand = 1.0 - smoothstep(0.068, 0.098, minEdge);
        float crimp = (pxX < pxY) ? 0.5 + 0.5 * sin(vBagUv.y * 300.0) : 0.5 + 0.5 * sin(vBagUv.x * 560.0);
        float crimpGlow = sealBand * (0.45 + 0.55 * crimp);
        float innerWeld = smoothstep(0.018, 0.0, abs(minEdge - 0.090));
        float outerCut  = 1.0 - smoothstep(0.006, 0.024, minEdge);
        float alphaFeather = smoothstep(0.0, 0.010, minEdge);
        vec3 vn = normalize(vBagViewN);
        float ndv = clamp(abs(vn.z), 0.0, 1.0);
        float pillowFresnel = pow(1.0 - ndv, 1.35);
        float lowerCurve = smoothstep(-0.06, -0.62, vn.y) * smoothstep(0.015, 0.14, vBagZ);
        float sideCurve  = smoothstep(0.18, 0.68, abs(vn.x)) * smoothstep(0.015, 0.14, vBagZ);
        float upperHighlight = smoothstep(0.16, 0.56, vn.y * 0.88 - vn.x * 0.36) * smoothstep(0.04, 0.22, vBagZ);
        float lowerRimBounce = smoothstep(-0.34, -0.66, vn.y) * smoothstep(0.03, 0.18, vBagZ);
        float rawLum = max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b));
        float softGate = smoothstep(0.12, 0.48, rawLum);
        vec3 refl = gl_FragColor.rgb * softGate * 1.08;
        refl += vec3(0.97, 0.99, 1.0) * upperHighlight * 0.52;
        refl += vec3(0.92, 0.96, 1.0) * lowerRimBounce * 0.22;
        refl += vec3(0.94, 0.97, 1.0) * smoothstep(0.10, 0.34, vBagZ) * 0.055;
        float specLum = clamp(max(refl.r, max(refl.g, refl.b)), 0.0, 0.92);
        float shoulderAlpha = pillowFresnel * 0.62 + lowerCurve * 0.34 + sideCurve * 0.24;
        float hazeAlpha = 0.032 + shoulderAlpha + crimpGlow * 0.24 + innerWeld * 0.36 + outerCut * 0.48;
        vec3 edgeCol = mix(vec3(0.66, 0.71, 0.76), vec3(0.24, 0.28, 0.34), clamp(outerCut * 0.76 + lowerCurve * 0.72 + pillowFresnel * 0.68 + innerWeld * 0.52, 0.0, 1.0));
        float whiteDamp = 1.0 - shoulderAlpha * 0.42;
        float outA = clamp(hazeAlpha + specLum * 0.88, 0.0, 0.96);
        vec3 outPremul = edgeCol * hazeAlpha + refl * 0.94 * whiteDamp;
        gl_FragColor = vec4(outPremul / max(outA, 0.001), outA * alphaFeather);`);
  };
  const front = new THREE.Mesh(geom, film); front.position.z = 0.006; front.renderOrder = 2; group.add(front);

  return {
    // the card inside: the title large, a rule, the detail under it, and a close mark when it can be dismissed
    card(title, detail, close) {
      const c = document.createElement('canvas'); c.width = 1024; c.height = 460;
      const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#050506'; g.fillRect(0, 0, c.width, c.height);
      const fit = (s, size, weight, room) => { let z = size; g.font = `${weight} ${z}px "Helvetica Neue", Helvetica, Arial, sans-serif`; while (z > 24 && g.measureText(s).width > room) { z -= 2; g.font = `${weight} ${z}px "Helvetica Neue", Helvetica, Arial, sans-serif`; } };
      g.fillStyle = '#FFFFFF'; g.textBaseline = 'middle'; fit(title, 84, 800, close ? 800 : 900); g.fillText(title, 62, 152);
      if (close) { g.fillStyle = 'rgba(255,255,255,0.48)'; g.font = '500 54px "Helvetica Neue", Helvetica, Arial, sans-serif'; g.fillText('×', c.width - 90, 146); }
      g.fillStyle = 'rgba(255,255,255,0.34)'; g.fillRect(62, 232, c.width - 124, 3);
      g.fillStyle = 'rgba(255,255,255,0.88)'; fit(detail, 50, 500, 900); g.fillText(detail, 62, 322);
      return st.print(c, 8);
    },
    render(canvas, w, h, tex, { lx, ly, tiltX, tiltY, poke, seed }) {
      cardMat.map = tex; cardMat.needsUpdate = true;
      front.rotation.z = Math.round(seed * 7) % 2 === 1 ? Math.PI : 0;   // every other bag is the cloth turned round, so no two look the same
      group.rotation.set(-ly * 0.14 + tiltX + Math.sin(seed * 3.1) * 0.032, lx * 0.18 + tiltY + Math.cos(seed * 2.7) * 0.038, Math.sin(seed * 1.9) * 0.015);
      const k = 1 + poke; group.scale.set(k, k, Math.max(0.55, 1 - (1 - k) * 9.5));
      S.key.position.set(-2.4 + lx * 3.2, 3.6 + ly * 2.4, 5.2);
      S.rim.position.set(3.2 - lx * 2.2, -1.8 - ly * 1.6, 3.8);
      st.blit(canvas, w, h, S.scene, S.camera);
      front.rotation.z = 0;
    },
  };
}

let made = 0;
class HangtagToast extends ht.Base {
  static lit = true;
  static observedAttributes = ['stay', 'heading', 'detail'];
  static css = `
.bag{position:absolute;inset:0;cursor:pointer;opacity:0;pointer-events:none;user-select:none;-webkit-user-select:none;touch-action:manipulation}
.bag.up{opacity:1;pointer-events:auto;animation:bagIn 340ms cubic-bezier(.22,1.24,.36,1) both}
.bag.out{pointer-events:none;animation:bagOut 220ms ease-in forwards}
@keyframes bagIn{from{opacity:0;transform:translateY(18px) rotate(-1.5deg) scale(.95)}to{opacity:1;transform:none}}
@keyframes bagOut{from{opacity:1}to{opacity:0;transform:translateX(30px) rotate(1.5deg) scale(.95)}}
@media (hover:hover){.bag.up:hover{transform:translateY(-2px)}}
.bag:focus{outline:none}.bag:focus-visible{outline:2px solid #FF4F00;outline-offset:4px;border-radius:6px}
canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.flat{position:absolute;inset:12px 14px;display:none;flex-direction:column;justify-content:center;padding:0 16px;background:#050506;color:#fff;font-weight:800;font-size:19px;box-shadow:0 0 0 6px rgba(230,236,242,.7)}
.flat small{margin-top:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,.34);font-weight:500;font-size:12px;opacity:.88}
.flat.show{display:flex}`;
  get open() { return !!this.up; }
  size() { return [W, H]; }
  attributeChangedCallback(n) { if (!this.bagEl) return; if (n === 'stay' && this.hasAttribute('stay') && !this.up) this.rest(); else if ((n === 'heading' || n === 'detail') && this.hasAttribute('stay') && this.resting) this.rest(); }
  render() { return `<div class="bag" part="bag" role="button" tabindex="-1" aria-label="Dismiss notification"><canvas aria-hidden="true"></canvas><div class="flat" aria-hidden="true"></div></div><div class="sr" role="status" aria-live="polite"></div>`; }

  setup() {
    const bag = this.bagEl = this.$('.bag'), canvas = this.$('canvas'), status = this.$('[role=status]'), flat = this.$('.flat');
    let tex = null, seed = 1.1, tiltX = 0, tiltY = 0, tTiltX = 0, tTiltY = 0, poke = 0, pokeVel = 0, timer = 0, outT = 0;
    const scene = () => { const st = ht.stage(); return st ? (st.scenes.polybag ||= st.fresh(polybag(st))) : null; };
    const fill = (title, detail, x) => {
      const sc = scene();
      if (sc) { tex?.dispose(); tex = sc.card(title, detail, x); }
      else { flat.classList.add('show'); flat.innerHTML = ''; flat.append(title, Object.assign(document.createElement('small'), { textContent: detail })); }
    };
    const up = (again) => {
      clearTimeout(outT); bag.classList.remove('out');
      if (again) { bag.classList.remove('up'); void bag.offsetWidth; }
      bag.classList.add('up'); this.up = true; this.dirty = true;
    };
    // show a message. The title is large, the detail goes under it; both are read out.
    this.show = (title = 'Notification', detail = '') => {
      title = String(title).toUpperCase(); detail = String(detail).toUpperCase(); this.resting = false;
      seed = 1.3 + ++made * 1.47;
      fill(title, detail, !this.hasAttribute('stay'));
      tiltX = -0.18; tiltY = 0.14; poke = 0.05; pokeVel = -0.02;
      up(true);
      this.sfx(ht.pick('bag', 2), { rate: ht.jitter(0.06), gain: 0.85, group: 'bag', gap: 0.08 });
      status.textContent = ''; requestAnimationFrame(() => { status.textContent = detail ? `${title}. ${detail}` : title; });
      bag.tabIndex = 0;
      clearTimeout(timer);
      const d = parseFloat(this.getAttribute('duration') ?? '3.8');
      if (d > 0 && !this.hasAttribute('stay')) timer = setTimeout(() => this.hide(), d * 1000);
      this.emit('hangtag:show', { title, detail });
    };
    // send it away: it slides off to the right. With stay, the bag goes back to its resting message instead.
    this.hide = () => {
      clearTimeout(timer);
      if (this.hasAttribute('stay')) { this.rest(); return; }
      if (!this.up) return;
      this.up = false; status.textContent = ''; bag.tabIndex = -1;
      bag.classList.add('out'); outT = setTimeout(() => { bag.classList.remove('up', 'out'); }, 230);
      this.emit('hangtag:hide', {});
    };
    // with stay, the bag is always there, carrying the heading and detail attributes between messages
    this.rest = () => {
      this.resting = true; seed = 1.1;
      fill((this.getAttribute('heading') ?? 'NOTIFICATION').toUpperCase(), (this.getAttribute('detail') ?? 'ORDER PACKED · #02').toUpperCase(), false);
      up(false); bag.tabIndex = 0;
    };
    if (this.hasAttribute('stay')) this.rest();

    bag.addEventListener('pointermove', (e) => {
      const r = bag.getBoundingClientRect();
      tTiltY = ((e.clientX - r.left) / r.width - 0.5) * 0.48; tTiltX = -((e.clientY - r.top) / r.height - 0.5) * 0.34;
    });
    bag.addEventListener('pointerleave', () => { tTiltX = tTiltY = 0; });
    // a press squeezes the air in it; a click sends it away, or with stay just squeezes it
    const press = () => { pokeVel = -0.032; this.sfx(ht.pick('bag', 2), { rate: ht.jitter(0.06), gain: 0.85, group: 'bag', gap: 0.08 }); };
    bag.addEventListener('click', () => { if (!this.up) return; press(); if (!this.hasAttribute('stay')) this.hide(); else this.emit('hangtag:press', {}); });
    bag.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') { e.preventDefault(); bag.click(); } });

    this.step = () => {
      if (!this.up && !bag.classList.contains('out')) return false;
      let busy = false;
      const k = ht.calm ? 1 : 0.16;
      const dx = tTiltX - tiltX, dy = tTiltY - tiltY;
      if (Math.abs(dx) > 0.001 || Math.abs(dy) > 0.001) { tiltX += dx * k; tiltY += dy * k; busy = true; }
      if (ht.calm) { poke = pokeVel = 0; return busy; }
      pokeVel = (pokeVel - poke * 0.24) * 0.74; poke += pokeVel;
      if (Math.abs(poke) > 0.0008 || Math.abs(pokeVel) > 0.0008) busy = true; else poke = pokeVel = 0;
      return busy;
    };
    this.draw = () => {
      if (!this.up && !bag.classList.contains('out')) return;
      const sc = scene(); if (!sc || !tex) return;
      const [w, h] = this.px(canvas);
      sc.render(canvas, w, h, tex, { lx: ht.light.x, ly: ht.light.y, tiltX, tiltY, poke, seed });
      if (ht.stage().young(sc)) this.dirty = true;
    };
  }
}
ht.define('hangtag-toast', HangtagToast);
}
// >>> mesh (stamped by tools/build.mjs from art/polybag-mesh.bin: the points of the simulated bag, as base64)
const MESH = 'YAAAADYAAAApXE9A9ijcP4AOzb/6z1c/AAAAAO26yr/6z1c/PW2fMYKyxr/0z1c/iK/jMxxmwr++z1c/hPpUNW4Uvr83z1c/9V8ONoTCub8Wz1c/OqWdNZhwtb/szlc/Lp48trAesb8Uz1c/UP+ptsPMrL8Uz1c/JBAlttV6qL/6zlc/rdTNtu4opL+4zlc/Jsc/NgjXn7+szlc/01/vth6Fm7/Gzlc/2tuHti8zl7/czlc/l2qCtkLhkr/kzlc/IM/MtVaPjr/2zlc/XKuxtWo9ir/2zlc/wO+2tH7rhb/Wzlc/GQdnNZSZgb/Nzlc/T1CoNVCPer/Qzlc/MHo0NnPrcb/Rzlc/zaaiNqBHab91zlc/R5t3NcujYL9gzlc/gDqctvP/V79Izlc/cWsdtSRcT796zlc/i0INNlK4Rr9Gzlc/wmm3NXkUPr9Izlc/xrIBtqBwNb88zlc/XmCANcrMLL9+zlc/TbzSNvIoJL+Izlc/y4s6NxyFG7+Uzlc/iN3/NknhEr9Tzlc//nFSN3Y9Cr8Czlc/g6VDNpaZAb/nzVc/nvMBNnTr8b70zVc/GP8ltsOj4L4czlc/+4HLthZcz74izlc//RixtXoUvr58zlc/Bk0gtcjMrL52zlc/1YFlthaFm76Gzlc/7SXFNG49ir5Mzlc/o/rKNnjrcb5Pzlc/q+XeNixcT75izlc/MysmttrMLL5Ozlc/qHO2NoQ9Cr4Vzlc/LwwotTxcz70jzlc/Aga7tnc9ir0Qzlc/SogMNaU9Cr1Yzlc/lpWvNrqfF7VAzlc/QCcFt109Cj0ozlc/uJ4Vt449ij0Ezlc/r4bktgxczz1Lzlc/wy9/tiw9Cj7mzVc/VMYktqLMLD7mzVc/A7QJth5cTz7AzVc/4eKotYnrcT78zVc/+GYxtn49ij7uzVc/p1dOthyFmz5Qzlc/ldWUtcLMrD4Jzlc/csSHtnMUvj7kzVc/MKG8NSpczz7szVc/fwRFtt+j4D4Jzlc/LJiENozr8T5gzlc/50jcNpqZAT+Rzlc/6SaPNWk9Cj8szlc/7YrLtELhEj8mzlc/Ytc+Nh6FGz8Kzlc/D7YCNvAoJD9Ozlc/UAgJNsLMLD8Azlc/o5kgNp5wNT8ozlc/YiboNXgUPj8Gzlc/GAKFNU64Rj9mzlc/fb2KNSRcTz/Tzlc/SoZ3Nfr/Vz/kzlc/0MCUNNKjYD/uzlc/+t2oMqpHaT8Az1c/nFbzMoDrcT8Az1c/ipITtVePej/szlc/+AIbtZaZgT/bzlc/O3G8tIDrhT/Qzlc/1m6tsms9ij/Ozlc/vegHtVePjj/gzlc/wS5UtEHhkj/8zlc/QO0EtS0zlz8Ez1c/oql5NRiFmz/yzlc/wuOoNQPXnz/ozlc/kmBzNvAopD/Yzlc/ZVQoN9t6qD+/zlc/tP/KNsbMrD/xzlc/b64DNa4esT/azlc/ZXwINphwtT8rz1c/5LXRNYHCuT8cz1c/YZiANmcUvj9gz1c/66zythpmwj/Az1c/GO4LtoKyxj/yz1c/8uUetOy6yj/6z1c/zUzfsIAOzT/6z1c/AAAAAIAOzb/Qa1M/PW2fMeq6yr/Ma1M/IAONOmqyxr+Va1M/ipDEOrdlwr9JalM/r1TxOiAUvr9mZ1M/BAz3Oj/Cub8cZlM/Qaz4Olpwtb+dZFM/YA32Onsesb/mZFM/Qin9OonMrL80ZVM/hG0BO5V6qL8vZFM/WXcAO6wopL/cY1M/FlMBO93Wn79OYlM/Y8b+OguFm7/qYlM/h6ICOx4zl797Y1M/yDYFOynhkr8CZFM/KHEHOzmPjr+AZFM/LVwJO1A9ir++ZFM/+PIKO2jrhb84ZFM/wpcKO36Zgb8UZFM/xioLOxiPer9wZFM/0wYNOwvrcb/FZFM/Ci8OO1RHab8GYlM/HmIJO4KjYL9dYFM/GW8GO6L/V7+GYFM/okIHOwhcT7/iYVM/+vkKO1K4Rr/IYFM/1mUJO1YUPr9EYFM/W7sIO2BwNb+2YFM/SqkJO77MLL8HY1M/CJUOO+woJL9OZFM/iIMROw+FG78AZFM/nBwRO0bhEr8YY1M/wMEPO749Cr+aX1M/DhgJO72ZAb9+XlM/0EcHO1zr8b7uXVM/0ngGO1ij4L4tXlM/ROoGO5hbz75NX1M/9z8JO2EUvr4qYVM/iKANO9bMrL7YYFM/7h4NOy6Fm76uYVM//NoOO2Y9ir6KYVM/U8EOOz7rcb6UYVM/PQ8POwBcT76wYFM/AxANOyDNLL5SYVM/KEEOO6o+Cr5BX1M/TLsJO8Jdz72EXlM/jmUIO8U9ir1EX1M/ehYKO5ZACr15YVM/uUkOO7Hy4LbOXlM/qNAIO6o6Cj3MXVM/eu0GO9w9ij1yXVM/TkIGOxVbzz1AX1M/C6oJO947Cj6QXVM/P88FO93LLD6EXVM/JakFOwZcTz7+XFM/p7IEO/jrcT70XVM/aG0GOwQ+ij74XVM/O0QGO0CFmz4QYFM/LIAKO3jMrD48XlM/3dIGO1AUvj4iXlM/mWIGOzxczz6xXVM/2D0FOwKk4D6xX1M/jgEJO63r8T4pYlM/xnANO6SZAT9QYlM/N3sNO0U9Cj/+X1M/vNUIOyfhEj8pYFM//dAIOwqFGz+KX1M/pEUHO8ooJD/BYFM/bx8JO3jMLD9YX1M/C98FO2VwNT/mX1M/XogGO1QUPj9WX1M/2g8FOyq4Rj+LYVM/ZQwJO/dbTz8OZFM/JmcNO87/Vz92ZFM/+ngNO6ijYD+zZFM/jFINO4BHaT8kZVM/KLYNO1frcT/sZFM/zKEMOyyPej95ZFM/OSgLO4KZgT8VZFM/kqUJO2vrhT/WY1M/dGIIO1E9ij/GY1M/olQHOziPjj9MZFM/5psHOx7hkj8EZVM/JEYIO/4ylz9yZVM/HNAHO+KEmz84ZVM/8xUGO87Wnz9fZVM/xmYFO8IopD/OZVM/iEsFO6R6qD/aZFM/3GsBO5rMrD/wZFM/3rP/OnoesT/RZFM/SsP6Ol5wtT9oZlM/aef+Ok/CuT96ZlM/i9b5OiEUvj8IZ1M/A5nzOp1lwj/yaVM/e0zuOmSyxj+Aa1M/IPjDOuq6yj/Ma1M/OviMOoAOzT/Qa1M/A77esH4Ozb8cz0s/NpPDM9C6yr/szks/BqHEOoqxxr8GzUs/dG0nO6xiwr8sxEs/YFaRO74Rvr8Is0s/ziiiO0vAub9uqEs/HR6lO5Zutb/Rnks/VNSiO/Acsb/cnks/teysO+XKrL8uoEs/dpS2O854qL+Ymks/1tS1O+wmpL9gl0s/Yty3O7LVn78Uj0s/J6S0O26Em7+gkEs/Wg29O3oyl7+Hk0s/wSfFO13gkr+Nlks/fmbMO1KOjr+CmUs/nx7TO4o8ir9Wm0s/Wk/ZO7rqhb/5l0s//LrYO9SYgb/blks/xs3aO4yNer9KmUs/dIfhO3zocb8Mmks/XInkOyhFab9kiks/1ETXO1qhYL/Bf0s//EvOO2T9V7/Ef0s/PkPQO+5aT7/7hUs/Os7ZOwe4Rr9egUs/crrXO2gTPr9Ufks/xB3WO9xuNb82gUs/2FXZOx7MLL/PjUs/x+3mO5woJL8mlks/5LrwO72EG796lEs/jPfvO2LhEr/yjUs/7wXrOyQ/Cr/qeUs/xCrYO2yaAb/ucUs/zpLRO17q8b5abks/aDbPO36g4L6cb0s/7ajQO2ZYz75hdks/YeDXO1wTvr4OgEs/zKHjO/zMrL4ygEs/JYbkO6+Fm76Yg0s/M/7nO1Y9ir4kg0s/TCHoOy7qcb4hg0s//+7oO/RbT75ef0s/5sXkO0LQLL7YgEs/oaDlO/xFCr42dks/AvfZO1hoz73EcUs/BunVO05Cir2Ydks/yjbbO5tUCr2ggUs/DK7lO+4OLLhac0s/mgjXOy4qCj0sbEs/QB/QOxw+ij0waks/cS7OO0ZUzz2xcks/Bs7VO6wzCj5Ma0s/oODMO07GLD7maks/oCPMO5ZaTz5qaEs/XLPJO/ztcT54bUs/vknOO6RAij7Wbks/mBLPO+SFmz5OeUs/pLXZO+zKrD4bcEs/Wj7QO24Tvj52bks//qrNO5Zczz7ebEs/KzvLO+6k4D7aeEs/yTzWO4bs8T5+h0s/qBfjO6KZAT/ciUs/8ZbkO1I8Cj+4fUs/v/DXO1rgEj80fUs/1yHWO2SEGz9qeks/OhfSO64nJD8dgEs/htfVO6bKLD9MeUs/DzTNO+duNT97e0s/dMnNO1QTPj/aeUs/ucXKOzS3Rj/9hks/hlrWO95aTz/tlUs/FRHjO6L+Vz/8mEs/cDfjO5CiYD/Xmks/CrriO2hGaT+jnUs/9p7jOxjqcT/Nm0s/PgrfO+CNej8gmUs/IOrZO9qYgT+ylks/MMjUO7zqhT9SlUs/Yn/QO4k8ij+IlUs/wGbNO2COjj9mmUs/j2XOOyHgkj+0nks/jbHQO7Axlz/goEs/1rbNO26Dmz8DoEs/ZxnIO2DVnz93oUs/tcDFO34npD83pEs/iZrEO0B5qD9wn0s/UgG5O1HLrD9kn0s/wC6yOwgdsT9EoEs/VH2rO8ZutT8ZqUs/eQCvO6/AuT/6qks/TbemO5oRvj/QsEs/jz2cO7Rhwj8bwks/Ik+LO0Kxxj9xzEs/dlAkO8q6yj/Yzks/GPbDOn0OzT8az0s/TcsmtGkOzb8OskM/HeulNEC6yr82sUM/KKTyOrOtxr9UqkM/dA+TOwpXwr/Ij0M/DHYqPOQIvr+QYUM/0GVXPB66ub+uOUM/VLZgPFRptb+cGEM/9RdgPCQYsb9cEEM/RzVtPBDGrL9LEUM/yrh9PIpzqL9CA0M//+WAPJkhpL+390I/4DKDPLjRn79040I/Qo+DPOSBm79w3UI/FA2IPOwvl79C30I/ZBWNPFjdkr/q40I/vx2SPDqLjr9g6kI/ZqSXPC46ir9S8UI/vg+ePNHohb9c5kI/b2WePPKWgb924UI/jlmgPLeJer/M6EI/uIamPGricb/86EI/fDmpPMg+ab+qwUI/EsyhPHKaYL+ko0I/1CmcPBv2V79gnUI/A6GcPPJVT7+qpkI/msyhPKS1Rr9HokI/SnyjPEAQPr9xm0I/KC+jPINqNb+xoEI/WhGlPG7JLL/VukI/1YesPFwnJL/Y0kI/cg20PBaEG79WzkI/3+2zPAjiEr98u0I/UMSwPLJBCr8uiUI/0EylPF2bAb8tckI/5tGgPNrm8b4waEI/XpCfPKaY4L5uaUI/KligPFpPz75AeEI/CrWkPNkOvr6OikI/tPSqPADNrL5qkEI/YjqtPBiIm74ckkI/TpStPKg+ir4IkUI/GN2tPBrrcb5+kkI/thmvPGJhT77zjkI/OBauPLTfLL5bjEI/dLisPLddCr78dkI/CsymPECOz73WbEI/aXKkPDlair0ueUI/ONanPByRCr3EkEI/SlytPIqr+LjEbUI/D0akPMv+CT3cV0I/odmePHg4ij3kT0I/lNScPDtBzz2ZYEI/ZgWgPPQgCj46V0I/Lo2cPBG3LD56W0I/OjOdPMZSTz70VUI/DpCbPBHucT4gYkI/rkOePC5Eij7TZkI/Vg+fPHqGmz6ifUI/HM+kPNLHrD7iZ0I/SgKfPJwRvj7kYUI/PZucPHtdzz5wX0I/bUibPEqn4D64fkI/tiOiPDbu8T4ppkI/rEGqPI2YAT/CtkI/jXKtPF85Cj8WnUI/vA2mPJrdEj8xmUI/6MCjPOKBGz8uk0I/DPCgPFwkJD+In0I/UDaiPBTGLD/QkEI//bicPOBqNT9dlUI/oU+cPEwQPj9GlUI/GNWaPJm0Rj8luEI/MPChPGhYTz+q3kI/v5epPKD7Vz/G5kI/2K+oPLKfYD/I7EI/2uOnPBRDaT9F9UI/wuenPIrlcT9Y7UI/ELKiPO6Iej/N5kI/F2CePHiWgT/64EI/MU2aPG7ohT/m3kI/PAOXPDc6ij9e40I/HhaVPPaLjj+98kI/8iCWPCrdkj88BkM/4t6XPJAtlz8QCkM/7GSTPAB/mz/8CUM/lryOPD/Rnz+0EUM/qeuMPLojpD/QHEM/XM6LPGF1qD/IE0M/W2SDPFzHrD9PFEM/VIR5PMwYsT+uHEM/CixwPFBqtT9GNEM/ujhvPBC7uT8XQEM/LapgPCAHvj8lW0M/0L9LPC5Swj/MikM/3R4ePPSrxj/HqEM/2EeLO/+5yj/1sEM/kTPuOmQOzT8KskM/mtYZtjwOzb8Eizs/y17JtQi5yr8wijs/ObP9OuWlxr88hDs/IHarO6pAwr/ZcDs/rFpiPLz4vb9aUzs/vuOoPL+yub+MHTs/EK28PAJltb+c5jo/cibAPDAUsb+Cwzo/pDrFPIbCrL/uuDo/wuvQPKNvqL92rzo/aNjaPBAdpL+opjo/BobjPO3Mn79omjo/gLjrPHZ9m7/idzo/1A/tPJkrl78EXjo/APftPNfYkr+sSzo/1rrvPGGHjr8sQjo/YwL1PN83ir/uSzo/nKUAPaLnhb/4PTo/f3kCPeqVgb/IMjo/0UMEPbqJer+hNjo/fg8JPQ7icb/TOTo/iJUMPS07ab9bKDo/ywsNPWaUYL/zFDo/wOMMPVLuV7+o/Dk/4QsMPQxNT7/e8Dk/hgINPVivRr/LAzo/9lQSPZUMPr9vADo/QS8TPWJnNb9A9Dk/iJASPbrFLL+E6jk/jlESPbolJL89/Dk/KB8WPRaEG7/J9zk/xa4WPVniEr8G7Tk/nLMWPQg/Cr9/1Tk/PK0UPTSYAb/8zTk/Dt0UPUji8b5vyTk/6r4VPf6U4L5RwDk/rnQVPUZKz75Mujk/iKMVPQwJvr44qzk/mwcVPbfMrL5gtTk/4ggXPdSNm74snzk/xAAUPXJGir6Nnzk/jHIUPej8cb4sqjk/4r4WPSZ4T75EuTk/SfAYPb79LL64qzk/WJwWPVN5Cr7ZsTk/c0EXPdfCz70OsDk/2O4WPdiIir2rsTk/aCIXPWnACr2mtzk/uqcXPSlJ/bjKnzk/nWIUPd3wCT0qjTk/cN8RPSYrij07ezk/GH4PPV8/zz1WgDk/RikPPdolCj4ymDk/5HgRPeixLD6kuTk/9ioVPVJATz5iszk/fpQTPeDWcT6ouDk/HvETPRE5ij7CtDk/ZEgTPSKBmz6cuzk/XRAUPe/HrD6kqzk/IqQRPaYSvj6KqDk/Hm0QPTpezz4ypTk/AYYPPVao4D4OtTk/S6wQPZTt8T7O0jk/l8sSPRKVAT+EBDo/0a4XPY41Cj+kBTo/a/gVPdDZEj+dBTo/9mgUPUJ+Gz+mATo/DZYSPQUiJD/iCTo/1wgSPRbFLD94BDo/Bq8PPbBpNT+qCzo/1xQPPdYOPj80Dzo/h/gNPTS0Rj9WIjo/GrQOPZpZTz/qNTo/bLMPPW37Vz/xNjo/9E8NPayeYD8mOjo/HGQLPcY/aT97QDo/ypcJPVjfcT9GMTo/PvoDPY2Bej8WNTo/mo8BPTeTgT/GODo/lSH/PPXlhT/aQDo/cUT8PIg4ij8WUzo/XJb7PJyKjj9kbjo/jsf8PDrbkj+Cijo/2O/8PAwqlz+9hTo/MDbwPJ97mz94jzo//gjqPJ7Onz80pTo/kgLoPD4hpD+ovjo/Yo/mPDhzqD9MxDo/V2HdPF/ErD8izzo/HnzTPBcWsT+25Do/ZrrMPDZntT+7/Do/5gLEPKeyuT8+HDs/XKy2PBLyvT9qTDs/WBWdPCg3wj/8cDs/d3ZOPBOixj/7hDs/OaedO1C4yj9cijs/4gL0OisOzT8Eizs//EELt/wNzb+iYzM/2BEFtKS3yr8CYzM/QFX5OkKdxr/AXjM/cFapO+wmwr/GUjM/cUhrPBTfvb9wSDM/7GHDPCqmub8iLDM/rFn3PLRgtb+s8TI/LhsEPVgSsb/OvjI/GYsHPbXArL+lnTI/BJQLPeltqL+CkTI/iQQSPdAbpL+ljDI/cl0ZPWLKn78dizI/WLEgPcR5m7+4eDI/3lglPRApl78iYDI/nFMoPV/Xkr9YOTI/EpUnPTiGjr+uEjI/igsnPao1ir9CDzI/YtArPQ7mhb9OCTI/wScwPWWUgb+2+jE/zrQyPSOHer845jE/LA81PT7hcb8J4jE/AAE5PQ87ab9U4DE//Og8PbSVYL9+3jE/So9APSzwV79SzzE/i5JCPXZMT7/2xjE/VihFPeCsRr8K1jE/KHdKPUQNPr8gwjE/3gBJPaRqNb+rtzE/roxJPbrHLL+vsTE/cZJKPVYmJL+wwTE/KHlOPbODG7/FvDE/3oVPPSThEr8MnzE/Mv1MPe07Cr8ZizE/eHNLPdyVAb/uiDE/HKtMPWfj8b4viTE/iAtPPfaa4L4jhTE/hCFQPfxSz76SiTE/0GtSPTgPvr6UeDE/vtxRPajPrL6SgzE/phVUPY6Qm76KcjE/vu9RPaxOir5JhjE//WtUPegScr5mizE/GM1VPbuCT764jzE/y15XPdv+LL7mdTE/sOVTPYR2Cr46ezE/7mhUPbjNz72WaDE/AmxRPcOfir3RWjE/RhxPPe3lCr2vVTE/sBFOPV5ZE7mkRTE/7r9LPYfPCT1GNTE/mm5JPb4iij3EJzE/eoZHPVJWzz1ONTE/TX5IPXI9Cj5hVjE/1PpLPTS8LD7+fTE/lipQPS43Tz47aDE/DmlLPWjFcT4GZzE/HmFKPTwuij7gYzE/joRJPeJ5mz4tYzE/lhlJParFrD73WjE/aKNHPRgSvj5mWTE/BK1GPXJezz5kWDE/ihRGPUqq4D7kYTE/Xn9GPSHx8T7IeTE/nAZIPaSVAT/2pjE/5sNKPXEzCj/brDE/GL9HPZTWEj8orzE/EpJFPcJ7Gz+mrDE/mn5DPSQhJD8MsjE/1npCPT7GLD8VtjE/9SVBPbhrNT8mwTE/X31APToRPj9JxTE/zsc+PZi2Rj9iyjE/fRQ9PexbTz+Y5DE/clo/Par8Vz8tATI/znRBPaicYD+a/jE/l5s9PZI7aT9Q+DE/mp84PezccT9q8TE/gcYzPQJ/ej9UCzI/Zo4zPWqSgT8JHjI/+cwyPbblhT/+LjI/Qv4xPVM4ij9tQzI/4jkxPTyKjj/KTzI/0NYtPZ7bkj9AVzI/KTgpPQ0rlz+KUjI/9L0hPS18mz+tcDI/EJYgPUHOnz8MizI/QuIdPe4fpD/SnTI/cp0ZPf5xqD91qTI/DAcUPdjCrD/OwDI/yswOPYYUsT/+1DI/QqQIPchitT8c9zI/GUECPSCmuT94KTM/PKvvPLDbvT8QSDM/4xy7PA4swj8KWDM/ShNvPC2gxj8QYTM/8u6wOzy4yj9sYzM/jS0AOwgOzT+oYzM/dPvfNvwNzb88PCs/hd1GNqa3yr/wOys/pE4BOwScxr9wOSs/Q421O10dwr8AMSs/tBt5PDTGvb/NKCs/7HLIPPKSub8TIis/F1oJPbhYtb+YBCs/4qggPYMQsb+/0Co/ZDApPbzArL/Hpyo/mC0uPaJtqL+YlCo/eEA0PfwapL8sgCo/bMk5PaXHn79KeSo/3oJAPUV1m78ecSo/mxFHPXIml78IYyo/dvpNPSTXkr8URCo/QkFQPeaGjr9qKSo/FMJSPUY2ir/kHCo/NcJWPX3mhb+4/Sk/vPFWPQ+Vgb9o7Ck/iNxZPaCIer+O3Sk/dMtePbLjcb8v2yk/IHxkPQQ+ab9D2Sk/mP1oPR2aYL9/1Ck/ONlsPbj1V784zCk/bfhwPapQT78myCk/hJh0PRCuRr/Kxik/yYV3PVkPPr8Jqyk/vU91PQNuNb/aqSk/IMF3PU3KLL9Jsyk/cHZ7PdEnJL+ttSk/kct9PYyFG7/9rik/+j9/PTzhEr+dnCk/Yq9+Pd86Cr/wjyk/WTB+PSiVAb+yhCk/UxZ+PYLm8b5Ndik/PIJ+PVqj4L52dik/yIWAPeRcz752fyk/yjSCPZAVvr4CfSk/pM6CPVjPrL6MhCk/nLSDPS+Lm74QhSk/1AqEPeRLir5YkCk/MLqEPWIecr5aeyk/SzuDPVGQT74ceyk/qemDPXT9LL4+cSk/GqODPQdpCr66cik/AsaDPT6rz70saSk/ZvuCPZCHir2IZyk/zqeCPUDcCr1Mbik/pRGDPZSvKLlUXik/qrmBPXiuCT1BTyk/tniAPQQTij2eSSk/5ax/PZJPzz3EWyk/r9WAPRA9Cj7+cik/mh6CPby+LD5ckCk/xcGDPSo7Tz6/gSk/qrqBPTLFcT7mjik/9uqBPdQrij5okyk/QJWBPVJ3mz5xlSk/QDmBPejCrD5ejyk/t0mAPWoPvj7ihyk/EMV+PVFczz6Wgyk/h5l9PUCo4D6PhSk/jBV9PdHu8T7IjSk/+p98PUSVAT8IoSk/Yjl7Pew0Cj/3uCk/cMh6PTLYEj/UzCk/rvp6PRJ9Gz9Uyik/eol4PQEjJD9lzyk/FE13PY7JLD8Y1yk/HTZ2PZ5wNT8x5ik/Qh52PSoXPj956Ck/LFx0Paq6Rj9m2yk/vvpvPbJdTz9I7Sk/goJwPYD+Vz/cAyo/7E9xPRKbYD9e+ik/kihrPZg5aT+ACCo/4sJoPbLbcT/6BSo/l+VjPft9ej9xDCo/4M5fPYGSgT87GCo/yIZdPVTmhT9uKio/xplcPQY4ij/AOio/fHNaPceIjj/YPyo/cUtUPYjbkj8aRSo/httOPdUtlz8zTio/DK1JPXV+mz+YbSo/KCRHPZrOnz8Khio/aSxCPdIepD9Cmio/hX48PcJvqD+1oyo/jGc0PTS/rD9QuSo/Ol4sPY4QsT/20io/mYYlPahctT8YASs/arodPWecuT9CISs/YoEJPXPQvT9GKSs/CD/LPOMowj9WMis/fguCPNOfxj/MOSs/0C+9Oza4yj/5Oys/p4EDOw4OzT8+PCs/NPEaNgAOzb/MFCM/1tEkNsq3yr+CFCM/dMMEO5Ccxr8YEiM/7M3AOwIcwr8vCSM/+yGEPA65vb+T/SI/ItjLPO+Aub/++yI/OR4NPZJMtb8i9iI/0z0vPQQMsb8Z3CI/7+lDPc6/rL80sSI/ohJMPURtqL9WlyI/5gVSPa4bpL9mhCI/sHZZPdzHn7+IfiI/UEphPV9zm79dcSI/LqZmPaIil795XCI/7uNrPf7Tkr+gRCI/Ot5wPX6Fjr/8KyI/z3R0PV83ir8IHCI/WlJ5PeTohb/e/SE/vid7PcOXgb8q8CE/KgR/PRKNer+h3iE/csOBPeHncb9o2iE/GLOEPUZCab/g2iE/6rSHPaafYL9o3CE/YcOKPZj6V7+4zSE/0lCMPexTT7+iwyE/4nyNPRevRr85wCE/OP+OPf8NPr8TrCE/VBePPZFsNb8EpSE/vOiPPazLLL/lvSE/8zaTPRkqJL9MwiE/kRSVPayHG780rSE/CMmUPUjiEr8umiE/WmiUPa07Cr88kSE/PoaUPQeWAb92iyE/pgaVPWro8b6EhSE/wRCWPZel4L58fiE/2+GWPcRcz773dyE/jByXPW4Tvr4QcCE/gNqWPR7NrL58ayE/9dqWPY6Km74EfyE/oh6ZPQ5Mir54kSE/fhubPYobcr6WeSE/SoSZPf6KT74RbyE/YBaZPQ70LL7aZyE/dN2YPc5aCr57YyE/npWYPW6Bz704YSE/7V2YPTFkir1sZiE/qKyYPQDWCr2nfSE/CKaaPZ2GWLlSaCE/QbuYPU57CT1kWiE/3GKXPXgBij3oVSE/uKmWPcpDzz0IaCE/PtKXPZg6Cj6xeyE/Rh6ZPSDCLD6pmCE/tg6bPeBJTz7OmiE/dkeaPQbWcT54oyE/QxSaPdgwij66nSE/rnKYPfR3mz46myE/ADuXPYC9rD5SliE/Ut6VPfwIvj5+jCE/DoCUPTZYzz4JhyE/EJOTPQ6n4D4whyE/hiKTParx8T7GkCE/YlKTPSeaAT+wpSE/1muTPdE7Cj+0viE/noWTPRfdEj+s0CE/ZGKTPXJ/Gz+CzSE/h8CRPSglJD8s1SE/oRCRPWTMLD/r3CE/a4OQPcdzNT8y8yE/ZFSRPZIaPj/DASI/JMCRPWC9Rj9O9SE/iFiPPa9eTz+89SE/0MONPX7/Vz8w/yE/jsqMPVydYD/G+CE/F9mJPQo7aT+RBSI/xDKIPfTacT/gBCI/Mn6FPUp+ej+GFCI/uzeEPQqTgT/IJSI/doSDPUTmhT+rMiI/ckmCPaY2ij/EMiI/uCh+PaSHjj/yQCI/nuN4PYjbkj9sUSI/kl51PYUulz/4WiI/J3FvPWx9mz9HbSI/KWVoPSXNnz9qhiI/XLhiPcIcpD8bkSI/MGdZPXptqD+DnCI/6tpPPTq+rD+ewiI/FXpKPQIPsT8V3yI/oN1BPSRWtT/E9SI/9IQvPTaRuT8W/yI/WH8RPfDJvT+V/yI/DEXWPEYpwj/WCSM/JamLPHagxj8sEiM/REnJO1e4yj+DFCM/shoHOxYOzT/OFCM/UiP8NQkOzb9b7Ro//MAvNvS3yr8O7Ro/u/kHO1adxr+c6ho/2cnLO30dwr/U4Ro/KLaNPN63vb8g1ho/7YvZPJJ2ub9M0Ro/0nURPaBAtb/6zxo/woQ1Pa4Esb94yxo/UhlTPXa+rL8vuho/Vw1mPc5tqL8ioRo/IIBuPRocpL8UgRo/dDR0Pc3In7/Qcho/IGV7PUl1m78oaxo/opyBPaojl78KXxo/XFKFPS7Tkr+ORBo/UoWHPWyEjr+QMRo/6EWKPYo2ir9oGho/XyaMPdzphb96DBo/VnWPPXSagb9UABo/cNyRPcOWer9a/hk/UK2VPUjzcb/K9Rk/Dz6YPfpNab+U8Bk/mvSaPSapYL/77xk/SPCdPRQCWL8k5xk/+tOfPSZaT7+e3Rk/vR2hPfi0Rr9S0xk/ykOiPesTPr+guhk/4pGiPaRyNb8juRk/VFikPd7TLL9v1hk/PDuoPbwwJL9kyhk/lMOoPdaKG79QtBk/RGOoPX7jEr9voxk/rDSoPYI8Cr+gnxk/SOGoPUKWAb8Emxk/sGypPS7n8b75lRk/55uqPfmi4L4TmBk/RWOsPYxYz744khk/KvasPSgQvr5ohRk/onGsPZrQrL6zbxk/fQirPZmUm75EiBk/iOWtPRtSir6Kkxk/NX6vPSkVcr7wiRk/HyOvPbp8T77ehRk/ZguvPcnmLL5Lhhk/NGmvPXFPCr4AfBk//I+uPUhpz71mcRk/WrmtPZZXir3bahk/TD6tPWbkCr3ahRk//sKvPdKXbbl+ehk/VqmuPfZlCT3QfBk/u3auPYjwiT0VfRk/rgyuPSwqzz2Xhhk/GnWuPbwuCj5xjRk/QLyuPSDBLD6KlRk/ZOWuPahPTz4slxk//POtPcbgcT6hoBk/DxGuPV44ij59oxk/qjWtPZh8mz6zqBk/YD6sPba+rD5DvBk/2KSsPWgJvj7Ywhk/EISsPcNXzz5Svhk/rIWrPcal4D5ZuBk/ZoKqPTDx8T64uhk//iaqPSCbAT8uxBk/obGpPXo9Cj922hk/EvupPUjfEj+q3hk/2qKoPYCCGz9a4xk/ZX6nPRQoJD9C7xk/wjenPdjOLD828xk/YG6mPTB2NT82Axo/ENimPX4cPj+KDRo/yMmmPdS8Rj+qABo/kM+jPcJcTz+5Bxo/xbWiPVv9Vz8mCBo/TJSgPXWdYD+IBxo/BumdPVk6aT9gABo/nCmaPS/ccT8MAho/epCXPf6Aej+AFBo/b0eWPXOUgT/7Jho/PVmVPWXnhT8WNRo/9v2TPSA4ij8wMho/ciCQPZ6Ijj8COho/VF6MPejbkj+mUBo/WtmKPcMulz8cXxo/OumHPQh+mz+udRo/9k2EPS7Pnz+bhxo/6p2APSogpD/2jho/cKp2PQhvqD/olho/huxpPW++rD9Qtho/9iFhPXQMsT8Szho/xUZUPcFMtT+41xo/wgA6PaWDuT9O2ho/dekWPebGvT/82Bo/ZujjPJwrwj+s4ho/MvaVPIyhxj/S6ho/njvVO4e4yj8X7Ro/InsKOx4OzT9e7Ro/VlfINf0Nzb/rxRI/8cyLtWK3yr+exRI/99kHO/+Zxr+CwxI/8czNO1EUwr9bvRI/hkKSPOuuvb86uBI/ZPXmPIxoub/XsBI/Wq4WPagztb+dqxI/Wog6Pbr5sL+epxI/t3dZPci4rL+hoBI/MONxPSxtqL+sjhI/jL1/PeIdpL8YdRI/8DGFPdTLn780YRI/31CJPWF6m784XhI/L7uOPSIpl78gVRI/0AWTPfjXkr+yOBI/cvOUPW2Ijr+cJRI/2seXPZM5ir9wDBI/IoiZPUXshb+CBBI/LLGdPcSdgb8M/RE/cjahPV+fer9EBRI/FhymPWv7cb+w9hE/8JinPWJUab8G6xE/uzmpPYOtYL9q5xE/upurPf0FWL+E4xE/uPatPW5eT79m3RE/Y/ivPTy6Rr/I2xE/0pGyPZwaPr8y2hE/DsC1Pft3Nb/23xE/jKy4PTjVLL/p5RE/oc66PYAxJL8PxxE/8HS5PTCLG79OsBE/Z8O4PazjEr/8nxE/Vnq4PVY9Cr8JoxE/yAK6PQKYAb9LoRE/Lwm7Pazs8b4vohE/oBW9PUam4L4ioRE/RrG+Pdhbz76GoRE/MCzAPR8Uvr4KoRE/SBvBPb7WrL7+ixE/Cum/PUOcm743nhE/XD3CPe1Vir5mlhE/nNvBPWYOcr7njhE/vpDBPclwT77ejRE/gdTBPa7jLL5ckhE/MqzCPetZCr6VhhE/eqzBPT6Oz73IehE/KOXAPURzir2bfhE/6MjBPfzjCr1OnRE/5MnEPR0JOrkQmhE/yDTEPfSVCT3kkRE/UNnCPd74iT1jhxE/wmfBPX4mzz0bhRE/Xo3APSApCj4OghE/MIa/PcG7LD43fhE/kny+PQ5NTz5oiBE/INK+PSHicT6ulBE/qSG/Peo6ij4RpRE/r8S/PWh/mz7IuBE/m3fAPTfCrD7iyBE//IHAPX4Kvj4P1RE/rrLAPRRWzz6izRE/txe/PSyj4D7ZwxE/kKO9PeXv8T76yRE/WrS9PWabAT+31RE/29G9PQdACj9+4RE/do69PVTkEj+D3hE/6ny7PfCHGz/w4BE/c+C5PRosJD/k9BE/Xpe6PfTRLD+a9xE/Yba5PUx4NT8kABI/LEq5PYscPj/jAhI/wxG4PU29Rj8++BE/fUK1PYZeTz8BAhI/Om60PZAAWD9oAxI/GCqyPTihYD+IARI/oAqvPaY9aT9O+RE/rfaqPUjgcT+B/xE/uGqoPU+Eej+yFxI/nF6nPfiUgT/6IhI/0RilPdjmhT90JRI/3ACiPcY4ij/RIxI/qEGePZKLjj/kMRI/w4GbPanekj9gURI/0GKaPV0vlz8UXRI/VO2VPed8mz83ZxI/zP2PPczMnz8VahI/bwmKPT8dpD8scRI/JFuEPaBqqD+ofhI/Frh7Pfi5rD/enRI/mrlyPXcCsT+rrhI/MFBfPeA9tT9ktBI/WKk/PQ+AuT+huhI/mw0gPWfKvT8WuhI/mv73PKgtwj/+vRI/qKigPBCixj/EwxI/LvPfO5q4yj+rxRI/lVINOyYOzT/sxRI/NpSPNewNzb96ngo/MqxYtsq2yr8wngo/HgoHO9aVxr9HnAo/9F3LOzgGwr/Tlwo/aSGRPPScvb+gmAo/L33qPJ5cub8ulgo/BmMdPXEitb/Kjgo/H3s/PQbrsL9rhwo/QDlfPeatrL86ggo/0qp5PeJnqL/EdAo/GDWGPbocpL8yYAo/d5WNPRnOn78fUQo/9+STPZZ9m7+aTQo/aAuaPVQsl782Qwo/KIaePbDakr88Kwo/YBahPauKjr+wFwo/KR+kPd46ir/jBAo/fsemPXDshb+T+wk/fImqPcWfgb9a/Ak/LYWvPaiker/CCgo/jIS1PSgAcr/uBQo/RMK3Pe5Zab/aAQo/2ey5Pba0YL9ZAwo/9da8PSAPWL/VAwo/hOi/PVFoT7/N+Qk/xLPBPa7CRr9g7gk/vVbDPSQfPr8L4gk/wjPFPax6Nb8i5Qk/ID/IPYjXLL8w7Qk/6IDLPVgzJL+K2Qk/gkrLPS6NG79YyQk/TiLLPf7mEr8dvwk/nHbLPSFCCr+Bwwk/1F7NPSadAb+otgk/zn7NPVD18b7Lqwk/BG7OPeCv4L4XqQk/kEDQPbJmz77orAk/LjnSPUsdvr7OrQk/gU3TPS3brL6Qowk/UE/TPeeam75Atwk/Y8/VPfxTir4AsQk/RELVPZ0Pcr75qgk/DQHVPWJ6T77/owk/1+zUPfHyLL5amQk/qWjUPfhuCr6YnAk/Ci3VPUfCz71LlQk/sPHUPYiair0wlwk/CKLVPUbeCr1dowk/qsHWPRwDFbn5oQk/8iDWPXfHCT26owk/ctzVPesWij3voQk/MkXVPYdFzz2PoAk/PFjUPXw0Cj76mAk/ltLSPR6/LD6DjAk/v1nRPSJRTz4ikwk/UpfRPSLncT67owk/b0nSPVU/ij50swk/FwvTPZKImz56wQk/uHTTPbPMrD5XzAk/QAjTPaYQvj7G2wk/CE3TPUhazz4C3gk/kHnSPR+n4D4Z3wk/rOjRPQL08T5n4gk/WrPRPU2dAT9b2Qk/sr7PPS5CCj8k1Ak/yNPNPZ3nEj8P0gk/twPMPZCMGz972Ak/vvnKPU0xJD8X6wk/fprLPaDWLD8I8gk/7S7LPTV6NT+I+Qk/gpPKPQQbPj9Y8wk/Xe/HPSa+Rj/98gk/zg7GPTJiTz+s8Qk/EqnDPQ4FWD+U7Qk/aXrAPfakYD857wk/iJe9PTxDaT+QAgo/BGG8PUzmcT9ACwo/Vom5PfiIej91FAo/HF62PZSWgT9SGAo/3NCyPS3phT8cIwo/FLuwPek7ij+GKQo/ys2tPQKPjj+yMwo/WJuqPfDgkj++RAo/nhynPbQulz8eSQo/IKygPXJ9mz/BWAo/FP+bPYzKnz+wVAo/OpSUPUMYpD/yWAo/ooKNPYZlqD/yago/gcGGPb61rD83fgo/oAeAPfz7sD/ghQo/1uFmPVI3tT9kigo/wnpFPa58uT+Ikwo/sAMnPXi/vT8flAo/VLX9PPwkwj9Blgo/HWyiPFyfxj8OnAo/P+7gOy64yj8sngo/gFANOyAOzT93ngo/6CMatt4Nzb8KdwI/m+FBtm62yr/AdgI/vgQHOyiTxr/YdAI/1u3KO078wb9TcAI/O5KQPDiPvb+scQI/nIPrPK9Xub96cwI/yHMjPTwatb9pcAI/vl1GPQXcsL9WaQI/1plkPfyhrL+OZwI/CfuAPVldqL+IWgI/QcaKPf4WpL9CRwI/z72TPfDLn7+KNwI/+DCbPYJ7m79bMAI/R2OhPTMsl79KLAI/gbqnPQDbkr+FFgI/SLWqPYGMjr+2CAI/OnavPSs8ir8N9wE/x4SyPXDshb/U7wE/Rle2Peqdgb9x6AE/CtW5PUaher/O7wE/Zja/Pfj9cb957QE/5IPBPdhYab/C7gE/uoPEPQK2YL+Q9QE/o5XIPSkUWL+L+QE/6ozMPf5vT78C8gE//8TOPS3LRr/I6wE/ThnRPWAnPr+S5AE/DNLTPfqBNb935AE/1NzWPfLcLL/Y4gE/yTjZPfI4JL/Z0gE/OknZPViSG7+FxQE/oI3ZPbzrEr/AwQE/QeraPYxHCr9oxwE/bmDdPQyjAb8yuAE/ekjdPZz98b6xrQE/lDDePVK14L7lowE/6yjfPfpqz76ApgE/9vfgPYAgvr74rQE/ZxbjPZLarL6ItQE/jj/lPUyVm773vwE/4vHmPR5Tir6qrgE/tcrkPTIZcr5hqAE/05/kPcyLT76SogE/UQjlPfkDLb76mAE/UPrkPcB9Cr6DoAE/0lfmPUrZz70olwE/a33lPY+eir0UlgE/DmflPd69Cr1TngE/eTnmPbvFyrjwoQE/21fmPXf5CT3enwE/hGDlPeEwij3tmwE/PDfkPZVdzz0LmgE/+CfjPes9Cj4mlQE/i2fiPUHKLD5DmgE/OH7jPcxfTz5howE/MTXkPVH1cT4MqwE/oijkPbhEij66swE/YFPkPeaMmz5TxQE/FTzlPWvQrD4a2gE/YNzlPfgTvj7o3AE/1JvkPcxdzz5q2gE/JiDjPWiq4D6w3AE/3oriPdX38T4x3wE/2kjiPdagAT+d1wE/zK/gPe5FCj9e0gE/yebePT3rEj9+0gE/+mbdPXOQGz8y1wE/ekXcPbw1JD+M3AE/b3LbParbLD9S3wE/3GvaPTB/NT8k7QE/GGvaPRYhPj+E6gE/RgnYPUjGRj8w7wE/iJ7WPcNrTz+N6gE/ipvTPeYOWD/F4gE/RQTQPcCtYD8G3QE/hfPLPVNMaT938QE/TAfKPZTucT8M+gE/GrXGPfKQej/7BwI/nyXEPRyZgT9aCwI/DP+/PVfqhT+QEAI/4k28PXk8ij8fEwI/cje4PRKPjj/vFwI/rgu0PZrgkj9IJQI/+AuwPZwulz8FLwI/pFGqPQp+mz/LQAI/6kymPZ7Inz8VOwI/psudPRAWpD9YQQI/hg2WPSZfqD+CSwI/qQiMPQKurD+mVQI/pbGCPXz1sD+yWgI/LK1rPdg2tT/CYQI/ajVNPYJ7uT/faQI/XbotPaS2vT8TagI/01QBPdwfwj8wbQI/vXWlPESexj8udAI/tgblOxO4yj+sdgI/rrQOOxAOzT8HdwI/0Y8uNdcNzb8wn/Q+1pFHtjq2yr+dnvQ+s10HO5CRxr+ymvQ+DvzLOxL2wb+TkPQ+GzCRPOiEvb/3j/Q++AHsPPNQub9klPQ+hb8lPbATtb8ck/Q+F9VJPRTXsL+1ivQ+GupqPQabrL9ijPQ+MvuEPRRUqL/fffQ+Ko6PPbAMpL/cXfQ++paYPavHn7/fQfQ+dv2hPQh8m78fK/Q+jC+pPcQul7+KJ/Q+S36wPYbekr9PBfQ+lmS0PayQjr/I7/M+yAm6PX5Air/40/M+6CG+PWXvhb/8xPM+GKvBPf2fgb+6rvM+ULfEPcaher+cqvM+RuXIPfn+cb/FrPM+FEvMPWpbab8+vvM+eITQPSW5YL/g0vM+9SnVPcIWWL/n1PM+vLnYPfh0T7+A1fM+miHcPSPSRr/J1fM+GEnfPfItPr9Vu/M+x+DgPfyHNb+orfM+lubiPRrjLL+wr/M+CNXlPfJAJL/qtvM+Z6ToPZybG78yqfM+mNvpPcn0Er9om/M+NR/rPTlOCr/2k/M+vszsPcOnAb8uc/M+Hp3sPe0E8r5OY/M+6o/tPXq84L6OYvM+EW3vPWByz74VbfM+GqbxPRwlvr4WbfM+qkXzPQ7YrL44bPM+dHT0PbGQm77Mb/M+FLX1PTdTir5mUfM+lv7zPYUscr5lWPM+uB/1PVanT76IQPM+7Kf0PY8ZLb6zP/M+Won1PQSDCr5hUvM+tPT2PRzKz70/U/M+HMn2PS+Hir0jVfM+YJ/2PayJCr3oVPM+/ND2PRX59rfTTfM+xHX2PTJNCj3GW/M+XpP2PX5Yij1sXvM+rdn1PWp8zz2SUfM+4JD0PeFFCj7zOPM+SHXzPQXXLD4yOvM+6/fzPUZvTz5IS/M+r8n0PecDcj63Y/M+dqv1PfNJij7WdvM+Dgv2PeaPmz6rlPM+/dT2PV7UrD7xq/M+JF/2PVgavj7EqPM+oLT0PeBjzz6fpPM+NFTzPTKv4D4Io/M+LUXyPXD88T4Km/M+etbwPXmjAT9ijPM+Jv7uPZ9ICj+agvM+fkbtPUfuEj8rhPM+F9rrPQ2UGz+CifM+RpjqPd85JD8tiPM+sCnpPdjfLD/8hfM+BpznPeKCNT/rofM+8mznPQsmPj/SqvM+1dvlPTLLRj9or/M+gMzjPbxwTz9UrPM+VtLgPdITWD+OqvM+yPDdPYyzYD9GoPM+JrHZPdJRaT84rfM+3pXVPcn0cT8qs/M+CIrRPQCWej8r1PM+pB7PPZyagT+27fM+dLDLPSDrhT9lCfQ+2nzIPS09ij8NEPQ+JljEPdqNjj/DCvQ+z7G+PZTckj+iHvQ+XVK5PcAqlz9YPvQ+Thi0PXV8mz/yUvQ+3g2vPRXKnz9uRPQ+ujamPZ4YpD8yRfQ+k1GdPc1fqD9GTvQ+YKyRPUiqrD/1YPQ+Z8OGPQjvsD9mbfQ+pI1yPWM2tT8VgfQ+IuVWPQd4uT/UhPQ+RfEzPYSuvT+MgPQ+oMMDPQgbwj/AiPQ+ciioPPycxj/EmPQ++vfnO+O3yj9bnvQ+QHQPOwYOzT8sn/Q+H95VNdQNzb9QUOQ+neBUthy2yr+9T+Q+0CUIO6aQxr+8S+Q+eH3OOy/ywb+gQOQ+Qv+SPFR9vb+QPOQ+tMHtPBdLub9+P+Q+2MsnPeQOtb/wPuQ+dPRMPdLRsL9IOeQ+UL1uPSKUrL9MPeQ+VTKHPXRNqL/rOOQ+5+eSPb4FpL+2J+Q+8vScPeHAn7/0DuQ++N+mPQd5m7/M9uM+FX6vPTIul7+17+M+IpO3PRLfkr/O2+M+ru28PYqQjr+Gv+M+HP3BPYFAir+2pOM+ra7GPXruhb/8mOM+SkjKPbWggb/8m+M+9sbPPWSger9iiuM+av/SPRb+cb9VhuM+BtLWPS1aab+8j+M+NrbaPdC3YL9zpuM+GJLfPQ8WWL8MqeM+Sk7jPb11T7+ooeM+CFDmPXjWRr8kqOM+ij/qPTU1Pr+8o+M+tpbtPZKQNb+wmuM+LPPvPXXsLL9vmeM+O+DyPS5JJL9UmuM+VBT1PRakG7+tjeM+CPz1PW78Er9IfuM+ygv3PUtUCr9vb+M+V1f4PYutAb/WTeM+hjv4PQcO8r54SeM+TBX6PTvB4L5USeM+TqL7PSx4z75mV+M+UFf+PcQvvr6hY+M+YaQAPkTjrL5CY+M+a2QBPkSXm74GUOM+G2kBPrxTir7CNuM++usAPhowcr5OTuM+8hUCPjCoT75SNeM+0pUBPnASLb4AMOM+52cBPkJ1Cr5MOuM+EogBPiiqz72QQeM+SZIBPhxwir0sQeM+/J8BPvRsCr0GTeM+yIYCPtJvhDc6UuM+l+ECPvyICj2QV+M+t7QCPhBoij02V+M+lyoCPliCzz2jU+M+x/IBPlBHCj5sYOM+QqACPkrZLD54WeM++KMCPit0Tz7BVeM+LJwCPiwMcj4PXuM+d64CPu5Oij5WY+M+mXgCPtaTmz63deM+734CPqDWrD6QfeM+ysUBPm0evj6nfOM+JgkBPidpzz7WfeM+QJ4APkC14D5iguM+AVcAPo4D8j4Jg+M+kM7/PUmnAT/afOM+eFD+PV5MCj/QduM+56r8PQDyEj88d+M+DCP7PZ6XGz9gduM+Bqb5PU48JD/qcOM+cNn3PfPfLD9RY+M+IA71Pd6CNT8OXeM+e1LyPfgmPj/sZOM+7KnwPZ7MRj9aauM+MoPuPS5xTz9YcuM+MsDrPb4QWD/FcuM+CBDoPeiwYD8acOM+ACvkPfRRaT9SheM+4hnhPWD1cT9qi+M++jfdPSKVej8uneM+gl3ZPbGZgT+7wuM+6IHWPTLnhT9r0uM+vAHRPWU4ij8I2eM+xWTMPYaIjj/21OM+OnPGPbLWkj9M8uM+6hHBPdgilz9HDeQ+kBW6PeR0mz+qFOQ+baOzPeDEnz8IBeQ+z+qqPZAUpD8aAOQ+8e+hPc5cqD+MDOQ+0NWWPUGkrD80IeQ+FS6LPUTpsD/iLeQ+mhJ7PZEvtT+wOeQ+jDtdPYtuuT8FNOQ+KQ03PYKlvT+KLeQ+eXgFPUwXwj+QOOQ+MD+rPD2cxj/GSeQ+4hPsO9C3yj98T+Q+rL8QOwQOzT9KUOQ+NnuJNdUNzb9tAdQ+ddFuthK2yr/cANQ+dBgJO0qQxr/c/NM+S6bRO0bwwb9K8dM+bnCVPGR4vb8769M+aZ3wPLBGub9w79M+z74qPWoLtb8e9NM+OJNRPTfHsL8O79M+9BFwPeaGrL8U8NM+AlGHPbhIqL/67dM+GqOVPY4ApL9C4dM+pqqfPfy8n7/N0NM+UM+qPZZzm7/gtdM+sNmyPeMtl79hrNM+OKK8PQbhkr8UodM+lDPDPeqTjr+skdM+4vXJPeFCir9+dNM+vbvOPWrwhb8AbdM+5BnTPTijgb8whNM+9GnaPdSher8se9M+kuzdPer8cb8dadM+fvbgPUZaab+naNM+rsPkPVS4YL+YfNM+mqrpPeoWWL+yetM+VibtPbB2T788atM+1gzwPWvWRr8eZNM+jiDzPdo3Pr/sbdM+AZ/3PZ6WNb/DbdM+BMb6PWv0LL8AbdM+dAT+PeRQJL+QbdM+1ycAPtmrG7/eeNM+CmABPsMDE782edM+m1QCPt1aCr9/atM+YOcCPjK0Ab9CQNM+spcCPpkZ8r5KO9M+vXYDPt7M4L5+NtM+iAoEPuCAz74+N9M+1fcEPmA2vr7TONM+KhAGPpzurL5gQtM+L4AHPmaim75SMtM+s60HPiBYir4VLNM+C/8HPn4scr6KU9M+mJQJPtWZT77OVNM+RpgJPq7/LL7sVNM+FnEJPlFkCr4bXtM+VJ4JPqSSz72yX9M+mbwJPhVqir3mPtM+Q9EIPrZZCr3AMdM+4KQIPrqbGzjuONM+1PQIPheXCj1pR9M+6VkJPthoij0aYNM+tegJPpV9zz3NY9M+Lv0JPv5GCj62btM+cJ8KPpjYLD54U9M+WtIJPu51Tz5APtM+pyUJPu4Mcj7GNtM+Dp4IPopNij5kNdM+vmAIPkqTmz6qP9M+AigIPuPYrD5mW9M+0nIIPrcivj7oZtM+ojIIPntuzz40ZtM+kskHPla64D4tYdM+2DcHPmQH8j7wVtM+1m0GPiypAT/0TdM+QHMFPqJOCj8ISdM+RoIEPmf0Ej/uR9M+tqMDPmOZGz+4QtM+vb0CPuY6JD+2NtM+KIUBPobcLD/ULtM+uDAAPrSBNT+eJNM+fnv9PcgmPj+/NNM+hjL8PUHMRj8vNdM+64D5PZ1vTz8qRNM+bMj2PeAPWD+uVdM+S+TzPfevYD/oU9M+LMDvPe1PaT/LWNM+Jj3rPY7zcT9ZUtM+9HHmPZCXej9mW9M+TY/iPSicgT+XgdM+0crfPWbohT9Yk9M+8rDZPQA5ij+ArdM+xg3WPbSHjj9ar9M+qW3PPRDVkj90xtM+mcvIPd4ilz9E4tM+kAzCPSd2mz9/7dM+aj+8PZbEnz/F2dM+GJCyPTIRpD9LydM+y8anPX5WqD9tzNM+ziubPaagrD8S5tM+akyQPe3ksD+r69M+NqiBPSgrtT967tM+f1RjPeZouT+c49M+New6PXugvT9K2tM+qCEIPXoVwj/Z59M+MNGuPNSbxj96+tM+DgbwO8C3yj+LANQ+CsgROwQOzT9lAdQ+5FJ8NNkNzb+LssM+lxSFthi2yr8CssM+ahYKO1uQxr8frsM+ngLVO7fvwb9wosM+pP+XPCd0vb+imsM+RLfyPOU+ub/6nsM+tZArPT4Etb+MpsM+/KNTPajDsL9hpMM+amF0Pep/rL8/nsM+rUOIPWBHqL8sm8M+GgGYPUEApL/gjcM+FCaiPSS/n7+KgsM+HHCuPbJ0m7+BaMM+Pj+2Pb0vl783XsM+TZfAPYzjkr+TVsM+sMLHPdCYjr/QWMM+To/QPdpIir9hTsM+9xbXPUL1hb/9SMM+KK7bPQekgb9FVcM+09PhPWifer+WVcM+O6vlPXn5cb8ISsM+zIvpPc5Wab/XNcM+rIvsPcq1YL+kQMM+LS3xPUAXWL/8RsM+7p31PQp5T7/WN8M+qOD4PRHWRr/iLMM+lID7PaA0Pr+wNMM+8Yf/PRaWNb/LNcM+66sBPij2LL/yLsM+CUgDPkZUJL/YMsM+IdUEPgyvG79KRsM+BlkGPqoIE79aT8M+I48HPk5hCr+9SsM+vHYIPq66Ab/6N8M+zAsJPtgm8r6MNMM+c9kJPrDa4L7wFcM+pWUJPgWNz77aBsM+crkJPvRBvr6TCMM+egQLPnD3rL78E8M+qK8MPuSom77aFMM+aIANPp9Zir77F8M+sisOPsoecr5ZLsM+OvsOPmCPT77cOMM+NPYOPn34LL4QOcM+0woPPqZgCr7ARsM+GNcPPiGQz70sUsM+0r8QPmdrir3GQsM+Bj0QPtRjCr0UOsM+5ekPPiLT1TeuO8M+HA0QPlmUCj06OsM+eSMQPvhxij3cP8M+ZDYQPiGBzz1aP8M+tQEQPrZHCj4LScM+VIgQPrrgLD7DPMM+0CkQPjeDTz4TMMM+kqwPPoAbcj6XJsM+kCEPPuJTij7WFcM+hpgOPmCcmz76F8M+jFEOPpLirD6eL8M+2pQOPpgpvj42NMM+RPoNPnpzzz6zLsM+HUwNPpi94D5jJcM+OKYMPhMK8j5IJcM+WnoMPjqrAT9GIsM+kqULPmtSCj/aIMM+BasKPoL5Ej8uIcM+5asJPpidGz+7G8M+B6EIPkQ5JD+LAcM+rJ4GPuHYLD8eFsM+P2UGPuV9NT/0E8M+uCIFPt4iPj8VFMM+yq4DPiPIRj/sCsM+du0BPpZrTz+AIMM+EuUAPn4MWD9IKsM+vN79PaatYD/mJsM+8R35PQRQaT8yM8M+DkT1PdL1cT8ZNMM+MEPxPcibej8mNsM+cjztPfaegT8JRMM+6aHoPQLshT/tUsM+YSPiPYk7ij9QbMM+2ordPbyIjj/2c8M+KirWPT7Xkj+IjsM+Z//PPUoilz/jnsM+d8/HPeBzmz8arMM+ihXCPcS+nz+amsM+IiW3PaULpD9HisM+vsOrPdRVqD+yiMM+ILufPbiirD8hosM+/hqVPVTnsD+5pcM+0AqGPUomtT/MncM+fGlnPXpkuT9gkMM+liE+PSKgvT+ChsM+75kLPewXwj8kmMM+2vGzPNCcxj+xq8M+VBT2O+m3yj+zscM+xIsTOwwOzT+DssM+jC98NN4Nzb+qY7M+YNCQtiy2yr8qY7M+Kz4LO9SQxr99X7M+kebYO5fwwb/cU7M+J/qaPLtxvb/7SbM+3B/1PNI3ub/6TLM+4tkrPQ/+tL/YU7M+GJ9UPQbEsL8NVLM+3614Pd9/rL+CS7M+GCqKPSFIqL+uRrM+DyiaPb4BpL++OLM+GpukPabAn78cL7M+CS2xPYl2m78qGrM+JJC5Pfkul7+gDrM+SjnDPSzkkr8+DLM+F5/LPdWYjr/sEbM+zC7UPTRKir9gErM+3B7bPXX1hb8ND7M+wDHfPWKhgb+LErM+6mvkPV+Zer9RF7M+HyPpPaH1cb++FrM+debuPQlWab9LBrM+TtnzPTK1YL/iCbM+aq/4PZAWWL9UGLM+8Mb9Pex9T7/tLLM+AQMCPt7cRr/yLbM+bq8DPp45Pr/UIbM+MBEFPmeYNb9GB7M+xfAFPtL4LL+O+rI+wJ8HPgBXJL9g9rI+8CIJPrSxG79QBrM+pcsKPgcME78uErM+dxkMPkpmCr8mFLM+7FoNPuC/Ab/1DLM+yS8OPoIw8r64C7M+WPgOPrjh4L5o9bI+NukOPq+Tz75Y3LI+V9AOPixGvr5A0bI+vWoPPkn3rL6I2LI+vtAQPu6nm76M4bI+9tMRPrRYir7u67I+A70SPvQccr40B7M+TPETPvKWT76hL7M+YjMVPv0ALb66LrM+7n8VPt5iCr4AK7M+3PkVPliJz71hKbM+lHoWPkprir2HH7M+HNcVPjR2Cr1SGrM+444VPv4frbauGLM+oqEVPltyCj3lELM+76UVPsJoij3cDbM+VJgVPux3zz0AELM+wmUVPv5ECj52DbM++DQVPmjgLD5UA7M+kMgUPmuCTz5U97I+oDwUPpAccj57+7I+dGQUPltWij7c+rI+4LYUPhahmz5u+bI+JIMUPizorD7B/bI+4BIUPk4wvj7wAbM+zp0TPsx5zz4W/rI+SBcTPobA4D5G67I+ge8RPqQL8j5y8bI+rtYRPsSsAT8w7rI+SrQQPntVCj/t67I+JZIPPlL8Ej8R6LI+H2QOPoafGz8477I+VBcOPqI5JD9F1rI+DQwMPsbYLD9J87I+UCcMPoh8NT8D+LI+jNUKPnwjPj/xBLM+8qwJPtLJRj+2/rI+OPAHPhJwTz+sC7M+mLQGPgoTWD+KD7M+tqUEPiKxYD+6ArM+gKMBPsZOaT8kALM+3mX9PbjxcT9e+bI+NCn4PWqWej9w9rI+pHfzPXicgT+2+rI+el7uPTrshT+iDLM+IvHoPc49ij8YILM+XsHjPfSNjj+ZL7M+wBTdPQbdkj+OR7M+XNPWPZ4jlz+gTrM+fuzMPblzmz94YbM+NETHPdu/nz9/X7M+eN68PX0PpD9yWbM+pzGyPRRbqD91U7M+ggqmPfCgrD9KWLM+dByYPabmsD9wVLM+4uKIPQgktT+eR7M+wL1rPQJluT9QPLM+ptdCPYylvT8MM7M+yrMQPcQdwj/eSLM+3E26PLCexj8QXbM+Bvb8OzG4yj/gYrM+BGgVOxgOzT+hY7M+MeaVM+QNzb/IFKM+Lm+OtlS2yr9WFKM+PIMMO9KRxr/wEKM+A1LdO13zwb+gBaM+LYGePLRxvb8c+qI+njv4PHYxub9q/KI+guwrPRD5tL/gAqM+zrNVPbLBsL+iBKM+v1N7PX6ArL/I/aI+hFKMPUxGqL9C9qI+1L6bPSgCpL+46aI+YEGnPSS+n7914aI+PkyzPU12m79Q1qI+IK+9PRYql7+myKI+vA/GPZDgkr9czKI+mbjPPZSTjr98zqI+JTDXPa9Kir/+16I+clDgPTD4hb922KI+rCTlPXqkgb+P2aI+8X/qPUCher8C4aI+4vXvPdD9cb9G4aI+KJH1PflZab9GzqI+bIT5Pcq2YL8UyqI+jiX+PaIYWL8e2aI+ciECPpOAT79i9aI+HJkFPjHhRr+A9KI+aOkGPihBPr+I5qI+GrUIPu6dNb/ZyaI+FJMJPrL6LL/av6I+1j8LPudXJL8GvKI+HwsNPtCxG7+mwaI+dYsOPmQLE79ax6I+YIcPPhhnCr9k1KI+LHMRPhLCAb983KI+OBsTPtw08r5e1aI+NrMTPoLl4L5Gz6I+VFEUPlSYz76Ky6I+nBYVPoZJvr5VvKI+cokVPgL4rL5ivaI+TLYWPgOpm77cx6I+rIgXPslair761aI+7ogYPvQhcr6s7KI+3sgZPnKVT77WAqM+SHQaPiQELb5i/aI+0mgaPr1pCr5U8qI+YXwaPr6ez73C7qI+GMwaPm5+ir0A9aI+ogUbPtyYCr3Q9aI+DkQbPsfFP7jo86I+OmQbPr88Cj3D7aI+TGobPjxKij1C4aI+0OcaPoRZzz3o1KI+TwAaPj08Cj5I1aI+QCAaPjTaLD4d1aI+HDcaPql5Tz7U06I+nCkaPg4Pcj4Q36I+nJAaPtdSij6R06I+i0AaPoahmz5Cz6I+nPUZPjTtrD4G2KI+ks8ZPi02vj6sz6I+IP8YPv6Azz680KI+m74YPmrJ4D7Iv6I+gFsXPs4V8j48w6I+uNMWPi6yAT+Wx6I+CvAVPuZZCj/0yKI+jjAVPkz8Ej+OtKI+q18TPvydGz/+uaI+6CYTPlU6JD+Ho6I+PiMRPjLcLD8SvKI+sQQRPhWANT+0wqI+23APPqolPj9yyaI+rqkNPpvJRj9FxaI+64gLPv9uTz/kyaI+kuEJPjsQWD9ex6I+ONEHPsqsYD+1vaI+Z/EEPrJMaT+jxaI+JIgCPnPycT94y6I+RmIAPvqXej8nyqI+hu77PZOcgT+wwqI+aaP1PQnrhT94wKI+1j/uPRA9ij+70KI+fLzoPYKPjj8w56I+Me7iPVLfkj/x9qI+7Q3cPYsklz8o+qI+kBvRPbJymz8ID6M+DnPKPUS9nz82FKM+uJm/PTgOpD80D6M+mjq1PYVcqD+8B6M+bMupPU6frD/qA6M+soeaPfjmsD8M/6I+kJyLPRIotT8086I+AFJyPdJtuT++7KI+W5NKPYqzvT8C5qI+IMMYPaImwj8f+6I+K5zCPFahxj+QDqM+6b4CPJ64yj8QFKM+2dEXOykOzT++FKM+FvBCNeYNzb/qxZI+p7sktqC2yr+KxZI+e0QOO+KTxr+twpI+PITjO9n5wb/7uJI+/cqjPBB3vb/XrpI+Rpv+PKQtub+YsJI+vOksPWT2tL/5t5I+3hFYPQK7sL/Su5I+grx8PW1/rL9muZI+JNOOPTM/qL9wrpI+namcPaoApL9po5I+YiWqPe65n79klpI+4oW0PWx3m79ajpI+MNPAPTcrl7/7g5I+TgfKPYzgkr/NiJI+7u7TPWaRjr9WhZI+xEXaPcJJir8CkJI+aPbjPer4hb/Ak5I+I1LpPR+pgb8MnZI+ocPwPeWter8rqZI+5GD3PToMcr9ItZI+atX9PdBmab/PrZI+ItIAPqTCYL/JqJI+2gQDPrMiWL9GrZI+VtoFPr6FT792tJI+kK4IPnzlRr/mqZI+oJoJPvVHPr+Sp5I+ThkMPlalNb8goZI+AgwOPvsALb9QmZI+4sEPPitaJL8FhZI+tIoQPmSxG79IfZI+zlQRPq4IE78OfJI+wjASPuViCr+uhJI+ZOoTPtTAAb/Wk5I+ikkWPoI28r5YlpI+dqoXPqDn4L7ul5I+1MQYPq2Yz771mZI+tuAZPrhHvr4sk5I+WrQaPvb0rL5/kZI+vKwbPuymm76klpI+WBgcPhJZir7CopI+khMdPmkfcr4YtJI+rGkePoWTT76GvpI+tJwePuQILb4Fy5I+zjkfPmxwCr4VxZI+wUQfPk6vz70qv5I+b2ofPqKJir2kupI+fGMfPl6uCr2esZI+hmQfPvolsbh3qJI+G0UfPj78CT1CrJI+zpcfPv4pij0UpZI+mncfPiRNzz2YmpI+Fu4ePgI8Cj7wm5I+mAofPtTYLD7YnpI+EkYfPsp4Tz6DpZI+RKgfPmYPcj5kr5I+L8gfPuxUij4Qp5I+pF8fPqijmz4Go5I+WicfPk/vrD7kopI+KscePio3vj5vjZI+OEodPmaEzz7GipI+UKIcPurQ4D4Sg5I++nIbPhge8j6Sj5I+lFcbPuCzAT9qjpI+WRoaPgxZCj9ckZI+k78ZPpn4Ej9keZI+GM8XPuCaGz+GfZI+dKcXPvA6JD/4aZI+DrIVPmneLD9wdJI+AbwUPtd/NT98c5I+lXASPiAlPj+lfZI+atwQPjzKRj9gi5I+HZwPPqhtTz9rjZI+bdcNPqEKWD8kepI+ocoKPjSpYD9qcZI+6vsHPolJaT/feZI+PjAFPo7ucT+5hpI+QsMCPhCSej+MhZI+4QUAPtiZgT94eZI+zp35Pc7phT+IcJI+pnDyPQk8ij+yh5I+qGbtPTGNjj+knJI+0L7mPUrdkj+opJI++FjfPdollz/CqZI+sjHVPRp1mz8xvJI+XubNPSbDnz8+wpI+6izEPXQTpD9RuJI+wnq5PadfqD9NsJI+IyCtPVSgrD/ErZI+aimdPQrosD9Fq5I+dg2OPZoutT8do5I+Izl5PUV2uT/VoZI+um1SPZq5vT+jn5I+YDofPSAkwj9brJI+jU3GPJifxj/cvpI+d3YDPEC4yj/8xJI+2KkXOyMOzT/QxZI+uC3TteoNzb8Kd4I+UgOuNQu3yr/KdoI+s4UQO4uWxr/5dII+Il3rO9sCwr/nb4I+J0CrPOyEvb/GbYI+9R8GPY81ub/LaoI+nAYyPYL2tL8Ka4I+RDJaPTC4sL/La4I+hSR+PdSCrL8SaoI+LgmRPZI/qL/TXII+atWdPZoDpL/nU4I+wXasPXq7n7+tSoI+PK62PRF5m7+IRoI+RHbDPWgtl78zQ4I+SszNPafhkr+cQYI+GonXPSaRjr9EOII+EmfdPUZIir/UQYI+tc3mPeT3hb8KR4I+GGbsPfupgb/lVYI+Dv/0PTqxer+oY4I+iET8PX4Ocr8Pb4I+gf4APrVnab9RbYI+DDkCPt7BYL97bII+viMEPhIhWL/waoI+KdgGPr+GT78IZ4I+AgcKPprmRr/gWYI+1lALPtlGPr8kXYI+T9INPjamNb9QYII+KGAQPjkFLb9EXII+nL8SPv5dJL/1UoI+mBAUPt60G798VoI+V3MVPioME7/PUYI+BXAWPv5lCr99R4I+CJIXPhjBAb8OSYI+oDgZPu008r5MTII+4I4aPrDl4L7+ToI+tbQbPqqVz74bUII+3sAcPlBFvr40T4I+rK4dPrD1rL5cUII+iLAePlyqm77yWoI+BbkfPmdbir4QY4I+nLggPiobcr5ZZ4I+uIMhPpKMT77rbII+fakhPsgDLb5ufoI+O14iPqhvCr6PfII+vkciPvm0z70yfII+SLsiPo6Pir1JfII+cHUjPlHECr1/coI+99IjPlogBLn8YYI+b3kjPsu6CT3HbYI+efAjPiYQij3GcII+yDAkPgpGzz1/bYI+cAskPrA+Cj5ZbII+EPEjPrbdLD7MaII+zuQjPq59Tz46ZoI+U+gjPrQPcj6naII+InkjPrRTij5HZYI+qiMjPl6hmz7dZYI+NzwjPrfrrD5RZ4I+CBQjPjU0vj6+UYI+FGMhPryDzz5SRYI+mBYgPuTV4D6ARII+6lQfPmAj8j5wU4I+amMfPmWzAT8KTII+XMQdPv5VCj82ToI+KokdPlb0Ej8qN4I+0I8bPouXGz/jOII+0mUbPlg6JD+FJ4I+CkoZPkrfLD+aI4I+vGYXPlSBNT9EI4I+RTkVPsImPj9CM4I+zjoUPvPKRj9mPYI+KNMSPrBtTz9dPoI+BvoQPs4KWD9dLII+OqgNPrGqYD+0J4I+7LEKPqtNaT+oNII+4y8IPhX0cT8wToI+xFoGPrWUej8YT4I+k2kDPlybgT/jQ4I+kC8APiPrhT+iOII+Zrz4PYY7ij+3RII+hf3xPaGLjj+CUoI+wcnqPSfakj//V4I+bIjiPeQnlz/9YoI+pwzaPdR2mz8KaoI+Hi/RPeLHnz8Ka4I+8UjIPU4VpD9iYYI+AM+8PfxaqD8JXII+hJmuPRWcrD/4XII+fcaePSjgsD8gXII+ioOOPY4ntT+hVoI+xs56Pe5ouT+aWII+NpJSPQCrvT93W4I+bPQePTUYwj/+XYI+tHjEPEmcxj8Zb4I+Z2ACPNi3yj/jdYI+/kAXOwwOzT/mdoI+6X1QNdoNzb9OUGQ+LEiPNbS2yr+aT2Q++HoPO6yUxr9BS2Q+8/joO3D+wb9AQmQ+lMCqPAyFvb/qSWQ+2m4IPeA8ub/CSWQ+snw2PSH1tL9aPmQ+l/5ZPTC3sL9+NWQ+PnN+PS2GrL9QLmQ+JkqSPchCqL84EWQ+LBCfPaoFpL/wB2Q+MCCuPTy8n7+LC2Q+1Dq5PQZ0m7/eCWQ+AHPEPQQol7++BGQ+emLOPaDfkr+O72M+Zs7YPfyRjr9b12M+di3gPbxHir8N6GM+04jpPRj2hb938WM+zzfvPW+mgb8BDmQ+QFD3PdSqer9iKWQ++s7+PcwJcr8TQWQ+7JECPslmab88SmQ+rGEEPojEYL9YVGQ+8IsGPvolWL/aSmQ+4BgJPjqLT78XOmQ+cxgMPr/sRr/wLmQ+XEcOPjtNPr/cQ2Q+3/MQPkyrNb/wRWQ+FjITPjEILb/3L2Q+hfUUPsxeJL/AJmQ+8SYWPsK0G78mN2Q+rsQXPjIME79AL2Q+hBQZPmlnCr8gFWQ+hMEaPgvBAb9NEWQ+9IYcPlk08r5HGmQ+HCEePibm4L5+I2Q+snQfPgeXz74FJ2Q+3n8gPt5Hvr7+JmQ+KlYhPqT5rL4mJ2Q+iQkiPlOum74lMWQ+1qsiPoxfir5gNmQ+e3cjPpUjcr69PGQ+VlIkPl6XT74EU2Q+viclPtgLLb5vbGQ+JrUlPpt1Cr6ybWQ+N+wlPl7Ez71bd2Q+Oa0mPomcir0memQ+OGQnPuPkCr1mcWQ+tgUoPowqI7n6W2Q+YMYnPpeSCT1gXWQ+w2UnPoT8iT1OWWQ+SDInPvk3zz2aUmQ+sAknPkY6Cj4QTGQ+huomPlDZLD6URGQ+QuwmPlh2Tz7SRWQ+DE4nPoAHcj66YGQ+MswnPrFMij4QX2Q+9m4nPmqWmz6GUmQ+sNImPtnerD74RmQ+1uYlPrAqvj4GJWQ+0HokPlx+zz4cE2Q+tr8jPpLQ4D4zFmQ+70sjPjof8j7iGmQ+nLMiPmCxAT+iBWQ+DNYgPvlSCj+pCWQ+QrYgPjfxEj9y4mM+LsEePmGUGz9y3mM+2ToePtI2JD8qvmM+qsIbPvDdLD/Ct2M+teQZPniCNT+Ux2M+5HEYPv0oPj+C4GM+RYEXPqrNRj9w7WM+APMVPhxyTz85+mM+4xEUPugTWD/b/GM+IFURPo60YD80BGQ+dGsOPptVaT8fEWQ+GJ4LPl73cT/3JmQ+XCkJPiyRej9OHGQ+W3MFPpGZgT8xCWQ+dCUCPo7qhT+I9GM+T9v8PU89ij86AWQ+iab2PcWNjj+0EmQ+Z4zvPaLckj+oI2Q+umXnPesrlz88NWQ+ov3ePeh3mz/6LmQ+6WXUPX7Hnz8xLGQ+UdPKPQUSpD/OJWQ+cIG+PVBVqD/UH2Q+t8mvPceYrD+WImQ+noigPf7dsD8VJmQ+nYyQPbkitT9eLGQ+XS1/PTxSuT9uNGQ+B49QPYecvT8qL2Q+6kwfPbIGwj+xJGQ+hunAPPSVxj/6QGQ+w9X9O9C2yj/wTWQ+XMgUO8INzT85UGQ+dO3XNs0Nzb+EskM+63YKNVm2yr+csUM+QFMOO0iSxr8GrEM+NhvlO/b2wb9ooEM+lgeoPEF/vb/6qkM+4D0IPRhAub9wsUM+3fk4PVb4tL8CpUM+smxbPUi8sL8+nkM+lVeAPcGHrL9klUM+wgyTPetDqL/Qd0M+VDGgPVACpL+EekM+XKKuPdq6n78OiEM+CDq7PW92m7+mkUM+WP/HPdkpl7/WiUM+bffQPY7fkr9gaEM+mCbaPWSTjr89SUM+5njiPcNGir/CUUM+7obrPcD0hb9CXkM+biTyPS6kgb/0c0M+7u35PSaler+OiEM+SHcAPt0Bcr8onUM+8msDPhRiab8FrkM+EysGPl3CYL9GuEM+QW0IPgIoWL9muUM+yGsLPnKKT7/WokM+aMwNPmfuRr+/pEM+z6wQPtFNPr8uukM+wwITPuKpNb/0v0M+3/MUPv8GLb+3ukM+YlUXPvtdJL8cvUM+4A0ZPnC0G79syUM+t9saPkgLE78YvEM+fBUcPrljCr8rkUM+3OocPjK9Ab+Lh0M+AIYePoUw8r7KkUM++5AgPiDk4L7ck0M+gP4hPjOWz74WkEM+TPYiPgZIvr6vi0M+qMQjPuD6rL5zkEM+K40kPmaym75Cp0M+3KElPmNlir6StkM+nsAmPiQvcr50vkM+eIknPlmfT75Iz0M+QVIoPvQSLb496UM+kmEpPo57Cr4u6EM+ua0pPl7Oz73c6UM+SA8qPtWuir3h70M+8YQqPsAUC71o5EM+xqwqPrT0S7ms1UM+mH8qPkNyCT263EM+w5EqPl7uiT0S3UM+SbIqPqgszz3W1kM+1r4qPlo1Cj520EM+mM8qPr7TLD5wzkM+wPAqPhNwTz4I2UM+cWorPhkEcj5I7kM+yccrPhFIij4E2EM+EG0qPuSOmz6IvUM+pxcpPlrarD7YvEM+iq4oPp4pvj51tEM+DTAoPhh6zz40pEM+FqsnPobF4D4fkUM+yEQmPgIU8j6UhEM+ku8kPkOuAT+UbkM+5EQjPhpRCj/+cEM+IjgjPiDxEj8QWEM+5q0hPs2UGz+GT0M+vssgPlI4JD8TO0M+QIcePr7eLD92O0M+3I8cPkKBNT/QREM+p2YaPo8mPj/CU0M+qKoYPtvLRj+ZYkM+QN8WPrBwTz+DeEM+yMoUPiATWD/Aj0M+eDUSPjCyYD+hnkM+bCUPPl5QaT+cnkM+IyMMPhn0cT9sqEM+ZowKPryVej/nrUM+QR0IPlGegT9OqUM+GnAFPtfwhT99nEM+fP8BPnVDij98n0M+tNL9PdKPjj8EmUM+wsP0PSLfkj98r0M+gePsPYculz8qqkM+hrDjPfx5mz+qk0M+LijYPZDInz/0jUM+aGPNPWAUpD/wmkM+zv/APcxTqD+8mUM+wC6xPXabrD/pnEM+QiqjParcsD8QkUM+ixGSPZ0dtT85lEM+NHOAPY9BuT9Nm0M+mm9OPUmPvT9ymEM+AZAePWD2wT/+m0M+Upq8PIyPxj+Wq0M+0bT1O6a1yj+VsUM++5IRO6gNzT+SskM+ApYUNcYNzb+1FCM+ihuRswa2yr+wEyM+3yoNO/SPxr9eDSM+zgzhO7Lvwb8EACM+xCKlPAR7vb/yCSM+nBgIPRxBub8PFCM+/FA6PfL4tL/UCyM+HG5cPT23sL/8EiM++GF/PQ+ArL/WFSM+hFWSPWJEqL/K/SI+MlqiPZsHpL9QAyM+IBqyPUK/n78gBSM+dSe+PTh5m78p/yI+ZkrKPT0rl7/Q9SI+ykDSPcTikr/i4CI+gEncPYaTjr/GwyI+1VvjPTRDir+YxiI+OCPrPerwhb/KzyI+eR7yPV+hgb862SI+R3v6Pf+jer9E5SI+uVYBPqgCcr9K9CI+1MsEPl5kab9wCyM+7/IHPqjIYL+GGiM+L7sKPocwWL+QIiM+YR0OPjaQT7+iDCM+iCoQPlHwRr/wEiM+UuoSPixPPr+ENCM+WHEVPjqpNb/+PyM+RhgXPhgDLb/IPyM+/AoZPl5ZJL/qOiM+4pMaPieyG7+wPiM+HLwcPtwME78gOSM+OcgePtBlCr+2FiM+OMgfPibAAb/fFSM+KJshPnI58r6UKCM+LP4jPurp4L7JGCM+cxwlPsCZz74GAyM+tq4lPodKvr5m9CI+fnUmPhX8rL5T8iI+0BQnPgCym76kAyM+RsInPvZnir78ISM+lBMpPlw6cr44OiM+1EMqPgarT76QVyM+zpMrPkobLb40aCM+luUsPgWECr7WYCM+ziItPorgz73wZiM+UJEtPvPCir2oaiM+FZctPkhEC71sbCM+0BIuPghrcrnAUiM+fZItPlhYCT0QQCM+EOQsPv/eiT0aQCM+xgQtPpoezz2gPyM+1kEtPhkwCj5MPiM+FoYtPurQLD7mOyM+/a8tPm9uTz5cRyM+bR4uPnoDcj4eVCM+pCIuPmhIij6aPCM+IMAsPtKMmz56HCM+8CYrPjrZrD4yHyM+XLMqPs4ovj7AHiM+nmYqPsJ4zz4MHCM+NHUqPtnG4D7EFSM+8oApPk4V8j4sDCM+byUoPkKvAT9o7iI+bnQmPrhTCj/04SI+haglPm32Ej843SI+kbkkPviWGz8YxSI+BsMiPsE5JD+esCI+6mEgPtzgLD9LuyI+WsoePuyGNT8T2iI+2nAdPqAsPj8e9CI+jLAbPuTTRj+6CiM+zvQZPrl7Tz9OJCM+FtoXPpggWD/UPCM+KGsVPuy9YD8zPiM+6CYSPs9TaT8yIyM+/VUOPnHzcT8mJSM+vIcMPoiVej+CJSM+g6QJPt+egT+OHyM+OsMGPhTzhT9YFiM+CqwDPqJGij/qHCM+sx8BPvKPjj8DHCM+DT/4PUTckj9SLCM+ZUDvPZ4rlz9aGCM+7QvmPRd6mz8UAyM+GKjbPUTEnz8/8iI+JP3OPRoPpD9OASM+4urBPTBTqD95CSM+egizPbCfrD8iDiM+tAimPdTfsD/W+iI+sHGUPeAZtT8y9SI+nBuBPQ02uT9y+SI+VtRMPauHvT+IBiM+fgAdPaj+wT+iGiM+pcTAPHSUxj/SGCM+eh7/O6+2yj+qFSM++mYVO+ENzT8CFSM+OMzgsrENzb/wdgI+dAkRtWi1yr8vdgI+4cwKO+aLxr/UcQI+vHDZO1flwb/IaQI+aJSgPHZ6vb9tcwI+OMcIPaFAub+tfgI+9kw7PYf9tL/1eAI+R2BgPV+7sL9+iQI+EpyBPfyArL9cjgI+AZCTPcw+qL/8dgI+ShiiPY8EpL+DdAI+bC6yPR28n79gcAI+pGW9PVZ4m7+9XAI+QiLKPZQsl7+fUAI+rx/TPcLnkr9ITwI+6uPePbaXjr/iSQI+7kLmPahFir/WTAI+z9jtPeLyhb9xSgI+38T0PbKjgb9WRAI+vQP9PQ+per9ASAI+NqYCPjgKcr/KUwI+PlEGPjlqab/qZgI+A/oIPqLSYL88dgI+2psMPp43WL/cdQI+IfEPPvKUT78VbQI+CCISPoLwRr8geAI+rnoUPgpOPr9OowI+WN4WPsGnNb8juQI+TtYYPp4CLb+9yQI+NVwbPnlZJL/BvwI++N0cPvKyG78ntQI+ou0ePg4OE79YrQI+tDYhPqhmCr/UkwI+Np0iPgy/Ab+3iAI+GcsjPiQ58r4elgI+KKUlPsbt4L72iAI+XqomPhaez77CcQI+lhInPmlOvr4uYAI+xggoPgL/rL5CVwI+/twoPvi0m76mZwI+1PcpPpBtir5+lAI++ocrPt8/cr7wqAI+mF4sPh2mT744uQI+xgUtPlQWLb6UvwI+EIouPpKECr68vwI+rIIvPpjjz70sxgI+WskvPorGir0JyQI+MrEvPlZeC70oywI+7PovPubSjrm+sgI+BnMvPko6CT21oAI+/xgvPsTOiT0zswI+wtEvPngPzz0qvAI+9xwwPqoqCj4pvwI+/k4wPr/MLD6BuAI+hi0wPiRoTz5IugI+xiUwPuj4cT4mtQI+EHsvPhlFij6ipAI+9ZAuPjKMmz4fkgI+BMAtPn7YrD5DjQI+phYtPlomvj5VhAI+gC8sPpp1zz7khQI+w9crPmLF4D7xigI+plgrPqYV8j4OjgI+FLgqPlyxAT/wgwI+6DQqPuBVCj/aZAI+F8woPnz6Ej8sZQI+SOonPv6ZGz9oTwI+8mclPrY9JD/ZOwI+pAYjPlLjLD9KNwI+/swgPrKJNT+jSwI+VvAePrgtPj/AawI+GKUcPh7VRj+bkgI+Fw8bPlR+Tz9SqgI+NBUZPgclWD/bugI+wBAXPoDBYD8RrAI+kAwUPgJXaT+TjgI+OkQQPsz0cT9ojQI+PtANPmyWej9ckgI+ZrMKPr6fgT9hkgI+evoHPujzhT8wiAI+9eQEPoBFij/gggI+wuMBPhyLjj/0jgI+TMH4PQjZkj8hnwI+3QDxPeUmlz/1hgI+NijnPVV2mz+HdQI+clLdPXy/nz9SYQI+YYrQPegGpD/tagI+/pvCPSRTqD/qeQI+YKm1PZijrD/7fQI++vmoPVzmsD+dbgI+wqiXPTEVtT9KXwI+TIqBPRoruT/AYwI+pIJKPaZ1vT9ggQI+PesWPUT+wT8+jQI+rvq+PNqVxj/ifgI+GEwAPPi2yj9IeAI+g0IWO+oNzT9AdwI+7WkGNXYNzb/QssM9J9FitSq0yr/7s8M9adsFO1iFxr+GusM9j33MO/XXwb+rzMM9xUKaPJR9vb9W5cM9rwAKPQo8ub/o88M9qzA6PZr+tL852sM96cFiPQK7sL/658M9ziGCPceCrL8I3sM9vlKUPW4/qL/ctcM9SIWiPdgDpL/wscM9TjCyPfG5n79insM9+YC8PX52m7+0csM9xUfJPeIsl7/yV8M9YrbTPS3nkr9qasM98kzfPRGWjr//hMM9YOflPQFEir9ikcM9mJXtPS/yhb8veMM9wkv1Pb6lgb+rYcM91Qb/PZ6ser9nX8M9+JoDPnYPcr/mb8M9Eo4HPk5vab/ihsM9JFUKPoDWYL9bmsM9m+kNPoU3WL+khMM9LNEQPq6RT79AjsM9IOsSPt7rRr8Uw8M99EwVPnxMPr9IOMQ992sYPsGmNb/VcMQ9qNEaPh//LL/Yf8Q9YOEcPqlWJL/EZcQ9fjMePoCzG7/pVcQ9EL8gPkEOE7/2QsQ9lgkjPudoCr/SKsQ9LCElPjbBAb+8AcQ9jP4lPtI48r5g9cM98/YmPrry4L4S+sM9NI8oPuCmz75V8MM97m4pPihZvr7O3sM9ep4qPv8Jrb5fzsM9b7grPhi+m74Q3MM9W8QsPud0ir4EDcQ9hGstPmZNcr6BDcQ9rLwtPjewT74gGMQ9/okuPmIXLb52G8Q9OPYvPk2HCr56LcQ9OTcxPk7xz72QSMQ9vIsxPjzUir3wVsQ9lOExPnpsC73ZQsQ9sYMxPguQjrnALcQ9U3gxPnRDCT0VMcQ9lLsxPlXYiT3MVMQ9ZBwyPi4Yzz2sZ8Q95sgxPqMtCj6ja8Q90mAxPnTOLD7ZZsQ93AUxPhRqTz78XMQ9iPwwPur5cT4sNMQ9vs8wPoVEij52EMQ9NIgwPniKmz7i78M9dpAvPoDWrD5Y9MM9zhMvPt4lvj79GcQ9XPsuPvB0zz4EPMQ9WpguPpPF4D5GVcQ98jAuPlsV8j4aVsQ9yqEtPhCwAT/NNMQ9FHUtPgRTCj9T58M9lIQrPuz2Ej+KxsM9Mo0pPgaUGz9YmcM9818mPuY4JD9FecM9HgIkPuvfLD8CZcM9iLUhPm6JNT/OesM9XiMgPoIxPj/WxcM9aI8ePqDYRj8SOMQ9qHkdPq6BTz9CasQ9lMwbPn4oWD8BgcQ9W7sZPpDCYD+8RMQ9PCsWPg5daT//GsQ9EqMSPjz3cT94+MM9jqgOPpWTej+J/sM9JIUKPmCdgT8sDsQ9DK8HPqjvhT/27sM9lFIEPmRBij+kyMM9vG8BPlCIjj/h48M9Np34PbTXkj8hCMQ9jnzyPV4jlz9I88M9hAPoPU9vmz+T3MM9crDcPfO4nz8jo8M9SCrQPSgCpD88pcM9cvfCPSxOqD9SwcM9+uG1PbybrD+wycM9BmmoPeffsD+4rsM9A6KXPTQMtT/ImsM9gpqAPbwvuT+NosM9hnpLPZ9xvT9bz8M9RqgUPcj9wT/s28M9WvW9PPiVxj9MwMM9W08APPy2yj+ttMM9WmIWO+gNzT/nssM91AkPNYANzb8pd4I9AxzBtUS0yr/yd4I9xEoGO72Fxr+cfYI9f27NO7TZwb8WkoI9DlSbPK6Dvb9msII94ZoLPRE8ub/Gt4I97K05Pcr/tL+WnYI9DDtjPbq9sL8nl4I9JrCCPYCGrL+OiYI9cyiVPVBHqL97coI9OamkPSkIpL+QcYI9PoCzPSS8n7/DUoI92zO9PRZ0m78wMYI9LljIPY0tl79EH4I9wGLUPf7kkr8cMoI9X2rfPTiVjr8WW4I9/LvmPdZFir/QdII9TBDvPfT0hb/4TYI9bOv2PZWngb/NNYI9mjAAPmiver/CNII9vDoEPhYNcr8qQYI9gLYHPo5pab9RSoI9/8gKPk7KYL92T4I9S9gNPqQuWL+qN4I9xG0RPjaMT7+vXoI9WxMUPijoRr8Aq4I9GGYWPgZIPr/6H4M9aSEZPsCjNb/rV4M96r0bPlL+LL9OX4M9yjAePuhYJL+0Q4M9uukfPqa1G79zL4M9ZCoiPpgPE7/CFIM9bhIkPqBpCr+K+YI9+8QlPnjCAb/8zYI9Mp0mPiY48r4CroI9dpInPmLy4L7awII9xDkpPjqqz77p14I9n0sqPlJdvr5l2II93HQrPhIOrb7AyYI91K0sPlzCm75AzoI9ZgUuPt55ir5K64I9DTkvPolbcr4m2YI9cpwvPmXCT74h24I9OngwPsQlLb6L4YI9kn0xPrqRCr5q+YI9zk8yPmQA0L0cD4M9itYyPibRir2sCoM9ZAozPklLC72884I9klwyPr0oZbmu8II92j0yPkiICT06CYM9NKMyPj8Aij3lMIM9ojwzPgo6zz0gZYM9tfAzPmc5Cj6ceIM9bp0zPpDXLD5beIM9TlYzPudxTz7qXIM9hD8zPjoBcj6uDoM9I4kyPhpHij7K24I9EoAyPoKNmz4Ox4I9mswxPkrWrD72yoI9BuwwPrwlvj7nDoM9BmUwPmh0zz4jR4M9wjgvPirE4D6+aIM9PHMuPl8R8j5jYIM9cOYtPjqqAT+3KIM9T8ktPjlJCj8I5YI9GL8rPmrtEj+eyoI9R8opPrePGz8Up4I9PKgnPjw4JD8vm4I9LgomPirgLD/HlYI9YRUkPoSJNT8woYI9pq0iPnUxPj81yoI9xPYgPhLVRj9aCYM949AePoR7Tz8DHIM9CgIdPiIhWD/RJ4M9tJYaPmDAYD8gAYM9zD0XPuRgaT/V6YI9ZPQTPmD/cT9x1YI9OPQPPoacej8b4YI9OucLPtyfgT/G94I92/oIPhrshT9Zv4I9LYMEPmw8ij9njYI9tPEAPhSHjj/aoYI9inD4PcnWkj9sxoI9usDyPdwglz/W2YI9t97nPYBtmz8l1oI9K8ncPe22nz8+oII9RHvQPUACpD/FnII9x0XEPXxJqD9crYI9JOS1PbiTrD8CqoI9brOnPYrYsD+3hYI9Fr2WPQgJtT9cboI9Bk2APSwwuT/kZ4I9MoFLPdxxvT9egYI9FDcUPQgAwj8tkII93La+PO6Wxj/af4I90yEBPCa3yj9qeII9mP0WO/ANzT9Cd4I9LlQ/NaINzb8qdwI9FMqttsC0yr8gdwI9mGEIO/KIxr/bfAI94F7UOw7iwb8oogI9T9mfPIaEvb+a7AI97/wLPcU6ub/m8gI9m4w5PUz8tL/wxAI91VBiPbe/sL8kmAI9LnKDPRCJrL+HfAI9DAOWPfhRqL9mcAI92ZOnPVINpL9tXgI9X++0PRbBn79tFAI9Kku/PSJzm78V0QE9WvLHPRIsl78k1wE9StbTPRThkr8sBQI9yKbePVOUjr8UTwI9xh/oPSdGir8ChQI9Rj7wPa/5hb91UgI92Ir5Pdyqgb+qIQI9nBIBPnmwer+CDAI9LmkEPuAKcr+1GQI9IogHPlZmab/uGgI9XN0KPrTBYL9S9gE90KcNPrIjWL9K2wE9qzURPp+DT79CYQI9wC8UPvfgRr/qCAM9sokWPg5DPr+m3AM9kIIZPmKhNb9iQAQ9CUkcPqb9LL/iRQQ9RK0ePu1ZJL9REQQ9kqEgPmy1G7/97QM9Ol0iPqoPE7/NugM9GjkkPsxpCr9EhAM9VRMmPrjEAb8gTQM95rYnPpI+8r7LGQM9AfsoPr724L5VPwM9ODYqPhG1z77BxwM9nkEsPh5pvr7pDwQ9ZJktPiMYrb4W9AM9vtguPhrKm76N1wM9tCAwPj9+ir7h3wM9/HgxPhFjcr6ouQM9AkEyPuDJT74qegM9eV4yPpovLb7OfQM9CBYzPq2eCr6jxAM9EDU0PkQS0L2AxQM96j40PpPVir0UwAM9ODU0Poc/C71u4QM9FFA0PiI2R7mG+AM9WHg0PqO2CT3cFQQ9y600Pj4dij3sLAQ9Usw0PtFRzz1TbQQ91PA0PtA7Cj6klAQ9AOMzPvLULD5ImQQ9mNUzPphtTz64UgQ9STo0PhADcj7KvwM9bLQzPpZJij5/RQM9mhszPgKSmz7DMQM9iO8yPvTbrD7DhQM9cvYyPsorvj56UgQ9Wm4yPt95zz7KvwQ9F/swPirG4D6j0wQ9PrIvPvAP8j5sqgQ9dJUuPl2pAT9KPwQ9c4EtPvJJCj+avQM9iggsPoDuEj/JnAM9VrIqPpSPGz/KRgM95oQoPmE2JD/eKgM9JI8mPrvdLD8eJQM9SH8kPtKGNT/zJAM9cBcjPvUtPj97NgM9CWkhPlrPRj8HTAM9Vs8ePm10Tz9MUQM9xOIcPogYWD+ObwM9qS4aPmq5YD/6XgM9VvoWPhJbaT+TVwM9dNMTPjL9cT+7aAM9GIEQPjuhej+FnwM9n3MNPqahgT/BsQM9x0YKPmfrhT/qMgM9JzkFPmg6ij9L5QI9/doAPr6Ijj9m8wI93Af5PbbYkj/+IgM9Q5zyPXgklz8adQM9sA3oPS9xmz9ujAM9afXcPWy+nz/dSgM9TkXSPcAJpD9MMQM9dCfGPcJMqD/bSgM98MS2PSGMrD9OTwM9AKKlPaDSsD/qFQM91tSUPboNtT9qzQI91PqAPRouuT8mjwI9rGVLPcZvvT+SgwI9l8wTPSwAwj/UlQI9ws++PBCXxj8SggI9Yk0BPCu3yj+7eAI95xYXO/INzT9GdwI9tLb2NNANzb/g7vg0Lq0Jtv61yr9Z7I02uCwNO6CPxr+eVvE3BDjhO7Tvwb8qqtQ4TzqmPBZ+vb+/uSY5jUIKPfoxub+MTRk5/n04PQLwtL+WygA5ur9fPdq8sL8C+Xk49uiDPfyCrL9hqkA3NB2VPchRqL/1pPW20lanPTILpL9qscq3PFSzPdbDn7+Uhvy4+J6/PYx2m78cizK52ALJPc8vl7+k/vm4OGbVPVTikr9RN4G4WJPfPSWUjr/VJQe4xOroPZJEir9d5IG3SxbwPR76hb+aNym4pqn5PVeqgb+Z21W4paMAPjKver+SyG64w/sDPhgNcr/8BmG46MwHPtRpab/Rs2+4z4ELPqPCYL8EZtC4LUAOPqweWL9f6Ma4wEwRPlKBT78dZ1E4JvcUPrPfRr/g3Ew5ZHMXPgRBPr8Q5rU5MhUaPmihNb/eLto5LvEcPuEALb+oZd85N7IfPghdJL8eLM05W10hPpK4G7+G4cw59B8jPu4SE78Y6rg5BAolPi1sCr+/Xp85yZsmPlzFAb+dfoI5XswnPig78r5sqEQ5hAspPl3u4L5MwUU5g3IqPresz76UkrA5JowsPr1jvr5JGfw5HDYtPvoVrb5yZgM6+GouPibIm77uDvI5hLgvPlR8ir7K69s5DkIxPgpncr4mx7454toyPnjPT75z05s5u5czPm41Lb5atpM57FU0PuaeCr4CFKU5QkQ1PtQJ0L1s+aw5hm81Ps3Mir3b2rw5wjA1PowpC73xSdc55Ks0PmZ5LblTS+U55pM0PrbPCT0otu456Oo0Prsnij20x+w5I381Pkpgzz1QcPA58IA1PuQ+Cj7TcgE6RrU0PrnLLD45cQo6sxk1PgZhTz7IEPI5XvM0Pkj5cT6GY7E5uKU0PtZGij6TeH85hhg0PgyRmz5Ammc5A78zPsrbrD6WdKU5Cz0zPscmvj763hI6vBYyPgNzzz7u7Sc67d0wPnC/4D6YCh86wNsvPqYK8j6oFAw6CPsuPjqpAT8n/fQ5vLctPjlLCj9DCsU5IQgsPqHwEj++r7c5GhYrPoyUGz/CyqE5Lu8pPjA4JD/DMZQ57tEnPvfcLD+QBYM5nHclPjOENT8M6Vk5HJkjPswqPj/n/zE5L5EhPnbNRj8GEvs45e4ePmByTz+A9+s4oMwcPmAXWD8qsSY5FFAaPta5YD9ezD851GwXPpZcaT/+O1c5nmkUPj//cT9wJX854i8RPquiej8Yk545+PUNPrKigT9ybqw5yoYKPoPxhT/KoI459G0GPghCij8U4oI5YlgCPsSQjj9FZYE5qhH8PQvbkj8KdG85bv3xPRInlz9eqI45HWjnPZR1mz/IdpU5nwrdPezEnz9w64I5gk/TPUYSpD88ynI5dIfIPb9OqD/0ZW45b6m3PR6LrD++Ams5KpSlPeDUsD/iik85KLqVPWAVtT/63QQ5XmeCPYI9uT9b1qQ4H95PPVZ5vT9GEdQ3tn8WPdYDwj/6CvQ3FWrAPN6Xxj+W9iw3ndIBPEW3yj+T0Nc1dEgXO/YNzT9c9xs0D72zNNQNzb+NdgK9aqiAtUK2yr/0cQK9FSUOO1qRxr8CUwK9wi3kO9zywb91+QG9CBKnPDx2vb/kwwG9Sl0HPTArub802AG9hg42PSjotL9s7AG9wzZcPea6sL9CQwK9JkKDPUuBrL/cggK9sGqUPQhRqL/VjwK96JqmPWgJpL+LlwK9h5CxPS/Dn79E7gK9XVy+PYZ3m78MAQO9yjvJPf0ul7/G0AK9oi3VPfjfkr+vigK9TlbePWCSjr/LjwK9YLvnPcREir+WqAK9oRXwPXb5hb+mwwK9ckP5Pb6qgb/2owK9jrgAPpy1er8PdgK92dAEPkIUcr8pWgK9sLoIPg5vab+IVQK9ojgMPnLKYL/GYAK9jJUPPkgkWL+ZTwK9aIoSPvSAT7+e8wG9tmcVPobfRr8sewG9SsYXPrBDPr8VCwG9M9QaPsyjNb8k1gC92lsdPscBLb9k0gC9OLwfPu5cJL9s2QC92D0hPiC4G79euQC9XKkiPqwSE78r2wC9nJIkPlptCr8M+QC9Ro0mPrPIAb9FEAG9CZAoPtpB8r6DNQG9Pi4qPhjx4L6CTwG9vKArPrqlz76KBgG9yhgtPnJevr53agC9VsgtPksYrb6yEwC9DikvPprOm75ILwC913QwPiaEir5LegC9qqAxPlpycr43xAC9ZpMyPmXVT774BwG9hlIzPug2Lb6pMwG9igw0PnCZCr5aMwG9Utk0PoL3z72XHAG9lVk1Pqa7ir2Q4gC9MI41PtwLC73/owC9BnI1Pmm1F7kmewC9A3c1Ph3cCT1SYgC9g0w1PrQkij1LcAC9uDY1PvxZzz0whAC9qvQ0PvA/Cj4KfwC92tA0PgHKLD41UwC970c1PllbTz42dQC9AMw0PjDscT6h1gC9O/IzPjhAij6eDAG93R8zPoSLmz6iEQG9mI0yPrDVrD4EvAC9kPwxPv4dvj4ixv+8KGsxPmJqzz4UWP+8DuUwPva24D7W4v+8EjcwPr0A8j4fZgC9vnkvPsukAT/SiQC9/wkuPp5ICj/csgC9BpAsPsftEj940QC94TkrPoeSGz964gC9O+spPvoxJD+M8QC99iwnPr3VLD+cJAG9IJ8kPjl9NT98bwG92qYiPsklPj9CwwG9pfsgPkTLRj+wLwK9BN8ePkpwTz/tRQK9RJUcPvgTWD8iDwK9luEZPlK2YD/F5wG9yuEWPvxZaT8ExgG9st4TPvr8cT8JnAG9Zq0QPuyfej+6ZwG9uGkNPqahgT/WQwG9hhMKPqnxhT8QQAG9WPEFPvRDij8SOgG9miUCPmqWjj9iUgG9lpX9PZLhkj9edQG9OBjzPTIvlz8fPAG9b7foPTJ+mz+mIgG9KjLePdXGnz8bQgG9ABXSPdAQpD/5cwG9vLXHPUtGqD/sggG9ZvK1PdaIrD8ImQG9inalPRHUsD/6qgG92OqVPT8UtT/h3wG9IhiCPbZGuT9WFQK9wz5SPZiDvT/FWwK9qloZPdwIwj/uVwK9QovCPBSZxj/JawK9tJsCPG63yj9MdQK9p5sXO/sNzT/xdgK9srumNNANzb/UdoK9OIKNtSu2yr+qdIK9uZ0NO9SQxr/DZYK9OE3iO67wwb8AOoK95PSkPGhwvb+JIYK96JMEPfAnub81MoK9iI0zPYjltL8PQoK91DNZPeC5sL/MaoK96hqCPYSErL+0ioK9mG2UPQJSqL8QkIK9kzamPecHpL+6goK94FGwPb67n7+FiYK97Rm7PTJxm78+iIK9PLvGPWYrl7+ghYK9pqPTPerfkr9XfYK9oOndPSCTjr8ZioK9lpLnPe1Hir8KloK97zfxPWb5hb+do4K9pC35PVaqgb9SjoK9Q80APiy0er8aaIK9XLsEPvwOcr9rP4K9Tt0HPmlpab8xLoK9NiMLPlLIYL+wMoK9hvoOPiAlWL8zNYK9R1kSPlGBT79lGIK9Rx4VPtXjRr/O7oG9mFEYPj5FPr/cyYG9qfcaPqKhNb+PpoG9OGEcPuL+LL+Hm4G9dmsePqhaJL9gnIG9IlsgPp63G7/kj4G9HFciPhoTE78FoIG9SHIkPi5tCr86ooG9GkEmPk7HAb99mIG9BeMnPic/8r6ajIG9HjApPu7v4L7UiYG9G6QqPtykz76gfoG9KFAsPgJgvr6MS4G9W7UtPgAZrb4FHoG9HFMuPtrPm756KoG9jHwvPtKHir7+WIG9TQAxPq59cr4GgYG9KrMyPpbhT74Ci4G9fpgzPgQ/Lb6unoG96Bw0Pp6aCr4bpoG9Usg0Pnrtz73cnoG94jo1Pumsir3Oh4G9lns1PlL/Cr1HeoG9TCM1PkGrC7klYoG9eys1Pn7wCT3/RoG94/o0Phspij0USYG9fn01PnNXzz3ZS4G9Rao1Pg88Cj51WIG9Jbk1PubJLD4xToG95gw1PmZfTz4AU4G9iHg0PtfucT46dYG9xyA0PoRBij4ge4G9UpEzPnSNmz42dIG9Gu0yPvbWrD7tWYG9Ht0xPvwbvj5OFIG9dlYwPiRkzz4q9IC9e5cvPpqs4D7uG4G9sO4uPlT28T7aZYG9ewQvPnqgAT8qfYG9fgUuPuxDCj8peoG9AP4rPnznEj++boG99uApPtiNGz86b4G9848oPgMwJD9AjYG9DZImPs/TLD+otYG9SIQkPoZ5NT8n3oG9m3YiPr4iPj8sBoK9NrkgPhDIRj8xR4K9glAePjBvTz+mYoK94CIcPu0UWD9SWoK92NQZPpC3YD9NUIK9eecWPkdbaT80QYK9LN8TPpz+cT9PK4K9zqIQPiKiej/3DoK9tE4NPryigT8X+oG9tfsJPmHyhT+y6oG9nqwFPtpEij/74IG9nN4BPhuZjj+46YG9RHT9PbLmkj9N5oG9jnvzPU8ylz+wx4G9aGzoPVp+mz9JwYG9WFPdPaPFnz8c24G9GtbQPbIPpD+s/4G9bN3GPQVGqD/8B4K9DqS1Pf6NrD8+B4K9ucGmParXsD+UB4K9EoGWPQYatT87GoK9MP+CPXhMuT90N4K9wudTPWyOvT9yX4K9wm0cPdYOwj8qZIK9YEPFPIiaxj/QcIK9abgDPJ+3yj8gdoK9eRwYOwIOzT8Ad4K9qcCdNMwNzb9issO9bi+mtRG2yr9GsMO9//oMOxaQxr+yocO9btbfO//twb/DdsO9T3CiPCFsvb/mX8O9Zg4CPfEkub/Cd8O9zbswPV7itL+CjMO9EY9VPQy6sL8RocO9pt2APb+KrL8irsO9HX+UPQpUqL8mwcO93OelPSgLpL8es8O9+3GxPVG8n78ytMO98yO7PRh0m7/GrsO9TUDHPbcwl7+Mq8O9QLfUPbLjkr/htMO9YmPePRSXjr/aw8O9WXHoPVFNir/xxcO9IxHzPUD9hb/0yMO97Bj7Paargb80t8O9MEABPgWyer/YlcO9XWoEPscOcr8iaMO9SZ0HPjVtab95T8O9kjgLPu3LYL+US8O95OMOPjgmWL98U8O9wt4RPkSAT7/kSsO924gUPvrgRr+cPMO9rrUXPkBAPr/wFcO96bgZPtSfNb9r6MK9GmsbPiAALb8+ysK9388dPm5bJL8swcK9tsYfPla2G7/gssK9uVchPtIRE7/7v8K9i3MjPvFrCr8cvMK9bIglPjDHAb9wrcK9WcknPnZC8r5elMK9sY4pPnP34L7MgcK9oGMrPlCtz752fcK9txUtPkNjvr4Ia8K97+YtPsYarb4cUMK9njMuPhbUm76SUcK9pHYvPlyKir5NecK9c9gwPtB7cr7WlMK9GR0yPprhT77+bsK9OloyPlg/Lb6gZsK9RGEyPpyZCr5aacK9XOAyPh7nz728YMK9G0AzPiujir1EZ8K9TCE0PkDsCr06gsK9UMA0PhAM8rh1dsK9wEo1PrYPCj0iTcK9u9g0PuZAij3NQ8K9t5Q0Puxszz2AR8K9TmY0PuxCCj63cMK9E9I0PsnXLD48c8K9h400PpFsTz7sa8K9zCo0PkT2cT7OasK9GhkzPvZCij5WUMK9viwyPiiOmz7wPMK9I4IxPv/YrD6fO8K9MHEwPsogvj68M8K9aiQvPkBkzz4YFsK9uKIuPjql4D7jLMK9vnAtPjLv8T7mX8K9SP0sPjeeAT+KjcK9GLgsPvhDCj/0g8K9UGArPqzoEj8kY8K9CHcpPvCOGz+0YMK9CvcnPrYxJD96kcK9t/glPmzWLD8uxcK92IUkPhJ4NT8A58K9rL4hPoYgPj/qDMO9z7cfPtLFRj+4VMO95p8dPrZtTz8TgcO9zsIbPgATWD+an8O9sFcZPgu2YD+UpcO9vjoWPoRaaT80lMO9hhwTPgz/cT9Ud8O96u4PPtyjej+iVsO9NLAMPiqkgT/YRcO9CoQJPnL0hT+WOMO9lmkFPoxEij8KKsO9cPUAPo2Wjj8wIsO97Gr6PQLjkj/kAcO9GFbwPZkvlz8B98K9FsbmPUd3mz9R9cK9++LaPVPDnz+/IcO9Ci/QPV4PpD9QS8O9DCDGPb5JqD/9UsO9Ini1PTKOrD/SRcO9dLKlPWzSsD82L8O9wGqUPbIStT9mOMO92PWAPR5HuT9qQ8O9RXpRPcmTvT8sb8O9h7QdPfMSwj/6kMO9TfnGPKGbxj8AqsO9QH8EPMS3yj96scO97noYOwkOzT+GssO9wG3cMcoNzb/2dgK+14G/tf61yr/fdQK+Rz8MO4CPxr9cbgK+oyLdO//rwb9IWAK+3OKfPPNpvb9bTQK+Nuv/PKIlub9KXQK++08vPUrmtL8ZaAK+pAdVPXTAsL9yYgK+PGWAPcKHrL+lUgK+iE2RPWlPqL8KXgK+mKOiPaUMpL/paQK+2dqwPSO/n7+IdQK+iI67PWh0m79QdwK+2AzHPSA0l78UcQK+bHrVPTrpkr8WbQK+sxDgPVecjr8acgK+ugLqPVpNir/6dwK+KXTyPfr7hb8BeQK+Ct35Peiogb/eaQK+PAkAPt2ter8TVQK+BkYDPgwRcr/IPgK+Cz0HPlFuab+ANQK+xI4KPsDKYL+6LQK+6qUNPrcjWL/qMQK+fGYQPnh8T78AOgK+GDUTPjPbRr8eOwK+kAQWPnI7Pr9qKQK+dwcYPkqhNb+MEgK+is4aPuYALb9N9wG+6rgcPgRdJL967gG+VuQePnS4G78M7gG+dvUgPhYTE7+Q8QG+SgEjPltsCr8r6wG+as8kPq7FAb8/2wG+7pcmPlg+8r6AzgG+EFIoPkL04L7XygG+rlcqPhetz77IzQG+eg8sPqZkvr5WxQG+hG8sPpUbrb4kvAG+TDgtPlTSm75gsAG+WiIuPl6Gir6XtAG+XC8vPlpycr6suwG+hKAwPl7bT75psAG+jgMyPuc7Lb5WqQG+6UcyPuiXCr4wpgG+SJUyPpTlz73SoAG+zOQyPrSgir2sqAG+uoYzPubHCr2StQG++nkzPgh/mriwsQG+b8EzPooxCj0uoAG+WoszPlNQij1WoQG+1o4zPqB9zz0hpwG+UE8zPqtMCj7pvgG+9j8zPqDlLD60xAG+M2QzPvZ5Tz4TvwG+a54zPvgJcj5qsgG+gAYzPklNij7ZnAG+EZAyPgqWmz4ejQG+9UEyPnrdrD4oiwG+kvcwPiomvj4wmQG+XpAvPkprzz4AlwG+tHsuPjWu4D7EmgG+I7ctPg7z8T6qpAG+mg0sPpaeAT9ypwG+N7gqPjBDCj+6mQG+wxgpPlLnEj/qjAG++EcnPiiNGz/6lgG+9BcmPowwJD+UvgG+7q4kPtHYLD/S3AG+x74jPgh/NT8+6AG+3mAhPp4mPj/kAgK+Uk8fPnTGRj9QHQK+lUocPh9rTz8qNAK+rxsaPngOWD9kWwK+JdkXPtqzYD8KZwK+KiQVPt1ZaT8sXAK+DCUSPk4Bcj8MTgK+HFoPPs6lej+qQwK+IhoMPv+igT9sOwK+BDMIPsL0hT88PQK+13kEPrZEij+eOQK+wc3/PXSWjj97NQK+go33PRXjkj8WKAK+pobtPVkwlz8BLAK+MDrlPbxzmz/8JQK+1hXZPdTBnz/BNwK+4mvQPeQKpD/cQQK+dHvEPatMqD90QgK+XM+0PUSOrD86QQK+FxikPaXSsD9ENAK+fPiSPdoNtT/cLQK+puB8PUZKuT8sLQK+N89PPSSQvT+SPwK+IOAaPSMPwj9FXQK+/j7DPIKaxj/6cAK+NYcCPJu3yj9PdgK+QnAXOwEOzT8EdwK+TqMWNccNzb+6FCO+/uTpteC1yr+IEyO+lHELO9COxr9oCyO+NCjaO8rpwb/W8yK+Yf6cPIlnvb+q6SK+utz6PNAmub/n/SK+uqstPVTptL9KDSO+yItUPT7CsL9ACCO+nLZ/PRSGrL+G7yK+loqPPXpUqL/k7yK+ehOiPRUSpL9A+yK+ctewPeXGn7+gCyO+1h+9PVB5m78oFiO+nsjHPVM1l792DiO+BgfVPVjpkr/uByO+eCzfPZSbjr9QDCO++VnoPexKir+KEyO+NijwPc34hb/VEiO+JiX3PQKngb+R/iK+ycr9PcSser9W2yK+xkICPk4Pcr/4uSK+TeQFPvxrab+itCK+ZhoJPtrMYL8OtSK+Ft0MPkcnWL8guyK+YtYPPjJ+T79wwCK+nxESPuTYRr9qvSK+Xu4TPhg4Pr/gvyK+zmQWPtydNb9ftCK+5LIZPnH9LL/8kiK+T44bPnVdJL88gSK+kS0ePti3G78nfSK+SeAfPj0QE7/TeSK+RJEhPllqCr+FcyK+TKojPr7GAb+hZCK+bScmPutC8r7WVyK+2vknPpb24L5GWyK+KKYpPlCsz75RaSK+PCQrPvJgvr4UZyK+Q5UrPnwVrb4yVCK+RFssPl7Nm744OCK+9X4tPqqDir5eLiK+DMIuPglvcr6vMiK+LCEwPrjQT76GNSK+ehYxPoIyLb5cKCK+jqowPkCQCr4MGiK+KJgwPljdz71qEyK+xA0xPkujir2+ICK+8PsxPlS6Cr1IKiK+3mgyPoOrQbgUJyK+AagyPhJLCj1kGiK+mVkyPjdVij3mFyK+zcgxPgWBzz0qHCK+XFoxPnpPCj52OyK+jKMxPlDpLD72QSK+0MoxPqp7Tz59LiK+aXUxPk8Rcj56HSK+ldMwPkRTij7UFCK+Q68wPgKYmz5cDSK+cJ0wPjXXrD5WAyK+tv0uPqIhvj4CGiK+uvMtPpFtzz68LCK+fmItPmO34D6MJyK+kJstPuoB8j5qFCK+TJgsPqamAT/uCSK+GForPslICj8eACK+sUwpPvzpEj95+SG+MNkmPjWNGz+sACK+CrYkPkouJD+6GiK+FEAiPprWLD9wKyK+H8EgPqB+NT/tOyK+7NQePoUlPj+bcyK+LK0dPrDIRj8miyK+dkwbPrhtTz/FniK+TPwYPq0LWD/TxiK+zsEVPmKuYD9UzSK+QLASPgRSaT8swCK+jGEPPi37cT/KwyK+4ecMPnaiej8Q1CK++WUKPqChgT+61yK+1qgGPpz0hT+k3yK+nkwDPr9Fij+K3iK+Pt79PTyXjj8N2yK+ESz1PULjkj+M0yK+P+HqPYcwlz+52iK+yPriPTZymz/00SK+rMPWPW69nz972CK+yivOPRr9oz8HxCK+epe/PTpFqD8AwSK+3nixPceLrD+0zSK+jBiiPWrRsD/wyiK+hjmRPQYMtT+KyyK+/EJ5PcRMuT8ZzyK+DGROPSyMvT9+2yK++EAYPYIKwj9d+CK+Pl2/PAqZxj/kDSO+wVMAPGK3yj/0EyO+hTMWO/YNzT/EFCO+bpOINcYNzb98skO+gh23teS1yr8ssUO+WOsKO9GOxr94qEO+dvzXO3Hpwb/6j0O+lYOaPDZmvb/bhkO+gEj1PKknub/Ym0O+PC0rPaLrtL8itEO+NjJTPenAsL+EtUO+3Ix9Pe6DrL8OmkO+ckeOPRZVqL88jEO+wgqhPaARpL88ikO+FhmvPXrIn79+m0O+ufe7PVh7m78IqUO+gwnHPTQzl799pUO+FgnTPWzmkr+vqUO+RPvcPYiXjr9yqkO+8DXlPeVIir8esEO+BrPtPUv2hb+0pkO+Tgf0PTOmgb8iiEO+0CH7Paiser/aVUO+ub8APlQScr84NkO+YbcEPspuab8QOUO+3A4IPtHMYL9cPEO+9mILPtwnWL/gOUO+hPsNPsKCT79TOEO+rGQQPszfRr/xOkO+YvESPuk9Pr/QSEO+HuIVPqKcNb9KR0O+ybwYPnT7LL+cJEO+mroaPtldJL+tAUO+/msdPhS5G79B9kK+jkgfPsQRE7+D9EK+Kv8gPvVqCr9m80K+SbwiPv7EAb/M50K+qGokPoY+8r6I10K+q7glPvby4L4W30K+42AnPmKoz75S90K+EjQpPt5Zvr6xA0O+4ngqPo4Lrb4230K+WLMqPkDAm74eq0K+J+QqPkB2ir5+k0K+D+0rPgxWcr71mkK+dHotPmq5T74wqUK+TtIuPlcdLb7uokK+PDEvPg6ACr61k0K+dnIvPnrJz73YiUK+IqwvPkiXir18i0K+gqYvPp6kCr2rg0K+fY4vPgtgBriQe0K+t5kvPnRVCj0SfEK+0skvPmBcij3mikK+kAEwPiyIzz1GlEK+euAvPjxSCj68rkK+uL0vPt/rLD5/t0K+GPEvPp1/Tz6ZrEK+xlMwPr4Scj6GmUK+LMkvPp9Tij5ClkK+0EgvPkmamz7ilUK+660uPiXarD79l0K+EXstPnIivj5boUK+9fosPihvzz6irkK+BJcsPoa74D4kpEK+yv4rPm4D8j4ZhEK+kH4qPg6lAT+ufUK++zopPtZECj/wdkK+nC8nPozlEj8cakK+PqskPpGJGz+UakK+imgiPr4tJD8AgkK+nmsgPrDXLD8OjEK+wA4fPtx+NT8ymkK+EP4cPqohPj9k0UK+rSIbPrzFRj824UK+GakYPqVtTz+y+0K+98QWPlkPWD+yMEO+6VIUPmSzYD/SQUO+PsURPmRUaT+8QEO+GkAOPkL5cT+hT0O+hDcLPpmeej/NaEO+wX8IPjqhgT/Id0O+7D0FPq70hT8agkO+9fIBPklHij+Gg0O+nAv8PcSYjj8agkO+MmXzPTLlkj9ig0O+bDnpPUQylz97iUO+cQfhPUJzmz9yf0O+oGrUPUa9nz+mf0O+N3fLPbn5oz/EXEO+lGi8PVJDqD/iTUO+9Z2vPRCErD/wSEO+Jd+ePdbIsD9mSEO+HqqNPdgJtT+LYEO+eFd1PatNuT/AdUO+NodMPTSKvT/If0O+YjgWPTMHwj+wlkO+aga8POaXxj9qq0O+PqH8OzW3yj+qsUO+WAoVO+4NzT+CskO+Am2wNccNzb9EUGS+IC6UtAK2yr8MT2S+5O8KO4uPxr/CRmS+ApLXO6vrwb8xL2S+rKSZPLtpvb86JmS+fvPyPLIvub9OOGS+3NgqPVDztL8AWGS+7O5SPYbBsL8nW2S+fPx6PQeFrL+3PmS+AnONPVtUqL8MJ2S+qN2fPS4QpL+KG2S+1JKtPZbCn7+jIWS+iHq4PeZ3m7/ZMWS+ikXEPa0yl78lPWS+sBLRPfzkkr+gR2S+SVTaPRqUjr8SPmS+FVDhPflFir/VPmS+egfqPevzhb9yL2S+5qjwPaykgb8aBGS+gJH3PdCrer+gzWO+Lgb+PV0Pcr9JrmO+76cCPh5tab/SumO+5CsGPgfMYL+CwmO+13oJPh4nWL/BsWO+nocLPiSGT79TsWO+W4EOPhbhRr/BsGO+8AQRPsY7Pr+AsmO+/J8TPrOYNb8rr2O+LDwWPib5LL/EiGO+QoIYPpZYJL8uTGO+SkMaPr6yG7+wN2O+ELcbPv4ME79cP2O+6qsdPmRnCr82TmO+BaQfPr3BAb96WWO+HoAhPj078r6RXmO+GlojPgTy4L5lcWO++lYlPh6nz77ojGO+clEnPm9Uvr5MkGO+yHgoPm4Erb4aYmO+61EoPsy3m77sOGO+DrwoPjlwir6KEmO+LIwpPmhHcr5zAmO+xmUqPlioT74V7WK+C8cqPhkNLb5k4WK+vmQrPp9xCr7y3WK+rBEsPrewz72I5GK+18ssPqSFir2C+GK+02stPhSLCr2q+GK+quItPsAfxbcn8GK+dwQuPv1ICj3X+GK+W0ouPhNZij2h/mK+XtstPrSGzz2VAWO+MnQtPhxPCj5vHmO+SHItPljoLD5qLGO+7JUtPj9/Tz47IGO+GIAtPjwMcj749mK+zIcsPppPij7W5WK+YK8rPgaYmz7S6GK+TtIqPtrcrD4gB2O+kqsqPmMjvj5SAmO+NhYqPuNuzz7XAGO+vWUpPtS84D5qAWO+nqwoPv4G8j4J/2K+KKwnPn+mAT/SAGO+43ImPihICj9SCWO+ekMlPo3pEj/mAWO+4lsjPr6JGz9472K+FH0gPvIqJD+g42K+haQdPtLTLD9Q3mK+n9cbPs58NT8K82K+WDoaPiMiPj9aOGO+DSMZPkPHRj+GTWO+kPcWPkBtTz9wZWO+PMsUPuoLWD80k2O+E/MRPsCuYD/msmO+rIgPPsBRaT9/yGO+Xn8MPur3cT9L4mO+ho8JPk+dej+a/GO+/IcGPnKigT8ZFmS+NvwDPuz0hT+2H2S+5IgAPpVIij9AI2S+rzv6PXCZjj/aIGS+ZnzxPTDnkj8sLGS+eOnnPRA1lz99NWS+Mk7fPc12mz9YL2S+6WfSPQbBnz8ILGS+ZAzJPXr+oz+KCGS+NVO6PUxKqD9Q8mO+CsOuPf2JrD+O2GO+XAKePTHLsD/M1WO+h2qMPToDtT+N8WO+JMRvPbpHuT+fGGS+Bu9HPfWHvT+zJGS+KpQTPSoFwj8KNmS+qMi4PDSXxj9ESWS+Ae34Oxq3yj9tT2S+x/0TO+kNzT9EUGS+v0SmNcYNzb8Cd4K+HrnUsw+2yr9hdoK+d3wKOxaQxr81coK+wD/WOwzuwb/lZoK+0HOYPL5uvb+2Y4K+NdLwPHo7ub8Ta4K+yvsqPfD/tL9MeIK+DLNSPQHHsL+RdYK+MtN3PQKLrL/eZoK+ZHyMPWRTqL/YWoK+hZ+dPagPpL/UWYK+/a6rPS7Cn782XYK+Gza2PYB5m78OZYK+ZlHCPVswl79xaYK+EEvNPZXikr9yaoK+DOPVPd6Sjr9YYoK+0z3dPSJCir9sXYK+bPrkPZrwhb+/U4K+Zg3sPbijgb/nPIK+pafzPbyqer+gIYK+yuT5PQoQcr+YGYK+X9kAPpBwab9+JIK+L6cEPsjLYL/0JoK+6nQHPsokWL92HYK+oGgJPgiFT7+OG4K+9L8MPuTkRr/QHIK+BC4QPkhAPr+AGIK+JLwSPruaNb8qEoK+ObgUPj33LL/K+4G+RCgWPkBWJL+W54G+mkMYPieyG78f4oG++OMZPhQPE7+55YG+ZRIcPjVqCr+H7IG+JhIePszBAb9274G+6kMfPiA18r7K7YG+bkYgPo7q4L7K9IG+vskhPgqiz76m/YG+bJUjPoRSvr5y84G+UqUkPnABrb6M5oG+k1AlPkmzm74r24G+FDImPlprir7ovoG+vR8mPj8/cr7/uYG++C0nPgqjT76CtIG+RTgoPkUNLb5WqoG+xlopPuhxCr5fqIG+ZEcqPnKrz72DroG+duYqPrJ1ir0YsoG+Sq0qPqZrCr0Kr4G+6qYqPoDZtDLqp4G+wn0qPghTCj3GtIG+AFcrPixhij3rvIG+T6ArPoiMzz1Uv4G+PlwrPs9JCj7hwoG+0i4qPubcLD6+yIG+4vYpPux2Tz7ByYG+jCQqPuYIcj6JvIG+nicqPllOij5XuIG+3cMpPlyUmz7QuIG+sHEoPmTdrD5tw4G+4EsoPmwnvj5rxIG+SmcoPkhyzz4Av4G+w5InPuS84D5Pu4G+6z4mPvAC8j4pv4G+aq0kPoClAT/jxYG+728jPoRJCj/+zIG+FnIiPpLsEj/Q0oG+gGwhPsyLGz/KxoG+yrsePg4uJD+et4G+SQMcPsLTLD8xsYG+79UZPvd5NT+1toG+itYXPpYdPj+szIG+ROkVPvLBRj/904G+7Y4TPsNoTz9J5YG+qtoRPpYKWD/YA4K+nxIQPqKuYD+GH4K+K0cOPjxRaT+hMIK+n0kLPnrzcT97PYK+nr4HPkabej+VToK+RfIEPpqigT9EW4K+PI4CPpf1hT+cXoK+XlD+PWRIij/fXIK+GhX3PWyXjj/0V4K+C+HtPZnokj82YoK+n1TmPdE2lz9daYK+nDndPSh7mz80bIK+YLvQPVjGnz9WbIK+dgfHPaYFpD+nXIK+enW4PXtPqD/RTIK+QpOsPbiKrD++OYK+2VKbPaTLsD+GPIK+7rSKPYf+tD8HSoK+qpprPXJBuT/mXoK+k31DPYyHvT+8ZIK+QFIRPfwEwj+1aoK+GRe2PBOXxj+Sc4K+LMH1OxS3yj+XdoK+ThATO+kNzT8Cd4K+Q3GBNdQNzb/ixZK+IoOkNXG2yr9QxZK+hHwLO2iSxr9SwZK+bMzYOzb1wb9DtpK+Au2ZPGB4vb/gspK+uovxPKxFub+euJK+IIIqPQcItb9lwJK+KpNQPezNsL/NuZK+sjN1PYaQrL/7q5K+dBiLPdNXqL+qpJK+EE6cPXYSpL+QqJK+xBmqPc3Dn7/CrZK+/D+0PVZ5m7/Ts5K+SWm/PTAsl7+EspK+gGvIPRbhkr8espK+v+vRPWGSjr9QpZK+ApvZPaVCir81opK+xMThPUHzhb8KlpK+vgvpPYSlgb/sfJK+ovnvPaeser/gZ5K+XZj2PUYMcr/HYZK+ETL9PQxsab9vbJK+GEcCPqzIYL+Jb5K+gFIFPnYiWL+WaJK+8KUHPgN/T7+2YZK++GAKPhDgRr+GYJK+0asNPq46Pr8aUpK+Go8PPreUNb9DSpK+mFsRPq7xLL9APZK+hB0TPixSJL8yNZK+bL4VPjawG7/GNJK+QtQXPtQME794MpK+npMZPqRoCr9GNZK+CGUbPvK/Ab8eOJK+yqUcPsQv8r6YNJK++JcdPoHh4L54MJK+RGQePj2Uz76ILJK+F4UfPuZGvr4MIZK+gLwgPsb3rL7BGJK+XqUhPvGrm762FJK+xtciPkdlir5WAJK+ciEjPr08cr4//5G+vrAkPkSiT75a+ZG+Z8olPvEHLb6w35G+ZtwlPshsCr4m2JG+AW8mPnioz73I55G+SGgnPmBxir1C8pG+DrsnPtJxCr2D9pG+dvknPoq1mLZM7ZG+JnonPqBcCj0m8JG+CbUnPthlij2y9pG+CBEoPpGQzz0f/ZG+8QIoPsZHCj6+AZK+utkmPjbTLD5kCJK+EMomPn5qTz4YCpK+Yf0mPpT7cT6k/pG+rMsmPtVGij7g/ZG+4oAmPm6Rmz7JAJK+mcwlPoDfrD51CJK+7qslPoEsvj66DJK+hJwlPl52zz5S/5G+H1YkPgjA4D7g95G+0AAjPswE8j7eApK+BMMhPsykAT80EpK+8KogPi9ICj95G5K+paIfPhzrEj8uJZK+OpsePgOKGz/MFpK+gOMbPsksJD9OA5K+xikZPkXRLD+M+pG+FtEWPjp2NT8q/JG+FMQUPuoZPj/kCpK+4NkSPk6+Rj9yEpK+/KcQPjxjTz9CJJK+Nq4OPvMDWD8AOZK+oFcMPu2nYD+HWZK+IMwKPoJKaT8Sc5K+W3gIPuzscT9gg5K+QGIFPpuYej8Al5K+Mw0DPnGigT+EoJK+IWAAPiP4hT9mppK+AAX7PTRKij9eqJK+rpfzPTyWjj/uopK+DWbpPajmkj/4qZK+ZtnhPeozlz+lqpK+PHfYPZh9mz9JtZK+LgzOPXXLnz9BwJK+xfTEPWoPpD+TtJK+ylK3PaZXqD8WoZK+1K6qPWKPrD9Wi5K+jPqYPYfMsD/1jJK+hCyIPU3+tD9OmJK+Uk5nPfI9uT/0q5K+5I8+PUyMvT+7s5K+CPEPPR8Iwj8+uZK+4Oe0PMWXxj9GwpK+Ajr0Oya3yj9xxZK+iJASO+4NzT/jxZK+5ggmNdkNzb/EFKO+3XObtXW2yr8cFKO+bZgKO9qSxr+iD6O+0GPWO7T3wb8yA6O+EDKYPKR9vb+r/qK+KhzvPINMub8pBKO+ODUpPcYOtb/cBKO+voZOPVnSsL8m/KK+xMFxPQ6WrL8y86K+UMiJPeJZqL9u8KK+9zOaPbATpL8u96K+d6anPdHFn78N/qK+JgSyPbB4m79cAaO+j9q7PWspl78++6K+YODDPWfgkr8+9qK+9ajOPd6Ujr+A6aK+aLnXPchGir/O6qK+jv3fPdj1hb+22qK+jnvlPWGmgb/2x6K++DvsPUGqer98taK+KHTyPdgFcr/uqKK+AMX3PbRiab8vqaK+OOX9PRbAYL+UqaK+jPABPnocWL9Sp6K+gKYEPtB5T79CpqK+KZMHPk/aRr/UpKK+vq4KPrs0Pr8+kKK+ozcMPp6QNb+IhqK++g4OPorwLL/AhKK+FpoQPkROJL8QfaK+2bUSPrKrG78efKK+6M8UPkAIE7+QfKK+hL4WPnZjCr8ygKK+BlgYPie7Ab/khKK+hL8ZPqAo8r5pfKK+f7saPvzd4L7cdqK+5iMcPgmRz74Oa6K+C/AcPuhEvr4BYKK+9JodPjv4rL5KW6K+iGYePmSum77QU6K+RIsfPjhnir7eRaK+n3cgPsY9cr6gQ6K+qrMhPiSmT74WQqK+LsIiPuIJLb4aK6K+g6ciPhJtCr54HKK+YOoiPmqkz72iJ6K+mnAjPhVzir2GNaK+PAwkPiuVCr0+QqK+Se8kPpQXJ7gUOqK+yJckPhBICj2MNqK+JGskPgViij1QN6K+UG8kPg6fzz18OKK+5DgkPrNWCj4iQKK+aaYjPlLcLD6DRKK+cEcjPpVwTz7yR6K+qGcjPkwBcj5HRqK+JXIjPuRGij6VPKK+d3YiPsSSmz4aN6K+VZkhPo3irD42PqK+UnkhPpIxvj7US6K+q6khPnJ9zz5EQKK+/nsgPnXG4D7iN6K+AiUfPowG8j68N6K+vnUdPpCkAT9gVKK+vuwcPrtFCj8AXaK+q5gbPpLnEj+6a6K+9pIaPliFGz+gXKK+/soXPh8pJD+5TKK+iWQVPvbOLD/URKK+qD0TPiZzNT9AP6K+rfMQPkwUPj+UP6K+RIcOPl64Rj8xSKK+9nUMPlpcTz8+Y6K+ZbwKPmj+Vz/Md6K+jnwIPgylYD+ui6K+lq4GPm5JaT/AqKK+muYEPrjocT8itKK+MrIBPuOSej9hwKK+uzf+PayegT8TxqK+RC74PeT0hT9S1KK+pA3zPTlIij9q6aK+amztPaSUjj9n7KK+lv3jPfblkj8c8KK+wifcPSE2lz837aK+hH/TPep/mz/386K+GELJPd7Onz/OCaO+chfBPQoapD/8BaO+2O+1PQ9iqD9g8qK+l8KoPYibrD/o2aK+NiKXPQDTsD+20KK+GLeEPYQLtT+11qK+ElBjPZZHuT/U6KK+tHQ6PdOXvT/89qK+irgOPV8Pwj+5A6O+srO0PMKZxj8+EKO+NHL0O263yj84FKO+V7ASO/kNzT/CFKO+oXTYNN8Nzb+nY7O+VowktZy2yr/2YrO+/ZYKO8KTxr8qXrO+yqPVO3r6wb96ULO+yc+WPEWAvb9WSrO+fJDqPABLub8NULO+hJ8kPe0Mtb8USrO+/xVJPXrWsL/SRLO+DPxuPZqcrL/TP7O+IPSIPRBfqL+CQbO+PvCYPRgXpL9KSbO+lqGlPfHJn78hTrO+hv+vPfR7m79YTbO+jFq5PdUtl7+mR7O+EGrCPb7lkr8IPbO+vm3NPW6Xjr9QLLO+OmTUPbhIir8UMbO+4HXcPan2hb+MILO+4MrhPYqlgb/6ErO+KiXoPZmner9+/bK+/uPtPfIGcr8Y7LK+X/DzPVdkab8c6bK+hAP6PeLAYL806rK+Htj/PWAdWL9R6rK+MrcCPqZ6T7/Y6rK+93EFPnjVRr/H27K+5BcHPtMwPr+uxLK+QnMIPuKONb/XurK+NnQKPhHsLL9uvrK+GOUMPtxFJL+HsrK+HnQOPi6gG78po7K+dNcPPnf+Er/CrbK+8EUSPghcCr8IxLK+Yr4UPia1Ab8YyLK+qU8WPv4c8r58uLK+nS4XPibU4L46sLK+B2MYPh6Lz756n7K+dNgYPt5Dvr4qoLK+NQMaPkr4rL7Um7K++bkaPhSwm76ZkLK+jN8bPlZoir7ugbK+HNQcPrs/cr4VgLK+zvsdPviqT77GgbK+yw4fPhYRLb5vdLK+tx8fPllyCr7AZLK+CCAfPn2oz707bLK+nnMfPgB1ir2SdLK+8LMfPqKYCr1cd7K+0hUgPpyUebgEb7K++NYfPtQuCj2oa7K+TqgfPupZij2RbbK+lr0fPkShzz0SbbK+6qkfPgZaCj4KcbK+Pk8fPrrbLD7werK+jEAfPg5uTz6nf7K+jDIfPjMCcj5Lf7K+WvkePg9Kij6Id7K+PRoePk6Vmz7ybbK+PEMdPnTirD5warK+26QcPlowvj60bbK+qhIcPrR9zz7earK+CAsbPojG4D4GdrK+fG4aPrID8j5OdrK+QtAYPnKiAT/xk7K+fGQYPjdCCj/akrK+K6sWPs/iEj+PmrK+IUcVPiSBGz/mkbK+CtQSPqQlJD/LiLK+AroQPqzLLD/UgLK+l6YOPkpwNT++ebK+sXcMPqYTPj+kfLK+9m4KPi24Rj+EgbK+PEsIPhJbTz8fkrK+qjcGPqr/Vz/irrK+Tq0EPninYD9av7K+dPsCPt1MaT8m2bK+nS4BPmXvcT/m6rK+jlv9PfqZej87+rK++Rv5PaqggT+/BLO+gg7zPSzzhT9WErO+/lnsPbhFij+tKLO+UmHmPbaTjj9+MrO+yBfePSHkkj8xLbO+pijVPeI3lz+5KrO+uFbNPTiGmz+wL7O+VDLEPSvSnz/cQbO+HhS7PQUcpD+8RbO+olKwPf1iqD8EObO+cqmjPWSfrD+AJ7O+uk6TPfLWsD99G7O+HSeBPWQRtT9YF7O+CqhcPVZUuT8AJbO+4oc3PV+bvT++M7O+TRAKPc4Rwj98SrO+/ROwPMKaxj9PXbO+iJjwO6C3yj/iYrO+QucROwQOzT+cY7O+IEe4NOwNzb+MssO+oUGWtpq2yr/SscO+4G8JO9qTxr/8rMO+csrRO7z6wb8in8O+nAaTPIJ+vb+JmMO+EB3iPJ9Fub/Qn8O+WLwePTIItb/UmcO+VNZDPW7WsL/5l8O+kyNsPYelrL+Qk8O+bCuJPRRkqL8EmMO+2MmXPb4ZpL/4oMO+XtijPSnMn7+rncO+6p+tPUmCm7+bmMO+7mC4Pcs0l7+IjsO+97DBPf/okr/MhMO+DuTKPa6Wjr8PbcO+N+LOPSlFir82aMO+OFjVPVbyhb+gT8O+iGbaPWKhgb9aRsO+J+/gPYuher/ML8O+vvXmPZL/cb/uEMO+CfvrPRJbab/yBsO+eBLxPUi2YL+aCcO+yJD2PRcSWL/aDsO+aC38PeZxT7+MGMO+mBMBPvLNRr/uBcO+AIACPpgsPr8S9cK+CmEEPm6JNb/N2sK+i4IFPtLjLL/x3cK+o5UHPsQ+JL944cK+taQJPg6aG7+m3cK+ZHULPhr5Er/M6cK+IwIOPgNWCr/C98K+cyoQPgKuAb+638K+MZ0QPgAN8r4UzcK+2FYRPjLJ4L4g38K+AmoTPmSEz76N38K+KLUUPklCvr4g6cK+fK8WPhr2rL6/38K+RFwXPoism74CzMK+tAUYPjxlir5Kt8K+Wb8YPsE3cr68qsK+uDoZPuSiT75ipMK+MLwZPggOLb76o8K+9jAaPlV0Cr6socK+jHsaPuqwz71hpsK+n6oaPj1zir16rMK+tY8aPluICr16sMK+YucaPg3jg7jMs8K+QmUbPlsLCj36q8K+oSUbPvQ9ij00psK+a/IaPm2Azz34pcK+cPoaPghPCj52rsK+WBMbPojULD6GqMK+/DgaPv9lTz4insK+B2EZPhT9cT4SlcK+vr8YPi5Kij7cjMK+iQQYPn2Vmz7cg8K+QEcXPqjgrD6EecK+S0sWPrIrvj5td8K+LS4VPsx3zz7wgMK+NnYUPoa94D7GmsK+ZDYUPsf68T5oosK+ZOwSPkafAT+iuMK+flsSPjtCCj+kucK+zBkRPu3jEj/kwcK+N8APPiqFGz9Wz8K+nlkOPnopJD9A1sK+t+MMPvrNLD+A0MK+YeUKPjZwNT+ov8K+A0kIPv4RPj/Gt8K+usgFPq22Rj9RvMK+PLkDPspcTz/SzMK+ICoCPuoBWD8s3MK+Z0MAPpqqYD/c6sK+XCP9PfBRaT8vCcO+2En6PZr0cT9eFsO+VCT1PTidej+VJMO+t9zwPS6hgT/mO8O+GrbrPcXyhT/nT8O+zjzlPVpFij/PX8O+trLePZ2Xjj92e8O+ukzZPWrnkj/8d8O+8o7QPcg6lz/UcsO+PBDIPQiLmz9wbsO+eZu+PTXanz8UgMO+soa2Pf0gpD8Eg8O+wsKqPUJpqD+Kf8O+yVmfPTejrD96b8O+TCaPPVzhsD+UasO+Ug5/PRMVtT+aZ8O+gP1XPSJYuT9Ec8O+xCs0PRCZvT9GfsO+nIYFPTQPwj8olsO+ZjiqPOyZxj9Qq8O+xCzqO3y3yj+mscO+XBkQO/4NzT96ssO+/NVMNPYNzb91AdS+NZNutti2yr/qANS+CJkJOzKVxr8e/dO+OT3RO3L+wb+68dO+zn2RPK2Bvb9869O+KOrcPHxEub8c8NO+y1IaPXYItb+Q6dO+VERAPZjXsL8Y6NO+9rhoPXSprL9K5dO+T56HPeJlqL9i69O+LKOVPZYZpL8D9dO+HjihPaLKn7+u6tO+ujWqPYqAm79T4dO++Y+0PfIxl78hzNO+HnW8PeDmkr/0xNO+oB7FPcmUjr/arNO+9q7IPYxCir/IoNO+vYHOPdvxhb/fg9O+q3jUPWChgb+6etO+VgPbPUCger+uX9O+ah/gPcr+cb/KQdO+gkrlPSxZab/kNdO+6PrpPRSzYL+HOtO+JPjuPToMWL8iQdO+vLzzPQRqT78YT9O+B2z5PV7FRr/vQdO+VuP8Pe8iPr+AM9O+l1YAPpp/Nb+mENO+GuAAPs3cLL/bEdO+HPgCPnQ9JL9cJdO+M8AFPvKYG7+5ItO+HnIHPhL1Er9wHNO+hS0JPnhRCr9MH9O+p9QKPpyqAb/AC9O+8EALPnsH8r7C+9K+btALPrLA4L6gDdO+MM0NPnh5z74zGdO+k6gPPnA1vr5MHdO+tJIRPunqrL6qDtO+lTsSPvCim769/NK+ZBMTPlFdir6p29K+gFkTPv4scr7m19K+XksUPpyaT77cytK++moUPqYHLb5tydK+FHgUPtxsCr4ozdK+gbIUPsefz70m1dK+5PIUPsdfir1G5dK+ph4VPhRrCr3a8dK+IdYVPjpHdrhk/NK+dKgWPmrwCT0I5dK+tuMVPnQkij0b1tK+XmgVPoJazz0W29K+7o8VPuRBCj7R4tK+kbAVPpTRLD7I2NK+a9MUPr5mTz54yNK+5uITPiwEcj6Nu9K+ClETPqRQij40tdK+t+wSPl+cmz7iuNK+eKISPgvlrD56rNK+5nIRPpYqvj4gqtK+sAIQPnZzzz4WstK+7C0PPqK54D6CwdK+ilEOPmT58T6szNK+yPoMPj6eAT/0ytK+ZpoLPnlCCj8NyNK+qJAKPvTkEj/U3NK+QLMJPuqGGz+L+NK+hKsIPtoqJD/4EdO+escHPvDOLD92FdO+ABgGPkhwNT9tB9O+epoDPmgSPj/nANO+dVcBPqS1Rj+OBdO+0qj+PRlcTz+mEdO+st37PbIDWD+fGdO+u4H4PWatYD+eJtO+1in1PbhWaT8KQtO+SiHyPRT/cT+DUtO+3kLuPfGnej/0WtO+Jq7pPaekgT9Ja9O+fNLjPcv1hT9ki9O+F8bePdtFij9ToNO+rEfYPZqXjj/bvdO+i8nSPeDmkj/6u9O+mhDKPa85lz/kuNO+kpjBPaSJmz/gs9O+miC4PR7cnz+ky9O+nJaxPawkpD+t0NO+h2imPRJvqD+e0tO+P/ubPcSnrD/sw9O+PuKLPefosD8mwtO+wL17PeUWtT/3vdO+HdVTPYRXuT9ax9O+hB8wPSKWvT8oztO+pKkBPQALwj+849O+fk2kPHKYxj+i+dO+MBfjO0K3yj9yANS+AA8OO/QNzT9YAdS+ZF4HNfINzb9cUOS+Gtiltre2yr/aT+S+v+kHO7aUxr94TOS+Vg3MO+X9wb+qQuS+zFSNPH6Cvb/WPeS+RKnWPMRGub9VPuS+Qj0XPRwWtb9rNuS+mQFBPWjnsL82MuS+oNFoPYqrrL/YK+S+gAaEPZhjqL8gL+S+DNyQPScXpL/+NeS+DyCcPQ7Kn7/8LeS+sfilPd58m7/bJOS+EzSvPfQul79zDeS+Rom2PVnkkr+n+uO+/x2+PeqSjr8V5eO+zJvCPRZAir8r0OO+slzHPTrvhb8upOO+aszLPQSfgb/XmOO+odLRPbqder8cheO+Fk/XPbT6cb9wXuO+qnrbPVJSab9cR+O+uxPfPa6qYL8aS+O+DsTjPSgDWL+FV+O+IproPexgT79obOO+bonuPZG9Rr8pbeO+MCDzPdgYPr84YOO+3jf2Pd50Nb+EPeO+Rjf3Pc7ULL+2O+O+2mj7PYQ9JL/kYeO+RT0BPiibG79iYeO+me4CPub1Er9qTuO+tjYEPmJQCr+QOOO+HcsEPlqqAb/YLuO+9nsFPusH8r5qL+O+444GPqq54L5jNuO+wgcIPhJtz74APuO+xKgJPjopvr7VNuO+0F8LPlLfrL5iMOO+OnsMPnuVm75kIuO+FDcNPjBRir5d8eK+SL4MPrcfcr7f5+K+In8NPoiWT76m0uK+ulQNPoQDLb7U4OK+rvwNPmBiCr658eK+/JAOPnaIz71vBeO+v+wOPpZKir1TEOO+adsOPhA8Cr3IGeO+9mcPPlW8mregJuO+0kIQPrISCj2mDeO+cL8PPsQtij2m/+K+b3EPPr1Tzz3eAOO+1TkPPkk9Cj7G++K+KNgOPnLPLD725uK+3tYNPtBlTz68xeK+zZUMPkgHcj76s+K+deILPoBUij4etuK+59ELPmeemz6Dy+K+4P0LPpblrD4wxOK+iR0LPjMrvj7G0+K+goAKPipuzz474uK+ipsJPh604D6E6+K+N4oIPmv18T6l8uK+1OQGPryeAT8u9OK+orYFPutECj+b+uK+IU4FPpnnEj+HCOO+EDEEPiCIGz/EIOO+kOgCPmwpJD+mL+O+2loBPgrNLD9fM+O+i0z/PQlwNT+8OuO+4t37PUgTPj9bQOO+2374PTS4Rj96TeO+vrP1PcZcTz8UTeO+TJHxPZ4DWD/ES+O+Zq7tPcSsYD9sWOO+6orqPQZWaT89cuO+c+XnPRIBcj+igOO+LGbkPV2sej8BieO+mA3gPZCpgT8En+O+qJ/bPWb7hT+du+O+IMnWPfxJij9P1eO+KtfQPRaZjj+q9OO+7wHLPY/okj9IAOS+Eq3DPVM6lz+MC+S+LIW8PeKGmz/sB+S+MKOyPcDZnz9eG+S+8OWrPdQnpD/VJeS+nVmiPZh0qD+ALOS+2smYPZKtrD86IOS+JAGJPbrusD+mHeS+5it3PTEZtT8dFeS+bOlOPfBWuT+mGuS+OPQqPayTvT8SHeS+UOP5PPkGwj9VMeS+rm2dPACXxj8RSOS+tODaOwa3yj9CT+S+gqULO+4NzT87UOS+K0W1tO4Nzb8+n/S+QAAOttq2yr+0nvS+gH0HO6WVxr9Em/S+BzbKO34Bwr8xkvS+AKiLPK+Jvb/xjvS+gIDUPN5Qub8wifS+8EQWPTwotb/SgfS+AnZCPWjzsL94gfS+NR1nPYSurL9AevS+4wmBPZZmqL/OePS+6ICNPXUYpL8+d/S+cm6XPZbJn7+aZPS+BgGgPbh5m79EVfS+E9SnPYMul7/qQPS+QJuvPf/gkr+dDPS+b36zPd6Pjr9m+PO+jmS4PZo9ir9g5/O+p269PW7uhb9Ay/O+1hvDPUKegb/nwfO+UNTIPfqaer8XrfO+YLbNPdn4cb+sivO+UiPSPZZRab9Oe/O+uGjWPQaqYL/0ffO+vPzaPaUDWL+yhvO+gnzfPX5eT78KiPO+wnzjPUO5Rr9MfvO+ysjmPbMUPr94evO+UiLqPWpzNb+rbPO+cSztPcbVLL/Jb/O+AH7xPbY8JL9Ii/O+hE/3PUaaG79bi/O+kKL6PU70Er97dfO++vn8PUtPCr8eYPO+tKL+PYCrAb/IYPO+ncMAPrwM8r6kZfO+ETMCPvS64L4nV/O+2a8CPj5sz76aQvO+ou4CPuQmvr6GFfO+uUUDPtTarL40E/O+1lAEPtuNm76MF/O+fDUFPnBIir6e//K+nFcFPnIVcr6SBvO+KpgGPryMT75s7/K+JF8GPo70LL6O6PK+L5MGPqxVCr4P8vK+hPkGPvyFz70AFfO+NagHPp5Qir1DIfO+ytIHPlg0Cr2aJfO+aRQIPnrOuTcsJPO+vjsIPshGCj1A//K+U5IHPg5Cij2E/vK+kvQHPkNhzz0EFvO+kmIIPt5KCj5hGfO+4k4IPmLnLD67C/O+kL4HPnJ+Tz6r7vK+taIGPjcVcj403/K+m9cFPkBWij5C2PK+h1UFPl6amz5ZzPK+oTgEPorhrD7cv/K+gj8DPvoovj6U1vK+jxADPuhpzz6cAvO+AykDPs6t4D58D/O+MlICPqby8T5YHvO+MkgBPgafAT86KPO+zGMAPjpGCj+iMPO+/Hz/PaDpEj9cOPO+8MX8PXqIGz/gOvO+n674PUsrJD/GU/O+DUv2PXTPLD8zZPO+TLfzPfBwNT/qcPO+MT7wPUgTPj8FfvO+JDztPdq4Rj8jifO+foPqPTZfTz/4i/O+QczmPc4FWD92iPO+kALjPcisYD/pifO+UDHfPdhSaT8Mj/O+bjnbPTf8cT+XmfO+FnfXPTaoej9yrfO+yRHUPTSqgT+K0PO+R4HRPWL+hT9i7PO+94rNPdtLij9O+vO+1PHGPT6ajj/oJfS+kCbCPUbmkj+SN/S+sru6PeA1lz9pU/S+Dq20PeyBmz9OUvS+OHCrPS7Wnz8mYPS+utakPT0qpD82dvS+LLedPaZ5qD/ph/S+rlCVPTy1rD/If/S+kVCGPTb2sD8SevS+SmJyPcoetT/7bPS+rCFKPaJauT+Cb/S+3lUmPcGUvT/abvS+f2nxPM4Fwj+mgPS+tr2XPH6Wxj/mlvS+NIjUO/C2yj8envS+sOkJO+gNzT8cn/S+ihxINPENzb8QdwK/wEQltgS3yr/JdgK/oK0GOwCXxr8SdQK/Tv7HO3IHwr+vcAK/2H+KPICXvb/ubgK/26rVPAFmub9TaQK/REcYPbM2tb/VZgK/T5pBPbL5sL9zZwK/WZViPeuzrL+4YwK/0u18Pf5oqL98XgK/EziJPUgZpL+1WAK/wteRPY7Mn7+2TQK/dKqaPeh6m7/MRAK/GFGhPdYrl7+KOgK/Hm6nPS7ckr++GQK/Xm6pPcuOjr+wEgK/EqyvPYo9ir8yCAK/p4W0PXrshb8U+QG/qAy5PQebgb/n8QG/dQS+PW6Ter8E6AG/csnCPffvcb8W0gG/7P3FPcBKab+VzgG/cqTKPW6kYL9QzgG/uNLOPZT/V78hywG/61vSPUlbT78oxwG/8bLVPc63Rr+MyQG/8O7ZPfoUPr+MzQG/lv/dPd10Nb+DxQG/pM3gPRjaLL9MywG/KLXlPR06JL+azAG/AFTpPd2UG7/pyQG/gzPsPYLuEr98vQG//jTuPTlJCr/YrQG/PYXvPVGlAb+wqQG/IQLyPdcF8r59pgG/rYT0Pay84L4MmAG/59j0PTpzz76ejAG/Phf1PdQtvr7gggG/vMP2PWrfrL67igG/7Ab5PcmMm75siQG/Hu35PUdCir43gQG/tnr6PQ4Hcr7YhAG/lxn9PTJ6T758gAG/BAP+PZrfLL7MeQG/wmT+PapFCr4kdQG/7lH+Pb56z70QeQG/sPH9PYBSir2QegG/5tX9PYc6Cr28fAG/ViX+PYorGjjUgAG/wK7+PdhwCj0bgQG/O2X/PYBSij0uigG/cMUAPpp0zz1LjgG/TsIAPrlWCj6eiAG/jEQAPub0LD6qhQG/fMb/PSSNTz7dhAG/agP/PfYfcj4oigG/3ir/PbdXij68hQG/Dun9PS6Zmz5mfQG//EH7PdTfrD7OdwG/5Zb5PfEivj6GdgG/RG/3PcJizz7ZiQG/aiT3Pa+o4D7XkgG/RgX2PaPt8T6jjAG/3dzyPSicAT96iQG/L0vwPb1CCj83kgG/VB/vPaPkEj+qoQG/qpXtPZaDGz9mqgG/xUDqPVooJD8asgG/VlznPXrOLD+3vwG/fHblPQxyNT/bzgG/Kz3jPUATPj+U0QG/fnnfPXy3Rj8W0gG/sgrcPaxeTz/b1QG/UNvYPd4EWD921AG/OkzVPQCrYD+W1QG/yMfRPZdQaT9/2wG/lF7OPVz4cT+e4gG/iejKPSmiej+O7AG/KHjHPUKmgT9g+AG/ME/EPdb5hT+HBAK/46/APeJHij9SDgK/mi67PYiWjj8CJgK/5Cy3PUbikj/bNAK/QsKwPQIylz9iRwK/vrmrPR+Cmz++SQK/Fo6kPXTWnz+0UAK/tESePWYqpD+mXwK/GcWXPfV7qD/sbgK/haCQPZ++rD9mbgK/YqyDPXoAsT9mawK/YORtPY8ntT88YwK/brNFPWBiuT+aYwK/0IwiPWCavT+nYgK/Qk3rPOwHwj+caQK/xnuTPPCWxj9bcwK/C6bPOwC3yj+SdgK/No0IO+wNzT8CdwK/QFhAtPgNzb+Cngq/Pkg3NWe3yr9Gngq/djUHO6yZxr/YnAq/GZrJOyARwr8wmQq/6TGMPPynvb+Elwq/ohTaPDl3ub9MkQq/NwEaPZxCtb/+jgq/qtJAPaQBsb8bkAq/PKpfPZS5rL+wjAq/niR4PaRtqL+hgQq/fqqFPZQcpL/fbwq/BPeLPfTLn79AWwq/E7qRPbZ3m7/OTQq/zFeWPZ4ml79sRQq/OoCbPcTWkr/OKwq/L0qePSiKjr8vIQq/HD+kPVE6ir8uFgq/zCCpPX7phb+NDgq/IlauPWeXgb/mAwq/A82yPYiJer/2+Am/k+K2PcDmcb/75Am/NtO5PZtEab/72wm/Fr69PXCfYL9U0gm/TozAPfL6V78yxAm/HJvCPdJYT7+wyAm/Zg/HPRK2Rr+30gm/DiTMPSYUPr8U3Am/vLLQPZR1Nb/x2Am/ghjUPWrbLL+y2Qm/Go/YPX44JL+41gm/XobbPWeSG796zwm/OZXdPTPuEr/qwAm/fjPfPahKCr/4sgm/mvTgPSymAb8yqQm/X3HiPeQH8r68ngm/esrjPfDB4L5rlQm/duvkPTJ3z76OiQm/ji3lPZ4tvr4pfQm/zqvlPVLgrL6fiAm/UeHnPWyOm74UiQm/jjbpPdJAir6kfgm/FKHpPVr1cb6Cbgm/LuvpPRlmT76bawm/8UzrPYjNLL5bagm/EGLsPUk5Cr4vcAm/sHDtPYxvz722fAm/0FzuPfhPir2LgQm/bvruPbQ8Cr2Dgwm/6YjvPSXxITgEhwm/2kvwPUCHCj2YjAm/XmnxPWxsij0dlgm/lB/zPUCOzz2IoQm/1ODzPQtaCj6hlgm/QFHyPaTyLD6/kwm/6D/xPbqLTz7ykwm/YkLwPeQicj66lAm/CnDvPbxZij5DkAm/fgDuPWadmz5ulwm/SqbtPQDjrD4+jQm/0c/rPRQmvj73ggm/5ajoPSJhzz78iAm/hSbmPaii4D5ekwm/Xv3kPUDr8T5+kAm/ir3iPdebAT/njQm/4HHgPSVBCj/wkAm/7k/ePd3fEj/bkgm/c23bPcB+Gz9Iswm/lgrbPfgiJD/Bwgm/RCfZPTrJLD/60Am/BUnXPbhvNT/A3wm/ozPVPe4UPj/45Am/MufRPVa6Rj+o5Qm/qGnOPZZhTz+26gm/knDLPfoGWD8D6Am/8KjHPTarYD/35gm/sNLDPQBNaT+A6gm/nry/PajycT+88Qm/Ok28PT6bej/G/Qm/mEW5PWCigT8cBgq/fPK1Pb71hT9tDgq/fV2yPe9Gij9TIQq/gDavPYqWjj+0Mwq/thKrPWHjkj/NRgq/lOalPWQwlz+bVQq/3B+gPTSAmz/1Vgq/uoOZPenTnz+tZAq/0IuUPe8opD+yfgq/ZoOQPRJ8qD9TkQq/7E6KPVjHrD9JlAq/SOh/PcQKsT+plwq/onJoPU4xtT8hkAq/qQFBPfRquT+Pjwq/c6cePR6ivT8+jgq/vP3lPLILwj8ekwq/hr2PPMCXxj9Amwq/FgXLOxS3yj8Ongq/7h8HO+wNzT90ngq/S6afNAQOzb/yxRK/nyf6tK63yr/TxRK/1+YGO/Kbxr/wxBK/W3fJOwgawr9qwhK/NvKMPJS1vb8QwBK/dhXcPIB8ub+ruBK/mK0WPR5Ctb/DtBK/sZk5PdcBsb+0tRK/+KpXPYa7rL/KsRK/XHpvPYptqL/cmBK/XyN8PbMdpL8IfhK/5aaCPc/Mn79QbhK/jwyIPdp3m7/0XBK/RlGLPdskl7/nShK/OnGOPefUkr8WOxK/xqKSPUKFjr91KBK/OvaWPa01ir+1IhK/12CcPYLkhb/8FhK/ht6gPSaTgb+bARK/vBakPXiCer+g9hG/MsanPQLicb/G5RG/ZOyqPes+ab8yzRG/IrasPWSbYL+SxBG/AZ2vPZj3V7+HxBG/rB2zPRBWT7+X0RG/Poy4Pfm1Rr9I4BG/AUa+PcETPr9U3xG/tH7BPXR2Nb9a3BG/jB/FPV7ZLL8bwhG/FkjGPcw2JL+9vBG/gr3IPV6SG798uhG/ACzLPZbwEr9QthG/QtPNPU5NCr9yoBG/8YXOPa+oAb/6kxG/44HPPXUN8r56kxG/U5nRPfzF4L7MghG/ddzRPWF4z75scxG/mtXRPcEovr4caBG/zxPSPT/YrL4iahG/wpjTPcaHm75fahG/Vf7UPWY5ir5oaRG/Xy7WPTvdcb7XZxG/OJjXPflVT77wdRG/eOjaPd7GLL4GdhG/eDfcPXM4Cr4oeRG/YNvcPTZiz73obBG/fJbbPdY4ir3oYhG/1BvbPd37Cb0oXhG/9EHbPQKtADnWWxG/R4HbPdz2Cj3cXRG/8fjbPbSeij3WZRG/xMXcPU6Szz1sgxG/eP/ePSxECj7dchG/ANvcPUbVLD5edBG/OiHcPaJxTz6aeBG/mG3bPcIQcj6jfRG/n6naPYxVij5uhBG/8hfaPZ2amz4xjhG/oDPaPSbYrD50chG/aN/WPcYcvj42bhG/ksnUPW1czz4zfRG/Hl/TPZea4D4pghG/7DnRPTzi8T7KeBG/2TrOPcOWAT8sexG/2zjMPfo5Cj/HiBG/RO/KPXTWEj+mhBG/FbHHPd50Gz+4pRG/uPfHPRgYJD8orBG/CJDFPfC+LD+AtBG/gE/DPfZmNT9MwBG/vCvBPQYPPj8azRG/2de+PZK2Rj911hG/QC68PUJeTz/w3xG/vJq5PRkEWD9Q4RG/REe2PVWoYD+f5hG/cA6zPdBIaT968xG/rBGwPe3tcT+dAxK/eMGtPb6Uej8KFRK/wl2rPU6egT8mFhK/jF6nPYHxhT+mGxK/8qijPUZEij/iMhK/EqOhPeCVjj9iRhK/LmyePTXkkj9pUhK/szeZPWUzlz/gaBK/dWqVPceCmz9UbhK/0eSPPYjSnz/0fRK/sZ+KPU4kpD+wkxK/PhOGPRB1qD8wohK/FhF/PaDDrD82qRK/pAhuPXILsT/6uhK/VXBcPWI5tT/yuRK/KRI6PX52uT8ouRK/gVQaPQyzvT+1uRK/PB/lPIUWwj/4vRK/1bCPPMyaxj/CwxK/KizLO4i3yj+qxRK/hE4HO/wNzT/qxRK/Tg1LNRQOzb9i7Rq/hyr0NSW4yr9M7Rq/FTMHO8Wexr967Bq/HWjJO+Uiwr9T6Rq/8jaMPPfAvb/Z4xq/4GzZPLiAub+X3Bq/kRcRPQREtb8g2Rq/ZkIxPTwAsb8O0hq/D0xKPZC5rL8Uxhq/qpRdPc9sqL8anxq/TAZlPZcgpL8Ijxq/IUVxPX7Nn7+GgRq/xB16PZp2m7+rahq/PoN9PSIhl79IUxq/yKGAPSrQkr/dRBq/FguFPYh/jr8wLRq/5lOIPeIwir+0IBq/2Q2NPbHhhb/PCxq/GqmQPfuSgb+iARq/dyyVPXaCer+o/Bm/9vOYPavccb/w4hm/fUqaPXQ3ab/wyxm/Xt+bPRCaYL8Lzxm//tugPZT8V7/l3Rm/SnimPehaT7904Rm/GLaqPe62Rr/G5Rm/1NKuPfoQPr/z4Bm/kGSxPWFxNb/k4Rm/srm0PTTULL9ovRm/E2C0PcM2JL9Yuxm/PHG3PU+UG7/asRm/vYG5Pc/vEr9Uqhm/UmW7PQZLCr99lxm/TOq7PeCmAb94ixm/vM28PZYH8r7IjBm/A+2+PQa+4L5yfhm/EKu/PQ5yz76ddRm/raXAPWIjvr72bRm/oIrBPVTUrL7GbRm/swHDPSmGm754bxm/Ak3EPSk5ir6fdhm/oOnFPULacb4Afhm/mpbHPTZMT77oiRm/lrrJPRvCLL4Ufxm/pXbJPVs5Cr7qihm/uSrLPWxLz71mfhm/bsLKPRYYir15dhm/EPjKPay9Cb0ScRm/Ei3LPVRpLzk0Zxm/pnrKPUQNCz2jZxm/PvXJPS6Sij1AZRm/YovIPYd8zz11fxm/qhvKPeM1Cj79cRm/zE3IPZPALD6Rfxm/3h/JPbpbTz7ogRm/673IPf38cT5/ghm/hdHHPaxNij5ghRm/Tc/GPViVmz4MiRm/spvFPZLPrD5DaRm/FHHBPdISvj7kYxm/6pa/PTBVzz5KZBm/5Xq9PQCZ4D5edhm/eq28Pazg8T76ehm/v+e6PYKRAT+qexm/wk+4PRIxCj+Qghm/rDK2PRHOEj9vehm/GdyyPdduGz/klxm/7mOzPQUUJD9wphm/gHmyPei7LD8OtBm/hnKxPSZkNT9tvxm/ativPbMMPj8szRm/qQquPVS1Rj/b2Bm/fMarPUheTz+y5hm/ro6pPdIFWD+M8Bm/buamPUCpYD9J9hm/9F2jPbZEaT+l7xm/FiiePSjncT9Y/xm/9q6bPaKLej+IGhq/QGyaPSmagT+KIhq/QcSXPbfuhT8VMBq/EHGVPUpBij8+Qxq/XOGSPfSSjj+IXBq/QLiQPabhkj9hYxq/IWqLPcQxlz/qbRq/5tmGPWSCmz9hcxq/xA2CPRDTnz92jhq/hrV9PdYipD9OoRq/vFJ0PWdyqD8dtRq/qSJqPaTArD9sxxq/XIRdPTgKsT923Bq/bpZOPVBCtT983xq/6KwxPbCBuT/02xq/WHMTPVrCvT+G3xq/xFffPKYfwj+w5hq/BuyMPA6dxj/M6xq/AtvHO8y3yj807Rq/rDIGOwEOzT9g7Rq/neHxNQsOzb/SFCO/xN7wM9q3yr+vFCO/uUkDOyKdxr9kEyO/eli8Oz8fwr8+DiO/BcKBPJHCvb9PBiO/ALLNPPaKub/zASO/htoMPX5Mtb94+iK/XPQoPSQFsb+c5CK/5Og6PTe4rL/wziK/cqdGPUhqqL+rpCK/q31LPYQfpL/5kiK/eepWPVDMn78/giK/1sJdPdZ1m79AcyK/TJRiPSUgl78yXiK/akBmPevOkr/OSSK/999sPSh/jr9cMCK/5K9yPYAwir+OFyK/TkJ5PRzihb/Q/SG/SXN/PcyRgb/w8yG/E26DPVR/er/g9iG/dWmHPYzXcb8c5yG/CVqJPVYxab9A2CG/6rCLPdaRYL+k0SG/bHyPPZb3V7+62yG/DJaUPURXT7+jwyG/fCmWPQqzRr+6tyG/66GYPeQLPr90uSG/3oabPbprNb8UySG/8VCfPfTMLL/FpiG/BdyePSIwJL/SjyG/01egPbuQG7+kcSG/7iShPSrsEr/KZSG/foqiPTxGCr+KXSG//sijPdqgAb8MViG/HwClPT/58b7cViG/1emmPW+v4L4ESyG/usWnPZ5kz76qRCG/Vu+oPdIXvr6yOyG/EMGpPdzLrL4kPSG/TT6rPTqAm76gQiG/046sPa40ir4LViG/g6euPfDScb5DaCG/CsywPVpFT74KgCG/AEWzPTa7LL6CeCG/KPOyPegvCr6DgSG/toK0Pestz70AcSG/YhS0PTD6ib0ycCG/wNq0PYKnCb0EbSG/8Qy1PZwd4jhcWCG/Ll2zPdKFCj1vZCG/Ho2zPSdTij2jayG/HJmyPT9fzz0qgSG/XqKzPeE1Cj5ydSG/tCyyPc/CLD7NeSG/dnqyPWxVTz5PZCG/46KwPYrtcT5YVCG/+ZyuPaJBij6ATyG/xuCsPSqImz66XSG/ADKsPQPFrD7EWSG/ugSqPWMFvj5KWiG/VM+oPZ1Gzz7lWCG/r7OmPROR4D5yZSG/fN+lPTDd8T71fiG/TyKmPc6PAT8ylSG/rKKlPdotCj/ykyG/lr2iPTbNEj+4hyG/5mifPfdvGz8YjSG/whuePcQUJD+2jiG/yGacPQi7LD8kkSG/aemaPWRhNT9glCG/3ACZPZoHPj9MnCG/WumWPcqtRj8tpSG/7luUPXZVTz84vCG/qs6SPUT9Vz/93CG/0u6RPZyhYD/p+iG/+IeQPco/aT95+yG/ZDmMPdTicT8iBCK/um+JPUWFej8DCSK/ulSGPbqVgT9kEiK/APeDPVTphT/4KCK/GJqCPao8ij9YRCK/uyuBPcWPjj8KYiK/ceN/Pajgkj85byK/8HV4PSYwlz92dSK/x8xuPdiAmz+0fCK/vjBmPYTRnz9plSK/UrZgPeYipD+orCK/qxVaPTBzqD/euSK/JmtQPXnCrD821iK/RHtIPVYPsT+87yK/mzs9PVxVtT+C/SK/Tj0qPXqWuT+v/yK/K1cQPSjNvT/2AiO/y33VPM0lwj8gDSO/9syGPCifxj88EyO/lHfCOzC4yj+uFCO/Dj4FOxQOzT/WFCO/a3CnNQIOzb9EPCu/Jjsutn+3yr/+Oyu/ekT9OlSbxr/2OSu/+6GtO94cwr85Myu/UgNvPP/Kvb8wLCu/lULGPDiYub+3Iyu/TDgHPcRVtb+HBiu/oMMZPe4Isb9I1yq/fhkgPb+5rL/Qviq/y/8nPaRsqL8kmiq/TvQtPRgfpL8ueSq/P0I0PejKn7/wZCq/WuU4PU51m78LYiq/Nr0/PcAgl790XCq/BD1GPVrQkr9iUCq//f1NPVmAjr8IKiq/6hJQPVYxir/bAyq/BX5TPWvhhb/q3ym/dmlWPVyPgb8+3im/aIFdPd56er/J5im/gS9mPbLScb/H5Sm/ylVsPYgqab//2im/GMBwPcaKYL/b0Sm/Eqh2PW7xV7900Cm/Agl+PXZVT7+8tCm/MCOAPaa2Rr/Oqym/T9SCPboQPr9Qqim/vUGFPSlsNb/bqim/HFGHPWnJLL/TiSm/H+CGPUwrJL/PZCm/oPWGPcmNG790Yim/C8+JPXLqEr8wbym/dSCNPe1DCr8Ibim/Dx6PPfGdAb9rbCm/1OOQPfrz8b4zcSm/O/iSPXyr4L44YCm/aCmTPYRhz754USm/ZleTPUoWvr5uQym/nJGTPTXMrL7SQSm/hW+UPfeCm74URym/boeVPSs5ir7sWCm/g0KXPYDccb7gZym/zNGYPW5JT74ifCm/ybSaPZi4LL7Yeym/99aaPVYoCr6Ugym/CgecPc4cz71seSm/PAmcPSLvib2UgCm/8BudPZCvCb18gSm/giOdPXwLRjisZym/3uaaPXENCj1abym/djubPTUiij3geim/QEebPQRLzz22iim/hvqbPXQ6Cj5QhSm/oi+bPaTQLD6ngym/7M+aPSpkTz61bSm/BuGYPSrzcT5yWym/m56WPdQ9ij5bSim/kKeTPeCBmz7/Pim/C0CRPYDBrD7dRim/bkaQPSH/vT6oPym/dpyOPRpAzz7qVim/tpOOPcWJ4D6wbCm/s8WOPXLU8T42him/81aPPeuNAT+LoCm/bqiPPc8wCj+vqCm/YF+OPXTUEj8OqCm/OsaMPWJ4Gz9iqSm/zWGLPTYbJD/orCm/36WJPc6+LD/eqSm/Rn+HPXxjNT9zqym/xG2FPXYHPj/osSm/DCeDPY6pRj9otSm/XrR/PTJMTz9Gwym/cnV7PU7yVz+64Sm/BhZ6PeyYYD8rACq/szh4PTs9aT8PDCq/g/5yPerhcT8MDiq/7idtPSqFej/sCiq/am5mPTqUgT9CEiq/cAhhPYLlhT8zGCq/6cVaPV44ij9eLCq/glZXPfiLjj8OSSq/95dVPQjfkj9kYCq/SkZSPaUwlz92diq/WGtNPVOCmz+Shiq/vDBHPb7Qnz+OjSq/cyc+PakipD/2qiq/BlA6PfB0qD+Atyq/JsMyPUjFrD+H0Cq/lAksPY4TsT8w8yq/fyQlPRhetT8KECu/RnQZPayiuT90Iyu/MDAIPZrUvT9MKCu/NwnKPLgjwj8MMiu/EK92PFidxj/YOSu/4p6yO8m3yj/+Oyu/DSMAOwYOzT9FPCu/L24FtfwNzb+mYzO/xVgAtaK3yr8kYzO/a/b2Okqdxr94XzO/HjOlO4Inwr+CVDO/ko1kPFDhvb+ySDO/ahG/PNilub9gLDO/6yPvPI5btb9k+jK/1oj8PLYLsb+J0DK/mKkBPc69rL8ytjK/UX8IPWVwqL98ijK/YtoLPRghpL88dTK/TGkSPWDNn79jcDK/4C0ZPd94m7+zdjK/KmMhPZ4kl7+mczK/MqUnPZrSkr9KWDK/eMAqPTOBjr83HzK/XLsnPWExir+86TG/4bUmPd/fhb9c1DG/IvcpPZCNgb8Y2TG/0vQwPYl4er+AzzG/LoI2PaTScb/e1jG/5mU9Pbguab9T5DG/5MpEPYiUYL9w8TG/BMlNPav4V7/k6DG/OFNSPUpaT7/a2DG/mJFVPUO5Rr/yvDG/DntWPWcTPr+apzG/+itXPRxtNb8rmDG/PFZYPePHLL8aiDG/GFtZPZAlJL/eeTG/AKtbPeSFG7/GiDG/pgNjPXrkEr82njG/NmxqPYM/Cr8rlzG/YvlsPXqaAb+6lDG/xBNwPWjw8b4snjG/Znd0PXOq4L76fzG/EJZyPexgz74wZDG/rZNwPSgWvr5yTTG/eo9vPeLLrL76QzG/WPJvPWGCm77UQjG/bhhxPeA4ir4ARzG/LPByPebccb4eTTG/jrR0PehHT77fVjG/UK12PZSyLL5hXjG/qrB3PWweCr6pbDG/HEx6PUIQz72meDG/Sbh8PWTqib2JjzG/Og6APf62Cb04pDG/ACSBPdO/WTiKhzG/Kgl+PVASCj3ocjG/hFV7PaYfij3/bjG/8nJ6PRpFzz30djG/ZuF6PVA3Cj7UdjG/Ail6PYjNLD7VezG/TMp5PdxhTz7xfDG/O5p4PaLycT6CgzG//Lt3PYw8ij5niTG/eqF1PRt7mz6uczG/xodvPfq8rD5FaTG/MoFrPeD/vT48XjG/yKdnPRtFzz7MZTG/BoBmPdKN4D6ubTG/68RlPRLX8T5WczG/wt9kPSmQAT/TfjG/mStkPcI0Cj86gzG/TGJiPcrZEj9GijG/wN9gPax9Gz+YlTG/mpdfPeUdJD/arzG/BBJfPbO+LD+8vDG/ddBcPVljNT/+yTG/5K9aPbwIPj9i2zG/oopYPaKrRj9v3zG/KhxTPYRKTz+H0jG/KK5LPeLtVz+72zG/LDFIPXKTYD9h5TG/+WFEPV44aT987jG/WTVAPabccT806jG/ImU6Pct/ej/w7TG/AE41PVCQgT+WBjK/vj0yPRfihT98FDK/I+otPbk1ij8pJjK/xGorPQaKjj+YOjK/mIgpPS3ekj89TjK/BlEnPdEvlz9aYTK/DVYjPZqAmz86ezK//IwfPYzOnz9XhDK//IcXPTQhpD/dljK/ai4TPcV0qD8ppTK/Zv4NPWjGrD9uwzK/DkgKPfIVsT8e5TK/1ukFPUZktT8eFDO/8IoCPWawuT9EPDO/4A73PMPsvT9MRzO/6drDPLQuwj/7UjO/8X1qPDyfxj83XzO/xZKoO+S3yj8fYzO/qtn4OgMOzT+rYzO/RFmFtToOzb8Jizu/J/JXNR65yr82iju/FjD9Olumxr9ChDu/NtWpO4VBwr9QcDu/P99dPBL4vb92UDu/7wmjPLWvub+8HTu/EtSzPO1ftb8c+Dq/XWy5PAMRsb9v2jq/thbBPCzDrL9juTq/gsHHPO9zqL/pljq/ZjLMPPcipL9ajDq/fALXPDbPn799jjq/EirjPCJ7m78ekjq/ooHvPGwol7+mgjq/B8H1PIbXkr/8Sjq/ZqjvPJ6Fjr9FHDq//qfpPBYzir80BTq/5tHrPJzfhb+Y/zm//MTyPDKOgb8VDTq/15UAPUCAer8+DDq//gkHPRDecb9+ITq/1OgOPbo6ab+4Njq/zKgVPTCbYL/xOjq/zOgaPSr6V782Nzq/sf4dPSJZT79gNjq/j34hPRC3Rr+2HTq/3nghPRATPr8wEjq/7KAiPWRuNb8FBDq/f50jPfTJLL8dAjq/QMclPfclJL+x9Tm/aC8nPYqCG7+H9jm/voAqPVPfEr/GATq/fMEuPbc7Cr8mAzq/oy8xPQGYAb9I/Dm/960yPRrr8b4OAjq/tIE1PYCl4L4n7Dm/J3I0PaBdz77U3Dm/DtMzPXgVvr4SxDm/TmcyPTbMrL7Atjm/fh0yPfaCm77+sDm/7WEyPaE5ir5KsTm/YoQzPTffcb40tzm/qu40PYZLT76Uxjm/Lgs3PTe7LL7Q2jm/5ng5PcQpCr7l5Dm/Oi47PeItz73Z9Dm/BXc9PSUMir0N/jm/TZ8+PXv6Cb2CCjq/ECQ/PYJkiDfW7Tm/5o87PRIYCj097Dm/O447PYwjij2K6zm/uKk7PRZFzz229Tm/gH08PVA0Cj5g9Tm/luM7PSTFLD5w/Tm/CeY7PaxUTz5w+jm/Q486PYDmcT5/ADq/pg46PXY6ij5jEzq/JpQ6PU5+mz5wFTq/ss04PeDDrD6RCDq/yNw1PbUKvj7OBDq/sYozPaxRzz7y+jm/lfcwPeSZ4D6C+zm/RKEvPdDh8T5Z8Dm/3t8sPeyUAT+B7zm/W7YqPXs4Cj/A2Tm/tGImPT7eEj9Y0Tm/kVgjPbuCGz/Z0Tm/XSYhPWohJD8d6Dm/2a4gPVq/LD/gBDq/BFchPchiNT+mGzq/HoshPcsHPj8mNDq/fcEhPeKsRj+YOzq/xFIfPY1QTz9LMjq/8J0aPbzzVz+kPzq/IrYYPS6YYD+SPTq/oN0UPc09aT9GQDq/5KsRPRbicT/oMDq/ntMLPf2Cej++Jjq/S58FPXyPgT8KLzq/LT0APUDhhT8vLjq/1zP2PG81ij8QMzq/R67wPOiJjj8xNjq/PZXqPEbekj88Sjq//VzpPFIwlz8ebjq/UGbqPE6Bmz+khjq/VE7mPMrQnz9qpTq/zPniPOAipD+QsTq/xqbbPGR1qD9DuDq/Mf7RPF7GrD+6yzq/2jPKPAQXsT/q3zq/wknCPKlmtT9qAzu/7vK9PK61uT8SNTu/Inu8PN7/vT/wVDu/TEKnPOpGwj9fcDu/GkhhPOCnxj9AhDu/eG+rO1S5yj83iju/6Pn9OkcOzT8Kizu/ZCGvtWoOzb8VskO/Y+6atTi6yr8msUO//IbxOoatxr/cqUO/lA6RO3hWwr8cjkO/Q2kmPIQHvr+uX0O/zY9PPP63ub98QUO/EaRcPMpmtb9KMkO/4eplPOoXsb9iEkO//MVjPJTIrL+BAEO/QpVqPCR4qL8A7kK/G7ZuPC8npL+M+EK/5EaCPGfTn785AkO/+cKKPD5/m78gCEO/2tGRPAosl7/b8kK/Fs+QPBzbkr9qx0K/JqKJPACKjr/4vkK/4zCMPIw3ir9UxEK/wiCSPJLkhb+YxUK/iDyWPGCTgb9sxEK/AgCbPA2Ker+6pkK/zr2ZPLXmcb8ItkK/8ImiPEFCab+WzUK/6B6sPIOeYL80yUK/0RmvPBn7V78s0kK/mnO0PCZZT7+Y5kK/nEW8PL62Rr+C10K/HMe7PHoTPr/u2kK/KCi/PItvNb+tzUK/MeG+PM/LLL920UK/BBzCPMYnJL8WuUK//F6/PLOCG78ErUK/UFS/PCXeEr9cu0K/bc/EPEw7Cr9i0EK/iGbLPPqXAb9SyUK/bOTLPHTp8b55z0K/OPfOPEaj4L5wvkK/ON3MPNRcz76KuUK/yyjNPAwXvr7zmUK/RsbHPB3OrL7Mh0K/GvzEPFKEm77WfUK/xMXDPEo6ir7BfkK/wgrFPKXfcb5Yh0K/7qjHPGpNT74MokK/RJnNPPDCLL7kw0K/ItvUPHY1Cr6IxkK/a9jVPHxOz7341kK/BmjZPO43ir0K2kK/H9rZPENZCr2y9kK/vCrePBGkprd16kK/mXzbPNAyCj1j5kK/WErbPN0zij091EK/cAfYPJpPzz0J3UK/sZ/ZPDU3Cj7s1kK/JOfXPEjFLD6E3UK/01HYPORRTz5AxkK/p8XSPJ7lcT7su0K/JuHPPHg8ij5z0kK/3iTTPP2Cmz4Q7EK/+JjWPIzJrD4D4UK/fjfTPHoRvj675UK/Z13SPJJYzz6c1EK/ZF7NPJag4D7q2kK/EiTNPJLn8T7OyEK/hrHHPO2WAT8Mx0K/+hDFPOU4Cj8umkK/XVa5PFzfEj94hkK/mL+yPEKFGz+aj0K/hp+yPLokJD+YsEK/Ska3PKLDLD/isUK/ZOe0PHRnNT8ctEK/cjmzPJgMPj+ixUK/Ht+0PPKyRj++wkK/vX2xPB5ZTz/mw0K/GcOuPDb6Vz/x5kK/Ul2zPJycYD/c4kK/6sKuPDFCaT+G20K/PMKpPP7mcT8WxEK/yCOgPEyJej9GukK/NOSYPNqTgT9Q10K/kDeaPCfmhT/43EK/sjKXPOk5ij/c2UK/ZDKTPAaNjj/cyEK/kkmKPHDfkj/SxUK/5AyFPNgwlz+Q3kK/0HWHPB6Cmz+N6UK/ysyEPBzTnz/M/0K/03OFPE4lpD8i/EK/FDd9PNZ3qD+C+0K/wsBwPKbIrD/NEUO/sdxvPGwZsT+QFEO/tG5hPGFqtT+eJUO/2GFbPNy6uT9oOkO/sOFUPCQLvj/6WkO/iThNPDxZwj9QjUO/UiInPFSuxj/tqUO/tOWRO1S6yj8tsUO//iDyOm0OzT8UskO/rtYNtX4Ozb8bz0u/pJ1utMy6yr/mzku/NljEOnCxxr/dzEu/WjQmO1liwr+Kw0u/PLSOO0oRvr9Hsku/BmSdO7a/ub9cq0u/lnSkO/Bttb8SqUu/I4GrOwwdsb/onEu/Su+kO9TLrL+MmUu/ZCuqO0p6qL+pk0u/gpOqO8gopL++mUu/oHS6OzTWn78knUu/CsPDO4uDm7/2n0u/zirMOxgxl79YmEu/7yzIO4Lfkr+aiku/d+O9O/aNjr/Pi0u/sj7FO+U7ir+Xj0u/NvfNO63phb9ZkEu/3inSO/aXgb9oj0u/397VO3yOer/qgEu/fwXNO4Dqcb9Mhku/LCHXO2BGab8Vj0u/TlTjO02iYL/Ni0u/dvDjO3X+V7/Cj0u/2NXqOz1bT79LmUu/hF72O9a3Rr9yk0u/RCb0OzgUPr/Rlku/dcz5O1twNb9hkUu/d5r3O5zMLL9glEu/MZf8O78oJL9ciku/NFb2O2KEG79EhUu/Fkv0OzHgEr/Aiku/Vhz7O8o8Cr8wlEu/3pQCPB6ZAb+SkEu/WAICPMjq8b64k0u/SRUEPIyj4L5njUu/FjgCPFRcz77QjUu/DSEDPIoVvr7cgUu/o3r9O2TNrL72e0u/tm75O/iEm75XeEu/dE33O3w8ir7geEu/pcr4O6Lncb52e0u/gtP7O05XT74UhUu/8RICPDrKLL4Ykku/6IcHPKM7Cr7akEu/XjUHPMZZz70ol0u/v78JPHE+ir1hlku/2lEJPPdOCr0oo0u/WHkNPAyKEreYn0u/FyAMPE89Cj0inku/3fALPKw7ij1WlUu/IqAIPOBYzz16mUu/7S4KPL47Cj4Tlku/q58IPJPKLD6CmUu/U30JPJ9YTz4yj0u/NvkEPL/pcT4Iiku/x6ECPGc9ij4Mkku/QjUFPMKEmz45nUu/5c4IPBDMrD4UmEu//k8GPO8Tvj6Em0u/eMwGPFxbzz4SlEu/KxEDPDSj4D5MmEu/BgMEPJTq8T6tkEu/OAkAPOKYAT81kku/3hb/O9Y7Cj86gEu/iJbtO7TgEj8seUu/eA7lO3SFGz8sfUu/xpvmO9QnJD/miku/pHHwOxrKLD8bh0u/ZC3qOxJuNT+0hUu/sNzmO1QSPj/gi0u/ujrqOxS3Rj8YiUu/LCXlO/RbTz+CiUu/+tLiO4j+Vz+smEu/Pk3tO7ahYD8klku/mjjnOzJGaT9Wk0u/5X/hO2bqcT+biku/th3VO/CNej/Shku/VrXMOxCYgT8+lEu/vtXUOzDqhT9Olku/xvbSO7M8ij/+lEu/frLOO+SOjj+IjUu/mLnBO8rgkj8Yiku/FL24O3gylz/mkUu/JBG9OzWEmz/Kk0u/oDS5O+nVnz/Kmku/FKe7O/InpD+Wl0u/AvSxOyJ6qD9Ulku/4mmqO6jLrD+Hn0u/8G+uOy4dsT/enUu/kIijO+5utT/Moku/okuhO3LAuT8cpku/7puaOy4Svj8isEu/v5OaOxJjwj9aw0u/ZxyPO6Gxxj/qzEu/PrUmO9K6yj/pzku/un3EOn4OzT8bz0u/0n0ks4AOzb/Sa1O/Z3Yrsuq6yr/Na1O/sPyMOmayxr+Sa1O//kHEOqdlwr8walO/ZbzvOg4Uvr9BZ1O/PAn0OirCub+FZlO/bnr4OkJwtb98ZlO/KLr9OoIesb9KZFO/ogP3Oq7MrL8lZFO/xI37Os56qL8PY1O/DBn6OvgopL9SZFO/Ho8CO+/Wn7/DZFO/++UEO+iEm79cZVO/wpgHO+Qyl78eZFO/ZOgFOwbhkr/sYVO/TlICOyyPjr+AYlO/sW8FOzs9ir8xY1O/NCUIO0Trhb9MY1O//i0JO16Zgb9GY1O/CE8KO02Per9qYFO/UAUGO2Trcb9uYVO/TEMJO4JHab/3YlO/ni0NO5+jYL8qYlO/l5EMO8T/V7/VYlO/46wOOwhcT7+rZFO/OK8SOz+4Rr9tY1O/+VERO3IUPr9OZFO/v5ETO5lwNb8uY1O/QkoSO8jMLL//Y1O/7VQUO/EoJL8rYlO/bcwROwOFG79QYVO/K+cQOxzhEr88YlO/WPwSO1s9Cr8DZFO/A3oWO4mZAb8kY1O/F4gVO2jr8b7mY1O/Gh8XO8qj4L6uYlO/WYsVOy5cz74aY1O/RKcWO6oUvr7+YFO/WXgTO+bMrL4sYFO/r1ISOxqFm76WX1O/xJQRO0w9ir62X1O/Yg0SO+7qcb4KYFO/hs4SO2dbT76LYVO/rGUVO3fMLL7QY1O/AiQZOzY9Cr44Y1O/Ik0YO+Rbz71vZFO/RjAaO7E9ir3vY1O/SV4ZO9VACr1sZlO/G6wcO5pqvbW4ZVO/ebUbO8g9Cj2YZVO/a7kbO0I9ij3YY1O/8g4ZO7Rbzz3OZFO/d4MaOzY9Cj4AZFO/Ji4ZO4DMLD7bZFO/tzgaO5dbTz7uYlO/vv0WO0TrcT7+YVO/JmcVO3g9ij5MY1O/TiUXOxaFmz5fZVO/+ukZO7TMrD4yZFO/+OQXO2wUvj4WZVO/1tEYOw5czz6SY1O/1gcWO8aj4D6lZFO/bFcXO2br8T4cY1O/720UO4OZAT/UY1O/7g0VOy09Cj+aYFO/3wAPOzLhEj+MX1O/3IEMOzaFGz80YFO/YSUNO84oJD/KYlO/fiwRO2jMLD+sYVO/KlcOO0hwNT9KYVO/8i4NOy8UPj9vYlO/WqwOOyq4Rj/CYVO/vcoMOzJcTz+wYVO/AQIMO8z/Vz+OZFO/TU8QO4ajYD/iY1O/vxAOO3pHaT+EY1O/z54MO1/rcT8PYlO/fMUIOzGPej9MYVO/yRIGO2KZgT/mY1O/yPMJO1jrhT8cZFO/iGkJO1w9ij/wY1O/XmYIO1CPjj+hYlO/+S0EOzbhkj/fYVO/wP0AOxczlz8yY1O/Q9QCO/yEmz9AY1O/7VIBO+DWnz9vZFO/EpACO9AopD+4Y1O/Eo3+Osp6qD9eY1O/9LT5OqTMrD8mZVO/H67+On4esT+AZFO/x372OmhwtT9dZVO/vIn2OkPCuT+AZVO/HPrwOi0Uvj/uZlO/JE7yOsJlwj8walO/yh3wOmyyxj+Ua1O/FGbEOuu6yj/Na1O/HgCNOoAOzT/Sa1O/NDPTLoAOzb/8z1e/AAAAAO26yr/7z1e/5IQrsoKyxr/1z1e/nLSFtB5mwr/Hz1e/Zo0EtmwUvr9Sz1e/kSKZtoPCub8Wz1e/6CpONphwtb8Xz1e/lOSZNq4esb/Mzle/lqcntcbMrL/Zzle/clSgtNt6qL+gzle/HaTus/QopL/azle/jnXqNQbXn7+4zle/kqD+NhqFm7/azle/hB/gNiwzl7/Pzle/61g9NUDhkr+rzle/DHX/tlaPjr/Izle/k0aotmo9ir/gzle/ADmFtnzrhb/izle/XMqStpCZgb/Mzle/MZIqtVuPer86zle/9J9QtYDrcb9azle/e9vpNaVHab+Czle/nqWuNtCjYL+Rzle/QtD/tfr/V7+Wzle/m0rsNCRcT7/azle/XiFWNk24Rr+Uzle/NOwuNngUPr+0zle/oKO3NqVwNb9jzle/zh7+NszMLL94zle/2k84N/IoJL84zle/xGsWNxSFG79Izle/pGNuNjzhEr+Ezle/BHWmNWw9Cr/8zle/EEEBtpeZAb+/zle/9ofbtYDr8b7qzle/OmattdKj4L6szle/honRtSRcz77Mzle/6IuitYAUvr5izle/YGgatc7MrL49zle/fkfRNBiFm74qzle/O2HVtGU9ir5Nzle/JYNFtnTrcb6Mzle/Y8MItxZcT76Kzle/xlcUtsbMLL7hzle/RFuXtGs9Cr6szle/LDgNNSVcz73wzle/cDyZM3Q9ir2+zle/kEEWNco9Cr0mz1e/8K8fNgt1BbT2zle/RsdONn49Cj0Uz1e/foGKNWs9ij3Fzle/kMNVMx5czz38zle/aNKxNGo9Cj7Bzle/J3OyNcLMLD72zle/Gp2sNRBcTz6Xzle/viSuNXrrcT5+zle/9leHtHI9ij6ozle/gnSQNRyFmz4Nz1e/hcdxNcbMrD7Uzle/phZ4s3YUvj4Mz1e/5DMPsiJczz7Mzle/b5notdCj4D4Iz1e/2UqYtXPr8T6Zzle/dx/kNZOZAT+Ozle/X+YMN2s9Cj8uzle/zaIbNknhEj8tzle/ZQnLtSSFGz9gzle/ovePtvMoJD/Szle/PMImtsPMLD+qzle/xkXOtpRwNT9szle/lImLtW4UPj+Qzle/pieONUy4Rj9tzle/bah9NSxcTz9qzle/83eTM/j/Vz/0zle/pk0INcujYD/Izle/wa/mNKhHaT/Ezle/LOaRtIHrcT9+zle/aP49NFuPej9Uzle/hTUTNZGZgT/hzle/Qq4ttX7rhT/ezle/6KeftG49ij/Zzle/gpmCtFuPjj+gzle/zqzMtEbhkj90zle/F6KeNC4zlz+wzle/7mnrMxiFmz+qzle/qKyHsgLXnz/2zle/pJIttvAopD/wzle/QTPuttx6qD/uzle/RL4qt8jMrD8az1e/z6lgtrAesT/azle/vjaPtZtwtT8Oz1e/8ZQFtoTCuT8Qz1e/Fr+Jtm0Uvj9gz1e/MTf8th5mwj/Jz1e/U862tYKyxj/1z1e/gtSJs+y6yj/6z1e/NDPTLoAOzT/8z1e/AAAAAA==';
// <<< mesh
// >>> sounds (stamped by tools/build.mjs from sounds/: edit the list in tools/build.mjs, not this block)
const SOUNDS = {
  'bag-1': '',
  'bag-2': '',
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
// >>> three (stamped by tools/build.mjs from vendor/three.min.js, which tools/three.mjs writes)
if (!window.Hangtag.THREE) {
// three.js r170 (https://threejs.org), shaken by tools/three.mjs to: ACESFilmicToneMapping, AmbientLight, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CapsuleGeometry, CatmullRomCurve3, Color, CylinderGeometry, DirectionalLight, DoubleSide, ExtrudeGeometry, FrontSide, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PMREMGenerator, Path, PerspectiveCamera, PlaneGeometry, RepeatWrapping, RingGeometry, SRGBColorSpace, Scene, ShadowMaterial, Shape, SphereGeometry, TorusGeometry, VSMShadowMap, Vector2, Vector3, WebGLRenderer.
// Copyright 2010-2024 Three.js Authors. MIT License: https://github.com/mrdoob/three.js/blob/dev/LICENSE
window.Hangtag.THREE=(()=>{var lr=Object.defineProperty;var gl=Object.getOwnPropertyDescriptor;var _l=Object.getOwnPropertyNames;var xl=Object.prototype.hasOwnProperty;var vl=(i,t)=>{for(var e in t)lr(i,e,{get:t[e],enumerable:!0})},yl=(i,t,e,n)=>{if(t&&typeof t=="object"||typeof t=="function")for(let s of _l(t))!xl.call(i,s)&&s!==e&&lr(i,s,{get:()=>t[s],enumerable:!(n=gl(t,s))||n.enumerable});return i};var Ml=i=>yl(lr({},"__esModule",{value:!0}),i);var Gm={};vl(Gm,{ACESFilmicToneMapping:()=>go,AmbientLight:()=>ir,BackSide:()=>ge,BoxGeometry:()=>zn,BufferAttribute:()=>be,BufferGeometry:()=>ve,CanvasTexture:()=>Vs,CapsuleGeometry:()=>qs,CatmullRomCurve3:()=>Hi,Color:()=>Vt,CylinderGeometry:()=>Ys,DirectionalLight:()=>nr,DoubleSide:()=>ze,ExtrudeGeometry:()=>Zs,FrontSide:()=>qe,Group:()=>xn,Mesh:()=>Ce,MeshBasicMaterial:()=>gi,MeshPhysicalMaterial:()=>js,MeshStandardMaterial:()=>Yi,PMREMGenerator:()=>vi,Path:()=>kn,PerspectiveCamera:()=>xe,PlaneGeometry:()=>xi,RepeatWrapping:()=>Oi,RingGeometry:()=>Js,SRGBColorSpace:()=>Se,Scene:()=>ks,ShadowMaterial:()=>Qs,Shape:()=>Gi,SphereGeometry:()=>$s,TorusGeometry:()=>Ks,VSMShadowMap:()=>Be,Vector2:()=>rt,Vector3:()=>L,WebGLRenderer:()=>zs});var mo="170";var Sl=0,No=1,bl=2;var Vc=1,El=2,Be=3,qe=0,ge=1,ze=2,vn=0,oi=1,Fo=2,Oo=3,Bo=4,Tl=5,Ln=100,wl=101,Al=102,Cl=103,Rl=104,Il=200,Pl=201,Ll=202,Dl=203,Wr=204,Xr=205,Ul=206,Nl=207,Fl=208,Ol=209,Bl=210,zl=211,kl=212,Vl=213,Hl=214,qr=0,Yr=1,Zr=2,ui=3,Jr=4,$r=5,Kr=6,Qr=7,Hc=0,Gl=1,Wl=2,yn=0,Xl=1,ql=2,Yl=3,go=4,Zl=5,Jl=6,$l=7;var Gc=300,di=301,fi=302,jr=303,ta=304,sr=306,Oi=1e3,Nn=1001,ea=1002,Ve=1003,Kl=1004;var Ki=1005;var Xe=1006,hr=1007;var Fn=1008;var on=1009,Wc=1010,Xc=1011,Bi=1012,_o=1013,On=1014,sn=1015,Zi=1016,xo=1017,vo=1018,pi=1020,qc=35902,Yc=1021,Zc=1022,ke=1023,Jc=1024,$c=1025,ci=1026,mi=1027,Kc=1028,yo=1029,Qc=1030,Mo=1031;var So=1033,Ss=33776,bs=33777,Es=33778,Ts=33779,na=35840,ia=35841,sa=35842,ra=35843,aa=36196,oa=37492,ca=37496,la=37808,ha=37809,ua=37810,da=37811,fa=37812,pa=37813,ma=37814,ga=37815,_a=37816,xa=37817,va=37818,ya=37819,Ma=37820,Sa=37821,ws=36492,ba=36494,Ea=36495,jc=36283,Ta=36284,wa=36285,Aa=36286;var As=2300,Ca=2301,ur=2302,zo=2400,ko=2401,Vo=2402;var Ql=3200,jl=3201;var tl=0,th=1,_n="",Se="srgb",Mi="srgb-linear",rr="linear",Kt="srgb";var Xn=7680;var Ho=519,eh=512,nh=513,ih=514,el=515,sh=516,rh=517,ah=518,oh=519,Go=35044;var Wo="300 es",rn=2e3,Cs=2001,Mn=class{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[t]===void 0&&(n[t]=[]),n[t].indexOf(e)===-1&&n[t].push(e)}hasEventListener(t,e){if(this._listeners===void 0)return!1;let n=this._listeners;return n[t]!==void 0&&n[t].indexOf(e)!==-1}removeEventListener(t,e){if(this._listeners===void 0)return;let s=this._listeners[t];if(s!==void 0){let r=s.indexOf(e);r!==-1&&s.splice(r,1)}}dispatchEvent(t){if(this._listeners===void 0)return;let n=this._listeners[t.type];if(n!==void 0){t.target=this;let s=n.slice(0);for(let r=0,a=s.length;r<a;r++)s[r].call(this,t);t.target=null}}},pe=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];var dr=Math.PI/180,Ra=180/Math.PI;function Si(){let i=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(pe[i&255]+pe[i>>8&255]+pe[i>>16&255]+pe[i>>24&255]+"-"+pe[t&255]+pe[t>>8&255]+"-"+pe[t>>16&15|64]+pe[t>>24&255]+"-"+pe[e&63|128]+pe[e>>8&255]+"-"+pe[e>>16&255]+pe[e>>24&255]+pe[n&255]+pe[n>>8&255]+pe[n>>16&255]+pe[n>>24&255]).toLowerCase()}function de(i,t,e){return Math.max(t,Math.min(e,i))}function ch(i,t){return(i%t+t)%t}function fr(i,t,e){return(1-e)*i+e*t}function wi(i,t){switch(t.constructor){case Float32Array:return i;case Uint32Array:return i/4294967295;case Uint16Array:return i/65535;case Uint8Array:return i/255;case Int32Array:return Math.max(i/2147483647,-1);case Int16Array:return Math.max(i/32767,-1);case Int8Array:return Math.max(i/127,-1);default:throw new Error("Invalid component type.")}}function Me(i,t){switch(t.constructor){case Float32Array:return i;case Uint32Array:return Math.round(i*4294967295);case Uint16Array:return Math.round(i*65535);case Uint8Array:return Math.round(i*255);case Int32Array:return Math.round(i*2147483647);case Int16Array:return Math.round(i*32767);case Int8Array:return Math.round(i*127);default:throw new Error("Invalid component type.")}}var rt=class i{constructor(t=0,e=0){i.prototype.isVector2=!0,this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){let e=this.x,n=this.y,s=t.elements;return this.x=s[0]*e+s[3]*n+s[6],this.y=s[1]*e+s[4]*n+s[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=Math.max(t.x,Math.min(e.x,this.x)),this.y=Math.max(t.y,Math.min(e.y,this.y)),this}clampScalar(t,e){return this.x=Math.max(t,Math.min(e,this.x)),this.y=Math.max(t,Math.min(e,this.y)),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Math.max(t,Math.min(e,n)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(de(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y;return e*e+n*n}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){let n=Math.cos(e),s=Math.sin(e),r=this.x-t.x,a=this.y-t.y;return this.x=r*n-a*s+t.x,this.y=r*s+a*n+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},Bt=class i{constructor(t,e,n,s,r,a,o,c,l){i.prototype.isMatrix3=!0,this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,n,s,r,a,o,c,l)}set(t,e,n,s,r,a,o,c,l){let h=this.elements;return h[0]=t,h[1]=s,h[2]=o,h[3]=e,h[4]=r,h[5]=c,h[6]=n,h[7]=a,h[8]=l,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],this}extractBasis(t,e,n){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(t){let e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,s=e.elements,r=this.elements,a=n[0],o=n[3],c=n[6],l=n[1],h=n[4],u=n[7],f=n[2],p=n[5],g=n[8],x=s[0],m=s[3],d=s[6],T=s[1],b=s[4],v=s[7],N=s[2],A=s[5],R=s[8];return r[0]=a*x+o*T+c*N,r[3]=a*m+o*b+c*A,r[6]=a*d+o*v+c*R,r[1]=l*x+h*T+u*N,r[4]=l*m+h*b+u*A,r[7]=l*d+h*v+u*R,r[2]=f*x+p*T+g*N,r[5]=f*m+p*b+g*A,r[8]=f*d+p*v+g*R,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[1],s=t[2],r=t[3],a=t[4],o=t[5],c=t[6],l=t[7],h=t[8];return e*a*h-e*o*l-n*r*h+n*o*c+s*r*l-s*a*c}invert(){let t=this.elements,e=t[0],n=t[1],s=t[2],r=t[3],a=t[4],o=t[5],c=t[6],l=t[7],h=t[8],u=h*a-o*l,f=o*c-h*r,p=l*r-a*c,g=e*u+n*f+s*p;if(g===0)return this.set(0,0,0,0,0,0,0,0,0);let x=1/g;return t[0]=u*x,t[1]=(s*l-h*n)*x,t[2]=(o*n-s*a)*x,t[3]=f*x,t[4]=(h*e-s*c)*x,t[5]=(s*r-o*e)*x,t[6]=p*x,t[7]=(n*c-l*e)*x,t[8]=(a*e-n*r)*x,this}transpose(){let t,e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){let e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,n,s,r,a,o){let c=Math.cos(r),l=Math.sin(r);return this.set(n*c,n*l,-n*(c*a+l*o)+a+t,-s*l,s*c,-s*(-l*a+c*o)+o+e,0,0,1),this}scale(t,e){return this.premultiply(pr.makeScale(t,e)),this}rotate(t){return this.premultiply(pr.makeRotation(-t)),this}translate(t,e){return this.premultiply(pr.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,n,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){let e=this.elements,n=t.elements;for(let s=0;s<9;s++)if(e[s]!==n[s])return!1;return!0}fromArray(t,e=0){for(let n=0;n<9;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t}clone(){return new this.constructor().fromArray(this.elements)}},pr=new Bt;function nl(i){for(let t=i.length-1;t>=0;--t)if(i[t]>=65535)return!0;return!1}function Rs(i){return document.createElementNS("http://www.w3.org/1999/xhtml",i)}function lh(){let i=Rs("canvas");return i.style.display="block",i}var Xo={};function Pi(i){i in Xo||(Xo[i]=!0,console.warn(i))}function hh(i,t,e){return new Promise(function(n,s){function r(){switch(i.clientWaitSync(t,i.SYNC_FLUSH_COMMANDS_BIT,0)){case i.WAIT_FAILED:s();break;case i.TIMEOUT_EXPIRED:setTimeout(r,e);break;default:n()}}setTimeout(r,e)})}function uh(i){let t=i.elements;t[2]=.5*t[2]+.5*t[3],t[6]=.5*t[6]+.5*t[7],t[10]=.5*t[10]+.5*t[11],t[14]=.5*t[14]+.5*t[15]}function dh(i){let t=i.elements;t[11]===-1?(t[10]=-t[10]-1,t[14]=-t[14]):(t[10]=-t[10],t[14]=-t[14]+1)}var Xt={enabled:!0,workingColorSpace:Mi,spaces:{},convert:function(i,t,e){return this.enabled===!1||t===e||!t||!e||(this.spaces[t].transfer===Kt&&(i.r=an(i.r),i.g=an(i.g),i.b=an(i.b)),this.spaces[t].primaries!==this.spaces[e].primaries&&(i.applyMatrix3(this.spaces[t].toXYZ),i.applyMatrix3(this.spaces[e].fromXYZ)),this.spaces[e].transfer===Kt&&(i.r=li(i.r),i.g=li(i.g),i.b=li(i.b))),i},fromWorkingColorSpace:function(i,t){return this.convert(i,this.workingColorSpace,t)},toWorkingColorSpace:function(i,t){return this.convert(i,t,this.workingColorSpace)},getPrimaries:function(i){return this.spaces[i].primaries},getTransfer:function(i){return i===_n?rr:this.spaces[i].transfer},getLuminanceCoefficients:function(i,t=this.workingColorSpace){return i.fromArray(this.spaces[t].luminanceCoefficients)},define:function(i){Object.assign(this.spaces,i)},_getMatrix:function(i,t,e){return i.copy(this.spaces[t].toXYZ).multiply(this.spaces[e].fromXYZ)},_getDrawingBufferColorSpace:function(i){return this.spaces[i].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(i=this.workingColorSpace){return this.spaces[i].workingColorSpaceConfig.unpackColorSpace}};function an(i){return i<.04045?i*.0773993808:Math.pow(i*.9478672986+.0521327014,2.4)}function li(i){return i<.0031308?i*12.92:1.055*Math.pow(i,.41666)-.055}var qo=[.64,.33,.3,.6,.15,.06],Yo=[.2126,.7152,.0722],Zo=[.3127,.329],Jo=new Bt().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),$o=new Bt().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);Xt.define({[Mi]:{primaries:qo,whitePoint:Zo,transfer:rr,toXYZ:Jo,fromXYZ:$o,luminanceCoefficients:Yo,workingColorSpaceConfig:{unpackColorSpace:Se},outputColorSpaceConfig:{drawingBufferColorSpace:Se}},[Se]:{primaries:qo,whitePoint:Zo,transfer:Kt,toXYZ:Jo,fromXYZ:$o,luminanceCoefficients:Yo,outputColorSpaceConfig:{drawingBufferColorSpace:Se}}});var qn,Ia=class{static getDataURL(t){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let e;if(t instanceof HTMLCanvasElement)e=t;else{qn===void 0&&(qn=Rs("canvas")),qn.width=t.width,qn.height=t.height;let n=qn.getContext("2d");t instanceof ImageData?n.putImageData(t,0,0):n.drawImage(t,0,0,t.width,t.height),e=qn}return e.width>2048||e.height>2048?(console.warn("THREE.ImageUtils.getDataURL: Image converted to jpg for performance reasons",t),e.toDataURL("image/jpeg",.6)):e.toDataURL("image/png")}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){let e=Rs("canvas");e.width=t.width,e.height=t.height;let n=e.getContext("2d");n.drawImage(t,0,0,t.width,t.height);let s=n.getImageData(0,0,t.width,t.height),r=s.data;for(let a=0;a<r.length;a++)r[a]=an(r[a]/255)*255;return n.putImageData(s,0,0),e}else if(t.data){let e=t.data.slice(0);for(let n=0;n<e.length;n++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[n]=Math.floor(an(e[n]/255)*255):e[n]=an(e[n]);return{data:e,width:t.width,height:t.height}}else return console.warn("THREE.ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}},fh=0,Is=class{constructor(t=null){this.isSource=!0,Object.defineProperty(this,"id",{value:fh++}),this.uuid=Si(),this.data=t,this.dataReady=!0,this.version=0}set needsUpdate(t){t===!0&&this.version++}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];let n={uuid:this.uuid,url:""},s=this.data;if(s!==null){let r;if(Array.isArray(s)){r=[];for(let a=0,o=s.length;a<o;a++)s[a].isDataTexture?r.push(mr(s[a].image)):r.push(mr(s[a]))}else r=mr(s);n.url=r}return e||(t.images[this.uuid]=n),n}};function mr(i){return typeof HTMLImageElement<"u"&&i instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&i instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&i instanceof ImageBitmap?Ia.getDataURL(i):i.data?{data:Array.from(i.data),width:i.width,height:i.height,type:i.data.constructor.name}:(console.warn("THREE.Texture: Unable to serialize Texture."),{})}var ph=0,Re=class i extends Mn{constructor(t=i.DEFAULT_IMAGE,e=i.DEFAULT_MAPPING,n=Nn,s=Nn,r=Xe,a=Fn,o=ke,c=on,l=i.DEFAULT_ANISOTROPY,h=_n){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:ph++}),this.uuid=Si(),this.name="",this.source=new Is(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=n,this.wrapT=s,this.magFilter=r,this.minFilter=a,this.anisotropy=l,this.format=o,this.internalFormat=null,this.type=c,this.offset=new rt(0,0),this.repeat=new rt(1,1),this.center=new rt(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Bt,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.version=0,this.onUpdate=null,this.isRenderTargetTexture=!1,this.pmremVersion=0}get image(){return this.source.data}set image(t=null){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];let n={metadata:{version:4.6,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),e||(t.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==Gc)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case Oi:t.x=t.x-Math.floor(t.x);break;case Nn:t.x=t.x<0?0:1;break;case ea:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case Oi:t.y=t.y-Math.floor(t.y);break;case Nn:t.y=t.y<0?0:1;break;case ea:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}};Re.DEFAULT_IMAGE=null;Re.DEFAULT_MAPPING=Gc;Re.DEFAULT_ANISOTROPY=1;var ae=class i{constructor(t=0,e=0,n=0,s=1){i.prototype.isVector4=!0,this.x=t,this.y=e,this.z=n,this.w=s}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,n,s){return this.x=t,this.y=e,this.z=n,this.w=s,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){let e=this.x,n=this.y,s=this.z,r=this.w,a=t.elements;return this.x=a[0]*e+a[4]*n+a[8]*s+a[12]*r,this.y=a[1]*e+a[5]*n+a[9]*s+a[13]*r,this.z=a[2]*e+a[6]*n+a[10]*s+a[14]*r,this.w=a[3]*e+a[7]*n+a[11]*s+a[15]*r,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);let e=Math.sqrt(1-t.w*t.w);return e<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/e,this.y=t.y/e,this.z=t.z/e),this}setAxisAngleFromRotationMatrix(t){let e,n,s,r,c=t.elements,l=c[0],h=c[4],u=c[8],f=c[1],p=c[5],g=c[9],x=c[2],m=c[6],d=c[10];if(Math.abs(h-f)<.01&&Math.abs(u-x)<.01&&Math.abs(g-m)<.01){if(Math.abs(h+f)<.1&&Math.abs(u+x)<.1&&Math.abs(g+m)<.1&&Math.abs(l+p+d-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;let b=(l+1)/2,v=(p+1)/2,N=(d+1)/2,A=(h+f)/4,R=(u+x)/4,P=(g+m)/4;return b>v&&b>N?b<.01?(n=0,s=.707106781,r=.707106781):(n=Math.sqrt(b),s=A/n,r=R/n):v>N?v<.01?(n=.707106781,s=0,r=.707106781):(s=Math.sqrt(v),n=A/s,r=P/s):N<.01?(n=.707106781,s=.707106781,r=0):(r=Math.sqrt(N),n=R/r,s=P/r),this.set(n,s,r,e),this}let T=Math.sqrt((m-g)*(m-g)+(u-x)*(u-x)+(f-h)*(f-h));return Math.abs(T)<.001&&(T=1),this.x=(m-g)/T,this.y=(u-x)/T,this.z=(f-h)/T,this.w=Math.acos((l+p+d-1)/2),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=Math.max(t.x,Math.min(e.x,this.x)),this.y=Math.max(t.y,Math.min(e.y,this.y)),this.z=Math.max(t.z,Math.min(e.z,this.z)),this.w=Math.max(t.w,Math.min(e.w,this.w)),this}clampScalar(t,e){return this.x=Math.max(t,Math.min(e,this.x)),this.y=Math.max(t,Math.min(e,this.y)),this.z=Math.max(t,Math.min(e,this.z)),this.w=Math.max(t,Math.min(e,this.w)),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Math.max(t,Math.min(e,n)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this.w=t.w+(e.w-t.w)*n,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},Pa=class extends Mn{constructor(t=1,e=1,n={}){super(),this.isRenderTarget=!0,this.width=t,this.height=e,this.depth=1,this.scissor=new ae(0,0,t,e),this.scissorTest=!1,this.viewport=new ae(0,0,t,e);let s={width:t,height:e,depth:1};n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:Xe,depthBuffer:!0,stencilBuffer:!1,resolveDepthBuffer:!0,resolveStencilBuffer:!0,depthTexture:null,samples:0,count:1},n);let r=new Re(s,n.mapping,n.wrapS,n.wrapT,n.magFilter,n.minFilter,n.format,n.type,n.anisotropy,n.colorSpace);r.flipY=!1,r.generateMipmaps=n.generateMipmaps,r.internalFormat=n.internalFormat,this.textures=[];let a=n.count;for(let o=0;o<a;o++)this.textures[o]=r.clone(),this.textures[o].isRenderTargetTexture=!0;this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.depthTexture=n.depthTexture,this.samples=n.samples}get texture(){return this.textures[0]}set texture(t){this.textures[0]=t}setSize(t,e,n=1){if(this.width!==t||this.height!==e||this.depth!==n){this.width=t,this.height=e,this.depth=n;for(let s=0,r=this.textures.length;s<r;s++)this.textures[s].image.width=t,this.textures[s].image.height=e,this.textures[s].image.depth=n;this.dispose()}this.viewport.set(0,0,t,e),this.scissor.set(0,0,t,e)}clone(){return new this.constructor().copy(this)}copy(t){this.width=t.width,this.height=t.height,this.depth=t.depth,this.scissor.copy(t.scissor),this.scissorTest=t.scissorTest,this.viewport.copy(t.viewport),this.textures.length=0;for(let n=0,s=t.textures.length;n<s;n++)this.textures[n]=t.textures[n].clone(),this.textures[n].isRenderTargetTexture=!0;let e=Object.assign({},t.texture.image);return this.texture.source=new Is(e),this.depthBuffer=t.depthBuffer,this.stencilBuffer=t.stencilBuffer,this.resolveDepthBuffer=t.resolveDepthBuffer,this.resolveStencilBuffer=t.resolveStencilBuffer,t.depthTexture!==null&&(this.depthTexture=t.depthTexture.clone()),this.samples=t.samples,this}dispose(){this.dispatchEvent({type:"dispose"})}},cn=class extends Pa{constructor(t=1,e=1,n={}){super(t,e,n),this.isWebGLRenderTarget=!0}},Ps=class extends Re{constructor(t=null,e=1,n=1,s=1){super(null),this.isDataArrayTexture=!0,this.image={data:t,width:e,height:n,depth:s},this.magFilter=Ve,this.minFilter=Ve,this.wrapR=Nn,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}addLayerUpdate(t){this.layerUpdates.add(t)}clearLayerUpdates(){this.layerUpdates.clear()}};var La=class extends Re{constructor(t=null,e=1,n=1,s=1){super(null),this.isData3DTexture=!0,this.image={data:t,width:e,height:n,depth:s},this.magFilter=Ve,this.minFilter=Ve,this.wrapR=Nn,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}};var Sn=class{constructor(t=0,e=0,n=0,s=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=n,this._w=s}static slerpFlat(t,e,n,s,r,a,o){let c=n[s+0],l=n[s+1],h=n[s+2],u=n[s+3],f=r[a+0],p=r[a+1],g=r[a+2],x=r[a+3];if(o===0){t[e+0]=c,t[e+1]=l,t[e+2]=h,t[e+3]=u;return}if(o===1){t[e+0]=f,t[e+1]=p,t[e+2]=g,t[e+3]=x;return}if(u!==x||c!==f||l!==p||h!==g){let m=1-o,d=c*f+l*p+h*g+u*x,T=d>=0?1:-1,b=1-d*d;if(b>Number.EPSILON){let N=Math.sqrt(b),A=Math.atan2(N,d*T);m=Math.sin(m*A)/N,o=Math.sin(o*A)/N}let v=o*T;if(c=c*m+f*v,l=l*m+p*v,h=h*m+g*v,u=u*m+x*v,m===1-o){let N=1/Math.sqrt(c*c+l*l+h*h+u*u);c*=N,l*=N,h*=N,u*=N}}t[e]=c,t[e+1]=l,t[e+2]=h,t[e+3]=u}static multiplyQuaternionsFlat(t,e,n,s,r,a){let o=n[s],c=n[s+1],l=n[s+2],h=n[s+3],u=r[a],f=r[a+1],p=r[a+2],g=r[a+3];return t[e]=o*g+h*u+c*p-l*f,t[e+1]=c*g+h*f+l*u-o*p,t[e+2]=l*g+h*p+o*f-c*u,t[e+3]=h*g-o*u-c*f-l*p,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,n,s){return this._x=t,this._y=e,this._z=n,this._w=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){let n=t._x,s=t._y,r=t._z,a=t._order,o=Math.cos,c=Math.sin,l=o(n/2),h=o(s/2),u=o(r/2),f=c(n/2),p=c(s/2),g=c(r/2);switch(a){case"XYZ":this._x=f*h*u+l*p*g,this._y=l*p*u-f*h*g,this._z=l*h*g+f*p*u,this._w=l*h*u-f*p*g;break;case"YXZ":this._x=f*h*u+l*p*g,this._y=l*p*u-f*h*g,this._z=l*h*g-f*p*u,this._w=l*h*u+f*p*g;break;case"ZXY":this._x=f*h*u-l*p*g,this._y=l*p*u+f*h*g,this._z=l*h*g+f*p*u,this._w=l*h*u-f*p*g;break;case"ZYX":this._x=f*h*u-l*p*g,this._y=l*p*u+f*h*g,this._z=l*h*g-f*p*u,this._w=l*h*u+f*p*g;break;case"YZX":this._x=f*h*u+l*p*g,this._y=l*p*u+f*h*g,this._z=l*h*g-f*p*u,this._w=l*h*u-f*p*g;break;case"XZY":this._x=f*h*u-l*p*g,this._y=l*p*u-f*h*g,this._z=l*h*g+f*p*u,this._w=l*h*u+f*p*g;break;default:console.warn("THREE.Quaternion: .setFromEuler() encountered an unknown order: "+a)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){let n=e/2,s=Math.sin(n);return this._x=t.x*s,this._y=t.y*s,this._z=t.z*s,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(t){let e=t.elements,n=e[0],s=e[4],r=e[8],a=e[1],o=e[5],c=e[9],l=e[2],h=e[6],u=e[10],f=n+o+u;if(f>0){let p=.5/Math.sqrt(f+1);this._w=.25/p,this._x=(h-c)*p,this._y=(r-l)*p,this._z=(a-s)*p}else if(n>o&&n>u){let p=2*Math.sqrt(1+n-o-u);this._w=(h-c)/p,this._x=.25*p,this._y=(s+a)/p,this._z=(r+l)/p}else if(o>u){let p=2*Math.sqrt(1+o-n-u);this._w=(r-l)/p,this._x=(s+a)/p,this._y=.25*p,this._z=(c+h)/p}else{let p=2*Math.sqrt(1+u-n-o);this._w=(a-s)/p,this._x=(r+l)/p,this._y=(c+h)/p,this._z=.25*p}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let n=t.dot(e)+1;return n<Number.EPSILON?(n=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=n):(this._x=0,this._y=-t.z,this._z=t.y,this._w=n)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=n),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(de(this.dot(t),-1,1)))}rotateTowards(t,e){let n=this.angleTo(t);if(n===0)return this;let s=Math.min(1,e/n);return this.slerp(t,s),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){let n=t._x,s=t._y,r=t._z,a=t._w,o=e._x,c=e._y,l=e._z,h=e._w;return this._x=n*h+a*o+s*l-r*c,this._y=s*h+a*c+r*o-n*l,this._z=r*h+a*l+n*c-s*o,this._w=a*h-n*o-s*c-r*l,this._onChangeCallback(),this}slerp(t,e){if(e===0)return this;if(e===1)return this.copy(t);let n=this._x,s=this._y,r=this._z,a=this._w,o=a*t._w+n*t._x+s*t._y+r*t._z;if(o<0?(this._w=-t._w,this._x=-t._x,this._y=-t._y,this._z=-t._z,o=-o):this.copy(t),o>=1)return this._w=a,this._x=n,this._y=s,this._z=r,this;let c=1-o*o;if(c<=Number.EPSILON){let p=1-e;return this._w=p*a+e*this._w,this._x=p*n+e*this._x,this._y=p*s+e*this._y,this._z=p*r+e*this._z,this.normalize(),this}let l=Math.sqrt(c),h=Math.atan2(l,o),u=Math.sin((1-e)*h)/l,f=Math.sin(e*h)/l;return this._w=a*u+this._w*f,this._x=n*u+this._x*f,this._y=s*u+this._y*f,this._z=r*u+this._z*f,this._onChangeCallback(),this}slerpQuaternions(t,e,n){return this.copy(t).slerp(e,n)}random(){let t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),n=Math.random(),s=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(s*Math.sin(t),s*Math.cos(t),r*Math.sin(e),r*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},L=class i{constructor(t=0,e=0,n=0){i.prototype.isVector3=!0,this.x=t,this.y=e,this.z=n}set(t,e,n){return n===void 0&&(n=this.z),this.x=t,this.y=e,this.z=n,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(Ko.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(Ko.setFromAxisAngle(t,e))}applyMatrix3(t){let e=this.x,n=this.y,s=this.z,r=t.elements;return this.x=r[0]*e+r[3]*n+r[6]*s,this.y=r[1]*e+r[4]*n+r[7]*s,this.z=r[2]*e+r[5]*n+r[8]*s,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){let e=this.x,n=this.y,s=this.z,r=t.elements,a=1/(r[3]*e+r[7]*n+r[11]*s+r[15]);return this.x=(r[0]*e+r[4]*n+r[8]*s+r[12])*a,this.y=(r[1]*e+r[5]*n+r[9]*s+r[13])*a,this.z=(r[2]*e+r[6]*n+r[10]*s+r[14])*a,this}applyQuaternion(t){let e=this.x,n=this.y,s=this.z,r=t.x,a=t.y,o=t.z,c=t.w,l=2*(a*s-o*n),h=2*(o*e-r*s),u=2*(r*n-a*e);return this.x=e+c*l+a*u-o*h,this.y=n+c*h+o*l-r*u,this.z=s+c*u+r*h-a*l,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){let e=this.x,n=this.y,s=this.z,r=t.elements;return this.x=r[0]*e+r[4]*n+r[8]*s,this.y=r[1]*e+r[5]*n+r[9]*s,this.z=r[2]*e+r[6]*n+r[10]*s,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=Math.max(t.x,Math.min(e.x,this.x)),this.y=Math.max(t.y,Math.min(e.y,this.y)),this.z=Math.max(t.z,Math.min(e.z,this.z)),this}clampScalar(t,e){return this.x=Math.max(t,Math.min(e,this.x)),this.y=Math.max(t,Math.min(e,this.y)),this.z=Math.max(t,Math.min(e,this.z)),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Math.max(t,Math.min(e,n)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){let n=t.x,s=t.y,r=t.z,a=e.x,o=e.y,c=e.z;return this.x=s*c-r*o,this.y=r*a-n*c,this.z=n*o-s*a,this}projectOnVector(t){let e=t.lengthSq();if(e===0)return this.set(0,0,0);let n=t.dot(this)/e;return this.copy(t).multiplyScalar(n)}projectOnPlane(t){return gr.copy(this).projectOnVector(t),this.sub(gr)}reflect(t){return this.sub(gr.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(de(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y,s=this.z-t.z;return e*e+n*n+s*s}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,n){let s=Math.sin(e)*t;return this.x=s*Math.sin(n),this.y=Math.cos(e)*t,this.z=s*Math.cos(n),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,n){return this.x=t*Math.sin(e),this.y=n,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){let e=this.setFromMatrixColumn(t,0).length(),n=this.setFromMatrixColumn(t,1).length(),s=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=n,this.z=s,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let t=Math.random()*Math.PI*2,e=Math.random()*2-1,n=Math.sqrt(1-e*e);return this.x=n*Math.cos(t),this.y=e,this.z=n*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},gr=new L,Ko=new Sn,Bn=class{constructor(t=new L(1/0,1/0,1/0),e=new L(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e+=3)this.expandByPoint(Ne.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,n=t.count;e<n;e++)this.expandByPoint(Ne.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){let n=Ne.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(n),this.max.copy(t).add(n),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);let n=t.geometry;if(n!==void 0){let r=n.getAttribute("position");if(e===!0&&r!==void 0&&t.isInstancedMesh!==!0)for(let a=0,o=r.count;a<o;a++)t.isMesh===!0?t.getVertexPosition(a,Ne):Ne.fromBufferAttribute(r,a),Ne.applyMatrix4(t.matrixWorld),this.expandByPoint(Ne);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),Qi.copy(t.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),Qi.copy(n.boundingBox)),Qi.applyMatrix4(t.matrixWorld),this.union(Qi)}let s=t.children;for(let r=0,a=s.length;r<a;r++)this.expandByObject(s[r],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return this.clampPoint(t.center,Ne),Ne.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let e,n;return t.normal.x>0?(e=t.normal.x*this.min.x,n=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,n=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,n+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,n+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,n+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,n+=t.normal.z*this.min.z),e<=-t.constant&&n>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter(Ai),ji.subVectors(this.max,Ai),Yn.subVectors(t.a,Ai),Zn.subVectors(t.b,Ai),Jn.subVectors(t.c,Ai),un.subVectors(Zn,Yn),dn.subVectors(Jn,Zn),Tn.subVectors(Yn,Jn);let e=[0,-un.z,un.y,0,-dn.z,dn.y,0,-Tn.z,Tn.y,un.z,0,-un.x,dn.z,0,-dn.x,Tn.z,0,-Tn.x,-un.y,un.x,0,-dn.y,dn.x,0,-Tn.y,Tn.x,0];return!_r(e,Yn,Zn,Jn,ji)||(e=[1,0,0,0,1,0,0,0,1],!_r(e,Yn,Zn,Jn,ji))?!1:(ts.crossVectors(un,dn),e=[ts.x,ts.y,ts.z],_r(e,Yn,Zn,Jn,ji))}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,Ne).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(Ne).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(Ke[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),Ke[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),Ke[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),Ke[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),Ke[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),Ke[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),Ke[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),Ke[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(Ke),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}},Ke=[new L,new L,new L,new L,new L,new L,new L,new L],Ne=new L,Qi=new Bn,Yn=new L,Zn=new L,Jn=new L,un=new L,dn=new L,Tn=new L,Ai=new L,ji=new L,ts=new L,wn=new L;function _r(i,t,e,n,s){for(let r=0,a=i.length-3;r<=a;r+=3){wn.fromArray(i,r);let o=s.x*Math.abs(wn.x)+s.y*Math.abs(wn.y)+s.z*Math.abs(wn.z),c=t.dot(wn),l=e.dot(wn),h=n.dot(wn);if(Math.max(-Math.max(c,l,h),Math.min(c,l,h))>o)return!1}return!0}var mh=new Bn,Ci=new L,xr=new L,zi=class{constructor(t=new L,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){let n=this.center;e!==void 0?n.copy(e):mh.setFromPoints(t).getCenter(n);let s=0;for(let r=0,a=t.length;r<a;r++)s=Math.max(s,n.distanceToSquared(t[r]));return this.radius=Math.sqrt(s),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){let e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){let n=this.center.distanceToSquared(t);return e.copy(t),n>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;Ci.subVectors(t,this.center);let e=Ci.lengthSq();if(e>this.radius*this.radius){let n=Math.sqrt(e),s=(n-this.radius)*.5;this.center.addScaledVector(Ci,s/n),this.radius+=s}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(xr.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(Ci.copy(t.center).add(xr)),this.expandByPoint(Ci.copy(t.center).sub(xr))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}},Qe=new L,vr=new L,es=new L,fn=new L,yr=new L,ns=new L,Mr=new L,Da=class{constructor(t=new L,e=new L(0,0,-1)){this.origin=t,this.direction=e}set(t,e){return this.origin.copy(t),this.direction.copy(e),this}copy(t){return this.origin.copy(t.origin),this.direction.copy(t.direction),this}at(t,e){return e.copy(this.origin).addScaledVector(this.direction,t)}lookAt(t){return this.direction.copy(t).sub(this.origin).normalize(),this}recast(t){return this.origin.copy(this.at(t,Qe)),this}closestPointToPoint(t,e){e.subVectors(t,this.origin);let n=e.dot(this.direction);return n<0?e.copy(this.origin):e.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(t){return Math.sqrt(this.distanceSqToPoint(t))}distanceSqToPoint(t){let e=Qe.subVectors(t,this.origin).dot(this.direction);return e<0?this.origin.distanceToSquared(t):(Qe.copy(this.origin).addScaledVector(this.direction,e),Qe.distanceToSquared(t))}distanceSqToSegment(t,e,n,s){vr.copy(t).add(e).multiplyScalar(.5),es.copy(e).sub(t).normalize(),fn.copy(this.origin).sub(vr);let r=t.distanceTo(e)*.5,a=-this.direction.dot(es),o=fn.dot(this.direction),c=-fn.dot(es),l=fn.lengthSq(),h=Math.abs(1-a*a),u,f,p,g;if(h>0)if(u=a*c-o,f=a*o-c,g=r*h,u>=0)if(f>=-g)if(f<=g){let x=1/h;u*=x,f*=x,p=u*(u+a*f+2*o)+f*(a*u+f+2*c)+l}else f=r,u=Math.max(0,-(a*f+o)),p=-u*u+f*(f+2*c)+l;else f=-r,u=Math.max(0,-(a*f+o)),p=-u*u+f*(f+2*c)+l;else f<=-g?(u=Math.max(0,-(-a*r+o)),f=u>0?-r:Math.min(Math.max(-r,-c),r),p=-u*u+f*(f+2*c)+l):f<=g?(u=0,f=Math.min(Math.max(-r,-c),r),p=f*(f+2*c)+l):(u=Math.max(0,-(a*r+o)),f=u>0?r:Math.min(Math.max(-r,-c),r),p=-u*u+f*(f+2*c)+l);else f=a>0?-r:r,u=Math.max(0,-(a*f+o)),p=-u*u+f*(f+2*c)+l;return n&&n.copy(this.origin).addScaledVector(this.direction,u),s&&s.copy(vr).addScaledVector(es,f),p}intersectSphere(t,e){Qe.subVectors(t.center,this.origin);let n=Qe.dot(this.direction),s=Qe.dot(Qe)-n*n,r=t.radius*t.radius;if(s>r)return null;let a=Math.sqrt(r-s),o=n-a,c=n+a;return c<0?null:o<0?this.at(c,e):this.at(o,e)}intersectsSphere(t){return this.distanceSqToPoint(t.center)<=t.radius*t.radius}distanceToPlane(t){let e=t.normal.dot(this.direction);if(e===0)return t.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(t.normal)+t.constant)/e;return n>=0?n:null}intersectPlane(t,e){let n=this.distanceToPlane(t);return n===null?null:this.at(n,e)}intersectsPlane(t){let e=t.distanceToPoint(this.origin);return e===0||t.normal.dot(this.direction)*e<0}intersectBox(t,e){let n,s,r,a,o,c,l=1/this.direction.x,h=1/this.direction.y,u=1/this.direction.z,f=this.origin;return l>=0?(n=(t.min.x-f.x)*l,s=(t.max.x-f.x)*l):(n=(t.max.x-f.x)*l,s=(t.min.x-f.x)*l),h>=0?(r=(t.min.y-f.y)*h,a=(t.max.y-f.y)*h):(r=(t.max.y-f.y)*h,a=(t.min.y-f.y)*h),n>a||r>s||((r>n||isNaN(n))&&(n=r),(a<s||isNaN(s))&&(s=a),u>=0?(o=(t.min.z-f.z)*u,c=(t.max.z-f.z)*u):(o=(t.max.z-f.z)*u,c=(t.min.z-f.z)*u),n>c||o>s)||((o>n||n!==n)&&(n=o),(c<s||s!==s)&&(s=c),s<0)?null:this.at(n>=0?n:s,e)}intersectsBox(t){return this.intersectBox(t,Qe)!==null}intersectTriangle(t,e,n,s,r){yr.subVectors(e,t),ns.subVectors(n,t),Mr.crossVectors(yr,ns);let a=this.direction.dot(Mr),o;if(a>0){if(s)return null;o=1}else if(a<0)o=-1,a=-a;else return null;fn.subVectors(this.origin,t);let c=o*this.direction.dot(ns.crossVectors(fn,ns));if(c<0)return null;let l=o*this.direction.dot(yr.cross(fn));if(l<0||c+l>a)return null;let h=-o*fn.dot(Mr);return h<0?null:this.at(h/a,r)}applyMatrix4(t){return this.origin.applyMatrix4(t),this.direction.transformDirection(t),this}equals(t){return t.origin.equals(this.origin)&&t.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},oe=class i{constructor(t,e,n,s,r,a,o,c,l,h,u,f,p,g,x,m){i.prototype.isMatrix4=!0,this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,n,s,r,a,o,c,l,h,u,f,p,g,x,m)}set(t,e,n,s,r,a,o,c,l,h,u,f,p,g,x,m){let d=this.elements;return d[0]=t,d[4]=e,d[8]=n,d[12]=s,d[1]=r,d[5]=a,d[9]=o,d[13]=c,d[2]=l,d[6]=h,d[10]=u,d[14]=f,d[3]=p,d[7]=g,d[11]=x,d[15]=m,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new i().fromArray(this.elements)}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],e[9]=n[9],e[10]=n[10],e[11]=n[11],e[12]=n[12],e[13]=n[13],e[14]=n[14],e[15]=n[15],this}copyPosition(t){let e=this.elements,n=t.elements;return e[12]=n[12],e[13]=n[13],e[14]=n[14],this}setFromMatrix3(t){let e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,n){return t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this}makeBasis(t,e,n){return this.set(t.x,e.x,n.x,0,t.y,e.y,n.y,0,t.z,e.z,n.z,0,0,0,0,1),this}extractRotation(t){let e=this.elements,n=t.elements,s=1/$n.setFromMatrixColumn(t,0).length(),r=1/$n.setFromMatrixColumn(t,1).length(),a=1/$n.setFromMatrixColumn(t,2).length();return e[0]=n[0]*s,e[1]=n[1]*s,e[2]=n[2]*s,e[3]=0,e[4]=n[4]*r,e[5]=n[5]*r,e[6]=n[6]*r,e[7]=0,e[8]=n[8]*a,e[9]=n[9]*a,e[10]=n[10]*a,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){let e=this.elements,n=t.x,s=t.y,r=t.z,a=Math.cos(n),o=Math.sin(n),c=Math.cos(s),l=Math.sin(s),h=Math.cos(r),u=Math.sin(r);if(t.order==="XYZ"){let f=a*h,p=a*u,g=o*h,x=o*u;e[0]=c*h,e[4]=-c*u,e[8]=l,e[1]=p+g*l,e[5]=f-x*l,e[9]=-o*c,e[2]=x-f*l,e[6]=g+p*l,e[10]=a*c}else if(t.order==="YXZ"){let f=c*h,p=c*u,g=l*h,x=l*u;e[0]=f+x*o,e[4]=g*o-p,e[8]=a*l,e[1]=a*u,e[5]=a*h,e[9]=-o,e[2]=p*o-g,e[6]=x+f*o,e[10]=a*c}else if(t.order==="ZXY"){let f=c*h,p=c*u,g=l*h,x=l*u;e[0]=f-x*o,e[4]=-a*u,e[8]=g+p*o,e[1]=p+g*o,e[5]=a*h,e[9]=x-f*o,e[2]=-a*l,e[6]=o,e[10]=a*c}else if(t.order==="ZYX"){let f=a*h,p=a*u,g=o*h,x=o*u;e[0]=c*h,e[4]=g*l-p,e[8]=f*l+x,e[1]=c*u,e[5]=x*l+f,e[9]=p*l-g,e[2]=-l,e[6]=o*c,e[10]=a*c}else if(t.order==="YZX"){let f=a*c,p=a*l,g=o*c,x=o*l;e[0]=c*h,e[4]=x-f*u,e[8]=g*u+p,e[1]=u,e[5]=a*h,e[9]=-o*h,e[2]=-l*h,e[6]=p*u+g,e[10]=f-x*u}else if(t.order==="XZY"){let f=a*c,p=a*l,g=o*c,x=o*l;e[0]=c*h,e[4]=-u,e[8]=l*h,e[1]=f*u+x,e[5]=a*h,e[9]=p*u-g,e[2]=g*u-p,e[6]=o*h,e[10]=x*u+f}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(gh,t,_h)}lookAt(t,e,n){let s=this.elements;return we.subVectors(t,e),we.lengthSq()===0&&(we.z=1),we.normalize(),pn.crossVectors(n,we),pn.lengthSq()===0&&(Math.abs(n.z)===1?we.x+=1e-4:we.z+=1e-4,we.normalize(),pn.crossVectors(n,we)),pn.normalize(),is.crossVectors(we,pn),s[0]=pn.x,s[4]=is.x,s[8]=we.x,s[1]=pn.y,s[5]=is.y,s[9]=we.y,s[2]=pn.z,s[6]=is.z,s[10]=we.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,s=e.elements,r=this.elements,a=n[0],o=n[4],c=n[8],l=n[12],h=n[1],u=n[5],f=n[9],p=n[13],g=n[2],x=n[6],m=n[10],d=n[14],T=n[3],b=n[7],v=n[11],N=n[15],A=s[0],R=s[4],P=s[8],S=s[12],y=s[1],C=s[5],H=s[9],O=s[13],k=s[2],Z=s[6],V=s[10],tt=s[14],G=s[3],ot=s[7],pt=s[11],yt=s[15];return r[0]=a*A+o*y+c*k+l*G,r[4]=a*R+o*C+c*Z+l*ot,r[8]=a*P+o*H+c*V+l*pt,r[12]=a*S+o*O+c*tt+l*yt,r[1]=h*A+u*y+f*k+p*G,r[5]=h*R+u*C+f*Z+p*ot,r[9]=h*P+u*H+f*V+p*pt,r[13]=h*S+u*O+f*tt+p*yt,r[2]=g*A+x*y+m*k+d*G,r[6]=g*R+x*C+m*Z+d*ot,r[10]=g*P+x*H+m*V+d*pt,r[14]=g*S+x*O+m*tt+d*yt,r[3]=T*A+b*y+v*k+N*G,r[7]=T*R+b*C+v*Z+N*ot,r[11]=T*P+b*H+v*V+N*pt,r[15]=T*S+b*O+v*tt+N*yt,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[4],s=t[8],r=t[12],a=t[1],o=t[5],c=t[9],l=t[13],h=t[2],u=t[6],f=t[10],p=t[14],g=t[3],x=t[7],m=t[11],d=t[15];return g*(+r*c*u-s*l*u-r*o*f+n*l*f+s*o*p-n*c*p)+x*(+e*c*p-e*l*f+r*a*f-s*a*p+s*l*h-r*c*h)+m*(+e*l*u-e*o*p-r*a*u+n*a*p+r*o*h-n*l*h)+d*(-s*o*h-e*c*u+e*o*f+s*a*u-n*a*f+n*c*h)}transpose(){let t=this.elements,e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,n){let s=this.elements;return t.isVector3?(s[12]=t.x,s[13]=t.y,s[14]=t.z):(s[12]=t,s[13]=e,s[14]=n),this}invert(){let t=this.elements,e=t[0],n=t[1],s=t[2],r=t[3],a=t[4],o=t[5],c=t[6],l=t[7],h=t[8],u=t[9],f=t[10],p=t[11],g=t[12],x=t[13],m=t[14],d=t[15],T=u*m*l-x*f*l+x*c*p-o*m*p-u*c*d+o*f*d,b=g*f*l-h*m*l-g*c*p+a*m*p+h*c*d-a*f*d,v=h*x*l-g*u*l+g*o*p-a*x*p-h*o*d+a*u*d,N=g*u*c-h*x*c-g*o*f+a*x*f+h*o*m-a*u*m,A=e*T+n*b+s*v+r*N;if(A===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let R=1/A;return t[0]=T*R,t[1]=(x*f*r-u*m*r-x*s*p+n*m*p+u*s*d-n*f*d)*R,t[2]=(o*m*r-x*c*r+x*s*l-n*m*l-o*s*d+n*c*d)*R,t[3]=(u*c*r-o*f*r-u*s*l+n*f*l+o*s*p-n*c*p)*R,t[4]=b*R,t[5]=(h*m*r-g*f*r+g*s*p-e*m*p-h*s*d+e*f*d)*R,t[6]=(g*c*r-a*m*r-g*s*l+e*m*l+a*s*d-e*c*d)*R,t[7]=(a*f*r-h*c*r+h*s*l-e*f*l-a*s*p+e*c*p)*R,t[8]=v*R,t[9]=(g*u*r-h*x*r-g*n*p+e*x*p+h*n*d-e*u*d)*R,t[10]=(a*x*r-g*o*r+g*n*l-e*x*l-a*n*d+e*o*d)*R,t[11]=(h*o*r-a*u*r-h*n*l+e*u*l+a*n*p-e*o*p)*R,t[12]=N*R,t[13]=(h*x*s-g*u*s+g*n*f-e*x*f-h*n*m+e*u*m)*R,t[14]=(g*o*s-a*x*s-g*n*c+e*x*c+a*n*m-e*o*m)*R,t[15]=(a*u*s-h*o*s+h*n*c-e*u*c-a*n*f+e*o*f)*R,this}scale(t){let e=this.elements,n=t.x,s=t.y,r=t.z;return e[0]*=n,e[4]*=s,e[8]*=r,e[1]*=n,e[5]*=s,e[9]*=r,e[2]*=n,e[6]*=s,e[10]*=r,e[3]*=n,e[7]*=s,e[11]*=r,this}getMaxScaleOnAxis(){let t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],n=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],s=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,n,s))}makeTranslation(t,e,n){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,n,0,0,0,1),this}makeRotationX(t){let e=Math.cos(t),n=Math.sin(t);return this.set(1,0,0,0,0,e,-n,0,0,n,e,0,0,0,0,1),this}makeRotationY(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,0,n,0,0,1,0,0,-n,0,e,0,0,0,0,1),this}makeRotationZ(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,0,n,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){let n=Math.cos(e),s=Math.sin(e),r=1-n,a=t.x,o=t.y,c=t.z,l=r*a,h=r*o;return this.set(l*a+n,l*o-s*c,l*c+s*o,0,l*o+s*c,h*o+n,h*c-s*a,0,l*c-s*o,h*c+s*a,r*c*c+n,0,0,0,0,1),this}makeScale(t,e,n){return this.set(t,0,0,0,0,e,0,0,0,0,n,0,0,0,0,1),this}makeShear(t,e,n,s,r,a){return this.set(1,n,r,0,t,1,a,0,e,s,1,0,0,0,0,1),this}compose(t,e,n){let s=this.elements,r=e._x,a=e._y,o=e._z,c=e._w,l=r+r,h=a+a,u=o+o,f=r*l,p=r*h,g=r*u,x=a*h,m=a*u,d=o*u,T=c*l,b=c*h,v=c*u,N=n.x,A=n.y,R=n.z;return s[0]=(1-(x+d))*N,s[1]=(p+v)*N,s[2]=(g-b)*N,s[3]=0,s[4]=(p-v)*A,s[5]=(1-(f+d))*A,s[6]=(m+T)*A,s[7]=0,s[8]=(g+b)*R,s[9]=(m-T)*R,s[10]=(1-(f+x))*R,s[11]=0,s[12]=t.x,s[13]=t.y,s[14]=t.z,s[15]=1,this}decompose(t,e,n){let s=this.elements,r=$n.set(s[0],s[1],s[2]).length(),a=$n.set(s[4],s[5],s[6]).length(),o=$n.set(s[8],s[9],s[10]).length();this.determinant()<0&&(r=-r),t.x=s[12],t.y=s[13],t.z=s[14],Fe.copy(this);let l=1/r,h=1/a,u=1/o;return Fe.elements[0]*=l,Fe.elements[1]*=l,Fe.elements[2]*=l,Fe.elements[4]*=h,Fe.elements[5]*=h,Fe.elements[6]*=h,Fe.elements[8]*=u,Fe.elements[9]*=u,Fe.elements[10]*=u,e.setFromRotationMatrix(Fe),n.x=r,n.y=a,n.z=o,this}makePerspective(t,e,n,s,r,a,o=rn){let c=this.elements,l=2*r/(e-t),h=2*r/(n-s),u=(e+t)/(e-t),f=(n+s)/(n-s),p,g;if(o===rn)p=-(a+r)/(a-r),g=-2*a*r/(a-r);else if(o===Cs)p=-a/(a-r),g=-a*r/(a-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+o);return c[0]=l,c[4]=0,c[8]=u,c[12]=0,c[1]=0,c[5]=h,c[9]=f,c[13]=0,c[2]=0,c[6]=0,c[10]=p,c[14]=g,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(t,e,n,s,r,a,o=rn){let c=this.elements,l=1/(e-t),h=1/(n-s),u=1/(a-r),f=(e+t)*l,p=(n+s)*h,g,x;if(o===rn)g=(a+r)*u,x=-2*u;else if(o===Cs)g=r*u,x=-1*u;else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+o);return c[0]=2*l,c[4]=0,c[8]=0,c[12]=-f,c[1]=0,c[5]=2*h,c[9]=0,c[13]=-p,c[2]=0,c[6]=0,c[10]=x,c[14]=-g,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(t){let e=this.elements,n=t.elements;for(let s=0;s<16;s++)if(e[s]!==n[s])return!1;return!0}fromArray(t,e=0){for(let n=0;n<16;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t[e+9]=n[9],t[e+10]=n[10],t[e+11]=n[11],t[e+12]=n[12],t[e+13]=n[13],t[e+14]=n[14],t[e+15]=n[15],t}},$n=new L,Fe=new oe,gh=new L(0,0,0),_h=new L(1,1,1),pn=new L,is=new L,we=new L,Qo=new oe,jo=new Sn,Ye=class i{constructor(t=0,e=0,n=0,s=i.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=n,this._order=s}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,n,s=this._order){return this._x=t,this._y=e,this._z=n,this._order=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,n=!0){let s=t.elements,r=s[0],a=s[4],o=s[8],c=s[1],l=s[5],h=s[9],u=s[2],f=s[6],p=s[10];switch(e){case"XYZ":this._y=Math.asin(de(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-h,p),this._z=Math.atan2(-a,r)):(this._x=Math.atan2(f,l),this._z=0);break;case"YXZ":this._x=Math.asin(-de(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(o,p),this._z=Math.atan2(c,l)):(this._y=Math.atan2(-u,r),this._z=0);break;case"ZXY":this._x=Math.asin(de(f,-1,1)),Math.abs(f)<.9999999?(this._y=Math.atan2(-u,p),this._z=Math.atan2(-a,l)):(this._y=0,this._z=Math.atan2(c,r));break;case"ZYX":this._y=Math.asin(-de(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(f,p),this._z=Math.atan2(c,r)):(this._x=0,this._z=Math.atan2(-a,l));break;case"YZX":this._z=Math.asin(de(c,-1,1)),Math.abs(c)<.9999999?(this._x=Math.atan2(-h,l),this._y=Math.atan2(-u,r)):(this._x=0,this._y=Math.atan2(o,p));break;case"XZY":this._z=Math.asin(-de(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(f,l),this._y=Math.atan2(o,r)):(this._x=Math.atan2(-h,p),this._y=0);break;default:console.warn("THREE.Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,n===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,n){return Qo.makeRotationFromQuaternion(t),this.setFromRotationMatrix(Qo,e,n)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return jo.setFromEuler(this),this.setFromQuaternion(jo,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};Ye.DEFAULT_ORDER="XYZ";var Ls=class{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}},xh=0,tc=new L,Kn=new Sn,je=new oe,ss=new L,Ri=new L,vh=new L,yh=new Sn,ec=new L(1,0,0),nc=new L(0,1,0),ic=new L(0,0,1),sc={type:"added"},Mh={type:"removed"},Qn={type:"childadded",child:null},Sr={type:"childremoved",child:null},Ee=class i extends Mn{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:xh++}),this.uuid=Si(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=i.DEFAULT_UP.clone();let t=new L,e=new Ye,n=new Sn,s=new L(1,1,1);function r(){n.setFromEuler(e,!1)}function a(){e.setFromQuaternion(n,void 0,!1)}e._onChange(r),n._onChange(a),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:s},modelViewMatrix:{value:new oe},normalMatrix:{value:new Bt}}),this.matrix=new oe,this.matrixWorld=new oe,this.matrixAutoUpdate=i.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=i.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Ls,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.userData={}}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return Kn.setFromAxisAngle(t,e),this.quaternion.multiply(Kn),this}rotateOnWorldAxis(t,e){return Kn.setFromAxisAngle(t,e),this.quaternion.premultiply(Kn),this}rotateX(t){return this.rotateOnAxis(ec,t)}rotateY(t){return this.rotateOnAxis(nc,t)}rotateZ(t){return this.rotateOnAxis(ic,t)}translateOnAxis(t,e){return tc.copy(t).applyQuaternion(this.quaternion),this.position.add(tc.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(ec,t)}translateY(t){return this.translateOnAxis(nc,t)}translateZ(t){return this.translateOnAxis(ic,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(je.copy(this.matrixWorld).invert())}lookAt(t,e,n){t.isVector3?ss.copy(t):ss.set(t,e,n);let s=this.parent;this.updateWorldMatrix(!0,!1),Ri.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?je.lookAt(Ri,ss,this.up):je.lookAt(ss,Ri,this.up),this.quaternion.setFromRotationMatrix(je),s&&(je.extractRotation(s.matrixWorld),Kn.setFromRotationMatrix(je),this.quaternion.premultiply(Kn.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(console.error("THREE.Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(sc),Qn.child=t,this.dispatchEvent(Qn),Qn.child=null):console.error("THREE.Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}let e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(Mh),Sr.child=t,this.dispatchEvent(Sr),Sr.child=null),this}removeFromParent(){let t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),je.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),je.multiply(t.parent.matrixWorld)),t.applyMatrix4(je),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(sc),Qn.child=t,this.dispatchEvent(Qn),Qn.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let n=0,s=this.children.length;n<s;n++){let a=this.children[n].getObjectByProperty(t,e);if(a!==void 0)return a}}getObjectsByProperty(t,e,n=[]){this[t]===e&&n.push(this);let s=this.children;for(let r=0,a=s.length;r<a;r++)s[r].getObjectsByProperty(t,e,n);return n}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Ri,t,vh),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Ri,yh,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);let e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}traverse(t){t(this);let e=this.children;for(let n=0,s=e.length;n<s;n++)e[n].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);let e=this.children;for(let n=0,s=e.length;n<s;n++)e[n].traverseVisible(t)}traverseAncestors(t){let e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale),this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);let e=this.children;for(let n=0,s=e.length;n<s;n++)e[n].updateMatrixWorld(t)}updateWorldMatrix(t,e){let n=this.parent;if(t===!0&&n!==null&&n.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),e===!0){let s=this.children;for(let r=0,a=s.length;r<a;r++)s[r].updateWorldMatrix(!1,!0)}}toJSON(t){let e=t===void 0||typeof t=="string",n={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.6,type:"Object",generator:"Object3D.toJSON"});let s={};s.uuid=this.uuid,s.type=this.type,this.name!==""&&(s.name=this.name),this.castShadow===!0&&(s.castShadow=!0),this.receiveShadow===!0&&(s.receiveShadow=!0),this.visible===!1&&(s.visible=!1),this.frustumCulled===!1&&(s.frustumCulled=!1),this.renderOrder!==0&&(s.renderOrder=this.renderOrder),Object.keys(this.userData).length>0&&(s.userData=this.userData),s.layers=this.layers.mask,s.matrix=this.matrix.toArray(),s.up=this.up.toArray(),this.matrixAutoUpdate===!1&&(s.matrixAutoUpdate=!1),this.isInstancedMesh&&(s.type="InstancedMesh",s.count=this.count,s.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(s.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(s.type="BatchedMesh",s.perObjectFrustumCulled=this.perObjectFrustumCulled,s.sortObjects=this.sortObjects,s.drawRanges=this._drawRanges,s.reservedRanges=this._reservedRanges,s.visibility=this._visibility,s.active=this._active,s.bounds=this._bounds.map(o=>({boxInitialized:o.boxInitialized,boxMin:o.box.min.toArray(),boxMax:o.box.max.toArray(),sphereInitialized:o.sphereInitialized,sphereRadius:o.sphere.radius,sphereCenter:o.sphere.center.toArray()})),s.maxInstanceCount=this._maxInstanceCount,s.maxVertexCount=this._maxVertexCount,s.maxIndexCount=this._maxIndexCount,s.geometryInitialized=this._geometryInitialized,s.geometryCount=this._geometryCount,s.matricesTexture=this._matricesTexture.toJSON(t),this._colorsTexture!==null&&(s.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(s.boundingSphere={center:s.boundingSphere.center.toArray(),radius:s.boundingSphere.radius}),this.boundingBox!==null&&(s.boundingBox={min:s.boundingBox.min.toArray(),max:s.boundingBox.max.toArray()}));function r(o,c){return o[c.uuid]===void 0&&(o[c.uuid]=c.toJSON(t)),c.uuid}if(this.isScene)this.background&&(this.background.isColor?s.background=this.background.toJSON():this.background.isTexture&&(s.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(s.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){s.geometry=r(t.geometries,this.geometry);let o=this.geometry.parameters;if(o!==void 0&&o.shapes!==void 0){let c=o.shapes;if(Array.isArray(c))for(let l=0,h=c.length;l<h;l++){let u=c[l];r(t.shapes,u)}else r(t.shapes,c)}}if(this.isSkinnedMesh&&(s.bindMode=this.bindMode,s.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(t.skeletons,this.skeleton),s.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let o=[];for(let c=0,l=this.material.length;c<l;c++)o.push(r(t.materials,this.material[c]));s.material=o}else s.material=r(t.materials,this.material);if(this.children.length>0){s.children=[];for(let o=0;o<this.children.length;o++)s.children.push(this.children[o].toJSON(t).object)}if(this.animations.length>0){s.animations=[];for(let o=0;o<this.animations.length;o++){let c=this.animations[o];s.animations.push(r(t.animations,c))}}if(e){let o=a(t.geometries),c=a(t.materials),l=a(t.textures),h=a(t.images),u=a(t.shapes),f=a(t.skeletons),p=a(t.animations),g=a(t.nodes);o.length>0&&(n.geometries=o),c.length>0&&(n.materials=c),l.length>0&&(n.textures=l),h.length>0&&(n.images=h),u.length>0&&(n.shapes=u),f.length>0&&(n.skeletons=f),p.length>0&&(n.animations=p),g.length>0&&(n.nodes=g)}return n.object=s,n;function a(o){let c=[];for(let l in o){let h=o[l];delete h.metadata,c.push(h)}return c}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let n=0;n<t.children.length;n++){let s=t.children[n];this.add(s.clone())}return this}};Ee.DEFAULT_UP=new L(0,1,0);Ee.DEFAULT_MATRIX_AUTO_UPDATE=!0;Ee.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var Oe=new L,tn=new L,br=new L,en=new L,jn=new L,ti=new L,rc=new L,Er=new L,Tr=new L,wr=new L,Ar=new ae,Cr=new ae,Rr=new ae,Dn=class i{constructor(t=new L,e=new L,n=new L){this.a=t,this.b=e,this.c=n}static getNormal(t,e,n,s){s.subVectors(n,e),Oe.subVectors(t,e),s.cross(Oe);let r=s.lengthSq();return r>0?s.multiplyScalar(1/Math.sqrt(r)):s.set(0,0,0)}static getBarycoord(t,e,n,s,r){Oe.subVectors(s,e),tn.subVectors(n,e),br.subVectors(t,e);let a=Oe.dot(Oe),o=Oe.dot(tn),c=Oe.dot(br),l=tn.dot(tn),h=tn.dot(br),u=a*l-o*o;if(u===0)return r.set(0,0,0),null;let f=1/u,p=(l*c-o*h)*f,g=(a*h-o*c)*f;return r.set(1-p-g,g,p)}static containsPoint(t,e,n,s){return this.getBarycoord(t,e,n,s,en)===null?!1:en.x>=0&&en.y>=0&&en.x+en.y<=1}static getInterpolation(t,e,n,s,r,a,o,c){return this.getBarycoord(t,e,n,s,en)===null?(c.x=0,c.y=0,"z"in c&&(c.z=0),"w"in c&&(c.w=0),null):(c.setScalar(0),c.addScaledVector(r,en.x),c.addScaledVector(a,en.y),c.addScaledVector(o,en.z),c)}static getInterpolatedAttribute(t,e,n,s,r,a){return Ar.setScalar(0),Cr.setScalar(0),Rr.setScalar(0),Ar.fromBufferAttribute(t,e),Cr.fromBufferAttribute(t,n),Rr.fromBufferAttribute(t,s),a.setScalar(0),a.addScaledVector(Ar,r.x),a.addScaledVector(Cr,r.y),a.addScaledVector(Rr,r.z),a}static isFrontFacing(t,e,n,s){return Oe.subVectors(n,e),tn.subVectors(t,e),Oe.cross(tn).dot(s)<0}set(t,e,n){return this.a.copy(t),this.b.copy(e),this.c.copy(n),this}setFromPointsAndIndices(t,e,n,s){return this.a.copy(t[e]),this.b.copy(t[n]),this.c.copy(t[s]),this}setFromAttributeAndIndices(t,e,n,s){return this.a.fromBufferAttribute(t,e),this.b.fromBufferAttribute(t,n),this.c.fromBufferAttribute(t,s),this}clone(){return new this.constructor().copy(this)}copy(t){return this.a.copy(t.a),this.b.copy(t.b),this.c.copy(t.c),this}getArea(){return Oe.subVectors(this.c,this.b),tn.subVectors(this.a,this.b),Oe.cross(tn).length()*.5}getMidpoint(t){return t.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return i.getNormal(this.a,this.b,this.c,t)}getPlane(t){return t.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,e){return i.getBarycoord(t,this.a,this.b,this.c,e)}getInterpolation(t,e,n,s,r){return i.getInterpolation(t,this.a,this.b,this.c,e,n,s,r)}containsPoint(t){return i.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return i.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(t){return t.intersectsTriangle(this)}closestPointToPoint(t,e){let n=this.a,s=this.b,r=this.c,a,o;jn.subVectors(s,n),ti.subVectors(r,n),Er.subVectors(t,n);let c=jn.dot(Er),l=ti.dot(Er);if(c<=0&&l<=0)return e.copy(n);Tr.subVectors(t,s);let h=jn.dot(Tr),u=ti.dot(Tr);if(h>=0&&u<=h)return e.copy(s);let f=c*u-h*l;if(f<=0&&c>=0&&h<=0)return a=c/(c-h),e.copy(n).addScaledVector(jn,a);wr.subVectors(t,r);let p=jn.dot(wr),g=ti.dot(wr);if(g>=0&&p<=g)return e.copy(r);let x=p*l-c*g;if(x<=0&&l>=0&&g<=0)return o=l/(l-g),e.copy(n).addScaledVector(ti,o);let m=h*g-p*u;if(m<=0&&u-h>=0&&p-g>=0)return rc.subVectors(r,s),o=(u-h)/(u-h+(p-g)),e.copy(s).addScaledVector(rc,o);let d=1/(m+x+f);return a=x*d,o=f*d,e.copy(n).addScaledVector(jn,a).addScaledVector(ti,o)}equals(t){return t.a.equals(this.a)&&t.b.equals(this.b)&&t.c.equals(this.c)}},il={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},mn={h:0,s:0,l:0},rs={h:0,s:0,l:0};function Ir(i,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?i+(t-i)*6*e:e<1/2?t:e<2/3?i+(t-i)*6*(2/3-e):i}var Vt=class{constructor(t,e,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,n)}set(t,e,n){if(e===void 0&&n===void 0){let s=t;s&&s.isColor?this.copy(s):typeof s=="number"?this.setHex(s):typeof s=="string"&&this.setStyle(s)}else this.setRGB(t,e,n);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=Se){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,Xt.toWorkingColorSpace(this,e),this}setRGB(t,e,n,s=Xt.workingColorSpace){return this.r=t,this.g=e,this.b=n,Xt.toWorkingColorSpace(this,s),this}setHSL(t,e,n,s=Xt.workingColorSpace){if(t=ch(t,1),e=de(e,0,1),n=de(n,0,1),e===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+e):n+e-n*e,a=2*n-r;this.r=Ir(a,r,t+1/3),this.g=Ir(a,r,t),this.b=Ir(a,r,t-1/3)}return Xt.toWorkingColorSpace(this,s),this}setStyle(t,e=Se){function n(r){r!==void 0&&parseFloat(r)<1&&console.warn("THREE.Color: Alpha component of "+t+" will be ignored.")}let s;if(s=/^(\w+)\(([^\)]*)\)/.exec(t)){let r,a=s[1],o=s[2];switch(a){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,e);if(r=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return n(r[4]),this.setRGB(Math.min(100,parseInt(r[1],10))/100,Math.min(100,parseInt(r[2],10))/100,Math.min(100,parseInt(r[3],10))/100,e);break;case"hsl":case"hsla":if(r=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,e);break;default:console.warn("THREE.Color: Unknown color model "+t)}}else if(s=/^\#([A-Fa-f\d]+)$/.exec(t)){let r=s[1],a=r.length;if(a===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,e);if(a===6)return this.setHex(parseInt(r,16),e);console.warn("THREE.Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=Se){let n=il[t.toLowerCase()];return n!==void 0?this.setHex(n,e):console.warn("THREE.Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=an(t.r),this.g=an(t.g),this.b=an(t.b),this}copyLinearToSRGB(t){return this.r=li(t.r),this.g=li(t.g),this.b=li(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=Se){return Xt.fromWorkingColorSpace(me.copy(this),t),Math.round(de(me.r*255,0,255))*65536+Math.round(de(me.g*255,0,255))*256+Math.round(de(me.b*255,0,255))}getHexString(t=Se){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=Xt.workingColorSpace){Xt.fromWorkingColorSpace(me.copy(this),e);let n=me.r,s=me.g,r=me.b,a=Math.max(n,s,r),o=Math.min(n,s,r),c,l,h=(o+a)/2;if(o===a)c=0,l=0;else{let u=a-o;switch(l=h<=.5?u/(a+o):u/(2-a-o),a){case n:c=(s-r)/u+(s<r?6:0);break;case s:c=(r-n)/u+2;break;case r:c=(n-s)/u+4;break}c/=6}return t.h=c,t.s=l,t.l=h,t}getRGB(t,e=Xt.workingColorSpace){return Xt.fromWorkingColorSpace(me.copy(this),e),t.r=me.r,t.g=me.g,t.b=me.b,t}getStyle(t=Se){Xt.fromWorkingColorSpace(me.copy(this),t);let e=me.r,n=me.g,s=me.b;return t!==Se?`color(${t} ${e.toFixed(3)} ${n.toFixed(3)} ${s.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(n*255)},${Math.round(s*255)})`}offsetHSL(t,e,n){return this.getHSL(mn),this.setHSL(mn.h+t,mn.s+e,mn.l+n)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,n){return this.r=t.r+(e.r-t.r)*n,this.g=t.g+(e.g-t.g)*n,this.b=t.b+(e.b-t.b)*n,this}lerpHSL(t,e){this.getHSL(mn),t.getHSL(rs);let n=fr(mn.h,rs.h,e),s=fr(mn.s,rs.s,e),r=fr(mn.l,rs.l,e);return this.setHSL(n,s,r),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){let e=this.r,n=this.g,s=this.b,r=t.elements;return this.r=r[0]*e+r[3]*n+r[6]*s,this.g=r[1]*e+r[4]*n+r[7]*s,this.b=r[2]*e+r[5]*n+r[8]*s,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},me=new Vt;Vt.NAMES=il;var Sh=0,bn=class extends Mn{static get type(){return"Material"}get type(){return this.constructor.type}set type(t){}constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:Sh++}),this.uuid=Si(),this.name="",this.blending=oi,this.side=qe,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=Wr,this.blendDst=Xr,this.blendEquation=Ln,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new Vt(0,0,0),this.blendAlpha=0,this.depthFunc=ui,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=Ho,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=Xn,this.stencilZFail=Xn,this.stencilZPass=Xn,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(t){this._alphaTest>0!=t>0&&this.version++,this._alphaTest=t}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(t){if(t!==void 0)for(let e in t){let n=t[e];if(n===void 0){console.warn(`THREE.Material: parameter '${e}' has value of undefined.`);continue}let s=this[e];if(s===void 0){console.warn(`THREE.Material: '${e}' is not a property of THREE.${this.type}.`);continue}s&&s.isColor?s.set(n):s&&s.isVector3&&n&&n.isVector3?s.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";e&&(t={textures:{},images:{}});let n={metadata:{version:4.6,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,this.name!==""&&(n.name=this.name),this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&this.emissiveIntensity!==1&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(t).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(t).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(t).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessRange!==void 0&&(n.iridescenceThicknessRange=this.iridescenceThicknessRange),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(t).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(t).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(t).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(t).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(t).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(t).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(t).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(t).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(t).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(t).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(t).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(t).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(t).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(t).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(t).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(t).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(t).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(t).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(t).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(t).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(t).uuid),this.attenuationDistance!==void 0&&this.attenuationDistance!==1/0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.shadowSide!==null&&(n.shadowSide=this.shadowSide),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),this.blending!==oi&&(n.blending=this.blending),this.side!==qe&&(n.side=this.side),this.vertexColors===!0&&(n.vertexColors=!0),this.opacity<1&&(n.opacity=this.opacity),this.transparent===!0&&(n.transparent=!0),this.blendSrc!==Wr&&(n.blendSrc=this.blendSrc),this.blendDst!==Xr&&(n.blendDst=this.blendDst),this.blendEquation!==Ln&&(n.blendEquation=this.blendEquation),this.blendSrcAlpha!==null&&(n.blendSrcAlpha=this.blendSrcAlpha),this.blendDstAlpha!==null&&(n.blendDstAlpha=this.blendDstAlpha),this.blendEquationAlpha!==null&&(n.blendEquationAlpha=this.blendEquationAlpha),this.blendColor&&this.blendColor.isColor&&(n.blendColor=this.blendColor.getHex()),this.blendAlpha!==0&&(n.blendAlpha=this.blendAlpha),this.depthFunc!==ui&&(n.depthFunc=this.depthFunc),this.depthTest===!1&&(n.depthTest=this.depthTest),this.depthWrite===!1&&(n.depthWrite=this.depthWrite),this.colorWrite===!1&&(n.colorWrite=this.colorWrite),this.stencilWriteMask!==255&&(n.stencilWriteMask=this.stencilWriteMask),this.stencilFunc!==Ho&&(n.stencilFunc=this.stencilFunc),this.stencilRef!==0&&(n.stencilRef=this.stencilRef),this.stencilFuncMask!==255&&(n.stencilFuncMask=this.stencilFuncMask),this.stencilFail!==Xn&&(n.stencilFail=this.stencilFail),this.stencilZFail!==Xn&&(n.stencilZFail=this.stencilZFail),this.stencilZPass!==Xn&&(n.stencilZPass=this.stencilZPass),this.stencilWrite===!0&&(n.stencilWrite=this.stencilWrite),this.rotation!==void 0&&this.rotation!==0&&(n.rotation=this.rotation),this.polygonOffset===!0&&(n.polygonOffset=!0),this.polygonOffsetFactor!==0&&(n.polygonOffsetFactor=this.polygonOffsetFactor),this.polygonOffsetUnits!==0&&(n.polygonOffsetUnits=this.polygonOffsetUnits),this.linewidth!==void 0&&this.linewidth!==1&&(n.linewidth=this.linewidth),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.dithering===!0&&(n.dithering=!0),this.alphaTest>0&&(n.alphaTest=this.alphaTest),this.alphaHash===!0&&(n.alphaHash=!0),this.alphaToCoverage===!0&&(n.alphaToCoverage=!0),this.premultipliedAlpha===!0&&(n.premultipliedAlpha=!0),this.forceSinglePass===!0&&(n.forceSinglePass=!0),this.wireframe===!0&&(n.wireframe=!0),this.wireframeLinewidth>1&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!=="round"&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!=="round"&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading===!0&&(n.flatShading=!0),this.visible===!1&&(n.visible=!1),this.toneMapped===!1&&(n.toneMapped=!1),this.fog===!1&&(n.fog=!1),Object.keys(this.userData).length>0&&(n.userData=this.userData);function s(r){let a=[];for(let o in r){let c=r[o];delete c.metadata,a.push(c)}return a}if(e){let r=s(t.textures),a=s(t.images);r.length>0&&(n.textures=r),a.length>0&&(n.images=a)}return n}clone(){return new this.constructor().copy(this)}copy(t){this.name=t.name,this.blending=t.blending,this.side=t.side,this.vertexColors=t.vertexColors,this.opacity=t.opacity,this.transparent=t.transparent,this.blendSrc=t.blendSrc,this.blendDst=t.blendDst,this.blendEquation=t.blendEquation,this.blendSrcAlpha=t.blendSrcAlpha,this.blendDstAlpha=t.blendDstAlpha,this.blendEquationAlpha=t.blendEquationAlpha,this.blendColor.copy(t.blendColor),this.blendAlpha=t.blendAlpha,this.depthFunc=t.depthFunc,this.depthTest=t.depthTest,this.depthWrite=t.depthWrite,this.stencilWriteMask=t.stencilWriteMask,this.stencilFunc=t.stencilFunc,this.stencilRef=t.stencilRef,this.stencilFuncMask=t.stencilFuncMask,this.stencilFail=t.stencilFail,this.stencilZFail=t.stencilZFail,this.stencilZPass=t.stencilZPass,this.stencilWrite=t.stencilWrite;let e=t.clippingPlanes,n=null;if(e!==null){let s=e.length;n=new Array(s);for(let r=0;r!==s;++r)n[r]=e[r].clone()}return this.clippingPlanes=n,this.clipIntersection=t.clipIntersection,this.clipShadows=t.clipShadows,this.shadowSide=t.shadowSide,this.colorWrite=t.colorWrite,this.precision=t.precision,this.polygonOffset=t.polygonOffset,this.polygonOffsetFactor=t.polygonOffsetFactor,this.polygonOffsetUnits=t.polygonOffsetUnits,this.dithering=t.dithering,this.alphaTest=t.alphaTest,this.alphaHash=t.alphaHash,this.alphaToCoverage=t.alphaToCoverage,this.premultipliedAlpha=t.premultipliedAlpha,this.forceSinglePass=t.forceSinglePass,this.visible=t.visible,this.toneMapped=t.toneMapped,this.userData=JSON.parse(JSON.stringify(t.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(t){t===!0&&this.version++}onBuild(){console.warn("Material: onBuild() has been removed.")}},gi=class extends bn{static get type(){return"MeshBasicMaterial"}constructor(t){super(),this.isMeshBasicMaterial=!0,this.color=new Vt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Ye,this.combine=Hc,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.fog=t.fog,this}};var ce=new L,as=new rt,be=class{constructor(t,e,n=!1){if(Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=n,this.usage=Go,this.updateRanges=[],this.gpuType=sn,this.version=0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this}copyAt(t,e,n){t*=this.itemSize,n*=e.itemSize;for(let s=0,r=this.itemSize;s<r;s++)this.array[t+s]=e.array[n+s];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,n=this.count;e<n;e++)as.fromBufferAttribute(this,e),as.applyMatrix3(t),this.setXY(e,as.x,as.y);else if(this.itemSize===3)for(let e=0,n=this.count;e<n;e++)ce.fromBufferAttribute(this,e),ce.applyMatrix3(t),this.setXYZ(e,ce.x,ce.y,ce.z);return this}applyMatrix4(t){for(let e=0,n=this.count;e<n;e++)ce.fromBufferAttribute(this,e),ce.applyMatrix4(t),this.setXYZ(e,ce.x,ce.y,ce.z);return this}applyNormalMatrix(t){for(let e=0,n=this.count;e<n;e++)ce.fromBufferAttribute(this,e),ce.applyNormalMatrix(t),this.setXYZ(e,ce.x,ce.y,ce.z);return this}transformDirection(t){for(let e=0,n=this.count;e<n;e++)ce.fromBufferAttribute(this,e),ce.transformDirection(t),this.setXYZ(e,ce.x,ce.y,ce.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let n=this.array[t*this.itemSize+e];return this.normalized&&(n=wi(n,this.array)),n}setComponent(t,e,n){return this.normalized&&(n=Me(n,this.array)),this.array[t*this.itemSize+e]=n,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=wi(e,this.array)),e}setX(t,e){return this.normalized&&(e=Me(e,this.array)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=wi(e,this.array)),e}setY(t,e){return this.normalized&&(e=Me(e,this.array)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=wi(e,this.array)),e}setZ(t,e){return this.normalized&&(e=Me(e,this.array)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=wi(e,this.array)),e}setW(t,e){return this.normalized&&(e=Me(e,this.array)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,n){return t*=this.itemSize,this.normalized&&(e=Me(e,this.array),n=Me(n,this.array)),this.array[t+0]=e,this.array[t+1]=n,this}setXYZ(t,e,n,s){return t*=this.itemSize,this.normalized&&(e=Me(e,this.array),n=Me(n,this.array),s=Me(s,this.array)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=s,this}setXYZW(t,e,n,s,r){return t*=this.itemSize,this.normalized&&(e=Me(e,this.array),n=Me(n,this.array),s=Me(s,this.array),r=Me(r,this.array)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=s,this.array[t+3]=r,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return this.name!==""&&(t.name=this.name),this.usage!==Go&&(t.usage=this.usage),t}};var Ds=class extends be{constructor(t,e,n){super(new Uint16Array(t),e,n)}};var Us=class extends be{constructor(t,e,n){super(new Uint32Array(t),e,n)}};var te=class extends be{constructor(t,e,n){super(new Float32Array(t),e,n)}},bh=0,Pe=new oe,Pr=new Ee,ei=new L,Ae=new Bn,Ii=new Bn,ue=new L,ve=class i extends Mn{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:bh++}),this.uuid=Si(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={}}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(nl(t)?Us:Ds)(t,1):this.index=t,this}setIndirect(t){return this.indirect=t,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,n=0){this.groups.push({start:t,count:e,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){let e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let r=new Bt().getNormalMatrix(t);n.applyNormalMatrix(r),n.needsUpdate=!0}let s=this.attributes.tangent;return s!==void 0&&(s.transformDirection(t),s.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}applyQuaternion(t){return Pe.makeRotationFromQuaternion(t),this.applyMatrix4(Pe),this}rotateX(t){return Pe.makeRotationX(t),this.applyMatrix4(Pe),this}rotateY(t){return Pe.makeRotationY(t),this.applyMatrix4(Pe),this}rotateZ(t){return Pe.makeRotationZ(t),this.applyMatrix4(Pe),this}translate(t,e,n){return Pe.makeTranslation(t,e,n),this.applyMatrix4(Pe),this}scale(t,e,n){return Pe.makeScale(t,e,n),this.applyMatrix4(Pe),this}lookAt(t){return Pr.lookAt(t),Pr.updateMatrix(),this.applyMatrix4(Pr.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(ei).negate(),this.translate(ei.x,ei.y,ei.z),this}setFromPoints(t){let e=this.getAttribute("position");if(e===void 0){let n=[];for(let s=0,r=t.length;s<r;s++){let a=t[s];n.push(a.x,a.y,a.z||0)}this.setAttribute("position",new te(n,3))}else{for(let n=0,s=e.count;n<s;n++){let r=t[n];e.setXYZ(n,r.x,r.y,r.z||0)}t.length>e.count&&console.warn("THREE.BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new Bn);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new L(-1/0,-1/0,-1/0),new L(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let n=0,s=e.length;n<s;n++){let r=e[n];Ae.setFromBufferAttribute(r),this.morphTargetsRelative?(ue.addVectors(this.boundingBox.min,Ae.min),this.boundingBox.expandByPoint(ue),ue.addVectors(this.boundingBox.max,Ae.max),this.boundingBox.expandByPoint(ue)):(this.boundingBox.expandByPoint(Ae.min),this.boundingBox.expandByPoint(Ae.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&console.error('THREE.BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new zi);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new L,1/0);return}if(t){let n=this.boundingSphere.center;if(Ae.setFromBufferAttribute(t),e)for(let r=0,a=e.length;r<a;r++){let o=e[r];Ii.setFromBufferAttribute(o),this.morphTargetsRelative?(ue.addVectors(Ae.min,Ii.min),Ae.expandByPoint(ue),ue.addVectors(Ae.max,Ii.max),Ae.expandByPoint(ue)):(Ae.expandByPoint(Ii.min),Ae.expandByPoint(Ii.max))}Ae.getCenter(n);let s=0;for(let r=0,a=t.count;r<a;r++)ue.fromBufferAttribute(t,r),s=Math.max(s,n.distanceToSquared(ue));if(e)for(let r=0,a=e.length;r<a;r++){let o=e[r],c=this.morphTargetsRelative;for(let l=0,h=o.count;l<h;l++)ue.fromBufferAttribute(o,l),c&&(ei.fromBufferAttribute(t,l),ue.add(ei)),s=Math.max(s,n.distanceToSquared(ue))}this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&console.error('THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){console.error("THREE.BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let n=e.position,s=e.normal,r=e.uv;this.hasAttribute("tangent")===!1&&this.setAttribute("tangent",new be(new Float32Array(4*n.count),4));let a=this.getAttribute("tangent"),o=[],c=[];for(let P=0;P<n.count;P++)o[P]=new L,c[P]=new L;let l=new L,h=new L,u=new L,f=new rt,p=new rt,g=new rt,x=new L,m=new L;function d(P,S,y){l.fromBufferAttribute(n,P),h.fromBufferAttribute(n,S),u.fromBufferAttribute(n,y),f.fromBufferAttribute(r,P),p.fromBufferAttribute(r,S),g.fromBufferAttribute(r,y),h.sub(l),u.sub(l),p.sub(f),g.sub(f);let C=1/(p.x*g.y-g.x*p.y);isFinite(C)&&(x.copy(h).multiplyScalar(g.y).addScaledVector(u,-p.y).multiplyScalar(C),m.copy(u).multiplyScalar(p.x).addScaledVector(h,-g.x).multiplyScalar(C),o[P].add(x),o[S].add(x),o[y].add(x),c[P].add(m),c[S].add(m),c[y].add(m))}let T=this.groups;T.length===0&&(T=[{start:0,count:t.count}]);for(let P=0,S=T.length;P<S;++P){let y=T[P],C=y.start,H=y.count;for(let O=C,k=C+H;O<k;O+=3)d(t.getX(O+0),t.getX(O+1),t.getX(O+2))}let b=new L,v=new L,N=new L,A=new L;function R(P){N.fromBufferAttribute(s,P),A.copy(N);let S=o[P];b.copy(S),b.sub(N.multiplyScalar(N.dot(S))).normalize(),v.crossVectors(A,S);let C=v.dot(c[P])<0?-1:1;a.setXYZW(P,b.x,b.y,b.z,C)}for(let P=0,S=T.length;P<S;++P){let y=T[P],C=y.start,H=y.count;for(let O=C,k=C+H;O<k;O+=3)R(t.getX(O+0)),R(t.getX(O+1)),R(t.getX(O+2))}}computeVertexNormals(){let t=this.index,e=this.getAttribute("position");if(e!==void 0){let n=this.getAttribute("normal");if(n===void 0)n=new be(new Float32Array(e.count*3),3),this.setAttribute("normal",n);else for(let f=0,p=n.count;f<p;f++)n.setXYZ(f,0,0,0);let s=new L,r=new L,a=new L,o=new L,c=new L,l=new L,h=new L,u=new L;if(t)for(let f=0,p=t.count;f<p;f+=3){let g=t.getX(f+0),x=t.getX(f+1),m=t.getX(f+2);s.fromBufferAttribute(e,g),r.fromBufferAttribute(e,x),a.fromBufferAttribute(e,m),h.subVectors(a,r),u.subVectors(s,r),h.cross(u),o.fromBufferAttribute(n,g),c.fromBufferAttribute(n,x),l.fromBufferAttribute(n,m),o.add(h),c.add(h),l.add(h),n.setXYZ(g,o.x,o.y,o.z),n.setXYZ(x,c.x,c.y,c.z),n.setXYZ(m,l.x,l.y,l.z)}else for(let f=0,p=e.count;f<p;f+=3)s.fromBufferAttribute(e,f+0),r.fromBufferAttribute(e,f+1),a.fromBufferAttribute(e,f+2),h.subVectors(a,r),u.subVectors(s,r),h.cross(u),n.setXYZ(f+0,h.x,h.y,h.z),n.setXYZ(f+1,h.x,h.y,h.z),n.setXYZ(f+2,h.x,h.y,h.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let t=this.attributes.normal;for(let e=0,n=t.count;e<n;e++)ue.fromBufferAttribute(t,e),ue.normalize(),t.setXYZ(e,ue.x,ue.y,ue.z)}toNonIndexed(){function t(o,c){let l=o.array,h=o.itemSize,u=o.normalized,f=new l.constructor(c.length*h),p=0,g=0;for(let x=0,m=c.length;x<m;x++){o.isInterleavedBufferAttribute?p=c[x]*o.data.stride+o.offset:p=c[x]*h;for(let d=0;d<h;d++)f[g++]=l[p++]}return new be(f,h,u)}if(this.index===null)return console.warn("THREE.BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let e=new i,n=this.index.array,s=this.attributes;for(let o in s){let c=s[o],l=t(c,n);e.setAttribute(o,l)}let r=this.morphAttributes;for(let o in r){let c=[],l=r[o];for(let h=0,u=l.length;h<u;h++){let f=l[h],p=t(f,n);c.push(p)}e.morphAttributes[o]=c}e.morphTargetsRelative=this.morphTargetsRelative;let a=this.groups;for(let o=0,c=a.length;o<c;o++){let l=a[o];e.addGroup(l.start,l.count,l.materialIndex)}return e}toJSON(){let t={metadata:{version:4.6,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.type,this.name!==""&&(t.name=this.name),Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0){let c=this.parameters;for(let l in c)c[l]!==void 0&&(t[l]=c[l]);return t}t.data={attributes:{}};let e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});let n=this.attributes;for(let c in n){let l=n[c];t.data.attributes[c]=l.toJSON(t.data)}let s={},r=!1;for(let c in this.morphAttributes){let l=this.morphAttributes[c],h=[];for(let u=0,f=l.length;u<f;u++){let p=l[u];h.push(p.toJSON(t.data))}h.length>0&&(s[c]=h,r=!0)}r&&(t.data.morphAttributes=s,t.data.morphTargetsRelative=this.morphTargetsRelative);let a=this.groups;a.length>0&&(t.data.groups=JSON.parse(JSON.stringify(a)));let o=this.boundingSphere;return o!==null&&(t.data.boundingSphere={center:o.center.toArray(),radius:o.radius}),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let e={};this.name=t.name;let n=t.index;n!==null&&this.setIndex(n.clone(e));let s=t.attributes;for(let l in s){let h=s[l];this.setAttribute(l,h.clone(e))}let r=t.morphAttributes;for(let l in r){let h=[],u=r[l];for(let f=0,p=u.length;f<p;f++)h.push(u[f].clone(e));this.morphAttributes[l]=h}this.morphTargetsRelative=t.morphTargetsRelative;let a=t.groups;for(let l=0,h=a.length;l<h;l++){let u=a[l];this.addGroup(u.start,u.count,u.materialIndex)}let o=t.boundingBox;o!==null&&(this.boundingBox=o.clone());let c=t.boundingSphere;return c!==null&&(this.boundingSphere=c.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this}dispose(){this.dispatchEvent({type:"dispose"})}},ac=new oe,An=new Da,os=new zi,oc=new L,cs=new L,ls=new L,hs=new L,Lr=new L,us=new L,cc=new L,ds=new L,Ce=class extends Ee{constructor(t=new ve,e=new gi){super(),this.isMesh=!0,this.type="Mesh",this.geometry=t,this.material=e,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),t.morphTargetInfluences!==void 0&&(this.morphTargetInfluences=t.morphTargetInfluences.slice()),t.morphTargetDictionary!==void 0&&(this.morphTargetDictionary=Object.assign({},t.morphTargetDictionary)),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}updateMorphTargets(){let e=this.geometry.morphAttributes,n=Object.keys(e);if(n.length>0){let s=e[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=s.length;r<a;r++){let o=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=r}}}}getVertexPosition(t,e){let n=this.geometry,s=n.attributes.position,r=n.morphAttributes.position,a=n.morphTargetsRelative;e.fromBufferAttribute(s,t);let o=this.morphTargetInfluences;if(r&&o){us.set(0,0,0);for(let c=0,l=r.length;c<l;c++){let h=o[c],u=r[c];h!==0&&(Lr.fromBufferAttribute(u,t),a?us.addScaledVector(Lr,h):us.addScaledVector(Lr.sub(e),h))}e.add(us)}return e}raycast(t,e){let n=this.geometry,s=this.material,r=this.matrixWorld;s!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),os.copy(n.boundingSphere),os.applyMatrix4(r),An.copy(t.ray).recast(t.near),!(os.containsPoint(An.origin)===!1&&(An.intersectSphere(os,oc)===null||An.origin.distanceToSquared(oc)>(t.far-t.near)**2))&&(ac.copy(r).invert(),An.copy(t.ray).applyMatrix4(ac),!(n.boundingBox!==null&&An.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(t,e,An)))}_computeIntersections(t,e,n){let s,r=this.geometry,a=this.material,o=r.index,c=r.attributes.position,l=r.attributes.uv,h=r.attributes.uv1,u=r.attributes.normal,f=r.groups,p=r.drawRange;if(o!==null)if(Array.isArray(a))for(let g=0,x=f.length;g<x;g++){let m=f[g],d=a[m.materialIndex],T=Math.max(m.start,p.start),b=Math.min(o.count,Math.min(m.start+m.count,p.start+p.count));for(let v=T,N=b;v<N;v+=3){let A=o.getX(v),R=o.getX(v+1),P=o.getX(v+2);s=fs(this,d,t,n,l,h,u,A,R,P),s&&(s.faceIndex=Math.floor(v/3),s.face.materialIndex=m.materialIndex,e.push(s))}}else{let g=Math.max(0,p.start),x=Math.min(o.count,p.start+p.count);for(let m=g,d=x;m<d;m+=3){let T=o.getX(m),b=o.getX(m+1),v=o.getX(m+2);s=fs(this,a,t,n,l,h,u,T,b,v),s&&(s.faceIndex=Math.floor(m/3),e.push(s))}}else if(c!==void 0)if(Array.isArray(a))for(let g=0,x=f.length;g<x;g++){let m=f[g],d=a[m.materialIndex],T=Math.max(m.start,p.start),b=Math.min(c.count,Math.min(m.start+m.count,p.start+p.count));for(let v=T,N=b;v<N;v+=3){let A=v,R=v+1,P=v+2;s=fs(this,d,t,n,l,h,u,A,R,P),s&&(s.faceIndex=Math.floor(v/3),s.face.materialIndex=m.materialIndex,e.push(s))}}else{let g=Math.max(0,p.start),x=Math.min(c.count,p.start+p.count);for(let m=g,d=x;m<d;m+=3){let T=m,b=m+1,v=m+2;s=fs(this,a,t,n,l,h,u,T,b,v),s&&(s.faceIndex=Math.floor(m/3),e.push(s))}}}};function Eh(i,t,e,n,s,r,a,o){let c;if(t.side===ge?c=n.intersectTriangle(a,r,s,!0,o):c=n.intersectTriangle(s,r,a,t.side===qe,o),c===null)return null;ds.copy(o),ds.applyMatrix4(i.matrixWorld);let l=e.ray.origin.distanceTo(ds);return l<e.near||l>e.far?null:{distance:l,point:ds.clone(),object:i}}function fs(i,t,e,n,s,r,a,o,c,l){i.getVertexPosition(o,cs),i.getVertexPosition(c,ls),i.getVertexPosition(l,hs);let h=Eh(i,t,e,n,cs,ls,hs,cc);if(h){let u=new L;Dn.getBarycoord(cc,cs,ls,hs,u),s&&(h.uv=Dn.getInterpolatedAttribute(s,o,c,l,u,new rt)),r&&(h.uv1=Dn.getInterpolatedAttribute(r,o,c,l,u,new rt)),a&&(h.normal=Dn.getInterpolatedAttribute(a,o,c,l,u,new L),h.normal.dot(n.direction)>0&&h.normal.multiplyScalar(-1));let f={a:o,b:c,c:l,normal:new L,materialIndex:0};Dn.getNormal(cs,ls,hs,f.normal),h.face=f,h.barycoord=u}return h}var zn=class i extends ve{constructor(t=1,e=1,n=1,s=1,r=1,a=1){super(),this.type="BoxGeometry",this.parameters={width:t,height:e,depth:n,widthSegments:s,heightSegments:r,depthSegments:a};let o=this;s=Math.floor(s),r=Math.floor(r),a=Math.floor(a);let c=[],l=[],h=[],u=[],f=0,p=0;g("z","y","x",-1,-1,n,e,t,a,r,0),g("z","y","x",1,-1,n,e,-t,a,r,1),g("x","z","y",1,1,t,n,e,s,a,2),g("x","z","y",1,-1,t,n,-e,s,a,3),g("x","y","z",1,-1,t,e,n,s,r,4),g("x","y","z",-1,-1,t,e,-n,s,r,5),this.setIndex(c),this.setAttribute("position",new te(l,3)),this.setAttribute("normal",new te(h,3)),this.setAttribute("uv",new te(u,2));function g(x,m,d,T,b,v,N,A,R,P,S){let y=v/R,C=N/P,H=v/2,O=N/2,k=A/2,Z=R+1,V=P+1,tt=0,G=0,ot=new L;for(let pt=0;pt<V;pt++){let yt=pt*C-O;for(let Nt=0;Nt<Z;Nt++){let Yt=Nt*y-H;ot[x]=Yt*T,ot[m]=yt*b,ot[d]=k,l.push(ot.x,ot.y,ot.z),ot[x]=0,ot[m]=0,ot[d]=A>0?1:-1,h.push(ot.x,ot.y,ot.z),u.push(Nt/R),u.push(1-pt/P),tt+=1}}for(let pt=0;pt<P;pt++)for(let yt=0;yt<R;yt++){let Nt=f+yt+Z*pt,Yt=f+yt+Z*(pt+1),Y=f+(yt+1)+Z*(pt+1),nt=f+(yt+1)+Z*pt;c.push(Nt,Yt,nt),c.push(Yt,Y,nt),G+=6}o.addGroup(p,G,S),p+=G,f+=tt}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}};function _i(i){let t={};for(let e in i){t[e]={};for(let n in i[e]){let s=i[e][n];s&&(s.isColor||s.isMatrix3||s.isMatrix4||s.isVector2||s.isVector3||s.isVector4||s.isTexture||s.isQuaternion)?s.isRenderTargetTexture?(console.warn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][n]=null):t[e][n]=s.clone():Array.isArray(s)?t[e][n]=s.slice():t[e][n]=s}}return t}function _e(i){let t={};for(let e=0;e<i.length;e++){let n=_i(i[e]);for(let s in n)t[s]=n[s]}return t}function Th(i){let t=[];for(let e=0;e<i.length;e++)t.push(i[e].clone());return t}function sl(i){let t=i.getRenderTarget();return t===null?i.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:Xt.workingColorSpace}var wh={clone:_i,merge:_e},Ah=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,Ch=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,Ze=class extends bn{static get type(){return"ShaderMaterial"}constructor(t){super(),this.isShaderMaterial=!0,this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=Ah,this.fragmentShader=Ch,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,t!==void 0&&this.setValues(t)}copy(t){return super.copy(t),this.fragmentShader=t.fragmentShader,this.vertexShader=t.vertexShader,this.uniforms=_i(t.uniforms),this.uniformsGroups=Th(t.uniformsGroups),this.defines=Object.assign({},t.defines),this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.fog=t.fog,this.lights=t.lights,this.clipping=t.clipping,this.extensions=Object.assign({},t.extensions),this.glslVersion=t.glslVersion,this}toJSON(t){let e=super.toJSON(t);e.glslVersion=this.glslVersion,e.uniforms={};for(let s in this.uniforms){let a=this.uniforms[s].value;a&&a.isTexture?e.uniforms[s]={type:"t",value:a.toJSON(t).uuid}:a&&a.isColor?e.uniforms[s]={type:"c",value:a.getHex()}:a&&a.isVector2?e.uniforms[s]={type:"v2",value:a.toArray()}:a&&a.isVector3?e.uniforms[s]={type:"v3",value:a.toArray()}:a&&a.isVector4?e.uniforms[s]={type:"v4",value:a.toArray()}:a&&a.isMatrix3?e.uniforms[s]={type:"m3",value:a.toArray()}:a&&a.isMatrix4?e.uniforms[s]={type:"m4",value:a.toArray()}:e.uniforms[s]={value:a}}Object.keys(this.defines).length>0&&(e.defines=this.defines),e.vertexShader=this.vertexShader,e.fragmentShader=this.fragmentShader,e.lights=this.lights,e.clipping=this.clipping;let n={};for(let s in this.extensions)this.extensions[s]===!0&&(n[s]=!0);return Object.keys(n).length>0&&(e.extensions=n),e}},Ns=class extends Ee{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new oe,this.projectionMatrix=new oe,this.projectionMatrixInverse=new oe,this.coordinateSystem=rn}copy(t,e){return super.copy(t,e),this.matrixWorldInverse.copy(t.matrixWorldInverse),this.projectionMatrix.copy(t.projectionMatrix),this.projectionMatrixInverse.copy(t.projectionMatrixInverse),this.coordinateSystem=t.coordinateSystem,this}getWorldDirection(t){return super.getWorldDirection(t).negate()}updateMatrixWorld(t){super.updateMatrixWorld(t),this.matrixWorldInverse.copy(this.matrixWorld).invert()}updateWorldMatrix(t,e){super.updateWorldMatrix(t,e),this.matrixWorldInverse.copy(this.matrixWorld).invert()}clone(){return new this.constructor().copy(this)}},gn=new L,lc=new rt,hc=new rt,xe=class extends Ns{constructor(t=50,e=1,n=.1,s=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=t,this.zoom=1,this.near=n,this.far=s,this.focus=10,this.aspect=e,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.fov=t.fov,this.zoom=t.zoom,this.near=t.near,this.far=t.far,this.focus=t.focus,this.aspect=t.aspect,this.view=t.view===null?null:Object.assign({},t.view),this.filmGauge=t.filmGauge,this.filmOffset=t.filmOffset,this}setFocalLength(t){let e=.5*this.getFilmHeight()/t;this.fov=Ra*2*Math.atan(e),this.updateProjectionMatrix()}getFocalLength(){let t=Math.tan(dr*.5*this.fov);return .5*this.getFilmHeight()/t}getEffectiveFOV(){return Ra*2*Math.atan(Math.tan(dr*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(t,e,n){gn.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),e.set(gn.x,gn.y).multiplyScalar(-t/gn.z),gn.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(gn.x,gn.y).multiplyScalar(-t/gn.z)}getViewSize(t,e){return this.getViewBounds(t,lc,hc),e.subVectors(hc,lc)}setViewOffset(t,e,n,s,r,a){this.aspect=t/e,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let t=this.near,e=t*Math.tan(dr*.5*this.fov)/this.zoom,n=2*e,s=this.aspect*n,r=-.5*s,a=this.view;if(this.view!==null&&this.view.enabled){let c=a.fullWidth,l=a.fullHeight;r+=a.offsetX*s/c,e-=a.offsetY*n/l,s*=a.width/c,n*=a.height/l}let o=this.filmOffset;o!==0&&(r+=t*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+s,e,e-n,t,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){let e=super.toJSON(t);return e.object.fov=this.fov,e.object.zoom=this.zoom,e.object.near=this.near,e.object.far=this.far,e.object.focus=this.focus,e.object.aspect=this.aspect,this.view!==null&&(e.object.view=Object.assign({},this.view)),e.object.filmGauge=this.filmGauge,e.object.filmOffset=this.filmOffset,e}},ni=-90,ii=1,Ua=class extends Ee{constructor(t,e,n){super(),this.type="CubeCamera",this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let s=new xe(ni,ii,t,e);s.layers=this.layers,this.add(s);let r=new xe(ni,ii,t,e);r.layers=this.layers,this.add(r);let a=new xe(ni,ii,t,e);a.layers=this.layers,this.add(a);let o=new xe(ni,ii,t,e);o.layers=this.layers,this.add(o);let c=new xe(ni,ii,t,e);c.layers=this.layers,this.add(c);let l=new xe(ni,ii,t,e);l.layers=this.layers,this.add(l)}updateCoordinateSystem(){let t=this.coordinateSystem,e=this.children.concat(),[n,s,r,a,o,c]=e;for(let l of e)this.remove(l);if(t===rn)n.up.set(0,1,0),n.lookAt(1,0,0),s.up.set(0,1,0),s.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),c.up.set(0,1,0),c.lookAt(0,0,-1);else if(t===Cs)n.up.set(0,-1,0),n.lookAt(-1,0,0),s.up.set(0,-1,0),s.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),c.up.set(0,-1,0),c.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+t);for(let l of e)this.add(l),l.updateMatrixWorld()}update(t,e){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:s}=this;this.coordinateSystem!==t.coordinateSystem&&(this.coordinateSystem=t.coordinateSystem,this.updateCoordinateSystem());let[r,a,o,c,l,h]=this.children,u=t.getRenderTarget(),f=t.getActiveCubeFace(),p=t.getActiveMipmapLevel(),g=t.xr.enabled;t.xr.enabled=!1;let x=n.texture.generateMipmaps;n.texture.generateMipmaps=!1,t.setRenderTarget(n,0,s),t.render(e,r),t.setRenderTarget(n,1,s),t.render(e,a),t.setRenderTarget(n,2,s),t.render(e,o),t.setRenderTarget(n,3,s),t.render(e,c),t.setRenderTarget(n,4,s),t.render(e,l),n.texture.generateMipmaps=x,t.setRenderTarget(n,5,s),t.render(e,h),t.setRenderTarget(u,f,p),t.xr.enabled=g,n.texture.needsPMREMUpdate=!0}},Fs=class extends Re{constructor(t,e,n,s,r,a,o,c,l,h){t=t!==void 0?t:[],e=e!==void 0?e:di,super(t,e,n,s,r,a,o,c,l,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(t){this.image=t}},Na=class extends cn{constructor(t=1,e={}){super(t,t,e),this.isWebGLCubeRenderTarget=!0;let n={width:t,height:t,depth:1},s=[n,n,n,n,n,n];this.texture=new Fs(s,e.mapping,e.wrapS,e.wrapT,e.magFilter,e.minFilter,e.format,e.type,e.anisotropy,e.colorSpace),this.texture.isRenderTargetTexture=!0,this.texture.generateMipmaps=e.generateMipmaps!==void 0?e.generateMipmaps:!1,this.texture.minFilter=e.minFilter!==void 0?e.minFilter:Xe}fromEquirectangularTexture(t,e){this.texture.type=e.type,this.texture.colorSpace=e.colorSpace,this.texture.generateMipmaps=e.generateMipmaps,this.texture.minFilter=e.minFilter,this.texture.magFilter=e.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},s=new zn(5,5,5),r=new Ze({name:"CubemapFromEquirect",uniforms:_i(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:ge,blending:vn});r.uniforms.tEquirect.value=e;let a=new Ce(s,r),o=e.minFilter;return e.minFilter===Fn&&(e.minFilter=Xe),new Ua(1,10,this).update(t,a),e.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(t,e,n,s){let r=t.getRenderTarget();for(let a=0;a<6;a++)t.setRenderTarget(this,a),t.clear(e,n,s);t.setRenderTarget(r)}},Dr=new L,Rh=new L,Ih=new Bt,nn=class{constructor(t=new L(1,0,0),e=0){this.isPlane=!0,this.normal=t,this.constant=e}set(t,e){return this.normal.copy(t),this.constant=e,this}setComponents(t,e,n,s){return this.normal.set(t,e,n),this.constant=s,this}setFromNormalAndCoplanarPoint(t,e){return this.normal.copy(t),this.constant=-e.dot(this.normal),this}setFromCoplanarPoints(t,e,n){let s=Dr.subVectors(n,e).cross(Rh.subVectors(t,e)).normalize();return this.setFromNormalAndCoplanarPoint(s,t),this}copy(t){return this.normal.copy(t.normal),this.constant=t.constant,this}normalize(){let t=1/this.normal.length();return this.normal.multiplyScalar(t),this.constant*=t,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(t){return this.normal.dot(t)+this.constant}distanceToSphere(t){return this.distanceToPoint(t.center)-t.radius}projectPoint(t,e){return e.copy(t).addScaledVector(this.normal,-this.distanceToPoint(t))}intersectLine(t,e){let n=t.delta(Dr),s=this.normal.dot(n);if(s===0)return this.distanceToPoint(t.start)===0?e.copy(t.start):null;let r=-(t.start.dot(this.normal)+this.constant)/s;return r<0||r>1?null:e.copy(t.start).addScaledVector(n,r)}intersectsLine(t){let e=this.distanceToPoint(t.start),n=this.distanceToPoint(t.end);return e<0&&n>0||n<0&&e>0}intersectsBox(t){return t.intersectsPlane(this)}intersectsSphere(t){return t.intersectsPlane(this)}coplanarPoint(t){return t.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(t,e){let n=e||Ih.getNormalMatrix(t),s=this.coplanarPoint(Dr).applyMatrix4(t),r=this.normal.applyMatrix3(n).normalize();return this.constant=-s.dot(r),this}translate(t){return this.constant-=t.dot(this.normal),this}equals(t){return t.normal.equals(this.normal)&&t.constant===this.constant}clone(){return new this.constructor().copy(this)}},Cn=new zi,ps=new L,ki=class{constructor(t=new nn,e=new nn,n=new nn,s=new nn,r=new nn,a=new nn){this.planes=[t,e,n,s,r,a]}set(t,e,n,s,r,a){let o=this.planes;return o[0].copy(t),o[1].copy(e),o[2].copy(n),o[3].copy(s),o[4].copy(r),o[5].copy(a),this}copy(t){let e=this.planes;for(let n=0;n<6;n++)e[n].copy(t.planes[n]);return this}setFromProjectionMatrix(t,e=rn){let n=this.planes,s=t.elements,r=s[0],a=s[1],o=s[2],c=s[3],l=s[4],h=s[5],u=s[6],f=s[7],p=s[8],g=s[9],x=s[10],m=s[11],d=s[12],T=s[13],b=s[14],v=s[15];if(n[0].setComponents(c-r,f-l,m-p,v-d).normalize(),n[1].setComponents(c+r,f+l,m+p,v+d).normalize(),n[2].setComponents(c+a,f+h,m+g,v+T).normalize(),n[3].setComponents(c-a,f-h,m-g,v-T).normalize(),n[4].setComponents(c-o,f-u,m-x,v-b).normalize(),e===rn)n[5].setComponents(c+o,f+u,m+x,v+b).normalize();else if(e===Cs)n[5].setComponents(o,u,x,b).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+e);return this}intersectsObject(t){if(t.boundingSphere!==void 0)t.boundingSphere===null&&t.computeBoundingSphere(),Cn.copy(t.boundingSphere).applyMatrix4(t.matrixWorld);else{let e=t.geometry;e.boundingSphere===null&&e.computeBoundingSphere(),Cn.copy(e.boundingSphere).applyMatrix4(t.matrixWorld)}return this.intersectsSphere(Cn)}intersectsSprite(t){return Cn.center.set(0,0,0),Cn.radius=.7071067811865476,Cn.applyMatrix4(t.matrixWorld),this.intersectsSphere(Cn)}intersectsSphere(t){let e=this.planes,n=t.center,s=-t.radius;for(let r=0;r<6;r++)if(e[r].distanceToPoint(n)<s)return!1;return!0}intersectsBox(t){let e=this.planes;for(let n=0;n<6;n++){let s=e[n];if(ps.x=s.normal.x>0?t.max.x:t.min.x,ps.y=s.normal.y>0?t.max.y:t.min.y,ps.z=s.normal.z>0?t.max.z:t.min.z,s.distanceToPoint(ps)<0)return!1}return!0}containsPoint(t){let e=this.planes;for(let n=0;n<6;n++)if(e[n].distanceToPoint(t)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}};function rl(){let i=null,t=!1,e=null,n=null;function s(r,a){e(r,a),n=i.requestAnimationFrame(s)}return{start:function(){t!==!0&&e!==null&&(n=i.requestAnimationFrame(s),t=!0)},stop:function(){i.cancelAnimationFrame(n),t=!1},setAnimationLoop:function(r){e=r},setContext:function(r){i=r}}}function Ph(i){let t=new WeakMap;function e(o,c){let l=o.array,h=o.usage,u=l.byteLength,f=i.createBuffer();i.bindBuffer(c,f),i.bufferData(c,l,h),o.onUploadCallback();let p;if(l instanceof Float32Array)p=i.FLOAT;else if(l instanceof Uint16Array)o.isFloat16BufferAttribute?p=i.HALF_FLOAT:p=i.UNSIGNED_SHORT;else if(l instanceof Int16Array)p=i.SHORT;else if(l instanceof Uint32Array)p=i.UNSIGNED_INT;else if(l instanceof Int32Array)p=i.INT;else if(l instanceof Int8Array)p=i.BYTE;else if(l instanceof Uint8Array)p=i.UNSIGNED_BYTE;else if(l instanceof Uint8ClampedArray)p=i.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+l);return{buffer:f,type:p,bytesPerElement:l.BYTES_PER_ELEMENT,version:o.version,size:u}}function n(o,c,l){let h=c.array,u=c.updateRanges;if(i.bindBuffer(l,o),u.length===0)i.bufferSubData(l,0,h);else{u.sort((p,g)=>p.start-g.start);let f=0;for(let p=1;p<u.length;p++){let g=u[f],x=u[p];x.start<=g.start+g.count+1?g.count=Math.max(g.count,x.start+x.count-g.start):(++f,u[f]=x)}u.length=f+1;for(let p=0,g=u.length;p<g;p++){let x=u[p];i.bufferSubData(l,x.start*h.BYTES_PER_ELEMENT,h,x.start,x.count)}c.clearUpdateRanges()}c.onUploadCallback()}function s(o){return o.isInterleavedBufferAttribute&&(o=o.data),t.get(o)}function r(o){o.isInterleavedBufferAttribute&&(o=o.data);let c=t.get(o);c&&(i.deleteBuffer(c.buffer),t.delete(o))}function a(o,c){if(o.isInterleavedBufferAttribute&&(o=o.data),o.isGLBufferAttribute){let h=t.get(o);(!h||h.version<o.version)&&t.set(o,{buffer:o.buffer,type:o.type,bytesPerElement:o.elementSize,version:o.version});return}let l=t.get(o);if(l===void 0)t.set(o,e(o,c));else if(l.version<o.version){if(l.size!==o.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");n(l.buffer,o,c),l.version=o.version}}return{get:s,remove:r,update:a}}var xi=class i extends ve{constructor(t=1,e=1,n=1,s=1){super(),this.type="PlaneGeometry",this.parameters={width:t,height:e,widthSegments:n,heightSegments:s};let r=t/2,a=e/2,o=Math.floor(n),c=Math.floor(s),l=o+1,h=c+1,u=t/o,f=e/c,p=[],g=[],x=[],m=[];for(let d=0;d<h;d++){let T=d*f-a;for(let b=0;b<l;b++){let v=b*u-r;g.push(v,-T,0),x.push(0,0,1),m.push(b/o),m.push(1-d/c)}}for(let d=0;d<c;d++)for(let T=0;T<o;T++){let b=T+l*d,v=T+l*(d+1),N=T+1+l*(d+1),A=T+1+l*d;p.push(b,v,A),p.push(v,N,A)}this.setIndex(p),this.setAttribute("position",new te(g,3)),this.setAttribute("normal",new te(x,3)),this.setAttribute("uv",new te(m,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.width,t.height,t.widthSegments,t.heightSegments)}},Lh=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,Dh=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,Uh=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,Nh=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Fh=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,Oh=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,Bh=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,zh=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,kh=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec3 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 ).rgb;
	}
#endif`,Vh=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,Hh=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,Gh=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,Wh=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,Xh=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,qh=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,Yh=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,Zh=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,Jh=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,$h=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,Kh=`#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`,Qh=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`,jh=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec3 vColor;
#endif`,tu=`#if defined( USE_COLOR_ALPHA )
	vColor = vec4( 1.0 );
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec3( 1.0 );
#endif
#ifdef USE_COLOR
	vColor *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.xyz *= instanceColor.xyz;
#endif
#ifdef USE_BATCHING_COLOR
	vec3 batchingColor = getBatchingColor( getIndirectIndex( gl_DrawID ) );
	vColor.xyz *= batchingColor.xyz;
#endif`,eu=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
vec3 inverseTransformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( vec4( dir, 0.0 ) * matrix ).xyz );
}
mat3 transposeMat3( const in mat3 m ) {
	mat3 tmp;
	tmp[ 0 ] = vec3( m[ 0 ].x, m[ 1 ].x, m[ 2 ].x );
	tmp[ 1 ] = vec3( m[ 0 ].y, m[ 1 ].y, m[ 2 ].y );
	tmp[ 2 ] = vec3( m[ 0 ].z, m[ 1 ].z, m[ 2 ].z );
	return tmp;
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,nu=`#ifdef ENVMAP_TYPE_CUBE_UV
	#define cubeUV_minMipLevel 4.0
	#define cubeUV_minTileSize 16.0
	float getFace( vec3 direction ) {
		vec3 absDirection = abs( direction );
		float face = - 1.0;
		if ( absDirection.x > absDirection.z ) {
			if ( absDirection.x > absDirection.y )
				face = direction.x > 0.0 ? 0.0 : 3.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		} else {
			if ( absDirection.z > absDirection.y )
				face = direction.z > 0.0 ? 2.0 : 5.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		}
		return face;
	}
	vec2 getUV( vec3 direction, float face ) {
		vec2 uv;
		if ( face == 0.0 ) {
			uv = vec2( direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 1.0 ) {
			uv = vec2( - direction.x, - direction.z ) / abs( direction.y );
		} else if ( face == 2.0 ) {
			uv = vec2( - direction.x, direction.y ) / abs( direction.z );
		} else if ( face == 3.0 ) {
			uv = vec2( - direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 4.0 ) {
			uv = vec2( - direction.x, direction.z ) / abs( direction.y );
		} else {
			uv = vec2( direction.x, direction.y ) / abs( direction.z );
		}
		return 0.5 * ( uv + 1.0 );
	}
	vec3 bilinearCubeUV( sampler2D envMap, vec3 direction, float mipInt ) {
		float face = getFace( direction );
		float filterInt = max( cubeUV_minMipLevel - mipInt, 0.0 );
		mipInt = max( mipInt, cubeUV_minMipLevel );
		float faceSize = exp2( mipInt );
		highp vec2 uv = getUV( direction, face ) * ( faceSize - 2.0 ) + 1.0;
		if ( face > 2.0 ) {
			uv.y += faceSize;
			face -= 3.0;
		}
		uv.x += face * faceSize;
		uv.x += filterInt * 3.0 * cubeUV_minTileSize;
		uv.y += 4.0 * ( exp2( CUBEUV_MAX_MIP ) - faceSize );
		uv.x *= CUBEUV_TEXEL_WIDTH;
		uv.y *= CUBEUV_TEXEL_HEIGHT;
		#ifdef texture2DGradEXT
			return texture2DGradEXT( envMap, uv, vec2( 0.0 ), vec2( 0.0 ) ).rgb;
		#else
			return texture2D( envMap, uv ).rgb;
		#endif
	}
	#define cubeUV_r0 1.0
	#define cubeUV_m0 - 2.0
	#define cubeUV_r1 0.8
	#define cubeUV_m1 - 1.0
	#define cubeUV_r4 0.4
	#define cubeUV_m4 2.0
	#define cubeUV_r5 0.305
	#define cubeUV_m5 3.0
	#define cubeUV_r6 0.21
	#define cubeUV_m6 4.0
	float roughnessToMip( float roughness ) {
		float mip = 0.0;
		if ( roughness >= cubeUV_r1 ) {
			mip = ( cubeUV_r0 - roughness ) * ( cubeUV_m1 - cubeUV_m0 ) / ( cubeUV_r0 - cubeUV_r1 ) + cubeUV_m0;
		} else if ( roughness >= cubeUV_r4 ) {
			mip = ( cubeUV_r1 - roughness ) * ( cubeUV_m4 - cubeUV_m1 ) / ( cubeUV_r1 - cubeUV_r4 ) + cubeUV_m1;
		} else if ( roughness >= cubeUV_r5 ) {
			mip = ( cubeUV_r4 - roughness ) * ( cubeUV_m5 - cubeUV_m4 ) / ( cubeUV_r4 - cubeUV_r5 ) + cubeUV_m4;
		} else if ( roughness >= cubeUV_r6 ) {
			mip = ( cubeUV_r5 - roughness ) * ( cubeUV_m6 - cubeUV_m5 ) / ( cubeUV_r5 - cubeUV_r6 ) + cubeUV_m5;
		} else {
			mip = - 2.0 * log2( 1.16 * roughness );		}
		return mip;
	}
	vec4 textureCubeUV( sampler2D envMap, vec3 sampleDir, float roughness ) {
		float mip = clamp( roughnessToMip( roughness ), cubeUV_m0, CUBEUV_MAX_MIP );
		float mipF = fract( mip );
		float mipInt = floor( mip );
		vec3 color0 = bilinearCubeUV( envMap, sampleDir, mipInt );
		if ( mipF == 0.0 ) {
			return vec4( color0, 1.0 );
		} else {
			vec3 color1 = bilinearCubeUV( envMap, sampleDir, mipInt + 1.0 );
			return vec4( mix( color0, color1, mipF ), 1.0 );
		}
	}
#endif`,iu=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
	#ifdef FLIP_SIDED
		transformedTangent = - transformedTangent;
	#endif
#endif`,su=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,ru=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,au=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,ou=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,cu="gl_FragColor = linearToOutputTexel( gl_FragColor );",lu=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,hu=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * vec3( flipEnvMap * reflectVec.x, reflectVec.yz ) );
	#else
		vec4 envColor = vec4( 0.0 );
	#endif
	#ifdef ENVMAP_BLENDING_MULTIPLY
		outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_MIX )
		outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_ADD )
		outgoingLight += envColor.xyz * specularStrength * reflectivity;
	#endif
#endif`,uu=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
	
#endif`,du=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,fu=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,pu=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,mu=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,gu=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,_u=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,xu=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,vu=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,yu=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,Mu=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,Su=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,bu=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif`,Eu=`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, roughness * roughness) );
			reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_CUBE_UV
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
#endif`,Tu=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,wu=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,Au=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,Cu=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,Ru=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb * ( 1.0 - metalnessFactor );
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.0525 );material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = mix( min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = mix( vec3( 0.04 ), diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.0525 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.07, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,Iu=`struct PhysicalMaterial {
	vec3 diffuseColor;
	float roughness;
	vec3 specularColor;
	float specularF90;
	float dispersion;
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		float v = 0.5 / ( gv + gl );
		return saturate(v);
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = material.clearcoatRoughness;
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColor;
	float f90 = material.specularF90;
	float roughness = material.roughness;
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float V = V_GGX_SmithCorrelated_Anisotropic( material.alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( material.alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transposeMat3( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float a = roughness < 0.25 ? -339.2 * r2 + 161.4 * roughness - 25.9 : -8.48 * r2 + 14.3 * roughness - 9.95;
	float b = roughness < 0.25 ? 44.0 * r2 - 23.7 * roughness + 3.26 : 1.97 * r2 - 3.27 * roughness + 0.72;
	float DG = exp( a * dotNV + b ) + ( roughness < 0.25 ? 0.0 : 0.1 * ( roughness - 0.25 ) );
	return saturate( DG * RECIPROCAL_PI );
}
vec2 DFGApprox( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	const vec4 c0 = vec4( - 1, - 0.0275, - 0.572, 0.022 );
	const vec4 c1 = vec4( 1, 0.0425, 1.04, - 0.04 );
	vec4 r = roughness * c0 + c1;
	float a004 = min( r.x * r.x, exp2( - 9.28 * dotNV ) ) * r.x + r.y;
	vec2 fab = vec2( - 1.04, 1.04 ) * a004 + r.zw;
	return fab;
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColor * t2.x + ( vec3( 1.0 ) - material.specularColor ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseColor * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
	#endif
	reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
	#endif
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.iridescence, material.iridescenceFresnel, material.roughness, singleScattering, multiScattering );
	#else
		computeMultiscattering( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.roughness, singleScattering, multiScattering );
	#endif
	vec3 totalScattering = singleScattering + multiScattering;
	vec3 diffuse = material.diffuseColor * ( 1.0 - max( max( totalScattering.r, totalScattering.g ), totalScattering.b ) );
	reflectedLight.indirectSpecular += radiance * singleScattering;
	reflectedLight.indirectSpecular += multiScattering * cosineWeightedIrradiance;
	reflectedLight.indirectDiffuse += diffuse * cosineWeightedIrradiance;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,Pu=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		material.iridescenceFresnel = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		material.iridescenceF0 = Schlick_to_F0( material.iridescenceFresnel, 1.0, dotNVi );
	}
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,Lu=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV )
		iblIrradiance += getIBLIrradiance( geometryNormal );
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		radiance += getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,Du=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,Uu=`#if defined( USE_LOGDEPTHBUF )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,Nu=`#if defined( USE_LOGDEPTHBUF )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Fu=`#ifdef USE_LOGDEPTHBUF
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Ou=`#ifdef USE_LOGDEPTHBUF
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,Bu=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,zu=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,ku=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,Vu=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Hu=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,Gu=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,Wu=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,Xu=`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,qu=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Yu=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,Zu=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Ju=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,$u=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,Ku=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Qu=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,ju=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`,td=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,ed=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,nd=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,id=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,sd=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,rd=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,ad=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return depth * ( near - far ) - near;
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return ( near * far ) / ( ( far - near ) * depth - far );
}`,od=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,cd=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,ld=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,hd=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,ud=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,dd=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,fd=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform sampler2D pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	float texture2DCompare( sampler2D depths, vec2 uv, float compare ) {
		return step( compare, unpackRGBAToDepth( texture2D( depths, uv ) ) );
	}
	vec2 texture2DDistribution( sampler2D shadow, vec2 uv ) {
		return unpackRGBATo2Half( texture2D( shadow, uv ) );
	}
	float VSMShadow (sampler2D shadow, vec2 uv, float compare ){
		float occlusion = 1.0;
		vec2 distribution = texture2DDistribution( shadow, uv );
		float hard_shadow = step( compare , distribution.x );
		if (hard_shadow != 1.0 ) {
			float distance = compare - distribution.x ;
			float variance = max( 0.00000, distribution.y * distribution.y );
			float softness_probability = variance / (variance + distance * distance );			softness_probability = clamp( ( softness_probability - 0.3 ) / ( 0.95 - 0.3 ), 0.0, 1.0 );			occlusion = clamp( max( hard_shadow, softness_probability ), 0.0, 1.0 );
		}
		return occlusion;
	}
	float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
		float shadow = 1.0;
		shadowCoord.xyz /= shadowCoord.w;
		shadowCoord.z += shadowBias;
		bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
		bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
		if ( frustumTest ) {
		#if defined( SHADOWMAP_TYPE_PCF )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx0 = - texelSize.x * shadowRadius;
			float dy0 = - texelSize.y * shadowRadius;
			float dx1 = + texelSize.x * shadowRadius;
			float dy1 = + texelSize.y * shadowRadius;
			float dx2 = dx0 / 2.0;
			float dy2 = dy0 / 2.0;
			float dx3 = dx1 / 2.0;
			float dy3 = dy1 / 2.0;
			shadow = (
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy1 ), shadowCoord.z )
			) * ( 1.0 / 17.0 );
		#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx = texelSize.x;
			float dy = texelSize.y;
			vec2 uv = shadowCoord.xy;
			vec2 f = fract( uv * shadowMapSize + 0.5 );
			uv -= f * texelSize;
			shadow = (
				texture2DCompare( shadowMap, uv, shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( dx, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( 0.0, dy ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + texelSize, shadowCoord.z ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, 0.0 ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 0.0 ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, dy ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( 0.0, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 0.0, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( texture2DCompare( shadowMap, uv + vec2( dx, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( dx, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( mix( texture2DCompare( shadowMap, uv + vec2( -dx, -dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, -dy ), shadowCoord.z ),
						  f.x ),
					 mix( texture2DCompare( shadowMap, uv + vec2( -dx, 2.0 * dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 2.0 * dy ), shadowCoord.z ),
						  f.x ),
					 f.y )
			) * ( 1.0 / 9.0 );
		#elif defined( SHADOWMAP_TYPE_VSM )
			shadow = VSMShadow( shadowMap, shadowCoord.xy, shadowCoord.z );
		#else
			shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );
		#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	vec2 cubeToUV( vec3 v, float texelSizeY ) {
		vec3 absV = abs( v );
		float scaleToCube = 1.0 / max( absV.x, max( absV.y, absV.z ) );
		absV *= scaleToCube;
		v *= scaleToCube * ( 1.0 - 2.0 * texelSizeY );
		vec2 planar = v.xy;
		float almostATexel = 1.5 * texelSizeY;
		float almostOne = 1.0 - almostATexel;
		if ( absV.z >= almostOne ) {
			if ( v.z > 0.0 )
				planar.x = 4.0 - v.x;
		} else if ( absV.x >= almostOne ) {
			float signX = sign( v.x );
			planar.x = v.z * signX + 2.0 * signX;
		} else if ( absV.y >= almostOne ) {
			float signY = sign( v.y );
			planar.x = v.x + 2.0 * signY + 2.0;
			planar.y = v.z * signY - 2.0;
		}
		return vec2( 0.125, 0.25 ) * planar + vec2( 0.375, 0.75 );
	}
	float getPointShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		
		float lightToPositionLength = length( lightToPosition );
		if ( lightToPositionLength - shadowCameraFar <= 0.0 && lightToPositionLength - shadowCameraNear >= 0.0 ) {
			float dp = ( lightToPositionLength - shadowCameraNear ) / ( shadowCameraFar - shadowCameraNear );			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			vec2 texelSize = vec2( 1.0 ) / ( shadowMapSize * vec2( 4.0, 2.0 ) );
			#if defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_PCF_SOFT ) || defined( SHADOWMAP_TYPE_VSM )
				vec2 offset = vec2( - 1, 1 ) * shadowRadius * texelSize.y;
				shadow = (
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxx, texelSize.y ), dp )
				) * ( 1.0 / 9.0 );
			#else
				shadow = texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp );
			#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
#endif`,pd=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,md=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	vec3 shadowWorldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,gd=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,_d=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,xd=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,vd=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,yd=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,Md=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,Sd=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,bd=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,Ed=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,Td=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = inverseTransformDirection( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseColor, material.specularColor, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,wd=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
		
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
		
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		
		#else
		
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,Ad=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,Cd=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,Rd=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,Id=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,Pd=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,Ld=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Dd=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Ud=`#ifdef ENVMAP_TYPE_CUBE
	uniform samplerCube envMap;
#elif defined( ENVMAP_TYPE_CUBE_UV )
	uniform sampler2D envMap;
#endif
uniform float flipEnvMap;
uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <cube_uv_reflection_fragment>
void main() {
	#ifdef ENVMAP_TYPE_CUBE
		vec4 texColor = textureCube( envMap, backgroundRotation * vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) );
	#elif defined( ENVMAP_TYPE_CUBE_UV )
		vec4 texColor = textureCubeUV( envMap, backgroundRotation * vWorldDirection, backgroundBlurriness );
	#else
		vec4 texColor = vec4( 0.0, 0.0, 0.0, 1.0 );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Nd=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Fd=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Od=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,Bd=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	float fragCoordZ = 0.5 * vHighPrecisionZW[0] / vHighPrecisionZW[1] + 0.5;
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,zd=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,kd=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main () {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = packDepthToRGBA( dist );
}`,Vd=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,Hd=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Gd=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,Wd=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,Xd=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,qd=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Yd=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Zd=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Jd=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,$d=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Kd=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,Qd=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <packing>
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( packNormalToRGB( normal ), diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,jd=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,tf=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,ef=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,nf=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
		float sheenEnergyComp = 1.0 - 0.157 * max3( material.sheenColor );
		outgoingLight = outgoingLight * sheenEnergyComp + sheenSpecularDirect + sheenSpecularIndirect;
	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,sf=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,rf=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,af=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,of=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,cf=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,lf=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,hf=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,uf=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,kt={alphahash_fragment:Lh,alphahash_pars_fragment:Dh,alphamap_fragment:Uh,alphamap_pars_fragment:Nh,alphatest_fragment:Fh,alphatest_pars_fragment:Oh,aomap_fragment:Bh,aomap_pars_fragment:zh,batching_pars_vertex:kh,batching_vertex:Vh,begin_vertex:Hh,beginnormal_vertex:Gh,bsdfs:Wh,iridescence_fragment:Xh,bumpmap_pars_fragment:qh,clipping_planes_fragment:Yh,clipping_planes_pars_fragment:Zh,clipping_planes_pars_vertex:Jh,clipping_planes_vertex:$h,color_fragment:Kh,color_pars_fragment:Qh,color_pars_vertex:jh,color_vertex:tu,common:eu,cube_uv_reflection_fragment:nu,defaultnormal_vertex:iu,displacementmap_pars_vertex:su,displacementmap_vertex:ru,emissivemap_fragment:au,emissivemap_pars_fragment:ou,colorspace_fragment:cu,colorspace_pars_fragment:lu,envmap_fragment:hu,envmap_common_pars_fragment:uu,envmap_pars_fragment:du,envmap_pars_vertex:fu,envmap_physical_pars_fragment:Eu,envmap_vertex:pu,fog_vertex:mu,fog_pars_vertex:gu,fog_fragment:_u,fog_pars_fragment:xu,gradientmap_pars_fragment:vu,lightmap_pars_fragment:yu,lights_lambert_fragment:Mu,lights_lambert_pars_fragment:Su,lights_pars_begin:bu,lights_toon_fragment:Tu,lights_toon_pars_fragment:wu,lights_phong_fragment:Au,lights_phong_pars_fragment:Cu,lights_physical_fragment:Ru,lights_physical_pars_fragment:Iu,lights_fragment_begin:Pu,lights_fragment_maps:Lu,lights_fragment_end:Du,logdepthbuf_fragment:Uu,logdepthbuf_pars_fragment:Nu,logdepthbuf_pars_vertex:Fu,logdepthbuf_vertex:Ou,map_fragment:Bu,map_pars_fragment:zu,map_particle_fragment:ku,map_particle_pars_fragment:Vu,metalnessmap_fragment:Hu,metalnessmap_pars_fragment:Gu,morphinstance_vertex:Wu,morphcolor_vertex:Xu,morphnormal_vertex:qu,morphtarget_pars_vertex:Yu,morphtarget_vertex:Zu,normal_fragment_begin:Ju,normal_fragment_maps:$u,normal_pars_fragment:Ku,normal_pars_vertex:Qu,normal_vertex:ju,normalmap_pars_fragment:td,clearcoat_normal_fragment_begin:ed,clearcoat_normal_fragment_maps:nd,clearcoat_pars_fragment:id,iridescence_pars_fragment:sd,opaque_fragment:rd,packing:ad,premultiplied_alpha_fragment:od,project_vertex:cd,dithering_fragment:ld,dithering_pars_fragment:hd,roughnessmap_fragment:ud,roughnessmap_pars_fragment:dd,shadowmap_pars_fragment:fd,shadowmap_pars_vertex:pd,shadowmap_vertex:md,shadowmask_pars_fragment:gd,skinbase_vertex:_d,skinning_pars_vertex:xd,skinning_vertex:vd,skinnormal_vertex:yd,specularmap_fragment:Md,specularmap_pars_fragment:Sd,tonemapping_fragment:bd,tonemapping_pars_fragment:Ed,transmission_fragment:Td,transmission_pars_fragment:wd,uv_pars_fragment:Ad,uv_pars_vertex:Cd,uv_vertex:Rd,worldpos_vertex:Id,background_vert:Pd,background_frag:Ld,backgroundCube_vert:Dd,backgroundCube_frag:Ud,cube_vert:Nd,cube_frag:Fd,depth_vert:Od,depth_frag:Bd,distanceRGBA_vert:zd,distanceRGBA_frag:kd,equirect_vert:Vd,equirect_frag:Hd,linedashed_vert:Gd,linedashed_frag:Wd,meshbasic_vert:Xd,meshbasic_frag:qd,meshlambert_vert:Yd,meshlambert_frag:Zd,meshmatcap_vert:Jd,meshmatcap_frag:$d,meshnormal_vert:Kd,meshnormal_frag:Qd,meshphong_vert:jd,meshphong_frag:tf,meshphysical_vert:ef,meshphysical_frag:nf,meshtoon_vert:sf,meshtoon_frag:rf,points_vert:af,points_frag:of,shadow_vert:cf,shadow_frag:lf,sprite_vert:hf,sprite_frag:uf},ct={common:{diffuse:{value:new Vt(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Bt},alphaMap:{value:null},alphaMapTransform:{value:new Bt},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Bt}},envmap:{envMap:{value:null},envMapRotation:{value:new Bt},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Bt}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Bt}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Bt},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Bt},normalScale:{value:new rt(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Bt},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Bt}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Bt}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Bt}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Vt(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMap:{value:[]},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotShadowMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMap:{value:[]},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new Vt(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Bt},alphaTest:{value:0},uvTransform:{value:new Bt}},sprite:{diffuse:{value:new Vt(16777215)},opacity:{value:1},center:{value:new rt(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Bt},alphaMap:{value:null},alphaMapTransform:{value:new Bt},alphaTest:{value:0}}},We={basic:{uniforms:_e([ct.common,ct.specularmap,ct.envmap,ct.aomap,ct.lightmap,ct.fog]),vertexShader:kt.meshbasic_vert,fragmentShader:kt.meshbasic_frag},lambert:{uniforms:_e([ct.common,ct.specularmap,ct.envmap,ct.aomap,ct.lightmap,ct.emissivemap,ct.bumpmap,ct.normalmap,ct.displacementmap,ct.fog,ct.lights,{emissive:{value:new Vt(0)}}]),vertexShader:kt.meshlambert_vert,fragmentShader:kt.meshlambert_frag},phong:{uniforms:_e([ct.common,ct.specularmap,ct.envmap,ct.aomap,ct.lightmap,ct.emissivemap,ct.bumpmap,ct.normalmap,ct.displacementmap,ct.fog,ct.lights,{emissive:{value:new Vt(0)},specular:{value:new Vt(1118481)},shininess:{value:30}}]),vertexShader:kt.meshphong_vert,fragmentShader:kt.meshphong_frag},standard:{uniforms:_e([ct.common,ct.envmap,ct.aomap,ct.lightmap,ct.emissivemap,ct.bumpmap,ct.normalmap,ct.displacementmap,ct.roughnessmap,ct.metalnessmap,ct.fog,ct.lights,{emissive:{value:new Vt(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:kt.meshphysical_vert,fragmentShader:kt.meshphysical_frag},toon:{uniforms:_e([ct.common,ct.aomap,ct.lightmap,ct.emissivemap,ct.bumpmap,ct.normalmap,ct.displacementmap,ct.gradientmap,ct.fog,ct.lights,{emissive:{value:new Vt(0)}}]),vertexShader:kt.meshtoon_vert,fragmentShader:kt.meshtoon_frag},matcap:{uniforms:_e([ct.common,ct.bumpmap,ct.normalmap,ct.displacementmap,ct.fog,{matcap:{value:null}}]),vertexShader:kt.meshmatcap_vert,fragmentShader:kt.meshmatcap_frag},points:{uniforms:_e([ct.points,ct.fog]),vertexShader:kt.points_vert,fragmentShader:kt.points_frag},dashed:{uniforms:_e([ct.common,ct.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:kt.linedashed_vert,fragmentShader:kt.linedashed_frag},depth:{uniforms:_e([ct.common,ct.displacementmap]),vertexShader:kt.depth_vert,fragmentShader:kt.depth_frag},normal:{uniforms:_e([ct.common,ct.bumpmap,ct.normalmap,ct.displacementmap,{opacity:{value:1}}]),vertexShader:kt.meshnormal_vert,fragmentShader:kt.meshnormal_frag},sprite:{uniforms:_e([ct.sprite,ct.fog]),vertexShader:kt.sprite_vert,fragmentShader:kt.sprite_frag},background:{uniforms:{uvTransform:{value:new Bt},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:kt.background_vert,fragmentShader:kt.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Bt}},vertexShader:kt.backgroundCube_vert,fragmentShader:kt.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:kt.cube_vert,fragmentShader:kt.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:kt.equirect_vert,fragmentShader:kt.equirect_frag},distanceRGBA:{uniforms:_e([ct.common,ct.displacementmap,{referencePosition:{value:new L},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:kt.distanceRGBA_vert,fragmentShader:kt.distanceRGBA_frag},shadow:{uniforms:_e([ct.lights,ct.fog,{color:{value:new Vt(0)},opacity:{value:1}}]),vertexShader:kt.shadow_vert,fragmentShader:kt.shadow_frag}};We.physical={uniforms:_e([We.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Bt},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Bt},clearcoatNormalScale:{value:new rt(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Bt},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Bt},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Bt},sheen:{value:0},sheenColor:{value:new Vt(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Bt},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Bt},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Bt},transmissionSamplerSize:{value:new rt},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Bt},attenuationDistance:{value:0},attenuationColor:{value:new Vt(0)},specularColor:{value:new Vt(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Bt},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Bt},anisotropyVector:{value:new rt},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Bt}}]),vertexShader:kt.meshphysical_vert,fragmentShader:kt.meshphysical_frag};var ms={r:0,b:0,g:0},Rn=new Ye,df=new oe;function ff(i,t,e,n,s,r,a){let o=new Vt(0),c=r===!0?0:1,l,h,u=null,f=0,p=null;function g(T){let b=T.isScene===!0?T.background:null;return b&&b.isTexture&&(b=(T.backgroundBlurriness>0?e:t).get(b)),b}function x(T){let b=!1,v=g(T);v===null?d(o,c):v&&v.isColor&&(d(v,1),b=!0);let N=i.xr.getEnvironmentBlendMode();N==="additive"?n.buffers.color.setClear(0,0,0,1,a):N==="alpha-blend"&&n.buffers.color.setClear(0,0,0,0,a),(i.autoClear||b)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),i.clear(i.autoClearColor,i.autoClearDepth,i.autoClearStencil))}function m(T,b){let v=g(b);v&&(v.isCubeTexture||v.mapping===sr)?(h===void 0&&(h=new Ce(new zn(1,1,1),new Ze({name:"BackgroundCubeMaterial",uniforms:_i(We.backgroundCube.uniforms),vertexShader:We.backgroundCube.vertexShader,fragmentShader:We.backgroundCube.fragmentShader,side:ge,depthTest:!1,depthWrite:!1,fog:!1})),h.geometry.deleteAttribute("normal"),h.geometry.deleteAttribute("uv"),h.onBeforeRender=function(N,A,R){this.matrixWorld.copyPosition(R.matrixWorld)},Object.defineProperty(h.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),s.update(h)),Rn.copy(b.backgroundRotation),Rn.x*=-1,Rn.y*=-1,Rn.z*=-1,v.isCubeTexture&&v.isRenderTargetTexture===!1&&(Rn.y*=-1,Rn.z*=-1),h.material.uniforms.envMap.value=v,h.material.uniforms.flipEnvMap.value=v.isCubeTexture&&v.isRenderTargetTexture===!1?-1:1,h.material.uniforms.backgroundBlurriness.value=b.backgroundBlurriness,h.material.uniforms.backgroundIntensity.value=b.backgroundIntensity,h.material.uniforms.backgroundRotation.value.setFromMatrix4(df.makeRotationFromEuler(Rn)),h.material.toneMapped=Xt.getTransfer(v.colorSpace)!==Kt,(u!==v||f!==v.version||p!==i.toneMapping)&&(h.material.needsUpdate=!0,u=v,f=v.version,p=i.toneMapping),h.layers.enableAll(),T.unshift(h,h.geometry,h.material,0,0,null)):v&&v.isTexture&&(l===void 0&&(l=new Ce(new xi(2,2),new Ze({name:"BackgroundMaterial",uniforms:_i(We.background.uniforms),vertexShader:We.background.vertexShader,fragmentShader:We.background.fragmentShader,side:qe,depthTest:!1,depthWrite:!1,fog:!1})),l.geometry.deleteAttribute("normal"),Object.defineProperty(l.material,"map",{get:function(){return this.uniforms.t2D.value}}),s.update(l)),l.material.uniforms.t2D.value=v,l.material.uniforms.backgroundIntensity.value=b.backgroundIntensity,l.material.toneMapped=Xt.getTransfer(v.colorSpace)!==Kt,v.matrixAutoUpdate===!0&&v.updateMatrix(),l.material.uniforms.uvTransform.value.copy(v.matrix),(u!==v||f!==v.version||p!==i.toneMapping)&&(l.material.needsUpdate=!0,u=v,f=v.version,p=i.toneMapping),l.layers.enableAll(),T.unshift(l,l.geometry,l.material,0,0,null))}function d(T,b){T.getRGB(ms,sl(i)),n.buffers.color.setClear(ms.r,ms.g,ms.b,b,a)}return{getClearColor:function(){return o},setClearColor:function(T,b=1){o.set(T),c=b,d(o,c)},getClearAlpha:function(){return c},setClearAlpha:function(T){c=T,d(o,c)},render:x,addToRenderList:m}}function pf(i,t){let e=i.getParameter(i.MAX_VERTEX_ATTRIBS),n={},s=f(null),r=s,a=!1;function o(y,C,H,O,k){let Z=!1,V=u(O,H,C);r!==V&&(r=V,l(r.object)),Z=p(y,O,H,k),Z&&g(y,O,H,k),k!==null&&t.update(k,i.ELEMENT_ARRAY_BUFFER),(Z||a)&&(a=!1,v(y,C,H,O),k!==null&&i.bindBuffer(i.ELEMENT_ARRAY_BUFFER,t.get(k).buffer))}function c(){return i.createVertexArray()}function l(y){return i.bindVertexArray(y)}function h(y){return i.deleteVertexArray(y)}function u(y,C,H){let O=H.wireframe===!0,k=n[y.id];k===void 0&&(k={},n[y.id]=k);let Z=k[C.id];Z===void 0&&(Z={},k[C.id]=Z);let V=Z[O];return V===void 0&&(V=f(c()),Z[O]=V),V}function f(y){let C=[],H=[],O=[];for(let k=0;k<e;k++)C[k]=0,H[k]=0,O[k]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:C,enabledAttributes:H,attributeDivisors:O,object:y,attributes:{},index:null}}function p(y,C,H,O){let k=r.attributes,Z=C.attributes,V=0,tt=H.getAttributes();for(let G in tt)if(tt[G].location>=0){let pt=k[G],yt=Z[G];if(yt===void 0&&(G==="instanceMatrix"&&y.instanceMatrix&&(yt=y.instanceMatrix),G==="instanceColor"&&y.instanceColor&&(yt=y.instanceColor)),pt===void 0||pt.attribute!==yt||yt&&pt.data!==yt.data)return!0;V++}return r.attributesNum!==V||r.index!==O}function g(y,C,H,O){let k={},Z=C.attributes,V=0,tt=H.getAttributes();for(let G in tt)if(tt[G].location>=0){let pt=Z[G];pt===void 0&&(G==="instanceMatrix"&&y.instanceMatrix&&(pt=y.instanceMatrix),G==="instanceColor"&&y.instanceColor&&(pt=y.instanceColor));let yt={};yt.attribute=pt,pt&&pt.data&&(yt.data=pt.data),k[G]=yt,V++}r.attributes=k,r.attributesNum=V,r.index=O}function x(){let y=r.newAttributes;for(let C=0,H=y.length;C<H;C++)y[C]=0}function m(y){d(y,0)}function d(y,C){let H=r.newAttributes,O=r.enabledAttributes,k=r.attributeDivisors;H[y]=1,O[y]===0&&(i.enableVertexAttribArray(y),O[y]=1),k[y]!==C&&(i.vertexAttribDivisor(y,C),k[y]=C)}function T(){let y=r.newAttributes,C=r.enabledAttributes;for(let H=0,O=C.length;H<O;H++)C[H]!==y[H]&&(i.disableVertexAttribArray(H),C[H]=0)}function b(y,C,H,O,k,Z,V){V===!0?i.vertexAttribIPointer(y,C,H,k,Z):i.vertexAttribPointer(y,C,H,O,k,Z)}function v(y,C,H,O){x();let k=O.attributes,Z=H.getAttributes(),V=C.defaultAttributeValues;for(let tt in Z){let G=Z[tt];if(G.location>=0){let ot=k[tt];if(ot===void 0&&(tt==="instanceMatrix"&&y.instanceMatrix&&(ot=y.instanceMatrix),tt==="instanceColor"&&y.instanceColor&&(ot=y.instanceColor)),ot!==void 0){let pt=ot.normalized,yt=ot.itemSize,Nt=t.get(ot);if(Nt===void 0)continue;let Yt=Nt.buffer,Y=Nt.type,nt=Nt.bytesPerElement,Mt=Y===i.INT||Y===i.UNSIGNED_INT||ot.gpuType===_o;if(ot.isInterleavedBufferAttribute){let st=ot.data,Ct=st.stride,Dt=ot.offset;if(st.isInstancedInterleavedBuffer){for(let Pt=0;Pt<G.locationSize;Pt++)d(G.location+Pt,st.meshPerAttribute);y.isInstancedMesh!==!0&&O._maxInstanceCount===void 0&&(O._maxInstanceCount=st.meshPerAttribute*st.count)}else for(let Pt=0;Pt<G.locationSize;Pt++)m(G.location+Pt);i.bindBuffer(i.ARRAY_BUFFER,Yt);for(let Pt=0;Pt<G.locationSize;Pt++)b(G.location+Pt,yt/G.locationSize,Y,pt,Ct*nt,(Dt+yt/G.locationSize*Pt)*nt,Mt)}else{if(ot.isInstancedBufferAttribute){for(let st=0;st<G.locationSize;st++)d(G.location+st,ot.meshPerAttribute);y.isInstancedMesh!==!0&&O._maxInstanceCount===void 0&&(O._maxInstanceCount=ot.meshPerAttribute*ot.count)}else for(let st=0;st<G.locationSize;st++)m(G.location+st);i.bindBuffer(i.ARRAY_BUFFER,Yt);for(let st=0;st<G.locationSize;st++)b(G.location+st,yt/G.locationSize,Y,pt,yt*nt,yt/G.locationSize*st*nt,Mt)}}else if(V!==void 0){let pt=V[tt];if(pt!==void 0)switch(pt.length){case 2:i.vertexAttrib2fv(G.location,pt);break;case 3:i.vertexAttrib3fv(G.location,pt);break;case 4:i.vertexAttrib4fv(G.location,pt);break;default:i.vertexAttrib1fv(G.location,pt)}}}}T()}function N(){P();for(let y in n){let C=n[y];for(let H in C){let O=C[H];for(let k in O)h(O[k].object),delete O[k];delete C[H]}delete n[y]}}function A(y){if(n[y.id]===void 0)return;let C=n[y.id];for(let H in C){let O=C[H];for(let k in O)h(O[k].object),delete O[k];delete C[H]}delete n[y.id]}function R(y){for(let C in n){let H=n[C];if(H[y.id]===void 0)continue;let O=H[y.id];for(let k in O)h(O[k].object),delete O[k];delete H[y.id]}}function P(){S(),a=!0,r!==s&&(r=s,l(r.object))}function S(){s.geometry=null,s.program=null,s.wireframe=!1}return{setup:o,reset:P,resetDefaultState:S,dispose:N,releaseStatesOfGeometry:A,releaseStatesOfProgram:R,initAttributes:x,enableAttribute:m,disableUnusedAttributes:T}}function mf(i,t,e){let n;function s(l){n=l}function r(l,h){i.drawArrays(n,l,h),e.update(h,n,1)}function a(l,h,u){u!==0&&(i.drawArraysInstanced(n,l,h,u),e.update(h,n,u))}function o(l,h,u){if(u===0)return;t.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n,l,0,h,0,u);let p=0;for(let g=0;g<u;g++)p+=h[g];e.update(p,n,1)}function c(l,h,u,f){if(u===0)return;let p=t.get("WEBGL_multi_draw");if(p===null)for(let g=0;g<l.length;g++)a(l[g],h[g],f[g]);else{p.multiDrawArraysInstancedWEBGL(n,l,0,h,0,f,0,u);let g=0;for(let x=0;x<u;x++)g+=h[x]*f[x];e.update(g,n,1)}}this.setMode=s,this.render=r,this.renderInstances=a,this.renderMultiDraw=o,this.renderMultiDrawInstances=c}function gf(i,t,e,n){let s;function r(){if(s!==void 0)return s;if(t.has("EXT_texture_filter_anisotropic")===!0){let R=t.get("EXT_texture_filter_anisotropic");s=i.getParameter(R.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else s=0;return s}function a(R){return!(R!==ke&&n.convert(R)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_FORMAT))}function o(R){let P=R===Zi&&(t.has("EXT_color_buffer_half_float")||t.has("EXT_color_buffer_float"));return!(R!==on&&n.convert(R)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_TYPE)&&R!==sn&&!P)}function c(R){if(R==="highp"){if(i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.HIGH_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.HIGH_FLOAT).precision>0)return"highp";R="mediump"}return R==="mediump"&&i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.MEDIUM_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let l=e.precision!==void 0?e.precision:"highp",h=c(l);h!==l&&(console.warn("THREE.WebGLRenderer:",l,"not supported, using",h,"instead."),l=h);let u=e.logarithmicDepthBuffer===!0,f=e.reverseDepthBuffer===!0&&t.has("EXT_clip_control"),p=i.getParameter(i.MAX_TEXTURE_IMAGE_UNITS),g=i.getParameter(i.MAX_VERTEX_TEXTURE_IMAGE_UNITS),x=i.getParameter(i.MAX_TEXTURE_SIZE),m=i.getParameter(i.MAX_CUBE_MAP_TEXTURE_SIZE),d=i.getParameter(i.MAX_VERTEX_ATTRIBS),T=i.getParameter(i.MAX_VERTEX_UNIFORM_VECTORS),b=i.getParameter(i.MAX_VARYING_VECTORS),v=i.getParameter(i.MAX_FRAGMENT_UNIFORM_VECTORS),N=g>0,A=i.getParameter(i.MAX_SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:c,textureFormatReadable:a,textureTypeReadable:o,precision:l,logarithmicDepthBuffer:u,reverseDepthBuffer:f,maxTextures:p,maxVertexTextures:g,maxTextureSize:x,maxCubemapSize:m,maxAttributes:d,maxVertexUniforms:T,maxVaryings:b,maxFragmentUniforms:v,vertexTextures:N,maxSamples:A}}function _f(i){let t=this,e=null,n=0,s=!1,r=!1,a=new nn,o=new Bt,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(u,f){let p=u.length!==0||f||n!==0||s;return s=f,n=u.length,p},this.beginShadows=function(){r=!0,h(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(u,f){e=h(u,f,0)},this.setState=function(u,f,p){let g=u.clippingPlanes,x=u.clipIntersection,m=u.clipShadows,d=i.get(u);if(!s||g===null||g.length===0||r&&!m)r?h(null):l();else{let T=r?0:n,b=T*4,v=d.clippingState||null;c.value=v,v=h(g,f,b,p);for(let N=0;N!==b;++N)v[N]=e[N];d.clippingState=v,this.numIntersection=x?this.numPlanes:0,this.numPlanes+=T}};function l(){c.value!==e&&(c.value=e,c.needsUpdate=n>0),t.numPlanes=n,t.numIntersection=0}function h(u,f,p,g){let x=u!==null?u.length:0,m=null;if(x!==0){if(m=c.value,g!==!0||m===null){let d=p+x*4,T=f.matrixWorldInverse;o.getNormalMatrix(T),(m===null||m.length<d)&&(m=new Float32Array(d));for(let b=0,v=p;b!==x;++b,v+=4)a.copy(u[b]).applyMatrix4(T,o),a.normal.toArray(m,v),m[v+3]=a.constant}c.value=m,c.needsUpdate=!0}return t.numPlanes=x,t.numIntersection=0,m}}function xf(i){let t=new WeakMap;function e(a,o){return o===jr?a.mapping=di:o===ta&&(a.mapping=fi),a}function n(a){if(a&&a.isTexture){let o=a.mapping;if(o===jr||o===ta)if(t.has(a)){let c=t.get(a).texture;return e(c,a.mapping)}else{let c=a.image;if(c&&c.height>0){let l=new Na(c.height);return l.fromEquirectangularTexture(i,a),t.set(a,l),a.addEventListener("dispose",s),e(l.texture,a.mapping)}else return null}}return a}function s(a){let o=a.target;o.removeEventListener("dispose",s);let c=t.get(o);c!==void 0&&(t.delete(o),c.dispose())}function r(){t=new WeakMap}return{get:n,dispose:r}}var Os=class extends Ns{constructor(t=-1,e=1,n=1,s=-1,r=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=t,this.right=e,this.top=n,this.bottom=s,this.near=r,this.far=a,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.left=t.left,this.right=t.right,this.top=t.top,this.bottom=t.bottom,this.near=t.near,this.far=t.far,this.zoom=t.zoom,this.view=t.view===null?null:Object.assign({},t.view),this}setViewOffset(t,e,n,s,r,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let t=(this.right-this.left)/(2*this.zoom),e=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,s=(this.top+this.bottom)/2,r=n-t,a=n+t,o=s+e,c=s-e;if(this.view!==null&&this.view.enabled){let l=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=l*this.view.offsetX,a=r+l*this.view.width,o-=h*this.view.offsetY,c=o-h*this.view.height}this.projectionMatrix.makeOrthographic(r,a,o,c,this.near,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){let e=super.toJSON(t);return e.object.zoom=this.zoom,e.object.left=this.left,e.object.right=this.right,e.object.top=this.top,e.object.bottom=this.bottom,e.object.near=this.near,e.object.far=this.far,this.view!==null&&(e.object.view=Object.assign({},this.view)),e}},ri=4,uc=[.125,.215,.35,.446,.526,.582],Un=20,Ur=new Os,dc=new Vt,Nr=null,Fr=0,Or=0,Br=!1,Pn=(1+Math.sqrt(5))/2,si=1/Pn,fc=[new L(-Pn,si,0),new L(Pn,si,0),new L(-si,0,Pn),new L(si,0,Pn),new L(0,Pn,-si),new L(0,Pn,si),new L(-1,1,-1),new L(1,1,-1),new L(-1,1,1),new L(1,1,1)],vi=class{constructor(t){this._renderer=t,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._lodPlanes=[],this._sizeLods=[],this._sigmas=[],this._blurMaterial=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._compileMaterial(this._blurMaterial)}fromScene(t,e=0,n=.1,s=100){Nr=this._renderer.getRenderTarget(),Fr=this._renderer.getActiveCubeFace(),Or=this._renderer.getActiveMipmapLevel(),Br=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(256);let r=this._allocateTargets();return r.depthBuffer=!0,this._sceneToCubeUV(t,n,s,r),e>0&&this._blur(r,0,0,e),this._applyPMREM(r),this._cleanup(r),r}fromEquirectangular(t,e=null){return this._fromTexture(t,e)}fromCubemap(t,e=null){return this._fromTexture(t,e)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=gc(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=mc(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose()}_setSize(t){this._lodMax=Math.floor(Math.log2(t)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let t=0;t<this._lodPlanes.length;t++)this._lodPlanes[t].dispose()}_cleanup(t){this._renderer.setRenderTarget(Nr,Fr,Or),this._renderer.xr.enabled=Br,t.scissorTest=!1,gs(t,0,0,t.width,t.height)}_fromTexture(t,e){t.mapping===di||t.mapping===fi?this._setSize(t.image.length===0?16:t.image[0].width||t.image[0].image.width):this._setSize(t.image.width/4),Nr=this._renderer.getRenderTarget(),Fr=this._renderer.getActiveCubeFace(),Or=this._renderer.getActiveMipmapLevel(),Br=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;let n=e||this._allocateTargets();return this._textureToCubeUV(t,n),this._applyPMREM(n),this._cleanup(n),n}_allocateTargets(){let t=3*Math.max(this._cubeSize,112),e=4*this._cubeSize,n={magFilter:Xe,minFilter:Xe,generateMipmaps:!1,type:Zi,format:ke,colorSpace:Mi,depthBuffer:!1},s=pc(t,e,n);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==t||this._pingPongRenderTarget.height!==e){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=pc(t,e,n);let{_lodMax:r}=this;({sizeLods:this._sizeLods,lodPlanes:this._lodPlanes,sigmas:this._sigmas}=vf(r)),this._blurMaterial=yf(r,t,e)}return s}_compileMaterial(t){let e=new Ce(this._lodPlanes[0],t);this._renderer.compile(e,Ur)}_sceneToCubeUV(t,e,n,s){let o=new xe(90,1,e,n),c=[1,-1,1,1,1,1],l=[1,1,1,-1,-1,-1],h=this._renderer,u=h.autoClear,f=h.toneMapping;h.getClearColor(dc),h.toneMapping=yn,h.autoClear=!1;let p=new gi({name:"PMREM.Background",side:ge,depthWrite:!1,depthTest:!1}),g=new Ce(new zn,p),x=!1,m=t.background;m?m.isColor&&(p.color.copy(m),t.background=null,x=!0):(p.color.copy(dc),x=!0);for(let d=0;d<6;d++){let T=d%3;T===0?(o.up.set(0,c[d],0),o.lookAt(l[d],0,0)):T===1?(o.up.set(0,0,c[d]),o.lookAt(0,l[d],0)):(o.up.set(0,c[d],0),o.lookAt(0,0,l[d]));let b=this._cubeSize;gs(s,T*b,d>2?b:0,b,b),h.setRenderTarget(s),x&&h.render(g,o),h.render(t,o)}g.geometry.dispose(),g.material.dispose(),h.toneMapping=f,h.autoClear=u,t.background=m}_textureToCubeUV(t,e){let n=this._renderer,s=t.mapping===di||t.mapping===fi;s?(this._cubemapMaterial===null&&(this._cubemapMaterial=gc()),this._cubemapMaterial.uniforms.flipEnvMap.value=t.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=mc());let r=s?this._cubemapMaterial:this._equirectMaterial,a=new Ce(this._lodPlanes[0],r),o=r.uniforms;o.envMap.value=t;let c=this._cubeSize;gs(e,0,0,3*c,2*c),n.setRenderTarget(e),n.render(a,Ur)}_applyPMREM(t){let e=this._renderer,n=e.autoClear;e.autoClear=!1;let s=this._lodPlanes.length;for(let r=1;r<s;r++){let a=Math.sqrt(this._sigmas[r]*this._sigmas[r]-this._sigmas[r-1]*this._sigmas[r-1]),o=fc[(s-r-1)%fc.length];this._blur(t,r-1,r,a,o)}e.autoClear=n}_blur(t,e,n,s,r){let a=this._pingPongRenderTarget;this._halfBlur(t,a,e,n,s,"latitudinal",r),this._halfBlur(a,t,n,n,s,"longitudinal",r)}_halfBlur(t,e,n,s,r,a,o){let c=this._renderer,l=this._blurMaterial;a!=="latitudinal"&&a!=="longitudinal"&&console.error("blur direction must be either latitudinal or longitudinal!");let h=3,u=new Ce(this._lodPlanes[s],l),f=l.uniforms,p=this._sizeLods[n]-1,g=isFinite(r)?Math.PI/(2*p):2*Math.PI/(2*Un-1),x=r/g,m=isFinite(r)?1+Math.floor(h*x):Un;m>Un&&console.warn(`sigmaRadians, ${r}, is too large and will clip, as it requested ${m} samples when the maximum is set to ${Un}`);let d=[],T=0;for(let R=0;R<Un;++R){let P=R/x,S=Math.exp(-P*P/2);d.push(S),R===0?T+=S:R<m&&(T+=2*S)}for(let R=0;R<d.length;R++)d[R]=d[R]/T;f.envMap.value=t.texture,f.samples.value=m,f.weights.value=d,f.latitudinal.value=a==="latitudinal",o&&(f.poleAxis.value=o);let{_lodMax:b}=this;f.dTheta.value=g,f.mipInt.value=b-n;let v=this._sizeLods[s],N=3*v*(s>b-ri?s-b+ri:0),A=4*(this._cubeSize-v);gs(e,N,A,3*v,2*v),c.setRenderTarget(e),c.render(u,Ur)}};function vf(i){let t=[],e=[],n=[],s=i,r=i-ri+1+uc.length;for(let a=0;a<r;a++){let o=Math.pow(2,s);e.push(o);let c=1/o;a>i-ri?c=uc[a-i+ri-1]:a===0&&(c=0),n.push(c);let l=1/(o-2),h=-l,u=1+l,f=[h,h,u,h,u,u,h,h,u,u,h,u],p=6,g=6,x=3,m=2,d=1,T=new Float32Array(x*g*p),b=new Float32Array(m*g*p),v=new Float32Array(d*g*p);for(let A=0;A<p;A++){let R=A%3*2/3-1,P=A>2?0:-1,S=[R,P,0,R+2/3,P,0,R+2/3,P+1,0,R,P,0,R+2/3,P+1,0,R,P+1,0];T.set(S,x*g*A),b.set(f,m*g*A);let y=[A,A,A,A,A,A];v.set(y,d*g*A)}let N=new ve;N.setAttribute("position",new be(T,x)),N.setAttribute("uv",new be(b,m)),N.setAttribute("faceIndex",new be(v,d)),t.push(N),s>ri&&s--}return{lodPlanes:t,sizeLods:e,sigmas:n}}function pc(i,t,e){let n=new cn(i,t,e);return n.texture.mapping=sr,n.texture.name="PMREM.cubeUv",n.scissorTest=!0,n}function gs(i,t,e,n,s){i.viewport.set(t,e,n,s),i.scissor.set(t,e,n,s)}function yf(i,t,e){let n=new Float32Array(Un),s=new L(0,1,0);return new Ze({name:"SphericalGaussianBlur",defines:{n:Un,CUBEUV_TEXEL_WIDTH:1/t,CUBEUV_TEXEL_HEIGHT:1/e,CUBEUV_MAX_MIP:`${i}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:n},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:s}},vertexShader:bo(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;
			uniform int samples;
			uniform float weights[ n ];
			uniform bool latitudinal;
			uniform float dTheta;
			uniform float mipInt;
			uniform vec3 poleAxis;

			#define ENVMAP_TYPE_CUBE_UV
			#include <cube_uv_reflection_fragment>

			vec3 getSample( float theta, vec3 axis ) {

				float cosTheta = cos( theta );
				// Rodrigues' axis-angle rotation
				vec3 sampleDirection = vOutputDirection * cosTheta
					+ cross( axis, vOutputDirection ) * sin( theta )
					+ axis * dot( axis, vOutputDirection ) * ( 1.0 - cosTheta );

				return bilinearCubeUV( envMap, sampleDirection, mipInt );

			}

			void main() {

				vec3 axis = latitudinal ? poleAxis : cross( poleAxis, vOutputDirection );

				if ( all( equal( axis, vec3( 0.0 ) ) ) ) {

					axis = vec3( vOutputDirection.z, 0.0, - vOutputDirection.x );

				}

				axis = normalize( axis );

				gl_FragColor = vec4( 0.0, 0.0, 0.0, 1.0 );
				gl_FragColor.rgb += weights[ 0 ] * getSample( 0.0, axis );

				for ( int i = 1; i < n; i++ ) {

					if ( i >= samples ) {

						break;

					}

					float theta = dTheta * float( i );
					gl_FragColor.rgb += weights[ i ] * getSample( -1.0 * theta, axis );
					gl_FragColor.rgb += weights[ i ] * getSample( theta, axis );

				}

			}
		`,blending:vn,depthTest:!1,depthWrite:!1})}function mc(){return new Ze({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:bo(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;

			#include <common>

			void main() {

				vec3 outputDirection = normalize( vOutputDirection );
				vec2 uv = equirectUv( outputDirection );

				gl_FragColor = vec4( texture2D ( envMap, uv ).rgb, 1.0 );

			}
		`,blending:vn,depthTest:!1,depthWrite:!1})}function gc(){return new Ze({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:bo(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:vn,depthTest:!1,depthWrite:!1})}function bo(){return`

		precision mediump float;
		precision mediump int;

		attribute float faceIndex;

		varying vec3 vOutputDirection;

		// RH coordinate system; PMREM face-indexing convention
		vec3 getDirection( vec2 uv, float face ) {

			uv = 2.0 * uv - 1.0;

			vec3 direction = vec3( uv, 1.0 );

			if ( face == 0.0 ) {

				direction = direction.zyx; // ( 1, v, u ) pos x

			} else if ( face == 1.0 ) {

				direction = direction.xzy;
				direction.xz *= -1.0; // ( -u, 1, -v ) pos y

			} else if ( face == 2.0 ) {

				direction.x *= -1.0; // ( -u, v, 1 ) pos z

			} else if ( face == 3.0 ) {

				direction = direction.zyx;
				direction.xz *= -1.0; // ( -1, v, -u ) neg x

			} else if ( face == 4.0 ) {

				direction = direction.xzy;
				direction.xy *= -1.0; // ( -u, -1, v ) neg y

			} else if ( face == 5.0 ) {

				direction.z *= -1.0; // ( u, v, -1 ) neg z

			}

			return direction;

		}

		void main() {

			vOutputDirection = getDirection( uv, faceIndex );
			gl_Position = vec4( position, 1.0 );

		}
	`}function Mf(i){let t=new WeakMap,e=null;function n(o){if(o&&o.isTexture){let c=o.mapping,l=c===jr||c===ta,h=c===di||c===fi;if(l||h){let u=t.get(o),f=u!==void 0?u.texture.pmremVersion:0;if(o.isRenderTargetTexture&&o.pmremVersion!==f)return e===null&&(e=new vi(i)),u=l?e.fromEquirectangular(o,u):e.fromCubemap(o,u),u.texture.pmremVersion=o.pmremVersion,t.set(o,u),u.texture;if(u!==void 0)return u.texture;{let p=o.image;return l&&p&&p.height>0||h&&p&&s(p)?(e===null&&(e=new vi(i)),u=l?e.fromEquirectangular(o):e.fromCubemap(o),u.texture.pmremVersion=o.pmremVersion,t.set(o,u),o.addEventListener("dispose",r),u.texture):null}}}return o}function s(o){let c=0,l=6;for(let h=0;h<l;h++)o[h]!==void 0&&c++;return c===l}function r(o){let c=o.target;c.removeEventListener("dispose",r);let l=t.get(c);l!==void 0&&(t.delete(c),l.dispose())}function a(){t=new WeakMap,e!==null&&(e.dispose(),e=null)}return{get:n,dispose:a}}function Sf(i){let t={};function e(n){if(t[n]!==void 0)return t[n];let s;switch(n){case"WEBGL_depth_texture":s=i.getExtension("WEBGL_depth_texture")||i.getExtension("MOZ_WEBGL_depth_texture")||i.getExtension("WEBKIT_WEBGL_depth_texture");break;case"EXT_texture_filter_anisotropic":s=i.getExtension("EXT_texture_filter_anisotropic")||i.getExtension("MOZ_EXT_texture_filter_anisotropic")||i.getExtension("WEBKIT_EXT_texture_filter_anisotropic");break;case"WEBGL_compressed_texture_s3tc":s=i.getExtension("WEBGL_compressed_texture_s3tc")||i.getExtension("MOZ_WEBGL_compressed_texture_s3tc")||i.getExtension("WEBKIT_WEBGL_compressed_texture_s3tc");break;case"WEBGL_compressed_texture_pvrtc":s=i.getExtension("WEBGL_compressed_texture_pvrtc")||i.getExtension("WEBKIT_WEBGL_compressed_texture_pvrtc");break;default:s=i.getExtension(n)}return t[n]=s,s}return{has:function(n){return e(n)!==null},init:function(){e("EXT_color_buffer_float"),e("WEBGL_clip_cull_distance"),e("OES_texture_float_linear"),e("EXT_color_buffer_half_float"),e("WEBGL_multisampled_render_to_texture"),e("WEBGL_render_shared_exponent")},get:function(n){let s=e(n);return s===null&&Pi("THREE.WebGLRenderer: "+n+" extension not supported."),s}}}function bf(i,t,e,n){let s={},r=new WeakMap;function a(u){let f=u.target;f.index!==null&&t.remove(f.index);for(let g in f.attributes)t.remove(f.attributes[g]);for(let g in f.morphAttributes){let x=f.morphAttributes[g];for(let m=0,d=x.length;m<d;m++)t.remove(x[m])}f.removeEventListener("dispose",a),delete s[f.id];let p=r.get(f);p&&(t.remove(p),r.delete(f)),n.releaseStatesOfGeometry(f),f.isInstancedBufferGeometry===!0&&delete f._maxInstanceCount,e.memory.geometries--}function o(u,f){return s[f.id]===!0||(f.addEventListener("dispose",a),s[f.id]=!0,e.memory.geometries++),f}function c(u){let f=u.attributes;for(let g in f)t.update(f[g],i.ARRAY_BUFFER);let p=u.morphAttributes;for(let g in p){let x=p[g];for(let m=0,d=x.length;m<d;m++)t.update(x[m],i.ARRAY_BUFFER)}}function l(u){let f=[],p=u.index,g=u.attributes.position,x=0;if(p!==null){let T=p.array;x=p.version;for(let b=0,v=T.length;b<v;b+=3){let N=T[b+0],A=T[b+1],R=T[b+2];f.push(N,A,A,R,R,N)}}else if(g!==void 0){let T=g.array;x=g.version;for(let b=0,v=T.length/3-1;b<v;b+=3){let N=b+0,A=b+1,R=b+2;f.push(N,A,A,R,R,N)}}else return;let m=new(nl(f)?Us:Ds)(f,1);m.version=x;let d=r.get(u);d&&t.remove(d),r.set(u,m)}function h(u){let f=r.get(u);if(f){let p=u.index;p!==null&&f.version<p.version&&l(u)}else l(u);return r.get(u)}return{get:o,update:c,getWireframeAttribute:h}}function Ef(i,t,e){let n;function s(f){n=f}let r,a;function o(f){r=f.type,a=f.bytesPerElement}function c(f,p){i.drawElements(n,p,r,f*a),e.update(p,n,1)}function l(f,p,g){g!==0&&(i.drawElementsInstanced(n,p,r,f*a,g),e.update(p,n,g))}function h(f,p,g){if(g===0)return;t.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,p,0,r,f,0,g);let m=0;for(let d=0;d<g;d++)m+=p[d];e.update(m,n,1)}function u(f,p,g,x){if(g===0)return;let m=t.get("WEBGL_multi_draw");if(m===null)for(let d=0;d<f.length;d++)l(f[d]/a,p[d],x[d]);else{m.multiDrawElementsInstancedWEBGL(n,p,0,r,f,0,x,0,g);let d=0;for(let T=0;T<g;T++)d+=p[T]*x[T];e.update(d,n,1)}}this.setMode=s,this.setIndex=o,this.render=c,this.renderInstances=l,this.renderMultiDraw=h,this.renderMultiDrawInstances=u}function Tf(i){let t={geometries:0,textures:0},e={frame:0,calls:0,triangles:0,points:0,lines:0};function n(r,a,o){switch(e.calls++,a){case i.TRIANGLES:e.triangles+=o*(r/3);break;case i.LINES:e.lines+=o*(r/2);break;case i.LINE_STRIP:e.lines+=o*(r-1);break;case i.LINE_LOOP:e.lines+=o*r;break;case i.POINTS:e.points+=o*r;break;default:console.error("THREE.WebGLInfo: Unknown draw mode:",a);break}}function s(){e.calls=0,e.triangles=0,e.points=0,e.lines=0}return{memory:t,render:e,programs:null,autoReset:!0,reset:s,update:n}}function wf(i,t,e){let n=new WeakMap,s=new ae;function r(a,o,c){let l=a.morphTargetInfluences,h=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,u=h!==void 0?h.length:0,f=n.get(o);if(f===void 0||f.count!==u){let S=function(){R.dispose(),n.delete(o),o.removeEventListener("dispose",S)};f!==void 0&&f.texture.dispose();let p=o.morphAttributes.position!==void 0,g=o.morphAttributes.normal!==void 0,x=o.morphAttributes.color!==void 0,m=o.morphAttributes.position||[],d=o.morphAttributes.normal||[],T=o.morphAttributes.color||[],b=0;p===!0&&(b=1),g===!0&&(b=2),x===!0&&(b=3);let v=o.attributes.position.count*b,N=1;v>t.maxTextureSize&&(N=Math.ceil(v/t.maxTextureSize),v=t.maxTextureSize);let A=new Float32Array(v*N*4*u),R=new Ps(A,v,N,u);R.type=sn,R.needsUpdate=!0;let P=b*4;for(let y=0;y<u;y++){let C=m[y],H=d[y],O=T[y],k=v*N*4*y;for(let Z=0;Z<C.count;Z++){let V=Z*P;p===!0&&(s.fromBufferAttribute(C,Z),A[k+V+0]=s.x,A[k+V+1]=s.y,A[k+V+2]=s.z,A[k+V+3]=0),g===!0&&(s.fromBufferAttribute(H,Z),A[k+V+4]=s.x,A[k+V+5]=s.y,A[k+V+6]=s.z,A[k+V+7]=0),x===!0&&(s.fromBufferAttribute(O,Z),A[k+V+8]=s.x,A[k+V+9]=s.y,A[k+V+10]=s.z,A[k+V+11]=O.itemSize===4?s.w:1)}}f={count:u,texture:R,size:new rt(v,N)},n.set(o,f),o.addEventListener("dispose",S)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)c.getUniforms().setValue(i,"morphTexture",a.morphTexture,e);else{let p=0;for(let x=0;x<l.length;x++)p+=l[x];let g=o.morphTargetsRelative?1:1-p;c.getUniforms().setValue(i,"morphTargetBaseInfluence",g),c.getUniforms().setValue(i,"morphTargetInfluences",l)}c.getUniforms().setValue(i,"morphTargetsTexture",f.texture,e),c.getUniforms().setValue(i,"morphTargetsTextureSize",f.size)}return{update:r}}function Af(i,t,e,n){let s=new WeakMap;function r(c){let l=n.render.frame,h=c.geometry,u=t.get(c,h);if(s.get(u)!==l&&(t.update(u),s.set(u,l)),c.isInstancedMesh&&(c.hasEventListener("dispose",o)===!1&&c.addEventListener("dispose",o),s.get(c)!==l&&(e.update(c.instanceMatrix,i.ARRAY_BUFFER),c.instanceColor!==null&&e.update(c.instanceColor,i.ARRAY_BUFFER),s.set(c,l))),c.isSkinnedMesh){let f=c.skeleton;s.get(f)!==l&&(f.update(),s.set(f,l))}return u}function a(){s=new WeakMap}function o(c){let l=c.target;l.removeEventListener("dispose",o),e.remove(l.instanceMatrix),l.instanceColor!==null&&e.remove(l.instanceColor)}return{update:r,dispose:a}}var Bs=class extends Re{constructor(t,e,n,s,r,a,o,c,l,h=ci){if(h!==ci&&h!==mi)throw new Error("DepthTexture format must be either THREE.DepthFormat or THREE.DepthStencilFormat");n===void 0&&h===ci&&(n=On),n===void 0&&h===mi&&(n=pi),super(null,s,r,a,o,c,h,n,l),this.isDepthTexture=!0,this.image={width:t,height:e},this.magFilter=o!==void 0?o:Ve,this.minFilter=c!==void 0?c:Ve,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(t){return super.copy(t),this.compareFunction=t.compareFunction,this}toJSON(t){let e=super.toJSON(t);return this.compareFunction!==null&&(e.compareFunction=this.compareFunction),e}},al=new Re,_c=new Bs(1,1),ol=new Ps,cl=new La,ll=new Fs,xc=[],vc=[],yc=new Float32Array(16),Mc=new Float32Array(9),Sc=new Float32Array(4);function bi(i,t,e){let n=i[0];if(n<=0||n>0)return i;let s=t*e,r=xc[s];if(r===void 0&&(r=new Float32Array(s),xc[s]=r),t!==0){n.toArray(r,0);for(let a=1,o=0;a!==t;++a)o+=e,i[a].toArray(r,o)}return r}function le(i,t){if(i.length!==t.length)return!1;for(let e=0,n=i.length;e<n;e++)if(i[e]!==t[e])return!1;return!0}function he(i,t){for(let e=0,n=t.length;e<n;e++)i[e]=t[e]}function ar(i,t){let e=vc[t];e===void 0&&(e=new Int32Array(t),vc[t]=e);for(let n=0;n!==t;++n)e[n]=i.allocateTextureUnit();return e}function Cf(i,t){let e=this.cache;e[0]!==t&&(i.uniform1f(this.addr,t),e[0]=t)}function Rf(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(i.uniform2f(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(le(e,t))return;i.uniform2fv(this.addr,t),he(e,t)}}function If(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(i.uniform3f(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else if(t.r!==void 0)(e[0]!==t.r||e[1]!==t.g||e[2]!==t.b)&&(i.uniform3f(this.addr,t.r,t.g,t.b),e[0]=t.r,e[1]=t.g,e[2]=t.b);else{if(le(e,t))return;i.uniform3fv(this.addr,t),he(e,t)}}function Pf(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(i.uniform4f(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(le(e,t))return;i.uniform4fv(this.addr,t),he(e,t)}}function Lf(i,t){let e=this.cache,n=t.elements;if(n===void 0){if(le(e,t))return;i.uniformMatrix2fv(this.addr,!1,t),he(e,t)}else{if(le(e,n))return;Sc.set(n),i.uniformMatrix2fv(this.addr,!1,Sc),he(e,n)}}function Df(i,t){let e=this.cache,n=t.elements;if(n===void 0){if(le(e,t))return;i.uniformMatrix3fv(this.addr,!1,t),he(e,t)}else{if(le(e,n))return;Mc.set(n),i.uniformMatrix3fv(this.addr,!1,Mc),he(e,n)}}function Uf(i,t){let e=this.cache,n=t.elements;if(n===void 0){if(le(e,t))return;i.uniformMatrix4fv(this.addr,!1,t),he(e,t)}else{if(le(e,n))return;yc.set(n),i.uniformMatrix4fv(this.addr,!1,yc),he(e,n)}}function Nf(i,t){let e=this.cache;e[0]!==t&&(i.uniform1i(this.addr,t),e[0]=t)}function Ff(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(i.uniform2i(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(le(e,t))return;i.uniform2iv(this.addr,t),he(e,t)}}function Of(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(i.uniform3i(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(le(e,t))return;i.uniform3iv(this.addr,t),he(e,t)}}function Bf(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(i.uniform4i(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(le(e,t))return;i.uniform4iv(this.addr,t),he(e,t)}}function zf(i,t){let e=this.cache;e[0]!==t&&(i.uniform1ui(this.addr,t),e[0]=t)}function kf(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(i.uniform2ui(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(le(e,t))return;i.uniform2uiv(this.addr,t),he(e,t)}}function Vf(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(i.uniform3ui(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(le(e,t))return;i.uniform3uiv(this.addr,t),he(e,t)}}function Hf(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(i.uniform4ui(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(le(e,t))return;i.uniform4uiv(this.addr,t),he(e,t)}}function Gf(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let r;this.type===i.SAMPLER_2D_SHADOW?(_c.compareFunction=el,r=_c):r=al,e.setTexture2D(t||r,s)}function Wf(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),e.setTexture3D(t||cl,s)}function Xf(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),e.setTextureCube(t||ll,s)}function qf(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),e.setTexture2DArray(t||ol,s)}function Yf(i){switch(i){case 5126:return Cf;case 35664:return Rf;case 35665:return If;case 35666:return Pf;case 35674:return Lf;case 35675:return Df;case 35676:return Uf;case 5124:case 35670:return Nf;case 35667:case 35671:return Ff;case 35668:case 35672:return Of;case 35669:case 35673:return Bf;case 5125:return zf;case 36294:return kf;case 36295:return Vf;case 36296:return Hf;case 35678:case 36198:case 36298:case 36306:case 35682:return Gf;case 35679:case 36299:case 36307:return Wf;case 35680:case 36300:case 36308:case 36293:return Xf;case 36289:case 36303:case 36311:case 36292:return qf}}function Zf(i,t){i.uniform1fv(this.addr,t)}function Jf(i,t){let e=bi(t,this.size,2);i.uniform2fv(this.addr,e)}function $f(i,t){let e=bi(t,this.size,3);i.uniform3fv(this.addr,e)}function Kf(i,t){let e=bi(t,this.size,4);i.uniform4fv(this.addr,e)}function Qf(i,t){let e=bi(t,this.size,4);i.uniformMatrix2fv(this.addr,!1,e)}function jf(i,t){let e=bi(t,this.size,9);i.uniformMatrix3fv(this.addr,!1,e)}function tp(i,t){let e=bi(t,this.size,16);i.uniformMatrix4fv(this.addr,!1,e)}function ep(i,t){i.uniform1iv(this.addr,t)}function np(i,t){i.uniform2iv(this.addr,t)}function ip(i,t){i.uniform3iv(this.addr,t)}function sp(i,t){i.uniform4iv(this.addr,t)}function rp(i,t){i.uniform1uiv(this.addr,t)}function ap(i,t){i.uniform2uiv(this.addr,t)}function op(i,t){i.uniform3uiv(this.addr,t)}function cp(i,t){i.uniform4uiv(this.addr,t)}function lp(i,t,e){let n=this.cache,s=t.length,r=ar(e,s);le(n,r)||(i.uniform1iv(this.addr,r),he(n,r));for(let a=0;a!==s;++a)e.setTexture2D(t[a]||al,r[a])}function hp(i,t,e){let n=this.cache,s=t.length,r=ar(e,s);le(n,r)||(i.uniform1iv(this.addr,r),he(n,r));for(let a=0;a!==s;++a)e.setTexture3D(t[a]||cl,r[a])}function up(i,t,e){let n=this.cache,s=t.length,r=ar(e,s);le(n,r)||(i.uniform1iv(this.addr,r),he(n,r));for(let a=0;a!==s;++a)e.setTextureCube(t[a]||ll,r[a])}function dp(i,t,e){let n=this.cache,s=t.length,r=ar(e,s);le(n,r)||(i.uniform1iv(this.addr,r),he(n,r));for(let a=0;a!==s;++a)e.setTexture2DArray(t[a]||ol,r[a])}function fp(i){switch(i){case 5126:return Zf;case 35664:return Jf;case 35665:return $f;case 35666:return Kf;case 35674:return Qf;case 35675:return jf;case 35676:return tp;case 5124:case 35670:return ep;case 35667:case 35671:return np;case 35668:case 35672:return ip;case 35669:case 35673:return sp;case 5125:return rp;case 36294:return ap;case 36295:return op;case 36296:return cp;case 35678:case 36198:case 36298:case 36306:case 35682:return lp;case 35679:case 36299:case 36307:return hp;case 35680:case 36300:case 36308:case 36293:return up;case 36289:case 36303:case 36311:case 36292:return dp}}var Fa=class{constructor(t,e,n){this.id=t,this.addr=n,this.cache=[],this.type=e.type,this.setValue=Yf(e.type)}},Oa=class{constructor(t,e,n){this.id=t,this.addr=n,this.cache=[],this.type=e.type,this.size=e.size,this.setValue=fp(e.type)}},Ba=class{constructor(t){this.id=t,this.seq=[],this.map={}}setValue(t,e,n){let s=this.seq;for(let r=0,a=s.length;r!==a;++r){let o=s[r];o.setValue(t,e[o.id],n)}}},zr=/(\w+)(\])?(\[|\.)?/g;function bc(i,t){i.seq.push(t),i.map[t.id]=t}function pp(i,t,e){let n=i.name,s=n.length;for(zr.lastIndex=0;;){let r=zr.exec(n),a=zr.lastIndex,o=r[1],c=r[2]==="]",l=r[3];if(c&&(o=o|0),l===void 0||l==="["&&a+2===s){bc(e,l===void 0?new Fa(o,i,t):new Oa(o,i,t));break}else{let u=e.map[o];u===void 0&&(u=new Ba(o),bc(e,u)),e=u}}}var hi=class{constructor(t,e){this.seq=[],this.map={};let n=t.getProgramParameter(e,t.ACTIVE_UNIFORMS);for(let s=0;s<n;++s){let r=t.getActiveUniform(e,s),a=t.getUniformLocation(e,r.name);pp(r,a,this)}}setValue(t,e,n,s){let r=this.map[e];r!==void 0&&r.setValue(t,n,s)}setOptional(t,e,n){let s=e[n];s!==void 0&&this.setValue(t,n,s)}static upload(t,e,n,s){for(let r=0,a=e.length;r!==a;++r){let o=e[r],c=n[o.id];c.needsUpdate!==!1&&o.setValue(t,c.value,s)}}static seqWithValue(t,e){let n=[];for(let s=0,r=t.length;s!==r;++s){let a=t[s];a.id in e&&n.push(a)}return n}};function Ec(i,t,e){let n=i.createShader(t);return i.shaderSource(n,e),i.compileShader(n),n}var mp=37297,gp=0;function _p(i,t){let e=i.split(`
`),n=[],s=Math.max(t-6,0),r=Math.min(t+6,e.length);for(let a=s;a<r;a++){let o=a+1;n.push(`${o===t?">":" "} ${o}: ${e[a]}`)}return n.join(`
`)}var Tc=new Bt;function xp(i){Xt._getMatrix(Tc,Xt.workingColorSpace,i);let t=`mat3( ${Tc.elements.map(e=>e.toFixed(4))} )`;switch(Xt.getTransfer(i)){case rr:return[t,"LinearTransferOETF"];case Kt:return[t,"sRGBTransferOETF"];default:return console.warn("THREE.WebGLProgram: Unsupported color space: ",i),[t,"LinearTransferOETF"]}}function wc(i,t,e){let n=i.getShaderParameter(t,i.COMPILE_STATUS),s=i.getShaderInfoLog(t).trim();if(n&&s==="")return"";let r=/ERROR: 0:(\d+)/.exec(s);if(r){let a=parseInt(r[1]);return e.toUpperCase()+`

`+s+`

`+_p(i.getShaderSource(t),a)}else return s}function vp(i,t){let e=xp(t);return[`vec4 ${i}( vec4 value ) {`,`	return ${e[1]}( vec4( value.rgb * ${e[0]}, value.a ) );`,"}"].join(`
`)}function yp(i,t){let e;switch(t){case Xl:e="Linear";break;case ql:e="Reinhard";break;case Yl:e="Cineon";break;case go:e="ACESFilmic";break;case Jl:e="AgX";break;case $l:e="Neutral";break;case Zl:e="Custom";break;default:console.warn("THREE.WebGLProgram: Unsupported toneMapping:",t),e="Linear"}return"vec3 "+i+"( vec3 color ) { return "+e+"ToneMapping( color ); }"}var _s=new L;function Mp(){Xt.getLuminanceCoefficients(_s);let i=_s.x.toFixed(4),t=_s.y.toFixed(4),e=_s.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${i}, ${t}, ${e} );`,"	return dot( weights, rgb );","}"].join(`
`)}function Sp(i){return[i.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",i.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(Li).join(`
`)}function bp(i){let t=[];for(let e in i){let n=i[e];n!==!1&&t.push("#define "+e+" "+n)}return t.join(`
`)}function Ep(i,t){let e={},n=i.getProgramParameter(t,i.ACTIVE_ATTRIBUTES);for(let s=0;s<n;s++){let r=i.getActiveAttrib(t,s),a=r.name,o=1;r.type===i.FLOAT_MAT2&&(o=2),r.type===i.FLOAT_MAT3&&(o=3),r.type===i.FLOAT_MAT4&&(o=4),e[a]={type:r.type,location:i.getAttribLocation(t,a),locationSize:o}}return e}function Li(i){return i!==""}function Ac(i,t){let e=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return i.replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,e).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows)}function Cc(i,t){return i.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var Tp=/^[ \t]*#include +<([\w\d./]+)>/gm;function za(i){return i.replace(Tp,Ap)}var wp=new Map;function Ap(i,t){let e=kt[t];if(e===void 0){let n=wp.get(t);if(n!==void 0)e=kt[n],console.warn('THREE.WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',t,n);else throw new Error("Can not resolve #include <"+t+">")}return za(e)}var Cp=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function Rc(i){return i.replace(Cp,Rp)}function Rp(i,t,e,n){let s="";for(let r=parseInt(t);r<parseInt(e);r++)s+=n.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return s}function Ic(i){let t=`precision ${i.precision} float;
	precision ${i.precision} int;
	precision ${i.precision} sampler2D;
	precision ${i.precision} samplerCube;
	precision ${i.precision} sampler3D;
	precision ${i.precision} sampler2DArray;
	precision ${i.precision} sampler2DShadow;
	precision ${i.precision} samplerCubeShadow;
	precision ${i.precision} sampler2DArrayShadow;
	precision ${i.precision} isampler2D;
	precision ${i.precision} isampler3D;
	precision ${i.precision} isamplerCube;
	precision ${i.precision} isampler2DArray;
	precision ${i.precision} usampler2D;
	precision ${i.precision} usampler3D;
	precision ${i.precision} usamplerCube;
	precision ${i.precision} usampler2DArray;
	`;return i.precision==="highp"?t+=`
#define HIGH_PRECISION`:i.precision==="mediump"?t+=`
#define MEDIUM_PRECISION`:i.precision==="lowp"&&(t+=`
#define LOW_PRECISION`),t}function Ip(i){let t="SHADOWMAP_TYPE_BASIC";return i.shadowMapType===Vc?t="SHADOWMAP_TYPE_PCF":i.shadowMapType===El?t="SHADOWMAP_TYPE_PCF_SOFT":i.shadowMapType===Be&&(t="SHADOWMAP_TYPE_VSM"),t}function Pp(i){let t="ENVMAP_TYPE_CUBE";if(i.envMap)switch(i.envMapMode){case di:case fi:t="ENVMAP_TYPE_CUBE";break;case sr:t="ENVMAP_TYPE_CUBE_UV";break}return t}function Lp(i){let t="ENVMAP_MODE_REFLECTION";if(i.envMap)switch(i.envMapMode){case fi:t="ENVMAP_MODE_REFRACTION";break}return t}function Dp(i){let t="ENVMAP_BLENDING_NONE";if(i.envMap)switch(i.combine){case Hc:t="ENVMAP_BLENDING_MULTIPLY";break;case Gl:t="ENVMAP_BLENDING_MIX";break;case Wl:t="ENVMAP_BLENDING_ADD";break}return t}function Up(i){let t=i.envMapCubeUVHeight;if(t===null)return null;let e=Math.log2(t)-2,n=1/t;return{texelWidth:1/(3*Math.max(Math.pow(2,e),7*16)),texelHeight:n,maxMip:e}}function Np(i,t,e,n){let s=i.getContext(),r=e.defines,a=e.vertexShader,o=e.fragmentShader,c=Ip(e),l=Pp(e),h=Lp(e),u=Dp(e),f=Up(e),p=Sp(e),g=bp(r),x=s.createProgram(),m,d,T=e.glslVersion?"#version "+e.glslVersion+`
`:"";e.isRawShaderMaterial?(m=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g].filter(Li).join(`
`),m.length>0&&(m+=`
`),d=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g].filter(Li).join(`
`),d.length>0&&(d+=`
`)):(m=[Ic(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g,e.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",e.batching?"#define USE_BATCHING":"",e.batchingColor?"#define USE_BATCHING_COLOR":"",e.instancing?"#define USE_INSTANCING":"",e.instancingColor?"#define USE_INSTANCING_COLOR":"",e.instancingMorph?"#define USE_INSTANCING_MORPH":"",e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.map?"#define USE_MAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+h:"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.displacementMap?"#define USE_DISPLACEMENTMAP":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.mapUv?"#define MAP_UV "+e.mapUv:"",e.alphaMapUv?"#define ALPHAMAP_UV "+e.alphaMapUv:"",e.lightMapUv?"#define LIGHTMAP_UV "+e.lightMapUv:"",e.aoMapUv?"#define AOMAP_UV "+e.aoMapUv:"",e.emissiveMapUv?"#define EMISSIVEMAP_UV "+e.emissiveMapUv:"",e.bumpMapUv?"#define BUMPMAP_UV "+e.bumpMapUv:"",e.normalMapUv?"#define NORMALMAP_UV "+e.normalMapUv:"",e.displacementMapUv?"#define DISPLACEMENTMAP_UV "+e.displacementMapUv:"",e.metalnessMapUv?"#define METALNESSMAP_UV "+e.metalnessMapUv:"",e.roughnessMapUv?"#define ROUGHNESSMAP_UV "+e.roughnessMapUv:"",e.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+e.anisotropyMapUv:"",e.clearcoatMapUv?"#define CLEARCOATMAP_UV "+e.clearcoatMapUv:"",e.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+e.clearcoatNormalMapUv:"",e.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+e.clearcoatRoughnessMapUv:"",e.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+e.iridescenceMapUv:"",e.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+e.iridescenceThicknessMapUv:"",e.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+e.sheenColorMapUv:"",e.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+e.sheenRoughnessMapUv:"",e.specularMapUv?"#define SPECULARMAP_UV "+e.specularMapUv:"",e.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+e.specularColorMapUv:"",e.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+e.specularIntensityMapUv:"",e.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+e.transmissionMapUv:"",e.thicknessMapUv?"#define THICKNESSMAP_UV "+e.thicknessMapUv:"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.flatShading?"#define FLAT_SHADED":"",e.skinning?"#define USE_SKINNING":"",e.morphTargets?"#define USE_MORPHTARGETS":"",e.morphNormals&&e.flatShading===!1?"#define USE_MORPHNORMALS":"",e.morphColors?"#define USE_MORPHCOLORS":"",e.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+e.morphTextureStride:"",e.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+e.morphTargetsCount:"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+c:"",e.sizeAttenuation?"#define USE_SIZEATTENUATION":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",e.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(Li).join(`
`),d=[Ic(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g,e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",e.map?"#define USE_MAP":"",e.matcap?"#define USE_MATCAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+l:"",e.envMap?"#define "+h:"",e.envMap?"#define "+u:"",f?"#define CUBEUV_TEXEL_WIDTH "+f.texelWidth:"",f?"#define CUBEUV_TEXEL_HEIGHT "+f.texelHeight:"",f?"#define CUBEUV_MAX_MIP "+f.maxMip+".0":"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoat?"#define USE_CLEARCOAT":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.dispersion?"#define USE_DISPERSION":"",e.iridescence?"#define USE_IRIDESCENCE":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaTest?"#define USE_ALPHATEST":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.sheen?"#define USE_SHEEN":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors||e.instancingColor||e.batchingColor?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.gradientMap?"#define USE_GRADIENTMAP":"",e.flatShading?"#define FLAT_SHADED":"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+c:"",e.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",e.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",e.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",e.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",e.toneMapping!==yn?"#define TONE_MAPPING":"",e.toneMapping!==yn?kt.tonemapping_pars_fragment:"",e.toneMapping!==yn?yp("toneMapping",e.toneMapping):"",e.dithering?"#define DITHERING":"",e.opaque?"#define OPAQUE":"",kt.colorspace_pars_fragment,vp("linearToOutputTexel",e.outputColorSpace),Mp(),e.useDepthPacking?"#define DEPTH_PACKING "+e.depthPacking:"",`
`].filter(Li).join(`
`)),a=za(a),a=Ac(a,e),a=Cc(a,e),o=za(o),o=Ac(o,e),o=Cc(o,e),a=Rc(a),o=Rc(o),e.isRawShaderMaterial!==!0&&(T=`#version 300 es
`,m=[p,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+m,d=["#define varying in",e.glslVersion===Wo?"":"layout(location = 0) out highp vec4 pc_fragColor;",e.glslVersion===Wo?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+d);let b=T+m+a,v=T+d+o,N=Ec(s,s.VERTEX_SHADER,b),A=Ec(s,s.FRAGMENT_SHADER,v);s.attachShader(x,N),s.attachShader(x,A),e.index0AttributeName!==void 0?s.bindAttribLocation(x,0,e.index0AttributeName):e.morphTargets===!0&&s.bindAttribLocation(x,0,"position"),s.linkProgram(x);function R(C){if(i.debug.checkShaderErrors){let H=s.getProgramInfoLog(x).trim(),O=s.getShaderInfoLog(N).trim(),k=s.getShaderInfoLog(A).trim(),Z=!0,V=!0;if(s.getProgramParameter(x,s.LINK_STATUS)===!1)if(Z=!1,typeof i.debug.onShaderError=="function")i.debug.onShaderError(s,x,N,A);else{let tt=wc(s,N,"vertex"),G=wc(s,A,"fragment");console.error("THREE.WebGLProgram: Shader Error "+s.getError()+" - VALIDATE_STATUS "+s.getProgramParameter(x,s.VALIDATE_STATUS)+`

Material Name: `+C.name+`
Material Type: `+C.type+`

Program Info Log: `+H+`
`+tt+`
`+G)}else H!==""?console.warn("THREE.WebGLProgram: Program Info Log:",H):(O===""||k==="")&&(V=!1);V&&(C.diagnostics={runnable:Z,programLog:H,vertexShader:{log:O,prefix:m},fragmentShader:{log:k,prefix:d}})}s.deleteShader(N),s.deleteShader(A),P=new hi(s,x),S=Ep(s,x)}let P;this.getUniforms=function(){return P===void 0&&R(this),P};let S;this.getAttributes=function(){return S===void 0&&R(this),S};let y=e.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return y===!1&&(y=s.getProgramParameter(x,mp)),y},this.destroy=function(){n.releaseStatesOfProgram(this),s.deleteProgram(x),this.program=void 0},this.type=e.shaderType,this.name=e.shaderName,this.id=gp++,this.cacheKey=t,this.usedTimes=1,this.program=x,this.vertexShader=N,this.fragmentShader=A,this}var Fp=0,ka=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(t){let e=t.vertexShader,n=t.fragmentShader,s=this._getShaderStage(e),r=this._getShaderStage(n),a=this._getShaderCacheForMaterial(t);return a.has(s)===!1&&(a.add(s),s.usedTimes++),a.has(r)===!1&&(a.add(r),r.usedTimes++),this}remove(t){let e=this.materialCache.get(t);for(let n of e)n.usedTimes--,n.usedTimes===0&&this.shaderCache.delete(n.code);return this.materialCache.delete(t),this}getVertexShaderID(t){return this._getShaderStage(t.vertexShader).id}getFragmentShaderID(t){return this._getShaderStage(t.fragmentShader).id}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(t){let e=this.materialCache,n=e.get(t);return n===void 0&&(n=new Set,e.set(t,n)),n}_getShaderStage(t){let e=this.shaderCache,n=e.get(t);return n===void 0&&(n=new Va(t),e.set(t,n)),n}},Va=class{constructor(t){this.id=Fp++,this.code=t,this.usedTimes=0}};function Op(i,t,e,n,s,r,a){let o=new Ls,c=new ka,l=new Set,h=[],u=s.logarithmicDepthBuffer,f=s.vertexTextures,p=s.precision,g={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distanceRGBA",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function x(S){return l.add(S),S===0?"uv":`uv${S}`}function m(S,y,C,H,O){let k=H.fog,Z=O.geometry,V=S.isMeshStandardMaterial?H.environment:null,tt=(S.isMeshStandardMaterial?e:t).get(S.envMap||V),G=tt&&tt.mapping===sr?tt.image.height:null,ot=g[S.type];S.precision!==null&&(p=s.getMaxPrecision(S.precision),p!==S.precision&&console.warn("THREE.WebGLProgram.getParameters:",S.precision,"not supported, using",p,"instead."));let pt=Z.morphAttributes.position||Z.morphAttributes.normal||Z.morphAttributes.color,yt=pt!==void 0?pt.length:0,Nt=0;Z.morphAttributes.position!==void 0&&(Nt=1),Z.morphAttributes.normal!==void 0&&(Nt=2),Z.morphAttributes.color!==void 0&&(Nt=3);let Yt,Y,nt,Mt;if(ot){let $t=We[ot];Yt=$t.vertexShader,Y=$t.fragmentShader}else Yt=S.vertexShader,Y=S.fragmentShader,c.update(S),nt=c.getVertexShaderID(S),Mt=c.getFragmentShaderID(S);let st=i.getRenderTarget(),Ct=i.state.buffers.depth.getReversed(),Dt=O.isInstancedMesh===!0,Pt=O.isBatchedMesh===!0,Wt=!!S.map,$=!!S.matcap,et=!!tt,w=!!S.aoMap,wt=!!S.lightMap,Q=!!S.bumpMap,_t=!!S.normalMap,at=!!S.displacementMap,Rt=!!S.emissiveMap,mt=!!S.metalnessMap,E=!!S.roughnessMap,_=S.anisotropy>0,F=S.clearcoat>0,X=S.dispersion>0,K=S.iridescence>0,q=S.sheen>0,St=S.transmission>0,lt=_&&!!S.anisotropyMap,gt=F&&!!S.clearcoatMap,Ht=F&&!!S.clearcoatNormalMap,j=F&&!!S.clearcoatRoughnessMap,xt=K&&!!S.iridescenceMap,It=K&&!!S.iridescenceThicknessMap,Lt=q&&!!S.sheenColorMap,vt=q&&!!S.sheenRoughnessMap,Gt=!!S.specularMap,zt=!!S.specularColorMap,Qt=!!S.specularIntensityMap,I=St&&!!S.transmissionMap,ht=St&&!!S.thicknessMap,W=!!S.gradientMap,J=!!S.alphaMap,ft=S.alphaTest>0,ut=!!S.alphaHash,Ft=!!S.extensions,re=yn;S.toneMapped&&(st===null||st.isXRRenderTarget===!0)&&(re=i.toneMapping);let fe={shaderID:ot,shaderType:S.type,shaderName:S.name,vertexShader:Yt,fragmentShader:Y,defines:S.defines,customVertexShaderID:nt,customFragmentShaderID:Mt,isRawShaderMaterial:S.isRawShaderMaterial===!0,glslVersion:S.glslVersion,precision:p,batching:Pt,batchingColor:Pt&&O._colorsTexture!==null,instancing:Dt,instancingColor:Dt&&O.instanceColor!==null,instancingMorph:Dt&&O.morphTexture!==null,supportsVertexTextures:f,outputColorSpace:st===null?i.outputColorSpace:st.isXRRenderTarget===!0?st.texture.colorSpace:Mi,alphaToCoverage:!!S.alphaToCoverage,map:Wt,matcap:$,envMap:et,envMapMode:et&&tt.mapping,envMapCubeUVHeight:G,aoMap:w,lightMap:wt,bumpMap:Q,normalMap:_t,displacementMap:f&&at,emissiveMap:Rt,normalMapObjectSpace:_t&&S.normalMapType===th,normalMapTangentSpace:_t&&S.normalMapType===tl,metalnessMap:mt,roughnessMap:E,anisotropy:_,anisotropyMap:lt,clearcoat:F,clearcoatMap:gt,clearcoatNormalMap:Ht,clearcoatRoughnessMap:j,dispersion:X,iridescence:K,iridescenceMap:xt,iridescenceThicknessMap:It,sheen:q,sheenColorMap:Lt,sheenRoughnessMap:vt,specularMap:Gt,specularColorMap:zt,specularIntensityMap:Qt,transmission:St,transmissionMap:I,thicknessMap:ht,gradientMap:W,opaque:S.transparent===!1&&S.blending===oi&&S.alphaToCoverage===!1,alphaMap:J,alphaTest:ft,alphaHash:ut,combine:S.combine,mapUv:Wt&&x(S.map.channel),aoMapUv:w&&x(S.aoMap.channel),lightMapUv:wt&&x(S.lightMap.channel),bumpMapUv:Q&&x(S.bumpMap.channel),normalMapUv:_t&&x(S.normalMap.channel),displacementMapUv:at&&x(S.displacementMap.channel),emissiveMapUv:Rt&&x(S.emissiveMap.channel),metalnessMapUv:mt&&x(S.metalnessMap.channel),roughnessMapUv:E&&x(S.roughnessMap.channel),anisotropyMapUv:lt&&x(S.anisotropyMap.channel),clearcoatMapUv:gt&&x(S.clearcoatMap.channel),clearcoatNormalMapUv:Ht&&x(S.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:j&&x(S.clearcoatRoughnessMap.channel),iridescenceMapUv:xt&&x(S.iridescenceMap.channel),iridescenceThicknessMapUv:It&&x(S.iridescenceThicknessMap.channel),sheenColorMapUv:Lt&&x(S.sheenColorMap.channel),sheenRoughnessMapUv:vt&&x(S.sheenRoughnessMap.channel),specularMapUv:Gt&&x(S.specularMap.channel),specularColorMapUv:zt&&x(S.specularColorMap.channel),specularIntensityMapUv:Qt&&x(S.specularIntensityMap.channel),transmissionMapUv:I&&x(S.transmissionMap.channel),thicknessMapUv:ht&&x(S.thicknessMap.channel),alphaMapUv:J&&x(S.alphaMap.channel),vertexTangents:!!Z.attributes.tangent&&(_t||_),vertexColors:S.vertexColors,vertexAlphas:S.vertexColors===!0&&!!Z.attributes.color&&Z.attributes.color.itemSize===4,pointsUvs:O.isPoints===!0&&!!Z.attributes.uv&&(Wt||J),fog:!!k,useFog:S.fog===!0,fogExp2:!!k&&k.isFogExp2,flatShading:S.flatShading===!0,sizeAttenuation:S.sizeAttenuation===!0,logarithmicDepthBuffer:u,reverseDepthBuffer:Ct,skinning:O.isSkinnedMesh===!0,morphTargets:Z.morphAttributes.position!==void 0,morphNormals:Z.morphAttributes.normal!==void 0,morphColors:Z.morphAttributes.color!==void 0,morphTargetsCount:yt,morphTextureStride:Nt,numDirLights:y.directional.length,numPointLights:y.point.length,numSpotLights:y.spot.length,numSpotLightMaps:y.spotLightMap.length,numRectAreaLights:y.rectArea.length,numHemiLights:y.hemi.length,numDirLightShadows:y.directionalShadowMap.length,numPointLightShadows:y.pointShadowMap.length,numSpotLightShadows:y.spotShadowMap.length,numSpotLightShadowsWithMaps:y.numSpotLightShadowsWithMaps,numLightProbes:y.numLightProbes,numClippingPlanes:a.numPlanes,numClipIntersection:a.numIntersection,dithering:S.dithering,shadowMapEnabled:i.shadowMap.enabled&&C.length>0,shadowMapType:i.shadowMap.type,toneMapping:re,decodeVideoTexture:Wt&&S.map.isVideoTexture===!0&&Xt.getTransfer(S.map.colorSpace)===Kt,decodeVideoTextureEmissive:Rt&&S.emissiveMap.isVideoTexture===!0&&Xt.getTransfer(S.emissiveMap.colorSpace)===Kt,premultipliedAlpha:S.premultipliedAlpha,doubleSided:S.side===ze,flipSided:S.side===ge,useDepthPacking:S.depthPacking>=0,depthPacking:S.depthPacking||0,index0AttributeName:S.index0AttributeName,extensionClipCullDistance:Ft&&S.extensions.clipCullDistance===!0&&n.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(Ft&&S.extensions.multiDraw===!0||Pt)&&n.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:n.has("KHR_parallel_shader_compile"),customProgramCacheKey:S.customProgramCacheKey()};return fe.vertexUv1s=l.has(1),fe.vertexUv2s=l.has(2),fe.vertexUv3s=l.has(3),l.clear(),fe}function d(S){let y=[];if(S.shaderID?y.push(S.shaderID):(y.push(S.customVertexShaderID),y.push(S.customFragmentShaderID)),S.defines!==void 0)for(let C in S.defines)y.push(C),y.push(S.defines[C]);return S.isRawShaderMaterial===!1&&(T(y,S),b(y,S),y.push(i.outputColorSpace)),y.push(S.customProgramCacheKey),y.join()}function T(S,y){S.push(y.precision),S.push(y.outputColorSpace),S.push(y.envMapMode),S.push(y.envMapCubeUVHeight),S.push(y.mapUv),S.push(y.alphaMapUv),S.push(y.lightMapUv),S.push(y.aoMapUv),S.push(y.bumpMapUv),S.push(y.normalMapUv),S.push(y.displacementMapUv),S.push(y.emissiveMapUv),S.push(y.metalnessMapUv),S.push(y.roughnessMapUv),S.push(y.anisotropyMapUv),S.push(y.clearcoatMapUv),S.push(y.clearcoatNormalMapUv),S.push(y.clearcoatRoughnessMapUv),S.push(y.iridescenceMapUv),S.push(y.iridescenceThicknessMapUv),S.push(y.sheenColorMapUv),S.push(y.sheenRoughnessMapUv),S.push(y.specularMapUv),S.push(y.specularColorMapUv),S.push(y.specularIntensityMapUv),S.push(y.transmissionMapUv),S.push(y.thicknessMapUv),S.push(y.combine),S.push(y.fogExp2),S.push(y.sizeAttenuation),S.push(y.morphTargetsCount),S.push(y.morphAttributeCount),S.push(y.numDirLights),S.push(y.numPointLights),S.push(y.numSpotLights),S.push(y.numSpotLightMaps),S.push(y.numHemiLights),S.push(y.numRectAreaLights),S.push(y.numDirLightShadows),S.push(y.numPointLightShadows),S.push(y.numSpotLightShadows),S.push(y.numSpotLightShadowsWithMaps),S.push(y.numLightProbes),S.push(y.shadowMapType),S.push(y.toneMapping),S.push(y.numClippingPlanes),S.push(y.numClipIntersection),S.push(y.depthPacking)}function b(S,y){o.disableAll(),y.supportsVertexTextures&&o.enable(0),y.instancing&&o.enable(1),y.instancingColor&&o.enable(2),y.instancingMorph&&o.enable(3),y.matcap&&o.enable(4),y.envMap&&o.enable(5),y.normalMapObjectSpace&&o.enable(6),y.normalMapTangentSpace&&o.enable(7),y.clearcoat&&o.enable(8),y.iridescence&&o.enable(9),y.alphaTest&&o.enable(10),y.vertexColors&&o.enable(11),y.vertexAlphas&&o.enable(12),y.vertexUv1s&&o.enable(13),y.vertexUv2s&&o.enable(14),y.vertexUv3s&&o.enable(15),y.vertexTangents&&o.enable(16),y.anisotropy&&o.enable(17),y.alphaHash&&o.enable(18),y.batching&&o.enable(19),y.dispersion&&o.enable(20),y.batchingColor&&o.enable(21),S.push(o.mask),o.disableAll(),y.fog&&o.enable(0),y.useFog&&o.enable(1),y.flatShading&&o.enable(2),y.logarithmicDepthBuffer&&o.enable(3),y.reverseDepthBuffer&&o.enable(4),y.skinning&&o.enable(5),y.morphTargets&&o.enable(6),y.morphNormals&&o.enable(7),y.morphColors&&o.enable(8),y.premultipliedAlpha&&o.enable(9),y.shadowMapEnabled&&o.enable(10),y.doubleSided&&o.enable(11),y.flipSided&&o.enable(12),y.useDepthPacking&&o.enable(13),y.dithering&&o.enable(14),y.transmission&&o.enable(15),y.sheen&&o.enable(16),y.opaque&&o.enable(17),y.pointsUvs&&o.enable(18),y.decodeVideoTexture&&o.enable(19),y.decodeVideoTextureEmissive&&o.enable(20),y.alphaToCoverage&&o.enable(21),S.push(o.mask)}function v(S){let y=g[S.type],C;if(y){let H=We[y];C=wh.clone(H.uniforms)}else C=S.uniforms;return C}function N(S,y){let C;for(let H=0,O=h.length;H<O;H++){let k=h[H];if(k.cacheKey===y){C=k,++C.usedTimes;break}}return C===void 0&&(C=new Np(i,y,S,r),h.push(C)),C}function A(S){if(--S.usedTimes===0){let y=h.indexOf(S);h[y]=h[h.length-1],h.pop(),S.destroy()}}function R(S){c.remove(S)}function P(){c.dispose()}return{getParameters:m,getProgramCacheKey:d,getUniforms:v,acquireProgram:N,releaseProgram:A,releaseShaderCache:R,programs:h,dispose:P}}function Bp(){let i=new WeakMap;function t(a){return i.has(a)}function e(a){let o=i.get(a);return o===void 0&&(o={},i.set(a,o)),o}function n(a){i.delete(a)}function s(a,o,c){i.get(a)[o]=c}function r(){i=new WeakMap}return{has:t,get:e,remove:n,update:s,dispose:r}}function zp(i,t){return i.groupOrder!==t.groupOrder?i.groupOrder-t.groupOrder:i.renderOrder!==t.renderOrder?i.renderOrder-t.renderOrder:i.material.id!==t.material.id?i.material.id-t.material.id:i.z!==t.z?i.z-t.z:i.id-t.id}function Pc(i,t){return i.groupOrder!==t.groupOrder?i.groupOrder-t.groupOrder:i.renderOrder!==t.renderOrder?i.renderOrder-t.renderOrder:i.z!==t.z?t.z-i.z:i.id-t.id}function Lc(){let i=[],t=0,e=[],n=[],s=[];function r(){t=0,e.length=0,n.length=0,s.length=0}function a(u,f,p,g,x,m){let d=i[t];return d===void 0?(d={id:u.id,object:u,geometry:f,material:p,groupOrder:g,renderOrder:u.renderOrder,z:x,group:m},i[t]=d):(d.id=u.id,d.object=u,d.geometry=f,d.material=p,d.groupOrder=g,d.renderOrder=u.renderOrder,d.z=x,d.group=m),t++,d}function o(u,f,p,g,x,m){let d=a(u,f,p,g,x,m);p.transmission>0?n.push(d):p.transparent===!0?s.push(d):e.push(d)}function c(u,f,p,g,x,m){let d=a(u,f,p,g,x,m);p.transmission>0?n.unshift(d):p.transparent===!0?s.unshift(d):e.unshift(d)}function l(u,f){e.length>1&&e.sort(u||zp),n.length>1&&n.sort(f||Pc),s.length>1&&s.sort(f||Pc)}function h(){for(let u=t,f=i.length;u<f;u++){let p=i[u];if(p.id===null)break;p.id=null,p.object=null,p.geometry=null,p.material=null,p.group=null}}return{opaque:e,transmissive:n,transparent:s,init:r,push:o,unshift:c,finish:h,sort:l}}function kp(){let i=new WeakMap;function t(n,s){let r=i.get(n),a;return r===void 0?(a=new Lc,i.set(n,[a])):s>=r.length?(a=new Lc,r.push(a)):a=r[s],a}function e(){i=new WeakMap}return{get:t,dispose:e}}function Vp(){let i={};return{get:function(t){if(i[t.id]!==void 0)return i[t.id];let e;switch(t.type){case"DirectionalLight":e={direction:new L,color:new Vt};break;case"SpotLight":e={position:new L,direction:new L,color:new Vt,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":e={position:new L,color:new Vt,distance:0,decay:0};break;case"HemisphereLight":e={direction:new L,skyColor:new Vt,groundColor:new Vt};break;case"RectAreaLight":e={color:new Vt,position:new L,halfWidth:new L,halfHeight:new L};break}return i[t.id]=e,e}}}function Hp(){let i={};return{get:function(t){if(i[t.id]!==void 0)return i[t.id];let e;switch(t.type){case"DirectionalLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new rt};break;case"SpotLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new rt};break;case"PointLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new rt,shadowCameraNear:1,shadowCameraFar:1e3};break}return i[t.id]=e,e}}}var Gp=0;function Wp(i,t){return(t.castShadow?2:0)-(i.castShadow?2:0)+(t.map?1:0)-(i.map?1:0)}function Xp(i){let t=new Vp,e=Hp(),n={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let l=0;l<9;l++)n.probe.push(new L);let s=new L,r=new oe,a=new oe;function o(l){let h=0,u=0,f=0;for(let S=0;S<9;S++)n.probe[S].set(0,0,0);let p=0,g=0,x=0,m=0,d=0,T=0,b=0,v=0,N=0,A=0,R=0;l.sort(Wp);for(let S=0,y=l.length;S<y;S++){let C=l[S],H=C.color,O=C.intensity,k=C.distance,Z=C.shadow&&C.shadow.map?C.shadow.map.texture:null;if(C.isAmbientLight)h+=H.r*O,u+=H.g*O,f+=H.b*O;else if(C.isLightProbe){for(let V=0;V<9;V++)n.probe[V].addScaledVector(C.sh.coefficients[V],O);R++}else if(C.isDirectionalLight){let V=t.get(C);if(V.color.copy(C.color).multiplyScalar(C.intensity),C.castShadow){let tt=C.shadow,G=e.get(C);G.shadowIntensity=tt.intensity,G.shadowBias=tt.bias,G.shadowNormalBias=tt.normalBias,G.shadowRadius=tt.radius,G.shadowMapSize=tt.mapSize,n.directionalShadow[p]=G,n.directionalShadowMap[p]=Z,n.directionalShadowMatrix[p]=C.shadow.matrix,T++}n.directional[p]=V,p++}else if(C.isSpotLight){let V=t.get(C);V.position.setFromMatrixPosition(C.matrixWorld),V.color.copy(H).multiplyScalar(O),V.distance=k,V.coneCos=Math.cos(C.angle),V.penumbraCos=Math.cos(C.angle*(1-C.penumbra)),V.decay=C.decay,n.spot[x]=V;let tt=C.shadow;if(C.map&&(n.spotLightMap[N]=C.map,N++,tt.updateMatrices(C),C.castShadow&&A++),n.spotLightMatrix[x]=tt.matrix,C.castShadow){let G=e.get(C);G.shadowIntensity=tt.intensity,G.shadowBias=tt.bias,G.shadowNormalBias=tt.normalBias,G.shadowRadius=tt.radius,G.shadowMapSize=tt.mapSize,n.spotShadow[x]=G,n.spotShadowMap[x]=Z,v++}x++}else if(C.isRectAreaLight){let V=t.get(C);V.color.copy(H).multiplyScalar(O),V.halfWidth.set(C.width*.5,0,0),V.halfHeight.set(0,C.height*.5,0),n.rectArea[m]=V,m++}else if(C.isPointLight){let V=t.get(C);if(V.color.copy(C.color).multiplyScalar(C.intensity),V.distance=C.distance,V.decay=C.decay,C.castShadow){let tt=C.shadow,G=e.get(C);G.shadowIntensity=tt.intensity,G.shadowBias=tt.bias,G.shadowNormalBias=tt.normalBias,G.shadowRadius=tt.radius,G.shadowMapSize=tt.mapSize,G.shadowCameraNear=tt.camera.near,G.shadowCameraFar=tt.camera.far,n.pointShadow[g]=G,n.pointShadowMap[g]=Z,n.pointShadowMatrix[g]=C.shadow.matrix,b++}n.point[g]=V,g++}else if(C.isHemisphereLight){let V=t.get(C);V.skyColor.copy(C.color).multiplyScalar(O),V.groundColor.copy(C.groundColor).multiplyScalar(O),n.hemi[d]=V,d++}}m>0&&(i.has("OES_texture_float_linear")===!0?(n.rectAreaLTC1=ct.LTC_FLOAT_1,n.rectAreaLTC2=ct.LTC_FLOAT_2):(n.rectAreaLTC1=ct.LTC_HALF_1,n.rectAreaLTC2=ct.LTC_HALF_2)),n.ambient[0]=h,n.ambient[1]=u,n.ambient[2]=f;let P=n.hash;(P.directionalLength!==p||P.pointLength!==g||P.spotLength!==x||P.rectAreaLength!==m||P.hemiLength!==d||P.numDirectionalShadows!==T||P.numPointShadows!==b||P.numSpotShadows!==v||P.numSpotMaps!==N||P.numLightProbes!==R)&&(n.directional.length=p,n.spot.length=x,n.rectArea.length=m,n.point.length=g,n.hemi.length=d,n.directionalShadow.length=T,n.directionalShadowMap.length=T,n.pointShadow.length=b,n.pointShadowMap.length=b,n.spotShadow.length=v,n.spotShadowMap.length=v,n.directionalShadowMatrix.length=T,n.pointShadowMatrix.length=b,n.spotLightMatrix.length=v+N-A,n.spotLightMap.length=N,n.numSpotLightShadowsWithMaps=A,n.numLightProbes=R,P.directionalLength=p,P.pointLength=g,P.spotLength=x,P.rectAreaLength=m,P.hemiLength=d,P.numDirectionalShadows=T,P.numPointShadows=b,P.numSpotShadows=v,P.numSpotMaps=N,P.numLightProbes=R,n.version=Gp++)}function c(l,h){let u=0,f=0,p=0,g=0,x=0,m=h.matrixWorldInverse;for(let d=0,T=l.length;d<T;d++){let b=l[d];if(b.isDirectionalLight){let v=n.directional[u];v.direction.setFromMatrixPosition(b.matrixWorld),s.setFromMatrixPosition(b.target.matrixWorld),v.direction.sub(s),v.direction.transformDirection(m),u++}else if(b.isSpotLight){let v=n.spot[p];v.position.setFromMatrixPosition(b.matrixWorld),v.position.applyMatrix4(m),v.direction.setFromMatrixPosition(b.matrixWorld),s.setFromMatrixPosition(b.target.matrixWorld),v.direction.sub(s),v.direction.transformDirection(m),p++}else if(b.isRectAreaLight){let v=n.rectArea[g];v.position.setFromMatrixPosition(b.matrixWorld),v.position.applyMatrix4(m),a.identity(),r.copy(b.matrixWorld),r.premultiply(m),a.extractRotation(r),v.halfWidth.set(b.width*.5,0,0),v.halfHeight.set(0,b.height*.5,0),v.halfWidth.applyMatrix4(a),v.halfHeight.applyMatrix4(a),g++}else if(b.isPointLight){let v=n.point[f];v.position.setFromMatrixPosition(b.matrixWorld),v.position.applyMatrix4(m),f++}else if(b.isHemisphereLight){let v=n.hemi[x];v.direction.setFromMatrixPosition(b.matrixWorld),v.direction.transformDirection(m),x++}}}return{setup:o,setupView:c,state:n}}function Dc(i){let t=new Xp(i),e=[],n=[];function s(h){l.camera=h,e.length=0,n.length=0}function r(h){e.push(h)}function a(h){n.push(h)}function o(){t.setup(e)}function c(h){t.setupView(e,h)}let l={lightsArray:e,shadowsArray:n,camera:null,lights:t,transmissionRenderTarget:{}};return{init:s,state:l,setupLights:o,setupLightsView:c,pushLight:r,pushShadow:a}}function qp(i){let t=new WeakMap;function e(s,r=0){let a=t.get(s),o;return a===void 0?(o=new Dc(i),t.set(s,[o])):r>=a.length?(o=new Dc(i),a.push(o)):o=a[r],o}function n(){t=new WeakMap}return{get:e,dispose:n}}var Ha=class extends bn{static get type(){return"MeshDepthMaterial"}constructor(t){super(),this.isMeshDepthMaterial=!0,this.depthPacking=Ql,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(t)}copy(t){return super.copy(t),this.depthPacking=t.depthPacking,this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this}},Ga=class extends bn{static get type(){return"MeshDistanceMaterial"}constructor(t){super(),this.isMeshDistanceMaterial=!0,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(t)}copy(t){return super.copy(t),this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this}},Yp=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,Zp=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
#include <packing>
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = unpackRGBATo2Half( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ) );
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = unpackRGBAToDepth( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ) );
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( squared_mean - mean * mean );
	gl_FragColor = pack2HalfToRGBA( vec2( mean, std_dev ) );
}`;function Jp(i,t,e){let n=new ki,s=new rt,r=new rt,a=new ae,o=new Ha({depthPacking:jl}),c=new Ga,l={},h=e.maxTextureSize,u={[qe]:ge,[ge]:qe,[ze]:ze},f=new Ze({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new rt},radius:{value:4}},vertexShader:Yp,fragmentShader:Zp}),p=f.clone();p.defines.HORIZONTAL_PASS=1;let g=new ve;g.setAttribute("position",new be(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let x=new Ce(g,f),m=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=Vc;let d=this.type;this.render=function(A,R,P){if(m.enabled===!1||m.autoUpdate===!1&&m.needsUpdate===!1||A.length===0)return;let S=i.getRenderTarget(),y=i.getActiveCubeFace(),C=i.getActiveMipmapLevel(),H=i.state;H.setBlending(vn),H.buffers.color.setClear(1,1,1,1),H.buffers.depth.setTest(!0),H.setScissorTest(!1);let O=d!==Be&&this.type===Be,k=d===Be&&this.type!==Be;for(let Z=0,V=A.length;Z<V;Z++){let tt=A[Z],G=tt.shadow;if(G===void 0){console.warn("THREE.WebGLShadowMap:",tt,"has no shadow.");continue}if(G.autoUpdate===!1&&G.needsUpdate===!1)continue;s.copy(G.mapSize);let ot=G.getFrameExtents();if(s.multiply(ot),r.copy(G.mapSize),(s.x>h||s.y>h)&&(s.x>h&&(r.x=Math.floor(h/ot.x),s.x=r.x*ot.x,G.mapSize.x=r.x),s.y>h&&(r.y=Math.floor(h/ot.y),s.y=r.y*ot.y,G.mapSize.y=r.y)),G.map===null||O===!0||k===!0){let yt=this.type!==Be?{minFilter:Ve,magFilter:Ve}:{};G.map!==null&&G.map.dispose(),G.map=new cn(s.x,s.y,yt),G.map.texture.name=tt.name+".shadowMap",G.camera.updateProjectionMatrix()}i.setRenderTarget(G.map),i.clear();let pt=G.getViewportCount();for(let yt=0;yt<pt;yt++){let Nt=G.getViewport(yt);a.set(r.x*Nt.x,r.y*Nt.y,r.x*Nt.z,r.y*Nt.w),H.viewport(a),G.updateMatrices(tt,yt),n=G.getFrustum(),v(R,P,G.camera,tt,this.type)}G.isPointLightShadow!==!0&&this.type===Be&&T(G,P),G.needsUpdate=!1}d=this.type,m.needsUpdate=!1,i.setRenderTarget(S,y,C)};function T(A,R){let P=t.update(x);f.defines.VSM_SAMPLES!==A.blurSamples&&(f.defines.VSM_SAMPLES=A.blurSamples,p.defines.VSM_SAMPLES=A.blurSamples,f.needsUpdate=!0,p.needsUpdate=!0),A.mapPass===null&&(A.mapPass=new cn(s.x,s.y)),f.uniforms.shadow_pass.value=A.map.texture,f.uniforms.resolution.value=A.mapSize,f.uniforms.radius.value=A.radius,i.setRenderTarget(A.mapPass),i.clear(),i.renderBufferDirect(R,null,P,f,x,null),p.uniforms.shadow_pass.value=A.mapPass.texture,p.uniforms.resolution.value=A.mapSize,p.uniforms.radius.value=A.radius,i.setRenderTarget(A.map),i.clear(),i.renderBufferDirect(R,null,P,p,x,null)}function b(A,R,P,S){let y=null,C=P.isPointLight===!0?A.customDistanceMaterial:A.customDepthMaterial;if(C!==void 0)y=C;else if(y=P.isPointLight===!0?c:o,i.localClippingEnabled&&R.clipShadows===!0&&Array.isArray(R.clippingPlanes)&&R.clippingPlanes.length!==0||R.displacementMap&&R.displacementScale!==0||R.alphaMap&&R.alphaTest>0||R.map&&R.alphaTest>0){let H=y.uuid,O=R.uuid,k=l[H];k===void 0&&(k={},l[H]=k);let Z=k[O];Z===void 0&&(Z=y.clone(),k[O]=Z,R.addEventListener("dispose",N)),y=Z}if(y.visible=R.visible,y.wireframe=R.wireframe,S===Be?y.side=R.shadowSide!==null?R.shadowSide:R.side:y.side=R.shadowSide!==null?R.shadowSide:u[R.side],y.alphaMap=R.alphaMap,y.alphaTest=R.alphaTest,y.map=R.map,y.clipShadows=R.clipShadows,y.clippingPlanes=R.clippingPlanes,y.clipIntersection=R.clipIntersection,y.displacementMap=R.displacementMap,y.displacementScale=R.displacementScale,y.displacementBias=R.displacementBias,y.wireframeLinewidth=R.wireframeLinewidth,y.linewidth=R.linewidth,P.isPointLight===!0&&y.isMeshDistanceMaterial===!0){let H=i.properties.get(y);H.light=P}return y}function v(A,R,P,S,y){if(A.visible===!1)return;if(A.layers.test(R.layers)&&(A.isMesh||A.isLine||A.isPoints)&&(A.castShadow||A.receiveShadow&&y===Be)&&(!A.frustumCulled||n.intersectsObject(A))){A.modelViewMatrix.multiplyMatrices(P.matrixWorldInverse,A.matrixWorld);let O=t.update(A),k=A.material;if(Array.isArray(k)){let Z=O.groups;for(let V=0,tt=Z.length;V<tt;V++){let G=Z[V],ot=k[G.materialIndex];if(ot&&ot.visible){let pt=b(A,ot,S,y);A.onBeforeShadow(i,A,R,P,O,pt,G),i.renderBufferDirect(P,null,O,pt,A,G),A.onAfterShadow(i,A,R,P,O,pt,G)}}}else if(k.visible){let Z=b(A,k,S,y);A.onBeforeShadow(i,A,R,P,O,Z,null),i.renderBufferDirect(P,null,O,Z,A,null),A.onAfterShadow(i,A,R,P,O,Z,null)}}let H=A.children;for(let O=0,k=H.length;O<k;O++)v(H[O],R,P,S,y)}function N(A){A.target.removeEventListener("dispose",N);for(let P in l){let S=l[P],y=A.target.uuid;y in S&&(S[y].dispose(),delete S[y])}}}var $p={[qr]:Yr,[Zr]:Kr,[Jr]:Qr,[ui]:$r,[Yr]:qr,[Kr]:Zr,[Qr]:Jr,[$r]:ui};function Kp(i,t){function e(){let I=!1,ht=new ae,W=null,J=new ae(0,0,0,0);return{setMask:function(ft){W!==ft&&!I&&(i.colorMask(ft,ft,ft,ft),W=ft)},setLocked:function(ft){I=ft},setClear:function(ft,ut,Ft,re,fe){fe===!0&&(ft*=re,ut*=re,Ft*=re),ht.set(ft,ut,Ft,re),J.equals(ht)===!1&&(i.clearColor(ft,ut,Ft,re),J.copy(ht))},reset:function(){I=!1,W=null,J.set(-1,0,0,0)}}}function n(){let I=!1,ht=!1,W=null,J=null,ft=null;return{setReversed:function(ut){if(ht!==ut){let Ft=t.get("EXT_clip_control");ht?Ft.clipControlEXT(Ft.LOWER_LEFT_EXT,Ft.ZERO_TO_ONE_EXT):Ft.clipControlEXT(Ft.LOWER_LEFT_EXT,Ft.NEGATIVE_ONE_TO_ONE_EXT);let re=ft;ft=null,this.setClear(re)}ht=ut},getReversed:function(){return ht},setTest:function(ut){ut?st(i.DEPTH_TEST):Ct(i.DEPTH_TEST)},setMask:function(ut){W!==ut&&!I&&(i.depthMask(ut),W=ut)},setFunc:function(ut){if(ht&&(ut=$p[ut]),J!==ut){switch(ut){case qr:i.depthFunc(i.NEVER);break;case Yr:i.depthFunc(i.ALWAYS);break;case Zr:i.depthFunc(i.LESS);break;case ui:i.depthFunc(i.LEQUAL);break;case Jr:i.depthFunc(i.EQUAL);break;case $r:i.depthFunc(i.GEQUAL);break;case Kr:i.depthFunc(i.GREATER);break;case Qr:i.depthFunc(i.NOTEQUAL);break;default:i.depthFunc(i.LEQUAL)}J=ut}},setLocked:function(ut){I=ut},setClear:function(ut){ft!==ut&&(ht&&(ut=1-ut),i.clearDepth(ut),ft=ut)},reset:function(){I=!1,W=null,J=null,ft=null,ht=!1}}}function s(){let I=!1,ht=null,W=null,J=null,ft=null,ut=null,Ft=null,re=null,fe=null;return{setTest:function($t){I||($t?st(i.STENCIL_TEST):Ct(i.STENCIL_TEST))},setMask:function($t){ht!==$t&&!I&&(i.stencilMask($t),ht=$t)},setFunc:function($t,De,Je){(W!==$t||J!==De||ft!==Je)&&(i.stencilFunc($t,De,Je),W=$t,J=De,ft=Je)},setOp:function($t,De,Je){(ut!==$t||Ft!==De||re!==Je)&&(i.stencilOp($t,De,Je),ut=$t,Ft=De,re=Je)},setLocked:function($t){I=$t},setClear:function($t){fe!==$t&&(i.clearStencil($t),fe=$t)},reset:function(){I=!1,ht=null,W=null,J=null,ft=null,ut=null,Ft=null,re=null,fe=null}}}let r=new e,a=new n,o=new s,c=new WeakMap,l=new WeakMap,h={},u={},f=new WeakMap,p=[],g=null,x=!1,m=null,d=null,T=null,b=null,v=null,N=null,A=null,R=new Vt(0,0,0),P=0,S=!1,y=null,C=null,H=null,O=null,k=null,Z=i.getParameter(i.MAX_COMBINED_TEXTURE_IMAGE_UNITS),V=!1,tt=0,G=i.getParameter(i.VERSION);G.indexOf("WebGL")!==-1?(tt=parseFloat(/^WebGL (\d)/.exec(G)[1]),V=tt>=1):G.indexOf("OpenGL ES")!==-1&&(tt=parseFloat(/^OpenGL ES (\d)/.exec(G)[1]),V=tt>=2);let ot=null,pt={},yt=i.getParameter(i.SCISSOR_BOX),Nt=i.getParameter(i.VIEWPORT),Yt=new ae().fromArray(yt),Y=new ae().fromArray(Nt);function nt(I,ht,W,J){let ft=new Uint8Array(4),ut=i.createTexture();i.bindTexture(I,ut),i.texParameteri(I,i.TEXTURE_MIN_FILTER,i.NEAREST),i.texParameteri(I,i.TEXTURE_MAG_FILTER,i.NEAREST);for(let Ft=0;Ft<W;Ft++)I===i.TEXTURE_3D||I===i.TEXTURE_2D_ARRAY?i.texImage3D(ht,0,i.RGBA,1,1,J,0,i.RGBA,i.UNSIGNED_BYTE,ft):i.texImage2D(ht+Ft,0,i.RGBA,1,1,0,i.RGBA,i.UNSIGNED_BYTE,ft);return ut}let Mt={};Mt[i.TEXTURE_2D]=nt(i.TEXTURE_2D,i.TEXTURE_2D,1),Mt[i.TEXTURE_CUBE_MAP]=nt(i.TEXTURE_CUBE_MAP,i.TEXTURE_CUBE_MAP_POSITIVE_X,6),Mt[i.TEXTURE_2D_ARRAY]=nt(i.TEXTURE_2D_ARRAY,i.TEXTURE_2D_ARRAY,1,1),Mt[i.TEXTURE_3D]=nt(i.TEXTURE_3D,i.TEXTURE_3D,1,1),r.setClear(0,0,0,1),a.setClear(1),o.setClear(0),st(i.DEPTH_TEST),a.setFunc(ui),Q(!1),_t(No),st(i.CULL_FACE),w(vn);function st(I){h[I]!==!0&&(i.enable(I),h[I]=!0)}function Ct(I){h[I]!==!1&&(i.disable(I),h[I]=!1)}function Dt(I,ht){return u[I]!==ht?(i.bindFramebuffer(I,ht),u[I]=ht,I===i.DRAW_FRAMEBUFFER&&(u[i.FRAMEBUFFER]=ht),I===i.FRAMEBUFFER&&(u[i.DRAW_FRAMEBUFFER]=ht),!0):!1}function Pt(I,ht){let W=p,J=!1;if(I){W=f.get(ht),W===void 0&&(W=[],f.set(ht,W));let ft=I.textures;if(W.length!==ft.length||W[0]!==i.COLOR_ATTACHMENT0){for(let ut=0,Ft=ft.length;ut<Ft;ut++)W[ut]=i.COLOR_ATTACHMENT0+ut;W.length=ft.length,J=!0}}else W[0]!==i.BACK&&(W[0]=i.BACK,J=!0);J&&i.drawBuffers(W)}function Wt(I){return g!==I?(i.useProgram(I),g=I,!0):!1}let $={[Ln]:i.FUNC_ADD,[wl]:i.FUNC_SUBTRACT,[Al]:i.FUNC_REVERSE_SUBTRACT};$[Cl]=i.MIN,$[Rl]=i.MAX;let et={[Il]:i.ZERO,[Pl]:i.ONE,[Ll]:i.SRC_COLOR,[Wr]:i.SRC_ALPHA,[Bl]:i.SRC_ALPHA_SATURATE,[Fl]:i.DST_COLOR,[Ul]:i.DST_ALPHA,[Dl]:i.ONE_MINUS_SRC_COLOR,[Xr]:i.ONE_MINUS_SRC_ALPHA,[Ol]:i.ONE_MINUS_DST_COLOR,[Nl]:i.ONE_MINUS_DST_ALPHA,[zl]:i.CONSTANT_COLOR,[kl]:i.ONE_MINUS_CONSTANT_COLOR,[Vl]:i.CONSTANT_ALPHA,[Hl]:i.ONE_MINUS_CONSTANT_ALPHA};function w(I,ht,W,J,ft,ut,Ft,re,fe,$t){if(I===vn){x===!0&&(Ct(i.BLEND),x=!1);return}if(x===!1&&(st(i.BLEND),x=!0),I!==Tl){if(I!==m||$t!==S){if((d!==Ln||v!==Ln)&&(i.blendEquation(i.FUNC_ADD),d=Ln,v=Ln),$t)switch(I){case oi:i.blendFuncSeparate(i.ONE,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case Fo:i.blendFunc(i.ONE,i.ONE);break;case Oo:i.blendFuncSeparate(i.ZERO,i.ONE_MINUS_SRC_COLOR,i.ZERO,i.ONE);break;case Bo:i.blendFuncSeparate(i.ZERO,i.SRC_COLOR,i.ZERO,i.SRC_ALPHA);break;default:console.error("THREE.WebGLState: Invalid blending: ",I);break}else switch(I){case oi:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case Fo:i.blendFunc(i.SRC_ALPHA,i.ONE);break;case Oo:i.blendFuncSeparate(i.ZERO,i.ONE_MINUS_SRC_COLOR,i.ZERO,i.ONE);break;case Bo:i.blendFunc(i.ZERO,i.SRC_COLOR);break;default:console.error("THREE.WebGLState: Invalid blending: ",I);break}T=null,b=null,N=null,A=null,R.set(0,0,0),P=0,m=I,S=$t}return}ft=ft||ht,ut=ut||W,Ft=Ft||J,(ht!==d||ft!==v)&&(i.blendEquationSeparate($[ht],$[ft]),d=ht,v=ft),(W!==T||J!==b||ut!==N||Ft!==A)&&(i.blendFuncSeparate(et[W],et[J],et[ut],et[Ft]),T=W,b=J,N=ut,A=Ft),(re.equals(R)===!1||fe!==P)&&(i.blendColor(re.r,re.g,re.b,fe),R.copy(re),P=fe),m=I,S=!1}function wt(I,ht){I.side===ze?Ct(i.CULL_FACE):st(i.CULL_FACE);let W=I.side===ge;ht&&(W=!W),Q(W),I.blending===oi&&I.transparent===!1?w(vn):w(I.blending,I.blendEquation,I.blendSrc,I.blendDst,I.blendEquationAlpha,I.blendSrcAlpha,I.blendDstAlpha,I.blendColor,I.blendAlpha,I.premultipliedAlpha),a.setFunc(I.depthFunc),a.setTest(I.depthTest),a.setMask(I.depthWrite),r.setMask(I.colorWrite);let J=I.stencilWrite;o.setTest(J),J&&(o.setMask(I.stencilWriteMask),o.setFunc(I.stencilFunc,I.stencilRef,I.stencilFuncMask),o.setOp(I.stencilFail,I.stencilZFail,I.stencilZPass)),Rt(I.polygonOffset,I.polygonOffsetFactor,I.polygonOffsetUnits),I.alphaToCoverage===!0?st(i.SAMPLE_ALPHA_TO_COVERAGE):Ct(i.SAMPLE_ALPHA_TO_COVERAGE)}function Q(I){y!==I&&(I?i.frontFace(i.CW):i.frontFace(i.CCW),y=I)}function _t(I){I!==Sl?(st(i.CULL_FACE),I!==C&&(I===No?i.cullFace(i.BACK):I===bl?i.cullFace(i.FRONT):i.cullFace(i.FRONT_AND_BACK))):Ct(i.CULL_FACE),C=I}function at(I){I!==H&&(V&&i.lineWidth(I),H=I)}function Rt(I,ht,W){I?(st(i.POLYGON_OFFSET_FILL),(O!==ht||k!==W)&&(i.polygonOffset(ht,W),O=ht,k=W)):Ct(i.POLYGON_OFFSET_FILL)}function mt(I){I?st(i.SCISSOR_TEST):Ct(i.SCISSOR_TEST)}function E(I){I===void 0&&(I=i.TEXTURE0+Z-1),ot!==I&&(i.activeTexture(I),ot=I)}function _(I,ht,W){W===void 0&&(ot===null?W=i.TEXTURE0+Z-1:W=ot);let J=pt[W];J===void 0&&(J={type:void 0,texture:void 0},pt[W]=J),(J.type!==I||J.texture!==ht)&&(ot!==W&&(i.activeTexture(W),ot=W),i.bindTexture(I,ht||Mt[I]),J.type=I,J.texture=ht)}function F(){let I=pt[ot];I!==void 0&&I.type!==void 0&&(i.bindTexture(I.type,null),I.type=void 0,I.texture=void 0)}function X(){try{i.compressedTexImage2D.apply(i,arguments)}catch(I){console.error("THREE.WebGLState:",I)}}function K(){try{i.compressedTexImage3D.apply(i,arguments)}catch(I){console.error("THREE.WebGLState:",I)}}function q(){try{i.texSubImage2D.apply(i,arguments)}catch(I){console.error("THREE.WebGLState:",I)}}function St(){try{i.texSubImage3D.apply(i,arguments)}catch(I){console.error("THREE.WebGLState:",I)}}function lt(){try{i.compressedTexSubImage2D.apply(i,arguments)}catch(I){console.error("THREE.WebGLState:",I)}}function gt(){try{i.compressedTexSubImage3D.apply(i,arguments)}catch(I){console.error("THREE.WebGLState:",I)}}function Ht(){try{i.texStorage2D.apply(i,arguments)}catch(I){console.error("THREE.WebGLState:",I)}}function j(){try{i.texStorage3D.apply(i,arguments)}catch(I){console.error("THREE.WebGLState:",I)}}function xt(){try{i.texImage2D.apply(i,arguments)}catch(I){console.error("THREE.WebGLState:",I)}}function It(){try{i.texImage3D.apply(i,arguments)}catch(I){console.error("THREE.WebGLState:",I)}}function Lt(I){Yt.equals(I)===!1&&(i.scissor(I.x,I.y,I.z,I.w),Yt.copy(I))}function vt(I){Y.equals(I)===!1&&(i.viewport(I.x,I.y,I.z,I.w),Y.copy(I))}function Gt(I,ht){let W=l.get(ht);W===void 0&&(W=new WeakMap,l.set(ht,W));let J=W.get(I);J===void 0&&(J=i.getUniformBlockIndex(ht,I.name),W.set(I,J))}function zt(I,ht){let J=l.get(ht).get(I);c.get(ht)!==J&&(i.uniformBlockBinding(ht,J,I.__bindingPointIndex),c.set(ht,J))}function Qt(){i.disable(i.BLEND),i.disable(i.CULL_FACE),i.disable(i.DEPTH_TEST),i.disable(i.POLYGON_OFFSET_FILL),i.disable(i.SCISSOR_TEST),i.disable(i.STENCIL_TEST),i.disable(i.SAMPLE_ALPHA_TO_COVERAGE),i.blendEquation(i.FUNC_ADD),i.blendFunc(i.ONE,i.ZERO),i.blendFuncSeparate(i.ONE,i.ZERO,i.ONE,i.ZERO),i.blendColor(0,0,0,0),i.colorMask(!0,!0,!0,!0),i.clearColor(0,0,0,0),i.depthMask(!0),i.depthFunc(i.LESS),a.setReversed(!1),i.clearDepth(1),i.stencilMask(4294967295),i.stencilFunc(i.ALWAYS,0,4294967295),i.stencilOp(i.KEEP,i.KEEP,i.KEEP),i.clearStencil(0),i.cullFace(i.BACK),i.frontFace(i.CCW),i.polygonOffset(0,0),i.activeTexture(i.TEXTURE0),i.bindFramebuffer(i.FRAMEBUFFER,null),i.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),i.bindFramebuffer(i.READ_FRAMEBUFFER,null),i.useProgram(null),i.lineWidth(1),i.scissor(0,0,i.canvas.width,i.canvas.height),i.viewport(0,0,i.canvas.width,i.canvas.height),h={},ot=null,pt={},u={},f=new WeakMap,p=[],g=null,x=!1,m=null,d=null,T=null,b=null,v=null,N=null,A=null,R=new Vt(0,0,0),P=0,S=!1,y=null,C=null,H=null,O=null,k=null,Yt.set(0,0,i.canvas.width,i.canvas.height),Y.set(0,0,i.canvas.width,i.canvas.height),r.reset(),a.reset(),o.reset()}return{buffers:{color:r,depth:a,stencil:o},enable:st,disable:Ct,bindFramebuffer:Dt,drawBuffers:Pt,useProgram:Wt,setBlending:w,setMaterial:wt,setFlipSided:Q,setCullFace:_t,setLineWidth:at,setPolygonOffset:Rt,setScissorTest:mt,activeTexture:E,bindTexture:_,unbindTexture:F,compressedTexImage2D:X,compressedTexImage3D:K,texImage2D:xt,texImage3D:It,updateUBOMapping:Gt,uniformBlockBinding:zt,texStorage2D:Ht,texStorage3D:j,texSubImage2D:q,texSubImage3D:St,compressedTexSubImage2D:lt,compressedTexSubImage3D:gt,scissor:Lt,viewport:vt,reset:Qt}}function Uc(i,t,e,n){let s=Qp(n);switch(e){case Yc:return i*t;case Jc:return i*t;case $c:return i*t*2;case Kc:return i*t/s.components*s.byteLength;case yo:return i*t/s.components*s.byteLength;case Qc:return i*t*2/s.components*s.byteLength;case Mo:return i*t*2/s.components*s.byteLength;case Zc:return i*t*3/s.components*s.byteLength;case ke:return i*t*4/s.components*s.byteLength;case So:return i*t*4/s.components*s.byteLength;case Ss:case bs:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*8;case Es:case Ts:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*16;case ia:case ra:return Math.max(i,16)*Math.max(t,8)/4;case na:case sa:return Math.max(i,8)*Math.max(t,8)/2;case aa:case oa:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*8;case ca:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*16;case la:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*16;case ha:return Math.floor((i+4)/5)*Math.floor((t+3)/4)*16;case ua:return Math.floor((i+4)/5)*Math.floor((t+4)/5)*16;case da:return Math.floor((i+5)/6)*Math.floor((t+4)/5)*16;case fa:return Math.floor((i+5)/6)*Math.floor((t+5)/6)*16;case pa:return Math.floor((i+7)/8)*Math.floor((t+4)/5)*16;case ma:return Math.floor((i+7)/8)*Math.floor((t+5)/6)*16;case ga:return Math.floor((i+7)/8)*Math.floor((t+7)/8)*16;case _a:return Math.floor((i+9)/10)*Math.floor((t+4)/5)*16;case xa:return Math.floor((i+9)/10)*Math.floor((t+5)/6)*16;case va:return Math.floor((i+9)/10)*Math.floor((t+7)/8)*16;case ya:return Math.floor((i+9)/10)*Math.floor((t+9)/10)*16;case Ma:return Math.floor((i+11)/12)*Math.floor((t+9)/10)*16;case Sa:return Math.floor((i+11)/12)*Math.floor((t+11)/12)*16;case ws:case ba:case Ea:return Math.ceil(i/4)*Math.ceil(t/4)*16;case jc:case Ta:return Math.ceil(i/4)*Math.ceil(t/4)*8;case wa:case Aa:return Math.ceil(i/4)*Math.ceil(t/4)*16}throw new Error(`Unable to determine texture byte length for ${e} format.`)}function Qp(i){switch(i){case on:case Wc:return{byteLength:1,components:1};case Bi:case Xc:case Zi:return{byteLength:2,components:1};case xo:case vo:return{byteLength:2,components:4};case On:case _o:case sn:return{byteLength:4,components:1};case qc:return{byteLength:4,components:3}}throw new Error(`Unknown texture type ${i}.`)}function jp(i,t,e,n,s,r,a){let o=t.has("WEBGL_multisampled_render_to_texture")?t.get("WEBGL_multisampled_render_to_texture"):null,c=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),l=new rt,h=new WeakMap,u,f=new WeakMap,p=!1;try{p=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function g(E,_){return p?new OffscreenCanvas(E,_):Rs("canvas")}function x(E,_,F){let X=1,K=mt(E);if((K.width>F||K.height>F)&&(X=F/Math.max(K.width,K.height)),X<1)if(typeof HTMLImageElement<"u"&&E instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&E instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&E instanceof ImageBitmap||typeof VideoFrame<"u"&&E instanceof VideoFrame){let q=Math.floor(X*K.width),St=Math.floor(X*K.height);u===void 0&&(u=g(q,St));let lt=_?g(q,St):u;return lt.width=q,lt.height=St,lt.getContext("2d").drawImage(E,0,0,q,St),console.warn("THREE.WebGLRenderer: Texture has been resized from ("+K.width+"x"+K.height+") to ("+q+"x"+St+")."),lt}else return"data"in E&&console.warn("THREE.WebGLRenderer: Image in DataTexture is too big ("+K.width+"x"+K.height+")."),E;return E}function m(E){return E.generateMipmaps}function d(E){i.generateMipmap(E)}function T(E){return E.isWebGLCubeRenderTarget?i.TEXTURE_CUBE_MAP:E.isWebGL3DRenderTarget?i.TEXTURE_3D:E.isWebGLArrayRenderTarget||E.isCompressedArrayTexture?i.TEXTURE_2D_ARRAY:i.TEXTURE_2D}function b(E,_,F,X,K=!1){if(E!==null){if(i[E]!==void 0)return i[E];console.warn("THREE.WebGLRenderer: Attempt to use non-existing WebGL internal format '"+E+"'")}let q=_;if(_===i.RED&&(F===i.FLOAT&&(q=i.R32F),F===i.HALF_FLOAT&&(q=i.R16F),F===i.UNSIGNED_BYTE&&(q=i.R8)),_===i.RED_INTEGER&&(F===i.UNSIGNED_BYTE&&(q=i.R8UI),F===i.UNSIGNED_SHORT&&(q=i.R16UI),F===i.UNSIGNED_INT&&(q=i.R32UI),F===i.BYTE&&(q=i.R8I),F===i.SHORT&&(q=i.R16I),F===i.INT&&(q=i.R32I)),_===i.RG&&(F===i.FLOAT&&(q=i.RG32F),F===i.HALF_FLOAT&&(q=i.RG16F),F===i.UNSIGNED_BYTE&&(q=i.RG8)),_===i.RG_INTEGER&&(F===i.UNSIGNED_BYTE&&(q=i.RG8UI),F===i.UNSIGNED_SHORT&&(q=i.RG16UI),F===i.UNSIGNED_INT&&(q=i.RG32UI),F===i.BYTE&&(q=i.RG8I),F===i.SHORT&&(q=i.RG16I),F===i.INT&&(q=i.RG32I)),_===i.RGB_INTEGER&&(F===i.UNSIGNED_BYTE&&(q=i.RGB8UI),F===i.UNSIGNED_SHORT&&(q=i.RGB16UI),F===i.UNSIGNED_INT&&(q=i.RGB32UI),F===i.BYTE&&(q=i.RGB8I),F===i.SHORT&&(q=i.RGB16I),F===i.INT&&(q=i.RGB32I)),_===i.RGBA_INTEGER&&(F===i.UNSIGNED_BYTE&&(q=i.RGBA8UI),F===i.UNSIGNED_SHORT&&(q=i.RGBA16UI),F===i.UNSIGNED_INT&&(q=i.RGBA32UI),F===i.BYTE&&(q=i.RGBA8I),F===i.SHORT&&(q=i.RGBA16I),F===i.INT&&(q=i.RGBA32I)),_===i.RGB&&F===i.UNSIGNED_INT_5_9_9_9_REV&&(q=i.RGB9_E5),_===i.RGBA){let St=K?rr:Xt.getTransfer(X);F===i.FLOAT&&(q=i.RGBA32F),F===i.HALF_FLOAT&&(q=i.RGBA16F),F===i.UNSIGNED_BYTE&&(q=St===Kt?i.SRGB8_ALPHA8:i.RGBA8),F===i.UNSIGNED_SHORT_4_4_4_4&&(q=i.RGBA4),F===i.UNSIGNED_SHORT_5_5_5_1&&(q=i.RGB5_A1)}return(q===i.R16F||q===i.R32F||q===i.RG16F||q===i.RG32F||q===i.RGBA16F||q===i.RGBA32F)&&t.get("EXT_color_buffer_float"),q}function v(E,_){let F;return E?_===null||_===On||_===pi?F=i.DEPTH24_STENCIL8:_===sn?F=i.DEPTH32F_STENCIL8:_===Bi&&(F=i.DEPTH24_STENCIL8,console.warn("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):_===null||_===On||_===pi?F=i.DEPTH_COMPONENT24:_===sn?F=i.DEPTH_COMPONENT32F:_===Bi&&(F=i.DEPTH_COMPONENT16),F}function N(E,_){return m(E)===!0||E.isFramebufferTexture&&E.minFilter!==Ve&&E.minFilter!==Xe?Math.log2(Math.max(_.width,_.height))+1:E.mipmaps!==void 0&&E.mipmaps.length>0?E.mipmaps.length:E.isCompressedTexture&&Array.isArray(E.image)?_.mipmaps.length:1}function A(E){let _=E.target;_.removeEventListener("dispose",A),P(_),_.isVideoTexture&&h.delete(_)}function R(E){let _=E.target;_.removeEventListener("dispose",R),y(_)}function P(E){let _=n.get(E);if(_.__webglInit===void 0)return;let F=E.source,X=f.get(F);if(X){let K=X[_.__cacheKey];K.usedTimes--,K.usedTimes===0&&S(E),Object.keys(X).length===0&&f.delete(F)}n.remove(E)}function S(E){let _=n.get(E);i.deleteTexture(_.__webglTexture);let F=E.source,X=f.get(F);delete X[_.__cacheKey],a.memory.textures--}function y(E){let _=n.get(E);if(E.depthTexture&&(E.depthTexture.dispose(),n.remove(E.depthTexture)),E.isWebGLCubeRenderTarget)for(let X=0;X<6;X++){if(Array.isArray(_.__webglFramebuffer[X]))for(let K=0;K<_.__webglFramebuffer[X].length;K++)i.deleteFramebuffer(_.__webglFramebuffer[X][K]);else i.deleteFramebuffer(_.__webglFramebuffer[X]);_.__webglDepthbuffer&&i.deleteRenderbuffer(_.__webglDepthbuffer[X])}else{if(Array.isArray(_.__webglFramebuffer))for(let X=0;X<_.__webglFramebuffer.length;X++)i.deleteFramebuffer(_.__webglFramebuffer[X]);else i.deleteFramebuffer(_.__webglFramebuffer);if(_.__webglDepthbuffer&&i.deleteRenderbuffer(_.__webglDepthbuffer),_.__webglMultisampledFramebuffer&&i.deleteFramebuffer(_.__webglMultisampledFramebuffer),_.__webglColorRenderbuffer)for(let X=0;X<_.__webglColorRenderbuffer.length;X++)_.__webglColorRenderbuffer[X]&&i.deleteRenderbuffer(_.__webglColorRenderbuffer[X]);_.__webglDepthRenderbuffer&&i.deleteRenderbuffer(_.__webglDepthRenderbuffer)}let F=E.textures;for(let X=0,K=F.length;X<K;X++){let q=n.get(F[X]);q.__webglTexture&&(i.deleteTexture(q.__webglTexture),a.memory.textures--),n.remove(F[X])}n.remove(E)}let C=0;function H(){C=0}function O(){let E=C;return E>=s.maxTextures&&console.warn("THREE.WebGLTextures: Trying to use "+E+" texture units while this GPU supports only "+s.maxTextures),C+=1,E}function k(E){let _=[];return _.push(E.wrapS),_.push(E.wrapT),_.push(E.wrapR||0),_.push(E.magFilter),_.push(E.minFilter),_.push(E.anisotropy),_.push(E.internalFormat),_.push(E.format),_.push(E.type),_.push(E.generateMipmaps),_.push(E.premultiplyAlpha),_.push(E.flipY),_.push(E.unpackAlignment),_.push(E.colorSpace),_.join()}function Z(E,_){let F=n.get(E);if(E.isVideoTexture&&at(E),E.isRenderTargetTexture===!1&&E.version>0&&F.__version!==E.version){let X=E.image;if(X===null)console.warn("THREE.WebGLRenderer: Texture marked for update but no image data found.");else if(X.complete===!1)console.warn("THREE.WebGLRenderer: Texture marked for update but image is incomplete");else{Y(F,E,_);return}}e.bindTexture(i.TEXTURE_2D,F.__webglTexture,i.TEXTURE0+_)}function V(E,_){let F=n.get(E);if(E.version>0&&F.__version!==E.version){Y(F,E,_);return}e.bindTexture(i.TEXTURE_2D_ARRAY,F.__webglTexture,i.TEXTURE0+_)}function tt(E,_){let F=n.get(E);if(E.version>0&&F.__version!==E.version){Y(F,E,_);return}e.bindTexture(i.TEXTURE_3D,F.__webglTexture,i.TEXTURE0+_)}function G(E,_){let F=n.get(E);if(E.version>0&&F.__version!==E.version){nt(F,E,_);return}e.bindTexture(i.TEXTURE_CUBE_MAP,F.__webglTexture,i.TEXTURE0+_)}let ot={[Oi]:i.REPEAT,[Nn]:i.CLAMP_TO_EDGE,[ea]:i.MIRRORED_REPEAT},pt={[Ve]:i.NEAREST,[Kl]:i.NEAREST_MIPMAP_NEAREST,[Ki]:i.NEAREST_MIPMAP_LINEAR,[Xe]:i.LINEAR,[hr]:i.LINEAR_MIPMAP_NEAREST,[Fn]:i.LINEAR_MIPMAP_LINEAR},yt={[eh]:i.NEVER,[oh]:i.ALWAYS,[nh]:i.LESS,[el]:i.LEQUAL,[ih]:i.EQUAL,[ah]:i.GEQUAL,[sh]:i.GREATER,[rh]:i.NOTEQUAL};function Nt(E,_){if(_.type===sn&&t.has("OES_texture_float_linear")===!1&&(_.magFilter===Xe||_.magFilter===hr||_.magFilter===Ki||_.magFilter===Fn||_.minFilter===Xe||_.minFilter===hr||_.minFilter===Ki||_.minFilter===Fn)&&console.warn("THREE.WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),i.texParameteri(E,i.TEXTURE_WRAP_S,ot[_.wrapS]),i.texParameteri(E,i.TEXTURE_WRAP_T,ot[_.wrapT]),(E===i.TEXTURE_3D||E===i.TEXTURE_2D_ARRAY)&&i.texParameteri(E,i.TEXTURE_WRAP_R,ot[_.wrapR]),i.texParameteri(E,i.TEXTURE_MAG_FILTER,pt[_.magFilter]),i.texParameteri(E,i.TEXTURE_MIN_FILTER,pt[_.minFilter]),_.compareFunction&&(i.texParameteri(E,i.TEXTURE_COMPARE_MODE,i.COMPARE_REF_TO_TEXTURE),i.texParameteri(E,i.TEXTURE_COMPARE_FUNC,yt[_.compareFunction])),t.has("EXT_texture_filter_anisotropic")===!0){if(_.magFilter===Ve||_.minFilter!==Ki&&_.minFilter!==Fn||_.type===sn&&t.has("OES_texture_float_linear")===!1)return;if(_.anisotropy>1||n.get(_).__currentAnisotropy){let F=t.get("EXT_texture_filter_anisotropic");i.texParameterf(E,F.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(_.anisotropy,s.getMaxAnisotropy())),n.get(_).__currentAnisotropy=_.anisotropy}}}function Yt(E,_){let F=!1;E.__webglInit===void 0&&(E.__webglInit=!0,_.addEventListener("dispose",A));let X=_.source,K=f.get(X);K===void 0&&(K={},f.set(X,K));let q=k(_);if(q!==E.__cacheKey){K[q]===void 0&&(K[q]={texture:i.createTexture(),usedTimes:0},a.memory.textures++,F=!0),K[q].usedTimes++;let St=K[E.__cacheKey];St!==void 0&&(K[E.__cacheKey].usedTimes--,St.usedTimes===0&&S(_)),E.__cacheKey=q,E.__webglTexture=K[q].texture}return F}function Y(E,_,F){let X=i.TEXTURE_2D;(_.isDataArrayTexture||_.isCompressedArrayTexture)&&(X=i.TEXTURE_2D_ARRAY),_.isData3DTexture&&(X=i.TEXTURE_3D);let K=Yt(E,_),q=_.source;e.bindTexture(X,E.__webglTexture,i.TEXTURE0+F);let St=n.get(q);if(q.version!==St.__version||K===!0){e.activeTexture(i.TEXTURE0+F);let lt=Xt.getPrimaries(Xt.workingColorSpace),gt=_.colorSpace===_n?null:Xt.getPrimaries(_.colorSpace),Ht=_.colorSpace===_n||lt===gt?i.NONE:i.BROWSER_DEFAULT_WEBGL;i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,_.flipY),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,_.premultiplyAlpha),i.pixelStorei(i.UNPACK_ALIGNMENT,_.unpackAlignment),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,Ht);let j=x(_.image,!1,s.maxTextureSize);j=Rt(_,j);let xt=r.convert(_.format,_.colorSpace),It=r.convert(_.type),Lt=b(_.internalFormat,xt,It,_.colorSpace,_.isVideoTexture);Nt(X,_);let vt,Gt=_.mipmaps,zt=_.isVideoTexture!==!0,Qt=St.__version===void 0||K===!0,I=q.dataReady,ht=N(_,j);if(_.isDepthTexture)Lt=v(_.format===mi,_.type),Qt&&(zt?e.texStorage2D(i.TEXTURE_2D,1,Lt,j.width,j.height):e.texImage2D(i.TEXTURE_2D,0,Lt,j.width,j.height,0,xt,It,null));else if(_.isDataTexture)if(Gt.length>0){zt&&Qt&&e.texStorage2D(i.TEXTURE_2D,ht,Lt,Gt[0].width,Gt[0].height);for(let W=0,J=Gt.length;W<J;W++)vt=Gt[W],zt?I&&e.texSubImage2D(i.TEXTURE_2D,W,0,0,vt.width,vt.height,xt,It,vt.data):e.texImage2D(i.TEXTURE_2D,W,Lt,vt.width,vt.height,0,xt,It,vt.data);_.generateMipmaps=!1}else zt?(Qt&&e.texStorage2D(i.TEXTURE_2D,ht,Lt,j.width,j.height),I&&e.texSubImage2D(i.TEXTURE_2D,0,0,0,j.width,j.height,xt,It,j.data)):e.texImage2D(i.TEXTURE_2D,0,Lt,j.width,j.height,0,xt,It,j.data);else if(_.isCompressedTexture)if(_.isCompressedArrayTexture){zt&&Qt&&e.texStorage3D(i.TEXTURE_2D_ARRAY,ht,Lt,Gt[0].width,Gt[0].height,j.depth);for(let W=0,J=Gt.length;W<J;W++)if(vt=Gt[W],_.format!==ke)if(xt!==null)if(zt){if(I)if(_.layerUpdates.size>0){let ft=Uc(vt.width,vt.height,_.format,_.type);for(let ut of _.layerUpdates){let Ft=vt.data.subarray(ut*ft/vt.data.BYTES_PER_ELEMENT,(ut+1)*ft/vt.data.BYTES_PER_ELEMENT);e.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,W,0,0,ut,vt.width,vt.height,1,xt,Ft)}_.clearLayerUpdates()}else e.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,W,0,0,0,vt.width,vt.height,j.depth,xt,vt.data)}else e.compressedTexImage3D(i.TEXTURE_2D_ARRAY,W,Lt,vt.width,vt.height,j.depth,0,vt.data,0,0);else console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else zt?I&&e.texSubImage3D(i.TEXTURE_2D_ARRAY,W,0,0,0,vt.width,vt.height,j.depth,xt,It,vt.data):e.texImage3D(i.TEXTURE_2D_ARRAY,W,Lt,vt.width,vt.height,j.depth,0,xt,It,vt.data)}else{zt&&Qt&&e.texStorage2D(i.TEXTURE_2D,ht,Lt,Gt[0].width,Gt[0].height);for(let W=0,J=Gt.length;W<J;W++)vt=Gt[W],_.format!==ke?xt!==null?zt?I&&e.compressedTexSubImage2D(i.TEXTURE_2D,W,0,0,vt.width,vt.height,xt,vt.data):e.compressedTexImage2D(i.TEXTURE_2D,W,Lt,vt.width,vt.height,0,vt.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):zt?I&&e.texSubImage2D(i.TEXTURE_2D,W,0,0,vt.width,vt.height,xt,It,vt.data):e.texImage2D(i.TEXTURE_2D,W,Lt,vt.width,vt.height,0,xt,It,vt.data)}else if(_.isDataArrayTexture)if(zt){if(Qt&&e.texStorage3D(i.TEXTURE_2D_ARRAY,ht,Lt,j.width,j.height,j.depth),I)if(_.layerUpdates.size>0){let W=Uc(j.width,j.height,_.format,_.type);for(let J of _.layerUpdates){let ft=j.data.subarray(J*W/j.data.BYTES_PER_ELEMENT,(J+1)*W/j.data.BYTES_PER_ELEMENT);e.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,J,j.width,j.height,1,xt,It,ft)}_.clearLayerUpdates()}else e.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,0,j.width,j.height,j.depth,xt,It,j.data)}else e.texImage3D(i.TEXTURE_2D_ARRAY,0,Lt,j.width,j.height,j.depth,0,xt,It,j.data);else if(_.isData3DTexture)zt?(Qt&&e.texStorage3D(i.TEXTURE_3D,ht,Lt,j.width,j.height,j.depth),I&&e.texSubImage3D(i.TEXTURE_3D,0,0,0,0,j.width,j.height,j.depth,xt,It,j.data)):e.texImage3D(i.TEXTURE_3D,0,Lt,j.width,j.height,j.depth,0,xt,It,j.data);else if(_.isFramebufferTexture){if(Qt)if(zt)e.texStorage2D(i.TEXTURE_2D,ht,Lt,j.width,j.height);else{let W=j.width,J=j.height;for(let ft=0;ft<ht;ft++)e.texImage2D(i.TEXTURE_2D,ft,Lt,W,J,0,xt,It,null),W>>=1,J>>=1}}else if(Gt.length>0){if(zt&&Qt){let W=mt(Gt[0]);e.texStorage2D(i.TEXTURE_2D,ht,Lt,W.width,W.height)}for(let W=0,J=Gt.length;W<J;W++)vt=Gt[W],zt?I&&e.texSubImage2D(i.TEXTURE_2D,W,0,0,xt,It,vt):e.texImage2D(i.TEXTURE_2D,W,Lt,xt,It,vt);_.generateMipmaps=!1}else if(zt){if(Qt){let W=mt(j);e.texStorage2D(i.TEXTURE_2D,ht,Lt,W.width,W.height)}I&&e.texSubImage2D(i.TEXTURE_2D,0,0,0,xt,It,j)}else e.texImage2D(i.TEXTURE_2D,0,Lt,xt,It,j);m(_)&&d(X),St.__version=q.version,_.onUpdate&&_.onUpdate(_)}E.__version=_.version}function nt(E,_,F){if(_.image.length!==6)return;let X=Yt(E,_),K=_.source;e.bindTexture(i.TEXTURE_CUBE_MAP,E.__webglTexture,i.TEXTURE0+F);let q=n.get(K);if(K.version!==q.__version||X===!0){e.activeTexture(i.TEXTURE0+F);let St=Xt.getPrimaries(Xt.workingColorSpace),lt=_.colorSpace===_n?null:Xt.getPrimaries(_.colorSpace),gt=_.colorSpace===_n||St===lt?i.NONE:i.BROWSER_DEFAULT_WEBGL;i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,_.flipY),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,_.premultiplyAlpha),i.pixelStorei(i.UNPACK_ALIGNMENT,_.unpackAlignment),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,gt);let Ht=_.isCompressedTexture||_.image[0].isCompressedTexture,j=_.image[0]&&_.image[0].isDataTexture,xt=[];for(let J=0;J<6;J++)!Ht&&!j?xt[J]=x(_.image[J],!0,s.maxCubemapSize):xt[J]=j?_.image[J].image:_.image[J],xt[J]=Rt(_,xt[J]);let It=xt[0],Lt=r.convert(_.format,_.colorSpace),vt=r.convert(_.type),Gt=b(_.internalFormat,Lt,vt,_.colorSpace),zt=_.isVideoTexture!==!0,Qt=q.__version===void 0||X===!0,I=K.dataReady,ht=N(_,It);Nt(i.TEXTURE_CUBE_MAP,_);let W;if(Ht){zt&&Qt&&e.texStorage2D(i.TEXTURE_CUBE_MAP,ht,Gt,It.width,It.height);for(let J=0;J<6;J++){W=xt[J].mipmaps;for(let ft=0;ft<W.length;ft++){let ut=W[ft];_.format!==ke?Lt!==null?zt?I&&e.compressedTexSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+J,ft,0,0,ut.width,ut.height,Lt,ut.data):e.compressedTexImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+J,ft,Gt,ut.width,ut.height,0,ut.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):zt?I&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+J,ft,0,0,ut.width,ut.height,Lt,vt,ut.data):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+J,ft,Gt,ut.width,ut.height,0,Lt,vt,ut.data)}}}else{if(W=_.mipmaps,zt&&Qt){W.length>0&&ht++;let J=mt(xt[0]);e.texStorage2D(i.TEXTURE_CUBE_MAP,ht,Gt,J.width,J.height)}for(let J=0;J<6;J++)if(j){zt?I&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+J,0,0,0,xt[J].width,xt[J].height,Lt,vt,xt[J].data):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+J,0,Gt,xt[J].width,xt[J].height,0,Lt,vt,xt[J].data);for(let ft=0;ft<W.length;ft++){let Ft=W[ft].image[J].image;zt?I&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+J,ft+1,0,0,Ft.width,Ft.height,Lt,vt,Ft.data):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+J,ft+1,Gt,Ft.width,Ft.height,0,Lt,vt,Ft.data)}}else{zt?I&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+J,0,0,0,Lt,vt,xt[J]):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+J,0,Gt,Lt,vt,xt[J]);for(let ft=0;ft<W.length;ft++){let ut=W[ft];zt?I&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+J,ft+1,0,0,Lt,vt,ut.image[J]):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+J,ft+1,Gt,Lt,vt,ut.image[J])}}}m(_)&&d(i.TEXTURE_CUBE_MAP),q.__version=K.version,_.onUpdate&&_.onUpdate(_)}E.__version=_.version}function Mt(E,_,F,X,K,q){let St=r.convert(F.format,F.colorSpace),lt=r.convert(F.type),gt=b(F.internalFormat,St,lt,F.colorSpace),Ht=n.get(_),j=n.get(F);if(j.__renderTarget=_,!Ht.__hasExternalTextures){let xt=Math.max(1,_.width>>q),It=Math.max(1,_.height>>q);K===i.TEXTURE_3D||K===i.TEXTURE_2D_ARRAY?e.texImage3D(K,q,gt,xt,It,_.depth,0,St,lt,null):e.texImage2D(K,q,gt,xt,It,0,St,lt,null)}e.bindFramebuffer(i.FRAMEBUFFER,E),_t(_)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,X,K,j.__webglTexture,0,Q(_)):(K===i.TEXTURE_2D||K>=i.TEXTURE_CUBE_MAP_POSITIVE_X&&K<=i.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&i.framebufferTexture2D(i.FRAMEBUFFER,X,K,j.__webglTexture,q),e.bindFramebuffer(i.FRAMEBUFFER,null)}function st(E,_,F){if(i.bindRenderbuffer(i.RENDERBUFFER,E),_.depthBuffer){let X=_.depthTexture,K=X&&X.isDepthTexture?X.type:null,q=v(_.stencilBuffer,K),St=_.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,lt=Q(_);_t(_)?o.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,lt,q,_.width,_.height):F?i.renderbufferStorageMultisample(i.RENDERBUFFER,lt,q,_.width,_.height):i.renderbufferStorage(i.RENDERBUFFER,q,_.width,_.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,St,i.RENDERBUFFER,E)}else{let X=_.textures;for(let K=0;K<X.length;K++){let q=X[K],St=r.convert(q.format,q.colorSpace),lt=r.convert(q.type),gt=b(q.internalFormat,St,lt,q.colorSpace),Ht=Q(_);F&&_t(_)===!1?i.renderbufferStorageMultisample(i.RENDERBUFFER,Ht,gt,_.width,_.height):_t(_)?o.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,Ht,gt,_.width,_.height):i.renderbufferStorage(i.RENDERBUFFER,gt,_.width,_.height)}}i.bindRenderbuffer(i.RENDERBUFFER,null)}function Ct(E,_){if(_&&_.isWebGLCubeRenderTarget)throw new Error("Depth Texture with cube render targets is not supported");if(e.bindFramebuffer(i.FRAMEBUFFER,E),!(_.depthTexture&&_.depthTexture.isDepthTexture))throw new Error("renderTarget.depthTexture must be an instance of THREE.DepthTexture");let X=n.get(_.depthTexture);X.__renderTarget=_,(!X.__webglTexture||_.depthTexture.image.width!==_.width||_.depthTexture.image.height!==_.height)&&(_.depthTexture.image.width=_.width,_.depthTexture.image.height=_.height,_.depthTexture.needsUpdate=!0),Z(_.depthTexture,0);let K=X.__webglTexture,q=Q(_);if(_.depthTexture.format===ci)_t(_)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,i.DEPTH_ATTACHMENT,i.TEXTURE_2D,K,0,q):i.framebufferTexture2D(i.FRAMEBUFFER,i.DEPTH_ATTACHMENT,i.TEXTURE_2D,K,0);else if(_.depthTexture.format===mi)_t(_)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,i.DEPTH_STENCIL_ATTACHMENT,i.TEXTURE_2D,K,0,q):i.framebufferTexture2D(i.FRAMEBUFFER,i.DEPTH_STENCIL_ATTACHMENT,i.TEXTURE_2D,K,0);else throw new Error("Unknown depthTexture format")}function Dt(E){let _=n.get(E),F=E.isWebGLCubeRenderTarget===!0;if(_.__boundDepthTexture!==E.depthTexture){let X=E.depthTexture;if(_.__depthDisposeCallback&&_.__depthDisposeCallback(),X){let K=()=>{delete _.__boundDepthTexture,delete _.__depthDisposeCallback,X.removeEventListener("dispose",K)};X.addEventListener("dispose",K),_.__depthDisposeCallback=K}_.__boundDepthTexture=X}if(E.depthTexture&&!_.__autoAllocateDepthBuffer){if(F)throw new Error("target.depthTexture not supported in Cube render targets");Ct(_.__webglFramebuffer,E)}else if(F){_.__webglDepthbuffer=[];for(let X=0;X<6;X++)if(e.bindFramebuffer(i.FRAMEBUFFER,_.__webglFramebuffer[X]),_.__webglDepthbuffer[X]===void 0)_.__webglDepthbuffer[X]=i.createRenderbuffer(),st(_.__webglDepthbuffer[X],E,!1);else{let K=E.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,q=_.__webglDepthbuffer[X];i.bindRenderbuffer(i.RENDERBUFFER,q),i.framebufferRenderbuffer(i.FRAMEBUFFER,K,i.RENDERBUFFER,q)}}else if(e.bindFramebuffer(i.FRAMEBUFFER,_.__webglFramebuffer),_.__webglDepthbuffer===void 0)_.__webglDepthbuffer=i.createRenderbuffer(),st(_.__webglDepthbuffer,E,!1);else{let X=E.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,K=_.__webglDepthbuffer;i.bindRenderbuffer(i.RENDERBUFFER,K),i.framebufferRenderbuffer(i.FRAMEBUFFER,X,i.RENDERBUFFER,K)}e.bindFramebuffer(i.FRAMEBUFFER,null)}function Pt(E,_,F){let X=n.get(E);_!==void 0&&Mt(X.__webglFramebuffer,E,E.texture,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,0),F!==void 0&&Dt(E)}function Wt(E){let _=E.texture,F=n.get(E),X=n.get(_);E.addEventListener("dispose",R);let K=E.textures,q=E.isWebGLCubeRenderTarget===!0,St=K.length>1;if(St||(X.__webglTexture===void 0&&(X.__webglTexture=i.createTexture()),X.__version=_.version,a.memory.textures++),q){F.__webglFramebuffer=[];for(let lt=0;lt<6;lt++)if(_.mipmaps&&_.mipmaps.length>0){F.__webglFramebuffer[lt]=[];for(let gt=0;gt<_.mipmaps.length;gt++)F.__webglFramebuffer[lt][gt]=i.createFramebuffer()}else F.__webglFramebuffer[lt]=i.createFramebuffer()}else{if(_.mipmaps&&_.mipmaps.length>0){F.__webglFramebuffer=[];for(let lt=0;lt<_.mipmaps.length;lt++)F.__webglFramebuffer[lt]=i.createFramebuffer()}else F.__webglFramebuffer=i.createFramebuffer();if(St)for(let lt=0,gt=K.length;lt<gt;lt++){let Ht=n.get(K[lt]);Ht.__webglTexture===void 0&&(Ht.__webglTexture=i.createTexture(),a.memory.textures++)}if(E.samples>0&&_t(E)===!1){F.__webglMultisampledFramebuffer=i.createFramebuffer(),F.__webglColorRenderbuffer=[],e.bindFramebuffer(i.FRAMEBUFFER,F.__webglMultisampledFramebuffer);for(let lt=0;lt<K.length;lt++){let gt=K[lt];F.__webglColorRenderbuffer[lt]=i.createRenderbuffer(),i.bindRenderbuffer(i.RENDERBUFFER,F.__webglColorRenderbuffer[lt]);let Ht=r.convert(gt.format,gt.colorSpace),j=r.convert(gt.type),xt=b(gt.internalFormat,Ht,j,gt.colorSpace,E.isXRRenderTarget===!0),It=Q(E);i.renderbufferStorageMultisample(i.RENDERBUFFER,It,xt,E.width,E.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+lt,i.RENDERBUFFER,F.__webglColorRenderbuffer[lt])}i.bindRenderbuffer(i.RENDERBUFFER,null),E.depthBuffer&&(F.__webglDepthRenderbuffer=i.createRenderbuffer(),st(F.__webglDepthRenderbuffer,E,!0)),e.bindFramebuffer(i.FRAMEBUFFER,null)}}if(q){e.bindTexture(i.TEXTURE_CUBE_MAP,X.__webglTexture),Nt(i.TEXTURE_CUBE_MAP,_);for(let lt=0;lt<6;lt++)if(_.mipmaps&&_.mipmaps.length>0)for(let gt=0;gt<_.mipmaps.length;gt++)Mt(F.__webglFramebuffer[lt][gt],E,_,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+lt,gt);else Mt(F.__webglFramebuffer[lt],E,_,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+lt,0);m(_)&&d(i.TEXTURE_CUBE_MAP),e.unbindTexture()}else if(St){for(let lt=0,gt=K.length;lt<gt;lt++){let Ht=K[lt],j=n.get(Ht);e.bindTexture(i.TEXTURE_2D,j.__webglTexture),Nt(i.TEXTURE_2D,Ht),Mt(F.__webglFramebuffer,E,Ht,i.COLOR_ATTACHMENT0+lt,i.TEXTURE_2D,0),m(Ht)&&d(i.TEXTURE_2D)}e.unbindTexture()}else{let lt=i.TEXTURE_2D;if((E.isWebGL3DRenderTarget||E.isWebGLArrayRenderTarget)&&(lt=E.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),e.bindTexture(lt,X.__webglTexture),Nt(lt,_),_.mipmaps&&_.mipmaps.length>0)for(let gt=0;gt<_.mipmaps.length;gt++)Mt(F.__webglFramebuffer[gt],E,_,i.COLOR_ATTACHMENT0,lt,gt);else Mt(F.__webglFramebuffer,E,_,i.COLOR_ATTACHMENT0,lt,0);m(_)&&d(lt),e.unbindTexture()}E.depthBuffer&&Dt(E)}function $(E){let _=E.textures;for(let F=0,X=_.length;F<X;F++){let K=_[F];if(m(K)){let q=T(E),St=n.get(K).__webglTexture;e.bindTexture(q,St),d(q),e.unbindTexture()}}}let et=[],w=[];function wt(E){if(E.samples>0){if(_t(E)===!1){let _=E.textures,F=E.width,X=E.height,K=i.COLOR_BUFFER_BIT,q=E.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,St=n.get(E),lt=_.length>1;if(lt)for(let gt=0;gt<_.length;gt++)e.bindFramebuffer(i.FRAMEBUFFER,St.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+gt,i.RENDERBUFFER,null),e.bindFramebuffer(i.FRAMEBUFFER,St.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+gt,i.TEXTURE_2D,null,0);e.bindFramebuffer(i.READ_FRAMEBUFFER,St.__webglMultisampledFramebuffer),e.bindFramebuffer(i.DRAW_FRAMEBUFFER,St.__webglFramebuffer);for(let gt=0;gt<_.length;gt++){if(E.resolveDepthBuffer&&(E.depthBuffer&&(K|=i.DEPTH_BUFFER_BIT),E.stencilBuffer&&E.resolveStencilBuffer&&(K|=i.STENCIL_BUFFER_BIT)),lt){i.framebufferRenderbuffer(i.READ_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.RENDERBUFFER,St.__webglColorRenderbuffer[gt]);let Ht=n.get(_[gt]).__webglTexture;i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,Ht,0)}i.blitFramebuffer(0,0,F,X,0,0,F,X,K,i.NEAREST),c===!0&&(et.length=0,w.length=0,et.push(i.COLOR_ATTACHMENT0+gt),E.depthBuffer&&E.resolveDepthBuffer===!1&&(et.push(q),w.push(q),i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,w)),i.invalidateFramebuffer(i.READ_FRAMEBUFFER,et))}if(e.bindFramebuffer(i.READ_FRAMEBUFFER,null),e.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),lt)for(let gt=0;gt<_.length;gt++){e.bindFramebuffer(i.FRAMEBUFFER,St.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+gt,i.RENDERBUFFER,St.__webglColorRenderbuffer[gt]);let Ht=n.get(_[gt]).__webglTexture;e.bindFramebuffer(i.FRAMEBUFFER,St.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+gt,i.TEXTURE_2D,Ht,0)}e.bindFramebuffer(i.DRAW_FRAMEBUFFER,St.__webglMultisampledFramebuffer)}else if(E.depthBuffer&&E.resolveDepthBuffer===!1&&c){let _=E.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,[_])}}}function Q(E){return Math.min(s.maxSamples,E.samples)}function _t(E){let _=n.get(E);return E.samples>0&&t.has("WEBGL_multisampled_render_to_texture")===!0&&_.__useRenderToTexture!==!1}function at(E){let _=a.render.frame;h.get(E)!==_&&(h.set(E,_),E.update())}function Rt(E,_){let F=E.colorSpace,X=E.format,K=E.type;return E.isCompressedTexture===!0||E.isVideoTexture===!0||F!==Mi&&F!==_n&&(Xt.getTransfer(F)===Kt?(X!==ke||K!==on)&&console.warn("THREE.WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):console.error("THREE.WebGLTextures: Unsupported texture color space:",F)),_}function mt(E){return typeof HTMLImageElement<"u"&&E instanceof HTMLImageElement?(l.width=E.naturalWidth||E.width,l.height=E.naturalHeight||E.height):typeof VideoFrame<"u"&&E instanceof VideoFrame?(l.width=E.displayWidth,l.height=E.displayHeight):(l.width=E.width,l.height=E.height),l}this.allocateTextureUnit=O,this.resetTextureUnits=H,this.setTexture2D=Z,this.setTexture2DArray=V,this.setTexture3D=tt,this.setTextureCube=G,this.rebindTextures=Pt,this.setupRenderTarget=Wt,this.updateRenderTargetMipmap=$,this.updateMultisampleRenderTarget=wt,this.setupDepthRenderbuffer=Dt,this.setupFrameBufferTexture=Mt,this.useMultisampledRTT=_t}function tm(i,t){function e(n,s=_n){let r,a=Xt.getTransfer(s);if(n===on)return i.UNSIGNED_BYTE;if(n===xo)return i.UNSIGNED_SHORT_4_4_4_4;if(n===vo)return i.UNSIGNED_SHORT_5_5_5_1;if(n===qc)return i.UNSIGNED_INT_5_9_9_9_REV;if(n===Wc)return i.BYTE;if(n===Xc)return i.SHORT;if(n===Bi)return i.UNSIGNED_SHORT;if(n===_o)return i.INT;if(n===On)return i.UNSIGNED_INT;if(n===sn)return i.FLOAT;if(n===Zi)return i.HALF_FLOAT;if(n===Yc)return i.ALPHA;if(n===Zc)return i.RGB;if(n===ke)return i.RGBA;if(n===Jc)return i.LUMINANCE;if(n===$c)return i.LUMINANCE_ALPHA;if(n===ci)return i.DEPTH_COMPONENT;if(n===mi)return i.DEPTH_STENCIL;if(n===Kc)return i.RED;if(n===yo)return i.RED_INTEGER;if(n===Qc)return i.RG;if(n===Mo)return i.RG_INTEGER;if(n===So)return i.RGBA_INTEGER;if(n===Ss||n===bs||n===Es||n===Ts)if(a===Kt)if(r=t.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(n===Ss)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===bs)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===Es)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===Ts)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=t.get("WEBGL_compressed_texture_s3tc"),r!==null){if(n===Ss)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===bs)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===Es)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===Ts)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===na||n===ia||n===sa||n===ra)if(r=t.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(n===na)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===ia)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===sa)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===ra)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===aa||n===oa||n===ca)if(r=t.get("WEBGL_compressed_texture_etc"),r!==null){if(n===aa||n===oa)return a===Kt?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(n===ca)return a===Kt?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC}else return null;if(n===la||n===ha||n===ua||n===da||n===fa||n===pa||n===ma||n===ga||n===_a||n===xa||n===va||n===ya||n===Ma||n===Sa)if(r=t.get("WEBGL_compressed_texture_astc"),r!==null){if(n===la)return a===Kt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===ha)return a===Kt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===ua)return a===Kt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===da)return a===Kt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===fa)return a===Kt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===pa)return a===Kt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===ma)return a===Kt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===ga)return a===Kt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===_a)return a===Kt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===xa)return a===Kt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===va)return a===Kt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===ya)return a===Kt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===Ma)return a===Kt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===Sa)return a===Kt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===ws||n===ba||n===Ea)if(r=t.get("EXT_texture_compression_bptc"),r!==null){if(n===ws)return a===Kt?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===ba)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===Ea)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===jc||n===Ta||n===wa||n===Aa)if(r=t.get("EXT_texture_compression_rgtc"),r!==null){if(n===ws)return r.COMPRESSED_RED_RGTC1_EXT;if(n===Ta)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===wa)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===Aa)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===pi?i.UNSIGNED_INT_24_8:i[n]!==void 0?i[n]:null}return{convert:e}}var Wa=class extends xe{constructor(t=[]){super(),this.isArrayCamera=!0,this.cameras=t}},xn=class extends Ee{constructor(){super(),this.isGroup=!0,this.type="Group"}},em={type:"move"},Di=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new xn,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new xn,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new L,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new L),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new xn,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new L,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new L),this._grip}dispatchEvent(t){return this._targetRay!==null&&this._targetRay.dispatchEvent(t),this._grip!==null&&this._grip.dispatchEvent(t),this._hand!==null&&this._hand.dispatchEvent(t),this}connect(t){if(t&&t.hand){let e=this._hand;if(e)for(let n of t.hand.values())this._getHandJoint(e,n)}return this.dispatchEvent({type:"connected",data:t}),this}disconnect(t){return this.dispatchEvent({type:"disconnected",data:t}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(t,e,n){let s=null,r=null,a=null,o=this._targetRay,c=this._grip,l=this._hand;if(t&&e.session.visibilityState!=="visible-blurred"){if(l&&t.hand){a=!0;for(let x of t.hand.values()){let m=e.getJointPose(x,n),d=this._getHandJoint(l,x);m!==null&&(d.matrix.fromArray(m.transform.matrix),d.matrix.decompose(d.position,d.rotation,d.scale),d.matrixWorldNeedsUpdate=!0,d.jointRadius=m.radius),d.visible=m!==null}let h=l.joints["index-finger-tip"],u=l.joints["thumb-tip"],f=h.position.distanceTo(u.position),p=.02,g=.005;l.inputState.pinching&&f>p+g?(l.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:t.handedness,target:this})):!l.inputState.pinching&&f<=p-g&&(l.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:t.handedness,target:this}))}else c!==null&&t.gripSpace&&(r=e.getPose(t.gripSpace,n),r!==null&&(c.matrix.fromArray(r.transform.matrix),c.matrix.decompose(c.position,c.rotation,c.scale),c.matrixWorldNeedsUpdate=!0,r.linearVelocity?(c.hasLinearVelocity=!0,c.linearVelocity.copy(r.linearVelocity)):c.hasLinearVelocity=!1,r.angularVelocity?(c.hasAngularVelocity=!0,c.angularVelocity.copy(r.angularVelocity)):c.hasAngularVelocity=!1));o!==null&&(s=e.getPose(t.targetRaySpace,n),s===null&&r!==null&&(s=r),s!==null&&(o.matrix.fromArray(s.transform.matrix),o.matrix.decompose(o.position,o.rotation,o.scale),o.matrixWorldNeedsUpdate=!0,s.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(s.linearVelocity)):o.hasLinearVelocity=!1,s.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(s.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(em)))}return o!==null&&(o.visible=s!==null),c!==null&&(c.visible=r!==null),l!==null&&(l.visible=a!==null),this}_getHandJoint(t,e){if(t.joints[e.jointName]===void 0){let n=new xn;n.matrixAutoUpdate=!1,n.visible=!1,t.joints[e.jointName]=n,t.add(n)}return t.joints[e.jointName]}},nm=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,im=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`,Xa=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(t,e,n){if(this.texture===null){let s=new Re,r=t.properties.get(s);r.__webglTexture=e.texture,(e.depthNear!=n.depthNear||e.depthFar!=n.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=s}}getMesh(t){if(this.texture!==null&&this.mesh===null){let e=t.cameras[0].viewport,n=new Ze({vertexShader:nm,fragmentShader:im,uniforms:{depthColor:{value:this.texture},depthWidth:{value:e.z},depthHeight:{value:e.w}}});this.mesh=new Ce(new xi(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},qa=class extends Mn{constructor(t,e){super();let n=this,s=null,r=1,a=null,o="local-floor",c=1,l=null,h=null,u=null,f=null,p=null,g=null,x=new Xa,m=e.getContextAttributes(),d=null,T=null,b=[],v=[],N=new rt,A=null,R=new xe;R.viewport=new ae;let P=new xe;P.viewport=new ae;let S=[R,P],y=new Wa,C=null,H=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(Y){let nt=b[Y];return nt===void 0&&(nt=new Di,b[Y]=nt),nt.getTargetRaySpace()},this.getControllerGrip=function(Y){let nt=b[Y];return nt===void 0&&(nt=new Di,b[Y]=nt),nt.getGripSpace()},this.getHand=function(Y){let nt=b[Y];return nt===void 0&&(nt=new Di,b[Y]=nt),nt.getHandSpace()};function O(Y){let nt=v.indexOf(Y.inputSource);if(nt===-1)return;let Mt=b[nt];Mt!==void 0&&(Mt.update(Y.inputSource,Y.frame,l||a),Mt.dispatchEvent({type:Y.type,data:Y.inputSource}))}function k(){s.removeEventListener("select",O),s.removeEventListener("selectstart",O),s.removeEventListener("selectend",O),s.removeEventListener("squeeze",O),s.removeEventListener("squeezestart",O),s.removeEventListener("squeezeend",O),s.removeEventListener("end",k),s.removeEventListener("inputsourceschange",Z);for(let Y=0;Y<b.length;Y++){let nt=v[Y];nt!==null&&(v[Y]=null,b[Y].disconnect(nt))}C=null,H=null,x.reset(),t.setRenderTarget(d),p=null,f=null,u=null,s=null,T=null,Yt.stop(),n.isPresenting=!1,t.setPixelRatio(A),t.setSize(N.width,N.height,!1),n.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(Y){r=Y,n.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(Y){o=Y,n.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return l||a},this.setReferenceSpace=function(Y){l=Y},this.getBaseLayer=function(){return f!==null?f:p},this.getBinding=function(){return u},this.getFrame=function(){return g},this.getSession=function(){return s},this.setSession=async function(Y){if(s=Y,s!==null){if(d=t.getRenderTarget(),s.addEventListener("select",O),s.addEventListener("selectstart",O),s.addEventListener("selectend",O),s.addEventListener("squeeze",O),s.addEventListener("squeezestart",O),s.addEventListener("squeezeend",O),s.addEventListener("end",k),s.addEventListener("inputsourceschange",Z),m.xrCompatible!==!0&&await e.makeXRCompatible(),A=t.getPixelRatio(),t.getSize(N),s.renderState.layers===void 0){let nt={antialias:m.antialias,alpha:!0,depth:m.depth,stencil:m.stencil,framebufferScaleFactor:r};p=new XRWebGLLayer(s,e,nt),s.updateRenderState({baseLayer:p}),t.setPixelRatio(1),t.setSize(p.framebufferWidth,p.framebufferHeight,!1),T=new cn(p.framebufferWidth,p.framebufferHeight,{format:ke,type:on,colorSpace:t.outputColorSpace,stencilBuffer:m.stencil})}else{let nt=null,Mt=null,st=null;m.depth&&(st=m.stencil?e.DEPTH24_STENCIL8:e.DEPTH_COMPONENT24,nt=m.stencil?mi:ci,Mt=m.stencil?pi:On);let Ct={colorFormat:e.RGBA8,depthFormat:st,scaleFactor:r};u=new XRWebGLBinding(s,e),f=u.createProjectionLayer(Ct),s.updateRenderState({layers:[f]}),t.setPixelRatio(1),t.setSize(f.textureWidth,f.textureHeight,!1),T=new cn(f.textureWidth,f.textureHeight,{format:ke,type:on,depthTexture:new Bs(f.textureWidth,f.textureHeight,Mt,void 0,void 0,void 0,void 0,void 0,void 0,nt),stencilBuffer:m.stencil,colorSpace:t.outputColorSpace,samples:m.antialias?4:0,resolveDepthBuffer:f.ignoreDepthValues===!1})}T.isXRRenderTarget=!0,this.setFoveation(c),l=null,a=await s.requestReferenceSpace(o),Yt.setContext(s),Yt.start(),n.isPresenting=!0,n.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(s!==null)return s.environmentBlendMode},this.getDepthTexture=function(){return x.getDepthTexture()};function Z(Y){for(let nt=0;nt<Y.removed.length;nt++){let Mt=Y.removed[nt],st=v.indexOf(Mt);st>=0&&(v[st]=null,b[st].disconnect(Mt))}for(let nt=0;nt<Y.added.length;nt++){let Mt=Y.added[nt],st=v.indexOf(Mt);if(st===-1){for(let Dt=0;Dt<b.length;Dt++)if(Dt>=v.length){v.push(Mt),st=Dt;break}else if(v[Dt]===null){v[Dt]=Mt,st=Dt;break}if(st===-1)break}let Ct=b[st];Ct&&Ct.connect(Mt)}}let V=new L,tt=new L;function G(Y,nt,Mt){V.setFromMatrixPosition(nt.matrixWorld),tt.setFromMatrixPosition(Mt.matrixWorld);let st=V.distanceTo(tt),Ct=nt.projectionMatrix.elements,Dt=Mt.projectionMatrix.elements,Pt=Ct[14]/(Ct[10]-1),Wt=Ct[14]/(Ct[10]+1),$=(Ct[9]+1)/Ct[5],et=(Ct[9]-1)/Ct[5],w=(Ct[8]-1)/Ct[0],wt=(Dt[8]+1)/Dt[0],Q=Pt*w,_t=Pt*wt,at=st/(-w+wt),Rt=at*-w;if(nt.matrixWorld.decompose(Y.position,Y.quaternion,Y.scale),Y.translateX(Rt),Y.translateZ(at),Y.matrixWorld.compose(Y.position,Y.quaternion,Y.scale),Y.matrixWorldInverse.copy(Y.matrixWorld).invert(),Ct[10]===-1)Y.projectionMatrix.copy(nt.projectionMatrix),Y.projectionMatrixInverse.copy(nt.projectionMatrixInverse);else{let mt=Pt+at,E=Wt+at,_=Q-Rt,F=_t+(st-Rt),X=$*Wt/E*mt,K=et*Wt/E*mt;Y.projectionMatrix.makePerspective(_,F,X,K,mt,E),Y.projectionMatrixInverse.copy(Y.projectionMatrix).invert()}}function ot(Y,nt){nt===null?Y.matrixWorld.copy(Y.matrix):Y.matrixWorld.multiplyMatrices(nt.matrixWorld,Y.matrix),Y.matrixWorldInverse.copy(Y.matrixWorld).invert()}this.updateCamera=function(Y){if(s===null)return;let nt=Y.near,Mt=Y.far;x.texture!==null&&(x.depthNear>0&&(nt=x.depthNear),x.depthFar>0&&(Mt=x.depthFar)),y.near=P.near=R.near=nt,y.far=P.far=R.far=Mt,(C!==y.near||H!==y.far)&&(s.updateRenderState({depthNear:y.near,depthFar:y.far}),C=y.near,H=y.far),R.layers.mask=Y.layers.mask|2,P.layers.mask=Y.layers.mask|4,y.layers.mask=R.layers.mask|P.layers.mask;let st=Y.parent,Ct=y.cameras;ot(y,st);for(let Dt=0;Dt<Ct.length;Dt++)ot(Ct[Dt],st);Ct.length===2?G(y,R,P):y.projectionMatrix.copy(R.projectionMatrix),pt(Y,y,st)};function pt(Y,nt,Mt){Mt===null?Y.matrix.copy(nt.matrixWorld):(Y.matrix.copy(Mt.matrixWorld),Y.matrix.invert(),Y.matrix.multiply(nt.matrixWorld)),Y.matrix.decompose(Y.position,Y.quaternion,Y.scale),Y.updateMatrixWorld(!0),Y.projectionMatrix.copy(nt.projectionMatrix),Y.projectionMatrixInverse.copy(nt.projectionMatrixInverse),Y.isPerspectiveCamera&&(Y.fov=Ra*2*Math.atan(1/Y.projectionMatrix.elements[5]),Y.zoom=1)}this.getCamera=function(){return y},this.getFoveation=function(){if(!(f===null&&p===null))return c},this.setFoveation=function(Y){c=Y,f!==null&&(f.fixedFoveation=Y),p!==null&&p.fixedFoveation!==void 0&&(p.fixedFoveation=Y)},this.hasDepthSensing=function(){return x.texture!==null},this.getDepthSensingMesh=function(){return x.getMesh(y)};let yt=null;function Nt(Y,nt){if(h=nt.getViewerPose(l||a),g=nt,h!==null){let Mt=h.views;p!==null&&(t.setRenderTargetFramebuffer(T,p.framebuffer),t.setRenderTarget(T));let st=!1;Mt.length!==y.cameras.length&&(y.cameras.length=0,st=!0);for(let Dt=0;Dt<Mt.length;Dt++){let Pt=Mt[Dt],Wt=null;if(p!==null)Wt=p.getViewport(Pt);else{let et=u.getViewSubImage(f,Pt);Wt=et.viewport,Dt===0&&(t.setRenderTargetTextures(T,et.colorTexture,f.ignoreDepthValues?void 0:et.depthStencilTexture),t.setRenderTarget(T))}let $=S[Dt];$===void 0&&($=new xe,$.layers.enable(Dt),$.viewport=new ae,S[Dt]=$),$.matrix.fromArray(Pt.transform.matrix),$.matrix.decompose($.position,$.quaternion,$.scale),$.projectionMatrix.fromArray(Pt.projectionMatrix),$.projectionMatrixInverse.copy($.projectionMatrix).invert(),$.viewport.set(Wt.x,Wt.y,Wt.width,Wt.height),Dt===0&&(y.matrix.copy($.matrix),y.matrix.decompose(y.position,y.quaternion,y.scale)),st===!0&&y.cameras.push($)}let Ct=s.enabledFeatures;if(Ct&&Ct.includes("depth-sensing")){let Dt=u.getDepthInformation(Mt[0]);Dt&&Dt.isValid&&Dt.texture&&x.init(t,Dt,s.renderState)}}for(let Mt=0;Mt<b.length;Mt++){let st=v[Mt],Ct=b[Mt];st!==null&&Ct!==void 0&&Ct.update(st,nt,l||a)}yt&&yt(Y,nt),nt.detectedPlanes&&n.dispatchEvent({type:"planesdetected",data:nt}),g=null}let Yt=new rl;Yt.setAnimationLoop(Nt),this.setAnimationLoop=function(Y){yt=Y},this.dispose=function(){}}},In=new Ye,sm=new oe;function rm(i,t){function e(m,d){m.matrixAutoUpdate===!0&&m.updateMatrix(),d.value.copy(m.matrix)}function n(m,d){d.color.getRGB(m.fogColor.value,sl(i)),d.isFog?(m.fogNear.value=d.near,m.fogFar.value=d.far):d.isFogExp2&&(m.fogDensity.value=d.density)}function s(m,d,T,b,v){d.isMeshBasicMaterial||d.isMeshLambertMaterial?r(m,d):d.isMeshToonMaterial?(r(m,d),u(m,d)):d.isMeshPhongMaterial?(r(m,d),h(m,d)):d.isMeshStandardMaterial?(r(m,d),f(m,d),d.isMeshPhysicalMaterial&&p(m,d,v)):d.isMeshMatcapMaterial?(r(m,d),g(m,d)):d.isMeshDepthMaterial?r(m,d):d.isMeshDistanceMaterial?(r(m,d),x(m,d)):d.isMeshNormalMaterial?r(m,d):d.isLineBasicMaterial?(a(m,d),d.isLineDashedMaterial&&o(m,d)):d.isPointsMaterial?c(m,d,T,b):d.isSpriteMaterial?l(m,d):d.isShadowMaterial?(m.color.value.copy(d.color),m.opacity.value=d.opacity):d.isShaderMaterial&&(d.uniformsNeedUpdate=!1)}function r(m,d){m.opacity.value=d.opacity,d.color&&m.diffuse.value.copy(d.color),d.emissive&&m.emissive.value.copy(d.emissive).multiplyScalar(d.emissiveIntensity),d.map&&(m.map.value=d.map,e(d.map,m.mapTransform)),d.alphaMap&&(m.alphaMap.value=d.alphaMap,e(d.alphaMap,m.alphaMapTransform)),d.bumpMap&&(m.bumpMap.value=d.bumpMap,e(d.bumpMap,m.bumpMapTransform),m.bumpScale.value=d.bumpScale,d.side===ge&&(m.bumpScale.value*=-1)),d.normalMap&&(m.normalMap.value=d.normalMap,e(d.normalMap,m.normalMapTransform),m.normalScale.value.copy(d.normalScale),d.side===ge&&m.normalScale.value.negate()),d.displacementMap&&(m.displacementMap.value=d.displacementMap,e(d.displacementMap,m.displacementMapTransform),m.displacementScale.value=d.displacementScale,m.displacementBias.value=d.displacementBias),d.emissiveMap&&(m.emissiveMap.value=d.emissiveMap,e(d.emissiveMap,m.emissiveMapTransform)),d.specularMap&&(m.specularMap.value=d.specularMap,e(d.specularMap,m.specularMapTransform)),d.alphaTest>0&&(m.alphaTest.value=d.alphaTest);let T=t.get(d),b=T.envMap,v=T.envMapRotation;b&&(m.envMap.value=b,In.copy(v),In.x*=-1,In.y*=-1,In.z*=-1,b.isCubeTexture&&b.isRenderTargetTexture===!1&&(In.y*=-1,In.z*=-1),m.envMapRotation.value.setFromMatrix4(sm.makeRotationFromEuler(In)),m.flipEnvMap.value=b.isCubeTexture&&b.isRenderTargetTexture===!1?-1:1,m.reflectivity.value=d.reflectivity,m.ior.value=d.ior,m.refractionRatio.value=d.refractionRatio),d.lightMap&&(m.lightMap.value=d.lightMap,m.lightMapIntensity.value=d.lightMapIntensity,e(d.lightMap,m.lightMapTransform)),d.aoMap&&(m.aoMap.value=d.aoMap,m.aoMapIntensity.value=d.aoMapIntensity,e(d.aoMap,m.aoMapTransform))}function a(m,d){m.diffuse.value.copy(d.color),m.opacity.value=d.opacity,d.map&&(m.map.value=d.map,e(d.map,m.mapTransform))}function o(m,d){m.dashSize.value=d.dashSize,m.totalSize.value=d.dashSize+d.gapSize,m.scale.value=d.scale}function c(m,d,T,b){m.diffuse.value.copy(d.color),m.opacity.value=d.opacity,m.size.value=d.size*T,m.scale.value=b*.5,d.map&&(m.map.value=d.map,e(d.map,m.uvTransform)),d.alphaMap&&(m.alphaMap.value=d.alphaMap,e(d.alphaMap,m.alphaMapTransform)),d.alphaTest>0&&(m.alphaTest.value=d.alphaTest)}function l(m,d){m.diffuse.value.copy(d.color),m.opacity.value=d.opacity,m.rotation.value=d.rotation,d.map&&(m.map.value=d.map,e(d.map,m.mapTransform)),d.alphaMap&&(m.alphaMap.value=d.alphaMap,e(d.alphaMap,m.alphaMapTransform)),d.alphaTest>0&&(m.alphaTest.value=d.alphaTest)}function h(m,d){m.specular.value.copy(d.specular),m.shininess.value=Math.max(d.shininess,1e-4)}function u(m,d){d.gradientMap&&(m.gradientMap.value=d.gradientMap)}function f(m,d){m.metalness.value=d.metalness,d.metalnessMap&&(m.metalnessMap.value=d.metalnessMap,e(d.metalnessMap,m.metalnessMapTransform)),m.roughness.value=d.roughness,d.roughnessMap&&(m.roughnessMap.value=d.roughnessMap,e(d.roughnessMap,m.roughnessMapTransform)),d.envMap&&(m.envMapIntensity.value=d.envMapIntensity)}function p(m,d,T){m.ior.value=d.ior,d.sheen>0&&(m.sheenColor.value.copy(d.sheenColor).multiplyScalar(d.sheen),m.sheenRoughness.value=d.sheenRoughness,d.sheenColorMap&&(m.sheenColorMap.value=d.sheenColorMap,e(d.sheenColorMap,m.sheenColorMapTransform)),d.sheenRoughnessMap&&(m.sheenRoughnessMap.value=d.sheenRoughnessMap,e(d.sheenRoughnessMap,m.sheenRoughnessMapTransform))),d.clearcoat>0&&(m.clearcoat.value=d.clearcoat,m.clearcoatRoughness.value=d.clearcoatRoughness,d.clearcoatMap&&(m.clearcoatMap.value=d.clearcoatMap,e(d.clearcoatMap,m.clearcoatMapTransform)),d.clearcoatRoughnessMap&&(m.clearcoatRoughnessMap.value=d.clearcoatRoughnessMap,e(d.clearcoatRoughnessMap,m.clearcoatRoughnessMapTransform)),d.clearcoatNormalMap&&(m.clearcoatNormalMap.value=d.clearcoatNormalMap,e(d.clearcoatNormalMap,m.clearcoatNormalMapTransform),m.clearcoatNormalScale.value.copy(d.clearcoatNormalScale),d.side===ge&&m.clearcoatNormalScale.value.negate())),d.dispersion>0&&(m.dispersion.value=d.dispersion),d.iridescence>0&&(m.iridescence.value=d.iridescence,m.iridescenceIOR.value=d.iridescenceIOR,m.iridescenceThicknessMinimum.value=d.iridescenceThicknessRange[0],m.iridescenceThicknessMaximum.value=d.iridescenceThicknessRange[1],d.iridescenceMap&&(m.iridescenceMap.value=d.iridescenceMap,e(d.iridescenceMap,m.iridescenceMapTransform)),d.iridescenceThicknessMap&&(m.iridescenceThicknessMap.value=d.iridescenceThicknessMap,e(d.iridescenceThicknessMap,m.iridescenceThicknessMapTransform))),d.transmission>0&&(m.transmission.value=d.transmission,m.transmissionSamplerMap.value=T.texture,m.transmissionSamplerSize.value.set(T.width,T.height),d.transmissionMap&&(m.transmissionMap.value=d.transmissionMap,e(d.transmissionMap,m.transmissionMapTransform)),m.thickness.value=d.thickness,d.thicknessMap&&(m.thicknessMap.value=d.thicknessMap,e(d.thicknessMap,m.thicknessMapTransform)),m.attenuationDistance.value=d.attenuationDistance,m.attenuationColor.value.copy(d.attenuationColor)),d.anisotropy>0&&(m.anisotropyVector.value.set(d.anisotropy*Math.cos(d.anisotropyRotation),d.anisotropy*Math.sin(d.anisotropyRotation)),d.anisotropyMap&&(m.anisotropyMap.value=d.anisotropyMap,e(d.anisotropyMap,m.anisotropyMapTransform))),m.specularIntensity.value=d.specularIntensity,m.specularColor.value.copy(d.specularColor),d.specularColorMap&&(m.specularColorMap.value=d.specularColorMap,e(d.specularColorMap,m.specularColorMapTransform)),d.specularIntensityMap&&(m.specularIntensityMap.value=d.specularIntensityMap,e(d.specularIntensityMap,m.specularIntensityMapTransform))}function g(m,d){d.matcap&&(m.matcap.value=d.matcap)}function x(m,d){let T=t.get(d).light;m.referencePosition.value.setFromMatrixPosition(T.matrixWorld),m.nearDistance.value=T.shadow.camera.near,m.farDistance.value=T.shadow.camera.far}return{refreshFogUniforms:n,refreshMaterialUniforms:s}}function am(i,t,e,n){let s={},r={},a=[],o=i.getParameter(i.MAX_UNIFORM_BUFFER_BINDINGS);function c(T,b){let v=b.program;n.uniformBlockBinding(T,v)}function l(T,b){let v=s[T.id];v===void 0&&(g(T),v=h(T),s[T.id]=v,T.addEventListener("dispose",m));let N=b.program;n.updateUBOMapping(T,N);let A=t.render.frame;r[T.id]!==A&&(f(T),r[T.id]=A)}function h(T){let b=u();T.__bindingPointIndex=b;let v=i.createBuffer(),N=T.__size,A=T.usage;return i.bindBuffer(i.UNIFORM_BUFFER,v),i.bufferData(i.UNIFORM_BUFFER,N,A),i.bindBuffer(i.UNIFORM_BUFFER,null),i.bindBufferBase(i.UNIFORM_BUFFER,b,v),v}function u(){for(let T=0;T<o;T++)if(a.indexOf(T)===-1)return a.push(T),T;return console.error("THREE.WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0}function f(T){let b=s[T.id],v=T.uniforms,N=T.__cache;i.bindBuffer(i.UNIFORM_BUFFER,b);for(let A=0,R=v.length;A<R;A++){let P=Array.isArray(v[A])?v[A]:[v[A]];for(let S=0,y=P.length;S<y;S++){let C=P[S];if(p(C,A,S,N)===!0){let H=C.__offset,O=Array.isArray(C.value)?C.value:[C.value],k=0;for(let Z=0;Z<O.length;Z++){let V=O[Z],tt=x(V);typeof V=="number"||typeof V=="boolean"?(C.__data[0]=V,i.bufferSubData(i.UNIFORM_BUFFER,H+k,C.__data)):V.isMatrix3?(C.__data[0]=V.elements[0],C.__data[1]=V.elements[1],C.__data[2]=V.elements[2],C.__data[3]=0,C.__data[4]=V.elements[3],C.__data[5]=V.elements[4],C.__data[6]=V.elements[5],C.__data[7]=0,C.__data[8]=V.elements[6],C.__data[9]=V.elements[7],C.__data[10]=V.elements[8],C.__data[11]=0):(V.toArray(C.__data,k),k+=tt.storage/Float32Array.BYTES_PER_ELEMENT)}i.bufferSubData(i.UNIFORM_BUFFER,H,C.__data)}}}i.bindBuffer(i.UNIFORM_BUFFER,null)}function p(T,b,v,N){let A=T.value,R=b+"_"+v;if(N[R]===void 0)return typeof A=="number"||typeof A=="boolean"?N[R]=A:N[R]=A.clone(),!0;{let P=N[R];if(typeof A=="number"||typeof A=="boolean"){if(P!==A)return N[R]=A,!0}else if(P.equals(A)===!1)return P.copy(A),!0}return!1}function g(T){let b=T.uniforms,v=0,N=16;for(let R=0,P=b.length;R<P;R++){let S=Array.isArray(b[R])?b[R]:[b[R]];for(let y=0,C=S.length;y<C;y++){let H=S[y],O=Array.isArray(H.value)?H.value:[H.value];for(let k=0,Z=O.length;k<Z;k++){let V=O[k],tt=x(V),G=v%N,ot=G%tt.boundary,pt=G+ot;v+=ot,pt!==0&&N-pt<tt.storage&&(v+=N-pt),H.__data=new Float32Array(tt.storage/Float32Array.BYTES_PER_ELEMENT),H.__offset=v,v+=tt.storage}}}let A=v%N;return A>0&&(v+=N-A),T.__size=v,T.__cache={},this}function x(T){let b={boundary:0,storage:0};return typeof T=="number"||typeof T=="boolean"?(b.boundary=4,b.storage=4):T.isVector2?(b.boundary=8,b.storage=8):T.isVector3||T.isColor?(b.boundary=16,b.storage=12):T.isVector4?(b.boundary=16,b.storage=16):T.isMatrix3?(b.boundary=48,b.storage=48):T.isMatrix4?(b.boundary=64,b.storage=64):T.isTexture?console.warn("THREE.WebGLRenderer: Texture samplers can not be part of an uniforms group."):console.warn("THREE.WebGLRenderer: Unsupported uniform value type.",T),b}function m(T){let b=T.target;b.removeEventListener("dispose",m);let v=a.indexOf(b.__bindingPointIndex);a.splice(v,1),i.deleteBuffer(s[b.id]),delete s[b.id],delete r[b.id]}function d(){for(let T in s)i.deleteBuffer(s[T]);a=[],s={},r={}}return{bind:c,update:l,dispose:d}}var zs=class{constructor(t={}){let{canvas:e=lh(),context:n=null,depth:s=!0,stencil:r=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:c=!0,preserveDrawingBuffer:l=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:u=!1,reverseDepthBuffer:f=!1}=t;this.isWebGLRenderer=!0;let p;if(n!==null){if(typeof WebGLRenderingContext<"u"&&n instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");p=n.getContextAttributes().alpha}else p=a;let g=new Uint32Array(4),x=new Int32Array(4),m=null,d=null,T=[],b=[];this.domElement=e,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this._outputColorSpace=Se,this.toneMapping=yn,this.toneMappingExposure=1;let v=this,N=!1,A=0,R=0,P=null,S=-1,y=null,C=new ae,H=new ae,O=null,k=new Vt(0),Z=0,V=e.width,tt=e.height,G=1,ot=null,pt=null,yt=new ae(0,0,V,tt),Nt=new ae(0,0,V,tt),Yt=!1,Y=new ki,nt=!1,Mt=!1,st=new oe,Ct=new oe,Dt=new L,Pt=new ae,Wt={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},$=!1;function et(){return P===null?G:1}let w=n;function wt(M,D){return e.getContext(M,D)}try{let M={alpha:!0,depth:s,stencil:r,antialias:o,premultipliedAlpha:c,preserveDrawingBuffer:l,powerPreference:h,failIfMajorPerformanceCaveat:u};if("setAttribute"in e&&e.setAttribute("data-engine",`three.js r${mo}`),e.addEventListener("webglcontextlost",J,!1),e.addEventListener("webglcontextrestored",ft,!1),e.addEventListener("webglcontextcreationerror",ut,!1),w===null){let D="webgl2";if(w=wt(D,M),w===null)throw wt(D)?new Error("Error creating WebGL context with your selected attributes."):new Error("Error creating WebGL context.")}}catch(M){throw console.error("THREE.WebGLRenderer: "+M.message),M}let Q,_t,at,Rt,mt,E,_,F,X,K,q,St,lt,gt,Ht,j,xt,It,Lt,vt,Gt,zt,Qt,I;function ht(){Q=new Sf(w),Q.init(),zt=new tm(w,Q),_t=new gf(w,Q,t,zt),at=new Kp(w,Q),_t.reverseDepthBuffer&&f&&at.buffers.depth.setReversed(!0),Rt=new Tf(w),mt=new Bp,E=new jp(w,Q,at,mt,_t,zt,Rt),_=new xf(v),F=new Mf(v),X=new Ph(w),Qt=new pf(w,X),K=new bf(w,X,Rt,Qt),q=new Af(w,K,X,Rt),Lt=new wf(w,_t,E),j=new _f(mt),St=new Op(v,_,F,Q,_t,Qt,j),lt=new rm(v,mt),gt=new kp,Ht=new qp(Q),It=new ff(v,_,F,at,q,p,c),xt=new Jp(v,q,_t),I=new am(w,Rt,_t,at),vt=new mf(w,Q,Rt),Gt=new Ef(w,Q,Rt),Rt.programs=St.programs,v.capabilities=_t,v.extensions=Q,v.properties=mt,v.renderLists=gt,v.shadowMap=xt,v.state=at,v.info=Rt}ht();let W=new qa(v,w);this.xr=W,this.getContext=function(){return w},this.getContextAttributes=function(){return w.getContextAttributes()},this.forceContextLoss=function(){let M=Q.get("WEBGL_lose_context");M&&M.loseContext()},this.forceContextRestore=function(){let M=Q.get("WEBGL_lose_context");M&&M.restoreContext()},this.getPixelRatio=function(){return G},this.setPixelRatio=function(M){M!==void 0&&(G=M,this.setSize(V,tt,!1))},this.getSize=function(M){return M.set(V,tt)},this.setSize=function(M,D,B=!0){if(W.isPresenting){console.warn("THREE.WebGLRenderer: Can't change size while VR device is presenting.");return}V=M,tt=D,e.width=Math.floor(M*G),e.height=Math.floor(D*G),B===!0&&(e.style.width=M+"px",e.style.height=D+"px"),this.setViewport(0,0,M,D)},this.getDrawingBufferSize=function(M){return M.set(V*G,tt*G).floor()},this.setDrawingBufferSize=function(M,D,B){V=M,tt=D,G=B,e.width=Math.floor(M*B),e.height=Math.floor(D*B),this.setViewport(0,0,M,D)},this.getCurrentViewport=function(M){return M.copy(C)},this.getViewport=function(M){return M.copy(yt)},this.setViewport=function(M,D,B,z){M.isVector4?yt.set(M.x,M.y,M.z,M.w):yt.set(M,D,B,z),at.viewport(C.copy(yt).multiplyScalar(G).round())},this.getScissor=function(M){return M.copy(Nt)},this.setScissor=function(M,D,B,z){M.isVector4?Nt.set(M.x,M.y,M.z,M.w):Nt.set(M,D,B,z),at.scissor(H.copy(Nt).multiplyScalar(G).round())},this.getScissorTest=function(){return Yt},this.setScissorTest=function(M){at.setScissorTest(Yt=M)},this.setOpaqueSort=function(M){ot=M},this.setTransparentSort=function(M){pt=M},this.getClearColor=function(M){return M.copy(It.getClearColor())},this.setClearColor=function(){It.setClearColor.apply(It,arguments)},this.getClearAlpha=function(){return It.getClearAlpha()},this.setClearAlpha=function(){It.setClearAlpha.apply(It,arguments)},this.clear=function(M=!0,D=!0,B=!0){let z=0;if(M){let U=!1;if(P!==null){let it=P.texture.format;U=it===So||it===Mo||it===yo}if(U){let it=P.texture.type,dt=it===on||it===On||it===Bi||it===pi||it===xo||it===vo,bt=It.getClearColor(),Et=It.getClearAlpha(),Ut=bt.r,Ot=bt.g,Tt=bt.b;dt?(g[0]=Ut,g[1]=Ot,g[2]=Tt,g[3]=Et,w.clearBufferuiv(w.COLOR,0,g)):(x[0]=Ut,x[1]=Ot,x[2]=Tt,x[3]=Et,w.clearBufferiv(w.COLOR,0,x))}else z|=w.COLOR_BUFFER_BIT}D&&(z|=w.DEPTH_BUFFER_BIT),B&&(z|=w.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),w.clear(z)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.dispose=function(){e.removeEventListener("webglcontextlost",J,!1),e.removeEventListener("webglcontextrestored",ft,!1),e.removeEventListener("webglcontextcreationerror",ut,!1),gt.dispose(),Ht.dispose(),mt.dispose(),_.dispose(),F.dispose(),q.dispose(),Qt.dispose(),I.dispose(),St.dispose(),W.dispose(),W.removeEventListener("sessionstart",Ao),W.removeEventListener("sessionend",Co),En.stop()};function J(M){M.preventDefault(),console.log("THREE.WebGLRenderer: Context Lost."),N=!0}function ft(){console.log("THREE.WebGLRenderer: Context Restored."),N=!1;let M=Rt.autoReset,D=xt.enabled,B=xt.autoUpdate,z=xt.needsUpdate,U=xt.type;ht(),Rt.autoReset=M,xt.enabled=D,xt.autoUpdate=B,xt.needsUpdate=z,xt.type=U}function ut(M){console.error("THREE.WebGLRenderer: A WebGL context could not be created. Reason: ",M.statusMessage)}function Ft(M){let D=M.target;D.removeEventListener("dispose",Ft),re(D)}function re(M){fe(M),mt.remove(M)}function fe(M){let D=mt.get(M).programs;D!==void 0&&(D.forEach(function(B){St.releaseProgram(B)}),M.isShaderMaterial&&St.releaseShaderCache(M))}this.renderBufferDirect=function(M,D,B,z,U,it){D===null&&(D=Wt);let dt=U.isMesh&&U.matrixWorld.determinant()<0,bt=fl(M,D,B,z,U);at.setMaterial(z,dt);let Et=B.index,Ut=1;if(z.wireframe===!0){if(Et=K.getWireframeAttribute(B),Et===void 0)return;Ut=2}let Ot=B.drawRange,Tt=B.attributes.position,qt=Ot.start*Ut,jt=(Ot.start+Ot.count)*Ut;it!==null&&(qt=Math.max(qt,it.start*Ut),jt=Math.min(jt,(it.start+it.count)*Ut)),Et!==null?(qt=Math.max(qt,0),jt=Math.min(jt,Et.count)):Tt!=null&&(qt=Math.max(qt,0),jt=Math.min(jt,Tt.count));let ee=jt-qt;if(ee<0||ee===1/0)return;Qt.setup(U,z,bt,B,Et);let ye,Zt=vt;if(Et!==null&&(ye=X.get(Et),Zt=Gt,Zt.setIndex(ye)),U.isMesh)z.wireframe===!0?(at.setLineWidth(z.wireframeLinewidth*et()),Zt.setMode(w.LINES)):Zt.setMode(w.TRIANGLES);else if(U.isLine){let At=z.linewidth;At===void 0&&(At=1),at.setLineWidth(At*et()),U.isLineSegments?Zt.setMode(w.LINES):U.isLineLoop?Zt.setMode(w.LINE_LOOP):Zt.setMode(w.LINE_STRIP)}else U.isPoints?Zt.setMode(w.POINTS):U.isSprite&&Zt.setMode(w.TRIANGLES);if(U.isBatchedMesh)if(U._multiDrawInstances!==null)Zt.renderMultiDrawInstances(U._multiDrawStarts,U._multiDrawCounts,U._multiDrawCount,U._multiDrawInstances);else if(Q.get("WEBGL_multi_draw"))Zt.renderMultiDraw(U._multiDrawStarts,U._multiDrawCounts,U._multiDrawCount);else{let At=U._multiDrawStarts,$e=U._multiDrawCounts,Jt=U._multiDrawCount,Ue=Et?X.get(Et).bytesPerElement:1,Wn=mt.get(z).currentProgram.getUniforms();for(let Te=0;Te<Jt;Te++)Wn.setValue(w,"_gl_DrawID",Te),Zt.render(At[Te]/Ue,$e[Te])}else if(U.isInstancedMesh)Zt.renderInstances(qt,ee,U.count);else if(B.isInstancedBufferGeometry){let At=B._maxInstanceCount!==void 0?B._maxInstanceCount:1/0,$e=Math.min(B.instanceCount,At);Zt.renderInstances(qt,ee,$e)}else Zt.render(qt,ee)};function $t(M,D,B){M.transparent===!0&&M.side===ze&&M.forceSinglePass===!1?(M.side=ge,M.needsUpdate=!0,$i(M,D,B),M.side=qe,M.needsUpdate=!0,$i(M,D,B),M.side=ze):$i(M,D,B)}this.compile=function(M,D,B=null){B===null&&(B=M),d=Ht.get(B),d.init(D),b.push(d),B.traverseVisible(function(U){U.isLight&&U.layers.test(D.layers)&&(d.pushLight(U),U.castShadow&&d.pushShadow(U))}),M!==B&&M.traverseVisible(function(U){U.isLight&&U.layers.test(D.layers)&&(d.pushLight(U),U.castShadow&&d.pushShadow(U))}),d.setupLights();let z=new Set;return M.traverse(function(U){if(!(U.isMesh||U.isPoints||U.isLine||U.isSprite))return;let it=U.material;if(it)if(Array.isArray(it))for(let dt=0;dt<it.length;dt++){let bt=it[dt];$t(bt,B,U),z.add(bt)}else $t(it,B,U),z.add(it)}),b.pop(),d=null,z},this.compileAsync=function(M,D,B=null){let z=this.compile(M,D,B);return new Promise(U=>{function it(){if(z.forEach(function(dt){mt.get(dt).currentProgram.isReady()&&z.delete(dt)}),z.size===0){U(M);return}setTimeout(it,10)}Q.get("KHR_parallel_shader_compile")!==null?it():setTimeout(it,10)})};let De=null;function Je(M){De&&De(M)}function Ao(){En.stop()}function Co(){En.start()}let En=new rl;En.setAnimationLoop(Je),typeof self<"u"&&En.setContext(self),this.setAnimationLoop=function(M){De=M,W.setAnimationLoop(M),M===null?En.stop():En.start()},W.addEventListener("sessionstart",Ao),W.addEventListener("sessionend",Co),this.render=function(M,D){if(D!==void 0&&D.isCamera!==!0){console.error("THREE.WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(N===!0)return;if(M.matrixWorldAutoUpdate===!0&&M.updateMatrixWorld(),D.parent===null&&D.matrixWorldAutoUpdate===!0&&D.updateMatrixWorld(),W.enabled===!0&&W.isPresenting===!0&&(W.cameraAutoUpdate===!0&&W.updateCamera(D),D=W.getCamera()),M.isScene===!0&&M.onBeforeRender(v,M,D,P),d=Ht.get(M,b.length),d.init(D),b.push(d),Ct.multiplyMatrices(D.projectionMatrix,D.matrixWorldInverse),Y.setFromProjectionMatrix(Ct),Mt=this.localClippingEnabled,nt=j.init(this.clippingPlanes,Mt),m=gt.get(M,T.length),m.init(),T.push(m),W.enabled===!0&&W.isPresenting===!0){let it=v.xr.getDepthSensingMesh();it!==null&&cr(it,D,-1/0,v.sortObjects)}cr(M,D,0,v.sortObjects),m.finish(),v.sortObjects===!0&&m.sort(ot,pt),$=W.enabled===!1||W.isPresenting===!1||W.hasDepthSensing()===!1,$&&It.addToRenderList(m,M),this.info.render.frame++,nt===!0&&j.beginShadows();let B=d.state.shadowsArray;xt.render(B,M,D),nt===!0&&j.endShadows(),this.info.autoReset===!0&&this.info.reset();let z=m.opaque,U=m.transmissive;if(d.setupLights(),D.isArrayCamera){let it=D.cameras;if(U.length>0)for(let dt=0,bt=it.length;dt<bt;dt++){let Et=it[dt];Io(z,U,M,Et)}$&&It.render(M);for(let dt=0,bt=it.length;dt<bt;dt++){let Et=it[dt];Ro(m,M,Et,Et.viewport)}}else U.length>0&&Io(z,U,M,D),$&&It.render(M),Ro(m,M,D);P!==null&&(E.updateMultisampleRenderTarget(P),E.updateRenderTargetMipmap(P)),M.isScene===!0&&M.onAfterRender(v,M,D),Qt.resetDefaultState(),S=-1,y=null,b.pop(),b.length>0?(d=b[b.length-1],nt===!0&&j.setGlobalState(v.clippingPlanes,d.state.camera)):d=null,T.pop(),T.length>0?m=T[T.length-1]:m=null};function cr(M,D,B,z){if(M.visible===!1)return;if(M.layers.test(D.layers)){if(M.isGroup)B=M.renderOrder;else if(M.isLOD)M.autoUpdate===!0&&M.update(D);else if(M.isLight)d.pushLight(M),M.castShadow&&d.pushShadow(M);else if(M.isSprite){if(!M.frustumCulled||Y.intersectsSprite(M)){z&&Pt.setFromMatrixPosition(M.matrixWorld).applyMatrix4(Ct);let dt=q.update(M),bt=M.material;bt.visible&&m.push(M,dt,bt,B,Pt.z,null)}}else if((M.isMesh||M.isLine||M.isPoints)&&(!M.frustumCulled||Y.intersectsObject(M))){let dt=q.update(M),bt=M.material;if(z&&(M.boundingSphere!==void 0?(M.boundingSphere===null&&M.computeBoundingSphere(),Pt.copy(M.boundingSphere.center)):(dt.boundingSphere===null&&dt.computeBoundingSphere(),Pt.copy(dt.boundingSphere.center)),Pt.applyMatrix4(M.matrixWorld).applyMatrix4(Ct)),Array.isArray(bt)){let Et=dt.groups;for(let Ut=0,Ot=Et.length;Ut<Ot;Ut++){let Tt=Et[Ut],qt=bt[Tt.materialIndex];qt&&qt.visible&&m.push(M,dt,qt,B,Pt.z,Tt)}}else bt.visible&&m.push(M,dt,bt,B,Pt.z,null)}}let it=M.children;for(let dt=0,bt=it.length;dt<bt;dt++)cr(it[dt],D,B,z)}function Ro(M,D,B,z){let U=M.opaque,it=M.transmissive,dt=M.transparent;d.setupLightsView(B),nt===!0&&j.setGlobalState(v.clippingPlanes,B),z&&at.viewport(C.copy(z)),U.length>0&&Ji(U,D,B),it.length>0&&Ji(it,D,B),dt.length>0&&Ji(dt,D,B),at.buffers.depth.setTest(!0),at.buffers.depth.setMask(!0),at.buffers.color.setMask(!0),at.setPolygonOffset(!1)}function Io(M,D,B,z){if((B.isScene===!0?B.overrideMaterial:null)!==null)return;d.state.transmissionRenderTarget[z.id]===void 0&&(d.state.transmissionRenderTarget[z.id]=new cn(1,1,{generateMipmaps:!0,type:Q.has("EXT_color_buffer_half_float")||Q.has("EXT_color_buffer_float")?Zi:on,minFilter:Fn,samples:4,stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:Xt.workingColorSpace}));let it=d.state.transmissionRenderTarget[z.id],dt=z.viewport||C;it.setSize(dt.z,dt.w);let bt=v.getRenderTarget();v.setRenderTarget(it),v.getClearColor(k),Z=v.getClearAlpha(),Z<1&&v.setClearColor(16777215,.5),v.clear(),$&&It.render(B);let Et=v.toneMapping;v.toneMapping=yn;let Ut=z.viewport;if(z.viewport!==void 0&&(z.viewport=void 0),d.setupLightsView(z),nt===!0&&j.setGlobalState(v.clippingPlanes,z),Ji(M,B,z),E.updateMultisampleRenderTarget(it),E.updateRenderTargetMipmap(it),Q.has("WEBGL_multisampled_render_to_texture")===!1){let Ot=!1;for(let Tt=0,qt=D.length;Tt<qt;Tt++){let jt=D[Tt],ee=jt.object,ye=jt.geometry,Zt=jt.material,At=jt.group;if(Zt.side===ze&&ee.layers.test(z.layers)){let $e=Zt.side;Zt.side=ge,Zt.needsUpdate=!0,Po(ee,B,z,ye,Zt,At),Zt.side=$e,Zt.needsUpdate=!0,Ot=!0}}Ot===!0&&(E.updateMultisampleRenderTarget(it),E.updateRenderTargetMipmap(it))}v.setRenderTarget(bt),v.setClearColor(k,Z),Ut!==void 0&&(z.viewport=Ut),v.toneMapping=Et}function Ji(M,D,B){let z=D.isScene===!0?D.overrideMaterial:null;for(let U=0,it=M.length;U<it;U++){let dt=M[U],bt=dt.object,Et=dt.geometry,Ut=z===null?dt.material:z,Ot=dt.group;bt.layers.test(B.layers)&&Po(bt,D,B,Et,Ut,Ot)}}function Po(M,D,B,z,U,it){M.onBeforeRender(v,D,B,z,U,it),M.modelViewMatrix.multiplyMatrices(B.matrixWorldInverse,M.matrixWorld),M.normalMatrix.getNormalMatrix(M.modelViewMatrix),U.onBeforeRender(v,D,B,z,M,it),U.transparent===!0&&U.side===ze&&U.forceSinglePass===!1?(U.side=ge,U.needsUpdate=!0,v.renderBufferDirect(B,D,z,U,M,it),U.side=qe,U.needsUpdate=!0,v.renderBufferDirect(B,D,z,U,M,it),U.side=ze):v.renderBufferDirect(B,D,z,U,M,it),M.onAfterRender(v,D,B,z,U,it)}function $i(M,D,B){D.isScene!==!0&&(D=Wt);let z=mt.get(M),U=d.state.lights,it=d.state.shadowsArray,dt=U.state.version,bt=St.getParameters(M,U.state,it,D,B),Et=St.getProgramCacheKey(bt),Ut=z.programs;z.environment=M.isMeshStandardMaterial?D.environment:null,z.fog=D.fog,z.envMap=(M.isMeshStandardMaterial?F:_).get(M.envMap||z.environment),z.envMapRotation=z.environment!==null&&M.envMap===null?D.environmentRotation:M.envMapRotation,Ut===void 0&&(M.addEventListener("dispose",Ft),Ut=new Map,z.programs=Ut);let Ot=Ut.get(Et);if(Ot!==void 0){if(z.currentProgram===Ot&&z.lightsStateVersion===dt)return Do(M,bt),Ot}else bt.uniforms=St.getUniforms(M),M.onBeforeCompile(bt,v),Ot=St.acquireProgram(bt,Et),Ut.set(Et,Ot),z.uniforms=bt.uniforms;let Tt=z.uniforms;return(!M.isShaderMaterial&&!M.isRawShaderMaterial||M.clipping===!0)&&(Tt.clippingPlanes=j.uniform),Do(M,bt),z.needsLights=ml(M),z.lightsStateVersion=dt,z.needsLights&&(Tt.ambientLightColor.value=U.state.ambient,Tt.lightProbe.value=U.state.probe,Tt.directionalLights.value=U.state.directional,Tt.directionalLightShadows.value=U.state.directionalShadow,Tt.spotLights.value=U.state.spot,Tt.spotLightShadows.value=U.state.spotShadow,Tt.rectAreaLights.value=U.state.rectArea,Tt.ltc_1.value=U.state.rectAreaLTC1,Tt.ltc_2.value=U.state.rectAreaLTC2,Tt.pointLights.value=U.state.point,Tt.pointLightShadows.value=U.state.pointShadow,Tt.hemisphereLights.value=U.state.hemi,Tt.directionalShadowMap.value=U.state.directionalShadowMap,Tt.directionalShadowMatrix.value=U.state.directionalShadowMatrix,Tt.spotShadowMap.value=U.state.spotShadowMap,Tt.spotLightMatrix.value=U.state.spotLightMatrix,Tt.spotLightMap.value=U.state.spotLightMap,Tt.pointShadowMap.value=U.state.pointShadowMap,Tt.pointShadowMatrix.value=U.state.pointShadowMatrix),z.currentProgram=Ot,z.uniformsList=null,Ot}function Lo(M){if(M.uniformsList===null){let D=M.currentProgram.getUniforms();M.uniformsList=hi.seqWithValue(D.seq,M.uniforms)}return M.uniformsList}function Do(M,D){let B=mt.get(M);B.outputColorSpace=D.outputColorSpace,B.batching=D.batching,B.batchingColor=D.batchingColor,B.instancing=D.instancing,B.instancingColor=D.instancingColor,B.instancingMorph=D.instancingMorph,B.skinning=D.skinning,B.morphTargets=D.morphTargets,B.morphNormals=D.morphNormals,B.morphColors=D.morphColors,B.morphTargetsCount=D.morphTargetsCount,B.numClippingPlanes=D.numClippingPlanes,B.numIntersection=D.numClipIntersection,B.vertexAlphas=D.vertexAlphas,B.vertexTangents=D.vertexTangents,B.toneMapping=D.toneMapping}function fl(M,D,B,z,U){D.isScene!==!0&&(D=Wt),E.resetTextureUnits();let it=D.fog,dt=z.isMeshStandardMaterial?D.environment:null,bt=P===null?v.outputColorSpace:P.isXRRenderTarget===!0?P.texture.colorSpace:Mi,Et=(z.isMeshStandardMaterial?F:_).get(z.envMap||dt),Ut=z.vertexColors===!0&&!!B.attributes.color&&B.attributes.color.itemSize===4,Ot=!!B.attributes.tangent&&(!!z.normalMap||z.anisotropy>0),Tt=!!B.morphAttributes.position,qt=!!B.morphAttributes.normal,jt=!!B.morphAttributes.color,ee=yn;z.toneMapped&&(P===null||P.isXRRenderTarget===!0)&&(ee=v.toneMapping);let ye=B.morphAttributes.position||B.morphAttributes.normal||B.morphAttributes.color,Zt=ye!==void 0?ye.length:0,At=mt.get(z),$e=d.state.lights;if(nt===!0&&(Mt===!0||M!==y)){let Ie=M===y&&z.id===S;j.setState(z,M,Ie)}let Jt=!1;z.version===At.__version?(At.needsLights&&At.lightsStateVersion!==$e.state.version||At.outputColorSpace!==bt||U.isBatchedMesh&&At.batching===!1||!U.isBatchedMesh&&At.batching===!0||U.isBatchedMesh&&At.batchingColor===!0&&U.colorTexture===null||U.isBatchedMesh&&At.batchingColor===!1&&U.colorTexture!==null||U.isInstancedMesh&&At.instancing===!1||!U.isInstancedMesh&&At.instancing===!0||U.isSkinnedMesh&&At.skinning===!1||!U.isSkinnedMesh&&At.skinning===!0||U.isInstancedMesh&&At.instancingColor===!0&&U.instanceColor===null||U.isInstancedMesh&&At.instancingColor===!1&&U.instanceColor!==null||U.isInstancedMesh&&At.instancingMorph===!0&&U.morphTexture===null||U.isInstancedMesh&&At.instancingMorph===!1&&U.morphTexture!==null||At.envMap!==Et||z.fog===!0&&At.fog!==it||At.numClippingPlanes!==void 0&&(At.numClippingPlanes!==j.numPlanes||At.numIntersection!==j.numIntersection)||At.vertexAlphas!==Ut||At.vertexTangents!==Ot||At.morphTargets!==Tt||At.morphNormals!==qt||At.morphColors!==jt||At.toneMapping!==ee||At.morphTargetsCount!==Zt)&&(Jt=!0):(Jt=!0,At.__version=z.version);let Ue=At.currentProgram;Jt===!0&&(Ue=$i(z,D,U));let Wn=!1,Te=!1,Ei=!1,ne=Ue.getUniforms(),Ge=At.uniforms;if(at.useProgram(Ue.program)&&(Wn=!0,Te=!0,Ei=!0),z.id!==S&&(S=z.id,Te=!0),Wn||y!==M){at.buffers.depth.getReversed()?(st.copy(M.projectionMatrix),uh(st),dh(st),ne.setValue(w,"projectionMatrix",st)):ne.setValue(w,"projectionMatrix",M.projectionMatrix),ne.setValue(w,"viewMatrix",M.matrixWorldInverse);let ln=ne.map.cameraPosition;ln!==void 0&&ln.setValue(w,Dt.setFromMatrixPosition(M.matrixWorld)),_t.logarithmicDepthBuffer&&ne.setValue(w,"logDepthBufFC",2/(Math.log(M.far+1)/Math.LN2)),(z.isMeshPhongMaterial||z.isMeshToonMaterial||z.isMeshLambertMaterial||z.isMeshBasicMaterial||z.isMeshStandardMaterial||z.isShaderMaterial)&&ne.setValue(w,"isOrthographic",M.isOrthographicCamera===!0),y!==M&&(y=M,Te=!0,Ei=!0)}if(U.isSkinnedMesh){ne.setOptional(w,U,"bindMatrix"),ne.setOptional(w,U,"bindMatrixInverse");let Ie=U.skeleton;Ie&&(Ie.boneTexture===null&&Ie.computeBoneTexture(),ne.setValue(w,"boneTexture",Ie.boneTexture,E))}U.isBatchedMesh&&(ne.setOptional(w,U,"batchingTexture"),ne.setValue(w,"batchingTexture",U._matricesTexture,E),ne.setOptional(w,U,"batchingIdTexture"),ne.setValue(w,"batchingIdTexture",U._indirectTexture,E),ne.setOptional(w,U,"batchingColorTexture"),U._colorsTexture!==null&&ne.setValue(w,"batchingColorTexture",U._colorsTexture,E));let Ti=B.morphAttributes;if((Ti.position!==void 0||Ti.normal!==void 0||Ti.color!==void 0)&&Lt.update(U,B,Ue),(Te||At.receiveShadow!==U.receiveShadow)&&(At.receiveShadow=U.receiveShadow,ne.setValue(w,"receiveShadow",U.receiveShadow)),z.isMeshGouraudMaterial&&z.envMap!==null&&(Ge.envMap.value=Et,Ge.flipEnvMap.value=Et.isCubeTexture&&Et.isRenderTargetTexture===!1?-1:1),z.isMeshStandardMaterial&&z.envMap===null&&D.environment!==null&&(Ge.envMapIntensity.value=D.environmentIntensity),Te&&(ne.setValue(w,"toneMappingExposure",v.toneMappingExposure),At.needsLights&&pl(Ge,Ei),it&&z.fog===!0&&lt.refreshFogUniforms(Ge,it),lt.refreshMaterialUniforms(Ge,z,G,tt,d.state.transmissionRenderTarget[M.id]),hi.upload(w,Lo(At),Ge,E)),z.isShaderMaterial&&z.uniformsNeedUpdate===!0&&(hi.upload(w,Lo(At),Ge,E),z.uniformsNeedUpdate=!1),z.isSpriteMaterial&&ne.setValue(w,"center",U.center),ne.setValue(w,"modelViewMatrix",U.modelViewMatrix),ne.setValue(w,"normalMatrix",U.normalMatrix),ne.setValue(w,"modelMatrix",U.matrixWorld),z.isShaderMaterial||z.isRawShaderMaterial){let Ie=z.uniformsGroups;for(let ln=0,hn=Ie.length;ln<hn;ln++){let Uo=Ie[ln];I.update(Uo,Ue),I.bind(Uo,Ue)}}return Ue}function pl(M,D){M.ambientLightColor.needsUpdate=D,M.lightProbe.needsUpdate=D,M.directionalLights.needsUpdate=D,M.directionalLightShadows.needsUpdate=D,M.pointLights.needsUpdate=D,M.pointLightShadows.needsUpdate=D,M.spotLights.needsUpdate=D,M.spotLightShadows.needsUpdate=D,M.rectAreaLights.needsUpdate=D,M.hemisphereLights.needsUpdate=D}function ml(M){return M.isMeshLambertMaterial||M.isMeshToonMaterial||M.isMeshPhongMaterial||M.isMeshStandardMaterial||M.isShadowMaterial||M.isShaderMaterial&&M.lights===!0}this.getActiveCubeFace=function(){return A},this.getActiveMipmapLevel=function(){return R},this.getRenderTarget=function(){return P},this.setRenderTargetTextures=function(M,D,B){mt.get(M.texture).__webglTexture=D,mt.get(M.depthTexture).__webglTexture=B;let z=mt.get(M);z.__hasExternalTextures=!0,z.__autoAllocateDepthBuffer=B===void 0,z.__autoAllocateDepthBuffer||Q.has("WEBGL_multisampled_render_to_texture")===!0&&(console.warn("THREE.WebGLRenderer: Render-to-texture extension was disabled because an external texture was provided"),z.__useRenderToTexture=!1)},this.setRenderTargetFramebuffer=function(M,D){let B=mt.get(M);B.__webglFramebuffer=D,B.__useDefaultFramebuffer=D===void 0},this.setRenderTarget=function(M,D=0,B=0){P=M,A=D,R=B;let z=!0,U=null,it=!1,dt=!1;if(M){let Et=mt.get(M);if(Et.__useDefaultFramebuffer!==void 0)at.bindFramebuffer(w.FRAMEBUFFER,null),z=!1;else if(Et.__webglFramebuffer===void 0)E.setupRenderTarget(M);else if(Et.__hasExternalTextures)E.rebindTextures(M,mt.get(M.texture).__webglTexture,mt.get(M.depthTexture).__webglTexture);else if(M.depthBuffer){let Tt=M.depthTexture;if(Et.__boundDepthTexture!==Tt){if(Tt!==null&&mt.has(Tt)&&(M.width!==Tt.image.width||M.height!==Tt.image.height))throw new Error("WebGLRenderTarget: Attached DepthTexture is initialized to the incorrect size.");E.setupDepthRenderbuffer(M)}}let Ut=M.texture;(Ut.isData3DTexture||Ut.isDataArrayTexture||Ut.isCompressedArrayTexture)&&(dt=!0);let Ot=mt.get(M).__webglFramebuffer;M.isWebGLCubeRenderTarget?(Array.isArray(Ot[D])?U=Ot[D][B]:U=Ot[D],it=!0):M.samples>0&&E.useMultisampledRTT(M)===!1?U=mt.get(M).__webglMultisampledFramebuffer:Array.isArray(Ot)?U=Ot[B]:U=Ot,C.copy(M.viewport),H.copy(M.scissor),O=M.scissorTest}else C.copy(yt).multiplyScalar(G).floor(),H.copy(Nt).multiplyScalar(G).floor(),O=Yt;if(at.bindFramebuffer(w.FRAMEBUFFER,U)&&z&&at.drawBuffers(M,U),at.viewport(C),at.scissor(H),at.setScissorTest(O),it){let Et=mt.get(M.texture);w.framebufferTexture2D(w.FRAMEBUFFER,w.COLOR_ATTACHMENT0,w.TEXTURE_CUBE_MAP_POSITIVE_X+D,Et.__webglTexture,B)}else if(dt){let Et=mt.get(M.texture),Ut=D||0;w.framebufferTextureLayer(w.FRAMEBUFFER,w.COLOR_ATTACHMENT0,Et.__webglTexture,B||0,Ut)}S=-1},this.readRenderTargetPixels=function(M,D,B,z,U,it,dt){if(!(M&&M.isWebGLRenderTarget)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let bt=mt.get(M).__webglFramebuffer;if(M.isWebGLCubeRenderTarget&&dt!==void 0&&(bt=bt[dt]),bt){at.bindFramebuffer(w.FRAMEBUFFER,bt);try{let Et=M.texture,Ut=Et.format,Ot=Et.type;if(!_t.textureFormatReadable(Ut)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(!_t.textureTypeReadable(Ot)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}D>=0&&D<=M.width-z&&B>=0&&B<=M.height-U&&w.readPixels(D,B,z,U,zt.convert(Ut),zt.convert(Ot),it)}finally{let Et=P!==null?mt.get(P).__webglFramebuffer:null;at.bindFramebuffer(w.FRAMEBUFFER,Et)}}},this.readRenderTargetPixelsAsync=async function(M,D,B,z,U,it,dt){if(!(M&&M.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let bt=mt.get(M).__webglFramebuffer;if(M.isWebGLCubeRenderTarget&&dt!==void 0&&(bt=bt[dt]),bt){let Et=M.texture,Ut=Et.format,Ot=Et.type;if(!_t.textureFormatReadable(Ut))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(!_t.textureTypeReadable(Ot))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");if(D>=0&&D<=M.width-z&&B>=0&&B<=M.height-U){at.bindFramebuffer(w.FRAMEBUFFER,bt);let Tt=w.createBuffer();w.bindBuffer(w.PIXEL_PACK_BUFFER,Tt),w.bufferData(w.PIXEL_PACK_BUFFER,it.byteLength,w.STREAM_READ),w.readPixels(D,B,z,U,zt.convert(Ut),zt.convert(Ot),0);let qt=P!==null?mt.get(P).__webglFramebuffer:null;at.bindFramebuffer(w.FRAMEBUFFER,qt);let jt=w.fenceSync(w.SYNC_GPU_COMMANDS_COMPLETE,0);return w.flush(),await hh(w,jt,4),w.bindBuffer(w.PIXEL_PACK_BUFFER,Tt),w.getBufferSubData(w.PIXEL_PACK_BUFFER,0,it),w.deleteBuffer(Tt),w.deleteSync(jt),it}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")}},this.copyFramebufferToTexture=function(M,D=null,B=0){M.isTexture!==!0&&(Pi("WebGLRenderer: copyFramebufferToTexture function signature has changed."),D=arguments[0]||null,M=arguments[1]);let z=Math.pow(2,-B),U=Math.floor(M.image.width*z),it=Math.floor(M.image.height*z),dt=D!==null?D.x:0,bt=D!==null?D.y:0;E.setTexture2D(M,0),w.copyTexSubImage2D(w.TEXTURE_2D,B,0,0,dt,bt,U,it),at.unbindTexture()},this.copyTextureToTexture=function(M,D,B=null,z=null,U=0){M.isTexture!==!0&&(Pi("WebGLRenderer: copyTextureToTexture function signature has changed."),z=arguments[0]||null,M=arguments[1],D=arguments[2],U=arguments[3]||0,B=null);let it,dt,bt,Et,Ut,Ot,Tt,qt,jt,ee=M.isCompressedTexture?M.mipmaps[U]:M.image;B!==null?(it=B.max.x-B.min.x,dt=B.max.y-B.min.y,bt=B.isBox3?B.max.z-B.min.z:1,Et=B.min.x,Ut=B.min.y,Ot=B.isBox3?B.min.z:0):(it=ee.width,dt=ee.height,bt=ee.depth||1,Et=0,Ut=0,Ot=0),z!==null?(Tt=z.x,qt=z.y,jt=z.z):(Tt=0,qt=0,jt=0);let ye=zt.convert(D.format),Zt=zt.convert(D.type),At;D.isData3DTexture?(E.setTexture3D(D,0),At=w.TEXTURE_3D):D.isDataArrayTexture||D.isCompressedArrayTexture?(E.setTexture2DArray(D,0),At=w.TEXTURE_2D_ARRAY):(E.setTexture2D(D,0),At=w.TEXTURE_2D),w.pixelStorei(w.UNPACK_FLIP_Y_WEBGL,D.flipY),w.pixelStorei(w.UNPACK_PREMULTIPLY_ALPHA_WEBGL,D.premultiplyAlpha),w.pixelStorei(w.UNPACK_ALIGNMENT,D.unpackAlignment);let $e=w.getParameter(w.UNPACK_ROW_LENGTH),Jt=w.getParameter(w.UNPACK_IMAGE_HEIGHT),Ue=w.getParameter(w.UNPACK_SKIP_PIXELS),Wn=w.getParameter(w.UNPACK_SKIP_ROWS),Te=w.getParameter(w.UNPACK_SKIP_IMAGES);w.pixelStorei(w.UNPACK_ROW_LENGTH,ee.width),w.pixelStorei(w.UNPACK_IMAGE_HEIGHT,ee.height),w.pixelStorei(w.UNPACK_SKIP_PIXELS,Et),w.pixelStorei(w.UNPACK_SKIP_ROWS,Ut),w.pixelStorei(w.UNPACK_SKIP_IMAGES,Ot);let Ei=M.isDataArrayTexture||M.isData3DTexture,ne=D.isDataArrayTexture||D.isData3DTexture;if(M.isRenderTargetTexture||M.isDepthTexture){let Ge=mt.get(M),Ti=mt.get(D),Ie=mt.get(Ge.__renderTarget),ln=mt.get(Ti.__renderTarget);at.bindFramebuffer(w.READ_FRAMEBUFFER,Ie.__webglFramebuffer),at.bindFramebuffer(w.DRAW_FRAMEBUFFER,ln.__webglFramebuffer);for(let hn=0;hn<bt;hn++)Ei&&w.framebufferTextureLayer(w.READ_FRAMEBUFFER,w.COLOR_ATTACHMENT0,mt.get(M).__webglTexture,U,Ot+hn),M.isDepthTexture?(ne&&w.framebufferTextureLayer(w.DRAW_FRAMEBUFFER,w.COLOR_ATTACHMENT0,mt.get(D).__webglTexture,U,jt+hn),w.blitFramebuffer(Et,Ut,it,dt,Tt,qt,it,dt,w.DEPTH_BUFFER_BIT,w.NEAREST)):ne?w.copyTexSubImage3D(At,U,Tt,qt,jt+hn,Et,Ut,it,dt):w.copyTexSubImage2D(At,U,Tt,qt,jt+hn,Et,Ut,it,dt);at.bindFramebuffer(w.READ_FRAMEBUFFER,null),at.bindFramebuffer(w.DRAW_FRAMEBUFFER,null)}else ne?M.isDataTexture||M.isData3DTexture?w.texSubImage3D(At,U,Tt,qt,jt,it,dt,bt,ye,Zt,ee.data):D.isCompressedArrayTexture?w.compressedTexSubImage3D(At,U,Tt,qt,jt,it,dt,bt,ye,ee.data):w.texSubImage3D(At,U,Tt,qt,jt,it,dt,bt,ye,Zt,ee):M.isDataTexture?w.texSubImage2D(w.TEXTURE_2D,U,Tt,qt,it,dt,ye,Zt,ee.data):M.isCompressedTexture?w.compressedTexSubImage2D(w.TEXTURE_2D,U,Tt,qt,ee.width,ee.height,ye,ee.data):w.texSubImage2D(w.TEXTURE_2D,U,Tt,qt,it,dt,ye,Zt,ee);w.pixelStorei(w.UNPACK_ROW_LENGTH,$e),w.pixelStorei(w.UNPACK_IMAGE_HEIGHT,Jt),w.pixelStorei(w.UNPACK_SKIP_PIXELS,Ue),w.pixelStorei(w.UNPACK_SKIP_ROWS,Wn),w.pixelStorei(w.UNPACK_SKIP_IMAGES,Te),U===0&&D.generateMipmaps&&w.generateMipmap(At),at.unbindTexture()},this.copyTextureToTexture3D=function(M,D,B=null,z=null,U=0){return M.isTexture!==!0&&(Pi("WebGLRenderer: copyTextureToTexture3D function signature has changed."),B=arguments[0]||null,z=arguments[1]||null,M=arguments[2],D=arguments[3],U=arguments[4]||0),Pi('WebGLRenderer: copyTextureToTexture3D function has been deprecated. Use "copyTextureToTexture" instead.'),this.copyTextureToTexture(M,D,B,z,U)},this.initRenderTarget=function(M){mt.get(M).__webglFramebuffer===void 0&&E.setupRenderTarget(M)},this.initTexture=function(M){M.isCubeTexture?E.setTextureCube(M,0):M.isData3DTexture?E.setTexture3D(M,0):M.isDataArrayTexture||M.isCompressedArrayTexture?E.setTexture2DArray(M,0):E.setTexture2D(M,0),at.unbindTexture()},this.resetState=function(){A=0,R=0,P=null,at.reset(),Qt.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return rn}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(t){this._outputColorSpace=t;let e=this.getContext();e.drawingBufferColorspace=Xt._getDrawingBufferColorSpace(t),e.unpackColorSpace=Xt._getUnpackColorSpace()}};var ks=class extends Ee{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new Ye,this.environmentIntensity=1,this.environmentRotation=new Ye,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(t,e){return super.copy(t,e),t.background!==null&&(this.background=t.background.clone()),t.environment!==null&&(this.environment=t.environment.clone()),t.fog!==null&&(this.fog=t.fog.clone()),this.backgroundBlurriness=t.backgroundBlurriness,this.backgroundIntensity=t.backgroundIntensity,this.backgroundRotation.copy(t.backgroundRotation),this.environmentIntensity=t.environmentIntensity,this.environmentRotation.copy(t.environmentRotation),t.overrideMaterial!==null&&(this.overrideMaterial=t.overrideMaterial.clone()),this.matrixAutoUpdate=t.matrixAutoUpdate,this}toJSON(t){let e=super.toJSON(t);return this.fog!==null&&(e.object.fog=this.fog.toJSON()),this.backgroundBlurriness>0&&(e.object.backgroundBlurriness=this.backgroundBlurriness),this.backgroundIntensity!==1&&(e.object.backgroundIntensity=this.backgroundIntensity),e.object.backgroundRotation=this.backgroundRotation.toArray(),this.environmentIntensity!==1&&(e.object.environmentIntensity=this.environmentIntensity),e.object.environmentRotation=this.environmentRotation.toArray(),e}};var Vs=class extends Re{constructor(t,e,n,s,r,a,o,c,l){super(t,e,n,s,r,a,o,c,l),this.isCanvasTexture=!0,this.needsUpdate=!0}},Le=class{constructor(){this.type="Curve",this.arcLengthDivisions=200}getPoint(){return console.warn("THREE.Curve: .getPoint() not implemented."),null}getPointAt(t,e){let n=this.getUtoTmapping(t);return this.getPoint(n,e)}getPoints(t=5){let e=[];for(let n=0;n<=t;n++)e.push(this.getPoint(n/t));return e}getSpacedPoints(t=5){let e=[];for(let n=0;n<=t;n++)e.push(this.getPointAt(n/t));return e}getLength(){let t=this.getLengths();return t[t.length-1]}getLengths(t=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===t+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let e=[],n,s=this.getPoint(0),r=0;e.push(0);for(let a=1;a<=t;a++)n=this.getPoint(a/t),r+=n.distanceTo(s),e.push(r),s=n;return this.cacheArcLengths=e,e}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(t,e){let n=this.getLengths(),s=0,r=n.length,a;e?a=e:a=t*n[r-1];let o=0,c=r-1,l;for(;o<=c;)if(s=Math.floor(o+(c-o)/2),l=n[s]-a,l<0)o=s+1;else if(l>0)c=s-1;else{c=s;break}if(s=c,n[s]===a)return s/(r-1);let h=n[s],f=n[s+1]-h,p=(a-h)/f;return(s+p)/(r-1)}getTangent(t,e){let s=t-1e-4,r=t+1e-4;s<0&&(s=0),r>1&&(r=1);let a=this.getPoint(s),o=this.getPoint(r),c=e||(a.isVector2?new rt:new L);return c.copy(o).sub(a).normalize(),c}getTangentAt(t,e){let n=this.getUtoTmapping(t);return this.getTangent(n,e)}computeFrenetFrames(t,e){let n=new L,s=[],r=[],a=[],o=new L,c=new oe;for(let p=0;p<=t;p++){let g=p/t;s[p]=this.getTangentAt(g,new L)}r[0]=new L,a[0]=new L;let l=Number.MAX_VALUE,h=Math.abs(s[0].x),u=Math.abs(s[0].y),f=Math.abs(s[0].z);h<=l&&(l=h,n.set(1,0,0)),u<=l&&(l=u,n.set(0,1,0)),f<=l&&n.set(0,0,1),o.crossVectors(s[0],n).normalize(),r[0].crossVectors(s[0],o),a[0].crossVectors(s[0],r[0]);for(let p=1;p<=t;p++){if(r[p]=r[p-1].clone(),a[p]=a[p-1].clone(),o.crossVectors(s[p-1],s[p]),o.length()>Number.EPSILON){o.normalize();let g=Math.acos(de(s[p-1].dot(s[p]),-1,1));r[p].applyMatrix4(c.makeRotationAxis(o,g))}a[p].crossVectors(s[p],r[p])}if(e===!0){let p=Math.acos(de(r[0].dot(r[t]),-1,1));p/=t,s[0].dot(o.crossVectors(r[0],r[t]))>0&&(p=-p);for(let g=1;g<=t;g++)r[g].applyMatrix4(c.makeRotationAxis(s[g],p*g)),a[g].crossVectors(s[g],r[g])}return{tangents:s,normals:r,binormals:a}}clone(){return new this.constructor().copy(this)}copy(t){return this.arcLengthDivisions=t.arcLengthDivisions,this}toJSON(){let t={metadata:{version:4.6,type:"Curve",generator:"Curve.toJSON"}};return t.arcLengthDivisions=this.arcLengthDivisions,t.type=this.type,t}fromJSON(t){return this.arcLengthDivisions=t.arcLengthDivisions,this}},Vi=class extends Le{constructor(t=0,e=0,n=1,s=1,r=0,a=Math.PI*2,o=!1,c=0){super(),this.isEllipseCurve=!0,this.type="EllipseCurve",this.aX=t,this.aY=e,this.xRadius=n,this.yRadius=s,this.aStartAngle=r,this.aEndAngle=a,this.aClockwise=o,this.aRotation=c}getPoint(t,e=new rt){let n=e,s=Math.PI*2,r=this.aEndAngle-this.aStartAngle,a=Math.abs(r)<Number.EPSILON;for(;r<0;)r+=s;for(;r>s;)r-=s;r<Number.EPSILON&&(a?r=0:r=s),this.aClockwise===!0&&!a&&(r===s?r=-s:r=r-s);let o=this.aStartAngle+t*r,c=this.aX+this.xRadius*Math.cos(o),l=this.aY+this.yRadius*Math.sin(o);if(this.aRotation!==0){let h=Math.cos(this.aRotation),u=Math.sin(this.aRotation),f=c-this.aX,p=l-this.aY;c=f*h-p*u+this.aX,l=f*u+p*h+this.aY}return n.set(c,l)}copy(t){return super.copy(t),this.aX=t.aX,this.aY=t.aY,this.xRadius=t.xRadius,this.yRadius=t.yRadius,this.aStartAngle=t.aStartAngle,this.aEndAngle=t.aEndAngle,this.aClockwise=t.aClockwise,this.aRotation=t.aRotation,this}toJSON(){let t=super.toJSON();return t.aX=this.aX,t.aY=this.aY,t.xRadius=this.xRadius,t.yRadius=this.yRadius,t.aStartAngle=this.aStartAngle,t.aEndAngle=this.aEndAngle,t.aClockwise=this.aClockwise,t.aRotation=this.aRotation,t}fromJSON(t){return super.fromJSON(t),this.aX=t.aX,this.aY=t.aY,this.xRadius=t.xRadius,this.yRadius=t.yRadius,this.aStartAngle=t.aStartAngle,this.aEndAngle=t.aEndAngle,this.aClockwise=t.aClockwise,this.aRotation=t.aRotation,this}},Ya=class extends Vi{constructor(t,e,n,s,r,a){super(t,e,n,n,s,r,a),this.isArcCurve=!0,this.type="ArcCurve"}};function Eo(){let i=0,t=0,e=0,n=0;function s(r,a,o,c){i=r,t=o,e=-3*r+3*a-2*o-c,n=2*r-2*a+o+c}return{initCatmullRom:function(r,a,o,c,l){s(a,o,l*(o-r),l*(c-a))},initNonuniformCatmullRom:function(r,a,o,c,l,h,u){let f=(a-r)/l-(o-r)/(l+h)+(o-a)/h,p=(o-a)/h-(c-a)/(h+u)+(c-o)/u;f*=h,p*=h,s(a,o,f,p)},calc:function(r){let a=r*r,o=a*r;return i+t*r+e*a+n*o}}}var xs=new L,kr=new Eo,Vr=new Eo,Hr=new Eo,Hi=class extends Le{constructor(t=[],e=!1,n="centripetal",s=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=t,this.closed=e,this.curveType=n,this.tension=s}getPoint(t,e=new L){let n=e,s=this.points,r=s.length,a=(r-(this.closed?0:1))*t,o=Math.floor(a),c=a-o;this.closed?o+=o>0?0:(Math.floor(Math.abs(o)/r)+1)*r:c===0&&o===r-1&&(o=r-2,c=1);let l,h;this.closed||o>0?l=s[(o-1)%r]:(xs.subVectors(s[0],s[1]).add(s[0]),l=xs);let u=s[o%r],f=s[(o+1)%r];if(this.closed||o+2<r?h=s[(o+2)%r]:(xs.subVectors(s[r-1],s[r-2]).add(s[r-1]),h=xs),this.curveType==="centripetal"||this.curveType==="chordal"){let p=this.curveType==="chordal"?.5:.25,g=Math.pow(l.distanceToSquared(u),p),x=Math.pow(u.distanceToSquared(f),p),m=Math.pow(f.distanceToSquared(h),p);x<1e-4&&(x=1),g<1e-4&&(g=x),m<1e-4&&(m=x),kr.initNonuniformCatmullRom(l.x,u.x,f.x,h.x,g,x,m),Vr.initNonuniformCatmullRom(l.y,u.y,f.y,h.y,g,x,m),Hr.initNonuniformCatmullRom(l.z,u.z,f.z,h.z,g,x,m)}else this.curveType==="catmullrom"&&(kr.initCatmullRom(l.x,u.x,f.x,h.x,this.tension),Vr.initCatmullRom(l.y,u.y,f.y,h.y,this.tension),Hr.initCatmullRom(l.z,u.z,f.z,h.z,this.tension));return n.set(kr.calc(c),Vr.calc(c),Hr.calc(c)),n}copy(t){super.copy(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){let s=t.points[e];this.points.push(s.clone())}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}toJSON(){let t=super.toJSON();t.points=[];for(let e=0,n=this.points.length;e<n;e++){let s=this.points[e];t.points.push(s.toArray())}return t.closed=this.closed,t.curveType=this.curveType,t.tension=this.tension,t}fromJSON(t){super.fromJSON(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){let s=t.points[e];this.points.push(new L().fromArray(s))}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}};function Nc(i,t,e,n,s){let r=(n-t)*.5,a=(s-e)*.5,o=i*i,c=i*o;return(2*e-2*n+r+a)*c+(-3*e+3*n-2*r-a)*o+r*i+e}function om(i,t){let e=1-i;return e*e*t}function cm(i,t){return 2*(1-i)*i*t}function lm(i,t){return i*i*t}function Ui(i,t,e,n){return om(i,t)+cm(i,e)+lm(i,n)}function hm(i,t){let e=1-i;return e*e*e*t}function um(i,t){let e=1-i;return 3*e*e*i*t}function dm(i,t){return 3*(1-i)*i*i*t}function fm(i,t){return i*i*i*t}function Ni(i,t,e,n,s){return hm(i,t)+um(i,e)+dm(i,n)+fm(i,s)}var Hs=class extends Le{constructor(t=new rt,e=new rt,n=new rt,s=new rt){super(),this.isCubicBezierCurve=!0,this.type="CubicBezierCurve",this.v0=t,this.v1=e,this.v2=n,this.v3=s}getPoint(t,e=new rt){let n=e,s=this.v0,r=this.v1,a=this.v2,o=this.v3;return n.set(Ni(t,s.x,r.x,a.x,o.x),Ni(t,s.y,r.y,a.y,o.y)),n}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this.v3.copy(t.v3),this}toJSON(){let t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t.v3=this.v3.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this.v3.fromArray(t.v3),this}},Za=class extends Le{constructor(t=new L,e=new L,n=new L,s=new L){super(),this.isCubicBezierCurve3=!0,this.type="CubicBezierCurve3",this.v0=t,this.v1=e,this.v2=n,this.v3=s}getPoint(t,e=new L){let n=e,s=this.v0,r=this.v1,a=this.v2,o=this.v3;return n.set(Ni(t,s.x,r.x,a.x,o.x),Ni(t,s.y,r.y,a.y,o.y),Ni(t,s.z,r.z,a.z,o.z)),n}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this.v3.copy(t.v3),this}toJSON(){let t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t.v3=this.v3.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this.v3.fromArray(t.v3),this}},Gs=class extends Le{constructor(t=new rt,e=new rt){super(),this.isLineCurve=!0,this.type="LineCurve",this.v1=t,this.v2=e}getPoint(t,e=new rt){let n=e;return t===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(t).add(this.v1)),n}getPointAt(t,e){return this.getPoint(t,e)}getTangent(t,e=new rt){return e.subVectors(this.v2,this.v1).normalize()}getTangentAt(t,e){return this.getTangent(t,e)}copy(t){return super.copy(t),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){let t=super.toJSON();return t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}},Ja=class extends Le{constructor(t=new L,e=new L){super(),this.isLineCurve3=!0,this.type="LineCurve3",this.v1=t,this.v2=e}getPoint(t,e=new L){let n=e;return t===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(t).add(this.v1)),n}getPointAt(t,e){return this.getPoint(t,e)}getTangent(t,e=new L){return e.subVectors(this.v2,this.v1).normalize()}getTangentAt(t,e){return this.getTangent(t,e)}copy(t){return super.copy(t),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){let t=super.toJSON();return t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}},Ws=class extends Le{constructor(t=new rt,e=new rt,n=new rt){super(),this.isQuadraticBezierCurve=!0,this.type="QuadraticBezierCurve",this.v0=t,this.v1=e,this.v2=n}getPoint(t,e=new rt){let n=e,s=this.v0,r=this.v1,a=this.v2;return n.set(Ui(t,s.x,r.x,a.x),Ui(t,s.y,r.y,a.y)),n}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){let t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}},$a=class extends Le{constructor(t=new L,e=new L,n=new L){super(),this.isQuadraticBezierCurve3=!0,this.type="QuadraticBezierCurve3",this.v0=t,this.v1=e,this.v2=n}getPoint(t,e=new L){let n=e,s=this.v0,r=this.v1,a=this.v2;return n.set(Ui(t,s.x,r.x,a.x),Ui(t,s.y,r.y,a.y),Ui(t,s.z,r.z,a.z)),n}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){let t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}},Xs=class extends Le{constructor(t=[]){super(),this.isSplineCurve=!0,this.type="SplineCurve",this.points=t}getPoint(t,e=new rt){let n=e,s=this.points,r=(s.length-1)*t,a=Math.floor(r),o=r-a,c=s[a===0?a:a-1],l=s[a],h=s[a>s.length-2?s.length-1:a+1],u=s[a>s.length-3?s.length-1:a+2];return n.set(Nc(o,c.x,l.x,h.x,u.x),Nc(o,c.y,l.y,h.y,u.y)),n}copy(t){super.copy(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){let s=t.points[e];this.points.push(s.clone())}return this}toJSON(){let t=super.toJSON();t.points=[];for(let e=0,n=this.points.length;e<n;e++){let s=this.points[e];t.points.push(s.toArray())}return t}fromJSON(t){super.fromJSON(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){let s=t.points[e];this.points.push(new rt().fromArray(s))}return this}},Ka=Object.freeze({__proto__:null,ArcCurve:Ya,CatmullRomCurve3:Hi,CubicBezierCurve:Hs,CubicBezierCurve3:Za,EllipseCurve:Vi,LineCurve:Gs,LineCurve3:Ja,QuadraticBezierCurve:Ws,QuadraticBezierCurve3:$a,SplineCurve:Xs}),Qa=class extends Le{constructor(){super(),this.type="CurvePath",this.curves=[],this.autoClose=!1}add(t){this.curves.push(t)}closePath(){let t=this.curves[0].getPoint(0),e=this.curves[this.curves.length-1].getPoint(1);if(!t.equals(e)){let n=t.isVector2===!0?"LineCurve":"LineCurve3";this.curves.push(new Ka[n](e,t))}return this}getPoint(t,e){let n=t*this.getLength(),s=this.getCurveLengths(),r=0;for(;r<s.length;){if(s[r]>=n){let a=s[r]-n,o=this.curves[r],c=o.getLength(),l=c===0?0:1-a/c;return o.getPointAt(l,e)}r++}return null}getLength(){let t=this.getCurveLengths();return t[t.length-1]}updateArcLengths(){this.needsUpdate=!0,this.cacheLengths=null,this.getCurveLengths()}getCurveLengths(){if(this.cacheLengths&&this.cacheLengths.length===this.curves.length)return this.cacheLengths;let t=[],e=0;for(let n=0,s=this.curves.length;n<s;n++)e+=this.curves[n].getLength(),t.push(e);return this.cacheLengths=t,t}getSpacedPoints(t=40){let e=[];for(let n=0;n<=t;n++)e.push(this.getPoint(n/t));return this.autoClose&&e.push(e[0]),e}getPoints(t=12){let e=[],n;for(let s=0,r=this.curves;s<r.length;s++){let a=r[s],o=a.isEllipseCurve?t*2:a.isLineCurve||a.isLineCurve3?1:a.isSplineCurve?t*a.points.length:t,c=a.getPoints(o);for(let l=0;l<c.length;l++){let h=c[l];n&&n.equals(h)||(e.push(h),n=h)}}return this.autoClose&&e.length>1&&!e[e.length-1].equals(e[0])&&e.push(e[0]),e}copy(t){super.copy(t),this.curves=[];for(let e=0,n=t.curves.length;e<n;e++){let s=t.curves[e];this.curves.push(s.clone())}return this.autoClose=t.autoClose,this}toJSON(){let t=super.toJSON();t.autoClose=this.autoClose,t.curves=[];for(let e=0,n=this.curves.length;e<n;e++){let s=this.curves[e];t.curves.push(s.toJSON())}return t}fromJSON(t){super.fromJSON(t),this.autoClose=t.autoClose,this.curves=[];for(let e=0,n=t.curves.length;e<n;e++){let s=t.curves[e];this.curves.push(new Ka[s.type]().fromJSON(s))}return this}},kn=class extends Qa{constructor(t){super(),this.type="Path",this.currentPoint=new rt,t&&this.setFromPoints(t)}setFromPoints(t){this.moveTo(t[0].x,t[0].y);for(let e=1,n=t.length;e<n;e++)this.lineTo(t[e].x,t[e].y);return this}moveTo(t,e){return this.currentPoint.set(t,e),this}lineTo(t,e){let n=new Gs(this.currentPoint.clone(),new rt(t,e));return this.curves.push(n),this.currentPoint.set(t,e),this}quadraticCurveTo(t,e,n,s){let r=new Ws(this.currentPoint.clone(),new rt(t,e),new rt(n,s));return this.curves.push(r),this.currentPoint.set(n,s),this}bezierCurveTo(t,e,n,s,r,a){let o=new Hs(this.currentPoint.clone(),new rt(t,e),new rt(n,s),new rt(r,a));return this.curves.push(o),this.currentPoint.set(r,a),this}splineThru(t){let e=[this.currentPoint.clone()].concat(t),n=new Xs(e);return this.curves.push(n),this.currentPoint.copy(t[t.length-1]),this}arc(t,e,n,s,r,a){let o=this.currentPoint.x,c=this.currentPoint.y;return this.absarc(t+o,e+c,n,s,r,a),this}absarc(t,e,n,s,r,a){return this.absellipse(t,e,n,n,s,r,a),this}ellipse(t,e,n,s,r,a,o,c){let l=this.currentPoint.x,h=this.currentPoint.y;return this.absellipse(t+l,e+h,n,s,r,a,o,c),this}absellipse(t,e,n,s,r,a,o,c){let l=new Vi(t,e,n,s,r,a,o,c);if(this.curves.length>0){let u=l.getPoint(0);u.equals(this.currentPoint)||this.lineTo(u.x,u.y)}this.curves.push(l);let h=l.getPoint(1);return this.currentPoint.copy(h),this}copy(t){return super.copy(t),this.currentPoint.copy(t.currentPoint),this}toJSON(){let t=super.toJSON();return t.currentPoint=this.currentPoint.toArray(),t}fromJSON(t){return super.fromJSON(t),this.currentPoint.fromArray(t.currentPoint),this}},ja=class i extends ve{constructor(t=[new rt(0,-.5),new rt(.5,0),new rt(0,.5)],e=12,n=0,s=Math.PI*2){super(),this.type="LatheGeometry",this.parameters={points:t,segments:e,phiStart:n,phiLength:s},e=Math.floor(e),s=de(s,0,Math.PI*2);let r=[],a=[],o=[],c=[],l=[],h=1/e,u=new L,f=new rt,p=new L,g=new L,x=new L,m=0,d=0;for(let T=0;T<=t.length-1;T++)switch(T){case 0:m=t[T+1].x-t[T].x,d=t[T+1].y-t[T].y,p.x=d*1,p.y=-m,p.z=d*0,x.copy(p),p.normalize(),c.push(p.x,p.y,p.z);break;case t.length-1:c.push(x.x,x.y,x.z);break;default:m=t[T+1].x-t[T].x,d=t[T+1].y-t[T].y,p.x=d*1,p.y=-m,p.z=d*0,g.copy(p),p.x+=x.x,p.y+=x.y,p.z+=x.z,p.normalize(),c.push(p.x,p.y,p.z),x.copy(g)}for(let T=0;T<=e;T++){let b=n+T*h*s,v=Math.sin(b),N=Math.cos(b);for(let A=0;A<=t.length-1;A++){u.x=t[A].x*v,u.y=t[A].y,u.z=t[A].x*N,a.push(u.x,u.y,u.z),f.x=T/e,f.y=A/(t.length-1),o.push(f.x,f.y);let R=c[3*A+0]*v,P=c[3*A+1],S=c[3*A+0]*N;l.push(R,P,S)}}for(let T=0;T<e;T++)for(let b=0;b<t.length-1;b++){let v=b+T*t.length,N=v,A=v+t.length,R=v+t.length+1,P=v+1;r.push(N,A,P),r.push(R,P,A)}this.setIndex(r),this.setAttribute("position",new te(a,3)),this.setAttribute("uv",new te(o,2)),this.setAttribute("normal",new te(l,3))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.points,t.segments,t.phiStart,t.phiLength)}},qs=class i extends ja{constructor(t=1,e=1,n=4,s=8){let r=new kn;r.absarc(0,-e/2,t,Math.PI*1.5,0),r.absarc(0,e/2,t,0,Math.PI*.5),super(r.getPoints(n),s),this.type="CapsuleGeometry",this.parameters={radius:t,length:e,capSegments:n,radialSegments:s}}static fromJSON(t){return new i(t.radius,t.length,t.capSegments,t.radialSegments)}};var Ys=class i extends ve{constructor(t=1,e=1,n=1,s=32,r=1,a=!1,o=0,c=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:t,radiusBottom:e,height:n,radialSegments:s,heightSegments:r,openEnded:a,thetaStart:o,thetaLength:c};let l=this;s=Math.floor(s),r=Math.floor(r);let h=[],u=[],f=[],p=[],g=0,x=[],m=n/2,d=0;T(),a===!1&&(t>0&&b(!0),e>0&&b(!1)),this.setIndex(h),this.setAttribute("position",new te(u,3)),this.setAttribute("normal",new te(f,3)),this.setAttribute("uv",new te(p,2));function T(){let v=new L,N=new L,A=0,R=(e-t)/n;for(let P=0;P<=r;P++){let S=[],y=P/r,C=y*(e-t)+t;for(let H=0;H<=s;H++){let O=H/s,k=O*c+o,Z=Math.sin(k),V=Math.cos(k);N.x=C*Z,N.y=-y*n+m,N.z=C*V,u.push(N.x,N.y,N.z),v.set(Z,R,V).normalize(),f.push(v.x,v.y,v.z),p.push(O,1-y),S.push(g++)}x.push(S)}for(let P=0;P<s;P++)for(let S=0;S<r;S++){let y=x[S][P],C=x[S+1][P],H=x[S+1][P+1],O=x[S][P+1];(t>0||S!==0)&&(h.push(y,C,O),A+=3),(e>0||S!==r-1)&&(h.push(C,H,O),A+=3)}l.addGroup(d,A,0),d+=A}function b(v){let N=g,A=new rt,R=new L,P=0,S=v===!0?t:e,y=v===!0?1:-1;for(let H=1;H<=s;H++)u.push(0,m*y,0),f.push(0,y,0),p.push(.5,.5),g++;let C=g;for(let H=0;H<=s;H++){let k=H/s*c+o,Z=Math.cos(k),V=Math.sin(k);R.x=S*V,R.y=m*y,R.z=S*Z,u.push(R.x,R.y,R.z),f.push(0,y,0),A.x=Z*.5+.5,A.y=V*.5*y+.5,p.push(A.x,A.y),g++}for(let H=0;H<s;H++){let O=N+H,k=C+H;v===!0?h.push(k,k+1,O):h.push(k+1,k,O),P+=3}l.addGroup(d,P,v===!0?1:2),d+=P}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.radiusTop,t.radiusBottom,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}};var Gi=class extends kn{constructor(t){super(t),this.uuid=Si(),this.type="Shape",this.holes=[]}getPointsHoles(t){let e=[];for(let n=0,s=this.holes.length;n<s;n++)e[n]=this.holes[n].getPoints(t);return e}extractPoints(t){return{shape:this.getPoints(t),holes:this.getPointsHoles(t)}}copy(t){super.copy(t),this.holes=[];for(let e=0,n=t.holes.length;e<n;e++){let s=t.holes[e];this.holes.push(s.clone())}return this}toJSON(){let t=super.toJSON();t.uuid=this.uuid,t.holes=[];for(let e=0,n=this.holes.length;e<n;e++){let s=this.holes[e];t.holes.push(s.toJSON())}return t}fromJSON(t){super.fromJSON(t),this.uuid=t.uuid,this.holes=[];for(let e=0,n=t.holes.length;e<n;e++){let s=t.holes[e];this.holes.push(new kn().fromJSON(s))}return this}},pm={triangulate:function(i,t,e=2){let n=t&&t.length,s=n?t[0]*e:i.length,r=hl(i,0,s,e,!0),a=[];if(!r||r.next===r.prev)return a;let o,c,l,h,u,f,p;if(n&&(r=vm(i,t,r,e)),i.length>80*e){o=l=i[0],c=h=i[1];for(let g=e;g<s;g+=e)u=i[g],f=i[g+1],u<o&&(o=u),f<c&&(c=f),u>l&&(l=u),f>h&&(h=f);p=Math.max(l-o,h-c),p=p!==0?32767/p:0}return Wi(r,a,e,o,c,p,0),a}};function hl(i,t,e,n,s){let r,a;if(s===Im(i,t,e,n)>0)for(r=t;r<e;r+=n)a=Fc(r,i[r],i[r+1],a);else for(r=e-n;r>=t;r-=n)a=Fc(r,i[r],i[r+1],a);return a&&or(a,a.next)&&(qi(a),a=a.next),a}function Vn(i,t){if(!i)return i;t||(t=i);let e=i,n;do if(n=!1,!e.steiner&&(or(e,e.next)||se(e.prev,e,e.next)===0)){if(qi(e),e=t=e.prev,e===e.next)break;n=!0}else e=e.next;while(n||e!==t);return t}function Wi(i,t,e,n,s,r,a){if(!i)return;!a&&r&&Em(i,n,s,r);let o=i,c,l;for(;i.prev!==i.next;){if(c=i.prev,l=i.next,r?gm(i,n,s,r):mm(i)){t.push(c.i/e|0),t.push(i.i/e|0),t.push(l.i/e|0),qi(i),i=l.next,o=l.next;continue}if(i=l,i===o){a?a===1?(i=_m(Vn(i),t,e),Wi(i,t,e,n,s,r,2)):a===2&&xm(i,t,e,n,s,r):Wi(Vn(i),t,e,n,s,r,1);break}}}function mm(i){let t=i.prev,e=i,n=i.next;if(se(t,e,n)>=0)return!1;let s=t.x,r=e.x,a=n.x,o=t.y,c=e.y,l=n.y,h=s<r?s<a?s:a:r<a?r:a,u=o<c?o<l?o:l:c<l?c:l,f=s>r?s>a?s:a:r>a?r:a,p=o>c?o>l?o:l:c>l?c:l,g=n.next;for(;g!==t;){if(g.x>=h&&g.x<=f&&g.y>=u&&g.y<=p&&ai(s,o,r,c,a,l,g.x,g.y)&&se(g.prev,g,g.next)>=0)return!1;g=g.next}return!0}function gm(i,t,e,n){let s=i.prev,r=i,a=i.next;if(se(s,r,a)>=0)return!1;let o=s.x,c=r.x,l=a.x,h=s.y,u=r.y,f=a.y,p=o<c?o<l?o:l:c<l?c:l,g=h<u?h<f?h:f:u<f?u:f,x=o>c?o>l?o:l:c>l?c:l,m=h>u?h>f?h:f:u>f?u:f,d=to(p,g,t,e,n),T=to(x,m,t,e,n),b=i.prevZ,v=i.nextZ;for(;b&&b.z>=d&&v&&v.z<=T;){if(b.x>=p&&b.x<=x&&b.y>=g&&b.y<=m&&b!==s&&b!==a&&ai(o,h,c,u,l,f,b.x,b.y)&&se(b.prev,b,b.next)>=0||(b=b.prevZ,v.x>=p&&v.x<=x&&v.y>=g&&v.y<=m&&v!==s&&v!==a&&ai(o,h,c,u,l,f,v.x,v.y)&&se(v.prev,v,v.next)>=0))return!1;v=v.nextZ}for(;b&&b.z>=d;){if(b.x>=p&&b.x<=x&&b.y>=g&&b.y<=m&&b!==s&&b!==a&&ai(o,h,c,u,l,f,b.x,b.y)&&se(b.prev,b,b.next)>=0)return!1;b=b.prevZ}for(;v&&v.z<=T;){if(v.x>=p&&v.x<=x&&v.y>=g&&v.y<=m&&v!==s&&v!==a&&ai(o,h,c,u,l,f,v.x,v.y)&&se(v.prev,v,v.next)>=0)return!1;v=v.nextZ}return!0}function _m(i,t,e){let n=i;do{let s=n.prev,r=n.next.next;!or(s,r)&&ul(s,n,n.next,r)&&Xi(s,r)&&Xi(r,s)&&(t.push(s.i/e|0),t.push(n.i/e|0),t.push(r.i/e|0),qi(n),qi(n.next),n=i=r),n=n.next}while(n!==i);return Vn(n)}function xm(i,t,e,n,s,r){let a=i;do{let o=a.next.next;for(;o!==a.prev;){if(a.i!==o.i&&Am(a,o)){let c=dl(a,o);a=Vn(a,a.next),c=Vn(c,c.next),Wi(a,t,e,n,s,r,0),Wi(c,t,e,n,s,r,0);return}o=o.next}a=a.next}while(a!==i)}function vm(i,t,e,n){let s=[],r,a,o,c,l;for(r=0,a=t.length;r<a;r++)o=t[r]*n,c=r<a-1?t[r+1]*n:i.length,l=hl(i,o,c,n,!1),l===l.next&&(l.steiner=!0),s.push(wm(l));for(s.sort(ym),r=0;r<s.length;r++)e=Mm(s[r],e);return e}function ym(i,t){return i.x-t.x}function Mm(i,t){let e=Sm(i,t);if(!e)return t;let n=dl(e,i);return Vn(n,n.next),Vn(e,e.next)}function Sm(i,t){let e=t,n=-1/0,s,r=i.x,a=i.y;do{if(a<=e.y&&a>=e.next.y&&e.next.y!==e.y){let f=e.x+(a-e.y)*(e.next.x-e.x)/(e.next.y-e.y);if(f<=r&&f>n&&(n=f,s=e.x<e.next.x?e:e.next,f===r))return s}e=e.next}while(e!==t);if(!s)return null;let o=s,c=s.x,l=s.y,h=1/0,u;e=s;do r>=e.x&&e.x>=c&&r!==e.x&&ai(a<l?r:n,a,c,l,a<l?n:r,a,e.x,e.y)&&(u=Math.abs(a-e.y)/(r-e.x),Xi(e,i)&&(u<h||u===h&&(e.x>s.x||e.x===s.x&&bm(s,e)))&&(s=e,h=u)),e=e.next;while(e!==o);return s}function bm(i,t){return se(i.prev,i,t.prev)<0&&se(t.next,i,i.next)<0}function Em(i,t,e,n){let s=i;do s.z===0&&(s.z=to(s.x,s.y,t,e,n)),s.prevZ=s.prev,s.nextZ=s.next,s=s.next;while(s!==i);s.prevZ.nextZ=null,s.prevZ=null,Tm(s)}function Tm(i){let t,e,n,s,r,a,o,c,l=1;do{for(e=i,i=null,r=null,a=0;e;){for(a++,n=e,o=0,t=0;t<l&&(o++,n=n.nextZ,!!n);t++);for(c=l;o>0||c>0&&n;)o!==0&&(c===0||!n||e.z<=n.z)?(s=e,e=e.nextZ,o--):(s=n,n=n.nextZ,c--),r?r.nextZ=s:i=s,s.prevZ=r,r=s;e=n}r.nextZ=null,l*=2}while(a>1);return i}function to(i,t,e,n,s){return i=(i-e)*s|0,t=(t-n)*s|0,i=(i|i<<8)&16711935,i=(i|i<<4)&252645135,i=(i|i<<2)&858993459,i=(i|i<<1)&1431655765,t=(t|t<<8)&16711935,t=(t|t<<4)&252645135,t=(t|t<<2)&858993459,t=(t|t<<1)&1431655765,i|t<<1}function wm(i){let t=i,e=i;do(t.x<e.x||t.x===e.x&&t.y<e.y)&&(e=t),t=t.next;while(t!==i);return e}function ai(i,t,e,n,s,r,a,o){return(s-a)*(t-o)>=(i-a)*(r-o)&&(i-a)*(n-o)>=(e-a)*(t-o)&&(e-a)*(r-o)>=(s-a)*(n-o)}function Am(i,t){return i.next.i!==t.i&&i.prev.i!==t.i&&!Cm(i,t)&&(Xi(i,t)&&Xi(t,i)&&Rm(i,t)&&(se(i.prev,i,t.prev)||se(i,t.prev,t))||or(i,t)&&se(i.prev,i,i.next)>0&&se(t.prev,t,t.next)>0)}function se(i,t,e){return(t.y-i.y)*(e.x-t.x)-(t.x-i.x)*(e.y-t.y)}function or(i,t){return i.x===t.x&&i.y===t.y}function ul(i,t,e,n){let s=ys(se(i,t,e)),r=ys(se(i,t,n)),a=ys(se(e,n,i)),o=ys(se(e,n,t));return!!(s!==r&&a!==o||s===0&&vs(i,e,t)||r===0&&vs(i,n,t)||a===0&&vs(e,i,n)||o===0&&vs(e,t,n))}function vs(i,t,e){return t.x<=Math.max(i.x,e.x)&&t.x>=Math.min(i.x,e.x)&&t.y<=Math.max(i.y,e.y)&&t.y>=Math.min(i.y,e.y)}function ys(i){return i>0?1:i<0?-1:0}function Cm(i,t){let e=i;do{if(e.i!==i.i&&e.next.i!==i.i&&e.i!==t.i&&e.next.i!==t.i&&ul(e,e.next,i,t))return!0;e=e.next}while(e!==i);return!1}function Xi(i,t){return se(i.prev,i,i.next)<0?se(i,t,i.next)>=0&&se(i,i.prev,t)>=0:se(i,t,i.prev)<0||se(i,i.next,t)<0}function Rm(i,t){let e=i,n=!1,s=(i.x+t.x)/2,r=(i.y+t.y)/2;do e.y>r!=e.next.y>r&&e.next.y!==e.y&&s<(e.next.x-e.x)*(r-e.y)/(e.next.y-e.y)+e.x&&(n=!n),e=e.next;while(e!==i);return n}function dl(i,t){let e=new eo(i.i,i.x,i.y),n=new eo(t.i,t.x,t.y),s=i.next,r=t.prev;return i.next=t,t.prev=i,e.next=s,s.prev=e,n.next=e,e.prev=n,r.next=n,n.prev=r,n}function Fc(i,t,e,n){let s=new eo(i,t,e);return n?(s.next=n.next,s.prev=n,n.next.prev=s,n.next=s):(s.prev=s,s.next=s),s}function qi(i){i.next.prev=i.prev,i.prev.next=i.next,i.prevZ&&(i.prevZ.nextZ=i.nextZ),i.nextZ&&(i.nextZ.prevZ=i.prevZ)}function eo(i,t,e){this.i=i,this.x=t,this.y=e,this.prev=null,this.next=null,this.z=0,this.prevZ=null,this.nextZ=null,this.steiner=!1}function Im(i,t,e,n){let s=0;for(let r=t,a=e-n;r<e;r+=n)s+=(i[a]-i[r])*(i[r+1]+i[a+1]),a=r;return s}var Fi=class i{static area(t){let e=t.length,n=0;for(let s=e-1,r=0;r<e;s=r++)n+=t[s].x*t[r].y-t[r].x*t[s].y;return n*.5}static isClockWise(t){return i.area(t)<0}static triangulateShape(t,e){let n=[],s=[],r=[];Oc(t),Bc(n,t);let a=t.length;e.forEach(Oc);for(let c=0;c<e.length;c++)s.push(a),a+=e[c].length,Bc(n,e[c]);let o=pm.triangulate(n,s);for(let c=0;c<o.length;c+=3)r.push(o.slice(c,c+3));return r}};function Oc(i){let t=i.length;t>2&&i[t-1].equals(i[0])&&i.pop()}function Bc(i,t){for(let e=0;e<t.length;e++)i.push(t[e].x),i.push(t[e].y)}var Zs=class i extends ve{constructor(t=new Gi([new rt(.5,.5),new rt(-.5,.5),new rt(-.5,-.5),new rt(.5,-.5)]),e={}){super(),this.type="ExtrudeGeometry",this.parameters={shapes:t,options:e},t=Array.isArray(t)?t:[t];let n=this,s=[],r=[];for(let o=0,c=t.length;o<c;o++){let l=t[o];a(l)}this.setAttribute("position",new te(s,3)),this.setAttribute("uv",new te(r,2)),this.computeVertexNormals();function a(o){let c=[],l=e.curveSegments!==void 0?e.curveSegments:12,h=e.steps!==void 0?e.steps:1,u=e.depth!==void 0?e.depth:1,f=e.bevelEnabled!==void 0?e.bevelEnabled:!0,p=e.bevelThickness!==void 0?e.bevelThickness:.2,g=e.bevelSize!==void 0?e.bevelSize:p-.1,x=e.bevelOffset!==void 0?e.bevelOffset:0,m=e.bevelSegments!==void 0?e.bevelSegments:3,d=e.extrudePath,T=e.UVGenerator!==void 0?e.UVGenerator:Pm,b,v=!1,N,A,R,P;d&&(b=d.getSpacedPoints(h),v=!0,f=!1,N=d.computeFrenetFrames(h,!1),A=new L,R=new L,P=new L),f||(m=0,p=0,g=0,x=0);let S=o.extractPoints(l),y=S.shape,C=S.holes;if(!Fi.isClockWise(y)){y=y.reverse();for(let $=0,et=C.length;$<et;$++){let w=C[$];Fi.isClockWise(w)&&(C[$]=w.reverse())}}let O=Fi.triangulateShape(y,C),k=y;for(let $=0,et=C.length;$<et;$++){let w=C[$];y=y.concat(w)}function Z($,et,w){return et||console.error("THREE.ExtrudeGeometry: vec does not exist"),$.clone().addScaledVector(et,w)}let V=y.length,tt=O.length;function G($,et,w){let wt,Q,_t,at=$.x-et.x,Rt=$.y-et.y,mt=w.x-$.x,E=w.y-$.y,_=at*at+Rt*Rt,F=at*E-Rt*mt;if(Math.abs(F)>Number.EPSILON){let X=Math.sqrt(_),K=Math.sqrt(mt*mt+E*E),q=et.x-Rt/X,St=et.y+at/X,lt=w.x-E/K,gt=w.y+mt/K,Ht=((lt-q)*E-(gt-St)*mt)/(at*E-Rt*mt);wt=q+at*Ht-$.x,Q=St+Rt*Ht-$.y;let j=wt*wt+Q*Q;if(j<=2)return new rt(wt,Q);_t=Math.sqrt(j/2)}else{let X=!1;at>Number.EPSILON?mt>Number.EPSILON&&(X=!0):at<-Number.EPSILON?mt<-Number.EPSILON&&(X=!0):Math.sign(Rt)===Math.sign(E)&&(X=!0),X?(wt=-Rt,Q=at,_t=Math.sqrt(_)):(wt=at,Q=Rt,_t=Math.sqrt(_/2))}return new rt(wt/_t,Q/_t)}let ot=[];for(let $=0,et=k.length,w=et-1,wt=$+1;$<et;$++,w++,wt++)w===et&&(w=0),wt===et&&(wt=0),ot[$]=G(k[$],k[w],k[wt]);let pt=[],yt,Nt=ot.concat();for(let $=0,et=C.length;$<et;$++){let w=C[$];yt=[];for(let wt=0,Q=w.length,_t=Q-1,at=wt+1;wt<Q;wt++,_t++,at++)_t===Q&&(_t=0),at===Q&&(at=0),yt[wt]=G(w[wt],w[_t],w[at]);pt.push(yt),Nt=Nt.concat(yt)}for(let $=0;$<m;$++){let et=$/m,w=p*Math.cos(et*Math.PI/2),wt=g*Math.sin(et*Math.PI/2)+x;for(let Q=0,_t=k.length;Q<_t;Q++){let at=Z(k[Q],ot[Q],wt);st(at.x,at.y,-w)}for(let Q=0,_t=C.length;Q<_t;Q++){let at=C[Q];yt=pt[Q];for(let Rt=0,mt=at.length;Rt<mt;Rt++){let E=Z(at[Rt],yt[Rt],wt);st(E.x,E.y,-w)}}}let Yt=g+x;for(let $=0;$<V;$++){let et=f?Z(y[$],Nt[$],Yt):y[$];v?(R.copy(N.normals[0]).multiplyScalar(et.x),A.copy(N.binormals[0]).multiplyScalar(et.y),P.copy(b[0]).add(R).add(A),st(P.x,P.y,P.z)):st(et.x,et.y,0)}for(let $=1;$<=h;$++)for(let et=0;et<V;et++){let w=f?Z(y[et],Nt[et],Yt):y[et];v?(R.copy(N.normals[$]).multiplyScalar(w.x),A.copy(N.binormals[$]).multiplyScalar(w.y),P.copy(b[$]).add(R).add(A),st(P.x,P.y,P.z)):st(w.x,w.y,u/h*$)}for(let $=m-1;$>=0;$--){let et=$/m,w=p*Math.cos(et*Math.PI/2),wt=g*Math.sin(et*Math.PI/2)+x;for(let Q=0,_t=k.length;Q<_t;Q++){let at=Z(k[Q],ot[Q],wt);st(at.x,at.y,u+w)}for(let Q=0,_t=C.length;Q<_t;Q++){let at=C[Q];yt=pt[Q];for(let Rt=0,mt=at.length;Rt<mt;Rt++){let E=Z(at[Rt],yt[Rt],wt);v?st(E.x,E.y+b[h-1].y,b[h-1].x+w):st(E.x,E.y,u+w)}}}Y(),nt();function Y(){let $=s.length/3;if(f){let et=0,w=V*et;for(let wt=0;wt<tt;wt++){let Q=O[wt];Ct(Q[2]+w,Q[1]+w,Q[0]+w)}et=h+m*2,w=V*et;for(let wt=0;wt<tt;wt++){let Q=O[wt];Ct(Q[0]+w,Q[1]+w,Q[2]+w)}}else{for(let et=0;et<tt;et++){let w=O[et];Ct(w[2],w[1],w[0])}for(let et=0;et<tt;et++){let w=O[et];Ct(w[0]+V*h,w[1]+V*h,w[2]+V*h)}}n.addGroup($,s.length/3-$,0)}function nt(){let $=s.length/3,et=0;Mt(k,et),et+=k.length;for(let w=0,wt=C.length;w<wt;w++){let Q=C[w];Mt(Q,et),et+=Q.length}n.addGroup($,s.length/3-$,1)}function Mt($,et){let w=$.length;for(;--w>=0;){let wt=w,Q=w-1;Q<0&&(Q=$.length-1);for(let _t=0,at=h+m*2;_t<at;_t++){let Rt=V*_t,mt=V*(_t+1),E=et+wt+Rt,_=et+Q+Rt,F=et+Q+mt,X=et+wt+mt;Dt(E,_,F,X)}}}function st($,et,w){c.push($),c.push(et),c.push(w)}function Ct($,et,w){Pt($),Pt(et),Pt(w);let wt=s.length/3,Q=T.generateTopUV(n,s,wt-3,wt-2,wt-1);Wt(Q[0]),Wt(Q[1]),Wt(Q[2])}function Dt($,et,w,wt){Pt($),Pt(et),Pt(wt),Pt(et),Pt(w),Pt(wt);let Q=s.length/3,_t=T.generateSideWallUV(n,s,Q-6,Q-3,Q-2,Q-1);Wt(_t[0]),Wt(_t[1]),Wt(_t[3]),Wt(_t[1]),Wt(_t[2]),Wt(_t[3])}function Pt($){s.push(c[$*3+0]),s.push(c[$*3+1]),s.push(c[$*3+2])}function Wt($){r.push($.x),r.push($.y)}}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}toJSON(){let t=super.toJSON(),e=this.parameters.shapes,n=this.parameters.options;return Lm(e,n,t)}static fromJSON(t,e){let n=[];for(let r=0,a=t.shapes.length;r<a;r++){let o=e[t.shapes[r]];n.push(o)}let s=t.options.extrudePath;return s!==void 0&&(t.options.extrudePath=new Ka[s.type]().fromJSON(s)),new i(n,t.options)}},Pm={generateTopUV:function(i,t,e,n,s){let r=t[e*3],a=t[e*3+1],o=t[n*3],c=t[n*3+1],l=t[s*3],h=t[s*3+1];return[new rt(r,a),new rt(o,c),new rt(l,h)]},generateSideWallUV:function(i,t,e,n,s,r){let a=t[e*3],o=t[e*3+1],c=t[e*3+2],l=t[n*3],h=t[n*3+1],u=t[n*3+2],f=t[s*3],p=t[s*3+1],g=t[s*3+2],x=t[r*3],m=t[r*3+1],d=t[r*3+2];return Math.abs(o-h)<Math.abs(a-l)?[new rt(a,1-c),new rt(l,1-u),new rt(f,1-g),new rt(x,1-d)]:[new rt(o,1-c),new rt(h,1-u),new rt(p,1-g),new rt(m,1-d)]}};function Lm(i,t,e){if(e.shapes=[],Array.isArray(i))for(let n=0,s=i.length;n<s;n++){let r=i[n];e.shapes.push(r.uuid)}else e.shapes.push(i.uuid);return e.options=Object.assign({},t),t.extrudePath!==void 0&&(e.options.extrudePath=t.extrudePath.toJSON()),e}var Js=class i extends ve{constructor(t=.5,e=1,n=32,s=1,r=0,a=Math.PI*2){super(),this.type="RingGeometry",this.parameters={innerRadius:t,outerRadius:e,thetaSegments:n,phiSegments:s,thetaStart:r,thetaLength:a},n=Math.max(3,n),s=Math.max(1,s);let o=[],c=[],l=[],h=[],u=t,f=(e-t)/s,p=new L,g=new rt;for(let x=0;x<=s;x++){for(let m=0;m<=n;m++){let d=r+m/n*a;p.x=u*Math.cos(d),p.y=u*Math.sin(d),c.push(p.x,p.y,p.z),l.push(0,0,1),g.x=(p.x/e+1)/2,g.y=(p.y/e+1)/2,h.push(g.x,g.y)}u+=f}for(let x=0;x<s;x++){let m=x*(n+1);for(let d=0;d<n;d++){let T=d+m,b=T,v=T+n+1,N=T+n+2,A=T+1;o.push(b,v,A),o.push(v,N,A)}}this.setIndex(o),this.setAttribute("position",new te(c,3)),this.setAttribute("normal",new te(l,3)),this.setAttribute("uv",new te(h,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.innerRadius,t.outerRadius,t.thetaSegments,t.phiSegments,t.thetaStart,t.thetaLength)}};var $s=class i extends ve{constructor(t=1,e=32,n=16,s=0,r=Math.PI*2,a=0,o=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:t,widthSegments:e,heightSegments:n,phiStart:s,phiLength:r,thetaStart:a,thetaLength:o},e=Math.max(3,Math.floor(e)),n=Math.max(2,Math.floor(n));let c=Math.min(a+o,Math.PI),l=0,h=[],u=new L,f=new L,p=[],g=[],x=[],m=[];for(let d=0;d<=n;d++){let T=[],b=d/n,v=0;d===0&&a===0?v=.5/e:d===n&&c===Math.PI&&(v=-.5/e);for(let N=0;N<=e;N++){let A=N/e;u.x=-t*Math.cos(s+A*r)*Math.sin(a+b*o),u.y=t*Math.cos(a+b*o),u.z=t*Math.sin(s+A*r)*Math.sin(a+b*o),g.push(u.x,u.y,u.z),f.copy(u).normalize(),x.push(f.x,f.y,f.z),m.push(A+v,1-b),T.push(l++)}h.push(T)}for(let d=0;d<n;d++)for(let T=0;T<e;T++){let b=h[d][T+1],v=h[d][T],N=h[d+1][T],A=h[d+1][T+1];(d!==0||a>0)&&p.push(b,v,A),(d!==n-1||c<Math.PI)&&p.push(v,N,A)}this.setIndex(p),this.setAttribute("position",new te(g,3)),this.setAttribute("normal",new te(x,3)),this.setAttribute("uv",new te(m,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.radius,t.widthSegments,t.heightSegments,t.phiStart,t.phiLength,t.thetaStart,t.thetaLength)}};var Ks=class i extends ve{constructor(t=1,e=.4,n=12,s=48,r=Math.PI*2){super(),this.type="TorusGeometry",this.parameters={radius:t,tube:e,radialSegments:n,tubularSegments:s,arc:r},n=Math.floor(n),s=Math.floor(s);let a=[],o=[],c=[],l=[],h=new L,u=new L,f=new L;for(let p=0;p<=n;p++)for(let g=0;g<=s;g++){let x=g/s*r,m=p/n*Math.PI*2;u.x=(t+e*Math.cos(m))*Math.cos(x),u.y=(t+e*Math.cos(m))*Math.sin(x),u.z=e*Math.sin(m),o.push(u.x,u.y,u.z),h.x=t*Math.cos(x),h.y=t*Math.sin(x),f.subVectors(u,h).normalize(),c.push(f.x,f.y,f.z),l.push(g/s),l.push(p/n)}for(let p=1;p<=n;p++)for(let g=1;g<=s;g++){let x=(s+1)*p+g-1,m=(s+1)*(p-1)+g-1,d=(s+1)*(p-1)+g,T=(s+1)*p+g;a.push(x,m,T),a.push(m,d,T)}this.setIndex(a),this.setAttribute("position",new te(o,3)),this.setAttribute("normal",new te(c,3)),this.setAttribute("uv",new te(l,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.radius,t.tube,t.radialSegments,t.tubularSegments,t.arc)}};var Qs=class extends bn{static get type(){return"ShadowMaterial"}constructor(t){super(),this.isShadowMaterial=!0,this.color=new Vt(0),this.transparent=!0,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.fog=t.fog,this}};var Yi=class extends bn{static get type(){return"MeshStandardMaterial"}constructor(t){super(),this.isMeshStandardMaterial=!0,this.defines={STANDARD:""},this.color=new Vt(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Vt(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=tl,this.normalScale=new rt(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Ye,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.defines={STANDARD:""},this.color.copy(t.color),this.roughness=t.roughness,this.metalness=t.metalness,this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.roughnessMap=t.roughnessMap,this.metalnessMap=t.metalnessMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.envMapIntensity=t.envMapIntensity,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}},js=class extends Yi{static get type(){return"MeshPhysicalMaterial"}constructor(t){super(),this.isMeshPhysicalMaterial=!0,this.defines={STANDARD:"",PHYSICAL:""},this.anisotropyRotation=0,this.anisotropyMap=null,this.clearcoatMap=null,this.clearcoatRoughness=0,this.clearcoatRoughnessMap=null,this.clearcoatNormalScale=new rt(1,1),this.clearcoatNormalMap=null,this.ior=1.5,Object.defineProperty(this,"reflectivity",{get:function(){return de(2.5*(this.ior-1)/(this.ior+1),0,1)},set:function(e){this.ior=(1+.4*e)/(1-.4*e)}}),this.iridescenceMap=null,this.iridescenceIOR=1.3,this.iridescenceThicknessRange=[100,400],this.iridescenceThicknessMap=null,this.sheenColor=new Vt(0),this.sheenColorMap=null,this.sheenRoughness=1,this.sheenRoughnessMap=null,this.transmissionMap=null,this.thickness=0,this.thicknessMap=null,this.attenuationDistance=1/0,this.attenuationColor=new Vt(1,1,1),this.specularIntensity=1,this.specularIntensityMap=null,this.specularColor=new Vt(1,1,1),this.specularColorMap=null,this._anisotropy=0,this._clearcoat=0,this._dispersion=0,this._iridescence=0,this._sheen=0,this._transmission=0,this.setValues(t)}get anisotropy(){return this._anisotropy}set anisotropy(t){this._anisotropy>0!=t>0&&this.version++,this._anisotropy=t}get clearcoat(){return this._clearcoat}set clearcoat(t){this._clearcoat>0!=t>0&&this.version++,this._clearcoat=t}get iridescence(){return this._iridescence}set iridescence(t){this._iridescence>0!=t>0&&this.version++,this._iridescence=t}get dispersion(){return this._dispersion}set dispersion(t){this._dispersion>0!=t>0&&this.version++,this._dispersion=t}get sheen(){return this._sheen}set sheen(t){this._sheen>0!=t>0&&this.version++,this._sheen=t}get transmission(){return this._transmission}set transmission(t){this._transmission>0!=t>0&&this.version++,this._transmission=t}copy(t){return super.copy(t),this.defines={STANDARD:"",PHYSICAL:""},this.anisotropy=t.anisotropy,this.anisotropyRotation=t.anisotropyRotation,this.anisotropyMap=t.anisotropyMap,this.clearcoat=t.clearcoat,this.clearcoatMap=t.clearcoatMap,this.clearcoatRoughness=t.clearcoatRoughness,this.clearcoatRoughnessMap=t.clearcoatRoughnessMap,this.clearcoatNormalMap=t.clearcoatNormalMap,this.clearcoatNormalScale.copy(t.clearcoatNormalScale),this.dispersion=t.dispersion,this.ior=t.ior,this.iridescence=t.iridescence,this.iridescenceMap=t.iridescenceMap,this.iridescenceIOR=t.iridescenceIOR,this.iridescenceThicknessRange=[...t.iridescenceThicknessRange],this.iridescenceThicknessMap=t.iridescenceThicknessMap,this.sheen=t.sheen,this.sheenColor.copy(t.sheenColor),this.sheenColorMap=t.sheenColorMap,this.sheenRoughness=t.sheenRoughness,this.sheenRoughnessMap=t.sheenRoughnessMap,this.transmission=t.transmission,this.transmissionMap=t.transmissionMap,this.thickness=t.thickness,this.thicknessMap=t.thicknessMap,this.attenuationDistance=t.attenuationDistance,this.attenuationColor.copy(t.attenuationColor),this.specularIntensity=t.specularIntensity,this.specularIntensityMap=t.specularIntensityMap,this.specularColor.copy(t.specularColor),this.specularColorMap=t.specularColorMap,this}};function Ms(i,t,e){return!i||!e&&i.constructor===t?i:typeof t.BYTES_PER_ELEMENT=="number"?new t(i):Array.prototype.slice.call(i)}function Dm(i){return ArrayBuffer.isView(i)&&!(i instanceof DataView)}var yi=class{constructor(t,e,n,s){this.parameterPositions=t,this._cachedIndex=0,this.resultBuffer=s!==void 0?s:new e.constructor(n),this.sampleValues=e,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(t){let e=this.parameterPositions,n=this._cachedIndex,s=e[n],r=e[n-1];n:{t:{let a;e:{i:if(!(t<s)){for(let o=n+2;;){if(s===void 0){if(t<r)break i;return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===o)break;if(r=s,s=e[++n],t<s)break t}a=e.length;break e}if(!(t>=r)){let o=e[1];t<o&&(n=2,r=o);for(let c=n-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===c)break;if(s=r,r=e[--n-1],t>=r)break t}a=n,n=0;break e}break n}for(;n<a;){let o=n+a>>>1;t<e[o]?a=o:n=o+1}if(s=e[n],r=e[n-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(s===void 0)return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,r,s)}return this.interpolate_(n,r,t,s)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(t){let e=this.resultBuffer,n=this.sampleValues,s=this.valueSize,r=t*s;for(let a=0;a!==s;++a)e[a]=n[r+a];return e}interpolate_(){throw new Error("call to abstract method")}intervalChanged_(){}},no=class extends yi{constructor(t,e,n,s){super(t,e,n,s),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:zo,endingEnd:zo}}intervalChanged_(t,e,n){let s=this.parameterPositions,r=t-2,a=t+1,o=s[r],c=s[a];if(o===void 0)switch(this.getSettings_().endingStart){case ko:r=t,o=2*e-n;break;case Vo:r=s.length-2,o=e+s[r]-s[r+1];break;default:r=t,o=n}if(c===void 0)switch(this.getSettings_().endingEnd){case ko:a=t,c=2*n-e;break;case Vo:a=1,c=n+s[1]-s[0];break;default:a=t-1,c=e}let l=(n-e)*.5,h=this.valueSize;this._weightPrev=l/(e-o),this._weightNext=l/(c-n),this._offsetPrev=r*h,this._offsetNext=a*h}interpolate_(t,e,n,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,c=t*o,l=c-o,h=this._offsetPrev,u=this._offsetNext,f=this._weightPrev,p=this._weightNext,g=(n-e)/(s-e),x=g*g,m=x*g,d=-f*m+2*f*x-f*g,T=(1+f)*m+(-1.5-2*f)*x+(-.5+f)*g+1,b=(-1-p)*m+(1.5+p)*x+.5*g,v=p*m-p*x;for(let N=0;N!==o;++N)r[N]=d*a[h+N]+T*a[l+N]+b*a[c+N]+v*a[u+N];return r}},io=class extends yi{constructor(t,e,n,s){super(t,e,n,s)}interpolate_(t,e,n,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,c=t*o,l=c-o,h=(n-e)/(s-e),u=1-h;for(let f=0;f!==o;++f)r[f]=a[l+f]*u+a[c+f]*h;return r}},so=class extends yi{constructor(t,e,n,s){super(t,e,n,s)}interpolate_(t){return this.copySampleValue_(t-1)}},He=class{constructor(t,e,n,s){if(t===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(e===void 0||e.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+t);this.name=t,this.times=Ms(e,this.TimeBufferType),this.values=Ms(n,this.ValueBufferType),this.setInterpolation(s||this.DefaultInterpolation)}static toJSON(t){let e=t.constructor,n;if(e.toJSON!==this.toJSON)n=e.toJSON(t);else{n={name:t.name,times:Ms(t.times,Array),values:Ms(t.values,Array)};let s=t.getInterpolation();s!==t.DefaultInterpolation&&(n.interpolation=s)}return n.type=t.ValueTypeName,n}InterpolantFactoryMethodDiscrete(t){return new so(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodLinear(t){return new io(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodSmooth(t){return new no(this.times,this.values,this.getValueSize(),t)}setInterpolation(t){let e;switch(t){case As:e=this.InterpolantFactoryMethodDiscrete;break;case Ca:e=this.InterpolantFactoryMethodLinear;break;case ur:e=this.InterpolantFactoryMethodSmooth;break}if(e===void 0){let n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(t!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return console.warn("THREE.KeyframeTrack:",n),this}return this.createInterpolant=e,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return As;case this.InterpolantFactoryMethodLinear:return Ca;case this.InterpolantFactoryMethodSmooth:return ur}}getValueSize(){return this.values.length/this.times.length}shift(t){if(t!==0){let e=this.times;for(let n=0,s=e.length;n!==s;++n)e[n]+=t}return this}scale(t){if(t!==1){let e=this.times;for(let n=0,s=e.length;n!==s;++n)e[n]*=t}return this}trim(t,e){let n=this.times,s=n.length,r=0,a=s-1;for(;r!==s&&n[r]<t;)++r;for(;a!==-1&&n[a]>e;)--a;if(++a,r!==0||a!==s){r>=a&&(a=Math.max(a,1),r=a-1);let o=this.getValueSize();this.times=n.slice(r,a),this.values=this.values.slice(r*o,a*o)}return this}validate(){let t=!0,e=this.getValueSize();e-Math.floor(e)!==0&&(console.error("THREE.KeyframeTrack: Invalid value size in track.",this),t=!1);let n=this.times,s=this.values,r=n.length;r===0&&(console.error("THREE.KeyframeTrack: Track is empty.",this),t=!1);let a=null;for(let o=0;o!==r;o++){let c=n[o];if(typeof c=="number"&&isNaN(c)){console.error("THREE.KeyframeTrack: Time is not a valid number.",this,o,c),t=!1;break}if(a!==null&&a>c){console.error("THREE.KeyframeTrack: Out of order keys.",this,o,c,a),t=!1;break}a=c}if(s!==void 0&&Dm(s))for(let o=0,c=s.length;o!==c;++o){let l=s[o];if(isNaN(l)){console.error("THREE.KeyframeTrack: Value is not a valid number.",this,o,l),t=!1;break}}return t}optimize(){let t=this.times.slice(),e=this.values.slice(),n=this.getValueSize(),s=this.getInterpolation()===ur,r=t.length-1,a=1;for(let o=1;o<r;++o){let c=!1,l=t[o],h=t[o+1];if(l!==h&&(o!==1||l!==t[0]))if(s)c=!0;else{let u=o*n,f=u-n,p=u+n;for(let g=0;g!==n;++g){let x=e[u+g];if(x!==e[f+g]||x!==e[p+g]){c=!0;break}}}if(c){if(o!==a){t[a]=t[o];let u=o*n,f=a*n;for(let p=0;p!==n;++p)e[f+p]=e[u+p]}++a}}if(r>0){t[a]=t[r];for(let o=r*n,c=a*n,l=0;l!==n;++l)e[c+l]=e[o+l];++a}return a!==t.length?(this.times=t.slice(0,a),this.values=e.slice(0,a*n)):(this.times=t,this.values=e),this}clone(){let t=this.times.slice(),e=this.values.slice(),n=this.constructor,s=new n(this.name,t,e);return s.createInterpolant=this.createInterpolant,s}};He.prototype.TimeBufferType=Float32Array;He.prototype.ValueBufferType=Float32Array;He.prototype.DefaultInterpolation=Ca;var Hn=class extends He{constructor(t,e,n){super(t,e,n)}};Hn.prototype.ValueTypeName="bool";Hn.prototype.ValueBufferType=Array;Hn.prototype.DefaultInterpolation=As;Hn.prototype.InterpolantFactoryMethodLinear=void 0;Hn.prototype.InterpolantFactoryMethodSmooth=void 0;var ro=class extends He{};ro.prototype.ValueTypeName="color";var ao=class extends He{};ao.prototype.ValueTypeName="number";var oo=class extends yi{constructor(t,e,n,s){super(t,e,n,s)}interpolate_(t,e,n,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,c=(n-e)/(s-e),l=t*o;for(let h=l+o;l!==h;l+=4)Sn.slerpFlat(r,0,a,l-o,a,l,c);return r}},tr=class extends He{InterpolantFactoryMethodLinear(t){return new oo(this.times,this.values,this.getValueSize(),t)}};tr.prototype.ValueTypeName="quaternion";tr.prototype.InterpolantFactoryMethodSmooth=void 0;var Gn=class extends He{constructor(t,e,n){super(t,e,n)}};Gn.prototype.ValueTypeName="string";Gn.prototype.ValueBufferType=Array;Gn.prototype.DefaultInterpolation=As;Gn.prototype.InterpolantFactoryMethodLinear=void 0;Gn.prototype.InterpolantFactoryMethodSmooth=void 0;var co=class extends He{};co.prototype.ValueTypeName="vector";var lo=class{constructor(t,e,n){let s=this,r=!1,a=0,o=0,c,l=[];this.onStart=void 0,this.onLoad=t,this.onProgress=e,this.onError=n,this.itemStart=function(h){o++,r===!1&&s.onStart!==void 0&&s.onStart(h,a,o),r=!0},this.itemEnd=function(h){a++,s.onProgress!==void 0&&s.onProgress(h,a,o),a===o&&(r=!1,s.onLoad!==void 0&&s.onLoad())},this.itemError=function(h){s.onError!==void 0&&s.onError(h)},this.resolveURL=function(h){return c?c(h):h},this.setURLModifier=function(h){return c=h,this},this.addHandler=function(h,u){return l.push(h,u),this},this.removeHandler=function(h){let u=l.indexOf(h);return u!==-1&&l.splice(u,2),this},this.getHandler=function(h){for(let u=0,f=l.length;u<f;u+=2){let p=l[u],g=l[u+1];if(p.global&&(p.lastIndex=0),p.test(h))return g}return null}}},Um=new lo,ho=class{constructor(t){this.manager=t!==void 0?t:Um,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={}}load(){}loadAsync(t,e){let n=this;return new Promise(function(s,r){n.load(t,s,e,r)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}};ho.DEFAULT_MATERIAL_NAME="__DEFAULT";var er=class extends Ee{constructor(t,e=1){super(),this.isLight=!0,this.type="Light",this.color=new Vt(t),this.intensity=e}dispose(){}copy(t,e){return super.copy(t,e),this.color.copy(t.color),this.intensity=t.intensity,this}toJSON(t){let e=super.toJSON(t);return e.object.color=this.color.getHex(),e.object.intensity=this.intensity,this.groundColor!==void 0&&(e.object.groundColor=this.groundColor.getHex()),this.distance!==void 0&&(e.object.distance=this.distance),this.angle!==void 0&&(e.object.angle=this.angle),this.decay!==void 0&&(e.object.decay=this.decay),this.penumbra!==void 0&&(e.object.penumbra=this.penumbra),this.shadow!==void 0&&(e.object.shadow=this.shadow.toJSON()),this.target!==void 0&&(e.object.target=this.target.uuid),e}};var Gr=new oe,zc=new L,kc=new L,uo=class{constructor(t){this.camera=t,this.intensity=1,this.bias=0,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new rt(512,512),this.map=null,this.mapPass=null,this.matrix=new oe,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new ki,this._frameExtents=new rt(1,1),this._viewportCount=1,this._viewports=[new ae(0,0,1,1)]}getViewportCount(){return this._viewportCount}getFrustum(){return this._frustum}updateMatrices(t){let e=this.camera,n=this.matrix;zc.setFromMatrixPosition(t.matrixWorld),e.position.copy(zc),kc.setFromMatrixPosition(t.target.matrixWorld),e.lookAt(kc),e.updateMatrixWorld(),Gr.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),this._frustum.setFromProjectionMatrix(Gr),n.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),n.multiply(Gr)}getViewport(t){return this._viewports[t]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(t){return this.camera=t.camera.clone(),this.intensity=t.intensity,this.bias=t.bias,this.radius=t.radius,this.mapSize.copy(t.mapSize),this}clone(){return new this.constructor().copy(this)}toJSON(){let t={};return this.intensity!==1&&(t.intensity=this.intensity),this.bias!==0&&(t.bias=this.bias),this.normalBias!==0&&(t.normalBias=this.normalBias),this.radius!==1&&(t.radius=this.radius),(this.mapSize.x!==512||this.mapSize.y!==512)&&(t.mapSize=this.mapSize.toArray()),t.camera=this.camera.toJSON(!1).object,delete t.camera.matrix,t}};var fo=class extends uo{constructor(){super(new Os(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},nr=class extends er{constructor(t,e){super(t,e),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(Ee.DEFAULT_UP),this.updateMatrix(),this.target=new Ee,this.shadow=new fo}dispose(){this.shadow.dispose()}copy(t){return super.copy(t),this.target=t.target.clone(),this.shadow=t.shadow.clone(),this}},ir=class extends er{constructor(t,e){super(t,e),this.isAmbientLight=!0,this.type="AmbientLight"}};var To="\\[\\]\\.:\\/",Nm=new RegExp("["+To+"]","g"),wo="[^"+To+"]",Fm="[^"+To.replace("\\.","")+"]",Om=/((?:WC+[\/:])*)/.source.replace("WC",wo),Bm=/(WCOD+)?/.source.replace("WCOD",Fm),zm=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",wo),km=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",wo),Vm=new RegExp("^"+Om+Bm+zm+km+"$"),Hm=["material","materials","bones","map"],po=class{constructor(t,e,n){let s=n||ie.parseTrackName(e);this._targetGroup=t,this._bindings=t.subscribe_(e,s)}getValue(t,e){this.bind();let n=this._targetGroup.nCachedObjects_,s=this._bindings[n];s!==void 0&&s.getValue(t,e)}setValue(t,e){let n=this._bindings;for(let s=this._targetGroup.nCachedObjects_,r=n.length;s!==r;++s)n[s].setValue(t,e)}bind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].bind()}unbind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].unbind()}},ie=class i{constructor(t,e,n){this.path=e,this.parsedPath=n||i.parseTrackName(e),this.node=i.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,e,n){return t&&t.isAnimationObjectGroup?new i.Composite(t,e,n):new i(t,e,n)}static sanitizeNodeName(t){return t.replace(/\s/g,"_").replace(Nm,"")}static parseTrackName(t){let e=Vm.exec(t);if(e===null)throw new Error("PropertyBinding: Cannot parse trackName: "+t);let n={nodeName:e[2],objectName:e[3],objectIndex:e[4],propertyName:e[5],propertyIndex:e[6]},s=n.nodeName&&n.nodeName.lastIndexOf(".");if(s!==void 0&&s!==-1){let r=n.nodeName.substring(s+1);Hm.indexOf(r)!==-1&&(n.nodeName=n.nodeName.substring(0,s),n.objectName=r)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("PropertyBinding: can not parse propertyName from trackName: "+t);return n}static findNode(t,e){if(e===void 0||e===""||e==="."||e===-1||e===t.name||e===t.uuid)return t;if(t.skeleton){let n=t.skeleton.getBoneByName(e);if(n!==void 0)return n}if(t.children){let n=function(r){for(let a=0;a<r.length;a++){let o=r[a];if(o.name===e||o.uuid===e)return o;let c=n(o.children);if(c)return c}return null},s=n(t.children);if(s)return s}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(t,e){t[e]=this.targetObject[this.propertyName]}_getValue_array(t,e){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)t[e++]=n[s]}_getValue_arrayElement(t,e){t[e]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(t,e){this.resolvedProperty.toArray(t,e)}_setValue_direct(t,e){this.targetObject[this.propertyName]=t[e]}_setValue_direct_setNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(t,e){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=t[e++]}_setValue_array_setNeedsUpdate(t,e){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=t[e++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(t,e){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=t[e++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(t,e){this.resolvedProperty[this.propertyIndex]=t[e]}_setValue_arrayElement_setNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(t,e){this.resolvedProperty.fromArray(t,e)}_setValue_fromArray_setNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(t,e){this.bind(),this.getValue(t,e)}_setValue_unbound(t,e){this.bind(),this.setValue(t,e)}bind(){let t=this.node,e=this.parsedPath,n=e.objectName,s=e.propertyName,r=e.propertyIndex;if(t||(t=i.findNode(this.rootNode,e.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){console.warn("THREE.PropertyBinding: No target node found for track: "+this.path+".");return}if(n){let l=e.objectIndex;switch(n){case"materials":if(!t.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.materials){console.error("THREE.PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}t=t.material.materials;break;case"bones":if(!t.skeleton){console.error("THREE.PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}t=t.skeleton.bones;for(let h=0;h<t.length;h++)if(t[h].name===l){l=h;break}break;case"map":if("map"in t){t=t.map;break}if(!t.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.map){console.error("THREE.PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}t=t.material.map;break;default:if(t[n]===void 0){console.error("THREE.PropertyBinding: Can not bind to objectName of node undefined.",this);return}t=t[n]}if(l!==void 0){if(t[l]===void 0){console.error("THREE.PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,t);return}t=t[l]}}let a=t[s];if(a===void 0){let l=e.nodeName;console.error("THREE.PropertyBinding: Trying to update property for track: "+l+"."+s+" but it wasn't found.",t);return}let o=this.Versioning.None;this.targetObject=t,t.needsUpdate!==void 0?o=this.Versioning.NeedsUpdate:t.matrixWorldNeedsUpdate!==void 0&&(o=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(r!==void 0){if(s==="morphTargetInfluences"){if(!t.geometry){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!t.geometry.morphAttributes){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}t.morphTargetDictionary[r]!==void 0&&(r=t.morphTargetDictionary[r])}c=this.BindingType.ArrayElement,this.resolvedProperty=a,this.propertyIndex=r}else a.fromArray!==void 0&&a.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=a):Array.isArray(a)?(c=this.BindingType.EntireArray,this.resolvedProperty=a):this.propertyName=s;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][o]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};ie.Composite=po;ie.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};ie.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};ie.prototype.GetterByBindingType=[ie.prototype._getValue_direct,ie.prototype._getValue_array,ie.prototype._getValue_arrayElement,ie.prototype._getValue_toArray];ie.prototype.SetterByBindingTypeAndVersioning=[[ie.prototype._setValue_direct,ie.prototype._setValue_direct_setNeedsUpdate,ie.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[ie.prototype._setValue_array,ie.prototype._setValue_array_setNeedsUpdate,ie.prototype._setValue_array_setMatrixWorldNeedsUpdate],[ie.prototype._setValue_arrayElement,ie.prototype._setValue_arrayElement_setNeedsUpdate,ie.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[ie.prototype._setValue_fromArray,ie.prototype._setValue_fromArray_setNeedsUpdate,ie.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var Xm=new Float32Array(1);typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:mo}}));typeof window<"u"&&(window.__THREE__?console.warn("WARNING: Multiple instances of Three.js being imported."):window.__THREE__=mo);return Ml(Gm);})();
}
// <<< three
// >>> stage (copied from core3d.js by tools/build.mjs: edit core3d.js, not this block)
// Hangtag UI: the 3D stage, for the three controls drawn in three.js (the buckle toggle, the pull-tab tabs and the polybag
// toast). tools/build.mjs stamps it, after three.js itself, into those three files. The first one loaded builds it and the
// others share it: one WebGLRenderer for every 3D control on the page, drawing each scene in turn and copying the
// picture into that control's own canvas. Hangtag.stage() returns it, or null when the browser has no WebGL.
(() => {
const ht = window.Hangtag;
if (ht.stage) return;
const THREE = ht.THREE;
let stage;
ht.stage = () => (stage === undefined ? (stage = build()) : stage);

function build() {
  // The renderer draws into an OffscreenCanvas where there is one, and each picture is handed over with
  // transferToImageBitmap(), which waits for the frame to be finished. Copying straight from an on-page WebGL canvas
  // with drawImage can catch a frame half drawn on some GPUs: the transparent and frosted parts, drawn last, go missing.
  const off = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(2, 2) : null;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: off || undefined, alpha: true, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !off });
  } catch (e) { console.warn('Hangtag UI: no WebGL, so the 3D controls are drawn flat.', e); return null; }
  renderer.setPixelRatio(1);   // each control asks for its own size in real pixels
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.setClearColor(0x000000, 0);

  // The studio every 3D part reflects: a dark room with crisp white softboxes and strip tubes, prefiltered once. Clear
  // polyethylene gets photographic reflections from it, and dry frosted plastic soft shading.
  function studio() {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const s = new THREE.Scene();
    s.background = new THREE.Color(0x1e2024);
    s.add(new THREE.Mesh(new THREE.BoxGeometry(26, 18, 26), new THREE.MeshBasicMaterial({ color: 0x26282c, side: THREE.BackSide })));
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), new THREE.MeshBasicMaterial({ color: 0x85847e }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -6.5; s.add(floor);
    const panel = (w, h, pos, colour, k) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(k), side: THREE.DoubleSide }));
      m.position.set(...pos); m.lookAt(0, 0, 0); s.add(m);
    };
    panel(10.5, 5.5, [-2.5, 7.2, 4.5], 0xfffaf3, 3.2);   // the overhead softbox
    panel(4.2, 9.5, [-9.5, 3.2, 6.2], 0xf2f8ff, 5.6);    // a tall window on the left: the key highlight on the polybag
    panel(1.3, 11.0, [9.2, 1.5, 5.5], 0xffffff, 4.2);    // a narrow rim tube on the right
    panel(11.0, 1.4, [1.5, -5.0, 8.0], 0xfff6ee, 1.6);   // a low kicker strip that catches the lower edges
    const tex = pmrem.fromScene(s, 0.025).texture;
    pmrem.dispose();
    return tex;
  }
  const env = studio();

  // Every texture here is painted on a 2D canvas first. Those canvases are made with willReadFrequently, which keeps them
  // in ordinary memory: a GPU-backed canvas can be read for upload before its drawing has landed, and a normal map read
  // empty turns a whole material flat white.
  // a seeded noise texture, as a normal map: the bead-blasted, dry soft-touch finish on plastic and anodised metal
  function frosted() {
    const sz = 256, c = document.createElement('canvas'); c.width = c.height = sz;
    const g = c.getContext('2d', { willReadFrequently: true }), img = g.createImageData(sz, sz), d = img.data;
    let s = 1337; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < sz * sz; i++) {
      d[i * 4] = Math.round(((rnd() - 0.5) * 0.45 * 0.5 + 0.5) * 255);
      d[i * 4 + 1] = Math.round(((rnd() - 0.5) * 0.45 * 0.5 + 0.5) * 255);
      d[i * 4 + 2] = 255; d[i * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(5, 5);
    return tex;
  }
  // brushed stainless steel: one random grey per row, used as a bump map
  function brushed() {
    const sz = 256, c = document.createElement('canvas'); c.width = c.height = sz;
    const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#808080'; g.fillRect(0, 0, sz, sz);
    let s = 4242; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    for (let y = 0; y < sz; y++) { const v = Math.round(98 + rnd() * 68); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, y, sz, 1); }
    const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = 4;
    return tex;
  }
  const frostedNormal = frosted(), brushedMap = brushed();
  const steelMat = new THREE.MeshPhysicalMaterial({ color: 0xe3e7ec, metalness: 0.92, roughness: 0.2, bumpMap: brushedMap, bumpScale: 0.009, envMapIntensity: 1.75 });

  // a rounded rectangle traced onto a three.js Shape or Path
  function roundRect(path, x, y, w, h, r) {
    path.moveTo(x + r, y);
    path.lineTo(x + w - r, y); path.quadraticCurveTo(x + w, y, x + w, y + r);
    path.lineTo(x + w, y + h - r); path.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    path.lineTo(x + r, y + h); path.quadraticCurveTo(x, y + h, x, y + h - r);
    path.lineTo(x, y + r); path.quadraticCurveTo(x, y, x + r, y);
    path.closePath();
  }
  // a lit studio scene with a key light that casts soft shadows, a cool rim light and a shadow catcher behind
  function scene({ fov, cam, look = [0, 0, 0], key, keyBox, keyK = 2.2, keyColour = 0xfffaf4, blur = 16, radius = 5.5, rim, rimK = 1.15, ambient = 0.34, desk, near = 0.5, far = 500 }) {
    const s = new THREE.Scene(); s.environment = env;
    const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 40); camera.position.set(...cam); camera.lookAt(...look);
    const k = new THREE.DirectionalLight(keyColour, keyK); k.position.set(...key); k.castShadow = true;
    k.shadow.mapSize.set(1024, 1024);
    Object.assign(k.shadow.camera, { left: -keyBox[0], right: keyBox[0], top: keyBox[1], bottom: -keyBox[1], near, far });
    k.shadow.bias = -0.0005; k.shadow.blurSamples = blur; k.shadow.radius = radius;
    s.add(k);
    const r = new THREE.DirectionalLight(0xeef5ff, rimK); r.position.set(...rim); s.add(r);
    s.add(new THREE.AmbientLight(0xffffff, ambient));
    const deskMat = new THREE.ShadowMaterial({ opacity: desk[0] });
    const d = new THREE.Mesh(new THREE.PlaneGeometry(desk[1], desk[2]), deskMat); d.position.z = desk[3]; d.receiveShadow = true; s.add(d);
    return { scene: s, camera, key: k, rim: r, deskMat };
  }
  // Render a scene at w by h real pixels and copy the picture into a control's canvas. The renderer's own canvas only ever
  // grows, and each scene is drawn into its bottom-left corner: resizing it back and forth between controls of different
  // sizes, every frame, makes the frosted tags' transmission pass drop frames on some GPUs.
  let cw = 2, ch = 2;
  renderer.setScissorTest(true);
  function blit(target, w, h, s, camera) {
    if (target.width !== w || target.height !== h) { target.width = w; target.height = h; }
    if (w > cw || h > ch) { cw = Math.max(cw, w); ch = Math.max(ch, h); renderer.setSize(cw, ch, false); }
    renderer.setViewport(0, 0, w, h); renderer.setScissor(0, 0, w, h);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    renderer.render(s, camera);
    const c = target.getContext('2d'); c.clearRect(0, 0, w, h);
    if (off) { const bmp = off.transferToImageBitmap(); c.drawImage(bmp, 0, ch - h, w, h, 0, 0, w, h); bmp.close(); }
    else c.drawImage(renderer.domElement, 0, ch - h, w, h, 0, 0, w, h);
  }
  // a canvas as a texture in the sRGB colour space, for printed type and labels
  function print(canvas, anisotropy = 4) { const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = anisotropy; return t; }

  // While a new scene's shaders are being compiled, a frame drawn by any 3D control can come out with parts missing, and if
  // that control then stops moving, the bad frame would stay. So for 1.5 s after any scene is built, every 3D control
  // keeps drawing.
  let built = 0;
  const fresh = (o) => { built = performance.now(); return o; };
  const young = () => performance.now() - built < 1500;

  return { THREE, renderer, env, frostedNormal, brushedMap, steelMat, roundRect, scene, blit, print, fresh, young, scenes: {} };
}
})();
// <<< stage
window.Hangtag.addSounds(SOUNDS); component(window.Hangtag);
})();
