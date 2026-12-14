/* Go Coach — when the coach cannot answer (Boon, 14 Dec 2026). The coach says the question is outside the scope of its
   programming and offers to send a copy to the developer: "Yes, send it" / "No, thanks" buttons, or typing yes or no.
   Sending goes through messages.js (G.sendToDeveloper), the only file allowed to send messages (CLAUDE.md rule 2).
   The wording is in docs/text/en/coach.md (fallback) and chat.md (unanswered-*). */
(() => {
  'use strict';
  const G = window.GC;
  const T = k => window.GoText.T('chat.' + k);
  const YES = /^(y|yes|yeah|yep|sure|ok|okay|please|yes please|send|send it|go ahead)\W*$/i, NO = /^(n|no|nope|no thanks|no thank you|don'?t|do not)\W*$/i;
  const quick = document.querySelector('#chat .quick') || document.querySelector('.quick');
  let pending = null, before = [];

  function finish() {
    pending = null;
    if (quick) quick.replaceChildren(...before);
    before = [];
  }
  function send() {
    const q = pending;
    finish();
    if (!q) return;
    if (!G.sendToDeveloper) { G.say(T('unanswered-failed')); return; }
    G.sendToDeveloper(q).then(() => G.say(T('unanswered-sent')), () => G.say(T('unanswered-failed')));
  }
  function decline() { finish(); G.say(T('unanswered-declined')); }

  /* chat.js calls this after the coach's "outside the scope" answer to the question q. */
  G.offerToDeveloper = q => {
    if (!pending && quick) before = [...quick.children];
    pending = q;
    G.setChips([{ label: T('unanswered-yes'), run: () => { G.chatRecord('user', T('unanswered-yes')); send(); } },
      { label: T('unanswered-no'), run: () => { G.chatRecord('user', T('unanswered-no')); decline(); } }]);
  };
  /* chat.js asks this first: a typed yes or no answers the offer; anything else drops it and is answered as usual. */
  G.unansweredAsk = q => {
    if (!pending) return false;
    if (YES.test(q.trim())) { send(); return true; }
    if (NO.test(q.trim())) { decline(); return true; }
    finish();
    return false;
  };
})();
