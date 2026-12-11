# Eventora — Event Discovery & Ticket Booking System

> **Discover. Experience. Remember.**

Eventora is a full-stack event discovery and ticket booking platform built with React, Vite, Tailwind CSS, Node.js, Express, and MongoDB Atlas.

---

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS v4, React Router, Axios, Lucide React
- **Backend:** Node.js, Express.js, MongoDB Atlas, Mongoose, JWT, bcryptjs
- **Testing:** Jest, Supertest, Vitest, React Testing Library

---

## Project Structure

```text
Event-Ticket-Booking-System/
├── frontend/          # React + Vite + Tailwind CSS application
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── layouts/
│   │   ├── services/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── utils/
│   │   └── tests/
├── backend/           # Express.js + Mongoose REST API
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── middleware/
│   │   ├── services/
│   │   └── utils/
│   └── tests/
│       ├── unit/
│       └── integration/
├── prompts/           # AI prompt logs
└── screenshots/       # Application screenshots
```

---

## Getting Started

### Prerequisites

- Node.js v18+
- npm v9+
- MongoDB Atlas connection string

### Environment Variables

Copy the example files and configure your local values:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

### Run Backend

```bash
cd backend
npm run dev
```

### Run Frontend

```bash
cd frontend
npm run dev
```

### Run Tests

```bash
# Backend tests
cd backend && npm test

# Frontend tests
cd frontend && npm test
```
