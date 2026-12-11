# Backend Test Report

**Date:** 2026-12-11
**Command:** `npm --prefix server run test:coverage`
**Result:** **23 passed / 23 total test suites** | **165 passed / 165 total tests**

## Coverage Summary

| Metric | Percentage |
| --- | --- |
| **Statements** | **94.51%** |
| **Branches** | **82.60%** |
| **Functions** | **99.03%** |
| **Lines** | **94.67%** |

### Per-Layer Breakdown

| Layer / File | % Stmts | % Branch | % Funcs | % Lines |
| --- | ---: | ---: | ---: | ---: |
| `src/app.ts` | 100.00 | 100.00 | 100.00 | 100.00 |
| `src/routes/*` (all 5 files) | 100.00 | 100.00 | 100.00 | 100.00 |
| `src/services/*` (all 5 files) | 100.00 | 91.22 | 100.00 | 100.00 |
| `src/repositories/*` | 98.27 | 88.00 | 100.00 | 98.27 |
| `src/validators/*` | 96.15 | 95.45 | 100.00 | 96.00 |
| `src/controllers/*` | 92.20 | 0.00 | 100.00 | 92.20 |
| `src/middlewares/auth.middleware.ts` | 100.00 | 100.00 | 100.00 | 100.00 |
| `src/middlewares/validateRequest.ts` | 100.00 | 100.00 | 100.00 | 100.00 |
| `src/middlewares/errorHandler.ts` | 54.54 | 37.50 | 100.00 | 54.54 |
| `src/config/*` | 80.00 | 71.42 | 75.00 | 81.57 |

## Test Suites Executed (23 Suites / 165 Tests)

### Unit Tests (8 Suites)
- `tests/unit/codeGenerator.test.ts` — `generateEventCode` & `generateBookingCode` format, unambiguous charset, and uniqueness
- `tests/unit/mail.templates.test.ts` — Booking confirmation & cancellation INR email templates and HTML escaping
- `tests/unit/auth.helpers.test.ts` — `JwtTokenService` & `BcryptPasswordService`
- `tests/unit/auth.service.test.ts` — `AuthService` (`register`, `login`, `getCurrentUser`)
- `tests/unit/auth.middleware.test.ts` — `authenticate`, `requireRole`, `requireAdmin`
- `tests/unit/event.service.test.ts` — `EventService` (`createEvent` with unique auto-generated/explicit `eventCode`, `getUpcomingEvents`, `searchEvents`, `updateEvent`, `deleteEvent`, `addSeats`)
- `tests/unit/booking.service.test.ts` — `BookingService` (`bookTickets` with unique auto-generated `bookingCode`, `getUserBookings`, `cancelBooking`)
- `tests/unit/mailer.test.ts` — Nodemailer testing (`jsonTransport`) & live SMTP configurations and `NodemailerMailService`

### Integration Tests Against Live PostgreSQL (15 Suites)
- `tests/integration/bookings.email.test.ts` — Automated booking confirmation & cancellation email delivery to user via Nodemailer
- `tests/integration/admin.bookings.test.ts` — `GET /api/bookings/metrics` & `GET /api/events/:id/bookings` (Admin RBAC, global & event-wise booking metrics, completed events count, and per-booking customer details)
- `tests/integration/health.test.ts` — `GET /api/health` & 404 fallback
- `tests/integration/auth.register.test.ts` — `POST /api/auth/register`
- `tests/integration/auth.login.test.ts` — `POST /api/auth/login`
- `tests/integration/auth.me.test.ts` — `GET /api/auth/me` & `authenticate + requireAdmin`
- `tests/integration/auth.reset-password.test.ts` — `POST /api/auth/forgot-password` & `POST /api/auth/reset-password` (OTP hashing, email delivery, expiry, replay prevention)
- `tests/integration/events.create-list.test.ts` — `POST /api/events` & `GET /api/events`
- `tests/integration/events.search.test.ts` — `GET /api/events/search`
- `tests/integration/events.update.test.ts` — `PUT /api/events/:id`
- `tests/integration/events.delete.test.ts` — `DELETE /api/events/:id` (soft-delete cancellation preserving bookings for refund tracking, blocking new bookings)
- `tests/integration/events.add-seats.test.ts` — `POST /api/events/:id/add-seats`
- `tests/integration/bookings.book.test.ts` — `POST /api/events/:id/book` (including concurrent overbooking prevention)
- `tests/integration/bookings.me.test.ts` — `GET /api/bookings/me`
- `tests/integration/bookings.cancel.test.ts` — `POST /api/bookings/:id/cancel` (including concurrent double-cancel prevention)

---

# Frontend Test Report

**Date:** 2026-12-12
**Command:** `npm --prefix client run test:coverage`
**Result:** **8 passed / 8 total test files** | **27 passed / 27 total component & helper tests**

## Coverage Summary

| Metric | Percentage |
| --- | --- |
| **Statements** | **83.47%** |
| **Branches** | **82.64%** |
| **Functions** | **76.30%** |
| **Lines** | **83.47%** |

### Per-Layer Breakdown

| Layer / File | % Stmts | % Branch | % Funcs | % Lines |
| --- | ---: | ---: | ---: | ---: |
| `src/components/auth/*` (`AuthShell.tsx`) | 100.00 | 100.00 | 100.00 | 100.00 |
| `src/validators/*` (`auth.schema.ts`, `event.schema.ts`) | 98.58 | 88.88 | 100.00 | 98.58 |
| `src/components/admin/*` (modals & TanStack Table columns) | 93.57 | 84.55 | 81.96 | 93.57 |
| `src/components/ui/*` (Radix & DataTable primitives) | 90.20 | 90.00 | 81.25 | 90.20 |
| `src/context/AuthContext.tsx` | 90.14 | 88.88 | 100.00 | 90.14 |
| `src/components/bookings/*` (table columns & cancel modal) | 89.66 | 84.21 | 75.00 | 89.66 |
| `src/pages/*` (all 7 pages) | 86.46 | 79.43 | 74.66 | 86.46 |
| `src/components/events/*` (`EventCard` 100%, modal, filters) | 85.62 | 80.43 | 61.29 | 85.62 |
| `src/lib/*` (`eventFilters`, `format`, `utils` 100%) | 70.68 | 94.28 | 83.33 | 70.68 |
| `src/components/layout/*` (`Navbar` 95.23%) | 50.20 | 70.58 | 66.66 | 50.20 |

### Frontend Test Suites Executed (8 Suites / 27 Tests)
- `src/lib/__tests__/eventFilters.test.ts` (3 tests) — Date presets (`Today`, `Tomorrow`, `This Weekend` across weekdays/Sat/Sun) and all 6 event sorting modes.
- `src/pages/__tests__/AuthPages.test.tsx` (4 tests) — Login & Register Zod validation, demo quick-fill, 401 alert handling, password mismatch check, JWT session persistence, and dashboard redirect.
- `src/pages/__tests__/ForgotPasswordPage.test.tsx` (3 tests) — Login link to Forgot Password, 2-step OTP request & reset validation, password reset confirmation dialog, invalid/expired OTP alert, and redirect to `/login`.
- `src/pages/__tests__/EventsPage.test.tsx` (4 tests) — Upcoming events rendering, disabled `"Book"` button for sold-out, started, and cancelled events, search/filter + Date presets (`Today`, `Tomorrow`, `This Weekend`, `Custom Range`), 6-mode Sort dropdown, and Book Tickets modal + confirmation dialog.
- `src/pages/__tests__/MyBookingsPage.test.tsx` (3 tests) — TanStack Table bookings display (including unique `bookingCode` column), `"Cancel"` button shown strictly on upcoming confirmed bookings, status filter tabs, and cancel confirmation dialog.
- `src/pages/__tests__/AdminEventsPage.test.tsx` (6 tests) — Admin TanStack Table, booking & completed-event metrics KPIs, Event-Wise Bookings tab, Add Event (auto-generated unique `eventCode` + optional `venueLink`) + confirmation, Edit Event + confirmation, Add Seats + confirmation, Delete/Cancel Event + confirmation, and disabled past dates + future-date validation.
- `src/pages/__tests__/AdminEventBookingsPage.test.tsx` (3 tests) — Dedicated Event Booking Details page showing event metadata, per-event booking KPIs, cancelled event refund preservation banner, individual customer bookings table, status filter tabs, and live search.
- `src/components/layout/__tests__/Navbar.test.tsx` (1 test) — Sign Out confirmation dialog verifying session is preserved until confirmed.
