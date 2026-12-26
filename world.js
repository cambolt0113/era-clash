/* The maps of Crossroads: one for each era, with 20 places on it. Every place belongs to a nation of that era at first, and has its own
   garrison. The places and what is said about them are real, where they lie on the map is not.

   EraWorld
     map(era)           the map of an era:
       lands              { id: { x, y, ground, f, name, home, men, note } }. x and y in percent of the map, f: the nation that holds it at
                          first, home: its capital, men: who fights there (card ids of f), note: a line of history
       keys               all ids
       ways               [[id, id], ...]: the roads and sea routes. Two places joined by one are neighbours
       near(id)           the neighbours of a place
     paint(canvas, o)   draws the map of o.era. o.own: { place: who holds it }, o.col(nation): its colour, o.me: the player,
                        o.flag(g, nation, x, y, w, h), o.sel: the place to light up, o.dark: grey it out, o.plain: no roads to march yet
   The shapes come from fixed seeds, so a map is always the same. Working out the ground happens once for each era (about 60 ms) */
(root => {
const { hypot, sin, cos, min, max, abs, floor, PI } = Math, clamp = (v, a, b) => max(a, min(b, v));
/* nation: [[id, x, y, ground, name, men, note], ...], and the first one is the capital. Ground: g grass, p plains, d desert, s snow */
const MAPS = {
  bc: {
    rome: [
      ['rome', 16, 35, 'p', 'Rome', 'caesar praet legion triar eq sag', 'The city on seven hills. Its army is the best drilled of the ancient world.'],
      ['alesia', 13, 14, 'g', 'Alesia', 'legion triar sag velite onager', '52 BC: Caesar walls in a whole town, and then himself against the army that comes to save it.'],
      ['cannae', 32, 22, 'p', 'Cannae', 'eq velite legion cent sag', '216 BC: Hannibal surrounds a much bigger Roman army and destroys it in one day.'],
      ['syracuse', 33, 43, 'g', 'Syracuse', 'onager triar sag velite cent', '212 BC: for two years the machines of Archimedes kept the Romans out.'],
      ['carthage', 13, 57, 'd', 'Carthage', 'cent eq legion velite onager', '146 BC: after three long wars, Rome destroys its greatest rival.']],
    sparta: [
      ['sparta', 32, 82, 'p', 'Sparta', 'champ guard wall hop skiri skir', 'A city without walls. Its men were the wall, the Spartans said.'],
      ['corinth', 31, 63, 'p', 'Corinth', 'skiri hop helot skir tarent', 'A rich harbor on the narrow bridge of land that leads to Sparta.'],
      ['athens', 50, 55, 'p', 'Athens', 'cretan guard skir wall tarent', '404 BC: after 27 years of war, Sparta takes the city and pulls down its walls.'],
      ['thebes', 50, 36, 'g', 'Thebes', 'hop guard cretan helot tarent', 'Home of the Sacred Band, who beat the Spartans at Leuctra in 371 BC.'],
      ['thermo', 50, 17, 'g', 'Thermopylae', 'wall hop cretan helot skir', '480 BC: Leonidas and his 300 hold a narrow pass against Persia for three days.']],
    persia: [
      ['persepolis', 87, 82, 'd', 'Persepolis', 'xerxes immortal kins elephant spara archer', 'The palace where all the peoples of the empire brought their gifts to the king.'],
      ['sardis', 68, 46, 'p', 'Sardis', 'greek kins spara archer saka', 'The Royal Road starts here. Riders took a message to Susa, 2,500 km away, in about a week.'],
      ['memphis', 51, 76, 'd', 'Memphis', 'greek archer scythe spara immortal', '525 BC: Persia conquers Egypt and its old capital.'],
      ['babylon', 70, 65, 'd', 'Babylon', 'elephant spara immortal archer scythe', '539 BC: Cyrus takes the greatest city of the world, by his own account without a fight.'],
      ['susa', 69, 86, 'd', 'Susa', 'saka scythe immortal archer kins', 'One of the capitals. The Immortals still stand here on walls of glazed brick.']],
    qin: [
      ['xianyang', 88, 34, 'g', 'Xianyang', 'huang clay ji xbow chariot drum', 'Capital of the First Emperor. Thousands of clay soldiers guard his grave nearby.'],
      ['wall', 67, 11, 'p', 'Great Wall', 'xbow cata ji drum sword', '215 BC: older walls in the north are joined into one long line against the riders of the steppe.'],
      ['handan', 70, 29, 'p', 'Handan', 'rider xbow ji sword clay', '228 BC: Qin takes the capital of Zhao, whose riders were the first of China.'],
      ['changping', 88, 13, 'g', 'Changping', 'chariot sword xbow drum clay', '260 BC: Qin surrounds a huge army here and starves it out.'],
      ['hangu', 88, 57, 'p', 'Hangu Pass', 'ji sword cata clay rider', 'The narrow gate that kept the enemies of Qin out for generations.']]
  },
  med: {
    england: [
      ['london', 14, 52, 'g', 'London', 'lion knight longbow maa bill axe', 'William the Conqueror built its Tower to keep the city quiet.'],
      ['york', 15, 32, 'g', 'York', 'hob levy longbow bill maa', '1066: two battles for the north within a week, the second at Stamford Bridge.'],
      ['hastings', 32, 45, 'g', 'Hastings', 'axe levy maa welsh hob', '1066: King Harold and his axemen hold a hill against the Normans until evening.'],
      ['conwy', 14, 71, 'p', 'Conwy', 'welsh longbow knight levy hob', '1283: Edward I builds a castle in Wales, finished in only about four years.']],
    vikings: [
      ['uppsala', 52, 12, 's', 'Uppsala', 'ragnar huskarl seer bers maiden bow', 'Kings were buried here, and a great temple is said to have stood beside their mounds.'],
      ['lindis', 16, 13, 'g', 'Lindisfarne', 'raider jav bers bow varang', '793: the raid on this monastery begins the Viking Age.'],
      ['hedeby', 33, 25, 'g', 'Hedeby', 'huskarl raider jav maiden bow', 'The biggest market town of the north, with a wall in a half circle.'],
      ['birka', 34, 9, 's', 'Birka', 'maiden seer bow jav varang', 'The warrior in a famous grave here, buried with sword and horses, was a woman.']],
    mongols: [
      ['karakorum', 70, 19, 'p', 'Karakorum', 'khan keshig lancer ha bomb mang', '1235: a capital of stone for a people who lived in tents.'],
      ['samarkand', 69, 38, 'd', 'Samarkand', 'mang xbow foot lancer ha', '1220: Genghis Khan takes one of the richest cities on the Silk Road in a few days.'],
      ['kyiv', 50, 32, 'p', 'Kyiv', 'ha scout foot lancer mang', '1240: the riders of Batu Khan break through the walls.'],
      ['baghdad', 53, 52, 'd', 'Baghdad', 'bomb keshig xbow foot scout', '1258: the Mongols end five hundred years of caliphs in the city.']],
    jerusalem: [
      ['jerusalem', 50, 88, 'd', 'Jerusalem', 'baldwin balian templar hosp xbow serg', '1187: Balian defends the city against Saladin with hardly a knight left.'],
      ['krak', 53, 70, 'd', 'Krak', 'hosp serg teut xbow pilgrim', 'The mightiest castle of the Hospitallers. It was never taken by storm in their first hundred years.'],
      ['acre', 33, 64, 'p', 'Acre', 'teut templar xbow pilgrim turco', '1291: the last big city of the kingdom falls after six weeks.'],
      ['jaffa', 32, 82, 'd', 'Jaffa', 'turco serg xbow pilgrim balian', '1192: Richard the Lionheart jumps ashore and wins the city back.']],
    samurai: [
      ['kyoto', 88, 50, 'g', 'Kyoto', 'musashi sam yumi sohei kiba ashi', 'The city of the emperor for more than a thousand years.'],
      ['kamakura', 88, 27, 'g', 'Kamakura', 'kiba yabu yumi sam ashi', '1192: the first shogun rules Japan from here.'],
      ['hakata', 71, 58, 'g', 'Hakata', 'ashi yabu sohei yumi ninja', '1274 and 1281: samurai fight the Mongol landings here, and storms sink the fleets.'],
      ['nagashino', 86, 72, 'g', 'Nagashino', 'teppo ashi ninja sohei sam', '1575: guns behind a wooden fence stop the most feared cavalry of Japan.']]
  },
  nap: {
    britain: [
      ['london', 31, 14, 'g', 'London', 'wellington grena dragoon rifles rha redcoat', 'From here Britain pays half of Europe to fight Napoleon.'],
      ['edinburgh', 12, 18, 'p', 'Edinburgh', 'highland redcoat ldrag grena rha', 'The Highland regiments march to war in kilts, with their pipers in front.'],
      ['plassey', 49, 12, 'g', 'Plassey', 'sepoy ldrag rha redcoat rifles', '1757: a trading company wins Bengal, and most of its soldiers are Indian.'],
      ['waterloo', 34, 33, 'g', 'Waterloo', 'rifles highland dragoon redcoat sepoy', '1815: Wellington holds his ridge until the Prussians arrive.'],
      ['gibraltar', 13, 38, 'p', 'Gibraltar', 'rha grena redcoat highland sepoy', '1783: the Rock has held out for more than three and a half years.']],
    france: [
      ['paris', 15, 59, 'g', 'Paris', 'napoleon guard cuir art lancer volt', 'Napoleon crowns himself emperor here in 1804.'],
      ['austerlitz', 34, 52, 'g', 'Austerlitz', 'cuir hussar line volt guard', '1805: Napoleon beats two emperors in one day, his greatest victory.'],
      ['toulon', 16, 79, 'p', 'Toulon', 'art sapper line volt hussar', '1793: a gunner of 24 named Bonaparte wins back the harbor.'],
      ['marengo', 34, 71, 'p', 'Marengo', 'hussar line cuir art sapper', '1800: a battle lost in the afternoon and won by evening.'],
      ['somosierra', 34, 89, 'p', 'Somosierra', 'lancer sapper volt line guard', '1808: Polish lancers ride up a mountain pass straight at the cannons.']],
    voc: [
      ['amsterdam', 71, 14, 'g', 'Amsterdam', 'ronin gren horse gun soldier marks', 'The first stock exchange sold shares in the Dutch East India Company.'],
      ['leiden', 53, 31, 'g', 'Leiden', 'pike boarder marks soldier priv', '1574: the Dutch break their own dikes, and boats sail over the fields to save the city.'],
      ['capetown', 71, 34, 'p', 'Cape Town', 'horse pike marks soldier gren', '1652: a garden for passing ships grows into a city.'],
      ['batavia', 88, 23, 'g', 'Batavia', 'ronin priv gun soldier boarder', 'The capital of the company in Asia. Today it is Jakarta.'],
      ['malacca', 88, 43, 'g', 'Malacca', 'gren gun boarder pike horse', '1641: the Dutch take the gate to the Spice Islands from Portugal.']],
    ottoman: [
      ['istanbul', 70, 73, 'p', 'Istanbul', 'suleiman janissary bombard sipahi mehter deli', '1453: giant cannons open the walls, and the city becomes the capital of the sultans.'],
      ['belgrade', 53, 51, 'g', 'Belgrade', 'tunnel janissary azap bombard deli', '1521: Suleiman takes the strongest fortress on the Danube.'],
      ['mohacs', 71, 53, 'g', 'Mohacs', 'akinci deli mehter sipahi janissary', '1526: the cannons of Suleiman decide a battle for Hungary in about two hours.'],
      ['gallipoli', 52, 72, 'p', 'Gallipoli', 'azap mehter tunnel janissary akinci', '1354: an earthquake breaks the walls, and the Ottomans have their first city in Europe.'],
      ['cairo', 86, 68, 'd', 'Cairo', 'sipahi azap akinci bombard janissary', '1517: muskets and cannons beat the best riders of Egypt.']]
  },
  ww: {
    usww: [
      ['washington', 14, 41, 'g', 'Washington', 'murphy sherman gi baz para mg', 'The Pentagon, still the biggest office in the country, is built in 16 months.'],
      ['detroit', 13, 21, 'g', 'Detroit', 'sherman ht mg gi baz', 'Its car factories change over to tanks and bombers.'],
      ['toccoa', 32, 33, 'g', 'Toccoa', 'para sniper baz gi mg', 'Paratroopers get fit here by running up a mountain, three miles up and three miles down.'],
      ['pearl', 16, 78, 'g', 'Pearl Harbor', 'ht gi mg flamer sniper', '7 December 1941: a surprise attack brings America into the war.'],
      ['sandiego', 14, 61, 'd', 'San Diego', 'flamer gi baz ht para', 'Marines train here for the islands of the Pacific.']],
    germany: [
      ['berlin', 51, 27, 'g', 'Berlin', 'panzer pzg ht faust mg scharf', 'May 1945: the war in Europe ends in the ruins of the city.'],
      ['hamburg', 50, 9, 'g', 'Hamburg', 'light rifle faust mg mortar', 'The biggest harbor of the country, and one of its most bombed cities.'],
      ['normandy', 31, 14, 'g', 'Normandy', 'mg rifle mortar scharf faust', '6 June 1944: 156,000 Allied soldiers land here in one day.'],
      ['ardennes', 34, 52, 'g', 'Ardennes', 'panzer pzg mortar rifle ht', 'December 1944: the last big German attack in the west, through snow and fog.'],
      ['sedan', 52, 46, 'g', 'Sedan', 'light ht pzg rifle scharf', 'May 1940: tanks come out of a forest that was thought to be impossible to cross.']],
    soviet: [
      ['moscow', 71, 17, 's', 'Moscow', 't34 lady ppsh katyusha gunner conscript', 'December 1941: the attack freezes to a halt just outside the city.'],
      ['leningrad', 88, 11, 's', 'Leningrad', 'katyusha gunner conscript atr ppsh', '1944: the city has survived a siege of 872 days.'],
      ['stalingrad', 88, 31, 's', 'Stalingrad', 'ppsh ot34 conscript atr gunner', '1943: after five months of fighting from house to house, the war turns.'],
      ['kursk', 70, 37, 'p', 'Kursk', 't34 atr katyusha conscript ot34', '1943: thousands of tanks meet in one of the biggest battles in history.'],
      ['sevastopol', 87, 51, 'p', 'Sevastopol', 'lady cossack ppsh conscript gunner', '1942: Lyudmila Pavlichenko, the most successful woman sniper ever, fights here.']],
    japan: [
      ['tokyo', 86, 74, 'g', 'Tokyo', 'officer lt mg marine at rifle', '2 September 1945: the war ends with a signature on a ship in Tokyo Bay.'],
      ['singapore', 34, 72, 'g', 'Singapore', 'lt marine rifle officer mortar', '1942: the fortress falls to an army that came down through the jungle, partly on bicycles.'],
      ['saipan', 52, 65, 'g', 'Saipan', 'marine sniper lt rifle mortar', '1944: from this island bombers can reach Japan.'],
      ['iwojima', 69, 58, 'd', 'Iwo Jima', 'mg sniper flame mortar rifle', '1945: a small island with 18 km of tunnels underneath.'],
      ['okinawa', 68, 80, 'g', 'Okinawa', 'officer mg mortar rifle at', '1945: the last great battle of the war lasts 82 days.']]
  },
  mod: {
    usmod: [
      ['washington', 15, 34, 'g', 'Washington', 'abrams ranger jav himars marines mg', 'Orders to troops on every continent come from the Pentagon.'],
      ['alaska', 13, 14, 's', 'Alaska', 'sniper ranger humvee marines jav', 'Arctic troops train here in winter, far below zero.'],
      ['norfolk', 32, 22, 'g', 'Norfolk', 'marines himars mg humvee jav', 'The biggest naval base in the world.'],
      ['texas', 14, 55, 'd', 'Texas', 'abrams ifv mg marines jav', 'Fort Bliss, home of the 1st Armored Division, is bigger than some countries.'],
      ['pendleton', 32, 43, 'd', 'Pendleton', 'marines ifv sniper humvee mg', 'Marines practise landings on 27 km of Californian beach.']],
    israel: [
      ['telaviv', 32, 82, 'g', 'Tel Aviv', 'merkava spike nlos cmdo negev golani', 'Headquarters of the army, in the middle of the biggest city.'],
      ['haifa', 31, 63, 'g', 'Haifa', 'cmdo golani negev spike mortar', 'The big harbor of the north, below Mount Carmel.'],
      ['galilee', 50, 56, 'g', 'Galilee', 'golani sniper mortar spike negev', 'Hills where the Golani Brigade has trained since 1948.'],
      ['negev', 50, 76, 'd', 'Negev', 'merkava nlos jeep mortar golani', 'A desert that covers half the country. Tank crews learn their trade here.'],
      ['eilat', 13, 75, 'd', 'Eilat', 'jeep cmdo sniper golani spike', 'The southern tip, a harbor on the Red Sea.']],
    iran: [
      ['tehran', 69, 51, 'd', 'Tehran', 'tank sof truck cmdo militia mg', 'The capital, at the foot of mountains more than 5,000 m high.'],
      ['tabriz', 51, 35, 'p', 'Tabriz', 'militia sniper tech sof mg', 'Gate to the northwest, for centuries a stop on the Silk Road.'],
      ['isfahan', 69, 70, 'd', 'Isfahan', 'truck tank militia sof mg', '"Half the world", people said, so beautiful is this city.'],
      ['shiraz', 86, 64, 'd', 'Shiraz', 'tech bomber cmdo militia sniper', 'City of poets, near the ruins of Persepolis.'],
      ['bandar', 86, 84, 'd', 'Bandar Abbas', 'truck tech mg militia cmdo', 'On the Strait of Hormuz, where a fifth of the oil of the world passes.']],
    china: [
      ['beijing', 70, 13, 'g', 'Beijing', 'mbt sof rocket pla hj mg', 'The capital, a short drive from the Great Wall.'],
      ['chengdu', 51, 16, 'p', 'Chengdu', 'light mortar scharf sof pla', 'Behind it the mountains start. Light tanks climb where heavy ones cannot.'],
      ['qingdao', 88, 11, 'g', 'Qingdao', 'rocket hj scharf pla mg', 'Home of the northern fleet.'],
      ['shanghai', 88, 29, 'g', 'Shanghai', 'mbt pla hj light mortar', 'The busiest container harbor in the world.'],
      ['hainan', 70, 31, 'g', 'Hainan', 'sof light mg pla mortar', 'A tropical island as big as Belgium.']]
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
/* which land every spot belongs to (SEA: none), how far it is from the shore, and how high the ground is */
function ground(M) {
  if (M.G) return M.G; const u = NS.indexOf(M.era) * 13.7, KEYS = M.keys, id = new Uint8Array(N * N), sh = new Float32Array(N * N), hi = new Float32Array(N * N), P = KEYS.map(k => [M.lands[k].x, M.lands[k].y]);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i + .5) / N * 100, y = (j + .5) / N * 100, a = x + (fbm(x * .11 + u, y * .11) - .5) * 15, b = y + (fbm(x * .11 + 50 + u, y * .11 + 20) - .5) * 15, o = j * N + i; let d1 = 1e9, w = 0;
    for (let k = 0; k < P.length; k++) { const d = hypot(a - P[k][0], (b - P[k][1]) * 1.04); if (d < d1) { d1 = d; w = k } }
    const c = 11.4 + (fbm(x * .2 + 7 + u, y * .2 + 3) - .5) * 5 - d1 - max(0, 3.2 - x, 3.2 - y, x - 96.8, y - 96.8) * 2.2; id[o] = c > 0 ? w : SEA; sh[o] = c; hi[o] = fbm(x * .24, y * .24) * 1.1 + noise(x * .9, y * .9) * .16
  }
  return M.G = { id, sh, hi }
}
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), GR = { g: [104, 134, 74], p: [156, 150, 88], d: [198, 170, 112], s: [196, 206, 210] };
let img = null;
function paint(cv, o) {
  const M = map(o.era), { keys: KEYS, lands, ways } = M, { id, sh, hi } = ground(M), W = cv.width, g = cv.getContext('2d'), own = KEYS.map(k => o.own[k]), col = own.map(f => hex(o.col(f))), base = KEYS.map(k => GR[lands[k].ground]);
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
  const free = (x, y) => KEYS.every(k => { const { x: a, y: b } = lands[k]; return abs(a - x) > 5.6 || y < b - 6 || y > b + 7.4 }) && ways.every(([a, b]) => { const p = lands[a], q = lands[b], dx = q.x - p.x, dy = q.y - p.y, t = clamp(((x - p.x) * dx + (y - p.y) * dy) / (dx * dx + dy * dy), 0, 1); return hypot(p.x + dx * t - x, p.y + dy * t - y) > 1.7 });
  for (let i = 0; i < 520; i++) {
    const x = tab[i + 700] * 100, y = tab[i + 1500] * 100, q = floor(y * N / 100) * N + floor(x * N / 100), k = id[q]; if (k === SEA || sh[q] < 1.3 || !free(x, y)) continue; const t = lands[KEYS[k]].ground, s = .8 + tab[i] * .5;
    if (i % 4 === 0) { g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.moveTo(x - 1.6 * s, y); g.lineTo(x + 2.2 * s, y); g.lineTo(x + .2, y - 1.8 * s); g.fill(); g.fillStyle = t === 'd' ? '#a98a58' : t === 's' ? '#8b98a3' : '#7d7a68'; g.beginPath(); g.moveTo(x - 1.6 * s, y); g.lineTo(x, y - 2.4 * s); g.lineTo(x + 1.6 * s, y); g.fill(); g.fillStyle = t === 'd' ? '#d9bd85' : '#eef2f5'; g.beginPath(); g.moveTo(x - .55 * s, y - 1.6 * s); g.lineTo(x, y - 2.4 * s); g.lineTo(x + .1 * s, y - 1.3 * s); g.fill() }
    else if (t !== 'd') { g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(x + .3, y, .7 * s, .3 * s, 0, 0, 7); g.fill(); g.fillStyle = t === 's' ? '#4d6b5e' : i % 3 ? '#486a36' : '#5a7d42'; g.beginPath(); if (t === 's') { g.moveTo(x - .7 * s, y); g.lineTo(x, y - 1.9 * s); g.lineTo(x + .7 * s, y) } else g.arc(x, y - .7 * s, .75 * s, 0, 7); g.fill() }
  }
  /* roads: solid when both ends are yours, brighter where you can march */
  for (const [a, b] of ways) {
    const p = lands[a], q = lands[b], A = !o.plain && o.own[a] === o.me, B = !o.plain && o.own[b] === o.me, mx = (p.x + q.x) / 2 + (q.y - p.y) * .09, my = (p.y + q.y) / 2 - (q.x - p.x) * .09;
    const run = (w, c, l) => { g.lineWidth = w; g.strokeStyle = c; g.setLineDash(l); g.beginPath(); g.moveTo(p.x, p.y); g.quadraticCurveTo(mx, my, q.x, q.y); g.stroke() };
    run(1.5, 'rgba(20,16,10,.55)', []); if (A && B) run(.85, '#dbe9ff', []); else run(A || B ? .95 : .7, A || B ? '#ffe08a' : '#e2d3ae', A || B ? [1.5, 1.4] : [.9, 1.5])
  }
  g.setLineDash([]);
  /* towns: a round tile with the flag of whoever rules there. A crown marks a capital that its own nation still holds */
  for (const k of KEYS) {
    const { x, y } = lands[k], f = o.own[k], mine = f === o.me, home = lands[k].home && f === lands[k].f, R = home ? 4.8 : 4.1;
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(x + .3, y + .7, R + .5, R + .3, 0, 0, 7); g.fill(); g.fillStyle = mine ? '#ffffff' : '#15181c'; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.fillStyle = o.col(f); g.beginPath(); g.arc(x, y, R - .55, 0, 7); g.fill();
    o.flag(g, f, x - 2.75, y - 1.75, 5.5, 3.6); g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = .18; g.strokeRect(x - 2.75, y - 1.75, 5.5, 3.6);
    if (home) { g.fillStyle = '#f2c94c'; g.strokeStyle = '#3a2a08'; g.lineWidth = .3; g.beginPath(); g.moveTo(x - 1.9, y - 3); g.lineTo(x - 2.3, y - 5.6); g.lineTo(x - .95, y - 4.5); g.lineTo(x, y - 6.1); g.lineTo(x + .95, y - 4.5); g.lineTo(x + 2.3, y - 5.6); g.lineTo(x + 1.9, y - 3); g.closePath(); g.stroke(); g.fill() }
  }
  if (o.dark) { g.fillStyle = 'rgba(13,16,20,.35)'; g.fillRect(0, 0, 100, 100) }
}
root.EraWorld = { map, paint };
})(typeof window === 'undefined' ? globalThis : window);
