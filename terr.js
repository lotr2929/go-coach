/* World of Go — the Territory tab (the right-hand tab under the board).
   When it is on, the coach plays many quick random games from the position on the board, works out how often each empty point ended up
   Black's or White's, and draws that as squares. Hovering over a point shows its score, from 0 (an even split) to 1 (always the same side);
   the colour of the square says which side. The map is redone after every move, and the last map stays on screen until the next one is ready.
   The Accuracy slider in Settings decides how long one map may take. */
(() => {
  'use strict';
  const G = window.GC;
  const { E, $, settings, saveSettings, toast, Play } = G;
  const STEPS = [1, 2, 3, 5, 8, 12, 20, 30, 45, 60]; /* seconds the slider can pick */
  const sigOf = s => Array.from(s.board).join('') + s.turn;
  let map = null; /* { n, moves, sig, own, sims, done, secs } for one position */
  let tok = 0, working = false, retry = 0;

  const secs = () => (STEPS.includes(+settings.terrSecs) ? +settings.terrSecs : 2);
  /* The map belongs to the game board, so it waits while a lesson, the teacher or an exploration has the board, and during scoring.
     It is also off in silent Play mode (play.js playSilent): the tab is hidden until Coach mode is on (Boon, 14 Dec 2026). */
  const kifuOn = () => !!(G.kifu && G.kifu.on);
  /* The position the map is about: the game record being studied (Kifu), or the learner's own game. */
  /* A lesson (not a puzzle) has the same board as Coach mode: Territory and Shapes work on the lesson's position (Boon, 14 Dec 2026). */
  const lessonOn = () => !!(G.Lesson && G.Lesson.on && G.Lesson.s && !(G.isPuzzle && G.isPuzzle()));
  const live = () => (kifuOn() ? G.kifu.state() : lessonOn() ? G.Lesson.s : Play.s);
  const idle = () => !kifuOn() && !lessonOn() && (!Play.s || Play.phase !== 'play' || G.playSilent() || (G.Lesson && G.Lesson.on) || (G.teaching && G.teaching.on) || (G.exploring && G.exploring.on));

  /* The scores to draw, or null when the map is off or does not apply. */
  function own() {
    const s = live(), lp = G.learnMap && G.learnMap(); /* Learn by playing's own map, in "Where to play" (learnplay.js) */
    if (lp) return lp;
    return settings.terr && map && s && !idle() && map.n === s.n && map.lesson === lessonOn() ? map.own : null; /* a lesson's map never shows on the game, nor the game's on a lesson */
  }
  /* The hover note for one point: its score from 0 to 1. */
  function info(i) {
    const o = own(), s = live();
    if (!o || !s || s.board[i]) return '';
    const fresh = map.done && map.sig === sigOf(s);
    return 'Territory ' + Math.abs(o[i]).toFixed(2) + (fresh ? '' : ' (updating)');
  }
  function syncButton() {
    const b = $('#btnTerr'), on = !!settings.terr, silent = G.playSilent() && !lessonOn() && !kifuOn();
    b.disabled = silent; b.hidden = silent; /* Play mode shows neither tab at all (Boon, 14 Dec 2026) */
    b.setAttribute('aria-pressed', String(on && !silent));
    b.classList.toggle('busy', on && working && !silent);
    b.title = window.GoText.T(silent ? 'app.terr-silent' : on && map ? (map.done ? 'app.terr-tip' : 'app.terr-tip-working') : 'app.terr-off-tip', { count: map ? map.sims : 0 });
  }

  async function update() {
    const mine = ++tok;
    working = false;
    clearTimeout(retry);
    if (!settings.terr || idle()) { syncButton(); return; }
    /* The computer or the coach is busy with its own search: try again soon. Without this, switching Territory on during the
       coach's analysis left the map off until a few moves later (Boon, 25 Nov 2026). */
    if (!kifuOn() && !lessonOn() && Play.thinking) { retry = setTimeout(update, 500); syncButton(); return; }
    const s = E.clone(live()), sig = sigOf(s);
    if (map && (map.n !== s.n || map.lesson !== lessonOn() || Math.abs(s.moves.length - map.moves) > 2)) map = null; /* a new game: start clean */
    if (map && map.sig === sig && map.done && map.secs === secs()) { syncButton(); return; }
    working = true; syncButton();
    const r = await E.territory(s, 0, () => mine !== tok, {
      ms: secs() * 1000,
      progress: (o, sims) => {
        map = { n: s.n, moves: s.moves.length, sig, own: o, sims, done: false, secs: secs(), lesson: lessonOn() };
        G.playView.set({ own: own() });
        syncButton();
      }
    });
    if (!r || mine !== tok) return;
    map = { n: s.n, moves: s.moves.length, sig, own: r.own, sims: r.sims, done: true, secs: secs(), lesson: lessonOn() };
    working = false; syncButton();
    G.renderPlay();
  }

  $('#btnTerr').addEventListener('click', () => {
    settings.terr = !settings.terr; saveSettings();
    if (settings.terr) { toast(window.GoText.T('app.terr-on')); update(); }
    else { tok++; working = false; clearTimeout(retry); map = null; G.renderPlay(); toast(window.GoText.T('app.terr-off')); }
    syncButton();
  });

  /* The Accuracy slider in Settings: it picks a time, and the map is redone when the slider is let go. */
  const slider = $('#setTerrSecs'), out = $('#terrSecsOut');
  const label = () => { out.textContent = secs() === 1 ? window.GoText.T('screen.second') : window.GoText.T('screen.seconds', { count: secs() }); };
  slider.max = String(STEPS.length - 1); slider.value = String(STEPS.indexOf(secs()));
  slider.addEventListener('input', () => { settings.terrSecs = STEPS[+slider.value]; label(); });
  slider.addEventListener('change', () => { saveSettings(); if (settings.terr) update(); });
  label(); syncButton();

  Object.assign(G, { mapTerritory: update, terrOwn: own, squareInfo: info, syncTerrTab: syncButton });
})();
