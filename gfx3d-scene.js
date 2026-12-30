/* Era Clash 3D view, part 2: camera, the map, effects, the frame, and card pictures. Models are in gfx3d.js. */
window.EraScene = function (kit) {
'use strict';
const { next, landmark, lander, pet, blaze, town, T, D, setLite, Build, Stage, model, MAT, uTime, at, ship, rowboat, sappers, man, horseman, elephant, chariot, siege, vehicle, aircraft, defense, tower, homeOf, flag, setFlagYaw, clamp, lerp, blob } = kit;
/* the flat map's ground colours, a little richer for daylight */
const THEME = {}; { const c = new kit.T.Color(), h = {}; for (const e in kit.D.THEME) { const t = { ...kit.D.THEME[e], ...(e === 'bc' ? { g: ['#c0b873', '#b5ad68'], spk: ['#d6cf92', '#8f9150'] } : {}) }, up = (q, sat, lit) => { c.set(q); c.getHSL(h); c.setHSL(h.h, Math.min(1, h.s * sat), Math.min(.92, h.l * lit)); return '#' + c.getHexString() }; const k = { bc: [1.05, 1.02], med: [1.12, 1.04], nap: [1.15, 1.06], ww: [1.12, 1.08], mod: [1.12, 1.02], nxt: [1.16, 1.03] }[e]; THEME[e] = { ...t, g: t.g.map(q => up(q, ...k)), spk: t.spk.map(q => up(q, ...k)) } } }
const { F, CARD, PAL, NAT, TEAM, TW, CR, LY, RX0, RX1, TX, TY, shade, on } = D;
const PI = Math.PI, sin = Math.sin, cos = Math.cos, rnd = Math.random, hyp = (a, b) => Math.sqrt(a * a + b * b), GOLD = '#d9b44a';
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ================= renderer ================= */
const cvs = document.createElement('canvas');
const gl = new T.WebGLRenderer({ canvas: cvs, antialias: true, alpha: true, powerPreference: 'high-performance' });
gl.toneMapping = T.NeutralToneMapping; gl.toneMappingExposure = 1.02; gl.debug.checkShaderErrors = false; /* asking after every program makes the chip finish it on the spot */ gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.autoClear = true;
MAT.flag.map.anisotropy = 4;
const scene = new T.Scene(), dyn = new Stage(scene, true); let still = new T.Group(), fixed = new Stage(still); scene.add(still); gl.shadowMap.autoUpdate = false;
const hemi = () => new T.HemisphereLight('#e4f0ff', '#8f7d5c', 1.55), sunL = () => new T.DirectionalLight('#ffeccc', 2.75);
const sun = sunL(), sky = hemi(); scene.add(sky, sun, sun.target); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .035; sun.shadow.intensity = .82;
const cam = new T.PerspectiveCamera(18, 1, 5, 260);

/* ================= camera ================= */
const open = () => D.OPEN; /* Conquest: a big map with winding rivers (D.RIV), and the camera travels over it */
let vert = false, W = 1, H = 1, PR = 1, K = 1, shake = 0; const camAt = new T.Vector3(), camPos = new T.Vector3(), v3 = new T.Vector3();
/* Crossroads: the piece of land that has to be in the picture. The lines are straight, one behind the other, from X0 to X1. back: where the land ends and the painted hills and the sky begin */
const field = () => { const l = D.ROADS, a = l[0], b = l[l.length - 1]; return { x0: D.X0 - .3, x1: D.X1 + .3, y0: a - 1.2, y1: b + D.RDF.lo, back: a - 3.2, hill: 1.7, sky: D.RDF.sky } };
const corners = (a, b) => [[a - .4, 0, -.45], [a - .4, 0, TY + .45], [b + .2, 0, -.45], [b + .2, 0, TY + .45]];
/* a screen that is not as wide as the frame shows more ground above and below it. PAD: how many tiles to the left, right, top and bottom (Conquest, sideways). look: the spot of the ground at a place of the picture (0 to 1), counted from PAN and PANY */
let PAD = [0, 0, 0, 0];
function look(u, v) { ray.set(u * 2 - 1, 1 - v * 2, .5).unproject(cam).sub(cam.position); const k = -camPos.y / ray.y; return { x: camPos.x + ray.x * k, y: camPos.z + ray.z * k } }
function frameCam() {
  /* sit behind your own base (upright) or beside the river (sideways), tilted, and back off until the whole map fits. Crossroads is seen from the side and from low down, with the sky behind it */
  const Z = D.ZM, RD = D.ROADS && field(), CX = TX * Z / 2, CY = TY * Z / 2, pitch = RD ? .52 : vert ? .94 : .85, fwd = vert ? [cos(pitch), -sin(pitch), 0] : [0, -sin(pitch), -cos(pitch)], pts = open() ? corners(0, TX).map(([x, h, y]) => [x * Z, h, y * Z]) : RD ? [[RD.x0, 0, RD.y1], [RD.x1, 0, RD.y1], [RD.x0, 0, RD.y0], [TX / 2, RD.sky, RD.back]] : corners(D.X0, D.X1).concat(vert ? [[30.2, 4.5, 9]] : [[2.6, 4.4, 7.2], [29.4, 4.4, 7.2]]);
  cam.fov = RD ? 11 : vert ? 17 : 18; cam.aspect = W / H; cam.updateProjectionMatrix(); let d = 80 * Z; camAt.set(CX, 0, CY);
  for (let i = 0; i < 24; i++) {
    camPos.set(camAt.x - fwd[0] * d, -fwd[1] * d, camAt.z - fwd[2] * d); cam.position.copy(camPos); cam.lookAt(camAt); cam.updateMatrixWorld(true);
    let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const p of pts) { v3.set(...p).project(cam); x0 = Math.min(x0, v3.x); x1 = Math.max(x1, v3.x); y0 = Math.min(y0, v3.y); y1 = Math.max(y1, v3.y) }
    const m = (y0 + y1) / 2, u = m * d * Math.tan(cam.fov * PI / 360) / sin(pitch); if (vert) camAt.x += u; else camAt.z -= u; d *= lerp(1, Math.max((x1 - x0) / 2, (y1 - y0) / 2) * 1.005, .8);
  }
  cam.near = Math.max(1, d - 34 * Z); cam.far = d + 60 * Z; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); camPos.copy(cam.position);
  const a = proj(CX, 0, CY), b = vert ? proj(CX, 0, CY + 1) : proj(CX + 1, 0, CY); K = hyp(b[0] - a[0], b[1] - a[1]);
  if (open() && !vert) { const a = look(0, 0), b = look(1, 0), c = look(.5, 1); PAD = [-a.x, b.x - TX * Z, -a.y, c.y - TY * Z].map(v => Math.max(0, v)) } else PAD = [0, 0, 0, 0];
  const L = vert ? [-16, 27, -13] : [-15, 27, 13]; panX = panY = 0; sun.target.position.set(CX, 0, CY); sun.position.set(CX + L[0], L[1], CY + L[2]); fitShadows(Z);
}
/* The shadow picture covers what can be seen and not more, and is about as sharp as the screen: a phone needs half the points a big screen does */
function fitShadows(Z) {
  const c = sun.shadow.camera, far = open() ? 3 : 1.2, m = new T.Matrix4().lookAt(sun.position, sun.target.position, sun.up).invert(), o = [1e9, -1e9, 1e9, -1e9];
  const q = D.ROADS && field(); for (const x of q ? [q.x0 - 5, q.x1 + 5] : [-far - PAD[0], TX * Z + far + PAD[1]]) for (const z of q ? [q.back, q.y1 + 2] : [-far - PAD[2], TY * Z + far + PAD[3]]) for (const h of [0, 4.5]) { v3.set(x, h, z).sub(sun.position).applyMatrix4(m); o[0] = Math.min(o[0], v3.x); o[1] = Math.max(o[1], v3.x); o[2] = Math.min(o[2], v3.y); o[3] = Math.max(o[3], v3.y) }
  [c.left, c.right, c.bottom, c.top] = o; c.near = open() ? -30 : 4; c.far = 80; c.updateProjectionMatrix(); const S = sun.shadow, px = Math.min(K * PR * 1.15, 2048 / Math.max(o[1] - o[0], o[3] - o[2])), w = Math.ceil((o[1] - o[0]) * px / 128) * 128, h = Math.ceil((o[3] - o[2]) * px / 128) * 128;
  if (S.mapSize.x !== w || S.mapSize.y !== h) { S.mapSize.set(w, h); S.map?.dispose(); S.map = null; gl.shadowMap.needsUpdate = true }
}
/* move the camera along the map. The sun with its shadows follows in steps, so they need not be drawn again for every bit the view moves, and their edges stay put */
const STEP = 2;
let panX = 0, panY = 0;
function aimCam() {
  const p = D.ROADS ? 0 : D.PAN, q = D.ROADS ? 0 : D.PANY; cam.position.copy(camPos); cam.position.x += p; cam.position.z += q; cam.updateMatrixWorld(true); const a = Math.round(p / STEP) * STEP, b = Math.round(q / STEP) * STEP; if (a !== panX || b !== panY) { for (const o of [sun.position, sun.target.position]) { o.x += a - panX; o.z += b - panY } panX = a; panY = b; gl.shadowMap.needsUpdate = true }
}
/* map point + height -> pixels in the picture */
function proj(x, h, y) { v3.set(x, h, y).project(cam); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H] }
/* canvas fraction -> map point on the ground. Crossroads: at the height of a soldier's chest, so a tap on him means his line */
const ray = new T.Vector3();
function pick(u, v) { ray.set(u * 2 - 1, 1 - v * 2, .5).unproject(cam).sub(cam.position); const k = ((D.ROADS ? .5 : 0) - cam.position.y) / ray.y; return { x: cam.position.x + ray.x * k, y: cam.position.z + ray.z * k } }
function resize(w, h, pr) { base = pr; grown = false; PR = pr = Math.min(pr, TIERS[tier][0]); gl.setPixelRatio(pr); gl.setSize(w, h, false); W = w; H = h; frameCam() }

/* ================= the map ================= */
let OX = 7, GW = TX + OX * 2; let OZ = 6; const EDGE = .62; let GH = TY + OZ * 2; /* the painted ground reaches past the arena on every side */
/* scenery never moves, so its shadows are drawn once into a picture that the ground reads. Only things that move cost a shadow every frame */
const BAKE = () => open() ? D.big ? 13 : 16 : 32, baked = { value: null }, slant = { value: new T.Vector2() }, SHADE = .82;
const bakeMat = new T.ShaderMaterial({ uniforms: { k: slant }, side: T.DoubleSide, vertexShader: 'uniform vec2 k;void main(){vec4 p=instanceMatrix*vec4(position,1.);p.xz-=p.y*k;p.y=0.;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: 'void main(){gl_FragColor=vec4(1.);}' });
const shrink = new T.ShaderMaterial({ uniforms: { t: { value: null } }, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D t;varying vec2 u;void main(){gl_FragColor=vec4(texture2D(t,u).r);}' });
function bakeShadows(fixed, still) {
  const B = BAKE(), big = new T.WebGLRenderTarget(GW * B, GH * B, { samples: 4, depthBuffer: false }), old = baked.rt; baked.rt = new T.WebGLRenderTarget(GW * B, GH * B, { depthBuffer: false, format: 1028 });
  const d = sun.position, t = sun.target.position; slant.value.set((d.x - t.x) / d.y, (d.z - t.z) / d.y);
  const c = new T.OrthographicCamera(-GW / 2, GW / 2, GH / 2, -GH / 2, 1, 100), s = new T.Scene(); c.position.set(GW / 2 - OX, 50, GH / 2 - OZ); c.up.set(0, 0, -1); c.lookAt(GW / 2 - OX, 0, GH / 2 - OZ); c.updateMatrixWorld(true);
  const off = [...fixed.b].filter(([k]) => k === 'psc_tuft' || k[0] === 's').map(([, q]) => q.mesh); for (const m of off) m.visible = false;
  const home = still.parent; s.overrideMaterial = bakeMat; s.add(still); gl.setRenderTarget(big); gl.setClearColor('#000000', 0); gl.clear(); gl.render(s, c); s.remove(still); if (home) home.add(still); for (const m of off) m.visible = true;
  /* the working copy takes 16 times the memory of the finished picture, so it goes at once */
  shrink.uniforms.t.value = big.texture; const q = new T.Mesh(new T.PlaneGeometry(2, 2), shrink); q.frustumCulled = false; s.overrideMaterial = null; s.add(q); gl.setRenderTarget(baked.rt); gl.render(s, c); gl.setRenderTarget(null); q.geometry.dispose(); big.dispose(); old?.dispose(); baked.value = baked.rt.texture;
}
const groundMat = () => { const m = new T.MeshLambertMaterial(); m.onBeforeCompile = s => { s.uniforms.uB = baked; s.fragmentShader = 'uniform sampler2D uB;\n' + s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\nreflectedLight.directDiffuse*=1.-${SHADE}*texture2D(uB,vMapUv).r;`) }; m.customProgramCacheKey = () => 'ecg'; return m };
/* moving water. x: where the middle of the river is, mid: how deep it looks, e: 1 at the shore, pre: a line of code before them */
function waterMat(x, mid, e, pre) {
  const water = new T.MeshStandardMaterial({ color: '#ffffff', roughness: .22, metalness: .05 }); water.customProgramCacheKey = () => 'ecw' + x;
  water.onBeforeCompile = s => {
  s.uniforms.uT = uTime; s.vertexShader = 'varying vec3 wP;varying vec2 vLe;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLe=uv;wP=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader = `uniform float uT;varying vec3 wP;varying vec2 vLe;
vec2 h2(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453);}
float cell(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),o=.5+.42*sin(uT*.9+6.28*h2(i+g));float d=length(g+o-f);if(d<a){b=a;a=d;}else b=min(b,d);}return b-a;}
` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
${pre ? pre() : ''}float mid=${mid};
vec3 deep=mix(vec3(.10,.43,.60),vec3(.035,.24,.43),mid);
float c1=cell(vec2(wP.x*1.5,wP.z*.85+uT*.38)),c2=cell(vec2(wP.x*.8+4.,wP.z*.45+uT*.22));
float net=(1.-smoothstep(.0,.16,c1))*.17*(.55+.45*sin(wP.z*.9+uT*.5+wP.x*2.))+(1.-smoothstep(.0,.12,c2))*.1;
float e=${e},foam=smoothstep(.98,1.12,e+.07*sin(wP.z*2.7+uT*1.4)+.05*sin(wP.z*6.1-uT*2.));
diffuseColor.rgb=mix(deep+net*vec3(.5,.75,.85),vec3(.86,.95,.97),foam*.8);`);
}; return water;
}
/* the sea at Hakata Bay: shallow at the beach, with waves that roll in */
const seaMat = waterMat('14.', 'smoothstep(.2,7.,sh)', 'max(1.2-sh*1.1,(1.15-abs(fract(sh*.3+uT*.09)-.5)*4.)*(1.-smoothstep(.6,3.4,sh)))', () => 'float sh=wP.x-13.75+.22*sin(wP.z*.9)+.1*sin(wP.z*2.3);');
/* a real battlefield without a river: 'bay' has the sea instead, 'agin' only a wet field */
const dry = () => D.MAP === 'bay' || D.MAP === 'agin';
const water = waterMat('16.', '1.-smoothstep(.15,1.15,abs(wP.x-16.+.12*sin(wP.z*1.3)))', 'abs(wP.x-16.)');
let land = [], mapId = '', bakeV = null;
/* Crossroads: a stretch of open country, the same from end to end. Nothing is painted where the lines run, only the grass is worn a little where the armies wait */
function paintField(era) {
  const t = THEME[era], s = Math.max(cvs.width, cvs.height) < 1500 ? 40 : 52, c = document.createElement('canvas'), R = rng(23), q = field(), snow = D.GRD === 'snow' || D.GRD === 'ice'; c.width = GW * s; c.height = GH * s; const g = c.getContext('2d'); g.scale(s, s); g.translate(OX, OZ);
  const X = () => -OX + R() * GW, Y = () => -OZ + R() * GH, soft = (x, y, r, k, col, a, turn = 0) => { g.save(); g.translate(x, y); g.rotate(turn); g.scale(1, k); const d = g.createRadialGradient(0, 0, 0, 0, 0, r); const [u, v, z] = hue(col); d.addColorStop(0, col); d.addColorStop(.35, `rgba(${u},${v},${z},.8)`); d.addColorStop(1, `rgba(${u},${v},${z},0)`); g.globalAlpha = a; g.fillStyle = d; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.restore() };
  g.fillStyle = shade(t.g[1], -.03); g.fillRect(-OX, -OZ, GW, GH);
  for (let i = 0; i < 150; i++) soft(X(), Y(), 1.6 + R() * 4.2, .3 + R() * .25, [t.g[0], shade(t.g[1], -.12), t.spk[0], shade(t.g[0], .09), t.spk[1]][i % 5], .13 + R() * .16, (R() - .5) * .3);
  /* the land rolls: broad sunny swells with a shaded side */
  for (let i = 0; i < 16; i++) { const x = X(), y = Y(), w = 4 + R() * 5; soft(x, y + w * .16, w, .2, shade(t.g[1], -.42), .34, -.05); soft(x + .4, y - w * .06, w * .92, .17, shade(t.g[0], .24), .42, -.05) }
  /* what grows and lies there: fields of flowers, dry cracks, puddles */
  if (era === 'med' || era === 'nap') for (let i = 0; i < 9; i++) { const x = X(), y = Y(), col = ['#f2d95c', '#e8edf5', '#d98fc0', '#e0604f'][i % 4]; for (let k = 0; k < 90; k++) { const a = R() * 6.3, q = Math.sqrt(R()) * 2.1; g.globalAlpha = .85; g.fillStyle = col; g.beginPath(); g.arc(x + cos(a) * q, y + sin(a) * q * .38, .035 + R() * .025, 0, 7); g.fill() } g.globalAlpha = 1 }
  else if (era === 'ww') for (let i = 0; i < 12; i++) { const x = X(), y = Y(), w = .5 + R() * 1.1; soft(x, y, w * 1.5, .32, '#4b4030', .6); g.globalAlpha = .75; g.fillStyle = '#7d8a90'; g.beginPath(); g.ellipse(x, y, w * .8, w * .2, 0, 0, 7); g.fill(); g.globalAlpha = .5; g.fillStyle = '#c4ced1'; g.beginPath(); g.ellipse(x - w * .2, y - w * .05, w * .4, w * .06, 0, 0, 7); g.fill(); g.globalAlpha = 1 }
  else { g.lineCap = 'round'; for (let i = 0; i < 26; i++) { let x = X(), y = Y(), a = R() * 6.3; g.strokeStyle = shade(t.g[1], -.38); g.globalAlpha = .4; g.lineWidth = .045; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 7; k++) { a += (R() - .5) * 1.3; x += cos(a) * .42; y += sin(a) * .17; g.lineTo(x, y) } g.stroke() } g.globalAlpha = 1 }
  /* bare earth here and there */
  const bare = era === 'med' || era === 'nap' ? 15 : 30; for (let i = 0; i < bare; i++) { const x = X(), y = Y(), w = .7 + R() * 2.2; for (let k = 0; k < 4; k++) soft(x + (R() - .5) * w, y + (R() - .5) * w * .4, w * (.4 + R() * .4), .35, era === 'mod' ? shade(t.g[1], k % 2 ? .1 : -.14) : k % 2 ? t.path : t.edge, .2) }
  for (const y of D.ROADS) for (const x of [D.X0 + 1.5, D.X1 - 1.5]) for (let k = 0; k < 5; k++) soft(x + (R() - .5) * 1.4, y + (R() - .2) * .7, .8 + R() * .9, .42, era === 'mod' ? shade(t.g[1], -.2) : k % 2 ? t.edge : t.path, .2);
  if (era === 'ww') for (let i = 0; i < 26; i++) { const x = X(), y = Y(), w = .35 + R() * .7; soft(x, y, w * 1.7, .5, '#5d5038', .5); soft(x, y, w, .5, '#3c3324', .7) }
  for (let i = 0; i < 9000; i++) { const y = Y(), h = .06 + R() * .13; g.strokeStyle = [t.spk[0], t.spk[1], shade(t.g[1], -.16)][i % 3]; g.globalAlpha = .2 + R() * .25; g.lineWidth = .025 + R() * .025; const x = X(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - .5) * .09, y - h); g.stroke() } g.globalAlpha = 1;
  if (snow) { g.fillStyle = '#eef5fa'; g.globalAlpha = .74; g.fillRect(-OX, -OZ, GW, GH); for (let i = 0; i < 120; i++) soft(X(), Y(), .6 + R() * 2.4, .4, i % 3 ? '#ffffff' : '#c6d8e5', .3); g.globalAlpha = 1 }
  /* farther away the colours fade into the haze */
  const m = g.createLinearGradient(0, q.back, 0, q.back + 6); m.addColorStop(0, HAZE[era]); m.addColorStop(1, 'rgba(255,255,255,0)'); g.globalAlpha = .42; g.fillStyle = m; g.fillRect(-OX, -OZ, GW, GH); g.globalAlpha = 1;
  return tex(c);
}
const hue = c => { const n = new T.Color(c).getHex(); return [n >> 16, n >> 8 & 255, n & 255] };
const tex = c => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = Math.min(K < 22 ? 2 : 4, gl.capabilities.getMaxAnisotropy()); return t };
const HAZE = { bc: '#e9dcae', med: '#c4dcae', nap: '#d3dfb4', ww: '#b9b793', mod: '#ead9b2', nxt: '#d9b9c4' };
/* the sky and the far hills behind the field: sky from the top down to the horizon, then three rows of hills, each closer and stronger in colour. On them stands what belongs to the age */
function paintSky(era, w, h) {
  const s = 30, c = document.createElement('canvas'), g = c.getContext('2d'), R = rng(41); c.width = w * s; c.height = h * s; g.scale(s, s); const hz = h * .56, S = { bc: ['#6fb3df', '#f2e3bd', '#c7c39a', '#b2b07c', '#a3a565'], med: ['#64aee4', '#e6f0e4', '#a9c7ae', '#83b07b', '#669a52'], nap: ['#7fb6dc', '#f4e8cf', '#b5c9a4', '#9cb879', '#82a557'], ww: ['#7f93a0', '#d6cfb8', '#a5a58c', '#8c8f6c', '#747b51'], mod: ['#4fa3dc', '#f6e6c4', '#d9c49a', '#cfb886', '#c8b27c'], nxt: ['#6f7fb8', '#f0c9b4', '#b79aa6', '#a88b8c', '#a08a80'] }[era], snow = D.GRD === 'snow' || D.GRD === 'ice', col = i => snow ? ['#d5e3ec', '#dfeaf0', '#e8f0f3'][i] : S[i + 2];
  const a = g.createLinearGradient(0, 0, 0, hz); a.addColorStop(0, S[0]); a.addColorStop(1, S[1]); g.fillStyle = a; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) { const x = R() * w, y = .5 + R() * hz * .72, k = .5 + R() * 1.1; g.fillStyle = era === 'ww' ? '#c9c7bb' : '#ffffff'; for (let j = 0; j < 7; j++) { g.globalAlpha = .16; g.beginPath(); g.ellipse(x + (j - 3) * .55 * k, y + (R() - .5) * .3 * k, (.9 - Math.abs(j - 3) * .13) * k, (.34 - Math.abs(j - 3) * .05) * k, 0, 0, 7); g.fill() } } g.globalAlpha = 1;
  const top = (i, x) => hz - [1.5, .75, .05][i] + (sin(x * [.31, .43, .37][i] + i * 2) * [.62, .4, .24][i] + sin(x * [.83, 1.1, .9][i] + i) * [.3, .17, .1][i]) * (era === 'mod' || era === 'ww' ? .7 : 1);
  for (let i = 0; i < 3; i++) {
    g.fillStyle = col(i); g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += .12) g.lineTo(x, top(i, x)); g.lineTo(w, h); g.fill();
    /* woods, villages and ruins on the hills */
    for (let k = 0; k < [16, 210, 330][i]; k++) { const u = R(), x = i ? (Math.floor(u * [1, 30, 38][i]) + .5 + (R() + R() - 1) * .8) / [1, 30, 38][i] * w : u * w, y = top(i, x) + (i === 2 ? R() * .5 : R() * .2), z = [.5, .15, .24][i] * (.6 + R() * .7), dark = shade(col(i), snow ? -.14 : -.1 - R() * .1); g.fillStyle = dark; if (i) { if (era === 'mod' && k % 2) continue; g.beginPath(); if (era === 'bc' || era === 'ww') g.ellipse(x, y - z * .8, z * .28, z, 0, 0, 7); else g.arc(x, y - z * .4, z * .6, 0, 7); g.fill(); continue }
      const b = (dx, dy, bw, bh) => g.fillRect(x + dx * z, y + .1 - (dy + bh) * z, bw * z, bh * z + .3); g.fillStyle = shade(col(0), snow ? -.12 : -.1);
      if (era === 'bc') { if (k % 3) continue; b(-1, 0, 2, .2); for (let j = 0; j < 5; j++) b(-.9 + j * .4, .2, .18, .8); g.beginPath(); g.moveTo(x - 1.1 * z, y + .1 - z); g.lineTo(x, y + .1 - 1.5 * z); g.lineTo(x + 1.1 * z, y + .1 - z); g.fill() }
      else if (era === 'med') { if (k % 3) continue; b(-1.3, 0, 2.6, .7); for (const j of [-1.4, -.3, .9]) b(j, 0, .55, 1.4 + (j === -.3) * .5) }
      else if (era === 'nap') { b(-.8, 0, 1.1, .5); b(.3, 0, .4, 1.1); g.beginPath(); g.moveTo(x + .2 * z, y + .1 - 1.1 * z); g.lineTo(x + .5 * z, y + .1 - 2 * z); g.lineTo(x + .8 * z, y + .1 - 1.1 * z); g.fill() }
      else if (era === 'ww') { b(-1, 0, .5, 1.2); b(-.5, 0, .7, .6); b(.2, 0, .5, .9); if (k % 2) for (let j = 0; j < 9; j++) { g.globalAlpha = .13; g.fillStyle = '#4c4a45'; g.beginPath(); g.arc(x + j * .22, y - z - j * .42, .25 + j * .11, 0, 7); g.fill() } g.globalAlpha = 1 }
      else if (k % 2) for (let j = 0; j < 5; j++) b(-1.3 + j * .55, 0, .42, .7 + R() * 1.7) }
    g.globalAlpha = .3; const f = g.createLinearGradient(0, hz - 2, 0, hz + 1.4); f.addColorStop(0, 'rgba(255,255,255,0)'); f.addColorStop(1, S[1]); g.fillStyle = f; g.fillRect(0, 0, w, h); g.globalAlpha = 1;
  }
  const f = g.createLinearGradient(0, hz + .5, 0, hz + 3); const e = snow ? '#e6eef2' : HAZE[era], [u, v, z] = hue(e); f.addColorStop(0, `rgba(${u},${v},${z},0)`); f.addColorStop(1, `rgba(${u},${v},${z},.6)`); g.fillStyle = f; g.fillRect(0, hz, w, h - hz);
  return tex(c);
}
function paintGround(eras) {
  const s = Math.max(cvs.width, cvs.height) < 1500 ? 44 : 56, c = document.createElement('canvas'); /* a small screen cannot show more */ c.width = GW * s; c.height = GH * s; const g = c.getContext('2d'); g.scale(s, s); g.translate(OX, OZ);
  for (let sd = 0; sd < 2; sd++) {
    const t = THEME[eras[sd]], R = rng(11 + sd * 101), x0 = sd ? 16 : -OX, w = 16 + OX, A = D.MAP, st = A === 'stam', one = D.PASS || A === 'agin', LY = one ? [9, 9] : D.LY, hx = st ? D.TWN[sd].at(-1).x : one && sd ? TX + OX : TW[sd][2].x, vx = one && !sd && !st ? 6 : hx, vy = st ? [9, 9] : one && !sd ? [4, 14] : LY, more = w / 23, rw = one && !st && A !== 'agin' ? .9 : 0, rk = 1 + rw * 2; g.save(); g.beginPath(); g.rect(x0, -OZ, w, GH); g.clip(); const g0 = shade(t.g[0], -.03), g1 = t.g[1];
    g.fillStyle = shade(g1, -.1); g.fillRect(x0, -OZ, w, GH);
    for (let x = sd ? 16 : D.X0; x < (sd ? D.X1 : 16); x += 2) for (let y = 0; y < TY; y += 2) { g.fillStyle = (x + y) / 2 % 2 ? shade(g0, .055) : g0; g.fillRect(x, y, 2.02, 2.02) }
    for (let i = 0; i < 300 * more; i++) { const x = x0 + R() * w, y = -OZ + R() * GH, r = .5 + R() * 2; g.fillStyle = [t.g[1], t.spk[0], t.spk[1]][i % 3]; g.globalAlpha = .1 + R() * .09; g.beginPath(); g.ellipse(x, y, r, r * (.5 + R() * .4), R() * 3, 0, 7); g.fill() }
    for (let i = 0; i < 5200 * more; i++) { g.fillStyle = t.spk[i % 2]; g.globalAlpha = .16 + R() * .2; g.fillRect(x0 + R() * w, -OZ + R() * GH, .03 + R() * .06, .05 + R() * .11) } g.globalAlpha = 1;
    /* roads: soft worn edge, then the surface */
    const ex = A === 'agin' ? 16 : A === 'bay' ? sd ? 40 : 12 : sd ? RX1 : RX0, road = (grow, col, wob) => { g.fillStyle = col; const bit = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }, q = rng(5 + sd); for (const ly of LY) for (let x = Math.min(hx, ex) - .1; x < Math.max(hx, ex) + .4; x += .11) bit(x, ly + (q() - .5) * wob, EDGE + rw + grow + (q() - .5) * wob); for (let y = vy[0]; y <= vy[1]; y += .11) bit(vx + (q() - .5) * wob, y, .52 + grow + (q() - .5) * wob) };
    if (eras[sd] === 'mod') {
      road(.2, shade(t.g[1], -.14), .1); const seg = (x1, y1, x2, y2, w) => g.fillRect(Math.min(x1, x2) - w / 2, Math.min(y1, y2) - w / 2, Math.abs(x2 - x1) + w, Math.abs(y2 - y1) + w); for (const [w, col] of [[1.42, '#8d8b84'], [1.26, t.path]]) { g.fillStyle = col; for (const ly of LY) { seg(hx, ly, ex, ly, w); if (rw) g.fillRect(Math.min(hx, ex), ly - w / 2 - rw, Math.abs(ex - hx), w + rw * 2) } seg(vx, vy[0], vx, vy[1], w - .2) }
      for (let i = 0; i < 900; i++) { const l = LY[i % 2]; g.fillStyle = i % 3 ? '#6a6b6f' : '#46474b'; g.globalAlpha = .35; g.fillRect(Math.min(hx, ex) + R() * Math.abs(ex - hx), l + (R() - .5) * 1.2 * rk, .06, .05) } g.globalAlpha = 1;
      g.strokeStyle = '#e8d36a'; g.lineWidth = .07; g.setLineDash([.5, .4]); for (const ly of LY) { g.beginPath(); g.moveTo(hx, ly); g.lineTo(ex, ly); g.stroke() } g.beginPath(); g.moveTo(vx, vy[0]); g.lineTo(vx, vy[1]); g.stroke(); g.setLineDash([]);
    } else if (eras[sd] === 'nxt') { /* dark plates between two lines of light */
      road(.2, shade(t.g[1], -.16), .1); const seg = (x1, y1, x2, y2, w) => g.fillRect(Math.min(x1, x2) - w / 2, Math.min(y1, y2) - w / 2, Math.abs(x2 - x1) + w, Math.abs(y2 - y1) + w); for (const [w, col] of [[1.44, t.edge], [1.34, '#7fd9ee'], [1.24, t.path]]) { g.fillStyle = col; for (const ly of LY) { seg(hx, ly, ex, ly, w); if (rw) g.fillRect(Math.min(hx, ex), ly - w / 2 - rw, Math.abs(ex - hx), w + rw * 2) } seg(vx, vy[0], vx, vy[1], w - .2) }
      for (const ly of LY) for (let x = Math.min(hx, ex) - .5, i = 0; x < Math.max(hx, ex) + .4; x += .72, i++) { g.fillStyle = i % 2 ? shade(t.path, .07) : shade(t.path, -.06); g.fillRect(x + .03, ly - .55 - rw, .66, 1.1 + rw * 2); g.fillStyle = shade(t.path, .22); if (i % 3 === 0) for (const d of [-.42, .42]) g.fillRect(x + .1, ly + d * rk - .03, .14, .06) }
      for (let y = vy[0] + .8, i = 0; y < vy[1] - .7; y += .72, i++) { g.fillStyle = i % 2 ? shade(t.path, .07) : shade(t.path, -.06); g.fillRect(vx - .46, y + .03, .92, .66) }
      g.fillStyle = '#7fd9ee'; for (const ly of LY) for (let x = Math.min(hx, ex) + 1.2; x < Math.max(hx, ex) - .3; x += 2.16) { g.globalAlpha = .75; g.beginPath(); const q = sd ? -1 : 1; g.moveTo(x - .1 * q, ly - .16); g.lineTo(x + .1 * q, ly); g.lineTo(x - .1 * q, ly + .16); g.lineTo(x - .02 * q, ly); g.fill() } g.globalAlpha = 1;
    } else {
      road(.16, shade(t.edge, -.12), .16); road(.07, t.edge, .13); road(-.03, t.path, .1);
      for (let i = 0; i < 420; i++) { const l = LY[i % 2], x = Math.min(hx, ex) + R() * Math.abs(ex - hx); g.fillStyle = i % 2 ? shade(t.path, .14) : shade(t.path, -.13); g.globalAlpha = .28; g.beginPath(); g.ellipse(x, l + (R() - .5) * rk, .08 + R() * .3, .04 + R() * .08, 0, 0, 7); g.fill() }
      if (eras[sd] !== 'bc') { g.globalAlpha = .22; g.strokeStyle = shade(t.path, -.4); g.lineWidth = .1; for (const l of LY) for (const d of rw ? [-1.07, -.53, .53, 1.07] : [-.27, .27]) { g.beginPath(); for (let x = Math.min(hx, ex); x <= Math.max(hx, ex); x += .3) g.lineTo(x, l + d + sin(x * 1.7) * .04); g.stroke() } }
      if (eras[sd] === 'bc') for (let i = 0; i < 150; i++) { const l = LY[i % 2], x = Math.min(hx, ex) + R() * Math.abs(ex - hx); g.globalAlpha = .5; g.fillStyle = R() < .5 ? shade(t.path, .22) : shade(t.path, -.1); g.beginPath(); g.roundRect(x, l + (R() - .5) * .85 * rk - .08, .22 + R() * .22, .16 + R() * .12, .05); g.fill() } g.globalAlpha = 1;
    }
    /* a paved yard under each tower */
    for (const o of D.TWN[sd]) { if (o.look === 'junk') continue; const r = o.look === 'raven' ? 1.15 : o.k === 'hq' ? 2.35 : 1.75, e = eras[sd], col = { bc: '#d9c9a3', med: '#a89c86', nap: '#cdbb93', ww: '#7b6d54', mod: '#9b9a94', nxt: '#6d767f' }[e]; g.fillStyle = shade(col, -.22); g.beginPath(); g.arc(o.x, o.y, r + .1, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(o.x, o.y, r, 0, 7); g.fill(); g.strokeStyle = shade(col, -.16); g.lineWidth = .035; for (let q = r - .35; q > .8; q -= .35) { g.beginPath(); g.arc(o.x, o.y, q, 0, 7); g.stroke(); for (let i = 0, n = Math.round(q * 9); i < n; i++) { const a = (i + (q * 3 | 0) % 2 * .5) / n * PI * 2; g.beginPath(); g.moveTo(o.x + cos(a) * q, o.y + sin(a) * q); g.lineTo(o.x + cos(a) * (q + .35), o.y + sin(a) * (q + .35)); g.stroke() } } }
    if (D.GRD === 'ice' || D.GRD === 'snow') { g.fillStyle = '#eef5fa'; g.globalAlpha = .74; g.fillRect(x0, -OZ, w, GH); g.globalAlpha = .2; for (let i = 0; i < 160 * more; i++) { const r = .4 + R() * 1.6; g.fillStyle = i % 3 ? '#ffffff' : '#cfdfea'; g.beginPath(); g.ellipse(x0 + R() * w, -OZ + R() * GH, r, r * .5, R(), 0, 7); g.fill() } g.globalAlpha = 1 }
    /* the wet field: brown, uneven, with puddles */
    if ((sd || D.S.m.wx) && D.GRD === 'mud' && A !== 'agin') { const [a, b] = sd ? D.MUD : [TX - D.MUD[1], TX - D.MUD[0]]; for (let i = 0; i < 260; i++) { const r = .35 + R() * .8; g.globalAlpha = .34; g.fillStyle = ['#4f3822', '#5d4329', '#6c5033'][i % 3]; g.beginPath(); g.ellipse(a + .5 + R() * (b - a - 1), -.5 + R() * (TY + 1), r, r * .7, R() * 3, 0, 7); g.fill() } for (let i = 0; i < 26; i++) { const r = .18 + R() * .4; g.globalAlpha = .75; g.fillStyle = i % 2 ? '#8d8f86' : '#7c7466'; g.beginPath(); g.ellipse(a + .5 + R() * (b - a - 1), R() * TY, r, r * .5, R(), 0, 7); g.fill() } g.globalAlpha = 1 }
    if (A === 'bay') { const R2 = rng(5); for (const [x, c, a] of [[11.5, '#d9c79a', .5], [12.1, '#dccb9e', .9], [12.9, '#e0d0a6', 1], [13.6, '#c2ad7c', .9]]) { g.fillStyle = c; g.globalAlpha = a * .8; for (let y = -OZ; y < TY + OZ; y += .16) { g.beginPath(); g.arc(x + .16 * sin(y * 1.3) + R2() * .3, y, .55, 0, 7); g.fill() } } g.globalAlpha = 1; g.fillStyle = '#d8c698'; g.fillRect(12.8, -OZ, 1.4, GH); for (let i = 0; i < 420; i++) { g.globalAlpha = .4; g.fillStyle = i % 3 ? '#b9a474' : '#f1e6c6'; g.fillRect(11.4 + R2() * 2.6, -OZ + R2() * GH, .05 + R2() * .07, .04) } g.globalAlpha = 1 }
    g.restore();
  }
  /* the ploughed field of Agincourt: wet furrows from one wood to the other, darkest in the middle, and dark ground under the trees */
  if (D.MAP === 'agin') { const [a, b] = D.MUD, R = rng(29); for (let i = 0; i < 620; i++) { const r = .3 + R() * .9, x = a - .3 + R() * (b - a + .6); g.globalAlpha = .3; g.fillStyle = ['#4f3822', '#5d4329', '#6c5033'][i % 3]; g.beginPath(); g.ellipse(x, .4 + R() * (TY - .8), r, r * .7, R() * 3, 0, 7); g.fill() } g.lineWidth = .07; for (let x = a + .3; x < b; x += .42) { g.globalAlpha = .3; g.strokeStyle = '#3f2c1a'; g.beginPath(); for (let y = -1; y < TY + 1.2; y += .5) g.lineTo(x + sin(y * .8 + x) * .09, y); g.stroke() } for (let i = 0; i < 64; i++) { const r = .16 + R() * .42; g.globalAlpha = .75; g.fillStyle = i % 2 ? '#8d8f86' : '#7c7466'; g.beginPath(); g.ellipse(a + .4 + R() * (b - a - .8), 1 + R() * (TY - 2), r, r * .5, R(), 0, 7); g.fill() }
    for (let x = -OX; x < TX + OX; x += .3) { const w = D.wood(x); for (const [y, d] of [[w, -1], [TY - w, 1]]) for (let k = 0; k < 9; k++) { g.globalAlpha = .3; g.fillStyle = k % 2 ? '#2f4a26' : '#3a5a2c'; g.beginPath(); g.arc(x + R() * .4, y + d * (.35 + k * .75 + R() * .3), .5 + R() * .3, 0, 7); g.fill() } } g.globalAlpha = 1 }
  return tex(c);
}
/* --- scenery models --- */
const M = {
  cypress: () => { const b = new Build(); b.cyl(0, .15, 0, .06, .08, .3, '#6b4a2e'); b.lathe(0, .2, 0, [[.004, 0], [.24, .15], [.3, .5], [.22, 1.2], [.1, 1.8], [.004, 2.1]], '#4d6b3a', { seg: 9 }); return b.done(.8) },
  olive: () => { const b = new Build(); b.tube([0, 0, 0], [.06, .5, .02], .1, '#7a654a', .07); b.tube([.05, .45, 0], [-.22, .8, .1], .05, '#7a654a'); b.tube([.05, .45, 0], [.3, .8, -.08], .05, '#7a654a'); blob(b, -.24, .98, .08, .36, '#8f9f68', 1); blob(b, .28, 1.0, -.06, .38, '#98a872', 2); blob(b, .02, 1.22, .05, .34, '#a5b57e', 3); return b.done(1) },
  oak: () => { const b = new Build(); b.tube([0, 0, 0], [0, .7, 0], .13, '#6a4a30', .09); blob(b, -.3, 1.0, .1, .46, '#4b8a3f', 1); blob(b, .32, 1.05, -.1, .46, '#4f9242', 2); blob(b, .02, 1.05, .32, .4, '#458138', 5); blob(b, .02, 1.42, 0, .46, '#5fa550', 3); return b.done(1.1) },
  pine: () => { const b = new Build(); b.cyl(0, .2, 0, .08, .1, .4, '#6a4a30'); [[.62, .3, .75], [.5, .75, .7], [.36, 1.2, .65]].forEach(([r, y, h], i) => b.cyl(0, y + h / 2, 0, .01, r, h, shade('#3f7040', i * .1), { seg: 8, ry: i * .4 })); return b.done(1) },
  round: () => { const b = new Build(); b.tube([0, 0, 0], [0, .8, 0], .09, '#6f5236'); blob(b, 0, 1.2, 0, .58, '#5c9a45', 4); blob(b, .22, 1.45, .1, .34, '#6fae55', 2); return b.done(1.1) },
  dead: () => { const b = new Build(), c = '#4d4134'; b.tube([0, 0, 0], [.08, 1.1, 0], .11, c, .06); b.tube([.05, .6, 0], [.5, 1.05, .1], .045, c, .015); b.tube([.06, .8, 0], [-.35, 1.2, -.1], .04, c, .012); b.tube([.08, 1.1, 0], [.02, 1.55, .12], .045, c, .01); b.tube([.3, .85, .05], [.42, 1.2, .2], .02, c, .006); return b.done(.6) },
  palm: () => { const b = new Build(); let p = [0, 0, 0]; for (let i = 1; i < 6; i++) { const q = [i * i * .018, i * .33, 0]; b.tube(p, q, .085 - i * .006, i % 2 ? '#9a7b52' : '#8a6c46', .075 - i * .006); p = q } for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2, m = [p[0] + cos(a) * .42, p[1] + .16, sin(a) * .42], e = [p[0] + cos(a) * .85, p[1] - .22, sin(a) * .85]; b.tube(p, m, .03, '#5f8a3c', .075); b.tube(m, e, .075, '#6f9c46', .008) } b.sph(p[0], p[1] - .05, .09, .07, '#7a4a22'); b.sph(p[0] + .07, p[1] - .06, -.05, .07, '#7a4a22'); return b.done(1) },
  shrub: () => { const b = new Build(); blob(b, 0, .18, 0, .26, '#9a9a5c', 1); blob(b, .22, .14, .1, .2, '#a8a868', 2); blob(b, -.16, .12, .14, .18, '#8c8c50', 3); return b.done(.35) },
  bush: () => { const b = new Build(); blob(b, 0, .2, 0, .3, '#4f8f40', 1); blob(b, .26, .16, .08, .22, '#5c9e4b', 2); blob(b, -.22, .15, .1, .22, '#468338', 3); return b.done(.4) },
  hedge: () => { const b = new Build(); for (let i = 0; i < 5; i++) blob(b, -.8 + i * .4, .24, (i % 2) * .06, .31, i % 2 ? '#4a8238' : '#568f42', i); return b.done(.5) },
  rock: () => { const b = new Build(); blob(b, 0, .12, 0, .26, '#a39c8c', 7, .7); blob(b, .24, .07, .1, .15, '#8f897a', 8, .7); return b.done(.3) },
  cliff: () => { const b = new Build(), R = rng(63); for (let k = 0; k < 4; k++) for (let i = 0, n = [5, 4, 3, 1][k]; i < n; i++) { const a = i / n * PI * 2 + k * .7, d = [1.05, .8, .45, 0][k]; b.box(cos(a) * d + (R() - .5) * .2, .3 + k * .62, sin(a) * d * .8 + (R() - .5) * .2, 1.3 - k * .13 + R() * .3, .74 + R() * .16, 1.15 - k * .1 + R() * .25, shade('#a89d88', (R() - .5) * .16 + k * .04), { ry: R() * 3, rz: (R() - .5) * .16, r: 0 }) } return b.done(2.4) },
  tuft: () => { const b = new Build(); for (let i = 0; i < 6; i++) { const a = i * 1.05, r = .07; b.add(new T.CylinderGeometry(.002, .022, .2 + (i % 3) * .05, 3, 1, true), '#ffffff', cos(a) * r, .1, sin(a) * r, { rz: -cos(a) * .4, rx: sin(a) * .4 }) } return b.done(.22) },
  flower: () => { const b = new Build(); for (const [x, z, h] of [[0, 0, .2], [.13, .06, .15], [-.08, .12, .17]]) { b.cyl(x, h / 2, z, .01, .012, h, '#4f8a3e', { seg: 4 }); b.sph(x, h, z, .045, '#ffffff', { seg: 6, vs: 4, sy: .7 }); b.sph(x, h + .025, z, .02, '#f2c94c', { seg: 5, vs: 4 }) } return b.done(0) },
  column: () => { const b = new Build(), c = '#e9e0cc'; b.box(0, .06, 0, .5, .12, .5, c, { r: .02 }); b.cyl(0, .5, 0, .15, .17, .8, c, { seg: 10 }); b.add(new T.CylinderGeometry(.15, .15, .7, 10), c, .55, .15, .2, { rz: PI / 2, ry: .4 }); b.box(.98, .12, .02, .3, .2, .3, c, { r: .02, ry: .5 }); return b.done(.5) },
  hay: () => { const b = new Build(); b.cyl(0, .3, 0, .3, .3, .5, '#dcb95c', { rx: PI / 2, seg: 16 }); for (const r of [.1, .2]) b.tor(0, .3, .25, r, .012, PI * 2, '#b8933c'); b.tor(0, .3, 0, .3, .015, PI * 2, '#b8933c'); return b.done(.4) },
  mill: () => { const b = new Build(); b.cyl(0, .9, 0, .4, .58, 1.8, '#efe6d2', { seg: 10 }); b.cyl(0, 2.05, 0, .01, .5, .5, '#8a4b34', { seg: 10 }); b.box(.5, .3, 0, .1, .56, .3, '#5a3e28', { r: .02 }); b.box(.44, 1.2, 0, .06, .24, .2, '#3e5262', { r: .02 }); return b.done(1) },
  vanes: () => { const b = new Build(); for (let i = 0; i < 4; i++) { const a = i * PI / 2; b.box(0, cos(a) * .62, sin(a) * .62, .04, .06, 1.2, '#6a4a30', { rx: -a + PI / 2, r: .01 }); b.box(.02, cos(a) * .72 - sin(a) * .12, sin(a) * .72 + cos(a) * .12, .02, .22, .86, '#f6f0e0', { rx: -a + PI / 2, r: .005 }) } b.sph(.03, 0, 0, .08, '#6a4a30'); return b.done(0) },
  hedgehog: () => { const b = new Build(), c = '#6f5a4a'; for (const r of [{ rz: .8, ry: .3 }, { rz: -.8, ry: .9 }, { rx: .85, ry: -.3 }]) b.add(new T.CylinderGeometry(.045, .045, 1, 4), c, 0, .3, 0, r); return b.done(.4) },
  crater: () => { const b = new Build(); b.tor(0, .0, 0, .5, .12, PI * 2, '#5f553d', { rx: PI / 2, seg: 14, sz: .55 }); b.cyl(0, .015, 0, .46, .46, .02, '#3d3728', { seg: 14 }); return b.done(0) },
  wire: () => { const b = new Build(); for (const x of [-.5, .5]) { b.tube([x, 0, -.14], [x, .42, .14], .025, '#5a4632'); b.tube([x, 0, .14], [x, .42, -.14], .025, '#5a4632') } for (let i = 0; i < 6; i++) b.tor(-.42 + i * .17, .24, 0, .17, .009, PI * 2, '#7a7a76', { ry: 1.2, seg: 9 }); return b.done(.2) },
  drums: () => { const b = new Build(); for (const [x, z, c] of [[0, 0, '#a5452f'], [.34, .1, '#4b6a7d'], [.14, .33, '#5a6a3a']]) { b.cyl(x, .24, z, .15, .15, .48, c); for (const y of [.14, .34]) b.tor(x, y, z, .152, .012, PI * 2, shade(c, -.25), { rx: PI / 2 }) } return b.done(.3) },
  crates: () => { const b = new Build(); for (const [x, y, z, s, r] of [[0, .2, 0, .4, .1], [.42, .16, .1, .32, .5], [.1, .54, .04, .28, .8]]) { b.box(x, y, z, s, s, s, '#a88352', { ry: r, r: .02 }); b.box(x, y, z, s * 1.04, s * .16, s * 1.04, '#8a673c', { ry: r, r: .01 }) } return b.done(.3) },
  /* arena edging, one tile long along x */
  e_bc: () => { const b = new Build(), R = rng(9); for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) b.box(-.34 + i * .34 + j * .1, .1 + j * .18, 0, .33, .18, .32 - j * .05, shade('#cdbf9d', (R() - .5) * .22), { r: 0 }); return b.done(.35) },
  e_med: () => { const b = new Build(); for (const x of [-.45, .05]) { b.cyl(x, .24, 0, .05, .055, .48, '#7a5836', { seg: 7 }); b.cyl(x, .52, 0, .004, .05, .08, '#a88455', { seg: 7 }) } for (const y of [.18, .36]) b.box(.05, y, .03, 1.02, .07, .04, '#93704a', { r: .015 }); return b.done(.3) },
  e_nap: () => { const b = new Build(); for (let i = 0; i < 3; i++) blob(b, -.34 + i * .34, .2, 0, .25, ['#4a8238', '#568f42', '#437833'][i], i + 2); return b.done(.4) },
  e_ww: () => { const b = new Build(); for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) b.box(-.25 + i * .5 + j * .22, .09 + j * .16, 0, .48, .18, .28, j ? '#b9a777' : '#a99768', { r: .08 }); return b.done(.3) },
  /* the age to come: a pylon that hums, crystals in the rock, a buried ring, a mast */
  pylon: () => { const b = new Build(); b.cyl(0, .08, 0, .34, .42, .16, '#4a525b', { seg: 6 }); b.prof([[-.16, 0], [.16, 0], [.05, 1.9], [-.05, 1.9]], .22, '#8c97a0', 0, .14, 0); for (const y of [.5, .85, 1.2]) b.tor(0, y, 0, .3 - y * .1, .025, PI * 2, '#8fe9ff', { rx: PI / 2, seg: 18 }); b.sph(0, 2.14, 0, .13, '#8fe9ff', { seg: 12 }); return b.done(.9) },
  crystal: () => { const b = new Build(); blob(b, 0, .05, 0, .3, '#857078', 5, .5); for (const [x, z, h, r, a, q] of [[0, 0, .95, .13, .08, 0], [.19, .06, .62, .1, -.34, .4], [-.17, .08, .55, .09, .4, 1], [.04, -.17, .48, .08, .1, 2]]) { b.add(new T.CylinderGeometry(r * .7, r, h * .8, 6), '#a889d8', x, h * .4, z, { rz: a, ry: q }); b.add(new T.CylinderGeometry(.004, r * .7, h * .3, 6), '#d9c4ff', x - sin(a) * h * .54, h * .4 + cos(a) * h * .54, z, { rz: a, ry: q }) } return b.done(.5) },
  ringr: () => { const b = new Build(); b.tor(0, .22, 0, .8, .11, PI, '#8c97a0', { seg: 20 }); for (let i = 1; i < 6; i++) { const a = i / 6 * PI; b.box(cos(a) * .8, .22 + sin(a) * .8, 0, .16, .3, .3, i % 2 ? '#56606a' : '#6e7984', { rz: a, r: .03 }) } blob(b, .8, .05, 0, .26, '#97806f', 3, .6); blob(b, -.8, .05, .05, .3, '#8d7768', 4, .6); return b.done(.9) },
  mast: () => { const b = new Build(); b.box(0, .14, 0, .5, .28, .42, '#59636c', { r: .03 }); b.cyl(0, 1.0, 0, .03, .05, 1.6, '#8c97a0'); b.sph(.05, 1.72, 0, .3, '#d6dde1', { half: .34, rz: -1.1 }); b.tube([.05, 1.72, 0], [.3, 1.86, 0], .014, '#59636c'); b.box(.2, .2, .22, .1, .06, .02, '#ff7a5c', { r: .004 }); return b.done(.7) },
  pod: () => { const b = new Build(); b.box(0, .08, 0, 1.1, .16, .8, '#59636c', { r: .03 }); b.cyl(0, .42, 0, .3, .3, .9, '#c9ab84', { rz: PI / 2, seg: 16 }); for (const x of [-.3, .3]) b.tor(x, .42, 0, .305, .025, PI * 2, '#7a5a34', { ry: PI / 2, seg: 18 }); b.box(0, .7, 0, .3, .05, .16, '#8fe9ff', { r: .015 }); return b.done(.4) },
  redrock: () => { const b = new Build(); blob(b, 0, .16, 0, .32, '#a5856f', 7, .8); blob(b, .28, .08, .1, .18, '#937462', 8, .8); blob(b, -.2, .07, .16, .14, '#b2927b', 9, .7); return b.done(.35) },
  e_nxt: () => { const b = new Build(); b.box(0, .11, 0, 1, .22, .26, '#59636c', { r: .02 }); b.box(0, .27, 0, .96, .05, .08, '#8fe9ff', { r: .012 }); b.box(-.42, .24, 0, .14, .34, .32, '#7b8791', { r: .03 }); return b.done(.3) },
  e_mod: () => { const b = new Build(); b.plate([[-.18, 0], [.18, 0], [.08, .18], [.06, .42], [-.06, .42], [-.08, .18]], .94, '#c6c4bb', 0, 0, 0); b.box(0, .3, .085, .5, .07, .01, '#d8a93a', { r: .003 }); b.box(0, .3, -.085, .5, .07, .01, '#d8a93a', { r: .003 }); return b.done(.35) }
};
const prop = (st, k, x, z, ry = 0, s = 1, tint = [1, 1, 1], y = 0) => st.put('sc_' + k, model('sc_' + k, M[k]), st !== dyn && st !== aSt ? 'p' : 's', at(null, x, y, z, ry, 0, 0, s), ...tint);
const SCEN = {
  bc: { far: ['cypress', 'olive', 'cypress', 'olive', 'column'], near: ['rock', 'tuft', 'tuft', 'column'], tuft: '#a9a550' }, med: { far: ['oak', 'pine', 'oak', 'pine'], near: ['rock', 'flower', 'bush', 'flower'], tuft: '#6fae4e' },
  nap: { far: ['round', 'oak', 'hay', 'round', 'hedge'], near: ['flower', 'hay', 'bush', 'flower'], tuft: '#8fb85c' }, ww: { far: ['dead', 'pine', 'dead', 'crates', 'pine'], near: ['crater', 'wire', 'hedgehog', 'rock'], tuft: '#7b8450' }, mod: { far: ['palm', 'shrub', 'palm', 'drums', 'crates'], near: ['shrub', 'rock', 'shrub', 'drums'], tuft: '#b3a566' },
  nxt: { far: ['pylon', 'crystal', 'redrock', 'ringr', 'crystal', 'mast', 'redrock'], near: ['crystal', 'redrock', 'pod', 'redrock'], tuft: '#8d7f9a' }
};
let mills = [];
/* Thermopylae: rock walls left and right of the valley the enemy comes through, highest at the far side, and two rocks beside the mountain path */
function cliffs(eras) {
  const R = rng(17), cold = { bc: [1, 1, 1], med: [.86, .9, .86], nap: [.92, .9, .84], ww: [.78, .76, .7], mod: [1.12, .98, .8], nxt: [1, .84, .82] }[eras[1]], put = (x, z, w, h) => { const v = .92 + R() * .16; fixed.put('sc_cliff', model('sc_cliff', M.cliff), 'p', at(null, x, -.05, z, R() * 6, 0, 0, w, h, w), cold[0] * v, cold[1] * v, cold[2] * v) }, [a, b] = D.VAL;
  for (let x = 19.6; x < TX + 9; x += 1.55) { put(x + R() * .4, a - .95 - R() * .3, .8, .75 + R() * .3); put(x + R() * .5, a - 2.6 - R() * .3, 1.05, 1.15 + R() * .4); put(x + .6 + R() * .5, b + 1 + R() * .3, .8, .55 + R() * .2); put(x + R() * .5, b + 2.7 + R() * .3, 1.05, .62 + R() * .25) }
  for (let x = 19.8; x < TX + 10; x += 2.2) for (const [z, w, h] of [[a - 4.8, 1.4, 1.5], [a - 7.4, 1.7, 2], [b + 4.9, 1.4, .75], [b + 7.4, 1.6, .8]]) put(x + R() * .7, z + R() * .5, w, h + R() * .4);
  for (const [x, z, w, h] of [[7.6, -1.7, .85, .9], [11.4, -1.7, .85, 1], [6.2, -3.4, 1.2, 1.2], [12.8, -3.3, 1.2, 1.3], [9.4, -5.6, 1.5, 1.6]]) put(x, z, w, h);
}
/* Agincourt: the woods on both sides of the field, thick and dark, closest together where the French have to pass */
function woods() {
  const R = rng(23), l = ['oak', 'pine', 'round', 'oak', 'oak'];
  for (let x = -5; x < TX + 7; x += .92) { const w = D.wood(x); for (const [y, d] of [[w, -1], [TY - w, 1]]) for (let k = 0; k < 5; k++) { const z = y + d * (.5 + k * 1.05 + R() * .5), v = .72 + R() * .24; if (z < -5.2 || z > TY + 5.2) continue; prop(fixed, l[R() * 5 | 0], x + R() * .8, z, R() * 6, .82 + R() * .5, [v, v, v]) } }
}
function bridge(st, era, s, cy) {
  const sty = THEME[era].bridge, x0 = s ? 16 : 14.1, key = 'br' + sty + s + (D.PASS ? 'p' + D.CW : ''), g = model(key, () => {
    const b = new Build(), n = 12, L = 1.9, xs = i => (s ? 0 : 0) + i / n * L, y = x => arch(x0 + x), W2 = D.CW + .06;
    if (sty === 'wood') { for (let i = 0; i < n; i++) { const x = xs(i + .5); b.box(x, y(x) - .05, 0, L / n * .9, .08, W2 * 2, i % 2 ? '#a57e50' : '#956f43', { r: .015 }) } for (const z of [-1, 1]) { for (let i = 0; i < 4; i++) { const x = .12 + i * .553; b.cyl(x, y(x) + .14, z * W2, .05, .055, .52, '#6f5030', { seg: 7 }) } for (let i = 0; i < n; i++) b.tube([xs(i), y(xs(i)) + .33, z * W2], [xs(i + 1), y(xs(i + 1)) + .33, z * W2], .035, '#7f5c38'); b.cyl(s ? 1.1 : .8, -.05, z * (W2 - .31), .08, .09, .9, '#5a4129', { seg: 7 }) } }
    else { const gl2 = sty === 'glass', st2 = sty === 'stone', c = st2 ? '#b3aca0' : gl2 ? '#98a2ab' : '#b9b8b1', c2 = st2 ? '#9b9488' : gl2 ? '#8fe9ff' : '#d4d3cc'; for (let i = 0; i < n; i++) { const x = xs(i + .5); b.box(x, y(x) - .09, 0, L / n * 1.08, .17, W2 * 2, st2 && i % 2 ? shade(c, -.06) : c, { r: st2 ? .02 : .003 }); for (const z of [-1, 1]) b.box(x, y(x) + .1, z * W2, L / n * 1.08, st2 ? .26 : .16, st2 ? .2 : .12, st2 && i % 2 ? shade(c2, .07) : c2, { r: st2 ? .03 : .003 }) } for (const z of [-1, 1]) { b.box(s ? 1.82 : .08, .2, z * W2, .28, .62, .3, c2, { r: .03 }); if (st2) b.box(s ? 1.82 : .08, .54, z * W2, .36, .08, .38, c, { r: .02 }) } b.box(s ? 1.2 : .7, -.14, 0, .3, .84, W2 * 1.8, shade(c, -.15), { r: .03 }); if (!st2) for (let i = 1; i < n; i += 3) { const x = xs(i); b.box(x, y(x) + .0, 0, .2, .012, .06, gl2 ? '#8fe9ff' : '#e8d36a', { r: .003 }) } }
    return b.done(0)
  }); st.put(key, g, 's', at(null, x0, 0, cy));
}
/* a wide bridge on the Conquest map, built 5 long and stretched to the width of the river */
function bridge2(fixed, b, era) {
  const sty = THEME[era].bridge, key = 'brw' + sty, L = 5, n = 16, B = [0, 0, L / 2], W2 = D.BW + .05, g = model(key, () => {
    const b = new Build(), y = x => deckH(B, x), xs = i => -L / 2 + i / n * L;
    if (sty === 'wood') { for (let i = 0; i < n; i++) { const x = xs(i + .5); b.box(x, y(x) - .05, 0, L / n * .9, .08, W2 * 2, i % 2 ? '#a57e50' : '#956f43', { r: .015 }) } for (const z of [-1, 1]) { for (let i = 0; i < 7; i++) { const x = -L / 2 + .15 + i * (L - .3) / 6; b.cyl(x, y(x) + .16, z * W2, .06, .07, .6, '#6f5030', { seg: 7 }) } for (let i = 0; i < n; i++) b.tube([xs(i), y(xs(i)) + .38, z * W2], [xs(i + 1), y(xs(i + 1)) + .38, z * W2], .045, '#7f5c38'); for (const x of [-.9, .9]) b.cyl(x, .05, z * W2 * .9, .1, .12, .5, '#5a4129', { seg: 7 }) } }
    else { const st2 = sty === 'stone', c = st2 ? '#b3aca0' : '#b9b8b1', c2 = st2 ? '#9b9488' : '#d4d3cc'; for (let i = 0; i < n; i++) { const x = xs(i + .5); b.box(x, y(x) - .12, 0, L / n * 1.04, .22, W2 * 2, st2 && i % 2 ? shade(c, -.06) : c, { r: st2 ? .02 : .003 }); for (const z of [-1, 1]) b.box(x, y(x) + .12, z * W2, L / n * 1.04, st2 ? .3 : .18, st2 ? .24 : .14, st2 && i % 2 ? shade(c2, .07) : c2, { r: st2 ? .03 : .003 }) } for (const z of [-1, 1]) for (const x of [-1, 1]) { b.box(x * (L / 2 - .12), .3, z * W2, .34, .8, .36, c2, { r: .03 }); if (st2) b.box(x * (L / 2 - .12), .74, z * W2, .44, .1, .46, c, { r: .02 }) } for (const x of [-.8, .8]) b.box(x, .06, 0, .34, .4, W2 * 1.8, shade(c, -.15), { r: .03 }); if (!st2) for (let i = 1; i < n; i += 2) b.box(xs(i), y(xs(i)) + .0, 0, .2, .012, .07, '#e8d36a', { r: .003 }) }
    return b.done(0)
  }); fixed.put(key, g, 's', at(null, b[0], 0, b[1], -Math.atan2(b[4], b[3]), 0, 0, b[2] * 2 / L, 1, 1));
}
/* bridges rise in the middle, so that ships fit under them; troops walk up and down with them, ships do not */
const arch = x => open() || D.ROADS ? 0 : x > 14.1 && x < 17.9 ? .03 + .57 * sin((x - 14.1) / 3.8 * PI) : .0;
const deckH = (b, x) => .1 + .5 * sin(clamp((x - b[0] + b[2]) / b[2] / 2, 0, 1) * PI), deckAt = (b, x, y) => deckH(b, b[0] + (x - b[0]) * b[3] + (y - b[1]) * b[4]);
const floor = (x, y) => open() ? D.RIV ? (b => b ? deckAt(b, x, y) : 0)(D.deck(x, y, -.2)) : 0 : Math.abs(y - (Math.abs(y - CR[0]) < Math.abs(y - CR[1]) ? CR[0] : CR[1])) < D.CW + .2 ? arch(x) : 0;
const footH = e => e.st && e.st.ship ? 0 : floor(e.x, e.y);
/* how close a ship is to a bridge: 0 far away, 1 under it */
const underB = e => { const l = e.r > 1 ? 1.95 : e.r > .6 ? 1.3 : .9, near = q => clamp((D.CW + l + .75 - q) / .7, 0, 1); if (!open()) return D.ROADS ? 0 : near(Math.min(Math.abs(e.y - CR[0]), Math.abs(e.y - CR[1]))); if (!D.RIV) return 0; for (let k = -1; k <= 1; k += .5) if (D.deck(e.x + cos(e.hd || 0) * l * k, e.y + sin(e.hd || 0) * l * k, .5)) return 1; return 0 };
/* a frozen river: pale ice with cracks and snow drifts */
function iceMat() {
  const c = document.createElement('canvas'), R = rng(5); c.width = 128; c.height = 1024; const g = c.getContext('2d'); g.fillStyle = '#bcdcea'; g.fillRect(0, 0, 128, 1024);
  for (let i = 0; i < 90; i++) { g.globalAlpha = .3; g.fillStyle = i % 2 ? '#e8f4fa' : '#9cc6da'; g.beginPath(); g.ellipse(R() * 128, R() * 1024, 8 + R() * 34, 5 + R() * 20, R() * 3, 0, 7); g.fill() } g.globalAlpha = .8; g.strokeStyle = '#f4fafd'; g.lineWidth = 1.6;
  for (let i = 0; i < 26; i++) { let x = R() * 128, y = R() * 1024; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (R() - .5) * 50; y += (R() - .5) * 60; g.lineTo(x, y) } g.stroke() }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return new T.MeshStandardMaterial({ map: t, roughness: .3, metalness: .05 });
}
/* take the old land away */
function clearLand() {
  for (const o of land) { scene.remove(o); o.geometry.dispose(); if (o.material !== water && o.material !== seaMat && o.material !== lakeMat && o.material !== rivMat) { o.material.map?.dispose(); o.material.dispose() } } land = []; fixed.clear(); scene.remove(still); still = new T.Group(); scene.add(still); fixed = new Stage(still); fixed.begin(); mills = [];
}
/* The big land of Conquest takes a while to paint. When you reach a new age it is made a few milliseconds a frame, and the old one stays until the new one is ready. ms: time it may take now */
let job = null;
function growLand(key, era, ms) {
  if (!job || job.key !== key) { dropJob(); job = { key, era, land: [], still: new T.Group() }; job.fixed = new Stage(job.still); job.fixed.begin(); job.it = buildOpen(era, job) }
  const t = performance.now(); let end; do end = job.it.next().done; while (!end && performance.now() - t < ms); if (!end) return false;
  const q = job; job = null; clearLand(); scene.remove(still); still = q.still; fixed = q.fixed; land = q.land; scene.add(still, ...land); culled = null; return true;
}
function dropJob() { if (!job) return; for (const o of job.land) { o.geometry.dispose(); if (o.material !== lakeMat && o.material !== rivMat) { o.material.map?.dispose(); o.material.dispose() } } job.fixed.clear(); job = null }
function buildMap(eras) {
  dropJob(); clearLand(); OX = 8; OZ = vert || D.ROADS ? 6 : 8; GW = TX + OX * 2; GH = TY + OZ * 2; if (D.ROADS) { OX = 11; GW = TX + 22; return buildField(eras[0]) }
  /* drawn after everything that stands on it, so hidden ground costs nothing */
  const add = (geo, mat, rec = true, order = 1) => { const m = new T.Mesh(geo, mat); m.receiveShadow = rec; m.renderOrder = order; scene.add(m); land.push(m); return m }, tex = paintGround(eras);
  /* two banks of ground with a river cut between them; the bank edge wanders */
  const wob = (z, s) => 1.12 + .13 * sin(z * 1.1 + s * 2) + .07 * sin(z * 2.7 + s), mat = groundMat(), bay = D.MAP === 'bay', flat = D.MAP === 'agin', mid = bay ? 15.1 : 16; mat.map = tex;
  for (let s = 0; s < 2; s++) {
    if (bay && s) break; const P = [], U = [], I = [], N = 60, bank = [], bc = [], bn = [], c0 = new T.Color(THEME[eras[s]].bank), c1 = new T.Color(shade(THEME[eras[s]].bank, -.45)), far = s ? TX + OX : -OX;
    for (let i = 0; i <= N; i++) { const z = -OZ + i / N * GH, e = flat ? 16 : mid + (s ? 1 : -1) * (wob(z, s) + .16); P.push(far, 0, z, e, 0, z); for (const x of [far, e]) U.push((x + OX) / GW, 1 - (z + OZ) / GH); if (i) { const a = i * 2; s ? I.push(a, a - 1, a + 1, a, a - 2, a - 1) : I.push(a, a + 1, a - 1, a, a - 1, a - 2) } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('normal', new T.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(I); const m = add(g, mat); m.material.side = T.DoubleSide; if (flat) continue;
    for (let i = 0; i < N * 2; i++) { const z = -OZ + i / N / 2 * GH, z2 = -OZ + (i + 1) / N / 2 * GH, d = s ? 1 : -1, row = z => { const w = wob(z, s); return [[mid + d * (w + .34), .012, z], [mid + d * (w + .1), -.02, z], [mid + d * (w - .22), -.5, z]] }, a = row(s ? z2 : z), b = row(s ? z : z2); for (let k = 0; k < 2; k++) for (const [q, c] of [[a[k], k ? c0 : c0], [b[k], c0], [b[k + 1], k ? c1 : c0], [a[k], c0], [b[k + 1], k ? c1 : c0], [a[k + 1], k ? c1 : c0]]) { bank.push(...q); bc.push(c.r, c.g, c.b); bn.push(-d * (k ? .6 : .15), k ? .8 : 1, 0) } }
    const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(bank, 3)); bg.setAttribute('normal', new T.Float32BufferAttribute(bn, 3)); bg.setAttribute('color', new T.Float32BufferAttribute(bc, 3)); add(bg, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1 }));
  }
  if (bay) { const w = new T.PlaneGeometry(46, GH + 60); w.rotateX(-PI / 2); w.translate(13.4 + 23, -.26, TY / 2); add(w, seaMat) }
  else if (!flat) { const w = new T.PlaneGeometry(3.2, GH); w.rotateX(-PI / 2); w.translate(16, D.GRD === 'ice' ? -.03 : -.26, TY / 2); if (D.GRD === 'ice') { add(w, iceMat()) } else add(w, water) }
  for (let s = 0; s < (bay ? 1 : 2); s++) { const p = new T.PlaneGeometry(60, 120); p.rotateX(-PI / 2); p.translate(s ? 47.6 : bay ? -17.4 : -15.6, -.04, TY / 2); add(p, new T.MeshLambertMaterial({ color: D.GRD === 'ice' || D.GRD === 'snow' ? '#dfe8e6' : shade(THEME[eras[s]].g[1], -.12) }), false, 2) }
  if (!dry()) for (const cy of new Set(CR)) for (let s = 0; s < 2; s++) bridge(fixed, eras[s], s, cy);
  if (D.MAP === 'pass') cliffs(eras); if (flat) woods();
  for (let s = 0; s < (bay ? 1 : 2); s++) {
    const e = eras[s], S = SCEN[e], R = rng(77 + s * 31), E0 = D.X0, wide = 14.4 - E0, x0 = s ? TX - wide : E0, more = wide / 14.4, hx = TW[s][2].x, X = q => s ? TX - q : q;
    const one = D.PASS || flat, st = D.MAP === 'stam', LY = one ? [9, 9] : D.LY, away = one && s && !st, vx = one ? s || st ? 99 : 6 : hx;
    if (!away && !flat) for (let i = E0; i < (bay ? 12 : 14); i++) for (const z of [-.42, TY + .42]) if (!one || st || z > 0 || i !== 9) prop(fixed, 'e_' + e, X(.5 + i), z, 0, 1); if (!away) for (let i = 0; i < 18; i++) prop(fixed, 'e_' + e, X(E0 - .42), .5 + i, PI / 2, 1);
    const free = (x, y) => { if (flat) { const w = D.wood(x); if (y < w + .2 || y > TY - w - .2) return false; if (s && x > 24) return true; if (Math.abs(y - 9) > 1 && x > 14.2) return false } if (bay && x > 11.8) return false; if (!flat && away && (y < D.VAL[0] + .3 || y > D.VAL[1] - .3)) return false; if (Math.abs(y - LY[0]) < 1.15 + (one ? .9 : 0) || Math.abs(y - LY[1]) < 1.15 + (one ? .9 : 0)) return false; if (Math.abs(x - vx) < 1.1 && y > 3 && y < 15) return false; if (Math.abs(x - 16) < 1.9 || Math.abs(x - 16) > 15.5 && Math.abs(y - 9) < 3.5) return false; /* the ground behind an HQ stays clear */ for (const t of D.TWN[s]) if (hyp(t.x - x, t.y - y) < (t.k === 'hq' ? 3.1 : 2.5)) return false; return true }, taken = [], clear = (x, y, r) => taken.every(p => hyp(p[0] - x, p[1] - y) > r) && taken.push([x, y]);
    for (let i = 0; i < 40 * more; i++) { const x = x0 + R() * wide, y = .7 + R() * (TY - 1.4), k = S.near[i % S.near.length]; if (free(x, y) && clear(x, y, 1.7)) prop(fixed, k, x, y, R() * 6, .75 + R() * .35, k === 'flower' ? [[1, .75, .3], [1, .55, .65], [1, 1, 1]][i % 3] : [1, 1, 1]) }
    const tc = new T.Color(S.tuft); for (let i = 0; i < 260 * more; i++) { const x = x0 + R() * wide, y = .2 + R() * (TY - .4), v = .8 + R() * .5; if (free(x, y)) prop(fixed, 'tuft', x, y, R() * 6, .7 + R() * .6, [tc.r * v, tc.g * v, tc.b * v]) }
    /* woods and landmarks outside the arena */
    const out = (x, z, i) => { if (bay && x > 11.2) return; const k = S.far[i % S.far.length]; if (clear(x, z, k === 'hedge' ? 1.6 : 1.05)) prop(fixed, k, x, z, k === 'hedge' ? 0 : R() * 6, .85 + R() * .5) };
    if (away || flat) continue; if (one && !st) taken.push([9.5, -1.5], [9.5, -3], [9.5, -4.5]);
    for (let i = 0; i < 46 * more; i++) { const x = X(E0 - 5 + R() * (18.5 - E0)), z = i % 2 ? -1.4 - R() * 3.8 : TY + 1.5 + R() * 3.6; out(x, z, i) } for (let i = 0; i < 34; i++) out(X(E0 - 1.5 - R() * 4.5), -3 + R() * 24, i);
    if (e === 'nap') for (const [x, z] of [[X(8.5), -2], [X(E0 - 2.6), 3.2]]) { prop(fixed, 'mill', x, z, vert ? PI : -PI / 2, 1.05); mills.push([x, z]) }
  }
  fixed.end(); bakeShadows(fixed, still);
}

/* the open field of Crossroads: ground, sky, a line of trees at the far edge, and small things in the grass between the lines */
function buildField(era) {
  const q = field(), S = SCEN[era], R = rng(77), Y = D.ROADS, gap = Y[1] - Y[0], put = (k, x, z, s, tint) => prop(fixed, k, x, z, k === 'hedge' ? 0 : R() * 6, s, tint), mat = groundMat(); OZ = -(q.back - 1); GH = q.y1 + 6 + OZ; mat.map = paintField(era);
  const add = (geo, mat, rec, order) => { const m = new T.Mesh(geo, mat); m.receiveShadow = rec; m.renderOrder = order; scene.add(m); land.push(m) }, snow = D.GRD === 'ice' || D.GRD === 'snow';
  { const g = new T.PlaneGeometry(GW, GH); g.rotateX(-PI / 2); g.translate(TX / 2, 0, GH / 2 - OZ); add(g, mat, true, 1) }
  { const g = new T.PlaneGeometry(130, 60); g.rotateX(-PI / 2); g.translate(TX / 2, -.04, q.back + 30); add(g, new T.MeshLambertMaterial({ color: snow ? '#dfe8e6' : shade(THEME[era].g[1], -.06) }), false, 2) }
  { const w = 72, h = 26, g = new T.PlaneGeometry(w, h); g.translate(TX / 2, q.hill + h * .06, q.back - .5); const m = new T.MeshBasicMaterial({ map: paintSky(era, w, h), toneMapped: false }); add(g, m, false, 0) }
  const taken = [], clear = (x, y, r) => taken.every(p => hyp(p[0] - x, (p[1] - y) * 1.4) > r) && taken.push([x, y]), l = S.far.filter(k => k !== 'crates' && k !== 'drums');
  for (let i = 0; i < 110; i++) { const x = D.X0 - 6 + R() * (D.X1 - D.X0 + 12), z = q.back + .1 + R() * 1.1, k = l[i % l.length]; if (clear(x, z, k === 'hedge' ? 1.5 : .95)) put(k, x, z, (.62 + R() * .4) * .9) }
  /* to the left and to the right of the field, where a wide screen shows more */
  for (let i = 0; i < 60; i++) { const s = i % 2, x = s ? D.X1 + 2 + R() * 9 : D.X0 - 2 - R() * 9, z = q.back + 1.5 + R() * (q.y1 - q.back), k = S.far[i % S.far.length]; if (clear(x, z, 1.6)) put(k, x, z, .7 + R() * .4) }
  const off = y => { let b = 9; for (const l of Y) b = Math.min(b, Math.abs(y - l)); return b };
  for (let i = 0; i < 90; i++) { const x = D.X0 + 3 + R() * (D.X1 - D.X0 - 6), z = Y[0] - .8 + R() * (Y[5] - Y[0] + 2.2), k = S.near[i % S.near.length]; if (off(z) > gap * .3 && clear(x, z, 2.15)) put(k, x, z, (k === 'column' || k === 'hay' ? .58 : .7) + R() * .3, k === 'flower' ? [[1, .75, .3], [1, .55, .65], [1, 1, 1]][i % 3] : undefined) }
  const tc = new T.Color(S.tuft); for (let i = 0; i < 520; i++) { const x = D.X0 - 4 + R() * (D.X1 - D.X0 + 8), z = q.back + 1 + R() * (q.y1 - q.back + 1), v = .8 + R() * .5; if (off(z) > .4) put('tuft', x, z, .55 + R() * .6, [tc.r * v, tc.g * v, tc.b * v]) }
  if (era === 'nap') { const x = 24.5, z = q.back + .8; prop(fixed, 'mill', x, z, -PI / 2, .8); mills.push([x, z, .8]) }
  fixed.end(); bakeShadows(fixed, still);
}

/* ================= the open map of Conquest ================= */
/* one big ground in the style of your own age: roads between the bases, a paved yard and building places at each base, lakes, hills and woods. M2 holds its scenery */
const lakes = () => D.TERR.filter(t => t.kind === 'lake');
const lakeMat = waterMat('0.', '1.-smoothstep(.2,.95,le)', '.93*le/.88', () => 'float le=length(vLe-.5)*2.;');
const rivMat = waterMat('1.', '1.-smoothstep(.05,.95,le)', '.93*le/.88', () => 'float le=vLe.x;'); /* vLe.x: 1 at the shore, 0 where it is deep */
const M2 = {
  hill: () => { const b = new Build(); blob(b, 0, 0, 0, 1, '#ffffff', 3, .62); blob(b, .42, 0, .3, .62, '#f4f1ea', 5, .55); blob(b, -.45, 0, .22, .6, '#ece8de', 8, .5); blob(b, .1, 0, -.5, .55, '#f7f5ef', 9, .6); return b.done(.6) },
  crag: () => { const b = new Build(); for (const [x, z, r, s, c] of [[0, 0, .72, 1.2, '#a09888'], [.55, .3, .45, 1, '#8f8778'], [-.5, .35, .42, .9, '#aba392'], [.2, -.52, .46, 1.05, '#978f80'], [-.45, -.4, .36, .8, '#8a8273']]) blob(b, x, r * .3, z, r, c, (x * 7 + z * 13 + 20) | 0, s); return b.done(.8) },
  reeds: () => { const b = new Build(); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .05 + i * .025, h = .45 + (i % 3) * .14; b.cyl(cos(a) * r, h / 2, sin(a) * r, .008, .014, h, '#7f9150', { seg: 4 }); if (i % 2) b.cyl(cos(a) * r, h + .04, sin(a) * r, .026, .026, .13, '#6d4a2c', { seg: 5 }) } return b.done(.2) }
};
const prop2 = (st, k, x, z, ry, s, tint = [1, 1, 1], sy = s) => st.put('s2_' + k, model('s2_' + k, M2[k]), 'p', at(null, x, 0, z, ry, 0, 0, s, sy, s), ...tint);
function* paintOpen(era) {
  const small = Math.max(cvs.width, cvs.height) < 1500, s = small ? 15 : 20, c = document.createElement('canvas'); c.width = GW * s; c.height = GH * s; const g = c.getContext('2d'); g.scale(s, s); g.translate(OX, OZ);
  const t = THEME[era], R = rng(23), WX = D.WX, WY = D.WY, g0 = shade(t.g[0], -.03), dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() };
  /* many dots of one colour: poured in one go, a handful at a time */
  let dn = 0; const pour = c => { if (dn) { g.fillStyle = c; g.fill() } dn = 0 }, drop = (x, y, r, c) => { if (!dn) g.beginPath(); g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); if (++dn > 23) pour(c) };
  g.fillStyle = shade(t.g[1], -.1); g.fillRect(-OX, -OZ, GW, GH); g.fillStyle = g0; g.fillRect(0, 0, WX, WY); g.fillStyle = shade(g0, .045); for (let x = 0; x < WX; x += 2) for (let y = 0; y < WY; y += 2) if ((x + y) / 2 % 2) g.fillRect(x, y, 2, 2);
  /* soft patches and blades of grass: painted for a quarter of the land and laid down four times. No screen shows enough of the land to see it twice */
  { const pw = Math.ceil(GW * s / 2), ph = Math.ceil(GH * s / 2), c2 = document.createElement('canvas'), TWX = pw / s, TH = ph / s; c2.width = pw; c2.height = ph; const n = c2.getContext('2d'); n.scale(s, s);
    for (let i = 0; i < 650; i++) { const r = .5 + R() * 2.4, q = r * (.5 + R() * .4), x = R() * TWX, y = R() * TH, a = R() * 3; n.fillStyle = [t.g[1], t.spk[0], t.spk[1]][i % 3]; n.globalAlpha = .1 + R() * .09; const us = x < r ? [0, TWX] : x > TWX - r ? [0, -TWX] : [0], vs = y < r ? [0, TH] : y > TH - r ? [0, -TH] : [0]; for (const u of us) for (const v of vs) { n.beginPath(); n.ellipse(x + u, y + v, r, q, a, 0, 7); n.fill() } if (i % 100 === 99) yield }
    for (let i = 0; i < 4000; i++) { if (i % 1000 === 999) yield; n.fillStyle = t.spk[i % 2]; n.globalAlpha = .16 + R() * .2; n.fillRect(R() * TWX, R() * TH, .05 + R() * .06, .06 + R() * .1) }
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); for (const u of [0, pw]) for (const v of [0, ph]) g.drawImage(c2, u, v); g.restore() } yield;
  /* meadow under the woods and hills, wet sand round the lakes */
  for (const q of D.TERR) { const c = q.kind === 'lake' ? shade(t.bank, .1) : shade(t.g[1], q.kind === 'wood' ? -.16 : -.08); for (let i = 0; i < 26; i++) { const a = i / 26 * PI * 2; drop(q.x + cos(a) * q.r * .8, q.y + sin(a) * q.r * .8, q.r * (.36 + R() * .12), c) } pour(c) } yield;
  /* wet sand along the rivers */
  if (D.RIV) for (const [k, c] of [[.95, shade(t.g[1], -.1)], [.5, shade(t.bank, .1)], [.2, shade(t.bank, -.12)]]) { for (const a of D.RIV.arms) for (let i = 0; i < a.p.length; i++) { const [x, y, w] = a.p[i]; drop(x, y, w + .05 + k * 1.15 + R() * .2, c) } pour(c); yield }
  /* roads wander a little on their way */
  const mod = era === 'mod', roads = D.WAYS.map(D.wayPts), way = function* (grow, col, wob) {
      /* one shape a road: up along its left edge, back along its right */
      const q = rng(5), w = .56 + grow; g.fillStyle = col; for (const l of roads) { const p = []; for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], dx = b[0] - a[0], dy = b[1] - a[1], L = hyp(dx, dy) || 1; for (let u = 0; u < (i === l.length - 1 ? 1.01 : .99); u += .25) p.push([a[0] + dx * u, a[1] + dy * u, -dy / L, dx / L]) }
        g.beginPath(); for (const m of [1, -1]) { for (const [x, y, nx, ny] of p) { const r = m * (w + (q() - .5) * wob); g.lineTo(x + nx * r, y + ny * r) } p.reverse() } g.fill(); for (const e of [l[0], l[l.length - 1]]) dot(e[0], e[1], w, col) } yield };
  if (mod) { yield* way(.24, shade(t.g[1], -.14), .1); yield* way(.14, '#8d8b84', 0); yield* way(.06, t.path, 0); g.strokeStyle = '#e8d36a'; g.lineWidth = .08; g.lineCap = 'butt'; g.setLineDash([.5, .45]); for (const l of roads) { g.beginPath(); for (const q of l) g.lineTo(...q); g.stroke() } g.setLineDash([]) } else { yield* way(.18, shade(t.edge, -.12), .16); yield* way(.08, t.edge, .13); yield* way(-.03, t.path, .1) }
  const col = { bc: '#d3c298', med: '#a2967f', nap: '#c8b58b', ww: '#7b6d54', mod: '#979690' }[era];
  /* trodden earth in a yard, painted once for each size */
  const gr = {}, grit = r => { if (gr[r]) return gr[r]; const c = document.createElement('canvas'), w = r + 1.5; c.width = c.height = Math.ceil(w * 2 * s); const g = c.getContext('2d'); g.scale(s, s); g.globalAlpha = .25; const A = shade(t.path, .13), B = shade(t.path, -.13); for (let i = 0; i < 240; i++) { const a = R() * 7, d = Math.sqrt(R()) * (r + 1.1); g.fillStyle = i % 2 ? A : B; g.beginPath(); g.ellipse(w + cos(a) * d, w + sin(a) * d, .1 + R() * .3, .06 + R() * .1, R() * 3, 0, 7); g.fill() } return gr[r] = c };
  for (const [b, [x, y, q]] of D.SITES.entries()) { yield; const r = D.KIND[q].R, rim = shade(t.edge, -.06); for (let i = 0; i < 60; i++) { const a = i / 60 * PI * 2; drop(x + cos(a) * (r + .85), y + sin(a) * (r + .85), .55 + R() * .25, rim) } pour(rim); dot(x, y, r + 1.25, shade(t.path, -.04)); { const p = grit(r), w = p.width / s; g.drawImage(p, x - w / 2, y - w / 2, w, w) }
    for (let i = 0; i < D.KIND[q].slots[2]; i++) { const [px, py] = D.plotAt(b, i); g.fillStyle = shade(col, -.24); g.beginPath(); g.roundRect(px - 1.22, py - 1.22, 2.44, 2.44, .3); g.fill(); g.fillStyle = col; g.beginPath(); g.roundRect(px - 1.12, py - 1.12, 2.24, 2.24, .24); g.fill(); g.strokeStyle = shade(col, -.14); g.lineWidth = .04; for (let u = -.74; u < 1; u += .37) { g.beginPath(); g.moveTo(px - 1.12, py + u); g.lineTo(px + 1.12, py + u); g.moveTo(px + u, py - 1.12); g.lineTo(px + u, py + 1.12); g.stroke() } }
    const rr = q === 'home' || q === 'cap' ? 2.5 : 1.95; dot(x, y, rr + .12, shade(col, -.24)); dot(x, y, rr, col); g.strokeStyle = shade(col, -.15); g.lineWidth = .04; for (let u = rr - .4; u > .8; u -= .4) { g.beginPath(); g.arc(x, y, u, 0, 7); g.stroke(); for (let i = 0, n = Math.round(u * 8); i < n; i++) { const a = (i + (u * 3 | 0) % 2 * .5) / n * PI * 2; g.beginPath(); g.moveTo(x + cos(a) * u, y + sin(a) * u); g.lineTo(x + cos(a) * (u + .4), y + sin(a) * (u + .4)); g.stroke() } } }
  yield; const x = new T.CanvasTexture(c); x.colorSpace = T.SRGBColorSpace; x.anisotropy = Math.min(4, gl.capabilities.getMaxAnisotropy()); return x;
}
/* the water as one surface: squares inside the rivers, cut along the shore. It reaches a little past the edge of the map */
function* riverGeo() {
  const c = .8, x0 = -7, y0 = -6, nx = Math.ceil((D.WX + 14) / c), ny = Math.ceil((D.WY + 12) / c), P = [], U = [], I = [], at = new Map(), Z = new Float32Array((nx + 1) * (ny + 1)).fill(9);
  for (const a of D.RIV.arms) for (const [x, y, w] of a.p) { const r = w + 1.3; for (let j = Math.max(0, Math.ceil((y - y0 - r) / c)); j <= Math.min(ny, (y - y0 + r) / c); j++) for (let i = Math.max(0, Math.ceil((x - x0 - r) / c)); i <= Math.min(nx, (x - x0 + r) / c); i++) { const u = x0 + i * c - x, v = y0 + j * c - y, d = Math.sqrt(u * u + v * v) - w, k = j * (nx + 1) + i; if (d < Z[k]) Z[k] = d } } yield;
  const E = .12, vert = (key, x, y, d) => { let n = at.get(key); if (n == null) { at.set(key, n = P.length / 3); P.push(x, .02, y); U.push(clamp(1 + (d - E) / 2.3, 0, 1), 0) } return n };
  for (let j = 0; j < ny; j++) { if (j % 40 === 39) yield; for (let i = 0; i < nx; i++) { const n0 = j * (nx + 1) + i; if (Z[n0] > E && Z[n0 + 1] > E && Z[n0 + nx + 1] > E && Z[n0 + nx + 2] > E) continue; const q = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]], z = q.map(([a, b]) => Z[b * (nx + 1) + a]), l = [];
      for (let k = 0; k < 4; k++) { const [a, b] = q[k], [e, f] = q[(k + 1) % 4], d = z[k], g = z[(k + 1) % 4], ka = b * (nx + 1) + a, kb = f * (nx + 1) + e; if (d <= E) l.push(vert(ka, x0 + a * c, y0 + b * c, d)); if (d <= E !== g <= E) { const u = (E - d) / (g - d); l.push(vert((Math.min(ka, kb) + 1) * 1e6 + Math.max(ka, kb), x0 + (a + (e - a) * u) * c, y0 + (b + (f - b) * u) * c, E)) } }
      for (let k = 2; k < l.length; k++) I.push(l[0], l[k - 1], l[k]) } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('normal', new T.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(I); return g;
}
/* only the scenery on screen is sent to the graphics chip: sorted out again whenever the view has moved a little */
let culled = null;
function cull() {
  const k = [D.PAN, D.PANY, D.ZM, PAD.join()]; if (culled && culled[2] === k[2] && culled[3] === k[3] && Math.abs(culled[0] - k[0]) < 1.5 && Math.abs(culled[1] - k[1]) < 1.5) return; culled = k; const x0 = k[0] - 7 - PAD[0], x1 = k[0] + TX * k[2] + 8 + PAD[1], y0 = k[1] - 7 - PAD[2], y1 = k[1] + TY * k[2] + 7 + PAD[3];
  for (const q of fixed.b.values()) { if (!q.all) continue; const [M, C] = q.all, m = q.mesh.instanceMatrix.array, c = q.mesh.instanceColor.array; let n = 0; for (let i = 0; i < M.length / 16; i++) { const x = M[i * 16 + 12], z = M[i * 16 + 14]; if (x < x0 || x > x1 || z < y0 || z > y1) continue; m.set(M.subarray(i * 16, i * 16 + 16), n * 16); c.set(C.subarray(i * 3, i * 3 + 3), n * 3); n++ } q.n = n; q.fresh = true } fixed.end();
}
/* the clouds of Conquest: one sheet over the whole map, drawn last. A small picture (D.cldG) says how thick they are, and drifting noise gives them their shape */
let clouds = null;
function cloudNoise() {
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), I = g.createImageData(n, n), R = rng(911), Z = new Float32Array(n * n); let amp = 1, sum = 0;
  for (const k of [4, 8, 16, 32]) { const L = Array.from({ length: k * k }, R), s = n / k; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = x / s | 0, b = y / s | 0, u = x / s - a, v = y / s - b, p = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v), at = (i, j) => L[(j % k) * k + i % k]; Z[y * n + x] += amp * lerp(lerp(at(a, b), at(a + 1, b), p), lerp(at(a, b + 1), at(a + 1, b + 1), p), q) } sum += amp; amp *= .55 }
  for (let i = 0; i < n * n; i++) { I.data[i * 4] = clamp((Z[i] / sum - .22) / .56, 0, 1) * 255; I.data[i * 4 + 3] = 255 } g.putImageData(I, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = 1000; return t;
}
function cloudUp(show) {
  const f = show && D.CLD && D.cldG; if (!f) { if (clouds) clouds.visible = false; return }
  if (!clouds) {
    const m = new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { tF: { value: null }, tN: { value: cloudNoise() }, uT: uTime, uS: { value: new T.Vector2() } },
      vertexShader: 'varying vec2 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: `uniform sampler2D tF,tN;uniform float uT;uniform vec2 uS;varying vec2 w;
void main(){float a=texture2D(tN,w*.017+vec2(uT*.0022,uT*.0009)).r,b=texture2D(tN,w*.047-vec2(uT*.0031,-uT*.0018)).r,n=a*.6+b*.4;
vec2 q=w+(vec2(a,b)-.5)*3.4;vec4 f=texture2D(tF,vec2((q.x*.5+.5)/uS.x,1.-(q.y*.5+.5)/uS.y));
float c=f.r,al=smoothstep(.1,.72,c+(n-.5)*2.2*c*(1.-c));al*=mix(1.,.8+.16*n,f.g);if(al<.004)discard;
float l=smoothstep(.2,.85,n);vec3 k=mix(vec3(.55,.62,.71),vec3(.93,.955,.985),l);gl_FragColor=vec4(k,al);}` });
    const g = new T.PlaneGeometry(420, 380); g.rotateX(-PI / 2); clouds = new T.Mesh(g, m); clouds.renderOrder = 999; clouds.frustumCulled = false; scene.add(clouds);
  }
  const u = clouds.material.uniforms; clouds.visible = true; clouds.position.set(D.WX / 2, .9, D.WY / 2);
  if (!u.tF.value || u.tF.value.image !== f || clouds.w !== f.width + '|' + f.height) { u.tF.value?.dispose(); u.tF.value = new T.CanvasTexture(f); u.tF.value.generateMipmaps = false; u.tF.value.minFilter = 1006; clouds.w = f.width + '|' + f.height; clouds.n = -1 } if (clouds.n !== D.cldN) { clouds.n = D.cldN; u.tF.value.needsUpdate = true } u.uS.value.set(f.width, f.height);
}
function* buildOpen(era, { fixed, land, still }) {
  const WX = D.WX, WY = D.WY, S = SCEN[era], t = THEME[era], R = rng(91), mat = groundMat(); OX = 7; OZ = 6; GW = WX + 14; GH = WY + 12; mat.map = yield* paintOpen(era); gl.initTexture(mat.map); yield;
  const add = (geo, m, order = 1) => { const q = new T.Mesh(geo, m); q.receiveShadow = true; q.renderOrder = order; land.push(q); return q }, flatP = (w, h, x, y, z) => { const p = new T.PlaneGeometry(w, h); p.rotateX(-PI / 2); p.translate(x, y, z); return p };
  add(flatP(GW, GH, WX / 2, 0, WY / 2), mat); add(flatP(270, 240, WX / 2, -.05, WY / 2), new T.MeshLambertMaterial({ color: shade(t.g[1], -.12) }), 2);
  for (const q of lakes()) { const g = new T.CircleGeometry(1, 56), p = g.attributes.position; for (let i = 1; i < p.count; i++) { const a = Math.atan2(p.getY(i), p.getX(i)), w = q.r * (.98 + .05 * sin(a * 3 + q.x) + .03 * sin(a * 7)); p.setXY(i, cos(a) * w, sin(a) * w) } g.rotateX(-PI / 2); g.translate(q.x, .02, q.y); add(g, lakeMat, 2); for (let i = 0; i < 11; i++) { const a = i * .9 + q.x, d = q.r * 1.06; if (i % 3) prop2(fixed, 'reeds', q.x + cos(a) * d, q.y + sin(a) * d, a, .8 + R() * .5); else prop(fixed, 'rock', q.x + cos(a) * d, q.y + sin(a) * d, a, 1 + R() * .5) } }
  if (D.RIV) { add(yield* riverGeo(), rivMat, 2); for (const b of D.RIV.br) bridge2(fixed, b, era); yield;
    for (const a of D.RIV.arms) for (let i = 0; i < a.p.length; i += 2.3) for (const s of [-1, 1]) { if (R() < .45) continue; const p = a.p[i | 0], q = a.p[Math.min(a.p.length - 1, (i | 0) + 2)], L = hyp(q[0] - p[0], q[1] - p[1]) || 1, w = p[2] + .15, x = p[0] - (q[1] - p[1]) / L * s * w, y = p[1] + (q[0] - p[0]) / L * s * w; if (x < 1 || y < 1 || x > WX - 1 || y > WY - 1 || D.RIV.deep(x, y) < 0 || D.deck(x, y, -.9)) continue; if (R() < .7) prop2(fixed, 'reeds', x, y, y, .8 + R() * .5); else prop(fixed, 'rock', x, y, y, .8 + R() * .6) } }
  yield; const hc = new T.Color(shade(t.g[0], .02)), tall = S.far.filter(k => !['hedge', 'column', 'crates', 'drums', 'hay'].includes(k)); D.TERR.forEach((q, n) => { if (q.kind === 'hill') { prop2(fixed, 'hill', q.x, q.y, n, q.r * .82, [hc.r, hc.g, hc.b], q.r * .95); for (const [a, d, h] of [[.6, .1, .54], [2.6, .4, .44], [4.6, .45, .46]]) prop(fixed, tall[n % tall.length], q.x + cos(a + n) * d * q.r, q.y + sin(a + n) * d * q.r, a, .75, [1, 1, 1], h * q.r) ; prop(fixed, 'rock', q.x + q.r * .8, q.y + q.r * .4, n, 1.4) } else if (q.kind === 'rock') prop2(fixed, 'crag', q.x, q.y, n * 1.3, q.r * .95, [1, 1, 1], q.r * 1.15); else if (q.kind === 'wood') for (let i = 0; i < 6; i++) { const a = i * 1.26 + n, d = i ? q.r * .68 : 0; prop(fixed, tall[(i + n) % tall.length], q.x + cos(a) * d, q.y + sin(a) * d, a * 3, .95 + R() * .3) } });
  for (let i = 0; i < WX; i++) for (const z of [-.42, WY + .42]) if (!D.wet(.5 + i, z, .3)) prop(fixed, 'e_' + era, .5 + i, z, 0, 1); for (let i = 0; i < WY; i++) for (const x of [-.42, WX + .42]) if (!D.wet(x, .5 + i, .3)) prop(fixed, 'e_' + era, x, .5 + i, PI / 2, 1);
  yield; const near = spots(2.2), lane = spots(1.5); for (const w of D.WAYS) for (const p of D.wayPts(w)) lane.add(p[0], p[1]); const road = (x, y) => lane.hit(x, y, 1.5), free = (x, y, k = 0) => !road(x, y) && !D.wet(x, y, .5 + k) && D.SITES.every(([a, b, q]) => hyp(a - x, b - y) > D.KIND[q].R + 1.7 + k) && D.TERR.every(q => hyp(q.x - x, q.y - y) > q.r + .3 + k), clear = (x, y, r) => !near.hit(x, y, r) && near.add(x, y);
  const more = WX * WY / 16872; for (let i = 0; i < 1000 * more; i++) { if (i % 80 === 79) yield; const x = .8 + R() * (WX - 1.6), y = .8 + R() * (WY - 1.6), k = S.near[i % S.near.length]; if (free(x, y, .3) && clear(x, y, 2.1)) prop(fixed, k, x, y, R() * 6, .75 + R() * .35, k === 'flower' ? [[1, .75, .3], [1, .55, .65], [1, 1, 1]][i % 3] : [1, 1, 1]) }
  const tc = new T.Color(S.tuft); for (let i = 0; i < 4600 * more; i++) { if (i % 250 === 249) yield; const x = R() * WX, y = R() * WY, v = .8 + R() * .5; if (free(x, y)) prop(fixed, 'tuft', x, y, R() * 6, .8 + R() * .7, [tc.r * v, tc.g * v, tc.b * v]) }
  yield; for (let i = 0; i < 460 * Math.sqrt(more); i++) { const side = i % 4, x = side < 2 ? -5 + R() * (WX + 10) : side === 2 ? -1.5 - R() * 4 : WX + 1.5 + R() * 4, z = side === 0 ? -1.5 - R() * 3.6 : side === 1 ? WY + 1.5 + R() * 3.6 : R() * WY, k = S.far[i % S.far.length]; if (clear(x, z, k === 'hedge' ? 1.7 : 1.2)) prop(fixed, k, x, z, k === 'hedge' ? 0 : R() * 6, .85 + R() * .5) }
  yield; fixed.end(); for (const q of fixed.b.values()) q.all = [q.mesh.instanceMatrix.array.slice(0, q.n * 16), q.mesh.instanceColor.array.slice(0, q.n * 3)]; yield; bakeShadows(fixed, still);
}
/* points on a grid, so asking what is close by does not go through all of them. c: at least the longest distance asked for */
function spots(c) {
  const g = new Map(), k = (i, j) => (i + 50) * 4096 + j + 50;
  return { add(x, y) { const q = k(Math.floor(x / c), Math.floor(y / c)), l = g.get(q); if (l) l.push(x, y); else g.set(q, [x, y]); return true }, hit(x, y, r) { const a = Math.floor(x / c), b = Math.floor(y / c), rr = r * r; for (let i = a - 1; i < a + 2; i++) for (let j = b - 1; j < b + 2; j++) { const l = g.get(k(i, j)); if (l) for (let n = 0; n < l.length; n += 2) { const u = l[n] - x, v = l[n + 1] - y; if (u * u + v * v < rr) return true } } return false } };
}

/* ================= particles ================= */
let P = [], DEC = [], DEAD = []; const col = {}, rgb = h => col[h] || (col[h] = (c => [c.r, c.g, c.b])(new T.Color(h)));
const ball = () => model('fxb', () => { const b = new Build(); b.add(new T.IcosahedronGeometry(1, 2), '#ffffff'); return b.done(0) }), puffG = () => model('fxp', () => { const b = new Build(); blob(b, 0, 0, 0, 1, '#ffffff', 3); return b.done(0) }), bit = () => model('fxd', () => { const b = new Build(); b.box(0, 0, 0, 1.6, 1.1, 1.3, '#ffffff', { r: .001 }); return b.done(0) }), disc = () => model('fxc', () => { const g = new T.CircleGeometry(1, 40); g.rotateX(-PI / 2); return g }), sq = () => model('fxq', () => { const g = new T.PlaneGeometry(1, 1); g.rotateX(-PI / 2); return g }), softG = () => model('fxs', () => { const g = new T.PlaneGeometry(2, 2); g.rotateX(-PI / 2); return g });
const ringG = k => model('rg' + k, () => { const g = new T.RingGeometry(1 - k / 100, 1, 44); g.rotateX(-PI / 2); return g });
function ring(st, x, h, y, r, w, c, a = 1) { const k = clamp(Math.round(w / r * 50) * 2, 2, 60); st.put('rg' + k, ringG(k), 'ring', at(null, x, h, y, 0, 0, 0, r), ...rgb(c), a) }
/* smoke is see-through and piles up, which is the slowest thing to draw: the thicker it already is, the less is added */
let puffs = 0;
function push(p) { if (p.k === 'puff') { if (puffs > 60 && rnd() < (puffs - 60) / 110) return; puffs++ } p.m = p.t; P.push(p); if (P.length > 900) P.splice(0, P.length - 900) }
const j = k => (rnd() - .5) * k;
const smoke = (x, h, y, r, c, o = {}) => push({ k: 'puff', x, h, y, vx: j(.5), vh: .35 + rnd() * .3, vy: j(.5), r, g: .5, t: .8 + rnd() * .5, c: rgb(c), a: .5, q: rnd() * 6, ...o });
const fire = (x, h, y, r, o = {}) => push({ k: 'fire', x, h, y, vx: j(1.2), vh: .8 + rnd(), vy: j(1.2), r, t: .28 + rnd() * .22, ...o });
const deb = (x, h, y, r, c, v = 1) => push({ k: 'deb', x, h, y, vx: j(5 * v), vh: 2.5 + rnd() * 3.5 * v, vy: j(5 * v), r, t: .9 + rnd() * .5, c: rgb(c), q: rnd() * 6, s: j(18) });
const dust = (x, y, r, c = '#d6c8a6') => { for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28 + rnd(); smoke(x + cos(a) * r * .7, .12, y + sin(a) * r * .7, .12 + r * .12, c, { vx: cos(a) * .8, vy: sin(a) * .8, vh: .25, a: .42 }) } };
const mark = (x, y, r, t, c, a = .6) => { DEC.push({ x, y, r, t, m: t, c: rgb(c), a }); if (DEC.length > 90) DEC.shift() };
function boom(x, y, r, v, h = 0) {
  if (v === 'flame') return;
  if (v === 'sweep') { push({ k: 'ring', x, h: .1, y, r: r * 1.3, t: .3, c: [1, .95, .8], w: .2 }); dust(x, y, r); imp(x, .9, y, .7, '#ffffff', .16); spk(x, .8, y, 6, 7, '#fff0c0'); return }
  if (v === 'plague') { dust(x, y, r); for (let i = 0; i < 26; i++) { const a = rnd() * 7, d = rnd() * r; smoke(x + cos(a) * d, .3 + rnd() * .5, y + sin(a) * d, .22 + rnd() * .22, '#86d455', { vh: .1, t: 2 + rnd() * 1.5, g: .15, a: .42 }) } return }
  if (v === 'arrows' || v === 'jav') { dust(x, y, r); for (let i = 0; i < 12; i++) { const a = rnd() * 7, d = Math.sqrt(rnd()) * r; DEC.push({ k: 'arrow', x: x + cos(a) * d, y: y + sin(a) * d, q: rnd() * 6, t: 4 + rnd() * 2, m: 6 }) } return }
  if (v === 'thunder') { push({ k: 'flash', x, h: .4, y, r: r * .8, t: .16 }); push({ k: 'ring', x, h: .08, y, r: r * 1.15, t: .4, c: [.7, .86, 1], w: .2 }); spk(x, .4, y, 14, 8, '#bfe0ff'); dust(x, y, r); mark(x, y, r * .6, 7, '#1c1712', .5); shake = Math.max(shake, .12); return }
  if (v === 'glory') { push({ k: 'ring', x, h: .1, y, r, t: .4, c: [1, .72, .3], w: .2 }); spk(x, .6, y, 8, 6, '#ffcf7a'); imp(x, .7, y, .8, '#ffe0a0', .2); for (let i = 0; i < 5; i++) push({ k: 'spark', x: x + j(.5), h: .3, y: y + j(.5), vx: 0, vh: 3 + rnd() * 2, vy: 0, r: .06, t: .6, c: [1, .8, .4] }); return }
  if (v === 'stone') { dust(x, y, r * 1.3); for (let i = 0; i < 8; i++) deb(x, .2, y, .06 + rnd() * .06, i % 2 ? '#8a847a' : '#a39c8c', .7); mark(x, y, r * .7, 6, '#6b5538', .5); shake = Math.max(shake, .04 * r); return }
  push({ k: 'flash', x, h: h + .3, y, r: r * .55, t: .1 }); push({ k: 'ring', x, h: h + .06, y, r: r * 1.25, t: .32, c: rgb('#ffe9b8'), w: .2 });
  const n = Math.min(16, 5 + r * 6); for (let i = 0; i < n; i++) { const a = rnd() * 7, d = rnd() * r * .55; fire(x + cos(a) * d, h + .15 + rnd() * .3, y + sin(a) * d, .13 + r * .17 * rnd() + .06, { vx: cos(a) * 1.6 * r, vy: sin(a) * 1.6 * r, vh: 1 + rnd() * 2.2 * Math.min(1.4, r), t: .3 + rnd() * .3 }) }
  for (let i = 0; i < n * .8; i++) { const a = rnd() * 7, d = rnd() * r * .6; smoke(x + cos(a) * d, h + .3 + rnd() * .3, y + sin(a) * d, .16 + r * .13, i % 3 ? '#6f6a63' : '#8f8a82', { vh: .8 + rnd() * .8, t: 1 + rnd() * .7, a: .55 }) }
  if (!h) { for (let i = 0; i < 4 + r * 4; i++) deb(x, .2, y, .04 + rnd() * .05, i % 2 ? '#3a332b' : '#7a6748'); mark(x, y, Math.max(.4, r * .72), 8, '#1c1712', .5) } shake = Math.max(shake, Math.min(.16, .06 * r));
}
/* attack effects: whose blow it was shows in the tint (blue yours, red theirs) */
const OWN = ['#cfe6ff', '#ffd0c4', '#cdf5d2', '#e6d4ff', '#f4ecd8'], SHOTC = ['#a5d3ff', '#ffa28c', '#a4ebb0', '#cfabff', '#efe2b8'];
const flat = p => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Array(p.length / 3 * 2).fill(0), 2)); return g };
const crescent = () => model('slash', () => { const p = [], n = 16, A = 1.1, o = q => { const a = lerp(-A, A, q), r = 1 - .4 * sin(q * PI); return [[cos(a), 0, sin(a)], [cos(a) * r, 0, sin(a) * r]] }; for (let i = 0; i < n; i++) { const [a, b] = o(i / n), [c, d] = o((i + 1) / n); p.push(...a, ...b, ...c, ...b, ...d, ...c) } return flat(p) });
const starG = () => model('imp', () => { const p = [], n = 6; for (let i = 0; i < n * 2; i++) { const a = i / n * PI, b = (i + 1) / n * PI, r0 = i % 2 ? .34 : i % 4 ? .8 : 1, r1 = i % 2 ? (i + 1) % 4 ? .8 : 1 : .34; p.push(0, 0, 0, cos(a) * r0, sin(a) * r0, 0, cos(b) * r1, sin(b) * r1, 0) } return flat(p) });
const tail = () => model('tail', () => { const b = new Build(); b.add(new T.CylinderGeometry(1, .02, 1, 6), '#ffffff', -.5, 0, 0, { rz: -PI / 2 }); return b.done(0) });
const bbM = new T.Matrix4(), bbS = new T.Vector3(), bbQ = new T.Quaternion(), bbZ = new T.Vector3(0, 0, 1);
/* a flat shape turned to the camera and pulled towards it, so the body it hits does not hide it */
function facing(x, h, y, r, roll) { v3.set(0, 0, 1).applyQuaternion(cam.quaternion); return bbM.compose(v3.multiplyScalar(.9).add(bbS.set(x, h, y)), bbQ.setFromAxisAngle(bbZ, roll).premultiply(cam.quaternion), bbS.set(r, r, r)) }
const imp = (x, h, y, r, c, t = .13) => push({ k: 'imp', x, h, y, r, c: rgb(c), q: rnd() * 3, t });
const spk = (x, h, y, n, v, c, r = .05) => { for (let i = 0; i < n; i++) push({ k: 'spark', x, h, y, vx: j(v), vh: 1 + rnd() * v * .45, vy: j(v), r, t: .2 + rnd() * .12, c: rgb(c) }) };
const hard = e => e && (e.k === 'b' || e.tower || e.veh);
const airAt = e => e && e.air ? topH(e) - .5 : 0, midH = e => e.air ? topH(e) - .5 : topH(e) * (e.k === 'b' ? .45 : .55);
const EXPL = { tshell: .45, cball: .5, mshell: .6, rocket: .7, arocket: .6, missile: .6, bm: .8, bomb: .6, stone: .55, plasma: .75 };
/* a shot arriving */
function arrive(p) {
  const t = byId.get(p.tid), a = Math.atan2(p.ty - p.y, p.tx - p.x), rr = t ? Math.min(t.r, 1.2) * .7 : 0, x = p.tx - cos(a) * rr, y = p.ty - sin(a) * rr, h = t ? midH(t) : .3;
  if (EXPL[p.pk]) { if (!p.sp) boom(x, y, EXPL[p.pk] * (p.tw ? .8 : 1), p.pk === 'stone' ? 'stone' : '', airAt(t)); return }
  const by = byId.get(p.aid); if (t && t.air && by && !by.tower && CARD(by.f, by.c).L.b === 'flak') { const X = x + j(.7), Y = y + j(.7); imp(X, h, Y, .5, '#ffd27a'); for (let i = 0; i < 5; i++) smoke(X + j(.3), h + j(.3), Y + j(.3), .15, '#3d3c3a', { t: .9, vh: .1, a: .7 }); return }
  if (p.pk === 'laser') { const c = p.s ? '#ff8a72' : '#8fdcff'; imp(x, h, y, p.tw ? .55 : .34, c, .11); spk(x, h, y, p.tw ? 5 : 3, 4, c, .045); if (hard(t) && rnd() < .4) smoke(x, h, y, .07, '#5d6166', { t: .4 }); return }
  if (p.pk === 'bullet') { imp(x, h, y, .24, '#ffe08a', .08); spk(x, h, y, 2, 4, '#ffd880', .04); if (hard(t) && rnd() < .4) smoke(x, h, y, .07, '#cfc8ba', { t: .4 }); return }
  if (p.pk === 'ball') { imp(x, h, y, .4, '#ffe9b0', .12); spk(x, h, y, 4, 5, '#ffd880'); smoke(x, h, y, .1, '#d8d0c0', { t: .5 }); return }
  imp(x, h, y, p.pk === 'bolt' ? .55 : .36, '#ffffff'); spk(x, h, y, 3, 4, '#fff1c8', .04); push({ k: 'stick', pk: p.pk, x, h, y, q: -a, s: p.tw ? 1.5 : 1.3, t: .55, id: p.tid, ox: t ? x - t.x : 0, oy: t ? y - t.y : 0 });
}
/* a blow landing in hand to hand fighting */
function melee(o) {
  const a = byId.get(o.aid), t = byId.get(o.tid), an = a ? Math.atan2(o.y - a.y, o.x - a.x) : 0, rr = t ? Math.min(t.r, 1.4) * .75 : .2, x = o.x - cos(an) * rr, y = o.y - sin(an) * rr, h = t ? Math.min(topH(t) * .55, 1.3) : .8, big = o.dmg >= 130, c = a && !a.tower && CARD(a.f, a.c).L;
  imp(x, h, y, big ? .72 : .48, hard(t) ? '#ffd98a' : '#ffffff', big ? .17 : .13); spk(x, h, y, big ? 7 : 4, big ? 7 : 5, '#fff0c0');
  if (c && c.v === 'ram') { dust(x, y, .9, '#cbbd9c'); for (let i = 0; i < 6; i++) deb(x, h, y, .06 + rnd() * .05, '#a39c8c', .8); shake = Math.max(shake, .06) } else if (hard(t)) for (let i = 0; i < 3; i++) deb(x, h, y, .035 + rnd() * .025, t.veh ? '#55584e' : '#a39c8c', .5);
}
const FXR = { bullet: .22, ball: .32, cball: .62, tshell: .62, mshell: .5 };
function fx(o) {
  switch (o.k) {
    case 'boom': boom(o.x, o.y, o.r, o.v); break; case 'land': arrive(o.p); break;
    case 'hit': melee(o); break;
    case 'puff': dust(o.x, o.y, o.r, '#8a8a92'); break;
    case 'sweep': { const h = floor(o.x, o.y), c = rgb(OWN[o.own]); push({ k: 'slash', x: o.x, h: h + .75, y: o.y, q: -o.a, r: o.r, d: -1, c, t: .3 }); push({ k: 'slash', x: o.x, h: h + .7, y: o.y, q: -o.a, r: o.r * .72, d: -1, c: [1, 1, .92], t: .24 }); for (let i = -3; i < 4; i++) { const a = o.a + i * .38; smoke(o.x + cos(a) * o.r * .85, h + .1, o.y + sin(a) * o.r * .85, .16, '#d6c8a6', { vx: cos(a + 1.2), vy: sin(a + 1.2), vh: .2, a: .4 }) } break }
    case 'warp': { const c = rgb(o.c), h = floor(o.x, o.y); for (const q of [.5, 1.1]) push({ k: 'ring', x: o.x, h: h + .06, y: o.y, r: o.r + q, t: .55, c, w: .14 }); for (let i = 0; i < 14; i++) { const a = rnd() * 7, r = o.r * (.4 + rnd()), u = rnd(); push({ k: 'spark', x: o.x + cos(a) * r, h: h + (o.d > 0 ? .1 : 1.8), y: o.y + sin(a) * r, vx: 0, vh: (o.d > 0 ? 1 : -.6) * (2 + u * 3), vy: 0, r: .07, t: .35 + u * .35, c }) } break }
    /* a beam from the gun that fires it, lightning along its places, a shield or a pulse that bursts */
    case 'beam': { const a = byId.get(o.aid), m = a ? muzzle(a) : { h: .8, d: .5 }, q = Math.atan2(o.y2 - o.y, o.x2 - o.x), x = o.x + cos(q) * m.d, y = o.y + sin(q) * m.d, h = floor(o.x, o.y), H = o.air ? 2.2 : .75 + floor(o.x2, o.y2); push({ k: 'lin', x, h: h + m.h, y, a: [x, h + m.h, y], b: [o.x2, H, o.y2], r: o.w, t: o.t, c: o.hot > .6 ? [1, .8, .4] : o.own ? [1, .42, .3] : [.45, .8, 1] }); if (o.w > .1) { push({ k: 'flash', x, h: h + m.h, y, r: .35, t: .1 }); for (let i = 1; i < 9; i++) if (rnd() < .7) push({ k: 'spark', x: lerp(x, o.x2, i / 9), h: h + m.h, y: lerp(y, o.y2, i / 9), vx: j(1), vh: .6, vy: j(1), r: .045, t: .35, c: [.7, .92, 1] }) } else imp(o.x2, H, o.y2, .2 + (o.hot || 0) * .3, o.hot > .6 ? '#ffd98a' : '#bff0ff', .1); break }
    case 'arc': { const a = byId.get(o.aid), p = o.p.map(([x, y, h], i) => [x, floor(x, y) + (i || !a ? -(h || -.6) * 1.35 : muzzle(a).h), y]); push({ k: 'zig', x: p[0][0], h: 1, y: p[0][2], p, r: .032, t: o.t || .22, c: rgb(o.c) }); for (let i = 1; i < p.length; i++) spk(p[i][0], p[i][1], p[i][2], 3, 4, o.c, .045); break }
    case 'pop': { const h = floor(o.x, o.y), c = rgb(o.c); push({ k: 'bub', x: o.x, h: o.big ? h : h + .8, y: o.y, r: o.r, t: o.big ? .45 : .26, c }); push({ k: 'ring', x: o.x, h: .08, y: o.y, r: o.r * 1.1, t: .4, c, w: .16 }); spk(o.x, h + .8, o.y, o.big ? 14 : 6, o.big ? 7 : 4, o.c); break }
    case 'ring': push({ k: 'ring', x: o.x, h: .08, y: o.y, r: o.r, t: .6, c: rgb(o.c), w: .1 }); break;
    case 'drop': push({ k: 'ring', x: o.x, h: .07, y: o.y, r: o.r + .5, t: .42, c: [1, 1, 1], w: .1 }); dust(o.x, o.y, o.r); break;
    case 'flash': { const a = byId.get(o.aid), m = a ? muzzle(a) : { h: .8, d: .6 }, x = a ? a.x + cos(o.a) * m.d : o.x, y = a ? a.y + sin(o.a) * m.d : o.y, r = FXR[o.pk] || .45; if (o.pk === 'laser' || o.pk === 'plasma') { const c = a && a.s ? '#ff8a72' : '#9fe3ff', z = o.pk === 'plasma' ? .6 : a && a.tower ? .5 : .26; imp(x, m.h + floor(o.x, o.y), y, z, c, .09); break } push({ k: 'muz', x, h: m.h, y, q: -o.a, r, t: o.pk === 'bullet' ? .07 : .11 }); if (o.pk === 'ball' || o.pk === 'cball') for (let i = 0; i < (o.pk === 'cball' ? 7 : 3); i++) smoke(x, m.h, y, o.pk === 'cball' ? .19 : .12, '#f0efe9', { vx: cos(o.a) * 1.3 + j(.6), vy: sin(o.a) * 1.3 + j(.6), vh: .3, t: 1.1, a: .5 }); else if (o.pk !== 'bullet') for (let i = 0; i < 3; i++) smoke(x, m.h, y, .1, '#cfcbc2', { vx: cos(o.a) + j(.6), vy: sin(o.a) + j(.6), t: .6 }) }
  }
}
/* each burst scorches the target; the jet itself streams for as long as the thrower keeps firing */
function flame(a, t) { for (let i = 0; i < 4; i++) fire(t.x + j(t.r * 1.6), .25 + rnd() * .5, t.y + j(t.r * 1.6), .16 + rnd() * .14, { vx: j(.8), vy: j(.8), t: .4 + rnd() * .2 }); if (rnd() < .5) smoke(t.x + j(.5), .9, t.y + j(.5), .17, '#5f5a55'); if (rnd() < .2) mark(t.x, t.y, .6, 5, '#1c1712', .5) }
function jet(e, t, dt) {
  const an = Math.atan2(t.y - e.y, t.x - e.x), m = muzzle(e), sx = e.x + cos(an) * m.d, sy = e.y + sin(an) * m.d, d = Math.max(.5, hyp(t.x - sx, t.y - sy) - t.r * .4), life = .34;
  for (let n = dt * 110 + rnd(); n > 1; n--) { const q = rnd() * dt / life, w = an + j(.22), v = d / life * (.85 + rnd() * .25); push({ k: 'jet', x: sx + cos(w) * d * q, h: m.h, y: sy + sin(w) * d * q, vx: cos(w) * v, vh: (.45 - m.h) / life, vy: sin(w) * v, r: .3 + rnd() * .1, t: life }) }
}
function intercept(d, p) { const h0 = 1.1, h1 = p.h == null ? 4 : Math.max(1.2, p.h); for (let k = 0; k <= 16; k++) { const q = k / 16; smoke(lerp(d.x, p.x, q), lerp(h0, h1, q) + sin(q * PI) * .8, lerp(d.y, p.y, q), .07, '#eeeeee', { t: .5 + q * .7, vh: .05, vx: 0, vy: 0, g: .25 }) } push({ k: 'flash', x: p.x, h: h1, y: p.y, r: 1, t: .18 }); for (let i = 0; i < 12; i++) fire(p.x + j(.7), h1 + j(.7), p.y + j(.7), .18, { vh: j(2) }); for (let i = 0; i < 7; i++) smoke(p.x + j(.5), h1, p.y + j(.5), .25, '#8a8680', { t: 1.3 }) }
function tick(dt) {
  if (!dt) return; shake *= Math.pow(.002, dt);
  for (const p of P) { p.t -= dt; p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt; p.h += (p.vh || 0) * dt; if (p.k === 'deb') { p.vh -= 12 * dt; p.q += (p.s || 0) * dt; if (p.h < p.r) { p.h = p.r; p.vh *= -.3; p.vx *= .5; p.vy *= .5; p.s *= .5 } } else if (p.k === 'puff') { p.r += p.g * dt; const f = Math.pow(.25, dt); p.vx *= f; p.vy *= f; p.vh *= Math.pow(.6, dt) } else if (p.k === 'spark') p.vh -= 6 * dt; else if (p.k === 'snow' && p.h < .03) p.t = 0 }
  P = P.filter(p => p.t > 0); puffs = 0; for (const p of P) if (p.k === 'puff') puffs++; for (const d of DEC) d.t -= dt; DEC = DEC.filter(d => d.t > 0); for (const d of DEAD) d.t -= dt; DEAD = DEAD.filter(d => d.t > 0);
}
function drawFx(st) {
  for (const p of P) {
    const q = clamp(p.t / p.m, 0, 1);
    switch (p.k) {
      case 'puff': st.put('fxp', puffG(), 'puff', at(null, p.x, p.h, p.y, p.q, 0, 0, p.r), ...p.c, Math.min(1, q * 1.6) * p.a); break;
      case 'fire': { const c = q > .66 ? [1, .93, .55] : q > .33 ? [1, .62, .16] : [.86, .27, .07]; st.put('fxb', ball(), 'glow', at(null, p.x, p.h, p.y, 0, 0, 0, p.r * (.35 + .75 * q)), ...c, .92); break }
      case 'jet': { const g = 1 - q, c = g < .22 ? [1, .9, .5] : g < .6 ? [1, .58, .12] : [.92, .3, .06]; st.put('fxb', ball(), 'glow', at(null, p.x, p.h, p.y, 0, 0, 0, p.r * (.22 + g * .85)), ...c, .88 - g * .35); break }
      case 'lin': next.seg(st, null, p.a, p.b, p.r * 1.5 * (.4 + .6 * q), p.c, .5 * q); next.seg(st, null, p.a, p.b, p.r * .55 * (.3 + .7 * q), [.95, .99, 1], Math.min(1, q * 1.6)); break;
      case 'zig': next.zig(st, p.p, p.r, p.c, Math.min(1, q * 1.8)); break;
      case 'bub': { const r = p.r * (1.12 - q * .3); st.put('fxb', ball(), 'bub', at(null, p.x, p.h, p.y, 0, 0, 0, r), ...p.c, q * 1.6); break }
      case 'flash': st.put('fxb', ball(), 'glow', at(null, p.x, p.h, p.y, 0, 0, 0, p.r * (1.25 - q * .5)), 1, .93, .66, q * .6); break;
      case 'spark': st.put('fxb', ball(), 'glow', at(null, p.x, p.h, p.y, 0, 0, 0, p.r * (.4 + .6 * q)), ...p.c); break;
      case 'snow': st.put('fxb', ball(), 'glow', at(null, p.x, p.h, p.y, 0, 0, 0, p.r), 1, 1, 1, .9); break;
      case 'deb': st.put('fxd', bit(), 'p', at(null, p.x, p.h, p.y, p.q, p.q, 0, p.r * Math.min(1, q * 3)), ...p.c); break;
      case 'ring': { const r = p.r * (1.1 - q * .55); st.put('rg' + 20, ringG(20), 'ring', at(null, p.x, p.h + floor(p.x, p.y), p.y, 0, 0, 0, r), ...p.c, q); break }
      case 'imp': st.put('imp', starG(), 'ring', facing(p.x, p.h, p.y, p.r * (1.15 - q * .45), p.q), ...p.c, Math.min(1, q * 2)); break;
      case 'stick': { const t = byId.get(p.id); if (t) { p.x = t.x + p.ox; p.y = t.y + p.oy } if (p.pk !== 'star' || t) st.put('sh' + p.pk, shotGeo(p.pk), 's', at(null, p.x, p.h, p.y, p.q, -.18, 0, p.s * Math.min(1, q * 4))); break }
      case 'slash': { const g = 1 - q; st.put('slash', crescent(), 'ring', at(null, p.x, p.h, p.y, p.q + p.d * (.95 - g * 1.7), 0, vert ? 0 : .12, p.r * (.9 + g * .15)), ...p.c, Math.min(1, q * 1.7) * .95); break }
      case 'stab': { const g = 1 - q; st.put('tail', tail(), 'glow', at(null, p.x + cos(p.q) * p.r * (.55 + .45 * Math.min(1, g * 2)), p.h, p.y - sin(p.q) * p.r * (.55 + .45 * Math.min(1, g * 2)), p.q, 0, 0, p.r * 1.05, .085, .15), ...p.c, Math.min(1, q * 1.9)); break }
      case 'muz': if (p.r > .22) st.put('imp', starG(), 'ring', facing(p.x + cos(p.q) * p.r, p.h, p.y - sin(p.q) * p.r, p.r * (1 + q * .6), p.x), 1, .78, .3, Math.min(1, q * 1.6)); st.put('fxb', ball(), 'glow', at(null, p.x + cos(p.q) * p.r, p.h, p.y - sin(p.q) * p.r, p.q, 0, 0, p.r * 1.5 * q, p.r * .5, p.r * .5), 1, .9, .5, .95); st.put('fxb', ball(), 'glow', at(null, p.x, p.h, p.y, 0, 0, 0, p.r * .38), 1, .93, .6); break;
    }
  }
  for (const d of DEC) { const q = clamp(d.t / d.m * 2.2, 0, 1); if (d.k === 'arrow') st.put('sharrow', shotGeo('arrow'), 's', at(null, d.x, .2 * q, d.y, d.q, -1.15, 0, 1)); else st.put('fxs', softG(), 'soft', at(null, d.x, .022, d.y, d.x, 0, 0, d.r * 1.25), ...d.c, q * d.a) }
}

/* ================= shots ================= */
const nose = (b, x, l, r, c) => b.add(new T.CylinderGeometry(.002, r, l, 9), c, x + l / 2, 0, 0, { rz: -PI / 2 });
const SHOT = {
  arrow: b => { b.tube([-.42, 0, 0], [.1, 0, 0], .016, '#7a5530'); nose(b, .1, .12, .035, '#dfe3e7'); for (const r of [0, PI / 2]) b.box(-.38, 0, 0, .13, .09, .006, '#f4efe2', { rx: r, r: .002 }) }, jav: b => { b.tube([-.6, 0, 0], [.15, 0, 0], .022, '#8a6238'); nose(b, .15, .18, .04, '#dfe3e7') }, bolt: b => { b.tube([-.35, 0, 0], [.1, 0, 0], .028, '#5a3a22'); nose(b, .1, .14, .05, '#c9ced4') },
  raven: b => { b.sph(0, 0, 0, .09, '#17141a', { sx: 1.9 }); b.sph(.17, .03, 0, .06, '#17141a', { seg: 8 }); b.add(new T.CylinderGeometry(.002, .022, .09, 5), '#3a3630', .25, .02, 0, { rz: -PI / 2 }); b.slab([[-.14, -.05], [-.34, -.08], [-.34, .08], [-.14, .05]], .015, '#17141a'); for (const s of [-1, 1]) b.slab([[.1, s * .04], [.02, s * .36], [-.12, s * .4], [-.1, s * .04]], .016, '#221d2a', 0, .04, 0, { rx: s * -.35 }) },
  star: b => { for (let i = 0; i < 4; i++) b.add(new T.CylinderGeometry(.002, .06, .2, 4), '#dfe3e8', cos(i * PI / 2) * .1, 0, sin(i * PI / 2) * .1, { rx: PI / 2 * 0, rz: -PI / 2, ry: -i * PI / 2, sy: 1 }); b.cyl(0, 0, 0, .05, .05, .03, '#33343c') }, ball: b => b.sph(0, 0, 0, .06, '#2a2a2c', { seg: 8 }), cball: b => b.sph(0, 0, 0, .15, '#2b2c30'), bomb: b => { b.sph(0, 0, 0, .1, '#26262a'); b.sph(.04, .1, 0, .04, '#ffb347', { seg: 6 }) },
  stone: b => blob(b, 0, 0, 0, .19, '#9a9488', 5), mshell: b => { b.lathe(0, 0, 0, [[.004, -.16], [.05, -.1], [.075, .04], [.004, .18]], '#3c4034', { rz: -PI / 2, seg: 10 }); b.box(-.17, 0, 0, .08, .12, .01, '#22251e'); b.box(-.17, 0, 0, .08, .01, .12, '#22251e') },
  rocket: b => { b.tube([-.3, 0, 0], [.12, 0, 0], .05, '#5c6a3c'); nose(b, .12, .16, .075, '#3f4a2a'); for (const r of [0, PI / 2]) b.box(-.26, 0, 0, .12, .2, .012, '#33382a', { rx: r, r: .003 }) }, missile: b => { b.tube([-.36, 0, 0], [.2, 0, 0], .058, '#f0efea'); nose(b, .2, .18, .058, '#c93636'); for (const r of [0, PI / 2]) { b.box(-.3, 0, 0, .13, .26, .014, '#9a9a96', { rx: r, r: .003 }); b.box(.05, 0, 0, .08, .19, .012, '#9a9a96', { rx: r, r: .003 }) } },
  bm: b => { b.tube([-.55, 0, 0], [.3, 0, 0], .12, '#f1f0ea'); nose(b, .3, .34, .12, '#c93636'); for (const r of [0, PI / 2]) b.box(-.48, 0, 0, .2, .48, .02, '#a5a49e', { rx: r, r: .004 }) }, shell: b => { b.lathe(0, 0, 0, [[.004, -.26], [.1, -.24], [.11, .05], [.004, .32]], '#4a4a44', { rz: -PI / 2 }); b.tor(-.1, 0, 0, .108, .014, PI * 2, '#c9963e', { ry: PI / 2 }) }, dbomb: b => { b.lathe(0, 0, 0, [[.004, -.3], [.12, -.2], [.16, .08], [.004, .36]], '#50564a', { rz: -PI / 2 }); for (const r of [0, PI / 2]) b.box(-.34, 0, 0, .18, .34, .02, '#383c33', { rx: r, r: .004 }) }
}; SHOT.arocket = SHOT.rocket; SHOT.orb = b => { b.sph(0, 0, 0, .17, '#4a5a5e'); b.tor(0, 0, 0, .17, .03, PI * 2, '#8fe9ff', { rx: PI / 2 }); b.tor(0, 0, 0, .17, .03, PI * 2, '#8fe9ff') };
const shotGeo = k => model('sh' + k, () => { const b = new Build(); SHOT[k](b); return b.done(0) });
const SHZ = { raven: 1.5, arrow: 1.8, jav: 1.6, bolt: 1.6, star: 1.6, stone: 1.45, missile: 1.3, rocket: 1.25, arocket: 1.15, ball: 1.5, cball: 1.25, bomb: 1.4, mshell: 1.35 }, TAIL = { raven: [1, .07], arrow: [1.5, .085], jav: [1.4, .1], bolt: [1.8, .11], star: [1, .1], ball: [1.8, .085], cball: [1.5, .19], stone: [1.4, .2], bomb: [1, .13], mshell: [1.2, .12], bullet: [1.5, .07], tshell: [2.2, .14] }, info = new WeakMap();
function drawShot(st, p, dt) {
  let q = info.get(p); if (!q) { const a = byId.get(p.aid), t = byId.get(p.tid), m = a ? muzzle(a) : { h: 1, d: .5 }; q = { h0: m.h, d: m.d, h1: t ? midH(t) : .5 }; info.set(p, q) }
  const d0 = p.d0 || 1, left = hyp(p.tx - p.x, p.ty - p.y), g = clamp(1 - left / d0, 0, 1); if (d0 - left < q.d * .8 && left > .2) return; const an = Math.atan2(p.ty - p.y, p.tx - p.x), arc = (D.ARC[p.pk] || 0) * Math.min(3.4, d0 * .4), h = lerp(q.h0, q.h1, g) + sin(PI * g) * arc, sl = Math.atan2((q.h1 - q.h0) / d0 + PI * cos(PI * g) * arc / d0, 1), s = (SHZ[p.pk] || 1) * (p.tw ? 1.35 : 1), m = at(null, p.x, h, p.y, p.pk === 'star' ? uTime.value * 26 : -an, p.pk === 'star' ? .3 : sl, 0, s);
  /* a tapering streak behind the shot in its owner's colour shows where it came from and where it is going */
  const tl = TAIL[p.pk]; if (tl) { const k = p.tw ? 1.3 : 1; st.put('tail', tail(), 'glow', at(null, p.x, h, p.y, -an, sl, 0, Math.min(tl[0] * k, Math.max(.1, d0 - left - q.d * .5)), tl[1] * k, tl[1] * k), ...rgb(SHOTC[p.s]), .8) }
  if (p.pk === 'laser' || p.pk === 'plasma') { const c = p.s ? [1, .36, .26] : [.36, .74, 1], k = (p.tw ? 1.5 : 1) * (p.pk === 'plasma' ? 1.7 : 1), l = Math.min(.42 * k, Math.max(.12, (d0 - left) * .5)); st.put('fxb', ball(), 'glow', at(null, p.x, h, p.y, -an, sl, 0, l * 1.25, .085 * k, .085 * k), ...c, .55); st.put('fxb', ball(), 'glow', at(null, p.x, h, p.y, -an, sl, 0, l, .036 * k, .036 * k), 1, 1, 1, .95); return }
  if (p.pk === 'bullet' || p.pk === 'tshell') { const b = p.pk === 'bullet', w = b ? .045 : .09; st.put('fxb', ball(), 'glow', at(null, p.x, h, p.y, -an, sl, 0, b ? .34 : .42, w, w), 1, b ? .88 : .75, b ? .42 : .38); return }
  st.put('sh' + p.pk, shotGeo(p.pk), 's', m); const back = { x: p.x - cos(an) * .4, y: p.y - sin(an) * .4, h: h - sl * .4 };
  if (p.pk === 'rocket' || p.pk === 'arocket' || p.pk === 'missile' || p.pk === 'bm') { const f = p.pk === 'bm' ? .16 : .09; st.put('fxb', ball(), 'glow', at(m, p.pk === 'bm' ? -.66 : -.42, 0, 0, 0, 0, 0, f * (1.6 + rnd()), f, f), 1, .72, .25); if (dt && rnd() < dt * 50) smoke(back.x, back.h, back.y, p.pk === 'bm' ? .12 : .07, '#e9e7e1', { vx: 0, vy: 0, vh: .1, t: .7, g: .22, a: .5 }) }
}
function drawPend(st, p) {
  const q = p.t / p.m, h = .05; st.put('fxc', disc(), 'disc', at(null, p.x, h - .01, p.y, 0, 0, 0, p.rad), 1, .24, .14, .55); ring(st, p.x, h, p.y, p.rad, .09, '#ff5a32', .95); ring(st, p.x, h + .005, p.y, Math.max(.08, p.rad * q), .07, '#ffd0b8', .9);
  if (p.src) { /* fired from a tower: arcs over the field, nose along its path */
    const ar = p.v === 'arrows' || p.v === 'jav', ms = p.v === 'missile', ky = ar ? (p.v === 'jav' ? 'jav' : 'arrow') : p.v === 'emp' ? 'orb' : p.v === 'plague' ? 'stone' : ms ? 'bm' : D.eraOf(p.s) === 'nap' ? 'cball' : 'shell';
    for (const o of D.inAir(p)) { const d = Math.hypot(o.dx, o.dy) || .001; st.put('sh' + ky, shotGeo(ky), 's', at(null, o.x, o.h, o.y, -Math.atan2(o.dy, o.dx), o.down ? -1.1 : Math.atan2(o.dh, d), 0, ar ? 1.3 : ms ? 1.45 : p.v === 'plague' ? 2.6 : 2));
      if (p.v === 'emp') { const c = p.dot ? p.dot.well ? [.75, .55, 1] : [.5, 1, .7] : [.45, .85, 1]; st.put('fxb', ball(), 'glow', at(null, o.x, o.h, o.y, 0, 0, 0, .3 + .05 * sin(uTime.value * 30)), ...c, .5); push({ k: 'spark', x: o.x, h: o.h, y: o.y, vx: 0, vh: .6, vy: 0, r: .08, t: .4, c }); continue }
      if (p.dot && !o.down) st.put('fxb', ball(), 'glow', at(null, o.x, o.h, o.y, 0, 0, 0, .11), 1, .55, .15);
      if (ms) { st.put('fxb', ball(), 'glow', at(null, o.x - o.dx / d * .5, o.h - o.dh / d * .5, o.y - o.dy / d * .5, 0, 0, 0, .16), 1, .7, .3); smoke(o.x - o.dx / d * .8, o.h - o.dh / d * .7, o.y - o.dy / d * .8, .14, '#e9e7e1', { vx: 0, vy: 0, vh: 0, t: .75, g: .35 }) } else if (p.v === 'plague') smoke(o.x, o.h, o.y, .15, '#8fae4a', { vx: 0, vy: 0, vh: -.2, t: .6, g: .3 }); else if (!ar && rnd() < .7) smoke(o.x, o.h, o.y, .09, '#cfcac0', { vx: 0, vy: 0, vh: 0, t: .35, g: .25 }) }
    return;
  }
  if (p.v === 'thunder') { /* the bolt itself: a jagged line from the sky, only at the very end */
    if (q < .2) { let a = [p.x + .8, 9, p.y]; for (let i = 1; i < 8; i++) { const e = i === 7, b = [p.x + (e ? 0 : sin(i * 5.1 + uTime.value * 25) * .5), 9 - i * 9 / 7, p.y + (e ? 0 : cos(i * 3.7 + uTime.value * 21) * .4)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), fl = Math.hypot(d[0], d[2]); for (const [w, c, o] of [[.2, [.5, .75, 1], .35], [.075, [1, 1, 1], 1]]) st.put('fxb', ball(), 'glow', at(null, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, -Math.atan2(d[2], d[0]), Math.atan2(d[1], fl), 0, l * .56, w, w), ...c, o); a = b } } return
  }
  if (q < .5) {
    const k = q / .5, L = vert ? [-.35, .1] : [.35, -.15];
    if (p.v === 'arrows' || p.v === 'jav') for (let i = 0; i < 18; i++) { const a = i * 2.4, d = Math.sqrt((i + .5) / 18) * p.rad * .95, hh = k * 9 + (i % 4) * .4 + .1; st.put('sharrow', shotGeo(p.v === 'jav' ? 'jav' : 'arrow'), 's', at(null, p.x + cos(a) * d + hh * L[0], hh, p.y + sin(a) * d + hh * L[1], -Math.atan2(-L[1], -L[0]), -1.2, 0, 1.25)) }
    else { const ms = p.v === 'missile', n = ms || p.v === 'plague' ? 1 : 3; for (let i = 0; i < n; i++) { const a = i * 2.1, d = n > 1 ? p.rad * .5 : 0, hh = k * 10 + i * .7 + .2, x = p.x + cos(a) * d + hh * L[0], y = p.y + sin(a) * d + hh * L[1], ky = p.v === 'plague' ? 'stone' : ms ? 'bm' : p.v === 'shells' ? 'shell' : 'dbomb'; st.put('sh' + ky, shotGeo(ky), 's', at(null, x, hh, y, -Math.atan2(-L[1], -L[0]), -1.2, 0, 1.3)); if (ms && rnd() < .7) smoke(x + L[0] * .8, hh + .8, y + L[1] * .8, .13, '#e9e7e1', { vx: 0, vy: 0, vh: 0, t: .6, g: .3 }) } }
  }
}
const softShaft = () => model('shaft', () => { const b = new Build(); b.cyl(0, .5, 0, .55, 1, 1, '#fff2c0', { seg: 26 }); return b.done(0) });
/* the time gate stands on the bridge and faces the road */
function gateAt(st, x, y, k, c, a) {
  /* it leans back and turns a little, so the player looks into it from every camera */
  const q = rgb(c), t = uTime.value, B = at(null, x, 1.25 * k, y, vert ? -PI / 2 : -PI / 2 + .85, 0, vert ? -.55 : -.3, 1.22 * k);
  st.put('tgate', model('tgate', () => { const b = new Build(); b.tor(0, 0, 0, 1.22, .13, PI * 2, '#efe8ff', { seg: 32 }); for (let i = 0; i < 8; i++) { const u = i / 8 * PI * 2 + PI / 8; b.box(cos(u) * 1.24, sin(u) * 1.24, 0, .26, .34, .34, '#8b7fa8', { rz: u, r: .04 }) } return b.done(0) }), 's', at(B, 0, 0, 0, 0, t * .5), q[0] * .55 + .45, q[1] * .55 + .45, q[2] * .55 + .45);
  st.put('shaft', softShaft(), 'glow', at(null, x, 0, y, 0, 0, 0, 1.5 * k, 4.2 * k, 1.5 * k), ...q, .22 * a);
  st.put('fxb', ball(), 'glow', at(B, 0, 0, 0, 0, 0, 0, 1.17, 1.17, .05), q[0], q[1], q[2], .62 * a);
  for (let i = 0; i < 3; i++) { const u = (t * .7 + i / 3) % 1, r = 1.12 * (1 - u); st.put('tgr', model('tgr', () => { const b = new Build(); b.tor(0, 0, 0, 1, .045, PI * 2, '#ffffff', { seg: 28 }); return b.done(0) }), 'glow', at(B, 0, 0, .06, 0, 0, 0, r), .5 + q[0] * .5, .5 + q[1] * .5, .5 + q[2] * .5, a * u * .9) }
}
function drawGate(st, g, dt) {
  const RF = D.RF, on = D.gateOn(g), c = D.gateCol(g), t = uTime.value, k = on ? Math.min(1, (g.t - RF.warn) * 2.5 + .1, (RF.warn + RF.open - g.t) * 2 + .05) : 0;
  ring(st, g.x, .07, g.y, on ? RF.R : RF.R * (1.15 - .15 * sin(t * 6)), .13, c, on ? .95 : .85); st.put('fxs', softG(), 'soft', at(null, g.x, .06, g.y, 0, 0, 0, RF.R * 1.15), ...rgb(c), on ? .5 : .45);
  if (on && (g.own < 0 ? g.cap : Math.abs(g.cap) < 1)) { const n = Math.round(Math.abs(g.cap) * 24), q = rgb(TEAM[g.own < 0 ? g.cap > 0 ? 0 : 1 : g.own]); for (let i = 0; i < n; i++) { const a = i / 24 * PI * 2 - PI / 2; st.put('fxb', ball(), 'glow', at(null, g.x + cos(a) * RF.R, .16, g.y + sin(a) * RF.R, 0, 0, 0, .13), ...q, 1) } }
  if (on) gateAt(st, g.x, g.y, k, c, 1);
  if (dt && rnd() < (on ? .5 : .8)) { const a = rnd() * 7, r = on ? .3 + rnd() : rnd() * RF.R; push({ k: 'spark', x: g.x + (on ? j(.3) : cos(a) * r), h: .1, y: g.y + sin(a) * r, vx: 0, vh: 2 + rnd() * 2, vy: 0, r: .06, t: .8, c: rgb(c) }) }
}
const powder = () => model('powder', () => { const b = new Build(); b.lathe(0, 0, 0, [[.004, 0], [.14, .02], [.18, .16], [.14, .32], [.004, .33]], '#5a4028', { seg: 12 }); for (const y of [.08, .25]) b.tor(0, y, 0, .16, .015, PI * 2, '#2f2f2c', { rx: PI / 2 }); return b.done(0) });
function drawZone(st, z, dt, S) {
  const q = Math.min(1, z.t / z.m * 4), h = .045;
  if (z.well) { const t = uTime.value, k = Math.min(1, z.t * 4, (z.m - z.t) * 5 + .2); st.put('fxs', softG(), 'soft', at(null, z.x, .04, z.y, 0, 0, 0, z.rad * 1.1), .16, .08, .3, .8 * k); for (let i = 0; i < 4; i++) { const u = (t * 1.3 + i / 4) % 1; ring(st, z.x, .07, z.y, Math.max(.1, z.rad * (1 - u)), .09, '#c9a5ff', u * k) }
    st.put('fxb', ball(), 's', at(null, z.x, 1.1, z.y, 0, 0, 0, .42 * k), .03, .015, .07, 1); st.put('fxb', ball(), 'bub', at(null, z.x, 1.1, z.y, 0, 0, 0, .75 * k), .75, .55, 1, 1.4); for (let i = 0; i < 16; i++) { const u = (t * .9 + i * .37) % 1, a = i * 2.4 + u * 4, d = z.rad * (1 - u); st.put('fxb', ball(), 'glow', at(null, z.x + cos(a) * d, .15 + u * .95, z.y + sin(a) * d, -a, 0, 0, .05, .05, .16), .8, .65, 1, u) } return }
  if (z.nano) { const t = uTime.value, k = Math.min(1, z.t * 2, (z.m - z.t) * 3 + .2); ring(st, z.x, h, z.y, z.rad, .07, '#8fb5a4', .8 * k); st.put('fxs', softG(), 'soft', at(null, z.x, .04, z.y, 0, 0, 0, z.rad * 1.15), .12, .16, .18, .7 * k); for (let i = 0; i < 110; i++) { const a = i * 2.4 + t * (1.4 + (i % 4) * .45) * (i % 2 ? 1 : -1), d = z.rad * Math.sqrt((i + .5) / 110), hh = .25 + (i % 7) * .16 + sin(t * 5 + i) * .12, g = i % 5 === 0; st.put(g ? 'fxb' : 'fxd', g ? ball() : bit(), g ? 'glow' : 'p', at(null, z.x + cos(a) * d, hh * k, z.y + sin(a) * d, a, t * 3 + i, 0, g ? .04 : .055), ...(g ? [.5, 1, .7] : [.2, .25, .28]), 1) } return }
  if (z.trade) { const k = Math.min(1, z.t * 2, (z.m - z.t) * 3); st.put('sc_crates', model('sc_crates', M.crates), 's', at(null, z.x, 0, z.y, .4, 0, 0, 1.2 * k)); st.put('spice', model('spice', () => { const b = new Build(); for (const [x, y, c] of [[-.42, .1, '#c0451f'], [-.3, .5, '#d9932b'], [.75, .5, '#7a8a2f']]) { b.lathe(x, 0, y, [[.004, 0], [.16, .02], [.19, .16], [.15, .28], [.004, .28]], '#c9b48a', { seg: 12 }); b.add(new T.CylinderGeometry(.004, .15, .14, 12), c, x, .34, y) } return b.done(.3) }), 's', at(null, z.x, 0, z.y, 0, 0, 0, 1.1 * k)); flag(st, S.m.p[z.s].f, at(null, z.x - .55, 1.4 * k, z.y - .2, vert ? -PI / 2 : 0, 0, 0, .7 * k)); st.put('pole', model('pole', () => { const b = new Build(); b.cyl(0, .5, 0, .025, .03, 1, '#4a3826'); return b.done(0) }), 's', at(null, z.x - .55, 0, z.y - .2, 0, 0, 0, 1, 1.45 * k, 1)); return }
  if (z.keg) { ring(st, z.x, h, z.y, z.rad, .07, '#ffaa3c', .7); st.put('powder', powder(), 's', at(null, z.x, 0, z.y, .3, 0, 0, 1.7)); st.put('fxb', ball(), 'glow', at(null, z.x + .05, .68, z.y, 0, 0, 0, .07 + .03 * sin(uTime.value * 24)), 1, .8, .35); if (dt && rnd() < .8) push({ k: 'spark', x: z.x + .05, h: .7, y: z.y, vx: j(2), vh: 1 + rnd(), vy: j(2), r: .05, t: .3, c: [1, .75, .3] }); return }
  if (z.mine) { const own = z.s === 0 || S.watch; st.put('mound', model('mound', () => { const b = new Build(); blob(b, 0, 0, 0, .4, '#7a5c3a', 3, .35); return b.done(0) }), own ? 's' : 'g1', at(null, z.x, 0, z.y), 1, 1, 1, .5); if (own) { ring(st, z.x, h, z.y, z.rad, .06, '#ffaa3c', .5); st.put('powder', powder(), 's', at(null, z.x, .1, z.y)); const lit = z.arm <= 0 && sin(uTime.value * 6) > 0; st.put('fxb', ball(), 'glow', at(null, z.x, .5, z.y, 0, 0, 0, lit ? .09 : .05), ...(lit ? [1, .35, .2] : [.5, .3, .2])) } return }
  const D2 = (c, a) => { st.put('fxs', softG(), 'soft', at(null, z.x, h, z.y, 0, 0, 0, z.rad * 1.2), ...rgb(c), a * q); ring(st, z.x, h + .01, z.y, z.rad, .06, c, .5 * q) };
  const rp = k => { const a = rnd() * 7, d = Math.sqrt(rnd()) * z.rad * k; return [z.x + cos(a) * d, z.y + sin(a) * d] };
  if (z.frost) { D2('#e9f5ff', .85); if (dt) for (let i = 0; i < 3; i++) { const [x, y] = rp(1); push({ k: 'snow', x: x + .5, h: 2.2, y: y - .3, vx: -.5, vh: -1.9, vy: .3, r: .035 + rnd() * .025, t: 1.3 }) } return }
  if (z.heal) { D2('#ffe59a', .7); st.put('shaft', softShaft(), 'glow', at(null, z.x, 0, z.y, uTime.value * .3, 0, 0, z.rad * .9, 3.4, z.rad * .9), 1, .95, .7, .13 * q); if (dt && rnd() < .6) { const [x, y] = rp(.9); push({ k: 'spark', x, h: .1, y, vx: 0, vh: 3.5, vy: 0, r: .055, t: .9, c: [1, .95, .7] }) } return }
  D2('#ff7a28', .6); if (dt) for (let i = 0; i < 2; i++) if (rnd() < .8) { const [x, y] = rp(.92); fire(x, .1, y, .12 + rnd() * .13, { vx: 0, vy: 0, vh: 1.6, t: .5 }); if (rnd() < .15) smoke(x, .8, y, .14, '#5f5a55') }
}

/* ================= units ================= */
let byId = new Map(); const vis = new WeakMap(), mem = e => { let v = vis.get(e); if (!v) { v = { yaw: null, aim: null, lit: 0, br: 0, bank: 0 }; vis.set(e, v) } return v };
const turn = (a, b, k) => { let d = b - a; d = Math.atan2(sin(d), cos(d)); return a + d * Math.min(1, k) };
const HI = { b2: 3.3, bomber: 3, ac130: 3, fighter: 2.5, dive: 2.5, kami: 2.3, heli: 2.3, hawk: 2.6, uav: 2.8, quad: 1.7, delta: 2.2, bird: 2.1, balloon: 2.3, hive: 3, wasp: 2.1 }, BIGM = { mech: 1, colossus: 1 }, MH = { bot: 1.22, hound: .95, spider: 1.0, mimic: 1.25, zero: 1.3, mech: 1.95, colossus: 2.95 }, MZ = { bot: 1.42, hound: 1.36, spider: 1.34, mimic: 1.5, zero: 1.75, mech: 1.2, colossus: 1.12 }, wading = e => !open() && e.x > RX0 && e.x < RX1 && Math.min(Math.abs(e.y - CR[0]), Math.abs(e.y - CR[1])) > D.CW - .1, SIEGE = { ram: 1, onager: 1, fieldgun: 1, bombard: 1 };
const AIRZ = { b2: 1.15, bomber: 1.1, ac130: 1.15, fighter: 1, dive: 1, kami: 1, heli: 1, hawk: 1.05, uav: .95, quad: .95, delta: 1.05, bird: 1.25, balloon: 1.05, hive: 1.1, wasp: 1.05 };
/* how big each model is drawn: soldiers are a little larger than life so they read on a phone */
const sizeOf = (e, L) => size0(e, L) * (e.zm || 1) * (e.boss ? 1.25 : D.ROADS && e.k === 't' ? (L.v ? .74 : L.cav ? .82 : .9) : 1); /* in Crossroads everybody walks alone, and the lines are close together */
function size0(e, L) { if (L.b === 'town') return 1; if (L.b) return clamp(e.r / .85, .8, 1.15); if (L.m) return MZ[L.m]; if (L.a) return AIRZ[L.a] * 1.25; if (L.cav) return L.hero ? 1.42 : 1.3; if (L.v === 'elephant') return 1.3; if (L.v === 'chariot') return 1.2; if (SIEGE[L.v]) return 1.22; if (L.pet) return 1.35; if (L.v) return L.big ? 1.3 : 1.16; return L.hero ? 1.75 : L.big ? 1.66 : 1.46 }
const BH = { rune: 1.95, keep: 2.9, wtower: 3.3, camp: 1.5, ger: 1.35, tradefort: 1.7, stakes: .9, stonewall: 1.4, scorpio: 1.2, pill: 1.1, redoubt: 1.3, martello: 1.8, flak: 1.3, atgun: 1, howitzer: 1.2, railgun: 2, mgnest: 1.1, idome: 1.5, sam: 1.6, decoy: 1.2, beam: 1.85, arc: 2.05, fab: 1.8 }, TH = { out: { bc: 3.4, med: 3.7, nap: 3.1, ww: 2.8, mod: 3, nxt: 3.2 }, hq: { bc: 4.3, med: 4.4, nap: 4, ww: 3.4, mod: 3.6, nxt: 4.4 } };
/* the towers of Crossroads are small ones, and every army brings its own, wherever it fights */
const RDZ = .52, towE = e => D.ROADS ? F[e.f].era : D.eraOf(e.s);
function topH(e) { if (e.look) return { junk: 3.5, raven: 3.7, tent: 2.7 }[e.look]; if (e.tower) { const q = homeOf(e.f, e.tower === 'hq'), z = D.ROADS ? RDZ : 1; return (q ? q.h : TH[e.tower][towE(e)]) * z } const L = CARD(e.f, e.c).L, z = sizeOf(e, L); if (L.b === 'town') return town.topOf(e, L); if (L.b) return BH[L.b] * z; if (L.m) return MH[L.m] * z - (L.m === 'colossus' && e.id > 0 && wading(e) ? .6 : 0); if (L.a) return airH(e, L) + (L.a === 'balloon' ? 2.4 : .5); if (L.v === 'ship') return 2.1 * z * (1 - .5 * (e.fold || 0)); if (e.under) return .5; if (L.pet) return .95 * z; if (L.cav) return 1.75 * z; if (L.v === 'elephant') return 2.35 * z; if (L.v === 'chariot') return 1.45 * z; if (L.v) return 1.15 * z; return (L.h === 'bearskin' || L.h === 'mitre' || L.h === 'kidaris' ? 1.45 : 1.25) * z }
function airH(e, L) { let h = HI[L.a] || 2.4; if (L.a === 'kami' || L.a === 'delta') { const t = byId.get(e.tgt); if (t && e.id > 0) h *= clamp((hyp(t.x - e.x, t.y - e.y) - t.r) / 4, .25, 1) } if (L.a === 'bird' && e.lock) { const t = byId.get(e.tgt); if (t && t.k !== 'b') h *= clamp((hyp(t.x - e.x, t.y - e.y) - t.r) / 3, .55, 1) } return h }
function muzzle(e) {
  if (e.look) return e.look === 'junk' ? { h: 1.1, d: .9 } : { h: 1.9, d: .6 };
  if (e.tower && D.ROADS && !e.big) { const q = muzzle({ ...e, big: 1 }); return { h: q.h * RDZ, d: q.d * RDZ } }
  if (e.tower) { const era = towE(e), q = homeOf(e.f, e.tower === 'hq'); if (q) return { h: (q.at ? q.at[0] : q.top) + { bc: 1, med: .8, nap: .4, ww: .5, mod: .6, nxt: .5 }[era], d: era === 'bc' || era === 'med' ? .5 : 1.05 }; return { h: ({ bc: 3, med: 3, nap: 1.8, ww: 1.65, mod: 1.9, nxt: 2.3 })[era] + (e.tower === 'hq' ? .4 : 0), d: era === 'bc' || era === 'med' ? .5 : 1.05 } } const L = CARD(e.f, e.c).L, z = sizeOf(e, L);
  if (L.b === 'town') return { h: (homeOf(e.f)?.top || 2) * .7 + .4, d: .5 }; if (L.b) return { h: ({ wtower: 2.2, keep: 2.5, martello: 1.5, redoubt: .95, sam: 1, idome: 1.1, howitzer: 1, railgun: 1.6, flak: 1.1, beam: 1.42, arc: 1.72 })[L.b] || .6, d: L.b === 'arc' ? .1 : L.b === 'beam' ? .5 : L.b === 'wtower' || L.b === 'keep' ? .5 : 1 }; if (L.a) return { h: airH(e, L) - .1, d: .6 }; if (L.m) return { bot: { h: .67 * z, d: .7 * z }, spider: { h: .85 * z, d: .45 * z }, mech: { h: 1.27 * z, d: .95 * z }, colossus: { h: 2.05 * z, d: 1.15 * z } }[L.m] || { h: .7 * z, d: .5 * z }; if (L.cav) return { h: 1.25 * z, d: .5 }; if (L.v === 'elephant') return { h: 2 * z, d: .3 }; if (L.v === 'onager') return { h: 1.8, d: .2 }; if (L.v === 'tank') return { h: .76 * z, d: 1.35 * z }; if (L.v) return { h: .85 * z, d: .9 * z }; if (L.w === 'mortar') return { h: .95, d: .6 }; return { h: .76 * z, d: .85 * z }
}
/* Works out how far through its attack a unit is, from the real attack timer: it winds up before the blow, the blow lands on the
   very tick the damage is dealt, then it recovers. Read by the models through e.an (see REST in gfx3d.js). */
const STAB = { spear: 1, gspear: 1, pike: 1, lance: 1, bayonet: 1, musketb: 1, fork: 1, rifle: 1 }, sm = q => q * q * (3 - 2 * q);
function attackPose(e, V, dt, L) {
  const A = V.an || (V.an = { p: 0, rec: 0, up: 0, aimed: e.k === 'b' ? 1 : 0, loaded: true, melee: false, since: 9, prev: 0, n: 0 }), st = e.st, hit = st.hit || 1, eng = L && (L.v === 'onager');
  if (e.atkT > A.prev + .01) { A.since = 0; A.n++; if (L && st.rng < 1.5 && !(e.thr > 0)) swipe(e, L, A) } else A.since += dt; A.prev = e.atkT > 0 ? e.atkT : 0;
  const near = e.k === 'b' ? !!e.tgt : !!e.lock, cd = near && !(e.stun > 0) ? Math.max(0, e.cdl) : 9, wind = st.sweep ? .7 : Math.min(.34, hit * .34), back = st.sweep ? .6 : Math.min(.26, hit * .26), s = A.since;
  A.p = s < .09 ? 1 : s < .09 + back ? 1 - sm((s - .09) / back) : cd < .07 ? 1 - cd / .035 : cd < wind + .07 ? -sm(1 - (cd - .07) / wind) : 0;
  A.rec = s < .3 ? (1 - s / .3) ** 2 : 0; A.up = cd < .09 && s > .2 ? 1 - cd / .09 : s < .25 ? 1 : Math.max(0, 1 - (s - .25) / Math.min(1.6, hit * .45)); if (s > 8 && cd > .09) A.up = 0;
  A.loaded = eng ? A.up <= 0 : s > Math.min(.55, hit * .45); A.melee = st.rng < 1.5; A.aimed += ((near ? 1 : 0) - A.aimed) * Math.min(1, dt * 9); if (e.k === 'b') A.aimed = 1; e.an = A;
}
function swipe(e, L, A) {
  if (e.wk) { smoke(e.x + cos(e.hd) * .7, .18, e.y + sin(e.hd) * .7, .07, '#b9a27a', { a: .5 }); return } if (L.a || SIEGE[L.v]) return; const t = byId.get(e.tgt), a = t ? Math.atan2(t.y - e.y, t.x - e.x) : e.aim || 0, z = sizeOf(e, L), c = rgb(OWN[e.s]), h = floor(e.x, e.y) + (L.cav ? 1.3 : .72) * z;
  if (L.v === 'elephant' || L.v === 'chariot') push({ k: 'slash', x: e.x, h: .6, y: e.y, q: -a, r: e.r + .8, d: A.n % 2 ? 1 : -1, c, t: .22 });
  else if (STAB[L.w]) push({ k: 'stab', x: e.x, h, y: e.y, q: -a, r: (L.w === 'pike' ? 1.45 : 1.15) * z, c, t: .16 }); else if (L.w && L.w !== 'drum' && !e.st.sweep) push({ k: 'slash', x: e.x, h, y: e.y, q: -a, r: (L.w === 'ji' ? 1.1 : .92) * z, d: L.cav || L.w === 'ji' ? A.n % 2 ? 1 : -1 : 1, c, t: .18 });
}
const wallL = new WeakMap();
/* o: ghost (placement preview), art (card picture), fall (0..1 dying) */
function unit(st, e, dt, o = {}) {
  const c = CARD(e.f, e.c), L0 = c.L, f = L0.m && !PAL[e.f] ? 'machines' : e.f, V = mem(e), art = o.art, live = !art && !o.ghost; let L = L0, tint = [1, 1, 1, 1], mat = 's';
  const lk = e.lock || SIEGE[L.v] && e.atkT > 0, face = L.a || BIGM[L.m] || L.v && !SIEGE[L.v] && L.v !== 'elephant' && L.v !== 'chariot' ? e.hd : lk ? e.aim : e.hd, w = face ?? (e.s ? PI : 0), aim = e.aim ?? (e.s ? PI : 0);
  if (live && dt && e.st) { attackPose(e, V, dt, L); if (e.st.flame && V.an.since < e.st.hit + .1 && e.lock) { const t = byId.get(e.tgt); if (t) jet(e, t, dt) } } if (V.yaw == null) { V.yaw = w; V.aim = aim } const y0 = V.yaw; V.yaw = turn(V.yaw, w, dt * 10); V.aim = turn(V.aim, lk || e.k === 'b' ? aim : w, dt * 11); const yaw = -V.yaw, am = -V.aim;
  if (c.fade && live) { V.lit += ((e.lock ? 1 : 0) - V.lit) * Math.min(1, dt * 9); const a = lerp(.42, 1, V.lit); if (a < .97) { mat = 'g1'; tint = [lerp(1.15, 1, V.lit), lerp(1.15, 1, V.lit), lerp(1.15, 1, V.lit), a] } }
  if ((c.stealth || e.hid > 0 || V.hid) && live) { if (e.hid > 0) V.hid = 1; V.lit += ((e.hid > 0 || c.stealth && !(e.seen > 0) ? 0 : 1) - V.lit) * Math.min(1, dt * 9); const a = lerp(e.s && !D.S.watch ? c.run ? .26 : .18 : .5, 1, V.lit); if (a < .97) { mat = 'g1'; tint = [1, 1, 1, a] } }
  if (o.ghost) { mat = 'g1'; tint = o.ok ? [1.1, 1.1, 1.15, .62] : [1.5, .6, .6, .4] }
  if (live) {
    const mul = (r, g, b) => { tint[0] *= r; tint[1] *= g; tint[2] *= b }; if (e.sick > 0) mul(.72, 1.12, .62); if (e.tire > 0) mul(.8, .84, .78); else if (e.slow > 0) mul(.78, .98, 1.3); if (e.stun > 0 && e.k === 't') mul(.62, .64, .74); if (e.banz) mul(1.35, .82, .76); if (e.works > 0) mul(1.12, 1.06, .8); if (e.mim) mul(.42, .44, .47); if (e.flash > 0) mul(1.8, 1.7, 1.7);
    /* a knock back when struck */
    if (e.flash > (V.fl || 0) + .02 && !(V.kick > .3)) V.kick = 1; V.fl = e.flash > 0 ? e.flash : 0; V.kick = Math.max(0, (V.kick || 0) - dt * 7);
  }
  let z = sizeOf(e, L), h = art ? 0 : footH(e) + (e.lp > 0 ? sin(PI * e.lp) * (.9 + hyp(e.lpx - e.bx, e.lpy - e.by0) * .2) : 0), py = 0; if (e.dep > 0) { const p = clamp(1 - e.dep / (e.dep0 || 1), 0, 1), k = p - 1; z *= c.para ? 1 : .5 + .5 * (1 + 2.7 * k * k * k + 1.7 * k * k); if (e.k === 'b' && !c.para) py = -(1 - p) * .9 }
  if (o.fall != null) { const q = o.fall; mat = 'g1'; const hard = L.m; tint = [tint[0] * (hard || L.v || L.a && L.a !== 'bird' || L.b ? .35 : 1), tint[1] * (hard || L.v || L.a && L.a !== 'bird' || L.b ? .35 : 1), tint[2] * (hard || L.v || L.a && L.a !== 'bird' || L.b ? .35 : 1), Math.min(1, (1 - q) * 2)] }
  const kb = live && e.k === 't' && !L.a && !L.v && !BIGM[L.m] ? (V.kick || 0) * .11 : 0, B = (y, rz = 0, rx = 0) => at(null, e.x - cos(V.yaw) * kb, h + y + py, e.y - sin(V.yaw) * kb, yaw, rz + kb * 1.4, rx, z);
  if (e.k === 'b' || L.b) { defense(st, at(null, e.x, h + py - (o.fall || 0) * 1.2, e.y, art ? .35 : 0, 0, o.fall ? j(.05) : 0, z), f, L, e, tint, mat, (art ? .5 : am) - (art ? .35 : 0)); return }
  /* bombers and dive bombers: the bomb is seen falling and bursts as the damage is dealt */
  if (live && (L.a === 'bomber' || L.a === 'dive') && e.lock && e.cdl > 0 && e.cdl < .5) { const t = byId.get(e.tgt), q = 1 - e.cdl / .5; if (t) for (let i = 0; i < (L.a === 'bomber' ? 3 : 1); i++) st.put('shdbomb', shotGeo('dbomb'), 's', at(null, lerp(e.x, t.x, q) + (i - 1) * .35 * (L.a === 'bomber'), Math.max(.15, (airH(e, L) - .4) * (1 - q * q) + i * .12), lerp(e.y, t.y, q) + (i % 2) * .3, yaw, -.4 - q, 0, L.a === 'dive' ? 1.2 : .9)) }
  if (L.a) { const H0 = art ? L.a === 'balloon' ? .72 : .45 : airH(e, L), bob = art ? 0 : sin(uTime.value * 1.8 + e.id) * .05; V.bank = lerp(V.bank, clamp(Math.atan2(sin(V.yaw - y0), cos(V.yaw - y0)) / Math.max(dt, .004) * .35, -.6, .6), Math.min(1, dt * 5)); aircraft(st, at(null, e.x, h + H0 * (1 - (o.fall || 0)) + bob, e.y, yaw + (o.fall || 0) * 2, L.a === 'heli' && !art ? -.12 : o.fall ? -.6 * o.fall : 0, V.bank + (o.fall || 0) * 1.5, z), f, L, e, tint, mat); return }
  if (c.para && e.dep > 0 && !o.ghost) { py = e.dep * 3; const q = at(null, e.x + sin(e.dep * 4 + e.id) * .1, h + py + 1.2, e.y, 0, 0, sin(e.dep * 3 + e.id) * .08); st.put('chute', model('chute', () => { const b = new Build(); b.sph(0, .75, 0, .72, '#ece6d2', { half: .5, seg: 12, sy: .75 }); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; b.tube([cos(a) * .7, .76, sin(a) * .7], [0, -.05, 0], .008, '#d8d2be'); b.box(cos(a) * .36, 1.12, sin(a) * .36, .5, .02, .05, '#c9c2a8', { ry: -a, rz: -.62 }) } return b.done(0) }), 's', q) }
  if (L.m) { const w = live && L.m === 'colossus' && wading(e); if (w) { V.sink = lerp(V.sink || 0, .6, Math.min(1, dt * 5)); if (dt && rnd() < .5) push({ k: 'snow', x: e.x + j(1.1), h: .06, y: e.y + j(.9), vx: j(.7), vh: .1, vy: j(.7), r: .06 + rnd() * .05, t: .6 }) } else if (V.sink) V.sink = Math.max(0, V.sink - dt * 2); next.draw(st, B(-(V.sink || 0) - (o.fall || 0) * (BIGM[L.m] ? .5 : 0), (BIGM[L.m] ? .35 : 1.45) * (o.fall || 0)), f, L, e, tint, mat, art ? .12 : L.m === 'spider' || BIGM[L.m] ? am - yaw : 0); return }
  if (L.pet) { pet(st, B(0, 0, (o.fall || 0) * 1.45), f, L, e, tint, mat, art); if (live && L.pet === 'pig') { dyn.put('fxs', softG(), 'soft', at(null, e.x, h + .03, e.y, 0, 0, 0, .95 + .08 * sin(uTime.value * 11 + e.id)), 1, .45, .1, .42); if (dt && rnd() < .35) smoke(e.x + j(.3), 1.15, e.y + j(.3), .1, '#4a443e', { a: .4 }); if (dt && rnd() < .3) push({ k: 'spark', x: e.x + j(.4), h: .9 + rnd() * .5, y: e.y + j(.4), vx: j(.6), vh: 1.4 + rnd(), vy: j(.6), r: .035, t: .5, c: [1, .7, .25] }) } return }
  if (L.cav) { horseman(st, B(0, o.fall ? 0 : 0, (o.fall || 0) * 1.45), f, L, pickE(e), tint, mat); return }
  if (L.v === 'chariot') { chariot(st, B(0, 0, (o.fall || 0) * 1.2), f, L, e, tint, mat); return } if (L.v === 'elephant') { elephant(st, B(0, 0, (o.fall || 0) * 1.4), f, L, e, tint, mat); return } if (SIEGE[L.v]) { siege(st, B(-(o.fall || 0) * .8), f, L, e, tint, mat); return }
  if (L.v === 'ship') { const now = D.S.m && live ? D.S.m.t : 0, g = [0, 1].map(i => e.fired ? Math.max(0, 1 - (now - e.fired[i]) / .7) : 0), side = open() || sin(V.yaw) > 0 ? 1 : -1, q = o.fall || 0; e.guns3 = side > 0 ? g : [g[1], g[0]]; e.fold = V.fold = live && !o.ghost ? lerp(V.fold || 0, underB(e), Math.min(1, dt * 4)) : 0; if (live && dt && rnd() < .3) push({ k: 'snow', x: e.x - (e.vx || 0) * 1.2 + j(.7), h: .05, y: e.y - (e.vy || 0) * 1.2 + j(.3), vx: j(.4), vh: .02, vy: -(e.vy || 0) * .5, r: .05 + rnd() * .05, t: .8 }); ship(st, at(null, e.x, h + py - q * 1.3 + (art ? .12 : 0), e.y, art ? .3 : yaw, q * .35, q * .5, z), f, L, e, tint, mat); return }
  if (L.dig && (e.under || art)) { if (!art && (!e.keg || (open() ? D.wet(e.x, e.y) && !D.deck(e.x, e.y) : Math.abs(e.x - 16) < 1.1))) { if (live && dt && e.keg && rnd() < .3) push({ k: 'snow', x: e.x + j(.4), h: .06, y: e.y + j(.4), vx: 0, vh: .1, vy: 0, r: .06, t: .5 }); return } if (live && dt && rnd() < .5) smoke(e.x + j(.3), .15, e.y + j(.3), .1, '#b9a27a', { a: .5 }); sappers(st, at(null, e.x, h + py, e.y, yaw, 0, 0, z), f, L, e, tint, mat, art); return }
  const wet = (L.boat || e.row) && live && e.k === 't' && (open() ? D.wet(e.x, e.y) && !D.deck(e.x, e.y) : e.x > RX0 && e.x < RX1 && Math.min(Math.abs(e.y - CR[0]), Math.abs(e.y - CR[1])) > D.CW - .1); if (wet) { rowboat(st, at(null, e.x, -.12 + sin(uTime.value * 3 + e.id) * .02, e.y, yaw, 0, 0, z * .92), e, tint, mat); if (dt && rnd() < .25) push({ k: 'snow', x: e.x + j(.6), h: .04, y: e.y + j(.4), vx: j(.5), vh: .05, vy: j(.3), r: .05, t: .6 }); man(st, at(null, e.x, -.1, e.y, yaw, 0, 0, z * .92), f, L, { ...pickE(e), walk: 0 }, tint, mat, { still: 1 }); return }
  if (L.v) { vehicle(st, B(-(o.fall || 0) * .7, 0, o.fall ? .12 : 0), f, L, e, tint, mat, art ? .25 : am - yaw); return }
  if (e.wk && live && e.wb >= 0 && D.S.m.cq) L = D.tooled(L0, D.S.m.cq.sites[e.wb].res);
  if (L.wall) { V.br = lerp(V.br, e.br > 0 ? 1 : 0, Math.min(1, dt * 8)); if (V.br > .5) { L = wallL.get(L0); if (!L) { L = { ...L0, wall: 2 }; wallL.set(L0, L) } } }
  if (c.star && !c.star.crew && e.id > 0 && live && (e.thr > 0 || !e.lock && (e.seen > 0 || c.star.jav))) { L = wallL.get(L0); if (!L) { L = { ...L0, w: c.star.jav ? 'jav' : 'star' }; wallL.set(L0, L) } }
  man(st, B(0, (o.fall || 0) * 1.5), f, L, e, tint, mat, { lean: L.lean && !art ? (e.lock ? .1 : .26) : V.br > .5 || e.load ? .16 : 0 });
  if (e.load && live) st.put('ld' + e.load, model('ld' + e.load, () => { const b = new Build(); LOAD[e.load](b); return b.done(.2) }), mat, at(B(0), -.2, .8, 0), ...tint);
}
/* what workers carry on their back */
const LOAD = {
  sup: b => { b.sph(0, .06, 0, .19, '#cdb27a', { seg: 9, vs: 7 }); b.sph(0, .2, .03, .11, '#bb9d62', { seg: 8, vs: 5 }); b.cyl(0, .25, .03, .05, .05, .05, '#7a5a35', { seg: 7 }) },
  timber: b => { for (const z of [-.07, .07]) { b.cyl(0, 0, z, .07, .07, .8, '#7a5230', { rx: PI / 2, seg: 8 }); } },
  iron: b => { for (const y of [0, .13]) b.box(0, y, y ? .02 : 0, .2, .11, .34, y ? '#aeb8c4' : '#8f9aa8', { r: .02 }) },
  horse: b => { b.box(0, .04, 0, .26, .34, .36, '#d9b45e', { r: .06 }); for (const z of [-.09, .09]) b.box(0, .04, z, .28, .36, .03, '#8a643c') },
  powder: b => { b.cyl(0, .06, 0, .15, .15, .36, '#8a6038', { seg: 12 }); for (const y of [-.06, .18]) b.cyl(0, y, 0, .16, .16, .04, '#33302c', { seg: 12 }) },
  oil: b => { b.cyl(0, .06, 0, .15, .15, .38, '#2f6d8a', { seg: 12 }); b.cyl(0, .26, 0, .13, .13, .03, '#22252a', { seg: 12 }) },
  rare: b => { b.box(0, 0, 0, .22, .2, .32, '#5b5f68', { r: .04 }); for (const [z, h] of [[-.08, .24], [.02, .32], [.1, .2]]) b.cyl(0, .08 + h / 2, z, .01, .05, h, '#5ce6e0', { seg: 6 }) }
};
const pickE = e => ({ walk: e.walk, an: e.an, id: e.id, lock: e.lock });
function status(st, e, S, dt) {
  const c = CARD(e.f, e.c), h = footH(e) + .035, tc = TEAM[e.s], hide = e.s && !S.watch && (e.hid > 0 || c && c.stealth && !(e.seen > 0)), r = e.r + .14, R = (q, w, col, a) => ring(st, e.x, h + .012, e.y, q, w, col, a), t = uTime.value;
  if (e.hij > 0) { R(e.r + .5 + sin(t * 9) * .06, .1, '#ff4d5e', 1); if (dt && rnd() < .5) push({ k: 'spark', x: e.x + j(e.r * 1.4), h: 1 + rnd() * 1.6, y: e.y + j(e.r * 1.4), vx: j(1.5), vh: 1, vy: j(1.5), r: .06, t: .35, c: [1, .35, .35] }) }
  if (e.dmm && e.hp > 0) dome(st, e, t);
  if (e.tower) { if (e.burn > 0 && dt && rnd() < .6) { fire(e.x + j(e.r * 1.6), .5 + rnd() * 1.8, e.y + j(e.r * 1.6), .16 + rnd() * .14, { vx: j(.4), vy: j(.4), t: .45 }); if (rnd() < .25) smoke(e.x + j(1), 2, e.y + j(1), .18, '#5f5a55') } if (e.works > 0) works(st, e, 1.2); return } if (!hide && c && (c.sig || c.hero) && e.hp > 0) R(r + .17, .06, '#f2c94c', .85); if (!hide && e.k === 't') { st.put('fxc', disc(), 'disc', at(null, e.x, h, e.y, 0, 0, 0, r), ...rgb(tc), e.air ? .35 : .6); ring(st, e.x, h + .006, e.y, r, .075, tc, e.air ? .6 : .95) } else if (e.k === 'b' && !(e.gate && D.MAP)) ring(st, e.x, h, e.y, e.r + .22, .09, tc, .85);
  if (e.burn > 0 && !(e.st && e.st.scare)) { const m = at(null, e.x, h, e.y), q = .55 + e.r * .9; blaze(st, m, .16, .3, .1 + e.r * .5, q * .8, q, e.id, .15); blaze(st, m, -.2, .12, .2 + e.r * .5, q * .62, q * .72, e.id + 3, .15); if (dt && rnd() < .2) smoke(e.x + j(.6), 1.1, e.y + j(.6), .14, '#5f5a55') }
  if (e.fury > 0) { const q = r + .1 + sin(t * 7) * .03; R(q, .06 + .03 * e.fury, '#ffb347', 1); if (dt && rnd() < .12 * e.fury) push({ k: 'spark', x: e.x + j(.4), h: .5 + rnd() * .8, y: e.y + j(.4), vx: 0, vh: 1.4, vy: 0, r: .045, t: .4, c: [1, .66, .22] }) }
  if (e.works > 0) works(st, e, .8); if (e.k !== 't') return; const top = topH(e) + footH(e) + (e.dep > 0 && c.para ? e.dep * 3 : 0);
  if (on(e.s, 'jerusalem')) { st.put('halo', model('halo', () => { const b = new Build(); b.tor(0, 0, 0, .22, .03, PI * 2, '#ffe08a', { rx: PI / 2, seg: 20 }); return b.done(0) }), 'glow', at(null, e.x, top + .12 + sin(t * 4) * .03, e.y), 1, .9, .55); R(r + .1, .06, '#ffe08a', .9) }
  if (e.hexed > 0) { R(r + .06, .06, '#a97bff', .95); if (dt && rnd() < .08) smoke(e.x + j(.4), top * .6, e.y + j(.4), .07, '#8a5fe0', { a: .5, vh: .5 }) } if (on(e.s, 'vikings')) { R(r + .1, .07, '#ffb347', 1); if (dt && rnd() < .15) push({ k: 'spark', x: e.x + j(.5), h: .3 + rnd() * .8, y: e.y + j(.5), vx: 0, vh: 1.5, vy: 0, r: .045, t: .4, c: [1, .75, .3] }) }
  if (e.banz) R(r + .1, .07, '#ff5a4d', 1); if (e.veh && on(e.s, 'germany')) { R(r + .14, .08, '#ffb347', 1); if (dt && rnd() < .25) smoke(e.x, .2, e.y, .12, '#b9a888') }
  if (!e.air && D.vsOn(e.s, 'england', e.x, e.y)) st.put('fxs', softG(), 'soft', at(null, e.x, h + .02, e.y, e.id, 0, 0, r + .5), ...rgb('#5a3c22'), .95);
  if (e.ftA > 0) R(r + .12, .07, '#f2c94c', 1); if (e.ftD > 0) R(r + .24, .07, '#9cc4ff', 1); if (e.ftV > 0) R(r + .12, .07, '#ff7a5c', 1);
  if (e.ret > 0 || e.dbl) R(r + .1, .07, '#7be0d0', 1); if (!e.reb && on(e.s, 'persia') && c.n >= 3) R(r + .1, .07, '#c58bff', 1); if (e.slow > 0) R(r + .1, .07, e.tire > 0 ? '#8d8a80' : '#bfe3ff', 1); if (e.flee > 0) { R(r + .1, .07, '#fff2c2', 1); if (dt && rnd() < .3) smoke(e.x + j(.4), .12, e.y + j(.4), .1, '#cbbd9c', { a: .5 }) }
  if (e.shield > 0) { R(r + .1, .08, '#ffd84a', 1); st.put('fxb', ball(), 'bub', at(null, e.x, floor(e.x, e.y) + topH(e) * .45, e.y, 0, 0, 0, e.r + .42, topH(e) * .62, e.r + .42), 1, .85, .45, .9) }
  if (e.vol > 0) R(r + .1, .07, '#ffe27a', 1);
  /* a personal shield: blue while it holds, bright where it is hit, red when a blade goes through */
  if (e.sdm && e.sd > 0 && !(e.dep > 0)) { const q = Math.min(1, e.sd / e.sdm), H = topH(e), up = e.lp > 0 ? sin(PI * e.lp) * (.9 + hyp(e.lpx - e.bx, e.lpy - e.by0) * .2) : 0, big = e.sd > e.sdm * 1.02 ? .12 : 0, m = at(null, e.x, floor(e.x, e.y) + H * .5 + up, e.y, 0, 0, 0, e.r + .24 + big, H * .6 + big, e.r + .24 + big); if (e.sdp > 0) st.put('fxb', ball(), 'bub', m, 1, .3, .22, 1.1); else st.put('fxb', ball(), 'bub', m, .45, .82, 1, .3 + .55 * q); if (e.sdh > 0) st.put('fxb', ball(), 'glow', m, .6, .9, 1, e.sdh * 1.5) }
  if (e.mim) R(r + .1, .05, '#eaf6ff', .55 + .35 * sin(t * 6)); if (e.mind && !e.st.mind) { R(r + .14, .08, '#ffd166', 1); if (dt && rnd() < .2) push({ k: 'spark', x: e.x + j(.5), h: .4 + rnd(), y: e.y + j(.5), vx: 0, vh: 1.4, vy: 0, r: .05, t: .5, c: [1, .8, .35] }) }
  /* machines that fight together are joined by a thin line of light */
  if (e.lk) { const o = byId.get(e.lk); if (o && o.hp > 0) next.seg(st, null, [e.x, h + topH(e) * .6, e.y], [o.x, footH(o) + topH(o) * .6, o.y], .016, next.G.cy, .4 + .15 * sin(t * 8 + e.id)) }
  if (e.st && e.st.fix && e.mom) { const o = byId.get(e.mom); if (o && o.hp > 0) { const q = footH(o) + topH(o) * (o.k === 'b' ? .4 : .5), z = [e.x + cos(e.aim || 0) * .5, h + 1.1, e.y + sin(e.aim || 0) * .5]; next.seg(st, null, z, [o.x, q, o.y], .03 + .012 * sin(t * 30), next.G.gr, .75); if (dt && rnd() < .4) push({ k: 'spark', x: o.x + j(.3), h: q, y: o.y + j(.3), vx: j(2), vh: 1.4, vy: j(2), r: .045, t: .3, c: [.6, 1, .7] }) } }
  if (e.bless > 0) { R(r + .1, .06, '#fff0be', 1); if (dt && rnd() < .22) push({ k: 'spark', x: e.x + j(.6), h: .2 + rnd() * .5, y: e.y + j(.6), vx: 0, vh: 1.8, vy: 0, r: .05, t: .7, c: [1, .95, .7] }) }
  if (e.meth > 0) { R(r + .1, .08, '#ff6ad5', 1); if (dt && rnd() < .5) push({ k: 'spark', x: e.x + j(.5), h: .3 + rnd() * .8, y: e.y + j(.5), vx: -cos(e.hd || 0) * 3, vh: .3, vy: -sin(e.hd || 0) * 3, r: .05, t: .3, c: [1, .42, .84] }) }
  if (e.rush > 0) { R(r + .1, .06, '#ffb347', .9); if (dt && rnd() < .3 && !e.lock) push({ k: 'spark', x: e.x + j(.5), h: .3 + rnd() * .6, y: e.y + j(.5), vx: -cos(e.hd || 0) * 2, vh: .4, vy: -sin(e.hd || 0) * 2, r: .045, t: .3, c: [1, .7, .28] }) }
  if (e.stun > 0) for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.1; st.put('fxb', ball(), 'glow', at(null, e.x + cos(a) * .3, top + .1, e.y + sin(a) * .3, 0, 0, 0, .06), 1, .85, .35) } if (e.sick > 0 && dt && rnd() < .12) smoke(e.x + j(.4), .8, e.y + j(.4), .08, '#7ed04b', { a: .5 });
  if (e.marked > 0) { const q = r + .2 + sin(t * 6) * .05; R(q, .06, '#ff5a4d', 1); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + t; st.put('fxq', sq(), 'ring', at(null, e.x + cos(a) * q, h + .02, e.y + sin(a) * q, -a, 0, 0, .3, 1, .06), ...rgb('#ff5a4d')) } }
}
/* the big shield of a Shield carrier: half a ball over everybody close by. Where it is hit it lights up */
const DOMR = 2.3;
function dome(st, e, t) { if (!(e.dm > 0) || e.dep > 0) return; const q = Math.min(1, e.dm / e.dmm), hit = Math.max(0, e.sdh || 0), y = floor(e.x, e.y); st.put('fxb', ball(), 'bub', at(null, e.x, y, e.y, 0, 0, 0, DOMR, 2.35, DOMR), .42, .8, 1, .22 + .5 * q + hit * 1.6); ring(st, e.x, y + .06, e.y, DOMR, .06, '#9fe8ff', .3 + .5 * q); if (hit > 0) { const a = e.zap || 0; st.put('fxs', starG(), 'ring', facing(e.x + cos(a) * DOMR * .9, y + 1.1, e.y + sin(a) * DOMR * .9, .55, a * 3), .75, .95, 1, hit * 4) } }
function works(st, e, h) { ring(st, e.x, .06, e.y, e.r + .35, .09, '#ffd166', .9); for (let i = 0; i < 3; i++) { const a = uTime.value * 2.4 + i * 2.1, q = e.r + .35; st.put('fxb', ball(), 'glow', at(null, e.x + cos(a) * q, h, e.y + sin(a) * q, 0, 0, 0, .1), 1, .82, .4) } }

/* ================= one frame ================= */
let last = new Map(), lastM = null;
/* The first time a model or effect is shown the graphics chip has to load it, which would stutter mid battle. So everything both decks can bring is loaded in the first frame, far below the map */
let fresh = false, light = false, nogo = { c: null, t: 0, l: [] }, shTick = 0;
/* every kind of effect once */
function fx0(put) {
  put('nxb', model('nxb', () => { const b = new Build(); b.sph(0, 0, 0, 1, '#ffffff', { seg: 12, vs: 8 }); return b.done(0) }), 'glow'); for (const k in SHOT) put('sh' + k, shotGeo(k), 's'); for (const k of [2, 4, 6, 8, 10, 12, 20]) put('rg' + k, ringG(k), 'ring');
  put('fxp', puffG(), 'puff'); put('fxb', ball(), 'glow'); put('fxb', ball(), 'bub'); put('fxd', bit(), 'p'); put('fxc', disc(), 'disc'); put('fxq', sq(), 'disc'); put('fxs', softG(), 'soft'); put('slash', crescent(), 'ring'); put('imp', starG(), 'ring'); put('tail', tail(), 'glow');
}
let warmQ = [], warmed = new Set(), warmN = 0;
/* one card's troops, standing and falling */
function warmOne([s, f, id]) { const c = CARD(f, id); if (c.t === 'spell') return; const e = { x: -300, y: -300, r: c.r || .35, walk: 0, atkT: 0, hd: 0, aim: 0, s, f, c: c.id, id: 1, hp: 1, mhp: 1, dep: 0, k: c.t === 'bldg' ? 'b' : 't' }; if (id.includes(':')) e.c = id; unit(dyn, e, 0, { art: 1 }); unit(dyn, e, 0, { fall: .1 }) }
const warmDeck = (s, f, ids) => { for (const id of ids) { const k = s + f + '/' + id; if (!warmed.has(k)) { warmed.add(k); warmQ.push([s, f, id]) } } };
/* Conquest and Endless run: before the next age begins, its troops are loaded one card at a time */
function warmNext(m) { if (m.run) warmDeck(1, m.run.nx, Object.keys(F[m.run.nx].cards)); for (let s = 0; s < m.p.length; s++) { if (m.p[s].out) continue; const r = m.cq && m.cq.res[s]; if (r) warmDeck(s, r.f, Object.keys(F[r.f].cards)); warmDeck(s, m.p[s].f, m.p[s].q) } }
function warm(m) {
  const Y = -400, put = (k, g, mat) => dyn.put(k, g, mat, at(null, 0, Y, 0), 1, 1, 1, 1);
  warmQ = []; warmed = new Set(); warmNext(m); fx0(put);
  if (m.rift) { for (const s of [0, 1]) for (const [f, c] of D.riftLooks(m)) { const e = { x: -300, y: -300, r: CARD(f, c).r || .35, walk: 0, atkT: 0, hd: 0, aim: 0, s, f, c, id: 1, hp: 1, mhp: 1, dep: 0, k: 't' }; unit(dyn, e, 0, { art: 1 }); unit(dyn, e, 0, { fall: .1 }) } gateAt(dyn, -300, -300, 1, '#b07bff', 0) }
}
/* Keeping it smooth: each step is lighter than the one before. [picture sharpness, redraw shadows every n frames, 0 = no shadows] */
const TIERS = [[2, 2], [1.6, 2], [1.35, 2], [1.1, 2], [1, 2], [1, 0]], QK = 'ec-quality';
let tier = 0, base = 1, paceN = 0, paceT = 0, skip = 0, trial = null, locked = false;
try { const q = JSON.parse(localStorage.getItem(QK)); if (q && Date.now() - q.t < 864e5) tier = clamp(q.l | 0, 0, TIERS.length - 1) } catch { }
const same = (a, b) => Math.min(base, TIERS[a][0]) === Math.min(base, TIERS[b][0]) && TIERS[a][1] === TIERS[b][1];
function setTier(l) { tier = l; sun.castShadow = TIERS[l][1] > 0; resize(W, H, base); skip = 12; paceN = paceT = 0; try { localStorage.setItem(QK, JSON.stringify({ l, t: Date.now() })) } catch { } }
/* real: seconds since the last picture. Below about 50 a second it steps down until it is smooth. If even the lightest step is no faster, the drawing is not what holds it back (a phone saving power shows 30 a second whatever we do), so the good picture comes back */
function pace(real) {
  if (!api.adapt || locked || real > .25) return; if (skip > 0) { skip--; return } paceN++; paceT += real; if (paceN < 45) return; const avg = paceT / paceN; paceN = paceT = 0;
  if (avg < .0202) { trial = null; return } let n = tier + 1; while (n < TIERS.length && same(n, tier)) n++; if (avg > .034 && n < TIERS.length - 2) n++;
  if (!trial) trial = { from: tier, avg }; if (n < TIERS.length) setTier(n); else { locked = true; if (avg > trial.avg * .88) setTier(trial.from) }
}
function rubble(st, r) {
  const cols = { bc: ['#dccfae', '#b5a98a'], med: ['#bdb6a8', '#928b7e'], nap: ['#d2c39a', '#a99a74'], ww: ['#a2a398', '#77786f'], mod: ['#d4d1c6', '#a6a49b'], nxt: ['#a9b1b8', '#5f666c'] }[r.era], k = 'rub' + r.era + (r.r > 1.6 ? 1 : 0);
  st.put('fxs', softG(), 'soft', at(null, r.x, .02, r.y, 0, 0, 0, r.r * 1.6), ...rgb('#2a221a'), .7); st.put(k, model(k, () => { const b = new Build(), R = rng(31), q = r.r; for (let i = 0; i < 26; i++) { const a = R() * 7, d = Math.sqrt(R()) * q * .95, s = .16 + R() * .3; b.box(cos(a) * d, s * .3 + (1 - d / q) * .28 * R(), sin(a) * d, s * 1.5, s, s * 1.2, cols[i % 2], { ry: R() * 6, rz: (R() - .5) * .9, r: .03 }) } b.tube([-.5, .1, .2], [.6, .55, -.3], .06, '#5a4029'); b.tube([.4, .1, .5], [-.3, .4, .6], .05, '#5a4029'); return b.done(.4) }), 's', at(null, r.x, 0, r.y));
}
/* Hakata Bay: the landing boats, and what is left of a big ship */
let wrecks = [];
function drawBoats(st, m, now, dt) {
  for (const b of m.boats) { const s = b.n > 4 ? 1.25 : b.n > 1 ? 1.05 : .95, q = b.done || 0, up = b.x < RX0 + 1 ? .16 : 0, sink = b.empty ? Math.min(1, q / 3) : Math.max(0, Math.min(1, (q - 15) / 3)); lander(st, at(null, b.x, -.24 + up * .7 + (up ? 0 : sin(now * 2.2 + b.id) * .035) - sink * .7, b.y, PI + (b.id % 5 - 2) * .05, b.empty ? sink * .5 : 0, up ? .07 : sin(now * 1.7 + b.id) * .03, s), b.done ? 0 : now * 3.4 + b.id); if (dt && !b.done && rnd() < .3) push({ k: 'snow', x: b.x + .9 + j(.4), h: .02, y: b.y + j(.7), vx: .3, vy: j(.3), r: .05 + rnd() * .04, t: .6 }) }
  for (const w of wrecks) { w.t += dt; if (w.t < 7) landmark(st, { x: w.x, y: w.y, f: w.f, s: w.s, look: 'junk', wreck: .3 + w.t / 6 }, [.7, .66, .62, 1], now); if (dt && w.t < 3 && rnd() < .6) smoke(w.x + j(1.2), 1 + rnd(), w.y + j(.6), .22, '#4a4540') }
}
/* which land is needed: a new one is built only when this changes */
const landKey = (eras, m) => open() ? eras + '|cq' + D.mapSeed + D.GRD + !!D.RIV + D.WX : eras + '|' + vert + D.GRD + (m.wx ? 'w' : '') + D.MAP + (D.ROADS ? 'rd' + D.ROADS[1] + D.ROADS[0] : '');
function draw(S, sc, hover, dt) {
  const m = S.m, now = performance.now() / 1000; uTime.value = now; dt = Math.min(.1, dt); const eras = open() ? [D.eraOf(0)] : [D.eraOf(0), D.eraOf(1)], key = landKey(eras, m); if (lent) { lent = false; sun.color.set(DAY[0]); sun.intensity = DAY[1]; sky.intensity = DAY[2]; frameCam() } aimCam();
  if (key === mapId) dropJob(); else if (open()) { const same = mapId.split('|')[1] === key.split('|')[1]; if (!same) { dropJob(); clearLand() } if (growLand(key, eras[0], same ? 4 : 1e9)) { mapId = key; bakeV = vert } } else { mapId = key; buildMap(eras) }
  if (open() && bakeV !== vert && key === mapId) { bakeV = vert; culled = null; for (const q of fixed.b.values()) if (q.all) { q.mesh.instanceMatrix.array.set(q.all[0]); q.mesh.instanceColor.array.set(q.all[1]); q.n = q.all[0].length / 16; q.fresh = true } fixed.end(); bakeShadows(fixed, still) } /* the sun stands elsewhere */
  if (open()) cull(); setFlagYaw(vert ? -PI / 2 : 0);
  if (m !== lastM) { lastM = m; last = new Map(); P = []; DEC = []; DEAD = []; wrecks = []; dyn.clear(); fresh = true; light = K < 22 } setLite(light);
  byId = new Map(); for (const e of m.ents) byId.set(e.id, e);
  /* anything that vanished with no health left falls over, burns or collapses */
  for (const [id, e] of last) if (!byId.has(id) && e.hp <= 0) {
    if (e.tower && D.ROADS) { boom(e.x, e.y, 1, ''); dust(e.x, e.y, 1, '#cbbd9c'); for (let i = 0; i < 9; i++) deb(e.x + j(.6), .6, e.y + j(.6), .07 + rnd() * .07, '#b8ae98', 1.1); shake = .12; continue }
    if (e.look === 'junk') { for (let i = 0; i < 3; i++) boom(e.x + j(1.6), e.y + j(1), .9, ''); for (let i = 0; i < 18; i++) deb(e.x + j(1.4), 1, e.y + j(.8), .06 + rnd() * .08, '#7a4f2a', 1.2); wrecks.push({ x: e.x, y: e.y, f: e.f, s: e.s, t: 0 }); shake = .2; continue }
    if (e.tower) { for (let i = 0; i < 4; i++) boom(e.x + j(1.6), e.y + j(1.6), 1.1, ''); dust(e.x, e.y, 2, '#cbbd9c'); for (let i = 0; i < 16; i++) deb(e.x + j(1), 1, e.y + j(1), .1 + rnd() * .1, '#b8ae98', 1.2); shake = .28; continue }
    const L = CARD(e.f, e.c).L, big = L.v || L.b || L.a || BIGM[L.m]; if (e.st && e.st.kam || e.left && L.m) continue; DEAD.push({ e: Object.assign(Object.create(null), e, { flash: 0, stun: 0, dep: 0, atkT: 0, an: null }), t: big ? .9 : .55, m: big ? .9 : .55 }); const V = vis.get(e); if (V) vis.set(DEAD[DEAD.length - 1].e, { ...V });
    if (D.veiled(e)) continue; if (L.b) { dust(e.x, e.y, 1, '#cbbd9c'); for (let i = 0; i < 8; i++) deb(e.x, .5, e.y, .07, '#8a6a44') } else if (L.a === 'bird') { for (let i = 0; i < 16; i++) push({ k: 'snow', x: e.x + j(.6), h: 1.9 + j(.5), y: e.y + j(.6), vx: j(.8), vh: -.9 - rnd() * .5, vy: j(.8), r: .045 + rnd() * .04, t: 1.4 }) } else if (L.a) boom(e.x, e.y, .7, '', airH(e, L) - .3); else if (L.m) { boom(e.x, e.y, BIGM[L.m] ? 1.1 : .42, ''); for (let i = 0; i < (BIGM[L.m] ? 16 : 6); i++) deb(e.x + j(.4), .6, e.y + j(.4), .04 + rnd() * (BIGM[L.m] ? .1 : .04), i % 3 ? '#8b98a1' : '#2b3238', .9) } else if (L.v && F[e.f].era !== 'bc' && F[e.f].era !== 'med' && L.v !== 'fieldgun') boom(e.x, e.y, .8, ''); else dust(e.x, e.y, .3)
  }
  last = byId;
  dyn.begin(); for (const [x, z, q = 1] of mills) dyn.put('sc_vanes', model('sc_vanes', M.vanes), 's', at(null, x + (vert ? -.62 : 0) * q, 1.75 * q, z + (vert ? 0 : .62) * q, vert ? PI : -PI / 2, 0, now * .5, q));
  if (fresh) warm(m); else if (warmQ.length) { if (warmQ.length > 12 || ++warmN % 4 === 0) warmOne(warmQ.shift()) } else if ((m.cq || m.run) && ++warmN % 30 === 0) warmNext(m); if (sc && open()) { const far = D.cardReach(sc); if (far) m.cq.sites.forEach(q => { if (q.own === 0) ring(dyn, q.x, .05, q.y, far, .13, '#ffffff', .85) }) } else if (sc && sc.t !== 'spell' && !m.rd) { /* where the picked card may not go: worked out four times a second, not every frame */
    if (nogo.c !== sc || now - nogo.t > .25) { nogo = { c: sc, t: now, l: [] }; for (let x = D.X0; x < D.X1; x++) for (let y = 0; y < TY; y++) if (!D.valid(0, sc, x + .5, y + .5)) nogo.l.push(x + .5, y + .5) }
    for (let i = 0; i < nogo.l.length; i += 2) dyn.put('fxq', sq(), 'disc', at(null, nogo.l[i], .03, nogo.l[i + 1]), .95, .2, .22, .62)
  }
  if (m.cq) town.field(dyn, m, D, vert ? -PI / 2 : 0, ring, (st, x, h, y, r, c, a) => st.put('fxc', disc(), 'disc', at(null, x, h, y, 0, 0, 0, r), ...rgb(c), a), rgb);
  for (const r of m.rubble || []) rubble(dyn, r); if (m.boats) drawBoats(dyn, m, now, dt); for (const z of m.zones) drawZone(dyn, z, dt, S); for (const p of m.pend) drawPend(dyn, p); if (m.rift) for (const g of m.rift.gates) drawGate(dyn, g, dt);
  /* on the big map only what is on screen is drawn */
  const Z = D.ZM, seen = open() ? o => o.x > D.PAN - 5 - PAD[0] && o.x < D.PAN + TX * Z + 5 + PAD[1] && o.y > D.PANY - 5 - PAD[2] && o.y < D.PANY + TY * Z + 5 + PAD[3] && !D.veiled(o) : m.wx ? o => !D.veiled(o) : () => true; cloudUp(open());
  for (const e of m.ents) { if (!seen(e)) continue; if (e.tower) { const V = mem(e), w = e.aim ?? (e.s ? PI : 0); V.aim = V.aim == null ? w : turn(V.aim, w, dt * 9); if (dt) attackPose(e, V, dt, null); const k = e.flash > 0 ? 1.45 : e.works > 0 ? 1.08 : 1; if (D.ROADS) { if (V.ay !== e.y) { V.ay = e.y; V.at = at(null, e.x, 0, e.y, 0, 0, 0, RDZ).clone() } e.at = V.at } tower(dyn, e, open() || D.ROADS ? F[e.f].era : eras[e.s], -V.aim, e.stun > 0 ? [.55, .8, .7, 1] : [k, k, k, 1], now) } else unit(dyn, e, dt); status(dyn, e, S, dt) }
  for (const d of DEAD) unit(dyn, d.e, 0, { fall: 1 - d.t / d.m }); for (const p of m.shots) if (!(p.wait > 0) && seen(p)) drawShot(dyn, p, dt);
  if (open()) for (let s = 0; s < 4; s++) { const f = !m.p[s].out && m.p[s].pt > 0 ? m.p[s].f : ''; if (f === 'israel' || f === 'samurai') m.cq.sites.forEach((q, b) => { if (q.own !== s || !seen(q)) return; if (f === 'israel') dyn.put('fxb', ball(), 'bub', at(null, q.x, 0, q.y, 0, 0, 0, 7.4, 4.6, 7.4), .45, .78, 1, .75 + .15 * sin(now * 5)); else for (let i = 0; i < 26; i++) { const z = (now * 1.2 + i * .37) % 1, a = i * 2.4; dyn.put('fxb', ball(), 'glow', at(null, q.x + cos(a) * (3 + z * 8), .5 + (i % 5) * .5, q.y + sin(a) * (3 + z * 8), -a, 0, 0, .9, .018, .018), .92, .97, 1, sin(z * PI) * .7) } }) }
  else for (const s of [0, 1]) {
    if (on(s, 'israel')) { const h = m.ents.find(e => e.tower === 'hq' && e.s === s) ; if (h) dyn.put('fxb', ball(), 'bub', at(null, h.x + (s ? -1.5 : 1.5), 0, h.y, 0, 0, 0, 8.4, 5, 8.6), .45, .78, 1, .75 + .15 * sin(now * 5)) }
    if (on(s, 'samurai')) for (let i = 0; i < 60; i++) { const q = (now * 1.5 + i * .37) % 1; dyn.put('fxb', ball(), 'glow', at(null, ((i * 7.31) % 36) - 2 + D.PAN + (s ? -1 : 1) * (q * 8 - 3), .5 + (i % 5) * .5, (i * 4.77) % 19, 0, 0, 0, .9, .018, .018), .92, .97, 1, sin(q * PI) * .7) }
  }
  /* Crossroads: arrows at your end of the line you point at, and of the one that waits for a troop to be loaded. Before the first troop is sent they are on every line */
  if (sc && m.rd) D.ROADS.forEach((y, i) => { const on = hover.on && D.roadAt(hover.y) === i || m.p[0].order === i, all = !hover.on && !m.played[0]; if (!on && !all) return; if (on) dyn.put('fxq', sq(), 'disc', at(null, TX / 2, .028, y, 0, 0, 0, D.X1 - D.X0 - 2, 1, .9), 1, 1, 1, .3); for (let a = 0; a < 3; a++) { const x = D.X0 + 2.6 + a * .8 + (now * 1.4 % .8); for (const q of [-1, 1]) dyn.put('fxq', sq(), 'disc', at(null, x, .05, y + q * .17, q * .8, 0, 0, .56, 1, .16), 1, 1, 1, on ? 1 : .75) } });
  /* who can be raised by the light: a small cross where they fell, bright inside the circle */
  if (sc && sc.rise) { const l = hover.on ? D.fallen(0, hover.x, hover.y, sc) : []; for (const q of D.fallen(0)) { const up = l.includes(q), a = up ? 1 : .5; dyn.put('fxq', sq(), 'disc', at(null, q.x, .06, q.y, 0, 0, 0, vert ? .75 : .1, 1, vert ? .1 : .75), 1, .94, .72, a); dyn.put('fxq', sq(), 'disc', at(null, q.x + (vert ? .12 : 0), .06, q.y - (vert ? 0 : .12), 0, 0, 0, vert ? .1 : .48, 1, vert ? .48 : .1), 1, .94, .72, a); if (up) ring(dyn, q.x, .06, q.y, .5, .06, '#fff0be', 1) } }
  if (sc && hover.on) {
    const f = m.p[0].f, [ax, ay] = D.nearest(0, sc, hover.x, hover.y), ok = D.valid(0, sc, ax, ay) && (m.rd || m.p[0].sup >= D.cost(0, sc)), n = sc.t === 'troop' ? D.count(f, sc) : 1, [bx, by] = D.berth(sc, ax, ay), rad = sc.t === 'spell' ? D.ivCard(0, sc).rad : sc.t === 'bldg' ? sc.r || .9 : n > 1 ? .9 : sc.r || .4, c = ok ? '#ffffff' : '#ff5a5a';
    dyn.put('fxc', disc(), 'disc', at(null, bx, .055, by, 0, 0, 0, rad + .1), ...rgb(c), .7); ring(dyn, bx, .06, by, rad + .1, .09, c, 1); if (sc.t !== 'spell') {
      const s = D.stats(f, sc); if (s.rng >= 1.5 && !m.rd) ring(dyn, bx, .05, by, s.rng + rad, .06, '#ffffff', .55);
      const rd = n > 1 ? .3 + .12 * n : 0; for (let k = 0; k < n; k++) { const a = k / n * PI * 2 + .4; unit(dyn, { x: bx + cos(a) * rd, y: by + sin(a) * rd, r: sc.r || (sc.t === 'bldg' ? .9 : .35), walk: 0, atkT: 0, hd: 0, aim: 0, s: 0, f: sc.f || f, c: sc.id, id: -1 - k, hp: 1, mhp: 1, dep: 0, flash: 0, k: sc.t === 'bldg' ? 'b' : 't' }, 1, { ghost: 1, ok }) }
    }
  }
  if (grown) { grown = false; gl.setSize(W, H, false) } drawnAt = performance.now();
  drawFx(dyn); dyn.end(); fresh = false; setLite(false);
  aimCam(); if (shake > .004 && !calm && dt) { cam.position.x += j(shake); cam.position.z += j(shake); cam.position.y += j(shake) } cam.updateMatrixWorld(true);
  gl.setViewport(0, 0, W, H); gl.setScissorTest(false); scene.background = null; gl.setClearColor(shade(THEME[eras[eras.length - 1]].g[1], -.12), 1); const every = TIERS[tier][1]; if (every && ++shTick % every === 0) gl.shadowMap.needsUpdate = true; gl.render(scene, cam); aimCam();
}

/* ================= card pictures and army portraits ================= */
const aScene = new T.Scene(), aSt = new Stage(aScene), aSun = sunL(), aCam = new T.PerspectiveCamera(20, 1, .5, 60), cache = new Map(); aSun.castShadow = true; aSun.shadow.mapSize.set(1024, 1024); aSun.shadow.normalBias = .02; aScene.add(hemi(), aSun, aSun.target);
/* the picture is taken in a corner of the game's own canvas. In the menu that canvas is made to fit, which speeds up copying the picture; a match gives it back its own size */
let grown = false, drawnAt = -1e9;
function shoot(w, h, bg, eye, look, fov, span) {
  aCam.fov = fov; aCam.aspect = w / h; aCam.position.set(...eye); aCam.lookAt(...look); aCam.updateProjectionMatrix(); aSun.target.position.set(...look); aSun.position.set(look[0] - 4, 9, look[2] + 6); const c = aSun.shadow.camera; c.left = c.bottom = -span; c.right = c.top = span; c.near = 1; c.far = 30; c.updateProjectionMatrix();
  aSt.end(); return snap(aScene, aCam, w, h, bg)
}
/* takes a picture of a scene */
function snap(sc, cam, w, h, bg) {
  const menu = performance.now() - drawnAt > 900; if (cvs.width < w || cvs.height < h || menu && performance.now() - titleAt > 600 && cvs.width * cvs.height > w * h * 2) { grown = true; gl.setSize(menu ? w / PR : Math.max(w / PR, W), menu ? h / PR : Math.max(h / PR, H), false) } gl.setViewport(0, 0, w / PR, h / PR); gl.setScissor(0, 0, w / PR, h / PR); gl.setScissorTest(true); gl.setClearColor(bg || '#000000', bg ? 1 : 0); gl.shadowMap.needsUpdate = true; gl.render(sc, cam); gl.setScissorTest(false);
  const o = document.createElement('canvas'); o.width = w; o.height = h; o.getContext('2d').drawImage(cvs, 0, cvs.height - h, w, h, 0, 0, w, h); return o;
}
const ground = (key, fn) => aSt.put(key, model(key, fn), 's', at(null, 0, 0, 0));
const standGeo = (era, s) => { const b = new Build(); b.cyl(0, -.07, 0, 1, 1.04, .14, THEME[era].g[0], { seg: 40 }); b.cyl(0, -.17, 0, 1.04, .96, .08, TEAM[s], { seg: 40 }); return b.done(0) };
/* picture of an era's outpost, for its tower card */
function towerShot(f, era, s, hq) {
  const k = 'tw' + f + era + s + (hq ? 'q' : ''); let o = cache.get(k); if (o) return o; uTime.value = .35; setFlagYaw(-.25); aSt.begin();
  ground('cg' + era + s, () => standGeo(era, s)); aSt.b.get('scg' + era + s).mesh.instanceMatrix.array.set(at(null, 0, 0, 0, 0, 0, 0, 1.75, 1, 1.75).elements, 0);
  tower(aSt, { x: 0, y: 0, s, f, tower: hq ? 'hq' : 'out', hp: 1, mhp: 1, active: true }, era, .55, [1, 1, 1, 1], 0);
  const top = hq ? 4.6 : era === 'bc' ? 3.5 : era === 'med' ? 3.3 : era === 'nxt' ? 2.7 : 2.4, my = top * .43, dist = Math.max(top * 1.2 + .6, 4.1) / .36; o = shoot(300, 236, null, [dist * .26, my + dist * .34, dist * .9], [0, my, 0], 20, 3.4); cache.set(k, o); return o;
}
function cardShot(f, c, s) {
  if (c.t === 'tower') return towerShot(f, c.era, s); const k = f + c.id + s + (c.solo ? '1' : ''); let o = cache.get(k); if (o) return o; const L = c.L, era = F[f].era; uTime.value = .35; setFlagYaw(-.25); aSt.begin();
  const e = (x, y) => ({ x, y, r: c.r || (c.t === 'bldg' ? .9 : .35), walk: .9, atkT: 0, hd: .55, aim: .55, s, f, c: c.id, shell: c.dome ? 2 : c.ps ? 1 : 0, id: 1, hp: 1, mhp: 1, dep: 0, k: c.t === 'bldg' ? 'b' : 't' }), n = c.t === 'troop' && !L.v && !L.cav && !L.dig && !c.air && !BIGM[L.m] ? Math.min(3, D.count(f, c)) : 1, wide = L.b === 'town' ? 1.62 : L.v === 'ship' ? 1.75 : L.dig ? 1.3 : L.m === 'colossus' ? 1.7 : L.m === 'mech' || c.dome ? 1.5 : L.b ? 1.35 : L.a ? 1.4 : L.v ? 1.45 : L.cav ? 1.15 : n > 1 ? 1.2 : .9;
  ground('cg' + era + s, () => standGeo(era, s)); const G0 = aSt.b.get('scg' + era + s); G0.mesh.instanceMatrix.array.set(at(null, 0, 0, 0, 0, 0, 0, wide, 1, wide).elements, 0);
  for (const [x, y] of n === 3 ? [[-.54, -.2], [.5, -.26], [.02, .42]] : n === 2 ? [[-.4, -.14], [.4, .16]] : [[0, 0]]) unit(aSt, e(x, y), 1, { art: 1 });
  const top = L.a === 'balloon' ? 3.5 : L.a ? 1.2 : topH(e(0, 0)) * (L.v || L.b ? 1.03 : 1.08) + (L.sashimono ? .5 : c.dome ? .75 : 0), dist = Math.max(top * 1.16 + (n > 1 ? .95 : .62), wide * 2.3) / .36, my = top * .47 - (n > 1 ? .2 : .1); o = shoot(300, 236, null, [dist * .26, my + dist * .34, dist * .9], [0, my, 0], 20, 2.6); cache.set(k, o); return o;
}
function portrait(f) {
  const k = 'por' + f; let o = cache.get(k); if (o) return o; const era = F[f].era, t = THEME[era], cs = Object.values(F[f].cards), men = cs.filter(c => c.t === 'troop' && !c.stealth && !c.fade && !c.ship && !c.dig), hero = men.filter(c => c.L.hero), rest = men.filter(c => !c.L.hero), foot = rest.filter(c => !c.L.v && !c.L.cav && !c.air && !BIGM[c.L.m]), big = rest.filter(c => c.L.v || c.L.cav || c.air || BIGM[c.L.m]), def = cs.find(c => c.t === 'bldg'); uTime.value = .35; setFlagYaw(.12); aSt.begin();
  ground('pg' + era, () => { const b = new Build(); b.box(0, -.1, 0, 60, .2, 40, t.g[0], { r: .001 }); b.box(0, .0, .9, 60, .03, 1.9, t.edge, { r: .001 }); b.box(0, .01, .9, 60, .03, 1.6, t.path, { r: .001 }); return b.done(0) });
  const S = SCEN[era], R = rng(5); for (let i = 0; i < 26; i++) prop(aSt, S.far[i % S.far.length], -9 + i * .74, -3.2 - R() * 3, R() * 6, 1 + R() * .3); const tc = new T.Color(S.tuft); for (let i = 0; i < 40; i++) prop(aSt, 'tuft', -6 + R() * 12, -1.8 + R() * 1.5, R() * 6, 1, [tc.r, tc.g, tc.b]);
  const U = (c, x, z, hd) => { const e = { x, y: z, r: c.r || (c.t === 'bldg' ? .9 : .35), walk: x * 2 + .6, atkT: 0, hd, aim: hd, s: 0, f, c: c.id, id: 1, hp: 1, mhp: 1, dep: 0, k: c.t === 'bldg' ? 'b' : 't' }; if (c.air) { aSt.lift = 1; const V = mem(e); V.yaw = hd; V.aim = hd; aircraft(aSt, at(null, x, 1.75, z - .4, -hd, 0, -.25, 1.05), f, c.L, e, [1, 1, 1, 1], 's') } else unit(aSt, e, 1, { art: 1 }) };
  if (def) U(def, -3.1, -.35, .6); const pick = [...hero.slice(0, 1), ...big.slice(0, 2), ...foot.slice(0, 2)].slice(0, 4), xs = [-1.35, .25, 1.85, 3.3], line = [...foot.slice(0, 2), ...hero.slice(0, 1), ...big].slice(0, 4); line.forEach((c, i) => U(c, xs[i] + (c.L.v ? .15 : 0), c.L.v || c.air ? .1 : .75, .75));
  o = shoot(1280, 440, shade(t.g[0], .1), [0, 4.1, 13.2], [.05, .86, 0], 14.4, 7); cache.set(k, o); return o;
}
/* the campaign map of one era as a little landscape. T: the era's battles (TALE), p: how many are won. Won battles show your outpost, the others the enemy's; the last one is the boss's HQ. The camera never moves, so SPOT in index.html can place its buttons by percent */
const WAY = [[-7.2, 5.3], [-3.6, 5.1], [.9, 4.5], [5.2, 3.6], [4.6, .1], [.4, -.4], [-4.3, -1.0]], WILD = [2.9, -4.3];
const mapCk = (era, T0, p) => 'map' + era + p + (T0 ? T0[5][0] : ''); /* the last battle can be led from either side */
function mapShot(era, T0, p) {
  const k = mapCk(era, T0, p); let o = cache.get(k); if (o) return o; const fut = era === 'fut', t = fut ? null : THEME[era], R = rng(era.charCodeAt(0) * 7 + era.length); uTime.value = .35; setFlagYaw(-.12); aSt.begin();
  const way = []; if (!fut) { let a = WAY[0]; for (let i = 1; i < WAY.length; i++) { const b = WAY[i], c = [(a[0] + b[0]) / 2 + (i % 2 ? .3 : -.3), (a[1] + b[1]) / 2 + (i === 4 ? 0 : .35)], A = a; for (let s = 0; s < 24; s++) { const u = s / 24, v = 1 - u; way.push([v * v * A[0] + 2 * u * v * c[0] + u * u * b[0], v * v * A[1] + 2 * u * v * c[1] + u * u * b[1]]) } a = b } way.push(a) }
  ground('mg' + era, () => {
    const b = new Build(); b.box(0, -.1, 0, 60, .2, 50, fut ? '#3a2b5e' : t.g[0], { r: .001 }); if (!fut) { const q = rng(11); for (let i = 0; i < 26; i++) b.cyl(-11 + q() * 22, .001 + i * .0001, -10 + q() * 17, 1 + q() * 1.4, 1 + q() * 1.4, .004, i % 2 ? t.g[1] : shade(t.g[0], .06), { seg: 18 }) } else for (let i = -8; i < 9; i++) { b.box(i * 1.6, .004, 0, .03, .01, 40, '#6a4fa8', { r: 0 }); b.box(0, .004, i * 1.6, 40, .01, .03, '#6a4fa8', { r: 0 }) }
    way.forEach(([x, z], i) => { b.cyl(x, .012, z, .62, .62, .02, t.edge, { seg: 14 }); b.cyl(x, .024, z, .48, .48, .02, t.path, { seg: 14 }) }); return b.done(0)
  });
  const put = (x, z, f, s, hq) => { aSt.lift = 0; tower(aSt, { x, y: z, s, f, tower: hq ? 'hq' : 'out', hp: 1, mhp: 1, active: true }, fut ? 'mod' : era, s ? 1.9 : -1.2, [1, 1, 1, 1], 0) };
  if (fut) { put(0, -2.6, 'curator', p ? 0 : 1, true); put(-4.4, -.8, 'curator', p ? 0 : 1); put(4.4, -.8, 'curator', p ? 0 : 1); put(0, 5.2, 'scouts', 0, true); return done() }
  const busy = []; T0.forEach((q, i) => { const [x, z] = WAY[i + 1], hq = i === 5, a = [x, z - (hq ? 2.6 : 2)]; put(...a, i < p ? q[0] : q[1], i < p ? 0 : 1, hq); busy.push([...a, hq ? 2.7 : 2], [x, z, 1.2]) }); busy.push([...WILD, 2.4]);
  aSt.put('rift', model('rift', () => { const b = new Build(); b.tor(0, 1.5, 0, 1.15, .16, PI * 2, '#a566ff', { seg: 32 }); b.cyl(0, 1.5, 0, 1.05, 1.05, .04, '#3a1d6b', { rx: PI / 2, seg: 30 }); b.tor(0, 1.5, .04, .7, .05, PI * 2, '#d9b3ff', { seg: 28 }); b.tor(0, 1.5, .04, .38, .04, PI * 2, '#f0dcff', { seg: 24 }); b.box(0, .14, 0, 1.7, .28, .8, '#6d6a78', { r: .04 }); return b.done(0) }), 's', at(null, ...[WILD[0], 0, WILD[1]]));
  const S = SCEN[era], free = (x, z, r) => way.every(q => hyp(q[0] - x, q[1] - z) > r) && busy.every(q => hyp(q[0] - x, q[1] - z) > q[2] * .8 + r * .35), tc = new T.Color(S.tuft);
  for (let i = 0; i < 90; i++) { const x = -10 + R() * 20, z = -11 + R() * 17; if (free(x, z, 1)) prop(aSt, S.far[i % S.far.length], x, z, R() * 6, .85 + R() * .35) } for (let i = 0; i < 120; i++) { const x = -9 + R() * 18, z = -7 + R() * 14; if (free(x, z, .7)) prop(aSt, i % 4 ? 'tuft' : S.near[i % S.near.length], x, z, R() * 6, 1, i % 4 || S.near[i % S.near.length] === 'tuft' ? [tc.r, tc.g, tc.b] : [1, 1, 1]) }
  return done();
  function done() { o = shoot(1000, 750, fut ? '#1c1230' : shade(t.g[0], .1), [0, 21, 16.5], [0, 0, .2], 30, 13); o.at = [...WAY.slice(1), WILD, [0, 2.2]].map(([x, z]) => { v3.set(x, 0, z).project(aCam); return [+((v3.x + 1) * 50).toFixed(1), +((1 - v3.y) * 50).toFixed(1)] }); cache.set(k, o); return o }
}
/* the buildings and plants of that picture, made one by one beforehand */
function* mapParts(era, T0, p) {
  const fut = era === 'fut', l = fut ? [['curator', p ? 0 : 1, true], ['curator', p ? 0 : 1], ['scouts', 0, true]] : T0.map((q, i) => [i < p ? q[0] : q[1], i < p ? 0 : 1, i === 5]);
  for (const [f, s, hq] of l) { aSt.begin(); tower(aSt, { x: 0, y: 0, s, f, tower: hq ? 'hq' : 'out', hp: 1, mhp: 1, active: true }, fut ? 'mod' : era, 0, [1, 1, 1, 1], 0); yield }
  if (!fut) for (const k of new Set([...SCEN[era].far, ...SCEN[era].near])) { model('sc_' + k, M[k]); yield }
}
/* picture for a tactic. The ones without an object to show come back marked icon: the page draws its symbol on the empty stand */
function spellShot(v, era, s) {
  const k = 'sp' + v + era + s; let o = cache.get(k); if (o) return o; aSt.begin(); uTime.value = 0; let icon = false; const sh = (g, x, y, z, rz, q) => aSt.put('sh' + g, shotGeo(g), 's', at(null, x, y, z, 0, rz, 0, q)), glow = (x, y, z, r, c) => aSt.put('fxb', ball(), 'glow', at(null, x, y, z, 0, 0, 0, r), ...c), puff = (x, y, z, r) => aSt.put('fxp', puffG(), 'puff', at(null, x, y, z, x * 5, 0, 0, r), .32, .3, .28, .85);
  const flames = (x, z, q) => { for (const [dx, y, dz, r, c] of [[0, .16, 0, .21, [.93, .3, .06]], [-.14, .14, .08, .14, [.93, .3, .06]], [.14, .14, .06, .14, [.96, .42, .08]], [0, .36, .02, .15, [1, .52, .1]], [.02, .54, 0, .09, [1, .66, .2]], [0, .15, .16, .12, [1, .8, .32]], [.02, .3, .14, .07, [1, .86, .45]]]) glow(x + dx * q, y * q, z + dz * q, r * q, c) }, burst = () => { for (const [x, y, z, r] of [[-.42, .3, -.2, .26], [.44, .34, -.2, .28], [0, .55, -.3, .32], [-.3, .62, -.25, .2]]) puff(x, y, z, r); flames(0, .1, 1.25); flames(-.36, .1, .75); flames(.38, .08, .8) };
  const wide = 1.1; ground('cg' + era + s, () => standGeo(era, s)); aSt.b.get('scg' + era + s).mesh.instanceMatrix.array.set(at(null, 0, 0, 0, 0, 0, 0, wide, 1, wide).elements, 0);
  if (v === 'arrows' || v === 'jav') for (let i = 0; i < 9; i++) sh(v === 'jav' ? 'jav' : 'arrow', -.66 + i * .165 + (i % 2) * .05, .38 + (i % 3) * .3, (i % 3) * .34 - .32, -1.12, 1.6); else if (v === 'missile') { sh('bm', .02, .98, 0, .85, 1.25); glow(-.5, .36, 0, .15, [1, .8, .3]); glow(-.62, .22, 0, .12, [1, .55, .12]); for (const [x, y, q] of [[-.72, .12, .15], [-.5, .1, .13], [-.86, .14, .1]]) aSt.put('fxp', puffG(), 'puff', at(null, x, y, .05, x * 4, 0, 0, q), .93, .92, .9, .9) } else if (v === 'shells') { burst(); sh('shell', -.34, 1.42, .1, -1.15, 1.25); sh('shell', .3, 1.22, .1, -1.15, 1.25) } else if (v === 'fire') { for (const [x, y, z] of [[-.4, .5, .1], [.05, .62, -.15], [.45, .5, .15]]) { sh('arrow', x, y, z, -1.15, 1.5); flames(x + .06, z + .05, .62) } } else if (v === 'spice') { setFlagYaw(-.25); drawZone(aSt, { trade: 1, t: 5, m: 10, x: 0, y: 0, s: 0 }, 0, { m: { p: [{ f: 'voc' }] } }) }
  else if (v === 'mine') { flames(.32, .1, .28); aSt.put('mound', model('mound', () => { const b = new Build(); blob(b, 0, 0, 0, .4, '#7a5c3a', 3, .35); return b.done(0) }), 's', at(null, 0, 0, 0, 0, 0, 0, 1.9, 1.6, 1.9)); aSt.put('keg', model('keg', () => { const b = new Build(); for (const [x, z, y] of [[-.2, 0, 0], [.2, .06, 0], [0, .0, .36]]) { b.lathe(x, y, z, [[.004, 0], [.15, .01], [.2, .18], [.15, .35], [.004, .36]], '#6a4a2e', { seg: 12 }); for (const q of [.09, .27]) b.tor(x, y + q, z, .18, .016, PI * 2, '#2f2f2c', { rx: PI / 2 }) } b.tube([0, .7, 0], [.1, .86, .02], .012, '#e6d9b8'); return b.done(0) }), 's', at(null, 0, .16, 0)); glow(.11, 1.06, .02, .06, [1, .8, .3]) }
  else if (v === 'pills') {
    aSt.put('pill1', model('pill1', () => {
      const b = new Build(), al = '#c3c9d0', pa = '#f3ecd9'; b.lathe(-.38, 0, -.2, [[.004, 0], [.29, .0], [.33, .05], [.33, 1.22], [.3, 1.26], [.3, 1.36], [.26, 1.36], [.26, 1.2], [.004, 1.18]], al, { seg: 30 }); b.cyl(-.38, .62, -.2, .337, .337, .82, pa, { seg: 30 }); b.cyl(-.38, .9, -.2, .341, .341, .26, '#d9462b', { seg: 30 }); b.cyl(-.38, .3, -.2, .341, .341, .1, '#d9462b', { seg: 30 }); for (const y of [.74, .4]) b.cyl(-.38, y, -.2, .341, .341, .025, '#1f3f7a', { seg: 30 });
      b.cyl(-.38, 1.2, -.2, .25, .25, .02, '#fffdf6', { seg: 20 }); b.lathe(.52, 0, -.3, [[.004, .2], [.3, .2], [.34, .16], [.34, 0], [.3, 0], [.004, .02]], al, { seg: 26 }); for (let i = 0; i < 22; i++) { const a = i / 22 * PI * 2; b.box(.52 + cos(a) * .342, .09, -.3 + sin(a) * .342, .02, .13, .035, '#a5abb3', { ry: -a, r: .004 }) } return b.done(.12)
    }), 's', at(null, 0, 0, 0));
    for (const [x, y, z, rz, rx, q] of [[.1, .06, .5, 0, 0, 1], [.42, .06, .26, 0, 0, 1.6], [-.22, .06, .56, 0, 0, .4], [.36, .06, .62, 0, 0, 2.6], [.24, .17, .42, .16, .1, .9], [.68, .06, .42, 0, 0, .1], [-.02, .17, .6, -.12, .22, 2], [.62, .2, .62, .95, .25, .3]]) aSt.put('pill2', model('pill2', () => { const b = new Build(); b.lathe(0, 0, 0, [[.004, -.055], [.13, -.055], [.165, -.03], [.165, .03], [.13, .055], [.004, .062]], '#ffffff', { seg: 22 }); b.box(0, .058, 0, .25, .012, .022, '#c9ccd2', { r: .002 }); return b.done(0) }), 's', at(null, x, y, z, q, rz, rx))
  }
  else icon = true; o = shoot(300, 236, null, [1.9, 3.1, 6.9], [0, .52, 0], 20, 2.2); o.icon = icon; cache.set(k, o); return o;
}

/* ================= the Conquest start screen: a commander in front of the army, drawn anew every frame ================= */
const hScene = new T.Scene(), hSt = new Stage(hScene), hCam = new T.PerspectiveCamera(27, 1, .5, 80), hKey = new T.DirectionalLight('#ffdcb4', 1.9), hRim = new T.DirectionalLight('#ffffff', 6), hHemi = new T.HemisphereLight('#8c9fdc', '#3d2a26', .8); let titleAt = -1e9, hCast = null;
hKey.castShadow = true; hKey.shadow.mapSize.set(2048, 2048); hKey.shadow.normalBias = .02; { const c = hKey.shadow.camera; c.left = c.bottom = -9; c.right = c.top = 9; c.near = 1; c.far = 40 } hKey.position.set(-5, 8, 9); hKey.target.position.set(0, 0, -1.5); hRim.position.set(4, 5, -8); hScene.add(hHemi, hKey, hKey.target, hRim, hRim.target);
/* the ground fades out all around, so the painted sky behind it needs no edge */
const hFloor = () => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = g.createRadialGradient(128, 128, 20, 128, 128, 128); r.addColorStop(0, 'rgba(150,130,88,1)'); r.addColorStop(.55, 'rgba(120,102,72,.95)'); r.addColorStop(1, 'rgba(70,58,48,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const m = new T.Mesh(new T.CircleGeometry(17, 48).rotateX(-PI / 2), new T.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false })); m.position.z = -4; m.receiveShadow = true; m.renderOrder = -1; hScene.add(m) };
function castOf(f) {
  const cs = Object.values(F[f].cards).filter(c => c.t === 'troop' && !c.stealth && !c.fade && !c.ship && !c.dig && !c.air && !c.alt), foot = cs.filter(c => !c.L.v && !c.L.cav && !c.L.hero && !c.L.pet), big = cs.filter(c => c.L.cav || c.L.v), R = rng(7), l = []; let id = 1;
  const add = (c, x, z, hd, o) => { const e = { x, y: z, r: c.r || .35, walk: R() * 6, atkT: 0, hd, aim: hd, s: 0, f, c: c.id, id: id++, hp: 1, mhp: 1, dep: 0, k: 't', ...o }; l.push(e); return e };
  /* in front stands the hero, else the special weapon, else the heaviest vehicle */
  const heavy = big.slice().sort((a, b) => b.cost - a.cost)[0], hero = cs.find(c => c.L.hero), first = hero || cs.find(c => c.sig) || heavy || foot[0], side = big.filter(c => c !== first); add(first, 0, hero ? 0 : first.L.v ? -.7 : 1, 2.15, { walk: .5 });
  if (side[0]) add(side[0], 3, -1.9, 2.05); if (side[1] || side[0]) add(side[1] || side[0], -3.1, -2.3, 1.2); if (!foot.length) for (let i = 0; i < 14; i++) if (Math.abs(i - 6.5) > 1 || i % 2) add(side[i % side.length], -6.6 + (i % 7) * 2.2 + (i > 6 ? 1 : 0), i > 6 ? -5.4 : -3.6, 1.7 + (R() - .5) * .2);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { const x = -6 + i * 1.5 + (r % 2) * .5; if (!foot.length || r < 1 && Math.abs(x) > 1.6 && Math.abs(x) < 4.4) continue; add(foot[r % Math.min(2, foot.length)], x + (R() - .5) * .16, -2.6 - r * 1.05, 1.6 + (R() - .5) * .12) }
  const m = foot[2] || foot[0]; if (m) for (let i = 0; i < 14; i++) add(m, -11 + i * 1.6, -8.3 - (i % 2) * .7, 0, { march: 1 });
  return { f, l, big: cs };
}
/* f: army, w, h: size in real pixels, o: { t: seconds, mx, my: where the mouse is (-1 to 1), sx, sy: how far to move the picture (parts of its size), zoom, c: colour of the light from behind }. The picture lies in the lower left corner of the canvas it returns */
function title(f, w, h, o) {
  if (!hCast) hFloor(); if (!hCast || hCast.f !== f) hCast = castOf(f); const t = o.t, dt = clamp(t - (hCast.t || t), 0, .1), era = F[f].era; hCast.t = t; titleAt = performance.now(); uTime.value = t; setFlagYaw(.1); hRim.color.set(o.c); hSt.begin();
  for (const e of hCast.l) { if (e.march) { e.x += dt * .75; e.walk += dt * 5.5; if (e.x > 11.4) e.x -= 22.4 } unit(hSt, e, 1, { art: 1 }) }
  const T1 = (x, z, k) => tower(hSt, { x, y: z, s: 0, f, tower: k, hp: 1, mhp: 1, active: true }, era, .55, [1, 1, 1, 1], 0); T1(-2.9, -10.4, 'hq'); T1(4.4, -11, 'out'); T1(-9.6, -11, 'out');
  const S = SCEN[era], R = rng(5); for (let i = 0; i < 22; i++) prop(hSt, S.far[i % S.far.length], -13 + i * 1.25, -13 - R() * 2.5, R() * 6, 1.1 + R() * .5); hSt.end();
  hCam.aspect = w / h; hCam.fov = 27; const z = 9.8 * (o.zoom || 1); hCam.position.set(sin(t * .16) * .4 + o.mx * .7, 1.05 - o.my * .2 + sin(t * .23) * .05, z); hCam.lookAt(0, 1.3, 0); hCam.setViewOffset(w, h, -w * o.sx, -h * o.sy, w, h); hCam.updateProjectionMatrix();
  if (cvs.width < w || cvs.height < h) { grown = true; gl.setSize(Math.ceil(w / PR), Math.ceil(h / PR), false) } gl.setViewport(0, 0, w / PR, h / PR); gl.setScissor(0, 0, w / PR, h / PR); gl.setScissorTest(true); gl.setClearColor('#000000', 0); gl.shadowMap.needsUpdate = true; gl.render(hScene, hCam); gl.setScissorTest(false); return cvs;
}

/* Behind the pages of Quick battle and Sandbox: the map of the battle in the evening light, seen from your end. Your deck stands there and looks at you, the towers or the first wave of the enemy wait at the other end.
   q: { me, foe, deck: cards, foes: cards of the wave }, o like in title(). The match that follows finds the land ready, and draw() puts the light and the sun's camera back (lent) */
const DAY = [sun.color.getHex(), sun.intensity, sky.intensity], lCam = new T.PerspectiveCamera(30, 1, .5, 140); let lent = false, lRow = null, lNew = 0, lN = 0;
function rowsOf(q) {
  const R = rng(9), l = []; let id = 1; const add = (c, f, s, x, z, hd, o) => { const e = { x, y: z, r: c.r || (c.t === 'bldg' ? .9 : .35), walk: R() * 6, atkT: 0, hd, aim: hd, s, f: c.f || f, c: c.id, id: id++, hp: 1, mhp: 1, dep: 0, k: c.t === 'bldg' ? 'b' : 't', st: {}, ...o }; l.push(e) }, squad = (c, f, s, x, z, hd, n) => { for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + .6, r = n > 1 ? .34 + n * .07 : 0; add(c, f, s, x + cos(a) * r, z + sin(a) * r, hd + (R() - .5) * .16) } };
  const T0 = q.deck.filter(c => c.t === 'troop'), big = c => c.L.v || c.L.cav || BIGM[c.L.m], lead = T0.find(c => c.L.hero) || T0.find(c => c.sig && !c.air && !c.ship) || T0.find(c => !c.air && !c.ship && !c.dig) || T0[0], rest = T0.filter(c => c !== lead), foot = rest.filter(c => !big(c) && !c.air && !c.ship), veh = rest.filter(c => big(c) && !c.air && !c.ship), side = [1, -1, 2, -2, 3, -3, 4, -4];
  if (lead) squad(lead, q.me, 0, lead.L.v ? 8.2 : 7.4, 9, PI + (lead.L.v ? .5 : .12), lead.L.hero || big(lead) ? 1 : Math.min(3, D.count(q.me, lead)));
  foot.forEach((c, i) => squad(c, q.me, 0, 8.6 + (Math.abs(side[i]) - 1) * .7, 9 + side[i] * 1.75, PI + side[i] * .07, Math.min(4, D.count(q.me, c)))); veh.forEach((c, i) => squad(c, q.me, 0, 10.6 + (i >> 1) * 1.7, 9 + side[i % 2] * (foot.length > 3 ? 3.3 : 2.1) + side[i % 2] * (i >> 1) * 1.6, PI + side[i % 2] * .45, Math.min(2, D.count(q.me, c))));
  rest.filter(c => c.air).forEach((c, i) => add(c, q.me, 0, 11.6 + i, 9 + side[i] * 2.7, PI + side[i] * .3)); rest.filter(c => c.ship).forEach((c, i) => add(c, q.me, 0, 16, 9 + side[i] * -2.6, PI / 2 * (i % 2 ? 1 : -1) + .001)); q.deck.filter(c => c.t === 'bldg').forEach((c, i) => add(c, q.me, 0, 12.8, 9 + side[i] * 4.4, PI));
  (q.foes || []).forEach((c, i, a) => { for (let k = 0; k < 4; k++) add(c, q.foe, 1, 19.5 + i * 2.4 + (k % 2) * .5, 9 + (k - 1.5) * 1.25 + (i % 2) * .5, PI, { march: 1 }) });
  return l;
}
function lineup(q, w, h, o) {
  const id = [q.me, q.foe, q.deck.map(c => c.key), (q.foes || []).map(c => c.key)].join(), eras = [F[q.me].era, F[q.foe].era], key = landKey(eras, {}), t = o.t, tall = w / h < .95; if (!lRow || lRow.id !== id) { lRow = rowsOf(q); lRow.id = id; lNew = 3 } titleAt = performance.now(); uTime.value = t;
  sun.position.set(16 - 15, 27, 9 + 13); sun.target.position.set(16, 0, 9); if (key !== mapId) { mapId = key; buildMap(eras); lNew = 3 } if (!lent) lNew = 3; lent = true; lastM = null; setLite(false); setFlagYaw(-PI / 2); sun.color.set('#ffc08a'); sun.intensity = 2.5; sky.intensity = .85; sun.position.set(16 - 22, 19, 9 - 15);
  { const c = sun.shadow.camera; c.left = -17; c.right = 17; c.bottom = -12; c.top = 14; c.near = 1; c.far = 70; c.updateProjectionMatrix(); if (sun.shadow.mapSize.x < 1024) { sun.shadow.mapSize.set(1536, 1536); sun.shadow.map?.dispose(); sun.shadow.map = null } }
  dyn.begin(); for (const [x, z, k = 1] of mills) dyn.put('sc_vanes', model('sc_vanes', M.vanes), 's', at(null, x, 1.75 * k, z + .62 * k, -PI / 2, 0, t * .5, k));
  for (let s = 0; s < 2; s++) for (const p of D.TWN[s]) if (s || p.k !== 'hq') tower(dyn, { x: p.x, y: p.y, s, f: s ? q.foe : q.me, tower: p.k, hp: 1, mhp: 1, active: true }, eras[s], s ? PI : 0, [1, 1, 1, 1], t);
  for (const e of lRow) unit(dyn, e, 1, { art: 1 }); dyn.end(); cloudUp(false);
  const z = o.zoom || 1; lCam.aspect = w / h; lCam.fov = tall ? 46 : 33; lCam.position.set(7.6 - (tall ? 15.5 : 9.6) * z + sin(t * .2) * .2, (tall ? 8.4 : 5.6) * z - o.my * .3, 9 + sin(t * .16) * .5 + o.mx * .8); lCam.lookAt(tall ? 15 : 13.4, .2, 9); lCam.setViewOffset(w, h, -w * o.sx, -h * o.sy, w, h); lCam.updateProjectionMatrix();
  if (cvs.width < w || cvs.height < h) { grown = true; gl.setSize(Math.ceil(w / PR), Math.ceil(h / PR), false) } gl.setViewport(0, 0, w / PR, h / PR); gl.setScissor(0, 0, w / PR, h / PR); gl.setScissorTest(true); gl.setClearColor('#000000', 0); if (lNew-- > 0 || ++lN % 4 === 0) gl.shadowMap.needsUpdate = true; gl.render(scene, lCam); gl.setScissorTest(false); return cvs;
}
/* the map of Crossroads */
const relief = window.EraRelief({ ...kit, M, snap, F });
/* While you are in the menu the graphics chip gets its programs for the battle, so the first frame does not have to wait for them */
let readied = false;
function ahead() {
  if (readied || lastM) return; readied = true; dyn.begin(); fx0((k, g, mat) => dyn.put(k, g, mat, at(null, 0, -400, 0))); for (const k of ['s', 'p', 'g1', 'g2']) dyn.put('ready', ball(), k, at(null, 0, -400, 0)); dyn.end();
  const gm = groundMat(); gm.map = MAT.flag.map; gm.side = T.DoubleSide; const l = [gm, water, lakeMat, rivMat].map(m => { const q = new T.Mesh(new T.PlaneGeometry(1, 1), m); q.receiveShadow = true; scene.add(q); return q }); gl.compile(scene, cam); for (const q of l) scene.remove(q);
}

const api = {
  /* is this picture made already? Without a card: an army's portrait */
  has: (c, f, s) => !c ? cache.has('por' + f) : cache.has(c.t === 'tower' ? 'tw' + f + c.era + s : c.t === 'spell' ? 'sp' + c.L.sp + F[f].era + s : f + c.id + s + (c.solo ? '1' : '')),
  world: relief, lineup, hasMap: (era, p, T0) => cache.has(mapCk(era, T0, p)), mapParts,
  shot: (c, f) => c.t === 'tower' ? towerShot(f, c.era, 0) : c.t === 'spell' ? spellShot(c.L.sp, F[f].era, 0) : cardShot(f, c, 0), ahead,
  canvas: cvs, resize, frameCam, project: proj, pick, look, get pad() { return PAD }, draw, tick, fx, flame, intercept, cardShot, towerShot, mapShot, spellShot, portrait, title, topH: e => topH(e) + footH(e) + (e.dep > 0 && !e.tower && CARD(e.f, e.c).para ? e.dep * 3 : 0), adapt: true, get K() { return K }, get PR() { return PR }, setView(v) { if (v !== vert) { vert = v; P = []; DEC = [] } }, detail: () => [dyn, fixed, aSt].map(q => [...q.b].map(([k, v]) => [k, v.n, (v.mesh.geometry.index ? v.mesh.geometry.index.count : v.mesh.geometry.attributes.position.count) / 3 | 0]).sort((a, b) => b[1] * b[2] - a[1] * a[2]).slice(0, 14).join(' ')), stats: () => ({ calls: gl.info.render.calls, tris: gl.info.render.triangles, pr: PR, shadows: sun.castShadow, tier, locked }), pace, setTier
};
return api;
};
