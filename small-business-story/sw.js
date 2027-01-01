/* 자동 생성 파일(build.js). 최신 내용을 항상 보여 주도록 캐시를 쓰지 않습니다. */
/* 소식 알림(파이어베이스). 알림을 누르면 보낸 주소(매장 소식)가 열립니다. */
importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js", "https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js");
firebase.initializeApp({"apiKey":"AIzaSyCnxiggbmJR34zy043K8d52GrJbp7zo5aI","authDomain":"dubai6-173806.firebaseapp.com","projectId":"dubai6-173806","storageBucket":"dubai6-173806.firebasestorage.app","messagingSenderId":"1075823054270","appId":"1:1075823054270:web:37aaa3c838b6492e42bdef"});
firebase.messaging();
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => { if (e.request.mode === "navigate") e.respondWith(fetch(e.request)); });
