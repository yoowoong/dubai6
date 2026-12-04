/* 자동 생성 파일(build.js). 최신 내용을 항상 보여 주도록 캐시를 쓰지 않습니다. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => { if (e.request.mode === "navigate") e.respondWith(fetch(e.request)); });
