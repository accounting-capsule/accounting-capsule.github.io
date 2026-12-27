/* لوحة الطالب — بتقرا الحالة والتقدم والطلب من قاعدة البيانات. كاتب واحد للصفحة. */
(function () {
  "use strict";
  var root = document.getElementById("dash-root");
  if (!root || !window.Capsule) { return; }
  var Capsule = window.Capsule;
  var URL = Capsule.config.url;
  var KEY = Capsule.config.key;

  function get(path, token) {
    return fetch(URL + "/rest/v1/" + path, {
      headers: { apikey: KEY, Authorization: "Bearer " + token, Accept: "application/json" }
    }).then(function (r) {
      if (!r.ok) { throw new Error("http " + r.status); }
      return r.json();
    });
  }

  /* لو البيانات نفسها مش جات، بنقول للطالب كده — مش بنقول «مفيش طلب» */
  function showDataError() {
    text("dash-status-title", "مش قادرين نجيب بياناتك دلوقتي");
    text("dash-status-text", "جرّب تحدّث الصفحة. لو المشكلة فضلت، كلّم الدعم.");
    var badge = document.getElementById("dash-badge");
    if (badge) { badge.className = "badge badge--muted"; badge.textContent = "تعذر التحميل"; }
    var steps = document.getElementById("dash-steps");
    if (steps) { steps.hidden = true; }
    text("dash-order", "مش قادرين نجيب حالة طلبك دلوقتي.");
    text("dash-sub-state", "");
    text("dash-progress-label", "—");
    ["dash-done", "dash-left", "dash-total"].forEach(function (id) { text(id, "—"); });
    var bar = document.getElementById("dash-progress-bar");
    if (bar) { bar.style.width = "0%"; }
    var btn = document.getElementById("dash-next");
    if (btn) { btn.hidden = true; }
  }
  function text(id, value) {
    var el = document.getElementById(id);
    if (el) { el.textContent = value; }
  }
  function stamp(iso) {
    if (!iso) { return "—"; }
    var d = new Date(iso);
    if (isNaN(d.getTime())) { return "—"; }
    return d.toISOString().slice(0, 16).replace("T", " ");
  }
  var PAY_LABEL = { pending: "لسه بيتراجع", approved: "اتأكد", rejected: "مرفوض" };
  var METHOD_LABEL = { vodafone_cash: "فودافون كاش", instapay: "إنستاباي" };

  Capsule.auth.session().then(function (s) {
    if (!s || !s.user) { location.replace("login.html"); return null; }
    return Promise.all([
      Capsule.db.profile(s),
      get("lessons?select=id,position,title&is_published=eq.true&order=position.asc", s.access_token),
      get("lesson_progress?select=lesson_id,completed_at,last_opened_at&user_id=eq." + s.user.id, s.access_token),
      get("enrollments?select=status,activated_at&user_id=eq." + s.user.id, s.access_token),
      get("payments?select=amount_egp,method,status,created_at&user_id=eq." + s.user.id + "&order=created_at.desc&limit=1", s.access_token)
    ]).then(function (res) {
      var p = res[0] || {};
      var lessons = res[1] || [];
      var prog = res[2] || [];
      var enr = (res[3] || [])[0] || null;
      var pay = (res[4] || [])[0] || null;

      /* الاسم */
      text("dash-name", (p.full_name || "").split(" ")[0] || "بيك");

      /* حالة الحساب */
      var badge = document.getElementById("dash-badge");
      var steps = document.getElementById("dash-steps");
      var activeCard = document.getElementById("dash-active");
      var isActive = p.status === "active";
      if (isActive) {
        text("dash-status-title", "حسابك مفعّل");
        text("dash-status-text", "كل اللي نزل من دروس متاح لك. الملفات والشهادة لسه مش متاحين على المنصة.");
        if (badge) { badge.className = "badge badge--active"; badge.textContent = "مفعّل"; }
        if (steps) { steps.hidden = true; }
        if (activeCard) { activeCard.hidden = false; }
      } else if (p.status === "suspended") {
        text("dash-status-title", "حسابك موقوف");
        text("dash-status-text", "كلّم الدعم لو فيه مشكلة في حسابك.");
        if (badge) { badge.className = "badge badge--expired"; badge.textContent = "موقوف"; }
        if (steps) { steps.hidden = true; }
        if (activeCard) { activeCard.hidden = true; }
      } else {
        text("dash-status-title", "حسابك جاهز — مستني التفعيل");
        text("dash-status-text", "الدرس الأول مفتوح لك دلوقتي. التفعيل بيتم بعد مراجعة التحويل.");
        if (badge) { badge.className = "badge badge--pending"; badge.textContent = "قيد التفعيل"; }
        if (steps) { steps.hidden = false; }
        if (activeCard) { activeCard.hidden = true; }
      }

      /* الطلب الحقيقي (من جدول payments) */
      var orderEl = document.getElementById("dash-order");
      if (orderEl) {
        if (!pay) {
          orderEl.innerHTML = '<span class="badge badge--muted">مفيش طلب لسه</span> <span class="muted">أول ما تحوّل وتبعتلنا الإثبات، الطلب هيتسجل هنا بتاريخه.</span>';
        } else {
          orderEl.innerHTML =
            '<span class="badge ' + (pay.status === "approved" ? "badge--active" : pay.status === "rejected" ? "badge--expired" : "badge--pending") + '">' +
            (PAY_LABEL[pay.status] || pay.status) + "</span> " +
            '<span class="muted">طلبك بتاريخ <span class="num" dir="ltr">' + stamp(pay.created_at) + "</span> — " +
            (Number(pay.amount_egp) || 0) + " ج · " + (METHOD_LABEL[pay.method] || pay.method || "") + "</span>";
        }
      }

      /* الاشتراك (من enrollments) */
      var subEl = document.getElementById("dash-sub-state");
      if (subEl) {
        if (!enr) { subEl.textContent = "مفيش اشتراك مسجل."; }
        else if (enr.status === "active") { subEl.textContent = "اشتراكك نشط من " + stamp(enr.activated_at) + "."; }
        else { subEl.textContent = "اشتراكك " + (enr.status === "suspended" ? "موقوف" : "قيد التفعيل") + "."; }
      }

      /* التقدم */
      var total = lessons.length;
      var doneMap = {};
      prog.forEach(function (x) { if (x.completed_at) { doneMap[x.lesson_id] = 1; } });
      var done = Object.keys(doneMap).length;
      var pct = total ? Math.round((done / total) * 100) : 0;
      text("dash-progress-label", done + " من " + total);
      var bar = document.getElementById("dash-progress-bar");
      if (bar) { bar.style.width = pct + "%"; }
      text("dash-done", String(done));
      text("dash-left", String(Math.max(total - done, 0)));
      text("dash-total", String(total));

      var next = null;
      for (var i = 0; i < lessons.length; i++) {
        if (!doneMap[lessons[i].id]) { next = lessons[i]; break; }
      }
      var btn = document.getElementById("dash-next");
      if (btn) {
        if (next) {
          btn.href = "lesson-" + next.position + ".html";
          btn.textContent = done ? "كمّل من الدرس " + next.position : "ابدأ من الدرس الأول";
        } else if (total) {
          btn.href = "course.html";
          btn.textContent = "خلصت كل الدروس";
        }
      }
      var a = activeCard ? activeCard.querySelector("a.btn-primary") : null;
      if (a && next) {
        a.href = "lesson-" + next.position + ".html";
        a.textContent = "كمّل من الدرس " + next.position;
      }
    }).catch(showDataError);
  }).catch(function () { location.replace("login.html"); });
})();
