/* Go Coach — the coach's questions and answers (Boon, 14 Dec 2026: no FAQ page; the questions are kept here and the coach uses
   them, so it can answer more of what people ask). Pure text matching: no network, no AI. Exposed as GoFAQ.
   Each entry: id, the answer's name in docs/text/en/faq.md ("## id" the answer; "## id.more", if there is one, the longer
   answer for "tell me more"); ask, the ways the question can be put, the first that fits wins.
   How a way of asking is written: key words joined by " & " must all be in the message; words split by "|" are alternatives;
   a word matches the start of a word, so "estimat" fits "estimate" and "estimated". Example: 'score & estimat|calculat'.
   Entries are checked in order, so put the narrower questions first. Words for requests the coach already carries out
   (hint, undo, pass, resign, new game…) must not be the only key words, or the question would take over the request.
   A new question: an entry here and its answer in faq.md, then node make-text.js; test.js checks every entry has an answer. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./text.js'));
  else root.GoFAQ = factory(root.GoText);
})(typeof self !== 'undefined' ? self : this, function (TX) {
  'use strict';
  const { T, has } = TX;

  const ENTRIES = [
    /* How Go Coach works */
    ['how-to-use', ['how & use|start using|get started & app|go coach|this app', 'how does & app|this app & work', 'what can i|what can you & ask|type|say', 'what can you do']],
    ['score-bar', ['score bar|bar at the top|bar above|the bar|win bar', 'score|lead|ahead|white|black & \\d \\d\\b', 'empty board|no stones|first stone & white|komi|score|ahead|\\d']],
    ['katago-why', ['why & use|uses|using|chose|choose|chosen|switch|switched|moved|pick|picked & katago|kata go']],
    ['katago-battery', ['katago|kata go & battery|power|drain|data|download|megabyte|mb\\b|storage|space']],
    ['katago-private', ['katago|kata go & send|sends|sent|upload|internet|online|offline|private|privacy|server|cloud|my games']],
    ['katago-loading', ['rules engine & mean|why|what|say|says', 'katago|kata go & load|loading|loads|start|starts|slow|wait|ready']],
    ['katago-who', ['who & made|wrote|written|created|built|develop|behind & katago|kata go', 'katago|kata go & free|open source|licen|cost']],
    ['katago-bigger', ['bigger|larger|stronger|better & network|model', 'katago|kata go & b18|b28|b40|upgrade|bigger|larger']],
    ['katago-rank', ['computer|opponent & weaker than katago|hold back|holds back|held back|play at my rank|play at my level', 'katago|kata go & weaker|my rank|my level|easier']],
    ['katago-disagree', ['katago|kata go|coach & disagree|different from|contradict|against & proverb|proverbs|book|books|teacher|professional|me\\b']],
    ['katago-swing', ['percent|percentage|percentages|win rate|winrate|winning chance|numbers & change|changes|jump|jumps|swing|swings|drop|drops|so much']],
    ['katago-b10', ['b10|b 10|10b|b6|6b|b18|b28|c128 & mean|means|why|what|stand|stands', 'block|blocks|network size|model size|which model|which network & katago|kata go']],
    ['katago-reliable', ['reliable|accurate|trust|trustworthy|how sure|wrong|mistakes & katago|kata go|judgement|judgment|judgements|judgments|estimate|estimates|percent|percentage|percentages|numbers|hints|suggestions|analysis']],
    ['katago-how', ['how & katago|kata go & judge|judges|work|works|decide|decides|think|thinks|evaluat|know|knows|calculat']],
    ['move-score', ['how & move|moves|suggestion|suggestions|hint|hints|option|options & scored|score|rated|judged|calculat|work out|percent', 'percent|percentage|win rate|winrate|winning chance & mean|calculat|work out|come from|how|what']],
    ['monte-carlo', ['monte carlo|montecarlo|mcts|tree search|playouts|play outs', 'random|quick & games|play outs',
      'score & estimat|calculat|work out', 'how & computer|go coach|the coach & think|work|decide|choose|calculat']],
    ['is-ai', ['are you & an ai|a bot|a robot|a computer|human|a person|a real|chatgpt|claude', 'is this|is go coach|does go coach|does the app|do you|does it & use & ai|artificial|neural|internet',
      'artificial intelligence|neural network|chatgpt']],
    ['computer-strength', ['how & strong|good & computer|opponent|bot', 'computer & rank|level|strength|difficulty', 'make & computer & easier|harder|stronger|weaker']],
    ['grade-credible', ['grade|grading|ranking|rank|kyu & credib|accura|reliab|trust|real|official|sure|correct|valid|compare|believ|honest']],
    ['grade', ['go coach grade|my grade|what grade', 'grade & how|what|work|mean|go up|change']],
    ['offline', ['offline|without internet|no internet|without wifi|install|home screen|app store|play store']],
    /* The rules */
    ['first-player', ['who|which colour|which color|which side & first|start|begin|goes', 'why & black & first']],
    ['game-end', ['when|how & game & end|over|finish', 'when & stop playing|game over']],
    ['who-won', ['who & won|winner', 'how & know|tell|decide & won|wins|winner|result']],
    ['dead-stones', ['dead & stones|group & end|remove|decide|agree|count|know', 'how & know & dead|alive']],
    ['rules-sets', ['japanese|chinese|korean|aga|ing|international|new zealand|tromp & rule|scoring|counting', 'rule system|rule set|ruleset|other rules|different rules',
      'which|what & rules & use|follow|go coach', 'area & territory & scoring|counting|difference']],
    ['board-size', ['why|which|best|differen|what & board size|board sizes|size board|9x9|13x13|19x19|9 9|13 13|19 19', 'why & 19|nineteen & lines']],
    ['move-stone', ['move|moving & stone|stones & after|once|placed|already|can i|allowed']],
    ['edge-play', ['can i|allowed|ok|okay & edge|first line|side line|corner']],
    ['capture-own', ['capture|take & my own|own stones|own stone']],
    ['draw', ['draw|tie|tied|jigo|no result']],
    ['pass-when', ['when & pass', 'should i pass|why pass|why would i pass']],
    ['resign-when', ['when & resign', 'should i resign|resign & rude|polite|manners']],
    ['run-out', ['run out & stones|stone', 'enough stones', 'how many & stones & set|bowl|box|come']],
    /* How to play well */
    ['beginner-mistakes', ['common|typical|beginner|usual & mistake|error|blunder', 'keep losing|always lose|why do i lose|why i lose|losing every|i lose every']],
    ['improve', ['improve|get better|get stronger|become stronger|learn faster', 'how & practi[cs]e|study']],
    ['attack-defend', ['when|should & attack|defend|defence|defense', 'attack & or & defend']],
    ['weak-group', ['weak & group|stones & what|how & do|save|help|handle|deal']],
    ['big-points', ['big point|big move|biggest move|biggest point|largest move', 'where & big|biggest|largest']],
    ['reading', ['read ahead|think ahead|look ahead|calculate ahead|visualis|visualiz', 'what & reading & mean|is', 'how & read & moves|ahead|fight']],
    ['count-during', ['count|counting & during|while|middle|as i play|as you play|before the end', 'positional judg']],
    ['counting', ['how & count|counted|score|scored & the score|points|a game|the game|winner|who won', 'count|counting & along the way|as you go|as we go', 'how & win$|win a game|win the game|win at go|win in go']],
    ['invasion', ['invade|invasion|reduce|reduction|reducing']],
    ['shodan', ['how long & dan|shodan|strong|black belt|kyu', 'how long & learn|master|get good']],
    ['game-length', ['how long & game|games|take|last']],
    /* The game and its world */
    ['etiquette', ['etiquette|manners|polite|rude|bowing|bow\\b|onegaishimasu']],
    ['hold-stone', ['hold & stone|stones', 'how & place & stone & properly|correctly|fingers']],
    ['equipment', ['slate|shell|yunzi|kaya|made of|bowls|buy & board|set|stones', 'go set|go board & buy|good|best']],
    ['names', ['weiqi|wei qi|baduk|igo', 'why & called go', 'go & other names|other name|name in']],
    ['alphago', ['alphago|alpha go|deepmind|deep mind|move 37']],
    ['go-chess', ['chess']],
    ['how-many-play', ['how many & people|players & play|world']],
    ['best-players', ['best|greatest|strongest|famous|top & player|players|professional|pros', 'who & lee sedol|shusaku|go seigen|ke jie|shin jinseo|lee changho|dosaku']],
    ['play-online', ['online|internet|real people|other people|humans|human opponents & play|game|games|opponent', 'play & against & people|person|friend|friends']],
    ['go-bodies', ['international|world|global|governing|official|influential & body|bodies|federation|association|organisation|organization',
      'governing body|igf|baduk association|weiqi association|go federation', 'who & govern|in charge of go|runs go']],
    ['clubs', ['club|clubs|association|tournament|tournaments|teacher|lessons near']],
    ['books', ['book|books']]
  ].map(([id, ask]) => ({ id, ask: ask.map(compile) }));

  /* 'a|b & c' becomes a test that the message holds a word starting "a" or "b", and one starting "c". */
  function compile(way) {
    const parts = way.split(' & ').map(p => new RegExp('\\b(' + p.split('|').map(w => w.trim()).join('|') + ')'));
    return t => parts.every(re => re.test(t));
  }
  const MORE_RE = /\b(more|detail|details|detailed|in depth|elaborate)\b/;

  /* t: the message in small letters, punctuation removed (as coach.js prepares it). The id of the question, or null. */
  function find(t) {
    for (const e of ENTRIES) if (e.ask.some(fits => fits(t))) return e.id;
    return null;
  }
  const answer = id => T('faq.' + id);
  /* The longer answer, where there is one: after an answer, "tell me more" gives it. */
  const more = id => (ENTRIES.some(e => e.id === id) && has('faq.' + id + '.more') ? T('faq.' + id + '.more') : null);
  /* The coach's reply for a message, or null. Asking for more or for detail gets the longer answer straight away. */
  function reply(t) {
    const id = find(t);
    if (!id) return null;
    return { text: (MORE_RE.test(t) && more(id)) || answer(id), topic: id };
  }
  return { reply, more, find, IDS: ENTRIES.map(e => e.id) };
});
