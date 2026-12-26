/* مشغّل صوت الدرس — بيجيب رابط موقّع من دالة signed-file بعد التأكد من الحساب */
(function () {
  "use strict";
  var box = document.querySelector("[data-lesson-audio]");
  if (!box || !window.Capsule) { return; }
  var Capsule = window.Capsule;
  var lessonNo = box.getAttribute("data-lesson-audio");

  function message(text, linkHref, linkText) {
    box.innerHTML = "";
    var p = document.createElement("p");
    p.className = "hint";
    p.style.marginTop = "12px";
    p.textContent = text;
    box.appendChild(p);
    if (linkHref && linkText) {
      var a = document.createElement("a");
      a.className = "btn btn-ghost btn-sm";
      a.href = linkHref;
      a.textContent = linkText;
      a.style.marginTop = "12px";
      box.appendChild(a);
    }
  }

  function showError(res) {
    var err = (res && res.error) || "";
    if (err === "account_not_active") {
      message("الصوت بيتفتح للحسابات المفعّلة بس. حسابك لسه مش مفعّل.", "dashboard.html", "شوف حالة حسابك");
    } else if (err === "not_enrolled") {
      message("الدرس ده للمشتركين. لو اشتراكك اتفعّل، حدّث الصفحة.", "dashboard.html", "شوف حالة حسابك");
    } else if (err === "not_found" || err === "Object not found") {
      message("تسجيل الدرس لسه مش مرفوع.", null, null);
    } else if (err === "missing_token" || err === "invalid_token") {
      message("سجّل دخول الأول عشان تسمع الدرس.", "login.html", "تسجيل الدخول");
    } else {
      message("مش قادر أشغّل الصوت دلوقتي. جرّب تحديث الصفحة.", null, null);
    }
  }

  Capsule.auth.session().then(function (s) {
    if (!s || !s.user) {
      message("سجّل دخول الأول عشان تسمع الدرس.", "login.html", "تسجيل الدخول");
      return null;
    }
    return Capsule.db.fn("signed-file", { kind: "audio", lesson_no: Number(lessonNo) }, s.access_token)
      .then(function (res) {
        if (!res || !res.ok || !res.url) { showError(res); return; }
        box.innerHTML = "";
        var audio = document.createElement("audio");
        audio.controls = true;
        audio.preload = "none";
        audio.src = res.url;
        audio.style.width = "100%";
        box.appendChild(audio);
      });
  }).catch(function () {
    message("حصلت مشكلة في تحميل الصوت. جرّب تحديث الصفحة.", null, null);
  });
})();
