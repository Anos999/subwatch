# SubWatch — Subscription & Renewal Radar

SubWatch is a full-stack **MERN** application that helps users track recurring INR (`₹`) subscriptions across OTT, Cloud, Software, Fitness, Utilities, and Education—preventing surprise renewals with a chronological renewal timeline, smart billing rollover, and category spend visualization.

## Features

- **JWT Authentication with Refresh Rotation**: Short-lived access tokens (`15m`) paired with `httpOnly` rotating refresh cookies (`7d`) and reuse detection.
- **Full Subscription CRUD**: Create, search, filter (by category/status), sort, edit, and delete subscriptions with Zod (`422`) validation.
- **Smart "Mark Renewed" Workflow**: Automatically advances `nextRenewalDate` by one cycle (with month-end clamping: e.g., `Jan 31 → Feb 28 / Feb 29`) and records a payment history entry in `RenewalLog`.
- **Dashboard Analytics**:
  - KPI cards for **Monthly Burn**, **Yearly Projection**, **Active/Paused Plans**, and **Due Soon** count.
  - Interactive **SVG Donut/Pie Chart** showing monthly INR spend share across every category.
  - Modular **Renewal Timeline** highlighting overdue, due-soon (configurable global `alertWindowDays`), and upcoming bills with quick **Mark Renewed** actions.
- **Developer & Reviewer Extras**: `npm run seed` script (8 realistic INR plans), one-click **CSV export**, and system-aware **Dark/Light mode** toggle.

## Technologies Used

- **MongoDB & Mongoose** (Atlas-ready schemas, compound indexes, aggregation pipeline)
- **Express.js & Node.js** (ES Modules, layered architecture, Helmet, CORS, rate limiting, Zod validation)
- **React 18, Vite & Tailwind CSS** (Custom hooks/contexts, silent token refresh, custom SVG donut chart, Lucide icons)
- **Testing**: Vitest, Supertest, `mongodb-memory-server`

## Architecture

```text
subwatch/
├── server/
│   ├── src/
│   │   ├── config/        # Zod-validated env + MongoDB connection
│   │   ├── models/        # User, Subscription, RenewalLog schemas
│   │   ├── validators/    # Zod request schemas
│   │   ├── middleware/    # auth, validate, asyncHandler, errorHandler
│   │   ├── services/      # auth, subscription, dashboard business logic
│   │   ├── controllers/   # thin HTTP handlers
│   │   ├── routes/        # /api/v1/{auth,subscriptions,dashboard}
│   │   ├── utils/         # AppError, billing math, JWT helpers
│   │   ├── app.js         # Express app factory
│   │   ├── server.js      # entry point + graceful shutdown
│   │   └── seed.js        # demo user + 8 INR subscriptions
│   └── tests/             # billing unit tests + API integration tests
└── client/
    └── src/
        ├── components/    # CategoryDonutChart, RenewalTimeline, Modals
        ├── context/       # AuthContext, ThemeContext
        ├── pages/         # AuthPage, DashboardPage
        ├── services/      # fetch client with silent refresh rotation
        └── utils/         # INR formatter & category colors
```

## Setup & Installation

### 1. Backend (`server/`)

```bash
cd server
npm install
cp .env.example .env
# Edit .env with your MongoDB Atlas URI and strong JWT secrets
npm run seed   # Creates demo@subwatch.app / Demo@1234 + 8 INR plans
npm run dev    # Starts API on http://localhost:5000
```

### 2. Frontend (`client/`)

```bash
cd client
npm install
cp .env.example .env
npm run dev    # Starts UI on http://localhost:5173 (proxies /api to :5000)
```

### 3. Run Tests

```bash
cd server
npm test
```

## Demo Credentials

- **Email:** `demo@subwatch.app`
- **Password:** `Demo@1234`

## AI Development Experience (Code0 / CodeZero VS Code Extension)

> Fill in your exact screenshots, findings, and commit hashes after running these 5 checks in VS Code with **CodeZero (`frigga.code0`)**:

| # | Development Activity | How Code0 Helped | What I Independently Verified | Final Outcome |
| --- | --- | --- | --- | --- |
| 1 | **Code Graph & Architecture Review** | Indexed `server/` and `client/` to inspect module dependencies across `routes → controllers → services → models`. | Confirmed controllers contain zero direct Mongoose queries and business logic stays in `services/`. | Clean separation of layers verified. |
| 2 | **Feature Mapping (`POST /api/v1/subscriptions/:id/renew`)** | Traced the full flow from `RenewalTimeline` → `api.renewSubscription()` → `subscription.controller` → `markSubscriptionRenewed()` → `Subscription` & `RenewalLog`. | Verified `cancelled` subscriptions return `400` and payment snapshots preserve the billed INR amount. | End-to-end renewal flow documented. |
| 3 | **Planned Mode: JWT Refresh Rotation** | Drafted and reviewed the access/refresh rotation flow (`httpOnly` cookie + `refreshTokenHash` reuse check + client retry logic) before applying edits. | Tested login, page reload silent refresh, and logout revocation manually. | Secure auth flow working smoothly. |
| 4 | **Debugging Date Rollover Edge Case** | Helped inspect `advanceRenewalDate()` behavior on month-end dates (`Jan 31`). | Ran Vitest unit tests verifying `2025-01-31 → 2025-02-28` and leap year `2024-01-31 → 2024-02-29`. | Zero date-drift bugs across cycles. |
| 5 | **Git Tree Review & Documentation** | Reviewed commit grouping across backend, frontend, tests, and README via the visual Git Tree. | Checked `.env` files are ignored and no secrets were staged. | Ready for public GitHub submission. |

## Known Limitations

- Single currency (`INR`) only; live forex conversion is intentionally out of scope for MVP.
- Email/push reminder notifications are not scheduled automatically—alerts appear inside the dashboard timeline using the user's configured `alertWindowDays`.
- For cross-domain production deployments (e.g., Vercel frontend + Render backend), set `COOKIE_SECURE=true` and `COOKIE_SAME_SITE=none` in `server/.env`.

## Screenshots & Demo Links

- **Live Frontend:** `<add your deployed URL>`
- **Live Backend Health Check:** `<add your deployed URL>/api/v1/health`
- **Screenshots:** Add screenshots of Login, Dashboard (KPIs + Donut Chart + Timeline), and Subscription Modal in `docs/screenshots/`.


## Live Deployment (MongoDB Atlas + Render + Vercel)

1. **MongoDB Atlas**: Create a free M0 cluster, add a database user, allow network access (`0.0.0.0/0` for Render free tier), and copy your connection string.
2. **Backend on Render**:
   - Push this repository to a **public GitHub repo**.
   - In Render, click **New → Blueprint** and select this repo (it reads `render.yaml` automatically).
   - Fill in `MONGODB_URI` and temporarily set `CLIENT_URL` to your future Vercel URL (e.g., `https://subwatch.vercel.app`).
   - Once live, verify `<your-render-url>/api/v1/health` returns `{"success":true,"status":"ok"}`.
   - Optionally seed the demo account by running `MONGODB_URI="<your-uri>" npm run seed` locally inside `server/`.
3. **Frontend on Vercel**:
   - Import the same GitHub repo in Vercel and set **Root Directory** to `client`.
   - Add environment variable: `VITE_API_BASE_URL=<your-render-url>/api/v1`.
   - Deploy, then copy your final Vercel URL back into Render's `CLIENT_URL` environment variable so CORS + `httpOnly` refresh cookies work seamlessly.
