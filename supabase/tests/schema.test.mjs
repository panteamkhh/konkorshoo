import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const MIG = path.join(here, "..", "migrations");
const SEED = path.join(here, "..", "seed.sql");

const db = new PGlite();
let failed = 0;
const ok = (m) => console.log("  ok   " + m);
const bad = (m) => { failed++; console.log("  FAIL " + m); };
async function anti(label, fn) {
  try { await fn(); bad(label + " (expected error, got none)"); }
  catch { ok(label); }
}

for (const f of ["0001_core.sql", "0002_billing.sql", "0003_messaging_admin.sql", "0004_rls.sql"]) {
  await db.exec(fs.readFileSync(path.join(MIG, f), "utf8"));
  console.log("applied " + f);
}
await db.exec(fs.readFileSync(SEED, "utf8"));
console.log("applied seed");

const tc = await db.query("select count(*)::int c from information_schema.tables where table_schema='public'");
if (tc.rows[0].c >= 17) ok("all core tables created (" + tc.rows[0].c + ")"); else bad("missing tables");
const pl = await db.query("select count(*)::int c from subscription_plans");
const su = await db.query("select count(*)::int c from subjects");
if (pl.rows[0].c === 2) ok("2 plans seeded"); else bad("plans seed wrong: " + pl.rows[0].c);
if (su.rows[0].c >= 20) ok(su.rows[0].c + " subjects seeded"); else bad("subjects seed low: " + su.rows[0].c);

const u1 = (await db.query("insert into users(phone) values ('+989120000001') returning id")).rows[0].id;
const u2 = (await db.query("insert into users(phone) values ('+989120000002') returning id")).rows[0].id;
const u3 = (await db.query("insert into users(phone) values ('+989120000003') returning id")).rows[0].id;
await anti("duplicate phone rejected", () => db.query("insert into users(phone) values ('+989120000001')"));

const p1 = (await db.query("insert into student_profiles(user_id, full_name, kind) values ($1,'سارا','school') returning id", [u1])).rows[0].id;
await db.query("insert into student_profiles(user_id, full_name, kind) values ($1,'علی','university')", [u2]);
ok("profiles created for both users");

const sid = (await db.query("select id from subjects limit 1")).rows[0].id;
await db.query("insert into grades(student_id, subject_id, score, term) values ($1,$2,18,'t1')", [p1, sid]);
await anti("duplicate grade (student,subject,term) rejected", () =>
  db.query("insert into grades(student_id, subject_id, score, term) values ($1,$2,19,'t1')", [p1, sid]));
await anti("grade score > 20 rejected", () =>
  db.query("insert into grades(student_id, subject_id, score, term) values ($1,$2,25,'t2')", [p1, sid]));
await anti("grade with invalid subject FK rejected", () =>
  db.query("insert into grades(student_id, subject_id, score) values ($1, gen_random_uuid(), 10)", [p1]));

await db.query("insert into payments(student_id, plan_code, amount_toman, authority, idempotency_key) values ($1,'student',99000,'AUTH1','IDEM1')", [p1]);
await anti("duplicate gateway authority rejected", () =>
  db.query("insert into payments(student_id, plan_code, amount_toman, authority, idempotency_key) values ($1,'student',99000,'AUTH1','IDEM2')", [p1]));
await anti("duplicate idempotency_key rejected", () =>
  db.query("insert into payments(student_id, plan_code, amount_toman, authority, idempotency_key) values ($1,'student',99000,'AUTH2','IDEM1')", [p1]));
await anti("subscription ends_at before starts_at rejected", () =>
  db.query("insert into subscriptions(student_id, plan_code, status, starts_at, ends_at) values ($1,'student','active', now(), now()-interval '1 day')", [p1]));

// RLS is bypassed by superusers; test as a non-superuser role with granted privileges.
await db.exec("create role app_role;");
await db.exec("grant usage on schema public to app_role;");
await db.exec("grant select, insert, update, delete on all tables in schema public to app_role;");
await db.exec("set role app_role;");
await db.query("select set_config('app.user_id', $1, false)", [u1]);
const s1 = await db.query("select count(*)::int c from student_profiles");
if (s1.rows[0].c === 1) ok("RLS: user1 sees only own profile"); else bad("RLS user1 sees " + s1.rows[0].c);
await db.query("select set_config('app.user_id', $1, false)", [u2]);
const s2 = await db.query("select count(*)::int c from student_profiles");
if (s2.rows[0].c === 1) ok("RLS: user2 sees only own profile"); else bad("RLS user2 sees " + s2.rows[0].c);
await db.query("select set_config('app.user_id', $1, false)", [u1]);
await anti("RLS: cross-user profile insert blocked", () =>
  db.query("insert into student_profiles(user_id, full_name, kind) values ($1,'intruder','school')", [u3]));
await db.exec("reset role;");

console.log(failed === 0 ? "\nALL CHECKS PASSED" : "\n" + failed + " CHECK(S) FAILED");
process.exit(failed === 0 ? 0 : 1);
