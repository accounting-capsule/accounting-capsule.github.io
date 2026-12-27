/* لوحة الأدمن — السعر وحالة «مجاني» للكورس والدروس */
(function () {
  "use strict";
  var tbody = document.getElementById("pricing-tbody");
  if (!tbody || !window.Capsule) { return; }
  var Capsule = window.Capsule;
  var URL = Capsule.config.url;
  var KEY = Capsule.config.key;
  var session = null;
  var course = null;

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function toast(msg) {
    var t = document.getElementById("toast");
    if (!t) { return; }
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.hidden = true; }, 4000);
  }
  function done(msg) {
    var el = document.getElementById("price-done");
    var err = document.getElementById("price-error");
    if (err) { err.hidden = true; }
    if (el) { el.textContent = msg || el.textContent; el.hidden = false; }
  }
  function fail(msg) {
    var err = document.getElementById("price-error");
    var el = document.getElementById("price-done");
    if (el) { el.hidden = true; }
    if (err) { err.textContent = msg; err.hidden = false; }
  }

  function rest(path, opts) {
    opts = opts || {};
    var headers = {
      apikey: KEY,
      Authorization: "Bearer " + session.access_token,
      "Content-Type": "application/json"
    };
    if (opts.prefer) { headers.Prefer = opts.prefer; }
    return fetch(URL + "/rest/v1/" + path, {
      method: opts.method || "GET",
      headers: headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined
    }).then(function (r) {
      if (!r.ok) { return r.text().then(function (t) { throw new Error(t || "request failed"); }); }
      return r.status === 204 ? null : r.json().catch(function () { return null; });
    });
  }

  function renderLessons(lessons) {
    if (!lessons.length) {
      tbody.innerHTML = '<tr class="empty-row"><td colspan="4">مفيش دروس في القاعدة.</td></tr>';
      return;
    }
    tbody.innerHTML = lessons.map(function (l) {
      return "<tr>" +
        '<td class="num">' + l.position + "</td>" +
        "<td>" + esc(l.title) + "</td>" +
        "<td>" + (l.is_free ? '<span class="badge badge--active">مجاني</span>' : '<span class="badge badge--muted">مدفوع</span>') + "</td>" +
        '<td class="actions"><button class="row-btn" data-toggle-free="' + l.id + '" data-next="' + (l.is_free ? "false" : "true") + '">' +
        (l.is_free ? "خليه مدفوع" : "خليه مجاني") + "</button></td>" +
        "</tr>";
    }).join("");
  }

  function loadAll() {
    return Promise.all([
      rest("courses?select=id,title,price_egp,is_free&limit=1"),
      rest("lessons?select=id,position,title,is_free&is_published=eq.true&order=position.asc&limit=50")
    ]).then(function (res) {
      course = (res[0] || [])[0] || null;
      if (course) {
        var price = document.getElementById("course-price");
        var free = document.getElementById("course-free");
        if (price) { price.value = Number(course.price_egp) || ""; }
        if (free) { free.checked = !!course.is_free; }
      }
      renderLessons(res[1] || []);
    }).catch(function (e) {
      tbody.innerHTML = '<tr class="empty-row"><td colspan="4">' + esc(e.message) + "</td></tr>";
    });
  }

  function saveCourse() {
    if (!course) { fail("مفيش كورس في القاعدة."); return; }
    var freeEl = document.getElementById("course-free");
    var priceEl = document.getElementById("course-price");
    var isFree = !!(freeEl && freeEl.checked);
    var price = Number(priceEl && priceEl.value ? priceEl.value : 0) || 0;
    if (!isFree && price <= 0) {
      fail("حط سعر أكبر من صفر، أو فعّل «الكورس مجاني».");
      return;
    }
    var btn = document.getElementById("save-course-price");
    if (btn) { btn.disabled = true; }
    rest("courses?id=eq." + course.id, {
      method: "PATCH",
      prefer: "return=representation",
      body: { price_egp: isFree ? 0 : Math.round(price), is_free: isFree }
    }).then(function (rows) {
      course = (rows && rows[0]) || course;
      done(isFree ? "اتحفظ: الكورس بقى مجاني." : "اتحفظ: السعر " + Math.round(price) + " جنيه.");
      if (window.capsuleLogAdmin) { window.capsuleLogAdmin("save_price", course && course.title, { price_egp: isFree ? 0 : Math.round(price), is_free: isFree }); }
      toast("اتحفظ السعر.");
    }).catch(function (e) { fail(e.message || "مش قادر أحفظ."); })
      .then(function () { if (btn) { btn.disabled = false; } });
  }

  document.addEventListener("click", function (e) {
    var el = e.target.closest ? e.target.closest("#save-course-price,[data-toggle-free]") : null;
    if (!el) { return; }
    e.preventDefault();
    if (el.id === "save-course-price") { saveCourse(); return; }
    var id = el.getAttribute("data-toggle-free");
    var next = el.getAttribute("data-next") === "true";
    el.disabled = true;
    rest("lessons?id=eq." + id, { method: "PATCH", body: { is_free: next } })
      .then(function () {
        toast(next ? "الدرس بقى مجاني." : "الدرس بقى مدفوع.");
        if (window.capsuleLogAdmin) { window.capsuleLogAdmin("toggle_free", "lesson " + id, { is_free: next }); }
        return loadAll();
      })
      .catch(function (err) { el.disabled = false; toast(err.message || "مش قادر أغيّر الدرس."); });
  }, true);

  function guard() {
    return Capsule.auth.session().then(function (s) {
      if (!s || !s.user) { location.replace("admin-login.html"); return null; }
      session = s;
      return Capsule.db.profile(s).then(function (p) {
        if (!p || p.role !== "admin" || p.status !== "active") { location.replace("admin-login.html"); return null; }
        return loadAll();
      });
    }).catch(function () { location.replace("admin-login.html"); });
  }

  guard();
})();
