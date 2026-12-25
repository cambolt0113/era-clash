/* The land of a Conquest match: where the bases, rivers, bridges, roads, hills and woods are, and how to get from one place to another
   on foot or by ship. Everything is made from one number (the seed), so a saved match finds its map again.

   EraWays({ WX, WY, KIND, BW, more }).make(seed) returns (more: how many deposits every home has near it, 0 or 2)
     sites   [x, y, kind]: homes 0-3 in the corners (north-west, south-east, north-east, south-west), 4-7 gold mines and fortresses between
             neighbours, 8-11 the farm and 12-15 the war camp of each home, 16 the Ancient Wonder on its island,
             17 and up the deposits: one for each home (home 0, 1, 2, 3), then the second ones
     arms    the rivers: { p: [[x, y, half width], ...], kind }. A ring around the island, four arms from the ring to the edges of the map,
             and a creek with a harbor for every home
     br      bridges: [x, y, half length, cos, sin] of the direction you walk over them
     ways    roads: [from, to, points]
     terr    things in the way: { x, y, r, kind }
     deep(x, y)          distance to the shore: below 0 in the water
     deck(x, y, k)       the bridge at a point (k: how far inside its edge)
     free(...)           can somebody walk there in a straight line
     field(x, y, far)    how far it is on foot to that point from everywhere
     follow, trip, walk  the next stretch of a way, a field for a short trip, the distance between two points
     goal(x, y)          the field to a point an army was sent to
     lane, sail, beat    the middle of the rivers as points with neighbours: what ships sail along */
(root => {
const { hypot, sin, cos, min, max, abs, floor, round, PI, atan2, ceil, sqrt } = Math, clamp = (v, a, b) => max(a, min(b, v));
const rng = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
/* what belongs to each home: 0 NW, 1 SE, 2 NE, 3 SW. SIDE: the four borders between neighbours, and the edge of the map each one runs to */
const SIDE = [[0, 2, 'n'], [1, 3, 's'], [0, 3, 'w'], [1, 2, 'e']], WON = 16;

function EraWays({ WX, WY, KIND, BW, more = 0 }) {
  const homeOf = i => i < 4 ? i : i < 8 ? -1 : i < 16 ? i % 4 : i === 16 ? 4 : (i - 17) % 4, U = WX / 148; /* U: this map compared with the small one */
  const C = .5, GX = round(WX / C) + 1, GY = round(WY / C) + 1; /* the grid of depths */
  const NX = WX + 1, NY = WY + 1, ST = Int32Array.from([1, -1, NX, -NX, NX + 1, 1 - NX, NX - 1, -1 - NX]); /* the grid for walking: one point a step */
  const R = s => KIND[s[2]].R, d2 = (a, b) => hypot(a[0] - b[0], a[1] - b[1]);

  /* ---- the bases ---- */
  function bases(r, R0) {
    const NEXT = [[0, 2], [1, 3], [0, 3], [1, 2]];
    for (let n = 0; n < 4000; n++) {
      const H = [[r(14, 26), r(14, 25)], [WX - r(14, 26), WY - r(14, 25)], [WX - r(14, 26), r(14, 25)], [r(14, 26), WY - r(14, 25)]], gold = R0() < .5;
      const mid = NEXT.map(([a, b], i) => { const p = H[a], q = H[b], u = r(.4, .6), top = i < 2; return [p[0] + (q[0] - p[0]) * u + (top ? r(-6, 6) : r(-5, 13) * (p[0] < WX / 2 ? 1 : -1)), p[1] + (q[1] - p[1]) * u + (top ? r(-5, 13) * (p[1] < WY / 2 ? 1 : -1) : r(-5, 5)), top === gold ? 'gold' : 'cap'] });
      if (NEXT.some(([a, b], i) => { const x = d2(H[a], mid[i]), y = d2(H[b], mid[i]); return min(x, y) < 29 || abs(x - y) > 13 })) continue;
      const l = [...H.map(h => [...h, 'home']), ...mid], inside = (x, y) => x > 11 && y > 11 && x < WX - 11 && y < WY - 11, clear = (x, y, k) => inside(x, y) && l.every(q => d2(q, [x, y]) > k);
      if (l.some(([x, y], i) => !inside(x, y) || l.some((q, j) => j < i && d2(q, [x, y]) < 24))) continue;
      let w = null, wv = 12; for (let t = 0; t < 80; t++) { const x = r(WX / 2 - 15, WX / 2 + 15), y = r(WY / 2 - 12, WY / 2 + 12); if (!clear(x, y, 29)) continue; const h = H.map(g => d2(g, [x, y])), v = max(...h) - min(...h); if (v < wv) { wv = v; w = [x, y, 'won'] } } if (!w) continue;
      /* a farm and a war camp for each home, clearly nearer to it than to any other, and well away from the island */
      let ok = true; for (const k of ['food', 'camp']) for (const h of H) { let q = null; for (let t = 0; t < 70 && !q; t++) { const a = r(0, 6.28), v = r(23, 33), x = h[0] + cos(a) * v, y = h[1] + sin(a) * v; if (clear(x, y, 21.5) && d2(w, [x, y]) > 26 && H.every(g => g === h || d2(g, [x, y]) > v + 9)) q = [x, y, k] } if (q) l.push(q); else ok = false }
      if (!ok) continue; l.push(w);
      /* deposits: the first of every home about as far as its farm, the second further out. Never closer to another home, but not far from the border either */
      for (let k = 0; k < more && ok; k++) for (const h of H) { let q = null; for (let t = 0; t < 160 && !q; t++) { const a = r(0, 6.28), v = k ? r(38, 58) : r(26, 44), x = h[0] + cos(a) * v, y = h[1] + sin(a) * v; if (clear(x, y, 20.5) && d2(w, [x, y]) > 25 && H.every(g => g === h || d2(g, [x, y]) > v + 5)) q = [x, y, 'ore'] } if (q) l.push(q); else ok = false }
      if (!ok) continue; return l.map(([x, y, k]) => [round(x * 10) / 10, round(y * 10) / 10, k]);
    }
    return null;
  }

  /* ---- the rivers ---- */
  const noise = R0 => { const n = 24, v = Array.from({ length: n * n }, R0), s = u => u * u * (3 - 2 * u); return (x, y) => { const i = floor(x), j = floor(y), u = s(x - i), w = s(y - j), q = (a, b) => v[((a % n + n) % n) + ((b % n + n) % n) * n]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - w) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * w } };
  /* the cheapest way over the walking grid. cost: per step at a point, 0 = closed */
  function trace(from, goal, cost) {
    const N = NX * NY, g = new Float32Array(N).fill(1e9), prev = new Int32Array(N).fill(-1), seen = new Float32Array(N).fill(-1), H = heap(); for (const [x, y] of from) { const i = round(x) + round(y) * NX; g[i] = 0; H.push(0, i) }
    for (;;) { const i = H.pop(); if (i < 0) return null; const x = i % NX, y = i / NX | 0, G = H.key; if (G > g[i] + 1e-4) continue; if (goal(x, y)) { const o = []; for (let k = i; k >= 0; k = prev[k]) o.push([k % NX, k / NX | 0]); return o.reverse() }
      for (let k = 0; k < 8; k++) { const a = x + DX[k], b = y + DY[k]; if (a < 0 || b < 0 || a >= NX || b >= NY) continue; const j = a + b * NX; let c = seen[j]; if (c < 0) c = seen[j] = cost(a, b); if (!c) continue; const v = G + c * DL[k]; if (v < g[j] - 1e-4) { g[j] = v; prev[j] = i; H.push(v, j) } } }
  }
  const smooth = (l, n, loop) => { for (; n > 0; n--) l = l.map((p, i) => { if (!loop && (!i || i === l.length - 1)) return p; const a = l[(i - 1 + l.length) % l.length], b = l[(i + 1) % l.length]; return [(a[0] + p[0] * 2 + b[0]) / 4, (a[1] + p[1] * 2 + b[1]) / 4] }); return l };
  /* the same line with points d apart */
  const even = (l, d) => { const o = [l[0]]; let left = d; for (let i = 1; i < l.length; i++) { let [x, y] = l[i - 1]; const [X, Y] = l[i]; let L = hypot(X - x, Y - y); while (L >= left && L > 1e-6) { x += (X - x) * left / L; y += (Y - y) * left / L; L -= left; left = d; o.push([x, y]) } left -= L } return o };
  /* lets a line swing from side to side, as far as there is room: room(x, y) is how far it may move there */
  function sway(l, r, room) {
    const w = r(24, 31), ph = r(0, 6.28), n = l.length; let s = 0; return l.map((p, i) => { const a = l[max(0, i - 2)], b = l[min(n - 1, i + 2)], L = hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L; if (i) s += hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]); const end = min(1, s / 9), v = sin(s / w * PI * 2 + ph) * end, A = clamp(room(p[0] + nx * v * 3, p[1] + ny * v * 3) + abs(v) * 3, 0, 6.5); return [p[0] + nx * v * A, p[1] + ny * v * A] });
  }
  function* rivers(S, r, R0) {
    const w = S[WON], own = S.map((s, i) => homeOf(i)), turn = R0() < .5; SIDE.forEach(([a, b], i) => { own[4 + i] = turn ? [0, 1, 3, 2][i] : [2, 3, 0, 1][i] }); /* every home gets one of the two places next to it on its own shore */
    const n1 = noise(R0), arms = [], W = 2.5, N = NX * NY;
    /* tables: how far every point is from the bases of each home (4: the island), and from each river */
    const own1 = Array.from({ length: 5 }, () => new Float32Array(N).fill(1e9)); S.forEach((s, i) => { const l = own1[own[i]], q = R(s); for (let y = 0, k = 0; y < NY; y++) for (let x = 0; x < NX; x++, k++) { const v = sqrt((s[0] - x) ** 2 + (s[1] - y) ** 2) - q; if (v < l[k]) l[k] = v } });
    const all = new Float32Array(N), nis = new Float32Array(N); for (let k = 0; k < N; k++) { nis[k] = min(own1[0][k], own1[1][k], own1[2][k], own1[3][k]); all[k] = min(nis[k], own1[4][k]) }
    const get = (g, x, y) => { x = clamp(x, 0, NX - 1.001); y = clamp(y, 0, NY - 1.001); const i = x | 0, j = y | 0, u = x - i, v = y - j, q = i + j * NX; return (g[q] * (1 - u) + g[q + 1] * u) * (1 - v) + (g[q + NX] * (1 - u) + g[q + NX + 1] * u) * v };
    const far = (x, y) => get(all, x, y), stamp = a => { const g = a.g = new Float32Array(N).fill(12), M = 14; for (let i = 0; i < a.p.length; i += 2) { const [x, y, w] = a.p[i]; for (let j = max(0, ceil(y - M)); j <= min(NY - 1, y + M); j++) for (let k = max(0, ceil(x - M)); k <= min(NX - 1, x + M); k++) { const v = sqrt((k - x) ** 2 + (j - y) ** 2) - w; if (v < g[j * NX + k]) g[j * NX + k] = v } } arms.push(a) }, off = (x, y, l = arms) => { let m = 12; for (const a of l) m = min(m, get(a.g, x, y)); return m };
    /* the ring around the island */
    const p1 = r(0, 6.28), p2 = r(0, 6.28), rad = a => 12.6 + 1.3 * sin(a * 2 + p1) + .8 * sin(a * 3 + p2), ring = []; for (let i = 0; i < 160; i++) { const a = i / 160 * PI * 2; ring.push([w[0] + cos(a) * rad(a), w[1] + sin(a) * rad(a)]) } const re = even([...ring, ring[0]], .5); stamp({ kind: 'ring', loop: true, p: re.map(p => [...p, W]) }); if (re.some(([x, y]) => get(nis, x, y) < W + 4.4)) return null;
    /* arms: from the ring to the edge, along the border between two neighbours */
    const near = (x, y, h) => own1[h][x + y * NX];
    for (const [a, b, e] of SIDE) { yield;
      const cost = (x, y) => { const A = near(x, y, a), B = near(x, y, b), q = far(x, y); if (q < W + 5.2 || hypot(x - w[0], y - w[1]) < 13) return 0; const o = [0, 1, 2, 3].every(h => h === a || h === b || near(x, y, h) > min(A, B) - 2); return o ? 1 + 2.6 * n1(x / 8, y / 8) + abs(A - B) * .22 : 0 };
      const ang = { n: -PI / 2, s: PI / 2, w: PI, e: 0 }[e], st = [-.5, -.25, 0, .25, .5].map(v => [w[0] + cos(ang + v) * (rad(ang + v) + 1.4), w[1] + sin(ang + v) * (rad(ang + v) + 1.4)]);
      const l = trace(st, (x, y) => e === 'n' ? y < 1 : e === 's' ? y > WY - 1 : e === 'w' ? x < 1 : x > WX - 1, cost); if (!l) return null;
      const f = l[0], fa = atan2(f[1] - w[1], f[0] - w[0]), root = [w[0] + cos(fa) * rad(fa), w[1] + sin(fa) * rad(fa)], z = l[l.length - 1], end = e === 'n' ? [z[0], -8] : e === 's' ? [z[0], WY + 8] : e === 'w' ? [-8, z[1]] : [WX + 8, z[1]];
      let m = even(smooth([root, ...l, end], 14), .5); m = even(smooth(sway(m, r, (x, y) => min(far(x, y) - W - 4.7, min(x, y, WX - x, WY - y) < 0 ? 0 : 9, off(x, y, [arms[0]]) - W - 3)), 8), .5);
      /* it widens here and there */
      const q = r(0, 6.28), L = m.length; m = m.map(([x, y], i) => [x, y, min(W + .7 * sin(i * .055 + q) + .3, i > 12 ? far(x, y) - 4.3 : W)]); if (m.some(([x, y, v], i) => v < 1.8 || get(nis, x, y) < v + 4.2 || i > 40 && off(x, y) < v + 5)) return null; stamp({ kind: 'arm', a, b, p: m });
    }
    /* creeks: from an arm to a harbor close to every home, and not through the middle of its land */
    for (let h = 0; h < 4; h++) { yield;
      const s = S[h], y = SIDE.map((q, i) => [q, i + 1]).filter(([q]) => q[0] === h || q[1] === h).map(q => q[1]), w0 = 1.9, basin = R(s) + 7.9, hit = (x, y) => off(x, y, [arms[y0]]) < 0; let y0 = 0, best = null, bv = 1e9;
      for (y0 of y) { const st = []; for (let i = 0; i < 24; i++) { const a = i / 24 * PI * 2, x = s[0] + cos(a) * basin, z = s[1] + sin(a) * basin; if (x > 8 && z > 8 && x < WX - 8 && z < WY - 8 && far(x, z) > 6.6 && off(x, z) > 9) st.push([x, z]) } if (!st.length) continue;
        const oth = arms.filter((_, i) => i !== y0), l = trace(st, hit, (x, z) => far(x, z) < w0 + 4.6 || x < 6 || z < 6 || x > WX - 6 || z > WY - 6 || off(x, z, oth) < w0 + 6 || hypot(x - s[0], z - s[1]) < basin - 1 ? 0 : 1 + 1.8 * n1(x / 7 + 40, z / 7)); if (!l) continue; if (l.length < bv && l.length > 9) { bv = l.length; best = [l, y0] } }
      if (!best) return null; const [l, k] = best, z = l[l.length - 1]; let jn = null, jd = 1e9; for (const p of arms[k].p) { const v = hypot(p[0] - z[0], p[1] - z[1]); if (v < jd) { jd = v; jn = p } }
      let m = even(smooth([...l, [jn[0], jn[1]]], 10), .5); const c = m[0]; m = m.map(([x, y], i) => [x, y, w0 + max(0, 1.5 - i * .5 * .35) * 1.1]); if (m.some(([x, y, v]) => far(x, y) < v + 3.9)) return null; stamp({ kind: 'creek', h, to: k, p: m, basin: [c[0], c[1]] });
    }
    return { arms, own };
  }

  /* ---- depth: how far every point is from the shore ---- */
  function depths(arms) {
    const G = new Float32Array(GX * GY).fill(7), M = 10; for (const a of arms) for (let i = 0; i < a.p.length; i += 2) { const [x, y, w] = a.p[i], x0 = max(0, ceil((x - M) / C)), x1 = min(GX - 1, floor((x + M) / C)), y0 = max(0, ceil((y - M) / C)), y1 = min(GY - 1, floor((y + M) / C)); for (let j = y0; j <= y1; j++) for (let k = x0; k <= x1; k++) { const dx = k * C - x, dy = j * C - y, q = dx * dx + dy * dy, o = G[j * GX + k] + w; if (o > 0 && q < o * o) G[j * GX + k] = sqrt(q) - w } }
    return G;
  }

  /* ---- all of it ---- */
/* steps(seed) does it a little at a time: call next() until done */
  function* steps(seed) { for (let k = seed | 0; ; k = k * 31 + 7 | 0) { const m = yield* attempt(k); if (m) return m } }
  function make(seed) { const g = steps(seed); for (;;) { const q = g.next(); if (q.done) return q.value } }
  function* attempt(seed) {
    const R0 = rng(seed), r = (a, b) => a + R0() * (b - a), S = bases(r, R0); if (!S) return null; let riv = null; for (let i = 0; i < 4 && !riv; i++) riv = yield* rivers(S, r, R0); if (!riv) return null; yield;
    const { arms, own } = riv, G = depths(arms); yield;
    const deep = (x, y) => { x = clamp(x / C, 0, GX - 1.001); y = clamp(y / C, 0, GY - 1.001); const i = x | 0, j = y | 0, u = x - i, v = y - j, q = i + j * GX; return (G[q] * (1 - u) + G[q + 1] * u) * (1 - v) + (G[q + GX] * (1 - u) + G[q + GX + 1] * u) * v };
    /* ---- bridges: two over every arm, one from the island to every home's land, one over every creek ---- */
    const br = [], far = (x, y) => S.reduce((m, s) => min(m, hypot(s[0] - x, s[1] - y) - R(s)), 1e9);
    const span = (a, i) => { /* a bridge over arm a at its point i, or null */
      const n = a.p.length, g = k => a.p[a.loop ? (k + n) % n : clamp(k, 0, n - 1)], [x, y] = g(i), p = g(i - 5), q = g(i + 5), L = hypot(q[0] - p[0], q[1] - p[1]), c = -(q[1] - p[1]) / L, s = (q[0] - p[0]) / L; if (x < 7 || y < 7 || x > WX - 7 || y > WY - 7) return null;
      let l = 0; for (const e of [-1, 1]) for (const v of [-BW, 0, BW]) { let u = 1; while (u < 7.5 && deep(x + c * u * e - s * v, y + s * u * e + c * v) < .3) u += .25; if (u >= 7.5) return null; l = max(l, u) } l += .4;
      for (const e of [-1, 1]) for (const u of [l + 1, l + 2.2]) for (const v of [-BW, 0, BW]) if (deep(x + c * u * e - s * v, y + s * u * e + c * v) < .9) return null;
      for (const e of [-1, 1]) if (far(x + c * l * e, y + s * l * e) < 2.6) return null; if (br.some(b => hypot(b[0] - x, b[1] - y) < 11)) return null; return [x, y, l, c, s] };
    const pick = (a, i0, i1, val) => { let b = null, bv = 1e9; for (let i = round(i0); i < i1; i += 2) { const q = span(a, i); if (q) { const v = val(i) + q[2] * 2.2; if (v < bv) { bv = v; b = q } } } if (b) br.push(b); return !!b };
    for (const a of arms) { const n = a.p.length; if (a.kind === 'arm') { const lo = 20, hi = n - 30, t1 = lo + (hi - lo) * r(.2, .34), t2 = lo + (hi - lo) * r(.68, .82); if (!pick(a, lo, (lo + hi) / 2, i => abs(i - t1) * .08) || !pick(a, (lo + hi) / 2, hi, i => abs(i - t2) * .08)) return null } else if (a.kind === 'creek') { const t = n * r(.45, .65); pick(a, 10, n - 14, i => abs(i - t) * .06) } }
    for (let h = 0; h < 4; h++) { const a = arms[0], n = a.p.length, w = S[WON], t = atan2(S[h][1] - w[1], S[h][0] - w[0]); if (!pick(a, 0, n, i => { let v = atan2(a.p[i][1] - w[1], a.p[i][0] - w[0]) - t; v = abs(atan2(sin(v), cos(v))); return v > .9 ? 1e6 : v * 14 }) || br[br.length - 1][5]) return null; const b = br[br.length - 1]; let v = atan2(b[1] - w[1], b[0] - w[0]) - t; if (abs(atan2(sin(v), cos(v))) > .9) return null }
    yield; const deck = (x, y, k = 0, e = 0) => { for (const b of br) { const dx = x - b[0], dy = y - b[1]; if (dx > 9 || dx < -9 || dy > 9 || dy < -9) continue; if (abs(dy * b[3] - dx * b[4]) < BW - k && abs(dx * b[3] + dy * b[4]) < b[2] + e) return b } return null }; /* e: how far past its ends */
    /* ---- walking ---- */
    const terr = [], land = new Uint8Array(NX * NY), survey = () => {
      const box = (x, y, q, f) => { for (let j = max(0, ceil(y - q)); j <= min(NY - 1, y + q); j++) for (let i = max(0, ceil(x - q)); i <= min(NX - 1, x + q); i++) if (f(i - x, j - y)) land[i + j * NX] = 1 };
      for (let y = 0, i = 0; y < NY; y++) for (let x = 0; x < NX; x++, i++) land[i] = G[y * 2 * GX + x * 2] > .75 ? 1 : 0;
      for (const t of terr) { const q = t.r + .55; for (let j = max(0, ceil(t.y - q)); j <= min(NY - 1, t.y + q); j++) for (let i = max(0, ceil(t.x - q)); i <= min(NX - 1, t.x + q); i++) if (hypot(t.x - i, t.y - j) < q) land[i + j * NX] = 0 }
      for (const b of br) box(b[0], b[1], b[2] + 2, (dx, dy) => abs(dy * b[3] - dx * b[4]) < BW - .55 && abs(dx * b[3] + dy * b[4]) < b[2] + 1) }; survey();
    /* how far it is to (x, y) from everywhere, on foot. Water has a number too (the way out), but no way leads through it. far: how far to look */
    function field(x, y, far = 1e9) {
      const f = new Int32Array(NX * NY).fill(1e9), Q = TRAY; for (const t of Q) t.length = 0; let q = clamp(round(x), 1, NX - 2) + clamp(round(y), 1, NY - 2) * NX;
      for (let i = 0; i < NX; i++) f[i] = f[i + NX * (NY - 1)] = -1; for (let i = 0; i < NX * NY; i += NX) f[i] = f[i + NX - 1] = -1; /* nobody gets past the edge */
      if (!land[q]) { let b = -1, bd = 1e9; const X = q % NX, Y = q / NX | 0; for (let j = max(0, Y - 9); j <= min(NY - 1, Y + 9); j++) for (let i = max(0, X - 9); i <= min(NX - 1, X + 9); i++) if (land[i + j * NX]) { const v = hypot(i - x, j - y); if (v < bd) { bd = v; b = i + j * NX } } if (b >= 0) q = b }
      /* steps cost 5 or 7 (over a corner), 8 or 11 in water: small whole numbers, so points wait in 32 trays instead of a sorted list */
      f[q] = 0; Q[0].push(q); far *= 5; for (let v = 0, left = 1; left && v <= far; v++) { const T = Q[v & 31]; for (let n = 0; n < T.length; n++) { const i = T[n]; left--; if (f[i] !== v) continue; const dry = land[i]; for (let k = 0; k < 8; k++) { const j = i + ST[k], o = f[j]; if (o <= v) continue; const wet = !land[j]; if (!dry && !wet) continue; const u = v + (k < 4 ? wet ? 8 : 5 : wet ? 11 : 7); if (u < o) { f[j] = u; left++; Q[u & 31].push(j) } } } T.length = 0 }
      if (far < 1e9) for (let i = 0; i < f.length; i++) if (f[i] > far) f[i] = 1e9; /* past the rim the numbers are not final */
      return f }
    const at = (f, x, y) => f[clamp(round(x), 1, NX - 2) + clamp(round(y), 1, NY - 2) * NX] / 5;
    /* nothing but land and bridges between two points, for somebody of size r */
    const free = (x, y, X, Y, r = .4) => { const L = hypot(X - x, Y - y), n = ceil(L / .55), dx = (X - x) / n, dy = (Y - y) / n; for (let i = 1; i <= n; i++) { const a = x + dx * i, b = y + dy * i; if (deep(a, b) < r && !deck(a, b, r * .5, 1)) return false } return true };
    /* a point at the water's edge moved up its own shore, until it is k from the water */
    const ashore = (x, y, k) => { for (let i = 0; i < 6; i++) { const d = deep(x, y); if (d >= k) break; const gx = deep(x + .5, y) - deep(x - .5, y), gy = deep(x, y + .5) - deep(x, y - .5), L = hypot(gx, gy) || 1; x += gx / L * (k - d + .02); y += gy / L * (k - d + .02) } return [x, y] };
    /* the next stretch of the way down a field: the farthest point of it that can be seen. id spreads a crowd over the width of the way */
    const follow = (f, x, y, r, id) => {
      let i = clamp(round(x), 1, NX - 2) + clamp(round(y), 1, NY - 2) * NX, bx = -1, by = 0; if (f[i] > 9e8) return null;
      for (let n = 0; n < 15; n++) { let b = -1, bv = f[i]; for (let k = 0; k < 8; k++) { const j = i + ST[k], v = f[j]; if (v >= 0 && v < bv && (land[j] || !land[i])) { bv = v; b = j } } if (b < 0) break; i = b; const X = i % NX, Y = i / NX | 0; if (free(x, y, X, Y, r)) { bx = X; by = Y } else if (n > 3) break }
      if (bx < 0) { /* the way starts around a corner, such as the rail of a bridge: the best point close by that can be walked to */ let bv = 1e9; const X = round(x), Y = round(y), f0 = f[clamp(X, 1, NX - 2) + clamp(Y, 1, NY - 2) * NX]; for (let j = max(1, Y - 4); j <= min(NY - 2, Y + 4); j++) for (let i = max(1, X - 4); i <= min(NX - 2, X + 4); i++) { const k = i + j * NX, L = hypot(i - x, j - y), v = f[k] / 5 + L * 1.1 + (f[k] < f0 ? 0 : 50); if (land[k] && L > .5 && v < bv && free(x, y, i, j, r)) { bv = v; bx = i; by = j } } if (bx < 0) return [i % NX, i / NX | 0]; return [bx, by] } const L = hypot(bx - x, by - y); if (L > 3) { const q = ((id * .618) % 1 - .5) * 2.4 / L, X = bx - (by - y) * q, Y = by + (bx - x) * q; if (free(x, y, X, Y, r)) return [X, Y] } return [bx, by] };
    /* fields to points that are no base, for short trips: the last ones are kept */
    const trips = new Map(), trip = (x, y) => { const k = round(x / 2) + round(y / 2) * 512; let f = trips.get(k); if (!f) { if (trips.size > 11) trips.delete(trips.keys().next().value); trips.set(k, f = field(round(x / 2) * 2, round(y / 2) * 2, 48)) } return f };
    /* fields to points an army was sent to, from anywhere on the map */
    const goals = new Map(), goal = (x, y) => { const k = round(x) + round(y) * 512; let f = goals.get(k); if (!f) { if (goals.size > 7) goals.delete(goals.keys().next().value); goals.set(k, f = field(round(x), round(y))) } return f };
    /* how far it is on foot between two points: at least as far as any base says it must be */
    const walk = (x, y, X, Y) => { let d = hypot(X - x, Y - y); const i = clamp(round(x), 1, NX - 2) + clamp(round(y), 1, NY - 2) * NX, j = clamp(round(X), 1, NX - 2) + clamp(round(Y), 1, NY - 2) * NX; for (const f of F) if (f) { const v = abs(f[i] - f[j]) / 5 - 1.5; if (v > d && v < 1e4) d = v } return d };
    const m = { seed, sites: S, own, arms, br, terr, deep, deck, field, at, free, land, NX, NY, ashore, follow, trip, goal, walk };
    /* every place can be reached, and the way there is about as long for everybody */
    yield; let F = [0, 1, 2, 3].map(h => field(S[h][0], S[h][1])); const D = (h, b) => at(F[h], S[b][0], S[b][1]); if (S.some((_, b) => D(0, b) > 1e8)) return null;
    { const w = [0, 1, 2, 3].map(h => D(h, WON)); if (max(...w) - min(...w) > 20 * U) return null; for (const q of [[8, 9, 10, 11], [12, 13, 14, 15]]) for (const b of q) if (D(b % 4, b) > 62) return null; for (let k = 0; k < more; k++) { const q = [0, 1, 2, 3].map(h => D(h, 17 + k * 4 + h)); if (max(...q) > (k ? 92 : 72) || max(...q) - min(...q) > 30) return null } const o = [4, 5, 6, 7].map(b => D(own[b], b)); if (max(...o) - min(...o) > 30 * U) return null }
    /* ---- a pond, then the roads: between neighbours, by the shortest way, and one road where two would run side by side ---- */
    const gap = (x, y, q, s = 0) => S.every(z => hypot(z[0] - x, z[1] - y) > R(z) + 2.6 + q + s) && terr.every(t => hypot(t.x - x, t.y - y) > t.r + q + 2.4) && deep(x, y) > q + 2.4 && br.every(b => [-1, 1].every(e => hypot(b[0] + b[3] * (b[2] + 2) * e - x, b[1] + b[4] * (b[2] + 2) * e - y) > q + 4)), put = (kind, lo, hi, n, X = [4, WX - 4], Y = [4, WY - 4], ok = () => true) => { for (let i = 0; i < 300 && n > 0; i++) { const q = r(lo, hi), x = r(...X), y = r(...Y); if (gap(x, y, q) && ok(x, y, q)) { terr.push({ x, y, r: q, kind }); n-- } } };
    put('lake', 2.2, 3.4, 1, [14, WX - 14], [14, WY - 14]); terr.push({ x: S[WON][0], y: S[WON][1], r: 2.8, kind: 'won' });
    const ways = [], trod = new Uint8Array(NX * NY), n2 = noise(R0), pairs = []; for (let a = 0; a < S.length; a++) for (let b = a + 1; b < S.length; b++) { const l = d2(S[a], S[b]); if (S.some((z, i) => i !== a && i !== b && d2(z, S[a]) ** 2 + d2(z, S[b]) ** 2 < l * l)) continue; pairs.push([a, b, l]) }
    { const lk = terr.filter(t => t.kind === 'lake'), cell = new Float32Array(NX * NY); for (let y = 0, i = 0; y < NY; y++) for (let x = 0; x < NX; x++, i++) { if (!land[i] || x < 2 || y < 2 || x > WX - 2 || y > WY - 2 || lk.some(t => hypot(t.x - x, t.y - y) < t.r + 1.9)) continue; const on = deck(x, y, -.3); if (on) { const v = abs((y - on[1]) * on[3] - (x - on[0]) * on[4]); cell[i] = v < .8 ? 1 : 0; if (!cell[i]) continue } else { const q = G[y * 2 * GX + x * 2]; cell[i] = 1 + 1.1 * n2(x / 6, y / 6) + max(0, 2.1 - q) * 1.6 } }
      for (const s of S) { const q = R(s) + 2.3; for (let j = ceil(s[1] - q); j <= s[1] + q; j++) for (let i = ceil(s[0] - q); i <= s[0] + q; i++) if (hypot(i - s[0], j - s[1]) < q && cell[i + j * NX]) cell[i + j * NX] += 1.4 }
      for (const [a, b] of pairs
        .sort((p, q) => p[2] - q[2])) { yield; const A = S[a], B = S[b], bx0 = min(A[0], B[0]) - 15, bx1 = max(A[0], B[0]) + 15, by0 = min(A[1], B[1]) - 15, by1 = max(A[1], B[1]) + 15, t = trace([S[a]], (x, y) => hypot(x - S[b][0], y - S[b][1]) < .8, (x, y) => { const i = x + y * NX; return x < bx0 || x > bx1 || y < by0 || y > by1 ? 0 : cell[i] ? trod[i] ? .45 : cell[i] : 0 }); if (!t || t.length > d2(S[a], S[b]) * 1.75 + 8) continue; for (const [x, y] of t) trod[x + y * NX] = 1;
        let l = [S[a].slice(0, 2), ...t.slice(1, -1), S[b].slice(0, 2)]; const s = smooth(l, 5); l = s.map((p, i) => { const on = br.find(q => hypot(q[0] - p[0], q[1] - p[1]) < q[2] + 1.2); if (!on) return p; const u = (p[0] - on[0]) * on[3] + (p[1] - on[1]) * on[4], v = clamp((p[1] - on[1]) * on[3] - (p[0] - on[0]) * on[4], -.25, .25); return [on[0] + u * on[3] - v * on[4], on[1] + u * on[4] + v * on[3]] }); ways.push([a, b, even(l, 1).concat([S[b].slice(0, 2)])]) } }
    yield; const near = new Uint8Array(NX * NY); for (const w of ways) for (const [x, y] of w[2]) for (let j = -4; j < 5; j++) for (let i = -4; i < 5; i++) { const a = round(x) + i, b = round(y) + j; if (a >= 0 && b >= 0 && a < NX && b < NY) near[a + b * NX] = max(near[a + b * NX], 9 - floor(hypot(i, j) * 2)) }
    const offRoad = (x, y, q) => near[round(x) + round(y) * NX] < 9 - (q + 1.6) * 2 || !near[round(x) + round(y) * NX];
    yield; put('hill', 1.7, 3, round((9 + R0() * 4) * U * U), undefined, undefined, offRoad); put('rock', .9, 1.8, round((10 + R0() * 4) * U * U), undefined, undefined, offRoad);
    for (let g = 0; g < 9 * U * U; g++) { const x = r(8, WX - 8), y = r(8, WY - 8); put('wood', 1, 1.9, 1 + round(R0() * 2), [x - 6, x + 6], [y - 6, y + 6], (x, y, q) => x > 2 && y > 2 && x < WX - 2 && y < WY - 2 && offRoad(x, y, q)) }
    yield; survey(); F = S.map(() => null); F[0] = field(S[0][0], S[0][1]); if (S.some(s => at(F[0], s[0], s[1]) > 1e8)) return null;
    /* the way to every base: made when somebody first asks, and one a step at the start of a match (ready) */
    const to = b => F[b] || (F[b] = field(S[b][0], S[b][1])); let nf = 1; Object.assign(m, { ways, F, to, ready: () => { if (nf < S.length) to(nf++) } });
    /* ---- where ships sail: the middle of the rivers, a point every step and a half, joined where rivers meet ---- */
    const lane = [], link = (a, b) => { if (a !== b && !lane[a].n.includes(b)) { lane[a].n.push(b); lane[b].n.push(a) } }, close = (x, y, l) => { let b = -1, bd = 1e9; for (const i of l) { const v = hypot(lane[i].x - x, lane[i].y - y); if (v < bd) { bd = v; b = i } } return b };
    for (const a of arms) { a.lane = []; let last = -1, end = a.p.length - (a.loop ? 2 : 0); const off = ([x, y]) => x < 1.8 || y < 1.8 || x > WX - 1.8 || y > WY - 1.8; while (end > 1 && off(a.p[end - 1])) end--; /* the part outside the map is no use to ships; where a bend only grazes the edge they keep inside */
      for (let i = 0; i < end; i += 3) { const w = a.p[i][2], x = clamp(a.p[i][0], 1.8, WX - 1.8), y = clamp(a.p[i][1], 1.8, WY - 1.8); if (deep(x, y) > -1.2) return null; lane.push({ x, y, w, n: [], i: lane.length }); a.lane.push(lane.length - 1); if (last >= 0) link(last, lane.length - 1); last = lane.length - 1 } if (a.loop) link(a.lane[0], last) }
    for (const a of arms) { if (a.kind === 'ring') continue; const e = a.kind === 'arm' ? a.lane[0] : a.lane[a.lane.length - 1], to = arms[a.kind === 'arm' ? 0 : a.to]; link(e, close(lane[e].x, lane[e].y, to.lane)) }
    /* steps by water from everywhere to one point of the lane */
    m.lane = lane; const sail = new Map(); m.sail = to => { let f = sail.get(to); if (f) return f; f = new Int16Array(lane.length).fill(9999); f[to] = 0; const q = [to]; for (let k = 0; k < q.length; k++) for (const n of lane[q[k]].n) if (f[n] === 9999) { f[n] = f[q[k]] + 1; q.push(n) } if (sail.size > 60) sail.clear(); sail.set(to, f); return f };
    m.berth = (x, y) => { let b = 0, bd = 1e9; for (const p of lane) { const v = hypot(p.x - x, p.y - y); if (v < bd) { bd = v; b = p.i } } return b }; m.port = S.map(s => m.berth(s[0], s[1]));
    /* the stretch a ship cruises on around a point of the lane: its two ends */
    const beats = new Map(); m.beat = to => { let b = beats.get(to); if (b) return b; const f = m.sail(to), l = lane.filter(p => f[p.i] === 4); if (!l.length) l.push(lane[to]); let bv = -1; for (const p of l) for (const q of l.concat(l.length < 2 ? [lane[to]] : [])) { const v = hypot(p.x - q.x, p.y - q.y); if (v > bv) { bv = v; b = [p.i, q.i] } } beats.set(to, b); return b };
    return m;
  }
  return { make, steps };
}
const TRAY = Array.from({ length: 32 }, () => []), DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1], DL = [1, 1, 1, 1, 1.4142, 1.4142, 1.4142, 1.4142];
/* a small binary heap of (key, number) */
function heap() {
  let K = new Float32Array(4096), V = new Int32Array(4096), n = 0; const h = { key: 0,
    push(k, v) { if (n === K.length) { const a = new Float32Array(n * 2), b = new Int32Array(n * 2); a.set(K); b.set(V); K = a; V = b } let i = n++; while (i) { const p = i - 1 >> 1; if (K[p] <= k) break; K[i] = K[p]; V[i] = V[p]; i = p } K[i] = k; V[i] = v },
    pop() { if (!n) return -1; const v = V[0]; h.key = K[0]; const k = K[--n], w = V[n]; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= n) break; if (c + 1 < n && K[c + 1] < K[c]) c++; if (K[c] >= k) break; K[i] = K[c]; V[i] = V[c]; i = c } K[i] = k; V[i] = w; return v } }; return h;
}
root.EraWays = EraWays;
})(typeof window === 'undefined' ? globalThis : window);
