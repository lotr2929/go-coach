/* Go Coach - the computer playing at a rank (Boon, 28 Nov 2026: no more Easy, Medium and Hard; the computer plays at 30 kyu,
   29, 28 and so on, as strong as the engine can go; the coach always plays at the strongest).
   One strength setting x, from 0 (strongest) to 1 (weakest), sets three things:
   - thinking time for the tree search (search.js), from STRONG_MS at x = 0 down to WEAK_MS at x = 1;
   - how often it plays a move other than its best: the searched moves are chosen in proportion to visits^(1 / temperature),
     with temperature = x * T_MAX (at x = 0 always the most visited move);
   - at weak ranks, now and then a plausible-looking move played without reading ahead (engine.js candidates), with chance
     x * x * UNREAD, as a beginner does.
   Which x plays at which rank is measured against KataGo on each board size (tools/katago/match.js) and kept in CAL: pairs of
   [kyu, x], strongest first. Ranks between two pairs are interpolated; ranks outside them use the nearest pair's slope.
   KataGo's human-style model only goes down to 20 kyu, so weaker ranks are estimates until players' results correct them.
   Local only: no network. No DOM here; play.js calls choose(). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GoRank = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const STRONG_MS = 3500, WEAK_MS = 300, T_MAX = 2, UNREAD = 0.5;
  const WEAKEST = 30;
  /* Settings per board size: [kyu, x]. 9×9 measured against KataGo (28-29 Nov 2026, 117 games, about ±1 grade; weaker than
     20 kyu through handicap games, one stone counted as 3 grades). 13×13 measured (29 Nov 2026, 90 games, about ±1 grade;
     one stone counted as 2 grades; at x = 0 and 0.2 it plays about the same). 19×19 measured (29 Nov 2026, 32 games, about
     ±1.5 grades) from x = 0 to 0.6; weaker settings follow the 13×13 spacing (at most 5 handicap stones, worth too little there).
     The search thinks for a fixed time, so a slow phone plays somewhat weaker than these measurements (made on a server). */
  const CAL = {
    9: [[8, 0], [10, 0.2], [17.5, 0.4], [24.5, 0.6], [29, 0.8], [31.7, 1]],
    13: [[11, 0], [12, 0.2], [19, 0.4], [25, 0.6], [28, 0.8], [31, 1]],
    19: [[14, 0], [17.5, 0.2], [18.5, 0.4], [24.5, 0.6], [28, 0.8], [31, 1]]
  };
  const table = n => CAL[n <= 9 ? 9 : n <= 13 ? 13 : 19];

  /* The strongest rank the computer can play on this board size (a smaller kyu number is stronger). */
  const strongest = n => table(n)[0][0];

  /* The strength setting for a rank on this board size, kept between 0 and 1. */
  function xFor(n, kyu) {
    const t = table(n);
    let i = 0;
    while (i < t.length - 2 && kyu > t[i + 1][0]) i++;
    const [k0, x0] = t[i], [k1, x1] = t[i + 1];
    const x = x0 + (x1 - x0) * (kyu - k0) / (k1 - k0);
    return Math.max(0, Math.min(1, x));
  }

  /* Picks from `list` in proportion to weight(item). */
  function weighted(list, weight) {
    const w = list.map(weight), total = w.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    for (let i = 0; i < list.length; i++) { r -= w[i]; if (r <= 0) return list[i]; }
    return list[list.length - 1];
  }

  /* Chooses the computer's move at `opts.rank` (kyu), or at strength setting `opts.x` when measuring. E is engine.js, S the search (search.js or parallel.js).
     Returns { move, note, winrate } (move -1 is a pass), or null if cancelled. */
  async function choose(E, S, s, color, opts) {
    opts = opts || {};
    const n = s.n, N = n * n, x = opts.x != null ? opts.x : xFor(n, opts.rank == null ? WEAKEST : opts.rank); /* x: measuring only */
    const last = s.moves[s.moves.length - 1], oppPassed = !!last && last.i === -1;
    const cands = E.candidates(s, color, 0.6);
    const noteFor = m => { const c = cands.find(q => q.move === m); return c ? E.describe(c) : E.describe({ why: [], edge: -1 }); };
    if (cands.length && Math.random() < x * x * UNREAD) {
      const pick = cands[(Math.random() * Math.min(5, cands.length)) | 0];
      return { move: pick.move, note: noteFor(pick.move) };
    }
    const ms = Math.round(WEAK_MS + (STRONG_MS - WEAK_MS) * (1 - x) * (1 - x));
    const r = await S.search(s, color, { ms, oppPassed: oppPassed || N * 0.45 < s.moves.length, cancelled: opts.cancelled });
    if (!r) return null;
    const temp = x * T_MAX, best = r.moves[0];
    let pick = best;
    if (best && temp > 0.05) {
      const pool = r.moves.filter(m => m.move >= 0 && m.visits > 0);
      if (pool.length) pick = weighted(pool, m => Math.pow(m.visits, 1 / temp));
    }
    if (!pick || pick.move < 0) return { move: -1, note: E.nothingLeft(), winrate: best ? best.winrate : 0.5 };
    return { move: pick.move, note: noteFor(pick.move), winrate: pick.winrate };
  }

  return { choose, xFor, strongest, WEAKEST, CAL };
});
