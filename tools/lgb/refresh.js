/* Live Go Board: a Refresh button (Boon, 13 Dec 2026), the ↻ beside the Settings gear. It reloads the board, so the latest
   version of the board's files is used; the game in progress is kept.
   Board only: Go Coach itself is an installed app that updates by itself (Settings > Check for updates). */
(() => {
  'use strict';
  const gear = document.getElementById('btnSettings');
  if (!gear || document.getElementById('btnRefresh')) return; /* Go Coach's own ↻ (update.js) is there already */
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'icon'; b.id = 'btnRefresh'; b.textContent = '↻';
  b.title = 'Refresh the board (your game is kept)'; b.setAttribute('aria-label', b.title);
  /* A guest's game is wiped when the app opens (account.js), so the game in progress is carried across the reload in
     sessionStorage and put back straight after. */
  const KEEP = 'lgb.refreshGame', G = window.GC;
  b.addEventListener('click', () => {
    try {
      const P = G.Play;
      /* The chat follows the game: chatlog.js picks it up from gocoach.reloadChat (Boon, 17 Dec 2026). */
      if (P && P.s && P.s.moves.length) { sessionStorage.setItem(KEEP, JSON.stringify(G.gameRecord())); sessionStorage.setItem('gocoach.reloadChat', JSON.stringify(G.load(G.KEY.chat, null))); }
    } catch (e) { /* nothing kept */ }
    location.reload();
  });
  gear.before(b);
  try {
    const rec = sessionStorage.getItem(KEEP);
    if (rec) { sessionStorage.removeItem(KEEP); G.store(G.KEY.game, JSON.parse(rec)); G.restoreGame(); }
  } catch (e) { /* the game could not be put back */ }
})();
