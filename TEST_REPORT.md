# Eventora — Test Report

## 1. Automated Test Results

### Backend (`cd backend && npm test` against `eventora_test`)
- **Test Suites**: `8 passed, 8 total`
- **Tests**: `96 passed, 96 total`
- **Suites**:
  - `tests/integration/auth.test.js` — Registration, login, JWT validation, expired/missing tokens, role-based access
  - `tests/integration/adminBootstrap.test.js` — Idempotent admin creation, password hashing, missing env handling, unrelated user preservation
  - `tests/integration/event.test.js` — Event CRUD, search/filtering, `add-seats`, safe `totalSeats` editing, booking-protected deletion, `401`/`403` admin authorization
  - `tests/integration/booking.test.js` — Booking, `GET /api/bookings/me`, cancellation, transaction rollback on failures, 0-seat overbooking rejection, concurrent booking/cancellation, ownership (`403`), past-event restrictions
  - `tests/integration/health.test.js` — Health check & 404 handler
  - `tests/unit/authMiddleware.test.js` — `authenticate` & `authorize` middleware
  - `tests/unit/eventService.test.js` — `buildEventSearchQuery`
  - `tests/unit/bookingService.test.js` — `validateQuantity`, `calculateTotalPrice`

### Frontend (`cd frontend && npm test`)
- **Test Files**: `4 passed (4)`
- **Tests**: `33 passed (33)`
- **Suites**:
  - `src/tests/App.test.jsx` — App branding & tagline
  - `src/tests/navbar.test.jsx` — Active route highlighting (`/`, `/events`, `/events/:id`, `/my-bookings`, `/admin/*`, `/login`)
  - `src/tests/eventora.test.jsx` — Homepage discovery, personalized hero & **Your Bookings**, search/category filtering, registration/login/logout, event details, booking confirmation, cancellation
  - `src/tests/admin.test.jsx` — Admin route protection, role-based login redirect, dashboard stats, Create/Edit Event (including `totalSeats`), Delete Event modal, Add Seats modal

### Frontend Production Build (`cd frontend && npm run build`)
- `vite build` succeeded cleanly (`dist/index.html`, CSS `29.67 kB`, JS `325.81 kB`).

---

## 2. Manual Verification Performed
- Verified `backend/.env` connects development server (`npm start`) to `eventora` and automated tests (`npm test`) to `eventora_test`.
- Verified `GET http://localhost:5000/api/events` returns HTTP `200` to the frontend on `http://localhost:5173`.
- Verified automatic admin bootstrap creates `admin@eventora.local` with `role: admin` in `eventora`.

---

## 3. Known Limitations
- Automated headless browser E2E screenshots were not captured in this environment because Playwright/Puppeteer is not installed locally and Chrome remote debugging (`DevToolsActivePort`) was not enabled.
