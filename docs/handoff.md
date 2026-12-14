# Handoff notes

What was done, what to double-check, and what could not be verified. Read this before merging.

## What changed, in one paragraph

The frontend was restructured (routing, a data layer, token refresh, mock mode) with **the original UI text, markup and
CSS preserved**. The backend gained the endpoints the UI needs (refresh, go live, vendor list, stop requests,
notifications), CORS, shared dependencies and error handling, and its Supabase tables were written down as SQL with
security rules. Tests, CI and docs were added around all of it.

## Verified vs not verified

| Area | Verified in the sandbox | NOT verified (needs your environment) |
| --- | --- | --- |
| Frontend logic and components | Unit and component tests (rendered to HTML), bundle builds, no unused code, original UI text and classes all present | Real `npm test` under vitest/jsdom, `npm run lint`, `npm run build`, `http.test.js`, `ProtectedRoute.test.jsx`, the Playwright browser tests, the app in a real browser |
| Backend logic | Service layer (incl. a strict fake of the Supabase query builder), static import and line checks | `pytest` for the route tests (needs FastAPI), `ruff`, the app talking to a real Supabase |
| Frontend-backend agreement | `scripts/check_contract.py`: URLs, fields sent and read, OTP length, phone format, mock responses vs response models | Nothing automated beyond that: a real login and full flow against a real Supabase |
| SQL | Cross-checked against the columns the backend uses; structure and balance | **Never executed.** `scripts/db_test.sh` (also a CI job) is the first real run |
| Docker | None | `docker compose up --build` |

Whenever one of the unverified items fails, send the output: they were written carefully but never run.

## Assumptions to confirm

1. **The database schema was reconstructed from the backend code** (the original was never committed). Two columns
   (`availability_status`, `price_type`) were discovered in the inventory request model, so there may be others.
   If your Supabase project already has these tables, compare before applying the migrations.
2. Supabase's refresh error carries an HTTP `.status`; the 401-vs-502 split in `auth/service.py` relies on it.
   Test with: `curl -X POST .../auth/refresh -d '{"refresh_token":"garbage"}'` (should be 401, not 502).
3. PostgREST embeds like `select("*, products(name, category)")` work through the Python client, and `insert/update/delete(...).execute()`
   return the affected rows (the code relies on both).
4. `supabase/config.toml` was written by hand. If the CLI complains, run `supabase init` and copy the `[auth.sms]` section over.
5. Supabase's `auth.uid()` reads `request.jwt.claim.sub`; the database tests stub it that way.

## Decisions you may want to revisit

| Decision | Why | Change it by |
| --- | --- | --- |
| "DEMO MODE", "DEMO LOCATIONS" pills and the sample-coordinates note are kept | Original wording; true while positions are sample data | Edit `pages/VendorDashboard.jsx`, `pages/LiveMap.jsx` and remove the entries from `src/test/original-copy.json` |
| Your own cart appears in the Marketplace; requesting a stop from it shows an error | Matches the original (own cart was the first card); the backend refuses it | Filter it out in `pages/Marketplace.jsx` / `RequestStop.jsx` |
| Vendors without coordinates get a stable sample position (chosen from their id) | The original assigned by list order, which moved vendors between pages | `lib/position.js` |
| Inventory validation still uses `alert()` | Original behavior | `pages/Inventory.jsx` |
| The first category recorded for a product name wins | Avoids duplicates ("tomatoes" under two categories) | `catalog/service.py` |
| A stop request also notifies the *other* vendor ("X asked you to stop.") | A request nobody receives is pointless | Remove the second insert in `create_stop_request()` |
| The page title is "VENDIGO" (was "frontend") | Placeholder from the template | `frontend/index.html` |
| Vendor details autosave 0.8 s after typing stops | The original had no Save button | `lib/useAutosave.js` |
| The OTP is exactly 6 digits | Backend and Supabase default | `frontend/src/config/auth.js` and `backend/app/auth/schemas.py` (the contract check enforces both match) |
| Creating a vendor / inventory item returns 201 (was 200) | Correct REST status | routes |
| Inventory ids in URLs must be UUIDs | Clean 422 instead of a database error | `inventory/routes.py` |

## Bugs found in the original and fixed

Everything in the first review: env-variable mismatch, no CORS, mismatched login fields, no refresh endpoint, stranded registration,
inventory needing a product id, missing backend features, copy-pasted auth code, `.select()` chained after writes, a client able to
set its own verification status, and merge leftovers (duplicate `src/`, stale `package.json`, old files).

## Still open (not done on purpose)

- Real GPS and live location, push notifications or websockets (notifications poll every 30 s).
- A customer role: only vendors can sign in, so "request a stop" is vendor-to-vendor.
- Rate limiting beyond Supabase's built-in OTP limits; httpOnly cookies instead of `sessionStorage`.
- TypeScript, and a deployed environment (the Dockerfiles are a starting point).

## Getting it into git

The zip includes your `.git` folder (remote `origin`, branch `main`) and **nothing is committed**. Review with `git status`
and `git diff`, then, for example:

```bash
git checkout -b rebuild
git add -A
git commit -m "Rebuild: frontend structure, backend completion, database schema, tests and CI"
git push -u origin rebuild      # then open a pull request; merge to main once CI is green
```

Before pushing: `cd frontend && npm install` (updates `package-lock.json`) and `bash scripts/format.sh`, then commit those too.
