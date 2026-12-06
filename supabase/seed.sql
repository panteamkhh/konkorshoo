-- seed.sql — idempotent reference data
insert into subscription_plans (plan_code, name, tier, price_toman, duration_days, features, sort_order) values
  ('student', 'همراه', 'plus', 99000, 30,
   '["برنامه هفتگی کامل","تحلیل ریزنمرات","نمونه‌سوال هفتگی","گزارش عملکرد","انتخاب تم"]'::jsonb, 1),
  ('student_plus', 'همراه ویژه', 'pro', 179000, 30,
   '["همه امکانات پلن همراه","مشاور شخصی و بازخورد هفتگی","تم‌های اختصاصی","اولویت پشتیبانی","آزمون‌های ارزیابی هدف"]'::jsonb, 2)
on conflict (plan_code) do update set
  name = excluded.name, tier = excluded.tier, price_toman = excluded.price_toman,
  duration_days = excluded.duration_days, features = excluded.features, sort_order = excluded.sort_order;

insert into subjects (name, domain, field) values
  ('حسابان','school','riazi'), ('هندسه','school','riazi'), ('آمار','school','riazi'),
  ('فیزیک','school','riazi'), ('شیمی','school','riazi'), ('ادبیات','school','riazi'),
  ('عربی','school','riazi'), ('زبان','school','riazi'),
  ('ریاضی','school','tajrobi'), ('زیست','school','tajrobi'), ('زمین‌شناسی','school','tajrobi'),
  ('اقتصاد','school','ensani'), ('جامعه‌شناسی','school','ensani'), ('فلسفه','school','ensani'), ('منطق','school','ensani'),
  ('ریاضی عمومی','university',null), ('آمار','university',null), ('زبان تخصصی','university',null),
  ('درس تخصصی یک','university',null), ('درس تخصصی دو','university',null), ('درس عمومی','university',null)
on conflict (name, domain, field) do nothing;
