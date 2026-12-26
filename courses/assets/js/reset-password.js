/* صفحة كلمة سر جديدة — بتقرا جلسة الاسترجاع من الرابط وتحفظ الباسورد الجديد */
(function () {
  "use strict";
  var form = document.getElementById("reset-form");
  if (!form || !window.Capsule) { return; }
  var Capsule = window.Capsule;
  var errBox = document.getElementById("form-error");
  var okBox = document.getElementById("form-done");
  var btn = form.querySelector('button[type="submit"]');

  function showError(msg) {
    if (!errBox) { return; }
    errBox.textContent = msg;
    errBox.hidden = false;
  }
  function clearError() {
    if (errBox) { errBox.hidden = true; }
  }

  function hashParams() {
    var out = {};
    var h = (location.hash || "").replace(/^#/, "");
    if (!h) { return out; }
    h.split("&").forEach(function (pair) {
      var i = pair.indexOf("=");
      if (i < 0) { return; }
      out[decodeURIComponent(pair.slice(0, i))] = decodeURIComponent(pair.slice(i + 1));
    });
    return out;
  }

  var params = hashParams();
  var token = params.access_token || "";
  var type = params.type || "";

  if (params.error || params.error_description) {
    showError("الرابط مش صالح أو انتهت صلاحيته. اطلب لينك جديد من صفحة نسيت كلمة السر.");
    if (btn) { btn.disabled = true; }
    return;
  }
  if (!token) {
    showError("الرابط ناقص أو انتهت صلاحيته. اطلب لينك جديد من صفحة نسيت كلمة السر.");
    if (btn) { btn.disabled = true; }
    return;
  }
  if (type && type !== "recovery") {
    showError("الرابط ده مش لينك استرجاع كلمة سر.");
    if (btn) { btn.disabled = true; }
    return;
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    clearError();
    var pass = form.password.value;
    var confirm = form.confirm.value;
    if (!pass || pass.length < 8) { showError("كلمة السر لازم 8 حروف على الأقل."); return; }
    if (pass !== confirm) { showError("الكلمتين مش زي بعض."); return; }
    if (btn) { btn.disabled = true; }
    Capsule.call("/auth/v1/user", { method: "PUT", body: { password: pass }, token: token })
      .then(function () {
        if (okBox) { okBox.hidden = false; }
        try { history.replaceState(null, "", location.pathname); } catch (err) {}
        setTimeout(function () { location.href = "login.html"; }, 1800);
      })
      .catch(function (ex) {
        if (btn) { btn.disabled = false; }
        showError((ex && ex.message) || "مش قادر أحفظ كلمة السر. جرّب تطلب لينك جديد.");
      });
  });
})();
