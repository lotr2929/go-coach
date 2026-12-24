/* Go Coach — the browser walk-through test (Boon, 16 Dec 2026: "make sure it runs smoothly"). A developer tool, never loaded by
   the app. It serves the app from this folder on a local port, opens it in a headless Chromium and goes through every mode:
   a game, Coach mode, hint, analyse, show me, explore, Set up, the basic rules, a lesson, a famous game, the tour and a new
   game. At each step it checks which buttons and panels show, and at the end that no script error happened anywhere.
   It needs Playwright with its Chromium, which cloud sessions already have. Run: node tools/browsertest/walk.js
   It prints failures only and ends with a count, like node test.js. Nothing goes over the network: requests to other sites
   (usage logging, cloud saves) are blocked, so no player data is touched. */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) {
  console.log('Playwright is not installed here, so the browser walk-through cannot run. (Cloud sessions have it.)');
  process.exit(0);
}

const ROOT = path.join(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.md': 'text/plain', '.sgf': 'text/plain', '.webmanifest': 'application/manifest+json',
  '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.onnx': 'application/octet-stream' };
function serve() {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html';
    const file = path.join(ROOT, rel);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(ok => server.listen(0, '127.0.0.1', () => ok(server)));
}

let failed = 0, passed = 0;
function check(name, ok, detail) {
  if (ok) passed++; else { failed++; console.log('FAIL ' + name + (detail ? ': ' + detail : '')); }
}

(async () => {
  const server = await serve(), base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const errors = [];
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED|net::/.test(m.text())) errors.push(m.text()); });
  await page.goto(base); await page.waitForTimeout(1500);

  const wait = ms => page.waitForTimeout(ms);
  const send = async (text, ms = 1000) => { await page.fill('.chatInput', text); await page.press('.chatInput', 'Enter'); await wait(ms); };
  const tap = async (x, y) => { const b = await page.locator('#playBoard').boundingBox(); await page.mouse.click(b.x + b.width * x, b.y + b.height * y); await wait(2500); };
  /* What shows now: the mode that has the board, the mode button's word, and which game buttons and tabs are visible. */
  const state = () => page.evaluate(() => {
    const on = id => { const e = document.getElementById(id); return !!e && !e.hidden && e.offsetParent !== null; };
    return { mode: window.GC.boardMode(), word: document.getElementById('btnMode').textContent, terr: on('btnTerr'), shapes: on('btnShapes'),
      score: on('posInfo'), hint: on('btnHint'), analyse: on('btnAnalyse'), controls: !document.getElementById('controls').hidden };
  });
  /* expect: the parts of state() that must match. */
  async function step(name, expect) {
    const s = await state(), wrong = Object.keys(expect).filter(k => s[k] !== expect[k]);
    check(name, !wrong.length, wrong.map(k => `${k} is ${s[k]}, expected ${expect[k]}`).join('; '));
  }
  const PLAY = { mode: null, word: 'Play mode', terr: false, shapes: false, score: false, hint: false, analyse: false, controls: true };
  const COACH = { mode: null, word: 'Coach mode', terr: true, shapes: true, score: true, hint: true, analyse: true, controls: true };
  const TAKEN = { terr: false, shapes: false, score: false, hint: false, analyse: false, controls: false };

  /* Your own game, in Play mode and in Coach mode */
  await step('the app opens in Play mode', PLAY);
  const welcomes = () => page.evaluate(() => document.querySelector('.chatLog').innerText.split('\n').filter(x => x.trim() === 'Welcome').length);
  check('the welcome is headed "Welcome" once', await welcomes() === 1, `found ${await welcomes()}`);
  /* Its first line opens the chat full screen, from the top of the Welcome, and then goes back to the board. */
  const top = () => page.evaluate(() => { const r = document.querySelector('.mrow.open').getBoundingClientRect().top - document.querySelector('.chatLog').getBoundingClientRect().top; return document.body.classList.contains('chatBig') + ' ' + (r > -2 && (r < 60 || document.querySelector('.chatLog').scrollHeight - document.querySelector('.chatLog').scrollTop - document.querySelector('.chatLog').clientHeight < 2)); });
  await page.click('.mrow .sizeLine.expand'); await wait(400); check('the welcome opens full screen from its start', await top() === 'true true', await top());
  await page.click('.mrow .sizeLine.shrink'); await wait(400); check('and goes back to the board', await top() === 'false true', await top());
  await tap(0.5, 0.5); await step('a move in Play mode', PLAY);
  await page.click('#btnMode'); await wait(800); await step('Coach mode shows the coach\'s buttons', COACH);
  await tap(0.3, 0.3); await step('a move in Coach mode', COACH);
  await send('hint', 3000); await step('hint', COACH);
  await send('analyse', 3000); await step('analyse', COACH);
  await send('show me', 3000); await step('show me', COACH);
  await send('back to game'); await step('back from show me', COACH);

  /* Modes that take over the board */
  await send('explore D4', 2000); await step('explore D4', Object.assign({ mode: 'exploring' }, TAKEN));
  await send('back to game'); await step('back from exploring', COACH);
  await send('set up the board'); await step('Set up', { mode: 'setup', score: false, controls: true });
  await page.click('#btnSCancel'); await wait(500); await step('Set up cancelled', COACH);
  await send('basic rules', 1500); await step('basic rules', Object.assign({ mode: 'teaching' }, TAKEN));
  await send('back to game'); await step('back from the basic rules', COACH);
  await send('lesson 3', 2500); await step('a lesson', { mode: 'lesson', hint: false, analyse: false, controls: false });
  await send('back to game'); await step('back from the lesson', COACH);

  /* A famous game: it opens, refuses Set up, and closes */
  await send('famous games', 1500);
  await page.evaluate(() => { const c = document.querySelector('button.card'); if (c) c.click(); }); await wait(2500);
  await step('a famous game opens', { mode: 'kifu', controls: false });
  await send('set up the board'); await step('Set up is refused in a famous game', { mode: 'kifu' });
  await send('exit', 1000); await step('leaving the famous game', { mode: null, controls: true });

  /* The tour: the Coach tour switches to Coach mode and back */
  await page.click('#btnMode'); await wait(500); await step('back to Play mode', PLAY);
  await send('tour', 500);
  check('"tour" offers the whole tour or one part', await page.locator('.tourChoices button').count() === 4);
  await page.keyboard.press('Escape'); await wait(300);
  await send('coach tour', 500); await step('the Coach tour switches to Coach mode', { word: 'Coach mode' });
  await page.keyboard.press('Escape'); await wait(300); await step('closing the Coach tour returns to Play mode', PLAY);

  /* The engine's analysis (engineanalysis.js) runs in the page */
  const eng = await page.evaluate(async () => {
    const E = window.GoEngine, s = E.newState(9, 0);
    for (const i of [40, 30, 50, 31]) E.play(s, i);
    const a = await E.analyse(s, s.turn, { ms: 300 }), t = await E.territory(s, 30), d = await E.estimateDead(s, 30);
    return a.moves.length > 0 && t.own.length === 81 && d instanceof Set && E.stateAt(s, 2).moves.length === 2;
  });
  check('analysis, territory and dead stones run in the page', eng);

  /* KataGo (katago.js) loads in its worker and chooses a computer move */
  const kata = await page.evaluate(async () => {
    for (let k = 0; k < 60 && window.GoKata.status() === 'loading'; k++) await new Promise(r => setTimeout(r, 500));
    if (window.GoKata.status() !== 'ready') return 'KataGo is ' + window.GoKata.status();
    const E = window.GoEngine, s = E.newState(9, 0);
    E.play(s, 40);
    const r = await window.GoKata.think(s, 8), c = await window.GoKata.choose(E, s, s.turn, { rank: 15 });
    return r && r.moves.length > 1 && c && c.move >= 0 && !s.board[c.move] ? '' : 'no move came back';
  });
  check('KataGo loads and chooses a move', !kata, kata);

  /* The New game box */
  await send('new game', 1500);
  check('"new game" opens the New game box', await page.evaluate(() => document.getElementById('newDlg').open));

  check('no script errors', !errors.length, errors.slice(0, 5).join(' | '));
  await browser.close(); server.close();
  console.log(failed ? failed + ' FAILED, ' + passed + ' passed' : 'all ' + passed + ' browser checks passed');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.log('FAIL the walk-through stopped: ' + String(e.message).split('\n')[0]); process.exit(1); });
