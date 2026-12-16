/* Go Coach — the New game box: board size, colour, the computer's rank and handicap stones. Split from play.js on 16 Dec 2026.
   Starting the game itself is play.js startNewGame; main.js reads the choices with chosen(). */
(() => {
  'use strict';
  const G = window.GC;
  const { $, settings } = G;
  const T = (k, v) => window.GoText.T('play.' + k, v); /* wording: docs/text/en/play.md */

  function chips(el, name, label, options, current) {
    el.innerHTML = '<span class="lbl"></span><div class="chips"></div>';
    el.firstChild.textContent = label;
    const box = el.lastChild;
    for (const [val, text] of options) {
      const lab = document.createElement('label');
      const inp = document.createElement('input');
      inp.type = 'radio'; inp.name = name; inp.value = String(val); inp.checked = String(val) === String(current);
      const sp = document.createElement('span'); sp.textContent = text;
      lab.append(inp, sp); box.append(lab);
    }
  }
  const chosen = name => { const c = document.querySelector(`input[name="${name}"]:checked, select[name="${name}"]`); return c ? c.value : null; };
  /* The computer's rank (Boon, 28 Nov 2026: ranks, not Easy, Medium and Hard): from 30 kyu up to the strongest it plays on the
     chosen board size (rank.js). It starts at the rank chosen last time, or else at the player's own grade. */
  function rankPicker() {
    const R = window.GoRank, n = +(chosen('size') || settings.size), top = R.strongest(n);
    const was = chosen('level') || settings.level;
    const want = /^\d+k$/.test(was) ? parseInt(was, 10) : G.grade ? G.grade.mine() : R.WEAKEST;
    const el = $('#optLevel');
    el.innerHTML = '<label><span class="lbl"></span><select name="level"></select></label>';
    el.querySelector('.lbl').textContent = T('opt.level');
    const sel = el.querySelector('select');
    for (let k = R.WEAKEST; k >= top; k--) sel.add(new Option(T('opt.rank', { kyu: k }), k + 'k'));
    sel.value = Math.max(top, Math.min(R.WEAKEST, Math.round(want))) + 'k';
  }

  function openNewDialog() {
    chips($('#optSize'), 'size', T('opt.size'), [[9, '9×9'], [13, '13×13'], [19, '19×19']], settings.size);
    chips($('#optColour'), 'colour', T('opt.colour'), [['black', T('opt.black')], ['white', T('opt.white')], ['random', T('opt.random')], ['both', T('opt.both')]], settings.colour);
    $('#optLevel').innerHTML = ''; rankPicker();
    chips($('#optHandicap'), 'handicap', T('opt.handicap'), [[0, T('opt.none')], [2, '2'], [3, '3'], [4, '4'], [5, '5']], settings.handicap);
    const help = () => {
      $('#newHelp').textContent = T('new-help');
    };
    $('#newForm').onchange = e => { if (e.target.name === 'size') rankPicker(); help(); }; help();
    if (G.newTabs) G.newTabs.show('new'); /* the box always opens on its first tab (cloudsave.js adds the second, Saved games) */
    $('#newDlg').showModal();
  }

  Object.assign(G, { chips, chosen, openNewDialog });
})();
