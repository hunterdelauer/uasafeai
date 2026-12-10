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
  for (let i = 0; i < (kind === 'desk' ? 150 : 110); i++) {
    const x = R() * W, y = R() * H, b = R(); if (edge(x, y) < .98) continue;
    pt.dot(x, y, (1 + b * b * 2.2) * S, mix(colr(x, y), b > .5 ? '#F4F6E4' : '#BFD9E6', .35 + b * .5), 22);
  }
  return pt.finish({ relief: .0085 })[0];
}

// The network, on clear ground. Kept sparse and quiet: a few layers, each node wired only to its
// nearest neighbours in the next one, threads laid down as thin dry brush strokes rather than
// ruled lines, and one path picked out in warm paint.
function network(kind, scale) {
  const desk = kind === 'desk', W = Math.round((desk ? 1320 : 760) * scale), H = Math.round((desk ? 592 : 590) * scale), S = scale * (desk ? .846 : .76);
  const pt = new Painter(W, H, { seed: 61, S }), R = rng(desk ? 404 : 505), cx = pt.cx[0];
  const counts = desk ? [3, 4, 5, 4, 2] : [3, 4, 3, 2];
  const x0 = (desk ? .12 : .14) * W, x1 = (desk ? .88 : .86) * W, cy = H * .5;
  const layers = counts.map((n, li) => {
    const x = lerp(x0, x1, li / (counts.length - 1)), span = H * .72 * (.42 + .58 * n / Math.max(...counts));
    return Array.from({ length: n }, (_, i) => ({ x: x + (R() - .5) * 40 * S, y: cy + (n === 1 ? 0 : (i / (n - 1) - .5) * span) + (R() - .5) * 30 * S, hot: false }));
  });
  let pick = 1; const path = [];
  layers.forEach((layer, li) => { if (li) { const prev = path[li - 1]; pick = layer.map((n, i) => [Math.abs(n.y - prev.y) + Math.abs(n.y - cy) * .6 + R() * 120 * S, i]).sort((a, b) => a[0] - b[0])[0][1]; } layer[pick].hot = true; path.push(layer[pick]); });
  const thread = (a, b, w, colour, alpha) => {
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy), g = 4 * S;
    pt.mark((a.x + b.x) / 2, (a.y + b.y) / 2, Math.atan2(dy, dx), len - 2 * g, w, colour, { wob: .05, bend: (R() - .5) * .22, dry: .2, rag: .12, taper: .3, trim: 0, fine: 1.2, alpha });
  };
  const onPath = (a, b) => a.hot && b.hot && path.indexOf(b) === path.indexOf(a) + 1;
  // each node reaches its two nearest neighbours in the next layer
  for (let li = 0; li + 1 < layers.length; li++) for (const a of layers[li]) {
    const near = layers[li + 1].map(b => [Math.abs(a.y - b.y) + R() * 60 * S, b]).sort((p, q) => p[0] - q[0]).slice(0, 2);
    for (const [, b] of near) if (!onPath(a, b)) thread(a, b, (2.2 + R() * 1.4) * S, mix('#5C9C9A', '#A3D6CB', R()), .38 + R() * .2);
  }
  // the traced path
  for (let i = 0; i + 1 < path.length; i++) {
    const a = path[i], b = path[i + 1];
    cx.save(); cx.globalAlpha = .1; cx.strokeStyle = '#F6CF8E'; cx.lineWidth = 12 * S; cx.lineCap = 'round'; cx.filter = `blur(${8 * S}px)`; cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); cx.stroke(); cx.restore();
    thread(a, b, 4.2 * S, mix('#F2D199', '#E7B27A', R()), .85);
  }
  // nodes: a small dab of thick paint, the path's ones warm
  for (const n of layers.flat()) {
    const r = (n.hot ? 9 : 6 + R() * 2) * S, g = cx.createRadialGradient(n.x, n.y, 0, n.x, n.y, r * 2.6);
    g.addColorStop(0, n.hot ? 'rgba(250,214,150,.3)' : 'rgba(150,220,206,.16)'); g.addColorStop(1, 'rgba(110,205,190,0)');
    cx.globalAlpha = 1; cx.fillStyle = g; cx.beginPath(); cx.arc(n.x, n.y, r * 2.6, 0, 7); cx.fill();
    kit.blob(pt, n.x, n.y, r, r, (x, y) => { const d = Math.hypot(x - n.x, y - n.y) / r; return n.hot ? mix('#FBEBC4', '#E4AE72', d * d) : mix('#CFE9E0', '#5FA79F', d * d); },
      [[5 * S, 16 * S, 3 * S], [3 * S, 10 * S, 2.2 * S, .8]], { lift: 30, jl: .03, jh: .03 });
  }
  return pt.finish({ relief: .008, grain: 0 })[0];
}

Scenes['night-desk'] = async ({ scale }) => [{ file: 'night-desk.webp', canvas: panel('desk', scale), q: .74 }, { file: 'network-desk.webp', canvas: network('desk', scale), q: .72 }];
Scenes['night-phone'] = async ({ scale }) => [{ file: 'night-phone.webp', canvas: panel('phone', scale), q: .74 }, { file: 'network-phone.webp', canvas: network('phone', scale), q: .72 }];
})();
