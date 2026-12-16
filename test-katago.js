/* Go Coach tests: KataGo's inputs (kataboard.js) and search (katasearch.js). The inputs were checked against KataGo itself
   (tools/katago/check-kataboard.py); these tests keep the basics from breaking. Run by test.js. */
const assert = require('assert');
const K = require('./kataboard.js'), S = require('./katasearch.js');
const n = 9, N = 81, P = (x, y) => y * n + x;
function pos(black, white, turn) {
  const b = new Int8Array(N);
  for (const [x, y] of black) b[P(x, y)] = 1;
  for (const [x, y] of white) b[P(x, y)] = 2;
  return { n, board: b, ko: -1, turn: turn || 1, komi: 6.5, moves: [], prev: [] };
}
module.exports = async t => {
  await t('KataGo inputs: the empty board', () => {
    const f = K.features(pos([], []), true);
    assert.strictEqual(f.spatial.length, 22 * N); assert.strictEqual(f.global.length, 19);
    assert.strictEqual(f.spatial.slice(0, N).reduce((a, b) => a + b, 0), N); /* plane 0: on the board */
    assert(Math.abs(f.global[5] + 6.5 / 20) < 1e-6); /* Black to play gives the komi away */
  });
  await t('KataGo inputs: a working ladder is marked, a broken one is not', () => {
    /* White C7 in atari (Black B7, C8, D7, B6): running to C6 leaves two liberties, and the ladder down to the bottom right works. */
    const p = pos([[1, 2], [2, 1], [3, 2], [1, 3]], [[2, 2]], 2);
    let sp = K.features(p, true).spatial;
    assert.strictEqual(sp[14 * N + P(2, 2)], 1, 'the ladder works');
    p.board[P(7, 7)] = 2; /* a White stone on the ladder's path breaks it */
    sp = K.features(p, true).spatial;
    assert.strictEqual(sp[14 * N + P(2, 2)], 0, 'the ladder is broken');
  });
  await t('KataGo inputs: area counts a group with two eyes and the dead stone inside it', () => {
    /* A Black group in the top left corner with two separate eyes: A9-B9, and A7-B7-A6-B6 with a White stone on A7.
       By Benson's rule the group cannot be captured, so Black owns both eyes, the White stone's point included. */
    const black = [[2, 0], [2, 1], [2, 2], [2, 3], [2, 4], [1, 4], [0, 4], [0, 1], [1, 1]];
    const a = K.area(n, pos(black, [[0, 2]]).board);
    assert.strictEqual(a[P(0, 0)], 1); assert.strictEqual(a[P(0, 2)], 1); assert.strictEqual(a[P(1, 3)], 1);
    const one = K.area(n, pos([[1, 0], [1, 1], [1, 2], [1, 3], [0, 3]], [[0, 1]]).board); /* one eye only: not safe */
    assert.strictEqual(one[P(0, 1)], 2);
  });
  await t('KataGo search: picks the move its evaluator likes, and ends on two passes', async () => {
    const p = Object.assign(pos([], []), { passes: 0 });
    const evaluate = async q => { const policy = new Float32Array(N + 1); policy[P(4, 4)] = 0.9; policy[N] = 0.1; return { policy, value: 0.5, lead: 0 }; };
    const r = await S.search(p, evaluate, { visits: 20 });
    assert.strictEqual(r.moves[0].move, P(4, 4));
    const end = S.after(S.after(Object.assign(pos([[4, 4]], []), { passes: 0 }), N), N);
    assert.strictEqual(end.passes, 2);
    assert.strictEqual(S.finalValue(end).value, 1); /* Black's whole board against 6.5 komi, Black to move again */
  });
};
