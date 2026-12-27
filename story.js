/* THE STORY OF ERA CLASH

 This file holds all the words of the campaign. Nothing here changes the rules, so it is safe to edit.

 HOW TO WRITE DIALOGUE
 Every battle has six moments. Under a moment, write one line per person: the name, a colon, and what they say.
 A moment with nothing under it is skipped.

   BEFORE              the page before the battle
   START               the first seconds of the battle
   ENEMY TOWER FALLS   you destroyed their first tower
   YOUR TOWER FALLS    you lost your first tower
                       (On the real battlefields without enemy towers, ENEMY TOWER FALLS comes at the turning point instead: Thermopylae when the
                       Immortals are beaten, Stamford Bridge when the axeman falls, Hakata Bay when a big ship sinks, Agincourt with the first line.)
   WIN                 the page after a win
   LOSE                the page after a defeat

 Example:

   BEFORE
   Leonidas: The pass is narrow. They can only send a few at a time. That's the whole plan.
   Xerxes: That is all of them? Then why have we stopped?

 WHAT IT SHOULD SOUND LIKE
 People doing a hard job, not heroes giving speeches. They talk about what is in front of them: mud, boots, a chain across the
 river. One true detail beats a joke or a slogan. No shouting, few exclamation marks. After a defeat somebody says what to try next.
 The Curator is calm and polite and thinks he is doing these people a favor.
 The Time Scout is not human, and nobody remarks on it. He says little: plain facts that nobody else could know. No jokes, no
 sayings, no opinions about himself, and he never shortens his words ("it is", not "it's").

 These people have a picture: The Time Scout, The Curator, Leonidas, Xerxes, Mardonius, Genghis Khan, King Baldwin, Balian, Ragnar, Napoleon,
 Wellington, Suleiman. Anyone else gets a picture of the unit you name in brackets, the first time or every time:

   Lagertha (vikings:maiden): Row faster!

 REAL BATTLES AND WHAT IFS
 22 battles really happened, and before those the player gets the decision the commander had (further down). The other 8 are the Curator's
 experiments. He stages the fights that history never gave him, because he wants an answer. He says why in BEFORE, starting from something
 that is true, and after a win he has his answer. He is never cruel about it. The Time Scout wants
 him to leave people alone.
 The enemies that stand in for somebody in a single battle (the French at Agincourt, Syria and so on) are GUEST in index.html.

 A line without a name is told by nobody, like a caption. Please do not use the ` sign: it ends the text.
 Keep lines in the middle of a battle short, because the player is busy. */
'use strict';
window.STORY = { cast: {}, script: {}, history: {}, chapters: {} };

/* the title of each age */
STORY.chapters = {
 "bc": "Shields, elephants and chariots",
 "med": "Bows, horses and raids",
 "nap": "Gunpowder and walls",
 "ww": "The age of machines",
 "mod": "Eyes in the sky"
};

/* people and their pictures: name, then the army and card whose picture they get */
STORY.cast = {
 'Leonidas': 'sparta:champ', 'Xerxes': 'persia:xerxes', 'Mardonius': 'persia:xerxes', 'Genghis Khan': 'mongols:khan', 'King Baldwin': 'jerusalem:baldwin', 'Balian': 'jerusalem:balian', 'Ragnar': 'vikings:ragnar',
 'Napoleon': 'france:napoleon', 'Wellington': 'britain:wellington', 'Suleiman': 'ottoman:suleiman'
};

/* ==================== DIALOGUE ==================== */

/* ---------- ANCIENT ---------- */

/* Stand at Thermopylae */
STORY.script.bc1 = `
BEFORE
The Time Scout: The Curator takes soldiers out of history and sets them against each other, to see who is worth keeping. Fight beside them first. Anyone you have led is harder for him to use against you.
Leonidas: You're the new officer? The pass is narrow. They can only send a few at a time. That has been the whole plan for two days.

START
Xerxes: That is all of them? Then why have we stopped?

ENEMY TOWER FALLS
Leonidas: Good. Back in line before the next ones come.

YOUR TOWER FALLS
Leonidas: We've lost that side. Close up.

WIN
Leonidas: Count who's left, then eat something. It isn't over.
The Curator: I had them down as finished by now. Who is commanding over there?

LOSE
Leonidas: The shields go in front. Everyone else stays behind them. Again.
`;

/* Elephants and shields */
STORY.script.bc2 = `
BEFORE
Elephant driver (persia:elephant): She's carried me for eleven years. She doesn't like shouting. Once she's running I can turn her a little, but I can't stop her.
The Curator: Alexander asked all of Greece to march with him, and Sparta said no. I have always wanted to know what their shields would have been worth that day. So I am trying it out.
The Time Scout: This battle never happened. He arranges one when his books have no answer. You have the elephants.

START
Spartan (sparta:wall): The ground is shaking. Is that them?

ENEMY TOWER FALLS
Elephant driver: They had stakes, ditches, everything. She walked through it.

YOUR TOWER FALLS
Elephant driver: She's hurt. Get some men around her.

WIN
Spartan: My brother held his shield the way we were taught. It made no difference.
The Curator: So that is how it goes. Thank you. I have a few more questions like that.

LOSE
Elephant driver: She can't go in alone. Give her people on both sides.
`;

/* The last chariots */
STORY.script.bc3 = `
BEFORE
Charioteer (qin:chariot): My father drove one of these, and his father before him. Now they put a boy on a horse and tell me I'm too slow.
The Curator: Persia puts blades on the wheels. China has fought from chariots for a thousand years. I wanted to see them meet once, before everybody climbs onto a horse.
The Time Scout: They never met. He made this up.

START
Persian captain (persia:spara): Let them get moving first. After that they can't turn.

ENEMY TOWER FALLS
Charioteer: Flat ground and a long run. That's all I ever ask for.

YOUR TOWER FALLS
Charioteer: We were standing still. You never stand still in one of these.

WIN
Charioteer: My son wants to learn to ride. I suppose I'll let him.
The Curator: A pity. They were beautiful things to look at.

LOSE
Charioteer: We started too close. Give me more road.
`;

/* The camp at Sparta */
STORY.script.bc4 = `
BEFORE
Centurion (rome:legion): The ditch is half dug, there's no gate, and they're already coming out of the city.
The Time Scout: You cannot beat them tonight. Hold until sunrise.

START
Centurion: Torches. That's a lot of torches.

ENEMY TOWER FALLS
Centurion: Far enough. Nobody chases them in the dark.

YOUR TOWER FALLS
Centurion: Leave it. Everyone back to the ditch.

WIN
Centurion: Now finish the ditch. Yes, now.

LOSE
Centurion: They came up the road we weren't watching. Put the scorpio in the middle, where it covers both.
`;

/* The wooden bird */
STORY.script.bc5 = `
BEFORE
The Curator: A man called Gan Ying was sent from China to find Rome. He got as far as the sea. Some sailors told him to turn back, and he did. I have been sorry about it ever since.
Kite maker (qin:crane): My master spent three years on the first one. It flew for a day and broke. I have made some changes.
The Time Scout: So he arranged the meeting himself. He chose the army of Qin, three hundred years older and much harder. He left the Roman archers out.

START
Centurion (rome:legion): What is that? Does anybody here have a bow?

ENEMY TOWER FALLS
Kite maker: Nobody is watching the road anymore. They're all looking up.

YOUR TOWER FALLS
Kite maker: Bring it back. It's only wood.

WIN
Centurion: I have to put this in a report. I don't know how to put this in a report.
The Curator: He should have taken the boat.

LOSE
Kite maker: Keep it away from their towers. Against men with swords it's safe.
`;

/* the boss */
STORY.script.bc6 = `
BEFORE
Leonidas: I remember the pass, and the arrows. Then nothing, until this morning.
The Time Scout: The Curator took you out of your last hour. It is a year later, at Plataea. Xerxes has gone home and left Mardonius in charge. Your nephew Pausanias commands, and most of Greece came.
Leonidas: Then they managed without me. Good. Where does he want me?

START
Mardonius: I saw his head on a pole. Who is that?

ENEMY TOWER FALLS
Leonidas: Keep walking. Same pace. Don't run.

YOUR TOWER FALLS
Mardonius: Again. They have to get tired at some point.

WIN
Leonidas: My son will be king by now. He's still a boy. I would have liked to see him.
The Curator: He was going to die in that pass whatever I did. I only moved him. Think about that before you follow me any further.

LOSE
Leonidas: I was out there on my own. Walk with me, not behind me.
`;

/* ---------- MEDIEVAL ---------- */

/* The Great Army */
STORY.script.med1 = `
BEFORE
Ragnar: The songs say my sons came here to avenge me. I'm standing right here. We came for the land.
Lagertha (vikings:maiden): Put us ashore where nobody is looking. We'll do the rest.

START
English farmer (northumbria:levy): Those are ships. Somebody ring the bell.

ENEMY TOWER FALLS
Ragnar: York is next. The Romans built the walls, and I hear nobody has fixed them since.

YOUR TOWER FALLS
Lagertha: They've found our landing place. Pick another one.

WIN
Lagertha: So we're not going home this winter.
Ragnar: No. Start looking for a house.

LOSE
Ragnar: We rowed straight at them. Land where the bank is empty.
`;

/* Stamford Bridge */
STORY.script.med2 = `
BEFORE
Housecarl (england:axe): Four days on the road from London. And they've left their armor back at the ships.
The Time Scout: There is one bridge, and one man with an axe holding it.

START
Viking on the bridge (norway:bers): One at a time, then.

ENEMY TOWER FALLS
Housecarl: Don't pick one out. Swing through all of them.

YOUR TOWER FALLS
Housecarl: We're rushing it. Let them come to us.

WIN
Housecarl: There's a rider here from the south. The Normans have landed. Get your boots back on.

LOSE
Housecarl: The axe is slow. Let them bunch up before I swing.
`;

/* The raid on Sidon */
STORY.script.med3 = `
BEFORE
Hospitaller (jerusalem:hosp): At the hospital we took in anyone who came to the door. Out here it's whoever I can reach.
The Time Scout: The lord of Sidon started this with a raid. That camp is the answer, and it will not run out of riders. You have two minutes to burn it.

START
Mongol captain (mongols:lancer): They came onto our land first. Remember that.

ENEMY TOWER FALLS
Hospitaller: Leave the wounded to me. Go on.

YOUR TOWER FALLS
Hospitaller: If you can walk, walk. I'll carry the others.

WIN
Hospitaller: Forty came in. Thirty-one will walk out. That's a good day.

LOSE
Hospitaller: I can't help men who are spread over a whole field. Keep them together.
`;

/* Night on Hakata Bay */
STORY.script.med4 = `
BEFORE
Boat captain (samurai:sam): Small boats, a dozen men in each. We climb aboard, we do what we came for, and we're gone before they've lit the lamps.
The Time Scout: There are thousands of ships in that bay. Last until morning.

START
Mongol lookout (mongols:scout): Did you hear oars?

ENEMY TOWER FALLS
Boat captain: It's burning. That means they can see us too. Move.

YOUR TOWER FALLS
Boat captain: They've landed. Back to the wall.

WIN
Boat captain: Look at that sky. I wouldn't want to be on the water tonight.

LOSE
Boat captain: We went in too early. Wait for somebody who matters, then go.
`;

/* Mud at Agincourt */
STORY.script.med5 = `
BEFORE
Archer (england:longbow): Half of us are sick and nobody's eaten properly in a week. There are more knights over there than I can count. But look at that field.
The Time Scout: It rained all night. Men in full armor will sink to their knees in that field, and stay there.

START
Knight (french:knight): The ground is soft. Whatever happens, don't stop.

ENEMY TOWER FALLS
Archer: They're not even attacking now. They're trying to stand up.

YOUR TOWER FALLS
Archer: They've reached us. Put the bow down and find a hammer.

WIN
Archer: You can still hear them out there. Nobody can get to them.

LOSE
Archer: There was nobody between us and them. Put the men with armor in front.
`;

/* the boss */
STORY.script.med6 = `
BEFORE
The Curator: In 1221 the crusaders had wonderful news. A great king was coming from the east to save them. He was coming, too. I wanted to see their faces.
King Baldwin: They told me to wait for a friend. That is not a friend.
Genghis Khan: They say others have to lift him onto his horse, and that he wins anyway. I want to see that.

START
King Baldwin: They're going to pretend to run. Nobody follows them.

ENEMY TOWER FALLS
Genghis Khan: They followed. They always do.

YOUR TOWER FALLS
Genghis Khan: He's good. Send the next ones.

WIN
The Curator: Baldwin was twenty-four, and dying. With me he had all the time he wanted. Ask him whether he minded.
King Baldwin: You never asked.

LOSE
Genghis Khan: You sent me at their best men first. Start with the weak ones.
`;

/* ---------- MODERN ERA ---------- */

/* Raid on the Medway */
STORY.script.nap1 = `
BEFORE
Boatswain (voc:priv): The English sent most of their crews home to save money. The ships are still there.
The Time Scout: Their best ships are at anchor with almost nobody aboard. There is a chain across the river. It will not hold.

START
English watchman (stuart:redcoat): Those aren't ours. Are they ours?

ENEMY TOWER FALLS
Boatswain: Empty it first, then burn it. Always in that order.

YOUR TOWER FALLS
Boatswain: They're awake now. Keep to the water.

WIN
Boatswain: We're taking the flagship home with us. Yes, the big one. Tie it on behind.

LOSE
Boatswain: They're watching the bridges. So don't use the bridges.
`;

/* The frozen fleet */
STORY.script.nap2 = `
BEFORE
Cuirassier (france:cuir): I've charged infantry and I've charged cannon. This is the first time anyone's told me to charge a ship.
The Time Scout: The whole fleet is frozen in. It cannot sail, and most of its guns point the wrong way.

START
Dutch sailor (dutch:soldier): Captain? There are horses on the ice.

ENEMY TOWER FALLS
Cuirassier: Spread out. If it cracks, it takes all of us.

YOUR TOWER FALLS
Cuirassier: You can't stop a horse on this. Give us room.

WIN
Dutch sailor: What do I write in the log?
Cuirassier: That it was cold.

LOSE
Cuirassier: We never got up to speed. Start farther back.
`;

/* Battle of the Pyramids */
STORY.script.nap3 = `
BEFORE
Old grenadier (france:guard): Make a square and stay in it. A horse won't run onto a bayonet, whatever its rider wants.
The Time Scout: The men across from you have been riding and fighting since they were children. For a very long time, nobody has stood up to them on open ground.

START
Mamluk rider (mamluk:sipahi): They're standing still. Why are they standing still?

ENEMY TOWER FALLS
Old grenadier: Don't cheer. Load.

YOUR TOWER FALLS
Old grenadier: There's a gap. Somebody step into it.

WIN
Mamluk rider: I rode all the way around it, twice. It hasn't got a back.

LOSE
Old grenadier: Somebody ran, and that was that. Stay close together.
`;

/* Under the walls of Acre */
STORY.script.nap4 = `
BEFORE
Sapper (ottoman:tunnel): They're digging toward us, so we're digging toward them. You dig on your knees, in the dark, and you keep listening. If you can hear them digging too, you stop.
The Time Scout: Napoleon's army is dug in on both roads. Crossing that would cost too many lives. Go under it.

START
French soldier (france:line): Look at the water in my cup. It's shaking.

ENEMY TOWER FALLS
Sapper: Nine days of digging, that was. Start the next one.

YOUR TOWER FALLS
Sapper: They found the shaft. We'll need another way in.

WIN
Napoleon: Write to Paris that there was plague in the city. That's why we left.

LOSE
Sapper: We came up in the wrong place. Dig where there's something worth blowing up.
`;

/* The invasion that never came */
STORY.script.nap5 = `
BEFORE
Gunner (britain:martello): One gun on the roof and twenty-four of us underneath it. Two years we've been staring at that water.
The Curator: Napoleon had a medal made for this victory. It says it was struck in London. It was struck in Paris, and he never got off the beach. I thought somebody should see how it goes.
The Time Scout: Hold until sunrise. They have to leave with the tide.

START
Gunner: There. Boats. Don't bother counting them.

ENEMY TOWER FALLS
Gunner: Some of them are turning round. Keep firing at the ones that aren't.

YOUR TOWER FALLS
Gunner: They're on the beach. Load. Just keep loading.

WIN
Gunner: It's getting light. Look at all that wood in the water.
The Curator: So the medal stays in the drawer.

LOSE
Gunner: They came past where we couldn't reach them. Build it where you can see both roads.
`;

/* the boss */
STORY.script.nap6 = `
BEFORE
Wellington: He'll come straight at us. It has worked for him for twenty years. Keep the men behind the ridge, lying down, until I say.
Napoleon: A careful man on a good hill. We'll be in Brussels tonight.

START
Napoleon: The ground is still wet. I've waited long enough.

ENEMY TOWER FALLS
Wellington: Good. Now stay where you are.

YOUR TOWER FALLS
Napoleon: There. His line is thin there. Send the Guard.

WIN
Wellington: Bring me the list of names. All of them.
Napoleon: He told me it would end differently this time.
The Curator: It never does. I've watched it more often than I like to admit.

LOSE
Wellington: I was too far forward, with nobody near me. Send me in with a squad.
`;

/* ---------- WWII ---------- */

/* The road to Moscow */
STORY.script.ww1 = `
BEFORE
Rifleman (soviet:conscript): My mother sent me felt boots, two sizes too big. You stuff the rest with newspaper. The Germans have leather ones, with nails in them.
The Time Scout: Moscow is right behind you. You do not have to advance. Keep this road.

START
German soldier (germany:rifle): It won't start. None of them will start.

ENEMY TOWER FALLS
Rifleman: They left without their guns. Frozen solid, look.

YOUR TOWER FALLS
Rifleman: Back to the trees. Don't run. They can't run in this either.

WIN
Rifleman: The divisions from Siberia are here. Look at those coats.

LOSE
Rifleman: The cold only slows them down. Somebody still has to shoot.
`;

/* Guadalcanal */
STORY.script.ww2 = `
BEFORE
Bombardier (usww:b17): Hours over water, a few minutes over the target, and hours back. That's if we find it.
The Time Scout: They land new men every night. You have two minutes to hit that camp. Tomorrow there will be more.

START
Japanese officer (japan:rifle): Engines. Get the men off the beach.

ENEMY TOWER FALLS
Bombardier: Hit. I think. There's a lot of smoke.

YOUR TOWER FALLS
Marine (usww:gi): They're nearly at the airfield. Can somebody up there hurry?

WIN
Bombardier: That's the last of the bombs. Turn her around.

LOSE
Bombardier: We couldn't get near it. Somebody has to knock those guns out first.
`;

/* Kursk */
STORY.script.ww3 = `
BEFORE
Tank driver (germany:panzer): We waited for months so we could have this tank. The Russians spent those months digging.
The Time Scout: This is the side that loses. Learn what the tank can do. Later you will be facing it.

START
Soviet gunner (soviet:maxim): Let the heavy one come closer. Closer than you'd like.

ENEMY TOWER FALLS
Tank driver: That was the first line. How many did they say there were?

YOUR TOWER FALLS
Tank driver: They're getting around us. We can't turn fast enough.

WIN
Tank driver: Nine kilometers today. Yesterday it was twelve.

LOSE
Tank driver: It was the planes. Nothing on the ground stopped us. Bring something that shoots up.
`;

/* Behind the lines */
STORY.script.ww4 = `
BEFORE
Paratrooper (usww:para): I'm in an orchard. There's no orchard on the map. I've found six men so far, and two of them are from my company.
The Time Scout: They came down all over Normandy. The Germans cannot tell where the landing is, because it looks like it is everywhere.

START
German sentry (germany:rifle): Planes again. These ones are low.

ENEMY TOWER FALLS
Paratrooper: Cut the phone line before we go.

YOUR TOWER FALLS
Paratrooper: They know where we are now. Keep moving.

WIN
Paratrooper: Hear that? That's the beach. They made it.

LOSE
Paratrooper: We landed right in front of their guns. Come down behind them.
`;

/* The charge on Saipan */
STORY.script.ww5 = `
BEFORE
Soldier (japan:rifle): There's been no water since yesterday. We go before sunrise, everyone who can stand. Some who can't, too.
The Time Scout: This one ends badly for the men you lead. See it once from their side.

START
American gunner (usww:gi): Something's moving out there. A lot of something.

ENEMY TOWER FALLS
Soldier: We're through. Don't stop, there's another line behind it.

YOUR TOWER FALLS
Soldier: Get off the road. Their guns are on the road.

WIN
Soldier: I got through. I can't see anybody else.
The Time Scout: About four thousand men ran that morning. Almost none of them came back.

LOSE
Soldier: We were too slow getting to them. You need a run at it, or you never get there.
`;

/* the boss (Hitler has his own lines during the battle: VILLAIN in index.html) */
STORY.script.ww6 = `
BEFORE
Tank driver (soviet:t34): In the winter of '41 we had Moscow at our backs. I've been driving the other way ever since.
The Time Scout: Berlin. He is under the city, giving orders to divisions that no longer exist. The Curator had nothing to do with this one.

START

ENEMY TOWER FALLS

YOUR TOWER FALLS

WIN
Tank driver: It's quiet. I keep waiting for it to start again.
The Curator: No, I never wanted him. I collect soldiers.

LOSE
Tank driver: One tank in a narrow street is a target. Send two.
`;

/* ---------- PRESENT DAY ---------- */

/* The ridge on the Golan */
STORY.script.mod1 = `
BEFORE
Reservist (israel:golani): They came and got us out of the synagogue this morning. I still have my good shoes on.
The Time Scout: October 1973. More than a thousand tanks on the other side, fewer than two hundred here. Everyone else is still on the way.

START
Syrian tank driver (syria:t34): Find the way across the ditch. Don't all stop in one place.

ENEMY TOWER FALLS
Reservist: Go through the wrecks. We need their shells.

YOUR TOWER FALLS
Reservist: They're behind us. Turn around.

WIN
Reservist: They're leaving. We had almost nothing left, and they're leaving.

LOSE
Reservist: We went out to meet them, and there were too many. Stay close to the towers and let them come.
`;

/* First shots of the Gulf War */
STORY.script.mod2 = `
BEFORE
Helicopter pilot (usmod:apache): No lights, no radio, and low enough to count the bushes.
The Time Scout: January 1991. Two radar stations watch this border. Once they go quiet, everybody else can come through.

START
Radar operator (iraq:sam): Turn that off for a second. Do you hear something?

ENEMY TOWER FALLS
Helicopter pilot: That one's dark. Next.

YOUR TOWER FALLS
Soldier (usmod:marines): They've found us down here.

WIN
Helicopter pilot: Look up. All of that is ours.

LOSE
Helicopter pilot: Their missiles had us the whole way in. Somebody has to deal with those from the ground first.
`;

/* Cheap against expensive */
STORY.script.mod3 = `
BEFORE
Drone operator (iran:kam): One of these costs about as much as a car. What they shoot it down with costs more than a house.
The Time Scout: The same war, from the other side.

START
Air-defense officer (israel:idome): Eleven on the screen. No. Thirty.

ENEMY TOWER FALLS
Drone operator: That one got through.

YOUR TOWER FALLS
Drone operator: They're firing back. Keep launching.

WIN
Air-defense officer: We stopped most of them. Most of them.

LOSE
Drone operator: One is easy to hit. Send several, one after the other.
`;

/* Tank hunters */
STORY.script.mod4 = `
BEFORE
Missile gunner (israel:spike): Two of us, one launcher, and whatever comes over that hill. After the first shot they know where we are.
The Curator: In 1985 these two did business with each other. Israel sent Iran about 500 missiles, in secret. So each of them knows exactly what the other one is holding. I find that very interesting.
The Time Scout: He finds it interesting. They are the ones lying on that hill.

START
Iranian driver (iran:tech): Watch that ridge. I don't like that ridge.

ENEMY TOWER FALLS
Missile gunner: Hit. Now move, they'll have seen the smoke.

YOUR TOWER FALLS
Missile gunner: They've found us. Pack it up.

WIN
Missile gunner: My hands won't stop shaking. Give me a minute.
The Curator: Knowing did not help either of them, then. I would have thought it might.

LOSE
Missile gunner: They got to us on foot. We need somebody in front of us.
`;

/* Bring the crew home */
STORY.script.mod5 = `
BEFORE
The Curator: Three tank soldiers went missing in 1982. One was brought home in 2019, and one in 2025. I wanted to know what it would have been like if somebody had gone back that same night.
Tank commander (israel:merkava): That's them, by the yellow ring. We go in, we stop next to them, and nobody gets left.
The Time Scout: This is a fair question.

START
Infantryman (israel:golani): We're right behind you. Try not to stop suddenly.

ENEMY TOWER FALLS
Tank commander: Is everyone still here? Say your names.

YOUR TOWER FALLS
Tank commander: We're hit. It's the engine. Nobody's hurt.

WIN
Tank commander: They asked what day it was. It's still the same day. We told them it's still the same day.

LOSE
Tank commander: We got too far ahead of the infantry. Keep them close, and send a second tank if the first one stops.
`;

/* the boss, when you lead the USA */
STORY.script.mod6 = `
BEFORE
The Curator: I own a book about every battle there ever was. There is none about this one. In 2023 some careful people in Washington played it through 24 times, on a table. I have read their notes, and I still can't sleep.
Pilot (usmod:b2): Thirty hours in this seat, there and back. About a minute of it matters.
The Time Scout: This is the last one. After it there is only the door to his own time.

START
Chinese radar operator (china:ad): Nothing on the screen. Nothing all night.

ENEMY TOWER FALLS
Pilot: Bombs gone. Now they know we're here.

YOUR TOWER FALLS
Marine (usmod:marines): We're losing the road down here.

WIN
Marine: Is it over? Nobody's told us if it's over.
The Curator: Thirty battles. You'll know most of them by name now. Come and see where I keep them.

LOSE
Pilot: We get one pass, and we spent it on an empty road. Pick the one with the most guns.
`;

/* the boss, when you lead China */
STORY.script.mod6b = `
BEFORE
The Curator: I own a book about every battle there ever was. There is none about this one. In 2023 some careful people in Washington played it through 24 times, on a table. I have read their notes, and I still can't sleep.
Drone controller (china:swarm): I don't fly them. I give them a street, and they work out the rest between themselves.
The Time Scout: This is the last one. After it there is only the door to his own time.

START
American sergeant (usmod:marines): What's that noise?

ENEMY TOWER FALLS
Drone controller: We lost nine. The others have already closed the gap.

YOUR TOWER FALLS
Drone controller: The east side is gone. Send what's left.

WIN
Drone controller: Call them in. How many came back?
The Curator: Thirty battles. You'll know most of them by name now. Come and see where I keep them.

LOSE
Drone controller: Whatever they had down there was too fast. Use the swarm on the slow guns.
`;

/* ---------- YEAR 3000 ---------- */

/* the last battle */
STORY.script.fin = `
BEFORE
The Curator: They're never cold here. They're never hungry, and none of them gets any older. I've never understood what you think you're saving them from.
The Time Scout: You know {learned} of the 30. Eight of them come in with us. The others do what he tells them.

START
The Curator: You could still turn around. No one would write it down.

ENEMY TOWER FALLS
The Curator: That hall took me forty years.

YOUR TOWER FALLS
The Curator: You see how well they fight for me.

WIN
The Curator: Most of them will be dead by evening if you send them back. You know that.
The Time Scout: They know it too. They were asked. They want to go home.
The Curator: Then open the doors.
The doors stood open all night. By morning the museum was empty.

LOSE
The Curator: Come back when you know them better than I do.
`;

/* ==================== THE COMMANDER'S DECISION ====================
 Every real battle asks the player what its commander had to decide, before it starts. who: whose decision it was. ask: the situation.
 a and b: the two orders, each with a short button text and one line about it. did: the one that was really given (a or b), or nothing if nobody knows.
 then: how it turned out, shown after a win. What an order changes in the battle is in CHOICE in index.html, and the game writes that line itself.
 Both orders have to make sense: no order is the wrong one. */
STORY.choice = {};
STORY.choice.bc1 = { who: "Leonidas", did: 'a',
 ask: "It is the third morning. A path leads around the pass, and the Persians are already on it. Who stays with you?",
 a: ["Send the allies home", "Fewer men, and only those who want to be here."],
 b: ["Keep everyone", "Every spear you have, for as long as it lasts."],
 then: "He kept his 300 Spartans. About 700 men from Thespiae refused to leave him, and some Thebans stayed too. A year later many of the cities he had sent home fought at Plataea." };
STORY.choice.bc4 = { who: "Flamininus", did: 'b',
 ask: "You command the Romans. The Spartans are pouring out of the city, and your camp has no walls yet.",
 a: ["Keep digging", "Half a wall is better than none."],
 b: ["Drop the shovels and form up", "The legions walk out to meet them."],
 then: "The legions came up and drove the Spartans back into the city." };
STORY.choice.bc6 = { who: "Pausanias", did: 'b',
 ask: "Before a battle the priest looks for a sign, and today the signs are bad. The men kneel behind their shields while the arrows come down.",
 a: ["Attack now", "Get out from under the arrows, whatever the priest says."],
 b: ["Wait for a good sign", "Hold still and take it. The men believe in the signs."],
 then: "He waited while men were hit around him. Their neighbors from Tegea lost patience and charged first. Then the signs turned good, and the Spartans went in." };
STORY.choice.med1 = { who: "The leaders of the army", did: 'b',
 ask: "The army has just landed in the east of England. York is rich and badly guarded, but it is a long way north.",
 a: ["Sail for York now", "They will not expect anyone this year."],
 b: ["Stay the winter and get horses", "Move fast when you go."],
 then: "They stayed the winter, and the people of East Anglia bought peace with horses. Then the army rode north and took York in November 866." };
STORY.choice.med2 = { who: "King Harold", did: 'a',
 ask: "The Vikings have landed in the north and beaten the army there. You are in the south.",
 a: ["March north at once", "Take whoever is ready, and get there before they expect you."],
 b: ["Wait for more men", "Go later, with everybody."],
 then: "He caught the Vikings with their armor back at the ships. But 19 days later he had to fight again in the south, at Hastings." };
STORY.choice.med3 = { who: "The defenders of Sidon",
 ask: "The Mongols are at the wall. Behind you, families are running for the castle in the sea.",
 a: ["Everyone onto the wall", "If you can hold a spear, you go up."],
 b: ["Clear the way to the castle", "What people carry out will keep you going."],
 then: "Nobody wrote down who gave which order that day, and the reports do not agree. The Mongols got in and tore the walls down. The castle in the sea is said to have held out." };
STORY.choice.med4 = { who: "The samurai", did: 'b',
 ask: "Thousands of ships lie in the bay. Your stone wall runs along the beach.",
 a: ["Stay behind the wall", "Let them come to you."],
 b: ["Row out at night", "Small boats. Climb aboard, fight, and get away."],
 then: "They held the wall by day and rowed out at night. The Mongols were stuck on crowded ships for weeks, until the typhoon came." };
STORY.choice.med5 = { who: "Henry V", did: 'b',
 ask: "You have been waiting for hours. The French do not come, and your men have hardly anything left to eat.",
 a: ["Stay behind the stakes", "You picked this ground. Make them come."],
 b: ["Move closer and start it yourself", "Pull up the stakes, walk forward, shoot first."],
 then: "He took the whole army forward to about 250 meters, had the stakes put in again and let the archers shoot. The French charged into the mud." };
STORY.choice.nap1 = { who: "Cornelis de Witt", did: 'a',
 ask: "You speak for the government on board. The officers think the river is too narrow for the big ships.",
 a: ["Go up the river", "Past the chain, to where their best ships lie."],
 b: ["Stay at the mouth", "Small boats only. Keep the big ships safe."],
 then: "Most of his officers were against it. The Dutch broke the chain on 12 June, and two days later they sailed off with the English flagship in tow." };
STORY.choice.nap2 = { who: "The French commander", did: 'b',
 ask: "The fleet cannot move, and your riders can walk right up to it.",
 a: ["Charge across the ice", "Get there before they can turn a gun."],
 b: ["Ride over and talk", "Keep it quiet. Maybe nobody has to shoot."],
 then: "French books tell of a wild charge over the ice. Dutch records tell it differently: the fleet already had orders not to fight, and both sides talked until it was settled." };
STORY.choice.nap3 = { who: "Napoleon", did: 'a',
 ask: "Thousands of riders are coming across open ground.",
 a: ["Form squares", "Muskets on all four sides. Nobody can get behind you."],
 b: ["Make one long line", "Every musket points forward."],
 then: "Each of his divisions stood in one big square. The riders could not find a way in." };
STORY.choice.nap4 = { who: "The defenders of Acre", did: 'b',
 ask: "The French guns have opened a hole in the wall.",
 a: ["Fill the hole", "Stones, sand, whatever is there."],
 b: ["Build a second wall behind it", "Let them climb in and find another one."],
 then: "When the French finally got through the broken wall, they stood in front of a new one." };
STORY.choice.nap6 = { who: "Wellington", did: 'a',
 ask: "Napoleon could still go around you. About 17,000 of your men stand at Hal, 8 miles away, in case he does.",
 a: ["Leave them there", "If he goes around, somebody is waiting for him."],
 b: ["Call them in", "You need every man on this hill."],
 then: "They waited there all day and never fought. Wellington held the hill without them, but only just, until the Prussians came." };
STORY.choice.ww1 = { who: "Zhukov", did: 'b',
 ask: "New divisions are arriving, and every general at the front wants them today.",
 a: ["Send them to the front as they come", "The line is thin. Fill it."],
 b: ["Save them for one big strike", "Hold with what you have until the enemy is worn out."],
 then: "The new divisions were held back while the line almost broke. On 5 and 6 December they attacked together and pushed the Germans away from Moscow." };
STORY.choice.ww2 = { who: "General Vandegrift", did: 'a',
 ask: "The navy has sailed off with much of your equipment still on board. You hold one airfield on a big island.",
 a: ["Hold the airfield", "Dig in around it until the planes come."],
 b: ["Go out and find them", "Hunt them in the jungle before they are ready."],
 then: "His marines held the airfield, and the first fighters landed on 20 August. From then on, planes from that field decided who could bring in more troops." };
STORY.choice.ww3 = { who: "The German command", did: 'b',
 ask: "The attack was planned for May. The new heavy tanks are not ready yet, and the Soviets are digging.",
 a: ["Attack in May", "Go before they finish digging."],
 b: ["Wait for the new tanks", "Hit harder, but later."],
 then: "The attack was put off until 5 July. By then the Soviets had laid close to a million mines." };
STORY.choice.ww4 = { who: "Eisenhower", did: 'a',
 ask: "There is a storm over the Channel. The weather men see one short break. The next good tide is two weeks away.",
 a: ["Go in the break", "Nobody over there expects you in this weather."],
 b: ["Wait two weeks", "Go later, with more supplies."],
 then: "Two weeks later the worst storm in years hit the coast and wrecked the American harbor there. He wrote: “I thank the gods of war we went when we did.”" };
STORY.choice.ww5 = { who: "The commanders on Saipan", did: 'a',
 ask: "There is no food, hardly any water, and no way off the island.",
 a: ["One last charge", "Everyone goes at once, before sunrise."],
 b: ["Hold the caves", "Make them come and find you."],
 then: "More than 4,000 Japanese soldiers died in that charge. It changed nothing about who would hold the island." };
STORY.choice.ww6 = { who: "Zhukov", did: 'a',
 ask: "You attack before sunrise, and you have 143 searchlights.",
 a: ["Switch on the searchlights", "Blind everyone on the other side."],
 b: ["Attack in the dark", "Nobody sees you coming."],
 then: "The dust and smoke threw the light back, and it dazzled his own men. He still broke through, days later and with terrible losses." };
STORY.choice.mod1 = { who: "The tank crews on the ridge", did: 'a',
 ask: "You have a handful of tanks left and hardly any shells. Nobody can say if help is coming.",
 a: ["Stay on the ridge", "If you leave, there is nobody behind you."],
 b: ["Fall back to the next hill", "Save the tanks you still have."],
 then: "On the fourth day about six tanks were left, and they were starting to pull back. Then some 15 repaired tanks drove up, and the Syrians turned around." };
STORY.choice.mod2 = { who: "General Schwarzkopf", did: 'a',
 ask: "Two radar stations have to go dark in the same minute, before the first planes cross the border.",
 a: ["Send the Apaches", "Low, at night, all at once."],
 b: ["Send teams on foot", "Special forces, hidden nearby."],
 then: "The Apaches flew through the dark without lights and fired at about 2:38 in the morning. Both stations were gone within minutes." };
STORY.choice.mod3 = { who: "Iran's leadership", did: 'a',
 ask: "The drones will have to cross other countries on the way.",
 a: ["Warn the neighbors first", "Nobody else gets pulled in. But word will travel."],
 b: ["Strike without a warning", "Nobody gets time to prepare."],
 then: "Iran says it told its neighbors about 72 hours before. Turkey, Jordan and Iraq say they were told. The United States says it got no such warning." };

/* ==================== HISTORY ====================
 One page per battle. real: true if the battle happened, false for a what if.
 Real battles. ask: the question the battle answers. was: read before the battle, and it says so if the game changes something. then: read after winning it.
 What ifs. ask: starts with "What if". was: what is true, and then the question. then: more of what is true. */
STORY.history.bc1 = { real: true,
 ask: "Can a wall of shields stop an army many times bigger?",
 was: "King Leonidas led about 7,000 Greeks into a narrow mountain pass. Only 300 of them were Spartans. Xerxes came with the biggest army Greece had ever seen.",
 then: "The Greeks held for three days, until the Persians found a path around the pass. Leonidas and his last men fell, but their stand became a legend." };
STORY.history.bc2 = { real: false,
 ask: "What if Sparta had marched with Alexander?",
 was: "Alexander the Great asked all of Greece to march against Persia. Sparta refused. After his first victory he sent 300 suits of armor home, a gift from all the Greeks “except the Spartans”. What if they had said yes, and stood in front of Persia's elephants at Gaugamela in 331 BC?",
 then: "Alexander won without them. Persia had 15 elephants at Gaugamela, and they hardly got to fight. The winners were impressed anyway: a few years later Alexander's generals fought each other with hundreds of them." };
STORY.history.bc3 = { real: false,
 ask: "What if the last great chariots had raced each other?",
 was: "Persia put blades on the wheels of its chariots. Alexander's men opened their ranks and let them roll through. In China the kingdom of Zhao gave up on chariots in 307 BC and put its soldiers on horses. What if Persia and Qin had met once, before it was all over?",
 then: "The riders won everywhere. A horse with a rider was cheaper and could go almost anywhere. Qin still buried over 100 chariots beside the clay soldiers of its First Emperor." };
STORY.history.bc4 = { real: true,
 ask: "Can a few machines hold a camp against a whole army?",
 was: "In 195 BC Rome marched on Sparta and its king Nabis. The Spartans rushed out and attacked while the Romans were still building their camp.",
 then: "The Romans held, and Sparta had to make peace. Caesar later wrote about one scorpion that shot man after man at the same gate." };
STORY.history.bc5 = { real: false,
 ask: "What if China had reached Rome?",
 was: "In AD 97 a Chinese envoy, Gan Ying, was sent to find Rome. He got as far as the Persian Gulf. Sailors told him how long and terrible the crossing was, and he turned back. What if he had not? The old army of Qin goes instead of him, with the wooden bird that the thinker Mozi is said to have built.",
 then: "Rome and China knew of each other for centuries, mostly because of silk, and their armies never met. Qin was gone long before Gan Ying set out. Real flying machines had to wait 2,000 years." };
STORY.history.bc6 = { real: true,
 ask: "Can the heavy infantry of Sparta win on open ground?",
 was: "One year after Thermopylae the Greeks struck back at Plataea. Leonidas was dead, and Xerxes had gone home. Pausanias, a nephew of Leonidas, led the Greeks against the Persian general Mardonius. The Curator has brought Leonidas back for this one.",
 then: "The Spartans broke the Persian line and killed the general, Mardonius. Persia never invaded Greece again." };
STORY.history.med1 = { real: true,
 ask: "Can raiders from the sea take a whole kingdom?",
 was: "Vikings had raided England for 70 years. In 866 a great army came to stay, and it took York, the main city of Northumbria. The sagas say the sons of Ragnar Lothbrok led it to avenge their father. Here Ragnar comes along.",
 then: "In 867 two rival English kings joined forces to win York back. Both were killed, and the city stayed mostly Viking for almost 90 years." };
STORY.history.med2 = { real: true,
 ask: "Can heavy axes break a Viking shield wall?",
 was: "In 1066 King Harald of Norway landed in the north of England. King Harold of England marched about 300 km in only a few days and surprised him. A story tells of one huge Viking who held the bridge alone. Harold's best men were his housecarls.",
 then: "Harold won, and the great age of Viking raids was over. Only 19 days later he fell at the Battle of Hastings, and England had a new king." };
STORY.history.med3 = { real: true,
 ask: "Can healers keep a small army in the fight?",
 was: "In 1260 the crusader lord of Sidon raided Mongol land, and the Mongols came for revenge. The Hospitallers were knights who also ran one of the biggest hospitals of their time.",
 then: "The Mongols broke the walls of the city. Later that year an army from Egypt beat them at Ain Jalut, and their march to the west was over." };
STORY.history.med4 = { real: true,
 ask: "Can small groups in the dark beat a giant fleet?",
 was: "The Mongols came to Japan with thousands of ships. The samurai built a stone wall along the beach and rowed out at night to board them. Ninja take the place of those night raiders here.",
 then: "The Mongols could not get past the beach. In August a typhoon destroyed most of their fleet. The Japanese called it kamikaze, the divine wind." };
STORY.history.med5 = { real: true,
 ask: "Can archers stop knights in heavy armor?",
 was: "At Agincourt a small, tired English army met far more French knights. Rain had turned the field into deep mud.",
 then: "The knights got stuck in the mud and the longbows won the day. A battle against all odds that England still talks about." };
STORY.history.med6 = { real: false,
 ask: "What if the king they were waiting for had come?",
 was: "In 1221 crusaders in Egypt heard that a Christian king called David was coming from the east to help them. The stories were really about Genghis Khan. What if Baldwin, the young king of Jerusalem, had stood there waiting for his friend?",
 then: "The Khan never came to the Holy Land, and Baldwin had died in 1185, at about 24. But in 1241 the Mongols did fight knights, in Poland and Hungary. They pretended to run away, the knights followed, and then the trap closed." };
STORY.history.nap1 = { real: true,
 ask: "Can small crews embarrass the biggest navy?",
 was: "In June 1667 the English fleet lay at anchor, badly guarded. The Dutch navy sailed up the river Medway, got past the chain across it and set ships on fire. In the game the crews of the Dutch East India Company do it.",
 then: "The Dutch towed the English flagship home. A piece of the Royal Charles still hangs in a museum in Amsterdam, and the war ended a few weeks later." };
STORY.history.nap2 = { real: true,
 ask: "Can cavalry capture a fleet?",
 was: "The winter of 1795 was so cold that the Dutch fleet froze solid near Den Helder. French riders went out across the ice to reach it.",
 then: "The French took 14 warships without a fight. It may be the only time in history that horsemen captured a fleet." };
STORY.history.nap3 = { real: true,
 ask: "Can foot soldiers stand against the best riders in the world?",
 was: "In Egypt Napoleon met the Mamluks, the famous cavalry of an Ottoman province. He put his men into big squares, with muskets pointing in every direction. The Old Guard takes their place here.",
 then: "The riders charged again and again and could not break the squares. Armies used that trick against cavalry for many years." };
STORY.history.nap4 = { real: true,
 ask: "Can you win a siege from below?",
 was: "In 1799 Napoleon wanted the city of Acre. His men dug a mine under one of its towers. In the game it is you who digs, because Ottoman sappers had been masters of that work for centuries.",
 then: "After two months Napoleon gave up and marched back to Egypt. It was one of his first big defeats." };
STORY.history.nap5 = { real: false,
 ask: "What if Napoleon had crossed the Channel?",
 was: "In 1804 Napoleon waited on the French coast with a huge army. He already had a medal made for the victory, with the words “struck in London” on it. What if his boats had come?",
 then: "The medal was struck in Paris. In 1805 Napoleon turned east, and he never crossed. Britain built about 100 round gun towers along its coast to stop him, and many of them still stand." };
STORY.history.nap6 = { real: true,
 ask: "Can a calm defense beat the best attacker of his time?",
 was: "Napoleon had come back from exile and ruled France again for about 100 days. At Waterloo, Wellington put his men behind a ridge and let him attack.",
 then: "The line held until Prussian troops arrived to help. It was Napoleon's last battle, and he spent the rest of his life on a far island." };
STORY.history.ww1 = { real: true,
 ask: "Can the cold be a weapon?",
 was: "In December 1941 German troops stood close to Moscow without proper winter clothes. At times it was colder than minus 30 degrees, and engines and guns froze.",
 then: "The Soviets struck back and pushed them away from the city. The plan to win a quick war had failed." };
STORY.history.ww2 = { real: true,
 ask: "Can bombers stop an army that keeps getting new troops?",
 was: "In 1942 the Americans held one airfield on the island of Guadalcanal. Japanese ships brought new soldiers at night. B-17 bombers flew long trips to find and hit them.",
 then: "After six hard months Japan left the island. From then on it was Japan that had to defend." };
STORY.history.ww3 = { real: true,
 ask: "Can heavy tanks break a defense that is ready for them?",
 was: "In July 1943 the Soviets knew where the attack would come. They laid hundreds of thousands of mines and dug trenches and gun positions for months.",
 then: "It became one of the biggest tank battles ever. The attack got stuck, and Germany never took the lead in the east again." };
STORY.history.ww4 = { real: true,
 ask: "What happens when soldiers land behind the enemy?",
 was: "In the first hours of D-Day, 6 June 1944, about 13,000 American paratroopers jumped into Normandy in the dark. Many came down far from where they should.",
 then: "The scattered groups confused the Germans and took important roads and bridges. By the evening the Allies were ashore to stay." };
STORY.history.ww5 = { real: true,
 ask: "Can bayonets beat machine guns?",
 was: "On Saipan, in July 1944, thousands of Japanese soldiers were cut off and out of supplies. They ran at the American lines with bayonets, in the largest charge of its kind in the war.",
 then: "They broke through the first lines, but almost all of them were killed. Two days later the island was lost." };
STORY.history.ww6 = { real: true,
 ask: "Can a simple, quick tank win a war?",
 was: "The Soviet Union built more than 50,000 T-34 tanks during the war. In April 1945 they rolled into Berlin.",
 then: "Berlin surrendered on 2 May 1945, and six days later the war in Europe was over. The T-34 was easy to build and easy to repair, and that mattered most." };
STORY.history.mod1 = { real: true,
 ask: "Can a few tanks hold a ridge against a thousand?",
 was: "On 6 October 1973, the holiest day of the Jewish year, Syria attacked the Golan Heights with more than 1,000 tanks. Fewer than 200 Israeli tanks stood there. In the game you lead today's Israeli army.",
 then: "Israel still held the ridge after four days. Both sides lost a great many people. Afterwards Israel built a tank of its own, the Merkava, that puts the safety of its crew first." };
STORY.history.mod2 = { real: true,
 ask: "Can a few helicopters open the door for an air force?",
 was: "In January 1991 many countries joined together to drive Iraq out of Kuwait. Apache helicopters fired the first shots. They flew in low at night to destroy two radar stations.",
 then: "The planes flew in through the gap. About six weeks later Kuwait was free. Since then no army feels safe without air defense." };
STORY.history.mod3 = { real: true,
 ask: "Can many cheap drones wear down an expensive defense?",
 was: "In one night in April 2024 Iran sent about 170 drones and 150 missiles toward Israel. It was the first direct attack from Iran on Israel.",
 then: "Israel and its partners shot down almost all of them. But stopping a drone can cost far more than building one, and every army took note." };
STORY.history.mod4 = { real: false,
 ask: "What if both sides know exactly what the other one has?",
 was: "Israel and Iran are enemies. But in 1985 Israel secretly shipped Iran about 500 American anti-tank missiles, as part of a deal over hostages. What if two crews with the same missiles met one night?",
 then: "The secret came out in 1986 and became one of the biggest scandals in American politics. Israel later built a missile of its own, the Spike. Today most armies have something like it, and tanks carry their own defenses against them." };
STORY.history.mod5 = { real: false,
 ask: "What if somebody had gone back that same night?",
 was: "In June 1982 three Israeli tank soldiers went missing after a battle with Syrian troops in Lebanon. Their families waited for decades. What if one tank could have gone back for them that same night? The Curator puts Iran on the other side.",
 then: "One of the three was brought home in 2019, another in 2025. The Merkava was new in that war. Its engine sits in front, as one more shield for the people inside." };
STORY.history.mod6 = { real: false,
 ask: "What if it ever comes to this?",
 was: "The United States and China have never fought over Taiwan. In January 2023 a research center in Washington published what happened when it played that war out 24 times, as a kind of board game. What if it was not a game?",
 then: "In most of the 24 games the invasion failed. But every side lost ships, planes and thousands of people, the winners too. Their advice was to make sure it never starts." };
