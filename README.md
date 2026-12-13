# 🎟️ TicketHive: Event Ticket Booking System

[![CI](https://github.com/10aditiii/event-ticket-booking/actions/workflows/ci.yml/badge.svg)](https://github.com/10aditiii/event-ticket-booking/actions/workflows/ci.yml)

A full-stack event ticket booking app built with **Test-Driven Development** for the Incubyte TDD kata.

- Users register, log in, browse and search upcoming events, book tickets and cancel their bookings.
- Admins also create, edit and delete events and add seats.

Each feature was built in a **Red → Green → Refactor** cycle, with a separate commit for each step. The git history shows this: `test:` (failing test) → `feat:` (make it pass) → `refactor:` (clean up).

| Layer | Technology |
|---|---|
| Backend | Node.js 22, TypeScript (strict), Express 5, SQLite (better-sqlite3), Zod, bcryptjs, JSON Web Tokens |
| Backend tests | Jest, ts-jest, Supertest, against a real in-memory SQLite database |
| Frontend | React 19, TypeScript, React Router 7, Tailwind CSS 4, Vite 7 |
| Frontend tests | Vitest, React Testing Library, user-event, jsdom |

---

## Features

**Everyone (logged-in users)**
- Register and log in. Passwords are hashed with bcrypt, and logins use a 24-hour JWT that is restored when the page reloads.
- Browse upcoming events: category, venue, date, price in ₹, and seats left. Sold-out events cannot be booked.
- Search and filter by name, venue, category, date range and price range.
- Book tickets in a dialog that shows the running total.
- My Bookings: see every booking with its status, and cancel confirmed bookings whose event has not started yet. Cancelling gives the seats back.

**Admins**
- Create events (unique code, name, venue, category, start time, price, seats).
- Edit event details, add seats, and delete events (their bookings are deleted with them).

**Business rules enforced by the backend**
- Seats can never be oversold. The booking runs in a transaction, and seats are taken with one conditional `UPDATE … WHERE seats_available >= ?`.
- You cannot book or cancel tickets for an event that has started, or create an event in the past.
- Users can only cancel their own bookings. Admin routes return 403 for regular users.
- Money is stored as integer cents (no floating-point errors). Times are stored as UTC ISO strings.
- Every error has a consistent JSON shape, `{ "error": "...", "details": [...] }`, with the correct status code (400/401/403/404/409).

---

## Project structure

```text
backend/
  src/
    app.ts            # composition root: builds the Express app and wires dependencies
    server.ts         # starts the HTTP server
    auth/ users/      # registration, login, JWTs, admin seeding
    events/           # event CRUD, search, add seats, demo data
    bookings/         # booking and cancelling
    db/ middleware/ errors/ validation/ shared/
  tests/              # Jest + Supertest API tests (one folder per feature)
frontend/
  src/
    api/              # fetch client, endpoint functions, API types
    auth/             # AuthContext (login state), ProtectedRoute
    pages/            # Login, Register, Events, My Bookings, Admin
    events/ bookings/ admin/ components/ shared/
docs/
  screenshots/        # screenshots of the running app
  test-report.md      # full test and coverage output
prompts/              # raw AI chat history (see "My AI Usage")
```

The backend uses layers: **routes** (HTTP) → **services** (business rules) → **repositories** (SQL). Dependencies (database, JWT secret, clock) are passed in through `createApp({ db, jwtSecret, now })`. This lets tests use an in-memory database and a fixed clock.

---

## Getting started

### Prerequisites
- Node.js 22 or newer (the backend uses the built-in `process.loadEnvFile`), and npm.

### Quick start (from the repository root)

```bash
npm run setup               # installs root, backend and frontend dependencies
```

Create `backend/.env` as described in step 1 below, then:

```bash
npm run seed:admin          # create the admin account
npm run seed:demo           # optional: 8 sample events
npm run dev                 # starts the API (port 3000) and the web app (port 5173) together
npm test                    # runs the backend and frontend test suites
```

Steps 1 and 2 below do the same thing one app at a time.

### 1. Backend (API on http://localhost:3000)

```bash
cd backend
npm install
cp .env.example .env        # on Windows PowerShell: Copy-Item .env.example .env
```

Edit `backend/.env`:
- Set `JWT_SECRET` to a long random string. You can generate one with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.
- Set your own `ADMIN_PASSWORD`.

**Never commit `.env`.** It is in `.gitignore`.

```bash
npm run seed:admin          # creates the admin account from ADMIN_EMAIL / ADMIN_PASSWORD
npm run seed:demo           # optional: adds 8 sample events (only if there are no events yet)
npm run dev                 # starts the API with auto-reload
```

For production, run `npm run build` and then `npm start`.

### 2. Frontend (http://localhost:5173)

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. Vite forwards every `/api` request to the backend on port 3000, so both must be running.
- Register a new user, or log in as the admin with the credentials from your `.env`.
- The **Admin** link appears only for admins.

### Running the tests

GitHub Actions (`.github/workflows/ci.yml`) runs all of these on every push and pull request.

```bash
cd backend;  npm test                 # 150 API tests
cd backend;  npm test -- --coverage   # with coverage (threshold enforced)
cd frontend; npm test                 # 53 UI tests
cd frontend; npm run test:coverage
cd frontend; npm run build            # type-check and production build
```

---

## API overview

All routes are under `/api`. Every route except register and login needs `Authorization: Bearer <token>`.

| Method | Route | Who | Purpose |
|---|---|---|---|
| POST | `/auth/register` | anyone | Create an account (`name`, `email`, `password` ≥ 8 chars) |
| POST | `/auth/login` | anyone | Get a JWT: `{ token, user }` |
| GET | `/auth/me` | user | The logged-in user |
| GET | `/events` | user | Upcoming events, soonest first |
| GET | `/events/search?name&venue&category&from&to&minPrice&maxPrice` | user | Search upcoming events |
| POST | `/events` | admin | Create an event |
| PUT | `/events/:id` | admin | Update details (not seats) |
| POST | `/events/:id/add-seats` | admin | Add seats: `{ seats }` |
| DELETE | `/events/:id` | admin | Delete an event and its bookings |
| POST | `/events/:id/book` | user | Book tickets: `{ tickets }` |
| GET | `/bookings/me` | user | My bookings, with event details |
| POST | `/bookings/:id/cancel` | owner | Cancel a booking and give the seats back |

---

## Screenshots

| | |
|---|---|
| **Login**<br>![Login](docs/screenshots/01-login.png) | **Register**<br>![Register](docs/screenshots/02-register.png) |
| **Upcoming events**<br>![Events](docs/screenshots/03-events.png) | **Booking dialog with running total**<br>![Booking dialog](docs/screenshots/04-booking-dialog.png) |
| **Booking confirmed**<br>![Booking confirmed](docs/screenshots/05-booking-confirmed.png) | **Search: sports events**<br>![Search](docs/screenshots/06-search.png) |
| **My Bookings (one cancelled)**<br>![My bookings](docs/screenshots/07-my-bookings.png) | **Admin: manage events**<br>![Admin](docs/screenshots/08-admin.png) |
| **Admin: edit an event**<br>![Admin edit](docs/screenshots/09-admin-edit.png) | **Mobile layout**<br>![Mobile](docs/screenshots/10-mobile-events.png) |
| **Admin: add seats dialog**<br>![Add seats](docs/screenshots/11-admin-add-seats.png) | **Admin: delete confirmation**<br>![Delete](docs/screenshots/12-admin-delete.png) |

---

## Test report

**Backend:** 150 / 150 tests pass, with about 99.5% statement and 95% branch coverage. This includes race tests that fire simultaneous bookings at the last seats, also across two app instances sharing one database file.

**Frontend:** 53 / 53 tests pass, with about 97% statement and 96% branch coverage.

The full verbose output and coverage tables are in [docs/test-report.md](docs/test-report.md).

How the tests are written:
- **Backend tests** call the real Express app over HTTP with Supertest, against a fresh in-memory SQLite database for each test. They test behaviour (status codes, response bodies, database state), not internals. Time-dependent rules use an injected fixed clock.
- **Frontend tests** render the real routes and auth state, and use the app through accessible roles and labels, the way a user would. Only the API module is mocked.

---

## My AI Usage

### Tool used
- **Claude (Anthropic)**, through Claude Code, as an AI pair programmer for the whole project.

### How I used it
- **Planning:** I shared the kata PDF and asked Claude for a phased plan: setup, database, auth, events, search, booking, cancellation, hardening, frontend, docs. I also asked for the Red-Green-Refactor cycles inside each phase.
- **Pair programming on the early phases (1–4):** we worked in pair mode.
  - Claude explained each step: the test to write, why it fails, the minimal code to pass, and what to refactor.
  - I ran every command myself, pasted the output back, and we decided the next step together.
  - This is how I learned the setup: TypeScript, Jest, Supertest, the layered architecture, JWT auth and bcrypt.
- **Generating later phases (5 onwards):** to move faster, I asked Claude to write the remaining cycles in its own sandbox. It delivered each phase as a `git format-patch` file, with a separate Red, Green and Refactor commit per cycle.
  - It checked that each patch applied cleanly and that all tests passed before sending it.
  - It also wrote an explanation document for every phase: what each cycle does and why, the design decisions, and interview notes.
  - I applied the patches with `git am`, re-ran the tests locally, and read the explanations to understand the code.
- **Debugging:** when something failed, such as files nested in the wrong folder, a type error or a failing test, I pasted the error and Claude explained the cause and the fix.
- **Docs:** Claude took the screenshots with Playwright, generated the test report, and drafted this README, which I reviewed.

### Commit attribution
- Every commit where AI helped has the trailer `Co-authored-by: Claude <noreply@anthropic.com>`, as the kata asks.
- The commit bodies say how the AI was used: "Written with Claude as an AI pair programmer." or "Done with Claude as an AI pair programmer."

### Reflection
- **Speed:** AI made me much faster at boilerplate (project setup, config, validation schemas, repetitive tests, Tailwind styling). That left more time for the interesting parts, like making seat booking safe under concurrency.
- **Keeping the AI to TDD:** strict TDD kept the AI honest. Every behaviour had a failing test first, so I could check that generated code did what was asked and no more.
- **Understanding the code:** the biggest risk was accepting code I did not understand. To avoid that, I:
  - read every explanation document,
  - re-ran the tests myself,
  - asked "why" questions about decisions such as integer cents, the conditional `UPDATE` for seats, injecting a clock, and mocking only the API layer in UI tests.
- **Prompts:** the raw, unedited chat history is in [`prompts/`](prompts/) for transparency.

