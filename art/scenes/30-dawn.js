// The join section: the same coast the next morning. The lamp is out, the sun is coming up over
// the water, and the town under the lighthouse is waking up.
(function () {
'use strict';
const { Painter, rng, clamp, lerp, sstep, mix, ramp, fbm, cells, kit, PAPER } = Paint;

function dawn(kind, scale) {
  const desk = kind === 'desk', W = Math.round((desk ? 2200 : 800) * scale), H = Math.round((desk ? 1060 : 1160) * scale), S = scale;
  const seed = desk ? 83 : 89, pt = new Painter(W, H, { seed, ground: PAPER, S }), R = rng(seed + 500);
  const n1 = fbm(seed + 1, 4), n2 = fbm(seed + 2, 5), n3 = fbm(seed + 3, 3), n4 = fbm(seed + 4, 4), cell = cells(seed + 5);
  const edge = kit.ragged(W, H, S, 37, { top: true, bottom: true, depth: desk ? .075 : .05 });
  const hz = (desk ? .60 : .555) * H, sunX = (desk ? .655 : .60) * W, sunR = (desk ? 42 : 38) * S, sunY = hz - sunR * .25;
  const g = x => Math.exp(-(((x - sunX) / ((desk ? .40 : .7) * W)) ** 2)), sunD = (x, y) => Math.hypot(x - sunX, y - sunY);

  // ---------- sky ----------
  const skyNear = ramp([[0, '#8FB9C8'], [.33, '#B3D2CE'], [.58, '#E2E6C8'], [.76, '#F9E8B6'], [.9, '#FCD296'], [1, '#F6B686']]);
  const skyFar = ramp([[0, '#84AEC4'], [.4, '#A1C4CB'], [.7, '#C2D7CE'], [.9, '#DBE2CE'], [1, '#E7E1C6']]);
  const skyCol = (x, y) => {
    const t = clamp(y / hz), c = mix(skyFar(t), skyNear(t), clamp(g(x) * (.3 + .8 * t)));
    return mix(mix(c, '#7FA9C4', (n1(x / (700 * S), y / (500 * S)) - .5) * .5 * (1 - t)), '#FFF9DE', Math.exp(-((sunD(x, y) / (170 * S)) ** 2)) * .85);
  };
  const flow = (x, y) => -.08 + (n2(x / (1100 * S), y / (600 * S)) - .5) * .8 * (1 - .8 * sstep(.6, 1, y / hz));
  pt.layer({ mask: (x, y) => y < hz + 6 * S ? 1 : 0, color: skyCol, dir: flow, passes: [
    { w: 74 * S, len: 330 * S, gap: 30 * S, cover: edge, jl: .025, jh: .04, hk: .6, jl2: .03, jh2: .07, over: 20 * S },
    { w: 30 * S, len: 96 * S, gap: 14 * S, cover: (x, y) => .92 * edge(x, y), jl: .03, jh: .05, hk: .7, jl2: .035, jh2: .09, over: 8 * S, dir: (x, y) => flow(x, y) + (n4(x / (150 * S), y / (150 * S)) - .5) * 2.6 },
    { w: 14 * S, len: 50 * S, gap: 7.5 * S, cover: (x, y) => .55 * edge(x, y), jl: .035, jh: .06, hk: .8, jl2: .04, jh2: .1, over: 4 * S, dry: .1, dir: (x, y) => flow(x, y) + (n1(x / (90 * S) + 40, y / (90 * S)) - .5) * 3.4 },
  ] });
  // the sun, half up
  kit.blob(pt, sunX, sunY, sunR, sunR, (x, y) => mix('#FFFEF2', '#FFDC8C', (sunD(x, y) / sunR) ** 2.4), [[10 * S, 40 * S, 5 * S], [5 * S, 22 * S, 3.4 * S]], { lift: 26, jl: .015, jh: .02 });

  // ---------- clouds, lit from below ----------
  const cloudVal = (x, y) => {
    const t = y / hz; if (t > 1) return 0;
    const band = sstep(.2, .42, t) * (1 - sstep(.8, .9, t));
    return (n2(x / (760 * S) + 3, y / (84 * S)) * .6 + n4(x / (270 * S), y / (42 * S) + 9) * .4) * lerp(.4, 1.16, band) * (.84 + .16 * sstep(.28 * W, .62 * W, x));
  };
  pt.layer({ mask: (x, y) => sstep(.535, .555, cloudVal(x, y)), dir: (x, y) => (n1(x / (300 * S), y / (200 * S)) - .5) * .4, color: (x, y, v, q) => {
    const under = clamp((cloudVal(x, y - 11 * S) - cloudVal(x, y + 11 * S)) * 16 + .32), gg = g(x);
    return mix(mix('#93A6C6', '#C9CBD6', under * .6), mix('#FBC492', '#FFEBB8', q), clamp(under * 1.3 - .15) * (.25 + .75 * gg));
  }, passes: [
    { w: 30 * S, len: 190 * S, gap: 15 * S, cover: (x, y) => .3 + sstep(.535, .6, cloudVal(x, y)), jl: .03, jh: .04, over: 12 * S },
    { w: 14 * S, len: 100 * S, gap: 7.5 * S, cover: (x, y) => .25 + .6 * sstep(.535, .6, cloudVal(x, y)), jl: .04, jh: .05, over: 6 * S },
    { w: 7 * S, len: 56 * S, gap: 5.5 * S, cover: (x, y) => .45 * sstep(.535, .6, cloudVal(x, y)), jl: .05, jh: .05, over: 3 * S, dry: .15 },
  ] });
  // gulls
  for (let i = 0; i < (desk ? 7 : 4); i++) {
    const x = sunX - (desk ? 420 : 250) * S + R() * (desk ? 520 : 330) * S, y = hz * (.36 + R() * .34), s = (.6 + R() * .8) * S, tilt = (R() - .5) * .4;
    for (const d of [-1, 1]) pt.mark(x + d * 7 * s, y - 2 * s, tilt + d * .5, 16 * s, 2.2 * s, mix('#3B4B74', '#5D6C92', R()), { bend: -d * .9, taper: .8, rag: .2, wob: 0 });
  }

  // ---------- sea ----------
  const depth = y => clamp((y - hz) / (H - hz));
  const seaRamp = ramp([[0, '#C2D9C8'], [.05, '#93C5BD'], [.2, '#5FA8A7'], [.5, '#37838E'], [1, '#27627A']]);
  const wave = (x, y) => { const d = depth(y); return n4(x / ((210 + 520 * d) * S), y / ((6 + 30 * d) * S)); };
  const seaCol = (x, y) => {
    const d = depth(y), wv = wave(x, y);
    let c = mix(seaRamp(d), mix('#FBE3A8', '#F7C78F', d * 3), clamp(g(x) * 1.25) * (1 - sstep(0, .3, d)) * .85);
    c = mix(c, '#1F5674', sstep(.5, .25, wv) * .4);
    return mix(c, '#BFE4D4', sstep(.6, .85, wv) * .4 * (1 - d * .4));
  };
  const seaMask = (x, y) => y >= hz ? 1 : 0, seaSize = (x, y) => .3 + 1.55 * depth(y), seaDir = (x, y) => (n1(x / (260 * S), y / (60 * S)) - .5) * .2;
  pt.layer({ mask: seaMask, color: seaCol, dir: seaDir, box: [0, hz, W, H], passes: [
    { w: 34 * S, len: 230 * S, gap: 17 * S, size: seaSize, cover: edge, jl: .04, jh: .04, over: 0, wob: .1 },
    { w: 15 * S, len: 120 * S, gap: 8 * S, size: seaSize, cover: (x, y) => .9 * edge(x, y), jl: .05, jh: .05, over: 0, wob: .12 },
    { w: 7 * S, len: 64 * S, gap: 5.5 * S, size: seaSize, cover: (x, y) => .5 * edge(x, y), jl: .06, jh: .06, over: 0, wob: .12, dry: .2 },
  ] });
  pt.layer({ mask: seaMask, dir: seaDir, box: [0, hz, W, H], color: (x, y, v, q, q2) => mix(mix('#FFFBE4', '#FFD998', q), '#F7B98A', q2 > .75 ? .6 : 0),
    passes: [{ w: 6.5 * S, len: 46 * S, gap: 5.5 * S, size: (x, y) => .28 + 1.3 * depth(y), over: 0, wob: .08, jl: .03, dry: .12, lift: 14,
      cover: (x, y) => { const d = depth(y), c = Math.exp(-(((x - sunX) / ((60 + 300 * d) * S)) ** 2)); return edge(x, y) * c * (.9 - .6 * d) * sstep(.36, .66, wave(x, y) + .1); } }] });

  // ---------- the far headland and its lighthouse ----------
  const fx0 = (desk ? .76 : .60) * W, farTop = x => hz - (desk ? 78 : 64) * S * sstep(fx0, fx0 + .13 * W, x) * (.8 + .4 * n3(x / (260 * S), 2.2));
  pt.layer({ mask: (x, y) => (x > fx0 && y > farTop(x) && y < hz + 3 * S) ? 1 : 0, box: [fx0, hz - 130 * S, W, hz + 6 * S], dir: (x, y) => Math.PI / 2 - .3 + (cell(x / (40 * S), y / (60 * S)).v2 - .5),
    color: (x, y, v, q) => { const f = cell(x / (40 * S), y / (60 * S)), top = Math.exp(-(y - farTop(x)) / (14 * S)); return mix(mix(mix('#62799F', '#8B9CBB', f.v), '#E3BE98', sstep(.6, 1, f.v) * .7), mix('#7FA58C', '#B9C794', q), top * .8); },
    passes: [{ w: 14 * S, len: 60 * S, gap: 7 * S, jl: .05, over: 2 * S }, { w: 6 * S, len: 34 * S, gap: 4.4 * S, cover: .7, jl: .06, over: 1.5 * S }] });
  {
    const tx = (desk ? .895 : .83) * W, tb = farTop(tx) + 3 * S, k = (desk ? .34 : .3) * S, T = (xu, yu) => [tx + xu * k, tb - yu * k];
    const P = pts => pts.map(([a, b]) => T(a, b)), hw = yu => lerp(58, 36, yu / 400);
    const side = (x, y) => clamp(((x - tx) / k) / hw(clamp((tb - y) / k, 0, 400)) * .5 + .5);
    kit.shape(pt, P([[-58, -5], [58, -5], [36, 400], [-36, 400]]), (x, y) => mix('#FFF3D2', '#A7B1C8', sstep(.25, .8, 1 - side(x, y))), Math.PI / 2, [[12 * k, 50 * k, 7 * k], [7 * k, 30 * k, 4.6 * k, .8]]);
    for (const c0 of [52, 138, 224, 310]) kit.shape(pt, P([[-56 + c0 * .05, c0 - 18 - 56 * .31], [56 - c0 * .05, c0 - 18 + 56 * .31], [56 - c0 * .05, c0 + 18 + 56 * .31], [-56 + c0 * .05, c0 + 18 - 56 * .31]].map(([a, b]) => [clamp(a, -hw(b), hw(b)), b])), (x, y) => mix('#3E5285', '#1E2A52', 1 - side(x, y)), -Math.atan(.31), [[9 * k, 40 * k, 5.5 * k]]);
    kit.shape(pt, P([[-48, 400], [48, 400], [48, 412], [-48, 412]]), '#2A3766', 0, [[8 * k, 40 * k, 5 * k]]);
    kit.shape(pt, P([[-25, 412], [25, 412], [25, 470], [-25, 470]]), (x, y, v, q) => mix('#FDEFC2', '#CFE6DD', q), Math.PI / 2, [[9 * k, 30 * k, 5 * k]], { lift: 12 });
    kit.shape(pt, P([[-34, 470], [34, 470], [0, 514]]), (x, y) => mix('#2B3A6B', '#4A5F92', sstep(tx - 10 * k, tx + 30 * k, x)), Math.PI / 2, [[8 * k, 30 * k, 5 * k]]);
    kit.shape(pt, P([[80, -4], [170, -4], [170, 40], [80, 40]]), (x, y) => mix('#FFF0CC', '#C9CCD2', sstep(T(120, 0)[0], T(90, 0)[0], x)), Math.PI / 2, [[9 * k, 26 * k, 5 * k]]);
    kit.shape(pt, P([[72, 38], [178, 38], [162, 70], [88, 70]]), '#31457A', -1.1, [[8 * k, 26 * k, 5 * k]]);
  }

  // ---------- boats heading out ----------
  const boat = (bx, by, s, sails) => {
    const lean = (R() - .5) * .08;
    for (let i = 0; i < 8; i++) pt.mark(bx + (R() - .5) * 24 * s, by + (10 + i * 5.5 + R() * 4) * s, (R() - .5) * .1, (24 - i * 1.6 + R() * 10) * s, (2.6 + R() * 2) * s, mix(seaCol(bx, by + 30 * s), sails ? '#FFF3D0' : '#27405E', .55 - i * .05), { dry: .2 });
    if (sails) for (const [pts, lit] of [[[[2, -5], [2, -52], [24, -5]], 1], [[[-2, -7], [-2, -44], [-19, -7]], .4]])
      kit.shape(pt, pts.map(([x, y]) => [bx + (x + y * lean) * s, by + y * s]), (x, y, v, q) => mix(mix('#C9C6C8', '#FFF6DA', lit), '#FFD9A0', q * .5 * lit), Math.PI / 2 + lean, [[5 * s, 22 * s, 3.2 * s], [3 * s, 14 * s, 2.4 * s, .7]]);
    pt.mark(bx + lean * -26 * s, by - 27 * s, Math.PI / 2 + lean, 52 * s, 1.8 * s, '#2A2F4E', { wob: 0, rag: 0, trim: 0 });
    for (let i = 0; i < 3; i++) pt.mark(bx + (R() - .5) * 3 * s, by + (1.5 + i * 2.6) * s, .02, (46 - i * 7) * s, 3.4 * s, mix('#22305A', '#4A4A66', i / 3), { wob: .03, rag: .3 });
  };
  for (const [bx, bd, bs, sails] of (desk ? [[.60, .07, .8, 1], [.70, .16, 1.25, 1], [.80, .34, 1.9, 1], [.505, .03, .5, 1]] : [[.55, .1, .8, 1], [.74, .26, 1.3, 1]])) boat(bx * W, hz + bd * (H - hz), bs * S, sails);

  // ---------- the town on its hill ----------
  const hp = desk ? [[-.02, .60], [.10, .575], [.24, .62], [.40, .715], [.54, .83], [.66, 1.04]] : [[-.03, .61], [.2, .60], [.48, .70], [.74, .86], [.92, 1.04]];
  const hillTop = x => {
    const u = x / W; let y = hp[hp.length - 1][1];
    if (u <= hp[0][0]) y = hp[0][1]; else for (let i = 1; i < hp.length; i++) if (u <= hp[i][0]) { const t = (u - hp[i - 1][0]) / (hp[i][0] - hp[i - 1][0]); y = lerp(hp[i - 1][1], hp[i][1], t * t * (3 - 2 * t)); break; }
    return y * H + (n3(x / (110 * S), 4.4) - .5) * 26 * S;
  };
  const hillMask = (x, y) => y > hillTop(x) ? 1 : 0, hx1 = hp[hp.length - 1][0] * W;
  pt.layer({ mask: hillMask, box: [0, hz - 40 * S, hx1 + 40 * S, H], dir: (x, y) => .5 + (n2(x / (140 * S), y / (140 * S)) - .5) * 1.6,
    color: (x, y, v, q) => { const patch = cell(x / (150 * S), y / (90 * S)), top = Math.exp(-(y - hillTop(x)) / (40 * S)), lit = n1(x / (200 * S), y / (120 * S));
      return mix(mix(mix('#3A6C68', '#6A9A7C', lit), mix('#C7BA7A', '#9DB584', patch.v2), sstep(.62, .8, patch.v) * .75), mix('#A9C48A', '#E6D79A', q), top * .55); },
    passes: [{ w: 34 * S, len: 120 * S, gap: 16 * S, cover: edge, jl: .05, jh: .05, over: 4 * S }, { w: 16 * S, len: 70 * S, gap: 8.5 * S, cover: (x, y) => .9 * edge(x, y), jl: .07, jh: .06, over: 3 * S },
      { w: 7 * S, len: 40 * S, gap: 5.5 * S, cover: (x, y) => .5 * edge(x, y), jl: .08, jh: .07, over: 3 * S, dry: .15, dir: (x, y) => -Math.PI / 2 + (n2(x / (50 * S), y / (50 * S)) - .5) * 1.4 }] });

  // houses and trees, placed far to near so nearer ones overlap
  const roofs = ['#2F4777', '#3F6F86', '#5F9C8E', '#B88E63', '#7A6A8C', '#284060', '#3A5A8C'];
  const things = [];
  for (let tries = 0; tries < 2600 && things.length < (desk ? 86 : 54); tries++) {
    const x = R() * hx1, y = lerp(hillTop(x) + 26 * S, H * .97, R() ** 1.1);
    if (y > edge.yb(x) - 46 * S || hillMask(x + 60 * S, y - 10 * S) < .5) continue;
    const d = clamp((y - hz) / (H - hz)), s = (.55 + 1.15 * d) * S * (desk ? 1 : .95);
    if (things.some(t => Math.abs(t.x - x) < 52 * (t.s + s) / 2 && Math.abs(t.y - y) < 30 * (t.s + s) / 2)) continue;
    things.push({ x, y, s, tree: R() < .36 });
  }
  things.sort((a, b) => a.y - b.y);
  const lit = '#FFF4D6', shade = '#DDD8CE';
  for (const t of things) {
    const { x, y, s } = t;
    if (t.tree) {
      const tall = R() < .4, rx = (tall ? 9 : 17 + R() * 8) * s, ry = (tall ? 30 + R() * 12 : 16 + R() * 8) * s, cy = y - ry;
      pt.mark(x, y - 3 * s, Math.PI / 2, 12 * s, 3 * s, '#3A3550', { wob: 0, rag: 0 });
      kit.blob(pt, x, cy, rx, ry, (px, py, v, q) => mix(mix('#1E4A4E', '#2F6A5E', q), mix('#7FB07E', '#C9D391', q), sstep(-.2, 1, (px - x) / rx - (py - cy) / ry * .5) * .8), [[8 * s, 20 * s, 4.4 * s], [4.4 * s, 12 * s, 3 * s, .8]], { dir: (px, py) => -Math.PI / 2 + (px - x) / rx * .7, wob: .5, jl: .08, jh: .06, over: 3 * s });
      continue;
    }
    const w = (30 + R() * 18) * s, h = (19 + R() * 9) * s, rh = (12 + R() * 6) * s, dx = (12 + R() * 8) * s, dy = -5 * s, roof = roofs[(R() * roofs.length) | 0], q0 = R();
    const sizes = [[6 * s, 18 * s, 3.4 * s], [3.4 * s, 12 * s, 2.5 * s, .7]];
    kit.shape(pt, [[x + w, y], [x + w + dx, y + dy], [x + w + dx, y + dy - h], [x + w, y - h]], (px, py, v, q) => mix(lit, '#FFDDA6', q * .5), Math.PI / 2, sizes);
    kit.shape(pt, [[x, y], [x + w, y], [x + w, y - h], [x + w / 2, y - h - rh], [x, y - h]], (px, py, v, q) => mix(mix(shade, '#BFC3D0', q0 * .7), '#F3ECDC', q * .4), Math.PI / 2, sizes);
    kit.shape(pt, [[x + w / 2, y - h - rh], [x + w / 2 + dx, y - h - rh + dy], [x + w + dx + 2 * s, y + dy - h + 2 * s], [x + w + 2 * s, y - h + 2 * s]], (px, py, v, q) => mix(roof, '#F3D9A8', q * .22), Math.atan2(rh, w / 2), sizes);
    pt.mark(x + w * .25, y - h - rh * .5 + 1 * s, -Math.atan2(rh, w / 2), Math.hypot(rh, w / 2) + 3 * s, 2.6 * s, mix(roof, '#10183A', .35), { wob: 0, rag: .1, trim: 0 });
    const on = R() < .35, wx = x + w * (.3 + R() * .08), wy = y - h * .58, dxr = x + w * .68;
    kit.shape(pt, [[wx - 3 * s, wy - 3.6 * s], [wx + 3 * s, wy - 3.6 * s], [wx + 3 * s, wy + 3.6 * s], [wx - 3 * s, wy + 3.6 * s]], on ? '#FFD27E' : '#5A6A94', Math.PI / 2, [[2.6 * s, 7 * s, 1.8 * s]], { lift: on ? 12 : 0 });
    kit.shape(pt, [[dxr - 3 * s, y], [dxr + 3 * s, y], [dxr + 3 * s, y - h * .56], [dxr - 3 * s, y - h * .56]], mix(roof, '#3A3550', .4), Math.PI / 2, [[2.8 * s, 9 * s, 1.9 * s]]);
    if (R() < .5) kit.shape(pt, [[x + w + dx * .3, y - h * .62], [x + w + dx * .7, y - h * .62 + dy * .4], [x + w + dx * .7, y + dy * .4 - h * .25], [x + w + dx * .3, y - h * .25]], '#6B7AA0', Math.PI / 2, [[2.6 * s, 7 * s, 1.8 * s]]);
  }
  // grass at the foot of things, and along the hill's edge
  const tuft = (x, y, hgt, n) => { for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (R() - .5) * 1.1, l = hgt * (.45 + R() * .75), q = R(); pt.mark(x + (R() - .5) * hgt * .6 + Math.cos(a) * l / 2, y + Math.sin(a) * l / 2, a, l, (2.2 + R() * 2.6) * S, q > .8 ? mix('#D9D79A', '#FFF0C0', R()) : mix('#2C5F5C', '#7FAE78', q), { bend: (R() - .5) * 1.2, taper: .7, rag: .5 }); } };
  for (let x = 0; x < hx1; x += (18 + R() * 40) * S) tuft(x, hillTop(x) + 5 * S, (14 + R() * 22) * S, 4);
  for (let i = 0; i < (desk ? 70 : 50); i++) { const x = R() * hx1, y = edge.yb(x) - R() * 110 * S; if (hillMask(x, y) > .5) tuft(x, y, (26 + R() * 56) * S, 5 + (R() * 4 | 0)); }

  return pt.finish({ relief: .0075 })[0];
}

Scenes['dawn-desk'] = async ({ scale }) => [{ file: 'dawn-desk.webp', canvas: dawn('desk', scale), q: .74 }];
Scenes['dawn-phone'] = async ({ scale }) => [{ file: 'dawn-phone.webp', canvas: dawn('phone', scale), q: .74 }];
})();
