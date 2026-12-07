# ۱) معماری کلان + ۲) ماژول‌ها + ۳) نقش‌ها و دسترسی‌ها

> ⚠️ مسیر **دانشجو** به‌طور کامل در `08-university-inclusion.md` اضافه شده (نقش‌های Professor/Advisor/Institution Manager، مدل آموزشی دانشگاه، برنامه‌ریزی ترم‌محور). مدرسه به مفهوم عام **institutions** تعمیم یافته است.

## ۱. معماری کلان سیستم

### ۱.۱ نمای زمینه (Context)

```mermaid
graph TB
  subgraph Clients["کلاینت‌ها"]
    W["Web (SPA فعلی → Next.js آینده)"]
    A["اپلیکیشن اندروید (آینده)"]
  end
  subgraph Edge["لبه"]
    API["API — Fastify/NestJS (TypeScript)"]
  end
  subgraph Core["هسته‌ی دامنه (Modular Monolith)"]
    AUTH["Auth & RBAC"]
    PROF["Profile & Personalization"]
    ACAD["Academic Structure"]
    GOAL["Goals & Habits"]
    PLAN["Planning Engine (Rules)"]
    NBA["Next Best Action"]
    ASSESS["Assessment & Errors"]
    REPORT["Progress & Analytics"]
    CONTENT["Learning Content"]
    BILL["Subscription & Payments"]
    MSG["Notifications / Telegram"]
    ADMIN["Admin & Audit"]
  end
  OLTP[("OLTP PostgreSQL")]
  DW[("Data Warehouse — Star Schema (schema: dw)")]
  EXT1["ZarinPal"]
  EXT2["Telegram Bot API"]
  EXT3["SMS / OTP Provider"]

  W --> API
  A --> API
  API --> AUTH & PROF & ACAD & GOAL & PLAN & NBA & ASSESS & REPORT & CONTENT & BILL & MSG & ADMIN
  Core --> OLTP
  OLTP -->|"ELT (batch)"| DW

  BILL --> EXT1
  MSG --> EXT2
  AUTH --> EXT3

  classDef client fill:#dbeafe,stroke:#1e40af,color:#1e3a8a;
  classDef api fill:#e0e7ff,stroke:#4338ca,color:#312e81;
  classDef core fill:#dcfce7,stroke:#15803d,color:#14532d;
  classDef store fill:#fef3c7,stroke:#b45309,color:#7c2d12;
  classDef ext fill:#f3e8ff,stroke:#7c3aed,color:#4c1d95;
  class W,A client
  class API api
  class AUTH,PROF,ACAD,GOAL,PLAN,NBA,ASSESS,REPORT,CONTENT,BILL,MSG,ADMIN core
  class OLTP,DW store
  class EXT1,EXT2,EXT3 ext
```

### ۱.۲ لایه‌ها

| لایه | مسئولیت | فناوری پیشنهادی |
|---|---|---|
| Presentation | وب و اپ موبایل، RTL، حالت‌های خطا/خالی | فعلاً HTML/CSS/JS؛ آینده React/Next.js |
| API / Edge | احراز هویت، اعتبارسنجی، محدودیت نرخ، مسیریابی | Fastify + TypeScript (یا NestJS) |
| Domain (Rules) | برنامه‌ریزی، اولویت‌بندی، تشخیص عقب‌افتادگی | توابع خالص + تست واحد |
| Recommendation | تحلیل عملکرد، پیشنهاد قدم بعدی/مرور | SQL + منطق دامنه |
| AI (آینده) | دستیار، توضیح طبیعی گزارش‌ها | سرویس LLM جدا و اختیاری |
| Persistence (OLTP) | منبع حقیقت عملیاتی | PostgreSQL + RLS |
| Analytics (OLAP) | گزارش/روند/مقایسه | Star Schema در schema `dw` |
| Integrations | پرداخت، تلگرام، SMS | ZarinPal, Bot API, SMS |

### ۱.۳ سه لایه‌ی هوشمندی (طبق خواسته)

- **Layer 1 — Rules Engine (MVP، شفاف و قابل تست):** زمان آزاد، اولویت، مهلت‌ها، ظرفیت روز، جابه‌جایی، تشخیص عقب‌افتادگی.
- **Layer 2 — Recommendation Engine:** درس‌های ضعیف، الگوهای افت، پیشنهاد مرور/تمرین/قدم بعدی (SQL + قواعد).
- **Layer 3 — AI (فاز ۳):** دستیار گفت‌وگو، توضیح گزارش، تحلیل پاسخ تشریحی. **هر توصیه باید دلیل قابل‌نمایش داشته باشد**؛ AI نباید جعبه‌سیاه تشخیص دهد.

### ۱.۴ اهداف غیرکارکردی

- ۱٬۰۰۰ کاربر فعال هم‌زمان‌محور روی یک VPS کوچک (۲vCPU/2GB) + Postgres همان سرور.
- p95 پاسخ API < ۳۰۰ms برای مسیرهای سنگین برنامه‌ریزی.
- بکاپ روزانه؛ RPO ≤ ۲۴h، RTO ≤ چند ساعت در MVP.
- OLAP هرگز روی مسیر درخواست کاربر اجرا نمی‌شود (جدا از OLTP).

---

## ۲. ماژول‌ها و ارتباط آن‌ها

| # | ماژول | مسئولیت | موجودیت‌های کلیدی | وابستگی |
|---|---|---|---|---|
| 01 | Landing & Marketing | معرفی، پلن‌ها، بلاگ، ثبت‌نام | contents(نوع marketing) | 02 |
| 02 | Auth & User Mgmt | OTP/ورود، نشست، RBAC، پروفایل پایه | users, user_roles, sessions | — |
| 03 | Student Profile & Personalization | مشخصات، سبک مطالعه، ترجیحات | student_profiles, study_preferences | 02 |
| 04 | Academic Management | درخت آموزشی، کتاب/فصل/مبحث، نمرات | education_levels…exercises, student_scores | 02,03 |
| 05 | Goal Management | اهداف سلسله‌مراتبی، وظایف، زیرکار | goals, goal_tasks, subtasks, habits | 03 |
| 06 | Smart Planning Engine | ساخت/تطبیق برنامه | availability, plans, plan_days, plan_tasks | 03,04,05 |
| 07 | Next Best Action | یک پیشنهاد اصلی + دلیل | planning_recommendations | 06 |
| 08 | Learning Content | مقالات، تکنیک‌ها، پیشنهاد محتوا | contents, content_* | 03 |
| 09 | Exams & Assessment | آزمون، پاسخ، خطا | quizzes, quiz_attempts, student_errors | 04 |
| 10 | Progress & Analytics | KPI، روند، مقایسه | study_sessions, weekly_reports, DW | 06,09 |
| 11 | Family & School Panel | نمای والد/مشاور/مدرسه با مجوز | relationships, consents, access_permissions | 03,10 |
| 12 | Subscription & Consultation | پلن، پرداخت، جلسات مشاوره | plans, subscriptions, payments, counseling_sessions | 02 |

```mermaid
graph LR
  M01["01 Landing"] --> M02["02 Auth/RBAC"]
  M02 --> M03["03 Profile"]
  M03 --> M04["04 Academic"]
  M03 --> M05["05 Goals"]
  M04 --> M06["06 Planning Engine"]
  M05 --> M06
  M03 --> M06
  M06 --> M07["07 Next Best Action"]
  M04 --> M09["09 Assessment"]
  M06 --> M10["10 Analytics"]
  M09 --> M10
  M08["08 Content"] --> M07
  M03 --> M11["11 Family/School"]
  M10 --> M11
  M12["12 Subscription"] --> M02
  M10 --> DW[("Data Warehouse")]
  classDef m fill:#dcfce7,stroke:#15803d;
  classDef k fill:#fef3c7,stroke:#b45309;
  class M01,M02,M03,M04,M05,M06,M07,M08,M09,M10,M11,M12 m
  class DW k
```

---

## ۳. نقش‌ها و دسترسی‌ها (RBAC + Scope + Consent)

### ۳.۱ مدل دسترسی

- **RBAC پایه:** `roles` ↔ `role_permissions` ↔ `permissions`، و `user_roles` (کاربر می‌تواند چند نقش داشته باشد).
- **Scope (دامنه):** دسترسی به یک مدرسه/کلاس/دانش‌آموز مشخص، در `school_memberships` و `access_permissions`.
- **Consent (رضایت):** والد/مدرسه فقط با رضایت و دامنه‌ی تعریف‌شده به داده‌ی دانش‌آموز دسترسی دارند (`student_consents`).
- اصل: **کمترین دسترسی**؛ داده‌ی حساس فقط با مجوز صریح.

```mermaid
graph TD
  U[users] --> UR[user_roles]
  UR --> R[roles]
  R --> RP[role_permissions]
  RP --> P[permissions]
  U --> SP[student_profiles]
  U --> PP[parent_profiles]
  U --> CP[counselor_profiles]
  U --> SM[school_memberships]
  PP --> SPR[student_parent_relationships]
  SP --> SPR
  SP --> SC[student_consents]
  SP --> AP[access_permissions]
  classDef id fill:#dbeafe,stroke:#1e40af;
  classDef acc fill:#f3e8ff,stroke:#7c3aed;
  class U,UR,R,RP,P id
  class SM,SPR,SC,AP acc
```

### ۳.۲ ماتریس قابلیت (خلاصه)

> ✅ کامل، ◐ محدود/دامنه‌دار، ✖ ندارد

| قابلیت | Student | Parent | Counselor | Teacher | School Mgr | Vice Principal | Admin | Super Admin |
|---|---|---|---|---|---|---|---|---|
| مشاهده‌ی برنامه‌ی خود | ✅ | ◐ (با رضایت) | ◐ (دانش‌آموزان تحت مشاوره) | ✖ | ◐ | ◐ | ✅ | ✅ |
| ثبت عملکرد/آزمون | ✅ | ✖ | ✖ | ◐ (نمره‌ی کلاس) | ✖ | ✖ | ◐ | ✅ |
| مشاهده‌ی گزارش فرزند | ◐(خود) | ✅(مجوز) | ◐ | ✖ | ◐(مدرسه) | ◐ | ✅ | ✅ |
| ساخت/ویرایش اهداف | ✅ | ✖ | ◐(پیشنهاد) | ✖ | ✖ | ✖ | ✅ | ✅ |
| مدیریت محتوای درسی | ✖ | ✖ | ✖ | ✅ | ✖ | ✖ | ✅ | ✅ |
| مدیریت مقاله/بلاگ | ✖ | ✖ | ✖ | ◐ | ✖ | ✖ | ✅ | ✅ |
| مدیریت کاربران | ✖ | ✖ | ✖ | ✖ | ◐(دانش‌آموزان مدرسه) | ◐ | ✅ | ✅ |
| مدیریت پلن/پرداخت | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✅ | ✅ |
| تنظیمات سیستم/نقش‌ها | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ◐ | ✅ |
| مشاهده‌ی آدیت‌لاگ | ✖ | ✖ | ✖ | ✖ | ✖ | ◐ | ✅ | ✅ |

### ۳.۳ طبقه‌بندی داده و مجوز

| طبقه | نمونه | چه کسی می‌بیند |
|---|---|---|
| عمومی | مقالات، پلن‌ها، معرفی | همه |
| شخصی | نام، شماره، مدرسه | خود کاربر، والد(رضایت)، ادمین |
| تحصیلی حساس | نمرات، خطاها، نقاط ضعف | دانش‌آموز، مشاور مجاز، والد(رضایت)، مدرسه(دامنه) |
| مالی | پرداخت/اشتراک | کاربر/والد پرداخت‌کننده، ادمین |
| امنیتی | نشست‌ها، آدیت، توکن‌ها | Super Admin؛ هرگز در لاگ عمومی |

### ۳.۴ جریان دسترسی مجاز (مثال)

1. والد درخواست اتصال به دانش‌آموز می‌دهد → `student_parent_relationships` در وضعیت `pending`.
2. دانش‌آموز/سرپرست تأیید می‌کند → `student_consents` ثبت می‌شود (دامنه: گزارش هفتگی، بدون جزئیات شخصی).
3. هر دسترسی والد از `access_permissions` عبور می‌کند؛ بدون مجوز فعال، رد می‌شود و در `audit_logs` ثبت می‌گردد.

> ادامه‌ی طراحی (فلوچارت‌ها، ERD، جداول، Data Dictionary، انبار داده، API، امنیت، MVP و Roadmap) در فایل‌های بعدی همین پوشه.
