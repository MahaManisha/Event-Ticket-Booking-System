# Eventora — Event Discovery & Ticket Booking System

> **Discover. Experience. Remember.**

Eventora is a full-stack event discovery and ticket booking platform built with React, Vite, Tailwind CSS, Node.js, Express, and MongoDB Atlas using Test-Driven Development (TDD).

---

## Features

- **Customer Event Discovery**: Two-column editorial homepage with featured event spotlight, personalized greeting and booking preview for signed-in customers, debounced search (name/venue), category filters, date/price range filters, loading skeletons, and empty/error states.
- **Event Details & Booking**: Real-time seat availability, quantity validation, backend-calculated total pricing, and booking confirmation.
- **My Bookings**: View upcoming, past, and cancelled bookings with confirmation-protected cancellation.
- **Admin Dashboard**: Role-protected `/admin` console with live statistics, event creation, safe capacity editing (preserving booked seats), seat additions, and booking-protected event deletion.
- **Security & Concurrency**: JWT authentication, `bcryptjs` password hashing, role-based authorization (`admin` / `user`), automatic idempotent admin bootstrap, and MongoDB multi-document ACID transactions for booking, cancellation, and capacity updates.

---

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS v4, React Router, Axios, Lucide React
- **Backend:** Node.js, Express.js, MongoDB Atlas, Mongoose, JWT, bcryptjs
- **Testing:** Jest, Supertest, Vitest, React Testing Library

---

## Architecture

```text
Event-Ticket-Booking-System/
├── frontend/                  # React + Vite + Tailwind CSS
│   └── src/
│       ├── components/        # Navbar, Footer, EventCard, SearchBar, AdminLayout, Modals, Route guards
│       ├── context/           # AuthContext (JWT session & role state)
│       ├── pages/             # Home, Login, Register, EventDetails, MyBookings, Admin*
│       ├── services/          # api.js, authService.js, eventService.js, bookingService.js
│       └── tests/             # Vitest + React Testing Library suites
├── backend/                   # Express.js + Mongoose REST API
│   ├── src/
│   │   ├── config/            # db.js (MongoDB Atlas connection)
│   │   ├── controllers/       # authController, eventController, bookingController
│   │   ├── middleware/        # authMiddleware (JWT + RBAC), errorHandler
│   │   ├── models/            # User, Event, Booking
│   │   ├── routes/            # authRoutes, eventRoutes, bookingRoutes
│   │   ├── services/          # authService, eventService, bookingService
│   │   └── utils/             # adminBootstrap.js, promoteAdmin.js
│   └── tests/                 # Jest + Supertest unit & integration suites
├── prompts/                   # AI conversation exports (for assessment transparency)
├── screenshots/               # Application screenshots
└── TEST_REPORT.md             # Automated & manual verification summary
```

---

## Prerequisites

- Node.js 18+ and npm
- A MongoDB Atlas cluster (supporting multi-document transactions)

---

## Setup & Installation

### 1. Backend Setup

```bash
cd backend
npm install
```

Create `backend/.env` using `backend/.env.example` as a template:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://username:password@cluster-host/eventora?retryWrites=true&w=majority
TEST_MONGO_URI=mongodb+srv://username:password@cluster-host/eventora_test?retryWrites=true&w=majority
JWT_SECRET=replace_with_secure_random_secret
JWT_EXPIRES_IN=7d
CORS_ORIGIN=http://localhost:5173
ADMIN_NAME=Eventora Admin
ADMIN_EMAIL=admin@eventora.local
ADMIN_PASSWORD=replace_with_secure_admin_password
```

- **Automatic Admin Bootstrap**: On startup, `server.js` connects to `eventora` and runs `ensureAdminExists()`, which idempotently creates the configured admin account if it does not already exist (without resetting existing passwords or modifying other users).
- Start the backend:

```bash
npm start
```

### 2. Frontend Setup

```bash
cd frontend
npm install
```

Create `frontend/.env` (optional if using default `http://localhost:5000/api`):

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev
```

---

## API Endpoints

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Service health check |
| `POST` | `/api/auth/register` | Public | Register customer account |
| `POST` | `/api/auth/login` | Public | Authenticate & receive JWT |
| `GET` | `/api/auth/me` | Authenticated | Get current user profile |
| `GET` | `/api/events` | Public | List upcoming events |
| `GET` | `/api/events/search` | Public | Search & filter events |
| `GET` | `/api/events/:id` | Public | Get event details |
| `POST` | `/api/events` | Admin | Create event |
| `PUT` | `/api/events/:id` | Admin | Update event & capacity safely |
| `DELETE` | `/api/events/:id` | Admin | Delete event (blocked if bookings exist) |
| `POST` | `/api/events/:id/add-seats` | Admin | Add seats to an event |
| `POST` | `/api/events/:id/book` | Authenticated | Book tickets (transactional) |
| `GET` | `/api/bookings/me` | Authenticated | View current user's bookings |
| `POST` | `/api/bookings/:id/cancel` | Authenticated | Cancel own booking (transactional) |

---

## Running Tests

### Backend (runs against `eventora_test`)

```bash
cd backend
npm test
```

### Frontend (Vitest + React Testing Library)

```bash
cd frontend
npm test
npm run build
```

---

## Screenshots

> Note: Capture the following screenshots from the running application into `screenshots/`:

- ![Customer Homepage](screenshots/homepage.png)
- ![Event Listing](screenshots/event-listing.png)
- ![Event Details](screenshots/event-details.png)
- ![Booking Confirmation](screenshots/booking-confirmation.png)
- ![My Bookings](screenshots/my-bookings.png)
- ![Cancellation Result](screenshots/cancellation.png)
- ![Admin Dashboard](screenshots/admin-dashboard.png)
- ![Manage Events](screenshots/admin-events.png)
- ![Create / Edit Event](screenshots/admin-create-edit-event.png)

---

## Known Limitations

- Automated headless browser E2E screenshots were not captured in CI/sandbox because Playwright/Puppeteer is not installed locally; frontend integration is verified via Vitest + React Testing Library with mocked API services, and backend APIs are verified via Jest + Supertest against `eventora_test`.

---

## My AI Usage

- **AI Tools Used**: Google Antigravity (coding assistant) was used throughout Milestones 1–6. See [AI_ASSISTANCE.md](AI_ASSISTANCE.md) for the full disclosure of responsibilities and Git history transparency.
- **Exported Session Transcripts**: The 4 Google Antigravity session records are preserved in [`prompts/`](prompts/README.md) (`antigravity-session-01.jsonl` through `antigravity-session-04.jsonl`, with credentials and local paths redacted).
- **Learning Reference (Non-Transcript)**: [prompts/chatgpt-learning-assistance.md](prompts/chatgpt-learning-assistance.md) provides an illustrative conceptual learning guide; no actual ChatGPT conversation transcripts are included.
- **TDD Workflow & Human Review**: Every feature and bug fix followed strict Red → Green → Refactor, and all generated code, database safety guards (`eventora` vs `eventora_test`), security rules, and UI flows were reviewed and verified by the developer.

## Application Screenshots

### 1. Home Page (Public)
![Eventora Home Page](screenshots/01-home-page.jpg)

### 2. Explore Events Page
![Explore Events Page](screenshots/02-explore-events.jpg)

### 3. Event Details Page (Public)
![Event Details Public View](screenshots/03-event-details-public.jpg)

### 4. Booking Confirmed (Customer)
![Booking Confirmed](screenshots/04-booking-confirmed.jpg)

### 5. My Bookings Page (Customer)
![My Bookings Page](screenshots/05-my-bookings.png)

### 6. Cancel Booking Confirmation Modal
![Cancel Booking Confirmation Modal](screenshots/06-cancel-booking-modal.png)

### 7. Admin Dashboard
![Admin Dashboard](screenshots/07-admin-dashboard.png)

### 8. Admin Manage Events Page
![Admin Manage Events Page](screenshots/08-admin-manage-events.png)
