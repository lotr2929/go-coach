/* Go Coach — which of the welcome's requests a typed message means. The welcome (coach.js INTRO, words in
   docs/text/en/welcome.md) names the three modes and has no choices to tap (Boon, 24 Dec 2026); these requests are typed.
   No DOM here: welcomeui.js acts on them, and the tests run it in Node. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GoWelcome = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const OPTIONS = [
    { key: 'whatisgo', words: /^(what('s| is) go|why play go|about go|tell me about go)\b/ },
    { key: 'history', words: /^(a )?(short )?history( of go)?$/ },
    { key: 'teach', words: /^teach me$/ },
    { key: 'coach', words: /^(coach me|coach mode)$/ },
    { key: 'membership', words: /^((what is |tell me about |show me |about |how much is )?(the )?((free|annual|paid) )?memberships?|how much (does (it|this|go coach) cost|is (it|go coach))|subscribe|subscriptions?)$/ },
    { key: 'tour', words: /^(how (do i|to|can i) use (the |this )?app|((app|overview|puzzles?|play|coach|whole|full) )?tour|show me (around|the app)|how does (the |this )?app work)\b/ }
  ];
  /* The numbers of the modes in the welcome: typing one says how to open that mode (answers in faq.md). */
  const MODES = ['open-play', 'open-coach', 'open-puzzles'];

  /* Which request does a message mean? A key from OPTIONS or MODES, 'help', or null when it is something else. */
  function match(raw) {
    const t = String(raw).toLowerCase().replace(/[^a-z0-9'\s]/g, ' ').replace(/\s+/g, ' ').trim();
    if (/^(help|menu|start|home)$/.test(t) || /^((please )?(show|open|give|take|bring|go|get)( me)?( back)?( to)? )?(the )?(welcome|main menu|start (message|screen|page))( message| screen| page| menu)?( again)?( please)?$/.test(t)) return 'help';
    const num = t.match(/^(?:option |number |choice |mode )?([1-3])$/);
    if (num) return MODES[+num[1] - 1];
    const o = OPTIONS.find(x => x.words.test(t));
    return o ? o.key : null;
  }

  return { MODES, match };
});
