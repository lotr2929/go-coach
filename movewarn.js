/* Go Coach — KataGo's warnings after your move in Coach mode (Boon, 18 Dec 2026: "You can say, this move exposes you to
   attack ... from H7. You can warn the player. Be careful. This position is very exposed."). The coach never says a move
   is worse than one it prefers unless asked; it warns of the danger instead:
   - the opponent's likely answer, when it attacks your stones (atari, cut, capture, approach);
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

  /* s: the position before your move at idx. Says the warnings (if any) and resolves when done. */
  G.coachWarn = async (s, idx) => {
    const P = G.Play, E = G.E, K = window.GoKata, CM = window.GoCommentary;
    if (!K || !K.ready() || G.settings.mode !== 'coach' || G.boardMode() || P.both || P.guided || idx < 0) return;
    const color = s.turn, t = E.clone(s);
    if (!E.play(t, idx).ok) return;
    const now = P.s, count = now && now.moves.length;
    if (game !== now) { game = now; warned = new Map(); }
    const [r, k] = await Promise.all([K.think(t, 8), K.ownership(t)]);
    if (P.s !== now || P.s.moves.length !== count) return; /* the game moved on */
    const n = s.n, lines = [];
    const rep = r && r.moves.find(m => m.move >= 0);
    if (rep) {
      const d = CM.describeMove(E, t, rep.move, 3 - color, color);
      if (d.ok && d.kinds[0] && ATTACK.has(d.kinds[0])) lines.push(T('warn-reply', { player: G.colourName(3 - color), point: E.coord(n, rep.move), what: firstSentence(d.points[0]).replace(/^It /, 'it ') }));
    }
    if (k) for (const g of exposed(E, t, k.own, color).slice(0, 2)) {
      const key = g.stones[0], pct = Math.round(g.live * 100), last = warned.get(key);
      if (last !== undefined && last - pct < 10) continue; /* said already, and no worse by 10% */
      warned.set(key, pct);
      lines.push(T(g.stones.length > 1 ? 'warn-exposed-n' : 'warn-exposed-1', { stones: g.stones.slice(0, 3).map(i => E.coord(n, i)).join(', ') + (g.stones.length > 3 ? '…' : ''), pct }));
    }
    if (lines.length) G.say(lines.join('\n'));
  };
})();
