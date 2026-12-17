/* Makes Tsumego (life and death) puzzles from the games of scoring-games.js, every one checked by KataGo (Boon, 17 Dec 2026).
   A position becomes a puzzle when one move decides whether a group lives:
   - The group: 3 stones or more, with 2 liberties or more (not just an atari), whose owner swings from one side to the other
     between KataGo's best move and passing (average ownership changes by 1.2 or more).
   - The move: within two points of the group, worth 8 points or more over passing, and 5 points or more better than any other
     move (at most two moves within 1.5 points of the best count as right).
   - Checked again with a deeper search; the answer must stay.
   - The level: how likely KataGo's human-style model at 20k, 15k, 10k, 5k and 1d is to play the answer; the rank where it
     reaches one chance in two (between profiles, in proportion). Below 20k the model cannot tell levels apart.
   - Wrong tries: the two most tempting other moves near the group (the human-style model at 15k), each with KataGo's answer,
     and whether the group then lives or dies (KataGo's ownership), never guessed.
   Usage: [KATAGO_SEARCH=extra/b10.bin.gz] node tools/katago/make-tsumego.js [want=30] [firstNumber=601] [visits=80] [games=scoring-games.jsonl]
   Writes puzzles/<band>/p06xx-*.sgf with TP[life]. Then: node make-lessons.js. Building only; never part of the app. */
const fs = require('fs'), path = require('path');
const KG = require('./kgengine.js');
const E = require('../../engine.js');
const ROOT = path.join(__dirname, '..', '..');
const want = +process.argv[2] || 30;
let num = +process.argv[3] || 601;
const visits = +process.argv[4] || 80;
const games = fs.readFileSync(path.join(__dirname, 'results', process.argv[5] || 'scoring-games.jsonl'), 'utf8').trim().split('\n').map(l => JSON.parse(l));
const PROFILES = ['20k', '15k', '10k', '5k', '1d'], RANKS = [20, 15, 10, 5, 0];
const sgfPt = (n, i) => String.fromCharCode(97 + (i % n)) + String.fromCharCode(97 + ((i / n) | 0));
const esc = s => s.replace(/[\]\\]/g, '\\$&');
const name = c => (c === 1 ? 'Black' : 'White');
const pts = x => { const r = Math.round(x); return r === 1 ? '1 point' : r + ' points'; };
let made = 0, extra = 0; /* made: puzzles at 20-15k (the target); extra: other levels, kept up to 20 */
const log = fs.createWriteStream(path.join(__dirname, 'results', 'tsumego-log.jsonl'), { flags: 'a' });

function stateOf(n, moves) {
  const s = E.newState(n, 0);
  for (const m of moves) { if (m === 'pass') { s.turn = 3 - s.turn; continue; } const r = E.play(s, KG.fromGtp(n, m)); if (!r.ok) return null; }
  return s;
}
function groups(n, board) {
  const g = E.geom(n), seen = new Uint8Array(n * n), out = [];
  for (let i = 0; i < n * n; i++) {
    if (!board[i] || seen[i]) continue;
    const c = board[i], st = [i], libs = new Set(); seen[i] = 1;
    for (let k = 0; k < st.length; k++) for (const j of g.nb[st[k]]) { if (!board[j]) libs.add(j); else if (board[j] === c && !seen[j]) { seen[j] = 1; st.push(j); } }
    out.push({ c, stones: st, libs: libs.size });
  }
  return out;
}
const avg = (own, st) => st.reduce((t, j) => t + own[j], 0) / st.length;
const dist = (n, a, b) => Math.abs((a % n) - (b % n)) + Math.abs(((a / n) | 0) - ((b / n) | 0));
/* "the lower left", "the top", "the centre" from where the group's stones are. */
function area(n, st) {
  const x = st.reduce((t, i) => t + (i % n), 0) / st.length, y = st.reduce((t, i) => t + ((i / n) | 0), 0) / st.length;
  const third = v => (v < n / 3 ? 0 : v >= (2 * n) / 3 ? 2 : 1);
  const v = ['upper', '', 'lower'][third(y)], h = ['left', '', 'right'][third(x)];
  if (v && h) return `the ${v} ${h}`;
  if (v) return v === 'upper' ? 'the top' : 'the bottom';
  if (h) return `the ${h} side`;
  return 'the centre';
}
const bandOf = k => (k >= 25 ? '30-25k' : k >= 20 ? '25-20k' : k >= 15 ? '20-15k' : k >= 10 ? '15-10k' : k >= 5 ? '10-5k' : '5k-1d');

(async () => {
  /* The reading with a fast network (KATAGO_SEARCH, a file in the KataGo folder; Boon, 17 Dec 2026: "Why not use KataGo b6?");
     the human-style model only for the quick guesses of which rank finds the answer. */
  const fast = process.env.KATAGO_SEARCH;
  const kg = KG.start(1), ks = fast ? KG.start(3, fast) : kg;
  const look = (n, moves, v, extra) => ks.ask(n, moves, Object.assign({ maxVisits: v }, fast ? {} : { overrideSettings: { humanSLProfile: 'rank_9d' } }, extra));
  async function tryPosition(gm, k) {
    const n = gm.n, mv = gm.moves.slice(0, k);
    if (mv.includes('pass')) return null;
    const s = stateOf(n, mv); if (!s) return null;
    const c = s.turn, sg = c === 1 ? 1 : -1;
    /* A quick first look (the network alone, no search): only a position where some group's owner swings goes on. */
    const [a1, b1] = await Promise.all([look(n, mv, 1, { includeOwnership: true }), look(n, mv.concat('pass'), 1, { includeOwnership: true })]);
    if (!groups(n, s.board).some(gr => gr.stones.length >= 3 && gr.libs >= 2 && Math.abs(avg(a1.ownership, gr.stones) - avg(b1.ownership, gr.stones)) >= 0.8)) return null;
    const [a, b] = await Promise.all([look(n, mv, visits, { includeOwnership: true }), look(n, mv.concat('pass'), visits, { includeOwnership: true })]);
    const moves = a.moveInfos.filter(m => m.move !== 'pass' && m.visits >= 3);
    if (moves.length < 2) return null;
    const best = moves[0], gain = sg * (best.scoreLead - b.rootInfo.scoreLead);
    if (gain < 8) return null;
    /* the group whose life the move decides */
    let G = null;
    for (const gr of groups(n, s.board)) {
      if (gr.stones.length < 3 || gr.libs < 2) continue;
      const sa = avg(a.ownership, gr.stones) * (gr.c === 1 ? 1 : -1), sb = avg(b.ownership, gr.stones) * (gr.c === 1 ? 1 : -1); /* from the group's side */
      const mine = gr.c === c, swing = mine ? sa - sb : sb - sa; /* the player's move helps its own group, or hurts the opponent's */
      if (swing >= 1.2 && (mine ? sa > 0.5 && sb < -0.5 : sa < -0.5 && sb > 0.5) && (!G || swing * gr.stones.length > G.score)) G = Object.assign({ mine, score: swing * gr.stones.length }, gr);
    }
    if (!G) return null;
    const bi = KG.fromGtp(n, best.move);
    if (!G.stones.some(j => dist(n, j, bi) <= 2)) return null;
    const top = sg * best.scoreLead, right = moves.filter(m => top - sg * m.scoreLead <= 1.5);
    const other = moves.find(m => top - sg * m.scoreLead > 1.5);
    if (right.length > 2 || (other && top - sg * other.scoreLead < 5)) return null;
    /* a deeper look: the answer must stay */
    const deep = await look(n, mv, visits * 4);
    const dm = deep.moveInfos.filter(m => m.move !== 'pass' && m.visits >= 5);
    if (!dm.length || !right.some(m => m.move === dm[0].move)) return null;
    const dtop = sg * dm[0].scoreLead, dother = dm.find(m => !right.some(r => r.move === m.move));
    if (dother && dtop - sg * dother.scoreLead < 4) return null;
    /* how hard: the human-style model at each rank */
    const found = {};
    for (const prof of PROFILES) {
      const h = await kg.ask(n, mv, { maxVisits: 1, includePolicy: true, overrideSettings: { humanSLProfile: 'rank_' + prof } });
      found[prof] = right.reduce((t, m) => t + Math.max(0, h.humanPolicy[KG.fromGtp(n, m.move)]), 0);
      if (prof === '15k') found.pol = h.humanPolicy;
    }
    let kyu = null;
    for (let q = 0; q < PROFILES.length; q++) {
      const p = found[PROFILES[q]];
      if (p >= 0.5) { kyu = q === 0 ? (p >= 0.8 ? 25 : 21) : Math.round(RANKS[q - 1] - (RANKS[q - 1] - RANKS[q]) * (0.5 - found[PROFILES[q - 1]]) / (p - found[PROFILES[q - 1]])); break; }
    }
    if (kyu === null) return null; /* no rank finds it one time in two: the model cannot grade it, so it is not used */
    /* wrong tries: the most tempting other moves near the group */
    const tempting = found.pol.slice(0, n * n).map((p, i) => [p, i])
      .filter(([p, i]) => p > 0.02 && !right.some(m => KG.fromGtp(n, m.move) === i) && G.stones.some(j => dist(n, j, i) <= 3))
      .sort((x, y) => y[0] - x[0]).slice(0, 2);
    const where = area(n, G.stones), whose = `the ${name(G.c).toLowerCase()} group in ${where}`;
    const wrongs = [];
    for (const [, w] of tempting) {
      const W = KG.gtp(n, w), after = await look(n, mv.concat(W), visits, { includeOwnership: true });
      const rep = after.moveInfos.find(m => m.move !== 'pass');
      if (!rep) continue;
      const own = avg(after.ownership, G.stones) * (G.c === 1 ? 1 : -1), loss = top - sg * after.rootInfo.scoreLead;
      const fate = G.mine ? (own < -0.5 ? 'dies' : null) : (own > 0.5 ? 'lives' : null);
      if (loss < 3) continue;
      wrongs.push({ w, reply: KG.fromGtp(n, rep.move), text: `${name(3 - c)} answers at ${rep.move}${fate ? `, and ${whose} ${fate}` : ''}. That costs about ${pts(loss)}. Look again at the group's eye space in ${where}.` });
    }
    return { s, c, G, right, gain, kyu, found, wrongs, where, whose, k };
  }
  function write(gm, P) {
    const { s, c, G, right, gain, kyu, wrongs, where, whose, k } = P, n = gm.n, me = name(c);
    const ab = [], aw = [];
    s.board.forEach((v, i) => { if (v === 1) ab.push(sgfPt(n, i)); else if (v === 2) aw.push(sgfPt(n, i)); });
    const stones = `AB${ab.map(p => `[${p}]`).join('')}\nAW${aw.map(p => `[${p}]`).join('')}`;
    const band = bandOf(kyu), dir = path.join(ROOT, 'puzzles', band);
    if (band !== '20-15k' && extra >= 20) return false;
    fs.mkdirSync(dir, { recursive: true });
    for (const d of fs.readdirSync(path.join(ROOT, 'puzzles')).filter(d => !d.includes('.'))) if (fs.readdirSync(path.join(ROOT, 'puzzles', d)).some(f => fs.readFileSync(path.join(ROOT, 'puzzles', d, f), 'utf8').includes(stones))) return false;
    const live = G.mine, verb = live ? 'live' : 'kill';
    const title = `${live ? 'Live' : 'Kill'} in ${where}`;
    const id = `p0${num}-${live ? 'live' : 'kill'}-${where.replace(/^the /, '').replace(/ /g, '-')}`;
    const intro = `From a game between two players (KataGo imitating human players), at move ${k + 1}. ${me} to play.\n\n` +
      (live ? `${me}'s group in ${where} (${G.stones.length} stones) is in danger: if ${me} plays elsewhere, it dies. Look at its eye space before you choose.`
        : `${name(3 - c)}'s group in ${where} (${G.stones.length} stones) is not yet alive: if ${me} plays elsewhere, it lives. Look at its eye space before you choose.`) +
      `\n\nTask: ${live ? `Make ${whose} live.` : `Kill ${whose}.`}`;
    const ans = right.map(m => m.move).join(' or ');
    const tries = right.map(m => `(;${c === 1 ? 'B' : 'W'}[${sgfPt(n, KG.fromGtp(n, m.move))}]C[RIGHT ${m.move} ${live ? 'makes the group live' : 'kills the group'}: KataGo now counts it ${live ? 'safe' : 'dead'}, and it is worth about ${pts(gain)} compared with playing elsewhere.${right.length > 1 ? ` (${ans} both work.)` : ''}])`)
      .concat(wrongs.map(x => `(;${c === 1 ? 'B' : 'W'}[${sgfPt(n, x.w)}];${c === 1 ? 'W' : 'B'}[${sgfPt(n, x.reply)}]C[${esc(x.text)}])`)).join('\n');
    fs.writeFileSync(path.join(dir, id + '.sgf'), `(;GM[1]FF[4]CA[UTF-8]SZ[${n}]KM[6.5]RU[Chinese]GN[${title} (${num - 600})]DI[${kyu >= 1 ? kyu + 'k' : (1 - kyu) + 'd'}]TP[life]PL[${c === 1 ? 'B' : 'W'}]\n${stones}\nC[${esc(intro)}]\n${tries}\n)\n`);
    console.log('wrote', band + '/' + id, 'level', kyu, JSON.stringify(Object.fromEntries(PROFILES.map(p => [p, +P.found[p].toFixed(2)]))), verb);
    num++; if (band === '20-15k') made++; else extra++;
    return true;
  }
  const jobs = [];
  for (const gm of games) {
    const last = gm.moves.indexOf('pass') >= 0 ? gm.moves.indexOf('pass') : gm.moves.length;
    for (let k = 14; k < last; k++) jobs.push([gm, k]);
  }
  let next = 0;
  const usedNear = new Map(); /* game -> last move number used, so one fight gives one puzzle */
  await Promise.all([0, 1, 2, 3].map(async () => {
    while (next < jobs.length && made < want) {
      const [gm, k] = jobs[next++];
      const u = usedNear.get(gm); if (u !== undefined && Math.abs(u - k) < 6) continue;
      const P = await tryPosition(gm, k);
      log.write(JSON.stringify({ k, hit: !!P }) + '\n');
      if (P && made < want) { const u2 = usedNear.get(gm); if (u2 !== undefined && Math.abs(u2 - k) < 6) continue; if (write(gm, P)) usedNear.set(gm, k); }
    }
  }));
  kg.stop(); if (ks !== kg) ks.stop();
  console.log('Made', made, 'at 20-15k and', extra, 'at other levels, from', next, 'positions looked at');
})();
