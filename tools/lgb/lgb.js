/* Live Go Board: Go Coach with Claude as the coach. Only in the claude.ai copy (the mock-up), never in Go Coach itself.
   Only a message starting "Ask Claude" goes to Claude, with the board position; Claude's answers appear in the chat.
   Everything else is answered by Go Coach's own coach, as on the website. */
(() => {
  'use strict';
  const G = window.GC, C = window.GoCoach;
  /* (29 Nov 2026) claude.ai's own page frame pads the top and bottom by the phone's safe areas, and Go Coach's body does the
     same, so on a phone the page was taller than the screen and the message box sat below it. The frame's padding is removed. */
  const css = document.createElement('style'); css.textContent = ':root { padding: 0 !important; }'; document.head.append(css);
  let comments = null, db = null, ok = false, threadId = null;
  try { threadId = localStorage.getItem('lgbThread'); } catch (e) {}
  const toast = m => { if (G.toast) G.toast(m, 4000); };

  function position() {
    try {
      const info = G.lessonInfo ? G.lessonInfo() : null;
      const s = info ? (G.Lesson && G.Lesson.s) : (G.Play && G.Play.s);
      return s ? G.E.toSGF(s, '') : '';
    } catch (e) { return ''; }
  }
  function lastLines() {
    return [...document.querySelectorAll('#chat .chatLog .msg')].slice(-6)
      .map(n => (n.classList.contains('user') ? 'You: ' : 'Coach: ') + (n.textContent || '').trim().slice(0, 300));
  }

  async function sendToClaude(text) {
    if (db) { try { await db.doc('coach/position').set({ sgf: position(), chat: lastLines(), at: new Date().toISOString() }); } catch (e) {} }
    if (threadId) {
      try { await comments.sendToClaude({ threadId, text }); return; }
      catch (e) { if (!e || e.code !== 'not_found') throw e; threadId = null; }
    }
    const anchor = await comments.anchorFor(document.getElementById('chat'));
    const r = await comments.sendToClaude({ anchor, text });
    threadId = r.threadId;
    try { localStorage.setItem('lgbThread', threadId); } catch (e) {}
  }

  /* Only "Ask Claude" goes to Claude (Boon, 14 Dec 2026); everything else is Go Coach's own coach, exactly as on the website.
     "Ask Claude <question>" sends that question. "Ask Claude" alone sends the previous question (not counting a yes or no to
     the coach's "send it to the developer?" offer, so after that it is the question Go Coach could not answer). */
  const ASK = /^\s*ask claude\b[\s:,.\-]*(.*)$/i, YESNO = /^(y|yes|yeah|yep|sure|ok|okay|please|yes please|send|send it|go ahead|n|no|nope|no thanks|no thank you|yes, send it|no, thanks)\W*$/i;
  let lastQ = '';
  const local = G.askCoach;
  G.askCoach = q => {
    const m = ASK.exec(q);
    if (!m) { if (!YESNO.test(q.trim())) lastQ = q.trim(); return local ? local(q) : false; }
    const text = m[1].trim() || lastQ;
    if (!text) { G.chatRecord('coach', 'Type your question after "Ask Claude", or ask Go Coach first and then type "Ask Claude".'); return true; }
    if (!ok) { G.chatRecord('coach', 'Claude can only be asked inside claude.ai.'); return true; }
    sendToClaude(text).then(() => toast('Sent to Claude. The answer will appear in the chat.'))
      .catch(e => {
        G.chatRecord('coach', e && e.code === 'consent_required'
          ? 'Allow this page to comment for you (the prompt at the top), then ask again.'
          : 'Claude could not be reached just now. Try again, or write in the Claude chat.');
      });
    return true;
  };

  /* "Yes, send it" after a question Go Coach could not answer (unanswered.js): on the board it goes to Claude, as the website's
     envelope message (messages.js) cannot reach its server from inside claude.ai (Boon, 14 Dec 2026). */
  G.sendToDeveloper = q => ok ? sendToClaude('Go Coach could not answer this question; please improve the coach so it can: "' + q + '"')
    : Promise.reject(new Error('Claude cannot be reached here'));

  /* Claude's answers: coach/replies holds { items: [{ id, text }] }. Show each new one once. */
  function listen() {
    let seen = null;
    try { const v = localStorage.getItem('lgbSeen'); if (v !== null) seen = +v; } catch (e) {}
    db.doc('coach/replies').onSnapshot(snap => {
      const items = (snap.exists && Array.isArray(snap.data().items)) ? snap.data().items : [];
      const top = items.reduce((m, it) => Math.max(m, +it.id || 0), 0);
      if (seen === null) seen = top; /* first visit: start from now, no replay of old answers */
      for (const it of items) if ((+it.id || 0) > seen && typeof it.text === 'string') G.chatRecord('coach', it.text);
      if (top > seen) { seen = top; try { localStorage.setItem('lgbSeen', String(seen)); } catch (e) {} }
    }, () => {});
  }

  (async () => {
    if (!window.claude) return;
    [comments, db] = await Promise.all([window.claude.use('comments'), window.lgbDb = window.lgbDb || window.claude.use('db')]); /* one database handle for the board */
    if (db) listen();
    if (!comments) return;
    try { ok = (await comments.canSendToClaude()) === 'available'; } catch (e) { ok = false; }
    const input = document.querySelector('.chatInput');
    if (ok && input) input.placeholder = 'Ask Coach\u2026';
  })();
})();
