/* Go Coach tests for game records (SGF) and the famous games (Kifu). Run by test.js. */
const assert = require('assert');

module.exports = async function (t) {
  const E = require('./engine.js');
  const C = require('./coach.js');
  const CM = require('./commentary.js');
  const EXPLORE = require('./explore.js');
  const SGF = require('./sgf.js');
  const KIFU = require('./kifu.js');
  await t('SGF records are read, written and replayed', () => {
    const SAMPLE = '(;GM[1]FF[4]SZ[9]KM[5.5]HA[2]AB[cc][gg]PB[Black Name]PW[White\\]Name]DT[2001-02-03]RE[W+R]C[a comment]\n;W[ee];B[ed](;W[de];B[tt])(;W[fd];B[ff]))';
    const g = SGF.parse(SAMPLE);
    assert.strictEqual(g.n, 9); assert.strictEqual(g.komi, 5.5); assert.strictEqual(g.handicap, 2);
    assert.deepStrictEqual(g.setupB, [2 * 9 + 2, 6 * 9 + 6]);
    assert.strictEqual(g.info.PW, 'White]Name'); assert.strictEqual(g.info.RE, 'W+R'); assert(!('C' in g.info));
    assert.deepStrictEqual(g.moves, [{ c: 2, i: 40 }, { c: 1, i: 31 }, { c: 2, i: 39 }, { c: 1, i: -1 }], 'only the first branch is kept, and tt is a pass');
    const h = SGF.parse(SGF.toSGF(g));
    assert.deepStrictEqual(h.moves, g.moves); assert.deepStrictEqual(h.setupB, g.setupB); assert.strictEqual(h.info.PW, g.info.PW);
    assert.strictEqual(h.komi, 5.5); assert.strictEqual(h.handicap, 2);
    const r = SGF.replay(E, g);
    assert(r.ok && r.applied === 4 && r.s.board[40] === 2 && r.s.board[2 * 9 + 2] === 1 && r.s.passes === 1);
    assert.strictEqual(SGF.replay(E, g, 2).applied, 2);
    const cap = SGF.replay(E, SGF.parse('(;SZ[5];B[bc];W[cc];B[dc];W[aa];B[cb];W[ab];B[cd])'));
    assert(cap.ok && cap.s.caps[1] === 1 && cap.s.board[12] === 0, 'a capture is replayed');
    const bad = SGF.replay(E, SGF.parse('(;SZ[5];B[cc];W[cc];B[aa])'));
    assert(!bad.ok && bad.applied === 1, 'a move on an occupied point stops the replay');
    assert.strictEqual(SGF.parse('hello'), null); assert.strictEqual(SGF.parse('(;SZ[40])'), null);
    assert.strictEqual(SGF.parse('(;B[dd])').n, 19);
  });
  await t('Kifu results are put in plain words, and the list page is built from the index', () => {
    const R = KIFU.resultText;
    assert.strictEqual(R('B+R'), 'Black wins by resignation'); assert.strictEqual(R('W+0.5'), 'White wins by 0.5');
    assert.strictEqual(R('Jigo'), 'Draw (jigo)'); assert.strictEqual(R('Void'), 'No result'); assert.strictEqual(R('B+T'), 'Black wins on time');
    assert.strictEqual(R('W+ (but Black does not lose)'), 'White wins (but Black does not lose)'); assert.strictEqual(R('B+1 5/6'), 'Black wins by 1 5/6');
    assert.strictEqual(R(''), 'No result recorded'); assert.strictEqual(R('W+Resign'), 'White wins by resignation');
    const index = { categories: [{ title: 'Cat A', blurb: 'Blurb', games: [
      { id: 'k001', title: 'T1', note: 'N1', black: 'A', white: 'B', date: '1846', result: 'B+2', moves: 325, size: 19, handicap: 0 },
      { id: 'k002', title: 'T2', note: 'N2', black: 'C', white: 'D', date: '2000', result: 'W+R', moves: 54, size: 9, handicap: 2 }] }] };
    const page = KIFU.listPage(index);
    assert.deepStrictEqual(page.blocks.map(b => b.t), ['lead', 'toc', 'h', 'p', 'cards', 'h', 'p', 'refs']);
    assert(/2 famous games/.test(page.blocks[0].text) && page.blocks[1].items[0].id === 'cat1' && page.blocks[2].id === 'cat1');
    assert.strictEqual(page.blocks[4].items[1].meta, 'C (Black) against D (White) · 2000 · White wins by resignation · 54 moves · 2 handicap stones · 9×9 board');
    assert(page.blocks[4].items[0].meta.startsWith('A (Black) against B (White) · 1846 · Black wins by 2 · 325 moves'));
    assert(/^https:\/\//.test(page.blocks[7].items[0].url) && /\[1\]/.test(page.blocks[0].text));
  });
  await t('a Kifu game can be stepped through, explained, analysed and varied', async () => {
    const msgs = []; let left = 0, listed = 0;
    const k = KIFU.create({ E, SGF, CM, C, EXPLORE, say: m => msgs.push(m), render() {}, ms: 40, analysisMs: () => 120, leave: () => { left++; }, openList: () => { listed++; } });
    const last = () => msgs[msgs.length - 1];
    k.load({ title: 'A short game', note: 'A test.' }, SGF.parse('(;SZ[9]KM[6.5]PB[Ann]PW[Bo]DT[2020-01-02]RE[W+R];B[ee];W[ce];B[ec];W[cc];B[cg];W[gc])'));
    assert(k.on && k.pos === 0 && k.limit === 6 && /Ann \(Black\) against Bo \(White\)/.test(msgs[0]) && /A test\./.test(msgs[0]));
    await k.next(); assert.strictEqual(k.pos, 1); assert.strictEqual(k.state().board[40], 1);
    k.goto(4); assert.strictEqual(k.pos, 4); k.goto(2); assert.strictEqual(k.pos, 2); k.goto(99); assert.strictEqual(k.pos, 6);
    await k.next(); assert(/last move of the game/.test(last()) && /White wins by resignation/.test(last()));
    k.goto(3); assert(/move 3 of 6/.test(k.status()) && k.canBack() && k.canNext());
    k.explain(false); assert(/Move 3: Black plays/.test(last()));
    k.explain(true); await new Promise(r => setTimeout(r, 0)); assert(/More about/.test(last())); /* the longer answer waits for KataGo's reply (deepDiveK) */
    await k.analyse();
    assert(Object.keys(k.K.marks).length >= 1 && /Analysis after move 3/.test(last()) && /In the game: /.test(last()));
    k.goto(2); assert.deepStrictEqual(k.K.marks, {}, 'the lettered points go when the position changes');
    k.tap(30); await k.done();
    assert(k.inVariation && k.state().board[30] === 1 && /trying another move/.test(k.status()));
    await k.next(); await k.done(); assert.strictEqual(k.state().moves.length, 4);
    assert.strictEqual(k.ask('back to game'), true); await k.done(); assert(!k.inVariation && k.pos === 2);
    assert.strictEqual(k.ask('go to move 4'), true); assert.strictEqual(k.pos, 4);
    assert.strictEqual(k.ask('back 2'), true); assert.strictEqual(k.pos, 2);
    assert.strictEqual(k.ask('what if I play D4?'), true); await k.done(); assert(k.inVariation);
    assert.strictEqual(k.ask('exit'), true); assert.strictEqual(left, 1);
    assert.strictEqual(k.ask('famous games'), true); assert.strictEqual(listed, 1);
    assert.strictEqual(k.ask('blah blah'), false);
    k.load({ title: 'Partial' }, SGF.parse('(;SZ[5];B[cc];W[cc];B[aa])'));
    k.goto(5); assert.strictEqual(k.pos, 1); assert(/1\+/.test(k.status()) && /refuse/.test(msgs[msgs.length - 1]));
    k.exit(); assert(!k.on);
  });
  await t('make-kifu builds the collection from a shortlist', () => {
    const fs = require('fs'), os = require('os'), path = require('path'), MK = require('./make-kifu.js');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kifu-')), src = path.join(dir, 'src'), out = path.join(dir, 'out');
    fs.mkdirSync(src); fs.mkdirSync(out);
    fs.writeFileSync(path.join(src, 'a.sgf'), '(;SZ[9]KM[6.5]PB[Ann]PW[Bo]DT[2020]RE[B+R]C[x];B[ee];W[ce];B[ec])');
    fs.writeFileSync(path.join(src, 'b.sgf'), '(;SZ[5];B[cc];W[cc])');
    const picks = '## Cat\nBlurb here.\n- a.sgf | First game | Note one.\n- b.sgf | Second game | Note two.\n- missing.sgf | Gone | Note.\n';
    const r = MK.build({ cats: MK.parsePicks(picks), sourceDir: src, outDir: out, E, SGF });
    assert.strictEqual(r.index.categories[0].games.length, 2);
    const e = r.index.categories[0].games[0];
    assert(e.id.startsWith('k001-first-game') && e.black === 'Ann' && e.moves === 3 && e.legal === 3 && e.result === 'B+R' && e.size === 9);
    assert.strictEqual(r.index.categories[0].games[1].legal, 1);
    assert(r.errors.some(x => /missing\.sgf/.test(x)) && r.warnings.some(x => /b\.sgf/.test(x)));
    const text = fs.readFileSync(path.join(out, e.id + '.sgf'), 'utf8');
    assert(!/C\[x\]/.test(text) && SGF.parse(text).moves.length === 3, 'comments are dropped and the game is kept');
  });
  await t('the built Kifu index, when it exists, matches its game files', () => {
    const fs = require('fs'), p = __dirname + '/kifu/index.json';
    if (!fs.existsSync(p)) return;
    const index = JSON.parse(fs.readFileSync(p, 'utf8'));
    for (const c of index.categories) for (const e of c.games) {
      assert(fs.existsSync(__dirname + '/' + e.file), 'missing game file ' + e.file);
      const g = SGF.parse(fs.readFileSync(__dirname + '/' + e.file, 'utf8'));
      assert(g && g.n <= 19 && g.moves.length === e.moves, 'the file and the index disagree for ' + e.id + ': run make-kifu.js again');
      assert(e.legal >= 1 && e.legal <= e.moves && SGF.replay(E, g).applied === e.legal, 'replay differs for ' + e.id + ': run make-kifu.js again');
    }
  });
  await t('kifu phrases open the famous games', () => {
    for (const q of ['kifu', 'show me some famous games', 'I want to study pro games', 'game records']) assert.strictEqual(C.reply(q, { n: 9 }).action, 'kifu', q);
    assert.notStrictEqual(C.reply('start a new game', { n: 9 }).action, 'kifu');
    assert.notStrictEqual(C.reply('play a game', { n: 9 }).action, 'kifu');
  });
};
