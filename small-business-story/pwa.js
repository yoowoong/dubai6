/*
 * 홈 화면에 추가 · 푸시 알림 버튼 동작. build.js 가 만든 index.html 이 불러옵니다.
 * - 안드로이드 크롬: 버튼 한 번으로 설치 창이 뜹니다.
 * - 아이폰 사파리: 프로그램으로 설치할 수 없어서 안내 문구를 보여 줍니다.
 * - 카카오톡·네이버 같은 앱 안 브라우저: 기본 브라우저로 다시 열도록 안내합니다.
 * - 푸시: window.STORE_PWA.push.appId 가 있을 때만 OneSignal 을 불러옵니다.
 */
(function () {
  var cfg = window.STORE_PWA || {};
  var push = cfg.push && cfg.push.appId ? cfg.push : null;
  var dir = location.pathname.replace(/[^\/]*$/, "");
  var ua = navigator.userAgent || "";
  var isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var inApp = /KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|Line\/|DaumApps|; wv\)/i.test(ua);
  var standalone = (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
  var deferred = null;

  function $(name) { return document.querySelector('[data-pwa="' + name + '"]'); }
  var elInstall = $("install"), elGuide = $("guide"), elStatus = $("status"), elPush = $("push");

  function say(t) { if (elStatus) elStatus.textContent = t || ""; }
  function guide(t) { if (elGuide) { elGuide.textContent = t; elGuide.hidden = !t; } }

  // 서비스 워커 (푸시를 쓰면 OneSignal 이 같은 파일을 등록합니다)
  if (!push && "serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register(dir + "sw.js", { scope: dir }).catch(function () {});
    });
  }

  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); deferred = e; });
  window.addEventListener("appinstalled", function () {
    deferred = null; guide("");
    say("홈 화면에 추가되었습니다. 홈 화면의 아이콘으로 열어 보세요.");
    if (elInstall) elInstall.hidden = true;
  });

  if (standalone) {
    if (elInstall) elInstall.hidden = true;
    say("홈 화면에서 열고 계십니다.");
  }

  if (elInstall) {
    elInstall.addEventListener("click", function () {
      say("");
      if (deferred) {
        deferred.prompt();
        deferred.userChoice.then(function (r) {
          deferred = null;
          if (r && r.outcome === "accepted") say("홈 화면에 추가하는 중입니다.");
        });
        return;
      }
      if (inApp) {
        guide("지금은 카카오톡·네이버 같은 앱 안에서 열려 있어 홈 화면에 추가할 수 없습니다. 화면 오른쪽 위(또는 아래) 메뉴에서 '다른 브라우저로 열기' 또는 'Safari로 열기'를 누른 뒤 다시 눌러 주세요.");
      } else if (isIOS) {
        guide("아이폰은 Safari에서 하단의 공유 버튼(네모 위에 화살표)을 누르고, 아래로 내려 '홈 화면에 추가'를 선택한 뒤 오른쪽 위 '추가'를 누르세요.");
      } else {
        guide("브라우저 오른쪽 위 메뉴(⋮)에서 '홈 화면에 추가' 또는 '앱 설치'를 선택하세요.");
      }
    });
  }

  // 푸시 (OneSignal)
  if (push && elPush) {
    elPush.hidden = false;
    window.OneSignalDeferred = window.OneSignalDeferred || [];
    var sdk = document.createElement("script");
    sdk.src = "https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js";
    sdk.defer = true;
    document.head.appendChild(sdk);
    window.OneSignalDeferred.push(function (OneSignal) {
      OneSignal.init({
        appId: push.appId,
        serviceWorkerPath: dir + "sw.js",
        serviceWorkerParam: { scope: dir },
        notifyButton: { enable: false },
      }).then(function () { window.__os = OneSignal; }).catch(function () {});
    });
    elPush.addEventListener("click", function () {
      if (isIOS && !standalone) {
        guide("아이폰은 먼저 '홈 화면에 추가'를 한 뒤, 홈 화면의 아이콘으로 이 페이지를 열어서 알림을 켤 수 있습니다.");
        return;
      }
      var os = window.__os;
      if (!os) { say("알림 기능을 준비하는 중입니다. 잠시 후 다시 눌러 주세요."); return; }
      os.Notifications.requestPermission().then(function () {
        if (os.Notifications.permission) { say("알림이 켜졌습니다. 추첨 결과를 알려드리겠습니다."); }
        else { say("알림이 허용되지 않았습니다. 브라우저 설정에서 이 사이트의 알림을 허용해 주세요."); }
      }).catch(function () { say("알림을 켜지 못했습니다. 브라우저 설정을 확인해 주세요."); });
    });
  }
})();
