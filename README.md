# Lin Fine Dining — Restaurant Reservation System

A full-stack restaurant reservation system built for the SER330 final project at Quinnipiac University. Guests can browse availability and book tables online; restaurant hosts manage the floor through a dedicated dashboard.

---

## Table of Contents

- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Default Seed Accounts](#default-seed-accounts)
- [Running the Application](#running-the-application)
- [API Overview](#api-overview)
- [Database Schema](#database-schema)
- [Testing](#testing)
- [Test Structure](#test-structure)

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Vite, React Router v6, React Bootstrap |
| Backend | Node.js, Express, TypeScript |
| Database | SQLite (via `better-sqlite3`) |
| Authentication | JWT (`jsonwebtoken`), bcrypt |
| Validation | Zod |
| Testing | Jest 29, ts-jest, Supertest |

---

## Project Structure

```
/
├── client/                  # React + Vite frontend
│   ├── src/
│   │   ├── pages/           # One file per route/view
│   │   ├── components/      # Shared UI components (guest/, host/, layout/, common/)
│   │   ├── services/        # Axios API clients (one per domain)
│   │   ├── contexts/        # AuthContext — JWT storage and current user
│   │   └── models/          # Shared TypeScript types
│   └── vite.config.ts       # Dev proxy: /api → localhost:3001
│
├── server/                  # Express + TypeScript backend
│   ├── src/
│   │   ├── app.ts           # Express app (routes, middleware) — no listener
│   │   ├── index.ts         # Entry point: attaches listener + cron jobs
│   │   ├── config/
│   │   │   └── database.ts  # SQLite connection, schema creation, seed data
│   │   ├── routes/          # authRoutes, reservationRoutes, tableRoutes, guestRoutes
│   │   ├── services/        # Business logic: AuthService, ReservationService, etc.
│   │   ├── middleware/       # authenticate.ts (JWT), validate.ts (Zod)
│   │   ├── schemas/         # Zod schemas for every request body
│   │   ├── models/          # TypeScript interfaces and VALID_TRANSITIONS constant
│   │   └── utils/
│   │       └── reservationUtils.ts  # Pure functions: timesConflict, isPastCutoff, etc.
│   │
│   ├── src/__tests__/
│   │   ├── setup.ts                 # Jest global env setup
│   │   ├── helpers/seed.ts          # Deterministic in-memory DB seed
│   │   ├── unit/                    # Pure function unit tests
│   │   └── integration/             # Full HTTP integration tests via Supertest
│   │
│   ├── jest.config.ts
│   └── restaurant.db        # SQLite database file (auto-created on first run)
│
└── package.json             # Root workspace scripts (install:all, dev, etc.)
```

---

## Prerequisites

- **Node.js 20 LTS or later** — Node 22 is also supported
- **npm 9+** (bundled with Node)

> **Windows note:** `better-sqlite3` ships a pre-built native binary for Node 20 and 22 on Windows x64. You do not need Visual Studio or any C++ build tools to run or test this project.

---

## Getting Started

### 1. Clone the repository

```bash
git clone <repository-url>
cd <repository-folder>
```

### 2. Install all dependencies

From the project root, one command installs the root workspace, server, and client:

```bash
npm run install:all
```

This is equivalent to:

```bash
npm install
cd server && npm install
cd ../client && npm install
```

### 3. Create the server environment file

```bash
cd server
cp .env.example .env   # or create .env manually — see below
```

If no `.env` file is present, the server falls back to safe defaults for local development.

---

## Environment Variables

Create `server/.env` with the following keys:

```env
PORT=3001
JWT_SECRET=replace-this-with-a-long-random-string
NODE_ENV=development
```

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3001` | Port the Express server listens on |
| `JWT_SECRET` | *(required)* | Secret used to sign and verify JWT tokens — change before any real deployment |
| `NODE_ENV` | `development` | Set to `production` to disable verbose logging; tests override this automatically |

> **Never commit a real `JWT_SECRET` to version control.**

---

## Default Seed Accounts

When the server starts for the first time it creates `server/restaurant.db` and inserts seed data automatically. Two accounts are ready to use immediately:

| Role | Email | Password |
|------|-------|----------|
| Host | `host@restaurant.com` | `Host@123!` |
| Guest | `guest@restaurant.com` | `Guest@123!` |

The seed also creates 10 tables across three locations (Interior, Patio, Private Room) and sets default operating hours of **17:00 – 22:00** with 30-minute booking slots.

---

## Running the Application

### Run both servers concurrently (recommended)

From the project root:

```bash
npm run dev
```

This starts:
- **Backend** at `http://localhost:3001`
- **Frontend** at `http://localhost:5173`

The Vite dev server proxies all `/api/*` requests to the backend, so no CORS configuration is needed during development.

### Run servers individually

```bash
# Backend only
npm run dev:server

# Frontend only
npm run dev:client
```

### Production build

```bash
# Build the frontend
cd client && npm run build

# Compile the backend
cd server && npm run build

# Start the compiled server
cd server && npm start
```

---

## API Overview

All API routes are prefixed with `/api`. Authenticated routes require an `Authorization: Bearer <token>` header.

### Auth — `/api/auth`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/register` | None | Create a guest account; returns JWT |
| `POST` | `/login` | None | Log in; returns JWT. Locks account after 5 consecutive failures |
| `GET` | `/me` | Guest/Host | Get current user profile |
| `PUT` | `/me` | Guest/Host | Update name, phone, dietary preferences |

### Reservations — `/api/reservations`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/availability` | None | List available time slots for a date + party size |
| `POST` | `/` | Guest | Create a reservation; returns 8-character confirmation number |
| `GET` | `/my` | Guest | List the current guest's reservations |
| `GET` | `/confirmation/:number` | Guest | Look up a reservation by confirmation number |
| `PUT` | `/:id` | Guest | Update special requests (blocked within 2 hours of booking) |
| `DELETE` | `/:id` | Guest | Cancel a reservation (blocked within 2 hours of booking) |

### Host — `/api/host`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/reservations/daily` | Host | Daily dashboard with optional name/confirmation search |
| `POST` | `/reservations` | Host | Create a walk-in reservation with no linked guest account |
| `PUT` | `/reservations/:id` | Host | Modify any reservation (no 2-hour cutoff restriction) |
| `DELETE` | `/reservations/:id` | Host | Cancel any reservation |
| `PATCH` | `/reservations/:id/status` | Host | Advance reservation through the status state machine |
| `GET` | `/:guestId/notes` | Host | Retrieve notes for a guest profile |
| `POST` | `/:guestId/notes` | Host | Add a note to a guest profile |

### Tables — `/api/tables`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/` | None | List all active tables |
| `POST` | `/` | Host | Add a table |
| `PUT` | `/:id` | Host | Update a table |
| `DELETE` | `/:id` | Host | Remove a table (blocked if upcoming reservations exist) |
| `GET` | `/hours` | None | Get current operating hours |
| `PUT` | `/hours` | Host | Update operating hours |
| `GET` | `/blocked` | Host | List blocked slots |
| `POST` | `/blocked` | Host | Block a slot or full date |
| `DELETE` | `/blocked/:id` | Host | Remove a blocked slot |

### Reservation Status Machine

Reservations follow a strict one-way state machine enforced by the `VALID_TRANSITIONS` constant:

```
confirmed ──► seated ──► completed
confirmed ──► no_show
confirmed ──► cancelled
```

`completed`, `no_show`, and `cancelled` are terminal states — no further transitions are permitted. Every status change is recorded in the `status_log` table.

---

## Database Schema

The SQLite database (`server/restaurant.db`) is created automatically on first run with the following tables:

| Table | Purpose |
|-------|---------|
| `users` | Guest and host accounts; stores `failed_login_attempts` and `locked_until` for brute-force protection |
| `restaurant_tables` | Physical tables with label, capacity, and location |
| `reservations` | All bookings; supports both online (user-linked) and walk-in (host-created) entries |
| `status_log` | Immutable audit trail of every status change, including host overrides |
| `guest_notes` | Host-authored notes attached to guest profiles |
| `blocked_slots` | Date/table combinations that are unavailable for booking |
| `operating_hours` | Single-row config for open time, close time, and slot duration |

---

## Testing

All tests are in `server/` and run via Jest. The test suite uses an **in-memory SQLite database** — no file is created and no production data is touched.

### Run all tests

```bash
cd server
npm test
```

### Run unit tests only

```bash
npm run test:unit
```

### Run integration tests only

```bash
npm run test:integration
```

### Run with coverage report

```bash
npm run test:coverage
```

Coverage output is printed to the terminal and a full HTML report is written to `server/coverage/lcov-report/index.html`.

### Current results

```
Test Suites: 7 passed, 7 total
Tests:       152 passed, 152 total
```

---

## Test Structure

```
server/src/__tests__/
│
├── setup.ts                        # Sets TEST_DB_PATH=:memory:, JWT_SECRET, NODE_ENV=test
│
├── helpers/
│   └── seed.ts                     # seedTestData(db) — wipes and rebuilds known state before each test
│
├── unit/
│   ├── reservationUtils.test.ts    # timesConflict, isPastCutoff, generateConfirmationNumber — BVA
│   ├── validTransitions.test.ts    # VALID_TRANSITIONS state machine — all states and paths
│   └── zodSchemas.test.ts          # Zod schema BVA: special_requests, guest notes, password, name
│
└── integration/
    ├── auth.test.ts                # US-001 register, US-002 login/lockout BVA, US-003 profile
    ├── reservations.test.ts        # US-004 availability, US-005 booking + conflict + BVA, US-006–009
    ├── hostOperations.test.ts      # US-013–017, US-020 — dashboard, walk-ins, status machine, notes
    └── roleGuards.test.ts          # No-token 401, guest→host 403, host→guest 403, health check
```

### How test isolation works

Each Jest worker loads the module registry fresh. `setup.ts` sets `TEST_DB_PATH=':memory:'` before any module is imported, so `database.ts` opens a new in-memory SQLite instance per worker. `beforeEach(() => seedTestData(db))` resets all tables to a known state before every individual test, preventing order-dependent failures.

The Express app is imported directly through Supertest (`import app from '../../app'`) — no server is bound to a port and no cron jobs run during tests.
