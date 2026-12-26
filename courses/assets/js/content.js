/* تصنيفات المقالات والفيديوهات: ?cat=xxx على صفحات الفهرس */
(function () {
  "use strict";
  var grid = document.getElementById("post-grid");
  if (!grid) return;
  var cat = new URLSearchParams(location.search).get("cat") || "all";
  var cards = Array.prototype.slice.call(grid.querySelectorAll("[data-cat]"));
  var shown = 0;
  cards.forEach(function (c) {
    var ok = cat === "all" || c.getAttribute("data-cat") === cat;
    c.hidden = !ok;
    if (ok) shown++;
  });
  var empty = document.getElementById("post-empty");
  if (empty) empty.hidden = shown > 0 || cards.length === 0;
  Array.prototype.forEach.call(document.querySelectorAll("#cat-row .cat"), function (a) {
    var active = a.getAttribute("data-cat") === cat;
    a.classList.toggle("is-active", active);
    if (active) a.setAttribute("aria-current", "page");
  });
})();
