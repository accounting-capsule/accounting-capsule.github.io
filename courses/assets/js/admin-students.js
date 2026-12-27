/* لوحة الأدمن — تبويب المتدربين متصل بقاعدة البيانات فعلاً (دالة admin-users على السيرفر) */
(function () {
  "use strict";
  var tbody = document.getElementById("student-tbody");
  if (!tbody || !window.Capsule) { return; }
  var Capsule = window.Capsule;
  var session = null;
  var students = [];

  var STATUS = {
    active: { label: "نشط", cls: "badge--active" },
    pending: { label: "قيد التفعيل", cls: "badge--pending" },
    suspended: { label: "موقوف", cls: "badge--expired" }
  };

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function badge(k) {
    var s = STATUS[k] || { label: k || "—", cls: "badge--muted" };
    return '<span class="badge ' + s.cls + '">' + s.label + "</span>";
  }
  function toast(msg) {
    var t = document.getElementById("toast");
    if (!t) { return; }
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.hidden = true; }, 4000);
  }
  function day(iso) {
    if (!iso) { return "—"; }
    try { return new Date(iso).toISOString().slice(0, 10); } catch (e) { return "—"; }
  }
  function label(uid) {
    var s = students.filter(function (x) { return String(x.id) === String(uid); })[0];
    return s ? (s.email || s.full_name || uid) : uid;
  }
  function log(action, uid, meta) {
    if (window.capsuleLogAdmin) { window.capsuleLogAdmin(action, label(uid), meta || {}); }
  }

  function callAdmin(body) {
    if (!session) { return Promise.reject(new Error("مفيش جلسة.")); }
    return Capsule.db.fn("admin-users", body, session.access_token);
  }

  function renderStats() {
    var el = document.getElementById("stats");
    if (!el) { return; }
    var active = students.filter(function (s) { return s.status === "active"; }).length;
    var pending = students.filter(function (s) { return s.status === "pending"; }).length;
    var suspended = students.filter(function (s) { return s.status === "suspended"; }).length;
    el.innerHTML =
      '<div class="stat-card"><b class="num">' + students.length + "</b><span>إجمالي الحسابات</span></div>" +
      '<div class="stat-card"><b class="num">' + active + "</b><span>متدرب نشط</span></div>" +
      '<div class="stat-card"><b class="num">' + pending + "</b><span>قيد التفعيل</span></div>" +
      '<div class="stat-card"><b class="num">' + suspended + "</b><span>موقوف</span></div>";
  }

  function renderStudents() {
    if (!students.length) {
      tbody.innerHTML = '<tr class="empty-row"><td colspan="5">مفيش متدربين لسه.</td></tr>';
      return;
    }
    tbody.innerHTML = students.map(function (s) {
      var isAdmin = s.role === "admin";
      return "<tr>" +
        "<td>" + esc(s.full_name || "—") + (isAdmin ? ' <span class="badge badge--muted">أدمن</span>' : "") + "</td>" +
        '<td dir="ltr" style="text-align:start">' + esc(s.email) + "</td>" +
        "<td>" + badge(s.status) + "</td>" +
        '<td class="num">' + esc(day(s.created_at)) + "</td>" +
        '<td class="actions">' +
          (isAdmin ? "" : (s.status !== "active" ? '<button class="row-btn" data-live-activate="' + esc(s.id) + '">تفعيل</button>' : "")) +
          (isAdmin ? "" : (s.status !== "suspended" ? '<button class="row-btn danger" data-live-suspend="' + esc(s.id) + '">إيقاف</button>' : "")) +
          (isAdmin ? "" : '<button class="row-btn" data-live-pass="' + esc(s.id) + '">كلمة السر</button>') +
        "</td></tr>";
    }).join("");
  }

  function loadStudents() {
    tbody.innerHTML = '<tr class="empty-row"><td colspan="5">بيتم التحميل…</td></tr>';
    return callAdmin({ action: "list" }).then(function (res) {
      if (!res || !res.ok) { throw new Error((res && res.error) || "مش قادر أجيب المتدربين."); }
      students = (res.students || []).sort(function (a, b) {
        if (a.role !== b.role) { return a.role === "admin" ? -1 : 1; }
        return String(b.created_at).localeCompare(String(a.created_at));
      });
      renderStats();
      renderStudents();
    }).catch(function (err) {
      tbody.innerHTML = '<tr class="empty-row"><td colspan="5">' + esc(err.message || "حصلت مشكلة في التحميل.") + "</td></tr>";
    });
  }

  function guard() {
    return Capsule.auth.session().then(function (s) {
      if (!s || !s.user) { location.replace("admin-login.html"); return null; }
      session = s;
      return Capsule.db.profile(s).then(function (p) {
        if (!p || p.role !== "admin" || p.status !== "active") { location.replace("admin-login.html"); return null; }
        return loadStudents();
      });
    }).catch(function () { location.replace("admin-login.html"); });
  }

  /* أزرار الجدول: بنمسك الضغط قبل ما يوصل لوضع العرض */
  document.addEventListener("click", function (e) {
    var el = e.target.closest ? e.target.closest("[data-live-activate],[data-live-suspend],[data-live-pass]") : null;
    if (!el) { return; }
    e.preventDefault();
    e.stopPropagation();

    if (el.hasAttribute("data-live-activate")) {
      el.disabled = true;
      callAdmin({ action: "set-status", user_id: el.getAttribute("data-live-activate"), status: "active" })
        .then(function (r) {
          if (!r || !r.ok) { throw new Error((r && r.error) || "مش قادر أفعّل."); }
          toast("اتفعّل الحساب.");
          log("activate", el.getAttribute("data-live-activate"));
          return loadStudents();
        }).catch(function (err) { el.disabled = false; toast(err.message || "حصلت مشكلة."); });
    }

    if (el.hasAttribute("data-live-suspend")) {
      el.disabled = true;
      callAdmin({ action: "set-status", user_id: el.getAttribute("data-live-suspend"), status: "suspended" })
        .then(function (r) {
          if (!r || !r.ok) { throw new Error((r && r.error) || "مش قادر أوقف."); }
          toast("اتوقف الحساب.");
          log("suspend", el.getAttribute("data-live-suspend"));
          return loadStudents();
        }).catch(function (err) { el.disabled = false; toast(err.message || "حصلت مشكلة."); });
    }

    if (el.hasAttribute("data-live-pass")) {
      document.getElementById("pass-student").value = el.getAttribute("data-live-pass");
      document.getElementById("pass-value").value = "";
      var d = document.getElementById("dlg-pass");
      if (d && d.showModal) { d.showModal(); }
    }
  }, true);

  /* نموذج كلمة السر */
  var passForm = document.getElementById("pass-form");
  if (passForm) {
    passForm.addEventListener("submit", function (e) {
      e.preventDefault();
      e.stopImmediatePropagation();
      var uid = document.getElementById("pass-student").value;
      var pass = document.getElementById("pass-value").value;
      if (!uid) { return; }
      if (!pass || pass.length < 8) { toast("كلمة السر لازم 8 حروف على الأقل."); return; }
      var btn = passForm.querySelector('button[type="submit"]');
      if (btn) { btn.disabled = true; }
      callAdmin({ action: "set-password", user_id: uid, password: pass })
        .then(function (r) {
          if (!r || !r.ok) { throw new Error((r && r.error) || "مش قادر أغيّر كلمة السر."); }
          document.getElementById("pass-value").value = "";
          var d = document.getElementById("dlg-pass");
          if (d && d.close) { d.close(); }
          toast("اتغيرت كلمة السر. ابعتها للمتدرب.");
          log("set_password", uid);
        }).catch(function (err) { toast(err.message || "حصلت مشكلة."); })
        .then(function () { if (btn) { btn.disabled = false; } });
    }, true);
  }

  /* نموذج الحساب الجديد */
  var accountForm = document.getElementById("account-form");
  if (accountForm) {
    accountForm.addEventListener("submit", function (e) {
      e.preventDefault();
      e.stopImmediatePropagation();
      var name = document.getElementById("acc-name").value.trim();
      var email = document.getElementById("acc-email").value.trim();
      var pass = document.getElementById("acc-pass").value;
      if (!name || !email) { toast("الاسم والإيميل مطلوبين."); return; }
      if (!pass || pass.length < 8) { toast("حط باسورد مؤقت 8 حروف على الأقل."); return; }
      var btn = accountForm.querySelector('button[type="submit"]');
      if (btn) { btn.disabled = true; }
      callAdmin({ action: "create", email: email, password: pass, full_name: name })
        .then(function (r) {
          if (!r || !r.ok) { throw new Error((r && r.error) || "مش قادر أعمل الحساب."); }
          accountForm.reset();
          var d = document.getElementById("dlg-account");
          if (d && d.close) { d.close(); }
          toast("اتعمل الحساب. ابعتهوله مع الباسورد المؤقت.");
          if (window.capsuleLogAdmin) { window.capsuleLogAdmin("create_user", email, {}); }
          return loadStudents();
        }).catch(function (err) { toast(err.message || "حصلت مشكلة."); })
        .then(function () { if (btn) { btn.disabled = false; } });
    }, true);
  }

  guard();
})();
