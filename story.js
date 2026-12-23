/* THE STORY OF ERA CLASH

 This file holds all the words of the campaign. Nothing here changes the rules, so it is safe to edit.

 HOW TO WRITE DIALOGUE
 Every battle has six moments. Under a moment, write one line per person: the name, a colon, and what they say.
 A moment with nothing under it is skipped.

   BEFORE              the page before the battle
   START               the first seconds of the battle
   ENEMY TOWER FALLS   you destroyed their first tower
   YOUR TOWER FALLS    you lost your first tower
   WIN                 the page after a win
   LOSE                the page after a defeat

 Example:

   BEFORE
   Leonidas: Shoulder to shoulder. Nobody steps back.
   Xerxes: You are three hundred. I did not even count you.

 These people have a picture: Juno, The Curator, Leonidas, Xerxes, Genghis Khan, King Baldwin, Balian, Ragnar, Napoleon,
 Wellington, Suleiman. Anyone else gets a picture of the unit you name in brackets, the first time or every time:

   Lagertha (vikings:maiden): Row faster!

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
 'Leonidas': 'sparta:champ', 'Xerxes': 'persia:xerxes', 'Genghis Khan': 'mongols:khan', 'King Baldwin': 'jerusalem:baldwin', 'Balian': 'jerusalem:balian', 'Ragnar': 'vikings:ragnar',
 'Napoleon': 'france:napoleon', 'Wellington': 'britain:wellington', 'Suleiman': 'ottoman:suleiman'
};

/* ==================== DIALOGUE ==================== */

/* ---------- ANCIENT ---------- */

/* Stand at Thermopylae */
STORY.script.bc1 = `
BEFORE
Juno: I am Juno, a time scout. Someone is stealing the best warriors in history. We have to follow, through every age.
The Curator: Stealing? Collecting! In the year 3000 they will all stand in my museum. And they fight for me.
Juno: Then we learn how every one of them fights, where it really mattered. Persia has the numbers, you have the shields. Hold the pass.

START

ENEMY TOWER FALLS
Leonidas: They are not so many now.

YOUR TOWER FALLS
Leonidas: Close the gap! Shields up!

WIN
Juno: Shields stopped an empire today. Remember how that felt.

LOSE
`;

/* The wooden bird */
STORY.script.bc2 = `
BEFORE
Juno: The Curator sent Romans to China! They left their archers behind, so rule the sky.

START

ENEMY TOWER FALLS

YOUR TOWER FALLS

WIN

LOSE
`;

/* Elephants and shields */
STORY.script.bc3 = `
BEFORE
Juno: Those shields stop spears and swords. Let us see how they like elephants.

START

ENEMY TOWER FALLS

YOUR TOWER FALLS

WIN

LOSE
`;

/* The camp at Sparta */
STORY.script.bc4 = `
BEFORE
Juno: They are coming in the dark. Do not chase them. Just hold until sunrise.

START

ENEMY TOWER FALLS

YOUR TOWER FALLS

WIN

LOSE
`;

/* The last chariots */
STORY.script.bc5 = `
BEFORE
Juno: Open ground, no cover. This is what chariots were made for.

START

ENEMY TOWER FALLS

YOUR TOWER FALLS

WIN

LOSE
`;

/* the boss */
STORY.script.bc6 = `
BEFORE
Juno: Xerxes guards the Curator's time gate. Leonidas will not let him pass.

START

ENEMY TOWER FALLS

YOUR TOWER FALLS

WIN
The Curator: My time gate! Fine. Knights shine better than bronze anyway.

LOSE
`;

/* ---------- MEDIEVAL ---------- */

/* Mud at Agincourt */
STORY.script.med1 = `
BEFORE
Juno: Heavy armor, deep mud and a sky full of arrows. I would not want to be a knight today.

START

ENEMY TOWER FALLS

YOUR TOWER FALLS

WIN

LOSE
`;

/* Night on Hakata Bay */
STORY.script.med2 = `
BEFORE
Juno: The Mongol fleet is in the bay. Meet them in the dark, where they do not expect it.

START

ENEMY TOWER FALLS

YOUR TOWER FALLS

WIN

LOSE
`;

/* The Great Army */
STORY.script.med3 = `
BEFORE
Juno: Those ships are not here to trade. Today you lead the raiders, so forget your manners.

START

ENEMY TOWER FALLS

YOUR TOWER FALLS

WIN

LOSE
`;

/* The raid on Sidon */
STORY.script.med4 = `
BEFORE
Juno: That war camp never stops sending troops. Burn it down, fast.

START

ENEMY TOWER FALLS

YOUR TOWER FALLS

WIN

LOSE
`;

/* Stamford Bridge */
STORY.script.med5 = `
BEFORE
Juno: Last time you led the Vikings. Now you have to get them off that bridge.

START

ENEMY TOWER FALLS

YOUR TOWER FALLS

WIN

LOSE
`;

/* the boss */
STORY.script.med6 = `
BEFORE
Juno: King Baldwin holds the next gate. Genghis Khan has offered to help.

START

ENEMY TOWER FALLS

YOUR TOWER FALLS

WIN
The Curator: You broke a king! Never mind. I will take an emperor.

LOSE
`;

/* ---------- MODERN ERA ---------- */

/* The frozen fleet */
STORY.script.nap1 = `
BEFORE
Juno: The river is solid ice. Forget the bridges and ride straight across!

START

ENEMY TOWER FALLS

YOUR TOWER FALLS

WIN

LOSE
`;

/* Raid on the Medway */
STORY.script.nap2 = `
BEFORE
Juno: You lead the pirates now. Do not tell anyone it was my idea.

START

ENEMY TOWER FALLS

YOUR TOWER FALLS

WIN

LOSE
`;

/* Under the walls of Acre */
STORY.script.nap3 = `
BEFORE
Juno: Why climb a wall when you can go under it?

START

ENEMY TOWER FALLS

YOUR TOWER FALLS

WIN

LOSE
`;

/* The invasion that never came */
STORY.script.nap4 = `
BEFORE
Juno: Boats in the dark. Keep them off the beach until sunrise.

START

ENEMY TOWER FALLS

YOUR TOWER FALLS

WIN

LOSE
`;

/* Battle of the Pyramids */
STORY.script.nap5 = `
BEFORE
Juno: Their riders are the best in the world. So stand close, and nobody runs.

START

ENEMY TOWER FALLS

YOUR TOWER FALLS

WIN

LOSE
`;

/* the boss */
STORY.script.nap6 = `
BEFORE
Juno: The Curator promised Napoleon a second chance. Wellington says no.

START

ENEMY TOWER FALLS

YOUR TOWER FALLS

WIN
The Curator: Two emperors lost in one day? I need stronger glass. And tanks!

LOSE
`;

/* ---------- WWII ---------- */

/* Behind the lines */
STORY.script.ww1 = `
BEFORE
Juno: The front door is locked, so we will use the roof.

START

ENEMY TOWER FALLS

YOUR TOWER FALLS

WIN

LOSE
`;

/* The charge on Saipan */
STORY.script.ww2 = `
BEFORE
Juno: You have to know how a charge works before you can stop one.

START

ENEMY TOWER FALLS

YOUR TOWER FALLS

WIN

LOSE
`;

/* Kursk */
STORY.script.ww3 = `
BEFORE
Juno: They know we are coming, and they had months to dig. Learn how a tank army thinks.

START

ENEMY TOWER FALLS

YOUR TOWER FALLS

WIN

LOSE
`;

/* The road to Moscow */
STORY.script.ww4 = `
BEFORE
Juno: The cold is on our side. Hold the road until sunrise.

START

ENEMY TOWER FALLS

YOUR TOWER FALLS

WIN

LOSE
`;

/* Guadalcanal */
STORY.script.ww5 = `
BEFORE
Juno: That camp keeps sending troops. Flatten it.

START

ENEMY TOWER FALLS

YOUR TOWER FALLS

WIN

LOSE
`;

/* the boss */
STORY.script.ww6 = `
BEFORE
Juno: Hitler thinks he will get his own wing in the museum. He will not.

START

ENEMY TOWER FALLS

YOUR TOWER FALLS

WIN
The Curator: Take him, he was a terrible exhibit. The future is where I win.

LOSE
`;

/* ---------- PRESENT DAY ---------- */

/* Tank hunters */
STORY.script.mod1 = `
BEFORE
Juno: Nearly home. The Curator is close, and nobody trusts anybody.

START

ENEMY TOWER FALLS

YOUR TOWER FALLS

WIN

LOSE
`;

/* Cheap against expensive */
STORY.script.mod2 = `
BEFORE
Juno: Now see the same border from the other side.

START

ENEMY TOWER FALLS

YOUR TOWER FALLS

WIN

LOSE
`;

/* The unseen bomber */
STORY.script.mod3 = `
BEFORE
Juno: You will only get one pass. Make it count.

START

ENEMY TOWER FALLS

YOUR TOWER FALLS

WIN

LOSE
`;

/* The swarm */
STORY.script.mod4 = `
BEFORE
Juno: The Curator cut the power. Keep the city safe until sunrise.

START

ENEMY TOWER FALLS

YOUR TOWER FALLS

WIN

LOSE
`;

/* Bring the crew home */
STORY.script.mod5 = `
BEFORE
Juno: The gate to the year 3000 is opening. We need to be there first.

START

ENEMY TOWER FALLS

YOUR TOWER FALLS

WIN

LOSE
`;

/* the boss */
STORY.script.mod6 = `
BEFORE
Juno: One last army stands in front of the gate.

START

ENEMY TOWER FALLS

YOUR TOWER FALLS

WIN
The Curator: You learned them all? Then come to my museum and see who leads them better.

LOSE
`;

/* ---------- YEAR 3000: the last battle ---------- */
STORY.script.fin = `
BEFORE
The Curator: Welcome to the museum! Every hero you ever met works here now.
Juno: You learned {learned} of 30 warriors. Here are eight who came along. You know what the others can do, so take them home.

START

ENEMY TOWER FALLS

YOUR TOWER FALLS

WIN

LOSE
`;

/* ==================== HISTORY ====================
 One page per battle. real: true if these two armies (or the people they stand for) really fought here, false if it is a test of a weapon or an idea.
 ask: the question the battle answers. was: read before the battle. then: read after winning it. */
STORY.history.bc1 = { real: true,
 ask: "Can a wall of shields stop an army many times bigger?",
 was: "King Leonidas led about 7,000 Greeks into a narrow mountain pass. Only 300 of them were Spartans. Xerxes came with the biggest army Greece had ever seen.",
 then: "The Greeks held for three days, until the Persians found a path around the pass. Leonidas and his last men fell, but their stand became a legend." };
STORY.history.bc2 = { real: false,
 ask: "What is an army without archers worth when the enemy can fly?",
 was: "Rome and Qin China lived at the same time and never fought. An old Chinese story says that the thinker Mozi built a wooden bird that really flew.",
 then: "Real flying machines had to wait 2,000 years. But Chinese armies are said to have used kites early on, to send signals and to measure distances." };
STORY.history.bc3 = { real: false,
 ask: "Can war elephants break a wall of shields?",
 was: "In 331 BC King Darius of Persia brought 15 war elephants to Gaugamela, to face Alexander the Great. They never got a real chance to charge. Here they do, against the shields of Sparta.",
 then: "Darius lost the battle and his empire. But the winners were impressed: a few years later Alexander's generals fought each other with hundreds of elephants." };
STORY.history.bc4 = { real: true,
 ask: "Can a few machines hold a camp against a whole army?",
 was: "In 195 BC Rome marched on Sparta and its king Nabis. The Spartans rushed out and attacked while the Romans were still building their camp.",
 then: "The Romans held, and Sparta had to make peace. Caesar later wrote about one scorpion that shot man after man at the same gate." };
STORY.history.bc5 = { real: false,
 ask: "Are chariots still the best when the enemy rides on horseback?",
 was: "Chariots ruled the battles of China for about a thousand years. Then, in 307 BC, the kingdom of Zhao put its soldiers on horses, as Persia had done long before.",
 then: "The riders won. A horse with a rider was cheaper and could go almost anywhere. Qin still buried over 100 chariots beside the clay soldiers of its First Emperor." };
STORY.history.bc6 = { real: true,
 ask: "Can the heavy infantry of Sparta win on open ground?",
 was: "One year after Thermopylae the Greeks struck back at Plataea. Leonidas was dead, and Xerxes had gone home and left a general in charge. Here both kings are back.",
 then: "The Spartans broke the Persian line and killed the general, Mardonius. Persia never invaded Greece again." };
STORY.history.med1 = { real: false,
 ask: "Can archers stop knights in heavy armor?",
 was: "At Agincourt a small, tired English army met far more French knights. Rain had turned the field into deep mud. Crusader knights take the place of the French here.",
 then: "The knights got stuck in the mud and the longbows won the day. A battle against all odds that England still talks about." };
STORY.history.med2 = { real: true,
 ask: "Can small groups in the dark beat a giant fleet?",
 was: "The Mongols came to Japan with thousands of ships. The samurai built a stone wall along the beach and rowed out at night to board them. Ninja take the place of those night raiders here.",
 then: "The Mongols could not get past the beach. In August a typhoon destroyed most of their fleet. The Japanese called it kamikaze, the divine wind." };
STORY.history.med3 = { real: true,
 ask: "Can raiders from the sea take a whole kingdom?",
 was: "Vikings had raided England for 70 years. In 866 a great army came to stay, and it took York. The sagas say the sons of Ragnar Lothbrok led it to avenge their father. Here Ragnar comes along.",
 then: "In 867 two rival English kings joined forces to win York back. Both were killed, and the city stayed mostly Viking for almost 90 years." };
STORY.history.med4 = { real: true,
 ask: "Can healers keep a small army in the fight?",
 was: "In 1260 the crusader lord of Sidon raided Mongol land, and the Mongols came for revenge. The Hospitallers were knights who also ran one of the biggest hospitals of their time.",
 then: "The Mongols broke the walls of the city. Later that year an army from Egypt beat them at Ain Jalut, and their march to the west was over." };
STORY.history.med5 = { real: true,
 ask: "Can heavy axes break a Viking shield wall?",
 was: "In 1066 King Harold's army marched about 300 km in only a few days and surprised the Vikings. A story tells of one huge Viking who held the bridge alone. Harold's best men were his housecarls.",
 then: "Harold won, and the great age of Viking raids was over. Only 19 days later he fell at the Battle of Hastings, and England had a new king." };
STORY.history.med6 = { real: false,
 ask: "Can fast riders beat the heaviest knights in the world?",
 was: "Genghis Khan and King Baldwin never met. But in 1241 the Mongols did fight knights, in Poland and Hungary, and some of them came from the same orders as Baldwin's men.",
 then: "The Mongols pretended to run away, the knights followed, and then the trap closed. Few armies ever found an answer to that trick." };
STORY.history.nap1 = { real: true,
 ask: "Can cavalry capture a fleet?",
 was: "The winter of 1795 was so cold that the Dutch fleet froze solid near Den Helder. French riders crossed the ice to reach it. The company's soldiers defend it here.",
 then: "The French took 14 warships without a fight. It may be the only time in history that horsemen captured a fleet." };
STORY.history.nap2 = { real: true,
 ask: "Can small crews embarrass the biggest navy?",
 was: "In June 1667 the English fleet lay at anchor, badly guarded. The Dutch sailed up the river Medway, got past the chain across it and set ships on fire. The company's crews join them here.",
 then: "The Dutch towed the English flagship home. A piece of the Royal Charles still hangs in a museum in Amsterdam, and the war ended a few weeks later." };
STORY.history.nap3 = { real: true,
 ask: "Can you win a siege from below?",
 was: "In 1799 Napoleon wanted the city of Acre. His men dug a mine under one of its towers. Ottoman sappers had been masters of that work for centuries, so now it is their turn.",
 then: "After two months Napoleon gave up and marched back to Egypt. It was one of his first big defeats." };
STORY.history.nap4 = { real: false,
 ask: "Can one small tower stop a landing?",
 was: "In 1805 Napoleon had a huge army waiting across the Channel. Britain built round towers along its coast. The idea came from a tower in Corsica, where 33 men had beaten off two warships.",
 then: "Napoleon turned east and never crossed. The towers never had to stop him, and many of them still stand on the coast today." };
STORY.history.nap5 = { real: true,
 ask: "Can foot soldiers stand against the best riders in the world?",
 was: "In Egypt Napoleon met the Mamluks, the famous cavalry of an Ottoman province. He put his men into big squares, with muskets pointing in every direction. The Old Guard takes their place here.",
 then: "The riders charged again and again and could not break the squares. Armies used that trick against cavalry for many years." };
STORY.history.nap6 = { real: true,
 ask: "Can a calm defense beat the best attacker of his time?",
 was: "Napoleon had come back from exile and ruled France again for about 100 days. At Waterloo, Wellington put his men behind a ridge and let him attack.",
 then: "The line held until Prussian troops arrived to help. It was Napoleon's last battle, and he spent the rest of his life on a far island." };
STORY.history.ww1 = { real: true,
 ask: "What happens when soldiers land behind the enemy?",
 was: "In the first hours of D-Day, 6 June 1944, about 13,000 American paratroopers jumped into Normandy in the dark. Many came down far from where they should.",
 then: "The scattered groups confused the Germans and took important roads and bridges. By the evening the Allies were ashore to stay." };
STORY.history.ww2 = { real: true,
 ask: "Can bayonets beat machine guns?",
 was: "On Saipan, in July 1944, thousands of Japanese soldiers were cut off and out of supplies. They ran at the American lines with bayonets, in the largest charge of its kind in the war.",
 then: "They broke through the first lines, but almost all of them were killed. Two days later the island was lost." };
STORY.history.ww3 = { real: true,
 ask: "Can heavy tanks break a defense that is ready for them?",
 was: "In July 1943 the Soviets knew where the attack would come. They laid hundreds of thousands of mines and dug trenches and gun positions for months.",
 then: "It became one of the biggest tank battles ever. The attack got stuck, and Germany never took the lead in the east again." };
STORY.history.ww4 = { real: true,
 ask: "Can the cold be a weapon?",
 was: "In December 1941 German troops stood close to Moscow without proper winter clothes. At times it was colder than minus 30 degrees, and engines and guns froze.",
 then: "The Soviets struck back and pushed them away from the city. The plan to win a quick war had failed." };
STORY.history.ww5 = { real: true,
 ask: "Can bombers stop an army that keeps getting new troops?",
 was: "In 1942 the Americans held one airfield on the island of Guadalcanal. Japanese ships brought new soldiers at night. B-17 bombers flew long trips to find and hit them.",
 then: "After six hard months Japan left the island. From then on it was Japan that had to defend." };
STORY.history.ww6 = { real: true,
 ask: "Can a simple, quick tank win a war?",
 was: "The Soviet Union built more than 50,000 T-34 tanks during the war. In April 1945 they rolled into Berlin.",
 then: "Berlin surrendered on 2 May 1945, and six days later the war in Europe was over. The T-34 was easy to build and easy to repair, and that mattered most." };
STORY.history.mod1 = { real: false,
 ask: "Can two soldiers stop a tank?",
 was: "In the war of 1973, small teams with guided missiles shocked the crews of Israeli tanks. Israel learned from it and built a missile of its own, the Spike.",
 then: "Today most armies have missiles like this. Tanks now carry their own defenses against them." };
STORY.history.mod2 = { real: true,
 ask: "Can many cheap drones wear down an expensive defense?",
 was: "In one night in April 2024 Iran sent about 170 drones and 150 missiles toward Israel. It was the first direct attack from Iran on Israel.",
 then: "Israel and its partners shot down almost all of them. But stopping a drone can cost far more than building one, and every army took note." };
STORY.history.mod3 = { real: false,
 ask: "Can a plane that nobody sees open a fortress?",
 was: "The B-2 first went to war in 1999, over Yugoslavia. The crews flew there from Missouri and back without landing, a trip of about 30 hours.",
 then: "Radar can hardly see it. But each one cost around two billion dollars, and only 21 were ever built." };
STORY.history.mod4 = { real: false,
 ask: "Who wins when there are more drones than guns?",
 was: "In 2017 a Chinese company flew 119 small drones together, a record at the time. The United States had just dropped 103 tiny ones from fighter jets.",
 then: "Nobody knows yet how a battle of big swarms ends. Armies are testing lasers and microwaves to stop them." };
STORY.history.mod5 = { real: false,
 ask: "Can a tank be built to protect its crew first?",
 was: "Israel lost many tank crews in 1973. General Israel Tal then planned a new tank, the Merkava. Its engine sits in front, as one more shield for the people inside.",
 then: "The Merkava has been in service since 1979. Newer ones can shoot down a missile before it hits." };
STORY.history.mod6 = { real: false,
 ask: "Can helicopters break a wall of tanks?",
 was: "In January 1991 Apache helicopters fired the first shots of the Gulf War. They flew in low at night and destroyed two radar stations.",
 then: "In the weeks after that they destroyed hundreds of tanks. Since then, no tank column feels safe without air defense." };
