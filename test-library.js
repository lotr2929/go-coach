/* Go Coach — tests for the library search (library.js, docs/text/en/library.md). Run by test.js. */
const assert = require('assert');
const C = require('./coach.js'), L = require('./library.js'), TX = require('./text.js');
module.exports = async function (t) {
  const ask = (q, extra) => C.reply(q, Object.assign({ n: 9 }, extra));
  await t('library: every article has a bold title and paragraphs', () => {
    assert(L.IDS.length >= 25, 'the library has ' + L.IDS.length + ' articles');
    for (const id of L.IDS) { const lines = TX.T('library.' + id).split('\n'); assert(/^\*\*.+\*\*$/.test(lines[0]), id + ': the first line must be a **bold** title'); assert(lines.slice(1).join('').trim(), id + ': no text'); }
  });
  await t('library: questions find the right article', () => {
    const cases = { 'how do I win a capturing race': 'race', 'what is a ladder breaker': 'ladder', 'what is a ko threat': 'ko', 'is a square four alive': 'eyeshapes',
      'which eye shapes live': 'eyeshapes', 'what is the 3-3 point': 'opening', 'what is fischer time': 'time', 'what are some go proverbs': 'proverbs',
      'what is a throw-in': 'snapback', 'what is katago': 'computers', 'what is double sente in the endgame': 'endgame', 'when was the nihon ki-in founded': 'history' };
    for (const [q, id] of Object.entries(cases)) assert.strictEqual(ask(q).topic, 'library.' + id, '"' + q + '"');
  });
  await t('library: questions about the app find the help (help.md)', () => {
    assert(L.HELP.length >= 20, 'the help has ' + L.HELP.length + ' pages');
    for (const id of L.HELP) assert(/^\*\*.+\*\*$/.test(TX.T('help.' + id).split('\n')[0]), id + ': the first line must be a **bold** title');
    const cases = { 'What is Coach mode?': 'modes', 'what is play mode': 'modes', 'How do I start a puzzle?': 'puzzles', 'what does the clear button do': 'clear', 'what is the streak': 'puzzles', 'what is the refresh button': 'updates',
      'what are the letters A to E on the board': 'suggestions', 'how do I save a game': 'save', 'where are my saved games': 'save', 'how do I make the text bigger': 'settings',
      'what is the metal board': 'board', 'how do I sign in': 'account', 'what is the envelope for': 'messages', 'what does the territory tab show': 'territory',
      'what are the coloured boxes on the shapes tab': 'shapes', 'what does the auto button do': 'kifu', 'how do I make the chat full screen': 'chat',
      'how do I get the latest version': 'updates', 'what does Go Coach send over the internet': 'privacy', 'where do I see the prisoners': 'counts', 'what are the numbers at the top of the board': 'counts',
      'how do I set up a position': 'setup', 'how do I review my game': 'review', 'what does the undo triangle do': 'undo', 'how do I change the board size': 'new-game' };
    for (const [q, id] of Object.entries(cases)) assert.strictEqual(ask(q).topic, 'library.help.' + id, '"' + q + '"');
    assert(/Go Coach's help/.test(ask('What is Coach mode?').text));
    for (const q of ['what does undo do', 'what does new game do', 'what is the undo button', 'how does save work']) assert(!ask(q).action, '"' + q + '" explains, and does not press the button');
    assert.strictEqual(ask('undo').action, 'undo'); assert.strictEqual(ask('new game').action, 'new');
    assert(/^\*\*Play mode and Coach mode/.test(ask('tell me more', { topic: 'library.help.modes' }).text));
    assert.strictEqual(ask('Could you teach me the basics of Go?').action, 'rules', 'a request phrased as a question is still carried out');
  });
  await t('library: tell me more gives the whole article; nothing is made up', () => {
    const race = ask('how do I win a capturing race').text;
    assert(/From the Go Coach library/.test(race) && race.split('\n\n').length <= 3, 'one paragraph first');
    const whole = ask('tell me more', { topic: 'library.race' }).text;
    assert(whole.length > race.length && /outside liberties/.test(whole) && /An eye is worth a lot/.test(whole));
    assert(/^\*\*The ladder/.test(ask('tell me more', { topic: 'ladder' }).text), 'after a Go term, the library article');
    assert(/^\*\*The ladder/.test(ask('tell me more about ladders').text));
    for (const q of ['banana bread recipe', 'what is the weather today', 'asdf qwer', 'I like turtles', 'my cat likes go']) assert(!/library/.test(ask(q).topic || ''), '"' + q + '" must not get a library answer');
    assert(/^A false eye/.test(ask('what is a false eye').text), 'a named shape keeps its own answer');
    assert.strictEqual(ask('let me choose White\'s moves').action, 'both', 'requests are not questions');
  });
};
