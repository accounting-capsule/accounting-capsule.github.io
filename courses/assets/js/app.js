(function () {
  "use strict";

  /* قائمة الموبايل */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* شريط الكوكيز: في مسار الصفحة، بيتقفل بضغطة ويفضل مقفول */
  var bar = document.getElementById("cookiebar");
  if (bar) {
    var KEY = "capsule-cookies-ok";
    try { if (localStorage.getItem(KEY) === "1") bar.hidden = true; } catch (e) {}
    var btn = bar.querySelector("[data-cookie-dismiss]");
    if (btn) {
      btn.addEventListener("click", function () {
        bar.hidden = true;
        try { localStorage.setItem(KEY, "1"); } catch (e) {}
      });
    }
  }

  /* سنة الفوتر */
  var y = document.querySelector("[data-year]");
  if (y) y.textContent = String(new Date().getFullYear());
})();
