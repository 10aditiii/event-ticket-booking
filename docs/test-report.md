# Test report

Generated on 2026-12-13 by running the commands below on the final code.

| Suite | Command | Result | Coverage (statements / branches) |
|---|---|---|---|
| Backend (Jest + Supertest, real SQLite) | `cd backend; npm test -- --coverage` | **150 / 150 passed** in 21 suites | 99.54% / 95.06% |
| Frontend (Vitest + React Testing Library) | `cd frontend; npm run test:coverage` | **53 / 53 passed** in 10 files | 97.06% / 95.89% |

The backend enforces a coverage threshold in `jest.config.js` (95% statements, 90% branches), so `npm test -- --coverage` fails if coverage drops. GitHub Actions runs both suites on every push.

## Backend (verbose output)

```text
PASS tests/bookings/concurrent-booking.test.ts (5.466 s)
  Concurrent bookings never oversell an event
    ✓ lets exactly 5 of 10 simultaneous one-ticket bookings through for 5 seats (1429 ms)
    ✓ accepts only one of three simultaneous 3-ticket bookings for 5 seats (404 ms)
    ✓ holds across two app instances sharing one database file (like two server processes) (1080 ms)
    ✓ rejects a booking whose seats were taken between the check and the update, writing nothing (134 ms)

PASS tests/events/search-events.test.ts (5.884 s)
  GET /api/events/search: text and category filters
    ✓ returns every upcoming event, soonest first, when no filters are given (211 ms)
    ✓ matches part of the name, ignoring letter case, and never returns past events (152 ms)
    ✓ matches part of the venue (150 ms)
    ✓ filters by exact category (146 ms)
    ✓ combines filters (all must match) (156 ms)
    ✓ treats % and _ in the search text as normal characters, not wildcards (148 ms)
    ✓ ignores empty filters, as sent by a blank form field (151 ms)
    ✓ returns 400 for an unknown category (151 ms)
    ✓ returns 401 without a token (144 ms)
  GET /api/events/search: date range
    ✓ returns events starting on or after `from` (a date means the start of that day, UTC) (146 ms)
    ✓ returns events starting on or before `to` (a date includes that whole day, UTC) (146 ms)
    ✓ combines from and to into a range (145 ms)
    ✓ accepts full date-times for precise ranges (144 ms)
    ✓ returns 400 when a date cannot be understood (144 ms)
    ✓ returns 400 when `from` is after `to` (147 ms)
  GET /api/events/search: price range
    ✓ returns events costing at least minPrice (147 ms)
    ✓ returns events costing at most maxPrice (143 ms)
    ✓ combines minPrice and maxPrice into a range (143 ms)
    ✓ compares decimal prices exactly (no floating-point surprises) (143 ms)
    ✓ works together with the other filters (144 ms)
    ✓ returns 400 when minPrice is not a number (144 ms)
    ✓ returns 400 when maxPrice is negative (143 ms)
    ✓ returns 400 when minPrice is greater than maxPrice (143 ms)

PASS tests/bookings/book-tickets.test.ts (7.42 s)
  POST /api/events/:id/book: successful booking
    ✓ returns 201 with the confirmed booking (336 ms)
    ✓ reduces the seats available by the number of tickets (284 ms)
    ✓ stores the booking with user, event, tickets, total in cents, time and status (282 ms)
    ✓ keeps the price paid even if the event price changes later (276 ms)
    ✓ lets the same user book the same event more than once (273 ms)
  POST /api/events/:id/book: ticket count rules
    ✓ returns 400 and changes nothing when tickets is missing (273 ms)
    ✓ returns 400 and changes nothing when tickets is zero (272 ms)
    ✓ returns 400 and changes nothing when tickets is negative (274 ms)
    ✓ returns 400 and changes nothing when tickets is not a whole number (277 ms)
    ✓ returns 400 and changes nothing when tickets is text (272 ms)
    ✓ returns 409 and changes nothing when asking for more tickets than seats available (272 ms)
    ✓ allows booking exactly the seats that are left (275 ms)
    ✓ says the event is sold out when no seats are left (271 ms)
  POST /api/events/:id/book: event rules
    ✓ returns 409 for an event that has already started, and saves nothing (269 ms)
    ✓ treats an event starting at this exact moment as started (269 ms)
    ✓ returns 404 when the event does not exist (271 ms)
    ✓ returns 400 when the event id is not a positive whole number (269 ms)
    ✓ returns 401 without a token (269 ms)

PASS tests/events/create-event-validation.test.ts
  POST /api/events: input rules
    ✓ cleans the input: trims text, upper-cases the code and stores the date in UTC (145 ms)
    ✓ returns 400 and saves nothing when the code is missing (136 ms)
    ✓ returns 400 and saves nothing when the code contains spaces (135 ms)
    ✓ returns 400 and saves nothing when the name is blank (140 ms)
    ✓ returns 400 and saves nothing when the venue is blank (134 ms)
    ✓ returns 400 and saves nothing when the category is unknown (135 ms)
    ✓ returns 400 and saves nothing when the start date is not a date (134 ms)
    ✓ returns 400 and saves nothing when the price is negative (135 ms)
    ✓ returns 400 and saves nothing when the price has more than 2 decimal places (135 ms)
    ✓ returns 400 and saves nothing when the seats are not a whole number (135 ms)
    ✓ returns 400 and saves nothing when the seats are negative (135 ms)
    ✓ returns 400 when the event would start in the past (139 ms)
  POST /api/events: unique event code
    ✓ returns 409 when another event already uses the code (138 ms)
    ✓ treats codes that differ only in letter case as the same code (143 ms)

PASS tests/bookings/cancel-booking.test.ts
  POST /api/bookings/:id/cancel
    ✓ cancels the booking and records when it was cancelled (291 ms)
    ✓ returns the tickets to the seats available (276 ms)
    ✓ refuses to cancel the same booking twice, and does not return the seats twice (275 ms)
    ✓ returns 403 when someone tries to cancel another user's booking (405 ms)
    ✓ applies to admins too: only the person who booked can cancel (275 ms)
    ✓ returns 409 once the event has started (271 ms)
    ✓ returns 404 for an unknown booking and 400 for an invalid id (278 ms)
    ✓ returns 401 without a token (271 ms)

PASS tests/auth/me.test.ts
  GET /api/auth/me (protected by the authenticate middleware)
    ✓ returns the logged-in user when given a valid Bearer token (152 ms)
    ✓ returns 401 when there is no Authorization header (2 ms)
    ✓ returns 401 when the Authorization header does not use the Bearer scheme (137 ms)
    ✓ returns 401 when the token is not a JWT at all (137 ms)
    ✓ returns 401 when the token was signed with a different secret (136 ms)
    ✓ returns 401 when the token has expired (137 ms)
    ✓ returns 401 when the token is valid but the user no longer exists (137 ms)

PASS tests/events/update-event.test.ts
  PUT /api/events/:id
    ✓ updates only the fields that are sent and returns the updated event (165 ms)
    ✓ saves the change so it shows up in the event list (141 ms)
    ✓ ignores seatsAvailable: seats only change through add-seats and bookings (139 ms)
    ✓ allows an event to keep its own code (135 ms)
    ✓ returns 409 when changing the code to another event's code (148 ms)
    ✓ returns 400 when moving the event into the past (136 ms)
    ✓ returns 400 when the body has no fields to update (137 ms)
    ✓ returns 400 when a field is invalid (136 ms)
    ✓ returns 404 when the event does not exist (143 ms)
    ✓ returns 400 when the id is not a positive whole number (134 ms)
    ✓ returns 403 for a user who is not an admin (271 ms)

PASS tests/events/add-seats.test.ts
  POST /api/events/:id/add-seats
    ✓ adds seats for an admin and returns the updated event (148 ms)
    ✓ adds on top of what is left, so it also re-opens a sold-out event (146 ms)
    ✓ returns 400 when seats is missing (143 ms)
    ✓ returns 400 when seats is zero (136 ms)
    ✓ returns 400 when seats is negative (136 ms)
    ✓ returns 400 when seats is not a whole number (138 ms)
    ✓ returns 400 when seats is text (134 ms)
    ✓ returns 409 for an event that has already started (138 ms)
    ✓ returns 404 for an unknown event (138 ms)
    ✓ returns 403 for a user who is not an admin (270 ms)

PASS tests/events/delete-event.test.ts
  DELETE /api/events/:id
    ✓ lets an admin delete an event: 204 with no body, and it disappears from the list (149 ms)
    ✓ also removes the event's bookings (139 ms)
    ✓ returns 404 when the event does not exist (138 ms)
    ✓ returns 400 when the id is not a positive whole number (139 ms)
    ✓ returns 403 for a user who is not an admin, and keeps the event (278 ms)

PASS tests/events/list-events.test.ts
  GET /api/events
    ✓ returns only upcoming events, soonest first, to any logged-in user (288 ms)
    ✓ returns events in the API shape (price in currency units, not cents) (138 ms)
    ✓ still lists sold-out events (the frontend disables booking for them) (144 ms)
    ✓ returns an empty list when there are no upcoming events (135 ms)
    ✓ returns 401 without a token (2 ms)

PASS tests/auth/admin-seeder.test.ts
  seedAdmin
    ✓ creates an admin with a hashed password when the email is new (137 ms)
    ✓ promotes an existing normal user to admin and keeps their password (135 ms)
    ✓ does nothing when the user is already an admin (safe to run twice) (67 ms)
    ✓ trims and lowercases the email, like registration does (65 ms)
    ✓ rejects invalid details with a ValidationError and creates nothing (1 ms)
  a seeded admin
    ✓ can log in through the API and is reported as an admin (204 ms)

PASS tests/auth/login.test.ts
  POST /api/auth/login
    ✓ returns 200 with a token and the user (without password data) (143 ms)
    ✓ issues a JWT signed with the app secret, identifying the user and expiring in 24 hours (144 ms)
    ✓ accepts the email in any letter case and with surrounding spaces (135 ms)
    ✓ returns 401 when the password is wrong (134 ms)
    ✓ returns the SAME 401 when the email is not registered (3 ms)
    ✓ returns 400 when the email is missing (3 ms)
    ✓ returns 400 when the password is missing (3 ms)

PASS tests/bookings/my-bookings.test.ts
  GET /api/bookings/me
    ✓ returns only the logged-in user's bookings, newest first, with event details (425 ms)
    ✓ returns an empty list when the user has no bookings (135 ms)
    ✓ returns 401 without a token (2 ms)

PASS tests/events/create-event.test.ts
  POST /api/events
    ✓ lets an admin create an event and returns it with an id (146 ms)
    ✓ stores the price as a whole number of cents (135 ms)
    ✓ returns 401 when no token is sent (3 ms)
    ✓ returns 403 for a logged-in user who is not an admin, and saves nothing (137 ms)

PASS tests/errors.test.ts
  error responses
    ✓ returns 400 with a clear message when the request body is not valid JSON (9 ms)
    ✓ returns a JSON 404 for an unknown API route (2 ms)
    ✓ returns a generic 500 for unexpected errors without leaking details (2 ms)

PASS tests/health.test.ts
  GET /api/health
    ✓ responds with 200 and { status: "ok" } (5 ms)

PASS tests/events/demo-seeder.test.ts
  seedDemoEvents
    ✓ creates a varied set of upcoming sample events when the database has none (3 ms)
    ✓ does nothing if any events already exist (safe to run again) (1 ms)

PASS tests/middleware/require-admin.test.ts
  requireAdmin middleware
    ✓ lets an admin through to the route (3 ms)
    ✓ returns 403 for a logged-in user who is not an admin (2 ms)
    ✓ returns 401 if no user is attached (authenticate did not run first) (2 ms)

PASS tests/db/connection-settings.test.ts
  Database connection settings for a file database
    ✓ uses write-ahead logging so readers never block the writer (6 ms)
    ✓ waits for a busy database instead of failing straight away (4 ms)

PASS tests/db/database.test.ts
  createDatabase
    ✓ creates the users, events and bookings tables (1 ms)
    ✓ rejects two events with the same event code (3 ms)
    ✓ rejects a booking that points to a user or event that does not exist

PASS tests/auth/register.test.ts
  POST /api/auth/register
    ✓ creates a user and returns it without any password data (92 ms)
    ✓ stores a bcrypt hash of the password, never the plain text (137 ms)
    ✓ trims the name and email and stores the email in lowercase (73 ms)
    validation
      ✓ returns 400 and saves nothing when the name is missing (4 ms)
      ✓ returns 400 and saves nothing when the name is blank (3 ms)
      ✓ returns 400 and saves nothing when the email is missing (3 ms)
      ✓ returns 400 and saves nothing when the email is not a valid address (4 ms)
      ✓ returns 400 and saves nothing when the password is missing (3 ms)
      ✓ returns 400 and saves nothing when the password is shorter than 8 characters (3 ms)
    duplicate email
      ✓ returns 409 when the email is already registered (75 ms)
      ✓ treats emails that differ only in letter case as duplicates (73 ms)

------------------------|---------|----------|---------|---------|-------------------
File                    | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s
------------------------|---------|----------|---------|---------|-------------------
All files               |   99.54 |    95.06 |     100 |   99.52 |
 src                    |     100 |      100 |     100 |     100 |
  app.ts                |     100 |      100 |     100 |     100 |
 src/auth               |   98.66 |    83.33 |     100 |   98.66 |
  admin-seeder.ts       |     100 |      100 |     100 |     100 |
  auth.routes.ts        |     100 |      100 |     100 |     100 |
  auth.schemas.ts       |     100 |      100 |     100 |     100 |
  auth.service.ts       |     100 |      100 |     100 |     100 |
  password.ts           |     100 |      100 |     100 |     100 |
  token.service.ts      |    92.3 |    33.33 |     100 |    92.3 | 29
 src/bookings           |     100 |    91.66 |     100 |     100 |
  booking.repository.ts |     100 |      100 |     100 |     100 |
  booking.routes.ts     |     100 |      100 |     100 |     100 |
  booking.schemas.ts    |     100 |      100 |     100 |     100 |
  booking.service.ts    |     100 |       90 |     100 |     100 | 90
  booking.types.ts      |     100 |      100 |     100 |     100 |
 src/db                 |     100 |      100 |     100 |     100 |
  database.ts           |     100 |      100 |     100 |     100 |
  schema.ts             |     100 |      100 |     100 |     100 |
 src/errors             |     100 |      100 |     100 |     100 |
  app-error.ts          |     100 |      100 |     100 |     100 |
 src/events             |     100 |      100 |     100 |     100 |
  demo-seeder.ts        |     100 |      100 |     100 |     100 |
  event.repository.ts   |     100 |      100 |     100 |     100 |
  event.routes.ts       |     100 |      100 |     100 |     100 |
  event.schemas.ts      |     100 |      100 |     100 |     100 |
  event.service.ts      |     100 |      100 |     100 |     100 |
  event.types.ts        |     100 |      100 |     100 |     100 |
 src/middleware         |   97.22 |    91.66 |     100 |   96.96 |
  authenticate.ts       |   91.66 |    83.33 |     100 |   91.66 | 30
  error-handler.ts      |     100 |      100 |     100 |     100 |
  not-found.ts          |     100 |      100 |     100 |     100 |
  require-admin.ts      |     100 |      100 |     100 |     100 |
 src/shared             |     100 |      100 |     100 |     100 |
  money.ts              |     100 |      100 |     100 |     100 |
 src/users              |     100 |      100 |     100 |     100 |
  user.repository.ts    |     100 |      100 |     100 |     100 |
  user.types.ts         |     100 |      100 |     100 |     100 |
 src/validation         |     100 |      100 |     100 |     100 |
  fields.ts             |     100 |      100 |     100 |     100 |
  validate.ts           |     100 |      100 |     100 |     100 |
------------------------|---------|----------|---------|---------|-------------------
Test Suites: 21 passed, 21 total
Tests:       150 passed, 150 total
Snapshots:   0 total
Time:        11.454 s
Ran all test suites.
```

## Frontend (verbose output)

```text

 RUN  v3.2.7 ./frontend
      Coverage enabled with v8

 ✓ src/pages/EventsPage.test.tsx > Events page > shows each upcoming event with its venue, price and seats left 113ms
 ✓ src/pages/EventsPage.test.tsx > Events page > marks sold-out events and does not let them be booked 26ms
 ✓ src/pages/EventsPage.test.tsx > Events page > does not let events that have already started be booked 41ms
 ✓ src/pages/EventsPage.test.tsx > Events page > says so when there are no upcoming events 17ms
 ✓ src/admin/CreateEvent.test.tsx > Admin: create event > lists the upcoming events in a table 129ms
 ✓ src/admin/ManageEvents.test.tsx > Admin: edit, delete and add seats > opens the event in an edit form, without the seats field 154ms
 ✓ src/pages/EventsPage.test.tsx > Events page > shows an error if the events cannot be loaded 16ms
 ✓ src/admin/ManageEvents.test.tsx > Admin: edit, delete and add seats > saves the changes and goes back to the new-event form 181ms
 ✓ src/admin/ManageEvents.test.tsx > Admin: edit, delete and add seats > can stop editing without saving 85ms
 ✓ src/admin/ManageEvents.test.tsx > Admin: edit, delete and add seats > asks for confirmation in a dialog before deleting 71ms
 ✓ src/pages/EventsPage.test.tsx > Events page > searches with the filled-in filters, sending dates as whole local days 286ms
 ✓ src/pages/EventsPage.test.tsx > Events page > leaves out filters that were not filled in 96ms
 ✓ src/admin/CreateEvent.test.tsx > Admin: create event > creates an event from the form, sending the local start time as UTC 404ms
 ✓ src/admin/ManageEvents.test.tsx > Admin: edit, delete and add seats > does not delete when the admin keeps the event 124ms
 ✓ src/pages/EventsPage.test.tsx > Events page > shows search errors such as an invalid range 104ms
 ✓ src/admin/ManageEvents.test.tsx > Admin: edit, delete and add seats > adds seats through a dialog 110ms
 ✓ src/pages/EventsPage.test.tsx > Events page > clears the filters and shows all upcoming events again 98ms
 ✓ src/admin/CreateEvent.test.tsx > Admin: create event > shows what the server rejected, e.g. a duplicate code 336ms
 ✓ src/admin/ManageEvents.test.tsx > Admin: edit, delete and add seats > keeps the add-seats dialog open and shows why it was rejected 104ms
 ✓ src/admin/ManageEvents.test.tsx > Admin: edit, delete and add seats > closes a dialog with the Escape key 66ms
 ✓ src/events/BookingDialog.test.tsx > Booking dialog > opens for the chosen event and shows the total as the ticket count changes 163ms
 ✓ src/pages/RegisterPage.test.tsx > Register page > creates the account, logs the new user in and shows the events page 341ms
 ✓ src/pages/LoginPage.test.tsx > Login page > logs the user in, remembers the token and goes to the events page 274ms
 ✓ src/events/BookingDialog.test.tsx > Booking dialog > books the tickets, confirms it and reloads the events 113ms
 ✓ src/events/BookingDialog.test.tsx > Booking dialog > keeps the dialog open and shows why the booking failed 56ms
 ✓ src/events/BookingDialog.test.tsx > Booking dialog > can be cancelled without booking 60ms
 ✓ src/pages/LoginPage.test.tsx > Login page > shows the server's error message when login fails 191ms
 ✓ src/pages/LoginPage.test.tsx > Login page > links to the registration page 8ms
 ✓ src/pages/RegisterPage.test.tsx > Register page > shows the server error, e.g. when the email is already registered 192ms
 ✓ src/pages/RegisterPage.test.tsx > Register page > lists each invalid field returned by the server 212ms
 ✓ src/pages/RegisterPage.test.tsx > Register page > links back to the login page 11ms
 ✓ src/auth/session.test.tsx > Session handling > sends visitors who are not logged in to the login page 77ms
 ✓ src/auth/session.test.tsx > Session handling > restores the session from a stored token and shows who is logged in 38ms
 ✓ src/auth/session.test.tsx > Session handling > forgets an expired or invalid token and asks the user to log in again 15ms
 ✓ src/auth/session.test.tsx > Session handling > logs out: forgets the token and returns to the login page 54ms
 ✓ src/auth/session.test.tsx > Session handling > shows the Admin link only to admins 22ms
 ✓ src/auth/session.test.tsx > Session handling > hides the Admin link from regular users and keeps them out of the admin page 24ms
 ✓ src/auth/session.test.tsx > Session handling > lets admins open the admin page 19ms
 ✓ src/pages/MyBookingsPage.test.tsx > My Bookings page > lists the user's bookings with tickets, total and status 102ms
 ✓ src/pages/MyBookingsPage.test.tsx > My Bookings page > offers Cancel only for confirmed bookings whose event has not started 37ms
 ✓ src/pages/MyBookingsPage.test.tsx > My Bookings page > cancels a booking and shows the updated list 52ms
 ✓ src/pages/MyBookingsPage.test.tsx > My Bookings page > shows why a cancellation failed 39ms
 ✓ src/pages/MyBookingsPage.test.tsx > My Bookings page > points users without bookings to the events page 16ms
 ✓ src/auth/session-expiry.test.tsx > When the session expires while the app is open > logs the user out and asks them to log in again 140ms
 ✓ src/api/client.test.ts > apiRequest > calls /api + path and returns the parsed JSON 6ms
 ✓ src/api/client.test.ts > apiRequest > sends a JSON body and the Bearer token when given 1ms
 ✓ src/api/client.test.ts > apiRequest > returns undefined for 204 No Content 1ms
 ✓ src/api/client.test.ts > apiRequest > throws an ApiError carrying the server's message, status and field details 1ms
 ✓ src/api/client.test.ts > apiRequest > uses a generic message when the error response is not JSON 1ms
 ✓ src/api/client.test.ts > apiRequest > throws a friendly ApiError when the server cannot be reached 0ms
 ✓ src/api/client.test.ts > onUnauthorized > tells listeners when a logged-in request is rejected with 401 (e.g. the token expired) 1ms
 ✓ src/api/client.test.ts > onUnauthorized > stays quiet for a 401 without a token, such as a wrong password on login 1ms
 ✓ src/api/client.test.ts > onUnauthorized > stops calling a listener once it has unsubscribed 1ms

 Test Files  10 passed (10)
      Tests  53 passed (53)
   Start at  11:04:33
   Duration  4.72s (transform 295ms, setup 417ms, collect 2.07s, tests 4.85s, environment 2.90s, prepare 694ms)

 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s
-------------------|---------|----------|---------|---------|-------------------
All files          |   97.06 |    95.89 |   88.99 |   97.06 |
 src               |   55.55 |    33.33 |   33.33 |   55.55 |
  App.tsx          |       0 |        0 |       0 |       0 | 1-14
  AppRoutes.tsx    |     100 |      100 |     100 |     100 |
  main.tsx         |       0 |        0 |       0 |       0 | 1-10
 src/admin         |     100 |    95.12 |     100 |     100 |
  ...atsDialog.tsx |     100 |      100 |     100 |     100 |
  ...eteDialog.tsx |     100 |       80 |     100 |     100 | 22
  EventForm.tsx    |     100 |      100 |     100 |     100 |
  EventsTable.tsx  |     100 |       80 |     100 |     100 | 40
  ...FormValues.ts |     100 |      100 |     100 |     100 |
 src/api           |   89.65 |      100 |   44.44 |   89.65 |
  client.ts        |     100 |      100 |     100 |     100 |
  endpoints.ts     |   67.85 |      100 |   16.66 |   67.85 | ...55,57,59,64,67
  types.ts         |     100 |      100 |     100 |     100 |
 src/auth          |     100 |    96.87 |     100 |     100 |
  AuthContext.tsx  |     100 |    94.73 |     100 |     100 | 87
  ...ctedRoute.tsx |     100 |      100 |     100 |     100 |
  tokenStorage.ts  |     100 |      100 |     100 |     100 |
 src/bookings      |     100 |      100 |     100 |     100 |
  BookingCard.tsx  |     100 |      100 |     100 |     100 |
  rules.ts         |     100 |      100 |     100 |     100 |
 src/components    |     100 |      100 |     100 |     100 |
  Alert.tsx        |     100 |      100 |     100 |     100 |
  AuthCard.tsx     |     100 |      100 |     100 |     100 |
  Button.tsx       |     100 |      100 |     100 |     100 |
  FormField.tsx    |     100 |      100 |     100 |     100 |
  Layout.tsx       |     100 |      100 |     100 |     100 |
  Modal.tsx        |     100 |      100 |     100 |     100 |
  SelectField.tsx  |     100 |      100 |     100 |     100 |
 src/events        |     100 |    96.66 |     100 |     100 |
  ...ingDialog.tsx |     100 |      100 |     100 |     100 |
  EventCard.tsx    |     100 |      100 |     100 |     100 |
  ...earchForm.tsx |     100 |      100 |     100 |     100 |
  availability.ts  |     100 |    85.71 |     100 |     100 | 25
  categories.ts    |     100 |      100 |     100 |     100 |
  filters.ts       |     100 |      100 |     100 |     100 |
 src/pages         |   98.59 |    96.15 |     100 |   98.59 |
  AdminPage.tsx    |    97.7 |     92.3 |     100 |    97.7 | 32-33
  EventsPage.tsx   |     100 |      100 |     100 |     100 |
  LoginPage.tsx    |     100 |      100 |     100 |     100 |
  ...kingsPage.tsx |   96.07 |    91.66 |     100 |   96.07 | 20-21
  RegisterPage.tsx |     100 |      100 |     100 |     100 |
 src/shared        |     100 |    88.23 |     100 |     100 |
  errors.ts        |     100 |       80 |     100 |     100 | 8
  format.ts        |     100 |      100 |     100 |     100 |
  time.ts          |     100 |      100 |     100 |     100 |
  useSubmit.ts     |     100 |    83.33 |     100 |     100 | 21
 src/test          |     100 |      100 |     100 |     100 |
  fixtures.ts      |     100 |      100 |     100 |     100 |
  renderApp.tsx    |     100 |      100 |     100 |     100 |
  session.ts       |     100 |      100 |     100 |     100 |
-------------------|---------|----------|---------|---------|-------------------
```
