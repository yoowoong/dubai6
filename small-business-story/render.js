/* content.js 의 내용을 화면에 그립니다. 보통은 고칠 필요가 없습니다. */
(function () {
  var c = window.STORE_CONTENT;
  var root = document.getElementById("store-story");
  if (!c || !root) return;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text; // textContent 로 넣어 안전하게 표시
    return n;
  }
  function section(title, id) {
    var s = el("section", "sec");
    if (id) s.id = id;
    s.appendChild(el("h2", null, title));
    root.appendChild(s);
    return s;
  }

  document.title = c.pageTitle + " | " + c.name;

  // 히어로
  var hero = el("header", "hero");
  hero.appendChild(el("p", "hero-store", c.name));
  hero.appendChild(el("h1", null, c.pageTitle));
  hero.appendChild(el("p", "hero-tag", c.tagline));
  root.appendChild(hero);

  // 매장 핵심
  var s1 = section("이런 점이 좋아요");
  var grid = el("div", "cards");
  c.highlights.forEach(function (h) {
    var card = el("div", "card");
    card.appendChild(el("h3", null, h.title));
    card.appendChild(el("p", null, h.text));
    grid.appendChild(card);
  });
  s1.appendChild(grid);

  // 매장 소식
  if (c.news && c.news.length) {
    var sn = section("매장 소식");
    var nl = el("ul", "news");
    c.news.forEach(function (n) {
      var li = el("li");
      if (n.date) li.appendChild(el("time", null, n.date));
      li.appendChild(el("strong", null, n.title));
      if (n.text) li.appendChild(el("span", null, n.text));
      nl.appendChild(li);
    });
    sn.appendChild(nl);
  }

  // 메뉴
  var s2 = section("메뉴와 가격");
  c.menuSections.forEach(function (sec) {
    if (sec.type === "set") return renderSet(sec);
    s2.appendChild(el("h3", null, sec.group));
    var ul = el("ul", "menu");
    sec.items.forEach(function (m) {
      var li = el("li");
      var left = el("span", "menu-name", m.name);
      if (m.detail) left.appendChild(el("small", null, " " + m.detail));
      li.appendChild(left);
      li.appendChild(el("span", "menu-price", m.price));
      ul.appendChild(li);
    });
    s2.appendChild(ul);
  });
  function renderSet(sm) {
    s2.appendChild(el("h3", null, sm.title));
    s2.appendChild(el("p", "muted", sm.note));
    var sets = el("ul", "sets");
    sm.items.forEach(function (i) {
      var li = el("li");
      li.appendChild(el("span", "set-people", i.people));
      var mid = el("span", "set-main");
      mid.appendChild(el("strong", null, i.weight));
      mid.appendChild(el("small", null, i.real));
      mid.appendChild(el("em", null, i.service));
      li.appendChild(mid);
      li.appendChild(el("span", "menu-price", i.price));
      sets.appendChild(li);
    });
    s2.appendChild(sets);
    var sv = el("div", "service");
    sv.appendChild(el("h4", null, sm.serviceTitle));
    sm.services.forEach(function (x) {
      var p = el("p");
      p.appendChild(el("b", null, x.label));
      p.appendChild(document.createTextNode(" " + x.value));
      sv.appendChild(p);
    });
    if (sm.caution) sv.appendChild(el("p", "caution", sm.caution));
    s2.appendChild(sv);
  }
  s2.appendChild(el("p", "muted", c.menuNote));

  // FAQ
  var s3 = section("자주 묻는 질문");
  c.faq.forEach(function (f, idx) {
    var d = el("details", "faq");
    if (idx === 0) d.open = true;
    d.appendChild(el("summary", null, f.q));
    d.appendChild(el("p", null, f.a));
    s3.appendChild(d);
  });

  // 후기 (입력창과 손님 후기는 reviews.js 가 채웁니다)
  var s4 = section("손님 후기", "reviews");
  var list = el("div", "review-list");
  list.id = "review-list";
  c.reviews.forEach(function (r) {
    var q = el("blockquote", "review");
    q.appendChild(el("p", null, "“" + r.text + "”"));
    if (r.author) q.appendChild(el("cite", null, "— " + r.author));
    list.appendChild(q);
  });
  s4.appendChild(list);

  // 오시는 길 (맨 아래)
  var L = c.location;
  var s5 = section("오시는 길");
  var dl = el("dl", "info");
  [["주소", L.address], ["찾아오기", L.howto], ["영업시간", L.hours], ["이용", L.extra]].forEach(function (r) {
    if (!r[1]) return;
    dl.appendChild(el("dt", null, r[0]));
    dl.appendChild(el("dd", null, r[1]));
  });
  if (L.phone) {
    dl.appendChild(el("dt", null, "전화"));
    var dd = el("dd");
    var a = el("a", null, L.phone);
    a.href = "tel:" + L.phone.replace(/[^0-9]/g, "");
    dd.appendChild(a);
    dl.appendChild(dd);
  }
  s5.appendChild(dl);
  if (L.mapUrl) {
    var map = el("a", "btn", "지도에서 보기");
    map.href = L.mapUrl;
    map.target = "_blank";
    map.rel = "noopener";
    s5.appendChild(map);
  }
})();
