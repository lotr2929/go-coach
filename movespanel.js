/* Go Coach — Play mode's moves panel (Boon, 28 Nov 2026; tried on the artifact first). In your own game in Play mode the chat's
   messages are hidden and the panel lists every move in two columns, Black then White, numbered (a tap goes back or forward to
   that move, as on the Computer panel). The message row stays: sending a message or Analyse brings the chat back until the next
   move is played. Coach mode, lessons, puzzles, famous games, Set up and Learn by playing keep the chat.
   Its look is in panels.css; its words in docs/text/en/moves.md. */
(() => {
  'use strict';
  const G = window.GC;
  const T = (k, v) => window.GoText.T('moves.' + k, v);
  const log = document.querySelector('#chat .chatLog');
  if (log) {
    const box = document.createElement('div');
    box.id = 'movesPanel'; box.className = 'chatLog movesPanel';
    const head = document.createElement('div'); head.className = 'movesHead';
    const title = document.createElement('span'); title.className = 'computerHead'; title.textContent = T('title');
    const list = document.createElement('ol'); list.className = 'computerLog';
    head.append(title); box.append(head, list); log.before(box);
    const E = G.E;
    let showChat = false, seen = -1;
    const ownGame = () => { const P = G.Play; return !!(P && P.s) && !G.boardMode() && !(G.learnOn && G.learnOn()); };
    const line = () => { const P = G.Play, out = P.s.moves.slice(); for (let r = P.redo.length - 1; r >= 0; r--) out.push(...P.redo[r]); return out; };
    function paint() {
      const P = G.Play;
      if (P && P.s && P.s.moves.length !== seen) { seen = P.s.moves.length; showChat = false; }
      const on = (G.settings.mode || 'play') !== 'coach' && ownGame() && !showChat;
      document.body.classList.toggle('movesOn', on);
      if (!on) return;
      const s = P.s, all = line(), now = s.moves.length, canJump = P.phase === 'play';
      list.textContent = '';
      let cur = null;
      /* Two columns, Black then White (Boon, 28 Nov 2026): a row for each Black move with White's reply beside it; a White
         move with no Black move before it in its row (a handicap game starts with White) gets an empty Black cell. */
      /* The computer's column says who plays its moves now: KataGo, or the rules engine while KataGo loads or cannot run. */
      const kata = window.GoKata && window.GoKata.status() === 'ready';
      const who = c => { const side = T((c === 1 ? 'black' : 'white') + (c === P.human && !P.both ? '-you' : '')); return c === P.human || P.both ? side : T(kata ? 'by-katago' : 'by-rules', { side }); };
      for (const c of [1, 2]) { const h = document.createElement('li'); h.className = 'colHead'; h.textContent = who(c); list.append(h); }
      let col = 0; /* the column the next cell goes in: 0 Black, 1 White */
      all.forEach((m, k) => {
        const want = m.c === 1 ? 0 : 1;
        if (want !== col) { list.append(document.createElement('li')); col = 1 - col; }
        const li = document.createElement('li'), b = document.createElement('button');
        b.type = 'button'; b.disabled = !canJump;
        b.textContent = (k + 1) + '. ' + (m.i < 0 ? T('pass') : E.coord(s.n, m.i));
        b.title = T('go-to', { count: k + 1 });
        if (k >= now) li.className = 'later';
        b.addEventListener('click', () => G.jumpTo(all.slice(0, k + 1)));
        li.append(b); list.append(li);
        col = 1 - col;
        if (k < now) cur = li;
      });
      if (cur) cur.classList.add('now');
      if (!all.length) { const li = document.createElement('li'); li.className = 'note wide'; li.textContent = T('none'); list.append(li); }
      if (P.thinking && P.phase === 'play' && s.turn !== P.human && !P.both) { const li = document.createElement('li'); li.className = 'note wide'; li.textContent = T('thinking'); list.append(li); cur = li; }
      if (cur) list.scrollTop = Math.max(0, cur.offsetTop + cur.offsetHeight - list.clientHeight + 4);
    }
    const chatBack = () => { showChat = true; paint(); };
    document.querySelector('#chat .chatForm').addEventListener('submit', chatBack, true);
    document.getElementById('btnAnalyse').addEventListener('click', chatBack, true);
    document.addEventListener('gc:play-changed', () => setTimeout(paint, 0));
    document.addEventListener('gc:chat-changed', () => setTimeout(paint, 0));
    document.getElementById('btnMode').addEventListener('click', () => setTimeout(paint, 0));
    document.addEventListener('gc:katago', paint); /* KataGo has loaded or failed (katago.js) */
    paint();
  }
})();
