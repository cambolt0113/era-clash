/* Era Clash 3D view.
   Draws the match with three.js (vendor/three.min.js). It only reads the game state: no rule may depend on it.
   Map x runs from your base to the enemy's, map y across the lanes. In the 3D world: X = map x, Y = up, Z = map y.
   Models face +X. Every frame each unit pushes its parts into instanced batches (Stage.put), so a crowd costs few draw calls. */
window.EraGfx = function (D) {
'use strict';
const T = THREE, { F, CARD, PAL, CLAY, NAT, TEAM, THEME, TW, CR, CW, LY, RX0, RX1, TX, TY, shade } = D;
const GOLD = '#d9b44a', RED = '#b3262b', STEEL = '#cfd4da', WOOD = '#7f5a34', DARK = '#2b2a27', LEATHER = '#5a3e26';
const PI = Math.PI, sin = Math.sin, cos = Math.cos, rnd = Math.random, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;

/* ================= model builder ================= */
const _c = new T.Color(), _v = new T.Vector3(), _up = new T.Vector3(0, 1, 0), _q = new T.Quaternion(), _m = new T.Matrix4(), _e = new T.Euler(), _s = new T.Vector3();
/* On a phone a soldier is about 40 pixels tall, so there the battle uses lighter models. Card pictures and big screens keep the full ones */
let lite = false; const fewer = (n, k, m) => lite ? Math.max(m, Math.round(n * k)) : n;
class Build {
  constructor() { this.p = []; this.n = []; this.c = [] }
  add(g, col, x = 0, y = 0, z = 0, o = {}) {
    if (g.index) g = g.toNonIndexed();
    _q.setFromEuler(_e.set(o.rx || 0, o.ry || 0, o.rz || 0, 'ZYX')); _s.set(o.sx || 1, o.sy || 1, o.sz || 1);
    g.applyMatrix4(_m.compose(_v.set(x, y, z), _q, _s));
    const P = g.attributes.position.array, N = g.attributes.normal.array; _c.set(col);
    for (let i = 0; i < P.length; i++) { this.p.push(P[i]); this.n.push(N[i]) }
    for (let i = 0; i < P.length; i += 3) this.c.push(_c.r, _c.g, _c.b);
    g.dispose(); return this;
  }
  /* rounded box centred on x,y,z: length (x), height (y), width (z) */
  box(x, y, z, l, h, w, col, o = {}) { const r = Math.min(o.r ?? .04, l / 2.05, h / 2.05, w / 2.05); return this.add(r < .021 || r * 2 < .05 || lite && r < .075 ? new T.BoxGeometry(l, h, w) : new T.RoundedBoxGeometry(l, h, w, r > .09 && !lite ? 2 : 1, r), col, x, y, z, o) }
  cyl(x, y, z, rt, rb, h, col, o = {}) { return this.add(new T.CylinderGeometry(rt, rb, h, fewer(o.seg || (Math.max(rt, rb) < .1 ? 7 : 13), .65, Math.min(o.seg || 5, 5))), col, x, y, z, o) }
  sph(x, y, z, r, col, o = {}) { return this.add(new T.SphereGeometry(r, fewer(o.seg || (r < .07 ? 6 : r < .3 ? 11 : 16), .72, 5), fewer(o.vs || (r < .07 ? 4 : r < .3 ? 8 : 11), .64, 3), 0, PI * 2, 0, o.half ? PI * (o.half === true ? .5 : o.half) : PI), col, x, y, z, o) }
  tor(x, y, z, R, r, arc, col, o = {}) { return this.add(new T.TorusGeometry(R, r, r < .03 ? lite ? 3 : 4 : fewer(6, .7, 4), fewer(o.seg || 14, .7, 7), arc), col, x, y, z, o) }
  /* revolve [[radius,height],...] round the vertical axis */
  lathe(x, y, z, pts, col, o = {}) { return this.add(new T.LatheGeometry(pts.map(p => new T.Vector2(Math.max(p[0], .0005), p[1])), fewer(o.seg || 18, .65, 8)), col, x, y, z, o) }
  /* round bar between two points */
  tube(a, b, r, col, r2) {
    const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(), g = new T.CylinderGeometry(r2 ?? r, r, L, r < .03 ? lite ? 3 : 5 : lite ? 5 : 8);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(_up, d.normalize()));
    return this.add(g, col, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  }
  shape(pts, t, bev) { const s = new T.Shape(pts.map(p => new T.Vector2(p[0], p[1]))), b = bev ?? Math.min(.02, t * .25), g = new T.ExtrudeGeometry(s, { depth: Math.max(.002, t - 2 * b), bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: 6 }); g.translate(0, 0, -(t - 2 * b) / 2); return g }
  /* side outline in x,y given a width in z */
  prof(pts, w, col, x = 0, y = 0, z = 0, o = {}) { return this.add(this.shape(pts, w, o.bev), col, x, y, z, o) }
  /* flat outline in x,z given a thickness in y */
  slab(pts, t, col, x = 0, y = 0, z = 0, o = {}) { const g = this.shape(pts, t, o.bev); g.rotateX(PI / 2); return this.add(g, col, x, y, z, o) }
  /* facing plate: outline in z,y, thickness in x */
  plate(pts, t, col, x = 0, y = 0, z = 0, o = {}) { const g = this.shape(pts, t, o.bev); g.rotateY(-PI / 2); return this.add(g, col, x, y, z, o) }
  /* bake: soft shading toward the ground and on undersides, so models look planted and rounded */
  done(ao = .5) {
    const g = new T.BufferGeometry();
    for (let i = 0; i < this.p.length; i += 3) { const y = this.p[i + 1], ny = this.n[i + 1], k = (ao ? lerp(.62, 1, clamp(y / ao, 0, 1)) : 1) * (.86 + .14 * ny); this.c[i] *= k; this.c[i + 1] *= k; this.c[i + 2] *= k }
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); return g;
  }
}
function blob(b, x, y, z, r, col, seed = 1, sy = .9) {
  const g = new T.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), k = r * (1 + .13 * sin(X * 5.1 + seed * 3) + .1 * sin(Y * 6.3 + seed) + .1 * sin(Z * 5.7 + seed * 2)); p.setXYZ(i, X * k, Y * k * sy, Z * k) } g.computeVertexNormals(); return b.add(g, col, x, y, z);
}
const FULL = new Map(), LITE = new Map(), setLite = v => { lite = v };
const model = (key, fn) => { const lib = lite ? LITE : FULL; let g = lib.get(key); if (!g) { g = fn(); lib.set(key, g) } return g };

/* ================= materials ================= */
const uTime = { value: 0 };
function solid(o = {}) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .04, ...o });
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float rimL=pow(1.-saturate(dot(normalize(vViewPosition),normal)),2.6);outgoingLight+=rimL*(.10+.55*diffuseColor.rgb);\n#include <opaque_fragment>') };
  return m;
}
/* scenery: the same look from a cheaper material */
const plain = () => { const m = new T.MeshLambertMaterial({ vertexColors: true }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float rimL=pow(1.-saturate(dot(normalize(vViewPosition),normal)),2.6);outgoingLight+=rimL*(.10+.55*diffuseColor.rgb);\n#include <opaque_fragment>') }; m.customProgramCacheKey = () => 'ecp'; return m };
const flagTex = (() => {
  const c = document.createElement('canvas'); c.width = 640; c.height = 512; const g = c.getContext('2d'), k = Object.keys(F);
  k.forEach((f, i) => D.paintFlag(g, f, (i % 5) * 128, (i / 5 | 0) * 128, 128, 86)); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
})();
const MAT = {
  s: solid(), p: plain(), g1: solid({ transparent: true }), g2: solid({ transparent: true, opacity: .5 }),
  glow: new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true, depthWrite: false }), bub: new T.MeshBasicMaterial({ transparent: true, toneMapped: false, depthWrite: false }),
  puff: new T.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false }),
  ring: new T.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  disc: new T.MeshBasicMaterial({ transparent: true, opacity: .36, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
  soft: new T.MeshBasicMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, map: (() => {
      const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.55, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c)
    })()
  }),
  flag: new T.MeshStandardMaterial({ map: flagTex, roughness: .9, side: T.DoubleSide }), sign: new T.MeshStandardMaterial({ map: flagTex, roughness: .9 })
};
MAT.flag.onBeforeCompile = s => { s.uniforms.uT = uTime; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat ph=instanceMatrix[3].x*1.7+instanceMatrix[3].z;transformed.z+=sin(position.x*6.-uT*6.+ph)*.09*position.x;transformed.y+=sin(position.x*4.-uT*5.+ph)*.03*position.x;') };
const FADE = { g1: 1, g2: 1, glow: 1, puff: 1, ring: 1, disc: 1, soft: 1, bub: 1 };
for (const k in FADE) {
  const m = MAT[k], old = Object.hasOwn(m, 'onBeforeCompile') ? m.onBeforeCompile : null;
  m.onBeforeCompile = s => {
    if (old) old(s); s.vertexShader = 'attribute float aA;varying float vA;' + (k === 'bub' ? 'varying float vR;' : '') + '\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvA=aA;').replace('#include <project_vertex>', '#include <project_vertex>' + (k === 'bub' ? '\nvec3 bn=normalize(mat3(viewMatrix)*(mat3(instanceMatrix)*(position/vec3(dot(instanceMatrix[0],instanceMatrix[0]),dot(instanceMatrix[1],instanceMatrix[1]),dot(instanceMatrix[2],instanceMatrix[2])))));vR=1.-abs(dot(bn,normalize(mvPosition.xyz)));' : ''));
    s.fragmentShader = 'varying float vA;' + (k === 'bub' ? 'varying float vR;' : '') + '\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a*=vA' + (k === 'bub' ? '*(.06+.8*pow(vR,2.4))' : '') + ';');
  }; m.customProgramCacheKey = () => 'ec' + k;
}
MAT.s.customProgramCacheKey = () => 'ecs'; MAT.flag.customProgramCacheKey = () => 'ecf';
const NOSHADOW = { p: 1, bub: 1, glow: 1, puff: 1, ring: 1, disc: 1, soft: 1, g1: 1, g2: 1 };

/* ================= instanced batches ================= */
const send = (a, n) => { a.clearUpdateRanges(); a.addUpdateRange(0, n); a.needsUpdate = true };
class Stage {
  constructor(scene) { this.scene = scene || new T.Scene(); this.b = new Map() }
  put(key, geo, mat, m, r = 1, g = 1, b = 1, a = 1) {
    const id = mat + key; let q = this.b.get(id);
    if (!q || q.n >= q.cap) {
      const cap = q ? q.cap * 2 : 16; let own = geo; if (FADE[mat]) { own = new T.BufferGeometry(); for (const k in geo.attributes) if (k !== 'aA') own.setAttribute(k, geo.attributes[k]); if (geo.index) own.setIndex(geo.index); own.setAttribute('aA', new T.InstancedBufferAttribute(new Float32Array(cap).fill(1), 1).setUsage(T.DynamicDrawUsage)) }
      const mesh = new T.InstancedMesh(own, MAT[mat], cap); mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3);
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); mesh.instanceColor.setUsage(T.DynamicDrawUsage); mesh.frustumCulled = false; mesh.castShadow = !NOSHADOW[mat]; mesh.receiveShadow = mat === 's';
      mesh.renderOrder = mat === 'disc' || mat === 'soft' ? 1 : mat === 'ring' ? 2 : mat === 'puff' ? 4 : mat === 'bub' ? 5 : mat === 'glow' ? 4 : mat[0] === 'g' ? 3 : 0;
      if (q) { mesh.instanceMatrix.array.set(q.mesh.instanceMatrix.array); mesh.instanceColor.array.set(q.mesh.instanceColor.array); if (FADE[mat]) own.attributes.aA.array.set(q.mesh.geometry.attributes.aA.array); this.scene.remove(q.mesh); q.mesh.dispose() }
      q = { mesh, cap, n: q ? q.n : 0, a: FADE[mat] ? own.attributes.aA : null }; this.b.set(id, q); this.scene.add(mesh);
    }
    m.toArray(q.mesh.instanceMatrix.array, q.n * 16); const c = q.mesh.instanceColor.array, i = q.n * 3; c[i] = r; c[i + 1] = g; c[i + 2] = b; if (q.a) q.a.array[q.n] = a; q.n++;
  }
  begin() { for (const q of this.b.values()) q.n = 0; pool = 0 }
  /* only what is on screen this frame is sent to the graphics chip */
  end() { for (const q of this.b.values()) { q.mesh.count = q.n; q.mesh.visible = q.n > 0; if (!q.n) continue; send(q.mesh.instanceMatrix, q.n * 16); send(q.mesh.instanceColor, q.n * 3); if (q.a) send(q.a, q.n) } }
}
/* scratch matrices, reused each frame */
const POOL = []; let pool = 0;
function at(parent, x, y, z, ry = 0, rz = 0, rx = 0, s = 1, sy, sz) {
  const m = POOL[pool] || (POOL[pool] = new T.Matrix4()); pool++;
  _q.setFromEuler(_e.set(rx, ry, rz, 'YZX')); m.compose(_v.set(x, y, z), _q, _s.set(s, sy ?? s, sz ?? s)); if (parent) m.premultiply(parent); return m;
}

/* e.an is the attack pose the scene keeps for each unit:
   p -1 fully wound up, +1 the blow landing, 0 at rest; rec 1..0 recoil after a shot; up 1..0 throwing arm of an engine;
   aimed 0..1 weapon levelled at a target; loaded false while the hands are empty after a throw or shot */
const REST = { p: 0, rec: 0, up: 0, aimed: 1, loaded: true, yaw: 0 }, pose = e => e.an || REST;
/* ================= soldiers ================= */
/* head centre is at height .96, radius .17 */
function helm(b, h, P, L) {
  const m = P.mt, Y = .97, dome = (c, r = .195, y = Y, half = .5) => b.sph(0, y, 0, r, c, { half }), rim = (c, R = .25, y = Y, t = .03) => b.cyl(0, y, 0, R * .92, R, t, c, { seg: 18 });
  const cheek = c => { for (const z of [-1, 1]) b.box(.1, .9, z * .155, .13, .17, .035, c, { r: .015 }) }, plume = (c, R = .24, t = .05, y = 1.02) => b.tor(-.02, y, 0, R, t, PI * .95, c, { rz: .12, sz: 1.25 });
  switch (h) {
    case 'crest': dome(m); cheek(m); b.box(.18, .95, 0, .03, .15, .035, m, { r: .01 }); b.box(-.12, .88, 0, .12, .13, .3, m); plume(RED, .24, .055); break;
    case 'crestW': dome(m); cheek(m); b.box(.18, .95, 0, .03, .15, .035, m, { r: .01 }); b.box(-.12, .88, 0, .12, .13, .3, m); plume('#f4f0e4', .27, .06); break;
    case 'crestG': dome(GOLD); cheek(GOLD); b.box(.18, .95, 0, .03, .15, .035, GOLD, { r: .01 }); b.box(-.12, .88, 0, .12, .13, .3, GOLD); plume(RED, .28, .07, 1.04); break;
    case 'galea': dome(m); cheek(m); b.box(.17, 1, 0, .1, .03, .3, m, { r: .01 }); b.box(-.18, .87, 0, .12, .04, .3, m, { rz: -.35 }); b.cyl(0, 1.2, 0, .02, .03, .08, GOLD); b.sph(0, 1.27, 0, .06, RED, { sy: 1.2 }); break;
    case 'murmillo': dome(m, .205); rim(m, .32, .99); b.box(.12, .92, 0, .14, .16, .27, '#5f656e'); b.prof([[-.18, 0], [.16, 0], [.12, .17], [-.12, .19]], .05, RED, 0, 1.12, 0); break;
    case 'crown': dome('#8d939b', .2); b.cyl(0, 1.03, 0, .2, .2, .07, GOLD); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; b.cyl(cos(a) * .19, 1.1, sin(a) * .19, .004, .035, .1, GOLD, { seg: 6 }) } break;
    case 'tiara': dome('#e8dcc0', .2); b.box(-.05, .87, 0, .3, .2, .36, '#e8dcc0', { r: .08 }); b.sph(.03, .95, 0, .165, P.sk); b.cyl(-.04, 1.17, 0, .03, .1, .12, '#e8dcc0'); b.cyl(0, 1.02, 0, .202, .202, .04, P.cl2); break;
    case 'mask': b.sph(-.01, .98, 0, .205, '#17141c'); b.box(-.06, .84, 0, .3, .22, .38, '#17141c', { r: .09 }); b.box(.12, .95, 0, .12, .25, .24, GOLD, { r: .05 }); for (const z of [-.06, .06]) b.box(.182, .985, z, .012, .03, .065, '#0c0a10', { r: .004 }); b.box(.19, .94, 0, .03, .09, .03, '#f0d070', { r: .01 }); b.box(.183, .87, 0, .012, .015, .09, '#0c0a10', { r: .004 }); b.cyl(0, 1.07, 0, .195, .205, .05, GOLD); b.cyl(0, 1.14, 0, .02, .14, .13, '#17141c'); b.sph(0, 1.22, 0, .035, GOLD, { seg: 8 }); break;
    case 'kidaris': b.cyl(0, 1.2, 0, .2, .175, .3, GOLD); b.cyl(0, 1.09, 0, .185, .185, .05, '#8a6a1a'); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; b.sph(cos(a) * .19, 1.36, sin(a) * .19, .035, GOLD, { seg: 7, vs: 5 }) } b.box(.1, .83, 0, .12, .2, .22, '#2a1e16', { r: .05 }); break;
    case 'bicorne': b.prof([[-.13, 0], [.13, 0], [0, .24]], .5, '#17171b', 0, 1.05, 0, { bev: .03 }); b.sph(.09, 1.17, .12, .035, '#c33', { seg: 8 }); b.box(.07, 1.09, 0, .1, .03, .5, GOLD, { r: .01 }); break;
    case 'shako': b.cyl(0, 1.17, 0, .185, .165, .27, '#1c1c20'); b.cyl(0, 1.3, 0, .192, .19, .035, '#2b2b32'); b.tor(0, 1.27, 0, .185, .014, PI * 2, GOLD, { rx: PI / 2 }); b.box(.15, 1.05, 0, .14, .025, .28, '#111', { r: .01 }); b.sph(.17, 1.17, 0, .045, GOLD, { seg: 8, sx: .5 }); b.cyl(.1, 1.41, 0, .035, .025, .18, L.plume || '#f1ede3'); break;
    case 'bearskin': b.sph(0, 1.17, 0, .22, '#17151a', { sy: 1.25 }); b.sph(.18, 1.12, 0, .045, GOLD, { seg: 8, sx: .5 }); b.cyl(0, 1.24, .2, .02, .025, .22, RED); break;
    case 'tricorne': b.slab([[.3, 0], [-.18, .28], [-.18, -.28]], .06, '#1b1b1e', 0, 1.07, 0, { bev: .02 }); dome('#1b1b1e', .175, 1.07); b.box(-.17, 1.11, 0, .03, .09, .46, '#1b1b1e'); break;
    case 'bork': b.cyl(0, 1.04, 0, .19, .19, .08, GOLD); b.cyl(0, 1.19, 0, .15, .18, .24, '#f2efe6'); b.box(-.18, 1.17, 0, .06, .34, .24, '#f2efe6', { rz: .3, r: .02 }); b.cyl(.17, 1.17, 0, .02, .02, .16, GOLD); break;
    case 'turban': b.sph(0, 1.06, 0, .21, '#eeeae0', { sy: .62 }); b.tor(0, 1.04, 0, .16, .06, PI * 2, '#e2dccb', { rx: PI / 2 }); b.sph(.18, 1.08, 0, .035, '#c9a227', { seg: 8 }); break;
    case 'turbanS': b.sph(0, 1.14, 0, .27, '#f4f1ea', { sy: .78 }); b.tor(0, 1.06, 0, .19, .07, PI * 2, '#e6e0d0', { rx: PI / 2 }); b.sph(.24, 1.12, 0, .055, '#c33', { seg: 8 }); b.cyl(.21, 1.32, 0, .012, .03, .24, '#f4f1ea'); break;
    case 'cuir': dome('#d0d5db', .205); b.box(.18, .99, 0, .1, .025, .28, '#b9bec5', { r: .01 }); b.prof([[-.18, 0], [.15, .02], [.1, .14], [-.14, .14]], .05, GOLD, 0, 1.14, 0); b.box(-.2, 1.0, 0, .08, .34, .1, '#15120f', { rz: .2, r: .03 }); break;
    case 'bonnet': b.sph(0, 1.12, 0, .22, '#1b1b2c', { sy: .75 }); b.cyl(0, 1.03, 0, .195, .195, .07, RED); b.cyl(.02, 1.28, .17, .012, .03, .2, '#eee'); break;
    case 'mitre': b.plate([[-.17, 0], [.17, 0], [0, .38]], .09, '#a3242a', .07, 1.03, 0); b.plate([[-.1, .02], [.1, .02], [0, .26]], .03, GOLD, .13, 1.05, 0); b.sph(-.03, 1.03, 0, .175, '#a3242a', { half: true }); break;
    case 'ushanka': b.sph(0, 1.02, 0, .215, '#5a4030', { half: .55 }); b.box(.13, 1.05, 0, .1, .13, .3, '#7a5a42', { r: .04 }); for (const z of [-1, 1]) b.box(-.01, .92, z * .185, .14, .2, .06, '#7a5a42', { r: .03 }); b.sph(.19, 1.06, 0, .035, '#d22', { seg: 6 }); break;
    case 'ssh': b.sph(0, .99, 0, .215, '#4e5c3a', { half: .55 }); rim('#455233', .235, .97); break;
    case 'cap': b.sph(0, 1.0, 0, .19, '#7a6a4a', { half: true, sy: .8 }); b.box(.17, 1.0, 0, .13, .025, .24, '#6a5a3a', { r: .01 }); break;
    case 'hood': b.sph(0, .96, 0, .2, '#20202b'); b.box(.13, .98, 0, .12, .07, .22, P.sk, { r: .02 }); b.box(0, 1.045, 0, .41, .05, .41, RED, { r: .06 }); b.box(-.27, 1.0, .05, .22, .05, .02, RED, { rz: .35, r: .01 }); b.box(-.26, .97, -.03, .2, .05, .02, RED, { rz: .6, r: .01 }); break;
    case 'topknot': b.sph(-.01, 1.0, 0, .185, P.hair || '#221d1a', { half: .55 }); b.sph(-.05, 1.22, 0, .065, P.hair || '#221d1a'); b.cyl(0, 1.03, 0, .188, .188, .04, P.cl2); break;
    case 'kabuto': dome('#25252d', .205); b.cyl(-.02, .93, 0, .19, .29, .13, m, { seg: 16 }); b.box(.1, .87, 0, .13, .09, .22, '#2a2a30', { r: .03 }); for (const z of [-1, 1]) b.tube([.17, 1.08, z * .03], [.17, 1.33, z * .2], .025, GOLD, .008); b.sph(.18, 1.08, 0, .045, GOLD, { seg: 8 }); break;
    case 'jingasa': b.cyl(0, 1.08, 0, .015, .34, .2, '#34342c', { seg: 18 }); b.cyl(0, .975, 0, .34, .33, .02, '#23231d', { seg: 18 }); b.sph(.17, 1.07, 0, .045, '#b3262b', { seg: 8, sx: .5 }); break;
    case 'kettle': dome(m, .2); rim(m, .3, .99); break;
    case 'greathelm': b.cyl(0, .97, 0, .185, .2, .34, m); b.cyl(0, 1.15, 0, .12, .185, .05, m); b.box(.17, 1.0, 0, .06, .03, .26, '#15151a', { r: .005 }); b.box(.185, .95, 0, .04, .28, .035, GOLD, { r: .005 }); break;
    case 'fur': dome('#6a4a34', .2); b.tor(0, 1.0, 0, .185, .055, PI * 2, '#c9a46a', { rx: PI / 2 }); b.sph(0, 1.2, 0, .055, '#b3262b', { seg: 8 }); break;
    case 'khan': b.lathe(0, .98, 0, [[.2, 0], [.19, .08], [.12, .17], [.03, .23], [.004, .36]], GOLD); b.tor(0, 1.0, 0, .19, .06, PI * 2, '#4a3020', { rx: PI / 2 }); b.sph(0, 1.3, 0, .035, RED, { seg: 8 }); b.tube([0, 1.3, 0], [-.16, 1.22, 0], .03, RED, .012); for (const z of [-1, 1]) { b.box(-.06, .87, z * .15, .14, .17, .05, '#4a3020', { r: .02 }); b.tube([.165, .915, z * .02], [.15, .85, z * .085], .014, '#241811') } b.cyl(.13, .83, 0, .055, .012, .15, '#241811', { rz: .25, seg: 8 }); break;
    case 'peaked': b.sph(-.01, .97, 0, .182, '#2a1e16', { half: .5 }); b.cyl(0, 1.06, 0, .185, .18, .07, '#4a3a28', { seg: 16 }); b.cyl(0, 1.13, 0, .26, .19, .08, '#8a7250', { seg: 16 }); b.box(.2, 1.03, 0, .13, .025, .26, '#1d1a18', { r: .01, rz: -.25 }); b.box(.17, .9, 0, .035, .035, .06, '#1d1a18', { r: .005 }); break;
    case 'spike': b.lathe(0, .97, 0, [[.2, 0], [.19, .08], [.12, .17], [.03, .24], [.004, .4]], m); b.tor(0, .98, 0, .185, .04, PI * 2, '#5a4030', { rx: PI / 2 }); b.box(-.1, .85, 0, .16, .16, .32, '#6b6558', { r: .05 }); break;
    case 'stahl': b.sph(0, .99, 0, .212, m, { half: .55 }); b.cyl(-.01, .92, 0, .2, .25, .1, m, { seg: 16 }); b.sph(.04, .92, 0, .172, P.sk); break;
    case 'jp': dome(m, .205); rim(m, .225, .98); b.box(-.17, .87, 0, .03, .2, .28, P.cl2, { r: .01, rz: -.2 }); b.sph(.2, 1.06, 0, .03, GOLD, { seg: 6 }); break;
    case 'm1': b.sph(0, .985, 0, .218, m, { half: .55 }); rim(m, .235, .965); for (const z of [-1, 1]) b.box(.04, .88, z * .165, .02, .17, .02, '#3a3020', { r: .005 }); break;
    case 'mod': b.sph(0, .985, 0, .215, m, { half: .56 }); for (const z of [-1, 1]) b.box(-.01, .93, z * .19, .13, .12, .05, m, { r: .03 }); b.box(.15, 1.02, 0, .1, .07, .24, '#22242a', { r: .02 }); b.box(.2, 1.1, 0, .05, .06, .07, '#22242a', { r: .01 }); break;
    default: b.sph(-.015, .99, 0, .185, '#3a2a1e', { half: .55 });
  }
}
/* weapon held at the shoulder joint (0,0,0 = chest centre, height .66). Returns how it moves when attacking */
function arms(b, w, P, cl, empty) {
  const sk = P.sk, sl = .062, R = [.0, .06, .22], Lf = [.0, .06, -.22];
  const arm = (from, el, hand) => { b.tube(from, el, sl + .012, cl); b.sph(el[0], el[1], el[2], sl + .01, cl, { seg: 8, vs: 6 }); b.tube(el, hand, sl, cl); b.sph(hand[0], hand[1], hand[2], .065, sk, { seg: 8, vs: 6 }) };
  const two = (r, l) => { arm(R, [r[0] - .12, r[1] - .08, .26], r); arm(Lf, [l[0] - .16, l[1] - .09, -.2], l) };
  const pole = (x1, x2, y, z, c = WOOD, t = .025) => b.tube([x1, y - .03, z], [x2, y + .03, z], t, c), tip = (x, y, z, l = .26) => b.add(new T.CylinderGeometry(.002, .07, l, 6), STEEL, x + l / 2, y + .035, z, { rz: -PI / 2, sz: .5 });
  switch (w) {
    case 'gspear': case 'spear': case 'lance': { const n = w === 'lance' ? 1.25 : .92; arm(R, [-.1, .0, .3], [.12, .08, .28]); pole(-.55, n, .08, .28, w === 'lance' ? '#dcc9a0' : WOOD, w === 'lance' ? .032 : .025); tip(n, .08, .28); if (w === 'gspear') { b.sph(-.55, .08, .28, .06, GOLD, { seg: 10 }); b.cyl(n - .06, .08, .28, .04, .04, .07, GOLD, { rz: PI / 2 }) } if (w === 'lance') b.box(n - .25, .12, .28, .2, .13, .015, RED, { r: .005 }); return 'thrust' }
    case 'ji': two([.05, .02, .2], [.35, .06, .1]); pole(-.5, .9, .05, .16); tip(.9, .05, .16); b.tor(.86, .08, .16, .11, .022, PI, STEEL, { rz: PI, sz: .6 }); return 'thrust';
    case 'fork': two([.05, .0, .2], [.35, .03, .1]); pole(-.4, .7, .02, .16); for (const z of [-.07, 0, .07]) b.tube([.68, .05, .16 + z], [.9, .06, .16 + z * 1.2], .014, '#9a9a9a'); return 'thrust';
    case 'sword': arm(R, [.08, -.04, .28], [.26, .02, .27]); b.box(.3, .03, .27, .05, .05, .17, GOLD, { r: .015 }); b.prof([[0, -.05], [.5, -.045], [.64, .005], [.5, .055], [0, .05]], .03, STEEL, .32, .04, .27, { rz: .04 }); return 'swing';
    case 'katana': two([.18, .0, .14], [.24, .0, .02]); b.cyl(.27, .02, .09, .05, .05, .03, GOLD, { rz: PI / 2 }); b.prof([[0, -.01], [.4, .01], [.7, .09], [.78, .15], [.68, .15], [.38, .08], [0, .06]], .026, '#e8ecf0', .29, 0, .09); return 'swing';
    case 'club': arm(R, [.08, -.04, .28], [.26, .02, .27]); b.tube([.2, .02, .27], [.66, .08, .27], .035, '#6b4423', .075); b.sph(.67, .08, .27, .08, '#7a4e2a'); return 'swing';
    case 'torch': arm(R, [.08, .0, .28], [.24, .1, .27]); b.tube([.2, .04, .27], [.5, .34, .27], .03, '#6b4423', .04); b.sph(.55, .4, .27, .1, '#ff7a1f', { sy: 1.3 }); b.sph(.58, .5, .27, .06, '#ffd257', { sy: 1.4 }); return 'swing';
    case 'pick': arm(R, [.08, -.04, .28], [.26, .02, .27]); b.tube([.14, -.02, .27], [.7, .1, .27], .028, '#7a5a35'); b.tube([.52, .34, .27], [.68, .1, .27], .012, '#6d7278', .045); b.tube([.68, .1, .27], [.66, -.18, .27], .045, '#6d7278', .012); return 'swing';
    case 'bow': arm(Lf, [.16, .05, -.18], [.36, .07, -.08]); arm(R, [-.12, .08, .28], [.05, .09, .04]); b.tor(.18, .07, -.04, .42, .022, PI * .72, '#5a3a1e', { rz: -PI * .36 }); { const c = cos(PI * .36) * .42, s = sin(PI * .36) * .42, n = empty ? [.18 + c, .07, -.04] : [.06, .09, 0]; b.tube([.18 + c, .07 + s, -.04], n, .008, '#f1e9d2'); b.tube([.18 + c, .07 - s, -.04], n, .008, '#f1e9d2') } if (!empty) { b.tube([.06, .09, 0], [.74, .07, -.06], .018, '#e8d9b4'); b.add(new T.CylinderGeometry(.002, .045, .13, 5), STEEL, .8, .07, -.065, { rz: -PI / 2 }) } return 'shoot';
    case 'xbow': two([.08, .0, .14], [.3, .0, .04]); b.box(.22, .03, .08, .6, .06, .07, WOOD); b.tor(.36, .05, .08, .26, .022, PI * .8, '#3a2414', { rx: PI / 2, rz: 0, ry: 0 }); if (!empty) { b.tube([.2, .07, .08], [.62, .07, .08], .02, '#e8d9b4'); b.add(new T.CylinderGeometry(.002, .045, .11, 5), STEEL, .67, .07, .08, { rz: -PI / 2 }) } return 'shoot';
    case 'jav': arm(R, [-.04, .2, .3], [.02, .34, .27]); if (!empty) { pole(-.42, .5, .36, .27, WOOD, .024); tip(.5, .36, .27, .2) } for (const z of [0, .05]) b.tube([-.3, -.2, -.24 - z], [.35, .3, -.26 - z], .014, WOOD); return 'throw';
    case 'rock': arm(R, [-.05, .25, .24], [.08, .42, .1]); arm(Lf, [-.05, .25, -.24], [.08, .42, -.1]); if (!empty) b.add(new T.IcosahedronGeometry(.21, 1), '#8d877c', .08, .55, 0, { sy: .85 }); return 'throw';
    case 'star': arm(R, [.0, .1, .32], [.14, .22, .28]); arm(Lf, [.1, -.08, -.26], [.22, .02, -.14]); if (!empty) for (let i = 0; i < 4; i++) b.add(new T.CylinderGeometry(.002, .06, .2, 4), STEEL, .2 + cos(i * PI / 2) * .08, .26 + sin(i * PI / 2) * .08, .28, { rz: i * PI / 2 - PI / 2, sz: .3 }); return 'throw';
    case 'gren': arm(R, [-.02, .18, .3], [.1, .32, .28]); arm(Lf, [.08, -.08, -.26], [.2, -.02, -.14]); if (!empty) { b.sph(.13, .41, .28, .1, '#222'); b.sph(.16, .53, .28, .045, '#ffb347', { seg: 6 }) } return 'throw';
    case 'det': arm(R, [.02, .02, .3], [.16, .12, .24]); arm(Lf, [.02, -.1, -.28], [.1, -.2, -.24]); b.box(.17, .19, .24, .07, .17, .07, '#2a2a26', { r: .02 }); b.sph(.17, .29, .24, .035, '#ff3b30', { seg: 6 }); return 'none';
    case 'rifle': case 'sniper': case 'musket': case 'musketb': case 'bayonet': {
      const old = w[0] === 'm' || w === 'bayonet', L = w === 'sniper' ? .95 : old ? .88 : .74; two([.06, -.03, .14], [.34, -.01, .06]); b.prof([[-.18, -.08], [-.16, .03], [.05, .05], [L * .72, .045], [L * .72, .005], [.05, -.005]], .06, old ? '#7a4f2a' : '#5a3e24', 0, 0, .1); b.tube([.04, .055, .1], [L, .055, .1], .02, '#2f3034'); b.box(.1, .06, .1, .18, .05, .05, '#2a2a2c', { r: .012 });
      if (w === 'sniper') b.tube([.06, .13, .1], [.32, .13, .1], .032, '#17181a'); if (w === 'musketb' || w === 'bayonet') b.add(new T.CylinderGeometry(.002, .024, .32, 5), '#eef1f4', L + .14, .065, .1, { rz: -PI / 2 }); return w === 'bayonet' ? 'thrust' : 'shoot'
    }
    case 'smg': two([.08, -.03, .14], [.3, -.02, .06]); b.box(.2, .03, .1, .42, .08, .06, '#2a2a2c', { r: .015 }); b.tube([.4, .04, .1], [.6, .04, .1], .02, '#1c1c1e'); b.cyl(.28, -.06, .1, .06, .06, .05, '#1c1c1e', { rx: PI / 2 }); return 'shoot';
    case 'mg': two([.06, -.04, .14], [.3, -.03, .04]); b.box(.2, .02, .1, .5, .11, .09, '#2f3034', { r: .02 }); b.tube([.4, .03, .1], [.92, .03, .1], .035, '#1e1e20'); b.tube([.72, .0, .1], [.8, -.55, -.06], .016, '#1e1e20'); b.tube([.72, .0, .1], [.8, -.55, .26], .016, '#1e1e20'); b.box(.2, -.08, .16, .16, .15, .1, '#6b5a2a', { r: .02 }); return 'shoot';
    case 'rpg': arm(R, [.0, .02, .3], [.14, .1, .2]); arm(Lf, [.12, .0, -.2], [.32, .1, .06]); b.tube([-.5, .22, .18], [.56, .22, .18], .06, P.mt); b.cyl(-.52, .22, .18, .05, .1, .1, '#33342f', { rz: -PI / 2 }); if (!empty) b.add(new T.CylinderGeometry(.02, .1, .28, 10), '#4e5a32', .66, .22, .18, { rz: -PI / 2 }); b.box(.12, .12, .18, .05, .14, .04, '#222', { r: .01 }); return 'shoot';
    case 'mortar': arm(R, [.12, -.08, .28], [.3, .0, .16]); arm(Lf, [.12, -.08, -.28], [.3, -.05, -.1]); b.tube([.36, -.62, .02], [.62, .16, .02], .07, '#3a3a32'); b.cyl(.36, -.63, .02, .17, .19, .05, '#2a2a22'); b.tube([.54, -.1, .02], [.72, -.63, .18], .018, '#2a2a22'); b.tube([.54, -.1, .02], [.72, -.63, -.14], .018, '#2a2a22'); return 'none';
    case 'drum': arm(R, [.1, .02, .32], [.26, .12, .2]); arm(Lf, [.1, .02, -.32], [.26, .12, -.2]); b.cyl(.34, -.12, 0, .22, .22, .24, '#9c2f2c'); b.cyl(.34, .005, 0, .215, .215, .02, '#efe4c8'); for (const y of [-.02, -.22]) b.tor(.34, y, 0, .22, .02, PI * 2, GOLD, { rx: PI / 2 }); b.tube([.26, .12, .2], [.38, .06, .08], .015, WOOD); b.tube([.26, .12, -.2], [.38, .06, -.08], .015, WOOD); return 'drum';
    case 'flamer': two([.06, -.03, .14], [.32, -.02, .06]); b.tube([-.05, .02, .1], [.62, .02, .1], .035, '#3a3a32'); b.cyl(.66, .02, .1, .055, .035, .08, '#222', { rz: -PI / 2 }); b.sph(.72, .02, .1, .035, '#ffb347', { seg: 6 }); return 'shoot';
    default: arm(R, [.02, -.12, .28], [.12, -.22, .26]); arm(Lf, [.02, -.12, -.28], [.12, -.22, -.26]); return 'none';
  }
}
const EMPTIES = { bow: 1, xbow: 1, jav: 1, rock: 1, star: 1, gren: 1, rpg: 1 };
const TWOHAND = { ji: 1, fork: 1, katana: 1, bow: 1, xbow: 1, rock: 1, star: 1, gren: 1, det: 1, rifle: 1, sniper: 1, musket: 1, musketb: 1, bayonet: 1, smg: 1, mg: 1, rpg: 1, mortar: 1, drum: 1, flamer: 1 };
function shieldOn(b, sh, P, nc, x = .27, y = .6, z = -.17, k = 1) {
  if (sh === 'round') { b.sph(x - .1, y, z, .3 * k, P.mt, { half: .36, rz: -PI / 2, sy: .62, seg: 20 }); b.tor(x + .015, y, z, .24 * k, .022, PI * 2, shade(P.mt, -.25), { ry: PI / 2 }); b.sph(x + .02, y, z, .16 * k, nc, { half: .4, rz: -PI / 2, sy: .55 }); b.sph(x + .09, y, z, .035, GOLD, { seg: 8 }) }
  else if (sh === 'scutum') { b.box(x + .02, y - .05, z, .06, .66, .42, nc, { r: .03 }); for (const d of [-.31, .31]) b.box(x + .03, y - .05 + d, z, .07, .04, .43, GOLD, { r: .01 }); b.box(x + .055, y - .05, z, .02, .5, .04, GOLD, { r: .005 }); b.sph(x + .05, y - .05, z, .075, GOLD) }
  else if (sh === 'violin') { for (const d of [-.17, .17]) { b.sph(x - .06, y + d, z, .25 * k, '#5b2a86', { half: .4, rz: -PI / 2, sy: .5, seg: 18 }); b.tor(x + .02, y + d, z, .2 * k, .024, PI * 2, GOLD, { ry: PI / 2 }) } b.box(x + .06, y, z, .03, .2, .2, '#5b2a86', { r: .01 }); b.sph(x + .08, y, z, .06, GOLD, { seg: 10 }) }
  else if (sh === 'wicker') { b.box(x + .02, y - .02, z, .06, .8, .46, '#c09c5e', { r: .02 }); for (let i = 0; i < 6; i++) b.box(x + .045, y - .35 + i * .13, z, .04, .03, .47, '#8f6d3a', { r: .008 }); b.box(x + .05, y - .02, z, .04, .1, .47, nc, { r: .01 }) }
  else if (sh === 'rect') { b.box(x + .02, y - .05, z, .055, .54, .38, '#a8864f', { r: .02 }); b.box(x + .04, y - .05, z, .04, .1, .39, nc, { r: .01 }); b.sph(x + .05, y - .05, z, .05, '#6f6149') }
  else if (sh) { const c = sh === 'kite' ? nc : sh === 'kiteX' ? '#f4f0e6' : '#26262a', x2 = sh === 'kiteX' ? RED : '#f4f0e6'; b.plate([[-.21, .2], [0, .27], [.21, .2], [.19, -.02], [0, -.4], [-.19, -.02]], .06, c, x + .02, y, z, { bev: .015 }); b.box(x + .055, y - .03, z, .02, .5, .055, x2, { r: .005 }); b.box(x + .055, y + .07, z, .02, .055, .32, x2, { r: .005 }) }
}
const ARMOR = { crest: 1, crestW: 1, crestG: 1, galea: 1, murmillo: 1, kabuto: 1, greathelm: 1, spike: 1, cuir: 1, crown: 1, kettle: 1, khan: 1 }, COAT = { shako: 1, bearskin: 1, tricorne: 1, bicorne: 1, mitre: 1, bonnet: 1, bork: 1, turbanS: 1 };
/* the whole soldier above the hips, without the moving weapon arm(s) */
function torso(b, f, L, P, rider) {
  const cl = L.cl || P.cl, nc = NAT[f], era = F[f].era, metal = L.h === 'crestG' ? GOLD : P.mt, old = era === 'bc' || era === 'med';
  b.box(0, .58, 0, .29, .42, .4, cl, { r: .11 });
  if (ARMOR[L.h] && !L.surcoat) { b.box(.01, .63, 0, .32, .29, .42, metal, { r: .11 }); for (const z of [-1, 1]) b.sph(0, .76, z * .215, .1, metal, { sy: .8 }) }
  if (L.surcoat || L.sh === 'kiteX' && !L.hero) { b.box(.155, .56, 0, .015, .34, .07, RED, { r: .004 }); b.box(.155, .62, 0, .015, .07, .24, RED, { r: .004 }); b.box(-.155, .56, 0, .015, .34, .07, RED, { r: .004 }); b.box(-.155, .62, 0, .015, .07, .24, RED, { r: .004 }) }
  if (!rider && old && !L.kilt) b.cyl(0, .36, 0, .2, .27, .2, L.clay ? P.cl2 : ARMOR[L.h] ? P.cl2 : cl, { seg: 12, sx: .85 });
  if (!rider && COAT[L.h] && !L.kilt) b.cyl(-.02, .35, 0, .19, .245, .18, cl, { seg: 12, sx: .85 });
  if (L.scales) { b.box(.01, .62, 0, .33, .3, .44, GOLD, { r: .1 }); for (let i = 0; i < 3; i++) b.box(.012, .53 + i * .08, 0, .345, .018, .4, '#a87c1e', { r: .005 }); b.cyl(0, .27, 0, .215, .29, .3, cl, { seg: 14, sx: .88 }); b.cyl(0, .135, 0, .292, .296, .035, GOLD, { seg: 14, sx: .88 }); for (const z of [-1, 1]) b.sph(0, .78, z * .22, .105, GOLD, { sy: .75 }) }
  if (L.kilt) { b.cyl(0, .35, 0, .19, .27, .2, '#2f5a3a', { seg: 14, sx: .9 }); b.cyl(0, .33, 0, .245, .25, .03, RED, { seg: 14, sx: .9 }) }
  b.box(0, .41, 0, .31, .07, .41, P.cl2, { r: .03 }); b.box(.155, .41, 0, .03, .06, .08, GOLD, { r: .01 });
  if (COAT[L.h]) for (const s of [-1, 1]) for (const x of [-.15, .15]) b.box(x, .6, 0, .02, .46, .055, P.cl2, { rx: s * .75, r: .005 });
  if (COAT[L.h]) for (const z of [-1, 1]) b.cyl(0, .79, z * .2, .08, .09, .035, L.hero ? GOLD : P.cl2);
  if (L.vest) { b.box(.0, .61, 0, .35, .3, .42, P.cl2, { r: .06 }); for (const z of [-.12, 0, .12]) b.box(.18, .54, z, .06, .12, .09, shade(P.cl2, -.18), { r: .015 }) }
  if (L.charges) { b.box(0, .6, 0, .34, .28, .42, '#4a4636', { r: .05 }); for (const z of [-.13, -.045, .045, .13]) b.cyl(.18, .59, z, .035, .035, .22, '#c2492f'); b.box(.19, .59, 0, .06, .03, .38, '#1e1e1e', { r: .005 }) }
  if (L.pack) { b.box(-.22, .62, 0, .17, .3, .3, P.cl2, { r: .05 }); b.cyl(-.22, .8, 0, .06, .06, .34, shade(P.cl2, .15), { rx: PI / 2 }) }
  if (L.tanks) for (const z of [-.09, .09]) { b.cyl(-.24, .62, z, .08, .08, .36, '#5a5a50'); b.sph(-.24, .8, z, .08, '#5a5a50') }
  if (L.cloak) b.prof([[0, 0], [-.08, -.28], [-.2, -.58], [-.24, -.58], [-.14, -.26], [-.05, 0]], .42, P.cl2, -.13, .8, 0, { bev: .012 });
  if (L.sashimono) b.tube([-.17, .5, 0], [-.17, 1.55, 0], .016, '#3a2a1a');
  if (L.w === 'bow' || L.w === 'xbow') { b.cyl(-.19, .64, .06, .06, .05, .32, LEATHER, { rx: .35 }); for (const d of [-.02, .02, .05]) b.tube([-.19, .78, d], [-.19, .88, d - .03], .012, '#efe6cf') }
  b.cyl(0, .8, 0, .075, .085, .1, P.sk); b.sph(.005, .96, 0, .17, P.sk);
  if (L.h !== 'greathelm') { for (const z of [-.062, .062]) b.sph(.158, .975, z, .023, '#1a120c', { seg: 6, vs: 5 }); b.sph(.17, .935, 0, .026, shade(P.sk, -.08), { seg: 6, vs: 5 }) }
  helm(b, L.h, P, L);
  if (!TWOHAND[L.w] && L.w) { const g = [.17, .56, -.23]; b.tube([0, .72, -.22], [.03, .6, -.29], .074, cl); b.tube([.03, .6, -.29], g, .062, cl); b.sph(g[0], g[1], g[2], .065, P.sk, { seg: 8, vs: 6 }) }
  if (L.wall === 2) shieldOn(b, L.sh, P, nc, .36, .6, 0, 1.45); else shieldOn(b, L.sh, P, nc, .27, L.wall ? .56 : .6, -.17, L.wall ? 1.22 : 1);
}
const keys = new WeakMap(), lkey = (f, L) => { let o = keys.get(L); if (!o) keys.set(L, o = {}); return o[f] || (o[f] = lookKey(f, L)) }, lookKey = (f, L) => f + (L.clay ? 'c' : '') + [L.h, L.w, L.sh, L.cl, L.plume, L.cloak, L.pack, L.vest, L.charges, L.kilt, L.tanks, L.wall, L.surcoat, L.hero, L.sashimono].join();
const MOVE = {};
function man(st, base, f, L, e, tint, mat = 's', o = {}) {
  const P = L.clay ? CLAY : PAL[f], k = lkey(f, L), an = pose(e), p = an.p, w = sin(e.walk || 0), mv = o.still ? 0 : 1, empty = EMPTIES[L.w] && !an.loaded;
  const up = model('u' + k + (o.rider ? 'r' : ''), () => { const b = new Build(); torso(b, f, L, P, o.rider); return b.done(o.rider ? 0 : .5) });
  const wk = L.w + k + (empty ? 'E' : ''), wp = model('w' + wk, () => { const b = new Build(); MOVE[L.w] = arms(b, L.w, P, L.cl || P.cl, empty); return b.done(0) }), mt = an.melee && MOVE[L.w] === 'shoot' ? 'thrust' : MOVE[L.w], blow = mt === 'swing' || mt === 'thrust';
  /* the whole body goes into the blow: twist and lean back to wind up, step in to strike */
  const bob = o.rider ? 0 : Math.abs(w) * .045 * mv, lean = (o.lean || 0) + (blow ? p > 0 ? p * .2 : p * .16 : mt === 'throw' ? p * .22 : -an.rec * .12), step = blow ? p > 0 ? p * .22 : p * .1 : -an.rec * .06, twist = mt === 'swing' ? p * .5 : mt === 'thrust' ? p * .22 : 0, body = lean || bob || step || twist ? at(base, step, bob, 0, twist, -lean) : base;
  if (!o.rider) {
    const skin = P.sk, bare = F[f].era === 'bc' && !L.clay || L.kilt, lg = model('l' + f + (L.kilt ? 'k' : '') + (L.clay ? 'c' : '') + (L.cl || ''), () => {
      const b = new Build(), c = bare ? skin : L.h === 'hood' ? L.cl : P.lt; b.tube([0, 0, 0], [0, -.3, 0], .085, c, .068); b.tube([0, -.16, 0], [0, -.32, 0], .078, bare ? LEATHER : shade(P.lt, -.35)); b.box(.035, -.335, 0, .2, .09, .125, bare ? LEATHER : '#2a211a', { r: .035 }); return b.done(0)
    });
    st.put('l' + f + (L.kilt ? 'k' : '') + (L.clay ? 'c' : '') + (L.cl || ''), lg, mat, at(base, 0, .38, .1, 0, w * .62 * mv), ...tint); st.put('l' + f + (L.kilt ? 'k' : '') + (L.clay ? 'c' : '') + (L.cl || ''), lg, mat, at(base, 0, .38, -.1, 0, -w * .62 * mv), ...tint);
  }
  st.put('u' + k + (o.rider ? 'r' : ''), up, mat, body, ...tint);
  const sw = w * .06 * mv; let rz = sw, x = 0, y = .66, ry = 0;
  if (mt === 'swing') { ry = p < 0 ? p * 1.35 : p * .85; rz = sw + (p < 0 ? .3 - p * .45 : lerp(.3, -.22, p)) } else if (mt === 'thrust') { x = p < 0 ? p * .42 : p * .26; rz = sw * (1 - Math.abs(p)); y = .66 + (p < 0 ? -p * .05 : 0) } else if (mt === 'shoot') { x = -an.rec * .17; rz = lerp(-.42, 0, an.aimed) + an.rec * .24 + sw * (1 - an.aimed) } else if (mt === 'throw') rz = p < 0 ? .12 - p * .75 : lerp(.12, -1.05, p); else if (mt === 'drum') rz = sin((e.id || 0) + uTime.value * 11) * .06;
  st.put('w' + wk, wp, mat, at(body, x, y, 0, ry, rz), ...tint);
  if (L.sashimono) flag(st, f, at(body, -.17, 1.5, 0, PI, 0, 0, .34), mat);
}
function flagGeo(f, plain) {
  return model((plain ? 'sg' : 'fl') + f, () => {
    const g = new T.PlaneGeometry(1, .66, plain ? 1 : 10, plain ? 1 : 2); g.translate(plain ? 0 : .5, plain ? 0 : -.33, 0); const i = Object.keys(F).indexOf(f), u = g.attributes.uv, x0 = (i % 5) / 5, y1 = 1 - (i / 5 | 0) / 4;
    for (let k = 0; k < u.count; k++) u.setXY(k, x0 + .004 + u.getX(k) * .192, y1 - (128 / 512) * (86 / 128) * (1 - u.getY(k)) * .98 - .002); return g
  });
}
const flag = (st, f, m, mat) => { if (mat && mat !== 's') return; st.put('fl' + f, flagGeo(f), 'flag', m) };
const sign = (st, f, m) => st.put('sg' + f, flagGeo(f, true), 'sign', m);

/* ================= horses, elephants, chariots ================= */
const horseCol = (f, L) => L.horse || (f === 'mongols' ? '#a5794c' : f === 'england' || f === 'jerusalem' ? '#e4ddd0' : f === 'samurai' ? '#4a3222' : f === 'voc' ? '#8a5a34' : '#704a2c');
function horseGeo(f, hc, cloth) {
  const b = new Build(), mane = shade(hc, -.6), nc = NAT[f];
  b.sph(-.05, .72, 0, .24, hc, { sx: 1.75, sy: 1.02, sz: .95 }); b.sph(.24, .76, 0, .22, hc, { sx: 1, sy: 1.1, sz: .9 }); b.sph(-.34, .75, 0, .225, hc);
  b.tube([.28, .82, 0], [.55, 1.2, 0], .15, hc, .1); b.sph(.6, 1.22, 0, .12, hc, { sx: 1.05 }); b.tube([.6, 1.22, 0], [.82, 1.06, 0], .1, hc, .07); b.sph(.83, 1.05, 0, .075, shade(hc, -.25));
  for (const z of [-.055, .055]) { b.cyl(.54, 1.35, z, .004, .035, .12, hc, { seg: 6 }); b.sph(.67, 1.22, z * 1.6, .022, '#120c08', { seg: 6, vs: 5 }) }
  b.prof([[0, 0], [.27, .39], [.21, .46], [-.1, .06]], .07, mane, .25, .92, 0); b.tube([-.5, .82, 0], [-.68, .42, 0], .06, mane, .02);
  if (cloth) { b.box(-.03, .72, 0, .86, .34, .5, cloth, { r: .12 }); b.box(-.03, .56, 0, .87, .05, .51, f === 'england' ? '#c8102e' : nc, { r: .02 }); b.box(.02, .74, 0, .1, .32, .52, f === 'england' ? '#c8102e' : RED, { r: .02 }) }
  b.box(-.06, .89, 0, .34, .12, .42, nc, { r: .05 }); b.box(-.06, .95, 0, .26, .08, .28, LEATHER, { r: .035 }); b.tube([.72, 1.13, .06], [.12, 1.0, .1], .012, '#1e140c'); return b.done(.6);
}
const horseLeg = hc => { const b = new Build(); b.tube([0, 0, 0], [0, -.28, 0], .075, hc, .05); b.tube([0, -.26, 0], [0, -.5, 0], .045, shade(hc, -.3), .04); b.cyl(0, -.53, 0, .045, .06, .07, '#1e1610'); return b.done(0) };
const riderLegs = P => { const b = new Build(); for (const z of [-1, 1]) { b.tube([0, .42, z * .1], [.12, .3, z * .25], .085, P.lt); b.tube([.12, .3, z * .25], [.05, .05, z * .27], .07, '#2a211a'); b.box(.09, .02, z * .27, .18, .08, .11, '#2a211a', { r: .03 }) } return b.done(0) };
function legs4(st, key, geo, base, xs, z, y, walk, amp, tint, mat) { const w = sin(walk), v = sin(walk + 1.1); st.put(key, geo, mat, at(base, xs[0], y, z, 0, w * amp), ...tint); st.put(key, geo, mat, at(base, xs[0], y, -z, 0, -w * amp), ...tint); st.put(key, geo, mat, at(base, xs[1], y, z, 0, -v * amp), ...tint); st.put(key, geo, mat, at(base, xs[1], y, -z, 0, v * amp), ...tint) }
function horseman(st, base, f, L, e, tint, mat) {
  const hc = horseCol(f, L), cloth = f === 'england' || f === 'jerusalem' ? '#f2eee4' : '', w = (e.walk || 0) * .8, an = pose(e), bob = Math.abs(sin(w)) * .05, pit = sin(w) * .04 + (an.p < 0 ? -an.p * .16 : -an.p * .07), b = at(base, an.p > 0 ? an.p * .24 : an.p * .1, bob + (an.p < 0 ? -an.p * .06 : 0), 0, 0, pit), P = PAL[f];
  st.put('hb' + f + hc, model('hb' + f + hc, () => horseGeo(f, hc, cloth)), mat, b, ...tint); legs4(st, 'hl' + hc, model('hl' + hc, () => horseLeg(hc)), base, [.24, -.33], .12, .58, w, .6, tint, mat);
  const r = at(b, -.06, .56, 0, 0, 0, 0, .95); st.put('rl' + f, model('rl' + f, () => riderLegs(P)), mat, r, ...tint); man(st, r, f, L, { an: e.an, walk: 0, id: e.id }, tint, mat, { rider: 1 });
}
function elephant(st, base, f, L, e, tint, mat) {
  const g = '#8f8c88', nc = NAT[f], w = (e.walk || 0) * .5, p = pose(e).p, a = Math.max(0, -p), b = at(base, p * .16, Math.abs(sin(w)) * .03 + a * .12, 0, 0, p < 0 ? -p * .24 : -p * .1, sin(w) * .02);
  st.put('elb', model('elb', () => {
    const b = new Build(); b.sph(-.1, .95, 0, .48, g, { sx: 1.35, sy: 1.02, sz: .98 }); b.sph(.62, 1.2, 0, .33, g, { sy: 1.05 }); b.sph(.72, 1.42, 0, .2, g); for (const z of [-1, 1]) { b.sph(.5, 1.22, z * .36, .27, shade(g, -.12), { sx: .85, sz: .22, ry: z * .5 }); b.sph(.92, 1.3, z * .16, .035, '#1a120c', { seg: 8 }); b.tube([.82, 1.02, z * .17], [1.12, .9, z * .22], .05, '#f6f0df', .035); b.tube([1.12, .9, z * .22], [1.34, 1.0, z * .2], .035, '#f6f0df', .008); b.tor(.9, .98, z * .18, .06, .02, PI * 2, GOLD, { ry: PI / 2 }) }
    b.tube([-.72, 1.1, 0], [-.86, .62, 0], .035, g, .02); b.box(-.12, 1.18, 0, .86, .5, 1.02, nc, { r: .16 }); b.box(-.12, .96, 0, .88, .07, 1.04, GOLD, { r: .02 }); b.box(.86, 1.42, 0, .1, .24, .26, nc, { r: .03, rz: .35 }); b.sph(.92, 1.45, 0, .05, GOLD, { seg: 8 });
    b.box(-.14, 1.52, 0, .74, .1, .74, WOOD); for (const x of [-.48, .2]) b.box(x, 1.72, 0, .06, .34, .74, '#8a6238', { r: .02 }); for (const z of [-.35, .35]) { b.box(-.14, 1.72, z, .74, .34, .05, '#8a6238', { r: .02 }); b.box(-.14, 1.74, z * 1.08, .5, .16, .02, nc, { r: .005 }) } for (const x of [-.48, .2]) for (const z of [-.35, .35]) b.cyl(x, 1.95, z, .03, .03, .16, GOLD); return b.done(.8)
  }), mat, b, ...tint);
  legs4(st, 'ell', model('ell', () => { const b = new Build(); b.tube([0, 0, 0], [0, -.62, 0], .19, g, .155); b.cyl(0, -.62, 0, .165, .18, .08, shade(g, -.2)); for (const z of [-.08, 0, .08]) b.sph(.15, -.63, z, .035, '#e8e2d2', { seg: 6 }); return b.done(0) }), base, [.36, -.46], .24, .68, w, .3, tint, mat);
  st.put('elt', model('elt', () => { const b = new Build(); b.tube([0, 0, 0], [.2, -.3, 0], .13, g, .1); b.tube([.2, -.3, 0], [.22, -.62, 0], .1, g, .075); b.tube([.22, -.62, 0], [.36, -.8, 0], .075, g, .055); return b.done(0) }), mat, at(b, .86, 1.12, 0, 0, a * 1.3 + sin(uTime.value * 2 + (e.id || 0)) * .08), ...tint);
  man(st, at(b, .0, 1.22, .14, 0, 0, 0, .78), f, { h: 'tiara', w: 'bow' }, { atkT: 0, id: 1 }, tint, mat, { rider: 1 }); man(st, at(b, -.28, 1.22, -.14, 0, 0, 0, .78), f, { h: 'tiara', w: 'spear' }, { atkT: 0, id: 2 }, tint, mat, { rider: 1 });
}
const wheelGeo = (r, c = WOOD) => model('wh' + r + c, () => { const b = new Build(); b.tor(0, 0, 0, r, r * .16, PI * 2, shade(c, -.3), { seg: 20 }); for (let i = 0; i < 4; i++) b.box(0, 0, 0, r * 2, r * .14, r * .14, c, { rz: i * PI / 4, r: .01 }); b.cyl(0, 0, 0, r * .22, r * .22, r * .45, shade(c, -.4), { rx: PI / 2 }); return b.done(0) });
const wheel = (st, base, x, y, z, r, spin, tint, mat, c = WOOD) => st.put('wh' + r + c, wheelGeo(r, c), mat, at(base, x, y, z, 0, -spin), ...tint);
function chariot(st, base, f, L, e, tint, mat) {
  const P = PAL[f], w = (e.walk || 0) * .8, nc = NAT[f], hc = '#704a2c';
  for (const z of [-.26, .26]) { const h = at(base, .5, Math.abs(sin(w + z)) * .04, z, 0, 0, 0, .8); st.put('hb' + f + hc, model('hb' + f + hc, () => horseGeo(f, hc, '')), mat, h, ...tint); legs4(st, 'hl' + hc, model('hl' + hc, () => horseLeg(hc)), h, [.24, -.33], .12, .58, w + z, .6, tint, mat) }
  st.put('ch' + f + (L.scythe || ''), model('ch' + f + (L.scythe || ''), () => {
    const b = new Build(); b.box(-.55, .42, 0, .7, .07, .74, WOOD); b.box(-.24, .66, 0, .06, .46, .74, nc, { r: .03 }); for (const z of [-.35, .35]) { b.prof([[-.3, 0], [.32, 0], [.32, .46], [-.1, .4]], .05, nc, -.55, .43, z); b.box(-.45, .82, z, .5, .04, .06, GOLD, { rz: .1, r: .01 }) } b.box(-.24, .9, 0, .08, .05, .78, GOLD, { r: .01 }); b.tube([-.3, .42, 0], [.75, .62, 0], .03, WOOD); b.box(.5, .84, 0, .06, .06, .8, WOOD); b.tube([-.5, .34, -.5], [-.5, .34, .5], .035, '#4a3220');
    if (L.scythe) for (const z of [-1, 1]) b.prof([[0, 0], [.3, .04], [.55, .16], [.3, -.04], [0, -.05]], .025, STEEL, 0, 0, 0, { ry: -z * PI / 2 }).add(new T.CylinderGeometry(.002, .05, .5, 5), STEEL, -.5, .34, z * .78, { rx: z * PI / 2 }); return b.done(.5)
  }), mat, base, ...tint);
  for (const z of [-.46, .46]) wheel(st, base, -.5, .34, z, .32, w * .8, tint, mat);
  { const p = pose(e).p; if (p) base = at(base, p > 0 ? p * .2 : p * .08, 0, 0) }
  /* the crew: a spearman in front who strikes with the chariot's own attack, and an archer behind him who turns to his own target */
  const h = L.scythe ? 'tiara' : 'topknot', since = e.bt == null || !D.S.m ? 9 : D.S.m.t - e.bt, on = since < 1.6, rec = since < .3 ? (1 - since / .3) ** 2 : 0, look = on ? (e.lock ? e.aim : e.hd) - e.ba : -.25;
  man(st, at(base, -.3, .18, -.19, 0, 0, 0, .92), f, { h, w: 'spear' }, e, tint, mat, { rider: 1 });
  man(st, at(base, -.74, .34, .2, look, 0, 0, .95), f, { h, w: 'bow', cl: L.scythe ? '#c9a24a' : '#8d3b2e' }, { id: e.id, walk: 0, lock: 1, an: { p: 0, rec, up: 0, aimed: 1, loaded: since > .55, melee: false } }, tint, mat, { rider: 1 });
}
/* ================= siege engines and field guns ================= */
function siege(st, base, f, L, e, tint, mat) {
  const an = pose(e), a = an.rec, P = PAL[f], nc = NAT[f], w = (e.walk || 0) * .5, put = (k, fn, m) => st.put(k, model(k, fn), mat, m || base, ...tint);
  if (L.v === 'fieldgun') {
    const bronze = f !== 'britain'; for (const z of [-.34, .34]) wheel(st, base, .05, .36, z, .33, w, tint, mat, '#8a6238');
    put('fgc', () => { const b = new Build(); b.tube([.05, .36, -.36], [.05, .36, .36], .045, '#4a3a2a'); b.prof([[.25, .5], [-.1, .42], [-.95, .06], [-1, .0], [-.85, .0], [-.1, .28], [.25, .36]], .2, '#8a6238'); return b.done(.4) });
    put('fgb' + bronze, () => { const b = new Build(), c = bronze ? '#b08d45' : '#3e4046'; b.lathe(0, 0, 0, [[.004, -.42], [.06, -.4], [.13, -.32], [.14, -.05], [.11, .1], [.095, .62], [.12, .68], [.12, .74], [.07, .74]], c, { rz: -PI / 2 }); return b.done(0) }, at(base, .08 - a * .3, .52, 0, 0, .1));
    man(st, at(base, -.62, 0, .42, .2, 0, 0, .86), f, { h: 'shako', w: '' }, { atkT: 0, walk: e.walk }, tint, mat, { still: 0 });
  } else if (L.v === 'bombard') {
    for (const x of [-.55, 0, .55]) for (const z of [-.36, .36]) wheel(st, base, x, .2, z, .17, w, tint, mat); put('bmb', () => { const b = new Build(); b.box(0, .34, 0, 1.6, .16, .62, WOOD); for (const x of [-.6, -.1, .4]) b.box(x, .44, 0, .16, .16, .72, shade(WOOD, -.2)); return b.done(.4) });
    put('bmg', () => { const b = new Build(), c = '#a08a52'; b.lathe(0, 0, 0, [[.004, -.8], [.2, -.78], [.24, -.6], [.24, -.15], [.3, -.1], [.31, .0], [.31, .7], [.35, .74], [.35, .84], [.22, .84], [.2, .4]], c, { rz: -PI / 2, seg: 22 }); for (const y of [.2, .45]) b.tor(y, 0, 0, .315, .025, PI * 2, shade(c, -.2), { ry: PI / 2 }); return b.done(0) }, at(base, -a * .34, .74, 0, 0, .1));
  } else if (L.v === 'ram') {
    for (const x of [-.55, .5]) for (const z of [-.42, .42]) wheel(st, base, x, .22, z, .2, w, tint, mat); put('ram' + f, () => { const b = new Build(); b.box(0, .34, 0, 1.5, .1, .8, WOOD); for (const x of [-.62, .62]) for (const z of [-.36, .36]) b.tube([x, .3, z], [x, 1.02, z * .9], .045, WOOD); for (const z of [-1, 1]) { b.box(0, 1.16, z * .27, 1.62, .07, .66, shade(WOOD, .08), { rx: z * .72 }); for (let i = -3; i < 4; i++) b.box(i * .22, 1.19, z * .28, .04, .075, .66, shade(WOOD, -.25), { rx: z * .72, r: .01 }) } b.box(0, 1.38, 0, 1.64, .09, .12, nc); return b.done(.5) });
    put('rmb', () => { const b = new Build(); b.tube([-.7, 0, 0], [.85, 0, 0], .12, '#5e4126'); b.cyl(.95, 0, 0, .12, .16, .26, '#8d9197', { rz: -PI / 2 }); b.sph(1.06, 0, 0, .14, '#8d9197'); for (const x of [-.4, .4]) b.tor(x, 0, 0, .13, .025, PI * 2, '#8d9197', { ry: PI / 2 }); return b.done(0) }, at(base, an.p < 0 ? an.p * .5 : an.p * .42, .66 + Math.abs(an.p) * .05, 0));
  } else if (L.v === 'onager') {
    for (const x of [-.5, .5]) for (const z of [-.38, .38]) wheel(st, base, x, .2, z, .18, w, tint, mat); put('ong' + f, () => { const b = new Build(); for (const z of [-.3, .3]) { b.box(0, .34, z, 1.4, .15, .12, WOOD); b.tube([-.05, .36, z], [.22, 1.0, z], .055, WOOD); b.tube([.55, .36, z], [.22, 1.0, z], .045, WOOD) } b.box(.22, 1.02, 0, .13, .13, .76, shade(WOOD, -.2)); b.box(.14, 1.02, 0, .08, .18, .3, nc); for (const x of [-.6, .6]) b.box(x, .34, 0, .12, .13, .7, shade(WOOD, -.15)); b.cyl(-.2, .44, 0, .1, .1, .64, '#cbb58a', { rx: PI / 2 }); return b.done(.5) });
    put('ona', () => { const b = new Build(); b.tube([0, 0, 0], [-.92, 0, 0], .05, shade(WOOD, -.15)); b.sph(-.95, .02, 0, .17, shade(WOOD, -.3), { half: true, rx: PI, seg: 12 }); return b.done(0) }, at(base, -.2, .46, 0, 0, -.15 - an.up * 1.5)); if (an.loaded) put('stn', () => { const b = new Build(); blob(b, 0, 0, 0, .17, '#8d877c', 5); return b.done(0) }, at(base, -1.14, .67, 0));
  } else {
    for (const x of [-.55, .55]) for (const z of [-.4, .4]) wheel(st, base, x, .2, z, .18, w, tint, mat); put('trb' + f, () => { const b = new Build(); for (const z of [-.3, .3]) { b.box(0, .32, z, 1.5, .12, .12, WOOD); b.tube([-.5, .34, z], [0, 1.72, z * .55], .06, WOOD); b.tube([.5, .34, z], [0, 1.72, z * .55], .06, WOOD); b.tube([-.28, .95, z * .78], [.28, .95, z * .78], .035, shade(WOOD, -.2)) } b.tube([0, 1.72, -.3], [0, 1.72, .3], .06, '#4a4a4e'); for (const x of [-.7, .7]) b.box(x, .32, 0, .12, .12, .74, shade(WOOD, -.15)); return b.done(.6) });
    put('tra', () => { const b = new Build(); b.tube([.5, 0, 0], [-1.35, 0, 0], .07, shade(WOOD, -.1), .035); b.box(.52, -.24, 0, .4, .42, .4, '#5f6268', { r: .05 }); b.box(.52, -.02, 0, .1, .2, .1, WOOD); b.tube([-1.35, 0, 0], [-1.2, -.42, 0], .012, '#d9cba4'); return b.done(0) }, at(base, 0, 1.72, 0, 0, .62 - an.up * 2)); if (an.loaded) put('stt', () => { const b = new Build(); blob(b, 0, 0, 0, .19, '#8d877c', 5); return b.done(0) }, at(at(base, 0, 1.72, 0, 0, .62), -1.2, -.48, 0)); flag(st, f, at(base, -.7, 1.25, .42, flagYaw - yawOf(base), 0, 0, .5), mat);
  }
}
/* ================= vehicles ================= */
/* a three-masted merchantman with a gun deck. Bow along +x */
function ship(st, base, f, L, e, tint, mat) {
  const nc = NAT[f], t = uTime.value, g = e.guns3 || [0, 0], m = at(base, 0, -.16 + sin(t * 1.5) * .02, 0, 0, sin(t * 1.1) * .025, sin(t * 1.3) * .045 + (g[0] - g[1]) * .07), put = (k, fn, q) => st.put(k, model(k, fn), mat, q || m, ...tint);
  put('shp' + f, () => {
    const b = new Build(), H = '#6a4427', D = '#4b2f1b', hull = (w, l, x = 0) => [[l + x, 0], [l * .8 + x, -w * .55], [l * .45 + x, -w], [-l * .75 + x, -w], [-l + x, -w * .72], [-l + x, w * .72], [-l * .75 + x, w], [l * .45 + x, w], [l * .8 + x, w * .55]];
    b.slab(hull(.3, 1.0), .2, D, 0, .12, 0); b.slab(hull(.38, 1.12), .16, H, 0, .28, 0); b.slab(hull(.41, 1.17), .13, '#d9b36a', 0, .41, 0); b.slab(hull(.42, 1.2), .09, H, 0, .52, 0); b.slab(hull(.34, 1.06), .03, '#b98a55', 0, .57, 0);
    b.box(-.9, .66, 0, .5, .2, .66, H, { r: .03 }); b.box(-.9, .77, 0, .54, .04, .7, '#d9b36a', { r: .01 }); b.box(-1.02, .85, 0, .28, .14, .56, H, { r: .03 }); b.box(.82, .62, 0, .36, .12, .44, H, { r: .03 }); for (const z of [-.17, 0, .17]) b.box(-1.16, .64, z, .03, .11, .1, '#ffe7a0', { r: .01 });
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { b.box(-.62 + i * .27, .4, s * .405, .12, .1, .03, '#1d1a18', { r: .005 }); b.tube([-.62 + i * .27, .4, s * .38], [-.62 + i * .27, .4, s * .52], .032, '#2c2c2e') }
    b.tube([1.05, .56, 0], [1.6, .82, 0], .035, D, .02); for (const [x, h] of [[-.62, 1.6], [.0, 2.0], [.58, 1.7]]) { b.tube([x, .5, 0], [x, h, 0], .04, '#5a3a20', .022); b.cyl(x, h * .66 + .12, 0, .075, .06, .06, D) }
    return b.done(.4)
  });
  put('shs' + f, () => {
    const b = new Build(), sail = (x, y0, y1, w0, w1) => { for (let i = 0; i < 5; i++) { const q0 = i / 5, q1 = (i + 1) / 5, bow = q => sin(q * PI) * .13, y = q => lerp(y0, y1, q), wd = lerp(w0, w1, (q0 + q1) / 2), dx = bow(q1) - bow(q0), dy = y(q1) - y(q0); b.box(x + .05 + (bow(q0) + bow(q1)) / 2, (y(q0) + y(q1)) / 2, 0, .025, Math.hypot(dx, dy) + .012, wd * 2, i % 2 ? '#f6f0de' : '#efe7d0', { r: .008, rz: -Math.atan2(dx, dy) }) } b.tube([x + .03, y1 + .01, -w1 - .05], [x + .03, y1 + .01, w1 + .05], .02, '#5a3a20') };
    sail(-.62, .92, 1.42, .38, .3); sail(0, .84, 1.36, .56, .48); sail(0, 1.42, 1.82, .44, .34); sail(.58, .86, 1.32, .46, .4); sail(.58, 1.37, 1.6, .34, .28); b.prof([[.66, .74], [1.5, .8], [.66, 1.5]], .02, '#f3ecd8'); return b.done(0)
  });
  flag(st, f, at(m, 0, 2.2, 0, flagYaw - yawOf(base), 0, 0, .5), mat); flag(st, f, at(m, -1.2, 1.35, 0, flagYaw - yawOf(base), 0, 0, .42), mat);
}
/* one man's rowing boat, with a swinging pair of oars */
function rowboat(st, base, e, tint, mat) {
  const a = sin((e.walk || 0) * .7), put = (k, fn, q) => st.put(k, model(k, fn), mat, q, ...tint);
  put('rwb', () => { const b = new Build(), o = (w, l) => [[l, 0], [l * .55, -w], [-l * .8, -w], [-l, -w * .6], [-l, w * .6], [-l * .8, w], [l * .55, w]]; b.slab(o(.2, .52), .12, '#5a3a20', 0, .06, 0); b.slab(o(.27, .62), .1, '#8a5a30', 0, .16, 0); b.slab(o(.21, .53), .02, '#3b2616', 0, .215, 0); b.box(-.22, .23, 0, .1, .03, .44, '#a87442', { r: .01 }); return b.done(0) }, base);
  for (const s of [-1, 1]) put('oar', () => { const b = new Build(); b.tube([0, 0, -.12], [0, -.16, .55], .016, '#c79a5e'); b.box(0, -.18, .62, .09, .02, .2, '#c79a5e', { r: .008, rx: .24 }); return b.done(0) }, at(base, .05, .27, s * .22, (s < 0 ? PI : 0) + a * .5 * s, 0, 0));
}
/* sappers: a creeping heap of earth, then two men and a keg in a hole */
const kegGeo = () => { const b = new Build(); for (const [x, z, y] of [[-.2, 0, 0], [.2, .06, 0], [0, .0, .36]]) { b.lathe(x, y, z, [[.004, 0], [.15, .01], [.2, .18], [.15, .35], [.004, .36]], '#6a4a2e', { seg: 12 }); for (const q of [.09, .27]) b.tor(x, y + q, z, .18, .016, PI * 2, '#2f2f2c', { rx: PI / 2 }) } b.tube([0, .7, 0], [.1, .86, .02], .012, '#e6d9b8'); return b.done(0) };
function sappers(st, base, f, L, e, tint, mat, art) {
  const put = (k, fn, q) => st.put(k, model(k, fn), mat, q || base, ...tint);
  if (e.under) { const t = uTime.value * 9 + (e.id || 0); put('mnd', () => { const b = new Build(); blob(b, 0, 0, 0, .3, '#7a5c3a', 3, .75); blob(b, -.32, -.03, .06, .22, '#86673f', 5, .7); blob(b, -.58, -.05, -.05, .16, '#7a5c3a', 7, .6); for (const [x, y, z] of [[.18, .2, .12], [-.02, .24, -.14], [-.3, .13, .16]]) blob(b, x, y, z, .06, '#9a7a50', x * 9 + 4, 1); return b.done(.2) }, at(base, 0, sin(t) * .03, 0, 0, sin(t * .7) * .07)); return }
  put('hol', () => { const b = new Build(); for (let i = 0; i < 11; i++) { const a = i / 11 * PI * 2; blob(b, cos(a) * .52, .03, sin(a) * .5, .15 + (i % 3) * .03, i % 2 ? '#7a5c3a' : '#8a6a44', i + 1, .75) } b.cyl(0, .02, 0, .48, .48, .03, '#241a11', { seg: 18 }); for (const z of [-.3, .3]) b.box(-.34, .32, z, .09, .64, .09, '#8a6238', { r: .02 }); b.box(-.34, .66, 0, .12, .1, .82, '#7a5230', { r: .02 }); return b.done(.3) });
  man(st, at(base, -.02, .0, .24, .1, 0, 0, .8), f, L, e, tint, mat, { still: 1 }); man(st, at(base, -.1, -.12, -.2, -.2, 0, 0, .8), f, { ...L, w: '' }, { ...e, walk: 0 }, tint, mat, { still: 1 });
  put('keg', kegGeo, at(base, .52, 0, 0, 0, 0, 0, .82)); const k = .05 + .03 * Math.abs(sin(uTime.value * 23)); if (mat === 's') st.put('fzz', model('fzz', () => { const b = new Build(); b.sph(0, 0, 0, 1, '#ffd257', { seg: 8 }); return b.done(0) }), 's', at(base, .6, .72, .02, 0, 0, 0, k));
}
/* the WWII boss stands in the hatch of his tank: cap and brown coat, no badges or armband */
const VILLAIN_LOOK = { h: 'peaked', cl: '#7a6242' };
function vehicle(st, base, f, L, e, tint, mat, aim) {
  const P = PAL[f], hull = P.hull || P.cl, dk = shade(hull, -.28), lt = shade(hull, .12), mod = F[f].era === 'mod', a = pose(e).rec, w = (e.walk || 0) * .4, put = (k, fn, m) => st.put(k, model(k, fn), mat, m || base, ...tint), kk = L.v + f + (L.big || '') + (L.flame || '');
  const tyre = (x, z, r = .19) => put('ty' + r, () => { const b = new Build(); b.cyl(0, 0, 0, r, r, .17, '#232325', { rx: PI / 2, seg: 16 }); b.cyl(0, 0, 0, r * .55, r * .55, .18, '#8a8a84', { rx: PI / 2 }); b.box(0, 0, 0, r * .9, .03, .185, '#55554f', { r: .005 }); return b.done(0) }, at(base, x, r, z, 0, -w * 2));
  const track = (b, x1, x2, h, z, wd) => { b.prof([[x1 + .1, 0], [x2 - .16, 0], [x2, h * .55], [x2 - .06, h], [x1 + .06, h], [x1 - .06, h * .55]], wd, '#29292a', 0, .02, z, { bev: .03 }); const n = Math.round((x2 - x1) / .27); for (let i = 0; i < n; i++) b.cyl(x1 + .2 + i * (x2 - x1 - .4) / (n - 1), .15, z + Math.sign(z) * wd * .4, .12, .12, .08, '#5b5a52', { rx: PI / 2 }); for (let x = x1 + .02; x < x2 - .08; x += .13) b.box(x, h + .02, z, .05, .03, wd + .02, '#3d3d3b', { r: .005 }) };
  if (L.v === 'tank') {
    put('h' + kk, () => {
      const b = new Build(); for (const z of [-.46, .46]) track(b, -.92, .92, .36, z, .26); b.prof([[-.92, .2], [.72, .16], [.98, .36], [mod ? .7 : .6, .56], [-.86, .56], [-.95, .4]], .7, hull, 0, 0, 0, { bev: .03 }); for (const z of [-.47, .47]) b.box(-.02, .46, z, 1.82, .04, .3, lt, { r: .015 }); b.box(-.66, .58, 0, .42, .06, .56, dk, { r: .02 }); for (let i = 0; i < 4; i++) b.box(-.8 + i * .09, .62, 0, .03, .03, .5, '#2e2e2b', { r: .005 }); for (const z of [-.26, .26]) b.cyl(.86, .46, z, .05, .05, .05, '#f3e7b8', { rz: PI / 2 });
      if (mod) for (const z of [-.61, .61]) b.box(-.05, .33, z, 1.7, .24, .04, lt, { r: .015 }); else { b.box(-.35, .53, .5, .4, .09, .12, WOOD, { r: .02 }); b.tube([.1, .52, -.5], [.6, .52, -.5], .025, '#55554f') } return b.done(.5)
    });
    const tm = at(base, -.06, .58, 0, aim);
    put('t' + kk, () => {
      const b = new Build();
      if (mod) { b.prof([[-.55, 0], [.42, 0], [.62, .13], [.34, .3], [-.5, .3], [-.62, .16]], .8, lt, 0, .02, 0, { bev: .05 }); b.box(-.6, .16, 0, .22, .16, .62, dk, { r: .03 }); b.box(.1, .37, .22, .2, .12, .16, '#3a3d3a', { r: .03 }); b.cyl(-.12, .36, -.2, .13, .14, .08, dk) }
      else if (f === 'soviet') { b.lathe(0, 0, 0, [[.46, 0], [.45, .1], [.34, .27], [.2, .31], [.004, .32]], lt, { sx: 1.12 }); b.cyl(-.12, .33, 0, .16, .17, .06, dk) }
      else { b.box(-.02, .17, 0, .84, .3, .68, lt, { r: .1 }); b.box(-.44, .17, 0, .26, .2, .44, dk, { r: .05 }); b.cyl(-.12, .37, .1, .15, .16, .14, dk); b.box(.38, .17, 0, .16, .24, .4, dk, { r: .05 }) }
      b.tube([-.4, .3, -.28], [-.5, .95, -.28], .009, '#222'); if (f === 'soviet') b.box(.02, .2, .4, .16, .16, .02, '#c8102e', { r: .005, rx: -.4 }); return b.done(0)
    }, tm);
    put('g' + kk, () => { const b = new Build(); if (L.flame) { b.tube([0, 0, 0], [.55, 0, 0], .06, '#33332e'); b.cyl(.58, 0, 0, .085, .06, .1, '#222', { rz: -PI / 2 }); b.sph(.66, 0, 0, .05, '#ffb347') } else { const n = L.big ? 1.12 : .86; b.tube([0, 0, 0], [n, 0, 0], .05, dk, .042); b.cyl(n, 0, 0, .065, .065, .14, dk, { rz: PI / 2 }); if (mod) b.cyl(n * .55, 0, 0, .065, .065, .2, dk, { rz: PI / 2 }) } return b.done(0) }, at(tm, .42 - a * (L.flame ? .04 : .32), .17, 0));
    if (e.cmdr) man(st, at(tm, -.1, -.02, 0, 0, 0, 0, 1.05), f, VILLAIN_LOOK, { walk: 0, id: e.id }, tint, mat, { rider: 1, still: 1 });
    sign(st, f, at(tm, mod ? -.18 : -.28, mod ? .335 : .345, 0, -PI / 2 + 0, 0, -PI / 2, .3)); return;
  }
  if (L.v === 'halftrack') {
    tyre(.62, -.4); tyre(.62, .4); put('h' + kk, () => { const b = new Build(); for (const z of [-.42, .42]) track(b, -.9, .18, .3, z, .22); b.prof([[-.92, .25], [.95, .25], [.95, .5], [.42, .6], [.3, .82], [-.9, .82]], .62, hull, 0, 0, 0, { bev: .03 }); b.box(-.34, .84, 0, 1.0, .05, .5, '#2c2c28', { r: .02 }); b.box(.62, .47, 0, .5, .05, .82, lt, { r: .02 }); b.box(.4, .72, 0, .04, .1, .5, '#252a2e', { r: .01, rz: .5 }); return b.done(.5) });
    man(st, at(base, -.3, .42, 0, aim, 0, 0, .85), f, { h: 'stahl', w: 'mg' }, e, tint, mat, { rider: 1 }); return;
  }
  const truck = () => { for (const x of [-.72, -.3, .58]) for (const z of [-.34, .34]) tyre(x, z); put('h' + kk, () => { const b = new Build(); b.box(-.1, .36, 0, 1.9, .14, .6, dk); b.prof([[.36, .4], [.98, .4], [.98, .72], [.86, 1.04], [.38, 1.04]], .72, hull, 0, 0, 0, { bev: .04 }); b.box(.9, .88, 0, .05, .2, .6, '#27323a', { r: .02, rz: .35 }); for (const z of [-.365, .365]) b.box(.64, .88, z, .28, .18, .02, '#27323a', { r: .02 }); for (const z of [-.24, .24]) b.cyl(1.0, .54, z, .05, .05, .04, '#f3e7b8', { rz: PI / 2 }); b.box(.99, .4, 0, .06, .12, .74, '#3a3a36'); return b.done(.5) }) };
  if (L.v === 'rocket' || L.v === 'tel') {
    truck(); const m = at(base, -.35, .52, 0, aim, 0, 0);
    if (L.v === 'rocket') { const kt = f === 'soviet'; put('r' + kk, () => { const b = new Build(); b.box(0, .1, 0, .4, .14, .5, dk); if (kt) { for (let i = 0; i < 4; i++) { b.box(.05, .32, -.27 + i * .18, 1.25, .04, .05, '#55554a', { r: .01, rz: .32 }); b.tube([-.4, .24, -.27 + i * .18], [.55, .56, -.27 + i * .18], .05, '#7c8460'); b.add(new T.CylinderGeometry(.004, .05, .14, 8), '#b84a35', .61, .58, -.27 + i * .18, { rz: -PI / 2 + .32 }) } } else { b.box(0, .4, 0, 1.0, .42, .74, lt, { rz: .3 }); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) b.cyl(.49 - (j - 1) * .035, .55 + (j - 1) * .125, -.26 + i * .175, .05, .05, .04, '#1e1e1c', { rz: -PI / 2 + .3 }) } return b.done(0) }, m) }
    else put('r' + kk, () => { const b = new Build(); b.box(-.35, .1, 0, .3, .16, .5, dk); b.prof([[-.6, 0], [.75, .28], [.75, .34], [-.6, .08]], .34, lt, 0, .1, 0); b.tube([-.62, .24, 0], [.6, .52, 0], .13, '#eceae2'); b.add(new T.CylinderGeometry(.004, .13, .34, 14), '#c33', .76, .555, 0, { rz: -PI / 2 + .22 }); for (const z of [-1, 1]) b.box(-.58, .25, z * .16, .2, .03, .14, '#b9b6ac', { r: .005 }); return b.done(0) }, m);
    sign(st, f, at(base, .66, 1.06, 0, -PI / 2, 0, -PI / 2, .3)); return;
  }
  if (L.v === 'pickup') {
    for (const x of [-.56, .56]) for (const z of [-.33, .33]) tyre(x, z); put('h' + kk, () => { const b = new Build(); b.box(0, .36, 0, 1.75, .16, .66, lt); b.prof([[.1, .4], [.88, .4], [.88, .6], [.52, .66], [.4, .96], [-.02, .96], [-.08, .4]], .68, lt, 0, 0, 0, { bev: .04 }); b.box(.47, .8, 0, .05, .24, .56, '#27323a', { r: .02, rz: .4 }); for (const z of [-.345, .345]) b.box(.18, .8, z, .32, .17, .02, '#27323a', { r: .02 }); for (const z of [-.32, .32]) b.box(-.48, .54, z, .8, .2, .05, lt, { r: .02 }); b.box(-.87, .54, 0, .05, .2, .66, lt, { r: .02 }); for (const z of [-.23, .23]) b.cyl(.88, .5, z, .055, .055, .04, '#f3e7b8', { rz: PI / 2 }); b.tube([-.42, .44, 0], [-.42, .92, 0], .035, '#333'); return b.done(.5) });
    man(st, at(base, -.6, .3, 0, aim, 0, 0, .82), f, { h: 'cap', w: 'mg' }, e, tint, mat, { rider: 1 }); return;
  }
  /* nlos launcher */
  for (const x of [-.55, 0, .58]) for (const z of [-.36, .36]) tyre(x, z); put('h' + kk, () => { const b = new Build(); b.prof([[-.92, .3], [.9, .3], [1.0, .5], [.66, .82], [-.92, .82]], .72, hull, 0, 0, 0, { bev: .04 }); b.box(.82, .7, 0, .05, .16, .5, '#27323a', { r: .02, rz: .85 }); return b.done(.5) });
  put('r' + kk, () => { const b = new Build(); b.cyl(0, .06, 0, .2, .24, .12, dk); b.box(0, .32, 0, .66, .36, .72, lt, { rz: .3 }); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) b.box(.33 - (j - .5) * .05, .42 + (j - .5) * .17, -.26 + i * .175, .03, .12, .13, '#23231f', { rz: .3, r: .01 }); return b.done(0) }, at(base, -.36, .82, 0, aim)); sign(st, f, at(base, .3, .845, 0, -PI / 2, 0, -PI / 2, .3));
}
/* ================= aircraft ================= */
const spin = (st, m, r, mat, tint, y) => { st.put('pr' + r, model('pr' + r, () => { const b = new Build(); for (let i = 0; i < 3; i++) b.box(0, 0, 0, .02, r * 2, .06, '#2a2a2a', { rx: i * PI / 3, r: .008 }); b.sph(0, 0, 0, .06, '#444'); return b.done(0) }), mat, m, ...tint) };
function aircraft(st, base, f, L, e, tint, mat) {
  const P = PAL[f], hull = L.a === 'b2' ? '#3f444d' : P.hull || P.cl, dk = shade(hull, -.3), lt = shade(hull, .16), nc = NAT[f], t = uTime.value, key = 'ac' + L.a + f, put = (fn, k = key, m = base) => st.put(k, model(k, fn), mat, m, ...tint), body = (b, pts, c, seg = 14) => b.lathe(0, 0, 0, pts, c, { rz: -PI / 2, seg });
  switch (L.a) {
    case 'balloon': {
      const G = '#e2c15a', q = at(base, 0, sin(t * .9 + (e.id || 0)) * .05, 0, 0, sin(t * .7) * .04, sin(t * .8 + 1) * .05);
      put(() => { const b = new Build(); for (let i = 0; i < 12; i++) b.add(new T.SphereGeometry(.72, 3, 12, i / 12 * PI * 2, PI / 6), i % 2 ? '#2b4a9a' : '#f1ede3', 0, 1.0, 0, { sy: 1.08 }); b.add(new T.CylinderGeometry(.735, .735, .15, 28, 1, true), G, 0, 1.0, 0); b.tor(0, 1.08, 0, .73, .025, PI * 2, shade(G, -.2), { rx: PI / 2, seg: 28 }); b.tor(0, .92, 0, .73, .025, PI * 2, shade(G, -.2), { rx: PI / 2, seg: 28 }); b.cyl(0, .22, 0, .2, .13, .16, '#f1ede3'); b.sph(0, 1.79, 0, .07, G);
        for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; b.tube([cos(a) * .6, .68, sin(a) * .6], [cos(a) * .2, -.28, sin(a) * .2], .01, '#8a7a55') } b.cyl(0, -.4, 0, .25, .2, .28, '#9a6a38', { seg: 14 }); for (const y of [-.29, -.4, -.5]) b.tor(0, y, 0, .215 + (y + .5) * .15, .025, PI * 2, y > -.3 ? '#2b4a9a' : '#7a5028', { rx: PI / 2 }); return b.done(0) }, key, q);
      man(st, at(q, -.02, -.52, 0, 0, 0, 0, .52), f, { h: 'bicorne', w: '' }, { atkT: 0, walk: 0 }, tint, mat, { still: 1 }); flag(st, f, at(q, 0, 2.2, 0, flagYaw - yawOf(q), 0, 0, .42), mat); put(() => { const b = new Build(); b.tube([0, 0, 0], [0, .42, 0], .014, '#6a4a2a'); return b.done(0) }, 'blp', at(q, 0, 1.8, 0)); break
    }
    /* a crane: flaps, trails its legs, and stabs down with its neck when it strikes */
    case 'bird': {
      const W = '#f8f5ec', K = '#23252b', fl = t * 7.5 + (e.id || 0) * 1.7, p = pose(e).p || 0, m = at(base, 0, sin(fl) * -.05, 0, 0, -Math.max(0, p) * .55 + Math.max(0, -p) * .25, 0);
      put(() => { const b = new Build(); body(b, [[.004, -.36], [.1, -.28], [.17, -.05], [.15, .18], [.08, .34], [.004, .4]], W); b.slab([[-.22, .1], [-.5, .13], [-.56, 0], [-.5, -.13], [-.22, -.1]], .05, K, 0, .03, 0); for (const z of [-.05, .05]) { b.tube([-.2, -.08, z], [-.62, -.16, z], .022, '#3a3530'); b.tube([-.62, -.16, z], [-.98, -.12, z * 1.3], .018, '#3a3530'); b.box(-1.03, -.12, z * 1.3, .12, .02, .07, '#3a3530', { r: .006 }) } b.tor(.3, .1, 0, .085, .025, PI * 2, nc, { ry: PI / 2, seg: 14 }); return b.done(0) }, key, m);
      put(() => { const b = new Build(); b.tube([0, 0, 0], [.2, .16, 0], .075, W, .055); b.tube([.2, .16, 0], [.36, .4, 0], .055, K, .045); b.tube([.36, .4, 0], [.5, .5, 0], .046, K, .05); b.sph(.55, .52, 0, .085, W, { sx: 1.2 }); b.sph(.55, .585, 0, .055, '#d8352a', { sx: 1.25, sy: .6 }); for (const z of [-.07, .07]) b.sph(.6, .535, z, .016, '#111', { seg: 6 }); b.add(new T.CylinderGeometry(.004, .034, .3, 8), '#d2a63a', .77, .49, 0, { rz: -PI / 2 - .12 }); return b.done(0) }, key + 'n', at(m, .3, .08, 0, 0, -.15 - Math.max(0, p) * .7, 0));
      for (const s of [-1, 1]) { const a = sin(fl) * .55 + .12, a2 = sin(fl - .9) * .5 - .05, w1 = at(m, .04, .1, s * .1, 0, 0, -s * a);
        put(() => { const b = new Build(); b.slab([[.2, 0], [.24, s * .3], [.17, s * .56], [-.22, s * .54], [-.27, s * .25], [-.2, 0]], .045, W); return b.done(0) }, key + 'w' + s, w1);
        put(() => { const b = new Build(); b.slab([[.17, 0], [.12, s * .3], [-.02, s * .52], [-.12, s * .3], [-.2, 0]], .04, W); for (let i = 0; i < 5; i++) b.slab([[-.02 - i * .045, s * (.44 - i * .09)], [-.12 - i * .035, s * (.72 - i * .1)], [-.2 - i * .03, s * (.68 - i * .1)], [-.12 - i * .03, s * (.36 - i * .08)]], .025, K, 0, -.004 * i, 0); return b.done(0) }, key + 't' + s, at(w1, 0, 0, s * .54, 0, 0, -s * a2)) }
      break;
    }
    case 'fighter': case 'kami': case 'dive': { const c = L.a === 'kami' ? shade(hull, -.12) : hull; put(() => { const b = new Build(); body(b, [[.004, -.78], [.05, -.72], [.13, -.2], [.16, .2], [.15, .5], [.1, .6], [.004, .62]], c); b.slab(L.a === 'dive' ? [[.2, 0], [.26, .4], [.12, .95], [-.12, .95], [-.14, .4], [-.18, 0], [-.14, -.4], [-.12, -.95], [.12, -.95], [.26, -.4]] : [[.24, 0], [.16, .72], [.02, .92], [-.12, .8], [-.16, 0], [-.12, -.8], [.02, -.92], [.16, -.72]], .05, c, .04, -.04, 0); b.slab([[-.52, 0], [-.6, .3], [-.74, .3], [-.74, -.3], [-.6, -.3]], .035, c, 0, .03, 0); b.prof([[-.5, .05], [-.68, .34], [-.8, .34], [-.76, .03]], .035, L.a === 'kami' ? RED : lt); b.sph(.06, .13, 0, .11, '#9fd0ea', { sx: 1.7, sy: .85 }); for (const z of [-.58, .58]) { b.cyl(.02, -.005, z, .11, .11, .02, f === 'japan' ? '#c8102e' : f === 'usww' ? '#1f3a7a' : f === 'soviet' ? '#c8102e' : '#f4f1ea'); b.cyl(.02, .008, z, .055, .055, .015, f === 'japan' ? '#c8102e' : f === 'germany' ? '#111' : f === 'soviet' ? '#ffd24a' : '#f4f1ea') } if (L.a === 'dive') { b.tube([.1, -.05, .42], [.14, -.28, .42], .05, dk); b.tube([.1, -.05, -.42], [.14, -.28, -.42], .05, dk); b.lathe(.05, -.2, 0, [[.004, -.2], [.09, -.1], [.09, .1], [.004, .2]], '#333', { rz: -PI / 2 }) } if (L.a === 'kami') { b.lathe(.05, -.2, 0, [[.004, -.32], [.11, -.18], [.11, .18], [.004, .3]], '#26262a', { rz: -PI / 2 }); b.box(.18, .15, 0, .08, .1, .22, '#f4f1ea', { r: .02 }) } return b.done(0) }); spin(st, at(base, .64, 0, 0, 0, 0, t * 38), .24, mat, tint); break }
    case 'bomber': case 'ac130': { const g = L.a === 'ac130', eng = g ? [-.78, -.4, .4, .78] : [-.66, -.34, .34, .66]; put(() => { const b = new Build(); body(b, [[.004, -.95], [.09, -.88], [.19, -.3], [.21, .3], [.19, .7], [.1, .86], [.004, .9]], hull); b.slab([[.28, 0], [.16, 1.18], [-.02, 1.2], [-.14, 0], [-.02, -1.2], [.16, -1.18]], .07, hull, .02, g ? .15 : -.02, 0); b.slab([[-.66, 0], [-.74, .44], [-.92, .44], [-.92, -.44], [-.74, -.44]], .045, hull, 0, .08, 0); b.prof([[-.6, .1], [-.8, .52], [-.98, .52], [-.94, .06]], .05, nc); b.box(.68, .12, 0, .2, .1, .24, '#28343d', { r: .04 }); for (const z of eng) b.lathe(.2, g ? .13 : -.02, z, [[.004, -.22], [.07, -.12], [.08, .14], [.004, .17]], dk, { rz: -PI / 2 }); if (g) { b.tube([.0, -.04, .15], [.0, -.12, .5], .035, '#1c1c1c'); b.tube([-.3, -.04, .15], [-.3, -.1, .42], .028, '#1c1c1c'); b.tube([.3, -.02, .15], [.3, -.08, .38], .02, '#1c1c1c') } else { b.sph(-.1, .2, 0, .09, '#9fd0ea'); b.sph(.86, 0, 0, .1, '#9fd0ea'); for (const z of [-.95, .95]) b.cyl(.05, .02, z, .12, .12, .02, '#f4f1ea') } return b.done(0) }); for (const z of eng) spin(st, at(base, .39, g ? .13 : -.02, z, 0, 0, t * 34 + z), .17, mat, tint); break }
    case 'b2': put(() => { const b = new Build(); b.slab([[.56, 0], [-.4, 1.2], [-.6, 1.12], [-.34, .7], [-.58, .42], [-.3, .16], [-.5, 0], [-.3, -.16], [-.58, -.42], [-.34, -.7], [-.6, -1.12], [-.4, -1.2]], .09, hull, 0, 0, 0, { bev: .035 }); b.sph(.04, .04, 0, .2, shade(hull, .1), { sx: 2, sy: .75 }); b.box(.34, .11, 0, .1, .05, .2, '#a7d3ee', { r: .02, rz: -.35 }); for (const z of [-.3, .3]) b.box(-.05, .07, z, .4, .1, .16, shade(hull, -.18), { r: .045 }); return b.done(0) }); break;
    case 'heli': put(() => { const b = new Build(); b.sph(.12, 0, 0, .23, hull, { sx: 1.9, sy: 1, sz: .85 }); b.sph(.36, .05, 0, .18, '#2a3f4d', { sx: 1.3, sy: .95 }); b.tube([-.2, .05, 0], [-.98, .12, 0], .1, hull, .045); b.prof([[-.86, .1], [-.98, .42], [-1.1, .42], [-1.04, .06]], .04, hull); b.slab([[.12, 0], [.06, .5], [-.08, .5], [-.1, 0], [-.08, -.5], [.06, -.5]], .05, dk, 0, -.03, 0); for (const z of [-.42, .42]) { b.cyl(.02, -.12, z, .085, .085, .32, '#3a3d35', { rz: PI / 2 }); b.sph(.18, -.12, z, .05, '#1a1a1a') } b.box(-.02, .24, 0, .36, .14, .22, dk); b.tube([0, .28, 0], [0, .42, 0], .03, '#333'); b.tube([.4, -.2, 0], [.62, -.23, 0], .025, '#1c1c1c'); for (const z of [-.16, .16]) b.cyl(.12, -.3, z, .06, .06, .05, '#222', { rx: PI / 2 }); return b.done(0) }); st.put('rot', model('rot', () => { const b = new Build(); for (let i = 0; i < 2; i++) b.box(0, 0, 0, 2.0, .015, .09, '#24262a', { ry: i * PI / 2, r: .005 }); b.cyl(0, 0, 0, .07, .07, .05, '#333'); return b.done(0) }), mat, at(base, 0, .43, 0, t * 22), ...tint); spin(st, at(base, -1.04, .3, .06, PI / 2, 0, t * 30), .17, mat, tint); break;
    case 'uav': put(() => { const b = new Build(); body(b, [[.004, -.6], [.06, -.5], [.075, .1], [.12, .36], [.11, .5], [.004, .58]], lt); b.slab([[.1, 0], [.04, 1.12], [-.05, 1.12], [-.1, 0], [-.05, -1.12], [.04, -1.12]], .035, lt, 0, .03, 0); for (const z of [-1, 1]) b.box(-.52, .12, z * .13, .16, .03, .34, lt, { rx: -z * .7, r: .01 }); b.sph(.32, -.11, 0, .07, '#22252a'); for (const z of [-.7, .7]) b.box(0, .05, z, .1, .012, .2, nc, { r: .004 }); return b.done(0) }); spin(st, at(base, -.64, 0, 0, 0, 0, t * 32), .16, mat, tint); break;
    case 'quad': put(() => { const b = new Build(); b.box(0, 0, 0, .3, .1, .2, hull, { r: .04 }); for (const s of [-1, 1]) b.box(0, .02, 0, .8, .035, .05, dk, { ry: s * PI / 4 }); b.sph(.12, -.05, 0, .055, '#ff5a4d', { seg: 8 }); b.box(0, .06, 0, .12, .02, .12, nc); return b.done(0) }); for (const x of [-.28, .28]) for (const z of [-.28, .28]) st.put('qr', model('qr', () => { const b = new Build(); b.cyl(0, 0, 0, .15, .15, .012, '#b9c0c6'); return b.done(0) }), mat === 's' ? 'g2' : mat, at(base, x, .08, z)); break;
    case 'delta': put(() => { const b = new Build(); b.slab([[.5, 0], [-.4, .52], [-.52, .52], [-.34, 0], [-.52, -.52], [-.4, -.52]], .055, lt, 0, 0, 0); body(b, [[.004, -.42], [.08, -.36], [.1, .2], [.07, .46], [.004, .58]], hull); for (const z of [-.5, .5]) b.prof([[-.4, 0], [-.5, .16], [-.6, .16], [-.56, 0]], .025, dk, 0, 0, z); b.box(.0, .1, 0, .16, .02, .12, nc); return b.done(0) }); spin(st, at(base, -.46, 0, 0, 0, 0, t * 34), .15, mat, tint); break;
  }
}
/* ================= defenses ================= */
const sandbags = (b, r, rows = 2, gap = 0, n = 12) => { for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = (i + j * .5) / n * PI * 2; if (gap && Math.abs(Math.atan2(sin(a), cos(a))) < gap) continue; b.box(cos(a) * r, .1 + j * .17, sin(a) * r, .2, .18, .62 * r * 6 / n, j % 2 ? '#c3b083' : '#b6a274', { ry: -a, r: .075 }) } };
const palisade = (b, r, n, h, gap) => { for (let i = 0; i < n; i++) { const a = i / n * PI * 2; if (gap && Math.abs(Math.atan2(sin(a), cos(a))) < gap) continue; const x = cos(a) * r, z = sin(a) * r, k = h * (1 + .07 * sin(i * 7)); b.cyl(x, k / 2, z, .075, .08, k, i % 2 ? '#8a6238' : '#7a5630', { seg: 7 }); b.cyl(x, k + .06, z, .004, .075, .13, '#c9a878', { seg: 7 }) } };
const cren = (b, r, y, n, c, s = .2) => { for (let i = 0; i < n; i++) { const a = i / n * PI * 2; b.box(cos(a) * r, y, sin(a) * r, .14, .2, s, c, { ry: -a, r: .02 }) } };
const stones = (b, r, h, n, c, seed = 1) => { let s = seed * 77; const R = () => (s = (s * 9301 + 49297) % 233280) / 233280; for (let i = 0; i < n; i++) { const a = R() * PI * 2, y = .12 + R() * (h - .25), rr = typeof r === 'function' ? r(y) : r; b.box(cos(a) * rr, y, sin(a) * rr, .05, .1 + R() * .05, .2 + R() * .12, shade(c, R() < .5 ? -.1 : .12), { ry: -a, r: .015 }) } };
function defense(st, base, f, L, e, tint, mat, aim, bare) {
  const P = PAL[f], nc = NAT[f], put = (k, fn, m) => st.put(k, model(k, fn), mat, m || base, ...tint), a = pose(e).rec, t = uTime.value;
  const pole = (x, z, h = 1.5, s = .62) => { st.put('pole' + h, model('pole' + h, () => { const b = new Build(); b.cyl(0, h / 2, 0, .022, .03, h, '#4a3826'); b.sph(0, h, 0, .05, GOLD, { seg: 8 }); return b.done(.3) }), mat, at(base, x, 0, z), ...tint); flag(st, f, at(base, x, h - .03, z, flagYaw, 0, 0, s), mat) };
  const gun = (y, fn, k, rec = .12) => put(k, fn, at(at(base, 0, y, 0, aim), -a * rec, 0, 0));
  switch (L.b) {
    case 'stonewall': { const n = e.gate ? 2.3 : 1.9; put('sw' + n, () => { const b = new Build(); b.prof([[-.32, 0], [.32, 0], [.24, 1.0], [-.24, 1.0]], n, '#c4b9a0', 0, 0, 0, { bev: .02 }); b.box(0, 1.03, 0, .6, .1, n + .06, '#d6ccb4', { r: .02 }); for (let i = 0; i < Math.round(n / .36); i++) for (const x of [-.24, .24]) b.box(x, 1.18, -n / 2 + .18 + i * .36, .13, .22, .2, '#cfc4aa', { r: .02 }); let s = 5; const R = () => (s = (s * 9301 + 49297) % 233280) / 233280; for (let i = 0; i < 26; i++) { const y = .1 + R() * .8, sd = R() < .5 ? -1 : 1; b.box(sd * lerp(.33, .26, y), y, -n / 2 + .15 + R() * (n - .3), .03, .12, .26, shade('#c4b9a0', R() < .5 ? -.12 : .12), { r: .01 }) } if (e.gate) for (const z of [-n / 2, n / 2]) { b.box(0, .7, z, .74, 1.4, .34, '#cbbfa6', { r: .03 }); b.box(0, 1.48, z, .86, .1, .46, '#7a3b2c', { r: .03 }); b.cyl(0, 1.6, z, .02, .46, .22, '#7a3b2c', { seg: 4, ry: PI / 4 }) } return b.done(.6) }, at(base, 0, 0, 0, PI)); break }
    case 'stakes': put('stk', () => { const b = new Build(); for (let r = 0; r < 2; r++) for (let i = -3; i <= 3; i++) { const z = i * .25 + r * .12, x = -.15 + r * .35; b.tube([x - .3, .02, z], [x + .28, .72, z], .05, i % 2 ? '#8a6238' : '#7a5630'); b.add(new T.CylinderGeometry(.004, .05, .2, 7), '#dcc49a', x + .34, .795, z, { rz: -.69 }) } b.tube([-.1, .32, -.9], [-.1, .32, .9], .04, '#6b4a2a'); return b.done(.4) }, at(base, 0, 0, 0, e.s ? PI : 0)); break;
    case 'wtower': put('wt' + f, () => { const b = new Build(); for (const x of [-1, 1]) for (const z of [-1, 1]) b.tube([x * .52, 0, z * .52], [x * .36, 1.7, z * .36], .065, '#7a5630'); for (const y of [.45, .95]) for (const s of [-1, 1]) { const w = .5 - y * .08; b.tube([-w, y, s * w], [w, y + .4, s * w], .035, '#6b4a2a'); b.tube([s * w, y, -w], [s * w, y + .4, w], .035, '#6b4a2a') } b.box(0, 1.72, 0, 1.0, .1, 1.0, '#8a6238'); for (const s of [-1, 1]) { b.box(s * .46, 1.95, 0, .06, .36, .98, '#96703f', { r: .02 }); b.box(0, 1.95, s * .46, .98, .36, .06, '#96703f', { r: .02 }) } for (const x of [-1, 1]) for (const z of [-1, 1]) b.tube([x * .43, 1.75, z * .43], [x * .43, 2.75, z * .43], .035, '#6b4a2a'); const c = f === 'sparta' ? '#b9603a' : f === 'qin' ? '#4a5560' : '#5a4636'; b.cyl(0, 2.95, 0, .06, .86, .44, c, { seg: 4, ry: PI / 4 }); b.cyl(0, 2.72, 0, .86, .88, .05, shade(c, -.25), { seg: 4, ry: PI / 4 }); b.box(.5, 1.95, 0, .02, .26, .4, nc, { r: .005 }); b.box(-.5, 1.95, 0, .02, .26, .4, nc, { r: .005 }); return b.done(.8) }); man(st, at(base, 0, 1.38, 0, aim, 0, 0, .92), f, f === 'qin' ? { h: 'topknot', w: 'xbow' } : f === 'samurai' ? { h: 'jingasa', w: 'bow' } : { h: 'crest', w: 'bow' }, e, tint, mat, { rider: 1 }); break;
    case 'keep': put('kp', () => { const b = new Build(), c = '#cbc3af'; b.lathe(0, 0, 0, [[.86, 0], [.78, .22], [.72, .3], [.7, 1.75], [.82, 1.92], [.82, 2.12], [.6, 2.12], [.6, 2.0], [.004, 2.0]], c, { seg: 22 }); cren(b, .75, 2.22, 9, c, .28); stones(b, y => y < .3 ? .8 : .71, 1.75, 34, c); b.plate([[-.18, 0], [.18, 0], [.18, .4], [0, .56], [-.18, .4]], .1, '#4a3220', .74, 0, 0); for (const an of [-1, 1, 2.6]) b.box(cos(an) * .71, 1.2, sin(an) * .71, .06, .34, .08, '#2a2520', { ry: -an, r: .01 }); return b.done(.8) }); man(st, at(base, 0, 1.68, 0, aim, 0, 0, .95), f, f === 'england' ? { h: 'kettle', w: 'bow' } : { h: 'kettle', w: 'xbow' }, e, tint, mat, { rider: 1 }); sign(st, f, at(base, sin(-flagYaw) * -.76, 1.05, cos(flagYaw) * .76, flagYaw, 0, 0, .6)); break;
    case 'camp': case 'tradefort': put('cp' + f + L.b, () => { const b = new Build(); palisade(b, .92, 24, .6, .3); if (L.b === 'camp') { const tent = (x, z, c, s) => { b.prof([[-.42 * s, 0], [.42 * s, 0], [0, .62 * s]], .62 * s, c, x, 0, z, { ry: .5 }); b.prof([[-.13 * s, 0], [.13 * s, 0], [0, .32 * s]], .66 * s, '#3a2a1a', x, 0, z, { ry: .5 }) }; tent(-.3, -.32, '#efe4c8', 1); tent(-.25, .4, '#e2d3ae', .9); tent(.35, .1, nc, .85); b.cyl(.1, .06, -.05, .12, .14, .08, '#55504a') } else { b.box(-.1, .4, 0, .95, .8, .8, '#b8583a', { r: .02 }); b.prof([[-.5, 0], [.5, 0], [.5, .06], [.3, .2], [.3, .36], [.14, .36], [.14, .52], [-.14, .52], [-.14, .36], [-.3, .36], [-.3, .2], [-.5, .06]], .1, '#c96a48', -.1, .8, .4); b.prof([[-.55, 0], [.55, 0], [0, .46]], .84, '#4a5058', -.1, .8, 0); b.box(.38, .24, 0, .04, .46, .24, '#3a2a1a'); for (const z of [-.28, .28]) b.box(.39, .52, z, .03, .22, .16, '#f0e6c8', { r: .01 }); for (const [x, z] of [[.5, -.45], [.62, -.3], [.1, .62]]) b.box(x, .12, z, .22, .24, .22, '#c79a5e', { r: .02, ry: x }) } return b.done(.5) }); if (L.train) put('dum' + f, () => { const b = new Build(); for (const [x, z] of [[1.12, .46], [1.16, -.34]]) { b.cyl(x, .34, z, .035, .045, .68, '#6b4a2a', { seg: 8 }); b.box(x, .46, z, .05, .05, .42, '#8a6238', { r: .015 }); b.sph(x, .74, z, .1, '#d9c08a', { seg: 10 }); b.cyl(x, .42, z, .1, .12, .28, '#cdb27a', { seg: 9 }); b.cyl(x + .1, .42, z, .11, .11, .025, nc, { rz: PI / 2, seg: 14 }) } b.tube([-.62, .02, .1], [-.5, .75, .02], .018, '#8a6238'); b.tube([-.62, .02, .2], [-.52, .75, .16], .018, '#8a6238'); return b.done(0) }); pole(-.05, 0, L.b === 'camp' ? 1.55 : 2.0, .66); break;
    case 'ger': put('ger', () => { const b = new Build(); b.cyl(0, .32, 0, .84, .86, .64, '#f1eadb', { seg: 24 }); b.lathe(0, .63, 0, [[.92, 0], [.62, .24], [.2, .44], [.18, .48], [.004, .48]], '#ded2b6', { seg: 24 }); b.cyl(0, 1.12, 0, .17, .2, .07, '#8a6238'); for (const y of [.18, .5]) b.tor(0, y, 0, .865, .022, PI * 2, nc, { rx: PI / 2, seg: 26 }); for (let i = 0; i < 8; i++) { const an = i / 8 * PI * 2; b.tube([cos(an) * .9, .64, sin(an) * .9], [cos(an) * .22, 1.08, sin(an) * .22], .012, '#a08a5a') } b.box(.84, .28, 0, .06, .54, .36, '#c0451f', { r: .02 }); b.box(.87, .28, 0, .03, .4, .22, GOLD, { r: .01 }); return b.done(.5) }, at(base, 0, 0, 0, e.s ? PI : 0)); pole(-.2, -.95, 1.6, .6); break;
    case 'scorpio': put('sc', () => { const b = new Build(); b.box(0, .12, 0, 1.0, .12, .9, WOOD); for (const [x, z] of [[-.42, -.36], [-.42, .36], [.42, 0]]) b.tube([x, .15, z], [0, .7, 0], .05, shade(WOOD, -.15)); return b.done(.4) }); gun(.74, () => { const b = new Build(); b.box(.1, 0, 0, 1.2, .1, .13, '#6b4a2a'); b.box(.45, .1, 0, .16, .34, .62, '#8a6238'); for (const z of [-1, 1]) { b.cyl(.45, .1, z * .22, .07, .07, .36, '#d9c79c'); b.tube([.45, .1, z * .24], [.2, .1, z * .72], .035, '#4a3220'); b.tube([.2, .1, z * .72], [-.32, .1, 0], .008, '#f1e9d2') } b.tube([-.3, .1, 0], [.86, .1, 0], .022, '#dcc9a0'); b.add(new T.CylinderGeometry(.004, .05, .16, 6), STEEL, .92, .1, 0, { rz: -PI / 2 }); return b.done(0) }, 'scg'); man(st, at(base, -.62, 0, .3, aim, 0, 0, .9), f, { h: 'galea', w: '' }, { walk: 0 }, tint, mat); break;
    case 'flak': case 'atgun': case 'howitzer': case 'mgnest': {
      put('sb' + L.b, () => { const b = new Build(); sandbags(b, L.b === 'mgnest' ? .78 : .9, 2); b.cyl(0, .03, 0, .85, .85, .05, '#8a7a55'); return b.done(.3) });
      const c = P.mt;
      if (L.b === 'flak') gun(.36, () => { const b = new Build(); b.cyl(0, .05, 0, .2, .3, .2, shade(c, -.2)); b.box(0, .26, 0, .4, .3, .34, c); for (const z of [-.09, .09]) { b.tube([.1, .32, z], [1.0, .82, z], .035, '#2c2c2a'); b.cyl(1.02, .83, z, .055, .055, .1, '#1e1e1e', { rz: -PI / 2 + .5 }) } b.plate([[-.36, -.1], [.36, -.1], [.3, .3], [-.3, .3]], .04, shade(c, .12), .2, .24, 0, { rz: .2 }); return b.done(0) }, 'fk' + f, .06);
      if (L.b === 'atgun') gun(.4, () => { const b = new Build(); for (const z of [-1, 1]) { b.cyl(0, -.12, z * .32, .22, .22, .09, '#2a2a28', { rx: PI / 2 }); b.tube([-.05, -.05, z * .1], [-.75, -.32, z * .42], .035, shade(c, -.2)) } b.plate([[-.42, -.2], [.42, -.2], [.34, .28], [-.34, .28]], .045, c, .12, .06, 0, { rz: .25 }); b.tube([-.2, .06, 0], [1.15, .1, 0], .045, shade(c, -.25)); b.cyl(1.17, .1, 0, .075, .075, .14, '#222', { rz: PI / 2 }); return b.done(0) }, 'at' + f, .16);
      if (L.b === 'howitzer') gun(.42, () => { const b = new Build(); for (const z of [-1, 1]) { b.cyl(0, -.1, z * .36, .27, .27, .11, '#2a2a28', { rx: PI / 2 }); b.tube([-.05, -.05, z * .12], [-.8, -.34, z * .4], .045, shade(c, -.2)) } b.box(0, .06, 0, .4, .22, .34, c); b.tube([-.25, .1, 0], [1.05, .62, 0], .085, c, .07); b.cyl(1.07, .63, 0, .1, .1, .12, shade(c, -.3), { rz: -PI / 2 + .38 }); return b.done(0) }, 'hw' + f, .16);
      if (L.b === 'mgnest') { gun(.42, () => { const b = new Build(); b.tube([-.1, 0, 0], [.75, .02, 0], .05, '#2a2c2a'); b.cyl(.3, .02, 0, .08, .08, .42, '#4c5a3a', { rz: PI / 2 }); b.plate([[-.26, -.16], [.26, -.16], [.26, .22], [-.26, .22]], .035, '#4c5a3a', .22, .02, 0); for (const z of [-1, 1]) b.cyl(-.02, -.16, z * .18, .15, .15, .06, '#2a2a28', { rx: PI / 2 }); return b.done(0) }, 'mx' + f, .05); man(st, at(base, -.36 * cos(aim), -.18, .36 * sin(aim), aim, 0, 0, .9), f, { h: 'ssh', w: '' }, { walk: 0 }, tint, mat, { rider: 1 }) }
      else man(st, at(base, -.5 * cos(aim) + .2 * sin(aim), 0, .5 * sin(aim) + .2 * cos(aim), aim, 0, 0, .84), f, { h: f === 'germany' ? 'stahl' : 'm1', w: '' }, { walk: 0 }, tint, mat); pole(-.78, -.55, 1.45, .55); break
    }
    case 'pill': put('pl', () => { const b = new Build(), c = '#a4a59c'; b.cyl(0, .34, 0, .86, 1.0, .68, c, { seg: 6 }); b.cyl(0, .78, 0, .7, .98, .24, shade(c, .08), { seg: 6 }); b.box(.84, .5, 0, .16, .14, .8, '#17171a', { r: .02 }); b.box(-.84, .5, 0, .16, .14, .8, '#17171a', { r: .02 }); for (const [x, z, r] of [[-.2, .3, .2], [.25, -.25, .24], [-.3, -.35, .16]]) b.sph(x, .9, z, r, '#6f7a50', { sy: .4 }); return b.done(.5) }); gun(.5, () => { const b = new Build(); b.tube([.6, 0, 0], [1.25, 0, 0], .05, '#222'); return b.done(0) }, 'plg', .08); pole(-.5, 0, 1.75, .55); break;
    case 'redoubt': case 'martello': {
      if (L.b === 'redoubt') put('rd', () => { const b = new Build(); b.cyl(0, .3, 0, .86, 1.12, .6, '#a59468', { seg: 8 }); b.cyl(0, .62, 0, .84, .86, .06, '#8a6238', { seg: 8 }); for (let i = 0; i < 8; i++) { const an = (i + .5) / 8 * PI * 2; b.cyl(cos(an) * .8, .76, sin(an) * .8, .15, .16, .3, i % 2 ? '#b08c56' : '#a07c48', { seg: 9 }) } return b.done(.5) });
      else put('mt', () => { const b = new Build(), c = '#cfc7b4'; b.lathe(0, 0, 0, [[.95, 0], [.8, 1.05], [.86, 1.1], [.86, 1.26], [.7, 1.26], [.7, 1.14], [.004, 1.14]], c, { seg: 24 }); stones(b, y => lerp(.96, .81, y), 1.0, 26, c, 3); b.box(.9, .32, 0, .08, .4, .24, '#4a3220'); for (const an of [1.3, -1.3, 2.7]) b.box(cos(an) * .85, .72, sin(an) * .85, .07, .2, .16, '#26221e', { ry: -an, r: .02 }); return b.done(.6) });
      gun(L.b === 'redoubt' ? .84 : 1.36, () => { const b = new Build(); b.box(-.05, -.06, 0, .6, .14, .3, '#7a5630'); b.lathe(.1, .08, 0, [[.004, -.5], [.13, -.42], [.13, -.1], [.1, .5], [.125, .54], [.125, .6], [.07, .6]], '#3a3b40', { rz: -PI / 2 }); return b.done(0) }, 'cn', .16); if (L.b === 'redoubt') pole(-.72, 0, 1.75, .6); else sign(st, f, at(base, sin(-flagYaw) * -.9, .62, cos(flagYaw) * .9, flagYaw, 0, 0, .5)); break
    }
    case 'idome': case 'sam': {
      const c = P.hull || P.cl; put('sm' + f, () => { const b = new Build(); b.box(0, .06, 0, 1.5, .1, 1.3, '#a7a59b'); b.box(0, .24, 0, .9, .26, .8, shade(c, -.2)); for (const x of [-.6, .6]) for (const z of [-.5, .5]) { b.tube([x * .6, .22, z * .6], [x, .1, z], .035, '#55564f'); b.cyl(x, .12, z, .09, .1, .04, '#55564f') } b.tube([-.62, .1, -.5], [-.62, 1.0, -.5], .04, '#777'); return b.done(.4) });
      put('smr', () => { const b = new Build(); b.box(0, 0, 0, .05, .46, .56, '#eceae4', { r: .03, rz: .25 }); for (let i = 0; i < 4; i++) b.box(.03, -.15 + i * .1, 0, .02, .02, .5, '#a9a79e', { rz: .25, r: .004 }); return b.done(0) }, at(base, -.62, 1.15, -.5, t * 1.6));
      gun(.42, () => { const b = new Build(); b.cyl(0, 0, 0, .24, .28, .14, shade(c, -.3)); if (L.b === 'idome') { b.box(.05, .42, 0, .8, .66, .8, c, { rz: .75, r: .03 }); for (const q of [-.22, 0, .22]) b.box(.05 + cos(.75) * q, .42 + sin(.75) * q, 0, .05, .69, .84, shade(c, -.22), { rz: .75, r: 0 }); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = (j - 1.5) * .155; b.box(.05 + cos(.75) * .4 - sin(.75) * v, .42 + sin(.75) * .4 + cos(.75) * v, -.28 + i * .187, .03, .12, .14, '#24241f', { rz: .75, r: .01 }) } } else for (const y of [0, 1]) for (const z of [-.2, .2]) { const q = .62, x0 = -sin(q) * y * .34, y0 = .24 + cos(q) * y * .34; b.box(x0, y0, z, 1.05, .28, .3, y ? shade(c, .1) : c, { rz: q, r: .04 }); b.cyl(x0 + cos(q) * .54, y0 + sin(q) * .54, z, .1, .1, .05, '#c33', { rz: -PI / 2 + q }) } return b.done(0) }, 'ln' + f + L.b, .08); pole(.68, .55, 1.4, .5); break
    }
    case 'decoy': vehicle(st, at(base, 0, 0, 0, e.s ? PI : 0), f, { v: 'tel' }, { walk: 0 }, [1.12, 1.08, .95], mat, .3); break;
  }
}
/* ================= outposts and HQs ================= */
const crewGun = (st, base, era, f, e, aim, tint, y) => {
  const a = pose(e).rec, m = at(base, 0, y, 0, aim), put = (k, fn, mm) => st.put(k, model(k, fn), 's', mm || m, ...tint);
  if (era === 'bc' || era === 'med') { man(st, at(base, 0, y, 0, aim, 0, 0, 1.15), f, era === 'bc' ? { h: 'cap', w: 'rock' } : { h: 'kettle', w: 'bow' }, { an: e.an, walk: 0 }, tint); if (era === 'bc') put('pile', () => { const b = new Build(); for (const [x, z, r, h] of [[-.5, .4, .15, .1], [-.3, .52, .14, .1], [-.55, .15, .13, .1], [-.42, .36, .13, .3]]) b.add(new T.IcosahedronGeometry(r, 1), '#8d877c', x, h, z); return b.done(0) }) }
  else if (era === 'nap') { put('tgn0', () => { const b = new Build(); b.box(-.1, .1, 0, .8, .2, .42, '#7a5630'); return b.done(0) }); put('tgn', () => { const b = new Build(); b.lathe(0, 0, 0, [[.004, -.62], [.09, -.6], [.17, -.5], [.17, -.1], [.13, .6], [.165, .66], [.165, .76], [.09, .76], [.08, .5]], '#383a40', { rz: -PI / 2 }); return b.done(0) }, at(m, .15 - a * .2, .32, 0, 0, -.06)) }
  else if (era === 'ww') { const j = a > .2 ? sin(uTime.value * 90) * .06 : 0; put('tgw0', () => { const b = new Build(); for (const [x, z] of [[-.4, -.35], [-.4, .35], [.4, 0]]) b.tube([x, 0, z], [0, .42, 0], .035, '#33342f'); b.plate([[-.4, -.22], [.4, -.22], [.36, .3], [-.36, .3]], .045, '#59624a', .16, .46, 0); b.box(-.2, .36, .22, .26, .2, .14, '#6b5a2a', { r: .02 }); return b.done(0) }); put('tgw', () => { const b = new Build(); b.box(-.18, 0, 0, .5, .14, .13, '#2d2e2b', { r: .02 }); b.tube([0, .01, 0], [.95, .01, 0], .06, '#26272a'); for (let i = 0; i < 5; i++) b.tor(.25 + i * .12, .01, 0, .062, .012, PI * 2, '#44464a', { ry: PI / 2 }); return b.done(0) }, at(m, j, .5, 0)) }
  else { put('tgm', () => { const b = new Build(); b.cyl(0, .08, 0, .3, .36, .16, '#5b5e58'); b.box(0, .34, 0, .34, .4, .3, '#6e716a'); for (const z of [-.3, .3]) { b.box(.05, .5, z, .9, .26, .28, '#7b7f77', { rz: .28, r: .03 }); b.tube([-.2, .5, z], [.5, .7, z], .075, '#f0eee8'); b.add(new T.CylinderGeometry(.004, .075, .2, 10), '#c33', .59, .727, z, { rz: -PI / 2 + .28 }) } return b.done(0) }, at(m, -a * .12, 0, 0)) }
};
function tower(st, e, era, aim, tint, tm) {
  const f = e.f, hq = e.tower === 'hq', nc = NAT[f], tc = TEAM[e.s], base = at(null, e.x, 0, e.y), fy = flagYaw, k = (hq ? 'Q' : 'O') + era + e.s + f + (Math.abs(cos(fy)) > .5 ? 'h' : 'v'), front = d => [sin(-fy) * -d, cos(fy) * d], put = fn => st.put(k, model(k, fn), 's', base, ...tint); let top = 1.5;
  const ban = (b, x, y, z, h, w, ry) => { b.box(x, y, z, .03, h, w, tc, { ry, r: .008 }); b.box(x, y + h / 2, z, .05, .04, w + .08, GOLD, { ry, r: .01 }) };
  if (!hq) {
    if (era === 'bc') { top = 2.0; put(() => { const b = new Build(), c = '#dccfae'; b.lathe(0, 0, 0, [[1.28, 0], [1.22, .22], [1.08, .3], [1.0, 1.7], [1.14, 1.86], [1.14, 2.02], [.004, 2.02]], c, { seg: 26 }); cren(b, 1.05, 2.14, 11, c, .34); stones(b, y => y < .3 ? 1.22 : lerp(1.09, 1.01, y / 1.7), 1.7, 46, c, 2); b.tor(0, 1.84, 0, 1.12, .05, PI * 2, tc, { rx: PI / 2, seg: 28 }); for (const an of [.6, 2.4, 3.9, 5.5]) ban(b, cos(an) * 1.05, 1.1, sin(an) * 1.05, .8, .34, -an); return b.done(.9) }) }
    else if (era === 'med') { top = 2.25; put(() => { const b = new Build(), c = '#bdb6a8'; b.prof([[-1.16, 0], [1.16, 0], [1.02, .3], [1.02, 1.95], [1.14, 2.08], [1.14, 2.26], [-1.14, 2.26], [-1.14, 2.08], [-1.02, 1.95], [-1.02, .3]], 2.04, c, 0, 0, 0, { bev: .05 }); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { b.box(-.96 + i * .48, 2.4, s * 1.0, .28, .3, .16, c, { r: .025 }); if (i && i < 4) b.box(s * 1.04, 2.4, -.96 + i * .48, .16, .3, .28, c, { r: .025 }) } let s = 9; const R = () => (s = (s * 9301 + 49297) % 233280) / 233280; for (let i = 0; i < 44; i++) { const y = .35 + R() * 1.45, u = -.85 + R() * 1.7, d = i % 4; b.box(d < 2 ? (d ? 1.03 : -1.03) : u, y, d < 2 ? u : (d === 2 ? 1.03 : -1.03), d < 2 ? .03 : .3, .14, d < 2 ? .3 : .03, shade(c, R() < .5 ? -.1 : .12), { r: .01 }) } b.box(0, 2.05, 0, 2.36, .08, 2.14, tc, { r: .02 }); for (const z of [-.55, .55]) for (const x of [-1.05, 1.05]) ban(b, x, 1.2, z, .95, .34, 0); return b.done(.9) }) }
    else if (era === 'nap') { top = 1.42; put(() => { const b = new Build(); b.cyl(0, .55, 0, 1.16, 1.5, 1.1, '#c3b182', { seg: 8 }); b.cyl(0, 1.14, 0, 1.22, 1.2, .14, '#e0d3ac', { seg: 8 }); b.cyl(0, 1.24, 0, 1.0, 1.0, .1, '#a8946a', { seg: 8 }); for (let i = 0; i < 8; i++) { const an = (i + .5) / 8 * PI * 2; b.box(cos(an) * 1.07, 1.34, sin(an) * 1.07, .18, .28, .52, '#dccfa8', { ry: -an, r: .03 }); b.box(cos(an) * 1.3, .52, sin(an) * 1.3, .1, .26, .24, '#30271d', { ry: -an, rz: .2, r: .02 }) } b.cyl(0, .98, 0, 1.2, 1.23, .09, tc, { seg: 8 }); return b.done(.8) }) }
    else if (era === 'ww') { top = 1.12; put(() => { const b = new Build(), c = '#a2a398'; sandbags(b, 1.42, 2, 0, 18); b.cyl(0, .5, 0, 1.05, 1.18, 1.0, c, { seg: 8 }); b.cyl(0, 1.03, 0, 1.12, 1.08, .16, shade(c, .1), { seg: 8 }); for (let i = 0; i < 8; i += 1) { const an = (i + .5) / 8 * PI * 2; b.box(cos(an) * 1.03, .62, sin(an) * 1.03, .14, .13, .5, '#17171a', { ry: -an, r: .02 }) } b.cyl(0, .86, 0, 1.07, 1.09, .08, tc, { seg: 8 }); for (const [x, z] of [[-.8, .4], [.75, -.5]]) b.sph(x, 1.12, z, .24, '#6f7a50', { sy: .45 }); return b.done(.7) }) }
    else { top = 1.3; put(() => { const b = new Build(), c = '#d4d1c6'; b.box(0, .58, 0, 2.2, 1.16, 2.0, c, { r: .06 }); b.box(0, 1.2, 0, 2.34, .14, 2.14, '#e9e7df', { r: .03 }); for (const s of [-1, 1]) { b.box(s * 1.11, .62, 0, .03, .26, 1.4, '#26333d', { r: .01 }); b.box(0, .62, s * 1.01, 1.5, .26, .03, '#26333d', { r: .01 }) } b.box(0, 1.03, 0, 2.24, .1, 2.04, tc, { r: .02 }); for (const x of [-1.35, 1.35]) for (let i = -1; i < 2; i++) b.prof([[-.16, 0], [.16, 0], [.07, .16], [.05, .36], [-.05, .36], [-.07, .16]], .52, '#bdbab0', x, 0, i * .66); b.box(-.7, 1.4, .6, .4, .26, .4, '#9da09a', { r: .03 }); b.tube([.85, 1.2, .8], [.85, 2.1, .8], .025, '#666'); return b.done(.7) }); }
    const [sx, sz] = front(era === 'bc' ? 1.13 : era === 'med' ? 1.1 : era === 'nap' ? 1.36 : era === 'ww' ? 1.16 : 1.16); if (era === 'bc' || era === 'med') sign(st, f, at(base, sx, era === 'bc' ? 1.05 : 1.15, sz, fy, 0, 0, .8)); else { st.put('tp', model('tp', () => { const b = new Build(); b.cyl(0, .75, 0, .025, .032, 1.5, '#4a3826'); b.sph(0, 1.52, 0, .055, GOLD, { seg: 8 }); return b.done(0) }), 's', at(base, -.85 * Math.abs(cos(fy)), top - .1, -.8, 0)); flag(st, f, at(base, -.85 * Math.abs(cos(fy)), top + 1.36, -.8, fy, 0, 0, .95)) }
  } else {
    if (era === 'bc') { top = 2.75; put(() => { const b = new Build(), c = '#ece4d0', z0 = 1.35; for (let i = 0; i < 3; i++) b.box(0, .08 + i * .14, 0, 3.5 - i * .26, .15, 3.5 - i * .26, shade(c, -.04 * i), { r: .02 }); b.box(0, 1.12, 0, 1.9, 1.4, 1.9, '#c9b48e', { r: .02 }); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) for (const v of [0, 1]) { if (v && (i === 0 || i === 4)) continue; const u = -1.24 + i * .62, x = v ? s * 1.24 : u, z = v ? u : s * 1.24; b.cyl(x, 1.1, z, .13, .155, 1.32, '#f7f2e6', { seg: 12 }); b.box(x, 1.8, z, .36, .09, .36, '#f7f2e6', { r: .02 }); b.box(x, .47, z, .36, .08, .36, '#f7f2e6', { r: .02 }) } b.box(0, 1.94, 0, 3.0, .2, 3.0, c, { r: .02 }); b.box(0, 2.04, 0, 3.04, .06, 3.04, tc, { r: .01 }); const rf = shade(nc, .05); if (Math.abs(cos(fy)) > .5) { b.prof([[-1.62, 0], [1.62, 0], [0, .74]], 3.1, rf, 0, 2.08, 0); b.prof([[-1.25, .06], [1.25, .06], [0, .6]], 3.16, c, 0, 2.08, 0) } else { b.plate([[-1.62, 0], [1.62, 0], [0, .74]], 3.1, rf, 0, 2.08, 0); b.plate([[-1.25, .06], [1.25, .06], [0, .6]], 3.16, c, 0, 2.08, 0) } b.sph(0, 2.86, 0, .12, GOLD); return b.done(.9) }) }
    else if (era === 'med') { top = 2.5; put(() => { const b = new Build(), c = '#c2bbad'; b.box(0, 1.2, 0, 2.5, 2.4, 2.5, c, { r: .04 }); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { b.box(-.9 + i * .45, 2.52, s * 1.18, .26, .28, .16, c, { r: .02 }); b.box(s * 1.18, 2.52, -.9 + i * .45, .16, .28, .26, c, { r: .02 }) } for (const x of [-1.25, 1.25]) for (const z of [-1.25, 1.25]) { b.lathe(x, 0, z, [[.58, 0], [.5, .25], [.48, 2.7], [.58, 2.85], [.58, 3.05], [.004, 3.05]], shade(c, .06), { seg: 16 }); b.cyl(x, 3.5, z, .01, .66, .95, nc, { seg: 16 }); b.sph(x, 4.0, z, .07, GOLD, { seg: 8 }); b.box(x * 1.36, 1.9, z, .05, .36, .09, '#26221e', { r: .01 }); b.box(x, 1.9, z * 1.36, .09, .36, .05, '#26221e', { r: .01 }) } let s = 4; const R = () => (s = (s * 9301 + 49297) % 233280) / 233280; for (let i = 0; i < 40; i++) { const y = .3 + R() * 1.8, u = -.7 + R() * 1.4, d = i % 4; b.box(d < 2 ? (d ? 1.26 : -1.26) : u, y, d < 2 ? u : (d === 2 ? 1.26 : -1.26), d < 2 ? .03 : .3, .14, d < 2 ? .3 : .03, shade(c, R() < .5 ? -.1 : .12), { r: .01 }) } for (const s of [-1, 1]) { b.plate([[-.36, 0], [.36, 0], [.36, .6], [0, .95], [-.36, .6]], .08, '#4a3220', s * 1.26, 0, 0); b.prof([[-.36, 0], [.36, 0], [.36, .6], [0, .95], [-.36, .6]], .08, '#4a3220', 0, 0, s * 1.26) } b.box(0, 2.3, 0, 2.56, .08, 2.56, tc, { r: .02 }); return b.done(1) }) }
    else if (era === 'nap') { top = 1.95; put(() => { const b = new Build(), c = '#ecdfbf'; b.box(0, .1, 0, 3.5, .2, 3.3, '#cdbf9c', { r: .03 }); b.box(0, 1.0, 0, 3.1, 1.7, 2.9, c, { r: .03 }); b.box(0, 1.88, 0, 3.3, .14, 3.1, '#fbf4e0', { r: .03 }); b.box(0, 1.76, 0, 3.16, .08, 2.96, tc, { r: .01 }); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) for (const y of [.62, 1.28]) { b.box(-1.25 + i * .5, y, s * 1.46, .24, .4, .04, '#3e5262', { r: .015 }); b.box(s * 1.56, y, -1.15 + i * .46, .04, .4, .22, '#3e5262', { r: .015 }) } for (const s of [-1, 1]) { for (const u of [-.5, -.17, .17, .5]) { b.cyl(u, .95, s * 1.66, .07, .08, 1.5, '#fffaf0'); b.cyl(s * 1.76, .95, u, .07, .08, 1.5, '#fffaf0') } b.prof([[-.72, 0], [.72, 0], [0, .42]], .34, '#fbf4e0', 0, 1.72, s * 1.62); b.plate([[-.72, 0], [.72, 0], [0, .42]], .34, '#fbf4e0', s * 1.72, 1.72, 0) } b.cyl(0, 2.16, 0, .74, .78, .44, '#f4ead0', { seg: 20 }); b.sph(0, 2.36, 0, .76, '#6f8c98', { half: true, seg: 22 }); b.cyl(0, 3.2, 0, .12, .14, .24, '#f4ead0'); b.sph(0, 3.36, 0, .11, GOLD); return b.done(.8) }) }
    else if (era === 'ww') { top = 1.52; put(() => { const b = new Build(), c = '#94968a'; sandbags(b, 1.95, 2, 0, 24); b.box(0, .62, 0, 3.0, 1.24, 2.8, c, { r: .12 }); b.box(0, 1.34, 0, 2.7, .24, 2.5, shade(c, .1), { r: .08 }); for (const s of [-1, 1]) { b.box(s * 1.5, .78, 0, .06, .16, 1.9, '#141416', { r: .02 }); b.box(0, .78, s * 1.4, 2.0, .16, .06, '#141416', { r: .02 }) } b.box(0, 1.14, 0, 3.04, .1, 2.84, tc, { r: .02 }); for (const [x, z, r] of [[-.9, .7, .4], [.8, .8, .34], [-.8, -.8, .36], [1, -.6, .3]]) b.sph(x, 1.45, z, r, '#6f7a50', { sy: .4 }); b.tube([1.1, 1.4, -.95], [1.1, 3.1, -.95], .03, '#555'); for (const y of [2.6, 2.9]) b.tube([.8, y, -.95], [1.4, y, -.95], .018, '#555'); return b.done(.8) }) }
    else { top = 1.72; put(() => { const b = new Build(), c = '#dedbd1'; b.box(0, .8, 0, 3.2, 1.6, 3.0, c, { r: .06 }); b.box(0, 1.63, 0, 3.34, .14, 3.14, '#f1efe8', { r: .03 }); for (const s of [-1, 1]) for (const y of [.55, 1.08]) { b.box(s * 1.61, y, 0, .03, .28, 2.5, '#26404f', { r: .01 }); b.box(0, y, s * 1.51, 2.7, .28, .03, '#26404f', { r: .01 }) } b.box(0, 1.42, 0, 3.24, .13, 3.04, tc, { r: .02 }); b.cyl(0, 1.72, 0, .98, .98, .04, '#5b5e60', { seg: 30 }); b.tor(0, 1.745, 0, .86, .035, PI * 2, '#f6f4ec', { rx: PI / 2, seg: 32 }); for (const s of [-1, 1]) if (Math.abs(cos(fy)) > .5) b.box(s * .24, 1.75, 0, .11, .02, .74, '#f6f4ec', { r: .004 }); else b.box(0, 1.75, s * .24, .74, .02, .11, '#f6f4ec', { r: .004 }); b.box(0, 1.75, 0, .4, .02, .4, '#5b5e60', { r: .004 }); if (Math.abs(cos(fy)) > .5) b.box(0, 1.755, 0, .4, .02, .11, '#f6f4ec', { r: .004 }); else b.box(0, 1.755, 0, .11, .02, .4, '#f6f4ec', { r: .004 }); b.box(-1.2, 1.88, 1.1, .5, .36, .5, '#a9aca6', { r: .03 }); b.tube([1.25, 1.7, 1.1], [1.25, 2.3, 1.1], .05, '#8a8d88'); return b.done(.8) }); st.put('dish', model('dish', () => { const b = new Build(); b.sph(0, 0, 0, .4, '#f1efe8', { half: .34, rz: 2.2 }); b.tube([0, 0, 0], [.22, .16, 0], .02, '#777'); return b.done(0) }), 's', at(base, 1.25, 2.4, 1.1, tm * .5)) }
    const [sx, sz] = front(era === 'bc' ? 1 : era === 'med' ? 1.34 : era === 'nap' ? 1.8 : era === 'ww' ? 1.55 : 1.66); if (era === 'med') sign(st, f, at(base, sx, 1.55, sz, fy, 0, 0, 1.1)); const p = { bc: [0, 2.9], med: [0, 2.4], nap: [-1.3, 1.9], ww: [-1.1, 1.4], mod: [-1.35, 1.65] }[era]; st.put('tp', model('tp', () => { const b = new Build(); b.cyl(0, .75, 0, .025, .032, 1.5, '#4a3826'); b.sph(0, 1.52, 0, .055, GOLD, { seg: 8 }); return b.done(0) }), 's', at(base, p[0], p[1], era === 'bc' ? 0 : -1.1)); flag(st, f, at(base, p[0], p[1] + 1.46, era === 'bc' ? 0 : -1.1, fy, 0, 0, 1.15));
    if (e.active && era !== 'bc' && era !== 'nap') crewGun(st, base, era, f, e, aim, tint, top); else if (e.active) crewGun(st, at(base, Math.abs(cos(fy)) > .5 ? 0 : 1.72, 0, Math.abs(cos(fy)) > .5 ? 1.72 : 0), era, f, e, aim, tint, era === 'bc' ? .4 : 1.95); return;
  }
  crewGun(st, base, era, f, e, aim, tint, top);
}

/* the rest (camera, map, effects, frame loop, card pictures) is in gfx3d-scene.js; it extends this same closure through `kit` */
let flagYaw = 0;
const yawOf = m => Math.atan2(-m.elements[2], m.elements[0]);
const kit = { T, D, setLite, Build, Stage, model, MAT, uTime, at, ship, rowboat, sappers, man, horseman, elephant, chariot, siege, vehicle, aircraft, defense, tower, flag, sign, setFlagYaw: y => { flagYaw = y }, clamp, lerp, blob };
return window.EraScene(kit);
};
