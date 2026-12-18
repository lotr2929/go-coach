/* Go Coach — the chat, move by move (Boon, 17 Dec 2026). One panel that works the same way all the time, in Play and Coach mode,
   in your own game and in lessons, puzzles and famous games:
   - The panel lists the moves played, one row each ("12. ● D4"). Tap the move to go back to it (your own game).
   - Whatever the coach said is kept inside the row of the move it followed (what you asked between moves 12 and 13 is in
     row 12). A row with something inside has a ▸; tap the row to open or close it. In Play mode the rows are just moves.
   - Only the answer to your latest instruction shows: something you type, or a move you play. Everything before folds into its
     row. The welcome shows once, at the start, then folds into the first row ("Start").
   - A move you went back to and played differently from has a +; open it for the moves tried there and tap one to follow it
     (the tree is play.js Play.tree, kept by movetree.js).
   It arranges what chatlog.js draws in the current session (.now); chatlog.js tags each message with where it was said
   (G.chatPlace). The history (earlier sessions) is unchanged. Look: panels.css; words: docs/text/en/moves.md. */
(() => {
  'use strict';
  const G = window.GC;
  const T = (k, v) => window.GoText.T('moves.' + k, v);
  const box = document.querySelector('#chat .chatLog');
  if (!box) return;

  /* Where the board is: which board (your game, a lesson, a famous game, …) and how many moves have been played on it. */
  function live() {
    const mode = G.boardMode(), L = G.Lesson;
    const s = mode === 'kifu' ? G.kifu.state() : mode === 'lesson' ? L.s : mode ? null : G.Play && G.Play.s;
    return { b: mode === 'lesson' ? 'lesson:' + L.idx : mode || 'game', s };
  }
  /* p: in your game, the moves that led here (points in base 36), so a message stays with its own line when the game branches. */
  /* Help, or anything that shows the welcome again, opens the Welcome row at the top of the game instead of saying it again
     (Boon, 17 Dec 2026: one Welcome, always at the top). False if there is no Welcome row to open (chatlog.js then says it). */
  G.chatOpenWelcome = () => {
    if (!box.querySelector('.now .msg[data-intro]')) return false;
    wantWelcome = true;
    later();
    return true;
  };
  G.chatPlace = () => {
    const p = live(), at = { b: p.b, k: p.s ? p.s.moves.length : 0 };
    if (p.b === 'game' && p.s) at.p = p.s.moves.map(m => (m.i + 1).toString(36)).join('.');
    return at;
  };

  const plain = t => String(t || '').replace(/\*\*/g, '').split('\n').map(x => x.trim()).find(x => x && !/^Coach \(/.test(x)) || '';
  const firstLine = items => { const c = items.find(x => x.n.classList.contains('coach')); return c ? plain(c.n.innerText || c.n.textContent).replace(/[.:]\s*$/, '').slice(0, 80) : ''; };
  const moveText = (n, m, num) => T('move', { num, point: m.i < 0 ? T('pass') : G.E.coord(n, m.i) });
  /* Your game's moves: those played and, after going back, the ones still ahead (redo). */
  const line = P => { const out = P.s.moves.slice(); for (let r = P.redo.length - 1; r >= 0; r--) out.push(...P.redo[r]); return out; };
  /* The column head for Black (c = 1) or White: "Black (you)", "White (KataGo)" or "White (rules engine)". */
  function who(P, c) {
    const kata = window.GoKata && window.GoKata.ready();
    const side = T((c === 1 ? 'black' : 'white') + (c === P.human && !P.both ? '-you' : ''));
    return c === P.human || P.both ? side : T(kata ? 'by-katago' : 'by-rules', { side });
  }
  /* The tree's node after the first k moves of `moves`, or null. */
  function nodeAt(tree, moves, k) {
    let node = tree;
    for (let q = 0; q < k && node; q++) node = node.k.find(c => c.i === moves[q].i);
    return node;
  }

  /* The puzzle on a board ('lesson:12'), or null. */
  const puzzleOf = b => { const m = /^lesson:(\d+)$/.exec(b || ''), L = m && G.LS && G.LS.list[+m[1]]; return L && L.puzzle ? L : null; };
  let chosen = new WeakMap(); /* a row's first message -> true (opened by a tap) or false (closed by a tap), until your next instruction */
  const chosenK = new Map(); /* the same for rows with nothing said, by board and move */
  let busy = false, lastOpen = null, lastAsk = null, seq = 0, wantWelcome = false;

  function organise() {
    const now = box.querySelector(':scope > .now');
    if (!now || busy) return;
    busy = true;
    const nodes = [];
    for (const c of [...now.children]) {
      if (c.classList.contains('mrow')) nodes.push(...c.querySelector(':scope > .mbody').children);
      else if (c.classList.contains('mhide')) nodes.push(...c.children);
      else if (!c.classList.contains('mnote') && !c.classList.contains('mcols')) nodes.push(c);
    for (let q = nodes.length - 1; q >= 0; q--) if (nodes[q].dataset && nodes[q].dataset.auto) nodes.splice(q, 1); /* a Welcome drawn here, not said */ /* our own notes and column heads are drawn afresh */
    }
    /* The order things were said in: rearranging into rows changes the page's order, so each message keeps its first place. */
    for (const n of nodes) if (n.dataset && n.dataset.seq == null) n.dataset.seq = ++seq;
    nodes.sort((x, y) => (+(x.dataset && x.dataset.seq) || 0) - (+(y.dataset && y.dataset.seq) || 0));
    let stamp = null;
    const tail = [], msgs = [];
    const first = nodes.find(n => n.dataset && n.dataset.b != null);
    let at = { b: first ? first.dataset.b : 'game', k: 0 }; /* the welcome, said before any move, goes with what follows */
    for (const n of nodes) {
      if (n.classList.contains('branches')) continue;
      if (n.classList.contains('stamp')) { stamp = n; continue; }
      if (n.classList.contains('busy')) { tail.push(n); continue; }
      if (n.dataset && n.dataset.b != null) at = { b: n.dataset.b, k: +n.dataset.k, p: n.dataset.p };
      msgs.push({ n, b: at.b, k: at.k, p: n.dataset && n.dataset.p != null ? n.dataset.p : at.p });
    }
    /* Consecutive messages on the same board make a segment; your own game's last segment lists all its moves. */
    const segs = [];
    for (const m of msgs) {
      if (!segs.length || segs[segs.length - 1].b !== m.b) segs.push({ b: m.b, items: [] });
      segs[segs.length - 1].items.push(m);
    }
    const P = G.Play, p = live(), own = !G.boardMode() && P && P.s;
    if (own && (!segs.length || segs[segs.length - 1].b !== 'game')) segs.push({ b: 'game', items: [] });
    /* What is open: the answer to the latest instruction, i.e. what came after the last thing you typed and, in your game, after
       your last move (the computer's reply and the coach's notes on it come after your move). */
    let U = -1;
    msgs.forEach((m, j) => { if (m.n.classList.contains('user')) U = j; });
    const lastSeg = segs[segs.length - 1];
    let thr = 0;
    if (own && lastSeg && lastSeg.b === 'game' && !P.both) for (let q = P.s.moves.length - 1; q >= 0; q--) if (P.s.moves[q].c === P.human) { thr = q + 1; break; }
    /* Your next instruction folds everything again, rows opened by a tap too. */
    const ask = (U >= 0 ? msgs[U].n.textContent : '') + '|' + U + '|' + thr;
    if (ask !== lastAsk) { chosen = new WeakMap(); chosenK.clear(); lastAsk = ask; }
    const isOpen = new Set();
    if (lastSeg) for (const m of lastSeg.items) if (msgs.indexOf(m) > U && !m.n.classList.contains('user') && (lastSeg.b !== 'game' || m.k >= thr)) isOpen.add(m.n);

    const wasBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 40;
    now.textContent = '';
    if (stamp) now.append(stamp);
    let firstOpen = null, nowRow = null, welcomeRow = null;
    /* Puzzle mode (Boon, 18 Dec 2026): one row per puzzle, headed by its title (✓ once solved). Only the puzzle on the board is open,
       all of it; the others fold to their row. The rest of the session (the Welcome, your game) waits, hidden, until you go back. */
    const pzNow = puzzleOf(p.b), hide = Object.assign(document.createElement('div'), { className: 'mhide', hidden: true });
    now.append(hide);
    segs.forEach(seg => {
      const L = puzzleOf(seg.b);
      if (!L && pzNow) return hide.append(...seg.items.map(m => m.n));
      if (L) {
        const items = seg.items.filter(m => !m.n.dataset.intro);
        hide.append(...seg.items.filter(m => m.n.dataset.intro).map(m => m.n));
        const row = document.createElement('div'), head = document.createElement('div'), body = document.createElement('div');
        row.className = 'mrow has pz'; head.className = 'mhead'; body.className = 'mbody';
        const title = window.GoText.T('learn.' + (window.GoTopics && window.GoTopics.tsumego(L.topic) ? 'who-tsumego' : 'who-puzzle'), { title: L.title, grade: G.lessonFiles.gradeText(L.kyu) });
        const icon = Object.assign(document.createElement('span'), { className: 'car' });
        head.append(Object.assign(document.createElement('span'), { className: 'mv start', textContent: G.Lesson.done.has(L.id) ? T('puzzle-solved', { title }) : title }), icon);
        const cur = seg === lastSeg && seg.b === p.b, key = items[0] && items[0].n;
        const pick = key ? chosen.get(key) : undefined, open = pick === undefined ? cur : pick;
        for (const m of items) { m.n.classList.remove('old', 'clip', 'skip'); body.append(m.n); }
        row.classList.toggle('open', open);
        icon.textContent = open ? '▾' : '▸';
        head.addEventListener('click', () => { if (key) chosen.set(key, !row.classList.contains('open')); organise(); });
        row.append(head, body);
        now.append(row);
        if (cur && key && !firstOpen) firstOpen = key;
        return;
      }
      const full = own && seg === lastSeg && seg.b === 'game', all = full ? line(P) : null;
      const ls = seg === lastSeg && p.b === seg.b ? p.s : null; /* the board this segment is on, for its moves' names */
      const own2 = seg.b === 'game' && P && P.s, src = full ? all : ls ? ls.moves : own2 ? line(P) : null; /* your game while a lesson is open: its moves still named */
      const n = full || own2 ? P.s.n : ls ? ls.n : 9;
      /* Black and White on one row (Boon, 17 Dec 2026): a row starts with each Black move; a White move with no Black move
         before it in its row (a handicap game starts with White) has an empty Black cell. Row 0 is the start. */
      const pairOf = [0], cells = [];
      if (src) src.forEach((m, q) => { const last = cells[cells.length - 1]; if (!last || m.c === 1 || last[1]) cells.push([null, null]); cells[cells.length - 1][m.c === 1 ? 0 : 1] = q + 1; pairOf.push(cells.length); });
      const rowFor = k => (k <= 0 ? 0 : k < pairOf.length ? pairOf[k] : Math.ceil(k / 2) + (cells.length - Math.ceil((pairOf.length - 1) / 2)));
      /* A message said on another line of the game goes in the row where that line left this one (the + row). */
      const kOf = m => {
        if (!full || m.p == null) return m.k;
        const pts = m.p ? m.p.split('.') : [];
        let q = 0;
        while (q < pts.length && all[q] && (all[q].i + 1).toString(36) === pts[q]) q++;
        return q;
      };
      const rows = new Map();
      for (const m of seg.items) {
        const k = kOf(m), r = rowFor(k);
        if (!rows.has(r)) rows.set(r, []);
        rows.get(r).push(m);
        if (k !== m.k) isOpen.delete(m.n); /* said on another line: it stays folded under the + */
      }
      if (full) for (let r = 0; r <= cells.length; r++) if (!rows.has(r)) rows.set(r, []);
      [...rows.keys()].sort((a, b) => a - b).forEach(r => {
        const items = rows.get(r), row = document.createElement('div'), head = document.createElement('div'), body = document.createElement('div');
        row.className = 'mrow'; head.className = 'mhead'; body.className = 'mbody';
        const ks = r === 0 ? [0] : cells[r - 1] ? cells[r - 1].filter(k => k) : [];
        if (r === 0) {
          /* Every game starts with its Welcome row (Boon, 17 Dec 2026): the welcome said at the start of a new game, or, for a
             saved game opened, one drawn here that stays folded until tapped. */
          head.append(Object.assign(document.createElement('span'), { className: 'mv start', textContent: full ? T('start') : firstLine(items) || T('start') }));
          if (full && !items.some(m => m.n.dataset.intro) && G.chatWelcome) { const w = G.chatWelcome(); w.dataset.auto = '1'; items.unshift({ n: w, b: seg.b, k: 0 }); }
        } else for (const q of (cells[r - 1] || [null, null])) {
          const cell = document.createElement(full && q ? 'button' : 'span');
          cell.className = 'mv';
          cell.textContent = q ? moveText(n, src[q - 1], q) : !src && r ? T('move-n', { num: r }) : '';
          if (full && q) {
            cell.type = 'button'; cell.title = T('go-to', { count: q });
            cell.addEventListener('click', e => { e.stopPropagation(); G.jumpTo(all.slice(0, q)); });
            if (q > P.s.moves.length) cell.classList.add('later');
            if (q === P.s.moves.length) { cell.classList.add('now'); nowRow = row; }
          }
          head.append(cell);
          if (!src) break;
        }
        if (!src && r) head.append(document.createElement('span'));
        if (full && r === 0 && P.s.moves.length === 0) nowRow = row;
        /* Branches: other moves tried after a move in this row (or at the start). */
        const kids = [];
        if (full && P.tree) for (const k of ks) { const node = nodeAt(P.tree, all, k); if (node && node.k.length > 1) kids.push({ k, list: node.k }); }
        const has = items.length > 0 || kids.length > 0;
        const icon = Object.assign(document.createElement('span'), { className: 'car' + (kids.length ? ' br' : '') });
        head.append(icon);
        let openNow = items.filter(m => isOpen.has(m.n));
        const keyItem = items.find(m => !m.n.dataset.auto); /* a drawn Welcome is new each time: remember a tap by the row */
        const pick = keyItem ? chosen.get(keyItem.n) : chosenK.get(seg.b + ':' + r);
        let open = pick === undefined ? openNow.length > 0 : pick;
        if (wantWelcome && r === 0 && items.some(m => m.n.dataset.intro)) { /* Help: the Welcome at the top opens (G.chatOpenWelcome) */
          wantWelcome = false; open = true; openNow = [];
          if (keyItem) chosen.set(keyItem.n, true); else chosenK.set(seg.b + ':' + r, true);
          welcomeRow = row;
        }
        if (pick !== undefined) openNow = [];
        for (const m of items) { m.n.classList.toggle('old', pick === undefined && !isOpen.has(m.n)); body.append(m.n); }
        if (kids.length && open) for (const { k, list: ch } of kids) {
          const list = document.createElement('div');
          list.className = 'branches';
          list.append(Object.assign(document.createElement('div'), { className: 'bt', textContent: T('branches', { num: k + 1 }) }));
          for (const c of ch) {
            const b = document.createElement('button');
            const onLine = all[k] && all[k].i === c.i;
            b.type = 'button'; b.textContent = moveText(n, c, k + 1) + (onLine ? ' ' + T('this-line') : '');
            b.addEventListener('click', () => {
              const path = all.slice(0, k).map(m => ({ i: m.i, c: m.c }));
              for (let x = c; x; x = x.k[0]) path.push({ i: x.i, c: x.c });
              G.jumpTo(path);
            });
            list.append(b);
          }
          body.append(list);
        }
        row.classList.toggle('has', has);
        row.classList.toggle('open', open);
        icon.textContent = kids.length ? '+' : has ? (open ? '▾' : '▸') : ''; /* once a row has branches, only the + (Boon) */
        if (has) head.addEventListener('click', () => {
          const o = !row.classList.contains('open');
          if (keyItem) chosen.set(keyItem.n, o); else chosenK.set(seg.b + ':' + r, o);
          organise();
        });
        row.append(head, body);
        now.append(row);
        if (full && r === 0) { /* then the column heads: who plays Black and White */
          const h = document.createElement('div');
          h.className = 'mhead mcols';
          for (const c of [1, 2]) h.append(Object.assign(document.createElement('span'), { className: 'ch', textContent: who(P, c) }));
          h.append(document.createElement('span'));
          now.append(h);
        }
        if (openNow.length && !firstOpen) firstOpen = openNow[0].n;
      });
    });
    if (own && P.thinking && P.phase === 'play' && P.s.turn !== P.human && !P.both) now.append(Object.assign(document.createElement('div'), { className: 'mnote', textContent: T('thinking') }));
    now.append(...tail);
    /* A new answer: show it from its start. Otherwise keep the end (or your place in the game) in view. */
    if (welcomeRow) box.scrollTop += welcomeRow.getBoundingClientRect().top - box.getBoundingClientRect().top - 4;
    else if (firstOpen && firstOpen !== lastOpen) box.scrollTop += firstOpen.getBoundingClientRect().top - box.getBoundingClientRect().top - 30;
    else if (wasBottom) box.scrollTop = box.scrollHeight;
    else if (nowRow && !firstOpen) nowRow.scrollIntoView({ block: 'nearest' });
    lastOpen = firstOpen;
    obs.takeRecords(); /* our own rearranging is not news */
    busy = false;
  }
  let queued = false;
  const later = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; organise(); }); } };
  const obs = new MutationObserver(muts => { if (muts.some(m => m.target === box || (m.target.closest && m.target.closest('.now')))) later(); });
  obs.observe(box, { childList: true, subtree: true });
  document.addEventListener('gc:play-changed', later); /* a move played, undone or jumped to */
  document.addEventListener('gc:katago', later); /* who plays the computer's moves (the Start row) */
  document.addEventListener('click', () => setTimeout(later, 0), true); /* a mode or lesson change says nothing new */
  organise();
})();
