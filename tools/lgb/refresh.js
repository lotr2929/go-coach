/* Live Go Board: a Refresh button (Boon, 13 Dec 2026), the ↻ beside the Settings gear. It reloads the board, so the latest
   version of the board's files is used; place.js keeps the game in progress and the open lesson.
   Board only: Go Coach itself is an installed app that updates by itself (Settings > Check for updates). */
(() => {
  'use strict';
  const gear = document.getElementById('btnSettings');
  if (!gear || document.getElementById('btnRefresh')) return; /* Go Coach's own ↻ (update.js) is there already */
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'icon'; b.id = 'btnRefresh'; b.textContent = '↻';
  b.title = 'Refresh the board (your place is kept)'; b.setAttribute('aria-label', b.title);
  b.addEventListener('click', () => location.reload());
  gear.before(b);
})();
