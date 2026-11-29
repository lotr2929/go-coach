/* Trial (Boon, 29 Nov 2026): a small KataGo model, weakened as the app would weaken it, against KataGo imitating a human rank.
   Usage: NET=<path to a small model .bin.gz> node tools/katago/match-net.js <setting> <KataGo rank e.g. 10k> <netColour b|w> <handicap> <size>
   Settings: p<T>  the model's first guess only (no search), a move drawn at random with temperature T
                   (p0 = always its top choice; p1 = drawn by its own odds; higher = weaker). This is what a phone could run in a moment.
             v<N>  KataGo's own search with N visits on the small model (stronger, slower on a phone).
   Prints one JSON line; "gcWon" means the small model won, so calibrate.js and summarise.js read it as they read match.js.
   NET_OVERRIDE adds KataGo settings for the small model (only for checking this script with the human-style model, e.g. humanSLProfile=rank_9d).
   Measuring tool only; never part of the app. */
const { spawn } = require('child_process');
const path = require('path');
const E = require('../../engine.js');
const KG = process.env.KATAGO_DIR || '/opt/katago', LOGS = process.env.KATAGO_LOGS || '/tmp/katago-logs';
const NET = process.env.NET;
const [level, rank, netCol, hcap, size] = [process.argv[2], process.argv[3], process.argv[4], +process.argv[5] || 0, +process.argv[6] || 9];
if (!NET || !/^(p[\d.]+|v\d+)$/.test(level || '')) { console.error('Set NET and give a setting such as p0.8 or v16 (see the top of this file).'); process.exit(2); }

function gtp(args) {
  const p = spawn(path.join(KG, 'katago'), args, { cwd: KG, env: Object.assign({}, process.env, { LD_LIBRARY_PATH: KG + '/lib' }) });
  let buf = '';
  const waiting = [];
  p.stdout.on('data', d => {
    buf += d;
    let k;
    while ((k = buf.indexOf('\n\n')) >= 0) { const r = buf.slice(0, k).trim(); buf = buf.slice(k + 2); const w = waiting.shift(); if (w) w(r); }
  });
  p.stderr.on('data', () => {});
  const send = cmd => new Promise(res => { waiting.push(res); p.stdin.write(cmd + '\n'); });
  return { send, kill: () => p.kill() };
}
const common = `logDir=${LOGS},numSearchThreads=1,logAllGTPCommunication=false,rootNumSymmetriesToSample=1,numEigenThreadsPerModel=1,delayMoveScale=0,delayMoveMax=0,lagBuffer=0`;
const human = () => gtp(['gtp', '-model', 'human.bin.gz', '-human-model', 'human.bin.gz', '-config', 'gtp_human5k_example.cfg',
  '-override-config', `humanSLProfile=rank_${rank},maxVisits=8,${common}`]);
const small = () => gtp(['gtp', '-model', path.resolve(NET), '-config', 'default_gtp.cfg',
  '-override-config', `maxVisits=${level[0] === 'v' ? +level.slice(1) : 1},allowResignation=false,${common}${process.env.NET_OVERRIDE ? ',' + process.env.NET_OVERRIDE : ''}`]);

const fromGtp = (n, v) => {
  v = v.toUpperCase(); if (v === 'PASS') return -1;
  const L = 'ABCDEFGHJKLMNOPQRST', x = L.indexOf(v[0]), y = n - parseInt(v.slice(1), 10);
  return y * n + x;
};

/* The model's raw first guess: odds for every point (NaN where illegal) and for passing. */
async function rawPolicy(kg, n) {
  const lines = (await kg.send('kata-raw-nn 0')).split('\n').map(l => l.trim());
  const at = lines.indexOf('policy');
  if (at < 0) throw new Error('no policy from kata-raw-nn');
  const pol = [];
  for (let y = 0; y < n; y++) for (const t of lines[at + 1 + y].split(/\s+/)) pol.push(parseFloat(t));
  const pl = lines.find(l => l.startsWith('policyPass'));
  return { pol, pass: pl ? parseFloat(pl.split(/\s+/)[1]) : 0 };
}

/* Weakening in plain JavaScript, as the app would do it: raise each odd to the power 1/T and draw. */
function draw(s, pol, pass, T) {
  const n = s.n, cand = [];
  for (let i = 0; i < n * n; i++) if (pol[i] > 0 && E.tryPlay(E.geom(n), s.board, i, s.turn, s.ko).ok) cand.push([i, pol[i]]);
  cand.push([-1, pass > 0 ? pass : 0]);
  if (T <= 0) return cand.reduce((a, b) => (b[1] > a[1] ? b : a))[0];
  const w = cand.map(([, p]) => Math.pow(p, 1 / T)), tot = w.reduce((a, b) => a + b, 0);
  let r = Math.random() * tot;
  for (let k = 0; k < cand.length; k++) { r -= w[k]; if (r <= 0) return cand[k][0]; }
  return cand[cand.length - 1][0];
}

(async () => {
  const n = size, s = E.newState(n, hcap), opp = human(), net = small();
  const mine = netCol === 'b' ? 1 : 2;
  const rules = JSON.stringify({ ko: 'SIMPLE', scoring: 'AREA', tax: 'NONE', suicide: false, hasButton: false, whiteHandicapBonus: '0', friendlyPassOk: true });
  for (const kg of [opp, net]) {
    for (const c of [`boardsize ${n}`, 'clear_board', `komi ${s.komi}`, `kata-set-rules ${rules}`]) {
      const r = await kg.send(c); if (!r.startsWith('=')) throw new Error(c + ' -> ' + r);
    }
    for (const p of E.handicapPoints(n, hcap)) await kg.send(`play B ${E.coord(n, p)}`);
  }
  let result = null, moves = 0, ms = 0;
  while (!result && moves < n * n * 2) {
    const col = s.turn, C = col === 1 ? 'B' : 'W';
    let m;
    if (col === mine) {
      const t0 = Date.now();
      if (level[0] === 'p') { const r = await rawPolicy(net, n); m = draw(s, r.pol, r.pass, parseFloat(level.slice(1))); }
      else {
        const a = (await net.send(`genmove ${C}`)).replace(/^=\s*/, '').trim();
        await net.send('undo'); /* played below on both, like every other move */
        m = fromGtp(n, a);
      }
      ms += Date.now() - t0;
    } else {
      const a = (await opp.send(`genmove ${C}`)).replace(/^=\s*/, '').trim();
      if (a.toLowerCase() === 'resign') { result = { winner: mine, how: 'resign' }; break; }
      m = fromGtp(n, a);
      await opp.send('undo');
    }
    if (m < 0) E.pass(s); else if (!E.play(s, m).ok) { result = { error: 'illegal ' + E.coord(n, m) }; break; }
    const v = m < 0 ? 'pass' : E.coord(n, m);
    for (const kg of [opp, net]) { const a = await kg.send(`play ${C} ${v}`); if (!a.startsWith('=')) { result = { error: 'refused ' + a }; break; } }
    moves++;
    if (s.passes >= 2) break;
  }
  if (!result) {
    const fs = (await opp.send('final_score')).replace(/^=\s*/, '').trim();
    result = { winner: fs[0] === 'B' ? 1 : fs[0] === 'W' ? 2 : 0, how: fs };
  }
  opp.kill(); net.kill();
  const myMoves = Math.ceil(moves / 2) || 1;
  console.log(JSON.stringify(Object.assign({ level: 'net-' + level, net: path.basename(NET), rank, gc: netCol, hcap, n, moves,
    msPerMove: Math.round(ms / myMoves), gcWon: result.winner === mine }, result)));
  process.exit(0);
})().catch(e => { console.log(JSON.stringify({ level: 'net-' + level, rank, error: String(e) })); process.exit(1); });
