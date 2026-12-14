/* Go Coach — keeps your place across a reload (Boon, 14 Dec 2026: "refreshing from an update keeps me where I was before the
   update so that I don't have to replay the previous steps"). Whenever the page goes away (the ↻ button, an update, the Live Go
   Board taking a new version), the lesson that is open and the game in progress are written to sessionStorage, and put back when
   the page comes back. sessionStorage lasts only while the tab or app stays open, so opening the app afresh still starts new
   (Boon, 27 Nov 2026). Settings > "Start again from the beginning" reloads with nothing kept. */
(() => {
  'use strict';
  const G = window.GC, { $, LS } = G;
  const KEY = 'gocoach.place', FRESH = 'gocoach.fresh';
  const ss = (() => { try { return window.sessionStorage; } catch (e) { return null; } })();
  if (!ss) return;

  function save() {
    if (ss.getItem(FRESH)) return; /* "Start again from the beginning": keep nothing */
    try {
      const place = {};
      const L = G.Lesson && G.Lesson.on && LS.list[G.Lesson.idx];
      if (L && !L.puzzle && !L.file) place.lesson = L.id; /* a built-in lesson, opened again at its start */
      const P = G.Play;
      if (P && P.s && P.s.moves.length) place.game = G.gameRecord();
      ss.setItem(KEY, JSON.stringify(place));
    } catch (e) { /* nothing kept */ }
  }
  window.addEventListener('pagehide', save);

  /* Coming back: the game first (the board behind the lesson), then the lesson. */
  try {
    const fresh = ss.getItem(FRESH), raw = ss.getItem(KEY);
    ss.removeItem(FRESH); ss.removeItem(KEY);
    if (!fresh && raw) {
      const place = JSON.parse(raw);
      if (place.game) { G.store(G.KEY.game, place.game); G.restoreGame(); }
      const i = place.lesson ? LS.list.findIndex(L => L.id === place.lesson) : -1;
      if (i >= 0) G.openLesson(i);
    }
  } catch (e) { /* the place could not be put back: the app starts new, as before */ }

  const btn = $('#btnFresh');
  if (btn) btn.onclick = () => { ss.setItem(FRESH, '1'); ss.removeItem(KEY); location.reload(); };
})();
