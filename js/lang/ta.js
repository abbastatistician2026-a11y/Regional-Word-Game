// Tamil. DRAFT word list: every word must be checked by a fluent reader before launch.
// Format: "word|english gloss". Length is counted in letters as written (அ ம் மா = 3).
export default {
  id: 'ta',
  name: 'Tamil',
  nativeName: 'தமிழ்',
  title: 'சொல் விளையாட்டு',
  dir: 'ltr',
  unitName: 'letter',
  useNear: true,
  speech: 'ta-IN',
  roman: {
    inherent: 'a',
    tamilSounds: true,
    anusvara: { labial: 'm', other: 'n', end: 'm' },
    vowels: { 'அ': 'a', 'ஆ': 'aa', 'இ': 'i', 'ஈ': 'ee', 'உ': 'u', 'ஊ': 'oo', 'எ': 'e', 'ஏ': 'ē', 'ஐ': 'ai', 'ஒ': 'o', 'ஓ': 'ō', 'ஔ': 'au' },
    consonants: {
      'க': 'k', 'ங': 'ng', 'ச': 'ch', 'ஞ': 'ny', 'ட': 't', 'ண': 'n', 'த': 'th', 'ந': 'n', 'ப': 'p', 'ம': 'm',
      'ய': 'y', 'ர': 'r', 'ல': 'l', 'வ': 'v', 'ழ': 'zh', 'ள': 'l', 'ற': 'r', 'ன': 'n',
      'ஜ': 'j', 'ஷ': 'sh', 'ஸ': 's', 'ஹ': 'h',
    },
    signs: { 'ா': 'aa', 'ி': 'i', 'ீ': 'ee', 'ு': 'u', 'ூ': 'oo', 'ெ': 'e', 'ே': 'ē', 'ை': 'ai', 'ொ': 'o', 'ோ': 'ō', 'ௌ': 'au', 'ௗ': '' },
    modifiers: { 'ஃ': 'h' },
  },
  font: '"Noto Sans Tamil", "Latha", "Vijaya", sans-serif',
  script: {
    mode: 'akshara',
    conjuncts: false, // Tamil writes க் + ஷ separately, so each pulli letter is its own tile
    vowels: 'அஆஇஈஉஊஎஏஐஒஓஔ',
    consonants: 'கஙசஞடணதநபமயரலவழளறனஜஷஸஹ',
    signs: 'ாிீுூெேைொோௌௗ',
    modifiers: 'ஃ',
    virama: '்',
  },
  keyboard: {
    top: [
      ['ா', 'ி', 'ீ', 'ு', 'ூ', 'ெ'],
      ['ே', 'ை', 'ொ', 'ோ', 'ௌ', '்'],
    ],
    main: [
      ['க', 'ங', 'ச', 'ஞ', 'ட', 'ண', 'த', 'ந', 'ப'],
      ['ம', 'ய', 'ர', 'ல', 'வ', 'ழ', 'ள', 'ற', 'ன'],
      ['ALT', 'ஜ', 'ஷ', 'ஸ', 'ஹ', 'BACK', 'ENTER'],
    ],
    alt: [
      ['அ', 'ஆ', 'இ', 'ஈ', 'உ', 'ஊ'],
      ['எ', 'ஏ', 'ஐ', 'ஒ', 'ஓ', 'ஔ', 'ஃ'],
      ['ALT', 'BACK', 'ENTER'],
    ],
    altLabel: 'அ ஆ',
    mainLabel: 'க ங',
  },
  tiers: [
    { from: 1, lengths: [2], tries: 7 },
    { from: 11, lengths: [3], tries: 7 },
    { from: 31, lengths: [3, 4], tries: 6 },
    { from: 61, lengths: [4, 5], tries: 6 },
  ],
  dailyLengths: [3, 4],
  example: { correct: 'ம', near: 'கா', present: 'ரு', absent: 'ல' },
  categories: {
    animals: {
      label: 'விலங்கு', en: 'Animal',
      words: ['நாய்|dog', 'பூனை|cat', 'பசு|cow', 'மாடு|cattle', 'எருமை|buffalo', 'ஆடு|goat', 'குதிரை|horse', 'யானை|elephant', 'சிங்கம்|lion', 'புலி|tiger', 'கரடி|bear', 'குரங்கு|monkey', 'மான்|deer', 'முயல்|rabbit', 'ஒட்டகம்|camel', 'கழுதை|donkey', 'நரி|fox', 'ஓநாய்|wolf', 'ஆமை|tortoise', 'முதலை|crocodile', 'தவளை|frog', 'பாம்பு|snake', 'எலி|rat', 'அணில்|squirrel', 'சிறுத்தை|leopard', 'காளை|bull', 'வௌவால்|bat', 'மீன்|fish', 'நண்டு|crab'],
    },
    birds: {
      label: 'பறவை', en: 'Bird',
      words: ['காகம்|crow', 'கிளி|parrot', 'மயில்|peacock', 'புறா|pigeon', 'குருவி|sparrow', 'கோழி|hen', 'வாத்து|duck', 'கழுகு|eagle', 'ஆந்தை|owl', 'குயில்|cuckoo', 'கொக்கு|heron', 'அன்னம்|swan', 'பருந்து|kite (bird)', 'பறவை|bird'],
    },
    insects: {
      label: 'பூச்சி', en: 'Insect',
      words: ['தேனீ|bee', 'எறும்பு|ant', 'கொசு|mosquito', 'சிலந்தி|spider', 'தேள்|scorpion', 'புழு|worm', 'கரப்பான்|cockroach', 'பூச்சி|insect'],
    },
    family: {
      label: 'குடும்பம்', en: 'Family',
      words: ['அம்மா|mother', 'அப்பா|father', 'அக்கா|elder sister', 'அண்ணா|elder brother', 'தம்பி|younger brother', 'தங்கை|younger sister', 'பாட்டி|grandmother', 'தாத்தா|grandfather', 'மகன்|son', 'மகள்|daughter', 'குழந்தை|child', 'கணவன்|husband', 'மனைவி|wife', 'மாமா|uncle', 'அத்தை|aunt', 'மருமகள்|daughter-in-law', 'பேரன்|grandson', 'பேத்தி|granddaughter'],
    },
    people: {
      label: 'மக்கள்', en: 'People',
      words: ['நண்பன்|friend', 'தோழி|friend (f)', 'ஆசிரியர்|teacher', 'மருத்துவர்|doctor', 'விவசாயி|farmer', 'அரசன்|king', 'அரசி|queen', 'விருந்தாளி|guest', 'சிறுவன்|boy', 'சிறுமி|girl', 'மாணவன்|student', 'வீரன்|warrior', 'திருடன்|thief', 'காவலர்|guard'],
    },
    body: {
      label: 'உடல்', en: 'Body',
      words: ['தலை|head', 'கண்|eye', 'மூக்கு|nose', 'காது|ear', 'வாய்|mouth', 'பல்|tooth', 'நாக்கு|tongue', 'முடி|hair', 'முகம்|face', 'கழுத்து|neck', 'வயிறு|stomach', 'விரல்|finger', 'நகம்|nail', 'கால்|leg', 'இதயம்|heart', 'தோள்|shoulder', 'முழங்கால்|knee', 'உதடு|lip', 'புருவம்|eyebrow', 'மார்பு|chest', 'முதுகு|back', 'எலும்பு|bone', 'தோல்|skin', 'இரத்தம்|blood'],
    },
    food: {
      label: 'உணவு', en: 'Food',
      words: ['சோறு|cooked rice', 'இட்லி|idli', 'தோசை|dosa', 'சாம்பார்|sambar', 'ரசம்|rasam', 'தயிர்|curd', 'வெண்ணெய்|butter', 'நெய்|ghee', 'உப்பு|salt', 'சர்க்கரை|sugar', 'வெல்லம்|jaggery', 'எண்ணெய்|oil', 'காபி|coffee', 'தேநீர்|tea', 'பால்|milk', 'தண்ணீர்|water', 'அரிசி|rice grain', 'கோதுமை|wheat', 'பருப்பு|lentils', 'பொங்கல்|pongal', 'பாயசம்|payasam', 'வடை|vada', 'உப்புமா|upma', 'முறுக்கு|murukku', 'லட்டு|laddu', 'தேன்|honey', 'ஊறுகாய்|pickle', 'அப்பளம்|papad', 'மோர்|buttermilk', 'சப்பாத்தி|chapati', 'கஞ்சி|porridge', 'உணவு|food'],
    },
    produce: {
      label: 'காய்கனி', en: 'Fruit or vegetable',
      words: ['வாழை|banana', 'மாம்பழம்|mango', 'தேங்காய்|coconut', 'வெங்காயம்|onion', 'தக்காளி|tomato', 'மிளகாய்|chilli', 'இஞ்சி|ginger', 'பூண்டு|garlic', 'எலுமிச்சை|lemon', 'ஆப்பிள்|apple', 'திராட்சை|grapes', 'ஆரஞ்சு|orange', 'பலா|jackfruit', 'கொய்யா|guava', 'மாதுளை|pomegranate', 'தர்பூசணி|watermelon', 'பப்பாளி|papaya', 'கத்தரி|brinjal', 'கேரட்|carrot', 'வெள்ளரி|cucumber', 'பூசணி|pumpkin', 'வெண்டை|okra', 'முருங்கை|drumstick', 'புளி|tamarind', 'மிளகு|pepper', 'பழம்|fruit'],
    },
    nature: {
      label: 'இயற்கை', en: 'Nature',
      words: ['மரம்|tree', 'இலை|leaf', 'வேர்|root', 'காடு|forest', 'மலை|mountain', 'ஆறு|river', 'நதி|river', 'குளம்|pond', 'கடல்|sea', 'மழை|rain', 'காற்று|wind', 'வெயில்|sunshine', 'மேகம்|cloud', 'சூரியன்|sun', 'நிலா|moon', 'வானம்|sky', 'பூமி|earth', 'மண்|soil', 'கல்|stone', 'நெருப்பு|fire', 'மணல்|sand', 'தாமரை|lotus', 'ரோஜா|rose', 'மல்லிகை|jasmine', 'தீவு|island', 'அருவி|waterfall', 'மின்னல்|lightning', 'இடி|thunder', 'பனி|dew', 'வானவில்|rainbow', 'கிணறு|well', 'ஏரி|lake', 'தங்கம்|gold', 'வெள்ளி|silver', 'இரும்பு|iron'],
    },
    time: {
      label: 'நேரம்', en: 'Time',
      words: ['காலை|morning', 'மாலை|evening', 'இரவு|night', 'பகல்|daytime', 'நாள்|day', 'வாரம்|week', 'மாதம்|month', 'வருடம்|year', 'நேரம்|time', 'நேற்று|yesterday', 'நாளை|tomorrow', 'இன்று|today', 'மணி|hour', 'நிமிடம்|minute', 'மதியம்|noon', 'கடிகாரம்|clock'],
    },
    colors: {
      label: 'நிறம்', en: 'Colour',
      words: ['சிவப்பு|red', 'பச்சை|green', 'நீலம்|blue', 'மஞ்சள்|yellow', 'கருப்பு|black', 'வெள்ளை|white', 'நிறம்|colour', 'ஊதா|purple', 'சாம்பல்|grey', 'பழுப்பு|brown'],
    },
    home: {
      label: 'வீடு', en: 'Home',
      words: ['வீடு|house', 'கதவு|door', 'சன்னல்|window', 'மேசை|table', 'நாற்காலி|chair', 'படுக்கை|bed', 'விளக்கு|lamp', 'பாத்திரம்|vessel', 'கத்தி|knife', 'சுவர்|wall', 'கூரை|roof', 'தரை|floor', 'அறை|room', 'சமையலறை|kitchen', 'பெட்டி|box', 'சாவி|key', 'பூட்டு|lock', 'கண்ணாடி|mirror', 'குடை|umbrella', 'தலையணை|pillow', 'பாய்|mat', 'தட்டு|plate', 'குவளை|tumbler', 'கரண்டி|ladle', 'துடைப்பம்|broom', 'குடம்|water pot', 'கிண்ணம்|bowl'],
    },
    clothes: {
      label: 'உடை', en: 'Clothing',
      words: ['உடை|dress', 'சட்டை|shirt', 'புடவை|saree', 'செருப்பு|sandal', 'தொப்பி|cap', 'மோதிரம்|ring', 'வளையல்|bangle', 'கொலுசு|anklet', 'வேட்டி|dhoti', 'பாவாடை|skirt', 'துண்டு|towel', 'கைக்குட்டை|handkerchief', 'கம்மல்|earring'],
    },
    places: {
      label: 'இடம்', en: 'Place',
      words: ['ஊர்|town', 'நகரம்|city', 'கிராமம்|village', 'நாடு|country', 'கடை|shop', 'சந்தை|market', 'கோயில்|temple', 'பள்ளி|school', 'சாலை|road', 'வயல்|field', 'தோட்டம்|garden', 'பாலம்|bridge', 'அரண்மனை|palace', 'கோட்டை|fort', 'பூங்கா|park', 'அலுவலகம்|office', 'நிலையம்|station', 'மசூதி|mosque', 'தெரு|street'],
    },
    transport: {
      label: 'வண்டி', en: 'Transport',
      words: ['பேருந்து|bus', 'ரயில்|train', 'படகு|boat', 'விமானம்|aeroplane', 'மிதிவண்டி|bicycle', 'கப்பல்|ship', 'கார்|car', 'லாரி|lorry', 'வண்டி|cart', 'ஆட்டோ|auto rickshaw'],
    },
    feelings: {
      label: 'உணர்வு', en: 'Feeling or idea',
      words: ['அன்பு|love', 'மகிழ்ச்சி|happiness', 'கோபம்|anger', 'பயம்|fear', 'சிரிப்பு|laughter', 'கனவு|dream', 'நினைவு|memory', 'அழுகை|crying', 'ஆசை|desire', 'நம்பிக்கை|trust', 'தைரியம்|courage', 'அமைதி|peace', 'உண்மை|truth', 'பொய்|lie', 'நன்றி|thanks', 'அழகு|beauty', 'வெற்றி|victory', 'தோல்வி|defeat', 'வாழ்க்கை|life'],
    },
    school: {
      label: 'கல்வி', en: 'School or work',
      words: ['புத்தகம்|book', 'காகிதம்|paper', 'பேனா|pen', 'பாடம்|lesson', 'தேர்வு|exam', 'வேலை|work', 'பணம்|money', 'எழுத்து|letter', 'சொல்|word', 'மொழி|language', 'கதை|story', 'பாட்டு|song', 'படம்|picture', 'கடிதம்|letter (mail)', 'கேள்வி|question', 'பதில்|answer', 'அறிவு|knowledge', 'பெயர்|name'],
    },
    play: {
      label: 'விழா விளையாட்டு', en: 'Play or festival',
      words: ['பந்து|ball', 'பட்டம்|kite', 'பொம்மை|doll', 'தீபாவளி|Deepavali', 'கோலம்|kolam', 'திருமணம்|wedding', 'பரிசு|gift', 'சினிமா|cinema', 'திருவிழா|festival', 'பட்டாசு|firecracker', 'ஊஞ்சல்|swing', 'விளையாட்டு|game'],
    },
  },
};
