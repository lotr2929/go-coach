/* Go Coach — KataGo's warnings after your move in Coach mode (Boon, 18 Dec 2026: "You can say, this move exposes you to
   attack ... from H7. You can warn the player. Be careful. This position is very exposed."). The coach never says a move
   is worse than one it prefers unless asked; it warns of the danger instead:
   - the opponent's likely answer, when KataGo thinks it would hurt one of your groups (its chance to live drops by 15% or
     more), with the side the attack comes from; else when it attacks in plain terms (atari, cut, capture, approach);
   - your stones that KataGo thinks are in danger (average ownership below 10%, shown as a chance to live).
   Said before the computer replies (play.js waits for it, at most two seconds). Play mode stays silent (CLAUDE.md rule 8).
   Local only: KataGo runs on the device (katago.js). Wording: docs/text/en/coaching.md (warn-…). */
(() => {
  'use strict';
  const G = window.GC;
  const T = (k, v) => window.GoText.T('coaching.' + k, v);
  const ATTACK = new Set(['capture', 'atari', 'cut', 'approach']);
  const firstSentence = p => p.split(/(?<=\.)\s/)[0];
  let warned = new Map(), game = null; /* exposed groups already warned about in this game, by their first stone */

  /* Exposed groups of `color` from KataGo's ownership (Black positive), weakest first: [{ stones, live }]. */
  function exposed(E, s, own, color) {
    const sg = color === 1 ? 1 : -1, out = [];
    for (const g of E.allGroups(s.n, s.board)) {
      if (g.color !== color) continue;
      const mine = g.stones.reduce((a, i) => a + sg * own[i], 0) / g.stones.length;
      /* A lone stone in the opening is unsettled by nature: only warn about it when KataGo leans to the opponent. */
      if (mine < 0.1 && mine > -0.85 && (g.stones.length >= 2 || mine < -0.2)) out.push({ stones: g.stones, live: (mine + 1) / 2 });
    }
    return out.sort((a, b) => a.live - b.live);
  }

  /* Where `at` lies from the group, as the board is drawn (row 0 at the top): coaching.md warn-dir-… */
  function direction(n, stones, at) {
    const cx = stones.reduce((a, i) => a + i % n, 0) / stones.length, cy = stones.reduce((a, i) => a + ((i / n) | 0), 0) / stones.length;
    const dx = at % n - cx, dy = ((at / n) | 0) - cy;
    return Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'above' : 'below');
  }
  const live = (own, stones, sg) => (stones.reduce((a, i) => a + sg * own[i], 0) / stones.length + 1) / 2;
  const list = (E, n, stones) => stones.slice(0, 3).map(i => E.coord(n, i)).join(', ') + (stones.length > 3 ? '…' : '');

  /* s: the position before your move at idx. Says the warnings (if any) and resolves when done. */
  G.coachWarn = async (s, idx) => {
    const P = G.Play, E = G.E, K = window.GoKata, CM = window.GoCommentary;
    if (!K || G.settings.mode !== 'coach' || G.boardMode() || P.both || P.guided || idx < 0) return;
    if (await K.settle() !== 'ready') return;
    const color = s.turn, o = 3 - color, sg = color === 1 ? 1 : -1, t = E.clone(s);
    if (!E.play(t, idx).ok) return;
    const now = P.s, count = now && now.moves.length;
    if (game !== now) { game = now; warned = new Map(); }
    const [r, k] = await Promise.all([K.think(t, 8), K.ownership(t)]);
    const rep = r && r.moves.find(m => m.move >= 0), t2 = rep ? E.clone(t) : null;
    const k2 = t2 && E.play(t2, rep.move).ok ? await K.ownership(t2) : null;
    if (P.s !== now || P.s.moves.length !== count) return; /* the game moved on */
    const n = s.n, lines = [], said = new Set();
    /* 1. The likely answer: which of your groups it hurts most, by KataGo's chance to live before and after it. */
    if (k && k2) {
      let worst = null;
      for (const g of E.allGroups(n, t.board)) {
        if (g.color !== color) continue;
        const b = live(k.own, g.stones, sg), a = g.stones.every(i => t2.board[i] === color) ? live(k2.own, g.stones, sg) : 0;
        if (b - a >= 0.15 && a < 0.7 && (!worst || b - a > worst.b - worst.a)) worst = { g, b, a };
      }
      if (worst) {
        const st = worst.g.stones;
        lines.push(T(st.length > 1 ? 'warn-attack-n' : 'warn-attack-1', { stones: list(E, n, st), dir: T('warn-dir-' + direction(n, st, rep.move)),
          player: G.colourName(o), point: E.coord(n, rep.move), before: Math.round(worst.b * 100), after: Math.round(worst.a * 100) }));
        st.forEach(i => said.add(i));
      }
    }
    /* Otherwise, an answer that attacks in plain terms (atari, cut, capture, approach). */
    if (rep && !lines.length) {
      const d = CM.describeMove(E, t, rep.move, o, color), j = d.ok ? d.kinds.findIndex(c => ATTACK.has(c)) : -1;
      if (j >= 0) lines.push(T('warn-reply', { player: G.colourName(o), point: E.coord(n, rep.move), what: firstSentence(d.points[j]).replace(/^It /, 'it ') }));
    }
    /* 2. Your stones that are exposed already. */
    if (k) for (const g of exposed(E, t, k.own, color).slice(0, 2)) {
      if (said.has(g.stones[0])) continue;
      const key = g.stones[0], pct = Math.round(g.live * 100), last = warned.get(key);
      if (last !== undefined && last - pct < 10) continue; /* said already, and no worse by 10% */
      warned.set(key, pct);
      lines.push(T(g.stones.length > 1 ? 'warn-exposed-n' : 'warn-exposed-1', { stones: list(E, n, g.stones), pct }));
    }
    if (lines.length) G.say(lines.join('\n'));
  };
})();
