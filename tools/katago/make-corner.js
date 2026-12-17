/* Makes corner life-and-death problems on a quiet board (Boon, 17 Dec 2026, "Both"), every one checked by KataGo.
   How a position is built (the usual way problem books are made, with a "frame" around the corner):
   - An eye space of 3 to 6 points in the lower-left 4x4 corner of a 9x9 board (every shape, once; mirror images count once).
   - The defending group: every point around the eye space (diagonals too); it must be one group. The attacking wall: every point next to
     that group. Variants: nothing inside, or one attacking or one defending stone on a point of the eye space.
   - The rest of the board: the attacker's stones, with single empty points for eyes, so only the corner is unsettled.
   - Black always plays: in "live" problems Black defends, in "kill" problems Black attacks. Turned to one of the four corners.
   A problem is kept when one move decides the group's life (as in make-tsumego.js): the group's owner swings between KataGo's
   best move and passing, the move is in or next to the eye space, it is 5 points or more better than any other move (at most
   two right moves), and a search four times deeper agrees. Graded by kggrade.js; wrong tries are the two most tempting other
   moves (the human-style model at 15 kyu) with KataGo's answer and the group's fate.
   Usage: [KATAGO_SEARCH=extra/b10.bin.gz] node tools/katago/make-corner.js [want=30] [firstNumber=651] [visits=150]
   Writes puzzles/<band>/p06xx-*.sgf with TP[life]. Then: node make-lessons.js. Building only; never part of the app. */
const fs = require('fs'), path = require('path');
const KG = require('./kgengine.js'), GR = require('./kggrade.js');
const E = require('../../engine.js');
const ROOT = path.join(__dirname, '..', '..');
const want = +process.argv[2] || 30;
let num = +process.argv[3] || 651;
const visits = +process.argv[4] || 150;
const N = 9, at = (x, y) => y * N + x, xy = i => [i % N, (i / N) | 0];
const nbs = i => { const [x, y] = xy(i), o = []; if (x > 0) o.push(i - 1); if (x < N - 1) o.push(i + 1); if (y > 0) o.push(i - N); if (y < N - 1) o.push(i + N); return o; };
const around = i => { const [x, y] = xy(i), o = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && x + dx >= 0 && x + dx < N && y + dy >= 0 && y + dy < N) o.push(at(x + dx, y + dy)); return o; };
const sgfPt = i => String.fromCharCode(97 + (i % N)) + String.fromCharCode(97 + ((i / N) | 0));
const esc = s => s.replace(/[\]\\]/g, '\\$&');
const pts = x => { const r = Math.round(x); return r === 1 ? '1 point' : r + ' points'; };
const avg = (own, st) => st.reduce((t, j) => t + own[j], 0) / st.length;
/* Turning the lower-left corner to another corner (r = 0..3): the same position, so KataGo's checks still hold. */
const turn = (i, r) => { let [x, y] = xy(i); for (let k = 0; k < r; k++) [x, y] = [N - 1 - y, x]; return at(x, y); };
const CORNER = ['the lower left', 'the upper left', 'the upper right', 'the lower right'];

/* Every eye-space shape of 3 to 6 points in the corner's 4x4 square, touching the edge. */
function shapes() {
  const box = []; for (let y = N - 4; y < N; y++) for (let x = 0; x < 4; x++) box.push(at(x, y));
  const seen = new Set(), out = [];
  const key = set => { const a = [...set].sort((p, q) => p - q).join(); const b = [...set].map(i => { const [x, y] = xy(i); return at(N - 1 - y, N - 1 - x); }).sort((p, q) => p - q).join(); return a < b ? a : b; };
  (function grow(set) {
    const k = key(set); if (seen.has(k)) return; seen.add(k);
    if (set.size >= 3 && [...set].some(i => xy(i)[0] === 0 || xy(i)[1] === N - 1)) out.push([...set]);
    if (set.size >= 6) return;
    for (const i of set) for (const j of nbs(i)) if (box.includes(j) && !set.has(j)) grow(new Set([...set, j]));
  })(new Set([at(0, N - 1)]));
  return out;
}
function build(eye, inside) {
  const board = new Array(N * N).fill(0), eyeSet = new Set(eye);
  const D = new Set(); for (const i of eye) for (const j of around(i)) if (!eyeSet.has(j)) D.add(j); /* with the diagonal points, as real groups have */
  /* one group? */
  const start = [...D][0], reach = new Set([start]), st = [start];
  while (st.length) { const i = st.pop(); for (const j of nbs(i)) if (D.has(j) && !reach.has(j)) { reach.add(j); st.push(j); } }
  if (reach.size !== D.size) return null;
  const A = new Set(); for (const i of D) for (const j of nbs(i)) if (!eyeSet.has(j) && !D.has(j)) A.add(j);
  for (const i of D) board[i] = 1; /* the defender is Black here; colours are swapped for "kill" problems */
  for (let i = 0; i < N * N; i++) {
    if (eyeSet.has(i) || D.has(i)) continue;
    const [x, y] = xy(i);
    board[i] = !A.has(i) && x % 2 === 1 && y % 2 === 1 && nbs(i).every(j => !D.has(j) && !eyeSet.has(j)) ? 0 : 2; /* the frame, with single eyes */
  }
  if (inside) board[inside.at] = inside.c;
  return { board, D: [...D], eye };
}

(async () => {
  const fast = process.env.KATAGO_SEARCH;
  const kh = KG.start(1), ks = fast ? KG.start(3, fast) : kh;
  const look = (stones, player, extra, v = visits) => ks.ask(N, [], Object.assign({ maxVisits: v, initialStones: stones, initialPlayer: player }, fast ? {} : { overrideSettings: { humanSLProfile: 'rank_9d' } }, extra));
  const human = (stones, player, prof) => kh.ask(N, [], { maxVisits: 1, includePolicy: true, initialStones: stones, initialPlayer: player, overrideSettings: { humanSLProfile: 'rank_' + prof } });
  const list = (board, mv) => { const o = []; board.forEach((v, i) => { if (v) o.push([v === 1 ? 'B' : 'W', KG.gtp(N, i)]); }); return o.concat(mv || []); };
  /* KataGo's initialStones takes no moves, so a position after a move is given as stones (captures done by engine.js). */
  const after = (board, i, c) => { const s = E.newState(N, 0); s.board = Int8Array.from(board); s.turn = c; const r = E.play(s, i); return r.ok ? Array.from(s.board) : null; };
  const jobs = [];
  for (const eye of shapes()) {
    jobs.push([eye, null]);
    if (eye.length >= 4) for (const p of eye) { jobs.push([eye, { at: p, c: 2 }]); jobs.push([eye, { at: p, c: 1 }]); }
  }
  console.log(jobs.length, 'positions to look at');
  const byBand = {}; let made = 0, next = 0;
  async function tryJob(eye, inside, live) {
    const B = build(eye, inside); if (!B) return null;
    const board = live ? B.board : B.board.map(v => (v ? 3 - v : 0)); /* Black always plays */
    const G = B.D;
    if (G.some(i => board[i] !== (live ? 1 : 2))) return null;
    const [a, b] = await Promise.all([look(list(board), 'B', { includeOwnership: true }), look(list(board), 'W', { includeOwnership: true })]);
    const moves = a.moveInfos.filter(m => m.move !== 'pass' && m.visits >= 3);
    if (!moves.length) return null;
    const best = moves[0], gain = best.scoreLead - b.rootInfo.scoreLead;
    const ga = avg(a.ownership, G) * (live ? 1 : -1), gb = avg(b.ownership, G) * (live ? 1 : -1); /* from the group's side */
    if (live ? !(ga > 0.5 && gb < -0.5) : !(ga < -0.5 && gb > 0.5)) return null;
    if (gain < 5) return null;
    const near = new Set(B.eye.concat(G)); B.eye.forEach(i => nbs(i).forEach(j => near.add(j)));
    if (!near.has(KG.fromGtp(N, best.move))) return null;
    const right = moves.filter(m => best.scoreLead - m.scoreLead <= 1.5), other = moves.find(m => best.scoreLead - m.scoreLead > 1.5);
    if (right.length > 2 || (other && best.scoreLead - other.scoreLead < 5)) return null;
    const deep = await look(list(board), 'B', {}, visits * 4);
    const dm = deep.moveInfos.filter(m => m.move !== 'pass' && m.visits >= 5);
    if (!dm.length || !right.some(m => m.move === dm[0].move)) return null;
    const found = {};
    for (const prof of GR.PROFILES) {
      const h = await human(list(board), 'B', prof);
      found[prof] = right.reduce((t, m) => t + Math.max(0, h.humanPolicy[KG.fromGtp(N, m.move)]), 0);
      if (prof === '15k') found.pol = h.humanPolicy;
    }
    const kyu = GR.level(found);
    if (kyu === null) return null;
    const tempting = found.pol.slice(0, N * N).map((p, i) => [p, i]).filter(([p, i]) => p > 0.02 && near.has(i) && !board[i] && !right.some(m => KG.fromGtp(N, m.move) === i)).sort((x, y) => y[0] - x[0]).slice(0, 2);
    const wrongs = [];
    for (const [, w] of tempting) {
      const bd = after(board, w, 1); if (!bd) continue;
      const r = await look(list(bd), 'W', { includeOwnership: true });
      const rep = r.moveInfos.find(m => m.move !== 'pass'); if (!rep) continue;
      const own = avg(r.ownership, G) * (live ? 1 : -1), loss = best.scoreLead - r.rootInfo.scoreLead;
      if (loss < 3) continue;
      const fate = live ? (own < -0.5 ? 'dies' : null) : (own > 0.5 ? 'lives' : null);
      wrongs.push({ w, reply: KG.fromGtp(N, rep.move), loss, fate });
    }
    return { board, G, right, gain, kyu, found, wrongs, live };
  }
  function write(P) {
    const band = P.kyu >= 25 ? '30-25k' : P.kyu >= 20 ? '25-20k' : P.kyu >= 15 ? '20-15k' : P.kyu >= 10 ? '15-10k' : P.kyu >= 5 ? '10-5k' : '5k-1d';
    if ((byBand[band] || 0) >= (band === '20-15k' ? want : 8)) return false; /* the target band first; a few at other levels */
    const r = num % 4, where = CORNER[r], T = i => turn(i, r);
    const board = new Array(N * N).fill(0); P.board.forEach((v, i) => { if (v) board[T(i)] = v; });
    const ab = [], aw = []; board.forEach((v, i) => { if (v === 1) ab.push(sgfPt(i)); else if (v === 2) aw.push(sgfPt(i)); });
    const stones = `AB${ab.map(p => `[${p}]`).join('')}\nAW${aw.map(p => `[${p}]`).join('')}`;
    for (const d of fs.readdirSync(path.join(ROOT, 'puzzles')).filter(d => !d.includes('.'))) if (fs.readdirSync(path.join(ROOT, 'puzzles', d)).some(f => fs.readFileSync(path.join(ROOT, 'puzzles', d, f), 'utf8').includes(stones))) return false;
    const gname = P.live ? 'black' : 'white', whose = `the ${gname} group in the corner`;
    const coord = i => E.coord(N, T(i)), ans = P.right.map(m => coord(KG.fromGtp(N, m.move))).join(' or ');
    const intro = `A corner problem. The stones filling the rest of the board are only there to settle it: only the corner matters. Black to play.\n\n` +
      (P.live ? `Black's group in ${where} (${P.G.length} stones) is in danger: if Black plays elsewhere, it dies. Count its eye space before you choose.`
        : `White's group in ${where} (${P.G.length} stones) is not yet alive: if Black plays elsewhere, it lives. Count its eye space before you choose.`) +
      `\n\nTask: ${P.live ? `Make ${whose} live.` : `Kill ${whose}.`}`;
    const tries = P.right.map(m => `(;B[${sgfPt(T(KG.fromGtp(N, m.move)))}]C[RIGHT ${coord(KG.fromGtp(N, m.move))} ${P.live ? 'makes the group live' : 'kills the group'}: KataGo now counts it ${P.live ? 'safe' : 'dead'}.${P.right.length > 1 ? ` (${ans} both work.)` : ''}])`)
      .concat(P.wrongs.map(x => `(;B[${sgfPt(T(x.w))}];W[${sgfPt(T(x.reply))}]C[${esc(`White answers at ${coord(x.reply)}${x.fate ? `, and ${whose} ${x.fate}` : ''}. That costs about ${pts(x.loss)}. Look again at the eye space in ${where}.`)}])`)).join('\n');
    const id = `p0${num}-${P.live ? 'live' : 'kill'}-in-the-corner`;
    const dir = path.join(ROOT, 'puzzles', band); fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, id + '.sgf'), `(;GM[1]FF[4]CA[UTF-8]SZ[${N}]KM[6.5]RU[Chinese]GN[${P.live ? 'Live' : 'Kill'} in the corner (${num - 650})]DI[${P.kyu >= 1 ? P.kyu + 'k' : (1 - P.kyu) + 'd'}]TP[life]PL[B]\n${stones}\nC[${esc(intro)}]\n${tries}\n)\n`);
    console.log('wrote', band + '/' + id, 'level', P.kyu, JSON.stringify(Object.fromEntries(GR.PROFILES.map(p => [p, +P.found[p].toFixed(2)]))));
    byBand[band] = (byBand[band] || 0) + 1; num++; if (band === '20-15k') made++;
    return true;
  }
  await Promise.all([0, 1, 2, 3].map(async () => {
    while (next < jobs.length && made < want) {
      const [eye, inside] = jobs[next++];
      for (const live of [true, false]) { const P = await tryJob(eye, inside, live); if (P) write(P); }
    }
  }));
  kh.stop(); if (ks !== kh) ks.stop();
  console.log('Made', JSON.stringify(byBand), 'from', next, 'shapes');
})();
