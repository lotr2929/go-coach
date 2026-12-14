/* Go Coach — the Basic course's whole game (Boon, 14 Dec 2026: "use an actual game ... pause at the critical steps. Allow the user
   to move back and forth step by step using the undo/redo arrows at the bottom of the board ... organise the lessons around key
   points"). The game is a prepared 9×9 game between two beginners (lessons.js GAME), shown as the lesson "game" on the main board,
   so every guard that knows the lessons knows it too. The arrows under the board (boardbar.js) step one move back or forward, with
   the coach's note on the moves that need one. At each moment (lessons.js MOMENTS) the coach explains what happened on the board,
   and Next opens that moment's lessons; after the last of them the course comes back to the game (learn.js lessonNext). Next away
   from a moment skips to the next one. Wording: docs/text/en/coursegame.md and the moments in lessons.md. No network, no AI. */
(() => {
  'use strict';
  const G = window.GC, E = window.GoEngine, LS = window.GoLessons, TX = window.GoText;
  const T = (k, v) => TX.T('coursegame.' + k, v);
  const say = t => { if (G.say && t) G.say(t); };
  const { moves, dead, marks } = LS.GAME, total = moves.length;
  const gameIdx = () => LS.list.findIndex(L => L.id === 'game');
  const C = { pos: 0 };
  const on = () => !!(G.Lesson && G.Lesson.on && LS.list[G.Lesson.idx] && LS.list[G.Lesson.idx].type === 'game');

  /* The position after k moves. */
  function stateAt(k) {
    const s = E.newState(9, 0);
    for (let j = 0; j < k; j++) { if (moves[j] < 0) E.pass(s); else E.play(s, moves[j]); }
    return s;
  }
  const momentAt = k => LS.MOMENTS.find(m => m.at === k) || null;
  const doneAll = m => m.ids.every(id => G.Lesson.done.has(id));
  const titleOf = id => LS.list.find(L => L.id === id).title;
  /* "Move 16: A ko" (the moment before the first move has no number). */
  const momentName = m => (m.at ? T('moment-move', { move: m.at, title: m.title }) : m.title);
  const colour = c => TX.T(c === 1 ? 'app.black' : 'app.white');
  const where = k => {
    if (!k) return T('where-start');
    const i = moves[k - 1], c = k % 2 ? 1 : 2;
    return i < 0 ? T('where-pass', { player: colour(c) }) : T('where-move', { player: colour(c), point: E.coord(9, i) });
  };

  /* What the coach says at a moment: what happened, and the lessons that Next opens. */
  function momentText(m) {
    const todo = m.ids.filter(id => !G.Lesson.done.has(id)), ids = todo.length ? todo : m.ids;
    const names = ids.map(titleOf).join(', ');
    return `**${momentName(m)}**\n${m.intro}\n\n` + (todo.length ? T(ids.length === 1 ? 'next-lesson' : 'next-lessons', { names }) : T('moment-done'));
  }
  function show(k) {
    C.pos = Math.max(0, Math.min(total, k));
    G.Lesson.s = stateAt(C.pos);
    G.renderLesson();
  }

  /* Opened by learn.js openLesson. how: 'intro' (from the start of the course), 'back' (after a moment's lessons) or nothing. */
  function opened(at, how) {
    show(at);
    const m = momentAt(C.pos);
    if (how === 'back') say(C.pos ? T('back-at', { move: C.pos }) : T('back-start'));
    else say(T('intro') + (m ? '\n\n' + momentText(m) : C.pos ? '\n\n' + T('at-move', { move: C.pos }) : ''));
  }
  /* "Teach me" and the course menu: the game at the first moment whose lessons are not all done, or at the start. */
  function open(at, how) {
    if (at === undefined) { const m = LS.MOMENTS.find(x => !doneAll(x)); at = m ? m.at : 0; }
    G.openLesson(gameIdx(), { at, how: how || 'intro' });
  }

  /* The arrows: one move back or forward. A move forward says its note, or the moment's explanation. */
  function step(d) {
    if (!on()) return;
    const k = C.pos + d;
    if (k < 0 || k > total) return;
    show(k);
    if (d < 0) return;
    const m = momentAt(k);
    if (m) say(momentText(m));
    else if (TX.has('coursegame.move.' + k)) say(T('move-head', { count: k, where: where(k) }) + ' ' + T('move.' + k));
    if (k === total && !m) say(T('end'));
  }
  /* Next: a moment's first lesson not yet done; otherwise on to the next moment; after the last, the course's whole game. */
  function next() {
    const m = momentAt(C.pos);
    if (m && !doneAll(m)) {
      const id = m.ids.find(x => !G.Lesson.done.has(x));
      return G.openLesson(LS.list.findIndex(L => L.id === id));
    }
    const ahead = LS.MOMENTS.find(x => x.at > C.pos);
    if (!ahead) return G.wholeGame();
    show(ahead.at);
    say(momentText(ahead));
  }

  /* For learn.js renderLesson: letters the notes point to, and at the end the count with the dead invader taken off. */
  function view(s) {
    const end = C.pos === total;
    return {
      marks: marks[C.pos] || {},
      terr: end ? E.scoreArea(9, s.board, dead).terr : null,
      dead: end ? new Set(dead) : null,
      status: T('status', { count: C.pos, total, where: where(C.pos) })
    };
  }

  /* For the score bar (lessonscore.js): after the last move, the real count instead of an estimate. */
  function exact() {
    if (!on() || C.pos !== total) return null;
    const sc = E.scoreArea(9, G.Lesson.s.board, dead);
    return sc.black - sc.white - G.Lesson.s.komi;
  }

  document.addEventListener('keydown', e => {
    if (!on() || (G.pageOpen && G.pageOpen()) || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '')) return;
    if (e.key === 'ArrowRight') { step(1); e.preventDefault(); } else if (e.key === 'ArrowLeft') { step(-1); e.preventDefault(); }
  });

  G.courseGame = { on, open, opened, step, next, view, exact, momentName, canBack: () => C.pos > 0, canNext: () => C.pos < total, get pos() { return C.pos; } };
})();
