// 스마트허브 25기 앱: 화면은 오프라인 보관, 데이터(일정·참석·후기·장부)는 항상 새로 받기
// 캐시 이름은 'sh25-'로 시작 — 마카오 앱('dwaeji-')과 서로 지우지 않음
const CACHE = 'sh25-app-v56';
const SHELL = ['./', 'index.html', 'data.js', 'album.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'badge-96.png'];   // badge-96: 상단 알림줄용 한 가지 색 그림(2026-12-18)
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('sh25-') && k !== CACHE && k !== 'sh25-go').map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin || e.request.method !== 'GET' || !u.pathname.includes('/smarthub25/') || u.pathname.endsWith('version.json')) return;
  e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true })));
});

// 2026-12-11 웹 푸시: 알림 보여 주기, 누르면 앱 열기
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch(_) { d = { title: '스마트허브 25기', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || '스마트허브 25기', { body: d.body || '', icon: 'icon-192.png', badge: 'badge-96.png', tag: d.tag || undefined, data: { url: d.url || './' } }));
});
// 2026-12-21: 알림을 누르면 해당 화면으로. 열린 앱이 있으면 앞으로 띄우고, 갈 곳을 우편함(캐시 sh25-go)에 적은 뒤 메시지로 알림(메시지를 놓쳐도 앱이 우편함을 봄). 없으면 그 주소로 새로 엶
async function goFromNotif(url){
  const L = await clients.matchAll({ type: 'window', includeUncontrolled: true });
  const w = L.find(c => c.url.startsWith(self.registration.scope) && !c.url.includes('album')) || null;
  if (!w) { try { await clients.openWindow(url); } catch(_) {} return; }   // 앱이 닫혀 있으면 그 주소로 새로 엶(주소 끝 #… 로 해당 화면)
  try { await w.focus(); } catch(_) {}   // 앞으로 띄우기는 누른 직후에 먼저
  try { const c = await caches.open('sh25-go'); await c.put(new URL('__go', self.registration.scope).href, new Response(JSON.stringify({ url, t: Date.now() }), { headers: { 'content-type': 'application/json' } })); } catch(_) {}
  try { w.postMessage({ go: url }); } catch(_) {}
}
self.addEventListener('notificationclick', e => {
  e.notification.close(); const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(goFromNotif(url));
});
