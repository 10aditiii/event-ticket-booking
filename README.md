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

### Tools used
I used two Claude sessions. Both are linked in [`prompts/`](prompts/README.md).
1. **Claude Code** (a cloud session at claude.ai/code). This was the main session: planning, and generating most of the code.
2. **Claude** (claude.ai chat). This was my hands-on helper on my Windows laptop, and a second reviewer.

### How I used them
- **Planning:** I gave Claude Code the kata PDF and asked for a phased plan with Red-Green-Refactor cycles inside each phase.
- **Phases 1–4 (setup, health check, database, authentication) in pair mode:** I ran every command myself and pasted the output back.
  - The Claude chat turned the steps into PowerShell commands.
  - It helped me fix my own mistakes, such as files created in nested `backend/backend/` folders, files that were never saved, and a Red commit that was missing its test.
  - It built cycle 4.2 as a patch for me.
  - Claude Code built cycles 4.3–4.6 the same way.
- **Phases 5–12 (events, search, booking, cancellation, hardening, the React frontend, screenshots, test report, README):**
  - Claude Code wrote these in its own sandbox, using the hand-off prompt from the Claude chat.
  - It delivered each phase as a `git format-patch` file with separate Red, Green and Refactor commits, checked that each patch applied cleanly and passed, and wrote an explanation file for each phase.
  - I applied the patches with `git am`, ran the tests on my machine, and pushed.
- **Review and enhancements:** after the project was finished, both sessions reviewed the repo against the PDF.
  - Claude Code then built the enhancements I picked:
    - Book disabled once an event has started,
    - GitHub Actions CI,
    - race tests for overselling and WAL mode for SQLite,
    - styled admin dialogs,
    - automatic logout when the session expires,
    - one-command root scripts.
  - When two concurrency tests timed out on my laptop, the Claude chat diagnosed it (slow bcrypt setup) and sent the fix.

### Commit attribution
- Every commit where AI helped has the trailer `Co-authored-by: Claude <noreply@anthropic.com>`.
- Commit bodies end with "Written with Claude as an AI pair programmer." or "Done with Claude as an AI pair programmer."
- Commits where Claude wrote the code were made in its sandbox under my name and applied by me with `git am`. Claude has no write access to my GitHub account.

### Reflection
### Reflection
- **Speed:** Running every step by hand took minutes per change, and I lost more time to mistakes: forgetting to save a file, or pasting code into the wrong file when several were open, then having to recheck and backtrack. When I let the AI run and verify the code itself, each step took seconds, and every piece was checked to work before I applied it.
- **Understanding the code:** I handed over the later work to meet the deadline and manage my workload, but I asked for an explanation of every step, which is why I asked for the full pipeline first, so I always knew what was happening and why. After submitting, I will go through each step again with more detailed explanations, and run parts of it by hand where needed, so I understand the project in depth for the interview.
- **TDD as a check on AI code:** Seeing each test fail (Red) before the code made it pass (Green) showed me the code did exactly what the test asked. When the test counts didn't match what was expected, I knew something was wrong, for example a file I hadn't saved.
- **Next time:** I would design my own pipeline first and then ask Claude for help with it. That way the approach is more my own, I understand it better from the start, and I can improve how I work overall.
