/* Live Go Board: the board log (Boon, 14 Dec 2026: "store every conversation and interaction so that you can see it and respond
   to it", "in a format that I can open and read too, like md"). Board only: never part of Go Coach.
   Everything typed, every coach reply, every button pressed and every move goes into the board's database, one document a day
   (Perth date): log/<YYYY-MM-DD> = { items: [{ at: 'HH:MM', who: 'you' | 'coach' | 'do', text }] }; a busy day continues in
   log/<YYYY-MM-DD>-2 and so on. Claude reads it and turns it into docs/board-log/<date>.md with tools/lgb/log2md.js. */
(() => {
  'use strict';
  const G = window.GC;
  if (!G || !G.chatRecord) return;
  const LETTERS = 'ABCDEFGHJKLMNOPQRST', MAX = 400; /* items per document, so none grows too big */
  const now = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Perth', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).reduce((o, p) => (o[p.type] = p.value, o), {});

  let db = null, day = '', part = 1, items = [], queue = [], writing = false, timer = null;
  const path = () => 'log/' + day + (part > 1 ? '-' + part : '');
  /* (14 Dec 2026) On the phone a write can reach the database without the board ever hearing back, which used to stop the log
     for good. Each call now gets ten seconds; Settings shows how the log is doing (boardstatus.js). */
  const LIMIT = 10000, state = window.lgbLog = { stage: 'starting', written: '', slow: 0, waiting: 0 };
  const within = (p, what) => Promise.race([p, new Promise((ok, no) => setTimeout(() => no(new Error(what + ' had no answer in 10 s')), LIMIT))]);
  const write = async () => {
    try { await within(db.doc(path()).set({ items }), 'saving'); state.written = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); }
    catch (e) { state.slow++; window.lgbLogError = String(e && e.message || e); } /* sent; the next write carries everything again */
  };
  function add(who, text) {
    text = String(text == null ? '' : text).trim();
    if (!text) return;
    const p = now();
    state.waiting = queue.length + 1;
    const entry = { d: p.year + '-' + p.month + '-' + p.day, item: { at: p.hour + ':' + p.minute, who, text: text.slice(0, 2000) } };
    queue.push(entry);
    if (window.lgbDrive) window.lgbDrive.add(entry); /* the copy in Google Drive (boarddrive.js) */
    if (db) { clearTimeout(timer); timer = setTimeout(save, 1500); }
  }
  /* The day's last document that still has room, and what it holds. */
  async function load() {
    for (part = 1; ; part++) {
      const snap = await within(db.doc(path()).get(), 'reading');
      if (!snap.exists) return [];
      const it = Array.isArray(snap.data().items) ? snap.data().items : [];
      if (it.length < MAX) return it;
    }
  }
  /* One write at a time; what arrives meanwhile waits for the next. */
  async function save() {
    if (writing) { clearTimeout(timer); timer = setTimeout(save, 1500); return; }
    writing = true;
    try {
      state.stage = 'writing';
      while (queue.length) {
        if (queue[0].d !== day) { day = queue[0].d; items = await load(); }
        while (queue.length && queue[0].d === day) {
          items.push(queue.shift().item);
          if (items.length >= MAX) { await write(); part++; items = []; }
        }
        if (items.length) await write();
        state.waiting = queue.length;
      }
      state.stage = 'ready';
    } catch (e) { day = ''; window.lgbLogError = String(e && e.message || e); /* read again next time, so nothing is written over; not signed in, or no permission: the board works as before; Settings shows it (boardstatus.js) */ }
    writing = false;
  }

  /* The chat: what you type (and the choices you tap) and every coach reply. */
  const record = G.chatRecord;
  G.chatRecord = function (who, text) {
    try { add(who === 'user' ? 'you' : 'coach', typeof text === 'string' ? text : (text && text.textContent) || ''); } catch (e) {}
    return record.apply(this, arguments);
  };

  /* Buttons, switches and lists, by their names. The chat's own buttons are left out: their words are logged as "you". */
  const label = el => (el.getAttribute('aria-label') || el.title || el.textContent || el.id || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  document.addEventListener('click', e => {
    const el = e.target.closest && e.target.closest('button, [role="button"], input[type="checkbox"], summary');
    if (!el) return;
    const inChat = el.closest('#chat') && !['btnChatSize'].includes(el.id) && !el.matches('[data-t="screen.clear"]');
    if (inChat || el.id === 'btnSend') return;
    add('do', (el.type === 'checkbox' ? (el.checked ? 'switched on ' : 'switched off ') : 'pressed ') + label(el.closest('label') || el));
  }, true);
  document.addEventListener('change', e => { if (e.target.matches && e.target.matches('select')) add('do', 'chose ' + label(e.target.labels && e.target.labels[0] || e.target) + ': ' + e.target.selectedOptions[0].textContent.trim()); }, true);

  /* Moves on the board in play (your game or a lesson): "Black D4", "White passes", and each new board. */
  let seen = null, seenLen = 0;
  setInterval(() => {
    let s = null;
    try { s = (G.lessonInfo && G.lessonInfo()) ? G.Lesson && G.Lesson.s : G.Play && G.Play.s; } catch (e) {}
    if (!s || !Array.isArray(s.moves)) return;
    if (s !== seen) { seen = s; seenLen = s.moves.length; add('do', 'board ' + s.n + 'x' + s.n + (s.moves.length ? ' (' + s.moves.length + ' moves in)' : '')); return; }
    if (s.moves.length < seenLen) { add('do', 'took back ' + (seenLen - s.moves.length) + ' move(s)'); seenLen = s.moves.length; return; }
    const fresh = s.moves.slice(seenLen).map(m => (m.c === 1 ? 'Black ' : 'White ') + (m.i < 0 ? 'passes' : LETTERS[m.i % s.n] + (s.n - ((m.i / s.n) | 0))));
    seenLen = s.moves.length;
    if (fresh.length) add('do', fresh.join(', '));
  }, 1000);

  (async () => {
    /* One database handle for the whole board (window.lgbDb, shared with lgb.js and boardkeep.js), opened with a time limit too. */
    if (!window.claude) { state.stage = 'no claude.ai connection'; return; }
    state.stage = 'opening the database';
    try { db = await within(window.lgbDb = window.lgbDb || window.claude.use('db'), 'opening the database'); }
    catch (e) { window.lgbLogError = String(e && e.message || e); }
    state.stage = db ? 'ready' : 'no database';
    if (db && queue.length) timer = setTimeout(save, 500);
  })();
})();
