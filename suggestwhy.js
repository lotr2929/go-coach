/* Go Coach — one line for each suggested move (A to E) saying what is particular about it, with evidence.
   What it does: a capture, atari, rescue, connection or cut (commentary.js), else its shape next to the nearest stone
   (solid, diagonal, one-point jump, knight's move, contact, shoulder hit …) or which corner point it takes.
   Evidence: each move is played out to the end many times (search.js ownership) and its points compared with A's,
   with the area of the board where it loses them. Local only: random games, no AI service.
   The wording is in docs/text/en/suggestwhy.md. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./text.js'));
  else root.GoSuggestWhy = factory(root.GoText);
})(typeof self !== 'undefined' ? self : this, function (TX) {
  'use strict';
  const T = (k, v) => TX.T('suggestwhy.' + k, v), W = k => TX.T('commentary.' + k);
  const LETTERS = 'ABCDEFGHJKLMNOPQRST';
  const name = (n, i) => LETTERS[i % n] + (n - ((i / n) | 0));
  const lib = (g, file) => (typeof self !== 'undefined' && self[g]) || require(file);
  const ZONES = ['upper-left-corner', 'top-side', 'upper-right-corner', 'left-side', 'centre', 'right-side', 'lower-left-corner', 'bottom-side', 'lower-right-corner'];
  const TACTICAL = ['capture', 'rescue', 'atari', 'connect', 'cut'];

  function zoneOf(n, i) {
    const x = i % n, y = (i / n) | 0, t = n / 3;
    return (y < t ? 0 : y >= n - t ? 2 : 1) * 3 + (x < t ? 0 : x >= n - t ? 2 : 1);
  }

  /* What the move at idx does, in one sentence particular to it. */
  function what(E, s, idx, color, viewer) {
    const CM = lib('GoCommentary', './commentary.js'), n = s.n, o = 3 - color;
    const d = CM.describeMove(E, s, idx, color, viewer);
    const head = CM.headline(E, s, idx, color, viewer);
    if (!d.ok || TACTICAL.some(k => d.concept === CM.IDEAS[k])) return head;
    const whose = c => (c === viewer ? W('your') : W(c === 1 ? 'blacks' : 'whites'));
    const x = idx % n, y = (idx / n) | 0;
    /* The nearest stone: by the larger of the two distances, then the smaller; an opponent's stone wins a tie. */
    let best = null;
    for (let j = 0; j < n * n; j++) {
      const c = s.board[j];
      if (!c) continue;
      const a = Math.abs(j % n - x), b = Math.abs(((j / n) | 0) - y), far = Math.max(a, b), near = Math.min(a, b);
      const key = far * 10 + near + (c === o ? 0 : 0.5);
      if (far <= 4 && (!best || key < best.key)) best = { key, j, c, far, near };
    }
    const ex = Math.min(x, n - 1 - x), ey = Math.min(y, n - 1 - y), mid = (n - 1) / 2;
    const corner = n >= 9 && ex >= 2 && ey >= 2 && ex <= 3 && ey <= 3 && x !== mid && y !== mid;
    if (best) {
      const v = { whose: whose(best.c), near: name(n, best.j) }, f = best.far, m = best.near;
      const k = best.c === color
        ? (f === 1 && m === 0 ? 'own-solid' : f === 1 ? 'own-diagonal' : f === 2 && m === 0 ? 'own-jump' : f === 2 && m === 1 ? 'own-knight' : f === 3 && m === 0 ? 'own-extend' : null)
        : (f === 1 && m === 0 ? 'opp-contact' : f === 1 ? 'opp-shoulder' : f === 2 && m === 0 ? 'opp-close' : f === 2 && m === 1 ? 'opp-knight' : 'opp-loose');
      if (k && !(corner && k === 'opp-loose')) return T(k, v);
      if (!corner) return head;
    }
    /* No stone close: which point of the open board it takes. A corner point is named by its quarter of the board. */
    if (corner) return T(ex === 2 && ey === 2 ? 'corner-33' : ex === 3 && ey === 3 ? 'corner-44' : 'corner-34', { where: W(`region.${y < mid ? 'upper' : 'lower'}-${x < mid ? 'left' : 'right'}-corner`) });
    const where = W('region.' + ZONES[zoneOf(n, idx)]);
    if (x === mid && y === mid) return T('centre-point');
    return ex <= 1 || ey <= 1 ? head : T('side', { where });
  }

  /* One line for each move in `moves` (A first), for `color` to play, written for `viewer`.
     Returns the lines, or null if cancelled. opts: { ms (play-out time per move), cancelled, before, gains, must ('save' or 'capture': A was put first by that rule), points (no comparison with A: the list shows each move's points) }. */
  async function lines(E, s, moves, color, viewer, opts) {
    opts = opts || {};
    viewer = viewer || color;
    const S = lib('GoSearch', './search.js'), n = s.n, sg = color === 1 ? 1 : -1;
    const ms = opts.ms || (n <= 9 ? 150 : n <= 13 ? 200 : 250);
    const res = [], after = [];
    for (const m of moves) {
      const t = E.clone(s);
      if (!E.play(t, m).ok) { res.push(null); after.push(null); continue; }
      const r = await S.ownership(t, { ms, cancelled: opts.cancelled });
      if (!r) return null;
      res.push(r); after.push(t);
    }
    /* The position before the move, to say what the move itself gains (Boon, 15 Dec 2026: "what a move is for") */
    let before = opts.before;
    if (!before) { const b = await S.ownership(E.clone(s), { ms, cancelled: opts.cancelled }); if (!b) return null; before = b.own; }
    const whose = c => (c === viewer ? W('your') : W(c === 1 ? 'blacks' : 'whites'));
    return moves.map((m, i) => {
      const parts = [what(E, s, m, color, viewer)], r = res[i], a = res[0];
      const g = r ? gains(n, s, after[i], before, r.own, sg, color, whose) : [];
      if (opts.gains) opts.gains[i] = g.join(' '); /* for the fight reading (reading.js), which writes its own lines */
      parts.push(...g);
      if (r && a && !opts.points) { /* opts.points: the list shows KataGo's points for each move, so no comparison sentence */
        if (i === 0) {
          const p = Math.round(sg * r.diff);
          parts.push(Math.abs(p) < 1 ? T('best-even') : p > 0 ? T('best-ahead', { points: p, whose: whose(color) }) : T('best-behind', { points: -p, other: whose(3 - color) }));
        } else {
          const gap = sg * (a.diff - r.diff);
          if (gap < -2) parts.push(T((opts.must ? 'more-' + opts.must : 'more') + (a.kata ? '-katago' : ''), { points: Math.round(-gap) })); /* A put first by a rule (coaching.js) */
          else if (gap < 2) parts.push(T('same'));
          else {
            const z = new Float32Array(9);
            for (let q = 0; q < n * n; q++) z[zoneOf(n, q)] += sg * (a.own[q] - r.own[q]);
            let k = 0;
            for (let q = 1; q < 9; q++) if (z[q] > z[k]) k = q;
            parts.push(z[k] >= 1.5 ? T('less', { points: Math.round(gap), where: W('region.' + ZONES[k]) }) : T('less-spread', { points: Math.round(gap) }));
          }
        }
      }
      return parts.join(' ');
    });
  }

  /* What the move changes on the board, from games played out before and after it: the points it gains (3 or more) and the
     area where most of them are, and the opponent's stones whose chances fall sharply. */
  function gains(n, s, t, before, own, sg, color, whose) {
    const out = [], z = new Float32Array(9), weak = [];
    let total = 0;
    for (let q = 0; q < n * n; q++) {
      const d = sg * (own[q] - before[q]);
      z[zoneOf(n, q)] += d; total += d;
      if (s.board[q] === 3 - color && t.board[q] === 3 - color && d >= 0.4 && sg * before[q] <= 0.3) weak.push(name(n, q));
    }
    let k = 0;
    for (let q = 1; q < 9; q++) if (z[q] > z[k]) k = q;
    if (total >= 3) out.push(T('gains', { points: Math.round(total), where: W('region.' + ZONES[k]) }));
    if (weak.length) out.push(T('weakens', { other: whose(3 - color), stones: weak.slice(0, 4).join(', ') + (weak.length > 4 ? ' …' : '') }));
    return out;
  }

  return { lines, what };
});
