/* Go Coach — the Clear button under the board (Boon, 28 Nov 2026; tried on the artifact first). In the middle of the row under
   the board, between the undo arrows and Shapes. It clears the board for a new game with the same settings (size, handicap,
   colour), without the New game box. There is no "Sure?" (Boon, 29 Nov 2026): Undo brings the cleared game back, until a move of
   yours is played in the new game or another game starts. Hidden in a famous game, while exploring a move and in Set up
   (lessons, puzzles and the teacher hide the whole row already). */
(() => {
  'use strict';
  const G = window.GC, { $ } = G;
  const T = k => window.GoText.T('screen.' + k); /* wording: docs/text/en/screen.md */
  const row = $('#boardBar');
  if (!row) return;
  const clear = Object.assign(document.createElement('button'), { type: 'button', className: 'tab', id: 'btnClearBoard', textContent: T('clear-board') });
  clear.title = T('clear-board.tip');
  row.lastElementChild.before(clear);

  let stash = null; /* the cleared game, while Undo can still bring it back */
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
  $('#btnUndo').onclick = () => G.undoMove();
  /* Undo is normally greyed out on an empty board; it stays on while the cleared game can come back. */
  document.addEventListener('gc:play-changed', () => setTimeout(() => { if (canBack()) $('#btnUndo').disabled = false; }, 0));
  const show = () => { clear.hidden = !!((G.kifu && G.kifu.on) || (G.exploring && G.exploring.on) || (G.setupOn && G.setupOn())); };
  new MutationObserver(show).observe(row, { attributes: true, subtree: true, attributeFilter: ['hidden'] });
  document.addEventListener('gc:play-changed', () => setTimeout(show, 0));
  document.addEventListener('click', () => setTimeout(show, 0), true);
  show();
})();
