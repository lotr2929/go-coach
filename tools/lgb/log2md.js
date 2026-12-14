/* Live Go Board: turns a day of the board log (boardlog.js, the database's log/<date> documents) into a page Boon can read.
   Usage: node tools/lgb/log2md.js <date> <file.json> [<file2.json> ...] > docs/board-log/<date>.md
   Each file holds { items: [...] } (one document; a busy day has several, in order). Never loaded by the app. */
const fs = require('fs');
const [date, ...files] = process.argv.slice(2);
if (!date || !files.length) { console.error('Usage: node tools/lgb/log2md.js <date> <file.json> ...'); process.exit(1); }
const items = [].concat(...files.map(f => { const j = JSON.parse(fs.readFileSync(f, 'utf8')); return (j.data || j).items || []; }));
const nice = new Date(date + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const out = ['# Board log, ' + nice, '', 'Everything typed on the Live Go Board, the coach\'s replies (quoted), and the buttons and moves in between (in italics). Times are Perth time.', ''];
let doing = null; /* the moves and buttons of one minute go on one line */
const endDoing = () => { if (doing) { out.push('*' + doing.at + ' · ' + doing.text.join(' · ') + '*', ''); doing = null; } };
for (const it of items) {
  if (it.who === 'do') { if (doing && doing.at === it.at) doing.text.push(it.text); else { endDoing(); doing = { at: it.at, text: [it.text] }; } continue; }
  endDoing();
  if (it.who === 'you') out.push('**' + it.at + ' You:** ' + it.text.replace(/\n+/g, ' '), '');
  else out.push(...it.text.split('\n').map((l, i) => '> ' + (i ? '' : '**Coach:** ') + l), '');
}
endDoing();
process.stdout.write(out.join('\n'));
