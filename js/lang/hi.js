// Hindi. DRAFT word list: every word must be checked by a fluent reader before launch.
// Format: "word|english gloss". Length is counted in aksharas (कि · ता · ब = 3).
// The dot below (nukta) is part of the letter (ज़, फ़, ड़). In Guess the Word, typing ज for ज़
// gives the blue "right consonant" clue, so players who leave it out are not stuck.
export default {
  id: 'hi',
  name: 'Hindi',
  nativeName: 'हिन्दी',
  dir: 'ltr',
  unitName: 'akshara',
  useNear: true,
  speech: 'hi-IN',
  font: '"Noto Sans Devanagari", "Mangal", "Kohinoor Devanagari", sans-serif',
  script: {
    mode: 'akshara',
    conjuncts: true,
    vowels: 'अआइईउऊऋएऐओऔऑ',
    consonants: 'कखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसह',
    signs: 'ािीुूृेैोौॉॅ',
    modifiers: 'ंँः',
    virama: '्',
    nukta: '़',
  },
  roman: {
    inherent: 'a',
    schwaDeletion: true,
    anusvara: { labial: 'm', other: 'n', end: 'n' },
    vowels: { 'अ': 'a', 'आ': 'aa', 'इ': 'i', 'ई': 'ee', 'उ': 'u', 'ऊ': 'oo', 'ऋ': 'ri', 'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au', 'ऑ': 'o' },
    consonants: {
      'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'ङ': 'ng', 'च': 'ch', 'छ': 'chh', 'ज': 'j', 'झ': 'jh', 'ञ': 'ny',
      'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh', 'ण': 'n', 'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n',
      'प': 'p', 'फ': 'ph', 'ब': 'b', 'भ': 'bh', 'म': 'm', 'य': 'y', 'र': 'r', 'ल': 'l', 'व': 'v',
      'श': 'sh', 'ष': 'sh', 'स': 's', 'ह': 'h',
    },
    nukta: { 'ड': 'r', 'ढ': 'rh', 'ज': 'z', 'फ': 'f', 'क': 'q', 'ख': 'kh', 'ग': 'g' },
    signs: { 'ा': 'aa', 'ि': 'i', 'ी': 'ee', 'ु': 'u', 'ू': 'oo', 'ृ': 'ri', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ॉ': 'o', 'ॅ': 'e' },
    modifiers: { 'ँ': 'n', 'ः': 'h' },
  },
  keyboard: {
    top: [
      ['ा', 'ि', 'ी', 'ु', 'ू', 'ृ', 'े', 'ै'],
      ['ो', 'ौ', 'ॉ', 'ं', 'ँ', 'ः', '्', '़'],
    ],
    main: [
      ['क', 'ख', 'ग', 'घ', 'ङ', 'च', 'छ', 'ज', 'झ', 'ञ'],
      ['ट', 'ठ', 'ड', 'ढ', 'ण', 'त', 'थ', 'द', 'ध', 'न'],
      ['प', 'फ', 'ब', 'भ', 'म', 'य', 'र', 'ल', 'व', 'श'],
      ['ALT', 'ष', 'स', 'ह', 'BACK', 'ENTER'],
    ],
    alt: [
      ['अ', 'आ', 'इ', 'ई', 'उ', 'ऊ', 'ऋ'],
      ['ए', 'ऐ', 'ओ', 'औ', 'ऑ'],
      ['ALT', 'BACK', 'ENTER'],
    ],
    altLabel: 'अ आ',
    mainLabel: 'क ख',
  },
  tiers: [
    { from: 1, lengths: [2], tries: 7 },
    { from: 11, lengths: [2, 3], tries: 7 },
    { from: 31, lengths: [3], tries: 6 },
    { from: 61, lengths: [3, 4], tries: 6 },
  ],
  dailyLengths: [3],
  example: { correct: 'म', near: 'का', present: 'रु', absent: 'ल' },
  categories: {
    animals: {
      en: 'Animal',
      words: ['कुत्ता|dog', 'बिल्ली|cat', 'गाय|cow', 'भैंस|buffalo', 'बकरी|goat', 'भेड़|sheep', 'घोड़ा|horse', 'हाथी|elephant', 'शेर|lion', 'बाघ|tiger', 'भालू|bear', 'बंदर|monkey', 'हिरन|deer', 'खरगोश|rabbit', 'ऊँट|camel', 'गधा|donkey', 'लोमड़ी|fox', 'भेड़िया|wolf', 'कछुआ|turtle', 'मगरमच्छ|crocodile', 'मेंढक|frog', 'साँप|snake', 'चूहा|mouse', 'गिलहरी|squirrel', 'मछली|fish', 'केकड़ा|crab', 'बैल|ox', 'जानवर|animal'],
    },
    birds: {
      en: 'Bird',
      words: ['कौआ|crow', 'तोता|parrot', 'मोर|peacock', 'कबूतर|pigeon', 'चिड़िया|small bird', 'मुर्गी|hen', 'बत्तख|duck', 'चील|kite (bird)', 'उल्लू|owl', 'कोयल|cuckoo', 'बगुला|heron', 'हंस|swan', 'मुर्गा|rooster', 'पक्षी|bird'],
    },
    insects: {
      en: 'Insect',
      words: ['मक्खी|housefly', 'चींटी|ant', 'मच्छर|mosquito', 'मकड़ी|spider', 'तितली|butterfly', 'बिच्छू|scorpion', 'कीड़ा|insect', 'टिड्डा|grasshopper', 'जुगनू|firefly', 'मधुमक्खी|honeybee'],
    },
    family: {
      en: 'Family',
      words: ['माँ|mother', 'पिता|father', 'माता|mother', 'पापा|dad', 'मम्मी|mum', 'भाई|brother', 'बहन|sister', 'दादा|grandfather', 'दादी|grandmother', 'नाना|maternal grandfather', 'नानी|maternal grandmother', 'बेटा|son', 'बेटी|daughter', 'पति|husband', 'पत्नी|wife', 'चाचा|paternal uncle', 'चाची|paternal aunt', 'मामा|maternal uncle', 'मौसी|maternal aunt', 'बच्चा|child', 'पोता|grandson'],
    },
    people: {
      en: 'People',
      words: ['दोस्त|friend', 'मित्र|friend', 'शिक्षक|teacher', 'डॉक्टर|doctor', 'किसान|farmer', 'राजा|king', 'रानी|queen', 'लड़का|boy', 'लड़की|girl', 'मेहमान|guest', 'पड़ोसी|neighbour', 'दुल्हन|bride', 'सैनिक|soldier', 'चोर|thief', 'यात्री|traveller', 'दर्ज़ी|tailor', 'नाई|barber'],
    },
    body: {
      en: 'Body',
      words: ['सिर|head', 'आँख|eye', 'नाक|nose', 'कान|ear', 'मुँह|mouth', 'दाँत|tooth', 'बाल|hair', 'चेहरा|face', 'गर्दन|neck', 'पेट|stomach', 'हाथ|hand', 'उँगली|finger', 'खून|blood', 'पैर|foot', 'दिल|heart', 'कंधा|shoulder', 'घुटना|knee', 'होंठ|lip', 'कमर|waist', 'हड्डी|bone', 'त्वचा|skin', 'नाखून|nail', 'माथा|forehead', 'जीभ|tongue'],
    },
    food: {
      en: 'Food',
      words: ['खाना|food', 'रोटी|flatbread', 'चावल|rice', 'दाल|lentils', 'दूध|milk', 'दही|yoghurt', 'मक्खन|butter', 'घी|ghee', 'नमक|salt', 'चीनी|sugar', 'तेल|oil', 'चाय|tea', 'अंडा|egg', 'शहद|honey', 'हलवा|halwa', 'खीर|rice pudding', 'समोसा|samosa', 'पकौड़ा|pakora', 'चटनी|chutney', 'अचार|pickle', 'पराठा|paratha', 'पूरी|puri', 'लड्डू|laddu', 'मिठाई|sweets', 'लस्सी|lassi', 'पानी|water', 'आटा|flour', 'पनीर|paneer', 'जलेबी|jalebi', 'खिचड़ी|khichdi'],
    },
    produce: {
      en: 'Fruit or vegetable',
      words: ['फल|fruit', 'आम|mango', 'सेब|apple', 'केला|banana', 'अंगूर|grapes', 'संतरा|orange', 'अनार|pomegranate', 'तरबूज़|watermelon', 'आलू|potato', 'प्याज़|onion', 'टमाटर|tomato', 'मिर्च|chilli', 'लहसुन|garlic', 'अदरक|ginger', 'अमरूद|guava', 'नारियल|coconut', 'पपीता|papaya', 'गाजर|carrot', 'खीरा|cucumber', 'कद्दू|pumpkin', 'भिंडी|okra', 'मटर|peas', 'गोभी|cauliflower', 'बादाम|almond', 'नींबू|lemon', 'बैंगन|brinjal', 'मूली|radish', 'पालक|spinach', 'सब्ज़ी|vegetable'],
    },
    nature: {
      en: 'Nature',
      words: ['पेड़|tree', 'फूल|flower', 'पत्ता|leaf', 'जड़|root', 'जंगल|forest', 'पहाड़|mountain', 'नदी|river', 'तालाब|pond', 'समुद्र|sea', 'बारिश|rain', 'हवा|wind', 'धूप|sunshine', 'बादल|cloud', 'सूरज|sun', 'चाँद|moon', 'तारा|star', 'आसमान|sky', 'धरती|earth', 'आग|fire', 'पत्थर|stone', 'मिट्टी|soil', 'रेत|sand', 'गुलाब|rose', 'कुआँ|well', 'बर्फ़|snow', 'बिजली|lightning', 'रेगिस्तान|desert', 'झरना|waterfall', 'कमल|lotus', 'सोना|gold', 'चाँदी|silver', 'लोहा|iron', 'इंद्रधनुष|rainbow'],
    },
    time: {
      en: 'Time',
      words: ['सुबह|morning', 'शाम|evening', 'रात|night', 'दिन|day', 'हफ़्ता|week', 'महीना|month', 'साल|year', 'समय|time', 'घड़ी|watch', 'आज|today', 'कल|yesterday or tomorrow', 'दोपहर|afternoon', 'मिनट|minute', 'घंटा|hour', 'मौसम|season', 'सर्दी|winter', 'गर्मी|summer', 'बसंत|spring'],
    },
    colors: {
      en: 'Colour',
      words: ['लाल|red', 'हरा|green', 'नीला|blue', 'पीला|yellow', 'काला|black', 'सफ़ेद|white', 'रंग|colour', 'भूरा|brown', 'गुलाबी|pink', 'बैंगनी|purple', 'नारंगी|orange', 'सुनहरा|golden', 'आसमानी|sky blue'],
    },
    home: {
      en: 'Home',
      words: ['घर|house', 'कुर्सी|chair', 'मेज़|table', 'बिस्तर|bed', 'दीया|oil lamp', 'बर्तन|utensil', 'चाकू|knife', 'दरवाज़ा|door', 'खिड़की|window', 'दीवार|wall', 'छत|roof', 'फ़र्श|floor', 'कमरा|room', 'ताला|lock', 'चाबी|key', 'शीशा|mirror', 'छाता|umbrella', 'तकिया|pillow', 'चटाई|mat', 'थाली|plate', 'गिलास|glass', 'चम्मच|spoon', 'झाड़ू|broom', 'घड़ा|water pot', 'कटोरी|bowl', 'साबुन|soap', 'तौलिया|towel', 'बाल्टी|bucket', 'कंघी|comb', 'पंखा|fan'],
    },
    clothes: {
      en: 'Clothing',
      words: ['कपड़ा|cloth', 'जूता|shoe', 'कमीज़|shirt', 'टोपी|cap', 'कुर्ता|kurta', 'साड़ी|saree', 'दुपट्टा|dupatta', 'चूड़ी|bangle', 'अँगूठी|ring', 'बटुआ|purse', 'चादर|bedsheet', 'मोज़ा|sock', 'जेब|pocket', 'बटन|button', 'धोती|dhoti'],
    },
    places: {
      en: 'Place',
      words: ['शहर|city', 'देश|country', 'गाँव|village', 'दुकान|shop', 'बाज़ार|market', 'मंदिर|temple', 'मस्जिद|mosque', 'स्कूल|school', 'अस्पताल|hospital', 'सड़क|road', 'खेत|field', 'बगीचा|garden', 'पुल|bridge', 'महल|palace', 'किला|fort', 'दफ़्तर|office', 'स्टेशन|station', 'गली|lane', 'मैदान|ground', 'गुरुद्वारा|gurdwara'],
    },
    transport: {
      en: 'Transport',
      words: ['बस|bus', 'रेल|railway', 'नाव|boat', 'जहाज़|ship', 'साइकिल|bicycle', 'गाड़ी|car', 'ट्रक|truck', 'रिक्शा|rickshaw', 'ताँगा|horse cart', 'ट्रेन|train', 'हवाईजहाज़|aeroplane'],
    },
    feelings: {
      en: 'Feeling or idea',
      words: ['प्यार|love', 'खुशी|happiness', 'गुस्सा|anger', 'डर|fear', 'हँसी|laughter', 'सपना|dream', 'याद|memory', 'उम्मीद|hope', 'इज़्ज़त|respect', 'धीरज|patience', 'शांति|peace', 'सच|truth', 'झूठ|lie', 'धन्यवाद|thank you', 'दुआ|prayer', 'दुख|sorrow', 'हिम्मत|courage', 'भरोसा|trust', 'शर्म|shyness', 'ज़िंदगी|life'],
    },
    school: {
      en: 'School or work',
      words: ['किताब|book', 'कागज़|paper', 'कलम|pen', 'पाठ|lesson', 'परीक्षा|exam', 'काम|work', 'पैसा|money', 'अक्षर|letter', 'शब्द|word', 'भाषा|language', 'कहानी|story', 'गाना|song', 'तस्वीर|picture', 'चिट्ठी|letter (mail)', 'सवाल|question', 'जवाब|answer', 'नाम|name', 'ज्ञान|knowledge', 'अख़बार|newspaper', 'कक्षा|class', 'कॉपी|notebook', 'बस्ता|school bag'],
    },
    play: {
      en: 'Play or festival',
      words: ['खेल|game', 'गेंद|ball', 'पतंग|kite', 'गुड़िया|doll', 'खिलौना|toy', 'दिवाली|Diwali', 'होली|Holi', 'ईद|Eid', 'शादी|wedding', 'तोहफ़ा|gift', 'क्रिकेट|cricket', 'झूला|swing', 'मेला|fair', 'कबड्डी|kabaddi', 'रंगोली|rangoli'],
    },
  },
};
