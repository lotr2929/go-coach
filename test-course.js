/* Go Coach tests for the Basic course (lessons.js GAME and MOMENTS, its new lessons, coach.js LESSON_IDS). Run by test.js. */
const assert = require('assert');

module.exports = async function (t) {
  const E = require('./engine.js'), LS = require('./lessons.js'), C = require('./coach.js');

  await t('lessons: every lesson sits once in the Basic course or after it, in menu order', () => {
    const ids = ['game'].concat(LS.COURSE, LS.EXTRA);
    assert.deepStrictEqual(ids.slice().sort(), LS.list.map(L => L.id).sort(), 'a lesson is missing from the course and the extras, or listed twice');
    assert.deepStrictEqual(LS.list.map(L => L.id), ids, 'the list must follow the course order');
    assert.deepStrictEqual(C.LESSON_IDS, ids, 'coach.js LESSON_IDS must follow the menu order');
    assert.strictEqual(LS.MOMENTS.length, 10);
    assert.deepStrictEqual(LS.placeOf('aim'), { step: 0, pos: 1, of: 4, at: 1 });
    assert.strictEqual(LS.placeOf('game'), null);
    assert.strictEqual(LS.placeOf('eyes'), null);
    assert.strictEqual(C.reply('Course', { n: 9 }).action, 'course');
    assert.strictEqual(C.reply('lesson 12', { n: 9 }).arg.id, LS.list[11].id, '"lesson 12" must open the twelfth lesson in the menu');
  });
  await t('the Basic course: the invader is captured and the counting quiz adds up', () => {
    const L = LS.list.find(l => l.id === 'invade'), s = LS.setup(L);
    const [a, b] = L.solution.map(([x, y]) => LS.P(9, x, y));
    assert.strictEqual(LS.handle(L, s, a).status, null);
    assert.strictEqual(LS.handle(L, s, b).status, 'win');
    const q = LS.list.find(l => l.id === 'count'), sc = E.scoreArea(9, LS.setup(q).board);
    assert.strictEqual(sc.white + 6.5 - sc.black, 5.5);
    assert.strictEqual(q.options[q.answer], 'White by 5.5');
    const p = LS.list.find(l => l.id === 'pass');
    assert(/^No/.test(p.options[p.answer]));
  });
  /* Every fact the course's game states (lessons.md moment.*, coursegame.md move.*) is checked here against the engine. */
  await t('the Basic course: the game is legal and does what the coach says', () => {
    const g = LS.GAME, n = 9, s = E.newState(n, 0), pt = c => (n - +c.slice(1)) * n + 'ABCDEFGHJ'.indexOf(c[0]);
    const libs = c => E.flood(E.geom(n), s.board, pt(c)).libs.map(i => E.coord(n, i)).sort().join(' ');
    const caps = {}, checks = {
      5: () => assert.strictEqual(libs('C6'), 'B6 C7 D6'),
      9: () => assert.strictEqual(libs('D5'), 'D6'),
      10: () => assert.strictEqual(libs('D5'), 'B6 C7 D7 E6'),
      11: () => assert.strictEqual(libs('E4'), 'E3'),
      12: () => assert.strictEqual(libs('E5'), 'F5'),
      13: () => assert.strictEqual(libs('E5'), 'E4 F5'),
      15: () => assert.strictEqual(libs('F5'), 'F6'),
      16: () => { assert.strictEqual(E.tryPlay(E.geom(n), s.board, pt('E5'), 1, s.ko).reason, 'ko'); },
      22: () => assert.strictEqual(libs('A5'), 'A4 A6'),
      24: () => assert.strictEqual(libs('B6'), 'A6'),
      29: () => assert.strictEqual(libs('C2'), 'B2 C1 D2'),
      31: () => { assert.strictEqual(libs('C2'), 'B2 C1'); assert.strictEqual(E.tryPlay(E.geom(n), s.board, pt('D3'), 2, s.ko).reason, 'suicide'); },
      32: () => assert.notStrictEqual(E.scoreArea(n, s.board, g.dead).terr[pt('J4')], 1, 'before J5 the bottom right must leak'),
      33: () => assert.strictEqual(E.scoreArea(n, s.board, g.dead).terr[pt('J4')], 1, 'J5 must seal the bottom right'),
      34: () => assert.strictEqual(E.scoreArea(n, s.board).terr[pt('J6')], 0, 'J6 must be a neutral point')
    };
    g.moves.forEach((m, k) => {
      const r = m < 0 ? E.pass(s) : E.play(s, m);
      assert(m < 0 || r.ok, 'move ' + (k + 1) + ' must be legal');
      if (m >= 0 && r.captured.length) caps[k + 1] = r.captured.map(i => E.coord(n, i)).sort().join(' ');
      if (checks[k + 1]) checks[k + 1]();
    });
    assert.deepStrictEqual(caps, { 13: 'E4', 16: 'E5', 25: 'A5 B5' });
    assert.strictEqual(s.passes, 2, 'the game ends with two passes');
    const sc = E.scoreArea(n, s.board, g.dead);
    assert.deepStrictEqual([sc.black, sc.white], [44, 37], 'the count in lessons.md moment.end');
    for (const m of LS.MOMENTS) for (const id of m.ids) assert(LS.list.some(L => L.id === id), id);
  });
};
