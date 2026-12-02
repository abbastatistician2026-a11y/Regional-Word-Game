// "Words you already know": everyday English words written in each script. Each new letter in
// the Script Course is hooked to one of these, so a learner reads real words from the first
// lesson. [word, English meaning]. Spellings are the common everyday ones; a native speaker
// should check them before launch.
export const ANCHORS = {
  hi: [
    ['बस', 'bus'], ['कप', 'cup'], ['कार', 'car'], ['बैंक', 'bank'], ['पेन', 'pen'], ['फ़ोन', 'phone'],
    ['टीवी', 'TV'], ['टैक्सी', 'taxi'], ['डॉक्टर', 'doctor'], ['स्कूल', 'school'], ['बल्ब', 'bulb'],
    ['केक', 'cake'], ['कॉफ़ी', 'coffee'], ['बटन', 'button'], ['टिकट', 'ticket'], ['होटल', 'hotel'],
    ['पार्क', 'park'], ['गेम', 'game'], ['क्रिकेट', 'cricket'], ['बॉल', 'ball'], ['बैट', 'bat'],
    ['रेडियो', 'radio'], ['सोफ़ा', 'sofa'], ['मैच', 'match'], ['ट्रेन', 'train'], ['बिस्कुट', 'biscuit'],
    ['टेबल', 'table'], ['पेपर', 'paper'], ['मोबाइल', 'mobile'], ['गैस', 'gas'], ['लैंप', 'lamp'],
    ['जूस', 'juice'], ['चॉकलेट', 'chocolate'], ['शर्ट', 'shirt'], ['थैंक्यू', 'thank you'],
    ['डांस', 'dance'], ['फ़िल्म', 'film'], ['नेट', 'net'], ['हैलो', 'hello'],
  ],
  ta: [
    ['பஸ்', 'bus'], ['கார்', 'car'], ['டீ', 'tea'], ['காபி', 'coffee'], ['போன்', 'phone'],
    ['டிவி', 'TV'], ['டாக்ஸி', 'taxi'], ['டாக்டர்', 'doctor'], ['ஸ்கூல்', 'school'], ['கேக்', 'cake'],
    ['பட்டன்', 'button'], ['டிக்கெட்', 'ticket'], ['ஹோட்டல்', 'hotel'], ['பார்க்', 'park'],
    ['கிரிக்கெட்', 'cricket'], ['பேட்', 'bat'], ['ரேடியோ', 'radio'], ['சோபா', 'sofa'], ['மேட்ச்', 'match'],
    ['பிஸ்கட்', 'biscuit'], ['டேபிள்', 'table'], ['பேப்பர்', 'paper'], ['மொபைல்', 'mobile'],
    ['பேனா', 'pen'], ['பேங்க்', 'bank'], ['கேம்', 'game'], ['ஜூஸ்', 'juice'], ['சாக்லேட்', 'chocolate'],
    ['ஷர்ட்', 'shirt'], ['லைட்', 'light'], ['நெட்', 'net'], ['ஹலோ', 'hello'], ['வேன்', 'van'],
    ['ரயில்', 'rail (train)'], ['பல்பு', 'bulb'], ['ஃபேன்', 'fan'],
  ],
  kn: [
    ['ಬಸ್', 'bus'], ['ಕಾರ್', 'car'], ['ಟೀ', 'tea'], ['ಕಾಫಿ', 'coffee'], ['ಪೆನ್', 'pen'], ['ಫೋನ್', 'phone'],
    ['ಟಿವಿ', 'TV'], ['ಟ್ಯಾಕ್ಸಿ', 'taxi'], ['ಡಾಕ್ಟರ್', 'doctor'], ['ಸ್ಕೂಲ್', 'school'], ['ಬಲ್ಬ್', 'bulb'],
    ['ಕೇಕ್', 'cake'], ['ಬಟನ್', 'button'], ['ಟಿಕೆಟ್', 'ticket'], ['ಹೋಟೆಲ್', 'hotel'], ['ಪಾರ್ಕ್', 'park'],
    ['ಕ್ರಿಕೆಟ್', 'cricket'], ['ಬಾಲ್', 'ball'], ['ಬ್ಯಾಟ್', 'bat'], ['ರೇಡಿಯೋ', 'radio'], ['ಸೋಫಾ', 'sofa'],
    ['ಮ್ಯಾಚ್', 'match'], ['ಟ್ರೈನ್', 'train'], ['ಬಿಸ್ಕೆಟ್', 'biscuit'], ['ಟೇಬಲ್', 'table'], ['ಪೇಪರ್', 'paper'],
    ['ಮೊಬೈಲ್', 'mobile'], ['ಬ್ಯಾಂಕ್', 'bank'], ['ಗೇಮ್', 'game'], ['ಲ್ಯಾಂಪ್', 'lamp'], ['ಜ್ಯೂಸ್', 'juice'],
    ['ಚಾಕೊಲೇಟ್', 'chocolate'], ['ಶರ್ಟ್', 'shirt'], ['ನೆಟ್', 'net'], ['ಹಲೋ', 'hello'], ['ಡ್ಯಾನ್ಸ್', 'dance'],
    ['ಫ್ಯಾನ್', 'fan'], ['ಗ್ಯಾಸ್', 'gas'],
  ],
  ur: [
    ['بس', 'bus'], ['کار', 'car'], ['کپ', 'cup'], ['فون', 'phone'], ['ٹیکسی', 'taxi'], ['ڈاکٹر', 'doctor'],
    ['اسکول', 'school'], ['بلب', 'bulb'], ['کیک', 'cake'], ['بٹن', 'button'], ['ٹکٹ', 'ticket'],
    ['ہوٹل', 'hotel'], ['پارک', 'park'], ['کرکٹ', 'cricket'], ['بال', 'ball'], ['بیٹ', 'bat'],
    ['ریڈیو', 'radio'], ['صوفہ', 'sofa'], ['میچ', 'match'], ['ٹرین', 'train'], ['بسکٹ', 'biscuit'],
    ['ٹیبل', 'table'], ['پیپر', 'paper'], ['موبائل', 'mobile'], ['بینک', 'bank'], ['گیم', 'game'],
    ['لیمپ', 'lamp'], ['پین', 'pen'], ['کافی', 'coffee'], ['جوس', 'juice'], ['چاکلیٹ', 'chocolate'],
    ['شرٹ', 'shirt'], ['گیس', 'gas'], ['فلم', 'film'], ['نیٹ', 'net'], ['ہیلو', 'hello'], ['زوم', 'zoom'],
    ['وین', 'van'],
  ],
};
