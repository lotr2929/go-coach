/* Go Coach — the welcome in the chat: the coach's opening message (coach.js INTRO), and what each request typed from it does
   (welcome.js decides which one a message means). */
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
    help: () => show(),
    'open-play': () => G.say(T('faq.open-play')),
    'open-coach': () => G.say(T('faq.open-coach')),
    'open-puzzles': () => G.say(T('faq.open-puzzles'))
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
  /* Fills one chat message with the welcome: the full-screen line, the beta line with its link, then the rest.
     chatlog.js calls this whenever it shows the welcome, so they work wherever it is in the chat. */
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
    el.append(document.createTextNode('\n\n'));
    fill(el, C.INTRO_END);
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
