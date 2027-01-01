/*
 * 이벤트 소식 알림 받기 + 매장 소식 불러오기. build.js 가 만든 index.html 이 불러옵니다.
 * - content.js 의 push.firebase 가 채워져 있을 때만 작동합니다.
 * - 알림을 켜면 이 기기의 알림용 토큰만 파이어스토어 pushTokens 에 저장합니다(이름·전화번호 없음).
 * - 대표님이 admin.html 에서 올린 소식(news)을 '매장 소식' 칸 맨 위에 보여 줍니다.
 */
(function () {
  var C = (window.STORE_CONTENT && window.STORE_CONTENT.push) || {};
  var F = C.firebase || {};
  var ver = (window.STORE_PWA && window.STORE_PWA.fcm && window.STORE_PWA.fcm.ver) || "10.12.2";
  if (!C.enabled || !F.apiKey || !F.projectId || !F.messagingSenderId || !F.appId) return;

  var dir = location.pathname.replace(/[^\/]*$/, "");
  var base = "https://firestore.googleapis.com/v1/projects/" + F.projectId + "/databases/(default)/documents";
  var ua = navigator.userAgent || "";
  var isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var standalone = (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
  var supported = "Notification" in window && "serviceWorker" in navigator && "PushManager" in window;

  function $(n) { return document.querySelector('[data-push="' + n + '"]'); }
  var btn = $("on"), line = $("line"), st = $("status"), ios = $("ios"), note = $("note");
  function say(t) { if (st) st.textContent = t || ""; }

  // ── 새 소식 빨간 점: 마지막으로 본 소식보다 새 소식이 있으면 '소식' 단추에 점 ──
  var SEEN = "palpal_news_seen";
  var latest = 0;
  var dot = $("dot");
  function seen() { try { return +localStorage.getItem(SEEN) || 0; } catch (e) { return 0; } }
  function markSeen() {
    if (latest) { try { localStorage.setItem(SEEN, String(latest)); } catch (e) {} }
    if (dot) dot.hidden = true;
  }
  function onNews() { return location.hash === "#news"; }
  var story = document.getElementById("store-story");
  if (story) story.addEventListener("panelchange", function (e) { if (e.detail === "news") markSeen(); });

  // ── 매장 소식 불러오기 ──
  function loadNews() {
    var list = document.getElementById("news-list");
    if (!list || !window.fetch) return;
    fetch(base + ":runQuery?key=" + encodeURIComponent(F.apiKey), {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ structuredQuery: { select: { fields: [{ fieldPath: "title" }, { fieldPath: "text" }, { fieldPath: "createdAt" }, { fieldPath: "imgN" }] }, from: [{ collectionId: "news" }], orderBy: [{ field: { fieldPath: "createdAt" }, direction: "DESCENDING" }], limit: 5 } }),
    }).then(function (r) { return r.ok ? r.json() : []; }).then(function (rows) {
      var first = list.firstChild;
      (rows || []).forEach(function (row) {
        var f = row.document && row.document.fields;
        if (!f || !f.title) return;
        var li = document.createElement("li");
        li.className = "news-live";
        var d = f.createdAt && f.createdAt.timestampValue ? new Date(f.createdAt.timestampValue) : null;
        if (d) {
          var t = document.createElement("time");
          t.dateTime = d.toISOString();
          t.textContent = d.toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric" }) + " 소식";
          li.appendChild(t);
        }
        var s = document.createElement("strong"); s.textContent = f.title.stringValue || ""; li.appendChild(s);
        if (f.text && f.text.stringValue) { var sp = document.createElement("span"); sp.textContent = f.text.stringValue; li.appendChild(sp); }
        // 사진은 소식마다 따로 불러옴(목록은 가볍게)
        if (f.imgN && +f.imgN.integerValue > 0) {
          var box = document.createElement("div"); box.className = "news-photos"; li.appendChild(box);
          fetch("https://firestore.googleapis.com/v1/" + row.document.name + "?mask.fieldPaths=images&key=" + encodeURIComponent(F.apiKey))
            .then(function (r) { return r.ok ? r.json() : {}; }).then(function (d) {
              var v = d.fields && d.fields.images && d.fields.images.arrayValue && d.fields.images.arrayValue.values || [];
              v.slice(0, 3).forEach(function (x, i) {
                var src = x.stringValue || "";
                if (src.indexOf("data:image/jpeg;base64,") !== 0) return; // 관리자 화면에서 줄인 사진만
                var im = document.createElement("img"); im.src = src; im.alt = (f.title.stringValue || "소식") + " 사진 " + (i + 1); im.loading = "lazy";
                box.appendChild(im);
              });
            }).catch(function () {});
        }
        list.insertBefore(li, first);
        if (d && +d > latest) latest = +d;
      });
      if (onNews()) markSeen();
      else if (dot && latest > seen()) dot.hidden = false;
    }).catch(function () {});
  }
  loadNews();

  // ── 알림 받기 단추 ──
  if (!btn) return;
  if (!supported && !isIOS) return; // 알림을 못 쓰는 브라우저는 단추를 숨김
  btn.hidden = false;
  if (line) line.hidden = false;
  if (note) note.hidden = false;
  if (isIOS && !standalone && ios) ios.hidden = false;

  var sdk = null;
  function loadSdk() {
    if (sdk) return sdk;
    function add(src) {
      return new Promise(function (ok, no) {
        var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s);
      });
    }
    var g = "https://www.gstatic.com/firebasejs/" + ver + "/";
    sdk = add(g + "firebase-app-compat.js").then(function () { return add(g + "firebase-messaging-compat.js"); }).then(function () {
      if (!firebase.apps.length) firebase.initializeApp(F);
      return firebase.messaging();
    });
    return sdk;
  }

  function saveToken(token) {
    var body = { writes: [{
      update: { name: "projects/" + F.projectId + "/databases/(default)/documents/pushTokens/" + token, fields: { token: { stringValue: token } } },
      updateTransforms: [{ fieldPath: "createdAt", setToServerValue: "REQUEST_TIME" }],
      currentDocument: { exists: false },
    }] };
    return fetch(base + ":commit?key=" + encodeURIComponent(F.apiKey), {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    }).then(function (r) {
      if (r.ok) return true;
      return r.json().then(function (j) {
        var s = j && j.error && j.error.status;
        if (s === "FAILED_PRECONDITION" || s === "ALREADY_EXISTS") return true; // 이미 저장된 기기
        throw new Error(s || "save");
      });
    });
  }

  function subscribe() {
    return navigator.serviceWorker.register(dir + "sw.js", { scope: dir }).then(function () {
      return navigator.serviceWorker.ready;
    }).then(function (reg) {
      return loadSdk().then(function (m) {
        var o = { serviceWorkerRegistration: reg };
        if (C.vapidKey) o.vapidKey = C.vapidKey;
        return m.getToken(o);
      });
    }).then(function (token) {
      if (!token) throw new Error("token");
      return saveToken(token);
    });
  }

  function done() {
    btn.textContent = "알림 받는 중";
    btn.disabled = true;
    say("알림이 켜졌습니다. 새 이벤트 소식을 알림으로 보내 드릴게요.");
    if (window.gtag) window.gtag("event", "push_on");
  }

  btn.addEventListener("click", function () {
    say("");
    if (isIOS && !standalone) {
      say("아이폰은 먼저 '홈 화면에 추가'를 한 뒤, 홈 화면의 아이콘으로 열어서 이 단추를 눌러 주세요.");
      return;
    }
    if (!supported) { say("이 브라우저는 알림을 지원하지 않습니다. 크롬이나 삼성 인터넷, 아이폰은 홈 화면 아이콘으로 열어 주세요."); return; }
    if (Notification.permission === "denied") {
      say("알림이 차단되어 있습니다. 휴대폰 설정(또는 브라우저 주소창 옆 자물쇠)에서 이 사이트의 알림을 '허용'으로 바꾼 뒤 다시 눌러 주세요.");
      return;
    }
    // 허락 창은 단추를 누른 그 순간에 띄워야 아이폰에서도 뜹니다.
    var ask = Notification.permission === "granted" ? Promise.resolve("granted") : Notification.requestPermission();
    btn.disabled = true;
    say("알림을 켜는 중입니다…");
    ask.then(function (p) {
      if (p !== "granted") { btn.disabled = false; say("알림이 허용되지 않았습니다. 다시 누르고 '허용'을 선택해 주세요."); return; }
      return subscribe().then(done);
    }).catch(function () {
      btn.disabled = false;
      say("알림을 켜지 못했습니다. 잠시 후 다시 눌러 주세요.");
    });
  });

  // 이미 허락한 기기: 표시만 바꾸고 토큰을 조용히 새로 고침
  if (supported && Notification.permission === "granted" && (!isIOS || standalone)) {
    subscribe().then(done).catch(function () {});
  }

  // 페이지를 보고 있을 때 온 알림: 소식 칸을 새로 불러오고 알림도 띄움
  loadSdk().then(function (m) {
    m.onMessage(function (msg) {
      var n = (msg && msg.notification) || {};
      var list = document.getElementById("news-list");
      latest = 0;
      if (list) [].slice.call(list.querySelectorAll(".news-live")).forEach(function (x) { x.remove(); });
      loadNews();
      navigator.serviceWorker.ready.then(function (reg) {
        reg.showNotification(n.title || "매장 소식", { body: n.body || "", icon: dir + "icons/icon-192.png" });
      }).catch(function () {});
    });
  }).catch(function () {});
})();
