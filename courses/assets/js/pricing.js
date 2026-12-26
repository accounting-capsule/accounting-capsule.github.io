/* السعر وحالة «مجاني» — بتُقرا من قاعدة البيانات، مش من الكود */
(function () {
  "use strict";
  var URL = "https://rpzyomkyobfwoshwyaym.supabase.co";
  var KEY = "sb_publishable_LTFHBSAWiF4iEkp_gOwSTQ_2776xlNK";

  function get(path) {
    return fetch(URL + "/rest/v1/" + path, {
      headers: { apikey: KEY, Authorization: "Bearer " + KEY }
    }).then(function (r) {
      if (!r.ok) { throw new Error("read failed"); }
      return r.json();
    });
  }

  function money(n) {
    var v = Math.round(Number(n) || 0);
    return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  function label(course) {
    if (!course) { return null; }
    if (course.is_free) { return "مجاني"; }
    var p = Number(course.price_egp) || 0;
    if (p > 0) { return "السعر: " + money(p) + " جنيه"; }
    return null;
  }

  function paintCourse(course) {
    var text = label(course);
    if (!text) { return; }
    var note = document.getElementById("course-price-note");
    if (note) { note.textContent = text; }
    var lockNote = document.getElementById("lock-price-note");
    if (lockNote) { lockNote.textContent = text; }
    if (course.is_free) {
      var cta = document.querySelector(".lock-cta .btn-primary");
      if (cta && cta.getAttribute("href") === "register.html") {
        cta.textContent = "اعمل حساب وابدأ";
      }
    }
  }

  function paintLessons(lessons) {
    (lessons || []).forEach(function (l) {
      var badge = document.querySelector('[data-free-badge="' + l.position + '"]');
      if (badge && l.is_free) { badge.hidden = false; }
    });
  }

  var hasCourse = document.getElementById("course-price-note") || document.getElementById("lock-price-note");
  var hasBadges = document.querySelector("[data-free-badge]");
  if (!hasCourse && !hasBadges) { return; }

  var jobs = [];
  if (hasCourse) {
    jobs.push(get("courses?select=slug,title,price_egp,is_free&is_published=eq.true&limit=1")
      .then(function (rows) { paintCourse(rows && rows[0]); }));
  }
  if (hasBadges) {
    jobs.push(get("lessons?select=position,is_free&is_published=eq.true&limit=50")
      .then(paintLessons));
  }
  Promise.all(jobs).catch(function () { /* لو القراءة فشلت، نسيب النص الافتراضي زي ما هو */ });
})();
