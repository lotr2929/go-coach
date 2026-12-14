/* Go Coach — lessons. The coach lists them in the chat and the chosen lesson runs on the main board. */
(() => {
  'use strict';
  const G = window.GC;
  const { E, LS, $, KEY, load, store, click, Play, playView } = G;
  const say = text => { if (G.say && text) G.say(text); };
  const T = (k, v) => window.GoText.T('learn.' + k, v); /* wording: docs/text/en/learn.md */
  const CHIPS = ['Explain more', 'Hint', 'Why is that?', 'Next lesson', 'Lessons', 'Back to game'];
  const GAME_CHIPS = ['Next', 'Course', 'Back to game']; /* the course's game (coursegame.js) */

  const Lesson = { on: false, idx: -1, pending: -1, s: null, status: null, answered: false, hintPts: [], hist: [], fwd: [], line: [], ahead: [], done: new Set(load(KEY.done, [])) };
  const isPuzzle = () => Lesson.on && !!(LS.list[Lesson.idx] && LS.list[Lesson.idx].puzzle);
  /* Puzzle mode's suggestion buttons run their action directly (chat.js setChips accepts { label, run }). */
  const puzzleChips = () => [
    { label: T('chip-hint'), run: () => { const i = lessonInfo(); if (i && i.hasHint) lessonHint(); else say(T('no-hint')); } },
    { label: T('chip-prev'), run: () => G.gcMode.prev() },
    { label: T('chip-next'), run: () => G.gcMode.next(LS.list[Lesson.idx].id) },
    { label: T('chip-list'), run: () => G.gcMode.list() }
  ];
  /* Undo and redo in a puzzle: the position, the file's place and the result are kept before each move. */
  const snap = () => { const s = Lesson.s; return { s: E.clone(s), at: s.data && s.data.at, tried: s.data && s.data.tried ? s.data.tried.slice() : [], status: Lesson.status }; };
  const apply = sn => { const s = E.clone(sn.s); s.data = Object.assign({}, sn.s.data, { at: sn.at, tried: sn.tried.slice() }); Lesson.s = s; Lesson.status = sn.status; Lesson.hintPts = []; renderLesson(); };
  /* line: the points the player has tapped in this puzzle (one per undo step); ahead: the ones undone, for redo. Puzzle mode keeps
     them (gcmode.js moved), so a signed-in player comes back to the same moves on the next visit. */
  const moved = () => { if (isPuzzle() && G.gcMode) G.gcMode.moved(LS.list[Lesson.idx].id.replace(/^file:/, ''), Lesson.line.slice()); };
  function puzzleUndo() { if (!isPuzzle() || !Lesson.hist.length) return; Lesson.fwd.push(snap()); apply(Lesson.hist.pop()); Lesson.ahead.push(Lesson.line.pop()); moved(); }
  function puzzleRedo() { if (!isPuzzle() || !Lesson.fwd.length) return; Lesson.hist.push(snap()); apply(Lesson.fwd.pop()); Lesson.line.push(Lesson.ahead.pop()); moved(); }
  /* Every puzzle keeps its moves for the visit, undo and redo included: leaving it and coming back finds it as it was (Boon, 27 Nov 2026). */
  const kept = new Map();
  const keepPuzzle = () => { if (isPuzzle()) kept.set(LS.list[Lesson.idx].id, { now: snap(), hist: Lesson.hist.slice(), fwd: Lesson.fwd.slice(), hinted: Lesson.hinted, line: Lesson.line.slice(), ahead: Lesson.ahead.slice() }); };
  /* A signed-in player's moves from an earlier visit (gcmode.js): played again quietly, with no messages and nothing counted twice. */
  function puzzleReplay(line) {
    const L = LS.list[Lesson.idx];
    if (!isPuzzle() || Lesson.line.length) return;
    for (const i of line || []) {
      if (Lesson.status === 'win' || Lesson.status === 'fail') break;
      Lesson.hist.push(snap());
      const r = LS.handle(L, Lesson.s, i);
      if (r.ev.type === 'illegal') { Lesson.hist.pop(); break; }
      Lesson.line.push(i);
      if (r.status) Lesson.status = r.status;
    }
    renderLesson(); moved();
  }
  function puzzleFirst() { while (isPuzzle() && Lesson.hist.length) puzzleUndo(); }
  function puzzleLast() { while (isPuzzle() && Lesson.fwd.length) puzzleRedo(); }

  /* The Basic course follows one whole game (lessons.js GAME and MOMENTS, coursegame.js; Boon, 14 Dec 2026): at each moment of the
     game the coach teaches the lessons it needs, then the course goes back to the game; after the count comes a whole game against
     the computer (Learn by playing, learnplay.js). Its lessons are headed "Move 9: Atari" / "Lesson 1 – …". */
  const place = L => (L && !L.file && !L.puzzle ? LS.placeOf(L.id) : null);
  const courseIdx = id => LS.list.findIndex(L => L.id === id);
  const isGame = L => !!(L && L.type === 'game');
  const inCourse = () => Lesson.on && (!!place(LS.list[Lesson.idx]) || isGame(LS.list[Lesson.idx]));
  /* "Teach me": the game, at the first moment whose lessons are not all done. */
  function startCourse() {
    if (G.exploring && G.exploring.on && G.stopShowMe) G.stopShowMe();
    G.courseGame.open();
  }
  /* The lessons menu: the game, its moments with their lessons, the whole game against the computer, then the lessons by grade
     (lessonfiles.js). */
  function courseMenu() {
    if (isPuzzle()) return G.gcMode.list(); /* in Puzzle mode the list is the puzzles already solved */
    const items = [{ head: true, label: T('menu-game'), note: T('menu-game-note') }, { label: '•  ' + T('menu-game-start'), run: () => G.courseGame.open(0) }];
    LS.MOMENTS.forEach(st => {
      items.push({ head: true, label: G.courseGame.momentName(st) });
      for (const id of st.ids) {
        const i = courseIdx(id), L = LS.list[i];
        items.push({ label: `${Lesson.done.has(id) ? '✓' : '•'}  ${L.title}`, done: Lesson.done.has(id), run: () => openLesson(i) });
      }
    });
    items.push({ head: true, label: T('menu-then'), note: T('menu-then-note') });
    items.push({ label: '•  ' + T('play-whole-game'), run: wholeGame });
    if (G.lessonFiles) items.push(...G.lessonFiles.menuItems()); /* the lessons by grade, from the lessons/ folder */
    G.chatMenu(items, T('menu-title'));
  }
  /* "Lessons" and the lessons button: the menu inside the course, otherwise the course itself. */
  const showMenu = () => (isPuzzle() ? G.gcMode.list() : inCourse() ? courseMenu() : startCourse());
  function wholeGame() {
    if (Lesson.on) exitLesson(true);
    say(T('course-complete'));
    if (G.learnByPlaying) G.learnByPlaying(); else G.startNewGame();
  }
  /* A task as the player should read it: the sentence about tapping twice only while that setting is on (Boon, 13 Dec 2026:
     the lessons must show how the app works). */
  const taskText = L => (L.task || '').replace('{confirm}', G.settings.confirm && L.taskConfirm ? ' ' + L.taskConfirm : '');
  /* game: for the course's game (coursegame.js), the move to show and how it was reached ({ at, how }). */
  function openLesson(i, game) {
    if (Play.thinking) return say(window.GoText.T('app.busy-thinking'));
    if (G.kifu && G.kifu.on) G.exitKifu(true);
    if (G.setupOn && G.setupOn()) G.leaveSetup();
    keepPuzzle();
    const L = LS.list[i];
    /* There is no separate lessons mode: the coach teaches the lessons, so a lesson puts you in Coach mode, quietly, and your game is
       in Coach mode when you go back to it (Boon, 14 Dec 2026). Puzzles are Puzzle mode's own. */
    if (!L.puzzle && G.settings.mode !== 'coach') { G.settings.mode = 'coach'; G.saveSettings(); }
    Lesson.on = true; Lesson.idx = i; Lesson.s = LS.setup(L); Lesson.status = null; Lesson.pending = -1; Lesson.answered = false; Lesson.hintPts = []; Lesson.hinted = false; Lesson.hist = []; Lesson.fwd = []; Lesson.line = []; Lesson.ahead = [];
    const k = L.puzzle && kept.get(L.id);
    if (k) { apply(k.now); Object.assign(Lesson, { hist: k.hist, fwd: k.fwd, hinted: k.hinted, line: k.line, ahead: k.ahead }); }
    const q = $('#quizOptions'); q.innerHTML = '';
    if (L.type === 'quiz') {
      L.options.forEach((o, k) => {
        const b = document.createElement('button'); b.textContent = o;
        b.addEventListener('click', () => answerQuiz(k, b));
        q.append(b);
      });
    }
    G.setChips(L.puzzle ? puzzleChips() : isGame(L) ? GAME_CHIPS : CHIPS);
    if (isGame(L)) { const g = game || {}; G.courseGame.opened(g.at || 0, g.how); return; }
    const pl = place(L);
    /* The explanation and the task in one message (Boon, 13 Dec 2026): only the newest message shows in full (chatlog.js), so a
       separate task message folded the explanation away before it was read. */
    const head = L.puzzle ? T('heading-puzzle', { title: L.title, grade: G.lessonFiles.gradeText(L.kyu), colour: G.colourName(L.turn) })
      : L.file ? T('heading-file', { title: L.title, grade: G.lessonFiles.gradeText(L.kyu) })
      : pl ? T('step-heading', { title: G.courseGame.momentName(LS.MOMENTS[pl.step]) }) + '\n' + T('lesson-heading', { count: pl.pos + 1, title: L.title })
      : T('heading', { count: i + 1, total: LS.CORE, title: L.title });
    say(head + '\n\n' + L.text.join('\n\n') + '\n\n' + (L.task ? T('task', { task: taskText(L) }) + '\n\n' : '') + T(L.puzzle ? 'puzzle-ask' : 'ask-me'));
    renderLesson();
  }
  function exitLesson(quiet) {
    if (!Lesson.on) return;
    keepPuzzle();
    Lesson.on = false; Lesson.hintPts = [];
    $('#puzzleBar').hidden = true; $('#btnLBack').hidden = true;
    if (G.gcMode) G.gcMode.left(); /* leaving the lessons also leaves Go Coach mode */
    G.setChips(G.PLAY_CHIPS);
    G.renderPlay();
    if (quiet !== true) say(window.GoText.T('app.back-to-game'));
  }
  function renderLesson() {
    const L = LS.list[Lesson.idx], s = Lesson.s;
    let terr = null;
    if (L.terr || (L.type === 'quiz' && Lesson.answered)) terr = E.scoreArea(s.n, s.board).terr;
    const gv = isGame(L) ? G.courseGame.view(s) : null; /* the course's game: its letters, and the count at the end */
    if (gv) terr = gv.terr;
    $('#scorePanel').hidden = true; $('#controls').hidden = true; $('#chat').hidden = false;
    $('#lessonBar').hidden = false; $('#quizOptions').hidden = L.type !== 'quiz';
    playView.set({
      n: s.n, board: s.board, last: s.last, ko: s.ko, coords: L.puzzle ? false : G.settings.coords, libs: !!L.libs,
      marks: gv ? gv.marks : LS.marksFor(L, s), markColor: gv ? 0 : s.turn /* the game's letters: plain discs */, hint: Lesson.hintPts, ghost: Lesson.pending, ghostColor: s.turn, hoverColor: 0, terr, dead: gv ? gv.dead : null,
      own: L.puzzle ? null : G.terrOwn(), shapes: L.puzzle ? null : G.shapeMarks() /* the same board as Coach mode (Boon, 14 Dec 2026) */
    });
    if (G.syncTerrTab) { G.syncTerrTab(); G.syncShapesTab(); }
    if (G.syncBar) G.syncBar();
    if (!L.puzzle && G.mapTerritory) G.mapTerritory();
    $('#whoTurn').textContent = L.puzzle ? T('who-puzzle', { title: L.title, grade: G.lessonFiles.gradeText(L.kyu) }) : L.file ? T('who-file', { title: L.title, grade: G.lessonFiles.gradeText(L.kyu) }) : gv ? gv.status : place(L) ? T('who-step', { moment: G.courseGame.momentName(LS.MOMENTS[place(L).step]), title: L.title }) : T('heading', { count: Lesson.idx + 1, total: LS.CORE, title: L.title });
    $('#capsInfo').textContent = '';
    $('#posInfo').hidden = true;
    const isTask = !L.type;
    $('#btnLHint').hidden = !isTask; $('#btnLReset').hidden = !isTask;
    const next = $('#btnLNext');
    const pl = place(L), last = !L.file && (pl ? pl.at === LS.COURSE.length - 1 : Lesson.idx === LS.CORE - 1);
    next.textContent = T(!last ? 'next' : pl ? 'play-whole-game' : 'play-a-game');
    next.disabled = !(L.type === 'info' || isGame(L) || Lesson.status === 'win');
    next.classList.toggle('primary', !next.disabled);
    /* A puzzle has only "Back to game" at the top; Hint, Previous, Next and the list are the suggestion buttons, and the icons under the board step through it. */
    const pz = !!L.puzzle;
    for (const id of ['#btnLHint', '#btnLReset', '#btnLNext', '#btnLMenu']) if (pz) $(id).hidden = true; else if (id === '#btnLNext' || id === '#btnLMenu') $(id).hidden = false;
    $('#btnLBack').hidden = !pz; $('#puzzleBar').hidden = !pz;
    /* A lesson is taught by the coach, so the row says Coach mode where a game shows the mode button (Boon, 14 Dec 2026). */
    const lm = $('#lessonMode'); lm.hidden = pz; lm.textContent = window.GoText.T('play.coach-mode');
    if (pz) {
      $('#btnPFirst').disabled = $('#btnPUndo').disabled = !Lesson.hist.length;
      $('#btnPRedo').disabled = $('#btnPLast').disabled = !Lesson.fwd.length;
    }
  }
  /* A lesson's difficulty for the grade: a lesson file's own (DI); the Basic course's lessons are the first ones, about 30 to 28 kyu;
     the other built-in lessons by their place from 30 to 18 kyu. */
  const kyuOf = L => (L.file ? L.kyu : place(L) ? 30 - 2 * place(L).at / (LS.COURSE.length - 1) : window.GoGrade.lessonKyu(LS.list.indexOf(L), LS.CORE));
  function markDone(L) {
    Lesson.done.add(L.id); /* a guest's ticks last only for this visit (account.js) */
    if (window.GoAccount.recording()) store(KEY.done, [...Lesson.done]);
  }
  function onLessonTap(i) {
    const L = LS.list[Lesson.idx];
    if (!L || L.type || Lesson.status === 'win' || Lesson.status === 'fail') return;
    /* "Tap twice to place" (Settings) works in lessons as in a game: the first tap shows the stone, the second places it. */
    if (!L.puzzle && G.shapeTap && G.shapeTap(i)) return; /* a tap on a marked shape's stone explains it, as in a game */
    /* The first tap also shows the short note on that point, as in Coach mode (play.js moveTip); not in a puzzle, where it would give the answer away. */
    if (G.settings.confirm && Lesson.pending !== i && !Lesson.s.board[i]) { Lesson.pending = i; renderLesson(); if (!L.puzzle) { const p = playView.clientPos(i); G.showTip(i, p.x, p.y); } return; }
    Lesson.pending = -1;
    Lesson.hintPts = [];
    if (L.puzzle) { Lesson.hist.push(snap()); Lesson.fwd = []; }
    const r = LS.handle(L, Lesson.s, i);
    if (L.puzzle) { if (r.ev.type === 'illegal') Lesson.hist.pop(); else { Lesson.line.push(i); Lesson.ahead = []; } }
    if (r.ev.type === 'move') click();
    if (r.status) Lesson.status = r.status;
    if (r.status === 'win') markDone(L);
    say(r.msg);
    if (r.status === 'win' && G.gcMode) G.gcMode.solved(L); /* Go Coach mode: today's lesson and the streak (gcmode.js) */
    /* The first try at each exercise counts towards the Go Coach grade (grade.js), unless a hint was used; said after the lesson's own words. */
    if (r.status && !Lesson.hinted && G.grade) G.grade.lesson(L.id, kyuOf(L), r.status === 'win');
    renderLesson(); moved();
  }
  function answerQuiz(k, btn) {
    const L = LS.list[Lesson.idx];
    if (Lesson.status === 'win') return;
    if (k === L.answer) {
      Lesson.answered = true; Lesson.status = 'win'; markDone(L);
      say(T('correct', { explain: L.explain }));
      btn.className = 'primary';
    } else {
      say(L.wrong || T('not-quite'));
    }
    if (G.grade) G.grade.lesson(L.id, kyuOf(L), k === L.answer); /* first answer only (grade.js) */
    if (k === L.answer && G.gcMode) G.gcMode.solved(L);
    renderLesson();
  }
  function lessonHint() {
    const L = LS.list[Lesson.idx];
    Lesson.hintPts = LS.hintPoints(L, Lesson.s); Lesson.hinted = true;
    if (G.grade) G.grade.lesson(L.id, kyuOf(L), null); /* a hint first: this exercise does not count */
    renderLesson();
  }
  function lessonReset() {
    const L = LS.list[Lesson.idx];
    if (L.puzzle) { puzzleFirst(); return; }
    Lesson.s = LS.setup(L); Lesson.status = null; Lesson.hintPts = []; Lesson.pending = -1;
    say(T('reset'));
    renderLesson();
  }
  function lessonNext() {
    const L = LS.list[Lesson.idx];
    if (L.puzzle) { G.gcMode.next(L.id); return; }
    if (isGame(L)) return G.courseGame.next();
    if (L.type === 'info') markDone(L);
    if (L.file) { G.lessonFiles.openNext(L.id); return; }
    const pl = place(L);
    if (pl) { /* the course: the moment's next lesson, then back to the game at that moment, and the whole game after the last */
      if (pl.pos < pl.of - 1) return openLesson(courseIdx(LS.MOMENTS[pl.step].ids[pl.pos + 1]));
      if (pl.at === LS.COURSE.length - 1) return wholeGame();
      return G.courseGame.open(LS.MOMENTS[pl.step].at, 'back');
    }
    if (Lesson.idx === LS.CORE - 1) {
      exitLesson();
      say(T('ready'));
      G.startGuidedGame();
    } else openLesson(Lesson.idx + 1);
  }
  function lessonInfo() {
    if (!Lesson.on) return null;
    const L = LS.list[Lesson.idx], s = Lesson.s, shown = LS.marksFor(L, s), marks = {};
    for (const k of Object.keys(shown)) if (/^[A-F]$/.test(shown[k])) marks[shown[k]] = +k;
    return { id: L.id, n: s.n, s, marks, task: taskText(L), hasHint: !L.type && LS.hintPoints(L, s).length > 0 };
  }

  Object.assign(G, { Lesson, wholeGame, renderLesson, showMenu, courseMenu, startCourse, inCourse, openLesson, exitLesson, onLessonTap, lessonInfo, lessonHint, lessonReset, lessonNext, isPuzzle, puzzleUndo, puzzleRedo, puzzleFirst, puzzleLast, puzzleReplay });
})();
