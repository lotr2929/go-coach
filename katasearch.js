/* Go Coach — the KataGo search (Boon, 16 Dec 2026). A small tree search guided by KataGo's network, as KataGo itself searches
   (PUCT: each move is tried in proportion to the network's liking for it and how well it has done so far). Each "visit" asks the
   network about one new position. Runs in the KataGo worker (katago.js); `evaluate` is the network, given by the caller.
   Positions are kataboard.js positions plus `passes` (passes in a row; two end the game, counted by area under Chinese rules).
   Local only: no network. No DOM; also runs in Node for the tests. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./kataboard.js'));
  else root.GoKataSearch = factory(root.GoKataBoard);
})(typeof self !== 'undefined' ? self : this, function (K) {
  'use strict';
  const CPUCT = 1.1, FPU = 0.2;

  /* The position after move m (m = n * n is a pass). */
  function after(pos, m) {
    const n = pos.n, N = n * n, g = K.geom(n);
    let board = pos.board, ko = -1;
    if (m < N) { const r = K.play(g, pos.board, m, pos.turn); board = r.b; ko = r.ko; }
    return {
      n, board, ko, turn: 3 - pos.turn, komi: pos.komi, passes: m < N ? 0 : (pos.passes || 0) + 1,
      moves: (pos.moves || []).slice(-4).concat([{ c: pos.turn, i: m < N ? m : -1 }]),
      prev: [{ board: pos.board, ko: pos.ko }].concat((pos.prev || []).slice(0, 1))
    };
  }
  /* The game is over (two passes): 1 if the player to move has won by area, else 0. */
  function finalValue(pos) {
    const ar = K.area(pos.n, pos.board);
    let black = 0;
    for (let i = 0; i < ar.length; i++) black += ar[i] === 1 ? 1 : ar[i] === 2 ? -1 : 0;
    const lead = pos.turn === 1 ? black - pos.komi : pos.komi - black;
    return { value: lead > 0 ? 1 : lead < 0 ? 0 : 0.5, lead };
  }

  /* A tree node: the position, its legal moves with the network's priors, and per move the visits and total value. */
  async function expand(pos, evaluate, root) {
    if ((pos.passes || 0) >= 2) { const f = finalValue(pos); return { pos, terminal: true, value: f.value, lead: f.lead, n: 0 }; }
    const out = await evaluate(pos, root), N = pos.n * pos.n, moves = [], P = [];
    for (let m = 0; m <= N; m++) if (out.policy[m] > 0) { moves.push(m); P.push(out.policy[m]); }
    return { pos, moves, P, N: new Float64Array(moves.length), W: new Float64Array(moves.length), kids: new Array(moves.length),
      value: out.value, lead: out.lead, ownership: out.ownership, n: 0 };
  }
  /* One visit: walk down to a new position, ask the network, and add its value to every move on the way. Returns the value
     for the player to move at `node`. */
  async function visit(node, evaluate) {
    if (node.terminal) { node.n++; return node.value; }
    let best = -1, bestScore = -Infinity, seen = 0;
    for (let a = 0; a < node.moves.length; a++) if (node.N[a] > 0) seen += node.P[a];
    const sq = Math.sqrt(node.n + 1), parentQ = node.n > 0 ? node.sum / node.n : node.value;
    for (let a = 0; a < node.moves.length; a++) {
      const q = node.N[a] > 0 ? node.W[a] / node.N[a] : parentQ - FPU * Math.sqrt(seen);
      const sc = q + CPUCT * node.P[a] * sq / (1 + node.N[a]);
      if (sc > bestScore) { bestScore = sc; best = a; }
    }
    let v;
    if (!node.kids[best]) { node.kids[best] = await expand(after(node.pos, node.moves[best]), evaluate, false); v = 1 - node.kids[best].value; node.kids[best].n++; node.kids[best].sum = node.kids[best].value; }
    else v = 1 - await visit(node.kids[best], evaluate);
    node.N[best]++; node.W[best] += v; node.n++; node.sum = (node.sum || 0) + v;
    return v;
  }

  /* Searches `visits` positions from `pos`. Returns { moves: [{ move, visits, winrate, prior }] most visited first (move -1 a pass),
     winrate (for the player to move), lead (points, for the player to move), ownership (the network's, +1 the player to move's) },
     or null if cancelled. */
  async function search(pos, evaluate, opts) {
    opts = opts || {};
    const N = pos.n * pos.n, root = await expand(pos, evaluate, true);
    if (root.terminal) return null;
    root.n = 1; root.sum = root.value;
    for (let k = 1; k < (opts.visits || 1); k++) {
      if (opts.cancelled && opts.cancelled()) return null;
      await visit(root, evaluate);
    }
    const moves = root.moves.map((m, a) => ({ move: m === N ? -1 : m, visits: root.N[a], winrate: root.N[a] ? root.W[a] / root.N[a] : null, prior: root.P[a] }))
      .sort((a, b) => b.visits - a.visits || b.prior - a.prior);
    return { moves, winrate: root.sum / root.n, lead: root.lead, ownership: root.ownership };
  }

  return { search, after, finalValue };
});
