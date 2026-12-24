/* Go Coach — "How to use the app": the tour, which highlights parts of the screen with a short explanation, and afterwards the
   same explanations as a small tip when a mouse rests on a button, or a finger presses and holds it.
   "tour" opens a menu in the middle of the screen (Boon, 24 Dec 2026): Overview, Puzzles, Play or Coach. The Overview shows the
   title bar, then turns the three modes on one after another, each with a Details button for that mode's own tour. A mode's tour
   returns to where it was opened: the menu, or the same stop of the Overview. Only the menu and the Overview have Exit. Nothing
   moves on by itself. The player's own mode (or puzzle) comes back whenever the menu shows and when the tour ends.
   Parts that are hidden at the moment (such as the win-chance bar before it has a reading) are skipped. */
(() => {
  'use strict';
  const G = window.GC;
  const { $ } = G;
  const { T } = window.GoText;

  /* key: the step's name in docs/text/en/tour.md, which holds its title (key.title) and explanation (key.text).
     sel: one selector, or several to highlight together. at: where the explanation goes, if not beside the highlight.
     hover: false where a tip would get in the way. view: the mode an Overview stop turns on; its Details button opens that tour.
     part: the tour it belongs to; 'tip' is a tip only. */
  const PARTS = ['overview', 'puzzles', 'play', 'coach'];
  const NAMES = '.userName, .userGrade, .userStreak'.split(', ');
  const STEPS = [
    { part: 'overview', key: 'bar', sel: NAMES.concat('#btnFlag', '#btnRefresh', '#btnSettings'), hover: false },
    { part: 'overview', key: 'see-puzzles', sel: '.titleBox', at: '#lessonBar', hover: false, view: 'puzzles' },
    { part: 'overview', key: 'see-play', sel: '#controls', hover: false, view: 'play' },
    { part: 'overview', key: 'see-coach', sel: '#controls', hover: false, view: 'coach' },
    { part: 'puzzles', key: 'title', sel: '.titleBox' },
    { part: 'puzzles', key: 'puzzle-name', sel: '#whoTurn', hover: false },
    { part: 'puzzles', key: 'puzzle-board', sel: '.boardWrap', hover: false },
    { part: 'puzzles', key: 'puzzle-arrows', sel: '#puzzleBar' },
    { part: 'puzzles', key: 'puzzle-buttons', sel: '.quick', hover: false },
    { part: 'puzzles', key: 'puzzle-rank', sel: NAMES, hover: false },
    { part: 'puzzles', key: 'puzzle-back', sel: '#btnLBack' },
    { part: 'play', key: 'board', sel: '.boardWrap', hover: false },
    { part: 'play', key: 'whoturn', sel: '#whoTurn' },
    { part: 'play', key: 'prisoners', sel: '#capsInfo' },
    { part: 'play', key: 'arrows', sel: ['#btnUndoArrow', '#btnRedoArrow'] },
    { part: 'play', key: 'mode', sel: '#btnMode' },
    { part: 'play', key: 'pass', sel: '#btnPass' },
    { part: 'play', key: 'resign', sel: '#btnResign' },
    { part: 'play', key: 'save', sel: '#btnSave' },
    { part: 'play', key: 'new', sel: '#btnNew' },
    { part: 'play', key: 'setup', sel: '#btnSetup' },
    { part: 'coach', key: 'coachon', sel: '#btnMode', hover: false },
    { part: 'coach', key: 'ahead', sel: '#posInfo' },
    { part: 'coach', key: 'hint', sel: '#btnHint' },
    { part: 'coach', key: 'analyse', sel: '#btnAnalyse' },
    { part: 'coach', key: 'territory', sel: '#btnTerr' },
    { part: 'coach', key: 'shapes', sel: '#btnShapes' },
    { part: 'coach', key: 'chat', sel: '.chatLog', hover: false },
    { part: 'coach', key: 'chatsize', sel: '#btnChatSize' },
    { part: 'coach', key: 'ask', sel: '.chatInput', hover: 'mouse' }, /* a tip when the mouse rests on it; on a phone, holding the box is for typing */
    { part: 'coach', key: 'clear', sel: '#btnClear' },
    { part: 'coach', key: 'send', sel: '.chatForm button[type="submit"]' },
    { part: 'tip', key: 'flag', sel: '#btnFlag' },
    { part: 'tip', key: 'settings', sel: '#btnSettings' }
  ];
  for (const s of STEPS) { s.title = T(`tour.${s.key}.title`); s.text = T(`tour.${s.key}.text`); }

  const list = s => (Array.isArray(s.sel) ? s.sel : [s.sel]);
  const elems = s => list(s).map(q => document.querySelector(q)).filter(e => e && e.offsetParent !== null && e.getBoundingClientRect().width > 0);
  /* The rectangle around all of a step's parts. */
  function rectOf(es) {
    const rs = es.map(e => e.getBoundingClientRect());
    const l = Math.min(...rs.map(r => r.left)), t = Math.min(...rs.map(r => r.top));
    return { left: l, top: t, right: Math.max(...rs.map(r => r.right)), bottom: Math.max(...rs.map(r => r.bottom)) };
  }
  const mk = (tag, cls) => { const e = document.createElement(tag); e.className = cls; return e; };
  /* Puts a tip next to rectangle r: below it if there is room, otherwise above, and always inside the screen. */
  function placeTip(tip, r) {
    const vw = window.innerWidth, vh = window.innerHeight, w = Math.min(340, vw - 24);
    tip.style.width = w + 'px';
    const h = tip.offsetHeight;
    let top = r.bottom + 12;
    if (top + h > vh - 12) top = r.top - h - 12;
    if (top < 12) top = Math.max(12, Math.min(vh - h - 12, (r.top + r.bottom) / 2 - h / 2));
    tip.style.top = top + 'px';
    tip.style.left = Math.max(12, Math.min(vw - w - 12, (r.left + r.right) / 2 - w / 2)) + 'px';
  }

  /* ---------- the modes: each tour shows its own mode, and the player's own comes back afterwards ---------- */
  let was = null, wanted = Promise.resolve();
  function remember() {
    was = { mode: G.settings.mode, puzzles: G.gcMode.on, chips: [...$('.quick').childNodes] };
  }
  async function apply(view, own) {
    if (view === 'puzzles') { if (!G.gcMode.on) await G.gcMode.preview(); }
    else {
      if (G.gcMode.on) G.exitLesson(true);
      if (G.settings.mode !== view) G.setCoachMode(view, true);
    }
    if (own) { /* the player's own again: also their Play or Coach mode behind a puzzle, and the chat's suggestions */
      if (own.puzzles && G.settings.mode !== own.mode) { G.settings.mode = own.mode; G.saveSettings(); }
      if (!own.puzzles) $('.quick').replaceChildren(...own.chips);
    }
  }
  /* One change at a time, in order: a puzzle takes a moment to open, and must not open after the tour has moved on. */
  const see = view => (wanted = wanted.then(() => apply(view)).catch(() => {}));
  const restore = () => { const own = was; return (wanted = wanted.then(() => apply(own.puzzles ? 'puzzles' : own.mode, own)).catch(() => {})); };

  /* ---------- the tour ---------- */
  let shade = null, ring = null, tip = null, part = null, steps = [], idx = 0, from = null, turn = 0;
  const touring = () => document.body.classList.contains('touring');
  function build() {
    shade = mk('div', 'tourShade'); ring = mk('div', 'tourRing'); tip = mk('div', 'tourTip');
    tip.setAttribute('role', 'dialog'); tip.setAttribute('aria-live', 'polite');
    document.body.append(shade, ring, tip);
  }
  const button = (name, f, cls) => {
    const b = mk('button', cls || ''); b.type = 'button'; b.textContent = T('tour.' + name); b.dataset.tour = name;
    b.onclick = e => { e.stopPropagation(); f(); };
    return b;
  };
  /* Back and Next are triangles, like Undo and Redo under the board (Boon, 24 Dec 2026); the word is for screen readers. */
  const arrow = (name, f, way) => { const b = button(name, f, 'tri ' + way); b.ariaLabel = b.title = b.textContent; b.textContent = ''; return b; };
  /* Goes to step i, or in direction d past it when it is hidden at the moment. */
  async function go(i, d = 1) {
    const mine = ++turn, s = steps[i];
    if (!s) return i < 0 ? undefined : back();
    if (s.view) { await see(s.view); if (mine !== turn || !touring()) return; }
    if (!elems(s).length) return go(i + d, d);
    idx = i; draw();
  }
  const more = d => { for (let i = idx + d; steps[i]; i += d) if (steps[i].view || elems(steps[i]).length) return true; return false; };
  function draw() {
    const s = steps[idx], es = elems(s), over = part === 'overview';
    if (!es.length) return;
    es[0].scrollIntoView({ block: 'nearest' });
    const r = rectOf(es), pad = 6;
    Object.assign(ring.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.right - r.left + 2 * pad + 'px', height: r.bottom - r.top + 2 * pad + 'px' });
    const h = mk('strong', 'tourTitle'); h.textContent = s.title;
    const p = mk('p', 'tourText'); p.textContent = s.text;
    const bar = mk('div', 'tourBar');
    const count = mk('span', 'tourCount'); count.textContent = T('tour.count', { name: T('tour.part.' + part), n: idx + 1, total: steps.length });
    const onward = more(1);
    bar.append(count);
    if (more(-1)) bar.append(arrow('back', () => go(idx - 1, -1), 'back'));
    if (onward) bar.append(arrow('next', () => go(idx + 1), 'fwd'));
    if (over && !onward) bar.append(button('finish', back, 'primary'));
    bar.append(over ? button('exit', end) : button('return', back, onward ? '' : 'primary'));
    tip.replaceChildren(h, p);
    if (s.view) { const d = mk('div', 'tourMore'); d.append(button('details', () => run(s.view, idx))); tip.append(d); }
    tip.append(bar);
    const at = s.at && document.querySelector(s.at);
    if (!at || at.offsetParent === null) return placeTip(tip, r);
    placeTip(tip, at.getBoundingClientRect());
    /* No room under it (a phone): the bottom of the screen, so the board stays in view. */
    const low = window.innerHeight - tip.offsetHeight - 12;
    if (at.getBoundingClientRect().bottom + 12 > low) tip.style.top = Math.max(12, low) + 'px';
  }
  function open() {
    if (G.pageOpen && G.pageOpen()) G.closePage();
    if (document.body.classList.contains('chatBig')) $('#btnChatSize').click();
    if (!shade) build();
    if (!touring()) remember();
    document.body.classList.add('touring');
  }
  /* Starts a tour. fromStop: the Overview's stop whose Details button opened it. */
  async function run(name, fromStop = null, at = 0) {
    const mine = ++turn;
    if (name !== 'overview') await see(name);
    if (mine !== turn || !touring()) return;
    part = name; from = fromStop; steps = STEPS.filter(s => s.part === name);
    document.body.classList.remove('tourChoosing');
    document.body.classList.toggle('tourLight', name === 'overview'); /* less dark, so the mode turned on can be seen */
    return go(at);
  }
  /* The end of a tour, or its Return button: back to the Overview's stop it was opened from, otherwise to the menu. */
  function back() { if (from !== null) run('overview', null, from); else { restore(); choose(); } }
  /* "tour": the menu, in the middle of the screen. */
  function choose() {
    ++turn; steps = []; part = null; from = null;
    document.body.classList.remove('tourLight');
    document.body.classList.add('tourChoosing'); /* no ring: the whole screen is darkened */
    const h = mk('strong', 'tourTitle'); h.textContent = T('tour.choose.title');
    const p = mk('p', 'tourText'); p.textContent = T('tour.choose.text');
    const choices = mk('div', 'tourChoices'), bar = mk('div', 'tourBar');
    for (const name of PARTS) choices.append(button('part.' + name, () => run(name)));
    bar.append(button('exit', end));
    tip.replaceChildren(h, p, choices, bar);
    const vw = window.innerWidth, vh = window.innerHeight;
    placeTip(tip, { left: vw / 2, right: vw / 2, top: vh / 3, bottom: vh / 3 });
  }
  /* What was asked: "overview tour", "puzzles tour", "play tour" or "coach tour" go straight to that tour ("app tour" is the
     Overview); anything else opens the menu. The tour turns the modes on, so it runs from your own game or from Puzzles only. */
  function start(q) {
    if (G.boardMode() && !G.gcMode.on) return G.say(T('tour.busy'));
    if (G.Play.thinking) return G.say(T('app.busy-thinking'));
    const m = /^(app|overview|puzzles?|play|coach) tour\b/.exec(String(q || '').toLowerCase().trim());
    open();
    if (!m) return choose();
    run(m[1] === 'app' ? 'overview' : m[1] === 'puzzle' ? 'puzzles' : m[1]);
  }
  function end() {
    ++turn; steps = [];
    document.body.classList.remove('touring', 'tourChoosing', 'tourLight');
    restore();
    const mouse = window.matchMedia && window.matchMedia('(hover: hover)').matches;
    G.say(T(mouse ? 'tour.end-mouse' : 'tour.end-touch'));
  }
  document.addEventListener('keydown', e => {
    if (!touring()) return;
    if (e.key === 'Escape') { if (steps.length && part !== 'overview') back(); else end(); }
    else if (!steps.length) return;
    else if (e.key === 'ArrowRight') { if (more(1)) go(idx + 1); }
    else if (e.key === 'ArrowLeft') { if (more(-1)) go(idx - 1, -1); }
  });
  window.addEventListener('resize', () => { if (touring()) { if (steps.length) draw(); else if (document.body.classList.contains('tourChoosing')) choose(); } });

  /* ---------- tips: a mouse resting on a button, or a finger pressing and holding it ---------- */
  let hint = null, hintFor = null, hintTimer = 0, savedTitle = null;
  const stepFor = (target, touch) => {
    for (const s of STEPS) {
      if (s.hover === false || (touch && s.hover === 'mouse')) continue;
      for (const q of list(s)) { const e = target.closest && target.closest(q); if (e) return { s, e }; }
    }
    return null;
  };
  function hideHint() {
    clearTimeout(hintTimer);
    if (hint) hint.hidden = true;
    if (hintFor && savedTitle !== null) hintFor.setAttribute('title', savedTitle);
    hintFor = null; savedTitle = null;
  }
  function showHint(f) {
    if (!hint) { hint = mk('div', 'tourHint'); hint.setAttribute('role', 'tooltip'); document.body.append(hint); }
    hint.innerHTML = '';
    const h = mk('strong', 'tourTitle'); h.textContent = f.s.title;
    const p = mk('p', 'tourText'); p.textContent = f.s.text;
    hint.append(h, p); hint.hidden = false;
    placeTip(hint, f.e.getBoundingClientRect());
  }

  /* Mouse: the tip appears after a short rest and goes when the mouse leaves. */
  document.addEventListener('pointerover', e => {
    if (e.pointerType !== 'mouse' || touring()) return;
    const f = stepFor(e.target);
    if (!f || f.e === hintFor) return;
    hideHint();
    hintFor = f.e;
    /* The button's own browser tooltip would repeat this, so it is set aside while the tip shows. */
    if (f.e.hasAttribute('title')) { savedTitle = f.e.getAttribute('title'); f.e.removeAttribute('title'); }
    hintTimer = setTimeout(() => showHint(f), 450);
  });
  document.addEventListener('pointerout', e => {
    if (e.pointerType === 'mouse' && hintFor && !(e.relatedTarget && hintFor.contains(e.relatedTarget))) hideHint();
  });

  /* Touch: press and hold a button for half a second to see its tip. Letting go then does not press the button.
     The tip stays for a few seconds, or until the next touch. */
  let hold = 0, held = false, startX = 0, startY = 0;
  const cancelHold = () => { clearTimeout(hold); hold = 0; };
  document.addEventListener('pointerdown', e => {
    hideHint();
    held = false;
    if (e.pointerType === 'mouse' || touring()) return;
    const f = stepFor(e.target, true);
    if (!f) return;
    startX = e.clientX; startY = e.clientY;
    hold = setTimeout(() => {
      hold = 0; held = true;
      hintFor = f.e; showHint(f);
      hintTimer = setTimeout(hideHint, 4000);
    }, 500);
  }, true);
  document.addEventListener('pointermove', e => { if (hold && Math.hypot(e.clientX - startX, e.clientY - startY) > 10) cancelHold(); }, true);
  document.addEventListener('pointerup', cancelHold, true);
  document.addEventListener('pointercancel', cancelHold, true);
  document.addEventListener('click', e => { if (held) { held = false; e.preventDefault(); e.stopPropagation(); } }, true);
  document.addEventListener('contextmenu', e => { if (held || hold) e.preventDefault(); }, true);

  Object.assign(G, { startTour: start });
})();
