/*
 * 손님 후기 입력창 (글 + 사진). render.js 다음에 불러옵니다.
 * 사이 앱에 붙일 때는 아래 loadReviews() / submitReview() 두 함수만
 * 앱 서버 호출로 바꾸면 나머지 화면 코드는 그대로 쓸 수 있습니다.
 */
(function () {
  var c = window.STORE_CONTENT;
  var cfg = c && c.reviewForm;
  var sec = document.getElementById("reviews");
  var list = document.getElementById("review-list");
  if (!cfg || !cfg.enabled || !sec || !list) return;

  var KEY = "store-story-reviews-v1:" + c.name;

  // ── 저장소 (지금은 이 기기의 localStorage) ──
  function loadReviews() {
    try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; }
  }
  function submitReview(review) {
    var all = loadReviews();
    all.push(review);
    try { localStorage.setItem(KEY, JSON.stringify(all)); return true; }
    catch (e) { return false; } // 용량 초과 등
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function addToList(r) {
    var q = el("blockquote", "review");
    q.appendChild(el("p", null, "“" + r.text + "”"));
    if (r.photos && r.photos.length) {
      var ph = el("div", "review-photos");
      r.photos.forEach(function (src) {
        if (String(src).indexOf("data:image/") !== 0) return;
        var img = el("img");
        img.src = src;
        img.alt = "손님이 올린 사진";
        ph.appendChild(img);
      });
      q.appendChild(ph);
    }
    q.appendChild(el("cite", null, "— " + (r.author || "손님")));
    list.appendChild(q);
  }
  loadReviews().forEach(addToList);

  // 사진 한 장을 800px 이하 JPEG 로 줄여 data URL 로 만듭니다. 실패하면 이유를 담아 거절합니다.
  function shrink(file) {
    return new Promise(function (resolve, reject) {
      var name = file.name || "붙여넣은 사진";
      var isHeic = /\.(heic|heif)$/i.test(name) || /hei[cf]/i.test(file.type || "");
      if (file.type && !/^image\//.test(file.type)) return reject(new Error(name + ": 이미지 파일만 올릴 수 있습니다."));
      var fail = function () {
        reject(new Error(name + (isHeic
          ? ": HEIC 형식은 이 화면에서 열 수 없습니다. 사진을 JPG로 저장하거나 화면 캡처로 올려 주세요."
          : ": 사진을 열지 못했습니다. JPG 또는 PNG 사진으로 올려 주세요.")));
      };
      var fr = new FileReader();
      fr.onerror = fail;
      fr.onload = function () {
        var img = new Image();
        img.onerror = fail;
        img.onload = function () {
          try {
            var s = Math.min(1, 800 / Math.max(img.width, img.height));
            var cv = document.createElement("canvas");
            cv.width = Math.max(1, Math.round(img.width * s));
            cv.height = Math.max(1, Math.round(img.height * s));
            cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
            resolve(cv.toDataURL("image/jpeg", 0.8));
          } catch (e) { reject(new Error(name + ": 사진을 줄이지 못했습니다.")); }
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }

  // ── 입력창 ──
  var form = el("form", "review-form");
  form.noValidate = true;
  form.appendChild(el("h3", null, "후기 남기기"));

  var nameWrap = el("label", null, "이름 또는 별명 (선택)");
  var name = el("input");
  name.type = "text"; name.id = "rv-name"; name.maxLength = 20; name.autocomplete = "nickname";
  nameWrap.appendChild(name);
  form.appendChild(nameWrap);

  var textWrap = el("label", null, "후기");
  var text = el("textarea");
  text.id = "rv-text"; text.rows = 4; text.maxLength = cfg.maxLength || 500;
  text.placeholder = "맛, 서비스, 분위기 등 편하게 남겨 주세요.";
  textWrap.appendChild(text);
  form.appendChild(textWrap);

  var photoWrap = el("label", null, "사진 (최대 " + cfg.maxPhotos + "장, 선택) · 끌어다 놓거나 붙여넣기(Ctrl+V)도 됩니다");
  var file = el("input");
  file.type = "file"; file.id = "rv-photo"; file.accept = "image/*,.jpg,.jpeg,.png,.webp,.gif"; file.multiple = true;
  photoWrap.appendChild(file);
  form.appendChild(photoWrap);

  var thumbs = el("div", "review-photos");
  form.appendChild(thumbs);
  var picked = [];

  var fileInfo = el("p", "muted");
  fileInfo.setAttribute("role", "status");
  form.appendChild(fileInfo);

  // 선택 · 끌어다 놓기 · 붙여넣기 모두 이 함수로 들어옵니다.
  function handleFiles(list) {
    var files = Array.prototype.filter.call(list || [], function (f) { return !f.type || /^image\//.test(f.type) || /\.(heic|heif|jpe?g|png|webp|gif)$/i.test(f.name || ""); })
      .slice(0, cfg.maxPhotos);
    picked = []; thumbs.textContent = ""; msg.textContent = "";
    if (!files.length) { fileInfo.textContent = ""; msg.textContent = "이미지 파일을 선택해 주세요."; return; }
    fileInfo.textContent = "선택한 사진 " + files.length + "장 · 처리 중…";
    var problems = [], done = 0;
    files.forEach(function (f, idx) {
      shrink(f).then(function (u) { picked[idx] = u; })
        .catch(function (e) { problems.push(e.message); })
        .then(function () {
          if (++done < files.length) return;
          picked = picked.filter(Boolean);
          picked.forEach(function (u) { var i = el("img"); i.src = u; i.alt = "선택한 사진"; thumbs.appendChild(i); });
          fileInfo.textContent = picked.length ? "사진 " + picked.length + "장이 첨부되었습니다." : "";
          msg.textContent = problems.join(" ");
        });
    });
  }
  file.addEventListener("change", function () { handleFiles(file.files); });
  ["dragover", "dragenter"].forEach(function (t) {
    form.addEventListener(t, function (e) { e.preventDefault(); form.classList.add("drag"); });
  });
  ["dragleave", "drop"].forEach(function (t) {
    form.addEventListener(t, function () { form.classList.remove("drag"); });
  });
  form.addEventListener("drop", function (e) {
    e.preventDefault();
    if (e.dataTransfer && e.dataTransfer.files.length) handleFiles(e.dataTransfer.files);
  });
  form.addEventListener("paste", function (e) {
    var fl = e.clipboardData && e.clipboardData.files;
    if (fl && fl.length) { e.preventDefault(); handleFiles(fl); }
  });

  var btn = el("button", "btn", "후기 등록");
  btn.type = "submit";
  form.appendChild(btn);

  var msg = el("p", "form-msg");
  msg.setAttribute("role", "status");
  form.appendChild(msg);
  if (cfg.previewNote) form.appendChild(el("p", "muted", cfg.previewNote));

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var t = text.value.trim();
    if (!t && !picked.length) { msg.textContent = "후기 글이나 사진 중 하나는 남겨 주세요."; return; }
    var review = { text: t || "(사진 후기)", author: name.value.trim() || "손님", photos: picked, at: Date.now() };
    if (!submitReview(review)) { msg.textContent = "저장하지 못했습니다. 사진을 줄여 다시 시도해 주세요."; return; }
    addToList(review);
    form.reset(); picked = []; thumbs.textContent = "";
    msg.textContent = "후기를 남겨 주셔서 감사합니다.";
  });

  sec.appendChild(form);
})();
