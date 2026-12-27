/* لوحة الأدمن — التبويبات والحوارات والتنبيهات (مفيش أي بيانات هنا) */
(function () {
  "use strict";

  /* تبويبات */
  var tabs = Array.prototype.slice.call(document.querySelectorAll(".tab"));
  function activate(t) {
    tabs.forEach(function (x) { x.setAttribute("aria-selected", "false"); });
    t.setAttribute("aria-selected", "true");
    Array.prototype.forEach.call(document.querySelectorAll(".panel"), function (p) { p.classList.remove("is-active"); });
    var panel = document.getElementById(t.getAttribute("aria-controls"));
    if (panel) { panel.classList.add("is-active"); }
    if (history.replaceState) {
      var id = (t.id || "").replace(/^tab-/, "");
      if (id) { history.replaceState(null, "", "#" + id); }
    }
  }
  tabs.forEach(function (t) {
    t.addEventListener("click", function () { activate(t); });
  });
  /* فتح التبويب اللي في اللينك (#reports مثلاً) */
  var want = (location.hash || "").replace("#", "");
  if (want) {
    var target = document.getElementById("tab-" + want);
    if (target) { activate(target); }
  }

  /* تنبيهات */
  window.adminToast = function (msg) {
    var t = document.getElementById("toast");
    if (!t) { return; }
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(window.adminToast._t);
    window.adminToast._t = setTimeout(function () { t.hidden = true; }, 3600);
  };

  /* حوارات */
  document.addEventListener("click", function (e) {
    var t = e.target.closest ? e.target : null;
    if (!t) { return; }
    /* فتح حوار الحساب الجديد */
    if (t.closest("[data-new-account]")) {
      var f = document.getElementById("account-form");
      if (f) { f.reset(); }
      var dlg = document.getElementById("dlg-account");
      if (dlg && dlg.showModal) { dlg.showModal(); }
      return;
    }
    var el = t.closest("[data-close]");
    if (!el) { return; }
    var d = el.closest("dialog");
    if (d && d.close) { d.close(); }
  });
})();
