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
