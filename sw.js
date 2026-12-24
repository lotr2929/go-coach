/* Go Coach service worker: loads the newest files when online and falls back to its saved copy when offline. Bump VERSION when files change. */
const VERSION = 'gocoach-1798130726054';
const FILES = ['./', 'index.html', 'style.css', 'features.css', 'panels.css', 'text-data.js', 'text.js', 'pagetext.js', 'engine.js', 'engineanalysis.js', 'search.js', 'parallel.js', 'proverbs.js', 'explain.js', 'suggestwhy.js', 'shapes.js', 'lessons.js', 'account.js', 'util.js', 'board.js', 'endgame.js', 'rank.js', 'play.js', 'newgame.js', 'movetree.js', 'reviewgrade.js', 'coaching.js', 'learn.js', 'main.js', 'update.js', 'clearboard.js', 'lessonscore.js', 'faq.js', 'library.js', 'coach.js', 'commentary.js', 'reading.js', 'curriculum.js', 'teach.js', 'teachui.js', 'explore.js', 'exploreui.js', 'welcome.js', 'welcomeui.js', 'tour.js', 'docs/text/en/pages/whatisgo.md', 'docs/text/en/pages/beta.md', 'history.js', 'docs/text/en/pages/history.md', 'docs/text/en/pages/membership.md', 'guide.js', 'page.js', 'sgf.js', 'problems.js', 'puzzletopics.js', 'kifu.js', 'kifuui.js', 'setup.js', 'terr.js', 'shapesui.js', 'boardbar.js', 'chatlog.js', 'chat.js', 'taps.js', 'unanswered.js', 'cloudsave.js', 'telemetry.js', 'messages.js', 'username.js', 'storagewarn.js', 'grade.js', 'lessonfiles.js', 'scoringpuzzle.js', 'gcmode.js', 'puzzles/index.json', 'lessons/index.json', 'fontsize.js', 'boardside.js', 'boardbig.js', 'computer.js', 'learnplay.js', 'rulesets.js', 'stonenote.js', 'chatmoves.js', 'coachreact.js', 'computerrank.js', 'kataboard.js', 'katasearch.js', 'katago.js', 'katahook.js', 'manifest.webmanifest', 'logo-mark.svg'];
const ICONS = ['icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];
/* KataGo's files (katago/, about 17 MB) are kept in their own cache, fetched the first time they are asked for and then served
   from it, so an app update does not download them again (Boon, 16 Dec 2026). Change KATA when a file in katago/ changes. */
const KATA = 'gocoach-katago-1';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES).then(() => Promise.allSettled(ICONS.map(i => c.add(i))))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== KATA).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin === location.origin && url.pathname.startsWith(new URL('katago/', self.registration.scope).pathname)) {
    e.respondWith(caches.open(KATA).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(res => {
      if (res.ok) c.put(e.request, res.clone());
      return res;
    }))));
    return;
  }
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' }).then(res => {
      if (res.ok && new URL(e.request.url).origin === location.origin) {
        const copy = res.clone();
        caches.open(VERSION).then(c => c.put(e.request, copy));
      }
      return res;
    }).catch(() => caches.match(e.request))
  );
});
