/* صفحة المقال: بتقرا النص الحقيقي من assets/data/articles.json */
(function () {
  "use strict";
  var root = document.getElementById("art-body");
  if (!root) { return; }
  var slug = new URLSearchParams(location.search).get("slug") || "";
  fetch("assets/data/articles.json").then(function (r) { return r.json(); }).then(function (list) {
    var art = null;
    for (var i = 0; i < list.length; i++) { if (list[i].slug === slug) { art = list[i]; break; } }
    if (!art) { art = list[0]; }
    if (!art) { root.innerHTML = '<p class="muted">المقال مش موجود.</p>'; return; }
    document.title = art.title + " — كبسولة المحاسب";
    document.getElementById("art-title").textContent = art.title;
    var chip = document.getElementById("art-cat");
    chip.textContent = art.cat_label; chip.href = "articles.html?cat=" + art.cat;
    document.getElementById("art-cat-crumb").textContent = art.cat_label;
    var meta = "عمر البدري";
    if (art.date) { meta += " · " + art.date; }
    if (art.minutes) { meta += " · قراءة " + art.minutes + " دقايق"; }
    document.getElementById("art-meta").textContent = meta;
    root.innerHTML = art.body;
    var rel = document.getElementById("art-related");
    if (rel) {
      var n = 0;
      for (var k = 0; k < list.length && n < 3; k++) {
        if (list[k].slug === art.slug) { continue; }
        n++;
        var a = document.createElement("article");
        a.className = "card post-card";
        a.innerHTML = '<div class="post-thumb cat-' + list[k].cat + '"><span class="post-cat">' + list[k].cat_label + '</span></div>' +
          '<div class="post-body"><h3><a href="article.html?slug=' + list[k].slug + '">' + list[k].title + '</a></h3>' +
          '<div class="post-meta"><span>قراءة ' + (list[k].minutes || "—") + ' دقايق</span><span>' + (list[k].date || "") + '</span></div></div>';
        rel.appendChild(a);
      }
    }
  }).catch(function () { root.innerHTML = '<p class="muted">تعذّر تحميل المقال. جرّب تحديث الصفحة.</p>'; });
})();
