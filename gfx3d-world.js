/* Era Clash 3D view, the map of Crossroads: a landscape with real hills, forests and the castle of every nation on its places. world.js knows the land and its colours, this file only builds it.
   The picture is taken once and again only when a place changes hands. `h` holds the helpers of the 3D view */
window.EraRelief = function (h) {
'use strict';
const { T, D, Build, Stage, model, at, tower, flag, setFlagYaw, uTime, M, snap, F, homeOf } = h, W = window.EraWorld, { CAM } = W, PI = Math.PI, sin = Math.sin, cos = Math.cos, GRID = 190, S = CAM.size / 100;
const TREE = { bc: { g: ['olive', 'cypress'], p: ['cypress', 'olive'], d: ['palm'], s: ['pine'] }, med: { g: ['oak', 'pine'], p: ['oak', 'bush'], d: ['palm'], s: ['pine'] }, nap: { g: ['round', 'oak'], p: ['round', 'hay'], d: ['palm'], s: ['pine'] }, ww: { g: ['pine', 'oak'], p: ['oak', 'pine'], d: ['palm'], s: ['pine'] }, mod: { g: ['round', 'pine'], p: ['oak', 'round'], d: ['palm'], s: ['pine'] } };
let scene = null, st, cam, land, tex, skin, last = '';
function setup() {
  scene = new T.Scene(); st = new Stage(scene); cam = new T.PerspectiveCamera(20, 1 / CAM.shape, 60, 180);
  const key = new T.DirectionalLight('#ffe6c2', 3.7), rim = new T.DirectionalLight('#9fc4ff', 1.1); key.position.set(-19, 17, 9); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.normalBias = .05; const c = key.shadow.camera; c.left = -22; c.right = 22; c.top = 20; c.bottom = -20; c.near = 1; c.far = 60; rim.position.set(10, 9, -14); scene.add(new T.HemisphereLight('#dbe7ff', '#7d6c58', 1.75), key, key.target, rim, rim.target);
  skin = document.createElement('canvas'); skin.width = skin.height = 1400; tex = new T.CanvasTexture(skin); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
  const z = CAM.z, d = CAM.dist; cam.fov = 2 * Math.atan(CAM.half / (d - CAM.size / 2 * cos(CAM.tilt)) * CAM.shape) * 180 / PI; cam.position.set(0, d * sin(CAM.tilt), z + d * cos(CAM.tilt)); cam.lookAt(0, 0, z); cam.updateProjectionMatrix()
}
/* the hills of an era as one surface. Its edge is pulled far out, so the sea has no end */
const LAND = new Map(), topOf = (f, hq) => (homeOf(f, hq) || {}).top || (hq ? { bc: 2.75, med: 2.5, nap: 1.95, ww: 1.52, mod: 1.72 } : { bc: 2, med: 2.25, nap: 1.42, ww: 1.12, mod: 1.3 })[F[f].era];
function hills(era) {
  let g = LAND.get(era); if (g) return g; const H = W.high(era), n = GRID, P = new Float32Array((n + 1) * (n + 1) * 3), U = new Float32Array((n + 1) * (n + 1) * 2), I = [];
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const o = j * (n + 1) + i, x = i / n * 100, y = j / n * 100; P[o * 3] = (x - 50 + (i ? i < n ? 0 : 200 : -200)) * S; P[o * 3 + 1] = H(x, y); P[o * 3 + 2] = (y - 50 + (j ? j < n ? 0 : 60 : -400)) * S; U[o * 2] = i / n; U[o * 2 + 1] = 1 - j / n; if (i < n && j < n) { const a = o, b = o + 1, c = o + n + 1, d = c + 1; if ((i + j) % 2) I.push(a, c, b, b, c, d); else I.push(a, c, d, a, d, b) } }
  g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); g.high = H; LAND.set(era, g); return g
}
const key = o => [o.era, o.me, o.plain, o.dark, Object.values(o.own)].join(), rng = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
/* one step after another, so the page stays smooth while the picture is made */
function* parts(o) {
  if (!scene) setup(); yield* W.prep(o.era); yield; hills(o.era); yield; const m = W.map(o.era), seen = new Set();
  for (const k of m.keys) { const l = m.lands[k], f = o.own[k], hq = l.home && f === l.f, s = f === o.me ? 0 : 1, q = f + hq + s; if (seen.has(q)) continue; seen.add(q); st.begin(); castle(f, s, hq, 0, 0, 0); yield }
  const t = TREE[o.era]; for (const k of new Set([...t.g, ...t.p, ...t.d, ...t.s])) { model('sc_' + k, M[k]); yield }
}
function castle(f, s, hq, x, y, z) {
  const k = hq ? .98 : 1.06, t = topOf(f, hq) * k; tower(st, { x: 0, y: 0, s, f, tower: hq ? 'hq' : 'out', hp: 1, mhp: 1, active: true, at: at(null, x, y, z, 0, 0, 0, k) }, F[f].era, .5, [1, 1, 1, 1], 0);
  /* a big flag, so you can tell from afar who rules here */
  st.put('wpole', model('wpole', () => { const b = new Build(); b.cyl(0, 1.3, 0, .05, .07, 2.6, '#4a3826', { seg: 7 }); b.sph(0, 2.66, 0, .12, '#e0b84a', { seg: 9 }); return b.done(0) }), 's', at(null, x - .95 * k, y + t - 1.1, z - .55)); flag(st, f, at(null, x - .95 * k, y + t + 1.42, z - .55, .06, 0, 0, 1.75))
}
/* the finished picture: the width w in real pixels */
function shot(o, w) {
  const id = key(o) + w; if (last === id && shot.c) return shot.c; if (!scene) setup(); const m = W.map(o.era), g = hills(o.era), H = g.high, R = rng(77), room = W.room(o.era);
  if (!land) { land = new T.Mesh(g, new T.MeshStandardMaterial({ map: tex, roughness: .93, metalness: 0 })); land.castShadow = land.receiveShadow = true; scene.add(land) } land.geometry = g; W.skin(skin, o); tex.needsUpdate = true;
  uTime.value = .35; setFlagYaw(.1); st.begin();
  for (const k of m.keys) { const l = m.lands[k], f = o.own[k], hq = l.home && f === l.f, x = (l.x - 50) * S, z = (l.y - 50) * S, y = H(l.x, l.y) - .03; castle(f, f === o.me ? 0 : 1, hq, x, y, z - .25) }
  /* forests: trees stand together in groups, and leave the places, the roads and the high mountains free */
  const lands = m.keys.map(k => m.lands[k]); let n = 0;
  for (let i = 0; i < 2600 && n < 420; i++) {
    const x = 3 + R() * 94, y = 3 + R() * 94, r = R(), a = R() * 6; const e = H(x, y); if (e < .5 || e > 1.35 || room(x, y) < .55) continue; let b = null, bd = 1e9; for (const l of lands) { const d = (l.x - x) ** 2 + (l.y - y) ** 2; if (d < bd) { bd = d; b = l } } if (y > b.y && y < b.y + 8.5 && Math.abs(x - b.x) < 7) continue;
    const wood = sin(x * .33 + 1.3) * cos(y * .29 + .4) + sin(x * .13 + y * .17) * .5, thin = b.ground === 'd' ? 1.2 : b.ground === 'p' ? .75 : .25; if (wood < thin && r > .07) continue; const l = TREE[o.era][b.ground], q = l[(i + (r * 9 | 0)) % 3 ? 0 : l.length - 1], v = .5 + R() * .22, c = .8 + R() * .3; n++;
    st.put('sc_' + q, model('sc_' + q, M[q]), 's', at(null, (x - 50) * S, e - .04, (y - 50) * S, a, 0, 0, v), c, c, c * .94)
  }
  st.end(); const c = shot.c = snap(scene, cam, w, Math.round(w * CAM.shape), null, false); last = id; if (o.dark) { const g = c.getContext('2d'); g.fillStyle = 'rgba(10,12,18,.45)'; g.fillRect(0, 0, c.width, c.height) } return c
}
return { parts, shot, has: (o, w) => last === key(o) + w };
};
