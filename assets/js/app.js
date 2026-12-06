(function () {
  "use strict";

  var S = {
    name: "",
    learner: "school",
    grade: "10",
    major: "riazi",
    field: "",
    year: "کارشناسی — سال اول",
    goal: "پزشکی",
    hours: "۴ تا ۵ ساعت",
    grades: {},
    detail: "متوسط",
    planTheme: "orange",
    classes: "",
    exams: "",
    built: false,
  };

  var SUBS = {
    riazi: ["حسابان", "هندسه", "آمار", "فیزیک", "شیمی", "ادبیات", "عربی", "زبان"],
    tajrobi: ["ریاضی", "زیست", "فیزیک", "شیمی", "زمین‌شناسی", "ادبیات", "عربی", "زبان"],
    ensani: ["ریاضی", "اقتصاد", "جامعه‌شناسی", "فلسفه", "منطق", "ادبیات", "عربی", "زبان"],
    uni: ["ریاضی عمومی", "آمار", "زبان تخصصی", "درس تخصصی یک", "درس تخصصی دو", "درس عمومی"],
  };
  var DEFAULTS = [15, 11, 16, 17, 12, 18, 13, 15];

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var fa = function (n) { return String(n).replace(/[0-9]/g, function (d) { return "۰۱۲۳۴۵۶۷۸۹"[d]; }); };

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  var toastBox = null;
  function toast(message, type) {
    if (!toastBox) {
      toastBox = document.createElement("div");
      toastBox.className = "toast-stack";
      document.body.appendChild(toastBox);
    }
    var t = document.createElement("div");
    t.className = "toast " + (type || "info");
    t.setAttribute("role", "status");
    t.textContent = message;
    toastBox.appendChild(t);
    requestAnimationFrame(function () { t.classList.add("show"); });
    setTimeout(function () {
      t.classList.remove("show");
      setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 250);
    }, 3600);
  }
  window.toast = toast;

  /* ---------- Views ---------- */
  var VIEWS = ["home", "wizard", "result", "dashboard", "pricing"];
  function showView(name) {
    if (VIEWS.indexOf(name) < 0) name = "home";
    $$(".view").forEach(function (v) {
      v.classList.toggle("hidden", !v.classList.contains("view-" + name));
    });
    $$(".nav-links button").forEach(function (b) {
      b.classList.toggle("active", b.dataset.view === name);
    });
    if (name === "result") ensureResult();
    if (name === "dashboard") { ensureResult(); renderLogs(); renderReport(); }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-view]");
    if (t) showView(t.dataset.view);
  });

  /* ---------- Learner toggle ---------- */
  var learnerBtns = $$("[data-learn]");
  function setLearner(kind) {
    S.learner = kind;
    learnerBtns.forEach(function (b) { b.classList.toggle("active", b.dataset.learn === kind); });
    $$("[data-show]").forEach(function (el) {
      el.classList.toggle("hidden", el.dataset.show !== kind);
    });
    buildGrades();
  }
  learnerBtns.forEach(function (b) { b.addEventListener("click", function () { setLearner(b.dataset.learn); }); });

  /* ---------- Countdown ---------- */
  function targetDate() {
    var now = new Date();
    var y = now.getFullYear();
    var t = new Date(y + "-06-25T08:00:00");
    if (t < now) t = new Date((y + 1) + "-06-25T08:00:00");
    return t;
  }
  function tick() {
    var diff = Math.max(0, targetDate() - new Date());
    var d = Math.floor(diff / 864e5);
    var h = Math.floor(diff / 36e5) % 24;
    var m = Math.floor(diff / 6e4) % 60;
    var s = Math.floor(diff / 1e3) % 60;
    var set = function (id, v) { var el = document.getElementById(id); if (el) el.textContent = fa(v); };
    set("cd-d", d); set("cd-h", h); set("cd-m", m); set("cd-s", s);
  }
  setInterval(tick, 1000); tick();

  /* ---------- Grades ---------- */
  function subjectsFor() {
    return S.learner === "university" ? SUBS.uni : SUBS[S.major] || SUBS.riazi;
  }
  function seedGrades() {
    var list = subjectsFor();
    var obj = {};
    list.forEach(function (name, i) { obj[name] = DEFAULTS[i % DEFAULTS.length]; });
    return obj;
  }
  function buildGrades() {
    var list = subjectsFor();
    if (!Object.keys(S.grades).length || Object.keys(S.grades).length !== list.length) {
      S.grades = seedGrades();
    }
    var box = document.getElementById("gradeInputs");
    if (!box) return;
    box.innerHTML = list.map(function (name) {
      var v = S.grades[name];
      return '<div class="grade-row">' +
        '<span class="gname">' + name + "</span>" +
        '<input type="range" min="0" max="20" step="0.5" value="' + v + '" data-sub="' + name + '" />' +
        '<span class="gval" data-val="' + name + '">' + fa(v) + "</span>" +
        "</div>";
    }).join("");
    $$("#gradeInputs input[type=range]").forEach(function (inp) {
      inp.addEventListener("input", function () {
        var name = inp.dataset.sub;
        S.grades[name] = Number(inp.value);
        var lab = $('[data-val="' + name + '"]', box);
        if (lab) lab.textContent = fa(inp.value);
      });
    });
  }

  /* ---------- Wizard ---------- */
  var step = 1;
  function setStep(n) {
    step = Math.max(1, Math.min(5, n));
    $$(".step-pill").forEach(function (p) {
      var s = Number(p.dataset.step);
      p.classList.toggle("active", s === step);
      p.classList.toggle("done", s < step);
    });
    $$(".wiz-page").forEach(function (p) {
      p.classList.toggle("active", Number(p.dataset.page) === step);
    });
    var next = document.getElementById("wizNext");
    next.innerHTML = step === 5
      ? 'ساخت برنامه<svg class="ico"><use href="#i-spark"/></svg>'
      : 'بعدی<svg class="ico"><use href="#i-chev-left"/></svg>';
    document.getElementById("wizPrev").style.visibility = step === 1 ? "hidden" : "visible";
  }
  function collectStep() {
    if (step === 1) {
      S.name = ($("#f-name").value || "").trim() || "دانش‌آموز";
      if (S.learner === "school") {
        S.grade = $("#f-grade").value;
        var newMajor = $("#f-major").value;
        if (newMajor !== S.major) { S.major = newMajor; S.grades = {}; buildGrades(); }
        S.goal = $("#f-goal-school").value;
      } else {
        S.field = ($("#f-field").value || "").trim() || "دانشجوی دانشگاه";
        S.year = $("#f-year").value;
        S.goal = $("#f-goal-uni").value;
      }
      S.hours = $("#f-hours").value;
    } else if (step === 5) {
      S.classes = $("#f-classes").value;
      S.exams = $("#f-exams").value;
    }
  }
  function nextStep() {
    collectStep();
    if (step === 5) { buildResult(); showView("result"); return; }
    setStep(step + 1);
  }
  function prevStep() { setStep(step - 1); }
  document.getElementById("wizNext").addEventListener("click", nextStep);
  document.getElementById("wizPrev").addEventListener("click", prevStep);

  /* ---------- Theme + detail ---------- */
  function setPlanTheme(name) {
    S.planTheme = name;
    document.body.setAttribute("data-plan-theme", name);
    $$("#themeSwatches .theme-sw").forEach(function (sw) {
      sw.classList.toggle("sel", sw.dataset.theme === name);
    });
  }
  $$("#themeSwatches .theme-sw").forEach(function (sw) {
    sw.addEventListener("click", function () { setPlanTheme(sw.dataset.theme); });
  });
  $$(".detail-opt").forEach(function (op) {
    op.addEventListener("click", function () {
      $$(".detail-opt").forEach(function (x) { x.classList.remove("sel"); });
      op.classList.add("sel");
      S.detail = op.dataset.detail;
      if (S.built) buildResult();
    });
  });

  /* ---------- Category ---------- */
  function radioVal(name) {
    var el = document.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : null;
  }
  function categorize() {
    var vals = subjectsFor().map(function (n) { return S.grades[n] || 0; });
    var avg = vals.reduce(function (a, b) { return a + b; }, 0) / (vals.length || 1);
    var weak = Object.keys(S.grades).filter(function (k) { return S.grades[k] < avg - 1.2; });
    var strong = Object.keys(S.grades).filter(function (k) { return S.grades[k] > avg + 1; });
    var a = radioVal("q1"), b = radioVal("q2"), c = radioVal("q3"), d = radioVal("q4");
    var cat, desc, ico;
    if (a === "a" || (d === "a" && a !== "c")) {
      cat = "برنامه‌سازِ منظم"; ico = "i-bookmark";
      desc = "تو برنامه‌محور و هدف‌گرایی. کافی است نقاط ضعف را تقویت کنیم و روند هفتگی را پایدار نگه داریم.";
    } else if (b === "b") {
      cat = "رقابتیِ پرانرژی"; ico = "i-spark";
      desc = "انرژی و رقابت‌پذیری بالایی داری. برنامه با چالش‌های روزانه و هدف‌های قابل اندازه‌گیری طراحی می‌شود.";
    } else if (c === "a") {
      cat = "نیازمند شروعِ آسان"; ico = "i-play";
      desc = "مشکل اصلی، شروع کردن است. برنامه با بلوک‌های کوتاه و شروع سبک طراحی می‌شود تا راحت وارد جریان شوی.";
    } else {
      cat = "کاوشگرِ در مسیر"; ico = "i-target";
      desc = "اول هدف‌ها را شفاف می‌کنیم، بعد با برنامه‌ای انعطاف‌پذیر و قابل تنظیم پیش می‌رویم.";
    }
    return { avg: avg, weak: weak, strong: strong, cat: cat, desc: desc, ico: ico };
  }

  /* ---------- Plan ---------- */
  var DAYS = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"];

  function pickOrder(r) {
    var order = r.weak.concat(r.strong);
    var rest = subjectsFor().filter(function (s) { return order.indexOf(s) < 0; });
    order = order.concat(rest);
    if (!order.length) order = ["مطالعه"];
    return order;
  }
  function block(subject, type) {
    var labels = { study: subject, test: "تست " + subject, review: "مرور " + subject, rest: "استراحت", mock: "آزمون جامع", exam: "امتحان" };
    return '<div class="blk ' + type + '">' + labels[type] + "</div>";
  }
  function buildPlanTable(r) {
    var order = pickOrder(r);
    var head = "<tr><th>روز</th>";
    var cols;
    if (S.detail === "خلاصه") cols = ["موضوع اصلی"];
    else if (S.detail === "دقیق") cols = ["صبح", "عصر", "شب"];
    else cols = ["صبح", "عصر"];
    cols.forEach(function (c) { head += "<th>" + c + "</th>"; });
    head += "</tr>";

    var rows = DAYS.map(function (day, i) {
      var subj = order[i % order.length];
      var html = '<tr><td class="tcol">' + day + "</td>";
      if (i === DAYS.length - 1 && S.detail !== "خلاصه") {
        html += '<td colspan="' + cols.length + '">' + block("هدف هفته", "mock") + "</td></tr>";
        return html;
      }
      if (S.detail === "خلاصه") {
        html += "<td>" + block(subj, "study") + "</td>";
      } else if (S.detail === "دقیق") {
        html += "<td>" + block(subj, "study") + "</td>";
        html += "<td>" + block(order[(i + 2) % order.length], "test") + "</td>";
        html += "<td>" + block(subj, "review") + "</td>";
      } else {
        html += "<td>" + block(subj, "study") + "</td>";
        html += "<td>" + block(order[(i + 3) % order.length], "test") + "</td>";
      }
      return html + "</tr>";
    }).join("");

    document.getElementById("planTable").innerHTML = head + rows;
  }
  function buildGoals(r) {
    var goals = [];
    r.weak.slice(0, 2).forEach(function (s) { goals.push("تسلط بر " + s + " — ده تست زمان‌دار"); });
    if (r.strong[0]) goals.push("حفظ روند " + r.strong[0] + " — یک آزمون مرور");
    if (!goals.length) goals.push("ثبات در برنامه — شش روز مطالعه‌ی پیوسته");
    goals.push("ثبت عملکرد روزانه در داشبورد");
    document.getElementById("goalList").innerHTML = goals.map(function (g) {
      return '<div class="goal-line"><span class="gl"><span class="dot"></span>' + g + '</span><svg class="ico" style="color:var(--muted)"><use href="#i-chev-left"/></svg></div>';
    }).join("");
  }

  function ensureResult() { if (!S.built) buildResult(); }
  function buildResult() {
    var r = categorize();
    S.built = true;
    document.getElementById("rAvg").textContent = fa(r.avg.toFixed(1));
    var catEl = document.getElementById("rCat");
    catEl.innerHTML = '<svg class="ico" style="width:22px;height:22px;vertical-align:-4px;margin-left:6px"><use href="#' + r.ico + '"/></svg>' + r.cat;
    document.getElementById("rDesc").textContent = r.desc;
    document.getElementById("rDetail").textContent = S.detail;

    var tags = ['<span class="tag">معدل تقریبی: ' + fa(r.avg.toFixed(1)) + "</span>"];
    r.strong.slice(0, 3).forEach(function (s) { tags.push('<span class="tag good">قوی: ' + s + "</span>"); });
    r.weak.slice(0, 3).forEach(function (s) { tags.push('<span class="tag bad">نیازمند تمرکز: ' + s + "</span>"); });
    document.getElementById("rTags").innerHTML = tags.join("");

    buildPlanTable(r);
    buildGoals(r);

    var who = S.learner === "school"
      ? S.name + " — پایه " + ({ "10": "دهم", "11": "یازدهم", "12": "دوازدهم" }[S.grade] || "")
      : S.name + " — " + S.year;
    var dn = document.getElementById("dashName");
    if (dn) dn.textContent = who;
  }

  /* ---------- Dashboard: samples ---------- */
  var SAMPLES = [
    { t: "ریاضی — تابع", s: "۲۰ سوال هدفمند", type: "download" },
    { t: "شیمی — استوکیومتری", s: "۱۵ سوال هدفمند", type: "download" },
    { t: "آزمون ارزیابی هدف هفته", s: "۴۵ دقیقه", type: "play" },
  ];
  function renderSamples() {
    var box = document.getElementById("sampleList");
    if (!box) return;
    box.innerHTML = "";
    SAMPLES.forEach(function (x) {
      var row = document.createElement("div"); row.className = "row";
      var main = document.createElement("div"); main.className = "r-main";
      var ico = document.createElement("div"); ico.className = "r-ico";
      ico.innerHTML = '<svg class="ico"><use href="#i-exam"/></svg>';
      var txt = document.createElement("div");
      var title = document.createElement("div"); title.className = "r-title"; title.textContent = x.t;
      var sub = document.createElement("div"); sub.className = "r-sub"; sub.textContent = x.s;
      txt.appendChild(title); txt.appendChild(sub);
      main.appendChild(ico); main.appendChild(txt);

      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn small navy";
      btn.appendChild(document.createTextNode(x.type === "play" ? "شروع " : "دریافت "));
      var icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      icon.setAttribute("class", "ico");
      icon.style.width = "15px"; icon.style.height = "15px";
      icon.innerHTML = '<use href="#' + (x.type === "play" ? "i-play" : "i-download") + '"/>';
      btn.appendChild(icon);
      btn.addEventListener("click", function () { toast("در نسخهٔ واقعی این بخش باز می‌شود.", "info"); });

      row.appendChild(main); row.appendChild(btn);
      box.appendChild(row);
    });
  }

  /* ---------- Dashboard: logs ---------- */
  var LOG_KEY = "konkorshoo_logs";
  function getLogs() { try { return JSON.parse(localStorage.getItem(LOG_KEY) || "[]"); } catch (e) { return []; } }
  function saveLog() {
    var logs = getLogs();
    logs.unshift({
      h: Number(document.getElementById("logHours").value) || 0,
      t: Number(document.getElementById("logTests").value) || 0,
      m: document.getElementById("logMood").value,
      d: new Date().toLocaleDateString("fa-IR"),
    });
    localStorage.setItem(LOG_KEY, JSON.stringify(logs.slice(0, 60)));
    renderLogs(); renderReport();
  }
  function renderLogs() {
    var box = document.getElementById("logList");
    if (!box) return;
    var logs = getLogs();
    box.innerHTML = logs.length
      ? logs.slice(0, 7).map(function (l) {
          return '<div class="row"><div class="r-main"><div class="r-ico"><svg class="ico"><use href="#i-check"/></svg></div>' +
            '<div><div class="r-title">' + l.d + '</div><div class="r-sub">' + l.m + "</div></div></div>" +
            '<span class="tag">' + fa(l.h) + " ساعت • " + fa(l.t) + " تست</span></div>";
        }).join("")
      : '<p class="muted" style="font-size:.85rem">هنوز چیزی ثبت نشده است. اولین عملکردت را ثبت کن.</p>';
  }
  function renderReport() {
    var logs = getLogs();
    var hours = logs.reduce(function (a, b) { return a + b.h; }, 0);
    var tests = logs.reduce(function (a, b) { return a + b.t; }, 0);
    var avg = logs.length ? hours / logs.length : 0;

    var subjects = Object.keys(S.grades).slice(0, 4);
    if (!subjects.length) subjects = ["ریاضی", "فیزیک", "شیمی", "ادبیات"];
    var base = [74, 58, 66, 48];
    var bars = document.getElementById("reportBars");
    if (bars) {
      bars.innerHTML = subjects.map(function (s, i) {
        var v = base[i % base.length];
        return '<div class="bar-col"><div class="v">' + fa(v) + '٪</div><div class="bar" style="height:' + v + '%"></div><div class="lbl">' + s + "</div></div>";
      }).join("");
    }

    var box = document.getElementById("reportBox");
    if (!box) return;
    if (!logs.length) {
      box.innerHTML = '<p class="muted" style="font-size:.85rem">با ثبت عملکرد روزانه، گزارش هفتگی اینجا ساخته می‌شود.</p>';
      return;
    }
    var verdict = avg >= 3 ? "روند بسیار خوبی داری." : avg >= 1.5 ? "خوب است، جای تقویت دارد." : "شروع سبک بوده؛ با بلوک‌های کوتاه ادامه بده.";
    box.innerHTML =
      '<div class="metric"><div class="metric-head"><span>روزهای ثبت‌شده</span><b>' + fa(logs.length) + "</b></div></div>" +
      '<div class="metric"><div class="metric-head"><span>مجموع مطالعه</span><b>' + fa(hours) + " ساعت</b></div></div>" +
      '<div class="metric"><div class="metric-head"><span>مجموع تست</span><b>' + fa(tests) + "</b></div></div>" +
      '<div class="metric"><div class="metric-head"><span>میانگین روزانه</span><b>' + fa(avg.toFixed(1)) + " ساعت</b></div></div>" +
      '<div class="metric"><div class="metric-head"><span>تحلیل</span><b style="color:var(--ok)">' + verdict + "</b></div></div>";
  }
  var saveBtn = document.getElementById("saveLog");
  if (saveBtn) saveBtn.addEventListener("click", saveLog);

  /* ---------- Checkout ---------- */
  function startCheckout(planCode, btn) {
    if (!window.db) {
      toast("این بخش پس از اتصال به بک‌اند فعال می‌شود (حالت دمو).", "info");
      return;
    }
    window.db.auth.getUser().then(function (res) {
      if (!res.data || !res.data.user) { toast("برای خرید ابتدا وارد حساب کاربری شوید.", "error"); return; }
      var original = btn.innerHTML;
      btn.disabled = true;
      btn.textContent = "در حال انتقال…";
      window.db.functions.invoke("zarinpal", { body: { plan_code: planCode } }).then(function (out) {
        if (out.error || !out.data || !out.data.payment_url) throw new Error("no url");
        window.location.href = out.data.payment_url;
      }).catch(function () {
        btn.disabled = false;
        btn.innerHTML = original;
        toast("اتصال به درگاه انجام نشد. لطفاً بعداً تلاش کنید.", "error");
      });
    });
  }
  $$("[data-plan]").forEach(function (btn) {
    btn.addEventListener("click", function () { startCheckout(btn.dataset.plan, btn); });
  });

  /* ---------- Payment result ---------- */
  var payment = new URLSearchParams(location.search).get("payment");
  if (payment === "success") toast("پرداخت با موفقیت انجام شد. اشتراک شما فعال شد.", "success");
  else if (payment === "failed") toast("پرداخت ناموفق بود یا لغو شد.", "error");

  /* ---------- Init ---------- */
  buildGrades();
  renderSamples();
  renderLogs();
  renderReport();
  setStep(1);
})();
