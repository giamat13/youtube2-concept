/**
 * YouTube 2 — DEMO fixtures.
 *
 * This file is the optional sample world: the friends, videos, clubs, bounties
 * and chats that make the product demonstrable without any real content.
 *
 * It is NOT loaded by default. YouTube 2 runs as a real app against the local
 * store (`services/local/`); the user turns this on in Settings → Demo content,
 * at which point `local/db.js` merges these records into the live store.
 * Turning it off removes exactly these records and leaves real content intact.
 *
 * Shapes match `services/types.js` exactly.
 *
 * Two authoring rules:
 *  - Records are built from compact row tables through small factories, so a
 *    foreign key is never typed twice. `u()`, `ch()`, `v()`, `cat()` and `cl()`
 *    throw on an unknown key — a bad reference fails at load, not in the UI.
 *  - No image assets exist in this build. Every thumbnail, avatar and banner is
 *    a `ThumbArt` recipe (CSS gradients + caption text) drawn by the renderer.
 *    That artwork is illustrative, so it uses raw colour values on purpose;
 *    UI chrome still comes from tokens.
 *
 * @module services/demo/fixtures
 */

/* ------------------------------------------------------------------ time */
const REF = Date.now();
const daysAgo = (n) => new Date(REF - n * 86400000).toISOString();
const hoursAgo = (n) => new Date(REF - n * 3600000).toISOString();
const minutesAgo = (n) => new Date(REF - n * 60000).toISOString();

/* ---------------------------------------------------------------- artwork */
/** Thumbnail palettes: [background, accent overlay, ink]. Saturated and varied
 *  on purpose — these read as real thumbnails, not as UI surfaces. */
const TP = [
  ['linear-gradient(135deg,#3A0CA3 0%,#F72585 100%)', 'radial-gradient(circle at 78% 20%,rgba(255,255,255,.40),transparent 60%)', '#FFFFFF'],
  ['linear-gradient(140deg,#0B486B 0%,#F56217 100%)', 'radial-gradient(circle at 22% 78%,rgba(255,255,255,.32),transparent 58%)', '#FFFFFF'],
  ['linear-gradient(120deg,#134E5E 0%,#71B280 100%)', 'linear-gradient(200deg,rgba(255,255,255,.28),transparent 55%)', '#FFFFFF'],
  ['linear-gradient(160deg,#41295A 0%,#2F0743 100%)', 'radial-gradient(circle at 70% 30%,rgba(163,116,255,.55),transparent 62%)', '#FFFFFF'],
  ['linear-gradient(135deg,#FF512F 0%,#DD2476 100%)', 'radial-gradient(circle at 18% 24%,rgba(255,255,255,.38),transparent 55%)', '#FFFFFF'],
  ['linear-gradient(135deg,#1F1C2C 0%,#928DAB 100%)', 'linear-gradient(15deg,rgba(0,229,255,.35),transparent 60%)', '#FFFFFF'],
  ['linear-gradient(135deg,#00B4DB 0%,#0083B0 100%)', 'radial-gradient(circle at 80% 78%,rgba(255,255,255,.35),transparent 58%)', '#FFFFFF'],
  ['linear-gradient(135deg,#F7971E 0%,#FFD200 100%)', 'radial-gradient(circle at 25% 25%,rgba(255,255,255,.55),transparent 55%)', '#241A00'],
  ['linear-gradient(135deg,#005AA7 0%,#8FD3F4 100%)', 'linear-gradient(210deg,rgba(255,255,255,.40),transparent 58%)', '#04121A'],
  ['linear-gradient(135deg,#B24592 0%,#F15F79 100%)', 'radial-gradient(circle at 74% 26%,rgba(255,255,255,.34),transparent 60%)', '#FFFFFF'],
  ['linear-gradient(135deg,#093028 0%,#237A57 100%)', 'radial-gradient(circle at 30% 74%,rgba(120,255,214,.35),transparent 62%)', '#FFFFFF'],
  ['linear-gradient(135deg,#870000 0%,#190A05 100%)', 'radial-gradient(circle at 68% 32%,rgba(255,120,80,.45),transparent 60%)', '#FFFFFF'],
  ['linear-gradient(135deg,#4B79A1 0%,#283E51 100%)', 'linear-gradient(30deg,rgba(255,255,255,.26),transparent 62%)', '#FFFFFF'],
  ['linear-gradient(135deg,#FDC830 0%,#F37335 100%)', 'radial-gradient(circle at 20% 78%,rgba(255,255,255,.45),transparent 58%)', '#2A1400'],
  ['linear-gradient(135deg,#20002C 0%,#CBB4D4 100%)', 'radial-gradient(circle at 76% 24%,rgba(255,255,255,.42),transparent 58%)', '#FFFFFF'],
  ['linear-gradient(135deg,#0F2027 0%,#2C5364 100%)', 'linear-gradient(180deg,rgba(48,251,252,.30),transparent 55%)', '#FFFFFF'],
  ['linear-gradient(135deg,#DA4453 0%,#89216B 100%)', 'radial-gradient(circle at 28% 30%,rgba(255,255,255,.36),transparent 58%)', '#FFFFFF'],
  ['linear-gradient(135deg,#16A085 0%,#F4D03F 100%)', 'radial-gradient(circle at 78% 74%,rgba(255,255,255,.40),transparent 58%)', '#10240E'],
  ['linear-gradient(135deg,#3E5151 0%,#DECBA4 100%)', 'linear-gradient(220deg,rgba(255,255,255,.32),transparent 60%)', '#1B1408'],
  ['linear-gradient(135deg,#2C3E50 0%,#FD746C 100%)', 'radial-gradient(circle at 24% 72%,rgba(255,255,255,.34),transparent 58%)', '#FFFFFF'],
];

/** Avatar backgrounds. Paired with a single emoji as the caption. */
const AVP = [
  'radial-gradient(circle at 30% 25%,#7DFDFE 0%,#1B5F86 100%)',
  'radial-gradient(circle at 30% 25%,#FFD36E 0%,#C24914 100%)',
  'radial-gradient(circle at 30% 25%,#FF9AD5 0%,#7A1F6B 100%)',
  'radial-gradient(circle at 30% 25%,#9BE15D 0%,#00713C 100%)',
  'radial-gradient(circle at 30% 25%,#A8C0FF 0%,#3F2B96 100%)',
  'radial-gradient(circle at 30% 25%,#FF9A8B 0%,#A02B4A 100%)',
  'radial-gradient(circle at 30% 25%,#F6D365 0%,#7A4E00 100%)',
  'radial-gradient(circle at 30% 25%,#96FBC4 0%,#0F6B62 100%)',
  'radial-gradient(circle at 30% 25%,#C2A8FF 0%,#4A2585 100%)',
  'radial-gradient(circle at 30% 25%,#8FD3F4 0%,#12507E 100%)',
  'radial-gradient(circle at 30% 25%,#FFC3A0 0%,#8B3A1E 100%)',
  'radial-gradient(circle at 30% 25%,#B7F8DB 0%,#2C6E63 100%)',
  'radial-gradient(circle at 30% 25%,#FBC2EB 0%,#8B2B6B 100%)',
  'radial-gradient(circle at 30% 25%,#D4FC79 0%,#4A6E00 100%)',
  'radial-gradient(circle at 30% 25%,#84FAB0 0%,#1B6E8C 100%)',
  'radial-gradient(circle at 30% 25%,#FDA085 0%,#6B1F3C 100%)',
];

/** @returns {import('../types.js').ThumbArt} */
function art(paletteIndex, caption, fontSize) {
  const [bg, accent, ink] = TP[paletteIndex % TP.length];
  return { bg, accent, ink, caption, fontSize: fontSize ?? (caption.length > 17 ? 26 : 34) };
}

/** @returns {import('../types.js').ThumbArt} */
function face(index, emoji) {
  return {
    bg: AVP[index % AVP.length],
    accent: 'radial-gradient(circle at 32% 26%,rgba(255,255,255,.30),transparent 60%)',
    ink: '#FFFFFF',
    caption: emoji,
    fontSize: 18,
  };
}

/** Fails loudly on a mistyped foreign key rather than rendering a broken card. */
function ref(set, id, kind) {
  if (!set.has(id)) throw new Error(`fixtures.js: unknown ${kind} reference "${id}"`);
  return id;
}

/* ------------------------------------------------------------ categories */
/** DESIGN-SYSTEM.md §1.7 — all 18 rows, verbatim. */
const CATEGORY_ROWS = [
  ['Gaming', '🎮'],
  ['Entertainment', '🍿'],
  ['Comedy', '🎭'],
  ['Travel', '✈️'],
  ['Cooking', '🍳'],
  ['Technology', '🖥️'],
  ['Science', '🔬'],
  ['Music', '🎵'],
  ['Sports', '🏅'],
  ['News', '📰'],
  ['Education', '📚'],
  ['Vlog', '📹'],
  ['Fitness', '💪'],
  ['Animals', '🐾'],
  ['Art', '🎨'],
  ['Autos', '🚗'],
  ['ASMR', '🎧'],
  ['DIY', '🔧'],
];

const categories = CATEGORY_ROWS.map(([name, emoji]) => {
  const key = name.toLowerCase();
  return { id: `cat_${key}`, name, emoji, colorToken: `--cat-${key}` };
});
const CATEGORY_IDS = new Set(categories.map((c) => c.id));
const cat = (key) => ref(CATEGORY_IDS, `cat_${key}`, 'category');

/* -------------------------------------------------------------- channels */
/** [key, name, handle, emoji, subscribers, videoCount, joinedDaysAgo, subscribed, description] */
const CHANNEL_ROWS = [
  ['pickle', 'Pickle Planet', '@pickleplanet', '🥒', 1240000, 214, 1490, true, 'Everything fermented, brined and jarred.'],
  ['gooba', 'Gooba-tron', '@goobatron', '🤖', 2800000, 340, 1610, true, 'Games taken apart and put back together.'],
  ['scary', 'Scary John', '@scaryjohn', '🕯️', 4100000, 268, 1520, false, "Places you shouldn't call after midnight."],
  ['slumbo', 'Slumbo', '@slumbo', '🛋️', 960000, 512, 1180, true, 'Highlights, lowlights, and everything between.'],
  ['greasy', 'GreasyFreak', '@greasyfreak', '🕹️', 6700000, 486, 1720, true, 'Long videos about games nobody remembers.'],
  ['least', 'Mr. Least', '@mrleast', '💵', 12400000, 190, 1240, true, 'Small acts, filmed properly.'],
  ['baker', 'Baker Blimpus', '@bakerblimpus', '🍞', 780000, 176, 1090, true, 'Bread, from starter to slice.'],
  ['terrence', 'Travel With Terrence', '@travelterrence', '🧭', 1900000, 205, 1380, false, 'Cheap flights, long walks, honest reviews.'],
  ['hardware', 'Hardware Unboxed', '@hardwareunboxed', '🖥️', 2300000, 620, 1660, true, 'Benchmarks without the marketing.'],
  ['ender', 'EnderPoncho', '@enderponcho', '⛏️', 3400000, 410, 1450, true, 'Survival runs with unreasonable rules.'],
  ['david', 'David goes fishing', '@davidfishes', '🎣', 42000, 128, 980, true, 'One man, one rod, one lake.'],
  ['funny', 'Funny Central', '@funnycentral', '😂', 5200000, 940, 1580, false, 'Compilations, sorted by how much they hurt.'],
  ['plummace', 'Dr. Plummace', '@drplummace', '🎵', 2600000, 154, 1120, true, 'Music made far too quickly.'],
  ['tickle', 'Mr. Tickle', '@mrtickle', '🪶', 1700000, 232, 1310, false, 'Pranks with a permit and a lawyer.'],
  ['critter', 'ASMRCritter', '@asmrcritter', '🎧', 640000, 388, 1040, true, 'Quiet sounds for loud heads.'],
  ['night', 'Nightshift Labs', '@nightshiftlabs', '🔬', 1450000, 176, 1260, true, 'Experiments that run overnight.'],
  ['signal', 'Signal & Noise', '@signalnoise', '📰', 820000, 640, 1150, false, 'One story at a time, properly explained.'],
  ['iron', 'Iron & Oats', '@ironandoats', '💪', 540000, 210, 870, false, 'Training that fits inside a real week.'],
  ['verge', 'Verge of Motion', '@vergeofmotion', '🚗', 1100000, 264, 1330, true, 'Old cars, new problems.'],
  ['nook', 'Studio Nook', '@studionook', '🎨', 380000, 198, 940, false, 'Making things by hand, slowly.'],
];

const channels = CHANNEL_ROWS.map(
  ([key, name, handle, emoji, subscriberCount, videoCount, joined, isSubscribed, description], i) => ({
    id: `chn_${key}`,
    handle,
    name,
    avatar: face(i + 3, emoji),
    banner: art(i, name.toUpperCase(), 44),
    subscriberCount,
    videoCount,
    description,
    joinedAt: daysAgo(joined),
    isSubscribed,
    clubId: null,
  })
);
const CHANNEL_IDS = new Set(channels.map((c) => c.id));
const ch = (key) => ref(CHANNEL_IDS, `chn_${key}`, 'channel');

/* ----------------------------------------------------------------- users */
/** [key, displayName, handle, emoji, bio, joinedDaysAgo, friendCount, isVIP, channelKey] */
const USER_ROWS = [
  ['riley', 'Riley', '@rileywatches', '🛼', 'Watching too much, sleeping too little.', 1180, 12, false, null],
  ['melanie', 'Melanie', '@melaniebakes', '🥐', 'Bread, mostly. Sometimes pastry.', 940, 88, false, null],
  ['chicken', 'Chicken', '@chicken', '🐔', 'Here for hardcore runs and nothing else.', 1290, 43, false, null],
  ['bigtim', 'Big Tim', '@bigtim', '🎬', 'Sends you videos at 3 AM. No apologies.', 1520, 210, false, null],
  ['bingox', 'BingoX', '@bingox', '🎯', 'Puzzle games and confident opinions.', 760, 61, false, null],
  ['sarah', 'Sarah', '@sarahq', '🌵', 'Here for the watch parties.', 610, 74, false, null],
  ['bub', 'Bub', '@bub', '🫧', 'Yes.', 430, 29, false, null],
  ['maya', 'Maya', '@mayareads', '📓', 'Organising things nobody asked me to organise.', 880, 96, false, null],
  ['tom', 'Tom', '@tomlate', '⏰', 'Ten minutes late to everything.', 505, 38, false, null],
  ['pizza', 'Pizza', '@pizza', '🍕', 'Loud in chat, quiet in person.', 350, 52, false, null],
  ['alex', 'Alex', '@alexbuilds', '🔧', 'Building something in the garage.', 1010, 44, false, null],
  ['karen', 'Karen', '@karenpops', '🍿', 'In charge of snacks.', 690, 57, false, null],
  ['douglas', 'DouglasDeluxe', '@douglasdeluxe', '🎩', 'Host of far too many watch parties.', 1340, 302, true, null],
  ['nina', 'Nina', '@ninaspeaks', '🌙', 'Night shift. Always night shift.', 470, 33, false, null],
  ['omar', 'Omar', '@omarv', '🛰️', 'Cables, satellites, long documentaries.', 820, 40, false, null],
  ['priya', 'Priya', '@priyam', '🪴', 'Plants first, everything else second.', 640, 66, false, null],
  ['jasper', 'Jasper', '@greasyfreak', '🕹️', 'I make videos about games nobody remembers.', 1560, 480, true, 'greasy'],
  ['wren', 'Wren', '@goobatron', '🤖', 'Fixing games that were never broken.', 1420, 260, false, 'gooba'],
  ['dev', 'Dev', '@pickleplanet', '🥒', 'Brine is a lifestyle.', 1150, 190, false, 'pickle'],
  ['lena', 'Lena', '@scaryjohn', '🕯️', "I don't sleep so you don't have to.", 1290, 224, false, 'scary'],
  ['hugo', 'Hugo', '@bakerblimpus', '🍞', 'Flour, water, salt, patience.', 990, 176, false, 'baker'],
  ['ada', 'Ada', '@travelterrence', '🧭', 'Somewhere between two airports.', 1080, 205, false, 'terrence'],
  ['milo', 'Milo', '@milo', '🎸', 'Learning bass. Slowly.', 300, 21, false, null],
  ['rosa', 'Rosa', '@rosaq', '🌶️', 'Ferments everything within reach.', 720, 35, false, null],
  ['felix', 'Felix', '@felixk', '🐟', 'Fishing, badly, every weekend.', 560, 18, false, null],
  ['iris', 'Iris', '@irisdraws', '🎨', 'Ink on paper, ideally.', 830, 47, false, null],
  ['gus', 'Gus', '@gusmc', '⛏️', 'Hardcore only.', 400, 26, false, null],
  ['noor', 'Noor', '@noorbuilds', '🧩', 'Redstone and spreadsheets.', 910, 55, false, null],
  ['theo', 'Theo', '@theoseeds', '🌱', 'Chasing rare seeds.', 380, 14, false, null],
  ['cleo', 'Cleo', '@cleobakes', '🧁', 'Cake, occasionally successful.', 640, 31, false, null],
  ['remy', 'Remy', '@remyr', '🎧', 'Ambient everything.', 1120, 62, false, null],
  ['vik', 'Vik', '@vikrides', '🚲', 'Trains, bikes, long routes.', 780, 29, false, null],
];

const users = USER_ROWS.map(
  ([key, displayName, handle, emoji, bio, joined, friendCount, isVIP, channelKey], i) => ({
    id: `usr_${key}`,
    handle,
    displayName,
    avatar: face(i, emoji),
    bio,
    joinedAt: daysAgo(joined),
    isVIP,
    channelId: channelKey ? ch(channelKey) : null,
    friendCount,
    shareWatchActivity: true,
    publicPlaylistIds: [],
    showSubscriptions: true,
  })
);
const USER_IDS = new Set(users.map((x) => x.id));
const u = (key) => ref(USER_IDS, `usr_${key}`, 'user');

// Two friends keep their activity private — the rail must handle that case.
users.find((x) => x.id === u('tom')).shareWatchActivity = false;
users.find((x) => x.id === u('bub')).shareWatchActivity = false;

/* ---------------------------------------------------------------- videos */
/** [key, title, channelKey, categoryKey, durationSec, views, daysAgo, exclusive, caption, palette, description] */
const VIDEO_ROWS = [
  // Reference titles from the screenshots.
  ['pickles', 'How pickles are made', 'pickle', 'cooking', 612, 1240000, 41, false, 'HOW PICKLES ARE MADE', 11, 'Inside a working pickle line, from cucumber to jar.'],
  ['papermario', 'I FIXED Paper Mario', 'gooba', 'gaming', 1042, 842000, 12, false, 'I FIXED IT', 1, 'Rebalancing a beloved RPG until it finally plays fair.'],
  ['mrbeans', "DON'T call scary Mr. Beans at 3 AM!", 'scary', 'entertainment', 726, 2100000, 63, false, "DON'T CALL", 12, 'We called the number. We regret calling the number.'],
  ['funniest', 'FUNNIEST MOMENTS EVER?!?!', 'slumbo', 'entertainment', 934, 410000, 8, true, 'FUNNIEST MOMENTS', 5, 'A year of stream highlights cut down to nine minutes.'],
  ['nipples', "Where are Donkey Kong's NIPPLES?!", 'greasy', 'gaming', 1163, 4200000, 96, false, 'THE MISSING DETAIL', 0, 'A serious investigation into an extremely unserious question.'],
  ['threedollars', 'Giving 3 dollars to someone', 'least', 'vlog', 488, 1800000, 23, false, '3 DOLLARS', 8, 'Three dollars, one stranger, and what happened next.'],
  ['sourdough', 'Making perfect sourdough bread', 'baker', 'cooking', 1024, 356000, 54, false, 'PERFECT SOURDOUGH', 18, 'The full bake, including the parts that go wrong.'],
  ['spain', 'Top 5 cities in Spain', 'terrence', 'travel', 842, 512000, 31, false, 'TOP 5 SPAIN', 7, 'Five cities, ranked after six weeks on the ground.'],
  ['ssd', 'I tested the FASTEST SSDs', 'hardware', 'technology', 967, 288000, 17, true, 'FASTEST SSDs', 16, 'Eight drives, one test bench, no sponsor segment.'],
  ['minecraft', "Minecraft, but I can't do ANYTHING", 'ender', 'gaming', 1385, 1450000, 5, false, 'I CANNOT ACT', 3, 'Every action is banned. The world does not care.'],
  ['blockblast', 'Why is everyone playing KNOCKOFF Tetris? (Block Blast)', 'greasy', 'gaming', 1502, 2700000, 74, false, 'KNOCKOFF TETRIS', 15, "How a puzzle clone ended up on everyone's phone."],
  ['fishing', 'Fishing at Lake Reynolds', 'david', 'sports', 1820, 42000, 9, false, 'LAKE REYNOLDS', 2, 'Four hours at the lake, condensed into thirty minutes.'],
  ['surfing', 'Funniest Surfing Fails 2026', 'funny', 'comedy', 526, 986000, 3, false, 'SURFING FAILS', 6, "This year's wipeouts, ranked by how much they hurt."],
  ['sigma', 'THE GOLDEN SIGMA RAP', 'plummace', 'music', 187, 3400000, 128, true, 'GOLDEN SIGMA', 13, 'Three minutes of a track that should not exist.'],
  ['portapotty', 'FAKE porta potty TICKLE PRANK (GONE WRONG)', 'tickle', 'comedy', 604, 1100000, 46, false, 'TICKLE PRANK', 4, 'A prank with a permit, a lawyer, and one bad idea.'],
  ['chickens', 'Calming Music for Chickens - Skyrim Ambience', 'critter', 'asmr', 3612, 88000, 210, true, 'MUSIC FOR CHICKENS', 10, 'One hour of ambience, tested on actual chickens.'],
  ['bananza', "Decoding Bananza's Timeline (it's definitely canon)", 'greasy', 'gaming', 1744, 1900000, 21, true, "IT'S CANON", 14, 'Every date and every retcon, arranged into one timeline.'],
  ['krool', "King K. Rool's Prank Kall", 'gooba', 'gaming', 388, 620000, 152, false, 'PRANK KALL', 9, 'A short one. It escalates anyway.'],
  ['tntl', 'Try Not To Laugh Marathon', 'funny', 'comedy', 2705, 745000, 38, true, 'TRY NOT TO LAUGH', 17, 'Forty-five minutes, no breaks, no mercy.'],

  // Pickle Planet
  ['pp_brine', 'Fermenting a 40 gallon brine barrel', 'pickle', 'cooking', 1140, 214000, 88, false, '40 GALLON BARREL', 2, 'One barrel, three months, zero refrigeration.'],
  ['pp_kimchi', 'Kimchi from scratch in a studio apartment', 'pickle', 'cooking', 918, 96000, 160, false, 'STUDIO KIMCHI', 10, 'Small kitchen, big smell, excellent result.'],
  ['pp_rank', 'We ranked every pickle in the supermarket', 'pickle', 'cooking', 1465, 402000, 12, true, 'EVERY PICKLE RANKED', 13, 'Forty-one jars, one blind tasting, one clear winner.'],

  // Gooba-tron
  ['gt_speedrun', 'Beating Paper Mario without jumping', 'gooba', 'gaming', 2210, 318000, 200, false, 'NO JUMPING', 4, 'A full run with the jump button taped over.'],
  ['gt_engine', 'Rebuilding a 2003 game engine from the manual', 'gooba', 'gaming', 1620, 74000, 320, false, 'ENGINE REBUILD', 16, 'The printed manual was the only documentation left.'],
  ['gt_credits', 'The credits sequence nobody has ever seen', 'gooba', 'gaming', 505, 41000, 1350, false, 'HIDDEN CREDITS', 12, 'Locked behind a condition no player ever met.'],

  // Scary John
  ['sj_hotline', 'I called every number in a haunted phone book', 'scary', 'entertainment', 1080, 1300000, 110, false, 'EVERY NUMBER', 12, 'Two hundred numbers. Four of them answered.'],
  ['sj_cabin', '48 hours in the oldest cabin in Vermont', 'scary', 'entertainment', 1930, 690000, 240, false, '48 HOURS ALONE', 3, 'No power, no phone, one very long second night.'],
  ['sj_static', 'The radio station that only broadcasts at 3 AM', 'scary', 'entertainment', 812, 355000, 400, true, '3 AM BROADCAST', 15, 'We recorded six weeks of it and found a pattern.'],

  // Slumbo
  ['sl_stream', 'Best stream moments of the year', 'slumbo', 'entertainment', 1560, 220000, 30, false, 'BEST OF THE YEAR', 5, 'Twelve months of streams, trimmed to the good bits.'],
  ['sl_snacks', 'Ranking every snack in the office', 'slumbo', 'comedy', 744, 98000, 70, false, 'SNACK RANKINGS', 8, 'A tier list that started an argument in the studio.'],

  // GreasyFreak
  ['gf_lore', 'The lore hidden in a 1994 racing game', 'greasy', 'gaming', 1988, 1600000, 340, false, '1994 LORE', 19, 'Three sentences of manual text, thirty minutes of theory.'],
  ['gf_patch', "Reading every patch note so you don't have to", 'greasy', 'gaming', 1330, 890000, 58, false, 'EVERY PATCH NOTE', 6, 'Nine years of updates, summarised properly.'],
  ['gf_tierlist', 'Definitive mascot tier list', 'greasy', 'gaming', 2140, 2300000, 420, false, 'MASCOT TIER LIST', 0, 'Every mascot, one list, no negotiation.'],
  ['gf_ports', 'Every bad port, ranked', 'greasy', 'gaming', 1755, 1200000, 1180, false, 'BAD PORTS', 17, 'The ports that shipped anyway, ranked by damage.'],
  ['gf_arcade', 'The arcade cabinet that was never released', 'greasy', 'gaming', 1410, 640000, 1420, true, 'NEVER RELEASED', 11, 'One prototype survived. We found the owner.'],

  // Mr. Least
  ['ml_bus', 'Riding the last bus of the night', 'least', 'vlog', 640, 940000, 60, false, 'LAST BUS', 13, 'The route ends at 2 AM. So does the conversation.'],
  ['ml_lemonade', 'Buying every lemonade stand on one street', 'least', 'vlog', 705, 2050000, 140, false, 'EVERY STAND', 7, 'Eleven stands, one street, one very long afternoon.'],
  ['ml_rent', "Paying a stranger's rent for a month", 'least', 'vlog', 890, 3100000, 300, true, 'ONE MONTH RENT', 1, 'No cameras until afterwards. She said yes anyway.'],

  // Baker Blimpus
  ['bb_croissant', '72 hour croissants, start to finish', 'baker', 'cooking', 1580, 188000, 120, false, '72 HOUR CROISSANT', 14, 'Three days of laminating, filmed without cuts.'],
  ['bb_ovens', 'Why your home oven ruins bread', 'baker', 'cooking', 962, 240000, 250, false, 'OVEN PROBLEMS', 18, 'Steam, heat, and the three things going wrong.'],
  ['bb_cakefail', 'My worst wedding cake disaster', 'baker', 'cooking', 720, 66000, 480, false, 'CAKE DISASTER', 9, 'It collapsed at the venue. Here is the full timeline.'],

  // Travel With Terrence
  ['tt_nightrain', 'The night train nobody books', 'terrence', 'travel', 1245, 320000, 90, false, 'NIGHT TRAIN', 16, 'Fourteen hours, eleven passengers, one dining car.'],
  ['tt_iceland', 'Iceland on 40 dollars a day', 'terrence', 'travel', 1466, 780000, 180, false, 'ICELAND ON 40', 2, 'A full week, receipts included.'],
  ['tt_lisbon', 'Lisbon in one day, no plan', 'terrence', 'travel', 1010, 205000, 26, true, 'LISBON, NO PLAN', 10, 'One day, no bookings, no map.'],
  ['tt_layover', 'Every airport layover hack I actually use', 'terrence', 'travel', 688, 412000, 560, false, 'LAYOVER HACKS', 8, 'Nine years of connections, distilled.'],

  // Hardware Unboxed
  ['hu_laptop', "The cheapest laptop that isn't a mistake", 'hardware', 'technology', 1120, 402000, 44, false, 'CHEAPEST LAPTOP', 6, 'Under 400, and it survives a full workday.'],
  ['hu_thermal', 'Repasting a 6 year old gaming laptop', 'hardware', 'technology', 855, 174000, 300, false, 'REPASTE IT', 12, 'Twenty degrees cooler for the price of a coffee.'],
  ['hu_monitor', 'Do 240Hz monitors actually help?', 'hardware', 'technology', 1332, 620000, 600, false, '240Hz TESTED', 19, 'Blind tests with players who claim they can tell.'],
  ['hu_nas', 'Building a quiet NAS for under 400', 'hardware', 'technology', 1690, 96000, 15, true, 'QUIET NAS', 3, 'Silent enough to live in a bedroom.'],

  // EnderPoncho
  ['ep_hardcore', '100 days in hardcore, no crafting table', 'ender', 'gaming', 2860, 1050000, 210, false, '100 DAYS HARDCORE', 4, 'One life, one hundred days, no crafting table.'],
  ['ep_redstone', 'A redstone computer that plays chess', 'ender', 'gaming', 1420, 380000, 380, false, 'REDSTONE CHESS', 15, 'It beat me. Twice.'],
  ['ep_seed', 'The rarest seed ever generated', 'ender', 'gaming', 962, 244000, 700, false, 'RAREST SEED', 11, 'Odds so long the maths is in the description.'],

  // David goes fishing
  ['df_ice', 'Ice fishing at minus 20', 'david', 'sports', 1655, 18000, 400, false, 'MINUS TWENTY', 16, 'A cold morning, a warm flask, two fish.'],
  ['df_carp', 'The carp that broke my rod', 'david', 'sports', 1180, 6, 2, false, 'BROKEN ROD', 13, 'Nine minutes of fight and one snapped tip.'],
  ['df_heron', 'A heron stole my bait', 'david', 'animals', 420, 31000, 150, false, 'HERON THIEF', 3, 'It waited all morning. It knew exactly what it was doing.'],

  // Funny Central
  ['fc_gym', 'Gym fails that hurt to watch', 'funny', 'comedy', 1020, 520000, 66, false, 'GYM FAILS', 5, 'Nobody was seriously hurt. Everybody was embarrassed.'],
  ['fc_pets', 'Pets who chose violence', 'funny', 'animals', 780, 1400000, 180, false, 'CHOSE VIOLENCE', 9, 'Twelve minutes of animals with a plan.'],
  ['fc_dad', 'Dad jokes, judged by a real judge', 'funny', 'comedy', 940, 260000, 20, true, 'JUDGED JOKES', 14, 'A retired magistrate rules on sixty dad jokes.'],

  // Dr. Plummace
  ['dp_studio', 'Producing a track in 20 minutes', 'plummace', 'music', 1245, 410000, 100, false, '20 MINUTE TRACK', 17, 'Timer running, no second takes.'],
  ['dp_orchestra', 'Orchestrating a video game theme', 'plummace', 'music', 1580, 220000, 260, false, 'FULL ORCHESTRA', 1, 'Eight bars of chiptune, sixty players.'],
  ['dp_worst', 'Rating your worst beats', 'plummace', 'music', 1130, 690000, 34, false, 'RATING YOUR BEATS', 0, 'You sent them in. I had to listen to all of them.'],

  // Mr. Tickle
  ['mt_elevator', 'Elevator prank with a full brass band', 'tickle', 'comedy', 715, 830000, 150, false, 'BRASS BAND', 7, 'Eleven musicians, one lift, twenty-two floors.'],
  ['mt_apology', 'An apology video, but sincere', 'tickle', 'comedy', 505, 1050000, 88, false, 'ACTUALLY SORRY', 18, 'No sponsor, no cuts, no excuses.'],

  // ASMRCritter
  ['ac_rain', 'Rain on a tin roof, 3 hours', 'critter', 'asmr', 10800, 145000, 330, false, 'RAIN, 3 HOURS', 16, 'Recorded in one take during a real storm.'],
  ['ac_typing', 'Mechanical keyboard typing, no talking', 'critter', 'asmr', 3900, 62000, 190, false, 'KEYS, NO TALKING', 12, 'Four boards, one hour, zero voice.'],
  ['ac_hamster', 'Hamster eating tiny sandwiches', 'critter', 'animals', 300, 2400000, 45, false, 'TINY SANDWICHES', 8, 'Five minutes of a hamster with excellent manners.'],
  ['ac_bookshop', 'Bookshop ambience with page turns', 'critter', 'asmr', 7200, 39000, 18, true, 'BOOKSHOP AMBIENCE', 19, 'Two hours recorded after closing time.'],

  // Nightshift Labs
  ['nl_liquid', 'Freezing liquid nitrogen in a vacuum', 'night', 'science', 940, 512000, 130, false, 'NITROGEN, FROZEN', 6, 'It goes solid. Then it does something stranger.'],
  ['nl_gravity', 'Why does time run faster on a mountain?', 'night', 'science', 1180, 880000, 300, false, 'TIME ON A MOUNTAIN', 15, 'Two clocks, one week, a measurable difference.'],
  ['nl_mold', 'Growing mold on purpose for 30 days', 'night', 'science', 1420, 96000, 60, false, '30 DAYS OF MOLD', 11, 'Time-lapsed, catalogued, and safely disposed of.'],
  ['nl_algebra', 'Algebra explained with a bicycle', 'night', 'education', 860, 132000, 220, false, 'ALGEBRA ON WHEELS', 2, 'Gear ratios are simultaneous equations you can ride.'],
  ['nl_border', 'The map that redrew a border by accident', 'night', 'education', 1265, 244000, 410, false, 'ACCIDENTAL BORDER', 13, 'One surveying error, two centuries of paperwork.'],
  ['nl_memory', 'How to actually remember what you read', 'night', 'education', 780, 620000, 24, true, 'REMEMBER IT', 10, 'Three techniques with the studies behind them.'],

  // Signal & Noise
  ['sn_cables', 'The undersea cables that carry everything', 'signal', 'news', 1010, 340000, 55, false, 'UNDERSEA CABLES', 16, 'Ninety-nine percent of the internet runs down these.'],
  ['sn_grid', 'What happens when a city loses power', 'signal', 'news', 890, 210000, 130, false, 'GRID DOWN', 12, 'Hour by hour, from substation to street.'],
  ['sn_recall', 'Inside a nationwide product recall', 'signal', 'news', 1150, 88000, 9, false, 'THE RECALL', 3, 'How eleven million units get pulled from shelves.'],

  // Iron & Oats
  ['io_pullups', '30 days of pull-ups, honest results', 'iron', 'fitness', 720, 420000, 40, false, '30 DAYS OF PULLS', 5, 'Numbers, photos, and the parts that plateaued.'],
  ['io_run', 'How to run slow enough to get fast', 'iron', 'fitness', 950, 268000, 190, false, 'RUN SLOWER', 18, 'Easy pace, explained without the heart-rate mysticism.'],
  ['io_desk', 'Ten minutes of mobility for desk workers', 'iron', 'fitness', 605, 130000, 14, true, 'DESK MOBILITY', 9, 'No equipment, no floor, no changing clothes.'],

  // Verge of Motion
  ['vm_wagon', 'Restoring a 1988 wagon in a garage', 'verge', 'autos', 1720, 292000, 120, false, '1988 WAGON', 19, 'Six months of weekends in a single-car garage.'],
  ['vm_ev', 'Living with an EV in the mountains', 'verge', 'autos', 1240, 410000, 47, false, 'EV IN THE HILLS', 7, 'Cold, altitude, and a charger forty minutes away.'],
  ['vm_auction', 'Buying the cheapest car at auction', 'verge', 'autos', 1465, 705000, 260, false, 'CHEAPEST AT AUCTION', 1, 'It started. That was the only requirement.'],

  // Studio Nook
  ['st_ink', 'Inking a comic page in real time', 'nook', 'art', 1520, 78000, 70, false, 'INKING, REAL TIME', 14, 'One page, one brush, no undo.'],
  ['st_mural', 'Painting a mural in one weekend', 'nook', 'art', 1180, 156000, 200, false, 'WEEKEND MURAL', 4, 'Nine metres of wall, forty-eight hours.'],
  ['st_frames', 'Building picture frames from pallet wood', 'nook', 'diy', 940, 122000, 35, false, 'PALLET FRAMES', 0, 'Free timber, four tools, decent results.'],
  ['st_desk', 'A standing desk from one sheet of plywood', 'nook', 'diy', 1310, 260000, 105, true, 'ONE SHEET DESK', 17, 'Cut list in the description. No offcuts.'],
  ['st_clay', 'Throwing a mug on a kick wheel', 'nook', 'art', 830, 44000, 500, false, 'KICK WHEEL MUG', 11, 'No motor, no electricity, one very tired leg.'],
];

const videos = VIDEO_ROWS.map(
  ([key, title, chKey, catKey, durationSec, viewCount, days, isExclusive, caption, palette, description]) => ({
    id: `vid_${key}`,
    title,
    description,
    durationSec,
    thumb: art(palette, caption),
    channelId: ch(chKey),
    categoryId: cat(catKey),
    viewCount,
    likeCount: Math.round(viewCount * 0.042),
    dislikeCount: Math.round(viewCount * 0.0021),
    publishedAt: daysAgo(days),
    isExclusive,
    isLiked: false,
    isSaved: false,
  })
);
const VIDEO_IDS = new Set(videos.map((x) => x.id));
const v = (key) => ref(VIDEO_IDS, `vid_${key}`, 'video');
const videoByKey = (key) => videos.find((x) => x.id === v(key));

/** The one real media file in the build. Everything else is a poster. */
videoByKey('surfing').mediaUrl = 'vid.mp4';

['nipples', 'bananza', 'sigma', 'ac_hamster', 'ml_lemonade', 'gf_tierlist'].forEach((k) => {
  videoByKey(k).isLiked = true;
});
['sourdough', 'tt_iceland', 'hu_nas', 'st_desk', 'nl_memory'].forEach((k) => {
  videoByKey(k).isSaved = true;
});

/* ----------------------------------------------------------------- clubs */
/** [key, channelKey, name, memberCount, onlineCount, isMember, description, palette] */
const CLUB_ROWS = [
  ['greasy', 'greasy', 'GreasyFreak Club', 184000, 3120, true, 'Long videos, longer arguments about them.', 0],
  ['gooba', 'gooba', 'Gooba-tron Club', 96000, 1440, true, 'For people who read patch notes for fun.', 1],
  ['pickle', 'pickle', 'Pickle Planet Club', 41000, 620, true, 'Brine talk, jar photos, fermentation logs.', 11],
  ['ender', 'ender', 'EnderPoncho Club', 128000, 2210, false, 'Rule sets, seeds, and hardcore run obituaries.', 4],
  ['baker', 'baker', 'Baker Blimpus Club', 27000, 380, true, 'Crumb shots welcome. Bad crusts encouraged.', 18],
  ['terrence', 'terrence', 'Travel With Terrence Club', 58000, 710, false, 'Routes, receipts and honest reviews.', 7],
];

const clubs = CLUB_ROWS.map(([key, chKey, name, memberCount, onlineCount, isMember, description, palette]) => ({
  id: `clb_${key}`,
  channelId: ch(chKey),
  name,
  description,
  memberCount,
  onlineCount,
  isMember,
  banner: art(palette, name.toUpperCase(), 40),
}));
const CLUB_IDS = new Set(clubs.map((c) => c.id));
const cl = (key) => ref(CLUB_IDS, `clb_${key}`, 'club');

// A channel points at its club; the club points back. One source of truth each.
clubs.forEach((c) => {
  const channel = channels.find((x) => x.id === c.channelId);
  if (channel) channel.clubId = c.id;
});

/* --------------------------------------------------------------- friends */
/** [userKey, sinceDaysAgo, source] */
const FRIENDSHIP_ROWS = [
  ['melanie', 640, 'contacts'],
  ['chicken', 880, 'search'],
  ['bigtim', 1120, 'contacts'],
  ['bingox', 410, 'suggested'],
  ['douglas', 520, 'suggested'],
  ['sarah', 300, 'contacts'],
  ['bub', 275, 'search'],
  ['maya', 690, 'contacts'],
  ['tom', 240, 'suggested'],
  ['pizza', 180, 'search'],
  ['karen', 355, 'contacts'],
  ['alex', 760, 'search'],
];

const friendships = FRIENDSHIP_ROWS.map(([key, days, source]) => ({
  userId: u(key),
  since: daysAgo(days),
  source,
}));

const friendRequests = [
  { id: 'req_nina', userId: u('nina'), direction: 'incoming', createdAt: hoursAgo(6) },
  { id: 'req_omar', userId: u('omar'), direction: 'incoming', createdAt: daysAgo(2) },
  { id: 'req_priya', userId: u('priya'), direction: 'outgoing', createdAt: daysAgo(5) },
];

/** Phone-book matches who are not friends yet — powers "add from your contacts". */
const contacts = [
  { userId: u('milo'), contactName: 'Milo (bass lessons)', phoneHint: '+1 ••• ••• 4417' },
  { userId: u('rosa'), contactName: 'Rosa Q.', phoneHint: '+1 ••• ••• 2082' },
  { userId: u('felix'), contactName: 'Felix K', phoneHint: '+1 ••• ••• 7731' },
  { userId: u('iris'), contactName: 'Iris (art class)', phoneHint: '+1 ••• ••• 5590' },
  { userId: u('gus'), contactName: 'Gus McK', phoneHint: '+1 ••• ••• 1264' },
  { userId: u('noor'), contactName: 'Noor B.', phoneHint: '+1 ••• ••• 8846' },
];

/* -------------------------------------------------------------- presence */
/** [userKey, status, videoKey|null, partyId|null, positionSec, minutesAgo] */
const PRESENCE_ROWS = [
  ['riley', 'online', null, null, 0, 1],
  ['melanie', 'watching', 'pickles', null, 214, 3],
  ['chicken', 'watching', 'minecraft', null, 640, 6],
  ['douglas', 'party', 'surfing', 'pty_tnt', 30, 2],
  ['bingox', 'paused', 'blockblast', null, 903, 22],
  ['sarah', 'watching', 'sigma', null, 61, 4],
  ['maya', 'watching', 'tntl', null, 1488, 9],
  ['pizza', 'watching', 'portapotty', null, 244, 11],
  ['bub', 'online', null, null, 0, 14],
  ['karen', 'online', null, null, 0, 27],
  ['tom', 'offline', null, null, 0, 320],
  ['alex', 'offline', null, null, 0, 880],
  ['bigtim', 'watching', 'mrbeans', null, 402, 5],
  ['nina', 'watching', 'ac_bookshop', null, 1920, 18],
  ['omar', 'offline', null, null, 0, 1440],
  ['priya', 'online', null, null, 0, 40],
];

const presence = {};
PRESENCE_ROWS.forEach(([key, status, videoKey, partyId, positionSec, mins]) => {
  presence[u(key)] = {
    userId: u(key),
    status,
    videoId: videoKey ? v(videoKey) : null,
    partyId,
    positionSec,
    updatedAt: minutesAgo(mins),
  };
});

/* ------------------------------------------------- friend recommendations */
const friendRecommendations = [
  { videoId: v('papermario'), friendIds: [u('chicken'), u('bingox'), u('melanie')] },
  { videoId: v('surfing'), friendIds: [u('douglas'), u('sarah'), u('bub'), u('maya')] },
  { videoId: v('sigma'), friendIds: [u('pizza')] },
  { videoId: v('ac_hamster'), friendIds: [u('karen'), u('maya')] },
  { videoId: v('ssd'), friendIds: [u('bigtim'), u('alex')] },
  { videoId: v('ml_lemonade'), friendIds: [u('bub'), u('tom'), u('karen')] },
  { videoId: v('tt_iceland'), friendIds: [u('melanie'), u('alex')] },
  { videoId: v('gf_tierlist'), friendIds: [u('bingox'), u('chicken'), u('douglas'), u('pizza')] },
];

/* ----------------------------------------------------------------- chats */
const chats = [
  { id: 'cht_bigtim', kind: 'direct', name: 'Big Tim', memberIds: [u('riley'), u('bigtim')], unreadCount: 0, updatedAt: hoursAgo(4) },
  { id: 'cht_melanie', kind: 'direct', name: 'Melanie', memberIds: [u('riley'), u('melanie')], unreadCount: 2, updatedAt: hoursAgo(2) },
  { id: 'cht_chicken', kind: 'direct', name: 'Chicken', memberIds: [u('riley'), u('chicken')], unreadCount: 0, updatedAt: hoursAgo(9) },
  { id: 'cht_bingox', kind: 'direct', name: 'BingoX', memberIds: [u('riley'), u('bingox')], unreadCount: 1, updatedAt: hoursAgo(20) },
  { id: 'cht_maya', kind: 'direct', name: 'Maya', memberIds: [u('riley'), u('maya')], unreadCount: 0, updatedAt: hoursAgo(30) },
  { id: 'cht_sarah', kind: 'direct', name: 'Sarah', memberIds: [u('riley'), u('sarah')], unreadCount: 3, updatedAt: hoursAgo(7) },
  {
    id: 'cht_party',
    kind: 'group',
    name: 'Party Planning',
    memberIds: [u('riley'), u('douglas'), u('sarah'), u('bub'), u('maya'), u('tom'), u('pizza'), u('karen'), u('alex')],
    unreadCount: 5,
    updatedAt: hoursAgo(5),
  },
  {
    id: 'cht_movie',
    kind: 'group',
    name: 'Movie Night Crew',
    // 29 of 30 seats taken, me included — the near-cap case the UI has to show.
    memberIds: users.slice(0, 29).map((x) => x.id),
    unreadCount: 12,
    updatedAt: hoursAgo(3),
  },
];

/* -------------------------------------------------------------- messages */
const messages = [];

/** Rows are [authorKey, text, videoKey?]. Timestamps step forward inside a
 *  conversation so chat order is never ambiguous. */
function convo(chatId, startHoursAgo, rows) {
  rows.forEach(([authorKey, text, videoKey], i) => {
    messages.push({
      id: `msg_${chatId.slice(4)}_${i + 1}`,
      chatId,
      authorId: u(authorKey),
      text,
      videoId: videoKey ? v(videoKey) : null,
      createdAt: new Date(REF - startHoursAgo * 3600000 + i * 205000).toISOString(),
    });
  });
}

// The exchange from the messages screenshot, reproduced exactly.
convo('cht_bigtim', 4.5, [
  ['bigtim', 'You have to see this'],
  ['bigtim', '', 'mrbeans'],
  ['riley', 'Haha!'],
  ['riley', 'We need to play this in our next watch party'],
  ['bigtim', 'Yeah.'],
  ['bigtim', 'I hope Funky Sock makes a new video soon...'],
  ['riley', "Me too. It's been like 2 and a half years."],
]);

convo('cht_melanie', 2.8, [
  ['melanie', 'did you finish the sourdough one yet'],
  ['riley', 'halfway. the bit about oven spring is genuinely useful'],
  ['melanie', 'told you'],
  ['melanie', 'I tried the 72 hour croissants over the weekend', 'bb_croissant'],
  ['riley', 'how did they turn out'],
  ['melanie', 'flat. very flat.'],
  ['riley', 'still further than I got'],
  ['melanie', 'are you free thursday? party for the surfing one'],
  ['riley', 'should be. what time'],
  ['melanie', '8ish'],
  ['riley', "I'll be there"],
  ['melanie', 'bring snacks'],
]);

convo('cht_chicken', 9.6, [
  ['chicken', 'new EnderPoncho hardcore run is up'],
  ['chicken', '', 'ep_hardcore'],
  ['riley', 'watching it now'],
  ['chicken', 'the chess computer one is better honestly'],
  ['riley', 'I keep meaning to build one of those'],
  ['chicken', 'you say that every year'],
  ['riley', 'and every year I mean it'],
  ['chicken', 'fair'],
  ['chicken', 'party later? bingox is in'],
  ['riley', 'count me in'],
]);

convo('cht_bingox', 20.5, [
  ['bingox', 'block blast is genuinely everywhere now'],
  ['bingox', '', 'blockblast'],
  ['riley', 'my mum sent me her score last week'],
  ['bingox', 'we are all doomed'],
  ['riley', 'did you see the tier list video'],
  ['bingox', 'twice'],
  ['riley', 'same'],
  ['bingox', 'the mascot rankings were wrong though'],
]);

convo('cht_maya', 30.4, [
  ['maya', 'are we still doing the movie night thing'],
  ['riley', 'yes, the group is basically full though'],
  ['maya', 'how full'],
  ['riley', '29 out of 30'],
  ['maya', 'so one seat left'],
  ['riley', 'one seat'],
  ['maya', "put tom in it, he's been asking"],
  ['riley', 'done'],
  ['maya', 'thank you'],
]);

convo('cht_sarah', 7.4, [
  ['sarah', 'douglas is hosting the marathon again'],
  ['riley', 'the surfing one?'],
  ['sarah', 'the surfing one'],
  ['riley', "I'm in"],
  ['sarah', "he's starting it 30 seconds in for some reason"],
  ['riley', 'of course he is'],
  ['sarah', 'camera on or off'],
  ['riley', 'off. always off.'],
  ['sarah', 'coward'],
]);

convo('cht_party', 6.2, [
  ['douglas', 'marathon tonight, 8pm'],
  ['pizza', 'what are we watching'],
  ['douglas', '', 'tntl'],
  ['bub', 'yes'],
  ['maya', "I've seen this one twice"],
  ['douglas', 'then you know it holds up'],
  ['tom', "I'll be ten minutes late"],
  ['karen', "we'll wait"],
  ['alex', 'we will not wait'],
  ['sarah', 'we will not wait'],
  ['tom', 'understood'],
  ['pizza', 'snacks?'],
  ['bub', 'snacks'],
  ['karen', "I'm bringing the good popcorn"],
  ['alex', 'define good'],
  ['karen', 'the kind with butter'],
  ['alex', 'acceptable'],
  ['douglas', 'see everyone at 8'],
]);

convo('cht_movie', 3.9, [
  ['riley', 'welcome to everyone who just joined'],
  ['melanie', 'how many of us are there now'],
  ['riley', '29'],
  ['chicken', 'one seat left'],
  ['bigtim', 'we should use it wisely'],
  ['nina', 'I nominate my flatmate'],
  ['omar', 'I nominate literally anyone else'],
  ['priya', 'rude'],
  ['jasper', 'what are we actually watching'],
  ['melanie', 'vote in the thread'],
  ['wren', 'there is no thread'],
  ['melanie', 'there is now'],
  ['dev', 'I vote for the fishing one', 'fishing'],
  ['lena', "that's thirty minutes of a man being quiet"],
  ['dev', 'yes'],
  ['hugo', "I'm with dev"],
]);

messages.sort((a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0));

// A chat's freshness is whatever its last message says it is.
chats.forEach((c) => {
  const last = messages.filter((m) => m.chatId === c.id).pop();
  if (last) c.updatedAt = last.createdAt;
});

/* --------------------------------------------------------------- parties */
/** [userKey, isHost, cameraOn, micOn, joinedMinutesAgo] */
const partyParticipants = (rows) =>
  rows.map(([key, isHost, cameraOn, micOn, mins]) => ({
    userId: u(key),
    isHost,
    cameraOn,
    micOn,
    joinedAt: minutesAgo(mins),
  }));

const parties = [
  {
    id: 'pty_tnt',
    name: 'Try Not To Laugh Marathon',
    hostId: u('douglas'),
    videoId: v('surfing'),
    participants: partyParticipants([
      ['douglas', true, true, true, 42],
      ['sarah', false, true, true, 40],
      ['bub', false, false, true, 38],
      ['maya', false, true, false, 36],
      ['tom', false, false, false, 31],
      ['pizza', false, true, true, 29],
      ['karen', false, false, true, 24],
      ['alex', false, true, false, 12],
    ]),
    participantLimit: 30,
    positionSec: 30,
    playing: true,
    startedAt: minutesAgo(42),
  },
  {
    id: 'pty_mine',
    name: "Minecraft, but I can't do ANYTHING",
    hostId: u('melanie'),
    videoId: v('minecraft'),
    participants: partyParticipants([
      ['melanie', true, false, true, 96],
      ['chicken', false, true, true, 94],
      ['bingox', false, false, true, 90],
      ['nina', false, false, false, 71],
    ]),
    participantLimit: 30,
    positionSec: 812,
    playing: true,
    startedAt: minutesAgo(96),
  },
  {
    id: 'pty_iceland',
    name: 'Iceland on 40 dollars a day',
    hostId: u('ada'),
    videoId: v('tt_iceland'),
    participants: partyParticipants([
      ['ada', true, true, true, 25],
      ['omar', false, false, true, 23],
      ['priya', false, true, true, 20],
      ['karen', false, false, false, 15],
    ]),
    participantLimit: 30,
    positionSec: 128,
    playing: false,
    startedAt: minutesAgo(25),
  },
];

const partyChat = {};
function partyConvo(partyId, startMinutesAgo, rows) {
  partyChat[partyId] = rows.map(([authorKey, text], i) => ({
    id: `msg_${partyId.slice(4)}_${i + 1}`,
    chatId: partyId,
    authorId: u(authorKey),
    text,
    videoId: null,
    createdAt: new Date(REF - startMinutesAgo * 60000 + i * 47000).toISOString(),
  }));
}

partyConvo('pty_tnt', 9, [
  ['pizza', 'WHAT is going on?!'],
  ['pizza', 'That was good😂'],
  ['maya', "That can't be real..."],
  ['alex', 'Woah'],
]);

partyConvo('pty_mine', 34, [
  ['chicken', 'day one and he already cannot open a door'],
  ['melanie', 'that is the whole premise'],
  ['bingox', 'the rules are getting worse'],
  ['nina', 'this is going to end badly'],
]);

partyConvo('pty_iceland', 12, [
  ['omar', 'forty dollars a day in Iceland is not real'],
  ['priya', 'the receipts are on screen'],
  ['karen', 'he is eating a lot of bread'],
]);

/* --------------------------------------------------------- club messages */
const clubMessages = [];
function clubConvo(clubId, startHoursAgo, rows) {
  rows.forEach(([authorKey, text, videoKey], i) => {
    clubMessages.push({
      id: `msg_${clubId.slice(4)}_${i + 1}`,
      chatId: clubId,
      authorId: u(authorKey),
      text,
      videoId: videoKey ? v(videoKey) : null,
      createdAt: new Date(REF - startHoursAgo * 3600000 + i * 300000).toISOString(),
    });
  });
}

clubConvo(cl('greasy'), 5.5, [
  ['nina', 'the bananza timeline video broke my brain'],
  ['omar', 'in a good way?'],
  ['nina', 'in the way where I now maintain a spreadsheet'],
  ['priya', 'post the spreadsheet'],
  ['nina', 'after I finish the third tab', 'bananza'],
  ['jasper', 'genuinely the nicest thing anyone has done with my footage'],
  ['chicken', 'the 1994 racing game lore video is still the best one'],
  ['bingox', 'nothing will top the arcade cabinet episode'],
  ['melanie', 'the cabinet one made me a bit emotional'],
  ['dev', 'be honest, how many times have you rewatched the tier list'],
  ['lena', 'four'],
  ['hugo', 'six'],
]);

clubConvo(cl('gooba'), 11.2, [
  ['wren', 'patch notes for the no-jump run are up'],
  ['chicken', 'the paper mario fix video is unreasonably good'],
  ['gus', 'the no-jumping run is the real achievement'],
  ['noor', '2210 seconds of pure suffering'],
  ['milo', 'I tried it. I lasted twenty minutes.'],
  ['theo', 'the prank kall bit still holds up'],
  ['iris', 'king k rool deserved better'],
]);

clubConvo(cl('pickle'), 26.4, [
  ['rosa', '40 gallon barrel update?'],
  ['dev', 'still fermenting'],
  ['rosa', 'it has been three months'],
  ['dev', 'good pickles take time'],
  ['felix', 'how are we ranking the supermarket ones'],
  ['cleo', 'by brine, obviously'],
]);

clubConvo(cl('ender'), 15.8, [
  ['gus', 'hardcore run day 84 was rough'],
  ['noor', 'day 84 nearly ended me and I was only watching'],
  ['theo', 'the chess computer is a genuine engineering feat'],
  ['milo', 'how long did that take to build'],
  ['gus', 'weeks, allegedly'],
  ['noor', 'worth every one of them'],
]);

clubConvo(cl('baker'), 33.1, [
  ['cleo', 'oven spring finally clicked for me'],
  ['melanie', 'same, the steam trick changed everything'],
  ['remy', 'my crust is still pale'],
  ['hugo', 'crank the heat for the first ten minutes'],
  ['remy', 'trying that tonight'],
]);

clubConvo(cl('terrence'), 47.6, [
  ['vik', 'lisbon in one day was ambitious'],
  ['ada', 'it was, and it nearly did not happen'],
  ['priya', 'the night train video convinced me to book one'],
  ['omar', 'which route'],
  ['vik', 'the one nobody books, obviously'],
]);

/* -------------------------------------------------------------- bounties */
/** [key, clubKey, title, description, authorKey, votes, status, fulfilledVideoKey|null, daysAgo] */
const BOUNTY_ROWS = [
  ['gf_day', 'greasy', 'I let viewers control my day', 'Let us control your day.', 'nina', 2400, 'active', null, 34],
  ['gf_food', 'greasy', 'Test viral food hacks', 'Find food hacks on social media and test them.', 'omar', 1200, 'active', null, 28],
  ['gf_imdb', 'greasy', 'Watch the worst rated movies on IMDB', 'Find the worst rated movies and react to them.', 'priya', 1100, 'active', null, 22],
  ['gf_odyssey', 'greasy', '100% Mario Odyssey without taking damage', 'No damage, no assists, full completion.', 'jasper', 980, 'active', null, 19],
  ['gf_tier2', 'greasy', 'Mascot tier list, part two', 'The first list was wrong and we both know it.', 'chicken', 870, 'active', null, 16],
  ['gf_manual', 'greasy', 'Play a game using only the printed manual', 'No tutorials, no wiki, just the manual in the box.', 'bingox', 740, 'active', null, 14],
  ['gf_cabinet', 'greasy', 'Find another unreleased arcade cabinet', 'One was not enough.', 'wren', 610, 'active', null, 11],
  ['gf_soundtrack', 'greasy', 'Rank every racing game soundtrack', 'Start at 1994 and work forward.', 'dev', 430, 'active', null, 8],
  ['gf_blast', 'greasy', 'Explain the Block Blast phenomenon', "Everyone's parents are playing it. Find out why.", 'lena', 520, 'completed', 'blockblast', 96],
  ['gb_nojump', 'gooba', 'Beat Paper Mario without jumping', 'No jumping. At all. The whole game.', 'melanie', 890, 'completed', 'gt_speedrun', 240],
  ['gb_krool', 'gooba', 'Bring back the prank calls', 'One more season of prank kalls.', 'hugo', 640, 'active', null, 26],
  ['gb_engine', 'gooba', "Rebuild the sequel's engine too", 'You did 2003. Now do 2005.', 'ada', 410, 'active', null, 18],
  ['gb_credits', 'gooba', 'Find the credits nobody has seen', 'There has to be more hidden in there.', 'milo', 260, 'active', null, 9],
  ['pp_barrel', 'pickle', 'Open the 40 gallon barrel on camera', 'We have waited long enough.', 'rosa', 1300, 'active', null, 44],
  ['pp_rank', 'pickle', 'Rank every supermarket pickle', 'All of them. No exceptions.', 'felix', 700, 'completed', 'pp_rank', 60],
  ['pp_kimchi', 'pickle', 'Kimchi, but for a whole street', 'Scale the studio apartment recipe up.', 'iris', 320, 'active', null, 12],
  ['ep_nocraft', 'ender', '100 days with no crafting table', 'Hardcore. No crafting table. No exceptions.', 'gus', 1150, 'completed', 'ep_hardcore', 260],
  ['ep_chess', 'ender', 'Teach the redstone computer to lose', 'Give it a difficulty setting.', 'noor', 590, 'active', null, 21],
  ['ep_seed', 'ender', 'Generate a rarer seed', 'Beat your own record on camera.', 'theo', 280, 'active', null, 7],
  ['bb_pale', 'baker', 'Fix my pale crust, on camera', 'Diagnose a viewer bake from photos alone.', 'cleo', 480, 'active', null, 15],
  ['bb_wedding', 'baker', 'Attempt the wedding cake again', 'It has been long enough.', 'remy', 330, 'active', null, 10],
  ['tt_train', 'terrence', 'Ride the night train end to end', 'The whole route, no stops skipped.', 'vik', 810, 'active', null, 30],
  ['tt_budget', 'terrence', 'Lisbon on 20 dollars', 'Half the budget, same one day.', 'karen', 450, 'active', null, 13],
];

const bounties = BOUNTY_ROWS.map(([key, clubKey, title, description, authorKey, votes, status, videoKey, days]) => ({
  id: `bty_${key}`,
  clubId: cl(clubKey),
  title,
  description,
  authorId: u(authorKey),
  votes,
  status,
  fulfilledVideoId: videoKey ? v(videoKey) : null,
  createdAt: daysAgo(days),
}));

/** What I have already upvoted — the board renders voted and unvoted rows. */
const bountyVotes = ['bty_gf_day', 'bty_gf_odyssey', 'bty_pp_barrel', 'bty_ep_chess', 'bty_gb_krool'];

/* ---------------------------------------------------------- achievements */
/** [id, system, name, description, emoji, tier, current, target, unlockedDaysAgo|null, isSecret] */
const ACHIEVEMENT_ROWS = [
  ['ach_v_watch100', 'viewer', 'Hundred Club', 'Watch 100 videos.', '📺', 'bronze', 100, 100, 410, false],
  ['ach_v_watch500', 'viewer', 'Regular Viewer', 'Watch 500 videos.', '🎞️', 'silver', 500, 500, 96, false],
  ['ach_v_watch1000', 'viewer', 'Thousand Yard Scroll', 'Watch 1,000 videos.', '🏆', 'gold', 742, 1000, null, false],
  ['ach_v_explorer', 'viewer', 'Explorer', 'Watch something in 10 different categories.', '🧭', 'bronze', 10, 10, 260, false],
  ['ach_v_completionist', 'viewer', 'Full Spectrum', 'Watch something in all 18 categories.', '🌈', 'gold', 14, 18, null, false],
  ['ach_v_party', 'viewer', 'Party Regular', 'Join 10 watch parties.', '🎉', 'silver', 7, 10, null, false],
  ['ach_v_marathon', 'viewer', 'Marathon Runner', 'Stay in one watch party for 4 hours.', '⏱️', 'gold', 3, 4, null, false],
  ['ach_v_allnighter', 'viewer', 'All Nighter', 'Still in a watch party at 4 AM.', '🌒', 'platinum', 0, 1, null, true],
  ['ach_v_friends', 'viewer', 'Good Company', 'Add 25 friends.', '🤝', 'silver', 12, 25, null, false],
  ['ach_v_social', 'viewer', 'Group Chat Founder', 'Start 5 group chats.', '💬', 'bronze', 2, 5, null, false],
  ['ach_v_reactor', 'viewer', 'Reactor', 'Leave 100 reactions on a timeline.', '💥', 'silver', 38, 100, null, false],
  ['ach_v_binge', 'viewer', 'One More', 'Watch 5 videos back to back.', '🍿', 'bronze', 5, 5, 62, false],
  ['ach_v_earlybird', 'viewer', 'Early Bird', 'Watch a video within 10 minutes of upload.', '🐦', 'bronze', 1, 1, 21, false],
  ['ach_v_curator', 'viewer', 'Curator', 'Build 5 playlists.', '🗂️', 'silver', 6, 5, 48, false],
  ['ach_v_club', 'viewer', 'Club Member', 'Join 5 channel clubs.', '🏛️', 'bronze', 4, 5, null, false],
  ['ach_v_bounty', 'viewer', 'Kingmaker', 'Vote on 50 bounties.', '👑', 'gold', 19, 50, null, false],
  ['ach_v_exclusive', 'viewer', 'Exclusive Access', 'Watch 25 YouTube 2 exclusives.', '💎', 'gold', 11, 25, null, false],
  ['ach_v_nightowl', 'viewer', 'Night Owl', 'Watch 50 videos after 2 AM.', '🦉', 'silver', 50, 50, 12, true],
  ['ach_c_first', 'creator', 'First Upload', 'Publish your first video.', '🎬', 'bronze', 1, 1, 900, false],
  ['ach_c_sub100', 'creator', 'First Hundred', 'Reach 100 subscribers.', '💯', 'bronze', 100, 100, 780, false],
  ['ach_c_sub1k', 'creator', 'Four Figures', 'Reach 1,000 subscribers.', '📈', 'silver', 1000, 1000, 520, false],
  ['ach_c_sub10k', 'creator', 'Ten Thousand', 'Reach 10,000 subscribers.', '🚀', 'gold', 4120, 10000, null, false],
  ['ach_c_sub100k', 'creator', 'Six Figures', 'Reach 100,000 subscribers.', '🏅', 'platinum', 4120, 100000, null, false],
  ['ach_c_views1k', 'creator', 'First Thousand Views', 'Reach 1,000 lifetime views.', '👀', 'bronze', 1000, 1000, 840, false],
  ['ach_c_views100k', 'creator', 'Hundred Thousand Views', 'Reach 100,000 lifetime views.', '📊', 'silver', 100000, 100000, 300, false],
  ['ach_c_views1m', 'creator', 'Million Views', 'Reach 1,000,000 lifetime views.', '🌍', 'gold', 268000, 1000000, null, false],
  ['ach_c_streak10', 'creator', 'Ten Week Streak', 'Upload every week for 10 weeks.', '🔥', 'silver', 10, 10, 190, false],
  ['ach_c_streak52', 'creator', 'A Full Year', 'Upload every week for 52 weeks.', '📅', 'platinum', 23, 52, null, false],
  ['ach_c_club', 'creator', 'Club Founder', 'Open a channel club.', '🏗️', 'silver', 0, 1, null, false],
  ['ach_c_bounty', 'creator', 'Bounty Hunter', 'Fulfil a bounty from your club.', '🎯', 'gold', 0, 3, null, false],
  ['ach_c_collab', 'creator', 'Collaborator', 'Publish a video with another creator.', '🤜', 'bronze', 1, 1, 410, false],
  ['ach_c_premiere', 'creator', 'Premiere Host', 'Host a premiere with 100 viewers.', '📣', 'gold', 34, 100, null, false],
];

const achievements = ACHIEVEMENT_ROWS.map(
  ([id, system, name, description, emoji, tier, current, target, unlockedDays, isSecret]) => ({
    id,
    system,
    name,
    description,
    emoji,
    tier,
    progress: Math.min(1, current / target),
    current,
    target,
    unlockedAt: unlockedDays == null ? null : daysAgo(unlockedDays),
    isSecret,
  })
);

/* ------------------------------------------------------------- playlists */
/** [id, ownerKey, name, isPublic, videoKeys, palette, caption] */
const PLAYLIST_ROWS = [
  ['pl_greasyfreak', 'riley', 'GreasyFreak Videos', true, ['nipples', 'blockblast', 'bananza', 'gf_lore', 'gf_patch', 'gf_tierlist', 'gf_ports', 'gf_arcade'], 0, 'GREASYFREAK'],
  ['pl_workout', 'riley', 'Workout', false, ['io_pullups', 'io_run', 'io_desk', 'sigma', 'dp_worst'], 5, 'WORKOUT'],
  ['pl_study', 'riley', 'Study Music', true, ['ac_rain', 'ac_typing', 'ac_bookshop', 'chickens', 'dp_orchestra'], 16, 'STUDY MUSIC'],
  ['pl_later', 'riley', 'Watch Later', false, ['hu_nas', 'nl_memory', 'st_desk', 'tt_iceland', 'sn_cables', 'vm_wagon'], 13, 'WATCH LATER'],
  ['pl_kitchen', 'riley', 'Kitchen Experiments', true, ['sourdough', 'bb_croissant', 'bb_ovens', 'pickles', 'pp_brine', 'pp_kimchi'], 18, 'KITCHEN'],
  ['pl_partystart', 'riley', 'Party Starters', true, ['surfing', 'tntl', 'funniest', 'portapotty', 'mt_elevator', 'fc_gym', 'fc_pets'], 9, 'PARTY STARTERS'],
  ['pl_melanie_bakes', 'melanie', 'Proof and Bake', true, ['sourdough', 'bb_croissant', 'bb_ovens', 'bb_cakefail'], 14, 'PROOF & BAKE'],
];

const playlists = PLAYLIST_ROWS.map(([id, ownerKey, name, isPublic, videoKeys, palette, caption]) => ({
  id,
  ownerId: u(ownerKey),
  name,
  thumb: art(palette, caption, 22),
  videoCount: videoKeys.length,
  isPublic,
  videoIds: videoKeys.map(v),
}));

users.forEach((usr) => {
  usr.publicPlaylistIds = playlists.filter((p) => p.ownerId === usr.id && p.isPublic).map((p) => p.id);
});

/* -------------------------------------------------------------- progress */
const pct = (key, fraction) => Math.round(videoByKey(key).durationSec * fraction);

/** The four "Continue watching" cards from the home screenshot, plus a tail. */
const progress = {
  [v('nipples')]: pct('nipples', 0.93),
  [v('threedollars')]: pct('threedollars', 0.21),
  [v('sourdough')]: pct('sourdough', 0.29),
  [v('spain')]: pct('spain', 0.54),
  [v('minecraft')]: pct('minecraft', 0.12),
  [v('gf_lore')]: pct('gf_lore', 0.66),
  [v('tt_iceland')]: pct('tt_iceland', 0.38),
  [v('ep_hardcore')]: pct('ep_hardcore', 0.07),
};

/* ------------------------------------------------------------- reactions */
/** [videoKey, authorKey, atSec, emoji, note, hoursAgo] */
const REACTION_ROWS = [
  // Funniest Surfing Fails 2026 — the timeline demo, spread across all 526s.
  ['surfing', 'pizza', 12, '😂', 'the opening clip is unbeatable', 8],
  ['surfing', 'maya', 41, '😮', 'how did he miss the rocks', 8],
  ['surfing', 'tom', 68, '😂', '', 7],
  ['surfing', 'bub', 97, '💀', 'that board is gone', 7],
  ['surfing', 'sarah', 133, '🌊', 'the wave itself is beautiful though', 6],
  ['surfing', 'alex', 168, '😂', '', 6],
  ['surfing', 'karen', 204, '🤣', 'the seagull. the seagull.', 5],
  ['surfing', 'douglas', 246, '😅', 'I felt that one', 5],
  ['surfing', 'melanie', 289, '👏', 'clean recovery, actually', 4],
  ['surfing', 'chicken', 331, '😂', '', 4],
  ['surfing', 'bigtim', 372, '😬', 'ouch', 3],
  ['surfing', 'bingox', 410, '🔥', 'best clip in the whole thing', 3],
  ['surfing', 'nina', 448, '😂', '', 2],
  ['surfing', 'omar', 489, '🏄', 'respect for getting back up', 1],
  // Elsewhere
  ['nipples', 'bingox', 62, '🤔', 'he is completely serious', 30],
  ['nipples', 'chicken', 340, '😂', '', 28],
  ['nipples', 'melanie', 705, '📚', 'the citation slide is a real citation', 26],
  ['nipples', 'douglas', 1090, '👏', 'stuck the landing', 20],
  ['minecraft', 'chicken', 88, '😂', 'day one and he cannot open a door', 14],
  ['minecraft', 'bingox', 604, '😱', '', 12],
  ['minecraft', 'nina', 1180, '🎯', 'the rule set is genuinely clever', 9],
  ['blockblast', 'bingox', 210, '📱', 'my mum plays this', 44],
  ['blockblast', 'pizza', 640, '😂', '', 40],
  ['blockblast', 'maya', 1320, '🤯', 'the download numbers are unreal', 36],
  ['sigma', 'pizza', 24, '😂', 'this should not go this hard', 60],
  ['sigma', 'karen', 121, '🔥', '', 58],
  ['pickles', 'melanie', 95, '🥒', 'the brine tank is enormous', 50],
  ['pickles', 'rosa', 402, '👀', 'I want that machine', 47],
  ['tntl', 'douglas', 180, '😂', 'first minute and I already lost', 33],
  ['tntl', 'sarah', 1240, '🤣', '', 31],
  ['tntl', 'bub', 2410, '🏁', 'made it to the end. barely.', 29],
  ['mrbeans', 'bigtim', 44, '😨', 'nope', 70],
  ['mrbeans', 'lena', 388, '🕯️', 'the audio at 6:28 is the real one', 66],
  ['mrbeans', 'nina', 690, '😂', '', 64],
  ['portapotty', 'tom', 152, '😂', 'the permit paperwork bit killed me', 52],
  ['portapotty', 'alex', 470, '🙈', '', 49],
  ['sourdough', 'melanie', 300, '🍞', 'oven spring finally makes sense', 27],
  ['sourdough', 'cleo', 880, '📝', 'writing the hydration down', 25],
  ['spain', 'ada', 220, '✈️', 'Seville deserved higher', 22],
  ['spain', 'vik', 640, '🚆', 'the train between two of these is superb', 21],
  ['bananza', 'nina', 512, '🧠', 'this is where the spreadsheet started', 18],
  ['bananza', 'omar', 1420, '📊', '', 17],
  ['ep_hardcore', 'gus', 1980, '😰', 'day 84', 40],
  ['ac_hamster', 'karen', 96, '🥹', 'the tiny plate', 15],
];

const reactions = REACTION_ROWS.map(([videoKey, authorKey, atSec, emoji, note, hrs], i) => ({
  id: `rct_${String(i + 1).padStart(3, '0')}`,
  videoId: v(videoKey),
  authorId: u(authorKey),
  atSec,
  emoji,
  note,
  createdAt: hoursAgo(hrs),
}));

/* --------------------------------------------------------- notifications */
const notifications = [
  { id: 'ntf_1', kind: 'party', text: 'DouglasDeluxe started a watch party: Try Not To Laugh Marathon', href: '#/party/pty_tnt', read: false, createdAt: minutesAgo(42) },
  { id: 'ntf_2', kind: 'reaction', text: 'Big Tim reacted to Funniest Surfing Fails 2026', href: '#/watch/vid_surfing', read: false, createdAt: hoursAgo(3) },
  { id: 'ntf_3', kind: 'friend', text: 'Nina sent you a friend request', href: '#/friends/requests', read: false, createdAt: hoursAgo(6) },
  { id: 'ntf_4', kind: 'club', text: 'A new bounty is trending in the GreasyFreak Club', href: '#/club/clb_greasy', read: false, createdAt: hoursAgo(11) },
  { id: 'ntf_5', kind: 'upload', text: 'GreasyFreak uploaded Decoding Bananza’s Timeline (it’s definitely canon)', href: '#/watch/vid_bananza', read: true, createdAt: hoursAgo(26) },
  { id: 'ntf_6', kind: 'achievement', text: 'Achievement unlocked: Curator', href: '#/achievements', read: true, createdAt: daysAgo(2) },
  { id: 'ntf_7', kind: 'friend', text: 'Melanie accepted your friend request', href: '#/friends', read: true, createdAt: daysAgo(3) },
  { id: 'ntf_8', kind: 'upload', text: 'Hardware Unboxed uploaded I tested the FASTEST SSDs', href: '#/watch/vid_ssd', read: true, createdAt: daysAgo(4) },
  { id: 'ntf_9', kind: 'club', text: 'Your bounty in Pickle Planet Club passed 1,000 votes', href: '#/club/clb_pickle', read: true, createdAt: daysAgo(6) },
  { id: 'ntf_10', kind: 'party', text: "Melanie's watch party is still running", href: '#/party/pty_mine', read: true, createdAt: daysAgo(8) },
];

/* ------------------------------------------------------- prefs & cosmetics */
const prefs = {
  backgroundId: 'bg_none',
  backgroundUrl: null,
  backgroundScrim: 0.55,
  theme: 'teal',
  defaultFilter: 'none',
  captionsOn: false,
  quality: 'auto',
  reduceMotion: false,
  shareWatchActivity: true,
};

const entitlements = { isVIP: false, vipSince: null, features: [] };

/** Offline build: gradients and repeating-gradient patterns only, never a URL. */
const backgrounds = [
  { id: 'bg_none', name: 'None', css: 'none', isVIP: false },
  {
    id: 'bg_deepfield',
    name: 'Deep Field',
    css: 'radial-gradient(1200px 620px at 18% -12%, #1B2A4A 0%, #0A0F1A 58%, #05070C 100%)',
    isVIP: false,
  },
  {
    id: 'bg_grid',
    name: 'Grid',
    css: 'repeating-linear-gradient(0deg, rgba(48,251,252,.055) 0 1px, transparent 1px 44px), repeating-linear-gradient(90deg, rgba(48,251,252,.055) 0 1px, transparent 1px 44px), linear-gradient(180deg, #0B1220 0%, #06090F 100%)',
    isVIP: false,
  },
  {
    id: 'bg_aurora',
    name: 'Aurora',
    css: 'linear-gradient(162deg, #04121A 0%, #0B2A33 44%, #101A2E 78%, #070B14 100%)',
    isVIP: false,
  },
  {
    id: 'bg_carbon',
    name: 'Carbon',
    css: 'repeating-linear-gradient(45deg, #0A0E16 0 3px, #0D131E 3px 6px)',
    isVIP: false,
  },
  {
    id: 'bg_dusk',
    name: 'Dusk',
    css: 'linear-gradient(200deg, #16121F 0%, #0F1626 46%, #060910 100%)',
    isVIP: false,
  },
  {
    id: 'bg_nebula',
    name: 'Nebula',
    css: 'radial-gradient(900px 520px at 78% 8%, rgba(120,0,190,.34) 0%, transparent 62%), radial-gradient(800px 460px at 12% 84%, rgba(0,180,219,.26) 0%, transparent 60%), linear-gradient(180deg, #0A0A14 0%, #05060C 100%)',
    isVIP: true,
  },
  {
    id: 'bg_circuit',
    name: 'Circuit',
    css: 'repeating-linear-gradient(135deg, rgba(48,251,252,.06) 0 2px, transparent 2px 22px), repeating-linear-gradient(45deg, rgba(196,0,223,.05) 0 2px, transparent 2px 30px), linear-gradient(160deg, #080D16 0%, #0C1320 100%)',
    isVIP: true,
  },
  {
    id: 'bg_ember',
    name: 'Ember',
    css: 'radial-gradient(760px 420px at 84% 92%, rgba(255,120,40,.22) 0%, transparent 62%), linear-gradient(180deg, #120C0A 0%, #07060A 100%)',
    isVIP: true,
  },
  {
    id: 'bg_signal',
    name: 'Signal',
    css: 'repeating-linear-gradient(0deg, rgba(255,255,255,.035) 0 1px, transparent 1px 5px), radial-gradient(1000px 560px at 50% 0%, rgba(48,251,252,.16) 0%, transparent 64%), linear-gradient(180deg, #060A12 0%, #04060B 100%)',
    isVIP: true,
  },
];

/** `className` values are the filter classes that exist in components.css. */
const filters = [
  { id: 'none', name: 'None', className: 'f-none', isVIP: false },
  { id: 'mono', name: 'Mono', className: 'f-mono', isVIP: false },
  { id: 'negative', name: 'Negative', className: 'f-negative', isVIP: false },
  { id: 'sepia', name: 'Sepia', className: 'f-sepia', isVIP: false },
  { id: 'vivid', name: 'Vivid', className: 'f-vivid', isVIP: false },
  { id: 'noir', name: 'Noir', className: 'f-noir', isVIP: false },
  { id: 'dream', name: 'Dream', className: 'f-dream', isVIP: true },
  { id: 'thermal', name: 'Thermal', className: 'f-thermal', isVIP: true },
  { id: 'teal', name: 'Teal Shift', className: 'f-teal', isVIP: true },
  { id: 'vhs', name: 'VHS', className: 'f-vhs', isVIP: true },
];

/* -------------------------------------------------------------- the seed */
export const fixtures = {
  meId: u('riley'),
  categories,
  users,
  channels,
  videos,
  friendRecommendations,
  friendships,
  friendRequests,
  contacts,
  presence,
  chats,
  messages,
  parties,
  partyChat,
  partyLocalSettings: {},
  clubs,
  clubMessages,
  bounties,
  bountyVotes,
  achievements,
  playlists,
  reactions,
  notifications,
  progress,
  prefs,
  entitlements,
  backgrounds,
  filters,
};

/** Every id this fixture set owns. `local/db.js` uses it to remove demo
 *  content again without touching anything the user created. */
export function fixtureIds() {
  const collect = (arr) => (arr || []).map((x) => x.id).filter(Boolean);
  return {
    users: collect(fixtures.users),
    channels: collect(fixtures.channels),
    videos: collect(fixtures.videos),
    chats: collect(fixtures.chats),
    messages: collect(fixtures.messages),
    parties: collect(fixtures.parties),
    clubs: collect(fixtures.clubs),
    clubMessages: collect(fixtures.clubMessages),
    bounties: collect(fixtures.bounties),
    playlists: collect(fixtures.playlists),
    reactions: collect(fixtures.reactions),
    notifications: collect(fixtures.notifications),
    friendUserIds: (fixtures.friendships || []).map((f) => f.userId),
  };
}
