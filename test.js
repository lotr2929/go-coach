/* Go Coach tests: prints failures only. Run: node test.js */
const assert = require('assert');
const E = require('./engine.js');
const LS = require('./lessons.js');
const C = require('./coach.js');
const CM = require('./commentary.js');
const WELCOME = require('./welcome.js');
const HISTORY = require('./history.js');
const GUIDE = require('./guide.js');
const SGF = require('./sgf.js');
const EXPLAIN = require('./explain.js');
const SHAPES = require('./shapes.js');
let failed = 0, passed = 0;
async function t(name, fn) {
  try { await fn(); passed++; } catch (e) { failed++; console.log('FAIL ' + name + ': ' + e.message); }
}
(async () => {
  for (const L of LS.list) {
    if (L.type) continue;
    await t('lesson ' + L.id, () => {
      const s = LS.setup(L); let last;
      for (const [x, y] of L.solution) last = LS.handle(L, s, LS.P(L.n, x, y));
      assert.strictEqual(last.status, 'win');
    });
  }
  await t('atari lesson fails when ignored', () => {
    const L = LS.list.find(l => l.id === 'atari'), s = LS.setup(L);
    assert.strictEqual(LS.handle(L, s, LS.P(9, 0, 0)).status, 'fail');
  });
  await t('occupied point refused', () => {
    const s = E.newState(9, 0); E.play(s, 40);
    assert.strictEqual(E.play(s, 40).ok, false);
  });
  await t('save and load a game', () => {
    const s = E.newState(9, 2); E.play(s, 10); E.play(s, 11);
    const u = E.deserialize(E.serialize(s));
    assert.strictEqual(u.moves.length, 2); assert.strictEqual(u.board[10], 2);
    E.undo(u); assert.strictEqual(u.board[11], 0);
  });
  await t('SGF has handicap stones', () => {
    assert(E.toSGF(E.newState(9, 2)).includes('HA[2]'));
  });
  await t('computer plays a legal game to the end', async () => {
    const s = E.newState(9, 0); let c = 0;
    while (s.passes < 2 && c < 250) {
      const r = await E.chooseMove(s, s.turn, { level: 'medium', ms: 40 });
      if (r.move < 0) E.pass(s); else assert(E.play(s, r.move).ok, 'illegal computer move');
      c++;
    }
    assert(s.passes >= 2, 'game did not end');
    const sc = E.scoreArea(9, s.board, await E.estimateDead(s, 60));
    assert(sc.black + sc.white <= 81);
  });
  await t('hard level captures a group in atari', async () => {
    const s = E.newState(9, 0); /* White D5-E5-F5 in atari; Black must capture at G5 or the group escapes */
    for (const i of [38, 30, 31, 32, 48, 49, 50]) s.board[i] = 1;
    for (const i of [39, 40, 41, 20, 60, 24]) s.board[i] = 2;
    /* 1 second, not less: at 0.3 s the search had not always settled (about 1 run in 30 played elsewhere); at 1 s it captured 60 of 60. */
    const r = await E.chooseMove(s, 1, { level: 'hard', ms: 1000 });
    assert.strictEqual(E.coord(9, r.move), 'G5');
  });
  await t('hard level plays a legal game to the end', async () => {
    const s = E.newState(9, 0); let c = 0;
    while (s.passes < 2 && c < 250) {
      const r = await E.chooseMove(s, s.turn, { level: 'hard', ms: 30 });
      if (r.move < 0) E.pass(s); else assert(E.play(s, r.move).ok, 'illegal computer move');
      c++;
    }
    assert(s.passes >= 2, 'game did not end');
  });
  await t('coach explains why a capture beats a move elsewhere', async () => {
    const s = E.newState(9, 0); /* White E5 in atari; Black E4 captures, J1 does nothing */
    for (const m of [31, 40, 39, 0, 41, 8]) E.play(s, m);
    const txt = await EXPLAIN.contrast(E, s, 49, 80, 1, 1, { ms: 200 });
    assert(/E4 finishes about \d+ points better/.test(txt), txt);
    assert(/White’s stone at E5 survives/.test(txt), txt);
    assert(/The weak group is the target: E4 catches it|E4 attacks the weak group|E4 takes the profit/.test(txt), 'the saying should fit the evidence (catching a weak group): ' + txt);
  });
  await t('one Go saying, only when the evidence favours the better move', () => {
    const P = require('./proverbs.js');
    assert.strictEqual(P.pick({ gain: -3, rescue: true }), null);
    assert.strictEqual(P.pick({ gain: 4, rescue: true, kill: true }).key, 'rescue');
    assert(/^Go master: "Go is harmony\." \(attributed to Go Seigen\)\./.test(P.line(P.pick({ gain: 4, attackB: true }, 0.1), 'C3', 'J1')), 'a master’s words are labelled');
    assert(/Sun Tzu/.test(P.line(P.pick({ gain: 4, attackB: true }, 0.9), 'C3', 'J1')), 'otherwise the saying');
    assert(/^Go principle: "Give up the small to take the large\." \(Ten Golden Rules of Go\)\. Both moves have a point, but the area C3 claims/.test(P.line(P.pick({ gain: 5 }, 0.9), 'C3', 'J1')));
  });
  await t('shapes: tiger, empty triangle, ponnuki, eye and cutting point are recognised', () => {
    const at = (s, c, list) => { for (const k of list) s.board[(9 - +k.slice(1)) * 9 + 'ABCDEFGHJ'.indexOf(k[0])] = c; };
    const kinds = s => SHAPES.scan(9, s.board).map(x => x.kind).sort().join(',');
    let s = E.newState(9, 0); at(s, 1, ['C3', 'E3', 'D4']); assert.strictEqual(kinds(s), 'tiger');
    s = E.newState(9, 0); at(s, 1, ['C3', 'D3', 'C4']); assert.strictEqual(kinds(s), 'triangle');
    s = E.newState(9, 0); at(s, 1, ['E4', 'D5', 'F5', 'E6']); assert.strictEqual(kinds(s), 'ponnuki');
    s = E.newState(9, 0); at(s, 1, ['A2', 'B1', 'B2']); assert.strictEqual(kinds(s), 'eye');
    s = E.newState(9, 0); at(s, 1, ['D4', 'E5']); at(s, 2, ['E4']); assert.strictEqual(kinds(s), 'cut');
  });
  await t('shapes: possible next shapes are legal moves for the side to move', () => {
    const s = E.newState(9, 0); for (const m of [40, 20, 41, 60]) E.play(s, m);
    const list = SHAPES.possible(E, s, s.turn);
    assert(list.length > 0 && list.every(x => x.potential && x.color === s.turn && !s.board[x.move] && E.tryPlay(E.geom(9), s.board, x.move, s.turn, s.ko).ok));
  });
  await t('the coach explains shape names when asked', () => {
    assert(/^A ponnuki is/.test(C.reply('what is a ponnuki?', { n: 9 }).text));
    assert(/^A knight’s move/.test(C.reply("what's a knight's move", { n: 9 }).text));
    assert(/^A false eye/.test(C.reply('what is a false eye', { n: 9 }).text));
    assert(/^An eye is/.test(C.reply('what is an eye', { n: 9 }).text));
  });
  await t('lessons: in the tiger’s mouth, a white stone pushed in is in atari', () => {
    const L = LS.list.find(l => l.id === 'tiger'), s = LS.setup(L);
    const [[x, y]] = L.solution;
    assert.strictEqual(LS.handle(L, s, LS.P(9, x, y)).status, 'win');
    s.turn = 2; const mouth = LS.P(9, x, y + 1);
    assert(E.play(s, mouth).ok);
    assert.strictEqual(E.flood(E.geom(9), s.board, mouth).libs.length, 1);
  });
  await t('lessons: in the capturing race both groups have two liberties and Black, moving first, captures', () => {
    const L = LS.list.find(l => l.id === 'race'), s = LS.setup(L), g = E.geom(9);
    assert.strictEqual(E.flood(g, s.board, LS.P(9, 1, 0)).libs.length, 2);
    assert.strictEqual(E.flood(g, s.board, LS.P(9, 2, 0)).libs.length, 2);
    for (const [x, y] of [[3, 0], [0, 1]]) assert(E.play(s, LS.P(9, x, y)).ok);
    assert.strictEqual(E.play(s, LS.P(9, 3, 1)).captured.length, 2);
  });
  await t('analysis ranks moves and the played move is included', async () => {
    const s = E.newState(9, 0); E.play(s, 20); E.play(s, 60);
    const r = await E.analyse(s, 1, { ms: 300, include: [0] });
    assert(r.moves.length >= 2 && r.moves.some(m => m.move === 0) && r.own.length === 81);
    assert.strictEqual(E.stateAt(s, 1).moves.length, 1);
  });
  await t('territory can run for a set time, report progress, and still take a fixed number of games', async () => {
    const s = E.newState(9, 0); E.play(s, 20); E.play(s, 60);
    let ticks = 0;
    const t0 = Date.now();
    const r = await E.territory(s, 0, null, { ms: 700, progress: () => { ticks++; } });
    assert(Date.now() - t0 >= 650, 'it stopped early');
    assert(r.sims >= 10 && r.own.length === 81);
    for (const v of r.own) assert(v >= -1 && v <= 1, 'a score is out of range');
    assert(ticks >= 1, 'no progress was reported');
    const f = await E.territory(s, 30);
    assert.strictEqual(f.sims, 30);
  });
  await t('the coach always plays at the strongest level', async () => {
    assert.strictEqual(E.coachLevel(), 'expert');
    assert.strictEqual(E.LEVELS[E.LEVELS.length - 1], 'expert');
    assert(E.analysisMs('hard', 9) > E.analysisMs('medium', 9) && E.analysisMs('expert', 9) > E.analysisMs('hard', 9));
    assert(E.analysisMs('medium', 19) > E.analysisMs('medium', 9));
    assert.strictEqual(E.analysisMs('medium', 9), 1500);
    const r = await E.suggest(E.newState(9, 0), 1, { level: 'expert', ms: 40 });
    assert(r.move >= 0, 'expert level gives a move');
  });
  await t('coach understands common questions', () => {
    const ask = (q, n) => C.reply(q, { n: n || 9 });
    assert.strictEqual(ask('give me a hint').action, 'hint');
    assert.strictEqual(ask('who is winning?').action, 'analyse');
    assert.strictEqual(ask('review my moves').action, 'review');
    assert.strictEqual(ask('can I play D4?').arg, 48);
    assert.strictEqual(ask('play e5').action, 'play');
    assert.deepStrictEqual(ask('start a 13x13 hard game').arg, { size: 13, level: 'hard' });
    assert.strictEqual(ask('lesson 7').arg.id, 'capture'); /* the Basic course's order: board, aim, opening, firstmove, liberties, atari, capture */
    assert(/one liberty/.test(ask('what is atari').text));
    assert(/outside the scope of my programming/.test(ask('blah blah').text));
    assert.strictEqual(ask('Teach me').action, 'teach');
    assert.strictEqual(ask('teach me the basics of go').action, 'rules');
    assert.strictEqual(ask('I am a beginner').action, 'teach');
    assert.strictEqual(ask('what happens if I play D4?').action, 'explore');
    assert.strictEqual(ask('explore D4').arg, 48);
    assert.strictEqual(ask('teach me about ko').arg.id, 'ko');
    assert.strictEqual(ask('back to the game').action, 'exit');
    assert.strictEqual(ask('help').text, C.INTRO, 'help shows the welcome, which explains how the app works (Boon, 17 Dec 2026)');
    assert(/Why the first move usually goes in a corner/.test(ask('Explain the first move in more detail').text));
    assert(/corner/.test(ask("what's the first move?").text));
    assert(/Atari is a warning/.test(C.reply('tell me more', { n: 9, topic: 'atari' }).text));
    assert.strictEqual(C.reply('what is ko?', { n: 9 }).topic, 'ko');
    assert.strictEqual(ask('lesson 6').arg.id, 'atari'); /* numbered in the Basic course's order, as in the lessons menu */
  });
  await t('coach describes points and weak groups', () => {
    const s = LS.setup(LS.list.find(l => l.id === 'capture'));
    assert(/captures 1 stone/.test(C.describePoint(E, s, LS.P(9, 4, 5), 1)));
    const a = LS.setup(LS.list.find(l => l.id === 'atari'));
    assert(/atari/.test(C.weakReport(E, a, 1)));
  });
  await t('coach answers questions about a lesson', () => {
    const L = LS.list.find(l => l.id === 'eyes'), s = LS.setup(L), shown = LS.marksFor(L, s), marks = {};
    for (const k of Object.keys(shown)) marks[shown[k]] = +k;
    const info = { id: 'eyes', n: s.n, s, marks, task: L.task };
    const why = C.lessonReply(E, 'What happens when White plays at A? Why is it illegal?', info).text;
    assert(/A is illegal for white/.test(why) && /suicide/.test(why) && /liberty left \(B\)/.test(why));
    assert(/two separate empty points/.test(C.lessonReply(E, "I don't understand", info).text));
    assert.strictEqual(C.lessonReply(E, 'hint please', info).action, 'hint');
    assert.strictEqual(C.lessonReply(E, 'what is atari', info), null);
    const plain = { id: 'strategy', n: 9, s, marks: {}, task: '', hasHint: false };
    assert.strictEqual(C.lessonReply(E, 'hint', plain).action, undefined);
    assert(/C3, G3, C7 or G7/.test(C.lessonReply(E, 'Where should I move first?', plain).text));
    assert.strictEqual(C.reply('where should I move first?', { n: 9 }).action, 'hint');
  });
  await t('commentary explains moves in plain language', () => {
    const open = E.newState(9, 0);
    const corner = CM.render(CM.describeMove(E, open, 56, 1), { bullets: 3 });
    assert(/claims the empty lower left corner/.test(corner) && /third line/.test(corner));
    assert(/first line/.test(CM.render(CM.describeMove(E, open, 72, 1), { bullets: 3 })), 'edge warning');
    const cap = LS.setup(LS.list.find(l => l.id === 'capture'));
    assert(/captures 1 stone/.test(CM.describeMove(E, cap, LS.P(9, 4, 5), 1).points[0]));
    const conn = LS.setup(LS.list.find(l => l.id === 'connect'));
    assert(/joins your groups/.test(CM.describeMove(E, conn, LS.P(9, 4, 3), 1).points[0]));
    const cut = LS.setup(LS.list.find(l => l.id === 'cut'));
    assert(/cutting them apart/.test(CM.describeMove(E, cut, LS.P(9, 4, 3), 2).points[0]));
    const sa = E.newState(5, 0); sa.board[LS.P(5, 1, 0)] = 2; sa.board[LS.P(5, 0, 2)] = 2;
    const warn = CM.describeMove(E, sa, LS.P(5, 0, 0), 1);
    assert(warn.urgent && /only one liberty/.test(warn.warning));
    assert(/More about/.test(CM.deepDive(E, open, 56, 1)) && /What may happen next/.test(CM.deepDive(E, open, 56, 1)));
    { const d = CM.describeMove(E, open, 56, 1), said = CM.render(d, { bullets: 2 }), more = CM.deepDive(E, open, 56, 1, 1, 2); /* "why" after the move's note adds, never repeats (Boon, 17 Dec 2026) */
      assert(d.points.slice(0, 2).every(p => said.includes(p) && !more.includes(p)), 'why repeats the reasons already given'); }
    assert(/Stones: you/.test(CM.positionSummary(E, open, 1)));
    assert(/stronger idea/.test(CM.compare(E, open, 72, 56, 1)));
  });
  await t('coach routes position and checklist questions', () => {
    assert.strictEqual(C.reply('explain the position', { n: 9 }).action, 'summary');
    assert.strictEqual(C.reply('what should I be thinking about?', { n: 9 }).action, 'think');
  });
  await t('teach me opens the lessons; basic rules, guided game and the welcome are understood in words', () => {
    const ask = q => C.reply(q, { n: 9 });
    for (const q of ['teach me', 'Can you teach me?', 'please teach me', 'I want to learn Go']) assert.strictEqual(ask(q).action, 'teach', q);
    for (const q of ['basic rules', 'Basic rules of Go', 'take me to the basic rules', 'Could you teach me the basics of Go?', 'learn the rules']) assert.strictEqual(ask(q).action, 'rules', q);
    for (const q of ['guided game', 'play my first game', 'play with your help']) assert.strictEqual(ask(q).action, 'guided', q);
    for (const q of ['set up', 'setup', 'set up the board', 'let me arrange the stones', 'set up a position']) assert.strictEqual(ask(q).action, 'setup', q);
    for (const q of ['help', 'show me the welcome message', 'welcome', 'take me back to the welcome', 'main menu']) assert.strictEqual(WELCOME.match(q), 'help', q);
    assert.strictEqual(ask('teach me').text, '');
    assert.strictEqual(ask('teach me about ko').arg.id, 'ko');
  });
  await t('the history reader understands headings, lists, comments and references', () => {
    const p = HISTORY.parse('<!-- note\n## not a heading -->\n# T\n\nIntro [1].\n\n## A\n\nOne\ntwo.\n\n### B\n\n- x [1]\n- y\n\nAfter.\n\n## References\n\n1. Name | Pub | https://example.org/a\n');
    assert.strictEqual(p.title, 'T');
    assert.deepStrictEqual(p.blocks.map(b => b.t), ['lead', 'h', 'p', 'h3', 'ul', 'p', 'h', 'refs']);
    assert.strictEqual(p.blocks[2].text, 'One two.');
    assert.deepStrictEqual(p.blocks[4].items, ['x [1]', 'y']);
    assert.deepStrictEqual(p.refs, [{ n: 1, title: 'Name', by: 'Pub', url: 'https://example.org/a' }]);
    assert.deepStrictEqual(HISTORY.problems(p), []);
    const bad = HISTORY.parse('# T\n\nText [2].\n\n## References\n\n1. A | B | http://insecure.example\n');
    assert(HISTORY.problems(bad).length >= 3, 'a missing source, an uncited source and a link that is not https must all be reported');
  });
  await t('the guide explains moves in plain words and defines each term once', () => {
    const open = GUIDE.opening({ handicap: 5, human: 1, computerFirst: true });
    assert(/handicap/.test(open) && /Pass/.test(open) && /White moves first/.test(open));
    const cl = LS.list.find(l => l.id === 'capture'), i = LS.P(9, 4, 5), seen = {};
    const s1 = LS.setup(cl), m1 = GUIDE.afterHuman(E, s1, i, E.play(s1, i), seen);
    assert(/captured 1 stone/.test(m1) && /A liberty is an empty point/.test(m1) && /taken off the board/.test(m1) && /column/.test(m1));
    const s2 = LS.setup(cl), m2 = GUIDE.afterHuman(E, s2, i, E.play(s2, i), seen);
    assert(/captured 1 stone/.test(m2) && !/A liberty is an empty point/.test(m2) && !/column/.test(m2), 'terms must be defined only once');
    const a = E.newState(9, 0);
    a.board[LS.P(9, 4, 4)] = 1; a.board[LS.P(9, 4, 3)] = 2; a.board[LS.P(9, 3, 4)] = 2; a.turn = 2;
    const ra = E.play(a, LS.P(9, 5, 4));
    assert(ra.ok);
    const warn = GUIDE.afterComputer(E, a, LS.P(9, 5, 4), ra, 1, {});
    assert(/Warning/.test(warn) && /in atari/.test(warn) && /E4/.test(warn), 'the learner is told how to rescue the stone');
    const b = E.newState(9, 0);
    assert(/very edge/.test(GUIDE.afterHuman(E, b, 4, E.play(b, 4), {})));
    const c = E.newState(9, 5), rc = E.play(c, LS.P(9, 4, 6));
    assert(/Your turn/.test(GUIDE.afterComputer(E, c, LS.P(9, 4, 6), rc, 1, {})) && /Tip:/.test(GUIDE.afterComputer(E, c, LS.P(9, 4, 6), rc, 1, {})));
    assert(/komi \(6\.5 points\)/.test(GUIDE.scoring(6.5)) && /passes/.test(GUIDE.computerPass({})) && /passed/.test(GUIDE.humanPass()));
  });
  await t('every script the page loads parses, and is saved for offline use', () => {
    const fs = require('fs'), vm = require('vm');
    const html = fs.readFileSync(__dirname + '/index.html', 'utf8'), sw = fs.readFileSync(__dirname + '/sw.js', 'utf8');
    const files = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
    assert(files.length > 20, 'the script list in index.html was not found');
    for (const f of files) {
      new vm.Script(fs.readFileSync(__dirname + '/' + f, 'utf8'), { filename: f });
      assert(sw.includes("'" + f + "'"), f + ' is missing from the offline list in sw.js');
    }
  });
  await require('./test-kifu.js')(t); /* game records and the famous games */
  await require('./test-teach.js')(t); /* the teacher, show me and exploring */
  await require('./test-text.js')(t); /* the app's wording in docs/text */
  await require('./test-lessons.js')(t); /* the lesson diagrams do what their words say */
  await require('./test-course.js')(t); /* the Basic course */
  await require('./test-reading.js')(t); /* reading the fight */
  await require('./test-suggestwhy.js')(t); /* the line under each suggestion A to E */
  await require('./test-grade.js')(t); /* the Go Coach grade */
  await require('./test-endgame.js')(t); /* when the computer passes first or resigns */
  await require('./test-reviewgrade.js')(t); /* the review's points and "should I resign?" */
  await require('./test-problems.js')(t); /* lessons from the lessons/ folder */
  await require('./test-faq.js')(t); /* the coach's questions and answers */
  await require('./test-library.js')(t); /* the library search */
  await require('./test-katago.js')(t); /* KataGo's inputs and search */
  console.log(failed ? failed + ' FAILED, ' + passed + ' passed' : 'all ' + passed + ' tests passed');
  process.exit(failed ? 1 : 0);
})();
