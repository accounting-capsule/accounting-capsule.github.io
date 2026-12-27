/* تتبع الدرس — بيسجل فتح الدرس وإتمامه في قاعدة البيانات، ويعرض شريط التقدم */
(function () {
  "use strict";
  var el = document.querySelector("[data-lesson-track]");
  if (!el || !window.Capsule) { return; }
  var Capsule = window.Capsule;
  var pos = Number(el.getAttribute("data-lesson-track")) || 0;
  if (!pos) { return; }

  var session = null;
  var box = null;

  function rpc(kind) {
    if (!session) { return Promise.resolve(null); }
    return Capsule.call("/rest/v1/rpc/track_lesson", {
      method: "POST",
      token: session.access_token,
      body: { p_position: pos, p_kind: kind }
    }).catch(function () { return null; });
  }

  function paint(res) {
    if (!res || !res.ok) { return; }
    var done = Number(res.done) || 0;
    var total = Number(res.total) || 0;
    if (!total) { return; }
    if (!box) {
      var head = document.querySelector(".lesson-aside .card-head");
      if (!head) { return; }
      box = document.createElement("div");
      box.className = "track-box";
      box.style.cssText = "margin:12px 0 4px";
      head.parentNode.insertBefore(box, head.nextSibling);
    }
    var pct = Math.round((done / total) * 100);
    box.innerHTML =
      '<div class="progress-row"><span>تقدمك: <b class="num">' + done + " من " + total + "</b></span>" +
      '<span class="num">' + pct + "%</span></div>" +
      '<div class="progress"><span style="width:' + pct + '%"></span></div>' +
      (res.completed_at ? '<p class="hint" style="margin-top:8px">الدرس ده متسجل إنك خلصته ✓</p>' : "");
  }

  function msg(text) {
    var el = document.getElementById("lesson-track-msg");
    if (!el) {
      el = document.createElement("p");
      el.id = "lesson-track-msg";
      el.className = "hint";
      el.style.cssText = "margin-top:12px;color:#f87171";
      var actions = document.querySelector(".lesson-actions");
      if (actions && actions.parentNode) { actions.parentNode.insertBefore(el, actions.nextSibling); }
    }
    el.textContent = text;
  }

  function complete(btn) {
    if (!session) { location.href = "login.html"; return; }
    if (btn) { btn.disabled = true; }
    rpc("complete").then(function (res) {
      if (res && res.ok) {
        paint(res);
        if (btn) { btn.textContent = "اتسجل إنك خلصت ✓"; }
        setTimeout(function () { location.href = "dashboard.html"; }, 600);
        return;
      }
      /* ما نروحش للوحة قبل ما نتأكد إن الإتمام اتسجل */
      if (btn) { btn.disabled = false; btn.textContent = "خلصت الدرس"; }
      msg("مش قادرين نسجل إنك خلصت — جرّب تاني.");
    });
  }

  Capsule.auth.session().then(function (s) {
    if (!s || !s.user) { return; }
    session = s;
    return rpc("open").then(paint);
  }).catch(function () {});

  /* زرار «خلصت الدرس» */
  var actions = document.querySelector(".lesson-actions");
  if (actions) {
    var done = actions.querySelector('a[href="dashboard.html"]');
    if (done) {
      done.setAttribute("data-lesson-done", "1");
      done.addEventListener("click", function (e) {
        e.preventDefault();
        complete(done);
      });
    }
  }
})();
