/* Go Coach - Scoring puzzles (Boon, 17 Dec 2026): pass, resign or play on, and counting. A puzzle file with AS[...] (problems.js,
   lessons/README.md) runs here, in the usual puzzle view (learn.js), with buttons under the board instead of only taps.
   Every answer has a second step, so a guess is not enough (Boon: "pass and resign will always be based on the same reasoning"):
   - Play on: then tap the move that still matters.
   - Pass: the coach then plays the opponent's most tempting move (OM), and the player must answer it.
   - Resign: then say how far behind (CH choices), komi included.
   - Count: who wins and by how much (CH choices).
   A wrong choice is explained and the right way shown (Boon: "if the player presses Pass but the answer is Play, suggest the
   correct play"): the coach's words come from the file (CP, CR, CO, WR, CX), worked out by KataGo when the puzzle was made
   (tools/katago/make-scoring.js); the move that matters is marked on the board. The first answer counts towards the grade:
   a wrong choice counts as a miss, as a wrong first move does. Local only. */
(() => {
  'use strict';
  const G = window.GC;
  const { E } = G;
  const PR = window.GoProblems;
  const T = (k, v) => window.GoText.T('scoring.' + k, v); /* wording: docs/text/en/scoring.md */
  const CHOICES = ['pass', 'resign', 'play'];

  /* s.data is replaced, never changed in place, so the puzzle's undo keeps each step as it was (learn.js snap). */
  const set = (s, o) => { s.data = Object.assign({}, s.data, o); };
  const stage = (L, s) => (s.data && s.data.stage) || (L.problem.ask === 'count' ? 'pick' : 'choose');

  function make(L, P) {
    /* The point the file marks as right from where the player is (the first move of a RIGHT line). */
    const rightPoint = s => PR.hint((s.data && s.data.at) || P.root);
    const mark = (s, i) => { if (i >= 0) G.Lesson.hintPts = [i]; };
    function missed() { if (G.lessonMissed) G.lessonMissed(); }
    /* The first step: Pass, Resign or Play on. */
    function choose(s, k) {
      const right = k === P.ask;
      if (!right) missed();
      let msg = (right ? '' : T('not-' + k) + ' ') + P.say[k];
      if (P.ask === 'play') { set(s, { stage: 'tap' }); if (!right) mark(s, rightPoint(s)); msg += '\n\n' + T(right ? 'tap-it' : 'tap-marked'); }
      else if (P.ask === 'pass') {
        s.turn = 3 - s.turn; E.play(s, P.om); /* the player passed: the opponent plays its tempting move */
        set(s, { stage: 'tap' });
        msg += '\n\n' + (P.omText || T('om', { point: E.coord(P.n, P.om) }));
      } else set(s, { stage: 'pick' }); /* resign: now say how far behind */
      G.lessonResult(null, msg);
    }
    /* The last step for Resign and Count: one of the choices. */
    function pick(s, k) {
      const right = k === P.right;
      set(s, { stage: 'done', picked: k });
      G.lessonResult(right ? 'win' : 'fail', (right ? T('pick-right') : T('pick-wrong', { answer: P.choices[P.right] })) + ' ' + P.explain);
    }
    return Object.assign(L, {
      scoring: true,
      /* The buttons under the board for this step (learn.js renderLesson); returns how many. */
      buttons(box, s) {
        const st = stage(L, s), list = st === 'choose' ? CHOICES.map(k => [T('btn-' + k), () => choose(s, k)])
          : st === 'pick' ? P.choices.map((c, k) => [c, () => pick(s, k)]) : [];
        box.innerHTML = '';
        for (const [label, run] of list) {
          const b = document.createElement('button');
          b.textContent = label;
          b.addEventListener('click', () => { if (G.Lesson.s === s && stage(L, s) === st) run(); });
          box.append(b);
        }
        if (st === 'done' && s.data.picked !== undefined) { /* the choices stay on show, the right one marked */
          P.choices.forEach((c, k) => { const b = document.createElement('button'); b.textContent = c; b.disabled = true; if (k === P.right) b.className = 'primary'; box.append(b); });
        }
        return box.children.length;
      },
      /* A tap on the board is for the move step only; before it, the buttons come first (lessons.js handle). */
      blockTap(s) {
        const st = stage(L, s);
        return st === 'tap' ? '' : st === 'done' ? T('done') : T(st === 'pick' ? 'pick-first' : 'choose-first');
      },
      check(s, ev) {
        if (ev.type !== 'move') return null;
        const from = s.data.at || P.root, r = PR.step(from, ev.point);
        set(s, { at: r.at });
        if (r.reply >= 0) E.play(s, r.reply);
        if (r.result === 'right') return { status: 'win', msg: r.comment || T('right') };
        if (r.result === 'wrong') { /* why, and the right move marked */
          mark(s, PR.hint(from));
          return { status: 'fail', msg: (r.comment || P.wrongTap || T('wrong')) + '\n' + T('again') };
        }
        return { msg: r.comment ? r.comment + '\n' + T('your-move') : T('reply', { point: E.coord(P.n, r.reply) }) };
      },
      hint: s => { const st = stage(L, s); if (st !== 'tap') return []; const i = rightPoint(s); return i >= 0 ? [[i % P.n, (i / P.n) | 0]] : []; }
    });
  }
  G.scoringPuzzle = make;
})();
