/* Go Coach — which side the board sits on when the screen is on its side (landscape).
   The board is on the right and the chat on the left by default (Boon, 14 Dec 2026). The Swap button in Settings
   (Board) moves the board to the left and back; body.boardLeft does it (style.css). The choice is kept on this device only. */
(() => {
  'use strict';
  const KEY = 'gocoach.boardside';
  const read = () => { try { return localStorage.getItem(KEY) === 'left'; } catch (e) { return false; } };
  const save = left => { try { localStorage.setItem(KEY, left ? 'left' : 'right'); } catch (e) { /* storage unavailable */ } };
  const apply = left => {
    document.body.classList.toggle('boardLeft', left);
    window.dispatchEvent(new Event('resize')); /* lets the board re-measure its space */
  };

  let left = read();
  apply(left);

  const btn = document.getElementById('btnSwapSides');
  if (btn) btn.addEventListener('click', () => { left = !left; save(left); apply(left); });
})();
