// Konkorshoo — study plan engine (pure, deterministic, testable).
// Shared by the frontend now and the backend later.

export const DAYS = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"];
export const DETAIL_LEVELS = ["خلاصه", "متوسط", "دقیق"];

function mean(nums) {
  if (!nums.length) return 0;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

export function categorize({ grades, answers = {} }) {
  const names = Object.keys(grades || {});
  const values = names.map((n) => Number(grades[n]) || 0);
  const avg = mean(values);
  const weak = names.filter((n) => (grades[n] || 0) < avg - 1.2);
  const strong = names.filter((n) => (grades[n] || 0) > avg + 1);

  let code, title, description;
  if (answers.q1 === "a" || (answers.q4 === "a" && answers.q1 !== "c")) {
    code = "organized"; title = "برنامه‌سازِ منظم";
    description = "برنامه‌محور و هدف‌گرایی؛ کافی است نقاط ضعف را تقویت کنیم و روند هفتگی را پایدار نگه داریم.";
  } else if (answers.q2 === "b") {
    code = "competitive"; title = "رقابتیِ پرانرژی";
    description = "انرژی و رقابت‌پذیری بالایی داری؛ برنامه با چالش‌های روزانه و هدف‌های قابل اندازه‌گیری طراحی می‌شود.";
  } else if (answers.q3 === "a") {
    code = "starter"; title = "نیازمند شروعِ آسان";
    description = "مشکل اصلی، شروع کردن است؛ برنامه با بلوک‌های کوتاه و شروع سبک طراحی می‌شود.";
  } else {
    code = "explorer"; title = "کاوشگرِ در مسیر";
    description = "اول هدف‌ها را شفاف می‌کنیم، بعد با برنامه‌ای انعطاف‌پذیر و قابل تنظیم پیش می‌رویم.";
  }
  return { code, title, description, avg, weak, strong };
}

function buildOrder(grades, category) {
  const all = Object.keys(grades || {});
  const seen = new Set();
  const order = [];
  for (const s of [...category.weak, ...category.strong, ...all]) {
    if (!seen.has(s)) { seen.add(s); order.push(s); }
  }
  return order.length ? order : ["مطالعه"];
}

function periodLayout(detail) {
  if (detail === "خلاصه") return [{ key: "main", type: "study" }];
  if (detail === "دقیق") return [
    { key: "morning", type: "study" },
    { key: "afternoon", type: "test" },
    { key: "night", type: "review" },
  ];
  return [
    { key: "morning", type: "study" },
    { key: "afternoon", type: "test" },
  ];
}

function buildGoals(category) {
  const goals = [];
  category.weak.slice(0, 2).forEach((s) => goals.push("تسلط بر " + s + " — ده تست زمان‌دار"));
  if (category.strong[0]) goals.push("حفظ روند " + category.strong[0] + " — یک آزمون مرور");
  if (!goals.length) goals.push("ثبات در برنامه — شش روز مطالعه‌ی پیوسته");
  goals.push("ثبت عملکرد روزانه در داشبورد");
  return goals;
}

export function generatePlan({ grades, answers = {}, detail = "متوسط" }) {
  const safeDetail = DETAIL_LEVELS.includes(detail) ? detail : "متوسط";
  const category = categorize({ grades, answers });
  const order = buildOrder(grades, category);
  const layout = periodLayout(safeDetail);

  const days = DAYS.map((day, i) => {
    const isLast = i === DAYS.length - 1;
    if (isLast && safeDetail !== "خلاصه") {
      return { day, blocks: [{ period: "all", type: "mock", subject: "هدف هفته" }] };
    }
    const blocks = layout.map((p, pi) => ({
      period: p.key,
      type: safeDetail === "خلاصه" ? "study" : p.type,
      subject: order[(i + pi * 2) % order.length],
    }));
    return { day, blocks };
  });

  return { category, detail: safeDetail, days, goals: buildGoals(category) };
}
