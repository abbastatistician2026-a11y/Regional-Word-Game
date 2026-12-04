// Picture (emoji) for a word's English meaning, used by Memory Match. Only emoji from
// Unicode 12 or earlier (2019), so they display on nearly all Android phones in use.
const E = {
  // animals, birds, insects
  dog: '🐕', cat: '🐈', cow: '🐄', cattle: '🐄', buffalo: '🐃', goat: '🐐', sheep: '🐑', lamb: '🐑', horse: '🐎', elephant: '🐘',
  lion: '🦁', tiger: '🐅', bear: '🐻', monkey: '🐒', deer: '🦌', rabbit: '🐇', hare: '🐇', camel: '🐫', fox: '🦊', wolf: '🐺',
  tortoise: '🐢', turtle: '🐢', crocodile: '🐊', frog: '🐸', snake: '🐍', rat: '🐀', mouse: '🐁', squirrel: '🐿️', fish: '🐟',
  crab: '🦀', ox: '🐂', bull: '🐂', bat: '🦇', giraffe: '🦒', zebra: '🦓', leopard: '🐆', cheetah: '🐆', animal: '🐾', calf: '🐄',
  parrot: '🦜', peacock: '🦚', pigeon: '🕊️', dove: '🕊️', hen: '🐔', rooster: '🐓', duck: '🦆', eagle: '🦅', owl: '🦉', swan: '🦢',
  bird: '🐦', sparrow: '🐦', 'small bird': '🐦', ant: '🐜', bee: '🐝', honeybee: '🐝', butterfly: '🦋', spider: '🕷️', scorpion: '🦂',
  mosquito: '🦟', bug: '🐛', insect: '🐛', worm: '🐛', beetle: '🐞', cricket: '🦗', grasshopper: '🦗', locust: '🦗',
  // body
  eye: '👁️', nose: '👃', ear: '👂', mouth: '👄', lip: '👄', tooth: '🦷', hand: '✋', foot: '🦶', leg: '🦵', heart: '❤️',
  tongue: '👅', bone: '🦴', arm: '💪', finger: '☝️', thumb: '👍', face: '🙂', hair: '💇', blood: '🩸',
  // food
  'cooked rice': '🍚', rice: '🍚', 'rice grain': '🌾', milk: '🥛', bread: '🍞', tea: '🍵', coffee: '☕', egg: '🥚',
  honey: '🍯', salt: '🧂', water: '💧', sweets: '🍬', butter: '🧈', cheese: '🧀', meat: '🍖', soup: '🍲', cake: '🍰', pie: '🥧',
  curry: '🍛', jam: '🍓', sugar: '🍬', biscuit: '🍪', noodle: '🍜', samosa: '🥟', food: '🍽️', sauce: '🥫', 
  // fruit and vegetables
  mango: '🥭', banana: '🍌', apple: '🍎', grapes: '🍇', grape: '🍇', orange: '🍊', coconut: '🥥', tomato: '🍅', potato: '🥔',
  onion: '🧅', garlic: '🧄', carrot: '🥕', cucumber: '🥒', lemon: '🍋', lime: '🍋', pumpkin: '🎃', brinjal: '🍆', chilli: '🌶️',
  melon: '🍈', watermelon: '🍉', peach: '🍑', pear: '🍐', berry: '🍓', fruit: '🍎', vegetable: '🥦', corn: '🌽', 
  // nature
  tree: '🌳', flower: '🌸', leaf: '🍃', forest: '🌲', mountain: '⛰️', hill: '⛰️', river: '🏞️', sea: '🌊', ocean: '🌊', rain: '🌧️',
  wind: '🌬️', cloud: '☁️', sun: '☀️', moon: '🌙', star: '⭐', fire: '🔥', island: '🏝️', snow: '❄️', ice: '🧊', lightning: '⚡',
  thunder: '⛈️', rainbow: '🌈', rose: '🌹', earth: '🌍', desert: '🏜️', beach: '🏖️', storm: '⛈️', plant: '🌱', grass: '🌿',
sky: '🌌', sand: '🏖️', 
  // time
  morning: '🌅', evening: '🌆', night: '🌃', clock: '🕰️', watch: '⌚', hour: '⏰', minute: '⏱️', summer: '☀️', winter: '❄️',
  spring: '🌷', autumn: '🍂', season: '🍂', today: '📅', time: '⏳', day: '🌞', dawn: '🌄',
  // colours
  red: '🟥', green: '🟩', blue: '🟦', yellow: '🟨', black: '⬛', white: '⬜', purple: '🟪', brown: '🟫', colour: '🎨', pink: '🌸',
  // home
  house: '🏠', home: '🏠', door: '🚪', chair: '🪑', bed: '🛏️', lamp: '💡', 'oil lamp': '🪔', knife: '🔪', key: '🔑', lock: '🔒',
  umbrella: '☂️', broom: '🧹', soap: '🧼', spoon: '🥄', plate: '🍽️', bowl: '🥣', cup: '☕', mug: '☕', glass: '🥛', 
  pot: '🍯', 'water pot': '🏺', vessel: '🍲', box: '📦', sofa: '🛋️', kitchen: '🍳', pan: '🍳',
  // clothing
  shirt: '👕', dress: '👗', saree: '🥻', cap: '🧢', hat: '👒', shoe: '👟', sandal: '👡', ring: '💍', sock: '🧦', bag: '👜',
  purse: '👛', glove: '🧤', scarf: '🧣', spectacles: '👓', tie: '👔', jeans: '👖', coat: '🧥', boots: '👢', cloth: '🧵', kurta: '👕',
  button: '🔘', pocket: '👖', 
  // places
  school: '🏫', hospital: '🏥', temple: '🛕', mosque: '🕌', church: '⛪', bank: '🏦', shop: '🏪', market: '🛒', park: '🏞️',
  city: '🏙️', village: '🏘️', town: '🏘️', road: '🛣️', bridge: '🌉', office: '🏢', station: '🚉', fort: '🏰', palace: '🏰',
  hotel: '🏨', field: '🌾', 'paddy field': '🌾', garden: '🌷', country: '🗺️', zoo: '🦁', library: '📚', farm: '🚜', port: '⚓',
  // transport
  bus: '🚌', car: '🚗', train: '🚆', railway: '🚆', boat: '⛵', ship: '🚢', aeroplane: '✈️', plane: '✈️', bicycle: '🚲', bike: '🚲',
  truck: '🚚', lorry: '🚛', taxi: '🚕', cab: '🚕', tram: '🚋', 'auto rickshaw': '🛺', rickshaw: '🛺', scooter: '🛵', rocket: '🚀',
  van: '🚐', cart: '🛒', 'horse cart': '🐎',
  // feelings
  love: '❤️', happiness: '😊', happy: '😊', anger: '😠', fear: '😨', laughter: '😂', laugh: '😂', dream: '💭', sorrow: '😢',
  peace: '☮️', thanks: '🙏', 'thank you': '🙏', smile: '🙂', joy: '😄', hope: '🌟', courage: '🦁', calm: '😌', sorry: '😔', kind: '🤗',
  // school and work
  book: '📖', pen: '🖊️', pencil: '✏️', paper: '📄', 'letter (mail)': '✉️', song: '🎵', picture: '🖼️', money: '💰', question: '❓',
  answer: '💬', story: '📚', exam: '📝', newspaper: '📰', map: '🗺️', ruler: '📏', music: '🎶', work: '💼', notebook: '📓',
  'school bag': '🎒', ink: '🖋️', note: '🗒️', test: '📝', job: '💼', class: '🏫', chalk: '🖍️', knowledge: '🧠', language: '🗣️',
  // play and festivals
  ball: '⚽', kite: '🪁', toy: '🧸', game: '🎮', gift: '🎁', hockey: '🏑', chess: '♟️', party: '🎉',
  dance: '💃', wedding: '💒', festival: '🎊', firecracker: '🧨', deepavali: '🪔', diwali: '🪔', puzzle: '🧩', holiday: '🏖️',
  feast: '🍱', play: '🎈', swing: '🎠', fair: '🎡', 'village fair': '🎡', doll: '🎎', cinema: '🎬', eid: '🌙', holi: '🎨', rangoli: '🌸',
  // people and family
  mother: '👩', mum: '👩', mom: '👩', father: '👨', dad: '👨', baby: '👶', child: '🧒', boy: '👦', girl: '👧', grandmother: '👵',
  grandfather: '👴', king: '🤴', queen: '👸', doctor: '🧑‍⚕️', farmer: '🧑‍🌾', teacher: '🧑‍🏫', soldier: '💂', thief: '🦹', friend: '🤝',
  bride: '👰', groom: '🤵', student: '🧑‍🎓', chef: '🧑‍🍳', nurse: '🧑‍⚕️', pilot: '🧑‍✈️', singer: '🧑‍🎤', painter: '🧑‍🎨',
  family: '👪', husband: '🤵', wife: '👰', son: '👦', daughter: '👧',
};

// Same English meaning, different picture depending on the category (or no picture).
const BY_CATEGORY = {
  'play:cricket': '🏏', 'colors:orange': '🟧', 'birds:kite (bird)': null, 'birds:kite': null, 'nature:gold': null,
};

/** The English meaning of an entry, in lower case (English words are their own meaning). */
const meaningOf = (entry) => ((entry.glossEn !== undefined ? entry.glossEn : entry.gloss) || entry.word).toLowerCase().trim();

/** Emoji for an entry (by its English meaning, or the English word itself), or null. */
export function emojiFor(entry) {
  // glossEn: the English meaning (gloss may be in the player's own language).
  const raw = meaningOf(entry);
  const special = `${entry.cat}:${raw}`;
  if (special in BY_CATEGORY) return BY_CATEGORY[special];
  if (E[raw]) return E[raw];
  // A note in brackets may change the meaning ("kite (bird)" is not a paper kite): only drop
  // notes that do not, such as "(f)" for a woman friend.
  const note = (raw.match(/\((.*?)\)/) || [])[1];
  if (note && !['f', 'm'].includes(note)) return null;
  return E[raw.replace(/\s*\(.*?\)\s*/g, ' ').trim()] || null;
}

// Pictures that do not show their word clearly, or that really show another word
// (courage 🦁 looks like "lion"). They are never used where a player must match a picture.
export const UNCLEAR = new Set([
  'courage', 'zoo', 'hope', 'kind', 'play', 'pot', 'pink', 'holi', 'eid', 'rangoli', 'pocket', 'swing',
  'insect', 'bug', 'calf', 'cattle', 'animal', 'port', 'farm', 'field', 'paddy field', 'rice grain', 'soldier',
  'thief', 'fair', 'village fair', 'day', 'today', 'time', 'hour', 'minute', 'morning', 'evening', 'dawn',
  'season', 'autumn', 'spring', 'winter', 'summer', 'colour', 'love', 'happiness', 'happy', 'joy', 'smile',
  'calm', 'sorry', 'sorrow', 'knowledge', 'language', 'answer', 'work', 'job', 'story', 'library', 'dream',
  'thanks', 'thank you', 'note', 'test', 'exam', 'festival', 'party', 'feast', 'face', 'food', 'vessel',
  'kitchen', 'cart', 'horse cart', 'park', 'country', 'town', 'home', 'fruit', 'vegetable', 'sugar', 'glass',
  'cup', 'mug', 'deepavali', 'diwali', 'jam', 'sauce', 'lime', 'lip', 'nurse', 'husband', 'wife', 'cricket',
  'holiday', 'sand', 'sky', 'ink', 'chalk', 'kurta', 'cloth', 'button', 'railway', 'class', 'garden', 'samosa',
]);

// Pictures that look alike: a level never uses two from the same group.
const LOOKALIKE = [
  ['🐄', '🐂', '🐃'], ['🐁', '🐀'], ['🐔', '🐓'], ['🐦', '🕊️'], ['🌳', '🌲'], ['🌿', '🌱'], ['🕰️', '⌚'],
  ['👜', '👛'], ['👗', '🥻'], ['👒', '🧢'], ['👟', '👢', '👡'], ['🚗', '🚕', '🚐'], ['🚚', '🚛'], ['⛵', '🚢'],
  ['🍋', '🍈'], ['🍎', '🍐'], ['☕', '🍵'], ['🥛', '💧'], ['🍲', '🥣'], ['👩', '👵'], ['👨', '👴'],
  ['👦', '🧒', '👶'], ['👧', '🧒'], ['🌊', '🏞️'], ['⭐', '🌟'], ['❄️', '🧊'], ['🎵', '🎶'],
  ['📖', '📓', '📰', '📄'], ['🖊️', '✏️'], ['🤵', '👰'], ['🐆', '🐅'], ['🏘️', '🏙️'], ['⛈️', '🌧️'],
];
const groupOf = new Map(LOOKALIKE.flatMap((g, i) => g.map((p) => [p, i])));
/** A key shared by pictures that look alike (the picture itself if it has no look-alikes). */
export const lookKey = (pic) => (groupOf.has(pic) ? `group${groupOf.get(pic)}` : pic);

/** Picture for games where the player must recognise it, or null if it would be unclear. */
export function pictureFor(entry) {
  const raw = meaningOf(entry);
  if (UNCLEAR.has(raw) || UNCLEAR.has(raw.replace(/\s*\(.*?\)\s*/g, ' ').trim())) return null;
  return emojiFor(entry);
}
