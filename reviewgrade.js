/* Go Coach — grading by points, and "should I resign?" (Boon, 24 Dec 2026). Once a game is nearly decided, every move wins (or
   loses) about equally often, so grading by the chance of winning called all of them good. With KataGo the review now counts
   the points each move lost. Pure logic, no DOM; coaching.js uses it and docs/text/en/coaching.md has the words. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GoReviewGrade = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const CHOICES = 3; /* how many of the search's favourite moves are compared with the move played */
  const kindOfPoints = p => (p < 2 ? 'good' : p < 4 ? 'slight' : p < 8 ? 'mistake' : 'blunder'); /* coaching.kind.… */

  /* The points move `idx` lost in position s, against the best of the search's favourites (moves: [{ move, v }]).
     lead(state): resolves to Black's points ahead, or null. Every position compared has the same player to move, so the
     estimate's leaning towards one side cancels out. Resolves to { points, best }, or null if it cannot be worked out. */
  async function pointsLost(E, s, idx, moves, lead) {
    const after = async m => {
      const t = E.clone(s);
      if (!E.play(t, m).ok) return null;
      const d = await lead(t);
      return d == null ? null : s.turn === 1 ? d : -d;
    };
    const mine = await after(idx);
    if (mine == null) return null;
    let best = idx, top = mine;
    for (const m of moves.filter(x => x.move !== idx).sort((a, b) => b.v - a.v).slice(0, CHOICES)) {
      const d = await after(m.move);
      if (d != null && d > top) { top = d; best = m.move; }
    }
    return { points: top - mine, best };
  }

  /* Whether to resign: lead (points ahead, for the player asking) and chance (of winning, 0 to 1).
     Returns 'ahead', 'early', 'close', 'behind' or 'resign' (coaching.resign-…). A gap one big capture could still close is
     not a reason to resign, so the gap that counts grows with the board. */
  function resignAdvice(n, played, lead, chance) {
    if (played < n) return 'early';
    if (chance >= .5) return 'ahead';
    if (chance >= .1) return 'close';
    return -lead >= (n <= 9 ? 15 : n <= 13 ? 20 : 30) && chance < .05 ? 'resign' : 'behind';
  }
  return { kindOfPoints, pointsLost, resignAdvice };
});
