#!/usr/bin/env node
/*
 * content.js → 완성된 index.html + AI/검색용 파일을 만듭니다.
 *   사용법:  node build.js
 * 만들어지는 파일
 *   index.html   글이 이미 들어 있는 페이지 (JavaScript 없이도 검색 로봇이 읽음)
 *   llms.txt     AI 검색용 요약 문서
 *   facts.json   매장 정보 JSON (같은 내용을 기계가 읽기 쉽게)
 *   robots.txt   검색·AI 로봇 허용
 *   sitemap.xml  siteUrl 이 있을 때만
 * 화면 글, 구조화 데이터(JSON-LD), llms.txt 가 모두 content.js 한 곳에서 나오므로
 * 서로 내용이 어긋나지 않습니다.
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const dir = __dirname;
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(dir, "content.js"), "utf8"), sandbox);
const c = sandbox.window.STORE_CONTENT;
const L = c.location;

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const won = (s) => String(s).replace(/[^0-9]/g, "");
const tel = L.phone.replace(/[^0-9]/g, "");
const telIntl = "+82-" + L.phone.replace(/^0/, "");
const url = (c.siteUrl || "").trim();
const desc = c.description || c.summary;
const GA_ID = ((c.analytics && c.analytics.gaId) || "").trim();
const evAttr = (n) => (GA_ID ? ` data-ev="${n}"` : "");
const abs = (p) => (url ? new URL(p, url).href : p);
const links = (c.links || []).filter((l) => l.url);

// ───────── 구조화 데이터 (schema.org JSON-LD) ─────────
const menuSections = [];
const productOffers = [];
c.menuSections.forEach((sec) => {
  if (sec.schema === "product") {
    sec.items.forEach((i) => productOffers.push({
      "@type": "Offer",
      price: won(i.price), priceCurrency: "KRW",
      itemOffered: { "@type": "Product", name: i.name, ...(i.detail ? { description: i.detail } : {}) },
    }));
    return;
  }
  if (sec.type === "set") {
    menuSections.push({
      "@type": "MenuSection",
      name: sec.title,
      description: sec.note + " " + sec.caution,
      hasMenuItem: sec.items.map((i) => ({
        "@type": "MenuItem",
        name: `${i.people} 셋트 ${i.weight}`,
        description: `${i.real}. 서비스: ${i.service}`,
        offers: { "@type": "Offer", price: won(i.price), priceCurrency: "KRW" },
      })),
    });
  } else {
    menuSections.push({
      "@type": "MenuSection",
      name: sec.group,
      hasMenuItem: sec.items.map((i) => ({
        "@type": "MenuItem",
        name: i.name,
        ...(i.detail ? { description: i.detail } : {}),
        offers: { "@type": "Offer", price: won(i.price), priceCurrency: "KRW" },
      })),
    });
  }
});

const restaurant = {
  "@type": ["Restaurant", "LocalBusiness"],
  "@id": (url || "#") + "#restaurant",
  name: c.name,
  description: desc,
  ...(url ? { url } : {}),
  telephone: telIntl,
  image: [c.heroImage, ...c.menuSections.flatMap((s) => (s.photos || []).map((p) => p.src)), ...((c.space && c.space.photos) || []).map((p) => p.src)].filter(Boolean).map(abs),
  servesCuisine: c.cuisine,
  keywords: c.keywords.join(", "),
  acceptsReservations: true,
  ...(c.foundingDate ? { foundingDate: c.foundingDate } : {}),
  address: {
    "@type": "PostalAddress",
    streetAddress: L.street,
    addressLocality: L.city,
    addressRegion: L.region,
    addressCountry: L.country,
  },
  ...(L.geo ? { geo: { "@type": "GeoCoordinates", latitude: L.geo.lat, longitude: L.geo.lng } } : {}),
  openingHoursSpecification: [{
    "@type": "OpeningHoursSpecification",
    dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    opens: L.openTime, closes: L.closeTime,
  }],
  amenityFeature: [
    { "@type": "LocationFeatureSpecification", name: "예약 가능", value: true },
    { "@type": "LocationFeatureSpecification", name: "무료 주차 (건물 옆 주차장)", value: true },
    { "@type": "LocationFeatureSpecification", name: "포장 가능 (30분 전 전화 주문)", value: true },
    { "@type": "LocationFeatureSpecification", name: "아기의자 5개", value: true },
    { "@type": "LocationFeatureSpecification", name: "대형룸 45석", value: true },
    { "@type": "LocationFeatureSpecification", name: "홀 88석", value: true },
    { "@type": "LocationFeatureSpecification", name: "휠체어 이용 가능", value: true },
    { "@type": "LocationFeatureSpecification", name: "연중무휴", value: true },
  ],
  hasMap: L.mapUrl,
  ...(productOffers.length ? { makesOffer: productOffers } : {}),
  hasMenu: { "@type": "Menu", name: c.name + " 메뉴", hasMenuSection: menuSections },
  ...(links.length ? { sameAs: links.map((l) => l.url) } : {}),
};
const graph = {
  "@context": "https://schema.org",
  "@graph": [
    restaurant,
    {
      "@type": "WebPage",
      name: `${c.pageTitle} | ${c.name}`,
      description: desc,
      inLanguage: "ko-KR",
      dateModified: c.lastUpdated,
      about: { "@id": restaurant["@id"] },
      ...(url ? { url } : {}),
    },
    {
      "@type": "FAQPage",
      mainEntity: c.faq.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ],
};

// ───────── HTML 조각 ─────────
const section = (id, eyebrow, title, lede, inner) => `
  <section class="sec" id="${id}" aria-labelledby="${id}-t">
    <div class="wrap">
      <p class="eyebrow">${esc(eyebrow)}</p>
      <h2 id="${id}-t">${esc(title)}</h2>
      ${lede ? `<p class="lede">${esc(lede)}</p>` : ""}
      ${inner}
    </div>
  </section>`;

const points = `<ul class="points">${c.highlights
  .map((h) => `<li><strong>${esc(h.title)}</strong><span>${esc(h.text)}</span></li>`).join("")}</ul>`;

const news = (c.news && c.news.length) || (c.push && c.push.enabled)
  ? `<ul class="news" id="news-list">${c.news.map((n) =>
      `<li>${n.date ? `<time datetime="${esc(n.date)}">${esc(n.date)}</time>` : ""}<strong>${esc(n.title)}</strong>${n.text ? `<span>${esc(n.text)}</span>` : ""}</li>`).join("")}</ul>`
  : "";

function menuHtml() {
  let h = "";
  c.menuSections.forEach((sec) => {
    if (sec.type === "set") {
      h += `<div class="group"><h3>${esc(sec.title)}</h3><p class="note">${esc(sec.note)}</p><ul class="sets">`;
      sec.items.forEach((i) => {
        h += `<li><span class="set-people">${esc(i.people)}</span><span class="set-main"><span class="set-top"><strong>${esc(i.weight)}</strong><small>${esc(i.real)}</small></span><em>${esc(i.service)}</em></span><span class="price">${esc(i.price)}</span></li>`;
      });
      h += `</ul><div class="service"><h4>${esc(sec.serviceTitle)}</h4>${sec.services
        .map((x) => `<p><b>${esc(x.label)}</b>${esc(x.value)}</p>`).join("")}<p class="caution">${esc(sec.caution)}</p></div></div>`;
    } else {
      h += `<div class="group"><h3>${esc(sec.group)}</h3>${sec.note ? `<p class="note">${esc(sec.note)}</p>` : ""}`;
      if (sec.photos && sec.photos.length) {
        h += `<div class="photos">${sec.photos.map((p) =>
          `<figure><img src="${esc(p.src)}" alt="${esc(p.alt)}" loading="lazy"><figcaption>${esc(p.caption)}</figcaption></figure>`).join("")}</div>`;
      }
      h += `<ul class="menu">${sec.items.map((m) =>
        `<li><span class="menu-name">${esc(m.name)}${m.detail ? `<small>${esc(m.detail)}</small>` : ""}</span><span class="leader"></span><span class="price">${esc(m.price)}</span></li>`).join("")}</ul></div>`;
    }
  });
  return h + `<p class="note">${esc(c.menuNote)}</p>`;
}

const faqItem = (f) => `<details class="faq"><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`;
const faqGroups = [];
c.faq.forEach((f) => {
  const g = f.group || "";
  let grp = faqGroups.find((x) => x.name === g);
  if (!grp) faqGroups.push((grp = { name: g, items: [] }));
  grp.items.push(f);
});
const faq = faqGroups.map((g) => `<div class="group">${g.name ? `<h3>${esc(g.name)}</h3>` : ""}${g.items.map(faqItem).join("")}</div>`).join("");

const secretsHtml = `<dl class="secrets">${(c.secrets || []).map((x) => `<dt>${esc(x.label)}</dt><dd>${esc(x.text)}</dd>`).join("")}</dl>`;
const spaceHtml = c.space ? `<p class="space-text">${esc(c.space.text)}</p><div class="gallery">${c.space.photos.map((p) =>
  `<figure><img src="${esc(p.src)}" alt="${esc(p.alt)}" loading="lazy"><figcaption>${esc(p.caption)}</figcaption></figure>`).join("")}</div>` : "";

const reviewLinks = (c.reviewLinks || []).length
  ? `${c.reviewIntro ? `<p class="space-text">${esc(c.reviewIntro)}</p>` : ""}<div class="acts review-links">${c.reviewLinks.map((l) =>
      `<a class="btn btn-ghost" href="${esc(l.url)}" target="_blank" rel="noopener"${evAttr("review_link_click")}>${esc(l.label)}</a>`).join("")}</div>`
  : "";
const reviews = reviewLinks + `<div class="review-list" id="review-list">${c.reviews.map((r) =>
  `<blockquote class="review"><p>${esc(r.text)}</p><cite>${esc([r.author || "손님", r.date, r.visit].filter(Boolean).join(" · "))}</cite></blockquote>`).join("")}</div>`;

const info = [["주소", L.address], ["찾아오기", L.howto], ["영업시간", L.hours], ["개업", L.opened], ["이용", L.extra]]
  .filter((r) => r[1]).map((r) => `<dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd>`).join("")
  + `<dt>전화</dt><dd><a href="tel:${tel}"${evAttr("call_click")}>${esc(L.phone)}</a></dd>`
  + ((L.otherMaps || []).length ? `<dt>지도</dt><dd class="chan">${[{ label: "네이버 지도", url: L.mapUrl }, ...L.otherMaps].filter((m) => m.url).map((m) => `<a href="${esc(m.url)}" target="_blank" rel="noopener">${esc(m.label)}</a>`).join("")}</dd>` : "")
  + (links.length ? `<dt>채널</dt><dd class="chan">${links.map((l) => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a>`).join("")}</dd>` : "");
const mapEmbed = L.googleEmbed ? `<div class="mapbox"><iframe src="${esc(L.googleEmbed)}" title="${esc(c.name)} 구글 지도" loading="lazy" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>` : "";
const location = `${mapEmbed}<address><dl class="info">${info}</dl></address>
      <div class="acts"><a class="btn" href="tel:${tel}"${evAttr("call_click")}>전화하기</a>${L.mapUrl ? `<a class="btn btn-ghost" href="${esc(L.mapUrl)}" target="_blank" rel="noopener"${evAttr("map_click")}>지도에서 보기</a>` : ""}</div>`;

const S = c.sections || {};

// ───────── 추첨 · 사이편지 · 통계 ─────────
const D = c.draw && c.draw.enabled ? c.draw : null;
if (D && D.status === "done") {
  (D.winners || []).forEach((w) => {
    const digits = (String(w.phone || "").match(/\d/g) || []).length;
    if (!/[○*]/.test(w.name || "") || !/\*/.test(w.phone || "") || digits > 5 /* 010 + 뒤 2자리 */) {
      console.error("당첨자 정보가 가려지지 않았습니다. 이름은 '김○○', 번호는 '010-****-**34' 형식으로 적어 주세요:", JSON.stringify(w));
      process.exit(1);
    }
  });
}
const ev = (name) => (GA_ID ? ` data-ev="${name}"` : "");
// ───────── 홈 화면 추가 · 알림 ─────────
const A = c.alerts && c.alerts.enabled ? c.alerts : null;
const PUSH_ID = A ? (A.oneSignalAppId || "").trim() : "";
// 소식 알림 (파이어베이스 클라우드 메시징). firebase 설정이 비어 있으면 단추가 나타나지 않습니다.
const PU = c.push && c.push.enabled ? c.push : null;
const FB = PU && PU.firebase && PU.firebase.apiKey && PU.firebase.projectId && PU.firebase.messagingSenderId && PU.firebase.appId ? PU.firebase : null;
const FB_VER = "10.12.2";
const kstToDate = (s) => new Date(s + ":00+09:00");
const pad2 = (n) => String(n).padStart(2, "0");
const icsDate = (d) => `${d.getUTCFullYear()}${pad2(d.getUTCMonth() + 1)}${pad2(d.getUTCDate())}T${pad2(d.getUTCHours())}${pad2(d.getUTCMinutes())}00Z`;
const icsEsc = (t) => String(t).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
let reminderIcs = "", gcalUrl = "";
if (A && A.reminder) {
  const R = A.reminder, st = kstToDate(R.start), en = kstToDate(R.end);
  const desc = R.description + (url ? " " + url : "");
  reminderIcs = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//haepumjang-palpaljangeo//story//KO", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "BEGIN:VEVENT", `UID:draw-${icsDate(st)}@haepumjang-palpaljangeo`, `DTSTAMP:${icsDate(new Date())}`,
    `DTSTART:${icsDate(st)}`, `DTEND:${icsDate(en)}`, `SUMMARY:${icsEsc(R.title)}`, `DESCRIPTION:${icsEsc(desc)}`, `LOCATION:${icsEsc(R.location || "")}`,
    ...(url ? [`URL:${url}`] : []),
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${icsEsc(R.title)}`, "TRIGGER:PT0M", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR", "",
  ].join("\r\n");
  gcalUrl = "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent(R.title) + `&dates=${icsDate(st)}/${icsDate(en)}` + "&details=" + encodeURIComponent(desc) + "&location=" + encodeURIComponent(R.location || "");
}
const panelHtml = A ? `<div class="alerts"><p class="space-text">${esc(D && D.status === "done" && A.textDone ? A.textDone : A.text)}</p><div class="acts"><button type="button" class="btn" data-pwa="install"${ev("install_click")}>홈 화면에 추가</button>${PU ? `<button type="button" class="btn btn-ghost btn-bell" data-push="on" hidden${ev("push_on_click")}>${esc(PU.buttonLabel || "소식 알림 받기")}</button>` : ""}${D && D.status === "upcoming" && reminderIcs ? `<a class="btn btn-ghost" href="result-reminder.ics"${ev("calendar_click")}>${esc(A.reminder.label)}</a>` : ""}${D && D.status === "upcoming" && PUSH_ID ? `<button type="button" class="btn btn-ghost" data-pwa="push" hidden${ev("push_click")}>푸시 알림 받기</button>` : ""}</div>${PU ? `<p class="push-line" data-push="line" hidden>${esc(PU.text || "")}</p><p class="note" data-push="status" role="status"></p><p class="note" data-push="ios" hidden>${esc(PU.iosNote || "")}</p>` : ""}<p class="note" data-pwa="status" role="status"></p><p class="note guide" data-pwa="guide" hidden></p>${D && D.status === "upcoming" && gcalUrl ? `<p class="note">구글 캘린더를 쓰신다면 <a href="${esc(gcalUrl)}" target="_blank" rel="noopener"${ev("gcal_click")}>여기를 눌러 추가</a>하세요.</p>` : ""}${PUSH_ID && D && D.status === "upcoming" ? `<p class="note">${esc(A.pushNote)}</p>` : ""}${PU ? `<p class="note" data-push="note" hidden>${esc(PU.note || "")}</p>` : ""}</div>` : "";
const drawHtml = D ? (() => {
  let h = `<p class="draw-prize">${esc(D.prize)}</p>`;
  if (D.status === "done") {
    h += `<p class="space-text">${esc(D.month)} 공개 추첨 결과입니다.${D.resultNote ? " " + esc(D.resultNote) : ""}</p>`;
    if (D.videoFile) {
      h += `<figure class="drawvideo"><video controls playsinline preload="metadata"${D.videoPoster ? ` poster="${esc(D.videoPoster)}"` : ""}><source src="${esc(D.videoFile)}" type="video/mp4">영상을 재생할 수 없는 환경입니다. <a href="${esc(D.videoFile)}">영상 파일 열기</a></video>${D.videoCaption ? `<figcaption>${esc(D.videoCaption)}</figcaption>` : ""}</figure>`;
    }
    if (D.videoUrl) h += `<div class="acts"><a class="btn" href="${esc(D.videoUrl)}" target="_blank" rel="noopener"${ev("draw_video")}>추첨 영상 보기</a></div>`;
    h += `<ul class="winners">${(D.winners || []).map((w) => `<li><strong>${esc(w.name)}</strong><span>${esc(w.phone)}</span></li>`).join("")}</ul>`;
    if (D.slipsImage) h += `<figure class="drawslips"><img src="${esc(D.slipsImage)}" alt="${esc(D.slipsAlt || "당첨 응모지")}" loading="lazy">${D.slipsCaption ? `<figcaption>${esc(D.slipsCaption)}</figcaption>` : ""}</figure>`;
    if (D.nextText) h += `<p class="note">${esc(D.nextText)}</p>`;
  } else {
    h += `<dl class="info draw-facts">${D.facts.map((f) => `<dt>${esc(f.label)}</dt><dd>${esc(f.value)}</dd>`).join("")}</dl>`;
  }
  if (D.notice) h += `<p class="note">${esc(D.notice)}</p>`;
  return h;
})() : "";
const Cp = c.coupon && c.coupon.enabled ? c.coupon : null;
const couponHtml = Cp ? `<p class="draw-prize">${esc(Cp.prize)}</p><p class="space-text">${esc(Cp.text)}</p>${(Cp.conditions || []).length ? `<ul class="points">${Cp.conditions.map((x) => `<li><span>${esc(x)}</span></li>`).join("")}</ul>` : ""}` : "";
const Lt = c.letter && c.letter.enabled ? c.letter : null;
const letterHtml = Lt ? `<p class="space-text">${esc(Lt.text)}</p><ul class="points">${Lt.points.map((x) => `<li><span>${esc(x)}</span></li>`).join("")}</ul><div class="acts"><a class="btn" href="${esc(Lt.url)}" target="_blank" rel="noopener"${ev("letter_click")}>${esc(Lt.cta)}</a></div><p class="note">${esc(Lt.note)}</p>` : "";
const gtag = GA_ID ? `
  <script async src="https://www.googletagmanager.com/gtag/js?id=${esc(GA_ID)}"></script>
  <script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${esc(GA_ID)}');
  document.addEventListener('click',function(e){if(!e.target.closest)return;var t=e.target.closest('.toc a[href^="#"]');if(t){gtag('event','toc_'+t.getAttribute('href').slice(1));return;}var a=e.target.closest('[data-ev]');if(a){gtag('event',a.getAttribute('data-ev'));}});
  document.addEventListener('DOMContentLoaded',function(){document.querySelectorAll('video').forEach(function(v){var s=0,h=0,d=0;v.addEventListener('play',function(){if(!s){s=1;gtag('event','video_start');}});v.addEventListener('timeupdate',function(){if(!h&&v.duration&&v.currentTime/v.duration>=0.5){h=1;gtag('event','video_half');}});v.addEventListener('ended',function(){if(!d){d=1;gtag('event','video_complete');}});});});</script>` : "";
const showReviews = (c.reviews && c.reviews.length) || (c.reviewForm && c.reviewForm.enabled) || (c.reviewLinks && c.reviewLinks.length);
const title = `${c.pageTitle} | ${c.name}`;
const ogImage = c.heroImage ? abs(c.heroImage) : "";

const html = `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}">
  <meta name="keywords" content="${esc(c.keywords.join(", "))}">
  <meta name="theme-color" content="${esc((c.pwa && c.pwa.themeColor) || "#12100e")}">
  <link rel="manifest" href="manifest.webmanifest">
  <link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
  <meta name="mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-title" content="${esc((c.pwa && c.pwa.shortName) || "")}">
  ${url ? `<link rel="canonical" href="${esc(url)}">` : ""}
  <meta property="og:type" content="website">
  <meta property="og:locale" content="ko_KR">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  ${ogImage ? `<meta property="og:image" content="${esc(ogImage)}">` : ""}
  ${url ? `<meta property="og:url" content="${esc(url)}">` : ""}
  ${gtag}
  <link rel="alternate" type="text/plain" href="llms.txt" title="LLM summary">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700&family=Noto+Serif+KR:wght@500;600&display=swap">
  <link rel="stylesheet" href="style.css">
  <script type="application/ld+json">
${JSON.stringify(graph, null, 2)}
  </script>
</head>
<body>
<main id="store-story" class="story">
  <header class="hero">
    ${c.heroImage ? `<img class="hero-img" src="${esc(c.heroImage)}" alt="${esc(c.heroAlt || "")}" fetchpriority="high">` : ""}
    <div class="wrap hero-in">
      <p class="brand">${esc(c.name)}</p>
      <h1>${esc(c.pageTitle)}</h1>
      <p class="hero-tag">${esc(c.tagline)}</p>
      <p class="hero-sum">${esc(c.summary)}</p>
    </div>
  </header>
  <nav class="toc" aria-label="목차"><div class="wrap">
    <p class="toc-label">눌러서 바로 보기</p>
    <div class="toc-grid">${news ? `<a href="#news" class="toc-news">소식<i class="toc-dot" data-push="dot" hidden aria-label="새 소식"></i></a>` : ""}${D ? `<a href="#draw" class="toc-hot">${D.status === "done" ? "추첨 결과" : "추첨"}</a>` : ""}${Cp ? `<a href="#coupon">쿠폰</a>` : ""}<a href="#highlights">특징</a><a href="#secrets">맛의 비결</a><a href="#menu">메뉴</a><a href="#faq">질문</a>${showReviews ? `<a href="#reviews">후기</a>` : ""}${Lt ? `<a href="#letter">미래 선물</a>` : ""}<a href="#location">오시는 길</a></div>
    <a class="btn toc-call" href="tel:${tel}"${evAttr("call_click")}>전화하기 · 예약 문의</a>
  </div></nav>
${panelHtml ? section("alerts", "Stay in touch", (D && D.status === "done" && A.titleDone) ? A.titleDone : A.title, "", panelHtml) : ""}
${news ? section("news", "News", "매장 소식", S.news, news) : ""}
${D ? section("draw", "This month", D.title + (D.month ? " · " + D.month : ""), "", drawHtml) : ""}
${Cp ? section("coupon", Cp.eyebrow || "Coupon", Cp.title, "", couponHtml) : ""}
${section("highlights", "Why us", "이런 점이 좋아요", S.highlights, points)}
${c.secrets && c.secrets.length ? section("secrets", "Our craft", "맛의 비결", S.secrets, secretsHtml) : ""}
${section("menu", "Menu", "메뉴와 가격", S.menu, menuHtml())}
${c.space ? section("space", "Space", "매장 안내", S.space, spaceHtml) : ""}
${section("faq", "FAQ", "자주 묻는 질문", S.faq, faq)}
${showReviews ? section("reviews", "Reviews", "손님 후기", S.reviews, reviews) : ""}
${Lt ? section("letter", Lt.eyebrow || "Gift", Lt.title, "", letterHtml) : ""}
${section("location", "Location", "오시는 길", S.location, location)}
  <footer class="foot"><div class="wrap"><p>${esc(c.name)}</p>${GA_ID ? `<p>방문 통계를 위해 구글 애널리틱스를 사용합니다.</p>` : ""}<p>최종 업데이트 <time datetime="${esc(c.lastUpdated)}">${esc(c.lastUpdated.replace(/-/g, "."))}</time></p></div></footer>
</main>
<script>window.STORE_PWA=${JSON.stringify({ push: PUSH_ID ? { appId: PUSH_ID } : null, fcm: FB ? { ver: FB_VER } : null })};</script>
<script src="content.js"></script>
<script src="reviews.js"></script>
<script src="pwa.js"></script>
<script src="view.js"></script>
${PU ? `<script src="push.js"></script>` : ""}
</body>
</html>
`;
fs.writeFileSync(path.join(dir, "index.html"), html);

// ───────── llms.txt (AI용 요약) ─────────
const menuTxt = c.menuSections.map((sec) => {
  if (sec.type === "set") {
    return `### ${sec.title}\n${sec.note}\n` + sec.items.map((i) => `- ${i.people}: ${i.weight} (${i.real}) ${i.price}, 서비스 ${i.service}`).join("\n")
      + `\n- 서비스 품목: ${sec.services.map((s) => `${s.label} ${s.value}`).join(" / ")}\n- ${sec.caution}`;
  }
  return `### ${sec.group}\n` + sec.items.map((i) => `- ${i.name}${i.detail ? ` (${i.detail})` : ""}: ${i.price}`).join("\n");
}).join("\n\n");

const llms = `# ${c.pageTitle} — ${c.name}

> ${desc}

최종 업데이트: ${c.lastUpdated}

## 기본 정보
- 상호: ${c.name}
- 주소: ${L.address}
- 찾아오기: ${L.howto}
- 전화: ${L.phone}
- 영업시간: ${L.hours}
- 개업: ${L.opened || ""}
- 이용: ${L.extra}
- 분류: ${c.cuisine.join(", ")}
${links.map((l) => `- ${l.label}: ${l.url}`).join("\n")}

## 매장 특징
${c.highlights.map((h) => `- ${h.title}: ${h.text}`).join("\n")}

## 맛의 비결
${(c.secrets || []).map((x) => `- ${x.label}: ${x.text}`).join("\n")}

## 매장 안내
${c.space ? c.space.text : ""}

## 메뉴와 가격
${menuTxt}
(${c.menuNote})

## 자주 묻는 질문
${c.faq.map((f) => `### ${f.q}\n${f.a}`).join("\n\n")}

## 관련 검색어
${c.keywords.join(", ")}
`;
fs.writeFileSync(path.join(dir, "llms.txt"), llms);
fs.writeFileSync(path.join(dir, "facts.json"), JSON.stringify(graph, null, 2) + "\n");

// robots.txt: 검색·AI 로봇 모두 허용
const bots = ["*", "Yeti", "Googlebot", "Google-Extended", "GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "PerplexityBot", "Bingbot"];
fs.writeFileSync(path.join(dir, "robots.txt"),
  bots.map((b) => `User-agent: ${b}\nAllow: /\n`).join("\n") + (url ? `\nSitemap: ${new URL("sitemap.xml", url).href}\n` : ""));
if (url) {
  fs.writeFileSync(path.join(dir, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${esc(url)}</loc><lastmod>${c.lastUpdated}</lastmod></url>\n</urlset>\n`);
}
// manifest / service worker / 캘린더 파일
const P = c.pwa || {};
fs.writeFileSync(path.join(dir, "manifest.webmanifest"), JSON.stringify({
  name: P.name || c.pageTitle, short_name: P.shortName || c.name, description: desc, lang: "ko",
  start_url: "./?utm_source=pwa&utm_medium=homescreen", scope: "./", display: "standalone",
  background_color: P.themeColor || "#12100e", theme_color: P.themeColor || "#12100e",
  icons: [
    { src: "icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
    { src: "icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    { src: "icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
  ],
}, null, 2) + "\n");
fs.writeFileSync(path.join(dir, "sw.js"),
  `/* 자동 생성 파일(build.js). 최신 내용을 항상 보여 주도록 캐시를 쓰지 않습니다. */\n` +
  (PUSH_ID ? `try { importScripts("https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js"); } catch (e) {}\n` : "") +
  (FB ? `/* 소식 알림(파이어베이스). 알림을 누르면 보낸 주소(매장 소식)가 열립니다. */\n` +
    `importScripts("https://www.gstatic.com/firebasejs/${FB_VER}/firebase-app-compat.js", "https://www.gstatic.com/firebasejs/${FB_VER}/firebase-messaging-compat.js");\n` +
    `firebase.initializeApp(${JSON.stringify(FB)});\nfirebase.messaging();\n` : "") +
  `self.addEventListener("install", () => self.skipWaiting());\nself.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));\n` +
  `self.addEventListener("fetch", (e) => { if (e.request.mode === "navigate") e.respondWith(fetch(e.request)); });\n`);
if (reminderIcs) fs.writeFileSync(path.join(dir, "result-reminder.ics"), reminderIcs);
console.log("built: index.html, llms.txt, facts.json, robots.txt" + (url ? ", sitemap.xml" : ""));
