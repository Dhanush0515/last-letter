// Familiar answers belong in the accessible tiers even when they are long.
// Leave specialized subjects at higher tiers unless their clues give a clear route.
export const difficultyAdjustments = {
  'General English': {
    Easy: [
      'Blanket|Dolphin|Feather|Fireplace|Ladder|Penguin|Rocket|Sparrow|Thunder|Whistle|Slipper|Corn|Castle|Locker|Thread|Bulb|Skull|Microphone|Shoulder|Sink|Apron|Bonfire|Lake|Prison|Silver|Subway|Overcoat|Medicine|Windshield|Knob|Brake|Microwave|Razor|Stadium|Cartoon|Clapping|Guess',
      'Middle|Noun|Receipt|Spelling|Sunshade|Wallet|Breeze|Handwriting|Frost|Hint|Park|Raft|Bloom|Knock|Rooms|Test|Icebox|Binder|Crate|Fuse|Glue|Guide|Hairdo|Motel|Orange|Pouch|Safety|Talking|Boathouse|Grocery|Heater|Humming|Marker',
      'Rhythm|Shinbone|Shortcut|Sweater|Footprint|Giggle|Icicle|Scoreboard|Swimsuit|Underwear|Cork|Crust|Glow|Push|Shed|Twig|Coffeepot|Toothbrush|Doll|Hoot|Lever|Moss|Splash|Exit|Buzz',
    ].join('|'),
    Medium: [
      'Apparatus|Theorem|Allusion|Accordance|Septum|Proposition|Graphite|Proclamation',
      'Mouthpiece|Producer|Revision|Roaring|Shielding|Telegram|Transit|Journalism|Approach|Bibliography|Implement|Intrusion|Terrace|Blind|Clash|Duct|Rush|Shock|Stern|Swatch|Trench|Worst|Authorization|Hawaiian|Treatment|Buggy|Coop|Smash|Engagement|Significance|Attack|Motto|Sarcasm|Synonym|Quake|Monsoon|Backdrop|Bedpost|Blare|Boiler|Boulevard|Chariot|Cipher|Coating|Coping|Cylinder|Daring|Diplomacy|Feast|Flowing|Forecasting|Heading|Inset|Launcher|Lineup|Marking|Overhang|Panel|Sampler|Shamrock|Showing|Special|Thruway|Toweling|Tripod|Windbreak|Yoke|Settlement|Benefit|Bleachers|Buffet|Cartwheel|Chuckle|Conveyor|Cufflink|Daybed|Drumhead|Enamel|Flooring|Forearm|Gauge|Gleaming|Honeysuckle|Italic|Sawmill|Lease|Loudspeaker|Negative|Offspring|Pedestal',
      'Preface|Raising|Registry|Reprint|Screenplay|Sieve|Simile|Snapshot|Splatter|Stairwell|Throbbing|Trapping|Trinket|Turntable|Wineglass|Admission|Bottleneck|Cheekbone|Counterpart|Cushioning|Dispenser|Entrant|Fanfare|Leaflet|Parenthesis|Radiator|Seedpod|Snapdragon|Steakhouse|Subscription|Telepathy|Thriller|Withdrawal|Brink|Clang|Flyer|Harp|Pantry|Romp|Scrap|Stub|Thaw|Yacht|Appalling|Confirmation|Crossroad|Floorboard|Letterhead|Premiere|Recognition|Shirtsleeve|Crunch|Fender|Handclasp|Medley|Remedy|Siding|Arrangement|Coffeehouse|Counterbalance|Suffix|Cosmos|Finding|Aftereffect|Confrontation|Bandstand|Dresser|Pinning|Independence|Reappearance|Misinterpretation|Oxcart|Query|Squeal|Junction|Xylophone',
    ].join('|'),
    Hard: [
      'Antigen|Protease|Indictment|Imprecation|Lignite|Glycerine|Aorta|Alkali|Epithet|Trill|Gage',
      'Anachronism|Onomatopoeia|Schadenfreude|Proviso|Southernism|Subfigure|Superlative|Telegraphy|Vagabond|Vestige|Waning|Yucca|Cadence|Contrabass|Demonstrative|Directive|Inflection|Italian|Missouri|Oilcloth|Perforation|Portuguese|Remission|Rigger|Romanian|Shirtfront|Tollhouse|Washbasin|Phalanx|Bogey|Hilt|Myrtle|Whir|Affidavit|Assemblage|Calculus|Electromagnet|Foreknowledge|Histrionics|Inundation|Monochrome|Phonograph|Specification|Subcontinent|Unification|Jade|Alpha|Capstan|Pidgin|Catkin|Thwart|Western|Dissension|Haberdashery|Infinitive|Precipitate|Statuette|Cadenza|Journalese|Barrack|Gristmill|Steppe|Trestle|Incantation|Recurrence|Exhortation|Justification|Azimuth|Jibe|Peroxide|Crucifix|Extremity|Requisition|Juncture|Acquiescence',
    ].join('|'),
    Nightmare: 'Polybutene|Myofibril|Resorcinol|Submucosa|Dewar|Dichondra|Amphibology|Moire',
  },
  Gaming: {
    Easy: 'Animal Crossing|Street Fighter|Super Smash Bros.|Donkey Kong|Rocket League|Resident Evil',
    Medium: 'Ace Attorney|The Stanley Parable|Subnautica|Shovel Knight|Papers, Please|Katamari Damacy',
    Hard: 'Xenogears|Ikaruga|Tactics Ogre|Eternal Darkness',
  },
  'Anime and Manga': {
    Easy: 'Attack on Titan|Jujutsu Kaisen|My Hero Academia|One Punch Man|Hunter x Hunter',
    Medium: 'Violet Evergarden|Slam Dunk|Lupin the Third|Silver Spoon',
    Hard: 'Revolutionary Girl Utena|Legend of the Galactic Heroes|The Rose of Versailles',
  },
  Movies: {
    Easy: 'The Lion King|Back to the Future|Finding Nemo|Home Alone|Ratatouille|The Incredibles|Jurassic Park',
    Medium: 'Whiplash|Arrival|Amadeus|Moonlight',
    Hard: 'Stalker|Daughters of the Dust|The Ascent',
  },
  Geography: {
    Easy: 'New Zealand|South Africa|Portugal|Indonesia|Singapore|Istanbul|Barcelona|Sri Lanka|Shanghai',
    Medium: 'Luxembourg|Kazakhstan|Patagonia|Reykjavik|Seychelles|Papua New Guinea',
    Hard: 'Tierra del Fuego|Socotra Archipelago|Lake Assal|Ngorongoro Crater',
  },
};
