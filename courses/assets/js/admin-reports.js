/* لوحة التقارير — كل الأرقام بتُقرا من قاعدة البيانات (Supabase) مش من المتصفح */
(function () {
  "use strict";
  var root = document.getElementById("reports-root");
  if (!root || !window.Capsule) { return; }

  var Capsule = window.Capsule;
  var URL = Capsule.config.url;
  var KEY = Capsule.config.key;
  var session = null;
  var data = {};
  var range = { from: null, to: null };

  var PAID = { approved: 1, paid: 1, confirmed: 1, success: 1, completed: 1 };
  var PENDING = { pending: 1, review: 1, awaiting: 1, submitted: 1 };
  var REJECTED = { rejected: 1, refused: 1, failed: 1 };
  var REFUNDED = { refunded: 1, refund: 1, reversed: 1 };

  var LESSON_TITLES = {};
  var METHOD_LABEL = { vodafone_cash: "فودافون كاش", instapay: "إنستاباي", cash: "كاش", card: "بطاقة" };
  function methodLabel(m) { return METHOD_LABEL[m] || m || "—"; }

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function num(n) {
    var v = Number(n) || 0;
    return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }
  function money(n) { return num(n) + " ج"; }
  function pct(a, b) { return b ? Math.round((a / b) * 100) : 0; }
  function day(iso) {
    if (!iso) { return "—"; }
    var d = new Date(iso);
    if (isNaN(d.getTime())) { return "—"; }
    return d.toISOString().slice(0, 10);
  }
  function stamp(iso) {
    if (!iso) { return "—"; }
    var d = new Date(iso);
    if (isNaN(d.getTime())) { return "—"; }
    return d.toISOString().slice(0, 16).replace("T", " ");
  }
  function daysSince(iso) {
    if (!iso) { return null; }
    var d = new Date(iso);
    if (isNaN(d.getTime())) { return null; }
    return Math.floor((Date.now() - d.getTime()) / 86400000);
  }
  function inRange(iso) {
    if (!iso) { return false; }
    var t = new Date(iso).getTime();
    if (isNaN(t)) { return false; }
    if (range.from && t < range.from.getTime()) { return false; }
    if (range.to && t > range.to.getTime()) { return false; }
    return true;
  }
  function statusOf(p) {
    var s = String(p.status || "").toLowerCase();
    if (PAID[s]) { return "paid"; }
    if (PENDING[s]) { return "pending"; }
    if (REJECTED[s]) { return "rejected"; }
    if (REFUNDED[s]) { return "refunded"; }
    return s || "—";
  }
  var STATUS_LABEL = {
    paid: "محصّل", pending: "معلق", rejected: "مرفوض", refunded: "مسترد",
    active: "نشط", pending_member: "قيد التفعيل", suspended: "موقوف"
  };
  function badge(key) {
    var cls = { paid: "badge--active", active: "badge--active", pending: "badge--pending", pending_member: "badge--pending", rejected: "badge--expired", refunded: "badge--expired", suspended: "badge--expired" }[key] || "badge--muted";
    return '<span class="badge ' + cls + '">' + esc(STATUS_LABEL[key] || key) + "</span>";
  }

  /* ---------- نداءات ---------- */
  function rest(path) {
    return fetch(URL + "/rest/v1/" + path, {
      headers: {
        apikey: KEY,
        Authorization: "Bearer " + session.access_token,
        Accept: "application/json"
      }
    }).then(function (r) {
      if (!r.ok) {
        return r.text().then(function (t) { throw new Error(t || ("HTTP " + r.status)); });
      }
      return r.json();
    });
  }

  function adminUsers() {
    return Capsule.db.fn("admin-users", { action: "list" }, session.access_token)
      .then(function (res) {
        if (!res || !res.ok) { return []; }
        return res.students || [];
      })
      .catch(function () { return []; });
  }

  /* ---------- تحميل ---------- */
  function loadAll() {
    var status = document.getElementById("rep-status");
    if (status) { status.textContent = "بيتم تحميل الأرقام من قاعدة البيانات…"; }
    return Promise.all([
      rest("profiles?select=id,full_name,phone,role,status,created_at,signup_source&order=created_at.desc&limit=5000"),
      rest("enrollments?select=user_id,status,activated_at,created_at&limit=5000"),
      rest("payments?select=id,user_id,amount_egp,method,status,reference,created_at,reviewed_at&order=created_at.desc&limit=5000"),
      rest("lessons?select=id,position,title,is_free,is_published&order=position.asc&limit=200"),
      rest("lesson_progress?select=user_id,lesson_id,first_opened_at,last_opened_at,opens,completed_at&limit=20000"),
      rest("progress?select=user_id,lesson_id,completed_at&limit=20000"),
      rest("certificates?select=id,user_id,serial,issued_at&limit=5000"),
      rest("live_sessions?select=id,title,starts_at,ends_at,meet_url&order=starts_at.desc&limit=200"),
      rest("admin_activity?select=id,actor_email,action,target,meta,created_at&order=created_at.desc&limit=100"),
      adminUsers()
    ]).then(function (r) {
      data = {
        profiles: r[0] || [],
        enrollments: r[1] || [],
        payments: r[2] || [],
        lessons: r[3] || [],
        lessonProgress: r[4] || [],
        progress: r[5] || [],
        certificates: r[6] || [],
        live: r[7] || [],
        activity: r[8] || [],
        users: r[9] || []
      };
      data.lessons.forEach(function (l) { LESSON_TITLES[l.id] = l; });
      render();
      if (status) {
        status.textContent = "آخر تحديث: " + stamp(new Date().toISOString()) + " · " +
          data.profiles.length + " حساب · " + data.payments.length + " دفعة · " + data.lessonProgress.length + " سجل تقدم";
      }
    }).catch(function (err) {
      if (status) { status.textContent = "مش قادر أجيب الأرقام: " + (err.message || err); }
    });
  }

  /* ---------- حسابات ---------- */
  function studentsOnly() {
    return data.profiles.filter(function (p) { return p.role !== "admin"; });
  }
  function emailMap() {
    var m = {};
    (data.users || []).forEach(function (u) { if (u && u.id) { m[u.id] = u.email || ""; } });
    return m;
  }
  function enrollByUser() {
    var m = {};
    (data.enrollments || []).forEach(function (e) {
      m[e.user_id] = m[e.user_id] || e;
      if (e.status === "active") { m[e.user_id] = e; }
    });
    return m;
  }
  function progressByUser() {
    var m = {};
    (data.lessonProgress || []).forEach(function (p) {
      var u = m[p.user_id] || (m[p.user_id] = { opened: {}, done: {}, last: null, opens: 0 });
      u.opened[p.lesson_id] = p;
      if (p.completed_at) { u.done[p.lesson_id] = p.completed_at; }
      u.opens += Number(p.opens) || 0;
      if (!u.last || new Date(p.last_opened_at) > new Date(u.last)) { u.last = p.last_opened_at; }
    });
    return m;
  }
  function totalLessons() {
    var pub = (data.lessons || []).filter(function (l) { return l.is_published; });
    return pub.length || 12;
  }

  /* ---------- رسم ---------- */
  function render() {
    renderKpis();
    renderFunnel();
    renderDaily();
    renderPayments();
    renderProgress();
    renderStuck();
    renderActivity();
  }

  function renderKpis() {
    var el = document.getElementById("rep-kpis");
    if (!el) { return; }
    var pays = data.payments || [];
    var inPeriod = pays.filter(function (p) { return inRange(p.created_at); });
    var revenue = inPeriod.filter(function (p) { return statusOf(p) === "paid"; })
      .reduce(function (a, p) { return a + (Number(p.amount_egp) || 0); }, 0);
    var pending = pays.filter(function (p) { return statusOf(p) === "pending"; });
    var oldest = pending.reduce(function (a, p) {
      return (!a || new Date(p.created_at) < new Date(a.created_at)) ? p : a;
    }, null);
    var oldAge = oldest ? daysSince(oldest.created_at) : null;
    var activeSubs = (data.enrollments || []).filter(function (e) { return e.status === "active"; }).length;
    var newSignups = studentsOnly().filter(function (p) { return inRange(p.created_at); }).length;
    var activatedInPeriod = (data.enrollments || []).filter(function (e) { return e.status === "active" && inRange(e.activated_at); }).length;
    var prog = progressByUser();
    var total = totalLessons();
    var withProg = Object.keys(prog).filter(function (id) { return Object.keys(prog[id].done).length > 0; });
    var avg = withProg.length
      ? withProg.reduce(function (a, id) { return a + Object.keys(prog[id].done).length; }, 0) / withProg.length
      : 0;
    var certs = (data.certificates || []).length;

    el.innerHTML =
      '<div class="stat-card"><b class="num">' + money(revenue) + "</b><span>إيراد محصّل في الفترة</span></div>" +
      '<div class="stat-card"><b class="num">' + num(pending.length) + "</b><span>دفعة معلقة" +
        (oldAge != null ? ' · أقدمها ' + oldAge + " يوم" : "") + "</span></div>" +
      '<div class="stat-card"><b class="num">' + num(activeSubs) + "</b><span>اشتراك نشط</span></div>" +
      '<div class="stat-card"><b class="num">' + num(newSignups) + "</b><span>تسجيل جديد في الفترة</span></div>" +
      '<div class="stat-card"><b class="num">' + num(activatedInPeriod) + "</b><span>تفعيل في الفترة</span></div>" +
      '<div class="stat-card"><b class="num">' + num(avg.toFixed(1)) + "/" + num(total) + "</b><span>متوسط إتمام الدروس</span></div>" +
      '<div class="stat-card"><b class="num">' + num(certs) + "</b><span>شهادة صادرة</span></div>";
  }

  function renderFunnel() {
    var el = document.getElementById("rep-funnel");
    if (!el) { return; }
    var prog = progressByUser();
    var students = studentsOnly();
    var registered = students.length;
    var activated = students.filter(function (s) {
      var e = (data.enrollments || []).filter(function (x) { return x.user_id === s.id; })[0];
      return e && e.status === "active";
    }).length;
    var l1 = (data.lessons || []).filter(function (l) { return l.position === 1; })[0];
    var lLast = (data.lessons || []).slice().sort(function (a, b) { return b.position - a.position; })[0];
    var opened1 = 0, doneLast = 0;
    Object.keys(prog).forEach(function (id) {
      if (l1 && prog[id].opened[l1.id]) { opened1++; }
      if (lLast && prog[id].done[lLast.id]) { doneLast++; }
    });
    var steps = [
      { label: "سجّلوا حساب", value: registered },
      { label: "اتفعّل اشتراكهم", value: activated },
      { label: "فتحوا الدرس الأول", value: opened1 },
      { label: "خلّصوا آخر درس", value: doneLast }
    ];
    var top = Math.max(registered, 1);
    el.innerHTML = steps.map(function (s, i) {
      var w = Math.round((s.value / top) * 100);
      var prev = i ? steps[i - 1].value : s.value;
      var drop = prev ? Math.round((s.value / prev) * 100) : 0;
      return '<div class="funnel-row">' +
        '<div class="funnel-label">' + esc(s.label) + "</div>" +
        '<div class="funnel-bar"><span style="width:' + Math.max(w, s.value ? 3 : 0) + '%"></span></div>' +
        '<div class="funnel-num num">' + num(s.value) + (i ? ' <small>(' + drop + "%)</small>" : "") + "</div>" +
        "</div>";
    }).join("") +
      '<p class="hint" style="margin-top:12px">الزوار مش متسجلين في القاعدة (مفيش تتبع زيارات)، فالقمع بيبدأ من التسجيل.</p>';
  }

  function renderDaily() {
    var el = document.getElementById("rep-daily");
    if (!el) { return; }
    var days = {};
    function bucket(iso) {
      var d = day(iso);
      if (d === "—") { return null; }
      if (!days[d]) { days[d] = { signups: 0, activations: 0, payments: 0, revenue: 0 }; }
      return days[d];
    }
    studentsOnly().forEach(function (p) { var b = bucket(p.created_at); if (b) { b.signups++; } });
    (data.enrollments || []).forEach(function (e) {
      if (e.status !== "active") { return; }
      var b = bucket(e.activated_at); if (b) { b.activations++; }
    });
    (data.payments || []).forEach(function (p) {
      var b = bucket(p.created_at); if (!b) { return; }
      b.payments++;
      if (statusOf(p) === "paid") { b.revenue += Number(p.amount_egp) || 0; }
    });
    var keys = Object.keys(days).sort().reverse().slice(0, 31);
    if (!keys.length) {
      el.innerHTML = '<tr class="empty-row"><td colspan="5">مفيش حركة في الفترة دي.</td></tr>';
      return;
    }
    el.innerHTML = keys.map(function (d) {
      var b = days[d];
      return "<tr><td class=\"num\" dir=\"ltr\">" + d + "</td><td class=\"num\">" + num(b.signups) +
        "</td><td class=\"num\">" + num(b.activations) + "</td><td class=\"num\">" + num(b.payments) +
        "</td><td class=\"num\">" + money(b.revenue) + "</td></tr>";
    }).join("");
  }

  function renderPayments() {
    var el = document.getElementById("rep-payments");
    if (!el) { return; }
    var emails = emailMap();
    var names = {};
    data.profiles.forEach(function (p) { names[p.id] = p.full_name || ""; });
    var rows = (data.payments || []).filter(function (p) { return inRange(p.created_at); });
    if (!rows.length) {
      el.innerHTML = '<tr class="empty-row"><td colspan="7">مفيش دفعات مسجلة في الفترة دي. الدفع الأونلاين لسه مش متاح، والتفعيل بيتم يدوي.</td></tr>';
      return;
    }
    el.innerHTML = rows.map(function (p) {
      var st = statusOf(p);
      return "<tr>" +
        '<td class="num" dir="ltr">' + stamp(p.created_at) + "</td>" +
        "<td>" + esc(names[p.user_id] || "—") + "</td>" +
        '<td dir="ltr" style="text-align:start">' + esc(emails[p.user_id] || "—") + "</td>" +
        '<td class="num">' + money(p.amount_egp) + "</td>" +
        "<td>" + esc(methodLabel(p.method)) + "</td>" +
        "<td>" + badge(st) + "</td>" +
        '<td dir="ltr" style="text-align:start">' + esc(p.reference || "—") + "</td>" +
        "</tr>";
    }).join("");
  }

  function renderProgress() {
    var el = document.getElementById("rep-students");
    if (!el) { return; }
    var emails = emailMap();
    var prog = progressByUser();
    var enr = enrollByUser();
    var total = totalLessons();
    var rows = studentsOnly();
    if (!rows.length) {
      el.innerHTML = '<tr class="empty-row"><td colspan="6">مفيش متدربين مسجلين لسه.</td></tr>';
      return;
    }
    el.innerHTML = rows.map(function (s) {
      var p = prog[s.id];
      var done = p ? Object.keys(p.done).length : 0;
      var e = enr[s.id];
      var st = e ? (e.status === "active" ? "active" : "pending_member") : "pending_member";
      var last = p && p.last ? stamp(p.last) : "—";
      var idle = p && p.last ? daysSince(p.last) : null;
      return "<tr>" +
        "<td>" + esc(s.full_name || "—") + "</td>" +
        '<td dir="ltr" style="text-align:start">' + esc(emails[s.id] || "—") + "</td>" +
        "<td>" + badge(st) + "</td>" +
        '<td class="num">' + num(done) + "/" + num(total) + "</td>" +
        '<td><div class="progress" style="min-width:90px"><span style="width:' + pct(done, total) + '%"></span></div></td>' +
        '<td class="num" dir="ltr">' + last + (idle != null && idle >= 7 ? ' <span class="badge badge--expired">واقف ' + idle + " يوم</span>" : "") + "</td>" +
        "</tr>";
    }).join("");
  }

  function renderStuck() {
    var el = document.getElementById("rep-stuck");
    if (!el) { return; }
    var prog = progressByUser();
    var counts = {};
    Object.keys(prog).forEach(function (id) {
      var u = prog[id];
      var lastId = null, lastT = 0;
      Object.keys(u.opened).forEach(function (lid) {
        var t = new Date(u.opened[lid].last_opened_at).getTime();
        if (t > lastT) { lastT = t; lastId = lid; }
      });
      if (!lastId || u.done[lastId]) { return; }
      var l = LESSON_TITLES[lastId];
      var key = l ? l.position : "?";
      counts[key] = (counts[key] || 0) + 1;
    });
    var keys = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; }).slice(0, 5);
    if (!keys.length) {
      el.innerHTML = '<tr class="empty-row"><td colspan="3">مفيش توقف مسجل — لسه محدش فتح درس.</td></tr>';
      return;
    }
    el.innerHTML = keys.map(function (k) {
      var l = (data.lessons || []).filter(function (x) { return String(x.position) === String(k); })[0];
      return "<tr><td class=\"num\">" + esc(k) + "</td><td>" + esc(l ? l.title : "—") +
        "</td><td class=\"num\">" + num(counts[k]) + "</td></tr>";
    }).join("");
  }

  function renderActivity() {
    var el = document.getElementById("rep-activity");
    if (!el) { return; }
    var rows = (data.activity || []).slice(0, 40);
    if (!rows.length) {
      el.innerHTML = '<tr class="empty-row"><td colspan="4">مفيش نشاط أدمن مسجل لسه. أي تفعيل أو إيقاف أو تغيير سعر بيتسجل هنا.</td></tr>';
      return;
    }
    var LABEL = {
      activate: "تفعيل حساب", suspend: "إيقاف حساب", create_user: "إنشاء حساب",
      set_password: "تغيير كلمة سر", save_price: "تغيير السعر", toggle_free: "تغيير مجاني/مدفوع",
      login: "دخول للوحة"
    };
    el.innerHTML = rows.map(function (a) {
      return "<tr>" +
        '<td class="num" dir="ltr">' + stamp(a.created_at) + "</td>" +
        "<td>" + esc(LABEL[a.action] || a.action) + "</td>" +
        "<td>" + esc(a.target || "—") + "</td>" +
        '<td dir="ltr" style="text-align:start">' + esc(a.actor_email || "—") + "</td>" +
        "</tr>";
    }).join("");
  }

  /* ---------- CSV ---------- */
  function csvCell(v) {
    /* الأرقام تفضل أرقام. أي نص بيبدأ بحاجة إكسل بيفهمها كصيغة بيتحطلها ' قبله */
    if (typeof v === "number" && isFinite(v)) { return String(v); }
    var s = String(v == null ? "" : v);
    if (/^[=+\-@\t\r]/.test(s)) { s = "'" + s; }
    if (/[",\r\n]/.test(s)) { s = '"' + s.replace(/"/g, '""') + '"'; }
    return s;
  }
  function download(name, rows) {
    var body = rows.map(function (r) { return r.map(csvCell).join(","); }).join("\r\n");
    var blob = new Blob(["\uFEFF" + body], { type: "text/csv;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name + "-" + new Date().toISOString().slice(0, 10) + ".csv";
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }

  function exportCsv(kind) {
    var emails = emailMap();
    var names = {};
    data.profiles.forEach(function (p) { names[p.id] = p.full_name || ""; });
    if (kind === "payments") {
      var rows = [["التاريخ", "الاسم", "الإيميل", "المبلغ", "الطريقة", "الحالة", "المرجع"]];
      (data.payments || []).forEach(function (p) {
        rows.push([stamp(p.created_at), names[p.user_id] || "", emails[p.user_id] || "", p.amount_egp, methodLabel(p.method), statusOf(p), p.reference || ""]);
      });
      return download("payments", rows);
    }
    if (kind === "students") {
      var prog = progressByUser(), enr = enrollByUser(), total = totalLessons();
      var rows2 = [["الاسم", "الإيميل", "الموبايل", "حالة الحساب", "الاشتراك", "مكتمل", "من", "آخر نشاط", "المصدر", "تاريخ التسجيل"]];
      studentsOnly().forEach(function (s) {
        var p = prog[s.id], e = enr[s.id];
        rows2.push([
          s.full_name || "", emails[s.id] || "", s.phone || "", s.status || "",
          e ? e.status : "لا يوجد", p ? Object.keys(p.done).length : 0, total,
          p && p.last ? stamp(p.last) : "", s.signup_source || "", day(s.created_at)
        ]);
      });
      return download("students", rows2);
    }
    if (kind === "progress") {
      var rows3 = [["الإيميل", "الاسم", "الدرس", "فتح", "آخر فتح", "إتمام"]];
      (data.lessonProgress || []).forEach(function (p) {
        var l = LESSON_TITLES[p.lesson_id];
        rows3.push([emails[p.user_id] || "", names[p.user_id] || "", l ? l.position + " - " + l.title : p.lesson_id,
          p.opens, stamp(p.last_opened_at), p.completed_at ? stamp(p.completed_at) : ""]);
      });
      return download("progress", rows3);
    }
    if (kind === "daily") {
      var days = {};
      function bucket(iso) {
        var d = day(iso);
        if (d === "—") { return null; }
        return days[d] || (days[d] = { signups: 0, activations: 0, payments: 0, revenue: 0 });
      }
      studentsOnly().forEach(function (p) { var b = bucket(p.created_at); if (b) { b.signups++; } });
      (data.enrollments || []).forEach(function (e) { if (e.status === "active") { var b = bucket(e.activated_at); if (b) { b.activations++; } } });
      (data.payments || []).forEach(function (p) { var b = bucket(p.created_at); if (!b) { return; } b.payments++; if (statusOf(p) === "paid") { b.revenue += Number(p.amount_egp) || 0; } });
      var rows4 = [["اليوم", "تسجيلات", "تفعيلات", "دفعات", "إيراد"]];
      Object.keys(days).sort().reverse().forEach(function (d) {
        var b = days[d];
        rows4.push([d, b.signups, b.activations, b.payments, b.revenue]);
      });
      return download("daily", rows4);
    }
    if (kind === "activity") {
      var rows5 = [["التاريخ", "الإجراء", "الهدف", "الأدمن"]];
      (data.activity || []).forEach(function (a) {
        rows5.push([stamp(a.created_at), a.action, a.target || "", a.actor_email || ""]);
      });
      return download("activity", rows5);
    }
  }

  /* ---------- تسجيل نشاط الأدمن ---------- */
  function logActivity(action, target, meta) {
    if (!session) { return; }
    var user = session.user || {};
    fetch(URL + "/rest/v1/admin_activity", {
      method: "POST",
      headers: {
        apikey: KEY,
        Authorization: "Bearer " + session.access_token,
        "Content-Type": "application/json",
        Prefer: "return=minimal"
      },
      body: JSON.stringify([{
        actor_id: user.id || null,
        actor_email: user.email || null,
        action: action,
        target: target || null,
        meta: meta || {}
      }])
    }).catch(function () { /* السجل مش حرج — منكسرش العملية عشانه */ });
  }
  window.capsuleLogAdmin = logActivity;

  /* ---------- التحكم ---------- */
  function applyRange() {
    var fromEl = document.getElementById("rep-from");
    var toEl = document.getElementById("rep-to");
    var from = fromEl && fromEl.value ? new Date(fromEl.value + "T00:00:00") : null;
    var to = toEl && toEl.value ? new Date(toEl.value + "T23:59:59") : null;
    range.from = from;
    range.to = to;
    render();
  }

  document.addEventListener("click", function (e) {
    var el = e.target.closest ? e.target.closest("[data-csv],[data-rep-refresh],#rep-apply") : null;
    if (!el) { return; }
    if (el.id === "rep-apply") { applyRange(); return; }
    if (el.hasAttribute("data-rep-refresh")) {
      var f = document.getElementById("rep-from");
      var t = document.getElementById("rep-to");
      var now = new Date();
      var past = new Date(now.getTime() - 29 * 86400000);
      if (f) { f.value = past.toISOString().slice(0, 10); }
      if (t) { t.value = now.toISOString().slice(0, 10); }
      applyRange();
      return;
    }
    exportCsv(el.getAttribute("data-csv"));
  });

  /* ---------- الحماية والتحميل ---------- */
  function boot() {
    var now = new Date();
    var f = document.getElementById("rep-from");
    var t = document.getElementById("rep-to");
    if (f) { f.value = new Date(now.getTime() - 29 * 86400000).toISOString().slice(0, 10); }
    if (t) { t.value = now.toISOString().slice(0, 10); }
    range.from = new Date(f.value + "T00:00:00");
    range.to = new Date(t.value + "T23:59:59");

    Capsule.auth.session().then(function (s) {
      if (!s || !s.user) { location.replace("admin-login.html"); return null; }
      session = s;
      return Capsule.db.profile(s).then(function (p) {
        if (!p || p.role !== "admin" || p.status !== "active") { location.replace("admin-login.html"); return null; }
        return loadAll();
      });
    }).catch(function () { location.replace("admin-login.html"); });
  }

  boot();
})();
