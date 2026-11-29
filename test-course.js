/* Go Coach tests: Learn by playing (course.js), what "Teach me" starts. Run by test.js (node test.js).
   The computer's lesson moves are checked on small positions, then whole lesson games are played out with a stand-in learner. */
const assert = require('assert');
const E = require('./engine.js');
const CO = require('./course.js');
const C = require('./coach.js');
const P = (x, y) => y * 9 + x;
/* Plays a move into s (black 1, white 2) and returns the move as kept in s.moves. */
const put = (s, i) => { const r = E.play(s, i); assert(r && r.ok !== false, 'illegal move ' + i); return s.moves[s.moves.length - 1]; };
/* Sets up a 9×9 position: black and white points, then whose turn. */
function pos(black, white, turn) {
  const s = E.newState(9, 0);
  for (const i of black) s.board[i] = 1;
  for (const i of white) s.board[i] = 2;
  s.turn = turn; return s;
}

module.exports = async t => {
  await t('Learn by playing: "teach me" picks the level for the grade; "from the beginning" means Level 1', () => {
    assert.deepStrictEqual(CO.levelFor(null, []), { level: 1, why: 'first' });
    assert.deepStrictEqual(CO.levelFor(28, []), { level: 1, why: 'grade' });
    assert.deepStrictEqual(CO.levelFor(30, [1]), { level: 1, why: 'again' });
    assert.deepStrictEqual(CO.levelFor(20, []), { level: null, why: 'not-ready' });
    const ask = q => C.reply(q, { n: 9 }).action;
    for (const q of ['Start from the beginning', 'Teach me from the beginning', 'teach me from the very beginning', 'start again from the beginning', 'please start from the start', 'level 1', 'Learn by playing', 'start level one'])
      assert.strictEqual(ask(q), 'course', q);
    for (const q of ['teach me', 'Teach me', 'I want to learn Go']) assert.strictEqual(ask(q), 'teach', q);
    assert(/Level 1 \(30 kyu\), Discovering Go/.test(CO.startText(CO.fresh(1))));
  });
  await t('Learn by playing: the first stone, then the computer touches it (liberties)', () => {
    const s = E.newState(9, 0), st = CO.fresh(1);
    const b = put(s, P(4, 4));
    assert(/Black plays E5.*4 empty points/s.test(CO.afterHuman(E, s, b, st)) && st.done[0]);
    const w = CO.lessonMove(E, s, st);
    assert(E.geom(9).nb[P(4, 4)].includes(w), 'White touches the black stone');
    const m = put(s, w);
    assert(/Lesson 2: Liberties.*3 liberties left/s.test(CO.afterComputer(E, s, m, 1, st)) && st.done[1]);
  });
  await t('Learn by playing: atari, escape, and the computer captures stones left in atari (Undo brings it back)', () => {
    /* Black E5, White D5, F5, E6 around it (already done: lessons 1 and 2). White can put E5 in atari at E4. */
    const st = Object.assign(CO.fresh(1), { done: { 0: true, 1: true } });
    const s = pos([P(4, 4), P(2, 2), P(6, 6)], [P(3, 4), P(5, 4)], 2);
    const a = CO.atariMove(E, s);
    assert(a, 'an atari is found');
    st.staged = 'atari'; st.next = a;
    const m = put(s, a.move);
    assert(/Lesson 3: Atari/.test(CO.afterComputer(E, s, m, 0, st)) && st.task.type === 'escape');
    /* Black plays elsewhere: the computer captures, and the coach says to Undo. */
    const k = s.moves.length, saved = E.clone(s);
    put(s, P(8, 8));
    CO.afterHuman(E, s, s.moves[s.moves.length - 1], st);
    assert.strictEqual(CO.lessonMove(E, s, st), a.lib, 'White captures');
    const cap = put(s, a.lib);
    assert(/captures your stone.*Undo/s.test(CO.afterComputer(E, s, cap, s.moves.length - 1, st)));
    /* Undo back to the atari: the task is still there; this time Black escapes. */
    CO.undone(st, k);
    assert(st.task && !st.task.shown);
    const esc = put(saved, a.lib);
    assert(/escaped from atari/.test(CO.afterHuman(E, saved, esc, st)) && st.done[2] && !st.task);
  });
  await t('Learn by playing: the computer leaves a stone in atari, and Black captures it', () => {
    const st = Object.assign(CO.fresh(1), { done: { 0: true, 1: true, 2: true } });
    const s = pos([P(4, 4), P(6, 4), P(5, 3)], [P(1, 1)], 2);
    const c = CO.selfAtariMove(E, s);
    assert(c, 'a capture lesson is found');
    st.staged = 'selfatari'; st.next = c;
    const m = put(s, c.move);
    assert(/Lesson 4: Capture/.test(CO.afterComputer(E, s, m, 0, st)) && st.task.type === 'capture');
    const b = put(s, c.lib);
    assert(/Captured!/.test(CO.afterHuman(E, s, b, st)) && st.done[3]);
    assert(!CO.passed(st));
    assert(/Level 1 complete/.test(CO.countText(E, s, null, st)) && CO.passed(st), 'the count is lesson 5; then the level is passed');
  });
  await t('Learn by playing: whole games with a stand-in learner bring up the lessons', async () => {
    let full = 0;
    for (let g = 0; g < 6; g++) {
      const s = E.newState(9, 0), st = CO.fresh(1);
      for (let k = 0; k < 60 && s.passes < 2; k++) {
        let i;
        if (s.turn === 1) { /* the learner: does the task, otherwise plays a random legal point */
          const t = st.task;
          if (t && (t.type === 'escape' || t.type === 'capture')) i = t.lib;
          else { const free = [...s.board.keys()].filter(p => !s.board[p] && E.tryPlay(E.geom(9), s.board, p, 1, s.ko).ok); i = free.length ? free[Math.floor(Math.random() * free.length)] : -1; }
        } else {
          const l = CO.lessonMove(E, s, st);
          i = l !== null ? l : (await E.chooseMove(s, 2, { level: 'easy', ms: 20 })).move;
        }
        if (i < 0) { E.pass(s); continue; }
        const m = put(s, i);
        s.turn === 2 ? CO.afterHuman(E, s, m, st) : CO.afterComputer(E, s, m, s.moves.length - 1, st);
      }
      CO.countText(E, s, null, st);
      if (CO.passed(st)) full++;
    }
    assert(full >= 4, `every lesson came up in only ${full} of 6 games`);
  });
};
