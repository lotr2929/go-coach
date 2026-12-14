/* Go Coach — the library search (Boon, 14 Dec 2026: "route 2"). When the coach has no ready answer, it searches the articles in
   docs/text/en/library.md and gives the paragraph that best fits the question; "tell me more" gives the whole article.
   Pure word matching (BM25, a standard way search engines rank text), with a simple word-ending trim and a list of Go synonyms.
   No network, no AI. Exposed as GoLibrary. The articles need no code: a new "## name" in library.md is searched at once.
   The coach's help about the app itself (docs/text/en/help.md, Boon, 14 Dec 2026: "everything about the app") is searched the
   same way; its pages have the ids 'help.<name>'. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./text.js'), require('./text-data.js'));
  else root.GoLibrary = factory(root.GoText, root.GoTextData);
})(typeof self !== 'undefined' ? self : this, function (TX, DATA) {
  'use strict';
  const { T } = TX;

  /* Words that say nothing about the subject of a question. */
  const STOP = new Set(('a an the and or but if of to in on at by for with from into about as is are was were be been being am do does did ' +
    'have has had i me my mine you your we our us they them their it its this that these those what which who whom whose why how when where ' +
    'can could should would will shall may might must not no yes so than then there here very just also too more most some any all each ' +
    'tell explain describe know want like please go game games play playing played thing things something get got make way ok okay really ' +
    'one two lot lots much many good bad best better today now').split(' '));
  /* Go words and their other names: a question using either finds articles using the other (stems, after trim()). */
  const SYN = [['ladder', 'shicho'], ['net', 'geta'], ['opening', 'fuseki'], ['endgame', 'yose'], ['race', 'semeai'],
    ['influence', 'thickness', 'thick', 'wall'], ['moyo', 'framework'], ['eye', 'eyespace'], ['alive', 'live', 'life', 'living', 'survive'],
    ['dead', 'die', 'death', 'kill'], ['capture', 'take', 'captur'], ['cut', 'cutting', 'separate'], ['connect', 'connection', 'join', 'link'],
    ['score', 'scoring', 'count', 'counting', 'point'], ['rank', 'kyu', 'dan', 'grade', 'level'], ['clock', 'time', 'byoyomi', 'overtime'],
    ['computer', 'alphago', 'katago', 'program', 'ai'], ['history', 'origin', 'invent', 'ancient', 'old', 'began', 'begin', 'originate'], ['proverb', 'saying'],
    ['player', 'professional', 'pro', 'master'], ['learn', 'improve', 'study', 'practise', 'practice', 'beginner'],
    ['corner', 'star', 'hoshi', 'san'], ['tenuki', 'elsewhere', 'ignore'], ['joseki', 'sequence'], ['handicap', 'komi'], ['shape', 'triangle', 'ponnuki']];

  const trim = w => w.length > 4 && w.endsWith('ies') ? w.slice(0, -3) + 'y' : w.length > 5 && w.endsWith('ing') ? w.slice(0, -3)
    : w.length > 4 && w.endsWith('ed') ? w.slice(0, -2) : w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w;
  const words = text => String(text).toLowerCase().replace(/\*\*|_/g, '').replace(/[^a-z0-9']+/g, ' ').split(' ')
    .map(w => w.replace(/'s?$/, '')).filter(w => w && !STOP.has(w)).map(trim).filter(w => !STOP.has(w)); /* "likes" is "like" */
  const synOf = {};
  for (const group of SYN) { const g = group.map(trim); for (const w of g) synOf[w] = g; }

  /* The articles: { id, title, paras: [text], all } and one search entry per paragraph (the title's words count too). */
  const en = (DATA && DATA.en) || {};
  const articles = Object.keys(en).filter(k => /^(library|help)\.[^.]+$/.test(k)).map(k => {
    const lines = T(k).split('\n'), title = lines[0].replace(/\*\*/g, '').trim();
    const paras = lines.slice(1).join('\n').split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
    const help = k.startsWith('help.');
    return { id: help ? k : k.slice(8), title, paras, help };
  });
  const docs = [];
  for (const a of articles) a.paras.forEach((p, i) => docs.push({ a, i, toks: words(a.title + ' ' + a.title + ' ' + p) }));
  const df = {};
  for (const d of docs) for (const w of new Set(d.toks)) df[w] = (df[w] || 0) + 1;
  const avg = docs.reduce((n, d) => n + d.toks.length, 0) / (docs.length || 1);
  const idf = w => Math.log(1 + (docs.length - (df[w] || 0) + 0.5) / ((df[w] || 0) + 0.5));
  const MIN = 3.2; /* below this, nothing fits well enough: the coach says it does not know rather than guess */

  /* The best paragraph for a message, or null. Each word of the question counts once, by its own form or an other name. */
  function search(text, min, noHelp, onlyHelp) {
    const q = [...new Set(words(text))];
    if (!q.length) return null;
    let best = null;
    for (const d of docs) {
      if ((noHelp && d.a.help) || (onlyHelp && !d.a.help)) continue;
      const tf = {};
      for (const w of d.toks) tf[w] = (tf[w] || 0) + 1;
      let score = 0;
      for (const w of q) {
        const forms = synOf[w] || [w];
        let s = 0;
        for (const f of forms) if (tf[f]) s = Math.max(s, idf(f) * (tf[f] * 2.2) / (tf[f] + 1.2 * (0.25 + 0.75 * d.toks.length / avg)) * (f === w ? 1 : 0.8));
        score += s;
      }
      if (!best || score > best.score) best = { d, score };
    }
    if (!best || best.score < (min || MIN)) return null;
    /* A question naming just the article's subject ("what is Puzzle mode?") gets its first paragraph, the introduction. */
    const title = new Set(words(best.d.a.title));
    const d = q.every(w => (synOf[w] || [w]).some(f => title.has(f))) ? docs.find(x => x.a === best.d.a && x.i === 0) : best.d;
    return Object.assign({ score: best.score }, d);
  }
  const show = d => '**' + d.a.title + '**\n' + d.a.paras[d.i] + '\n\n' + T(d.a.help ? 'coach.help-more' : 'coach.library-more');
  const whole = a => '**' + a.title + '**\n' + a.paras.join('\n\n');

  /* The coach's reply for a message, or null (with strong, only a very good match; with noHelp, the Go articles only;
     with onlyHelp, the help pages only).
     The topic 'library.<id>' lets "tell me more" give the whole article. */
  const STRONG = 8; /* a match this good is more specific than the coach's short Go-term answers, so it comes first */
  const HELP_STRONG = 6; /* a question about the app ("how do I start a puzzle?") needs less: the Go terms do not answer it */
  function reply(text, strong, noHelp, onlyHelp) {
    const d = search(text, strong ? STRONG : MIN, noHelp, onlyHelp) || (strong && !noHelp ? search(text, HELP_STRONG, false, true) : null);
    return d ? { text: show(d), topic: 'library.' + d.a.id } : null;
  }
  /* "tell me more": the whole article for a library topic, or for a word (such as a Go term the coach has just explained: a Go article). */
  function more(topic) {
    const m = /^library\.(.+)$/.exec(topic || '');
    if (m) { const a = articles.find(x => x.id === m[1]); return a ? { text: whole(a), topic } : null; }
    const d = topic && search(topic, 0, true);
    return d ? { text: whole(d.a), topic: 'library.' + d.a.id } : null;
  }
  return { reply, more, search: t => { const d = search(t); return d && { id: d.a.id, para: d.i, score: d.score }; }, IDS: articles.filter(a => !a.help).map(a => a.id),
    HELP: articles.filter(a => a.help).map(a => a.id.slice(5)) };
});
