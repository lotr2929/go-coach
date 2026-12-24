/* Go Coach — the buttons you tap, shown in the chat as if you had typed them (Boon, 25 Dec 2026: "it shows the dialogue between
   the user and the Coach"). Only taps the coach answers: Hint and Analyse show at once, because their answer takes a moment;
   any other game button (the mode button, Shapes, Set up…) shows only if the coach speaks straight away. chatlog.js puts the
   words above the answer (G.chatTap). A button pressed by the app itself, for something typed, is not shown twice. */
(() => {
  'use strict';
  const G = window.GC;
  const SLOW = ['btnHint', 'btnAnalyse', 'btnKAnalyse'], WATCH = '#controls button, #btnShapes, #btnLHint, #btnKAnalyse';
  const words = b => b.textContent.trim();
  let tapped = null;
  document.addEventListener('click', e => {
    const b = e.isTrusted && e.target.closest && e.target.closest(WATCH);
    if (!b) return;
    if (SLOW.includes(b.id)) return G.chatRecord('user', words(b));
    tapped = b;
    setTimeout(() => { if (tapped === b) tapped = null; }, 0);
  }, true);
  /* The words of the button just tapped, once; read after its work, so the mode button gives the mode it switched to. */
  G.chatTap = () => { const b = tapped; tapped = null; return b ? words(b) : ''; };
})();
