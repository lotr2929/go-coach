/* Live Go Board: a status line in Settings (from boardplace.js, 14 Dec 2026; Boon, 15 Dec 2026: the log had stopped and nobody
   could see it). It says whether this device keeps its storage, and how the board log (boardlog.js), its Google Drive copy
   (boarddrive.js) and the kept history (boardkeep.js) are doing. Board only: never part of Go Coach. */
(() => {
  'use strict';
  const at = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  let device = 'no', since = '';
  try { /* does this device's storage last from one opening of the board to the next? */
    const prev = localStorage.getItem('lgbFirstOpened');
    if (!prev) localStorage.setItem('lgbFirstOpened', at() + ' ' + new Date().toLocaleDateString('en-GB'));
    device = prev ? 'yes' : 'not yet (first opening)';
    since = localStorage.getItem('lgbFirstOpened');
  } catch (e) { device = 'no'; }
  const err = e => (e ? ' (' + e + ')' : '');

  function show() {
    let p = document.getElementById('lgbMemory');
    const ver = document.getElementById('verText');
    if (!p && ver) { p = Object.assign(document.createElement('p'), { id: 'lgbMemory', className: 'small' }); ver.after(p); }
    if (!p) return;
    const L = window.lgbLog, D = window.lgbDrive, K = window.lgbKeep;
    p.textContent = 'Board memory. This device: ' + device + (since ? ' (since ' + since + ')' : '') +
      '. History: ' + (!K ? 'not started' : K.saved ? 'saved ' + K.saved : K.stage) + err(K && K.error) +
      '. Log: ' + (!L ? 'not started' : L.written ? 'written ' + L.written : L.stage) + (L && L.waiting ? ', ' + L.waiting + ' waiting' : '') +
      err(window.lgbLogError) +
      (D ? '. Google Drive: ' + (D.state.saved && D.state.stage === 'saved' ? 'saved ' + D.state.saved : D.state.stage) + err(D.state.error) : '') + '.';
  }
  const gear = document.getElementById('btnSettings');
  if (gear) gear.addEventListener('click', () => setTimeout(show, 0));
  setInterval(() => { if (document.getElementById('lgbMemory')) show(); }, 2000); /* kept up to date while Settings is open */
})();
