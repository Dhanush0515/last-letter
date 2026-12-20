import { twentyNinthBatch } from './riddles-batch-29.js';
import { twentyEighthBatch } from './riddles-batch-28.js';
import { twentySeventhBatch } from './riddles-batch-27.js';
import { twentySixthBatch } from './riddles-batch-26.js';
import { twentyFifthBatch } from './riddles-batch-25.js';
import { twentyFourthBatch } from './riddles-batch-24.js';
import { twentyThirdBatch } from './riddles-batch-23.js';
import { twentySecondBatch } from './riddles-batch-22.js';
import { twentyFirstBatch } from './riddles-batch-21.js';
import { twentiethBatch } from './riddles-batch-20.js';
import { nineteenthBatch } from './riddles-batch-19.js';
import { eighteenthBatch } from './riddles-batch-18.js';
import { seventeenthBatch } from './riddles-batch-17.js';
import { sixteenthBatch } from './riddles-batch-16.js';
import { fifteenthBatch } from './riddles-batch-15.js';
import { fourteenthBatch } from './riddles-batch-14.js';
import { thirteenthBatch } from './riddles-batch-13.js';
import { twelfthBatch } from './riddles-batch-12.js';
import { eleventhBatch } from './riddles-batch-11.js';
import { tenthBatch } from './riddles-batch-10.js';
import { ninthBatch } from './riddles-batch-09.js';
import { eighthBatch } from './riddles-batch-08.js';
import { seventhBatch } from './riddles-batch-07.js';
import { sixthBatch } from './riddles-batch-06.js';
import { fifthBatch } from './riddles-batch-05.js';
import { fourthBatch } from './riddles-batch-04.js';
import { thirdBatch } from './riddles-batch-03.js';
import { nextBatch } from './riddles-batch-02.js';

const firstBatch = {
  // General English
  APPLE: ['I wear a thin jacket and hide a tiny star at my center.', 'Some varieties are pressed into cider, while tart ones hold their shape in a pie.'],
  BEACH: ['The sea erases my footprints, but I never take a step.', 'Sunbathers spread towels on my sand above the tide line.'],
  BREAD: ['I get taller in the heat, then spend breakfast losing pieces of myself.', 'Yeast can make me airy, and my crust forms in the oven.'],
  ANCHOR: ['Drop me when you want to stay, and lift me when you want to go.', 'A fluke digs into the seabed and a chain leads back to the vessel.'],
  COMPASS: ['I have a favorite direction, even when you turn my house around.', 'My magnetic needle lines up with the planet’s field.'],
  LANTERN: ['Carry me through the dark and I make a little island of light.', 'A frame protects the flame from the wind, and a handle lets you carry it.'],
  LABYRINTH: ['My walls keep offering routes while an old ball of thread keeps the real answer.', 'The Minotaur’s prison was built by Daedalus.'],
  KALEIDOSCOPE: ['One small turn shatters my window and builds a new one from the same jewels.', 'Mirrors multiply a handful of colored fragments inside the tube.'],
  SYZYGY: ['Three wanderers queue without a single rope, and daylight may miss its appointment.', 'Astronomers use this term for an alignment such as the Sun, Moon, and Earth during an eclipse.'],
  PEREGRINATION: ['One departure puts a whole string of far-off doorsteps in my diary.', 'A formal word for a long journey, especially one with several stages.'],
  DREAM: ["I can send you to a house you have never visited without moving your head from the pillow.", "These seemingly real experiences occur during sleep and are often forgotten on waking."],
  ORCHARD: ['My rows wear blossoms in spring and carry a harvest in fall.', 'This planted area grows fruit or nut trees rather than annual field crops.'],
  LIGHT: ["I fill a room as fast as you can switch me on, and my absence has no weight to lift.", "This is the part of electromagnetic radiation human eyes can detect."],
  // Gaming
  MARIO: ['My day job has pipes, but a mushroom gives me a promotion.', 'The red-capped plumber often rescues Princess Peach.'],
  TETRIS: ['Make a whole row and I make it disappear. Run out of room and I win.', 'Every falling piece consists of four squares.'],
  PACMAN: ['I eat my way through a maze and turn the tables on ghosts.', 'Power pellets let the yellow player chase Blinky and the others.'],
  MINECRAFT: ['I can give you a diamond pick and still punish you for forgetting a door at dusk.', 'Creepers and redstone are part of this block-building sandbox.'],
  STARDEWVALLEY: ['A cubicle lost one worker; a neglected field gained four seasons of attention.', 'Your grandfather leaves you a farm near Pelican Town.'],
  ANIMALCROSSING: ['My neighbors have paws and the local shopkeeper has a surprisingly good mortgage business.', 'Tom Nook and Isabelle help you settle in and collect furniture.'],
  OUTERWILDS: ['The same sunrise keeps promising a fresh expedition; the star has other plans.', 'Explore an alien solar system caught in a 22-minute time loop.'],
  IKARUGA: ['A volley is dinner or disaster, depending on which side of my light switch you chose.', 'In this Treasure shoot-em-up, swapping black and white polarity lets you absorb matching bullets.'],
  // Anime and Manga
  NARUTO: ['The village sees a nuisance in an orange jacket; the village’s highest office is already in his sights.', 'This ninja carries the Nine-Tailed Fox and wants to become Hokage.'],
  ONEPIECE: ['A straw hat sails after the last pirate king’s biggest secret, on a head that can stretch.', 'Luffy captains the crew whose swordsman is Zoro and whose navigator is Nami.'],
  DEATHNOTE: ['A pen can execute a sentence here before any judge hears the case.', 'Light Yagami’s supernatural notebook draws the attention of a detective known as L.'],
  COWBOYBEBOP: ['The bounty rarely pays for dinner. At least the chase has a good jazz score.', 'Spike and Jet hunt fugitives aboard a converted fishing trawler.'],
  VINLANDSAGA: ['A boy sharpened his blade for revenge; growing up means looking for somewhere he can put it down.', 'Thorfinn’s story follows Norse expeditions and the dream of a settlement across the Atlantic.'],
  ODDTAXI: ['A missing passenger’s story winds its way through the fares of a very tired walrus.', 'Odokawa’s night job connects passengers to a missing-girl case in Tokyo.'],
  MUSHISHI: ['The strangest illnesses begin where ordinary eyes stop seeing.', 'Ginko wanders between villages studying beings called mushi.'],
  DENNOUCOIL: ['The children put on glasses and suddenly the streets have a second layer of trouble.', 'Yūko and her classmates chase augmented-reality phenomena in Daikoku City.'],
  // Movies
  JAWS: ['The beach sells a summer holiday. A fin just offshore keeps changing the brochure.', 'A police chief, a marine biologist, and a shark hunter set out from Amity Island.'],
  TOYSTORY: ['The bedroom goes still when its owner comes in; a cowboy and a space ranger have a lot to say when he leaves.', 'Woody worries that Andy’s new Buzz Lightyear figure will take his place.'],
  JURASSICPARK: ['An island tour goes wrong when a blackout lets extinct predators through their fences.', 'Scientists recover prehistoric DNA from insects trapped in amber.'],
  BACKTOTHEFUTURE: ['A teenager tries to undo a family scheduling mistake in a car that needs a very specific speed.', 'Marty McFly meets his teenage parents in 1955 after a trip in Doc Brown’s DeLorean.'],
  INTERSTELLAR: ['One father’s short trip makes his daughter wait a lifetime.', 'Cooper crosses a wormhole looking for habitable planets as crops fail on Earth.'],
  WHIPLASH: ['The drummer bleeds trying to earn a compliment that never comes at his tempo.', 'Andrew joins Fletcher’s jazz ensemble at a demanding conservatory.'],
  STALKER: ['Three men enter a forbidden place to find what they want, then begin to fear what they really want.', 'Tarkovsky’s film follows a guide, a writer, and a professor to the Room in the Zone.'],
  ORDET: ['A family debates belief until an open coffin puts their arguments to the test.', 'Carl Theodor Dreyer adapted Kaj Munk’s play about the Borgen family.'],
  // Geography
  JAPAN: ['Cherry petals mark the season; trains mark the minutes across my islands.', 'Tokyo sits on Honshu, the largest island in this country.'],
  CANADA: ['A leaf on my flag looks built for autumn, but my northern shores meet the Arctic.', 'Ottawa is the capital of the country that stretches from the Pacific to the Atlantic above the United States.'],
  BRAZIL: ['A mighty river crosses my north, and almost every country on my continent has a border with me.', 'Brasília is the capital, and Portuguese is the official language.'],
  NEWZEALAND: ['My namesake bird traded flight for the forest floor; my two main islands stretch far into the south.', 'Aotearoa is my Māori name, and the capital is Wellington.'],
  MADAGASCAR: ['On my island some baobabs look uprooted and some primates dance sideways.', 'Lemurs are native to this large island off southeast Africa.'],
  LIECHTENSTEIN: ['I fit between two neighbors and would have to cross both a border and another country to reach the sea.', 'Vaduz is the capital of the principality between Switzerland and Austria.'],
  ULAANBAATAR: ['The open steppe leads to a capital where hills and long winters hem in the streets.', 'Its name means Red Hero in Mongolian.'],
  QAANAAQ: ['The sun leaves my doorstep for months; hunters know the sea ice as a road.', 'This settlement in northwestern Greenland became home to people relocated from the Thule base area.'],
  // TV Series
  FRIENDS: ['A coffeehouse sofa sees more of six New Yorkers’ lives than any of their landlords.', 'Rachel, Monica, Phoebe, Joey, Chandler and Ross gather at Central Perk.'],
  LOST: ['The crash survivors wanted a rescue. The manhole and the numbers suggested the island had other plans.', 'Oceanic Flight 815’s survivors discover the Dharma Initiative.'],
  FRASIER: ['I give strangers advice on the radio, then go home to the one household that won’t take it.', 'A Seattle psychiatrist shares his apartment with his retired police-officer father.'],
  BETTERCALLSAUL: ['Watch a man practice law until the name on his business card becomes an alias.', 'Jimmy McGill’s career and relationship with Kim Wexler drive this Breaking Bad prequel.'],
  THEGOODPLACE: ['A woman arrives in paradise and quickly realizes somebody has made a clerical error.', 'Eleanor secretly studies ethics with Chidi in the afterlife.'],
  DERRYGIRLS: ['A group of teenagers thinks school is the real emergency, even while their city is making history.', 'Erin and her classmates attend a Catholic school in 1990s Northern Ireland.'],
  THEPRISONER: ['A man resigns and wakes up in a bright little village where even his name has been replaced by a number.', 'Patrick McGoohan plays Number Six, who repeatedly tries to escape.'],
  HEIMAT: ['A small village keeps the family album while a whole nation remakes itself around the pages.', 'Edgar Reitz’s series follows the Simons in Germany’s Hunsrück region.'],
  // Animals
  DEER: ['Some of us grow a crown each year and leave it lying in the woods.', 'These hoofed mammals include the white-tailed species often seen at forest edges.'],
  OWL: ['I can hear dinner moving under snow, then approach without making much sound myself.', 'A broad facial disk helps focus sound; this bird of prey often hunts at night.'],
  PENGUIN: ['I wear a tuxedo, trade flying for swimming, and waddle ashore.', 'My wings act like flippers when I hunt underwater.'],
  PLATYPUS: ['The bill suggests a duck and the tail suggests a beaver, but neither can account for my eggs and milk together.', 'An Australian monotreme; males have a venomous spur on each hind leg.'],
  NARWHAL: ['My sharpest tooth took a job as a sailor’s unicorn horn.', 'Most males of this Arctic whale grow a long spiral tusk.'],
  AXOLOTL: ['I keep my childhood frills, even after I can grow back what I’ve lost.', 'This salamander retains external gills into adulthood and is native to waters around Mexico City.'],
  OKAPI: ['My stockings look borrowed from a zebra; my nearest cousin reaches for much higher branches.', 'This forest relative of the giraffe lives in the Democratic Republic of the Congo.'],
  HOATZIN: ['My chicks climb with claws that later lose their job; my dinner ferments before I digest it.', 'A South American bird often nicknamed the stinkbird because of its digestive system.'],
  // Food and Drinks
  MILK: ['I arrive white and thin, but somebody can turn me into both a drink and a knife’s work.', 'Cream can be separated from this dairy liquid, and cultures can turn it into yogurt.'],
  COFFEE: ['My beans are roasted so your mornings can wake up before you do.', 'Espresso is a concentrated version brewed by forcing hot water through fine grounds.'],
  POPCORN: ['A little pressure turns my quiet pile into a roomful of applause.', 'Moisture inside each maize kernel turns to steam until the tough outer shell bursts.'],
  TIRAMISU: ['I borrow a wake-up call from the morning and hide it in the dessert layers.', 'Coffee-soaked ladyfingers and mascarpone are the classic pairing.'],
  FALAFEL: ['I start as a bowl of legumes and end up as a golden tenant in a pita.', 'The fried balls or patties are usually made with chickpeas or fava beans.'],
  SHAKSHUKA: ['My eggs cook right where the sauce is bubbling; there is no omelet in this pan.', 'The dish often uses peppers, tomatoes, and spices and is served with bread.'],
  KOUIGNAMANN: ['Butter and sugar file for joint ownership of my pastry layers, then the oven seals the deal.', 'A Breton bake with a caramelized edge, traditionally associated with Douarnenez.'],
  FESENJAN: ['My stew gets its darkness from fruit and its body from nuts, with no need for chocolate.', 'The Persian dish pairs ground walnuts with pomegranate molasses, often with poultry.'],
  // Science and Technology
  ATOM: ['I look solid when my neighbors fill the room, though most of my address is empty space.', 'An element is identified by how many protons sit in my nucleus.'],
  GRAVITY: ['I keep your feet on the ground and the Moon on its path.', 'Objects with mass attract each other through this interaction.'],
  LASER: ['My light travels like a marching band that has agreed on both the tune and the step.', 'Stimulated emission produces a narrow coherent beam.'],
  TELESCOPE: ['My best trick is making someone else’s past look closer.', 'This instrument collects light to view distant objects such as planets and stars.'],
  RESISTOR: ['I slow the charge traffic and sometimes leave warm footprints.', 'My value in ohms is commonly marked with colored bands.'],
  MITOCHONDRION: ['The cell’s small furnace inherited its own instruction book.', 'This organelle makes most of a typical animal cell’s ATP through aerobic respiration.'],
  SUPERCONDUCTOR: ['Cool me enough and electrical traffic stops paying tolls; even magnetic fields get pushed away.', 'Below my critical temperature I can exhibit zero resistance and the Meissner effect.'],
  OPTOGENETICS: ['First give a neuron a switch it never grew, then use a flash to press it.', 'Researchers express light-sensitive proteins to control selected cells.'],
  // Sports
  SOCCER: ['I reward clever feet while asking most players to keep their hands to themselves.', 'Eleven players per side aim to put the ball in a goal, with a goalkeeper allowed to handle it in the penalty area.'],
  TENNIS: ['Love means nothing here, and a broken serve is worth celebrating.', 'Opponents use racquets over a net and ordinarily count points as 15, 30 and 40.'],
  GOLF: ['The fewer marks I put on your card, the happier you are at the clubhouse.', 'Players use clubs to reach a series of holes in as few strokes as possible.'],
  ARCHERY: ['My straightest shot begins with a curve pulled tight.', 'Competitors use a bow to send arrows toward concentric rings.'],
  BADMINTON: ['My feathered traveler can sprint across a court and brake almost as soon as it arrives.', 'Racquets strike a shuttlecock over a high net.'],
  DRESSAGE: ['The best commands here are nearly invisible, but a horse has to answer in full sentences.', 'Judges score the precision and harmony of prescribed equestrian movements.'],
  BIATHLON: ['You must race until your heart is hammering, then ask it to keep the rifle still.', 'Cross-country skiing alternates with target shooting, with penalties for misses.'],
  SEPAKTAKRAW: ['My net looks familiar until someone spikes the ball upside down, with a foot.', 'Southeast Asian teams use their feet, knees, chest and head to volley a woven ball.'],
  // Mythology
  MEDUSA: ['A hero used a reflection because looking straight at me was perilous.', 'Perseus used a reflective shield to approach the snake-haired Gorgon.'],
  THOR: ['A hammer never seems to stay lost when a storm needs its smith.', 'In Norse stories, the thunder god wields Mjölnir and rides a chariot pulled by goats.'],
  ATHENA: ['An olive tree won me a city that a sea god wanted for himself.', 'This Greek goddess of wisdom and strategy sprang from Zeus’s head.'],
  PERSEPHONE: ['A few seeds split my calendar between a mother above and a kingdom below.', 'Demeter’s daughter spends part of the year in the underworld with Hades.'],
  ORPHEUS: ['My best song opened the road out of death. The last few steps required silence and trust.', 'The Greek musician loses Eurydice again when he looks back.'],
  GILGAMESH: ['A friend’s death sent me looking past the edge of human years; a serpent outlasted my prize.', 'The king of Uruk travels to meet Utnapishtim in a Mesopotamian epic.'],
  AMATERASU: ['When I withdrew behind a stone door, the world had to stage a party to get its daylight back.', 'A mirror helps lure the Shinto sun goddess from her cave.'],
  JORMUNGANDR: ['I can measure the world with my body, as long as my mouth keeps hold of the last inch.', 'The Midgard Serpent rises to fight the thunder god at Ragnarök.'],
  // History
  STONEAGE: ['My toolmakers made an edge by taking something away, chip by chip.', 'Archaeologists divide this long prehistoric period into the Paleolithic, Mesolithic, and Neolithic.'],
  SILKROAD: ['I was never a single road, and the cargo that named me traveled with languages and ideas.', 'The overland trade networks connected East Asia to Central Asia and the Mediterranean.'],
  JOANOFARC: ['A teenager carried a banner to a siege while others debated who had told her to go.', 'Her role at Orléans helped turn the Hundred Years’ War before her trial at Rouen.'],
  MAGNACARTA: ['A king sealed me under pressure in a meadow, and later generations kept arguing over what I promised.', 'John met his barons at Runnymede in 1215.'],
  BERLINWALL: ['I made neighbors international until an awkward announcement made my checkpoints useless.', 'The barrier divided the city for 28 years before crossings opened in November 1989.'],
  TULIPMANIA: ['A flower could change hands before anyone had dug the bulb out of the dirt.', 'Contracts for prized varieties in the Dutch Republic collapsed abruptly in 1637.'],
  MEIJIRESTORATION: ['One court reclaimed authority, then sent envoys abroad to study how the world had changed.', 'Imperial rule replaced the Tokugawa shogunate in Japan in 1868.'],
  ACHAEMENIDEMPIRE: ['A royal road stitched satrapies together, and an inscription spoke in three tongues at once.', 'Cyrus the Great founded this Persian dynasty, and Darius left the Behistun inscription.'],
  // Famous Characters
  PETERPAN: ['I lead children out of a nursery window and treat growing up as a trap.', 'The boy from Neverland battles Captain Hook and travels with Tinker Bell.'],
  CINDERELLA: ['A clock defeated my disguise, but a shoe remembered what it had lost.', 'In the familiar version, a fairy godmother turns a pumpkin into a carriage.'],
  PINOCCHIO: ['I came from a workshop, and every lie made part of me grow.', 'Geppetto makes the wooden puppet who wants to become a real boy.'],
  GANDALF: ['I arrived late, exactly when I meant to; a bridge was a different matter.', 'The wizard returns as the White after facing a Balrog in Moria.'],
  JAMESBOND: ['My employer gives me a number, my quartermaster gives me toys, and my bartender gets precise instructions.', 'Ian Fleming created the British agent known as 007.'],
  CAPTAINNEMO: ['I left the nations above water behind and found a kingdom that needed no flag.', 'Jules Verne put this commander aboard the submarine Nautilus.'],
  DORIANGRAY: ['Visitors keep complimenting my youth while the one honest portrait is locked upstairs.', 'In Oscar Wilde’s novel, the picture ages while its subject stays young.'],
  LEOPOLDBLOOM: ['I cross one city in a day and carry an ancient voyage in my pockets.', 'The Dublin advertising canvasser is a central figure in James Joyce’s Ulysses.'],
};

export const clueBatches = [firstBatch, nextBatch, thirdBatch, fourthBatch, fifthBatch, sixthBatch, seventhBatch, eighthBatch, ninthBatch, tenthBatch, eleventhBatch, twelfthBatch, thirteenthBatch, fourteenthBatch, fifteenthBatch, sixteenthBatch, seventeenthBatch, eighteenthBatch, nineteenthBatch, twentiethBatch, twentyFirstBatch, twentySecondBatch, twentyThirdBatch, twentyFourthBatch, twentyFifthBatch, twentySixthBatch, twentySeventhBatch, twentyEighthBatch, twentyNinthBatch];
export const writtenClues = Object.assign({}, ...clueBatches);
