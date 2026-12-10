// 스마트허브 25기 앱: 화면은 오프라인 보관, 데이터(일정·참석·후기·장부)는 항상 새로 받기
// 캐시 이름은 'sh25-'로 시작 — 마카오 앱('dwaeji-')과 서로 지우지 않음
const CACHE = 'sh25-app-v14';
const SHELL = ['./', 'index.html', 'data.js', 'album.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('sh25-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin || e.request.method !== 'GET' || !u.pathname.includes('/smarthub25/') || u.pathname.endsWith('version.json')) return;
  e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true })));
});
