// A small stroke-based painter. Everything on the site that looks painted is laid down by this
// file, one brush stroke at a time: there are no source images, only functions that say what
// colour the paint is at a point and which way the brush moves there.
//
// How a picture is made
//   1. A scene (see scenes/*.js) describes layers back to front. Each layer has a mask (where it
//      is), a colour function, a direction field (which way the brush travels) and passes
//      (big strokes first, smaller ones on top).
//   2. Every stroke is a bundle of bristles: thin lines that follow the stroke's path, each a
//      slightly different mix of the stroke's two colours, with ragged starts and ends.
//   3. While the colour goes down, the same bristles are drawn into a height map (ridges at the
//      edges of a stroke, grooves between bristles). At the end the height map is lit from the
//      upper left, which is what gives the paint its relief.
//
// It runs in a browser page (render.mjs opens one with Playwright) because Canvas 2D is the
// drawing surface. One run can paint several "variants" (the same strokes in different colours),
// which is how the dusk and night versions of the hero line up stroke for stroke.
(function (g) {
'use strict';

function rng(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hex = s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
const col = c => typeof c === 'string' ? hex(c) : c;
const mix = (a, b, t) => { a = col(a); b = col(b); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };

// ramp([[0,'#123456'],[.5,'#abcdef'],[1,[r,g,b]]]) -> t => [r,g,b]
function ramp(stops) {
  const s = stops.map(([t, c]) => [t, col(c)]);
  return t => {
    if (t <= s[0][0]) return s[0][1];
    for (let i = 1; i < s.length; i++) if (t <= s[i][0]) return mix(s[i - 1][1], s[i][1], (t - s[i - 1][0]) / (s[i][0] - s[i - 1][0]));
    return s[s.length - 1][1];
  };
}

// lightness, hue (radians) and saturation nudges, done in YIQ so they are cheap
function tweak(c, dl, dh, ds) {
  let r = c[0], gg = c[1], b = c[2];
  const y = .299 * r + .587 * gg + .114 * b;
  let i = .596 * r - .274 * gg - .322 * b, q = .211 * r - .523 * gg + .312 * b;
  const cs = Math.cos(dh), sn = Math.sin(dh), s = 1 + ds;
  const i2 = (i * cs - q * sn) * s, q2 = (i * sn + q * cs) * s, y2 = y * (1 + dl);
  return [y2 + .956 * i2 + .621 * q2, y2 - .272 * i2 - .647 * q2, y2 - 1.106 * i2 + 1.703 * q2];
}

function noise2(seed) {
  const r = rng(seed), N = 256, tab = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) tab[i] = r();
  return function (x, y) {
    const xi = Math.floor(x), yi = Math.floor(y);
    let fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const x0 = xi & 255, x1 = (xi + 1) & 255, y0 = (yi & 255) * N, y1 = ((yi + 1) & 255) * N;
    return lerp(lerp(tab[y0 + x0], tab[y0 + x1], fx), lerp(tab[y1 + x0], tab[y1 + x1], fx), fy);
  };
}
function fbm(seed, oct = 4) {
  const n = noise2(seed);
  return (x, y) => { let a = .5, f = 1, s = 0, t = 0; for (let i = 0; i < oct; i++) { s += a * n(x * f + i * 17.3, y * f + i * 9.1); t += a; a *= .5; f *= 2; } return s / t; };
}
// Voronoi cells: {v, v2} are random per cell, d is the distance to the cell's centre
function cells(seed) {
  const r = rng(seed), N = 64, tab = new Float32Array(N * N * 4);
  for (let i = 0; i < tab.length; i++) tab[i] = r();
  return function (x, y) {
    const xi = Math.floor(x), yi = Math.floor(y); let best = 1e9, k0 = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const cx = xi + dx, cy = yi + dy, k = (((cy % N + N) % N) * N + ((cx % N + N) % N)) * 4;
      const px = cx + tab[k], py = cy + tab[k + 1], d = (px - x) * (px - x) + (py - y) * (py - y);
      if (d < best) { best = d; k0 = k; }
    }
    return { v: tab[k0 + 2], v2: tab[k0 + 3], d: Math.sqrt(best) };
  };
}

// Draw a shape with the canvas API and get back a sampler for its alpha: mask(x, y) -> 0..1.
function raster(W, H, draw, scale = 1) {
  const w = Math.ceil(W * scale), h = Math.ceil(H * scale);
  const c = new OffscreenCanvas(w, h), x = c.getContext('2d');
  x.scale(scale, scale); draw(x);
  const d = x.getImageData(0, 0, w, h).data;
  const a = (px, py) => { px = px * scale | 0; py = py * scale | 0; return (px < 0 || py < 0 || px >= w || py >= h) ? 0 : d[(py * w + px) * 4 + 3] / 255; };
  a.rgb = (px, py) => { px = clamp(px * scale | 0, 0, w - 1); py = clamp(py * scale | 0, 0, h - 1); const k = (py * w + px) * 4; return [d[k], d[k + 1], d[k + 2]]; };
  return a;
}

// The same, but only rasterising a box (cheaper for small shapes).
function region(x0, y0, x1, y1, draw) {
  x0 = Math.floor(x0); y0 = Math.floor(y0); const w = Math.max(1, Math.ceil(x1 - x0)), h = Math.max(1, Math.ceil(y1 - y0));
  const c = new OffscreenCanvas(w, h), x = c.getContext('2d');
  x.translate(-x0, -y0); draw(x);
  const d = x.getImageData(0, 0, w, h).data;
  const a = (px, py) => { px = (px - x0) | 0; py = (py - y0) | 0; return (px < 0 || py < 0 || px >= w || py >= h) ? 0 : d[(py * w + px) * 4 + 3] / 255; };
  a.box = [x0, y0, x0 + w, y0 + h];
  return a;
}

class Painter {
  // opt: {seed, variants:['dusk','night'], ground:'#hex' | null (transparent), S: size unit}
  constructor(W, H, opt = {}) {
    this.W = W; this.H = H; this.S = opt.S || 1;
    this.vars = opt.variants || ['a'];
    this.rand = rng(opt.seed || 1);
    this.transparent = !opt.ground;
    this.cv = this.vars.map(() => new OffscreenCanvas(W, H));
    this.cx = this.cv.map(c => { const x = c.getContext('2d'); x.lineCap = 'round'; x.lineJoin = 'round'; if (opt.ground) { x.fillStyle = opt.ground; x.fillRect(0, 0, W, H); } return x; });
    this.hc = new OffscreenCanvas(W, H);
    this.hx = this.hc.getContext('2d', { willReadFrequently: true }); this.hx.lineCap = 'round'; this.hx.lineJoin = 'round';
    this.hbase = 118;
    // where paint has gone down, so the bare ground can be left exactly the page's colour
    this.ground = opt.ground ? col(opt.ground) : null;
    if (this.ground) { this.kc = new OffscreenCanvas(W, H); this.kx = this.kc.getContext('2d', { willReadFrequently: true }); this.kx.lineCap = 'round'; this.kx.lineJoin = 'round'; this.kx.strokeStyle = '#fff'; this.kx.fillStyle = '#fff'; }
    // the bare ground has a little tooth of its own
    const id = this.hx.createImageData(W, H), d = id.data, r = rng((opt.seed || 1) + 99), n = noise2((opt.seed || 1) + 5);
    for (let y = 0, k = 0; y < H; y++) for (let x = 0; x < W; x++, k += 4) {
      const v = 96 + (r() - .5) * 10 + (n(x / 3.1, y / 3.1) - .5) * 14 + (n(x / 40, y / 40) - .5) * 8;
      d[k] = d[k + 1] = d[k + 2] = v; d[k + 3] = 255;
    }
    this.hx.putImageData(id, 0, 0);
  }

  // layer: {mask(x,y)->0..1, color(x,y,variant,q,q2)->[r,g,b], dir(x,y)->angle, box:[x0,y0,x1,y1], passes:[...]}
  // pass:  {w, len, gap, cover (number or fn), size(x,y) (scales w and len), over (px a stroke may run
  //         past the mask), wob, jl/jh/js (stroke colour jitter), jl2/jh2 (second colour), bj (bristle
  //         jitter), dry (share of bristles left out), alpha, lift (extra height)}
  layer(L) {
    const { W, H } = this, R = this.rand, mask = L.mask || (() => 1);
    const [bx0, by0, bx1, by1] = L.box || [0, 0, W, H];
    for (const p of L.passes) {
      const gap = p.gap, pts = [];
      for (let gy = by0 - gap; gy < by1 + gap; gy += gap) for (let gx = bx0 - gap; gx < bx1 + gap; gx += gap) {
        const x = gx + (R() - .5) * gap * 1.4, y = gy + (R() - .5) * gap * 1.4, r1 = R();
        const cov = typeof p.cover === 'function' ? p.cover(x, y) : (p.cover ?? 1);
        if (r1 > cov) continue;
        if (mask(x, y) < (p.thresh ?? .5)) continue;
        pts.push(x, y);
      }
      // shuffle so strokes overlap in no particular order (unless the pass wants top-to-bottom)
      const n = pts.length / 2, order = new Int32Array(n);
      for (let i = 0; i < n; i++) order[i] = i;
      if (!p.ordered) for (let i = n - 1; i > 0; i--) { const j = (R() * (i + 1)) | 0, t = order[i]; order[i] = order[j]; order[j] = t; }
      for (let i = 0; i < n; i++) this._stroke(pts[order[i] * 2], pts[order[i] * 2 + 1], L, p, mask);
    }
  }

  _stroke(x, y, L, p, mask) {
    const R = this.rand;
    const sz = p.size ? p.size(x, y) : 1;
    const w = p.w * sz * (.72 + .56 * R()), len = p.len * sz * (.65 + .7 * R());
    const step = Math.max(2, w * .4), wob = p.wob ?? .3, over = p.over ?? w * .5;
    const da = (R() - .5) * wob, curl = (R() - .5) * (p.curl ?? .004);
    const dirf = p.dir || L.dir, a0 = dirf(x, y) + da, half = len / 2;
    const run = sign => {
      const out = []; let px = x, py = y, pa = a0 + (sign < 0 ? Math.PI : 0), o = 0;
      for (let d = 0; d < half; d += step) {
        let a = dirf(px, py) + da + curl * d * sign;
        if (Math.cos(a - pa) < 0) a += Math.PI;
        px += Math.cos(a) * step; py += Math.sin(a) * step; pa = a;
        if (mask(px, py) < .5) { o += step; if (o > over) break; }
        out.push(px, py);
      }
      return out;
    };
    const bw = run(-1), fw = run(1), P = [];
    for (let i = bw.length - 2; i >= 0; i -= 2) P.push(bw[i], bw[i + 1]);
    P.push(x, y); for (let i = 0; i < fw.length; i++) P.push(fw[i]);
    const q = R(), q2 = R();
    const dl = (R() - .5) * 2 * (p.jl ?? .06), dh = (R() - .5) * 2 * (p.jh ?? .05), ds = (R() - .5) * 2 * (p.js ?? .08);
    const dl2 = dl + (R() - .5) * 2 * (p.jl2 ?? .09), dh2 = dh + (R() - .5) * 2 * (p.jh2 ?? .09);
    if (P.length < 4) return;
    const cols = this.vars.map(v => { const c = col(L.color(x, y, v, q, q2)); return [tweak(c, dl, dh, ds), tweak(c, dl2, dh2, ds)]; });
    this._bristles(P, w, cols, p);
  }

  // an explicit stroke: from a point, at an angle. colors: variant -> colour
  mark(x, y, ang, len, w, colors, p = {}) {
    const R = this.rand, n = Math.max(2, Math.round(len / Math.max(2, w * .4))), P = [], bend = (p.bend ?? 0) + (R() - .5) * (p.wob ?? .1);
    let px = x - Math.cos(ang) * len / 2, py = y - Math.sin(ang) * len / 2, a = ang - bend / 2;
    for (let i = 0; i <= n; i++) { P.push(px, py); a += bend / n; px += Math.cos(a) * len / n; py += Math.sin(a) * len / n; }
    const dl = (R() - .5) * 2 * (p.jl ?? .05), dl2 = dl + (R() - .5) * 2 * (p.jl2 ?? .08), dh = (R() - .5) * 2 * (p.jh ?? .03);
    const cols = this.vars.map(v => { const c = col(typeof colors === 'function' ? colors(v) : colors); return [tweak(c, dl, dh, 0), tweak(c, dl2, dh, 0)]; });
    this._bristles(P, w, cols, p);
  }

  _bristles(P, w, cols, p) {
    const R = this.rand, n = P.length / 2, nb = clamp(Math.round(w / (p.fine ?? 2.2)), 2, 34) | 0;
    const nx = new Float32Array(n), ny = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
      let dx = P[b * 2] - P[a * 2], dy = P[b * 2 + 1] - P[a * 2 + 1]; const l = Math.hypot(dx, dy) || 1;
      nx[i] = -dy / l; ny[i] = dx / l;
    }
    const lw = Math.max(1.1, w / nb * 1.9), ph = R() * 6.28, fr = .6 + R() * 1.6;
    const hb = this.hbase + (R() - .5) * 26 + (p.lift || 0), dry = p.dry ?? 0, bj = p.bj ?? .14, alpha = p.alpha ?? 1;
    const taper = p.taper ?? .38, rag = p.rag ?? 1, trim = p.trim ?? .17;
    for (const x of this.cx) { x.lineWidth = lw; x.globalAlpha = alpha; }
    this.hx.lineWidth = lw; if (this.kx) this.kx.lineWidth = lw;
    const hk = p.hk ?? 1;
    for (let b = 0; b < nb; b++) {
      const e = nb > 1 ? b / (nb - 1) * 2 - 1 : 0, ae = Math.abs(e), off = e * w * .5;
      const r0 = R(), r1 = R(), r2 = R(), r3 = R(), r4 = R();
      if (r4 < dry) continue;
      const i0 = Math.floor((r0 * .2 * rag + ae * ae * trim) * n), i1 = n - 1 - Math.floor((r1 * .26 * rag + ae * ae * trim) * n);
      if (i1 - i0 < 1) continue;
      const path = new Path2D();
      for (let i = i0; i <= i1; i++) {
        const env = (1 - taper) + taper * Math.sin(Math.PI * i / (n - 1));
        const px = P[i * 2] + nx[i] * off * env, py = P[i * 2 + 1] + ny[i] * off * env;
        if (i === i0) path.moveTo(px, py); else path.lineTo(px, py);
      }
      const t = .5 + .5 * Math.sin(e * fr * 3 + ph), bl = 1 + (r2 - .5) * bj;
      for (let v = 0; v < cols.length; v++) {
        const c0 = cols[v][0], c1 = cols[v][1];
        this.cx[v].strokeStyle = `rgb(${clamp((c0[0] + (c1[0] - c0[0]) * t) * bl, 0, 255) | 0},${clamp((c0[1] + (c1[1] - c0[1]) * t) * bl, 0, 255) | 0},${clamp((c0[2] + (c1[2] - c0[2]) * t) * bl, 0, 255) | 0})`;
        this.cx[v].stroke(path);
      }
      const hv = clamp(hb + (44 * ae * ae * ae + (r3 - .5) * 46) * hk, 0, 255) | 0;
      this.hx.strokeStyle = `rgb(${hv},${hv},${hv})`;
      this.hx.stroke(path);
      if (this.kx) this.kx.stroke(path);
    }
  }

  // a round dab (stars, lamps): colour per variant, or null to leave that variant alone
  dot(x, y, r, colors, lift = 30) {
    this.vars.forEach((v, i) => {
      const c = typeof colors === 'function' ? colors(v) : colors; if (!c) return;
      const k = col(c), cx = this.cx[i];
      cx.globalAlpha = 1; cx.fillStyle = `rgb(${k[0] | 0},${k[1] | 0},${k[2] | 0})`;
      cx.beginPath(); cx.ellipse(x, y, r, r * (.8 + this.rand() * .3), this.rand() * 3, 0, 6.3); cx.fill();
    });
    const h = clamp(this.hbase + lift, 0, 255) | 0;
    this.hx.fillStyle = `rgb(${h},${h},${h})`; this.hx.beginPath(); this.hx.arc(x, y, r, 0, 6.3); this.hx.fill();
    if (this.kx) { this.kx.beginPath(); this.kx.arc(x, y, r, 0, 6.3); this.kx.fill(); }
  }

  // Light the paint. Returns the finished canvases, in variant order.
  finish(opt = {}) {
    const { W, H } = this, K = opt.relief ?? .011, spec = opt.spec ?? .5, grain = opt.grain ?? 5;
    const hd = this.hx.getImageData(0, 0, W, H).data, h = new Float32Array(W * H), hb = new Float32Array(W * H);
    for (let i = 0, k = 0; i < W * H; i++, k += 4) h[i] = hd[k];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, l = x > 0 ? i - 1 : i, r2 = x < W - 1 ? i + 1 : i, u = y > 0 ? i - W : i, dn = y < H - 1 ? i + W : i;
      hb[i] = (h[i] * 4 + h[l] + h[r2] + h[u] + h[dn]) / 8;
    }
    // coverage, spread a few pixels so the relief at a stroke's edge survives
    let cov = null;
    if (this.kx) {
      const kd = this.kx.getImageData(0, 0, W, H).data; cov = new Float32Array(W * H); let tmp = new Float32Array(W * H);
      for (let i = 0, k = 3; i < W * H; i++, k += 4) cov[i] = kd[k] / 255;
      for (let pass = 0; pass < 2; pass++) {
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; tmp[i] = (cov[i] + cov[x > 0 ? i - 1 : i] + cov[x < W - 1 ? i + 1 : i]) / 3; }
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; cov[i] = (tmp[i] + tmp[y > 0 ? i - W : i] + tmp[y < H - 1 ? i + W : i]) / 3; }
      }
    }
    const G = this.ground, r = rng(7);
    return this.cv.map((c, vi) => {
      const x = this.cx[vi], id = x.getImageData(0, 0, W, H), d = id.data;
      for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) {
        const i = y * W + xx, k = i * 4;
        if (this.transparent) { if (d[k + 3] === 0) continue; if (opt.alpha) d[k + 3] = d[k + 3] * clamp(opt.alpha(xx, y)); }
        const gx = hb[xx < W - 1 ? i + 1 : i] - hb[xx > 0 ? i - 1 : i], gy = hb[y < H - 1 ? i + W : i] - hb[y > 0 ? i - W : i];
        const dd = clamp((gx * .55 + gy * .7) * K, -.34, .42), n = (r() - .5) * grain;
        const m = 1 + dd, s = dd > 0 ? dd * dd * spec * 255 : 0;
        if (cov) {
          const t = clamp(cov[i] * 3);
          if (t === 0) { d[k] = G[0]; d[k + 1] = G[1]; d[k + 2] = G[2]; continue; }
          d[k] = lerp(G[0], clamp(d[k] * m + s + n, 0, 255), t); d[k + 1] = lerp(G[1], clamp(d[k + 1] * m + s + n, 0, 255), t); d[k + 2] = lerp(G[2], clamp(d[k + 2] * m + s + n, 0, 255), t);
          continue;
        }
        d[k] = clamp(d[k] * m + s + n, 0, 255); d[k + 1] = clamp(d[k + 1] * m + s + n, 0, 255); d[k + 2] = clamp(d[k + 2] * m + s + n, 0, 255);
      }
      x.putImageData(id, 0, 0);
      return c;
    });
  }
}

// the page's ground colour: every painting starts from it, and the stylesheet uses the same value
const PAPER = '#ECEDE1';

g.Paint = { PAPER, Painter, rng, clamp, lerp, sstep, hex, col, mix, ramp, tweak, noise2, fbm, cells, raster, region };
})(globalThis);
