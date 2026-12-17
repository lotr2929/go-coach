/* Go Coach - the puzzle topics (Boon, 17 Dec 2026). A puzzle file names its topic with TP[key] (lessons/README.md); the player
   chooses a topic from the Topics list in Puzzle mode (gcmode.js). Below 20 kyu there are two sections, Learn the game and
   Beginners; the Tsumego section is life and death at every grade. A puzzle whose topic is marked tsumego (life and death) shows
   "Tsumego" in its heading (learn.js). The topics' names are in docs/text/en/gcmode.md (topic-<key>, section-<key>).
   Loaded in the app and by make-lessons.js, which refuses a topic not listed here. */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make();
  else root.GoTopics = make();
})(typeof self !== 'undefined' ? self : this, () => {
  'use strict';
  const SECTIONS = [
    { key: 'learn', topics: ['capture', 'escape', 'eyes', 'kill'] },
    { key: 'beginners', topics: ['cut', 'chase', 'game'] },
    { key: 'scoring', topics: ['end', 'count'] }, /* pass, resign or play on, and counting (scoringpuzzle.js) */
    { key: 'tsumego', topics: ['life'] }
  ];
  const TSUMEGO = new Set(['eyes', 'kill', 'life']);
  const known = key => SECTIONS.some(s => s.topics.includes(key));
  const tsumego = key => TSUMEGO.has(key);
  return { SECTIONS, known, tsumego };
});
