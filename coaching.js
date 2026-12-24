/* World of Go — the coach as a conversation.
   Analysis, game review and move feedback all arrive as chat messages with bold headings.
   Play mode stays quiet until asked; Coach mode analyses after every turn and comments on each move.
   Same random-playout analysis as before: no AI service. */
(() => {
  'use strict';
  const G = window.GC;
  const { E, $, settings, saveSettings, colourName, Play, renderPlay, load, store } = G;
  const CM = window.GoCommentary;
  /* The wording is in docs/text/en/coaching.md. head(k): the heading a commentary.md line starts with, before its colon. */
  const T = (k, v) => window.GoText.T('coaching.' + k, v), head = k => window.GoText.T('commentary.' + k).split(':')[0];
  const RG = window.GoReviewGrade, LETS = 'ABCDE';
  const pct = x => Math.round(x * 100);
  const say = text => { if (G.say && text) G.say(text); };
  const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
  const section = (h, t) => `**${h}:**\n${cap(t)}`;
  const sigOf = s => Array.from(s.board).join('') + s.turn;
  /* The coach always thinks at the strongest level (engine.js coachLevel). */
  const coachLevel = () => E.coachLevel();
  const kindOf = loss => (loss < .02 ? 'good' : loss < .06 ? 'slight' : loss < .12 ? 'mistake' : 'blunder'); /* coaching.kind.… */
  const kindName = k => T('kind.' + k);

  /* The latest analysis. It counts only while the board is exactly as it was when the analysis was made. */
  let last = null, tried = false;
  const SAVED = 'gocoach.analysis';
  /* After a reload the latest analysis is read back, so "why A?" still works for the position on the board. */
  function restoreLast() {
    tried = true;
    const d = load(SAVED, null);
    if (!d || !Play.s || d.sig !== sigOf(Play.s)) return;
    last = { s: E.clone(Play.s), sig: d.sig, res: { moves: d.moves, own: d.own ? Float32Array.from(d.own) : null, diff: d.diff, sims: d.sims } };
  }
  function current() {
    if (!last && !tried && Play.s) restoreLast();
    return last && Play.s && last.sig === sigOf(Play.s) ? last : null;
  }
  function marks() {
    const c = current(), m = {};
    if (c && !c.quiet) c.res.moves.slice(0, 5).forEach((x, i) => { m[x.move] = LETS[i]; });
    return m;
  }

  /* ---------- the analysis message ---------- */
  function stonesText(s) {
    const me = Play.human, op = 3 - me, cnt = [0, 0, 0];
    for (const v of s.board) cnt[v]++;
    return T('stones', { colour: colourName(me), mine: cnt[me], other: colourName(op), theirs: cnt[op], mycaps: s.caps[me], theircaps: s.caps[op] });
  }
  /* The commentary engine writes "Heading: text" lines; split them so each can sit under its own bold heading (keys are the headings). */
  function summaryParts(s) {
    const out = {};
    for (const ln of CM.positionSummary(E, s, Play.human).split('\n')) {
      const m = ln.match(/^([^:]+):\s*(.*)$/);
      if (m) out[m[1]] = m[2];
    }
    return out;
  }
  function standing(s, res) {
    let t = T('ahead', { side: colourName(res.diff > 0 ? 1 : 2), points: Math.abs(res.diff).toFixed(1) });
    const best = res.moves[0];
    if (best) t += ' ' + T(res.kata ? 'best-katago' : 'best', { player: colourName(s.turn), pct: pct(best.wr) });
    return t;
  }
  function suggestions(s, res) {
    const top = res.moves.slice(0, 5);
    const intro = top.length ? T(s.moves.length ? 'options' : 'options-first', { count: top.length, player: colourName(s.turn), letters: top.length > 1 ? 'A to ' + LETS[top.length - 1] : 'A' }) + '\n' : '';
    /* res.why: what each move does and how it compares with A (suggestwhy.js); an analysis read back after a reload has none. */
    /* The note on what the % and the points mean comes after the list (Boon, 15 Dec 2026: they seemed to disagree). */
    const list = top.map((m, i) => T('suggestion', { letter: LETS[i], point: E.coord(s.n, m.move), pct: pct(m.wr), what: (res.why && res.why[i]) || CM.headline(E, s, m.move, s.turn, Play.human) })).join('\n');
    return intro + list + (top.length > 1 ? '\n' + T(window.GoKata && window.GoKata.ready() ? 'suggest-measures-katago' : 'suggest-measures') : '');
  }
  function positionLine(s) {
    const m = s.moves[s.moves.length - 1];
    const after = m ? T('after-move', { count: s.moves.length, player: colourName(m.c), point: m.i >= 0 ? E.coord(s.n, m.i) : T('pass') }) : T('start');
    return T('to-play', { after, player: colourName(s.turn) });
  }
  /* plain: Analyse without the suggestions A to E (Boon, 15 Dec 2026: Hint gives them). It says how the game stands only: the
     stones short of liberties (the first two parts of reading.js) and the usual summary. */
  function analysisText(s, res, brief, plain) {
    const parts = [section(T('h.position'), positionLine(s)), section(T('h.territory'), standing(s, res))];
    /* When stones are short of liberties, the coach reads the fight (reading.js): weak stones, your safety, why the best move
       works and what is wrong with the others. Otherwise the usual summary and suggestions follow. */
    const extra = res.gain ? Object.fromEntries(res.moves.slice(0, 5).map((m, i) => [m.move, res.gain[i]])) : null; /* what each move gains (suggestwhy.js) */
    const rd = window.GoReading.read(E, s, res.moves.slice(0, 5).map(m => m.move), colourName, extra);
    if (rd && plain) parts.push(...rd.sections.slice(0, 2).map(x => section(x.head, x.text)));
    else if (rd) return parts.concat(rd.sections.map(x => section(x.head, x.text)), [rd.answer, T(brief ? 'end-brief' : 'end-full')]).join('\n\n');
    if (!brief) {
      const p = summaryParts(s);
      parts.push(section(T('h.stones'), stonesText(s)));
      for (const k of ['summary-where', 'summary-safety', 'summary-open']) if (p[head(k)]) parts.push(section(head(k), p[head(k)]));
    }
    if (plain) return parts.concat(T('end-plain')).join('\n\n');
    if (res.moves.length) parts.push(section(T('h.suggestions'), suggestions(s, res)));
    parts.push(T(brief ? 'end-brief' : 'end-full'));
    return parts.join('\n\n');
  }

  /* The coach's analysis uses the tree search (search.js), the same method as the Hard computer but with more time and on every
     core of the device (parallel.js), so the coach is much the stronger player. The suggestions are the moves the search looked at most; the territory map and lead
     come from play-outs of the position (search.js ownership). */
  /* The biggest safe capture of two or more stones, or -1 (Boon, 15 Dec 2026: D4 took 11 stones but was not suggested). When
     nearly every move wins the search's random games, it has no reason to look at a capture, so a capture that leaves the capturing
     stones with two or more liberties is put first. */
  function bigCapture(s) {
    const g = E.geom(s.n);
    let best = -1, most = 1;
    for (let i = 0; i < s.n * s.n; i++) {
      const r = E.tryPlay(g, s.board, i, s.turn, s.ko);
      if (!r.ok || !r.captured || r.captured.length <= most) continue;
      if (E.flood(g, r.board, i).libs.length < 2) continue; /* the capturing stones could be taken back at once */
      best = i; most = r.captured.length;
    }
    return best;
  }
  /* The move that saves the biggest group of the player's own stones in atari, or -1 (Boon, 16 Dec 2026: E6 was in atari, the
     coach's own warning said "Extend at E5", but the suggestions put C6 first and White took E6). Random play-outs do not answer
     an atari properly, so the search undervalues saving. Saved means: after extending, three or more liberties (not a ladder);
     after capturing a neighbour in atari, two or more. Returns { move, size, stones }. */
  function saveAtari(s) {
    const g = E.geom(s.n), me = s.turn;
    let best = { move: -1, size: 0, libs: 0, stones: [] };
    for (const x of E.allGroups(s.n, s.board).filter(y => y.color === me && y.libs.length === 1)) {
      const tries = [[x.libs[0], 3]];
      for (const st of x.stones) for (const j of g.nb[st]) {
        if (s.board[j] !== 3 - me) continue;
        const o = E.flood(g, s.board, j);
        if (o.libs.length === 1) tries.push([o.libs[0], 2]);
      }
      for (const [m, need] of tries) {
        const r = E.tryPlay(g, s.board, m, me, s.ko);
        if (!r.ok) continue;
        const libs = E.flood(g, r.board, x.stones[0]).libs.length;
        if (libs < need) continue;
        if (x.stones.length > best.size || (x.stones.length === best.size && libs > best.libs)) best = { move: m, size: x.stones.length, libs, stones: x.stones };
      }
    }
    return best;
  }
  async function strongAnalysis(s, ms, cancelled, times) {
    const S = window.GoSearch, k = window.GoKata && await window.GoKata.analyse(s, ms); /* KataGo once it has loaded (katago.js) */
    if (cancelled()) return null;
    const r = k || await (window.GoParallel || S).search(E.clone(s), s.turn, { ms, cancelled, points: true }); /* points: judge a won game by points (search.js) */ /* every core: parallel.js */
    if (!r || cancelled()) return null;
    const o = await S.ownership(E.clone(s), { ms: s.n <= 9 ? 300 : 500, cancelled }); /* KataGo's too, once loaded (katahook.js) */
    if (!o) return null;
    const top = r.moves.filter(m => m.move >= 0), most = top.length ? top[0].visits : 0;
    let moves = top.filter(m => m.visits >= Math.max(k ? 1 : 10, most * 0.02 / (times || 1))) /* a longer look keeps as many options */;
    moves = moves.slice(0, 5).map(m => ({ move: m.move, wr: m.winrate, v: m.visits }));
    /* A big capture and a rescue from atari are always listed; the one with more stones at stake goes first. */
    /* must and stones let the verdict on the player's move say what a move elsewhere missed (verdictFor). */
    const wr = Math.max(...top.map(m => m.winrate), 0), cap = bigCapture(s), save = saveAtari(s);
    const lead = [];
    if (cap >= 0) lead.push({ move: cap, wr, v: 0, must: 'capture', stones: E.tryPlay(E.geom(s.n), s.board, cap, s.turn, s.ko).captured });
    if (save.move >= 0 && save.move !== cap) lead[save.size > (lead[0] ? lead[0].stones.length : 0) ? 'unshift' : 'push']({ move: save.move, wr, v: 0, must: 'save', stones: save.stones });
    moves = lead.concat(moves.filter(m => !lead.some(x => x.move === m.move))).slice(0, 5);
    return { moves, own: o.own, diff: o.diff, sims: r.sims, kata: !!k }; /* kata: KataGo's analysis */
  }

  /* quiet: Coach mode with "No suggestions". The position is still analysed, so the coach can
     comment on the learner's next move, but no suggestions are said or lettered on the board. */
  async function analyse(auto, quiet, times) {
    const s0 = Play.s;
    if (!s0 || Play.thinking || Play.phase !== 'play' || G.boardMode()) return;
    const s = E.clone(s0), tok = ++Play.token, plain = !auto && !quiet; /* Analyse never lists A to E: Hint does (Boon, 15 Dec 2026) */
    Play.helped = true; /* Analyse or Coach mode: the game no longer counts towards the grade (grade.js) */
    Play.thinking = true; Play.note = { tok, text: T('analysing') }; renderPlay();
    const res = await strongAnalysis(s, E.analysisMs(coachLevel(), s.n) * (times || 1), () => tok !== Play.token, times); /* times: Hint pressed again */
    if (tok !== Play.token || !res) return;
    if (!quiet && !plain && res.moves.length) { const gains = []; res.why = await window.GoSuggestWhy.lines(E, s, res.moves.map(m => m.move), s.turn, Play.human, { cancelled: () => tok !== Play.token, before: res.own, gains, must: res.moves[0].must }); res.gain = gains; }
    if (tok !== Play.token) return;
    Play.thinking = false;
    last = { s, res, sig: sigOf(s), quiet: !!quiet || plain };
    store(SAVED, { sig: last.sig, moves: res.moves.map(m => ({ move: m.move, wr: m.wr, must: m.must, stones: m.stones })), own: res.own ? Array.from(res.own, x => +x.toFixed(2)) : null, diff: res.diff, sims: res.sims });
    if (!quiet && again) { /* a second press of Hint: say whether the longer look changed the first choice */
      const top = res.moves[0] && res.moves[0].move, v = { times: again.times, point: top >= 0 ? E.coord(s.n, top) : '', old: E.coord(s.n, again.prev) };
      say(T(top === again.prev ? 'hint-same' : 'hint-changed', v));
      again = null;
    }
    if (!quiet) { hinting = false; say(analysisText(s, res, !!auto, plain)); }
    renderPlay();
    if (wantHint) hint(); /* Hint was pressed while the coach was busy */
  }

  /* Hint (Boon, 15 Dec 2026): always off. A press shows the suggestions A to E for this position once; they go with the next
     move, and nothing is suggested again until Hint is pressed again. Pressed while the coach is busy, it waits for it. */
  /* hinting: Hint is greyed out from the press until the suggestions are shown (Boon, 15 Dec 2026). A second press on the same
     position shows the same suggestions again. */
  /* A second press on the same position thinks twice as long, then four times (Boon, 15 Dec 2026: "make it think
     longer"), and says whether its first choice held. */
  const MOST = 4; /* eight times took about 50 s on a computer: too long on a phone */
  let wantHint = false, hinting = false, again = null, depth = { sig: '', times: 1 };
  function hint() {
    hinting = Play.phase === 'play'; renderPlay();
    if (Play.phase !== 'play' || !Play.s || Play.s.turn !== Play.human) { wantHint = Play.phase === 'play'; return; }
    if (Play.thinking) { wantHint = true; return; }
    wantHint = false;
    const c = current();
    const sig = sigOf(Play.s);
    if (depth.sig !== sig) depth = { sig, times: 1 };
    if (c && !c.quiet) {
      if (depth.times >= MOST || !c.res.moves.length) { hinting = false; renderPlay(); say(T('hint-most')); return say(section(T('h.suggestions'), suggestions(c.s, c.res))); }
      depth.times *= 2;
      again = { times: depth.times, prev: c.res.moves[0].move };
    }
    last = null;
    analyse(true, false, depth.times);
  }

  /* Plays both moves out and then says, with evidence, why `better` beat `worse`. Arrives as a follow-up message;
     dropped if a different game has started by then. */
  async function whyBetter(s, better, worse) {
    const game = Play.s;
    const t = await window.GoExplain.contrast(E, s, better, worse, s.turn, Play.human);
    if (t && Play.s === game) say(section(T('h.why-beats', { better: E.coord(s.n, better), worse: E.coord(s.n, worse) }), t));
  }

  /* ---------- feedback on the learner's own move (Coach mode) ---------- */
  /* Returns the verdict text at once; for a weaker move, the evidence for the better one follows a moment later. */
  function verdictFor(prev, idx) {
    if (!prev || idx < 0) return '';
    const res = prev.res, best = res.moves[0], pl = res.moves.find(x => x.move === idx), n = prev.s.n;
    if (!best) return '';
    /* A rescue from atari or a big capture put first (strongAnalysis) shares the search's best percentage, so a move elsewhere
       would look "good": say plainly what it missed. */
    const after = best.must && idx !== best.move ? E.tryPlay(E.geom(n), prev.s.board, idx, prev.s.turn, prev.s.ko) : null;
    const handled = after && after.ok && (best.must === 'save' /* saved another way, or captured another way */
      ? best.stones.length && after.board[best.stones[0]] === prev.s.turn && E.flood(E.geom(n), after.board, best.stones[0]).libs.length >= 2
      : best.stones.length && best.stones.every(i => after.board[i] === 0));
    if (after && !handled) {
      const stones = (best.stones || []).map(i => E.coord(n, i)).join(', ');
      if (stones) return section(T('h.your-move'), T('missed-' + best.must, { point: E.coord(n, idx), best: E.coord(n, best.move), stones }));
    }
    if (idx !== best.move && (!pl || best.wr - pl.wr >= .02)) whyBetter(prev.s, best.move, idx);
    if (!pl) return section(T('h.your-move'), T('not-top', { point: E.coord(n, idx), best: E.coord(n, best.move), pct: pct(best.wr) }));
    const loss = best.wr - pl.wr;
    if (idx === best.move || loss < .02) return section(T('h.your-move'), T('good', { point: E.coord(n, idx), pct: pct(pl.wr) }));
    return section(T('h.your-move'), T('weaker', { point: E.coord(n, idx), kind: kindName(kindOf(loss)), pct: pct(pl.wr), bestpct: pct(best.wr), best: E.coord(n, best.move), compare: CM.compare(E, prev.s, idx, best.move, prev.s.turn, Play.human) }));
  }

  /* ---------- game review ---------- */
  /* With KataGo each move is graded by the points it lost (res.lost, reviewgrade.js); without, by the chance of winning. */
  function reviewText(full, results, fin) {
    const n = full.n, rows = [];
    let carry = 50;
    full.moves.forEach((m, k) => {
      const res = results[k], best = res.moves[0];
      const pl = m.i >= 0 ? res.moves.find(x => x.move === m.i) : null;
      let kind = m.i < 0 ? 'pass' : 'unrated', loss = 0;
      if (best && pl) { loss = Math.max(0, best.wr - pl.wr); kind = m.i === best.move ? 'good' : kindOf(loss); }
      if (res.lost) { loss = Math.round(res.lost.points); kind = RG.kindOfPoints(loss); }
      if (pl) carry = pct(m.c === 1 ? pl.wr : 1 - pl.wr);
      rows.push({ k, m, best: res.lost ? { move: res.lost.best } : best, loss, kind, black: carry, points: !!res.lost });
    });
    const who = c => (c === Play.human ? T('you', { player: colourName(c) }) : colourName(c));
    const tally = [];
    for (const c of [1, 2]) {
      const mine = rows.filter(r => r.m.c === c && r.m.i >= 0), t = k => mine.filter(r => r.kind === k).length;
      if (mine.length) tally.push(T('tally', { who: who(c), good: t('good'), slight: t('slight'), mistake: t('mistake'), blunder: t('blunder') }));
    }
    const worst = rows.filter(r => (r.kind === 'mistake' || r.kind === 'blunder') && r.best).sort((a, b) => b.loss - a.loss).slice(0, 3);
    const swings = worst.length
      ? worst.map(r => T(r.points ? 'swing-points' : 'swing', { count: r.k + 1, player: colourName(r.m.c), point: E.coord(n, r.m.i), kind: kindName(r.kind), pct: pct(r.loss), points: r.loss, best: E.coord(n, r.best.move) })).join('\n')
      : T('no-swings');
    return [
      section(T('h.review'), T(window.GoKata && window.GoKata.ready() ? 'review-intro-katago' : 'review-intro', { count: rows.length })),
      section(T('h.where-we-stand'), T(fin.blackPct != null ? 'final-chance' : 'final', { side: colourName(fin.diff > 0 ? 1 : 2), points: Math.abs(fin.diff).toFixed(1), pct: fin.blackPct })),
      section(T('h.how-played'), tally.join('\n')),
      section(T('h.swings'), swings),
      section(T('h.move-by-move'), rows.map(r => T(r.points && r.kind !== 'good' ? 'row-points' : 'row', { count: r.k + 1, stone: r.m.c === 1 ? '●' : '○', point: r.m.i >= 0 ? E.coord(n, r.m.i) : T('pass'), kind: kindName(r.kind), pct: r.black, points: r.loss })).join('\n'))
    ].join('\n\n');
  }

  /* The computer is choosing its move: the board is about to change, so say to ask again. (The coach's own quiet analysis does
     not count: a review or "should I resign?" replaces it.) */
  const computerMoving = () => { const b = Play.thinking && !Play.both && Play.s.turn !== Play.human; if (b) say(T('ask-after-move')); return b; };
  /* Black's points ahead in a position, from one look by KataGo (reviewgrade.js). */
  const kataLead = async t => { const o = await window.GoKata.ownership(t); return o && o.diff; };

  async function review() {
    const full = Play.s;
    if (!full || Play.phase === 'setup' || G.boardMode() || computerMoving()) return;
    const tot = full.moves.length, n = full.n;
    if (!tot) return say(T('nothing-to-review'));
    wakeCoach();
    const tok = ++Play.token, cancelled = () => tok !== Play.token, ms = Math.round(E.analysisMs(coachLevel(), n) / 3);
    Play.thinking = true;
    const results = [];
    for (let k = 0; k < tot; k++) {
      Play.note = { tok, text: T('reviewing', { count: k + 1, total: tot }) }; renderPlay();
      const st = E.stateAt(full, k), mv = full.moves[k];
      const res = await E.analyse(st, st.turn, { include: mv.i >= 0 ? [mv.i] : [], ms, cancelled });
      if (!res || cancelled()) return;
      if (res.kata && mv.i >= 0) res.lost = await RG.pointsLost(E, st, mv.i, res.moves, kataLead);
      if (cancelled()) return;
      results.push(res);
    }
    Play.note = { tok, text: T('working-out') }; renderPlay();
    const fs = E.stateAt(full, tot);
    let fin;
    if (fs.passes >= 2) {
      const t = await E.territory(fs, n <= 9 ? 200 : 100, cancelled);
      if (!t || cancelled()) return;
      fin = { diff: t.diff, blackPct: null };
    } else {
      const r = await E.analyse(fs, fs.turn, { ms, cancelled });
      if (!r || cancelled()) return;
      const b = r.moves[0];
      fin = { diff: r.diff, blackPct: b ? pct(fs.turn === 1 ? b.wr : 1 - b.wr) : null };
    }
    Play.thinking = false;
    say(reviewText(full, results, fin));
    renderPlay();
  }

  /* "Should I resign?" (Boon, 24 Dec 2026): answered from the position on the board: the points between the players and the
     chance of winning, for the side you play (the side to move when you play both). */
  async function shouldResign() {
    const s0 = Play.s;
    if (!s0 || G.boardMode()) return;
    if (Play.over || Play.phase !== 'play') return say(T('resign-over'));
    if (computerMoving()) return;
    wakeCoach();
    const s = E.clone(s0), tok = ++Play.token, cancelled = () => tok !== Play.token, me = Play.both ? s.turn : Play.human;
    Play.helped = true; /* the coach's judgement: the game no longer counts towards the grade, as with Analyse */
    Play.thinking = true; Play.note = { tok, text: T('analysing') }; renderPlay();
    const res = await strongAnalysis(s, E.analysisMs(coachLevel(), s.n), cancelled);
    if (cancelled()) return;
    Play.thinking = false; renderPlay();
    if (!res || !res.moves.length) return say(T('could-not'));
    const wr = res.moves[0].wr, chance = me === s.turn ? wr : 1 - wr, lead = me === 1 ? res.diff : -res.diff;
    say(section(T('h.resign'), T('resign-' + RG.resignAdvice(s.n, s.moves.length, lead, chance), { points: Math.round(Math.abs(lead)), pct: pct(chance) })));
    coachAuto();
  }

  /* ---------- questions about the lettered suggestions ---------- */
  /* Returns true when the question was about the current suggestions, so the normal coach does not also answer. */
  function ask(q) {
    if (suggestAsk(q)) return true;
    const c = current();
    if (!c || c.quiet) {
      if (/\b[A-E]\b/.test(q) && /\b(why|explain|compare|play|better|worse|advantage|safe)\b/i.test(q)) {
        say(T('changed'));
        analyse(true).then(() => {
          if (current()) ask(q);
          else say(T('could-not'));
        });
        return true;
      }
      return false;
    }
    const s = c.s, n = s.n, list = c.res.moves.slice(0, 5), low = q.toLowerCase();
    const found = new Set(q.match(/\b[A-E]\b/g) || []);
    for (const m of q.matchAll(/\b(?:move|point|option|candidate|letter)\s+([a-e])\b/gi)) found.add(m[1].toUpperCase());
    const picks = [...found].map(L => ({ L, m: list[LETS.indexOf(L)] })).filter(x => x.m);
    const ring = pts => { Play.hint = pts; renderPlay(); };
    if (picks.length >= 2 && /\b(vs|versus|compare|comparison|better|worse|than|or|and|difference|between|instead)\b/.test(low)) {
      const [x, y] = picks.slice(0, 2).sort((p, r) => list.indexOf(p.m) - list.indexOf(r.m));
      ring([x.m.move, y.m.move]);
      say(section(T('h.comparing', { x: x.L, y: y.L }),
        T(Math.abs(x.m.wr - y.m.wr) < .05 ? 'compare-equal' : 'compare', { x: x.L, xpoint: E.coord(n, x.m.move), xpct: pct(x.m.wr), y: y.L, ypoint: E.coord(n, y.m.move), ypct: pct(y.m.wr) }) +
        '\n' + CM.compare(E, s, y.m.move, x.m.move, s.turn, Play.human)));
      whyBetter(s, x.m.move, y.m.move);
      return true;
    }
    if (picks.length === 1 && /\b(explore|walk me through|what happens|follow)\b/.test(low)) {
      G.startExploring(picks[0].m.move);
      return true;
    }
    if (picks.length === 1 && /\b(play|try|put|place)\b/.test(low)) {
      if (G.myTurn(Play.s)) { Play.pending = picks[0].m.move; G.onPlayTap(picks[0].m.move); }
      else say(T('not-your-turn'));
      return true;
    }
    if (picks.length === 1) {
      const m = picks[0].m;
      ring([m.move]);
      say(section(T('h.letter', { letter: picks[0].L, point: E.coord(n, m.move) }), CM.deepDive(E, s, m.move, s.turn, Play.human)));
      const other = m === list[0] ? list[1] : list[0];
      if (other) whyBetter(s, m === list[0] ? m.move : other.move, m === list[0] ? other.move : m.move);
      return true;
    }
    if (/\b(best|strongest|safest|top|biggest)\b/.test(low)) {
      say(section(T('h.suggestions'), suggestions(s, c.res)) + '\n\n' + T('ask-more'));
      return true;
    }
    return false;
  }

  /* ---------- Play mode and Coach mode ---------- */
  /* A small bar above the board: who is ahead and by about how many points (komi included), e.g. "● +8.5".
     It comes from random games played out from the position (search.js ownership), averaged with the estimate for the position
     one move earlier. Checked on Boon's game of 27 Nov 2026: the old bar (a short win-chance search) jumped by up to 35 points
     depending on whose turn it was and showed 50/50 at the end; this one moves smoothly and ended at the real result.
     The bar's fill is Black's share, from the lead (about 4 points on 9×9 counts as a clear edge). Dimmed while out of date. */
  let est = null, estTok = 0, prevLead = null;
  function blackPct() {
    if (!est) return null;
    const scale = est.n <= 9 ? 4 : est.n <= 13 ? 7 : 10;
    const p = Math.round(100 / (1 + Math.exp(-est.lead / scale)));
    return { p: Math.max(3, Math.min(97, p)), lead: est.lead, fresh: !!Play.s && est.sig === sigOf(Play.s) };
  }
  function paintPos() {
    /* Silent Play mode (play.js playSilent) shows no estimate, as in a normal game of Go. */
    const el = $('#posInfo'), busy = !Play.s || Play.phase !== 'play' || G.playSilent() || G.boardMode();
    /* An empty board shows White's komi itself, as the lessons do (lessonscore.js); the estimate starts with the first stone (Boon, 14 Dec 2026). */
    if (!busy && !Play.s.board.some(x => x)) {
      const k = Play.s.komi, n = Play.s.n, p = Math.round(100 / (1 + Math.exp(k / (n <= 9 ? 4 : n <= 13 ? 7 : 10))));
      el.hidden = false; el.style.opacity = '1';
      $('#posB').style.width = Math.max(3, p) + '%'; $('#posL').textContent = '●'; $('#posR').textContent = T('komi-bar') + ' +' + k + ' ○';
      el.title = T('komi-tip', { points: k });
      return;
    }
    const v = busy ? null : blackPct();
    if (!v) { el.hidden = true; return; }
    el.hidden = false; el.style.opacity = v.fresh ? '1' : '.55';
    const pts = Math.abs(v.lead).toFixed(1), black = v.lead >= 0;
    $('#posB').style.width = v.p + '%'; $('#posL').textContent = black ? '● +' + pts : '●'; $('#posR').textContent = black ? '○' : '+' + pts + ' ○';
    el.title = T(window.GoKata && window.GoKata.ready() ? 'estimate-katago' : 'estimate', { side: colourName(black ? 1 : 2), points: pts });
  }
  async function refreshEstimate() {
    const s = Play.s;
    if (!s || Play.thinking || Play.phase !== 'play') return;
    const sig = sigOf(s), tok = ++estTok;
    const o = await window.GoSearch.ownership(E.clone(s), { ms: s.n <= 9 ? 700 : s.n <= 13 ? 1000 : 1400, cancelled: () => tok !== estTok });
    if (!o || tok !== estTok) return;
    const before = prevLead && prevLead.n === s.n && prevLead.moves === s.moves.length - 1 ? prevLead.lead : null;
    prevLead = { n: s.n, moves: s.moves.length, lead: o.diff };
    est = { sig, n: s.n, lead: before === null ? o.diff : (o.diff + before) / 2 };
    paintPos();
  }

  function coachAuto() {
    refreshEstimate();
    if (G.mapTerritory) G.mapTerritory();
    if (!wantHint && hinting) { hinting = false; renderPlay(); } /* a move came first: the hint was for an older position */
    if (settings.mode === 'coach' && Play.s && Play.s.turn === Play.human && !current()) analyse(true, true);
  }
  /* Switching to Coach mode is quiet (Boon, 30 Nov 2026): the first time in a session the coach says one short line and points
     to Teach me; after that nothing is said and nothing is analysed until the next turn. */
  let coachToldOnce = false;
  function setMode(mode, quiet) { /* quiet: nothing said (the tour's switches, which keep the Coach's introduction for later) */
    settings.mode = mode; saveSettings(); renderPlay();
    if (mode === 'coach') {
      if (!coachToldOnce && !quiet) { coachToldOnce = true; say(T('coach-mode')); }
      refreshEstimate();
      if (G.mapTerritory) G.mapTerritory();
    } else if (!quiet) say(T('play-mode'));
  }
  /* Suggestions (Boon, 1 Dec 2026): Coach mode starts without them and advises on your own moves. "Show suggestions" switches
     to Coach mode with suggestions (there is no Play mode with suggestions); "Stop suggestions" turns them off again. */
  function suggestWord(q) { /* 'on', 'off' or null */
    const t = q.trim().toLowerCase().replace(/[.!]+$/, '');
    if (/^((no|stop|hide|turn off|switch off)( the)?( move)? suggestions?|suggestions? off)( please)?$/.test(t)) return 'off';
    if (/^((show|give)( me)?( the)?( move)? suggestions?|(turn|switch) on( the)?( move)? suggestions?|suggestions? on)( please)?$/.test(t)) return 'on';
    return null;
  }
  function suggestAsk(q) {
    const w = suggestWord(q);
    if (!w) return false;
    setSuggest(w === 'on');
    return true;
  }
  /* "Show suggestions" is the same as pressing Hint: once, for this position. "Stop suggestions" takes the letters away. */
  function setSuggest(on) {
    if (on) { settings.mode = 'coach'; coachToldOnce = true; }
    saveSettings();
    if (!on) { wantHint = false; hinting = false; again = null; if (last) last.quiet = true; say(T('suggest-off')); renderPlay(); return; }
    renderPlay();
    hint();
  }
  /* Help needs Coach mode (Boon, 1 Dec 2026): there is no Analyse or hint in Play mode; asking for one switches to Coach mode first. */
  const toCoach = () => { if (G.playSilent()) setMode('coach'); };
  /* Anything that wakes the coach takes the board to Coach mode, quietly (Boon, 15 Dec 2026): only two modes, Play and Coach. */
  const wakeCoach = () => { if (G.playSilent()) { coachToldOnce = true; setMode('coach'); } };
  $('#btnHint').onclick = () => setSuggest(true);
  $('#btnAnalyse').onclick = () => { toCoach(); analyse(false); };
  $('#btnMode').onclick = () => setMode(settings.mode === 'coach' ? 'play' : 'coach');

  Object.assign(G, { analyse, review, shouldResign, coachLevel, askCoach: ask, anaMarks: marks, paintPos, refreshEstimate, coachVerdict: verdictFor, coachPrev: current, coachAuto, toCoach, wakeCoach, setCoachMode: setMode, hintBusy: () => hinting });
})();
