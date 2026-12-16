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
  G.chatPlace = () => {
    const p = live(), at = { b: p.b, k: p.s ? p.s.moves.length : 0 };
    if (p.b === 'game' && p.s) at.p = p.s.moves.map(m => (m.i + 1).toString(36)).join('.');
    return at;
  };

  const plain = t => String(t || '').replace(/\*\*/g, '').split('\n').map(x => x.trim()).find(x => x && !/^Coach \(/.test(x)) || '';
  const firstLine = items => { const c = items.find(x => x.n.classList.contains('coach')); return c ? plain(c.n.innerText || c.n.textContent).replace(/[.:]\s*$/, '').slice(0, 80) : ''; };
  const stone = c => T(c === 1 ? 'stone-black' : 'stone-white');
  const moveText = (n, m, num) => T('move', { num, stone: stone(m.c), point: m.i < 0 ? T('pass') : G.E.coord(n, m.i) });
  /* Your game's moves: those played and, after going back, the ones still ahead (redo). */
  const line = P => { const out = P.s.moves.slice(); for (let r = P.redo.length - 1; r >= 0; r--) out.push(...P.redo[r]); return out; };
  function players(P) {
    const kata = window.GoKata && window.GoKata.ready();
    const who = c => { const side = T((c === 1 ? 'black' : 'white') + (c === P.human && !P.both ? '-you' : '')); return c === P.human || P.both ? side : T(kata ? 'by-katago' : 'by-rules', { side }); };
    return who(1) + ' · ' + who(2);
  }
  /* The tree's node after the first k moves of `moves`, or null. */
  function nodeAt(tree, moves, k) {
    let node = tree;
    for (let q = 0; q < k && node; q++) node = node.k.find(c => c.i === moves[q].i);
    return node;
  }

  let chosen = new WeakMap(); /* a row's first message -> true (opened by a tap) or false (closed by a tap), until your next instruction */
  const chosenK = new Map(); /* the same for rows with nothing said, by board and move */
  let busy = false, lastOpen = null, lastAsk = null;

  function organise() {
    const now = box.querySelector(':scope > .now');
    if (!now || busy) return;
    busy = true;
    const nodes = [];
    for (const c of [...now.children]) {
      if (c.classList.contains('mrow')) nodes.push(...c.querySelector(':scope > .mbody').children);
      else if (!c.classList.contains('mnote')) nodes.push(c);
    }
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
    let firstOpen = null, nowRow = null;
    segs.forEach(seg => {
      const rows = new Map();
      const full = own && seg === lastSeg && seg.b === 'game', all = full ? line(P) : null;
      /* A message said on another line of the game goes in the row where that line left this one (the + row). */
      const rowOf = m => {
        if (!full || m.p == null) return m.k;
        const pts = m.p ? m.p.split('.') : [];
        let q = 0;
        while (q < pts.length && all[q] && (all[q].i + 1).toString(36) === pts[q]) q++;
        return q;
      };
      for (const m of seg.items) {
        const r = rowOf(m);
        if (!rows.has(r)) rows.set(r, []);
        rows.get(r).push(m);
        if (r !== m.k) isOpen.delete(m.n); /* said on another line: it stays folded under the + */
      }
      if (full) for (let k = 0; k <= all.length; k++) if (!rows.has(k)) rows.set(k, []);
      const ls = seg === lastSeg && p.b === seg.b ? p.s : null; /* the board this segment is on, for its moves' names */
      [...rows.keys()].sort((a, b) => a - b).forEach(k => {
        const items = rows.get(k), row = document.createElement('div'), head = document.createElement('div'), body = document.createElement('div');
        row.className = 'mrow'; head.className = 'mhead'; body.className = 'mbody';
        const mv = document.createElement('button');
        mv.type = 'button'; mv.className = 'mv';
        const own2 = seg.b === 'game' && P && P.s, src = full ? all : ls ? ls.moves : own2 ? line(P) : null, n = full || own2 ? P.s.n : ls ? ls.n : 9; /* your game while a lesson is open: its moves still named */
        mv.textContent = k === 0 ? (full ? T('start') + ' · ' + players(P) : firstLine(items) || T('start'))
          : src && src[k - 1] ? moveText(n, src[k - 1], k) : T('move-n', { num: k });
        if (full) {
          mv.title = k ? T('go-to', { count: k }) : T('go-start');
          mv.addEventListener('click', e => { e.stopPropagation(); G.jumpTo(all.slice(0, k)); });
          if (k > P.s.moves.length) row.classList.add('later');
          if (k === P.s.moves.length) { row.classList.add('now'); nowRow = row; }
        } else mv.disabled = true;
        head.append(mv);
        /* Branches: other moves tried after this one. */
        const node = full && P.tree ? nodeAt(P.tree, all, k) : null, kids = node && node.k.length > 1 ? node.k : null;
        if (kids) head.append(Object.assign(document.createElement('span'), { className: 'br', textContent: '+' }));
        const has = items.length > 0 || !!kids;
        const peek = Object.assign(document.createElement('span'), { className: 'mt', textContent: k === 0 ? '' : firstLine(items) });
        const car = Object.assign(document.createElement('span'), { className: 'car', textContent: '' });
        head.append(peek, car);
        let openNow = items.filter(m => isOpen.has(m.n));
        const pick = items.length ? chosen.get(items[0].n) : chosenK.get(seg.b + ':' + k);
        const open = pick === undefined ? openNow.length > 0 : pick;
        if (pick !== undefined) openNow = [];
        for (const m of items) { m.n.classList.toggle('old', pick === undefined && !isOpen.has(m.n)); body.append(m.n); }
        if (kids && open) {
          const list = document.createElement('div');
          list.className = 'branches';
          list.append(Object.assign(document.createElement('div'), { className: 'bt', textContent: T('branches') }));
          for (const c of kids) {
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
        car.textContent = has ? (open ? '▾' : '▸') : '';
        if (has) head.addEventListener('click', () => {
          const o = !row.classList.contains('open');
          if (items.length) chosen.set(items[0].n, o); else chosenK.set(seg.b + ':' + k, o);
          organise();
        });
        row.append(head, body);
        now.append(row);
        if (openNow.length && !firstOpen) firstOpen = openNow[0].n;
      });
    });
    if (own && P.thinking && P.phase === 'play' && P.s.turn !== P.human && !P.both) now.append(Object.assign(document.createElement('div'), { className: 'mnote', textContent: T('thinking') }));
    now.append(...tail);
    /* A new answer: show it from its start. Otherwise keep the end (or your place in the game) in view. */
    if (firstOpen && firstOpen !== lastOpen) box.scrollTop += firstOpen.getBoundingClientRect().top - box.getBoundingClientRect().top - 30;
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
