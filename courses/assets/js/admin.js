/* لوحة الأدمن — وضع عرض: البيانات في المتصفح بس، ومفيش أي باسورد بتتخزن */
(function () {
  "use strict";
  var KEY = "capsule-admin-demo-v2";

  var seed = {
    lessons: [
      { id: 1, title: "المعادلة المحاسبية: فلوس الشركة فين", module: "المنهج", dur: "", status: "published", free: true },
      { id: 2, title: "مدين ودائن: القيد المزدوج من غير لخبطة", module: "المنهج", dur: "", status: "published", free: false },
      { id: 3, title: "شجرة الحسابات: رتّب حساباتك من أول يوم", module: "المنهج", dur: "", status: "hidden", free: false },
      { id: 4, title: "المشتريات والمخزون", module: "المنهج", dur: "", status: "hidden", free: false },
      { id: 5, title: "المصروفات والإيرادات وتسويات الفترة", module: "المنهج", dur: "", status: "published", free: false },
      { id: 6, title: "الإيرادات المقدمة والعربون", module: "المنهج", dur: "", status: "published", free: false },
      { id: 7, title: "الخزينة والصندوق: العهدة والمسحوبات", module: "المنهج", dur: "", status: "hidden", free: false },
      { id: 8, title: "تسوية البنك: لاقي الفرق", module: "المنهج", dur: "", status: "published", free: false },
      { id: 9, title: "ميزان المراجعة: إزاي تكشف الغلط", module: "المنهج", dur: "", status: "published", free: false },
      { id: 10, title: "قائمة الدخل والميزانية", module: "المنهج", dur: "", status: "published", free: false },
      { id: 11, title: "الإهلاك والأصول الثابتة", module: "المنهج", dur: "", status: "published", free: false },
      { id: 12, title: "الإقفال الشهري: تشيك ليست تقفل بيها الشهر", module: "المنهج", dur: "", status: "hidden", free: false }
    ],
    files: [
      { id: 1, name: "شيت تمارين الدرس 1", lesson: "الدرس 1", size: "180 كيلو", type: "XLSX", locked: true },
      { id: 2, name: "ملخص الدرس 1", lesson: "الدرس 1", size: "420 كيلو", type: "PDF", locked: true },
      { id: 3, name: "شيت القيود — تمارين", lesson: "الدرس 4", size: "260 كيلو", type: "XLSX", locked: true },
      { id: 4, name: "قائمة مراجعة الإقفال الشهري", lesson: "الدرس 8", size: "310 كيلو", type: "PDF", locked: true }
    ],
    students: [
      { id: 1, name: "أحمد سيد", email: "ahmed@example.com", status: "active", joined: "2026-12-02" },
      { id: 2, name: "منى عبد الله", email: "mona@example.com", status: "pending", joined: "2026-12-14" },
      { id: 3, name: "محمود حسن", email: "mahmoud@example.com", status: "active", joined: "2026-12-05" },
      { id: 4, name: "سارة إبراهيم", email: "sara@example.com", status: "suspended", joined: "2026-11-28" },
      { id: 5, name: "كريم فؤاد", email: "karim@example.com", status: "pending", joined: "2026-12-13" },
      { id: 6, name: "هبة علي", email: "heba@example.com", status: "active", joined: "2026-12-09" }
    ]
  };

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return JSON.parse(JSON.stringify(seed));
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {}
  }
  var db = load();

  var STATUS = {
    published: { label: "منشور", cls: "badge--active" },
    hidden: { label: "مخفي", cls: "badge--muted" },
    active: { label: "نشط", cls: "badge--active" },
    pending: { label: "قيد التفعيل", cls: "badge--pending" },
    suspended: { label: "موقوف", cls: "badge--expired" }
  };
  function badge(k) {
    var s = STATUS[k] || { label: k, cls: "badge--muted" };
    return '<span class="badge ' + s.cls + '">' + s.label + "</span>";
  }
  function esc(v) {
    return String(v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function toast(msg) {
    var t = document.getElementById("toast");
    if (!t) return;
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.hidden = true; }, 3200);
  }

  function renderStats() {
    var el = document.getElementById("stats");
    if (!el) return;
    var active = db.students.filter(function (s) { return s.status === "active"; }).length;
    var pending = db.students.filter(function (s) { return s.status === "pending"; }).length;
    var pub = db.lessons.filter(function (l) { return l.status === "published"; }).length;
    el.innerHTML =
      '<div class="stat-card"><b class="num">' + active + "</b><span>متدرب نشط</span></div>" +
      '<div class="stat-card"><b class="num">' + pending + "</b><span>قيد التفعيل</span></div>" +
      '<div class="stat-card"><b class="num">' + pub + "</b><span>درس منشور</span></div>" +
      '<div class="stat-card"><b class="num">' + db.files.length + "</b><span>ملف مرفوع</span></div>";
  }

  function renderLessons(q) {
    var tb = document.getElementById("lesson-tbody");
    if (!tb) return;
    q = (q || "").trim();
    var rows = db.lessons.filter(function (l) { return !q || l.title.indexOf(q) > -1 || l.module.indexOf(q) > -1; });
    if (!rows.length) { tb.innerHTML = '<tr class="empty-row"><td colspan="6">مفيش دروس مطابقة.</td></tr>'; return; }
    tb.innerHTML = rows.map(function (l, i) {
      return "<tr>" +
        '<td class="num">' + (i + 1) + "</td>" +
        "<td>" + esc(l.title) + (l.free ? ' <span class="chip" style="margin-inline-start:6px">معاينة</span>' : "") + "</td>" +
        "<td>" + esc(l.module) + "</td>" +
        '<td class="num">' + esc(l.dur) + "</td>" +
        "<td>" + badge(l.status) + "</td>" +
        '<td class="actions">' +
          '<button class="row-btn" data-edit-lesson="' + l.id + '">تعديل</button>' +
          '<button class="row-btn" data-toggle-lesson="' + l.id + '">' + (l.status === "published" ? "إخفاء" : "نشر") + "</button>" +
          '<button class="row-btn danger" data-del-lesson="' + l.id + '">حذف</button>' +
        "</td></tr>";
    }).join("");
  }

  function renderFiles() {
    var tb = document.getElementById("file-tbody");
    if (!tb) return;
    if (!db.files.length) { tb.innerHTML = '<tr class="empty-row"><td colspan="5">مفيش ملفات.</td></tr>'; return; }
    tb.innerHTML = db.files.map(function (f) {
      return "<tr>" +
        "<td>" + esc(f.name) + "</td>" +
        "<td>" + esc(f.lesson) + "</td>" +
        '<td class="num">' + esc(f.type) + " · " + esc(f.size) + "</td>" +
        "<td>" + (f.locked ? '<span class="badge badge--muted">مقفول</span>' : '<span class="badge badge--active">مفتوح</span>') + "</td>" +
        '<td class="actions">' +
          '<button class="row-btn" data-toggle-file="' + f.id + '">' + (f.locked ? "افتحه للكل" : "اقفله") + "</button>" +
          '<button class="row-btn danger" data-del-file="' + f.id + '">حذف</button>' +
        "</td></tr>";
    }).join("");
  }

  function renderStudents() {
    var tb = document.getElementById("student-tbody");
    if (!tb) return;
    if (!db.students.length) { tb.innerHTML = '<tr class="empty-row"><td colspan="5">مفيش متدربين.</td></tr>'; return; }
    tb.innerHTML = db.students.map(function (s) {
      var canActivate = s.status !== "active";
      return "<tr>" +
        "<td>" + esc(s.name) + "</td>" +
        '<td dir="ltr" style="text-align:start">' + esc(s.email) + "</td>" +
        "<td>" + badge(s.status) + "</td>" +
        '<td class="num">' + esc(s.joined) + "</td>" +
        '<td class="actions">' +
          (canActivate ? '<button class="row-btn" data-activate="' + s.id + '">تفعيل</button>' : "") +
          (s.status !== "suspended" ? '<button class="row-btn danger" data-suspend="' + s.id + '">إيقاف</button>' : "") +
          '<button class="row-btn" data-pass="' + s.id + '">كلمة السر</button>' +
        "</td></tr>";
    }).join("");
  }

  function renderAll() {
    renderStats(); renderLessons(document.getElementById("lesson-search") ? document.getElementById("lesson-search").value : "");
    renderFiles(); renderStudents(); save();
  }

  /* تبويبات */
  var tabs = Array.prototype.slice.call(document.querySelectorAll(".tab"));
  tabs.forEach(function (t) {
    t.addEventListener("click", function () {
      tabs.forEach(function (x) { x.setAttribute("aria-selected", "false"); });
      t.setAttribute("aria-selected", "true");
      Array.prototype.forEach.call(document.querySelectorAll(".panel"), function (p) { p.classList.remove("is-active"); });
      var panel = document.getElementById(t.getAttribute("aria-controls"));
      if (panel) panel.classList.add("is-active");
    });
  });

  /* بحث */
  var search = document.getElementById("lesson-search");
  if (search) search.addEventListener("input", function () { renderLessons(search.value); });

  /* حوارات */
  function openDlg(id) {
    var d = document.getElementById(id);
    if (d && d.showModal) d.showModal();
  }
  function closeDlg(d) { if (d && d.close) d.close(); }

  var dlgLesson = document.getElementById("dlg-lesson");
  var lessonForm = document.getElementById("lesson-form");
  if (lessonForm) {
    lessonForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var id = document.getElementById("lesson-id").value;
      var data = {
        title: document.getElementById("lesson-title").value.trim(),
        module: document.getElementById("lesson-module").value,
        dur: document.getElementById("lesson-dur").value.trim() || "00:00",
        status: document.getElementById("lesson-status").value,
        free: document.getElementById("lesson-free").checked
      };
      if (!data.title) return;
      if (id) {
        db.lessons.forEach(function (l) { if (String(l.id) === id) { Object.assign(l, data); } });
        toast("اتعدل الدرس.");
      } else {
        data.id = Date.now();
        db.lessons.push(data);
        toast("اتضاف درس جديد.");
      }
      closeDlg(dlgLesson);
      renderAll();
    });
  }

  document.addEventListener("click", function (e) {
    var el = e.target.closest("[data-edit-lesson],[data-toggle-lesson],[data-del-lesson],[data-toggle-file],[data-del-file],[data-activate],[data-suspend],[data-pass],[data-add-lesson],[data-new-account],[data-close]");
    if (!el) return;

    if (el.hasAttribute("data-add-lesson")) {
      document.getElementById("lesson-id").value = "";
      document.getElementById("lesson-form").reset();
      document.getElementById("lesson-dlg-title").textContent = "أضف درس";
      openDlg("dlg-lesson");
    }
    if (el.hasAttribute("data-edit-lesson")) {
      var id = el.getAttribute("data-edit-lesson");
      var l = db.lessons.filter(function (x) { return String(x.id) === id; })[0];
      if (!l) return;
      document.getElementById("lesson-id").value = id;
      document.getElementById("lesson-title").value = l.title;
      document.getElementById("lesson-module").value = l.module;
      document.getElementById("lesson-dur").value = l.dur;
      document.getElementById("lesson-status").value = l.status;
      document.getElementById("lesson-free").checked = !!l.free;
      document.getElementById("lesson-dlg-title").textContent = "عدّل الدرس";
      openDlg("dlg-lesson");
    }
    if (el.hasAttribute("data-toggle-lesson")) {
      var tid = el.getAttribute("data-toggle-lesson");
      db.lessons.forEach(function (l) { if (String(l.id) === tid) l.status = l.status === "published" ? "hidden" : "published"; });
      renderAll(); toast("اتغيرت حالة النشر.");
    }
    if (el.hasAttribute("data-del-lesson")) {
      var did = el.getAttribute("data-del-lesson");
      db.lessons = db.lessons.filter(function (l) { return String(l.id) !== did; });
      renderAll(); toast("اتحذف الدرس.");
    }
    if (el.hasAttribute("data-toggle-file")) {
      var fid = el.getAttribute("data-toggle-file");
      db.files.forEach(function (f) { if (String(f.id) === fid) f.locked = !f.locked; });
      renderAll(); toast("اتغيرت حالة الملف.");
    }
    if (el.hasAttribute("data-del-file")) {
      var dfid = el.getAttribute("data-del-file");
      db.files = db.files.filter(function (f) { return String(f.id) !== dfid; });
      renderAll(); toast("اتحذف الملف.");
    }
    if (el.hasAttribute("data-activate")) {
      var aid = el.getAttribute("data-activate");
      db.students.forEach(function (s) { if (String(s.id) === aid) s.status = "active"; });
      renderAll(); toast("اتفعّل الحساب.");
    }
    if (el.hasAttribute("data-suspend")) {
      var sid = el.getAttribute("data-suspend");
      db.students.forEach(function (s) { if (String(s.id) === sid) s.status = "suspended"; });
      renderAll(); toast("اتوقف الحساب.");
    }
    if (el.hasAttribute("data-pass")) {
      document.getElementById("pass-student").value = el.getAttribute("data-pass");
      document.getElementById("pass-value").value = "";
      openDlg("dlg-pass");
    }
    if (el.hasAttribute("data-new-account")) {
      document.getElementById("account-form").reset();
      openDlg("dlg-account");
    }
    if (el.hasAttribute("data-close")) {
      closeDlg(el.closest("dialog"));
    }
  });

  var passForm = document.getElementById("pass-form");
  if (passForm) {
    passForm.addEventListener("submit", function (e) {
      e.preventDefault();
      /* في وضع العرض: الباسورد مبيتخزنش ولا بيتحفظ في أي مكان */
      document.getElementById("pass-value").value = "";
      closeDlg(document.getElementById("dlg-pass"));
      toast("اتغيرت كلمة السر (وضع عرض — مش متصلة بقاعدة بيانات).");
    });
  }

  var accountForm = document.getElementById("account-form");
  if (accountForm) {
    accountForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = document.getElementById("acc-name").value.trim();
      var email = document.getElementById("acc-email").value.trim();
      if (!name || !email) return;
      db.students.push({ id: Date.now(), name: name, email: email, status: "active", joined: "2026-12-14" });
      document.getElementById("acc-pass").value = "";
      closeDlg(document.getElementById("dlg-account"));
      renderAll();
      toast("اتعمل الحساب. ابعتله بيانات الدخول.");
    });
  }

  renderAll();
})();

/* ===== المقالات والفيديوهات (وضع عرض) ===== */
(function () {
  "use strict";
  var KEY = "capsule-admin-posts-v2";
  var seed = [
    { id: 1, type: "article", title: "إزاي تحسب تكلفة مشروعك قبل ما تبدأ", cat: "feasibility", meta: "8", status: "published", excerpt: "الأرقام اللي لازم تعرفها قبل أول جنيه." },
    { id: 2, type: "article", title: "الفرق بين التدفق النقدي والربح", cat: "finance", meta: "6", status: "published", excerpt: "الفرق اللي بيقفل مشاريع." },
    { id: 3, type: "article", title: "شيت إكسل بسيط تدير بيه مصاريف مشروعك", cat: "excel", meta: "5", status: "published", excerpt: "ثلاث أعمدة وورقة واحدة." },
    { id: 4, type: "article", title: "تسعير المنتج: التكلفة والهامش", cat: "pricing", meta: "9", status: "hidden", excerpt: "طريقة تحسب السعر من تحت لفوق." },
  ];
  var CATS = { feasibility: "دراسة جدوى", finance: "إدارة مالية", excel: "إكسل", pricing: "تسعير", startup: "بداية مشروع", accounting: "محاسبة عملية" };

  function load() {
    try { var r = localStorage.getItem(KEY); if (r) return JSON.parse(r); } catch (e) {}
    return JSON.parse(JSON.stringify(seed));
  }
  var posts = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(posts)); } catch (e) {} }

  function esc(v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function toast(msg) {
    var t = document.getElementById("toast");
    if (!t) return;
    t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.hidden = true; }, 3200);
  }

  function render(type, q) {
    var tb = document.getElementById(type === "article" ? "article-tbody" : "video-tbody");
    if (!tb) return;
    q = (q || "").trim();
    var rows = posts.filter(function (p) { return p.type === type && (!q || p.title.indexOf(q) > -1); });
    if (!rows.length) { tb.innerHTML = '<tr class="empty-row"><td colspan="6">مفيش حاجات هنا لسه.</td></tr>'; return; }
    tb.innerHTML = rows.map(function (p, i) {
      return "<tr>" +
        '<td class="num">' + (i + 1) + "</td>" +
        "<td>" + esc(p.title) + "</td>" +
        "<td>" + esc(CATS[p.cat] || p.cat) + "</td>" +
        '<td class="num">' + esc(p.meta) + "</td>" +
        "<td>" + (p.status === "published" ? '<span class="badge badge--active">منشور</span>' : '<span class="badge badge--muted">مخفي</span>') + "</td>" +
        '<td class="actions">' +
          '<button class="row-btn" data-edit-post="' + p.id + '">تعديل</button>' +
          '<button class="row-btn" data-toggle-post="' + p.id + '">' + (p.status === "published" ? "إخفاء" : "نشر") + "</button>" +
          '<button class="row-btn danger" data-del-post="' + p.id + '">حذف</button>' +
        "</td></tr>";
    }).join("");
  }
  function renderAll() {
    render("article", (document.getElementById("article-search") || {}).value);
    render("video", (document.getElementById("video-search") || {}).value);
    save();
  }

  ["article", "video"].forEach(function (t) {
    var s = document.getElementById(t + "-search");
    if (s) s.addEventListener("input", function () { render(t, s.value); });
  });

  function openPostDlg(type, post) {
    document.getElementById("post-type").value = type;
    document.getElementById("post-id").value = post ? post.id : "";
    document.getElementById("post-dlg-title").textContent = (post ? "عدّل " : "أضف ") + (type === "article" ? "مقال" : "فيديو");
    document.getElementById("post-title").value = post ? post.title : "";
    document.getElementById("post-cat").value = post ? post.cat : "feasibility";
    document.getElementById("post-meta").value = post ? post.meta : "";
    document.getElementById("post-excerpt").value = post && post.excerpt ? post.excerpt : "";
    document.getElementById("post-status").value = post ? post.status : "published";
    document.getElementById("post-url").value = post && post.url ? post.url : "";
    document.getElementById("post-meta-label").textContent = type === "article" ? "مدة القراءة (دقايق)" : "مدة الفيديو";
    document.getElementById("post-url-field").hidden = type !== "video";
    var d = document.getElementById("dlg-post");
    if (d && d.showModal) d.showModal();
  }

  document.addEventListener("click", function (e) {
    var el = e.target.closest("[data-add-post],[data-edit-post],[data-toggle-post],[data-del-post]");
    if (!el) return;
    if (el.hasAttribute("data-add-post")) openPostDlg(el.getAttribute("data-add-post"), null);
    if (el.hasAttribute("data-edit-post")) {
      var p = posts.filter(function (x) { return String(x.id) === el.getAttribute("data-edit-post"); })[0];
      if (p) openPostDlg(p.type, p);
    }
    if (el.hasAttribute("data-toggle-post")) {
      var id = el.getAttribute("data-toggle-post");
      posts.forEach(function (p) { if (String(p.id) === id) p.status = p.status === "published" ? "hidden" : "published"; });
      renderAll(); toast("اتغيرت حالة النشر.");
    }
    if (el.hasAttribute("data-del-post")) {
      var did = el.getAttribute("data-del-post");
      posts = posts.filter(function (p) { return String(p.id) !== did; });
      renderAll(); toast("اتحذف.");
    }
  });

  var form = document.getElementById("post-form");
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var type = document.getElementById("post-type").value;
      var id = document.getElementById("post-id").value;
      var data = {
        type: type,
        title: document.getElementById("post-title").value.trim(),
        cat: document.getElementById("post-cat").value,
        meta: document.getElementById("post-meta").value.trim(),
        status: document.getElementById("post-status").value,
        excerpt: document.getElementById("post-excerpt").value.trim(),
        url: document.getElementById("post-url").value.trim()
      };
      if (!data.title) return;
      if (id) {
        posts.forEach(function (p) { if (String(p.id) === id) Object.assign(p, data); });
        toast("اتعدل.");
      } else {
        data.id = Date.now();
        posts.push(data);
        toast("اتضاف.");
      }
      var d = document.getElementById("dlg-post");
      if (d && d.close) d.close();
      renderAll();
    });
  }

  renderAll();
})();
