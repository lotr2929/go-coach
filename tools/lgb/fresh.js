/* Live Go Board: a Start fresh button (Boon, 18 Dec 2026), after New and Set up. It reloads the board without keeping the
   game, so it opens as Go Coach always does: an empty board, a new game and the welcome, with the chat so far moved into the
   chat history (chatlog.js). Settings, grade and history are kept. Unlike ↻ (refresh.js) it carries nothing across.
   Board only: not in Go Coach. */
(() => {
  'use strict';
  const after = document.querySelector('.btnPair');
  if (!after || document.getElementById('btnFresh')) return;
  const b = document.createElement('button');
  b.type = 'button'; b.id = 'btnFresh'; b.textContent = 'Start fresh';
  b.title = 'Start fresh: a new game and an empty chat (the chat so far goes into the history)';
  b.addEventListener('click', () => {
    try { sessionStorage.removeItem('lgb.refreshGame'); sessionStorage.removeItem('gocoach.reloadChat'); } catch (e) { /* nothing to drop */ }
    location.reload();
  });
  after.after(b);
})();
