/* Builds the Live Go Board: a copy of Go Coach, published as Boon's private claude.ai page, with Claude as the coach
   (Boon, 28 Nov 2026; see docs/overview.md). Never loaded by the app. Usage: node tools/lgb/build.js <output folder>
   It copies the app's scripts, style, logo, famous games, lessons, puzzles, pages and KataGo's files (katago/), makes the page from index.html
   (without its <head>, which claude.ai provides) and adds the board-only files: tools/lgb/lgb.js, the bridge to Claude,
   refresh.js (the ↻ button), claude-chat.js (the full-screen chat with Claude, shared with Boon's other artifacts), boardlog.js (the board log) and boardkeep.js (keeps the board's history between visits). A trial being tried goes in tools/lgb too, and is added to TRIALS
   below until it is built into Go Coach (the Basic course and the other trials of 13-14 Dec 2026 were built in on 14 Dec).
   Claude then publishes
   the folder with the Artifact tool (SGF files as text/plain; at most 255 files per publish, so in two parts). */
'use strict';
const fs = require('fs'), path = require('path');
const out = process.argv[2];
if (!out) { console.error('Usage: node tools/lgb/build.js <output folder>'); process.exit(1); }
const root = path.join(__dirname, '..', '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+\.js)"><\/script>/g)].map(m => m[1]);
const copy = rel => { const to = path.join(out, rel); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(path.join(root, rel), to); };
const walk = dir => fs.readdirSync(path.join(root, dir), { withFileTypes: true })
  .flatMap(e => e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);
fs.rmSync(out, { recursive: true, force: true });
const sheets = [...html.matchAll(/<link rel="stylesheet" href="([^"]+\.css)">/g)].map(m => m[1]);
[...scripts, ...sheets, 'logo-mark.svg'].forEach(copy);
['kifu', 'lessons', 'puzzles', 'docs/text/en/pages', 'katago'].forEach(d => walk(d).filter(f => !f.endsWith('README.md')).forEach(copy));
const BOARD = ['lgb.js', 'refresh.js', 'boarddrive.js', 'boardlog.js', 'boardkeep.js', 'boardstatus.js', 'claude-chat.js'], TRIALS = []; /* TRIALS: files being tried, loaded after the app */
[...BOARD, ...TRIALS].forEach(f => fs.copyFileSync(path.join(__dirname, f), path.join(out, f)));
/* "Board updated <date, time>" (Boon's time, Perth) under the title, so Boon can see after ↻ that he has the latest board
   (Boon, 14 Dec 2026: the claude.ai title is cut short on a phone). update.js, which fills this on the website, does nothing here. */
const when = new Intl.DateTimeFormat('en-AU', { timeZone: 'Australia/Perth', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date());
const STAMP = '<div id="verStamp" class="verStamp"></div>';
if (!html.includes(STAMP)) { console.error('index.html has no empty verStamp to fill'); process.exit(1); }
const body = html.slice(html.indexOf('<body>') + 6, html.indexOf('</body>')).trimEnd().replace(STAMP, STAMP.replace('></div>', '>Board updated ' + when + '</div>'));
/* The chat button sits just above the coach's message box, clear of the board and the coach's text (Boon, 21 Dec 2026). */
const CHAT = "<script>window.claudeChat = { bottom: 'calc(env(safe-area-inset-bottom) + 66px)', right: '8px' };</script>\n";
fs.writeFileSync(path.join(out, 'index.html'),
  '<title>Live Go Board</title>\n' + sheets.map(f => `<link rel="stylesheet" href="${f}">\n`).join('') + body + '\n' + [...BOARD, ...TRIALS].map(f => (f === 'claude-chat.js' ? CHAT : '') + `<script src="${f}"></script>\n`).join(''));
console.log('Built', walk(path.relative(root, out) || '.').length, 'files in', out);
