/* Makes the Scoring puzzles (Boon, 17 Dec 2026) from the games of scoring-games.js, every one checked by KataGo:
   - Pass: the game is over (no move gains half a point over passing). The second step is the opponent's most tempting move
     (the human-style model's favourite at 15 kyu) that needs an answer: ignoring it loses 3 points or more. The right replies
     are the ones within a point of KataGo's best; at most three.
   - Play on: a move still gains 2 points or more over passing, at most two moves are within a point of the best, and the
     player is not hopelessly behind (10% or more to win).
   - Resign: the player is 20 points or more behind with under 1% to win, and the game is not over. The second step: about how
     far behind (four choices 10 points apart), komi included.
   - Count: a finished game with no dead stones (every stone's owner agrees with KataGo, and the area count with komi agrees
     with KataGo's score within a point). Who wins and by how much (four choices).
   Every sentence is written from KataGo's numbers and the board; nothing is invented.
   Usage: [WANT='{"pass":2}'] node tools/katago/make-scoring.js [visits=120] [firstNumber=501] [firstGame=0]   Then: node make-lessons.js
   Writes puzzles/25-20k/p05xx-*.sgf. Building only; never part of the app. */
const fs = require('fs'), path = require('path');
const KG = require('./kgengine.js');
const E = require('../../engine.js');
const ROOT = path.join(__dirname, '..', '..');
const visits = +process.argv[2] || 120;
let num = +process.argv[3] || 501;
const OUT = path.join(ROOT, 'puzzles', '25-20k');
const games = fs.readFileSync(path.join(__dirname, 'results', 'scoring-games.jsonl'), 'utf8').trim().split('\n').map(l => JSON.parse(l));
const WANT = Object.assign({ pass: 6, play: 6, resign: 6, count: 6 }, JSON.parse(process.env.WANT || '{}')); /* e.g. WANT='{"pass":0}' */
const FIRST_GAME = +process.argv[4] || 0; /* to carry on from a later game without repeating positions */
const got = { pass: 0, play: 0, resign: 6 * 0, count: 0 };
const KYU = { pass: 22, play: 22, resign: 21, count: 21 };
const KOMI = 6.5;
const sgfPt = (n, i) => String.fromCharCode(97 + (i % n)) + String.fromCharCode(97 + ((i / n) | 0));
const esc = s => s.replace(/[\]\\]/g, '\\$&');
const name = c => (c === 1 ? 'Black' : 'White');
const pts = x => { const r = Math.round(x); return r === 1 ? '1 point' : r + ' points'; };
const half = x => (Math.round(x * 2) / 2).toFixed(1).replace(/\.0$/, '');
let seed = 11;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };

/* The board after the moves (with captures), and whose turn it is. */
function stateOf(n, moves) {
  const s = E.newState(n, 0);
  for (const m of moves) { if (m === 'pass') { s.turn = 3 - s.turn; continue; } const r = E.play(s, KG.fromGtp(n, m)); if (!r.ok) return null; }
  return s;
}
/* The largest group of colour c that KataGo thinks is dead (owned by the other side), as { at, size } or null. */
function deadGroup(n, board, own, c) {
  const g = E.geom(n), seen = new Uint8Array(n * n);
  let best = null;
  for (let i = 0; i < n * n; i++) {
    if (board[i] !== c || seen[i]) continue;
    const grp = [i]; seen[i] = 1;
    for (let k = 0; k < grp.length; k++) for (const j of g.nb[grp[k]]) if (board[j] === c && !seen[j]) { seen[j] = 1; grp.push(j); }
    const o = grp.reduce((t, j) => t + own[j], 0) / grp.length * (c === 1 ? 1 : -1); /* own is from Black's side */
    if (o < -0.6 && (!best || grp.length > best.size)) best = { at: Math.min(...grp), size: grp.length };
  }
  return best;
}
function write(kind, s, parts) {
  const id = `p0${num}-${kind === 'count' ? 'count-the-game' : kind === 'resign' ? 'resign-or-not' : 'pass-or-play-on'}-${num}`;
  const ab = [], aw = [];
  s.board.forEach((v, i) => { if (v === 1) ab.push(sgfPt(s.n, i)); else if (v === 2) aw.push(sgfPt(s.n, i)); });
  const title = kind === 'count' ? `Count the game (${got[kind]})` : `Pass, resign or play on? (${got.pass + got.play + got.resign})`;
  const head = `(;GM[1]FF[4]CA[UTF-8]SZ[${s.n}]KM[${KOMI}]RU[Chinese]GN[${title}]DI[${KYU[kind]}k]TP[${kind === 'count' ? 'count' : 'end'}]PL[${s.turn === 1 ? 'B' : 'W'}]\n` +
    `AB${ab.map(p => `[${p}]`).join('')}\nAW${aw.map(p => `[${p}]`).join('')}\n`;
  const stones = `AB${ab.map(p => `[${p}]`).join('')}\nAW${aw.map(p => `[${p}]`).join('')}`;
  if (fs.readdirSync(OUT).some(f => fs.readFileSync(path.join(OUT, f), 'utf8').includes(stones))) { got[kind]--; return false; } /* made before */
  const props = Object.entries(parts.props).map(([k, v]) => `${k}${(Array.isArray(v) ? v : [v]).map(x => `[${esc(String(x))}]`).join('')}`).join('\n');
  fs.writeFileSync(path.join(OUT, id + '.sgf'), head + `C[${esc(parts.intro)}]\n` + props + '\n' + (parts.tries || '') + ')\n');
  console.log('wrote', id);
  num++;
  return true;
}

(async () => {
  const kg = KG.start(4);
  const look = (n, moves, extra) => kg.ask(n, moves, Object.assign({ maxVisits: visits, overrideSettings: { humanSLProfile: 'rank_9d' } }, extra));
  /* What passing costs the player to move: KataGo's best move against the score after a pass (both from Black's side). */
  async function judge(n, moves, noPass) {
    const [a, b] = await Promise.all([look(n, moves, { includeOwnership: true }), noPass ? null : look(n, moves.concat('pass'))]);
    const c = moves.length % 2 ? 2 : 1, sg = c === 1 ? 1 : -1;
    const nonPass = a.moveInfos.filter(m => m.move !== 'pass' && m.visits >= 3);
    const best = nonPass[0];
    const passLead = b ? b.rootInfo.scoreLead : NaN, bestLead = best ? best.scoreLead : passLead;
    return { a, b, c, sg, best, nonPass, gain: sg * (bestLead - passLead), lead: sg * a.rootInfo.scoreLead, win: c === 1 ? a.rootInfo.winrate : 1 - a.rootInfo.winrate };
  }
  /* A game that ended with two passes gives its last 16 positions (pass, play on, count); a game cut off at 110 moves is
     lopsided or messy, and gives only resign positions, every 5 moves from move 30. */
  async function doGame(gi, gm) {
    const n = gm.n, ended = gm.moves.slice(-2).join() === 'pass,pass';
    const moves = ended ? gm.moves.slice(0, -1) : gm.moves; /* not after the final pass */
    if (ended && ['pass', 'play', 'count'].every(q => got[q] >= WANT[q])) return; /* only resign positions still wanted */
    const ks = [];
    if (ended) for (let k = Math.max(24, moves.length - 16); k <= moves.length; k++) ks.push(k);
    else for (let k = 30; k <= Math.min(moves.length, 90); k += 5) ks.push(k);
    let lastKind = -99;
    for (const k of ks) {
      if (Object.keys(WANT).every(q => got[q] >= WANT[q])) break;
      const mv = moves.slice(0, k);
      if (k - lastKind < 4) continue; /* not two puzzles from the same moment */
      const s = stateOf(n, mv); if (!s) break;
      if (!ended && got.resign >= WANT.resign) break;
      const J = await judge(n, mv, !ended), me = name(J.c), you = name(3 - J.c), opPassed = mv[mv.length - 1] === 'pass';
      const setting = `${opPassed ? `${you} has just passed. ` : ''}${me} to play. Komi ${KOMI}, area scoring (stones plus surrounded points).`;
      const finished = ended && J.gain < 0.5;
      /* Count: finished, no dead stones, the area count agrees with KataGo. */
      if (finished && opPassed && got.count < WANT.count) {
        const own = J.a.ownership, agree = s.board.every((v, i) => !v || (v === 1 ? own[i] > 0.6 : own[i] < -0.6));
        const sc = E.scoreArea(n, s.board), diff = sc.black - sc.white - KOMI;
        const neutral = n * n - sc.black - sc.white;
        if (agree && !neutral && Math.abs(diff - J.a.rootInfo.scoreLead) < 1.0) {
          got.count++;
          const win = diff > 0 ? 'Black' : 'White', by = Math.abs(diff);
          const say = (w, x) => `${w} by ${half(x)}`;
          const opts = [say(win, by), say(win === 'Black' ? 'White' : 'Black', by), say(sc.black > sc.white ? 'Black' : 'White', Math.abs(sc.black - sc.white)), say(win, by + 2)];
          const uniq = [...new Set(opts)]; while (uniq.length < 4) uniq.push(say(win, by + 2 * uniq.length));
          const order = uniq.map((o, i) => [o, rnd(), i]).sort((p, q) => p[1] - q[1]);
          const right = order.findIndex(o => o[2] === 0);
          const bs = s.board.filter(v => v === 1).length, ws = s.board.filter(v => v === 2).length;
          write('count', s, {
            intro: `The game is over: both players have passed, and there are no dead stones. Count it with area scoring: each player has their stones plus the empty points they surround. White gets ${KOMI} points of komi for moving second.\n\nTask: Who wins, and by how much?`,
            props: { AS: 'count', CH: order.map(o => o[0]), RA: right, CX: `Black has ${sc.black} points (${bs} stones and ${sc.black - bs} empty points). White has ${sc.white} (${ws} stones and ${sc.white - ws} empty points), plus ${KOMI} komi: ${sc.white + KOMI}. ${win} wins by ${half(by)}.` }
          });
          lastKind = k; continue;
        }
      }
      /* Resign. */
      if (!finished && J.lead <= -20 && J.win < 0.01 && got.resign < WANT.resign && k >= 30) {
        const behind = -J.lead, dg = deadGroup(n, s.board, J.a.ownership, J.c);
        const r10 = Math.max(10, Math.round(behind / 10) * 10), first = Math.max(10, r10 - 10 * Math.floor(rnd() * 3));
        const choices = [0, 1, 2, 3].map(q => first + 10 * q), right = choices.indexOf(r10);
        if (right < 0 || Math.abs(behind - r10) > 3) continue; /* the right choice must be clearly the nearest */
        got.resign++;
        const why = dg && dg.size >= 2 ? ` The ${me.toLowerCase()} group at ${E.coord(n, dg.at)} (${dg.size} stones) is dead.` : '';
        write('resign', s, {
          intro: `${k < 50 ? 'In the middle of a game' : 'Late in a game'}. ${setting}\n\nTask: Should ${me} pass, resign or play on?`,
          props: {
            AS: 'resign',
            CR: `Right: ${me} is far behind, with under 1 chance in 100 to win (KataGo). Playing on would only take both players' time. Now say why: about how far behind is ${me}, komi included?`,
            CP: `The game is not over: there are still moves worth points, such as ${J.best ? J.best.move : 'several'}. But ${me} is so far behind that resigning is right. About how far behind is ${me}, komi included?`,
            CO: `Playing on will not change the result: ${me} has under 1 chance in 100 to win (KataGo).${why} Resigning is right. About how far behind is ${me}, komi included?`,
            CH: choices.map(v => `About ${v} points`), RA: right,
            CX: `KataGo counts ${me} about ${pts(behind)} behind, komi included.${why}`
          }
        });
        lastKind = k; continue;
      }
      /* Play on: one clear move, and not hopeless. */
      if (ended && !finished && J.gain >= 2 && J.gain <= 10 && J.win >= 0.1 && got.play < WANT.play && k >= 30) {
        const top = J.sg * J.best.scoreLead, good = J.nonPass.filter(m => top - J.sg * m.scoreLead <= 1.0);
        if (good.length > 2) continue;
        const opp = J.b.moveInfos.find(m => m.move !== 'pass'); /* what the opponent would play after a pass */
        const where = good.map(m => m.move).join(' or ');
        const theirs = opp ? `${you} plays ${opp.move}` : `${you} gains it`;
        const standing = J.lead >= 0 ? `${me} is ahead by about ${pts(J.lead)}` : `${me} is behind by only about ${pts(-J.lead)}, with ${Math.round(J.win * 100)} chances in 100 to win (KataGo)`;
        got.play++;
        write('play', s, {
          intro: `Near the end of a game. ${setting}\n\nTask: Should ${me} pass, resign or play on?`,
          props: {
            AS: 'play',
            CO: `Right: the game is not over. There is still a move worth about ${pts(J.gain)}. Find it.`,
            CP: `If ${me} passes, ${theirs} and gains about ${pts(J.gain)}. ${me} should play ${where} first (marked).`,
            CR: `${standing}, and there is still a move worth about ${pts(J.gain)}: ${where} (marked).`,
            WR: `That gains less. ${where} gains about ${pts(J.gain)} compared with passing: if ${me} passes, ${theirs}.`
          },
          tries: good.map(m => `(;${J.c === 1 ? 'B' : 'W'}[${sgfPt(n, KG.fromGtp(n, m.move))}]C[RIGHT ${m.move} gains about ${pts(J.gain)} compared with passing: if ${me} passes, ${theirs}. Now the game can go on to its end.])`).join('\n')
        });
        lastKind = k; continue;
      }
      /* Pass: finished; the opponent's tempting move must need an answer. */
      if (finished && got.pass < WANT.pass && k >= 36) {
        const after = mv.concat('pass');
        const pol = (await kg.ask(n, after, { maxVisits: 1, includePolicy: true, overrideSettings: { humanSLProfile: 'rank_15k' } })).humanPolicy;
        const cands = pol.slice(0, n * n).map((v, i) => [v, i]).filter(x => x[0] > 0).sort((p, q) => q[0] - p[0]).slice(0, 5);
        let made = false;
        for (const [, z] of cands) {
          const Z = KG.gtp(n, z), withZ = after.concat(Z);
          const [ans, ign] = await Promise.all([look(n, withZ), look(n, withZ.concat('pass'))]);
          const rep = ans.moveInfos.filter(m => m.move !== 'pass' && m.visits >= 3);
          if (!rep.length) continue;
          const bestRep = J.sg * rep[0].scoreLead, threat = bestRep - J.sg * ign.rootInfo.scoreLead;
          const holds = bestRep - J.sg * J.b.rootInfo.scoreLead >= -1; /* the reply keeps the result as it was */
          const good = rep.filter(m => bestRep - J.sg * m.scoreLead <= 1.0);
          if (threat < 3 || !holds || good.length > 3) continue;
          got.pass++; made = true;
          const where = good.map(m => m.move).join(' or ');
          const result = J.lead >= 0 ? `${me} wins by about ${pts(J.lead)}` : `${me} loses by about ${pts(-J.lead)}`;
          write('pass', s, {
            intro: `Near the end of a game. ${setting}\n\nTask: Should ${me} pass, resign or play on?`,
            props: {
              AS: 'pass', OM: sgfPt(n, z),
              CP: `Right: the game is over. KataGo finds no move worth even half a point, so ${me} passes and the count decides: ${result}. But passing does not mean ignoring a threat.`,
              CO: `There is nothing left to gain: KataGo finds no move worth even half a point, so ${me} should pass (${result}). But passing does not mean ignoring a threat.`,
              CR: J.lead >= 0 ? `Resign? ${me} is winning by about ${pts(J.lead)}! The game is over: pass, and the count decides. But passing does not mean ignoring a threat.` : `No need to resign: the game is over, so ${me} passes and the count decides (${result}). But passing does not mean ignoring a threat.`,
              OC: `${you} plays ${Z}. If ${me} does not answer, ${you} gains about ${pts(threat)}. How does ${me} answer?`,
              WR: `That does not stop ${you}'s ${Z}: ${you} would gain about ${pts(threat)}. The answer is ${where} (marked).`
            },
            tries: good.map(m => `(;${J.c === 1 ? 'B' : 'W'}[${sgfPt(n, KG.fromGtp(n, m.move))}]C[RIGHT ${m.move} stops ${Z}: without it ${you} would gain about ${pts(threat)}. Now the game is over again, and both players pass.])`).join('\n')
          });
          break;
        }
        if (made) { lastKind = k; continue; }
      }
    }
    process.stdout.write(`game ${gi + 1}/${games.length}${ended ? '' : ' (unfinished)'}: ${JSON.stringify(got)}\n`);
  }
  let next = FIRST_GAME; /* four games at a time */
  await Promise.all([0, 1, 2, 3].map(async () => { while (next < games.length) { const gi = next++; await doGame(gi, games[gi]); } }));
  kg.stop();
  console.log('Made', JSON.stringify(got));
})();
