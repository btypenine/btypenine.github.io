// 리쿠스 대화 앱 껍데기: 알림 받기와 눌러서 열기. 대화 내용은 여기에 남기지 않음
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
const SCOPE = self.registration.scope, hashOf = u => (String(u || '').match(/#([rmt0-9=&-]{1,60})$/) || [])[1] || '';
const hp = c => new URLSearchParams(new URL(c.url).hash.slice(1)); // 창의 처음 주소로 어느 창인지 앎
const wins = async () => (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).filter(c => c.url.startsWith(SCOPE));
// 앱 아이콘의 숫자: 갤럭시는 알림창에 남아 있는 알림 수가 그대로 숫자가 됨. 그래서 메시지마다 하나씩 남기고, 읽으면 지움
const at = h => { const m = /^r=(\d+)&m=(\d+)/.exec(h || ''); return m ? { r: +m[1], m: +m[2] } : null; }, tray = async () => { try { return await self.registration.getNotifications(); } catch (x) { return []; } };
// PC: 대화 프로그램이 열려 있으면 그 화면이 고른 소리를 내고 알림은 조용히 띄움
const PC = !/Android|iPhone|iPad/i.test(self.navigator.userAgent), rang = async m => { if (!PC) return false; try { const id = 'm' + ((String(m.url || '').match(/[&#]m=(\d+)/) || [])[1] || Date.now()); for (const c of (await wins()).slice(0, 2)) if (await new Promise(ok => { const ch = new MessageChannel(); ch.port1.onmessage = x => ok(x.data === true); setTimeout(() => ok(false), 900); c.postMessage({ ring: id }, [ch.port2]); })) return true; } catch (x) {} return false; };
self.addEventListener('push', e => {
  let m = {}; try { m = e.data.json(); } catch (x) {}
  e.waitUntil((async () => {
    const h = hashOf(m.url), k = at(h), tag = k ? 'talk-' + k.r + '-' + k.m : m.tag, L = (await tray()).sort((a, b) => a.timestamp - b.timestamp); L.slice(0, Math.max(0, L.length - 30)).forEach(x => x.close());
    if (typeof m.n === 'number' && self.navigator.setAppBadge) try { await (m.n ? self.navigator.setAppBadge(m.n) : self.navigator.clearAppBadge()); } catch (x) {}
    const quiet = await rang(m);
    await self.registration.showNotification(m.title || '리쿠스 대화', Object.assign({ body: m.body || '', tag: tag || undefined, renotify: !!tag, timestamp: Date.now(), lang: 'ko', icon: SCOPE + 'icon-192.png', badge: SCOPE + 'badge.png', data: { h }, ...(quiet ? { silent: true } : { silent: false, vibrate: [180, 90, 180] }) }));
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const h = (e.notification.data || {}).h || '';
  e.waitUntil((async () => {
    const k = at(h); if (k) for (const x of await tray()) { const o = at((x.data || {}).h); if (o && o.r === k.r) x.close(); } // 그 방을 열므로 같은 방의 알림을 함께 지움
    if (PC && k) { const o = (await wins()).find(x => hp(x).get('w') === '1' && hp(x).get('r') === String(k.r)); if (o) { o.postMessage({ go: h }); try { await o.focus(); return; } catch (x) {} } try { if (await self.clients.openWindow(SCOPE + '#' + h + '&w=1')) return; } catch (x) {} } // PC: 그 대화 창을 앞으로, 없으면 새 창으로
    const L = (await wins()).filter(x => hp(x).get('w') !== '1'), c = L.find(x => x.focused) || L.find(x => x.visibilityState === 'visible');
    if (c) { c.postMessage({ go: h }); try { await c.focus(); } catch (x) {} return; }
    try { if (await self.clients.openWindow(SCOPE + (h ? '#' + h : ''))) return; } catch (x) {}
    if (L[0]) { L[0].postMessage({ go: h }); try { await L[0].focus(); } catch (x) {} }
  })());
});
// 설치할 수 있게 하고, 인터넷이 끊겼을 때 안내를 보여 줌
self.addEventListener('fetch', e => { if (e.request.mode !== 'navigate') return; e.respondWith(fetch(e.request).catch(() => new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>리쿠스 대화</title><body style="font:16px/1.6 sans-serif;padding:48px 24px;word-break:keep-all"><h2 style="margin:0 0 8px">인터넷 연결을 확인해 주세요</h2><button onclick="location.reload()" style="font:inherit;font-weight:700;min-height:48px;padding:0 20px;border:0;border-radius:12px;background:#3b5bdb;color:#fff">다시 열기</button>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } }))); });
