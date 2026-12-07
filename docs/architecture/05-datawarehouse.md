# ۹) Data Warehouse + ۱۰) Star Schema + ۱۱) Grainها + ۱۲) Dimensionها + ۱۳) ETL/ELT + ۱۴) Metrics

> ⚠️ Fact/Dimension مخصوص **دانشجو** (Fact_Enrollment_Credit, Fact_Assignment, Fact_Term_Summary و ابعاد degree/program/institution) در `08-university-inclusion.md` تعریف شده‌اند.

## 9. معماری Data Warehouse

- **جدا از OLTP**: OLTP برای ثبت سریع روزمره؛ OLAP برای تحلیل سنگین. تحلیل هرگز روی مسیر درخواست کاربر اجرا نمی‌شود.
- **MVP ساده و کم‌هزینه**: همان PostgreSQL، اما **schema جدا `dw`** (اختیاری `stg` برای Staging). کافی برای تحلیل یک محصول تا ده‌هاهزار دانش‌آموز.
- **آینده**: در صورت حجم بالا، مهاجرت `dw` به DuckDB / ClickHouse / BigQuery؛ مدل ستاره‌ای و ETL تغییر نمی‌کند.
- **مدل‌سازی**: Star Schema با Factهای جدا برای هر فرآیند (بدون Fact همه‌کاره). Grain قبل از ستون‌ها تعیین می‌شود.
- **داده تحلیلی هرگز جای OLTP را نمی‌گیرد** و منبع حقیقت عملیاتی همان OLTP است.

```mermaid
graph LR
  OLTP[("OLTP (public)")] -->|"Extract (watermark updated_at)"| STG[("stg (staging)")]
  STG -->|"Clean + Validate"| XF[("Transform (SQL/dbt)")]
  XF -->|"Load (SCD/upsert)"| DW[("dw (star schema)")]
  DW --> MART1["Data Mart: Student Progress"]
  DW --> MART2["Data Mart: Exams"]
  DW --> MART3["Data Mart: Management"]
  MART1 & MART2 & MART3 --> BI["گزارش‌ها / Analytics API"]
  classDef o fill:#fef3c7,stroke:#b45309;
  classDef d fill:#dcfce7,stroke:#15803d;
  classDef m fill:#e0e7ff,stroke:#4338ca;
  class OLTP,STG,XF,DW o
  class MART1,MART2,MART3 m
```

## 10. Star Schema (Conceptual)

```mermaid
erDiagram
  DIM_DATE ||--o{ FACT_STUDY_SESSION : date_key
  DIM_STUDENT ||--o{ FACT_STUDY_SESSION : student_key
  DIM_SUBJECT ||--o{ FACT_STUDY_SESSION : subject_key
  DIM_PLAN ||--o{ FACT_STUDY_SESSION : plan_key

  DIM_DATE ||--o{ FACT_PLAN_PERFORMANCE : date_key
  DIM_STUDENT ||--o{ FACT_PLAN_PERFORMANCE : student_key
  DIM_PLAN ||--o{ FACT_PLAN_PERFORMANCE : plan_key
  DIM_SUBJECT ||--o{ FACT_PLAN_PERFORMANCE : subject_key

  DIM_DATE ||--o{ FACT_EXAM_RESULT : date_key
  DIM_STUDENT ||--o{ FACT_EXAM_RESULT : student_key
  DIM_EXAM ||--o{ FACT_EXAM_RESULT : exam_key
  DIM_SUBJECT ||--o{ FACT_EXAM_RESULT : subject_key

  DIM_DATE ||--o{ FACT_STUDENT_ERROR : date_key
  DIM_STUDENT ||--o{ FACT_STUDENT_ERROR : student_key
  DIM_TOPIC ||--o{ FACT_STUDENT_ERROR : topic_key
  DIM_ERROR_TYPE ||--o{ FACT_STUDENT_ERROR : error_type_key

  DIM_DATE ||--o{ FACT_GOAL_PROGRESS : date_key
  DIM_STUDENT ||--o{ FACT_GOAL_PROGRESS : student_key
  DIM_GOAL ||--o{ FACT_GOAL_PROGRESS : goal_key

  DIM_DATE ||--o{ FACT_CONTENT_ENGAGEMENT : date_key
  DIM_STUDENT ||--o{ FACT_CONTENT_ENGAGEMENT : student_key
  DIM_CONTENT ||--o{ FACT_CONTENT_ENGAGEMENT : content_key

  DIM_DATE ||--o{ FACT_DAILY_PROGRESS : date_key
  DIM_STUDENT ||--o{ FACT_DAILY_PROGRESS : student_key

  DIM_DATE ||--o{ FACT_WEEKLY_SNAPSHOT : week_date_key
  DIM_STUDENT ||--o{ FACT_WEEKLY_SNAPSHOT : student_key
```

> همه‌ی Factها از طریق `*_key` (surrogate) به Dimensionها وصل می‌شوند؛ نه مستقیم به OLTP ID. این کار از double counting و وابستگی به OLTP جلوگیری می‌کند.

## 11. Grain و Measures هر Fact Table

| Fact | Business Process | Grain (هر ردیف =) | PK | FKs | Measures (نوع) |
|---|---|---|---|---|---|
| Fact_Study_Session | جلسات مطالعه | یک جلسه‌ی مطالعه‌ی ثبت‌شده | session_key | date, student, subject, topic, plan | study_minutes (additive), break_minutes (additive), planned_minutes (additive) |
| Fact_Plan_Performance | اجرای برنامه | یک فعالیت برنامه‌ریزی‌شده در یک روز | plan_task_fact_key | date, student, plan, subject, topic | planned_min, actual_min (additive), completion_rate (non-additive→avg), delay_min (additive), completed_flag (count) |
| Fact_Exam_Result | نتیجه‌ی آزمون | یک تلاش آزمون برای یک دانش‌آموز | attempt_key | date, student, exam, subject | total_q, correct, wrong, unanswered (additive), score (avg), accuracy (non-additive), completion_sec (additive) |
| Fact_Student_Error | خطای پاسخ | یک خطای ثبت‌شده برای یک پاسخ | error_fact_key | date, student, topic, error_type, exam | error_count (additive=1), response_ms (additive), difficulty_score (avg) |
| Fact_Goal_Progress | پیشرفت هدف | وضعیت یک هدف در یک تاریخ | goal_fact_key | date, student, goal | progress_pct (semi-aditive: avg/last), completed_tasks, total_tasks (additive) |
| Fact_Content_Engagement | تعامل با محتوا | تعامل یک دانش‌آموز با یک محتوا | engagement_key | date, student, content | view_count (additive), completed_flag (count), engagement_min (additive) |
| Fact_Daily_Progress | وضعیت روزانه | یک روز از یک دانش‌آموز | daily_key | date, student | study_min (additive), completed_tasks, planned_tasks (additive), daily_completion_rate (non-additive) |
| Fact_Weekly_Snapshot | تجمیع هفتگی | یک دانش‌آموز در یک هفته | weekly_key | week_date, student | weekly_study_min, weekly_completion_rate (avg), avg_exam_score (avg), missed_tasks, goal_completion_rate (avg) |

**قواعد ضدِ Double Counting:**
- Fact_Weekly_Snapshot از Factهای روزانه **مشتق** می‌شود اما نباید هم‌زمان با آن‌ها جمع زده شود (هر کدام دانه‌ی متفاوت دارند).
- `completion_rate`, `accuracy`, `*_pct` **non-additive** هستند؛ فقط با میانگین/نسبت وزن‌دار تجمیع می‌شوند.

## 12. Dimension Tables و SCD

| Dimension | کلید | ویژگی‌های نمونه | SCD |
|---|---|---|---|
| Dim_Student | student_key | student_id, grade, branch, school, enrollment_date, status | **Type 2** (تغییر پایه/رشته/مدرسه → ردیف جدید با `valid_from/valid_to,is_current`) |
| Dim_Date | date_key | full_date, day, dow, week, month, quarter, year, academic_year | Type 0 (ثابت) |
| Dim_Subject | subject_key | subject_id, name, level, grade, branch | Type 1 (تغییر نام → overwrite) |
| Dim_Topic | topic_key | topic_id, name, chapter, subject_key, difficulty | Type 1 |
| Dim_Plan | plan_key | plan_id, type, template, method | Type 1 |
| Dim_Exam | exam_key | exam_id, type, name, category | Type 1 |
| Dim_Goal | goal_key | goal_id, type, priority, status | Type 1 (+ history در OLTP) |
| Dim_Content | content_key | content_id, category, type, difficulty | Type 1 |
| Dim_Error_Type | error_type_key | key, label, category | Type 0 |
| Dim_User_Role | role_key | role_name, access_level | Type 1 |

- **Type 2** روی `Dim_Student` الزامی است چون پایه/رشته/مدرسه در طول زمان تغییر می‌کند و تحلیل روند باید مقدار «در آن زمان» را حفظ کند.
- برای هر ردیف Type 2: `valid_from timestamptz`, `valid_to timestamptz NULL`, `is_current boolean`.
- کلیدهای طبیعی (`*_id`) به‌عنوان ستون‌های «Business Key» نگه داشته می‌شوند تا join به OLTP ممکن باشد.

## 13. ETL / ELT Pipeline

```text
OLTP → Extract (watermark) → stg → Clean/Transform → Validate → dw (SCD/facts) → Data Marts → BI
```

| موضوع | تصمیم MVP | آینده |
|---|---|---|
| زمان‌بندی | شبانه (cron) + درخواست دستی | جریان نزدیک‌به‌بلادرنگ |
| نوع بارگذاری | Full برای Dimهای کوچک؛ Incremental برای Factها بر پایه‌ی `updated_at`/`created_at` | CDC (Debezium) |
| حذف/اصلاح | Factها فقط-افزودنی؛ اصلاح از طریق منطق تکرارپذیر (idempotent upsert) | — |
| خطا | جدول `dw.etl_run_log` (شروع/پایان/شمارش) و `dw.etl_error` (ردیف مشکل‌دار) | هشدار خودکار |
| کیفیت داده | null-check کلیدها، یکتایی Business Key، بازه‌ی مقادیر، تطابق تعداد ردیف | تست dbt |
| تکراری‌ها | dedupe با Business Key + timestamp آخر | — |
| تاریخچه | SCD2 برای Dim_Student؛ Factها نگه‌داری تاریخی | — |

- **ابزار MVP**: اسکریپت SQL/Node زمان‌بندی‌شده (cron). **آینده**: dbt + Airflow.
- ETL کاملاً **جدا از API** است؛ شکست ETL روی تجربه‌ی کاربر اثر ندارد.

## 14. Metrics Catalog (شاخص‌ها)

| Metric | فرمول | Grain | ابعاد |
|---|---|---|---|
| Study Hours | `SUM(study_minutes)/60` | روز/هفته/ماه | student, subject, date |
| Plan Completion % | `SUM(actual_min)/NULLIF(SUM(planned_min),0)` | روز/هفته | student, subject |
| Task Adherence | `completed_tasks / planned_tasks` | روز/هفته | student, plan |
| Goal Completion % | `AVG(progress_pct)` | هفته/ماه | student, goal_type |
| Exam Accuracy | `correct/total_questions` | هر آزمون | student, subject |
| Avg Exam Score | `AVG(score)` | دوره | student, exam_type |
| Missed Tasks | `COUNT(status='missed')` | هفته | student, subject |
| Study Streak (days) | طولانی‌ترین توالی روزهای دارای جلسه | student | — |
| Weakness Trend | تغییر `severity` در زمان | مبحث | student, topic |
| Content Engagement | `SUM(engagement_min)` و `COUNT(completed)` | دوره | student, content |

**تعریف موفقیت MVP:** افزایش Adherence و Completion% بین هفته‌ها + کاهش Missed Tasks — نه فقط «ساعت مطالعه».

> ادامه: خروجی‌های ۱۵ تا ۱۷ (API، Frontend/Backend، انتشار بدون دامنه) در `06-api-frontend-deploy.md`.
