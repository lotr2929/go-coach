/* Live Go Board: keeps your place in the board's own database as well (Boon, 14 Dec 2026: "Update still clears history"). When
   claude.ai shows a new version of the board, the phone app may start it with empty storage, so place.js finds nothing; the
   database is kept with the board. Every five seconds the place (place.js: the open lesson and the game) is written to
   place/now; when the board opens and place.js put nothing back, a place less than five minutes old is read back from there.
   Settings also shows what the board can remember, to find out what the phone keeps. Board only: never part of Go Coach. */
(() => {
  'use strict';
  const G = window.GC;
  if (!G || !G.place) return;
  const at = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const state = { device: 'no', since: '', db: 'not reached', saved: '', back: '' };

  /* Does this device's storage last from one opening of the board to the next? */
  try {
    const prev = localStorage.getItem('lgbFirstOpened');
    if (!prev) localStorage.setItem('lgbFirstOpened', at() + ' ' + new Date().toLocaleDateString('en-GB'));
    state.device = prev ? 'yes' : 'not yet (first opening)';
    state.since = localStorage.getItem('lgbFirstOpened');
  } catch (e) { state.device = 'no'; }

  function show() {
    let p = document.getElementById('lgbMemory');
    const ver = document.getElementById('verText');
    if (!p && ver) { p = Object.assign(document.createElement('p'), { id: 'lgbMemory', className: 'small' }); ver.after(p); }
    if (!p) return;
    p.textContent = 'Board memory. This device: ' + state.device + (state.since ? ' (since ' + state.since + ')' : '') +
      '. Board database: ' + state.db + (state.saved ? ', place saved ' + state.saved : '') + (state.back ? ', ' + state.back : '') +
      '. Log: ' + (window.lgbLog && window.lgbLog.written ? 'written ' + window.lgbLog.written : 'nothing written yet') +
      (window.lgbLogError ? ' (' + window.lgbLogError + ')' : '') + '.';
  }
  const gear = document.getElementById('btnSettings');
  if (gear) gear.addEventListener('click', () => setTimeout(show, 0));

  (async () => {
    let db = null;
    try { db = window.claude && await window.claude.use('db'); } catch (e) { state.db = 'no (' + (e && e.message || e) + ')'; }
    if (!db) { if (state.db === 'not reached') state.db = 'no'; show(); return; }
    const doc = db.doc('place/now');
    state.db = 'yes';
    try {
      if (G.place.fresh()) await doc.set({ at: 0, place: {} }); /* "Start again from the beginning" */
      else if (!G.place.restored()) {
        const snap = await doc.get();
        const kept = snap.exists && snap.data();
        const empty = !(G.Lesson && G.Lesson.on) && !(G.Play && G.Play.s && G.Play.s.moves.length);
        if (kept && kept.at && Date.now() - kept.at < G.place.FRESH_FOR && empty) { G.place.apply(kept.place || {}); state.back = 'your place was put back from it'; }
      }
    } catch (e) { state.db = 'yes, but reading failed (' + (e && e.message || e) + ')'; }
    let last = '';
    setInterval(async () => {
      try {
        const body = JSON.stringify(G.place.now());
        if (body === last) return;
        last = body; /* sent; on the phone the answer may never come (boardlog.js), so it is not waited for long */
        await Promise.race([doc.set({ at: Date.now(), place: JSON.parse(body) }), new Promise((ok, no) => setTimeout(() => no(new Error('no answer in 10 s')), 10000))]);
        state.saved = at();
      } catch (e) { last = ''; state.db = 'yes, but saving failed (' + (e && e.message || e) + ')'; }
    }, 5000);
    show();
  })();
})();
