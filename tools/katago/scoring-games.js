/* Plays 9x9 games between KataGo's human-style players, for the Scoring puzzles (make-scoring.js picks positions from them).
   Each move is drawn from the human-style model's policy at the player's rank (one look, no search), so the games end the way
   real players' games do: some cleanly, some with gaps left, some lopsided. The game ends after two passes or 110 moves.
   Usage: node tools/katago/scoring-games.js <games=12> [seed=1] [even]   Appends to tools/katago/results/scoring-games.jsonl
   Building only; never part of the app. */
const fs = require('fs'), path = require('path');
const KG = require('./kgengine.js');
const N = 9, games = +process.argv[2] || 12;
let seed = +process.argv[3] || 1;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
/* Pairings: even games make finished positions; uneven ones make lost positions (resign). */
const ALL = [['rank_1d', 'rank_1d'], ['rank_5k', 'rank_5k'], ['rank_3d', 'rank_15k'], ['rank_15k', 'rank_3d'], ['rank_10k', 'rank_10k'], ['rank_1d', 'rank_20k']];
const PAIRS = process.argv[4] === 'even' ? ALL.filter(p => p[0] === p[1]) : ALL; /* even: only games that end with passes */
const OUT = path.join(__dirname, 'results', 'scoring-games.jsonl');

(async () => {
  const kg = KG.start(4);
  async function one(g) {
    const [pb, pw] = PAIRS[g % PAIRS.length], moves = [];
    let passes = 0;
    while (moves.length < 110 && passes < 2) {
      const prof = moves.length % 2 ? pw : pb;
      const r = await kg.ask(N, moves, { maxVisits: 1, includePolicy: true, overrideSettings: { humanSLProfile: prof } });
      const pol = r.humanPolicy.map(v => (v > 0 ? Math.pow(v, 1.4) : 0)); /* a little sharper than the raw policy: fewer wild moves */
      const tot = pol.reduce((a, b) => a + b, 0);
      let x = rnd() * tot, k = 0;
      for (; k < pol.length - 1; k++) { x -= pol[k]; if (x <= 0) break; }
      const mv = k >= N * N ? 'pass' : KG.gtp(N, k);
      passes = mv === 'pass' ? passes + 1 : 0;
      moves.push(mv);
    }
    fs.appendFileSync(OUT, JSON.stringify({ n: N, black: pb, white: pw, moves }) + '\n');
    process.stdout.write('.');
  }
  const jobs = [];
  for (let g = 0; g < games; g++) jobs.push(one(g));
  await Promise.all(jobs);
  kg.stop();
  console.log('\n' + games + ' games added to ' + OUT);
})();
