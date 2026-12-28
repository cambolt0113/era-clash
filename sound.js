/* All sounds of the game. Nothing is downloaded: every effect is worked out here once, in small steps after the first tap, and then only played back.

   EraSound() returns
     wake()                  call on a tap or key: browsers allow sound only from then on
     live                    sound can be heard. While it is false, play() costs nothing
     play(name, vol, pan, rate)   one effect. The same one twice in a moment, or too many at once, is left out
     scene(battle)           the theme is softer during a battle
     sleep(on)               silence while the player is away
     music, fx, mute         volumes from 0 to 1, and mute; set(key, value) changes and saves them
     names                   every effect there is
     credit                  who made the theme, if it is a song by somebody else

   To use a recorded theme, put the file next to this one and fill in SONG. Only use music you are allowed to use, and name its maker: the credit is shown in Settings. */
(root => {
const SONG = { src: '', title: '', by: '', link: '' };
const GAP = { mg: .19, launch: .14, rifle: .1, bow: .09, blade: .09, fall: .12 }; /* seconds before the same effect may be heard again */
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
  catapult: [.6, o => { reed(o, 0, .16, q => 95 + 60 * q, .16, 9, .02, 31, .12, .4); thud(o, .15, 1, 105); pluck(o, .15, .3, 62, .7, .97); hiss(o, .16, .35, .4, 500, 1900, 150, .14, .07) }],
  raven: [.5, o => { hiss(o, 0, .3, .5, 900, 2600, 400, .12, .06); for (const t of [.05, .26]) reed(o, t, .15, q => 760 - 190 * q, .28, 7, .015, 48, .1, .6) }],
  /* powder and shot */
  musket: [.6, o => { hiss(o, 0, .3, 1, 6200, 500, 90, .001, .05); tone(o, 0, .16, 170, 48, .9, .04, .001); echo(o, .09, .5) }],
  rifle: [.45, o => { crack(o, 0, 1); hiss(o, .01, .4, .16, 2600, 500, 200, .01, .09); echo(o, .07, .3, 1) }],
  sniper: [1, o => { crack(o, 0, 1, 1.6); tone(o, 0, .2, 150, 45, .6, .05, .001); hiss(o, .01, .95, .3, 2400, 300, 150, .01, .22); echo(o, .19, .4, 2) }],
  mg: [.34, o => { for (const t of [0, .078, .156]) crack(o, t, .9, .7); echo(o, .05, .3, 2) }],
  cannon: [.95, o => { tone(o, 0, .5, 125, 34, 1, .12, .001); hiss(o, 0, .4, 1, 3400, 220, 0, .001, .08); echo(o, .12, .6) }],
  bigcannon: [1.4, o => { tone(o, 0, .8, 95, 24, 1.1, .2, .001); hiss(o, 0, .6, 1, 2600, 150, 0, .002, .13); echo(o, .17, .8) }],
  tankgun: [.85, o => { crack(o, 0, .8, 1.5); tone(o, 0, .4, 155, 38, 1, .09, .001); hiss(o, 0, .35, .9, 5200, 260, 0, .001, .07); echo(o, .1, .5) }],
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
  engine: [.95, o => { reed(o, 0, .92, q => 42 + 34 * Math.sin(q * 3), .42, 10, .06, 13, .05, .35); hiss(o, 0, .9, .25, 600, 300, 60, .1, .4) }],
  prop: [1.1, o => { reed(o, 0, 1.08, q => 118 - 24 * q, .4, 9, .3, 29, .03, .2) }],
  jet: [1.3, o => { hiss(o, 0, .62, .9, 700, 5200, 300, .5, .5); hiss(o, .55, .72, .9, 4600, 350, 120, .05, .25); tone(o, .2, 1, 190, 80, .25, .5, .3) }],
  heli: [1, o => { for (let i = 0; i < 12; i++) { const g = Math.sin((i + 1) / 13 * Math.PI); hiss(o, i * .08, .07, g, 1100, 260, 40, .008, .02); tone(o, i * .08, .06, 92, 60, g * .8, .02) } }],
  drone: [.75, o => { reed(o, 0, .72, q => 214 + 30 * q, .22, 8, .12, 9, .02); reed(o, 0, .72, q => 227 + 26 * q, .22, 8, .12, 11, .02) }],
  wheels: [.75, o => { for (const [t, f] of [[0, 210], [.34, 180]]) reed(o, t, .24, q => f + 90 * q, .12, 9, .05, 23, .1, .5); hiss(o, 0, .72, .7, 380, 260, 40, .1, .35) }],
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
  plague: [1.2, o => { reed(o, 0, 1.15, q => 74 - 12 * q, .3, 7, .3, 5, .03); for (let i = 0; i < 5; i++) reed(o, .1 + i * .2, .17, 236 + 22 * rnd(), .09, 7, .05, 40, .07) }],
  drums: [1, o => { for (const [t, g] of [[0, 1], [.2, .6], [.3, .7], [.5, 1], [.7, .8], [.8, 1]]) { tone(o, t, .22, 128, 62, g, .06, .002); tone(o, t, .08, 620, 280, g * .4, .02, .001); hiss(o, t, .06, g * .6, 2200, 600) } }],
  thunder: [1.9, o => { hiss(o, 0, .2, 1, 9000, 900, 200, .001, .04); hiss(o, .04, 1.8, 1, 900, 110, 0, .02, .5); for (const t of [.2, .5, .85]) tone(o, t, .5, 60, 31, .5, .14, .04) }],
  choir: [1.6, o => { for (const [f, g] of [[220, .3], [277.2, .24], [329.6, .24], [440, .2], [659.3, .08]]) reed(o, 0, 1.55, f, g, 2, .35, 5, .006) }],
  coins: [.55, o => { for (const [t, f] of [[0, 2100], [.09, 2550], [.17, 2300], [.28, 2900]]) clang(o, t, .22, f, .05, [1, 1.5, 2.6]) }],
  dig: [.6, o => { for (const t of [0, .2, .4]) { hiss(o, t, .13, .7, 2300, 700, 250, .03, .04); thud(o, t + .08, .5, 100) } }],
  pills: [.5, o => { for (const [t, f] of [[0, 440], [.09, 587], [.18, 880]]) tone(o, t, .22, f, f * 1.01, .35, .07, .005, tri) }],
  wind: [1.7, o => { hiss(o, 0, 1.65, 1, 500, 1500, 250, .7, .5); hiss(o, .3, 1.2, .5, 2500, 1300, 900, .5, .3) }],
  cyber: [.62, o => { for (let i = 0; i < 8; i++) tone(o, i * .07, .06, [880, 1320, 660, 1760, 990, 1480, 740, 370][i], [900, 1300, 640, 1700, 1010, 1500, 700, 180][i], .3, .05, .002, p => Math.sign(Math.sin(p)) * .6) }],
  /* calls to arms, one for every age, and the end of a battle */
  horn: [1.25, o => { reed(o, 0, .42, 146.8, .3, 7, .05, 5, .004); reed(o, .38, .82, 220, .3, 7, .05, 5, .006); echo(o, .11, .3, 2) }],
  bugle: [.95, o => { for (const [t, d, f] of [[0, .13, 392], [.14, .13, 392], [.28, .16, 523.3], [.45, .46, 659.3]]) reed(o, t, d, f, .26, 8, .015, 6, .004); echo(o, .09, .25, 2) }],
  siren: [1.5, o => { reed(o, 0, 1.45, q => 300 + 330 * Math.sin(q * Math.PI), .3, 6, .15) }],
  alarm: [.8, o => { for (let i = 0; i < 3; i++) { reed(o, i * .25, .12, 740, .22, 5, .01); reed(o, i * .25 + .12, .12, 560, .22, 5, .01) } }],
  win: [2.1, o => { for (const [t, d, f] of [[0, .2, 293.7], [.2, .2, 370], [.4, .2, 440], [.6, 1.4, 587.3]]) reed(o, t, d + .05, f, .24, 7, .02, 5, .005); for (const f of [293.7, 370, 440]) reed(o, .6, 1.4, f, .13, 5, .03, 5, .004); for (const t of [0, .2, .4, .6]) tone(o, t, .3, 120, 58, .6, .07, .002); echo(o, .13, .3, 2) }],
  lose: [2, o => { for (const [t, d, f] of [[0, .45, 220], [.45, .45, 174.6], [.9, 1, 146.8]]) { reed(o, t, d + .06, f, .26, 5, .05, 4, .005); reed(o, t, d + .06, f / 2, .2, 5, .05) } tone(o, .9, .8, 76, 38, .7, .2, .005) }]
};

/* The theme, a march in D minor written for this game: 16 bars, then round again. [note, beats]; 0 is a rest */
const BPM = 104, BEAT = 60 / BPM, BARS = 16;
const TUNE = [[57, 1], [62, 1.5], [64, .5], [65, 1], [64, 1], [62, .5], [60, .5], [62, 2], [65, 1], [67, .5], [69, .5], [70, 1.5], [69, .5], [67, 3], [64, 1],
  [65, 1], [69, 1.5], [67, .5], [65, 1], [67, 1], [70, 1], [69, 1], [67, 1], [69, 1.5], [67, .5], [64, 1], [61, 1], [62, 4],
  [74, 2], [72, 1], [70, 1], [69, 3], [72, 1], [67, 1.5], [69, .5], [70, 1], [67, 1], [69, 2], [65, 1], [62, 1],
  [74, 1.5], [76, .5], [77, 2], [74, 1], [70, 1], [67, 1], [70, 1], [69, 1], [73, 1], [76, 2], [69, 2], [57, 1], [0, 1]];
const CHORD = [[38, 53, 57, 62], [38, 53, 57, 62], [34, 53, 58, 62], [36, 52, 55, 60], [41, 53, 57, 60], [43, 55, 58, 62], [45, 52, 57, 61], [38, 53, 57, 62],
  [34, 53, 58, 62], [41, 53, 57, 60], [36, 52, 55, 60], [38, 53, 57, 62], [34, 53, 58, 62], [43, 55, 58, 62], [45, 52, 57, 61], [45, 52, 57, 61]];
const hz = n => 440 * Math.pow(2, (n - 69) / 12);
/* worked out by the browser away from the picture, two bars at a time. What still rings at the end of a part is laid over the next one, and at the very end over the beginning */
async function theme() {
  const R = 22050, n = Math.round(BARS * 4 * BEAT * R), o = [new Float32Array(n), new Float32Array(n)]; let top = .01;
  for (let b = 0; b < BARS; b += 2) { const r = await part(b, R), i0 = Math.round(b * 4 * BEAT * R); for (const c of [0, 1]) { const d = r.getChannelData(c), a = o[c]; for (let i = 0; i < d.length; i++) { const j = (i0 + i) % n, v = a[j] += d[i]; if (v > top) top = v; else if (-v > top) top = -v } } }
  return { o, n, R, g: .85 / top } }
function part(from, R) {
  const len = 8 * BEAT, tail = 2, T0 = from * 4 * BEAT, all = BARS * 4 * BEAT, C = new (root.OfflineAudioContext || root.webkitOfflineAudioContext)(2, Math.ceil((len + tail) * R), R);
  const out = C.createGain(), wet = C.createConvolver(), send = C.createGain(), ir = C.createBuffer(2, R * 1.7 | 0, R); seed = 7; out.gain.value = .5; send.gain.value = .32;
  for (const c of [0, 1]) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = rnd() * Math.pow(1 - i / d.length, 3) } wet.buffer = ir; send.connect(wet); wet.connect(C.destination); out.connect(C.destination);
  const noise = C.createBuffer(1, R, R); { const d = noise.getChannelData(0); for (let i = 0; i < R; i++) d[i] = rnd() }
  const note = (t, d, f, g, { w = 'sawtooth', cut = 1200, at = .03, rel = .12, pan = 0, det = 0, rev = 1, q = .5 } = {}) => {
    const a = C.createOscillator(), G = C.createGain(), L = C.createBiquadFilter(), P = C.createStereoPanner ? C.createStereoPanner() : C.createGain(); a.type = w; a.frequency.value = f; a.detune.value = det; L.type = 'lowpass'; L.Q.value = q;
    L.frequency.setValueAtTime(cut * .55, t); L.frequency.linearRampToValueAtTime(cut, t + at * 2); if (P.pan) P.pan.value = pan;
    G.gain.setValueAtTime(0, t); G.gain.linearRampToValueAtTime(g, t + at); G.gain.setValueAtTime(g, Math.max(t + at, t + d - rel)); G.gain.linearRampToValueAtTime(0, t + d + rel); a.connect(L); L.connect(G); G.connect(P); P.connect(out); if (rev) P.connect(send); a.start(t); a.stop(t + d + rel + .02) };
  const drum = (t, g, f = 105) => { const a = C.createOscillator(), G = C.createGain(); a.frequency.setValueAtTime(f, t); a.frequency.exponentialRampToValueAtTime(f * .45, t + .22); G.gain.setValueAtTime(g, t); G.gain.exponentialRampToValueAtTime(.001, t + .38); a.connect(G); G.connect(out); G.connect(send); a.start(t); a.stop(t + .4); snare(t, g * .16, 900, .05) };
  const snare = (t, g, f = 2400, d = .09) => { const a = C.createBufferSource(), G = C.createGain(), B = C.createBiquadFilter(); a.buffer = noise; B.type = 'bandpass'; B.frequency.value = f; B.Q.value = .7; G.gain.setValueAtTime(g, t); G.gain.exponentialRampToValueAtTime(.001, t + d); a.connect(B); B.connect(G); G.connect(out); G.connect(send); a.start(t, (t * 7) % .8, d + .02) };
  let t = -T0; for (const [n, b] of TUNE) { const d = b * BEAT; if (n && t > -.01 && t < len - .01) { t = Math.max(0, t); const hi = t + T0 >= all / 2 - .01; for (const det of [-6, 6]) note(t, d - .04, hz(n), hi ? .15 : .17, { cut: hi ? 2300 : 1500, at: .045, det, pan: det / 30 }); if (hi) note(t, d - .04, hz(n - 12), .12, { cut: 1100, at: .05 }) } t += d }
  for (const bar of [from, from + 1]) { const c = CHORD[bar], b0 = (bar - from) * 4 * BEAT, full = bar >= 8;
    for (let i = 1; i < 4; i++) for (const det of [-9, 8]) note(b0, 4 * BEAT - .05, hz(c[i]), .042, { cut: full ? 1000 : 750, at: .25, rel: .25, pan: (i - 2) * .5, det });
    for (let i = 0; i < 8; i++) note(b0 + i * BEAT / 2, BEAT * .36, hz(c[0] + (i === 3 || i === 6 ? 12 : 0)), i % 4 ? .17 : .24, { cut: 520, at: .01, rel: .06, rev: 0 });
    for (let i = 0; i < 8; i++) note(b0 + i * BEAT / 2, .16, hz(c[1 + [0, 1, 2, 1, 2, 1, 0, 1][i]] + 12), .05, { w: 'triangle', cut: 3200, at: .005, rel: .1, pan: i % 2 ? .45 : -.45 });
    for (const [q, g] of full ? [[0, .9], [1, .5], [1.5, .6], [2, .85], [3, .55], [3.5, .6]] : [[0, .8], [1.5, .45], [2, .65], [3.5, .4]]) drum(b0 + q * BEAT, g * .75);
    if (full || bar > 3) for (const q of full ? [1, 1.75, 2, 3, 3.25, 3.5, 3.75] : [1, 3]) snare(b0 + q * BEAT, q % 1 ? .09 : .17); if (bar === 7 || bar === 15) for (let i = 0; i < 8; i++) snare(b0 + (2 + i / 4) * BEAT, .06 + i * .02) }
  return C.startRendering();
}

/* what is mostly deep: driven harder, or a phone's small speaker would swallow it */
const DEEP = new Set('club axe stomp mortar cannon bigcannon tankgun musket boom1 boom2 bombs collapse fall march boots drums thunder engine heli build lose'.split(' '));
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
    if (SONG.src) { tag = new Audio(SONG.src); tag.loop = true; tag.volume = Math.min(1, level()); tag.play().catch(() => {}); return }
    try { const { o, n, R, g } = await theme(), b = C.createBuffer(2, n, R), G = C.createGain(); G.gain.value = g; G.connect(MUG); o.forEach((a, i) => b.copyToChannel(a, i)); tune = C.createBufferSource(); tune.buffer = b; tune.loop = true; tune.connect(G); tune.start(); me.ready = true } catch {} };
  /* the effects are worked out one at a time, with a pause for the picture in between */
  const warm = l => { const k = l.shift(); if (!k) { me.warm = true; return } const t = Date.now(); if (!B[k]) { const a = render(k); B[k] = C.createBuffer(1, a.length, SR); B[k].copyToChannel(a, 0) } setTimeout(warm, Math.max(20, (Date.now() - t) * 2), l) };
  const me = {
    music: num(was.music, .5), fx: num(was.fx, .7), mute: !!was.mute, names: Object.keys(FX), render, theme, ready: false, warm: false, credit: SONG.src ? SONG : null,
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
