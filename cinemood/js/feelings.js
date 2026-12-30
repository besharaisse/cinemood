/* Turns a sentence like "tired but I want to laugh" into six mood levels.

   This is a small naive Bayes text classifier. It learns from the example
   phrases below by counting which words turn up under which mood. A word that
   mostly appears under one mood is strong evidence for it. "tests/feelings.test.js"
   checks it on phrases it was not trained on. */

const EXAMPLES = {
  action: `hyped and full of energy|I want explosions and car chases|something loud and fast|give me adrenaline|pumped up after the gym|big epic battle|fight scenes and stunts|I feel restless and need excitement|thrilling adventure with heroes|I want to feel powerful|superhero mission to save the world|bored and need something exciting|angry and want to see things blow up|wild ride full of speed|I'm wired and can't sit still|an intense chase|badass fighters|blockbuster for the big screen|frustrated and need to let off steam|ready for an adventure|guns, swords and martial arts|energetic Friday night|something epic|fast paced and explosive|I want to punch something|I want a big loud battle|car chase with explosions|full of adrenaline and energy|restless energy to burn|I'm pumped and hyped|fast cars and big stunts|heroes who fight|an epic adventure|angry and need to punch things|exciting fight to save the world|loud blockbuster action|I need speed and excitement|give me action|a powerful hero on a mission|wild stunts and explosions|too wired to sleep so give me adrenaline|frustrated and angry|sword fight on a big adventure|I have so much energy|hyped for a superhero battle|exciting and fast|guns and explosions|pumped for an epic fight|martial arts fights|adventure and excitement`,
  romantic: `I'm in love|date night with my girlfriend|date night with my boyfriend|anniversary with my wife|missing my crush|I want butterflies|sweet kisses and flirting|lonely and wishing for a love story|a passionate romance|swoon over a couple|feeling flirty|just started dating someone|valentine's evening with my husband|wedding season has me dreamy|a love letter kind of night|falling for someone new|two people falling in love|heartbroken after a breakup|dreamy and romantic|cuddle up with my partner|I miss my ex|soulmates who find each other|chemistry and longing|candles, wine and a kiss|I want to believe in love|a love story|I want to fall in love|romantic date night|dating someone new|kisses and butterflies|I have a crush|lonely and longing for love|flirting and chemistry|cuddle with my girlfriend|cuddle with my husband|a passionate kiss|a couple falling for each other|just got married and in love|breakup and a broken heart|missing my boyfriend|missing my girlfriend|dreamy love letter|a wedding romance|swoon and butterflies|soulmates in love|I love my wife|wine and a romantic evening|valentine's date|flirty romance|my partner and I want romance`,
  comedy: `I want to laugh|make me laugh until I cry|something silly and stupid|cheer me up|I need a good laugh|stressed and need something light|funny jokes|goofy mood with my friends|had a bad day and want something funny|giggles and nonsense|party night with friends|hilarious please|something easy and lighthearted|I want to switch my brain off|feeling playful|ridiculous humor|work was stressful so keep it light|happy and silly|in a good mood|fun for a group|sarcastic and witty|drunk with friends|laugh out loud|burnt out and want easy fun|a joke every minute|something funny|I want to laugh with friends|silly jokes|light and easy fun|stressed so make me laugh|cheer me up with something silly|hilarious and stupid|a fun party|bad day at work and need to laugh|goofy humor|witty jokes|playful and fun|good mood and want jokes|funny and light|burnt out from work and need a laugh|laughing with my friends|a ridiculous party|easy funny comedy|something light to relax|giggle at stupid jokes|happy and want fun|stressful week so nothing heavy|lighthearted fun|comedy please|laugh at something ridiculous|chill and relaxed|a chill night with friends|relax and chill|bored and want fun`,
  suspense: `keep me guessing|a mystery to solve|edge of my seat|I want a twist ending|something clever and tense|mind bending puzzle|feeling curious|who did it|detective hunting a killer|paranoid and suspicious|a smart thriller|I want to think|dark secrets and lies|crime investigation|make me question everything|nervous tension|focused and want something complicated|a psychological game|conspiracy and betrayal|gripping from start to finish|can't trust anyone|feeling sharp and analytical|clues and plot twists|intrigued by a cold case|confuse me in a good way|a clever mystery|a tense thriller|I want plot twists|a detective solving a crime|killer on the loose and clues to solve|smart and complicated|a puzzle that makes me think|secrets and betrayal|curious and want a mystery|edge of my seat tension|who is the killer|crime and conspiracy|a clever twist|guessing until the end|psychological thriller|suspicious of everyone|a detective with dark secrets|make me think|gripping crime mystery|tense and nervous|a case to solve|lies and twists|a smart detective puzzle|mysterious and tense|I'm curious and focused`,
  horror: `scare me|I want to be terrified|ghosts and haunted houses|creepy and disturbing|halloween night|something spooky|give me nightmares|monsters in the dark|demons and possession|jump scares|blood and gore|I want to scream|zombies|dark and sinister|eerie and unsettling|freak me out|horror movie sleepover|evil spirits|a cursed house|home alone and feeling brave|frighten me|slasher in the woods|vampires and witches|chills down my spine|really scary|something scary|terrify me|a haunted house with ghosts|monsters and demons|creepy ghosts|spooky halloween|I want to be scared|zombies and vampires|a scary slasher|blood and monsters|dark and creepy|evil demons|nightmares and screaming|spooky and eerie|jump scares that make me scream|possessed by an evil spirit|a cursed haunted place|horror please|gory and scary|frightening monsters|creepy woods at night|brave enough for something terrifying|a spooky sleepover|sinister and disturbing|scary ghosts`,
  heartfelt: `I need a good cry|feeling sad|I miss my family|something wholesome and warm|comfort me|homesick|I want to feel hopeful|tired and want something gentle|nostalgic for childhood|something inspiring|emotional and tender|movie with my mom|movie with my kids|I feel lost and need meaning|uplifting story|down and want a hug|cozy rainy sunday|friendship and family|overwhelmed and need comfort|exhausted and need something soft|proud and grateful|grieving someone|sick in bed under a blanket|touching and beautiful|make me cry happy tears|I'm sad and need comfort|a warm hug|something cozy and gentle|I want to cry|tired and need comfort|exhausted and want something cozy|I miss my mom|family movie with the kids|hopeful and uplifting|warm and wholesome|feeling down|nostalgic and warm|childhood memories|an emotional family story|inspiring and hopeful|sad and homesick|soft and gentle comfort|lost and need hope|crying happy tears|beautiful and touching friendship|tired and sad|rainy day under a blanket|overwhelmed and tired|grateful for my family|an uplifting friendship|anxious and need comfort|worried and anxious|rough week and need a hug|lonely and need comfort|calm and peaceful`
};

const FILLER = new Set("a an and am are as at be been but by can do for from get give had has have i id im in is it its just kind like make me my need of on or please really so some someone something that the them then there this to too up us want was we were who will with would you your feel feeling mood movie film night tonight after out story watch see thing someone kinda very bit little".split(" "));
const NEGATORS = new Set(["not", "no", "dont", "never", "without", "nothing", "isnt", "cant", "hate", "avoid", "less"]);

// "laughing", "laughs" and "laugh" should count as one word.
function stem(word) {
  return word.replace(/(ies)$/, "y").replace(/(ing|edy|ed|ly|es|s|y|e)$/, (end, _, at) => (at >= 3 ? "" : end));
}

// Splits text into words. Words soon after "not" are marked as unwanted.
function readWords(text) {
  const found = [];
  text.toLowerCase().replace(/['’]/g, "").split(/[.,;!?]|\bbut\b/).forEach(part => {
    let negatedFor = 0;
    part.split(/[^a-z]+/).filter(Boolean).forEach(word => {
      if (NEGATORS.has(word)) { negatedFor = 3; return; }
      if (FILLER.has(word)) return;
      found.push({ word, stem: stem(word), wanted: negatedFor <= 0 });
      negatedFor -= 1;
    });
  });
  return found;
}

// Returns a Map: word -> six numbers. Above zero means "more likely under this mood".
function trainFeelings(examples) {
  const moods = Object.keys(examples);
  const counts = new Map();
  const totals = moods.map(() => 0);
  moods.forEach((mood, i) => examples[mood].forEach(phrase =>
    // "can't sit still" should teach "sit still", so training ignores negation
    readWords(phrase).forEach(({ stem: s }) => {
      if (!counts.has(s)) counts.set(s, moods.map(() => 0));
      counts.get(s)[i] += 1;
      totals[i] += 1;
    })));
  const smooth = 0.25; // stops a word seen once from being treated as certain
  const model = new Map();
  counts.forEach((row, s) => {
    const logs = row.map((n, i) => Math.log((n + smooth) / (totals[i] + smooth * counts.size)));
    const middle = logs.reduce((a, b) => a + b, 0) / logs.length;
    model.set(s, logs.map(n => n - middle));
  });
  return model;
}

// Returns { mix, heard }, or null when none of the words are known.
function readFeeling(text, model) {
  const known = readWords(text).filter(w => model.has(w.stem));
  if (known.length === 0) return null;
  const scores = [0, 0, 0, 0, 0, 0];
  known.forEach(w => model.get(w.stem).forEach((n, i) => { scores[i] += w.wanted ? n : -2 * Math.max(0, n); }));
  const top = Math.max(...scores);
  // Half strength lets a second mood show through instead of one mood taking all.
  const mix = scores.map(n => Math.round(Math.exp((n - top) / 2) * 90 / 5) * 5).map(n => (n < 40 ? 0 : n));
  const heard = known.map(w => ({ word: w.word, wanted: w.wanted, mood: model.get(w.stem).indexOf(Math.max(...model.get(w.stem))) }));
  return { mix, heard };
}

const PHRASES = Object.fromEntries(Object.entries(EXAMPLES).map(([mood, text]) => [mood, text.split("|")]));
const FEELINGS = trainFeelings(PHRASES);

// Some messages need a person, not a film.
const needsSupport = text => /\b(suicid\w*|kill(ing)? myself|end(ing)? my life|want to die(?! laughing)|wanna die(?! laughing)|hurt(ing)? myself|self[- ]harm\w*)\b/i.test(text);

if (typeof module !== "undefined") module.exports = { PHRASES, FEELINGS, readWords, trainFeelings, readFeeling, needsSupport };
