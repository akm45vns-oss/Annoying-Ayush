/**
 * Ayush AI Personality & Intelligent Offline Fallback Engine
 * Provides context-aware romantic responses and character reactions
 * when offline or when no AI API key is configured.
 */

import { formatDialogue } from './dialoguePools.js';
import { getBanterReply } from './chatBanter.js';

// Categorized fallback dialogue patterns
const FALLBACK_CATEGORIES = {
  jokes: [
    "Why did my phone turn pink? It saw your name light up and blushed. 😳",
    "Tum aur Wi-Fi mein kya farak hai? Wi-Fi ke bina reh lunga, tumhare bina nahi! 😂",
    "I tried to send you a hug by post. The envelope won’t let go of me. 🧸"
  ],
  compliments: [
    "Meri Jaan, tumhari smile dekh ke mera poora din ban jaata hai. 💕",
    "{gfName}, you make even a boring day feel like a date. 🥰",
    "Sona Babu, tum jis tarah chhoti chhoti baatein yaad rakhti ho, that’s my favourite thing about you. ❤️"
  ],
  veryHappy: [
    'Areeee meri kida!! Ab toh party banti hai!',
    'Meri hippopotamus!! Itna khush hoon na abhi, kya batau!',
    'Yayyy elephant!! Idhar aao, ek bada sa hug!',
    'Mere pyar Si butterfly!! Aaj toh smile hi nahi ruk rahi!',
  ],
  missYou: [
    'Meri Jaan, tumhari hi yaad aa rahi thi.',
    "Arey, idhar aao. Virtual hug le lo, phir batao kya hua.",
    "I miss you more! Every single second without you is completely boring. ❤️",
    "Look at your screen... that's me sending 1,000 warm cuddles right to your heart! 🧸💕",
  ],
  annoying: [
    "Haan, thoda annoying hoon. Par tum bhi mujhe miss karogi!",
    "Hey! That's '{ayushName}, your favorite human nuisance' to you! 😜",
    "Complain all you want, {gfName}, you're officially stuck with me forever! 🥰",
    "I'm not annoying, I'm just passionately dedicated to keeping you entertained! 😂✨",
  ],
  loveYou: [
    "I love you 10,000x more than code, pixels, or words could ever express! 💖",
    "One sweet message from you and I'm grinning at my screen like a dork. 😳❤️",
    "Catch! That's infinite love beamed directly into your hands! 💌✨",
    "You're my today, my tomorrow, and my absolute favorite person in the universe. 🥰",
  ],
  whatDoing: [
    "Waiting for my favourite person to give me some attention. I've been standing here looking cute all day 😂",
    "Thinking about you... and planning my next 50 jokes to make you smile! 😜",
    "Practicing my best cartoon poses so I look handsome when you open this app! 🕺✨",
  ],
  sadOrStressed: [
    "Hey, come here for a virtual hug. ❤️ You don't have to pretend to be okay with me. Want to tell me what's bothering you?",
    "Take a deep breath, my love. Whatever happened today, you're capable of anything and I'm right beside you. 🌸",
    "Sending you infinite blankets, hot tea, and cozy vibes. I'm always on your team, {gfName}! 🧸💖",
  ],
  greetings: [
    'Kuchu Kuchu, kya kar rahi ho?',
    'Sona Babu, kaisa tha aaj ka din?',
    "Arey {gfName}, aa gayi tum! Kya plan hai aaj ka? 🥰",
    "Look who decided to grace my screen with their beauty! What's on your mind? ✨",
    "Finally! I was getting lonely standing here in 3D! 😜💕",
  ],
  kissesAndHugs: [
    "MWAHHH! 💋 100 kisses delivered straight to your cheeks!",
    "Virtual hug locked in! Squeeeeze! Don't let go! 🧸❤️",
    "Cuddling right next to you now. Warm and safe. 🥰🌸",
  ],
  general: [
    "You always know how to make me smile through a screen, {gfName}. 🥰",
    "Achha, ab properly batao kya hua. Main sun raha hoon. 👂✨",
    "Haan, batao kya scene hai? Main sun raha hoon. 💖",
    "Haha you're too cute! Keep chatting with me, I love hearing from you. 🌸",
  ],
};

/**
 * Detect the appropriate character animation reaction based on message content
 */
export function detectCharacterReaction(text = '') {
  const lower = text.toLowerCase();
  if (lower.includes('kiss') || lower.includes('mwah') || lower.includes('😘') || lower.includes('💋')) {
    return 'kiss';
  }
  if (lower.includes('hug') || lower.includes('cuddle') || lower.includes('hold you') || lower.includes('snuggle') || lower.includes('blanket') || lower.includes('🧸')) {
    return 'hug';
  }
  if (lower.includes('blush') || lower.includes('cute') || lower.includes('pretty') || lower.includes('gorgeous') || lower.includes('dork') || lower.includes('flustered') || lower.includes('😳')) {
    return 'blush';
  }
  if (lower.includes('haha') || lower.includes('annoying') || lower.includes('tease') || lower.includes('joke') || lower.includes('😂') || lower.includes('😜') || lower.includes('mission accomplished')) {
    return 'laugh';
  }
  return 'happy';
}

/**
 * Generate an offline fallback response based on user input keywords
 */
export function generateOfflineFallback(userText = '', gfName = 'Babe', ayushName = 'Ayush', lastReply = '') {
  const banter = getBanterReply(userText, ayushName, lastReply);
  if (banter) return { ...banter, isOfflineFallback: true };

  const lower = userText.toLowerCase().trim();
  let pool = FALLBACK_CATEGORIES.general;

  if (/\b(joke|jokes|chutkula)\b/.test(lower)) {
    pool = FALLBACK_CATEGORIES.jokes;
  } else if (/\b(compliment|compliments|tareef|tarif)\b/.test(lower)) {
    pool = FALLBACK_CATEGORIES.compliments;
  } else if (['extremely happy', 'so happy', 'super happy', 'really happy', 'best day', 'great news', 'got selected', 'i passed', 'we did it', 'got the job', 'finally done', 'yay'].some((phrase) => lower.includes(phrase))) {
    pool = FALLBACK_CATEGORIES.veryHappy;
  } else if (lower.includes('miss') || lower.includes('where are you') || lower.includes('wish you were here') || lower.includes('lonely')) {
    pool = FALLBACK_CATEGORIES.missYou;
  } else if (lower.includes('annoy') || lower.includes('stop') || lower.includes('dork') || lower.includes('shut up') || lower.includes('irritating')) {
    pool = FALLBACK_CATEGORIES.annoying;
  } else if (lower.includes('love') || lower.includes('adore') || lower.includes('cute') || lower.includes('sweet') || /\b(romantic|marry|date)\b/.test(lower)) {
    pool = FALLBACK_CATEGORIES.loveYou;
  } else if (lower.includes('what are you doing') || lower.includes('wyd') || lower.includes('what r u doing') || lower.includes('doing')) {
    pool = FALLBACK_CATEGORIES.whatDoing;
  } else if (lower.includes('sad') || lower.includes('stress') || lower.includes('tired') || lower.includes('cry') || lower.includes('bad day') || lower.includes('hurt') || lower.includes('exhausted') || /\b(hungry|sleepy|headache)\b/.test(lower)) {
    pool = FALLBACK_CATEGORIES.sadOrStressed;
  } else if (/\b(hi|hii+|hello|hey|yo|morning|night)\b/.test(lower)) {
    pool = FALLBACK_CATEGORIES.greetings;
  } else if (lower.includes('kiss') || lower.includes('hug') || lower.includes('cuddle') || lower.includes('snuggle')) {
    pool = FALLBACK_CATEGORIES.kissesAndHugs;
  }

  const choices = pool.map(line => formatDialogue(line, gfName, ayushName))
    .filter(line => line !== lastReply);
  const reply = choices[Math.floor(Math.random() * choices.length)];
  const reaction = pool === FALLBACK_CATEGORIES.jokes ? 'laugh'
    : pool === FALLBACK_CATEGORIES.compliments ? 'blush'
    : detectCharacterReaction(reply);

  return {
    reply,
    reaction,
    isOfflineFallback: true
  };
}
