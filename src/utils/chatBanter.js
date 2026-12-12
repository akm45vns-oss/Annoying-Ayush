// Only match short, direct jabs. A swear word inside a story, compliment,
// complaint or question isn't a reason to roast the person telling it.
const strongInsult = /^(?:bc|mc|bkl|bsdk|b(?:ehen|hen|ehn|en) ?chod|ma+d[ae]r ?chod|bhosdi ?k[ae]|son of a bitch|mother ?fucker|भोसड़ी ?के|बहन ?चोद|मादर ?चोद)$/;

const replies = [
  {
    pattern: /^(?:fu?ck (?:you+|u+|off)|shut the fuck up|stfu)$/,
    lines: [
      'Fuck you too, Meri Jaan 😂 Hisaab barabar.',
      'Achha ji, fuck you too 😂 Ab bata, maine kya kiya?'
    ]
  },
  {
    pattern: /^(?:ch+u+t+i+y*[ae]+|च[ुू]तिय[ाे])$/,
    lines: [
      'Chutiya tu 😂 Aur mujhe pasand bhi kisne kiya tha?',
      'Abe chutiye, meri line mujhe hi bol rahi hai? 😂',
      'Haan, tere pyaar mein hi toh chutiya bana hoon 😂'
    ]
  },
  {
    pattern: /^(?:bhadw[ae]|gaandu|gandu|asshole|bastard|dickhead|bitch|गांडू)$/,
    lines: [
      'Chal be chutiye 😂 Gaali dena maine hi sikhaya tha tujhe.',
      'Hatt be gadhi 😂 Subah se isi ki practice kar rahi thi kya?',
      'Bakchodi band kar, pehle bata kis baat pe gaali padi mujhe 😂'
    ]
  },
  {
    pattern: /^(?:idiot|stupid|dumbass|moron|loser|jerk|kamin[ae]|kameen[ae]|saa?l[ae]|hara+mi|gad+h[ae]|bewakoo?f|bewakuf|कमीने|कमीना|साले|साला|गधा|बेवकूफ)$/,
    lines: [
      'Idiot tu, Sona Babu 😂 Maine toh abhi kuch kiya bhi nahi!',
      'Hatt be gadhi 😂 Pehle khud toh seedhi ho ja.',
      'Badi aayi 😂 Tu bhi kam nautanki nahi hai, Meri Jaan.'
    ]
  }
];

function normalize(text) {
  return text.normalize('NFKC').toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .trim();
}

export function getBanterReply(text, ayushName = 'Ayush', lastReply = '') {
  if (!text || /["“”«»‘😢😭💔]|^\s*'|'\s*$/u.test(text)) return null;
  let phrase = normalize(text).replace(/^(?:abe+|abey|oye+|arey|अरे|अबे) /, '');
  const name = normalize(ayushName);
  if (name && phrase.startsWith(name + ' ')) phrase = phrase.slice(name.length + 1);
  if (name && phrase.endsWith(' ' + name)) phrase = phrase.slice(0, -name.length - 1);

  phrase = phrase
    .replace(/^(?:tu|tum|तू|तुम|you are|youre|you|u r|ur|u) /, '')
    .replace(/^(?:ek|एक|such an?|an?|so) /, '')
    .replace(/^(?:fucking|bloody|bahut|bohot|bahot|bada|बड़ा) /, '')
    .replace(/ (?:hai|hai tu|h|h tu|ho|tu|tum|है|हो|है तू|yaar|be)$/, '');

  if (strongInsult.test(phrase)) return { reply: 'madarchod', reaction: 'annoyed' };

  const group = replies.find(({ pattern }) => pattern.test(phrase));
  if (!group) return null;
  const choices = group.lines.filter(line => line !== lastReply);
  return { reply: choices[Math.floor(Math.random() * choices.length)], reaction: 'annoyed' };
}
