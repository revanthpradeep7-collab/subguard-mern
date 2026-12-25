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
- **Validation & error handling** — Request schema validation via `zod`, Mongoose validation fallback, centralized Express error handler (`400`/`401`/`404`/`409`/`500`), React ErrorBoundary, and inline form feedback.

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
  UI["React + Vite Client<br/>(:5173)"] -- "HTTP /api/* + Bearer JWT" --> API["Express.js REST API<br/>(:5000)"]
  API --> MW["Middleware<br/>(Helmet, CORS, Rate Limit,<br/>Zod Validation, JWT Auth)"]
  MW --> CTRL["Controllers<br/>(Auth & Subscriptions)"]
  CTRL --> DB[("MongoDB<br/>(Users & Subscriptions)")]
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
- **Node.js** `>= 20.19.0`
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

## Testing

Run the automated backend unit and integration tests (8 of 8 passing):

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
- **Past renewal dates:** The subscription form accepts dates in the past.
- **Default renewal date:** It is calculated in UTC, so in India it shows the previous day between midnight and 5:30 AM.
- **Form feedback:** Focus does not move to the first invalid field, and the 300-character URL limit is only checked by the server.
- **Older amounts:** A saved amount with more than two decimals must be corrected before the subscription can be edited.
- **JWT storage:** The access token is stored in `localStorage` for straightforward SPA/API decoupling; a production deployment serving API and UI from the same site could migrate to `HttpOnly; Secure; SameSite` cookies.

---

## Code0 Usage Experience 
1.#### Activity 1 — MongoDB Aggregation Pipeline Review

- **File:** `server/src/controllers/subscriptionController.js`
- **How Code0 helped:** Used Code0 to review the MongoDB aggregation pipeline, including billing-cycle normalization, category-wise spending, status counts, empty datasets, rounding precision, and aggregation performance.
- **What I independently verified:** Inspected the `getSummary` function and confirmed that weekly, quarterly, and yearly subscriptions are normalized into monthly equivalents. Verified that spending is grouped by category and rounded after aggregation. Also identified that trial subscriptions are excluded from monthly spending and that `toMonthlyAmount()` is used in CSV export rather than the summary calculation.
- **Final outcome:** Retained the existing aggregation implementation after reviewing its behavior. Identified opportunities for further improvement, including validation of billing cycles and possible aggregation optimization.

2.#### Activity 2 — Renewal Date and Billing Cycle Edge-Case Review

- **File:** `server/src/utils/billing.js`
- **How Code0 helped:** Used Code0 to review the `advanceRenewalDate()` function for monthly, weekly, quarterly, and yearly billing cycles, including month-end dates, leap years, and UTC handling.
- **What I independently verified:** Inspected the implementation and confirmed that month-based renewals use a clamping mechanism to prevent invalid dates, weekly renewals add seven UTC days, and date calculations use UTC methods to avoid local daylight-saving changes. Also identified that invalid dates are not explicitly validated and unknown billing cycles default to monthly.
- **Final outcome:** Retained the existing implementation after reviewing its date-handling behavior. Identified possible future improvements, including input validation and documenting whether renewal dates should retain the original day after month-end clamping.

3.### Activity 3 — Frontend Form Validation and Accessibility Review

- **File reviewed and updated:** `client/src/components/SubscriptionModal.jsx`

**How Code0 helped:**
- Reviewed the subscription form's validation, error messages and accessibility.
- Implemented the requested validation and accessibility improvements.
- Re-checked the changes against the review and fixed remaining gaps.
- Ran behavior checks in a simulated browser and a production build.

**Changes made:**
- Empty reminder-days values are now rejected, and only whole numbers from 0 to 90 are accepted.
- Amounts must be greater than 0 and at most 1,000,000, with no more than two decimal places. Exponent notation is rejected.
- Field errors are linked to their inputs using `aria-invalid` and `aria-describedby`.
- The server error message now uses `role="alert"`.
- The first field receives focus when the modal opens, and focus returns to the previous element on close.
- Tab and Shift+Tab stay within the modal.
- Escape closes the modal except while saving, and the close button is disabled during saving.

**Verification:**
- Simulated-browser (jsdom) checks covered amount and reminder validation, error linking, Escape, Tab wrapping and focus restoration.
- The production build succeeded on a temporary client copy, with the local `subguard-mern` dependency removed.
- All 8 server tests passed locally using `npm test` (3 billing utility tests and 5 API integration tests). These do not cover the frontend modal.
- Manual browser testing completed for keyboard navigation, focus handling and form validation.

**Remaining items:**
- Past renewal dates are still accepted.
- The default renewal date can be a day behind in India between midnight and 5:30 AM, because it is calculated in UTC.
- The website URL input does not enforce the server's 300-character limit.
- The reminder error message does not mention that a whole number is required.
- Focus does not move to the first invalid field after a failed submit.
- A saved amount with more than two decimals must be corrected before the subscription can be edited.
- Dropdown values and the saving state are not checked in the form's own submit logic.
- Screen reader testing is pending.

**Outcome:**
- The requested improvements were implemented, the server tests passed and manual browser testing was completed. The remaining items are still open.


---

## License

MIT — built for technical assessment evaluation.
