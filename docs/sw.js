// Cache-first offline support. Bump VERSION whenever app files change.
const VERSION = 'bt-12';
const FILES = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png',
  'js/app.js', 'js/util.js', 'js/fx.js', 'js/games/marble.js', 'js/games/marble-physics.js', 'js/games/marble-art.js', 'js/games/marble-levels.js', 'js/games/chess.js', 'js/games/sudoku.js', 'js/games/nonogram.js',
  'js/games/unblock.js', 'js/games/switch.js', 'js/games/nback.js', 'js/games/trail.js', 'js/games/digits.js',
  'js/games/rare.js', 'js/games/cats.js', 'js/games/rare-data.js', 'data/chess.json', 'data/unblock.json', 'data/cats.json'];
// cache: 'reload' skips the browser's own 10-minute copies; without it an update could lock in old files.
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => {
  const old = (await caches.keys()).filter(k => k !== VERSION);
  await Promise.all(old.map(k => caches.delete(k)));
  await self.clients.claim();
  // Pages up to bt-8 cannot reload themselves after an update.
  if (old.some(k => /^bt-[1-8]$/.test(k))) for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url).catch(() => {});
})()));
self.addEventListener('fetch', e => e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))));
