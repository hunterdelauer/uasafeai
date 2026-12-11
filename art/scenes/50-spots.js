// Three small pictures for "What we do": the keeper's cottage with its lights on (general
// meetings), a book open beside a lantern (the reading group), and two boats keeping company
// (one-on-one guidance). Each is ragged all the way round, like a study on a scrap of paper.
(function () {
'use strict';
const { Painter, rng, clamp, lerp, sstep, mix, ramp, fbm, cells, kit, PAPER } = Paint;

function start(seed, scale) {
  const S = scale, W = Math.round(760 * S), H = Math.round(520 * S), pt = new Painter(W, H, { seed, ground: PAPER, S }), R = rng(seed + 9), n = fbm(seed, 3);
  const cover = (x, y) => { const dx = (x - W / 2) / (W / 2 - 44 * S), dy = (y - H / 2) / (H / 2 - 42 * S); return 1 - sstep(.76, .91, Math.pow(Math.pow(Math.abs(dx), 5) + Math.pow(Math.abs(dy), 5), .2) + (n(x / (80 * S), y / (80 * S)) - .5) * .18); };
  return { S, W, H, pt, R, cover, n1: fbm(seed + 1, 4), n2: fbm(seed + 2, 4) };
}
const skyRamp = ramp([[0, '#152150'], [.3, '#1F3F78'], [.52, '#2F6C8C'], [.7, '#69AAA0'], [.83, '#C9D7A6'], [.92, '#F6D898'], [1, '#F1AB7C']]);
const skyCool = ramp([[0, '#121C48'], [.4, '#1D3D6E'], [.7, '#2C6480'], [1, '#6F9E98']]);
function sky(k, hz, glowX, extra) {
  const { S, W, pt, cover, n1, n2 } = k, g = x => Math.exp(-(((x - glowX) / (.42 * W)) ** 2));
  const colr = (x, y) => { const t = clamp(y / hz), c = mix(skyCool(t), skyRamp(t), clamp(g(x) * (.25 + .85 * t))); return extra ? extra(x, y, c) : c; };
  const flow = (x, y) => -.1 + (n2(x / (700 * S), y / (400 * S)) - .5) * .8;
  pt.layer({ mask: (x, y) => y < hz + 5 * S ? 1 : 0, color: colr, dir: flow, passes: [
    { w: 50 * S, len: 220 * S, gap: 22 * S, cover, jl: .035, jh: .05, hk: .6, jl2: .04, jh2: .09, over: 4 * S },
    { w: 22 * S, len: 72 * S, gap: 10.5 * S, cover: (x, y) => .92 * cover(x, y), jl: .045, jh: .07, hk: .7, jl2: .05, jh2: .13, over: 6 * S, dir: (x, y) => flow(x, y) + (n1(x / (110 * S), y / (110 * S)) - .5) * 2.6 },
    { w: 10 * S, len: 38 * S, gap: 6 * S, cover: (x, y) => .55 * cover(x, y), jl: .05, jh: .08, hk: .8, jl2: .06, jh2: .14, over: 3 * S, dry: .1, dir: (x, y) => flow(x, y) + (n2(x / (70 * S) + 40, y / (70 * S)) - .5) * 3.4 },
  ] });
  // a few bars of cloud, lit underneath
  for (let i = 0; i < 5; i++) {
    const cx = k.R() * W, cy = hz * (.5 + k.R() * .36), len = (110 + k.R() * 200) * S;
    for (let j = 0; j < 14; j++) { const oy = (k.R() - .5) * 20 * S, x = cx + (k.R() - .5) * len, y = cy + oy; if (cover(x, y) < .9) continue;
      pt.mark(x, y, (k.R() - .5) * .1, (50 + k.R() * 70) * S, (7 + k.R() * 7) * S, oy > 2 * S ? mix(mix('#EFA27C', '#FBE0A8', k.R()), '#5D749E', 1 - clamp(g(x) * 1.2)) : mix('#2F4178', '#5D749E', k.R()), { dry: .12 }); }
  }
  for (let i = 0; i < 26; i++) { const x = k.R() * W, y = k.R() ** 1.6 * hz * .5; if (cover(x, y) > .98) pt.dot(x, y, (1 + k.R() * 1.6) * S, mix(colr(x, y), '#FBF4D8', .5 + k.R() * .4), 22); }
  return { colr, g };
}
function sea(k, hz, glowX, g) {
  const { S, W, H, pt, cover, n1, n2 } = k, depth = y => clamp((y - hz) / (H - hz));
  const seaR = ramp([[0, '#92BDAB'], [.05, '#5C9C9E'], [.18, '#2F7189'], [.45, '#1F527A'], [1, '#152F5A']]);
  const wave = (x, y) => { const d = depth(y); return n2(x / ((150 + 380 * d) * S), y / ((5 + 22 * d) * S)); };
  const colr = (x, y) => { const d = depth(y), wv = wave(x, y); let c = mix(seaR(d), mix('#F4CB93', '#EFA880', d * 3), clamp(g(x) * 1.2) * (1 - sstep(0, .3, d)) * .8); c = mix(c, '#0F2550', sstep(.5, .25, wv) * .45); return mix(c, '#74BDB2', sstep(.6, .85, wv) * .4 * (1 - d * .5)); };
  const size = (x, y) => .34 + 1.3 * depth(y), dir = (x, y) => (n1(x / (200 * S), y / (50 * S)) - .5) * .2, m = (x, y) => y >= hz ? 1 : 0;
  pt.layer({ mask: m, color: colr, dir, box: [0, hz, W, H], passes: [
    { w: 28 * S, len: 180 * S, gap: 14 * S, size, cover, jl: .05, jh: .04, over: 0, wob: .1 },
    { w: 12 * S, len: 96 * S, gap: 7 * S, size, cover: (x, y) => .9 * cover(x, y), jl: .07, jh: .05, over: 0, wob: .12 },
    { w: 6 * S, len: 50 * S, gap: 5 * S, size, cover: (x, y) => .5 * cover(x, y), jl: .08, jh: .06, over: 0, wob: .12, dry: .2 } ] });
  pt.layer({ mask: m, dir, box: [0, hz, W, H], color: (x, y, v, q, q2) => mix(mix('#FDEBB8', '#F6B487', q), '#BFE3D0', q2 > .8 ? .7 : 0),
    passes: [{ w: 5.5 * S, len: 38 * S, gap: 5 * S, size: (x, y) => .3 + 1.2 * depth(y), over: 0, wob: .08, jl: .04, dry: .12, lift: 14,
      cover: (x, y) => { const d = depth(y); return cover(x, y) * Math.exp(-(((x - glowX) / ((50 + 220 * d) * S)) ** 2)) * (.85 - .6 * d) * sstep(.36, .66, wave(x, y) + .1); } }] });
  return colr;
}
// a far lighthouse with its lamp lit
function farLight(k, x, yb, s, lit = true) {
  const { pt } = k, P = pts => pts.map(([a, b]) => [x + a * s, yb - b * s]);
  kit.shape(pt, P([[-13, -2], [13, -2], [8, 86], [-8, 86]]), (px, py) => mix('#F6E7CC', '#8E9DBE', sstep(x - 6 * s, x + 9 * s, px)), Math.PI / 2, [[6 * s, 26 * s, 3.4 * s], [3.4 * s, 16 * s, 2.4 * s, .8]]);
  for (const c0 of [14, 38, 62]) kit.shape(pt, P([[-12 + c0 * .05, c0 - 5 - 4], [12 - c0 * .05, c0 - 5 + 4], [12 - c0 * .05, c0 + 5 + 4], [-12 + c0 * .05, c0 + 5 - 4]]), '#1F2B58', -.31, [[4 * s, 16 * s, 2.6 * s]]);
  kit.shape(pt, P([[-11, 86], [11, 86], [11, 90], [-11, 90]]), '#1B2548', 0, [[3 * s, 16 * s, 2.2 * s]]);
  kit.shape(pt, P([[-6, 90], [6, 90], [6, 102], [-6, 102]]), lit ? '#FFF8D8' : '#CFE6DD', Math.PI / 2, [[4 * s, 10 * s, 2.4 * s]], { lift: 20 });
  kit.shape(pt, P([[-8, 102], [8, 102], [0, 113]]), '#1B2548', Math.PI / 2, [[3.4 * s, 10 * s, 2.2 * s]]);
}
function tufts(k, x, y, hgt, n, flowers = .2) {
  const { pt, R, S } = k;
  for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (R() - .5) * 1.1, l = hgt * (.45 + R() * .75), q = R(), cx = x + (R() - .5) * hgt * .6 + Math.cos(a) * l / 2, cy = y + Math.sin(a) * l / 2;
    pt.mark(cx, cy, a, l, (2 + R() * 2.4) * S, q > .82 ? mix('#A9BC86', '#E3CF94', R()) : mix('#1C3E47', '#5F8C68', q), { bend: (R() - .5) * 1.2, taper: .7, rag: .5 });
    if (R() < flowers) pt.dot(cx + Math.cos(a) * l / 2, cy + Math.sin(a) * l / 2, (1.6 + R() * 1.4) * S, mix('#FFF4D6', '#F7D48A', R()), 26); }
}
function boat(k, bx, by, s, seaCol) {
  const { pt, R } = k, lean = .05;
  for (let i = 0; i < 9; i++) { const ry = by + (10 + i * 5.5 + R() * 4) * s; if (ry > k.H - 18 * k.S) continue; pt.mark(bx + (R() - .5) * 26 * s, ry, (R() - .5) * .1, (26 - i * 1.6 + R() * 10) * s, (2.6 + R() * 2) * s, mix(seaCol(bx, by + 30 * s), '#F1D9A8', .6 - i * .05), { dry: .2 }); }
  for (let i = 0; i < 6; i++) pt.mark(bx - (34 + i * 13 + R() * 8) * s, by + (5 + R() * 5) * s, (R() - .5) * .08, (18 + R() * 16) * s, (1.6 + R()) * s, mix('#DCE9CF', '#9FD3C4', R()), { dry: .25 });
  for (const [pts, lit] of [[[[2, -5], [2, -52], [24, -5]], 1], [[[-2, -7], [-2, -44], [-19, -7]], .5]])
    kit.shape(pt, pts.map(([x, y]) => [bx + (x + y * lean) * s, by + y * s]), (x, y, v, q) => mix(mix('#D9CDBA', '#FBEFD0', lit), '#F6C592', q * .5 * lit), Math.PI / 2 + lean + .1, [[5 * s, 22 * s, 3.2 * s], [3 * s, 14 * s, 2.2 * s, .8], [1.8 * s, 9 * s, 1.6 * s, .5]]);
  pt.mark(bx + lean * -26 * s, by - 27 * s, Math.PI / 2 + lean, 52 * s, 1.6 * s, '#2A2F4E', { wob: 0, rag: 0, trim: 0 });
  for (let i = 0; i < 3; i++) pt.mark(bx + (R() - .5) * 3 * s, by + (1.5 + i * 2.6) * s, .02, (46 - i * 7) * s, 3.4 * s, mix('#1A2244', '#3A3552', i / 3), { wob: .03, rag: .3 });
  pt.dot(bx + 22 * s, by - 3 * s, 1.9 * s, '#FFE9B8', 30);
}

// ---------- general meetings: the cottage, lights on, door open ----------
function meetings(scale) {
  const k = start(101, scale), { S, W, H, pt, R, cover, n1, n2 } = k, hz = .64 * H, glowX = .16 * W;
  const { g } = sky(k, hz, glowX);
  const yG = x => hz + Math.sin(x / W * 3 + .4) * 9 * S + (n1(x / (120 * S), 3) - .5) * 14 * S;
  const door = [.59 * W, .71 * H];
  const spill = (x, y) => { const d = y - door[1]; return d < 0 ? 0 : Math.exp(-(((x - door[0] + d * .5) / ((26 + d * .55) * S / S)) ** 2)) * Math.exp(-d / (150 * S)); };
  pt.layer({ mask: (x, y) => y > yG(x) ? 1 : 0, box: [0, hz - 20 * S, W, H], dir: (x, y) => -Math.PI / 2 + .2 + (n2(x / (50 * S), y / (50 * S)) - .5) * 1.4,
    color: (x, y, v, q) => { const top = Math.exp(-(y - yG(x)) / (22 * S)), c = mix(mix('#1E4249', '#3F6C5C', n1(x / (110 * S), y / (60 * S))), mix('#7FA07A', '#BDBE8C', q), top * (.3 + .6 * g(x))); return mix(c, mix('#E9B870', '#FFE2A0', q), clamp(spill(x, y) * 1.1)); },
    passes: [{ w: 26 * S, len: 80 * S, gap: 13 * S, cover, jl: .07, jh: .05, over: 4 * S }, { w: 11 * S, len: 50 * S, gap: 6.5 * S, cover: (x, y) => .85 * cover(x, y), jl: .09, jh: .07, over: 5 * S }, { w: 5 * S, len: 30 * S, gap: 4.6 * S, cover: (x, y) => .5 * cover(x, y), jl: .1, jh: .08, over: 5 * S, dry: .1 }] });
  farLight(k, .15 * W, yG(.15 * W) + 2 * S, 1.25 * S);
  // cottage
  const x0 = .40 * W, x1 = .80 * W, yb = .715 * H, yt = .455 * H, wallC = (x, y, v, q) => mix(mix('#E6DCCB', '#9EA8C4', sstep(x0, x1, x) * .9), '#F3C98A', Math.max(Math.exp(-(((x - .505 * W) / (60 * S)) ** 2 + ((y - .57 * H) / (60 * S)) ** 2)), Math.exp(-(((x - .695 * W) / (60 * S)) ** 2 + ((y - .57 * H) / (60 * S)) ** 2))) * .45);
  kit.shape(pt, [[x0, yb], [x1, yb], [x1, yt], [x0, yt]], wallC, Math.PI / 2, [[16 * S, 60 * S, 8 * S], [8 * S, 36 * S, 4.6 * S, .9], [4 * S, 20 * S, 3 * S, .5]]);
  kit.shape(pt, [[x0 - 22 * S, yt + 4 * S], [x1 + 22 * S, yt + 4 * S], [x1 - 26 * S, .285 * H], [x0 + 26 * S, .285 * H]], (x, y, v, q) => mix(mix('#2B3A6E', '#18224A', sstep(x0, x1, x)), '#4A5C92', q * .35), -1.2, [[14 * S, 50 * S, 7 * S], [7 * S, 32 * S, 4.2 * S, .9], [3.6 * S, 18 * S, 2.8 * S, .5]]);
  kit.shape(pt, [[.70 * W, .30 * H], [.735 * W, .30 * H], [.735 * W, .20 * H], [.70 * W, .20 * H]], (x, y) => mix('#C9BDB0', '#8E96B4', sstep(.70 * W, .735 * W, x)), Math.PI / 2, [[7 * S, 22 * S, 4 * S]]);
  for (let i = 0; i < 16; i++) { const t = i / 16, sy = .19 * H - t * 62 * S; if (sy < 30 * S) break; pt.mark(.718 * W + Math.sin(t * 5) * 16 * S + t * 40 * S, sy, -.9 + Math.cos(t * 5) * .8, (20 + t * 22) * S, (5 + t * 7) * S, mix('#8FA3C4', '#C9D2DC', R()), { alpha: .5 - t * .35, dry: .3, bend: .5 }); }
  const win = (cx) => { kit.shape(pt, [[cx - 26 * S, .52 * H], [cx + 26 * S, .52 * H], [cx + 26 * S, .62 * H], [cx - 26 * S, .62 * H]], (x, y, v, q) => mix('#FFD27E', '#FFF3C4', q), Math.PI / 2, [[7 * S, 20 * S, 4 * S], [4 * S, 12 * S, 2.8 * S, .8]], { lift: 16 });
    pt.mark(cx, .57 * H, Math.PI / 2, .1 * H, 2.4 * S, '#3A3550', { wob: 0, rag: 0, trim: 0 }); pt.mark(cx, .57 * H, 0, 52 * S, 2.4 * S, '#3A3550', { wob: 0, rag: 0, trim: 0 });
    for (const [a, b, c, d] of [[-28, .52, 28, .52], [-28, .62, 28, .62], [-28, .52, -28, .62], [28, .52, 28, .62]]) pt.mark(cx + (a + c) / 2 * S, (b + d) / 2 * H, Math.atan2((d - b) * H, (c - a) * S), Math.hypot((c - a) * S, (d - b) * H) + 4 * S, 3 * S, '#22305C', { wob: 0, rag: 0, trim: 0 }); };
  win(.47 * W); win(.725 * W);
  kit.shape(pt, [[.565 * W, yb], [.625 * W, yb], [.625 * W, .525 * H], [.565 * W, .525 * H]], (x, y, v, q) => mix('#FFE9B0', '#FFF8DC', q), Math.PI / 2, [[7 * S, 26 * S, 4 * S], [4 * S, 14 * S, 2.8 * S, .8]], { lift: 16 });
  kit.shape(pt, [[.625 * W, yb + 3 * S], [.655 * W, yb + 8 * S], [.655 * W, .535 * H], [.625 * W, .525 * H]], '#27325C', Math.PI / 2, [[6 * S, 24 * S, 3.6 * S]]);
  for (let x = x0 - 10 * S; x < x1 + 14 * S; x += 9 * S) if (x < .56 * W || x > .66 * W) tufts(k, x, yb + 5 * S, (10 + R() * 14) * S, 3, 0);
  for (let i = 0; i < 46; i++) { const x = R() * W, y = lerp(yG(x) + 10 * S, H, R()); if (cover(x, y) > .9 && spill(x, y) < .25 && !(x > x0 - 20 * S && x < x1 + 30 * S && y < yb + 6 * S)) tufts(k, x, y, (18 + R() * 40) * S * (.5 + (y - hz) / (H - hz)), 5, .3); }
  return pt.finish({ relief: .0095 })[0];
}

// ---------- reading group: a book open beside a lantern ----------
function reading(scale) {
  const k = start(202, scale), { S, W, H, pt, R, cover, n1, n2 } = k, lx = .765 * W, ty = .66 * H, ly = ty - 60 * S;
  const ld = (x, y) => Math.hypot(x - lx, y - ly);
  pt.layer({ color: (x, y, v, q) => { const d = ld(x, y); return mix(mix(mix('#0E183C', '#1B3A5E', n1(x / (300 * S), y / (220 * S))), '#B9794E', Math.exp(-((d / (230 * S)) ** 2)) * .55), '#FFE0A0', Math.exp(-((d / (90 * S)) ** 2)) * .7); },
    dir: (x, y) => Math.atan2(y - ly, x - lx) + Math.PI / 2 + (n2(x / (120 * S), y / (120 * S)) - .5) * 1.6, mask: (x, y) => y < ty + 4 * S ? 1 : 0, passes: [
      { w: 46 * S, len: 180 * S, gap: 21 * S, cover, jl: .04, jh: .05, over: 4 * S }, { w: 20 * S, len: 70 * S, gap: 10 * S, cover: (x, y) => .9 * cover(x, y), jl: .05, jh: .07, jl2: .06, jh2: .12, over: 3 * S }, { w: 9 * S, len: 36 * S, gap: 6 * S, cover: (x, y) => .5 * cover(x, y), jl: .06, jh: .08, over: 2 * S, dry: .1 }] });
  // table
  pt.layer({ mask: (x, y) => y >= ty ? 1 : 0, box: [0, ty, W, H], dir: (x, y) => (n1(x / (300 * S), y / (30 * S)) - .5) * .12,
    color: (x, y, v, q) => { const d = Math.hypot(x - lx, (y - ty) * 2.2) / (330 * S); return mix(mix('#2A2440', '#4A3A4C', n2(x / (260 * S), y / (14 * S))), mix('#C88E5E', '#EDB678', q), clamp(1 - d) ** 1.5 * .9); },
    passes: [{ w: 26 * S, len: 200 * S, gap: 13 * S, cover, jl: .05, jh: .04, over: 0, wob: .06 }, { w: 11 * S, len: 120 * S, gap: 6.5 * S, cover: (x, y) => .85 * cover(x, y), jl: .07, jh: .05, over: 0, wob: .06 }, { w: 5 * S, len: 70 * S, gap: 4.6 * S, cover: (x, y) => .45 * cover(x, y), jl: .08, jh: .06, over: 0, wob: .06, dry: .2 }] });
  // book: cover, then two pages
  const P = pts => pts.map(([a, b]) => [a * W, b * H]);
  const sp0 = [.385, .50], sp1 = [.385, .80], l0 = [.115, .455], l1 = [.085, .745], r0 = [.635, .455], r1 = [.665, .745];
  kit.shape(pt, P([[l0[0] - .012, l0[1] + .01], [sp0[0], sp0[1] + .02], [r0[0] + .012, r0[1] + .01], [r1[0] + .016, r1[1] + .03], [sp1[0], sp1[1] + .035], [l1[0] - .016, l1[1] + .03]]), (x, y) => mix('#16204A', '#2B3C70', sstep(.2 * W, .7 * W, x)), 0, [[9 * S, 50 * S, 5 * S]]);
  const pageDir = (a, b) => Math.atan2((b[1] - a[1]) * H, (b[0] - a[0]) * W);
  kit.shape(pt, P([sp0, l0, l1, sp1]), (x, y, v, q) => mix(mix('#D6D0C4', '#8E96B2', sstep(.30 * W, .385 * W, x) * .8), '#F3E3C4', q * .3), pageDir(l0, sp0), [[13 * S, 70 * S, 7 * S], [6.5 * S, 40 * S, 4.2 * S, .9], [3.4 * S, 22 * S, 2.8 * S, .5]]);
  kit.shape(pt, P([sp0, r0, r1, sp1]), (x, y, v, q) => mix(mix('#FFF3D2', '#B9B4B8', sstep(.47 * W, .385 * W, x) * .85), '#FFE2A6', q * .35 + sstep(.5 * W, .66 * W, x) * .25), pageDir(sp0, r0), [[13 * S, 70 * S, 7 * S], [6.5 * S, 40 * S, 4.2 * S, .9], [3.4 * S, 22 * S, 2.8 * S, .5]]);
  // lines of text
  const lp = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
  for (const [o0, o1, right] of [[l0, l1, 0], [r0, r1, 1]]) for (let i = 1; i <= 9; i++) {
    const t = .08 + i * .088, a = lp(lp(o0, o1, t), lp(sp0, sp1, t), .13), b0 = lp(lp(o0, o1, t), lp(sp0, sp1, t), .87), b = lp(a, b0, i === 4 || i === 9 ? .45 + R() * .3 : 1), A = right ? b0 : a, B = right ? lp(b0, a, i === 4 || i === 9 ? .45 + R() * .3 : 1) : b;
    const ax = A[0] * W, ay = A[1] * H, bx = B[0] * W, by = B[1] * H;
    pt.mark((ax + bx) / 2, (ay + by) / 2, Math.atan2(by - ay, bx - ax), Math.hypot(bx - ax, by - ay), 2.6 * S, mix('#4A557C', '#7A6E7E', right), { wob: 0, dry: .28, rag: .5, trim: 0, fine: 1.1, alpha: .85 });
  }
  pt.mark(sp0[0] * W, (sp0[1] + sp1[1]) / 2 * H, Math.PI / 2, (sp1[1] - sp0[1]) * H, 3 * S, '#6A6A84', { wob: 0, rag: .1, trim: 0 });
  for (let i = 0; i < 5; i++) pt.mark((.40 + i * .004) * W, (.80 + .02 + i * .022) * H, Math.PI / 2 - .25 - i * .09, 16 * S, 5 * S, mix('#3FA896', '#7FD6C3', R()), { wob: .1 });
  // lantern
  const bx = lx, by = ty + 26 * S;
  kit.shape(pt, [[bx - 40 * S, by], [bx + 40 * S, by], [bx + 30 * S, by - 26 * S], [bx - 30 * S, by - 26 * S]], (x, y) => mix('#3A4A7C', '#131B40', sstep(bx - 30 * S, bx + 30 * S, x)), 0, [[8 * S, 36 * S, 4.4 * S], [4 * S, 22 * S, 2.8 * S, .7]]);
  kit.blob(pt, lx, ly + 4 * S, 34 * S, 54 * S, (x, y) => { const d = Math.hypot((x - lx) / (34 * S), (y - ly - 4 * S) / (54 * S)); return mix('#FFFDF0', '#F5B960', d * d); }, [[9 * S, 30 * S, 5 * S], [5 * S, 18 * S, 3.2 * S], [2.6 * S, 10 * S, 2.2 * S, .5]], { lift: 26, jl: .02, jh: .02 });
  for (const dx of [-34, 34]) pt.mark(lx + dx * S, ly + 4 * S, Math.PI / 2, 108 * S, 3 * S, '#1B2548', { wob: 0, rag: 0, trim: 0, bend: dx > 0 ? .25 : -.25 });
  kit.shape(pt, [[lx - 30 * S, ly - 46 * S], [lx + 30 * S, ly - 46 * S], [lx + 16 * S, ly - 76 * S], [lx - 16 * S, ly - 76 * S]], (x, y) => mix('#3A4A7C', '#131B40', sstep(lx - 20 * S, lx + 20 * S, x)), 0, [[7 * S, 30 * S, 4 * S], [3.6 * S, 18 * S, 2.6 * S, .7]]);
  for (let i = 0; i < 9; i++) { const a = Math.PI + i / 8 * Math.PI; pt.mark(lx + Math.cos(a) * 24 * S, ly - 82 * S + Math.sin(a) * 26 * S, a + Math.PI / 2, 12 * S, 2.6 * S, '#22305C', { wob: 0, rag: 0, trim: 0 }); }
  pt.dot(lx, ly + 8 * S, 6 * S, '#FFFFFF', 40);
  return pt.finish({ relief: .0095 })[0];
}

// ---------- one-on-one guidance: two boats keeping company ----------
function guidance(scale) {
  const k = start(303, scale), { S, W, H, pt, R, cover } = k, hz = .50 * H, glowX = .70 * W;
  const lampX = .83 * W, lampY = hz - 118 * S;
  const { g } = sky(k, hz, glowX, (x, y, c) => mix(c, '#FFF3C8', Math.exp(-((Math.hypot(x - lampX, y - lampY) / (46 * S)) ** 2)) * .8));
  const seaCol = sea(k, hz, glowX, g);
  // a low point of land for the light to stand on
  const top = x => hz - 16 * S * sstep(.70 * W, .80 * W, x) * (1 - .5 * sstep(.9 * W, W, x));
  pt.layer({ mask: (x, y) => (x > .70 * W && y > top(x) && y < hz + 3 * S) ? 1 : 0, box: [.7 * W, hz - 30 * S, W, hz + 6 * S], dir: () => .1, color: (x, y, v, q) => mix('#22305A', '#4A5F7E', q), passes: [{ w: 8 * S, len: 40 * S, gap: 4.6 * S, cover, jl: .06, over: 1.5 * S }] });
  farLight(k, lampX, top(lampX) + 2 * S, 1.02 * S);
  for (const d of [-1, 1]) for (let i = 0; i < 9; i++) pt.mark(lampX + d * (20 + i * 15) * S, lampY - 2 * S + (R() - .5) * (4 + i * 2.6) * S, (R() - .5) * .1 * d, (26 + i * 3) * S, (3 + i * 1.5) * S, mix('#F4FFF8', '#9EE4D3', i / 9), { alpha: .7 - i * .065, dry: .2, wob: 0 });
  boat(k, .34 * W, .80 * H, 3.3 * S, seaCol);
  boat(k, .60 * W, .665 * H, 2.1 * S, seaCol);
  return pt.finish({ relief: .0095 })[0];
}

Scenes['spots'] = async ({ scale }) => [
  { file: 'spot-meetings.webp', canvas: meetings(scale), q: .78 },
  { file: 'spot-reading.webp', canvas: reading(scale), q: .78 },
  { file: 'spot-guidance.webp', canvas: guidance(scale), q: .78 },
];
})();
