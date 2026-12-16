/* Go Coach — for check-kataboard.py: makes random 9x9 games with kataboard.js's own rules and prints, for each, the moves (in
   KataGo's coordinates) and kataboard.js's inputs for the final position, as JSON. Run: node tools/katago/dump-features.js [count] [seed] */
const K = require('../../kataboard.js');
const count = +(process.argv[2] || 30); let seed = +(process.argv[3] || 1);
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const n = 9, g = K.geom(n), L = 'ABCDEFGHJ', name = i => i < 0 ? 'pass' : L[i % n] + (n - ((i / n) | 0));
const out = [];
for (let t = 0; t < count; t++) {
  let s = { n, board: new Int8Array(n * n), ko: -1, turn: 1, komi: [7.5, 6.5, 7, 0.5][t % 4], moves: [], hist: [] };
  const len = 5 + Math.floor(rnd() * 70), passEnd = t % 7 === 6;
  for (let k = 0; k < len; k++) {
    const opts = [];
    for (let i = 0; i < n * n; i++) {
      if (!K.legal(g, s.board, s.ko, i, s.turn)) continue;
      const own = g.nb[i].every(j => s.board[j] === s.turn); /* do not fill own eye-like points */
      if (!own) opts.push(i);
    }
    const i = opts.length ? opts[Math.floor(rnd() * opts.length)] : -1;
    s.hist.push({ board: s.board, ko: s.ko });
    if (i >= 0) { const r = K.play(g, s.board, i, s.turn); s.board = r.b; s.ko = r.ko; } else s.ko = -1;
    s.moves.push({ c: s.turn, i }); s.turn = 3 - s.turn;
  }
  if (passEnd) { s.hist.push({ board: s.board, ko: s.ko }); s.moves.push({ c: s.turn, i: -1 }); s.ko = -1; s.turn = 3 - s.turn; }
  const f = K.features(K.fromState(s), true);
  out.push({ moves: s.moves.map(m => name(m.i)), komi: s.komi, spatial: Array.from(f.spatial), global: Array.from(f.global),
    ladders: f.spatial.slice(14 * 81, 18 * 81).reduce((a, b) => a + b, 0) });
}
console.log(JSON.stringify(out));
