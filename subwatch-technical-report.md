# SubWatch — Technical Design & Engineering Report

**Project:** SubWatch (Subscription & Renewal Radar)\
**Stack:** MERN (MongoDB Atlas, Express.js, React 18, Node.js)\
**Author:** Vighnesh Tajne (`Anos999`)\
**Repository:** https://github.com/Anos999/subwatch\
**Live Demo (Frontend):** https://subwatch-lake.vercel.app\
**API Health Check (Backend):** https://subwatch-api-0y3p.onrender.com/api/v1/health\
**Date:** December 2026

---

## 1. Executive Summary & Problem Statement

Recurring digital subscriptions across OTT streaming, cloud storage, developer tools, fitness memberships, utilities, and education frequently renew silently across inconsistent billing cycles (weekly, monthly, quarterly, yearly). Users often lose visibility into their true monthly burn rate and only notice renewals after being billed.

**SubWatch** solves this with a focused, production-structured full-stack web application that:

1. Centralizes recurring **INR (`₹`)** subscriptions inside MongoDB Atlas with user-isolated accounts.
2. Normalizes mixed billing cycles into a single **Monthly Burn** and **Yearly Projection** baseline.
3. Prevents surprise charges via a chronological **Renewal Timeline** driven by a configurable user `alertWindowDays` preference.
4. Tracks historical payments through an immutable **RenewalLog** created whenever a user marks a bill renewed.
5. Delivers an engaging, high-contrast **pure CSS/SVG 3D** dashboard inspired by modern obsidian glassmorphic WebGL showcases (`peachweb.io`)—without heavy runtime dependencies.

---

## 2. System Architecture

SubWatch uses a **monorepo** structure separating the REST API (`server/`) from the single-page React client (`client/`). The backend enforces a strict layered pattern so HTTP concerns, validation, business logic, and persistence remain cleanly decoupled.

```mermaid
flowchart TB
  subgraph Client["React 18 + Vite Frontend (Vercel)"]
    UI["3D Obsidian UI\n(AuthPage, DashboardPage)"]
    Charts["3D Extruded Drill-Down Donut\n& Synced Renewal Timeline"]
    Ctx["AuthContext & ThemeContext"]
    ApiClient["api.js (Silent Refresh Retry)"]
  end

  subgraph Server["Express.js REST API (Render)"]
    Sec["Security Layer\n(Helmet, CORS, Rate Limit)"]
    Val["Zod Validation Middleware (422)"]
    Ctrl["Controllers (Thin HTTP Handlers)"]
    Svc["Services (Business Logic & Aggregations)"]
    Mod["Mongoose ODM Models"]
  end

  DB[("MongoDB Atlas (M0)\nUsers | Subscriptions | RenewalLogs")]

  UI --> Charts
  UI --> Ctx
  Ctx --> ApiClient
  ApiClient -->|"HTTPS + Bearer JWT\n+ httpOnly Refresh Cookie"| Sec
  Sec --> Val
  Val --> Ctrl
  Ctrl --> Svc
  Svc --> Mod
  Mod --> DB
```

### Layer Responsibilities

| Layer | Directory | Responsibility |
| --- | --- | --- |
| **Config** | `server/src/config/` | Zod-validated environment variables (`fail-fast` startup) and Mongoose connection lifecycle |
| **Models** | `server/src/models/` | Schema definitions, field constraints, and compound indexes |
| **Validators** | `server/src/validators/` | Zod schemas validating request `body`, `query`, and `params` |
| **Middleware** | `server/src/middleware/` | Bearer JWT auth, validation error formatting (`422`), async wrapper, centralized error handler |
| **Services** | `server/src/services/` | Core logic: token rotation, billing math, MongoDB aggregation, CSV escaping |
| **Controllers** | `server/src/controllers/` | Thin HTTP handlers returning semantic status codes (`200`, `201`, `204`) |
| **Routes** | `server/src/routes/` | Versioned `/api/v1` Express routers |

### CodeZero Dependency Verification

---

## 3. Data Model & Database Design

Three Mongoose collections model user accounts, active/paused/cancelled plans, and historical renewal payments. All queries are strictly scoped by `userId` to prevent cross-user data leakage.

```mermaid
erDiagram
  USER ||--o{ SUBSCRIPTION : owns
  USER ||--o{ RENEWAL_LOG : records
  SUBSCRIPTION ||--o{ RENEWAL_LOG : tracks

  USER {
    ObjectId _id PK
    String name
    String email UK
    String passwordHash
    Number alertWindowDays "default 7 (1..60)"
    String refreshTokenHash "nullable SHA-256"
    Date createdAt
  }

  SUBSCRIPTION {
    ObjectId _id PK
    ObjectId userId FK
    String name
    Number amount "INR > 0"
    String billingCycle "weekly|monthly|quarterly|yearly"
    String category "OTT|Cloud|Software|Fitness|Utilities|Education|Other"
    Date nextRenewalDate
    String status "active|paused|cancelled"
    String notes
  }

  RENEWAL_LOG {
    ObjectId _id PK
    ObjectId userId FK
    ObjectId subscriptionId FK
    Number paidAmount "snapshot at renewal"
    Date paidAt
    Date previousRenewalDate
    Date newRenewalDate
  }
```

### Indexing Strategy

* `User.email`: unique index preventing duplicate accounts (`409 DUPLICATE_KEY`).
* `Subscription`: compound index `{ userId: 1, status: 1, nextRenewalDate: 1 }` accelerates dashboard aggregations and chronological timeline sorting.
* `RenewalLog`: compound index `{ userId: 1, subscriptionId: 1, paidAt: -1 }` serves per-subscription payment history modals efficiently.

---

## 4. REST API Contract & Security Architecture

All endpoints live under `/api/v1` and return a consistent JSON envelope (`{ success: true, data: ... }` or `{ success: false, error: { code, message, details? } }`).

| Method | Endpoint | Auth | Purpose | Status Codes |
| --- | --- | --- | --- | --- |
| `GET` | `/health` | Public | Deployment health check | `200` |
| `POST` | `/auth/register` | Public | Create user & issue tokens | `201`, `409`, `422` |
| `POST` | `/auth/login` | Public | Authenticate & set `httpOnly` cookie | `200`, `401`, `422` |
| `POST` | `/auth/refresh` | Cookie | Rotate access & refresh tokens | `200`, `401` |
| `POST` | `/auth/logout` | Bearer | Revoke stored hash & clear cookie | `204`, `401` |
| `GET` | `/auth/me` | Bearer | Fetch current user profile | `200`, `401` |
| `PATCH` | `/auth/preferences` | Bearer | Update `name` or `alertWindowDays` | `200`, `422` |
| `GET` | `/subscriptions` | Bearer | List with search, filter, sort, pagination | `200`, `401` |
| `POST` | `/subscriptions` | Bearer | Create subscription | `201`, `422` |
| `GET` | `/subscriptions/:id` | Bearer | Get single subscription | `200`, `400`, `404` |
| `PATCH` | `/subscriptions/:id` | Bearer | Partial update | `200`, `404`, `422` |
| `DELETE` | `/subscriptions/:id` | Bearer | Delete plan & cascade `RenewalLog` | `204`, `404` |
| `POST` | `/subscriptions/:id/renew` | Bearer | Advance renewal date & log payment | `200`, `400`, `404` |
| `GET` | `/subscriptions/:id/history` | Bearer | Fetch payment history | `200`, `404` |
| `GET` | `/subscriptions/export/csv` | Bearer | Export active plans as RFC-4180 CSV | `200`, `401` |
| `GET` | `/dashboard/summary` | Bearer | KPIs, category breakdown, and timeline | `200`, `401` |

### Authentication & Refresh Rotation Flow

```mermaid
sequenceDiagram
  participant C as React Client
  participant A as Express API
  participant DB as MongoDB Atlas

  C->>A: POST /api/v1/auth/login
  A->>DB: Verify bcrypt hash + store SHA-256(refreshToken)
  A-->>C: 200 { accessToken (15m) } + Set-Cookie: subwatch_refresh (httpOnly)
  C->>A: GET /api/v1/dashboard/summary (Bearer accessToken)
  A-->>C: 401 Token Expired
  C->>A: POST /api/v1/auth/refresh (sends httpOnly cookie)
  A->>DB: Compare SHA-256 hash & rotate token
  A-->>C: 200 { new accessToken } + Set-Cookie: new refreshToken
  C->>A: Retry original request transparently
  A-->>C: 200 OK
```

If an already-rotated refresh token is ever replayed, the server detects the hash mismatch, clears `refreshTokenHash`, and returns `401 TOKEN_REUSED`, forcing re-authentication.

### Security Measures

* **Password Hashing**: `bcryptjs` (cost factor 12); `passwordHash` and `refreshTokenHash` excluded by default (`select: false`).
* **HTTP Hardening**: `helmet`, strict CORS (`CLIENT_URL` origin with `credentials: true`), JSON body limit (`1mb`), and rate limiting on `/api/v1/auth`.
* **Input Safety**: Zod schemas reject malformed ObjectIds, negative amounts, invalid dates, and empty updates with structured `422` errors. Regex search input is escaped before querying MongoDB.

---

## 5. Key Algorithms & 3D Frontend Design

### 5.1 Billing Normalization & Month-End Safe Date Rollover

Implemented in `server/src/utils/billing.js`:

* **Monthly Normalization**: `weekly` → `amount × 52 / 12`, `monthly` → `amount`, `quarterly` → `amount / 3`, `yearly` → `amount / 12`.
* **Month-End Clamping**: Naive `Date.setMonth()` overflows `Jan 31 + 1 month` into `Mar 3`. `advanceRenewalDate()` computes the exact last day of the target month in UTC (`Math.min(targetDay, daysInTargetMonth)`), ensuring `2025-01-31 → 2025-02-28` and leap year `2024-01-31 → 2024-02-29`.
* **RFC-4180 CSV Escaping**: Safely quotes values containing commas, quotes, or newlines prior to download.

### 5.2 Pure CSS/SVG 3D Interface

Inspired by `peachweb.io`'s obsidian `#040405` 3D aesthetic without adding heavy WebGL/charting dependencies:

* **Split-Hero Sign-In (`AuthPage.jsx`)**: Features a breathing luminous central orb, three tilted gyroscopic orbital rings, receding animated perspective floor grid, floating feature chips, and mouse-reactive parallax.
* **Interactive 3D Tilt KPI Cards (`TiltCard.jsx`)**: Mouse-tracked `rotateX` / `rotateY` perspective tilt with specular glare highlights. Each of the 4 top KPI cards displays a dynamic hover popover listing live MongoDB records (top monthly spenders, annual category breakdown, active plans list, and exact due-soon renewals).
* **3D Extruded Drill-Down Donut (`CategoryDonutChart.jsx`)**: Stacked SVG extrusion layers provide real physical depth, rim lighting, ambient floor shadow, and slice elevation on hover. Clicking any slice dynamically switches into that category's individual subscriptions and filters the adjacent **Renewal Timeline**.
* **Dashboard & Login Views**:

---

## 6. Testing, Verification & CodeZero Workflow

### Automated Test Results (`cd server && npm test`)

| Test Suite | Framework | Scenarios Verified | Result |
| --- | --- | --- | --- |
| `tests/billing.test.js` | Vitest | Cycle normalization, non-leap & leap month-end rollover, weekly/quarterly/yearly math, `daysUntil`, CSV escaping | **6 / 6 Passed** |
| `tests/api.test.js` | Supertest + `mongodb-memory-server` | Full register → create → renew (`Jan 31 → Feb 28`) → dashboard aggregation flow; `401` unauthenticated & `422` Zod validation errors | **2 / 2 Passed** |

### CodeZero (`frigga.code0`) Usage Summary

CodeZero was connected to the `subwatch` Git repository inside Visual Studio Code:

* **Code Graph (`Graph` tab)**: Generated a 15-node, 25-edge dependency graph visually confirming zero direct `controller → model` coupling.
* **Functions / Feature Mapping (`Functions` tab)**: Traced shared utilities (`jwt.js`, `AppError.js`, `billing.js`) and Express routes across layers.
* **Git Tree (`Git Tree` tab)**: Verified branch history (`main` / `origin/main`, commit `dad1ba3`) and confirmed no `.env` secrets or `node_modules/` directories were tracked.
* *(Note: CodeZero's interactive Chat tab requires a separate external agent CLI, so verification combined CodeZero's free repository intelligence tabs with local Vitest + Supertest suites.)*

---

## 7. Production Deployment, Limitations & Future Roadmap

### Deployment Architecture

* **Database**: MongoDB Atlas M0 free tier (`subwatch` database).
* **Backend API**: Render Web Service managed via `render.yaml` Blueprint (`https://subwatch-api-0y3p.onrender.com`), with health check at `/api/v1/health`, `COOKIE_SECURE=true`, and `COOKIE_SAME_SITE=none`.
* **Frontend SPA**: Vercel deployment (`https://subwatch-lake.vercel.app`) from `client/` using `client/vercel.json` SPA rewrites and `VITE_API_BASE_URL`.

### Known Limitations

* **Single Currency (`INR`)**: Live forex conversion is intentionally excluded for MVP scope.
* **In-App Alerts Only**: Renewal alerts appear inside the dashboard timeline using `alertWindowDays`; background email/push reminders are planned for a future release.
* **Free-Tier Cold Start**: Render's free web service spins down during inactivity, causing a \~30–50 second wake delay on the first request.

### Future Roadmap

1. Scheduled email/WhatsApp renewal reminders via cron worker.
2. Multi-currency subscriptions with live FX conversion to INR.
3. Horizontal calendar timeline toggle (supported by `RenewalTimeline`'s modular `layout` prop).
4. Automated Playwright end-to-end tests covering auth, CRUD, drill-down chart, and CSV export.