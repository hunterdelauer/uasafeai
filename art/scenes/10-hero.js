// The hero: a lighthouse on a headland, painted twice with the same strokes: once at dusk, once
// after dark. The page fades from the first to the second as it scrolls. Two more pieces are
// painted on clear ground so the page can move them: the lamp's two beams, and a constellation
// that is also a small neural network, fanned around the lamp.
(function () {
'use strict';
const { Painter, rng, clamp, lerp, sstep, mix, ramp, fbm, cells, raster, region } = Paint;
const PAPER = Paint.PAPER;
const SLOPE = .31;                       // the diagonal bands rise to the right, as on the club mark

function layoutFor(kind, W, H, S) {
  if (kind === 'desk') return {
    hz: .668 * H, tx: .805 * W, tb: .615 * H, k: 1.12 * S, glowX: .61 * W, glowW: .32 * W, cloudLeft: .16,
    top: [[.455, .671], [.52, .655], [.60, .632], [.70, .616], [.90, .613], [1.02, .600]],
    shore: [.455, .668], grass: 34, starsBelow: .52,
    boats: [[.215, .085, 1.15], [.345, .19, 1.7], [.09, .035, .7]],
    net: [{ a0: -30, a1: 56, flip: 1, radii: [230, 345, 460, 575], counts: [3, 5, 6, 8] }],
  };
  return {
    hz: .742 * H, tx: .50 * W, tb: .800 * H, k: .98 * S, glowX: .42 * W, glowW: .8 * W, cloudLeft: 0,
    top: [[-.06, .850], [.14, .838], [.30, .803], [.80, .800], [1.06, .822]],
    shore: null, grass: 420, starsBelow: .43,
    boats: [[.16, .25, .95], [.86, .45, 1.2]],
    net: [{ a0: 14, a1: 62, flip: 1, radii: [170, 260, 350], counts: [2, 3, 4] }, { a0: 14, a1: 62, flip: -1, radii: [170, 260, 350], counts: [2, 3, 4] }],
  };
}

function build(kind, scale) {
  const W = Math.round((kind === 'desk' ? 2200 : 800) * scale), H = Math.round((kind === 'desk' ? 1375 : 1733) * scale);
  const S = scale, L = layoutFor(kind, W, H, S), seed = kind === 'desk' ? 41 : 67;
  const pt = new Painter(W, H, { seed, variants: ['dusk', 'night'], ground: PAPER, S });
  const R = rng(seed + 1000);
  const { hz, tx, tb, k } = L;
  const T = (xu, yu) => [tx + xu * k, tb - yu * k];
  const [lampX, lampY] = T(0, 444);
  const night = v => v === 'night';

  const n1 = fbm(seed + 1, 4), n2 = fbm(seed + 2, 5), n3 = fbm(seed + 3, 3), n4 = fbm(seed + 4, 4), cell = cells(seed + 5);
  const glow = x => Math.exp(-(((x - L.glowX) / L.glowW) ** 2));
  const lampD = (x, y) => Math.hypot(x - lampX, y - lampY);

  // where the painting stops and the bare ground shows: a ragged lower edge
  const edgeY = x => H - (.016 + .07 * n3(x / (190 * S), 3.3)) * H;
  const edge = (x, y) => 1 - sstep(edgeY(x) - 36 * S, edgeY(x) + 14 * S, y);

  // ---------- sky ----------
  const skyWarm = ramp([[0, '#131E4B'], [.3, '#1C3870'], [.5, '#2B6388'], [.66, '#56A09E'], [.78, '#AFCFA6'], [.87, '#F1E2A8'], [.94, '#F8CB8B'], [1, '#EFA277']]);
  const skyCool = ramp([[0, '#111A44'], [.3, '#182E62'], [.55, '#204872'], [.75, '#2A5E7E'], [.9, '#427E88'], [1, '#7BA79A']]);
  const skyNight = ramp([[0, '#070D27'], [.45, '#0C1A3E'], [.8, '#112A52'], [1, '#1A4262']]);
  const skyCol = (x, y, v) => {
    const t = clamp(y / hz), big = n1(x / (700 * S), y / (500 * S)), d = lampD(x, y);
    if (night(v)) {
      let c = mix(skyNight(t), '#0A1740', (big - .5) * .8);
      c = mix(c, '#2B7C86', Math.exp(-((d / (300 * S)) ** 2)) * .5);
      return mix(c, '#C4F6E6', Math.exp(-((d / (70 * S)) ** 2)) * .7);
    }
    const g = glow(x) * (.2 + .8 * sstep(.3, .95, t));
    let c = mix(skyCool(t), skyWarm(t), clamp(g * 1.15));
    c = mix(c, '#3B5FA0', (big - .5) * .5 * (1 - t));
    return mix(c, '#FFF3C8', Math.exp(-((d / (84 * S)) ** 2)) * .8);
  };
  const skyFlow = (x, y) => -.12 + (n2(x / (1100 * S), y / (600 * S)) - .5) * .9 * (1 - .8 * sstep(.6, 1, y / hz));
  const skyMask = (x, y) => y < hz + 6 * S ? 1 : 0;
  pt.layer({ mask: skyMask, color: skyCol, dir: skyFlow, passes: [
    { w: 74 * S, len: 330 * S, gap: 30 * S, jl: .035, jh: .05, hk: .6, jl2: .04, jh2: .09, over: 20 * S },
    // scumbled dabs on top, laid every which way
    { w: 30 * S, len: 96 * S, gap: 14 * S, cover: .92, jl: .045, jh: .07, hk: .7, jl2: .05, jh2: .13, over: 8 * S, dir: (x, y) => skyFlow(x, y) + (n4(x / (150 * S), y / (150 * S)) - .5) * 2.6 },
    { w: 14 * S, len: 50 * S, gap: 7.5 * S, cover: .6, jl: .05, jh: .08, hk: .8, jl2: .06, jh2: .14, over: 4 * S, dry: .1, dir: (x, y) => skyFlow(x, y) + (n1(x / (90 * S) + 40, y / (90 * S)) - .5) * 3.4 },
  ] });

  // ---------- stars: a few at dusk, the rest come out at night ----------
  const nStars = kind === 'desk' ? 210 : 130;
  for (let i = 0; i < nStars; i++) {
    const x = R() * W, y = (R() ** 1.5) * hz * L.starsBelow + 8 * S, b = R(), r = (1.1 + b * b * 2.4) * S;
    if (lampD(x, y) < 130 * S) continue;
    const early = b > .88;
    pt.dot(x, y, r, v => night(v) ? mix(skyCol(x, y, v), b > .5 ? '#F4F6E4' : '#BFD9E6', .5 + b * .5) : early ? mix(skyCol(x, y, v), '#FBF4D8', .75) : null, 24);
  }

  // ---------- clouds: long bars low in the sky, lit from underneath by the afterglow ----------
  const cloudVal = (x, y) => {
    const t = y / hz; if (t > 1) return 0;
    const band = sstep(.46, .64, t) * (1 - sstep(.885, .945, t));
    return (n2(x / (900 * S) + 3, y / (92 * S)) * .6 + n4(x / (300 * S), y / (44 * S) + 9) * .4) * lerp(.4, 1.2, band) * (1 - L.cloudLeft * (1 - sstep(.2 * W, .56 * W, x)));
  };
  const cloudMask = (x, y) => sstep(.53, .55, cloudVal(x, y));
  const cloudCover = (x, y) => sstep(.53, .60, cloudVal(x, y));
  pt.layer({ mask: cloudMask, dir: (x, y) => (n1(x / (300 * S), y / (200 * S)) - .5) * .4, color: (x, y, v, q) => {
    const t = y / hz, under = clamp((cloudVal(x, y - 11 * S) - cloudVal(x, y + 11 * S)) * 16 + .32), g = glow(x);
    if (night(v)) return mix(mix('#0C173A', '#1B3059', under * .8), '#3A8A90', Math.exp(-((lampD(x, y) / (420 * S)) ** 2)) * .35);
    const slate = mix(mix('#27376E', '#5A709C', sstep(.5, 1, t) * (.35 + .65 * g)), '#8A84A6', under * .5 * (.3 + .7 * g));
    return mix(slate, mix('#EFA27C', '#FBE0A8', q), clamp(under * 1.25 - .2) * clamp(g * 1.15 - .08) * sstep(.48, .75, t));
  }, passes: [
    { w: 30 * S, len: 200 * S, gap: 15 * S, cover: (x, y) => .3 + cloudCover(x, y), jl: .04, jh: .05, over: 12 * S },
    { w: 14 * S, len: 110 * S, gap: 7.5 * S, cover: (x, y) => .25 + .6 * cloudCover(x, y), jl: .06, jh: .06, over: 6 * S },
    { w: 7 * S, len: 60 * S, gap: 5.5 * S, cover: (x, y) => .45 * cloudCover(x, y), jl: .07, jh: .06, over: 3 * S, dry: .15 },
  ] });

  // ---------- far coast ----------
  if (kind === 'desk') {
    const farH = x => (8 + 46 * n3(x / (330 * S), 1.7)) * S * sstep(.44 * W, .30 * W, x) * (.45 + .55 * sstep(-.02 * W, .12 * W, x));
    pt.layer({ mask: (x, y) => (y < hz + 3 * S && y > hz - farH(x)) ? 1 : 0, dir: () => .05, box: [0, hz - 60 * S, .46 * W, hz + 6 * S],
      color: (x, y, v) => night(v) ? mix('#0C1B40', '#12284C', n1(x / (90 * S), y / (40 * S))) : mix('#35648A', '#5788A0', n1(x / (90 * S), y / (40 * S))),
      passes: [{ w: 12 * S, len: 70 * S, gap: 7 * S, jl: .05, over: 2 * S }, { w: 6 * S, len: 40 * S, gap: 5 * S, cover: .6, jl: .06, over: 1.5 * S }] });
  }

  // ---------- sea ----------
  const seaDusk = ramp([[0, '#92BDAB'], [.04, '#5C9C9E'], [.14, '#2F7189'], [.38, '#1F527A'], [.72, '#183C68'], [1, '#142E58']]);
  const seaNight = ramp([[0, '#1A3A5E'], [.08, '#12294C'], [.4, '#0C1D40'], [1, '#081433']]);
  const depth = y => clamp((y - hz) / (H - hz));
  const wave = (x, y) => { const d = depth(y); return n4(x / ((210 + 520 * d) * S), y / ((6 + 30 * d) * S)); };
  const sheen = (x, y) => Math.exp(-(((x - (tx - 330 * S)) / (430 * S)) ** 2)) * (1 - depth(y) * .7);
  const seaCol = (x, y, v, q) => {
    const d = depth(y), wv = wave(x, y), g = glow(x);
    if (night(v)) return mix(mix(seaNight(d), '#1C4868', sstep(.55, .8, wv) * .5), '#3FA59B', sheen(x, y) * sstep(.5, .75, wv) * .5);
    let c = mix(seaDusk(d), mix('#F4CB93', '#EFA880', d * 3), clamp(g * 1.2) * (1 - sstep(0, .26, d)) * .8);
    c = mix(c, '#0F2550', sstep(.5, .25, wv) * .45);
    return mix(c, '#74BDB2', sstep(.6, .85, wv) * .4 * (1 - d * .5));
  };
  const seaMask = (x, y) => y >= hz ? 1 : 0;
  const seaSize = (x, y) => .3 + 1.55 * depth(y);
  const seaDir = (x, y) => (n1(x / (260 * S), y / (60 * S)) - .5) * .2;
  pt.layer({ mask: seaMask, color: seaCol, dir: seaDir, box: [0, hz, W, H], passes: [
    { w: 34 * S, len: 230 * S, gap: 17 * S, size: seaSize, cover: edge, jl: .05, jh: .04, over: 0, wob: .1 },
    { w: 15 * S, len: 120 * S, gap: 8 * S, size: seaSize, cover: (x, y) => .9 * edge(x, y), jl: .07, jh: .05, over: 0, wob: .12 },
    { w: 7 * S, len: 64 * S, gap: 5.5 * S, size: seaSize, cover: (x, y) => .5 * edge(x, y), jl: .08, jh: .06, over: 0, wob: .12, dry: .2 },
  ] });
  // crests: small lighter touches where the swell turns over
  pt.layer({ mask: seaMask, dir: seaDir, box: [0, hz, W, H],
    color: (x, y, v, q) => night(v) ? mix(seaCol(x, y, v), '#3E7C8C', .3 + q * .3) : mix(seaCol(x, y, v), mix('#9FD3C4', '#DCE9CF', q), .45 + .3 * q),
    passes: [{ w: 5 * S, len: 46 * S, gap: 9 * S, size: seaSize, over: 0, wob: .1, dry: .25, lift: 8, cover: (x, y) => edge(x, y) * sstep(.6, .84, wave(x, y)) * (.16 + .4 * glow(x)) }] });
  // light on the water: the afterglow at dusk, the lamp's sheen at night
  pt.layer({ mask: seaMask, dir: seaDir, box: [0, hz, W, H],
    color: (x, y, v, q, q2) => night(v) ? mix(seaCol(x, y, v), '#9EE4D3', .15 + q * .5) : mix(mix('#FDEBB8', '#F6B487', q), '#BFE3D0', q2 > .8 ? .7 : 0),
    passes: [{ w: 6.5 * S, len: 46 * S, gap: 5.5 * S, size: (x, y) => .28 + 1.3 * depth(y), over: 0, wob: .08, jl: .04, dry: .12, lift: 14,
      cover: (x, y) => { const d = depth(y), c = Math.exp(-(((x - L.glowX + d * 60 * S) / ((70 + 300 * d) * S)) ** 2)); return edge(x, y) * c * (.85 - .62 * d) * sstep(.36, .66, wave(x, y) + .1); } }] });

  // ---------- boats ----------
  for (const [bxn, bd, bs] of L.boats) {
    const bx = bxn * W, by = hz + bd * (H - hz), s = bs * S, lean = (R() - .5) * .08;
    const B = (x, y) => [bx + (x + y * lean) * s, by + y * s];
    const refl = v => night(v) ? '#3D5C80' : '#F1D9A8';
    for (let i = 0; i < 9; i++) pt.mark(bx + (R() - .5) * 26 * s, by + (10 + i * 5.5 + R() * 4) * s, (R() - .5) * .1, (26 - i * 1.6 + R() * 10) * s, (2.6 + R() * 2) * s, v => mix(seaCol(bx, by + 30 * s, v), refl(v), .6 - i * .05), { dry: .2 });
    const sail = (pts, lit) => { const m = region(bx - 40 * s, by - 60 * s, bx + 40 * s, by + 4 * s, c => { c.beginPath(); pts.forEach(([x, y], i) => { const p = B(x, y); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); });
      pt.layer({ mask: m, box: m.box, dir: () => Math.PI / 2 + lean + .12, color: (x, y, v, q) => night(v) ? mix('#33486E', '#566E96', lit * q) : mix(mix('#D9CDBA', '#FBEFD0', lit), '#F6C592', q * .5 * lit),
        passes: [{ w: 5 * s, len: 22 * s, gap: 3.2 * s, jl: .04, over: .6 * s, wob: .2 }, { w: 3 * s, len: 14 * s, gap: 2.4 * s, cover: .7, jl: .05, over: .5 * s, wob: .2 }] }); };
    sail([[2, -5], [2, -52], [24, -5]], .55); sail([[-2, -7], [-2, -44], [-19, -7]], 1);
    pt.mark(bx + lean * -26 * s, by - 27 * s, Math.PI / 2 + lean, 52 * s, 1.8 * s, v => night(v) ? '#0A1028' : '#2A2F4E', { wob: 0, rag: 0 });
    for (let i = 0; i < 3; i++) pt.mark(bx + (R() - .5) * 3 * s, by + (1.5 + i * 2.6) * s, .02, (46 - i * 7) * s, 3.4 * s, v => night(v) ? '#070C20' : mix('#1A2244', '#3A3552', i / 3), { wob: .03, rag: .3 });
    pt.dot(bx - 22 * s, by - 3 * s, 1.9 * s, v => night(v) ? '#FFDFA0' : '#FFE9B8', 30);
  }

  // ---------- headland ----------
  const tp = L.top, topBase = x => {
    const u = x / W; if (u <= tp[0][0]) return tp[0][1] * H;
    for (let i = 1; i < tp.length; i++) if (u <= tp[i][0]) { const t = (u - tp[i - 1][0]) / (tp[i][0] - tp[i - 1][0]); return lerp(tp[i - 1][1], tp[i][1], t * t * (3 - 2 * t)) * H; }
    return tp[tp.length - 1][1] * H;
  };
  const flat = x => 1 - Math.exp(-(((x - tx - 60 * k) / (250 * k)) ** 2));
  const yTop = x => topBase(x) + (n3(x / (95 * S), 7.7) - .5) * 30 * S * flat(x) * sstep(tp[0][0] * W, tp[0][0] * W + 120 * S, x);
  const xShore = y => L.shore ? L.shore[0] * W + depth(y) * .205 * W + (n3(4.1, y / (70 * S)) - .5) * 90 * S * sstep(hz, hz + 60 * S, y) : -1e5;
  const landMask = raster(W, H, c => {
    c.beginPath();
    const xa = L.shore ? L.shore[0] * W : -30;
    c.moveTo(xa, L.shore ? hz + 2 * S : yTop(-30));
    for (let x = xa; x <= W + 30; x += 4) c.lineTo(x, yTop(x));
    c.lineTo(W + 30, H + 30);
    if (L.shore) { for (let y = H + 30; y >= hz; y -= 5) c.lineTo(xShore(y), y); } else c.lineTo(-30, H + 30);
    c.closePath(); c.fill();
  });
  // rock: narrow upright facets; the ones that face the afterglow catch it
  const facet = (x, y) => cell((x + y * .22) / (46 * S), y / (120 * S));
  const landCol = (x, y, v, q) => {
    const f = facet(x, y), below = clamp((y - yTop(x)) / (H - hz)), near = Math.exp(-(((x - xShore(y)) / (210 * S)) ** 2));
    if (night(v)) {
      const pool = Math.exp(-(((x - tx) / (320 * S)) ** 2)) * Math.exp(-((y - yTop(x)) / (170 * S)));
      return mix(mix('#070C20', '#141F42', f.v), '#2B6A72', clamp(pool * (.3 + .7 * f.v) * .9));
    }
    const base = mix(mix('#1A2040', '#3B3F66', f.v), '#121934', below);
    const lit = sstep(.5, .95, f.v) * (.2 + .8 * near) * (1 - .6 * below) + .2 * glow(x) * sstep(.7, 1, f.v);
    return mix(base, mix('#9A7482', '#D8A47E', q * .6 + f.v2 * .4), clamp(lit) * .85);
  };
  const landDir = (x, y) => Math.PI / 2 - .2 + (facet(x, y).v2 - .5) * 1.1;
  pt.layer({ mask: landMask, color: landCol, dir: landDir, box: [L.shore ? L.shore[0] * W - 20 : 0, tb - 60 * S, W, H], passes: [
    { w: 40 * S, len: 150 * S, gap: 19 * S, cover: edge, jl: .06, jh: .04, over: 3 * S },
    { w: 19 * S, len: 96 * S, gap: 9.5 * S, cover: (x, y) => .9 * edge(x, y), jl: .09, jh: .05, over: 2 * S },
    { w: 8 * S, len: 56 * S, gap: 6 * S, cover: (x, y) => .6 * edge(x, y), jl: .1, jh: .06, over: 1.5 * S, dry: .15 },
  ] });
  // turf along the top
  const grassT = x => (L.grass * (.55 + .9 * n3(x / (120 * S), 2.2))) * S;
  const grassMask = (x, y) => (landMask(x, y) > .5 && y < yTop(x) + grassT(x)) ? 1 : 0;
  const grassCol = (x, y, v, q) => {
    const lit = n1(x / (120 * S), y / (40 * S)), top = 1 - clamp((y - yTop(x)) / grassT(x));
    if (night(v)) { const pool = Math.exp(-(((x - tx) / (380 * S)) ** 2)); return mix(mix('#0A1C2A', '#13343A', lit), mix('#3F9A88', '#8FDCC4', q * top), pool * (.3 + .5 * top)); }
    const base = mix('#22474F', '#44705C', lit);
    return mix(mix(base, mix('#7FA07A', '#BDBE8C', q), top * (.2 + .5 * q) * (.3 + .7 * glow(x))), '#E9D49A', q > .95 ? .7 : 0);
  };
  pt.layer({ mask: grassMask, color: grassCol, dir: (x, y) => -Math.PI / 2 + (n2(x / (50 * S), y / (50 * S)) - .5) * 1.5, box: [0, tb - 60 * S, W, H], passes: [
    { w: 15 * S, len: 56 * S, gap: 9 * S, cover: edge, jl: .08, jh: .06, over: 5 * S },
    { w: 6 * S, len: 36 * S, gap: 4.6 * S, cover: (x, y) => .8 * edge(x, y), jl: .1, jh: .08, over: 6 * S, dry: .1 },
  ] });

  // ---------- keeper's cottage and tower ----------
  const poly = pts => c => { c.beginPath(); pts.forEach(([xu, yu], i) => { const p = T(xu, yu); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); };
  const boxOf = (pts, pad = 6) => { const P = pts.map(([a, b]) => T(a, b)); return [Math.min(...P.map(p => p[0])) - pad * S, Math.min(...P.map(p => p[1])) - pad * S, Math.max(...P.map(p => p[0])) + pad * S, Math.max(...P.map(p => p[1])) + pad * S]; };
  const shape = (pts, color, dir, sizes, extra = {}) => {
    const b = boxOf(pts), m = region(b[0], b[1], b[2], b[3], poly(pts));
    pt.layer({ mask: m, box: b, dir, color, passes: sizes.map(([w, len, gap, cover = 1]) => ({ w: w * k, len: len * k, gap: gap * k, cover, jl: .035, jh: .025, jl2: .045, jh2: .035, over: .8 * k, wob: .22, ...extra })) });
  };
  const up = () => Math.PI / 2, along = () => 0;
  const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const stick = (x0, y0, x1, y1, w, colour) => { const a = T(x0, y0), b = T(x1, y1); pt.mark((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(b[1] - a[1], b[0] - a[0]), Math.hypot(b[0] - a[0], b[1] - a[1]), w * k, colour, { wob: 0, rag: .15, taper: .1 }); };
  const warmWin = (v, q) => night(v) ? mix('#FFD27A', '#FFF0B8', q) : mix('#F8C77E', '#FFE6AE', q);

  // cottage (right of the tower)
  shape(rect(92, -3, 196, 46), (x, y, v, q) => { const s = clamp((x - T(92, 0)[0]) / (104 * k)); return night(v) ? mix('#5E7699', '#27375F', s) : mix('#F3E4C6', '#9AA5C0', sstep(.1, 1, s)); }, up, [[9, 30, 5], [5, 20, 3.2, .8]]);
  shape([[84, 44], [204, 44], [188, 78], [98, 78]], (x, y, v, q) => night(v) ? mix('#0B1232', '#16224A', q) : mix('#232E58', '#3A4A7A', q * .8), () => -1.15, [[8, 30, 4.5], [4.5, 20, 3, .8]]);
  shape(rect(166, 76, 177, 96), (x, y, v) => night(v) ? '#28365C' : '#B9AFA6', up, [[5, 14, 3]]);
  shape(rect(108, 16, 124, 33), (x, y, v, q) => warmWin(v, q), up, [[4, 12, 2.6]], { lift: 16 });
  shape(rect(148, -2, 163, 30), (x, y, v) => night(v) ? '#0A1030' : '#27325C', up, [[5, 20, 3]]);

  // shaft
  const hw = yu => lerp(58, 36, yu / 400);
  const shaft = [[-58, -5], [58, -5], [36, 400], [-36, 400]];
  const side = (x, y) => { const yu = (tb - y) / k; return clamp(((x - tx) / k) / hw(clamp(yu, 0, 400)) * .5 + .5); };
  const bodyDusk = ramp([[0, '#FFEFC6'], [.2, '#FBEBCB'], [.44, '#EDE2CC'], [.62, '#B4B8CA'], [.82, '#7C8BB2'], [1, '#909EBF']]);
  const bodyNight = ramp([[0, '#A5C2CE'], [.4, '#6F8BAE'], [.85, '#2D3E6A'], [1, '#34487A']]);
  shape(shaft, (x, y, v) => { const s = side(x, y), hi = sstep(tb - 250 * k, tb - 400 * k, y); return night(v) ? mix(bodyNight(s), '#C9F7E6', hi * .5) : bodyDusk(s); }, up, [[13, 56, 7], [6.5, 34, 4, .9], [3.6, 20, 2.8, .5]]);
  const bandPts = c0 => [[-70, c0 - 18 - 70 * SLOPE], [70, c0 - 18 + 70 * SLOPE], [70, c0 + 18 + 70 * SLOPE], [-70, c0 + 18 - 70 * SLOPE]];
  const sb = boxOf(shaft), bandMask = region(sb[0], sb[1], sb[2], sb[3], c => {
    c.save(); poly(shaft)(c); c.globalCompositeOperation = 'source-in';
    c.beginPath(); for (const c0 of [52, 138, 224, 310]) { bandPts(c0).forEach(([xu, yu], i) => { const p = T(xu, yu); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); }
    const a = T(-70, 398), b = T(70, 378); c.rect(a[0], a[1], b[0] - a[0], b[1] - a[1]); c.fill(); c.restore();
  });
  pt.layer({ mask: bandMask, box: sb, dir: (x, y) => (tb - y) / k > 372 ? 0 : -Math.atan(SLOPE),
    color: (x, y, v) => { const s = side(x, y); return night(v) ? mix('#13204C', '#060B22', s) : mix('#34477C', '#151E42', sstep(.05, .8, s)); },
    passes: [{ w: 8 * k, len: 40 * k, gap: 4.6 * k, jl: .06, jh: .04, over: .7 * k, wob: .08 }, { w: 4.4 * k, len: 26 * k, gap: 3 * k, cover: .9, jl: .08, jh: .05, over: .6 * k, wob: .08 }] });
  shape([[-9, -4], [9, -4], [9, 22], [0, 30], [-9, 22]], (x, y, v) => night(v) ? '#080D26' : '#1F2950', up, [[5, 16, 3]]);
  for (const [wx, wy] of [[4, 180], [-6, 266]]) shape(rect(wx - 5, wy - 9, wx + 5, wy + 9), (x, y, v, q) => night(v) ? warmWin(v, q) : '#2A3562', up, [[4, 12, 2.6]], { lift: 10 });

  // gallery, lantern room, roof
  shape([[-36, 392], [36, 392], [47, 403], [-47, 403]], (x, y, v) => night(v) ? '#0A1232' : mix('#2B3A6C', '#151E42', side(x, y)), along, [[5, 24, 3]]);
  shape(rect(-50, 402, 50, 411), (x, y, v) => { const s = clamp((x - T(-50, 0)[0]) / (100 * k)); return night(v) ? mix('#7FA7B4', '#243560', s) : mix('#FBEBCB', '#8C99BA', s); }, along, [[5, 30, 3]]);
  const glass = rect(-25, 410, 25, 472);
  shape(glass, (x, y, v, q) => { const d = Math.hypot(x - lampX, y - lampY) / (30 * k); return night(v) ? mix('#FFFFFF', '#A9F0DC', clamp(d * d * .8)) : mix('#FFFDEC', '#FBDFA0', clamp(d * d * .8)); },
    (x, y) => Math.atan2(y - lampY, x - lampX) + Math.PI / 2, [[7, 22, 4], [4, 14, 2.6]], { lift: 26, jl: .015, jh: .02 });
  for (const mxu of [-25, -8.5, 8.5, 25]) stick(mxu, 410, mxu, 473, 2, v => night(v) ? '#0A1232' : '#1B2548');
  stick(-27, 412, 27, 412, 4, v => night(v) ? '#0A1232' : '#1B2548');
  shape([[-33, 471], [33, 471], [3, 510], [-3, 510]], (x, y, v) => { const s = clamp((x - T(-33, 0)[0]) / (66 * k)); return night(v) ? mix('#1D3C5E', '#070C24', s) : mix('#3E5488', '#141C40', sstep(0, .8, s)); }, (x, y) => x < tx ? -.9 : .9, [[6, 26, 3.4], [3.6, 16, 2.4, .8]]);
  stick(0, 508, 0, 522, 2.4, v => night(v) ? '#0A1232' : '#1B2548');
  pt.dot(T(0, 516)[0], T(0, 516)[1], 3.6 * k, v => night(v) ? '#16264C' : '#2C3A68', 20);
  // railing
  for (let i = 0; i <= 8; i++) { const xu = -48 + i * 12; stick(xu, 411, xu, 426, 1.5, v => night(v) ? '#0A1232' : '#1B2548'); }
  stick(-50, 426, 50, 426, 1.9, v => night(v) ? '#0C1638' : '#1B2548');
  stick(-50, 418.5, 50, 418.5, 1.1, v => night(v) ? '#0C1638' : '#1B2548');

  // ---------- foam where the sea meets the rock, grasses at the buildings' feet and along the edge ----------
  if (L.shore) for (let y = hz + 4 * S; y < H; y += 5 * S) {
    const d = depth(y), n = 1 + (R() * 2.2 * (.4 + d)) | 0;
    for (let i = 0; i < n; i++) {
      const x = xShore(y) - (R() ** 2) * (30 + 150 * d) * S + 6 * S, q = R();
      if (R() > edge(x, y)) continue;
      pt.mark(x, y + (R() - .5) * 8 * S, (R() - .5) * .3, (16 + R() * 50) * (.4 + d) * S, (3 + R() * 5) * (.5 + d) * S,
        v => night(v) ? mix('#2B5670', '#7FC9BD', q) : mix('#ECE8D4', '#BFDCCB', q), { lift: 18, dry: .2 });
    }
  }
  const tuft = (x, y, hgt, n, spread, flowers) => {
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (R() - .5) * spread, l = hgt * (.45 + R() * .75), q = R(), q3 = R();
      const cx = x + (R() - .5) * hgt * .6 + Math.cos(a) * l / 2, cy = y + Math.sin(a) * l / 2;
      pt.mark(cx, cy, a, l, (2.2 + R() * 2.8) * S,
        v => night(v) ? mix('#081826', '#1E4F54', q * q) : q > .82 ? mix('#A9BC86', '#E3CF94', q3) : mix('#1C3E47', '#5F8C68', q), { bend: (R() - .5) * 1.2, taper: .7, rag: .5 });
      if (flowers && R() < flowers) pt.dot(cx + Math.cos(a) * l / 2, cy + Math.sin(a) * l / 2, (1.8 + R() * 1.6) * S, v => night(v) ? mix('#3A7C7A', '#A9E6D4', q3) : mix('#FFF4D6', '#F7D48A', q3), 26);
    }
  };
  for (let xu = -62; xu < 204; xu += 7) if (xu < 62 || xu > 88) tuft(T(xu, 0)[0], T(xu, -6)[1], (12 + R() * 16) * S, 3, 1.1, 0);
  for (let x = (L.shore ? L.shore[0] * W + 90 * S : 0); x < W; x += (20 + R() * 46) * S) if (x < T(-66, 0)[0] || x > T(206, 0)[0]) tuft(x, yTop(x) + 6 * S, (16 + R() * 30) * S, 4, 1.2, .18);
  // a nearer bank in the foreground, with seed heads
  const yBank = x => L.shore ? H * (1.02 - .2 * sstep(.52 * W, 1.02 * W, x)) + (n3(x / (140 * S), 5.5) - .5) * 46 * S : H * (.935 + .03 * Math.sin(x / W * 5 + 1)) + (n3(x / (120 * S), 5.5) - .5) * 40 * S;
  const bankMask = (x, y) => y > yBank(x) ? 1 : 0;
  pt.layer({ mask: bankMask, box: [L.shore ? .5 * W : 0, H * .78, W, H], dir: (x, y) => -Math.PI / 2 + .25 + (n2(x / (60 * S), y / (60 * S)) - .5) * 1.2,
    color: (x, y, v, q) => { const top = Math.exp(-(y - yBank(x)) / (46 * S)); return night(v) ? mix(mix('#050F1C', '#0C2230', q), '#1A4A4C', top * .6) : mix(mix('#122B38', '#1F4347', q), mix('#5C8A64', '#93A974', q), top * (.35 + .4 * glow(x))); },
    passes: [{ w: 22 * S, len: 90 * S, gap: 11 * S, cover: edge, jl: .07, jh: .05, over: 8 * S }, { w: 9 * S, len: 60 * S, gap: 6 * S, cover: (x, y) => .8 * edge(x, y), jl: .1, jh: .07, over: 10 * S, dry: .1 }] });
  for (let x = (L.shore ? .52 * W : 0); x < W; x += (16 + R() * 34) * S) tuft(x, yBank(x) + 8 * S, (34 + R() * 70) * S, 5 + (R() * 5 | 0), .8 + R() * .7, .34);
  for (let i = 0; i < (kind === 'desk' ? 40 : 50); i++) {
    const x = (L.shore ? .56 * W : 0) + R() * (L.shore ? .44 : 1) * W, y = lerp(yBank(x) + 20 * S, edgeY(x), R());
    if (y < yBank(x) || y > edgeY(x) - 10 * S) continue;
    tuft(x, y, (30 + R() * 60) * S, 5 + (R() * 4 | 0), .9 + R() * .7, .25);
  }

  const [dusk, nightC] = pt.finish({ relief: .0095 });

  // ---------- the constellation, on clear ground ----------
  const np = new Painter(W, H, { seed: seed + 7, S });
  const NR = rng(seed + 77), nodes = [], edges = [];
  for (const fan of L.net) {
    const rings = fan.radii.map((r, ri) => {
      const n = fan.counts[ri], ring = [];
      for (let i = 0; i < n; i++) {
        const a = lerp(fan.a0, fan.a1, n === 1 ? .5 : i / (n - 1)) + (NR() - .5) * (fan.a1 - fan.a0) / n * .5, rr = (r + (NR() - .5) * 46) * S, ar = a * Math.PI / 180;
        const node = { x: lampX - fan.flip * Math.cos(ar) * rr, y: lampY + Math.sin(ar) * rr, b: .45 + NR() * .55 };
        ring.push(node); nodes.push(node);
      }
      return ring;
    });
    for (let ri = 0; ri + 1 < rings.length; ri++) for (const a of rings[ri]) {
      const near = rings[ri + 1].map(b => [Math.hypot(a.x - b.x, a.y - b.y), b]).sort((p, q) => p[0] - q[0]);
      for (let j = 0; j < Math.min(near.length, ri === 0 ? 3 : 2); j++) edges.push([a, near[j][1]]);
    }
    for (const b of rings[rings.length - 1]) if (!edges.some(e => e[1] === b)) { const near = rings[rings.length - 2].map(a => [Math.hypot(a.x - b.x, a.y - b.y), a]).sort((p, q) => p[0] - q[0]); edges.push([near[0][1], b]); }
  }
  for (const [a, b] of edges) {
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy), ang = Math.atan2(dy, dx), g = 8 * S;
    np.mark((a.x + b.x) / 2, (a.y + b.y) / 2, ang, len - 2 * g, 1.5 * S, mix('#8FD9CB', '#DDF6EC', NR()), { wob: .02, dry: 0, rag: .05, taper: .1, trim: 0, fine: .8, alpha: .62 });
  }
  const nx = np.cx[0];
  for (const n of nodes) {
    const r = (3 + n.b * 3.4) * S, gr = nx.createRadialGradient(n.x, n.y, 0, n.x, n.y, r * 5.5);
    gr.addColorStop(0, 'rgba(170,240,222,.5)'); gr.addColorStop(.4, 'rgba(120,215,198,.16)'); gr.addColorStop(1, 'rgba(120,215,198,0)');
    nx.globalAlpha = 1; nx.fillStyle = gr; nx.beginPath(); nx.arc(n.x, n.y, r * 5.5, 0, 7); nx.fill();
    if (n.b > .75) for (const a of [0, Math.PI / 2]) np.mark(n.x, n.y, a + .1, r * 6.5, 1.5 * S, '#EFFFF8', { wob: 0, taper: .9, rag: 0, fine: 1.1, alpha: .8 });
    np.dot(n.x, n.y, r, mix('#F6FFF8', '#BFF0E2', 1 - n.b), 34);
  }
  const [net] = np.finish({ relief: .006, grain: 0 });

  return { dusk, night: nightC, net, W, H, L: { lampX: lampX / W, lampY: lampY / H, k: k / W, tx: tx / W, tb: tb / H, hz: hz / H } };
}

// The two beams, flared like the mark's: narrow at the lamp, wide at the far end. Painted on clear
// ground with the lamp at the centre, so the page can swing them round.
function beams(scale) {
  const S = scale, LB = 600 * S, T0 = 15 * S, T1 = 132 * S, pad = 30 * S;
  const W = Math.round(2 * (LB + pad)), H = Math.round(T1 + 2 * pad), cx = W / 2, cy = H / 2;
  const pt = new Painter(W, H, { seed: 9, S }), n = fbm(3, 4);
  const half = r => lerp(T0, T1, r / LB) / 2;
  const m = raster(W, H, c => { for (const s of [-1, 1]) { c.beginPath(); c.moveTo(cx + s * 16 * S, cy - T0 / 2); c.lineTo(cx + s * LB, cy - T1 / 2); c.lineTo(cx + s * LB, cy + T1 / 2); c.lineTo(cx + s * 16 * S, cy + T0 / 2); c.closePath(); c.fill(); } });
  pt.layer({ mask: m, dir: (x, y) => Math.atan2(y - cy, x - cx),
    color: (x, y, v, q) => { const r = Math.abs(x - cx) / LB; return mix(mix('#F4FFF8', '#7FD8C6', sstep(0, .9, r)), '#CFF7EA', n(x / (160 * S), y / (14 * S)) * .5); },
    passes: [{ w: 22 * S, len: 260 * S, gap: 11 * S, jl: .04, jh: .04, over: 4 * S, wob: .03 }, { w: 9 * S, len: 150 * S, gap: 6 * S, cover: .7, jl: .06, jh: .05, over: 3 * S, wob: .03, dry: .25 }] });
  const [c] = pt.finish({ relief: .007, grain: 0, alpha: (x, y) => {
    const r = Math.abs(x - cx), e = Math.abs(y - cy) / half(Math.min(r, LB));
    return (1 - .86 * sstep(.1, .95, r / LB)) * (1 - sstep(.72, 1, r / LB)) * (1 - .8 * sstep(.3, 1.05, e)) * (.72 + .28 * n(x / (90 * S), y / (9 * S)));
  } });
  return c;
}

Scenes['hero-desk'] = async ({ scale }) => {
  const r = build('desk', scale); console.log('layout desk ' + JSON.stringify(r.L));
  return [{ file: 'hero-desk-dusk.webp', canvas: r.dusk, q: .74 }, { file: 'hero-desk-night.webp', canvas: r.night, q: .7 }, { file: 'hero-desk-net.webp', canvas: r.net, q: .8 }];
};
Scenes['hero-phone'] = async ({ scale }) => {
  const r = build('phone', scale); console.log('layout phone ' + JSON.stringify(r.L));
  return [{ file: 'hero-phone-dusk.webp', canvas: r.dusk, q: .74 }, { file: 'hero-phone-night.webp', canvas: r.night, q: .7 }, { file: 'hero-phone-net.webp', canvas: r.net, q: .8 }];
};
Scenes['beam'] = async ({ scale }) => [{ file: 'beam.webp', canvas: beams(scale), q: .8 }];
})();
