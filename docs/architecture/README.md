# معماری پلتفرم مشاوره و برنامه‌ریزی تحصیلی — ایندکس

> وضعیت: در حال تولید مرحله‌به‌مرحله. هیچ کدی در این مرحله تولید نمی‌شود.
> یادداشت: تصویر مرجع در دسترس نبود؛ طراحی بر پایه‌ی بهترین‌شیوه‌ها انجام شده و با دریافت تصویر هم‌راستا می‌شود.

## نقشه‌ی ۲۰ خروجی خواسته‌شده → فایل

| # | خروجی | فایل |
|---|---|---|
| ۱ | معماری کلان سیستم | `01-system-modules-roles.md` |
| ۲ | فهرست ماژول‌ها و ارتباط آن‌ها | `01-system-modules-roles.md` |
| ۳ | نقشه‌ی کاربران و دسترسی‌ها (RBAC) | `01-system-modules-roles.md` |
| ۴ | فلوچارت جامع + مسیر نقش‌ها + برنامه‌ریزی تطبیقی + تحلیل آزمون | `02-flows.md` |
| ۵ | ERD دیتابیس عملیاتی | `03-oltp-erd.md` |
| ۶ | فهرست جداول دیتابیس | `04-oltp-tables.md` |
| ۷ | Data Dictionary | `04-oltp-tables.md` |
| ۸ | روابط و Constraints | `04-oltp-tables.md` |
| ۹ | معماری Data Warehouse | `05-datawarehouse.md` |
| ۱۰ | Star Schema کامل | `05-datawarehouse.md` |
| ۱۱ | Grain تمام Fact Tableها | `05-datawarehouse.md` |
| ۱۲ | Dimension Tableها | `05-datawarehouse.md` |
| ۱۳ | ETL / ELT Pipeline | `05-datawarehouse.md` |
| ۱۴ | شاخص‌ها و Metrics | `05-datawarehouse.md` |
| ۱۵ | معماری API | `06-api-frontend-deploy.md` |
| ۱۶ | معماری Frontend و Backend | `06-api-frontend-deploy.md` |
| ۱۷ | توسعه/انتشار بدون دامنه و هاست اختصاصی | `06-api-frontend-deploy.md` |
| ۱۸ | ملاحظات امنیتی | `06-security-mvp-roadmap.md` |
| ۱۹ | تفکیک MVP و فازها | `06-security-mvp-roadmap.md` |
| ۲۰ | Roadmap پیاده‌سازی | `06-security-mvp-roadmap.md` |
| — | ۱۰ نمودار درخواستی (مجموعه) | `07-diagrams.md` |
| + | **مسیر دانشجو (University)** — تعمیم کامل | `08-university-inclusion.md` |

## اصول حاکم بر طراحی

0. **پشتیبانی همزمان دانش‌آموز و دانشجو**: ابتدایی تا کنکور **و** کارشناسی/ارشد/دکتری؛ مدل مشترک با صفت `kind`.

1. **Modular Monolith**؛ نه میکروسرویس. برای ۱٬۰۰۰ تا چند ده‌هزار کاربر کافی و کم‌هزینه است.
2. **جدایی OLTP از OLAP**: دیتابیس عملیاتی برای ثبت روزمره؛ انبار داده با Star Schema برای تحلیل.
3. **هوشمندی قاعده‌محور اول**: منطق شفاف و قابل‌تست؛ AI فقط جاییکه واقعاً لازم است (لایه‌ی سوم).
4. **حفظ هویت بصری** فرانت‌اند موجود؛ توسعه‌ی تدریجی، نه بازطراحی.
5. **حریم خصوصی کودک/نوجوان**: حداقل‌سازی داده، رضایت، RBAC دامنه‌دار.
6. **بدون داده‌ی فرضی به‌عنوان واقعی** و بدون پیچیدگی زودهنگام.

## تصمیم‌های کلیدی (خلاصه)

- **OLTP**: PostgreSQL (رابطه‌ای، تراکنشی، پشتیبانی عالی از JSONB و RLS).
- **Backend**: Node.js + TypeScript (Fastify یا NestJS) — مقایسه در فایل ۰۶.
- **OLAP**: همان PostgreSQL، اما **schema جدا** (`dw`) با Star Schema برای MVP؛ در آینده مهاجرت به DuckDB/BigQuery/ClickHouse در صورت حجم بالا.
- **دسترسی**: RBAC + Scope (مدرسه/مشاور/والد) + Consent.
