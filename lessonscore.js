/* Go Coach — the score bar in lessons (Boon, 13 Dec 2026: "the lessons must show how the app works"; Lesson 1 asks the player
   to watch the score change). While a lesson is open (not a puzzle), the bar above the board shows the coach's estimate for
   the lesson's position, drawn as coaching.js paintPos draws it in a game: "● +4.8" when Black is ahead, "+4.8 ○" when White
   is. It is worked out the same way, by random games played out from the position (search.js), after every change. */
(() => {
  'use strict';
  const G = window.GC, { $, E } = G;
  const T = (k, v) => window.GoText.T('coaching.' + k, v); /* the bar's tip: coaching.md estimate */
  let tok = 0, lastSig = '', last = null; /* last: the estimate for lastSig, shown again after each redraw (renderLesson hides the bar) */
  const on = () => !!(G.Lesson && G.Lesson.on && G.Lesson.s && !(G.isPuzzle && G.isPuzzle()));
  function paint(lead, n) {
    const el = $('#posInfo');
    const scale = n <= 9 ? 4 : n <= 13 ? 7 : 10;
    const p = Math.max(3, Math.min(97, Math.round(100 / (1 + Math.exp(-lead / scale)))));
    const pts = Math.abs(lead).toFixed(1), black = lead >= 0;
    el.hidden = false; el.style.opacity = '1';
    $('#posB').style.width = p + '%'; $('#posL').textContent = black ? '● +' + pts : '●'; $('#posR').textContent = black ? '○' : '+' + pts + ' ○';
    el.title = T('estimate', { side: G.colourName(black ? 1 : 2), points: pts });
  }
  async function refresh() {
    if (!on()) return;
    const s = G.Lesson.s, sig = s.n + ':' + s.board.join('') + ':' + s.turn;
    if (sig === lastSig) { if (last) paint(last.lead, last.n); return; }
    last = null;
    lastSig = sig;
    const mine = ++tok;
    const o = await window.GoSearch.ownership(E.clone(s), { ms: s.n <= 9 ? 600 : 900, cancelled: () => mine !== tok || !on() });
    if (o && mine === tok && on()) { last = { lead: o.diff, n: s.n }; paint(o.diff, s.n); }
  }
  /* The lesson redraws its turn line on every change (learn.js renderLesson): a sign to look again. */
  new MutationObserver(() => { if (on()) setTimeout(refresh, 0); else lastSig = ''; })
    .observe($('#whoTurn'), { childList: true, characterData: true, subtree: true });
})();
