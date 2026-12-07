# ۱۰ نمودار موردنیاز + راهنمای رنگ معنایی

## راهنمای رنگ (Mermaid classDef)
- آبی `#dbeafe` → کاربران و احراز هویت
- سبز `#dcfce7` → اطلاعات و پیشرفت
- نارنجی `#fef3c7` → برنامه‌ریزی و اهداف
- بنفش `#f3e8ff` → تحلیل و هوشمندی
- قرمز `#fee2e2` → خطاها و هشدارها
- فیروزه‌ای `#cffafe` → محتوا و آموزش
- خاکستری `#e5e7eb` → زیرساخت و عملیات

## فهرست ۱۰ نمودار و محل آن‌ها
| # | نمودار | فایل |
|---|---|---|
| ۱ | High-Level System Architecture | `01-system-modules-roles.md` |
| ۲ | Complete System Flowchart | `02-flows.md` |
| ۳ | Operational DB ERD | `03-oltp-erd.md` |
| ۴ | Data Warehouse Star Schema | `05-datawarehouse.md` |
| ۵ | ETL / ELT Pipeline | `05-datawarehouse.md` |
| ۶ | Adaptive Planning Flowchart | `02-flows.md` |
| ۷ | Exam Analysis Flowchart | `02-flows.md` |
| ۸ | User Role & Permission Diagram | `01-system-modules-roles.md` |
| ۹ | Student Journey Map | همین سند (پایین) + جدول در `02` |
| ۱۰ | Development Roadmap | `06-security-mvp-roadmap.md` |

## ۹) Student Journey Map (نمودار سفر)

```mermaid
journey
  title سفر دانش‌آموز در کنکور شو
  section آشنایی
    دیدن لندینگ و پلن‌ها: 3: دانش‌آموز
    ثبت‌نام با OTP: 4: دانش‌آموز
  section شناخت وضعیت
    تکمیل پروفایل: 3: دانش‌آموز
    ثبت نمرات و ترجیحات: 3: دانش‌آموز
    تعریف اهداف: 4: دانش‌آموز
  section اولین برنامه
    ساخت برنامه شخصی: 5: سیستم
    دریافت «از کجا شروع کنم؟»: 5: سیستم
  section اجرای روزانه
    مطالعه و ثبت عملکرد: 4: دانش‌آموز
    آزمون و تحلیل خطا: 3: دانش‌آموز
  section بازخورد
    گزارش هفتگی و مقایسه: 4: سیستم
    بازتنظیم تطبیقی برنامه: 4: سیستم
  section تداوم
    ادامه‌ی مسیر و پیشرفت: 5: دانش‌آموز
```

## ۱۰) Development Roadmap (خلاصه‌ی تصویری)

```mermaid
flowchart LR
  A["۱ طراحی معماری"] --> B["۲ Auth + پروفایل"]
  B --> C["۳ داده‌ی تحصیلی + اهداف"]
  C --> D["۴ موتور برنامه‌ریزی + NBA"]
  D --> E["۵ عملکرد + بازتنظیم"]
  E --> F["۶ محتوا + آزمون + تحلیل"]
  F --> G["۷ گزارش هفتگی"]
  G --> H["۸ پرداخت + تلگرام"]
  H --> I["۹ امنیت + تست + بکاپ"]
  I --> J(["انتشار MVP"])
  classDef done fill:#dcfce7,stroke:#15803d;
  classDef next fill:#fef3c7,stroke:#b45309;
  classDef rel fill:#dbeafe,stroke:#1e40af;
  class A done
  class B,C,D,E,F,G next
  class H,I,J rel
```

> پروپوزال Gantt کامل در `06-security-mvp-roadmap.md`.
