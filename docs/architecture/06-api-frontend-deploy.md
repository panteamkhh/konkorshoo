# ۱۵) معماری API + ۱۶) معماری Frontend/Backend + ۱۷) توسعه/انتشار بدون دامنه و هاست

## 15. معماری API

### 15.1 اصول
- **REST منبع‌محور**، نسخه‌دار: `/api/v1/...`.
- **احراز هویت**: OTP + JWT کوتاه‌عمر؛ Refresh/Session قابل ابطال (`user_sessions`).
- **مجوزدهی**: RBAC + Scope + Consent (نه فقط نقش). دانش‌آموز از روی JWT شناسایی می‌شود، نه از body.
- **اعتبارسنجی** سمت سرور (Zod/Class-Validator)؛ رد فیلد ناشناخته.
- **قالب خطا**: `{ error: { code, message, requestId } }`؛ کدهای 400/401/403/404/409/422/429/500. هرگز stack trace به کاربر.
- **Pagination/Filter**: `?page=&pageSize=(max 100)&q=&sort=`، پاسخ `{ items, total, page }`.
- **Rate limit**: OTP ۳/دقیقه و ۱۰/ساعت؛ پرداخت ۱۰/دقیقه؛ پیش‌فرض ۱۲۰/دقیقه.
- **Idempotency**: هدر `Idempotency-Key` برای `POST /payments/request`.
- **Webhook**: امضای مخفی (Telegram secret) و تأیید سرور برای پرداخت.
- **Correlation ID**: `requestId` در هر پاسخ و لاگ.

### 15.2 کاتالوگ Endpointها (منبع‌محور)

| گروه | Endpoint | نقش | توضیح |
|---|---|---|---|
| Auth | `POST /auth/otp/request` | عمومی | ارسال کد |
| | `POST /auth/otp/verify` | عمومی | ورود + توکن |
| | `POST /auth/logout` | احرازشده | ابطال نشست |
| | `GET /me` | احرازشده | هویت + نقش |
| Profile | `GET/PUT /me/profile` | student | پروفایل |
| | `GET/PUT /me/academic` | student | پایه/رشته/معدل |
| Academic | `GET /catalog/subjects` , `/catalog/topics` | عمومی/student | درخت آموزشی |
| Scores | `GET/PUT /me/scores` | student | نمرات (آپ‌سرت تراکنشی) |
| Personalization | `GET/PUT /me/preferences` | student | سبک مطالعه/تم |
| Goals | `GET/POST /me/goals`, `PATCH/DELETE /me/goals/:id` | student | اهداف |
| | `.../goals/:id/tasks`, `.../tasks/:id/subtasks` | student | وظایف/زیرکار |
| Availability | `GET/PUT /me/availability`, `/me/classes`, `/me/exams` | student | زمان/کلاس/امتحان |
| Planning | `POST /me/plans/generate` | student | ساخت برنامه (engine) |
| | `GET /me/plans`, `GET /me/plans/:id` | student | تاریخچه/جزئیات |
| | `PATCH /me/plans/:id/tasks/:taskId` | student | انجام/جابه‌جایی با دلیل |
| | `GET /me/nba` | student | «از کجا شروع کنم؟» + دلایل |
| Study log | `POST /me/study-sessions`, `GET /me/progress/daily` | student | ثبت/گزارش |
| Content | `GET /contents`, `GET /contents/:id` | عمومی | محتوا |
| | `POST /me/contents/:id/progress` | student | پیشرفت محتوا |
| Assessment | `GET /quizzes`, `POST /quizzes/:id/attempts` | student | آزمون/تلاش |
| | `POST /attempts/:id/answers`, `POST /attempts/:id/submit` | student | پاسخ/ثبت |
| | `GET /attempts/:id/analysis` | student | تحلیل خطا/ضعف |
| Billing | `GET /plans` | عمومی | پلن‌ها |
| | `GET /me/subscription`, `GET /me/payments` | student | اشتراک/تاریخچه |
| | `POST /payments/request`, `GET /payments/callback` | student/ gateway | زرین‌پال |
| Telegram | `GET /telegram/link`, `GET /me/telegram` | student | لینک/وضعیت |
| | `POST /telegram/webhook` | secret | وبهوک ربات |
| Family | `GET /parent/children`, `GET /parent/children/:id/report` | parent (با مجوز) | گزارش دامنه‌دار |
| Counselor | `GET /counselor/students`, `POST /counselor/notes` | counselor | مدیریت/یادداشت |
| Admin | `GET /admin/stats`, `/admin/users`, `/admin/payments`, `/admin/subscriptions` | admin/support | پنل |
| | `PATCH /admin/subscriptions/:id` (آدیت) , `/admin/plans`, `/admin/audit-logs`, `/admin/notifications` | admin | مدیریت |

### 15.3 جریان احراز/مجوز

```mermaid
sequenceDiagram
  participant U as کاربر
  participant A as API
  participant D as DB
  U->>A: POST /auth/otp/request
  A->>D: otp_request()
  D-->>A: ok
  A-->>U: sent
  U->>A: POST /auth/otp/verify (code)
  A->>D: otp_lookup / otp_consume
  A-->>U: JWT
  U->>A: GET /me/plans (Bearer)
  A->>A: verify JWT + role/scope
  A->>D: query scoped by user
  D-->>A: data
  A-->>U: 200
```

## 16. معماری Frontend و Backend

### 16.1 وضعیت فعلی
- **Frontend**: HTML/CSS/JS استاتیک (SPA ساده، بدون build) روی GitHub Pages؛ هویت بصری تأییدشده.
- **Backend**: Fastify + TypeScript + PostgreSQL (Modular Monolith) — بخشی پیاده‌سازی و تست شده.

### 16.2 مقایسه و توصیه

| لایه | گزینه‌ها | توصیه | دلیل |
|---|---|---|---|
| Frontend | Vanilla (فعلی) / React+Next.js | **فعلی برای MVP؛ مهاجرت تدریجی به Next.js در فاز۲** | حفظ هویت و سرعت؛ Next برای SEO/SSR/اپ آینده |
| Backend | Fastify / NestJS | **Fastify برای MVP** (سبک، سریع، ساختار دامنه‌محور دستی)؛ **NestJS** اگر تیم بزرگ شد | سادگی و کارایی؛ Nest boilerplate زیاد |
| ORM | Prisma / SQL خام + zod | **Prisma** برای مدل‌محوری؛ **SQL خام** برای همان مهاجرت‌های فعلی | Prisma DX خوب؛ اما مهاجرت SQL موجود را نگه می‌داریم |
| DB | PostgreSQL / MySQL | **PostgreSQL** | JSONB، RLS، تراکنش قوی، ابزار DW عالی |
| State | Redux / Zustand | **Zustand** (سبک) | کم‌هزینه، مناسب MVP |
| UI | Tailwind / shadcn | **Tailwind + shadcn** هنگام مهاجرت | سرعت توسعه، RTL‌پذیر |
| OLAP | Postgres `dw` / ClickHouse | **Postgres `dw` در MVP** | بدون زیرساخت اضافه |

### 16.3 معماری درخواست (هدف)

```mermaid
graph LR
  WEB["Web / App"] -->|HTTPS| API["API (Fastify)"]
  API --> AUTH["Auth+RBAC+Scope"]
  API --> SVC["Domain Services (Rules)"]
  SVC --> OLTP[("PostgreSQL OLTP")]
  OLTP -.->|ETL شبانه| DW[("dw (OLAP)")]
  DW --> REP["Reports/Analytics API"]
  API --> EXT["ZarinPal / Telegram / SMS"]
  classDef f fill:#dbeafe,stroke:#1e40af;
  classDef b fill:#dcfce7,stroke:#15803d;
  classDef s fill:#fef3c7,stroke:#b45309;
  class WEB f
  class API,AUTH,SVC,REP b
  class OLTP,DW s
```

- **مرزهای روشن:** فرانت فقط با API حرف می‌زند؛ API فقط با سرویس‌ها/DB؛ ETL فقط از OLTP به DW.
- **قرارداد API ثابت** می‌ماند؛ مهاجرت فرانت (Vanilla→Next) قرارداد را تغییر نمی‌دهد.

## 17. توسعه و انتشار بدون دامنه/هاست اختصاصی

> GitHub Pages فقط **استاتیک** است؛ Backend و PostgreSQL را اجرا نمی‌کند.

### Phase A — Local Development (رایگان)
- فرانت: بازکردن `index.html` یا `npx serve`.
- Backend: `npm run dev` (Fastify) روی `localhost:8080`.
- DB: PostgreSQL محلی یا یک پروژه‌ی رایگان (Neon/Supabase) — برای تست، PGlite کافی است.
- Env: `.env` محلی (git-ignore)، Git/GitHub برای نسخه.

### Phase B — Initial Deployment (رایگان/کم‌هزینه)
| جزء | گزینه‌ی رایگان/ارزان | نکته |
|---|---|---|
| Frontend | GitHub Pages / Cloudflare Pages / Netlify | زیردامنه‌ی رایگان (`*.pages.dev`, `*.netlify.app`) |
| Backend | Railway / Render / Fly.io / Koyeb | زیردامنه‌ی رایگان؛ بعضی سرویس‌ها در پلن رایگان می‌خوابند |
| PostgreSQL | Neon / Supabase / Railway | نسخه‌ی رایگان؛ محدودیت اندازه/اتصال |
| Env vars | پنل هاست | هرگز در GitHub |
| Backup | `pg_dump` زمان‌بندی‌شده | حتی در رایگان الزامی |
| HTTPS/دامنه | زیردامنه‌ی سرویس | برای callbacks لازم است |

> نکته‌ی مهم: ZarinPal و Telegram به **HTTPS عمومی** نیاز دارند؛ زیردامنه‌ی سرویس‌های بالا کافی است.

### Phase C — Production (VPS کم‌هزینه، ~۱۰۰۰+ کاربر)
- یک VPS (۲vCPU/2GB) با **Docker Compose**: `postgres` + `api` + `caddy` (HTTPS خودکار).
- دامنه/زیردامنه در آینده؛ تا آن موقع می‌توان با IP+TLS سرویس‌های ابری کار کرد.
- بکاپ روزانه، مانیتورینگ (Uptime + لاگ ساختاریافته)، استقرار آبی‌سبز ساده.
- برای اپ اندروید آینده: همان REST API + احتمالاً BFF سبک.

### متغیرهای محیطی نمونه
```
DATABASE_URL=
JWT_SECRET=            OTP_SECRET=
ZARINPAL_MERCHANT_ID=  ZARINPAL_SANDBOX=true
TELEGRAM_BOT_TOKEN=    TELEGRAM_WEBHOOK_SECRET=  ADMIN_CHAT_ID=
SITE_URL=              PUBLIC_URL=              CORS_ORIGIN=
```

> ادامه: خروجی‌های ۱۸ تا ۲۰ (امنیت، MVP، Roadmap) در `06-security-mvp-roadmap.md`.
