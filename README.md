# Era Clash

A two-lane, real-time card battler. Pick an army from one of six eras, five of history and one still to come, and push down two lanes to take the enemy's outposts and HQ.

- **6 eras, 23 armies, 191 cards**
  - Ancient (BC): Sparta, Rome, Qin China, Achaemenid Empire
  - Medieval: Samurai Japan, England, Mongol Empire, Kingdom of Jerusalem, Vikings
  - Modern Era: Napoleonic France, British Empire, Dutch East India Company, Ottoman Empire
  - WWII: Germany, Imperial Japan, United States, Soviet Union
  - Present day: United States, China, Iran, Israel
  - Next (science fiction, only in Quick battle and Sandbox): Man, Machines
- Every army has its own passive, signature power, 8 starting cards (the Mongols have one more to swap in, the Vikings two), era-themed map, towers and national flag.
- **Campaign**: a story. The Curator, a collector from the year 3000, steals the best warriors of every age; the player follows with the Time Scout, who is not human. Every battle picks the army you lead (`TALE`), so you play them all (China only if you choose its side in the last battle), and teaches one warrior. 22 battles really happened: before the fight you get the decision its commander had to make, your order changes how the battle plays, and afterwards you read what they chose and how it ended. The other 8 are the Curator's what-ifs, each starting from something true. A History book collects the pages. Each era has five battles and a boss, shown on a map; after Present day comes the finale in the year 3000. The story lends you each army complete, with its hero. Every army you have led then has its own **army road** of ten battles, fought with your own cards: it starts with five basic cards and wins the stronger ones, and the hero last. **Supply boxes** from every kind of battle hold XP for one card of your choice, up to level 20. A **daily challenge** pays extra once a day. Every battle has 3 stars: win (1), take the HQ (2), take it in under 2 minutes (3, `STAR_T`). Each new star makes the boxes of that win bigger, and all 18 stars of an era unlock a special ability for each of its heroes (`HAB`, run by `stepHab`), for the player only and in every mode. Every army has either a hero or a signature card (`sig`). **Quick battle** offers the eras you have opened, uses your own cards and levels, and sends an enemy of about your strength. Its second map, **Thermopylae**, is a stand: one bridge, no enemy base, and ten waves to survive. **Sandbox** lets you try any deck: every army and card of every era, no clock, unlimited supply if you want it.
- **Conquest**: one longer match without a time limit on a big open map with one to three rivals: Short has 16 bases and much more gold, Long 24 bases on a much bigger map. Clouds cover everything you have not seen or no longer watch. You build up your bases, lead three armies, fight over the two or three resources each age needs (or trade for them), pick six troops for a fixed bar where only supply is the limit, make workers from the same bar (they dig up a resource or bring in more supply), spend leader points on war, wealth or defense, keep veterans alive, and pick a new army every age. Against the computer for now; all sides already follow the same rules, so online players can take the other seats later.
- **Crossroads**: conquer a map of 20 real places, one short battle at a time. You start in the ancient world with one of its two basic armies and three weak recruits. Veterans join after three wins, champions (heroes and heavy tanks) only when a capital falls. Take the capital of an army and you may lead it in the next conquest; the strongest army of each era holds the door to the next era. You only meet the other nations of that era, and every place has its own mix of troops. Each nation has six or seven kinds of troops, a place is held by three of them (four in a capital), and you lead up to four. They stand at the top of the field, yours on the left and the enemy's on the right. Pick one of yours, wait until it is loaded and send it down one of six lines across a long, open field. This mode is always played sideways: on a phone you turn the phone. A small tower guards both ends of every line, and once it is down whoever gets through pushes the bar. The only power is the charge: the picked troop on all six lines at once. Every place you take pays gold and lets you choose a new character, a crown marks a capital, and the other nations fight over the map too.
- A computer opponent with three difficulties, plus a watch mode (computer vs computer).

It is a plain web page with real-time 3D graphics: no build step and nothing to install. The 3D library (three.js, MIT licence) is included in `vendor/`; the only outside files are two Google Fonts. Keep the files together: `index.html` needs `story.js`, `gfx3d.js`, `gfx3d-scene.js`, `gfx3d-next.js`, `gfx3d-town.js`, `waterways.js`, `clouds.js`, `world.js`, `sound.js`, `music/` and `vendor/` beside it.

## Run it

Either open `index.html` in a browser, or serve the folder (better for testing):

```
python -m http.server 8765
```

then open http://localhost:8765.

## Views

The match can be played sideways or vertically (phone style, your base at the bottom). The Settings page has a View option (Auto, Vertical, Horizontal) and there is a flip button during a match. Auto follows the shape of the screen.

The rules always use the 32 x 18 sideways map. Only drawing and input change: see `/* ---------- view` in the script (`V` maps a map point to the screen, `vw` a unit). New flat drawing code should go through those helpers; the 3D view has its own camera (`frameCam`).

## Graphics

The match is drawn in 3D by default. The Settings page has a Graphics option to switch to the older flat drawing, which is also used automatically when a browser has no WebGL. The 3D view only reads the match and never changes it, so rules and balance are the same in both.

| File | What it holds |
|---|---|
| `gfx3d.js` | The models, built in code from simple shapes: soldiers (`helm`, `arms`, `shieldOn`, `torso`), horses, vehicles, aircraft, defenses, towers and HQs. They read `PAL` and `LOOK` from `index.html`, so a new card using existing parts gets its 3D look for free. Models face +X. |
| `gfx3d-scene.js` | Camera, ground, river, bridges, scenery per era (`SCEN`), shots, effects, unit states, the frame loop (`draw`), card pictures and army portraits. |
| `gfx3d-next.js` | Everything of the era Next: armour, energy blades and rifles (`helm`, `body`, `arms`, `shine`), the robots (`draw`, by `L.m`), their aircraft, defenses, tower guns and homes. `seg` and `zig` draw beams and lightning. |
| `world.js` | The maps of Crossroads, one per era: the 20 places with their troops (`men`) and history, the roads between them, and the picture of the map (`paint`). |
| `sound.js` | All sound effects, made by the browser, the player for the theme, and the volumes. |
| `music/` | The theme (`theme.mp3`), its score (`score.py`), how it is made (`render.py`) and where the instruments come from (`README.txt`). |
| `clouds.js` | What the player can see in Conquest: when each spot of the map was last seen, and how thick the clouds are there now. |
| `waterways.js` | Makes a Conquest map: rivers, bridges, bases, roads and scenery, and the shortest ways over land and water. |
| `gfx3d-town.js` | The Conquest buildings: market, houses, barracks, stables, storehouse, workshop and healers in the style of each age (`WORK`), one landmark per army (`LM`), and the markers on the ground of a base (`field`). |
| `vendor/three.min.js` | three.js r188, trimmed to the parts used. A new three.js class has to be added to the bundle first (esbuild, one entry file that re-exports the classes, `--format=iife --global-name=THREE`). |

Attacks: `attackPose` in `gfx3d-scene.js` follows each unit's real attack timer, so the wind-up ends and the blow lands on the tick the damage is dealt. `swipe` draws the slash or thrust, `melee` and `arrive` the hit, `SHZ` and `TAIL` set how big shots and their trails are. Trails and slashes are bluish for the player and reddish for the enemy. A new weapon needs its motion (`return 'swing' / 'thrust' / 'shoot' / 'throw'` in `arms`) and, if it stabs, an entry in `STAB`.

Health bars, labels and taps stay on the flat canvas on top (`overlay3`).

### Keeping it fast

- `loop` in `index.html` runs the rules 60 times a second and draws only when something changed, so 120 Hz screens do no extra work. `hud` only touches the page when a value changes (`txtTo`, `htmlTo`, `put`).
- Scenery never moves: `bakeShadows` draws its shadows once into a picture the ground reads. Only `dyn` models cast live shadows. Scenery uses the cheaper material `p`, units use `s`.
- On phone-sized maps the battle uses lighter models (`setLite`). Card pictures and big screens keep the full ones.
- `warm` loads every model and effect of both decks in the first frame, so nothing stutters when it first appears. A new kind of shot or effect should be added there.
- `pace` watches the real frame time. Below about 50 frames a second it steps through `TIERS` (sharpness, then shadows) and remembers the step for a day (`ec-quality`).
- Smoke is limited in `push`, because layers of see-through smoke are the slowest thing to draw.
- Long jobs are cut into small steps so nothing freezes. Card pictures wait in a queue (`later`, `pump`): what you can see first, the rest while the menu is idle. The land (`growLand`, `buildOpen`, `paintOpen`) is built a few milliseconds a frame when an age changes, and the old land stays until the new one is ready.
- `ahead` prepares shaders in the menu, and `warmNext` the models of the coming age while you research it.
- `weld` in `gfx3d.js` packs each finished model small, and `prim` reuses the basic shapes. `Stage` remembers its batches and only sends colours that changed.
- `fitShadows` keeps the shadow picture as sharp as the screen needs and no larger. Moving shadows are redrawn every second frame.
- Everything on the field is a `Body`, with all its fields listed there. Add a new field to `Body`, or the rules get slower. Conquest saves hold only what differs from a blank `Body` (`slim`).

## How the code is laid out

The game itself is in `index.html`. The script is one block, in this order:

| Section (search for) | What it holds |
|---|---|
| `const F={` | **All armies and cards**: names, costs, stats, passives. Most balance work happens here. |
| `/* ---------- view` | Horizontal and vertical camera helpers. |
| `/* ---------- stats` | Turns card data + army passive into the live numbers; card tooltip text. |
| `/* ---------- rules` | Placement rules, playing cards, tactics, targeting, lane logic, combat. |
| `function step(dt)` | One simulation tick (60 per second): supply, units, towers, projectiles, deaths, win check. |
| `/* ---------- computer opponent` | The AI (`aiSide`). Works for either side. |
| `/* ---------- art` | `PAL` (uniform colours), `LOOK` (how each card is drawn), `THEME` (map per era), `NAT` + `natFlag` (national flags), sprite functions, effects, map painting. |
| `/* ---------- UI` | Hand, supply bar, menu pages, card sheet, input. |
| `/* ---------- less text` | `inf(label, html)`: the small round i. Its text waits in a `<template>` and opens in a bubble (`#tip`) with a tap, or by pointing at the i or at a box marked `data-hov` with a mouse. |

### Less is more
Pages show only what a player needs to choose or to press. Everything that explains goes behind an i (`inf`), stays under about 60 words and never sits inside another button. Sheets (`openSheet`) get their X by themselves; they also close with a tap beside them, Esc or, on a phone, by pulling them down. The story before a battle is folded up on phones (`SV.tl` remembers the player's choice), and what really happened waits behind the History button of the result (`histOf`).

### Card fields (in `F`)

`Tr(name,cost,{...})` is a troop, `Bd(...)` a defense, `Sp(...)` a tactic.

- `hp`, `dmg`, `hit` (seconds between attacks), `rng` (tiles), `spd` (tiles/second), `n` (squad size), `r` (body radius)
- `tg`: what it can hit. `'g'` ground, `'x'` ground and air, `'a'` air only, `'B'` buildings only
- Special units: `spot` (balloon: friendly shooters within that radius reach farther), `last` (squad: extra damage per fallen comrade), `ship` (sails the whole river and passes under the bridges, masts folded: `e.fold` in `gfx3d.js`, `underB` in `gfx3d-scene.js`, a broadside to each side), `boat` (rows across the river), `steal` (supply taken per hit on a tower), `raid` (ignores troops, share of ranged damage avoided at a gallop) with `burn` (damage a second for 3s), `dig` (underground until it reaches a defense or tower, then a fuse of that many seconds), `lim` (a camp stops after that many units).
- `sig:1` marks a signature card, for armies without a hero: gold star and ring, a banner when it is called in, and a `HAB` ability. `hov` is what a hovercraft unloads across the river (`stepHover`), `rope` the soldiers a helicopter lets down where it was sent (`stepRope`), `far` the shortest range of the railway gun (`stepRail`), and `ship` is 1 for a broadside ship, 2 for fast boats and 3 for the battleship, which bombers can attack (`stepShip`).
- `alt` marks a card that is in the collection but not in the starting deck (see `base`). A new card never replaces an old one: the old one gets `alt` and stays selectable. `conq` makes a hero stronger with every troop he defeats, `bring` (`['legion',2]`) lets him arrive with company, `brood` (`['clay',3,6]`) raises that many troops of a card every so many seconds, `duel` gives extra damage and protection while only one enemy troop is near, `crowd` more attack speed for every enemy close by, and `hunt` (a sniper) picks the strongest soldier in reach (`prey`) and multiplies damage to heroes. A boss with a fifth entry in `BOSS` is a character from `VILLAIN`: he has lines but no card.
- Flags: `air`, `veh`, `sp` (splash radius), `sweep` (a melee swing that hits every ground enemy in front, up to this many tiles away), `ch` (charge), `av` (damage multiplier vs vehicles), `armor`, `heal`, `aura` (`'rally'` / `'haste'`), `kam` (explodes), `seek` (hunts troops), `soft` (share of damage lost against outposts and HQs), `fade` (drawn washed out until it attacks), `brace` (share of ranged damage blocked with shields up, at half speed), `stealth` (untargetable until it strikes), `run` (one bombing pass down the lane, this many bombs), `star` (thrown while closing in, melee takes over up close; with `crew` it is the archer on a chariot, who shoots his own targets all the time), `crumble` (seconds until it falls apart), `trample` (damage per second to troops underfoot), `mark` (unarmed, nearby enemies take more damage), `para` (drops anywhere), `flame`, `hero`, `spawn` + `every` (spawner building), `life` (defense lifetime), `intercept` (Iron Dome)
- Animals and the desperate: `scare` (cavalry, chariots and elephants within that many tiles turn round and run, `flee`/`brave` in `step`; heroes and bosses do not), `sniff` (goes for vehicles within that many tiles first) with `stray` (the chance that a bomb dog picks its own side's vehicle), `eat` (share of health two hurt ones nearby get back when a soldier falls, `feast`). `pet` in `LOOK` picks the animal (`pet()` in `gfx3d.js`). The `meth` tactic (Pervitin) sets `u.meth`, then `u.tire` for the crash; `pep(u)` is the pace of a unit from all such boosts. `PS.not` keeps the cheap mobs out of the waves at Thermopylae
- Tactic kinds: `dmg`, `dot`, `shield`, `rush`, `meth`, `heal`, `regen`, `frost`, `cyber`, `plague`, `trade` (pays supply back), `mine`. `shield`, `rush` and `regen` stay on the troops that were in the area, wherever they go next. `soft(e)` is how much a protected troop still takes: use it for every new kind of damage that does not go through `hurt`

To add a card: add it to the army in `F`, then add a matching entry in `LOOK` so it has art. A new kind of helmet, weapon, vehicle or building needs drawing twice: in `gfx3d.js` for 3D and in the art section of `index.html` for the flat view.

### The era Next

`ERAS` holds the five eras of history; `ERAX` is the same list plus `NXT`. `eraL()` gives the list for the mode that is open: Next only in Quick battle and Sandbox, where both armies and all their cards are open from the start. Campaign, Conquest, Crossroads and the daily challenge use `ERAS` and never pick Man or Machines.

- **Man**: every soldier has a shield (`ps`, a share of health; the passive `psAll` gives everybody a little). `shielded` stops shots, explosions and beams, but not blades (`src.melee`); it comes back after 4.5 s without a hit. `dome` is the big shield of a Shield carrier. Also `leap` (jump troops), `pierce` (rail gun), `pilot` (climbs out of the Walker), `ramp` (Beam tower), `nova` (General Cole's shield bursts).
- **Machines**: `link` (faster shots for each robot close by), `fix` (Repair spider), `copy` (Mimic), `hive` (Drone carrier), `chain` (Arc tower), `mind` (Zero moves into another machine), `quick` (the Robot factory speeds up). `bot` marks what an EMP knocks out.
- Names and looks are our own: nothing from films, books or other games.

### Signature powers (`POW`)

Every army has one power, charged by spending supply (`PNEED`) and used with the button beside the supply bar or the Q key. `on(side, army)` tells whether it is active right now. Units that only a power brings are in `EX`. To add or change one: its entry in `POW`, its effect in `power(s)`, when the computer uses it in `aiPower(s)`, and an icon in `spellIcon`.

### Menu pages

The menu is five pages inside `#setup`: `#pg-army`, `#pg-cards`, `#pg-battle`, `#pg-guide`, `#pg-set`. `go(page)` switches between them (`PAGES` is their order, used by the tab bar and by swiping). Pictures are drawn by `art()` only for the page on screen, so call it after changing a page's HTML.

### Writing the story (`story.js`)
- All words of the campaign are in `story.js`; nothing in it changes the rules. `STORY.script.bc1` to `mod6` and `fin` hold the dialogue as plain lines, `Name: what they say`, under six moments: BEFORE, START, ENEMY TOWER FALLS, YOUR TOWER FALLS, WIN and LOSE. Empty moments are skipped. The top of the file explains it with an example. It also says what the dialogue should sound like: plain, specific and true to the moment, no speeches or jokes. The Curator's and Hitler's short lines during a battle are in `VILLAIN` in `index.html`.
- `STORY.history` has one page per battle: the question it answers, what to know before, and what really happened. Keep the facts checked: `real: true` only when these armies, or the people they stand for, really fought there. The other pages are what-ifs: they start from something true and say where the truth stops.
- `STORY.choice` has the decision before every real battle: who had to decide, the question, both orders (`a` and `b`), which one was really given (`did`, left out when nobody wrote it down) and how it turned out (`then`).
- In `index.html`, `script(key)` reads the lines, `voice(moment)` plays them in a battle, `talk` shows them on a page and `openBook` is the History book.

### Campaign
- `TALE[era]` is the story: one line per battle with your army, the enemy, the warrior to learn, name, date, twist, lesson and how to use the warrior. What people say, the orders and the history pages are in `story.js`. `SV.prog[era]` is the number of battles won in an era (0 to `STAGES`), `opened(era)` says if it is unlocked, `stageOf(era, i, me)` turns a line into a battle. `lead()` sets `S.me` to the army of the chosen battle; only endless battles let the player choose. Twists: `rush`, `fort`, `power`, `sky` (the enemy deck loses everything that can shoot at aircraft), `night` (survive `HOLD` seconds) `snow` (the same with a slower enemy), `camp` (destroy the war camp within `CAMPT` seconds), `many` (more but weaker enemies), `mud` (everyone is slow between `MUD`) and `ice` (cross the river anywhere, no ships). `GRD` is the ground of the current battle, for the rules and both views. Battle 6 is the boss (`BOSS`).
- There are 22 real battles, 7 what-ifs and the last boss, in order of date within an age. `rowOf(era, i)` gives the row that counts now. The last Present-day battle (the USA against China, a war that never happened) can be led from both sides: `TALEB` is China's row and `SV.side` the choice. No other battle may set those two against each other.
- `CHOICE[key]` is what the two orders of a real battle do: `dmg`, `hp`, `spd` and `reg` (your troops and supply, in %), `sup` and `low` (your or the enemy's supply at the start), `twr` and `hq` (tower health in %), `free`, `dig` and `at` (troops, defenses or late help), `pow` (power charged), `wait` (the enemy starts later) and a few more in `orders`. `effT` writes the line the player reads from the same numbers, so text and rules cannot differ. `SV.pick` remembers the order.
- `GUEST` holds the stand-in enemies of the campaign (Northumbria, Norway, France 1415, England 1667, the Dutch navy, the Mamluks, Syria, Iraq): the troops of an existing army with their own name, flag, colors and towers. They are only ever enemies, and they are not in the army lists.
- *Bring the crew home* (`crew`): a tank is stuck beyond the river, nobody can hurt it, and one of your tanks has to reach it within `CREWT` seconds.
- `OLDAT` moves the stars of saves from before the battles were put in this order. It runs once (`SV.cv`).
- Lessons (`story`, `lesson`, `stepStory`): `kill`, `dmg`, `use` or `near`. A finished lesson is kept in `SV.learn` even if the battle is lost, gives you the card for good and gives it XP (heroes excepted: those come from the army road). Learned warriors have 20% less health (`KNOW`) when a boss or the Curator sends them.
- The finale (`S.fin`, `FIN`) uses two armies that are not in `FK`: `scouts` and `curator`. `SV.seen` remembers which story pages were shown. `EASE` tunes the enemy's supply per battle; it was set with computer matches (about 50 to 85% wins for a computer player).
- The map: `mapUI` places the buttons (`SPOT`, percent), `mapShot` in `gfx3d-scene.js` draws the landscape. Move a place in `WAY` there and `SPOT` must follow: `mapShot(...).at` returns the new numbers. `mapArt` has the simple 2D version.
- `stepBoss` sends the boss's champion down a road for free, again and again. `TWIST` holds the text of the twists.
- **Real battlefields**: a battle whose twist is a line of `FIELD` is fought on its own ground with its own rules. `MAP` is the name of the map that is on, `FLD` its line in the table and `m.fld` the same during the match (all empty on the ordinary map). `geo` sets up the ground, `tw` lists the buildings of both sides (`look`: `tent`, `raven` or `junk` instead of a tower, drawn by `landmark` in `gfx3d.js` and `landmark2` in the flat view), `ok` says where cards may go, `start` and `step` run the battle, `W` holds the attacks (`fieldWave`, on the same engine as the Thermopylae map of Quick battle), `goals` and `star` are the three stars, and `ez` how many enemies come. `ez` was set with computer matches: the computer wins about 9 of 10 at Thermopylae and Hakata Bay, 3 of 4 at Stamford Bridge and 2 of 3 at Agincourt, mostly with one or two stars at the later ones.
  - `pass`, Thermopylae: no enemy buildings. Six attacks over three days against the old wall, the Immortals on day two, and some of them behind you on day three.
  - `stam`, Stamford Bridge: one narrow bridge and the axeman on it (`rock`: nobody pushes him away). While he stands, squads of the shield wall line up (`RINGS`; `hold`: where a guard stands and how far it goes). Win by taking the raven banner within 4 minutes. Orri comes at 2:30.
  - `bay`, Hakata Bay: no river, the sea from x 14 on. Enemy squads come in boats (`m.boats`, `sea` on a soldier) from two big ships, your own foot soldiers can row out (`row`). It ends with the typhoon (`m.surv`).
  - `agin`, Agincourt: no river either. Two woods (`wood(x)` is their edge), mud in between, three attacks.
  - Soldiers that only exist there (the axeman, the Hird, Goryeo spearmen, Song crossbowmen, bomb throwers) are in the same table as the extra troops of Crossroads and are no cards.
- `PACE` makes towers weaker in the first three eras and Ancient troops faster, so those matches do not stall. It only applies when both armies are from that era.
- `TOUGH` gives towers more health in quick battles and the sandbox, and `HTW` is the share of their damage that an army's heroes (`HEROT`) and the troops they bring along (`sum`) do to towers there, set so each hero alone needs about 10 seconds for an outpost of its own age. The campaign does not use either, so its difficulty and stars stay as they were.
- Stars (`starsOf`, texts in `goals`) always come from towers: 1 for a win, 2 for the HQ, 3 for the HQ in under 2 minutes. In battles where you hold out (`m.surv`) or destroy a war camp (`m.camp`), every outpost taken is one more star. Once the camp has fallen (`m.campT`) the win is safe and `CAMPX` seconds are left to take outposts.
- `stageOf` also sets the level of a story battle (3 more per era, the boss highest). Both sides fight at it, and your own card counts instead when it is higher.
- `coach` and `TIPS` run the first battle's tips, once (`SV.tut`). The enemy waits until the basics are read.
- For testing, `__ec.unlock()` in the browser console opens every era.

### Conquest
- Search for `CQLEN` in `index.html`. `m.cq` is the match state (`S.conq` in the menu): `sites` (the bases: owner `own`, centre level `lv`, capture `p` and `who`), ages, landmarks, army sizes; gold is `m.p[side].gold`. Sides 0 to 3 are armies (0 is you), side 4 (`NEU`) owns the free towns, `own` -1 is a fallen base. Town buildings are normal entities with a `base`, a `plot` (place) and `bl` (level).
- Every order of any side goes through `cmd(side, order)`: `build`, `up`, `sell`, `grow` (centre), `go` (send armies to a base `b` or a point `x`, `y`; `g` for one army), `arm`, `split`, `join` (a person's three armies), `lead` (spend a leader point), `age`, `ally`, `truce`, `break`, `hire`, `yes`, `no`, `solve`, `card`, `power`. `cqAsk` gives the price and the reason when it is not possible. The computer uses the same function (`cqMind` leads its army, `cqAi` with `CQPLAN` builds), so an online opponent only has to send these orders.
- Every match has its own map, made from the number `m.cq.seed`: `setMap(seed)` fills `SITES` (where the bases are), `WAYS` (the roads, with the points along each) and `TERR` (lakes, hills, rocks, woods). `waterways.js` places the bases by chance but keeps it fair: every home has a farm and a war camp clearly nearer to it than to any other home, and what lies between two neighbours is about as far from both. To try one map again and again, set `SV.cq.seed`. `KIND` is what each kind of base gives, `WORKS` the plain buildings, `LAND` the landmarks (`landmark()` runs those that act on a timer), `SQUAD` and `RIDER` the free troops.
- Two sizes (`SIZE`): the small land has 17 `SITES`, the big one 25. `WX`, `WY`, `BASES` and `LANDS` are set by `setMap(seed, big)`; `CQLEN` says which length uses which. The 8 extra bases (kind `ore`, numbers 17 to 24) are two for every home.
- Resources: `NEED` lists the two or three every age needs, `RES` their names, colors and signs, `resAt` which base has what. `cqRate` works out what a side gets a second (`Q.rate`), `Q.stk` is what it has in store. The store pays for the next age (`AGER` of each), stronger centres (`GROWR`) and the strongest cards: `bigOf` picks one troop per resource (`FIT`), kept in `P.big`; it uses as much as its supply cost, or costs 2 supply more (`stocked`, `cost`). Orders `trade` (needs a Market, price `dealPx`) and `hold` (cards leave alone what the next age costs). `cqDeal` trades for the computer.
- Workers: a base gives its resource only when workers of its owner are there. `WK` has the workers of every army: name, who they were (keep it checked and plain; for Germany and Japan in WWII these are army engineers on purpose, never forced laborers or prisoners) and looks; `EX['w_'+army]` is the unit. A person makes them like troops: `train` (at base `b`, `WSUP` supply, `WTRAIN` seconds; with `w` it stays to work there), then `crew` sends those who wait (`freeW`) to a base `b` or a point `x`, `y`, and `rest` calls one off. Sent to a base that is still to be taken (`sent`, `wto`) they walk behind the troops going there, wait outside and move in once it is ours. The computer has `work` instead: make one and send it at once. One fits for every level of the centre (`roomW`), `yieldOf(n)` is what they bring. Free towns leave workers alone (`canHit`). `stepWork` and `workMind` move them; they have `wk` and `mil` set, take no army space and are left out of `troopsOf`, so they never count as soldiers. When a base falls they go over to whoever takes it (`cqTake`).
- Armies: a person's troops carry `arm` 0 to 2; `Q.arms[side]` holds the picked one (`sel`) and where each is sent (`go`): a base, or from 90 on a point in `Q.pt` (`spotOf`). Computer rivals have no `arms`; their two armies are `arm` 0 and 1.
- Leader points: `GOV` has the three ways, `govGain` gives a point once for each reason, `perk(side, way, step)` asks for an effect, `govAi` spends for the computer. Veterans: `vetGain` counts damage and gives stars (`VET`, `vetNeed`); `cqRest` heals troops at their own bases.
- Allies: a free town can be won over with `ally` (price `allyPx`, up to `ALMAX` at a time). It keeps `own` = `NEU` and gets `ally` (who), `alT` (since when) and `alP` (what was paid). It pays half its gold, sends a soldier every `ALSEND` seconds, lifts the clouds, and joins its ally after `ALTIME` seconds (`allyJoin`). Anybody can pay more before that.
- Deals between armies: `truce` (price `trucePx`, reasons against it `truceNo`) lasts `TRUCE` seconds; `Q.pact[a][b]` is when it ends, `truce(a, b)` asks. `break` ends it early: `Q.word` makes every later deal dearer and `Q.sour` keeps that rival away for a while. `hire` pays a rival to march on a base of another one (`m.ai[side].job`, read by `cqLead`). `cqTalk` makes the offers of the rivals (`Q.ask`), answered with `yes` or `no`. `pal(a, b)` is the one place that says who leaves whom alone; `canHit`, `hurt` and the computer all use it.
- Crises: when an age ends (`age` order) `Q.cri` gets one of the two in `CRIS` for that age, picked by the map number. The order `solve` with `i` 0 or 1 answers it, `cqCris` does so for the computer and when time runs out. Effects that last a while are in `Q.mod` (`modOf`). Rebels and tribes are free troops with `raid` set (`crRiot`).
- Keys: `KEYS` is the list players see with `?`, `cqKeyD` runs those of Conquest. A button that carries `data-k` in the panel or the question box is pressed by that key. The small signs only show with a mouse or after a key was used (`body.kb`).
- Clouds: `CLD` (null when watching) comes from `clouds.js`; `cldLook` marks what your side sees twice a second, `veil(x, y)` and `veiled(entity)` ask. Enemies there are not drawn, cards cannot be placed there (`cqValid`), and `Q.mem` keeps who you last saw in each base. The picture is `cldC` (flat) and `cldG` (3D, `cloudUp` in `gfx3d-scene.js`). Only the player has clouds; rivals know the whole map. A saved match keeps them as text (`fog`).
- The map: `arena(true)` makes it `WX` x `WY` and moves the river (`RX0`, `RX1`, `RM`) far away, so all river rules switch themselves off. `PAN` and `PANY` are what part is on screen, `ZM` the zoom. `arena(false)` puts the normal map back. In 3D, `buildOpen` and `paintOpen` in `gfx3d-scene.js` make the ground and scenery.
- Strengths and weaknesses (Conquest only): `ARMY` gives every army a style (`STYLE`: Attackers beat Shooters beat Defenders beat Attackers, `EDGE` more damage), the name of its strategy, how to play it and its effects. `TRAIT` holds the text of each effect and `trait(army, effect)` its size. Combat effects are in `cqHit`, winter in `cqMire`, income and army space in `cqScan`, speed and health in `cqBuff`. Computer rivals choose their next army against the others (`cqAi`) and play by its style (`mood` and `raid` in `cqLead`).
- There is no base in the middle of the map. The Ancient Wonder stands there: the last entry of `SITES` (number `WON`, kind `won`). It never counts as a base (`BASES` do), its `own` stays -1 and whoever holds it is in `hold`. `stepWonder` runs it, `WBON` has the text of its bonus for each style, `wonOf(side)` the style whose bonus a side has now; the effects are in `cqHit`, `cqScan`, `cqMire` and `waveOf`, the 3D model is `wonder` in `gfx3d-town.js`. Gold mines and fortresses (kind `cap`) lie between neighbours, one pair north and south, the other west and east, by chance.
- Army space: `roomOf(side)` adds up the bases, their levels and every house. All of it always counts in full. From `ROOM` on (plus the army's own `room` effect) `cqAsk` refuses more houses, so armies stay small enough for a phone; more bases still add space.
- How far from a base a card can be placed: `cardReach` (`REACH` for troops and defenses, `PORT` for ships, `CALL` for tactics). Both views draw the ring from it. Tactics can also be aimed near your troops and at anyone attacking one of your buildings (`cqValid`).
- `cqPow` makes all armies equally strong and adds `CQK` per age. `PLATE` is the armor of home bases over the match: strong early, weak late. There is no time limit, nothing ends a match on a clock: you win by owning every base on the map, free towns included, and lose when you are out (`cqWin`). An army with one base left makes a last stand (`stand`). A Long match is meant to last 30 to 45 minutes on normal: `ripe`, `hp`, `PLATE` and `AGER` set the pace, measure whole matches after changing them. After `ripe` seconds home bases keep getting weaker, and `wear` does the same to all other buildings, so no match can last forever.
- The rivers: `waterways.js` makes the whole map from a number: a ring around the Ancient Wonder, four winding arms to the edges, creeks to the homes, bridges at any angle (`RIV.br`: x, y, half length, cosine, sine), then roads and scenery. The list of what a finished map holds is at the top of that file. `RIV` is that map in a Conquest match and null in every other battle. `RIV.deep(x, y)` is the distance to the shore (below 0 in the water), `wet` and `deck` build on it. `onFoot` leads troops along the shortest way to a base (`RIV.to(base)` holds the distance from everywhere, worked out once per base), `walkD` is the distance on foot. `sail` moves ships along `RIV.lane` to `RIV.port[base]`; they can be launched within `PORT` of a base of their own side. The next map is made ahead in the menu (`aheadLand`), a few milliseconds at a time. Saved matches from before this map (`cq.v` below 7) cannot be continued; `cqFix` brings those of version 7 up to date.
- The computer general (`cqLead`) leads two armies per rival: troops with `arm` 0 go for the biggest threat (`threatOf`: troops, bases and age), `arm` 1 takes the nearest target, and the closer one comes home to help. Easy rivals have one army. Until `quiet` seconds (peace time), or until somebody attacks a base (`Q.war`), they only take free towns on their own part of the map. Every possible target gets a `need` (strength it takes, counting the owner's troops close by) and a value; an army goes when it is `sure`, and a main army that has waited long enough also dares a `bold` attack. Troops without orders wait at the `front`, the base in most danger, and towers go up there first. `cqJoint` lets the others march together on an army that got far ahead. Difficulty: thinking time (`DIFF`), supply (`cqSup` line in `step`), gold (`cqScan`) and how much risk they take. To see what rivals do against a person, script a player and count the waves. `cqWarn` tells the player about an attack.
- Speed: troops and towers without a target look around a few times a second (`idle`), and `solids(u)` remembers the obstacles near a troop.
- **The bar**: `cqDeck` makes seven cards, six picked ones (`barOf` picks the usual six) and the worker (`w_<army>`) at place 6. Nothing cycles: a card stays where it is and only supply limits it. `RESTS` are the short rests after tactics, defenses and signature cards (`P.cd`), and `busy` says why a card cannot be played now; a hero is on the field only once. The picks are kept in `SV.cdeck`, and with a new age the order `{a: 'age', f, bar}` brings the next six.
- **Workers from the bar**: placed near a base they take a free place at its resource, else they work in the field or depot beside it (`farmOf`, `yardAt`) and bring in `SUPW` = 8% more supply each, up to `WMAX` = 5.
- Short is the same game as Long on the small land, with 2.5 times the gold from everything (`gold` in `CQLEN`, `goldK()`); prices and health are equal. Measure again after changing prices, income or centre health.
- The match in progress is kept in `localStorage` (`ec-cq`).

### Crossroads

- `S.roads` is the mode, `m.rd` marks a battle and `SV.rd` is the conquest in progress (the comment above `RW` lists its fields). The rules are in two blocks: "Crossroads: the battle" and "Crossroads: the world". The pages are in "Crossroads: the pages".
- **One soldier a card**: while `ONE` is on, `CARD` and `KC` hand out `solo(f, c)` instead of the card itself. A squad of n becomes one man who costs less and is as strong as his price (the comment above `solo` has the formula). His name comes from `ONEN`: a new squad card needs an entry there. Cards are never changed, so the other modes keep their squads. `setMode`, `fresh`, `boot` and `newMatch` set `ONE`.
- **The battle**: the six lines are at `RDY` (`rdRows` spreads them to suit the screen), everybody has a line (`e.rd`, also the towers), and `rdAcquire`, `rdWalk`, `rdAi` and `rdValid` replace the usual rules for targets, walking, the computer player and where cards go. Nobody can hit anyone on another line or behind them (`canHit`, `blast`, `swing` and the loops for healing and auras check `e.rd`), and comrades on a line stand closer together (`separate`). Whoever reaches the other end after its tower is down adds his cost to `m.rd.p` (`rdWorth`); at `RDMAX` the battle is won.
- **Loading**: there is no supply. `P.ld` is the troop that loads, `P.sup` counts up to its cost (`rdRate`, `rdSec`), and `rdSend` puts it on a line or remembers the line in `P.order`. `rdCharge` puts it on all lines; `rdCd` is the time until the next charge.
- **Who fights**: `RDP` lists the characters of each army as recruits / veterans / champions (`rdRank`). The recruits are its starting team (`rdBase`), at most `RDN` march. The garrisons are in `world.js`: four with a champion in a capital, three elsewhere. `rdStage` is the highest rank outside the capitals at the moment: `rdSoft` puts recruits in the place of anyone above it, and `rdOffer` only offers what fits. A higher rank is a little stronger for its loading time (`RDRK`).
- **The ladder**: `RDO` lists the armies of each era from basic to best. The first two open with the era, every other one once its capital was taken (`rdBeat`, saved in `SV.rda`), and the last one (`rdBoss`) also opens the next era. `RDGR` makes better armies a little better. `rdFree(army)` and `rdEra(era)` tell what is open. Nobody but the player takes capitals. A capital gets weaker with every other place its nation loses, and any garrison with every attack that fails (`R.worn`).
- `rdFit` keeps out aircraft, ships, defenses and tactics. Armies with too few ground troops have extra soldiers in `RDX` (copies of cards with their own name, look and numbers), which exist only here. `RDPAS` and `RDI` have the words for passives and cards that work differently here.
- **Even armies**: `rdK(army, level)` turns a level into one that makes all 21 armies equally strong here. `RDT` (and `RDTV` for veterans and champions) holds the corrections found by letting the computer play thousands of battles against itself, and `RDU` the same for single soldiers, found with random mixed teams (`rdKU`), so that a captured tank is good but does not decide the war. After changing a card, check the win rates again with `__ec.newRoads({f: [a, b]})` and `S.watch = true`.
- **The field**: `RDL` long, walked at `RDV` times the usual speed, seen by a low camera from the side. `rdFrame` in `fit()` picks the distance between the lines, and the height of the sky, so that the first line begins right below the troop tiles; `field`, `buildField`, `paintField` and `paintSky` in `gfx3d-scene.js` make the ground, the scenery and the sky of each era, `paintRows` the flat one.
- **The battle page**: the field fills the picture and the rest lies on top of it: `#hand` and `#power` (mine), `#foeH` (the enemy's troops, with the one that loads in red), the clock and the score. All sizes follow `--t`, the width of one troop tile. `onGrass` makes sure a tap on a tile is never a tap on a line. On the map page, `rdWho` shows who waits in the picked place.
- **Always sideways**: `applyView` never turns the field upright here. On a phone or tablet held upright it sets `turned` instead: the whole battle page (`#play`) lies on its side with a CSS transform, so it also works with rotation locked. Anything that compares places on the page with a finger or with each other has to go through `seenBox` and `pos`. `#turn` asks once per visit to turn the phone and holds the battle until then.
- **The world**: `EraWorld.map(era)` is the map, `rdM()` the one in use. `rdMen(place, owner)` is who defends a place: its own `men`, or two of the conqueror's and one of the locals. `rdJob` makes the next battle, `rdDone` pays out and hands over the place (`rdPrize`: a capital brings up to two neighbors along), `rdTurn` lets the others move. `rdFoeLv` is how strong a place is defended, `RDIFF` the difficulties, `RGOLD` what levels cost.

### Sandbox
- **Even out eras** gives the weaker of two armies from different eras more health and damage: `boost(a, b)` from `MIGHT` (strength per army) and `MATCHUP` (single pairs), tuned with about ten thousand computer matches. It is on at first in quick battles (`SV.qe`) and off at first in the sandbox (`SV.sb.even`); `evenOn()` tells which counts. Retune after changing card numbers, but only `MATCHUP`: `MIGHT` is also used by the finale and Conquest.
- `S.sand` is never on together with `S.career`. `opened`, `poolOf` and `maxB` then allow everything; decks live in `SV.sdeck`, settings in `SV.sb`, so the campaign and quick battle are not touched. The enemy brings the sandbox deck built for its army.
- Match flags: `m.free` (no clock), `m.gold` (unlimited supply and power for you, with a limit on troops on the field), `m.still` (the enemy does nothing).

### Tactics in flight
- `launch(side, x, y)` finds the side's nearest standing tower; arrows, shells, stones and missiles leave from it and `flight`/`inAir` give their arc to both views. Only lightning (`sky:1`, Thor's hammer) comes from above. A strike shot down by Iron Dome or Iron Shield tells the player who fired it (`domeSay`). Flight time is the card's `delay`, so damage and timing do not depend on distance.

### Decks, levels and rewards

- A card's key is `army:card`, such as `rome:legion`. `KC(key)` gives the card. In a match, an army's own cards keep their short id and borrowed ones use the full key; `CARD(f,id)` handles both. A borrowed card keeps its own look but gets the playing army's passive.
- `atLv(card, level)` gives a copy at a level: +7% health and damage per level, compounding (`LVUP`, `lvk`), up to `LVMAX` = 20. Durations and supply payback grow 1.5% per level. Conquest and Crossroads keep the old, flatter curve and their own levels (`OLDUP`, `oldK()`), so nothing there changes with the campaign.
- Tower cards (`TWC`, key `tower:<era>`, one per era) set the level of your outposts and HQ. They are never in a deck, and defense boxes can go to them.
- XP belongs to one card: `SV.lv[key]` is its level, `SV.cx[key]` the XP towards the next. `UPC` is what each level costs, `train(key, n)` gives XP, `upgrade(key)` fills what is missing with coins one for one.
- **Supply boxes**: `SV.box` is the queue of unopened ones, `{f, t, n}` = army, type (`XT`) and XP. `addBoxes(army, xp, count)` adds, `boxN(level)` is the usual size (about one level for a card that keeps up), `openBox` shows the next one and `giveBox(key)` hands it to a card. A closed box waits on the Battle and Cards pages.
- **Army roads** (`S.mast` is on while that page is open): `SV.rank[army]` is the next battle, 1 to `STEPS`, and after that the endless ones. `RLV` is the enemy level per step, `RTW` the twists, `UNL` the cards each army wins on the way (every second battle, `UNAT`), and the last battle always gives the hero or signature card (`heroOf`). A road opens when you have won a story battle with that army or finished its era (`roadOpen`).
- `RTE` and `RTA` tune the enemy's supply on the roads per twist and per army. They were set with about 5,000 computer matches: a computer player whose cards match the enemy's level wins 6 of 10, and 45% against the last boss.
- `ownD()` is true where your own cards count (campaign and quick battle), `usable(army, key)` says if a card may go into a deck there. Decks: `SV.qdeck` for the roads and quick battle, `SV.cdeck` for Conquest, `SV.sdeck` for the sandbox. `storyDeck` is the lent deck, or your own when the player picks *My deck* (`SV.md`). `STARTERS` are the borrowed cards everyone begins with.
- In quick battles `quickLv` is the enemy's level (your deck's average, `QLV` by difficulty) and `foeDeck` gives the enemy as much of its army as you have of yours.
- **Daily challenge**: `dayOf(key)` makes the same battle for everyone from the date (two whole armies at `DAYLV`, one surprise), `SV.dy` remembers the last day won and the days in a row, `DAYR` is the reward.
- `PAY` is the coins for a win in each era and `QPAY` the quick battle multiplier per difficulty; `award` adds them up.
- `newLevels` turns saves from before all this (no `SV.pv`) into the new form once: levels are carried over, armies already led keep all their cards and heroes, leftover XP becomes boxes.
- Progress is saved in the browser (`localStorage`, key `ec-save`). Renaming an army or card id drops it from saved decks.

### Map and rules in brief

- 32 x 18 tile arena with 2 more tiles of ground behind each HQ (`BK`, so x runs from -2 to 34), river at x 15 to 17, crossings at y 4 and y 14.
- Bridges are funnels (`first`, `leftOf`, used in `separate`): of two comrades on their way over, the one who is ahead cannot be pushed back or held up. Without it three tanks block each other for good. Conquest's bridges are wide enough without the rule.
- Walking: `goal` picks the next point (straight there, or over a bridge using its full width) and `around` steers past buildings. `findWay` only runs when the straight way is `blocked`. A troop that is walled in squeezes past its own defense or attacks the enemy one. In `separate`, troops slip past comrades who stand and fight, and siege units push past enemies they cannot fight.
- In the first two eras archers have less health per man than the infantry of their own army, but hit harder.
- Troops keep the lane they were placed in, take that lane's outpost, then follow the path to the HQ.
- Outposts only shoot their own half plus a middle band, and at everything within 5 tiles of their HQ, so both help when it is attacked; the HQ wakes when hit or when an outpost falls.
- `m.fell` keeps who fell in the last `FELL` seconds. The Spirit of Jesus Christ (`rise`) raises the strongest of them in its light with half health (`fallen`, `raise`), each soldier once, no heroes or machines. `lightSpot` picks the place for the computer.
- Sappers (`dig`, `keg`) can be placed anywhere on land. They dig there from the nearest tower (`digTo`, `stepDig`), cannot be hit below ground, light a powder keg as they come up and fight on with knives. `digSpot` picks the place for the computer.
- Supply: 1 per 2.8 s up to 10, twice as fast from 3:00 (`X2`) and three times as fast from 4:00 (`X3`). Taking the HQ wins at once. At 5:00 (`MATCH`) the side with the larger share of its towers' health left (`bldK`) wins.
- **Blitz** (`SV.bz`, a choice in Quick battle; `m.bz` in the match): the same battle with the times in `BLITZ` (1:30, 2:30, 3:30) instead of `CLK`. Always ask `clk(m)` for the times.
- **Thermopylae** (`SV.map` = `pass`, a choice in Quick battle; `m.pass` in the match): one wide bridge at y 9 (`CW` is half its width, `PS.cw` here) and a valley between cliffs (`VAL`) on the enemy's side. `arena` sets the global `PASS` and the bridges in `CR`, and both views draw the map from them. The enemy has no towers and plays no cards; `stepPass` sends squads of his army in from the right.
  - The numbers are in `PS`: 10 waves, 24 seconds apart (sooner when the field is empty), what a wave is worth in supply, difficulty, a champion in waves 8 and 10, squads down the mountain path in waves 5 and 9, faster supply from waves 3 and 6, defenses that last twice as long, and at most about 55 enemies at once. `PS.foe` makes the enemy armies equally hard. A computer player that stacks defenses and shooters behind the bridge holds all ten waves in about 8 of 10 battles on Easy, 5 of 10 on Normal and 2 of 10 on Hard.
  - Your troops do not march off: `passWalk` lines them up around the end of the bridge and `passAcquire` keeps them from running up the valley. Cards that only attack buildings fight troops here. Falling HQ loses; `SV.th` keeps the best result.
- **Surprise battles** (`SV.sx` on or off, `SV.sk` which one, `any` is a different one every time; `m.wx` exists only when it is on). Names and texts are in `SKY`, numbers in `SK`, `stepSky` runs it.
  - `storm`: dark except where your own troops and towers light it up (`lampR`), and everything is visible for 10 seconds after each lightning strike. `unseen(e)` is the rule, `veiled(e)` what the pictures use. The computer only aims at what its own side can see too.
  - `mud`: mud on both sides of the river. `wade(u)` slows vehicles and riders to half, foot soldiers a little.
  - `snow`: the river is frozen (`GRD='ice'`), so ships stay in port and a spare card of the army takes their place. Soldiers, riders and animals cross the ice; everything on wheels or tracks needs the bridges (`onIce`). The cold slows armies that are not used to it (`CHILL`, also in the story battles on snow and ice). In a blizzard everybody is slower and `reachOf` is shorter. With the Time Rift on, the river stays open.
  - The dark, haze and rain are drawn over the picture by `paintSky` (canvas `#sky`) and CSS (`#rain`), so they cost almost nothing and look the same in 2D and 3D.
- **Time Rift** (`SV.rift`, a switch in Quick battle only; `m.rift` exists only when it is on): a gate opens on a bridge every 46 s, on both from 3:00. All numbers are in `RF`. The side with the stronger ground troops around it takes it and keeps it until the other side has taken it over. `warp` turns a unit into the same kind of soldier of the next or previous age (`SHAPE`, one row per age); its health and damage are those of the old unit times `RF.up` or `RF.back`, whatever the new card has. Heroes, aircraft, healers and one-shot units keep their shape. `riftLooks` loads every possible result before the battle starts.
- **Famous tactics** (`SV.ft`, a switch in Quick battle only; `m.ft` exists only when it is on): `FT` has twelve tactics of history. Four times a second `stepTac` looks at both armies, and `see` says if one of them stands the way a famous commander once did; `go` gives the bonus (`ftA` more damage, `ftD` less damage taken, `ftV` more damage taken, all in seconds on the troop). The same tactic again after 32 s, two different ones 6 s apart (`FTC`). `SV.tc` counts what you managed and fills the tactics book (`openTac`); the first time pays 40 coins. In computer matches a side gets about three per battle by accident.
- **Inventions** (`SV.inv`, a switch in Quick battle only; `m.iv` exists only when it is on): at 18, 85 and 155 seconds (`IVT`, sooner in a Blitz) each side chooses one of two things. `IV` has 31 of them with their age, origin, effect and `fit`, which keeps out what no card in the deck could use (`ivOffer`). `on` changes the stats of a troop, defense or tower once, for those on the field and for every new one (`ivOn` in `mk`); everything else asks `ivHas(side, key)` where it matters (`attack`, `hurt`, `cost`, `play`, `power`, `stepInv`). The player chooses with `cmd(0, {a: 'iv', i})`, the computer at random. `ivUI` draws the panel, the small icons of what both sides know, and with Colossus the enemy's cards. The strength of each one was set with about 10,000 computer matches: whoever takes it wins between about 45% and 55%.
- **Sound** (`sound.js`): all effects are worked out by the browser after the first tap. The only sound file is the theme, loaded after the first tap. `FX` has one line per effect. `hitSnd` and `cardSnd` in `index.html` choose the sound of an attack and of a card from its look (`LOOK`), so a new card has sounds at once; `sfx(name, x, y, volume)` plays one from where it happens, only if the player can see the place. In Conquest you hear only your own horn. Volumes are kept in the browser (`ec-snd`). `SND.live` is false until sound is really on, so tests and computer matches cost nothing.
- **The theme** is an original piece for solo violin and orchestra: 44 bars in G minor, about two minutes, played by recorded instruments. The hook is a melody that climbs away from one low note (Bb d C d | D) and comes back in every part. The speed breathes (`TEMPO` in `score.py`). The melody is not based on any other song; keep it that way. `SONG` at the top of `sound.js` says which file plays and which part of it goes round.
- **Another theme**: put the file in `music/` and change `SONG` (file, title, maker, link). The maker is then named in Settings. Only add music with the maker's permission or a licence that covers a public game.
- **Leaving the game** pauses the battle (`away`): another app, tab or window, a call, a locked phone. A match with `m.online` set goes on, for the online mode to come.

## Balance testing

The page exposes a test hook in the browser console:

```js
// run every matchup in an era, computer vs computer, and print win records
const ec = window.__ec;
function runEra(list, reps) {
  const rec = {};
  for (const me of list) for (const foe of list) if (me !== foe) for (let i = 0; i < reps; i++) {
    Object.assign(ec.S, { me, foe, watch: true });
    document.getElementById('go').click();
    let n = 0; while (ec.S.scr === 'play' && n < 60 * 260) { ec.step(60); n += 60; }
    const r = ec.S.m.res;
    (rec[me] ??= { w: 0, l: 0, d: 0 })[r[0]]++;
    (rec[foe] ??= { w: 0, l: 0, d: 0 })[r === 'win' ? 'l' : r === 'lose' ? 'w' : 'd']++;
    ec.S.scr = 'setup';
  }
  ec.S.watch = false;
  return rec;
}
runEra(['germany', 'japan', 'usww', 'soviet'], 6);
```

Aim for every army between about 40% and 60% within its era. Small samples are noisy: use at least 40 games per army before trusting a number.

**The era Next** (computer matches at the same level): Man against Machines about 51%. Against the four present-day armies without help Man wins about 45%, Machines about 65%. With "Even out eras" both land between 35 and 65% against nearly every army; the corrections stand right after `MATCHUP`.

## Content notes

- Flags are simplified national flags. Germany uses the Balkenkreuz: never add a swastika (it is illegal in Germany and blocked on Steam there).
- No real person is depicted fighting except historical leaders and war heroes as heroes, and Adolf Hitler as the WWII boss. The "Spirit of Jesus Christ" card is a healing light with a dove, with no figure shown.
- Hitler is only ever the enemy: no card, not playable, not in Quick battle, Sandbox or rewards. His taunts make him look vain and foolish. Never give him real quotes, slogans, hateful lines, a salute, or Nazi symbols on his model or portrait. Check local rules before selling the game in Germany.
- Bomb dogs, Pervitin, Tafurs, flaming pigs and the Qin convict army are based on old reports. Two of them rest on thin sources: writers told of the flaming pigs centuries later, and historians still argue about whether the Tafurs were cannibals. Not in the game on purpose: child soldiers, camps, gas against civilians.
- Each army's outposts and HQ look like its homeland: `HOMES` in `gfx3d.js` (3D) and `HOME2` in `index.html` (simple 2D view). They are pictures only, rules never read them.
- Art is original and drawn in code. Keep it that way rather than copying any existing game's look.

## Ideas / next steps

- Sound effects and music
- Ancient-era games are slow (about 0.8 towers per game); speed them up
- Split `index.html` into separate files (data, rules, art, UI) to make merges easier
- Wrap for desktop (Electron or Tauri) and set up Steamworks
