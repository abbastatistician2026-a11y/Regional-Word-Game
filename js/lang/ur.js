// Urdu. DRAFT word list: every word must be checked by a fluent reader before launch.
// Format: "word|english gloss". Length is counted in letters (کتاب = 4, ھ counts as a letter).
export default {
  id: 'ur',
  name: 'Urdu',
  nativeName: 'اردو',
  title: 'لفظوں کا کھیل',
  speech: 'ur-PK',
  dir: 'rtl',
  unitName: 'letter',
  useNear: false,
  font: '"Noto Naskh Arabic", "Noto Nastaliq Urdu", "Jameel Noori Nastaleeq", "Urdu Typesetting", sans-serif',
  script: {
    mode: 'alphabet',
    letters: 'اآبپتٹثجچحخدڈذرڑزژسشصضطظعغفقکگلمنںوؤہۂھءیئے',
    // Map Arabic code points that look the same to the Urdu ones used in the word list.
    replacements: { 'ي': 'ی', 'ى': 'ی', 'ك': 'ک', 'ه': 'ہ', 'ۀ': 'ۂ' },
  },
  keyboard: {
    top: [],
    main: [
      ['ا', 'آ', 'ب', 'پ', 'ت', 'ٹ', 'ث', 'ج', 'چ', 'ح'],
      ['خ', 'د', 'ڈ', 'ذ', 'ر', 'ڑ', 'ز', 'ژ', 'س', 'ش'],
      ['ص', 'ض', 'ط', 'ظ', 'ع', 'غ', 'ف', 'ق', 'ک', 'گ'],
      ['ل', 'م', 'ن', 'ں', 'و', 'ہ', 'ھ', 'ی', 'ے', 'ء'],
      ['ENTER', 'ئ', 'ؤ', 'ۂ', 'BACK'],
    ],
  },
  tiers: [
    { from: 1, lengths: [3], tries: 7 },
    { from: 11, lengths: [3, 4], tries: 7 },
    { from: 31, lengths: [4], tries: 6 },
    { from: 61, lengths: [4, 5], tries: 6 },
  ],
  dailyLengths: [4],
  example: { correct: 'م', present: 'ر', absent: 'ل' },
  categories: {
    animals: {
      label: 'جانور', en: 'Animal',
      words: ['کتا|dog', 'بلی|cat', 'گائے|cow', 'بھینس|buffalo', 'بکری|goat', 'بھیڑ|sheep', 'گھوڑا|horse', 'ہاتھی|elephant', 'شیر|lion', 'چیتا|cheetah', 'ریچھ|bear', 'بندر|monkey', 'ہرن|deer', 'خرگوش|rabbit', 'اونٹ|camel', 'گدھا|donkey', 'لومڑی|fox', 'بھیڑیا|wolf', 'کچھوا|turtle', 'مگرمچھ|crocodile', 'مینڈک|frog', 'سانپ|snake', 'چوہا|mouse', 'گلہری|squirrel', 'مچھلی|fish', 'کیکڑا|crab', 'بیل|ox', 'زرافہ|giraffe', 'جانور|animal'],
    },
    birds: {
      label: 'پرندے', en: 'Bird',
      words: ['کوا|crow', 'طوطا|parrot', 'مور|peacock', 'کبوتر|pigeon', 'چڑیا|sparrow', 'مرغی|hen', 'بطخ|duck', 'عقاب|eagle', 'الو|owl', 'کوئل|cuckoo', 'بلبل|nightingale', 'مرغا|rooster', 'ہنس|swan', 'پرندہ|bird'],
    },
    insects: {
      label: 'کیڑے', en: 'Insect',
      words: ['مکھی|fly', 'چیونٹی|ant', 'مچھر|mosquito', 'مکڑی|spider', 'تتلی|butterfly', 'بچھو|scorpion', 'کیڑا|insect', 'ٹڈی|locust', 'جگنو|firefly'],
    },
    family: {
      label: 'خاندان', en: 'Family',
      words: ['ماں|mother', 'باپ|father', 'امی|mum', 'ابو|dad', 'بھائی|brother', 'بہن|sister', 'دادا|grandfather', 'دادی|grandmother', 'نانا|maternal grandfather', 'نانی|maternal grandmother', 'بیٹا|son', 'بیٹی|daughter', 'شوہر|husband', 'بیوی|wife', 'خالہ|maternal aunt', 'چاچا|paternal uncle', 'ماموں|maternal uncle', 'پھوپھی|paternal aunt', 'بچہ|child', 'پوتا|grandson'],
    },
    people: {
      label: 'لوگ', en: 'People',
      words: ['دوست|friend', 'استاد|teacher', 'ڈاکٹر|doctor', 'کسان|farmer', 'بادشاہ|king', 'ملکہ|queen', 'لڑکا|boy', 'لڑکی|girl', 'مہمان|guest', 'پڑوسی|neighbour', 'دلہن|bride', 'دولہا|groom', 'سپاہی|soldier', 'چور|thief', 'مسافر|traveller', 'درزی|tailor', 'دھوبی|washerman'],
    },
    body: {
      label: 'جسم', en: 'Body',
      words: ['سر|head', 'آنکھ|eye', 'ناک|nose', 'کان|ear', 'منہ|mouth', 'دانت|tooth', 'بال|hair', 'چہرہ|face', 'گردن|neck', 'پیٹ|stomach', 'ہاتھ|hand', 'انگلی|finger', 'خون|blood', 'پاؤں|foot', 'دل|heart', 'کندھا|shoulder', 'گھٹنا|knee', 'ہونٹ|lip', 'کمر|waist', 'ہڈی|bone', 'جلد|skin', 'ناخن|nail', 'بازو|arm', 'ماتھا|forehead'],
    },
    food: {
      label: 'کھانا', en: 'Food',
      words: ['کھانا|food', 'روٹی|bread', 'چاول|rice', 'دال|lentils', 'دودھ|milk', 'دہی|yoghurt', 'مکھن|butter', 'گھی|ghee', 'نمک|salt', 'چینی|sugar', 'تیل|oil', 'چائے|tea', 'گوشت|meat', 'انڈا|egg', 'شہد|honey', 'حلوہ|halwa', 'کھیر|kheer', 'بریانی|biryani', 'سموسہ|samosa', 'پکوڑا|pakora', 'چٹنی|chutney', 'اچار|pickle', 'پراٹھا|paratha', 'نان|naan', 'قورمہ|korma', 'کباب|kebab', 'مٹھائی|sweets', 'لسی|lassi', 'پانی|water', 'آٹا|flour'],
    },
    produce: {
      label: 'پھل سبزی', en: 'Fruit or vegetable',
      words: ['پھل|fruit', 'آم|mango', 'سیب|apple', 'کیلا|banana', 'انگور|grapes', 'سنترہ|orange', 'انار|pomegranate', 'تربوز|watermelon', 'آلو|potato', 'پیاز|onion', 'ٹماٹر|tomato', 'مرچ|chilli', 'لہسن|garlic', 'ادرک|ginger', 'سبزی|vegetable', 'امرود|guava', 'کھجور|date', 'ناریل|coconut', 'پپیتا|papaya', 'گاجر|carrot', 'کھیرا|cucumber', 'کدو|pumpkin', 'بھنڈی|okra', 'مٹر|peas', 'گوبھی|cauliflower', 'بادام|almond', 'اخروٹ|walnut', 'کشمش|raisin', 'لیموں|lemon', 'خربوزہ|melon'],
    },
    nature: {
      label: 'قدرت', en: 'Nature',
      words: ['درخت|tree', 'پھول|flower', 'پتا|leaf', 'جڑ|root', 'جنگل|forest', 'پہاڑ|mountain', 'دریا|river', 'ندی|stream', 'تالاب|pond', 'سمندر|sea', 'بارش|rain', 'ہوا|wind', 'دھوپ|sunshine', 'بادل|cloud', 'سورج|sun', 'چاند|moon', 'ستارہ|star', 'آسمان|sky', 'زمین|earth', 'آگ|fire', 'پتھر|stone', 'مٹی|soil', 'ریت|sand', 'گلاب|rose', 'کنواں|well', 'نہر|canal', 'برف|snow', 'بجلی|lightning', 'جزیرہ|island', 'صحرا|desert', 'آبشار|waterfall', 'شبنم|dew', 'کنول|lotus', 'چنبیلی|jasmine', 'سونا|gold', 'چاندی|silver', 'لوہا|iron'],
    },
    time: {
      label: 'وقت', en: 'Time',
      words: ['صبح|morning', 'شام|evening', 'رات|night', 'دن|day', 'ہفتہ|week', 'مہینہ|month', 'سال|year', 'وقت|time', 'گھڑی|watch', 'آج|today', 'دوپہر|noon', 'منٹ|minute', 'گھنٹہ|hour', 'موسم|season', 'سردی|winter', 'گرمی|summer', 'بہار|spring'],
    },
    colors: {
      label: 'رنگ', en: 'Colour',
      words: ['سرخ|red', 'لال|red', 'ہرا|green', 'نیلا|blue', 'پیلا|yellow', 'کالا|black', 'سفید|white', 'رنگ|colour', 'بھورا|brown', 'گلابی|pink', 'جامنی|purple', 'نارنجی|orange', 'سنہرا|golden'],
    },
    home: {
      label: 'گھر', en: 'Home',
      words: ['گھر|house', 'کرسی|chair', 'میز|table', 'بستر|bed', 'چراغ|lamp', 'برتن|utensil', 'چاقو|knife', 'دروازہ|door', 'کھڑکی|window', 'دیوار|wall', 'چھت|roof', 'فرش|floor', 'کمرہ|room', 'تالا|lock', 'چابی|key', 'شیشہ|mirror', 'چھتری|umbrella', 'تکیہ|pillow', 'چٹائی|mat', 'پلیٹ|plate', 'گلاس|glass', 'چمچ|spoon', 'جھاڑو|broom', 'گھڑا|water pot', 'پیالہ|bowl', 'صابن|soap', 'تولیہ|towel', 'بالٹی|bucket', 'کنگھی|comb', 'پنکھا|fan', 'لالٹین|lantern'],
    },
    clothes: {
      label: 'کپڑے', en: 'Clothing',
      words: ['کپڑا|cloth', 'جوتا|shoe', 'قمیض|shirt', 'ٹوپی|cap', 'کرتا|kurta', 'شلوار|shalwar', 'دوپٹہ|dupatta', 'ساڑی|saree', 'چوڑی|bangle', 'انگوٹھی|ring', 'بٹوا|purse', 'چادر|sheet', 'موزہ|sock', 'جیب|pocket', 'بٹن|button'],
    },
    places: {
      label: 'جگہ', en: 'Place',
      words: ['شہر|city', 'ملک|country', 'گاؤں|village', 'دکان|shop', 'بازار|market', 'مسجد|mosque', 'اسکول|school', 'ہسپتال|hospital', 'سڑک|road', 'کھیت|field', 'باغ|garden', 'پل|bridge', 'محل|palace', 'قلعہ|fort', 'دفتر|office', 'اسٹیشن|station', 'گلی|lane', 'میدان|ground', 'مدرسہ|madrasa'],
    },
    transport: {
      label: 'سواری', en: 'Transport',
      words: ['بس|bus', 'ریل|railway', 'کشتی|boat', 'جہاز|ship', 'سائیکل|bicycle', 'گاڑی|car', 'ٹرک|truck', 'رکشہ|rickshaw', 'تانگہ|horse cart', 'ٹرین|train'],
    },
    feelings: {
      label: 'جذبات', en: 'Feeling or idea',
      words: ['محبت|love', 'پیار|love', 'خوشی|happiness', 'غصہ|anger', 'ڈر|fear', 'ہنسی|laughter', 'خواب|dream', 'یاد|memory', 'امید|hope', 'عزت|respect', 'صبر|patience', 'امن|peace', 'سچ|truth', 'جھوٹ|lie', 'شکریہ|thanks', 'دعا|prayer', 'غم|sorrow', 'ہمت|courage', 'بھروسہ|trust', 'زندگی|life'],
    },
    school: {
      label: 'تعلیم', en: 'School or work',
      words: ['کتاب|book', 'کاغذ|paper', 'قلم|pen', 'سبق|lesson', 'امتحان|exam', 'کام|work', 'پیسہ|money', 'حرف|letter', 'لفظ|word', 'زبان|language', 'کہانی|story', 'گانا|song', 'تصویر|picture', 'خط|letter (mail)', 'سوال|question', 'جواب|answer', 'نام|name', 'علم|knowledge', 'اخبار|newspaper', 'رسالہ|magazine', 'جماعت|class', 'کاپی|notebook', 'بستہ|school bag'],
    },
    play: {
      label: 'کھیل تہوار', en: 'Play or festival',
      words: ['کھیل|game', 'گیند|ball', 'پتنگ|kite', 'گڑیا|doll', 'کھلونا|toy', 'عید|Eid', 'شادی|wedding', 'تحفہ|gift', 'کرکٹ|cricket', 'ہاکی|hockey', 'جھولا|swing', 'میلہ|fair', 'رمضان|Ramadan'],
    },
  },
};
