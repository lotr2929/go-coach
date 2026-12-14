/* Go Coach — keeps your place across a reload (Boon, 14 Dec 2026: "refreshing from an update keeps me where I was before the
   update so that I don't have to replay the previous steps"). The lesson that is open and the game in progress are written to
   localStorage every two seconds and when the page goes away (the ↻ button, an update, the Live Go Board taking a new version),
   and put back when the page comes back. sessionStorage was tried first, but claude.ai does not keep it when the board takes a
   new version (Boon, 14 Dec 2026). The key is not "gocoach." so account.js does not wipe it, and a place older than five minutes
   is ignored, so opening the app afresh later still starts new (Boon, 27 Nov 2026).
   Settings > "Start again from the beginning" reloads with nothing kept. */
(() => {
  'use strict';
  const G = window.GC, { $, LS } = G;
  const KEY = 'gcplace', FRESH = 'gcplace:fresh', FRESH_FOR = 5 * 60 * 1000;
  const ls = (() => { try { return window.localStorage; } catch (e) { return null; } })();
  if (!ls) return;
  let last = '';

  /* Where you are now, and putting it back: also used by the Live Go Board, which keeps it in its database too (boardplace.js). */
  function now() {
    const place = {};
    const L = G.Lesson && G.Lesson.on && LS.list[G.Lesson.idx];
    if (L && !L.puzzle && !L.file) place.lesson = L.id; /* a built-in lesson, opened again at its start */
    const P = G.Play;
    if (P && P.s && P.s.moves.length) place.game = G.gameRecord();
    return place;
  }
  function apply(place) {
    if (place.game) { G.store(G.KEY.game, place.game); G.restoreGame(); }
    const i = place.lesson ? LS.list.findIndex(L => L.id === place.lesson) : -1;
    if (i >= 0) G.openLesson(i);
  }
  let restored = false;
  function save() {
    if (ls.getItem(FRESH)) return; /* "Start again from the beginning": keep nothing */
    try {
      const place = now();
      const body = JSON.stringify(place);
      if (body !== last || Date.now() - (save.at || 0) > 60000) { ls.setItem(KEY, JSON.stringify({ at: Date.now(), place })); last = body; save.at = Date.now(); }
    } catch (e) { /* nothing kept */ }
  }

  /* Coming back: the game first (the board behind the lesson), then the lesson. */
  let fresh = null;
  try {
    const raw = ls.getItem(KEY);
    fresh = ls.getItem(FRESH);
    ls.removeItem(FRESH); ls.removeItem(KEY);
    const kept = !fresh && raw && JSON.parse(raw);
    if (kept && Date.now() - kept.at < FRESH_FOR) { apply(kept.place || {}); restored = true; }
  } catch (e) { /* the place could not be put back: the app starts new, as before */ }
  G.place = { now, apply, restored: () => restored, fresh: () => !!fresh, FRESH_FOR };

  window.addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', save);
  setInterval(save, 2000);

  const btn = $('#btnFresh');
  if (btn) btn.onclick = () => { ls.setItem(FRESH, '1'); ls.removeItem(KEY); location.reload(); };
})();
