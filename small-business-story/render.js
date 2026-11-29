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
  function section(title) {
    var s = el("section", "sec");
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

  root.appendChild(el("p", "intro", c.intro));
  if (c.notice) root.appendChild(el("p", "notice", c.notice));

  // 한눈에 보기
  var s1 = section("한눈에 보기");
  s1.appendChild(el("p", null, c.summary));
  var dl = el("dl", "info");
  c.info.forEach(function (i) {
    dl.appendChild(el("dt", null, i.label));
    var dd = el("dd");
    if (i.href) {
      var a = el("a", null, i.value);
      a.href = i.href;
      dd.appendChild(a);
    } else dd.textContent = i.value;
    dl.appendChild(dd);
  });
  s1.appendChild(dl);

  // 메뉴
  var s2 = section("메뉴와 가격");
  c.menu.forEach(function (g) {
    s2.appendChild(el("h3", null, g.group));
    var ul = el("ul", "menu");
    g.items.forEach(function (m) {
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

  // FAQ
  var s3 = section("자주 묻는 질문");
  c.faq.forEach(function (f, idx) {
    var d = el("details", "faq");
    if (idx === 0) d.open = true;
    d.appendChild(el("summary", null, f.q));
    d.appendChild(el("p", null, f.a));
    s3.appendChild(d);
  });

  // 후기
  var s4 = section("손님 후기");
  c.reviews.forEach(function (r) {
    var q = el("blockquote", "review");
    q.appendChild(el("p", null, "“" + r.text + "”"));
    if (r.author) q.appendChild(el("cite", null, "— " + r.author));
    s4.appendChild(q);
  });

  // 오시는 길
  var s5 = section("오시는 길");
  s5.appendChild(el("p", null, c.location.address));
  s5.appendChild(el("p", "muted", c.location.howto));
  if (c.location.mapUrl) {
    var map = el("a", "btn", "지도에서 보기");
    map.href = c.location.mapUrl;
    map.target = "_blank";
    map.rel = "noopener";
    s5.appendChild(map);
  }
})();
