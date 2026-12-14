/* Go Coach — the coach's questions and answers (the FAQ the coach draws on, not a page of its own).
   Each entry: id, the answer's name in docs/text/en/faq.md ("## id" short answer, "## id.more" the longer one for "tell me more");
   ask, the words and phrases the coach listens for (they stay in code, like the rest of what the coach recognises).
   A new question: add an entry here and its two answers in faq.md, then run node make-text.js. test.js checks every entry has both.
   Pure text matching: no network, no AI. Exposed as GoFAQ. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./text.js'));
  else root.GoFAQ = factory(root.GoText);
})(typeof self !== 'undefined' ? self : this, function (TX) {
  'use strict';
  const { T } = TX;

  const ENTRIES = [
    /* How the score estimate and the computer's moves are worked out (Boon, 14 Dec 2026). */
    { id: 'monte-carlo', ask: [/\bmonte ?carlo\b/, /\bmcts\b/, /\b(random|quick) (games|play ?outs)\b/, /\bplay ?outs?\b/, /\btree search\b/,
      /\bscore (bar|estimate)\b/, /\bestimated? (the )?score\b/, /\bhow (do|does) (you|the computer|go coach) (estimate|calculate|work out) the score\b/,
      /\bhow (is|does) the score (above the board )?(estimated|calculated|worked out|work)\b/, /\bhow does (the computer|go coach|the coach) (think|work|decide|choose|calculate)\b/] }
  ];
  const MORE_RE = /\b(more|detail|details|detailed|in depth|elaborate|explain|how does it work|how it works)\b/;

  /* t: the message in small letters, punctuation removed (as coach.js prepares it). */
  function find(t) {
    for (const e of ENTRIES) if (e.ask.some(re => re.test(t))) return e.id;
    return null;
  }
  const answer = id => T('faq.' + id);
  const more = id => (ENTRIES.some(e => e.id === id) ? T('faq.' + id + '.more') : null);
  /* The coach's reply for a message, or null: the longer answer when the message asks for more or for detail. */
  function reply(t) {
    const id = find(t);
    return id ? { text: MORE_RE.test(t) ? more(id) : answer(id), topic: id } : null;
  }
  return { reply, more, find, IDS: ENTRIES.map(e => e.id) };
});
