export const DIFFICULTIES = ['Easy', 'Medium', 'Hard', 'Nightmare'];

const packs = {
  'General English': [
    'Apple|Beach|Bread|Chair|Cloud|Dance|Dream|Earth|Flame|Garden|Grape|Happy|House|Juice|Light|Music|Ocean|Pizza|Plant|River',
    'Anchor|Blanket|Compass|Dolphin|Feather|Glacier|Harbor|Jigsaw|Lantern|Meadow|Necklace|Orchard|Penguin|Quiver|Rocket|Sparrow|Thunder|Velvet|Whistle|Zephyr',
    'Labyrinth|Kaleidoscope|Chrysalis|Avalanche|Silhouette|Metamorphosis|Benevolent|Equilibrium|Incandescent|Periscope|Quicksilver|Rendezvous|Phosphorus|Tapestry|Hypothesis|Circumference|Dandelion|Camouflage|Parachute|Juxtapose',
    'Syzygy|Sphygmomanometer|Obsequious|Peregrination|Sesquipedalian|Extemporaneous|Quintessence|Idiosyncrasy|Vicissitude|Anachronism|Onomatopoeia|Phantasmagoria|Pulchritude|Indefatigable|Perspicacious|Schadenfreude|Sycophant|Ebullience|Xylophagous|Boustrophedon',
  ],
  Gaming: [
    'Mario|Sonic|Zelda|Kirby|Tetris|Minecraft|Fortnite|Roblox|Pac-Man|Doom|Halo|Portal|Skyrim|Pokemon|Frogger|Pong|Valorant|Celeste|Terraria|Overwatch',
    'Stardew Valley|Animal Crossing|Street Fighter|Super Smash Bros.|Metroid Prime|Donkey Kong|Crash Bandicoot|Spyro|Undertale|Hollow Knight|Cuphead|Dead Cells|Bloodborne|Final Fantasy|Mass Effect|Uncharted|Rocket League|Slay the Spire|Kingdom Hearts|It Takes Two',
    'Return of the Obra Dinn|Outer Wilds|Disco Elysium|Katamari Damacy|Shadow of the Colossus|Crypt of the NecroDancer|The Witness|Sayonara Wild Hearts|Chicory: A Colorful Tale|A Short Hike|Grim Fandango|Papers, Please|Asura’s Wrath|Tunic|Ace Attorney|Dredge|Spelunky|Baba Is You|Paradise Killer|The Talos Principle',
    'Xenogears|Vagrant Story|Einhander|Koudelka|Radiant Silvergun|Ikaruga|Panzer Dragoon Saga|Baten Kaitos|Etrian Odyssey|King’s Field|Tactics Ogre|Eternal Darkness|Mushihimesama|Umihara Kawase|Sin and Punishment|Terranigma|The Neverhood|Killer7|Gitaroo Man|Dragon Quarter',
  ],
  Anime: [
    'Naruto|Bleach|One Piece|Dragon Ball|Pokemon|Sailor Moon|Death Note|Demon Slayer|Spirited Away|Totoro|Digimon|Yu-Gi-Oh!|Inuyasha|Haikyu!!|Boruto|Beyblade|Fairy Tail|Akira|Spy x Family|Chainsaw Man',
    'Cowboy Bebop|Samurai Champloo|Mob Psycho 100|Attack on Titan|My Hero Academia|Jujutsu Kaisen|Vinland Saga|Made in Abyss|Your Name|Black Clover|Blue Lock|Fruits Basket|Trigun|Gintama|Noragami|Fire Force|Steins;Gate|One Punch Man|Erased|Hunter x Hunter',
    'March Comes in Like a Lion|Violet Evergarden|Odd Taxi|The Tatami Galaxy|Mushishi|Shirobako|Ping Pong the Animation|Keep Your Hands Off Eizouken!|Baccano!|Durarara!!|Mononoke|Barakamon|Kino’s Journey|Texhnolyze|Land of the Lustrous|A Place Further than the Universe|Natsume’s Book of Friends|Kaiji|Redline|Bakuman',
    'Revolutionary Girl Utena|Legend of the Galactic Heroes|Space Runaway Ideon|Armored Trooper Votoms|Le Chevalier D’Eon|Gankutsuou|Kaiba|Dennou Coil|Haibane Renmei|Now and Then, Here and There|Kuuchuu Buranko|Kemonozume|Kyousougiga|Shouwa Genroku Rakugo Shinjuu|Boogiepop Phantom|Casshern Sins|Zegapain|Toward the Terra|Angel’s Egg|Gosenzo-sama Banbanzai!',
  ],
  Movies: [
    'Jaws|Alien|Rocky|Titanic|Avatar|Shrek|Frozen|Toy Story|Cars|Up|Coco|Moana|Batman|Spider-Man|Iron Man|Star Wars|Gladiator|Barbie|Dune|Matilda',
    'Jurassic Park|The Matrix|The Lion King|Back to the Future|Interstellar|Inception|The Incredibles|Finding Nemo|The Dark Knight|Ghostbusters|Black Panther|The Truman Show|The Princess Bride|Groundhog Day|Ratatouille|Mean Girls|The Notebook|Home Alone|Knives Out|La La Land',
    'Eternal Sunshine of the Spotless Mind|The Grand Budapest Hotel|Everything Everywhere All at Once|There Will Be Blood|Pan’s Labyrinth|O Brother, Where Art Thou?|The Shape of Water|No Country for Old Men|Portrait of a Lady on Fire|The Big Lebowski|The Banshees of Inisherin|The Florida Project|Phantom Thread|Memories of Murder|The Thin Red Line|Children of Men|Moonlight|Whiplash|Arrival|Amadeus',
    'Synecdoche, New York|Koyaanisqatsi|Aguirre, the Wrath of God|Uncle Boonmee Who Can Recall His Past Lives|The Discreet Charm of the Bourgeoisie|The Exterminating Angel|Satantango|The Colour of Pomegranates|The Spirit of the Beehive|The Cook, the Thief, His Wife & Her Lover|Daughters of the Dust|The Hourglass Sanatorium|The Saragossa Manuscript|Ordet|Possession|Stalker|Fitzcarraldo|Sans Soleil|Hiroshima Mon Amour|Au Hasard Balthazar',
  ],
  Geography: [
    'Canada|Brazil|Japan|China|India|France|Italy|Spain|Egypt|Peru|Chile|Kenya|Greece|Mexico|London|Paris|Tokyo|Rome|Cairo|Sydney',
    'New Zealand|South Africa|El Salvador|Costa Rica|Bangladesh|Cambodia|Madagascar|Portugal|Morocco|Iceland|Indonesia|Singapore|Argentina|Colombia|Estonia|Finland|Barcelona|Vancouver|Istanbul|Kathmandu',
    'Kyrgyzstan|Liechtenstein|Mozambique|Kazakhstan|Turkmenistan|Uzbekistan|Azerbaijan|Luxembourg|Bosnia and Herzegovina|Trinidad and Tobago|Papua New Guinea|Equatorial Guinea|Burkina Faso|Sri Lanka|Timor-Leste|Cote d’Ivoire|Ouagadougou|Ulaanbaatar|Reykjavik|Antananarivo',
    'Dnipropetrovsk Oblast|Kangerlussuaq|Svalbard and Jan Mayen|Ngerulmud|Yamoussoukro|Sri Jayawardenepura Kotte|Bandar Seri Begawan|Nizhny Novgorod|Petropavlovsk-Kamchatsky|Tierra del Fuego|Socotra Archipelago|Chimborazo|Quetzaltenango|Bujumbura|Tromelin Island|Dzungarian Basin|Sarygamysh Lake|Ngorongoro Crater|Chukotka Peninsula|Suva Planina',
  ],
};

export const CATEGORIES = Object.keys(packs);
export const WORD_PACKS = Object.fromEntries(
  Object.entries(packs).map(([category, levels]) => [category, levels.map((words) => words.split('|'))]),
);

export function pickWord(category, difficulty, previous, random = Math.random) {
  const pool = WORD_PACKS[category][DIFFICULTIES.indexOf(difficulty)].filter((word) => word !== previous);
  return pool[Math.floor(random() * pool.length)];
}
