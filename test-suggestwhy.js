/* Go Coach tests for the line under each suggested move A to E (suggestwhy.js). Run by test.js (node test.js runs everything). */
const assert = require('assert');

module.exports = async function (t) {
  const E = require('./engine.js'), SW = require('./suggestwhy.js');
  const P = c => (9 - +c.slice(1)) * 9 + 'ABCDEFGHJ'.indexOf(c[0]);

  await t('suggestions: each move gets its own explanation, compared with A', async () => {
    const s = E.newState(9);
    const picks = ['E5', 'C3', 'D4', 'C5'].map(P);
    const ls = await SW.lines(E, s, picks, 1, 1, { ms: 60 });
    assert.strictEqual(ls.length, 4);
    assert(/centre point/.test(ls[0]), ls[0]);
    assert(/3-3 point of the lower left corner/.test(ls[1]), ls[1]);
    assert(/4-4 point of the lower left corner/.test(ls[2]), ls[2]);
    assert(/left side/.test(ls[3]), ls[3]);
    assert.strictEqual(new Set(ls.map(l => l.split('.')[0])).size, 4, 'the four lines should differ');
    for (const l of ls.slice(1)) assert(/than A|as well as A/.test(l), l);
  });

  await t('suggestions: shapes next to a stone are named', () => {
    const s = E.newState(9);
    s.board[P('E5')] = 1; s.board[P('C3')] = 2;
    assert(/one-point jump from your stone at E5/.test(SW.what(E, s, P('E7'), 1, 1)));
    assert(/diagonal step from your stone at E5/.test(SW.what(E, s, P('F6'), 1, 1)));
    assert(/touches White’s stone at C3/.test(SW.what(E, s, P('C4'), 1, 1)));
  });
};
