# SubWatch — 3D Subscription & Renewal Radar

SubWatch is a full-stack **MERN** web application that helps users track recurring INR (`₹`) subscriptions across OTT, Cloud, Software, Fitness, Utilities, and Education. It pairs a layered Express + MongoDB REST API with a PeachWeb-inspired **pure CSS/SVG 3D** React interface so users can spot upcoming renewals early, drill into category spending, and maintain a clean payment history.

---

## Features and Functionality

* **JWT Authentication with Refresh Rotation**: Short-lived access tokens (`15m`) paired with rotating `httpOnly` refresh cookies (`7d`) and reuse detection.
* **Full Subscription CRUD**: Create, search, filter (by category/status), sort, edit, and delete subscriptions with **Zod (`422`)** field-level validation.
* **Smart "Mark Renewed" Workflow**: Automatically advances `nextRenewalDate` by one billing cycle with month-end clamping (`2025-01-31 → 2025-02-28`, leap year `2024-01-31 → 2024-02-29`) and logs an immutable payment snapshot in `RenewalLog`.
* **Interactive 3D Dashboard**:
  * **4 Hover-Aware KPI Cards**: Monthly Burn (top spenders), Yearly Projection (annual category breakdown), Active Plans (live list + paused count), and Due Soon (exact plans inside the user's alert window).
  * **Clickable 3D Extruded Donut Chart**: Displays spend by category; clicking any slice or legend row drills down dynamically into that category's individual plans (live from the logged-in user's MongoDB records).
  * **Synced Renewal Timeline**: Highlights overdue, due-soon (configurable global `alertWindowDays`), and upcoming bills with quick **Mark Renewed** actions—automatically filtered when a category is selected.
* **PeachWeb-Inspired 3D UI**: Obsidian `#040405` dark stage, receding animated horizon grid, rotating gyroscopic orbital sphere on the sign-in hero, mouse-tracked 3D `TiltCard` glare, and system-aware Dark/Light mode toggle.
* **Reviewer Utilities**: `npm run seed` script (`demo@subwatch.app` / `Demo@1234` with 8 INR plans) and one-click **CSV Export** of active subscriptions.

---

## Technologies Used

| Layer | Technologies |
| --- | --- |
| **Database** | MongoDB Atlas (M0), Mongoose 8 (schemas, compound indexes, aggregation pipeline) |
| **Backend** | Node.js (>= 18), Express.js (ES Modules), Zod, bcryptjs, jsonwebtoken, cookie-parser, helmet, cors, express-rate-limit |
| **Frontend** | React 18, Vite 5, Tailwind CSS 3, Lucide React, pure CSS/SVG 3D engine (zero heavy chart/WebGL bundles) |
| **Testing** | Vitest, Supertest, `mongodb-memory-server` |
| **Deployment** | GitHub, Render (`render.yaml` Blueprint), Vercel (`client/vercel.json`) |
| **AI Tooling** | CodeZero VS Code Extension (`frigga.code0`) |

---

## Application Architecture

```mermaid
flowchart LR
  U["React 18 + Vite Client"] -->|"Bearer JWT + httpOnly Refresh Cookie"| R["Express Routes (/api/v1)"]
  R --> MW["Middleware (auth, validate/Zod, rateLimit)"]
  MW --> C["Controllers (HTTP layer)"]
  C --> S["Services (Business Logic & Aggregation)"]
  S --> M["Mongoose Models (User, Subscription, RenewalLog)"]
  M --> DB[("MongoDB Atlas")]
```

### Project Structure

```text
subwatch/
├── docs/
│   ├── SubWatch-Technical-Report.md
│   └── screenshots/
│       ├── login-3d.png
│       ├── dashboard-3d.png
│       ├── code-graph.png
│       ├── feature-map.png
│       ├── git-tree.png
│       └── tests-passing.png
├── server/
│   ├── src/
│   │   ├── config/        # Zod-validated env + MongoDB connection
│   │   ├── models/        # User, Subscription, RenewalLog
│   │   ├── validators/    # Zod schemas (422 field-level errors)
│   │   ├── middleware/    # auth, validate, asyncHandler, errorHandler
│   │   ├── services/      # auth, subscription, dashboard logic
│   │   ├── controllers/   # thin HTTP handlers
│   │   ├── routes/        # /api/v1/{auth,subscriptions,dashboard}
│   │   ├── utils/         # AppError, billing math, JWT helpers
│   │   ├── app.js         # Express app factory
│   │   ├── server.js      # entry point + graceful shutdown
│   │   └── seed.js        # demo user + 8 INR plans
│   └── tests/             # billing unit tests + API integration tests
├── client/
│   ├── vercel.json
│   └── src/
│       ├── components/    # CategoryDonutChart, RenewalTimeline, TiltCard, Modals
│       ├── context/       # AuthContext, ThemeContext
│       ├── pages/         # AuthPage (3D hero), DashboardPage
│       ├── services/      # fetch client with silent token refresh
│       └── utils/         # INR formatter & category colors
├── render.yaml
├── .gitignore
└── README.md
```

### Key API Endpoints (`/api/v1`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Server health check |
| `POST` | `/auth/register` | Public | Register user & issue tokens |
| `POST` | `/auth/login` | Public | Authenticate & set `httpOnly` refresh cookie |
| `POST` | `/auth/refresh` | Cookie | Rotate access & refresh tokens |
| `POST` | `/auth/logout` | Bearer | Revoke session hash & clear cookie |
| `GET` | `/auth/me` | Bearer | Get current user profile |
| `PATCH` | `/auth/preferences` | Bearer | Update `name` or `alertWindowDays` |
| `GET` | `/subscriptions` | Bearer | List plans (search, filter, sort, paginate) |
| `POST` | `/subscriptions` | Bearer | Create subscription |
| `PATCH` | `/subscriptions/:id` | Bearer | Update subscription |
| `DELETE` | `/subscriptions/:id` | Bearer | Delete subscription & its history |
| `POST` | `/subscriptions/:id/renew` | Bearer | Advance renewal date & log payment |
| `GET` | `/subscriptions/:id/history` | Bearer | Fetch renewal payment logs |
| `GET` | `/subscriptions/export/csv` | Bearer | Download active plans as CSV |
| `GET` | `/dashboard/summary` | Bearer | KPIs, category breakdown, and timeline |

---

## Setup and Installation

### Prerequisites

* **Node.js** `>= 18` and **npm**
* **MongoDB Atlas** cluster (free M0 tier) or local MongoDB

### 1. Clone the repository

```bash
git clone https://github.com/Anos999/subwatch.git
cd subwatch
```

### 2. Backend setup (`server/`)

```bash
cd server
npm install
cp .env.example .env
```

Generate two strong JWT secrets:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Fill in `server/.env`:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/subwatch?retryWrites=true&w=majority
CLIENT_URL=http://localhost:5173
JWT_ACCESS_SECRET=<paste-first-secret>
JWT_REFRESH_SECRET=<paste-second-secret>
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
COOKIE_SECURE=false
COOKIE_SAME_SITE=lax
```

### 3. Frontend setup (`client/`)

```bash
cd ../client
npm install
cp .env.example .env
```

Keep `VITE_API_BASE_URL=/api/v1` for local development (Vite proxies `/api` to `http://localhost:5000`).

---

## Instructions to Run the Application

1. **Seed sample data (recommended for quick demo):**

   ```bash
   cd server
   npm run seed
   ```

   Creates demo credentials: **`demo@subwatch.app`** / **`Demo@1234`** (8 INR plans across OTT, Fitness, Cloud, Software, Education, and Utilities).

2. **Start the Backend API (Terminal 1):**

   ```bash
   cd server
   npm run dev
   ```

   Verify health at `http://localhost:5000/api/v1/health`.

3. **Start the Frontend UI (Terminal 2):**

   ```bash
   cd client
   npm run dev
   ```

   Open `http://localhost:5173`.

4. **Run Automated Tests:**

   ```bash
   cd server
   npm test
   ```

   Verified result: **2 test files passed (`api.test.js`, `billing.test.js`), 8/8 tests passing.**

---

## Screenshots and Demonstration

- **Live Frontend (Vercel):** [Open SubWatch Live](https://subwatch-lake.vercel.app)
- **Demo Credentials:** `demo@subwatch.app` / `Demo@1234`
- **Live API Health (Render):** [Check API Health](https://subwatch-api-0y3p.onrender.com/api/v1/health)
- **Technical Report:** [Read Technical Report](docs/SubWatch-Technical-Report.md)

| View | Screenshot |
| --- | --- |
| 3D Sign-In Hero | [View Screenshot](docs/screenshot/login.png) |
| 3D Obsidian Dashboard | [View Screenshot](docs/screenshot/dashboard.png) |
| CodeZero Code Graph | [View Screenshot](docs/screenshot/code-graph.png) |
| CodeZero Feature Map | [View Screenshot](docs/screenshot/feature-map.png) |
| CodeZero Git Tree | [View Screenshot](docs/screenshot/git-tree.png) |
| Automated Tests (`8/8`) | [View Screenshot](docs/screenshot/tests-passing.png) |

---

## AI Development Experience (Code0 / CodeZero VS Code Extension)

During development, I used **CodeZero AI IDE (`frigga.code0`)** inside Visual Studio Code to index the `subwatch` Git repository, visualize cross-module dependencies, trace shared utilities and routes, and audit commit hygiene. Because CodeZero's **Chat** tab requires an external coding-agent CLI (such as GitHub Copilot CLI or Claude Code), I used CodeZero's free static intelligence features (**Git Tree**, **Code Graph**, and **Functions / Feature Mapping**) alongside independent local testing.

| \# | CodeZero Task | How Code0 Helped | What I Independently Verified | Final Outcome |
| --- | --- | --- | --- | --- |
| 1 | **Architecture Verification (`Graph` tab)** | Generated a 15-node, 25-edge dependency graph separating `client/` and `server/` modules. | Confirmed `controllers` only call `services` with **zero direct arrows to `models`**, ensuring strict separation of concerns. | Clean layered architecture verified. |
| 2 | **Shared Utility & Route Trace (`Functions` tab)** | Mapped how `jwt.js`, `AppError.js`, and `billing.js` connect across controllers, middleware, services, and `server/src/routes`. | Checked that Zod validation middleware runs on protected mutations and auth routes. | Zero duplicated billing or error-handling logic. |
| 3 | **Git Hygiene & Secret Audit (`Git Tree` tab)** | Visualized `main` synced with `origin/main` (commit `dad1ba3`) and listed all 56 tracked files. | Audited the tracked list to confirm only `.env.example` templates are committed—no `.env` secrets or `node_modules/`. | Safe, clean public GitHub repository. |
| 4 | **Edge-Case Verification (`billing.js` & `auth.service.js`)** | Used CodeZero's dependency view to trace all callers of `billing.js` and `auth.service.js` before verifying edge cases. | Ran `cd server && npm test` (Vitest + Supertest + `mongodb-memory-server`) covering `Jan 31 → Feb 28 / Feb 29` rollover, `401` auth checks, and `422` validation errors. | All 8/8 automated tests pass cleanly. |

---

## Live Deployment (MongoDB Atlas + Render + Vercel)

1. **MongoDB Atlas**: Free M0 cluster, database user configured, Network Access set to `0.0.0.0/0`.
2. **Render (`server/`)**: Create a **New → Blueprint**, select this repo (`render.yaml` auto-configures `server/`, health check `/api/v1/health`, `COOKIE_SECURE=true`, `COOKIE_SAME_SITE=none`), and provide `MONGODB_URI` and `CLIENT_URL`.
3. **Vercel (`client/`)**: Import the same repo with **Root Directory** set to `client`, add `VITE_API_BASE_URL=<your-render-url>/api/v1`, deploy, then update Render's `CLIENT_URL` to your live Vercel URL.

---
