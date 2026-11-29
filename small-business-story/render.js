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
  function link(text, href, cls) {
    var a = el("a", cls, text);
    a.href = href;
    return a;
  }
  function section(title, id) {
    var s = el("section", "sec");
    if (id) s.id = id;
    s.appendChild(el("h2", null, title));
    root.appendChild(s);
    return s;
  }

  document.title = c.pageTitle + " | " + c.name;
  var L = c.location;
  var tel = L.phone ? "tel:" + L.phone.replace(/[^0-9]/g, "") : null;

  // ── 맨 위: 사진 + 이름 + 바로가기 버튼 ──
  var hero = el("header", "hero");
  if (c.heroImage) {
    hero.classList.add("has-photo");
    hero.style.backgroundImage =
      "linear-gradient(rgba(28,16,10,.5), rgba(28,16,10,.78)), url('" + c.heroImage + "')";
  }
  hero.appendChild(el("p", "hero-store", c.name));
  hero.appendChild(el("h1", null, c.pageTitle));
  hero.appendChild(el("p", "hero-tag", c.tagline));
  var cta = el("div", "hero-cta");
  if (tel) cta.appendChild(link("전화하기 " + L.phone, tel, "btn"));
  cta.appendChild(link("메뉴 보기", "#menu", "btn btn-ghost"));
  hero.appendChild(cta);
  root.appendChild(hero);

  // 바로가기
  var nav = el("nav", "quick");
  [["메뉴", "#menu"], ["질문", "#faq"], ["후기", "#reviews"], ["오시는 길", "#location"]].forEach(function (x) {
    nav.appendChild(link(x[0], x[1]));
  });
  root.appendChild(nav);

  // ── 이런 점이 좋아요 ──
  var s1 = section("이런 점이 좋아요");
  var pts = el("ul", "points");
  c.highlights.forEach(function (h) {
    var li = el("li");
    li.appendChild(el("strong", null, h.title));
    li.appendChild(el("span", null, h.text));
    pts.appendChild(li);
  });
  s1.appendChild(pts);

  // ── 매장 소식 ──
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

  // ── 메뉴 ──
  var s2 = section("메뉴와 가격", "menu");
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
  c.menuSections.forEach(function (sec) {
    if (sec.type === "set") return renderSet(sec);
    s2.appendChild(el("h3", null, sec.group));
    if (sec.photos && sec.photos.length) {
      var ph = el("div", "photos");
      sec.photos.forEach(function (p) {
        var fig = el("figure");
        var img = el("img");
        img.src = p.src; img.alt = p.alt || ""; img.loading = "lazy";
        fig.appendChild(img);
        if (p.caption) fig.appendChild(el("figcaption", null, p.caption));
        ph.appendChild(fig);
      });
      s2.appendChild(ph);
    }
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
  s2.appendChild(el("p", "muted", c.menuNote));

  // ── 자주 묻는 질문 (눌러서 펼치기) ──
  var s3 = section("자주 묻는 질문", "faq");
  c.faq.forEach(function (f) {
    var d = el("details", "faq");
    d.appendChild(el("summary", null, f.q));
    d.appendChild(el("p", null, f.a));
    s3.appendChild(d);
  });

  // ── 손님 후기 (입력창은 reviews.js 가 채웁니다) ──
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

  // ── 오시는 길 (맨 아래) ──
  var s5 = section("오시는 길", "location");
  var dl = el("dl", "info");
  [["주소", L.address], ["찾아오기", L.howto], ["영업시간", L.hours], ["이용", L.extra]].forEach(function (r) {
    if (!r[1]) return;
    dl.appendChild(el("dt", null, r[0]));
    dl.appendChild(el("dd", null, r[1]));
  });
  if (L.phone) {
    dl.appendChild(el("dt", null, "전화"));
    var dd = el("dd");
    dd.appendChild(link(L.phone, tel));
    dl.appendChild(dd);
  }
  s5.appendChild(dl);
  var acts = el("div", "acts");
  if (tel) acts.appendChild(link("전화하기", tel, "btn"));
  if (L.mapUrl) {
    var map = link("지도에서 보기", L.mapUrl, "btn btn-line");
    map.target = "_blank";
    map.rel = "noopener";
    acts.appendChild(map);
  }
  s5.appendChild(acts);
})();
