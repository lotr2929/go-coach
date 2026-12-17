/* A small wrapper around KataGo's analysis engine with the human-style model, shared by the building tools (make-scoring.js).
   Building only; never part of the app. Needs KataGo and human.bin.gz in /opt/katago (cloud) or KATAGO_DIR.
   ask(query) sends one query (moves as GTP points from an empty board, area scoring) and resolves with KataGo's answer; the
   scores and win rates are from Black's side (analysis_example.cfg reports them as BLACK). */
const { spawn } = require('child_process');
const path = require('path');
const KG = process.env.KATAGO_DIR || '/opt/katago';
const COLS = 'ABCDEFGHJKLMNOPQRST';
const gtp = (n, i) => (i < 0 ? 'pass' : COLS[i % n] + (n - ((i / n) | 0)));
const fromGtp = (n, v) => { v = String(v).toUpperCase(); if (v === 'PASS') return -1; return (n - +v.slice(1)) * n + COLS.indexOf(v[0]); };

/* model: the network file in KG (default the human-style model, which also answers humanSLProfile queries); another network
   (e.g. a g170 b10c128 file) reads much faster but has no human profiles. */
function start(threads = 4, model) {
  const net = model ? ['-model', model] : ['-model', 'human.bin.gz', '-human-model', 'human.bin.gz'];
  const p = spawn(path.join(KG, 'katago'), ['analysis', '-config', 'analysis_example.cfg', ...net,
    '-override-config', `logDir=/tmp/katago-logs,numAnalysisThreads=${threads},numSearchThreadsPerAnalysisThread=1`],
    { cwd: KG, env: Object.assign({}, process.env, { LD_LIBRARY_PATH: KG + '/lib' }) });
  let err = '', buf = '', qid = 0;
  const pending = new Map();
  p.stderr.on('data', d => { err = (err + d).slice(-2000); });
  p.on('exit', code => { if (pending.size) { console.error('\nKataGo stopped (code ' + code + '):\n' + err); process.exit(1); } });
  p.stdout.on('data', d => {
    buf += d; let k;
    while ((k = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, k).trim(); buf = buf.slice(k + 1);
      if (!line.startsWith('{')) continue;
      const r = JSON.parse(line);
      if (r.isDuringSearch) continue;
      const cb = pending.get(r.id); if (cb) { pending.delete(r.id); cb(r); }
    }
  });
  /* n: board size; moves: GTP points, alternating from Black; extra: KataGo query fields (maxVisits, includeOwnership, ...). */
  const ask = (n, moves, extra) => new Promise(res => {
    const id = 'q' + (qid++);
    pending.set(id, res);
    p.stdin.write(JSON.stringify(Object.assign({ id, moves: moves.map((m, k) => [k % 2 ? 'W' : 'B', m]), rules: 'chinese', komi: 6.5, boardXSize: n, boardYSize: n }, extra)) + '\n');
  });
  return { ask, stop: () => p.kill() };
}
module.exports = { start, gtp, fromGtp, COLS };
