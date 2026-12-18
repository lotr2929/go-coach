/* Live Go Board: gives the board a device memory that lasts between visits (claude.ai keeps nothing from one opening of the
   board to the next). Board only: never part of Go Coach.
   Boon, 18 Dec 2026: the board behaves exactly as the app. Not signed in, every opening starts fresh; signing in (as Board, or
   any name) brings that account back; signing out starts fresh; Clear Account empties the account. So this file only remembers
   what a phone would keep for the app, and account.js applies the app's own rules to it:
   - Everything the app keeps (every 'gocoach.' name and the accounts, 'gcacct...') is copied to the board's database, document
     keep/state, a few seconds after it changes and when the board is hidden.
   - At the first opening in a visit (this tab), that copy replaces the device's storage and the board reloads once, so account.js
     reads it as if the device had kept it: the player starts as a guest and an account comes back when they sign in.
   - Any later reload in the same visit (signing in or out, Clear Account, ↻, a new version of the board) keeps the device's
     storage, which is newer than the copy. The game in progress is carried across it as ↻ does (refresh.js), unless the
     reload signed someone in or out or cleared the account.
   Nothing is saved until the copy has been read, so an empty board never overwrites it. */
(() => {
  'use strict';
  if (!window.claude) return;
  const DOC = 'keep/state', VISIT = 'lgb.visit', SKIP = new Set(['gocoach.telemetry']);
  const LIVE = 'gcacct:live', BIG = 700000; /* characters: the chat histories are left out above this */
  const mine = k => !!k && (k.startsWith('gocoach.') || k.startsWith('gcacct')) && !SKIP.has(k);
  const ls = (() => { try { return window.localStorage; } catch (e) { return null; } })();
  const ss = (() => { try { return window.sessionStorage; } catch (e) { return null; } })();
  if (!ls || !ss) return;
  const get = (s, k) => { try { return s.getItem(k); } catch (e) { return null; } };
  const set = (s, k, v) => { try { if (v === null) s.removeItem(k); else s.setItem(k, v); } catch (e) { /* storage full */ } };
  const allKeys = () => { const out = []; for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (mine(k)) out.push(k); } return out; };

  function snapshot() {
    const keys = {};
    for (const k of allKeys()) keys[k] = get(ls, k);
    if (JSON.stringify(keys).length > BIG) for (const k of Object.keys(keys)) if (k.endsWith('chatPast')) delete keys[k];
    return keys;
  }

  /* How the board log and its Drive copy are doing, kept with the copy so Claude can see why the log stops (Boon, 15 Dec 2026). */
  const status = () => { try { const D = window.lgbDrive; return JSON.stringify({ log: window.lgbLog || null, logError: window.lgbLogError || '', drive: D ? D.state : null }); } catch (e) { return ''; } };

  /* On the phone a database call can go unanswered (boardlog.js), so each one gets ten seconds. window.lgbKeep: Settings shows it
     (boardstatus.js). */
  const within = (p, what) => Promise.race([p, new Promise((ok, no) => setTimeout(() => no(new Error(what + ' had no answer in 10 s')), 10000))]);
  const state = window.lgbKeep = { stage: 'starting', saved: '', error: '' };
  const hm = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  let db = null, last = '', writing = false;
  async function save() {
    if (!db || writing) return;
    const text = JSON.stringify(snapshot()), board = status(), both = text + board;
    if (both === last) return;
    writing = true;
    try { await within(db.doc(DOC).set({ v: 2, keys: text, board, at: new Date().toISOString() }), 'saving'); last = both; state.saved = hm(); state.error = ''; }
    catch (e) { state.error = String(e && e.message || e); /* tried again later */ }
    writing = false;
  }

  /* A reload during the visit: main.js starts a new game unless someone just signed in, so the game in progress is carried
     across in sessionStorage (CARRY) and put back straight after, as ↻ does. Not when the reload signed in or out or cleared
     the account: account.js has then already changed who is playing, or removed the game. The chat follows the game
     (chatlog.js reads gocoach.reloadChat). */
  const CARRY = 'lgb.carryGame', liveAtLoad = get(ls, LIVE);
  function carryGame() {
    try {
      const G = window.GC, P = G.Play;
      if (get(ls, LIVE) !== liveAtLoad || !get(ls, 'gocoach.game') || !(P && P.s && P.s.moves.length)) return;
      set(ss, CARRY, JSON.stringify(G.gameRecord()));
      if (!get(ss, 'gocoach.reloadChat')) set(ss, 'gocoach.reloadChat', JSON.stringify(G.load(G.KEY.chat, null)));
    } catch (e) { /* nothing carried */ }
  }
  try {
    const rec = get(ss, CARRY), G = window.GC;
    set(ss, CARRY, null);
    if (rec && get(ss, VISIT) && !(G.Play.s && G.Play.s.moves.length)) { G.store(G.KEY.game, JSON.parse(rec)); G.restoreGame(); }
  } catch (e) { /* the game could not be put back */ }

  function startSaving() {
    state.stage = 'saving';
    setInterval(save, 4000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') save(); });
    window.addEventListener('pagehide', () => { carryGame(); save(); });
  }

  (async () => {
    /* One database handle for the whole board (window.lgbDb, shared with lgb.js and boardlog.js). */
    try { db = await within(window.lgbDb = window.lgbDb || window.claude.use('db'), 'opening the database'); }
    catch (e) { state.stage = 'no database'; state.error = String(e && e.message || e); return; }
    if (!db) { state.stage = 'no database'; return; }
    if (get(ss, VISIT)) return startSaving(); /* a reload during the visit: the device's storage is the newest */
    let data = null;
    try { const d = await within(db.doc(DOC).get(), 'reading'); data = d.exists ? d.data() : null; } catch (e) { state.stage = 'could not read'; state.error = String(e && e.message || e); return; } /* unreadable: save nothing */
    set(ss, VISIT, '1');
    if (!data || !data.keys) return startSaving(); /* nothing kept yet */
    let keys;
    try { keys = JSON.parse(data.keys); } catch (e) { return; }
    for (const k of allKeys()) set(ls, k, null);
    for (const k of Object.keys(keys)) set(ls, k, keys[k]);
    /* A copy from before 18 Dec 2026 held only the 'gocoach.' names, always signed in: account.js now puts it away under
       its name (normally "board"), so signing in as Board brings it back. */
    if (data.v !== 2) set(ls, LIVE, data.acct || 'board');
    location.reload();
  })();
})();
