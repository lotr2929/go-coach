/* Go Coach — Learn by playing, Level 1 (30 kyu): Discovering Go (Boon, 28 Nov 2026; tried on the artifact first). The whole game
   at the end of the Basic course (learn.js wholeGame), and on its own when asked for ("level 1", "learn by playing").
   A fresh 9×9 game against the computer (you play Black). The computer plays an easy game, but at the right moments it sets up the
   level's lessons on purpose (play.js asks G.learnMove): it touches your stone (liberties), puts one of your stones in atari that
   you can save (escape), and leaves one of its own stones with one liberty (capture). The coach guides you at each moment; if you
   miss, the computer really does capture or escape, and Undo lets you try again. The game is played to the count (play.js asks
   G.learnOn before resigning). Everything is read by Go Coach's own engine: no AI service.
   Wording: docs/text/en/learnplay.md. */
(() => {
  'use strict';
  const G = window.GC, E = window.GoEngine;
  const T = (k, v) => window.GoText.T('learnplay.' + k, v);
  const say = t => G.say && G.say(t);
  const C = { on: false, s: null, done: {}, task: null, moves: 0, said: {}, map: null, mapTok: 0 };
  const H = 1, W = 2; /* the learner plays Black */
  const pt = i => E.coord(C.s.n, i);
  const libs = (b, i) => E.flood(E.geom(C.s.n), b, i).libs;
  const LESSONS = ['l1', 'l2', 'l3', 'l4', 'l5', 'l6'];
  const tick = k => { C.done[k] = true; };
  const progress = () => LESSONS.map((id, k) => (C.done[k] ? '✓ ' : '• ') + (k + 1) + '. ' + T('lesson.' + id)).join('\n');

  /* ---------- the computer's lesson moves ---------- */
  const legal = (s, i, c) => { const r = E.tryPlay(E.geom(s.n), s.board, i, c, s.ko); return r.ok ? r : null; };
  const empties = s => [...s.board.keys()].filter(i => !s.board[i]);
  const nb = (s, i) => E.geom(s.n).nb[i];
  /* Lesson 2: touch the learner's last stone, on the side with the most room. */
  function touchMove(s) {
    const last = [...s.moves].reverse().find(m => m.c === H && m.i >= 0);
    if (!last) return null;
    let best = null;
    for (const p of nb(s, last.i)) {
      if (s.board[p]) continue;
      const r = legal(s, p, W); if (!r) continue;
      const room = libs(r.board, p).length;
      if (!best || room > best.room) best = { move: p, room };
    }
    return best && best.room >= 3 ? best.move : null;
  }
  /* Lesson 3: put a small Black group in atari, where Black can escape to three or more liberties. */
  function atariMove(s) {
    const out = [];
    for (const p of empties(s)) {
      const r = legal(s, p, W); if (!r || r.captured.length) continue;
      if (libs(r.board, p).length < 2) continue; /* White's stone must not be capturable at once */
      for (const a of E.allGroups(s.n, r.board)) {
        if (a.color !== H || a.libs.length !== 1 || a.stones.length > 3 || !a.stones.some(x => nb(s, p).includes(x))) continue;
        const esc = legal({ n: s.n, board: r.board, ko: -1 }, a.libs[0], H);
        if (esc && !esc.captured.length && libs(esc.board, a.libs[0]).length >= 3) out.push({ move: p, target: a.stones[0], lib: a.libs[0] });
      }
    }
    return out.length ? out[Math.floor(Math.random() * out.length)] : null;
  }
  /* Lesson 4: a White stone with one liberty left, beside Black stones, that Black can capture. */
  function selfAtariMove(s) {
    const out = [];
    for (const p of empties(s)) {
      if (nb(s, p).some(x => s.board[x] === W)) continue; /* a lone stone, easy to see */
      if (nb(s, p).filter(x => s.board[x] === H).length < 2) continue;
      const r = legal(s, p, W); if (!r || r.captured.length) continue;
      const l = libs(r.board, p);
      if (l.length !== 1) continue;
      if (E.allGroups(s.n, r.board).some(a => a.color === H && a.libs.length === 1)) continue; /* no counter-atari */
      const cap = legal({ n: s.n, board: r.board, ko: -1 }, l[0], H);
      if (cap && cap.captured.includes(p)) out.push({ move: p, lib: l[0] });
    }
    return out.length ? out[Math.floor(Math.random() * out.length)] : null;
  }

  /* The computer's move in a Level 1 game when a lesson move is due (play.js maybeAI); null lets it play its usual easy move. */
  function learnMove(s) {
    if (!C.on || s !== C.s || s.turn !== W) return null;
    const t = C.task, k = s.moves.length;
    if (t && t.type === 'escape' && libs(s.board, t.target).length === 1 && s.board[t.target] === H) { t.punish = k + 1; return t.lib; } /* not saved: capture it */
    if (t && t.type === 'capture' && s.board[t.stone] === W) { /* not captured: White escapes if it can */
      const r = legal(s, t.lib, W);
      if (r && libs(r.board, t.lib).length >= 2) { t.punish = k + 1; return t.lib; }
    }
    if (!C.done[1] && k <= 4) { const m = touchMove(s); if (m !== null) { C.staged = 'touch'; return m; } }
    if (C.done[1] && !C.done[2] && !C.task && k >= 6) { const m = atariMove(s); if (m) { C.staged = 'atari'; C.next = m; return m.move; } }
    if (C.done[2] && !C.done[3] && !C.task) { const m = selfAtariMove(s); if (m) { C.staged = 'selfatari'; C.next = m; return m.move; } }
    return null;
  }

  /* ---------- the coach ---------- */
  function afterComputer(m) {
    const s = C.b, at = pt(m.i);
    const staged = C.staged; C.staged = null;
    if (m.i < 0) { say(T('white-passes')); return; }
    if (C.task && C.task.punish === C.moves + 1) {
      const t = C.task; t.shown = true; /* kept, so that Undo brings the lesson back */
      if (t.type === 'escape') say(T(m.cap > 1 ? 'captured-many' : 'captured-one', { point: at, count: m.cap }));
      else say(T('escaped', { point: at, count: libs(s.board, t.lib).length }));
      return;
    }
    /* The same lessons when they come up in the game by themselves. */
    if (!staged && !C.done[1] && nb(s, m.i).some(x => s.board[x] === H)) C.staged = 'touch';
    if (!staged && C.done[1] && !C.done[2] && !C.task) {
      const a = E.allGroups(s.n, s.board).find(x => x.color === H && x.libs.length === 1 && nb(s, m.i).some(y => x.stones.includes(y)));
      const esc = a && legal(s, a.libs[0], H);
      if (esc && libs(esc.board, a.libs[0]).length >= 2) { C.staged = 'atari'; C.next = { target: a.stones[0], lib: a.libs[0] }; }
    }
    if (!staged && C.done[2] && !C.done[3] && !C.task && s.board[m.i] === W && libs(s.board, m.i).length === 1) {
      const l = libs(s.board, m.i)[0], cap = legal(s, l, H);
      if (cap && cap.captured.includes(m.i)) { C.staged = 'selfatari'; C.next = { lib: l }; }
    }
    if (!staged && C.staged) return afterComputer(m);
    if (staged === 'touch') {
      const a = nb(s, m.i).filter(x => s.board[x] === H).map(x => E.flood(E.geom(s.n), s.board, x))[0];
      tick(1);
      /* (Boon, 29 Nov 2026) Its liberties are ringed on the board until your next move (play.js clears Play.hint on a move). */
      if (G.Play.s === C.s) { G.Play.hint = a.libs.slice(); G.renderPlay(); }
      say(T('liberties', { point: at, stone: pt(a.stones[0]), count: a.libs.length, list: a.libs.map(pt).join(', '), white: libs(s.board, m.i).length }));
      return;
    }
    if (staged === 'atari') {
      const t = C.next; C.task = { type: 'escape', target: t.target, lib: t.lib, at: s.moves.length };
      const a = E.flood(E.geom(s.n), s.board, t.target), many = a.stones.length > 1;
      say(T(many ? 'atari-many' : 'atari-one', { point: at, stones: many ? a.stones.map(pt).join(', ') : pt(t.target), liberty: pt(t.lib) }));
      return;
    }
    if (staged === 'selfatari') {
      const t = C.next; C.task = { type: 'capture', stone: m.i, lib: t.lib, at: s.moves.length };
      say(T('capture', { point: at, liberty: pt(t.lib) }));
      return;
    }
    if (!C.done[5] && s.moves.length >= 30 && !C.said.territory) { C.said.territory = true; say(T('territory')); }
  }
  function afterHuman(m) {
    const s = C.b;
    if (m.i < 0) return;
    if (!C.said.first) { C.said.first = true; tick(0); say(T('first-stone', { point: pt(m.i), count: libs(s.board, m.i).length })); }
    const t = C.task;
    if (t && t.shown) { C.task = null; return; } /* played on instead of Undo: the lesson comes round again later */
    if (!t) return;
    if (t.type === 'escape') {
      if (s.board[t.target] !== H) return;
      const l = libs(s.board, t.target).length;
      if (l >= 2) {
        C.task = null; tick(2);
        say(T(m.i === t.lib ? 'saved-joined' : 'saved-away', { count: l }) + (l === 2 ? ' ' + T('saved-tight') : '') + '\n\n' + progress());
      } else say(T('still-atari', { liberty: pt(t.lib) }));
    } else if (t.type === 'capture') {
      if (s.board[t.stone] === W) { say(T('not-captured', { point: pt(t.stone), liberty: pt(t.lib) })); return; }
      C.task = null; tick(3);
      say(T('captured', { progress: progress() }));
      wherePlay();
    }
  }
  /* Lesson 5 (Boon, 29 Nov 2026): where to play, straight after capturing, with the territory map of this game on the board.
     The map is Learn by playing's own (terr.js shows it through G.learnMap); it stays until the learner's next move. */
  async function wherePlay() {
    tick(4);
    say(T('where-to-play'));
    const s = E.clone(C.s), mine = ++C.mapTok, gone = () => !C.on || C.mapTok !== mine;
    const r = await E.territory(s, 0, gone, { ms: 1500 });
    if (r && !gone()) { C.map = r.own; G.renderPlay(); }
  }
  const learnMap = () => (C.on && C.map && G.Play.s === C.s && !(G.Lesson && G.Lesson.on) ? C.map : null);

  function atCount() {
    if (C.said.count) return;
    C.said.count = true; tick(5);
    const sc = E.scoreArea(C.s.n, C.s.board, G.Play.dead), w = sc.white + 6.5;
    say(T(sc.black > w ? 'count-black' : 'count-white', { black: sc.black, white: sc.white, total: w, margin: Math.abs(sc.black - w), progress: progress() }));
  }

  /* Follows the game: each new move, an undo, the count. */
  const clearMap = () => { C.mapTok++; if (C.map) { C.map = null; G.renderPlay(); } };
  document.addEventListener('gc:play-changed', () => setTimeout(() => {
    const P = G.Play;
    if (!C.on) return;
    if (P.s !== C.s) { C.on = false; return; } /* a new game ends the lesson game */
    const k = P.s.moves.length;
    if (k < C.moves) { /* undo */
      clearMap();
      if (C.task && C.task.at > k) C.task = null;
      if (C.task) { C.task.punish = 0; C.task.shown = false; }
      C.moves = k; return;
    }
    for (; C.moves < k; C.moves++) {
      const m = P.s.moves[C.moves];
      C.b = E.stateAt(P.s, C.moves + 1); /* the board just after this move (the computer may already have answered) */
      if (m.c === H) { clearMap(); afterHuman(m); } else afterComputer(m);
    }
    if (P.phase === 'scoring' && !P.thinking) atCount();
  }, 0));

  function start() {
    if (G.Lesson && G.Lesson.on && !(G.isPuzzle && G.isPuzzle())) G.exitLesson(true);
    Object.assign(G.settings, { size: 9, colour: 'black', level: 'easy', handicap: 0 }); /* the mode is left as it is (Boon, 29 Nov 2026) */
    if (G.saveSettings) G.saveSettings();
    C.on = false;
    G.startNewGame();
    Object.assign(C, { on: true, s: G.Play.s, done: {}, task: null, moves: 0, said: {}, map: null });
    say(T('start', { progress: progress() }));
  }

  Object.assign(G, { learnByPlaying: start, learnMove, learnMap, learnOn: s => C.on && (!s || s === C.s) });
})();
