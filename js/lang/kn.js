// Kannada. DRAFT word list: every word must be checked by a fluent reader before launch.
// Format: "word|english gloss". Length is counted in aksharas (ಪು ಸ್ತ ಕ = 3).
export default {
  id: 'kn',
  name: 'Kannada',
  nativeName: 'ಕನ್ನಡ',
  title: 'ಪದ ಆಟ',
  dir: 'ltr',
  unitName: 'akshara',
  useNear: true,
  speech: 'kn-IN',
  roman: {
    inherent: 'a',
    anusvara: { labial: 'm', other: 'n', soft: 'm', end: 'm' },
    vowels: { 'ಅ': 'a', 'ಆ': 'aa', 'ಇ': 'i', 'ಈ': 'ee', 'ಉ': 'u', 'ಊ': 'oo', 'ಋ': 'ru', 'ಎ': 'e', 'ಏ': 'ē', 'ಐ': 'ai', 'ಒ': 'o', 'ಓ': 'ō', 'ಔ': 'au' },
    consonants: {
      'ಕ': 'k', 'ಖ': 'kh', 'ಗ': 'g', 'ಘ': 'gh', 'ಙ': 'ng', 'ಚ': 'ch', 'ಛ': 'chh', 'ಜ': 'j', 'ಝ': 'jh', 'ಞ': 'ny',
      'ಟ': 't', 'ಠ': 'th', 'ಡ': 'd', 'ಢ': 'dh', 'ಣ': 'n', 'ತ': 't', 'ಥ': 'th', 'ದ': 'd', 'ಧ': 'dh', 'ನ': 'n',
      'ಪ': 'p', 'ಫ': 'ph', 'ಬ': 'b', 'ಭ': 'bh', 'ಮ': 'm', 'ಯ': 'y', 'ರ': 'r', 'ಲ': 'l', 'ವ': 'v',
      'ಶ': 'sh', 'ಷ': 'sh', 'ಸ': 's', 'ಹ': 'h', 'ಳ': 'l',
    },
    signs: { 'ಾ': 'aa', 'ಿ': 'i', 'ೀ': 'ee', 'ು': 'u', 'ೂ': 'oo', 'ೃ': 'ru', 'ೄ': 'roo', 'ೆ': 'e', 'ೇ': 'ē', 'ೈ': 'ai', 'ೊ': 'o', 'ೋ': 'ō', 'ೌ': 'au', 'ೕ': '', 'ೖ': '' },
    modifiers: { 'ಃ': 'h' },
  },
  font: '"Noto Sans Kannada", "Tunga", "Kedage", sans-serif',
  script: {
    mode: 'akshara',
    conjuncts: true,
    vowels: 'ಅಆಇಈಉಊಋಎಏಐಒಓಔ',
    consonants: 'ಕಖಗಘಙಚಛಜಝಞಟಠಡಢಣತಥದಧನಪಫಬಭಮಯರಲವಶಷಸಹಳ',
    signs: 'ಾಿೀುೂೃೄೆೇೈೊೋೌೕೖ',
    modifiers: 'ಂಃ',
    virama: '್',
  },
  keyboard: {
    top: [
      ['ಾ', 'ಿ', 'ೀ', 'ು', 'ೂ', 'ೃ', 'ೆ', 'ೇ'],
      ['ೈ', 'ೊ', 'ೋ', 'ೌ', 'ಂ', 'ಃ', '್'],
    ],
    main: [
      ['ಕ', 'ಖ', 'ಗ', 'ಘ', 'ಙ', 'ಚ', 'ಛ', 'ಜ', 'ಝ', 'ಞ'],
      ['ಟ', 'ಠ', 'ಡ', 'ಢ', 'ಣ', 'ತ', 'ಥ', 'ದ', 'ಧ', 'ನ'],
      ['ಪ', 'ಫ', 'ಬ', 'ಭ', 'ಮ', 'ಯ', 'ರ', 'ಲ', 'ವ', 'ಳ'],
      ['ALT', 'ಶ', 'ಷ', 'ಸ', 'ಹ', 'BACK', 'ENTER'],
    ],
    alt: [
      ['ಅ', 'ಆ', 'ಇ', 'ಈ', 'ಉ', 'ಊ', 'ಋ'],
      ['ಎ', 'ಏ', 'ಐ', 'ಒ', 'ಓ', 'ಔ'],
      ['ALT', 'BACK', 'ENTER'],
    ],
    altLabel: 'ಅ ಆ',
    mainLabel: 'ಕ ಖ',
  },
  // Level ranges: which word lengths (in aksharas) and how many tries.
  tiers: [
    { from: 1, lengths: [2], tries: 7 },
    { from: 11, lengths: [2, 3], tries: 7 },
    { from: 31, lengths: [3], tries: 6 },
    { from: 61, lengths: [3, 4], tries: 6 },
  ],
  dailyLengths: [3],
  example: { correct: 'ಮ', near: 'ಕಾ', present: 'ರು', absent: 'ಲ' },
  categories: {
    animals: {
      label: 'ಪ್ರಾಣಿ', en: 'Animal',
      words: ['ಆನೆ|elephant', 'ಹಸು|cow', 'ಬೆಕ್ಕು|cat', 'ನಾಯಿ|dog', 'ಹುಲಿ|tiger', 'ಸಿಂಹ|lion', 'ಕರಡಿ|bear', 'ಮಂಗ|monkey', 'ಜಿಂಕೆ|deer', 'ಮೊಲ|rabbit', 'ಒಂಟೆ|camel', 'ಕತ್ತೆ|donkey', 'ಎಮ್ಮೆ|buffalo', 'ಕುದುರೆ|horse', 'ಇಲಿ|rat', 'ಹಾವು|snake', 'ಕುರಿ|sheep', 'ಮೇಕೆ|goat', 'ನರಿ|fox', 'ತೋಳ|wolf', 'ಆಮೆ|tortoise', 'ಮೊಸಳೆ|crocodile', 'ಕಪ್ಪೆ|frog', 'ಅಳಿಲು|squirrel', 'ಚಿರತೆ|leopard', 'ಎತ್ತು|ox', 'ಮೀನು|fish', 'ಬಾವಲಿ|bat', 'ಏಡಿ|crab'],
    },
    birds: {
      label: 'ಹಕ್ಕಿ', en: 'Bird',
      words: ['ಕಾಗೆ|crow', 'ಗಿಳಿ|parrot', 'ನವಿಲು|peacock', 'ಕೋಳಿ|hen', 'ಗುಬ್ಬಿ|sparrow', 'ಹದ್ದು|eagle', 'ಗೂಬೆ|owl', 'ಪಾರಿವಾಳ|pigeon', 'ಕೋಗಿಲೆ|cuckoo', 'ಬಾತುಕೋಳಿ|duck', 'ಕೊಕ್ಕರೆ|crane', 'ಹಂಸ|swan', 'ಹಕ್ಕಿ|bird'],
    },
    insects: {
      label: 'ಕೀಟ', en: 'Insect',
      words: ['ಇರುವೆ|ant', 'ಸೊಳ್ಳೆ|mosquito', 'ಚಿಟ್ಟೆ|butterfly', 'ನೊಣ|housefly', 'ಜೇಡ|spider', 'ಚೇಳು|scorpion', 'ಜಿರಳೆ|cockroach', 'ಮಿಡತೆ|grasshopper', 'ಹುಳು|worm'],
    },
    family: {
      label: 'ಕುಟುಂಬ', en: 'Family',
      words: ['ಅಮ್ಮ|mother', 'ಅಪ್ಪ|father', 'ಅಜ್ಜಿ|grandmother', 'ಅಜ್ಜ|grandfather', 'ಅಕ್ಕ|elder sister', 'ಅಣ್ಣ|elder brother', 'ತಮ್ಮ|younger brother', 'ತಂಗಿ|younger sister', 'ಮಗು|baby', 'ಮಗಳು|daughter', 'ಮಗ|son', 'ಗಂಡ|husband', 'ಹೆಂಡತಿ|wife', 'ಮಾವ|uncle', 'ಅತ್ತೆ|aunt', 'ಸೊಸೆ|daughter-in-law', 'ಅಳಿಯ|son-in-law', 'ಮೊಮ್ಮಗ|grandson'],
    },
    people: {
      label: 'ಜನರು', en: 'People',
      words: ['ಹುಡುಗ|boy', 'ಹುಡುಗಿ|girl', 'ಗೆಳೆಯ|friend', 'ಸ್ನೇಹಿತ|friend', 'ಗುರು|teacher', 'ಶಿಕ್ಷಕ|teacher', 'ವೈದ್ಯ|doctor', 'ರೈತ|farmer', 'ರಾಜ|king', 'ರಾಣಿ|queen', 'ಅತಿಥಿ|guest', 'ಸೈನಿಕ|soldier', 'ಕಳ್ಳ|thief', 'ಮಂತ್ರಿ|minister', 'ವಿದ್ಯಾರ್ಥಿ|student'],
    },
    body: {
      label: 'ದೇಹ', en: 'Body',
      words: ['ತಲೆ|head', 'ಕಣ್ಣು|eye', 'ಮೂಗು|nose', 'ಕಿವಿ|ear', 'ಬಾಯಿ|mouth', 'ಹಲ್ಲು|tooth', 'ನಾಲಿಗೆ|tongue', 'ಕೂದಲು|hair', 'ಮುಖ|face', 'ಕುತ್ತಿಗೆ|neck', 'ಹೊಟ್ಟೆ|stomach', 'ಬೆರಳು|finger', 'ಉಗುರು|nail', 'ರಕ್ತ|blood', 'ಕಾಲು|leg', 'ಹೃದಯ|heart', 'ಭುಜ|shoulder', 'ಮೊಣಕಾಲು|knee', 'ತುಟಿ|lip', 'ಹುಬ್ಬು|eyebrow', 'ಎದೆ|chest', 'ಬೆನ್ನು|back', 'ಮೂಳೆ|bone', 'ಚರ್ಮ|skin'],
    },
    food: {
      label: 'ಆಹಾರ', en: 'Food',
      words: ['ಅನ್ನ|cooked rice', 'ರೊಟ್ಟಿ|flatbread', 'ಸಾರು|rasam', 'ಮೊಸರು|curd', 'ಬೆಣ್ಣೆ|butter', 'ತುಪ್ಪ|ghee', 'ಉಪ್ಪು|salt', 'ಸಕ್ಕರೆ|sugar', 'ಬೆಲ್ಲ|jaggery', 'ಎಣ್ಣೆ|oil', 'ಹಾಲು|milk', 'ನೀರು|water', 'ಇಡ್ಲಿ|idli', 'ದೋಸೆ|dosa', 'ಉಪ್ಪಿಟ್ಟು|upma', 'ಪಾಯಸ|payasa', 'ಹೋಳಿಗೆ|holige', 'ಲಡ್ಡು|laddu', 'ಚಪಾತಿ|chapati', 'ಪಲ್ಯ|vegetable dish', 'ಹಪ್ಪಳ|papad', 'ಮಜ್ಜಿಗೆ|buttermilk', 'ಜೇನು|honey', 'ಅಕ್ಕಿ|rice grain', 'ಗೋಧಿ|wheat', 'ರಾಗಿ|ragi', 'ಜೋಳ|jowar', 'ಬೇಳೆ|lentils', 'ಕಡಲೆ|chickpea', 'ತಿಂಡಿ|snack', 'ಊಟ|meal', 'ಮುದ್ದೆ|ragi ball', 'ಕಾಫಿ|coffee', 'ಚಹಾ|tea'],
    },
    produce: {
      label: 'ಹಣ್ಣು ತರಕಾರಿ', en: 'Fruit or vegetable',
      words: ['ಮಾವು|mango', 'ಬಾಳೆ|banana', 'ಸೇಬು|apple', 'ದ್ರಾಕ್ಷಿ|grapes', 'ಕಿತ್ತಳೆ|orange', 'ಪಪ್ಪಾಯಿ|papaya', 'ಹಲಸು|jackfruit', 'ನಿಂಬೆ|lemon', 'ಸೀಬೆ|guava', 'ದಾಳಿಂಬೆ|pomegranate', 'ಕಲ್ಲಂಗಡಿ|watermelon', 'ತೆಂಗು|coconut', 'ಈರುಳ್ಳಿ|onion', 'ಬದನೆ|brinjal', 'ಟೊಮೆಟೊ|tomato', 'ಆಲೂಗಡ್ಡೆ|potato', 'ಮೆಣಸು|pepper', 'ಶುಂಠಿ|ginger', 'ಬೆಳ್ಳುಳ್ಳಿ|garlic', 'ಕೊತ್ತಂಬರಿ|coriander', 'ಸೌತೆ|cucumber', 'ಗಜ್ಜರಿ|carrot', 'ಹುಣಸೆ|tamarind', 'ಕುಂಬಳ|pumpkin', 'ಬೆಂಡೆ|okra', 'ಅವರೆ|field bean', 'ಹಾಗಲ|bitter gourd', 'ಮೂಲಂಗಿ|radish', 'ಹಣ್ಣು|fruit'],
    },
    nature: {
      label: 'ಪ್ರಕೃತಿ', en: 'Nature',
      words: ['ಮರ|tree', 'ಹೂವು|flower', 'ಎಲೆ|leaf', 'ಬೇರು|root', 'ಕಾಡು|forest', 'ಬೆಟ್ಟ|hill', 'ನದಿ|river', 'ಕೆರೆ|lake', 'ಮಳೆ|rain', 'ಗಾಳಿ|wind', 'ಬಿಸಿಲು|sunshine', 'ಚಳಿ|cold', 'ಮೋಡ|cloud', 'ಸೂರ್ಯ|sun', 'ಚಂದ್ರ|moon', 'ನಕ್ಷತ್ರ|star', 'ಆಕಾಶ|sky', 'ಭೂಮಿ|earth', 'ಸಮುದ್ರ|sea', 'ಬೆಂಕಿ|fire', 'ಕಲ್ಲು|stone', 'ಮಣ್ಣು|soil', 'ಮರಳು|sand', 'ಪರ್ವತ|mountain', 'ಗುಡ್ಡ|hillock', 'ದ್ವೀಪ|island', 'ಬಾವಿ|well', 'ಜಲಪಾತ|waterfall', 'ಮಿಂಚು|lightning', 'ಗುಡುಗು|thunder', 'ಮಂಜು|mist', 'ಗುಲಾಬಿ|rose', 'ಮಲ್ಲಿಗೆ|jasmine', 'ತಾವರೆ|lotus', 'ಸಂಪಿಗೆ|champak', 'ಚಿನ್ನ|gold', 'ಬೆಳ್ಳಿ|silver', 'ಕಬ್ಬಿಣ|iron'],
    },
    time: {
      label: 'ಸಮಯ', en: 'Time',
      words: ['ಸಂಜೆ|evening', 'ರಾತ್ರಿ|night', 'ಹಗಲು|daytime', 'ದಿನ|day', 'ವಾರ|week', 'ತಿಂಗಳು|month', 'ವರ್ಷ|year', 'ಸಮಯ|time', 'ನಿನ್ನೆ|yesterday', 'ನಾಳೆ|tomorrow', 'ಇಂದು|today', 'ಗಂಟೆ|hour', 'ನಿಮಿಷ|minute', 'ಬೆಳಿಗ್ಗೆ|morning', 'ಮಧ್ಯಾಹ್ನ|afternoon'],
    },
    colors: {
      label: 'ಬಣ್ಣ', en: 'Colour',
      words: ['ಕೆಂಪು|red', 'ಹಸಿರು|green', 'ನೀಲಿ|blue', 'ಹಳದಿ|yellow', 'ಕಪ್ಪು|black', 'ಬಿಳಿ|white', 'ಬಣ್ಣ|colour', 'ಕಂದು|brown', 'ನೇರಳೆ|purple', 'ಕೇಸರಿ|saffron', 'ಬೂದು|grey'],
    },
    home: {
      label: 'ಮನೆ', en: 'Home',
      words: ['ಮನೆ|house', 'ಬಾಗಿಲು|door', 'ಕಿಟಕಿ|window', 'ಕುರ್ಚಿ|chair', 'ಮೇಜು|table', 'ಹಾಸಿಗೆ|bed', 'ದೀಪ|lamp', 'ಪಾತ್ರೆ|vessel', 'ಚಾಕು|knife', 'ಗೋಡೆ|wall', 'ಕೋಣೆ|room', 'ಬೀಗ|lock', 'ಕೀಲಿ|key', 'ಕನ್ನಡಿ|mirror', 'ಚಾಪೆ|mat', 'ದಿಂಬು|pillow', 'ಕೊಡ|water pot', 'ಬಟ್ಟಲು|bowl', 'ತಟ್ಟೆ|plate', 'ಲೋಟ|tumbler', 'ಚಮಚ|spoon', 'ಪೊರಕೆ|broom', 'ಛತ್ರಿ|umbrella'],
    },
    clothes: {
      label: 'ಉಡುಪು', en: 'Clothing',
      words: ['ಬಟ್ಟೆ|cloth', 'ಸೀರೆ|saree', 'ಅಂಗಿ|shirt', 'ಚಪ್ಪಲಿ|sandal', 'ಕನ್ನಡಕ|spectacles', 'ಟೋಪಿ|cap', 'ಬಳೆ|bangle', 'ಉಂಗುರ|ring', 'ಸರ|necklace', 'ಪಂಚೆ|dhoti', 'ರವಿಕೆ|blouse', 'ಶಾಲು|shawl'],
    },
    places: {
      label: 'ಸ್ಥಳ', en: 'Place',
      words: ['ರಸ್ತೆ|road', 'ಊರು|town', 'ನಗರ|city', 'ಹಳ್ಳಿ|village', 'ದೇಶ|country', 'ಅಂಗಡಿ|shop', 'ಸಂತೆ|market', 'ಶಾಲೆ|school', 'ಆಸ್ಪತ್ರೆ|hospital', 'ಹೊಲ|field', 'ತೋಟ|garden', 'ಗದ್ದೆ|paddy field', 'ದೇವಸ್ಥಾನ|temple', 'ಮಸೀದಿ|mosque', 'ಉದ್ಯಾನ|park', 'ಅರಮನೆ|palace', 'ಕೋಟೆ|fort', 'ಸೇತುವೆ|bridge', 'ನಿಲ್ದಾಣ|station', 'ಕಚೇರಿ|office'],
    },
    transport: {
      label: 'ವಾಹನ', en: 'Transport',
      words: ['ಬಸ್ಸು|bus', 'ರೈಲು|train', 'ದೋಣಿ|boat', 'ವಿಮಾನ|aeroplane', 'ಕಾರು|car', 'ಲಾರಿ|lorry', 'ಗಾಡಿ|cart', 'ಹಡಗು|ship'],
    },
    feelings: {
      label: 'ಭಾವನೆ', en: 'Feeling or idea',
      words: ['ಪ್ರೀತಿ|love', 'ಸಂತೋಷ|happiness', 'ಕೋಪ|anger', 'ಭಯ|fear', 'ನಗು|laughter', 'ಕನಸು|dream', 'ನೆನಪು|memory', 'ದುಃಖ|sorrow', 'ಆಸೆ|wish', 'ನಂಬಿಕೆ|trust', 'ಧೈರ್ಯ|courage', 'ಶಾಂತಿ|peace', 'ಸತ್ಯ|truth', 'ಸುಳ್ಳು|lie', 'ಗೆಲುವು|victory', 'ಸೋಲು|defeat', 'ಬದುಕು|life', 'ಶಕ್ತಿ|strength', 'ಬುದ್ಧಿ|intellect'],
    },
    school: {
      label: 'ಓದು ಕೆಲಸ', en: 'School or work',
      words: ['ಪುಸ್ತಕ|book', 'ಕಾಗದ|paper', 'ಪೆನ್ನು|pen', 'ಪಾಠ|lesson', 'ಪರೀಕ್ಷೆ|exam', 'ಕೆಲಸ|work', 'ಹಣ|money', 'ಅಕ್ಷರ|letter', 'ಪದ|word', 'ಭಾಷೆ|language', 'ಕಥೆ|story', 'ಹಾಡು|song', 'ಚಿತ್ರ|picture', 'ಪತ್ರ|letter (mail)', 'ಪ್ರಶ್ನೆ|question', 'ಉತ್ತರ|answer', 'ಹೆಸರು|name', 'ಮಾತು|speech'],
    },
    play: {
      label: 'ಆಟ ಹಬ್ಬ', en: 'Play or festival',
      words: ['ಆಟ|game', 'ಚೆಂಡು|ball', 'ಗಾಳಿಪಟ|kite', 'ಗೊಂಬೆ|doll', 'ಆಟಿಕೆ|toy', 'ಹಬ್ಬ|festival', 'ಮದುವೆ|wedding', 'ಉಡುಗೊರೆ|gift', 'ಸಿನಿಮಾ|cinema', 'ಜಾತ್ರೆ|village fair', 'ರಂಗೋಲಿ|rangoli', 'ಪಟಾಕಿ|firecracker', 'ದೀಪಾವಳಿ|Deepavali', 'ಉಯ್ಯಾಲೆ|swing'],
    },
  },
};
