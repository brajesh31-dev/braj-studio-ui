/* Braj Studio integration of upstream MIT-licensed code by Justin Finkelman. Visual implementation from loud-ui at c73c05441e15af83542458f3d46ad6f6dfddc2f5. Audio data omitted. Original copyright and license in LICENSE-UPSTREAM.txt. */
/* Loud UI, Checkbox: <loud-checkbox>. The tick is a letter.
   One file, no dependencies, MIT. github.com/finktheartist/loud-ui
   Built by tools/build.mjs from src/. Edit that, not this file. */
(() => {
'use strict';
// the painted letters it uses, one entry per brush stroke
const ART = {"chip0":[["MCCCCCCCCCCCCCCCC",[-75,80,-80,79,-80,79,-84,70,-85,67,-90,57,-93,48,-97,40,-100,33,-100,32,-100,30,-66,-28,-64,-30,-63,-31,-51,-39,-36,-48,-21,-58,-4,-69,3,-73,10,-77,16,-80,17,-80,18,-80,32,-75,48,-68,65,-62,83,-55,88,-53,94,-51,99,-48,99,-48,100,-47,100,-43,98,-32,95,-13,89,25,89,27,89,28,83,34,73,42,65,49,51,60,43,66,35,73,28,79,28,79,27,80,-66,80,-75,80]],["MCCCLLCLLCCCCCCLLCC",[-54,63,-44,60,-28,56,-19,53,-8,50,-1,48,-1,47,0,46,7,37,15,27,30,9,47,2,57,-2,66,-6,68,-7,71,-8,80,-23,89,-42,89,-40,83,-43,54,-54,18,-68,17,-68,17,-68,13,-66,10,-64,-28,-40,-55,-24,-56,-23,-56,-23,-59,-17,-63,-11,-67,-4,-75,8,-80,17,-89,32,-84,43,-78,55,-74,65,-73,67,-73,69,-75,70,-54,63]]],"chip1":[["MCCCLLCLLCCCCCCC",[-51,93,-51,93,-59,84,-67,75,-75,65,-86,53,-90,48,-94,43,-98,38,-99,36,-100,34,-87,11,-64,-28,-54,-44,-49,-54,-43,-63,-24,-69,-2,-76,47,-91,54,-93,61,-95,62,-94,76,-75,83,-65,91,-54,94,-50,97,-46,100,-41,100,-39,100,-36,79,56,78,58,76,62,72,63,17,77,-49,94,-49,94,-51,93]],["MCCCLLCCLLCC",[-15,44,3,28,21,13,25,10,46,-6,83,-36,83,-37,83,-38,66,-61,58,-72,55,-76,33,-70,-3,-59,-31,-50,-32,-49,-33,-48,-70,15,-78,29,-81,33,-65,53,-56,63,-48,72,-47,72,-47,72,-32,59,-15,44]]],"chip2":[["MCCCLLCCCCCCLLCCCC",[-20,81,-29,77,-63,63,-73,58,-85,54,-85,54,-86,48,-87,46,-91,36,-94,26,-100,9,-99,7,-94,0,-61,-46,-56,-52,-53,-57,-50,-61,-50,-61,-50,-61,-42,-64,-32,-66,-8,-73,20,-80,28,-82,31,-83,34,-84,35,-84,36,-84,95,-46,99,-43,100,-41,100,-37,90,22,87,38,84,38,84,38,68,45,49,55,1,78,-11,84,-12,84,-13,84,-16,83,-20,81]],["MCLLLLCCCLLCCCLLCLLCLLC",[4,46,10,42,17,35,22,32,29,26,40,8,51,-11,69,-24,80,-31,88,-37,89,-37,90,-38,90,-38,86,-40,81,-43,48,-65,41,-70,34,-75,18,-70,-12,-62,-37,-55,-41,-55,-44,-54,-44,-54,-56,-37,-60,-32,-69,-19,-76,-9,-90,10,-89,13,-88,15,-85,23,-82,31,-77,46,-75,47,-72,49,-38,63,-31,66,-24,68,-15,61,-10,57,-1,50,4,46]]],"chip3":[["MCCCCCLLLLCCCCCC",[-71,62,-80,53,-98,32,-99,30,-101,27,-102,29,-70,-7,-54,-25,-41,-40,-40,-41,-40,-42,-39,-43,-38,-43,-35,-44,56,-65,66,-66,69,-67,85,-50,100,-34,100,-31,99,-29,97,-22,95,-14,92,-6,88,9,85,20,79,41,78,42,71,43,69,43,55,45,41,48,1,55,-65,66,-66,66,-66,66,-68,65,-71,62]],["MCCLLLLLLCLLCLLCCCCC",[-25,34,16,14,14,15,23,13,27,13,37,11,45,9,59,7,65,-7,72,-20,80,-25,88,-31,85,-34,84,-35,79,-41,74,-46,65,-54,60,-53,55,-53,46,-50,-10,-38,-31,-34,-34,-31,-35,-30,-47,-16,-60,-1,-74,14,-85,27,-85,28,-85,28,-81,34,-75,41,-65,52,-63,53,-62,53,-61,52,-44,44,-25,34]]],"re":[["MCCCCCLLCCCCCCCLLCCCCCCCCCCCCCLLCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCLLCCCCCCCCCCLLLLCCCCCCLLCCCCCCCCLLCLLCCCCCCCCCCLLCCCLLCCCLLCLLLLCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCLLCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC",[122,844,122,844,123,841,125,838,127,835,128,833,127,829,126,825,127,823,133,816,140,808,141,806,135,810,128,814,129,809,137,794,141,788,131,796,126,800,118,807,114,811,109,815,105,818,105,818,104,818,101,820,98,823,95,826,93,828,92,828,91,828,93,819,95,817,97,815,97,813,94,814,92,815,92,814,95,808,97,804,92,808,89,811,82,816,77,821,57,838,58,838,62,829,62,828,59,830,55,834,44,844,42,844,48,834,50,831,50,829,49,828,47,828,54,815,60,808,64,802,63,800,59,804,56,807,55,807,54,805,53,803,52,804,48,808,42,814,39,815,41,811,42,809,44,805,44,802,45,799,48,793,50,789,55,782,55,781,50,784,46,787,45,781,45,778,45,774,46,772,49,766,47,767,34,782,28,789,21,795,20,795,19,795,16,796,14,799,5,806,5,804,14,786,16,782,17,780,16,781,9,789,11,773,19,757,26,744,26,741,22,746,18,751,17,750,18,743,19,734,19,734,13,746,8,756,6,758,6,750,6,747,6,746,4,748,2,751,3,749,5,730,6,722,9,696,11,674,13,651,16,624,17,613,19,602,20,587,21,581,22,574,23,564,24,558,24,553,25,548,25,547,24,547,21,558,21,561,21,562,20,564,19,564,18,565,18,563,19,558,20,549,17,552,15,564,14,568,13,574,12,576,11,579,8,591,6,603,3,615,1,625,1,626,-1,627,1,610,5,596,6,589,8,576,10,567,12,549,13,547,20,503,23,486,26,470,27,468,28,462,35,423,36,413,37,409,38,399,39,391,40,384,41,378,40,379,39,380,28,426,22,452,18,470,16,474,16,463,16,459,16,450,15,442,15,432,15,425,18,415,22,398,26,376,29,358,31,349,33,337,35,329,42,294,54,219,53,215,53,214,51,223,48,235,46,247,44,257,44,257,43,257,43,251,44,243,44,236,45,228,45,225,45,215,53,155,56,145,57,143,59,133,60,123,61,106,66,83,68,81,68,80,68,83,68,87,65,111,64,127,63,146,63,159,61,175,60,183,59,191,58,200,58,203,58,209,59,205,68,152,71,138,74,121,75,114,76,108,78,97,79,90,80,76,84,61,86,62,87,62,88,66,89,71,90,84,92,87,93,79,95,68,97,73,97,89,97,105,100,94,101,88,102,82,104,81,105,80,106,75,107,70,108,65,109,60,110,59,111,57,112,51,113,46,114,41,115,36,116,35,116,34,118,31,119,27,121,19,123,19,123,27,123,30,124,33,125,33,126,34,126,39,125,44,125,53,125,54,127,51,129,48,129,56,130,63,131,59,134,51,140,37,142,37,142,37,143,42,143,49,142,59,142,61,144,61,146,60,146,63,146,76,146,93,147,93,152,71,154,64,157,56,159,54,161,50,162,54,163,57,163,56,165,49,167,40,169,37,169,43,169,49,171,45,175,32,177,26,179,20,180,20,181,21,182,18,183,15,186,4,189,4,189,15,189,20,189,23,190,22,193,8,194,21,191,42,190,47,193,42,197,35,198,36,197,46,196,56,200,49,201,44,204,42,205,42,206,42,209,39,211,36,215,30,218,28,219,32,219,33,220,32,220,30,223,25,232,10,233,10,233,10,233,14,233,18,232,25,232,26,234,24,237,21,237,26,235,37,233,43,234,45,235,46,236,47,237,50,236,55,235,63,241,53,244,47,247,42,248,42,249,41,251,39,252,37,254,32,257,32,257,36,258,40,267,30,273,22,276,19,276,21,277,23,278,22,281,16,284,12,288,7,290,4,295,0,294,6,293,10,293,14,292,16,291,19,294,16,296,14,296,21,295,24,294,29,294,30,293,32,293,33,295,32,298,31,298,31,295,43,294,46,295,45,297,41,299,38,301,36,302,36,303,36,305,34,306,32,307,30,310,28,311,28,312,28,314,28,314,27,314,25,326,10,327,11,327,11,326,13,326,16,325,18,324,24,323,28,322,37,319,50,314,62,309,72,303,95,304,97,305,98,304,103,303,108,299,122,293,144,292,152,292,157,288,172,284,187,280,202,274,225,271,236,244,352,243,356,250,335,257,312,254,332,236,411,222,471,217,500,207,568,206,575,206,575,218,569,248,554,299,520,382,459,432,423,464,394,499,355,507,346,508,345,503,352,500,356,497,361,495,363,494,365,490,370,486,375,481,380,478,385,478,386,479,387,475,391,471,395,462,404,455,412,462,405,465,403,467,401,468,402,469,403,459,413,448,424,420,451,428,445,477,402,516,367,537,344,569,298,574,292,577,288,577,289,577,290,569,305,563,314,556,325,556,326,556,326,557,326,560,322,564,317,568,312,572,308,572,308,573,309,563,327,555,337,549,345,571,323,623,270,633,260,642,251,643,251,644,250,654,241,666,230,695,204,708,193,711,191,716,187,716,190,710,198,706,203,705,205,707,205,711,203,710,205,703,212,699,216,698,218,699,217,707,211,701,221,685,240,681,245,678,248,680,247,687,241,683,249,671,265,668,269,668,269,676,262,681,258,690,250,696,245,720,224,720,224,708,240,704,245,700,251,699,254,698,256,695,259,694,261,693,262,689,268,685,273,679,282,683,279,686,277,689,275,691,273,696,269,707,262,708,262,710,262,695,281,670,309,661,318,662,319,673,310,683,302,687,300,687,302,687,303,689,302,690,300,700,289,712,282,703,292,697,300,699,300,707,294,716,286,729,278,730,279,730,279,728,283,724,287,720,292,719,294,721,293,727,290,724,294,706,317,697,328,695,331,700,328,702,327,703,326,703,325,703,325,704,324,705,325,706,325,708,324,711,322,720,314,720,317,712,330,705,341,705,342,711,337,715,333,715,333,714,336,711,340,712,341,715,338,717,337,720,336,721,336,722,336,725,334,728,332,734,327,735,328,731,334,727,341,726,342,723,349,722,353,719,359,716,362,711,369,711,369,719,365,723,363,726,361,727,362,728,363,720,375,711,385,706,390,703,395,702,396,702,397,698,403,694,408,684,420,683,424,691,416,694,413,697,411,697,412,698,412,704,405,712,396,726,379,732,374,725,385,723,389,721,395,721,398,720,402,717,408,713,414,705,425,705,426,712,420,721,412,728,409,722,416,721,417,720,419,719,421,696,462,590,558,491,627,439,663,424,673,436,661,440,658,434,662,424,669,413,676,401,684,397,687,393,690,390,692,390,692,390,693,393,691,397,689,407,683,406,685,395,692,366,714,212,809,207,809,207,809,202,811,198,814,188,820,185,820,190,814,192,812,193,810,193,809,192,808,192,807,193,807,194,806,195,805,195,804,195,803,192,805,189,807,186,809,183,811,182,811,181,811,174,816,167,822,159,828,152,833,151,833,148,833,148,830,151,826,155,822,142,830,136,836,129,842,122,846,122,844]]]};
// the sounds it uses, as mp3
const SOUNDS = {};
// \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Loud kit: what every control shares \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
// Painted lettering you can bend, drop and throw, a string that carries hits, and one stage to draw them on.
const TAU = Math.PI * 2,
  clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  lerp = (a, b, k) => a + (b - a) * k;
const out = (k) => 1 - (1 - k) ** 3,
  inn = (k) => k * k * k;
class Spring {
  constructor(x, k, d) {
    this.x = this.to = x;
    this.v = 0;
    this.k = k;
    this.d = d;
  }
  step(dt) {
    for (let n = Math.max(1, Math.ceil(dt * 240)), h = dt / n; n--;) {
      this.v += (this.k * (this.to - this.x) - this.d * this.v) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
  get still() {
    return Math.abs(this.to - this.x) < 0.002 && Math.abs(this.v) < 0.02;
  }
}
let seed = 7;
const rnd = (a = 0, b = 1) => {
  seed = (seed * 16807) % 2147483647;
  return a + (b - a) * (seed / 2147483647);
};
const DEF = {},
  T = {},
  knobs = (d) => {
    for (const k in d) {
      DEF[k] = d[k];
      T[k] = d[k].value;
    }
  };
knobs({
  word: { value: 1, min: 0.6, max: 1.6, step: 0.02, group: 'Word', label: 'Word size' },
  flat: { value: '#FFD900', group: 'Look', label: 'Second ink' },
  sound: { value: 0.8, min: 0, max: 1, step: 0.02, group: 'Sound', label: 'Sound' },
});
// One volume for the whole page, 0 to 1, set by the volume dial: Loud.vol = 0.4. It turns the word size, the sound, the shake and the debris of every control up or down.
// Not set means 0.7, the size everything is drawn for. At 0 the words are a third of the size, nothing shakes and nothing sounds.
const LV = (at0, at1) => {
  const v = window.Loud?.vol;
  return v === undefined ? 1 : v < 0.7 ? at0 + ((1 - at0) * v) / 0.7 : 1 + ((at1 - 1) * (v - 0.7)) / 0.3;
};
for (const [k, a, b] of [
  ['word', 0.32, 1.4],
  ['sound', 0, 1.5],
]) {
  let own = DEF[k].value;
  Object.defineProperty(T, k, {
    enumerable: true,
    get: () => own * LV(a, b),
    set: (v) => {
      own = v;
    },
  });
}
// The second ink, for the whole page: Loud.flat = '#ff5a36'.
{
  let own = DEF.flat.value;
  Object.defineProperty(T, 'flat', { enumerable: true, get: () => window.Loud?.flat || own, set: (v) => (own = v) });
}
const INK = '#0b0b0b',
  PAPER = '#ffffff',
  LINE = 3.2,
  FONT = '"Avenir Next","Nunito Sans",Inter,-apple-system,"Segoe UI",system-ui,sans-serif';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 art \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
const toPath = (curves, map) => {
  const p = new Path2D(),
    q = [0, 0],
    a = [0, 0],
    b = [0, 0];
  for (const [ops, n] of curves) {
    let i = 0;
    for (const o of ops) {
      if (o === 'C') {
        map(n[i], n[i + 1], a);
        map(n[i + 2], n[i + 3], b);
        map(n[i + 4], n[i + 5], q);
        p.bezierCurveTo(a[0], a[1], b[0], b[1], q[0], q[1]);
        i += 6;
      } else {
        map(n[i], n[i + 1], q);
        o === 'M' ? p.moveTo(q[0], q[1]) : p.lineTo(q[0], q[1]);
        i += 2;
      }
    }
    p.closePath();
  }
  return p;
};
// the painted dash cut into short pieces, so it can hold a wave
const fine = (curves, max) =>
  curves.map(([ops, n]) => {
    let o = 'M',
      out = [n[0], n[1]],
      i = 2,
      x = n[0],
      y = n[1];
    for (const op of ops.slice(1)) {
      const c = op === 'C',
        p = c ? [x, y, ...n.slice(i, i + 6)] : [x, y, n[i], n[i + 1]];
      i += c ? 6 : 2;
      const ex = p.at(-2),
        ey = p.at(-1),
        q = Math.max(1, Math.ceil(Math.abs(ex - x) / max));
      if (q === 1) {
        o += op;
        out.push(...p.slice(2));
      } else
        for (let s = 1; s <= q; s++) {
          const k = s / q,
            m = 1 - k;
          o += 'L';
          c
            ? out.push(
                m * m * m * p[0] + 3 * m * m * k * p[2] + 3 * m * k * k * p[4] + k * k * k * p[6],
                m * m * m * p[1] + 3 * m * m * k * p[3] + 3 * m * k * k * p[5] + k * k * k * p[7],
              )
            : out.push(lerp(x, ex, k), lerp(y, ey, k));
        }
      x = ex;
      y = ey;
    }
    return [o, out];
  });
const same = (x, y, o) => {
  o[0] = x;
  o[1] = y;
};
const reach = ([, n]) => {
  let r = 0;
  for (let i = 0; i < n.length; i += 2) r = Math.max(r, Math.hypot(n[i], n[i + 1]));
  return r;
};
const PIECE = {};
const bounds = (curves) => {
  let x0 = 1e9,
    y0 = 1e9,
    x1 = -1e9,
    y1 = -1e9;
  for (const [, n] of curves)
    for (let i = 0; i < n.length; i += 2) {
      x0 = Math.min(x0, n[i]);
      x1 = Math.max(x1, n[i]);
      y0 = Math.min(y0, n[i + 1]);
      y1 = Math.max(y1, n[i + 1]);
    }
  return { x0, y0, x1, y1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
};
for (const k in ART)
  if (!/Box$|^dash$/.test(k)) {
    PIECE[k] = { p: toPath(ART[k], same), ...bounds(ART[k]) };
    if (/^(chip|puff)/.test(k)) PIECE[k].face = toPath([ART[k].reduce((a, b) => (reach(b) > reach(a) ? b : a))], same);
  }
// the long-vowel dash cut down to a letter: ragged ends as painted, only the middle shortened
const bar = (len) => {
  const W = ART.dashBox[0],
    cl = 190,
    cr = 300;
  return (x, y, o) => {
    o[0] = x < cl ? x : x > W - cr ? len - (W - x) : cl + ((x - cl) / (W - cl - cr)) * (len - cl - cr);
    o[1] = y + 100;
  };
};
if (ART.dash) PIECE.bar = { p: toPath(ART.dash, bar(860)), x0: 0, y0: 0, x1: 860, y1: 200, cx: 430, cy: 100, w: 860, h: 200 };
// a letter is a list of strokes: [piece, dx, dy]
// the voicing marks are shared: two short strokes, or a ring
const dak = (x, y) => [
    ['go1', x - 559, y - 14],
    ['go2', x - 404, y - 28],
  ],
  ring = (x, y) => [['poO', x - 632, y + 16]];
const GLYPH = {
  do: ['do', 'da1', 'da2'],
  to: ['do'],
  n: ['n1', 'n2'],
  e: ['e1', 'o1'],
  ka: ['ka'],
  ga: ['ka', ...dak(690, -40)],
  chi: ['chi'],
  tu: ['tuA', 'tuB', 'tuC'],
  ta: ['ta'],
  go: ['go', 'go1', 'go2'],
  ko: ['go'],
  re: ['re'],
  po: ['po', 'poL', 'poR', 'poO'],
  sa: ['sa'],
  bar: ['bar'],
  shi: ['shA', 'shB', 'shC'],
  ji: ['shA', 'shB', 'shC', ...dak(760, -60)],
  ku: ['ku'],
  gu: ['ku', ...dak(3575, -128)],
  ru: ['ruL', 'ruR'],
  ra: ['raA', 'raB'],
  su: ['su'],
  zu: ['su', ...dak(3560, 1090)],
  hi: ['hi'],
  bi: ['hi', ...dak(800, 20)],
  yo: ['yo'],
  ya: ['ya'],
  yu: ['yu'],
  ha: ['haL', 'haR'],
  pa: ['haL', 'haR', ...ring(2380, 1190)],
  he: ['he'],
  pe: ['he', ...ring(3560, 1290)],
  ki: ['ki'],
  pi: ['hi', ...ring(850, -20)],
  ba: ['haL', 'haR', ...dak(2240, 1150)],
  ho: ['po', 'poL', 'poR'],
  bo: ['po', 'poL', 'poR', ...dak(635, -45)],
  ri: ['riL', 'riR'],
  wa: ['waL', 'waR'],
  so: ['soL', 'soR'],
  hu: ['hu'],
  bu: ['hu', ...dak(3265, 372)],
  0: ['d0'],
  1: ['d1'],
  2: ['d2'],
  3: ['d3'],
  4: ['d4'],
  5: ['d5'],
  6: ['d6'],
  7: ['d7'],
  8: ['d8'],
  9: ['d9'],
};
for (const g in GLYPH) {
  const l = GLYPH[g].map((q) => (Array.isArray(q) ? q : [q, 0, 0])).filter((q) => PIECE[q[0]]);
  if (!l.length) {
    delete GLYPH[g];
    continue;
  }
  const b = l.map(([k, dx, dy]) => ({ x0: PIECE[k].x0 + dx, x1: PIECE[k].x1 + dx, y0: PIECE[k].y0 + dy, y1: PIECE[k].y1 + dy })),
    x0 = Math.min(...b.map((q) => q.x0)),
    y0 = Math.min(...b.map((q) => q.y0));
  GLYPH[g] = {
    l: l.map(([k, dx, dy]) => [k, dx - x0, dy - y0]),
    w: Math.max(...b.map((q) => q.x1)) - x0,
    h: Math.max(...b.map((q) => q.y1)) - y0,
  };
}
// The eraser that eats the burst from the inside: a star of long uneven spikes, so what is left keeps pointed ends.
const HOLE = (() => {
  const p = new Path2D(),
    n = 46;
  for (let i = 0; i < n * 2; i++) {
    const a = ((i + rnd(-0.32, 0.32)) * Math.PI) / n,
      q = i & 1 ? rnd(0.5, 0.72) : rnd(0.84, 1.12);
    p.lineTo(Math.cos(a) * q, Math.sin(a) * q);
  }
  p.closePath();
  return p;
})();

// \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 one shared clock \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
// The first Loud file on a page makes window.Loud, the ones after it join in. Settings put there earlier are kept: window.Loud = { muted: true }.
if (!window.Loud?.tick)
  window.Loud = Object.assign(
    {
      paused: false,
      clock: 0,
      live: new Set(),
      raf: 0,
      last: 0,
      tick(ms) {
        Loud.raf = 0;
        const dt = Math.min(0.034, Loud.last ? (ms - Loud.last) / 1000 : 0.016);
        Loud.last = ms;
        if (!Loud.paused) Loud.advance(dt);
        if (Loud.live.size && !Loud.paused) Loud.raf = requestAnimationFrame(Loud.tick);
        else Loud.last = 0;
      },
      advance(dt) {
        Loud.clock += dt;
        for (const el of [...Loud.live]) if (!el._frame(dt)) Loud.live.delete(el);
      },
    },
    window.Loud,
  );
const Loud = window.Loud;
const go = (el) => {
  Loud.live.add(el);
  if (!Loud.raf && !Loud.paused) Loud.raf = requestAnimationFrame(Loud.tick);
};

// \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 sound: recorded hits \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
// one audio context for the page, however many controls are on it
let ac, master;
const bufs = (Loud.bufs ||= {}),
  loops = (Loud.loops ||= {});
Loud.heard = () =>
  Object.fromEntries(
    Object.entries(bufs)
      .filter(([, b]) => b)
      .map(([k, b]) => [k, +b.duration.toFixed(2)]),
  );
const wake = () => {
  if (ac) {
    if (ac.state !== 'running') ac.resume();
    return;
  }
  try {
    ac = Loud.ac ||= new (window.AudioContext || window.webkitAudioContext)();
  } catch {
    return;
  }
  if (!Loud.master) {
    const c = ac.createDynamicsCompressor();
    c.threshold.value = -8;
    c.ratio.value = 6;
    Loud.master = ac.createGain();
    Loud.master.connect(c).connect(ac.destination);
  }
  master = Loud.master;
  if (ac.state !== 'running') ac.resume();
  for (const k in SOUNDS) {
    if (k in bufs) continue;
    bufs[k] = null;
    const s = atob(SOUNDS[k]),
      u = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    ac.decodeAudioData(u.buffer).then(
      (b) => {
        bufs[k] = b;
      },
      () => {},
    );
  }
};
// any first touch on the page wakes the sound; phones only allow it once the finger lifts
for (const k of ['pointerdown', 'pointerup', 'click', 'keydown']) addEventListener(k, wake, true);
const play = (k, gain = 1, rate = 1) => {
  gain *= Loud.muted ? 0 : T.sound;
  if (gain < 0.004) return;
  window.__sfxlog?.push({ t: Loud.clock, k, gain, rate }); // for the tests: every sound asked for
  if (!ac || !bufs[k]) return;
  const s = ac.createBufferSource(),
    g = ac.createGain();
  s.buffer = bufs[k];
  s.playbackRate.value = rate;
  g.gain.value = gain;
  s.connect(g).connect(master);
  s.start();
};
// a 3 s loop held at a level; the recording repeats exactly, so the window can sit anywhere inside it
const hum = (k, gain, rate = 1) => {
  gain *= Loud.muted ? 0 : T.sound;
  if (!ac || !bufs[k]) return;
  let l = loops[k];
  if (!l) {
    if (gain < 0.004) return;
    l = loops[k] = { s: ac.createBufferSource(), g: ac.createGain() };
    l.s.buffer = bufs[k];
    l.s.loop = true;
    l.s.loopStart = 0.2;
    l.s.loopEnd = 3.2;
    l.g.gain.value = 0;
    l.s.connect(l.g).connect(master);
    l.s.start();
  }
  l.g.gain.setTargetAtTime(gain, ac.currentTime, 0.05);
  l.s.playbackRate.setTargetAtTime(rate, ac.currentTime, 0.08);
};

// \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 a string: hits travel along it \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
class Rope {
  constructor(x0, x1, n = 40, stiff = 2600, damp = 17, speed = 2300) {
    Object.assign(this, { x0, x1, n, stiff, damp, speed });
    this.y = new Float32Array(n);
    this.u = new Float32Array(n);
  }
  span(x0, x1) {
    this.x0 = x0;
    this.x1 = x1;
  }
  kick(x, v, w = 34) {
    if (calm.matches) return;
    v *= LV(0.25, 1.3);
    for (let i = 0; i < this.n; i++) {
      const d = (this.x0 + ((this.x1 - this.x0) * i) / (this.n - 1) - x) / w;
      this.u[i] += v * Math.exp(-d * d);
    }
  }
  step(dt) {
    const { y, u, n } = this;
    if (dt) {
      const q = Math.ceil(dt * 720),
        h = dt / q,
        c2 = (this.speed / ((this.x1 - this.x0) / (n - 1))) ** 2,
        cap = 0.8 / (h * h),
        c = Math.min(c2, cap);
      for (let s = 0; s < q; s++) {
        for (let i = 0; i < n; i++) {
          const l = y[i ? i - 1 : 1],
            r = y[i < n - 1 ? i + 1 : n - 2];
          u[i] += (c * (l + r - 2 * y[i]) - this.stiff * y[i] - this.damp * u[i]) * h;
        }
        for (let i = 0; i < n; i++) y[i] += u[i] * h;
      }
    }
    let e = 0;
    for (let i = 0; i < n; i++) e = Math.max(e, Math.abs(y[i]), Math.abs(u[i]) / 50);
    this.e = e;
    return e > 0.04;
  }
  at(x) {
    const f = clamp((x - this.x0) / (this.x1 - this.x0)) * (this.n - 1),
      i = Math.min(this.n - 2, f | 0),
      k = f - i,
      y = this.y,
      a = y[Math.max(0, i - 1)],
      b = y[i],
      c = y[i + 1],
      d = y[Math.min(this.n - 1, i + 2)];
    return b + 0.5 * k * (c - a + k * (2 * a - 5 * b + 4 * c - d + k * (3 * (b - c) + d - a)));
  }
}
// a rounded box whose top and bottom edges can move
const slab = (x, y, w, h, r, top = () => 0, bot = () => 0) => {
  const p = new Path2D(),
    pt = (px, py) => {
      const k = (py - y) / h;
      p.lineTo(px, py + lerp(top(px), bot(px), k));
    };
  r = Math.min(r, h / 2, w / 2);
  const arc = (cx, cy, a) => {
    for (let i = 0; i <= 8; i++) {
      const q = a + ((i / 8) * TAU) / 4;
      pt(cx + Math.cos(q) * r, cy + Math.sin(q) * r);
    }
  };
  arc(x + r, y + r, TAU / 2);
  for (let q = x + r + 5; q < x + w - r; q += 5) pt(q, y);
  arc(x + w - r, y + r, TAU * 0.75);
  arc(x + w - r, y + h - r, 0);
  for (let q = x + w - r - 5; q > x + r; q -= 5) pt(q, y + h);
  arc(x + r, y + h - r, TAU / 4);
  p.closePath();
  return p;
};
const box = (g, p, off = 4.4, lw = LINE) => {
  if (off > 0.2) {
    g.save();
    g.translate(off, off);
    g.fillStyle = g.strokeStyle = T.flat;
    g.lineWidth = lw;
    g.lineJoin = 'round';
    g.fill(p);
    g.stroke(p);
    g.restore();
  }
  g.fillStyle = PAPER;
  g.fill(p);
};
const edge = (g, p, lw = LINE) => {
  g.strokeStyle = INK;
  g.lineWidth = lw;
  g.lineJoin = 'round';
  g.stroke(p);
};

// \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 marks \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
// second ink first, then the white edge, then black, across every letter at once, so no letter's edge cuts into its neighbour
const letters = (g, list, off = 5.5) => {
  for (const pass of [0, 1, 2])
    for (const l of list) {
      const e = (l.e ?? 1) * clamp(l.s * 10.5, 0.36, 1) * (pass ? 1 : (l.y ?? 1));
      if (pass < 2 && e < 0.03) continue;
      const p = PIECE[l.k].p;
      g.save();
      if (!pass) g.translate(off * e, off * 0.9 * e);
      l.m(g);
      g.lineJoin = 'round';
      if (pass < 2) {
        g.fillStyle = g.strokeStyle = pass ? PAPER : T.flat;
        g.lineWidth = ((pass ? 6.5 : 5) * e) / l.s;
        g.stroke(p);
        g.fill(p);
      } else {
        g.fillStyle = INK;
        g.fill(p);
      }
      g.restore();
    }
};
const lens = (g, x0, y0, x1, y1, w) => {
  const nx = -(y1 - y0),
    ny = x1 - x0,
    l = Math.hypot(nx, ny) || 1,
    a = (nx / l) * w,
    b = (ny / l) * w,
    mx = lerp(x0, x1, 0.35),
    my = lerp(y0, y1, 0.35);
  g.beginPath();
  g.moveTo(x0, y0);
  g.quadraticCurveTo(mx + a, my + b, x1, y1);
  g.quadraticCurveTo(mx - a, my - b, x0, y0);
  g.fill();
};
// halftone on one fixed grid; how(x, y) gives 0..1
const dots = (g, x0, y0, x1, y1, how, S = 5.2, R0 = 2.5) => {
  g.fillStyle = '#b8b2ab';
  g.beginPath();
  for (let j = Math.floor(y0 / S); j < y1 / S; j++)
    for (let i = Math.floor(x0 / S); i < x1 / S; i++) {
      const x = (i + (j & 1) / 2) * S,
        y = j * S,
        r = R0 * how(x, y);
      if (r > 0.35) {
        g.moveTo(x + r, y);
        g.arc(x, y, r, 0, TAU);
      }
    }
  g.fill();
};
const MARK = {
  line(g, q, k) {
    g.fillStyle = INK;
    lens(g, q.x - q.dir * q.len * inn(k) * 0.4, q.y, q.x - q.dir * q.len * (0.35 + 0.65 * out(k)), q.y, q.w * (1 - k));
  },
  ticks(g, q, k) {
    const a = out(clamp(k * 1.5)),
      z = inn(clamp((k - 0.2) / 0.8));
    g.fillStyle = INK;
    for (const [an, len, w] of q.set || [
      [-2.62, 1, 5],
      [-2.32, 1.25, 5.5],
      [-2.0, 0.9, 4.5],
      [2.5, 0.8, 4.5],
      [2.2, 0.95, 5],
      [1.92, 0.7, 4],
    ]) {
      const L = q.len || q.r * 0.42,
        r0 = q.r * 1.02 + L * z * len,
        r1 = q.r * 1.02 + L * a * len,
        c = Math.cos(an),
        s = Math.sin(an);
      if (r1 - r0 < 1) continue;
      const ww = w * (1 - z) * (q.w || 1);
      g.beginPath();
      g.moveTo(q.x + c * r0, q.y + s * r0);
      g.lineTo(q.x + c * r1 - s * ww, q.y + s * r1 + c * ww);
      g.lineTo(q.x + c * r1 + s * ww, q.y + s * r1 - c * ww);
      g.fill();
    }
  },
  tone(g, q, k) {
    const amp = (1 - inn(k)) * clamp(q.t / 0.05);
    dots(
      g,
      q.x - q.r,
      q.y - q.r,
      q.x + q.r,
      q.y + q.r,
      (x, y) => amp * (1 - Math.hypot((x - q.x) * 0.8 + (y - q.y) * 0.55, ((y - q.y) * 0.8 - (x - q.x) * 0.3) * 1.35) / q.r),
    );
  },
  star(g, q, k) {
    const s = (q.s || 17) * out(clamp(k * 3)) * (1 - inn(clamp((k - 0.4) / 0.6)));
    if (s < 0.6) return;
    g.save();
    g.translate(typeof q.x === 'function' ? q.x() : q.x, q.y);
    g.rotate(0.35 * (1 - out(k)));
    g.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i * TAU) / 4 - TAU / 4;
      g.lineTo(Math.cos(a) * s, Math.sin(a) * s);
      g.quadraticCurveTo(Math.cos(a) * s * 0.12, Math.sin(a) * s * 0.12, Math.cos(a + TAU / 4) * s, Math.sin(a + TAU / 4) * s);
    }
    g.closePath();
    g.fillStyle = T.flat;
    g.fill();
    g.lineWidth = 2;
    g.lineJoin = 'miter';
    g.strokeStyle = INK;
    g.stroke();
    g.restore();
  },
  puff(g, q, k) {
    const P = PIECE['puff' + q.i],
      z = out(clamp(k * 3.2)) * (1 - inn(clamp((k - 0.5) / 0.5))),
      s = (q.s / 200) * z;
    if (s < 0.02) return;
    g.save();
    g.translate(q.x + q.vx * out(k) * 0.4, q.y + q.vy * out(k) * 0.4);
    g.scale(q.flip ? -s : s, s);
    g.fillStyle = PAPER;
    g.fill(P.face);
    g.fillStyle = INK;
    g.fill(P.p);
    g.restore();
  },
  // the two curved marks either side of something that just popped
  arcs(g, q, k) {
    const z = out(clamp(k * 1.6)),
      w = 5.5 * (1 - inn(clamp((k - 0.25) / 0.75)));
    if (w < 0.4) return;
    g.fillStyle = INK;
    for (const s of [-1, 1]) {
      const rx = q.rx * lerp(0.8, 1.12, z),
        ry = q.ry * lerp(0.8, 1.1, z),
        a = 0.85;
      g.beginPath();
      for (let i = 0; i <= 14; i++) {
        const f = lerp(-a, a, i / 14);
        g.lineTo(q.x + s * Math.cos(f) * rx, q.y + Math.sin(f) * ry);
      }
      for (let i = 14; i >= 0; i--) {
        const f = lerp(-a, a, i / 14),
          t = w * Math.cos(((f / a) * TAU) / 4);
        g.lineTo(q.x + s * Math.cos(f) * (rx - t), q.y + Math.sin(f) * (ry - t * 0.4));
      }
      g.fill();
    }
  },
  // a word thrown in passing: pops up, slides, shrinks
  word(g, q, k) {
    const z = (k < 0.16 ? lerp(1.7, 0.94, out(k / 0.16)) : 1) * (1 - inn(clamp((k - 0.62) / 0.38)));
    if (z < 0.03) return;
    const r = row(q.g, q.h, q.gap),
      list = [];
    for (const c of r)
      for (const [k2, dx, dy] of GLYPH[c.g].l)
        list.push({
          k: k2,
          s: c.s * z,
          m: (o) => {
            o.translate(q.x + q.vx * out(k), q.y);
            o.rotate(q.rot || 0);
            o.scale(z, z);
            o.translate(c.x - r.w / 2 - (GLYPH[c.g].w * c.s) / 2, -GLYPH[c.g].h * c.s);
            o.scale(c.s, c.s);
            o.translate(dx, dy);
          },
        });
    letters(g, list);
  },
};
// lay letters out on a line: centres, scales and total width
// lift is how far a letter floats off the line: the long dash sits half way up. ['ya', 0.7] is a letter at 0.7 of the size.
const LIFT = { bar: 0.42, he: 0.1, pe: 0.1 };
const row = (gs, h, gap = -0.03) => {
  let x = 0;
  const r = gs.map((g) => {
    const k = Array.isArray(g) ? g[1] : 1;
    if (k !== 1) g = g[0];
    const s = (h * k) / 1000,
      w = GLYPH[g].w * s,
      c = { g, s, h: h * k, w, x: x + w / 2, lift: (LIFT[g] || 0) * h };
    x += w + gap * h;
    return c;
  });
  r.w = x - gap * h;
  return r;
};
// one letter by its middle, for words that fly on their own path: adds its strokes to a list for letters()
const put = (list, g, x, y, h, o = {}) => {
  const G = GLYPH[g],
    s = h / 1000;
  for (const [k, dx, dy] of G.l)
    list.push({
      k,
      s: s * (o.z ?? 1),
      e: o.e,
      y: o.y,
      m: (c) => {
        c.translate(x, y);
        if (o.r) c.rotate(o.r);
        if (o.k) c.transform(1, 0, o.k, 1, 0, 0);
        c.scale(s * (o.sx ?? 1), s * (o.sy ?? 1));
        c.translate(dx - G.w / 2, dy - G.h / 2);
      },
    });
};

// ink spikes running ahead of a moving front
const spikes = (g, x, y0, y1, len, n = 6) => {
  g.fillStyle = INK;
  for (let i = 0; i < n; i++) {
    const y = lerp(y0, y1, (i + 0.5) / n),
      h = ((y1 - y0) / n) * 0.62;
    g.beginPath();
    g.moveTo(x - 1, y - h);
    g.lineTo(x + len * [1, 0.55, 0.85, 0.4, 0.95, 0.6][i % 6], y);
    g.lineTo(x - 1, y + h);
    g.fill();
  }
};

// \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 the stage every control stands on \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
const CSS0 = `:host{display:inline-block;position:relative;isolation:isolate;max-width:100%;color:${INK};font:700 17px/1.2 ${FONT};text-align:left;letter-spacing:normal;word-spacing:normal;text-transform:none;text-indent:0;white-space:normal;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}:host([hidden]){display:none}:host(:is([disabled],:disabled)){opacity:.4;pointer-events:none}*{box-sizing:border-box}canvas.st{position:absolute;pointer-events:none;z-index:0}button,input{font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;-webkit-tap-highlight-color:transparent}button{cursor:pointer;touch-action:manipulation}.t{position:relative;z-index:1;paint-order:stroke;-webkit-text-stroke:7px var(--loud-page,#FEF9F5)}:focus{outline:none}`;
class Stage extends HTMLElement {
  static formAssociated = true;
  bleed = [170, 230, 170, 200];
  constructor() {
    super();
    this.root = this.attachShadow({ mode: 'open', delegatesFocus: true });
    this.internals = this.attachInternals?.();
  }
  connectedCallback() {
    if (this.cv) return this._join(); // taken out of the page and put back
    this.root.innerHTML = `<style>${CSS0}${this.constructor.css || ''}</style><canvas class="st" aria-hidden="true"></canvas>${this.html()}`;
    this.cv = this.$('canvas');
    this.g = this.cv.getContext('2d');
    this.bv = document.createElement('canvas');
    this.b = this.bv.getContext('2d');
    this.fx = [];
    this.deb = [];
    this.st = [];
    this.stop = 0;
    this.shake = 0;
    this.lastBurst = -9;
    this.springs = [];
    this.setup();
    this.ro = new ResizeObserver(() => {
      this._size();
      go(this);
    });
    this.onwin = () => {
      this._size();
      go(this);
    };
    this._join();
  }
  _join() {
    this.ro.observe(this);
    addEventListener('resize', this.onwin);
    this._in?.();
    this._able();
    this._size();
    go(this);
  }
  disconnectedCallback() {
    Loud.live.delete(this);
    removeEventListener('resize', this.onwin);
    this.ro?.disconnect();
    this.cv && this._out?.();
  }
  $(s) {
    return this.root.querySelector(s);
  }
  attr(k, d) {
    return this.getAttribute(k) ?? d;
  }
  // the same, made safe to write into html()
  safe(k, d) {
    return esc(this.attr(k, d));
  }
  // the elements inside the tag, once they are there: a script in the head runs before the page's parser has reached them
  kids(f) {
    if (document.readyState !== 'loading' || this.children.length) f([...this.children]);
    else document.addEventListener('DOMContentLoaded', () => f([...this.children]), { once: true });
  }
  get disabled() {
    return this.hasAttribute('disabled');
  }
  set disabled(v) {
    this.toggleAttribute('disabled', !!v);
  }
  // called by the browser, also for a disabled <fieldset> round the control
  formDisabledCallback() {
    this._able();
  }
  _able() {
    if (!this.cv) return;
    const off = this.matches(':disabled') || this.disabled;
    for (const e of this.root.querySelectorAll('button,input')) e.disabled = off;
    for (const e of this.root.querySelectorAll('[role=spinbutton]')) {
      e.tabIndex = off ? -1 : 0;
      e.setAttribute('aria-disabled', off);
    }
  }
  // <button type="reset">: back to what the attributes say
  formResetCallback() {
    if (this.cv) this.start0?.();
  }
  html() {
    return '';
  }
  setup() {}
  origin() {
    return 0;
  }
  sized() {}
  step() {}
  paint() {}
  spring(...a) {
    const s = new Spring(...a);
    this.springs.push(s);
    return s;
  }
  // input and change bubble, like the browser's own. The rest stay on the element, so a form round it never mistakes one for its own submit or reset.
  emit(t, detail) {
    const o = { bubbles: /^(input|change)$/.test(t), composed: true };
    this.dispatchEvent(detail === undefined ? new Event(t, o) : new CustomEvent(t, { ...o, detail }));
  }
  _size() {
    const r = this.getBoundingClientRect(),
      vw = document.documentElement.clientWidth,
      [bl, bt, br, bb] = this.bleed;
    this.W = this.clientWidth || r.width;
    this.HH = this.clientHeight || r.height;
    this.bl = Math.round(clamp(r.left, 0, bl));
    this.br = Math.round(clamp(vw - r.right, 0, br));
    this.bt = bt;
    this.oy = this.origin();
    this.sized();
    const w = this.W + this.bl + this.br,
      h = bt + bb + this.HH,
      d = Math.min(3, devicePixelRatio || 1);
    this.cv.style.left = -this.bl + 'px'; // also when only its place on the page changed
    if (w === this.cw && h === this.ch && d === this.d) return;
    Object.assign(this, { cw: w, ch: h, d });
    for (const c of [this.cv, this.bv]) {
      c.width = Math.round(w * d);
      c.height = Math.round(h * d);
    }
    Object.assign(this.cv.style, { top: -bt + 'px', width: w + 'px', height: h + 'px' });
  }

  // letters that stand somewhere. t counts up to landing at 0; from = where they come from
  stand(g, x, base, h, o = {}) {
    const s = {
      g,
      x,
      base,
      s: h / 1000,
      t: -(o.delay || 0) - (o.dur || 0.075),
      dur: o.dur || 0.075,
      from: o.from || [0, -190],
      land: o.land,
      big: new Spring(1, 420, o.d || 19),
      sq: new Spring(1, 620, 17),
      e: 1,
      down: false,
      bend: o.bend,
      after: o.after,
      jit: rnd(0, 9),
      tilt: o.tilt || 0,
      size: o.size || 1,
      kick: o.kick ?? 0.62,
      ...o.is,
    };
    this.st.push(s);
    return s;
  }
  // the strokes of a standing letter, for drawing and for throwing
  strokes(s) {
    const G = GLYPH[s.g],
      k = clamp(1 + s.t / s.dur),
      far = 1 - k * k,
      side = Math.abs(s.from[0]) > Math.abs(s.from[1]),
      sy = s.down ? s.sq.x : side ? 0.8 : lerp(1.7, 1.3, k),
      sx = s.down ? 1 + (1 - s.sq.x) * 0.55 : side ? lerp(1.7, 1.25, k) : 0.74,
      z = s.big.x,
      tr = (this.tremble || 0) * LV(0, 1.7),
      t = Loud.clock,
      j = (p, a) => (Math.sin(t * 61 + p * 5.1) * 0.6 + Math.sin(t * 103 + p * 2.3) * 0.4) * tr * a;
    return G.l.map(([k2, dx, dy], i) => ({
      k: k2,
      s: s.s * z,
      e: s.e,
      y: s.y,
      m: (c) => {
        c.translate(
          s.x + s.from[0] * far + j(s.jit + i, 1.5),
          s.base + s.from[1] * far + (s.bend ? s.bend(s.x) : 0) + j(s.jit + i + 7, 1.5),
        );
        c.rotate(s.tilt);
        c.scale(sx * z, sy * z);
        c.translate((-G.w * s.s) / 2, -G.h * s.s);
        c.scale(s.s, s.s);
        c.translate(dx, dy);
      },
    }));
  }
  throw(s, vx, vy, w, o = {}) {
    this.st = this.st.filter((q) => q !== s);
    if (calm.matches || s.t < -s.dur * 0.6) return;
    const G = GLYPH[s.g],
      z = s.big.x;
    G.l.forEach(([k, dx, dy], i) => {
      const P = PIECE[k];
      this.deb.push({
        piece: k,
        x: s.x - (G.w * s.s * z) / 2 + (dx + P.cx) * s.s * z,
        y: s.base + (s.bend ? s.bend(s.x) : 0) - G.h * s.s * z + (dy + P.cy) * s.s * z,
        vx: vx + i * 26 - 13 * (G.l.length - 1),
        vy: vy - i * 46,
        r: s.tilt,
        w: w + (i ? rnd(-3, 3) : 0),
        s: s.s * z,
        t: 0,
        life: 0.8,
        ...o,
      });
    });
  }
  toss(g, x, base, h, vx, vy, w, o) {
    this.throw({ g, x, base, s: h / 1000, big: { x: 1 }, tilt: 0, t: 0, dur: 1 }, vx, vy, w, o);
  }
  mark(k, o) {
    if (!calm.matches) this.fx.push({ k, t: 0, life: 0.34, ...o });
  }
  puff(x, y, vx, vy, s) {
    s *= LV(0.5, 1.25);
    this.mark('puff', { x, y, vx, vy, s, i: Math.floor(rnd(0, 4.99)), flip: vx < 0, life: rnd(0.5, 0.68) });
  }
  chips(x, y, n = 7, power = 1, size = 1) {
    if (calm.matches) return;
    n = Math.round(n * LV(0, 1.5));
    size *= LV(0.6, 1.25);
    for (let i = 0; i < n; i++) {
      const a = -Math.PI * rnd(0.12, 0.92),
        v = rnd(330, 640) * power;
      this.deb.push({
        chip: i % 4,
        x: x + rnd(-8, 8),
        y: y + rnd(-10, 4),
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        r: rnd(0, TAU),
        w: rnd(-9, 9),
        s: rnd(12, 27) * size * lerp(0.7, 1, clamp(power)),
        t: 0,
        life: rnd(0.75, 1.05),
      });
    }
  }
  // one impact frame, at most one a second
  burst(x, y, size, hold = 0.075) {
    if (calm.matches) return false;
    const ok = Loud.clock - this.lastBurst > 1.1 && LV(0, 1) > 0.5;
    size *= LV(0.5, 1.2);
    if (!ok) {
      this.stop = 0.03;
      return false;
    }
    this.lastBurst = Loud.clock;
    this.stop = hold;
    this.shake = LV(0, 1.7);
    this.fx.push({ k: 'burst', t: 0, life: 0.62, x, y, S: size });
    return true;
  }

  _frame(dt) {
    const real = dt;
    if (this.stop > 0) {
      this.stop -= dt;
      dt = 0;
    }
    for (const s of this.springs) s.step(dt);
    for (const s of [...this.st]) {
      const was = s.t;
      s.t += dt;
      if (!s.down && s.t >= 0) {
        s.down = true;
        s.sq.x = calm.matches ? 1 : s.kick;
        if (s.size !== 1 && !calm.matches) s.big.x = s.size;
        s.land?.(s);
      }
      if (s.down) {
        s.sq.step(dt);
        s.big.step(dt);
        s.after?.(s, dt, was);
      }
    }
    const busy = this.step(dt, real);
    this.shake *= Math.exp(-real * 7.5);
    if (this.shake < 0.01) this.shake = 0;
    for (const f of this.fx) f.t += f.k === 'burst' ? real : dt;
    this.fx = this.fx.filter((f) => f.t < f.life);
    for (const p of this.deb) {
      p.t += dt;
      p.vy += (p.g ?? (p.piece ? 2300 : 1250)) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.r += p.w * dt;
    }
    this.deb = this.deb.filter((p) => p.t < p.life);
    this._paint();
    return !!(
      busy ||
      this.fx.length ||
      this.deb.length ||
      this.shake ||
      this.st.some((s) => !s.down || !s.sq.still || !s.big.still) ||
      this.springs.some((s) => !s.still)
    );
  }
  _paint() {
    const g = this.g,
      t = Loud.clock,
      sh = this.shake * 7;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.cv.width, this.cv.height);
    g.setTransform(
      this.d,
      0,
      0,
      this.d,
      (this.bl + Math.sin(t * 91) * sh) * this.d,
      (this.bt + this.oy + Math.cos(t * 77) * sh) * this.d,
    );
    g.lineCap = g.lineJoin = 'round';
    this.boom = null;
    for (const q of this.fx)
      if (q.k === 'burst') {
        this.boom = q;
        this._burst(q);
      }
    this.marks('tone');
    this.paint(g);
  }
  marks(...ks) {
    for (const q of this.fx) if (ks.includes(q.k) && q.t > 0) MARK[q.k](this.g, q, q.t / q.life);
  }
  standing(list = this.st) {
    const l = [];
    for (const s of list) if (s.t > -s.dur * 0.85) l.push(...this.strokes(s));
    if (l.length) letters(this.g, l);
  }
  // a thrown piece shrinks away before it meets the end of the canvas, so it is never cut in a straight line.
  // Where the canvas ends because the window does, there is nothing to hide.
  _room(p) {
    const [bl, , br] = this.bleed,
      P = p.piece ? PIECE[p.piece] : null,
      R = P ? Math.hypot(P.w, P.h) * 0.5 * p.s : (p.s || 10) * 0.7;
    const far = Math.min(
      this.bl < bl ? 1e9 : p.x + this.bl,
      this.br < br ? 1e9 : this.W + this.br - p.x,
      p.vy > 0 ? 1e9 : p.y + this.bt + this.oy,
      this.ch - this.bt - this.oy - p.y,
    );
    return clamp(far / (R + 34));
  }
  loose() {
    const g = this.g;
    for (const p of this.deb) {
      const k = p.t / p.life,
        z = (1 - inn(clamp((k - 0.55) / 0.45))) * (p.pop ? lerp(0.3, 1, out(clamp(p.t / 0.07))) : 1) * this._room(p);
      if (z < 0.02 || p.t < 0) continue;
      if (p.piece) {
        const P = PIECE[p.piece],
          L = P.h * p.s;
        if (p.vy > 260 && z > 0.3 && L > 16) {
          g.fillStyle = INK;
          for (const q of [-0.3, 0, 0.3])
            lens(
              g,
              p.x + q * P.w * p.s * 0.8,
              p.y - L * 0.62 - 14,
              p.x + q * P.w * p.s * 0.8,
              p.y - L * 0.62 - 14 - p.vy * 0.085 * (1 - Math.abs(q)) * clamp(L / 60, 0.4, 1),
              2.4,
            );
        }
        letters(g, [
          {
            k: p.piece,
            s: p.s * z,
            e: p.e,
            m: (c) => {
              c.translate(p.x, p.y);
              c.rotate(p.r);
              c.scale(p.s * z, p.s * z);
              c.translate(-P.cx, -P.cy);
            },
          },
        ]);
      } else if (p.chip !== undefined) {
        const P = PIECE['chip' + p.chip],
          s = (p.s / 200) * z;
        g.save();
        g.translate(p.x, p.y);
        g.rotate(p.r);
        g.scale(s, s);
        g.lineWidth = 5 / s;
        g.strokeStyle = PAPER;
        g.stroke(P.face);
        g.fillStyle = PAPER;
        g.fill(P.face);
        g.fillStyle = INK;
        g.fill(P.p);
        g.restore();
      }
    }
  }
  _burst(q) {
    const b = this.b,
      g = this.g,
      d = this.d,
      S = q.S;
    b.setTransform(1, 0, 0, 1, 0, 0);
    b.clearRect(0, 0, this.bv.width, this.bv.height);
    b.setTransform(d, 0, 0, d, (this.bl + q.x) * d, (this.bt + this.oy + q.y) * d);
    const first = q.t < 0.05,
      k = clamp((q.t - 0.17) / (q.life - 0.17)),
      z = S * (first ? 0.84 : lerp(1, 1.16, out(clamp((q.t - 0.05) / 0.4))));
    b.save();
    b.scale(z, first ? -z : z);
    b.fillStyle = first ? INK : T.flat;
    b.fill(PIECE.burstY.p);
    b.fillStyle = first ? T.flat : INK;
    b.fill(PIECE.burstK.p);
    b.restore();
    if (k > 0) {
      const h = lerp(6, S * 860, k ** 1.55);
      b.globalCompositeOperation = 'destination-out';
      b.save();
      b.rotate(0.12);
      b.translate(-h * 0.2, 0);
      b.scale(h, h * 0.5);
      b.fill(HOLE);
      b.restore();
      b.globalCompositeOperation = 'source-over';
    }
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(this.bv, 0, 0);
    g.restore();
  }
}
// the thin word for silence, written left to right between x0 and x0 + w, centred on y
const hush = (g, x0, w, y, S, k, z = 1) => {
  g.save();
  g.fillStyle = INK;
  g.beginPath();
  g.rect(x0 - 330 * S, y - 420 * S, (w + 660 * S) * k * z, 840 * S);
  g.clip();
  ['qs', 'qu', 'qn'].forEach((n, i) => {
    g.save();
    g.translate(x0 + (w * i) / 2, y);
    g.scale(S, S);
    g.fill(PIECE[n].p);
    g.restore();
  });
  g.restore();
};
const define = (tag, cls) => {
  if (!customElements.get(tag)) customElements.define(tag, cls);
};

// uses: art=re,chip snd=switch,don,drop
// \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 loud-checkbox \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
// The tick is the letter \u30ec. In Japanese a check mark is called \u30ec\u70b9, "the re mark". It drops in and dents the box.
knobs({
  slam: { value: 3, min: 1, max: 5, step: 0.1, group: 'Word', label: 'Size when it falls' },
  squash: { value: 1, min: 0, max: 2, step: 0.05, group: 'Motion', label: 'Box squash' },
});
const B = 34;
class LoudCheckbox extends Stage {
  static observedAttributes = ['checked'];
  bleed = [130, 190, 130, 180];
  static css = `button{display:flex;align-items:center;padding:4px 0 4px ${B + 16}px;min-height:44px;text-align:left}button:focus-visible{outline:3px solid ${INK};outline-offset:6px;border-radius:10px}`;
  html() {
    return `<button type="button" role="checkbox" aria-checked="false"><span class="t"><slot>Remember me</slot></span></button>`;
  }
  setup() {
    this.btn = this.$('button');
    this.txt = this.$('.t');
    this.on = this.hasAttribute('checked');
    this.sq = this.spring(1, 560, 14);
    this.hop = this.spring(0, 520, 15);
    this.dot = this.spring(this.on ? 1 : 0, 120, 20);
    this.press = this.spring(0, 800, 34);
    this.btn.addEventListener('pointerdown', () => {
      wake();
      this.press.to = 2.4;
      go(this);
    });
    for (const k of ['pointerup', 'pointerleave', 'pointercancel'])
      this.btn.addEventListener(k, () => {
        this.press.to = 0;
        go(this);
      });
    this.btn.addEventListener('click', () => {
      wake();
      this.toggle(!this.on);
      this.emit('input');
      this.emit('change');
    });
    if (this.on) this._re(true);
    this._aria();
  }
  start0() {
    this.toggle(this.hasAttribute('checked'));
  }
  get checked() {
    return this.on;
  }
  set checked(v) {
    this.toggle(!!v);
  }
  attributeChangedCallback(k, a, v) {
    if (this.cv) this.toggle(v !== null);
  }
  _aria() {
    this.btn.setAttribute('aria-checked', this.on);
    this.internals?.setFormValue?.(this.on ? this.attr('value', 'on') : null);
  }
  sized() {
    this.Y = (this.HH - B) / 2;
  }
  toggle(v) {
    if (v === this.on) return;
    this.on = v;
    this._aria();
    if (v) this._re();
    else {
      for (const s of [...this.st]) this.throw(s, 95, -390, 6.5, { life: 0.78 });
      this.dot.to = 0;
      this.sq.v += 5 * T.squash;
      play('drop', 0.42, 1.2);
    }
    go(this);
  }
  _re(still) {
    const h = 38;
    this.sized();
    const s = this.stand('re', B / 2 + 5.5, 0, h, {
      tilt: -0.13,
      from: [70, -190],
      dur: 0.085,
      d: 24,
      size: T.slam * 0.62,
      kick: 0.7,
      bend: () => this.Y + B - 5 + this.hop.x * 0.4,
      land: () => {
        this.sq.x = calm.matches ? 1 : lerp(1, 0.66, T.squash);
        this.sq.v = 0;
        this.dot.to = 1;
        this.hop.v = calm.matches ? 0 : -150;
        play('switch', 0.5, 1.28);
        play('don', 0.4, 1.34);
        this.mark('ticks', {
          x: B / 2,
          y: this.Y + B / 2,
          r: B * 0.86,
          len: 15,
          w: 0.85,
          set: [
            [-2.05, 0.9, 5],
            [-2.4, 1.2, 5.5],
            [-2.75, 0.9, 5],
            [2.5, 0.7, 4],
            [2.15, 0.8, 4],
          ],
        });
        this.chips(B / 2, this.Y, 3, 0.5, 0.45);
      },
      after: (s) => {
        const k = clamp((s.big.x - 1) / 0.5);
        s.e = lerp(0.95, 1, k);
        s.y = k;
      },
    });
    if (still) {
      s.t = 0;
      s.down = true;
      s.y = 0;
    }
  }
  paint(g) {
    const y = this.sq.x,
      w = 1 + (1 - y) * 0.6,
      pr = this.press.x;
    g.save();
    g.translate(B / 2 + pr, this.Y + B + pr);
    g.scale(w, y);
    g.translate(-B / 2, -B);
    const p = slab(0, 0, B, B, 8.5);
    box(g, p, 4.2 - pr);
    if (this.dot.x > 0.03) {
      g.save();
      g.clip(p);
      dots(g, 0, 0, B, B, (a, b) => this.dot.x * 1.05 * ((a + b) / (B * 2) - 0.42));
      g.restore();
    }
    edge(g, p);
    g.restore();
    this.txt.style.transform = Math.abs(this.hop.x) > 0.05 ? `translateY(${this.hop.x.toFixed(2)}px)` : '';
    this.standing();
    this.loose();
    this.marks('ticks');
  }
}
define('loud-checkbox', LoudCheckbox);
})();
