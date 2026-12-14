# VENDIGO

**Markets on the move.** A marketplace that connects customers with mobile street vendors: vendors go live,
list their stock and get stop requests; everyone can browse who is nearby.

```
 Browser                      API                         Database + login
┌─────────────────┐  HTTPS  ┌──────────────────┐        ┌──────────────────────────┐
│ React website   │ ──────► │ FastAPI backend  │ ─────► │ Supabase                 │
│ frontend/       │ ◄────── │ backend/         │ ◄───── │  • phone OTP login       │
└─────────────────┘  JSON   └──────────────────┘        │  • Postgres + row-level  │
 (or: fake data via                                      │    security  supabase/   │
  `npm run dev:mock`)                                    └──────────────────────────┘
```

The API calls the database **as the signed-in user** (anon key + the user's token), so the security rules in
`supabase/migrations/` decide who can see what. See [Security](#security).

## Pick how to run it

You need **Node 22** for any option, plus **Python 3.12** for the API and **Docker** only where noted.

### A. Just look at the website (no backend, no database)

```bash
cd frontend
npm install
npm run dev:mock        # http://localhost:5173
```

Sign in with any phone number and the code **123456**. "Login" opens a demo vendor with data; "Create account"
walks through registration. Everything is fake and resets when you close the tab.

### B. The whole app on your machine (free, needs Docker)

```bash
# 1. database + login (local Supabase; prints an API URL and an anon key)
npm i -g supabase && supabase start

# 2. API settings
cp backend/.env.example backend/.env       # paste SUPABASE_URL and SUPABASE_KEY (the anon key) from step 1

# 3. install and start both (or: make setup && make dev)
cd frontend && npm install && cd ..
cd backend && python3 -m venv .venv && .venv/bin/pip install -r requirements-dev.txt && cd ..
bash scripts/dev.sh                          # website http://localhost:5173, API http://localhost:8000/docs
```

Log in with `+919999999901`, code `123456` (fixed test numbers from `supabase/config.toml`; `...902` is a second user).
The two demo vendors from the original prototype are already there.

### C. Your own hosted Supabase (free tier)

Create a project, run the SQL files in `supabase/migrations/` then `supabase/seed.sql`, enable phone login with test
numbers, and put the project URL and **anon** key in `backend/.env`. Step by step: [`supabase/README.md`](supabase/README.md).
Then start the API and website as in B (steps 3).

### D. Docker (API + website in containers)

```bash
cp backend/.env.example backend/.env       # fill in; for a Supabase running on your machine use http://host.docker.internal:54321
docker compose up --build                  # website http://localhost:8080, API http://localhost:8000/docs
```

## Commands

`make help` lists them. Without `make`, run the underlying commands shown here.

| Command | What it does |
| --- | --- |
| `make setup` | Install frontend and backend dependencies |
| `make mock` | Website on fake data (`cd frontend && npm run dev:mock`) |
| `make dev` | API + website together (`bash scripts/dev.sh`) |
| `make test` | Frontend (`npm test`) and backend (`pytest`) tests |
| `make lint` | Lint and format checks on both sides |
| `make format` | Auto-format both sides (`bash scripts/format.sh`) |
| `make contract` | Check that frontend and backend still agree (`python3 scripts/check_contract.py`) |
| `make db-test` | Security tests on a throwaway Postgres (`DATABASE_URL=... bash scripts/db_test.sh`) |
| `cd frontend && npm run e2e` | Browser tests against the mock (first: `npm run e2e:install`) |

**First time after unzipping:** run `npm install` in `frontend/` and commit the new `package-lock.json`, then
`bash scripts/format.sh` once, so CI's `npm ci` and format checks pass.

## Configuration

| File | Variable | Meaning |
| --- | --- | --- |
| `backend/.env` | `SUPABASE_URL`, `SUPABASE_KEY` | Your Supabase project. Use the **anon** key, never `service_role` |
| | `CORS_ORIGINS` | Website addresses allowed to call the API (comma-separated). Default: the Vite dev server |
| | `LOG_LEVEL` | `DEBUG`, `INFO`, `WARNING` or `ERROR` |
| `frontend/.env` | `VITE_API_BASE_URL` | Where the API lives (default `http://127.0.0.1:8000`). Required for production builds |
| `frontend/.env.mock` | `VITE_USE_MOCKS` | Used by `npm run dev:mock`; ignored in production builds |

## Project layout

```
frontend/            React 19 + Vite. src/app (providers, routes), src/features/<area>/api.js -> hooks.js, src/pages,
                     src/components, src/lib (http client + token refresh, mock backend), e2e/ (Playwright)
backend/             FastAPI. app/<area>/{routes,service,schemas}.py, app/dependencies.py (auth), app/errors.py, tests/
supabase/            migrations/ (tables, security rules), seed.sql (demo data), tests/ (security tests), config.toml
scripts/             check_contract.py, db_test.sh, dev.sh, format.sh, dump_mock.mjs
docs/                api-contract.md (every endpoint), manual-test.md (checklist), handoff.md (decisions + caveats)
.github/workflows/   CI: frontend, backend, contract, database (+ manual browser tests)
```

How a request flows: a page calls a hook (`features/*/hooks.js`, React Query) -> an API function (`api.js`) -> the shared
HTTP client (`lib/http.js`, adds the token and refreshes it on 401) -> a FastAPI route -> a service -> Supabase.
Pages never call the network directly, and only `model.js`/mappers know the backend's field names.

## Security

- **Row-level security** on every table: a vendor's profile, stock and notifications are private to them.
  Other vendors appear only through the `vendors_public` view (no phone numbers or verification data).
- **Column privileges** stop a client setting its own verification status, `is_demo` or owner, even by calling
  Supabase directly. Stop requests are created only by the `create_stop_request()` database function.
- The OTP step answers with one generic message, so it never reveals whether a number has an account.
- `supabase/tests/rls.sql` checks all of this against a real Postgres.

## Testing and CI

Every pull request runs: frontend (lint, format, tests, build), backend (ruff, pytest), **contract** (frontend vs backend
vs mock) and **database** (migrations + security tests). Browser tests are a manual workflow. The manual checklist is
[`docs/manual-test.md`](docs/manual-test.md).

## Troubleshooting

| Symptom | Cause and fix |
| --- | --- |
| Browser console: "blocked by CORS policy" | Add the website's address to `CORS_ORIGINS` in `backend/.env` and restart the API |
| API fails at start with "SUPABASE_URL field required" | `backend/.env` is missing; copy `backend/.env.example` and fill it in |
| "Unable to process OTP request" on login | That number is not registered (use "Create account"), or phone login / test numbers are not set up in Supabase |
| "Vendor profile not found" (404) right after signing in | Normal for a new account: the app sends you to the profile step |
| Sent back to the login screen unexpectedly | The session expired and could not refresh: sign in again |
| `npm ci` fails | `package-lock.json` is out of date: run `npm install` and commit it |
| Free Supabase project stops responding | Free projects pause after about a week idle; unpause in the dashboard |

## Known limits

Map positions and distances are sample data (the UI says so). Tokens are kept in `sessionStorage`. OTP requests rely on
Supabase's built-in rate limits. Notifications refresh every 30 seconds. See [`docs/handoff.md`](docs/handoff.md) for
decisions you may want to revisit and everything that could not be verified when this was built.
