/* ============================================================
   كبسولة المحاسب — طبقة الاتصال بالباك اند (Supabase عبر REST)
   من غير أي مكتبة خارجية: fetch بس.
   المفتاح اللي تحت مفتاح عام (publishable) ومصمم يتحمّل في المتصفح.
   المفاتيح السرية (service_role) مكانها دوال السيرفر بس.
   ============================================================ */
(function (global) {
  'use strict';
  /* لو الملف اتحمّل مرتين (نسخة قديمة في الكاش + نسخة جديدة)، ما نعيدش التشغيل */
  if (global.Capsule && global.Capsule.auth) { return; }

  var CFG = {
    url: 'https://rpzyomkyobfwoshwyaym.supabase.co',
    key: 'sb_publishable_LTFHBSAWiF4iEkp_gOwSTQ_2776xlNK',
    sessionKey: 'capsule.session'
  };

  /* ---------- مسار المنصة ---------- */
  /* بيرجّع لينك مطلق لصفحة جوه نفس مجلد المنصة، بيشتغل تحت أي مسار (زي /courses/) */
  function page(file) {
    try { return new URL(file, location.href).href; }
    catch (e) { return file; }
  }

  /* ---------- الجلسة ---------- */
  function readSession() {
    try { return JSON.parse(localStorage.getItem(CFG.sessionKey) || 'null'); }
    catch (e) { return null; }
  }
  function saveSession(s) {
    if (s) { localStorage.setItem(CFG.sessionKey, JSON.stringify(s)); }
    else { localStorage.removeItem(CFG.sessionKey); }
  }
  function storeSession(p) {
    if (!p || !p.access_token) { return null; }
    var s = {
      access_token: p.access_token,
      refresh_token: p.refresh_token,
      expires_at: Date.now() + ((p.expires_in || 3600) * 1000),
      user: p.user
    };
    saveSession(s);
    return s;
  }

  /* ---------- رسائل الخطأ ---------- */
  var MESSAGES = {
    'Invalid login credentials': 'الإيميل أو كلمة السر غلط.',
    'Email not confirmed': 'لازم تأكد إيميلك الأول. شوف الرسالة اللي بعتناها.',
    'User already registered': 'الإيميل ده متسجل قبل كده. جرّب تسجّل دخول.',
    'Password should be at least 6 characters': 'كلمة السر قصيرة. خليها 8 حروف على الأقل.',
    'Email rate limit exceeded': 'بعتنا رسايل كتير على الإيميل ده. استنى شوية وجرّب تاني.',
    'For security purposes, you can only request this after 60 seconds.': 'استنى دقيقة وجرّب تاني.',
    'Unable to validate email address: invalid format': 'الإيميل مش مظبوط.',
    'signup requires a valid password': 'كلمة السر مش مقبولة. جرّب واحدة أقوى.'
  };
  function messageFor(data, status) {
    var raw = (data && (data.error_description || data.msg || data.message || data.error)) || '';
    if (MESSAGES[raw]) { return MESSAGES[raw]; }
    if (raw) { return raw; }
    if (status === 0) { return 'مفيش اتصال بالإنترنت.'; }
    return 'حصلت مشكلة، جرّب تاني.';
  }

  /* ---------- النداء الأساسي ---------- */
  function call(path, opts) {
    opts = opts || {};
    var h = { apikey: CFG.key, 'Content-Type': 'application/json' };
    if (opts.token) { h.Authorization = 'Bearer ' + opts.token; }
    if (opts.prefer) { h.Prefer = opts.prefer; }
    return fetch(CFG.url + path, {
      method: opts.method || 'GET',
      headers: h,
      body: opts.body ? JSON.stringify(opts.body) : undefined
    }).then(function (res) {
      return res.text().then(function (txt) {
        var data = null;
        try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = txt; }
        if (!res.ok) {
          var err = new Error(messageFor(data, res.status));
          err.status = res.status;
          err.data = data;
          throw err;
        }
        return data;
      });
    }, function () {
      var err = new Error('مفيش اتصال بالإنترنت.');
      err.status = 0;
      throw err;
    });
  }

  function refresh(s) {
    if (!s || !s.refresh_token) { return Promise.resolve(null); }
    return call('/auth/v1/token?grant_type=refresh_token', {
      method: 'POST', body: { refresh_token: s.refresh_token }
    }).then(storeSession).catch(function () { saveSession(null); return null; });
  }

  /* لو الجلسة اتحفظت من لينك تأكيد الإيميل من غير بيانات يوزر، بنجيبها من السيرفر */
  function hydrate(s) {
    return call('/auth/v1/user', { token: s.access_token })
      .then(function (u) {
        if (!u || !u.id) { saveSession(null); return null; }
        s.user = u;
        saveSession(s);
        return s;
      })
      .catch(function () { saveSession(null); return null; });
  }

  /* ---------- المصادقة ---------- */
  var auth = {
    signUp: function (email, password, meta) {
      return call('/auth/v1/signup', {
        method: 'POST', body: { email: email, password: password, data: meta || {} }
      }).then(function (p) { return p && p.access_token ? storeSession(p) : p; });
    },
    signIn: function (email, password) {
      return call('/auth/v1/token?grant_type=password', {
        method: 'POST', body: { email: email, password: password }
      }).then(storeSession);
    },
    signOut: function () { saveSession(null); return Promise.resolve(); },
    resetPassword: function (email, redirectTo) {
      var q = redirectTo ? '?redirect_to=' + encodeURIComponent(redirectTo) : '';
      return call('/auth/v1/recover' + q, { method: 'POST', body: { email: email } });
    },
    session: function () {
      var s = readSession();
      if (!s) { return Promise.resolve(null); }
      if (s.expires_at && (s.expires_at - Date.now()) < 60000) {
        return refresh(s).then(function (r) { return (r && !r.user) ? hydrate(r) : r; });
      }
      if (!s.user) { return hydrate(s); }
      return Promise.resolve(s);
    },
    user: function () { var s = readSession(); return s ? s.user : null; }
  };

  /* ---------- قاعدة البيانات ---------- */
  var db = {
    select: function (table, query, token) {
      return call('/rest/v1/' + table + (query ? '?' + query : ''), { token: token });
    },
    profile: function (s) {
      return db.select('profiles', 'id=eq.' + s.user.id + '&select=id,full_name,phone,role,status', s.access_token)
        .then(function (rows) { return rows && rows[0]; });
    },
    enrollments: function (s) {
      return db.select('enrollments', 'user_id=eq.' + s.user.id + '&select=status,activated_at,course_id', s.access_token)
        .then(function (rows) { return rows || []; });
    },
    posts: function (type, token) {
      return db.select('posts', 'type=eq.' + type + '&status=eq.published&select=*&order=published_at.desc', token);
    },
    fn: function (name, body, token) {
      return call('/functions/v1/' + name, { method: 'POST', body: body || {}, token: token });
    }
  };

  /* ---------- أدوات الواجهة ---------- */
  function showError(el, msg) {
    if (!el) { return; }
    el.textContent = msg;
    el.hidden = false;
  }
  function busy(btn, text) {
    if (!btn) { return; }
    btn.disabled = true;
    btn.dataset.label = btn.textContent;
    btn.textContent = text;
  }
  function idle(btn) {
    if (!btn) { return; }
    btn.disabled = false;
    if (btn.dataset.label) { btn.textContent = btn.dataset.label; }
  }
  function qs(name) {
    var m = new RegExp('[?&]' + name + '=([^&]*)').exec(location.search);
    return m ? decodeURIComponent(m[1].replace(/\+/g, ' ')) : '';
  }

  /* ---------- الصفحات ---------- */
  /* مصدر التسجيل: من لينك الحملة (utm_source) أو من الموقع اللي جاله منه */
  function signupSource() {
    var q = new RegExp('[?&]utm_source=([^&]*)').exec(location.search);
    if (q && q[1]) { return decodeURIComponent(q[1].replace(/\+/g, ' ')).slice(0, 60); }
    try {
      if (document.referrer) {
        var h = new URL(document.referrer).hostname.replace(/^www\./, '');
        if (h && h.indexOf(location.hostname) < 0) { return h.slice(0, 60); }
      }
    } catch (e) {}
    return 'direct';
  }

  function wireRegister() {
    var f = document.getElementById('reg-form');
    if (!f) { return; }
    var err = document.getElementById('form-error');
    var btn = f.querySelector('button[type=submit]');
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = f.name.value.trim();
      var email = f.email.value.trim();
      var phone = f.phone.value.trim();
      var pass = f.password.value;
      err.hidden = true;
      if (name.length < 3) { return showError(err, 'اكتب اسمك بالكامل.'); }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { return showError(err, 'الإيميل مش مظبوط.'); }
      if (phone && !/^01\d{9}$/.test(phone)) { return showError(err, 'رقم الموبايل لازم 11 رقم ويبدأ بـ01.'); }
      if (pass.length < 8) { return showError(err, 'كلمة السر 8 حروف على الأقل.'); }
      if (!f.terms.checked) { return showError(err, 'لازم توافق على الشروط الأول.'); }
      busy(btn, 'بنعمل حسابك…');
      auth.signUp(email, pass, { full_name: name, phone: phone, signup_source: signupSource() })
        .then(function () { location.href = 'check-email.html?email=' + encodeURIComponent(email); })
        .catch(function (ex) { idle(btn); showError(err, ex.message); });
    });
  }

  function wireLogin() {
    var f = document.getElementById('login-form');
    if (!f) { return; }
    var err = document.getElementById('form-error');
    var btn = f.querySelector('button[type=submit]');
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = f.email.value.trim();
      var pass = f.password.value;
      err.hidden = true;
      if (!email || !pass) { return showError(err, 'اكتب الإيميل وكلمة السر.'); }
      busy(btn, 'بندخّلك…');
      auth.signIn(email, pass)
        .then(function (s) { return db.profile(s); })
        .then(function (p) {
          location.href = (p && p.role === 'admin') ? 'admin.html' : 'dashboard.html';
        })
        .catch(function (ex) { idle(btn); showError(err, ex.message); });
    });
  }

  function wireForgot() {
    var f = document.getElementById('forgot-form');
    if (!f) { return; }
    var err = document.getElementById('form-error');
    var ok = document.getElementById('form-done');
    var btn = f.querySelector('button[type=submit]');
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = f.email.value.trim();
      err.hidden = true;
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { return showError(err, 'الإيميل مش مظبوط.'); }
      busy(btn, 'بنبعت…');
      auth.resetPassword(email, page('reset-password.html'))
        .then(function () {
          idle(btn);
          if (ok) { ok.hidden = false; }
          else { showError(err, 'بعتنا رابط الاسترجاع على إيميلك. شوفه.'); }
        })
        .catch(function (ex) { idle(btn); showError(err, ex.message); });
    });
  }

  function wireAdminLogin() {
    var f = document.getElementById('admin-form');
    if (!f) { return; }
    var err = document.getElementById('form-error');
    var btn = f.querySelector('button[type=submit]');
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = f.email.value.trim();
      var pass = f.password.value;
      err.hidden = true;
      busy(btn, 'بنتحقق…');
      auth.signIn(email, pass)
        .then(function (s) { return db.profile(s); })
        .then(function (p) {
          if (!p || p.role !== 'admin') {
            return auth.signOut().then(function () {
              throw new Error('الحساب ده مش أدمن.');
            });
          }
          if (p.status !== 'active') { throw new Error('حساب الأدمن مش مفعّل. كلّم المسؤول.'); }
          location.href = 'admin.html';
        })
        .catch(function (ex) { idle(btn); showError(err, ex.message); });
    });
  }

  function wireDashboard() {
    var root = document.getElementById('dash-root');
    if (!root) { return; }
    var out = document.getElementById('dash-logout');

    /* هنا بس: حماية الصفحة + زرار الخروج. العرض كله في dashboard.js */
    auth.session().then(function (s) {
      if (!s || !s.user) { location.href = 'login.html'; }
    }).catch(function () { location.href = 'login.html'; });

    if (out) {
      out.addEventListener('click', function (e) {
        e.preventDefault();
        auth.signOut().then(function () { location.href = 'index.html'; });
      });
    }
  }

  function wireCheckEmail() {
    var el = document.getElementById('sent-to');
    if (!el) { return; }
    var email = qs('email');
    if (email) { el.textContent = email; }
  }

  /* لو رجع من لينك استرجاع كلمة السر على أي صفحة، حوّله لصفحة كلمة سر جديدة */
  function routeRecovery() {
    var h = location.hash || '';
    if (h.indexOf('type=recovery') < 0 && h.indexOf('error_description') < 0) { return false; }
    if (location.pathname.indexOf('reset-password.html') >= 0) { return false; }
    location.replace(page('reset-password.html') + h);
    return true;
  }

  /* لو رجع من لينك تأكيد الإيميل، احفظ الجلسة وروح لصفحة «تم التأكيد» */
  function routeConfirmed() {
    var h = location.hash || '';
    if (h.indexOf('type=signup') < 0 || h.indexOf('access_token=') < 0) { return false; }
    if (location.pathname.indexOf('email-confirmed.html') >= 0) { return false; }
    var p = {};
    h.replace(/^#/, '').split('&').forEach(function (pair) {
      var i = pair.indexOf('=');
      if (i < 0) { return; }
      p[decodeURIComponent(pair.slice(0, i))] = decodeURIComponent(pair.slice(i + 1));
    });
    if (!p.access_token) { return false; }
    try {
      localStorage.setItem(CFG.sessionKey, JSON.stringify({
        access_token: p.access_token,
        refresh_token: p.refresh_token || null,
        expires_at: Date.now() + ((parseInt(p.expires_in, 10) || 3600) * 1000),
        user: null
      }));
    } catch (e) {}
    location.replace(page('email-confirmed.html'));
    return true;
  }

  function boot() {
    if (routeRecovery()) { return; }
    if (routeConfirmed()) { return; }
    wireRegister();
    wireLogin();
    wireForgot();
    wireAdminLogin();
    wireDashboard();
    wireCheckEmail();
  }

  global.Capsule = {
    config: CFG, auth: auth, db: db, call: call, qs: qs, messageFor: messageFor
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
