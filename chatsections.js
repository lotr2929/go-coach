/* Go Coach — the chat in sections (Boon, 13 Dec 2026; tried on the artifact first).
   The chat used to fold message by message: only the newest coach's message stayed open, so an explanation folded away as soon
   as the task after it arrived, and nothing showed what was finished. Now it folds by topic:
   - A section starts with each thing you start: something you type, or a lesson, puzzle or course that opens. It has a heading
     bar with its title and its state: "✓ Done", "✓ Answered".
   - The section you are in stays open in full (only the coach's "Position" and "Your move" notes in a game still fold).
   - Earlier sections fold to their heading bar, greyed once dealt with; tap a bar to open or close it. A section still
     waiting for you stays open until you move on.
   - When a new section starts, the chat shows it from its heading, so you read the explanation first.
   It only arranges what chatlog.js draws (the current session, .now); the history and what is kept are unchanged.
   Its look is in panels.css; its words in docs/text/en/sections.md. The headings it recognises (HEAD_RE) are the coach's own. */
(() => {
  'use strict';
  const G = window.GC;
  const T = (k, v) => window.GoText.T('sections.' + k, v);
  const box = document.querySelector('#chat .chatLog:not(#movesPanel)'); /* not the moves panel (movespanel.js), which shares the class */
  if (!box) return;

  const HEAD_RE = /^\**(Step \d+:[^\n]*|Lesson \d+ of \d+[^\n]*|Lesson by grade:[^\n]*|Puzzle:[^\n]*|The Basic course[^\n]*|Learn by playing[^\n]*|Teaching mode[^\n]*)/;
  const plain = t => t.replace(/\*\*/g, '').replace(/[.:]\s*$/, '').trim();
  /* Only a lesson's own heading names a lesson (the course game's notes do not): a course lesson is headed by its moment in the
     game, then "Lesson 1 – …" (learn.js). */
  const LESSON_RE = /^\**([^\n]+\n\**Lesson \d+ – |Lesson \d+ of \d+|Lesson by grade:|Puzzle:)/;
  const lessonOf = node => {
    if (node.dataset.lesson) return node.dataset.lesson;
    const t = (node.textContent || '').slice(0, 200);
    if (!LESSON_RE.test(t)) return '';
    const L = G.Lesson, curL = L && L.on && G.LS.list[L.idx];
    if (curL && curL.title && t.includes(curL.title)) return curL.id;
    const any = (G.LS && G.LS.list || []).find(x => x.title && t.includes(x.title));
    return any ? any.id : '';
  };
  /* A lesson that opens: its heading message is tagged with the lesson, so the section knows whether it is done. */
  const open = G.openLesson;
  if (open) G.openLesson = (i, more) => {
    const id = G.LS.list[i] && G.LS.list[i].id;
    try { return open(i, more); } finally {
      /* tag the heading just said, now, before the chat is rearranged */
      const hs = [...box.querySelectorAll('.msg.coach')].filter(n => !n.dataset.lesson && LESSON_RE.test((n.textContent || '').slice(0, 200)));
      if (id && hs.length) hs[hs.length - 1].dataset.lesson = id;
    }
  };

  const state = new WeakMap(); /* first node of a section -> { shut: true/false } chosen by a tap */
  let busy = false, lastFirst = null;

  function sections(nodes) {
    const out = [];
    let cur = null;
    const begin = (first, kind, title) => { cur = { first, kind, title, nodes: [] }; out.push(cur); };
    for (const n of nodes) {
      const coach = n.classList && n.classList.contains('coach');
      const text = (n.textContent || '').trim();
      if (n.classList && n.classList.contains('stamp')) { if (!cur) begin(n, 'start', ''); cur.nodes.push(n); continue; }
      if (n.classList && n.classList.contains('user')) { begin(n, 'ask', '“' + text + '”'); cur.nodes.push(n); continue; }
      const h = coach ? (n.innerText || text).match(HEAD_RE) : null;
      if (h) {
        const les = coach && /^Step \d+:/.test(h[1]) && (n.innerText || text).match(/\n\**(Lesson \d+ – [^\n]*)/); /* the course: "Step 1: … / Lesson 1 – …" */
        const title = les ? plain(h[1]).replace(/:.*/, '') + ' · ' + plain(les[1]) : plain(h[1]);
        /* "Teach me" followed straight away by its lesson: one section, starting with what you asked */
        if (cur && cur.kind === 'ask' && cur.nodes.length === 1) { cur.kind = 'lesson'; cur.lesson = lessonOf(n); }
        else if (cur && cur.kind === 'lesson' && !cur.lesson) { cur.title = title; cur.lesson = lessonOf(n); } /* a course or step introduction, then its lesson */
        else { begin(n, 'lesson', title); cur.lesson = lessonOf(n); }
        cur.nodes.push(n); continue;
      }
      const welcome = coach && text.slice(0, 20).includes(T('welcome'));
      if (!cur || cur.kind === 'start') begin(n, welcome ? 'welcome' : 'note', welcome ? T('welcome') : plain(text.split('\n')[0]).slice(0, 60));
      cur.nodes.push(n);
    }
    return out;
  }
  function status(s, last) {
    const L = G.Lesson;
    if (s.kind === 'lesson' && s.lesson) {
      if (L && L.done && L.done.has(s.lesson)) return [T('done'), 'done'];
      const now = L && L.on && G.LS.list[L.idx];
      if (now && now.id === s.lesson && now.type === 'info') return ['', ''];
      if (now && now.id === s.lesson && L.status !== 'win') return ['', 'turn']; /* still open for you, with no label (Boon found "Your turn" confusing) */
      return [last ? '' : T('not-finished'), ''];
    }
    if (s.kind === 'ask') return s.nodes.some(n => n.classList && n.classList.contains('coach')) ? [T('answered'), 'done'] : [T('waiting'), ''];
    return ['', 'done'];
  }
  function organise() {
    const now = box.querySelector(':scope > .now');
    if (!now || busy) return;
    busy = true;
    const nodes = [];
    for (const c of [...now.children]) {
      if (c.classList.contains('sec')) nodes.push(...c.querySelector(':scope > .secBody').children);
      else nodes.push(c);
    }
    const secs = sections(nodes);
    const wasBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 40;
    now.textContent = '';
    secs.forEach((s, k) => {
      const last = k === secs.length - 1;
      const [st, cls] = status(s, last);
      const w = document.createElement('div');
      w.className = 'sec' + (cls === 'done' ? ' done' : '');
      const head = document.createElement('button');
      head.type = 'button'; head.className = 'secHead';
      head.append(Object.assign(document.createElement('span'), { className: 't', textContent: s.title || T('chat') }),
        Object.assign(document.createElement('span'), { className: 'st' + (cls === 'turn' ? ' turn' : ''), textContent: st }),
        Object.assign(document.createElement('span'), { className: 'car', textContent: '▾' }));
      const body = document.createElement('div'); body.className = 'secBody';
      body.append(...s.nodes);
      const chosen = state.get(s.first);
      const shut = chosen ? chosen.shut : !(last || cls === 'turn');
      w.classList.toggle('shut', shut);
      head.querySelector('.car').textContent = shut ? '▸' : '▾';
      head.addEventListener('click', () => {
        const sh = !w.classList.contains('shut');
        w.classList.toggle('shut', sh); head.querySelector('.car').textContent = sh ? '▸' : '▾';
        state.set(s.first, { shut: sh });
      });
      /* the welcome and a lone note need no bar */
      if (s.kind !== 'start') w.append(head); else w.classList.remove('shut'); /* the welcome too gets a bar, and folds once you move on */
      w.append(body);
      now.append(w);
    });
    const lastSec = now.lastElementChild, first = secs.length ? secs[secs.length - 1].first : null;
    if (lastSec && first !== lastFirst) box.scrollTop += lastSec.getBoundingClientRect().top - box.getBoundingClientRect().top - 4; /* a new section: show it from its heading */
    else if (wasBottom) box.scrollTop = box.scrollHeight;
    lastFirst = first;
    if (typeof obs !== 'undefined') obs.takeRecords(); /* our own rearranging is not news */
    busy = false;
  }
  let queued = false;
  const later = () => { if (!queued) { queued = true; queueMicrotask(() => { queued = false; organise(); }); } };
  const obs = new MutationObserver(muts => { if (muts.some(m => m.target === box || (m.target.closest && m.target.closest('.now')))) later(); });
  obs.observe(box, { childList: true, subtree: true });
  /* A lesson won or a lesson opened changes a heading's state without a new message. */
  document.addEventListener('click', () => setTimeout(later, 0), true);
  /* A tap on a message in an open section does not fold it (buttons and links inside it still work). */
  box.addEventListener('click', e => {
    const m = e.target.closest('.sec:not(.shut) .msg.coach');
    if (m && m.dataset.head !== '1' && !e.target.closest('button, a')) e.stopPropagation();
  }, true);
  organise();
})();
