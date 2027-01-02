/* أسئلة المحاسبة والإنترفيو — وضع دراسة ووضع اختبار، ونتايج بتتحفظ في حساب المتدرب */
(function () {
  "use strict";

  var DATA = null;
  var state = {
    mode: "study",        /* study | exam */
    topic: "all",
    count: 10,
    items: [],
    index: 0,
    answers: [],          /* للاختيار: رقم الاختيار المختار أو null */
    revealed: [],         /* للمفتوح: اتكشفت الإجابة ولا لأ */
    startedAt: 0,
    timerId: null,
    secondsLeft: 0
  };

  function $(id) { return document.getElementById(id); }
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* ---------- بناء بنك الأسئلة ---------- */
  function topics() {
    var set = [];
    DATA.mcq.forEach(function (q) { if (set.indexOf(q.c) < 0) { set.push(q.c); } });
    DATA.open.forEach(function (q) { if (set.indexOf(q.c) < 0) { set.push(q.c); } });
    return set;
  }

  function pool() {
    var mcq = DATA.mcq.map(function (q) {
      return { kind: "mcq", c: q.c, q: q.q, o: q.o, a: q.a, e: q.e };
    });
    var open = DATA.open.map(function (q) {
      return { kind: "open", c: q.c || "انترفيو", q: q.q, a: q.a };
    });
    var all = mcq.concat(open);
    if (state.topic !== "all") {
      all = all.filter(function (x) { return x.c === state.topic; });
    }
    if (state.mode === "exam") {
      all = all.filter(function (x) { return x.kind === "mcq"; });
    }
    return all;
  }

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function start() {
    var p = shuffle(pool());
    var n = state.count === 0 ? p.length : Math.min(state.count, p.length);
    if (!n) { return; }
    state.items = p.slice(0, n);
    state.index = 0;
    state.answers = state.items.map(function () { return null; });
    state.revealed = state.items.map(function () { return false; });
    state.startedAt = Date.now();
    $("quiz-setup").hidden = true;
    $("quiz-result").hidden = true;
    $("quiz-run").hidden = false;
    if (state.mode === "exam") {
      state.secondsLeft = state.items.length * 60;
      startTimer();
    } else {
      stopTimer();
      $("quiz-timer").hidden = true;
    }
    render();
  }

  function startTimer() {
    stopTimer();
    $("quiz-timer").hidden = false;
    paintTimer();
    state.timerId = setInterval(function () {
      state.secondsLeft--;
      paintTimer();
      if (state.secondsLeft <= 0) { stopTimer(); submit(true); }
    }, 1000);
  }
  function stopTimer() {
    if (state.timerId) { clearInterval(state.timerId); state.timerId = null; }
  }
  function paintTimer() {
    var s = Math.max(0, state.secondsLeft);
    var m = Math.floor(s / 60), r = s % 60;
    var el = $("quiz-timer");
    if (el) { el.textContent = "الوقت: " + m + ":" + (r < 10 ? "0" + r : r); }
  }

  /* ---------- العرض ---------- */
  function render() {
    var it = state.items[state.index];
    if (!it) { return; }
    $("quiz-progress").textContent = "سؤال " + (state.index + 1) + " من " + state.items.length;
    $("quiz-topic").textContent = it.c;
    $("quiz-question").textContent = it.q;

    var box = $("quiz-answers");
    box.innerHTML = "";

    if (it.kind === "mcq") {
      it.o.forEach(function (opt, i) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "opt";
        b.innerHTML = '<span class="opt-key">' + (i + 1) + "</span><span class=\"opt-txt\">" + esc(opt) + "</span>";
        b.addEventListener("click", function () { pick(i); });
        box.appendChild(b);
      });
      paintPicked();
    } else {
      var p = document.createElement("p");
      p.className = "hint";
      p.textContent = "فكّر الأول، وبعدين شوف الإجابة النموذجية.";
      box.appendChild(p);
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-ghost";
      btn.textContent = "شوف الإجابة النموذجية";
      btn.addEventListener("click", function () {
        state.revealed[state.index] = true;
        paintOpenAnswer();
      });
      box.appendChild(btn);
      var ans = document.createElement("div");
      ans.id = "open-answer";
      ans.className = "open-answer";
      ans.hidden = !state.revealed[state.index];
      ans.textContent = it.a;
      box.appendChild(ans);
    }

    $("quiz-prev").disabled = state.index === 0;
    var last = state.index === state.items.length - 1;
    $("quiz-next").hidden = last;
    var sb = $("quiz-submit");
    sb.hidden = !last;
    sb.textContent = state.mode === "exam" ? "سلّم وشوف النتيجة" : "خلصت — رجّعني للبداية";
  }

  function paintPicked() {
    var it = state.items[state.index];
    var picked = state.answers[state.index];
    var btns = $("quiz-answers").querySelectorAll(".opt");
    Array.prototype.forEach.call(btns, function (b, i) {
      b.classList.remove("is-picked", "is-right", "is-wrong");
      if (picked === i) { b.classList.add("is-picked"); }
      if (state.mode === "study" && picked !== null) {
        if (i === it.a) { b.classList.add("is-right"); }
        else if (i === picked) { b.classList.add("is-wrong"); }
      }
    });
    var ex = $("quiz-explain");
    if (state.mode === "study" && picked !== null && it.e) {
      ex.hidden = false;
      ex.innerHTML = "<b>ليه؟</b> " + esc(it.e);
    } else {
      ex.hidden = true;
      ex.innerHTML = "";
    }
  }

  function paintOpenAnswer() {
    var it = state.items[state.index];
    var ans = $("open-answer");
    if (!ans) { return; }
    ans.hidden = !state.revealed[state.index];
    ans.textContent = it.a;
    var btn = $("quiz-answers").querySelector("button.btn");
    if (btn) { btn.hidden = state.revealed[state.index]; }
  }

  function pick(i) {
    if (state.mode === "exam" && state.answers[state.index] !== null) {
      state.answers[state.index] = i;
    } else {
      state.answers[state.index] = i;
    }
    paintPicked();
  }

  function go(step) {
    var n = state.index + step;
    if (n < 0 || n >= state.items.length) { return; }
    state.index = n;
    render();
  }

  /* ---------- التسليم والنتيجة ---------- */
  function submit(byTimer) {
    stopTimer();
    if (state.mode === "study") {
      /* وضع الدراسة مفيش فيه تصحيح نهائي — بنرجع لشاشة البداية */
      $("quiz-run").hidden = true;
      $("quiz-result").hidden = true;
      $("quiz-setup").hidden = false;
      return;
    }
    var total = state.items.length;
    var correct = 0, graded = 0;
    state.items.forEach(function (it, i) {
      if (it.kind === "mcq") {
        graded++;
        if (state.answers[i] === it.a) { correct++; }
      }
    });
    $("quiz-run").hidden = true;
    $("quiz-result").hidden = false;
    var pct = graded ? Math.round((correct / graded) * 100) : 0;
    $("res-line").textContent = byTimer
      ? "خلص الوقت. جاوبت صح " + correct + " من " + graded + " سؤال اختيار."
      : "جاوبت صح " + correct + " من " + graded + " سؤال اختيار (" + pct + "%).";
    $("res-note").textContent = state.items.some(function (x) { return x.kind === "open"; })
      ? "وفيه " + state.items.filter(function (x) { return x.kind === "open"; }).length + " سؤال انترفيو مفتوح — دول للمراجعة مش للتصحيح الآلي."
      : "";
    $("res-again").onclick = function () { start(); };
    $("res-new").onclick = function () {
      $("quiz-result").hidden = true;
      $("quiz-setup").hidden = false;
      $("quiz-run").hidden = true;
    };
    saveAttempt(correct, graded);
  }

  /* ---------- حفظ النتيجة ---------- */
  function saveAttempt(correct, graded) {
    var status = $("save-status");
    status.textContent = "";
    if (!window.Capsule || !Capsule.auth) { return; }
    Capsule.auth.session().then(function (s) {
      if (!s) {
        status.textContent = "النتيجة مش محفوظة — سجّل دخولك عشان تتحفظ في سجلك.";
        return;
      }
      return Capsule.call("/rest/v1/interview_attempts", {
        method: "POST",
        token: s.access_token,
        body: {
          user_id: s.user.id,
          mode: state.mode,
          topic: state.topic,
          total: graded,
          correct: correct
        }
      }).then(function () {
        status.textContent = "النتيجة اتحفظت في سجلك.";
        loadHistory();
      });
    }).catch(function () {
      status.textContent = "مش قادر أحفظ النتيجة دلوقتي.";
    });
  }

  function loadHistory() {
    var box = $("history-body");
    if (!box || !window.Capsule) { return; }
    Capsule.auth.session().then(function (s) {
      if (!s) {
        box.innerHTML = '<tr><td colspan="4" class="muted">سجّل دخولك عشان تشوف نتايجك السابقة.</td></tr>';
        return;
      }
      return Capsule.call("/rest/v1/interview_attempts?select=mode,topic,total,correct,created_at&user_id=eq." +
        encodeURIComponent(s.user.id) + "&order=created_at.desc&limit=10", { token: s.access_token })
        .then(function (rows) {
          if (!rows || !rows.length) {
            box.innerHTML = '<tr><td colspan="4" class="muted">مفيش محاولات محفوظة لسه.</td></tr>';
            return;
          }
          box.innerHTML = rows.map(function (r) {
            var d = new Date(r.created_at);
            var day = d.toLocaleDateString("ar-EG", { day: "numeric", month: "long", year: "numeric" });
            var pct = r.total ? Math.round((r.correct / r.total) * 100) : 0;
            return "<tr><td>" + esc(day) + "</td><td>" + esc(r.mode === "exam" ? "اختبار" : "دراسة") +
              "</td><td>" + esc(r.topic === "all" ? "الكل" : r.topic) + "</td><td class=\"num\">" +
              r.correct + "/" + r.total + " (" + pct + "%)</td></tr>";
          }).join("");
        });
    }).catch(function () {
      box.innerHTML = '<tr><td colspan="4" class="muted">مش قادر أجيب السجل دلوقتي.</td></tr>';
    });
  }

  /* ---------- التحكم ---------- */
  function wire() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-mode]"), function (b) {
      b.addEventListener("click", function () {
        state.mode = b.getAttribute("data-mode");
        Array.prototype.forEach.call(document.querySelectorAll("[data-mode]"), function (x) {
          x.setAttribute("aria-pressed", x === b ? "true" : "false");
          x.classList.toggle("btn-primary", x === b);
          x.classList.toggle("btn-ghost", x !== b);
        });
        var note = $("mode-note");
        note.textContent = state.mode === "exam"
          ? "وضع الاختبار: أسئلة الاختيار بس، مؤقت، والتصحيح بعد التسليم."
          : "وضع الدراسة: تصحيح فوري وشرح لكل اختيار، وأسئلة الإنترفيو بإجابة نموذجية بعد التفكير.";
      });
    });

    var sel = $("topic-select");
    topics().forEach(function (t) {
      var o = document.createElement("option");
      o.value = t; o.textContent = t;
      sel.appendChild(o);
    });
    sel.addEventListener("change", function () { state.topic = sel.value; });

    var cnt = $("count-select");
    cnt.addEventListener("change", function () {
      state.count = parseInt(cnt.value, 10) || 0;
    });

    $("quiz-start").addEventListener("click", start);
    $("quiz-prev").addEventListener("click", function () { go(-1); });
    $("quiz-next").addEventListener("click", function () { go(1); });
    $("quiz-submit").addEventListener("click", function () { submit(false); });

    loadHistory();
  }

  function boot() {
    fetch("assets/data/questions.json", { cache: "force-cache" })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        DATA = d;
        $("bank-count").textContent = d.mcq.length + " سؤال اختيار + " + d.open.length + " سؤال انترفيو مفتوح";
        wire();
      })
      .catch(function () {
        $("bank-count").textContent = "مش قادر أحمّل بنك الأسئلة دلوقتي.";
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else { boot(); }
})();
