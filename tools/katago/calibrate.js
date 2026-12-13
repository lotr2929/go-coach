/* Estimates the rank (kyu) of each Go Coach setting from match results, using grade.js's own win-chance formula.
   A handicap stone taken by Go Coach makes KataGo count as that many grades weaker (grade.js STONE).
   Usage: node tools/katago/calibrate.js tools/katago/results/<file>.jsonl [more files]
   Measuring tool only; never part of the app. */
const fs = require('fs');
const G = require('../../grade.js');
const rows = process.argv.slice(2).flatMap(f => fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l)))
  .filter(r => !r.error);
const groups = {};
for (const r of rows) (groups[`${r.n || 9}x${r.n || 9} ${r.level}`] = groups[`${r.n || 9}x${r.n || 9} ${r.level}`] || []).push(r);
for (const k of Object.keys(groups).sort()) {
  const games = groups[k].map(r => {
    const n = r.n || 9, size = n <= 9 ? 9 : n <= 13 ? 13 : 19, stones = r.hcap >= 2 ? r.hcap : 0;
    const opp = parseInt(r.rank, 10) + stones * G.STONE[size];
    return { opp, won: r.gcWon ? 1 : 0 };
  });
  const ll = kyu => games.reduce((a, g) => { const p = G.expected(G.toR(kyu), G.toR(g.opp)); return a + Math.log(g.won ? p : 1 - p); }, 0);
  let best = 1, bv = -Infinity;
  for (let kyu = -5; kyu <= 45; kyu += 0.1) { const v = ll(kyu); if (v > bv) { bv = v; best = kyu; } }
  /* Rough range: where the log-likelihood is within 0.5 of the best (about one standard error). */
  let lo = best, hi = best;
  while (lo > -5 && ll(lo - 0.1) > bv - 0.5) lo -= 0.1;
  while (hi < 45 && ll(hi + 0.1) > bv - 0.5) hi += 0.1;
  const byOpp = {};
  for (const r of groups[k]) { const o = `${r.rank}${r.hcap ? ' +' + r.hcap + ' stones' : ''}`; byOpp[o] = byOpp[o] || [0, 0]; byOpp[o][0] += r.gcWon ? 1 : 0; byOpp[o][1]++; }
  console.log(`${k}: about ${best.toFixed(1)} kyu (${hi.toFixed(1)} to ${lo.toFixed(1)}); ` +
    Object.entries(byOpp).map(([o, [w, t]]) => `${w}/${t} vs ${o}`).join(', '));
}
