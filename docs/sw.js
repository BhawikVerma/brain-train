// Cache-first offline support. Bump VERSION whenever app files change.
const VERSION = 'bt-8';
const FILES = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png',
  'js/app.js', 'js/util.js', 'js/fx.js', 'js/games/marble.js', 'js/games/marble-physics.js', 'js/games/marble-art.js', 'js/games/marble-levels.js', 'js/games/chess.js', 'js/games/sudoku.js', 'js/games/nonogram.js',
  'js/games/unblock.js', 'js/games/switch.js', 'js/games/nback.js', 'js/games/trail.js', 'js/games/digits.js',
  'js/games/rare.js', 'js/games/cats.js', 'js/games/rare-data.js', 'data/chess.json', 'data/unblock.json', 'data/cats.json'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))));
