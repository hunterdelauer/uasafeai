// Small painted pieces the page uses as furniture: single brush strokes behind buttons, and
// dry-brush rules in place of hairlines.
(function () {
'use strict';
const { Painter, rng, mix, fbm, raster } = Paint;

function stroke(colour, colour2, seed, scale) {
  const S = scale, W = Math.round(640 * S), H = Math.round(150 * S), pt = new Painter(W, H, { seed, S }), n = fbm(seed, 3);
  const top = x => (22 + 14 * n(x / (130 * S), 1)) * S, bot = x => H - (22 + 14 * n(x / (130 * S), 6)) * S;
  const m = raster(W, H, c => { c.beginPath(); c.moveTo(16 * S, top(16 * S)); for (let x = 16 * S; x <= W - 16 * S; x += 6) c.lineTo(x, top(x)); for (let x = W - 16 * S; x >= 16 * S; x -= 6) c.lineTo(x, bot(x)); c.closePath(); c.fill(); });
  pt.layer({ mask: m, dir: (x, y) => (n(x / (300 * S), y / (60 * S)) - .5) * .12, color: (x, y, v, q) => mix(colour, colour2, n(x / (200 * S), y / (16 * S)) * .7 + q * .3),
    passes: [{ w: 46 * S, len: 520 * S, gap: 15 * S, jl: .03, jh: .02, over: 10 * S, wob: .04, rag: 1.4 }, { w: 20 * S, len: 300 * S, gap: 9 * S, cover: .6, jl: .05, jh: .03, over: 8 * S, wob: .04, dry: .2, rag: 1.4 }] });
  return pt.finish({ relief: .008, grain: 3 })[0];
}
function rule(colour, colour2, seed, scale) {
  const S = scale, W = Math.round(1500 * S), H = Math.round(26 * S), pt = new Painter(W, H, { seed, S }), R = rng(seed);
  // Continuous core stroke first so there are never hollow splits down the middle, then overlapping
  // hand-pulled strokes for natural brush thickness variation and tapered ends.
  pt.mark(W / 2, H / 2, 0, W - 36 * S, 4.4 * S, mix(colour, colour2, .35), { wob: .002, dry: 0, rag: .35, taper: .3, trim: .03, fine: 1.2, alpha: .92 });
  for (let x = 16 * S; x < W - 60 * S;) {
    const l = Math.min((380 + R() * 400) * S, W - 16 * S - x);
    pt.mark(x + l / 2, H / 2 + (R() - .5) * .9 * S, (R() - .5) * .0025, l, (4.4 + R() * 2) * S, mix(colour, colour2, R()), { wob: 0, dry: 0, rag: .45, taper: .35, trim: .04, fine: 1.2 });
    x += l * (.45 + R() * .15);
  }
  return pt.finish({ relief: .005, grain: 0 })[0];
}

Scenes['brush'] = async ({ scale }) => [
  { file: 'stroke-teal.webp', canvas: stroke('#5FC4AF', '#7FD6C3', 3, scale), q: .8 },
  { file: 'stroke-navy.webp', canvas: stroke('#17233F', '#24386A', 4, scale), q: .8 },
  { file: 'stroke-cream.webp', canvas: stroke('#F3F2EA', '#E2E6D6', 5, scale), q: .8 },
  { file: 'rule-navy.webp', canvas: rule('#17233F', '#2D4270', 6, scale), q: .8 },
  { file: 'rule-cream.webp', canvas: rule('#F3F2EA', '#BFE6DA', 7, scale), q: .8 },
];
})();
