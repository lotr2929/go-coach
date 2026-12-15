/* Live Go Board: keeps the board's history between visits and updates (Boon, 15 Dec 2026: "The artifact still refreshes to a
   clean slate every time it is opened or updated. Can it keep its history?"). Board only: never part of Go Coach, which starts
   a guest afresh at every open on purpose (account.js).
   Everything Go Coach keeps on the device under a 'gocoach.' name (the game, the chat and its history, settings, lesson ticks,
   grade) is copied to the board's database, document keep/state, a few seconds after it changes and when the board is hidden.
   When the board opens, that copy is put back and the board reloads once, signed in for this visit (account.js keeps a signed-in
   visit across a reload), so every part of the app reads it. The name is the one signed in when it was saved, or "board".
   A reload during a visit (↻) does not put the copy back: what is on the device is newer. Nothing is saved until the copy has
   been read, so an empty board never overwrites it. */
(() => {
  'use strict';
  if (!window.claude) return;
  const DOC = 'keep/state', FLAG = 'lgb.restored', OWN = 'gocoach.', SKIP = new Set(['gocoach.telemetry']);
  const LIVE = 'gcacct:live', SESS = 'gcacct:session', JUST = 'gcacct:just', BIG = 700000; /* characters: the chat history is left out above this */
  const ls = (() => { try { return window.localStorage; } catch (e) { return null; } })();
  const ss = (() => { try { return window.sessionStorage; } catch (e) { return null; } })();
  if (!ls || !ss) return;
  const get = (s, k) => { try { return s.getItem(k); } catch (e) { return null; } };
  const set = (s, k, v) => { try { if (v === null) s.removeItem(k); else s.setItem(k, v); } catch (e) { /* storage full */ } };

  function snapshot() {
    const keys = {};
    for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (k && k.startsWith(OWN) && !SKIP.has(k)) keys[k] = get(ls, k); }
    if (JSON.stringify(keys).length > BIG) delete keys['gocoach.chatPast'];
    return { acct: get(ls, LIVE) || 'board', keys };
  }

  /* How the board log and its Drive copy are doing, kept with the history so Claude can see why the log stops (Boon, 15 Dec 2026:
     the log saved nothing after 7:28 am and only Settings showed why). */
  const status = () => { try { const D = window.lgbDrive; return JSON.stringify({ log: window.lgbLog || null, logError: window.lgbLogError || '', drive: D ? D.state : null }); } catch (e) { return ''; } };

  /* On the phone a database call can go unanswered (boardlog.js), so each one gets ten seconds. window.lgbKeep: Settings shows it
     (boardstatus.js). */
  const within = (p, what) => Promise.race([p, new Promise((ok, no) => setTimeout(() => no(new Error(what + ' had no answer in 10 s')), 10000))]);
  const state = window.lgbKeep = { stage: 'starting', saved: '', error: '' };
  const hm = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  let db = null, last = '', writing = false;
  async function save() {
    if (!db || writing) return;
    const snap = snapshot(), text = JSON.stringify(snap.keys), board = status(), both = text + board;
    if (both === last) return;
    writing = true;
    try { await within(db.doc(DOC).set({ acct: snap.acct, keys: text, board, at: new Date().toISOString() }), 'saving'); last = both; state.saved = hm(); state.error = ''; }
    catch (e) { state.error = String(e && e.message || e); /* tried again later */ }
    writing = false;
  }
  function startSaving() {
    state.stage = 'saving';
    setInterval(save, 4000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') save(); });
    window.addEventListener('pagehide', save);
  }

  /* A reload during a visit (the board updated, or the page reloaded) keeps everything on the device, but main.js starts a
     new game, since the player did not just sign in. Put the kept game back, unless a game is already on the board (↻ put
     it back, refresh.js). Boon, 15 Dec 2026: "The game I was playing is not kept." */
  function gameBack(data) {
    try {
      const G = window.GC, P = G.Play, rec = data && data.keys && JSON.parse(data.keys)['gocoach.game'];
      if (!rec || (P.s && P.s.moves.length)) return;
      const g = JSON.parse(rec);
      if (!JSON.parse(g.s).moves.length) return;
      G.store(G.KEY.game, g);
      G.restoreGame();
    } catch (e) { /* the game could not be put back */ }
  }

  (async () => {
    /* One database handle for the whole board (window.lgbDb, shared with lgb.js and boardlog.js). */
    try { db = await within(window.lgbDb = window.lgbDb || window.claude.use('db'), 'opening the database'); }
    catch (e) { state.stage = 'no database'; state.error = String(e && e.message || e); return; }
    if (!db) { state.stage = 'no database'; return; }
    const restored = get(ss, FLAG);
    set(ss, FLAG, null);
    const live = get(ls, LIVE);
    if (restored) return startSaving(); /* just put back */
    let data = null;
    try { const d = await within(db.doc(DOC).get(), 'reading'); data = d.exists ? d.data() : null; } catch (e) { state.stage = 'could not read'; state.error = String(e && e.message || e); return; } /* unreadable: save nothing */
    if (live && get(ss, SESS) === live) { gameBack(data); return startSaving(); } /* a reload during a visit */
    if (!data || !data.keys) return startSaving(); /* nothing kept yet */
    let keys;
    try { keys = JSON.parse(data.keys); } catch (e) { return; }
    for (let i = ls.length - 1; i >= 0; i--) { const k = ls.key(i); if (k && k.startsWith(OWN) && !SKIP.has(k)) set(ls, k, null); }
    for (const k of Object.keys(keys)) set(ls, k, keys[k]);
    const acct = data.acct || 'board';
    set(ls, LIVE, acct); set(ss, SESS, acct); set(ss, JUST, acct); set(ss, FLAG, '1'); /* JUST: main.js then restores the game */
    location.reload();
  })();
})();
