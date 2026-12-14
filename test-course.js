/* Go Coach tests for the Basic course (lessons.js STEPS, its new lessons, coach.js LESSON_IDS). Run by test.js. */
const assert = require('assert');

module.exports = async function (t) {
  const E = require('./engine.js'), LS = require('./lessons.js'), C = require('./coach.js');

  await t('lessons: every lesson sits once in the Basic course or after it, in menu order', () => {
    const ids = LS.COURSE.concat(LS.EXTRA);
    assert.deepStrictEqual(ids.slice().sort(), LS.list.map(L => L.id).sort(), 'a lesson is missing from the course and the extras, or listed twice');
    assert.deepStrictEqual(LS.list.map(L => L.id), ids, 'the list must follow the course order');
    assert.deepStrictEqual(C.LESSON_IDS, ids, 'coach.js LESSON_IDS must follow the menu order');
    assert.strictEqual(LS.STEPS.length, 5);
    assert.deepStrictEqual(LS.placeOf('aim'), { step: 2, pos: 0, of: 5, at: 8 });
    assert.strictEqual(LS.placeOf('eyes'), null);
    assert.strictEqual(C.reply('Course', { n: 9 }).action, 'course');
    for (const q of ['Step 3', 'Goto step 3.', 'go to step 3']) assert.deepStrictEqual([C.reply(q, { n: 9 }).action, C.reply(q, { n: 9 }).arg], ['step', { n: 3 }], q);
    assert.strictEqual(C.reply('lesson 12', { n: 9 }).arg.id, LS.list[11].id, '"lesson 12" must open the twelfth lesson in the menu');
  });
  await t('the Basic course: the invader is captured and the counting quiz adds up', () => {
    const L = LS.list.find(l => l.id === 'invade'), s = LS.setup(L);
    const [a, b, c] = L.solution.map(([x, y]) => LS.P(9, x, y));
    const r = LS.handle(L, s, a);
    assert.strictEqual(r.status, null);
    assert.strictEqual(r.ev.reply, LS.P(9, 1, 8), 'White answers by running to B1: the learner never plays twice in a row');
    assert.strictEqual(s.turn, 1, 'Black to play again after White’s answer');
    assert.strictEqual(LS.handle(L, s, b).status, null);
    assert.strictEqual(LS.handle(L, s, c).status, 'win');
    const fin = l => { const x = LS.list.find(q => q.id === l); return { x, sc: E.scoreArea(9, LS.setup(x).board) }; };
    const sco = fin('scoring');
    assert.deepStrictEqual([sco.sc.black, sco.sc.white], [45, 36], 'the finished game: Black 45, White 36');
    assert.strictEqual(sco.x.options[sco.x.answer], 'Black by 9');
    const q = LS.list.find(l => l.id === 'count'), cs = LS.setup(q), dead = LS.P(9, 2, 7);
    assert.strictEqual(cs.board[dead], 2, 'the dead white stone is on the board');
    cs.board[dead] = 0; /* taken off at the count */
    const sc = E.scoreArea(9, cs.board);
    assert.strictEqual(sc.black - (sc.white + 6.5), 1.5);
    assert.strictEqual(q.options[q.answer], 'Black by 1.5');
    const p = LS.list.find(l => l.id === 'pass');
    assert(/^No/.test(p.options[p.answer]));
  });
};
