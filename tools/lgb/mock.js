/* Live Go Board: changes being tried for Go Coach (the mock-up, docs/decisions.md). Each change here is to be built into
   Go Coach properly once Boon is happy with it, and then removed from this file.
   1. (Boon, 28 Nov 2026) Three modes only: Play, Coach and Puzzles. Game mode (the board panel full screen with the board on
      it) is gone: the board's expand arrow shows only while a page such as "Why Play Go?" is open, and the full screen ends
      when the page closes. */
(() => {
  'use strict';
  const G = window.GC;
  const css = document.createElement('style');
  css.textContent = 'body:not(.paging) #btnBoardSize { display: none !important; }';
  document.head.append(css);
  /* (29 Nov 2026) claude.ai's own page frame pads the top and bottom by the phone's safe areas, and Go Coach's body does the
     same, so on a phone the page was taller than the screen and the message box sat below it. The frame's padding is removed. */
  css.textContent += ' :root { padding: 0 !important; }';
  new MutationObserver(() => {
    if (!document.body.classList.contains('paging') && G.boardBig && G.boardBig()) G.setBoardBig(false);
  }).observe(document.body, { attributes: true, attributeFilter: ['class'] });

  /* 2. (Boon, 28 Nov 2026) The game buttons in this order: the mode switch, Pass, Resign, Analyse, Save, then New and Set up.
        New and Set up are kept together, so when the row wraps they go to the second row as a pair. */
  const bar = document.getElementById('controls');
  const id = x => document.getElementById(x);
  if (bar) {
    const pair = document.createElement('span');
    pair.className = 'btnPair';
    pair.append(id('btnNew'), id('btnSetup'), id('btnSCancel'));
    bar.append(id('btnMode'), id('btnPass'), id('btnUndo'), id('btnRedo'), id('btnResign'), id('btnAnalyse'), id('btnSave'), pair);
    css.textContent += ' .btnPair { display: inline-flex; gap: 10px; flex: 0 0 auto; }';
  }

  /* 3. (Boon, 28 Nov 2026) A Clear button in the middle of the row under the board (the Shapes and Territory row): it clears
        the board for a new game with the same settings (size, handicap, colour), without the New game box. A slip would lose
        the game, so the first tap asked "Sure?" (removed, see below). Shown only in an ordinary game: not
        in a famous game or while exploring a move (lessons, puzzles and the teacher hide the whole row already). */
  /* 4. (Boon, 28 Nov 2026) The message row under the chat was larger than the rest (16px against the chat's 15.2px and the
        buttons' 13.6px). Its typing and placeholder now match the chat text (--text), and Clear and Send match the other
        buttons (.85rem). Note for Go Coach: on an iPhone, a typing box under 16px makes Safari zoom in when tapped. */
  /* (29 Nov 2026) The rule above never took effect: style.css comes after this style and its "font: inherit" won, so the box
     stayed at 16px. Now with #chat in front, so it wins, and at the buttons' size (.85rem), as Boon asked. */
  css.textContent += ' #chat .chatInput { font-size: .85rem; } .chatForm button { font-size: .85rem; }';

  const row = document.getElementById('boardBar');
  if (row) {
    const clear = document.createElement('button');
    clear.type = 'button'; clear.className = 'tab'; clear.id = 'btnClearBoard'; clear.textContent = 'Clear';
    clear.title = 'Clear the board for a new game with the same settings';
    row.lastElementChild.before(clear);
    row.style.position = 'relative';
    css.textContent += ' #btnClearBoard { position: absolute; left: 50%; transform: translateX(-50%); }';
    /* (Boon, 29 Nov 2026) No "Sure?": Clear clears at once, and Undo brings the cleared game back (until a move of yours is
       played in the new game, or another game starts). */
    let stash = null;
    clear.addEventListener('click', () => {
      const P = G.Play;
      const rec = P.s && P.s.moves.length ? G.gameRecord() : null;
      G.startNewGame();
      stash = rec ? { rec, game: G.Play.s } : null;
      G.renderPlay();
    });
    const canBack = () => { const P = G.Play; return !!(stash && P.s === stash.game && P.phase === 'play' && !P.s.moves.some(m => m.c === P.human)); };
    const undo = G.undoMove;
    G.undoMove = () => {
      if (!canBack() || G.Play.s.moves.length) return undo();
      G.store(G.KEY.game, stash.rec); stash = null;
      G.restoreGame();
    };
    document.getElementById('btnUndo').onclick = () => G.undoMove();
    /* Undo is normally greyed out on an empty board; it stays on while the cleared game can come back. */
    document.addEventListener('gc:play-changed', () => setTimeout(() => { if (canBack()) document.getElementById('btnUndo').disabled = false; }, 0));
    const show = () => { clear.hidden = !!((G.kifu && G.kifu.on) || (G.exploring && G.exploring.on) || (G.setupOn && G.setupOn())); };
    new MutationObserver(show).observe(row, { attributes: true, subtree: true, attributeFilter: ['hidden'] });
    document.addEventListener('click', () => setTimeout(show, 0), true);
    show();
  }
  /* 5. (Boon, 28 Nov 2026) Play mode: the chat panel becomes the moves panel. In your own game in Play mode, the chat's
        messages are hidden and the panel lists every move in two columns, Black then White, numbered (a tap goes back or forward to that
        move, as on the Computer panel). The message row stays: sending a message or Analyse brings the chat back until the
        next move is played ("Show chat" was removed, Boon, 28 Nov 2026). Coach mode, lessons, puzzles, famous games and Set up keep the chat. */
  const log = document.querySelector('#chat .chatLog');
  if (log) {
    const box = document.createElement('div');
    box.id = 'lgbMoves'; box.className = 'chatLog lgbMoves';
    const head = document.createElement('div'); head.className = 'lgbMovesHead';
    const title = document.createElement('span'); title.className = 'computerHead'; title.textContent = 'Moves:';
    const list = document.createElement('ol'); list.className = 'computerLog';
    head.append(title); box.append(head, list); log.before(box);
    css.textContent += ' body:not(.lgbMovesOn) #lgbMoves { display: none; } body.lgbMovesOn #chat .chatLog:not(#lgbMoves) { display: none; }' +
      ' #lgbMoves { display: flex; flex-direction: column; } #lgbMoves .computerLog { display: grid; grid-template-columns: 1fr 1fr; column-gap: 12px; align-content: start; }' +
      ' #lgbMoves .colHead { font-weight: 600; padding: 1px 4px; color: var(--mute); } #lgbMoves .wide { grid-column: 1 / -1; }' +
      ' .lgbMovesHead { display: flex; justify-content: space-between; align-items: center; padding-right: 30px; }';
    const E = G.E;
    let showChat = false, seen = -1;
    const ownGame = () => { const P = G.Play; return !!(P && P.s) && !(G.Lesson && G.Lesson.on) && !(G.teaching && G.teaching.on) &&
      !(G.exploring && G.exploring.on) && !(G.kifu && G.kifu.on) && !(G.setupOn && G.setupOn()) && !(G.courseOn && G.courseOn()); };
    const line = () => { const P = G.Play, out = P.s.moves.slice(); for (let r = P.redo.length - 1; r >= 0; r--) out.push(...P.redo[r]); return out; };
    function paint() {
      const P = G.Play;
      if (P && P.s && P.s.moves.length !== seen) { seen = P.s.moves.length; showChat = false; }
      const on = (G.settings.mode || 'play') !== 'coach' && ownGame() && !showChat;
      document.body.classList.toggle('lgbMovesOn', on);
      if (!on) return;
      const s = P.s, all = line(), now = s.moves.length, canJump = P.phase === 'play';
      list.textContent = '';
      let cur = null;
      /* Two columns, Black then White (Boon, 28 Nov 2026): a row for each Black move with White's reply beside it; a White
         move with no Black move before it in its row (a handicap game starts with White) gets an empty Black cell. */
      const who = c => (c === 1 ? 'Black' : 'White') + (c === P.human && !P.both ? ' (you)' : '');
      for (const c of [1, 2]) { const h = document.createElement('li'); h.className = 'colHead'; h.textContent = who(c); list.append(h); }
      let col = 0; /* the column the next cell goes in: 0 Black, 1 White */
      all.forEach((m, k) => {
        const want = m.c === 1 ? 0 : 1;
        if (want !== col) { list.append(document.createElement('li')); col = 1 - col; }
        const li = document.createElement('li'), b = document.createElement('button');
        b.type = 'button'; b.disabled = !canJump;
        b.textContent = (k + 1) + '. ' + (m.i < 0 ? 'pass' : E.coord(s.n, m.i));
        b.title = 'Go to move ' + (k + 1);
        if (k >= now) li.className = 'later';
        b.addEventListener('click', () => G.jumpTo(all.slice(0, k + 1)));
        li.append(b); list.append(li);
        col = 1 - col;
        if (k < now) cur = li;
      });
      if (cur) cur.classList.add('now');
      if (!all.length) { const li = document.createElement('li'); li.className = 'note wide'; li.textContent = 'No moves yet.'; list.append(li); }
      if (P.thinking && P.phase === 'play' && s.turn !== P.human && !P.both) { const li = document.createElement('li'); li.className = 'note wide'; li.textContent = 'Computer thinking…'; list.append(li); cur = li; }
      if (cur) list.scrollTop = Math.max(0, cur.offsetTop + cur.offsetHeight - list.clientHeight + 4);
    }
    const chatBack = () => { showChat = true; paint(); };
    document.querySelector('#chat .chatForm').addEventListener('submit', chatBack, true);
    document.getElementById('btnAnalyse').addEventListener('click', chatBack, true);
    document.addEventListener('gc:play-changed', () => setTimeout(paint, 0));
    document.addEventListener('gc:chat-changed', () => setTimeout(paint, 0));
    document.getElementById('btnMode').addEventListener('click', () => setTimeout(paint, 0));
    paint();
  }
  /* 6. (Boon, 29 Nov 2026) Coach mode reacts to every move you make. Go Coach's own verdict needs the coach's analysis to have
        finished before you moved; when it has not (you moved quickly, or the analysis was skipped), the coach now says what
        your move does instead, so no move goes without a word. Play mode stays silent (CLAUDE.md rule 8). */
  const P = G.Play, CM = window.GoCommentary, E2 = G.E;
  let tapAt = 0, reacted = false, count = P && P.s ? P.s.moves.length : 0, game = P && P.s;
  const board = document.getElementById('playBoard');
  if (board) board.addEventListener('click', () => { tapAt = Date.now(); }, true);
  const verdict = G.coachVerdict;
  G.coachVerdict = (prev, i) => { const v = verdict(prev, i); if (v) reacted = true; return v; };
  const plain = () => !(G.Lesson && G.Lesson.on) && !(G.teaching && G.teaching.on) && !(G.exploring && G.exploring.on) &&
    !(G.kifu && G.kifu.on) && !(G.setupOn && G.setupOn()) && !P.both && !P.guided;
  document.addEventListener('gc:play-changed', () => {
    if (!P.s) return;
    const k = P.s.moves.length, s = P.s, fresh = s === game && k === count + 1;
    game = s; count = k;
    if (!fresh || Date.now() - tapAt > 1500 || G.settings.mode !== 'coach' || !plain()) return;
    const m = s.moves[k - 1];
    if (!m || m.c !== P.human || m.i < 0) return;
    reacted = false;
    setTimeout(() => {
      if (reacted || P.s !== s) return;
      try { G.say('**Your move:**\n' + CM.render(CM.describeMove(E2, E2.stateAt(s, k - 1), m.i, m.c, P.human), { bullets: 2 })); } catch (e) {}
    }, 0);
  });

  /* 7. (Boon, 29 Nov 2026) The suggested moves A to E: switching to Play mode takes them off the board, and switching back to
        Coach mode brings them back. In Play mode, Analyse (help when asked) still shows them. */
  let marksOff = (G.settings.mode || 'play') !== 'coach';
  const marks = G.anaMarks;
  G.anaMarks = () => (marksOff && G.settings.mode !== 'coach' ? {} : marks()); /* "Show suggestions" switches to Coach mode without the button */
  const modeBtn = document.getElementById('btnMode'), anaBtn = document.getElementById('btnAnalyse');
  if (modeBtn) modeBtn.addEventListener('click', () => { marksOff = G.settings.mode !== 'coach'; G.renderPlay(); });
  if (anaBtn) anaBtn.addEventListener('click', () => { marksOff = false; }, true);

  /* 8. (Boon, 29 Nov 2026) A Computer setting in Settings: the computer's rank, "Auto" or a rank from 30 kyu up to the
        strongest on the board size you play. Auto plays at your own Go Coach grade, so it follows you as your grade changes
        (a guest starts at 25 kyu). This is the computer's official rank, kept in settings.computer. The New game box opens at
        it and can choose another rank (or Auto) for that one game only: it never changes the Settings choice (Boon, 29 Nov 2026). */
  const R = window.GoRank, TT = (k, v) => window.GoText.T(k, v);
  const AUTO = 'auto', AUTO_TEXT = 'Auto (at your grade)';
  const official = () => G.settings.computer || (/^\d+k$/.test(G.settings.level) ? G.settings.level : AUTO);
  if (!G.settings.computer) G.settings.computer = official(); /* first visit: the rank chosen before becomes the official one */
  const autoRank = n => Math.max(R.strongest(n), Math.min(R.WEAKEST, Math.round(G.grade ? G.grade.mine() : 25)));
  /* A game started on Auto gets its rank as it starts, before the computer's first move (renderPlay sends this at once). */
  document.addEventListener('gc:play-changed', () => { if (P.s && P.level === AUTO) P.level = autoRank(P.s.n) + 'k'; });
  const fill = (sel, n, val) => {
    sel.textContent = '';
    sel.add(new Option(AUTO_TEXT, AUTO));
    for (let k = R.WEAKEST; k >= R.strongest(n); k--) sel.add(new Option(TT('play.opt.rank', { kyu: k }), k + 'k'));
    sel.value = val === AUTO ? AUTO : Math.max(R.strongest(n), Math.min(R.WEAKEST, parseInt(val, 10) || autoRank(n))) + 'k';
  };
  const general = document.querySelector('#setDlg h3[data-t="screen.set-general"]');
  if (general) {
    const h = document.createElement('h3'); h.className = 'grp'; h.textContent = 'Computer';
    const box = document.createElement('div'); box.className = 'opt inline';
    const lab = document.createElement('label'); lab.className = 'lbl'; lab.htmlFor = 'setComputer'; lab.textContent = "Computer's rank:";
    const sel = document.createElement('select'); sel.id = 'setComputer';
    box.append(lab, sel); general.before(h, box);
    document.getElementById('btnSettings').addEventListener('click', () => fill(sel, G.settings.size, official()));
    sel.addEventListener('change', () => { G.settings.computer = G.settings.level = sel.value; G.saveSettings(); G.toast(sel.value === AUTO ? 'From your next game, the computer plays at your grade.' : 'From your next game, the computer plays at ' + TT('play.opt.rank', { kyu: parseInt(sel.value, 10) }) + '.', 3000); });
  }
  /* The New game box: the same choice, Auto included, for this game only. Its rank list is rebuilt when the board size changes. */
  const optLevel = document.getElementById('optLevel');
  let boxPick = null; /* the rank chosen in the box while it is open; null until the player picks one */
  const newBtn = document.getElementById('btnNew');
  if (newBtn) newBtn.addEventListener('click', () => { boxPick = null; }, true);
  if (optLevel) new MutationObserver(() => {
    const sel = optLevel.querySelector('select[name="level"]');
    if (!sel || sel.querySelector('option[value="auto"]')) return;
    const n = +((document.querySelector('input[name="size"]:checked') || {}).value || G.settings.size);
    fill(sel, n, boxPick || official());
    sel.addEventListener('change', () => { boxPick = sel.value; });
  }).observe(optLevel, { childList: true, subtree: true });
  /* Start: main.js stores the box's rank in settings.level and starts the game a moment later; once that game has its rank,
     settings.level goes back to the official rank, so the box's choice lasts for this game only. */
  const newForm = document.getElementById('newForm');
  if (newForm) newForm.addEventListener('submit', e => {
    if (e.submitter && e.submitter.value === 'start') setTimeout(() => { G.settings.level = official(); G.saveSettings(); }, 0);
  });
})();
