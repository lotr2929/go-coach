/* Go Coach — KataGo on the player's device (Boon, 16 Dec 2026: Go Coach moves to KataGo; the rules-based app lives on as
   Coach2Go). KataGo's g170 b10c128 network (public domain, CC0), converted to ONNX (tools/katago/to-onnx.py --fp16; kept as base64 text), run by
   ONNX Runtime Web 1.22.0 (MIT licence, Microsoft) in a Web Worker, so the page never waits on it. The files are in katago/
   (about 17 MB, downloaded once from Go Coach's own site and kept by the service worker; nothing about the player is sent).
   The network's inputs come from kataboard.js and its search from katasearch.js.
   This one file is both the page's helper (window.GoKata) and the worker's script, as parallel.js is.
   The computer's move: GoKata.choose (play.js), at a rank as before (rank.js gives the strength setting x for the rank).
   The coach's analysis in a game: GoKata.analyse (coaching.js); everything else that judges a position goes through
   katahook.js, which sends the rules engine's analysis to KataGo once it has loaded.
   One or the other, never both (Boon, 18 Dec 2026: "Better to have the user wait. Unless, for some reason, KataGo fails. Then
   the rules engine can take over ... Use one or the other. Don't jump around."): while KataGo starts, everything that needs it
   waits (settle), with "KataGo is starting…" in the chat; only if KataGo fails (cannot run here, takes longer than LOAD_LIMIT
   to start, or an answer goes wrong) does the rules engine take over, for the rest of the visit. */
(function () {
  'use strict';
  /* ---------- inside the worker ---------- */
  if (typeof document === 'undefined' && typeof importScripts === 'function') {
    importScripts('kataboard.js', 'katasearch.js', 'katago/ort.wasm.min.js');
    const K = self.GoKataBoard, S = self.GoKataSearch, ort = self.ort;
    ort.env.wasm.numThreads = 1; /* one core: four were no faster on Boon's phone (16 Dec 2026), and need special headers */
    ort.env.wasm.wasmPaths = new URL('katago/', self.location.href).href;
    /* The network is kept as base64 text (katago/<net>.onnx.txt): the claude.ai artifact (the board) cannot serve .onnx
       files, and both copies use the same files. The site compresses text, so the download is about the network's own size.
       The page says which network to load (b10c128, or b6c96 on a slow phone) and can load the other one instead. */
    let session = null;
    function load(net) {
      session = fetch(new URL('katago/' + net + '.onnx.txt', self.location.href).href)
        .then(r => { if (!r.ok) throw new Error('network file ' + r.status); return r.text(); })
        .then(t => { const bin = atob(t.trim()), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; })
        .then(bytes => ort.InferenceSession.create(bytes, { executionProviders: ['wasm'] }));
      session.then(() => self.postMessage({ ready: true, net }), err => self.postMessage({ failed: String(err && err.message || err) }));
    }
    /* The network on one position: policy (probabilities over legal moves; index n * n is a pass), value (the player to move's
       chance of winning), lead (points ahead, for the player to move), ownership (+1 the player to move's, -1 the opponent's). */
    async function evaluate(pos, root) {
      const n = pos.n, N = n * n, g = K.geom(n), f = K.features(pos, root), sess = await session;
      const out = await sess.run({ spatial: new ort.Tensor('float32', f.spatial, [1, K.NSP, n, n]), global: new ort.Tensor('float32', f.global, [1, K.NGL]) });
      const logits = out.policy.data, policy = new Float32Array(N + 1);
      let mx = out.pass.data[0];
      for (let i = 0; i < N; i++) if (K.legal(g, pos.board, pos.ko, i, pos.turn)) { policy[i] = 1; mx = Math.max(mx, logits[i]); }
      let sum = 0;
      for (let i = 0; i <= N; i++) if (i === N || policy[i]) { policy[i] = Math.exp((i === N ? out.pass.data[0] : logits[i]) - mx); sum += policy[i]; }
      for (let i = 0; i <= N; i++) policy[i] /= sum;
      const v = out.value.data, e = [Math.exp(v[0]), Math.exp(v[1]), Math.exp(v[2])], es = e[0] + e[1] + e[2];
      const ownership = Float32Array.from(out.ownership.data, Math.tanh);
      return { policy, value: (e[0] + 0.5 * e[2]) / es, lead: out.score.data[0] * 20, ownership };
    }
    self.onmessage = async e => {
      const { id, pos, visits, net, bench } = e.data;
      if (net) { load(net); return; }
      try {
        if (bench) { /* the phone's speed: the middle of `bench` timed looks, after one to warm up */
          await evaluate(pos, true);
          const ms = [];
          for (let k = 0; k < bench; k++) { const t = performance.now(); await evaluate(pos, true); ms.push(performance.now() - t); }
          self.postMessage({ id, r: ms.sort((a, b) => a - b)[bench >> 1] });
        } else self.postMessage({ id, r: await S.search(pos, evaluate, { visits }) });
      } catch (err) { self.postMessage({ id, error: String(err && err.message || err) }); }
    };
    return;
  }

  /* ---------- on the page ---------- */
  const MAX_VISITS = 64, UNREAD = 0.5, T_MAX = 2;
  const LOAD_LIMIT = 120000; /* two minutes to start, the first visit's download (about 19 MB) included */
  let worker = null, state = 'off', seq = 0, settling = null; /* state: off, loading, ready, failed */
  /* Which network this phone uses (Boon, 18 Dec 2026: "Add b6"), chosen once and kept: b10c128, or the smaller and about three
     times faster b6c96 on a slow phone. The first time, b6 is loaded and timed on an empty 9x9 board; if one look takes at most
     FAST ms, b10 would answer a Hint in a few seconds, so b10 is loaded and used; otherwise b6 stays. Never both in one visit. */
  const NET_KEY = 'gocoach.kataNet', FAST = 40;
  let net = null;
  const kept = () => { try { return localStorage.getItem(NET_KEY); } catch (e) { return null; } };
  const keep = v => { try { localStorage.setItem(NET_KEY, v); } catch (e) {} };
  const told = () => { if (typeof document !== 'undefined') document.dispatchEvent(new Event('gc:katago')); }; /* the move lists show who plays (chatmoves.js, computer.js) */
  /* KataGo failed: the rules engine takes over for the rest of the visit. */
  function fail(why) {
    if (state === 'failed') return;
    state = 'failed'; console.warn('KataGo stopped: ' + why);
    if (worker) worker.terminate();
    for (const f of waiting.values()) f({ error: 'failed' });
    told();
  }
  /* Resolves to 'ready' or 'failed' once KataGo has started or failed; starts it if it has not begun. While it waits, the chat
     says "KataGo is starting…" (chatlog.js chatBusy). */
  function settle() {
    if (state === 'off') start();
    if (state === 'ready' || state === 'failed') return Promise.resolve(state);
    if (!settling) settling = new Promise(res => {
      const G = typeof window !== 'undefined' && window.GC, note = window.GoText ? window.GoText.T('chat.kata-starting') : '';
      if (G && G.chatBusy && note) G.chatBusy(note);
      const timer = setTimeout(() => fail('took too long to start'), LOAD_LIMIT);
      const done = () => {
        if (state !== 'ready' && state !== 'failed') return;
        document.removeEventListener('gc:katago', done); clearTimeout(timer);
        const busy = document.querySelector('.chatLog .msg.busy');
        if (G && G.chatBusy && busy && busy.textContent === note) G.chatBusy('');
        res(state);
      };
      document.addEventListener('gc:katago', done);
    });
    return settling;
  }
  const waiting = new Map();
  function start() {
    if (worker || state === 'failed') return;
    if (typeof Worker === 'undefined' || typeof WebAssembly === 'undefined') { fail('this browser cannot run it'); return; }
    state = 'loading';
    try { worker = new Worker('katago.js'); } catch (err) { fail('no worker'); return; }
    const chosen = kept() === 'b6c96' || kept() === 'b10c128' ? kept() : null;
    worker.onmessage = e => {
      const d = e.data;
      if (d.ready && state === 'loading' && !chosen && d.net === 'b6c96' && !net) { measure(); return; }
      if (d.ready) { if (state === 'loading') { net = d.net; state = 'ready'; told(); } }
      else if (d.failed) fail('could not start: ' + d.failed);
      else { const f = waiting.get(d.id); if (f) f(d); }
    };
    worker.onerror = () => fail('worker error');
    worker.postMessage({ net: chosen || 'b6c96' });
  }
  /* The first visit: time b6 on this phone, then keep it or load b10 (see NET_KEY). */
  function measure() {
    const E = window.GoEngine, pos = window.GoKataBoard.fromState(E.newState(9));
    pos.board = Int8Array.from(pos.board); pos.prev = pos.prev.map(p => ({ board: Int8Array.from(p.board), ko: p.ko }));
    const id = ++seq;
    waiting.set(id, d => {
      waiting.delete(id);
      if (d.error) { fail(d.error); return; }
      const pick = d.r <= FAST ? 'b10c128' : 'b6c96';
      keep(pick);
      if (pick === 'b6c96') { net = pick; state = 'ready'; told(); } else worker.postMessage({ net: pick });
    });
    worker.postMessage({ id, pos, bench: 5 });
  }
  /* KataGo's search from a Go Coach game state. Resolves to katasearch.js's result, or null if KataGo is not ready or failed. */
  /* Waits while KataGo starts; null once it has failed (the caller then uses the rules engine). */
  async function think(s, visits) {
    if (state !== 'ready' && await settle() !== 'ready') return null;
    const K = window.GoKataBoard, pos = Object.assign(K.fromState(s), { passes: s.passes || 0 });
    pos.board = Int8Array.from(pos.board); pos.prev = pos.prev.map(p => ({ board: Int8Array.from(p.board), ko: p.ko }));
    const id = ++seq;
    return new Promise(res => {
      const timer = setTimeout(() => { waiting.delete(id); fail('no answer'); res(null); }, 20000 + visits * 500); /* stuck: the rules engine takes over */
      waiting.set(id, d => { clearTimeout(timer); waiting.delete(id); if (d.error && d.error !== 'failed') fail(d.error); res(d.error ? null : d.r); });
      worker.postMessage({ id, pos, visits });
    });
  }
  /* The coach's analysis with KataGo (coaching.js strongAnalysis), in the shape the rules engine's analysis has: moves the
     search looked at enough, most visited first ({ move, winrate, visits }), and ownership and lead turned to Black's side
     (own +1 Black's, diff Black's points ahead), as search.js gives them. `ms` (the rules engine's time) sets the number of
     positions, 8 to 32: the coach always asks for 6 s (engine.js coachLevel 'expert'), which was 150 positions and over 10 s
     on Boon's phone (16 Dec 2026); 32 is about 2 s there and already far stronger than the rules engine. Null if KataGo is not ready or failed: the rules engine analyses instead. */
  async function analyse(s, ms) {
    const visits = Math.min(32, Math.max(8, Math.round(ms / 150))), r = await think(s, Math.max(8, visits >> 1));
    if (!r) return null;
    const sign = s.turn === 1 ? 1 : -1, own = Float32Array.from(r.ownership, v => v * sign);
    /* Five options, each judged the same way (Boon, 17 Dec 2026: "Why are the %ages for B and C higher than the rest? Should
       the hints be ranked so that the best is first?"). The search picks the candidates (most visited, then the network's next
       favourites); each then gets its own look of a quarter of the positions (at least 4), so the % and points of all five
       are comparable, and they are listed best first. winrate and lead are for the player to move. */
    const cands = r.moves.filter(m => m.move >= 0 && m.visits >= 2).concat(r.moves.filter(m => m.move >= 0 && m.visits < 2).sort((a, b) => b.prior - a.prior));
    const each = Math.max(4, visits >> 2), moves = [];
    for (const m of cands) {
      if (moves.length >= 5) break;
      const t = window.GoEngine.clone(s);
      if (!window.GoEngine.play(t, m.move).ok) continue;
      const a = await think(t, each);
      if (a) moves.push({ move: m.move, winrate: 1 - a.winrate, lead: -a.lead, visits: each, prior: m.prior });
    }
    moves.sort((a, b) => b.winrate - a.winrate || b.lead - a.lead);
    return { moves, own, diff: r.lead * sign, sims: visits };
  }
  /* Who owns each point, from one look by the network (about 40 ms on a phone): { own (+1 Black's), diff (Black's points ahead,
     komi included), sims: 1, kata: true }, or null if KataGo is not ready. A finished game is looked at as if still open. */
  async function ownership(s) {
    const r = await think(Object.assign({}, s, { passes: 0 }), 1);
    if (!r) return null;
    const sign = s.turn === 1 ? 1 : -1;
    return { own: Float32Array.from(r.ownership, v => v * sign), diff: r.lead * sign, sims: 1, kata: true };
  }
  /* Picks from `list` in proportion to weight(item). */
  function weighted(list, weight) {
    const w = list.map(weight), total = w.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    for (let i = 0; i < list.length; i++) { r -= w[i]; if (r <= 0) return list[i]; }
    return list[list.length - 1];
  }
  /* The computer's move at `opts.rank` (kyu). The strength setting x (rank.js: 0 strongest, 1 weakest) sets how many positions
     KataGo looks at (64 at the strongest, 1 at the weakest), how freely it picks a move other than its best (temperature
     x * 2 over visits and the network's liking), and, as before, how often it plays a plausible move without reading.
     Not yet measured against KataGo's human-style model, so the ranks are estimates (Boon, 16 Dec 2026).
     Returns { move, note, winrate } (move -1 a pass), or null if cancelled. E is engine.js. */
  async function choose(E, s, color, opts) {
    opts = opts || {};
    const R = window.GoRank;
    if (await settle() !== 'ready') return R.choose(E, window.GoSearch, s, color, opts); /* KataGo failed: the rules engine plays */
    const x = R.xFor(s.n, opts.rank == null ? R.WEAKEST : opts.rank);
    const cands = E.candidates(s, color, 0.6);
    const noteFor = m => { const c = cands.find(q => q.move === m); return E.describe(c || { why: [], edge: -1 }); };
    if (cands.length && Math.random() < x * x * UNREAD) {
      const pick = cands[(Math.random() * Math.min(5, cands.length)) | 0];
      return { move: pick.move, note: noteFor(pick.move) };
    }
    const visits = Math.max(1, Math.round(MAX_VISITS * (1 - x) * (1 - x)));
    const r = await think(s, visits);
    if (opts.cancelled && opts.cancelled()) return null;
    if (!r) return R.choose(E, window.GoSearch, s, color, opts); /* KataGo failed just now: the rules engine plays from here on */
    const temp = x * T_MAX, best = r.moves[0];
    let pick = best;
    if (temp > 0.05) {
      const pool = r.moves.filter(m => m.move >= 0 || m === best);
      if (pool.length) pick = weighted(pool, m => Math.pow(m.visits + 3 * m.prior, 1 / temp));
    }
    const winrate = pick.winrate != null ? pick.winrate : r.winrate;
    if (pick.move < 0) return { move: -1, note: E.nothingLeft(), winrate };
    return { move: pick.move, note: noteFor(pick.move), winrate };
  }

  /* Load KataGo a moment after the app opens, so the first game's moves can use it. */
  if (typeof window !== 'undefined') window.addEventListener('load', () => setTimeout(start, 2000));
  window.GoKata = { choose, think, analyse, ownership, start, settle, status: () => state, ready: () => state === 'ready', net: () => (net || 'b10c128').replace(/c\d+$/, '') };
})();
