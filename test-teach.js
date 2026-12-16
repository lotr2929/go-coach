/* Go Coach tests for the teacher ("basic rules"), "show me" and exploring a move. Run by test.js. */
const assert = require('assert');

module.exports = async function (t) {
  const E = require('./engine.js');
  const C = require('./coach.js');
  const CM = require('./commentary.js');
  const CUR = require('./curriculum.js');
  const TEACH = require('./teach.js');
  const EXPLORE = require('./explore.js');
  const pt = TEACH.pt;
  const sceneOf = (id, n) => CUR.steps.find(x => x.id === id).scenes[n];
  const make = sc => {
    const s = E.newState(9, 0);
    for (const c of sc.black || []) s.board[pt(c)] = 1;
    for (const c of sc.white || []) s.board[pt(c)] = 2;
    s.turn = sc.turn || 1;
    return s;
  };
  await t('teaching positions are legal', () => {
    for (const step of CUR.steps) for (const sc of step.scenes) {
      const seen = new Set();
      for (const c of [...(sc.black || []), ...(sc.white || [])]) { assert(!seen.has(c), step.id + ': duplicate ' + c); seen.add(c); }
      const s = make(sc);
      for (const g of E.allGroups(9, s.board)) assert(g.libs.length > 0, step.id + ': a group starts with no liberties');
    }
  });
  await t('teaching positions behave as taught', () => {
    let s = make(sceneOf('capture', 0)); assert.strictEqual(E.play(s, pt('E6')).captured.length, 1);
    s = make(sceneOf('capture', 1)); assert.strictEqual(E.play(s, pt('E7')).captured.length, 2);
    s = make(sceneOf('escape', 0)); E.play(s, pt('E6'));
    assert.strictEqual(E.flood(E.geom(9), s.board, pt('E5')).libs.length, 3);
    s = make(sceneOf('territory', 0));
    const sc = E.scoreArea(9, s.board);
    assert.strictEqual(sc.black, 36); assert.strictEqual(sc.white, 36);
    s = make(sceneOf('eyes', 0)); assert(E.play(s, pt('D1')).ok);
    for (const c of ['A1', 'C1']) assert.strictEqual(E.tryPlay(E.geom(9), s.board, pt(c), 2, s.ko).reason, 'suicide');
    s = make(sceneOf('rules', 0)); assert.strictEqual(E.play(s, pt('E5')).reason, 'suicide');
    s = make(sceneOf('rules', 1)); assert.strictEqual(E.play(s, pt('E5')).captured.length, 1);
    assert.strictEqual(E.play(s, pt('D5')).reason, 'ko');
  });
  await t('the teacher walks through every step', () => {
    const msgs = []; let started = 0;
    const sess = TEACH.create({ E, CM, C, CUR, say: m => msgs.push(m), startGame: () => { started++; }, save: () => {}, load: () => null });
    sess.start();
    assert(sess.on);
    for (let k = 0; k < 60 && !started; k++) {
      const tk = CUR.steps[sess.T.step].scenes[sess.T.scene].task;
      if (tk) {
        assert.strictEqual(sess.ask('next'), true);
        assert(!sess.T.solved, 'next must wait for the task');
        if (tk.type === 'answer') sess.ask(String(tk.answer));
        else if (tk.type === 'move') sess.tap(pt(tk.solution[0]));
        else if (tk.type === 'try') sess.tap(pt(tk.at));
        else {
          const b = sess.state().board;
          let i = (tk.praise || []).map(pt).find(x => !b[x]);
          if (i === undefined) i = b.findIndex(v => !v);
          sess.tap(i);
        }
        assert(sess.T.solved, 'task not solved in ' + CUR.steps[sess.T.step].id);
      }
      sess.ask('next');
    }
    assert.strictEqual(started, 1);
    assert(msgs.some(m => /Step 9 of 9/.test(m)));
  });
  await t('the teacher answers questions and explores moves', () => {
    const msgs = [];
    const sess = TEACH.create({ E, CM, C, CUR, say: m => msgs.push(m), startGame() {}, save() {}, load: () => null });
    sess.start(); sess.ask('step 3');
    assert.strictEqual(sess.T.step, 2);
    assert.strictEqual(sess.ask('hint'), true); assert.deepStrictEqual(sess.T.hint, [pt('E6')]);
    assert.strictEqual(sess.ask('what if I play C3?'), true); assert(/C3/.test(msgs[msgs.length - 1]));
    sess.tap(pt('A1'));
    assert(sess.T.wrong && !sess.T.solved);
    sess.ask('show me'); assert(sess.T.solved && !sess.T.wrong);
    assert.strictEqual(sess.ask('explain more'), true); assert(/Capturing helps/.test(msgs[msgs.length - 1]));
    assert.strictEqual(sess.ask('what is a liberty?'), false);
    sess.ask('undo'); assert(!sess.T.solved);
    assert.strictEqual(sess.ask('step 99'), true);
  });
  await t('show me never picks an occupied point', () => {
    const sess = TEACH.create({ E, CM, C, CUR, say() {}, save() {}, load: () => null });
    sess.start(); sess.ask('skip');
    assert.strictEqual(sess.T.scene, 1);
    sess.ask('show me');
    assert(sess.T.solved && sess.state().moves.length === 1);
  });
  await t('exploring a move steps through replies and alternatives', async () => {
    const msgs = []; let left = 0;
    const base = E.newState(9, 0);
    const ex = EXPLORE.create({ E, CM, C, say: m => msgs.push(m), leave: () => { left++; }, ms: 40 });
    assert.strictEqual(ex.start(base, pt('C3')), true);
    await ex.done();
    assert(ex.on && ex.T.pos === 1 && ex.state().board[pt('C3')] === 1);
    ex.ask('next'); await ex.done();
    assert.strictEqual(ex.T.pos, 2); assert.strictEqual(ex.T.plies.length, 2);
    const reply = ex.T.plies[1].move;
    ex.ask('another'); await ex.done();
    assert.notStrictEqual(ex.T.plies[1].move, reply);
    ex.ask('back'); await ex.done();
    assert.strictEqual(ex.T.pos, 1);
    ex.tap(pt('E5')); await ex.done();
    assert.strictEqual(ex.T.pos, 2); assert.strictEqual(ex.state().board[pt('E5')], 2);
    assert.strictEqual(base.board[pt('C3')], 0, 'the real game must stay untouched');
    assert.strictEqual(ex.ask('back to game'), true); assert.strictEqual(left, 1);
    assert(msgs.some(m => /Exploring C3/.test(m)));
    assert.strictEqual(EXPLORE.create({ E, CM, C, say() {} }).start(E.newState(9, 0), -1), false);
  });
};
