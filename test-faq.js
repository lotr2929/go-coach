/* Go Coach — tests for the coach's questions and answers (faq.js, docs/text/en/faq.md). Run by test.js. */
const assert = require('assert');
const C = require('./coach.js'), FAQ = require('./faq.js'), TX = require('./text.js');
module.exports = async function (t) {
  const ask = (q, extra) => C.reply(q, Object.assign({ n: 9 }, extra));
  await t('faq: every question has an answer', () => {
    for (const id of FAQ.IDS) assert(TX.has('faq.' + id), 'faq.md has no "## ' + id + '"');
    for (const k of Object.keys(require('./text-data.js').en).filter(k => k.startsWith('faq.'))) assert(FAQ.IDS.includes(k.slice(4).replace(/\.more$/, '')), k + ' in faq.md belongs to no question in faq.js');
  });
  await t('faq: questions put in different ways find their answer', () => {
    const cases = {
      'monte-carlo': ['Tell me more about the Monte Carlo method?', 'What is Monte Carlo?', 'How is the score estimated?', 'how does the computer decide'],
      'is-ai': ['Are you an AI?', 'does go coach use AI', 'are you human'],
      'computer-strength': ['How strong is the computer?', "what is the computer's rank"],
      grade: ['how does the ranking work?', 'what is my ranking', 'How do I build my ranking?', 'How does my grade work?', 'what is the go coach grade'],
      'go-bodies': ['Is there an international body for Go? If not, which Go body is the most influential?', 'what is the IGF', 'who governs go'],
      'grade-credible': ['How can you be sure your kyu ranking is credible?', 'is my grade accurate', 'is the go coach grade an official rank'],
      'how-to-use': ['How do I use the app?', 'how does this app work', 'what can you do'],
      'score-bar': ['What does the score +4.8 mean?', 'What is the score bar?', 'Why does the empty board show White +3.2?', 'why is white ahead before the first stone'],
      counting: ['How do you count the score in Go? Can you count along the way?', 'Can you count along the way?', 'how is a game scored', 'how do I win?'],
      /* how to open each mode: the welcome tells the player to ask this (Boon, 24 Dec 2026) */
      'open-puzzles': ['How do I open the Puzzles mode?', 'how do I open puzzles', 'How do I start a puzzle?', 'how do I leave puzzles', 'How do I open the Puzzles modes?'],
      'open-coach': ['How do I open the Coach mode?', 'how do I switch to coach mode', 'How can I turn off Coach mode?'],
      'open-play': ['How do I open Play mode?', 'how do I get back to play mode'],
      'switch-sides': ['How do I switch sides?', 'how can I change my colour', 'How do I play as White?', 'can I play White?'],
      offline: ['Does it work offline?', 'how do I install the app'],
      'first-player': ['Who goes first?', 'Why does black play first?', 'which colour starts'],
      'game-end': ['How does the game end?', 'when is the game over'],
      'who-won': ['Who won?', 'how do you decide the winner'],
      'dead-stones': ['How do I know if a group is dead?', 'how are dead stones removed at the end'],
      'rules-sets': ['Japanese or Chinese rules?', 'which rules does go coach use', 'What other rule systems are there? Japanese? Korean? International?', 'what are the AGA rules'],
      'board-size': ['Which board size should I start with?', 'why 19x19', 'what is the difference between 9×9 and 19×19'],
      'move-stone': ['Can I move a stone after it is placed?'],
      'edge-play': ['Can I play on the edge?'],
      'capture-own': ['Can I capture my own stones?'],
      draw: ['Can a game be a draw?', 'what is jigo'],
      'pass-when': ['When should I pass?', 'should i pass'],
      'resign-when': ['When should I resign?', 'is it rude to resign'],
      'run-out': ['What if I run out of stones?'],
      'beginner-mistakes': ['Why do I keep losing?', 'common beginner mistakes'],
      improve: ['How do I get better?', 'how can I improve', 'how should I study'],
      'attack-defend': ['Should I attack or defend?'],
      'weak-group': ['What do I do with a weak group?'],
      'big-points': ['Where are the big points?'],
      reading: ['How do I read ahead?'],
      'count-during': ['How do I count during the game?'],
      invasion: ['When should I invade?', 'what is a reduction'],
      shodan: ['How long does it take to reach shodan?', 'how long to learn go'],
      'game-length': ['How long does a game take?'],
      etiquette: ['What is Go etiquette?'],
      'hold-stone': ['How do I hold a stone?'],
      equipment: ['What are go stones made of?', 'where can I buy a go set'],
      names: ['What is baduk?', 'Why is it called Go?'],
      alphago: ['What is AlphaGo?', 'tell me about move 37'],
      'go-chess': ['Is Go harder than chess?'],
      'how-many-play': ['How many people play Go?'],
      'best-players': ['Who is the best Go player?', 'who is lee sedol'],
      'play-online': ['Can I play online?', 'can I play against a friend'],
      clubs: ['Is there a go club near me?'],
      books: ['What books should I read?']
    };
    for (const [id, qs] of Object.entries(cases)) for (const q of qs) assert.strictEqual(ask(q).topic, id, '"' + q + '"');
    assert.deepStrictEqual(Object.keys(cases).sort(), FAQ.IDS.slice().sort(), 'every question needs a test here');
  });
  await t('faq: tell me more, and requests are not taken over', () => {
    assert(/How the Monte Carlo method works/.test(ask('Tell me more about the Monte Carlo method?').text));
    assert(/How the Monte Carlo method works/.test(ask('tell me more', { topic: 'monte-carlo' }).text));
    assert(/More detail about what/.test(ask('tell me more', { topic: 'books' }).text), 'no longer answer: ask what about');
    const acts = { 'pass': 'pass', 'resign': 'resign', 'hint': 'hint', 'undo': 'undo', 'show me': 'showme', 'play it out': 'showme', 'am I winning?': 'analyse',
      'who is winning': 'analyse', 'review my game': 'review', 'show my mistakes': 'review', 'new game 13x13': 'new', 'start a 19x19 game as white': 'new',
      'am I in danger?': 'weak', 'play both sides': 'both', 'why did you play there?': 'why', 'famous games': 'kifu' };
    for (const [q, a] of Object.entries(acts)) assert.strictEqual(ask(q).action, a, '"' + q + '"');
    const miss = ask('banana bread recipe');
    assert(miss.unanswered && /outside the scope of my programming/.test(miss.text) && /send a copy of it to the developer/.test(miss.text), 'unanswered: the offer to send it on');
    assert(!ask('what is ko?').unanswered && !ask('hint').unanswered);
    for (const q of ['what is ko?', 'How is it scored?', 'what is a ladder', 'do my stones have enough liberties?']) assert(!FAQ.IDS.includes(ask(q).topic), '"' + q + '" is not a question for faq.js');
  });
};
