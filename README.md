# Personal Finance Tracker

Full-featured Personal Finance Tracker with a **Java Spring Boot** backend and **React + Tailwind CSS** frontend.

## Project Structure

- **`/backend`** — Spring Boot 3.x, Maven, JWT auth, JPA, PostgreSQL / H2
- **`/frontend`** — React 18, Vite, Tailwind CSS, React Router, Axios, Recharts, React Hook Form

## Prerequisites

- **Backend:** Java 17+, Maven 3.8+
- **Frontend:** Node.js 18+, npm
- **Optional (production):** PostgreSQL 14+

## Quick Start (Local Development)

### 1. Backend (H2 in-memory, auto-seeded)

```bash
cd backend
mvn spring-boot:run
```

- Uses **dev** profile by default: H2 in-memory DB, schema created on startup.
- **Demo user is auto-created:** `username: demo`, `password: demo123`
- Sample data: 3 months of transactions across all categories and budgets for the current month.

API base: **http://localhost:8080**

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

- App: **http://localhost:5173**
- Log in with `demo` / `demo123` to see the populated dashboard.

### 3. Run Both for Demo Day

1. Start backend: `cd backend && mvn spring-boot:run`
2. Start frontend: `cd frontend && npm run dev`
3. Open http://localhost:5173 → Register or log in as `demo` / `demo123`
4. Dashboard shows summary cards, 6-month income/expense line chart, category donut chart, and recent transactions.

---

## Backend Details

- **Java 17**, Spring Boot 3.2, Spring Data JPA, Spring Security with JWT.
- **Database:** H2 in-memory for `dev` (see `application-dev.properties`), PostgreSQL for production (`application-prod.properties`).
- **Endpoints:**
  - `POST /api/auth/register`, `POST /api/auth/login`
  - `GET/POST/PUT/DELETE /api/transactions` (paginated, filter by category, type, date range)
  - `GET/POST/PUT/DELETE /api/budgets` (optional `month` query param: `yyyy-MM`)
  - `GET /api/dashboard/summary` — monthly income, expenses, net savings, savings rate %, category breakdown, 6-month trend, recent 5 transactions
- **CORS:** Allows `http://localhost:5173`.
- **Exception handling:** Global handler returns structured error responses (validation, 401, 404, 500).

### Run with PostgreSQL

1. Create DB, e.g. `financetracker`.
2. Set env or `application-prod.properties`: `DATABASE_URL`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`.
3. Run with profile: `mvn spring-boot:run -Dspring-boot.run.profiles=prod`
4. (Optional) Seed data: register a user in the app, then run `backend/scripts/seed.sql` after replacing `USER_ID` with that user’s id (see script comments).

---

## Frontend Details

- **Pages:** Login, Register, Dashboard, Transactions, Budgets, Profile.
- **Auth:** JWT in `localStorage`; Axios interceptor adds `Authorization: Bearer <token>`; 401 redirects to login.
- **Dashboard:** Summary cards (Income, Expenses, Net Savings, Savings Rate), Recharts line chart (income vs expenses, 6 months), donut chart (expense by category), recent 5 transactions table.
- **Transactions:** Paginated table, filters (category, type, date range), Add (modal), Edit/Delete per row.
- **Budgets:** Cards per category with progress bar (currentSpend / monthlyLimit), green/yellow/red; month selector; Add/Edit/Delete.
- **UI:** Dark sidebar, white content area, rounded cards, subtle shadows.

---

## Seed Data (Dev / Demo)

- **H2 + dev profile:** Data is seeded automatically on startup via `DevDataLoader` (demo user + 3 months of transactions + current month budgets).
- **PostgreSQL:** Use `backend/scripts/seed.sql` to insert sample transactions and budgets for an existing user; set `USER_ID` in the script to the id of the user you created via the app (e.g. after registering `demo` / `demo123`).

---

## AI Usage (Interview Talking Points)

- **Scaffolding:** Used AI (Cursor/Claude) to scaffold the Spring Boot entity and repository layer.
- **Charts:** Used AI to generate the Recharts chart components and then customized them.
- **Security:** Manually wrote the JWT filter chain and security config to understand them deeply.
- **UI:** Used AI to generate the Tailwind component structure, then adjusted spacing, colors, and layout by hand.
- **Debugging:** Debugged CORS and JWT expiry issues manually after AI-generated config didn’t work out of the box.
