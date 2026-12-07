# ۶) فهرست جداول + ۷) Data Dictionary + ۸) روابط و Constraints

> ⚠️ جداول مخصوص **دانشجو** (واحد/ترم/ارائه درس/تکلیف/کارنامه‌ی ترم) در `08-university-inclusion.md` آمده‌اند و به همین Data Dictionary افزوده می‌شوند.

## 6.0 قراردادها (Naming / PK / Audit)

- **نام جدول:** جمع و `snake_case` (مثلاً `student_scores`). **نام ستون:** `snake_case`.
- **کلید اصلی:** `id uuid` با `default gen_random_uuid()` (پایدار، مستقل از داده).
- **کلید طبیعی/یکتا:** برای شناسه‌های انسانی (مثل `users.phone`, `subscription_plans.plan_code`).
- **ستون‌های استاندارد:** `created_at`, `updated_at` (ترigger `set_updated_at`). حذف نرم: `deleted_at` فقط روی موجودیت‌های کاربرمحور.
- **کلید خارجی:** `<entity>_id` با FK اجباری. برای داده‌ی مالی/آدیت حذف آبشاری نداریم (Retain)، برای داده‌ی وابسته‌ی دانش‌آموز `on delete cascade`.
- **Tag پیاده‌سازی:** 🟢 MVP، 🟡 فاز۲، 🔴 فاز۳.

> با توجه به هشدار شما، جداول بدون نیاز واقعی ساخته نمی‌شوند؛ هر ردیف با Tag مشخص شده که در کدام فاز لازم است.

## 6.1 فهرست جداول به تفکیک گروه

### A. Identity & Access
| جدول | کاربرد | Tag |
|---|---|---|
| `users` | هویت پایه (شماره/نقش/وضعیت) | 🟢 |
| `user_sessions` | نشست‌ها/توکن‌های فعال و ابطال | 🟢 |
| `roles` / `permissions` / `role_permissions` / `user_roles` | RBAC کامل | 🟡 (MVP: enum روی `users.role`) |
| `student_profiles` | پروفایل دانش‌آموز | 🟢 |
| `parent_profiles` | پروفایل والد | 🟢 |
| `counselor_profiles` | پروفایل مشاور | 🟡 |
| `schools` / `school_memberships` | مدرسه و عضویت | 🟡 |
| `student_parent_relationships` | نسبت والد↔دانش‌آموز + وضعیت تأیید | 🟢 |
| `student_consents` | رضایت‌نامه‌ها و دامنه | 🟢 |
| `access_permissions` | مجوز دسترسی دامنه‌دار (والد/مدرسه/مشاور) | 🟢 |

### B. Academic Structure
| جدول | کاربرد | Tag |
|---|---|---|
| `education_levels` | ابتدایی/متوسطه۱/متوسطه۲ | 🟡 |
| `grades` | پایه (دهم/یازدهم/…) | 🟡 |
| `academic_branches` | رشته (ریاضی/تجربی/انسانی) | 🟡 |
| `academic_years` | سال تحصیلی (۱۴۰۵-۱۴۰۶) | 🟡 |
| `subjects` | درس (MVP: تخت؛ فاز۲: درخت) | 🟢 |
| `books` / `book_versions` | کتاب و نسخه‌ی سال‌دار | 🟡 |
| `chapters` / `topics` / `learning_objectives` / `exercises` | سلسله‌مراتب محتوا | 🟡 |

### C. Student Academic Data
| جدول | کاربرد | Tag |
|---|---|---|
| `student_academic_profiles` | پایه/رشته/مدرسه/سال/معدل | 🟢 |
| `student_subject_profiles` | وضعیت هر درس (قوت/ضعف/آمادگی) | 🟢 |
| `student_scores` | نمرات (معادل `grades` فعلی) | 🟢 |
| `student_topic_progress` | خوانده/باقی‌مانده در سطح مبحث | 🟡 |
| `student_weaknesses` | ضعف‌های تشخیص‌داده‌شده با دلیل | 🟢 |

### D. Goals & Habits
| جدول | کاربرد | Tag |
|---|---|---|
| `goals` | اهداف سلسله‌مراتبی | 🟢 |
| `goal_relationships` | اتصال هدف والد↔فرزند | 🟢 |
| `goal_tasks` | وظایف هدف | 🟢 |
| `subtasks` | زیرکار | 🟢 |
| `habits` / `habit_logs` | عادت و ثبت روزانه | 🟡 |

### E. Planning
| جدول | کاربرد | Tag |
|---|---|---|
| `availability` | زمان آزاد هفتگی | 🟢 |
| `fixed_schedules` | کلاس ثابت/فعالیت تکرارشونده | 🟢 |
| `classes` | کلاس با زمان | 🟢 |
| `exams` | امتحان/آزمون با تاریخ | 🟢 |
| `calendar_events` | رخدادهای تقویم | 🟡 |
| `plans` | برنامه‌ی هفتگی/ماهانه | 🟢 |
| `plan_days` | روزهای برنامه | 🟢 |
| `plan_tasks` | فعالیت‌های برنامه | 🟢 |
| `task_dependencies` | پیش‌نیاز فعالیت‌ها | 🟡 |
| `task_status_history` | تاریخچه‌ی وضعیت | 🟢 |
| `rescheduling_history` | تاریخچه‌ی جابه‌جایی | 🟢 |
| `planning_recommendations` | پیشنهادها + دلیل (NBA) | 🟢 |

### F. Content
| جدول | کاربرد | Tag |
|---|---|---|
| `contents` | مقاله/درس‌نامه/ویدیو | 🟢 |
| `content_categories` | دسته | 🟢 |
| `content_tags` / `content_tag_relationships` | برچسب | 🟡 |
| `content_audience` | مخاطب (پایه/رشته/نقش) | 🟢 |
| `content_progress` | پیشرفت مطالعه‌ی محتوا | 🟡 |

### G. Assessment
| جدول | کاربرد | Tag |
|---|---|---|
| `questions` | بانک سؤال | 🟢 |
| `question_options` | گزینه‌ها | 🟢 |
| `quizzes` | آزمون | 🟢 |
| `quiz_questions` | ترکیب آزمون | 🟢 |
| `quiz_attempts` | تلاش دانش‌آموز | 🟢 |
| `quiz_answers` | پاسخ هر سؤال | 🟢 |
| `error_categories` | انواع خطا (مرجع) | 🟢 |
| `student_errors` | خطای پاسخ با شواهد | 🟢 |
| `assessment_recommendations` | پیشنهاد پس از آزمون | 🟡 |

### H. Progress & Reports
| جدول | کاربرد | Tag |
|---|---|---|
| `study_sessions` | جلسه‌ی مطالعه‌ی واقعی | 🟢 |
| `daily_progress` | تجمیع روزانه | 🟢 |
| `weekly_reports` | گزارش هفتگی | 🟢 |
| `performance_metrics` | KPI دوره‌ای | 🟡 |
| `student_progress_snapshots` / `subject_progress_snapshots` | Snapshot تحلیلی | 🟡 |

### I. Family & Counseling
| جدول | کاربرد | Tag |
|---|---|---|
| `counseling_sessions` | جلسه‌ی مشاوره | 🟡 |
| `counselor_notes` | یادداشت مشاور | 🟡 |
| `family_reports` | گزارش برای خانواده | 🟡 |

### J. Subscription & System
| جدول | کاربرد | Tag |
|---|---|---|
| `subscription_plans` | پلن‌ها | 🟢 |
| `subscriptions` | اشتراک کاربر | 🟢 |
| `payments` | تراکنش‌ها | 🟢 |
| `notifications` / `notification_preferences` | اطلاع‌رسانی | 🟢 |
| `planner_templates` | قالب برنامه | 🟡 |
| `themes` | تم‌ها | 🟢 |
| `audit_logs` | ثبت فعالیت حساس | 🟢 |
| `system_settings` | تنظیمات کلید-مقدار | 🟢 |

---

## 7. Data Dictionary (جداول کلیدی)

> ستون‌های استاندارد `created_at timestamptz not null default now()` و (در صورت تغییرپذیری) `updated_at` در جدول‌ها تکرار نشده‌اند. `nullable` پیش‌فرض «بله» است مگر خلافش ذکر شود.

### 7.1 users
| ستون | نوع | کلید | null | توضیح |
|---|---|---|---|---|
| id | uuid | PK | no | شناسه |
| phone | text | UK | no | E.164 مثل `+98912...` |
| role | user_role enum | | no | `student/parent/…/admin` (MVP) |
| status | user_status enum | | no | `active/blocked` |
| last_login_at | timestamptz | | yes | آخرین ورود |
| deleted_at | timestamptz | | yes | حذف نرم |
| created_at / updated_at | timestamptz | | no | |

### 7.2 user_sessions
| ستون | نوع | کلید | null | توضیح |
|---|---|---|---|---|
| id | uuid | PK | no | |
| user_id | uuid | FK→users | no | |
| token_hash | text | UK | no | هش توکن/Refresh |
| user_agent / ip | text | | yes | |
| expires_at | timestamptz | | no | |
| revoked_at | timestamptz | | yes | ابطال |
| created_at | timestamptz | | no | |

### 7.3 student_profiles
| ستون | نوع | کلید | null | توضیح |
|---|---|---|---|---|
| id | uuid | PK | no | |
| user_id | uuid | FK→users UK | no | ۱:۱ |
| full_name | text | | yes | |
| kind | student_kind enum | | no | `school/university` |
| birth_year | integer | | yes | برای سن/رضایت والد |
| gender | gender_kind | | no | default `unspecified` |
| theme | text | | no | default `orange` |
| guardian_consent_at | timestamptz | | yes | لازم برای زیر ۱۸ |
| deleted_at | timestamptz | | yes | |

### 7.4 parent_profiles / counselor_profiles
| ستون | نوع | کلید | null | توضیح |
|---|---|---|---|---|
| id | uuid | PK | no | |
| user_id | uuid | FK→users UK | no | |
| full_name | text | | yes | |
| relation | text | | yes | پدر/مادر/سرپرست (والد) |
| specialty | text | | yes | (مشاور) |
| license_no | text | | yes | (مشاور، اختیاری) |

### 7.5 schools / school_memberships
| ستون | نوع | کلید | null | توضیح |
|---|---|---|---|---|
| schools.id | uuid | PK | no | |
| schools.name | text | | no | |
| schools.city | text | | yes | |
| school_memberships.id | uuid | PK | no | |
| school_memberships.school_id | uuid | FK→schools | no | |
| school_memberships.user_id | uuid | FK→users | no | |
| school_memberships.role | text | | no | manager/vice/teacher |
| unique | (school_id,user_id) | UK | no | |

### 7.6 student_parent_relationships
| ستون | نوع | کلید | null | توضیح |
|---|---|---|---|---|
| id | uuid | PK | no | |
| student_id | uuid | FK→student_profiles | no | |
| parent_id | uuid | FK→parent_profiles | no | |
| status | text | | no | pending/approved/rejected |
| unique | (student_id,parent_id) | UK | no | |
| approved_at | timestamptz | | yes | |

### 7.7 student_consents
| ستون | نوع | کلید | null | توضیح |
|---|---|---|---|---|
| id | uuid | PK | no | |
| student_id | uuid | FK | no | |
| grantee_user_id | uuid | FK→users | no | والد/مشاور/مدرسه |
| scope | jsonb | | no | دامنه (مثلاً گزارش هفتگی، بدون نمره خام) |
| granted_at / expires_at | timestamptz | | yes | |
| revoked_at | timestamptz | | yes | |

### 7.8 access_permissions
| ستون | نوع | کلید | null | توضیح |
|---|---|---|---|---|
| id | uuid | PK | no | |
| grantee_user_id | uuid | FK→users | no | |
| student_id | uuid | FK→student_profiles | no | |
| scope | text | | no | read_report/read_plan/… |
| expires_at | timestamptz | | yes | |

### 7.9 subjects (MVP تخت)
| ستون | نوع | کلید | null | توضیح |
|---|---|---|---|---|
| id | uuid | PK | no | |
| name | text | UK(با domain,field) | no | |
| domain | student_kind | | no | school/university |
| field | text | | yes | رشته |

### 7.10 student_academic_profiles
| ستون | نوع | کلید | null | توضیح |
|---|---|---|---|---|
| id | uuid | PK | no | |
| student_id | uuid | FK UK | no | |
| education_level / grade / branch | text/uuid | | yes | سازگار با درخت آموزشی |
| school_name | text | | yes | |
| academic_year | text | | yes | |
| gpa | numeric(4,2) | | yes | 0..20 |
| goal | text | | yes | هدف تحصیلی |

### 7.11 student_subject_profiles
| ستون | نوع | کلید | null | توضیح |
|---|---|---|---|---|
| id | uuid | PK | no | |
| student_id | uuid | FK | no | |
| subject_id | uuid | FK→subjects | no | |
| strength | numeric(4,2) | | yes | 0..20 |
| readiness | text | | yes | low/medium/high |
| unique | (student_id,subject_id) | UK | | |

### 7.12 student_scores (نمرات)
| ستون | نوع | کلید | null | توضیح |
|---|---|---|---|---|
| id | uuid | PK | no | |
| student_id | uuid | FK | no | |
| subject_id | uuid | FK | no | |
| score | numeric(4,2) | | no | CHECK 0..20 |
| term | text | | no | |
| unique | (student_id,subject_id,term) | UK | | |

### 7.13 student_weaknesses
| ستون | نوع | کلید | null | توضیح |
|---|---|---|---|---|
| id | uuid | PK | no | |
| student_id | uuid | FK | no | |
| subject_id / topic_id | uuid | FK | yes | |
| severity | smallint | | no | 1..5 |
| evidence | jsonb | | yes | دلیل/شواهد |
| detected_at | timestamptz | | no | |

### 7.14 goals
| ستون | نوع | کلید | null | توضیح |
|---|---|---|---|---|
| id | uuid | PK | no | |
| student_id | uuid | FK | no | |
| parent_goal_id | uuid | FK→goals | yes | سلسله‌مراتب |
| level | text | | no | long/year/month/week/daily |
| title / description | text | | no/yes | |
| subject_id / topic_id | uuid | FK | yes | ارتباط درسی |
| priority | smallint | | no | 1..5 |
| start_date / due_date | date | | yes | |
| status | text | | no | not_started/in_progress/done/…
| progress | smallint | | no | 0..100 default 0 |

### 7.15 goal_tasks / subtasks
| ستون | نوع | کلید | null | توضیح |
|---|---|---|---|---|
| goal_tasks.id | uuid | PK | no | |
| goal_id | uuid | FK→goals | no | |
| title | text | | no | |
| status | text | | no | |
| due_date | date | | yes | |
| subtasks.id | uuid | PK | no | |
| task_id | uuid | FK→goal_tasks | no | |
| title / done | text/bool | | | |

### 7.16 availability / fixed_schedules / classes / exams
| جدول | ستون‌های کلیدی |
|---|---|
| availability | id, student_id FK, day_of_week smallint, start_time time, end_time time |
| fixed_schedules | id, student_id FK, title, day_of_week, start_time, end_time |
| classes | id, student_id FK, title, day_of_week, start_time, end_time, location |
| exams | id, student_id FK, subject_id FK, title, exam_date date, kind |

### 7.17 plans
| ستون | نوع | کلید | null | توضیح |
|---|---|---|---|---|
| id | uuid | PK | no | |
| student_id | uuid | FK | no | |
| week_start | date | UK(با student_id) | no | |
| state | plan_state | | no | draft/active/archived |
| template_id | uuid | FK→planner_templates | yes | |
| generated_from | jsonb | | no | snapshot ورودی‌ها |

### 7.18 plan_days
| ستون | نوع | کلید | null | توضیح |
|---|---|---|---|---|
| id | uuid | PK | no | |
| plan_id | uuid | FK→plans | no | |
| day_of_week | smallint | | no | 0..6 |
| unique | (plan_id,day_of_week) | UK | | |

### 7.19 plan_tasks
| ستون | نوع | کلید | null | توضیح |
|---|---|---|---|---|
| id | uuid | PK | no | |
| plan_day_id | uuid | FK→plan_days | no | |
| subject_id / topic_id | uuid | FK | yes | |
| goal_task_id | uuid | FK→goal_tasks | yes | اتصال به هدف |
| kind | activity_kind | | no | study/test/review/rest/mock/exam |
| start_at / end_at | timestamptz | | yes | |
| planned_minutes | integer | | yes | |
| status | text | | no | planned/done/missed/rescheduled |
| priority | smallint | | no | |

### 7.20 task_status_history / rescheduling_history
| جدول | ستون‌های کلیدی |
|---|---|
| task_status_history | id, plan_task_id FK, from_status, to_status, changed_by FK users, changed_at, reason |
| rescheduling_history | id, plan_task_id FK, from_start, to_start, reason, created_at |

### 7.21 planning_recommendations (Next Best Action)
| ستون | نوع | کلید | null | توضیح |
|---|---|---|---|---|
| id | uuid | PK | no | |
| student_id | uuid | FK | no | |
| plan_task_id | uuid | FK | yes | پیشنهاد مرتبط |
| kind | text | | no | nba/review/move/replan |
| title | text | | no | |
| reasons | jsonb | | no | فهرست دلایل قابل‌نمایش |
| score | numeric(5,2) | | no | امتیاز اولویت |
| status | text | | no | suggested/accepted/dismissed |
| created_at | timestamptz | | no | |

### 7.22 study_sessions
| ستون | نوع | کلید | null | توضیح |
|---|---|---|---|---|
| id | uuid | PK | no | |
| student_id | uuid | FK | no | |
| subject_id / topic_id | uuid | FK | yes | |
| plan_task_id | uuid | FK | yes | |
| started_at / ended_at | timestamptz | | no | |
| minutes | integer | | no | CHECK ≥0 |
| source | text | | no | manual/timer |

### 7.23 daily_progress
| ستون | نوع | کلید | null | توضیح |
|---|---|---|---|---|
| id | uuid | PK | no | |
| student_id | uuid | FK | no | |
| day | date | UK(student_id,day) | no | |
| planned_tasks / completed_tasks | integer | | no | |
| study_minutes | integer | | no | |
| completion_rate | numeric(5,2) | | no | 0..100 |

### 7.24 weekly_reports
| ستون | نوع | کلید | null | توضیح |
|---|---|---|---|---|
| id | uuid | PK | no | |
| student_id | uuid | FK | no | |
| week_start | date | UK(student_id,week_start) | no | |
| metrics | jsonb | | no | KPIهای هفته |
| strengths / weaknesses | jsonb | | yes | |
| next_week_suggestions | jsonb | | yes | |
| generated_at | timestamptz | | no | |

### 7.25 contents
| ستون | نوع | کلید | null | توضیح |
|---|---|---|---|---|
| id | uuid | PK | no | |
| category_id | uuid | FK→content_categories | yes | |
| title / body | text | | no | |
| type | text | | no | article/lesson/video/tip |
| status | text | | no | draft/published |
| author_user_id | uuid | FK→users | yes | |

### 7.26 quizzes / questions / question_options
| جدول | ستون‌های کلیدی |
|---|---|
| quizzes | id, title, kind (daily/weekly/topic/mock/custom), subject_id FK, created_by FK |
| questions | id, subject_id FK, topic_id FK, difficulty smallint, correct_option_id FK, body text |
| question_options | id, question_id FK, label, is_correct bool |
| quiz_questions | id, quiz_id FK, question_id FK, ord smallint, UNIQUE(quiz_id,question_id) |

### 7.27 quiz_attempts / quiz_answers
| ستون | نوع | کلید | null | توضیح |
|---|---|---|---|---|
| quiz_attempts.id | uuid | PK | no | |
| quiz_attempts.student_id | uuid | FK | no | |
| quiz_attempts.quiz_id | uuid | FK | no | |
| score | numeric(5,2) | | no | |
| correct_count / wrong_count / unanswered_count | integer | | no | |
| started_at / submitted_at | timestamptz | | | |
| quiz_answers.id | uuid | PK | no | |
| quiz_answers.attempt_id | uuid | FK→quiz_attempts | no | |
| quiz_answers.question_id | uuid | FK→questions | no | |
| selected_option_id | uuid | FK | yes | نزده = null |
| is_correct | boolean | | no | |
| response_ms | integer | | yes | |

### 7.28 error_categories / student_errors
| جدول | ستون‌های کلیدی |
|---|---|
| error_categories | id, key (conceptual/careless/forget/time/skill/method/other), label |
| student_errors | id, quiz_answer_id FK, error_category_id FK, evidence jsonb, self_reported bool, created_at |

### 7.29 subscription_plans / subscriptions / payments
| جدول | ستون‌های کلیدی |
|---|---|
| subscription_plans | plan_code PK, name, tier, price_toman int, duration_days int, features jsonb, is_active, sort_order |
| subscriptions | id PK, student_id FK, plan_code FK, status (pending/active/expired/canceled), starts_at, ends_at |
| payments | id PK, student_id FK, plan_code FK, amount_toman int, gateway, authority UK, ref_id, status (created/paid/verified/failed/refunded), idempotency_key UK, verified_at |

### 7.30 notifications / audit_logs / system_settings
| جدول | ستون‌های کلیدی |
|---|---|
| notifications | id PK, user_id FK, channel, template, payload jsonb, status (queued/sent/failed), error, sent_at |
| audit_logs | id PK, actor_user_id FK, action, entity, entity_id, meta jsonb, ip, created_at (append-only) |
| system_settings | key text PK, value jsonb, updated_at |

---

## 8. روابط، Constraints، Indexing، Soft-delete، Retention

### 8.1 قواعد اعتبارسنجی نمونه (CHECK)
| محدودیت | جدول | قاعده |
|---|---|---|
| نمره | student_scores | `score BETWEEN 0 AND 20` |
| معدل | student_academic_profiles | `gpa BETWEEN 0 AND 20` |
| درصد | goals.daily_progress | `progress BETWEEN 0 AND 100` |
| بازه | availability/classes | `end_time > start_time` |
| اشتراک | subscriptions | `ends_at IS NULL OR starts_at IS NULL OR ends_at > starts_at` |
| مبلغ | payments | `amount_toman >= 0` |
| مدت | plan_tasks/study_sessions | `planned_minutes/minute >= 0` |

### 8.2 یکتایی مهم (UNIQUE)
- `users.phone`
- `student_profiles.user_id` ({۱:۱})
- `student_scores(student_id,subject_id,term)`
- `student_subject_profiles(student_id,subject_id)`
- `teacher/student relationships(student_id,parent_id)` و `(school_id,user_id)`
- `plans(student_id,week_start)`، `plan_days(plan_id,day_of_week)`
- `daily_progress(student_id,day)`، `weekly_reports(student_id,week_start)`
- `payments.authority`، `payments.idempotency_key`
- `quiz_questions(quiz_id,question_id)`

### 8.3 ایندکس‌های کلیدی
- همه‌ی FKها ایندکس می‌شوند (به‌ویژه `*_student_id`، `plan_id`، `quiz_attempt_id`).
- تاریخ‌محورها: `study_sessions(student_id, started_at desc)`، `notifications(user_id, created_at desc)`، `audit_logs(entity, entity_id)`.
- جست‌وجو: ایندکس روی `users.phone`، و در صورت نیاز `pg_trgm` برای نام.
- ایندکس جزئی: `subscriptions(student_id, ends_at) WHERE status='active'`.

### 8.4 Soft-delete / History
- `deleted_at` روی `users` (و در صورت نیاز محتوا). **داده‌ی مالی هرگز سخت‌حذف نمی‌شود.**
- تاریخچه‌های الزامی: `task_status_history`, `rescheduling_history`, `audit_logs` (append-only).
- جداول Snapshot تحلیلی (`*_snapshots`) فقط-افزودنی.

### 8.5 تراکنش
- عملیات چندمرحله‌ای (پرداخت→فعال‌سازی اشتراک، ساخت برنامه→درج فعالیت‌ها، ثبت آزمون→پاسخ‌ها→خطاها) در یک `BEGIN…COMMIT`.
- Idempotency برای پرداخت (`payments.idempotency_key`, `authority`).

### 8.6 Retention / Privacy / Backup
- **رضایت والد** برای زیر ۱۸ سال اجباری (`guardian_consent_at`, `student_consents`).
- حذف حساب: ناشناس‌سازی PII + نگه‌داشت تجمیع مالی طبق سیاست.
- نگه‌داشت آدیت‌لاگ: حداقل ۱ سال (قابل تنظیم در `system_settings`).
- بکاپ: `pg_dump` روزانه + نگه‌داشت ۳۰ روزه در MVP؛ تست Restore فصلی.
- رمز/توکن: فقط هش ذخیره می‌شود؛ هیچ رمز خام یا توکن در لاگ.

> ادامه: خروجی‌های ۹ تا ۱۴ (Data Warehouse) در `05-datawarehouse.md`.
