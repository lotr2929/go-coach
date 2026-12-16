/* Go Coach — the engine's analysis: who owns each point (the Territory map and the score bar), ranking candidate moves by
   random games played to the end (Analyse, Hint, review), and which stones are dead when a game is counted. Split from
   engine.js on 16 Dec 2026; it adds itself to GoEngine, so callers use E.analyse, E.territory, E.estimateDead, E.stateAt and
   E.clone as before. Local only: random games, no network. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory; /* engine.js calls it with itself */
  else Object.assign(root.GoEngine, factory(root.GoEngine));
})(typeof self !== 'undefined' ? self : this, function (E) {
  'use strict';
  const { geom, allGroups, tryPlay, newState, play, pass, scoreArea, runPlayout, candidates, heuristic, describe } = E;
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const tick = () => new Promise(r => setTimeout(r, 0));

  /* ---------- dead-stone estimate for scoring ---------- */
  async function estimateDead(s, sims, cancelled) {
    const n = s.n, N = n * n, g = geom(n);
    const cnt = [null, new Int32Array(N), new Int32Array(N)];
    let t = now();
    for (let k = 0; k < sims; k++) {
      const fb = runPlayout(g, s.board, s.turn, -1, -1, N * 2);
      const sc = scoreArea(n, fb);
      for (let i = 0; i < N; i++) {
        const owner = fb[i] || sc.terr[i];
        if (owner) cnt[owner][i]++;
      }
      if (now() - t > 25) { await tick(); t = now(); if (cancelled && cancelled()) return new Set(); }
    }
    const dead = new Set();
    for (const gr of allGroups(n, s.board)) {
      let opp = 0;
      for (const st of gr.stones) opp += cnt[3 - gr.color][st];
      if (opp / (gr.stones.length * sims) > 0.6) for (const st of gr.stones) dead.add(st);
    }
    return dead;
  }

  /* ---------- analysis ---------- */
  function clone(s) {
    return Object.assign({}, s, { board: s.board.slice(), caps: s.caps.slice(), moves: s.moves.slice(), hist: s.hist.slice() });
  }
  function stateAt(s, k) {
    const ns = newState(s.n, s.handicap);
    ns.komi = s.komi;
    for (let q = 0; q < k && q < s.moves.length; q++) {
      const m = s.moves[q];
      if (m.i < 0) pass(ns); else play(ns, m.i);
    }
    return ns;
  }
  /* Estimates who owns each point by playing random games to the end: either sims games, or (with opts.ms) as many as fit in that many
     milliseconds, at least 10. opts.progress(own, games) is called now and then while it runs, so a map can firm up on screen. */
  async function territory(s, sims, cancelled, opts) {
    opts = opts || {};
    const n = s.n, N = n * n, g = geom(n), ms = opts.ms || 0;
    const raw = new Float32Array(N);
    let diff = 0, k = 0, t = now(), t0 = t, tp = t;
    const average = () => { const o = new Float32Array(N); for (let i = 0; i < N; i++) o[i] = raw[i] / (k || 1); return o; };
    while (ms ? (now() - t0 < ms || k < 10) : k < sims) {
      const fb = runPlayout(g, s.board, s.turn, s.ko, s.last, N * 2);
      const sc = scoreArea(n, fb);
      diff += sc.black - sc.white;
      for (let i = 0; i < N; i++) {
        const o = fb[i] || sc.terr[i];
        if (o === 1) raw[i]++; else if (o === 2) raw[i]--;
      }
      k++;
      if (now() - t > 25) {
        await tick(); t = now();
        if (cancelled && cancelled()) return null;
        if (opts.progress && now() - tp > 400) { tp = now(); opts.progress(average(), k); }
      }
    }
    return { own: average(), diff: diff / (k || 1) - s.komi, sims: k };
  }
  // Rank candidate moves for `color` by Monte Carlo win rate. `include` lists extra moves to evaluate (e.g. the move actually played).
  async function analyse(s, color, opts) {
    opts = opts || {};
    const n = s.n, N = n * n, g = geom(n);
    const ms = opts.ms || (n <= 9 ? 1500 : 2500);
    const K = opts.k || 6;
    const stones = [];
    for (let i = 0; i < N; i++) if (s.board[i]) stones.push(i);
    const list = candidates(s, color, 0).slice(0, K);
    for (const m of opts.include || []) {
      if (m < 0 || list.some(c => c.move === m)) continue;
      const h = heuristic(g, s.board, m, color, s.ko, stones);
      const edge = Math.min(m % n, (m / n) | 0, n - 1 - (m % n), n - 1 - ((m / n) | 0));
      list.push({ move: m, score: h ? h.score : -10, why: h ? h.why : [], edge: h ? h.edge : edge, forced: true });
    }
    const arms = [];
    for (const c of list) {
      const r = tryPlay(g, s.board, c.move, color, s.ko);
      if (r.ok) arms.push({ move: c.move, note: describe(c), h: c.score, board: r.board, ko: r.ko, w: 0, v: 0, forced: !!c.forced });
    }
    let own = null;
    if (!arms.length) {
      own = await territory(s, 60, opts.cancelled);
      return { moves: [], own: own && own.own, diff: own ? own.diff : 0, sims: own ? own.sims : 0 };
    }
    const sim = a => {
      const fb = runPlayout(g, a.board, 3 - color, a.ko, a.move, N * 2);
      const sc = scoreArea(n, fb);
      a.v++; if ((color === 1) === (sc.black - sc.white - s.komi > 0)) a.w++;
    };
    let total = 0, t0 = now(), ty = t0;
    while (now() - t0 < ms) {
      let best = null, bv = -1;
      for (const a of arms) {
        const u = a.v === 0 ? 10 : a.w / a.v + 0.45 * Math.sqrt(Math.log(total + 1) / a.v) + 0.15 * Math.tanh(a.h / 10) / Math.sqrt(1 + a.v);
        if (u > bv) { bv = u; best = a; }
      }
      sim(best); total++;
      if (now() - ty > 25) { await tick(); ty = now(); if (opts.cancelled && opts.cancelled()) return null; }
    }
    for (const a of arms) while (a.v < 40) sim(a);
    const moves = arms.map(a => ({ move: a.move, wr: a.w / a.v, v: a.v, note: a.note, forced: a.forced }));
    moves.sort((a, b) => b.wr - a.wr || b.v - a.v);
    own = await territory(s, n <= 9 ? 200 : n <= 13 ? 100 : 40, opts.cancelled);
    if (!own) return null;
    return { moves, own: own.own, diff: own.diff, sims: own.sims };
  }

  return { estimateDead, clone, stateAt, territory, analyse };
});
