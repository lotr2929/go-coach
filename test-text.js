/* Go Coach tests for the app's wording in docs/text: the welcome, the tour, the whole pages and the famous-games list.
   Run by test.js (node test.js runs everything). */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const TEXT_DIR = path.join(__dirname, 'docs', 'text', 'en');
const read = (...p) => fs.readFileSync(path.join(TEXT_DIR, ...p), 'utf8');

module.exports = async function (t) {
  const MT = require('./make-text.js'), TX = require('./text.js'), C = require('./coach.js'), HISTORY = require('./history.js');

  await t('docs/text is well formed and text-data.js is up to date', () => {
    const { data, problems } = MT.collect();
    assert.deepStrictEqual(problems, []);
    const built = fs.readFileSync(MT.OUT, 'utf8').replace(/\r\n/g, '\n');
    assert.strictEqual(built, MT.render(data), 'text-data.js is out of date: run node make-text.js');
  });
  await t('the wording reader finds names and text, and reports mistakes', () => {
    const into = {}, problems = [];
    MT.parseArea('demo', 'A note.\n\n## one\nFirst line\nsecond line\n\n## two\n\nPara one.\n\nPara two.\n\n## one\nagain\n## Bad Name\nx\n## empty\n', into, problems);
    assert.deepStrictEqual(into, { 'demo.one': 'First line\nsecond line', 'demo.two': 'Para one.\n\nPara two.' });
    assert.strictEqual(problems.length, 3, problems.join(' | '));
  });
  await t('T fills in {names} and marks a missing name', () => {
    assert.strictEqual(TX.T('welcome.beta-word'), 'beta');
    const warn = console.warn; console.warn = () => {}; /* the app warns about a missing name; not needed here */
    try { assert.strictEqual(TX.T('no.such-name'), '[no.such-name]'); } finally { console.warn = warn; }
    assert.strictEqual(TX.page('history'), 'docs/text/en/pages/history.md');
  });
  await t('every name the code asks for is in docs/text', () => {
    const missing = [];
    /* every whole name in quotes, such as 'coach.hint', whose first part is one of the files in docs/text/en; text.js itself only explains T */
    const areas = fs.readdirSync(TEXT_DIR).filter(f => /\.md$/.test(f)).map(f => f.replace(/\.md$/, ''));
    const nameRe = new RegExp(`'((?:${areas.join('|')})\\.[a-z0-9.-]*[a-z0-9])'`, 'g');
    for (const f of fs.readdirSync(__dirname).filter(f => /\.js$/.test(f) && !/^test/.test(f) && f !== 'text.js' && f !== 'text-data.js')) {
      const src = fs.readFileSync(path.join(__dirname, f), 'utf8');
      for (const m of src.matchAll(nameRe)) if (!/\.(js|md|json)$/.test(m[1]) && !TX.has(m[1])) missing.push(f + ': ' + m[1]); /* file names are not text names */
      /* A file with a short form, such as const T = (k, v) => TX.T('commentary.' + k, v): every quoted name inside its T(…) calls. */
      const short = src.match(/\.T\('([a-z-]+)\.' \+ k, v\)/);
      /* Skipped: values being compared (=== 'hint'), and full names such as 'commentary.and', which the check above covers. */
      if (short) for (const call of src.matchAll(/\bT\(([^(){]*)/g)) for (const q of call[1].matchAll(/(?<![!=]== ?)'([a-z0-9][a-z0-9.-]*[a-z0-9])'/g)) {
        if (areas.includes(q[1].split('.')[0]) && q[1].includes('.')) continue;
        if (!TX.has(short[1] + '.' + q[1])) missing.push(`${f}: ${short[1]}.${q[1]}`);
      }
    }
    for (const id of require('./coach.js').TERM_IDS) if (!TX.has('terms.' + id)) missing.push('terms.' + id);
    /* names the code builds from parts */
    for (const id of C.LESSON_IDS) if (id !== 'firstmove' && !TX.has('lesson-help.' + id)) missing.push('lesson-help.' + id);
    for (const m of fs.readFileSync(path.join(__dirname, 'tour.js'), 'utf8').matchAll(/, key: '([a-z-]+)'/g))
      for (const part of ['title', 'text']) if (!TX.has(`tour.${m[1]}.${part}`)) missing.push(`tour.${m[1]}.${part}`);
    for (const k of ['part.overview', 'part.puzzles', 'part.play', 'part.coach', 'back', 'next', 'finish', 'details', 'return', 'exit']) if (!TX.has('tour.' + k)) missing.push('tour.' + k); /* the tour's buttons */
    for (const L of require('./lessons.js').list) {
      for (const part of ['title', 'text'].concat(L.type === 'quiz' ? ['options', 'wrong', 'explain'] : [])) if (!TX.has(`lessons.${L.id}.${part}`)) missing.push(`lessons.${L.id}.${part}`);
      if (L.type === 'quiz' && !(L.options.length > L.answer)) missing.push(`lessons.${L.id}.options (the right answer is option ${L.answer + 1})`);
    }
    for (const st of require('./curriculum.js').steps) {
      if (!TX.has(`curriculum.${st.id}.title`)) missing.push(`curriculum.${st.id}.title`);
      st.scenes.forEach((sc, k) => { for (const part of ['text', 'more']) if (!TX.has(`curriculum.${st.id}.${k + 1}.${part}`)) missing.push(`curriculum.${st.id}.${k + 1}.${part}`); });
    }
    for (const p of ['whatisgo', 'history', 'beta', 'membership']) for (const part of ['title', 'opened']) if (!TX.has(`pages.${p}-${part}`)) missing.push(`pages.${p}-${part}`);
    assert.deepStrictEqual(missing, []);
  });
  await t('the page (index.html) takes its words from screen.md, and each data-t element holds text only', () => {
    const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8'), problems = [];
    for (const m of html.matchAll(/data-t(?:-title|-aria|-placeholder)?="([^"]+)"/g)) if (!TX.has(m[1])) problems.push('missing ' + m[1]);
    for (const m of html.matchAll(/<(\w+)[^>]*\sdata-t="([^"]+)"[^>]*>([^<]*)<\/(\w+)>/g)) {
      if (m[1] !== m[4]) problems.push(`${m[2]}: the element holds other elements, which data-t would replace`);
      else if (m[3] !== TX.T(m[2])) problems.push(`${m[2]}: index.html says "${m[3]}" but screen.md says "${TX.T(m[2])}"`);
    }
    assert(html.match(/\sdata-t="/g).length >= 40, 'expected the page\'s buttons to use data-t');
    assert.deepStrictEqual(problems, []);
  });
  await t('"commands", "show me" and "play both sides" are understood, and each example in commands.md is', () => {
    const r = q => C.reply(q, { n: 9 });
    for (const q of ['commands', 'text commands', 'show me the commands', 'What can I type?', 'list of commands', 'What are Go commands?', 'Go commands']) assert.strictEqual(r(q).text, TX.T('commands.list'), q);
    for (const [q, id] of [['what does kifu mean?', 'kifu'], ['What is kifu?', 'kifu'], ['what is joseki', 'joseki'], ['what is a kyu?', 'rank'], ['meaning of tsumego', 'tsumego'], ['define moyo', 'moyo']]) assert.strictEqual(r(q).text, TX.T('terms.' + id), q);
    assert.strictEqual(r('kifu').action, 'kifu'); /* the word alone still opens the famous games */
    for (const q of ['What are the various Go terms?', 'Go terms', 'glossary', 'list of Go terms']) assert.strictEqual(r(q).text, TX.T('terms.list'), q);
    for (const w of TX.T('terms.list').match(/"[^"]+"/g).map(x => x.slice(1, -1)).filter(w => !/^(what|go terms|commands)\b/i.test(w))) {
      assert.notStrictEqual(r('what is ' + w + '?').text, TX.T('coach.fallback'), 'terms.md lists "' + w + '" but the coach cannot explain it');
    }
    assert.strictEqual(r('help').text, C.INTRO);
    assert.strictEqual(r('show me').action, 'showme');
    for (const q of ['play both sides', 'let me choose White\'s moves', 'both sides']) assert.deepStrictEqual([r(q).action, r(q).arg], ['both', true], q);
    for (const q of ['computer plays', 'let the computer play']) assert.deepStrictEqual([r(q).action, r(q).arg], ['both', false], q);
    for (const q of ['hint', 'analyse', 'what about D4?', 'play D4', 'am I in danger?', 'explain the position', 'review', 'undo', 'pass', 'resign', 'new game', 'explore D4', 'teach me', 'lessons', 'lesson 3', 'what is ko?', 'rules', 'first move', 'checklist', 'famous games', 'history of Go', 'show liberties', 'hide liberties', 'show coordinates', 'hide coordinates', 'turn on sound', 'turn off sound']) {
      assert.notStrictEqual(r(q).text, TX.T('coach.fallback'), 'commands.md suggests "' + q + '" but the coach does not understand it');
    }
  });
  await t('the welcome: mode numbers, words and help pick the right request', () => {
    const W = require('./welcome.js');
    /* The modes are numbered in the welcome in the order of W.MODES; typing the number says how to open one. */
    assert.deepStrictEqual(['1', '2', '3', '4'].map(W.match), ['open-play', 'open-coach', 'open-puzzles', null]);
    assert(/1\. \*\*Play\*\*.*\n2\. \*\*Coach\*\*.*\n3\. \*\*Puzzles\*\*/.test(C.INTRO_TOP));
    for (const id of W.MODES) assert(TX.has('faq.' + id), id);
    assert.strictEqual(W.match('Teach me'), 'teach');
    assert.strictEqual(W.match('Welcome'), 'help');
    for (const q of ['Membership', 'How much is membership?', 'how much does it cost?', 'annual membership']) assert.strictEqual(W.match(q), 'membership', q);
    for (const k of ['beta', 'membership']) assert(TX.T('welcome.' + k).includes(TX.T('welcome.' + k + '-word')), 'the link word is missing from welcome.' + k);
    assert.strictEqual(W.match('What is Go?'), 'whatisgo');
    assert.strictEqual(W.match('Why play Go?'), 'whatisgo');
    assert.strictEqual(W.match('How do I use the app?'), 'tour');
    assert.strictEqual(W.match('Help'), 'help');
    assert.strictEqual(W.match('coach me'), 'coach');
    assert.strictEqual(W.match('what is ko?'), null);
    assert.strictEqual(W.match('D4'), null);
    /* chatlog.js freshen() knows an older saved welcome by these opening words. */
    assert.strictEqual(C.INTRO, [C.INTRO_BETA, C.INTRO_TOP, C.INTRO_END, C.INTRO_MEMBERSHIP, C.INTRO_START].join('\n\n'));
    assert(/(^|\n)Hello, I am your Go coach\. I am not an AI model[.:] /.test(C.INTRO));
    assert(/^Hello, I am your Go coach\./.test(C.INTRO_TOP));
  });
  await t('whatisgo.md reads as a page with no mistakes', () => {
    const page = HISTORY.parse(read('pages', 'whatisgo.md'));
    assert.strictEqual(page.title, 'Why Play Go?');
    /* It opens with its introduction, perhaps after a quotation. */
    assert(page.blocks.length > 10 && page.blocks.find(b => b.t !== 'quote').t === 'lead');
    assert.deepStrictEqual(HISTORY.problems(page), []);
  });
  await t('pages show **bold**, _italics_ and > quotations, and no stars or underscores are left over', () => {
    const I = HISTORY.inline;
    assert.deepStrictEqual(I('a **b** _c_ *d* [2]'), [{ t: 'text', text: 'a ' }, { t: 'b', parts: [{ t: 'text', text: 'b' }] }, { t: 'text', text: ' ' }, { t: 'i', parts: [{ t: 'text', text: 'c' }] }, { t: 'text', text: ' ' }, { t: 'i', parts: [{ t: 'text', text: 'd' }] }, { t: 'text', text: ' ' }, { t: 'cite', n: 2, text: '[2]' }]);
    assert.deepStrictEqual(I('Go_(game) and 2 * 3 * 4'), [{ t: 'text', text: 'Go_(game) and 2 * 3 * 4' }], 'underscores and stars inside words or between spaces stay as they are');
    assert.deepStrictEqual(I('**bold with _it_ [1]**')[0].parts.map(p => p.t), ['text', 'i', 'text', 'cite']);
    const quote = HISTORY.parse('# T\n\nIntro.\n\n## S\n\n> Line one\n> line **two**.\n\nAfter.');
    assert.deepStrictEqual(quote.blocks.map(b => b.t), ['lead', 'h', 'quote', 'p']);
    assert.strictEqual(quote.blocks[2].text, 'Line one line **two**.');
    const flat = ps => ps.map(p => (p.parts ? flat(p.parts) : p.text)).join('');
    for (const file of ['whatisgo.md', 'history.md']) {
      for (const b of HISTORY.parse(read('pages', file)).blocks) for (const text of b.items && b.t === 'ul' ? b.items : b.text ? [b.text] : []) {
        const shown = flat(I(text));
        assert(!/\*\*|(^|\s)[_*]\S/.test(shown), `${file}: a star or underscore would show in "${shown.slice(0, 60)}"`);
      }
    }
  });
  await t('history.md is read into a page whose sources all check out', () => {
    const page = HISTORY.parse(read('pages', 'history.md'));
    assert.strictEqual(page.title, 'A history of Go');
    assert(page.blocks.some(b => b.t === 'lead') && page.blocks.filter(b => b.t === 'h').length >= 6 && page.blocks.some(b => b.t === 'refs'));
    assert(page.refs.length >= 11);
    assert.deepStrictEqual(HISTORY.problems(page), [], 'fix history.md: ' + HISTORY.problems(page).join(' '));
  });
  await t('the Kifu shortlist is well formed', () => {
    const MK = require('./make-kifu.js');
    const cats = MK.parsePicks(read('lists', 'kifu-picks.md')), seen = new Set();
    const games = cats.flatMap(c => c.games);
    assert(cats.length >= 5 && games.length >= 90, 'expected about 100 games, found ' + games.length);
    for (const c of cats) {
      assert(c.title && c.blurb, 'every category needs a title and a description: ' + c.title);
      for (const g of c.games) {
        assert(/\.sgf$/.test(g.src) && g.title && g.note, 'incomplete line in kifu-picks.md: ' + g.src);
        assert(!seen.has(g.src), 'listed twice: ' + g.src); seen.add(g.src);
        assert(!/21x21/.test(g.src), 'boards bigger than 19x19 cannot be labelled: ' + g.src);
      }
    }
  });
};
