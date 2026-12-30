/* The maps of Crossroads: one for each era, with 20 places on it. Every place belongs to a nation of that era at first, and has its own
   garrison. The places and what is said about them are real, where they lie on the map is not.

   EraWorld
     map(era)           the map of an era:
       lands              { id: { x, y, ground, f, name, home, men, note } }. x and y in percent of the map, f: the nation that holds it at
                          first, home: its capital, men: who fights there (card ids of f), note: a line of history
       keys               all ids
       ways               [[id, id], ...]: the roads and sea routes. Two places joined by one are neighbours
       near(id)           the neighbours of a place
     paint(canvas, o)   draws the flat map of o.era. o.own: { place: who holds it }, o.col(nation): its colour, o.me: the player,
                        o.flag(g, nation, x, y, w, h), o.dark: grey it out, o.plain: no roads to march yet
     skin(canvas, o)    only the ground, the borders and the roads: the picture gfx3d-world.js lays over its hills
     high(era)          how high the ground is there: a function of x and y
     seat(x, y, h)      where a place stands on the 3D picture, in percent of it. CAM holds the camera
   The shapes come from fixed seeds, so a map is always the same. Working out the ground happens once for each era (about 90 ms) */
(root => {
const { hypot, sin, cos, min, max, abs, floor, PI } = Math, clamp = (v, a, b) => max(a, min(b, v));
/* nation: [[id, x, y, ground, name, men, note], ...], and the first one is the capital. Ground: g grass, p plains, d desert, s snow */
const MAPS = {
  bc: {
    rome: [
      ['rome', 16, 35, 'p', 'Rome', 'legion sag eq caesar', 'The city on seven hills. Its army is the best drilled of the ancient world.'],
      ['alesia', 13, 14, 'g', 'Alesia', 'legion sag onager', '52 BC: Caesar walls in a whole town, and then himself against the army that comes to save it.'],
      ['cannae', 32, 22, 'p', 'Cannae', 'legion eq cent', '216 BC: Hannibal surrounds a much bigger Roman army and destroys it in one day.'],
      ['syracuse', 33, 43, 'g', 'Syracuse', 'sag cent onager', '212 BC: for two years the machines of Archimedes kept the Romans out.'],
      ['carthage', 13, 57, 'd', 'Carthage', 'sag eq cent', '146 BC: after three long wars, Rome destroys its greatest rival.']],
    sparta: [
      ['sparta', 32, 82, 'p', 'Sparta', 'skir wall hop champ', 'A city without walls. Its men were the wall, the Spartans said.'],
      ['corinth', 31, 63, 'p', 'Corinth', 'skir helot skiri', 'A rich harbor on the narrow bridge of land that leads to Sparta.'],
      ['athens', 50, 55, 'p', 'Athens', 'skir wall skiri', '404 BC: after 27 years of war, Sparta takes the city and pulls down its walls.'],
      ['thebes', 50, 36, 'g', 'Thebes', 'skir helot hop', 'Home of the Sacred Band, who beat the Spartans at Leuctra in 371 BC.'],
      ['thermo', 50, 17, 'g', 'Thermopylae', 'skir wall hop', '480 BC: Leonidas and his 300 hold a narrow pass against Persia for three days.']],
    persia: [
      ['persepolis', 87, 82, 'd', 'Persepolis', 'archer immortal xerxes elephant', 'The palace where all the peoples of the empire brought their gifts to the king.'],
      ['sardis', 68, 46, 'p', 'Sardis', 'archer spara scythe', 'The Royal Road starts here. Riders took a message to Susa, 2,500 km away, in about a week.'],
      ['memphis', 51, 76, 'd', 'Memphis', 'archer immortal scythe', '525 BC: Persia conquers Egypt and its old capital.'],
      ['babylon', 70, 65, 'd', 'Babylon', 'archer spara elephant', '539 BC: Cyrus takes the greatest city of the world, by his own account without a fight.'],
      ['susa', 69, 86, 'd', 'Susa', 'archer spara immortal', 'One of the capitals. The Immortals still stand here on walls of glazed brick.']],
    qin: [
      ['xianyang', 88, 34, 'g', 'Xianyang', 'clay xbow chariot huang', 'Capital of the First Emperor. Thousands of clay soldiers guard his grave nearby.'],
      ['wall', 67, 11, 'p', 'Great Wall', 'clay xbow ji', '215 BC: older walls in the north are joined into one long line against the riders of the steppe.'],
      ['handan', 70, 29, 'p', 'Handan', 'xbow ji chariot', '228 BC: Qin takes the capital of Zhao, whose riders were the first of China.'],
      ['changping', 88, 13, 'g', 'Changping', 'xbow ji drum', '260 BC: Qin surrounds a huge army here and starves it out.'],
      ['hangu', 88, 57, 'p', 'Hangu Pass', 'clay ji chariot', 'The narrow gate that kept the enemies of Qin out for generations.']]
  },
  med: {
    england: [
      ['london', 14, 52, 'g', 'London', 'longbow maa knight lion', 'William the Conqueror built its Tower to keep the city quiet.'],
      ['york', 15, 32, 'g', 'York', 'levy longbow maa', '1066: two battles for the north within a week, the second at Stamford Bridge.'],
      ['hastings', 32, 45, 'g', 'Hastings', 'levy maa axe', '1066: King Harold and his axemen hold a hill against the Normans until evening.'],
      ['conwy', 14, 71, 'p', 'Conwy', 'levy longbow knight', '1283: Edward I builds a castle in Wales, finished in only about four years.']],
    vikings: [
      ['uppsala', 52, 12, 's', 'Uppsala', 'bow maiden bers ragnar', 'Kings were buried here, and a great temple is said to have stood beside their mounds.'],
      ['lindis', 16, 13, 'g', 'Lindisfarne', 'raider bow bers', '793: the raid on this monastery begins the Viking Age.'],
      ['hedeby', 33, 25, 'g', 'Hedeby', 'raider bow maiden', 'The biggest market town of the north, with a wall in a half circle.'],
      ['birka', 34, 9, 's', 'Birka', 'bow maiden seer', 'The warrior in a famous grave here, buried with sword and horses, was a woman.']],
    mongols: [
      ['karakorum', 70, 19, 'p', 'Karakorum', 'ha lancer keshig khan', '1235: a capital of stone for a people who lived in tents.'],
      ['samarkand', 69, 38, 'd', 'Samarkand', 'ha lancer mang', '1220: Genghis Khan takes one of the richest cities on the Silk Road in a few days.'],
      ['kyiv', 50, 32, 'p', 'Kyiv', 'ha scout keshig', '1240: the riders of Batu Khan break through the walls.'],
      ['baghdad', 53, 52, 'd', 'Baghdad', 'scout keshig mang', '1258: the Mongols end five hundred years of caliphs in the city.']],
    jerusalem: [
      ['jerusalem', 50, 88, 'd', 'Jerusalem', 'serg xbow balian baldwin', '1187: Balian defends the city against Saladin with hardly a knight left.'],
      ['krak', 53, 70, 'd', 'Krak', 'serg hosp xbow', 'The mightiest castle of the Hospitallers. It was never taken by storm in their first hundred years.'],
      ['acre', 33, 64, 'p', 'Acre', 'hosp xbow templar', '1291: the last big city of the kingdom falls after six weeks.'],
      ['jaffa', 32, 82, 'd', 'Jaffa', 'serg xbow templar', '1192: Richard the Lionheart jumps ashore and wins the city back.']],
    samurai: [
      ['kyoto', 88, 50, 'g', 'Kyoto', 'ashi teppo sam musashi', 'The city of the emperor for more than a thousand years.'],
      ['kamakura', 88, 27, 'g', 'Kamakura', 'ashi sam kiba', '1192: the first shogun rules Japan from here.'],
      ['hakata', 71, 58, 'g', 'Hakata', 'ashi ninja kiba', '1274 and 1281: samurai fight the Mongol landings here, and storms sink the fleets.'],
      ['nagashino', 86, 72, 'g', 'Nagashino', 'ashi teppo sam', '1575: guns behind a wooden fence stop the most feared cavalry of Japan.']]
  },
  nap: {
    britain: [
      ['london', 31, 14, 'g', 'London', 'redcoat rifles dragoon wellington', 'From here Britain pays half of Europe to fight Napoleon.'],
      ['edinburgh', 12, 18, 'p', 'Edinburgh', 'redcoat highland rifles', 'The Highland regiments march to war in kilts, with their pipers in front.'],
      ['plassey', 49, 12, 'g', 'Plassey', 'redcoat rifles rha', '1757: a trading company wins Bengal, and most of its soldiers are Indian.'],
      ['waterloo', 34, 33, 'g', 'Waterloo', 'redcoat dragoon rha', '1815: Wellington holds his ridge until the Prussians arrive.'],
      ['gibraltar', 13, 38, 'p', 'Gibraltar', 'redcoat highland rha', '1783: the Rock has held out for more than three and a half years.']],
    france: [
      ['paris', 15, 59, 'g', 'Paris', 'line guard cuir napoleon', 'Napoleon crowns himself emperor here in 1804.'],
      ['austerlitz', 34, 52, 'g', 'Austerlitz', 'line volt cuir', '1805: Napoleon beats two emperors in one day, his greatest victory.'],
      ['toulon', 16, 79, 'p', 'Toulon', 'line volt art', '1793: a gunner of 24 named Bonaparte wins back the harbor.'],
      ['marengo', 34, 71, 'p', 'Marengo', 'line cuir art', '1800: a battle lost in the afternoon and won by evening.'],
      ['somosierra', 34, 89, 'p', 'Somosierra', 'volt guard cuir', '1808: Polish lancers ride up a mountain pass straight at the cannons.']],
    voc: [
      ['amsterdam', 71, 14, 'g', 'Amsterdam', 'soldier gren ronin gun', 'The first stock exchange sold shares in the Dutch East India Company.'],
      ['leiden', 53, 31, 'g', 'Leiden', 'soldier pike priv', '1574: the Dutch break their own dikes, and boats sail over the fields to save the city.'],
      ['capetown', 71, 34, 'p', 'Cape Town', 'soldier pike gren', '1652: a garden for passing ships grows into a city.'],
      ['batavia', 88, 23, 'g', 'Batavia', 'soldier priv ronin', 'The capital of the company in Asia. Today it is Jakarta.'],
      ['malacca', 88, 43, 'g', 'Malacca', 'pike gren gun', '1641: the Dutch take the gate to the Spice Islands from Portugal.']],
    ottoman: [
      ['istanbul', 70, 73, 'p', 'Istanbul', 'janissary sipahi suleiman bombard', '1453: giant cannons open the walls, and the city becomes the capital of the sultans.'],
      ['belgrade', 53, 51, 'g', 'Belgrade', 'janissary akinci bombard', '1521: Suleiman takes the strongest fortress on the Danube.'],
      ['mohacs', 71, 53, 'g', 'Mohacs', 'janissary sipahi mehter', '1526: the cannons of Suleiman decide a battle for Hungary in about two hours.'],
      ['gallipoli', 52, 72, 'p', 'Gallipoli', 'janissary akinci mehter', '1354: an earthquake breaks the walls, and the Ottomans have their first city in Europe.'],
      ['cairo', 86, 68, 'd', 'Cairo', 'janissary akinci sipahi', '1517: muskets and cannons beat the best riders of Egypt.']]
  },
  ww: {
    usww: [
      ['washington', 14, 41, 'g', 'Washington', 'gi baz murphy sherman', 'The Pentagon, still the biggest office in the country, is built in 16 months.'],
      ['detroit', 13, 21, 'g', 'Detroit', 'gi baz sherman', 'Its car factories change over to tanks and bombers.'],
      ['toccoa', 32, 33, 'g', 'Toccoa', 'gi baz para', 'Paratroopers get fit here by running up a mountain, three miles up and three miles down.'],
      ['pearl', 16, 78, 'g', 'Pearl Harbor', 'gi para sherman', '7 December 1941: a surprise attack brings America into the war.'],
      ['sandiego', 14, 61, 'd', 'San Diego', 'gi baz flamer', 'Marines train here for the islands of the Pacific.']],
    germany: [
      ['berlin', 51, 27, 'g', 'Berlin', 'rifle faust mg panzer', 'May 1945: the war in Europe ends in the ruins of the city.'],
      ['hamburg', 50, 9, 'g', 'Hamburg', 'rifle faust mg', 'The biggest harbor of the country, and one of its most bombed cities.'],
      ['normandy', 31, 14, 'g', 'Normandy', 'rifle scharf mg', '6 June 1944: 156,000 Allied soldiers land here in one day.'],
      ['ardennes', 34, 52, 'g', 'Ardennes', 'rifle ht panzer', 'December 1944: the last big German attack in the west, through snow and fog.'],
      ['sedan', 52, 46, 'g', 'Sedan', 'rifle scharf ht', 'May 1940: tanks come out of a forest that was thought to be impossible to cross.']],
    soviet: [
      ['moscow', 71, 17, 's', 'Moscow', 'conscript ppsh lady t34', 'December 1941: the attack freezes to a halt just outside the city.'],
      ['leningrad', 88, 11, 's', 'Leningrad', 'conscript ppsh katyusha', '1944: the city has survived a siege of 872 days.'],
      ['stalingrad', 88, 31, 's', 'Stalingrad', 'conscript ppsh ot34', '1943: after five months of fighting from house to house, the war turns.'],
      ['kursk', 70, 37, 'p', 'Kursk', 'ppsh t34 ot34', '1943: thousands of tanks meet in one of the biggest battles in history.'],
      ['sevastopol', 87, 51, 'p', 'Sevastopol', 'conscript ppsh lady', '1942: Lyudmila Pavlichenko, the most successful woman sniper ever, fights here.']],
    japan: [
      ['tokyo', 86, 74, 'g', 'Tokyo', 'rifle sniper officer lt', '2 September 1945: the war ends with a signature on a ship in Tokyo Bay.'],
      ['singapore', 34, 72, 'g', 'Singapore', 'rifle mortar lt', '1942: the fortress falls to an army that came down through the jungle, partly on bicycles.'],
      ['saipan', 52, 65, 'g', 'Saipan', 'rifle mortar sniper', '1944: from this island bombers can reach Japan.'],
      ['iwojima', 69, 58, 'd', 'Iwo Jima', 'rifle sniper flame', '1945: a small island with 18 km of tunnels underneath.'],
      ['okinawa', 68, 80, 'g', 'Okinawa', 'rifle mortar officer', '1945: the last great battle of the war lasts 82 days.']]
  },
  mod: {
    usmod: [
      ['washington', 15, 34, 'g', 'Washington', 'marines ranger jav abrams', 'Orders to troops on every continent come from the Pentagon.'],
      ['alaska', 13, 14, 's', 'Alaska', 'marines jav ranger', 'Arctic troops train here in winter, far below zero.'],
      ['norfolk', 32, 22, 'g', 'Norfolk', 'marines humvee himars', 'The biggest naval base in the world.'],
      ['texas', 14, 55, 'd', 'Texas', 'marines humvee abrams', 'Fort Bliss, home of the 1st Armored Division, is bigger than some countries.'],
      ['pendleton', 32, 43, 'd', 'Pendleton', 'marines ranger humvee', 'Marines practise landings on 27 km of Californian beach.']],
    israel: [
      ['telaviv', 32, 82, 'g', 'Tel Aviv', 'golani spike cmdo merkava', 'Headquarters of the army, in the middle of the biggest city.'],
      ['haifa', 31, 63, 'g', 'Haifa', 'golani spike cmdo', 'The big harbor of the north, below Mount Carmel.'],
      ['galilee', 50, 56, 'g', 'Galilee', 'golani cmdo nlos', 'Hills where the Golani Brigade has trained since 1948.'],
      ['negev', 50, 76, 'd', 'Negev', 'golani jeep merkava', 'A desert that covers half the country. Tank crews learn their trade here.'],
      ['eilat', 13, 75, 'd', 'Eilat', 'golani spike jeep', 'The southern tip, a harbor on the Red Sea.']],
    iran: [
      ['tehran', 69, 51, 'd', 'Tehran', 'militia bomber sof tank', 'The capital, at the foot of mountains more than 5,000 m high.'],
      ['tabriz', 51, 35, 'p', 'Tabriz', 'militia sof tech', 'Gate to the northwest, for centuries a stop on the Silk Road.'],
      ['isfahan', 69, 70, 'd', 'Isfahan', 'militia truck tank', '"Half the world", people said, so beautiful is this city.'],
      ['shiraz', 86, 64, 'd', 'Shiraz', 'militia bomber tech', 'City of poets, near the ruins of Persepolis.'],
      ['bandar', 86, 84, 'd', 'Bandar Abbas', 'militia sof truck', 'On the Strait of Hormuz, where a fifth of the oil of the world passes.']],
    china: [
      ['beijing', 70, 13, 'g', 'Beijing', 'pla sof hj mbt', 'The capital, a short drive from the Great Wall.'],
      ['chengdu', 51, 16, 'p', 'Chengdu', 'pla sof light', 'Behind it the mountains start. Light tanks climb where heavy ones cannot.'],
      ['qingdao', 88, 11, 'g', 'Qingdao', 'pla hj rocket', 'Home of the northern fleet.'],
      ['shanghai', 88, 29, 'g', 'Shanghai', 'pla hj mbt', 'The busiest container harbor in the world.'],
      ['hainan', 70, 31, 'g', 'Hainan', 'pla hj light', 'A tropical island as big as Belgium.']]
  }
};
const NS = Object.keys(MAPS), ready = {};
/* a map is worked out when it is first asked for. Two places are neighbours when no third one lies between them */
function map(era) {
  if (ready[era]) return ready[era]; const lands = {}, raw = MAPS[era];
  for (const f in raw) raw[f].forEach(([id, x, y, ground, name, men, note], i) => { lands[id] = { x, y, ground, f, name, home: !i, men: men.split(' '), note } });
  const keys = Object.keys(lands), ways = [], d = (a, b) => (lands[a].x - lands[b].x) ** 2 + (lands[a].y - lands[b].y) ** 2;
  keys.forEach((a, i) => keys.slice(i + 1).forEach(b => { if (d(a, b) < 34 ** 2 && keys.every(c => c === a || c === b || d(a, c) + d(b, c) > d(a, b) * .97)) ways.push([a, b]) }));
  return ready[era] = { era, lands, keys, ways, near: f => ways.flatMap(([a, b]) => a === f ? [b] : b === f ? [a] : []), nations: Object.keys(raw) }
}
const N = 400, SEA = 255;
/* smooth noise from a fixed table */
const tab = (() => { let a = 4711; const t = new Float32Array(4096); for (let i = 0; i < 4096; i++) { a = a + 0x6D2B79F5 | 0; let q = Math.imul(a ^ a >>> 15, 1 | a); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; t[i] = ((q ^ q >>> 14) >>> 0) / 4294967296 } return t })();
const noise = (x, y) => { const i = floor(x), j = floor(y), u = x - i, v = y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), h = (a, b) => tab[(a * 73 + b * 1031 & 4095)], a = h(i, j), b = h(i + 1, j), c = h(i, j + 1), d = h(i + 1, j + 1); return a + (b - a) * s + (c - a) * t + (a - b - c + d) * s * t };
const fbm = (x, y) => noise(x, y) * .55 + noise(x * 2.1 + 9, y * 2.1 + 4) * .3 + noise(x * 4.3 + 31, y * 4.3 + 17) * .15;
const step = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v) }, C = 100;
/* natural colours: grass, plains, desert, snow. Then bare rock, and the beach */
const GR = { g: [92, 122, 56], p: [150, 143, 78], d: [204, 168, 104], s: [205, 216, 222] }, ROCK = { g: [122, 113, 98], p: [132, 118, 96], d: [158, 122, 80], s: [128, 136, 146] };
/* the bend of a road */
const bend = (p, q) => [(p.x + q.x) / 2 + (q.y - p.y) * .09, (p.y + q.y) / 2 - (q.x - p.x) * .09];
/* which land every spot belongs to (SEA: none), how far it is from the shore, how high the hills are, how high the mountains, and the natural colour of the ground */
function ground(M) { const g = prep(M); while (!g.next().done); return M.G }
/* the same in small steps, so nothing stutters */
function* prep(M) {
  if (M.G) return; const u = NS.indexOf(M.era) * 13.7, KEYS = M.keys, id = new Uint8Array(N * N), sh = new Float32Array(N * N), hi = new Float32Array(N * N), mt = new Float32Array(N * N), rgb = new Uint8Array(N * N * 3), P = KEYS.map(k => M.lands[k]), kind = P.map(p => GR[p.ground]), rock = P.map(p => ROCK[p.ground]);
  /* room for mountains: away from the places and the roads, on a coarse grid */
  const pts = M.ways.flatMap(([a, b]) => { const p = M.lands[a], q = M.lands[b], [mx, my] = bend(p, q); return [.15, .3, .45, .6, .75, .9].map(t => { const v = 1 - t; return [v * v * p.x + 2 * v * t * mx + t * t * q.x, v * v * p.y + 2 * v * t * my + t * t * q.y] }) }), room = new Float32Array((C + 1) * (C + 1));
  for (let j = 0; j <= C; j++) for (let i = 0; i <= C; i++) { let d = 99; for (const p of P) d = min(d, hypot(i - p.x, (j - p.y) * (j < p.y ? 1 : .8)) - 4.6); for (const p of pts) d = min(d, hypot(i - p[0], j - p[1]) - .9); room[j * (C + 1) + i] = d }
  const free = (x, y) => { const i = min(C - 1, x | 0), j = min(C - 1, y | 0), a = x - i, b = y - j, o = j * (C + 1) + i; return (room[o] * (1 - a) + room[o + 1] * a) * (1 - b) + (room[o + C + 1] * (1 - a) + room[o + C + 2] * a) * b };
  for (let j = 0; j < N; j++) { if (j % 14 === 0) yield; for (let i = 0; i < N; i++) {
    const x = (i + .5) / N * 100, y = (j + .5) / N * 100, a = x + (fbm(x * .11 + u, y * .11) - .5) * 15, b = y + (fbm(x * .11 + 50 + u, y * .11 + 20) - .5) * 15, o = j * N + i; let d1 = 1e9, w = 0, r = 0, g = 0, e = 0, r2 = 0, g2 = 0, e2 = 0, sum = 0;
    for (let k = 0; k < P.length; k++) { const dx = a - P[k].x, dy = (b - P[k].y) * 1.04, d = dx * dx + dy * dy; if (d < d1) { d1 = d; w = k } if (d < 900) { const v = 1 / (d * d + 60), c = kind[k], q = rock[k]; sum += v; r += c[0] * v; g += c[1] * v; e += c[2] * v; r2 += q[0] * v; g2 += q[1] * v; e2 += q[2] * v } }
    const c = 11.4 + (fbm(x * .2 + 7 + u, y * .2 + 3) - .5) * 5 - Math.sqrt(d1) - max(0, 3.2 - x, 3.2 - y, x - 96.8, y - 96.8) * 2.2, h = fbm(x * .24, y * .24) * 1.1 + noise(x * .9, y * .9) * .16; id[o] = c > 0 ? w : SEA; sh[o] = c; hi[o] = h; if (c <= 0) continue;
    const f = free(x, y), rg = 1 - abs(2 * fbm(x * .15 + 80 + u, y * .15 + 60) - 1), m = step(.2, 3.4, f) * step(.6, 4.2, c) * step(.34, .62, noise(x * .1 + 40 + u, y * .1 + 11)) * (.25 + rg * rg * .95 + (noise(x * .7, y * .7) - .5) * .34); mt[o] = max(0, m);
    const v = 1 / sum, z = step(.16, .42, m), sn = step(.7, .86, m + (P[w].ground === 's' ? .25 : P[w].ground === 'd' ? -.3 : 0)), n = .9 + (noise(x * 1.9 + 5, y * 1.9) - .5) * .2 + (noise(x * 5, y * 5 + 9) - .5) * .1, wood = P[w].ground === 'd' ? 1 : 1 - .2 * step(.5, .66, fbm(x * .3 + 21, y * .3 + 33)), k = (1 - z) * wood * n, q = z * n; let R = r * v * k + r2 * v * q, B = g * v * k + g2 * v * q, E = e * v * k + e2 * v * q; R += (238 - R) * sn; B += (243 - B) * sn; E += (248 - E) * sn;
    rgb[o * 3] = min(255, R); rgb[o * 3 + 1] = min(255, B); rgb[o * 3 + 2] = min(255, E)
  } }
  M.G = { id, sh, hi, mt, rgb, free }
}
/* height of the ground for the 3D picture, in parts of a tile. The sea is 0 */
function high(era) {
  const M = map(era), { sh, hi, mt } = ground(M), P = M.keys.map(k => M.lands[k]), at = (a, x, y) => { x = clamp(x / 100 * N - .5, 0, N - 1.001); y = clamp(y / 100 * N - .5, 0, N - 1.001); const i = x | 0, j = y | 0, u = x - i, v = y - j, o = j * N + i; return (a[o] * (1 - u) + a[o + 1] * u) * (1 - v) + (a[o + N] * (1 - u) + a[o + N + 1] * u) * v };
  return (x, y) => { const s = at(sh, x, y); if (s < -.6) return 0; let f = 9; for (const p of P) f = min(f, hypot(x - p.x, y - p.y)); return step(-.25, .75, s) * .42 + step(.5, 5, s) * .16 + (at(hi, x, y) - .45) * .5 * step(.6, 3, s) * step(2.8, 6.5, f) + at(mt, x, y) * 2.5 }
}
/* how far every spot of land is from the next nation or the sea, counted in points of the grid */
function reach(id, own) {
  const d = new Float32Array(N * N).fill(60), who = q => id[q] === SEA ? '' : own[id[q]];
  for (let j = 1, q; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { q = j * N + i; if (id[q] === SEA) { d[q] = 0; continue } const w = own[id[q]]; if (id[q + 1] !== id[q] && who(q + 1) !== w || id[q - 1] !== id[q] && who(q - 1) !== w || id[q + N] !== id[q] && who(q + N) !== w || id[q - N] !== id[q] && who(q - N) !== w) d[q] = 0 }
  for (let j = 1; j < N; j++) for (let i = 1, q = j * N + 1; i < N - 1; i++, q++) d[q] = min(d[q], d[q - 1] + 1, d[q - N] + 1, d[q - N - 1] + 1.4, d[q - N + 1] + 1.4);
  for (let j = N - 2; j >= 0; j--) for (let i = N - 2, q = j * N + N - 2; i > 0; i--, q--) d[q] = min(d[q], d[q + 1] + 1, d[q + N] + 1, d[q + N + 1] + 1.4, d[q + N - 1] + 1.4);
  return d
}
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
let img = null;
/* the ground in its own colours. Every nation has a bright line and a glow of its colour along its borders, so you can see who holds what, and the land stays land. flat: with light and shadow painted on */
function skin(cv, o, flat) {
  const M = map(o.era), { keys: KEYS, lands, ways } = M, { id, sh, hi, mt, rgb } = ground(M), W = cv.width, g = cv.getContext('2d'), own = KEYS.map(k => o.own[k]), col = own.map(f => hex(o.col(f))), far = reach(id, own);
  if (!img) { img = document.createElement('canvas'); img.width = img.height = N } const c = img.getContext('2d'), D = c.createImageData(N, N), d = D.data;
  for (let j = 0, q = 0, p = 0; j < N; j++) for (let i = 0; i < N; i++, q++, p += 4) {
    const k = id[q]; let r, b, e; d[p + 3] = 255;
    if (k === SEA) {
      const edge = clamp(min(i, j, N - 1 - i, N - 1 - j) / 22, 0, 1), f = 1 - (1 - clamp(-sh[q] / 6.5, 0, 1)) * edge, l = max(0, 1 - abs(sh[q] + .55 + (noise(i * .09, j * .09) - .5) * .5) / .3) * edge, n = (noise(i * .05, j * .13) - .5) * 9 * edge; r = 62 - 52 * f + l * 74 + n * .5; b = 146 - 110 * f + l * 58 + n * .8; e = 160 - 104 * f + l * 48 + n
    } else {
      const t = col[k], x = far[q], z = x < 2.4 ? .92 : .6 * Math.exp(-(x - 2.4) / 8) + (own[k] === o.me ? .15 : .13), y = x < 2.4 ? 1.18 : x < 3.8 ? .72 : 1; r = rgb[q * 3]; b = rgb[q * 3 + 1]; e = rgb[q * 3 + 2];
      let s = y; if (flat) { const a = hi[q] * .5 + mt[q] * 2.6, h = v => hi[v] * .5 + mt[v] * 2.6; s *= 1 + clamp((a - (h(q - 1) + h(q - N)) / 2) * 5, -.42, .42) }
      if (sh[q] < .8) { const v = clamp(sh[q] / .8, 0, 1); r = 206 + (r - 206) * v; b = 190 + (b - 190) * v; e = 146 + (e - 146) * v }
      const w = z * (1 - .55 * clamp((mt[q] - .3) * 2, 0, 1)); r = (r * (1 - w) + t[0] * w) * s; b = (b * (1 - w) + t[1] * w) * s; e = (e * (1 - w) + t[2] * w) * s
    }
    d[p] = r; d[p + 1] = b; d[p + 2] = e
  }
  c.putImageData(D, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, W, W);
  const u = W / 100; g.setTransform(u, 0, 0, u, 0, 0); g.lineCap = g.lineJoin = 'round';
  g.strokeStyle = 'rgba(255,255,255,.13)'; g.lineWidth = .22; for (let i = 0; i < 90; i++) { const x = tab[i] * 100, y = tab[i + 300] * 100, q = floor(y * N / 100) * N + floor(x * N / 100); if (id[q] === SEA && sh[q] < -2 && min(x, y, 100 - x, 100 - y) > 4) { g.beginPath(); g.moveTo(x - 1.1, y); g.quadraticCurveTo(x - .5, y - .6, x, y); g.quadraticCurveTo(x + .5, y - .6, x + 1.1, y); g.stroke() } }
  /* roads: a trodden path everywhere, white between two places of yours, and gold dashes where you can march */
  for (const [a, b] of ways) {
    const p = lands[a], q = lands[b], A = !o.plain && o.own[a] === o.me, B = !o.plain && o.own[b] === o.me, [mx, my] = bend(p, q), run = (w, c, l = []) => { g.lineWidth = w; g.strokeStyle = c; g.setLineDash(l); g.beginPath(); g.moveTo(p.x, p.y); g.quadraticCurveTo(mx, my, q.x, q.y); g.stroke() };
    run(1.55, 'rgba(30,22,12,.34)'); run(.95, A && B ? '#dfe9f7' : 'rgba(222,200,152,.6)'); if (A !== B) { run(1.25, 'rgba(40,24,6,.6)', [1.7, 1.9]); run(.95, '#ffd257', [1.7, 1.9]) }
  }
  g.setLineDash([]);
  /* rings around the places you can attack. The flat map gets them from the page */
  if (!flat && !o.plain) for (const k of KEYS) if (o.own[k] !== o.me && M.near(k).some(q => o.own[q] === o.me)) { const { x, y } = lands[k]; for (const [w, c] of [[1.5, 'rgba(40,24,6,.5)'], [.75, '#ffd257']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.ellipse(x, y, 6.1, 6.1, 0, 0, 7); g.stroke() } }
  return g
}
/* the flat map */
function paint(cv, o) {
  const M = map(o.era), { keys: KEYS, lands } = M, { id, sh, mt, free } = ground(M), g = skin(cv, o, 1);
  for (let i = 0; i < 620; i++) {
    const x = tab[i + 700] * 100, y = tab[i + 1500] * 100, q = floor(y * N / 100) * N + floor(x * N / 100), k = id[q]; if (k === SEA || sh[q] < 1.3 || mt[q] > .2 || free(x, y) < .8 || KEYS.some(k => { const p = lands[k]; return abs(p.x - x) < 7 && y > p.y && y < p.y + 8.6 })) continue; const t = lands[KEYS[k]].ground, s = .75 + tab[i] * .4;
    if (t === 'd' && i % 3) continue; g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(x + .35, y, .75 * s, .3 * s, 0, 0, 7); g.fill(); g.fillStyle = t === 's' ? '#4b6a60' : t === 'd' ? '#7d8a4a' : i % 3 ? '#3f5f2c' : '#54763a'; g.beginPath(); if (t === 's' || i % 4 === 1) { g.moveTo(x - .75 * s, y); g.lineTo(x, y - 2.1 * s); g.lineTo(x + .75 * s, y) } else g.arc(x, y - .75 * s, .8 * s, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,220,.16)'; g.beginPath(); g.arc(x - .22 * s, y - 1 * s, .38 * s, 0, 7); g.fill()
  }
  /* towns: a round shield with the flag of whoever rules there. A capital that its own nation still holds is bigger */
  for (const k of KEYS) {
    const { x, y } = lands[k], f = o.own[k], mine = f === o.me, home = lands[k].home && f === lands[k].f, R = home ? 4.6 : 3.8;
    g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(x + .3, y + .8, R + .4, R + .2, 0, 0, 7); g.fill(); g.fillStyle = '#10141b'; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.lineWidth = .7; g.strokeStyle = mine ? '#ffffff' : o.col(f); g.stroke();
    o.flag(g, f, x - 2.7, y - 1.75, 5.4, 3.5);
  }
  if (o.dark) { g.fillStyle = 'rgba(13,16,20,.4)'; g.fillRect(0, 0, 100, 100) }
}
/* the camera of the 3D picture: size of the map in tiles, how steep it looks down, its distance, how wide it sees, the shape of the picture and how far below the middle of the map it aims */
const CAM = { size: 34, tilt: 52 * PI / 180, dist: 120, half: 16.5, shape: .87, z: -1.1 };
function seat(x, y, h = .5) {
  const X = (x - 50) / 100 * CAM.size, Z = (y - 50) / 100 * CAM.size - CAM.z, S = sin(CAM.tilt), K = cos(CAM.tilt), deep = CAM.dist - h * S - Z * K, w = CAM.half / (CAM.dist - CAM.size / 2 * K) * deep; return [50 + X / w * 50, 50 + (Z * S - h * K) / (w * CAM.shape) * 50]
}
root.EraWorld = { map, prep: era => prep(map(era)), paint, skin, high, seat, CAM, room: era => ground(map(era)).free };
})(typeof window === 'undefined' ? globalThis : window);
