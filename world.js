/* The map of Crossroads: 21 lands, one for every army, on one invented continent. The places follow the compass roughly (Vikings in the
   north, Japan in the east), and nothing else on it is real.

   EraWorld
     lands              { army: [x, y, ground] }, x and y in percent of the map
     ways               [[army, army], ...]: the roads and sea routes. Two lands joined by one are neighbours
     near(f)            the neighbours of a land
     paint(canvas, o)   draws the map. o.own: { land: who holds it }, o.col(owner): its colour, o.me: the player, o.flag(g, owner, x, y, w, h),
                        o.home(land): does its first army still rule from there, o.sel: the land to light up, o.dark: grey it out
   The shapes come from one fixed seed, so the map is always the same. Working out the ground happens once (about 60 ms) */
(root => {
const { hypot, sin, cos, min, max, abs, floor, PI } = Math, clamp = (v, a, b) => max(a, min(b, v));
const lands = {
  britain: [27, 11, 'g'], vikings: [46, 9, 's'], soviet: [66, 11, 's'], mongols: [87, 13, 'p'],
  usmod: [9.5, 28, 'd'], england: [28, 29, 'g'], voc: [44.5, 27, 'g'], germany: [60.5, 30, 'g'], china: [77, 32, 'p'], japan: [92, 34, 'g'],
  usww: [12, 48, 'p'], france: [29, 47, 'g'], rome: [46, 47, 'p'], ottoman: [63.5, 49, 'p'], qin: [80, 51, 'g'],
  sparta: [39, 65, 'p'], jerusalem: [57, 68, 'd'], persia: [74, 70, 'd'], samurai: [91.5, 63, 'g'],
  israel: [48, 86, 'd'], iran: [67.5, 88, 'd']
};
const ways = [['britain', 'vikings'], ['britain', 'usmod'], ['britain', 'england'], ['usmod', 'usww'], ['usmod', 'england'], ['usww', 'france'], ['england', 'voc'], ['england', 'france'], ['vikings', 'voc'], ['vikings', 'soviet'], ['voc', 'germany'], ['voc', 'rome'], ['soviet', 'germany'], ['soviet', 'mongols'], ['mongols', 'china'], ['mongols', 'japan'], ['germany', 'ottoman'], ['germany', 'china'], ['china', 'japan'], ['china', 'qin'], ['france', 'rome'], ['france', 'sparta'], ['rome', 'ottoman'], ['rome', 'sparta'], ['sparta', 'jerusalem'], ['sparta', 'israel'], ['ottoman', 'qin'], ['ottoman', 'jerusalem'], ['ottoman', 'persia'], ['qin', 'persia'], ['qin', 'samurai'], ['japan', 'samurai'], ['persia', 'samurai'], ['persia', 'iran'], ['jerusalem', 'israel'], ['jerusalem', 'iran'], ['israel', 'iran']];
const near = f => ways.flatMap(([a, b]) => a === f ? [b] : b === f ? [a] : []);
const KEYS = Object.keys(lands), N = 400, SEA = 255;
/* smooth noise from a fixed table */
const tab = (() => { let a = 4711; const t = new Float32Array(4096); for (let i = 0; i < 4096; i++) { a = a + 0x6D2B79F5 | 0; let q = Math.imul(a ^ a >>> 15, 1 | a); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; t[i] = ((q ^ q >>> 14) >>> 0) / 4294967296 } return t })();
const noise = (x, y) => { const i = floor(x), j = floor(y), u = x - i, v = y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), h = (a, b) => tab[(a * 73 + b * 1031 & 4095)], a = h(i, j), b = h(i + 1, j), c = h(i, j + 1), d = h(i + 1, j + 1); return a + (b - a) * s + (c - a) * t + (a - b - c + d) * s * t };
const fbm = (x, y) => noise(x, y) * .55 + noise(x * 2.1 + 9, y * 2.1 + 4) * .3 + noise(x * 4.3 + 31, y * 4.3 + 17) * .15;
/* which land every spot belongs to (SEA: none), how far it is from the shore, and how high the ground is */
let G = null;
function ground() {
  if (G) return G; const id = new Uint8Array(N * N), sh = new Float32Array(N * N), hi = new Float32Array(N * N), P = KEYS.map(k => lands[k]);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i + .5) / N * 100, y = (j + .5) / N * 100, a = x + (fbm(x * .11, y * .11) - .5) * 15, b = y + (fbm(x * .11 + 50, y * .11 + 20) - .5) * 15, o = j * N + i; let d1 = 1e9, w = 0;
    for (let k = 0; k < P.length; k++) { const d = hypot(a - P[k][0], (b - P[k][1]) * 1.04); if (d < d1) { d1 = d; w = k } }
    const c = 11.4 + (fbm(x * .2 + 7, y * .2 + 3) - .5) * 5 - d1 - max(0, 3.2 - x, 3.2 - y, x - 96.8, y - 96.8) * 2.2; id[o] = c > 0 ? w : SEA; sh[o] = c; hi[o] = fbm(x * .24, y * .24) * 1.1 + noise(x * .9, y * .9) * .16
  }
  return G = { id, sh, hi }
}
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), GR = { g: [104, 134, 74], p: [156, 150, 88], d: [198, 170, 112], s: [196, 206, 210] };
let img = null;
function paint(cv, o) {
  const { id, sh, hi } = ground(), W = cv.width, g = cv.getContext('2d'), own = KEYS.map(k => o.own[k]), col = own.map(f => hex(o.col(f))), base = KEYS.map(k => GR[lands[k][2]]);
  if (!img) { img = document.createElement('canvas'); img.width = img.height = N } const c = img.getContext('2d'), D = c.createImageData(N, N), d = D.data;
  for (let j = 0, q = 0, p = 0; j < N; j++) for (let i = 0; i < N; i++, q++, p += 4) {
    const k = id[q]; let r, b, e; d[p + 3] = 255;
    if (k === SEA) { const f = clamp(-sh[q] / 7, 0, 1), l = f < .1 ? 1 : 0; r = 74 - 40 * f + l * 34; b = 140 - 56 * f + l * 26; e = 172 - 54 * f + l * 16 }
    else {
      const s = clamp((hi[q] - (hi[q + (i ? -1 : 0)] + hi[max(0, q - N)]) / 2) * 7, -.34, .34), m = base[k], t = col[k], mine = own[k] === o.me, z = mine ? .56 : .46, y = 1 + s + (hi[q] - .6) * .24;
      r = (m[0] * (1 - z) + t[0] * z) * y; b = (m[1] * (1 - z) + t[1] * z) * y; e = (m[2] * (1 - z) + t[2] * z) * y;
      if (sh[q] < .55) { r *= .62; b *= .62; e *= .62 }
      else for (const w of [q + 1, q + N, q - 1, q - N]) { const n = id[w]; if (n === undefined || n === SEA || n === k) continue; if (own[n] !== own[k]) { r = mine ? 255 : r * .34; b = mine ? 255 : b * .34; e = mine ? 255 : e * .34 } else { r *= .84; b *= .84; e *= .84 } break }
      if (o.sel === KEYS[k]) { r += 34; b += 34; e += 34 }
    }
    d[p] = r; d[p + 1] = b; d[p + 2] = e
  }
  c.putImageData(D, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, W, W);
  const u = W / 100; g.setTransform(u, 0, 0, u, 0, 0); g.lineCap = g.lineJoin = 'round';
  /* waves, then hills and trees away from the towns and roads */
  g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = .28; for (let i = 0; i < 90; i++) { const x = tab[i] * 100, y = tab[i + 300] * 100, q = floor(y * N / 100) * N + floor(x * N / 100); if (id[q] === SEA && sh[q] < -1.6) { g.beginPath(); g.moveTo(x - 1.1, y); g.quadraticCurveTo(x - .5, y - .7, x, y); g.quadraticCurveTo(x + .5, y - .7, x + 1.1, y); g.stroke() } }
  const free = (x, y) => KEYS.every(k => { const [a, b] = lands[k]; return abs(a - x) > 5.6 || y < b - 6 || y > b + 7.4 }) && ways.every(([a, b]) => { const p = lands[a], q = lands[b], dx = q[0] - p[0], dy = q[1] - p[1], t = clamp(((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy), 0, 1); return hypot(p[0] + dx * t - x, p[1] + dy * t - y) > 1.7 });
  for (let i = 0; i < 520; i++) {
    const x = tab[i + 700] * 100, y = tab[i + 1500] * 100, q = floor(y * N / 100) * N + floor(x * N / 100), k = id[q]; if (k === SEA || sh[q] < 1.3 || !free(x, y)) continue; const t = lands[KEYS[k]][2], s = .8 + tab[i] * .5;
    if (i % 4 === 0) { g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.moveTo(x - 1.6 * s, y); g.lineTo(x + 2.2 * s, y); g.lineTo(x + .2, y - 1.8 * s); g.fill(); g.fillStyle = t === 'd' ? '#a98a58' : t === 's' ? '#8b98a3' : '#7d7a68'; g.beginPath(); g.moveTo(x - 1.6 * s, y); g.lineTo(x, y - 2.4 * s); g.lineTo(x + 1.6 * s, y); g.fill(); g.fillStyle = t === 'd' ? '#d9bd85' : '#eef2f5'; g.beginPath(); g.moveTo(x - .55 * s, y - 1.6 * s); g.lineTo(x, y - 2.4 * s); g.lineTo(x + .1 * s, y - 1.3 * s); g.fill() }
    else if (t !== 'd') { g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(x + .3, y, .7 * s, .3 * s, 0, 0, 7); g.fill(); g.fillStyle = t === 's' ? '#4d6b5e' : i % 3 ? '#486a36' : '#5a7d42'; g.beginPath(); if (t === 's') { g.moveTo(x - .7 * s, y); g.lineTo(x, y - 1.9 * s); g.lineTo(x + .7 * s, y) } else g.arc(x, y - .7 * s, .75 * s, 0, 7); g.fill() }
  }
  /* roads: solid when both ends are yours, brighter where you can march */
  for (const [a, b] of ways) {
    const p = lands[a], q = lands[b], A = o.own[a] === o.me, B = o.own[b] === o.me, mx = (p[0] + q[0]) / 2 + (q[1] - p[1]) * .09, my = (p[1] + q[1]) / 2 - (q[0] - p[0]) * .09;
    const run = (w, c, l) => { g.lineWidth = w; g.strokeStyle = c; g.setLineDash(l); g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(mx, my, q[0], q[1]); g.stroke() };
    run(1.5, 'rgba(20,16,10,.55)', []); if (A && B) run(.85, '#dbe9ff', []); else run(A || B ? .95 : .7, A || B ? '#ffe08a' : '#e2d3ae', A || B ? [1.5, 1.4] : [.9, 1.5])
  }
  g.setLineDash([]);
  /* towns: a round tile with the flag of whoever rules there. A crown: the army that comes from here still leads from it */
  for (const k of KEYS) {
    const [x, y] = lands[k], f = o.own[k], mine = f === o.me, home = o.home(k), R = 4.3;
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(x + .3, y + .7, R + .5, R + .3, 0, 0, 7); g.fill(); g.fillStyle = mine ? '#ffffff' : '#15181c'; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.fillStyle = o.col(f); g.beginPath(); g.arc(x, y, R - .55, 0, 7); g.fill();
    o.flag(g, f, x - 2.75, y - 1.75, 5.5, 3.6); g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = .18; g.strokeRect(x - 2.75, y - 1.75, 5.5, 3.6);
    if (home) { g.fillStyle = '#f2c94c'; g.strokeStyle = '#3a2a08'; g.lineWidth = .3; g.beginPath(); g.moveTo(x - 1.9, y - 3); g.lineTo(x - 2.3, y - 5.6); g.lineTo(x - .95, y - 4.5); g.lineTo(x, y - 6.1); g.lineTo(x + .95, y - 4.5); g.lineTo(x + 2.3, y - 5.6); g.lineTo(x + 1.9, y - 3); g.closePath(); g.stroke(); g.fill() }
  }
  if (o.dark) { g.fillStyle = 'rgba(13,16,20,.35)'; g.fillRect(0, 0, 100, 100) }
}
root.EraWorld = { lands, ways, near, paint };
})(typeof window === 'undefined' ? globalThis : window);
