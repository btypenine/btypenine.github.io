// 리쿠스 대화 앱 껍데기: 알림 받기와 눌러서 열기. 대화 내용은 여기에 남기지 않음
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
const SCOPE = self.registration.scope, hashOf = u => (String(u || '').match(/#([rmt0-9=&]{1,60})$/) || [])[1] || '';
const wins = async () => (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).filter(c => c.url.startsWith(SCOPE));
self.addEventListener('push', e => {
  let m = {}; try { m = e.data.json(); } catch (x) {}
  e.waitUntil((async () => {
    const h = hashOf(m.url);
    await self.registration.showNotification(m.title || '리쿠스 대화', Object.assign({ body: m.body || '', tag: m.tag || undefined, renotify: !!m.tag, timestamp: Date.now(), lang: 'ko', icon: SCOPE + 'icon-192.png', badge: SCOPE + 'badge.png', data: { h }, silent: false, vibrate: [180, 90, 180] }));
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const h = (e.notification.data || {}).h || '';
  e.waitUntil((async () => {
    const L = await wins(), c = L.find(x => x.focused) || L.find(x => x.visibilityState === 'visible');
    if (c) { c.postMessage({ go: h }); try { await c.focus(); } catch (x) {} return; }
    try { if (await self.clients.openWindow(SCOPE + (h ? '#' + h : ''))) return; } catch (x) {}
    if (L[0]) { L[0].postMessage({ go: h }); try { await L[0].focus(); } catch (x) {} }
  })());
});
// 설치할 수 있게 하고, 인터넷이 끊겼을 때 안내를 보여 줌
self.addEventListener('fetch', e => { if (e.request.mode !== 'navigate') return; e.respondWith(fetch(e.request).catch(() => new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>리쿠스 대화</title><body style="font:16px/1.6 sans-serif;padding:48px 24px;word-break:keep-all"><h2 style="margin:0 0 8px">인터넷 연결을 확인해 주세요</h2><button onclick="location.reload()" style="font:inherit;font-weight:700;min-height:48px;padding:0 20px;border:0;border-radius:12px;background:#3b5bdb;color:#fff">다시 열기</button>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } }))); });
