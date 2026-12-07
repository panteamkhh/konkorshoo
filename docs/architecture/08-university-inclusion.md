# ۰۸) افزودن مسیر دانشجو (University / Higher Education)

> تکمیل طراحی: سیستم باید هم **دانش‌آموز (ابتدایی تا کنکور)** و هم **دانشجو (کارشناسی/ارشد/دکتری)** را پشتیبانی کند. این سند مسیر دانشجو را به تمام لایه‌ها اضافه می‌کند و به فایل‌های ۰۱–۰۶ ارجاع می‌دهد.

## 8.0 اصل طراحی: یک مدل، دو مسیر

- موجودیت‌های مشترک (کاربر، پروفایل، اهداف، برنامه، آزمون، گزارش، اشتراک، اعلان) را **تعمیم** می‌دهیم.
- تفاوت‌ها با یک صفت `kind` (`school` | `university`) و موجودیت‌های مخصوص دانشگاه مدیریت می‌شوند.
- «مدرسه» به مفهوم عام **`institutions`** (مدرسه/دانشگاه/دانشکده) تعمیم داده می‌شود.
- حریم خصوصی: دانشجوی بزرگسال به‌طور پیش‌فرض **بدون دسترسی والد**؛ دسترسی فقط با رضایت خودِ دانشجو.

## 8.1 نقش‌ها و دسترسی (تکمیل بخش ۳ فایل ۰۱)

| نقش قبلی | تعمیم برای دانشگاه |
|---|---|
| Teacher | **Professor / TA** (استاد و دستیار) |
| Counselor | **Academic Advisor** (استاد راهنما/مشاور تحصیلی) |
| School Manager | **Institution / Department Manager** |
| Parent | برای دانشجوی زیر ۱۸ یا با رضایت؛ پیش‌فرض برای بزرگسال: خاموش |

- ماتریس دسترسی همان RBAC + Scope + Consent است؛ Scope برای دانشگاه بر پایه‌ی `program/department` و «دانشجویان تحت راهنمایی».

## 8.2 مدل آموزشی تعمیم‌یافته (ERD)

```mermaid
erDiagram
  INSTITUTIONS ||--o{ ACADEMIC_PROGRAMS : "دارد"
  ACADEMIC_PROGRAMS ||--o{ SUBJECTS : "درس/واحد"
  ACADEMIC_PROGRAMS ||--o{ STUDENT_PROFILES : "رشته دانشجو"
  DEGREE_LEVELS ||--o{ ACADEMIC_PROGRAMS : "مقطع"
  INSTITUTIONS ||--o{ ACADEMIC_TERMS : "ترم‌ها"
  ACADEMIC_TERMS ||--o{ COURSE_OFFERINGS : "ارائه"
  SUBJECTS ||--o{ COURSE_OFFERINGS : "درس"
  COURSE_OFFERINGS ||--o{ ENROLLMENTS : "ثبت‌نام"
  STUDENT_PROFILES ||--o{ ENROLLMENTS : "اخذ واحد"
  COURSE_OFFERINGS ||--o{ ASSIGNMENTS : "تکلیف/پروژه"
  STUDENT_PROFILES ||--o{ ASSIGNMENT_SUBMISSIONS : "تحویل"
  ASSIGNMENTS ||--o{ ASSIGNMENT_SUBMISSIONS : "برای"
  STUDENT_PROFILES ||--o{ TERM_SUMMARIES : "کارنامه ترم"

  SUBJECTS {
    uuid id PK
    text code
    text title
    int credits
    text subject_kind
    uuid program_id FK
  }
  ACADEMIC_PROGRAMS {
    uuid id PK
    uuid institution_id FK
    uuid degree_level_id FK
    text name
    int total_credits
  }
  COURSE_OFFERINGS {
    uuid id PK
    uuid subject_id FK
    uuid term_id FK
    uuid professor_user_id FK
    text section
    jsonb schedule
    text location
  }
  ENROLLMENTS {
    uuid id PK
    uuid student_id FK
    uuid offering_id FK
    text status
    numeric grade
    int credits_earned
  }
  TERM_SUMMARIES {
    uuid id PK
    uuid student_id FK
    uuid term_id FK
    int credits_attempted
    int credits_earned
    numeric gpa
  }
```

> برای مدرسه همان درخت قبلی (Grade → Branch → Subject → Book/Version → Chapter → Topic) در فایل ۰۳ برقرار است. `subjects` یکتاس و با `subject_kind` تفکیک می‌شود؛ برای دانشگاه `credits` و `code` معنا می‌یابند.

## 8.3 پروفایل و داده‌ی تحصیلی دانشجو

افزوده‌های `student_profiles` / `student_academic_profiles` برای `kind=university`:

| فیلد | نوع | توضیح |
|---|---|---|
| institution_id | uuid FK | دانشگاه/دانشکده |
| degree_level_id | uuid FK | کارشناسی/ارشد/دکتری |
| program_id | uuid FK | رشته |
| entrance_year | integer | سال ورود |
| current_term_id | uuid FK | ترم جاری |
| total_credits_required | integer | واحدهای لازم فارغ‌التحصیلی |
| current_credit_load | integer | واحدهای این ترم |
| thesis_title / thesis_stage | text | برای ارشد/دکتری |

جداول مخصوص: `enrollments` (واحدهای اخذشده + نمره/وضعیت)، `term_summaries` (معدل ترم/واحد گذرانده)، `assignment_submissions`.

## 8.4 موتور برنامه‌ریزی برای دانشگاه (تکمیل بخش ۶ فایل ۰۲)

**ورودی‌های افزوده:** برنامه‌ی هفتگی کلاس‌ها (`course_offerings.schedule`)، تعداد واحد، تکالیف/پروژه‌های دارای مهلت (`assignments`)، تاریخ میان‌ترم/پایان‌ترم، مسیر رفت‌وآمد، بار درسی هر درس (بر پایه‌ی واحد و سختی).

**خروجی:** برنامه‌ی هفتگی حول کلاس‌ها؛ بلوک مطالعه به‌تناسب واحد/سختی؛ زمان تکلیف/پروژه؛ آماده‌سازی امتحان؛ خط زمانی ترم.

```mermaid
flowchart TD
  T["تایم‌تیبل کلاس‌ها"] --> G["موتور برنامه‌ریزی (Rules)"]
  CR["بار واحد / سختی درس"] --> G
  ASG["تکالیف و مهلت‌ها"] --> G
  EXM["میان‌ترم/پایان‌ترم"] --> G
  FREE["زمان آزاد / مسیر"] --> G
  G --> P["برنامه‌ی ترم/هفته"]
  P --> LOG["ثبت واقعی (حضور/مطالعه/تحویل)"]
  LOG --> CMP["Planned vs Actual"]
  CMP --> ADAPT["بازتنظیم تطبیقی"]
  ADAPT --> P
```

**قواعد خاص دانشگاه:**
- بلوک‌های مطالعه وزن‌دار بر اساس **تعداد واحد × سختی**.
- اولویت پیش از میان‌ترم/پایان‌ترم برای دروس همان بازه.
- تکلیف/پروژه‌ی عقب‌افتاده **خودکار** منتقل نمی‌شود؛ پیشنهاد + تأیید.
- «از کجا شروع کنم؟» می‌تواند مثلاً «تمرین پروژه‌ی درس X» باشد با دلایل (نزدیکی مهلت، وزن نمره، ضعف).

## 8.5 ارزیابی، خطا و کارنامه

- آزمون‌ها/کوییزها همان مدل `quizzes/quiz_attempts` را دارند (میان‌ترم/پایان‌ترم/کوییز کلاسی).
- تکالیف: `assignments` + `assignment_submissions` (وضعیت تحویل/نمره/تأخیر).
- خطا: همان `error_categories/student_errors` (ضعف مفهومی، بی‌دقتی، کمبود زمان…).
- کارنامه‌ی ترم: `term_summaries` (GPA، واحد اخذ/کسب‌شده).

## 8.6 API افزوده (تکمیل بخش ۱۵ فایل ۰۶)

| Endpoint | نقش | توضیح |
|---|---|---|
| `GET /catalog/institutions/:id/programs` | عمومی | رشته‌های دانشگاه |
| `GET /catalog/programs/:id/courses` | عمومی | دروس/واحدهای رشته |
| `GET /catalog/terms` , `/catalog/offerings?term=` | عمومی/student | ترم و ارائه‌ها |
| `PUT /me/university` | student | دانشگاه/مقطع/رشته/ترم/بار واحد |
| `GET/PUT /me/enrollments` | student | واحدهای اخذشده + نمره |
| `GET /me/transcript` , `/me/credits` | student | کارنامه/پیشرفت واحد |
| `GET/PUT /me/assignments` | student | تکالیف/تحویل |
| `POST /me/plans/generate` | student | با `kind=university` و تایم‌تیبل |

> قرارداد کلی (Auth/RBAC/خطا/Pagination) بدون تغییر است؛ فقط منابع جدید اضافه می‌شوند.

## 8.7 انبار داده (تکمیل بخش ۱۰–۱۴ فایل ۰۵)

- **Dim_Student**: افزودن `education_level`, `institution`, `degree`, `program`, `entrance_year` (SCD2 برای تغییر رشته/مقطع).
- **Dim_Course** (جای/کنار `Dim_Subject`): `credits`, `course_type`, `program`.
- **Factهای افزوده:**
  - `Fact_Enrollment_Credit` — Grain: یک ثبت‌نام درس در یک ترم. Measures: credits_attempted/earned (additive), grade, passed_flag.
  - `Fact_Assignment` — Grain: یک تحویل تکلیف. Measures: on_time_flag, delay_hours, score (avg).
  - `Fact_Term_Summary` — Grain: یک دانشجو در یک ترم. Measures: gpa (avg), credits_earned (additive).
- **Metrics افزوده:** GPA (term/cumulative)، Credits Completed، Semester Completion %، Assignment On-time Rate، Study Hours per Credit.

## 8.8 MVP مسیر دانشجو (به بخش ۱۹ فایل ۰۶ اضافه شود)

| قابلیت | اولویت | پیچیدگی | تخمین | DoD |
|---|---|---|---|---|
| انتخاب نوع دانشجو (school/university) در ثبت‌نام | P0 | S | ۱–۲ روز | مسیر درست فعال شود |
| پروفایل دانشگاهی (دانشگاه/مقطع/رشته/ترم/بار واحد) | P0 | S | ۲–۳ روز | ذخیره/بازخوانی |
| ورود واحدهای ترم + نمرات | P0 | M | ۳–۴ روز | آپ‌سرت + کارنامه |
| تایم‌تیبل + تاریخ امتحان/تکلیف | P0 | M | ۳–۵ روز | ثبت و نمایش |
| موتور برنامه‌ریزی ترم‌محور | P0 | L | ۷–۱۰ روز | برنامه‌ی ۷روزه حول کلاس |
| NBA دانشگاهی | P0 | M | ۴–۶ روز | یک پیشنهاد + دلایل |
| گزارش هفتگی (GPA/واحد/تکلیف) | P0 | M | ۴–۶ روز | مقایسه با هفته قبل |
| کارنامه/پیشرفت واحد | P1 | M | ۴–۶ روز | GPA و واحدها |

## 8.9 نگاشت به پیاده‌سازی فعلی

- `student_profiles.kind` **از قبل** `school/university` را دارد؛ مسیر دانشگاه در کد فعلی به‌صورت حداقلی فعال است.
- جداول دانشگاهی (`institutions`, `academic_programs`, `course_offerings`, `enrollments`, `assignments`, `term_summaries`) هنوز پیاده نشده‌اند → در فاز اجرای MVP دانشگاه اضافه می‌شوند.
- موتور برنامه‌ی فعلی (`shared/plan-engine.mjs`) برای مدرسه است؛ نسخه‌ی `university` با تایم‌تیبل/واحد/تکلیف باید افزوده و تست شود.

> نتیجه: دانش‌آموز و دانشجو هر دو از همین پلتفرم، با همان حساب/پرداخت/تلگرام استفاده می‌کنند، اما محتوا، مدل داده و برنامه‌ریزی‌شان تفکیک‌شده و متناسب است.
