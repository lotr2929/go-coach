/* Go Coach — the coach explains each stone in Lesson 1, Stones and the board (Boon, 14 Dec 2026; tried on the artifact first).
   Lesson 1 asks the player to place four stones and watch the score. The coach says, for each stone:
   - when you select a point (the first tap), the short note beside it, as in Coach mode (learn.js, play.js moveTip);
   - when you place it: how the score moved (and, if you placed it with one tap, what the stone does).
   The score is the same estimate as the bar above the board (lessonscore.js G.lessonEstimate), so the two agree.
   Points are not named: lessons hide the board's letters and numbers. Wording: docs/text/en/stonenote.md. */
(() => {
  'use strict';
  const G = window.GC, E = G.E, CM = window.GoCommentary;
  const T = (k, v) => window.GoText.T('stonenote.' + k, v);
  const who = document.getElementById('whoTurn');
  if (!who || !CM || !G.lessonEstimate) return;
  const LESSONS = ['board'];
  const lesson = () => { const L = G.Lesson; return L && L.on && L.s && G.LS.list[L.idx]; };
  const wanted = () => { const L = lesson(); return !!(L && LESSONS.includes(L.id)); };
  const score = v => T(v >= 0 ? 'score-black' : 'score-white', { points: Math.abs(v).toFixed(1) });
  const change = (a, b) => {
    const d = b - a;
    return Math.abs(d) < 0.5 ? T('hardly') : T((d >= 0 ? 'gained-black' : 'gained-white') + (Math.abs(d) >= 1.5 ? '' : '-one'), { points: Math.abs(d).toFixed(1) });
  };
  /* what a stone of colour c at i does, from Go Coach's own description of a move, without the point's name */
  const does = (s, i, c) => { try { return CM.describeMove(E, s, i, c, c).points.slice(0, 2).map(p => '• ' + p.replace(/ (at|on) [A-HJ-T]\d{1,2}\b/g, '')).join('\n'); } catch (e) { return ''; } };

  let seenPending = -1, seenMoves = -1, before = null, explained = -1, lessonId = '';
  async function look() {
    if (!wanted()) { seenPending = -1; seenMoves = -1; lessonId = ''; return; }
    const L = G.Lesson, s = L.s, id = lesson().id, moves = s.moves.length;
    if (id !== lessonId || moves < seenMoves) { /* a new lesson, or Reset */
      lessonId = id; seenMoves = moves; seenPending = L.pending; before = E.clone(s); explained = -1; return;
    }
    if (moves > seenMoves) { /* a stone was placed */
      const prev = before, m = s.moves[moves - 1];
      seenMoves = moves; seenPending = -1; before = E.clone(s);
      if (!m || m.i < 0) return;
      const [a, b] = await Promise.all([G.lessonEstimate(prev), G.lessonEstimate(s)]);
      if (a === null || b === null || !wanted()) return;
      const what = G.settings.confirm ? '' : does(prev, m.i, m.c); /* with tap twice, the note at the first tap said it */
      explained = -1;
      const first = !prev.board.some(x => x); /* the bar showed komi until now (lessonscore.js) */
      G.say(T(m.c === 1 ? 'placed-black' : 'placed-white') + '\n' + (what ? what + '\n' : '') + (first ? T('first', { score: score(b) })
        : T('went', { from: score(a), to: score(b), change: change(a, b) })));
      return;
    }
    /* A selected point gets the same short note as in Coach mode (play.js moveTip, shown by learn.js), so no chat message here. */
  }
  new MutationObserver(() => setTimeout(look, 0)).observe(who, { childList: true, characterData: true, subtree: true });
})();
