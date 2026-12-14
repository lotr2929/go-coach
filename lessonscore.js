/* Go Coach — the score bar in lessons (Boon, 13 Dec 2026: "the lessons must show how the app works"; Lesson 1 asks the player
   to watch the score change). While a lesson is open (not a puzzle), the bar above the board shows the coach's estimate for
   the lesson's position, drawn as coaching.js paintPos draws it in a game: "● +4.8" when Black is ahead, "+4.8 ○" when White
   is. It is worked out the same way, by random games played out from the position (search.js), after every change. */
(() => {
  'use strict';
  const G = window.GC, { $, E } = G;
  const T = (k, v) => window.GoText.T('coaching.' + k, v); /* the bar's tip: coaching.md estimate */
  let tok = 0, lastSig = '', last = null; /* last: the estimate for lastSig, shown again after each redraw (renderLesson hides the bar) */
  /* Not on a lesson that is only read (type 'info'): its stones are a picture, not a game, so an estimate means nothing there
     (Boon, 14 Dec 2026: "+20.3" on "Where to start" confused). Nor on a quiz, where it would give the answer away. */
  const on = () => !!(G.Lesson && G.Lesson.on && G.Lesson.s && !(G.isPuzzle && G.isPuzzle()) && !(G.LS.list[G.Lesson.idx] || {}).type);
  function paint(lead, n) {
    const el = $('#posInfo');
    const scale = n <= 9 ? 4 : n <= 13 ? 7 : 10;
    const p = Math.max(3, Math.min(97, Math.round(100 / (1 + Math.exp(-lead / scale)))));
    const pts = Math.abs(lead).toFixed(1), black = lead >= 0;
    el.hidden = false; el.style.opacity = '1';
    $('#posB').style.width = p + '%'; $('#posL').textContent = black ? '● +' + pts : '●'; $('#posR').textContent = black ? '○' : '+' + pts + ' ○';
    el.title = T('estimate', { side: G.colourName(black ? 1 : 2), points: pts });
  }
  /* Each position's estimate is worked out once and kept, so the bar and anything that quotes it (a note on a stone) agree. */
  const known = new Map(), sigOf = s => s.n + ':' + s.board.join('') + ':' + s.turn;
  async function estimate(s, cancelled) {
    const sig = sigOf(s);
    if (known.has(sig)) return known.get(sig); /* a number, or the same work still running, so two askers get one answer */
    if (known.size > 200) known.clear();
    const job = window.GoSearch.ownership(E.clone(s), { ms: s.n <= 9 ? 600 : 900, cancelled }).then(o => {
      if (!o) { known.delete(sig); return null; }
      known.set(sig, o.diff);
      return o.diff;
    });
    known.set(sig, job);
    return job;
  }
  /* An empty board shows White's komi itself ("Komi +6.5 ○"), which a beginner can follow; the estimate starts with the first
     stone (Boon, 14 Dec 2026). */
  function paintKomi(k, n) {
    paint(-k, n);
    $('#posR').textContent = T('komi-bar') + ' +' + k + ' ○';
    $('#posInfo').title = T('komi-tip', { points: k });
  }
  async function refresh() {
    if (!on()) return;
    const s = G.Lesson.s, sig = sigOf(s);
    if (!s.board.some(x => x)) { lastSig = sig; last = null; tok++; paintKomi(s.komi, s.n); return; }
    if (sig === lastSig) { if (last) paint(last.lead, last.n); return; }
    last = null;
    lastSig = sig;
    const mine = ++tok;
    const lead = await estimate(s, () => !on()); /* not cancelled by a newer position: a note may be waiting for this one */
    if (lead !== null && mine === tok && on()) { last = { lead, n: s.n }; paint(lead, s.n); }
  }
  G.lessonEstimate = s => estimate(s, () => false);
  /* The lesson redraws its turn line on every change (learn.js renderLesson): a sign to look again. */
  new MutationObserver(() => { if (on()) setTimeout(refresh, 0); else lastSig = ''; })
    .observe($('#whoTurn'), { childList: true, characterData: true, subtree: true });
})();
