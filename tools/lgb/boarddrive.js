/* Live Go Board: the board log in Boon's Google Drive (Boon, 14 Dec 2026: "Yes, log to my Google Drive"). Board only: never part
   of Go Coach. Everything boardlog.js records also goes, as a readable page, into the Drive folder "Go Coach board log", through
   Boon's own Google Drive connector (the board declares the mcp capability: search_files, create_file, trash_file).
   Drive's connector cannot change a file's text, so about once a minute, when there is something new, the whole log of this
   stretch of play is written as a new file and the previous one is moved to Drive's bin (Drive empties it after 30 days).
   A stretch is kept on this device (localStorage 'lgbDrive') and named by the time it began, "Board log 2026-12-14 22.50.md",
   so nothing is ever written over: if the device forgets, the next stretch starts a new file. */
(() => {
  'use strict';
  const SERVER = 'Google Drive', FOLDER = 'Go Coach board log', KEY = 'lgbDrive', EVERY = 60000;
  const state = { stage: 'starting', saved: '', error: '' };
  let mcp = null, folder = null, busy = false, dirty = false;
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { return null; } };
  const keep = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} };
  let log = load();
  const hm = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

  window.lgbDrive = {
    state,
    add(entry) {
      if (!log || log.day !== entry.d) log = { day: entry.d, from: entry.item.at, lines: [], fileId: '' };
      log.lines.push(entry.item);
      keep(log); dirty = true;
    }
  };

  const WHO = { you: '**You:**', coach: '**Coach:**', do: '*' };
  const page = () => '# Go Coach board log, ' + log.day + ' from ' + log.from + '\n\n' +
    log.lines.map(l => '- ' + l.at + ' ' + (l.who === 'do' ? '*' + l.text.replace(/\*/g, '') + '*' : WHO[l.who] + ' ' + l.text.replace(/\n+/g, ' / '))).join('\n') + '\n';

  async function findFolder() {
    const q = "title = '" + FOLDER + "' and mimeType = 'application/vnd.google-apps.folder' and trashed = false";
    const r = (await mcp.callTool(SERVER, 'search_files', { query: q, excludeContentSnippets: true, pageSize: 1 })).payload || {};
    if (r.files && r.files[0]) return r.files[0].id;
    const made = (await mcp.callTool(SERVER, 'create_file', { title: FOLDER, contentMimeType: 'application/vnd.google-apps.folder' })).payload || {};
    return made.id;
  }
  async function save() {
    if (busy || !dirty || !log || !log.lines.length || state.stage === 'not allowed') return; /* not asked again until the board is reopened */
    busy = true; dirty = false;
    try {
      if (!folder) { state.stage = 'finding the folder'; folder = await findFolder(); }
      state.stage = 'saving';
      const made = (await mcp.callTool(SERVER, 'create_file', {
        title: 'Board log ' + log.day + ' ' + log.from.replace(':', '.') + '.md', parentId: folder,
        textContent: page(), contentMimeType: 'text/markdown', disableConversionToGoogleType: true
      })).payload || {};
      const old = log.fileId;
      log.fileId = made.id || ''; keep(log);
      if (old && old !== log.fileId) await mcp.callTool(SERVER, 'trash_file', { fileId: old }).catch(() => {}); /* the newer file has it all */
      state.saved = hm(); state.stage = 'saved'; state.error = '';
    } catch (e) {
      dirty = true; /* try again next time */
      state.error = (e && e.code) || String(e && e.message || e);
      state.stage = e && /needs_reauth|server_not_connected|not_in_manifest|approval_required|blocked_by_policy/.test(e.code) ? 'not allowed' : 'failed';
    }
    busy = false;
  }

  (async () => {
    if (!window.claude) { state.stage = 'no claude.ai connection'; return; }
    try { mcp = await window.claude.use('mcp'); } catch (e) {}
    if (!mcp) { state.stage = 'not available here'; return; }
    state.stage = 'ready';
    if (log && log.lines.length) dirty = true;
    setTimeout(save, 5000);
    setInterval(save, EVERY);
  })();
})();
