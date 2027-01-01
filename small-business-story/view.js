/*
 * 메뉴 단추를 누르면 그 칸만 한 화면에 보여 줍니다. build.js 가 만든 index.html 이 불러옵니다.
 * - 자바스크립트가 없으면(검색 로봇 등) 지금처럼 모든 칸이 한 페이지에 다 보입니다.
 * - 처음 화면: 맨 위 사진, 메뉴 단추(맨 앞 "소식"), 홈 화면 추가·알림 받기
 * - 메뉴 단추를 누르면: 그 칸만 보이고, 위에 "‹ 메뉴" 줄, 맨 아래 "메뉴로 돌아가기"·"맨 위로"
 * - 휴대폰 뒤로 가기 버튼을 눌러도 메뉴 화면으로 돌아옵니다.
 */
(function () {
  var root = document.getElementById("store-story");
  if (!root) return;
  var toc = root.querySelector(".toc");
  var hero = root.querySelector(".hero");
  if (!toc) return;

  var HOME = ["alerts"];                    // 처음 화면에 같이 보이는 칸 (홈 화면 추가 · 알림 받기)
  var EXTRA = { highlights: ["space"] };    // 특징 칸에 매장 사진도 같이
  var links = [].slice.call(toc.querySelectorAll('.toc-grid a[href^="#"]'));
  var panels = links.map(function (a) { return a.getAttribute("href").slice(1); })
    .filter(function (id) { return document.getElementById(id); });
  var names = {};
  links.forEach(function (a) { names[a.getAttribute("href").slice(1)] = a.textContent.trim(); });
  var secs = [].slice.call(root.querySelectorAll("section.sec"));
  var hasGa = typeof window.gtag === "function";

  document.documentElement.classList.add("js-panels");

  // 위쪽 줄: ‹ 메뉴 | 칸 이름
  var bar = document.createElement("div");
  bar.className = "panelbar";
  bar.hidden = true;
  bar.innerHTML = '<div class="wrap"><button type="button" class="panelbar-back">‹ 메뉴</button><span class="panelbar-title"></span></div>';
  toc.parentNode.insertBefore(bar, toc.nextSibling);
  var barTitle = bar.querySelector(".panelbar-title");

  // 각 칸 맨 아래: 메뉴로 돌아가기 · 맨 위로
  panels.forEach(function (id) {
    var group = [id].concat(EXTRA[id] || []).map(function (x) { return document.getElementById(x); }).filter(Boolean);
    var last = group[group.length - 1];
    var wrap = last.querySelector(".wrap") || last;
    var nav = document.createElement("div");
    nav.className = "panelnav";
    nav.innerHTML = '<button type="button" class="btn panel-home"' + (hasGa ? ' data-ev="panel_back"' : "") + '>메뉴로 돌아가기</button>' +
      '<button type="button" class="btn btn-ghost panel-top">맨 위로 ↑</button>';
    wrap.appendChild(nav);
  });

  var current = null;      // 지금 보이는 칸 (null = 처음 화면)
  var fromHome = false;    // 처음 화면에서 눌러 들어왔는지 (뒤로 가기로 돌아가기 위해)

  function panelOf(el) {
    var sec = el.closest ? el.closest("section.sec") : null;
    if (!sec) return null;
    var id = sec.id;
    if (panels.indexOf(id) >= 0) return id;
    for (var k in EXTRA) if (EXTRA[k].indexOf(id) >= 0) return k;
    return null; // 처음 화면 칸
  }

  function show(id, target) {
    var prev = current;
    current = id;
    var visible = id ? [id].concat(EXTRA[id] || []) : HOME;
    secs.forEach(function (s) { s.hidden = visible.indexOf(s.id) < 0; });
    if (hero) hero.hidden = !!id;
    toc.hidden = !!id;
    bar.hidden = !id;
    root.classList.toggle("is-panel", !!id);
    try { root.dispatchEvent(new CustomEvent("panelchange", { detail: id })); } catch (e) {}
    if (id) {
      barTitle.textContent = names[id] || "";
      window.scrollTo(0, 0);
    } else if (target) {
      target.scrollIntoView();
    } else if (prev) {
      // 칸에서 돌아오면 메뉴 단추가 바로 보이게
      toc.scrollIntoView();
    }
  }

  function route() {
    var h = decodeURIComponent(location.hash.slice(1));
    if (!h) return show(null);
    if (panels.indexOf(h) >= 0) return show(h);
    var el = document.getElementById(h);
    if (!el) return show(null);
    var p = panelOf(el);
    if (p) { show(p); if (el.id !== p) el.scrollIntoView(); return; }
    show(null, el);
  }

  function goHome() {
    if (fromHome && history.length > 1) { history.back(); return; }
    history.replaceState(null, "", location.pathname + location.search);
    show(null);
  }

  window.addEventListener("hashchange", function () {
    var wasHome = !current;
    route();
    fromHome = wasHome && !!current;
  });
  bar.querySelector(".panelbar-back").addEventListener("click", goHome);
  root.addEventListener("click", function (e) {
    if (!e.target.closest) return;
    if (e.target.closest(".panel-home")) goHome();
    else if (e.target.closest(".panel-top")) window.scrollTo({ top: 0, behavior: "smooth" });
  });

  route();
})();
