/* Go Coach — Learn by playing in the page: "Teach me" starts the level for the player's grade, "teach me from the beginning"
   starts Level 1 (Boon, 29 Nov 2026). The lessons themselves are in course.js; the game is an ordinary game in play.js,
   with its lesson state kept with it (Play.course), so it survives closing the app. play.js asks G.course.move for the
   computer's lesson moves; this file follows the game and says what the coach says. Wording: docs/text/en/course.md. */
(() => {
  'use strict';
  const G = window.GC, E = window.GoEngine, CO = window.GoCourse;
  const { settings, saveSettings, load, store } = G;
  const T = (k, v) => window.GoText.T('course.' + k, v);
  const say = t => { if (t && G.say) G.say(t); };
  const KEY = 'gocoach.course'; /* { passed: [levels finished] } */
  const passedLevels = () => (load(KEY, null) || {}).passed || [];
  const busy = () => (G.teaching && G.teaching.on) || (G.exploring && G.exploring.on) || (G.setupOn && G.setupOn());

  function start(level, lead) {
    if (busy()) return say(T('busy'));
    const P = G.Play;
    if (P.s && P.phase === 'play' && P.s.moves.length > 0 && !P.course && !confirm(T('confirm'))) return;
    if (G.Lesson && G.Lesson.on) G.exitLesson();
    Object.assign(settings, { size: 9, colour: 'black', level: CO.info(level).kyu + 'k', handicap: 0, mode: 'play' });
    saveSettings();
    const st = CO.fresh(level);
    G.startNewGame({ course: st });
    say((lead ? lead + '\n\n' : '') + CO.startText(st));
  }

  /* "Teach me": the game already under way, or the level for the player's grade (course.js levelFor). */
  function teachMe() {
    const P = G.Play;
    if (P.course && P.s && P.phase === 'play' && !P.over) { /* back to the lesson game under way */
      if (G.Lesson && G.Lesson.on) G.exitLesson();
      return say(T('in-game', { level: P.course.level, progress: CO.progress(P.course) }));
    }
    const g = G.grade ? G.grade.read().whole : null, r = CO.levelFor(g, passedLevels());
    if (!r.level) return say(T('not-ready', { grade: g, kyu: CO.LEVELS[0].kyu }));
    start(r.level, r.why === 'grade' ? T('start-for-grade', { grade: g, level: r.level }) : r.why === 'again' ? T('start-again', { level: r.level }) : '');
  }
  const fromStart = () => start(CO.LEVELS[0].level, T('start-beginning'));

  /* The computer's move in a lesson game: a lesson move when one is due, otherwise null (its usual move at the level's rank).
     It waits a moment first, so that the coach has caught up with the learner's move. */
  async function move(s) {
    await new Promise(r => setTimeout(r, 0));
    const st = G.Play.course;
    return st && s === G.Play.s ? CO.lessonMove(E, s, st) : null;
  }

  /* Follows the game: each new move, an undo, the count. */
  document.addEventListener('gc:play-changed', () => setTimeout(() => {
    const P = G.Play, st = P.course;
    if (!st || !P.s) return;
    const k = P.s.moves.length, was = st.moves;
    if (k < st.moves) CO.undone(st, k);
    for (; st.moves < k; st.moves++) {
      const m = P.s.moves[st.moves], b = E.stateAt(P.s, st.moves + 1); /* the board just after this move (the computer may already have answered) */
      say(m.c === 1 ? CO.afterHuman(E, b, m, st) : CO.afterComputer(E, b, m, st.moves, st));
    }
    let changed = st.moves !== was;
    if (P.phase === 'scoring' && !P.thinking && !st.said.count) {
      say(CO.countText(E, P.s, P.dead, st));
      if (CO.passed(st) && !passedLevels().includes(st.level)) store(KEY, { passed: passedLevels().concat(st.level) });
      changed = true;
    }
    if (changed) G.saveGame();
  }, 0));

  G.course = { start, teachMe, fromStart, move };
})();
