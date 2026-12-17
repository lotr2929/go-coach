/* Go Coach — the Shapes tab under the board (Boon's design, 18 Dec 2026).
   When it is on, each shape found by shapes.js is a number on the board: a circle the colour of its stones, the number the
   colour of its kind (green good, blue neutral, orange weak point, red bad). The chat gets one row with the counts only
   ("Black: 2 good, 1 bad ..."), changed in place as the game goes on. Tapping a count, a side, a number on the board or a
   stone of a shape explains that shape on the row's last line and draws it on the board; the arrows under the board then
   step from shape to shape, and the row says when they reach another group. Works on the learner's game, a lesson and a
   famous game (Kifu). */
(() => {
  'use strict';
  const G = window.GC;
  const { E, $, settings, saveSettings, toast, Play } = G;
  const SH = window.GoShapes, T = (k, v) => window.GoText.T('shapes.' + k, v); /* wording: docs/text/en/shapes.md */
  const RGB = { good: '46,160,80', bad: '215,60,45', neutral: '40,110,205', weak: '230,140,20' };
  /* The order of the numbers (Boon, 27 Nov 2026): Black's shapes, then White's, each good first and bad last; then the shapes
     that could be made next. */
  const TONE_ORDER = { good: 0, neutral: 1, weak: 2, bad: 3 };
  const rank = sh => sh.color * 10 + TONE_ORDER[SH.KINDS[sh.kind].tone];
  const sigOf = s => Array.from(s.board).join('') + s.turn;
  let cache = null; /* { sig, list, n } for one position */

  /* Same rules as the Territory tab: the board belongs to a lesson, the teacher or an exploration while they run,
     and silent Play mode (play.js playSilent) shows no shapes: the tab is hidden until Coach mode is on (Boon, 14 Dec 2026). */
  const kifuOn = () => !!(G.kifu && G.kifu.on);
  /* A lesson (not a puzzle) has the same board as Coach mode: Territory and Shapes work on the lesson's position (Boon, 14 Dec 2026). */
  const lessonOn = () => !!(G.Lesson && G.Lesson.on && G.Lesson.s && !(G.isPuzzle && G.isPuzzle()));
  const live = () => (kifuOn() ? G.kifu.state() : lessonOn() ? G.Lesson.s : Play.s);
  const idle = () => !kifuOn() && !lessonOn() && (!Play.s || Play.phase !== 'play' || G.playSilent() || !!G.boardMode());
  const viewer = () => (kifuOn() ? 0 : G.Lesson && G.Lesson.on ? 0 : Play.human);
  /* Possible shapes are shown for the side to move when that is the learner (or anyone, in a famous game). */
  const showPossible = s => kifuOn() || (s.turn === Play.human && !Play.thinking);

  const toneOf = sh => SH.KINDS[sh.kind].tone;
  const groupOf = sh => (sh.potential ? 'next' : sh.color + '-' + toneOf(sh));
  const rerender = () => (kifuOn() ? G.renderKifu() : lessonOn() ? G.renderLesson() : G.renderPlay());
  let sel = 0, lastGroup = ''; /* the shape being explained (its number) and its group, for this position only */
  let panel = null; /* the chat row with the counts; changed in place, never added again (Boon, 18 Dec 2026) */

  function compute() {
    const s = live();
    if (!s) return null;
    const sig = sigOf(s) + (showPossible(s) ? '+' : '');
    if (cache && cache.sig === sig) return cache;
    const made = SH.scan(s.n, s.board), could = showPossible(s) ? SH.possible(E, s, s.turn, 3) : [];
    const list = made.slice().sort((a, b) => rank(a) - rank(b)).concat(could).map((sh, k) => Object.assign(sh, { label: k + 1 }));
    cache = { sig, list, n: s.n };
    sel = 0; lastGroup = '';
    if (settings.shapes) setTimeout(() => drawPanel(true), 0); /* the counts follow the board */
    return cache;
  }

  /* What renderPlay, the lesson and the Kifu view hand to the board, or null when the tab is off or the board is busy elsewhere.
     Each shape is a number in a circle (Boon, 18 Dec 2026): the circle the colour of the stones, the number the colour of its
     kind (green good, blue neutral, orange weak point, red bad). Only the shape being explained is drawn in full (box). */
  function marks() {
    if (!settings.shapes || idle()) return null;
    const c = compute();
    if (!c) return null;
    return c.list.map(sh => ({ pts: sh.pts, rgb: RGB[toneOf(sh)], dashed: !!sh.potential, label: sh.label, move: sh.potential ? sh.move : -1, side: sh.color, box: sh.label === sel }));
  }

  /* Explain shape number `label` (0: none) in the panel's last line and draw it on the board. */
  function select(label) {
    const c = compute();
    if (!c) return;
    sel = label && c.list.some(x => x.label === label) ? label : 0;
    rerender(); drawPanel(false);
    if (G.syncBar) G.syncBar();
  }
  const first = test => { const c = compute(), sh = c && c.list.find(test); if (sh) select(sh.label); };
  /* The arrows under the board step from shape to shape while one is being explained. True when the step was used. */
  function step(d) {
    if (!sel || !settings.shapes || idle()) return false;
    const c = compute(), next = sel + d;
    if (c && next >= 1 && next <= c.list.length) select(next);
    return true;
  }
  const touring = () => (sel && settings.shapes && !idle() && cache ? { first: sel <= 1, last: sel >= cache.list.length } : null);

  const link = (text, run) => {
    const b = Object.assign(document.createElement('button'), { type: 'button', className: 'inlineLink link', textContent: text });
    b.addEventListener('click', e => { e.stopPropagation(); run(); });
    return b;
  };
  const sideName = c => T(c === 1 ? 'black' : 'white');
  /* The counts (Boon, 18 Dec 2026: "just numbers and significance", no list), each a link to its first shape; under them the
     shape being explained. moved: the board changed, so the row moves to the end of the chat (still one row). */
  function drawPanel(moved) {
    const c = settings.shapes && !idle() ? compute() : null, s = live();
    if (!c || !s) { if (panel) panel.remove(); panel = null; return; }
    if (!panel || !panel.isConnected) { panel = Object.assign(document.createElement('div'), { className: 'msg shapePanel' }); G.chatShow(panel); }
    else if (moved && panel.parentNode) panel.parentNode.append(panel);
    panel.textContent = '';
    const made = c.list.filter(x => !x.potential), could = c.list.filter(x => x.potential), named = new Set();
    panel.append(Object.assign(document.createElement('strong'), { textContent: made.length ? T('sum-head', { count: made.length }) : T('sum-none') }));
    for (const side of [1, 2]) {
      const mine = made.filter(x => x.color === side);
      if (!mine.length) continue;
      const row = document.createElement('div');
      row.append(link(T('sum-side', { side: sideName(side) }), () => first(x => !x.potential && x.color === side)), ' ');
      ['good', 'neutral', 'weak', 'bad'].forEach(tone => {
        const k = mine.filter(x => toneOf(x) === tone).length;
        if (!k) return;
        if (row.childNodes.length > 2) row.append(', ');
        row.append(link(T((k === 1 ? 'count1.' : 'count.') + tone, { count: k }) + (named.has(tone) ? '' : ' ' + T('colour.' + tone)), () => first(x => groupOf(x) === side + '-' + tone)));
        named.add(tone);
      });
      panel.append(row);
    }
    if (could.length) {
      const row = document.createElement('div');
      row.append(T('sum-next') + ' ', link(T(could.length === 1 ? 'sum-next-1' : 'sum-next-n', { count: could.length }), () => first(x => x.potential)));
      panel.append(row);
    }
    const sh = sel && c.list.find(x => x.label === sel), now = document.createElement('div');
    now.className = 'shapeNow';
    if (sh) {
      const g = groupOf(sh), inGroup = c.list.filter(x => groupOf(x) === g), K = SH.KINDS[sh.kind];
      const gname = sh.potential ? T('group-next') : T('group', { side: sideName(sh.color), tones: T('tones.' + toneOf(sh)) });
      const lines = [];
      if (lastGroup && lastGroup !== g) lines.push(T('now-group', { group: gname })); /* the arrows reached another group */
      lines.push(T('now', { group: gname, k: inGroup.indexOf(sh) + 1, count: inGroup.length, label: sh.label, line: SH.describe(s.n, sh, viewer(), true) }), K.more);
      lastGroup = g;
      now.textContent = lines.join('\n');
    } else now.textContent = c.list.length ? T('sum-tip') : '';
    panel.append(now);
    if (G.syncBar) G.syncBar();
  }

  /* A tap on a stone that is part of a marked shape explains that shape (an empty point still plays a move).
     Returns true when the tap was used for this. */
  function tap(i) {
    if (!settings.shapes || idle()) return false;
    const s = live(), c = compute();
    if (!s || !c || !s.board[i]) return false;
    const hit = c.list.filter(sh => !sh.potential && sh.stones.includes(i));
    if (!hit.length) { if (sel) { select(0); return true; } return false; }
    const at = hit.findIndex(sh => sh.label === sel); /* tapping again moves to the next shape on that stone, then stops */
    select(at < 0 ? hit[0].label : at + 1 < hit.length ? hit[at + 1].label : 0);
    return true;
  }

  function syncButton() {
    const b = $('#btnShapes'), on = !!settings.shapes, silent = G.playSilent() && !lessonOn() && !kifuOn();
    b.disabled = silent; b.hidden = silent; /* Play mode shows neither tab at all (Boon, 14 Dec 2026) */
    b.setAttribute('aria-pressed', String(on && !silent));
    b.title = T(silent ? 'tab-silent' : on ? 'tab-on' : 'tab-off');
  }
  $('#btnShapes').addEventListener('click', () => {
    settings.shapes = !settings.shapes; saveSettings(); syncButton();
    if (settings.shapes && idle()) { toast(T('toast-idle')); return; }
    cache = null; sel = 0;
    rerender(); drawPanel(true);
    if (G.syncBar) G.syncBar();
    if (!settings.shapes) toast(T('toast-hidden'));
  });
  syncButton();

  /* Hovering over a shape's number on the board (board.js) pops up what that shape is and what it means. */
  /* A tap on a number explains that shape; a second tap stops. */
  G.playView.onShapeTap = label => select(label === sel ? 0 : label);
  G.playView.onShapeHover = (label, x, y) => {
    const c = cache, s = live(), sh = label && c && c.list.find(z => z.label === label);
    G.placeTip(sh && s ? `${sh.label}. ${SH.describe(s.n, sh, viewer(), true)}\n${SH.KINDS[sh.kind].text}` : '', x, y);
  };

  Object.assign(G, { shapeMarks: marks, shapeTap: tap, syncShapesTab: syncButton, shapeStep: step, shapeTouring: touring });
})();
