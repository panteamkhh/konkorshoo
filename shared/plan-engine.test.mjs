import test from "node:test";
import assert from "node:assert/strict";
import { categorize, generatePlan, DAYS, DETAIL_LEVELS } from "./plan-engine.mjs";

const grades = { "ریاضی": 11, "فیزیک": 12, "شیمی": 16, "ادبیات": 18 };

test("categorize detects organized, weak and strong", () => {
  const r = categorize({ grades, answers: { q1: "a", q2: "a", q3: "b", q4: "a" } });
  assert.equal(r.code, "organized");
  assert.ok(r.avg > 0);
  assert.deepEqual([...r.weak].sort(), ["فیزیک", "ریاضی"].sort());
  assert.deepEqual([...r.strong].sort(), ["ادبیات", "شیمی"].sort());
});

test("categorize maps competitive / starter / explorer", () => {
  assert.equal(categorize({ grades, answers: { q2: "b" } }).code, "competitive");
  assert.equal(categorize({ grades, answers: { q3: "a" } }).code, "starter");
  assert.equal(categorize({ grades, answers: { q1: "c", q2: "a", q3: "b" } }).code, "explorer");
});

test("summary plan has one block per day (7 days)", () => {
  const p = generatePlan({ grades, answers: {}, detail: "خلاصه" });
  assert.equal(p.days.length, 7);
  p.days.forEach((d) => assert.equal(d.blocks.length, 1));
  assert.equal(p.days[6].blocks[0].type, "study");
});

test("medium plan: 2 blocks days 0-5, Friday is mock", () => {
  const p = generatePlan({ grades, answers: {}, detail: "متوسط" });
  for (let i = 0; i < 6; i++) assert.equal(p.days[i].blocks.length, 2);
  assert.equal(p.days[6].blocks.length, 1);
  assert.equal(p.days[6].blocks[0].type, "mock");
});

test("detailed plan: 3 blocks days 0-5, Friday is mock", () => {
  const p = generatePlan({ grades, answers: {}, detail: "دقیق" });
  for (let i = 0; i < 6; i++) assert.equal(p.days[i].blocks.length, 3);
  assert.equal(p.days[6].blocks[0].type, "mock");
});

test("goals are produced and include dashboard action", () => {
  const p = generatePlan({ grades, answers: {}, detail: "متوسط" });
  assert.ok(p.goals.length >= 2);
  assert.ok(p.goals.some((g) => g.includes("داشبورد")));
  assert.ok(p.goals.some((g) => g.includes("ریاضی") || g.includes("فیزیک")));
});

test("deterministic output for identical inputs", () => {
  const a = generatePlan({ grades, answers: { q1: "a" }, detail: "دقیق" });
  const b = generatePlan({ grades, answers: { q1: "a" }, detail: "دقیق" });
  assert.deepEqual(a, b);
});

test("handles empty grades gracefully", () => {
  const p = generatePlan({ grades: {}, answers: {}, detail: "متوسط" });
  assert.equal(p.days.length, 7);
  assert.ok(p.days[0].blocks.length >= 1);
});

test("invalid detail falls back to medium", () => {
  const p = generatePlan({ grades, answers: {}, detail: "نامعتبر" });
  assert.equal(p.detail, "متوسط");
  assert.deepEqual(DETAIL_LEVELS, ["خلاصه", "متوسط", "دقیق"]);
  assert.equal(DAYS.length, 7);
});
