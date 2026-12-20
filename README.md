# PulseWatch

PulseWatch is a lightweight cloud incident and outage tracker built with the MERN stack. It gives engineering teams one place to report service disruptions, track investigation and resolution, and monitor operational metrics such as active critical incidents and mean time to resolution.

## Features & Functionality

- JWT-based registration, login, and session restoration.
- Protected incident management with severity and status lifecycle tracking.
- Search across incident titles, services, and descriptions, with status and severity filters.
- Dashboard statistics, including active critical incidents and average resolution time.
- Demo account and realistic seed incidents for evaluation.
- Responsive dark-mode interface with clear validation and action feedback.

## Technologies Used

| Area | Technologies |
| --- | --- |
| Frontend | React, Vite, Axios, lucide-react, responsive vanilla CSS |
| Backend | Node.js, Express.js, CommonJS |
| Database | MongoDB, Mongoose |
| Authentication | JSON Web Tokens, bcryptjs |
| Testing | Jest, Supertest |

## Application Architecture

```mermaid
flowchart LR
  Browser[React + Vite dashboard] -->|Axios /api requests| API[Express app]
  API --> Auth[JWT auth middleware]
  API --> Controllers[Auth and incident controllers]
  Controllers --> Models[Mongoose User and Incident models]
  Models --> DB[(MongoDB)]
  Seed[Idempotent demo seed] --> Models
```

### Folder structure

```text
client/
  src/
    api/             Axios API client
    components/      Navbar, stats, filters, incident table and modal
    context/         Authentication state and session hydration
    pages/           Auth page and dashboard
    utils/           Date, duration and error formatters
server/
  src/
    config/          MongoDB connection
    controllers/     Authentication and incident request handlers
    middlewares/     JWT authentication and API error handling
    models/          User and Incident Mongoose models
    routes/          Authentication and incident endpoints
  tests/             Jest + Supertest API integration tests
  seed.js            Demo user and incident seed data
```

### API endpoints

| Method | Endpoint | Authentication | Description |
| --- | --- | --- | --- |
| GET | `/api/health` | No | Health check |
| POST | `/api/auth/register` | No | Create an account |
| POST | `/api/auth/login` | No | Sign in and receive a JWT |
| GET | `/api/auth/me` | Bearer token | Restore the current user |
| GET | `/api/incidents` | Bearer token | List/filter/search incidents |
| GET | `/api/incidents/stats` | Bearer token | Incident and MTTR metrics |
| POST | `/api/incidents` | Bearer token | Create an incident |
| PATCH | `/api/incidents/:id` | Bearer token | Update an incident |
| DELETE | `/api/incidents/:id` | Bearer token | Delete an incident |

## Setup & Installation Instructions

### Requirements

- Node.js and npm
- MongoDB, either a local instance or a hosted connection string

Install the frontend and backend dependencies from the repository root:

```bash
npm --prefix server install
npm --prefix client install
```

Create `server/.env` using `server/.env.example` as a template and provide a MongoDB URI and a private JWT secret. For local development, the example configures port `5000` and the Vite origin `http://localhost:5173`. Create `client/.env` from `client/.env.example` if the API is not at its default local URL.

Seed the demo account and sample incidents:

```bash
npm --prefix server run seed
```

The seed operation is idempotent and adds sample incidents only when they are not already present for the demo user.

## Instructions to Run App & Tests

Start the backend and frontend in separate terminals:

```bash
npm --prefix server run dev
npm --prefix client run dev
```

The Vite development server prints the local frontend URL when ready. Build the production frontend with:

```bash
npm --prefix client run build
```

Run the API integration suite with Jest and Supertest. It connects using `PULSEWATCH_TEST_MONGO_URI` when set, otherwise falling back to `MONGO_URI` from `server/.env`. The suite deletes only records owned by its unique test user.

```bash
npm --prefix server test
```

Demo account:

- **Email:** `demo@pulsewatch.dev`
- **Password:** `Demo@1234`

The demo account is created by the seed script.

## Screenshots

![PulseWatch login screen](docs/login.png)

![PulseWatch operations dashboard](docs/dashboard.png)

![PulseWatch edit incident modal](docs/modal.png)

![PulseWatch automated tests](docs/tests.png)

## AI Development Experience

PulseWatch was developed with Frigga's CodeZero VS Code extension as an AI-assisted engineering workflow. CodeZero helped break the application into reviewable backend, frontend, validation, and testing tasks, and assisted with implementation and iteration. The implementation and verification steps remain reviewable in the repository rather than hidden behind generated output.

### CodeZero development activities

#### 1. Backend MVC and MTTR aggregation

- **How CodeZero Helped:** Assisted with structuring Express routes, controllers, Mongoose models, and the `$facet` aggregation for incident counts and average resolution time.
- **What I Independently Verified:** Checked the API response shape, incident lifecycle timestamps, and aggregate output through the integration suite.
- **Final Outcome:** The API separates app construction from database startup and exposes authenticated incident operations and dashboard metrics.

#### 2. React dashboard and Axios interceptors

- **How CodeZero Helped:** Assisted with the React component structure, persisted authentication state, Axios bearer-token handling, and responsive dashboard interactions.
- **What I Independently Verified:** Checked the API paths and request payloads against the Express routes, and ran the frontend production build.
- **Final Outcome:** The client provides account access, incident filtering and management, status updates, statistics, and responsive dark styling.

#### 3. Validation and security hardening

- **How CodeZero Helped:** Identified edge cases around blank required fields, invalid enum values, malformed document IDs, regex searches, and framework header disclosure.
- **What I Independently Verified:** Exercised malformed inputs and escaped search terms with integration requests, and checked that invalid IDs are rejected before database access.
- **Final Outcome:** Invalid incident input receives client errors, ObjectIds are checked explicitly, and Express does not disclose its powered-by header.

#### 4. Jest and Supertest suite

- **How CodeZero Helped:** Assisted in building an HTTP-level suite around the exported Express app, including auth, incident creation, resolution, statistics, reopening, and deletion.
- **What I Independently Verified:** Ran the suite against a dedicated test database and confirmed test cleanup is scoped to the generated test account and its incidents.
- **Final Outcome:** The integration suite checks the API contract without deleting seeded demo data.

## Testing & Debugging Summary

### Manual workflow checklist

| Workflow | Expected result |
| --- | --- |
| Register or sign in | Authenticated session opens the dashboard |
| Fill demo credentials and sign in | Demo account opens the seeded incident view |
| Search, filter by status/severity, then reset | Incident rows update and filters clear |
| Create and edit an incident | Validated changes appear in the list and refreshed metrics |
| Change status to Resolved, then reopen | Resolution time is set and then cleared |
| Delete an incident | Confirmation is requested and the row is removed |
| Refresh the page | A valid session is restored from the API |

### Edge cases addressed

- **Missing `@vitejs/plugin-react` JSX transform (`Uncaught ReferenceError: React is not defined`):** Previously, Vite fell back to the classic JSX runtime without a React plugin config, crashing components that omit explicit `import React from 'react'`. Resolved by configuring `@vitejs/plugin-react` (`^4.7.0` in `client/package.json` `devDependencies`) inside `client/vite.config.js` with `defineConfig({ plugins: [react()] })`, then confirming `npm --prefix client run build` succeeds with zero errors and the app loads with zero console errors.
- **Atlas integration test URI fallback:** Updated `server/tests/pulsewatch.test.js` to load `dotenv`, use `process.env.PULSEWATCH_TEST_MONGO_URI || process.env.MONGO_URI` (so tests run cleanly against MongoDB Atlas when configured in `server/.env`), and set `jest.setTimeout(15000)` to accommodate remote Atlas latency.
- **Demo credential autofill from Create Account tab:** Updated `fillDemo` in `client/src/pages/AuthPage.jsx` to call `setMode('login')` so clicking **Fill Demo Credentials** always switches to the **Sign in** tab instead of attempting to re-register the seeded demo account.
- **Inline SVG favicon:** Added an inline SVG favicon in `client/index.html` to eliminate browser `404` requests for `/favicon.ico`.
- Trimmed empty incident titles, service names, or descriptions are rejected instead of being stored as blank strings.
- Search text containing regular-expression operators is escaped, so it matches literal text rather than changing query behavior.
- Malformed incident IDs return `400`; valid but missing IDs return `404`.

### Verification results

- `npm --prefix client run build`: passed (`dist/` built cleanly with zero errors).
- `npm --prefix server test`: `2/2` suites, `11/11` tests passed.
- End-to-end UI flow verified against `http://localhost:5173` and `http://localhost:5000`: zero console errors, zero uncaught exceptions, and zero HTTP/network errors; demo credential autofill (including auto-switching from **Create account** to **Sign in**) & login, 4 KPI cards, 6 seeded incidents, status/severity/search filters and reset, Edit Incident modal with Root Cause Note, and inline status update refreshing **Avg MTTR** (`3.5h` → `2.3h` on resolve of a temporary incident, restored to `3.5h` after cleanup) all passed.

## Known Limitations & Future Improvements

- The current dashboard fetches the complete incident list; pagination and server-side limits would be appropriate for larger deployments.
- Production deployment should use HTTPS, carefully restricted CORS origins, secret management, and database backups.
- Future improvements could include role-based permissions, incident ownership, audit history, and live updates through server-sent events or WebSockets.
