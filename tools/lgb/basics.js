/* Live Go Board: the Basic course, started by "Teach me" (Boon, 13 Dec 2026). Being tried here before it goes into Go Coach.
   Five steps, in Boon's order: 1 How to play; 2 How to capture stones (atari, suicide, ko); 3 How to capture and protect
   territory; 4 How to score; 5 When to pass and when to resign. Then a whole game to the count (Learn by playing, course.js).
   Each step is a few short lessons on the main board, run by Go Coach's own lesson runner (learn.js, lessons.js). The built-in
   lessons that fit are reused (as copies, so they keep their own ticks here); the new ones are below, with their wording in
   this file while they are tried (in Go Coach the wording goes in docs/text, CLAUDE.md rule 9). Every answer is checked by
   Go Coach's engine (the counts below were worked out with E.scoreArea). No AI service. */
(() => {
  'use strict';
  const G = window.GC, E = G.E, LS = G.LS, N = 9;
  const P = (x, y) => y * N + x;
  const win = msg => ({ status: 'win', msg }), say = msg => ({ status: null, msg });
  const col = (x, y0, y1) => { const a = []; for (let y = y0; y <= y1; y++) a.push([x, y]); return a; };

  /* ---------- the new lessons ---------- */
  const NEW = {
    'b-aim': {
      type: 'info', title: 'The aim of the game',
      text: ['Go has very few rules. Black plays first, then the players take turns, one stone at a time. Once placed, a stone never moves; it leaves the board only if it is captured.',
        'The aim is to surround more of the board than your opponent. The empty points you fence in are your territory. Stones are your fence posts: they do not need to touch, as long as the gaps are too small for the opponent to get through.',
        'Instead of playing a stone you may pass. When both players pass one after the other, the game is over and is counted. You will learn all of that, step by step.']
    },
    'b-invade': {
      title: 'Capture the invader', solo: true, libs: true,
      black: col(4, 4, 8).concat([[0, 4], [1, 4], [2, 4], [3, 4], [1, 6], [2, 7]]), white: [[1, 7]].concat(col(6, 0, 8)),
      hint: [[0, 7]], solution: [[0, 7], [1, 8]],
      text: ['Black has walled in the bottom-left corner: everything inside the wall is Black\'s territory. But White has played a stone inside it, at B2. That is called an invasion.',
        'An invading stone is not dangerous if it cannot make a living group. This one has only two liberties (they show as dots), and it is surrounded by your stones. Take away both liberties and it is captured, and your territory is safe again.'],
      task: 'Capture the white stone at B2. (In this lesson you play twice in a row.)',
      check(s, ev) {
        if (ev.type !== 'move') return null;
        if (s.caps[1] >= 1) return win('Captured. The invader has gone, and the corner is all yours again. When your opponent invades, ask: can this stone live? If it cannot, you can capture it, or simply make sure it can never escape.');
        const w = E.flood(E.geom(N), s.board, P(1, 7));
        return say(w.libs.length === 1 ? 'Atari: one liberty left. Now take the last one.' : 'Take away the white stone\'s liberties: the empty points right beside it.');
      }
    },
    'b-dead': {
      type: 'info', title: 'Dead stones',
      black: col(3, 0, 8), white: col(4, 0, 8).concat([[1, 4]]),
      marks: { '1,4': 'A' },
      text: ['At the end of a game there are sometimes stones left inside the other side\'s territory that could never survive: the white stone at A is one. It has no friends nearby and no room to make a living group. Such stones are called dead.',
        'Nobody needs to spend moves capturing them. When the game is counted, dead stones are simply taken off the board and count as prisoners, and the point they stood on counts for the side that surrounds it. Here A is Black\'s territory.',
        'In Go Coach, after both players pass, the coach marks the stones it thinks are dead. You can tap a group to change that before you confirm the result.']
    },
    'b-count': {
      type: 'quiz', title: 'Count a whole game',
      black: col(4, 0, 4).concat(col(3, 4, 8)), white: col(5, 0, 4).concat(col(4, 5, 8)),
      text: ['Here is a finished game on the 9×9 board. Count it the way Go Coach does: each side has its stones on the board plus the empty points that only it surrounds. Then add komi for White: 6.5 points on this board.'],
      task: 'Who wins, and by how much?',
      options: ['Black by 1', 'White by 5.5', 'White by 7.5'], answer: 1,
      wrong: 'Not quite. Count Black\'s stones and Black\'s empty points, then White\'s, and remember to add 6.5 to White.',
      explain: 'Black: 10 stones + 31 empty points = 41. White: 9 stones + 31 empty points = 40, plus 6.5 komi = 46.5. White wins by 5.5. Black has more on the board, but not enough to make up the komi for moving first.'
    },
    'b-rules': {
      type: 'info', title: 'Other ways of counting',
      text: ['Go Coach counts the way the Chinese rules do (area scoring): stones on the board plus surrounded points. Japanese and Korean rules count differently (territory scoring): only the surrounded points, plus the prisoners you captured. The two ways almost always give the same winner, and differ by a point at most.',
        'You can choose: type "Rules" to see which rules you are playing by, and, for example, "Use Japanese rules" to change. The count at the end of the game follows your choice.']
    },
    'b-pass': {
      type: 'quiz', title: 'Is it time to pass?',
      black: col(3, 0, 3).concat(col(3, 5, 8)), white: col(4, 0, 8),
      marks: { '3,4': 'A' },
      text: ['Passing says "I have nothing useful left to play". Pass too early and your opponent gets the last useful moves.',
        'Look at Black\'s wall. It is almost finished, but there is a gap at A, right next to White\'s wall.'],
      task: 'It is Black\'s turn. Should Black pass now?',
      options: ['No: close the gap at A first', 'Yes: nothing useful is left'], answer: 0,
      wrong: 'Not yet. What could White do at A if Black passes?',
      explain: 'If Black passes, White plays A and pushes into Black\'s side: the shading shows that Black\'s area is not yet sealed. After Black plays A, every border is closed and nothing useful is left. Now both players should pass.'
    },
    'b-resign': {
      type: 'info', title: 'When to resign',
      text: ['You may also end a game early by resigning: you accept that you have lost. Resigning is a normal, polite part of Go, not a failure. Strong players resign when they are clearly behind and see no way back, and the opponent will understand.',
        'How do you know you are clearly behind? Count roughly: your stones and your safe territory against your opponent\'s. In Coach mode, the bar at the top of the board shows the coach\'s estimate, for example "+12 ○" when White is about 12 points ahead. Behind by a lot late in the game, with no weak enemy group left to attack, is a good time to resign.',
        'While you are learning, though, it is better to play to the end: counting finished games is how you learn to count. To resign, press Resign.']
    }
  };

  /* ---------- the course ---------- */
  const STEPS = [
    { title: 'How to play', intro: 'The board, the stones, taking turns, and how the game is scored.', ids: ['board', 'b-aim'] },
    { title: 'How to capture stones', intro: 'Liberties, capturing, atari, the moves you may not play (suicide) and ko.', ids: ['liberties', 'capture', 'groups', 'atari', 'suicide', 'exception', 'ko'] },
    { title: 'How to capture and protect territory', intro: 'Where territory is cheapest, closing your borders, and dealing with an invader.', ids: ['opening', 'firstmove', 'border', 'b-invade'] },
    { title: 'How to score', intro: 'Counting stones and territory, neutral points, dead stones, komi, and the rules.', ids: ['scoring', 'dame', 'b-dead', 'b-count', 'b-rules'] },
    { title: 'When to pass and when to resign', intro: 'How a game ends, when there is nothing left to play, and when to give up gracefully.', ids: ['ending', 'b-pass', 'b-resign'] }
  ];
  /* Each lesson goes in once, as 'file:basic-<id>' (course.js lets ids starting 'file:' through to the lesson runner). */
  const ORDER = [];
  STEPS.forEach((st, k) => st.ids.forEach((id, j) => {
    const cid = 'file:basic-' + id;
    if (!LS.list.some(L => L.id === cid)) {
      const base = NEW[id] || LS.list.find(L => L.id === id);
      if (!base) return;
      const L = Object.assign({}, base, { id: cid, basic: { step: k, pos: j, of: st.ids.length } });
      if (NEW[id]) {
        if (L.type === 'quiz') L.options = L.options.slice();
        L.n = N; L.turn = L.turn || 1;
      }
      LS.list.push(L);
    }
    ORDER.push(cid);
  }));
  const idx = cid => LS.list.findIndex(L => L.id === cid);
  const cur = () => (G.Lesson && G.Lesson.on ? LS.list[G.Lesson.idx] : null);
  const inCourse = () => { const L = cur(); return !!(L && L.basic); };
  const done = cid => G.Lesson.done.has(cid);
  /* "Step 1: How to play", then on the next line "Lesson 1 – Stones and the board" (Boon, 13 Dec 2026). A step's first lesson
     also gives the step's introduction between the two. A whole line in ** is bold (chatlog.js). */
  const heading = L => { const st = STEPS[L.basic.step]; return `**Step ${L.basic.step + 1}: ${st.title}**\n` + (L.basic.pos === 0 ? st.intro + '\n\n' : '') + `**Lesson ${L.basic.pos + 1} – ${L.title}**`; };

  /* The lesson runner's own heading ("Lesson 30 of 23 ...") is replaced by the course's. */
  let opening = false;
  const sayRaw = G.say;
  G.say = text => {
    if (opening && typeof text === 'string' && /^Lesson \d+ of \d+/.test(text)) { opening = false; text = text.replace(/^[^\n]*/, heading(cur())); }
    return sayRaw(text);
  };
  const who = document.getElementById('whoTurn');
  if (who) new MutationObserver(() => {
    const L = cur();
    if (L && L.basic) { const t = `Step ${L.basic.step + 1}: ${L.title}`; if (who.textContent !== t) who.textContent = t; }
  }).observe(who, { childList: true, characterData: true, subtree: true });

  function open(cid) {
    const L = LS.list[idx(cid)];
    if (!L) return;
    opening = true;
    G.openLesson(idx(cid));
    opening = false;
  }
  function progress() {
    return STEPS.map((st, k) => {
      const ids = st.ids.map(id => 'file:basic-' + id), n = ids.filter(done).length;
      return `${n === ids.length ? '✓' : '•'} Step ${k + 1}: ${st.title} (${ids.length} lesson${ids.length === 1 ? '' : 's'}${n && n < ids.length ? ', ' + n + ' done' : ''})`;
    }).join('\n');
  }
  /* "Teach me": the five steps, ticked as they are done, then the first lesson not yet done. */
  function start() {
    if (G.exploring && G.exploring.on && G.stopShowMe) G.stopShowMe();
    sayRaw(`**The Basic course**\nThe Basic course consists of five steps that take you from your first stone to a finished, scored game:\n${progress()}\n\nEach step is a few short lessons on the board. At the end you play a whole game against the computer, scored at the end. Type "Course" at any time to see this list again.`);
    const next = ORDER.find(cid => !done(cid)) || ORDER[0];
    open(next);
  }
  function menu() {
    const items = [];
    STEPS.forEach((st, k) => {
      items.push({ head: true, label: `Step ${k + 1}: ${st.title}`, note: st.intro });
      for (const id of st.ids) {
        const cid = 'file:basic-' + id, L = LS.list[idx(cid)];
        if (L) items.push({ label: `${done(cid) ? '✓' : '•'}  ${L.title}`, done: done(cid), run: () => open(cid) });
      }
    });
    items.push({ head: true, label: 'Then: a whole game', note: 'A real game against the computer, scored at the end.' });
    items.push({ label: '•  Play a whole game', run: wholeGame });
    /* Lessons and the Basic course are one list (Boon, 14 Dec 2026): the course, then the lessons by grade. Learn by playing's
       Level 1 is left out: it is the course's whole game. */
    if (G.lessonFiles) items.push(...G.lessonFiles.menuItems().filter(x => x.label !== 'Learn by playing' && !/Level 1 \(30 kyu\)/.test(x.label)));
    G.chatMenu(items, 'Lessons');
  }
  function wholeGame() {
    if (G.Lesson && G.Lesson.on) G.exitLesson();
    sayRaw('**Basic course complete**\nNow put it all together in a whole game against the computer, played to the count. The coach will point out captures, atari and territory as they come up.');
    if (G.courseLevel1) G.courseLevel1(); else G.startNewGame();
  }
  /* Next: the next lesson of the course; after the last one, the whole game. */
  const next = G.lessonNext;
  G.lessonNext = () => {
    const L = cur();
    if (!L || !L.basic) return next();
    if (L.type === 'info') G.Lesson.done.add(L.id);
    const k = ORDER.indexOf(L.id);
    if (k === ORDER.length - 1) return wholeGame();
    if (LS.list[idx(ORDER[k + 1])].basic.pos === 0) sayRaw(`Step ${L.basic.step + 1} done.\n${progress()}`);
    open(ORDER[k + 1]);
  };
  const nextBtn = document.getElementById('btnLNext'), menuBtn = document.getElementById('btnLMenu');
  if (nextBtn) nextBtn.onclick = () => G.lessonNext();
  const menuOld = menuBtn && menuBtn.onclick;
  if (menuBtn) menuBtn.onclick = e => (inPuzzles() ? menuOld && menuOld(e) : menu());
  /* The last lesson's button says what comes next. */
  if (nextBtn) new MutationObserver(() => {
    const L = cur();
    if (L && L.basic && ORDER.indexOf(L.id) === ORDER.length - 1 && nextBtn.textContent !== 'Play a whole game') nextBtn.textContent = 'Play a whole game';
  }).observe(nextBtn, { childList: true, characterData: true, subtree: true });

  /* The course's lessons count towards the grade as the first lessons (about 30 to 28 kyu), not by their place in the list. */
  if (G.grade && G.grade.lesson) {
    const g = G.grade.lesson;
    G.grade.lesson = (id, kyu, res) => g(id, String(id).startsWith('file:basic-') ? 30 - 2 * ORDER.indexOf(id) / (ORDER.length - 1) : kyu, res);
  }

  /* Ways in: "Teach me" (the welcome's choice 3 and the chat), "lessons", "course", "basic course". "Level 1" and "learn by
     playing" still start the whole game straight away (course.js); "basic rules" still starts the step-by-step teacher. */
  const inPuzzles = () => !!(G.isPuzzle && G.isPuzzle());
  const showMenu = G.showMenu;
  G.showMenu = () => (inPuzzles() ? showMenu() : inCourse() ? menu() : start());
  const lessonAsk = q => { try { const r = window.GoCoach.reply(q, { n: 9 }); return !!(r && ['teach', 'menu'].includes(r.action)); } catch (e) { return false; } };
  const COURSE_RE = /^\s*((the |show (me )?the )?(basic )?course|course list)\s*[?.!]*\s*$/i;
  /* inside a lesson the chat asks lessonReply, not askCoach: "Course" there shows the list too */
  const C = window.GoCoach, lessonReply = C && C.lessonReply;
  if (lessonReply) C.lessonReply = (E, q, info) => (COURSE_RE.test(q) && inCourse() ? { action: 'menu' } : lessonReply(E, q, info));
  const ask = G.askCoach;
  G.askCoach = q => {
    if (COURSE_RE.test(q)) { menu(); return true; }
    if (!inPuzzles() && !(G.teaching && G.teaching.on) && !/\b(level\s*(1|one)|learn(ing)? by playing)\b/i.test(q) && lessonAsk(q)) { start(); return true; }
    return ask ? ask(q) : false;
  };
  Object.assign(G, { basicCourse: start, basicMenu: menu });
})();
