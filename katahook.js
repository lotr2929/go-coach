/* Go Coach — KataGo all the way (Boon, 16 Dec 2026: "Why not KataGo all the way?"). Once KataGo has loaded (katago.js), the
   rules engine's ways of judging a position are answered by KataGo instead, so every part of the app that uses them follows:
   - GoSearch.ownership and E.territory (who owns each point: the Territory map, the score bar, the coach's evidence in
     explain.js and suggestwhy.js, the lessons' counting) come from KataGo's ownership and lead;
   - E.estimateDead (dead stones at the count) from KataGo's ownership;
   - E.analyse (the famous games' ideas, the game review) from KataGo's search;
   - E.chooseMove (the course game's opponent, the "what happens next" lines in Explore) from KataGo at a rank for the level.
   While KataGo starts they wait for it; only if it fails (or cannot run) does the rules engine answer. Loaded before rulesets.js, which
   adjusts these for territory scoring. Local only: KataGo runs on the device (katago.js). */
(() => {
  'use strict';
  const E = window.GoEngine, S = window.GoSearch;
  /* Waits while KataGo starts (Boon, 18 Dec 2026: one or the other, never jumping between them); false only if it failed. */
  const ready = async () => !!window.GoKata && await window.GoKata.settle() === 'ready';

  const own0 = S.ownership;
  S.ownership = async (s, opts) => (await ready() && await window.GoKata.ownership(s)) || own0(s, opts);
  const terr0 = E.territory;
  E.territory = async (s, sims, cancelled, opts) => {
    const k = await ready() && await window.GoKata.ownership(s);
    if (k && opts && opts.progress) opts.progress(k.own, 1);
    return k || terr0(s, sims, cancelled, opts);
  };

  /* A group is dead when KataGo gives it to the opponent: the same line as the rules engine's (owned by the other side in
     more than 60% of its games, an average ownership below -0.2 for its own colour). */
  const dead0 = E.estimateDead;
  E.estimateDead = async (s, sims, cancelled) => {
    const k = await ready() && await window.GoKata.ownership(s);
    if (!k) return dead0(s, sims, cancelled);
    const dead = new Set();
    for (const g of E.allGroups(s.n, s.board)) {
      const sg = g.color === 1 ? 1 : -1, mine = g.stones.reduce((a, i) => a + sg * k.own[i], 0) / g.stones.length;
      if (mine < -0.2) for (const i of g.stones) dead.add(i);
    }
    return dead;
  };

  /* The rules engine's answer: { moves: [{ move, wr, v, note, forced }] best first, own, diff, sims }. A move in opts.include
     (the move played) that KataGo did not look at is judged by one look at the position after it. */
  const analyse0 = E.analyse;
  E.analyse = async (s, color, opts) => {
    opts = opts || {};
    const k = color === s.turn && await ready() && await window.GoKata.analyse(s, opts.ms || (s.n <= 9 ? 1500 : 2500));
    if (!k) return analyse0(s, color, opts);
    if (opts.cancelled && opts.cancelled()) return null;
    const cands = E.candidates(s, color, 0), note = m => E.describe(cands.find(c => c.move === m) || { why: [], edge: -1 });
    const moves = k.moves.filter(m => m.move >= 0).slice(0, opts.k || 6).map(m => ({ move: m.move, wr: m.winrate, v: m.visits, note: note(m.move), forced: false }));
    for (const m of opts.include || []) {
      if (m < 0 || moves.some(x => x.move === m)) continue;
      const t = E.clone(s);
      if (!E.play(t, m).ok) continue;
      const r = await window.GoKata.think(t, 1);
      if (r) moves.push({ move: m, wr: 1 - r.winrate, v: 1, note: note(m), forced: true });
    }
    moves.sort((a, b) => b.wr - a.wr || b.v - a.v);
    return { moves, own: k.own, diff: k.diff, sims: k.sims, kata: true };
  };

  /* KataGo's likely answer to `idx` played by `color` (reply) and its two best other moves for `color` (alts), for the coach's
     "what may happen next" and "other ideas" (commentary.js deepDiveK, explain.js). Null until KataGo has loaded. */
  E.kataNext = async (s, idx, color, replyOnly) => {
    if (!(await ready())) return null;
    const before = E.clone(s); before.turn = color;
    const t = E.clone(before);
    if (!E.play(t, idx).ok) return null;
    const [r, a] = await Promise.all([window.GoKata.think(t, 8), replyOnly ? null : window.GoKata.think(before, 8)]);
    if (!r) return null;
    const rep = r.moves.find(m => m.move >= 0);
    return { reply: rep ? rep.move : -1, alts: a ? a.moves.filter(m => m.move >= 0 && m.move !== idx).slice(0, 2).map(m => m.move) : null };
  };

  /* The old levels as ranks (rank.js): Easy the weakest, as the course game's opponent always was. */
  const RANK = { easy: 30, medium: 20, hard: 12, expert: 8 };
  const choose0 = E.chooseMove;
  E.chooseMove = async (s, color, opts) => {
    opts = opts || {};
    if (!(await ready())) return choose0(s, color, opts);
    return window.GoKata.choose(E, s, color, { rank: RANK[opts.level] || RANK.medium, cancelled: opts.cancelled });
  };
})();
