/* All sounds of the game. The effects are not downloaded: each is worked out here once, in small steps after the first tap, and then only played back. The theme is music/theme.mp3.

   EraSound() returns
     wake()                  call on a tap or key: browsers allow sound only from then on
     live                    sound can be heard. While it is false, play() costs nothing
     play(name, vol, pan, rate)   one effect. The same one twice in a moment, or too many at once, is left out
     scene(battle)           the theme is softer during a battle
     sleep(on)               silence while the player is away
     music, fx, mute         volumes from 0 to 1, and mute; set(key, value) changes and saves them
     names                   every effect there is
     credit                  who made the theme, if it is a song by somebody else

   SONG is the theme. from and to (seconds): the part that goes round, for a loop without a gap; leave both out to play the whole file again and again. To use another song, put its file into music/
   and change SONG. Only use music you are allowed to use, and name its maker (by, title, link): the credit is shown in Settings. */
(root => {
const SONG = { src: 'music/theme.mp3', from: .5, to: 122.2139, title: '', by: '', link: '' };
const GAP = { laser: .1, beam: .3, zap: .14, shield1: .16, mg: .19, launch: .14, rifle: .1, bow: .09, blade: .09, fall: .12 }; /* seconds before the same effect may be heard again */
const SR = 32000, MAXV = 16, PI2 = Math.PI * 2;
let seed = 7; const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed / 2147483648 };
const mix = (a, b, q) => a * Math.pow(b / a, q);

/* building blocks. o: the sound so far, t: start, d: length, g: strength, tc: how fast it fades, at: how fast it starts */
const env = (t, d, at, tc) => (t < at ? t / at : Math.exp(-(t - at) / tc)) * Math.min(1, (d - t) / .012);
/* wind, bangs, dust: noise under a falling (or rising) ceiling f0 to f1, above the floor hp */
const hiss = (o, t, d, g, f0, f1, hp = 0, at = .002, tc = d / 4) => {
  let a = 0, b = 0, h = 0; const n = Math.min(o.length - (t * SR | 0), d * SR | 0), i0 = t * SR | 0, H = hp ? 1 - Math.exp(-PI2 * hp / SR) : 0;
  let k = 0; for (let i = 0; i < n; i++) { if (!(i & 63)) k = 1 - Math.exp(-PI2 * mix(f0, f1, i / n) / SR); a += (rnd() - a) * k; b += (a - b) * k; h += (b - h) * H; o[i0 + i] += (b - h) * g * 1.6 * env(i / SR, d, at, tc) } };
const tone = (o, t, d, f0, f1, g, tc = d / 4, at = .003, w = Math.sin) => {
  let p = 0, w0 = PI2 * f0 / SR; const n = Math.min(o.length - (t * SR | 0), d * SR | 0), i0 = t * SR | 0, st = Math.pow(f1 / f0, 1 / n);
  for (let i = 0; i < n; i++) { p += w0; w0 *= st; o[i0 + i] += w(p) * g * env(i / SR, d, at, tc) } };
/* a soft brass or motor sound: a few overtones, fewer of them the higher cut is not. wob: wobble in Hz and depth */
const WAVE = {}, wave = cut => { if (WAVE[cut]) return WAVE[cut]; const w = WAVE[cut] = new Float32Array(2049); for (let i = 0; i < 2049; i++) for (let k = 1; k <= cut; k++) w[i] += Math.sin(PI2 * i / 2048 * k) / k; return w };
const reed = (o, t, d, f, g, cut = 6, at = .03, wob = 0, dep = 0, rough = 0) => {
  let p = 0; const n = Math.min(o.length - (t * SR | 0), d * SR | 0), i0 = t * SR | 0, F = typeof f === 'function' ? f : () => f, w = wave(cut); let st = 0;
  for (let i = 0; i < n; i++) { const s = i / SR; if (!(i & 15)) st = 2048 * F(i / n) * (1 + dep * Math.sin(PI2 * wob * s)) / SR; p += st; if (p >= 2048) p -= 2048; const j = p | 0; let v = w[j] + (w[j + 1] - w[j]) * (p - j); if (rough) v *= 1 - rough + rough * Math.abs(rnd());
    o[i0 + i] += v * g * Math.min(1, s / at) * Math.min(1, (d - s) / Math.min(.12, d / 3)) } };
/* struck metal: tones that do not fit together */
const clang = (o, t, g, f, tc, parts = [1, 1.51, 2.27, 2.94, 3.76, 4.83]) => parts.forEach((p, i) => f * p < SR / 2.2 && tone(o, t, tc * 6, f * p, f * p * .995, g / (1 + i * .5), tc / (1 + i * .3), .001));
/* a string let go */
const pluck = (o, t, d, f, g, damp = .985) => { const N = SR / f | 0, r = Array.from({ length: N }, rnd), i0 = t * SR | 0, n = Math.min(o.length - i0, d * SR | 0); let l = 0; for (let i = 0; i < n; i++) { const j = i % N, v = r[j]; r[j] = l = (v + l) / 2 * damp; o[i0 + i] += v * g * Math.min(1, (n - i) / 400) } };
/* the sound comes back from the hills */
const echo = (o, dt, g, k = 3) => { const n = dt * SR | 0, s = o.slice(); for (let r = 0; r < k; r++) { let a = 0; for (let i = n * (r + 1); i < o.length; i++) { a += (s[i - n * (r + 1)] - a) * .18; o[i] += a * g * Math.pow(.45, r) } } };
const thud = (o, t, g, f = 130) => { tone(o, t, .16, f, f * .4, g, .04); tone(o, t, .06, f * 5, f * 2.2, g * .4, .014, .001); hiss(o, t, .07, g * .5, 900, 300) };
const crack = (o, t, g, k = 1) => { hiss(o, t, .11 * k, g, 9500, 1400, 300, .001, .02 * k); tone(o, t, .07, 420, 90, g * .6, .018, .001) };
const tri = p => Math.asin(Math.sin(p)) * .64;

/* a horn section: three players a hair apart, soft at the edges */
const brass = (o, t, d, f, g, cut = 5) => { for (const k of [.996, 1, 1.0045]) reed(o, t, d, f * k, g / 2.4, cut, .045, 5.2, .004) };
/* louder in the middle, quiet at both ends */
const swell = (o, up, down) => { const n = o.length; for (let i = 0; i < n; i++) { const s = i / SR; o[i] *= Math.min(1, s / up) * Math.min(1, (n / SR - s) / down) } };

/* the effects: length in seconds and how each is put together */
const FX = {
  /* blades, points and blunt weapons */
  blade: [.4, o => { hiss(o, 0, .1, .5, 5200, 1700, 1100, .02, .03); clang(o, .045, .3, 1420, .055) }],
  knife: [.22, o => { hiss(o, 0, .07, .5, 6500, 2600, 1800, .012, .02); clang(o, .03, .16, 2300, .025) }],
  twin: [.45, o => { hiss(o, 0, .1, .5, 5600, 1900, 1200, .02, .03); clang(o, .04, .26, 1560, .05); clang(o, .13, .3, 1240, .06) }],
  axe: [.42, o => { hiss(o, 0, .14, .6, 2600, 700, 300, .05, .04); thud(o, .08, .9, 150); clang(o, .085, .14, 720, .05) }],
  spear: [.26, o => { hiss(o, 0, .08, .4, 3800, 1200, 700, .02, .03); tone(o, .04, .1, 300, 130, .7, .025); clang(o, .045, .1, 980, .03) }],
  club: [.24, o => thud(o, .02, 1, 140)],
  shields: [.4, o => { for (const [t, f] of [[0, 460], [.07, 520], [.15, 430]]) { thud(o, t, .5, 190); clang(o, t, .16, f, .05) } }],
  /* bows and things thrown */
  bow: [.32, o => { pluck(o, 0, .2, 165, .7, .95); hiss(o, .02, .2, .35, 4200, 1300, 900, .03, .06) }],
  xbow: [.3, o => { crack(o, 0, .3, .5); pluck(o, .004, .2, 105, .9, .93); hiss(o, .02, .14, .3, 5200, 1700, 1100, .02, .04) }],
  throw: [.28, o => hiss(o, 0, .26, .9, 1100, 3600, 500, .1, .05)],
  sling: [.34, o => { hiss(o, 0, .22, .6, 700, 2400, 250, .1, .05); thud(o, .02, .4, 210) }],
  catapult: [.6, o => { for (const t of [0, .06, .11]) tone(o, t, .05, 700, 480, .3, .01, .001); thud(o, .15, 1, 125); pluck(o, .15, .22, 96, .5, .93); hiss(o, .16, .4, .7, 600, 2300, 200, .14, .09) }],
  raven: [.5, o => { hiss(o, 0, .3, .5, 900, 2600, 400, .12, .06); for (const t of [.05, .26]) reed(o, t, .15, q => 760 - 190 * q, .28, 7, .015, 48, .1, .6) }],
  /* powder and shot */
  musket: [.6, o => { hiss(o, 0, .3, 1, 6200, 500, 90, .001, .05); tone(o, 0, .16, 170, 48, .9, .04, .001); echo(o, .09, .5) }],
  rifle: [.45, o => { crack(o, 0, 1); hiss(o, .01, .4, .16, 2600, 500, 200, .01, .09); echo(o, .07, .3, 1) }],
  sniper: [1, o => { crack(o, 0, 1, 1.6); tone(o, 0, .2, 150, 45, .6, .05, .001); hiss(o, .01, .95, .3, 2400, 300, 150, .01, .22); echo(o, .19, .4, 2) }],
  mg: [.34, o => { for (const t of [0, .078, .156]) crack(o, t, .9, .7); echo(o, .05, .3, 2) }],
  cannon: [.95, o => { tone(o, 0, .5, 125, 34, 1, .12, .001); hiss(o, 0, .4, 1, 3400, 220, 0, .001, .08); echo(o, .12, .6) }],
  bigcannon: [1.4, o => { tone(o, 0, .8, 95, 24, 1.1, .2, .001); hiss(o, 0, .6, 1, 2600, 150, 0, .002, .13); echo(o, .17, .8) }],
  tankgun: [.9, o => { crack(o, 0, 1, 1.7); tone(o, 0, .12, 340, 62, 1, .03, .001); tone(o, .01, .22, 62, 46, .6, .06, .01); hiss(o, 0, .5, 1, 4200, 260, 0, .001, .08); hiss(o, .03, .8, .3, 1400, 300, 120, .02, .2) }],
  mortar: [.45, o => { tone(o, 0, .22, 260, 74, 1, .06, .004); hiss(o, 0, .14, .5, 1500, 300, 0, .004, .04) }],
  rocket: [.75, o => { crack(o, 0, .35); hiss(o, 0, .7, 1, 900, 4600, 200, .05, .22) }],
  salvo: [1.1, o => { for (const t of [0, .16, .32]) { hiss(o, t, .6, .75, 800, 4200, 200, .04, .17); thud(o, t, .4, 120) } }],
  launch: [1.1, o => { hiss(o, 0, 1.05, 1, 500, 3800, 80, .08, .32); tone(o, 0, .7, 70, 45, .7, .25, .03) }],
  flame: [.7, o => { hiss(o, 0, .68, 1, 2600, 900, 150, .09, .25); for (let i = 0; i < o.length; i++) o[i] *= .7 + .3 * Math.sin(i / SR * 160 + 2 * Math.sin(i / SR * 37)) }],
  bombs: [1.05, o => { tone(o, 0, .3, 1500, 700, .16, .4, .02); for (const [t, g] of [[.28, 1], [.42, .7]]) { tone(o, t, .4, 105, 32, g, .1, .001); hiss(o, t, .4, g, 2800, 220, 0, .001, .09) } }],
  /* what is hit */
  boom1: [.8, o => { tone(o, 0, .45, 100, 33, 1, .11, .001); hiss(o, 0, .55, 1, 2600, 190, 0, .001, .11); echo(o, .1, .4, 2) }],
  boom2: [1.5, o => { tone(o, 0, .9, 78, 23, 1.2, .22, .001); hiss(o, 0, 1, 1, 2100, 120, 0, .002, .22); for (let i = 0; i < 7; i++) hiss(o, .25 + i * .11, .05, .22, 3200, 900, 300); echo(o, .16, .5) }],
  collapse: [1.7, o => { tone(o, 0, .7, 84, 26, 1, .18, .002); hiss(o, 0, 1.4, .8, 1700, 200, 0, .01, .4); for (let i = 0; i < 9; i++) thud(o, .12 + i * .12 + rnd() * .04, .6 - i * .045, 120 + 60 * rnd()) }],
  fall: [.2, o => { tone(o, 0, .14, 120, 52, .8, .035); hiss(o, .01, .12, .4, 1200, 400) }],
  /* who comes onto the field */
  march: [.62, o => { for (let i = 0; i < 4; i++) { thud(o, i * .14, .7, 118); clang(o, i * .14 + .02, .06, 1700 + 260 * (i % 2), .018); hiss(o, i * .14 + .01, .05, .2, 5200, 2600, 1600) } }],
  boots: [.6, o => { for (let i = 0; i < 4; i++) { thud(o, i * .135, .8, 104); hiss(o, i * .135 + .015, .06, .35, 2400, 900, 300) } }],
  gallop: [.78, o => { for (const s of [0, .36]) for (const [t, g] of [[0, .7], [.09, .8], [.19, 1]]) { tone(o, s + t, .08, 330, 130, g * .8, .018, .001); hiss(o, s + t, .04, g * .35, 1800, 600) } }],
  trumpet: [.95, o => { reed(o, 0, .9, q => 330 + 270 * Math.sin(Math.min(1, q * 1.35) * 2.2), .34, 9, .05, 27, .05, .35) }],
  stomp: [.4, o => { tone(o, 0, .32, 82, 30, 1.1, .08, .002); tone(o, 0, .1, 430, 170, .5, .025, .001); hiss(o, 0, .25, .9, 1500, 300) }],
  engine: [1.15, o => { hiss(o, 0, 1.15, 1, 330, 420, 70, .01, 9); hiss(o, 0, 1.15, .3, 1500, 1100, 500, .01, 9); for (let i = 0; i < 13; i++) { const t = .03 + i * .083 + rnd() * .008; clang(o, t, .16 + .05 * rnd(), i % 2 ? 1650 : 2050, .016, [1, 1.43, 2.1]); hiss(o, t, .035, .55, 3200, 1300, 600) } swell(o, .22, .45) }],
  prop: [1.3, o => { for (const [f, g] of [[146, .3], [148.6, .3], [219, .22], [222.4, .2], [293, .16], [439, .08]]) tone(o, 0, 1.3, f * 1.03, f * .95, g, 9, .01); hiss(o, 0, 1.3, .55, 900, 600, 200, .01, 9); swell(o, .45, .6) }],
  jet: [1.3, o => { hiss(o, 0, .62, .9, 700, 5200, 300, .5, .5); hiss(o, .55, .72, .9, 4600, 350, 120, .05, .25); tone(o, .2, 1, 190, 80, .25, .5, .3) }],
  heli: [1, o => { for (let i = 0; i < 12; i++) { const g = Math.sin((i + 1) / 13 * Math.PI); hiss(o, i * .08, .07, g, 1100, 260, 40, .008, .02); tone(o, i * .08, .06, 92, 60, g * .8, .02) } }],
  drone: [.8, o => { for (const [f, g] of [[418, .3], [431, .26], [842, .14], [1260, .07]]) tone(o, 0, .8, f, f * 1.08, g, 9, .01, tri); hiss(o, 0, .8, .35, 2600, 2200, 1200, .01, 9); swell(o, .2, .35) }],
  wheels: [.8, o => { hiss(o, 0, .78, .8, 420, 330, 60, .01, 9); for (const [t, f] of [[.05, 240], [.24, 200], [.4, 255], [.58, 215]]) { tone(o, t, .07, f * 1.6, f, .6, .016, .001); hiss(o, t, .05, .5, 1900, 700, 200) } swell(o, .08, .25) }],
  splash: [.75, o => { hiss(o, 0, .3, .8, 700, 3800, 200, .1, .1); hiss(o, .18, .55, .7, 3600, 700, 300, .02, .14) }],
  build: [.52, o => { for (const t of [0, .17, .34]) { tone(o, t, .09, 520, 330, .7, .02, .001); thud(o, t, .55, 170) } }],
  squeal: [.5, o => { reed(o, 0, .22, q => 820 + 620 * Math.sin(q * 3.1), .3, 5, .02, 34, .05, .3); reed(o, .25, .22, q => 940 + 480 * Math.sin(q * 3.1), .28, 5, .02, 34, .05, .3) }],
  bark: [.42, o => { for (const t of [0, .2]) { reed(o, t, .11, q => 560 - 300 * q, .4, 8, .008, 60, .06, .5); hiss(o, t, .08, .3, 2600, 900, 300) } }],
  cry: [.6, o => { for (const t of [0, .26]) reed(o, t, .24, q => 1240 - 330 * q, .24, 4, .02, 26, .07, .2) }],
  air: [.7, o => hiss(o, 0, .68, 1, 1100, 650, 120, .15, .22)],
  /* tactic cards */
  volley: [1.1, o => { for (let i = 0; i < 9; i++) { const t = i * .07; pluck(o, t, .12, 150 + 9 * (i % 4), .3, .93); hiss(o, t, .32, .34, 1500, 4300, 700, .13, .06) } }],
  incoming: [1.1, o => { tone(o, 0, 1.05, 1750, 520, .4, .9, .1, tri); hiss(o, 0, 1.05, .3, 3200, 1200, 700, .4, .5) }],
  fire: [1, o => { hiss(o, 0, .98, .9, 2100, 800, 120, .15, .35); for (let i = 0; i < 12; i++) hiss(o, .08 + i * .07 + rnd() * .02, .02, .5, 7000, 3000, 1200) }],
  plague: [1.3, o => { hiss(o, 0, 1.3, .8, 500, 900, 180, .01, 9); for (const [f, g] of [[311, .22], [329.6, .2], [466, .1]]) tone(o, 0, 1.3, f, f * .92, g, 9, .01); swell(o, .5, .6) }],
  drums: [1, o => { for (const [t, g] of [[0, 1], [.2, .6], [.3, .7], [.5, 1], [.7, .8], [.8, 1]]) { tone(o, t, .22, 128, 62, g, .06, .002); tone(o, t, .08, 620, 280, g * .4, .02, .001); hiss(o, t, .06, g * .6, 2200, 600) } }],
  thunder: [1.9, o => { hiss(o, 0, .2, 1, 9000, 900, 200, .001, .04); hiss(o, .04, 1.8, 1, 900, 110, 0, .02, .5); for (const t of [.2, .5, .85]) tone(o, t, .5, 60, 31, .5, .14, .04) }],
  choir: [1.6, o => { for (const [f, g] of [[220, .3], [277.2, .24], [329.6, .24], [440, .2], [659.3, .08]]) reed(o, 0, 1.55, f, g, 2, .35, 5, .006) }],
  coins: [.55, o => { for (const [t, f] of [[0, 2100], [.09, 2550], [.17, 2300], [.28, 2900]]) clang(o, t, .22, f, .05, [1, 1.5, 2.6]) }],
  dig: [.6, o => { for (const t of [0, .2, .4]) { hiss(o, t, .13, .7, 2300, 700, 250, .03, .04); thud(o, t + .08, .5, 100) } }],
  pills: [.5, o => { for (const [t, f] of [[0, 440], [.09, 587], [.18, 880]]) tone(o, t, .22, f, f * 1.01, .35, .07, .005, tri) }],
  wind: [1.7, o => { hiss(o, 0, 1.65, 1, 500, 1500, 250, .7, .5); hiss(o, .3, 1.2, .5, 2500, 1300, 900, .5, .3) }],
  cyber: [.62, o => { for (let i = 0; i < 8; i++) tone(o, i * .07, .06, [880, 1320, 660, 1760, 990, 1480, 740, 370][i], [900, 1300, 640, 1700, 1010, 1500, 700, 180][i], .3, .05, .002, p => Math.sign(Math.sin(p)) * .6) }],
  /* the age to come. Everything falls or rings, nothing hums low */
  laser: [.24, o => { tone(o, 0, .2, 2300, 520, .8, .05, .002, tri); hiss(o, 0, .06, .4, 8000, 2600, 1600, .001, .015) }],
  plasma: [.55, o => { tone(o, 0, .34, 980, 190, .8, .09, .003, tri); hiss(o, 0, .3, .8, 4200, 700, 300, .002, .07); tone(o, 0, .18, 210, 80, .6, .05, .002); echo(o, .08, .3, 1) }],
  rail: [.95, o => { tone(o, 0, .12, 900, 3600, .3, .2, .03, tri); crack(o, .11, 1, 1.3); tone(o, .11, .5, 3100, 700, .35, .12, .001, tri); hiss(o, .11, .7, .4, 6000, 900, 500, .004, .16); echo(o, .16, .4, 2) }],
  saber: [.38, o => { hiss(o, 0, .16, .6, 2400, 6200, 900, .06, .05); tone(o, 0, .3, 620, 980, .3, .08, .04, tri); clang(o, .09, .2, 1900, .04) }],
  claw: [.3, o => { clang(o, .02, .3, 760, .035, [1, 1.37, 2.13, 3.4]); thud(o, .02, .7, 190); hiss(o, .02, .06, .4, 5200, 1700, 700) }],
  zap: [.42, o => { for (let i = 0; i < 9; i++) hiss(o, i * .035 + rnd() * .008, .03, .9 - i * .07, 9000, 3000, 1100, .001, .008); tone(o, 0, .2, 1700, 420, .3, .05, .001, tri) }],
  beam: [.5, o => { tone(o, 0, .5, 1180, 1420, .3, 9, .04, tri); tone(o, 0, .5, 1773, 2130, .16, 9, .04); hiss(o, 0, .5, .3, 7000, 5200, 2600, .04, 9); swell(o, .08, .25) }],
  emp: [1, o => { tone(o, 0, .7, 2600, 130, .6, .2, .004, tri); hiss(o, 0, .5, .9, 7000, 500, 200, .002, .12); for (let i = 0; i < 6; i++) hiss(o, .25 + i * .09 + rnd() * .03, .03, .5, 8000, 3500, 1500, .001, .008); tone(o, 0, .3, 160, 50, .8, .07, .002) }],
  well: [1.5, o => { tone(o, 0, 1.1, 240, 1300, .35, 9, .5); tone(o, 0, 1.1, 361, 1950, .18, 9, .5); hiss(o, 0, 1.15, .7, 500, 4200, 250, .8, 9); tone(o, 1.12, .36, 190, 48, 1, .09, .002); hiss(o, 1.12, .36, 1, 4200, 400, 100, .001, .08) }],
  nano: [1.1, o => { for (let i = 0; i < 46; i++) hiss(o, i * .022 + rnd() * .01, .018, .5 + rnd() * .3, 9000, 5000, 2600, .001, .006); for (const f of [1480, 1571, 1661]) tone(o, 0, 1.1, f, f * 1.12, .12, 9, .1, tri); swell(o, .25, .5) }],
  shield0: [.7, o => { for (const [t, f] of [[0, 2350], [.03, 3100], [.07, 1800], [.12, 2700]]) clang(o, t, .24, f, .07, [1, 1.43, 1.93]); tone(o, 0, .4, 1500, 260, .5, .1, .002, tri); hiss(o, 0, .3, .6, 9000, 2500, 1200, .001, .06) }],
  shield1: [.22, o => { tone(o, 0, .2, 1320, 1180, .5, .05, .001); tone(o, 0, .2, 1985, 1760, .3, .035, .001); hiss(o, 0, .04, .4, 6000, 3000, 1500, .001, .01) }],
  jet0: [.7, o => { hiss(o, 0, .66, 1, 1400, 5200, 350, .05, .2); tone(o, 0, .4, 260, 520, .2, .15, .05, tri) }],
  land0: [.4, o => { thud(o, 0, 1, 130); hiss(o, 0, .28, .7, 2400, 500, 150, .002, .07); clang(o, .01, .14, 640, .04) }],
  robot: [.55, o => { for (const [t, f, g] of [[0, 620, 930], [.13, 930, 760], [.26, 760, 1240]]) tone(o, t, .1, f, g, .34, .06, .006, tri); for (const t of [.02, .19, .36]) { clang(o, t, .16, 1150, .02, [1, 1.6, 2.7]); thud(o, t, .35, 170) } }],
  mechst: [.95, o => { for (const t of [0, .42]) { tone(o, t, .34, 105, 42, 1, .08, .002); clang(o, t + .01, .24, 430, .06, [1, 1.41, 2.2, 3.1]); hiss(o, t, .2, .7, 1800, 400) ; tone(o, t + .16, .2, 540, 760, .2, .1, .05, tri) } }],
  /* calls to arms, one for every age, and the end of a battle */
  horn: [1.3, o => { brass(o, 0, .44, 293.7, .3); brass(o, .38, .84, 440, .32); brass(o, .38, .84, 293.7, .16, 3); echo(o, .11, .3, 2) }],
  bugle: [.95, o => { for (const [t, d, f] of [[0, .13, 392], [.14, .13, 392], [.28, .16, 523.3], [.45, .46, 659.3]]) reed(o, t, d, f, .26, 8, .015, 6, .004); echo(o, .09, .25, 2) }],
  siren: [1.5, o => { reed(o, 0, 1.45, q => 300 + 330 * Math.sin(q * Math.PI), .3, 6, .15) }],
  alarm: [.8, o => { for (let i = 0; i < 3; i++) { reed(o, i * .25, .12, 740, .22, 5, .01); reed(o, i * .25 + .12, .12, 560, .22, 5, .01) } }],
  pulse: [1.3, o => { for (const [t, f] of [[0, 293.7], [.14, 440], [.28, 587.3], [.42, 880]]) { tone(o, t, .75, f, f, .3, .28, .02, tri); tone(o, t, .75, f * 2.003, f * 2, .12, .2, .02) } brass(o, .42, .85, 440, .2, 4); hiss(o, .3, .9, .2, 1200, 6500, 800, .3, .3); echo(o, .12, .35, 2) }],
  win: [2.1, o => { for (const [t, d, f] of [[0, .2, 293.7], [.2, .2, 370], [.4, .2, 440], [.6, 1.4, 587.3]]) brass(o, t, d + .05, f, .28, 6); for (const f of [370, 440]) brass(o, .6, 1.4, f, .14, 4); for (const t of [0, .2, .4, .6]) tone(o, t, .3, 120, 58, .6, .07, .002); echo(o, .13, .3, 2) }],
  lose: [2.1, o => { for (const [t, d, f] of [[0, .45, 440], [.45, .45, 349.2], [.9, 1.1, 293.7]]) { brass(o, t, d + .06, f, .28, 4); tone(o, t, d + .06, f / 2, f / 2, .22, 2, .05) } tone(o, .9, .8, 76, 42, .6, .16, .005) }]
};

/* what is mostly deep: driven harder, or a phone's small speaker would swallow it */
const DEEP = new Set('club axe stomp mortar cannon bigcannon tankgun musket boom1 boom2 bombs collapse fall march boots drums thunder heli build mechst land0'.split(' '));
const LOUD = SR * .06 | 0;
/* the part of a sound a small speaker can play, and how loud a sound is where it is loudest */
const high = (o, n) => { const K = 1 - Math.exp(-PI2 * 480 / SR), h = new Float32Array(n); let a = 0, b = 0; for (let i = 0; i < n; i++) { a += (o[i] - a) * K; const v = o[i] - a; b += (v - b) * K; h[i] = v - b } return h };
const loud = (o, n) => { let m = 1e-4; for (let i = 0; i < n; i += LOUD) { let e = 0; const j1 = Math.min(n, i + LOUD); for (let j = i; j < j1; j++) e += o[j] * o[j]; m = Math.max(m, Math.sqrt(e / LOUD)) } return m };
/* one effect as numbers. Long tones and short bangs, deep and bright ones come out about equally loud to the ear */
function render(k) {
  const [d, f] = FX[k], n = Math.ceil(d * SR), o = new Float32Array(n); f(o); let top = 1e-4; for (const v of o) top = Math.max(top, Math.abs(v)); const D = DEEP.has(k) ? 3 : 1.1, q = 1 / Math.tanh(D); for (let i = 0; i < n; i++) o[i] = Math.tanh(o[i] / top * D) * q;
  let h = high(o, n), m = loud(h, n); const up = Math.min(6, .17 / m - 1); if (up > 0) { for (let i = 0; i < n; i++) o[i] = Math.tanh(o[i] * .75 + h[i] * up); m = loud(high(o, n), n) }
  top = 1e-4; for (const v of o) top = Math.max(top, Math.abs(v)); const g = Math.min(.95 / top, .24 / Math.hypot(m, loud(o, n) * .5)), e = Math.min(n, 300); for (let i = 0; i < n; i++) o[i] *= g * Math.min(1, (n - i) / e); return o }

function EraSound() {
  let C = null, FXG, MUG, tune = null, tag = null, on = 0, far = false, battle = false, started = false; const B = {}, last = {}, live = new Set();
  const keep = () => { try { localStorage.setItem('ec-snd', JSON.stringify({ music: me.music, fx: me.fx, mute: me.mute })) } catch {} }, num = (v, d) => Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : d;
  let was = {}; try { was = JSON.parse(localStorage.getItem('ec-snd')) || {} } catch {}
  const level = () => (me.mute ? 0 : me.music * me.music * (battle ? .5 : .9));
  const turn = () => { if (!C) return; const t = C.currentTime; FXG.gain.setTargetAtTime(me.mute ? 0 : me.fx * me.fx * 1.3, t, .03); MUG.gain.setTargetAtTime(level(), t, .25); if (tag) { tag.volume = Math.min(1, level()); if (level() > 0 && !far) tag.play().catch(() => {}); else tag.pause() } else if (level() > 0) band() };
  /* the theme starts when somebody first wants to hear it */
  const band = async () => { if (started || !C) return; started = true;
    try { const f = await (await fetch(SONG.src)).arrayBuffer(), A = root.OfflineAudioContext || root.webkitOfflineAudioContext, b = await new A(2, 1, 24000).decodeAudioData(f);
      tune = C.createBufferSource(); tune.buffer = b; tune.loop = true; if (SONG.to) { tune.loopStart = SONG.from; tune.loopEnd = SONG.to } tune.connect(MUG); tune.start(0, SONG.from || 0); me.ready = true }
    catch { tag = new Audio(SONG.src); tag.loop = true; tag.volume = Math.min(1, level()); tag.play().then(() => me.ready = true).catch(() => {}); if (far || level() <= 0) tag.pause() } }; /* opened as a file from the disk */
  /* the effects are worked out one at a time, with a pause for the picture in between */
  const warm = l => { const k = l.shift(); if (!k) { me.warm = true; return } const t = Date.now(); if (!B[k]) { const a = render(k); B[k] = C.createBuffer(1, a.length, SR); B[k].copyToChannel(a, 0) } setTimeout(warm, Math.max(20, (Date.now() - t) * 2), l) };
  const me = {
    music: num(was.music, .5), fx: num(was.fx, .7), mute: !!was.mute, names: Object.keys(FX), render, ready: false, warm: false, credit: SONG.by ? SONG : null,
    get live() { return !!C && C.state === 'running' && !me.mute && me.fx > 0 && !far }, get voices() { return live.size },
    wake() {
      if (!C) { const A = root.AudioContext || root.webkitAudioContext; if (!A) return; try { C = new A({ latencyHint: 'interactive' }) } catch { return }
        const L = C.createDynamicsCompressor(); L.threshold.value = -16; L.ratio.value = 6; L.attack.value = .004; L.release.value = .18; L.connect(C.destination); FXG = C.createGain(); MUG = C.createGain(); FXG.gain.value = MUG.gain.value = 0; FXG.connect(L); MUG.connect(L); turn(); setTimeout(warm, 60, Object.keys(FX)) }
      if (C.state !== 'running' && !far) { const p = C.resume(); if (p) p.catch(() => {}) } },
    play(k, vol = 1, pan = 0, rate = 1) {
      if (!me.live || !B[k]) return false; const t = C.currentTime; if (t - (last[k] || -1) < (GAP[k] || .07) || live.size >= MAXV || t - on < .012 && vol < .5) return false; last[k] = on = t;
      const a = C.createBufferSource(), g = C.createGain(); a.buffer = B[k]; a.playbackRate.value = rate * (.94 + Math.random() * .12); g.gain.value = vol * (1 - live.size / MAXV * .45); a.connect(g);
      if (pan && C.createStereoPanner) { const p = C.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(FXG) } else g.connect(FXG); live.add(a); a.onended = () => live.delete(a); a.start(); return true },
    scene(v) { if (battle !== !!v) { battle = !!v; turn() } },
    sleep(v) { far = !!v; if (!C) return; if (far) { C.suspend().catch(() => {}); if (tag) tag.pause() } else { C.resume().catch(() => {}); turn() } },
    set(k, v) { me[k] = k === 'mute' ? !!v : num(+v, .5); keep(); turn() }
  };
  return me;
}
root.EraSound = EraSound;
})(typeof window !== 'undefined' ? window : globalThis);
