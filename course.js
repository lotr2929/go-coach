/* Go Coach — Learn by playing: what "Teach me" starts (Boon, 28-29 Nov 2026: no separate lessons; the coach teaches through
   games the computer plays to set up each lesson). First tried on the Live Go Board (tools/lgb/course.js).
   Level 1 (30 kyu), Discovering Go: a fresh 9×9 game against the computer (you play Black). The computer plays its 30 kyu game,
   but at the right moments it sets up the level's lessons on purpose: it touches your stone (liberties), puts one of your
   stones in atari that you can save (escape), and leaves one of its own stones with one liberty (capture). If you miss, it
   really does capture or escape, and Undo lets you try again. The game ends with the count (territory).
   No DOM here: courseui.js runs it in the page and test-course.js in Node. The state `st` is a plain object kept with the
   game (Play.course). The wording is in docs/text/en/course.md. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./text.js'));
  else root.GoCourse = factory(root.GoText);
})(typeof self !== 'undefined' ? self : this, function (TX) {
  'use strict';
  const T = (k, v) => TX.T('course.' + k, v);
  const H = 1, W = 2; /* the learner plays Black */

  /* The levels built so far. band: the grades (kyu) a level is for, weakest first; a provisional band until Boon's list
     of lessons per rank band arrives. */
  const LEVELS = [{ level: 1, kyu: 30, band: [30, 26], lessons: 5 }];
  const info = n => LEVELS.find(L => L.level === n);
  const fresh = level => ({ level, done: {}, task: null, moves: 0, said: {}, staged: null, next: null });

  /* Which level "Teach me" starts. grade: the player's kyu, or null before any result counts; passed: levels finished.
     why: 'first' (no grade yet), 'grade', 'again' (finished and the next level is not built) or 'not-ready'. */
  function levelFor(grade, passed) {
    if (grade === null || grade === undefined) return { level: LEVELS[0].level, why: 'first' };
    const L = LEVELS.find(x => grade <= x.band[0] && grade >= x.band[1]) || (grade > LEVELS[0].band[0] ? LEVELS[0] : null);
    if (!L) return { level: null, why: 'not-ready' };
    return { level: L.level, why: (passed || []).includes(L.level) ? 'again' : 'grade' };
  }

  const progress = st => {
    const L = info(st.level), out = [];
    for (let k = 0; k < L.lessons; k++) out.push((st.done[k] ? '✓ ' : '• ') + (k + 1) + '. ' + T(`level-${st.level}.lesson-${k + 1}`));
    return out.join('\n');
  };
  const startText = st => T('start', { level: st.level, kyu: info(st.level).kyu, title: T(`level-${st.level}.title`), progress: progress(st) }) + '\n\n' + T(`level-${st.level}.intro`);

  /* ---------- the computer's lesson moves ---------- */
  const tools = (E, s) => {
    const g = E.geom(s.n);
    return {
      g, pt: i => E.coord(s.n, i), nb: i => g.nb[i],
      libs: (b, i) => E.flood(g, b, i).libs,
      legal: (b, i, c, ko) => { const r = E.tryPlay(g, b, i, c, ko === undefined ? -1 : ko); return r.ok ? r : null; },
      empties: () => [...s.board.keys()].filter(i => !s.board[i])
    };
  };
  const pick = list => (list.length ? list[Math.floor(Math.random() * list.length)] : null);
  /* Lesson 2: touch the learner's last stone, on the side with the most room. */
  function touchMove(E, s) {
    const X = tools(E, s), last = [...s.moves].reverse().find(m => m.c === H && m.i >= 0);
    if (!last) return null;
    let best = null;
    for (const p of X.nb(last.i)) {
      if (s.board[p]) continue;
      const r = X.legal(s.board, p, W, s.ko); if (!r) continue;
      const room = X.libs(r.board, p).length;
      if (!best || room > best.room) best = { move: p, room };
    }
    return best && best.room >= 3 ? best.move : null;
  }
  /* Lesson 3: put a small Black group in atari, where Black can escape to three or more liberties. */
  function atariMove(E, s) {
    const X = tools(E, s), out = [];
    for (const p of X.empties()) {
      const r = X.legal(s.board, p, W, s.ko); if (!r || r.captured.length) continue;
      if (X.libs(r.board, p).length < 2) continue; /* White's stone must not be capturable at once */
      for (const a of E.allGroups(s.n, r.board)) {
        if (a.color !== H || a.libs.length !== 1 || a.stones.length > 3 || !a.stones.some(x => X.nb(p).includes(x))) continue;
        const esc = X.legal(r.board, a.libs[0], H);
        if (esc && !esc.captured.length && X.libs(esc.board, a.libs[0]).length >= 3) out.push({ move: p, target: a.stones[0], lib: a.libs[0] });
      }
    }
    return pick(out);
  }
  /* Lesson 4: a lone White stone with one liberty left, beside Black stones, that Black can capture. */
  function selfAtariMove(E, s) {
    const X = tools(E, s), out = [];
    for (const p of X.empties()) {
      if (X.nb(p).some(x => s.board[x] === W)) continue; /* a lone stone, easy to see */
      if (X.nb(p).filter(x => s.board[x] === H).length < 2) continue;
      const r = X.legal(s.board, p, W, s.ko); if (!r || r.captured.length) continue;
      const l = X.libs(r.board, p);
      if (l.length !== 1) continue;
      if (E.allGroups(s.n, r.board).some(a => a.color === H && a.libs.length === 1)) continue; /* no counter-atari */
      const cap = X.legal(r.board, l[0], H);
      if (cap && cap.captured.includes(p)) out.push({ move: p, lib: l[0] });
    }
    return pick(out);
  }

  /* The computer's move when a lesson is due (White to play), or null for its usual move. */
  function lessonMove(E, s, st) {
    const X = tools(E, s), t = st.task, k = s.moves.length;
    if (t && t.type === 'escape' && s.board[t.target] === H && X.libs(s.board, t.target).length === 1) { t.punish = k + 1; return t.lib; } /* not saved: capture it */
    if (t && t.type === 'capture' && s.board[t.stone] === W) { /* not captured: White escapes if it can */
      const r = X.legal(s.board, t.lib, W, s.ko);
      if (r && X.libs(r.board, t.lib).length >= 2) { t.punish = k + 1; return t.lib; }
    }
    if (!st.done[1] && k <= 4) { const m = touchMove(E, s); if (m !== null) { st.staged = 'touch'; return m; } }
    if (st.done[1] && !st.done[2] && !t && k >= 6) { const m = atariMove(E, s); if (m) { st.staged = 'atari'; st.next = m; return m.move; } }
    if (st.done[2] && !st.done[3] && !t) { const m = selfAtariMove(E, s); if (m) { st.staged = 'selfatari'; st.next = m; return m.move; } }
    return null;
  }
  /* ---------- the coach ---------- */
  /* After a White move: what the coach says (or ''). s: the game just after the move; m: the move; k: its index in s.moves. */
  function afterComputer(E, s, m, k, st) {
    const X = tools(E, s), at = m.i >= 0 ? X.pt(m.i) : '';
    const staged = st.staged; st.staged = null;
    if (m.i < 0) return T('white-passes');
    if (st.task && st.task.punish === k + 1) {
      const t = st.task; t.shown = true; /* kept, so that Undo brings the lesson back */
      if (t.type === 'escape') return m.cap > 1 ? T('punished-escape', { point: at, count: m.cap }) : T('punished-escape-one', { point: at });
      return T('punished-capture', { point: at, count: X.libs(s.board, t.lib).length });
    }
    /* The same lessons when they come up in the game by themselves. */
    let now = staged;
    if (!now && !st.done[1] && X.nb(m.i).some(x => s.board[x] === H)) now = 'touch';
    if (!now && st.done[1] && !st.done[2] && !st.task) {
      const a = E.allGroups(s.n, s.board).find(x => x.color === H && x.libs.length === 1 && X.nb(m.i).some(y => x.stones.includes(y)));
      const esc = a && X.legal(s.board, a.libs[0], H, s.ko);
      if (esc && X.libs(esc.board, a.libs[0]).length >= 2) { now = 'atari'; st.next = { target: a.stones[0], lib: a.libs[0] }; }
    }
    if (!now && st.done[2] && !st.done[3] && !st.task && s.board[m.i] === W && X.libs(s.board, m.i).length === 1) {
      const l = X.libs(s.board, m.i)[0], cap = X.legal(s.board, l, H, s.ko);
      if (cap && cap.captured.includes(m.i)) { now = 'selfatari'; st.next = { lib: l }; }
    }
    if (now === 'touch') {
      const mine = X.nb(m.i).find(x => s.board[x] === H);
      if (mine === undefined) return '';
      const a = E.flood(X.g, s.board, mine);
      st.done[1] = true;
      return T('liberties', { point: at, mine: X.pt(a.stones[0]), count: a.libs.length, list: a.libs.map(X.pt).join(', '), white: X.libs(s.board, m.i).length });
    }
    if (now === 'atari') {
      const t = st.next; st.task = { type: 'escape', target: t.target, lib: t.lib, at: s.moves.length };
      const a = E.flood(X.g, s.board, t.target);
      return T(a.stones.length > 1 ? 'atari-group' : 'atari-stone', { point: at, stones: a.stones.map(X.pt).join(', '), liberty: X.pt(t.lib) });
    }
    if (now === 'selfatari') {
      const t = st.next; st.task = { type: 'capture', stone: m.i, lib: t.lib, at: s.moves.length };
      return T('capture', { point: at, liberty: X.pt(t.lib) });
    }
    if (!st.done[4] && s.moves.length >= 30 && !st.said.territory) {
      st.said.territory = true;
      return T('territory', { komi: s.komi });
    }
    return '';
  }
  /* After a Black (the learner's) move: what the coach says (or ''). */
  function afterHuman(E, s, m, st) {
    if (m.i < 0) return '';
    const X = tools(E, s), out = [];
    if (!st.said.first) {
      st.said.first = true; st.done[0] = true;
      out.push(T('first-stone', { point: X.pt(m.i), count: X.libs(s.board, m.i).length }));
    }
    const t = st.task;
    if (t && t.shown) st.task = null; /* played on instead of Undo: the lesson comes round again later */
    else if (t && t.type === 'escape' && s.board[t.target] === H) {
      const l = X.libs(s.board, t.target).length;
      if (l >= 2) { st.task = null; st.done[2] = true; out.push(T('escaped', { count: l }) + (l === 2 ? ' ' + T('escaped-tight') : '') + '\n\n' + progress(st)); }
      else out.push(T('still-atari', { liberty: X.pt(t.lib) }));
    } else if (t && t.type === 'capture') {
      if (s.board[t.stone] === W) out.push(T('still-capture', { point: X.pt(t.stone), liberty: X.pt(t.lib) }));
      else { st.task = null; st.done[3] = true; out.push(T('captured') + '\n\n' + progress(st)); }
    }
    return out.join('\n\n');
  }
  /* Undo back to move k: forget a lesson set up after it; a lesson shown and then undone comes back. */
  function undone(st, k) {
    if (st.task && st.task.at > k) st.task = null;
    if (st.task) { st.task.punish = 0; st.task.shown = false; }
    st.moves = k;
  }
  /* Every lesson of the level came up and was learnt in this game. */
  const passed = st => { for (let k = 0; k < info(st.level).lessons; k++) if (!st.done[k]) return false; return true; };
  /* Both passed: the count, and the level is complete. */
  function countText(E, s, dead, st) {
    st.done[4] = true; st.said.count = true;
    const sc = E.scoreArea(s.n, s.board, dead), wt = sc.white + s.komi, bw = sc.black > wt;
    return T('count', { black: sc.black, white: sc.white, komi: s.komi, whiteTotal: wt, winner: T(bw ? 'black' : 'white'), margin: Math.abs(sc.black - wt) }) +
      '\n\n' + T(passed(st) ? 'level-done' : 'level-not-done', { level: st.level, progress: progress(st) });
  }

  return { LEVELS, info, fresh, levelFor, progress, startText, touchMove, atariMove, selfAtariMove, lessonMove, afterComputer, afterHuman, undone, countText, passed };
});
