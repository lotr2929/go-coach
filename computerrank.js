/* Go Coach — the Computer's rank in Settings (Boon, 29 Nov 2026; tried on the artifact first).
   Wording: docs/text/en/computerrank.md and screen.md (the Settings group). */
(() => {
  'use strict';
  /* (Boon, 29 Nov 2026) A Computer setting in Settings: the computer's rank, "Auto" or a rank from 30 kyu up to the
        strongest on the board size you play. Auto plays at your own Go Coach grade, so it follows you as your grade changes
        (a guest starts at 25 kyu). This is the computer's official rank, kept in settings.computer. The New game box opens at
        it and can choose another rank (or Auto) for that one game only: it never changes the Settings choice (Boon, 29 Nov 2026). */
  const G = window.GC, P = G.Play, R = window.GoRank, TT = (k, v) => window.GoText.T(k, v);
  const AUTO = 'auto', AUTO_TEXT = TT('computerrank.auto');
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
  const sel = document.getElementById('setComputer'); /* Settings > Computer (index.html) */
  if (sel) {
    document.getElementById('btnSettings').addEventListener('click', () => fill(sel, G.settings.size, official()));
    sel.addEventListener('change', () => { G.settings.computer = G.settings.level = sel.value; G.saveSettings(); G.toast(sel.value === AUTO ? TT('computerrank.from-next-auto') : TT('computerrank.from-next', { rank: TT('play.opt.rank', { kyu: parseInt(sel.value, 10) }) }), 3000); });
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
