/* Go Coach — the Basic course's game, also "Learn by playing" (Boon, 28 Nov 2026; 15 Dec 2026: "play with the user, so that each
   lesson continues from the previous one ... If a lesson is missed, you can teach that lesson after the game has ended").
   "Teach me", "level 1" and "learn by playing" start it: a fresh 9×9 game against the computer (you play Black), played to the
   count (play.js asks G.learnOn before resigning). Each lesson of the Basic course (lessons.js STEPS) is taught when the game reaches
   its moment, on the game's own board, and ticked (learn.js courseDone). Some moments the computer sets up on purpose (play.js asks
   G.learnMove): it touches your stone (liberties), puts one of your stones in atari that you can save, leaves one of its own with one
   liberty for you to capture, and invades your territory late in the game. The others are noticed when they happen: a group
   captured, a point where a move would be suicide, a capture that looks like suicide, a ko, a border closed, passing, neutral points,
   dead stones and the count. After the count the coach lists the lessons the game did not reach and offers them, one after another
   (learn.js startMissed). If you miss a set-up lesson, the computer really does capture or escape, and Undo lets you try again.
   Everything is read by Go Coach's own engine: no AI service. Wording: docs/text/en/learnplay.md. */
(() => {
  'use strict';
  const G = window.GC, E = window.GoEngine, LS = window.GoLessons;
  const T = (k, v) => window.GoText.T('learnplay.' + k, v);
  const say = t => G.say && t && G.say(t);
  const C = { on: false, s: null, task: null, moves: 0, said: {}, map: null, mapTok: 0, invader: -1, b: null, prev: null };
  const H = 1, W = 2; /* the learner plays Black */
  const has = id => !!(G.courseHas && G.courseHas(id)), tick = id => G.courseDone && G.courseDone(id);
  const pt = i => E.coord(C.s.n, i);
  const libs = (b, i) => E.flood(E.geom(C.s.n), b, i).libs;
  const legal = (s, i, c) => { const r = E.tryPlay(E.geom(s.n), s.board, i, c, s.ko); return r.ok ? r : null; };
  const empties = s => [...s.board.keys()].filter(i => !s.board[i]);
  const nb = (s, i) => E.geom(s.n).nb[i];
  const colour = c => G.colourName(c);
  const terrOf = (s, c) => { const t = E.scoreArea(s.n, s.board).terr; let k = 0; for (const v of t) if (v === c) k++; return k; };

  /* ---------- the computer's lesson moves ---------- */
  /* Liberties: touch the learner's last stone, on the side with the most room. */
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
  /* Atari: put a small Black group in atari, where Black can escape to three or more liberties. */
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
  /* Capture: a White stone with one liberty left, beside Black stones, that Black can capture. */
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
  /* The invader: a White stone deep inside Black's territory, with room around it, too small an area to live in. */
  function invadeMove(s) {
    const terr = E.scoreArea(s.n, s.board).terr, out = [];
    for (const p of empties(s)) {
      if (terr[p] !== H || nb(s, p).some(x => s.board[x])) continue;
      if (legal(s, p, W)) out.push(p);
    }
    return out.length >= 6 ? out[Math.floor(Math.random() * out.length)] : null; /* only into a real area of territory */
  }

  /* The computer's move when a lesson move is due (play.js maybeAI); null lets it play its usual easy move. */
  function learnMove(s) {
    if (!C.on || s !== C.s || s.turn !== W) return null;
    const t = C.task, k = s.moves.length;
    if (t && t.type === 'escape' && libs(s.board, t.target).length === 1 && s.board[t.target] === H) { t.punish = k + 1; return t.lib; } /* not saved: capture it */
    if (t && t.type === 'capture' && s.board[t.stone] === W) { /* not captured: White escapes if it can */
      const r = legal(s, t.lib, W);
      if (r && libs(r.board, t.lib).length >= 2) { t.punish = k + 1; return t.lib; }
    }
    if (t) return null;
    if (!has('liberties') && k <= 4) { const m = touchMove(s); if (m !== null) { C.staged = 'touch'; return m; } }
    if (has('liberties') && !has('atari') && k >= 6) { const m = atariMove(s); if (m) { C.staged = 'atari'; C.next = m; return m.move; } }
    if (has('liberties') && !has('capture') && k >= 8) { const m = selfAtariMove(s); if (m) { C.staged = 'selfatari'; C.next = m; return m.move; } }
    if (!has('invade') && C.invader < 0 && k >= 24) { const m = invadeMove(s); if (m !== null) { C.staged = 'invade'; return m; } }
    return null;
  }

  /* ---------- lessons noticed when they happen (either side's move) ---------- */
  /* A neutral point: a small gap of one or two empty points that touches both colours. */
  function neutral(s) {
    const g = E.geom(s.n), terr = E.scoreArea(s.n, s.board).terr, seen = new Set();
    for (const p of empties(s)) {
      if (terr[p] || seen.has(p)) continue;
      const region = [p], touch = new Set(); seen.add(p);
      for (let k = 0; k < region.length; k++) for (const q of g.nb[region[k]]) {
        if (!s.board[q]) { if (!seen.has(q)) { seen.add(q); region.push(q); } } else touch.add(s.board[q]);
      }
      if (region.length <= 2 && touch.size === 2) return p;
    }
    return -1;
  }
  function noticed(m) {
    const s = C.b, prev = C.prev, out = [], who = colour(m.c), other = colour(3 - m.c);
    if (m.i < 0) return out;
    if (!has('capture') && m.c === H && m.cap && !C.task) { tick('capture'); out.push(T('captured-natural', { point: pt(m.i), count: m.cap })); }
    if (!has('groups')) {
      const a = E.allGroups(s.n, s.board).find(x => x.stones.length > 1 && x.libs.length === 1);
      if (m.cap > 1) { tick('groups'); out.push(T('groups-captured', { player: who, point: pt(m.i), count: m.cap })); }
      else if (a && !C.task) { tick('groups'); out.push(T('groups-atari', { colour: colour(a.color), stones: a.stones.map(pt).join(', '), liberty: pt(a.libs[0]) })); }
    }
    if (!has('exception') && m.cap && nb(prev, m.i).every(x => prev.board[x] === 3 - m.c)) {
      tick('exception'); out.push(T('exception', { player: who, point: pt(m.i) }));
    }
    if (!has('ko') && s.ko >= 0) { tick('ko'); out.push(T('ko', { player: who, point: pt(m.i), ko: pt(s.ko), other })); }
    if (!has('suicide') && s.moves.length >= 8) {
      for (const p of empties(s)) {
        const c = [H, W].find(x => E.tryPlay(E.geom(s.n), s.board, p, x, -1).reason === 'suicide');
        if (!c) continue;
        tick('suicide'); out.push(T('suicide', { point: pt(p), player: colour(c), owner: colour(3 - c) }));
        if (G.Play.s === C.s) { G.Play.hint = [p]; G.renderPlay(); } /* ringed until the next move */
        break;
      }
    }
    if (!has('border') && m.c === H && s.moves.length >= 12) {
      const gain = terrOf(s, H) - terrOf(prev, H);
      if (gain >= 4) { tick('border'); out.push(T('border', { point: pt(m.i), count: gain })); }
    }
    if (C.invader >= 0 && !has('invade') && m.c === H && !s.board[C.invader]) { tick('invade'); out.push(T('invader-captured')); }
    return out;
  }
  /* Passing: the first pass in the game, and a neutral point if one is left. */
  function passed(m) {
    const out = [];
    if (m.c === W) out.push(T('white-passes'));
    if (!has('pass')) { tick('pass'); out.push(T(m.c === H ? 'pass-you' : 'pass-white')); }
    const p = neutral(C.b);
    if (p >= 0 && !has('dame')) { tick('dame'); out.push(T('dame', { point: pt(p) })); if (G.Play.s === C.s) { G.Play.hint = [p]; G.renderPlay(); } }
    return out;
  }

  /* ---------- the coach ---------- */
  function afterComputer(m) {
    const s = C.b, at = pt(m.i);
    const staged = C.staged; C.staged = null;
    if (m.i < 0) return say(passed(m).join('\n\n'));
    if (C.task && C.task.punish === C.moves + 1) {
      const t = C.task; t.shown = true; /* kept, so that Undo brings the lesson back */
      if (t.type === 'escape') say(T(m.cap > 1 ? 'captured-many' : 'captured-one', { point: at, count: m.cap }));
      else say(T('escaped', { point: at, count: libs(s.board, t.lib).length }));
      return;
    }
    /* The set-up lessons when they come up in the game by themselves. */
    let st = staged;
    if (!st && !has('liberties') && nb(s, m.i).some(x => s.board[x] === H)) st = 'touch';
    if (!st && has('liberties') && !has('atari') && !C.task) {
      const a = E.allGroups(s.n, s.board).find(x => x.color === H && x.libs.length === 1 && nb(s, m.i).some(y => x.stones.includes(y)));
      const esc = a && legal(s, a.libs[0], H);
      if (esc && libs(esc.board, a.libs[0]).length >= 2) { st = 'atari'; C.next = { target: a.stones[0], lib: a.libs[0] }; }
    }
    if (!st && has('liberties') && !has('capture') && !C.task && s.board[m.i] === W && libs(s.board, m.i).length === 1) {
      const l = libs(s.board, m.i)[0], cap = legal(s, l, H);
      if (cap && cap.captured.includes(m.i)) { st = 'selfatari'; C.next = { lib: l }; }
    }
    const out = [];
    if (st === 'touch') {
      const a = nb(s, m.i).filter(x => s.board[x] === H).map(x => E.flood(E.geom(s.n), s.board, x))[0];
      tick('liberties');
      /* (Boon, 29 Nov 2026) Its liberties are ringed on the board until your next move (play.js clears Play.hint on a move). */
      if (G.Play.s === C.s) { G.Play.hint = a.libs.slice(); G.renderPlay(); }
      out.push(T('liberties', { point: at, stone: pt(a.stones[0]), count: a.libs.length, list: a.libs.map(pt).join(', '), white: libs(s.board, m.i).length }));
    } else if (st === 'atari') {
      const t = C.next; C.task = { type: 'escape', target: t.target, lib: t.lib, at: s.moves.length };
      const a = E.flood(E.geom(s.n), s.board, t.target), many = a.stones.length > 1;
      out.push(T(many ? 'atari-many' : 'atari-one', { point: at, stones: many ? a.stones.map(pt).join(', ') : pt(t.target), liberty: pt(t.lib) }));
    } else if (st === 'selfatari') {
      const t = C.next; C.task = { type: 'capture', stone: m.i, lib: t.lib, at: s.moves.length };
      out.push(T('capture', { point: at, liberty: pt(t.lib) }));
    } else if (st === 'invade') {
      C.invader = m.i;
      out.push(T('invade', { point: at, count: libs(s.board, m.i).length }));
    }
    out.push(...noticed(m));
    if (!out.length && !has('border') && s.moves.length >= 30 && !C.said.territory) { C.said.territory = true; out.push(T('territory')); }
    say(out.join('\n\n'));
  }
  function afterHuman(m) {
    const s = C.b;
    if (m.i < 0) return say(passed(m).join('\n\n'));
    const out = [];
    if (!C.said.first) { C.said.first = true; out.push(firstStone(m)); }
    const t = C.task;
    if (t && t.shown) C.task = null; /* played on instead of Undo: the lesson comes round again later */
    else if (t && t.type === 'escape' && s.board[t.target] === H) {
      const l = libs(s.board, t.target).length;
      if (l >= 2) {
        C.task = null; tick('atari');
        out.push(T(m.i === t.lib ? 'saved-joined' : 'saved-away', { count: l }) + (l === 2 ? ' ' + T('saved-tight') : ''));
      } else out.push(T('still-atari', { liberty: pt(t.lib) }));
    } else if (t && t.type === 'capture') {
      if (s.board[t.stone] === W) out.push(T('not-captured', { point: pt(t.stone), liberty: pt(t.lib) }));
      else { C.task = null; tick('capture'); out.push(T('captured')); C.said.where = true; wherePlay(); }
    }
    out.push(...noticed(m));
    say(out.join('\n\n'));
  }
  /* The first stone: the start's lessons (board, aim, where to start) were told before it, and Your first move is judged as in
     that lesson (lessons.js firstmove). */
  function firstStone(m) {
    const L = LS.list.find(x => x.id === 'firstmove'), good = !has('firstmove') && L.check({ n: C.s.n }, { type: 'move', point: m.i }).status === 'win';
    for (const id of ['board', 'aim', 'opening']) tick(id);
    if (good) tick('firstmove');
    const head = T('first-stone', { point: pt(m.i), count: libs(C.b.board, m.i).length });
    return has('firstmove') && !good ? head : head + ' ' + T(good ? 'first-good' : 'first-other');
  }
  /* Where to play (Boon, 29 Nov 2026), straight after capturing, with the territory map of this game on the board. The map is Learn
     by playing's own (terr.js shows it through G.learnMap); it stays until the learner's next move. */
  async function wherePlay() {
    const s = E.clone(C.s), mine = ++C.mapTok, gone = () => !C.on || C.mapTok !== mine;
    setTimeout(() => say(T('where-to-play')), 0);
    const r = await E.territory(s, 0, gone, { ms: 1500 });
    if (r && !gone()) { C.map = r.own; G.renderPlay(); }
  }
  const learnMap = () => (C.on && C.map && G.Play.s === C.s && !(G.Lesson && G.Lesson.on) ? C.map : null);

  /* The count: the end's lessons on the game's own result, then the lessons the game did not reach. */
  function atCount() {
    if (C.said.count) return;
    C.said.count = true;
    const s = C.s, dead = G.Play.dead || new Set(), sc = E.scoreArea(s.n, s.board, dead), w = sc.white + s.komi, out = [];
    out.push(T('ending')); tick('ending');
    if (dead.size) { tick('dead'); out.push(T('dead', { count: dead.size })); if (C.invader >= 0 && dead.has(C.invader)) tick('invade'); }
    const p = neutral(s);
    if (p >= 0 && !has('dame')) { tick('dame'); out.push(T('dame-end', { point: pt(p) })); }
    const margin = Math.abs(sc.black - w);
    out.push(T(sc.black > w ? 'count-black' : 'count-white', { black: sc.black, white: sc.white, komi: s.komi, total: w, margin }));
    tick('scoring'); tick('count');
    out.push(T('counting')); tick('counting');
    out.push(T(margin >= 20 ? 'resign-far' : 'resign-close', { margin })); tick('resign');
    missedAfter(out);
  }
  /* The lessons the game did not reach, offered after the count or after a resignation (Boon, 15 Dec 2026). */
  function missedAfter(out) {
    const left = G.courseMissed ? G.courseMissed() : [];
    if (left.length) {
      out.push(T('missed', { list: left.map(id => LS.list.find(L => L.id === id).title).join(', ') }));
      G.setChips([{ label: T('missed-chip'), run: () => G.startMissed() }].concat(G.PLAY_CHIPS));
    } else out.push(T('all-done'));
    say(out.join('\n\n'));
  }
  /* A resignation ends the game with no count: say so, then the lessons still to learn. */
  function atResign() {
    C.said.count = true;
    tick('resign');
    missedAfter([T('resigned')]);
  }

  /* The course survives the page being opened again (Boon, 15 Dec 2026: the board reloaded and the course quietly stopped): what
     it has said is kept with the game's moves, and the course carries on when the same game comes back (play.js restoreGame). */
  const KEEP = 'gocoach.course';
  const sig = s => s.n + ':' + s.moves.map(m => m.c + '.' + m.i).join(',');
  function keep() {
    if (window.GoAccount && window.GoAccount.recording()) G.store(KEEP, C.on ? { sig: sig(C.s), said: C.said, invader: C.invader, invaderAt: C.invaderAt || 0 } : null);
  }
  function resume(P) {
    const k = G.load(KEEP, null);
    if (!k || !P.s || k.sig !== sig(P.s)) return false;
    Object.assign(C, { on: true, s: P.s, task: null, staged: null, moves: P.s.moves.length, said: k.said || {}, map: null, invader: k.invader, invaderAt: k.invaderAt });
    return true;
  }

  /* Follows the game: each new move, an undo, the count. */
  const clearMap = () => { C.mapTok++; if (C.map) { C.map = null; G.renderPlay(); } };
  document.addEventListener('gc:play-changed', () => setTimeout(() => {
    const P = G.Play;
    if (!C.on && !resume(P)) return;
    if (P.s !== C.s && !resume(P)) { C.on = false; keep(); return; } /* a new game ends the course game */
    const k = P.s.moves.length;
    if (k < C.moves) { /* undo */
      clearMap();
      if (C.task && C.task.at > k) C.task = null;
      if (C.task) { C.task.punish = 0; C.task.shown = false; }
      if (C.invader >= 0 && k < C.invaderAt) C.invader = -1;
      C.moves = k; keep(); return;
    }
    for (; C.moves < k; C.moves++) {
      const m = P.s.moves[C.moves];
      C.prev = E.stateAt(P.s, C.moves); /* the board just before this move */
      C.b = E.stateAt(P.s, C.moves + 1); /* and just after it (the computer may already have answered) */
      if (C.staged === 'invade' && m.c === W) C.invaderAt = C.moves + 1;
      if (m.c === H) { clearMap(); afterHuman(m); } else afterComputer(m);
    }
    if (P.phase === 'scoring' && !P.thinking) atCount();
    else if (P.phase === 'done' && P.over && !C.said.count) atResign();
    keep();
  }, 0));

  /* "Teach me", "level 1": back to the course game being played, or a new one. */
  function start() {
    if (G.Lesson && G.Lesson.on && !(G.isPuzzle && G.isPuzzle())) G.exitLesson(true);
    /* Teaching is the Coach: the course is played in Coach mode, quietly, as learn.js openLesson does (Boon, 14 and 15 Dec 2026) */
    if (G.settings.mode !== 'coach') { G.settings.mode = 'coach'; G.saveSettings(); }
    if (C.on && G.Play.s === C.s && G.Play.phase === 'play' && !G.Play.over) { G.renderPlay(); say(T('back')); return; }
    Object.assign(G.settings, { size: 9, colour: 'black', level: 'easy', handicap: 0 });
    if (G.saveSettings) G.saveSettings();
    C.on = false;
    G.startNewGame();
    Object.assign(C, { on: true, s: G.Play.s, task: null, moves: 0, said: {}, map: null, invader: -1, invaderAt: 0 });
    keep();
    const fresh = ['board', 'aim', 'opening', 'firstmove'].some(id => !has(id));
    say(T(fresh ? 'start' : 'start-again', { count: G.courseMissed ? G.courseMissed().length : 0 }));
  }

  /* The game was put back before this file loaded (main.js): if it is the course game, the course carries on. */
  if (G.Play && G.Play.s && !G.Play.over && resume(G.Play)) say(T('back'));
  Object.assign(G, { learnByPlaying: start, learnMove, learnMap, learnOn: s => C.on && (!s || s === C.s) });
})();
