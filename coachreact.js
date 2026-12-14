/* Go Coach — two Coach mode details (Boon, 29 Nov 2026; tried on the artifact first). Play mode stays silent (CLAUDE.md rule 8).
   Wording: docs/text/en/coachreact.md. */
(() => {
  'use strict';
  const G = window.GC;
  const T = (k, v) => window.GoText.T('coachreact.' + k, v);
  /* 1. (Boon, 29 Nov 2026) Coach mode reacts to every move you make. Go Coach's own verdict needs the coach's analysis to have
        finished before you moved; when it has not (you moved quickly, or the analysis was skipped), the coach now says what
        your move does instead, so no move goes without a word. Play mode stays silent (CLAUDE.md rule 8). */
  const P = G.Play, CM = window.GoCommentary, E2 = G.E;
  let tapAt = 0, reacted = false, count = P && P.s ? P.s.moves.length : 0, game = P && P.s;
  const board = document.getElementById('playBoard');
  if (board) board.addEventListener('click', () => { tapAt = Date.now(); }, true);
  const verdict = G.coachVerdict;
  G.coachVerdict = (prev, i) => { const v = verdict(prev, i); if (v) reacted = true; return v; };
  const plain = () => !(G.Lesson && G.Lesson.on) && !(G.teaching && G.teaching.on) && !(G.exploring && G.exploring.on) &&
    !(G.kifu && G.kifu.on) && !(G.setupOn && G.setupOn()) && !P.both && !P.guided;
  document.addEventListener('gc:play-changed', () => {
    if (!P.s) return;
    const k = P.s.moves.length, s = P.s, fresh = s === game && k === count + 1;
    game = s; count = k;
    if (!fresh || Date.now() - tapAt > 1500 || G.settings.mode !== 'coach' || !plain()) return;
    const m = s.moves[k - 1];
    if (!m || m.c !== P.human || m.i < 0) return;
    reacted = false;
    setTimeout(() => {
      if (reacted || P.s !== s) return;
      try { G.say(T('your-move') + '\n' + CM.render(CM.describeMove(E2, E2.stateAt(s, k - 1), m.i, m.c, P.human), { bullets: 2 })); } catch (e) {}
    }, 0);
  });

  /* 2. (Boon, 29 Nov 2026) The suggested moves A to E: switching to Play mode takes them off the board, and switching back to
        Coach mode brings them back. In Play mode, Analyse (help when asked) still shows them. */
  let marksOff = (G.settings.mode || 'play') !== 'coach';
  const marks = G.anaMarks;
  G.anaMarks = () => (marksOff && G.settings.mode !== 'coach' ? {} : marks()); /* "Show suggestions" switches to Coach mode without the button */
  const modeBtn = document.getElementById('btnMode'), anaBtn = document.getElementById('btnAnalyse');
  if (modeBtn) modeBtn.addEventListener('click', () => { marksOff = G.settings.mode !== 'coach'; G.renderPlay(); });
  if (anaBtn) anaBtn.addEventListener('click', () => { marksOff = false; }, true);

})();
