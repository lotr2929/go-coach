/* Go Coach tests for understanding typed messages when the coach's rules miss (understand.js, phrases.md). Run by test.js. */
const assert = require('assert');

module.exports = async function (t) {
  const C = require('./coach.js'), U = require('./understand.js'), TX = require('./text.js');
  const r = q => C.reply(q, { n: 9 });

  await t('understand: spelling slips are corrected and said', () => {
    for (const [q, action] of [['histroy', 'history'], ['lesons', 'menu'], ['hnit', 'hint'], ['famus games', 'kifu'], ['undoo', 'undo'], ['show cordinates', 'set'], ['reveiw my game', 'review'], ['tunr off sound', 'set']]) {
      const a = r(q);
      assert.strictEqual(a.action, action, q);
      assert(a.text.startsWith(TX.T('understand.read-as', { words: '' }).split('"')[0]), q + ': the coach should say what it took the message as');
    }
    assert(r('glosary').text.endsWith(TX.T('terms.list')));
  });
  await t('understand: everyday words are not corrected, and messages already understood are left alone', () => {
    for (const q of ['the same name', 'what is this', 'thanks a lot']) assert.strictEqual(U.correct(q), q);
    for (const q of ['ko', 'hint', 'lessons', 'what is a ladder']) assert(!/^\(I took that as/.test(r(q).text), q);
  });
  await t('understand: every choice is understood, and has its button wording', () => {
    for (const f of U.FEATURES) {
      assert(!r(f.say).fallback, f.say);
      assert(TX.has('understand.' + f.id), 'understand.md has no "## ' + f.id + '"');
    }
  });
  await t('understand: every way of asking in phrases.md does something, under a known heading', () => {
    const ids = U.FEATURES.map(f => f.id);
    const data = require('./text-data.js').en;
    for (const k of Object.keys(data)) if (k.startsWith('phrases.')) assert(ids.includes(k.slice(8)), 'phrases.md: "## ' + k.slice(8) + '" is not a request the coach knows (' + ids.join(', ') + ')');
    assert(U.phrases().length >= 20);
    for (const p of U.phrases()) {
      assert(!r(p.phrase).fallback, 'phrases.md: "' + p.phrase + '" is not understood');
      assert(!r('um ' + p.phrase + ' um').fallback, 'phrases.md: "' + p.phrase + '" is not understood inside a longer message');
    }
    assert.strictEqual(r('i am stuck').action, 'hint');
    assert.strictEqual(r('oops').action, 'undo');
    assert.strictEqual(r('classes').action, 'menu');
  });
  await t('understand: when nothing fits, the coach offers one to three choices that are understood', () => {
    for (const q of ['asdf qwerty', 'blah blah', 'same again', 'the names of things']) {
      const a = r(q);
      assert(a.fallback, q);
      assert.strictEqual(a.text, TX.T('coach.fallback'));
      assert(a.suggest.length >= 1 && a.suggest.length <= 3, q);
      for (const c of a.suggest) { assert(c.label && !/^\[/.test(c.label)); assert(!r(c.say).fallback, c.say); }
    }
    assert.deepStrictEqual(r('asdf').suggest.map(c => c.id), ['lessons', 'rules', 'commands']);
    assert.strictEqual(r('xyz games thing').suggest[0].id, 'kifu');
  });
};
