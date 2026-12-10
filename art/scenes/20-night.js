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

// The network, on clear ground.
function network(kind, scale) {
  const desk = kind === 'desk', W = Math.round((desk ? 1320 : 760) * scale), H = Math.round((desk ? 592 : 590) * scale), S = scale * (desk ? .846 : .76);
  const pt = new Painter(W, H, { seed: 61, S }), R = rng(desk ? 404 : 505), cx = pt.cx[0];
  const counts = desk ? [3, 5, 7, 7, 6, 4, 2] : [3, 5, 6, 4, 2];
  const x0 = (desk ? .1 : .12) * W, x1 = (desk ? .9 : .88) * W, cy = H * .5;
  const layers = counts.map((n, li) => {
    const x = lerp(x0, x1, li / (counts.length - 1)), span = H * (desk ? .78 : .8) * (.45 + .55 * n / Math.max(...counts));
    return Array.from({ length: n }, (_, i) => ({ x: x + (R() - .5) * 46 * S + Math.sin(i * 1.7 + li) * 14 * S, y: cy + (n === 1 ? 0 : (i / (n - 1) - .5) * span) + (R() - .5) * 26 * S, hot: false }));
  });
  // the traced circuit: one node per layer, never jumping far
  let pick = (R() * counts[0]) | 0; const path = [];
  layers.forEach((layer, li) => { if (li) { const prev = path[li - 1]; pick = layer.map((n, i) => [Math.abs(n.y - prev.y) + R() * 260 * S, i]).sort((a, b) => a[0] - b[0])[0][1]; } layer[pick].hot = true; path.push(layer[pick]); });
  const line = (a, b, w, colour, alpha) => {
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy), g = 9 * S;
    pt.mark((a.x + b.x) / 2, (a.y + b.y) / 2, Math.atan2(dy, dx), len - 2 * g, w, colour, { wob: .03, bend: (R() - .5) * .22, dry: .05, rag: .05, taper: .1, trim: 0, fine: .9, alpha });
  };
  // threads in from the left and out to the right, fading
  const fade = (n, dir) => { for (let j = 0; j < 2; j++) { const a = (R() - .5) * .7, l = (60 + R() * 70) * S; line(n, { x: n.x + dir * Math.cos(a) * l, y: n.y + Math.sin(a) * l }, 1.6 * S, '#7CCFC1', .28); } };
  layers[0].forEach(n => fade(n, -1)); layers[layers.length - 1].forEach(n => fade(n, 1));
  // every connection, weak ones fainter
  for (let li = 0; li + 1 < layers.length; li++) for (const a of layers[li]) for (const b of layers[li + 1]) {
    const wt = R(), far = Math.abs(a.y - b.y) / H; if (wt < .22 + far * .5) continue;
    line(a, b, (1.3 + 1.7 * wt) * S, mix('#5DB5AC', '#B4EADC', wt), .2 + .42 * wt);
  }
  // the circuit, with a soft glow under it
  for (let i = 0; i + 1 < path.length; i++) {
    const a = path[i], b = path[i + 1];
    cx.save(); cx.globalAlpha = .2; cx.strokeStyle = '#F6CF8E'; cx.lineWidth = 15 * S; cx.lineCap = 'round'; cx.filter = `blur(${7 * S}px)`; cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); cx.stroke(); cx.restore();
    line(a, b, 5 * S, mix('#F9DFA6', '#F2B981', R()), .95);
  }
  // nodes: a halo, then a dab of thick paint turned round on itself
  for (const n of layers.flat()) {
    const r = (n.hot ? 13 : 8 + R() * 3) * S, g = cx.createRadialGradient(n.x, n.y, 0, n.x, n.y, r * 3.6);
    g.addColorStop(0, n.hot ? 'rgba(250,214,150,.55)' : 'rgba(150,232,214,.42)'); g.addColorStop(.45, n.hot ? 'rgba(246,196,130,.16)' : 'rgba(110,205,190,.13)'); g.addColorStop(1, 'rgba(110,205,190,0)');
    cx.globalAlpha = 1; cx.fillStyle = g; cx.beginPath(); cx.arc(n.x, n.y, r * 3.6, 0, 7); cx.fill();
    kit.blob(pt, n.x, n.y, r, r, (x, y) => { const d = Math.hypot(x - n.x, y - n.y) / r; return n.hot ? mix('#FFFBEA', '#F5C583', d * d) : mix('#F4FFF8', '#7FD6C5', d * d); },
      [[6 * S, 20 * S, 3.4 * S], [3.4 * S, 12 * S, 2.4 * S, .8]], { lift: 30, jl: .03, jh: .03 });
  }
  return pt.finish({ relief: .008, grain: 0 })[0];
}

Scenes['night-desk'] = async ({ scale }) => [{ file: 'night-desk.webp', canvas: panel('desk', scale), q: .74 }, { file: 'network-desk.webp', canvas: network('desk', scale), q: .72 }];
Scenes['night-phone'] = async ({ scale }) => [{ file: 'night-phone.webp', canvas: panel('phone', scale), q: .74 }, { file: 'network-phone.webp', canvas: network('phone', scale), q: .72 }];
})();
