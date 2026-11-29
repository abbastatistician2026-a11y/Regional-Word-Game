// Achievements and player titles. Each has an English name and a name in every learning
// language (calm, nature-inspired words). Pure functions: no DOM, no storage.
// Names should be checked by a native speaker before launch (see docs/NEXT-STEPS-AND-COSTS.md).

/** stat: which number from playerStats() it uses; goal: the number needed. */
export const ACHIEVEMENTS = [
  { id: 'first', icon: '👣', stat: 'levels', goal: 1, en: 'First Step', ta: 'முதல் அடி', hi: 'पहला क़दम', kn: 'ಮೊದಲ ಹೆಜ್ಜೆ', ur: 'پہلا قدم', desc: 'Finish your first level' },
  { id: 'sprout', icon: '🌱', stat: 'levels', goal: 10, en: 'Sprout', ta: 'முளை', hi: 'अंकुर', kn: 'ಮೊಳಕೆ', ur: 'کونپل', desc: 'Finish 10 levels' },
  { id: 'blossom', icon: '🌸', stat: 'levels', goal: 50, en: 'Blossom', ta: 'மலர்', hi: 'फूल', kn: 'ಹೂವು', ur: 'پھول', desc: 'Finish 50 levels' },
  { id: 'banyan', icon: '🌳', stat: 'levels', goal: 200, en: 'Banyan Tree', ta: 'ஆலமரம்', hi: 'बरगद', kn: 'ಆಲದ ಮರ', ur: 'برگد', desc: 'Finish 200 levels' },
  { id: 'mountain', icon: '⛰️', stat: 'levels', goal: 500, en: 'Mountain', ta: 'மலை', hi: 'पर्वत', kn: 'ಬೆಟ್ಟ', ur: 'پہاڑ', desc: 'Finish 500 levels' },
  { id: 'spark', icon: '✨', stat: 'streak', goal: 3, en: 'Spark', ta: 'தீப்பொறி', hi: 'चिंगारी', kn: 'ಕಿಡಿ', ur: 'چنگاری', desc: 'Play 3 days in a row' },
  { id: 'lamp', icon: '🪔', stat: 'streak', goal: 7, en: 'Lamp', ta: 'விளக்கு', hi: 'दीपक', kn: 'ದೀಪ', ur: 'چراغ', desc: 'Play 7 days in a row' },
  { id: 'flame', icon: '🔥', stat: 'streak', goal: 30, en: 'Steady Flame', ta: 'சுடர்', hi: 'ज्योति', kn: 'ಜ್ಯೋತಿ', ur: 'شعلہ', desc: 'Play 30 days in a row' },
  { id: 'sun', icon: '☀️', stat: 'streak', goal: 100, en: 'Sun', ta: 'சூரியன்', hi: 'सूरज', kn: 'ಸೂರ್ಯ', ur: 'سورج', desc: 'Play 100 days in a row' },
  { id: 'pen', icon: '🖊️', stat: 'words', goal: 25, en: 'Pen', ta: 'எழுதுகோல்', hi: 'क़लम', kn: 'ಲೇಖನಿ', ur: 'قلم', desc: 'Meet 25 words' },
  { id: 'book', icon: '📖', stat: 'words', goal: 100, en: 'Book', ta: 'புத்தகம்', hi: 'किताब', kn: 'ಪುಸ್ತಕ', ur: 'کتاب', desc: 'Meet 100 words' },
  { id: 'library', icon: '🏛️', stat: 'words', goal: 300, en: 'Library', ta: 'நூலகம்', hi: 'पुस्तकालय', kn: 'ಗ್ರಂಥಾಲಯ', ur: 'کتب خانہ', desc: 'Meet 300 words' },
  { id: 'thinker', icon: '💭', stat: 'riddles', goal: 7, en: 'Thinker', ta: 'சிந்தனையாளர்', hi: 'विचारक', kn: 'ಚಿಂತಕ', ur: 'مفکر', desc: 'Solve 7 daily riddles' },
  { id: 'sage', icon: '🦉', stat: 'riddles', goal: 30, en: 'Sage', ta: 'ஞானி', hi: 'ज्ञानी', kn: 'ಜ್ಞಾನಿ', ur: 'دانا', desc: 'Solve 30 daily riddles' },
  { id: 'letter', icon: '🔤', stat: 'lessons', goal: 1, en: 'First Letter', ta: 'முதல் எழுத்து', hi: 'पहला अक्षर', kn: 'ಮೊದಲ ಅಕ್ಷರ', ur: 'پہلا حرف', desc: 'Finish a Script Course lesson' },
  { id: 'reader', icon: '📜', stat: 'lessons', goal: 9, en: 'Reader', ta: 'வாசகர்', hi: 'पाठक', kn: 'ಓದುಗ', ur: 'قاری', desc: 'Finish 9 course lessons' },
  { id: 'courage', icon: '🏔️', stat: 'hard', goal: 10, en: 'Courage', ta: 'துணிவு', hi: 'साहस', kn: 'ಧೈರ್ಯ', ur: 'ہمت', desc: 'Finish 10 Hard levels' },
  { id: 'calm', icon: '🍃', stat: 'goals', goal: 7, en: 'Calm Mind', ta: 'அமைதி', hi: 'शांति', kn: 'ಶಾಂತಿ', ur: 'سکون', desc: 'Reach your daily goal 7 times' },
  { id: 'bridge', icon: '🌉', stat: 'langs', goal: 2, en: 'Bridge', ta: 'பாலம்', hi: 'पुल', kn: 'ಸೇತುವೆ', ur: 'پل', desc: 'Learn words in 2 languages' },
  { id: 'traveller', icon: '🧭', stat: 'langs', goal: 3, en: 'Traveller', ta: 'பயணி', hi: 'यात्री', kn: 'ಪ್ರಯಾಣಿಕ', ur: 'مسافر', desc: 'Learn words in 3 languages' },
];

/** Titles shown next to the player's name, by number of achievements earned. */
export const TITLES = [
  { min: 0, en: 'Newcomer', ta: 'புதியவர்', hi: 'नवागंतुक', kn: 'ಹೊಸಬ', ur: 'نووارد' },
  { min: 2, en: 'Explorer', ta: 'ஆய்வாளர்', hi: 'खोजी', kn: 'ಅನ್ವೇಷಕ', ur: 'کھوجی' },
  { min: 5, en: 'Student', ta: 'மாணவர்', hi: 'विद्यार्थी', kn: 'ವಿದ್ಯಾರ್ಥಿ', ur: 'طالب علم' },
  { min: 9, en: 'Scholar', ta: 'அறிஞர்', hi: 'विद्वान', kn: 'ವಿದ್ವಾಂಸ', ur: 'عالم' },
  { min: 13, en: 'Expert', ta: 'வல்லுநர்', hi: 'निपुण', kn: 'ಪರಿಣತ', ur: 'ماہر' },
  { min: 17, en: 'Champion', ta: 'வெற்றியாளர்', hi: 'विजेता', kn: 'ವಿಜೇತ', ur: 'فاتح' },
];

/** The name in the learning language (English learners see the English name). */
export const localName = (item, langId) => item[langId] || item.en;

/** Each achievement with { earned, value } added. */
export function evaluate(stats) {
  return ACHIEVEMENTS.map((a) => ({ ...a, value: stats[a.stat] || 0, earned: (stats[a.stat] || 0) >= a.goal }));
}

/** The player's title for this many earned achievements, and the next one. */
export function titleFor(earnedCount) {
  let i = 0;
  while (i + 1 < TITLES.length && earnedCount >= TITLES[i + 1].min) i++;
  return { ...TITLES[i], next: TITLES[i + 1] || null };
}
