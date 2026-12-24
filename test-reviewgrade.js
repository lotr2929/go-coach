/* Go Coach tests for grading by points and "should I resign?" (reviewgrade.js, coach.js). Run by test.js. */
const assert = require('assert');

module.exports = async function (t) {
  const E = require('./engine.js'), RG = require('./reviewgrade.js'), C = require('./coach.js');
  const P = c => (9 - +c.slice(1)) * 9 + 'ABCDEFGHJ'.indexOf(c[0]);

  await t('review: points lost against the best favourite, for either side', async () => {
    const leads = { E5: -30, C3: -20, G7: -26 }; /* Black's lead after each move */
    const lead = async s => { const i = s.moves[s.moves.length - 1].i, k = Object.keys(leads).find(c => P(c) === i); return leads[k]; };
    const s = E.newState(9), favourites = ['G7', 'C3'].map((c, k) => ({ move: P(c), v: 5 - k }));
    assert.deepStrictEqual(await RG.pointsLost(E, s, P('E5'), favourites, lead), { points: 10, best: P('C3') });
    assert.deepStrictEqual(await RG.pointsLost(E, s, P('C3'), favourites, lead), { points: 0, best: P('C3') });
    s.turn = 2;
    assert.deepStrictEqual(await RG.pointsLost(E, s, P('C3'), [{ move: P('E5'), v: 1 }], lead), { points: 10, best: P('E5') });
    assert.strictEqual(await RG.pointsLost(E, s, P('C3'), favourites, async () => null), null, 'no estimate: graded by the chance of winning');
    assert.deepStrictEqual([0, 3, 5, 12].map(RG.kindOfPoints), ['good', 'slight', 'mistake', 'blunder']);
  });

  await t('should I resign: only when far behind with almost no chance', () => {
    const A = RG.resignAdvice;
    assert.deepStrictEqual([A(9, 36, -37, 0), A(9, 36, -5, .02), A(9, 36, -4, .3), A(9, 36, 6, .9), A(9, 4, -20, .01), A(19, 100, -20, .01)],
      ['resign', 'behind', 'close', 'ahead', 'early', 'behind']);
  });

  await t('coach: "where did I go wrong?" and "should I resign?" are about your game', () => {
    const ask = q => C.reply(q, { n: 9, phase: 'play' });
    for (const q of ['Show me where I went wrong in this game.', 'where did I go wrong?', 'what did I do wrong', 'What was my biggest mistake?', 'why did I lose?', 'what were my mistakes']) assert.strictEqual(ask(q).action, 'review', q);
    for (const q of ['Should I resign?', 'should I give up', 'is it time to resign?']) assert.strictEqual(ask(q).action, 'shouldresign', q);
    assert.strictEqual(ask('When should I resign?').topic, 'resign-when');
    assert.strictEqual(C.reply('Should I resign?', { n: 9 }).topic, 'resign-when', 'no game: the general answer');
    assert.strictEqual(ask('resign').action, 'resign');
    assert.strictEqual(ask('why do I lose every game').topic, 'beginner-mistakes');
  });
};
