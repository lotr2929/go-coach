/* Go Coach — understanding what a typed message meant when the coach's rules (coach.js) miss it: spelling slips, other ways of
   asking (docs/text/en/phrases.md, which Boon can add to) and, failing both, "Did you mean" choices. Local rules only, no AI.
   No DOM here: chat.js shows the choices, and the tests run this in Node. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./text.js'));
  else root.GoUnderstand = factory(root.GoText);
})(typeof self !== 'undefined' ? self : this, function (TX) {
  'use strict';
  const T = (k, v) => TX.T('understand.' + k, v); /* wording: docs/text/en/understand.md */

  /* What the coach can offer when it is unsure, most wanted first. say: the words sent to the coach when the choice is tapped
     (the coach recognises them; they stay in code like the quick-reply chips). words: what makes the choice worth offering.
     Other ways of asking for each are under "## <id>" in phrases.md; the button's wording is understand.<id>. */
  const FEATURES = [
    { id: 'lessons', say: 'lessons', words: ['lesson', 'lessons', 'learn', 'learning', 'tutorial', 'course', 'class', 'teach', 'study'] },
    { id: 'rules', say: 'basic rules', words: ['rules', 'rule', 'basics', 'basic', 'beginner', 'begin'] },
    { id: 'hint', say: 'hint', words: ['hint', 'hints', 'suggest', 'stuck', 'move'] },
    { id: 'new-game', say: 'new game', words: ['new', 'game', 'start', 'match', 'restart', 'again'] },
    { id: 'guided', say: 'guided game', words: ['guided', 'guide', 'first', 'together'] },
    { id: 'analyse', say: 'analyse', words: ['analyse', 'analyze', 'analysis', 'winning', 'ahead', 'score', 'territory'] },
    { id: 'review', say: 'review', words: ['review', 'mistake', 'mistakes', 'blunder', 'check'] },
    { id: 'undo', say: 'undo', words: ['undo', 'back', 'takeback', 'oops', 'wrong'] },
    { id: 'kifu', say: 'famous games', words: ['famous', 'games', 'record', 'records', 'pro', 'professional', 'master', 'masters', 'kifu'] },
    { id: 'history', say: 'history of Go', words: ['history', 'origin', 'origins', 'invented', 'ancient', 'old'] },
    { id: 'terms', say: 'Go terms', words: ['terms', 'term', 'words', 'word', 'glossary', 'meaning', 'mean'] },
    { id: 'commands', say: 'commands', words: ['commands', 'command', 'type', 'say', 'ask', 'options'] }
  ];
  /* Other words the coach's rules listen for (settings and requests that are not choices above), so slips in them are corrected too. */
  const OTHER_WORDS = ['coordinates', 'liberties', 'sound', 'labels', 'tips', 'warnings', 'position', 'explain', 'resign', 'pass',
    'welcome', 'tour', 'setup', 'explore', 'danger', 'checklist', 'opening', 'strategy', 'teaching', 'disable', 'enable', 'hide'];
  const DEFAULT_CHOICES = ['lessons', 'rules', 'commands']; /* when nothing typed points anywhere */
  const MAX_CHOICES = 3;

  /* Everyday words never "corrected" into a Go word, and never counted as pointing to a choice. */
  const COMMON = new Set(('a an the and or but if so to of in on at by for with from about into over this that these those it its is are was ' +
    'were be been am do does did can could would should will shall may might must i me my you your we our they them he she his her ' +
    'what which who whom how why when where there here please thanks some any all more most less much many very just not no yes ' +
    'want like need know think tell show give take make get let go see look find help play want have has had one two three ' +
    'same name names now then than also only even still well good bad okay ok hi hello hey').split(' '));

  const norm = raw => String(raw || '').toLowerCase().replace(/[^a-z0-9'\s]/g, ' ').replace(/\s+/g, ' ').trim();

  /* Edit distance, counting two swapped letters as one slip ("histroy"). */
  function dist(a, b) {
    const d = [];
    for (let i = 0; i <= a.length; i++) d[i] = [i];
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[a.length][b.length];
  }
  /* How many slips a word may have and still count: none under 4 letters, one up to 6, two from 7. */
  const allowed = w => (w.length < 4 ? 0 : w.length < 7 ? 1 : 2);

  /* Other ways of asking, from phrases.md: [{ id, say, phrase }], longest first so "show me the ropes" beats "ropes". */
  let phraseList = null;
  function phrases() {
    if (phraseList) return phraseList;
    phraseList = [];
    for (const f of FEATURES) {
      if (!TX.has('phrases.' + f.id)) continue;
      for (const line of TX.T('phrases.' + f.id).split('\n')) { const p = norm(line); if (p) phraseList.push({ id: f.id, say: f.say, phrase: p }); }
    }
    phraseList.sort((a, b) => b.phrase.length - a.phrase.length);
    return phraseList;
  }
  const phraseFor = t => phrases().find(p => (' ' + t + ' ').includes(' ' + p.phrase + ' ')) || null;

  /* The words a slip can be corrected to: the choices' words, the phrases' words and the extra words the coach knows (Go terms). */
  function vocabulary(extra) {
    const v = new Set();
    const add = s => { for (const w of norm(s).split(' ')) if (w.length >= 4) v.add(w); };
    for (const f of FEATURES) { add(f.say); f.words.forEach(add); }
    OTHER_WORDS.forEach(add);
    for (const p of phrases()) add(p.phrase);
    (extra || []).forEach(add);
    return v;
  }
  /* Each word that is not known, corrected to the one known word it is closest to (only if exactly one is closest). */
  function correct(t, extra) {
    const vocab = vocabulary(extra);
    return t.split(' ').map(w => {
      if (vocab.has(w) || COMMON.has(w) || !allowed(w) || /\d/.test(w)) return w;
      let best = null, bestD = allowed(w) + 1, tie = false;
      for (const k of vocab) {
        if (Math.abs(k.length - w.length) > 2) continue;
        const d = dist(w, k);
        if (d < bestD) { best = k; bestD = d; tie = false; } else if (d === bestD && k !== best) tie = true;
      }
      return best && !tie && bestD <= allowed(w) && bestD <= allowed(best) ? best : w;
    }).join(' ');
  }

  /* The choices most likely meant: each word that matches a choice's word exactly scores 2, with a slip 1. */
  function choices(t) {
    const words = t.split(' ').filter(w => w.length >= 3 && !COMMON.has(w));
    const scored = FEATURES.map((f, i) => {
      let score = 0;
      for (const w of words) {
        let s = 0;
        for (const k of f.words) { if (k === w) { s = 2; break; } if (allowed(w) && dist(w, k) <= allowed(w)) s = 1; }
        score += s;
      }
      return { f, i, score };
    }).filter(x => x.score > 0).sort((a, b) => b.score - a.score || a.i - b.i).map(x => x.f);
    const ids = scored.length ? scored : FEATURES.filter(f => DEFAULT_CHOICES.includes(f.id));
    return ids.slice(0, MAX_CHOICES).map(f => ({ id: f.id, label: T(f.id), say: f.say }));
  }

  /* ask(q) is the coach's own reading of q; it returns { fallback: true } when it did not understand.
     extra: more words worth correcting to (the Go terms). Tries, in order: the message, another way of asking (phrases.md),
     the message with its slips corrected; then gives the fallback with "Did you mean" choices (suggest). */
  function understand(raw, ask, extra) {
    const first = ask(raw);
    if (!first.fallback) return first;
    const t = norm(raw);
    const p = phraseFor(t);
    if (p) { const r = ask(p.say); if (!r.fallback) return r; }
    const fixed = correct(t, extra);
    if (fixed !== t) {
      const p2 = phraseFor(fixed);
      const r = ask(p2 ? p2.say : fixed);
      if (!r.fallback) {
        const note = T('read-as', { words: fixed });
        return Object.assign({}, r, { text: r.text ? note + '\n\n' + r.text : note });
      }
    }
    return Object.assign({}, first, { suggest: choices(fixed) });
  }

  return { understand, correct, choices, phraseFor, dist, FEATURES, phrases };
});
