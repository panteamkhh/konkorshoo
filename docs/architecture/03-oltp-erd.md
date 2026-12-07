# ۵) ERD دیتابیس عملیاتی (OLTP)

> ⚠️ موجودیت‌های مخصوص **دانشجو** (institutions, academic_programs, course_offerings, enrollments, assignments, term_summaries) در `08-university-inclusion.md` تعریف شده‌اند.

> این طراحی، اسکیمای پیاده‌شده‌ی فعلی (`users`, `student_profiles`, `grades`, `study_plans`, `subscriptions`, `payments`, `telegram_accounts`, `notifications`, `audit_logs`) را **بسط** می‌دهد و نام‌ها را سازگار نگه می‌دارد. برای خوانایی، فقط کلیدها و فیلدهای کلیدی هر موجودیت نمایش داده شده؛ ستون‌های کامل در «Data Dictionary» (فایل ۰۴).

## ۵.۱ ERD-1: هویت، دسترسی و خانواده

```mermaid
erDiagram
  USERS ||--o{ USER_ROLES : "دارد"
  ROLES ||--o{ USER_ROLES : "اعطا"
  ROLES ||--o{ ROLE_PERMISSIONS : "شامل"
  PERMISSIONS ||--o{ ROLE_PERMISSIONS : "در"
  USERS ||--o{ USER_SESSIONS : "نشست"
  USERS ||--o| STUDENT_PROFILES : "۱:۱"
  USERS ||--o| PARENT_PROFILES : "۱:۱"
  USERS ||--o| COUNSELOR_PROFILES : "۱:۱"
  SCHOOLS ||--o{ SCHOOL_MEMBERSHIPS : "دارد"
  USERS ||--o{ SCHOOL_MEMBERSHIPS : "عضو"
  STUDENT_PROFILES ||--o{ STUDENT_PARENT_RELATIONSHIPS : "فرزند"
  PARENT_PROFILES ||--o{ STUDENT_PARENT_RELATIONSHIPS : "والد"
  STUDENT_PROFILES ||--o{ STUDENT_CONSENTS : "رضایت"
  STUDENT_PROFILES ||--o{ ACCESS_PERMISSIONS : "مجوز"

  USERS {
    uuid id PK
    text phone UK
    text status
    timestamptz created_at
  }
  STUDENT_PROFILES {
    uuid id PK
    uuid user_id FK
    text full_name
    text kind
    int birth_year
    text theme
  }
  STUDENT_PARENT_RELATIONSHIPS {
    uuid id PK
    uuid student_id FK
    uuid parent_id FK
    text status
  }
  ACCESS_PERMISSIONS {
    uuid id PK
    uuid grantee_user_id FK
    uuid student_id FK
    text scope
    timestamptz expires_at
  }
```

## ۵.۲ ERD-2: ساختار آموزشی + داده‌ی تحصیلی دانش‌آموز

```mermaid
erDiagram
  EDUCATION_LEVELS ||--o{ GRADES : "سطح"
  GRADES ||--o{ ACADEMIC_BRANCHES : "پایه"
  ACADEMIC_BRANCHES ||--o{ SUBJECTS : "رشته"
  SUBJECTS ||--o{ BOOKS : "کتاب"
  BOOKS ||--o{ BOOK_VERSIONS : "نسخه"
  BOOK_VERSIONS ||--o{ CHAPTERS : "فصل"
  CHAPTERS ||--o{ TOPICS : "مبحث"
  TOPICS ||--o{ LEARNING_OBJECTIVES : "هدف یادگیری"
  LEARNING_OBJECTIVES ||--o{ EXERCISES : "تمرین"

  STUDENT_PROFILES ||--o| STUDENT_ACADEMIC_PROFILES : "پروفایل تحصیلی"
  STUDENT_ACADEMIC_PROFILES ||--o{ STUDENT_SUBJECT_PROFILES : "درس‌به‌درس"
  SUBJECTS ||--o{ STUDENT_SUBJECT_PROFILES : "درس"
  STUDENT_PROFILES ||--o{ STUDENT_SCORES : "نمره"
  SUBJECTS ||--o{ STUDENT_SCORES : "درس"
  STUDENT_PROFILES ||--o{ STUDENT_TOPIC_PROGRESS : "پیشرفت مبحث"
  TOPICS ||--o{ STUDENT_TOPIC_PROGRESS : "مبحث"
  STUDENT_PROFILES ||--o{ STUDENT_WEAKNESSES : "ضعف"
  TOPICS ||--o{ STUDENT_WEAKNESSES : "مبحث"

  BOOK_VERSIONS {
    uuid id PK
    uuid book_id FK
    uuid academic_year_id FK
    text version_label
  }
  STUDENT_SCORES {
    uuid id PK
    uuid student_id FK
    uuid subject_id FK
    numeric score
    text term
  }
```

## ۵.۳ ERD-3: اهداف، برنامه‌ریزی و ارزیابی

```mermaid
erDiagram
  STUDENT_PROFILES ||--o{ GOALS : "هدف"
  GOALS ||--o{ GOAL_RELATIONSHIPS : "والد/فرزند"
  GOALS ||--o{ GOAL_TASKS : "وظیفه"
  GOAL_TASKS ||--o{ SUBTASKS : "زیرکار"
  STUDENT_PROFILES ||--o{ HABITS : "عادت"
  HABITS ||--o{ HABIT_LOGS : "لاگ"

  STUDENT_PROFILES ||--o{ AVAILABILITY : "زمان آزاد"
  STUDENT_PROFILES ||--o{ FIXED_SCHEDULES : "برنامه ثابت"
  STUDENT_PROFILES ||--o{ CLASSES : "کلاس"
  STUDENT_PROFILES ||--o{ EXAMS : "امتحان"

  STUDENT_PROFILES ||--o{ PLANS : "برنامه"
  PLANS ||--o{ PLAN_DAYS : "روز"
  PLAN_DAYS ||--o{ PLAN_TASKS : "فعالیت"
  PLAN_TASKS ||--o{ TASK_DEPENDENCIES : "وابستگی"
  PLAN_TASKS ||--o{ TASK_STATUS_HISTORY : "تاریخچه وضعیت"
  PLAN_TASKS ||--o{ RESCHEDULING_HISTORY : "جابه‌جایی"
  STUDENT_PROFILES ||--o{ PLANNING_RECOMMENDATIONS : "پیشنهاد"

  SUBJECTS ||--o{ QUESTIONS : "سؤال"
  QUESTIONS ||--o{ QUESTION_OPTIONS : "گزینه"
  QUIZZES ||--o{ QUIZ_QUESTIONS : "شامل"
  QUESTIONS ||--o{ QUIZ_QUESTIONS : "در آزمون"
  STUDENT_PROFILES ||--o{ QUIZ_ATTEMPTS : "تلاش"
  QUIZZES ||--o{ QUIZ_ATTEMPTS : "آزمون"
  QUIZ_ATTEMPTS ||--o{ QUIZ_ANSWERS : "پاسخ"
  QUESTIONS ||--o{ QUIZ_ANSWERS : "سؤال"
  ERROR_CATEGORIES ||--o{ STUDENT_ERRORS : "نوع خطا"
  QUIZ_ANSWERS ||--o{ STUDENT_ERRORS : "خطای پاسخ"

  PLANS {
    uuid id PK
    uuid student_id FK
    date week_start
    text state
  }
  PLAN_TASKS {
    uuid id PK
    uuid plan_day_id FK
    uuid subject_id FK
    uuid topic_id FK
    timestamptz start_at
    timestamptz end_at
    text status
  }
  QUIZ_ATTEMPTS {
    uuid id PK
    uuid student_id FK
    uuid quiz_id FK
    numeric score
    int correct_count
    int wrong_count
    int unanswered_count
  }
```

## ۵.۴ ERD-4: محتوا، گزارش‌ها و اشتراک/سیستم

```mermaid
erDiagram
  CONTENT_CATEGORIES ||--o{ CONTENTS : "دسته"
  CONTENTS ||--o{ CONTENT_TAG_RELATIONSHIPS : "برچسب"
  CONTENT_TAGS ||--o{ CONTENT_TAG_RELATIONSHIPS : "برچسب"
  CONTENTS ||--o{ CONTENT_AUDIENCE : "مخاطب"
  CONTENTS ||--o{ CONTENT_PROGRESS : "پیشرفت"

  STUDENT_PROFILES ||--o{ STUDY_SESSIONS : "جلسه مطالعه"
  STUDENT_PROFILES ||--o{ DAILY_PROGRESS : "روزانه"
  STUDENT_PROFILES ||--o{ WEEKLY_REPORTS : "هفتگی"
  STUDENT_PROFILES ||--o{ STUDENT_PROGRESS_SNAPSHOTS : "اسنپ‌شات"
  SUBJECTS ||--o{ SUBJECT_PROGRESS_SNAPSHOTS : "درس"
  STUDENT_PROFILES ||--o{ PERFORMANCE_METRICS : "شاخص"

  STUDENT_PROFILES ||--o{ COUNSELING_SESSIONS : "جلسه مشاوره"
  COUNSELOR_PROFILES ||--o{ COUNSELING_SESSIONS : "مشاور"
  COUNSELING_SESSIONS ||--o{ COUNSELOR_NOTES : "یادداشت"
  STUDENT_PROFILES ||--o{ FAMILY_REPORTS : "گزارش خانواده"

  SUBSCRIPTION_PLANS ||--o{ SUBSCRIPTIONS : "فروش"
  STUDENT_PROFILES ||--o{ SUBSCRIPTIONS : "دارد"
  SUBSCRIPTION_PLANS ||--o{ PAYMENTS : "خرید"
  STUDENT_PROFILES ||--o{ PAYMENTS : "پرداخت"
  USERS ||--o{ NOTIFICATIONS : "اطلاع"
  USERS ||--o| NOTIFICATION_PREFERENCES : "تنظیمات"

  PLANNER_TEMPLATES ||--o{ PLANS : "قالب"
  THEMES ||--o{ STUDENT_PROFILES : "تم"
  USERS ||--o{ AUDIT_LOGS : "عامل"
  SYSTEM_SETTINGS {
    text key PK
    jsonb value
  }
```

## ۵.۵ نگاشت به اسکیمای فعلی

| طراحی جدید | معادل پیاده‌شده‌ی فعلی | توضیح |
|---|---|---|
| USERS / STUDENT_PROFILES | `users`, `student_profiles` | سازگار |
| STUDENT_SCORES | `grades` | تغییر نام برای شفافیت؛ نمره/ترم |
| SUBJECTS/BOOK_*/CHAPTERS/TOPICS | `subjects` (فقط سطح درس) | نیازمند بسط به درخت آموزشی |
| PLANS/PLAN_DAYS/PLAN_TASKS | `study_plans`, `study_plan_items` | بسط به روز/فعالیت/وابستگی |
| SUBSCRIPTIONS/PAYMENTS | موجود | سازگار |
| TELEGRAM/NOTIFICATIONS/AUDIT | موجود | سازگار |

> نکته: در MVP لازم نیست همه‌ی این موجودیت‌ها ساخته شوند؛ «فهرست حداقلی MVP» در فایل ۰۶ آمده است. جدول‌های بدون نیاز واقعی ساخته نمی‌شوند.
