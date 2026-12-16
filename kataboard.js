/* Go Coach — what KataGo's network sees (Boon, 16 Dec 2026: Go Coach moves to KataGo).
   Turns a position into the network's inputs: 22 planes on the board and 19 numbers, exactly as KataGo's own NNInputs::fillRowV7
   (KataGo's nninputs.cpp and board.cpp, ported line by line), under Chinese rules (area counting, simple ko, no suicide).
   Planes: 0 on board; 1, 2 stones of the player to move and of the opponent; 3, 4, 5 stones with 1, 2, 3 liberties; 6 the ko
   point; 9 to 13 the last five moves; 14 stones caught in a ladder, 15 and 16 the same one and two moves ago, 17 moves that
   start a working ladder; 18, 19 each side's area (stones, surrounded points and Benson's pass-alive territory).
   Numbers: 0 to 4 which of the last five moves were passes; 5 the komi for the player to move / 20; 14 a pass would end the
   game (hidden with the history at the position being decided, and deeper when ending now would not win); 18 the komi's parity wave. KataGo's double-ko ladder rule is left out (it changes nothing outside double kos).
   Checked against KataGo itself by tools/katago/check-kataboard.py. Also the board rules the KataGo search needs (legal, play).
   Local only: no network. No DOM, so it also runs in the KataGo worker (katago.js) and in Node for the tests. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GoKataBoard = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const NSP = 22, NGL = 19, LADDER_BUDGET = 25000;

  /* ---------- board basics ---------- */
  const geoms = {};
  function geom(n) {
    if (geoms[n]) return geoms[n];
    const nb = [];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const a = [];
      if (y > 0) a.push((y - 1) * n + x);
      if (x > 0) a.push(y * n + x - 1);
      if (x < n - 1) a.push(y * n + x + 1);
      if (y < n - 1) a.push((y + 1) * n + x);
      nb.push(a);
    }
    return (geoms[n] = { n, nb, mark: new Int32Array(n * n), lmark: new Int32Array(n * n), stamp: 0 });
  }
  /* The chain through point i: its stones and its liberties. */
  function chain(g, b, i) {
    if (g.stamp > 0x7ffffff0) { g.mark.fill(0); g.lmark.fill(0); g.stamp = 0; }
    const st = ++g.stamp, c = b[i], stones = [i], libs = [];
    g.mark[i] = st;
    for (let k = 0; k < stones.length; k++) for (const j of g.nb[stones[k]]) {
      if (b[j] === 0) { if (g.lmark[j] !== st) { g.lmark[j] = st; libs.push(j); } }
      else if (b[j] === c && g.mark[j] !== st) { g.mark[j] = st; stones.push(j); }
    }
    return { stones, libs };
  }
  const nLibs = (g, b, i) => chain(g, b, i).libs.length;
  /* Legal for player p (KataGo's isLegal, suicide not allowed). */
  function legal(g, b, ko, i, p) {
    if (b[i] !== 0 || i === ko) return false;
    for (const j of g.nb[i]) if (b[j] === 0) return true;
    for (const j of g.nb[i]) {
      if (b[j] === p) { if (nLibs(g, b, j) > 1) return true; }
      else if (nLibs(g, b, j) === 1) return true;
    }
    return false;
  }
  /* Plays a legal move; returns the new board and its ko point (a single stone that captured a single stone, left in atari). */
  function play(g, b, i, p) {
    const c = b.slice(), o = 3 - p;
    c[i] = p;
    const caps = [];
    for (const j of g.nb[i]) if (c[j] === o) {
      const ch = chain(g, c, j);
      if (!ch.libs.length) for (const s of ch.stones) { c[s] = 0; caps.push(s); }
    }
    const mine = chain(g, c, i);
    return { b: c, ko: caps.length === 1 && mine.stones.length === 1 && mine.libs.length === 1 ? caps[0] : -1, caps: caps.length };
  }

  /* ---------- ladders (board.cpp searchIsLadderCaptured and searchIsLadderCapturedAttackerFirst2Libs) ---------- */
  /* Liberties gained by capturing: the liberty of every opposing chain in atari next to the chain at loc. */
  function libertyGainingCaptures(g, b, loc) {
    const o = 3 - b[loc], seen = new Set(), out = [];
    for (const s of chain(g, b, loc).stones) for (const j of g.nb[s]) if (b[j] === o && !seen.has(j)) {
      const ch = chain(g, b, j);
      for (const t of ch.stones) seen.add(t);
      if (ch.libs.length === 1) out.push(ch.libs[0]);
    }
    return out;
  }
  const emptyAround = (g, b, i) => g.nb[i].reduce((k, j) => k + (b[j] === 0), 0);
  const adjacent = (g, a, c) => g.nb[a].includes(c);

  /* Is the chain at loc caught in a ladder? defenderFirst: the defender (in atari) moves first. */
  function ladderCaptured(g, b0, ko0, loc, defenderFirst) {
    const libs0 = nLibs(g, b0, loc);
    if (libs0 > 2 || (defenderFirst && libs0 > 1)) return false;
    const pla = b0[loc], opp = 3 - pla, stackSize = ((g.n * g.n * 3) / 2 | 0) + 1;
    let nodes = 0;
    const OUT = {};
    function search(b, ko, depth) {
      if (depth >= stackSize - 1) return true;
      if (nodes >= LADDER_BUDGET) throw OUT;
      const isDef = defenderFirst ? depth % 2 === 0 : depth % 2 === 1, libs = chain(g, b, loc).libs;
      if (!isDef && libs.length <= 1) return true;
      if (!isDef && libs.length >= 3) return false;
      if (isDef && libs.length >= 2) return false;
      if (isDef && ko !== -1) return false; /* KataGo: a ladder that depends on a ko is not counted */
      let moves;
      if (isDef) moves = libertyGainingCaptures(g, b, loc).concat(libs);
      else {
        moves = libs.slice();
        if (!adjacent(g, moves[0], moves[1])) {
          const l0 = emptyAround(g, b, moves[0]), l1 = emptyAround(g, b, moves[1]);
          if (l0 >= 3 && l1 >= 3) return false;
          if (l0 >= 3) moves = [moves[0]];
          else if (l1 >= 3) moves = [moves[1]];
        }
      }
      const p = isDef ? pla : opp;
      for (const m of moves) {
        if (!legal(g, b, ko, m, p)) continue;
        if (nodes >= LADDER_BUDGET) throw OUT;
        nodes++;
        const r = play(g, b, m, p), got = search(r.b, r.ko, depth + 1);
        if (isDef && !got) return false;
        if (!isDef && got) return true;
      }
      return isDef;
    }
    try { return search(b0, defenderFirst ? -1 : ko0, 0); } catch (e) { if (e === OUT) return false; throw e; }
  }
  /* A chain with two liberties: the attacker's first moves that catch it in a ladder (none if it escapes). */
  function ladderWorkingMoves(g, b, ko, loc) {
    const libs = chain(g, b, loc).libs, opp = 3 - b[loc], out = [];
    if (libs.length !== 2) return out;
    for (const m of libs) if (legal(g, b, ko, m, opp)) {
      const r = play(g, b, m, opp);
      if (ladderCaptured(g, r.b, r.ko, loc, true)) out.push(m);
    }
    return out;
  }
  /* KataGo's iterLadders: f(point, workingMoves) for every stone whose chain (1 or 2 liberties) is caught in a ladder. */
  function iterLadders(g, b, ko, f) {
    const solved = new Map(), N = g.n * g.n;
    for (let i = 0; i < N; i++) {
      if (!b[i]) continue;
      const ch = chain(g, b, i), libs = ch.libs.length;
      if (libs !== 1 && libs !== 2) continue;
      const head = Math.min(...ch.stones);
      if (solved.has(head)) { if (solved.get(head)) f(i, []); continue; }
      let caught, working = [];
      if (libs === 1) caught = ladderCaptured(g, b, ko, i, true);
      else { working = ladderWorkingMoves(g, b, ko, i); caught = working.length > 0; }
      solved.set(head, caught);
      if (caught) f(i, working);
    }
  }

  /* ---------- area (board.cpp calculateArea with Benson's pass-alive groups; Chinese rules: every flag on) ---------- */
  function areaForPla(g, b, pla, res) {
    const N = g.n * g.n, opp = 3 - pla, region = new Int32Array(N).fill(-1), regions = [];
    const head = new Int32Array(N).fill(-1), chains = [];
    for (let i = 0; i < N; i++) if (b[i] === pla && head[i] < 0) {
      const ch = chain(g, b, i);
      for (const s of ch.stones) head[s] = chains.length;
      chains.push(ch.stones);
    }
    if (!chains.length) return; /* KataGo's atLeastOnePla */
    const nextToPla = i => g.nb[i].some(j => b[j] === pla);
    for (let i = 0; i < N; i++) {
      if (region[i] >= 0 || b[i] !== 0) continue;
      const idx = regions.length, r = { locs: [], vital: [], internal: 0, opp: false, deadBorder: false };
      regions.push(r);
      for (const j of g.nb[i]) if (b[j] === pla && !r.vital.includes(head[j])) r.vital.push(head[j]);
      const q = [i];
      region[i] = idx;
      for (let k = 0; k < q.length; k++) {
        const loc = q[k];
        if (r.vital.length && b[loc] === 0) r.vital = r.vital.filter(h => g.nb[loc].some(j => b[j] === pla && head[j] === h));
        if (r.internal < 2 && !nextToPla(loc)) r.internal++;
        if (b[loc] === opp) r.opp = true;
        r.locs.push(loc);
        for (const j of g.nb[loc]) if ((b[j] === 0 || b[j] === opp) && region[j] < 0) { region[j] = idx; q.push(j); }
      }
    }
    const vital = new Int32Array(chains.length), killed = new Uint8Array(chains.length);
    for (const r of regions) for (const h of r.vital) vital[h]++;
    for (let changed = true; changed;) {
      changed = false;
      for (let c = 0; c < chains.length; c++) {
        if (killed[c] || vital[c] >= 2) continue;
        killed[c] = 1; changed = true;
        for (const s of chains[c]) for (const j of g.nb[s]) {
          const ri = region[j];
          if (ri < 0 || regions[ri].deadBorder || !(b[j] === 0 || b[j] === opp)) continue;
          regions[ri].deadBorder = true;
          for (const h of regions[ri].vital) vital[h]--;
        }
      }
    }
    chains.forEach((stones, c) => { if (!killed[c]) for (const s of stones) res[s] = pla; });
    for (const r of regions) {
      if ((r.internal <= 1 && !r.deadBorder) || (!r.opp && !r.deadBorder)) for (const l of r.locs) res[l] = pla;
      else if (!r.opp) for (const l of r.locs) if (res[l] === 0) res[l] = pla;
    }
  }
  /* Each point's owner by KataGo's area count: 1 Black, 2 White, 0 neither. */
  function area(n, b) {
    const g = geom(n), res = new Int8Array(n * n);
    areaForPla(g, b, 1, res); areaForPla(g, b, 2, res);
    for (let i = 0; i < n * n; i++) if (res[i] === 0) res[i] = b[i];
    return res;
  }

  /* ---------- the network's inputs ---------- */
  /* pos: { n, board, ko, turn (1 Black, 2 White), komi, moves: [{ c, i }] (i -1 a pass; the last five are used),
     prev: [{ board, ko }] the positions before the last move and the one before that, most recent first }.
     root: the position being decided (not one deeper in the search). Returns { spatial: Float32Array(22 * n * n), global: Float32Array(19) } in KataGo's order (plane, row, column). */
  function features(pos, root) {
    const n = pos.n, N = n * n, g = geom(n), b = pos.board, pla = pos.turn, opp = 3 - pla;
    const sp = new Float32Array(NSP * N), gl = new Float32Array(NGL), set = (f, i) => { sp[f * N + i] = 1; };
    for (let i = 0; i < N; i++) {
      set(0, i);
      if (!b[i]) continue;
      set(b[i] === pla ? 1 : 2, i);
      const l = nLibs(g, b, i);
      if (l >= 1 && l <= 3) set(2 + l, i);
    }
    if (pos.ko >= 0) set(6, pos.ko);
    const mv = pos.moves || [], last = mv[mv.length - 1], ar = area(n, b);
    let selfKomi = pla === 2 ? pos.komi : -pos.komi;
    selfKomi = Math.max(-N - 20, Math.min(N + 20, selfKomi));
    /* A pass now would end the game (the opponent just passed). KataGo then hides the history and this flag: always at the
       position being decided (its conservative pass, on by default), and deeper in the search when ending the game now
       would not win (its passing hack). */
    let passEnds = !!last && last.i < 0 && last.c === opp, maxTurns = 5;
    if (passEnds) {
      let score = selfKomi;
      for (let i = 0; i < N; i++) score += ar[i] === pla ? 1 : ar[i] === opp ? -1 : 0;
      if (root || score <= 0) { passEnds = false; maxTurns = 0; }
    }
    let turns = 0;
    for (let h = 0, want = opp; h < maxTurns && h < mv.length; h++, want = 3 - want) {
      const m = mv[mv.length - 1 - h];
      if (m.c !== want) break;
      turns = h + 1;
      if (m.i < 0) gl[h] = 1; else set(9 + h, m.i);
    }
    iterLadders(g, b, pos.ko, (loc, working) => {
      set(14, loc);
      if (b[loc] === opp && nLibs(g, b, loc) > 1) for (const w of working) set(17, w);
    });
    const prev = pos.prev || [], cur = { board: b, ko: pos.ko };
    const p1 = turns >= 1 && prev[0] ? prev[0] : cur, p2 = turns >= 2 && prev[1] ? prev[1] : p1;
    iterLadders(g, p1.board, p1.ko, loc => set(15, loc));
    iterLadders(g, p2.board, p2.ko, loc => set(16, loc));
    for (let i = 0; i < N; i++) if (ar[i] === pla) set(18, i); else if (ar[i] === opp) set(19, i);
    gl[5] = selfKomi / 20;
    if (passEnds) gl[14] = 1;
    const floor = N % 2 === 0 ? Math.floor(selfKomi / 2) * 2 : Math.floor((selfKomi - 1) / 2) * 2 + 1;
    const d = Math.max(0, Math.min(2, selfKomi - floor));
    gl[18] = d < 0.5 ? d : d < 1.5 ? 1 - d : d - 2;
    return { spatial: sp, global: gl };
  }

  /* The inputs' position from a Go Coach game state (engine.js: board, ko, turn, komi, moves, hist). */
  function fromState(s) {
    const h = s.hist || [], prev = [];
    for (let k = h.length - 1; k >= 0 && prev.length < 2; k--) prev.push({ board: h[k].board, ko: h[k].ko });
    return { n: s.n, board: s.board, ko: s.ko, turn: s.turn, komi: s.komi, moves: s.moves.slice(-5).map(m => ({ c: m.c, i: m.i })), prev };
  }

  return { features, fromState, area, legal, play, chain, geom, iterLadders, NSP, NGL };
});
