# SubGuard — Subscription & Renewal Tracker (MERN)

SubGuard is a full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) application built to solve a common personal-finance problem: **losing track of recurring subscriptions, free-trial conversions, and annual renewals**.

It normalizes mixed billing cycles (weekly, monthly, quarterly, yearly) into a single monthly spending baseline, flags upcoming renewals and expiring free trials, tracks a monthly budget target, logs renewal history, and exports clean CSV reports.

---

## Key Features

- **Account authentication & data isolation** — Register/login with `bcryptjs` password hashing and JWT Bearer authentication. Every subscription query and mutation is scoped to the authenticated user.
- **MongoDB aggregation dashboard** — Live KPIs computed server-side via MongoDB aggregation pipelines:
  - Normalized monthly spend vs. budget target (with over-budget warning)
  - Projected annual spend
  - Total due in the next 30 days
  - Active / Trial / Paused / Cancelled counts
  - Spend breakdown by category
- **30-day renewal feed & trial alerts** — Highlights soonest renewals and free trials expiring within 14 days.
- **Full CRUD & renewal workflow** — Add, edit, delete (with confirmation dialog), and **Mark Renewed** (advances `nextRenewalDate` using UTC month-clamped calendar arithmetic, promotes `trial` → `active`, and records an entry in `renewalHistory`).
- **Search, multi-facet filtering & sorting** — Debounced search across name, provider, and notes; filter by status, category, and billing cycle; sort by renewal date, amount, name, or creation date.
- **Budget & currency preferences** — Customize display name, monthly budget target, and preferred currency (`USD`, `INR`, `EUR`, `GBP`, `CAD`, `AUD`).
- **Safe CSV export** — RFC 4180-quoted export with formula-injection protection (neutralizing leading `=`, `+`, `-`, `@`, `\t`, `\r`).
- **Validation & error handling** — Schema validation via `zod` on every request, Mongoose validation fallback, centralized Express error handler (`400`/`401`/`404`/`409`/`500`), React ErrorBoundary, and inline form feedback.

---

## Technologies Used

| Layer | Technologies |
| --- | --- |
| **Database** | MongoDB, Mongoose ODM (compound indexes + aggregation pipelines) |
| **Backend** | Node.js, Express.js 4, Zod, JWT (`jsonwebtoken`), `bcryptjs`, Helmet, CORS, `express-rate-limit`, Morgan |
| **Frontend** | React 18, Vite 6, React Router 6, Lucide Icons, Custom CSS design tokens |
| **Testing** | Node.js built-in test runner (`node --test`), Supertest, `mongodb-memory-server` |

---

## Application Architecture

```text
subguard-mern/
├── server/
│   ├── src/
│   │   ├── config/          # Environment validation & MongoDB connection
│   │   ├── models/          # Mongoose schemas (User, Subscription)
│   │   ├── middleware/      # JWT auth guard, Zod validator, centralized error handler
│   │   ├── validators/      # Zod schemas for auth & subscriptions
│   │   ├── controllers/     # Route business logic & aggregation queries
│   │   ├── routes/          # REST API route definitions
│   │   ├── utils/           # Billing math, UTC date advancement, CSV escaping, AppError
│   │   ├── seeds/           # Demo user & sample subscriptions seeder
│   │   ├── app.js           # Express app factory (testable without opening a port)
│   │   ├── server.js        # Server entrypoint with graceful shutdown
│   │   └── startMemory.js   # Zero-setup local demo launcher (in-memory MongoDB + seed)
│   ├── tests/
│   │   └── api.test.js      # Unit & REST API integration tests
│   └── .env.example
├── client/
│   ├── src/
│   │   ├── api/             # Fetch wrapper with JWT header & error normalization
│   │   ├── context/         # AuthContext (session lifecycle & profile updates)
│   │   ├── components/      # Navbar, SummaryCards, Charts, Table, Modals, Toast, ErrorBoundary
│   │   ├── pages/           # LoginPage, RegisterPage, DashboardPage
│   │   └── utils/           # Currency/date formatters & constants
│   └── .env.example
└── package.json             # Convenience scripts for root execution
```

```mermaid
flowchart LR
  UI["React + Vite Client\n(:5173)"] -- "HTTP /api/* + Bearer JWT" --> API["Express.js REST API\n(:5000)"]
  API --> MW["Middleware\n(Helmet, CORS, Rate Limit,\nZod Validation, JWT Auth)"]
  MW --> CTRL["Controllers\n(Auth & Subscriptions)"]
  CTRL --> DB[("MongoDB\n(Users & Subscriptions)")]
```

### API Endpoints

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | API liveness and database connection status |
| `POST` | `/api/auth/register` | Public | Register a new user account |
| `POST` | `/api/auth/login` | Public | Authenticate and receive a JWT token |
| `GET` | `/api/auth/me` | Bearer | Fetch current user profile |
| `PATCH` | `/api/auth/me` | Bearer | Update display name, budget, or currency |
| `GET` | `/api/subscriptions/summary` | Bearer | Aggregated spend, categories, renewals & trial alerts |
| `GET` | `/api/subscriptions/export` | Bearer | Download subscriptions as CSV |
| `GET` | `/api/subscriptions` | Bearer | List with `search`, `status`, `category`, `billingCycle`, `sort`, `page`, `limit` |
| `POST` | `/api/subscriptions` | Bearer | Create a subscription |
| `GET` | `/api/subscriptions/:id` | Bearer | Retrieve a single subscription |
| `PATCH` | `/api/subscriptions/:id` | Bearer | Update fields on a subscription |
| `POST` | `/api/subscriptions/:id/renew` | Bearer | Advance renewal date by 1 cycle & append history |
| `DELETE` | `/api/subscriptions/:id` | Bearer | Delete a subscription |

---

## Installation & Execution

### Prerequisites
- **Node.js** `>= 18.0.0` (tested on Node `v22`)
- **npm** `>= 9`
- **MongoDB** (Atlas connection string or local `mongod`), *or* use the zero-setup in-memory mode below for quick local evaluation.

### 1. Install dependencies

```bash
npm run install:all
```

### 2. Configure environment variables

Copy the example env files:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Update `server/.env`:
- Set `MONGODB_URI` to your MongoDB Atlas or local MongoDB URI.
- Set `JWT_SECRET` to a strong random string.

### 3. Start the application

**Option A — Standard MongoDB (Atlas or local `mongod`)**

```bash
# Optional: seed the demo user and sample subscriptions
npm run seed

# Terminal 1: backend API (http://localhost:5000)
npm run dev:server

# Terminal 2: frontend dev server (http://localhost:5173)
npm run dev:client
```

**Option B — Zero-setup local demo (in-memory MongoDB + auto-seed)**

```bash
# Terminal 1: starts an ephemeral MongoDB instance with demo data
npm run dev:server:memory

# Terminal 2: frontend dev server (http://localhost:5173)
npm run dev:client
```

### Demo Credentials (after seeding)
- **Email:** `demo@subguard.app`
- **Password:** `Password123!`

---

## Screenshots / Demonstration

> **TODO before submission:** Run the app locally and add 2–3 screenshots (or a short Loom/GIF demo link) in a `docs/screenshots/` folder:
> 1. `login.png` — Sign-in screen with demo credentials box
> 2. `dashboard.png` — Overview KPIs, category breakdown, upcoming renewals, and alerts
> 3. `modal.png` — Add/Edit subscription modal with inline validation

---

## Testing

Run the automated backend unit and integration test suite (`8 pass, 0 fail` verified against MongoDB 7.0.24):

```bash
npm test
```

What is covered:
- Billing cycle normalization (`weekly`, `monthly`, `quarterly`, `yearly`)
- UTC month-end clamping (`Jan 31` → `Feb 28` / `Feb 29`, leap-year yearly renewal)
- CSV formula-injection neutralization and RFC 4180 quote escaping
- Auth lifecycle (register, duplicate `409`, weak password `400`, wrong password `401`, login, profile update)
- JWT route protection (`401`) and cross-user isolation (`404`)
- Payload validation (negative amount, unsafe `javascript:` URL, invalid ObjectId)
- MongoDB aggregation summary calculations, trial alerts, and over-budget detection
- `POST /api/subscriptions/:id/renew` workflow (date advance, `trial` → `active`, history append, rejecting `cancelled`)
- CSV export headers and sanitization

### Known Limitations
- **No automated email/push reminders:** Renewal alerts are currently displayed inside the dashboard rather than delivered via cron-scheduled email or web push notifications.
- **Single currency per workspace:** All subscriptions on an account are displayed and aggregated in the user's chosen currency without live FX conversion.
- **No live payment-card sync:** Subscriptions are entered manually or via CSV export/review (no bank/Plaid integration).
- **Local in-memory demo mode is ephemeral:** When running `npm run dev:server:memory`, changes reset on server restart; use a persistent MongoDB URI for saved state.
- **Client-side E2E tests:** Automated tests currently cover backend utilities and REST endpoints; UI workflows should also be verified manually or extended with Playwright/Cypress.
- **JWT storage:** The access token is stored in `localStorage` for straightforward SPA/API decoupling; a production deployment serving API and UI from the same site could migrate to `HttpOnly; Secure; SameSite` cookies.

---

## Code0 Usage Experience (Complete Before Submission)

> **Important:** The assessment requires documenting **3–5 real development activities** where you used the [Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0). Open this project in VS Code with Code0 installed, run 3–5 focused tasks below (or your own), independently verify the results, and replace each placeholder with your actual experience before pushing to GitHub.

### Suggested Activities to Perform & Document

1. **Activity 1 — MongoDB Aggregation Pipeline Review**
   - **File:** `server/src/controllers/subscriptionController.js` (`getSummary`)
   - **Prompt idea:** *"Review the MongoDB aggregation pipeline for normalizing weekly/quarterly/yearly billing cycles. Check for edge cases with empty datasets, rounding precision, or index usage."*
   - **How Code0 helped:** `[Describe what Code0 suggested or flagged]`
   - **What I independently verified:** `[e.g., checked npm test summary assertions and MongoDB explain/manual calculation]`
   - **Final outcome:** `[Keep / modified code and why]`

2. **Activity 2 — Date Arithmetic & Renewal Edge Cases**
   - **File:** `server/src/utils/billing.js` (`advanceRenewalDate`)
   - **Prompt idea:** *"Analyze `advanceRenewalDate` for DST transitions, Jan 31 → Feb 28/29 clamping, and leap-year yearly renewals. Suggest any cleaner edge-case handling or extra unit tests."*
   - **How Code0 helped:** `[Describe Code0 output]`
   - **What I independently verified:** `[e.g., ran unit tests with 2024-02-29 and 2025-01-31]`
   - **Final outcome:** `[Resulting change or confirmation]`

3. **Activity 3 — Frontend Form Validation & Accessibility Audit**
   - **File:** `client/src/components/SubscriptionModal.jsx`
   - **Prompt idea:** *"Audit the add/edit subscription modal for accessibility (keyboard Escape close, focus trapping, ARIA labels) and client/server validation alignment."*
   - **How Code0 helped:** `[Describe Code0 suggestions]`
   - **What I independently verified:** `[e.g., tested invalid URLs, empty fields, keyboard navigation in browser]`
   - **Final outcome:** `[Improvements implemented]`

4. **Activity 4 — Security & Error-Handling Check**
   - **Files:** `server/src/middleware/errorHandler.js`, `server/src/controllers/subscriptionController.js`
   - **Prompt idea:** *"Review `escapeRegex`, `escapeCsvCell`, and the centralized error handler for potential ReDoS, CSV injection, or leaking stack traces in production."*
   - **How Code0 helped:** `[Describe Code0 feedback]`
   - **What I independently verified:** `[e.g., tested CSV output opening safely and verified NODE_ENV=production behavior]`
   - **Final outcome:** `[Final change or verification summary]`

---

## License

MIT — built for technical assessment evaluation.
