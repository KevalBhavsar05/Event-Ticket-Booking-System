# Event Ticket Booking System (TDD Kata)

A full-stack Event Ticket Booking System built using Test-Driven Development (TDD), clean coding practices (SOLID principles), and transparent AI-assisted workflows.

## Live Demo

- **Frontend (Vercel):** https://event-ticket-booking-system-gilt.vercel.app
  *(Note: The backend is hosted on Render's free tier, so the first request after inactivity may take ~30–50 seconds to wake up.)*

## Tech Stack

### Backend (`server/`)
- **Runtime & Framework:** Node.js, Express, TypeScript
- **Database & ORM:** PostgreSQL ([Prisma Postgres](https://www.prisma.io/postgres) with pooled `DATABASE_URL` + non-pooled `DIRECT_URL`), Prisma ORM
- **Validation:** Zod
- **Authentication:** JWT + bcryptjs
- **Email:** Nodemailer (offline `jsonTransport` for testing + live SMTP for production)
- **Testing:** Jest + Supertest

### Frontend (`client/`)
- **Framework:** Vite + React (TypeScript)
- **Styling & UI:** Tailwind CSS, shadcn/ui, Lucide React
- **Data Fetching & Tables:** TanStack Query, TanStack Table

---

## Project Structure

```text
.
├── server/                 # Express + TypeScript REST API & Prisma schema
│   ├── prisma/             # Prisma schema & migrations
│   └── src/
│       ├── config/         # Environment & Prisma client setup
│       ├── controllers/    # HTTP request/response handlers
│       ├── errors/         # Custom application error classes
│       ├── middlewares/    # Auth, role-guard, validation & error middleware
│       ├── repositories/   # Database access layer
│       ├── routes/         # Express route definitions
│       ├── services/       # Business logic layer
│       ├── types/          # Shared TypeScript definitions
│       ├── utils/          # Unique event & booking code generators
│       └── validators/     # Zod validation schemas
├── client/                 # Vite + React frontend SPA
├── prompts/                # AI prompt logs & raw session transcripts
├── docs/                   # Screenshots & test reports
└── README.md
```

---

## Local Setup & Running Instructions

### Prerequisites
- Node.js (v20+ recommended)
- PostgreSQL database ([Prisma Postgres](https://www.prisma.io/postgres) — provides both pooled and direct connection URLs)

### 1. Backend Setup (`server/`)
```bash
cd server
npm install
```

Copy the environment template and configure your credentials:
```bash
cp .env.example .env
```

Fill in `DATABASE_URL` (pooled Prisma Postgres URL), `DIRECT_URL` (direct non-pooled Prisma Postgres URL for migrations), `TEST_DATABASE_URL` (separate test database), and `JWT_SECRET` in `server/.env`. For email sending, set `MAIL_MODE="test"` (offline `jsonTransport` for testing/local dev) or `MAIL_MODE="smtp"` with your `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and `MAIL_FROM`.

Generate the Prisma client, apply migrations, and optionally seed demo data:
```bash
npx prisma generate
npx prisma migrate dev
npm run seed
```

#### Demo Accounts (Created by `npm run seed`)
| Role | Email | Password |
| --- | --- | --- |
| **Admin** | `admin@eventbooking.com` | `Admin@123` |
| **User** | `user@eventbooking.com` | `User@123` |

Run the development server:
```bash
npm run dev
```

Run the test suite:
```bash
npm test
npm run test:coverage
```

### 2. Frontend Setup (`client/`)
```bash
cd client
npm install
npm run dev
```

The frontend runs on `http://localhost:5173` and proxies `/api/*` requests to `http://localhost:5000` by default (or configure `VITE_API_BASE_URL` in `client/.env` from `client/.env.example`).

Run frontend tests and coverage:
```bash
npm test
npm run test:coverage
```

Build for production:
```bash
npm run build
```

---

## API Endpoints Overview

- **Health:** `GET /api/health`
- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` (Protected), `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`
- **Events (Protected):**
  - `POST /api/events` (Admin)
  - `GET /api/events`
  - `GET /api/events/search`
  - `PUT /api/events/:id` (Admin)
  - `DELETE /api/events/:id` (Admin)
- **Bookings (Protected):**
  - `POST /api/events/:id/book`
  - `POST /api/events/:id/add-seats` (Admin)
  - `GET /api/events/:id/bookings` (Admin — per-event booking details & customer list)
  - `GET /api/bookings/me`
  - `GET /api/bookings/metrics` (Admin — total bookings, cancelled bookings, completed events & event-wise breakdown)
  - `POST /api/bookings/:id/cancel`

---

## Test Report

- **Backend Suite (`server/`):** `23/23` test suites passed (`165/165` tests — unit, live PostgreSQL integration, auto-generated unique event & booking codes, venue location links, soft-delete event cancellation preserving bookings for refunds, booking & cancellation email notifications, multi-criteria search & 6-mode sorting, admin booking metrics & per-event booking details, concurrency safety, Nodemailer config, and OTP password reset tests)
  - **Coverage:** `94.51%` Statements | `82.60%` Branches | `99.03%` Functions | `94.67%` Lines (`100%` across all `services/` and `routes/`)
- **Frontend Suite (`client/`):** `8/8` Vitest + React Testing Library suites passed (`27/27` tests covering Auth, Forgot/Reset Password OTP Flow, Events Dashboard, Date Presets & 6-Mode Sorting, Booking Confirmation, Cancelled Event UI States, My Bookings Table & Cancel Confirmation, Admin Metrics & Event-Wise Breakdown, Dedicated Event Booking Details Page, Admin CRUD + Future-Date Validation, and Navbar Sign Out Confirmation)
  - **Coverage:** `83.47%` Statements | `82.64%` Branches | `76.30%` Functions | `83.47%` Lines (`100%` across `AuthShell`, `EventCard`, `eventFilters`, `format`, and `auth.schema`)
- See the full detailed breakdown in [docs/test-report.md](docs/test-report.md).

---

## Screenshots

### 1. Login Page
![Login Page](docs/screenshots/01-login.png)

### 2. Registration Page
![Registration Page](docs/screenshots/02-register.png)

### 3. Forgot & Reset Password (OTP Flow)
![Forgot and Reset Password](docs/screenshots/03-forgot-password.png)

### 4. Upcoming Events Dashboard (Filters, Date Presets & Sorting)
![Events Dashboard](docs/screenshots/04-events-dashboard.png)

### 5. Book Tickets Modal & Confirmation
![Book Tickets Modal](docs/screenshots/05-book-tickets-modal.png)
![Confirmation](docs/screenshots/05-confirmation.png)

### 6. My Bookings Table & Cancellation Flow
![My Bookings](docs/screenshots/06-my-bookings.png)
![Cancellation](docs/screenshots/06-cancellation.png)

### 7. Admin Console — Metrics & Upcoming Events Management
![Admin Dashboard Metrics](docs/screenshots/07-admin-dashboard-metrics.png)

### 8. Admin Console — Event-Wise Bookings Breakdown
![Admin Event-Wise Bookings](docs/screenshots/08-admin-event-wise-bookings.png)

### 9. Admin — Event Booking Details Page
![Admin Event Booking Details](docs/screenshots/09-admin-event-booking-details.png)

### 10. Admin — Add / Edit Event Modal
![Admin Add Event Modal](docs/screenshots/10-admin-add-event-modal.png)
![Admin Edit Event Modal](docs/screenshots/10-admin-edit-event-modal.png)

### 11. Email Notifications (Booking Confirmation, Cancellation & OTP)
![Email Notifications - Booking Confirmation](docs/screenshots/11-email-notifications-confirm-booking.png)
![Email Notifications - Cancel Booking Confirmation](docs/screenshots/11-email-notifications-cancel-booking.png)
![Email Notifications - Reset Password OTP](docs/screenshots/11-email-notifications-reset-password.png)

---

## My AI Usage

### AI Tools Used
- **Antigravity (Gemini):** AI coding assistant used inside the IDE.

### How I Used AI
- **Project & Backend Setup:** Used Antigravity to scaffold the initial repository structure, TypeScript/Express configuration, Jest + Supertest testing setup, Prisma database schema for PostgreSQL, and clean layered architecture (`controllers`, `services`, `repositories`, `validators`, `middlewares`).
- **Authentication (TDD):** Used Antigravity to write failing unit and integration tests first, then implement and refactor `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, and JWT/RBAC auth middlewares (`authenticate`, `requireRole`, `requireAdmin`) with Zod validation, bcryptjs password hashing, and JWT verification.
- **Events Management (TDD):** Used Antigravity to write failing unit and integration tests first, then implement and refactor `POST /api/events` (Admin-only with unique `eventCode` enforcement), `GET /api/events` (authenticated upcoming-only chronological listing), `GET /api/events/search` (multi-criteria search by name, venue, category, date range, and price range), `PUT /api/events/:id` (Admin-only update with duplicate `eventCode` protection), `DELETE /api/events/:id` (Admin-only deletion), and `POST /api/events/:id/add-seats` (Admin-only atomic seat increment).
- **Bookings (TDD):** Used Antigravity to write failing unit and integration tests first, then implement and refactor `POST /api/events/:id/book` (atomic Prisma seat-decrement transactions, price-at-booking calculation, past-event prevention, concurrency safety), `GET /api/bookings/me` (user-scoped bookings history with nested event details), and `POST /api/bookings/:id/cancel` (strict owner-only cancellation before event start, atomic seat restoration, and double-cancel concurrency safety).
- **Frontend Setup:** Used Antigravity to scaffold the Vite + React (TypeScript) SPA in `client/` with Tailwind CSS, shadcn/ui-style Radix primitives, TanStack Query, TanStack Table (`DataTable`), Lucide React icons, typed API client, and JWT `AuthContext` + protected routing.
- **Authentication UI:** Used Antigravity to build `LoginPage` and `RegisterPage` styled to the `radix-lyra` olive/lime shadcn preset with Zod validation, password visibility toggle, demo quick-fill buttons, TanStack Query mutations, and Vitest + React Testing Library tests.
- **Events Dashboard & Booking UI:** Used Antigravity to build `EventsPage`, `EventFiltersBar` (search by name, venue, category, date range, and price range), `EventCard` (auto-disabled for sold-out or already-started events), `BookTicketsDialog` (ticket quantity selector, live total price, TanStack Query invalidation), and Vitest component tests.
- **My Bookings UI:** Used Antigravity to build `MyBookingsPage` using TanStack Table (`DataTable`) with sortable columns, status filter tabs, `Confirmed`/`Cancelled` badges, `CancelBookingDialog` confirmation (shown strictly on upcoming confirmed bookings), and Vitest component tests.
- **Admin Panel UI:** Used Antigravity to build `AdminEventsPage` with booking & event metrics KPIs (`Total Bookings`, `Cancelled Bookings`, `Completed Events`, `Confirmed Revenue`), Event-Wise Bookings breakdown, dedicated `AdminEventBookingsPage` (`/admin/events/:id/bookings`), `EventFormDialog` (auto-generated unique `eventCode`, optional Google Maps `venueLink`, future-only date picker), `AddSeatsDialog`, `DeleteEventDialog` (soft-delete cancellation preserving bookings for refunds), and Vitest component tests.
- **Email & UX Enhancements (TDD):** Used Antigravity to build dual-mode Nodemailer configuration (`test` + `smtp`), OTP-based Forgot/Reset Password flow, automated Booking Confirmation & Cancellation emails, INR (₹) currency formatting, global light grid with hover spotlight, quick Date filter presets (`Today`, `Tomorrow`, `This Weekend`, `Custom Range`), and 6-mode event sorting.

### AI Prompt Logs & Full Transcript
- **User Prompts Log:** [prompts/user-prompts.md](prompts/user-prompts.md) — Chronological record of all user prompts given during development.
- **Full Conversation Transcript:** [prompts/conversation-transcript.md](prompts/conversation-transcript.md) — Complete unedited Antigravity conversation history (all user prompts & assistant responses, with credentials and local OS paths redacted).

### Reflection on Workflow Impact
- AI accelerated boilerplate setup (TypeScript, Jest, Prisma, and Express middleware configuration) while letting me focus on strict Red-Green-Refactor TDD cycles, business rules, and clean architecture boundaries. Every generated piece is verified through automated tests and reviewed carefully before committing.
