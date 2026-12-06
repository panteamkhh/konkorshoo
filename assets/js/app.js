(function () {
  const THEMES = ["lavender", "sky", "rose", "mint", "peach"];
  const KEY = "konkurosho_theme";

  function applyTheme(name) {
    if (!THEMES.includes(name)) name = "lavender";
    document.documentElement.setAttribute("data-theme", name);
    localStorage.setItem(KEY, name);
    document.querySelectorAll(".theme-dots button").forEach((b) => {
      b.classList.toggle("active", b.dataset.theme === name);
    });
  }

  document.querySelectorAll(".theme-dots button").forEach((b) => {
    b.addEventListener("click", () => applyTheme(b.dataset.theme));
  });
  applyTheme(localStorage.getItem(KEY) || "lavender");

  const learnerBtns = document.querySelectorAll("[data-learn]");
  function applyLearner(kind) {
    learnerBtns.forEach((b) => b.classList.toggle("active", b.dataset.learn === kind));
    document.querySelectorAll("[data-show]").forEach((el) => {
      el.hidden = el.dataset.show !== kind;
    });
    localStorage.setItem("konkurosho_learner", kind);
  }
  learnerBtns.forEach((b) => b.addEventListener("click", () => applyLearner(b.dataset.learn)));
  applyLearner(localStorage.getItem("konkurosho_learner") || "school");

  const PLANS = [
    {
      code: "student",
      name: "دانشآموزی",
      desc: "برای شروع جدی مسیر کنکور",
      price: 99000,
      featured: false,
      features: ["برنامه هفتگی کامل", "تحلیل ریزنمرات", "نمونهسوال هفتگی", "گزارش عملکرد"],
    },
    {
      code: "student_plus",
      name: "دانشآموزی ویژه",
      desc: "با مشاور و تم اختصاصی",
      price: 179000,
      featured: true,
      features: ["همه امکانات پلن پایه", "مشاور شخصی و بازخورد هفتگی", "تمهای اختصاصی", "اولویت پشتیبانی"],
    },
  ];

  const fmt = (n) => n.toLocaleString("fa-IR");

  function renderPricing() {
    const box = document.getElementById("pricing");
    if (!box) return;
    box.innerHTML = PLANS.map(
      (p) => `
      <div class="plan ${p.featured ? "featured" : ""}">
        ${p.featured ? '<span class="ribbon">پیشنهاد ما</span>' : ""}
        <h3>${p.name}</h3>
        <p class="desc">${p.desc}</p>
        <div class="price">${fmt(p.price)} <span>تومان / ماه</span></div>
        <ul>${p.features.map((f) => `<li>${f}</li>`).join("")}</ul>
        <button class="btn ${p.featured ? "" : "ghost"} block" data-plan="${p.code}">
          انتخاب پلن
        </button>
      </div>`
    ).join("");

    box.querySelectorAll("[data-plan]").forEach((btn) => {
      btn.addEventListener("click", () => startCheckout(btn.dataset.plan, btn));
    });
  }

  async function startCheckout(planCode, btn) {
    if (!window.db) {
      alert("این بخش پس از اتصال به بکاند فعال میشود (حالت دمو).");
      return;
    }
    const { data } = await window.db.auth.getUser();
    if (!data || !data.user) {
      alert("برای خرید ابتدا وارد حساب کاربری شوید.");
      return;
    }
    const original = btn.textContent;
    btn.disabled = true;
    btn.textContent = "در حال انتقال…";
    try {
      const { data: res, error } = await window.db.functions.invoke("zarinpal", {
        body: { plan_code: planCode },
      });
      if (error || !res || !res.payment_url) throw error || new Error("no url");
      window.location.href = res.payment_url;
    } catch (e) {
      btn.disabled = false;
      btn.textContent = original;
      alert("اتصال به درگاه انجام نشد. لطفاً بعداً تلاش کنید.");
    }
  }

  renderPricing();

  const params = new URLSearchParams(location.search);
  const payment = params.get("payment");
  if (payment === "success") alert("پرداخت با موفقیت انجام شد. اشتراک شما فعال شد ✓");
  else if (payment === "failed") alert("پرداخت ناموفق بود یا لغو شد.");
})();
