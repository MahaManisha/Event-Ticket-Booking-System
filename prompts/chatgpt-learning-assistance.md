# ChatGPT Learning & Conceptual Guidance Reference

> **Note:** This is a **learning reference document** summarizing the types of conceptual guidance a developer may seek from ChatGPT while building **Eventora**. It is **not** an exported ChatGPT conversation transcript, and the sample questions below are illustrative examples rather than actual conversation logs.

---

## 1. Understanding Project Requirements

### Assessment Requirements & Milestone Breakdown
- **Concept**: Translating a broad product specification into small, testable milestones (e.g., Auth → Events → Bookings → Frontend → Admin Analytics).
- **Why it matters in Eventora**: Prevents scope creep and ensures each layer (database, API, UI) is verified before moving on.
- **Eventora Example**: Completing and testing JWT authentication (`POST /api/auth/register`, `POST /api/auth/login`) before building event creation or ticket booking.
- **Sample Learning Question**: *"How should I break down an Event Ticket Booking System into incremental milestones so each part can be tested independently?"*

### Functional vs. Non-Functional Requirements
- **Concept**: Functional requirements define *what* the system does (e.g., book tickets); non-functional requirements define *how* it behaves (security, data consistency, responsiveness).
- **Why it matters in Eventora**: Booking tickets requires both functional flows and non-functional guarantees like preventing overbooking and protecting admin routes.
- **Eventora Example**: Ensuring `availableSeats` never drops below `0` even under concurrent booking requests.
- **Sample Learning Question**: *"What are the key non-functional requirements for a ticket booking system?"*

---

## 2. Technology and Architecture Learning

### Full-Stack MERN Architecture (React, Node.js, Express, MongoDB)
- **Concept**: Separating the user interface (React + Vite) from the REST API server (Node.js + Express) and persistent database (MongoDB + Mongoose).
- **Why it matters in Eventora**: Keeps UI rendering fast and decoupled from database queries and business rules.
- **Eventora Example**: React calls `GET /api/events` via Axios; Express queries MongoDB and returns JSON.
- **Sample Learning Question**: *"How do React, Express, and MongoDB communicate in a typical RESTful web application?"*

### JWT Authentication & Role-Based Authorization
- **Concept**: Issuing a signed JSON Web Token (JWT) on login and verifying it on protected routes, then checking `user.role` (`user` vs. `admin`).
- **Why it matters in Eventora**: Ensures only admins can create/edit/delete events or view analytics, while customers only manage their own bookings.
- **Eventora Example**: `authenticate` verifies the Bearer token and `authorize('admin')` blocks normal users with `403 Forbidden`.
- **Sample Learning Question**: *"How does JWT authentication work with Express middleware for role-based access control?"*

---

## 3. Database Concepts

### MongoDB Collections, Schemas & References
- **Concept**: Defining structured Mongoose schemas (`User`, `Event`, `Booking`) and linking documents using `ObjectId` references (`ref`).
- **Why it matters in Eventora**: Allows bookings to reference both the customer (`User`) and the event (`Event`) without duplicating event details.
- **Eventora Example**: `Booking` stores `user: ObjectId` and `event: ObjectId` and uses `.populate('event')` when listing a customer's bookings.
- **Sample Learning Question**: *"When should I use ObjectId references vs. embedded documents in MongoDB for bookings?"*

### Indexing & Data Consistency
- **Concept**: Adding database indexes on frequently queried or unique fields (`email`, `eventCode`, `{ user: 1, bookingDate: -1 }`).
- **Why it matters in Eventora**: Enforces uniqueness at the database level and keeps search and dashboard queries fast.
- **Eventora Example**: Unique index on `eventCode` prevents duplicate event codes even under concurrent admin requests.
- **Sample Learning Question**: *"Why are unique indexes important in MongoDB, and how do I handle duplicate key errors in Express?"*

---

## 4. Backend Concepts

### Layered Architecture (Routes → Controllers → Services → Models)
- **Concept**: Separating HTTP routing, request/response handling, business logic, and data access into distinct modules.
- **Why it matters in Eventora**: Makes business logic easy to unit-test and keeps controllers clean.
- **Eventora Example**: `eventRoutes.js` validates input, `eventController.js` handles HTTP status codes, and `eventService.js` builds search queries and updates MongoDB.
- **Sample Learning Question**: *"What is the difference between a controller and a service in an Express.js backend?"*

### Atomic Operations & MongoDB Transactions
- **Concept**: Using atomic `$inc` updates and Mongoose transactions (`session.withTransaction`) so multi-step writes either all succeed or all roll back.
- **Why it matters in Eventora**: Prevents race conditions where two users book the last seat simultaneously, or where a booking is created without decrementing `availableSeats`.
- **Eventora Example**: Decrementing `availableSeats` only when `availableSeats >= quantity` inside a transaction.
- **Sample Learning Question**: *"How do MongoDB transactions prevent overbooking when multiple users book tickets at the same time?"*

---

## 5. TDD and Testing

### Red-Green-Refactor & Testing Tools
- **Concept**: Writing a failing test first (**Red**), implementing the minimum code to pass (**Green**), and cleaning up (**Refactor**) using Jest + Supertest (backend) and Vitest + React Testing Library (frontend).
- **Why it matters in Eventora**: Catches regressions early and verifies edge cases like invalid inputs, `401`/`403` responses, and UI state transitions.
- **Eventora Example**: Writing integration tests for `POST /api/events` (403 for normal users, 409 for duplicate `eventCode`) before implementing `eventRoutes.js`.
- **Sample Learning Question**: *"How do I structure Supertest integration tests with Jest for an Express and Mongoose API?"*

### Edge Cases (Overbooking, Duplicate Cancellation, Ownership)
- **Concept**: Testing boundary conditions and unauthorized actions rather than only happy paths.
- **Why it matters in Eventora**: Protects inventory integrity and user privacy.
- **Eventora Example**: Verifying that cancelling an already-cancelled booking does not double-restore seats, and that User A cannot cancel User B's booking.
- **Sample Learning Question**: *"What edge cases should I test in a ticket booking and cancellation API?"*

---

## 6. Frontend Concepts

### React Components, Context, Hooks & Routing
- **Concept**: Managing global auth state with React Context (`AuthContext`), side effects with `useEffect`, and client-side routes with `react-router-dom`.
- **Why it matters in Eventora**: Keeps navbar, protected routes, and user profile in sync across `/`, `/events`, `/my-bookings`, and `/admin`.
- **Eventora Example**: `AdminProtectedRoute` checks `isAuthenticated` and `user?.role === 'admin'` before rendering `/admin` or `/admin/users`.
- **Sample Learning Question**: *"How do I implement role-based protected routes in React Router using AuthContext?"*

---

## 7. Debugging and Git Learning

### Debugging, Environment Variables & Git Workflows
- **Concept**: Isolating errors via logs and tests, storing secrets in `.env` (excluded via `.gitignore`), and using clean conventional commits.
- **Why it matters in Eventora**: Keeps MongoDB Atlas credentials and JWT secrets out of GitHub while maintaining a clear, traceable commit history.
- **Eventora Example**: Using `TEST_MONGO_URI` for `eventora_test` so automated tests never touch the `eventora` development database.
- **Sample Learning Question**: *"How do I safely separate development and test databases using environment variables in Node.js?"*
