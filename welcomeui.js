/* Go Coach — the welcome in the chat: the coach's opening message (coach.js INTRO) with its five choices as buttons inside it,
   and what each choice does. Typing a number, the words, or "help" works too (welcome.js decides which). */
(() => {
  'use strict';
  const G = window.GC;
  const { $, settings } = G;
  const C = window.GoCoach, W = window.GoWelcome, { T } = window.GoText;
  const busy = () => !!G.boardMode();
  /* The arrows of the chat's full-screen button (chat.js), also drawn in the welcome's first line. */
  const CHAT_ICONS = {
    big: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 3h10v10M13 21H3V11M21 3l-8 8M3 21l8-8"/></svg>',
    small: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1 13h10v10M23 11H13V1M13 11l8-8M3 21l8-8"/></svg>'
  };

  const ACTIONS = {
    whatisgo: () => G.openDoc('whatisgo'),
    history: () => G.openHistory(),
    teach: () => G.showMenu(), /* "Teach me" goes straight to the lessons (Boon, 25 Nov 2026) */
    coach: () => {
      if (busy()) return G.say(T('welcome.coach-busy'));
      /* "Coach me" is Coach mode without suggestions (Boon, 1 Dec 2026); "Show suggestions" adds them (coaching.js). */
      if (settings.mode === 'coach') return G.say(T('welcome.coach-already'));
      $('#btnMode').click(); /* coaching.js switches the mode and explains it in the chat */
    },
    tour: q => G.startTour(q), /* "app tour", "play tour" or "coach tour" go straight to that part (tour.js) */
    help: () => show()
  };

  function choose(key, q) {
    if (key !== 'whatisgo' && key !== 'history' && key !== 'tour' && G.pageOpen()) G.closePage();
    ACTIONS[key](q);
  }
  /* The welcome's first line says what the arrows at the top right do: open the chat on the full screen, and once it is, go back
     to the board (Boon, 24 Dec 2026: a new player should know what to do next). The line does it too when tapped. The arrow in
     the wording is drawn as the button's own icon; panels.css shows the line that fits and hides both in past sessions. */
  function sizeLine(key, arrow, svg) {
    const b = Object.assign(document.createElement('button'), { type: 'button', className: 'sizeLine ' + key });
    const icon = Object.assign(document.createElement('span'), { className: 'ic', innerHTML: svg });
    const [before, after = ''] = T('welcome.' + key).split(arrow);
    b.append(before, icon, after);
    b.addEventListener('click', () => $('#btnChatSize').click());
    return b;
  }
  /* Fills one chat message with the welcome: its opening text, the five choices as buttons, then its closing text.
     chat.js calls this whenever it shows the welcome, so the buttons work wherever the welcome is in the chat. */
  function fillWelcome(el, fill) {
    el.append(sizeLine('expand', '⤢', CHAT_ICONS.big), sizeLine('shrink', '⤡', CHAT_ICONS.small));
    const beta = document.createElement('span');
    const word = T('welcome.beta-word'), at = C.INTRO_BETA.indexOf(word);
    if (at < 0) beta.textContent = C.INTRO_BETA;
    else {
      const a = Object.assign(document.createElement('button'), { type: 'button', className: 'inlineLink link', textContent: word });
      a.addEventListener('click', () => { G.chatRecord('user', word); G.openDoc('beta'); });
      beta.append(C.INTRO_BETA.slice(0, at), a, C.INTRO_BETA.slice(at + word.length));
    }
    el.append(beta, document.createTextNode('\n\n'));
    fill(el, C.INTRO_TOP);
    const list = document.createElement('div');
    list.className = 'welcomeChoices';
    for (const o of W.OPTIONS) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'lcard';
      G.choiceLabel(b, o.label);
      b.addEventListener('click', () => { G.chatRecord('user', G.choiceWords(o.label)); choose(o.key); }); /* the choice heads the exchange it starts */
      list.append(b);
    }
    el.append(list);
    fill(el, C.INTRO_END + '\n\n' + C.INTRO_PUZZLES);
  }
  const show = () => G.say(C.INTRO);
  /* A typed message: true when it was one of the welcome's requests. */
  function ask(q) {
    const key = W.match(q);
    if (!key) return false;
    choose(key, q);
    return true;
  }

  Object.assign(G, { welcomeAsk: ask, fillWelcome, CHAT_ICONS });
})();
