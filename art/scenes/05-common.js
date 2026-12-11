// Helpers shared by the scenes.
(function () {
'use strict';
const { region, sstep, fbm } = Paint;
Paint.kit = {
  poly: pts => c => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); },
  // paint a polygon given in px. sizes: [[w, len, gap, cover], ...] from broad to fine
  shape(pt, pts, color, dir, sizes, extra = {}) {
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), pad = 4;
    const m = region(Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad, Paint.kit.poly(pts));
    pt.layer({ mask: m, box: m.box, dir: typeof dir === 'number' ? () => dir : dir, color: typeof color === 'function' ? color : () => color,
      passes: sizes.map(([w, len, gap, cover = 1]) => ({ w, len, gap, cover, jl: .035, jh: .025, jl2: .045, jh2: .035, over: Math.max(.6, w * .1), wob: .22, ...extra })) });
  },
  // paint an ellipse, strokes following its outline
  blob(pt, cx, cy, rx, ry, color, sizes, extra = {}) {
    const m = region(cx - rx - 3, cy - ry - 3, cx + rx + 3, cy + ry + 3, c => { c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, 7); c.fill(); });
    pt.layer({ mask: m, box: m.box, dir: extra.dir || ((x, y) => Math.atan2((y - cy) / ry, (x - cx) / rx) + Math.PI / 2), color: typeof color === 'function' ? color : () => color,
      passes: sizes.map(([w, len, gap, cover = 1]) => ({ w, len, gap, cover, jl: .04, jh: .03, over: Math.max(.6, w * .15), wob: .3, ...extra })) });
  },
  // a cover function for paintings that stop short of their top and/or bottom edge and let the ground show
  ragged(W, H, S, seed, { top = false, bottom = true, depth = .07 } = {}) {
    const n = fbm(seed, 3), m = Math.max(46 * S, .042 * H);
    const yb = x => H - m - depth * H * n(x / (190 * S), 3.3), yt = x => m + depth * H * n(x / (170 * S), 8.8);
    const f = (x, y) => (bottom ? 1 - sstep(yb(x) - 40 * S, yb(x) + 2 * S, y) : 1) * (top ? sstep(yt(x) - 2 * S, yt(x) + 40 * S, y) : 1);
    f.yb = yb; f.yt = yt; return f;
  },
};
})();
