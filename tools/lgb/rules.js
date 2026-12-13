/* Live Go Board: choosing the rules by typing (Boon, 1 Dec 2026). Being tried here before it goes into Go Coach.
   - "Rules", "What rules are we using?" (or "which rules", "rule set") answers with the rules in force and a list to tap.
   - "Use Japanese rules", "Play by Korean rules", "Japanese rules", "Switch to Chinese rules"... sets them at once, mid-game too.
   What follows the choice: the count at the end of the game, the komi, the coach's estimate (the +4.8 bar and Analyse),
   suicide moves (allowed under New Zealand and Ing rules) and the game record (RU[...]).
   Two ways of counting lie underneath. Area (Chinese, AGA, Ing, New Zealand): stones on the board plus surrounded points.
   Territory (Japanese, Korean): surrounded points plus prisoners. Over a whole game the two differ by exactly the number of
   stones Black has placed minus those White has placed (handicap stones included), so the estimate converts by that.
   The wording is in this file only while it is being tried; in Go Coach it goes in docs/text (CLAUDE.md rule 9). */
(() => {
  'use strict';
  const G = window.GC, E = G.E;
  const RULES = {
    chinese: { name: 'Chinese', count: 'area', komi: n => (n >= 19 ? 7.5 : 6.5), suicide: false },
    japanese: { name: 'Japanese', count: 'territory', komi: () => 6.5, suicide: false },
    korean: { name: 'Korean', count: 'territory', komi: () => 6.5, suicide: false },
    aga: { name: 'AGA (American)', count: 'area', komi: n => (n >= 19 ? 7.5 : 6.5), suicide: false },
    ing: { name: 'Ing', count: 'area', komi: n => (n >= 19 ? 7.5 : 6.5), suicide: true },
    nz: { name: 'New Zealand', count: 'area', komi: n => (n >= 19 ? 7 : 6.5), suicide: true }
  };
  const ORDER = ['chinese', 'japanese', 'korean', 'aga', 'ing', 'nz'];
  const cur = () => RULES[G.settings.rules] ? G.settings.rules : 'chinese';
  const R = () => RULES[cur()];
  const territory = () => R().count === 'territory';
  const say = t => G.chatRecord('coach', t);

  /* ---------- the komi follows the rules (a handicap game keeps Go Coach's 0.5) ---------- */
  function fixKomi(s) { if (s && !s.handicap) s.komi = R().komi(s.n); }
  const newState = E.newState;
  E.newState = (n, h) => { const s = newState(n, h); fixKomi(s); return s; };

  /* ---------- the game record names the rules ---------- */
  const toSGF = E.toSGF;
  E.toSGF = (s, extra) => toSGF(s, extra).replace('RU[Chinese]', 'RU[' + (cur() === 'nz' ? 'NZ' : cur() === 'aga' ? 'AGA' : R().name) + ']');

  /* ---------- counting ---------- */
  /* Stones placed: Black's minus White's, handicap stones included. Territory result = area result minus this. */
  function placedDiff(s) {
    let d = s.handicap || 0;
    for (const m of s.moves) if (m.i >= 0) d += m.c === 1 ? 1 : -1;
    return d;
  }
  /* The end-of-game count: play.js asks scoreArea for the game on the board, with the dead stones marked. Under territory
     rules each side gets its surrounded points plus its prisoners (stones captured, and the opponent's dead stones). */
  const scoreArea = E.scoreArea;
  E.scoreArea = (n, board, dead) => {
    const sc = scoreArea(n, board, dead), s = G.Play && G.Play.s;
    if (!territory() || !s || board !== s.board) return sc; /* only the game on the board, not lessons or playouts */
    const deadSet = new Set(dead || []);
    let liveB = 0, liveW = 0, deadB = 0, deadW = 0;
    for (let i = 0; i < board.length; i++) {
      if (board[i] === 1) { if (deadSet.has(i)) deadB++; else liveB++; }
      else if (board[i] === 2) { if (deadSet.has(i)) deadW++; else liveW++; }
    }
    return Object.assign({}, sc, {
      black: sc.black - liveB + s.caps[1] + deadW,
      white: sc.white - liveW + s.caps[2] + deadB
    });
  };
  /* The coach's estimate (the bar above the board, Analyse and the review) is worked out by area; under territory rules it
     is converted by the stones placed so far (exact at the end of the game, within a point before). */
  const adjust = (s, o) => (o && territory() && typeof o.diff === 'number' ? Object.assign({}, o, { diff: o.diff - placedDiff(s) }) : o);
  for (const name of ['territory', 'analyse']) {
    const f = E[name];
    E[name] = async (s, ...rest) => adjust(s, await f(s, ...rest));
  }
  if (window.GoSearch && window.GoSearch.ownership) {
    const own = window.GoSearch.ownership;
    window.GoSearch.ownership = async (s, ...rest) => adjust(s, await own(s, ...rest));
  }

  /* ---------- suicide (New Zealand and Ing rules) ---------- */
  /* A move that leaves its own group with no liberties (and captures nothing) removes that group, which becomes the
     opponent's prisoners. A single stone killing itself changes nothing, so it stays refused, as a pass would do the same. */
  const play = E.play;
  E.play = (s, i) => {
    const r = play(s, i);
    if (r.ok || r.reason !== 'suicide' || !R().suicide) return r;
    const g = E.geom(s.n), c = s.turn, b = s.board.slice();
    b[i] = c;
    const mine = E.flood(g, b, i);
    if (mine.stones.length < 2) return r;
    s.hist.push({ board: s.board.slice(), turn: s.turn, ko: s.ko, caps: s.caps.slice(), last: s.last, passes: s.passes, nmoves: s.moves.length });
    for (const p of mine.stones) b[p] = 0;
    s.board = b; s.caps[3 - c] += mine.stones.length; s.ko = -1; s.last = i; s.passes = 0; s.turn = 3 - c;
    s.moves.push({ c, i, cap: 0, suicide: mine.stones.length });
    return { ok: true, captured: [] };
  };

  /* ---------- the words ---------- */
  function describe(k) {
    const r = RULES[k], s = G.Play && G.Play.s, n = (s && s.n) || G.settings.size || 9;
    const how = r.count === 'territory' ? 'your surrounded points plus your prisoners count' : 'your stones on the board plus your surrounded points count';
    const komi = s && s.handicap ? 0.5 : r.komi(n);
    return r.name + ' rules: ' + how + '; komi ' + komi + (r.suicide ? '; suicide moves are allowed' : '') + '.';
  }
  function list() {
    say('We are playing by ' + describe(cur()) + '\n\nTo change, tap one below or type, for example, "Use Japanese rules". The change applies at once, even in the middle of a game: the score at the end, the komi and the coach\'s estimate all follow it.');
    const d = document.createElement('div');
    d.className = 'msg coach menu';
    d.append(Object.assign(document.createElement('strong'), { className: 'menuTitle', textContent: 'Rules' }));
    for (const k of ORDER) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'lcard' + (k === cur() ? ' done' : '');
      b.textContent = RULES[k].name + (RULES[k].count === 'territory' ? ' (territory)' : ' (area)');
      b.addEventListener('click', () => { G.chatRecord('user', 'Use ' + RULES[k].name + ' rules'); choose(k); });
      d.append(b);
    }
    G.chatShow(d);
  }
  function choose(k) {
    const was = cur();
    G.settings.rules = k; G.saveSettings();
    const s = G.Play && G.Play.s;
    fixKomi(s);
    if (G.saveGame) G.saveGame();
    if (G.renderPlay) G.renderPlay();
    if (G.refreshEstimate) G.refreshEstimate();
    const midGame = s && s.moves.length ? ' This game too: the count at the end will follow it.' : '';
    say((k === was ? 'We are already playing by ' : 'From now on: ') + describe(k) + midGame +
      (k === 'ing' ? ' (Ing rules use 8 points of komi with Black winning a tie, which is the same as 7.5 on 19x19; the counting stones are not used here.)' : ''));
  }

  /* What a typed message asks: 'ask', a rules key, or null. */
  const NAMES = { chinese: 'chinese', japanese: 'japanese', korean: 'korean', aga: 'aga', american: 'aga', ing: 'ing', 'new zealand': 'nz', nz: 'nz' };
  function read(q) {
    const t = q.trim().toLowerCase().replace(/[?.!]+$/, '').replace(/\s+/g, ' ');
    if (/^(the )?rules?$/.test(t)) return 'ask'; /* Boon, 13 Dec 2026: "rules" alone answers with the rules in force and how to change them */
    if (/^((what|which) (rules?|rule set|ruleset)( are we| do we| am i| are you)?( using| use| playing( by| with| under)?| on)?( now| here| in this game)?|(show|list)( me)?( the)? (rules|rule sets) (options|to choose from|choices)|(what|which) rules? (is|are) (this|in use|being used))$/.test(t)) return 'ask';
    const m = t.match(/^(?:(?:please )?(?:use|play by|play with|play under|switch to|change to|set|let'?s use|i want) )?(?:the )?(chinese|japanese|korean|aga|american|ing|new zealand|nz)(?: (?:rules?|rule set|ruleset|scoring|counting))?(?: please)?$/);
    if (m && (/rule|scoring|counting/.test(t) || /^(use|play|switch|change|set|let|i want|please)/.test(t))) return NAMES[m[1]];
    return null;
  }
  /* The rules words are taken before the welcome's own words (which send "rules" to the step-by-step teacher). */
  const welcome = G.welcomeAsk;
  G.welcomeAsk = q => {
    const w = read(q);
    if (w === 'ask') { list(); return true; }
    if (w) { choose(w); return true; }
    return welcome ? welcome(q) : false;
  };

  fixKomi(G.Play && G.Play.s);
  Object.assign(G, { rulesKey: cur, rulesRead: read });
})();
