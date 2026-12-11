// "What we talk about": a panel of night sky for the section to sit on, and a painted neural
// network to hang in it. One path through the network is picked out in warm light, the way an
// interpretability researcher traces a circuit.
(function () {
'use strict';
const { Painter, rng, clamp, lerp, sstep, mix, fbm, kit, PAPER } = Paint;

// The panel is plain sky: it gets stretched to whatever height the section needs.
function panel(kind, scale) {
  const W = Math.round((kind === 'desk' ? 2200 : 800) * scale), H = Math.round((kind === 'desk' ? 1100 : 1700) * scale), S = scale;
  const pt = new Painter(W, H, { seed: kind === 'desk' ? 23 : 29, ground: PAPER, S }), R = rng(5);
  const n1 = fbm(11, 4), n2 = fbm(12, 5), n4 = fbm(14, 4), edge = kit.ragged(W, H, S, 31, { top: true, bottom: true, depth: kind === 'desk' ? .06 : .028 });
  const colr = (x, y) => {
    const big = n1(x / (760 * S), y / (560 * S)), haze = n2(x / (1200 * S) + 4, y / (420 * S));
    return mix(mix(mix('#080F2B', '#11224B', big), '#1A4560', sstep(.52, .8, haze) * .45), '#070C24', sstep(.75, 1, y / H) * .4);
  };
  const flow = (x, y) => -.1 + (n2(x / (1100 * S), y / (600 * S)) - .5) * .9;
  pt.layer({ color: colr, dir: flow, passes: [
    { w: 76 * S, len: 340 * S, gap: 30 * S, cover: edge, jl: .035, jh: .05, hk: .6, jl2: .04, jh2: .09, over: 0 },
    { w: 30 * S, len: 100 * S, gap: 14 * S, cover: (x, y) => .92 * edge(x, y), jl: .045, jh: .07, hk: .7, jl2: .05, jh2: .13, dir: (x, y) => flow(x, y) + (n4(x / (150 * S), y / (150 * S)) - .5) * 2.6 },
    { w: 14 * S, len: 52 * S, gap: 7.5 * S, cover: (x, y) => .55 * edge(x, y), jl: .05, jh: .08, hk: .8, jl2: .06, jh2: .14, dry: .1, dir: (x, y) => flow(x, y) + (n1(x / (90 * S) + 40, y / (90 * S)) - .5) * 3.4 },
  ] });
  // Keep stars in the upper sky around the headline and network, fading out cleanly before the
  // topic text columns below so stray dots do not land on letters.
  const starLimit = kind === 'desk' ? .52 : .38;
  for (let i = 0; i < (kind === 'desk' ? 120 : 80); i++) {
    const x = R() * W, y = (R() ** 1.25) * H * starLimit, b = R(); if (edge(x, y) < .98) continue;
    const fade = 1 - sstep(starLimit * .72, starLimit, y / H);
    if (fade < .08) continue;
    pt.dot(x, y, (1 + b * b * 2.2) * S, mix(colr(x, y), b > .5 ? '#F4F6E4' : '#BFD9E6', (.35 + b * .5) * fade), 22);
  }
  return pt.finish({ relief: .0085 })[0];
}

// The network, on clear ground. Kept sparse and quiet: a few layers, each node wired to its
// nearest neighbours in the next one, threads laid down as thin dry brush strokes rather than
// ruled lines. Emits the dim base network plus 4 transparent warm-lit circuit overlays (one per
// topic card) so hovering or focusing a topic traces a different path through the same nodes.
function networkSet(kind, scale) {
  const desk = kind === 'desk', W = Math.round((desk ? 1320 : 760) * scale), H = Math.round((desk ? 592 : 590) * scale), S = scale * (desk ? .846 : .76);
  const R = rng(desk ? 404 : 505);
  const counts = desk ? [3, 4, 5, 4, 2] : [3, 4, 3, 2];
  const x0 = (desk ? .12 : .14) * W, x1 = (desk ? .88 : .86) * W, cy = H * .5;
  const layers = counts.map((n, li) => {
    const x = lerp(x0, x1, li / (counts.length - 1)), span = H * .66 * (.5 + .5 * n / Math.max(...counts));
    return Array.from({ length: n }, (_, i) => ({ x: x + (R() - .5) * 40 * S, y: cy + (n === 1 ? 0 : (i / (n - 1) - .5) * span) + (R() - .5) * 30 * S }));
  });
  const routes = desk
    ? [[0, 0, 1, 0, 0], [1, 1, 2, 1, 0], [2, 2, 3, 2, 1], [0, 1, 2, 3, 1]]
    : [[0, 0, 0, 0], [1, 1, 1, 0], [2, 2, 1, 1], [1, 2, 2, 1]];
  const paths = routes.map(r => r.map((idx, li) => layers[li][idx]));

  const drawThread = (pt, r, a, b, w, colour, alpha) => {
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy), g = 12 * S;
    pt.mark((a.x + b.x) / 2, (a.y + b.y) / 2, Math.atan2(dy, dx), len - 2 * g, w, colour, { wob: .08, bend: (r() - .5) * .3, dry: .35, rag: .6, taper: .45, trim: .1, fine: 1.4, alpha });
  };

  // Base dim teal network (all nearest-neighbour edges + every circuit edge, deduped)
  const basePt = new Painter(W, H, { seed: 61, S }), bx = basePt.cx[0], seen = new Set();
  const addBaseEdge = (li, ai, bi) => {
    const key = `${li}:${ai}-${bi}`; if (seen.has(key)) return; seen.add(key);
    drawThread(basePt, R, layers[li][ai], layers[li + 1][bi], (2 + R() * 1.4) * S, mix('#4E8F92', '#8FC7BE', R()), .34 + R() * .18);
  };
  for (let li = 0; li + 1 < layers.length; li++) layers[li].forEach((a, ai) => {
    const near = layers[li + 1].map((b, bi) => [Math.abs(a.y - b.y), bi]).sort((p, q) => p[0] - q[0]).slice(0, 2);
    for (const [, bi] of near) addBaseEdge(li, ai, bi);
  });
  for (const r of routes) for (let li = 0; li + 1 < r.length; li++) addBaseEdge(li, r[li], r[li + 1]);
  for (const n of layers.flat()) {
    const r = (6 + R() * 2) * S, g = bx.createRadialGradient(n.x, n.y, 0, n.x, n.y, r * 2.6);
    g.addColorStop(0, 'rgba(150,220,206,.18)'); g.addColorStop(1, 'rgba(110,205,190,0)');
    bx.globalAlpha = 1; bx.fillStyle = g; bx.beginPath(); bx.arc(n.x, n.y, r * 2.6, 0, 7); bx.fill();
    kit.blob(basePt, n.x, n.y, r, r, (x, y) => { const d = Math.hypot(x - n.x, y - n.y) / r; return mix('#CFE9E0', '#5FA79F', d * d); },
      [[5 * S, 16 * S, 3 * S], [3 * S, 10 * S, 2.2 * S, .8]], { lift: 30, jl: .03, jh: .03 });
  }
  const outs = [{ file: `network-${kind}.webp`, canvas: basePt.finish({ relief: .008, grain: 0 })[0], q: .72 }];

  // 4 warm-lit circuit overlays on transparent ground
  paths.forEach((path, pi) => {
    const pt = new Painter(W, H, { seed: 71 + pi * 7, S }), cx = pt.cx[0], r = rng((desk ? 810 : 910) + pi * 31);
    for (let i = 0; i + 1 < path.length; i++) {
      const a = path[i], b = path[i + 1];
      cx.save(); cx.globalAlpha = .13; cx.strokeStyle = '#F6CF8E'; cx.lineWidth = 13 * S; cx.lineCap = 'round'; cx.filter = `blur(${8 * S}px)`; cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); cx.stroke(); cx.restore();
      drawThread(pt, r, a, b, 4.3 * S, mix('#F4D59E', '#E7B27A', r()), .88);
    }
    for (const n of path) {
      const rad = 9.5 * S, g = cx.createRadialGradient(n.x, n.y, 0, n.x, n.y, rad * 2.8);
      g.addColorStop(0, 'rgba(250,214,150,.36)'); g.addColorStop(1, 'rgba(250,214,150,0)');
      cx.globalAlpha = 1; cx.fillStyle = g; cx.beginPath(); cx.arc(n.x, n.y, rad * 2.8, 0, 7); cx.fill();
      kit.blob(pt, n.x, n.y, rad, rad, (x, y) => { const d = Math.hypot(x - n.x, y - n.y) / rad; return mix('#FBEBC4', '#E4AE72', d * d); },
        [[5 * S, 16 * S, 3 * S], [3 * S, 10 * S, 2.2 * S, .8]], { lift: 32, jl: .03, jh: .03 });
    }
    outs.push({ file: `network-${kind}-${pi}.webp`, canvas: pt.finish({ relief: .008, grain: 0 })[0], q: .74 });
  });
  return outs;
}

Scenes['night-desk'] = async ({ scale }) => [{ file: 'night-desk.webp', canvas: panel('desk', scale), q: .74 }, ...networkSet('desk', scale)];
Scenes['night-phone'] = async ({ scale }) => [{ file: 'night-phone.webp', canvas: panel('phone', scale), q: .74 }, ...networkSet('phone', scale)];
Scenes['net-desk'] = async ({ scale }) => networkSet('desk', scale);
Scenes['net-phone'] = async ({ scale }) => networkSet('phone', scale);
})();
